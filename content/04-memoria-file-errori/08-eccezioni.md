---
title: Eccezioni: try, catch, throw
goal: Segnalare e gestire errori con le eccezioni, separando il caso normale da quello eccezionale.
minutes: 20
---

## Quando qualcosa va storto
Una funzione `converti(testo)` riceve "abc" invece di un numero. Che cosa deve restituire? Qualunque numero potrebbe essere un risultato valido. Le **eccezioni** permettono di **interrompere** il flusso normale e passare il problema a chi è in grado di gestirlo:

```cpp run
#include <iostream>
#include <stdexcept>
#include <string>
using namespace std;

double dividi(double a, double b) {
    if (b == 0) throw invalid_argument("divisione per zero");   // lancia
    return a / b;
}

int main() {
    try {
        cout << dividi(10, 4) << endl;
        cout << dividi(1, 0) << endl;          // lancia: il resto del try viene saltato
        cout << "questa riga non viene eseguita" << endl;
    } catch (const invalid_argument& e) {      // cattura
        cout << "Errore: " << e.what() << endl;
    }
    cout << "Il programma continua" << endl;
    return 0;
}
```

```output
2.5
Errore: divisione per zero
Il programma continua
```

- `throw` lancia un oggetto eccezione; l'esecuzione salta al `catch` compatibile più vicino, risalendo anche attraverso più chiamate di funzione.
- Si cattura **per riferimento const**: `catch (const Tipo& e)`.
- `e.what()` restituisce il messaggio.
- Se nessuno cattura l'eccezione, il programma termina (`std::terminate`).

:::quiz
? Che cosa succede alle istruzioni del blocco try dopo quella che lancia l'eccezione?
- Vengono eseguite dopo il catch
+ Vengono saltate
- Vengono eseguite normalmente
> Il controllo passa subito al catch; poi prosegue dopo l'intero blocco try/catch.
:::

## La gerarchia delle eccezioni standard
La libreria standard (header `<stdexcept>`) ha una gerarchia di classi, tutte derivate da `std::exception`:

| Classe | Uso tipico |
|---|---|
| `logic_error` → `invalid_argument`, `out_of_range`, `domain_error` | errori di logica, argomenti non validi |
| `runtime_error` → `overflow_error`, `range_error` | errori rilevabili solo durante l'esecuzione |
| `bad_alloc` | memoria esaurita (lanciata da `new`) |

Molte funzioni della libreria lanciano eccezioni: `v.at(i)` lancia `out_of_range`, `stoi("abc")` lancia `invalid_argument`. Si possono avere più `catch`, dal più **specifico** al più **generico**:

```cpp run
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>
using namespace std;

int main() {
    vector<string> input = {"1", "abc", "7", "99999999999"};
    vector<int> v = {10, 20, 30};
    for (const string& s : input) {
        try {
            int n = stoi(s);
            int valore = v.at(n);             // calcolo prima di stampare
            cout << "elemento " << n << ": " << valore << endl;
        } catch (const invalid_argument&) {
            cout << s << " non è un numero" << endl;
        } catch (const out_of_range& e) {      // sia v.at sia stoi (numero troppo grande)
            cout << s << " fuori intervallo" << endl;
        } catch (const exception& e) {         // qualsiasi altra eccezione standard
            cout << "errore: " << e.what() << endl;
        }
    }
    return 0;
}
```

```output
elemento 1: 20
abc non è un numero
7 fuori intervallo
99999999999 fuori intervallo
```

>! Le eccezioni sono per gli errori **eccezionali**, non per il controllo di flusso normale. Lanciare un'eccezione è lento (microsecondi), mentre il percorso senza eccezioni è praticamente gratuito.

:::quiz
? In quale ordine vanno scritti i catch?
+ Dal tipo più specifico al più generico
- Dal più generico al più specifico
- L'ordine non conta
> I catch vengono provati in ordine: un `catch (const exception&)` in cima catturerebbe tutto.
:::

## Eccezioni e RAII
Mentre un'eccezione risale le funzioni, tutti gli oggetti locali incontrati vengono **distrutti** (*stack unwinding*). Grazie a RAII, file, memoria e lock vengono rilasciati correttamente anche in caso di errore. È il motivo per cui in C++ eccezioni e RAII vanno sempre insieme.

:::sfida
Scrivi la funzione `int leggi_eta(const string& s)` che:

- converte s in intero con `stoi` (che lancia `invalid_argument` se non è un numero);
- lancia `out_of_range("eta non valida")` se il numero è minore di 0 o maggiore di 130.

Il programma legge parole fino alla fine e per ognuna stampa `ok N`, `non numerica: S` oppure `fuori limiti: S`. Alla fine stampa quante età valide ha letto.

```cpp starter
#include <iostream>
#include <stdexcept>
#include <string>
using namespace std;

int leggi_eta(const string& s) {
    return 0;
}

int main() {
    string s;
    int valide = 0;
    while (cin >> s) {
        // try / catch
    }
    cout << "Valide: " << valide << endl;
    return 0;
}
```

```test
25
abc
-3
130
200
>>>
ok 25
non numerica: abc
fuori limiti: -3
ok 130
fuori limiti: 200
Valide: 2
```

```test
x1
>>>
non numerica: x1
Valide: 0
```

hint: `int n = stoi(s); if (n < 0 || n > 130) throw out_of_range("eta non valida"); return n;`
hint: Nel main: `try { int n = leggi_eta(s); cout << "ok " << n << endl; valide++; } catch (const invalid_argument&) {...} catch (const out_of_range&) {...}`

```cpp solution
#include <iostream>
#include <stdexcept>
#include <string>
using namespace std;

int leggi_eta(const string& s) {
    int n = stoi(s);
    if (n < 0 || n > 130) throw out_of_range("eta non valida");
    return n;
}

int main() {
    string s;
    int valide = 0;
    while (cin >> s) {
        try {
            int n = leggi_eta(s);
            cout << "ok " << n << endl;
            valide++;
        } catch (const invalid_argument&) {
            cout << "non numerica: " << s << endl;
        } catch (const out_of_range&) {
            cout << "fuori limiti: " << s << endl;
        }
    }
    cout << "Valide: " << valide << endl;
    return 0;
}
```
:::

:::recap
- `throw` lancia un'eccezione, `try`/`catch` la gestisce; si cattura per `const&`.
- Le eccezioni standard derivano da `std::exception`; `what()` dà il messaggio.
- I catch vanno dal più specifico al più generico.
- Durante lo stack unwinding gli oggetti locali vengono distrutti: RAII garantisce la pulizia.
:::
