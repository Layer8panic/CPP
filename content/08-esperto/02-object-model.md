---
title: L'object model: layout, padding e allineamento
goal: Sapere come gli oggetti sono disposti in memoria e ridurne la dimensione ordinando i membri.
minutes: 20
---

## Come è fatto un oggetto in memoria
Un oggetto C++ è una sequenza di byte. I membri stanno nell'**ordine di dichiarazione**, ma non sempre attaccati: ogni tipo ha un **allineamento** (`alignof`), cioè deve iniziare a un indirizzo multiplo di un certo numero (un `int` di solito a multipli di 4, un `double` di 8). Per rispettarlo il compilatore inserisce byte vuoti: il **padding**.

```cpp run
#include <cstddef>
#include <cstdint>
#include <iostream>
using namespace std;

struct Disordinata { char a; double b; char c; int d; };   // 1 + 7(pad) + 8 + 1 + 3(pad) + 4 = 24
struct Ordinata    { double b; int d; char a; char c; };   // 8 + 4 + 1 + 1 + 2(pad finale) = 16

int main() {
    cout << "alignof(double) = " << alignof(double) << endl;
    cout << "Disordinata: " << sizeof(Disordinata) << " byte" << endl;
    cout << "Ordinata:    " << sizeof(Ordinata) << " byte" << endl;
    cout << "offset di b in Disordinata: " << offsetof(Disordinata, b) << endl;
    cout << "offset di d in Disordinata: " << offsetof(Disordinata, d) << endl;
    struct alignas(64) RigaCache { int x; };                 // allineamento forzato
    cout << "RigaCache: " << sizeof(RigaCache) << " byte" << endl;
    return 0;
}
```

```output
alignof(double) = 8
Disordinata: 24 byte
Ordinata:    16 byte
offset di b in Disordinata: 8
offset di d in Disordinata: 20
RigaCache: 64 byte
```

Regole:

- ogni membro inizia a un offset multiplo del suo allineamento;
- la dimensione totale è un multiplo dell'allineamento massimo (così gli oggetti in un array restano allineati);
- **ordinare i membri dal più grande al più piccolo** minimizza il padding. Con milioni di oggetti, passare da 24 a 16 byte significa un terzo di memoria (e di traffico verso la cache) in meno.

:::quiz
? Quanto vale `sizeof(struct { char a; int b; })` su un sistema dove int ha allineamento 4?
- 5
+ 8
- 4
> 1 byte per a, 3 di padding, 4 per b.
:::

## Tipi trivial, standard layout e aggregati
Il linguaggio classifica i tipi in base a quanto il loro layout è "semplice":

| Categoria | Significato | Conseguenza |
|---|---|---|
| **trivially copyable** | si può copiare con `memcpy` | serializzazione, I/O binario, `std::bit_cast` |
| **standard layout** | layout compatibile con il C | `offsetof` valido, interoperabilità con il C |
| **aggregate** | nessun costruttore utente, membri pubblici | inizializzazione con `{}` e designata `{.x = 1, .y = 2}` (C++20) |
| **empty** | nessun membro dati | `sizeof` è almeno 1; con `[[no_unique_address]]` può occupare 0 byte come membro |

```cpp
struct Config { int porta = 80; bool debug = false; };
Config c{.porta = 8080, .debug = true};          // inizializzazione designata (C++20)
static_assert(std::is_trivially_copyable_v<Config>);
```

> `std::bit_cast<To>(from)` (C++20) reinterpreta i byte di un oggetto come un altro tipo della stessa dimensione, in modo **definito** (al contrario di `reinterpret_cast` tra tipi non correlati, che viola lo strict aliasing).

:::quiz
? Perché sizeof di una struct vuota vale almeno 1?
+ Perché oggetti distinti devono avere indirizzi distinti
- Perché il compilatore aggiunge un campo nascosto per il tipo
- Non è vero, vale 0
> Due oggetti diversi non possono trovarsi allo stesso indirizzo; [[no_unique_address]] permette l'eccezione per i membri.
:::

:::sfida
Il programma riceve una descrizione di struct: una riga per membro con tipo e nome, dove il tipo è uno tra `char`(1), `short`(2), `int`(4), `float`(4), `double`(8), `ptr`(8) — dimensione e allineamento coincidono. Calcola come farebbe il compilatore:

1. l'offset di ogni membro (nell'ordine dato) e la dimensione totale con padding finale;
2. la dimensione minima ottenibile **riordinando** i membri dal più grande al più piccolo (ordinamento stabile).

Stampa `nome @ offset` per ogni membro, poi `sizeof: S`, poi `ottimizzata: T`.

```cpp starter
#include <algorithm>
#include <iostream>
#include <map>
#include <string>
#include <vector>
using namespace std;

struct Membro { string tipo, nome; int dim; };

int dimensione(const vector<Membro>& m, bool stampa) {
    // calcola offset e padding
    return 0;
}

int main() {
    map<string, int> dim = {{"char", 1}, {"short", 2}, {"int", 4}, {"float", 4}, {"double", 8}, {"ptr", 8}};
    vector<Membro> m;
    string t, n;
    while (cin >> t >> n) m.push_back({t, n, dim[t]});
    int s = dimensione(m, true);            // prima stampa gli offset
    cout << "sizeof: " << s << endl;
    stable_sort(m.begin(), m.end(), [](const Membro& a, const Membro& b) { return a.dim > b.dim; });
    cout << "ottimizzata: " << dimensione(m, false) << endl;
    return 0;
}
```

```test
char a
double b
char c
int d
>>>
a @ 0
b @ 8
c @ 16
d @ 20
sizeof: 24
ottimizzata: 16
```

```test
short s
char c
>>>
s @ 0
c @ 2
sizeof: 4
ottimizzata: 4
```

hint: `int off = 0, al = 1; for (auto& x : m) { off = (off + x.dim - 1) / x.dim * x.dim; if (stampa) cout << x.nome << " @ " << off << endl; off += x.dim; al = max(al, x.dim); }`
hint: Padding finale: `return (off + al - 1) / al * al;`

```cpp solution
#include <algorithm>
#include <iostream>
#include <map>
#include <string>
#include <vector>
using namespace std;

struct Membro { string tipo, nome; int dim; };

int dimensione(const vector<Membro>& m, bool stampa) {
    int off = 0, al = 1;
    for (const auto& x : m) {
        off = (off + x.dim - 1) / x.dim * x.dim;
        if (stampa) cout << x.nome << " @ " << off << endl;
        off += x.dim;
        al = max(al, x.dim);
    }
    return (off + al - 1) / al * al;
}

int main() {
    map<string, int> dim = {{"char", 1}, {"short", 2}, {"int", 4}, {"float", 4}, {"double", 8}, {"ptr", 8}};
    vector<Membro> m;
    string t, n;
    while (cin >> t >> n) m.push_back({t, n, dim[t]});
    int s = dimensione(m, true);            // prima stampa gli offset
    cout << "sizeof: " << s << endl;
    stable_sort(m.begin(), m.end(), [](const Membro& a, const Membro& b) { return a.dim > b.dim; });
    cout << "ottimizzata: " << dimensione(m, false) << endl;
    return 0;
}
```
:::

:::recap
- I membri stanno in ordine di dichiarazione, allineati secondo `alignof`; il padding riempie i vuoti.
- La dimensione totale è un multiplo dell'allineamento massimo.
- Ordinare i membri dal più grande al più piccolo riduce la memoria.
- trivially copyable, standard layout e aggregate descrivono quanto un tipo è "semplice"; bit_cast reinterpreta in modo sicuro.
:::
