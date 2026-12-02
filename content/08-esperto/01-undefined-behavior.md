---
title: Undefined behavior: il contratto con il compilatore
goal: Capire che cos'è l'UB, perché il compilatore lo sfrutta e come difendersene.
minutes: 20
---

## Il contratto
Lo standard C++ descrive che cosa fa un programma **corretto**. Per certe operazioni (dereferenziare un puntatore nullo, uscire dai limiti di un array, overflow di un intero con segno, data race, leggere una variabile non inizializzata…) dice semplicemente: **il comportamento non è definito**. Non "il programma crasha": *qualsiasi cosa* può succedere, anche funzionare per anni e poi rompersi cambiando compilatore o opzioni.

Il motivo è l'efficienza: il compilatore **assume** che l'UB non accada mai, e usa questa assunzione per ottimizzare. Per esempio:

```cpp
bool sempre_vero(int x) { return x + 1 > x; }   // con -O2 diventa "return true;"
```

Poiché l'overflow con segno è UB, il compilatore deduce che `x + 1 > x` è sempre vero, anche per `INT_MAX`. Oppure:

```cpp
int leggi(int* p) {
    int v = *p;              // se p fosse nullo sarebbe UB, quindi p NON è nullo...
    if (p == nullptr) return -1;   // ...e questo controllo viene eliminato!
    return v;
}
```

:::quiz
? Perché il compilatore può eliminare `if (p == nullptr)` dopo `*p`?
+ Perché, avendo già dereferenziato p, assume che non sia nullo (altrimenti ci sarebbe stato UB)
- Perché i controlli su nullptr sono sempre inutili
- È un bug del compilatore
> Il ragionamento è "a ritroso": il programma corretto non avrebbe potuto arrivare lì con p nullo.
:::

## Le forme più comuni
| Categoria | Esempi |
|---|---|
| memoria | fuori dai limiti, use-after-free, double free, dangling reference, null dereference |
| aritmetica | overflow di interi **con segno**, divisione per zero, shift ≥ numero di bit |
| tipi | strict aliasing (leggere un `float` tramite `int*`), oggetti non ancora costruiti |
| inizializzazione | leggere variabili non inizializzate |
| concorrenza | data race |
| libreria | `v[i]` fuori dai limiti, `front()` su un contenitore vuoto, iteratori invalidati, `sort` con un criterio non coerente |

