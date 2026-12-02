---
title: Data race, mutex e deadlock
goal: Proteggere i dati condivisi con mutex e lock RAII ed evitare i deadlock.
minutes: 20
---

## La data race
Se due thread accedono alla **stessa** variabile e almeno uno la **modifica**, senza sincronizzazione, si ha una **data race**: undefined behavior. Anche un innocente `contatore++` non è atomico: è "leggi, somma, scrivi", e due thread possono leggere lo stesso valore e perdere un incremento.

```cpp run noverify
#include <iostream>
#include <thread>
#include <vector>
using namespace std;

int main() {
    int contatore = 0;                       // condiviso, NON protetto
    {
        vector<jthread> t;
        for (int i = 0; i < 4; i++)
            t.emplace_back([&] { for (int k = 0; k < 100000; k++) contatore++; });
    }
    cout << "atteso 400000, ottenuto " << contatore << endl;   // spesso meno! (data race)
    return 0;
}
```

Eseguilo più volte: il risultato cambia ed è quasi sempre sbagliato. (ThreadSanitizer, `-fsanitize=thread`, segnala esattamente questa riga.)

## Il mutex
Un **mutex** (*mutual exclusion*) è un lucchetto: un solo thread alla volta può possederlo. La parte di codice protetta si chiama **sezione critica**. Non si chiamano mai `lock()`/`unlock()` a mano: si usa un **lock RAII**, che sblocca nel distruttore anche in caso di eccezione.

```cpp run
#include <iostream>
#include <mutex>
#include <thread>
#include <vector>
using namespace std;

int main() {
    int contatore = 0;
    mutex m;
    {
        vector<jthread> t;
        for (int i = 0; i < 4; i++)
            t.emplace_back([&] {
                for (int k = 0; k < 100000; k++) {
                    lock_guard<mutex> lk(m);     // blocca qui, sblocca alla fine del blocco
                    contatore++;
                }
            });
    }
    cout << "ottenuto " << contatore << endl;
    return 0;
}
```

```output
ottenuto 400000
```

| Lock RAII | Uso |
|---|---|
| `lock_guard<mutex>` | il più semplice: blocca per tutto lo scope |
| `unique_lock<mutex>` | flessibile: si può sbloccare, spostare, usare con condition_variable |
| `scoped_lock` (C++17) | blocca **più mutex insieme** senza rischio di deadlock |
| `shared_lock<shared_mutex>` | lettori multipli contemporanei, scrittore esclusivo |

> Tieni le sezioni critiche **brevi**: mentre un thread tiene il lucchetto, gli altri aspettano. Calcola fuori, blocca solo per leggere o scrivere i dati condivisi.

:::quiz
? Perché si usa lock_guard invece di chiamare m.lock() e m.unlock()?
+ Perché sblocca automaticamente, anche se il codice lancia un'eccezione o esce con return
- Perché è più veloce
- Perché m.lock() non esiste
> È RAII applicato ai lucchetti.
:::

## Il deadlock
Un **deadlock** avviene quando due thread si aspettano a vicenda per sempre: il thread A ha il mutex 1 e aspetta il 2, il thread B ha il 2 e aspetta l'1. Il programma si blocca.

Regole per evitarlo:

1. blocca più mutex **sempre nello stesso ordine** in tutto il programma;
2. oppure bloccali insieme con `std::scoped_lock(m1, m2)`, che usa un algoritmo anti-deadlock;
3. non chiamare codice sconosciuto (callback) mentre tieni un lucchetto.

:::quiz
? Due thread trasferiscono denaro tra i conti A e B in direzioni opposte, bloccando prima il conto di origine. Che rischio corrono?
+ Deadlock: ciascuno tiene un lucchetto e aspetta l'altro
- Nessuno
- Data race sul saldo
> La soluzione è scoped_lock(a.m, b.m) o un ordine globale (per esempio per id del conto).
:::

:::sfida
Implementa la classe `Banca` thread-safe con `n` conti, ognuno con saldo iniziale 1000 e il **proprio mutex**. Il metodo `bool trasferisci(int da, int a, int importo)` deve bloccare **entrambi** i conti con `scoped_lock` e fallire se il saldo è insufficiente o `da == a`. Il metodo `long long totale()` blocca tutti i conti uno alla volta e somma.

