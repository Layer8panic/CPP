---
title: Grafi: visite in ampiezza e in profondità
goal: Rappresentare un grafo con liste di adiacenza e visitarlo con BFS e DFS.
minutes: 20
---

## Che cos'è un grafo
Un **grafo** è un insieme di **nodi** collegati da **archi**: città e strade, persone e amicizie, pagine web e link, stati di un gioco e mosse. È la struttura dati più generale di tutte.

La rappresentazione più usata è la **lista di adiacenza**: per ogni nodo, l'elenco dei vicini.

```cpp
int n = 5;
vector<vector<int>> adj(n);
auto arco = [&](int a, int b) { adj[a].push_back(b); adj[b].push_back(a); };  // non orientato
```

## BFS: visita in ampiezza
La **BFS** (Breadth-First Search) esplora "a cerchi concentrici": prima i vicini del nodo di partenza, poi i vicini dei vicini, e così via. Usa una **coda**. Proprietà fondamentale: in un grafo senza pesi trova il **cammino minimo** (meno archi) da un nodo a tutti gli altri. Costo O(nodi + archi).

```cpp run
#include <iostream>
#include <queue>
#include <vector>
using namespace std;

int main() {
    int n = 6;
    vector<vector<int>> adj(n);
    auto arco = [&](int a, int b) { adj[a].push_back(b); adj[b].push_back(a); };
    arco(0, 1); arco(0, 2); arco(1, 3); arco(2, 3); arco(3, 4);   // il nodo 5 è isolato

    vector<int> dist(n, -1);
    queue<int> q;
    dist[0] = 0;
    q.push(0);
    while (!q.empty()) {
        int u = q.front(); q.pop();
        for (int v : adj[u]) {
            if (dist[v] == -1) {          // non ancora visitato
                dist[v] = dist[u] + 1;
                q.push(v);
            }
        }
    }
    for (int i = 0; i < n; i++) cout << "nodo " << i << ": " << dist[i] << endl;
    return 0;
}
```

```output
nodo 0: 0
nodo 1: 1
nodo 2: 1
nodo 3: 2
nodo 4: 3
nodo 5: -1
```

:::quiz
? Perché la BFS usa una coda e non una pila?
+ Per visitare prima tutti i nodi più vicini e poi quelli più lontani
- Perché la pila non esiste nella libreria standard
- È indifferente
> La politica FIFO garantisce l'ordine per distanza crescente.
:::

## DFS: visita in profondità
La **DFS** (Depth-First Search) segue un cammino il più a fondo possibile e torna indietro (*backtracking*) quando non può proseguire. Si scrive in modo naturale con la **ricorsione**. Serve per trovare componenti connesse, cicli, ordinamenti topologici, risolvere labirinti.

```cpp run
#include <iostream>
#include <vector>
using namespace std;

void dfs(int u, const vector<vector<int>>& adj, vector<bool>& visto, vector<int>& componente) {
    visto[u] = true;
    componente.push_back(u);
    for (int v : adj[u]) if (!visto[v]) dfs(v, adj, visto, componente);
}

int main() {
    int n = 7;
    vector<vector<int>> adj(n);
    auto arco = [&](int a, int b) { adj[a].push_back(b); adj[b].push_back(a); };
    arco(0, 1); arco(1, 2); arco(3, 4); arco(5, 6); arco(6, 3);
    vector<bool> visto(n, false);
    int k = 0;
    for (int i = 0; i < n; i++) {
        if (visto[i]) continue;
        vector<int> comp;
        dfs(i, adj, visto, comp);
        cout << "componente " << ++k << ":";
        for (int x : comp) cout << " " << x;
        cout << endl;
    }
    return 0;
}
```

```output
componente 1: 0 1 2
componente 2: 3 4 6 5
```

> Per i grafi **pesati** (strade con lunghezze) il cammino minimo si trova con l'algoritmo di **Dijkstra**: una BFS che usa una `priority_queue` al posto della coda.

:::quiz
? Quale visita trova il minor numero di mosse per uscire da un labirinto?
+ BFS
- DFS
> La DFS trova *un* percorso, non necessariamente il più corto.
:::

:::sfida
**Labirinto.** La prima riga contiene `R C`, poi `R` righe di `C` caratteri: `#` muro, `.` libero, `S` partenza, `E` uscita. Ci si muove in su, giù, sinistra, destra. Stampa il numero **minimo di passi** da S a E, oppure `impossibile`.

```cpp starter
#include <iostream>
#include <queue>
#include <string>
#include <utility>
#include <vector>
using namespace std;

int main() {
    int R, C;
    cin >> R >> C;
    vector<string> g(R);
    for (auto& riga : g) cin >> riga;
    // BFS sulla griglia
    return 0;
}
```

```test
4 5
S..#.
.#...
...#E
.#...
>>>
6
```

```test
3 3
S#E
.#.
.#.
>>>
impossibile
```

hint: Trova S, metti la sua posizione in una `queue<pair<int,int>>` e usa una matrice `dist(R, vector<int>(C, -1))`.
hint: Direzioni: `int dr[] = {1, -1, 0, 0}, dc[] = {0, 0, 1, -1};` — controlla che la cella sia dentro la griglia, non sia `#` e non sia già visitata.

```cpp solution
#include <iostream>
#include <queue>
#include <string>
#include <utility>
#include <vector>
using namespace std;

int main() {
    int R, C;
    cin >> R >> C;
    vector<string> g(R);
    for (auto& riga : g) cin >> riga;
    vector<vector<int>> dist(R, vector<int>(C, -1));
    queue<pair<int, int>> q;
    for (int r = 0; r < R; r++)
        for (int c = 0; c < C; c++)
            if (g[r][c] == 'S') { dist[r][c] = 0; q.push({r, c}); }
    int dr[] = {1, -1, 0, 0}, dc[] = {0, 0, 1, -1};
    while (!q.empty()) {
        auto [r, c] = q.front();
        q.pop();
        if (g[r][c] == 'E') { cout << dist[r][c] << endl; return 0; }
        for (int k = 0; k < 4; k++) {
            int nr = r + dr[k], nc = c + dc[k];
            if (nr < 0 || nr >= R || nc < 0 || nc >= C) continue;
            if (g[nr][nc] == '#' || dist[nr][nc] != -1) continue;
            dist[nr][nc] = dist[r][c] + 1;
            q.push({nr, nc});
        }
    }
    cout << "impossibile" << endl;
    return 0;
}
```
:::

:::recap
- Un grafo è fatto di nodi e archi; si rappresenta di solito con liste di adiacenza.
- BFS usa una coda e trova i cammini minimi in grafi non pesati.
- DFS è ricorsiva e serve per componenti, cicli e backtracking.
- Entrambe costano O(nodi + archi); per grafi pesati c'è Dijkstra.
:::
