---
title: Come funzionano davvero le funzioni virtual
goal: Capire vptr e vtable, il costo delle chiamate virtuali e la devirtualizzazione.
minutes: 20
---

## vptr e vtable
Come fa `forma->area()` a chiamare la funzione giusta? Le implementazioni (g++, clang, MSVC) usano lo stesso schema:

- per ogni classe con funzioni virtuali esiste **una** tabella statica, la **vtable**: un array di puntatori alle implementazioni delle sue funzioni virtuali;
- ogni **oggetto** di quella classe contiene un puntatore nascosto, il **vptr**, che punta alla vtable della sua classe reale (viene impostato dai costruttori);
- una chiamata virtuale diventa: leggi il vptr dell'oggetto → leggi l'indirizzo nella posizione giusta della vtable → salta lì.

```cpp run
#include <iostream>
using namespace std;

struct Semplice { int x; void f() {} };
struct ConVirtual { int x; virtual void f() {} virtual ~ConVirtual() = default; };
struct Derivata : ConVirtual { void f() override {} };

int main() {
    cout << "senza virtual: " << sizeof(Semplice) << " byte" << endl;
    cout << "con virtual:   " << sizeof(ConVirtual) << " byte (int + vptr + padding)" << endl;
    cout << "derivata:      " << sizeof(Derivata) << " byte (stesso vptr)" << endl;
    return 0;
}
```

```output
senza virtual: 4 byte
con virtual:   16 byte (int + vptr + padding)
derivata:      16 byte (stesso vptr)
```

:::quiz
? Dove si trova la vtable?
- Dentro ogni oggetto
+ Una per classe, in memoria statica; ogni oggetto contiene solo un puntatore (vptr) a essa
- Nello heap, allocata da new
> Il costo per oggetto è un solo puntatore, indipendentemente dal numero di funzioni virtuali.
:::

## Quanto costa davvero
La chiamata virtuale in sé costa poco (due letture e un salto indiretto). Il costo vero è indiretto:

1. **niente inlining**: il compilatore non sa quale funzione verrà chiamata, quindi non può incollarne il corpo e ottimizzare attorno;
2. **predizione dei salti**: se in un ciclo gli oggetti alternano tipi diversi in modo casuale, il processore sbaglia spesso la previsione;
3. **memoria**: gli oggetti polimorfici di solito stanno sullo heap e sono sparsi (vedi la prossima lezione sulla cache).

## Devirtualizzazione
Il compilatore elimina la chiamata virtuale quando **conosce il tipo**:

- l'oggetto è usato per valore (non tramite puntatore/riferimento);
- la classe o il metodo sono `final`: nessuno può ridefinirli;
- con l'ottimizzazione a tempo di link (`-flto`) vede tutte le classi del programma.

Alternative quando il polimorfismo dinamico non serve davvero: **CRTP** (Corso 7), **`std::variant` + `visit`** (insieme chiuso di tipi, niente heap), template.

>! Mai chiamare funzioni virtuali **nei costruttori e nei distruttori** aspettandosi la versione derivata: durante la costruzione della base l'oggetto *è ancora* una base (il vptr punta alla vtable della base), quindi viene chiamata la versione della base.

```cpp run
#include <iostream>
using namespace std;

struct Base {
    Base() { chi(); }                         // chiamata virtuale nel costruttore
    virtual void chi() const { cout << "Base" << endl; }
    virtual ~Base() = default;
};
struct Figlia : Base {
    Figlia() { chi(); }
    void chi() const override { cout << "Figlia" << endl; }
};

int main() {
    Figlia f;
    return 0;
}
```

```output
Base
Figlia
```

:::quiz
? Perché nel costruttore di Base viene chiamata Base::chi() anche se l'oggetto finale è una Figlia?
+ Perché mentre si costruisce la base la parte Figlia non esiste ancora e il vptr punta alla vtable di Base
- Perché chi() non è virtual
- È un bug di g++
> Il linguaggio lo garantisce per sicurezza: la parte derivata non è inizializzata.
:::

:::sfida
**Simula a mano una vtable.** Senza usare `virtual`, implementa il polimorfismo come fa il compilatore:

