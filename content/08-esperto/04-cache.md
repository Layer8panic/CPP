---
title: La cache e il data-oriented design
goal: Scrivere codice che sfrutta la cache del processore: località, layout dei dati, AoS e SoA.
minutes: 20
---

## La memoria è lenta
Il processore esegue un'istruzione in meno di un nanosecondo, ma leggere dalla RAM ne richiede circa **100**. Per colmare il divario ci sono le **cache**: memorie piccole e velocissime vicino al core.

| Livello | Dimensione tipica | Latenza |
|---|---|---|
| registri | ~1 KB | 0 cicli |
| cache L1 | 32–64 KB per core | ~4 cicli |
| cache L2 | 0,5–2 MB per core | ~12 cicli |
| cache L3 | 8–64 MB condivisa | ~40 cicli |
| RAM | GB | ~200+ cicli |

La memoria viaggia verso la cache in blocchi di **64 byte** (*cache line*). Leggere un `int` porta in cache anche i 15 vicini. Due principi:

- **località spaziale**: usa dati vicini in memoria (array contigui, accessi sequenziali);
- **località temporale**: riusa i dati appena letti, finché sono ancora in cache.

Il prefetcher hardware intuisce gli accessi sequenziali e carica in anticipo: scorrere un `vector` è velocissimo, saltare tra nodi di una `list` sparsi sullo heap è lentissimo, anche a parità di complessità O(n).

:::quiz
? Perché scorrere un vector è molto più veloce che scorrere una list con gli stessi elementi?
+ Perché gli elementi del vector sono contigui e ogni cache line ne porta molti, mentre i nodi della list sono sparsi
- Perché la list ha complessità O(n²)
- Perché il vector usa meno istruzioni per elemento
> A parità di O(n), il numero di accessi alla RAM fa la differenza.
:::

## L'ordine dei cicli conta
Una matrice salvata per righe va percorsa **per righe**. Percorrerla per colonne salta di `C` elementi a ogni accesso e spreca quasi tutta ogni cache line:

```cpp run
#include <chrono>
#include <iostream>
#include <vector>
using namespace std;
using namespace std::chrono;

int main() {
    const int N = 2000;
    vector<int> m(N * N, 1);
    auto t0 = steady_clock::now();
    long long s1 = 0;
    for (int r = 0; r < N; r++) for (int c = 0; c < N; c++) s1 += m[r * N + c];   // per righe: sequenziale
    auto t1 = steady_clock::now();
    long long s2 = 0;
    for (int c = 0; c < N; c++) for (int r = 0; r < N; r++) s2 += m[r * N + c];   // per colonne: salti
    auto t2 = steady_clock::now();
    cout << s1 << " " << s2 << endl;
    cout << "righe:   " << duration_cast<milliseconds>(t1 - t0).count() << " ms" << endl;
    cout << "colonne: " << duration_cast<milliseconds>(t2 - t1).count() << " ms" << endl;
    return 0;
}
```

Eseguilo: stesso risultato, stesse operazioni, ma la versione per colonne è tipicamente **diverse volte** più lenta.

## AoS e SoA: organizzare i dati per come li usi
Il **data-oriented design** parte da una domanda: *quali dati legge davvero il ciclo caldo?*

```cpp
// AoS: Array of Structures — naturale per gli oggetti
struct Particella { float x, y, z, vx, vy, vz; char nome[40]; bool attiva; };
std::vector<Particella> ps;

// SoA: Structure of Arrays — ogni campo in un array contiguo
struct Particelle {
    std::vector<float> x, y, z, vx, vy, vz;
    std::vector<std::string> nome;
    std::vector<bool> attiva;
};
```

Se il ciclo aggiorna solo le posizioni (`x += vx`), con l'AoS ogni cache line porta anche nomi e flag inutili; con la SoA porta solo i dati che servono, ed è perfetta per la vettorizzazione (lezione 8). Motori di gioco e software scientifico usano ampiamente la SoA.

