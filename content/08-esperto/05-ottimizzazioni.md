---
title: Che cosa fa l'ottimizzatore
goal: Conoscere inlining, RVO, la regola "as-if" e come leggere l'assembly per verificare le ottimizzazioni.
minutes: 20
---

## La regola "as-if"
Il compilatore può trasformare il programma **come vuole**, purché il comportamento osservabile (output, accessi a `volatile`, I/O) resti **come se** avesse eseguito il codice alla lettera. Con `-O2`/`-O3` applica centinaia di trasformazioni:

| Ottimizzazione | Che cosa fa |
|---|---|
| **inlining** | sostituisce la chiamata con il corpo della funzione: niente costo di chiamata e nuove ottimizzazioni sul codice incollato |
| **constant folding/propagation** | calcola a compilazione ciò che è noto (`2 * 60 * 60` → `7200`) |
| **dead code elimination** | elimina codice il cui risultato non viene mai usato |
| **loop unrolling** | ripete il corpo del ciclo per ridurre i controlli |
| **vettorizzazione** | usa istruzioni SIMD per elaborare più elementi insieme (lezione 8) |
| **strength reduction** | sostituisce operazioni costose con equivalenti economiche (`x * 8` → `x << 3`, `x / 2` → shift) |
| **RVO / NRVO** | costruisce il valore restituito direttamente nella destinazione |

Puoi vedere l'effetto su [Compiler Explorer](https://godbolt.org): incolla una funzione e confronta l'assembly con `-O0` e `-O2`. Per esempio, la somma di 1..n con un ciclo viene spesso trasformata dal compilatore nella formula `n(n+1)/2`.

:::quiz
? Che cosa garantisce la regola "as-if"?
+ Che il comportamento osservabile del programma resti quello del codice scritto
- Che il codice venga eseguito esattamente nell'ordine scritto
- Che le variabili locali restino in memoria
> L'ordine e la forma interna possono cambiare liberamente; contano solo gli effetti osservabili.
:::

## Copy elision e RVO
Restituire oggetti grandi per valore è **gratuito** nel C++ moderno. Dal C++17, restituire un **temporaneo** (`return Tipo(...)`) costruisce l'oggetto direttamente nella destinazione: la copia è **eliminata per regola** (copy elision garantita). Per le variabili locali con nome (NRVO) i compilatori lo fanno quasi sempre.

```cpp run
#include <iostream>
using namespace std;

struct Grande {
    int dati[1000]{};
    Grande() { cout << "costruito" << endl; }
    Grande(const Grande&) { cout << "COPIATO" << endl; }
    Grande(Grande&&) noexcept { cout << "SPOSTATO" << endl; }
};

Grande crea_rvo() { return Grande(); }         // copy elision garantita (C++17)
Grande crea_nrvo() { Grande g; g.dati[0] = 1; return g; }   // NRVO: di fatto sempre applicata

int main() {
    Grande a = crea_rvo();
    Grande b = crea_nrvo();
    cout << "fine" << endl;
    return 0;
}
```

```output
costruito
costruito
fine
```

Nessuna copia né spostamento: per questo è giusto restituire `vector`, `string` e oggetti grandi **per valore**.

## Aiutare l'ottimizzatore
- **Misura prima**: le ottimizzazioni "a intuito" spesso non servono o peggiorano le cose.
- Rendi visibile il codice: funzioni piccole negli header, `constexpr`, `-flto` (link-time optimization) per ottimizzare tra file diversi.
- `[[likely]]` / `[[unlikely]]` suggeriscono il ramo più probabile.
- `-O2` per la release, `-march=native` per sfruttare le istruzioni del tuo processore (il programma però potrebbe non girare su CPU più vecchie), **PGO** (*profile-guided optimization*: `-fprofile-generate` / `-fprofile-use`) per far ottimizzare il compilatore in base a un'esecuzione reale.

