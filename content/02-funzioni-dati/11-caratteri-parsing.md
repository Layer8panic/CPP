---
title: Caratteri, codici e string_view
goal: Classificare e trasformare caratteri, capire ASCII e analizzare testo senza copie.
minutes: 20
---

## I caratteri sono numeri
Ogni `char` è in realtà un piccolo **numero intero**: il suo codice nella tabella **ASCII**. `'A'` vale 65, `'a'` vale 97, `'0'` vale 48. Per questo puoi fare aritmetica con i caratteri:

```cpp run
#include <iostream>
using namespace std;

int main() {
    char c = 'C';
    cout << int(c) << endl;          // 67
    cout << char(c + 2) << endl;     // E
    char cifra = '7';
    int valore = cifra - '0';        // da carattere a numero
    cout << valore * 2 << endl;
    for (char x = 'a'; x <= 'e'; x++) cout << x;
    cout << endl;
    return 0;
}
```

```output
67
E
14
abcde
```

> Trucco classico: `c - '0'` converte una cifra carattere nel suo valore; `c - 'a'` dà la posizione di una lettera minuscola nell'alfabeto (0 per 'a', 25 per 'z').

:::quiz
? Quanto vale `'5' - '0' + 1`?
+ 6
- '6'
  ! Il risultato è un int (6), non il carattere '6'.
- 54
> '5' − '0' = 5, più 1 fa 6.
:::

## La libreria <cctype>
Per classificare i caratteri non serve ricordare i codici: `<cctype>` offre funzioni pronte.

| Funzione | Vero se il carattere è… |
|---|---|
| `isdigit(c)` | una cifra 0–9 |
| `isalpha(c)` | una lettera |
| `isalnum(c)` | lettera o cifra |
| `isspace(c)` | spazio, tab, a capo |
| `isupper(c)` / `islower(c)` | maiuscola / minuscola |
| `toupper(c)` / `tolower(c)` | (convertono) |

>! Prima di passare un `char` a queste funzioni convertilo in `unsigned char`: `isalpha(static_cast<unsigned char>(c))`. Con caratteri accentati (valori negativi) altrimenti il comportamento è indefinito.

## string_view: guardare senza copiare
`std::string_view` (header `<string_view>`, C++17) è una **finestra** su un testo che esiste già: un puntatore e una lunghezza. Non possiede i caratteri e non li copia, quindi è velocissima da creare e passare. È il tipo ideale per i parametri di funzioni che **leggono** testo:

```cpp run
#include <iostream>
#include <string_view>
using namespace std;

int conta_cifre(string_view s) {
    int n = 0;
    for (char c : s) if (c >= '0' && c <= '9') n++;
    return n;
}

int main() {
    string_view sv = "Codice: AB-2024-77";
    cout << conta_cifre(sv) << endl;
    cout << sv.substr(8, 2) << endl;      // nessuna copia: è solo una vista
    sv.remove_prefix(8);
    cout << sv << endl;
    return 0;
}
```

```output
6
AB
AB-2024-77
```

>! Una `string_view` non deve **sopravvivere** al testo che guarda. Mai restituire una `string_view` su una `string` locale: quando la funzione finisce, la stringa viene distrutta e la vista punta al nulla.

:::quiz
? Quando conviene usare `string_view` come parametro?
+ Quando la funzione deve solo leggere il testo
- Quando la funzione deve modificare il testo
  ! string_view è in sola lettura.
- Quando la funzione deve conservare il testo dopo la fine della chiamata
  ! La vista non possiede i dati: serve una string.
> È l'alternativa leggera a `const string&`, e accetta anche letterali e pezzi di stringhe senza copie.
:::

:::sfida
**Cifrario di Cesare.** Leggi un numero `k` (0–25) e poi una riga di testo. Sposta ogni **lettera** di `k` posizioni nell'alfabeto, ricominciando da capo dopo la z (`z` + 1 = `a`). Mantieni maiuscole e minuscole; gli altri caratteri restano uguali.

Scrivi la funzione `char sposta(char c, int k)`.

```cpp starter
#include <iostream>
#include <string>
using namespace std;

char sposta(char c, int k) {
    // lettere minuscole, maiuscole, altri caratteri
    return c;
}

int main() {
    int k;
    cin >> k;
    cin.ignore();             // salta l'a capo dopo il numero
    string riga;
    getline(cin, riga);
    for (char c : riga) cout << sposta(c, k);
    cout << endl;
    return 0;
}
```

```test
3
Ciao, Zorro!
>>>
Fldr, Cruur!
```

```test
13
Hello World
>>>
Uryyb Jbeyq
```

```test
0
abc 123
>>>
abc 123
```

hint: Per una minuscola: `return 'a' + (c - 'a' + k) % 26;`
hint: Stessa formula con 'A' per le maiuscole; per gli altri caratteri restituisci c.

```cpp solution
#include <iostream>
#include <string>
using namespace std;

char sposta(char c, int k) {
    if (c >= 'a' && c <= 'z') return 'a' + (c - 'a' + k) % 26;
    if (c >= 'A' && c <= 'Z') return 'A' + (c - 'A' + k) % 26;
    return c;
}

int main() {
    int k;
    cin >> k;
    cin.ignore();
    string riga;
    getline(cin, riga);
    for (char c : riga) cout << sposta(c, k);
    cout << endl;
    return 0;
}
```
:::

:::recap
- Un `char` è un numero (codice ASCII): si possono fare calcoli con i caratteri.
- `c - '0'` e `c - 'a'` sono trucchi classici di conversione.
- `<cctype>` classifica e converte caratteri (passa un `unsigned char`).
- `string_view` legge testo senza copiarlo, ma non deve sopravvivere al testo originale.
:::
