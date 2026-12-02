---
title: unique_ptr: possesso esclusivo
goal: Gestire oggetti dinamici con unique_ptr e trasferirne la proprietà con std::move.
minutes: 20
---

## Il puntatore intelligente predefinito
`std::unique_ptr<T>` (header `<memory>`) è un oggetto RAII che **possiede** un oggetto sullo heap e lo distrugge nel suo distruttore. Si usa come un puntatore (`*`, `->`), ma non devi mai chiamare `delete`. Costa esattamente quanto un puntatore nudo: nessun overhead.

```cpp run
#include <iostream>
#include <memory>
#include <string>
using namespace std;

struct Documento {
    string titolo;
    explicit Documento(string t) : titolo(t) { cout << "apro " << titolo << endl; }
    ~Documento() { cout << "chiudo " << titolo << endl; }
};

int main() {
    auto d = make_unique<Documento>("relazione.txt");   // crea e possiede
    cout << "Lavoro su " << d->titolo << endl;
    if (d) cout << "d possiede un documento" << endl;
    d.reset();                                          // distrugge subito (facoltativo)
    if (!d) cout << "d ora è vuoto" << endl;
    auto e = make_unique<Documento>("bozza.txt");
    cout << "fine main" << endl;
    return 0;                                           // e viene distrutto qui da solo
}
```

```output
apro relazione.txt
Lavoro su relazione.txt
d possiede un documento
chiudo relazione.txt
d ora è vuoto
apro bozza.txt
fine main
chiudo bozza.txt
```

- Crea sempre con `make_unique<T>(argomenti...)`: niente `new` nel codice.
- Per gli array dinamici esiste `make_unique<int[]>(n)`, ma di solito un `vector` è meglio.

## Possesso esclusivo: si sposta, non si copia
"Unique" significa che **un solo** `unique_ptr` alla volta possiede l'oggetto. Per questo non si può copiare (due proprietari lo cancellerebbero due volte), ma si può **spostare**: `std::move` trasferisce la proprietà e lascia vuoto l'originale.

```cpp run
#include <iostream>
#include <memory>
#include <vector>
using namespace std;

unique_ptr<int> crea(int v) { return make_unique<int>(v); }   // restituire sposta automaticamente

void consuma(unique_ptr<int> p) { cout << "consumo " << *p << endl; }   // prende la proprietà

int main() {
    unique_ptr<int> a = crea(7);
    // unique_ptr<int> b = a;            // errore: la copia è vietata
    unique_ptr<int> b = std::move(a);    // ora b possiede, a è vuoto
    cout << (a ? "a pieno" : "a vuoto") << ", b = " << *b << endl;
    vector<unique_ptr<int>> v;
    v.push_back(std::move(b));
    v.push_back(crea(9));
    for (const auto& p : v) cout << *p << " ";
    cout << endl;
    consuma(std::move(v[0]));
    cout << (v[0] ? "pieno" : "vuoto") << endl;
    return 0;
}
```

```output
a vuoto, b = 7
7 9 
consumo 7
vuoto
```

:::quiz
? Che cosa contiene `a` dopo `auto b = std::move(a);` se a era un unique_ptr?
- Una copia dell'oggetto
- Un puntatore pendente
+ Niente: a è vuoto (nullptr), il possesso è passato a b
> Lo spostamento lascia l'origine in uno stato valido e vuoto.
:::

## Come passare gli smart pointer alle funzioni
Il tipo del parametro comunica le **intenzioni**:

| Parametro | Significato |
|---|---|
| `T&` o `const T&` | la funzione **usa** l'oggetto, non le interessa chi lo possiede (scelta più comune) |
| `T*` | come sopra, ma l'oggetto può mancare (`nullptr`) |
| `unique_ptr<T>` | la funzione **prende la proprietà** (chi chiama deve fare `std::move`) |
| `unique_ptr<T>&` | la funzione può **sostituire** l'oggetto posseduto dal chiamante (raro) |

> Per passare l'oggetto a una funzione che lo usa soltanto: `usa(*p)` oppure `usa(p.get())`. `get()` restituisce il puntatore nudo **senza** cedere la proprietà.

:::quiz
? Una funzione deve solo stampare un oggetto posseduto da un unique_ptr. Che parametro usare?
- `unique_ptr<T> p`
  ! Prenderebbe la proprietà: l'oggetto verrebbe distrutto alla fine della funzione.
+ `const T& t`, chiamandola con `stampa(*p)`
- `unique_ptr<T>& p`
> Le funzioni che usano un oggetto non devono preoccuparsi di come è posseduto.
:::

:::sfida
Implementa una **pila di comandi annullabili**: un'interfaccia `Comando` con `virtual void esegui(int& valore)` e `virtual void annulla(int& valore)`, e due comandi concreti `Somma(n)` e `Moltiplica(n)`.

Il programma legge comandi `+ n`, `* n` e `undo`: esegue i primi due sul valore (inizialmente 0) e li conserva in un `vector<unique_ptr<Comando>>`; `undo` annulla l'ultimo comando e lo rimuove (se non ce ne sono, non fa nulla). Dopo ogni riga stampa il valore. (Per annullare `* n` dividi per n: nei test n non è mai 0.)

```cpp starter
#include <iostream>
#include <memory>
#include <string>
#include <vector>
using namespace std;

// scrivi Comando, Somma e Moltiplica

int main() {
    int valore = 0;
    vector<unique_ptr<Comando>> storia;
    string op;
    while (cin >> op) {
        // gestisci +, * e undo
        cout << valore << endl;
    }
    return 0;
}
```

```test
+ 5
* 3
+ 1
undo
undo
undo
undo
>>>
5
15
16
15
5
0
0
```

hint: Per eseguire: `auto c = make_unique<Somma>(n); c->esegui(valore); storia.push_back(std::move(c));`
hint: Per undo: `if (!storia.empty()) { storia.back()->annulla(valore); storia.pop_back(); }` — pop_back distrugge il comando.

```cpp solution
#include <iostream>
#include <memory>
#include <string>
#include <vector>
using namespace std;

class Comando {
public:
    virtual void esegui(int& v) = 0;
    virtual void annulla(int& v) = 0;
    virtual ~Comando() = default;
};

class Somma : public Comando {
public:
    explicit Somma(int n) : n(n) {}
    void esegui(int& v) override { v += n; }
    void annulla(int& v) override { v -= n; }
private:
    int n;
};

class Moltiplica : public Comando {
public:
    explicit Moltiplica(int n) : n(n) {}
    void esegui(int& v) override { v *= n; }
    void annulla(int& v) override { v /= n; }
private:
    int n;
};

int main() {
    int valore = 0;
    vector<unique_ptr<Comando>> storia;
    string op;
    while (cin >> op) {
        if (op == "undo") {
            if (!storia.empty()) {
                storia.back()->annulla(valore);
                storia.pop_back();
            }
        } else {
            int n;
            cin >> n;
            unique_ptr<Comando> c;
            if (op == "+") c = make_unique<Somma>(n);
            else c = make_unique<Moltiplica>(n);
            c->esegui(valore);
            storia.push_back(std::move(c));
        }
        cout << valore << endl;
    }
    return 0;
}
```
:::

:::recap
- `unique_ptr` possiede un oggetto e lo distrugge da solo; si crea con `make_unique`.
- Non si copia, si sposta con `std::move`; l'origine resta vuota.
- Restituire un unique_ptr da una funzione lo sposta automaticamente.
- Le funzioni che usano soltanto l'oggetto ricevono `T&`/`const T&` o `T*`, non lo smart pointer.
:::
