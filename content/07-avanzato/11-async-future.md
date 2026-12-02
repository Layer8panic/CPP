---
title: async, future e promise
goal: Lanciare calcoli asincroni e raccoglierne i risultati (e le eccezioni) con future.
minutes: 20
---

## Un risultato che arriverà
Spesso non ci interessa gestire i thread, ma solo dire: "calcola questo in parallelo e dammi il risultato quando serve". `std::async` (header `<future>`) avvia un compito e restituisce un `std::future<T>`: una "ricevuta" con cui ritirare il risultato con `get()`.

```cpp run
#include <future>
#include <iostream>
#include <numeric>
#include <vector>
using namespace std;

long long somma(const vector<int>& v, size_t da, size_t a) {
    return accumulate(v.begin() + da, v.begin() + a, 0LL);
}

int main() {
    vector<int> v(1'000'000);
    iota(v.begin(), v.end(), 1);
    size_t meta = v.size() / 2;
    future<long long> f = async(launch::async, somma, cref(v), 0, meta);   // in parallelo
    long long seconda = somma(v, meta, v.size());                           // nel thread corrente
    long long prima = f.get();                                              // aspetta e ritira
    cout << prima + seconda << endl;
    return 0;
}
```

```output
500000500000
```

- `launch::async` chiede un thread nuovo; senza politica l'implementazione può decidere di eseguire il compito in modo *differito* (al momento del `get`).
- `get()` si chiama **una sola volta**: blocca finché il risultato è pronto.
- Se il compito lancia un'eccezione, `get()` la **rilancia** nel thread che chiama: gli errori non si perdono.

>! Il distruttore di un future ottenuto da `async` **aspetta** la fine del compito. Scrivere `async(launch::async, f);` senza salvare il future rende la chiamata... sincrona!

:::quiz
? Che cosa succede se il compito lanciato con async lancia un'eccezione?
- Il programma termina subito
+ L'eccezione viene conservata e rilanciata da future::get()
- L'eccezione viene ignorata
> Il future trasporta sia i valori sia le eccezioni.
:::

## promise: chi produce il valore
Un `std::promise<T>` è l'altra metà del canale: un thread vi **scrive** il valore (o un'eccezione) con `set_value`, un altro lo **legge** tramite il future associato (`get_future()`). Serve quando il risultato non è semplicemente il valore di ritorno di una funzione.

```cpp run
#include <future>
#include <iostream>
#include <stdexcept>
#include <thread>
using namespace std;

int main() {
    promise<int> p;
    future<int> f = p.get_future();
    jthread t([pr = std::move(p)]() mutable {
        try {
            int risposta = 6 * 7;
            if (risposta != 42) throw runtime_error("universo rotto");
            pr.set_value(risposta);
        } catch (...) {
            pr.set_exception(current_exception());
        }
    });
    cout << "risposta: " << f.get() << endl;

    auto g = async(launch::async, [] () -> int { throw invalid_argument("dato non valido"); });
    try { g.get(); }
    catch (const exception& e) { cout << "errore ricevuto: " << e.what() << endl; }
    return 0;
}
```

```output
risposta: 42
errore ricevuto: dato non valido
```

> Per molti risultati si usa un `vector<future<T>>`; `shared_future` permette a più thread di leggere lo stesso risultato. In C++26 arriverà un modello più generale (*senders/receivers*, `std::execution`).

:::quiz
? Quante volte si può chiamare get() su uno std::future?
+ Una
- Quante si vuole
- Due
> Dopo get() il future non è più valido; per letture multiple c'è shared_future.
:::

:::sfida
Leggi un elenco di numeri interi positivi. Per ciascuno, lancia con `async(launch::async, ...)` il calcolo della **lunghezza della sequenza di Collatz** (quanti passi servono per arrivare a 1 applicando: se pari n/2, se dispari 3n+1). Se un numero è ≤ 0, il compito deve **lanciare** `invalid_argument("numero non valido")`.

Raccogli i future in un vector e, **nell'ordine dell'input**, stampa `n: passi` oppure `n: errore (messaggio)`. Infine stampa il numero con la sequenza più lunga (in parità il primo).

```cpp starter
#include <future>
#include <iostream>
#include <stdexcept>
#include <vector>
using namespace std;

int collatz(long long n) {
    if (n <= 0) throw invalid_argument("numero non valido");
    int passi = 0;
    // calcola
    return passi;
}

int main() {
    vector<long long> nums;
    long long x;
    while (cin >> x) nums.push_back(x);
    vector<future<int>> fut;
    // lancia i compiti
    // raccogli i risultati nell'ordine
    return 0;
}
```

```test
6 27 -3 1 97
>>>
6: 8
27: 111
-3: errore (numero non valido)
1: 0
97: 118
piu lunga: 97
```

hint: `while (n != 1) { n = n % 2 ? 3 * n + 1 : n / 2; passi++; }`
hint: `for (long long n : nums) fut.push_back(async(launch::async, collatz, n));` e poi nel ciclo `try { int p = fut[i].get(); ... } catch (const exception& e) { ... }`

```cpp solution
#include <future>
#include <iostream>
#include <stdexcept>
#include <vector>
using namespace std;

int collatz(long long n) {
    if (n <= 0) throw invalid_argument("numero non valido");
    int passi = 0;
    while (n != 1) {
        n = n % 2 ? 3 * n + 1 : n / 2;
        passi++;
    }
    return passi;
}

int main() {
    vector<long long> nums;
    long long x;
    while (cin >> x) nums.push_back(x);
    vector<future<int>> fut;
    for (long long n : nums) fut.push_back(async(launch::async, collatz, n));
    long long migliore = 0;
    int best = -1;
    for (size_t i = 0; i < nums.size(); i++) {
        try {
            int p = fut[i].get();
            cout << nums[i] << ": " << p << endl;
            if (p > best) { best = p; migliore = nums[i]; }
        } catch (const exception& e) {
            cout << nums[i] << ": errore (" << e.what() << ")" << endl;
        }
    }
    if (best >= 0) cout << "piu lunga: " << migliore << endl;
    return 0;
}
```
:::

:::recap
- `std::async` avvia un compito e restituisce un `future` da cui ritirare il risultato con `get()`.
- Le eccezioni del compito vengono rilanciate da `get()`.
- Il future di async aspetta nel distruttore: salvalo sempre.
- `promise` è il lato di scrittura del canale; `shared_future` permette letture multiple.
:::