>! Un benchmark scritto male viene "ottimizzato via": se il risultato di un calcolo non viene mai usato, il compilatore lo elimina e misuri il nulla. Lo vedrai nella prossima lezione.

:::quiz
? Perché restituire un `vector<int>` di un milione di elementi da una funzione non costa una copia?
+ Per la copy elision (RVO/NRVO): il vector viene costruito direttamente nella destinazione
- Perché il compilatore usa un puntatore globale
- Costa una copia, bisogna sempre usare un parametro per riferimento
> E anche quando la elision non è possibile, c'è lo spostamento, che costa pochissimo.
:::

:::sfida
L'ottimizzatore sa calcolare la somma 1..n con una formula; dimostra di saperlo fare anche tu, scrivendo funzioni **O(1)** (senza cicli) che sostituiscono i cicli dello starter:

- `somma(n)` = 1 + 2 + … + n;
- `somma_quadrati(n)` = 1² + … + n²;
- `somma_pari(n)` = somma dei pari da 2 a n.

Usa `long long` e verifica tutto a compilazione con `static_assert` confrontando le formule con le versioni a ciclo (rese `constexpr`) per alcuni valori. Il programma legge n e stampa i tre risultati.

```cpp starter
#include <iostream>
using namespace std;

constexpr long long somma_ciclo(long long n) { long long s = 0; for (long long i = 1; i <= n; i++) s += i; return s; }
constexpr long long quadrati_ciclo(long long n) { long long s = 0; for (long long i = 1; i <= n; i++) s += i * i; return s; }
constexpr long long pari_ciclo(long long n) { long long s = 0; for (long long i = 2; i <= n; i += 2) s += i; return s; }

// scrivi somma, somma_quadrati, somma_pari in O(1) e gli static_assert

int main() {
    long long n;
    cin >> n;
    cout << somma(n) << " " << somma_quadrati(n) << " " << somma_pari(n) << endl;
    return 0;
}
```

```test
10
>>>
55 385 30
```

```test
1000000
>>>
500000500000 333333833333500000 250000500000
```

```test
7
>>>
28 140 12
```

hint: Formule: n(n+1)/2, n(n+1)(2n+1)/6; per i pari con k = n/2 la somma è k(k+1).
hint: `static_assert(somma(100) == somma_ciclo(100) && somma_quadrati(37) == quadrati_ciclo(37) && somma_pari(9) == pari_ciclo(9));`

```cpp solution
#include <iostream>
using namespace std;

constexpr long long somma_ciclo(long long n) { long long s = 0; for (long long i = 1; i <= n; i++) s += i; return s; }
constexpr long long quadrati_ciclo(long long n) { long long s = 0; for (long long i = 1; i <= n; i++) s += i * i; return s; }
constexpr long long pari_ciclo(long long n) { long long s = 0; for (long long i = 2; i <= n; i += 2) s += i; return s; }

constexpr long long somma(long long n) { return n * (n + 1) / 2; }
constexpr long long somma_quadrati(long long n) { return n * (n + 1) * (2 * n + 1) / 6; }
constexpr long long somma_pari(long long n) { long long k = n / 2; return k * (k + 1); }

static_assert(somma(100) == somma_ciclo(100));
static_assert(somma_quadrati(37) == quadrati_ciclo(37));
static_assert(somma_pari(9) == pari_ciclo(9) && somma_pari(10) == pari_ciclo(10));

int main() {
    long long n;
    cin >> n;
    cout << somma(n) << " " << somma_quadrati(n) << " " << somma_pari(n) << endl;
    return 0;
}
```
:::

:::recap
- Con la regola as-if il compilatore può trasformare il codice purché gli effetti osservabili restino uguali.
- Inlining, constant folding, eliminazione del codice morto e vettorizzazione sono le ottimizzazioni chiave.
- La copy elision rende gratuito restituire oggetti grandi per valore.
- Misura sempre; aiuta l'ottimizzatore con codice visibile, LTO, PGO e -march.
:::
