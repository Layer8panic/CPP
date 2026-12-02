---
title: Ridefinire gli operatori
goal: Far funzionare +, ==, <, << e <=> con i tuoi tipi.
minutes: 20
---

## Operatori come funzioni
Per i tipi che crei, il C++ ti permette di definire il significato degli operatori. `a + b` diventa una chiamata alla funzione `operator+(a, b)`. Usalo quando il significato è **ovvio** (vettori matematici, frazioni, date, denaro), mai per "effetti speciali" sorprendenti.

```cpp run
#include <iostream>
using namespace std;

struct Vec2 {
    double x = 0, y = 0;
    Vec2& operator+=(const Vec2& o) { x += o.x; y += o.y; return *this; }
    bool operator==(const Vec2&) const = default;   // C++20: confronto campo per campo
};

Vec2 operator+(Vec2 a, const Vec2& b) { a += b; return a; }       // riusa +=
Vec2 operator*(const Vec2& v, double k) { return {v.x * k, v.y * k}; }

ostream& operator<<(ostream& os, const Vec2& v) {                  // per poter scrivere cout << v
    return os << "(" << v.x << ", " << v.y << ")";
}

int main() {
    Vec2 a{1, 2}, b{3, 4};
    Vec2 c = a + b * 2;
    cout << c << endl;
    a += b;
    cout << a << " " << boolalpha << (a == Vec2{4, 6}) << endl;
    return 0;
}
```

```output
(7, 10)
(4, 6) true
```

- `operator+=` è un **metodo** (modifica l'oggetto e restituisce `*this`); `operator+` è una **funzione libera** che lo riusa.
- `operator<<` riceve lo stream per riferimento e lo **restituisce**, così si possono concatenare più `<<`.
- La precedenza degli operatori resta quella normale: `a + b * 2` fa prima la moltiplicazione.

:::quiz
? Perché `operator<<` deve restituire `ostream&`?
- Perché altrimenti non compila mai
+ Per poter concatenare `cout << a << b << endl;`
- Per stampare più velocemente
> `cout << a` restituisce di nuovo cout, su cui si applica `<< b`, e così via.
:::

## Confronti con l'operatore astronave <=>
Per ordinare oggetti (ad esempio con `sort`) serve `<`. In C++20 basta un solo operatore, `<=>` (*three-way comparison*, detto "astronave"): il compilatore ne ricava automaticamente `<`, `<=`, `>`, `>=`. Con `= default` confronta i campi **nell'ordine di dichiarazione**:

```cpp run
#include <iostream>
#include <vector>
#include <algorithm>
#include <compare>
#include <string>
using namespace std;

struct Data {
    int anno, mese, giorno;          // l'ordine dei campi decide il confronto
    auto operator<=>(const Data&) const = default;
};

int main() {
    vector<Data> d = {{2024, 5, 1}, {2023, 12, 25}, {2024, 1, 15}};
    sort(d.begin(), d.end());
    for (const Data& x : d) cout << x.giorno << "/" << x.mese << "/" << x.anno << endl;
    cout << boolalpha << (Data{2024, 1, 1} < Data{2024, 1, 2}) << endl;
    return 0;
}
```

```output
25/12/2023
15/1/2024
1/5/2024
true
```

>! Il confronto di default segue l'ordine dei campi: se avessi dichiarato `giorno, mese, anno`, il 1° maggio 2024 verrebbe prima del 25 dicembre 2023. Scegli l'ordine dei membri con attenzione, oppure scrivi `<=>` a mano.

:::quiz
? Che cosa genera `auto operator<=>(const T&) const = default;`?
- Solo l'operatore ==
+ I confronti <, <=, >, >= basati sui campi in ordine di dichiarazione
- Un ordinamento casuale
> Da `<=>` il compilatore deriva tutti gli operatori relazionali. (Anche `==` viene generato se `<=>` è defaulted.)
:::

:::sfida
Scrivi la struct `Frazione` (numeratore e denominatore interi, denominatore sempre positivo e frazione **ridotta ai minimi termini**, usa `std::gcd` da `<numeric>`). Definisci:

- un costruttore `Frazione(int n, int d)` che riduce;
- `operator+` e `operator*` tra frazioni;
- `operator==`;
- `operator<<` che stampa `n/d` (oppure solo `n` se il denominatore è 1).

Il programma legge due frazioni come `a b c d` e stampa somma, prodotto e se sono uguali.

```cpp starter
#include <iostream>
#include <numeric>
using namespace std;

// scrivi qui Frazione e i suoi operatori

int main() {
    int a, b, c, d;
    cin >> a >> b >> c >> d;
    Frazione x(a, b), y(c, d);
    cout << x << " + " << y << " = " << x + y << endl;
    cout << x << " * " << y << " = " << x * y << endl;
    cout << boolalpha << (x == y) << endl;
    return 0;
}
```

```test
1 2 1 3
>>>
1/2 + 1/3 = 5/6
1/2 * 1/3 = 1/6
false
```

```test
2 4 3 6
>>>
1/2 + 1/2 = 1
1/2 * 1/2 = 1/4
true
```

```test
3 -9 1 3
>>>
-1/3 + 1/3 = 0
-1/3 * 1/3 = -1/9
false
```

hint: Nel costruttore: `if (d < 0) { n = -n; d = -d; } int g = gcd(n, d); if (g) { n /= g; d /= g; }`
hint: Somma: `Frazione(a.n * b.d + b.n * a.d, a.d * b.d)`. Con la frazione già ridotta, `operator==` può essere `= default`.

```cpp solution
#include <iostream>
#include <numeric>
using namespace std;

struct Frazione {
    int n, d;
    Frazione(int num, int den) : n(num), d(den) {
        if (d < 0) { n = -n; d = -d; }
        int g = gcd(n, d);
        if (g) { n /= g; d /= g; }
    }
    bool operator==(const Frazione&) const = default;
};

Frazione operator+(const Frazione& a, const Frazione& b) {
    return Frazione(a.n * b.d + b.n * a.d, a.d * b.d);
}

Frazione operator*(const Frazione& a, const Frazione& b) {
    return Frazione(a.n * b.n, a.d * b.d);
}

ostream& operator<<(ostream& os, const Frazione& f) {
    if (f.d == 1) return os << f.n;
    return os << f.n << "/" << f.d;
}

int main() {
    int a, b, c, d;
    cin >> a >> b >> c >> d;
    Frazione x(a, b), y(c, d);
    cout << x << " + " << y << " = " << x + y << endl;
    cout << x << " * " << y << " = " << x * y << endl;
    cout << boolalpha << (x == y) << endl;
    return 0;
}
```
:::

:::recap
- `a + b` è una chiamata a `operator+`: puoi definirlo per i tuoi tipi.
- Implementa `+=` come metodo e `+` come funzione libera che lo riusa.
- `operator<<` riceve e restituisce `ostream&`.
- In C++20 `<=>` e `==` defaulted generano tutti i confronti, seguendo l'ordine dei campi.
:::
