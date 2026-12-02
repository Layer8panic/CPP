---
title: optional, variant ed expected
goal: Rappresentare valori assenti, alternative ed errori attesi con i tipi del C++ moderno.
minutes: 20
---

## std::optional: forse c'è, forse no
Una funzione di ricerca può non trovare nulla. Invece di restituire valori speciali (-1, stringa vuota) o puntatori, il C++17 offre `std::optional<T>` (header `<optional>`): contiene un `T` **oppure niente** (`std::nullopt`).

```cpp run
#include <iostream>
#include <optional>
#include <string>
#include <vector>
using namespace std;

optional<int> indice_di(const vector<string>& v, const string& cercato) {
    for (int i = 0; i < (int)v.size(); i++) if (v[i] == cercato) return i;
    return nullopt;
}

int main() {
    vector<string> colori = {"rosso", "verde", "blu"};
    if (auto i = indice_di(colori, "verde")) cout << "trovato in " << *i << endl;
    auto j = indice_di(colori, "viola");
    cout << boolalpha << j.has_value() << endl;
    cout << j.value_or(-1) << endl;            // valore di riserva
    return 0;
}
```

```output
trovato in 1
false
-1
```

- `if (opt)` controlla se c'è un valore; `*opt` lo legge (undefined behavior se vuoto!).
- `opt.value()` lancia un'eccezione se è vuoto; `value_or(x)` restituisce x se è vuoto.

## std::variant: uno tra più tipi
`std::variant<A, B, C>` (header `<variant>`) contiene **esattamente uno** tra più tipi possibili, in modo sicuro: sa sempre quale. Con `std::visit` si esegue codice diverso per ogni alternativa.

```cpp run
#include <iostream>
#include <string>
#include <variant>
#include <vector>
using namespace std;

struct Cerchio { double r; };
struct Rettangolo { double b, h; };
using Forma = variant<Cerchio, Rettangolo>;

struct CalcolaArea {
    double operator()(const Cerchio& c) const { return 3.14159 * c.r * c.r; }
    double operator()(const Rettangolo& r) const { return r.b * r.h; }
};

int main() {
    vector<Forma> forme = {Cerchio{1}, Rettangolo{2, 3}};
    for (const Forma& f : forme) cout << visit(CalcolaArea{}, f) << endl;
    Forma x = Rettangolo{1, 1};
    cout << boolalpha << holds_alternative<Rettangolo>(x) << endl;
    return 0;
}
```

```output
3.14159
6
true
```

> `variant` è un'alternativa al polimorfismo con `virtual` quando l'insieme dei tipi è **chiuso** e noto: niente heap, niente puntatori, e il compilatore ti avvisa se in `visit` dimentichi un caso.

:::quiz
? Quale tipo è più adatto per il risultato di `trova_utente(id)`, che può non trovare nessuno?
+ `optional<Utente>`
- `variant<Utente, int>`
- `Utente*` creato con new
> optional esprime esattamente "c'è oppure no", senza allocazioni.
:::

## std::expected: risultato o errore (C++23)
Le eccezioni sono ottime per errori rari e gravi. Per errori **attesi** (input dell'utente non valido, file mancante) il C++23 offre `std::expected<T, E>` (header `<expected>`): contiene il risultato **oppure** un errore che spiega perché manca.

```cpp run
#include <expected>
#include <iostream>
#include <string>
using namespace std;

expected<int, string> parse_positivo(const string& s) {
    if (s.empty()) return unexpected("stringa vuota");
    int n = 0;
    for (char c : s) {
        if (c < '0' || c > '9') return unexpected("carattere non valido: " + string(1, c));
        n = n * 10 + (c - '0');
    }
    return n;
}

int main() {
    for (string s : {"123", "", "4x2"}) {
        auto r = parse_positivo(s);
        if (r) cout << "ok: " << *r << endl;
        else cout << "errore: " << r.error() << endl;
    }
    return 0;
}
```

```output
ok: 123
errore: stringa vuota
errore: carattere non valido: x
```

| Strumento | Quando usarlo |
|---|---|
| `optional<T>` | il valore può mancare e il motivo non interessa |
| `expected<T, E>` | l'operazione può fallire per motivi attesi da spiegare |
| eccezioni | errori rari, gravi o che devono risalire molti livelli |
| `variant<A, B…>` | un valore che può essere di uno tra più tipi noti |

:::quiz
? Che cosa restituisce `r.error()` su un expected che contiene un valore valido?
- Una stringa vuota
+ È un errore di programmazione (undefined behavior): va chiamato solo se r è falso
- Il valore stesso
> Controlla sempre lo stato con `if (r)` prima di leggere `*r` o `r.error()`.
:::

:::sfida
Scrivi una **calcolatrice** che legge righe `a OP b` (interi, OP tra `+ - * /`) e usa la funzione

`expected<long long, string> calcola(long long a, char op, long long b)`

che restituisce l'errore `divisione per zero` o `operatore sconosciuto` quando serve. Per ogni riga stampa il risultato oppure `errore: MESSAGGIO`. Alla fine stampa la **somma dei risultati validi** come `Somma: S`.

```cpp starter
#include <expected>
#include <iostream>
#include <string>
using namespace std;

expected<long long, string> calcola(long long a, char op, long long b) {
    return 0;
}

int main() {
    long long a, b;
    char op;
    long long somma = 0;
    while (cin >> a >> op >> b) {
        // usa calcola()
    }
    cout << "Somma: " << somma << endl;
    return 0;
}
```

```test
6 * 7
10 / 0
9 - 4
2 ^ 3
20 / 3
>>>
42
errore: divisione per zero
5
errore: operatore sconosciuto
6
Somma: 53
```

hint: `switch (op) { case '+': return a + b; ... case '/': if (b == 0) return unexpected("divisione per zero"); return a / b; } return unexpected("operatore sconosciuto");`
hint: Nel main: `auto r = calcola(a, op, b); if (r) { cout << *r << endl; somma += *r; } else cout << "errore: " << r.error() << endl;`

```cpp solution
#include <expected>
#include <iostream>
#include <string>
using namespace std;

expected<long long, string> calcola(long long a, char op, long long b) {
    switch (op) {
        case '+': return a + b;
        case '-': return a - b;
        case '*': return a * b;
        case '/':
            if (b == 0) return unexpected("divisione per zero");
            return a / b;
    }
    return unexpected("operatore sconosciuto");
}

int main() {
    long long a, b;
    char op;
    long long somma = 0;
    while (cin >> a >> op >> b) {
        auto r = calcola(a, op, b);
        if (r) { cout << *r << endl; somma += *r; }
        else cout << "errore: " << r.error() << endl;
    }
    cout << "Somma: " << somma << endl;
    return 0;
}
```
:::

:::recap
- `optional<T>`: un valore che può mancare; `value_or` fornisce un'alternativa.
- `variant<A, B>`: uno tra più tipi, gestito con `visit`; alternativa senza heap a virtual.
- `expected<T, E>` (C++23): risultato o errore spiegato, per i fallimenti attesi.
- Scegli tra optional, expected ed eccezioni in base a quanto l'errore è atteso e grave.
:::
