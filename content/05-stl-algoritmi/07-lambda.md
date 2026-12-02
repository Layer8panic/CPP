---
title: Le funzioni lambda
goal: Scrivere funzioni anonime al volo, catturare variabili e passarle agli algoritmi.
minutes: 20
---

## Funzioni dove servono
Molti algoritmi accettano una **funzione** che personalizza il loro comportamento: con quale criterio ordinare, quale condizione cercare. Una **lambda** è una funzione senza nome scritta direttamente nel punto in cui serve:

```cpp
[cattura](parametri) -> tipo_ritorno { corpo }   // il tipo di ritorno di solito si omette
```

```cpp run
#include <algorithm>
#include <iostream>
#include <string>
#include <vector>
using namespace std;

int main() {
    vector<string> nomi = {"Beatrice", "Al", "Carlo", "Eva"};
    sort(nomi.begin(), nomi.end(), [](const string& a, const string& b) {
        return a.size() < b.size();               // ordina per lunghezza
    });
    for (const auto& n : nomi) cout << n << " ";
    cout << endl;

    auto quadrato = [](int x) { return x * x; };  // una lambda si può salvare in una variabile
    cout << quadrato(7) << endl;

    vector<int> v = {5, 12, 8, 21, 3};
    auto it = find_if(v.begin(), v.end(), [](int x) { return x > 10; });
    cout << "primo > 10: " << *it << endl;
    cout << "pari: " << count_if(v.begin(), v.end(), [](int x) { return x % 2 == 0; }) << endl;
    return 0;
}
```

```output
Al Eva Carlo Beatrice 
49
primo > 10: 12
pari: 2
```

:::quiz
? Che cosa restituisce `[](int a, int b) { return a > b; }` usata come criterio di sort?
- Un ordinamento crescente
+ Un ordinamento decrescente
- Errore: le lambda non si possono passare a sort
> Il criterio dice quando a deve venire prima di b: qui quando è più grande.
:::

## Le catture
Una lambda può usare le variabili del contesto in cui è scritta solo se le **cattura**:

| Cattura | Significato |
|---|---|
| `[]` | niente |
| `[x]` | x per **copia** (valore al momento della creazione) |
| `[&x]` | x per **riferimento** (vede e modifica l'originale) |
| `[=]` | tutto ciò che usa, per copia |
| `[&]` | tutto ciò che usa, per riferimento |
| `[this]` | il puntatore all'oggetto corrente (dentro un metodo) |

```cpp run
#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    vector<int> v = {4, 9, 1, 7, 3};
    int soglia = 5;
    int conteggio = 0;
    for_each(v.begin(), v.end(), [soglia, &conteggio](int x) {
        if (x > soglia) conteggio++;          // modifica l'originale (catturato per riferimento)
    });
    cout << conteggio << endl;

    auto contatore = [n = 0]() mutable { return ++n; };   // cattura inizializzata + stato proprio
    contatore(); contatore();
    cout << contatore() << endl;
    return 0;
}
```

```output
2
3
```

- Per copia il valore è "congelato" al momento della creazione; `mutable` permette di modificare le proprie copie.
- `[n = 0]` crea una variabile nuova dentro la lambda (cattura inizializzata, C++14).

>! Una lambda che cattura per **riferimento** non deve sopravvivere alle variabili catturate: restituirla da una funzione che cattura locali per riferimento crea riferimenti pendenti.

:::quiz
? `int k = 1; auto f = [k]() { return k; }; k = 5;` Che cosa restituisce `f()`?
+ 1
- 5
- Errore di compilazione
> La cattura per copia avviene alla creazione della lambda.
:::

## Conservare le lambda: auto e std::function
Ogni lambda ha un tipo unico generato dal compilatore: per salvarla si usa `auto`. Per conservare in uno stesso contenitore funzioni diverse si usa `std::function<firma>` (header `<functional>`), che però ha un piccolo costo (può allocare memoria e impedisce l'inlining).

:::sfida
Leggi righe `nome eta citta` fino alla fine e mettile in un `vector<Persona>`. Poi, usando **solo algoritmi con lambda**:

1. ordina per **città** e, a parità di città, per **età decrescente**, e stampa `nome (eta, citta)`;
2. stampa quante persone hanno un'età ≥ di una soglia letta **prima** dei dati (cattura la soglia);
3. stampa il nome della persona **più giovane** con `min_element`.

```cpp starter
#include <algorithm>
#include <iostream>
#include <string>
#include <vector>
using namespace std;

struct Persona {
    string nome;
    int eta;
    string citta;
};

int main() {
    int soglia;
    cin >> soglia;
    vector<Persona> v;
    Persona p;
    while (cin >> p.nome >> p.eta >> p.citta) v.push_back(p);
    // 1. sort con lambda
    // 2. count_if con cattura
    // 3. min_element
    return 0;
}
```

```test
30
Ada 36 Torino
Bob 17 Milano
Eva 42 Torino
Ugo 30 Milano
>>>
Ugo (30, Milano)
Bob (17, Milano)
Eva (42, Torino)
Ada (36, Torino)
Almeno 30 anni: 3
Piu giovane: Bob
```

hint: Criterio: `[](const Persona& a, const Persona& b) { if (a.citta != b.citta) return a.citta < b.citta; return a.eta > b.eta; }`
hint: `count_if(v.begin(), v.end(), [soglia](const Persona& p) { return p.eta >= soglia; })`

```cpp solution
#include <algorithm>
#include <iostream>
#include <string>
#include <vector>
using namespace std;

struct Persona {
    string nome;
    int eta;
    string citta;
};

int main() {
    int soglia;
    cin >> soglia;
    vector<Persona> v;
    Persona p;
    while (cin >> p.nome >> p.eta >> p.citta) v.push_back(p);
    sort(v.begin(), v.end(), [](const Persona& a, const Persona& b) {
        if (a.citta != b.citta) return a.citta < b.citta;
        return a.eta > b.eta;
    });
    for (const auto& x : v) cout << x.nome << " (" << x.eta << ", " << x.citta << ")" << endl;
    cout << "Almeno " << soglia << " anni: "
         << count_if(v.begin(), v.end(), [soglia](const Persona& q) { return q.eta >= soglia; }) << endl;
    auto giovane = min_element(v.begin(), v.end(), [](const Persona& a, const Persona& b) { return a.eta < b.eta; });
    if (giovane != v.end()) cout << "Piu giovane: " << giovane->nome << endl;
    return 0;
}
```
:::

:::recap
- Una lambda è una funzione anonima: `[cattura](parametri) { corpo }`.
- Le catture per copia congelano il valore, quelle per riferimento vedono l'originale.
- Le lambda personalizzano gli algoritmi: sort, find_if, count_if, for_each…
- Si salvano con `auto`; `std::function` permette di conservare funzioni diverse con la stessa firma.
:::
