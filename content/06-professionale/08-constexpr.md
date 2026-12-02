---
title: constexpr, consteval e il calcolo a compilazione
goal: Spostare calcoli dal runtime alla compilazione con constexpr, consteval, if constexpr e static_assert.
minutes: 20
---

## Calcolare mentre si compila
Un valore `constexpr` è calcolato dal **compilatore**: nel programma finale c'è già il risultato. Zero costo a runtime e, bonus, se il calcolo contiene un errore (overflow, accesso fuori dai limiti, undefined behavior) la compilazione **fallisce** invece di produrre un bug silenzioso.

```cpp run
#include <array>
#include <iostream>
using namespace std;

constexpr long long fattoriale(int n) {        // può essere usata a compilazione o a runtime
    long long r = 1;
    for (int i = 2; i <= n; i++) r *= i;
    return r;
}

constexpr array<int, 10> quadrati() {          // tabella generata dal compilatore
    array<int, 10> t{};
    for (int i = 0; i < 10; i++) t[i] = i * i;
    return t;
}

constexpr auto TAB = quadrati();
static_assert(fattoriale(5) == 120);           // verificato durante la compilazione
static_assert(TAB[9] == 81, "tabella sbagliata");

int main() {
    constexpr long long f20 = fattoriale(20);   // calcolato dal compilatore
    int n;
    n = 6;                                      // valore noto solo a runtime
    cout << f20 << " " << fattoriale(n) << " " << TAB[7] << endl;
    return 0;
}
```

```output
2432902008176640000 720 49
```

| Parola chiave | Significato |
|---|---|
| `constexpr` variabile | costante calcolata a compilazione |
| `constexpr` funzione | **può** essere valutata a compilazione (se gli argomenti sono costanti) |
| `consteval` funzione (C++20) | **deve** essere valutata a compilazione |
| `constinit` (C++20) | variabile statica inizializzata a compilazione (ma modificabile) |
| `static_assert(cond, msg)` | controllo eseguito dal compilatore |

:::quiz
? Che cosa succede se `static_assert(sizeof(int) == 8);` è falso sul tuo sistema?
- Il programma stampa un errore all'avvio
+ La compilazione fallisce con un errore
- Viene ignorato in release
> static_assert è un controllo a compilazione: non produce codice.
:::

## if constexpr: rami scelti a compilazione
Nei template, `if constexpr` scarta a compilazione i rami che non servono: il codice del ramo scartato non viene nemmeno istanziato, quindi può contenere operazioni che per quel tipo non compilerebbero.

```cpp run
#include <iostream>
#include <string>
#include <type_traits>
#include <vector>
using namespace std;

template <typename T>
string descrivi(const T& x) {
    if constexpr (is_integral_v<T>) return "intero " + to_string(x);
    else if constexpr (is_floating_point_v<T>) return "reale " + to_string(x);
    else if constexpr (is_same_v<T, string>) return "testo \"" + x + "\"";
    else return "contenitore di " + to_string(x.size()) + " elementi";
}

int main() {
    cout << descrivi(42) << endl;
    cout << descrivi(2.5) << endl;
    cout << descrivi(string("ciao")) << endl;
    cout << descrivi(vector<int>{1, 2, 3}) << endl;
    return 0;
}
```

```output
intero 42
reale 2.500000
testo "ciao"
contenitore di 3 elementi
```

> I **type traits** (`is_integral_v`, `is_same_v`…, header `<type_traits>`) interrogano i tipi a compilazione: li approfondirai nel Corso 7.

:::quiz
? Perché `descrivi(42)` compila anche se l'ultimo ramo usa `x.size()`, che un int non ha?
+ Perché con if constexpr i rami scartati non vengono istanziati per quel tipo
- Perché il compilatore ignora gli errori nei template
- Perché int ha un metodo size()
> Con un if normale tutti i rami devono compilare per ogni tipo.
:::

:::sfida
Scrivi una funzione `consteval` che verifica a compilazione se un numero è primo, e usala per generare una tabella `constexpr` dei primi **N** numeri primi (`constexpr array<int, N> primi<N>()` come template con parametro `size_t N`). Aggiungi uno `static_assert` che controlli che il decimo primo sia 29.

Il programma legge un indice `i` (0-based, tra 0 e 24) e stampa `primo[i] = P` usando una tabella di 25 primi calcolata a compilazione, poi la somma di tutti i 25 primi.

```cpp starter
#include <array>
#include <iostream>
using namespace std;

constexpr bool primo(int n) {
    return false;
}

template <size_t N>
constexpr array<int, N> primi() {
    array<int, N> t{};
    return t;
}

constexpr auto TAB = primi<25>();
// static_assert sul decimo primo

int main() {
    int i;
    cin >> i;
    cout << "primo[" << i << "] = " << TAB[i] << endl;
    int somma = 0;
    for (int p : TAB) somma += p;
    cout << "somma = " << somma << endl;
    return 0;
}
```

```test
0
>>>
primo[0] = 2
somma = 1060
```

```test
24
>>>
primo[24] = 97
somma = 1060
```

hint: `constexpr bool primo(int n) { if (n < 2) return false; for (int d = 2; d * d <= n; d++) if (n % d == 0) return false; return true; }`
hint: In `primi<N>()`: `size_t k = 0; for (int n = 2; k < N; n++) if (primo(n)) t[k++] = n;` e poi `static_assert(TAB[9] == 29);`

```cpp solution
#include <array>
#include <iostream>
using namespace std;

constexpr bool primo(int n) {
    if (n < 2) return false;
    for (int d = 2; d * d <= n; d++) if (n % d == 0) return false;
    return true;
}

template <size_t N>
constexpr array<int, N> primi() {
    array<int, N> t{};
    size_t k = 0;
    for (int n = 2; k < N; n++) if (primo(n)) t[k++] = n;
    return t;
}

constexpr auto TAB = primi<25>();
static_assert(TAB[9] == 29, "il decimo primo deve essere 29");

int main() {
    int i;
    cin >> i;
    cout << "primo[" << i << "] = " << TAB[i] << endl;
    int somma = 0;
    for (int p : TAB) somma += p;
    cout << "somma = " << somma << endl;
    return 0;
}
```
:::

:::recap
- `constexpr` sposta i calcoli alla compilazione; gli errori diventano errori di compilazione.
- `consteval` impone la valutazione a compilazione, `constinit` l'inizializzazione statica.
- `static_assert` verifica condizioni durante la compilazione.
- `if constexpr` scarta i rami inutili nei template.
:::
