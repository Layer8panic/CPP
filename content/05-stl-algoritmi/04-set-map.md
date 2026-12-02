---
title: set e map: insiemi e dizionari ordinati
goal: Usare set, map e multimap per elementi unici e associazioni chiave-valore.
minutes: 20
---

## set: elementi unici e ordinati
`std::set<T>` contiene elementi **senza duplicati**, mantenuti sempre **ordinati**. Inserimento, ricerca e rimozione costano O(log n) (internamente è un albero rosso-nero bilanciato).

```cpp run
#include <iostream>
#include <set>
#include <string>
using namespace std;

int main() {
    set<string> visitati;
    for (string s : {"Roma", "Milano", "Roma", "Bari", "Milano"}) visitati.insert(s);
    cout << visitati.size() << " città:";
    for (const string& c : visitati) cout << " " << c;     // in ordine alfabetico
    cout << endl;
    cout << boolalpha << visitati.contains("Bari") << endl; // C++20 (prima: count(x) > 0)
    visitati.erase("Roma");
    auto [it, nuovo] = visitati.insert("Bari");             // insert dice se ha inserito
    cout << nuovo << endl;
    return 0;
}
```

```output
3 città: Bari Milano Roma
true
false
```

## map: dizionari chiave → valore
`std::map<K, V>` associa a ogni **chiave** unica un **valore**, ordinato per chiave. È il contenitore ideale per conteggi, indici e configurazioni.

```cpp run
#include <iostream>
#include <map>
#include <sstream>
#include <string>
using namespace std;

int main() {
    istringstream testo("il gatto e il cane e il topo");
    map<string, int> freq;
    string parola;
    while (testo >> parola) freq[parola]++;     // [] crea la voce a 0 se non esiste
    for (const auto& [p, n] : freq) cout << p << ": " << n << endl;

    map<string, string> capitali = {{"Italia", "Roma"}, {"Francia", "Parigi"}};
    if (auto it = capitali.find("Spagna"); it == capitali.end()) cout << "Spagna non presente" << endl;
    cout << capitali.at("Italia") << endl;      // at lancia se la chiave manca
    return 0;
}
```

```output
cane: 1
e: 2
gatto: 1
il: 3
topo: 1
Spagna non presente
Roma
```

>! `m[chiave]` **inserisce** la chiave (con valore di default) se non esiste: comodo per contare, pericoloso per controllare. Per sapere se una chiave esiste usa `contains`, `find` o `count`, che non modificano la mappa. E `operator[]` non si può usare su una mappa `const`.

:::quiz
? Dopo `map<string,int> m; if (m["x"] == 0) {}` quanto vale `m.size()`?
- 0
+ 1
- Errore di compilazione
> L'accesso con [] ha creato la voce "x" con valore 0.
:::

## Ordine, ricerche per intervallo e multimap
Poiché set e map sono ordinati, permettono ricerche per **intervallo**: `lower_bound(x)` trova il primo elemento ≥ x, `upper_bound(x)` il primo > x. `multiset` e `multimap` ammettono chiavi **ripetute**.

```cpp run
#include <iostream>
#include <map>
#include <set>
#include <string>
using namespace std;

int main() {
    set<int> s = {10, 20, 30, 40, 50};
    for (auto it = s.lower_bound(15); it != s.upper_bound(40); ++it) cout << *it << " ";
    cout << endl;
    multimap<string, string> esami = {{"Ada", "Analisi"}, {"Bob", "Fisica"}, {"Ada", "Chimica"}};
    cout << "Ada ha " << esami.count("Ada") << " esami" << endl;
    auto [da, a] = esami.equal_range("Ada");
    for (auto it = da; it != a; ++it) cout << it->second << endl;
    return 0;
}
```

```output
20 30 40 
Ada ha 2 esami
Analisi
Chimica
```

:::quiz
? Quale contenitore usi per memorizzare il numero di telefono di ogni persona (un numero per persona) e stamparli in ordine di nome?
+ `map<string, string>`
- `set<string>`
- `vector<string>`
> Un'associazione nome → numero, ordinata per chiave.
:::

:::sfida
Leggi righe `studente materia voto` fino alla fine. Stampa:

1. per ogni **materia**, in ordine alfabetico, la media dei voti con 1 decimale: `materia: X`;
2. l'elenco degli studenti **senza ripetizioni** in ordine alfabetico, su una riga: `Studenti: a b c`;
3. la materia con la media più alta (in parità, la prima in ordine alfabetico): `Migliore: materia`.

```cpp starter
#include <iomanip>
#include <iostream>
#include <map>
#include <set>
#include <string>
using namespace std;

int main() {
    string studente, materia;
    int voto;
    // usa una map<string, pair<int,int>> (somma, conteggio) e un set<string>
    return 0;
}
```

```test
ada storia 8
bob matematica 6
ada matematica 9
eva storia 7
bob storia 6
>>>
matematica: 7.5
storia: 7.0
Studenti: ada bob eva
Migliore: matematica
```

hint: `map<string, pair<int, int>> m; ... m[materia].first += voto; m[materia].second++;`
hint: Media: `double(p.first) / p.second`; stampa con `fixed << setprecision(1)`. Per la migliore aggiorna solo con `>`.

```cpp solution
#include <iomanip>
#include <iostream>
#include <map>
#include <set>
#include <string>
using namespace std;

int main() {
    string studente, materia;
    int voto;
    map<string, pair<int, int>> m;
    set<string> studenti;
    while (cin >> studente >> materia >> voto) {
        m[materia].first += voto;
        m[materia].second++;
        studenti.insert(studente);
    }
    cout << fixed << setprecision(1);
    string migliore;
    double best = -1;
    for (const auto& [mat, p] : m) {
        double media = double(p.first) / p.second;
        cout << mat << ": " << media << endl;
        if (media > best) { best = media; migliore = mat; }
    }
    cout << "Studenti:";
    for (const string& s : studenti) cout << " " << s;
    cout << endl;
    cout << "Migliore: " << migliore << endl;
    return 0;
}
```
:::

:::recap
- `set`: elementi unici e ordinati, operazioni O(log n).
- `map`: dizionario ordinato chiave → valore; `[]` inserisce se la chiave manca.
- Per controllare l'esistenza usa `contains`/`find`/`count`; `at` lancia se manca.
- `lower_bound`/`upper_bound` permettono ricerche per intervallo; `multiset`/`multimap` ammettono duplicati.
:::
