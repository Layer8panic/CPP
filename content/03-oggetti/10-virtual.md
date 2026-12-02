---
title: Polimorfismo e funzioni virtual
goal: Chiamare il metodo giusto in base al tipo reale dell'oggetto con virtual e override.
minutes: 20
---

## Il problema
Abbiamo un elenco di forme diverse e vogliamo calcolare l'area di ciascuna. Vorremmo scrivere un solo ciclo su "forme generiche", lasciando che ogni forma calcoli l'area **a modo suo**. Questo è il **polimorfismo**: la stessa chiamata, comportamenti diversi in base al tipo reale.

```cpp run
#include <iostream>
#include <memory>
#include <vector>
using namespace std;

class Forma {
public:
    virtual double area() const { return 0; }          // virtual: si sceglie a runtime
    virtual ~Forma() = default;                         // distruttore virtual: obbligatorio!
};

class Rettangolo : public Forma {
public:
    Rettangolo(double b, double h) : b(b), h(h) {}
    double area() const override { return b * h; }      // override: ridefinisce la virtual
private:
    double b, h;
};

class Cerchio : public Forma {
public:
    explicit Cerchio(double r) : r(r) {}
    double area() const override { return 3.14159 * r * r; }
private:
    double r;
};

int main() {
    vector<unique_ptr<Forma>> forme;
    forme.push_back(make_unique<Rettangolo>(3, 4));
    forme.push_back(make_unique<Cerchio>(1));
    forme.push_back(make_unique<Rettangolo>(2, 5));
    double tot = 0;
    for (const auto& f : forme) {
        cout << f->area() << endl;    // chiama Rettangolo::area o Cerchio::area
        tot += f->area();
    }
    cout << "Totale: " << tot << endl;
    return 0;
}
```

```output
12
3.14159
10
Totale: 25.1416
```

- `virtual` nella base dice: «la versione da chiamare si decide **durante l'esecuzione**, in base al tipo reale».
- `override` nella derivata dice: «questo metodo ridefinisce una virtual». Se sbagli la firma (per esempio dimentichi `const`), il compilatore dà errore invece di creare silenziosamente un metodo nuovo.
- Il polimorfismo funziona tramite **riferimenti o puntatori** alla base. Qui usiamo `unique_ptr<Forma>`, un puntatore "intelligente" che distrugge l'oggetto da solo (lo studierai nel Corso 4); `make_unique<T>(...)` crea l'oggetto.

:::quiz
? Che cosa succede se nella derivata scrivi `double area() override` (senza const) mentre nella base è `virtual double area() const`?
- Funziona lo stesso
+ Errore di compilazione: il metodo non sovrascrive nulla
- Viene chiamata la versione della base
> Le firme devono coincidere esattamente, const compreso. Senza override l'errore passerebbe inosservato.
:::

## Il distruttore virtual e lo slicing
Due trappole da conoscere:

1. **Distruttore virtual.** Se distruggi un oggetto derivato tramite un puntatore alla base, e il distruttore della base non è `virtual`, viene eseguito solo il distruttore della base: undefined behavior e risorse perse. Regola: **una classe con almeno un metodo virtual ha il distruttore virtual**.

2. **Slicing.** Se copi un oggetto derivato in una variabile **di tipo base** (non riferimento/puntatore), la parte derivata viene "affettata" via:

```cpp run
#include <iostream>
using namespace std;

struct Animale { virtual const char* verso() const { return "..."; } virtual ~Animale() = default; };
struct Cane : Animale { const char* verso() const override { return "Bau"; } };

void parla_copia(Animale a) { cout << a.verso() << endl; }       // per valore: slicing!
void parla_rif(const Animale& a) { cout << a.verso() << endl; }  // per riferimento: ok

int main() {
    Cane c;
    parla_copia(c);
    parla_rif(c);
    return 0;
}
```

```output
...
Bau
```

> Gli oggetti polimorfici si passano **sempre** per riferimento o puntatore, mai per valore.

:::quiz
? Perché `parla_copia(c)` stampa "..."?
- Perché Cane non ha ridefinito verso()
+ Perché la copia in un Animale perde la parte Cane (slicing)
- Perché verso() non è virtual
> Il parametro è un vero Animale, costruito copiando solo la parte base del cane.
:::

