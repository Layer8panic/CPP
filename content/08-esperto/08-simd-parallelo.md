---
title: SIMD, vettorizzazione e algoritmi paralleli
goal: Sfruttare le istruzioni vettoriali e le execution policy per elaborare dati in parallelo.
minutes: 20
---

## Single Instruction, Multiple Data
I processori moderni hanno registri **vettoriali** (SSE: 128 bit, AVX2: 256, AVX-512: 512) e istruzioni che operano su **più dati insieme**: con AVX2 una sola istruzione somma 8 `float` alla volta. È il **SIMD**.

Tre modi per usarlo, dal più semplice:

1. **Autovettorizzazione**: con `-O2`/`-O3` (e `-march=native`) il compilatore vettorizza da solo i cicli semplici. Serve aiutarlo: dati contigui (vector, SoA), cicli senza dipendenze tra un'iterazione e l'altra, niente chiamate a funzioni opache, niente aliasing ambiguo.
2. **Librerie e tipi portabili**: `std::experimental::simd` (e `std::simd` in arrivo con C++26), librerie come xsimd, Eigen, Highway.
3. **Intrinsics**: funzioni come `_mm256_add_ps` che corrispondono a istruzioni precise. Massimo controllo, codice legato a un'architettura.

```cpp
// facile da vettorizzare: iterazioni indipendenti, dati contigui
for (size_t i = 0; i < n; i++) c[i] = a[i] * k + b[i];

// difficile: ogni iterazione dipende dalla precedente
for (size_t i = 1; i < n; i++) a[i] = a[i - 1] * 0.5f + a[i];
```

> Con g++ `-fopt-info-vec` riporta quali cicli sono stati vettorizzati e quali no (con il motivo).

:::quiz
? Quale ciclo il compilatore riesce a vettorizzare più facilmente?
+ `for (i...) y[i] = 2 * x[i] + 1;`
- `for (i...) x[i] = x[i - 1] + 1;`
- `for (i...) v.push_back(f(i));` con f definita in un'altra libreria
> Le iterazioni indipendenti su dati contigui sono il caso ideale.
:::

## Algoritmi paralleli: le execution policy
Dal C++17 molti algoritmi standard accettano una **politica di esecuzione** come primo argomento (header `<execution>`):

| Politica | Significato |
|---|---|
| `std::execution::seq` | sequenziale (come senza politica) |
| `std::execution::par` | può usare più thread |
| `std::execution::par_unseq` | più thread **e** vettorizzazione |
| `std::execution::unseq` (C++20) | solo vettorizzazione |

```cpp
std::sort(std::execution::par, v.begin(), v.end());
auto s = std::reduce(std::execution::par_unseq, v.begin(), v.end(), 0.0);
std::transform(std::execution::par, a.begin(), a.end(), b.begin(), [](double x) { return x * x; });
```

>! Con `par` e `par_unseq` la funzione che passi deve essere **sicura da chiamare in parallelo**: niente scritture su dati condivisi senza sincronizzazione, e con `par_unseq` nemmeno lock (le iterazioni possono essere intercalate sullo stesso thread). Con g++ le politiche parallele richiedono la libreria TBB (`-ltbb`).

## reduce vs accumulate
`std::accumulate` somma rigorosamente da sinistra a destra. `std::reduce` (C++17) può sommare **in qualsiasi ordine e raggruppamento**: è parallelizzabile, ma richiede che l'operazione sia associativa e commutativa. Attenzione: con i `double` il risultato può differire nelle ultime cifre, perché l'aritmetica in virgola mobile non è esattamente associativa.

```cpp run
#include <cmath>
#include <execution>
#include <iomanip>
#include <iostream>
#include <numeric>
#include <vector>
using namespace std;

int main() {
    vector<long long> v(1'000'000);
    iota(v.begin(), v.end(), 1);
    cout << accumulate(v.begin(), v.end(), 0LL) << endl;
    cout << reduce(execution::unseq, v.begin(), v.end(), 0LL) << endl;        // stesso risultato con interi
    cout << transform_reduce(v.begin(), v.end(), 0LL, plus<>(), [](long long x) { return x % 7 == 0 ? 1LL : 0LL; })
         << " multipli di 7" << endl;
    double a = 1e16, b = -1e16, c = 1.0;
    cout << fixed << setprecision(1) << (a + b) + c << " vs " << a + (b + c) << endl;   // non associativa!
    return 0;
}
```

```output
500000500000
500000500000
142857 multipli di 7
1.0 vs 0.0
```

