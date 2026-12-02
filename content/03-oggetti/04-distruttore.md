---
title: Distruttore e ciclo di vita
goal: Sapere quando gli oggetti nascono e muoiono e usare il distruttore per fare pulizia.
minutes: 20
---

## Il distruttore
Se il costruttore prepara l'oggetto, il **distruttore** lo congeda. Si chiama `~NomeClasse()`, non ha parametri né tipo di ritorno e viene eseguito **automaticamente** quando l'oggetto smette di esistere.

```cpp run
#include <iostream>
#include <string>
using namespace std;

class Traccia {
public:
    explicit Traccia(string n) : nome(n) { cout << "+ " << nome << endl; }
    ~Traccia() { cout << "- " << nome << endl; }
private:
    string nome;
};

void funzione() {
    Traccia f("locale di funzione");
}

int main() {
    Traccia a("a");
    {
        Traccia b("b");
        Traccia c("c");
    }                         // qui muoiono c e b (ordine inverso!)
    funzione();
    cout << "fine main" << endl;
    return 0;
}                             // qui muore a
```

```output
+ a
+ b
+ c
- c
- b
+ locale di funzione
- locale di funzione
fine main
- a
```

Osserva bene:

- gli oggetti locali muoiono alla **fine del loro blocco**;
- vengono distrutti in **ordine inverso** rispetto alla creazione (come una pila di piatti);
- il distruttore viene chiamato **sempre**, anche se si esce dal blocco con `return`, `break` o un'eccezione.

:::quiz
? In che ordine vengono distrutti x, y, z creati in quest'ordine nello stesso blocco?
- x, y, z
+ z, y, x
- Dipende dal compilatore
> L'ordine di distruzione è garantito ed è l'inverso di quello di costruzione.
:::

## A che cosa serve
Il distruttore serve a **rilasciare risorse**: chiudere un file, liberare memoria, sbloccare un lucchetto, chiudere una connessione di rete. Poiché viene chiamato automaticamente e in modo garantito, non devi ricordarti di farlo tu: è il principio **RAII** (*Resource Acquisition Is Initialization*), forse l'idea più importante del C++. Lo approfondirai nel Corso 4.

Membri e distruttori: quando un oggetto muore, dopo il suo distruttore vengono distrutti automaticamente anche i suoi **membri** (in ordine inverso di dichiarazione). Per questo una classe che contiene solo `string`, `vector` e altri tipi della libreria standard **non ha bisogno di scrivere un distruttore**: ciascun membro sa pulire da sé.

> Gli oggetti nei vector muoiono quando il vector viene distrutto o quando li rimuovi; le variabili `static` e globali alla fine del programma.

:::quiz
? Una classe `Studente` ha come membri una `string` e un `vector<int>`. Deve scrivere un distruttore?
- Sì, per liberare la stringa
- Sì, per svuotare il vector
+ No: string e vector si puliscono da soli
> I membri vengono distrutti automaticamente e ciascuno rilascia le proprie risorse.
:::

:::sfida
Scrivi la classe `Cronometro` che simula la misura di una "sezione" del programma:

- il costruttore riceve un nome e stampa `[inizio NOME]`;
- il distruttore stampa `[fine NOME]`;
- aggiungi un **contatore statico** di quanti cronometri sono attivi in quel momento (`static int attivi;` dichiarato nella classe e definito fuori con `int Cronometro::attivi = 0;`), incrementato nel costruttore e decrementato nel distruttore, e un metodo statico `static int quanti()`.

Completa il `main` dato senza modificarlo.

```cpp starter
#include <iostream>
#include <string>
using namespace std;

// scrivi la classe Cronometro

int main() {
    Cronometro a("totale");
    for (int i = 1; i <= 2; i++) {
        Cronometro g("giro " + to_string(i));
        cout << "attivi: " << Cronometro::quanti() << endl;
    }
    cout << "attivi: " << Cronometro::quanti() << endl;
    return 0;
}
```

```test
[inizio totale]
[inizio giro 1]
attivi: 2
[fine giro 1]
[inizio giro 2]
attivi: 2
[fine giro 2]
attivi: 1
[fine totale]
```

hint: Nel costruttore: `cout << "[inizio " << nome << "]" << endl; attivi++;`
hint: Metodo statico: `static int quanti() { return attivi; }`, e fuori dalla classe `int Cronometro::attivi = 0;`

```cpp solution
#include <iostream>
#include <string>
using namespace std;

class Cronometro {
public:
    explicit Cronometro(string n) : nome(n) {
        cout << "[inizio " << nome << "]" << endl;
        attivi++;
    }
    ~Cronometro() {
        cout << "[fine " << nome << "]" << endl;
        attivi--;
    }
    static int quanti() { return attivi; }
private:
    string nome;
    static int attivi;
};

int Cronometro::attivi = 0;

int main() {
    Cronometro a("totale");
    for (int i = 1; i <= 2; i++) {
        Cronometro g("giro " + to_string(i));
        cout << "attivi: " << Cronometro::quanti() << endl;
    }
    cout << "attivi: " << Cronometro::quanti() << endl;
    return 0;
}
```
:::

:::recap
- Il distruttore `~Classe()` viene chiamato automaticamente quando l'oggetto muore.
- Gli oggetti locali muoiono alla fine del blocco, in ordine inverso di creazione.
- Il distruttore rilascia risorse: è la base del RAII.
- Se i membri sono tipi della libreria standard, non serve scrivere un distruttore.
:::
