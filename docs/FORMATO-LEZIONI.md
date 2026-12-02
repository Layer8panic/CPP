# Come si scrive una lezione

Le lezioni dal Corso 2 in poi sono file **Markdown** in `content/NN-nome-corso/`. Lo script `tools/build.mjs` le trasforma nei file `js/content/cN.js` caricati dall'app; `tools/test-content.mjs` compila con g++ ogni esempio e ogni soluzione e confronta gli output.

Ogni lezione è pensata per **una sessione di attenzione di circa 20 minuti**: 2–3 sezioni di spiegazione, 2–3 domande, una sfida finale.

## Struttura del corso

`content/NN-nome/course.json`:

```json
{
  "id": "c9", "title": "Titolo", "icon": "🧪", "level": "Avanzato",
  "desc": "Descrizione mostrata nella home.",
  "std": "c++23",
  "skills": ["competenze elencate sull'attestato"],
  "modules": [
    { "t": "Nome modulo", "icon": "🧩", "badge": "Nome badge", "files": ["01-lezione.md", "02-altra.md"] }
  ]
}
```

L'ordine dei file nel JSON è l'ordine delle lezioni. L'id di ogni lezione è generato (`c9-01`, `c9-02`…) a meno che non sia indicato nel front matter: **non cambiarlo** dopo la pubblicazione, perché i progressi degli studenti sono salvati per id.

## Struttura di una lezione

````markdown
---
title: Titolo della lezione
goal: Obiettivo in una frase.
minutes: 20
---

## Prima sezione
Testo in Markdown: **grassetto**, *corsivo*, `codice`, [link](https://...), elenchi, tabelle.

> Una nota (riquadro azzurro).
>! Un avvertimento (riquadro giallo).

```cpp run
// esempio eseguibile: compare il pulsante «▶ Prova nell'editor»
```

```output
output atteso dell'esempio precedente (mostrato e verificato dai test)
```

```cpp run stdin="riga 1\nriga 2"
// esempio che legge input
```

```cpp run noverify
// esempio non deterministico: viene solo compilato
```

```cpp
// codice solo da leggere (non compilato)
```

```cpp editor
// codice caricato nell'editor quando lo studente arriva a questa sezione
```

:::quiz
? Testo della domanda (si può includere un blocco ```cpp)
- risposta sbagliata
  ! spiegazione mostrata se lo studente sceglie questa risposta
+ risposta giusta (una sola)
- altra risposta sbagliata
> spiegazione mostrata dopo la risposta giusta
:::

:::run
Consegna di un passo «esegui e osserva».
expect: testo che deve comparire nell'output
:::

:::sfida
Consegna della sfida finale.

```cpp starter
// codice di partenza (può anche non compilare)
```

```test
input riga 1
input riga 2
>>>
output atteso
```

```test
>>>
output atteso con input vuoto
```

hint: primo suggerimento
hint: secondo suggerimento

```cpp solution
// soluzione completa: viene compilata ed eseguita su tutti i test
```
:::

:::recap
- punto 1 del riepilogo
- punto 2
:::
````

## Verifica

```text
npm run build     # rigenera js/catalog.js e js/content/*.js
npm test          # compila ed esegue tutto (serve g++ >= 15)
```

Il confronto degli output ignora gli spazi a fine riga e le righe vuote finali. Gli esempi che scrivono file vengono eseguiti nella cartella temporanea `.cache/run`.

## Note sui passi «esegui»

Il pulsante «Fallo per me» di un passo `:::run` carica nell'editor l'esempio `cpp run` della **stessa sezione** il cui output contiene il testo di `expect` (o l'ultimo esempio della sezione) e lo esegue. Metti quindi sempre l'esempio giusto prima del blocco `:::run`.

Il ripasso lampo all'inizio di ogni lezione riusa le domande `:::quiz` delle lezioni precedenti: scrivi domande che si capiscono anche da sole (evita «E se…», «il programma qui sopra», ecc., che vengono escluse dal ripasso).

