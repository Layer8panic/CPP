---
title: Test automatici
goal: Scrivere test unitari, capire i framework di test e il Test-Driven Development.
minutes: 20
---

## Perché testare
Un **test automatico** è un piccolo programma che chiama il tuo codice con input noti e verifica che il risultato sia quello atteso. Con una buona suite di test puoi modificare il codice (correggere un bug, ottimizzare, riorganizzare) con la certezza di non aver rotto nulla: basta eseguire i test.

| Tipo | Che cosa verifica | Velocità |
|---|---|---|
| **unitario** | una singola funzione o classe, isolata | millisecondi |
| **di integrazione** | più componenti insieme (file, database…) | secondi |
| **end-to-end** | il programma intero dal punto di vista dell'utente | minuti |

Un buon test unitario è **veloce**, **indipendente** dagli altri, **ripetibile** e verifica **una cosa sola**, compresi i casi limite (elenco vuoto, un elemento, valori negativi, massimi).

> Le sfide di questo corso sono proprio test automatici: input noto, output atteso, confronto.

:::quiz
? Quale di questi è un buon caso limite da testare per una funzione `media(vector<int>)`?
- Un vector con 5 elementi qualsiasi
+ Un vector vuoto
- Un vector già ordinato
> I casi limite (vuoto, un solo elemento, valori estremi) sono dove si nascondono più bug.
:::

## Un mini framework di test
I framework veri (**GoogleTest**, **Catch2**, **doctest**) offrono macro come `TEST_CASE` e `REQUIRE`, report colorati e integrazione con CMake (`ctest`). Per capire come funzionano, eccone uno minimale costruito con quello che sai:

```cpp run
#include <functional>
#include <iostream>
#include <string>
#include <vector>
using namespace std;

struct Test { string nome; function<void()> corpo; };
vector<Test>& registro() { static vector<Test> r; return r; }
int fallimenti = 0;

void verifica(bool cond, const string& descr) {
    if (!cond) { fallimenti++; cout << "  FALLITO: " << descr << endl; }
}

// codice da testare
int somma_cifre(int n) { n = n < 0 ? -n : n; int s = 0; while (n) { s += n % 10; n /= 10; } return s; }

int main() {
    registro().push_back({"positivi", [] { verifica(somma_cifre(123) == 6, "123 -> 6"); }});
    registro().push_back({"zero", [] { verifica(somma_cifre(0) == 0, "0 -> 0"); }});
    registro().push_back({"negativi", [] { verifica(somma_cifre(-45) == 9, "-45 -> 9"); }});
    for (const auto& t : registro()) {
        int prima = fallimenti;
        t.corpo();
        cout << (fallimenti == prima ? "[ OK ] " : "[FAIL] ") << t.nome << endl;
    }
    cout << registro().size() - 0 << " test, " << fallimenti << " fallimenti" << endl;
    return fallimenti ? 1 : 0;
}
```

```output
[ OK ] positivi
[ OK ] zero
[ OK ] negativi
3 test, 0 fallimenti
```

Con Catch2 lo stesso test si scrive così:

```cpp
#include <catch2/catch_test_macros.hpp>
TEST_CASE("somma delle cifre") {
    REQUIRE(somma_cifre(123) == 6);
    REQUIRE(somma_cifre(0) == 0);
    SECTION("numeri negativi") { REQUIRE(somma_cifre(-45) == 9); }
}
```

## Test-Driven Development
Il **TDD** capovolge l'ordine abituale, in un ciclo brevissimo:

1. **Rosso**: scrivi un test per una funzionalità che non esiste ancora. Fallisce.
2. **Verde**: scrivi il codice **minimo** per farlo passare.
3. **Refactor**: migliora il codice, con i test che ti proteggono.

Anche se non lo segui alla lettera, l'idea di base è preziosa: pensa a **come verificherai** il codice prima di scriverlo.

:::quiz
? Nel ciclo TDD, che cosa si fa nella fase "verde"?
- Si scrivono più test possibile
+ Si scrive il codice minimo che fa passare il test
- Si ottimizza il codice
> L'ottimizzazione e la pulizia arrivano nella fase di refactoring, protetta dai test.
:::

:::sfida
Ti viene data una funzione `bool password_valida(const string& p)` con delle **regole**: almeno 8 caratteri, almeno una maiuscola, almeno una cifra, nessuno spazio. L'implementazione nello starter ha **due bug**.

Il programma esegue una serie di test (casi letti dall'input nel formato `password atteso`, dove atteso è `1` o `0`) e stampa per ognuno `ok` o `FALLITO: password`, e alla fine il riepilogo. Correggi la funzione finché **tutti** i test passano.

```cpp starter
#include <cctype>
#include <iostream>
#include <string>
using namespace std;

bool password_valida(const string& p) {
    if (p.size() < 8) return false;
    bool maiuscola = false, cifra = false;
    for (char c : p) {
        if (isupper((unsigned char)c)) maiuscola = true;
        if (isdigit((unsigned char)c)) cifra = true;
    }
    return maiuscola || cifra;
}

int main() {
    string p;
    int atteso, n = 0, ko = 0;
    while (cin >> p >> atteso) {
        for (char& c : p) if (c == '_') c = ' ';    // nei test lo spazio è scritto come _
        n++;
        if (password_valida(p) == (atteso == 1)) cout << "ok" << endl;
        else { ko++; cout << "FALLITO: " << p << endl; }
    }
    cout << n << " test, " << ko << " falliti" << endl;
    return 0;
}
```

```test
Segreto123 1
segreto123 0
SEGRETISSIMO 0
Corta1 0
Con_Spazio1 0
OttoChar8 1
>>>
ok
ok
ok
ok
ok
ok
6 test, 0 falliti
```

hint: Bug 1: la condizione finale deve richiedere maiuscola **e** cifra, non l'una o l'altra.
hint: Bug 2: manca il controllo sugli spazi: `if (isspace((unsigned char)c)) return false;`

```cpp solution
#include <cctype>
#include <iostream>
#include <string>
using namespace std;

bool password_valida(const string& p) {
    if (p.size() < 8) return false;
    bool maiuscola = false, cifra = false;
    for (char c : p) {
        if (isspace((unsigned char)c)) return false;
        if (isupper((unsigned char)c)) maiuscola = true;
        if (isdigit((unsigned char)c)) cifra = true;
    }
    return maiuscola && cifra;
}

int main() {
    string p;
    int atteso, n = 0, ko = 0;
    while (cin >> p >> atteso) {
        for (char& c : p) if (c == '_') c = ' ';
        n++;
        if (password_valida(p) == (atteso == 1)) cout << "ok" << endl;
        else { ko++; cout << "FALLITO: " << p << endl; }
    }
    cout << n << " test, " << ko << " falliti" << endl;
    return 0;
}
```
:::

:::recap
- I test automatici permettono di modificare il codice senza paura di romperlo.
- Test unitari: veloci, indipendenti, ripetibili, con i casi limite.
- GoogleTest, Catch2 e doctest sono i framework più diffusi; si integrano con CMake/ctest.
- TDD: rosso, verde, refactor.
:::
