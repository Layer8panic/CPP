---
title: std::format, std::print e std::chrono
goal: Formattare testo in modo moderno e lavorare con tempi, durate e date.
minutes: 20
---

## std::format e std::print
`std::format` (C++20, header `<format>`) costruisce stringhe con segnaposto `{}`, in modo **sicuro** (i tipi sono controllati a compilazione) e **veloce**. `std::print` e `std::println` (C++23, header `<print>`) stampano direttamente.

```cpp run
#include <format>
#include <iostream>
#include <print>
#include <string>
using namespace std;

int main() {
    string nome = "Ada";
    double media = 8.4567;
    println("Ciao {}, la tua media è {:.2f}", nome, media);
    println("[{:>8}] [{:<8}] [{:^8}]", "destra", "sinistra", "centro");
    println("{:08.3f} | {:+d} | {:x} | {:b} | {:e}", 3.14159, 42, 255, 5, 12345.678);
    println("{1} viene dopo {0}", "primo", "secondo");          // argomenti per posizione
    string s = format("{:*^20}", " MENU ");
    cout << s << endl;
    return 0;
}
```

```output
Ciao Ada, la tua media è 8.46
[  destra] [sinistra] [ centro ]
0003.142 | +42 | ff | 101 | 1.234568e+04
secondo viene dopo primo
******* MENU *******
```

| Specifica | Significato |
|---|---|
| `{:.2f}` | 2 decimali |
| `{:8}` / `{:>8}` / `{:<8}` / `{:^8}` | larghezza 8, allineamento a destra / sinistra / centro |
| `{:08}` | riempi con zeri |
| `{:x}`, `{:b}`, `{:o}` | esadecimale, binario, ottale |
| `{:+}` | mostra sempre il segno |
| `{:*^20}` | centra in 20 caratteri riempiendo con `*` |

> Per far stampare a `format` i tuoi tipi si specializza `std::formatter<T>`; molti progetti usano anche la libreria `fmt`, da cui `std::format` deriva.

:::quiz
? Che cosa produce `format("{:05d}", 42)`?
+ 00042
- 42000
- "   42"
> Larghezza 5 con riempimento di zeri a sinistra.
:::

## std::chrono: tempi e durate
`<chrono>` rappresenta il tempo con **tipi distinti** per durate e istanti, così non si confondono più secondi e millisecondi:

```cpp run
#include <chrono>
#include <iostream>
#include <print>
using namespace std;
using namespace std::chrono;

int main() {
    auto durata = 1h + 30min + 15s;                          // letterali di durata
    println("{} secondi", duration_cast<seconds>(durata).count());
    minutes m = duration_cast<minutes>(durata);
    println("{} minuti interi", m.count());

    auto inizio = steady_clock::now();                        // misurare il tempo
    long long s = 0;
    for (int i = 0; i < 1'000'000; i++) s += i;
    auto fine = steady_clock::now();
    auto us = duration_cast<microseconds>(fine - inizio);
    println("somma {} calcolata (tempo: {} µs circa)", s, us.count() >= 0 ? "qualche" : "?");

    year_month_day data{2024y, February, 29d};                // date (C++20)
    println("{} valida? {}", data, data.ok());
    auto dopo = sys_days{data} + days{1};
    println("giorno dopo: {}", year_month_day{dopo});
    println("che giorno era? {}", weekday{sys_days{data}});
    return 0;
}
```

```output
5415 secondi
90 minuti interi
somma 499999500000 calcolata (tempo: qualche µs circa)
2024-02-29 valida? true
giorno dopo: 2024-03-01
che giorno era? Thu
```

- `steady_clock` per **misurare intervalli** (non va mai indietro); `system_clock` per l'ora reale.
- `duration_cast` converte tra unità; i separatori `1'000'000` rendono leggibili i numeri grandi.

:::quiz
? Quale orologio usi per misurare quanto dura un'operazione?
+ steady_clock
- system_clock
  ! L'ora di sistema può essere spostata (sincronizzazione, ora legale) durante la misura.
> steady_clock è monotono: perfetto per gli intervalli.
:::

:::sfida
Leggi righe `attività ore minuti` (durate di attività svolte). Usando `std::chrono::minutes` per sommare e `std::format`/`std::println` per l'output, stampa una tabella allineata:

```text
attività       |  durata
lezioni        |  02:30
esercizi       |  01:05
pausa          |  00:15
---------------+--------
TOTALE         |  03:50
```

Nome allineato a sinistra in 15 caratteri, durata come `HH:MM` a destra. Se il totale supera le 3 ore aggiungi una riga `>>> oltre 3 ore: ricordati le pause!`.

```cpp starter
#include <chrono>
#include <format>
#include <iostream>
#include <print>
#include <string>
using namespace std;
using namespace std::chrono;

string hhmm(minutes m) {
    return format("{:02}:{:02}", m.count() / 60, m.count() % 60);
}

int main() {
    string nome;
    int h, m;
    minutes totale{0};
    println("{:<15}|  durata", "attività");
    while (cin >> nome >> h >> m) {
        // calcola la durata, stampa la riga e accumula
    }
    // separatore e totale
    return 0;
}
```

```test
lezioni 2 30
esercizi 1 5
pausa 0 15
>>>
attività       |  durata
lezioni        |  02:30
esercizi       |  01:05
pausa          |  00:15
---------------+--------
TOTALE         |  03:50
>>> oltre 3 ore: ricordati le pause!
```

```test
lettura 0 45
>>>
attività       |  durata
lettura        |  00:45
---------------+--------
TOTALE         |  00:45
```

hint: `minutes d = hours{h} + minutes{m}; println("{:<15}|  {}", nome, hhmm(d)); totale += d;`
hint: Separatore: `println("{}+{}", string(15, '-'), string(8, '-'));` e il controllo `if (totale > 3h)`.

```cpp solution
#include <chrono>
#include <format>
#include <iostream>
#include <print>
#include <string>
using namespace std;
using namespace std::chrono;

string hhmm(minutes m) {
    return format("{:02}:{:02}", m.count() / 60, m.count() % 60);
}

int main() {
    string nome;
    int h, m;
    minutes totale{0};
    println("{:<15}|  durata", "attività");
    while (cin >> nome >> h >> m) {
        minutes d = hours{h} + minutes{m};
        println("{:<15}|  {}", nome, hhmm(d));
        totale += d;
    }
    println("{}+{}", string(15, '-'), string(8, '-'));
    println("{:<15}|  {}", "TOTALE", hhmm(totale));
    if (totale > 3h) println(">>> oltre 3 ore: ricordati le pause!");
    return 0;
}
```
:::

:::recap
- `std::format` e `std::println` formattano in modo sicuro con segnaposto `{}`.
- Le specifiche controllano decimali, larghezza, allineamento, basi e segno.
- `<chrono>` distingue durate e istanti; `duration_cast` converte le unità.
- steady_clock per misurare intervalli; le date di C++20 gestiscono calendari e giorni della settimana.
:::