- una struct `VTable` con due puntatori a funzione: `double (*area)(const void*)` e `const char* (*nome)()`;
- le struct `Quadrato` e `Cerchio` hanno come **primo membro** `const VTable* vptr` seguito dai propri dati;
- una vtable statica per ciascuna, inizializzata con funzioni libere;
- la funzione `double chiama_area(const void* obj)` che legge il vptr e chiama la funzione giusta.

Il programma legge `q LATO` o `c RAGGIO`, crea gli oggetti e stampa nome e area (2 decimali) tramite le "chiamate virtuali" manuali.

```cpp starter
#include <iomanip>
#include <iostream>
#include <memory>
#include <string>
#include <vector>
using namespace std;

struct VTable {
    double (*area)(const void*);
    const char* (*nome)();
};

struct Quadrato { const VTable* vptr; double lato; };
struct Cerchio { const VTable* vptr; double r; };

// funzioni, vtable statiche, chiama_area, chiama_nome

int main() {
    vector<unique_ptr<char[]>> memoria;     // gestione semplificata degli oggetti
    vector<const void*> oggetti;
    string t;
    double v;
    while (cin >> t >> v) {
        // crea Quadrato o Cerchio con il vptr giusto e aggiungi il suo indirizzo a oggetti
    }
    cout << fixed << setprecision(2);
    for (const void* o : oggetti) cout << chiama_nome(o) << ": " << chiama_area(o) << endl;
    return 0;
}
```

```test
q 2
c 1
q 1.5
>>>
quadrato: 4.00
cerchio: 3.14
quadrato: 2.25
```

hint: `double area_q(const void* p) { return static_cast<const Quadrato*>(p)->lato * static_cast<const Quadrato*>(p)->lato; }` e `const VTable VT_Q{area_q, [] { return "quadrato"; }};`
hint: Poiché il vptr è il primo membro di entrambe: `const VTable* vt = *static_cast<const VTable* const*>(obj); return vt->area(obj);` — per creare gli oggetti puoi usare `new Quadrato{&VT_Q, v}` memorizzando i puntatori in `vector<unique_ptr<Quadrato>>` e `vector<unique_ptr<Cerchio>>` separati.

```cpp solution
#include <iomanip>
#include <iostream>
#include <memory>
#include <string>
#include <vector>
using namespace std;

struct VTable {
    double (*area)(const void*);
    const char* (*nome)();
};

struct Quadrato { const VTable* vptr; double lato; };
struct Cerchio { const VTable* vptr; double r; };

double area_q(const void* p) { auto q = static_cast<const Quadrato*>(p); return q->lato * q->lato; }
double area_c(const void* p) { auto c = static_cast<const Cerchio*>(p); return 3.14159265 * c->r * c->r; }
const char* nome_q() { return "quadrato"; }
const char* nome_c() { return "cerchio"; }

const VTable VT_Q{area_q, nome_q};
const VTable VT_C{area_c, nome_c};

const VTable* vptr_di(const void* obj) { return *static_cast<const VTable* const*>(obj); }
double chiama_area(const void* obj) { return vptr_di(obj)->area(obj); }
const char* chiama_nome(const void* obj) { return vptr_di(obj)->nome(); }

int main() {
    vector<unique_ptr<Quadrato>> quadrati;
    vector<unique_ptr<Cerchio>> cerchi;
    vector<const void*> oggetti;
    string t;
    double v;
    while (cin >> t >> v) {
        if (t == "q") { quadrati.push_back(make_unique<Quadrato>(Quadrato{&VT_Q, v})); oggetti.push_back(quadrati.back().get()); }
        else { cerchi.push_back(make_unique<Cerchio>(Cerchio{&VT_C, v})); oggetti.push_back(cerchi.back().get()); }
    }
    cout << fixed << setprecision(2);
    for (const void* o : oggetti) cout << chiama_nome(o) << ": " << chiama_area(o) << endl;
    return 0;
}
```
:::

:::recap
- Ogni classe polimorfica ha una vtable statica; ogni oggetto un vptr nascosto.
- La chiamata virtuale costa poco, ma impedisce l'inlining e può confondere la predizione dei salti.
- `final`, l'uso per valore e `-flto` permettono la devirtualizzazione.
- Nei costruttori e distruttori le chiamate virtuali non raggiungono la classe derivata.
:::
