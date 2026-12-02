---
title: const, static e this
goal: Usare metodi const, membri statici e il puntatore this.
minutes: 20
---

## Metodi const
Un oggetto dichiarato `const` (o ricevuto come `const&`) può chiamare **solo** metodi marcati `const`, cioè metodi che promettono di non modificarlo. Dimenticare `const` sui metodi di lettura è uno degli errori più comuni:

```cpp
class Cerchio {
public:
    explicit Cerchio(double r) : raggio(r) {}
    double area() const { return 3.14159 * raggio * raggio; }   // ok: legge soltanto
    void scala(double k) { raggio *= k; }                         // modifica: non const
private:
    double raggio;
};

void stampa(const Cerchio& c) {
    cout << c.area();     // ok
    // c.scala(2);        // errore: scala non è const
}
```

Regola: **ogni metodo che non modifica l'oggetto va marcato `const`**. Se un metodo non è const, g++ rifiuterà di chiamarlo su un oggetto const con un errore che contiene *discards qualifiers*.

:::quiz
? Un metodo `int getEta()` senza `const` viene chiamato su un `const Persona& p`. Che cosa succede?
- Funziona normalmente
+ Errore di compilazione
- Funziona ma con un avviso
> Il compilatore non può sapere se getEta modifica l'oggetto: senza const la chiamata è vietata.
:::

## Membri static: appartengono alla classe
Un membro `static` non appartiene a un singolo oggetto ma alla **classe intera**: ne esiste una sola copia condivisa. Un metodo `static` non ha un oggetto su cui lavorare e si chiama con `Classe::metodo()`.

```cpp run
#include <iostream>
#include <string>
using namespace std;

class Utente {
public:
    explicit Utente(string n) : nome(n), id(++creati) {}
    static int totale() { return creati; }
    void presenta() const { cout << "#" << id << " " << nome << endl; }
private:
    string nome;
    int id;
    static inline int creati = 0;   // C++17: definizione direttamente nella classe
};

int main() {
    Utente a("Ada"), b("Grace"), c("Linus");
    b.presenta();
    cout << "Creati: " << Utente::totale() << endl;
    return 0;
}
```

```output
#2 Grace
Creati: 3
```

> `static inline` (C++17) evita di dover scrivere la definizione fuori dalla classe, come facevi nella lezione precedente.

## Il puntatore this
Dentro un metodo, `this` è un **puntatore** all'oggetto su cui il metodo è stato chiamato. Lo userai spesso in due situazioni:

1. distinguere un membro da un parametro con lo stesso nome: `this->nome = nome;`
2. restituire l'oggetto stesso per **concatenare** le chiamate (*method chaining*):

```cpp run
#include <iostream>
#include <string>
using namespace std;

class Messaggio {
public:
    Messaggio& aggiungi(const string& s) { testo += s; return *this; }
    Messaggio& spazio() { testo += ' '; return *this; }
    const string& get() const { return testo; }
private:
    string testo;
};

int main() {
    Messaggio m;
    m.aggiungi("Ciao").spazio().aggiungi("a").spazio().aggiungi("tutti");
    cout << m.get() << endl;
    return 0;
}
```

```output
Ciao a tutti
```

`*this` è l'oggetto stesso; restituendolo per riferimento (`Messaggio&`) la chiamata successiva lavora sullo stesso oggetto.

:::quiz
? Perché `aggiungi` restituisce `Messaggio&` e non `Messaggio`?
+ Perché le chiamate successive devono modificare lo stesso oggetto, non una copia
- Perché è più corto da scrivere
- Perché i metodi non possono restituire oggetti per valore
> Restituendo una copia, `.spazio()` modificherebbe la copia e il messaggio originale resterebbe "Ciao".
:::

:::sfida
Scrivi la classe `Carrello` con:

- `Carrello& aggiungi(const string& articolo, double prezzo)` che restituisce `*this`;
- `double totale() const`;
- `int articoli() const`;
- un membro **static** `static inline int carrelli = 0;` incrementato nel costruttore di default, con `static int creati()`.

Completa il programma senza modificare `main`.

```cpp starter
#include <iostream>
#include <string>
#include <vector>
using namespace std;

// scrivi la classe Carrello

void riepilogo(const Carrello& c) {
    cout << c.articoli() << " articoli, totale " << c.totale() << endl;
}

int main() {
    Carrello a;
    a.aggiungi("pane", 1.5).aggiungi("latte", 1.2).aggiungi("caffe", 4.3);
    Carrello b;
    b.aggiungi("libro", 18);
    riepilogo(a);
    riepilogo(b);
    cout << "Carrelli: " << Carrello::creati() << endl;
    return 0;
}
```

```test
3 articoli, totale 7
1 articoli, totale 18
Carrelli: 2
```

hint: Memorizza i prezzi in un `vector<double>` (o somma direttamente in un membro `double somma = 0;` più un contatore).
hint: `totale()` e `articoli()` devono essere `const`, perché `riepilogo` riceve un `const Carrello&`.

```cpp solution
#include <iostream>
#include <string>
#include <vector>
using namespace std;

class Carrello {
public:
    Carrello() { carrelli++; }
    Carrello& aggiungi(const string& articolo, double prezzo) {
        nomi.push_back(articolo);
        somma += prezzo;
        return *this;
    }
    double totale() const { return somma; }
    int articoli() const { return nomi.size(); }
    static int creati() { return carrelli; }
private:
    vector<string> nomi;
    double somma = 0;
    static inline int carrelli = 0;
};

void riepilogo(const Carrello& c) {
    cout << c.articoli() << " articoli, totale " << c.totale() << endl;
}

int main() {
    Carrello a;
    a.aggiungi("pane", 1.5).aggiungi("latte", 1.2).aggiungi("caffe", 4.3);
    Carrello b;
    b.aggiungi("libro", 18);
    riepilogo(a);
    riepilogo(b);
    cout << "Carrelli: " << Carrello::creati() << endl;
    return 0;
}
```
:::

:::recap
- I metodi che non modificano l'oggetto vanno marcati `const`.
- I membri `static` appartengono alla classe; `static inline` li definisce nella classe.
- `this` punta all'oggetto corrente; `*this` è l'oggetto stesso.
- Restituire `*this` per riferimento permette di concatenare le chiamate.
:::
