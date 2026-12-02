---
title: lvalue, rvalue e std::move
goal: Distinguere lvalue e rvalue, capire i riferimenti && e che cosa fa davvero std::move.
minutes: 20
---

## Copiare è costoso, spostare no
Restituire un `vector` di un milione di elementi da una funzione, o inserirlo in un altro contenitore: con la sola copia si duplicherebbe tutta la memoria. Ma se l'originale sta per essere buttato via, perché copiarlo? Basterebbe **rubargli** il blocco di memoria. Questa è la **semantica di spostamento** (move semantics, C++11).

Per capire quando è lecito rubare, il C++ classifica le espressioni:

| Categoria | Che cos'è | Esempi |
|---|---|---|
| **lvalue** | ha un nome e un indirizzo, esiste anche dopo l'espressione | `x`, `v[3]`, `*p` |
| **rvalue** | valore temporaneo, sta per sparire | `42`, `a + b`, `string("ciao")`, il risultato di una funzione che restituisce per valore |

Da un rvalue si può rubare senza che nessuno se ne accorga: nessun altro potrà più usarlo.

## I riferimenti a rvalue: T&&
Un parametro `T&&` si lega **solo agli rvalue**. Così si possono scrivere due versioni di una funzione: una che copia (per gli lvalue) e una che ruba (per gli rvalue).

```cpp run
#include <iostream>
#include <string>
#include <utility>
using namespace std;

void prendi(const string& s) { cout << "copio \"" << s << "\"" << endl; }
void prendi(string&& s) { cout << "rubo \"" << s << "\"" << endl; }

int main() {
    string a = "lvalue";
    prendi(a);                       // a ha un nome: copia
    prendi(string("temporaneo"));    // rvalue: spostamento
    prendi(a + "!");                 // risultato temporaneo: spostamento
    prendi(std::move(a));            // "trattami come un rvalue"
    return 0;
}
```

```output
copio "lvalue"
rubo "temporaneo"
rubo "lvalue!"
rubo "lvalue"
```

:::quiz
? Quale di queste espressioni è un rvalue?
- `v[0]`
- `nome`
+ `x + 1`
> Il risultato di x + 1 è un valore temporaneo senza nome.
:::

## Che cosa fa davvero std::move
`std::move` **non sposta niente**: è solo un cast che dice al compilatore "tratta questo lvalue come un rvalue, non mi serve più". Lo spostamento vero avviene nella funzione che riceve l'rvalue (per esempio il costruttore di spostamento di `string`, che ruba il buffer).

```cpp run
#include <iostream>
#include <string>
#include <utility>
#include <vector>
using namespace std;

int main() {
    string grande(1000, 'x');
    vector<string> v;
    v.push_back(grande);              // copia: grande resta intatta
    v.push_back(std::move(grande));   // spostamento: grande viene "svuotata"
    cout << v[0].size() << " " << v[1].size() << endl;
    cout << "grande ora ha size " << grande.size() << endl;   // stato valido ma non specificato (qui vuoto)
    grande = "riusabile";             // si può riassegnare
    cout << grande << endl;
    return 0;
}
```

```output
1000 1000
grande ora ha size 0
riusabile
```

>! Dopo `std::move(x)`, `x` è in uno stato **valido ma non specificato**: puoi solo distruggerlo o assegnargli un nuovo valore. Non fare affidamento sul suo contenuto.

>! Non usare `std::move` nel `return` di una variabile locale (`return std::move(v);`): impedisce la **RVO** (*Return Value Optimization*), con cui il compilatore costruisce il risultato direttamente nella destinazione, senza né copia né spostamento. Scrivi semplicemente `return v;`.

:::quiz
? Che cosa fa `std::move(x)` da solo, senza essere passato a nessuno?
+ Niente: è solo un cast a rvalue
- Svuota x
- Copia x in un temporaneo
> Lo spostamento avviene solo se l'rvalue viene usato da un costruttore o un assegnamento di spostamento.
:::

:::sfida
Scrivi la classe `Buffer` che tiene un `std::vector<int>` e conta in variabili **statiche** quante **copie** e quanti **spostamenti** sono avvenuti, definendo esplicitamente:

- costruttore `explicit Buffer(size_t n)` (n elementi a 0);
- costruttore di copia (incrementa `copie`) e di spostamento `noexcept` (incrementa `spostamenti`, ruba il vector con `std::move`);
- `size_t size() const`.

Completa senza modificare `main`. L'output mostra quando avviene una copia e quando uno spostamento.

```cpp starter
#include <iostream>
#include <utility>
#include <vector>
using namespace std;

// scrivi Buffer

Buffer crea(size_t n) {
    Buffer b(n);
    return b;                         // RVO: né copia né spostamento
}

int main() {
    Buffer a(10);
    Buffer b = a;                     // copia
    Buffer c = std::move(a);          // spostamento
    Buffer d = crea(5);               // RVO
    vector<Buffer> v;
    v.reserve(2);
    v.push_back(b);                   // copia
    v.push_back(std::move(c));        // spostamento
    cout << "a: " << a.size() << ", c: " << c.size() << ", d: " << d.size() << endl;
    cout << "copie: " << Buffer::copie << ", spostamenti: " << Buffer::spostamenti << endl;
    return 0;
}
```

```test
a: 0, c: 0, d: 5
copie: 2, spostamenti: 2
```

hint: `Buffer(const Buffer& o) : dati(o.dati) { copie++; }` e `Buffer(Buffer&& o) noexcept : dati(std::move(o.dati)) { spostamenti++; }`
hint: Contatori: `static inline int copie = 0, spostamenti = 0;` (pubblici, perché main li legge).

```cpp solution
#include <iostream>
#include <utility>
#include <vector>
using namespace std;

class Buffer {
public:
    explicit Buffer(size_t n) : dati(n, 0) {}
    Buffer(const Buffer& o) : dati(o.dati) { copie++; }
    Buffer(Buffer&& o) noexcept : dati(std::move(o.dati)) { spostamenti++; }
    size_t size() const { return dati.size(); }
    static inline int copie = 0, spostamenti = 0;
private:
    vector<int> dati;
};

Buffer crea(size_t n) {
    Buffer b(n);
    return b;
}

int main() {
    Buffer a(10);
    Buffer b = a;
    Buffer c = std::move(a);
    Buffer d = crea(5);
    vector<Buffer> v;
    v.reserve(2);
    v.push_back(b);
    v.push_back(std::move(c));
    cout << "a: " << a.size() << ", c: " << c.size() << ", d: " << d.size() << endl;
    cout << "copie: " << Buffer::copie << ", spostamenti: " << Buffer::spostamenti << endl;
    return 0;
}
```
:::

:::recap
- lvalue: ha un nome e persiste; rvalue: temporaneo, da cui si può rubare.
- `T&&` si lega agli rvalue e permette di implementare lo spostamento.
- `std::move` è solo un cast: lo spostamento lo fa chi riceve l'rvalue.
- Dopo il move l'oggetto è valido ma non specificato; nel return lascia lavorare la RVO.
:::
