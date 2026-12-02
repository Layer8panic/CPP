---
title: Strutture collegate: liste e alberi binari di ricerca
goal: Costruire una lista collegata e un albero binario di ricerca con nodi e unique_ptr.
minutes: 20
---

## Nodi collegati
Una **struttura collegata** è fatta di **nodi**: ogni nodo contiene un valore e uno o più collegamenti ad altri nodi. A differenza di un vector, i nodi non sono contigui: inserire o togliere un nodo significa solo cambiare dei collegamenti, senza spostare gli altri.

Nel C++ moderno i collegamenti che **possiedono** il nodo successivo si esprimono con `unique_ptr`: quando un nodo viene distrutto, distrugge a catena i successivi. Niente `delete` manuali.

```cpp run
#include <iostream>
#include <memory>
using namespace std;

struct Nodo {
    int valore;
    unique_ptr<Nodo> prossimo;
};

class Lista {
public:
    void in_testa(int x) { testa = make_unique<Nodo>(Nodo{x, std::move(testa)}); n++; }
    void inverti() {
        unique_ptr<Nodo> precedente;
        while (testa) {
            unique_ptr<Nodo> resto = std::move(testa->prossimo);
            testa->prossimo = std::move(precedente);
            precedente = std::move(testa);
            testa = std::move(resto);
        }
        testa = std::move(precedente);
    }
    void stampa() const {
        for (const Nodo* p = testa.get(); p; p = p->prossimo.get()) cout << p->valore << " -> ";
        cout << "fine (" << n << " nodi)" << endl;
    }
private:
    unique_ptr<Nodo> testa;
    size_t n = 0;
};

int main() {
    Lista l;
    for (int i = 1; i <= 4; i++) l.in_testa(i);
    l.stampa();
    l.inverti();
    l.stampa();
    return 0;
}
```

```output
4 -> 3 -> 2 -> 1 -> fine (4 nodi)
1 -> 2 -> 3 -> 4 -> fine (4 nodi)
```

- Per **percorrere** la lista si usa un puntatore nudo che **osserva** (`const Nodo* p`), ottenuto con `get()`.
- Inserire in testa è O(1); trovare l'elemento i-esimo è O(n).

>! Con liste lunghissime (milioni di nodi) la distruzione a catena è ricorsiva e può esaurire lo stack: le implementazioni robuste distruggono i nodi con un ciclo nel distruttore della lista.

:::quiz
? Perché per scorrere la lista si usa `const Nodo*` e non `unique_ptr<Nodo>`?
+ Perché scorrere significa osservare, non prendere possesso dei nodi
- Perché unique_ptr non si può confrontare con nullptr
- È indifferente
> Copiare o spostare un unique_ptr per scorrere distruggerebbe la struttura.
:::

## Albero binario di ricerca (BST)
Ogni nodo ha un figlio **sinistro** e uno **destro**, con la regola: a sinistra solo valori **minori**, a destra solo valori **maggiori**. Così una ricerca scende di un livello a ogni confronto: O(altezza), cioè O(log n) se l'albero è **bilanciato**. È la struttura alla base di `std::set` e `std::map` (che usano alberi rosso-neri, sempre bilanciati).

```cpp run
#include <iostream>
#include <memory>
using namespace std;

struct NodoA {
    int v;
    unique_ptr<NodoA> sx, dx;
};

void inserisci(unique_ptr<NodoA>& r, int x) {
    if (!r) { r = make_unique<NodoA>(NodoA{x}); return; }
    if (x < r->v) inserisci(r->sx, x);
    else if (x > r->v) inserisci(r->dx, x);   // i duplicati vengono ignorati
}

bool contiene(const NodoA* r, int x) {
    while (r) {
        if (x == r->v) return true;
        r = x < r->v ? r->sx.get() : r->dx.get();
    }
    return false;
}

void in_ordine(const NodoA* r) {             // sinistra, nodo, destra: valori ordinati
    if (!r) return;
    in_ordine(r->sx.get());
    cout << r->v << " ";
    in_ordine(r->dx.get());
}

int main() {
    unique_ptr<NodoA> radice;
    for (int x : {50, 30, 70, 20, 40, 60, 80, 30}) inserisci(radice, x);
    in_ordine(radice.get());
    cout << endl << boolalpha << contiene(radice.get(), 60) << " " << contiene(radice.get(), 65) << endl;
    return 0;
}
```

