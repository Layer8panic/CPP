---
title: unordered_map e unordered_set: le tabelle hash
goal: Capire come funziona l'hashing e usare i contenitori non ordinati, anche con chiavi personalizzate.
minutes: 20
---

## Ricerca in tempo costante
`unordered_map` e `unordered_set` sono **tabelle hash**: una funzione di **hash** trasforma la chiave in un numero che indica in quale "secchiello" (*bucket*) cercarla. In media inserimento, ricerca e rimozione costano **O(1)**, contro l'O(log n) di map e set.

In cambio:

- gli elementi **non hanno un ordine** prevedibile;
- nel caso peggiore (molte chiavi nello stesso bucket) le operazioni degradano a O(n);
- servono una funzione di hash e l'operatore `==` per il tipo della chiave.

```cpp run
#include <iostream>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>
using namespace std;

int main() {
    unordered_map<string, int> eta = {{"ada", 36}, {"bob", 17}};
    eta["eva"] = 15;
    eta.insert_or_assign("bob", 18);
    cout << eta["bob"] << " " << eta.size() << endl;
    cout << boolalpha << eta.contains("ugo") << endl;

    // primo elemento ripetuto in una sequenza: O(n) con un unordered_set
    vector<int> v = {4, 7, 1, 9, 7, 4};
    unordered_set<int> visti;
    for (int x : v) {
        if (!visti.insert(x).second) { cout << "primo ripetuto: " << x << endl; break; }
    }
    return 0;
}
```

```output
18 3
false
primo ripetuto: 7
```

:::quiz
? Devi stampare le chiavi di un dizionario in ordine alfabetico. Che cosa scegli?
+ map
- unordered_map
> unordered_map non garantisce alcun ordine; map sì.
:::

## Chiavi personalizzate
Per usare un tuo tipo come chiave servono `==` e una specializzazione di `std::hash` (oppure un oggetto hash passato come parametro). Un modo comune per combinare gli hash dei campi:

```cpp run
#include <functional>
#include <iostream>
#include <string>
#include <unordered_map>
using namespace std;

struct Punto {
    int x, y;
    bool operator==(const Punto&) const = default;
};

struct HashPunto {
    size_t operator()(const Punto& p) const {
        size_t h1 = hash<int>{}(p.x), h2 = hash<int>{}(p.y);
        return h1 ^ (h2 * 0x9e3779b97f4a7c15ULL);   // combinazione semplice
    }
};

int main() {
    unordered_map<Punto, string, HashPunto> mappa;
    mappa[{0, 0}] = "origine";
    mappa[{2, 3}] = "tesoro";
    cout << mappa[{2, 3}] << " " << mappa.size() << endl;
    return 0;
}
```

```output
tesoro 2
```

> Un buon hash distribuisce le chiavi uniformemente. Una funzione che restituisce sempre 0 è "corretta" ma trasforma la tabella in una lista: tutte le operazioni diventano O(n).

## map o unordered_map?
| Ti serve… | Scegli |
|---|---|
| ordine delle chiavi, ricerche per intervallo, `lower_bound` | `map` / `set` |
| solo inserire/cercare/rimuovere il più velocemente possibile | `unordered_map` / `unordered_set` |
| prestazioni prevedibili nel caso peggiore | `map` / `set` |

:::quiz
? Perché un hash che restituisce sempre lo stesso valore è una pessima idea?
- Il programma non compila
+ Tutte le chiavi finiscono nello stesso bucket e le operazioni diventano O(n)
- Si perdono elementi
> L'hash costante è legale ma distrugge le prestazioni.
:::

:::sfida
**Anagrammi.** Leggi parole fino alla fine dell'input e raggruppale per **anagramma** (stesse lettere in ordine diverso). Usa una `unordered_map<string, vector<string>>` la cui chiave è la parola con le lettere ordinate.

Stampa solo i gruppi con **almeno 2 parole**, ciascuno su una riga con le parole in ordine alfabetico separate da spazio; le righe stesse vanno stampate in ordine alfabetico (dato che unordered_map non ha ordine, raccogli le righe in un vector e ordinalo).

```cpp starter
#include <algorithm>
#include <iostream>
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

int main() {
    unordered_map<string, vector<string>> gruppi;
    string p;
    while (cin >> p) {
        // chiave = p con le lettere ordinate
    }
    // costruisci le righe, ordinale e stampale
    return 0;
}
```

```test
roma amor mora cane acne enca lupo ramo
>>>
acne cane enca
amor mora ramo roma
```

```test
uno due tre
>>>

```

hint: `string k = p; sort(k.begin(), k.end()); gruppi[k].push_back(p);`
hint: Per ogni gruppo con size ≥ 2: ordina le parole, uniscile con spazi in una stringa e mettila in un `vector<string> righe`; poi ordina `righe`.

```cpp solution
#include <algorithm>
#include <iostream>
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

int main() {
    unordered_map<string, vector<string>> gruppi;
    string p;
    while (cin >> p) {
        string k = p;
        sort(k.begin(), k.end());
        gruppi[k].push_back(p);
    }
    vector<string> righe;
    for (auto& [k, parole] : gruppi) {
        if (parole.size() < 2) continue;
        sort(parole.begin(), parole.end());
        string r;
        for (const string& w : parole) r += (r.empty() ? "" : " ") + w;
        righe.push_back(r);
    }
    sort(righe.begin(), righe.end());
    for (const string& r : righe) cout << r << endl;
    return 0;
}
```
:::

:::recap
- unordered_map/set sono tabelle hash: operazioni O(1) in media, nessun ordine.
- Le chiavi richiedono `==` e una funzione di hash.
- Un hash scadente degrada le prestazioni a O(n).
- Scegli map/set per ordine e garanzie, unordered per la massima velocità media.
:::
