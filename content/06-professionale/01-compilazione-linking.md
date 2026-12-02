---
title: Dal sorgente all'eseguibile: preprocessore, compilatore, linker
goal: Capire le fasi della compilazione e interpretare gli errori di ciascuna fase.
minutes: 20
---

## Le quattro fasi
Quando premi "Esegui", `g++ main.cpp -o main` esegue in realtà quattro passaggi:

| Fase | Che cosa fa | Puoi fermarti qui con |
|---|---|---|
| 1. **Preprocessore** | esegue le direttive `#`: incolla gli `#include`, espande le macro `#define`, valuta `#if` | `g++ -E main.cpp` |
| 2. **Compilazione** | traduce ogni file `.cpp` (unità di traduzione) in assembly, controllando tipi e sintassi | `g++ -S main.cpp` |
| 3. **Assemblaggio** | trasforma l'assembly in codice macchina: un file oggetto `.o` | `g++ -c main.cpp` |
| 4. **Linking** | unisce tutti i `.o` e le librerie in un eseguibile, collegando le chiamate alle definizioni | `g++ a.o b.o -o prog` |

Ogni fase ha i suoi errori tipici: riconoscere la fase ti dice subito dove cercare.

| Errore | Fase | Causa tipica |
|---|---|---|
| `fatal error: xyz.h: No such file or directory` | preprocessore | header mancante o percorso errato |
| `'x' was not declared in this scope` | compilazione | nome sconosciuto, `#include` mancante |
| `undefined reference to 'f()'` | linker | funzione dichiarata ma mai definita, o file `.cpp` non compilato |
| `multiple definition of 'f()'` | linker | stessa funzione definita in due `.cpp` |

:::quiz
? `undefined reference to 'calcola(int)'` è un errore di…
- preprocessore
- compilazione
+ linking
> Il compilatore ha accettato la dichiarazione, ma il linker non trova la definizione in nessun file oggetto.
:::

## Il preprocessore
Il preprocessore lavora sul **testo**, prima del compilatore, e non conosce il C++. `#include <vector>` copia letteralmente il contenuto dell'header nel file. Le **macro** sono sostituzioni testuali: potenti ma pericolose, perché ignorano tipi e scope.

```cpp run
#include <iostream>
using namespace std;

#define QUADRATO_MACRO(x) x * x            // sostituzione testuale: pericolosa!
constexpr int quadrato(int x) { return x * x; }   // alternativa moderna: una vera funzione

int main() {
    cout << QUADRATO_MACRO(1 + 2) << endl;  // diventa 1 + 2 * 1 + 2 = 5 !
    cout << quadrato(1 + 2) << endl;        // 9
#ifdef NDEBUG
    cout << "versione release" << endl;
#else
    cout << "versione debug" << endl;
#endif
    cout << "riga " << __LINE__ << endl;    // macro predefinita: il numero di riga
    return 0;
}
```

```output
5
9
versione debug
riga 15
```

> Nel C++ moderno le macro servono quasi solo per la **compilazione condizionale** (`#ifdef`, sistemi operativi diversi, debug/release) e le include guard. Per costanti usa `constexpr`, per funzioni usa funzioni (eventualmente `constexpr` o template).

:::quiz
? Perché `QUADRATO_MACRO(1 + 2)` vale 5?
+ La macro sostituisce il testo senza parentesi: 1 + 2 * 1 + 2
- Perché le macro lavorano solo con int
- Per un errore del compilatore
> Le macro non valutano gli argomenti: incollano testo. Le funzioni non hanno questo problema.
:::

## Opzioni di compilazione importanti
| Opzione | Effetto |
|---|---|
| `-std=c++23` | standard del linguaggio |
| `-Wall -Wextra -Wpedantic` | avvisi (aggiungi `-Werror` per trattarli come errori) |
| `-O0` / `-O2` / `-O3` | livello di ottimizzazione (debug / release) |
| `-g` | informazioni di debug |
| `-DNDEBUG` | definisce la macro NDEBUG: disattiva gli `assert` |
| `-I percorso` | cartella aggiuntiva in cui cercare gli header |
| `-L percorso -lnome` | cartella e nome di una libreria da collegare |

:::sfida
Il codice qui sotto usa due macro "classiche" con bug nascosti. Sostituiscile con una funzione `constexpr int max3(int a, int b, int c)` e una costante `constexpr int LIMITE = 100;`, in modo che l'output diventi corretto. Il programma legge tre interi e stampa il massimo e se supera il limite. (Con la macro `MAX`, gli argomenti con `++` vengono valutati due volte!)

```cpp starter
#include <iostream>
using namespace std;

#define LIMITE 50 + 50
#define MAX(a, b) ((a) > (b) ? (a) : (b))

int main() {
    int a, b, c;
    cin >> a >> b >> c;
    int conteggio = 0;
    int m = MAX(MAX(a, b), c);
    int n = MAX(conteggio++, 0);       // dovrebbe incrementare conteggio una sola volta
    cout << "Massimo: " << m << endl;
    cout << "Conteggio: " << conteggio << " " << n << endl;
    cout << "Limite doppio: " << LIMITE * 2 << endl;
    cout << (m > LIMITE ? "oltre il limite" : "entro il limite") << endl;
    return 0;
}
```

```test
7 120 3
>>>
Massimo: 120
Conteggio: 1 0
Limite doppio: 200
oltre il limite
```

```test
-5 -2 -9
>>>
Massimo: -2
Conteggio: 1 0
Limite doppio: 200
entro il limite
```

hint: `constexpr int max2(int a, int b) { return a > b ? a : b; }` e `constexpr int max3(int a, int b, int c) { return max2(max2(a, b), c); }`
hint: Con una funzione, `max2(conteggio++, 0)` valuta `conteggio++` una sola volta: conteggio diventa 1 e il risultato è 0.

```cpp solution
#include <iostream>
using namespace std;

constexpr int LIMITE = 100;
constexpr int max2(int a, int b) { return a > b ? a : b; }
constexpr int max3(int a, int b, int c) { return max2(max2(a, b), c); }

int main() {
    int a, b, c;
    cin >> a >> b >> c;
    int conteggio = 0;
    int m = max3(a, b, c);
    int n = max2(conteggio++, 0);
    cout << "Massimo: " << m << endl;
    cout << "Conteggio: " << conteggio << " " << n << endl;
    cout << "Limite doppio: " << LIMITE * 2 << endl;
    cout << (m > LIMITE ? "oltre il limite" : "entro il limite") << endl;
    return 0;
}
```
:::

:::recap
- Compilare = preprocessore → compilazione → assemblaggio → linking.
- "not declared" è un errore di compilazione, "undefined reference" di linking.
- Le macro sono sostituzioni testuali: preferisci constexpr e funzioni.
- Le opzioni del compilatore controllano standard, avvisi, ottimizzazione e debug.
:::
