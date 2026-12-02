---
title: Sanitizer, avvisi e analisi statica
goal: Usare gli strumenti che trovano automaticamente bug di memoria, undefined behavior e cattive pratiche.
minutes: 20
---

## Il compilatore come primo revisore
Gli **avvisi** del compilatore sono la prima linea di difesa. Un set consigliato per g++/clang++:

```text
-Wall -Wextra -Wpedantic -Wshadow -Wconversion -Wsign-conversion -Wnon-virtual-dtor -Wold-style-cast -Werror
```

`-Werror` trasforma gli avvisi in errori: nei progetti seri il codice deve compilare **senza nessun avviso**. Con MSVC l'equivalente è `/W4 /WX`.

:::quiz
? Che cosa segnala `-Wshadow`?
+ Una variabile che nasconde un'altra con lo stesso nome in uno scope esterno
- Le variabili non usate
- I puntatori nulli
> L'ombreggiamento è legale ma è una fonte classica di bug.
:::

## I sanitizer: bug trovati mentre il programma gira
I **sanitizer** sono strumenti inseriti dal compilatore che controllano il programma **durante l'esecuzione** e si fermano al primo problema con un rapporto dettagliato (file, riga, stack).

| Sanitizer | Opzione | Trova |
|---|---|---|
| AddressSanitizer (ASan) | `-fsanitize=address` | accessi fuori dai limiti, use-after-free, double free, leak |
| UndefinedBehaviorSanitizer (UBSan) | `-fsanitize=undefined` | overflow di interi con segno, shift non validi, null dereference… |
| ThreadSanitizer (TSan) | `-fsanitize=thread` | data race tra thread (Corso 7) |
| MemorySanitizer (clang) | `-fsanitize=memory` | letture di memoria non inizializzata |

```cpp
// compila con: g++ -g -fsanitize=address,undefined bug.cpp && ./a.out
#include <vector>
int main() {
    std::vector<int> v(3);
    int* p = new int(5);
    delete p;
    return v[3] + *p;   // fuori dai limiti E use-after-free: ASan si ferma alla prima e mostra la riga
}
```

>! I sanitizer rallentano il programma (2× circa per ASan) e vanno usati in **debug e nei test**, non nella versione finale. Eseguire tutta la suite di test con ASan e UBSan è una delle pratiche più efficaci per la qualità di un progetto C++.

## Analisi statica e formattazione
- **clang-tidy**: analizza il codice senza eseguirlo e suggerisce correzioni (centinaia di controlli: modernizzazione, C++ Core Guidelines, bug comuni). Molti suggerimenti si applicano automaticamente con `--fix`.
- **cppcheck**: analizzatore statico indipendente.
- **clang-format**: formatta il codice secondo uno stile condiviso (file `.clang-format`), così le revisioni parlano di logica e non di spazi.
- **Valgrind** (Linux): alternativa a ASan senza ricompilare, più lenta.

## Un esempio di undefined behavior che "funziona"
Il pericolo dell'UB è che spesso **sembra** funzionare. L'overflow di un `int` con segno è UB: il compilatore ottimizzando può assumere che non accada mai.

```cpp run
#include <climits>
#include <cstdint>
#include <iostream>
using namespace std;

int main() {
    int massimo = INT_MAX;
    // int x = massimo + 1;          // UB: UBSan lo segnalerebbe
    long long sicuro = (long long)massimo + 1;           // nessun overflow
    unsigned int u = UINT_MAX;
    u = u + 1;                                           // per gli unsigned è definito: torna a 0
    cout << sicuro << " " << u << endl;
    int32_t a = 2'000'000'000, b = 2'000'000'000;
    int64_t prodotto = int64_t(a) * b;                   // converti PRIMA di moltiplicare
    cout << prodotto << endl;
    return 0;
}
```

```output
2147483648 0
4000000000000000000
```

:::quiz
? Quale strumento usi per scoprire un accesso a un vector oltre la fine durante i test?
+ AddressSanitizer
- clang-format
- -O3
> ASan intercetta gli accessi fuori dai limiti e mostra la riga esatta.
:::

:::sfida
Questo programma calcola il **fattoriale** e la **media** di numeri grandi, ma contiene **tre** problemi che un sanitizer o gli avvisi segnalerebbero: un overflow di int con segno, una divisione intera dove serve una reale e un accesso fuori dai limiti. Correggili usando tipi adatti (`long long`/`int64_t`, `double`) e controlli sugli indici, senza cambiare il formato dell'output.

```cpp starter
#include <iostream>
#include <vector>
using namespace std;

int fattoriale(int n) {
    int r = 1;
    for (int i = 2; i <= n; i++) r *= i;
    return r;
}

int main() {
    int n;
    cin >> n;
    vector<int> v;
    int x;
    while (cin >> x) v.push_back(x);
    cout << n << "! = " << fattoriale(n) << endl;
    int somma = 0;
    for (size_t i = 0; i <= v.size(); i++) somma += v[i];
    cout << "media = " << somma / v.size() << endl;
    return 0;
}
```

```test
15
2000000000 2000000000 1
>>>
15! = 1307674368000
media = 1333333333.67
```

```test
5
1 2
>>>
5! = 120
media = 1.50
```

hint: Fattoriale e somma in `long long` (15! non sta in un int). Il ciclo deve usare `<`, non `<=`.
hint: Media: `double(somma) / v.size()`, stampata con `fixed << setprecision(2)` (aggiungi `<iomanip>`).

```cpp solution
#include <iomanip>
#include <iostream>
#include <vector>
using namespace std;

long long fattoriale(int n) {
    long long r = 1;
    for (int i = 2; i <= n; i++) r *= i;
    return r;
}

int main() {
    int n;
    cin >> n;
    vector<long long> v;
    long long x;
    while (cin >> x) v.push_back(x);
    cout << n << "! = " << fattoriale(n) << endl;
    long long somma = 0;
    for (size_t i = 0; i < v.size(); i++) somma += v[i];
    cout << fixed << setprecision(2);
    cout << "media = " << (v.empty() ? 0.0 : double(somma) / v.size()) << endl;
    return 0;
}
```
:::

:::recap
- Compila con molti avvisi e `-Werror`: il codice professionale non ha avvisi.
- ASan, UBSan e TSan trovano a runtime errori di memoria, UB e data race.
- clang-tidy e cppcheck analizzano il codice; clang-format lo uniforma.
- L'undefined behavior può sembrare funzionare: affidati agli strumenti, non alla fortuna.
:::
