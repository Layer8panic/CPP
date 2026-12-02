---
title: La ricorsione
goal: Risolvere un problema riducendolo a una versione più piccola di se stesso.
minutes: 20
---

## Una funzione che chiama se stessa
Una funzione **ricorsiva** chiama se stessa su un problema **più piccolo**. Ogni ricorsione corretta ha due ingredienti:

1. un **caso base**, abbastanza semplice da risolvere direttamente (e che ferma la ricorsione);
2. un **passo ricorsivo**, che riduce il problema e si fida della chiamata su quello più piccolo.

Il fattoriale: n! = n × (n−1)!, e 0! = 1.

```cpp run
#include <iostream>
using namespace std;

long long fattoriale(int n) {
    if (n == 0) return 1;              // caso base
    return n * fattoriale(n - 1);      // passo ricorsivo
}

int main() {
    for (int i = 0; i <= 5; i++) cout << i << "! = " << fattoriale(i) << endl;
    cout << "20! = " << fattoriale(20) << endl;
    return 0;
}
```

```output
0! = 1
1! = 1
2! = 2
3! = 6
4! = 24
5! = 120
20! = 2432902008176640000
```

Che cosa succede davvero con `fattoriale(3)`? Ogni chiamata aspetta il risultato della successiva:

```text
fattoriale(3) = 3 * fattoriale(2)
                    fattoriale(2) = 2 * fattoriale(1)
                                        fattoriale(1) = 1 * fattoriale(0)
                                                            fattoriale(0) = 1
```

Ogni chiamata in attesa occupa un pezzo di memoria nello **stack**. Se manca il caso base, le chiamate non finiscono mai e lo stack si esaurisce: **stack overflow**, il programma va in crash.

:::quiz
? Che cosa succede chiamando `fattoriale(-1)` con la funzione dell'esempio?
- Restituisce 1
- Restituisce 0
+ Ricorsione infinita: il caso base n == 0 non viene mai raggiunto
> -1, -2, -3… non arrivano mai a 0. Una versione robusta userebbe `if (n <= 0) return 1;`.
:::

## Pensare in modo ricorsivo
Il trucco è **non** seguire mentalmente tutte le chiamate, ma chiedersi: «se sapessi già risolvere il problema più piccolo, come risolverei quello attuale?»

```cpp run
#include <iostream>
#include <string>
using namespace std;

// somma delle cifre: 1234 -> 4 + somma_cifre(123)
int somma_cifre(int n) {
    if (n < 10) return n;
    return n % 10 + somma_cifre(n / 10);
}

// stringa al contrario: "abc" -> reverse("bc") + 'a'
string rovescia(const string& s) {
    if (s.size() <= 1) return s;
    return rovescia(s.substr(1)) + s[0];
}

// potenza veloce: x^n = (x^(n/2))^2
long long potenza(long long x, int n) {
    if (n == 0) return 1;
    long long meta = potenza(x, n / 2);
    return n % 2 == 0 ? meta * meta : meta * meta * x;
}

int main() {
    cout << somma_cifre(1234) << endl;
    cout << rovescia("ricorsione") << endl;
    cout << potenza(2, 40) << endl;
    return 0;
}
```

```output
10
enoisrocir
1099511627776
```

> `potenza` fa solo circa log₂(n) chiamate invece di n moltiplicazioni: la ricorsione è alla base di molti algoritmi efficienti ("divide et impera"), come il merge sort e la ricerca binaria che vedrai nel Corso 5.

## Quando non usarla
La versione "ingenua" di Fibonacci, `fib(n) = fib(n-1) + fib(n-2)`, ricalcola gli stessi valori un numero enorme di volte: `fib(50)` richiederebbe miliardi di chiamate. Un semplice ciclo è istantaneo. Usa la ricorsione quando rende la soluzione **più chiara** (alberi, strutture annidate, divide et impera) e preferisci i cicli per le ripetizioni lineari.

:::quiz
? Quale problema è naturalmente ricorsivo?
- Sommare gli elementi di un vector
  ! Si può fare, ma un ciclo è più semplice.
+ Visitare tutte le cartelle e sottocartelle di un disco
- Stampare i numeri da 1 a 10
> Una cartella contiene altre cartelle, che contengono altre cartelle: la struttura stessa è ricorsiva.
:::

:::sfida
Scrivi la funzione ricorsiva `int mcd(int a, int b)` che calcola il **massimo comun divisore** con l'algoritmo di Euclide: `mcd(a, 0) = a` e `mcd(a, b) = mcd(b, a % b)`.

Poi scrivi la funzione ricorsiva `void binario(int n)` che **stampa** n in base 2 (per n ≥ 1): prima stampa ricorsivamente `n / 2` (se maggiore di 0), poi la cifra `n % 2`.

Il programma legge due numeri e stampa il loro MCD e la rappresentazione binaria del primo.

```cpp starter
#include <iostream>
using namespace std;

int mcd(int a, int b) {
    return 0;
}

void binario(int n) {
}

int main() {
    int a, b;
    cin >> a >> b;
    cout << "MCD: " << mcd(a, b) << endl;
    cout << "Binario: ";
    binario(a);
    cout << endl;
    return 0;
}
```

```test
12
18
>>>
MCD: 6
Binario: 1100
```

```test
17
5
>>>
MCD: 1
Binario: 10001
```

```test
1
1
>>>
MCD: 1
Binario: 1
```

hint: `int mcd(int a, int b) { if (b == 0) return a; return mcd(b, a % b); }`
hint: `void binario(int n) { if (n / 2 > 0) binario(n / 2); cout << n % 2; }`

```cpp solution
#include <iostream>
using namespace std;

int mcd(int a, int b) {
    if (b == 0) return a;
    return mcd(b, a % b);
}

void binario(int n) {
    if (n / 2 > 0) binario(n / 2);
    cout << n % 2;
}

int main() {
    int a, b;
    cin >> a >> b;
    cout << "MCD: " << mcd(a, b) << endl;
    cout << "Binario: ";
    binario(a);
    cout << endl;
    return 0;
}
```
:::

:::recap
- Una funzione ricorsiva chiama se stessa su un problema più piccolo.
- Serve sempre un caso base raggiungibile, altrimenti si ha uno stack overflow.
- Pensa: "se sapessi risolvere il caso più piccolo, come risolverei questo?"
- Usa la ricorsione quando rende il codice più chiaro; attento ai ricalcoli inutili.
:::
