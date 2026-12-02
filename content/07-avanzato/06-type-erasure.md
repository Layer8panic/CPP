---
title: Type erasure: std::function, std::any e la tecnica fatta a mano
goal: Trattare tipi diversi in modo uniforme senza una gerarchia comune, con la type erasure.
minutes: 20
---

## Il meglio dei due mondi
Con `virtual` i tipi devono derivare da una base comune. Con i template ogni tipo produce codice diverso e non si possono mescolare in un contenitore. La **type erasure** ("cancellazione del tipo") permette di conservare oggetti di tipi **qualsiasi e non imparentati**, purché abbiano un certo comportamento, dietro un'unica interfaccia. La libreria standard ne è piena:

| Tipo | Conserva | Richiede |
|---|---|---|
| `std::function<R(Args...)>` | qualsiasi cosa chiamabile con quella firma | copiabile |
| `std::move_only_function` (C++23) | come sopra, anche non copiabile | spostabile |
| `std::any` | un valore di qualsiasi tipo | copiabile |
| `std::shared_ptr<void>` | un oggetto qualsiasi con il suo distruttore | — |

```cpp run
#include <any>
#include <functional>
#include <iostream>
#include <string>
#include <vector>
using namespace std;

int raddoppia(int x) { return 2 * x; }
struct Moltiplica { int k; int operator()(int x) const { return k * x; } };

int main() {
    vector<function<int(int)>> trasformazioni = {
        raddoppia,                         // funzione libera
        [](int x) { return x + 100; },     // lambda
        Moltiplica{7},                     // oggetto funzione
    };
    for (const auto& f : trasformazioni) cout << f(3) << " ";
    cout << endl;

    vector<any> scatola = {42, string("testo"), 3.5};
    for (const any& a : scatola) {
        if (a.type() == typeid(int)) cout << "int " << any_cast<int>(a) << endl;
        else if (auto p = any_cast<string>(&a)) cout << "string " << *p << endl;
        else cout << "altro tipo" << endl;
    }
    return 0;
}
```

```output
6 103 21 
int 42
string testo
altro tipo
```

:::quiz
? Che cosa può contenere una `std::function<double(double)>`?
+ Qualsiasi funzione, lambda o oggetto chiamabile con un double che restituisce qualcosa di convertibile in double
- Solo puntatori a funzione
- Solo lambda senza catture
> È proprio questo il suo potere: tipi diversi, stessa interfaccia.
:::

## Come funziona: concetto e modello
Dietro le quinte la type erasure combina template e virtual. Una classe esterna, con semantica di valore, contiene un puntatore a una base astratta interna (il **concetto**); un template derivato (il **modello**) avvolge l'oggetto reale e inoltra le chiamate.

```cpp run
#include <iostream>
#include <memory>
#include <string>
#include <vector>
using namespace std;

class Disegnabile {
public:
    template <typename T>
    Disegnabile(T obj) : p(make_unique<Modello<T>>(std::move(obj))) {}   // accetta QUALSIASI tipo con disegna()
    Disegnabile(const Disegnabile& o) : p(o.p->clona()) {}
    Disegnabile(Disegnabile&&) noexcept = default;
    void disegna() const { p->disegna(); }
private:
    struct Concetto {                                     // interfaccia interna
        virtual ~Concetto() = default;
        virtual void disegna() const = 0;
        virtual unique_ptr<Concetto> clona() const = 0;
    };
    template <typename T>
    struct Modello : Concetto {                           // adatta T all'interfaccia
        T obj;
        explicit Modello(T o) : obj(std::move(o)) {}
        void disegna() const override { obj.disegna(); }
        unique_ptr<Concetto> clona() const override { return make_unique<Modello>(obj); }
    };
    unique_ptr<Concetto> p;
};

struct Cerchio { void disegna() const { cout << "○" << endl; } };      // nessuna base comune!
struct Testo { string s; void disegna() const { cout << s << endl; } };

int main() {
    vector<Disegnabile> scena = {Cerchio{}, Testo{"ciao"}, Cerchio{}};
    for (const auto& d : scena) d.disegna();
    return 0;
}
```

```output
○
ciao
○
```

> `Cerchio` e `Testo` non sanno nulla di `Disegnabile`: il "contratto" è solo avere un metodo `disegna()`. Questa tecnica, resa famosa da Sean Parent, unisce l'estensibilità del polimorfismo con la semantica di valore.

