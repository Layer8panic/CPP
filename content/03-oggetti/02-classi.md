---
title: Classi e incapsulamento
goal: Proteggere i dati con private e offrire un'interfaccia sicura con metodi public.
minutes: 20
---

## Il problema dei dati scoperti
Immagina una struct `Conto` con un campo `saldo`. Chiunque può scrivere `c.saldo = -1000000;`. Niente impedisce stati assurdi. Le **classi** risolvono il problema con l'**incapsulamento**: i dati restano **privati** e si modificano solo attraverso **metodi** (funzioni membro) che controllano le regole.

```cpp run
#include <iostream>
#include <string>
using namespace std;

class Conto {
public:                                   // interfaccia: accessibile a tutti
    void deposita(double importo) {
        if (importo > 0) saldo += importo;
    }
    bool preleva(double importo) {
        if (importo <= 0 || importo > saldo) return false;
        saldo -= importo;
        return true;
    }
    double getSaldo() const { return saldo; }   // const: non modifica l'oggetto
private:                                  // dettagli interni: solo i metodi della classe
    double saldo = 0;
};

int main() {
    Conto c;
    c.deposita(100);
    cout << boolalpha << c.preleva(30) << endl;
    cout << c.preleva(500) << endl;        // rifiutato: saldo insufficiente
    cout << c.getSaldo() << endl;
    // c.saldo = 1e9;                       // errore: 'saldo' is private
    return 0;
}
```

```output
true
false
70
```

- `public:` elenca ciò che gli altri possono usare; `private:` ciò che solo la classe stessa vede.
- Un **metodo** è una funzione definita dentro la classe: ha accesso diretto ai membri (qui `saldo`).
- `const` dopo le parentesi dichiara che il metodo **non modifica** l'oggetto. Approfondiremo nella lezione 5.

:::quiz
? Qual è l'unica differenza tecnica tra `struct` e `class` in C++?
- Le struct non possono avere metodi
  ! Possono averli eccome.
+ In una struct i membri sono public per default, in una class private
- Le class sono più veloci
> Per convenzione si usa struct per semplici aggregati di dati e class quando ci sono regole da proteggere.
:::

## Invarianti: le regole che l'oggetto garantisce
Un'**invariante** è una proprietà sempre vera per ogni oggetto della classe. Per `Conto`: *il saldo non è mai negativo*. Poiché `saldo` è privato e tutti i metodi rispettano la regola, l'invariante è **garantita**: nessun codice esterno può violarla.

È il cuore della programmazione a oggetti: chi usa la classe non deve conoscerne i dettagli (come è memorizzato il saldo) ma solo la sua **interfaccia** (che cosa si può chiedere). Se un giorno cambi l'implementazione interna, il resto del programma non se ne accorge.

> Convenzioni di stile comuni: nomi delle classi con l'iniziale maiuscola (`Conto`), metodi e variabili in minuscolo. Alcuni progetti marcano i membri privati con un suffisso: `saldo_`.

:::quiz
? Perché `getSaldo()` è meglio di rendere `saldo` pubblico?
- È più veloce
+ Permette di leggere il saldo senza poterlo modificare dall'esterno
- Il C++ non permette di leggere membri pubblici
> Il getter espone il dato in sola lettura: l'invariante resta protetta.
:::

:::sfida
Scrivi la classe `Termostato` con:

- un membro privato `temperatura` (double, inizialmente 20);
- `void imposta(double t)`: accetta solo valori tra 5 e 30 compresi, altrimenti ignora;
- `void alza()` e `void abbassa()`: cambiano la temperatura di 0.5 rispettando gli stessi limiti;
- `double getTemperatura() const`.

Il programma legge comandi (`imposta 22`, `alza`, `abbassa`) fino alla fine dell'input e alla fine stampa la temperatura.

```cpp starter
#include <iostream>
#include <string>
using namespace std;

// scrivi la classe Termostato

int main() {
    Termostato t;
    string cmd;
    while (cin >> cmd) {
        if (cmd == "imposta") { double v; cin >> v; t.imposta(v); }
        else if (cmd == "alza") t.alza();
        else if (cmd == "abbassa") t.abbassa();
    }
    cout << t.getTemperatura() << endl;
    return 0;
}
```

```test
imposta 22
alza
alza
abbassa
>>>
22.5
```

```test
imposta 40
abbassa
>>>
19.5
```

```test
imposta 30
alza
>>>
30
```

hint: `void alza() { imposta(temperatura + 0.5); }` riusa i controlli di `imposta`.
hint: In `imposta`: `if (t >= 5 && t <= 30) temperatura = t;`

```cpp solution
#include <iostream>
#include <string>
using namespace std;

class Termostato {
public:
    void imposta(double t) {
        if (t >= 5 && t <= 30) temperatura = t;
    }
    void alza() { imposta(temperatura + 0.5); }
    void abbassa() { imposta(temperatura - 0.5); }
    double getTemperatura() const { return temperatura; }
private:
    double temperatura = 20;
};

int main() {
    Termostato t;
    string cmd;
    while (cin >> cmd) {
        if (cmd == "imposta") { double v; cin >> v; t.imposta(v); }
        else if (cmd == "alza") t.alza();
        else if (cmd == "abbassa") t.abbassa();
    }
    cout << t.getTemperatura() << endl;
    return 0;
}
```
:::

:::recap
- Una classe unisce dati e metodi; `private` protegge i dati, `public` definisce l'interfaccia.
- struct e class differiscono solo per l'accesso predefinito.
- L'incapsulamento garantisce le invarianti: nessuno può mettere l'oggetto in uno stato non valido.
- I getter `const` permettono di leggere senza modificare.
:::
