---
title: vector a fondo
goal: Capire capacità, riallocazione, invalidazione e le operazioni efficienti di vector.
minutes: 20
---

## size e capacity
Un `vector` tiene i suoi elementi in un blocco **contiguo** sullo heap, con un po' di spazio in più per crescere:

- `size()` è il numero di elementi presenti;
- `capacity()` è quanti ne stanno nel blocco attuale senza riallocare.

Quando `push_back` trova il blocco pieno, il vector alloca un blocco **più grande** (g++ raddoppia), **sposta** gli elementi e libera il vecchio. Per questo `push_back` è O(1) *ammortizzato*: le riallocazioni sono rare e il loro costo, spalmato su tutti gli inserimenti, è costante.

```cpp run
#include <iostream>
#include <vector>
using namespace std;

int main() {
    vector<int> v;
    size_t ultima = 0;
    for (int i = 0; i < 100; i++) {
        v.push_back(i);
        if (v.capacity() != ultima) {
            cout << "size " << v.size() << " -> capacity " << v.capacity() << endl;
            ultima = v.capacity();
        }
    }
    vector<int> w;
    w.reserve(100);                          // un'unica allocazione
    cout << "con reserve: capacity " << w.capacity() << ", size " << w.size() << endl;
    return 0;
}
```

```output
size 1 -> capacity 1
size 2 -> capacity 2
size 3 -> capacity 4
size 5 -> capacity 8
size 9 -> capacity 16
size 17 -> capacity 32
size 33 -> capacity 64
size 65 -> capacity 128
con reserve: capacity 100, size 0
```

> Se sai in anticipo quanti elementi inserirai, chiama `reserve(n)`: eviti tutte le riallocazioni intermedie.

:::quiz
? Qual è la differenza tra `v.reserve(100)` e `v.resize(100)`?
+ reserve prepara lo spazio senza creare elementi; resize crea davvero 100 elementi
- Nessuna
- reserve crea 100 elementi a zero, resize no
> Dopo reserve(100) size è ancora 0; dopo resize(100) size è 100.
:::

## Invalidazione di iteratori e riferimenti
Quando il vector rialloca, gli elementi **cambiano indirizzo**: puntatori, riferimenti e iteratori agli elementi precedenti diventano **pendenti** (dangling).

```cpp
vector<int> v = {1, 2, 3};
int& primo = v[0];
v.push_back(4);        // può riallocare!
cout << primo;         // undefined behavior se c'è stata una riallocazione
```

Lo stesso vale per `insert` ed `erase` nel mezzo (che spostano gli elementi successivi). Regola: **non conservare riferimenti a elementi di un vector che sta cambiando dimensione**; conserva gli indici.

## Operazioni efficienti
- `emplace_back(args...)` costruisce l'elemento **direttamente** nel vector, senza creare un temporaneo da copiare/spostare.
- Inserire o cancellare **in mezzo** è O(n): tutti gli elementi successivi si spostano. Se l'ordine non conta, per cancellare l'elemento i scambialo con l'ultimo e fai `pop_back()`: O(1).
- L'idioma **erase-remove** (o `std::erase_if` in C++20) elimina tutti gli elementi che rispettano una condizione in un'unica passata O(n).

```cpp run
#include <iostream>
#include <string>
#include <utility>
#include <vector>
using namespace std;

int main() {
    vector<pair<string, int>> v;
    v.emplace_back("ada", 36);                  // costruisce la coppia sul posto
    v.emplace_back("bob", 17);
    v.emplace_back("eva", 15);
    v.emplace_back("ugo", 52);
    erase_if(v, [](const auto& p) { return p.second < 18; });   // C++20
    for (const auto& [nome, eta] : v) cout << nome << " " << eta << endl;
    vector<int> n = {5, 8, 2, 9};
    swap(n[1], n.back());                       // rimozione O(1) di n[1] (ordine non conservato)
    n.pop_back();
    for (int x : n) cout << x << " ";
    cout << endl;
    return 0;
}
```

```output
ada 36
ugo 52
5 9 2 
```

:::quiz
? Perché `erase_if` è meglio di chiamare `erase` dentro un ciclo per ogni elemento da togliere?
- Perché erase non esiste per i vector
+ Perché fa tutto in un'unica passata O(n), mentre erase ripetuti costano O(n²)
- Perché erase_if non sposta gli elementi
> Ogni erase singolo sposta tutti gli elementi successivi.
:::

:::sfida
Leggi interi fino alla fine dell'input. Poi:

1. rimuovi **tutti i numeri negativi** con `erase_if`;
2. rimuovi i **duplicati** lasciando una sola copia di ciascun valore (puoi ordinare: usa `sort` + `unique` + `erase`);
3. stampa `size` e gli elementi rimasti separati da spazio;
4. chiama `shrink_to_fit()` e stampa `capacity == size: si` se dopo la chiamata coincidono (con g++ è così).

```cpp starter
#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    vector<int> v;
    int x;
    while (cin >> x) v.push_back(x);
    // completa
    return 0;
}
```

```test
4 -2 7 4 0 -9 7 7 1
>>>
size 4: 0 1 4 7
capacity == size: si
```

```test
-1 -2
>>>
size 0:
capacity == size: si
```

hint: `sort(v.begin(), v.end()); v.erase(unique(v.begin(), v.end()), v.end());` — `unique` sposta i duplicati adiacenti in fondo e restituisce la nuova fine.
hint: Stampa con `cout << "size " << v.size() << ":"; for (int y : v) cout << " " << y;`

```cpp solution
#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    vector<int> v;
    int x;
    while (cin >> x) v.push_back(x);
    erase_if(v, [](int n) { return n < 0; });
    sort(v.begin(), v.end());
    v.erase(unique(v.begin(), v.end()), v.end());
    cout << "size " << v.size() << ":";
    for (int y : v) cout << " " << y;
    cout << endl;
    v.shrink_to_fit();
    cout << "capacity == size: " << (v.capacity() == v.size() ? "si" : "no") << endl;
    return 0;
}
```
:::

:::recap
- `size` è quanti elementi ci sono, `capacity` quanti ne entrano senza riallocare.
- `push_back` è O(1) ammortizzato; `reserve` evita le riallocazioni.
- Le riallocazioni invalidano puntatori, riferimenti e iteratori agli elementi.
- `emplace_back`, `erase_if` e lo scambio con l'ultimo rendono le operazioni efficienti.
:::
