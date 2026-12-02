---
title: Eccezioni personalizzate e exception safety
goal: Creare le proprie eccezioni, usare noexcept e conoscere le garanzie di sicurezza.
minutes: 20
---

## Le tue eccezioni
Per errori specifici della tua applicazione, deriva una classe da un'eccezione standard. Così chi cattura può distinguere i tuoi errori e, se vuole, catturarli insieme agli altri con `catch (const std::exception&)`:

```cpp run
#include <iostream>
#include <stdexcept>
#include <string>
using namespace std;

class ErroreSaldo : public runtime_error {
public:
    ErroreSaldo(double richiesto, double disponibile)
        : runtime_error("saldo insufficiente"), mancante(richiesto - disponibile) {}
    double getMancante() const { return mancante; }
private:
    double mancante;
};

class Conto {
public:
    void deposita(double x) { if (x <= 0) throw invalid_argument("importo non positivo"); saldo += x; }
    void preleva(double x) { if (x > saldo) throw ErroreSaldo(x, saldo); saldo -= x; }
    double getSaldo() const { return saldo; }
private:
    double saldo = 0;
};

int main() {
    Conto c;
    c.deposita(100);
    try {
        c.preleva(30);
        c.preleva(120);
    } catch (const ErroreSaldo& e) {
        cout << e.what() << ": mancano " << e.getMancante() << " euro" << endl;
    }
    try {
        c.deposita(-5);
    } catch (const exception& e) {          // cattura anche le eccezioni standard
        cout << "Errore generico: " << e.what() << endl;
    }
    cout << "Saldo: " << c.getSaldo() << endl;
    return 0;
}
```

```output
saldo insufficiente: mancano 50 euro
Errore generico: importo non positivo
Saldo: 70
```

Dentro un `catch` puoi anche **rilanciare** l'eccezione con `throw;` (senza argomenti), per esempio dopo aver scritto un messaggio di log.

:::quiz
? Perché conviene derivare le proprie eccezioni da `std::runtime_error` o simili?
+ Così possono essere catturate anche da chi gestisce genericamente `std::exception` e hanno già what()
- Perché in C++ si possono lanciare solo classi derivate da exception
  ! Tecnicamente si può lanciare qualsiasi tipo, anche un int, ma è una pessima pratica.
- Per renderle più veloci
> Integrarsi nella gerarchia standard rende le eccezioni prevedibili per chi usa il tuo codice.
:::

## Le garanzie di exception safety
Che stato resta dopo un'eccezione? Ogni funzione dovrebbe offrire una di queste **garanzie** (in ordine crescente):

| Garanzia | Promessa |
|---|---|
| **Base** | nessuna risorsa persa e oggetti in uno stato **valido** (ma forse cambiato) |
| **Forte** | o l'operazione riesce del tutto, o lo stato resta **esattamente** com'era (commit o rollback) |
| **No-throw** | la funzione non lancia mai eccezioni |

La tecnica classica per la garanzia **forte**: fai tutto il lavoro rischioso su una **copia**, e solo alla fine, con operazioni che non possono fallire, sostituisci l'originale.

```cpp
void aggiorna_tutti(vector<string>& nomi) {
    vector<string> nuovi = nomi;        // copia: può lanciare, ma nomi è intatto
    for (auto& n : nuovi) n = normalizza(n);   // può lanciare: nomi ancora intatto
    nomi.swap(nuovi);                    // swap non lancia: commit
}
```

## noexcept
`noexcept` dichiara che una funzione **non lancia** eccezioni. Se lo facesse comunque, il programma termina immediatamente. Serve per due motivi:

1. **documentare** la garanzia no-throw;
2. **prestazioni**: per esempio `vector`, quando cresce, sposta gli elementi solo se il costruttore di spostamento è `noexcept`; altrimenti, per sicurezza, li copia (molto più lento). Lo vedrai nel Corso 6.

Vanno marcati `noexcept`: distruttori (lo sono già per default), operazioni di spostamento e `swap`.

