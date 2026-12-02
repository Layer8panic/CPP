---
title: Progetto: un thread pool
goal: Costruire un thread pool che esegue compiti e restituisce future, combinando tutto il corso.
minutes: 20
---

## Perché un pool
Creare un thread costa (decine di microsecondi e memoria per lo stack). Se un server deve eseguire migliaia di piccoli compiti, crearne uno per compito è uno spreco. Un **thread pool** crea **una volta** un numero fisso di thread lavoratori, che pescano i compiti da una **coda condivisa**.

Architettura:

| Componente | Strumento |
|---|---|
| lavoratori | `vector<jthread>` creati nel costruttore |
| coda dei compiti | `queue<move_only_function<void()>>` + `mutex` + `condition_variable` |
| risultato di ogni compito | `packaged_task<R()>` che collega la funzione a un `future<R>` |
| inserimento generico | template variadico con perfect forwarding |
| arresto pulito | flag `stop` + `notify_all` nel distruttore; i jthread fanno join da soli |

```cpp
template <typename F, typename... Args>
auto invia(F&& f, Args&&... args) -> std::future<std::invoke_result_t<F, Args...>> {
    using R = std::invoke_result_t<F, Args...>;
    std::packaged_task<R()> compito(std::bind(std::forward<F>(f), std::forward<Args>(args)...));
    auto fut = compito.get_future();
    { std::lock_guard lk(m); coda.emplace(std::move(compito)); }   // move_only_function: accetta tipi non copiabili
    cv.notify_one();
    return fut;
}
```

> `std::invoke_result_t<F, Args...>` è un type trait che calcola il tipo restituito dalla chiamata `f(args...)`. `std::move_only_function` (C++23) è come `std::function` ma accetta oggetti non copiabili come `packaged_task`.

:::quiz
? Perché la coda contiene `move_only_function<void()>` e non `function<void()>`?
+ Perché packaged_task non è copiabile, e std::function richiede oggetti copiabili
- Perché è più veloce di function in ogni caso
- Perché function non accetta lambda
> move_only_function (C++23) è la type erasure per callable solo spostabili.
:::

:::quiz
? Che cosa deve fare il distruttore del pool?
+ Impostare stop, svegliare tutti i lavoratori e attendere che finiscano
- Interrompere immediatamente i thread a metà compito
- Niente: i thread si fermano da soli
> Con jthread il join è automatico, ma i lavoratori devono essere svegliati e sapere che devono uscire.
:::

:::sfida
Implementa la classe `ThreadPool` con:

- costruttore `explicit ThreadPool(size_t n)` che avvia n lavoratori;
- `template <typename F, typename... Args> auto invia(F&& f, Args&&... args)` che restituisce un `future`;
- distruttore che completa i compiti rimasti in coda e ferma i lavoratori.

Il lavoratore esegue: attendi (`cv.wait`) finché c'è un compito o è stato chiesto lo stop; se stop e coda vuota esci; altrimenti estrai il compito, **sblocca**, eseguilo.

Il `main` invia per ogni numero letto il calcolo della **somma delle cifre del suo fattoriale** (con aritmetica a precisione arbitraria su `vector<int>`, già fornita) e stampa i risultati nell'ordine dell'input.

```cpp starter
#include <condition_variable>
#include <functional>
#include <future>
#include <iostream>
#include <mutex>
#include <queue>
#include <thread>
#include <type_traits>
#include <vector>
using namespace std;

class ThreadPool {
public:
    explicit ThreadPool(size_t n) {}
    ~ThreadPool() {}
    template <typename F, typename... Args>
    auto invia(F&& f, Args&&... args) -> future<invoke_result_t<F, Args...>> {
        return {};
    }
private:
};

int somma_cifre_fattoriale(int n) {        // fattoriale in base 10 su un vector di cifre
    vector<int> cifre = {1};
    for (int k = 2; k <= n; k++) {
        int riporto = 0;
        for (int& c : cifre) { int v = c * k + riporto; c = v % 10; riporto = v / 10; }
        while (riporto) { cifre.push_back(riporto % 10); riporto /= 10; }
    }
    int s = 0;
    for (int c : cifre) s += c;
    return s;
}

int main() {
    vector<int> nums;
    int x;
    while (cin >> x) nums.push_back(x);
    vector<future<int>> risultati;
    {
        ThreadPool pool(4);
        for (int n : nums) risultati.push_back(pool.invia(somma_cifre_fattoriale, n));
        for (size_t i = 0; i < nums.size(); i++) cout << nums[i] << "! -> " << risultati[i].get() << endl;
    }
    cout << "pool chiuso" << endl;
    return 0;
}
```

