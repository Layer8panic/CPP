---
title: Concepts e requires (C++20)
goal: Dichiarare i requisiti dei template con i concepts e ottenere errori chiari.
minutes: 20
---

## Requisiti espliciti
Un template accetta implicitamente qualsiasi tipo che supporti le operazioni usate nel corpo. Se passi il tipo sbagliato l'errore arriva da qualche parte nelle profondità della libreria, lungo centinaia di righe. Un **concept** è un predicato sui tipi che dichiara **in anticipo** che cosa serve:

```cpp run
#include <concepts>
#include <iostream>
#include <string>
#include <vector>
using namespace std;

template <typename T>
concept Numero = integral<T> || floating_point<T>;

template <typename T>
concept Stampabile = requires(ostream& os, const T& x) {
    { os << x } -> same_as<ostream&>;           // l'espressione deve compilare e restituire ostream&
};

template <typename C>
concept Contenitore = requires(C c) {
    c.begin();
    c.end();
    c.size();
    typename C::value_type;                     // deve avere un tipo membro value_type
};

template <Numero T>                             // sintassi 1: concept al posto di typename
T doppio(T x) { return x * 2; }

auto media(const Contenitore auto& c)           // sintassi 2: template abbreviato
    requires Numero<typename remove_cvref_t<decltype(c)>::value_type>
{
    double s = 0;
    for (const auto& x : c) s += x;
    return c.size() ? s / c.size() : 0.0;
}

void mostra(const Stampabile auto& x) { cout << "[" << x << "]" << endl; }

int main() {
    cout << doppio(21) << " " << doppio(1.25) << endl;
    cout << media(vector<int>{1, 2, 3, 4}) << endl;
    mostra(string("ok"));
    mostra(3.5);
    // doppio(string("x"));   // errore chiaro: "constraints not satisfied ... Numero"
    return 0;
}
```

```output
42 2.5
2.5
[ok]
[3.5]
```

| Sintassi | Esempio |
|---|---|
| al posto di `typename` | `template <std::integral T>` |
| clausola `requires` | `template <typename T> requires Numero<T>` |
| abbreviata con `auto` | `void f(const Stampabile auto& x)` |

La libreria standard (`<concepts>`, `<iterator>`, `<ranges>`) offre molti concept pronti: `integral`, `floating_point`, `same_as`, `convertible_to`, `equality_comparable`, `totally_ordered`, `invocable`, `ranges::range`, `random_access_iterator`…

:::quiz
? Che cosa verifica `requires(T x) { x.size(); }`?
+ Che l'espressione x.size() sia valida per il tipo T
- Che size() restituisca un numero maggiore di zero
- Che T sia un vector
> Le requires-expression controllano la validità delle espressioni, non i loro valori.
:::

## Overload scelti dai concept
Quando più overload sono vincolati, il compilatore sceglie il **più vincolato** tra quelli soddisfatti. È l'alternativa leggibile a SFINAE:

```cpp run
#include <concepts>
#include <iostream>
using namespace std;

void info(auto) { cout << "generico" << endl; }
void info(integral auto) { cout << "intero" << endl; }
void info(signed_integral auto) { cout << "intero con segno" << endl; }   // più specifico

int main() {
    info(2.5);
    info(10u);
    info(-3);
    return 0;
}
```

```output
generico
intero
intero con segno
```

:::quiz
? `info(-3)` soddisfa sia `integral` sia `signed_integral`. Perché viene scelto il secondo?
+ Perché signed_integral include integral ed è quindi più vincolato
- Perché è dichiarato per ultimo
- È ambiguo e non compila
> La "sussunzione" dei concept stabilisce quale vincolo è più specifico.
:::

:::sfida
Definisci il concept `Forma` per i tipi che hanno i metodi `double area() const` e `std::string nome() const`. Poi scrivi:

- `template <Forma F> void stampa(const F& f)` che stampa `nome: area` con area a 2 decimali;
- `double area_totale(const Forma auto&... forme)` (template variadico abbreviato con fold) che somma le aree.

Le struct `Quadrato` e `Cerchio` sono date. Completa senza toccare `main`.

```cpp starter
#include <concepts>
#include <iomanip>
#include <iostream>
#include <string>
using namespace std;

struct Quadrato { double lato; double area() const { return lato * lato; } string nome() const { return "quadrato"; } };
struct Cerchio { double r; double area() const { return 3.14159265 * r * r; } string nome() const { return "cerchio"; } };

// scrivi il concept Forma, stampa e area_totale

int main() {
    cout << fixed << setprecision(2);
    stampa(Quadrato{3});
    stampa(Cerchio{1});
    cout << "totale: " << area_totale(Quadrato{1}, Cerchio{2}, Quadrato{2}) << endl;
    static_assert(Forma<Quadrato> && !Forma<int>);
    return 0;
}
```

```test
quadrato: 9.00
cerchio: 3.14
totale: 17.57
```

hint: `template <typename T> concept Forma = requires(const T& f) { { f.area() } -> convertible_to<double>; { f.nome() } -> convertible_to<string>; };`
hint: `double area_totale(const Forma auto&... forme) { return (0.0 + ... + forme.area()); }`

```cpp solution
#include <concepts>
#include <iomanip>
#include <iostream>
#include <string>
using namespace std;

struct Quadrato { double lato; double area() const { return lato * lato; } string nome() const { return "quadrato"; } };
struct Cerchio { double r; double area() const { return 3.14159265 * r * r; } string nome() const { return "cerchio"; } };

template <typename T>
concept Forma = requires(const T& f) {
    { f.area() } -> convertible_to<double>;
    { f.nome() } -> convertible_to<string>;
};

template <Forma F>
void stampa(const F& f) { cout << f.nome() << ": " << f.area() << endl; }

double area_totale(const Forma auto&... forme) { return (0.0 + ... + forme.area()); }

int main() {
    cout << fixed << setprecision(2);
    stampa(Quadrato{3});
    stampa(Cerchio{1});
    cout << "totale: " << area_totale(Quadrato{1}, Cerchio{2}, Quadrato{2}) << endl;
    static_assert(Forma<Quadrato> && !Forma<int>);
    return 0;
}
```
:::

:::recap
- Un concept è un predicato sui tipi che dichiara i requisiti di un template.
- `requires` verifica la validità di espressioni, tipi membro e tipi di ritorno.
- Tre sintassi: concept al posto di typename, clausola requires, `Concept auto`.
- Tra overload vincolati vince il più specifico: alternativa leggibile a SFINAE.
:::
