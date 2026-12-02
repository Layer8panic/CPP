---
title: Per valore o per riferimento?
goal: Capire la differenza tra copia e riferimento e scegliere il passaggio giusto.
minutes: 20
---

## Il passaggio per valore: una copia
Normalmente un parametro riceve una **copia** dell'argomento. Se la funzione la modifica, l'originale non cambia:

```cpp run
#include <iostream>
using namespace std;

void raddoppia(int x) {
    x = x * 2;
    cout << "dentro: " << x << endl;
}

int main() {
    int n = 5;
    raddoppia(n);
    cout << "fuori: " << n << endl;
    return 0;
}
```

```output
dentro: 10
fuori: 5
```

È come fotocopiare un documento e scrivere sulla fotocopia: l'originale resta intatto. Questo è un bene, perché una funzione non può rovinare per sbaglio le tue variabili.

## Il passaggio per riferimento: &
A volte vogliamo proprio che la funzione **modifichi** la variabile del chiamante. Basta aggiungere `&` dopo il tipo del parametro: il parametro diventa un **riferimento**, cioè un altro nome per la stessa variabile.

```cpp run
#include <iostream>
using namespace std;

void raddoppia(int& x) {   // & = riferimento
    x = x * 2;
}

void scambia(int& a, int& b) {
    int t = a;
    a = b;
    b = t;
}

int main() {
    int n = 5;
    raddoppia(n);
    cout << n << endl;
    int p = 1, q = 2;
    scambia(p, q);
    cout << p << " " << q << endl;
    return 0;
}
```

```output
10
2 1
```

- Con un riferimento non c'è nessuna copia: `x` **è** `n`.
- Si possono passare per riferimento solo **variabili**: `raddoppia(5)` non compila, perché 5 non è un posto dove scrivere.
- I riferimenti permettono anche di "restituire" più risultati, come fa `scambia`.

:::quiz
? Dopo `int a = 3; f(a);` con `void f(int& v) { v++; }`, quanto vale `a`?
- 3
  ! Il parametro è un riferimento: la modifica arriva all'originale.
+ 4
- Non compila
> `v` è un altro nome di `a`, quindi `v++` incrementa proprio `a`.
:::

## Riferimento const: niente copie, niente modifiche
Copiare un `int` costa pochissimo, ma copiare una `string` lunga o un elenco di mille elementi è lento. Per i dati "grandi" che la funzione deve solo **leggere** si usa il **riferimento a costante**:

```cpp
void stampa(const string& testo) {
    cout << testo << endl;   // può leggere
    // testo = "x";          // errore: è const
}
```

Regola pratica, usata dai professionisti:

| Che cosa fa la funzione con il dato | Come lo ricevi |
|---|---|
| lo legge ed è piccolo (`int`, `double`, `char`, `bool`) | per valore: `int x` |
| lo legge ed è grande (`string`, `vector`, oggetti) | `const string& s` |
| lo deve modificare | `string& s` |

:::quiz
? Una funzione deve contare le vocali di una `string` senza modificarla. Quale parametro è più adatto?
- `string s`
  ! Funziona, ma copia tutto il testo a ogni chiamata.
- `string& s`
  ! Così la funzione potrebbe modificare il testo per errore.
+ `const string& s`
> Nessuna copia e nessuna modifica possibile: è la scelta migliore per dati grandi in sola lettura.
:::

:::sfida
Scrivi la funzione `void ordina(int& a, int& b)` che, se `a` è maggiore di `b`, li scambia. Così dopo la chiamata `a <= b`.

Il programma legge tre numeri e, usando **solo** `ordina`, li stampa in ordine crescente separati da spazi.

```cpp starter
#include <iostream>
using namespace std;

// scrivi qui ordina()

int main() {
    int x, y, z;
    cin >> x >> y >> z;
    // chiama ordina tre volte sulle coppie giuste
    cout << x << " " << y << " " << z << endl;
    return 0;
}
```

```test
3
1
2
>>>
1 2 3
```

```test
9
5
1
>>>
1 5 9
```

```test
4
4
2
>>>
2 4 4
```

hint: Dentro `ordina`: `if (a > b) { int t = a; a = b; b = t; }`
hint: Ordina (x, y), poi (y, z) — così il massimo finisce in z — e infine di nuovo (x, y).

```cpp solution
#include <iostream>
using namespace std;

void ordina(int& a, int& b) {
    if (a > b) {
        int t = a;
        a = b;
        b = t;
    }
}

int main() {
    int x, y, z;
    cin >> x >> y >> z;
    ordina(x, y);
    ordina(y, z);
    ordina(x, y);
    cout << x << " " << y << " " << z << endl;
    return 0;
}
```
:::

:::recap
- Per valore la funzione lavora su una copia: l'originale non cambia.
- Con `&` il parametro è un riferimento: un altro nome per la stessa variabile.
- `const T&` evita copie costose e impedisce modifiche.
- Dati piccoli per valore, dati grandi per `const&`, dati da modificare per `&`.
:::
