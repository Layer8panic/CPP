---
title: Progetto finale: un parser JSON
goal: Costruire un parser JSON completo con variant ricorsivi, discesa ricorsiva ed errori con expected.
minutes: 20
---

## Il progetto
Per chiudere il percorso costruiamo un componente reale, presente in quasi ogni software moderno: un **parser JSON**. Combina quasi tutto ciò che hai imparato:

| Parte | Strumenti |
|---|---|
| rappresentare un valore JSON (null, bool, numero, stringa, array, oggetto) | `std::variant` **ricorsivo**: un valore può contenere vector e map di valori |
| analizzare il testo | **parser a discesa ricorsiva**: una funzione per ogni regola della grammatica |
| segnalare gli errori con la posizione | `std::expected<Valore, Errore>` |
| interrogare il risultato | `std::visit`, overload di lambda, `string_view` |
| ristampare in forma compatta | ricorsione + `std::format` |

La grammatica (semplificata) è piccola:

```text
valore  := oggetto | array | stringa | numero | true | false | null
oggetto := '{' [ stringa ':' valore (',' stringa ':' valore)* ] '}'
array   := '[' [ valore (',' valore)* ] ']'
```

## Il tipo ricorsivo
Un `variant` non può contenere direttamente se stesso, ma può contenere un **vector** o una **map** del proprio tipo: i contenitori standard permettono tipi incompleti come elemento (vector, list, forward_list da C++17; per map si usa una struct "wrapper").

```cpp
struct Valore;
using Array = std::vector<Valore>;
using Oggetto = std::map<std::string, Valore>;
struct Valore {
    std::variant<std::nullptr_t, bool, double, std::string, Array, Oggetto> v;
};
```

Il trucco degli **overload di lambda** rende `visit` leggibile:

```cpp
template <typename... F> struct overload : F... { using F::operator()...; };
std::visit(overload{
    [](std::nullptr_t) { /* null */ },
    [](bool b) { /* ... */ },
    [](const Array& a) { /* ... */ },
    [](const auto&) { /* tutti gli altri */ }
}, valore.v);
```

:::quiz
? In un parser a discesa ricorsiva, come si analizza un array che contiene altri array?
+ La funzione che analizza un valore, incontrando '[', chiama quella degli array, che a sua volta chiama quella dei valori per ogni elemento
- Con un ciclo che conta le parentesi
- Con una regex
> La ricorsione del codice rispecchia la ricorsione della grammatica.
:::

:::quiz
? Perché restituire `expected<Valore, Errore>` invece di lanciare eccezioni per un JSON malformato?
+ Perché un input malformato è un errore atteso, da gestire subito con un messaggio chiaro e la posizione
- Perché le eccezioni non funzionano con i variant
- Perché expected è sempre più veloce in ogni caso
> L'utente fornisce input sbagliati di continuo: è un caso normale, non eccezionale.
:::

:::sfida
Implementa il parser. Input: un documento JSON (anche su più righe) seguito da una riga `---` e poi una o più **query** di percorso, una per riga, come `utente.nome`, `voti.1` (indice di array) o `.` (radice).

Output:

- se il JSON non è valido: `errore alla posizione P: MESSAGGIO` (P = indice del carattere, da 0, nel testo letto prima di `---` con le righe unite da `\n`) e nient'altro. Messaggi: `atteso valore`, `atteso ':'`, `atteso ',' o '}'`, `atteso ',' o ']'`, `stringa non chiusa`, `testo in eccesso`;
- altrimenti, per ogni query, il valore trovato ristampato in **forma compatta** (oggetti con chiavi in ordine alfabetico, numeri con `{}` di format, stringhe tra virgolette, `true`/`false`/`null`), oppure `non trovato`.

Supporta: spazi ovunque, stringhe senza escape, numeri con segno, decimali ed esponente (usa `std::from_chars` o `stod`).

