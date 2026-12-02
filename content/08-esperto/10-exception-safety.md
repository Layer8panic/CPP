---
title: Exception safety avanzata e gestione degli errori su larga scala
goal: Progettare componenti con garanzie precise, transazioni e strategie di errore coerenti.
minutes: 20
---

## Le garanzie, di nuovo, da progettista
Nel Corso 4 hai conosciuto le garanzie **base**, **forte** e **no-throw**. Da esperto le usi per **progettare**: ogni funzione pubblica dichiara (nella documentazione e con `noexcept`) quale garanzia offre, e le operazioni composte si costruiscono partendo da quelle più semplici.

Regole che rendono il lavoro sistematico:

1. **Fai tutto ciò che può fallire prima di modificare lo stato visibile**, poi "pubblica" il risultato con operazioni no-throw (`swap`, spostamenti `noexcept`, assegnazioni di puntatori).
2. Le operazioni di base devono essere **no-throw**: distruttori, `swap`, move, deallocazione, rilascio di lock.
3. Usa **RAII per i rollback**: un oggetto che annulla un'operazione nel distruttore, a meno che non venga "confermato".

```cpp run
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>
using namespace std;

class Transazione {                      // rollback automatico se non confermata
public:
    explicit Transazione(vector<string>& log) : log(log), dimensione(log.size()) {}
    void conferma() noexcept { confermata = true; }
    ~Transazione() { if (!confermata) log.resize(dimensione); }    // annulla le aggiunte
private:
    vector<string>& log;
    size_t dimensione;
    bool confermata = false;
};

void registra_ordine(vector<string>& log, const vector<string>& righe) {
    Transazione t(log);
    for (const string& r : righe) {
        if (r.empty()) throw invalid_argument("riga vuota");
        log.push_back(r);
    }
    t.conferma();                        // solo se tutto è andato bene
}

int main() {
    vector<string> log = {"inizio"};
    registra_ordine(log, {"pane", "latte"});
    try { registra_ordine(log, {"uova", "", "burro"}); }
    catch (const exception& e) { cout << "errore: " << e.what() << endl; }
    for (const auto& s : log) cout << s << " ";
    cout << endl;
    return 0;
}
```

```output
errore: riga vuota
inizio pane latte 
```

"uova" era stata aggiunta prima dell'errore, ma il distruttore della transazione l'ha rimossa: **garanzia forte** ottenuta con RAII.

:::quiz
? Perché `conferma()` è marcata noexcept?
+ Perché l'ultimo passo di una transazione non deve poter fallire, altrimenti la garanzia forte salta
- Per renderla più veloce
- Perché è obbligatorio per le funzioni void
> Il "commit" finale deve essere un'operazione che non lancia.
:::

## Strategie di errore in un sistema grande
Un progetto serio sceglie una politica coerente:

| Situazione | Strumento consigliato |
|---|---|
| violazione di un'invariante interna (bug del programmatore) | `assert`, contratti (C++26), terminare: non si "gestisce" un bug |
| errore raro e grave, da propagare per molti livelli | eccezioni |
| fallimento atteso, frequente o da gestire subito dal chiamante | `std::expected<T, E>` / `std::optional` |
| codice dove le eccezioni sono vietate (embedded, alcune codebase) | `expected` o codici di errore + `[[nodiscard]]` |
| confini con C o altri linguaggi | nessuna eccezione deve attraversarli: catturale al confine |

> `[[nodiscard]]` su una funzione o su un tipo fa sì che il compilatore avvisi se il valore restituito viene ignorato: essenziale per gli errori restituiti come valori.

:::quiz
? Un indice fuori dai limiti causato da un bug di logica interna va gestito con…
+ un assert (o un contratto): è un bug da correggere, non un errore da gestire
- un'eccezione catturata e ignorata
- un messaggio all'utente
> Gli errori di programmazione si scoprono e si correggono; gli errori di ambiente si gestiscono.
:::

:::sfida
Implementa un **registro conti** con trasferimenti multipli a garanzia forte. La classe `Registro` ha una `map<string, long long>` di saldi e il metodo `void esegui(const vector<Mossa>& mosse)` dove ogni mossa è (da, a, importo). Se un conto non esiste lancia `out_of_range("conto X")`; se un saldo andrebbe sotto zero lancia `runtime_error("saldo X")` (X è il nome del conto). In entrambi i casi **nessuna** mossa del blocco deve restare applicata.

