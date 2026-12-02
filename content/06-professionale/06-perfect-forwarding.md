---
title: Riferimenti universali e perfect forwarding
goal: Scrivere funzioni template che inoltrano gli argomenti conservandone la categoria con std::forward.
minutes: 20
---

## Il problema dell'inoltro
`make_unique<T>(args...)` ed `emplace_back(args...)` ricevono argomenti e li **inoltrano** al costruttore di T. Devono passarli "così come sono": un lvalue deve arrivare come lvalue (e venire copiato), un rvalue come rvalue (e venire spostato). Come si scrive una funzione del genere?

## Riferimenti universali (forwarding references)
In un template, `T&&` con T **dedotto** non è un normale riferimento a rvalue: è un **riferimento universale**, che si lega a tutto. Le regole di deduzione ("reference collapsing") fanno sì che:

- se passi un lvalue di tipo X, T diventa `X&` e il parametro è `X&`;
- se passi un rvalue, T diventa `X` e il parametro è `X&&`.

Dentro la funzione, però, il parametro ha un nome: è sempre un **lvalue**. Per ripristinare la categoria originale si usa `std::forward<T>(arg)`.

```cpp run
#include <iostream>
#include <string>
#include <utility>
using namespace std;

void ricevi(const string& s) { cout << "lvalue: " << s << endl; }
void ricevi(string&& s) { cout << "rvalue: " << s << endl; }

template <typename T>
void senza_forward(T&& x) { ricevi(x); }                     // x ha un nome: sempre lvalue

template <typename T>
void con_forward(T&& x) { ricevi(std::forward<T>(x)); }       // conserva la categoria

int main() {
    string s = "ciao";
    senza_forward(s);
    senza_forward(string("tmp"));
    con_forward(s);
    con_forward(string("tmp"));
    return 0;
}
```

```output
lvalue: ciao
lvalue: tmp
lvalue: ciao
rvalue: tmp
```

:::quiz
? In `template <typename T> void f(T&& x)`, che cos'è `x`?
- Un riferimento che accetta solo rvalue
+ Un riferimento universale: si lega a lvalue e rvalue
- Una copia
> Con T dedotto, T&& è un forwarding reference. In `void g(std::string&& s)` invece è un vero riferimento a rvalue.
:::

## Template variadici e inoltro
Unendo il perfect forwarding ai **template variadici** (un numero qualsiasi di parametri, `typename... Args`) si scrivono funzioni "fabbrica" generiche, come `make_unique`:

```cpp run
#include <iostream>
#include <memory>
#include <string>
#include <utility>
using namespace std;

struct Utente {
    string nome;
    int eta;
    Utente(string n, int e) : nome(std::move(n)), eta(e) { cout << "costruisco " << nome << endl; }
};

template <typename T, typename... Args>
unique_ptr<T> crea(Args&&... args) {
    return unique_ptr<T>(new T(std::forward<Args>(args)...));   // inoltra tutti gli argomenti
}

int main() {
    string nome = "Ada";
    auto a = crea<Utente>(nome, 36);           // nome copiato
    auto b = crea<Utente>(string("Bob"), 17);  // stringa spostata
    cout << a->nome << " " << b->eta << " " << nome << endl;
    return 0;
}
```

```output
costruisco Ada
costruisco Bob
Ada 17 Ada
```

`Args&&... args` è un **pacchetto** di riferimenti universali; `std::forward<Args>(args)...` espande il pacchetto inoltrando ciascun argomento con la sua categoria. Studierai i template variadici a fondo nel Corso 7.

> Regola pratica: `std::move` si usa sui riferimenti a rvalue (`X&&` con tipo fisso), `std::forward` sui riferimenti universali (`T&&` con T dedotto). E come per move: inoltra un argomento **una sola volta**, perché dopo potrebbe essere stato spostato.

:::quiz
? Quale strumento si usa per inoltrare un riferimento universale?
- std::move
+ std::forward<T>
- static_cast<T&>
> forward sposta solo se l'argomento originale era un rvalue.
:::

