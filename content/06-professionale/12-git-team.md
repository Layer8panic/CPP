---
title: Git, revisioni del codice e lavoro in team
goal: Usare Git per versionare il codice e collaborare con flussi di lavoro professionali.
minutes: 20
---

## Git in cinque minuti
**Git** registra la storia del progetto come una serie di **commit**: fotografie del codice con un messaggio che spiega il cambiamento. Puoi tornare a qualsiasi versione, vedere chi ha cambiato cosa e lavorare in parallelo su **branch** separati.

```text
git init                          # nuovo repository
git status                        # cosa è cambiato
git add src/geometria.cpp         # prepara un file per il commit (staging)
git commit -m "Aggiunge il calcolo della distanza"
git log --oneline                 # storia
git switch -c feature/esporta-csv # nuovo branch
git merge feature/esporta-csv     # unisce un branch
git push / git pull               # sincronizza con il server (GitHub, GitLab…)
```

Per un progetto C++ serve un buon `.gitignore`: **non** si versionano i file generati (`build/`, `*.o`, `*.exe`), solo i sorgenti, i file CMake e la configurazione.

:::quiz
? Quale di questi file NON va messo sotto Git in un progetto C++?
- CMakeLists.txt
- src/main.cpp
+ build/app.exe
> Gli artefatti di compilazione si rigenerano dai sorgenti: vanno in .gitignore.
:::

## Il flusso di lavoro con le pull request
Nei team il lavoro segue quasi sempre questo ciclo:

1. crei un **branch** per una singola funzionalità o correzione;
2. fai commit **piccoli** e con messaggi chiari ("Corregge l'overflow nel calcolo del totale", non "fix");
3. apri una **pull request** (o merge request): una proposta di unire il branch;
4. la **CI** (Continuous Integration, per esempio GitHub Actions) compila e lancia i test su più sistemi;
5. un collega fa la **code review**: legge il codice, chiede chiarimenti, propone miglioramenti;
6. quando test e revisione sono verdi, il branch viene unito.

> Questo stesso corso ha una CI: a ogni modifica, un workflow compila con g++ ogni esempio e ogni soluzione delle sfide e verifica gli output (`.github/workflows/ci.yml`).

## Uno stile condiviso
Un codice leggibile da tutti è più importante di un codice "furbo". Le regole condivise di solito riguardano:

| Aspetto | Esempio di regola |
|---|---|
| nomi | `PascalCase` per i tipi, `snake_case` o `camelCase` per funzioni e variabili, membri con suffisso `_` |
| formattazione | automatica con clang-format |
| sicurezza | niente `new`/`delete` espliciti, niente cast in stile C, `const` ovunque possibile |
| riferimenti | le **C++ Core Guidelines** di Stroustrup e Sutter |

:::quiz
? Qual è lo scopo principale della code review?
+ Trovare errori e diffondere la conoscenza del codice nel team
- Punire chi sbaglia
- Rallentare le modifiche
> Revisioni rispettose e costruttive migliorano il codice e chi lo scrive.
:::

:::sfida
Simula il cuore di `git diff`: confronta due versioni di un file riga per riga usando la **più lunga sottosequenza comune** (LCS) e stampa le differenze.

L'input contiene le righe della versione vecchia, poi una riga `====`, poi quelle della nuova. Stampa ogni riga con un prefisso: `  ` (due spazi) se è invariata, `- ` se è stata rimossa, `+ ` se è stata aggiunta. A parità di scelte, stampa prima le rimozioni.

```cpp starter
#include <iostream>
#include <string>
#include <vector>
using namespace std;

int main() {
    vector<string> a, b;
    string riga;
    bool seconda = false;
    while (getline(cin, riga)) {
        if (riga == "====") { seconda = true; continue; }
        (seconda ? b : a).push_back(riga);
    }
    // tabella LCS: L[i][j] = LCS di a[i..] e b[j..]
    // poi percorri la tabella dall'inizio
    return 0;
}
```

```test
int main() {
    int x = 1;
    cout << x;
}
====
int main() {
    int x = 2;
    cout << x;
    return 0;
}
>>>
  int main() {
-     int x = 1;
+     int x = 2;
      cout << x;
+     return 0;
  }
```

hint: Riempi `L` (dimensione (n+1)×(m+1)) dal fondo: se `a[i] == b[j]` allora `L[i][j] = 1 + L[i+1][j+1]`, altrimenti `max(L[i+1][j], L[i][j+1])`.
hint: Percorso: con i, j da 0: se le righe sono uguali stampa "  " e avanza entrambi; altrimenti se `L[i+1][j] >= L[i][j+1]` stampa "- a[i]" (i++), altrimenti "+ b[j]" (j++). Alla fine stampa le righe rimaste.

```cpp solution
#include <algorithm>
#include <iostream>
#include <string>
#include <vector>
using namespace std;

int main() {
    vector<string> a, b;
    string riga;
    bool seconda = false;
    while (getline(cin, riga)) {
        if (riga == "====") { seconda = true; continue; }
        (seconda ? b : a).push_back(riga);
    }
    size_t n = a.size(), m = b.size();
    vector<vector<int>> L(n + 1, vector<int>(m + 1, 0));
    for (size_t i = n; i-- > 0;)
        for (size_t j = m; j-- > 0;)
            L[i][j] = a[i] == b[j] ? 1 + L[i + 1][j + 1] : max(L[i + 1][j], L[i][j + 1]);
    size_t i = 0, j = 0;
    while (i < n && j < m) {
        if (a[i] == b[j]) { cout << "  " << a[i] << endl; i++; j++; }
        else if (L[i + 1][j] >= L[i][j + 1]) { cout << "- " << a[i] << endl; i++; }
        else { cout << "+ " << b[j] << endl; j++; }
    }
    while (i < n) cout << "- " << a[i++] << endl;
    while (j < m) cout << "+ " << b[j++] << endl;
    return 0;
}
```
:::

:::recap
- Git registra la storia in commit; i branch permettono di lavorare in parallelo.
- Si versionano i sorgenti, non gli artefatti di build (.gitignore).
- Pull request + CI + code review sono il flusso standard nei team.
- Uno stile condiviso e le C++ Core Guidelines rendono il codice leggibile da tutti.
:::
