---
title: enum class: insiemi di valori con nome
goal: Rappresentare stati e categorie con enum class sicure e usarle con switch.
minutes: 20
---

## Basta numeri magici
Un semaforo è rosso, giallo o verde. Potresti usare un `int` (0, 1, 2), ma che cosa significa `stato = 2`? E chi ti impedisce di scrivere `stato = 17`? Un'**enumerazione** definisce un tipo con un insieme **chiuso** di valori con nome:

```cpp run
#include <iostream>
using namespace std;

enum class Colore { Rosso, Giallo, Verde };

Colore successivo(Colore c) {
    switch (c) {
        case Colore::Rosso:  return Colore::Verde;
        case Colore::Verde:  return Colore::Giallo;
        case Colore::Giallo: return Colore::Rosso;
    }
    return Colore::Rosso;   // mai raggiunto, ma evita l'avviso
}

const char* nome(Colore c) {
    switch (c) {
        case Colore::Rosso:  return "rosso";
        case Colore::Giallo: return "giallo";
        case Colore::Verde:  return "verde";
    }
    return "?";
}

int main() {
    Colore s = Colore::Rosso;
    for (int i = 0; i < 4; i++) {
        cout << nome(s) << endl;
        s = successivo(s);
    }
    return 0;
}
```

```output
rosso
verde
giallo
rosso
```

- I valori si scrivono con il prefisso: `Colore::Rosso`. Così nomi uguali in enum diverse non entrano in conflitto.
- Un `enum class` **non si converte** automaticamente in `int`: `int x = Colore::Rosso;` non compila. Se serve, `static_cast<int>(c)`.
- Con `-Wall`, g++ avvisa se uno `switch` su un'enum **dimentica un caso**: un aiuto prezioso quando aggiungi un valore.

:::quiz
? Perché `enum class` è preferibile a una costante `int`?
- Occupa meno memoria
+ Il tipo accetta solo i valori elencati e il compilatore controlla gli switch
- È più veloce da confrontare
> La sicurezza dei tipi impedisce valori assurdi e confusioni tra categorie diverse.
:::

## enum class dentro le classi
Le enumerazioni sono perfette per lo **stato** di un oggetto. Una macchina a stati semplice: un ordine passa da `Creato` a `Pagato` a `Spedito`, e certe transizioni non sono ammesse.

```cpp run
#include <iostream>
using namespace std;

class Ordine {
public:
    enum class Stato { Creato, Pagato, Spedito, Annullato };
    bool paga()    { return passa(Stato::Creato, Stato::Pagato); }
    bool spedisci(){ return passa(Stato::Pagato, Stato::Spedito); }
    bool annulla() {
        if (stato == Stato::Spedito) return false;
        stato = Stato::Annullato; return true;
    }
    Stato getStato() const { return stato; }
private:
    bool passa(Stato da, Stato a) { if (stato != da) return false; stato = a; return true; }
    Stato stato = Stato::Creato;
};

int main() {
    Ordine o;
    cout << boolalpha << o.spedisci() << " " << o.paga() << " " << o.spedisci() << " " << o.annulla() << endl;
    cout << (o.getStato() == Ordine::Stato::Spedito) << endl;
    return 0;
}
```

```output
false true true false
true
```

> Dichiarare l'enum dentro la classe (`Ordine::Stato`) chiarisce a chi appartiene. Puoi anche scegliere il tipo sottostante per risparmiare memoria: `enum class Stato : unsigned char { ... };`.

:::quiz
? Con l'enum `Ordine::Stato`, che cosa restituisce `paga()` chiamato due volte di fila?
- true e true
+ true e poi false
- false e poi true
> La seconda volta lo stato è già Pagato, non Creato: la transizione viene rifiutata.
:::

:::sfida
Scrivi un piccolo **distributore automatico** con `enum class Moneta { Cent50, Euro1, Euro2 };` e la funzione `int valore(Moneta m)` che restituisce il valore in centesimi.

Il programma legge parole `50`, `1`, `2` (convertite in `Moneta` con una funzione `Moneta da_testo(const string&)`) fino alla fine dell'input. Una bibita costa **150 centesimi**: ogni volta che il credito raggiunge o supera 150 stampa `Bibita! Resto: R` (in centesimi) e azzera il credito. Alla fine stampa `Credito: C`.

```cpp starter
#include <iostream>
#include <string>
using namespace std;

enum class Moneta { Cent50, Euro1, Euro2 };

// scrivi valore() e da_testo()

int main() {
    string s;
    int credito = 0;
    while (cin >> s) {
        // aggiorna il credito
    }
    cout << "Credito: " << credito << endl;
    return 0;
}
```

```test
50
1
2
50
>>>
Bibita! Resto: 0
Bibita! Resto: 50
Credito: 50
```

```test
50
50
50
1
>>>
Bibita! Resto: 0
Credito: 100
```

```test
1
2
>>>
Bibita! Resto: 150
Credito: 0
```

hint: `int valore(Moneta m) { switch (m) { case Moneta::Cent50: return 50; case Moneta::Euro1: return 100; case Moneta::Euro2: return 200; } return 0; }`
hint: Nel ciclo: `credito += valore(da_testo(s)); if (credito >= 150) { cout << "Bibita! Resto: " << credito - 150 << endl; credito = 0; }`

```cpp solution
#include <iostream>
#include <string>
using namespace std;

enum class Moneta { Cent50, Euro1, Euro2 };

int valore(Moneta m) {
    switch (m) {
        case Moneta::Cent50: return 50;
        case Moneta::Euro1: return 100;
        case Moneta::Euro2: return 200;
    }
    return 0;
}

Moneta da_testo(const string& s) {
    if (s == "50") return Moneta::Cent50;
    if (s == "1") return Moneta::Euro1;
    return Moneta::Euro2;
}

int main() {
    string s;
    int credito = 0;
    while (cin >> s) {
        credito += valore(da_testo(s));
        if (credito >= 150) {
            cout << "Bibita! Resto: " << credito - 150 << endl;
            credito = 0;
        }
    }
    cout << "Credito: " << credito << endl;
    return 0;
}
```
:::

:::recap
- `enum class` definisce un tipo con un insieme chiuso di valori con nome.
- I valori si scrivono con il prefisso `Tipo::Valore` e non si convertono implicitamente in int.
- Con `switch` e `-Wall` il compilatore segnala i casi dimenticati.
- Le enum sono ideali per gli stati degli oggetti (macchine a stati).
:::
