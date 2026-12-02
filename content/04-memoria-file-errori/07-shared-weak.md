---
title: shared_ptr e weak_ptr: possesso condiviso
goal: Condividere oggetti tra più proprietari ed evitare i cicli di riferimenti.
minutes: 20
---

## Più proprietari, un solo oggetto
A volte un oggetto non ha un unico proprietario naturale: una texture usata da più personaggi di un gioco, un documento aperto in più finestre. `std::shared_ptr<T>` tiene un **contatore dei riferimenti**: ogni copia lo incrementa, ogni distruzione lo decrementa, e quando arriva a zero l'oggetto viene distrutto.

```cpp run
#include <iostream>
#include <memory>
#include <string>
using namespace std;

struct Texture {
    string file;
    explicit Texture(string f) : file(f) { cout << "carico " << file << endl; }
    ~Texture() { cout << "libero " << file << endl; }
};

int main() {
    shared_ptr<Texture> a = make_shared<Texture>("erba.png");
    cout << "proprietari: " << a.use_count() << endl;
    {
        shared_ptr<Texture> b = a;              // copia: contatore a 2
        cout << "proprietari: " << a.use_count() << endl;
    }                                           // b muore: contatore a 1
    cout << "proprietari: " << a.use_count() << endl;
    a.reset();                                  // contatore a 0: distrutto
    cout << "fine" << endl;
    return 0;
}
```

```output
carico erba.png
proprietari: 1
proprietari: 2
proprietari: 1
libero erba.png
fine
```

>! `shared_ptr` ha un costo: un blocco di controllo con i contatori e incrementi **atomici** (sicuri tra thread) a ogni copia. Usalo solo quando il possesso è davvero condiviso. La scelta predefinita resta `unique_ptr`, che si può sempre convertire in `shared_ptr` in seguito.

:::quiz
? Quando viene distrutto un oggetto gestito da shared_ptr?
- Alla fine del blocco in cui è stato creato
+ Quando l'ultimo shared_ptr che lo possiede viene distrutto o resettato
- Quando si chiama delete
> Il contatore dei riferimenti tiene traccia dei proprietari; a zero, l'oggetto viene distrutto.
:::

## Il problema dei cicli e weak_ptr
Se due oggetti si possiedono a vicenda con `shared_ptr`, i contatori non arrivano mai a zero: **memory leak**, anche senza nessun `new`. Esempio: un genitore possiede i figli, e ogni figlio ha un puntatore al genitore.

La soluzione è `std::weak_ptr`: un riferimento che **osserva** senza possedere (non incrementa il contatore). Per usare l'oggetto si chiama `lock()`, che restituisce uno `shared_ptr` (vuoto se l'oggetto è già stato distrutto).

```cpp run
#include <iostream>
#include <memory>
#include <string>
#include <vector>
using namespace std;

struct Cartella {
    string nome;
    weak_ptr<Cartella> genitore;              // osserva, non possiede
    vector<shared_ptr<Cartella>> figlie;      // possiede
    explicit Cartella(string n) : nome(n) {}
    ~Cartella() { cout << "elimino " << nome << endl; }
};

int main() {
    auto radice = make_shared<Cartella>("radice");
    auto doc = make_shared<Cartella>("documenti");
    doc->genitore = radice;
    radice->figlie.push_back(doc);
    if (auto g = doc->genitore.lock()) cout << doc->nome << " sta in " << g->nome << endl;
    doc.reset();
    radice.reset();      // senza weak_ptr questo non libererebbe nulla
    cout << "fine" << endl;
    return 0;
}
```

```output
documenti sta in radice
elimino radice
elimino documenti
fine
```

:::quiz
? Perché `genitore` è un weak_ptr e non uno shared_ptr?
+ Per evitare un ciclo di possesso che impedirebbe la distruzione
- Perché weak_ptr è più veloce da dereferenziare
- Perché un figlio non può conoscere il genitore
> Possesso nel verso genitore → figli, semplice osservazione nel verso opposto.
:::

## Riepilogo: quale puntatore?
| Situazione | Scelta |
|---|---|
| Un solo proprietario (caso comune) | `unique_ptr` |
| Proprietà davvero condivisa | `shared_ptr` |
| Osservare un oggetto condiviso senza tenerlo in vita, rompere cicli | `weak_ptr` |
| Usare un oggetto senza possederlo | riferimento o puntatore nudo |

:::sfida
Simula una **cache di immagini**: una `map` (dizionario, Corso 5; qui ti basta sapere che `cache[nome]` accede alla voce con quel nome) da nome a `weak_ptr<Immagine>`. La funzione `shared_ptr<Immagine> carica(const string& nome)` restituisce l'immagine dalla cache se è ancora viva, altrimenti la crea (stampando `carico NOME`) e la memorizza.

`Immagine` stampa `libero NOME` nel distruttore. Completa senza modificare `main`.

```cpp starter
#include <iostream>
#include <map>
#include <memory>
#include <string>
using namespace std;

struct Immagine {
    string nome;
    explicit Immagine(string n) : nome(n) { cout << "carico " << nome << endl; }
    ~Immagine() { cout << "libero " << nome << endl; }
};

map<string, weak_ptr<Immagine>> cache;

shared_ptr<Immagine> carica(const string& nome) {
    // completa
    return nullptr;
}

int main() {
    auto a = carica("logo");
    auto b = carica("logo");            // dalla cache: nessun "carico"
    cout << "stessa? " << (a == b ? "si" : "no") << endl;
    a.reset();
    b.reset();                          // ora "logo" viene liberato
    auto c = carica("logo");            // va ricaricato
    auto d = carica("sfondo");
    cout << "fine" << endl;
    return 0;
}
```

```test
carico logo
stessa? si
libero logo
carico logo
carico sfondo
fine
libero sfondo
libero logo
```

hint: `if (auto p = cache[nome].lock()) return p;` restituisce l'immagine se è ancora viva.
hint: Altrimenti: `auto p = make_shared<Immagine>(nome); cache[nome] = p; return p;`

```cpp solution
#include <iostream>
#include <map>
#include <memory>
#include <string>
using namespace std;

struct Immagine {
    string nome;
    explicit Immagine(string n) : nome(n) { cout << "carico " << nome << endl; }
    ~Immagine() { cout << "libero " << nome << endl; }
};

map<string, weak_ptr<Immagine>> cache;

shared_ptr<Immagine> carica(const string& nome) {
    if (auto p = cache[nome].lock()) return p;
    auto p = make_shared<Immagine>(nome);
    cache[nome] = p;
    return p;
}

int main() {
    auto a = carica("logo");
    auto b = carica("logo");
    cout << "stessa? " << (a == b ? "si" : "no") << endl;
    a.reset();
    b.reset();
    auto c = carica("logo");
    auto d = carica("sfondo");
    cout << "fine" << endl;
    return 0;
}
```
:::

:::recap
- `shared_ptr` conta i proprietari e distrugge l'oggetto quando arrivano a zero.
- Ha un costo (contatori atomici): usalo solo se il possesso è davvero condiviso.
- I cicli di shared_ptr causano leak: rompili con `weak_ptr`.
- `weak_ptr::lock()` restituisce uno shared_ptr valido o vuoto.
:::