:::sfida
Scrivi il template `Registro<T>` che tiene un `vector<T>` e offre:

- un costruttore che riserva spazio per 8 elementi (`v.reserve(8)`), così i riferimenti restituiti restano validi per i primi 8 inserimenti;
- `template <typename... Args> T& aggiungi(Args&&... args)` che costruisce l'elemento **sul posto** con `emplace_back(std::forward<Args>(args)...)` e restituisce un riferimento a esso;
- `size_t size() const`.

La struct `Traccia` stampa quando viene copiata o spostata. Con l'inoltro perfetto, costruendo l'elemento dai suoi argomenti **non** avviene nessuna copia né spostamento della `Traccia`; solo l'ultima chiamata, che riceve una `Traccia` già esistente (un lvalue), deve produrre una copia.

```cpp starter
#include <iostream>
#include <string>
#include <utility>
#include <vector>
using namespace std;

struct Traccia {
    string nome;
    int valore;
    Traccia(string n, int v) : nome(std::move(n)), valore(v) {}
    Traccia(const Traccia& o) : nome(o.nome), valore(o.valore) { cout << "COPIA " << nome << endl; }
    Traccia(Traccia&& o) noexcept : nome(std::move(o.nome)), valore(o.valore) { cout << "SPOSTA " << nome << endl; }
};

// scrivi Registro<T>

int main() {
    Registro<Traccia> r;
    string s = "alfa";
    r.aggiungi(s, 1);                       // s copiata nella stringa, Traccia costruita sul posto
    r.aggiungi(string("beta"), 2);
    Traccia& t = r.aggiungi("gamma", 3);
    t.valore *= 10;
    cout << r.size() << " " << t.nome << " " << t.valore << " " << s << endl;
    Traccia extra("delta", 4);
    r.aggiungi(extra);                      // lvalue: copia
    r.aggiungi(Traccia("epsilon", 5));      // rvalue: spostamento
    return 0;
}
```

```test
3 gamma 30 alfa
COPIA delta
SPOSTA epsilon
```

hint: `template <typename... Args> T& aggiungi(Args&&... args) { return v.emplace_back(std::forward<Args>(args)...); }` — da C++17 `emplace_back` restituisce un riferimento al nuovo elemento.
hint: Se usassi `push_back(T(args...))` vedresti uno "SPOSTA" a ogni inserimento: è proprio quello che l'inoltro perfetto evita.

```cpp solution
#include <iostream>
#include <string>
#include <utility>
#include <vector>
using namespace std;

struct Traccia {
    string nome;
    int valore;
    Traccia(string n, int v) : nome(std::move(n)), valore(v) {}
    Traccia(const Traccia& o) : nome(o.nome), valore(o.valore) { cout << "COPIA " << nome << endl; }
    Traccia(Traccia&& o) noexcept : nome(std::move(o.nome)), valore(o.valore) { cout << "SPOSTA " << nome << endl; }
};

template <typename T>
class Registro {
public:
    Registro() { v.reserve(8); }
    template <typename... Args>
    T& aggiungi(Args&&... args) {
        return v.emplace_back(std::forward<Args>(args)...);
    }
    size_t size() const { return v.size(); }
private:
    vector<T> v;
};

int main() {
    Registro<Traccia> r;
    string s = "alfa";
    r.aggiungi(s, 1);
    r.aggiungi(string("beta"), 2);
    Traccia& t = r.aggiungi("gamma", 3);
    t.valore *= 10;
    cout << r.size() << " " << t.nome << " " << t.valore << " " << s << endl;
    Traccia extra("delta", 4);
    r.aggiungi(extra);
    r.aggiungi(Traccia("epsilon", 5));
    return 0;
}
```
:::

:::recap
- In un template, `T&&` con T dedotto è un riferimento universale.
- Dentro la funzione il parametro è un lvalue: `std::forward<T>` ripristina la categoria.
- Template variadici + forward = funzioni fabbrica generiche come make_unique ed emplace_back.
- move per i riferimenti a rvalue, forward per quelli universali; inoltra una sola volta.
:::
