---
title: Gli array
goal: Memorizzare molti valori dello stesso tipo e scorrerli con un ciclo.
minutes: 20
---

## Tanti valori, un solo nome
Se devi salvare i voti di 30 studenti, dichiarare 30 variabili `voto1`, `voto2`, … è impraticabile. Un **array** è una fila di celle dello stesso tipo, tutte con lo stesso nome e numerate da un **indice**:

```cpp run
#include <iostream>
using namespace std;

int main() {
    int voti[5] = {7, 8, 6, 9, 10};
    cout << "Primo: " << voti[0] << endl;
    cout << "Ultimo: " << voti[4] << endl;
    voti[2] = 7;                     // modifica della terza cella
    int somma = 0;
    for (int i = 0; i < 5; i++) {
        somma += voti[i];
    }
    cout << "Somma: " << somma << endl;
    return 0;
}
```

```output
Primo: 7
Ultimo: 10
Somma: 41
```

- Gli indici partono da **0**: un array di 5 elementi va da `voti[0]` a `voti[4]`.
- La dimensione deve essere una **costante** nota al momento della compilazione.
- Con `int a[5] = {};` tutte le celle valgono 0. Senza inizializzazione contengono valori casuali!

:::quiz
? In `int t[8];` qual è l'indice dell'ultimo elemento?
- 8
  ! t[8] è fuori dall'array: è un errore grave.
+ 7
- 9
> Gli indici vanno da 0 a dimensione − 1.
:::

## Il pericolo: uscire dai limiti
Il C++ **non controlla** gli indici degli array normali. Scrivere `voti[5]` in un array di 5 elementi non dà errore di compilazione: legge o sovrascrive memoria che appartiene ad altro. È **undefined behavior**: il programma può funzionare, stampare valori strani o andare in crash.

>! L'errore più classico è il ciclo `for (int i = 0; i <= 5; i++)` su un array di 5 elementi: il `<=` fa un giro di troppo. Con gli array il confronto giusto è quasi sempre `<`.

## std::array e il ciclo range-for
Il C++ moderno offre `std::array` (header `<array>`): stesso costo di un array classico, ma **conosce la sua dimensione** con `.size()` e offre `.at(i)`, che controlla l'indice e segnala l'errore.

Per scorrere tutti gli elementi c'è il **range-for**, più semplice e senza rischio di sbagliare gli indici:

```cpp run
#include <iostream>
#include <array>
using namespace std;

int main() {
    array<double, 4> temperature = {21.5, 23.0, 19.5, 22.0};
    double max = temperature[0];
    for (double t : temperature) {      // "per ogni t in temperature"
        if (t > max) max = t;
    }
    cout << "Misure: " << temperature.size() << endl;
    cout << "Massima: " << max << endl;
    return 0;
}
```

```output
Misure: 4
Massima: 23
```

- `for (double t : temperature)` dà a `t` una **copia** di ciascun elemento, uno alla volta.
- Per **modificare** gli elementi serve un riferimento: `for (double& t : temperature) t += 1;`
- Per oggetti grandi in sola lettura: `for (const string& s : nomi)`.

:::quiz
? Quale ciclo aggiunge 1 a ogni elemento di `array<int, 3> a`?
- `for (int x : a) x++;`
  ! x è una copia: l'array non cambia.
+ `for (int& x : a) x++;`
- `for (const int& x : a) x++;`
  ! Non compila: x è const.
> Con `int&` la variabile del ciclo è un riferimento all'elemento vero.
:::

:::sfida
Il programma legge 6 numeri interi in un `array<int, 6>`. Stampa poi:

- quanti sono **positivi** (maggiori di 0);
- il **minimo**;
- gli elementi **in ordine inverso**, separati da spazi.

Per esempio con input `4 -2 7 0 -5 3`:

```output
Positivi: 3
Minimo: -5
Inverso: 3 -5 0 7 -2 4
```

```cpp starter
#include <iostream>
#include <array>
using namespace std;

int main() {
    array<int, 6> v;
    for (int& x : v) cin >> x;
    // completa qui
    return 0;
}
```

```test
4
-2
7
0
-5
3
>>>
Positivi: 3
Minimo: -5
Inverso: 3 -5 0 7 -2 4
```

```test
1
2
3
4
5
6
>>>
Positivi: 6
Minimo: 1
Inverso: 6 5 4 3 2 1
```

hint: Per l'ordine inverso usa un for con indice: `for (int i = 5; i >= 0; i--)`.
hint: Per non avere uno spazio in fondo, stampa lo spazio prima di ogni elemento tranne il primo, oppure va bene anche lasciarlo: gli spazi finali vengono ignorati dai test.

```cpp solution
#include <iostream>
#include <array>
using namespace std;

int main() {
    array<int, 6> v;
    for (int& x : v) cin >> x;
    int positivi = 0;
    int minimo = v[0];
    for (int x : v) {
        if (x > 0) positivi++;
        if (x < minimo) minimo = x;
    }
    cout << "Positivi: " << positivi << endl;
    cout << "Minimo: " << minimo << endl;
    cout << "Inverso:";
    for (int i = 5; i >= 0; i--) cout << " " << v[i];
    cout << endl;
    return 0;
}
```
:::

:::recap
- Un array contiene N elementi dello stesso tipo, con indici da 0 a N − 1.
- Uscire dai limiti è undefined behavior: il compilatore non ti protegge.
- `std::array` conosce la sua dimensione e offre `.at()` con controllo.
- Il range-for scorre tutti gli elementi; usa `&` per modificarli.
:::
