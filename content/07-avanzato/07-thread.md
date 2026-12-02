---
title: Thread: fare più cose insieme
goal: Avviare e attendere thread con std::thread e std::jthread e dividere il lavoro tra i core.
minutes: 20
---

## Perché la concorrenza
I processori moderni hanno molti **core**. Un programma con un solo flusso di esecuzione ne usa uno. Un **thread** è un flusso di esecuzione indipendente all'interno dello stesso programma: i thread condividono la memoria e possono lavorare **in parallelo** su core diversi.

```cpp run
#include <iostream>
#include <thread>
#include <vector>
using namespace std;

void lavora(int id, int& risultato) {
    long long s = 0;
    for (int i = 0; i < 1000; i++) s += i * id;
    risultato = s;                         // ogni thread scrive nella SUA cella
}

int main() {
    cout << "core disponibili: almeno " << (thread::hardware_concurrency() > 0 ? 1 : 0) << endl;
    vector<int> risultati(4);
    vector<thread> t;
    for (int id = 0; id < 4; id++) t.emplace_back(lavora, id, ref(risultati[id]));   // avvio
    for (auto& th : t) th.join();         // attesa: OBBLIGATORIA
    for (int r : risultati) cout << r << " ";
    cout << endl;
    return 0;
}
```

```output
core disponibili: almeno 1
0 499500 999000 1498500 
```

- Il costruttore di `std::thread` avvia subito la funzione con gli argomenti dati.
- Gli argomenti vengono **copiati**: per passare un riferimento serve `std::ref`.
- `join()` aspetta la fine del thread. Se un `std::thread` viene distrutto senza `join()` (o `detach()`), il programma **termina** con `std::terminate`.
- L'ordine di esecuzione dei thread non è prevedibile; per avere un output deterministico, qui ogni thread scrive nella propria cella e stampiamo solo dopo i `join`.

:::quiz
? Che cosa succede se un std::thread esce dallo scope senza join() né detach()?
- Il thread viene fermato silenziosamente
+ Il programma termina con std::terminate
- Il thread continua in background
> È una regola di sicurezza: dimenticare join è quasi sempre un bug.
:::

## std::jthread: il thread RAII (C++20)
`std::jthread` fa `join()` **automaticamente** nel distruttore (RAII) e supporta l'**interruzione cooperativa**: riceve uno `std::stop_token` che il thread controlla per sapere se gli è stato chiesto di fermarsi.

```cpp run
#include <chrono>
#include <iostream>
#include <thread>
using namespace std;

int main() {
    int giri = 0;
    {
        jthread lavoratore([&giri](stop_token st) {
            while (!st.stop_requested()) {          // controlla se deve fermarsi
                ++giri;
                this_thread::sleep_for(1ms);
            }
        });
        this_thread::sleep_for(20ms);
        lavoratore.request_stop();                  // chiede di fermarsi
    }                                               // join automatico qui
    cout << "fermato dopo " << (giri > 0 ? "alcuni" : "zero") << " giri" << endl;
    return 0;
}
```

```output
fermato dopo alcuni giri
```

> Preferisci sempre `jthread` a `thread`: è impossibile dimenticare il join.

## Dividere il lavoro
Lo schema classico per parallelizzare un calcolo su dati grandi: dividi l'intervallo in tanti **blocchi** quanti i thread, fai calcolare a ognuno un risultato **parziale** in una propria variabile, e combina i parziali alla fine. Nessun thread scrive dove scrive un altro: niente conflitti.

:::quiz
? Perché nell'esempio ogni thread scrive in `risultati[id]` invece che in un'unica variabile condivisa?
+ Per evitare che due thread modifichino la stessa memoria contemporaneamente (data race)
- Perché i thread non possono condividere variabili
- Per motivi di stile
> Scrivere contemporaneamente nella stessa variabile senza sincronizzazione è undefined behavior (lezione successiva).
:::

:::sfida
Calcola in parallelo la **somma dei quadrati** dei numeri da 1 a N usando `K` thread (`std::jthread`). Dividi l'intervallo [1, N] in K blocchi contigui il più possibile uguali (gli ultimi possono avere un elemento in meno o in più), ogni thread calcola la somma del suo blocco in `parziali[i]`, poi somma i parziali. Stampa i parziali e il totale.

Input: `N K`.

```cpp starter
#include <iostream>
#include <thread>
#include <vector>
using namespace std;

int main() {
    long long N;
    int K;
    cin >> N >> K;
    vector<long long> parziali(K, 0);
    {
        vector<jthread> t;
        for (int i = 0; i < K; i++) {
            // calcola [inizio, fine] del blocco i e avvia un thread
        }
    }   // join automatico
    // stampa parziali e totale
    return 0;
}
```

```test
10 3
>>>
parziali: 14 77 294
totale: 385
```

```test
6 2
>>>
parziali: 14 77
totale: 91
```

hint: Blocco i: `long long inizio = 1 + N * i / K, fine = N * (i + 1) / K;` (con N=10, K=3: 1–3, 4–6, 7–10).
hint: `t.emplace_back([&parziali, i, inizio, fine] { long long s = 0; for (long long x = inizio; x <= fine; x++) s += x * x; parziali[i] = s; });`

```cpp solution
#include <iostream>
#include <thread>
#include <vector>
using namespace std;

int main() {
    long long N;
    int K;
    cin >> N >> K;
    vector<long long> parziali(K, 0);
    {
        vector<jthread> t;
        for (int i = 0; i < K; i++) {
            long long inizio = 1 + N * i / K, fine = N * (i + 1) / K;
            t.emplace_back([&parziali, i, inizio, fine] {
                long long s = 0;
                for (long long x = inizio; x <= fine; x++) s += x * x;
                parziali[i] = s;
            });
        }
    }
    long long totale = 0;
    cout << "parziali:";
    for (long long p : parziali) { cout << " " << p; totale += p; }
    cout << endl << "totale: " << totale << endl;
    return 0;
}
```
:::

:::recap
- Un thread è un flusso di esecuzione parallelo che condivide la memoria del programma.
- `std::thread` va sempre joinato; `std::jthread` lo fa da solo e supporta lo stop cooperativo.
- Gli argomenti si copiano: per i riferimenti serve `std::ref`.
- Per parallelizzare: blocchi separati, risultati parziali separati, combinazione finale.
:::
