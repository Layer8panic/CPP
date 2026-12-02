---
title: Progetto: l'analizzatore di testo
goal: Combinare contenitori, algoritmi e ranges in uno strumento di analisi completo.
minutes: 20
---

## Il problema
Vogliamo uno strumento che, dato un testo, produca un piccolo **rapporto**: quante parole, quante distinte, le più frequenti, la parola più lunga. È il cuore di motori di ricerca, correttori e analisi dei dati.

Le fasi, ognuna con lo strumento giusto:

| Fase | Strumento |
|---|---|
| leggere le parole e **normalizzarle** (minuscole, senza punteggiatura) | `transform`, `erase_if`, `<cctype>` |
| contare le frequenze | `unordered_map<string, int>` (O(1) medio) |
| ordinare per frequenza decrescente, a parità alfabetico | `vector<pair>` + `sort` con lambda |
| prendere i primi k | `partial_sort` o `views::take` |

> Separare il programma in fasi, ciascuna con una funzione, rende ogni pezzo testabile: puoi verificare `normalizza("Ciao!")` senza leggere un file.

## Ordinare per più criteri
Il confronto "frequenza decrescente, poi parola crescente" si esprime bene con una lambda. Un trucco elegante usa `std::tie` (o le tuple), che confrontano elemento per elemento; mettendo la frequenza con il segno meno si ottiene l'ordine decrescente:

```cpp run
#include <algorithm>
#include <iostream>
#include <string>
#include <tuple>
#include <vector>
using namespace std;

int main() {
    vector<pair<string, int>> v = {{"casa", 2}, {"albero", 3}, {"bosco", 2}, {"zeta", 3}};
    sort(v.begin(), v.end(), [](const auto& a, const auto& b) {
        return make_tuple(-a.second, a.first) < make_tuple(-b.second, b.first);
    });
    for (const auto& [p, n] : v) cout << p << " " << n << endl;
    return 0;
}
```

```output
albero 3
zeta 3
bosco 2
casa 2
```

:::quiz
? Perché usare `unordered_map` invece di `map` per contare le parole?
+ Inserimenti e ricerche O(1) medi invece di O(log n); l'ordine lo otteniamo dopo con sort
- Perché map non può avere stringhe come chiave
- Perché unordered_map ordina automaticamente per frequenza
> Contiamo velocemente e ordiniamo una volta sola alla fine.
:::

:::quiz
? Come si normalizza "Ciao," in "ciao"?
- Con `sort`
+ Rimuovendo i caratteri non alfabetici e convertendo in minuscolo
- Con `reverse`
> erase_if per la punteggiatura e transform con tolower.
:::

:::sfida
Scrivi l'analizzatore. La **prima riga** contiene `k`; il resto è testo libero (più righe). Normalizza ogni parola: tieni solo le lettere (`isalpha`) e convertile in minuscolo; scarta le parole che diventano vuote. Stampa:

```text
Parole: N
Distinte: D
Piu lunga: P
Top k:
parola1 n1
parola2 n2
...
```

- "Piu lunga": la più lunga; a parità, la prima in ordine alfabetico.
- Top k: le k parole più frequenti (frequenza decrescente, poi alfabetico); se le distinte sono meno di k, stampale tutte.

```cpp starter
#include <algorithm>
#include <cctype>
#include <iostream>
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

string normalizza(string p) {
    // solo lettere, minuscole
    return p;
}

int main() {
    size_t k;
    cin >> k;
    unordered_map<string, int> freq;
    int totale = 0;
    string p;
    while (cin >> p) {
        // normalizza e conta
    }
    // rapporto
    return 0;
}
```

```test
3
Il gatto e il cane. Il cane, il gatto!
E poi... il topo?
>>>
Parole: 13
Distinte: 6
Piu lunga: gatto
Top 3:
il 5
cane 2
e 2
```

```test
5
Uno, due; DUE!
>>>
Parole: 3
Distinte: 2
Piu lunga: due
Top 5:
due 2
uno 1
```

hint: `erase_if(p, [](unsigned char c) { return !isalpha(c); }); transform(p.begin(), p.end(), p.begin(), [](unsigned char c) { return tolower(c); });`
hint: Copia la mappa in `vector<pair<string,int>> v(freq.begin(), freq.end());`, ordinala con il criterio a tuple e stampa i primi `min(k, v.size())`.

```cpp solution
#include <algorithm>
#include <cctype>
#include <iostream>
#include <string>
#include <tuple>
#include <unordered_map>
#include <vector>
using namespace std;

string normalizza(string p) {
    erase_if(p, [](unsigned char c) { return !isalpha(c); });
    transform(p.begin(), p.end(), p.begin(), [](unsigned char c) { return tolower(c); });
    return p;
}

int main() {
    size_t k;
    cin >> k;
    unordered_map<string, int> freq;
    int totale = 0;
    string p;
    while (cin >> p) {
        p = normalizza(p);
        if (p.empty()) continue;
        freq[p]++;
        totale++;
    }
    vector<pair<string, int>> v(freq.begin(), freq.end());
    sort(v.begin(), v.end(), [](const auto& a, const auto& b) {
        return make_tuple(-a.second, a.first) < make_tuple(-b.second, b.first);
    });
    string lunga;
    for (const auto& [w, n] : freq)
        if (w.size() > lunga.size() || (w.size() == lunga.size() && w < lunga)) lunga = w;
    cout << "Parole: " << totale << endl;
    cout << "Distinte: " << freq.size() << endl;
    cout << "Piu lunga: " << lunga << endl;
    cout << "Top " << k << ":" << endl;
    for (size_t i = 0; i < min(k, v.size()); i++) cout << v[i].first << " " << v[i].second << endl;
    return 0;
}
```
:::

:::recap
- Un buon programma si divide in fasi chiare, ognuna con lo strumento più adatto.
- unordered_map per contare, vector + sort per ordinare con criteri multipli.
- Le tuple confrontano elemento per elemento: ottime per ordinamenti a più chiavi.
- Hai completato il Corso 5: conosci la libreria standard e gli algoritmi fondamentali.
:::
