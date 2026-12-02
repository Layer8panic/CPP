---
title: Parametri e valori di ritorno
goal: Passare dati a una funzione e farle restituire un risultato con return.
minutes: 20
---

## Dare dati alla funzione: i parametri
Una funzione diventa davvero utile quando può lavorare su dati diversi ogni volta. I dati che riceve si chiamano **parametri** e si dichiarano tra le parentesi, ciascuno con il suo tipo:

```cpp run
#include <iostream>
#include <string>
using namespace std;

void saluta(string nome, int volte) {
    for (int i = 0; i < volte; i++) {
        cout << "Ciao, " << nome << "!" << endl;
    }
}

int main() {
    saluta("Ada", 2);
    saluta("Linus", 1);
    return 0;
}
```

```output
Ciao, Ada!
Ciao, Ada!
Ciao, Linus!
```

- Nella **definizione** ci sono i *parametri formali*: `string nome, int volte`.
- Nella **chiamata** ci sono gli *argomenti*: `"Ada", 2`. Vengono assegnati ai parametri **nell'ordine**.
- Numero e tipo degli argomenti devono corrispondere: `saluta("Ada")` darebbe errore (*too few arguments*).

:::quiz
? Con la funzione `void saluta(string nome, int volte)`, quale chiamata è corretta?
- `saluta(3, "Bea");`
  ! L'ordine conta: prima il nome (string), poi il numero.
+ `saluta("Bea", 3);`
- `saluta("Bea");`
  ! Mancano argomenti: la funzione ne vuole due.
> Gli argomenti si abbinano ai parametri in ordine e devono avere il tipo giusto.
:::

## Ottenere un risultato: return
Molte funzioni **calcolano** qualcosa. Al posto di `void` si scrive il **tipo del risultato**, e con `return` lo si restituisce a chi ha chiamato:

```cpp run
#include <iostream>
using namespace std;

int quadrato(int x) {
    return x * x;
}

double media(double a, double b) {
    return (a + b) / 2;
}

int main() {
    int q = quadrato(7);
    cout << q << endl;
    cout << quadrato(3) + quadrato(4) << endl;
    cout << media(5, 8) << endl;
    return 0;
}
```

```output
49
25
6.5
```

- La chiamata `quadrato(7)` **vale** 49: puoi salvarla in una variabile, stamparla o usarla in un calcolo.
- `return` **termina subito** la funzione: le righe dopo non vengono eseguite.
- Una funzione può avere più `return`, per esempio dentro un `if`.

```cpp
int massimo(int a, int b) {
    if (a > b) return a;
    return b;
}
```

>! Una funzione non `void` deve restituire un valore in **ogni** percorso. Se te ne dimentichi, g++ avvisa: *control reaches end of non-void function*, e il risultato è imprevedibile.

:::quiz
? Che cosa stampa `cout << massimo(4, 9) - massimo(2, 1);`?
- 13
- 5
  ! massimo(4, 9) vale 9 e massimo(2, 1) vale 2.
+ 7
> 9 − 2 = 7: ogni chiamata viene sostituita dal suo valore di ritorno.
:::

## Funzioni che rispondono sì o no
Una funzione può restituire un `bool`. È il modo più leggibile per dare un nome a una condizione:

```cpp run
#include <iostream>
using namespace std;

bool pari(int n) {
    return n % 2 == 0;
}

int main() {
    for (int i = 1; i <= 4; i++) {
        if (pari(i)) cout << i << " pari" << endl;
        else cout << i << " dispari" << endl;
    }
    return 0;
}
```

```output
1 dispari
2 pari
3 dispari
4 pari
```

> `if (pari(i))` si legge quasi come l'italiano: è uno dei grandi vantaggi delle funzioni ben nominate.

:::sfida
Scrivi la funzione `int area(int base, int altezza)` che restituisce l'area di un rettangolo e la funzione `bool quadrato(int base, int altezza)` che dice se è un quadrato.

Il programma legge base e altezza e deve stampare, per esempio con input `4` e `6`:

```output
Area: 24
Quadrato: no
```

```cpp starter
#include <iostream>
using namespace std;

// scrivi qui area() e quadrato()

int main() {
    int b, h;
    cin >> b >> h;
    // stampa "Area: ..." e "Quadrato: si" oppure "Quadrato: no"
    return 0;
}
```

```test
4
6
>>>
Area: 24
Quadrato: no
```

```test
5
5
>>>
Area: 25
Quadrato: si
```

hint: `int area(int base, int altezza) { return base * altezza; }`
hint: `bool quadrato(int base, int altezza) { return base == altezza; }` e poi `if (quadrato(b, h)) cout << "Quadrato: si" << endl; else ...`

```cpp solution
#include <iostream>
using namespace std;

int area(int base, int altezza) {
    return base * altezza;
}

bool quadrato(int base, int altezza) {
    return base == altezza;
}

int main() {
    int b, h;
    cin >> b >> h;
    cout << "Area: " << area(b, h) << endl;
    if (quadrato(b, h)) cout << "Quadrato: si" << endl;
    else cout << "Quadrato: no" << endl;
    return 0;
}
```
:::

:::recap
- I parametri sono i dati di ingresso della funzione; gli argomenti sono i valori passati nella chiamata.
- Il tipo prima del nome indica il tipo del risultato; `void` se non ce n'è.
- `return` restituisce il valore e termina subito la funzione.
- Una funzione `bool` dà un nome leggibile a una condizione.
:::
