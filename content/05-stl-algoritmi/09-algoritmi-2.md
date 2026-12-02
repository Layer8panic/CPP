---
title: Algoritmi su sequenze ordinate e partizioni
goal: Sfruttare l'ordinamento con binary_search, lower_bound, merge, partition e nth_element.
minutes: 20
---

## Se è ordinato, cerca in O(log n)
Su un intervallo **ordinato** la libreria offre ricerche logaritmiche:

| Algoritmo | Restituisce |
|---|---|
| `binary_search(b, e, x)` | `true` se x è presente |
| `lower_bound(b, e, x)` | primo elemento **≥ x** |
| `upper_bound(b, e, x)` | primo elemento **> x** |
| `equal_range(b, e, x)` | la coppia (lower, upper): tutte le occorrenze di x |

```cpp run
#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    vector<int> voti = {4, 5, 6, 6, 6, 7, 9, 10};      // già ordinato
    cout << boolalpha << binary_search(voti.begin(), voti.end(), 8) << endl;
    auto [da, a] = equal_range(voti.begin(), voti.end(), 6);
    cout << "voti uguali a 6: " << (a - da) << endl;
    auto it = lower_bound(voti.begin(), voti.end(), 7);
    cout << "voti >= 7: " << (voti.end() - it) << endl;
    // inserire mantenendo l'ordine
    voti.insert(upper_bound(voti.begin(), voti.end(), 8), 8);
    for (int v : voti) cout << v << " ";
    cout << endl;
    return 0;
}
```

```output
false
voti uguali a 6: 3
voti >= 7: 3
4 5 6 6 6 7 8 9 10 
```

>! Usare `binary_search` o `lower_bound` su dati **non ordinati** non dà errore: dà risultati sbagliati. È una precondizione che devi garantire tu.

:::quiz
? In `{1, 3, 3, 5}`, dove punta `lower_bound(..., 4)`?
- al secondo 3
+ al 5
- a end()
> Primo elemento non minore di 4.
:::

## Partizioni e selezione
Non sempre serve ordinare tutto:

- `partition(b, e, pred)` mette **prima** gli elementi che soddisfano il predicato (O(n)); `stable_partition` mantiene l'ordine relativo;
- `nth_element(b, b + k, e)` mette in posizione k l'elemento che ci sarebbe dopo un ordinamento completo, con i minori prima e i maggiori dopo: trova mediane e k-esimi in **O(n)** medio;
- `partial_sort(b, b + k, e)` ordina solo i primi k (le classifiche "top 10").

```cpp run
#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    vector<int> v = {9, 2, 7, 4, 1, 8, 3};
    stable_partition(v.begin(), v.end(), [](int x) { return x % 2 == 0; });
    for (int x : v) cout << x << " ";
    cout << endl;
    vector<int> w = {9, 2, 7, 4, 1, 8, 3};
    nth_element(w.begin(), w.begin() + 3, w.end());
    cout << "mediana: " << w[3] << endl;
    partial_sort(w.begin(), w.begin() + 3, w.end(), greater<int>());
    cout << "top 3: " << w[0] << " " << w[1] << " " << w[2] << endl;
    return 0;
}
```

```output
2 4 8 9 7 1 3 
mediana: 4
top 3: 9 8 7
```

## Fondere e confrontare insiemi ordinati
`merge` fonde due sequenze ordinate in una ordinata in O(n + m). `set_union`, `set_intersection`, `set_difference` calcolano le operazioni insiemistiche su sequenze ordinate.

:::quiz
? Vuoi i 10 prodotti più venduti tra un milione. Quale algoritmo è il più adatto?
- sort completo e poi i primi 10
+ partial_sort (o nth_element seguito da sort dei primi 10)
- binary_search
> Ordinare tutto costa O(n log n); partial_sort costa circa O(n log k).
:::

:::sfida
Leggi due righe: la prima contiene gli studenti iscritti a **Informatica**, la seconda quelli iscritti a **Fisica** (nomi separati da spazio, non ordinati). Stampa:

- `Entrambi: ...` (intersezione), `Solo Informatica: ...` (differenza), `Almeno uno: N` (dimensione dell'unione).

Gli elenchi stampati devono essere in ordine alfabetico. Usa `sort` e gli algoritmi `set_*` con `back_inserter`.

```cpp starter
#include <algorithm>
#include <iostream>
#include <iterator>
#include <sstream>
#include <string>
#include <vector>
using namespace std;

vector<string> leggi_riga() {
    string riga, nome;
    getline(cin, riga);
    istringstream in(riga);
    vector<string> v;
    while (in >> nome) v.push_back(nome);
    return v;
}

int main() {
    vector<string> info = leggi_riga(), fisica = leggi_riga();
    // ordina e usa set_intersection, set_difference, set_union
    return 0;
}
```

```test
eva ada bob ugo
lia bob ada zoe
>>>
Entrambi: ada bob
Solo Informatica: eva ugo
Almeno uno: 6
```

hint: `vector<string> r; set_intersection(a.begin(), a.end(), b.begin(), b.end(), back_inserter(r));`
hint: Prima delle operazioni ordina entrambi i vector: è una precondizione.

```cpp solution
#include <algorithm>
#include <iostream>
#include <iterator>
#include <sstream>
#include <string>
#include <vector>
using namespace std;

vector<string> leggi_riga() {
    string riga, nome;
    getline(cin, riga);
    istringstream in(riga);
    vector<string> v;
    while (in >> nome) v.push_back(nome);
    return v;
}

void stampa(const string& titolo, const vector<string>& v) {
    cout << titolo << ":";
    for (const auto& s : v) cout << " " << s;
    cout << endl;
}

int main() {
    vector<string> info = leggi_riga(), fisica = leggi_riga();
    sort(info.begin(), info.end());
    sort(fisica.begin(), fisica.end());
    vector<string> entrambi, solo, unione;
    set_intersection(info.begin(), info.end(), fisica.begin(), fisica.end(), back_inserter(entrambi));
    set_difference(info.begin(), info.end(), fisica.begin(), fisica.end(), back_inserter(solo));
    set_union(info.begin(), info.end(), fisica.begin(), fisica.end(), back_inserter(unione));
    stampa("Entrambi", entrambi);
    stampa("Solo Informatica", solo);
    cout << "Almeno uno: " << unione.size() << endl;
    return 0;
}
```
:::

:::recap
- Su dati ordinati: `binary_search`, `lower_bound`, `upper_bound`, `equal_range` in O(log n).
- L'ordinamento è una precondizione: su dati non ordinati i risultati sono sbagliati.
- `partition`, `nth_element` e `partial_sort` evitano ordinamenti completi inutili.
- `merge` e `set_*` combinano sequenze ordinate in tempo lineare.
:::
