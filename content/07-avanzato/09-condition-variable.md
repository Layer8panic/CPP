---
title: condition_variable: produttori e consumatori
goal: Far collaborare thread che si aspettano a vicenda con condition_variable e code thread-safe.
minutes: 20
---

## Aspettare senza sprecare CPU
Un thread **consumatore** deve elaborare i lavori prodotti da un altro thread. Se la coda è vuota deve **aspettare**. Controllare in un ciclo ("c'è qualcosa? e adesso?") spreca un core intero (*busy waiting*). Una **condition_variable** permette di **dormire** finché un altro thread non avvisa che qualcosa è cambiato.

Lo schema è sempre lo stesso:

1. il consumatore blocca il mutex con un `unique_lock` e chiama `cv.wait(lock, condizione)`: se la condizione è falsa, rilascia il mutex e dorme;
2. il produttore modifica i dati **sotto il mutex**, poi chiama `cv.notify_one()` (o `notify_all()`);
3. il consumatore si sveglia, riprende il mutex, **ricontrolla** la condizione e prosegue.

```cpp run
#include <condition_variable>
#include <iostream>
#include <mutex>
#include <queue>
#include <thread>
using namespace std;

int main() {
    queue<int> coda;
    mutex m;
    condition_variable cv;
    bool finito = false;
    long long somma = 0;

    jthread consumatore([&] {
        while (true) {
            unique_lock lk(m);
            cv.wait(lk, [&] { return !coda.empty() || finito; });   // dorme finché c'è lavoro
            if (coda.empty() && finito) break;
            int x = coda.front();
            coda.pop();
            lk.unlock();                    // elabora FUORI dal lucchetto
            somma += x;
        }
    });

    for (int i = 1; i <= 100; i++) {
        { lock_guard lk(m); coda.push(i); }
        cv.notify_one();
    }
    { lock_guard lk(m); finito = true; }
    cv.notify_one();
    consumatore.join();
    cout << "somma: " << somma << endl;
    return 0;
}
```

```output
somma: 5050
```

>! `wait` va **sempre** usato con una condizione (il predicato o un ciclo `while`): i thread possono svegliarsi anche senza notifica (*spurious wakeup*) e la condizione potrebbe essere già stata "consumata" da un altro thread.

:::quiz
? Perché il consumatore elabora `x` dopo `lk.unlock()`?
+ Per non tenere bloccato il mutex durante un lavoro che non tocca i dati condivisi
- Perché somma non si può modificare sotto lucchetto
- È obbligatorio dopo wait
> Il produttore può continuare a riempire la coda mentre il consumatore lavora.
:::

## Una coda thread-safe riutilizzabile
Il modo professionale è incapsulare mutex e condition variable in una classe: chi la usa non vede la sincronizzazione.

```cpp
template <typename T>
class CodaSicura {
public:
    void push(T x) {
        { std::lock_guard lk(m); q.push(std::move(x)); }
        cv.notify_one();
    }
    std::optional<T> pop() {                     // nullopt quando la coda è chiusa e vuota
        std::unique_lock lk(m);
        cv.wait(lk, [&] { return !q.empty() || chiusa; });
        if (q.empty()) return std::nullopt;
        T x = std::move(q.front()); q.pop();
        return x;
    }
    void chiudi() { { std::lock_guard lk(m); chiusa = true; } cv.notify_all(); }
private:
    std::queue<T> q; std::mutex m; std::condition_variable cv; bool chiusa = false;
};
```

:::quiz
? Perché `chiudi()` usa notify_all e non notify_one?
+ Perché tutti i consumatori in attesa devono svegliarsi e accorgersi che la coda è chiusa
- Perché notify_one non funziona con le code
- È indifferente
> Con notify_one solo un consumatore uscirebbe; gli altri resterebbero bloccati per sempre.
:::

