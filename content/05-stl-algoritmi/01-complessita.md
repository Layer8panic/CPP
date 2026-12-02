---
title: Complessità: quanto costa un algoritmo
goal: Stimare il costo di un algoritmo con la notazione O-grande e confrontare soluzioni.
minutes: 20
---

## Contare i passi, non i secondi
Due programmi corretti possono avere prestazioni molto diverse. Per confrontarli non misuriamo i secondi (dipendono dal computer) ma **come cresce il numero di operazioni** quando cresce la dimensione `n` dell'input. È la **complessità asintotica**, scritta con la notazione **O-grande**.

| Complessità | Nome | Esempio | n = 1 000 | n = 1 000 000 |
|---|---|---|---|---|
| O(1) | costante | accesso `v[i]` | 1 | 1 |
| O(log n) | logaritmica | ricerca binaria | ~10 | ~20 |
| O(n) | lineare | trovare il massimo | 1 000 | 1 000 000 |
| O(n log n) | quasi lineare | `std::sort` | ~10 000 | ~20 000 000 |
| O(n²) | quadratica | due cicli annidati su n | 1 000 000 | 10¹² (ore!) |
| O(2ⁿ) | esponenziale | provare tutti i sottoinsiemi | impossibile | impossibile |

Le costanti e i termini minori si ignorano: 3n + 5 è O(n). Conta la **forma** della crescita.

:::quiz
? Un algoritmo con due cicli `for` annidati, ciascuno da 0 a n, che complessità ha?
- O(n)
- O(2n)
+ O(n²)
> Il ciclo interno fa n passi per ognuno degli n passi del ciclo esterno: n × n.
:::

## Lo stesso problema, due soluzioni
Problema: un elenco contiene un **duplicato**? La soluzione ingenua confronta ogni coppia: O(n²). Ordinando prima, i duplicati diventano **vicini**: O(n log n) per l'ordinamento + O(n) per il controllo.

```cpp run
#include <algorithm>
#include <chrono>
#include <iostream>
#include <vector>
using namespace std;

bool dup_lento(const vector<int>& v) {               // O(n²)
    for (size_t i = 0; i < v.size(); i++)
        for (size_t j = i + 1; j < v.size(); j++)
            if (v[i] == v[j]) return true;
    return false;
}

bool dup_veloce(vector<int> v) {                     // O(n log n), lavora su una copia
    sort(v.begin(), v.end());
    return adjacent_find(v.begin(), v.end()) != v.end();
}

int main() {
    vector<int> v(20000);
    for (int i = 0; i < 20000; i++) v[i] = i * 7;    // nessun duplicato: caso peggiore
    auto t0 = chrono::steady_clock::now();
    bool a = dup_lento(v);
    auto t1 = chrono::steady_clock::now();
    bool b = dup_veloce(v);
    auto t2 = chrono::steady_clock::now();
    cout << boolalpha << a << " " << b << endl;
    cout << "lento:  " << chrono::duration_cast<chrono::milliseconds>(t1 - t0).count() << " ms" << endl;
    cout << "veloce: " << chrono::duration_cast<chrono::milliseconds>(t2 - t1).count() << " ms" << endl;
    return 0;
}
```

Eseguilo: con 20 000 elementi la versione quadratica fa circa 200 milioni di confronti, quella veloce poche centinaia di migliaia. Raddoppiando n, la prima diventa **4 volte** più lenta, la seconda poco più di 2.

> Regola pratica per i problemi da gara e da colloquio: un computer fa circa 10⁸–10⁹ operazioni semplici al secondo. Con n = 10⁵ un O(n²) (10¹⁰) è troppo lento, un O(n log n) è istantaneo.

## Complessità della libreria standard
Ogni operazione dei contenitori ha una complessità **garantita dallo standard**: è il criterio principale per scegliere il contenitore giusto, come vedrai nelle prossime lezioni.

| Operazione | `vector` | `list` | `set`/`map` | `unordered_set`/`map` |
|---|---|---|---|---|
| accesso per indice | O(1) | — | — | — |
| ricerca di un valore | O(n) | O(n) | O(log n) | O(1) medio |
| inserimento in fondo | O(1) ammortizzato | O(1) | — | — |
| inserimento in mezzo | O(n) | O(1)* | O(log n) | O(1) medio |

\* se hai già un iteratore alla posizione.

:::quiz
? Devi verificare 1 milione di volte se un numero appartiene a un insieme di 1 milione di numeri. Quale scelta è più adatta?
- Un vector, cercando con un ciclo ogni volta
  ! 10⁶ ricerche × 10⁶ elementi = 10¹² operazioni.
+ Un unordered_set (o un set)
- Una list
> Con ricerche O(1) o O(log n) il totale resta intorno a 10⁶–2×10⁷ operazioni.
:::

:::sfida
**Somma di due.** Leggi un intero `obiettivo`, poi una sequenza di interi. Stampa `si` se esistono **due elementi in posizioni diverse** la cui somma è l'obiettivo, altrimenti `no`. La soluzione deve essere **O(n log n)** o migliore (i test più grandi lo richiederebbero): ordina e usa due indici che partono dagli estremi.

```cpp starter
#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    long long obiettivo;
    cin >> obiettivo;
    vector<long long> v;
    long long x;
    while (cin >> x) v.push_back(x);
    // ordina e usa due indici i (dall'inizio) e j (dalla fine)
    return 0;
}
```

```test
10
3 8 1 7 5
>>>
si
```

```test
10
5 1 2
>>>
no
```

```test
-4
-1 -3 6 2 0
>>>
si
```

hint: Dopo `sort`: `size_t i = 0, j = v.size() - 1; while (i < j) { long long s = v[i] + v[j]; if (s == obiettivo) ... else if (s < obiettivo) i++; else j--; }`
hint: Attenzione al vector vuoto: `v.size() - 1` su un size_t vuoto è un numero enorme. Controlla prima `v.size() < 2`.

```cpp solution
#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    long long obiettivo;
    cin >> obiettivo;
    vector<long long> v;
    long long x;
    while (cin >> x) v.push_back(x);
    sort(v.begin(), v.end());
    bool trovato = false;
    if (v.size() >= 2) {
        size_t i = 0, j = v.size() - 1;
        while (i < j) {
            long long s = v[i] + v[j];
            if (s == obiettivo) { trovato = true; break; }
            if (s < obiettivo) i++;
            else j--;
        }
    }
    cout << (trovato ? "si" : "no") << endl;
    return 0;
}
```
:::

:::recap
- La complessità O-grande descrive come cresce il costo al crescere di n.
- Gerarchia: O(1) < O(log n) < O(n) < O(n log n) < O(n²) < O(2ⁿ).
- Un algoritmo migliore batte qualunque ottimizzazione di dettaglio.
- Le complessità dei contenitori standard guidano la scelta del contenitore.
:::
