---
title: Algoritmi della libreria: cercare, contare, trasformare
goal: Conoscere gli algoritmi più usati di <algorithm> e <numeric> e combinarli.
minutes: 20
---

## Non reinventare la ruota
`<algorithm>` contiene oltre 100 algoritmi testati, ottimizzati e dal nome autoesplicativo. Usarli rende il codice più **corto**, più **chiaro** e spesso più **veloce** di un ciclo scritto a mano. Una panoramica dei più utili:

| Categoria | Algoritmi |
|---|---|
| ricerca | `find`, `find_if`, `binary_search`, `lower_bound`, `search` |
| conteggio e verifica | `count`, `count_if`, `all_of`, `any_of`, `none_of` |
| minimo/massimo | `min_element`, `max_element`, `minmax_element`, `clamp` |
| trasformazione | `transform`, `for_each`, `replace`, `fill`, `iota` |
| aggregazione (`<numeric>`) | `accumulate`, `reduce`, `inner_product`, `partial_sum` |
| riordino | `sort`, `stable_sort`, `reverse`, `rotate`, `shuffle` |

```cpp run
#include <algorithm>
#include <iostream>
#include <numeric>
#include <string>
#include <vector>
using namespace std;

int main() {
    vector<int> v(8);
    iota(v.begin(), v.end(), 1);                          // 1 2 3 ... 8
    cout << boolalpha << all_of(v.begin(), v.end(), [](int x) { return x > 0; }) << endl;
    cout << any_of(v.begin(), v.end(), [](int x) { return x % 7 == 0; }) << endl;

    vector<int> quadrati(v.size());
    transform(v.begin(), v.end(), quadrati.begin(), [](int x) { return x * x; });
    cout << accumulate(quadrati.begin(), quadrati.end(), 0) << endl;   // somma dei quadrati

    auto [mn, mx] = minmax_element(v.begin(), v.end());
    cout << *mn << ".." << *mx << endl;
    cout << clamp(15, 0, 10) << endl;                     // limita al range [0, 10]

    string s = "Programmare in C++";
    transform(s.begin(), s.end(), s.begin(), [](unsigned char c) { return toupper(c); });
    cout << s << endl;

    vector<int> prefissi(v.size());
    partial_sum(v.begin(), v.end(), prefissi.begin());   // somme cumulative
    for (int x : prefissi) cout << x << " ";
    cout << endl;
    return 0;
}
```

```output
true
true
204
1..8
10
PROGRAMMARE IN C++
1 3 6 10 15 21 28 36 
```

:::quiz
? Quale algoritmo usi per sapere se **nessun** elemento è negativo?
- `all_of` con la condizione `x < 0`
+ `none_of` con la condizione `x < 0`
- `count` con 0
> none_of restituisce true se la condizione non vale per nessun elemento.
:::

## accumulate e le sue sorprese
`accumulate(inizio, fine, valore_iniziale, operazione)` combina tutti gli elementi. Il **tipo del valore iniziale** decide il tipo del risultato:

```cpp
vector<double> d = {0.5, 0.5};
accumulate(d.begin(), d.end(), 0);     // 0 è int: risultato 0 (troncamenti!)
accumulate(d.begin(), d.end(), 0.0);   // 1.0, corretto
```

Con un'operazione personalizzata può fare molto più che sommare: concatenare stringhe, calcolare un prodotto, trovare la parola più lunga.

## Algoritmi che "rimuovono"
`remove` e `remove_if` non cancellano davvero: spostano in fondo gli elementi da eliminare e restituiscono la nuova fine logica; poi serve `erase` (idioma erase-remove, oppure `std::erase_if` di C++20, già visto). Lo stesso vale per `unique`.

:::quiz
? Che cosa restituisce `accumulate(v.begin(), v.end(), 0)` se v = {1.5, 2.5}?
- 4.0
+ 3 (perché il valore iniziale è un int)
- Errore di compilazione
> La somma viene accumulata in un int: 0 + 1.5 → 1, 1 + 2.5 → 3.
:::

:::sfida
Leggi numeri interi fino alla fine dell'input e, **senza scrivere nessun ciclo** (solo algoritmi e lambda), stampa:

1. `Somma: S`;
2. `Prodotto dei positivi: P` (usa `accumulate` con una lambda; se non ci sono positivi il prodotto vale 1);
3. `Tutti pari: si/no`;
4. i valori **normalizzati** nell'intervallo [0, 100] con `clamp`, separati da spazio (`Limitati: ...`).

```cpp starter
#include <algorithm>
#include <iostream>
#include <iterator>
#include <numeric>
#include <vector>
using namespace std;

int main() {
    vector<long long> v{istream_iterator<long long>(cin), istream_iterator<long long>()};   // legge tutto
    // completa senza cicli
    return 0;
}
```

```test
4 -3 120 5
>>>
Somma: 126
Prodotto dei positivi: 2400
Tutti pari: no
Limitati: 4 0 100 5
```

```test
2 8
>>>
Somma: 10
Prodotto dei positivi: 16
Tutti pari: si
Limitati: 2 8
```

hint: `accumulate(v.begin(), v.end(), 1LL, [](long long acc, long long x) { return x > 0 ? acc * x : acc; })`
hint: Per stampare senza ciclo: `transform` in un nuovo vector con `clamp(x, 0LL, 100LL)` e poi `copy(w.begin(), w.end(), ostream_iterator<long long>(cout, " "))`.

```cpp solution
#include <algorithm>
#include <iostream>
#include <iterator>
#include <numeric>
#include <vector>
using namespace std;

int main() {
    vector<long long> v{istream_iterator<long long>(cin), istream_iterator<long long>()};
    cout << "Somma: " << accumulate(v.begin(), v.end(), 0LL) << endl;
    cout << "Prodotto dei positivi: "
         << accumulate(v.begin(), v.end(), 1LL, [](long long acc, long long x) { return x > 0 ? acc * x : acc; }) << endl;
    cout << "Tutti pari: " << (all_of(v.begin(), v.end(), [](long long x) { return x % 2 == 0; }) ? "si" : "no") << endl;
    vector<long long> w(v.size());
    transform(v.begin(), v.end(), w.begin(), [](long long x) { return clamp(x, 0LL, 100LL); });
    cout << "Limitati: ";
    copy(w.begin(), w.end(), ostream_iterator<long long>(cout, " "));
    cout << endl;
    return 0;
}
```
:::

:::recap
- `<algorithm>` e `<numeric>` coprono ricerca, conteggio, trasformazione, aggregazione e riordino.
- `all_of`/`any_of`/`none_of` esprimono verifiche in modo leggibile.
- In `accumulate` il tipo del valore iniziale decide il tipo del risultato.
- `remove`/`unique` non cancellano: serve erase (o `std::erase_if`).
:::
