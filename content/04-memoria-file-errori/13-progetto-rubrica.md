---
title: Progetto: la rubrica salvata su file
goal: Unire classi, file, parsing ed errori in un'applicazione che conserva i dati.
minutes: 20
---

## Persistenza dei dati
Un programma che dimentica tutto alla chiusura serve a poco. La **persistenza** consiste nel salvare lo stato su file e ricaricarlo all'avvio. Serve un **formato** chiaro: useremo una riga per contatto, con campi separati da `;`:

```text
Rossi;Mario;333-1234567
Bianchi;Anna;347-7654321
```

L'architettura:

| Componente | Responsabilità |
|---|---|
| `struct Contatto` | i dati di una persona |
| `class Rubrica` | aggiungere, cercare, rimuovere, ordinare |
| `salva(const Rubrica&, path)` / `carica(path)` | traduzione da e verso il file |
| `main` | interpreta i comandi dell'utente |

Separare la rubrica dal formato del file permette, un domani, di passare a JSON o a un database cambiando solo due funzioni.

## Gestire gli errori di caricamento
Il caricamento deve sopravvivere a un file mancante (prima esecuzione: rubrica vuota) e a righe rovinate (si scartano e si segnalano). Un `expected` o un contatore di righe scartate sono soluzioni adatte; un'eccezione è giustificata solo se il file è del tutto illeggibile.

:::quiz
? Il file della rubrica non esiste alla prima esecuzione. Come dovrebbe comportarsi `carica`?
- Lanciare un'eccezione e terminare il programma
+ Restituire una rubrica vuota: è una situazione normale
- Creare dei contatti di esempio
> Un file mancante al primo avvio è un caso previsto, non un errore.
:::

:::quiz
? Perché il carattere `;` è una scelta migliore della virgola come separatore in questo formato?
+ Perché è meno probabile che compaia dentro nomi e numeri
- Perché getline non accetta la virgola
- Perché è più veloce da leggere
> Il separatore non deve comparire nei dati; altrimenti servono regole di escape, come nei CSV veri con le virgolette.
:::

:::sfida
Implementa la rubrica. L'input contiene comandi, uno per riga:

- `add COGNOME NOME TELEFONO` – aggiunge (se esiste già lo stesso cognome+nome, stampa `duplicato`, altrimenti `aggiunto`);
- `del COGNOME NOME` – rimuove (`rimosso` / `non trovato`);
- `find TESTO` – stampa i contatti il cui cognome **inizia** con TESTO, in ordine alfabetico (cognome, poi nome), nel formato `Cognome Nome: telefono`; se nessuno, `nessun risultato`;
- `save` – salva su `rubrica.txt` nel formato `Cognome;Nome;Telefono` e stampa `salvati N`;
- `load` – **svuota** la rubrica e la ricarica da `rubrica.txt`, stampando `caricati N`.

```cpp starter
#include <algorithm>
#include <fstream>
#include <iostream>
#include <sstream>
#include <string>
#include <vector>
using namespace std;

struct Contatto {
    string cognome, nome, telefono;
};

// scrivi la classe Rubrica e le funzioni di salvataggio/caricamento

int main() {
    // interpreta i comandi
    return 0;
}
```

```test
add Rossi Mario 333-111
add Bianchi Anna 347-222
add Rossi Luca 340-333
add Rossi Mario 999
find Ro
save
del Bianchi Anna
del Verdi Ugo
find B
load
find B
find Z
>>>
aggiunto
aggiunto
aggiunto
duplicato
Rossi Luca: 340-333
Rossi Mario: 333-111
salvati 3
rimosso
non trovato
nessun risultato
caricati 3
Bianchi Anna: 347-222
nessun risultato
```

hint: Per "inizia con": `c.cognome.starts_with(testo)` (C++20) oppure `c.cognome.rfind(testo, 0) == 0`.
hint: Per l'ordinamento: `sort(r.begin(), r.end(), [](const Contatto& a, const Contatto& b) { return tie(a.cognome, a.nome) < tie(b.cognome, b.nome); });` (le lambda le vedrai nel Corso 5: qui copiala così).

```cpp solution
#include <algorithm>
#include <fstream>
#include <iostream>
#include <sstream>
#include <string>
#include <tuple>
#include <vector>
using namespace std;

struct Contatto {
    string cognome, nome, telefono;
};

class Rubrica {
public:
    bool aggiungi(const Contatto& c) {
        if (trova(c.cognome, c.nome) != contatti.end()) return false;
        contatti.push_back(c);
        return true;
    }
    bool rimuovi(const string& cognome, const string& nome) {
        auto it = trova(cognome, nome);
        if (it == contatti.end()) return false;
        contatti.erase(it);
        return true;
    }
    vector<Contatto> cerca(const string& prefisso) const {
        vector<Contatto> r;
        for (const Contatto& c : contatti) if (c.cognome.starts_with(prefisso)) r.push_back(c);
        sort(r.begin(), r.end(), [](const Contatto& a, const Contatto& b) {
            return tie(a.cognome, a.nome) < tie(b.cognome, b.nome);
        });
        return r;
    }
    const vector<Contatto>& tutti() const { return contatti; }
    void svuota() { contatti.clear(); }
private:
    vector<Contatto>::iterator trova(const string& cognome, const string& nome) {
        return find_if(contatti.begin(), contatti.end(), [&](const Contatto& c) {
            return c.cognome == cognome && c.nome == nome;
        });
    }
    vector<Contatto> contatti;
};

int salva(const Rubrica& r, const string& percorso) {
    ofstream out(percorso);
    for (const Contatto& c : r.tutti()) out << c.cognome << ";" << c.nome << ";" << c.telefono << "\n";
    return r.tutti().size();
}

int carica(Rubrica& r, const string& percorso) {
    r.svuota();
    ifstream in(percorso);
    if (!in) return 0;
    string riga;
    int n = 0;
    while (getline(in, riga)) {
        istringstream s(riga);
        Contatto c;
        if (getline(s, c.cognome, ';') && getline(s, c.nome, ';') && getline(s, c.telefono)) {
            if (r.aggiungi(c)) n++;
        }
    }
    return n;
}

int main() {
    Rubrica r;
    string cmd;
    while (cin >> cmd) {
        if (cmd == "add") {
            Contatto c;
            cin >> c.cognome >> c.nome >> c.telefono;
            cout << (r.aggiungi(c) ? "aggiunto" : "duplicato") << endl;
        } else if (cmd == "del") {
            string cognome, nome;
            cin >> cognome >> nome;
            cout << (r.rimuovi(cognome, nome) ? "rimosso" : "non trovato") << endl;
        } else if (cmd == "find") {
            string p;
            cin >> p;
            auto res = r.cerca(p);
            if (res.empty()) cout << "nessun risultato" << endl;
            for (const Contatto& c : res) cout << c.cognome << " " << c.nome << ": " << c.telefono << endl;
        } else if (cmd == "save") {
            cout << "salvati " << salva(r, "rubrica.txt") << endl;
        } else if (cmd == "load") {
            cout << "caricati " << carica(r, "rubrica.txt") << endl;
        }
    }
    return 0;
}
```
:::

:::recap
- La persistenza richiede un formato chiaro e funzioni di salvataggio/caricamento separate dalla logica.
- Il caricamento deve tollerare file mancanti e righe rovinate.
- Hai usato insieme classi, vector, file, stringstream e gestione degli errori.
- Hai completato il Corso 4: ora sai come il C++ gestisce memoria, risorse ed errori.
:::
