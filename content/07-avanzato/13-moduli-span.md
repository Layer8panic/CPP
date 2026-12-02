---
title: Moduli, span e mdspan
goal: Conoscere i moduli di C++20 e usare le viste span e mdspan su dati contigui.
minutes: 20
---

## I moduli: addio #include?
Gli `#include` copiano testo: ogni file `.cpp` ricompila da capo migliaia di righe di header, le macro "trapelano" da un file all'altro e l'ordine degli include può cambiare il significato del codice. I **moduli** (C++20) risolvono questi problemi: un modulo viene compilato **una volta**, esporta esplicitamente solo ciò che vuole, e le macro non attraversano i confini.

```cpp
// geometria.cppm — unità di interfaccia del modulo
export module geometria;
import std;                                    // C++23: l'intera libreria standard come modulo

export namespace geo {
    struct Punto { double x, y; };
    double distanza(Punto a, Punto b) { return std::hypot(a.x - b.x, a.y - b.y); }
}
double interna() { return 42; }               // non esportata: invisibile a chi importa
```

```cpp
// main.cpp
import geometria;
import std;
int main() { std::println("{}", geo::distanza({0, 0}, {3, 4})); }
```

Con CMake 3.28+ i moduli si dichiarano con `target_sources(app PUBLIC FILE_SET CXX_MODULES FILES geometria.cppm)`. Il supporto di compilatori e strumenti è ormai solido (MSVC, clang, g++ 15+), ma molti progetti esistenti usano ancora gli header: saper lavorare con entrambi è necessario.

:::quiz
? Quale vantaggio NON è dei moduli?
- Compilazione più veloce
- Le macro non trapelano tra moduli
+ Il programma finale è sempre più veloce a runtime
> I moduli migliorano la compilazione e l'isolamento, non le prestazioni del codice generato.
:::

## std::span: una vista su dati contigui
`std::span<T>` (C++20) è una "finestra" non proprietaria su una sequenza **contigua**: un puntatore più una lunghezza. Sostituisce la vecchia coppia (puntatore, dimensione) e accetta array C, `std::array` e `vector` senza copie. Con `span<const T>` la funzione promette di non modificare i dati.

```cpp run
#include <array>
#include <iostream>
#include <span>
#include <vector>
using namespace std;

void normalizza(span<double> dati) {               // modifica gli elementi originali
    double mx = 0;
    for (double x : dati) mx = max(mx, x);
    if (mx > 0) for (double& x : dati) x /= mx;
}

double media(span<const double> dati) {
    double s = 0;
    for (double x : dati) s += x;
    return dati.empty() ? 0 : s / dati.size();
}

int main() {
    vector<double> v = {2, 4, 8};
    normalizza(v);
    cout << v[0] << " " << v[1] << " " << v[2] << endl;
    double c[] = {1, 2, 3, 4, 5, 6};
    span<double> tutto(c);
    cout << media(tutto.first(2)) << " " << media(tutto.last(3)) << " " << media(tutto.subspan(1, 3)) << endl;
    array<double, 2> a = {10, 20};
    cout << media(a) << endl;
    return 0;
}
```

```output
0.25 0.5 1
1.5 5 3
15
```

## std::mdspan: matrici senza copie (C++23)
`std::mdspan` estende l'idea a più dimensioni: interpreta un blocco contiguo come una matrice (o un tensore), con l'accesso `m[r, c]` (il nuovo operatore `[]` a più argomenti di C++23). È il modo moderno di passare matrici alle funzioni numeriche, senza `vector<vector<T>>` e senza copie.

```cpp
std::vector<double> dati(3 * 4);
std::mdspan m(dati.data(), 3, 4);          // vista 3×4 sugli stessi dati
for (size_t r = 0; r < m.extent(0); r++)
    for (size_t c = 0; c < m.extent(1); c++) m[r, c] = r * 10 + c;
```

:::quiz
? Che cosa succede ai dati originali se una funzione riceve `span<int>` e modifica un elemento?
+ La modifica avviene sui dati originali, perché span è solo una vista
- Viene modificata una copia
- Non compila
> span non possiede né copia i dati; per impedire modifiche si usa span<const int>.
:::

:::sfida
Scrivi la funzione `void media_mobile(span<const double> in, span<double> out, size_t k)` che scrive in `out[i]` la media degli elementi `in[i .. i+k-1]` (finestra di k elementi), per ogni i valido (`out` ha dimensione `in.size() - k + 1`). Usa `subspan` per prendere ogni finestra.

Poi la funzione `double traccia(span<const double> matrice, size_t n)` che, interpretando i dati come una matrice n×n riga per riga, restituisce la somma della diagonale.

Input: `k`, poi i valori. Stampa le medie mobili (1 decimale) e, se il numero di valori è un quadrato perfetto, `traccia: T`.

```cpp starter
#include <cmath>
#include <iomanip>
#include <iostream>
#include <span>
#include <vector>
using namespace std;

void media_mobile(span<const double> in, span<double> out, size_t k) {
}

double traccia(span<const double> matrice, size_t n) {
    return 0;
}

int main() {
    size_t k;
    cin >> k;
    vector<double> v;
    double x;
    while (cin >> x) v.push_back(x);
    vector<double> out(v.size() - k + 1);
    media_mobile(v, out, k);
    cout << fixed << setprecision(1);
    for (double m : out) cout << m << " ";
    cout << endl;
    size_t n = llround(sqrt(v.size()));
    if (n * n == v.size()) cout << "traccia: " << traccia(v, n) << endl;
    return 0;
}
```

```test
3
1 2 3 4 5 6 7 8 9
>>>
2.0 3.0 4.0 5.0 6.0 7.0 8.0 
traccia: 15.0
```

```test
2
10 20 40
>>>
15.0 30.0 
```

hint: `for (size_t i = 0; i < out.size(); i++) { auto f = in.subspan(i, k); double s = 0; for (double y : f) s += y; out[i] = s / k; }`
hint: Elemento (r, c) di una matrice n×n salvata per righe: `matrice[r * n + c]`; la diagonale ha r == c.

```cpp solution
#include <cmath>
#include <iomanip>
#include <iostream>
#include <span>
#include <vector>
using namespace std;

void media_mobile(span<const double> in, span<double> out, size_t k) {
    for (size_t i = 0; i < out.size(); i++) {
        auto finestra = in.subspan(i, k);
        double s = 0;
        for (double y : finestra) s += y;
        out[i] = s / k;
    }
}

double traccia(span<const double> matrice, size_t n) {
    double t = 0;
    for (size_t i = 0; i < n; i++) t += matrice[i * n + i];
    return t;
}

int main() {
    size_t k;
    cin >> k;
    vector<double> v;
    double x;
    while (cin >> x) v.push_back(x);
    vector<double> out(v.size() - k + 1);
    media_mobile(v, out, k);
    cout << fixed << setprecision(1);
    for (double m : out) cout << m << " ";
    cout << endl;
    size_t n = llround(sqrt(v.size()));
    if (n * n == v.size()) cout << "traccia: " << traccia(v, n) << endl;
    return 0;
}
```
:::

:::recap
- I moduli (`export module`, `import`) compilano una volta e isolano macro e dettagli.
- `import std;` (C++23) importa l'intera libreria standard.
- `std::span` è una vista non proprietaria su dati contigui; `span<const T>` per la sola lettura.
- `std::mdspan` (C++23) interpreta dati contigui come matrici multidimensionali.
:::
