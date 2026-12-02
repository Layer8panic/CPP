---
title: CRTP e polimorfismo statico
goal: Ottenere il riuso del polimorfismo senza costi a runtime con il Curiously Recurring Template Pattern.
minutes: 20
---

## Polimorfismo a compilazione
Le funzioni `virtual` scelgono il metodo a **runtime**, tramite la vtable: un piccolo costo per chiamata e, soprattutto, niente inlining. Quando il tipo concreto è noto a compilazione si può usare il **CRTP**: la classe base è un template che riceve come argomento **la classe derivata stessa**.

```cpp run
#include <iostream>
#include <string>
using namespace std;

template <typename Derivata>
class Forma {
public:
    double area() const { return self().area_impl(); }          // nessun virtual
    string descrivi() const { return self().nome() + " di area " + to_string(area()); }
private:
    const Derivata& self() const { return static_cast<const Derivata&>(*this); }
};

class Quadrato : public Forma<Quadrato> {                          // "curiosamente ricorrente"
public:
    explicit Quadrato(double l) : l(l) {}
    double area_impl() const { return l * l; }
    string nome() const { return "quadrato"; }
private:
    double l;
};

class Rettangolo : public Forma<Rettangolo> {
public:
    Rettangolo(double b, double h) : b(b), h(h) {}
    double area_impl() const { return b * h; }
    string nome() const { return "rettangolo"; }
private:
    double b, h;
};

template <typename F>
void stampa(const Forma<F>& f) { cout << f.descrivi() << endl; }

int main() {
    stampa(Quadrato(3));
    stampa(Rettangolo(2, 5));
    return 0;
}
```

```output
quadrato di area 9.000000
rettangolo di area 10.000000
```

- `Forma<Quadrato>` conosce a compilazione il tipo derivato e può chiamarne i metodi con un `static_cast`, senza vtable.
- Il prezzo: `Forma<Quadrato>` e `Forma<Rettangolo>` sono tipi **diversi**: non puoi metterli nello stesso `vector`. Il polimorfismo statico funziona con i template, quello dinamico con i contenitori eterogenei.

:::quiz
? Qual è il limite principale del CRTP rispetto alle funzioni virtual?
+ Le basi istanziate con derivate diverse sono tipi diversi: niente contenitori eterogenei
- È più lento
- Non permette di chiamare metodi della derivata
> Il CRTP sceglie a compilazione; per scegliere a runtime servono virtual o la type erasure.
:::

## Mixin: aggiungere funzionalità
Un uso molto comune del CRTP sono i **mixin**: classi base che "regalano" funzionalità a chi ne eredita, basandosi su pochi metodi forniti dalla derivata. Esempio: da `operator<` ricavare tutti gli altri confronti, o un contatore di istanze per ogni classe.

```cpp run
#include <iostream>
using namespace std;

template <typename D>
struct Confrontabile {                                  // dato <, regala >, <=, >=, ==, !=
    friend bool operator>(const D& a, const D& b) { return b < a; }
    friend bool operator<=(const D& a, const D& b) { return !(b < a); }
    friend bool operator>=(const D& a, const D& b) { return !(a < b); }
    friend bool operator==(const D& a, const D& b) { return !(a < b) && !(b < a); }
};

template <typename D>
struct ContaIstanze {                                    // un contatore separato per ogni classe D
    ContaIstanze() { ++n; }
    ContaIstanze(const ContaIstanze&) { ++n; }
    ~ContaIstanze() { --n; }
    static inline int n = 0;
};

struct Versione : Confrontabile<Versione>, ContaIstanze<Versione> {
    int maggiore, minore;
    Versione(int a, int b) : maggiore(a), minore(b) {}
    friend bool operator<(const Versione& x, const Versione& y) {
        return x.maggiore != y.maggiore ? x.maggiore < y.maggiore : x.minore < y.minore;
    }
};

int main() {
    Versione a{1, 4}, b{2, 0}, c{1, 4};
    cout << boolalpha << (a < b) << " " << (a >= b) << " " << (a == c) << endl;
    cout << "istanze: " << ContaIstanze<Versione>::n << endl;
    return 0;
}
```

```output
true false true
istanze: 3
```

> In C++23 la **deducing this** (`this auto& self`) rende molti usi del CRTP più semplici: un metodo della base può ricevere direttamente l'oggetto derivato come parametro.

:::quiz
? Perché `ContaIstanze<Versione>` e `ContaIstanze<Punto>` avrebbero contatori separati?
+ Perché sono classi diverse, ciascuna con il proprio membro statico
- Perché static inline crea una copia per oggetto
- Non è vero, condividono lo stesso contatore
> Ogni istanziazione di un template è una classe distinta.
:::

:::sfida
Scrivi il mixin CRTP `Stampabile<D>` che fornisce `operator<<` per qualsiasi classe derivata che implementi `void scrivi(ostream&) const`, e il mixin `Clonabile<D>` che fornisce `D clona() const` (una copia della derivata). Applicali a `Punto` e `Colore`.

```cpp starter
#include <iostream>
#include <string>
using namespace std;

// scrivi Stampabile<D> e Clonabile<D>

struct Punto : Stampabile<Punto>, Clonabile<Punto> {
    int x, y;
    Punto(int x, int y) : x(x), y(y) {}
    void scrivi(ostream& os) const { os << "(" << x << ", " << y << ")"; }
};

struct Colore : Stampabile<Colore>, Clonabile<Colore> {
    string nome;
    explicit Colore(string n) : nome(n) {}
    void scrivi(ostream& os) const { os << "colore " << nome; }
};

int main() {
    Punto p(1, 2);
    Punto q = p.clona();
    q.x = 10;
    Colore c("blu");
    cout << p << " " << q << endl;
    cout << c << " / " << c.clona() << endl;
    return 0;
}
```

```test
(1, 2) (10, 2)
colore blu / colore blu
```

hint: `template <typename D> struct Stampabile { friend ostream& operator<<(ostream& os, const D& d) { d.scrivi(os); return os; } };`
hint: `template <typename D> struct Clonabile { D clona() const { return static_cast<const D&>(*this); } };`

```cpp solution
#include <iostream>
#include <string>
using namespace std;

template <typename D>
struct Stampabile {
    friend ostream& operator<<(ostream& os, const D& d) { d.scrivi(os); return os; }
};

template <typename D>
struct Clonabile {
    D clona() const { return static_cast<const D&>(*this); }
};

struct Punto : Stampabile<Punto>, Clonabile<Punto> {
    int x, y;
    Punto(int x, int y) : x(x), y(y) {}
    void scrivi(ostream& os) const { os << "(" << x << ", " << y << ")"; }
};

struct Colore : Stampabile<Colore>, Clonabile<Colore> {
    string nome;
    explicit Colore(string n) : nome(n) {}
    void scrivi(ostream& os) const { os << "colore " << nome; }
};

int main() {
    Punto p(1, 2);
    Punto q = p.clona();
    q.x = 10;
    Colore c("blu");
    cout << p << " " << q << endl;
    cout << c << " / " << c.clona() << endl;
    return 0;
}
```
:::

:::recap
- Nel CRTP la base è un template che riceve la classe derivata: `class D : Base<D>`.
- La base chiama i metodi della derivata con `static_cast`, senza vtable: polimorfismo statico.
- Non permette contenitori eterogenei: per quelli servono virtual o type erasure.
- I mixin CRTP aggiungono funzionalità (confronti, stampa, contatori) a qualsiasi classe.
:::