>! Non lanciare mai eccezioni da un **distruttore**: se avviene durante lo stack unwinding di un'altra eccezione, il programma termina.

:::quiz
? Una funzione offre la garanzia forte. Se lancia un'eccezione a metà lavoro…
- l'oggetto resta in uno stato valido ma modificato
+ l'oggetto resta esattamente come prima della chiamata
- l'oggetto viene distrutto
> Garanzia forte = transazione: tutto o niente.
:::

:::sfida
Implementa la classe `Inventario` con un `vector<int> quantita` di 5 elementi (tutti a 10) e il metodo `void applica(const vector<pair<int,int>>& mosse)`: ogni mossa è (indice, variazione). Se un indice non è valido lancia `out_of_range("indice")`; se una quantità diventerebbe negativa lancia l'eccezione personalizzata `ScortaInsufficiente` (derivata da `runtime_error`, messaggio `scorta insufficiente`). Il metodo deve offrire la **garanzia forte**: se una mossa fallisce, nessuna delle mosse di quella chiamata deve restare applicata.

Il programma legge blocchi: un numero `k` seguito da `k` coppie; per ogni blocco chiama `applica` e stampa `ok` o il messaggio dell'eccezione; alla fine stampa le quantità.

```cpp starter
#include <iostream>
#include <stdexcept>
#include <utility>
#include <vector>
using namespace std;

// scrivi ScortaInsufficiente e Inventario

int main() {
    Inventario inv;
    int k;
    while (cin >> k) {
        vector<pair<int, int>> mosse(k);
        for (auto& [i, d] : mosse) cin >> i >> d;
        try {
            inv.applica(mosse);
            cout << "ok" << endl;
        } catch (const exception& e) {
            cout << e.what() << endl;
        }
    }
    inv.stampa();
    return 0;
}
```

```test
2 0 -3 1 5
2 2 -4 3 -11
1 7 1
>>>
ok
scorta insufficiente
indice
7 15 10 10 10
```

hint: Lavora su una copia: `vector<int> nuovo = quantita;` applica le mosse a `nuovo` (con `nuovo.at(i)` o un controllo esplicito) e alla fine `quantita.swap(nuovo);`.
hint: `class ScortaInsufficiente : public runtime_error { public: ScortaInsufficiente() : runtime_error("scorta insufficiente") {} };`

```cpp solution
#include <iostream>
#include <stdexcept>
#include <utility>
#include <vector>
using namespace std;

class ScortaInsufficiente : public runtime_error {
public:
    ScortaInsufficiente() : runtime_error("scorta insufficiente") {}
};

class Inventario {
public:
    void applica(const vector<pair<int, int>>& mosse) {
        vector<int> nuovo = quantita;
        for (const auto& [i, d] : mosse) {
            if (i < 0 || i >= (int)nuovo.size()) throw out_of_range("indice");
            if (nuovo[i] + d < 0) throw ScortaInsufficiente();
            nuovo[i] += d;
        }
        quantita.swap(nuovo);
    }
    void stampa() const {
        for (size_t i = 0; i < quantita.size(); i++) cout << (i ? " " : "") << quantita[i];
        cout << endl;
    }
private:
    vector<int> quantita = vector<int>(5, 10);
};

int main() {
    Inventario inv;
    int k;
    while (cin >> k) {
        vector<pair<int, int>> mosse(k);
        for (auto& [i, d] : mosse) cin >> i >> d;
        try {
            inv.applica(mosse);
            cout << "ok" << endl;
        } catch (const exception& e) {
            cout << e.what() << endl;
        }
    }
    inv.stampa();
    return 0;
}
```
:::

:::recap
- Le eccezioni personalizzate derivano da quelle standard e possono portare dati extra.
- `throw;` dentro un catch rilancia l'eccezione corrente.
- Garanzie: base, forte (tutto o niente), no-throw. La tecnica copia-e-swap dà la garanzia forte.
- `noexcept` documenta e abilita ottimizzazioni; i distruttori non devono lanciare.
:::