```cpp starter
#include <charconv>
#include <expected>
#include <format>
#include <iostream>
#include <map>
#include <string>
#include <string_view>
#include <variant>
#include <vector>
using namespace std;

struct Valore;
using Array = vector<Valore>;
using Oggetto = map<string, Valore>;
struct Valore { variant<nullptr_t, bool, double, string, Array, Oggetto> v; };

struct Errore { size_t pos; string msg; };

class Parser {
public:
    explicit Parser(string_view s) : s(s) {}
    expected<Valore, Errore> documento() { return unexpected(Errore{0, "da fare"}); }
private:
    string_view s;
    size_t i = 0;
};

string compatto(const Valore& v) { return ""; }
const Valore* cerca(const Valore& radice, const string& percorso) { return nullptr; }

int main() {
    string testo, riga;
    while (getline(cin, riga) && riga != "---") testo += (testo.empty() ? "" : "\n") + riga;
    Parser p(testo);
    auto doc = p.documento();
    if (!doc) { cout << "errore alla posizione " << doc.error().pos << ": " << doc.error().msg << endl; return 0; }
    while (getline(cin, riga)) {
        const Valore* v = cerca(*doc, riga);
        cout << (v ? compatto(*v) : "non trovato") << endl;
    }
    return 0;
}
```

```test
{
  "utente": { "nome": "Ada", "eta": 36, "admin": true },
  "voti": [8, 9.5, 10],
  "note": null,
  "tag": []
}
---
utente.nome
voti.1
utente
voti
note
tag
utente.cognome
voti.7
.
>>>
"Ada"
9.5
{"admin":true,"eta":36,"nome":"Ada"}
[8,9.5,10]
null
[]
non trovato
non trovato
{"note":null,"tag":[],"utente":{"admin":true,"eta":36,"nome":"Ada"},"voti":[8,9.5,10]}
```

```test
{"a": [1, 2,, 3]}
---
a
>>>
errore alla posizione 12: atteso valore
```

```test
{"a" 1}
---
a
>>>
errore alla posizione 5: atteso ':'
```

```test
[1, -2.5e2, "x"] 7
---
.
>>>
errore alla posizione 17: testo in eccesso
```

hint: Struttura del parser: `void spazi()`, `expected<Valore, Errore> valore()` che guarda il carattere corrente e chiama `oggetto()`, `array()`, `stringa()`, `numero()` o riconosce `true`/`false`/`null` con `s.substr(i, 4) == "true"`. `documento()` = spazi, valore, spazi, e poi se `i < s.size()` → "testo in eccesso".
hint: Per i numeri: `size_t j = i; while (j < s.size() && (isdigit(s[j]) || strchr("+-.eE", s[j]))) j++;` poi `double d; auto [p, ec] = from_chars(s.data() + i, s.data() + j, d);` — per la query separa il percorso con i punti: se il valore corrente è un Oggetto cerca la chiave, se è un Array converti il pezzo in indice.