Il `main` legge `n` e una lista di trasferimenti `da a importo`, li esegue **in parallelo** con 4 thread (il thread t esegue i trasferimenti di indice t, t+4, t+8…), poi stampa il numero di trasferimenti riusciti, il totale (che non deve cambiare!) e i saldi.

```cpp starter
#include <iostream>
#include <mutex>
#include <thread>
#include <vector>
using namespace std;

class Banca {
public:
    explicit Banca(int n) : saldi(n, 1000), lucchetti(n) {}
    bool trasferisci(int da, int a, int importo) { return false; }
    long long totale() { return 0; }
    int saldo(int i) { lock_guard lk(lucchetti[i]); return saldi[i]; }
private:
    vector<int> saldi;
    vector<mutex> lucchetti;
};

struct Op { int da, a, importo; };

int main() {
    int n;
    cin >> n;
    vector<Op> ops;
    Op o;
    while (cin >> o.da >> o.a >> o.importo) ops.push_back(o);
    Banca b(n);
    vector<int> riusciti(4, 0);
    {
        vector<jthread> t;
        for (int k = 0; k < 4; k++)
            t.emplace_back([&, k] {
                for (size_t i = k; i < ops.size(); i += 4)
                    if (b.trasferisci(ops[i].da, ops[i].a, ops[i].importo)) riusciti[k]++;
            });
    }
    cout << "riusciti: " << riusciti[0] + riusciti[1] + riusciti[2] + riusciti[3] << endl;
    cout << "totale: " << b.totale() << endl;
    for (int i = 0; i < n; i++) cout << b.saldo(i) << (i + 1 < n ? " " : "\n");
    return 0;
}
```

```test
3
0 1 100
1 2 50
2 0 30
1 1 10
0 2 2000
>>>
riusciti: 3
totale: 3000
930 1050 1020
```

hint: `if (da == a) return false; scoped_lock lk(lucchetti[da], lucchetti[a]); if (saldi[da] < importo) return false; saldi[da] -= importo; saldi[a] += importo; return true;`
hint: In `totale`: `long long t = 0; for (size_t i = 0; i < saldi.size(); i++) { lock_guard lk(lucchetti[i]); t += saldi[i]; } return t;` (i trasferimenti sono già finiti quando main lo chiama).

```cpp solution
#include <iostream>
#include <mutex>
#include <thread>
#include <vector>
using namespace std;

class Banca {
public:
    explicit Banca(int n) : saldi(n, 1000), lucchetti(n) {}
    bool trasferisci(int da, int a, int importo) {
        if (da == a) return false;
        scoped_lock lk(lucchetti[da], lucchetti[a]);
        if (saldi[da] < importo) return false;
        saldi[da] -= importo;
        saldi[a] += importo;
        return true;
    }
    long long totale() {
        long long t = 0;
        for (size_t i = 0; i < saldi.size(); i++) {
            lock_guard lk(lucchetti[i]);
            t += saldi[i];
        }
        return t;
    }
    int saldo(int i) { lock_guard lk(lucchetti[i]); return saldi[i]; }
private:
    vector<int> saldi;
    vector<mutex> lucchetti;
};

struct Op { int da, a, importo; };

int main() {
    int n;
    cin >> n;
    vector<Op> ops;
    Op o;
    while (cin >> o.da >> o.a >> o.importo) ops.push_back(o);
    Banca b(n);
    vector<int> riusciti(4, 0);
    {
        vector<jthread> t;
        for (int k = 0; k < 4; k++)
            t.emplace_back([&, k] {
                for (size_t i = k; i < ops.size(); i += 4)
                    if (b.trasferisci(ops[i].da, ops[i].a, ops[i].importo)) riusciti[k]++;
            });
    }
    cout << "riusciti: " << riusciti[0] + riusciti[1] + riusciti[2] + riusciti[3] << endl;
    cout << "totale: " << b.totale() << endl;
    for (int i = 0; i < n; i++) cout << b.saldo(i) << (i + 1 < n ? " " : "\n");
    return 0;
}
```
:::

:::recap
- Accessi concorrenti con almeno una scrittura e senza sincronizzazione = data race = UB.
- Il mutex protegge le sezioni critiche; si usa sempre con un lock RAII.
- `scoped_lock` blocca più mutex insieme evitando i deadlock.
- Sezioni critiche brevi; stesso ordine di blocco ovunque; niente callback sotto lucchetto.
:::