```test
10 100 5 1000
>>>
10! -> 27
100! -> 648
5! -> 3
1000! -> 10539
pool chiuso
```

hint: Membri: `vector<jthread> lavoratori; queue<move_only_function<void()>> coda; mutex m; condition_variable cv; bool stop = false;` — attenzione all'ordine: dichiara `lavoratori` per **ultimo**, così viene distrutto (join) per primo, mentre coda e mutex sono ancora vivi.
hint: Lavoratore: `while (true) { move_only_function<void()> c; { unique_lock lk(m); cv.wait(lk, [&] { return stop || !coda.empty(); }); if (stop && coda.empty()) return; c = std::move(coda.front()); coda.pop(); } c(); }` — distruttore: `{ lock_guard lk(m); stop = true; } cv.notify_all();`

```cpp solution
#include <condition_variable>
#include <functional>
#include <future>
#include <iostream>
#include <mutex>
#include <queue>
#include <thread>
#include <type_traits>
#include <vector>
using namespace std;

class ThreadPool {
public:
    explicit ThreadPool(size_t n) {
        for (size_t i = 0; i < n; i++)
            lavoratori.emplace_back([this] {
                while (true) {
                    move_only_function<void()> compito;
                    {
                        unique_lock lk(m);
                        cv.wait(lk, [&] { return stop || !coda.empty(); });
                        if (stop && coda.empty()) return;
                        compito = std::move(coda.front());
                        coda.pop();
                    }
                    compito();
                }
            });
    }
    ~ThreadPool() {
        { lock_guard lk(m); stop = true; }
        cv.notify_all();
    }
    template <typename F, typename... Args>
    auto invia(F&& f, Args&&... args) -> future<invoke_result_t<F, Args...>> {
        using R = invoke_result_t<F, Args...>;
        packaged_task<R()> compito(bind(std::forward<F>(f), std::forward<Args>(args)...));
        auto fut = compito.get_future();
        { lock_guard lk(m); coda.emplace(std::move(compito)); }
        cv.notify_one();
        return fut;
    }
private:
    queue<move_only_function<void()>> coda;
    mutex m;
    condition_variable cv;
    bool stop = false;
    vector<jthread> lavoratori;
};

int somma_cifre_fattoriale(int n) {
    vector<int> cifre = {1};
    for (int k = 2; k <= n; k++) {
        int riporto = 0;
        for (int& c : cifre) { int v = c * k + riporto; c = v % 10; riporto = v / 10; }
        while (riporto) { cifre.push_back(riporto % 10); riporto /= 10; }
    }
    int s = 0;
    for (int c : cifre) s += c;
    return s;
}

int main() {
    vector<int> nums;
    int x;
    while (cin >> x) nums.push_back(x);
    vector<future<int>> risultati;
    {
        ThreadPool pool(4);
        for (int n : nums) risultati.push_back(pool.invia(somma_cifre_fattoriale, n));
        for (size_t i = 0; i < nums.size(); i++) cout << nums[i] << "! -> " << risultati[i].get() << endl;
    }
    cout << "pool chiuso" << endl;
    return 0;
}
```
:::

:::recap
- Un thread pool riusa pochi thread per molti compiti, tramite una coda condivisa.
- packaged_task collega un compito al suo future; move_only_function lo conserva nella coda.
- Template variadici e perfect forwarding rendono `invia` generico.
- L'ordine di distruzione dei membri conta: i lavoratori devono fermarsi prima che spariscano coda e mutex.
- Hai completato il Corso 7: padroneggi template avanzati e concorrenza.
:::
