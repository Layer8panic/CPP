---
title: struct: raggruppare dati
goal: Creare tipi nuovi che raggruppano dati correlati e usarli in vector e funzioni.
minutes: 20
---

## Un tipo fatto da te
Per descrivere un libro servono titolo, autore, anno e prezzo. Con quattro variabili separate (o quattro vector paralleli) è facile perdere il filo. Una **struct** crea un **tipo nuovo** che tiene insieme dati che vanno sempre in coppia:

```cpp run
#include <iostream>
#include <string>
using namespace std;

struct Libro {
    string titolo;
    string autore;
    int anno = 0;          // valore predefinito
    double prezzo = 0.0;
};

int main() {
    Libro a;                                           // campi ai valori predefiniti
    a.titolo = "Il nome della rosa";
    a.autore = "Umberto Eco";
    a.anno = 1980;
    Libro b{"Le città invisibili", "Italo Calvino", 1972, 11.5};  // inizializzazione a graffe
    cout << a.titolo << " (" << a.anno << ")" << endl;
    cout << b.autore << ", " << b.prezzo << " euro" << endl;
    return 0;
}
```

```output
Il nome della rosa (1980)
Italo Calvino, 11.5 euro
```

- La definizione della struct **termina con `;`** dopo la graffa: dimenticarlo è un errore classico.
- Ogni variabile di tipo `Libro` è un **oggetto** con i suoi **membri** (campi), a cui si accede con il punto `.`.
- Con le graffe `{...}` i valori vengono assegnati ai campi **nell'ordine** in cui sono dichiarati.

:::quiz
? Che cosa manca in questa definizione? `struct Punto { int x; int y; }`
- Il tipo di ritorno
+ Il punto e virgola dopo la graffa chiusa
- Le parentesi tonde dopo Punto
> Le definizioni di struct e class terminano con `};`.
:::

## Struct, vector e funzioni
Le struct si combinano con tutto ciò che conosci: si mettono nei vector, si passano alle funzioni (per `const&`, sono dati "grandi") e si restituiscono.

```cpp run
#include <iostream>
#include <string>
#include <vector>
using namespace std;

struct Punto {
    double x = 0, y = 0;
};

Punto medio(const Punto& a, const Punto& b) {
    return {(a.x + b.x) / 2, (a.y + b.y) / 2};
}

int main() {
    vector<Punto> percorso = {{0, 0}, {4, 2}, {6, 8}};
    Punto m = medio(percorso[0], percorso.back());
    cout << "Medio: " << m.x << ", " << m.y << endl;
    for (const Punto& p : percorso) cout << "(" << p.x << "," << p.y << ") ";
    cout << endl;
    auto [x, y] = m;            // structured binding (C++17): spacchetta i campi
    cout << x + y << endl;
    return 0;
}
```

```output
Medio: 3, 4
(0,0) (4,2) (6,8) 
7
```

> La **structured binding** `auto [x, y] = m;` crea due variabili con i valori dei campi, nell'ordine di dichiarazione. La userai spesso con le mappe nel Corso 5.

:::quiz
? Come si passa una struct grande a una funzione che deve solo leggerla?
- Per valore
+ Per riferimento const
- Non si può passare una struct a una funzione
> Come per string e vector: `const Tipo&` evita la copia e impedisce modifiche.
:::

:::sfida
Definisci la struct `Prodotto` con `nome` (string), `prezzo` (double) e `quantita` (int). Scrivi la funzione `double valore(const Prodotto& p)` che restituisce prezzo × quantità.

Il programma legge righe `nome prezzo quantita` fino alla fine dell'input e stampa il **valore totale del magazzino** e il **nome del prodotto con il valore più alto**.

```cpp starter
#include <iostream>
#include <string>
#include <vector>
using namespace std;

// definisci Prodotto e valore()

int main() {
    // leggi i prodotti in un vector<Prodotto>
    return 0;
}
```

```test
penne 2.5 10
quaderni 1.2 50
zaino 30 1
>>>
Totale: 115
Piu prezioso: quaderni
```

```test
gomma 0.5 4
>>>
Totale: 2
Piu prezioso: gomma
```

hint: Lettura: `Prodotto p; while (cin >> p.nome >> p.prezzo >> p.quantita) v.push_back(p);`
hint: Per il più prezioso tieni l'indice del migliore e confronta `valore(v[i])`.

```cpp solution
#include <iostream>
#include <string>
#include <vector>
using namespace std;

struct Prodotto {
    string nome;
    double prezzo = 0;
    int quantita = 0;
};

double valore(const Prodotto& p) {
    return p.prezzo * p.quantita;
}

int main() {
    vector<Prodotto> v;
    Prodotto p;
    while (cin >> p.nome >> p.prezzo >> p.quantita) v.push_back(p);
    double totale = 0;
    size_t migliore = 0;
    for (size_t i = 0; i < v.size(); i++) {
        totale += valore(v[i]);
        if (valore(v[i]) > valore(v[migliore])) migliore = i;
    }
    cout << "Totale: " << totale << endl;
    if (!v.empty()) cout << "Piu prezioso: " << v[migliore].nome << endl;
    return 0;
}
```
:::

:::recap
- Una struct crea un tipo nuovo che raggruppa dati correlati; la definizione finisce con `};`.
- Ai membri si accede con il punto; si possono dare valori predefiniti ai campi.
- Le struct si usano in vector e funzioni come qualsiasi altro tipo.
- `auto [a, b] = s;` spacchetta i campi (structured binding).
:::