:::quiz
? Nella type erasure fatta a mano, dove sta il `virtual`?
- Nelle classi degli utenti, come Cerchio
+ Nella base interna Concetto, nascosta dentro la classe esterna
- Da nessuna parte
> Gli utenti non vedono mai l'ereditarietà: è un dettaglio di implementazione.
:::

:::sfida
Implementa un **bus di eventi**: la classe `Bus` registra gestori per nomi di evento con `void iscrivi(const string& evento, function<void(int)> gestore)` e li chiama tutti, nell'ordine di iscrizione, con `void pubblica(const string& evento, int valore)`. Deve restituire quanti gestori ha chiamato.

Completa la classe; il `main` registra una funzione libera, una lambda con stato e un oggetto funzione, poi legge comandi `pubblica EVENTO VALORE` dall'input.

```cpp starter
#include <functional>
#include <iostream>
#include <map>
#include <string>
#include <vector>
using namespace std;

class Bus {
public:
    void iscrivi(const string& evento, function<void(int)> gestore) {}
    int pubblica(const string& evento, int valore) { return 0; }
private:
};

void log_temperatura(int t) { cout << "log: temperatura " << t << endl; }

struct Allarme {
    int soglia;
    void operator()(int t) const { if (t > soglia) cout << "ALLARME: " << t << " > " << soglia << endl; }
};

int main() {
    Bus bus;
    int somma = 0;
    bus.iscrivi("temperatura", log_temperatura);
    bus.iscrivi("temperatura", Allarme{30});
    bus.iscrivi("vendita", [&somma](int euro) { somma += euro; cout << "incasso totale: " << somma << endl; });
    string cmd, evento;
    int v;
    while (cin >> cmd >> evento >> v) {
        int n = bus.pubblica(evento, v);
        if (n == 0) cout << "nessun gestore per " << evento << endl;
    }
    return 0;
}
```

```test
pubblica temperatura 25
pubblica temperatura 35
pubblica vendita 10
pubblica vendita 5
pubblica pioggia 1
>>>
log: temperatura 25
log: temperatura 35
ALLARME: 35 > 30
incasso totale: 10
incasso totale: 15
nessun gestore per pioggia
```

hint: Membro: `map<string, vector<function<void(int)>>> gestori;` e in iscrivi `gestori[evento].push_back(std::move(gestore));`
hint: In pubblica usa `find` per non creare voci vuote: `auto it = gestori.find(evento); if (it == gestori.end()) return 0; for (auto& g : it->second) g(valore); return it->second.size();`

```cpp solution
#include <functional>
#include <iostream>
#include <map>
#include <string>
#include <vector>
using namespace std;

class Bus {
public:
    void iscrivi(const string& evento, function<void(int)> gestore) {
        gestori[evento].push_back(std::move(gestore));
    }
    int pubblica(const string& evento, int valore) {
        auto it = gestori.find(evento);
        if (it == gestori.end()) return 0;
        for (auto& g : it->second) g(valore);
        return it->second.size();
    }
private:
    map<string, vector<function<void(int)>>> gestori;
};

void log_temperatura(int t) { cout << "log: temperatura " << t << endl; }

struct Allarme {
    int soglia;
    void operator()(int t) const { if (t > soglia) cout << "ALLARME: " << t << " > " << soglia << endl; }
};

int main() {
    Bus bus;
    int somma = 0;
    bus.iscrivi("temperatura", log_temperatura);
    bus.iscrivi("temperatura", Allarme{30});
    bus.iscrivi("vendita", [&somma](int euro) { somma += euro; cout << "incasso totale: " << somma << endl; });
    string cmd, evento;
    int v;
    while (cin >> cmd >> evento >> v) {
        int n = bus.pubblica(evento, v);
        if (n == 0) cout << "nessun gestore per " << evento << endl;
    }
    return 0;
}
```
:::

:::recap
- La type erasure tratta tipi non imparentati in modo uniforme, con semantica di valore.
- `std::function`, `std::any` e `move_only_function` sono type erasure pronte all'uso.
- Fatta a mano: classe esterna + Concetto astratto interno + Modello template.
- Ha un costo (allocazione, chiamata indiretta), da valutare nei punti critici.
:::
