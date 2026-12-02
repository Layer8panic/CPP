---
title: Visibilità e durata delle variabili
goal: Sapere dove una variabile esiste, quanto vive e cosa fa static.
minutes: 20
---

## Lo scope: dove si vede un nome
Lo **scope** (visibilità) di una variabile è la parte di codice in cui il suo nome si può usare. In C++ lo scope è delimitato dalle **graffe** `{ }`: una variabile esiste dal punto in cui è dichiarata fino alla graffa che chiude il suo blocco.

```cpp run
#include <iostream>
using namespace std;

int main() {
    int a = 1;
    {
        int b = 2;                 // b esiste solo qui dentro
        cout << a + b << endl;     // a è visibile anche qui
    }
    // cout << b;                  // errore: b non esiste più
    for (int i = 0; i < 2; i++) {  // i vive solo dentro il for
        cout << "giro " << i << endl;
    }
    return 0;
}
```

```output
3
giro 0
giro 1
```

- Le variabili dichiarate dentro una funzione sono **locali**: le altre funzioni non le vedono.
- Due funzioni diverse possono usare lo stesso nome (`i`, `x`, `somma`) senza conflitti.
- Un parametro è una variabile locale della funzione.

:::quiz
? Una funzione `f` dichiara `int totale = 0;`. Che cosa succede se `main` prova a stampare `totale`?
- Stampa 0
- Stampa l'ultimo valore calcolato da f
+ Errore di compilazione: `totale` non è dichiarato in main
> `totale` è locale a `f`: fuori da quella funzione il nome non esiste.
:::

## Ombreggiamento e variabili globali
Se in un blocco interno dichiari una variabile con lo **stesso nome** di una esterna, quella interna la **nasconde** (shadowing). È legale, ma confonde: evitalo.

Una variabile dichiarata **fuori da tutte le funzioni** è **globale**: tutti la vedono e tutti la possono modificare. Proprio per questo è pericolosa: se ha un valore sbagliato, il colpevole può essere ovunque.

```cpp
int contatore = 0;   // globale: da usare con molta parsimonia

void incrementa() { contatore++; }
```

> Buona regola: dichiara ogni variabile **nello scope più piccolo possibile** e il più vicino possibile al punto in cui la usi. Per le costanti globali invece va benissimo: `const double PI = 3.14159;`.

## La durata (lifetime) e static
Le variabili locali vengono **create** quando l'esecuzione entra nel blocco e **distrutte** quando ne esce. A ogni chiamata la funzione riparte da zero:

```cpp run
#include <iostream>
using namespace std;

void normale() {
    int n = 0;
    n++;
    cout << "normale: " << n << endl;
}

void conta_chiamate() {
    static int n = 0;   // inizializzata una sola volta, sopravvive tra le chiamate
    n++;
    cout << "static: " << n << endl;
}

int main() {
    for (int i = 0; i < 3; i++) {
        normale();
        conta_chiamate();
    }
    return 0;
}
```

```output
normale: 1
static: 1
normale: 1
static: 2
normale: 1
static: 3
```

Una variabile locale `static` ha lo scope di una locale (la vede solo la funzione) ma la durata di una globale (vive per tutto il programma).

:::quiz
? Che cosa stampa la terza chiamata di `void f() { static int k = 10; k += 5; cout << k; }`?
- 15
  ! Questo è il risultato della prima chiamata: k non viene reinizializzata.
- 10
+ 25
> 10 + 5 = 15, poi 20, poi 25: l'inizializzazione di una static avviene una sola volta.
:::

:::sfida
Scrivi la funzione `int prossimo_id()` che restituisce un numero identificativo nuovo a ogni chiamata: la prima volta 1, poi 2, 3, … (usa una variabile `static`).

Il programma legge un numero `n` e stampa `n` righe nel formato `Biglietto #1`, `Biglietto #2`, …

```cpp starter
#include <iostream>
using namespace std;

int prossimo_id() {
    // usa una variabile static
    return 0;
}

int main() {
    int n;
    cin >> n;
    for (int i = 0; i < n; i++) {
        cout << "Biglietto #" << prossimo_id() << endl;
    }
    return 0;
}
```

```test
3
>>>
Biglietto #1
Biglietto #2
Biglietto #3
```

```test
1
>>>
Biglietto #1
```

hint: `static int ultimo = 0;` poi `ultimo++;` e `return ultimo;`

```cpp solution
#include <iostream>
using namespace std;

int prossimo_id() {
    static int ultimo = 0;
    ultimo++;
    return ultimo;
}

int main() {
    int n;
    cin >> n;
    for (int i = 0; i < n; i++) {
        cout << "Biglietto #" << prossimo_id() << endl;
    }
    return 0;
}
```
:::

:::recap
- Lo scope di una variabile va dalla dichiarazione alla graffa che chiude il blocco.
- Le variabili locali nascono e muoiono con il loro blocco; ogni chiamata ha le sue.
- Le globali sono visibili ovunque: usale solo per costanti.
- Una locale `static` mantiene il valore tra una chiamata e l'altra.
:::
