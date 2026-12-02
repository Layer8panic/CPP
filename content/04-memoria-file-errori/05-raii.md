---
title: RAII: l'idea più importante del C++
goal: Legare ogni risorsa alla vita di un oggetto, così da non doverla mai liberare a mano.
minutes: 20
---

## Resource Acquisition Is Initialization
Una **risorsa** è qualcosa che va acquisito e poi restituito: memoria, un file aperto, una connessione, un lucchetto (mutex). Il principio **RAII** dice:

1. acquisisci la risorsa nel **costruttore** di un oggetto;
2. rilasciala nel suo **distruttore**;
3. usa l'oggetto come variabile locale.

Poiché il C++ **garantisce** che il distruttore venga chiamato quando l'oggetto esce dallo scope — con `return`, `break`, eccezioni o normalmente — la risorsa viene sempre rilasciata, esattamente una volta.

```cpp run
#include <iostream>
#include <string>
using namespace std;

class Lucchetto {           // simula una risorsa da acquisire e rilasciare
public:
    explicit Lucchetto(string n) : nome(n) { cout << "  [chiudo " << nome << "]" << endl; }
    ~Lucchetto() { cout << "  [apro " << nome << "]" << endl; }
    Lucchetto(const Lucchetto&) = delete;
    Lucchetto& operator=(const Lucchetto&) = delete;
private:
    string nome;
};

int elabora(int x) {
    Lucchetto l("archivio");
    if (x < 0) {
        cout << "  valore non valido, esco subito" << endl;
        return -1;                  // il distruttore viene chiamato comunque
    }
    cout << "  elaboro " << x << endl;
    return x * 2;
}

int main() {
    cout << "Prima chiamata:" << endl;
    elabora(5);
    cout << "Seconda chiamata:" << endl;
    elabora(-1);
    return 0;
}
```

```output
Prima chiamata:
  [chiudo archivio]
  elaboro 5
  [apro archivio]
Seconda chiamata:
  [chiudo archivio]
  valore non valido, esco subito
  [apro archivio]
```

:::quiz
? Perché RAII rende impossibile dimenticare di rilasciare una risorsa?
- Perché il compilatore aggiunge un delete alla fine di main
+ Perché il rilascio è nel distruttore, che il linguaggio chiama automaticamente all'uscita dallo scope
- Perché le risorse si rilasciano da sole dopo un po' di tempo
> Il programmatore scrive il rilascio una volta sola, nel distruttore; il resto lo garantisce il linguaggio.
:::

## RAII è ovunque nella libreria standard
Senza saperlo, usi RAII da tempo:

| Classe | Risorsa gestita |
|---|---|
| `std::string`, `std::vector` | memoria dinamica |
| `std::ifstream`, `std::ofstream` | file aperti (chiusi nel distruttore) |
| `std::unique_ptr`, `std::shared_ptr` | oggetti sullo heap |
| `std::lock_guard`, `std::scoped_lock` | mutex (Corso 7) |
| `std::jthread` | thread (si ricongiunge nel distruttore) |

> In C++ non esiste un `finally` come in Java o Python: non serve. Il distruttore è un `finally` automatico e legato all'oggetto.

## Una "scope guard"
Un'applicazione elegante: eseguire una qualsiasi azione all'uscita da un blocco. Una piccola classe che riceve una funzione (una *lambda*, che studierai nel Corso 5) e la chiama nel distruttore:

```cpp run
#include <iostream>
#include <functional>
using namespace std;

class AllUscita {
public:
    explicit AllUscita(function<void()> f) : azione(f) {}
    ~AllUscita() { azione(); }
private:
    function<void()> azione;
};

int main() {
    int operazioni = 0;
    {
        AllUscita log([&] { cout << "Fatte " << operazioni << " operazioni" << endl; });
        for (int i = 0; i < 3; i++) operazioni++;
    }   // qui viene stampato il riepilogo
    cout << "Fine" << endl;
    return 0;
}
```

```output
Fatte 3 operazioni
Fine
```

:::quiz
? Quale di queste classi NON applica RAII?
- std::vector
- std::ifstream
+ Un puntatore nudo `int*` ottenuto con new
> Il puntatore nudo non possiede niente: quando esce dallo scope la memoria resta allocata.
:::

:::sfida
Scrivi la classe RAII `Indentatore` che gestisce il livello di **rientro** di un logger:

- una variabile `static inline int livello = 0;`;
- il costruttore stampa `INIZIO nome` (con il rientro attuale: 2 spazi per livello) e incrementa il livello;
- il distruttore decrementa il livello e stampa `FINE nome`;
- la funzione libera `void log(const string& s)` stampa `s` con il rientro attuale.

Completa il programma lasciando `main` e `visita` invariati.

```cpp starter
#include <iostream>
#include <string>
using namespace std;

// scrivi Indentatore e log()

void visita(int n) {
    Indentatore i("visita " + to_string(n));
    log("valore " + to_string(n));
    if (n > 1) visita(n - 1);
}

int main() {
    Indentatore m("main");
    visita(2);
    log("fatto");
    return 0;
}
```

```test
INIZIO main
  INIZIO visita 2
    valore 2
    INIZIO visita 1
      valore 1
    FINE visita 1
  FINE visita 2
  fatto
FINE main
```

hint: Funzione di supporto: `string rientro(int l) { return string(l * 2, ' '); }`
hint: Costruttore: `cout << rientro(livello) << "INIZIO " << nome << endl; livello++;` Distruttore: `livello--; cout << rientro(livello) << "FINE " << nome << endl;`

```cpp solution
#include <iostream>
#include <string>
using namespace std;

class Indentatore {
public:
    explicit Indentatore(string n) : nome(n) {
        cout << string(livello * 2, ' ') << "INIZIO " << nome << endl;
        livello++;
    }
    ~Indentatore() {
        livello--;
        cout << string(livello * 2, ' ') << "FINE " << nome << endl;
    }
    Indentatore(const Indentatore&) = delete;
    Indentatore& operator=(const Indentatore&) = delete;
    static int attuale() { return livello; }
private:
    string nome;
    static inline int livello = 0;
};

void log(const string& s) {
    cout << string(Indentatore::attuale() * 2, ' ') << s << endl;
}

void visita(int n) {
    Indentatore i("visita " + to_string(n));
    log("valore " + to_string(n));
    if (n > 1) visita(n - 1);
}

int main() {
    Indentatore m("main");
    visita(2);
    log("fatto");
    return 0;
}
```
:::

:::recap
- RAII: acquisisci nel costruttore, rilascia nel distruttore, usa oggetti locali.
- Il distruttore viene chiamato sempre, anche con return anticipati ed eccezioni.
- string, vector, stream, smart pointer e lock della libreria standard sono tutti RAII.
- Le classi RAII di solito vietano la copia (`= delete`).
:::
