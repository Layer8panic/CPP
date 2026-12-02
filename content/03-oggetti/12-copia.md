---
title: Copiare oggetti: la regola dello zero, del tre e del cinque
goal: Capire costruttore di copia e assegnamento e quando scriverli (quasi mai).
minutes: 20
---

## Che cosa succede quando copi un oggetto
Scrivendo `B b = a;` oppure `b = a;` il C++ **copia** l'oggetto. Per farlo usa due funzioni speciali, che il compilatore genera da solo copiando **membro per membro**:

| Funzione speciale | Quando viene usata |
|---|---|
| costruttore di copia `T(const T&)` | quando un oggetto **nasce** come copia: `T b = a;`, passaggio per valore |
| assegnamento di copia `T& operator=(const T&)` | quando un oggetto **esistente** riceve il valore di un altro: `b = a;` |
| distruttore `~T()` | quando l'oggetto muore |

Per classi che contengono `string`, `vector` e altri tipi ben fatti, la copia membro per membro è **perfetta**: ogni membro sa copiarsi da sé.

```cpp run
#include <iostream>
#include <string>
#include <vector>
using namespace std;

struct Playlist {
    string nome;
    vector<string> brani;
};

int main() {
    Playlist a{"Estate", {"Brano 1", "Brano 2"}};
    Playlist b = a;            // costruttore di copia (generato)
    b.nome = "Estate (copia)";
    b.brani.push_back("Brano 3");
    cout << a.nome << ": " << a.brani.size() << " brani" << endl;
    cout << b.nome << ": " << b.brani.size() << " brani" << endl;
    return 0;
}
```

```output
Estate: 2 brani
Estate (copia): 3 brani
```

Le due playlist sono **indipendenti**: è la *semantica di valore*, tipica del C++.

## La regola dello zero
> **Regola dello zero**: se la tua classe gestisce le risorse solo tramite membri che sanno gestirsi da soli (`string`, `vector`, smart pointer…), **non scrivere** né distruttore, né copia, né spostamento. Quelli generati sono corretti.

È la situazione normale e desiderabile. Nel 95% delle classi non scriverai mai queste funzioni.

:::quiz
? Una classe ha come membri `string nome` e `vector<double> misure`. Che cosa devi scrivere per copiarla correttamente?
+ Niente: le funzioni generate dal compilatore vanno bene
- Il costruttore di copia
- Costruttore di copia, assegnamento e distruttore
> Regola dello zero: ogni membro si copia correttamente da solo.
:::

## La regola del tre (e del cinque)
Il problema nasce quando una classe gestisce **direttamente** una risorsa grezza, per esempio memoria ottenuta con `new` (Corso 4). La copia membro per membro copia il **puntatore**, non i dati: due oggetti finiscono per condividere la stessa memoria e la liberano due volte (*double free*), con un crash.

> **Regola del tre**: se devi scrivere **uno** tra distruttore, costruttore di copia e assegnamento di copia, quasi certamente devi scriverli **tutti e tre**. Con C++11 si aggiungono costruttore e assegnamento di **spostamento**: **regola del cinque** (Corso 6).

Se un oggetto **non deve** essere copiato (un file aperto, una connessione, un mutex), vieta la copia esplicitamente:

```cpp run
#include <iostream>
using namespace std;

class Connessione {
public:
    Connessione() { cout << "apro" << endl; }
    ~Connessione() { cout << "chiudo" << endl; }
    Connessione(const Connessione&) = delete;             // niente copie
    Connessione& operator=(const Connessione&) = delete;
};

int main() {
    Connessione c;
    // Connessione d = c;   // errore: use of deleted function
    return 0;
}
```

```output
apro
chiudo
```

:::quiz
? Che cosa ottieni scrivendo `T(const T&) = delete;`?
- Una copia più veloce
+ Ogni tentativo di copiare un T diventa un errore di compilazione
- Il compilatore genera una copia profonda
> `= delete` rimuove la funzione: gli errori vengono scoperti subito, non a runtime.
:::

:::sfida
Scrivi la classe `Storico` che tiene un `vector<string>` di operazioni e un contatore **statico** di quante copie sono state fatte. Implementa il costruttore di copia (e l'assegnamento di copia) **in modo esplicito** solo per contare le copie: ogni copia incrementa `copie` e aggiunge all'elenco copiato la voce `"(copia)"`.

Completa il programma lasciando `main` invariato.

```cpp starter
#include <iostream>
#include <string>
#include <vector>
using namespace std;

class Storico {
public:
    Storico() = default;
    // costruttore di copia e assegnamento di copia
    void aggiungi(const string& s) { voci.push_back(s); }
    void stampa() const { for (const auto& v : voci) cout << v << " "; cout << endl; }
    static int quanteCopie() { return copie; }
private:
    vector<string> voci;
    static inline int copie = 0;
};

void mostra(Storico s) { s.stampa(); }    // per valore: copia!

int main() {
    Storico a;
    a.aggiungi("apri");
    a.aggiungi("salva");
    Storico b = a;
    b.aggiungi("chiudi");
    mostra(a);
    Storico c;
    c = b;
    a.stampa(); b.stampa(); c.stampa();
    cout << "Copie: " << Storico::quanteCopie() << endl;
    return 0;
}
```

```test
apri salva (copia) 
apri salva 
apri salva (copia) chiudi 
apri salva (copia) chiudi (copia) 
Copie: 3
```

hint: `Storico(const Storico& o) : voci(o.voci) { voci.push_back("(copia)"); copie++; }`
hint: `Storico& operator=(const Storico& o) { if (this != &o) { voci = o.voci; voci.push_back("(copia)"); copie++; } return *this; }`

```cpp solution
#include <iostream>
#include <string>
#include <vector>
using namespace std;

class Storico {
public:
    Storico() = default;
    Storico(const Storico& o) : voci(o.voci) {
        voci.push_back("(copia)");
        copie++;
    }
    Storico& operator=(const Storico& o) {
        if (this != &o) {
            voci = o.voci;
            voci.push_back("(copia)");
            copie++;
        }
        return *this;
    }
    void aggiungi(const string& s) { voci.push_back(s); }
    void stampa() const { for (const auto& v : voci) cout << v << " "; cout << endl; }
    static int quanteCopie() { return copie; }
private:
    vector<string> voci;
    static inline int copie = 0;
};

void mostra(Storico s) { s.stampa(); }

int main() {
    Storico a;
    a.aggiungi("apri");
    a.aggiungi("salva");
    Storico b = a;
    b.aggiungi("chiudi");
    mostra(a);
    Storico c;
    c = b;
    a.stampa(); b.stampa(); c.stampa();
    cout << "Copie: " << Storico::quanteCopie() << endl;
    return 0;
}
```
:::

:::recap
- Copiare usa il costruttore di copia (nuovo oggetto) o l'assegnamento di copia (oggetto esistente).
- Regola dello zero: con membri ben fatti non scrivere funzioni speciali.
- Regola del tre/cinque: se ne scrivi una, probabilmente servono tutte.
- `= delete` vieta la copia degli oggetti che non devono essere duplicati.
:::