```output
20 30 40 50 60 70 80 
true false
```

> Se inserisci valori già ordinati (1, 2, 3, …) il BST semplice degenera in una lista: altezza n e operazioni O(n). Gli alberi **bilanciati** (AVL, rosso-neri) si riorganizzano per mantenere l'altezza O(log n).

:::quiz
? La visita "in ordine" (sinistra, nodo, destra) di un BST produce…
- i valori nell'ordine di inserimento
+ i valori in ordine crescente
- i valori a caso
> Per la proprietà del BST, tutto ciò che sta a sinistra è minore e tutto ciò che sta a destra è maggiore.
:::

:::sfida
Estendi il BST con due funzioni ricorsive:

- `int altezza(const NodoA* r)` – numero di livelli (albero vuoto: 0; solo radice: 1);
- `int conta_foglie(const NodoA* r)` – nodi senza figli.

Poi leggi gli interi, inseriscili nell'ordine dato e stampa `Altezza: A`, `Foglie: F` e i valori **dal più grande al più piccolo** (visita destra, nodo, sinistra) separati da spazio.

```cpp starter
#include <algorithm>
#include <iostream>
#include <memory>
using namespace std;

struct NodoA {
    int v;
    unique_ptr<NodoA> sx, dx;
};

void inserisci(unique_ptr<NodoA>& r, int x) {
    if (!r) { r = make_unique<NodoA>(NodoA{x}); return; }
    if (x < r->v) inserisci(r->sx, x);
    else if (x > r->v) inserisci(r->dx, x);
}

// scrivi altezza, conta_foglie e la visita decrescente

int main() {
    unique_ptr<NodoA> radice;
    int x;
    while (cin >> x) inserisci(radice, x);
    // stampa
    return 0;
}
```

```test
50 30 70 20 40 60 80 10
>>>
Altezza: 4
Foglie: 4
80 70 60 50 40 30 20 10
```

```test
1 2 3 4
>>>
Altezza: 4
Foglie: 1
4 3 2 1
```

hint: `int altezza(const NodoA* r) { if (!r) return 0; return 1 + max(altezza(r->sx.get()), altezza(r->dx.get())); }`
hint: Una foglia ha `!r->sx && !r->dx`. Per la stampa senza spazio finale puoi raccogliere i valori in un vector.

```cpp solution
#include <algorithm>
#include <iostream>
#include <memory>
#include <vector>
using namespace std;

struct NodoA {
    int v;
    unique_ptr<NodoA> sx, dx;
};

void inserisci(unique_ptr<NodoA>& r, int x) {
    if (!r) { r = make_unique<NodoA>(NodoA{x}); return; }
    if (x < r->v) inserisci(r->sx, x);
    else if (x > r->v) inserisci(r->dx, x);
}

int altezza(const NodoA* r) {
    if (!r) return 0;
    return 1 + max(altezza(r->sx.get()), altezza(r->dx.get()));
}

int conta_foglie(const NodoA* r) {
    if (!r) return 0;
    if (!r->sx && !r->dx) return 1;
    return conta_foglie(r->sx.get()) + conta_foglie(r->dx.get());
}

void decrescente(const NodoA* r, vector<int>& out) {
    if (!r) return;
    decrescente(r->dx.get(), out);
    out.push_back(r->v);
    decrescente(r->sx.get(), out);
}

int main() {
    unique_ptr<NodoA> radice;
    int x;
    while (cin >> x) inserisci(radice, x);
    cout << "Altezza: " << altezza(radice.get()) << endl;
    cout << "Foglie: " << conta_foglie(radice.get()) << endl;
    vector<int> out;
    decrescente(radice.get(), out);
    for (size_t i = 0; i < out.size(); i++) cout << (i ? " " : "") << out[i];
    cout << endl;
    return 0;
}
```
:::

:::recap
- Le strutture collegate sono nodi uniti da collegamenti; `unique_ptr` esprime il possesso.
- Si percorrono con puntatori nudi che osservano (`get()`).
- Un BST tiene i minori a sinistra e i maggiori a destra: ricerca O(altezza).
- Senza bilanciamento un BST può degenerare; set e map usano alberi bilanciati.
:::