>! **False sharing**: due thread che scrivono in variabili diverse ma nella **stessa cache line** si rallentano a vicenda, perché i core si contendono la linea. Soluzione: separare i dati con `alignas(std::hardware_destructive_interference_size)` (di solito 64).

:::quiz
? Un ciclo legge solo il campo `prezzo` di un milione di oggetti grandi 200 byte. Quale layout è più efficiente?
- AoS
+ SoA, con i prezzi in un array contiguo
> Con la SoA ogni cache line contiene 16 prezzi utili invece di frazioni di un singolo oggetto.
:::

:::sfida
Trasforma i dati da **AoS** a **SoA**. L'input contiene righe `nome prezzo quantita categoria`. Carica tutto in una struct `Magazzino` con un vector per ogni campo (SoA). Poi, usando **solo** i vector necessari per ogni calcolo:

1. il valore totale (prezzo × quantità);
2. il prezzo medio della categoria letta nella **prima riga** dell'input (che contiene solo il nome della categoria);
3. quanti articoli hanno quantità 0.

Stampa i tre risultati (valori con 2 decimali).

```cpp starter
#include <iomanip>
#include <iostream>
#include <string>
#include <vector>
using namespace std;

struct Magazzino {
    vector<string> nome;
    vector<double> prezzo;
    vector<int> quantita;
    vector<string> categoria;
    void aggiungi(const string& n, double p, int q, const string& c) {
        // un push_back per ogni vector
    }
};

int main() {
    string cat_cercata;
    cin >> cat_cercata;
    Magazzino m;
    string n, c;
    double p;
    int q;
    while (cin >> n >> p >> q >> c) m.aggiungi(n, p, q, c);
    // calcoli SoA
    return 0;
}
```

```test
cibo
mela 0.5 100 cibo
pane 2.0 0 cibo
penna 1.2 50 cancelleria
latte 1.5 20 cibo
gomma 0.8 0 cancelleria
>>>
valore: 140.00
media cibo: 1.33
esauriti: 2
```

hint: Valore: `for (size_t i = 0; i < m.prezzo.size(); i++) v += m.prezzo[i] * m.quantita[i];` — il ciclo tocca solo due array.
hint: Esauriti: `count(m.quantita.begin(), m.quantita.end(), 0)` (serve `<algorithm>`).

```cpp solution
#include <algorithm>
#include <iomanip>
#include <iostream>
#include <string>
#include <vector>
using namespace std;

struct Magazzino {
    vector<string> nome;
    vector<double> prezzo;
    vector<int> quantita;
    vector<string> categoria;
    void aggiungi(const string& n, double p, int q, const string& c) {
        nome.push_back(n);
        prezzo.push_back(p);
        quantita.push_back(q);
        categoria.push_back(c);
    }
};

int main() {
    string cat_cercata;
    cin >> cat_cercata;
    Magazzino m;
    string n, c;
    double p;
    int q;
    while (cin >> n >> p >> q >> c) m.aggiungi(n, p, q, c);
    double valore = 0;
    for (size_t i = 0; i < m.prezzo.size(); i++) valore += m.prezzo[i] * m.quantita[i];
    double somma = 0;
    int k = 0;
    for (size_t i = 0; i < m.categoria.size(); i++)
        if (m.categoria[i] == cat_cercata) { somma += m.prezzo[i]; k++; }
    cout << fixed << setprecision(2);
    cout << "valore: " << valore << endl;
    cout << "media " << cat_cercata << ": " << (k ? somma / k : 0.0) << endl;
    cout << "esauriti: " << count(m.quantita.begin(), m.quantita.end(), 0) << endl;
    return 0;
}
```
:::

:::recap
- La RAM è ~100 volte più lenta del processore: la cache colma il divario a blocchi di 64 byte.
- Località spaziale e temporale: dati contigui, accessi sequenziali, riuso.
- L'ordine dei cicli e il layout dei dati (AoS vs SoA) possono valere un fattore 10.
- Attenzione al false sharing tra thread.
:::
