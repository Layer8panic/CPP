---
title: Leggere e scrivere file
goal: Salvare e caricare dati su file con ofstream e ifstream, gestendo gli errori.
minutes: 20
---

## Gli stream dei file
Leggere e scrivere un file funziona esattamente come `cin` e `cout`, ma con oggetti di `<fstream>`:

| Classe | Uso |
|---|---|
| `std::ofstream` | scrivere (output file stream) |
| `std::ifstream` | leggere (input file stream) |
| `std::fstream` | entrambi |

Sono classi **RAII**: il file si apre nel costruttore e si chiude **da solo** nel distruttore.

```cpp run
#include <fstream>
#include <iostream>
#include <string>
using namespace std;

int main() {
    {
        ofstream out("spesa.txt");            // crea (o svuota) il file
        out << "pane 2\n" << "latte 1\n" << "uova 6\n";
    }                                          // qui il file viene chiuso e salvato

    ifstream in("spesa.txt");
    if (!in) { cerr << "impossibile aprire il file" << endl; return 1; }
    string articolo;
    int quantita, totale = 0;
    while (in >> articolo >> quantita) {      // stesso schema di cin
        cout << articolo << ": " << quantita << endl;
        totale += quantita;
    }
    cout << "Totale pezzi: " << totale << endl;
    return 0;
}
```

```output
pane: 2
latte: 1
uova: 6
Totale pezzi: 9
```

- `if (!in)` controlla che l'apertura sia riuscita (file inesistente, permessi…).
- Per **aggiungere** in fondo senza cancellare: `ofstream out("log.txt", ios::app);`
- `getline(in, riga)` legge riga per riga, proprio come con `cin`.

:::quiz
? Che cosa succede al contenuto di un file esistente aprendolo con `ofstream out("dati.txt");`?
- Viene mantenuto e il nuovo testo va in fondo
+ Viene cancellato: il file riparte vuoto
- L'apertura fallisce
> Per aggiungere in fondo serve la modalità `ios::app`.
:::

## Lo stato di uno stream
Ogni stream ha dei **flag** di stato: `good()`, `eof()` (fine del file raggiunta), `fail()` (lettura non riuscita, per esempio una parola dove ci si aspettava un numero), `bad()` (errore grave). Lo schema `while (in >> x)` è corretto perché si ferma alla prima lettura non riuscita, qualunque ne sia la causa.

>! Errore classico: `while (!in.eof()) { in >> x; ... }`. L'ultima lettura fallisce *dopo* il controllo e l'ultimo valore viene elaborato due volte. Metti sempre la lettura **nella condizione** del ciclo.

## File e percorsi con std::filesystem
La libreria `<filesystem>` (C++17) gestisce percorsi, cartelle ed esistenza dei file in modo portabile:

```cpp
#include <filesystem>
namespace fs = std::filesystem;

if (fs::exists("dati.txt")) cout << fs::file_size("dati.txt") << " byte\n";
for (const auto& voce : fs::directory_iterator(".")) cout << voce.path() << '\n';
fs::create_directories("backup/2025");
```

:::quiz
? Qual è il modo corretto di leggere tutti i numeri da un file?
- `while (!in.eof()) { in >> x; usa(x); }`
+ `while (in >> x) { usa(x); }`
- `for (int i = 0; i < 100; i++) { in >> x; usa(x); }`
> La lettura nella condizione garantisce di usare solo valori letti con successo.
:::

:::sfida
Il programma riceve da input righe `nome punteggio`. Deve:

1. scriverle in un file `classifica.txt` (una per riga, stesso formato);
2. riaprire il file in **lettura** e calcolare il punteggio massimo e la media;
3. **aggiungere** al file (modalità `ios::app`) una riga `MEDIA valore`;
4. rileggere il file riga per riga con `getline` e stampare quante righe contiene e l'ultima riga.

Stampa: `Max: M`, `Media: X`, `Righe: N`, `Ultima: ...`.

```cpp starter
#include <fstream>
#include <iostream>
#include <string>
using namespace std;

int main() {
    // 1. leggi da cin e scrivi su classifica.txt
    // 2. rileggi e calcola max e media
    // 3. aggiungi la riga MEDIA
    // 4. conta le righe e stampa l'ultima
    return 0;
}
```

```test
ada 90
bob 70
eva 80
>>>
Max: 90
Media: 80
Righe: 4
Ultima: MEDIA 80
```

```test
zoe 55
>>>
Max: 55
Media: 55
Righe: 2
Ultima: MEDIA 55
```

hint: Usa blocchi `{ }` separati per ogni fase, così ogni stream viene chiuso prima della fase successiva.
hint: Fase 4: `ifstream in("classifica.txt"); string riga, ultima; int n = 0; while (getline(in, riga)) { n++; ultima = riga; }`

```cpp solution
#include <fstream>
#include <iostream>
#include <string>
using namespace std;

int main() {
    {
        ofstream out("classifica.txt");
        string nome;
        int p;
        while (cin >> nome >> p) out << nome << " " << p << "\n";
    }
    int massimo = 0, n = 0;
    double somma = 0;
    {
        ifstream in("classifica.txt");
        string nome;
        int p;
        while (in >> nome >> p) {
            if (n == 0 || p > massimo) massimo = p;
            somma += p;
            n++;
        }
    }
    double media = n ? somma / n : 0;
    {
        ofstream out("classifica.txt", ios::app);
        out << "MEDIA " << media << "\n";
    }
    cout << "Max: " << massimo << endl;
    cout << "Media: " << media << endl;
    ifstream in("classifica.txt");
    string riga, ultima;
    int righe = 0;
    while (getline(in, riga)) { righe++; ultima = riga; }
    cout << "Righe: " << righe << endl;
    cout << "Ultima: " << ultima << endl;
    return 0;
}
```
:::

:::recap
- `ofstream`, `ifstream` e `fstream` si usano come cout e cin e chiudono il file da soli.
- Controlla l'apertura con `if (!in)`; `ios::app` aggiunge in fondo.
- Metti la lettura nella condizione del ciclo, mai `while (!eof())`.
- `<filesystem>` gestisce percorsi e cartelle in modo portabile.
:::
