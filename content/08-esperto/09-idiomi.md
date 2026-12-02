---
title: Idiomi da esperto: pImpl, NVI, tag dispatch, strong types
goal: Conoscere gli idiomi ricorrenti del C++ professionale e quando applicarli.
minutes: 20
---

## pImpl: nascondere l'implementazione
Ogni volta che cambi un membro privato in un header, **tutti** i file che lo includono vanno ricompilati, e l'ABI della classe cambia. L'idioma **pImpl** (*pointer to implementation*) sposta i dati privati in una struct definita solo nel `.cpp`:

```cpp
// widget.hpp
class Widget {
public:
    Widget();
    ~Widget();                                  // definito nel .cpp, dove Impl è completo
    Widget(Widget&&) noexcept;
    Widget& operator=(Widget&&) noexcept;
    void disegna() const;
private:
    struct Impl;                                // solo dichiarato
    std::unique_ptr<Impl> p;
};

// widget.cpp
struct Widget::Impl { std::string titolo; std::vector<int> pixel; /* ... */ };
Widget::Widget() : p(std::make_unique<Impl>()) {}
Widget::~Widget() = default;
```

Vantaggi: compilazione più veloce, header puliti, ABI stabile per le librerie. Costi: un'allocazione e un'indirezione.

:::quiz
? Perché il distruttore di una classe pImpl va definito nel .cpp?
+ Perché unique_ptr<Impl> deve conoscere Impl completo per distruggerlo, e Impl è completo solo nel .cpp
- Perché i distruttori non possono stare negli header
- Per motivi di stile
> Con `= default` nell'header, il compilatore genererebbe il distruttore dove Impl è incompleto: errore.
:::

## NVI: Non-Virtual Interface
Le funzioni virtuali **pubbliche** mescolano due cose: l'interfaccia per chi chiama e il punto di personalizzazione per chi deriva. Con l'**NVI** l'interfaccia pubblica è **non virtuale** e chiama funzioni virtuali **private**. La base può così garantire controlli prima e dopo (validazione, log, lock) che nessuna derivata può saltare.

```cpp run
#include <iostream>
#include <stdexcept>
#include <string>
using namespace std;

class Esportatore {
public:
    string esporta(const string& dati) const {            // pubblica, NON virtuale
        if (dati.empty()) throw invalid_argument("nessun dato");
        string r = formatta(dati);                          // punto di personalizzazione
        return "[" + nome() + "] " + r;                     // post-condizione comune
    }
    virtual ~Esportatore() = default;
private:
    virtual string formatta(const string& d) const = 0;     // le derivate personalizzano solo questo
    virtual string nome() const = 0;
};

class Csv final : public Esportatore {
    string formatta(const string& d) const override { return d + ";"; }
    string nome() const override { return "csv"; }
};

class Json final : public Esportatore {
    string formatta(const string& d) const override { return "{\"dato\": \"" + d + "\"}"; }
    string nome() const override { return "json"; }
};

int main() {
    Csv c;
    Json j;
    const Esportatore& e = j;
    cout << c.esporta("42") << endl << e.esporta("ciao") << endl;
    try { c.esporta(""); } catch (const exception& ex) { cout << "errore: " << ex.what() << endl; }
    return 0;
}
```

```output
[csv] 42;
[json] {"dato": "ciao"}
errore: nessun dato
```

## Strong types: tipi forti
`void sposta(double metri, double secondi)` si può chiamare per sbaglio con gli argomenti invertiti. Un **tipo forte** è un wrapper minimo che rende impossibili gli scambi, senza costi a runtime:

```cpp
template <typename T, typename Tag>
struct Forte { T valore; explicit Forte(T v) : valore(v) {} };
using Metri = Forte<double, struct MetriTag>;
using Secondi = Forte<double, struct SecondiTag>;
double velocita(Metri m, Secondi s) { return m.valore / s.valore; }
// velocita(Secondi{2}, Metri{10});   // errore di compilazione
```

Altri idiomi da riconoscere: **RAII** e **scope guard** (Corso 4), **copy-and-swap** (Corso 6), **CRTP** e **type erasure** (Corso 7), **tag dispatch** (scegliere un overload con un tipo "etichetta" vuoto, come `std::in_place`), **passkey** (consentire l'accesso a un solo metodo a una sola classe), **hidden friend** (operatori definiti come `friend` dentro la classe, trovati solo con l'ADL).

