---
title: Specializzazione dei template e SFINAE
goal: Personalizzare i template per tipi specifici e capire la tecnica SFINAE con enable_if.
minutes: 20
---

## Specializzazione completa e parziale
A volte un template generico va bene per quasi tutti i tipi, ma per alcuni serve un comportamento diverso. Una **specializzazione** fornisce l'implementazione dedicata:

```cpp run
#include <iostream>
#include <string>
#include <vector>
using namespace std;

template <typename T>
struct Nome { static string get() { return "tipo sconosciuto"; } };

template <> struct Nome<int> { static string get() { return "int"; } };        // completa
template <> struct Nome<string> { static string get() { return "string"; } };

template <typename T>
struct Nome<vector<T>> {                                                         // parziale
    static string get() { return "vector di " + Nome<T>::get(); }
};

template <typename T>
struct Nome<T*> { static string get() { return "puntatore a " + Nome<T>::get(); } };

int main() {
    cout << Nome<int>::get() << endl;
    cout << Nome<vector<vector<string>>>::get() << endl;
    cout << Nome<int*>::get() << endl;
    cout << Nome<double>::get() << endl;
    return 0;
}
```

```output
int
vector di vector di string
puntatore a int
tipo sconosciuto
```

- **Completa** (`template <>`): per un tipo preciso.
- **Parziale**: per una famiglia di tipi (tutti i `vector<T>`, tutti i puntatori). Esiste solo per i template di **classe**; per le funzioni si usa l'overloading.
- Il compilatore sceglie la specializzazione **più specifica** che corrisponde.

:::quiz
? Le funzioni template ammettono la specializzazione parziale?
- Sì, come le classi
+ No: per le funzioni si usa l'overloading
> Una seconda funzione template sovraccaricata ottiene lo stesso effetto.
:::

## SFINAE: Substitution Failure Is Not An Error
Quando il compilatore valuta un overload template, sostituisce i tipi nella firma. Se la sostituzione produce un tipo non valido, quell'overload viene semplicemente **scartato** invece di dare errore. Sfruttando questa regola si possono **abilitare** funzioni solo per certi tipi, con `std::enable_if`:

```cpp run
#include <iostream>
#include <string>
#include <type_traits>
using namespace std;

template <typename T, enable_if_t<is_integral_v<T>, int> = 0>
string descrivi(T x) { return "intero, " + string(x % 2 == 0 ? "pari" : "dispari"); }

template <typename T, enable_if_t<is_floating_point_v<T>, int> = 0>
string descrivi(T x) { return "reale, parte intera " + to_string((long long)x); }

int main() {
    cout << descrivi(7) << endl;
    cout << descrivi(4.8) << endl;
    // descrivi("ciao");   // nessun overload valido: errore
    return 0;
}
```

```output
intero, dispari
reale, parte intera 4
```

> SFINAE è potente ma difficile da leggere e produce errori criptici. In C++20 i **concepts** (prossima lezione) fanno la stessa cosa in modo chiaro: `template <std::integral T>`. Devi comunque saper leggere SFINAE, perché è ovunque nel codice esistente e nella libreria standard.

:::quiz
? Che cosa succede se nessun overload sopravvive alla sostituzione?
+ Errore di compilazione: nessuna funzione corrispondente
- Viene chiamata la prima funzione dichiarata
- Il programma crasha a runtime
> SFINAE scarta i candidati non validi, ma se non ne resta nessuno la chiamata non compila.
:::

:::sfida
Scrivi un template di classe `Serializza<T>` con un metodo statico `string fai(const T&)` e le specializzazioni:

- generica: usa `ostringstream` con `<<`;
- `bool`: restituisce `si`/`no`;
- `string`: mette il testo tra virgolette;
- parziale per `vector<T>`: `[a, b, c]` usando ricorsivamente `Serializza<T>`;
- parziale per `pair<A, B>`: `(a: b)`.

```cpp starter
#include <iostream>
#include <sstream>
#include <string>
#include <utility>
#include <vector>
using namespace std;

// scrivi Serializza e le specializzazioni

int main() {
    cout << Serializza<int>::fai(42) << endl;
    cout << Serializza<bool>::fai(true) << endl;
    cout << Serializza<string>::fai("ciao") << endl;
    cout << Serializza<vector<int>>::fai({1, 2, 3}) << endl;
    cout << Serializza<vector<pair<string, bool>>>::fai({{"luce", true}, {"gas", false}}) << endl;
    cout << Serializza<vector<double>>::fai({}) << endl;
    return 0;
}
```

```test
42
si
"ciao"
[1, 2, 3]
[("luce": si), ("gas": no)]
[]
```

hint: `template <typename T> struct Serializza<vector<T>> { static string fai(const vector<T>& v) { string s = "["; for (size_t i = 0; i < v.size(); i++) s += (i ? ", " : "") + Serializza<T>::fai(v[i]); return s + "]"; } };`
hint: Per pair: `template <typename A, typename B> struct Serializza<pair<A, B>> { static string fai(const pair<A, B>& p) { return "(" + Serializza<A>::fai(p.first) + ": " + Serializza<B>::fai(p.second) + ")"; } };`

```cpp solution
#include <iostream>
#include <sstream>
#include <string>
#include <utility>
#include <vector>
using namespace std;

template <typename T>
struct Serializza {
    static string fai(const T& x) { ostringstream os; os << x; return os.str(); }
};

template <> struct Serializza<bool> {
    static string fai(const bool& b) { return b ? "si" : "no"; }
};

template <> struct Serializza<string> {
    static string fai(const string& s) { return "\"" + s + "\""; }
};

template <typename T>
struct Serializza<vector<T>> {
    static string fai(const vector<T>& v) {
        string s = "[";
        for (size_t i = 0; i < v.size(); i++) s += (i ? ", " : "") + Serializza<T>::fai(v[i]);
        return s + "]";
    }
};

template <typename A, typename B>
struct Serializza<pair<A, B>> {
    static string fai(const pair<A, B>& p) {
        return "(" + Serializza<A>::fai(p.first) + ": " + Serializza<B>::fai(p.second) + ")";
    }
};

int main() {
    cout << Serializza<int>::fai(42) << endl;
    cout << Serializza<bool>::fai(true) << endl;
    cout << Serializza<string>::fai("ciao") << endl;
    cout << Serializza<vector<int>>::fai({1, 2, 3}) << endl;
    cout << Serializza<vector<pair<string, bool>>>::fai({{"luce", true}, {"gas", false}}) << endl;
    cout << Serializza<vector<double>>::fai({}) << endl;
    return 0;
}
```
:::

:::recap
- La specializzazione completa fornisce un'implementazione per un tipo preciso.
- La specializzazione parziale copre famiglie di tipi; esiste solo per i template di classe.
- SFINAE: una sostituzione non valida scarta l'overload invece di dare errore.
- `enable_if` abilita funzioni in base ai tipi; in C++20 i concepts lo sostituiscono.
:::
