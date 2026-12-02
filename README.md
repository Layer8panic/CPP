# C++ Academy · da zero a esperto

Corso completo e interattivo di **C++ in italiano**, che funziona nel browser senza installare nulla. Parte da chi non ha mai scritto una riga di codice e arriva fino al livello esperto: template avanzati, concorrenza, prestazioni, C++23 e C++26.

**125 lezioni da circa 20 minuti** (circa 42 ore), la durata di una sessione di attenzione piena: ogni lezione si completa in una seduta, e un timer propone una pausa di 5 minuti ogni 20.

## Il percorso

| # | Corso | Lezioni | Livello | Esecuzione del codice |
|---|---|---|---|---|
| 1 | Fondamenti | 29 | principiante assoluto | interprete didattico nel browser, tutor passo-passo |
| 2 | Funzioni e dati | 14 | base | g++ reale (C++23) |
| 3 | Programmazione a oggetti | 13 | intermedio | g++ reale |
| 4 | Memoria, file ed errori | 13 | intermedio | g++ reale |
| 5 | Libreria standard e algoritmi | 16 | intermedio avanzato | g++ reale |
| 6 | C++ moderno e professionale | 13 | avanzato | g++ reale |
| 7 | C++ avanzato: template e concorrenza | 14 | avanzato | g++ reale |
| 8 | Livello esperto: prestazioni e internals | 13 | esperto | g++ reale |

Ogni lezione ha lo stesso ritmo: **capisci** (spiegazione breve con esempi eseguibili con un clic), **prova** (domande con spiegazione degli errori), **dimostra** (una sfida verificata da test automatici). Il Corso 1 ha in più un tutor che controlla ogni passo mentre scrivi e spiega gli errori in italiano.

Dal Corso 2 il codice viene compilato da un vero **GCC 16** tramite [Compiler Explorer](https://godbolt.org) (con [Wandbox](https://wandbox.org) come riserva): gli errori di g++ vengono tradotti e spiegati in italiano, mostrando anche il messaggio originale.

## Funzionalità

- **👣 Passo passo** (Corso 1): il programma avanza una riga alla volta, la riga in esecuzione è evidenziata e il riquadro **Memoria** mostra le variabili come scatole, con i valori che cambiano. Serve a capire cosa succede davvero dentro il programma;
- **ripasso lampo**: ogni lezione si apre con due domande delle lezioni precedenti (una recente e una più vecchia), perché richiamare a distanza di tempo fissa quello che si è imparato;
- **📘 dizionario** dei termini del corso, con ricerca;
- errori gestiti: virgolette «curve» della tastiera del telefono corrette da sole, input sbagliati spiegati, cicli infiniti fermati, compilatore online irraggiungibile o sovraccarico segnalato con un messaggio chiaro, dati salvati rovinati ripristinati;
- progressi, XP, livelli, badge per modulo e per corso, attestato stampabile per ogni corso;
- mappa di tutti i corsi; la prima lezione di ogni corso è sempre aperta;
- timer di attenzione da 20 minuti con pausa consigliata (disattivabile);
- tema chiaro/scuro, alto contrasto, testo ingrandibile, modalità leggibile per la dislessia, riduzione delle animazioni, piena navigazione da tastiera e screen reader;
- layout a schede per smartphone, barra dei simboli C++ sopra la tastiera;
- installabile come app (PWA) e utilizzabile offline per il Corso 1;
- link diretti alle lezioni (`?c=c5&l=3`).

## Struttura del progetto

```text
index.html                 shell dell'app
css/app.css                stili (temi, accessibilità, layout responsive)
js/interpreter.js          interprete C++ didattico (Corso 1)
js/remote.js               compilatore reale + spiegazioni degli errori in italiano
js/app.js                  app: tutor, editor, console, passo passo, ripasso, dizionario, progressi, timer
js/content/c1.js           lezioni del Corso 1 (passi guidati scritti a mano)
js/content/c2..c8.js       generati da content/ (non modificare a mano)
js/catalog.js              indice dei corsi (generato)
content/NN-corso/*.md      lezioni dei corsi 2-8 in Markdown
tools/build.mjs            Markdown -> JS, nessuna dipendenza
tools/test-c1.mjs          Corso 1: ogni passo guidato risolto con la sua soluzione + fuzz dell'interprete
tools/test-content.mjs     compila ed esegue ogni esempio e ogni soluzione
docs/FORMATO-LEZIONI.md    come scrivere una lezione
sw.js, manifest.webmanifest  PWA e funzionamento offline
.github/workflows/ci.yml   CI: build + verifica di tutto il codice con GCC 15
```

Linguaggi usati: HTML, CSS, JavaScript (app), Markdown (contenuti), Node.js (build e test), C++ (oltre 300 programmi verificati), YAML (CI).

## Sviluppo

Serve Node.js ≥ 18; per i test anche g++ ≥ 15.

```text
npm run build    # rigenera i file dei corsi dopo aver modificato content/
npm test         # verifica: 188 passi del Corso 1, 6000 programmi «sbagliati a caso» per l'interprete,
                 # e ~240 compilazioni/esecuzioni con g++ dei corsi 2-8
npm run serve    # http://localhost:8765
```

L'app è statica: si pubblica così com'è (per esempio con GitHub Pages) dopo `npm run build`.

## Privacy

I progressi restano nel browser (`localStorage`). Dal Corso 2, quando premi Esegui o Verifica, il codice dell'editor viene inviato a Compiler Explorer per la compilazione.
