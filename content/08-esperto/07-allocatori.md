---
title: Allocatori e memory resource (pmr)
goal: Ridurre il costo delle allocazioni con arena, pool e i contenitori std::pmr.
minutes: 20
---

## Quanto costa new
Ogni `new` (e ogni crescita di `vector`, ogni nodo di `map` e `list`, ogni `string` lunga) chiede memoria all'allocatore generale del sistema. È un'operazione relativamente costosa (decine o centinaia di nanosecondi), può contendere un lock tra thread e frammenta la memoria. Nei programmi che allocano moltissimi oggetti piccoli e di breve durata (parser, motori di gioco, server) l'allocazione diventa spesso il collo di bottiglia.

Le strategie principali:

| Strategia | Idea | Ideale per |
|---|---|---|
| **arena / monotonic** | un grande blocco; ogni allocazione avanza un puntatore; si libera tutto insieme alla fine | dati con la stessa durata (una richiesta, un frame) |
| **pool** | blocchi di dimensione fissa riciclati | molti oggetti piccoli dello stesso tipo |
| **stack buffer** | i primi byte da un array locale, poi lo heap | contenitori di solito piccoli |

## std::pmr: allocatori intercambiabili
Il C++17 offre i **polymorphic memory resource** (header `<memory_resource>`): i contenitori `std::pmr::vector`, `std::pmr::string`, `std::pmr::map`… ricevono a runtime una **risorsa di memoria** da cui allocare.

```cpp run
#include <array>
#include <cstddef>
#include <iostream>
#include <memory_resource>
#include <string>
#include <vector>
using namespace std;

class Contatore : public pmr::memory_resource {      // risorsa "spia": conta e inoltra
public:
    explicit Contatore(pmr::memory_resource* up) : up(up) {}
    int allocazioni = 0;
private:
    void* do_allocate(size_t n, size_t al) override { allocazioni++; return up->allocate(n, al); }
    void do_deallocate(void* p, size_t n, size_t al) override { up->deallocate(p, n, al); }
    bool do_is_equal(const memory_resource& o) const noexcept override { return this == &o; }
    pmr::memory_resource* up;
};

int main() {
    Contatore heap(pmr::new_delete_resource());
    {
        pmr::vector<int> v(&heap);
        for (int i = 0; i < 1000; i++) v.push_back(i);
        cout << "heap, senza reserve: " << heap.allocazioni << " allocazioni" << endl;
    }
    array<byte, 64 * 1024> buffer;                                  // 64 KB sullo stack
    pmr::monotonic_buffer_resource arena(buffer.data(), buffer.size(), pmr::null_memory_resource());
    Contatore spia(&arena);
    {
        pmr::vector<pmr::string> parole(&spia);
        for (int i = 0; i < 100; i++) parole.emplace_back("parola numero " + to_string(i) + " abbastanza lunga");
        cout << "arena: " << spia.allocazioni << " allocazioni, nessuna dallo heap" << endl;
        cout << parole[42] << endl;
    }
    return 0;
}
```

```output
heap, senza reserve: 11 allocazioni
arena: 108 allocazioni, nessuna dallo heap
parola numero 42 abbastanza lunga
```

- `monotonic_buffer_resource` è un'arena: allocare costa quasi zero e `deallocate` non fa nulla; tutto viene liberato quando l'arena viene distrutta.
- Con `null_memory_resource()` come riserva, se il buffer finisce viene lanciato `bad_alloc` (utile per sistemi senza heap); di default la riserva è lo heap.
- I `pmr::string` **dentro** il `pmr::vector` ricevono automaticamente la stessa risorsa (propagazione).
- Esistono anche `unsynchronized_pool_resource` e `synchronized_pool_resource` (thread-safe).

:::quiz
? Che cosa succede a `deallocate` in una monotonic_buffer_resource?
+ Non fa niente: la memoria si libera tutta insieme quando la risorsa viene distrutta
- Restituisce subito la memoria al sistema
- Lancia un'eccezione
> È proprio questo a renderla velocissima.
:::

