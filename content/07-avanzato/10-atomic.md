---
title: std::atomic e il modello di memoria
goal: Usare le variabili atomiche, capire gli ordini di memoria e quando evitare i lock.
minutes: 20
---

## Operazioni indivisibili
Un `std::atomic<T>` garantisce che ogni operazione su di esso sia **indivisibile**: nessun altro thread può vederla "a metà". Per contatori, flag e statistiche è più semplice e spesso più veloce di un mutex.

```cpp run
#include <atomic>
#include <iostream>
#include <thread>
#include <vector>
using namespace std;

int main() {
    atomic<long long> contatore{0};
    atomic<bool> trovato{false};
    {
        vector<jthread> t;
        for (int i = 0; i < 4; i++)
            t.emplace_back([&, i] {
                for (int k = 0; k < 100000; k++) {
                    contatore.fetch_add(1);             // equivale a contatore++ atomico
                    if (i == 2 && k == 500) trovato = true;
                }
            });
    }
    cout << contatore.load() << " " << boolalpha << trovato.load() << endl;

    atomic<int> massimo{0};                              // aggiornare un massimo: compare_exchange
    for (int v : {5, 9, 3}) {
        int attuale = massimo.load();
        while (v > attuale && !massimo.compare_exchange_weak(attuale, v)) { }   // riprova se un altro l'ha cambiato
    }
    cout << massimo << endl;
    return 0;
}
```

```output
400000 true
9
```

Operazioni principali: `load`, `store`, `exchange`, `fetch_add`/`fetch_sub` (e `++`, `+=`), `compare_exchange_weak/strong` (il mattone di tutti gli algoritmi *lock-free*: "se vale ancora quello che mi aspetto, scrivi il nuovo valore").

:::quiz
? `x = x + 1` su un `atomic<int> x` è atomico?
- Sì, sempre
+ No: sono una lettura e una scrittura separate; usa `x++` o `x.fetch_add(1)`
- Non compila
> Solo le singole operazioni sono atomiche, non le loro combinazioni.
:::

## Il modello di memoria
Compilatore e processore **riordinano** le istruzioni per andare più veloci. In un solo thread non te ne accorgi, ma tra thread sì: un thread potrebbe vedere il flag "dati pronti" **prima** dei dati stessi. Gli **ordini di memoria** controllano quali riordini sono vietati:

| Ordine | Garanzia | Uso |
|---|---|---|
| `memory_order_seq_cst` (default) | un unico ordine globale per tutte le operazioni atomiche | il più semplice e sicuro |
| `memory_order_release` / `acquire` | ciò che è scritto prima del *release* è visibile dopo l'*acquire* che legge quel valore | pubblicare dati (produttore → consumatore) |
| `memory_order_relaxed` | solo atomicità, nessun ordine | contatori statistici |

```cpp
std::string dato;
std::atomic<bool> pronto{false};

// thread A                                   // thread B
dato = "risultato";                           while (!pronto.load(std::memory_order_acquire)) {}
pronto.store(true, std::memory_order_release); std::cout << dato;   // garantito: vede "risultato"
```

>! Usa il default (`seq_cst`) finché un profiler non dimostra che serve altro. Gli ordini rilassati sono tra le parti più difficili dell'intero linguaggio, e gli errori si manifestano solo su certi processori e certe esecuzioni.

## Lock o atomic?
- Una **singola** variabile semplice (contatore, flag, puntatore): `atomic`.
- **Più** variabili che devono cambiare insieme in modo coerente (saldo di due conti, una coda): **mutex**. Due operazioni atomiche separate non formano un'operazione atomica.

:::quiz
? Devi aggiornare insieme il saldo e lo storico delle operazioni di un conto. Che cosa usi?
- Due atomic separati
+ Un mutex che protegge entrambi
- Nessuna sincronizzazione
> L'invariante coinvolge più dati: serve una sezione critica.
:::

:::sfida
**Crivello parallelo con statistiche atomiche.** Leggi `N` e `K`. Con K thread (blocchi contigui come nella lezione sui thread) conta quanti numeri **primi** ci sono tra 2 e N, usando:

- un `atomic<int>` per il conteggio totale dei primi;
- un `atomic<int>` per il primo più grande trovato, aggiornato con `compare_exchange_weak`.

Stampa `primi: P` e `massimo: M`.

```cpp starter
#include <atomic>
#include <iostream>
#include <thread>
#include <vector>
using namespace std;

bool primo(int n) {
    if (n < 2) return false;
    for (int d = 2; d * d <= n; d++) if (n % d == 0) return false;
    return true;
}

int main() {
    int N, K;
    cin >> N >> K;
    atomic<int> conteggio{0}, massimo{0};
    // K jthread, ognuno su un blocco di [2, N]
    cout << "primi: " << conteggio << endl;
    cout << "massimo: " << massimo << endl;
    return 0;
}
```

```test
100 4
>>>
primi: 25
massimo: 97
```

```test
10000 3
>>>
primi: 1229
massimo: 9973
```

hint: Blocco i su [2, N]: `int inizio = 2 + (N - 1) * i / K, fine = 2 + (N - 1) * (i + 1) / K - 1;`
hint: Aggiornamento del massimo: `int att = massimo.load(); while (x > att && !massimo.compare_exchange_weak(att, x)) {}`

```cpp solution
#include <atomic>
#include <iostream>
#include <thread>
#include <vector>
using namespace std;

bool primo(int n) {
    if (n < 2) return false;
    for (int d = 2; d * d <= n; d++) if (n % d == 0) return false;
    return true;
}

int main() {
    int N, K;
    cin >> N >> K;
    atomic<int> conteggio{0}, massimo{0};
    {
        vector<jthread> t;
        for (int i = 0; i < K; i++) {
            int inizio = 2 + (N - 1) * i / K, fine = 2 + (N - 1) * (i + 1) / K - 1;
            t.emplace_back([&, inizio, fine] {
                for (int x = inizio; x <= fine; x++) {
                    if (!primo(x)) continue;
                    conteggio++;
                    int att = massimo.load();
                    while (x > att && !massimo.compare_exchange_weak(att, x)) {}
                }
            });
        }
    }
    cout << "primi: " << conteggio << endl;
    cout << "massimo: " << massimo << endl;
    return 0;
}
```
:::

:::recap
- `std::atomic` rende indivisibili le singole operazioni su una variabile.
- `compare_exchange` è la base degli aggiornamenti condizionali senza lock.
- Gli ordini di memoria controllano i riordini; usa il default seq_cst salvo prove contrarie.
- Una variabile: atomic; più variabili da aggiornare insieme: mutex.
:::
