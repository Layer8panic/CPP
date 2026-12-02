---
title: Composizione: oggetti fatti di oggetti
goal: Costruire classi complesse combinando classi semplici (relazione «ha un»).
minutes: 20
---

## «Ha un»
Un'auto **ha un** motore e quattro ruote. Un ordine **ha una** lista di righe. La **composizione** è il modo principale di costruire software a oggetti: una classe contiene altri oggetti come membri e **delega** loro parte del lavoro.

```cpp run
#include <iostream>
#include <string>
#include <vector>
using namespace std;

class Indirizzo {
public:
    Indirizzo(string via, string citta) : via(via), citta(citta) {}
    string formato() const { return via + ", " + citta; }
private:
    string via, citta;
};

class Riga {
public:
    Riga(string prodotto, int qta, double prezzo) : prodotto(prodotto), qta(qta), prezzo(prezzo) {}
    double importo() const { return qta * prezzo; }
    const string& getProdotto() const { return prodotto; }
private:
    string prodotto;
    int qta;
    double prezzo;
};

class Ordine {
public:
    explicit Ordine(Indirizzo dest) : destinazione(dest) {}
    void aggiungi(const Riga& r) { righe.push_back(r); }
    double totale() const {
        double t = 0;
        for (const Riga& r : righe) t += r.importo();   // delega a Riga
        return t;
    }
    void stampa() const {
        cout << "Spedire a: " << destinazione.formato() << endl;  // delega a Indirizzo
        for (const Riga& r : righe) cout << "  " << r.getProdotto() << ": " << r.importo() << endl;
        cout << "Totale: " << totale() << endl;
    }
private:
    Indirizzo destinazione;
    vector<Riga> righe;
};

int main() {
    Ordine o(Indirizzo("Via Roma 1", "Torino"));
    o.aggiungi(Riga("tastiera", 1, 35));
    o.aggiungi(Riga("mouse", 2, 12.5));
    o.stampa();
    return 0;
}
```

```output
Spedire a: Via Roma 1, Torino
  tastiera: 35
  mouse: 25
Totale: 60
```

- Ogni classe ha **una sola responsabilità**: `Riga` sa calcolare il suo importo, `Indirizzo` sa formattarsi, `Ordine` coordina.
- I membri oggetto vengono costruiti **prima** del corpo del costruttore (per questo `Indirizzo`, che non ha costruttore di default, va inizializzato nella lista di inizializzazione).
- Quando l'`Ordine` muore, muoiono automaticamente anche il suo indirizzo e le sue righe.

:::quiz
? `Indirizzo` non ha un costruttore senza argomenti. Come deve inizializzarlo `Ordine`?
- Nel corpo del costruttore con `destinazione = dest;`
  ! A quel punto il membro dovrebbe già essere stato costruito, ma senza costruttore di default non si può.
+ Nella lista di inizializzazione: `: destinazione(dest)`
- Non può contenerlo come membro
> La lista di inizializzazione costruisce il membro direttamente con il costruttore giusto.
:::

## Composizione o ereditarietà?
Nella prossima lezione vedrai l'**ereditarietà** (relazione «è un»: un cane **è un** animale). Molti principianti la usano troppo. La regola dei professionisti è: **preferisci la composizione**. È più flessibile, più facile da capire e da cambiare. Usa l'ereditarietà solo quando un oggetto può davvero sostituire l'altro ovunque.

| Domanda | Relazione | Strumento |
|---|---|---|
| X **ha un** Y? (auto–motore) | composizione | membro di tipo Y |
| X **è un** Y? (quadrato–forma) | ereditarietà | `class X : public Y` |

:::quiz
? Una classe `Playlist` contiene molte `Canzone`. Che relazione è?
+ Composizione: la playlist ha delle canzoni
- Ereditarietà: la playlist è una canzone
> Una playlist non può essere usata al posto di una canzone: la contiene.
:::

:::sfida
Modella una **squadra di calcio**:

