---
title: Matrici e tabelle
goal: Rappresentare griglie di dati con vector di vector e scorrerle con cicli annidati.
minutes: 20
---

## Una tabella è un elenco di righe
Una **matrice** (o tabella) ha righe e colonne: una scacchiera, un foglio di calcolo, i pixel di un'immagine. Il modo più semplice di rappresentarla è un **vector di vector**: un elenco di righe, dove ogni riga è un elenco di valori.

```cpp run
#include <iostream>
#include <vector>
using namespace std;

int main() {
    vector<vector<int>> m = {
        {1, 2, 3},
        {4, 5, 6}
    };
    cout << "Righe: " << m.size() << ", colonne: " << m[0].size() << endl;
    cout << "Elemento riga 1, colonna 2: " << m[1][2] << endl;
    for (const auto& riga : m) {
        for (int x : riga) cout << x << "\t";
        cout << endl;
    }
    return 0;
}
```

```output
Righe: 2, colonne: 3
Elemento riga 1, colonna 2: 6
1	2	3	
4	5	6	
```

- `m[r][c]`: prima la **riga**, poi la **colonna**, entrambe da 0.
- `auto` lascia al compilatore il compito di dedurre il tipo (qui `vector<int>`): comodo quando il nome del tipo è lungo.
- Per creare una matrice R×C piena di zeri: `vector<vector<int>> m(R, vector<int>(C, 0));`

:::quiz
? In una matrice di 3 righe e 4 colonne, come si accede all'elemento in basso a destra?
- `m[4][3]`
- `m[3][4]`
  ! Gli indici partono da 0: l'ultima riga è la 2.
+ `m[2][3]`
> Ultima riga = 3 − 1 = 2, ultima colonna = 4 − 1 = 3.
:::

## Cicli annidati sugli indici
Quando servono le posizioni (per esempio per sommare per righe o per colonne) si usano due `for` con indici:

```cpp run
#include <iostream>
#include <vector>
using namespace std;

int main() {
    vector<vector<int>> m = {{1, 2, 3}, {4, 5, 6}, {7, 8, 9}};
    int n = m.size();
    int diagonale = 0;
    for (int i = 0; i < n; i++) diagonale += m[i][i];
    cout << "Diagonale: " << diagonale << endl;
    for (int c = 0; c < n; c++) {          // per ogni colonna
        int s = 0;
        for (int r = 0; r < n; r++) s += m[r][c];
        cout << "Colonna " << c << ": " << s << endl;
    }
    return 0;
}
```

```output
Diagonale: 15
Colonna 0: 12
Colonna 1: 15
Colonna 2: 18
```

> Ricorda la differenza: per sommare una **riga** fissi `r` e fai variare `c`; per una **colonna** fissi `c` e fai variare `r`.

:::quiz
? Quale istruzione trasforma la matrice quadrata `m` nella sua trasposta (righe ↔ colonne), se eseguita per tutte le coppie con `i < j`?
- `m[i][j] = m[j][i];`
  ! Così perdi il valore originale di m[i][j].
+ `swap(m[i][j], m[j][i]);`
- `m[i][i] = m[j][j];`
> `swap` scambia i due valori senza perderne nessuno; limitarsi a i < j evita di scambiarli due volte.
:::

:::sfida
Leggi due numeri `R` e `C`, poi una matrice di `R` righe e `C` colonne di interi. Stampa:

- la somma di ogni **riga**, una per riga, nel formato `Riga 0: 6`;
- l'indice della **colonna con la somma più alta** (in caso di parità, la prima).

Esempio con input `2 3` e righe `1 2 3` e `4 0 1`:

```output
Riga 0: 6
Riga 1: 5
Colonna max: 0
```

```cpp starter
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int R, C;
    cin >> R >> C;
    vector<vector<int>> m(R, vector<int>(C));
    for (auto& riga : m)
        for (int& x : riga) cin >> x;
    // completa qui
    return 0;
}
```

```test
2 3
1 2 3
4 0 1
>>>
Riga 0: 6
Riga 1: 5
Colonna max: 0
```

```test
3 2
1 5
2 5
3 0
>>>
Riga 0: 6
Riga 1: 7
Riga 2: 3
Colonna max: 1
```

hint: Per le colonne: `for (int c = 0; c < C; c++) { int s = 0; for (int r = 0; r < R; r++) s += m[r][c]; ... }`
hint: Tieni `migliore` (indice) e `somma_migliore`; aggiorna solo con `>` per mantenere la prima in caso di parità.

```cpp solution
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int R, C;
    cin >> R >> C;
    vector<vector<int>> m(R, vector<int>(C));
    for (auto& riga : m)
        for (int& x : riga) cin >> x;
    for (int r = 0; r < R; r++) {
        int s = 0;
        for (int x : m[r]) s += x;
        cout << "Riga " << r << ": " << s << endl;
    }
    int migliore = 0, somma_migliore = 0;
    for (int c = 0; c < C; c++) {
        int s = 0;
        for (int r = 0; r < R; r++) s += m[r][c];
        if (c == 0 || s > somma_migliore) { migliore = c; somma_migliore = s; }
    }
    cout << "Colonna max: " << migliore << endl;
    return 0;
}
```
:::

:::recap
- Una matrice si rappresenta con `vector<vector<T>>`: un elenco di righe.
- `m[r][c]`: prima la riga, poi la colonna.
- Righe: fissi r e scorri c; colonne: fissi c e scorri r.
- `auto` deduce il tipo per te, utile con tipi lunghi.
:::
