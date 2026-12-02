---
title: Misurare le prestazioni: benchmark e profiling
goal: Scrivere benchmark affidabili, interpretarli con la statistica e trovare i colli di bottiglia con un profiler.
minutes: 20
---

## La regola numero uno: misura
"L'ottimizzazione prematura è la radice di tutti i mali" (Donald Knuth). Prima di ottimizzare devi sapere **dove** il programma passa il tempo, e dopo devi **verificare** che la modifica abbia migliorato qualcosa. Le intuizioni sulle prestazioni sono spesso sbagliate, anche quelle degli esperti.

Due strumenti diversi:

| Strumento | Domanda a cui risponde | Esempi |
|---|---|---|
| **profiler** | *dove* il programma passa il tempo? | `perf`, VTune, Visual Studio Profiler, Instruments, gprof |
| **benchmark** | *quanto* è veloce questo pezzo di codice, e quale variante è meglio? | Google Benchmark, nanobench, Catch2 BENCHMARK |

> Il profiler spesso rivela che il 90% del tempo è speso nel 10% del codice (o meno). Ottimizzare il resto è tempo perso.

:::quiz
? Qual è il primo passo per rendere più veloce un programma lento?
+ Misurare con un profiler dove passa il tempo
- Riscrivere tutto in assembly
- Sostituire tutti i vector con array C
> Senza misure si ottimizzano le parti sbagliate.
:::

## Le trappole dei micro-benchmark
Un benchmark fatto a mano rischia di misurare la cosa sbagliata:

1. **Il codice viene eliminato**: se il risultato non è usato, l'ottimizzatore cancella il calcolo. Le librerie offrono `benchmark::DoNotOptimize(x)`; a mano si può sommare il risultato e stamparlo.
2. **Il compilatore calcola a compilazione**: con input costanti il ciclo diventa una costante. Leggi l'input a runtime.
3. **Effetti di "riscaldamento"**: la prima esecuzione paga cache vuote, allocazioni, frequenza della CPU bassa. Scarta le prime ripetizioni.
4. **Rumore**: altri programmi, il sistema operativo, il turbo della CPU. Ripeti molte volte e usa la **mediana**, che è robusta ai valori anomali, invece della media.
5. **Build sbagliata**: misura sempre con le ottimizzazioni attive (`-O2`), mai in debug.

```cpp run
#include <algorithm>
#include <chrono>
#include <iostream>
#include <numeric>
#include <vector>
using namespace std;
using namespace std::chrono;

template <typename F>
double mediana_us(F f, int ripetizioni = 15) {
    vector<double> t;
    for (int i = 0; i < ripetizioni + 3; i++) {
        auto a = steady_clock::now();
        f();
        auto b = steady_clock::now();
        if (i >= 3) t.push_back(duration<double, micro>(b - a).count());   // scarta il riscaldamento
    }
    nth_element(t.begin(), t.begin() + t.size() / 2, t.end());
    return t[t.size() / 2];
}

int main() {
    vector<int> v(1'000'000);
    iota(v.begin(), v.end(), 0);
    long long risultato = 0;                                  // usato alla fine: niente eliminazione
    double t_acc = mediana_us([&] { risultato += accumulate(v.begin(), v.end(), 0LL); });
    double t_cic = mediana_us([&] { long long s = 0; for (size_t i = 0; i < v.size(); i += 16) s += v[i]; risultato += s; });
    cout << "controllo: " << (risultato != 0) << endl;
    cout << "somma completa: " << (t_acc > 0 ? "misurata" : "?") << endl;
    cout << "un elemento ogni 16: " << (t_cic > 0 ? "misurata" : "?") << endl;
    return 0;
}
```

```output
controllo: 1
somma completa: misurata
un elemento ogni 16: misurata
```

Modifica l'esempio per stampare i tempi veri: noterai che leggere **un elemento ogni 16** non è 16 volte più veloce. Perché? Ogni cache line da 64 byte contiene proprio 16 int: in entrambi i casi si caricano **le stesse** cache line dalla memoria. Il collo di bottiglia è la memoria, non i calcoli.

