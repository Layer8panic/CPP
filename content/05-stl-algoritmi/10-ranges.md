---
title: Ranges e views (C++20)
goal: Scrivere elaborazioni a pipeline con std::ranges e le views pigre.
minutes: 20
---

## Algoritmi sui contenitori interi
In C++20 quasi tutti gli algoritmi hanno una versione nel namespace `std::ranges` che accetta direttamente il **contenitore**, senza `begin()` ed `end()`. In più supportano le **proiezioni**: un modo per dire "confronta usando questo campo".

```cpp run
#include <algorithm>
#include <iostream>
#include <string>
#include <vector>
using namespace std;

struct Film { string titolo; int anno; double voto; };

int main() {
    vector<int> v = {5, 2, 8, 1};
    ranges::sort(v);                                   // niente begin/end
    cout << v.front() << " " << v.back() << endl;

    vector<Film> f = {{"Matrix", 1999, 8.7}, {"Up", 2009, 8.3}, {"Alien", 1979, 8.5}};
    ranges::sort(f, {}, &Film::anno);                  // proiezione: ordina per anno
    for (const auto& x : f) cout << x.titolo << " ";
    cout << endl;
    auto migliore = ranges::max_element(f, {}, &Film::voto);
    cout << "migliore: " << migliore->titolo << endl;
    return 0;
}
```

```output
1 8
Alien Matrix Up 
migliore: Matrix
```

## Le views: elaborazioni pigre a pipeline
Una **view** è una sequenza "virtuale" che trasforma o filtra un'altra **senza copiarla** e **solo quando la percorri** (valutazione pigra). Le views si concatenano con l'operatore `|`, come in una catena di montaggio:

```cpp run
#include <iostream>
#include <ranges>
#include <vector>
using namespace std;

int main() {
    vector<int> v = {1, 2, 3, 4, 5, 6, 7, 8, 9, 10};
    auto pipeline = v
        | views::filter([](int x) { return x % 2 == 0; })   // solo i pari
        | views::transform([](int x) { return x * x; })      // al quadrato
        | views::take(3);                                    // i primi 3
    for (int x : pipeline) cout << x << " ";
    cout << endl;

    for (int i : views::iota(1, 6) | views::reverse) cout << i;   // 54321
    cout << endl;

    vector<string> nomi = {"ada", "bob", "eva"};
    for (auto [i, n] : views::enumerate(nomi)) cout << i << ":" << n << " ";   // C++23
    cout << endl;
    return 0;
}
```

```output
4 16 36 
54321
0:ada 1:bob 2:eva 
```

Nessun vector intermedio viene creato: ogni elemento attraversa la pipeline solo quando serve, e `take(3)` interrompe il lavoro appena ha 3 risultati.

| View utili | Effetto |
|---|---|
| `views::filter(pred)` | tiene gli elementi che soddisfano pred |
| `views::transform(f)` | applica f a ogni elemento |
| `views::take(n)` / `drop(n)` | i primi n / salta i primi n |
| `views::reverse` | al contrario |
| `views::iota(a, b)` | i numeri da a a b−1 |
| `views::keys` / `values` | chiavi o valori di una map |
| `views::split(sep)` | divide in parti |
| `views::enumerate`, `zip`, `chunk` (C++23) | indice+valore, accoppiamento, blocchi |

>! Una view **non possiede** i dati: non deve sopravvivere al contenitore da cui deriva. Per ottenere un contenitore vero dal risultato, in C++23: `auto w = pipeline | ranges::to<vector>();`

:::quiz
? Quando viene eseguita la lambda di `views::transform` in una pipeline?
- Subito, quando si crea la pipeline
+ Solo quando si percorre la view, elemento per elemento
- Mai, se non si chiama ranges::to
> Le views sono pigre: il lavoro avviene durante l'iterazione.
:::

:::quiz
? Che cosa stampa `for (int x : views::iota(0, 10) | views::drop(7)) cout << x;`?
+ 789
- 0123456
- 7
> drop(7) salta i primi sette numeri: restano 7, 8, 9.
:::

:::sfida
Leggi parole fino alla fine dell'input in un `vector<string>`. Con **una pipeline di views** (niente cicli per filtrare o trasformare) stampa, separate da spazio, le parole che:

1. hanno **almeno 4 lettere**,
2. convertite in **maiuscolo**,
3. **saltando** la prima parola che passa il filtro e prendendone **al massimo 3**.

Poi, con `ranges::sort` e una proiezione su `size`, ordina il vector originale per lunghezza (a parità di lunghezza in ordine alfabetico, quindi ordina prima alfabeticamente e poi usa `ranges::stable_sort`) e stampa la parola più lunga.

```cpp starter
#include <algorithm>
#include <cctype>
#include <iostream>
#include <ranges>
#include <string>
#include <vector>
using namespace std;

int main() {
    vector<string> v;
    string s;
    while (cin >> s) v.push_back(s);
    // pipeline
    // ordinamento con proiezione
    return 0;
}
```

```test
il gatto nero salta sul tetto della casa
>>>
NERO SALTA TETTO
Piu lunga: della
```

hint: `auto maiuscolo = [](string w) { for (char& c : w) c = toupper((unsigned char)c); return w; };` poi `v | views::filter(...) | views::transform(maiuscolo) | views::drop(1) | views::take(3)`.
hint: `ranges::sort(v); ranges::stable_sort(v, {}, &string::size);` — dopo, la più lunga è l'ultima con la lunghezza massima; per avere la prima in ordine alfabetico tra le più lunghe usa `ranges::max_element(v, {}, &string::size)` che restituisce la prima.

```cpp solution
#include <algorithm>
#include <cctype>
#include <iostream>
#include <ranges>
#include <string>
#include <vector>
using namespace std;

int main() {
    vector<string> v;
    string s;
    while (cin >> s) v.push_back(s);
    auto maiuscolo = [](string w) {
        for (char& c : w) c = toupper(static_cast<unsigned char>(c));
        return w;
    };
    bool primo = true;
    for (const string& w : v | views::filter([](const string& w) { return w.size() >= 4; })
                             | views::transform(maiuscolo)
                             | views::drop(1)
                             | views::take(3)) {
        cout << (primo ? "" : " ") << w;
        primo = false;
    }
    cout << endl;
    ranges::sort(v);
    ranges::stable_sort(v, {}, &string::size);
    auto lunga = ranges::max_element(v, {}, &string::size);
    if (lunga != v.end()) cout << "Piu lunga: " << *lunga << endl;
    return 0;
}
```
:::

:::recap
- `std::ranges::` offre gli algoritmi direttamente sui contenitori, con proiezioni.
- Le views sono sequenze pigre e senza copie, concatenabili con `|`.
- filter, transform, take, drop, reverse, iota sono le views più usate.
- Una view non possiede i dati; `ranges::to` (C++23) la materializza in un contenitore.
:::
