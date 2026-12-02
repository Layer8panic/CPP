---
title: I puntatori
goal: Dichiarare puntatori, leggere e scrivere attraverso di essi, usare nullptr.
minutes: 20
---

## Una variabile che contiene un indirizzo
Un **puntatore** è una variabile il cui valore è un **indirizzo di memoria**. Si dichiara con `*` dopo il tipo puntato:

```cpp run
#include <iostream>
using namespace std;

int main() {
    int x = 10;
    int* p = &x;          // p "punta a" x
    cout << *p << endl;   // dereferenziazione: il valore all'indirizzo contenuto in p
    *p = 25;              // scrive in x attraverso p
    cout << x << endl;
    int y = 7;
    p = &y;               // un puntatore può cambiare bersaglio (un riferimento no)
    cout << *p << endl;
    return 0;
}
```

```output
10
25
7
```

| Scrittura | Significato |
|---|---|
| `int* p` | p è un puntatore a int |
| `&x` | indirizzo di x |
| `*p` | l'oggetto puntato da p (in lettura e in scrittura) |
| `p->campo` | campo dell'oggetto puntato, equivale a `(*p).campo` |

:::quiz
? Dopo `int a = 3; int* q = &a; *q = *q * 2;` quanto vale a?
- 3
+ 6
- L'indirizzo di a moltiplicato per 2
> `*q` è a stessa: a = a * 2.
:::

## nullptr: il puntatore che non punta a niente
Un puntatore può valere `nullptr`, cioè "nessun oggetto". È utile per esprimere l'**assenza** (come la funzione `trovaLibro` del progetto biblioteca). Ma dereferenziare `nullptr` è **undefined behavior**: di solito il programma va in crash (*segmentation fault*). Quindi si controlla sempre:

```cpp run
#include <iostream>
#include <string>
#include <vector>
using namespace std;

struct Studente { string nome; int voto; };

const Studente* cerca(const vector<Studente>& v, const string& nome) {
    for (const Studente& s : v) if (s.nome == nome) return &s;
    return nullptr;
}

int main() {
    vector<Studente> classe = {{"Ada", 9}, {"Bob", 6}};
    for (string n : {"Bob", "Eva"}) {
        const Studente* s = cerca(classe, n);
        if (s) cout << s->nome << ": " << s->voto << endl;     // s-> equivale a (*s).
        else cout << n << ": non trovato" << endl;
    }
    return 0;
}
```

```output
Bob: 6
Eva: non trovato
```

>! Un puntatore **non inizializzato** (`int* p;`) contiene un indirizzo casuale: è ancora peggio di `nullptr`, perché non puoi nemmeno controllarlo. Inizializza sempre i puntatori, eventualmente a `nullptr`.

## Puntatori e const
`const` può riferirsi all'oggetto puntato, al puntatore, o a entrambi. Si legge **da destra a sinistra**:

| Dichiarazione | Si legge | Puoi cambiare `*p`? | Puoi cambiare `p`? |
|---|---|---|---|
| `const int* p` | puntatore a int costante | no | sì |
| `int* const p` | puntatore costante a int | sì | no |
| `const int* const p` | puntatore costante a int costante | no | no |

> Quando usare puntatori e quando riferimenti? Riferimento quando l'oggetto **c'è sempre** e non cambia; puntatore quando può **mancare** (`nullptr`) o deve poter **cambiare bersaglio**. E nel C++ moderno, per *possedere* memoria dinamica, si usano gli smart pointer (lezioni 6 e 7), non i puntatori nudi.

:::quiz
? Con `const int* p = &x;` quale istruzione è vietata?
+ `*p = 5;`
- `p = &y;`
- `cout << *p;`
> L'oggetto puntato è trattato come costante: puoi leggerlo e cambiare bersaglio, non modificarlo.
:::

:::sfida
Scrivi la funzione `void min_max(const vector<int>& v, int* minimo, int* massimo)` che scrive il minimo e il massimo **attraverso i puntatori**. Se un puntatore è `nullptr`, quel risultato non viene richiesto e va ignorato. Se il vector è vuoto, non scrive nulla.

Completa il `main` senza modificarlo.

```cpp starter
#include <iostream>
#include <vector>
using namespace std;

void min_max(const vector<int>& v, int* minimo, int* massimo) {
}

int main() {
    vector<int> v;
    int x;
    while (cin >> x) v.push_back(x);
    int lo = -1, hi = -1;
    min_max(v, &lo, &hi);
    cout << lo << " " << hi << endl;
    int solo_max = -1;
    min_max(v, nullptr, &solo_max);
    cout << solo_max << endl;
    return 0;
}
```

```test
5
-3
9
2
>>>
-3 9
9
```

```test
>>>
-1 -1
-1
```

hint: Se `v.empty()` esci subito con `return;`.
hint: Calcola lo e hi in variabili locali, poi `if (minimo) *minimo = lo; if (massimo) *massimo = hi;`

```cpp solution
#include <iostream>
#include <vector>
using namespace std;

void min_max(const vector<int>& v, int* minimo, int* massimo) {
    if (v.empty()) return;
    int lo = v[0], hi = v[0];
    for (int x : v) {
        if (x < lo) lo = x;
        if (x > hi) hi = x;
    }
    if (minimo) *minimo = lo;
    if (massimo) *massimo = hi;
}

int main() {
    vector<int> v;
    int x;
    while (cin >> x) v.push_back(x);
    int lo = -1, hi = -1;
    min_max(v, &lo, &hi);
    cout << lo << " " << hi << endl;
    int solo_max = -1;
    min_max(v, nullptr, &solo_max);
    cout << solo_max << endl;
    return 0;
}
```
:::

:::recap
- Un puntatore contiene un indirizzo: `T* p = &x;`, `*p` accede all'oggetto, `p->m` ai membri.
- `nullptr` indica l'assenza: controllalo prima di dereferenziare.
- Inizializza sempre i puntatori; `const` si legge da destra a sinistra.
- Riferimenti per oggetti sempre presenti, puntatori per oggetti opzionali o che cambiano.
:::
