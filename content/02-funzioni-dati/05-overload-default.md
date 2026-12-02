---
title: Overloading e argomenti di default
goal: Usare lo stesso nome per funzioni diverse e rendere opzionali alcuni parametri.
minutes: 20
---

## Stesso nome, parametri diversi
In C++ puoi definire più funzioni con lo **stesso nome**, purché abbiano **parametri diversi** (per numero o per tipo). Si chiama **overloading** (sovraccarico). Il compilatore sceglie la versione giusta guardando gli argomenti:

```cpp run
#include <iostream>
#include <string>
using namespace std;

int doppio(int x) { return x * 2; }
double doppio(double x) { return x * 2; }
string doppio(const string& s) { return s + s; }

int main() {
    cout << doppio(21) << endl;
    cout << doppio(1.25) << endl;
    cout << doppio(string("ah")) << endl;
    return 0;
}
```

```output
42
2.5
ahah
```

- Il tipo di ritorno **da solo** non basta a distinguere due funzioni: `int f()` e `double f()` vanno in conflitto.
- Se la scelta è ambigua (per esempio `doppio('a')` potrebbe convertirsi in più modi) il compilatore lo segnala.

:::quiz
? Quale coppia di funzioni NON può coesistere?
- `void f(int)` e `void f(double)`
- `void f(int)` e `void f(int, int)`
+ `int f(int)` e `double f(int)`
> Differiscono solo per il tipo di ritorno: il compilatore non saprebbe quale chiamare con `f(3)`.
:::

## Argomenti di default
Un parametro può avere un **valore predefinito**: se nella chiamata manca, si usa quello.

```cpp run
#include <iostream>
#include <string>
using namespace std;

void riga(int lunghezza = 10, char simbolo = '-') {
    cout << string(lunghezza, simbolo) << endl;
}

int main() {
    riga();          // 10 volte '-'
    riga(5);         // 5 volte '-'
    riga(3, '*');    // 3 volte '*'
    return 0;
}
```

```output
----------
-----
***
```

Regole:

- i parametri con default vanno **in fondo** alla lista: `void f(int a = 1, int b)` non è valido;
- gli argomenti si possono omettere solo **da destra**: non puoi passare `simbolo` saltando `lunghezza`;
- se usi un prototipo, il default si scrive **solo nel prototipo**.

> `string(n, c)` crea una stringa di `n` caratteri tutti uguali a `c`: comodissimo per righe e cornici.

:::quiz
? Con `void riga(int lunghezza = 10, char simbolo = '-')`, che cosa stampa `riga(4);`?
+ `----`
- `4444`
  ! 4 va in `lunghezza`, non in `simbolo`.
- `----------`
> Viene fornito solo il primo argomento; il secondo prende il valore di default '-'.
:::

:::sfida
Scrivi due versioni di `massimo`:

- `int massimo(int a, int b)` — il maggiore tra due interi;
- `int massimo(int a, int b, int c)` — il maggiore tra tre interi, che **riusa** la prima.

Poi scrivi `void stampa(int valore, const string& etichetta = "Risultato")` che stampa `etichetta: valore`.

Il programma legge tre numeri e stampa:

```output
Risultato: 8
Massimo dei primi due: 7
```

(con input `7 2 8`)

```cpp starter
#include <iostream>
#include <string>
using namespace std;

// scrivi qui le due massimo() e stampa()

int main() {
    int a, b, c;
    cin >> a >> b >> c;
    // stampa(massimo(a, b, c));
    // stampa(massimo(a, b), "Massimo dei primi due");
    return 0;
}
```

```test
7
2
8
>>>
Risultato: 8
Massimo dei primi due: 7
```

```test
1
9
3
>>>
Risultato: 9
Massimo dei primi due: 9
```

hint: `int massimo(int a, int b, int c) { return massimo(massimo(a, b), c); }`
hint: `void stampa(int valore, const string& etichetta = "Risultato") { cout << etichetta << ": " << valore << endl; }`

```cpp solution
#include <iostream>
#include <string>
using namespace std;

int massimo(int a, int b) {
    return a > b ? a : b;
}

int massimo(int a, int b, int c) {
    return massimo(massimo(a, b), c);
}

void stampa(int valore, const string& etichetta = "Risultato") {
    cout << etichetta << ": " << valore << endl;
}

int main() {
    int a, b, c;
    cin >> a >> b >> c;
    stampa(massimo(a, b, c));
    stampa(massimo(a, b), "Massimo dei primi due");
    return 0;
}
```
:::

:::recap
- Overloading: più funzioni con lo stesso nome e parametri diversi.
- Il compilatore sceglie la versione in base agli argomenti; il solo tipo di ritorno non basta.
- I parametri di default stanno in fondo e si omettono da destra.
- `string(n, c)` crea una stringa di n caratteri uguali.
:::
