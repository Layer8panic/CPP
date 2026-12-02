---
title: Puntatori, array e stringhe C
goal: Capire l'aritmetica dei puntatori, il decadimento degli array e le stringhe in stile C.
minutes: 20
---

## Aritmetica dei puntatori
Gli elementi di un array sono **contigui** in memoria. Se `p` punta a un elemento, `p + 1` punta all'elemento **successivo** (il compilatore avanza di `sizeof(T)` byte, non di 1 byte). Il nome di un array, usato in un'espressione, **decade** in un puntatore al primo elemento:

```cpp run
#include <iostream>
using namespace std;

int main() {
    int a[5] = {10, 20, 30, 40, 50};
    int* p = a;                 // equivale a &a[0]
    cout << *p << " " << *(p + 2) << " " << p[3] << endl;   // p[i] è *(p + i)
    int* fine = a + 5;          // "uno oltre l'ultimo": si può calcolare ma non dereferenziare
    int somma = 0;
    for (int* q = a; q != fine; ++q) somma += *q;
    cout << "Somma: " << somma << endl;
    cout << "Elementi: " << fine - a << endl;   // differenza tra puntatori
    return 0;
}
```

```output
10 30 40
Somma: 150
Elementi: 5
```

Questo schema — un puntatore all'inizio e uno **oltre la fine** — è esattamente l'idea dietro `begin()` ed `end()` degli iteratori della libreria standard.

:::quiz
? Se `int* p` vale 1000 (indirizzo) e un int occupa 4 byte, quanto vale `p + 3`?
- 1003
+ 1012
- 3000
> L'aritmetica dei puntatori conta in elementi: 3 int = 12 byte.
:::

## Array passati alle funzioni
Quando passi un array C a una funzione, **decade** in un puntatore: la funzione **perde l'informazione sulla dimensione**. Per questo le vecchie API C passano sempre anche la lunghezza:

```cpp
double media(const double* dati, int n);   // stile C: puntatore + lunghezza
```

Il C++ moderno offre alternative sicure: `std::vector`, `std::array` e `std::span` (C++20), una "vista" su una sequenza contigua che conosce la propria lunghezza:

```cpp run
#include <iostream>
#include <span>
#include <vector>
using namespace std;

double media(span<const double> dati) {     // accetta array C, std::array, vector...
    double s = 0;
    for (double x : dati) s += x;
    return dati.empty() ? 0 : s / dati.size();
}

int main() {
    double a[] = {1, 2, 3, 4};
    vector<double> v = {10, 20};
    cout << media(a) << " " << media(v) << endl;
    return 0;
}
```

```output
2.5 15
```

## Le stringhe C
Prima di `std::string`, il C rappresentava il testo come array di `char` terminato dal carattere **nullo** `'\0'`. I letterali tra virgolette sono ancora di questo tipo: `"ciao"` è un `const char[5]` (4 lettere + `'\0'`).

```cpp run
#include <iostream>
#include <cstring>
#include <string>
using namespace std;

int main() {
    const char* s = "ciao";
    cout << strlen(s) << endl;              // conta fino al '\0'
    int n = 0;
    for (const char* p = s; *p != '\0'; ++p) n++;
    cout << n << endl;
    string moderna = s;                      // conversione verso std::string
    cout << moderna.size() << " " << moderna.c_str() << endl;   // e ritorno
    return 0;
}
```

```output
4
4
4 ciao
```

>! Le funzioni C come `strcpy` e `strcat` non controllano lo spazio disponibile e sono la causa storica di innumerevoli falle di sicurezza (*buffer overflow*). Nel codice C++ usa `std::string` e `std::string_view`; le stringhe C servono solo per parlare con librerie C.

:::quiz
? Quanti byte occupa il letterale `"C++"`?
- 3
+ 4
- 8
> Tre caratteri più il terminatore '\0'.
:::

:::sfida
Senza usare `strlen`, `std::string` o indici `[]`, ma **solo puntatori**, scrivi:

- `int lunghezza(const char* s)` – conta i caratteri fino a `'\0'`;
- `void inverti(char* inizio, char* fine)` – inverte sul posto i caratteri nell'intervallo `[inizio, fine)` scambiando gli estremi e avvicinandoli.

Il programma legge una parola, la copia in un buffer `char` e stampa lunghezza e parola invertita.

```cpp starter
#include <iostream>
#include <cstring>
using namespace std;

int lunghezza(const char* s) {
    return 0;
}

void inverti(char* inizio, char* fine) {
}

int main() {
    char buffer[100];
    cin >> buffer;               // legge al massimo una parola (per l'esercizio è sufficiente)
    int n = lunghezza(buffer);
    inverti(buffer, buffer + n);
    cout << n << " " << buffer << endl;
    return 0;
}
```

```test
puntatore
>>>
9 erotatnup
```

```test
a
>>>
1 a
```

```test
abcd
>>>
4 dcba
```

hint: `int n = 0; while (*s != '\0') { ++s; ++n; } return n;`
hint: `while (inizio < fine) { --fine; char t = *inizio; *inizio = *fine; *fine = t; ++inizio; }`

```cpp solution
#include <iostream>
#include <cstring>
using namespace std;

int lunghezza(const char* s) {
    int n = 0;
    while (*s != '\0') { ++s; ++n; }
    return n;
}

void inverti(char* inizio, char* fine) {
    while (inizio < fine) {
        --fine;
        if (inizio == fine) break;
        char t = *inizio;
        *inizio = *fine;
        *fine = t;
        ++inizio;
    }
}

int main() {
    char buffer[100];
    cin >> buffer;
    int n = lunghezza(buffer);
    inverti(buffer, buffer + n);
    cout << n << " " << buffer << endl;
    return 0;
}
```
:::

:::recap
- `p + i` avanza di i elementi; `p[i]` equivale a `*(p + i)`.
- Il nome di un array decade in un puntatore al primo elemento e perde la dimensione.
- `std::span` è la vista moderna e sicura su sequenze contigue.
- Le stringhe C terminano con `'\0'`: usale solo per interagire con il C.
:::
