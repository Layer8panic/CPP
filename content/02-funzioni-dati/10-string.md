---
title: Le stringhe in profondità
goal: Usare i metodi di std::string per cercare, estrarre e modificare testo.
minutes: 20
---

## Una stringa è una sequenza di caratteri
Una `std::string` si comporta come un `vector<char>` con superpoteri: ha una lunghezza, si accede ai singoli caratteri con `[i]`, si scorre con il range-for… e offre molti metodi per il testo.

```cpp run
#include <iostream>
#include <string>
using namespace std;

int main() {
    string s = "Programmare";
    cout << s.size() << endl;          // 11
    cout << s[0] << s.back() << endl;  // P e
    s[0] = 'p';                        // le stringhe sono modificabili
    s += " in C++";                    // concatenazione
    cout << s << endl;
    int vocali = 0;
    for (char c : s)
        if (c == 'a' || c == 'e' || c == 'i' || c == 'o' || c == 'u') vocali++;
    cout << "Vocali: " << vocali << endl;
    return 0;
}
```

```output
11
Pe
programmare in C++
Vocali: 5
```

## Cercare ed estrarre
| Metodo | Che cosa fa | Esempio con `s = "ciao mondo"` |
|---|---|---|
| `s.find(x)` | posizione della prima occorrenza, o `string::npos` | `s.find("mondo")` → 5 |
| `s.substr(pos, n)` | sottostringa di n caratteri da pos | `s.substr(0, 4)` → `"ciao"` |
| `s.insert(pos, t)` | inserisce t in pos | |
| `s.erase(pos, n)` | cancella n caratteri | |
| `s.replace(pos, n, t)` | sostituisce n caratteri con t | |
| `s.starts_with(t)` / `ends_with` | inizia/finisce con t (C++20) | `s.ends_with("do")` → true |
| `s.contains(t)` | contiene t (C++23) | |

```cpp run
#include <iostream>
#include <string>
using namespace std;

int main() {
    string email = "ada.lovelace@esempio.it";
    size_t chiocciola = email.find('@');
    if (chiocciola != string::npos) {
        cout << "Utente: " << email.substr(0, chiocciola) << endl;
        cout << "Dominio: " << email.substr(chiocciola + 1) << endl;
    }
    cout << boolalpha << email.ends_with(".it") << endl;
    return 0;
}
```

```output
Utente: ada.lovelace
Dominio: esempio.it
true
```

>! `find` restituisce `string::npos` (un numero enorme) quando non trova nulla. Controllalo **sempre** prima di usare la posizione, altrimenti `substr` lancerà un'eccezione o otterrai risultati assurdi.

:::quiz
? Che cosa restituisce `string("banana").find("na")`?
- 4
  ! find trova la PRIMA occorrenza.
+ 2
- 1
> b-a-n-a: "na" inizia all'indice 2. Per le occorrenze successive si usa `find("na", 3)`.
:::

## Confronti e conversioni
- Le stringhe si confrontano con `==`, `!=`, `<`, `>`: l'ordine è **lessicografico** (come nel dizionario, ma le maiuscole vengono prima delle minuscole).
- Da numero a testo: `to_string(42)` → `"42"`.
- Da testo a numero: `stoi("42")` → 42, `stod("3.5")` → 3.5.
- `getline(cin, s)` legge un'intera riga, spazi compresi.

:::quiz
? Qual è il valore di `string("Zebra") < string("ape")`?
+ true
- false
> Il confronto usa i codici dei caratteri: tutte le maiuscole (A–Z) vengono prima delle minuscole, quindi 'Z' < 'a'.
:::

:::sfida
Leggi una riga di testo con `getline`. Stampa:

1. il numero di **parole** (sequenze separate da uno o più spazi);
2. la riga con ogni parola **capitalizzata** (prima lettera maiuscola, le altre invariate);
3. `Palindromo: si` se la riga, togliendo gli spazi, si legge uguale al contrario (maiuscole/minuscole contano), altrimenti `Palindromo: no`.

Esempio con input `i topi non avevano nipoti`:

```output
Parole: 5
I Topi Non Avevano Nipoti
Palindromo: si
```

```cpp starter
#include <iostream>
#include <string>
#include <cctype>
using namespace std;

int main() {
    string riga;
    getline(cin, riga);
    // completa qui
    return 0;
}
```

```test
i topi non avevano nipoti
>>>
Parole: 5
I Topi Non Avevano Nipoti
Palindromo: si
```

```test
ciao  mondo bello
>>>
Parole: 3
Ciao  Mondo Bello
Palindromo: no
```

hint: Una parola inizia in posizione i se `riga[i] != ' '` e (i == 0 oppure `riga[i-1] == ' '`): in quel punto conta e usa `toupper`.
hint: Per il palindromo costruisci una stringa senza spazi e confrontala con la sua copia rovesciata `string(t.rbegin(), t.rend())`.

```cpp solution
#include <iostream>
#include <string>
#include <cctype>
using namespace std;

int main() {
    string riga;
    getline(cin, riga);
    int parole = 0;
    string cap = riga;
    for (size_t i = 0; i < cap.size(); i++) {
        if (cap[i] != ' ' && (i == 0 || cap[i - 1] == ' ')) {
            parole++;
            cap[i] = toupper(static_cast<unsigned char>(cap[i]));
        }
    }
    string t;
    for (char c : riga) if (c != ' ') t += c;
    string rov(t.rbegin(), t.rend());
    cout << "Parole: " << parole << endl;
    cout << cap << endl;
    cout << "Palindromo: " << (t == rov ? "si" : "no") << endl;
    return 0;
}
```
:::

:::recap
- `string` si usa come un elenco di `char`: `size()`, `[i]`, range-for, `+=`.
- `find`, `substr`, `insert`, `erase`, `replace` coprono quasi ogni manipolazione.
- Controlla sempre `string::npos` dopo una ricerca.
- `to_string`, `stoi`, `stod` convertono tra testo e numeri; `getline` legge righe intere.
:::