## Profilare
Con `perf` su Linux: `perf record -g ./programma` e poi `perf report` mostra le funzioni più costose con il loro albero di chiamate. I **flame graph** visualizzano lo stesso dato. Compila con `-O2 -g` (ottimizzato ma con i simboli di debug).

:::quiz
? Perché nei benchmark si usa la mediana invece della media dei tempi?
+ Perché è poco influenzata dalle misure anomale (interruzioni, rumore del sistema)
- Perché è più veloce da calcolare
- Perché la media non si può calcolare sui double
> Una sola misura disturbata può spostare molto la media, quasi per nulla la mediana.
:::

:::sfida
Scrivi la funzione `Statistiche analizza(vector<double> tempi)` che, dati i tempi di un benchmark, **scarta i primi 2** (riscaldamento) e restituisce: minimo, mediana (media dei due centrali se in numero pari), media e **coefficiente di variazione** (deviazione standard / media × 100, deviazione standard della popolazione). Se il CV supera il 10% il benchmark è "rumoroso".

Input: una lista di tempi in microsecondi. Stampa con 2 decimali `min`, `mediana`, `media`, `cv%` e `affidabile` oppure `rumoroso`.

```cpp starter
#include <algorithm>
#include <cmath>
#include <iomanip>
#include <iostream>
#include <vector>
using namespace std;

struct Statistiche { double minimo, mediana, media, cv; };

Statistiche analizza(vector<double> tempi) {
    return {};
}

int main() {
    vector<double> t;
    double x;
    while (cin >> x) t.push_back(x);
    auto s = analizza(t);
    cout << fixed << setprecision(2);
    cout << "min " << s.minimo << ", mediana " << s.mediana << ", media " << s.media << ", cv " << s.cv << "%" << endl;
    cout << (s.cv > 10 ? "rumoroso" : "affidabile") << endl;
    return 0;
}
```

```test
950 400 100 102 98 101 99
>>>
min 98.00, mediana 100.00, media 100.00, cv 1.41%
affidabile
```

```test
500 500 100 100 200 100
>>>
min 100.00, mediana 100.00, media 125.00, cv 34.64%
rumoroso
```

hint: `tempi.erase(tempi.begin(), tempi.begin() + 2); sort(tempi.begin(), tempi.end());` — poi la mediana è l'elemento centrale (o la media dei due centrali).
hint: Deviazione standard: `sqrt(somma((x - media)²) / n)`; cv = dev / media * 100.

```cpp solution
#include <algorithm>
#include <cmath>
#include <iomanip>
#include <iostream>
#include <vector>
using namespace std;

struct Statistiche { double minimo, mediana, media, cv; };

Statistiche analizza(vector<double> tempi) {
    tempi.erase(tempi.begin(), tempi.begin() + min<size_t>(2, tempi.size()));
    if (tempi.empty()) return {0, 0, 0, 0};
    sort(tempi.begin(), tempi.end());
    size_t n = tempi.size();
    double mediana = n % 2 ? tempi[n / 2] : (tempi[n / 2 - 1] + tempi[n / 2]) / 2;
    double media = 0;
    for (double x : tempi) media += x;
    media /= n;
    double var = 0;
    for (double x : tempi) var += (x - media) * (x - media);
    double dev = sqrt(var / n);
    return {tempi.front(), mediana, media, media ? dev / media * 100 : 0};
}

int main() {
    vector<double> t;
    double x;
    while (cin >> x) t.push_back(x);
    auto s = analizza(t);
    cout << fixed << setprecision(2);
    cout << "min " << s.minimo << ", mediana " << s.mediana << ", media " << s.media << ", cv " << s.cv << "%" << endl;
    cout << (s.cv > 10 ? "rumoroso" : "affidabile") << endl;
    return 0;
}
```
:::

:::recap
- Prima si misura: il profiler dice dove, il benchmark dice quanto.
- Trappole: codice eliminato, calcoli a compilazione, riscaldamento, rumore, build di debug.
- Ripeti le misure, scarta il riscaldamento e usa la mediana; controlla la variabilità.
- Spesso il collo di bottiglia è la memoria, non i calcoli.
:::
