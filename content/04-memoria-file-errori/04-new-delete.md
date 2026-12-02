---
title: new e delete (e perché evitarli)
goal: Allocare memoria dinamica a mano e riconoscere leak, double free e dangling pointer.
minutes: 20
---

## Allocare sullo heap
`new` crea un oggetto sullo **heap** e restituisce il suo indirizzo; `delete` lo distrugge e libera la memoria. Per gli array: `new T[n]` e `delete[]`.

```cpp run
#include <iostream>
#include <string>
using namespace std;

struct Nodo {
    string nome;
    Nodo(string n) : nome(n) { cout << "creo " << nome << endl; }
    ~Nodo() { cout << "distruggo " << nome << endl; }
};

int main() {
    Nodo* a = new Nodo("A");       // vive finché non chiami delete
    int n = 4;
    int* v = new int[n]{1, 2, 3, 4};  // dimensione decisa a runtime
    cout << a->nome << " " << v[2] << endl;
    delete a;                      // distruttore + liberazione
    delete[] v;                    // per gli array: delete[]
    a = nullptr;                   // buona abitudine: niente puntatori "pendenti"
    return 0;
}
```

```output
creo A
A 3
distruggo A
```

A differenza delle variabili locali, gli oggetti creati con `new` **non muoiono** alla fine del blocco: è il programmatore che deve ricordarsi di chiamare `delete`, esattamente **una volta**, al momento giusto.

:::quiz
? Come si libera la memoria ottenuta con `new double[100]`?
- `delete p;`
+ `delete[] p;`
- Non serve, si libera da sola
> new[] va abbinato a delete[]; mescolarli è undefined behavior.
:::

## I tre errori classici
La gestione manuale è la fonte più famosa di bug in C e C++:

| Errore | Che cosa succede | Conseguenza |
|---|---|---|
| **Memory leak** | dimentichi `delete` | la memoria non torna mai disponibile; i programmi che girano a lungo la esauriscono |
| **Double free** | chiami `delete` due volte sullo stesso puntatore | corruzione dello heap, crash |
| **Dangling pointer** | usi un puntatore dopo il `delete` | legge memoria riutilizzata da altri: comportamento imprevedibile, falle di sicurezza |

```cpp
void rischiosa(bool errore) {
    int* dati = new int[1000];
    if (errore) return;        // LEAK: il delete non viene mai eseguito
    // ...
    delete[] dati;
}
```

Basta un `return` anticipato, un `break` o un'eccezione e il `delete` viene saltato. Più il codice cresce, più è impossibile garantire che ogni `new` abbia esattamente un `delete`.

>! Strumenti come **AddressSanitizer** (`-fsanitize=address`, Corso 6) e **Valgrind** trovano automaticamente leak e accessi a memoria liberata. Ma la soluzione vera è non gestire la memoria a mano.

:::quiz
? Un puntatore usato dopo `delete` si chiama…
- memory leak
+ dangling pointer
- null pointer
> "Pendente": punta a memoria che non gli appartiene più.
:::

## La soluzione: qualcuno che possiede la memoria
Il C++ moderno risolve il problema dando ogni risorsa in **possesso** a un oggetto che la libera nel suo **distruttore**, chiamato automaticamente. Lo fai già usando `vector` e `string`. Nelle prossime tre lezioni vedrai il principio (RAII) e gli **smart pointer** che lo applicano alla memoria.

> Linea guida moderna (C++ Core Guidelines): **niente `new` e `delete` espliciti nel codice applicativo**. Usa contenitori, `make_unique` e `make_shared`.

:::sfida
Il programma sotto crea un array dinamico di `n` interi letti da input, ne calcola la somma e lo **ridimensiona** raddoppiando la capacità quando serve (come fa internamente `vector`). Contiene un **memory leak** e un **errore di delete**: trovali e correggili. L'output deve restare quello dei test.

```cpp starter
#include <iostream>
using namespace std;

int main() {
    int capacita = 2, n = 0;
    int* dati = new int[capacita];
    int x;
    while (cin >> x) {
        if (n == capacita) {
            int* nuovi = new int[capacita * 2];
            for (int i = 0; i < n; i++) nuovi[i] = dati[i];
            dati = nuovi;
            capacita *= 2;
        }
        dati[n++] = x;
    }
    long long somma = 0;
    for (int i = 0; i < n; i++) somma += dati[i];
    cout << "Elementi: " << n << ", capacita: " << capacita << ", somma: " << somma << endl;
    delete dati;
    return 0;
}
```

```test
1
2
3
4
5
>>>
Elementi: 5, capacita: 8, somma: 15
```

```test
7
>>>
Elementi: 1, capacita: 2, somma: 7
```

hint: Quando sostituisci `dati` con `nuovi`, il vecchio blocco va liberato prima: `delete[] dati;`.
hint: Alla fine `delete dati;` è sbagliato per un array: serve `delete[] dati;`.

```cpp solution
#include <iostream>
using namespace std;

int main() {
    int capacita = 2, n = 0;
    int* dati = new int[capacita];
    int x;
    while (cin >> x) {
        if (n == capacita) {
            int* nuovi = new int[capacita * 2];
            for (int i = 0; i < n; i++) nuovi[i] = dati[i];
            delete[] dati;
            dati = nuovi;
            capacita *= 2;
        }
        dati[n++] = x;
    }
    long long somma = 0;
    for (int i = 0; i < n; i++) somma += dati[i];
    cout << "Elementi: " << n << ", capacita: " << capacita << ", somma: " << somma << endl;
    delete[] dati;
    return 0;
}
```
:::

:::recap
- `new` crea sullo heap, `delete` distrugge e libera; per gli array `new[]`/`delete[]`.
- Errori tipici: memory leak, double free, dangling pointer.
- Un `return` o un'eccezione possono saltare il delete: la gestione manuale non scala.
- Nel C++ moderno la memoria la possiedono oggetti (contenitori, smart pointer).
:::
