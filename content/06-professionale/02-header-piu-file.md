---
title: Programmi su più file: header, namespace e ODR
goal: Dividere un progetto in header e file sorgente, usare namespace e rispettare la One Definition Rule.
minutes: 20
---

## Dichiarazioni negli header, definizioni nei .cpp
Un progetto vero ha decine o centinaia di file. La convenzione:

- l'**header** (`.h` o `.hpp`) contiene le **dichiarazioni**: che cosa esiste (classi, prototipi di funzioni);
- il **sorgente** (`.cpp`) contiene le **definizioni**: come funziona;
- chi vuole usare qualcosa fa `#include` dell'header.

```cpp
// geometria.hpp
#pragma once                         // include guard: incluso una sola volta per unità
#include <string>

namespace geo {
struct Punto { double x = 0, y = 0; };
double distanza(const Punto& a, const Punto& b);       // solo dichiarazione
std::string descrivi(const Punto& p);
}
```

```cpp
// geometria.cpp
#include "geometria.hpp"
#include <cmath>
#include <format>

namespace geo {
double distanza(const Punto& a, const Punto& b) { return std::hypot(a.x - b.x, a.y - b.y); }
std::string descrivi(const Punto& p) { return std::format("({}, {})", p.x, p.y); }
}
```

```cpp
// main.cpp
#include "geometria.hpp"
#include <iostream>
int main() { std::cout << geo::distanza({0, 0}, {3, 4}) << '\n'; }
```

Compilazione: `g++ -std=c++23 main.cpp geometria.cpp -o app` (oppure separatamente con `-c` e poi il link). Se modifichi solo `geometria.cpp`, basta ricompilare quel file: nei progetti grandi è un enorme risparmio di tempo.

> Gli header si includono con le virgolette `"..."` se sono del tuo progetto, con `<...>` se sono di sistema o di librerie.

:::quiz
? Che cosa va in un header?
+ Dichiarazioni di classi e funzioni (e i template, completi)
- Il main
- Tutte le definizioni delle funzioni normali
  ! Definire una funzione non inline in un header incluso da più .cpp causa "multiple definition".
> I template sono un'eccezione: il compilatore deve vederne il corpo, quindi stanno interamente nell'header.
:::

## La One Definition Rule (ODR)
Ogni funzione e variabile non-inline deve avere **esattamente una definizione** in tutto il programma. Gli header vengono incollati in ogni `.cpp` che li include, quindi:

- una **definizione** di funzione in un header incluso da due file → `multiple definition` al link;
- la soluzione, per funzioni piccole da tenere nell'header, è `inline` (o `constexpr`, implicitamente inline);
- le funzioni definite **dentro** la classe sono implicitamente inline.

L'**include guard** (`#pragma once` o il classico `#ifndef X_H / #define X_H / #endif`) evita invece che lo **stesso** header venga incollato due volte nello **stesso** file.

## Namespace
Un **namespace** raggruppa nomi ed evita collisioni: la tua `geo::distanza` non va in conflitto con una `distanza` di un'altra libreria. La libreria standard sta in `std`.

```cpp run
#include <iostream>
using namespace std;

namespace fisica {
    constexpr double g = 9.81;
    double caduta(double t) { return 0.5 * g * t * t; }
    namespace unita {                  // namespace annidato
        double km(double m) { return m / 1000; }
    }
}

namespace {                           // namespace anonimo: visibile solo in questo file
    int contatore_interno = 0;
}

int main() {
    cout << fisica::caduta(2) << endl;
    cout << fisica::unita::km(1500) << endl;
    namespace fu = fisica::unita;      // alias
    cout << fu::km(250) << endl;
    using fisica::g;                   // importa un solo nome
    cout << g << " " << ++contatore_interno << endl;
    return 0;
}
```

```output
19.62
1.5
0.25
9.81 1
```

>! Non scrivere mai `using namespace std;` (o altri) in un **header**: verrebbe imposto a tutti i file che lo includono, causando collisioni di nomi difficili da trovare. Nei `.cpp` e negli esempi brevi è accettabile; nel codice professionale si preferisce scrivere `std::`.

:::quiz
? A che cosa serve un namespace anonimo `namespace { ... }`?
- A rendere i nomi globali
+ A rendere i nomi visibili solo nel file corrente (linkage interno)
- A rendere le funzioni più veloci
> È l'equivalente moderno di `static` per funzioni e variabili a livello di file.
:::

:::sfida
Simuliamo un progetto su più file in un unico file usando i namespace. Crea:

- `namespace banca` con la classe `Conto` (titolare, saldo; metodi `deposita`, `preleva` che restituisce bool, `saldo()`);
- `namespace banca::report` con la funzione `std::string riga(const Conto&)` che restituisce `TITOLARE: SALDO`;
- una funzione `inline` `banca::interessi(double saldo, double tasso)` che restituisce saldo × tasso / 100.

Non usare `using namespace std;` né `using namespace banca;`: scrivi i nomi qualificati. Il `main` dato li usa.

```cpp starter
#include <iostream>
#include <string>

// scrivi i namespace banca e banca::report

int main() {
    std::string nome;
    double importo;
    std::cin >> nome >> importo;
    banca::Conto c(nome);
    c.deposita(importo);
    std::cout << std::boolalpha << c.preleva(importo * 2) << std::endl;
    std::cout << banca::report::riga(c) << std::endl;
    std::cout << banca::interessi(c.saldo(), 2) << std::endl;
    return 0;
}
```

```test
Ada 500
>>>
false
Ada: 500
10
```

hint: `namespace banca { class Conto { public: explicit Conto(std::string t) : titolare(std::move(t)) {} ... }; }`
hint: `namespace banca::report { std::string riga(const Conto& c) { return c.getTitolare() + ": " + std::to_string((int)c.saldo()); } }` — oppure usa un `std::ostringstream` per non perdere i decimali.

```cpp solution
#include <iostream>
#include <sstream>
#include <string>
#include <utility>

namespace banca {
class Conto {
public:
    explicit Conto(std::string t) : titolare(std::move(t)) {}
    void deposita(double x) { if (x > 0) s += x; }
    bool preleva(double x) {
        if (x <= 0 || x > s) return false;
        s -= x;
        return true;
    }
    double saldo() const { return s; }
    const std::string& getTitolare() const { return titolare; }
private:
    std::string titolare;
    double s = 0;
};

inline double interessi(double saldo, double tasso) { return saldo * tasso / 100; }
}

namespace banca::report {
std::string riga(const Conto& c) {
    std::ostringstream os;
    os << c.getTitolare() << ": " << c.saldo();
    return os.str();
}
}

int main() {
    std::string nome;
    double importo;
    std::cin >> nome >> importo;
    banca::Conto c(nome);
    c.deposita(importo);
    std::cout << std::boolalpha << c.preleva(importo * 2) << std::endl;
    std::cout << banca::report::riga(c) << std::endl;
    std::cout << banca::interessi(c.saldo(), 2) << std::endl;
    return 0;
}
```
:::

:::recap
- Header = dichiarazioni (e template), .cpp = definizioni; si includono gli header.
- `#pragma once` evita inclusioni doppie nello stesso file; la ODR vieta definizioni doppie nel programma.
- `inline` permette di definire funzioni piccole negli header.
- I namespace evitano collisioni; mai `using namespace` negli header.
:::
