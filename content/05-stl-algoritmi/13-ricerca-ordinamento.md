---
title: Ricerca binaria e algoritmi di ordinamento
goal: Implementare la ricerca binaria e capire come funzionano insertion sort e merge sort.
minutes: 20
---

## La ricerca binaria
Cercare in un elenco **ordinato** è come cercare una parola nel dizionario: apri a metà, decidi se andare a destra o a sinistra, e dimezzi lo spazio a ogni passo. Con un milione di elementi bastano circa **20 confronti**: O(log n).

```cpp run
#include <iostream>
#include <vector>
using namespace std;

// restituisce l'indice di x, oppure -1
int ricerca_binaria(const vector<int>& v, int x) {
    int lo = 0, hi = (int)v.size() - 1;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;      // evita l'overflow di (lo + hi) / 2
        if (v[mid] == x) return mid;
        if (v[mid] < x) lo = mid + 1;       // x è a destra
        else hi = mid - 1;                  // x è a sinistra
    }
    return -1;
}

int main() {
    vector<int> v = {2, 5, 8, 12, 16, 23, 38, 56, 72, 91};
    cout << ricerca_binaria(v, 23) << " " << ricerca_binaria(v, 7) << endl;
    return 0;
}
```

```output
5 -1
```

>! La ricerca binaria è famosa per gli errori "di un'unità": `<` invece di `<=`, `hi = mid` invece di `mid - 1` producono cicli infiniti o elementi saltati. Scrivi sempre l'**invariante**: "se x c'è, sta tra lo e hi".

:::quiz
? Quanti confronti servono al massimo per cercare in 1 000 000 di elementi ordinati?
- 1 000 000
- 1 000
+ circa 20
> log₂(1 000 000) ≈ 20.
:::

## Ordinamenti semplici: O(n²)
L'**insertion sort** funziona come quando ordini le carte in mano: prendi la carta successiva e la fai scorrere a sinistra finché non trova il suo posto. È O(n²) nel caso peggiore, ma velocissimo su elenchi **piccoli o quasi ordinati** (per questo `std::sort` lo usa internamente per i pezzi piccoli).

```cpp
void insertion_sort(vector<int>& v) {
    for (size_t i = 1; i < v.size(); i++) {
        int x = v[i];
        size_t j = i;
        while (j > 0 && v[j - 1] > x) { v[j] = v[j - 1]; j--; }
        v[j] = x;
    }
}
```

## Merge sort: divide et impera, O(n log n)
Il **merge sort** divide l'elenco a metà, ordina **ricorsivamente** le due metà e poi le **fonde** (merge) in tempo lineare. Le divisioni sono log n livelli, ognuno costa O(n): totale O(n log n), sempre, anche nel caso peggiore. È **stabile** (non scambia elementi uguali).

```cpp run
#include <iostream>
#include <vector>
using namespace std;

void merge_sort(vector<int>& v, size_t lo, size_t hi) {    // ordina [lo, hi)
    if (hi - lo < 2) return;                                // caso base
    size_t mid = lo + (hi - lo) / 2;
    merge_sort(v, lo, mid);
    merge_sort(v, mid, hi);
    vector<int> tmp;
    tmp.reserve(hi - lo);
    size_t i = lo, j = mid;
    while (i < mid && j < hi) tmp.push_back(v[i] <= v[j] ? v[i++] : v[j++]);
    while (i < mid) tmp.push_back(v[i++]);
    while (j < hi) tmp.push_back(v[j++]);
    for (size_t k = 0; k < tmp.size(); k++) v[lo + k] = tmp[k];
}

int main() {
    vector<int> v = {38, 27, 43, 3, 9, 82, 10};
    merge_sort(v, 0, v.size());
    for (int x : v) cout << x << " ";
    cout << endl;
    return 0;
}
```

```output
3 9 10 27 38 43 82 
```

> `std::sort` usa l'**introsort** (quicksort + heapsort + insertion sort): O(n log n) garantito e molto veloce in pratica. `std::stable_sort` usa un merge sort. Nella pratica usa sempre quelli della libreria; implementarli serve a capire e a superare i colloqui.

:::quiz
? Perché il merge sort è O(n log n)?
+ Ci sono log n livelli di divisione e ogni livello di fusioni costa O(n)
- Perché confronta ogni elemento con tutti gli altri
- Perché usa la ricerca binaria
> Dimezzare porta a log n livelli; ogni livello tocca tutti gli n elementi una volta.
:::

:::sfida
**Conta le inversioni.** Un'inversione è una coppia di posizioni i < j con `v[i] > v[j]`: misura quanto un elenco è "disordinato". Con due cicli annidati costa O(n²); modifica il **merge sort** per contarle in O(n log n): durante la fusione, quando prendi un elemento dalla metà destra, tutti gli elementi **ancora rimasti** nella metà sinistra formano un'inversione con lui.

Leggi gli interi e stampa il numero di inversioni (usa `long long`).

```cpp starter
#include <iostream>
#include <vector>
using namespace std;

long long conta(vector<int>& v, size_t lo, size_t hi) {
    // merge sort che restituisce il numero di inversioni in [lo, hi)
    return 0;
}

int main() {
    vector<int> v;
    int x;
    while (cin >> x) v.push_back(x);
    cout << conta(v, 0, v.size()) << endl;
    return 0;
}
```

```test
2 4 1 3 5
>>>
3
```

```test
5 4 3 2 1
>>>
10
```

```test
1 2 3
>>>
0
```

hint: `long long c = conta(v, lo, mid) + conta(v, mid, hi);` poi nella fusione: quando `v[j] < v[i]` aggiungi `mid - i` a c.
hint: Usa `<=` per prendere dalla sinistra in caso di parità: gli elementi uguali non sono inversioni.

```cpp solution
#include <iostream>
#include <vector>
using namespace std;

long long conta(vector<int>& v, size_t lo, size_t hi) {
    if (hi - lo < 2) return 0;
    size_t mid = lo + (hi - lo) / 2;
    long long c = conta(v, lo, mid) + conta(v, mid, hi);
    vector<int> tmp;
    tmp.reserve(hi - lo);
    size_t i = lo, j = mid;
    while (i < mid && j < hi) {
        if (v[i] <= v[j]) tmp.push_back(v[i++]);
        else { c += mid - i; tmp.push_back(v[j++]); }
    }
    while (i < mid) tmp.push_back(v[i++]);
    while (j < hi) tmp.push_back(v[j++]);
    for (size_t k = 0; k < tmp.size(); k++) v[lo + k] = tmp[k];
    return c;
}

int main() {
    vector<int> v;
    int x;
    while (cin >> x) v.push_back(x);
    cout << conta(v, 0, v.size()) << endl;
    return 0;
}
```
:::

:::recap
- La ricerca binaria dimezza lo spazio a ogni passo: O(log n) su dati ordinati.
- Attenzione agli errori di un'unità: definisci l'invariante.
- Insertion sort è O(n²) ma ottimo su input piccoli o quasi ordinati.
- Merge sort (divide et impera) è O(n log n) e stabile; nella pratica usa std::sort/stable_sort.
:::
