---
title: Compilare sul tuo computer e fare debug
goal: Installare un compilatore, compilare da terminale e trovare i bug con metodo.
minutes: 20
---

## Il tuo ambiente di sviluppo
Finora hai usato il compilatore online. Per i progetti veri serve un ambiente sul tuo computer. Ti bastano due cose: un **compilatore** e un **editor**.

| Sistema | Compilatore consigliato | Come installarlo |
|---|---|---|
| Windows | g++ (MSYS2) oppure Visual Studio | [msys2.org](https://www.msys2.org), poi `pacman -S mingw-w64-ucrt-x86_64-gcc` |
| macOS | clang++ | nel terminale: `xcode-select --install` |
| Linux | g++ | `sudo apt install g++` (Debian/Ubuntu) |

Come editor va benissimo **Visual Studio Code** con l'estensione C/C++. Poi, dal terminale, nella cartella del file:

```text
g++ -std=c++23 -Wall -Wextra -g main.cpp -o main
./main            (su Windows: main.exe)
```

- `-std=c++23` sceglie lo standard del linguaggio;
- `-Wall -Wextra` attivano gli **avvisi**: trattali come errori, quasi sempre indicano un bug;
- `-g` aggiunge le informazioni per il debugger;
- `-o main` sceglie il nome dell'eseguibile.

:::quiz
? A che cosa serve l'opzione `-Wall`?
- Rende il programma più veloce
  ! Per la velocità si usa -O2.
+ Attiva gli avvisi su codice sospetto
- Compila tutti i file della cartella
> Gli avvisi segnalano problemi come variabili non inizializzate o confronti sospetti: leggili sempre.
:::

## Il metodo del debug
Un **bug** è una differenza tra ciò che il programma fa e ciò che dovrebbe fare. Il debug è un'indagine con un metodo:

1. **Riproduci** il problema con un input preciso, il più piccolo possibile.
2. **Formula un'ipotesi**: «credo che la variabile `somma` sia sbagliata dopo il ciclo».
3. **Verifica** l'ipotesi osservando il programma: stampe di controllo o debugger.
4. **Correggi** e verifica di nuovo con lo stesso input (e con altri).

Le **stampe di controllo** vanno su `cerr`, il canale degli errori, così non si mescolano all'output vero:

```cpp run
#include <iostream>
#include <vector>
using namespace std;

int main() {
    vector<int> v = {3, 5, 7};
    int somma = 0;
    for (size_t i = 0; i < v.size(); i++) {
        somma += v[i];
        cerr << "[debug] i=" << i << " somma=" << somma << endl;
    }
    cout << somma << endl;
    return 0;
}
```

```output
15
```

> Nella console dell'app `cerr` appare in rosso; nei test automatici viene ignorato, perché conta solo `cout`.

## assert e il debugger
`assert(condizione)` (header `<cassert>`) **ferma il programma** con un messaggio se la condizione è falsa. Serve a dichiarare ciò che *deve* essere vero: se non lo è, hai trovato un bug proprio dove nasce.

```cpp
#include <cassert>
double media(const vector<double>& v) {
    assert(!v.empty() && "media di un vector vuoto");
    ...
}
```

Il **debugger** (`gdb`, o quello integrato in VS Code) permette di fermare il programma su una riga (*breakpoint*), eseguirlo un'istruzione alla volta e guardare il valore di ogni variabile. Comandi base di gdb: `break 12`, `run`, `next`, `step`, `print somma`, `continue`.

:::quiz
? Dove vanno scritte le stampe di debug per non sporcare l'output del programma?
- In cout, poi si cancellano
+ In cerr
- In un commento
> cerr è un flusso separato: puoi tenerlo durante lo sviluppo senza alterare l'output verificato dai test.
:::

:::sfida
Questo programma dovrebbe stampare la **somma dei numeri pari** letti in input e il **più grande** numero letto, ma contiene **tre bug**. Trovali e correggili (puoi usare stampe su `cerr`).

```cpp starter
#include <iostream>
#include <vector>
using namespace std;

int main() {
    vector<int> v;
    int x;
    while (cin >> x) v.push_back(x);
    int somma_pari;
    int massimo = 0;
    for (size_t i = 1; i < v.size(); i++) {
        if (v[i] % 2 == 1) somma_pari += v[i];
        if (v[i] > massimo) massimo = v[i];
    }
    cout << "Somma pari: " << somma_pari << endl;
    cout << "Massimo: " << massimo << endl;
    return 0;
}
```

```test
4
7
10
3
>>>
Somma pari: 14
Massimo: 10
```

```test
-5
-2
-9
>>>
Somma pari: -2
Massimo: -2
```

hint: Bug 1: `somma_pari` non è inizializzata. Bug 2: il ciclo parte da 1 e salta il primo elemento.
hint: Bug 3: la condizione dei pari è sbagliata (e con i negativi `% 2` vale -1, non 1: usa `== 0`). Inoltre il massimo deve partire dal primo elemento, non da 0.

```cpp solution
#include <iostream>
#include <vector>
using namespace std;

int main() {
    vector<int> v;
    int x;
    while (cin >> x) v.push_back(x);
    int somma_pari = 0;
    int massimo = v.empty() ? 0 : v[0];
    for (size_t i = 0; i < v.size(); i++) {
        if (v[i] % 2 == 0) somma_pari += v[i];
        if (v[i] > massimo) massimo = v[i];
    }
    cout << "Somma pari: " << somma_pari << endl;
    cout << "Massimo: " << massimo << endl;
    return 0;
}
```
:::

:::recap
- Per lavorare in locale: compilatore (g++, clang++ o MSVC) + editor.
- Compila con `-std=c++23 -Wall -Wextra -g` e prendi sul serio gli avvisi.
- Debug con metodo: riproduci, ipotizza, verifica, correggi.
- `cerr` per le stampe di controllo, `assert` per le condizioni che devono valere, il debugger per osservare passo passo.
:::
