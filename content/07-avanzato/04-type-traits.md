---
title: Type traits e metaprogrammazione
goal: Interrogare e trasformare i tipi a compilazione con <type_traits> e scrivere i propri trait.
minutes: 20
---

## Calcolare con i tipi
La **metaprogrammazione** è codice che lavora sui **tipi** durante la compilazione. `<type_traits>` offre due famiglie di strumenti:

| Famiglia | Esempi | Risultato |
|---|---|---|
| **interrogazioni** | `is_integral_v<T>`, `is_pointer_v<T>`, `is_same_v<A,B>`, `is_base_of_v<B,D>`, `is_trivially_copyable_v<T>` | un `bool` costante |
| **trasformazioni** | `remove_reference_t<T>`, `remove_cvref_t<T>`, `add_const_t<T>`, `decay_t<T>`, `conditional_t<c, A, B>`, `common_type_t<A,B>` | un nuovo tipo |

```cpp run
#include <iostream>
#include <string>
#include <type_traits>
using namespace std;

struct Animale {};
struct Gatto : Animale {};

int main() {
    cout << boolalpha;
    cout << is_integral_v<long> << " " << is_integral_v<double> << endl;
    cout << is_same_v<remove_cvref_t<const string&>, string> << endl;
    cout << is_base_of_v<Animale, Gatto> << endl;
    using Grande = conditional_t<(sizeof(int) >= 8), int, long long>;
    cout << sizeof(Grande) << endl;
    using C = common_type_t<int, double>;
    cout << is_same_v<C, double> << endl;
    cout << is_trivially_copyable_v<int> << " " << is_trivially_copyable_v<string> << endl;
    return 0;
}
```

```output
true false
true
true
8
true
true false
```

:::quiz
? Che cosa restituisce `remove_reference_t<int&>`?
+ int
- int&
- void
> Le trasformazioni producono un nuovo tipo; il suffisso _t accede al risultato.
:::

## Scrivere i propri trait
Un trait si scrive di solito come template di struct con una specializzazione, seguendo la convenzione: `::value` per i valori (con una variabile `_v`) e `::type` per i tipi (con un alias `_t`).

```cpp run
#include <iostream>
#include <list>
#include <type_traits>
#include <vector>
using namespace std;

// è un vector?
template <typename T> struct is_vector : false_type {};
template <typename T, typename A> struct is_vector<vector<T, A>> : true_type {};
template <typename T> constexpr bool is_vector_v = is_vector<T>::value;

// quanti livelli di puntatore? (calcolo ricorsivo a compilazione)
template <typename T> struct livelli : integral_constant<int, 0> {};
template <typename T> struct livelli<T*> : integral_constant<int, 1 + livelli<T>::value> {};

int main() {
    cout << boolalpha << is_vector_v<vector<int>> << " " << is_vector_v<list<int>> << endl;
    cout << livelli<int***>::value << " " << livelli<char>::value << endl;
    static_assert(livelli<int**>::value == 2);
    return 0;
}
```

```output
true false
3 0
```

> `true_type` e `false_type` sono `integral_constant<bool, true/false>`: ereditando da loro, il trait ottiene `::value` gratis.

## Perché serve
I trait permettono di scrivere codice generico **ottimale**: per esempio copiare con `memcpy` quando il tipo è `is_trivially_copyable` e con un ciclo altrimenti, scegliendo il ramo con `if constexpr`. È esattamente ciò che fa la libreria standard dietro le quinte di `std::copy`.

:::quiz
? A che cosa serve ereditare da `true_type`?
- A rendere la classe copiabile
+ A ottenere un membro statico `value` uguale a true
- A creare un tipo booleano a runtime
> È la base di tutti i trait della libreria standard.
:::

:::sfida
Scrivi i trait:

- `is_stringa<T>` vero per `std::string`, `const char*` e `char*` (dopo aver rimosso const/volatile/riferimenti con `remove_cvref_t`), con la variabile `is_stringa_v<T>`;
- `elemento_t<C>`: per un contenitore `C` è `typename C::value_type`, per un array C `T[N]` è `T` (usa una specializzazione parziale su `T[N]`).

Poi la funzione `template <typename T> string categoria(const T&)` che restituisce `stringa`, `intero`, `reale` o `altro` usando `if constexpr` e i trait.

```cpp starter
#include <iostream>
#include <string>
#include <type_traits>
#include <vector>
using namespace std;

// scrivi is_stringa, is_stringa_v, elemento_t, categoria

int main() {
    const char* c = "x";
    cout << categoria(string("a")) << " " << categoria(c) << " " << categoria(5) << " "
         << categoria(2.0f) << " " << categoria(vector<int>{}) << endl;
    static_assert(is_same_v<elemento_t<vector<double>>, double>);
    static_assert(is_same_v<elemento_t<int[4]>, int>);
    static_assert(is_stringa_v<const string&> && !is_stringa_v<char>);
    cout << "trait ok" << endl;
    return 0;
}
```

```test
stringa stringa intero reale altro
trait ok
```

hint: `template <typename T> struct is_stringa_impl : false_type {}; template <> struct is_stringa_impl<string> : true_type {}; ...` e poi `template <typename T> constexpr bool is_stringa_v = is_stringa_impl<remove_cvref_t<T>>::value;`
hint: `template <typename C> struct elemento { using type = typename C::value_type; }; template <typename T, size_t N> struct elemento<T[N]> { using type = T; }; template <typename C> using elemento_t = typename elemento<C>::type;`

```cpp solution
#include <iostream>
#include <string>
#include <type_traits>
#include <vector>
using namespace std;

template <typename T> struct is_stringa_impl : false_type {};
template <> struct is_stringa_impl<string> : true_type {};
template <> struct is_stringa_impl<const char*> : true_type {};
template <> struct is_stringa_impl<char*> : true_type {};
template <typename T> struct is_stringa : is_stringa_impl<remove_cvref_t<T>> {};
template <typename T> constexpr bool is_stringa_v = is_stringa<T>::value;

template <typename C> struct elemento { using type = typename C::value_type; };
template <typename T, size_t N> struct elemento<T[N]> { using type = T; };
template <typename C> using elemento_t = typename elemento<C>::type;

template <typename T>
string categoria(const T&) {
    if constexpr (is_stringa_v<T>) return "stringa";
    else if constexpr (is_integral_v<T>) return "intero";
    else if constexpr (is_floating_point_v<T>) return "reale";
    else return "altro";
}

int main() {
    const char* c = "x";
    cout << categoria(string("a")) << " " << categoria(c) << " " << categoria(5) << " "
         << categoria(2.0f) << " " << categoria(vector<int>{}) << endl;
    static_assert(is_same_v<elemento_t<vector<double>>, double>);
    static_assert(is_same_v<elemento_t<int[4]>, int>);
    static_assert(is_stringa_v<const string&> && !is_stringa_v<char>);
    cout << "trait ok" << endl;
    return 0;
}
```
:::

:::recap
- `<type_traits>` interroga (`is_..._v`) e trasforma (`..._t`) i tipi a compilazione.
- I trait si scrivono come template di struct con specializzazioni; `true_type`/`false_type` forniscono `value`.
- `integral_constant` permette calcoli ricorsivi sui tipi.
- Uniti a `if constexpr`, i trait scelgono l'implementazione ottimale per ogni tipo.
:::