:::quiz
? Per quale caso è più adatta un'arena monotona?
+ Molti oggetti creati durante l'elaborazione di una richiesta e tutti inutili alla fine
- Una cache che vive per tutto il programma con inserimenti e rimozioni continui
- Un singolo oggetto enorme
> Stessa durata per tutti gli oggetti = si liberano insieme, gratis.
:::

:::sfida
Implementa una **arena** semplice fatta a mano: la classe `Arena` riceve una capacità in byte, possiede un buffer (`unique_ptr<byte[]>`) e offre `void* prendi(size_t n, size_t al)` che allinea l'offset corrente ad `al`, restituisce il puntatore e avanza; se lo spazio non basta restituisce `nullptr`. `void reset()` riporta l'offset a zero. `size_t usati() const`.

Il programma legge comandi `alloc N A` (N byte con allineamento A), `reset` e stampa dopo ogni `alloc` l'offset ottenuto (posizione rispetto all'inizio del buffer) oppure `pieno`, e dopo `reset` la scritta `reset`. La capacità è la prima riga dell'input.

```cpp starter
#include <cstddef>
#include <iostream>
#include <memory>
#include <string>
using namespace std;

class Arena {
public:
    explicit Arena(size_t cap) : cap(cap), buf(make_unique<byte[]>(cap)) {}
    void* prendi(size_t n, size_t al) { return nullptr; }
    void reset() {}
    size_t usati() const { return off; }
    const byte* base() const { return buf.get(); }
private:
    size_t cap, off = 0;
    unique_ptr<byte[]> buf;
};

int main() {
    size_t cap;
    cin >> cap;
    Arena a(cap);
    string cmd;
    while (cin >> cmd) {
        if (cmd == "reset") { a.reset(); cout << "reset" << endl; continue; }
        size_t n, al;
        cin >> n >> al;
        void* p = a.prendi(n, al);
        if (p) cout << static_cast<byte*>(p) - a.base() << endl;
        else cout << "pieno" << endl;
    }
    cout << "usati: " << a.usati() << endl;
    return 0;
}
```

```test
64
alloc 3 1
alloc 8 8
alloc 4 4
alloc 40 8
alloc 1 1
reset
alloc 16 16
>>>
0
8
16
24
pieno
reset
0
usati: 16
```

hint: Allineamento (al è una potenza di 2): `size_t inizio = (off + al - 1) & ~(al - 1);`
hint: `if (inizio + n > cap) return nullptr; off = inizio + n; return buf.get() + inizio;` — nota che le posizioni sono relative al buffer: se il buffer stesso è allineato a 16, gli allineamenti richiesti valgono anche per gli indirizzi reali.

```cpp solution
#include <cstddef>
#include <iostream>
#include <memory>
#include <string>
using namespace std;

class Arena {
public:
    explicit Arena(size_t cap) : cap(cap), buf(make_unique<byte[]>(cap)) {}
    void* prendi(size_t n, size_t al) {
        size_t inizio = (off + al - 1) & ~(al - 1);
        if (inizio + n > cap) return nullptr;
        off = inizio + n;
        return buf.get() + inizio;
    }
    void reset() { off = 0; }
    size_t usati() const { return off; }
    const byte* base() const { return buf.get(); }
private:
    size_t cap, off = 0;
    unique_ptr<byte[]> buf;
};

int main() {
    size_t cap;
    cin >> cap;
    Arena a(cap);
    string cmd;
    while (cin >> cmd) {
        if (cmd == "reset") { a.reset(); cout << "reset" << endl; continue; }
        size_t n, al;
        cin >> n >> al;
        void* p = a.prendi(n, al);
        if (p) cout << static_cast<byte*>(p) - a.base() << endl;
        else cout << "pieno" << endl;
    }
    cout << "usati: " << a.usati() << endl;
    return 0;
}
```
:::

:::recap
- Le allocazioni generali sono costose; molti oggetti piccoli possono dominare i tempi.
- Arena (monotonic), pool e buffer locali riducono drasticamente il costo.
- `std::pmr` permette di scegliere la risorsa di memoria a runtime per tutti i contenitori.
- Allineare un offset: `(off + al - 1) & ~(al - 1)` con al potenza di 2.
:::