:::quiz
? Perché `(a + b) + c` e `a + (b + c)` danno risultati diversi con i double dell'esempio?
+ Perché 1e16 + 1 non è rappresentabile esattamente: il +1 viene perso se sommato prima al numero grande
- Per un bug del compilatore
- Perché c è un intero
> La virgola mobile ha precisione finita: l'ordine delle operazioni cambia l'arrotondamento.
:::

:::sfida
Scrivi due versioni del **prodotto scalare** di due vettori di `double`:

- `scalare_seq` con un ciclo semplice e un unico accumulatore;
- `scalare_4` con **4 accumulatori indipendenti** (s0..s3) che elaborano gli elementi a gruppi di 4 e poi si sommano, più un ciclo finale per gli elementi avanzati. È la trasformazione che il compilatore fa vettorizzando: rompe la catena di dipendenze.

Poi usa `transform_reduce` della libreria come terza versione. Stampa i tre risultati con 3 decimali (con questi dati coincidono) e `coerenti: si` se differiscono meno di 1e-9.

Input: n, poi n valori di a, poi n valori di b.

```cpp starter
#include <cmath>
#include <iomanip>
#include <iostream>
#include <numeric>
#include <vector>
using namespace std;

double scalare_seq(const vector<double>& a, const vector<double>& b) { return 0; }
double scalare_4(const vector<double>& a, const vector<double>& b) { return 0; }

int main() {
    size_t n;
    cin >> n;
    vector<double> a(n), b(n);
    for (auto& x : a) cin >> x;
    for (auto& x : b) cin >> x;
    double s1 = scalare_seq(a, b), s2 = scalare_4(a, b);
    double s3 = 0; // transform_reduce
    cout << fixed << setprecision(3) << s1 << " " << s2 << " " << s3 << endl;
    bool ok = fabs(s1 - s2) < 1e-9 && fabs(s1 - s3) < 1e-9;
    cout << "coerenti: " << (ok ? "si" : "no") << endl;
    return 0;
}
```

```test
6
1 2 3 4 5 6
0.5 0.5 0.5 0.5 0.5 1
>>>
13.500 13.500 13.500
coerenti: si
```

```test
3
1.5 -2 4
2 3 0.25
>>>
-2.000 -2.000 -2.000
coerenti: si
```

hint: `double s0 = 0, s1 = 0, s2 = 0, s3 = 0; size_t i = 0; for (; i + 4 <= a.size(); i += 4) { s0 += a[i] * b[i]; s1 += a[i+1] * b[i+1]; s2 += a[i+2] * b[i+2]; s3 += a[i+3] * b[i+3]; } for (; i < a.size(); i++) s0 += a[i] * b[i]; return (s0 + s1) + (s2 + s3);`
hint: `transform_reduce(a.begin(), a.end(), b.begin(), 0.0)` calcola proprio il prodotto scalare.

```cpp solution
#include <cmath>
#include <iomanip>
#include <iostream>
#include <numeric>
#include <vector>
using namespace std;

double scalare_seq(const vector<double>& a, const vector<double>& b) {
    double s = 0;
    for (size_t i = 0; i < a.size(); i++) s += a[i] * b[i];
    return s;
}

double scalare_4(const vector<double>& a, const vector<double>& b) {
    double s0 = 0, s1 = 0, s2 = 0, s3 = 0;
    size_t i = 0;
    for (; i + 4 <= a.size(); i += 4) {
        s0 += a[i] * b[i];
        s1 += a[i + 1] * b[i + 1];
        s2 += a[i + 2] * b[i + 2];
        s3 += a[i + 3] * b[i + 3];
    }
    for (; i < a.size(); i++) s0 += a[i] * b[i];
    return (s0 + s1) + (s2 + s3);
}

int main() {
    size_t n;
    cin >> n;
    vector<double> a(n), b(n);
    for (auto& x : a) cin >> x;
    for (auto& x : b) cin >> x;
    double s1 = scalare_seq(a, b), s2 = scalare_4(a, b);
    double s3 = transform_reduce(a.begin(), a.end(), b.begin(), 0.0);
    cout << fixed << setprecision(3) << s1 << " " << s2 << " " << s3 << endl;
    bool ok = fabs(s1 - s2) < 1e-9 && fabs(s1 - s3) < 1e-9;
    cout << "coerenti: " << (ok ? "si" : "no") << endl;
    return 0;
}
```
:::

:::recap
- Il SIMD elabora più dati con una sola istruzione; il compilatore vettorizza i cicli semplici e indipendenti.
- Dati contigui e assenza di dipendenze tra iterazioni favoriscono la vettorizzazione.
- Le execution policy (`par`, `par_unseq`, `unseq`) parallelizzano gli algoritmi standard.
- `reduce` può riordinare le operazioni: con la virgola mobile i risultati possono differire.
:::
