---
title: auto, decltype, structured binding e if con inizializzatore
goal: Usare le comodità del C++ moderno per scrivere codice più corto e più sicuro.
minutes: 20
---

## auto: lascia dedurre il tipo
`auto` fa dedurre al compilatore il tipo di una variabile dal suo inizializzatore. Non è un tipo "dinamico": il tipo è fissato a compilazione, solo non lo scrivi tu.

```cpp
auto n = 42;                         // int
auto pi = 3.14;                      // double
auto nome = std::string("Ada");      // std::string (attenzione: "Ada" da solo sarebbe const char*)
auto it = mappa.find(chiave);        // std::map<std::string, std::vector<int>>::iterator
```

Regole di deduzione da ricordare:

- `auto` **scarta** riferimenti e `const` di primo livello: `auto x = rif_const;` è una **copia** modificabile;
- per avere un riferimento serve scriverlo: `auto& r = v[0];`, `const auto& c = grande;`
- `auto&&` è un riferimento universale (si lega a tutto).

> Usa `auto` quando il tipo è ovvio dal contesto o lunghissimo (iteratori, lambda); scrivi il tipo quando aiuta il lettore. Con `auto` non si dimenticano mai le inizializzazioni: `auto x;` non compila.

:::quiz
? `const std::string& r = s; auto x = r;` Che tipo ha x?
- const std::string&
+ std::string (una copia)
- const std::string
> auto scarta riferimento e const di primo livello: ottieni una copia.
:::

## decltype e i tipi di ritorno dedotti
`decltype(espressione)` dà il tipo **esatto** di un'espressione, riferimenti compresi. Serve soprattutto nei template. Le funzioni possono avere il tipo di ritorno dedotto con `auto`:

```cpp run
#include <iostream>
#include <map>
#include <string>
#include <vector>
using namespace std;

auto media(const vector<double>& v) {          // ritorno dedotto: double
    double s = 0;
    for (double x : v) s += x;
    return v.empty() ? 0.0 : s / v.size();
}

int main() {
    int a = 5;
    decltype(a) b = 7;                          // int
    decltype(a + 0.5) c = 1;                    // double
    cout << b + c << " " << media({1, 2, 4}) << endl;

    map<string, vector<int>> m = {{"x", {1, 2}}, {"y", {3}}};
    for (const auto& [chiave, valori] : m)      // structured binding sulle coppie della map
        cout << chiave << ": " << valori.size() << endl;
    return 0;
}
```

```output
8 2.33333
x: 2
y: 1
```

## Structured binding e if/switch con inizializzatore
Le **structured binding** spacchettano struct, `pair`, `tuple` e array. Unite all'**if con inizializzatore** (C++17), permettono di dichiarare una variabile esattamente nello scope in cui serve:

```cpp run
#include <iostream>
#include <map>
#include <string>
#include <tuple>
using namespace std;

tuple<int, int, int> divmod3(int n) { return {n / 3, n % 3, n}; }

int main() {
    map<string, int> scorte = {{"mele", 4}};
    if (auto [it, nuovo] = scorte.insert({"pere", 2}); nuovo)
        cout << "inserito " << it->first << endl;
    if (auto it = scorte.find("kiwi"); it == scorte.end())   // it visibile solo in if/else
        cout << "kiwi assente" << endl;
    else
        cout << it->second << endl;
    auto [q, r, orig] = divmod3(17);
    cout << orig << " = 3*" << q << " + " << r << endl;
    switch (auto n = scorte.size(); n) {
        case 2: cout << "due voci" << endl; break;
        default: cout << n << " voci" << endl;
    }
    return 0;
}
```

```output
inserito pere
kiwi assente
17 = 3*5 + 2
due voci
```

:::quiz
? Qual è il vantaggio di `if (auto it = m.find(k); it != m.end())`?
+ `it` esiste solo dentro l'if/else, senza "sporcare" lo scope circostante
- È più veloce di find normale
- Evita di dover includere <map>
> Scope minimo = meno errori e nomi riutilizzabili.
:::

:::sfida
Scrivi la funzione `tuple<int, int, double> statistiche(const vector<int>& v)` che restituisce minimo, massimo e media, e la funzione `pair<string, int> piu_frequente(const vector<string>& parole)` (a parità, la prima in ordine alfabetico).

L'input ha una riga di numeri e una riga di parole. Usa **structured binding** per ricevere i risultati e un **if con inizializzatore** per stampare la parola più frequente solo se compare più di una volta (altrimenti `nessuna ripetizione`).

```cpp starter
#include <algorithm>
#include <iostream>
#include <map>
#include <sstream>
#include <string>
#include <tuple>
#include <vector>
using namespace std;

// scrivi statistiche() e piu_frequente()

int main() {
    string r1, r2;
    getline(cin, r1);
    getline(cin, r2);
    vector<int> v;
    vector<string> p;
    { istringstream in(r1); int x; while (in >> x) v.push_back(x); }
    { istringstream in(r2); string w; while (in >> w) p.push_back(w); }
    // usa structured binding e if con inizializzatore
    return 0;
}
```

```test
4 9 2 5
rosso blu rosso verde blu rosso
>>>
min 2, max 9, media 5
rosso x3
```

```test
1 2
uno due tre
>>>
min 1, max 2, media 1.5
nessuna ripetizione
```

hint: `auto [mn, mx] = minmax_element(v.begin(), v.end());` poi `return {*mn, *mx, somma / v.size()};`
hint: `if (auto [parola, n] = piu_frequente(p); n > 1) cout << parola << " x" << n << endl; else cout << "nessuna ripetizione" << endl;`

```cpp solution
#include <algorithm>
#include <iostream>
#include <map>
#include <sstream>
#include <string>
#include <tuple>
#include <vector>
using namespace std;

tuple<int, int, double> statistiche(const vector<int>& v) {
    auto [mn, mx] = minmax_element(v.begin(), v.end());
    double somma = 0;
    for (int x : v) somma += x;
    return {*mn, *mx, somma / v.size()};
}

pair<string, int> piu_frequente(const vector<string>& parole) {
    map<string, int> f;
    for (const auto& w : parole) f[w]++;
    pair<string, int> best{"", 0};
    for (const auto& [w, n] : f) if (n > best.second) best = {w, n};
    return best;
}

int main() {
    string r1, r2;
    getline(cin, r1);
    getline(cin, r2);
    vector<int> v;
    vector<string> p;
    { istringstream in(r1); int x; while (in >> x) v.push_back(x); }
    { istringstream in(r2); string w; while (in >> w) p.push_back(w); }
    auto [mn, mx, media] = statistiche(v);
    cout << "min " << mn << ", max " << mx << ", media " << media << endl;
    if (auto [parola, n] = piu_frequente(p); n > 1) cout << parola << " x" << n << endl;
    else cout << "nessuna ripetizione" << endl;
    return 0;
}
```
:::

:::recap
- `auto` deduce il tipo; scarta riferimenti e const, che vanno scritti esplicitamente.
- `decltype` dà il tipo esatto di un'espressione; le funzioni possono dedurre il ritorno.
- Le structured binding spacchettano pair, tuple, struct e voci delle map.
- if/switch con inizializzatore limitano le variabili allo scope minimo.
:::
