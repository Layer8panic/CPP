---
title: Progetto: il gestionale della biblioteca
goal: Progettare e implementare un sistema a oggetti completo con classi collaboranti.
minutes: 20
---

## L'analisi
Una biblioteca presta **libri** ai **soci**. Regole:

- ogni libro ha un codice, un titolo e può essere disponibile o in prestito;
- un socio può avere **al massimo 2 libri** in prestito contemporaneamente;
- non si può prestare un libro già in prestito, né restituirne uno che il socio non ha.

Prima di scrivere codice, individuiamo le classi (i **sostantivi** del problema) e le loro responsabilità (i **verbi**):

| Classe | Responsabilità |
|---|---|
| `Libro` | sa se è disponibile; si presta e si restituisce |
| `Socio` | conosce i propri prestiti e il limite |
| `Biblioteca` | contiene libri e soci; applica le regole e segnala gli errori |

Le operazioni restituiscono un esito (`bool` o un messaggio) invece di stampare: così la logica resta separata dall'interfaccia utente ed è più facile da testare.

## Uno scheletro con enum per gli esiti
Per comunicare *perché* un'operazione fallisce, un `enum class` è più chiaro di un semplice `bool`:

```cpp
enum class Esito { Ok, LibroInesistente, SocioInesistente, NonDisponibile, LimiteRaggiunto, NonInPrestito };
```

E una funzione libera traduce l'esito in un messaggio per l'utente. Questo separa **cosa** è successo da **come** lo si comunica (domani potresti tradurre i messaggi in inglese senza toccare la logica).

:::quiz
? Perché i metodi di Biblioteca restituiscono un Esito invece di stampare direttamente i messaggi?
+ Per separare la logica dalla presentazione e poterla testare e riusare
- Perché le classi non possono usare cout
- Per rendere il programma più veloce
> Una classe che stampa è legata alla console; una che restituisce esiti si può usare anche in una app grafica o in un test.
:::

:::quiz
? Quale classe dovrebbe controllare il limite di 2 prestiti?
- Libro
+ Socio (o Biblioteca chiedendolo a Socio)
- Il main
> Il limite riguarda il socio: è la classe che conosce i suoi prestiti a sapere se può prenderne altri.
:::

:::sfida
Implementa il gestionale. Input: comandi uno per riga fino alla fine.

- `libro CODICE TITOLO` – aggiunge un libro (titolo di una parola);
- `socio NOME` – aggiunge un socio;
- `presta NOME CODICE` e `restituisci NOME CODICE`;
- `stato` – stampa i libri in ordine di inserimento: `CODICE TITOLO: disponibile` oppure `CODICE TITOLO: prestato a NOME`.

