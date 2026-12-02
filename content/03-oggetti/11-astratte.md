---
title: Classi astratte e interfacce
goal: Definire contratti con funzioni virtuali pure e programmare verso un'interfaccia.
minutes: 20
---

## Funzioni virtuali pure
Nella lezione precedente `Forma::area()` restituiva 0: un valore senza senso, che esisteva solo perché "serviva qualcosa". Meglio dichiarare che la base **non ha** un'implementazione: una funzione **virtuale pura** si scrive con `= 0`.

```cpp
class Forma {
public:
    virtual double area() const = 0;        // virtuale pura
    virtual string nome() const = 0;
    virtual ~Forma() = default;
};
```

Una classe con almeno una funzione virtuale pura è **astratta**: non si possono creare oggetti di quel tipo (`Forma f;` non compila), ma si possono usare puntatori e riferimenti. Ogni classe derivata **concreta** deve implementare tutte le funzioni pure.

:::quiz
? Che cosa succede se una classe derivata da Forma implementa `area()` ma dimentica `nome()`?
- Viene usata una versione vuota di nome()
+ Anche la derivata è astratta: non si possono creare suoi oggetti
- Errore solo quando si chiama nome()
> Finché resta anche una sola funzione virtuale pura non implementata, la classe è astratta.
:::

## Interfacce: programmare verso un contratto
Una classe con **solo** funzioni virtuali pure (e distruttore virtual) è un'**interfaccia**: un contratto che dice *che cosa* si può fare, non *come*. Il codice che usa l'interfaccia non dipende dalle implementazioni concrete, che si possono cambiare o aggiungere senza toccarlo.

```cpp run
#include <iostream>
#include <memory>
#include <string>
#include <vector>
using namespace std;

class Notificatore {                         // interfaccia
public:
    virtual void invia(const string& msg) = 0;
    virtual ~Notificatore() = default;
};

class Email final : public Notificatore {    // final: nessuno può derivare da Email
public:
    explicit Email(string a) : indirizzo(a) {}
    void invia(const string& msg) override { cout << "[email a " << indirizzo << "] " << msg << endl; }
private:
    string indirizzo;
};

class Sms final : public Notificatore {
public:
    void invia(const string& msg) override { cout << "[sms] " << msg.substr(0, 20) << endl; }
};

class Allarme {                              // dipende solo dall'interfaccia
public:
    void iscrivi(unique_ptr<Notificatore> n) { canali.push_back(std::move(n)); }
    void scatta(const string& cosa) { for (auto& c : canali) c->invia("ALLARME: " + cosa); }
private:
    vector<unique_ptr<Notificatore>> canali;
};

int main() {
    Allarme a;
    a.iscrivi(make_unique<Email>("admin@esempio.it"));
    a.iscrivi(make_unique<Sms>());
    a.scatta("temperatura alta");
    return 0;
}
```

```output
[email a admin@esempio.it] ALLARME: temperatura alta
[sms] ALLARME: temperatura
```

- `Allarme` non sa nulla di email o SMS: domani puoi aggiungere `Telegram` senza modificarlo. È il principio **aperto/chiuso**: aperto alle estensioni, chiuso alle modifiche.
- `final` vieta ulteriori derivazioni (e permette al compilatore qualche ottimizzazione).
- `std::move` trasferisce la proprietà del `unique_ptr` nel vector: lo capirai a fondo nel Corso 6.

:::quiz
? Qual è il vantaggio principale di far dipendere `Allarme` dall'interfaccia `Notificatore`?
- Il programma è più veloce
+ Si possono aggiungere nuovi canali senza modificare Allarme
- Si risparmia memoria
> Dipendere da astrazioni rende il codice estendibile e facile da testare (puoi creare un notificatore "finto" per i test).
:::

:::sfida
Definisci l'interfaccia `Sconto` con `virtual double applica(double prezzo) const = 0;` e tre implementazioni:

- `Percentuale(p)`: toglie il p%;
- `Fisso(e)`: toglie e euro, ma il prezzo non scende sotto 0;
- `Nessuno`: lascia il prezzo invariato.

Scrivi la funzione `double prezzo_finale(double prezzo, const vector<unique_ptr<Sconto>>& sconti)` che applica gli sconti **in ordine**. Il programma legge il prezzo e poi gli sconti (`perc 10`, `fisso 5`, `nessuno`) e stampa il prezzo finale.

```cpp starter
#include <iostream>
#include <memory>
#include <string>
#include <vector>
using namespace std;

// scrivi Sconto, Percentuale, Fisso, Nessuno e prezzo_finale()

int main() {
    double prezzo;
    cin >> prezzo;
    vector<unique_ptr<Sconto>> sconti;
    string tipo;
    while (cin >> tipo) {
        if (tipo == "perc") { double p; cin >> p; sconti.push_back(make_unique<Percentuale>(p)); }
        else if (tipo == "fisso") { double e; cin >> e; sconti.push_back(make_unique<Fisso>(e)); }
        else sconti.push_back(make_unique<Nessuno>());
    }
    cout << prezzo_finale(prezzo, sconti) << endl;
    return 0;
}
```

```test
100
perc 10
fisso 5
>>>
85
```

```test
100
fisso 5
perc 10
nessuno
>>>
85.5
```

```test
20
fisso 50
>>>
0
```

hint: `double applica(double p) const override { return p * (1 - perc / 100); }`
hint: Per Fisso: `return p > euro ? p - euro : 0;`

```cpp solution
#include <iostream>
#include <memory>
#include <string>
#include <vector>
using namespace std;

class Sconto {
public:
    virtual double applica(double prezzo) const = 0;
    virtual ~Sconto() = default;
};

class Percentuale final : public Sconto {
public:
    explicit Percentuale(double p) : perc(p) {}
    double applica(double p) const override { return p * (1 - perc / 100); }
private:
    double perc;
};

class Fisso final : public Sconto {
public:
    explicit Fisso(double e) : euro(e) {}
    double applica(double p) const override { return p > euro ? p - euro : 0; }
private:
    double euro;
};

class Nessuno final : public Sconto {
public:
    double applica(double p) const override { return p; }
};

double prezzo_finale(double prezzo, const vector<unique_ptr<Sconto>>& sconti) {
    for (const auto& s : sconti) prezzo = s->applica(prezzo);
    return prezzo;
}

int main() {
    double prezzo;
    cin >> prezzo;
    vector<unique_ptr<Sconto>> sconti;
    string tipo;
    while (cin >> tipo) {
        if (tipo == "perc") { double p; cin >> p; sconti.push_back(make_unique<Percentuale>(p)); }
        else if (tipo == "fisso") { double e; cin >> e; sconti.push_back(make_unique<Fisso>(e)); }
        else sconti.push_back(make_unique<Nessuno>());
    }
    cout << prezzo_finale(prezzo, sconti) << endl;
    return 0;
}
```
:::

:::recap
- `virtual ... = 0` dichiara una funzione virtuale pura; la classe diventa astratta.
- Le classi concrete devono implementare tutte le funzioni pure.
- Un'interfaccia contiene solo funzioni pure: è un contratto.
- Programmare verso le interfacce rende il codice estendibile; `final` blocca le derivazioni.
:::
