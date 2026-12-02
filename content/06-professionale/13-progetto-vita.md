---
title: Progetto: il Gioco della vita
goal: Realizzare una simulazione completa con una classe ben progettata, codice moderno e test.
minutes: 20
---

## L'automa cellulare di Conway
Il **Gioco della vita** (John Conway, 1970) è una griglia di celle **vive** o **morte**. A ogni generazione, tutte le celle si aggiornano **contemporaneamente** contando gli 8 vicini vivi:

- una cella viva con **2 o 3** vicini vivi sopravvive, altrimenti muore;
- una cella morta con **esattamente 3** vicini vivi nasce.

Regole semplicissime, comportamenti sorprendenti: oggetti che oscillano, "astronavi" che si muovono, perfino computer completi costruiti con le celle.

## Il progetto della classe
| Scelta | Motivazione |
|---|---|
| `class Mondo` con larghezza, altezza e un `vector<char>` piatto | memoria contigua, cache-friendly; indice `r * W + c` |
| bordi **toroidali** (chi esce a destra rientra a sinistra) | nessun caso speciale ai bordi |
| `passo()` calcola la nuova griglia in un **buffer separato** e poi fa `swap` | l'aggiornamento deve essere simultaneo |
| metodi `const` per leggere, `operator<<` per stampare | correttezza e comodità |
| regola dello zero | il vector gestisce la memoria |

> Il calcolo modulare per i bordi toroidali: `(r + dr + H) % H` evita indici negativi.

:::quiz
? Perché `passo()` deve scrivere in una griglia separata invece che direttamente in quella attuale?
+ Perché tutte le celle devono essere calcolate sullo stato della generazione precedente
- Per risparmiare memoria
- Perché il vector non si può modificare
> Aggiornando sul posto, le celle già modificate influenzerebbero le vicine nello stesso passo.
:::

:::quiz
? In una griglia toroidale 5×5, quali sono le colonne vicine alla colonna 0?
- 1 soltanto
+ 4 e 1
- −1 e 1
> Il bordo sinistro è collegato a quello destro: (0 − 1 + 5) % 5 = 4.
:::

:::sfida
Implementa la classe `Mondo`. Input: la prima riga contiene `H W G` (altezza, larghezza, numero di generazioni), poi `H` righe di `W` caratteri (`#` viva, `.` morta). Simula `G` generazioni con bordi **toroidali** e stampa la griglia finale seguita da una riga `vive: N`.

```cpp starter
#include <iostream>
#include <string>
#include <utility>
#include <vector>
using namespace std;

class Mondo {
public:
    Mondo(int h, int w) : H(h), W(w), celle(h * w, '.'), buffer(h * w, '.') {}
    void imposta(int r, int c, bool viva) { celle[r * W + c] = viva ? '#' : '.'; }
    bool viva(int r, int c) const { return celle[((r + H) % H) * W + (c + W) % W] == '#'; }
    int vicini(int r, int c) const {
        // conta gli 8 vicini
        return 0;
    }
    void passo() {
        // calcola in buffer, poi swap
    }
    int vive() const { return 0; }
    friend ostream& operator<<(ostream& os, const Mondo& m) {
        for (int r = 0; r < m.H; r++) os << string(m.celle.begin() + r * m.W, m.celle.begin() + (r + 1) * m.W) << '\n';
        return os;
    }
private:
    int H, W;
    vector<char> celle, buffer;
};

int main() {
    int H, W, G;
    cin >> H >> W >> G;
    Mondo m(H, W);
    for (int r = 0; r < H; r++) {
        string riga;
        cin >> riga;
        for (int c = 0; c < W; c++) m.imposta(r, c, riga[c] == '#');
    }
    for (int g = 0; g < G; g++) m.passo();
    cout << m << "vive: " << m.vive() << endl;
    return 0;
}
```

```test
5 5 1
.....
..#..
..#..
..#..
.....
>>>
.....
.....
.###.
.....
.....
vive: 3
```

```test
6 6 4
.#....
..#...
###...
......
......
......
>>>
......
..#...
...#..
.###..
......
......
vive: 5
```

```test
4 4 3
.##.
.##.
....
....
>>>
.##.
.##.
....
....
vive: 4
```

hint: `int vicini(int r, int c) const { int n = 0; for (int dr = -1; dr <= 1; dr++) for (int dc = -1; dc <= 1; dc++) if ((dr || dc) && viva(r + dr, c + dc)) n++; return n; }`
hint: In `passo`: per ogni cella `int v = vicini(r, c); bool vive = viva(r, c) ? (v == 2 || v == 3) : (v == 3); buffer[r * W + c] = vive ? '#' : '.';` poi `celle.swap(buffer);`

```cpp solution
#include <algorithm>
#include <iostream>
#include <string>
#include <utility>
#include <vector>
using namespace std;

class Mondo {
public:
    Mondo(int h, int w) : H(h), W(w), celle(h * w, '.'), buffer(h * w, '.') {}
    void imposta(int r, int c, bool viva) { celle[r * W + c] = viva ? '#' : '.'; }
    bool viva(int r, int c) const { return celle[((r + H) % H) * W + (c + W) % W] == '#'; }
    int vicini(int r, int c) const {
        int n = 0;
        for (int dr = -1; dr <= 1; dr++)
            for (int dc = -1; dc <= 1; dc++)
                if ((dr || dc) && viva(r + dr, c + dc)) n++;
        return n;
    }
    void passo() {
        for (int r = 0; r < H; r++)
            for (int c = 0; c < W; c++) {
                int v = vicini(r, c);
                bool sopravvive = viva(r, c) ? (v == 2 || v == 3) : (v == 3);
                buffer[r * W + c] = sopravvive ? '#' : '.';
            }
        celle.swap(buffer);
    }
    int vive() const { return count(celle.begin(), celle.end(), '#'); }
    friend ostream& operator<<(ostream& os, const Mondo& m) {
        for (int r = 0; r < m.H; r++) os << string(m.celle.begin() + r * m.W, m.celle.begin() + (r + 1) * m.W) << '\n';
        return os;
    }
private:
    int H, W;
    vector<char> celle, buffer;
};

int main() {
    int H, W, G;
    cin >> H >> W >> G;
    Mondo m(H, W);
    for (int r = 0; r < H; r++) {
        string riga;
        cin >> riga;
        for (int c = 0; c < W; c++) m.imposta(r, c, riga[c] == '#');
    }
    for (int g = 0; g < G; g++) m.passo();
    cout << m << "vive: " << m.vive() << endl;
    return 0;
}
```
:::

:::recap
- Un progetto ben fatto parte da scelte di struttura motivate (memoria piatta, buffer, bordi toroidali).
- L'aggiornamento simultaneo si ottiene con un doppio buffer e `swap`.
- Metodi const, operator<< e regola dello zero rendono la classe pulita e sicura.
- Hai completato il Corso 6: sai lavorare come uno sviluppatore C++ professionale.
:::