Per ogni `presta`/`restituisci` stampa `ok` oppure uno di questi errori: `errore: libro inesistente`, `errore: socio inesistente`, `errore: non disponibile`, `errore: limite raggiunto`, `errore: non in prestito`. (Controlla in quest'ordine: libro, socio, poi le altre regole.)

```cpp starter
#include <iostream>
#include <string>
#include <vector>
using namespace std;

enum class Esito { Ok, LibroInesistente, SocioInesistente, NonDisponibile, LimiteRaggiunto, NonInPrestito };

string messaggio(Esito e) {
    switch (e) {
        case Esito::Ok: return "ok";
        case Esito::LibroInesistente: return "errore: libro inesistente";
        case Esito::SocioInesistente: return "errore: socio inesistente";
        case Esito::NonDisponibile: return "errore: non disponibile";
        case Esito::LimiteRaggiunto: return "errore: limite raggiunto";
        case Esito::NonInPrestito: return "errore: non in prestito";
    }
    return "";
}

// scrivi Libro, Socio e Biblioteca

int main() {
    Biblioteca b;
    string cmd;
    while (cin >> cmd) {
        if (cmd == "libro") { string c, t; cin >> c >> t; b.aggiungiLibro(c, t); }
        else if (cmd == "socio") { string n; cin >> n; b.aggiungiSocio(n); }
        else if (cmd == "presta") { string n, c; cin >> n >> c; cout << messaggio(b.presta(n, c)) << endl; }
        else if (cmd == "restituisci") { string n, c; cin >> n >> c; cout << messaggio(b.restituisci(n, c)) << endl; }
        else if (cmd == "stato") b.stato();
    }
    return 0;
}
```

```test
libro L1 Dune
libro L2 Emma
libro L3 Ulisse
socio Ada
socio Bob
presta Ada L1
presta Bob L1
presta Ada L2
presta Ada L3
presta Zoe L3
presta Bob L9
restituisci Bob L2
restituisci Ada L1
presta Bob L1
stato
>>>
ok
errore: non disponibile
ok
errore: limite raggiunto
errore: socio inesistente
errore: libro inesistente
errore: non in prestito
ok
ok
L1 Dune: prestato a Bob
L2 Emma: prestato a Ada
L3 Ulisse: disponibile
```

hint: `Libro` può memorizzare il nome di chi lo ha in prestito (stringa vuota = disponibile). `Socio` tiene il numero di prestiti.
hint: In `Biblioteca` cerca libri e soci con funzioni private che restituiscono un puntatore (`Libro* trovaLibro(const string&)`, `nullptr` se non esiste).

```cpp solution
#include <iostream>
#include <string>
#include <vector>
using namespace std;

enum class Esito { Ok, LibroInesistente, SocioInesistente, NonDisponibile, LimiteRaggiunto, NonInPrestito };

string messaggio(Esito e) {
    switch (e) {
        case Esito::Ok: return "ok";
        case Esito::LibroInesistente: return "errore: libro inesistente";
        case Esito::SocioInesistente: return "errore: socio inesistente";
        case Esito::NonDisponibile: return "errore: non disponibile";
        case Esito::LimiteRaggiunto: return "errore: limite raggiunto";
        case Esito::NonInPrestito: return "errore: non in prestito";
    }
    return "";
}

class Libro {
public:
    Libro(string c, string t) : codice(c), titolo(t) {}
    bool disponibile() const { return prestatoA.empty(); }
    void presta(const string& socio) { prestatoA = socio; }
    void restituisci() { prestatoA.clear(); }
    const string& getCodice() const { return codice; }
    const string& getTitolo() const { return titolo; }
    const string& getPrestatoA() const { return prestatoA; }
private:
    string codice, titolo, prestatoA;
};

class Socio {
public:
    static constexpr int LIMITE = 2;
    explicit Socio(string n) : nome(n) {}
    bool puoPrendere() const { return prestiti < LIMITE; }
    void prende() { prestiti++; }
    void restituisce() { prestiti--; }
    const string& getNome() const { return nome; }
private:
    string nome;
    int prestiti = 0;
};

class Biblioteca {
public:
    void aggiungiLibro(const string& c, const string& t) { libri.emplace_back(c, t); }
    void aggiungiSocio(const string& n) { soci.emplace_back(n); }
    Esito presta(const string& nome, const string& codice) {
        Libro* l = trovaLibro(codice);
        if (!l) return Esito::LibroInesistente;
        Socio* s = trovaSocio(nome);
        if (!s) return Esito::SocioInesistente;
        if (!l->disponibile()) return Esito::NonDisponibile;
        if (!s->puoPrendere()) return Esito::LimiteRaggiunto;
        l->presta(nome);
        s->prende();
        return Esito::Ok;
    }
    Esito restituisci(const string& nome, const string& codice) {
        Libro* l = trovaLibro(codice);
        if (!l) return Esito::LibroInesistente;
        Socio* s = trovaSocio(nome);
        if (!s) return Esito::SocioInesistente;
        if (l->getPrestatoA() != nome) return Esito::NonInPrestito;
        l->restituisci();
        s->restituisce();
        return Esito::Ok;
    }
    void stato() const {
        for (const Libro& l : libri) {
            cout << l.getCodice() << " " << l.getTitolo() << ": ";
            if (l.disponibile()) cout << "disponibile" << endl;
            else cout << "prestato a " << l.getPrestatoA() << endl;
        }
    }
private:
    Libro* trovaLibro(const string& c) {
        for (Libro& l : libri) if (l.getCodice() == c) return &l;
        return nullptr;
    }
    Socio* trovaSocio(const string& n) {
        for (Socio& s : soci) if (s.getNome() == n) return &s;
        return nullptr;
    }
    vector<Libro> libri;
    vector<Socio> soci;
};

int main() {
    Biblioteca b;
    string cmd;
    while (cin >> cmd) {
        if (cmd == "libro") { string c, t; cin >> c >> t; b.aggiungiLibro(c, t); }
        else if (cmd == "socio") { string n; cin >> n; b.aggiungiSocio(n); }
        else if (cmd == "presta") { string n, c; cin >> n >> c; cout << messaggio(b.presta(n, c)) << endl; }
        else if (cmd == "restituisci") { string n, c; cin >> n >> c; cout << messaggio(b.restituisci(n, c)) << endl; }
        else if (cmd == "stato") b.stato();
    }
    return 0;
}
```
:::

:::recap
- Si parte dall'analisi: sostantivi → classi, verbi → metodi e responsabilità.
- Le regole del dominio stanno nelle classi che possiedono i dati coinvolti.
- Restituire esiti (enum) separa la logica dalla presentazione.
- Hai completato il Corso 3: sai progettare programmi a oggetti.
:::
