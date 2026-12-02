---
title: Coroutine e std::generator
goal: Capire le coroutine di C++20 e scrivere generatori pigri con co_yield.
minutes: 20
---

## Funzioni che si possono sospendere
Una funzione normale, una volta chiamata, va fino in fondo. Una **coroutine** può **sospendersi** a metà, restituire il controllo al chiamante e **riprendere** più tardi dal punto esatto in cui si era fermata, con tutte le sue variabili locali intatte.

Una funzione diventa coroutine se contiene una di queste parole chiave:

| Parola chiave | Significato |
|---|---|
| `co_yield valore` | produce un valore e si sospende (generatori) |
| `co_await espressione` | si sospende finché l'operazione attesa non è pronta (I/O asincrono) |
| `co_return valore` | termina la coroutine |

## Generatori con std::generator (C++23)
Il caso d'uso più semplice: una sequenza **pigra**, potenzialmente infinita, calcolata un elemento alla volta solo quando serve. `std::generator<T>` (header `<generator>`) è il tipo di ritorno pronto all'uso, ed è un range: si percorre con un range-for e si combina con le views.

```cpp run
#include <generator>
#include <iostream>
#include <ranges>
using namespace std;

generator<long long> fibonacci() {                 // sequenza infinita
    long long a = 0, b = 1;
    while (true) {
        co_yield a;                                 // produce a e si sospende
        auto t = a + b; a = b; b = t;               // riprende da qui alla richiesta successiva
    }
}

generator<int> intervallo(int da, int a, int passo = 1) {
    for (int i = da; i < a; i += passo) co_yield i;
}

int main() {
    for (long long f : fibonacci() | views::take(10)) cout << f << " ";
    cout << endl;
    for (int x : intervallo(0, 20, 5)) cout << x << " ";
    cout << endl;
    auto pari_grandi = fibonacci()
        | views::filter([](long long x) { return x % 2 == 0; })
        | views::drop_while([](long long x) { return x < 100; })
        | views::take(3);
    for (long long x : pari_grandi) cout << x << " ";
    cout << endl;
    return 0;
}
```

```output
0 1 1 2 3 5 8 13 21 34 
0 5 10 15 
144 610 2584 
```

Il ciclo `while (true)` non blocca il programma: ogni `co_yield` restituisce il controllo, e il generatore riprende solo quando il range-for chiede l'elemento successivo. Quando il ciclo esterno smette di chiedere (grazie a `take`), la coroutine viene distrutta.

:::quiz
? Perché `fibonacci()` con un `while (true)` non va in ciclo infinito?
+ Perché a ogni co_yield si sospende e riprende solo quando serve un nuovo valore
- Perché il compilatore interrompe i cicli infiniti
- Perché long long va in overflow
> La valutazione è pigra: si calcola solo ciò che viene richiesto.
:::

## Sotto il cofano e co_await
Il compilatore trasforma la coroutine in un oggetto con uno **stato** (le variabili locali e il punto di ripresa) allocato di solito sullo heap. Il tipo di ritorno (`generator`, oppure un `task` di una libreria asincrona) definisce una `promise_type` che decide come comportarsi a ogni sospensione. Scrivere questi tipi a mano è complesso: nella pratica si usano quelli della libreria standard o di librerie come **cppcoro**, **Boost.Asio** e **libcoro**.

`co_await` è il cuore della programmazione **asincrona**: un server di rete può gestire migliaia di connessioni scrivendo codice che *sembra* sequenziale (`auto dati = co_await socket.leggi();`), mentre in realtà ogni attesa libera il thread per altro lavoro.

:::quiz
? Qual è il vantaggio principale delle coroutine asincrone con co_await?
+ Scrivere codice asincrono che si legge come codice sequenziale, senza callback annidate
- Rendono ogni funzione più veloce
- Eliminano la necessità dei thread in qualsiasi programma
> Le attese non bloccano il thread, ma il codice resta lineare e leggibile.
:::

:::sfida
Scrivi due generatori:

- `generator<int> primi()` – produce all'infinito i numeri primi;
- `generator<string> parole(string testo)` – produce le parole del testo separate da spazi (una o più), **senza** creare un vector.

Il programma legge `k` e poi una riga di testo. Stampa i primi `k` primi, poi le parole del testo con più di 3 lettere in maiuscolo (usa le views sul generatore).

```cpp starter
#include <cctype>
#include <generator>
#include <iostream>
#include <ranges>
#include <string>
using namespace std;

generator<int> primi() {
    co_yield 2;   // completa
}

generator<string> parole(string testo) {
    co_yield testo;   // completa
}

int main() {
    int k;
    cin >> k;
    cin.ignore();
    string riga;
    getline(cin, riga);
    for (int p : primi() | views::take(k)) cout << p << " ";
    cout << endl;
    auto maiuscolo = [](string s) { for (char& c : s) c = toupper((unsigned char)c); return s; };
    for (const string& w : parole(riga) | views::filter([](const string& s) { return s.size() > 3; }) | views::transform(maiuscolo))
        cout << w << " ";
    cout << endl;
    return 0;
}
```

```test
8
le  coroutine sono   davvero utili
>>>
2 3 5 7 11 13 17 19 
COROUTINE SONO DAVVERO UTILI 
```

hint: `for (int n = 2;; n++) { bool p = true; for (int d = 2; d * d <= n; d++) if (n % d == 0) { p = false; break; } if (p) co_yield n; }`
hint: Per le parole: `string w; for (char c : testo) { if (c == ' ') { if (!w.empty()) { co_yield w; w.clear(); } } else w += c; } if (!w.empty()) co_yield w;`

```cpp solution
#include <cctype>
#include <generator>
#include <iostream>
#include <ranges>
#include <string>
using namespace std;

generator<int> primi() {
    for (int n = 2;; n++) {
        bool p = true;
        for (int d = 2; d * d <= n; d++) if (n % d == 0) { p = false; break; }
        if (p) co_yield n;
    }
}

generator<string> parole(string testo) {
    string w;
    for (char c : testo) {
        if (c == ' ') {
            if (!w.empty()) { co_yield w; w.clear(); }
        } else w += c;
    }
    if (!w.empty()) co_yield w;
}

int main() {
    int k;
    cin >> k;
    cin.ignore();
    string riga;
    getline(cin, riga);
    for (int p : primi() | views::take(k)) cout << p << " ";
    cout << endl;
    auto maiuscolo = [](string s) { for (char& c : s) c = toupper((unsigned char)c); return s; };
    for (const string& w : parole(riga) | views::filter([](const string& s) { return s.size() > 3; }) | views::transform(maiuscolo))
        cout << w << " ";
    cout << endl;
    return 0;
}
```
:::

:::recap
- Una coroutine si sospende e riprende mantenendo il proprio stato.
- `co_yield` produce valori, `co_await` attende operazioni, `co_return` termina.
- `std::generator` (C++23) crea sequenze pigre, anche infinite, compatibili con le views.
- Le coroutine asincrone rendono leggibile il codice di rete e I/O; si usano tramite librerie.
:::
