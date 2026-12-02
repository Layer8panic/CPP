---
title: Gli iteratori
goal: Capire gli iteratori come puntatori generalizzati e usarli per percorrere qualsiasi contenitore.
minutes: 20
---

## Un modo uniforme di percorrere i contenitori
Un `vector` si percorre con un indice, ma una `list` o un `set` no: non hanno `[i]`. Gli **iteratori** sono l'astrazione comune: oggetti che **indicano** un elemento e sanno passare al successivo. Si usano come puntatori:

| Operazione | Significato |
|---|---|
| `c.begin()` | iteratore al primo elemento |
| `c.end()` | iteratore **oltre l'ultimo** (non dereferenziabile) |
| `*it` | l'elemento indicato |
| `++it` | passa al successivo |
| `it->membro` | accesso a un membro dell'elemento |

```cpp run
#include <iostream>
#include <list>
#include <map>
#include <string>
#include <vector>
using namespace std;

int main() {
    vector<int> v = {3, 1, 4};
    for (auto it = v.begin(); it != v.end(); ++it) *it *= 10;   // modifica tramite iteratore
    for (int x : v) cout << x << " ";
    cout << endl;

    list<string> l = {"a", "b", "c"};
    for (auto it = l.rbegin(); it != l.rend(); ++it) cout << *it;  // al contrario
    cout << endl;

    map<string, int> m = {{"x", 1}, {"y", 2}};
    for (auto it = m.begin(); it != m.end(); ++it) cout << it->first << "=" << it->second << " ";
    cout << endl;
    return 0;
}
```

```output
30 10 40 
cba
x=1 y=2 
```

Il **range-for** che usi da tempo è solo una scorciatoia: `for (auto x : c)` viene tradotto in un ciclo con `begin()` ed `end()`.

:::quiz
? Che cosa succede dereferenziando `v.end()`?
- Si ottiene l'ultimo elemento
+ Undefined behavior: end() indica la posizione dopo l'ultimo
- Si ottiene 0
> L'intervallo è semiaperto [begin, end): end serve solo come confine.
:::

## Categorie di iteratori
Non tutti gli iteratori sanno fare le stesse cose. Le categorie principali, dalla più semplice:

| Categoria | Operazioni in più | Contenitori |
|---|---|---|
| input / forward | `++`, `*`, `==` | `forward_list`, `unordered_*` |
| bidirectional | anche `--` | `list`, `set`, `map` |
| random access | `it + n`, `it[n]`, `it2 - it1`, `<` | `deque` |
| contiguous | elementi contigui in memoria | `vector`, `array`, `string` |

Gli algoritmi chiedono la categoria che serve: `std::sort` vuole iteratori **random access**, per questo non funziona su una `list` (che ha il suo metodo `l.sort()`).

> Le funzioni `std::next(it, n)`, `std::prev(it)` e `std::distance(a, b)` funzionano con qualsiasi categoria (in O(n) se non è random access).

## Iteratori e modifiche
Gli iteratori possono diventare **invalidi** quando il contenitore cambia (come già visto per i vector). Il caso tipico è cancellare durante un ciclo: `erase` restituisce l'iteratore all'elemento **successivo**, da usare per continuare:

```cpp run
#include <iostream>
#include <map>
#include <string>
using namespace std;

int main() {
    map<string, int> scorte = {{"mele", 0}, {"pere", 5}, {"kiwi", 0}, {"uva", 2}};
    for (auto it = scorte.begin(); it != scorte.end(); ) {
        if (it->second == 0) it = scorte.erase(it);   // erase restituisce il successivo
        else ++it;
    }
    for (const auto& [k, v] : scorte) cout << k << " " << v << endl;
    return 0;
}
```

```output
pere 5
uva 2
```

:::quiz
? Perché nel ciclo di cancellazione `++it` non è nell'intestazione del for?
+ Perché dopo erase si usa l'iteratore restituito, e incrementare anche quello salterebbe un elemento (o userebbe un iteratore invalido)
- Perché le map non supportano ++
- È solo una scelta di stile
> L'iteratore cancellato non è più valido: si prosegue da quello restituito da erase.
:::

:::sfida
Scrivi la funzione **generica** (template, vedrai i dettagli nella lezione 11; qui copia l'intestazione) che restituisce un iteratore al **secondo elemento più grande distinto** di un intervallo, oppure `fine` se non esiste:

```cpp
template <typename It>
It secondo_massimo(It inizio, It fine)
```

Deve funzionare con **qualsiasi** contenitore (usa solo `++`, `*`, `!=`, `<`, `==`). Il `main` la prova su un `vector` e una `list`.

```cpp starter
#include <iostream>
#include <list>
#include <vector>
using namespace std;

template <typename It>
It secondo_massimo(It inizio, It fine) {
    return fine;
}

int main() {
    vector<int> v;
    int x;
    while (cin >> x) v.push_back(x);
    list<int> l(v.begin(), v.end());
    auto a = secondo_massimo(v.begin(), v.end());
    auto b = secondo_massimo(l.begin(), l.end());
    if (a == v.end()) cout << "vector: nessuno" << endl; else cout << "vector: " << *a << endl;
    if (b == l.end()) cout << "list: nessuno" << endl; else cout << "list: " << *b << endl;
    return 0;
}
```

```test
4 9 2 9 7
>>>
vector: 7
list: 7
```

```test
5 5 5
>>>
vector: nessuno
list: nessuno
```

hint: Prima passata: trova l'iteratore al massimo. Seconda passata: cerca il più grande tra gli elementi strettamente minori del massimo.
hint: `It best = fine; for (It it = inizio; it != fine; ++it) if (*it < *mx && (best == fine || *best < *it)) best = it;`

```cpp solution
#include <iostream>
#include <list>
#include <vector>
using namespace std;

template <typename It>
It secondo_massimo(It inizio, It fine) {
    if (inizio == fine) return fine;
    It mx = inizio;
    for (It it = inizio; it != fine; ++it) if (*mx < *it) mx = it;
    It best = fine;
    for (It it = inizio; it != fine; ++it)
        if (*it < *mx && (best == fine || *best < *it)) best = it;
    return best;
}

int main() {
    vector<int> v;
    int x;
    while (cin >> x) v.push_back(x);
    list<int> l(v.begin(), v.end());
    auto a = secondo_massimo(v.begin(), v.end());
    auto b = secondo_massimo(l.begin(), l.end());
    if (a == v.end()) cout << "vector: nessuno" << endl; else cout << "vector: " << *a << endl;
    if (b == l.end()) cout << "list: nessuno" << endl; else cout << "list: " << *b << endl;
    return 0;
}
```
:::

:::recap
- Gli iteratori sono puntatori generalizzati: `begin()`, `end()`, `*it`, `++it`.
- Gli intervalli sono semiaperti: end() non si dereferenzia.
- Le categorie (forward, bidirectional, random access, contiguous) determinano gli algoritmi utilizzabili.
- Quando cancelli durante un ciclo, prosegui con l'iteratore restituito da erase.
:::
