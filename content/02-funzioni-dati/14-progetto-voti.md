---
title: Progetto: il registro di classe
goal: Progettare un programma completo dividendolo in funzioni, con vector e stringhe.
minutes: 20
---

## Progettare prima di scrivere
In un progetto vero non si parte dal codice ma dal **problema**. Il nostro registro riceve righe come:

```text
Rossi 7 8 6
Bianchi 9 10
Verdi 5 4 6 5
```

e deve stampare, per ogni studente, la media e l'esito, e alla fine il migliore della classe.

Dividiamo il lavoro in **funzioni piccole**, ognuna con un solo compito:

| Funzione | Compito |
|---|---|
| `media(const vector<int>&)` | calcola la media dei voti |
| `esito(double)` | restituisce "promosso" o "rimandato" |
| `stampa_riga(...)` | formatta l'output di uno studente |
| `main` | legge i dati e coordina |

Questo approccio si chiama **top-down**: scomponi il problema finché ogni pezzo è semplice.

## Leggere riga per riga
Per leggere un nome seguito da un numero variabile di voti, leggiamo una riga intera con `getline` e la analizziamo con un `istringstream` (header `<sstream>`): uno "stream" che legge da una stringa invece che dalla tastiera. Lo studierai a fondo nel Corso 4.

```cpp run stdin="Rossi 7 8 6\nBianchi 9 10"
#include <iostream>
#include <sstream>
#include <string>
#include <vector>
using namespace std;

int main() {
    string riga;
    while (getline(cin, riga)) {
        istringstream in(riga);
        string nome;
        in >> nome;
        vector<int> voti;
        int v;
        while (in >> v) voti.push_back(v);
        cout << nome << " ha " << voti.size() << " voti" << endl;
    }
    return 0;
}
```

```output
Rossi ha 3 voti
Bianchi ha 2 voti
```

## Formattare i numeri
Per stampare la media con **due decimali** si usano i manipolatori di `<iomanip>`, già visti nel Corso 1: `fixed` e `setprecision(2)`.

```cpp
cout << fixed << setprecision(2) << 7.0 << endl;   // 7.00
```

:::quiz
? Perché conviene dividere il registro in più funzioni invece di scrivere tutto in main?
- Perché il programma diventa più veloce
  ! La velocità è praticamente la stessa.
+ Perché ogni pezzo si capisce, si prova e si corregge da solo
- Perché il C++ lo impone
> Funzioni piccole con un solo compito sono più facili da leggere, testare e riusare.
:::

:::sfida
Completa il registro. Per ogni riga di input (`Cognome voto voto ...`) stampa:

```text
Cognome: media X.XX - promosso
```

(promosso se la media è almeno 6, altrimenti `rimandato`; media con due decimali). Alla fine stampa `Migliore: Cognome` (lo studente con la media più alta; in caso di parità il primo).

```cpp starter
#include <iostream>
#include <iomanip>
#include <sstream>
#include <string>
#include <vector>
using namespace std;

double media(const vector<int>& voti) {
    return 0;
}

string esito(double m) {
    return "";
}

int main() {
    string riga;
    string migliore;
    double media_migliore = -1;
    cout << fixed << setprecision(2);
    while (getline(cin, riga)) {
        // leggi nome e voti, stampa la riga, aggiorna il migliore
    }
    cout << "Migliore: " << migliore << endl;
    return 0;
}
```

```test
Rossi 7 8 6
Bianchi 9 10
Verdi 5 4 6 5
>>>
Rossi: media 7.00 - promosso
Bianchi: media 9.50 - promosso
Verdi: media 5.00 - rimandato
Migliore: Bianchi
```

```test
Neri 6
Gialli 6
>>>
Neri: media 6.00 - promosso
Gialli: media 6.00 - promosso
Migliore: Neri
```

hint: In `media` somma in un double e dividi per `voti.size()` (se il vector è vuoto restituisci 0).
hint: Nel ciclo: `istringstream in(riga); string nome; in >> nome; vector<int> voti; int v; while (in >> v) voti.push_back(v);` poi `double m = media(voti);`

```cpp solution
#include <iostream>
#include <iomanip>
#include <sstream>
#include <string>
#include <vector>
using namespace std;

double media(const vector<int>& voti) {
    if (voti.empty()) return 0;
    double s = 0;
    for (int v : voti) s += v;
    return s / voti.size();
}

string esito(double m) {
    return m >= 6 ? "promosso" : "rimandato";
}

int main() {
    string riga;
    string migliore;
    double media_migliore = -1;
    cout << fixed << setprecision(2);
    while (getline(cin, riga)) {
        istringstream in(riga);
        string nome;
        if (!(in >> nome)) continue;
        vector<int> voti;
        int v;
        while (in >> v) voti.push_back(v);
        double m = media(voti);
        cout << nome << ": media " << m << " - " << esito(m) << endl;
        if (m > media_migliore) { media_migliore = m; migliore = nome; }
    }
    cout << "Migliore: " << migliore << endl;
    return 0;
}
```
:::

:::recap
- Si progetta top-down: si scompone il problema in funzioni con un solo compito.
- `getline` + `istringstream` leggono righe con un numero variabile di dati.
- `fixed` e `setprecision` controllano i decimali.
- Hai completato il Corso 2: funzioni, collezioni, testi e ricorsione sono i tuoi attrezzi.
:::
