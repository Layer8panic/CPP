---
title: Template di classe
goal: Creare contenitori e strutture generiche con template di classe.
minutes: 20
---

## Classi generiche
Come le funzioni, anche le classi possono essere template. È così che sono fatti `vector<T>`, `map<K, V>`, `optional<T>`. Proviamo a scrivere una pila generica con capacità massima:

```cpp run
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>
using namespace std;

template <typename T>
class Pila {
public:
    void push(const T& x) { dati.push_back(x); }
    T pop() {
        if (dati.empty()) throw out_of_range("pila vuota");
        T x = dati.back();
        dati.pop_back();
        return x;
    }
    const T& top() const { return dati.back(); }
    bool vuota() const { return dati.empty(); }
    size_t size() const { return dati.size(); }
private:
    vector<T> dati;
};

int main() {
    Pila<int> a;
    a.push(1); a.push(2); a.push(3);
    cout << a.pop() << a.pop() << endl;
    Pila<string> b;
    b.push("ciao");
    cout << b.top() << " " << b.size() << endl;
    Pila c = a;                       // CTAD: il tipo Pila<int> viene dedotto
    cout << c.size() << endl;
    return 0;
}
```

```output
32
ciao 1
1
```

- Dentro la classe si usa `T` come un tipo qualsiasi.
- Si istanzia indicando il tipo: `Pila<int>`. Da C++17, con la **CTAD** (deduzione degli argomenti del template di classe) spesso si può omettere: `vector v = {1, 2, 3};` è un `vector<int>`.
- Se definisci un metodo **fuori** dalla classe, va ripetuto il template: `template <typename T> T Pila<T>::pop() { ... }`.

:::quiz
? Che tipo ha `std::pair p{1, 2.5};` grazie alla CTAD?
- pair<int, int>
+ pair<int, double>
- Non compila
> Ogni parametro viene dedotto dal suo argomento.
:::

## Specializzare il comportamento
A volte per un tipo particolare serve un'implementazione diversa. Una **specializzazione** fornisce una versione dedicata (la vedrai a fondo nel Corso 7). Un esempio più semplice e molto comune: un **parametro valore** per fissare la capacità di un buffer circolare a tempo di compilazione:

```cpp run
#include <array>
#include <iostream>
using namespace std;

template <typename T, size_t N>
class Circolare {                      // tiene solo gli ultimi N valori
public:
    void aggiungi(const T& x) { dati[(inizio + n) % N] = x; if (n < N) n++; else inizio = (inizio + 1) % N; }
    template <typename F>
    void per_ogni(F f) const { for (size_t i = 0; i < n; i++) f(dati[(inizio + i) % N]); }
private:
    array<T, N> dati{};
    size_t inizio = 0, n = 0;
};

int main() {
    Circolare<int, 3> ultimi;
    for (int i = 1; i <= 5; i++) ultimi.aggiungi(i * 10);
    ultimi.per_ogni([](int x) { cout << x << " "; });
    cout << endl;
    return 0;
}
```

```output
30 40 50 
```

> `per_ogni` è un **template di metodo** dentro un template di classe: accetta qualsiasi cosa sia chiamabile (lambda, funzione, oggetto funzione).

:::quiz
? `Circolare<double, 5>` e `Circolare<double, 6>` sono lo stesso tipo?
- Sì, cambia solo la capacità
+ No: argomenti del template diversi producono tipi diversi
- Dipende dal compilatore
> Ogni combinazione di argomenti genera una classe distinta.
:::

:::sfida
Scrivi il template di classe `Statistiche<T>` che accumula valori numerici e offre:

- `void aggiungi(T x)`;
- `size_t conteggio() const`;
- `T minimo() const`, `T massimo() const` (lancia `logic_error("vuoto")` se non ci sono valori);
- `double media() const`.

Il `main` lo usa con `int` e con `double`.

```cpp starter
#include <iostream>
#include <stdexcept>
using namespace std;

// scrivi Statistiche<T>

int main() {
    Statistiche<int> a;
    for (int x : {4, 9, 1, 6}) a.aggiungi(x);
    cout << a.conteggio() << " " << a.minimo() << " " << a.massimo() << " " << a.media() << endl;
    Statistiche<double> b;
    b.aggiungi(2.5);
    b.aggiungi(-1.5);
    cout << b.minimo() << " " << b.massimo() << " " << b.media() << endl;
    Statistiche<int> vuota;
    try { vuota.minimo(); } catch (const logic_error& e) { cout << "errore: " << e.what() << endl; }
    return 0;
}
```

```test
4 1 9 5
-1.5 2.5 0.5
errore: vuoto
```

hint: Membri: `size_t n = 0; T mn{}, mx{}; double somma = 0;` — al primo valore inizializza mn e mx con x.
hint: `T minimo() const { if (n == 0) throw logic_error("vuoto"); return mn; }`

```cpp solution
#include <iostream>
#include <stdexcept>
using namespace std;

template <typename T>
class Statistiche {
public:
    void aggiungi(T x) {
        if (n == 0 || x < mn) mn = x;
        if (n == 0 || mx < x) mx = x;
        somma += x;
        n++;
    }
    size_t conteggio() const { return n; }
    T minimo() const { controlla(); return mn; }
    T massimo() const { controlla(); return mx; }
    double media() const { controlla(); return somma / n; }
private:
    void controlla() const { if (n == 0) throw logic_error("vuoto"); }
    size_t n = 0;
    T mn{}, mx{};
    double somma = 0;
};

int main() {
    Statistiche<int> a;
    for (int x : {4, 9, 1, 6}) a.aggiungi(x);
    cout << a.conteggio() << " " << a.minimo() << " " << a.massimo() << " " << a.media() << endl;
    Statistiche<double> b;
    b.aggiungi(2.5);
    b.aggiungi(-1.5);
    cout << b.minimo() << " " << b.massimo() << " " << b.media() << endl;
    Statistiche<int> vuota;
    try { vuota.minimo(); } catch (const logic_error& e) { cout << "errore: " << e.what() << endl; }
    return 0;
}
```
:::

:::recap
- Un template di classe genera una classe per ogni combinazione di argomenti.
- Con la CTAD (C++17) gli argomenti si possono spesso dedurre.
- I parametri valore (`size_t N`) fissano caratteristiche a compilazione.
- I metodi template permettono di accettare qualsiasi funzione o lambda.
:::