Esistono anche i comportamenti **unspecified** (lo standard ammette più esiti, es. l'ordine di valutazione degli argomenti di una funzione) e **implementation-defined** (decide il compilatore e lo documenta, es. `sizeof(long)`). Sono legali; l'UB no.

## Difendersi
1. **Strumenti**: `-fsanitize=address,undefined` nei test, avvisi al massimo, analisi statica.
2. **Costrutti sicuri**: `at()` nei punti incerti, `std::span`, range-for, smart pointer, `std::optional` invece di puntatori nulli.
3. **constexpr**: nei contesti a compilazione l'UB è un **errore**: il compilatore lo rifiuta. Un ottimo modo per testare piccole funzioni.
4. **Tipi adatti**: `unsigned` per l'aritmetica modulare, `<numeric>` (`std::midpoint`), controlli espliciti prima delle operazioni rischiose; in C++26 le funzioni di aritmetica "saturata" (`std::add_sat`).

```cpp run
#include <climits>
#include <iostream>
#include <numeric>
#include <optional>
using namespace std;

optional<int> somma_sicura(int a, int b) {
    if ((b > 0 && a > INT_MAX - b) || (b < 0 && a < INT_MIN - b)) return nullopt;   // controlla PRIMA
    return a + b;
}

constexpr int dividi(int a, int b) { return a / b; }
// constexpr int x = dividi(1, 0);    // errore di compilazione: l'UB è rilevato

int main() {
    auto r = somma_sicura(INT_MAX, 1);
    cout << (r ? to_string(*r) : "overflow evitato") << endl;
    cout << *somma_sicura(40, 2) << endl;
    cout << midpoint(INT_MAX - 1, INT_MAX - 3) << endl;      // (a+b)/2 andrebbe in overflow
    return 0;
}
```

```output
overflow evitato
42
2147483645
```

:::quiz
? Quale di queste operazioni NON è undefined behavior?
- `int x = INT_MAX; x++;`
+ `unsigned u = 0; u--;`
- `int* p = nullptr; *p = 1;`
> L'aritmetica degli unsigned è definita modulo 2ⁿ: u diventa il valore massimo.
:::

:::sfida
Implementa funzioni **sicure** che non causano mai UB e segnalano i problemi con `optional`:

- `optional<int> moltiplica(int a, int b)` (usa `__builtin_mul_overflow` oppure un calcolo in `long long` con controllo dei limiti);
- `optional<int> elemento(const vector<int>& v, long long i)` (indici negativi o troppo grandi → nullopt);
- `optional<int> shift(int x, int n)` che calcola `x << n` solo se `0 <= n < 31` e `x >= 0` e il risultato sta in un int.

Il programma legge comandi `mul a b`, `get i` (sul vector fisso {10, 20, 30}), `shl x n` e stampa il risultato o `UB evitato`.

```cpp starter
#include <climits>
#include <iostream>
#include <optional>
#include <string>
#include <vector>
using namespace std;

optional<int> moltiplica(int a, int b) { return nullopt; }
optional<int> elemento(const vector<int>& v, long long i) { return nullopt; }
optional<int> shift(int x, int n) { return nullopt; }

int main() {
    vector<int> v = {10, 20, 30};
    string cmd;
    while (cin >> cmd) {
        optional<int> r;
        if (cmd == "mul") { int a, b; cin >> a >> b; r = moltiplica(a, b); }
        else if (cmd == "get") { long long i; cin >> i; r = elemento(v, i); }
        else if (cmd == "shl") { int x, n; cin >> x >> n; r = shift(x, n); }
        if (r) cout << *r << endl; else cout << "UB evitato" << endl;
    }
    return 0;
}
```

```test
mul 1000 1000
mul 100000 100000
mul -2147483648 -1
get 2
get 3
get -1
shl 1 30
shl 1 31
shl 3 30
>>>
1000000
UB evitato
UB evitato
30
UB evitato
UB evitato
1073741824
UB evitato
UB evitato
```

hint: `long long p = (long long)a * b; if (p > INT_MAX || p < INT_MIN) return nullopt; return (int)p;`
hint: Per lo shift: `if (x < 0 || n < 0 || n >= 31) return nullopt; long long r = (long long)x << n; if (r > INT_MAX) return nullopt; return (int)r;`

```cpp solution
#include <climits>
#include <iostream>
#include <optional>
#include <string>
#include <vector>
using namespace std;

optional<int> moltiplica(int a, int b) {
    long long p = (long long)a * b;
    if (p > INT_MAX || p < INT_MIN) return nullopt;
    return (int)p;
}

optional<int> elemento(const vector<int>& v, long long i) {
    if (i < 0 || i >= (long long)v.size()) return nullopt;
    return v[i];
}

optional<int> shift(int x, int n) {
    if (x < 0 || n < 0 || n >= 31) return nullopt;
    long long r = (long long)x << n;
    if (r > INT_MAX) return nullopt;
    return (int)r;
}

int main() {
    vector<int> v = {10, 20, 30};
    string cmd;
    while (cin >> cmd) {
        optional<int> r;
        if (cmd == "mul") { int a, b; cin >> a >> b; r = moltiplica(a, b); }
        else if (cmd == "get") { long long i; cin >> i; r = elemento(v, i); }
        else if (cmd == "shl") { int x, n; cin >> x >> n; r = shift(x, n); }
        if (r) cout << *r << endl; else cout << "UB evitato" << endl;
    }
    return 0;
}
```
:::

:::recap
- L'UB non è "un crash": è l'assenza di qualsiasi garanzia, sfruttata dall'ottimizzatore.
- Il compilatore assume che l'UB non accada e può eliminare controlli "inutili".
- Le forme principali: memoria, aritmetica con segno, tipi, inizializzazione, data race.
- Difese: sanitizer, costrutti sicuri, constexpr, controlli prima delle operazioni rischiose.
:::
