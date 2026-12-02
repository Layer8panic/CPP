---
title: Ereditarietà
goal: Derivare classi da una classe base per riusare e specializzare il comportamento.
minutes: 20
---

## «È un»
Con l'**ereditarietà** una classe **derivata** riceve tutti i membri di una classe **base** e può aggiungerne di nuovi. Si usa quando vale la relazione «è un»: uno studente **è una** persona.

```cpp run
#include <iostream>
#include <string>
using namespace std;

class Persona {
public:
    Persona(string n, int e) : nome(n), eta(e) {}
    void presenta() const { cout << "Sono " << nome << ", " << eta << " anni" << endl; }
    const string& getNome() const { return nome; }
protected:                 // visibile alle classi derivate, non all'esterno
    int eta;
private:
    string nome;
};

class Studente : public Persona {        // Studente eredita da Persona
public:
    Studente(string n, int e, string s) : Persona(n, e), scuola(s) {}   // prima si costruisce la base
    void studia() const { cout << getNome() << " studia al " << scuola << endl; }
    bool maggiorenne() const { return eta >= 18; }   // eta è protected: accessibile
private:
    string scuola;
};

int main() {
    Studente s("Luca", 17, "Liceo Galilei");
    s.presenta();          // metodo ereditato
    s.studia();            // metodo nuovo
    cout << boolalpha << s.maggiorenne() << endl;
    Persona& p = s;        // uno Studente può essere usato come Persona
    p.presenta();
    return 0;
}
```

```output
Sono Luca, 17 anni
Luca studia al Liceo Galilei
false
Sono Luca, 17 anni
```

- `class Studente : public Persona` – l'ereditarietà **public** mantiene l'interfaccia pubblica della base (è quella da usare quasi sempre).
- Il costruttore della derivata deve **chiamare** quello della base nella lista di inizializzazione.
- `protected`: come private per il mondo esterno, ma accessibile alle classi derivate. Usalo con parsimonia: espone dettagli alle sottoclassi.

:::quiz
? `nome` è private in Persona. Uno Studente può usare direttamente `nome` nei suoi metodi?
- Sì, perché lo eredita
+ No, deve passare dai metodi pubblici o protected di Persona (es. getNome())
- Solo se è public la derivazione
> I membri private esistono nell'oggetto derivato ma restano accessibili solo alla classe che li dichiara.
:::

## Ordine di costruzione e ridefinizione
Un oggetto derivato contiene "dentro di sé" la parte base. Per questo:

- la **base** viene costruita **prima** della derivata, e distrutta **dopo**;
- la derivata può **ridefinire** un metodo con lo stesso nome (lo nasconde); per chiamare la versione della base: `Persona::presenta();`.

```cpp run
#include <iostream>
using namespace std;

struct Base {
    Base() { cout << "costruisco Base" << endl; }
    ~Base() { cout << "distruggo Base" << endl; }
    void chi() const { cout << "Base" << endl; }
};

struct Derivata : Base {          // con struct l'ereditarietà è public per default
    Derivata() { cout << "costruisco Derivata" << endl; }
    ~Derivata() { cout << "distruggo Derivata" << endl; }
    void chi() const { cout << "Derivata, figlia di "; Base::chi(); }
};

int main() {
    Derivata d;
    d.chi();
    return 0;
}
```

```output
costruisco Base
costruisco Derivata
Derivata, figlia di Base
distruggo Derivata
distruggo Base
```

>! Attenzione: `Persona& p = s; p.presenta();` chiama **sempre** la versione di `Persona`, anche se `Studente` ne avesse una propria. Per scegliere il metodo in base al tipo **reale** dell'oggetto serve `virtual`: è l'argomento della prossima lezione.

:::quiz
? In che ordine vengono distrutti la parte base e la parte derivata?
+ Prima la derivata, poi la base
- Prima la base, poi la derivata
- Contemporaneamente
> È l'inverso della costruzione: la derivata può contare sulla base fino all'ultimo.
:::

:::sfida
Crea la classe base `Veicolo` (targa e numero di ruote, metodo `string descrizione() const` che restituisce `TARGA (N ruote)`) e due derivate:

- `Auto` con il numero di posti: `descrizione` restituisce quella base seguita da `, N posti`;
- `Camion` con la portata in tonnellate: aggiunge `, portata T t`.

Ogni derivata deve **riusare** `Veicolo::descrizione()`. Il programma legge righe `auto TARGA POSTI` o `camion TARGA PORTATA` e stampa le descrizioni.

```cpp starter
#include <iostream>
#include <string>
using namespace std;

// scrivi Veicolo, Auto e Camion

int main() {
    string tipo, targa;
    while (cin >> tipo >> targa) {
        if (tipo == "auto") { int p; cin >> p; cout << Auto(targa, p).descrizione() << endl; }
        else { double t; cin >> t; cout << Camion(targa, t).descrizione() << endl; }
    }
    return 0;
}
```

```test
auto AB123CD 5
camion ZZ999XX 7.5
>>>
AB123CD (4 ruote), 5 posti
ZZ999XX (6 ruote), portata 7.5 t
```

hint: `Auto(string t, int p) : Veicolo(t, 4), posti(p) {}` e `Camion(string t, double c) : Veicolo(t, 6), portata(c) {}`
hint: `string descrizione() const { return Veicolo::descrizione() + ", " + to_string(posti) + " posti"; }` — per la portata usa un `ostringstream` (o `std::format`) per evitare gli zeri di `to_string(double)`.

```cpp solution
#include <iostream>
#include <sstream>
#include <string>
using namespace std;

class Veicolo {
public:
    Veicolo(string t, int r) : targa(t), ruote(r) {}
    string descrizione() const { return targa + " (" + to_string(ruote) + " ruote)"; }
private:
    string targa;
    int ruote;
};

class Auto : public Veicolo {
public:
    Auto(string t, int p) : Veicolo(t, 4), posti(p) {}
    string descrizione() const { return Veicolo::descrizione() + ", " + to_string(posti) + " posti"; }
private:
    int posti;
};

class Camion : public Veicolo {
public:
    Camion(string t, double c) : Veicolo(t, 6), portata(c) {}
    string descrizione() const {
        ostringstream os;
        os << Veicolo::descrizione() << ", portata " << portata << " t";
        return os.str();
    }
private:
    double portata;
};

int main() {
    string tipo, targa;
    while (cin >> tipo >> targa) {
        if (tipo == "auto") { int p; cin >> p; cout << Auto(targa, p).descrizione() << endl; }
        else { double t; cin >> t; cout << Camion(targa, t).descrizione() << endl; }
    }
    return 0;
}
```
:::

:::recap
- `class D : public B` crea una classe derivata che eredita i membri di B («è un»).
- Il costruttore della derivata chiama quello della base nella lista di inizializzazione.
- `protected` rende un membro accessibile alle derivate; i private restano della base.
- Base costruita prima e distrutta dopo; `Base::metodo()` chiama la versione della base.
:::
