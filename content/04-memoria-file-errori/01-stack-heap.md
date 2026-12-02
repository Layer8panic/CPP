---
title: Come è fatta la memoria
goal: Capire indirizzi, stack e heap, e la durata dei diversi tipi di oggetti.
minutes: 20
---

## Ogni variabile ha un indirizzo
La memoria RAM è una lunghissima fila di **byte**, ciascuno con un numero: il suo **indirizzo**. Ogni variabile occupa alcuni byte consecutivi. L'operatore `&` davanti a una variabile restituisce il suo indirizzo; `sizeof` dice quanti byte occupa.

```cpp run noverify
#include <iostream>
using namespace std;

int main() {
    int a = 42;
    double b = 3.14;
    char c = 'x';
    cout << "a vale " << a << " e sta all'indirizzo " << &a << endl;
    cout << "sizeof(int) = " << sizeof(int) << " byte" << endl;
    cout << "sizeof(double) = " << sizeof(double) << " byte" << endl;
    cout << "sizeof(char) = " << sizeof(char) << " byte" << endl;
    cout << "b sta a " << &b << ", c sta a " << (void*)&c << endl;
    return 0;
}
```

Gli indirizzi sono stampati in **esadecimale** (base 16, con il prefisso `0x`) e cambiano a ogni esecuzione: il sistema operativo sposta il programma in memoria anche per motivi di sicurezza.

:::quiz
? Che cosa restituisce `&x` se x è una variabile int?
- Il valore di x
+ L'indirizzo di memoria in cui si trova x
- Un riferimento a x
  ! Nella dichiarazione `int& r` il simbolo & indica un riferimento; davanti a una variabile in un'espressione restituisce l'indirizzo.
> Lo stesso simbolo ha due significati diversi a seconda del contesto.
:::

## Le zone della memoria
Un programma in esecuzione usa zone diverse:

| Zona | Che cosa contiene | Durata |
|---|---|---|
| **Stack** (pila) | variabili locali e parametri delle funzioni | automatica: fino alla fine del blocco |
| **Heap** (memoria libera) | oggetti creati dinamicamente (`new`, e dentro `vector`, `string`…) | finché qualcuno non li libera |
| **Statica** | variabili globali e `static` | tutto il programma |
| **Codice** | le istruzioni del programma | tutto il programma |

Lo **stack** è velocissimo: creare una variabile locale costa praticamente zero. Ma è **piccolo** (spesso 1–8 MB) e ogni chiamata di funzione vi impila i suoi dati: per questo una ricorsione infinita lo esaurisce (*stack overflow*).

Lo **heap** è grande (tutta la RAM disponibile) ma più lento da usare, e qualcuno deve **liberare** la memoria quando non serve più. I contenitori come `vector` usano lo heap per i loro elementi: l'oggetto `vector` sta sullo stack, i dati sullo heap.

```cpp run
#include <iostream>
#include <vector>
using namespace std;

int main() {
    vector<int> v(1000000, 7);          // un milione di int: circa 4 MB sullo heap
    cout << "sizeof(v) = " << sizeof(v) << " byte sullo stack" << endl;
    cout << "elementi: " << v.size() << endl;
    // int enorme[1000000];             // 4 MB sullo stack: rischio di stack overflow!
    return 0;
}
```

```output
sizeof(v) = 24 byte sullo stack
elementi: 1000000
```

> `sizeof(v)` è sempre 24 byte (con g++ a 64 bit): tre puntatori interni. I dati veri stanno sullo heap.

:::quiz
? Dove sono memorizzati gli elementi di un `vector<int>` dichiarato dentro main?
- Sullo stack, insieme all'oggetto vector
+ Sullo heap; sullo stack c'è solo il piccolo oggetto che li gestisce
- Nella memoria statica
> Il vector gestisce un blocco di memoria dinamica e lo libera nel suo distruttore.
:::

:::sfida
Scrivi un programma che stampa la dimensione in byte di alcuni tipi, nell'ordine e nel formato mostrati (i valori sono quelli di g++ su un sistema a 64 bit, come il compilatore del corso). Usa **sizeof**, non scrivere i numeri a mano.

```output
char: 1
int: 4
long long: 8
double: 8
bool: 1
int*: 8
```

```cpp starter
#include <iostream>
using namespace std;

int main() {
    cout << "char: " << sizeof(char) << endl;
    // continua
    return 0;
}
```

```test
char: 1
int: 4
long long: 8
double: 8
bool: 1
int*: 8
```

hint: `sizeof` accetta anche tipi puntatore: `sizeof(int*)`.

```cpp solution
#include <iostream>
using namespace std;

int main() {
    cout << "char: " << sizeof(char) << endl;
    cout << "int: " << sizeof(int) << endl;
    cout << "long long: " << sizeof(long long) << endl;
    cout << "double: " << sizeof(double) << endl;
    cout << "bool: " << sizeof(bool) << endl;
    cout << "int*: " << sizeof(int*) << endl;
    return 0;
}
```
:::

:::recap
- La memoria è una sequenza di byte numerati; `&x` dà l'indirizzo di x, `sizeof` la dimensione.
- Stack: variabili locali, velocissimo ma piccolo, gestito automaticamente.
- Heap: grande, per dati dinamici; va liberato (i contenitori lo fanno per te).
- I contenitori tengono un piccolo oggetto sullo stack e i dati sullo heap.
:::