- `class Giocatore` con nome, numero di maglia e gol segnati; metodo `segna()`;
- `class Squadra` con un nome e un `vector<Giocatore>`; metodi `aggiungi(Giocatore)`, `bool gol(int maglia)` (incrementa i gol del giocatore con quel numero; false se non esiste), `int golTotali() const` e `string capocannoniere() const` (in caso di parità il primo inserito).

Il programma legge prima `n`, poi `n` righe `nome maglia`, poi i numeri di maglia dei gol fino alla fine. Stampa gol totali e capocannoniere, e `Maglia X inesistente` per ogni numero sconosciuto (subito, quando lo legge).

```cpp starter
#include <iostream>
#include <string>
#include <vector>
using namespace std;

// scrivi Giocatore e Squadra

int main() {
    Squadra s("Dinamo");
    int n;
    cin >> n;
    for (int i = 0; i < n; i++) {
        string nome; int maglia;
        cin >> nome >> maglia;
        s.aggiungi(Giocatore(nome, maglia));
    }
    int m;
    while (cin >> m) {
        if (!s.gol(m)) cout << "Maglia " << m << " inesistente" << endl;
    }
    cout << "Gol: " << s.golTotali() << endl;
    cout << "Capocannoniere: " << s.capocannoniere() << endl;
    return 0;
}
```

```test
3
Rossi 9
Bianchi 10
Verdi 7
10 9 10 4 10
>>>
Maglia 4 inesistente
Gol: 4
Capocannoniere: Bianchi
```

```test
2
Neri 1
Blu 2
2 1
>>>
Gol: 2
Capocannoniere: Neri
```

hint: In `gol`: `for (Giocatore& g : giocatori) if (g.getMaglia() == maglia) { g.segna(); return true; } return false;` (nota il riferimento!)
hint: Per il capocannoniere scorri e aggiorna solo con `>`, così in parità resta il primo.

```cpp solution
#include <iostream>
#include <string>
#include <vector>
using namespace std;

class Giocatore {
public:
    Giocatore(string n, int m) : nome(n), maglia(m) {}
    void segna() { gol++; }
    int getMaglia() const { return maglia; }
    int getGol() const { return gol; }
    const string& getNome() const { return nome; }
private:
    string nome;
    int maglia;
    int gol = 0;
};

class Squadra {
public:
    explicit Squadra(string n) : nome(n) {}
    void aggiungi(const Giocatore& g) { giocatori.push_back(g); }
    bool gol(int maglia) {
        for (Giocatore& g : giocatori)
            if (g.getMaglia() == maglia) { g.segna(); return true; }
        return false;
    }
    int golTotali() const {
        int t = 0;
        for (const Giocatore& g : giocatori) t += g.getGol();
        return t;
    }
    string capocannoniere() const {
        if (giocatori.empty()) return "";
        const Giocatore* best = &giocatori[0];
        for (const Giocatore& g : giocatori) if (g.getGol() > best->getGol()) best = &g;
        return best->getNome();
    }
private:
    string nome;
    vector<Giocatore> giocatori;
};

int main() {
    Squadra s("Dinamo");
    int n;
    cin >> n;
    for (int i = 0; i < n; i++) {
        string nome; int maglia;
        cin >> nome >> maglia;
        s.aggiungi(Giocatore(nome, maglia));
    }
    int m;
    while (cin >> m) {
        if (!s.gol(m)) cout << "Maglia " << m << " inesistente" << endl;
    }
    cout << "Gol: " << s.golTotali() << endl;
    cout << "Capocannoniere: " << s.capocannoniere() << endl;
    return 0;
}
```
:::

:::recap
- Composizione = relazione «ha un»: una classe contiene oggetti di altre classi.
- Ogni classe ha una responsabilità e delega il resto ai suoi membri.
- I membri si costruiscono nella lista di inizializzazione e muoiono con il contenitore.
- Preferisci la composizione all'ereditarietà.
:::
