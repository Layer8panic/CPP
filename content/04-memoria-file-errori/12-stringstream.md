---
title: stringstream e parsing del testo
goal: Analizzare righe di testo strutturato e costruire stringhe formattate con gli stream di stringa.
minutes: 20
---

## Stream che leggono e scrivono stringhe
`<sstream>` offre stream che lavorano su una **stringa** invece che su tastiera o file:

- `istringstream` legge da una stringa con `>>` e `getline`;
- `ostringstream` scrive in una stringa con `<<`, poi `.str()` restituisce il risultato.

```cpp run
#include <iostream>
#include <sstream>
#include <string>
#include <vector>
using namespace std;

int main() {
    istringstream in("3 7 12 5");
    int x, somma = 0;
    while (in >> x) somma += x;
    cout << "Somma: " << somma << endl;

    ostringstream out;
    out << "Totale = " << somma << " (" << somma / 4.0 << " in media)";
    string messaggio = out.str();
    cout << messaggio << endl;

    // dividere un CSV con getline e un separatore
    istringstream csv("Rossi;Mario;1985;Torino");
    vector<string> campi;
    string campo;
    while (getline(csv, campo, ';')) campi.push_back(campo);
    cout << campi.size() << " campi, citta: " << campi[3] << endl;
    return 0;
}
```

```output
Somma: 27
Totale = 27 (6.75 in media)
4 campi, citta: Torino
```

`getline(stream, s, separatore)` legge fino al separatore indicato: è il modo standard di spezzare righe CSV e simili.

:::quiz
? Che cosa produce `getline(in, s, ',')` su uno stream che contiene "a,b,c" alla prima chiamata?
+ s = "a"
- s = "a,b,c"
- s = ","
> Legge fino al primo separatore, che viene consumato ma non incluso.
:::

## Un parser robusto
Per un input scritto da persone conviene validare **riga per riga**: si legge una riga intera, la si analizza con un `istringstream` e, se qualcosa non torna, si segnala l'errore indicando il **numero di riga**. Un trucco utile: dopo aver letto i campi attesi, controllare che non resti altro testo.

```cpp run stdin="10 20\n5 x\n7 8 9\n4 4"
#include <iostream>
#include <sstream>
#include <string>
using namespace std;

int main() {
    string riga;
    int n = 0;
    while (getline(cin, riga)) {
        n++;
        istringstream in(riga);
        int a, b;
        string resto;
        if (!(in >> a >> b)) { cout << "riga " << n << ": numeri mancanti" << endl; continue; }
        if (in >> resto)      { cout << "riga " << n << ": dati in eccesso" << endl; continue; }
        cout << "riga " << n << ": " << a * b << endl;
    }
    return 0;
}
```

```output
riga 1: 200
riga 2: numeri mancanti
riga 3: dati in eccesso
riga 4: 16
```

> Per formattare, dal C++20 c'è anche `std::format("{} = {:.2f}", nome, valore)` (Corso 6), più leggibile e veloce di `ostringstream`.

:::quiz
? Perché nell'esempio si legge una variabile `resto` dopo i due numeri?
- Per saltare gli spazi
+ Per scoprire se la riga contiene dati in più rispetto a quelli attesi
- Perché getline non legge l'ultima parola
> Se la lettura di `resto` riesce, c'era altro testo: la riga non è nel formato previsto.
:::

:::sfida
Leggi un file **CSV** da input: la prima riga è l'intestazione `nome,reparto,stipendio`, le altre sono dati. Per ogni reparto (nell'ordine in cui compare per la prima volta) stampa il numero di dipendenti e lo stipendio medio con 2 decimali, nel formato `reparto: N dipendenti, media X`. Le righe con uno stipendio non numerico vanno ignorate e contate: alla fine stampa `Righe scartate: K`.

```cpp starter
#include <iomanip>
#include <iostream>
#include <sstream>
#include <string>
#include <vector>
using namespace std;

struct Reparto {
    string nome;
    int n = 0;
    double totale = 0;
};

int main() {
    string riga;
    getline(cin, riga);          // salta l'intestazione
    vector<Reparto> reparti;
    int scartate = 0;
    while (getline(cin, riga)) {
        // dividi la riga con getline(..., ',') e aggiorna i reparti
    }
    cout << fixed << setprecision(2);
    for (const Reparto& r : reparti)
        cout << r.nome << ": " << r.n << " dipendenti, media " << r.totale / r.n << endl;
    cout << "Righe scartate: " << scartate << endl;
    return 0;
}
```

```test
nome,reparto,stipendio
Ada,IT,3000
Bob,Vendite,2200
Eva,IT,3500
Ugo,Vendite,abc
Lia,Vendite,2300
>>>
IT: 2 dipendenti, media 3250.00
Vendite: 2 dipendenti, media 2250.00
Righe scartate: 1
```

hint: `istringstream in(riga); string nome, rep, s; getline(in, nome, ','); getline(in, rep, ','); getline(in, s);`
hint: Per validare lo stipendio: `istringstream num(s); double st; if (!(num >> st)) { scartate++; continue; }`

```cpp solution
#include <iomanip>
#include <iostream>
#include <sstream>
#include <string>
#include <vector>
using namespace std;

struct Reparto {
    string nome;
    int n = 0;
    double totale = 0;
};

int main() {
    string riga;
    getline(cin, riga);
    vector<Reparto> reparti;
    int scartate = 0;
    while (getline(cin, riga)) {
        istringstream in(riga);
        string nome, rep, s;
        getline(in, nome, ',');
        getline(in, rep, ',');
        getline(in, s);
        istringstream num(s);
        double st;
        if (!(num >> st)) { scartate++; continue; }
        Reparto* r = nullptr;
        for (Reparto& x : reparti) if (x.nome == rep) r = &x;
        if (!r) { reparti.push_back({rep}); r = &reparti.back(); }
        r->n++;
        r->totale += st;
    }
    cout << fixed << setprecision(2);
    for (const Reparto& r : reparti)
        cout << r.nome << ": " << r.n << " dipendenti, media " << r.totale / r.n << endl;
    cout << "Righe scartate: " << scartate << endl;
    return 0;
}
```
:::

:::recap
- `istringstream` legge da una stringa, `ostringstream` costruisce una stringa.
- `getline(stream, s, sep)` divide il testo con un separatore (CSV).
- Valida riga per riga e controlla che non restino dati in eccesso.
- Segnala gli errori con il numero di riga: chi corregge il file te ne sarà grato.
:::
