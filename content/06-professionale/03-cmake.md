---
title: CMake e la gestione delle dipendenze
goal: Descrivere un progetto con CMake, compilarlo su ogni sistema e aggiungere librerie esterne.
minutes: 20
---

## Perché un sistema di build
Con tre file puoi scrivere a mano il comando `g++`. Con trecento, con librerie esterne, test, configurazioni debug e release e tre sistemi operativi diversi, serve uno strumento. **CMake** è lo standard di fatto nel mondo C++: descrivi il progetto in un file `CMakeLists.txt` e CMake genera i file per il tuo sistema di build (Make, Ninja, Visual Studio, Xcode).

```text
progetto/
├── CMakeLists.txt
├── include/
│   └── geo/geometria.hpp
├── src/
│   ├── geometria.cpp
│   └── main.cpp
└── tests/
    └── test_geometria.cpp
```

```text
cmake_minimum_required(VERSION 3.25)
project(Geometria VERSION 1.0 LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 23)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

# una libreria con il codice riusabile
add_library(geo src/geometria.cpp)
target_include_directories(geo PUBLIC include)
target_compile_options(geo PRIVATE -Wall -Wextra)

# l'eseguibile che la usa
add_executable(app src/main.cpp)
target_link_libraries(app PRIVATE geo)
```

Si compila **fuori dai sorgenti** (in una cartella `build`):

```text
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release
cmake --build build
./build/app
```

:::quiz
? Che cosa fa `target_link_libraries(app PRIVATE geo)`?
+ Collega la libreria geo all'eseguibile app e gli rende visibili i suoi header pubblici
- Copia i sorgenti di geo dentro app
- Installa geo nel sistema
> In CMake moderno tutto è "per target": dipendenze, opzioni e cartelle di include si propagano tramite i collegamenti.
:::

## CMake moderno: tutto è un target
La regola d'oro del CMake moderno è ragionare per **target** (librerie ed eseguibili) e per **visibilità**:

| Parola chiave | Significato |
|---|---|
| `PRIVATE` | serve solo per compilare questo target |
| `PUBLIC` | serve a questo target **e** a chi lo usa |
| `INTERFACE` | serve solo a chi lo usa (es. librerie header-only) |

>! Evita i comandi "globali" vecchio stile (`include_directories`, `add_definitions`, `link_libraries`): valgono per tutto e rendono i progetti grandi ingestibili.

## Librerie esterne
Tre modi comuni per aggiungere una dipendenza:

1. **`find_package`** – la libreria è già installata nel sistema: `find_package(fmt REQUIRED)` e poi `target_link_libraries(app PRIVATE fmt::fmt)`.
2. **`FetchContent`** – CMake scarica la libreria durante la configurazione:

```text
include(FetchContent)
FetchContent_Declare(Catch2 GIT_REPOSITORY https://github.com/catchorg/Catch2.git GIT_TAG v3.7.1)
FetchContent_MakeAvailable(Catch2)
target_link_libraries(test_geo PRIVATE geo Catch2::Catch2WithMain)
```

3. **Gestori di pacchetti** come **vcpkg** e **Conan**, che installano centinaia di librerie con le versioni giuste per ogni piattaforma.

> Configurazioni condivise e ripetibili si salvano in `CMakePresets.json`: chi clona il progetto esegue `cmake --preset release` e ottiene esattamente la tua configurazione.

:::quiz
? Una libreria header-only (solo .hpp) come si dichiara in CMake?
- add_executable
+ add_library(nome INTERFACE) con target_include_directories(nome INTERFACE include)
- Non si può usare con CMake
> Non ha nulla da compilare: espone solo le cartelle di include a chi la usa.
:::

:::sfida
Un buon esercizio per pensare "a target": scrivi un piccolo programma che **simula la risoluzione delle dipendenze** di CMake. Ogni riga dell'input ha la forma `target: dip1 dip2 ...` (può non avere dipendenze). Stampa un **ordine di build** valido in cui ogni target compare **dopo** tutte le sue dipendenze; tra i target pronti scegli sempre quello **alfabeticamente minore** (così l'ordine è unico). Se c'è un ciclo stampa `ciclo!`.

È l'**ordinamento topologico** (algoritmo di Kahn): conta per ogni nodo quante dipendenze mancano, parti da quelli a zero (usa una `priority_queue` con `greater` o un `set`).

```cpp starter
#include <iostream>
#include <map>
#include <set>
#include <sstream>
#include <string>
#include <vector>
using namespace std;

int main() {
    map<string, vector<string>> dip;    // target -> sue dipendenze
    string riga;
    while (getline(cin, riga)) {
        // analizza "target: a b c"
    }
    // ordinamento topologico
    return 0;
}
```

```test
app: geo log
geo: math
test: geo catch
log:
math:
catch:
>>>
catch log math geo app test
```

```test
a: b
b: a
>>>
ciclo!
```

hint: Costruisci `mancanti[t] = numero di dipendenze` e `usatoDa[d]` (chi dipende da d). Ogni dipendenza citata va aggiunta ai nodi anche se non ha una riga propria.
hint: `set<string> pronti` con i nodi a zero; ripeti: prendi `*pronti.begin()`, aggiungilo all'ordine, decrementa `mancanti` di chi lo usa e inserisci in `pronti` quelli arrivati a zero. Se alla fine l'ordine ha meno nodi del totale, c'è un ciclo.

```cpp solution
#include <iostream>
#include <map>
#include <set>
#include <sstream>
#include <string>
#include <vector>
using namespace std;

int main() {
    map<string, vector<string>> dip;
    string riga;
    while (getline(cin, riga)) {
        auto pos = riga.find(':');
        if (pos == string::npos) continue;
        string t = riga.substr(0, pos);
        istringstream in(riga.substr(pos + 1));
        dip[t];
        string d;
        while (in >> d) { dip[t].push_back(d); dip[d]; }
    }
    map<string, int> mancanti;
    map<string, vector<string>> usatoDa;
    for (const auto& [t, ds] : dip) {
        mancanti[t] += ds.size();
        for (const auto& d : ds) usatoDa[d].push_back(t);
    }
    set<string> pronti;
    for (const auto& [t, n] : mancanti) if (n == 0) pronti.insert(t);
    vector<string> ordine;
    while (!pronti.empty()) {
        string t = *pronti.begin();
        pronti.erase(pronti.begin());
        ordine.push_back(t);
        for (const auto& u : usatoDa[t]) if (--mancanti[u] == 0) pronti.insert(u);
    }
    if (ordine.size() < dip.size()) { cout << "ciclo!" << endl; return 0; }
    for (size_t i = 0; i < ordine.size(); i++) cout << (i ? " " : "") << ordine[i];
    cout << endl;
    return 0;
}
```
:::

:::recap
- CMake descrive il progetto in modo portabile e genera i file di build.
- Ragiona per target: add_library, add_executable, target_link_libraries.
- PRIVATE, PUBLIC e INTERFACE controllano che cosa si propaga a chi usa un target.
- Le dipendenze si aggiungono con find_package, FetchContent o gestori come vcpkg e Conan.
:::
