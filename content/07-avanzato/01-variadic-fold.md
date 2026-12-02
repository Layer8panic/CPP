---
title: Template variadici e fold expression
goal: Scrivere template con un numero qualsiasi di argomenti ed elaborarli con le fold expression.
minutes: 20
---

## Pacchetti di parametri
Un **template variadico** accetta un numero qualsiasi di argomenti di tipi qualsiasi. `typename... Ts` dichiara un **pacchetto di tipi**, `Ts... args` un **pacchetto di argomenti**; `sizeof...(args)` dice quanti sono.

Prima di C++17 i pacchetti si elaboravano con la ricorsione (un caso base più un caso che "stacca" il primo argomento). Da C++17 ci sono le **fold expression**, che applicano un operatore a tutto il pacchetto:

```cpp run
#include <iostream>
#include <string>
using namespace std;

template <typename... Ts>
auto somma(Ts... xs) { return (xs + ... + 0); }            // fold binaria: x1 + (x2 + (... + 0))

template <typename... Ts>
bool tutti_positivi(Ts... xs) { return ((xs > 0) && ...); }  // fold unaria con &&

template <typename... Ts>
void stampa(const Ts&... xs) {
    ((cout << xs << ' '), ...);                              // fold sull'operatore virgola
    cout << "(" << sizeof...(xs) << " argomenti)" << endl;
}

// la versione "classica" ricorsiva, prima di C++17
void stampa_ric() { cout << endl; }
template <typename T, typename... Resto>
void stampa_ric(const T& primo, const Resto&... resto) {
    cout << primo << ";";
    stampa_ric(resto...);                                    // espansione del pacchetto
}

int main() {
    cout << somma(1, 2, 3, 4) << " " << somma(1.5, 2) << " " << somma() << endl;
    cout << boolalpha << tutti_positivi(3, 7, 1) << " " << tutti_positivi(3, -7) << endl;
    stampa("ciao", 42, 3.14, 'x');
    stampa_ric(1, "due", 3.0);
    return 0;
}
```

```output
10 3.5 0
true false
ciao 42 3.14 x (4 argomenti)
1;due;3;
```

| Forma | Espansione |
|---|---|
| `(xs op ...)` | x1 op (x2 op (… op xn)) |
| `(... op xs)` | ((x1 op x2) op …) op xn |
| `(xs op ... op init)` | con valore iniziale (necessario se il pacchetto può essere vuoto) |

:::quiz
? Che cosa restituisce `sizeof...(args)`?
+ Il numero di argomenti nel pacchetto
- La dimensione in byte di tutti gli argomenti
- La dimensione del primo argomento
> È un valore noto a compilazione.
:::

## Espandere un pacchetto con uno schema
`pattern...` applica lo schema a ogni elemento: `f(args)...` diventa `f(a1), f(a2), …`; `std::forward<Args>(args)...` (Corso 6) è esattamente questo. Un esempio utile: costruire un vector da argomenti eterogenei convertendoli in stringa.

```cpp run
#include <iostream>
#include <string>
#include <vector>
using namespace std;

string a_testo(const string& s) { return s; }
string a_testo(const char* s) { return s; }
template <typename T> string a_testo(const T& x) { return to_string(x); }

template <typename... Ts>
vector<string> come_stringhe(const Ts&... xs) {
    return {a_testo(xs)...};               // espansione: {a_testo(x1), a_testo(x2), ...}
}

int main() {
    for (const auto& s : come_stringhe(7, "otto", 9.5, string("dieci"))) cout << "[" << s << "]";
    cout << endl;
    return 0;
}
```

```output
[7][otto][9.500000][dieci]
```

:::quiz
? Perché `somma()` senza argomenti funziona nell'esempio?
- Perché il compilatore aggiunge uno 0 automaticamente
+ Perché la fold binaria ha il valore iniziale 0
- Non funziona
> Una fold unaria con + su un pacchetto vuoto non compilerebbe.
:::

:::sfida
Scrivi tre template variadici:

- `massimo(x1, x2, ...)` che restituisce il massimo (almeno un argomento; usa una fold con un lambda o con `std::max` e una variabile);
- `concatena(sep, x1, x2, ...)` che restituisce una stringa con gli argomenti (stampabili con `<<`) separati da `sep`;
- `conta_se(pred, x1, x2, ...)` che conta quanti argomenti soddisfano il predicato.

```cpp starter
#include <iostream>
#include <sstream>
#include <string>
using namespace std;

// scrivi massimo, concatena, conta_se

int main() {
    cout << massimo(4, 9, 2) << " " << massimo(2.5) << " " << massimo(-1, -7) << endl;
    cout << concatena(", ", 1, "due", 3.5) << endl;
    cout << concatena("-", 'a') << endl;
    cout << conta_se([](int x) { return x % 2 == 0; }, 1, 2, 3, 4, 6) << endl;
    return 0;
}
```

```test
9 2.5 -1
1, due, 3.5
a
3
```

hint: `template <typename T, typename... Ts> T massimo(T primo, Ts... resto) { T m = primo; ((m = resto > m ? resto : m), ...); return m; }`
hint: Per concatena usa un `ostringstream os;` e un flag `bool primo = true;` dentro una fold sulla virgola: `((os << (primo ? "" : sep) << xs, primo = false), ...);`

```cpp solution
#include <iostream>
#include <sstream>
#include <string>
using namespace std;

template <typename T, typename... Ts>
T massimo(T primo, Ts... resto) {
    T m = primo;
    ((m = resto > m ? resto : m), ...);
    return m;
}

template <typename... Ts>
string concatena(const string& sep, const Ts&... xs) {
    ostringstream os;
    bool primo = true;
    ((os << (primo ? "" : sep) << xs, primo = false), ...);
    return os.str();
}

template <typename P, typename... Ts>
int conta_se(P pred, const Ts&... xs) {
    return (0 + ... + (pred(xs) ? 1 : 0));
}

int main() {
    cout << massimo(4, 9, 2) << " " << massimo(2.5) << " " << massimo(-1, -7) << endl;
    cout << concatena(", ", 1, "due", 3.5) << endl;
    cout << concatena("-", 'a') << endl;
    cout << conta_se([](int x) { return x % 2 == 0; }, 1, 2, 3, 4, 6) << endl;
    return 0;
}
```
:::

:::recap
- `typename... Ts` e `Ts... args` dichiarano pacchetti di tipi e di argomenti.
- Le fold expression applicano un operatore a tutto il pacchetto, con o senza valore iniziale.
- `pattern...` espande uno schema su ogni elemento del pacchetto.
- Prima di C++17 si usava la ricorsione con un caso base.
:::
