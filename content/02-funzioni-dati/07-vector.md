---
title: std::vector, l'array che cresce
goal: Usare vector per elenchi di lunghezza variabile e passarli alle funzioni.
minutes: 20
---

## Un elenco che si allunga
Spesso non sai in anticipo quanti dati arriveranno. `std::vector` (header `<vector>`) è un array **dinamico**: può crescere e restringersi mentre il programma gira. È il contenitore più usato in assoluto in C++.

```cpp run
#include <iostream>
#include <vector>
#include <string>
using namespace std;

int main() {
    vector<string> spesa;              // vuoto
    spesa.push_back("pane");           // aggiunge in fondo
    spesa.push_back("latte");
    spesa.push_back("uova");
    cout << "Elementi: " << spesa.size() << endl;
    cout << "Primo: " << spesa.front() << ", ultimo: " << spesa.back() << endl;
    spesa.pop_back();                  // toglie l'ultimo
    for (const string& s : spesa) cout << "- " << s << endl;
    return 0;
}
```

```output
Elementi: 3
Primo: pane, ultimo: uova
- pane
- latte
```

Operazioni principali:

| Operazione | Significato |
|---|---|
| `vector<int> v;` | vettore vuoto |
| `vector<int> v = {1, 2, 3};` | con valori iniziali |
| `vector<int> v(5, 0);` | 5 elementi che valgono 0 |
| `v.push_back(x)` | aggiunge x in fondo |
| `v.pop_back()` | rimuove l'ultimo |
| `v.size()` | numero di elementi |
| `v.empty()` | `true` se è vuoto |
| `v[i]` / `v.at(i)` | accesso (senza / con controllo) |
| `v.clear()` | svuota tutto |

:::quiz
? Dopo `vector<int> v(3, 7); v.push_back(1);` quanto vale `v.size()` e che cosa contiene?
- 1, cioè {1}
- 3, cioè {7, 7, 1}
+ 4, cioè {7, 7, 7, 1}
> `v(3, 7)` crea tre elementi uguali a 7, poi push_back ne aggiunge un quarto.
:::

## Leggere un numero variabile di dati
Un caso tipico: leggere valori finché l'input non finisce. `cin >> x` vale `false` quando non c'è più niente da leggere, quindi può fare da condizione del ciclo:

```cpp run stdin=5\n3\n8\n1
#include <iostream>
#include <vector>
using namespace std;

int main() {
    vector<int> numeri;
    int x;
    while (cin >> x) numeri.push_back(x);
    cout << "Letti " << numeri.size() << " numeri" << endl;
    return 0;
}
```

```output
Letti 4 numeri
```

## Vector e funzioni
Passa i vector alle funzioni **per riferimento const** se vanno solo letti, **per riferimento** se vanno modificati. Una funzione può anche **restituire** un vector: il compilatore lo sposta senza copiarlo, quindi è efficiente.

```cpp run
#include <iostream>
#include <vector>
using namespace std;

double media(const vector<double>& v) {
    if (v.empty()) return 0;
    double s = 0;
    for (double x : v) s += x;
    return s / v.size();
}

vector<int> pari_fino_a(int n) {
    vector<int> r;
    for (int i = 2; i <= n; i += 2) r.push_back(i);
    return r;
}

int main() {
    cout << media({6, 7, 8.5}) << endl;
    for (int p : pari_fino_a(9)) cout << p << " ";
    cout << endl;
    return 0;
}
```

```output
7.16667
2 4 6 8 
```

>! Mai togliere o aggiungere elementi a un vector **mentre** lo scorri con un range-for: gli elementi possono spostarsi in memoria e il ciclo diventa undefined behavior.

:::quiz
? Qual è l'intestazione migliore per una funzione che stampa un `vector<string>`?
- `void stampa(vector<string> v)`
  ! Copia l'intero vector a ogni chiamata.
+ `void stampa(const vector<string>& v)`
- `void stampa(vector<string>& v)`
  ! Funziona, ma permetterebbe modifiche non necessarie.
> Lettura di un dato grande: riferimento const.
:::

:::sfida
Scrivi la funzione `vector<int> sopra_media(const vector<int>& v)` che restituisce gli elementi **strettamente maggiori** della media, nello stesso ordine.

Il programma legge numeri interi fino alla fine dell'input e stampa gli elementi sopra la media separati da spazi (se non ce ne sono, stampa una riga vuota).

```cpp starter
#include <iostream>
#include <vector>
using namespace std;

vector<int> sopra_media(const vector<int>& v) {
    vector<int> r;
    // calcola la media e riempi r
    return r;
}

int main() {
    vector<int> v;
    int x;
    while (cin >> x) v.push_back(x);
    for (int y : sopra_media(v)) cout << y << " ";
    cout << endl;
    return 0;
}
```

```test
4
8
6
2
10
>>>
8 10
```

```test
5
5
5
>>>

```

```test
1
2
>>>
2
```

hint: Calcola la somma in un `double` (o converti) e dividi per `v.size()`.
hint: Attenzione al vector vuoto: in quel caso restituisci subito `r`.

```cpp solution
#include <iostream>
#include <vector>
using namespace std;

vector<int> sopra_media(const vector<int>& v) {
    vector<int> r;
    if (v.empty()) return r;
    double somma = 0;
    for (int x : v) somma += x;
    double media = somma / v.size();
    for (int x : v) {
        if (x > media) r.push_back(x);
    }
    return r;
}

int main() {
    vector<int> v;
    int x;
    while (cin >> x) v.push_back(x);
    for (int y : sopra_media(v)) cout << y << " ";
    cout << endl;
    return 0;
}
```
:::

:::recap
- `vector` è un array dinamico: `push_back`, `pop_back`, `size`, `empty`, `clear`.
- `while (cin >> x)` legge fino alla fine dell'input.
- Si passa per `const&` per leggere, per `&` per modificare; restituirlo è efficiente.
- Non modificare la dimensione di un vector mentre lo scorri.
:::