:::sfida
Crea la gerarchia di **dipendenti**: base astratta-di-fatto `Dipendente` con nome e `virtual double stipendio() const` (che restituisce 0) e `virtual string ruolo() const`; derivate:

- `Impiegato`: stipendio fisso mensile;
- `Consulente`: ore lavorate × tariffa oraria;
- `Manager` (deriva da `Impiegato`): stipendio fisso + bonus.

Il programma legge righe `impiegato NOME FISSO`, `consulente NOME ORE TARIFFA`, `manager NOME FISSO BONUS`, le mette in un `vector<unique_ptr<Dipendente>>` e stampa per ognuno `NOME (ruolo): STIPENDIO` e infine il totale.

```cpp starter
#include <iostream>
#include <memory>
#include <string>
#include <vector>
using namespace std;

// scrivi la gerarchia

int main() {
    vector<unique_ptr<Dipendente>> v;
    string tipo, nome;
    while (cin >> tipo >> nome) {
        if (tipo == "impiegato") { double f; cin >> f; v.push_back(make_unique<Impiegato>(nome, f)); }
        else if (tipo == "consulente") { double o, t; cin >> o >> t; v.push_back(make_unique<Consulente>(nome, o, t)); }
        else { double f, b; cin >> f >> b; v.push_back(make_unique<Manager>(nome, f, b)); }
    }
    double tot = 0;
    for (const auto& d : v) {
        cout << d->getNome() << " (" << d->ruolo() << "): " << d->stipendio() << endl;
        tot += d->stipendio();
    }
    cout << "Totale: " << tot << endl;
    return 0;
}
```

```test
impiegato Anna 1800
consulente Marco 40 35
manager Sara 2500 700
>>>
Anna (impiegato): 1800
Marco (consulente): 1400
Sara (manager): 3200
Totale: 6400
```

hint: In Manager: `double stipendio() const override { return Impiegato::stipendio() + bonus; }`
hint: Non dimenticare `virtual ~Dipendente() = default;` e `getNome()` nella base.

```cpp solution
#include <iostream>
#include <memory>
#include <string>
#include <vector>
using namespace std;

class Dipendente {
public:
    explicit Dipendente(string n) : nome(n) {}
    virtual ~Dipendente() = default;
    virtual double stipendio() const { return 0; }
    virtual string ruolo() const { return "dipendente"; }
    const string& getNome() const { return nome; }
private:
    string nome;
};

class Impiegato : public Dipendente {
public:
    Impiegato(string n, double f) : Dipendente(n), fisso(f) {}
    double stipendio() const override { return fisso; }
    string ruolo() const override { return "impiegato"; }
private:
    double fisso;
};

class Consulente : public Dipendente {
public:
    Consulente(string n, double o, double t) : Dipendente(n), ore(o), tariffa(t) {}
    double stipendio() const override { return ore * tariffa; }
    string ruolo() const override { return "consulente"; }
private:
    double ore, tariffa;
};

class Manager : public Impiegato {
public:
    Manager(string n, double f, double b) : Impiegato(n, f), bonus(b) {}
    double stipendio() const override { return Impiegato::stipendio() + bonus; }
    string ruolo() const override { return "manager"; }
private:
    double bonus;
};

int main() {
    vector<unique_ptr<Dipendente>> v;
    string tipo, nome;
    while (cin >> tipo >> nome) {
        if (tipo == "impiegato") { double f; cin >> f; v.push_back(make_unique<Impiegato>(nome, f)); }
        else if (tipo == "consulente") { double o, t; cin >> o >> t; v.push_back(make_unique<Consulente>(nome, o, t)); }
        else { double f, b; cin >> f >> b; v.push_back(make_unique<Manager>(nome, f, b)); }
    }
    double tot = 0;
    for (const auto& d : v) {
        cout << d->getNome() << " (" << d->ruolo() << "): " << d->stipendio() << endl;
        tot += d->stipendio();
    }
    cout << "Totale: " << tot << endl;
    return 0;
}
```
:::

:::recap
- `virtual` fa scegliere il metodo in base al tipo reale, a runtime.
- `override` fa controllare al compilatore che la firma coincida.
- Il polimorfismo passa da riferimenti o puntatori; per valore si ha lo slicing.
- Una classe polimorfica ha sempre il distruttore virtual.
:::
