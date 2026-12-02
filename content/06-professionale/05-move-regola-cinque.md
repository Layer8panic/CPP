---
title: La regola del cinque e il copy-and-swap
goal: Scrivere una classe che gestisce una risorsa con tutte e cinque le funzioni speciali, in modo corretto e sicuro.
minutes: 20
---

## Le cinque funzioni speciali
Una classe che gestisce **direttamente** una risorsa (memoria grezza, un handle di sistema) deve definire tutte e cinque le funzioni speciali:

| Funzione | Firma |
|---|---|
| distruttore | `~T()` |
| costruttore di copia | `T(const T&)` |
| assegnamento di copia | `T& operator=(const T&)` |
| costruttore di spostamento | `T(T&&) noexcept` |
| assegnamento di spostamento | `T& operator=(T&&) noexcept` |

Ricorda però la gerarchia: **regola dello zero** prima di tutto (usa membri che si gestiscono da soli); la regola del cinque è per le poche classi "di basso livello" che incapsulano una risorsa, così che tutto il resto del programma possa seguire la regola dello zero.

## Un array dinamico fatto bene
```cpp run
#include <algorithm>
#include <cstddef>
#include <iostream>
#include <utility>
using namespace std;

class Array {
public:
    explicit Array(size_t n = 0) : n(n), dati(n ? new int[n]{} : nullptr) {}
    ~Array() { delete[] dati; }

    Array(const Array& o) : n(o.n), dati(o.n ? new int[o.n] : nullptr) {     // copia profonda
        copy(o.dati, o.dati + n, dati);
    }
    Array(Array&& o) noexcept : n(o.n), dati(o.dati) {                         // ruba
        o.n = 0;
        o.dati = nullptr;                                                      // l'origine resta valida
    }
    Array& operator=(Array o) noexcept {      // copy-and-swap: o è già una copia (o uno spostamento)
        swap(*this, o);
        return *this;                          // il vecchio contenuto muore con o
    }
    friend void swap(Array& a, Array& b) noexcept {
        using std::swap;
        swap(a.n, b.n);
        swap(a.dati, b.dati);
    }

    int& operator[](size_t i) { return dati[i]; }
    size_t size() const { return n; }
private:
    size_t n;
    int* dati;
};

int main() {
    Array a(3);
    a[0] = 7;
    Array b = a;              // copia profonda
    b[0] = 99;
    Array c = std::move(a);   // spostamento: a resta vuoto
    Array d;
    d = c;                    // assegnamento di copia (via copy-and-swap)
    cout << b[0] << " " << c[0] << " " << d[0] << " " << a.size() << endl;
    d = Array(5);             // assegnamento di spostamento
    cout << d.size() << endl;
    return 0;
}
```

```output
99 7 7 0
5
```

Punti chiave:

- la copia è **profonda**: alloca nuova memoria e copia i valori (altrimenti due oggetti libererebbero lo stesso blocco);
- lo spostamento **ruba** il puntatore e lascia l'origine vuota ma **valida** (il suo distruttore farà `delete[] nullptr`, che è lecito);
- l'operatore di assegnamento con **copy-and-swap** riceve il parametro **per valore**: un'unica funzione gestisce sia copia sia spostamento, è sicura anche nell'auto-assegnamento (`a = a`) e offre la **garanzia forte** (se la copia fallisce, `*this` non è stato toccato).

:::quiz
? Perché il costruttore di spostamento mette `o.dati = nullptr`?
+ Perché il distruttore di o non deve liberare la memoria che ora appartiene al nuovo oggetto
- Per risparmiare memoria
- Perché il C++ lo richiede sintatticamente
> Altrimenti due oggetti libererebbero lo stesso blocco: double free.
:::

## Perché noexcept conta
`std::vector`, quando cresce, deve trasferire gli elementi nel nuovo blocco. Se lo spostamento potesse lanciare un'eccezione a metà, gli elementi già spostati sarebbero persi e la garanzia forte di `push_back` sarebbe violata. Per questo `vector` **sposta solo se il costruttore di spostamento è `noexcept`**, altrimenti copia (molto più lentamente). Dimenticare `noexcept` può rendere un programma **molto** più lento senza nessun messaggio.