```cpp solution
#include <cctype>
#include <charconv>
#include <cstring>
#include <expected>
#include <format>
#include <iostream>
#include <map>
#include <sstream>
#include <string>
#include <string_view>
#include <variant>
#include <vector>
using namespace std;

struct Valore;
using Array = vector<Valore>;
using Oggetto = map<string, Valore>;
struct Valore { variant<nullptr_t, bool, double, string, Array, Oggetto> v; };

struct Errore { size_t pos; string msg; };
template <typename... F> struct overload : F... { using F::operator()...; };

class Parser {
public:
    explicit Parser(string_view s) : s(s) {}
    expected<Valore, Errore> documento() {
        spazi();
        auto v = valore();
        if (!v) return v;
        spazi();
        if (i < s.size()) return errore("testo in eccesso");
        return v;
    }
private:
    string_view s;
    size_t i = 0;

    unexpected<Errore> errore(string msg) const { return unexpected(Errore{i, std::move(msg)}); }
    void spazi() { while (i < s.size() && isspace((unsigned char)s[i])) i++; }
    bool prendi(char c) { spazi(); if (i < s.size() && s[i] == c) { i++; return true; } return false; }

    expected<Valore, Errore> valore() {
        spazi();
        if (i >= s.size()) return errore("atteso valore");
        char c = s[i];
        if (c == '{') return oggetto();
        if (c == '[') return array();
        if (c == '"') { auto t = stringa(); if (!t) return unexpected(t.error()); return Valore{*t}; }
        if (s.substr(i, 4) == "true") { i += 4; return Valore{true}; }
        if (s.substr(i, 5) == "false") { i += 5; return Valore{false}; }
        if (s.substr(i, 4) == "null") { i += 4; return Valore{nullptr}; }
        if (c == '-' || isdigit((unsigned char)c)) return numero();
        return errore("atteso valore");
    }
    expected<string, Errore> stringa() {
        size_t inizio = i++;
        size_t fine = s.find('"', i);
        if (fine == string_view::npos) { i = inizio; return errore("stringa non chiusa"); }
        string r(s.substr(i, fine - i));
        i = fine + 1;
        return r;
    }
    expected<Valore, Errore> numero() {
        size_t j = i;
        while (j < s.size() && (isdigit((unsigned char)s[j]) || strchr("+-.eE", s[j]))) j++;
        double d = 0;
        auto [p, ec] = from_chars(s.data() + i, s.data() + j, d);
        if (ec != errc() || p != s.data() + j) return errore("atteso valore");
        i = j;
        return Valore{d};
    }
    expected<Valore, Errore> array() {
        i++;
        Array a;
        if (prendi(']')) return Valore{std::move(a)};
        while (true) {
            auto v = valore();
            if (!v) return v;
            a.push_back(std::move(*v));
            if (prendi(',')) continue;
            if (prendi(']')) return Valore{std::move(a)};
            return errore("atteso ',' o ']'");
        }
    }
    expected<Valore, Errore> oggetto() {
        i++;
        Oggetto o;
        if (prendi('}')) return Valore{std::move(o)};
        while (true) {
            spazi();
            if (i >= s.size() || s[i] != '"') return errore("atteso valore");
            auto k = stringa();
            if (!k) return unexpected(k.error());
            if (!prendi(':')) return errore("atteso ':'");
            auto v = valore();
            if (!v) return v;
            o[*k] = std::move(*v);
            if (prendi(',')) continue;
            if (prendi('}')) return Valore{std::move(o)};
            return errore("atteso ',' o '}'");
        }
    }
};

string compatto(const Valore& v) {
    return visit(overload{
        [](nullptr_t) -> string { return "null"; },
        [](bool b) -> string { return b ? "true" : "false"; },
        [](double d) -> string { return format("{}", d); },
        [](const string& s) -> string { return "\"" + s + "\""; },
        [](const Array& a) -> string {
            string r = "[";
            for (size_t k = 0; k < a.size(); k++) r += (k ? "," : "") + compatto(a[k]);
            return r + "]";
        },
        [](const Oggetto& o) -> string {
            string r = "{";
            bool primo = true;
            for (const auto& [k, x] : o) { r += (primo ? "\"" : ",\"") + k + "\":" + compatto(x); primo = false; }
            return r + "}";
        },
    }, v.v);
}

const Valore* cerca(const Valore& radice, const string& percorso) {
    const Valore* cur = &radice;
    if (percorso == ".") return cur;
    istringstream in(percorso);
    string pezzo;
    while (getline(in, pezzo, '.')) {
        if (auto o = get_if<Oggetto>(&cur->v)) {
            auto it = o->find(pezzo);
            if (it == o->end()) return nullptr;
            cur = &it->second;
        } else if (auto a = get_if<Array>(&cur->v)) {
            size_t idx = 0;
            auto [p, ec] = from_chars(pezzo.data(), pezzo.data() + pezzo.size(), idx);
            if (ec != errc() || idx >= a->size()) return nullptr;
            cur = &(*a)[idx];
        } else return nullptr;
    }
    return cur;
}

int main() {
    string testo, riga;
    while (getline(cin, riga) && riga != "---") testo += (testo.empty() ? "" : "\n") + riga;
    Parser p(testo);
    auto doc = p.documento();
    if (!doc) { cout << "errore alla posizione " << doc.error().pos << ": " << doc.error().msg << endl; return 0; }
    while (getline(cin, riga)) {
        const Valore* v = cerca(*doc, riga);
        cout << (v ? compatto(*v) : "non trovato") << endl;
    }
    return 0;
}
```
:::

:::recap
- Un variant ricorsivo (tramite vector e map) rappresenta strutture ad albero come il JSON.
- Il parser a discesa ricorsiva ha una funzione per ogni regola della grammatica.
- expected trasporta gli errori con la posizione; visit con overload di lambda elabora l'albero.
- Hai completato l'intero percorso, da «Ciao, mondo!» al livello esperto. Complimenti: ora continua a costruire!
:::
