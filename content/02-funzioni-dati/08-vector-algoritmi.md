---
title: Algoritmi di base sugli elenchi
goal: Cercare, contare, trovare il massimo e ordinare un vector, a mano e con la libreria.
minutes: 20
---

## I quattro schemi che userai sempre
Quasi tutti i problemi sugli elenchi si risolvono combinando pochi **schemi**:

1. **accumulatore** – somma, prodotto, concatenazione;
2. **contatore** – quanti elementi rispettano una condizione;
3. **massimo/minimo** – parti dal primo elemento e aggiorna;
4. **ricerca** – scorri finché trovi, poi fermati.

```cpp run
#include <iostream>
#include <vector>
using namespace std;

int posizione(const vector<int>& v, int cercato) {
    for (int i = 0; i < (int)v.size(); i++) {
        if (v[i] == cercato) return i;   // trovato: esci subito
    }
    return -1;                           // convenzione: -1 = non trovato
}

int main() {
    vector<int> v = {4, 9, 2, 9, 5};
    int idx_max = 0;
    for (int i = 1; i < (int)v.size(); i++)
        if (v[i] > v[idx_max]) idx_max = i;
    cout << "Massimo " << v[idx_max] << " in posizione " << idx_max << endl;
    cout << "Il 2 sta in posizione " << posizione(v, 2) << endl;
    cout << "Il 7 sta in posizione " << posizione(v, 7) << endl;
    return 0;
}
```

```output
Massimo 9 in posizione 1
Il 2 sta in posizione 2
Il 7 sta in posizione -1
```

> `(int)v.size()`: `size()` restituisce un numero **senza segno** (`size_t`). Confrontarlo con un `int` genera un avviso; la conversione esplicita lo evita. In C++20 puoi scrivere anche `std::ssize(v)`.

:::quiz
? Per trovare il minimo di un vector, con che valore conviene inizializzare la variabile `minimo`?
- 0
  ! Se tutti i valori sono positivi, il minimo risulterebbe 0, che non è nell'elenco.
+ Il primo elemento del vector
- Un numero molto grande come 99999
  ! Funziona spesso, ma fallisce se tutti i valori sono ancora più grandi.
> Partire da un elemento reale dell'elenco garantisce un risultato corretto (se il vector non è vuoto).
:::

## La libreria <algorithm>
Questi schemi sono così comuni che la libreria standard li offre già pronti, testati e ottimizzati. Si applicano a un **intervallo** indicato da `v.begin()` e `v.end()`:

```cpp run
#include <iostream>
#include <vector>
#include <algorithm>
#include <numeric>
using namespace std;

int main() {
    vector<int> v = {4, 9, 2, 9, 5};
    cout << "Somma: " << accumulate(v.begin(), v.end(), 0) << endl;
    cout << "Quanti 9: " << count(v.begin(), v.end(), 9) << endl;
    cout << "Massimo: " << *max_element(v.begin(), v.end()) << endl;
    sort(v.begin(), v.end());                       // crescente
    for (int x : v) cout << x << " ";
    cout << endl;
    sort(v.begin(), v.end(), greater<int>());       // decrescente
    for (int x : v) cout << x << " ";
    cout << endl;
    return 0;
}
```

```output
Somma: 29
Quanti 9: 2
Massimo: 9
2 4 5 9 9 
9 9 5 4 2 
```

- `accumulate` (header `<numeric>`) somma partendo dal valore iniziale indicato.
- `max_element` restituisce un **iteratore** (una specie di "puntatore" all'elemento): l'asterisco `*` legge il valore. Gli iteratori li studierai a fondo nel Corso 5.
- `sort` ordina sul posto in tempo O(n log n): molto più veloce di qualunque ordinamento "fatto a mano" semplice.

:::quiz
? Che cosa restituisce `count(v.begin(), v.end(), 3)` con `v = {3, 1, 3, 3}`?
- 1
+ 3
- 4
> Conta quante volte compare il valore 3.
:::

:::sfida
Leggi dei numeri interi fino alla fine dell'input. Stampa:

- la **mediana**: dopo aver ordinato i numeri, l'elemento centrale; se sono in numero pari, la **media dei due centrali** (come numero con la virgola);
- quanti numeri sono **uguali al massimo**.

Esempio con input `7 1 3 9 9`:

```output
Mediana: 7
Massimi: 2
```

```cpp starter
#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    vector<int> v;
    int x;
    while (cin >> x) v.push_back(x);
    // ordina, calcola mediana e conta i massimi
    return 0;
}
```

```test
7
1
3
9
9
>>>
Mediana: 7
Massimi: 2
```

```test
4
1
3
2
>>>
Mediana: 2.5
Massimi: 1
```

hint: Dopo `sort`, con n elementi: se n è dispari la mediana è `v[n / 2]`, altrimenti `(v[n/2 - 1] + v[n/2]) / 2.0`.
hint: Dopo l'ordinamento il massimo è `v.back()`; poi usa `count`.

```cpp solution
#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    vector<int> v;
    int x;
    while (cin >> x) v.push_back(x);
    sort(v.begin(), v.end());
    int n = v.size();
    double mediana;
    if (n % 2 == 1) mediana = v[n / 2];
    else mediana = (v[n / 2 - 1] + v[n / 2]) / 2.0;
    cout << "Mediana: " << mediana << endl;
    cout << "Massimi: " << count(v.begin(), v.end(), v.back()) << endl;
    return 0;
}
```
:::

:::recap
- Accumulatore, contatore, massimo/minimo e ricerca risolvono gran parte dei problemi.
- Nella ricerca, esci appena trovi; -1 è una convenzione comune per "non trovato".
- `<algorithm>` e `<numeric>` offrono `sort`, `count`, `max_element`, `accumulate`…
- Gli algoritmi lavorano su intervalli `begin()`–`end()`.
:::