:::sfida
Completa `CodaSicura<T>` (come nella spiegazione) e usala in una pipeline: **2 produttori** inseriscono i numeri da 1 a N (il primo i dispari, il secondo i pari) e **3 consumatori** estraggono i numeri e accumulano, ciascuno nella propria variabile, la somma dei **quadrati**. Quando entrambi i produttori hanno finito, la coda viene chiusa. Stampa il totale (che non dipende dall'ordine) e quanti numeri sono stati elaborati.

```cpp starter
#include <condition_variable>
#include <iostream>
#include <mutex>
#include <optional>
#include <queue>
#include <thread>
#include <vector>
using namespace std;

template <typename T>
class CodaSicura {
public:
    void push(T x) {}
    optional<T> pop() { return nullopt; }
    void chiudi() {}
private:
};

int main() {
    long long N;
    cin >> N;
    CodaSicura<long long> coda;
    vector<long long> somme(3, 0), quanti(3, 0);
    {
        vector<jthread> consumatori;
        for (int c = 0; c < 3; c++)
            consumatori.emplace_back([&, c] {
                while (auto x = coda.pop()) { somme[c] += *x * *x; quanti[c]++; }
            });
        {
            vector<jthread> produttori;
            for (int p = 0; p < 2; p++)
                produttori.emplace_back([&, p] { for (long long i = 1 + p; i <= N; i += 2) coda.push(i); });
        }                       // i produttori hanno finito
        coda.chiudi();
    }                           // i consumatori hanno finito
    cout << "totale: " << somme[0] + somme[1] + somme[2] << endl;
    cout << "elaborati: " << quanti[0] + quanti[1] + quanti[2] << endl;
    return 0;
}
```

```test
10
>>>
totale: 385
elaborati: 10
```

```test
1000
>>>
totale: 333833500
elaborati: 1000
```

hint: Membri: `queue<T> q; mutex m; condition_variable cv; bool chiusa = false;`
hint: `pop`: `unique_lock lk(m); cv.wait(lk, [&] { return !q.empty() || chiusa; }); if (q.empty()) return nullopt; T x = std::move(q.front()); q.pop(); return x;`

```cpp solution
#include <condition_variable>
#include <iostream>
#include <mutex>
#include <optional>
#include <queue>
#include <thread>
#include <vector>
using namespace std;

template <typename T>
class CodaSicura {
public:
    void push(T x) {
        { lock_guard lk(m); q.push(std::move(x)); }
        cv.notify_one();
    }
    optional<T> pop() {
        unique_lock lk(m);
        cv.wait(lk, [&] { return !q.empty() || chiusa; });
        if (q.empty()) return nullopt;
        T x = std::move(q.front());
        q.pop();
        return x;
    }
    void chiudi() {
        { lock_guard lk(m); chiusa = true; }
        cv.notify_all();
    }
private:
    queue<T> q;
    mutex m;
    condition_variable cv;
    bool chiusa = false;
};

int main() {
    long long N;
    cin >> N;
    CodaSicura<long long> coda;
    vector<long long> somme(3, 0), quanti(3, 0);
    {
        vector<jthread> consumatori;
        for (int c = 0; c < 3; c++)
            consumatori.emplace_back([&, c] {
                while (auto x = coda.pop()) { somme[c] += *x * *x; quanti[c]++; }
            });
        {
            vector<jthread> produttori;
            for (int p = 0; p < 2; p++)
                produttori.emplace_back([&, p] { for (long long i = 1 + p; i <= N; i += 2) coda.push(i); });
        }
        coda.chiudi();
    }
    cout << "totale: " << somme[0] + somme[1] + somme[2] << endl;
    cout << "elaborati: " << quanti[0] + quanti[1] + quanti[2] << endl;
    return 0;
}
```
:::

:::recap
- La condition_variable fa dormire un thread finché un altro non lo avvisa.
- Si usa con unique_lock e sempre con una condizione (spurious wakeup).
- Si modificano i dati sotto mutex, poi si notifica; si lavora fuori dal lucchetto.
- Incapsula la sincronizzazione in classi come una coda thread-safe con chiusura.
:::
