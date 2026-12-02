---
title: Template di funzione
goal: Scrivere funzioni generiche che funzionano con qualsiasi tipo adatto.
minutes: 20
---

## Una funzione, tanti tipi
Hai già usato template senza saperlo: `vector<int>`, `max(a, b)`, `sort`. Un **template** è uno "stampo" da cui il compilatore genera automaticamente il codice per ogni tipo usato. Invece di scrivere `massimo` per int, double, string…:

```cpp run
#include <iostream>
#include <string>
#include <vector>
using namespace std;

template <typename T>
T massimo(const T& a, const T& b) {
    return a < b ? b : a;
}

template <typename T>
void stampa_tutti(const vector<T>& v, const string& sep = " ") {
    for (size_t i = 0; i < v.size(); i++) cout << (i ? sep : "") << v[i];
    cout << endl;
}

int main() {
    cout << massimo(3, 7) << endl;                         // T = int (dedotto)
    cout << massimo(2.5, 1.5) << endl;                     // T = double
    cout << massimo(string("pera"), string("mela")) << endl;
    cout << massimo<double>(3, 4.5) << endl;               // T indicato esplicitamente
    stampa_tutti(vector<string>{"a", "b", "c"}, ", ");
    return 0;
}
```

```output
7
2.5
pera
4.5
a, b, c
```

- `template <typename T>` introduce un **parametro di tipo** (al posto di `typename` si può scrivere `class`).
- Il compilatore **deduce** T dagli argomenti. `massimo(3, 4.5)` invece non compila: T sarebbe int o double? Si risolve indicandolo: `massimo<double>(3, 4.5)`.
- Il codice viene generato (**istanziato**) solo per i tipi effettivamente usati, a tempo di compilazione: nessun costo a runtime.

:::quiz
? Perché `massimo(3, 4.5)` non compila con il template sopra?
+ Il compilatore deduce T = int dal primo argomento e T = double dal secondo: conflitto
- Perché i template non accettano numeri
- Perché manca un #include
> La deduzione deve dare un solo tipo per T.
:::

## Requisiti impliciti
Un template funziona con ogni tipo che supporta le operazioni usate nel corpo. `massimo` richiede l'operatore `<`: con una struct senza `<` l'errore arriva **durante l'istanziazione**, spesso con messaggi lunghissimi. Nel Corso 7 vedrai i **concepts**, che dichiarano i requisiti in modo esplicito e rendono gli errori leggibili. Un'anteprima della sintassi abbreviata di C++20:

```cpp
auto somma(auto a, auto b) { return a + b; }   // template abbreviato: ogni auto è un parametro di tipo
```

## Più parametri, anche non di tipo
Un template può avere più parametri di tipo e anche parametri **valore** (numeri noti a compilazione), come la dimensione di `std::array<T, N>`:

```cpp run
#include <array>
#include <iostream>
#include <string>
using namespace std;

template <typename K, typename V>
void stampa_coppia(const K& k, const V& v) { cout << k << " -> " << v << endl; }

template <typename T, size_t N>
T somma(const array<T, N>& a) {
    T s{};                       // valore "zero" del tipo T
    for (const T& x : a) s += x;
    return s;
}

int main() {
    stampa_coppia("pi", 3.14);
    stampa_coppia(42, string("risposta"));
    array<int, 4> a = {1, 2, 3, 4};
    cout << somma(a) << endl;    // T = int, N = 4 dedotti
    return 0;
}
```

```output
pi -> 3.14
42 -> risposta
10
```

> I template vanno scritti interamente negli **header** (.h): il compilatore deve vedere il corpo per poterlo istanziare. Lo approfondirai nel Corso 6.

:::quiz
? Che cosa vale `T s{};` se T è std::string?
- Una stringa con uno spazio
+ Una stringa vuota
- Errore di compilazione
> `{}` inizializza al valore predefinito: 0 per i numeri, vuoto per stringhe e contenitori.
:::

:::sfida
Scrivi due template di funzione:

- `template <typename T> int conta_maggiori(const vector<T>& v, const T& soglia)` – quanti elementi sono maggiori della soglia;
- `template <typename T> vector<T> inverti_coppie(vector<T> v)` – scambia gli elementi a coppie (0↔1, 2↔3, …; se la lunghezza è dispari l'ultimo resta dov'è).

Il `main` dato li usa con `int` e con `string`.

```cpp starter
#include <iostream>
#include <string>
#include <utility>
#include <vector>
using namespace std;

// scrivi i due template

int main() {
    vector<int> n = {5, 12, 7, 20, 1};
    vector<string> s = {"uno", "due", "tre", "quattro", "cinque"};
    cout << conta_maggiori(n, 6) << endl;
    cout << conta_maggiori(s, string("p")) << endl;
    for (int x : inverti_coppie(n)) cout << x << " ";
    cout << endl;
    for (const auto& x : inverti_coppie(s)) cout << x << " ";
    cout << endl;
    return 0;
}
```

```test
3
3
12 5 20 7 1 
due uno quattro tre cinque 
```

hint: `int c = 0; for (const T& x : v) if (soglia < x) c++; return c;` (usare solo `<` richiede meno al tipo T).
hint: `for (size_t i = 0; i + 1 < v.size(); i += 2) swap(v[i], v[i + 1]); return v;`

```cpp solution
#include <iostream>
#include <string>
#include <utility>
#include <vector>
using namespace std;

template <typename T>
int conta_maggiori(const vector<T>& v, const T& soglia) {
    int c = 0;
    for (const T& x : v) if (soglia < x) c++;
    return c;
}

template <typename T>
vector<T> inverti_coppie(vector<T> v) {
    for (size_t i = 0; i + 1 < v.size(); i += 2) swap(v[i], v[i + 1]);
    return v;
}

int main() {
    vector<int> n = {5, 12, 7, 20, 1};
    vector<string> s = {"uno", "due", "tre", "quattro", "cinque"};
    cout << conta_maggiori(n, 6) << endl;
    cout << conta_maggiori(s, string("p")) << endl;
    for (int x : inverti_coppie(n)) cout << x << " ";
    cout << endl;
    for (const auto& x : inverti_coppie(s)) cout << x << " ";
    cout << endl;
    return 0;
}
```
:::

:::recap
- Un template è uno stampo: il compilatore genera il codice per ogni tipo usato.
- I tipi si deducono dagli argomenti o si indicano con `f<T>(...)`.
- Il template richiede implicitamente le operazioni che usa; i concepts (Corso 7) le rendono esplicite.
- I template possono avere parametri valore, come `size_t N`, e vanno definiti negli header.
:::