Il metodo `[[nodiscard]] long long totale() const` restituisce la somma dei saldi.

L'input contiene prima i conti (`conto NOME SALDO`), poi blocchi `blocco K` seguiti da K righe `da a importo`. Per ogni blocco stampa `ok` o il messaggio dell'errore; alla fine i saldi in ordine alfabetico e il totale.

```cpp starter
#include <iostream>
#include <map>
#include <stdexcept>
#include <string>
#include <vector>
using namespace std;

struct Mossa { string da, a; long long importo; };

class Registro {
public:
    void apri(const string& nome, long long saldo) { saldi[nome] = saldo; }
    void esegui(const vector<Mossa>& mosse) {}
    [[nodiscard]] long long totale() const { return 0; }
    const map<string, long long>& tutti() const { return saldi; }
private:
    map<string, long long> saldi;
};

int main() {
    Registro r;
    string cmd;
    while (cin >> cmd) {
        if (cmd == "conto") { string n; long long s; cin >> n >> s; r.apri(n, s); }
        else if (cmd == "blocco") {
            int k; cin >> k;
            vector<Mossa> m(k);
            for (auto& x : m) cin >> x.da >> x.a >> x.importo;
            try { r.esegui(m); cout << "ok" << endl; }
            catch (const exception& e) { cout << e.what() << endl; }
        }
    }
    for (const auto& [n, s] : r.tutti()) cout << n << " " << s << endl;
    cout << "totale " << r.totale() << endl;
    return 0;
}
```

```test
conto ada 100
conto bob 50
conto eva 0
blocco 2
ada bob 30
bob eva 60
blocco 2
eva ada 10
eva bob 100
blocco 1
ada ugo 5
>>>
ok
saldo eva
conto ugo
ada 70
bob 20
eva 60
totale 150
```

hint: Lavora su una copia: `auto nuovi = saldi;` applica le mosse a `nuovi` (usa `nuovi.find` per verificare l'esistenza senza creare voci), e alla fine `saldi.swap(nuovi);` (no-throw).
hint: Ordine dei controlli per ogni mossa: esistenza di `da`, esistenza di `a`, poi il saldo di `da` dopo il prelievo.

```cpp solution
#include <iostream>
#include <map>
#include <stdexcept>
#include <string>
#include <vector>
using namespace std;

struct Mossa { string da, a; long long importo; };

class Registro {
public:
    void apri(const string& nome, long long saldo) { saldi[nome] = saldo; }
    void esegui(const vector<Mossa>& mosse) {
        auto nuovi = saldi;
        for (const auto& m : mosse) {
            auto da = nuovi.find(m.da);
            if (da == nuovi.end()) throw out_of_range("conto " + m.da);
            auto a = nuovi.find(m.a);
            if (a == nuovi.end()) throw out_of_range("conto " + m.a);
            if (da->second - m.importo < 0) throw runtime_error("saldo " + m.da);
            da->second -= m.importo;
            a->second += m.importo;
        }
        saldi.swap(nuovi);
    }
    [[nodiscard]] long long totale() const {
        long long t = 0;
        for (const auto& [n, s] : saldi) t += s;
        return t;
    }
    const map<string, long long>& tutti() const { return saldi; }
private:
    map<string, long long> saldi;
};

int main() {
    Registro r;
    string cmd;
    while (cin >> cmd) {
        if (cmd == "conto") { string n; long long s; cin >> n >> s; r.apri(n, s); }
        else if (cmd == "blocco") {
            int k; cin >> k;
            vector<Mossa> m(k);
            for (auto& x : m) cin >> x.da >> x.a >> x.importo;
            try { r.esegui(m); cout << "ok" << endl; }
            catch (const exception& e) { cout << e.what() << endl; }
        }
    }
    for (const auto& [n, s] : r.tutti()) cout << n << " " << s << endl;
    cout << "totale " << r.totale() << endl;
    return 0;
}
```
:::

:::recap
- Progetta ogni funzione con una garanzia precisa; le operazioni di base devono essere no-throw.
- Prima tutto ciò che può fallire, poi il commit con operazioni che non lanciano.
- Oggetti RAII di rollback implementano transazioni con garanzia forte.
- Una politica coerente: assert per i bug, eccezioni per errori gravi, expected per quelli attesi, `[[nodiscard]]` sui risultati da non ignorare.
:::