:::quiz
? Qual è il vantaggio principale dell'idioma NVI?
+ La base controlla pre- e post-condizioni comuni che le derivate non possono aggirare
- Le chiamate diventano più veloci
- Permette di non scrivere il distruttore virtual
> Le derivate personalizzano solo i passi previsti, dentro un processo fissato dalla base.
:::

:::sfida
Applica i **tipi forti** a un convertitore di unità. Definisci il template `Forte<T, Tag>` con costruttore `explicit`, `valore()` e gli operatori `+` e `<` tra valori dello **stesso** tipo forte. Crea i tipi `Metri`, `Piedi`, `Secondi` e le funzioni di conversione `Piedi in_piedi(Metri)` (1 m = 3.28084 ft) e `Metri in_metri(Piedi)`, e `double velocita(Metri, Secondi)`.

Il programma legge righe `m VALORE` o `ft VALORE` (distanze) e alla fine una riga `t SECONDI`. Somma le distanze **convertendole tutte in Metri**, poi stampa il totale in metri e in piedi e la velocità (2 decimali).

```cpp starter
#include <iomanip>
#include <iostream>
#include <string>
using namespace std;

// scrivi Forte, Metri, Piedi, Secondi, in_piedi, in_metri, velocita

int main() {
    Metri totale{0};
    Secondi tempo{1};
    string u;
    double v;
    while (cin >> u >> v) {
        if (u == "m") totale = totale + Metri{v};
        else if (u == "ft") totale = totale + in_metri(Piedi{v});
        else tempo = Secondi{v};
    }
    cout << fixed << setprecision(2);
    cout << "totale: " << totale.valore() << " m = " << in_piedi(totale).valore() << " ft" << endl;
    cout << "velocita: " << velocita(totale, tempo) << " m/s" << endl;
    return 0;
}
```

```test
m 100
ft 328.084
m 50
t 50
>>>
totale: 250.00 m = 820.21 ft
velocita: 5.00 m/s
```

hint: `template <typename T, typename Tag> class Forte { public: explicit Forte(T v) : v(v) {} T valore() const { return v; } friend Forte operator+(Forte a, Forte b) { return Forte(a.v + b.v); } friend bool operator<(Forte a, Forte b) { return a.v < b.v; } private: T v; };`
hint: `using Metri = Forte<double, struct MetriTag>;` — `Piedi in_piedi(Metri m) { return Piedi{m.valore() * 3.28084}; }`

```cpp solution
#include <iomanip>
#include <iostream>
#include <string>
using namespace std;

template <typename T, typename Tag>
class Forte {
public:
    explicit Forte(T v) : v(v) {}
    T valore() const { return v; }
    friend Forte operator+(Forte a, Forte b) { return Forte(a.v + b.v); }
    friend bool operator<(Forte a, Forte b) { return a.v < b.v; }
private:
    T v;
};

using Metri = Forte<double, struct MetriTag>;
using Piedi = Forte<double, struct PiediTag>;
using Secondi = Forte<double, struct SecondiTag>;

Piedi in_piedi(Metri m) { return Piedi{m.valore() * 3.28084}; }
Metri in_metri(Piedi p) { return Metri{p.valore() / 3.28084}; }
double velocita(Metri m, Secondi s) { return m.valore() / s.valore(); }

int main() {
    Metri totale{0};
    Secondi tempo{1};
    string u;
    double v;
    while (cin >> u >> v) {
        if (u == "m") totale = totale + Metri{v};
        else if (u == "ft") totale = totale + in_metri(Piedi{v});
        else tempo = Secondi{v};
    }
    cout << fixed << setprecision(2);
    cout << "totale: " << totale.valore() << " m = " << in_piedi(totale).valore() << " ft" << endl;
    cout << "velocita: " << velocita(totale, tempo) << " m/s" << endl;
    return 0;
}
```
:::

:::recap
- pImpl nasconde i dati privati nel .cpp: compilazione più veloce e ABI stabile.
- NVI: interfaccia pubblica non virtuale, personalizzazione tramite virtual privati.
- I tipi forti impediscono di confondere grandezze diverse, a costo zero.
- Riconoscere gli idiomi (RAII, copy-and-swap, CRTP, type erasure, tag dispatch…) è il segno dell'esperto.
:::
