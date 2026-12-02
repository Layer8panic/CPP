---
title: Le funzioni: dare un nome a un compito
goal: Capire a cosa servono le funzioni, scriverne una e chiamarla più volte.
minutes: 20
---

## Benvenuto nel Corso 2
Da qui in avanti il tuo codice viene compilato da un **vero compilatore g++** (lo stesso che useresti sul tuo computer), con lo standard **C++23**. Due differenze rispetto al Corso 1:

- premi **▶ Esegui** quando vuoi compilare: il controllo non avviene più mentre scrivi;
- se il programma legge dati con `cin`, scrivili **prima** nel riquadro **⌨️ Input del programma**, una riga per valore.

Gli errori di g++ sono in inglese: l'app li traduce e li spiega in italiano, ma ti mostra anche il messaggio originale. Imparare a leggerli è un'abilità da professionista.

:::quiz
? Dal Corso 2, quando il programma usa `cin`, dove si scrivono i dati?
- Nella console mentre il programma gira
  ! Il compilatore online esegue il programma tutto in una volta: l'input va preparato prima.
+ Nel riquadro «Input del programma», prima di premere Esegui
- Direttamente nel codice, dopo `cin`
> Il compilatore reale riceve programma e input insieme, poi restituisce l'output.
:::

## Perché servono le funzioni
Immagina di dover stampare la stessa cornice in tre punti del programma. Copiare e incollare le stesse righe tre volte funziona, ma se poi vuoi cambiare la cornice devi correggerla in tre posti (e prima o poi ne dimentichi uno).

Una **funzione** è un blocco di istruzioni con un **nome**. La scrivi una volta e la **chiami** ogni volta che serve:

```cpp run
#include <iostream>
using namespace std;

void cornice() {          // definizione della funzione
    cout << "+--------+" << endl;
}

int main() {
    cornice();            // chiamata
    cout << "| Ciao!  |" << endl;
    cornice();            // seconda chiamata
    return 0;
}
```

```output
+--------+
| Ciao!  |
+--------+
```

- `void` significa che la funzione **non restituisce** nessun valore: esegue solo delle azioni.
- `cornice` è il nome; le parentesi `()` vuote dicono che non riceve dati.
- Per **chiamarla** scrivi il nome seguito da `()` e dal punto e virgola.

> Anche `main` è una funzione: è quella che il sistema operativo chiama per prima.

:::quiz
? Quante volte viene stampata la riga `+--------+` nell'esempio?
- 1
+ 2
- 3
> La funzione è definita una volta ma chiamata due volte: ogni chiamata esegue tutto il suo corpo.
:::

## Dove scrivere le funzioni
Il compilatore legge il file **dall'alto verso il basso**: una funzione deve essere conosciuta **prima** di essere chiamata. Hai due possibilità:

1. definirla sopra `main` (come nell'esempio);
2. scrivere sopra `main` solo il suo **prototipo** (la prima riga seguita da `;`) e il corpo più in basso.

```cpp run
#include <iostream>
using namespace std;

void saluta();            // prototipo: "esiste una funzione saluta"

int main() {
    saluta();
    return 0;
}

void saluta() {           // definizione completa
    cout << "Buongiorno!" << endl;
}
```

```output
Buongiorno!
```

>! Se chiami una funzione che il compilatore non ha ancora visto, g++ risponde con l'errore «'saluta' was not declared in this scope».

:::run
Prova: premi **▶ Prova nell'editor** sul secondo esempio, poi cancella la riga del prototipo e premi **▶ Esegui**. Leggi l'errore, rimetti il prototipo ed esegui di nuovo finché vedi «Buongiorno!».
expect: Buongiorno!
:::

## Sfida
:::sfida
Scrivi una funzione `void linea()` che stampa 10 trattini `----------` e va a capo. Usala in `main` per ottenere esattamente:

```output
----------
Menu
----------
1. Nuova partita
2. Esci
----------
```

```cpp starter
#include <iostream>
using namespace std;

// scrivi qui la funzione linea()

int main() {
    // usa linea() tre volte
    cout << "Menu" << endl;
    cout << "1. Nuova partita" << endl;
    cout << "2. Esci" << endl;
    return 0;
}
```

```test
----------
Menu
----------
1. Nuova partita
2. Esci
----------
```

hint: La funzione è `void linea() { cout << "----------" << endl; }` e va scritta sopra `main`.
hint: In `main` chiama `linea();` prima di «Menu», dopo «Menu» e alla fine.

```cpp solution
#include <iostream>
using namespace std;

void linea() {
    cout << "----------" << endl;
}

int main() {
    linea();
    cout << "Menu" << endl;
    linea();
    cout << "1. Nuova partita" << endl;
    cout << "2. Esci" << endl;
    linea();
    return 0;
}
```
:::

:::recap
- Una funzione è un blocco di istruzioni con un nome, riutilizzabile.
- `void` indica che la funzione non restituisce un valore.
- Si chiama scrivendo `nome();` e può essere chiamata quante volte vuoi.
- Va dichiarata prima dell'uso: definizione sopra `main` oppure prototipo.
:::
