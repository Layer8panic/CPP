---
title: Costruttori
goal: Garantire che ogni oggetto nasca valido, con costruttori e liste di inizializzazione.
minutes: 20
---

## Nascere già validi
Un **costruttore** è un metodo speciale che viene eseguito **automaticamente** quando un oggetto viene creato. Ha lo stesso nome della classe e nessun tipo di ritorno. Il suo compito è dare all'oggetto uno stato iniziale **valido**.

```cpp run
#include <iostream>
#include <string>
using namespace std;

class Frazione {
public:
    Frazione(int n, int d) : num(n), den(d) {      // lista di inizializzazione
        if (den == 0) den = 1;                      // difesa dell'invariante
        if (den < 0) { num = -num; den = -den; }
    }
    Frazione(int n) : Frazione(n, 1) {}             // costruttore delegante
    void stampa() const { cout << num << "/" << den << endl; }
private:
    int num, den;
};

int main() {
    Frazione a(3, 4);
    Frazione b{5, -2};
    Frazione c = 7;          // usa Frazione(int)
    a.stampa(); b.stampa(); c.stampa();
    // Frazione d;           // errore: non esiste un costruttore senza argomenti
    return 0;
}
```

```output
3/4
-5/2
7/1
```

- La **lista di inizializzazione** (`: num(n), den(d)`) inizializza i membri **prima** che inizi il corpo: è il modo corretto (ed è obbligatorio per membri `const` e riferimenti).
- Si possono avere più costruttori (overloading); uno può **delegare** a un altro.
- Se scrivi almeno un costruttore, il compilatore non genera più quello senza argomenti.

:::quiz
? Quando viene eseguito il costruttore?
- Quando si chiama esplicitamente `oggetto.Frazione()`
+ Automaticamente ogni volta che un oggetto viene creato
- Solo per gli oggetti creati con new
> È la garanzia del linguaggio: nessun oggetto esiste senza essere passato da un costruttore.
:::

## Costruttore di default ed explicit
Il **costruttore di default** è quello senza argomenti. Si può chiedere al compilatore di generarlo con `= default`, combinandolo con i valori predefiniti dei membri:

```cpp
class Contatore {
public:
    Contatore() = default;            // usa i valori predefiniti sotto
    explicit Contatore(int start) : valore(start) {}
private:
    int valore = 0;
};
```

La parola `explicit` vieta le **conversioni implicite**: con il costruttore della `Frazione` sopra, `Frazione c = 7;` era permesso. A volte è comodo, spesso è fonte di bug (immagina una funzione `f(Frazione)` chiamata per sbaglio con `f(42)`). Regola pratica: **i costruttori con un solo argomento sono `explicit`**, salvo ottime ragioni.

>! Attenzione all'ordine: i membri vengono inizializzati nell'ordine in cui sono **dichiarati nella classe**, non in quello della lista di inizializzazione. g++ con `-Wall` avvisa se i due ordini non coincidono.

:::quiz
? Con `explicit Contatore(int start)`, quale riga NON compila?
- `Contatore a(5);`
- `Contatore b{5};`
+ `Contatore c = 5;`
> `= 5` richiede una conversione implicita da int a Contatore, che explicit vieta.
:::

:::sfida
Scrivi la classe `Orario` che rappresenta un'ora del giorno:

- costruttore `Orario(int h, int m)` che **normalizza** i valori: i minuti oltre 59 diventano ore, le ore vanno modulo 24 (es. `Orario(23, 75)` → 00:15);
- costruttore di default che rappresenta 00:00;
- `void aggiungi(int minuti)`;
- `void stampa() const` che stampa nel formato `HH:MM` con due cifre.

Il programma legge `h m k` e stampa l'orario normalizzato e poi lo stesso dopo aver aggiunto `k` minuti.

```cpp starter
#include <iostream>
#include <iomanip>
using namespace std;

// scrivi la classe Orario

int main() {
    int h, m, k;
    cin >> h >> m >> k;
    Orario o(h, m);
    o.stampa();
    o.aggiungi(k);
    o.stampa();
    Orario mezzanotte;
    mezzanotte.stampa();
    return 0;
}
```

```test
23 75 30
>>>
00:15
00:45
00:00
```

```test
9 5 1440
>>>
09:05
09:05
00:00
```

```test
10 30 95
>>>
10:30
12:05
00:00
```

hint: Memorizza un solo membro: i minuti dalla mezzanotte, `int tot = 0;`. Normalizza con `tot = ((h * 60 + m) % 1440 + 1440) % 1440;`
hint: Stampa con `cout << setw(2) << setfill('0') << tot / 60 << ":" << setw(2) << tot % 60 << endl;`

```cpp solution
#include <iostream>
#include <iomanip>
using namespace std;

class Orario {
public:
    Orario() = default;
    Orario(int h, int m) { imposta(h * 60 + m); }
    void aggiungi(int minuti) { imposta(tot + minuti); }
    void stampa() const {
        cout << setfill('0') << setw(2) << tot / 60 << ":" << setw(2) << tot % 60 << endl;
    }
private:
    void imposta(int minuti) { tot = (minuti % 1440 + 1440) % 1440; }
    int tot = 0;
};

int main() {
    int h, m, k;
    cin >> h >> m >> k;
    Orario o(h, m);
    o.stampa();
    o.aggiungi(k);
    o.stampa();
    Orario mezzanotte;
    mezzanotte.stampa();
    return 0;
}
```
:::

:::recap
- Il costruttore porta il nome della classe, non ha tipo di ritorno e viene chiamato automaticamente.
- Inizializza i membri con la lista di inizializzazione, nell'ordine di dichiarazione.
- `= default` genera il costruttore di default; i costruttori possono delegare.
- Rendi `explicit` i costruttori con un solo argomento.
:::
