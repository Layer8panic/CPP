---
title: Linkage, ABI e librerie statiche e dinamiche
goal: Capire name mangling, extern "C", librerie statiche e dinamiche e la stabilità dell'ABI.
minutes: 20
---

## Name mangling ed extern "C"
In C++ più funzioni possono avere lo stesso nome (overloading, namespace, classi). Per distinguerle nei file oggetto il compilatore **decora** i nomi includendo namespace e tipi dei parametri: è il **name mangling**. Con g++, `geo::distanza(double, double)` diventa qualcosa come `_ZN3geo8distanzaEdd`. Lo strumento `c++filt` fa l'operazione inversa.

Il C invece non decora i nomi. Per rendere una funzione C++ chiamabile da C (o da Python, Rust, C# tramite FFI) si usa `extern "C"`, che disattiva il mangling (e quindi non ammette overloading):

```cpp
extern "C" {
    // interfaccia C stabile per una libreria C++
    typedef struct Motore Motore;                    // tipo opaco
    Motore* motore_crea(int potenza);
    int motore_avvia(Motore* m);                     // restituisce un codice di errore
    void motore_distruggi(Motore* m);
}
```

>! Le eccezioni **non** devono mai attraversare un confine `extern "C"`: ogni funzione dell'interfaccia C cattura tutto (`catch (...)`) e restituisce un codice di errore.

:::quiz
? Perché `extern "C"` non permette di sovraccaricare una funzione?
+ Perché senza name mangling due funzioni con lo stesso nome avrebbero lo stesso simbolo
- Perché il C non ha i tipi
- Perché extern "C" vale solo per le variabili
> Il nome nel file oggetto è il nome nudo della funzione.
:::

## Linkage
| Linkage | Significato | Come si ottiene |
|---|---|---|
| **esterno** | il nome è visibile agli altri file del programma | default per funzioni e variabili globali non-const |
| **interno** | il nome è privato del file | `static` a livello di file o namespace anonimo; `const`/`constexpr` globali |
| **nessuno** | visibile solo nel suo scope | variabili locali |
| **modulo** (C++20) | visibile solo dentro il modulo | entità non esportate di un modulo |

## Librerie statiche e dinamiche
| | Statica (`.a`, `.lib`) | Dinamica (`.so`, `.dll`, `.dylib`) |
|---|---|---|
| quando viene collegata | al link: il codice viene **copiato** nell'eseguibile | al caricamento o durante l'esecuzione |
| eseguibile | più grande, autosufficiente | più piccolo, serve la libreria installata |
| aggiornamenti | ricompilare l'eseguibile | sostituire la libreria (se l'ABI è compatibile!) |
| condivisione | ogni programma ha la sua copia | una copia in memoria per tutti |

```text
# statica
g++ -c geo.cpp && ar rcs libgeo.a geo.o
g++ main.cpp -L. -lgeo -o app
# dinamica (Linux)
g++ -fPIC -shared geo.cpp -o libgeo.so
g++ main.cpp -L. -lgeo -o app && LD_LIBRARY_PATH=. ./app
```

## L'ABI: il contratto binario
L'**API** è il contratto a livello di codice sorgente; l'**ABI** (*Application Binary Interface*) è il contratto a livello **binario**: dimensione e layout dei tipi, convenzioni di chiamata, nomi decorati, layout delle vtable. Se una libreria dinamica cambia ABI, i programmi già compilati si rompono **senza ricompilare** (crash, dati corrotti), anche se l'API sembra identica.

Cose che rompono l'ABI: aggiungere/riordinare membri dati di una classe esposta, aggiungere una funzione virtuale, cambiare i parametri di una funzione, cambiare le opzioni del compilatore che influenzano il layout. Tecniche per mantenerlo stabile: **pImpl** (lezione 9), interfacce C opache, **versionamento dei simboli** e numeri di versione semantici (MAJOR cambia quando si rompe l'ABI).

