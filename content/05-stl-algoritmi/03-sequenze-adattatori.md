---
title: deque, list e gli adattatori stack, queue, priority_queue
goal: Scegliere tra i contenitori sequenziali e usare pile, code e code con priorità.
minutes: 20
---

## Altri contenitori sequenziali
| Contenitore | Struttura | Punti di forza | Punti deboli |
|---|---|---|---|
| `vector` | blocco contiguo | accesso O(1), cache-friendly | inserimento in testa O(n) |
| `deque` | blocchi a pezzi | inserimento/rimozione O(1) **in testa e in coda**, accesso O(1) | un po' più lento di vector |
| `list` | lista doppiamente collegata | inserimento/rimozione O(1) ovunque (con un iteratore), iteratori stabili | niente accesso per indice, pessimo per la cache |
| `forward_list` | lista semplice | minima memoria | solo in avanti |

> In pratica: **usa `vector` per default**. Scegli `deque` se ti servono inserimenti in testa; `list` raramente, quando devi spostare elementi tra liste o tenere iteratori stabili durante molte modifiche.

## Gli adattatori: interfacce ristrette
Gli **adattatori** offrono un'interfaccia limitata e chiara sopra un altro contenitore:

| Adattatore | Politica | Operazioni |
|---|---|---|
| `stack` | LIFO: l'ultimo entrato è il primo a uscire | `push`, `pop`, `top` |
| `queue` | FIFO: il primo entrato è il primo a uscire | `push`, `pop`, `front`, `back` |
| `priority_queue` | esce sempre il **più grande** | `push`, `pop`, `top` (O(log n)) |

```cpp run
#include <functional>
#include <iostream>
#include <queue>
#include <stack>
#include <string>
#include <vector>
using namespace std;

int main() {
    stack<string> pila;                 // annulla/ripristina, parentesi, ricorsione simulata
    for (string s : {"apri", "scrivi", "salva"}) pila.push(s);
    cout << "ultimo: " << pila.top() << endl;
    pila.pop();
    cout << "ora: " << pila.top() << endl;

    queue<int> coda;                    // code di attesa, visite in ampiezza
    for (int i = 1; i <= 3; i++) coda.push(i * 10);
    cout << "primo: " << coda.front() << endl;
    coda.pop();
    cout << "ora: " << coda.front() << ", in coda: " << coda.size() << endl;

    priority_queue<int> pq;             // il massimo in cima
    for (int x : {5, 1, 9, 3}) pq.push(x);
    cout << "max: " << pq.top() << endl;
    priority_queue<int, vector<int>, greater<int>> minpq;   // il minimo in cima
    for (int x : {5, 1, 9, 3}) minpq.push(x);
    while (!minpq.empty()) { cout << minpq.top() << " "; minpq.pop(); }
    cout << endl;
    return 0;
}
```

```output
ultimo: salva
ora: scrivi
primo: 10
ora: 20, in coda: 2
max: 9
1 3 5 9 
```

>! `pop()` **non restituisce** l'elemento: prima leggi con `top()`/`front()`, poi chiami `pop()`. E chiamarli su un contenitore vuoto è undefined behavior: controlla `empty()`.

:::quiz
? In una coda di stampa i documenti vanno stampati nell'ordine di arrivo. Quale adattatore usi?
- stack
+ queue
- priority_queue
> FIFO: il primo arrivato è il primo servito.
:::

## Un classico con la pila: parentesi bilanciate
Una pila è perfetta quando bisogna "ricordare in ordine inverso": ogni parentesi aperta viene messa nella pila, e ogni chiusa deve corrispondere all'ultima aperta.

:::quiz
? Per controllare `( [ ) ]` con una pila, che cosa succede leggendo `)`?
+ In cima c'è `[`, che non corrisponde a `)`: la sequenza non è bilanciata
- La pila è vuota
- `)` viene messa nella pila
> L'ultima aperta deve essere la prima chiusa: qui l'ordine è sbagliato.
:::

:::sfida
Per ogni riga di input (sequenze di caratteri senza spazi), stampa `ok` se le parentesi `()`, `[]`, `{}` sono **bilanciate e ben annidate**, altrimenti `errore in posizione P` dove P è l'indice (da 0) del primo carattere che rende la sequenza sbagliata; se alla fine restano parentesi aperte, P è la lunghezza della riga. Gli altri caratteri vanno ignorati.

```cpp starter
#include <iostream>
#include <stack>
#include <string>
using namespace std;

int main() {
    string s;
    while (cin >> s) {
        // usa uno stack<char>
    }
    return 0;
}
```

```test
(a[b]{c})
([)]
((x)
}{
a+b
>>>
ok
errore in posizione 2
errore in posizione 4
errore in posizione 0
ok
```

hint: Per le aperte: `pila.push(c)`. Per le chiuse: se la pila è vuota o `pila.top()` non è la corrispondente aperta → errore in quella posizione; altrimenti `pila.pop()`.
hint: Funzione utile: `char apertura(char c) { return c == ')' ? '(' : c == ']' ? '[' : '{'; }`

```cpp solution
#include <iostream>
#include <stack>
#include <string>
using namespace std;

char apertura(char c) { return c == ')' ? '(' : c == ']' ? '[' : '{'; }

int main() {
    string s;
    while (cin >> s) {
        stack<char> pila;
        int errore = -1;
        for (int i = 0; i < (int)s.size() && errore < 0; i++) {
            char c = s[i];
            if (c == '(' || c == '[' || c == '{') pila.push(c);
            else if (c == ')' || c == ']' || c == '}') {
                if (pila.empty() || pila.top() != apertura(c)) errore = i;
                else pila.pop();
            }
        }
        if (errore < 0 && !pila.empty()) errore = s.size();
        if (errore < 0) cout << "ok" << endl;
        else cout << "errore in posizione " << errore << endl;
    }
    return 0;
}
```
:::

:::recap
- vector per default; deque per inserimenti in testa; list raramente.
- stack (LIFO), queue (FIFO) e priority_queue (massimo in cima) sono adattatori.
- `pop()` non restituisce l'elemento e non va chiamato su un contenitore vuoto.
- `greater<T>` trasforma la priority_queue in una coda con il minimo in cima.
:::