:::quiz
? Che cosa succede se il costruttore di spostamento di un tipo non è noexcept e un vector di quel tipo si riallochi?
- Non compila
+ Il vector copia gli elementi invece di spostarli
- Il vector sposta comunque
> È il prezzo della garanzia forte: meglio una copia lenta che uno stato corrotto.
:::

:::sfida
Completa la classe `Testo` che gestisce **a mano** una stringa C (`char*` allocato con `new[]`, terminato da `'\0'`) applicando la **regola del cinque** con copy-and-swap. Deve supportare: costruttore da `const char*`, `size()`, `c_str()`, e l'operatore `+=` che concatena. Il `main` controlla copie indipendenti, spostamenti e auto-assegnamento.

```cpp starter
#include <cstring>
#include <iostream>
#include <utility>
using namespace std;

class Testo {
public:
    explicit Testo(const char* s = "") : n(strlen(s)), p(new char[n + 1]) { memcpy(p, s, n + 1); }
    // distruttore, copia, spostamento, assegnamento (copy-and-swap), swap
    Testo& operator+=(const Testo& o) {
        // alloca n + o.n + 1, copia entrambe, libera il vecchio
        return *this;
    }
    size_t size() const { return n; }
    const char* c_str() const { return p; }
private:
    size_t n;
    char* p;
};

int main() {
    Testo a("ciao");
    Testo b = a;
    b += Testo(" mondo");
    Testo c = std::move(b);
    a = a;
    Testo d;
    d = c;
    d += d;
    cout << a.c_str() << "|" << b.size() << "|" << c.c_str() << "|" << d.c_str() << endl;
    return 0;
}
```

```test
ciao|0|ciao mondo|ciao mondociao mondo
```

hint: Spostamento: `Testo(Testo&& o) noexcept : n(o.n), p(o.p) { o.n = 0; o.p = nullptr; }` — e attenzione: dopo lo spostamento `b.size()` deve valere 0.
hint: `+=`: `char* q = new char[n + o.n + 1]; memcpy(q, p, n); memcpy(q + n, o.p, o.n + 1); size_t nn = n + o.n; delete[] p; p = q; n = nn;` — calcola tutto prima di liberare `p`, perché con `d += d` l'oggetto `o` è lo stesso!

```cpp solution
#include <cstring>
#include <iostream>
#include <utility>
using namespace std;

class Testo {
public:
    explicit Testo(const char* s = "") : n(strlen(s)), p(new char[n + 1]) { memcpy(p, s, n + 1); }
    ~Testo() { delete[] p; }
    Testo(const Testo& o) : n(o.n), p(new char[o.n + 1]) { memcpy(p, o.p, n + 1); }
    Testo(Testo&& o) noexcept : n(o.n), p(o.p) { o.n = 0; o.p = nullptr; }
    Testo& operator=(Testo o) noexcept { swap(*this, o); return *this; }
    friend void swap(Testo& a, Testo& b) noexcept {
        std::swap(a.n, b.n);
        std::swap(a.p, b.p);
    }
    Testo& operator+=(const Testo& o) {
        size_t nn = n + o.n;
        char* q = new char[nn + 1];
        memcpy(q, p, n);
        memcpy(q + n, o.p, o.n);
        q[nn] = '\0';
        delete[] p;
        p = q;
        n = nn;
        return *this;
    }
    size_t size() const { return n; }
    const char* c_str() const { return p ? p : ""; }
private:
    size_t n;
    char* p;
};

int main() {
    Testo a("ciao");
    Testo b = a;
    b += Testo(" mondo");
    Testo c = std::move(b);
    a = a;
    Testo d;
    d = c;
    d += d;
    cout << a.c_str() << "|" << b.size() << "|" << c.c_str() << "|" << d.c_str() << endl;
    return 0;
}
```
:::

:::recap
- Le classi che gestiscono risorse grezze definiscono le cinque funzioni speciali.
- Copia profonda; spostamento che ruba e lascia l'origine vuota ma valida.
- Copy-and-swap: un solo operatore di assegnamento, sicuro e con garanzia forte.
- Gli spostamenti devono essere noexcept, altrimenti i contenitori copiano.
:::