:::quiz
? Una libreria dinamica aggiunge un membro privato a una classe esposta negli header. I programmi già compilati…
+ possono rompersi, perché la dimensione e il layout della classe sono cambiati (ABI rotta)
- funzionano sempre, perché il membro è privato
- vengono aggiornati automaticamente
> private riguarda l'accesso nel sorgente, non il layout binario. pImpl evita il problema.
:::

:::sfida
Scrivi un piccolo **demangler** per un sottoinsieme semplificato del mangling di g++ (Itanium ABI), per funzioni libere:

- il nome inizia con `_Z`;
- poi o un nome semplice `<lunghezza><nome>` (es. `5somma`), oppure un nome con namespace `N<lunghezza><nome>...E` (es. `N3geo8distanzaE` → `geo::distanza`);
- poi i tipi dei parametri, un carattere ciascuno: `i`=int, `d`=double, `c`=char, `b`=bool, `l`=long, `f`=float, `v`=void (nessun parametro); `P` davanti a un tipo indica un puntatore (es. `Pc` → `char*`), `K` indica const (es. `PKc` → `const char*`).

Stampa la firma demangled, ad esempio `geo::distanza(double, double)`. Se il nome non inizia con `_Z`, stampalo così com'è (è un simbolo C).

```cpp starter
#include <cctype>
#include <iostream>
#include <string>
using namespace std;

string demangle(const string& s) {
    return s;
}

int main() {
    string s;
    while (cin >> s) cout << demangle(s) << endl;
    return 0;
}
```

```test
_Z5sommaii
_ZN3geo8distanzaEdd
_ZN2io5print6formatEPKci
_Z4mainv
printf
_Z3fooPPc
>>>
somma(int, int)
geo::distanza(double, double)
io::print::format(const char*, int)
main()
printf
foo(char**)
```

hint: Funzione di supporto per leggere `<lunghezza><nome>` da una posizione: leggi le cifre con `isdigit`, convertile, poi prendi `substr(pos, lunghezza)`.
hint: Per i tipi: leggi ricorsivamente — se il carattere è `P` il risultato è `tipo_successivo + "*"`, se è `K` è `"const " + tipo_successivo`; altrimenti mappa la lettera. `v` da solo significa lista vuota.

```cpp solution
#include <cctype>
#include <iostream>
#include <string>
using namespace std;

string leggi_nome(const string& s, size_t& i) {
    size_t n = 0;
    while (i < s.size() && isdigit((unsigned char)s[i])) n = n * 10 + (s[i++] - '0');
    string r = s.substr(i, n);
    i += n;
    return r;
}

string leggi_tipo(const string& s, size_t& i) {
    char c = s[i++];
    if (c == 'P') return leggi_tipo(s, i) + "*";
    if (c == 'K') return "const " + leggi_tipo(s, i);
    switch (c) {
        case 'i': return "int";
        case 'd': return "double";
        case 'c': return "char";
        case 'b': return "bool";
        case 'l': return "long";
        case 'f': return "float";
        case 'v': return "void";
    }
    return "?";
}

string demangle(const string& s) {
    if (s.rfind("_Z", 0) != 0) return s;
    size_t i = 2;
    string nome;
    if (s[i] == 'N') {
        i++;
        while (i < s.size() && s[i] != 'E') nome += (nome.empty() ? "" : "::") + leggi_nome(s, i);
        i++;
    } else {
        nome = leggi_nome(s, i);
    }
    string par;
    if (i < s.size() && s[i] == 'v' && i + 1 == s.size()) i++;
    while (i < s.size()) par += (par.empty() ? "" : ", ") + leggi_tipo(s, i);
    return nome + "(" + par + ")";
}

int main() {
    string s;
    while (cin >> s) cout << demangle(s) << endl;
    return 0;
}
```
:::

:::recap
- Il name mangling codifica namespace e tipi nei simboli; `extern "C"` lo disattiva per l'interoperabilità.
- Linkage esterno, interno e di modulo determinano la visibilità tra file.
- Librerie statiche vengono copiate nell'eseguibile, dinamiche caricate a runtime.
- L'ABI è il contratto binario: pImpl, interfacce C opache e versionamento lo mantengono stabile.
:::
