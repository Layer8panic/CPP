/* ===== C++ Academy – compilatore reale =====
   Dal Corso 2 in poi il codice viene compilato da un vero g++ (Compiler Explorer, godbolt.org),
   con Wandbox come riserva. Gli errori di g++ (in inglese) vengono spiegati in italiano. */
const CPPRemote = (() => {
  'use strict';
  // Compiler Explorer cambia gli identificativi dei compilatori nel tempo: si prova dal più recente
  // e si ricorda quello che ha funzionato (se nessuno risponde si passa a Wandbox).
  const GB_IDS = ['g162', 'g161', 'g153', 'g152', 'g151', 'g143', 'g142'];
  const GB_URL = id => `https://godbolt.org/api/compiler/${id}/compile`;
  let gbId = null;
  try { gbId = localStorage.getItem('cppacademy.gb') || null; } catch (e) { }
  const TIMEOUT = 45000;
  const withTimeout = (signal, ms) => {
    const ac = new AbortController(); const t = setTimeout(() => ac.abort(new DOMException('timeout', 'TimeoutError')), ms);
    if (signal) { if (signal.aborted) ac.abort(signal.reason); else signal.addEventListener('abort', () => ac.abort(signal.reason), { once: true }); }
    return { signal: ac.signal, done: () => clearTimeout(t) };
  };
  const WANDBOX = 'https://wandbox.org/api/compile.json';
  const ANSI = /\u001b\[[0-9;]*[A-Za-z]/g;
  const cache = new Map();

  /* Spiegazioni in italiano degli errori più frequenti di g++ */
  const EXPLAIN = [
    [/expected ['‘]?;['’]? before/, 'Manca un punto e virgola ;', 'Di solito manca alla fine della riga indicata o di quella precedente.'],
    [/expected ['‘]?\}['’]? at end of input/, 'Manca una graffa di chiusura }', 'Conta le graffe aperte { e chiuse }: devono essere in pari numero.'],
    [/expected ['‘]?\)['’]?/, 'Manca una parentesi tonda di chiusura )', 'Controlla che ogni ( abbia la sua ).'],
    [/['‘](\w+)['’] was not declared in this scope/, n => `«${n[1]}» non è stato dichiarato`, 'Forse è scritto male, è dichiarato più in basso, manca un #include oppure manca std::.'],
    [/['‘](\w+)['’] is not a member of ['‘]std['’]/, n => `«std::${n[1]}» non esiste o manca il suo #include`, 'Controlla l\'ortografia e aggiungi l\'header giusto (es. <vector>, <string>, <algorithm>).'],
    [/does not name a type/, 'Questo nome non è un tipo conosciuto', 'Forse manca un #include, std:: oppure la classe è definita più in basso.'],
    [/no match for ['‘]operator(.+?)['’]/, n => `Operatore ${n[1].trim()} non definito per questi tipi`, 'I tipi a sinistra e a destra non supportano questa operazione: definisci l\'operatore o converti i valori.'],
    [/no matching function for call to ['‘](.+?)['’]/, n => `Nessuna funzione «${n[1].replace(/\(.*$/, '')}» accetta questi argomenti`, 'Controlla numero e tipo degli argomenti rispetto alla dichiarazione.'],
    [/too few arguments to function/, 'Hai passato troppo pochi argomenti alla funzione', 'Confronta la chiamata con la lista dei parametri.'],
    [/too many arguments to function/, 'Hai passato troppi argomenti alla funzione', 'Confronta la chiamata con la lista dei parametri.'],
    [/redeclaration of|conflicting declaration|redefinition of/, 'Questo nome è già stato dichiarato', 'Ogni variabile/funzione si dichiara una sola volta nello stesso blocco.'],
    [/invalid conversion from/, 'Conversione di tipo non valida', 'Stai usando un valore di un tipo dove ne serve un altro: controlla i tipi.'],
    [/cannot convert/, 'Impossibile convertire il valore nel tipo richiesto', 'Controlla che il tipo del valore corrisponda a quello atteso.'],
    [/assignment of read-only|read-only variable|discards qualifiers|passing ['‘]const/, 'Stai modificando qualcosa che è const', 'Un oggetto const non si può modificare; un metodo chiamato su un oggetto const deve essere const.'],
    [/is private within this context/, 'Stai usando un membro private dall\'esterno della classe', 'Usa un metodo public oppure rendi il membro accessibile.'],
    [/cannot declare variable .* to be of abstract type|invalid new-expression of abstract class/, 'Non puoi creare oggetti di una classe astratta', 'Implementa tutti i metodi virtuali puri (= 0) in una classe derivata.'],
    [/use of deleted function/, 'Stai usando una funzione eliminata (= delete)', 'Spesso succede copiando un oggetto non copiabile (es. unique_ptr): usa std::move o un riferimento.'],
    [/marked ['‘]?override['’]?, but does not override/, 'override su un metodo che non sovrascrive nulla', 'La firma deve essere identica a quella virtuale della classe base (const compreso).'],
    [/return-statement with no value|no return statement/, 'Manca il valore di return', 'Una funzione non void deve restituire un valore in ogni percorso.'],
    [/missing terminating ["'] character/, 'Virgolette non chiuse', 'Ogni " o \' aperto va chiuso sulla stessa riga.'],
    [/stray ['‘]\\?\d*['’] in program|stray/, 'Carattere non valido nel codice', 'Hai incollato virgolette “curve” o caratteri speciali? Usa solo " e \'.'],
    [/lvalue required|cannot bind non-const lvalue reference/, 'Serve una variabile (lvalue), non un valore temporaneo', 'Un riferimento non const si può legare solo a una variabile con un nome.'],
    [/template argument deduction\/substitution failed|could not deduce template argument/, 'Il compilatore non riesce a dedurre i tipi del template', 'Indica i tipi esplicitamente (f<int>(...)) o rendi coerenti gli argomenti.'],
    [/constraints not satisfied|required for the satisfaction/, 'Il tipo non soddisfa il concept richiesto', 'Il messaggio sotto indica quale requisito (requires) non è rispettato.'],
    [/undefined reference to/, 'Errore del linker: funzione dichiarata ma mai definita', 'Hai scritto il prototipo ma non il corpo, oppure il nome non coincide.'],
    [/['‘]else['’] without a previous ['‘]if['’]/, 'else senza un if prima', 'Controlla di non aver messo un ; dopo la condizione dell\'if o una } di troppo.'],
    [/break statement not within loop or switch/, 'break fuori da un ciclo o da uno switch', 'break si può usare solo dentro for, while, do o switch.'],
    [/continue statement not within a loop/, 'continue fuori da un ciclo', 'continue si può usare solo dentro un ciclo.'],
    [/case label .* not within a switch|case label not within/, 'case fuori da uno switch', 'case e default vanno dentro le graffe di uno switch.'],
    [/jump to case label|crosses initialization/, 'Una variabile dichiarata dentro un case è visibile anche nei case successivi', 'Racchiudi il codice del case tra graffe { } quando dichiari variabili.'],
    [/lvalue required as left operand of assignment/, 'A sinistra di = serve una variabile', 'Forse volevi confrontare con == invece di assegnare?'],
    [/invalid operands of types/, 'Questi due valori non si possono combinare con questo operatore', 'Per esempio non si possono sommare due testi tra virgolette: usa std::string o <<.'],
    [/expected initializer before/, 'Dichiarazione scritta male', 'Spesso manca un ; nella riga precedente o il tipo è sbagliato.'],
    [/has no member named ['‘](\w+)['’]/, n => `Il membro «${n[1]}» non esiste`, 'Controlla il nome del metodo o del campo e il tipo dell\'oggetto.'],
    [/request for member ['‘](\w+)['’] in .* which is of non-class type/, n => `«.${n[1]}» si usa solo sugli oggetti`, 'Forse è un puntatore (usa ->) oppure un tipo semplice come int.'],
    [/no return statement in function returning non-void/, 'Manca il return', 'Una funzione che dichiara un tipo di ritorno deve restituire un valore.'],
    [/expected ['‘]?\(['’]? before/, 'Manca una parentesi tonda (', 'Dopo if, while, for e switch servono le parentesi tonde.'],
    [/expected declaration before ['‘]?\}['’]?/, 'Graffa } di troppo', 'Hai chiuso una graffa che non era aperta: contale con attenzione.'],
    [/a function-definition is not allowed here/, 'Una funzione è scritta dentro un\'altra', 'Probabilmente manca la } che chiude la funzione precedente (spesso main).'],
    [/array subscript .* is (above|below) array bounds|array index .* is past the end/, 'Indice fuori dall\'array', 'Gli indici vanno da 0 a dimensione - 1.'],
    [/division by zero/, 'Divisione per zero', 'Il divisore vale 0: controllalo con un if prima di dividere.'],
    [/(?:fatal error: )?([\w./]+): No such file or directory/, n => `La libreria <${n[1]}> non esiste o non è disponibile`, 'Controlla il nome dopo #include (per esempio <iostream>, <vector>, <string>).'],
    [/expected primary-expression/, 'Espressione incompleta o simbolo fuori posto', 'Controlla operatori doppi, parentesi e virgole vicino al punto indicato.'],
    [/expected unqualified-id/, 'Simbolo inatteso: il compilatore aspettava un nome', 'Spesso è una graffa } di troppo o codice fuori da una funzione.'],
    [/narrowing conversion/, 'Conversione che perde dati dentro { }', 'Con l\'inizializzazione a graffe il C++ vieta di perdere precisione: usa static_cast o il tipo giusto.'],
    [/unused variable/, 'Variabile dichiarata ma mai usata', 'Non è un errore, ma forse hai dimenticato di usarla.'],
    [/comparison of integer expressions of different signedness/, 'Confronti un intero con segno con uno senza segno', 'Es. int con v.size(): usa size_t, std::ssize() o un ciclo range-for.'],
    [/control reaches end of non-void function/, 'La funzione può finire senza return', 'Aggiungi un return in tutti i percorsi.'],
    [/may be used uninitialized|is used uninitialized/, 'Variabile usata prima di avere un valore', 'Inizializza sempre le variabili quando le dichiari.'],
    [/suggest parentheses around assignment/, 'Hai scritto = dentro una condizione', 'Per confrontare si usa ==, non =.'],
  ];
  function explain(msg) {
    for (const [re, t, tip] of EXPLAIN) { const m = msg.match(re); if (m) return { it: typeof t === 'function' ? t(m) : t, tip }; }
    return null;
  }

  function diag(text) {
    const m = text.match(/^(?:<source>|example\.cpp|prog\.cc|source\.cpp)?:(\d+):(\d+):\s*(fatal error|error|warning|note):\s*(.*)$/);
    if (!m) return null;
    const d = { line: +m[1], col: +m[2], sev: m[3].startsWith('warn') ? 'warning' : m[3] === 'note' ? 'note' : 'error', raw: m[4] };
    const e = explain(d.raw);
    d.msg = e ? e.it : d.raw; d.tip = e ? e.tip : ''; d.en = d.raw;
    return d;
  }

  function fromLines(lines) {
    const diags = []; const raw = [];
    lines.forEach(l => { const t = l.replace(ANSI, ''); raw.push(t); const d = diag(t); if (d && d.sev !== 'note') diags.push(d); });
    return { diags, raw: raw.join('\n') };
  }

  async function godboltWith(id, body, signal) {
    const r = await fetch(GB_URL(id), { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body, signal });
    if (r.status === 404 || r.status === 400) { const e = new Error('compilatore ' + id + ' non disponibile'); e.badId = true; throw e; }
    if (r.status === 429) { const e = new Error('troppe richieste'); e.busy = true; throw e; }
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }
  async function godbolt(code, stdin, std, signal) {
    const body = JSON.stringify({ source: code, lang: 'c++', allowStoreCodeDebug: false,
      options: { userArguments: `-std=${std} -O1 -Wall -Wextra -fdiagnostics-color=never -pthread`, executeParameters: { args: [], stdin }, compilerOptions: { executorRequest: true, skipAsm: true }, filters: { execute: true }, tools: [], libraries: [] } });
    const ids = gbId ? [gbId, ...GB_IDS.filter(x => x !== gbId)] : GB_IDS;
    let j = null, lastErr = null;
    for (const id of ids) {
      try { j = await godboltWith(id, body, signal); if (gbId !== id) { gbId = id; try { localStorage.setItem('cppacademy.gb', id); } catch (e) { } } break; }
      catch (e) { lastErr = e; if (!e.badId) throw e; }
    }
    if (!j) throw lastErr || new Error('nessun compilatore');
    const b = j.buildResult || {};
    const comp = fromLines([...(b.stdout || []), ...(b.stderr || [])].map(x => x.text));
    const so = j.stdout || [];
    const out = so.map(x => x.text).join('\n');
    const err = (j.stderr || []).map(x => String(x.text).replace(ANSI, '')).join('\n');
    const built = b.code === 0 || (b.code === undefined && !comp.diags.some(d => d.sev === 'error'));
    return { built, comp, out: out && (so.length ? out + '\n' : ''), err, exit: j.code, timedOut: !!j.timedOut, ran: !!j.didExecute };
  }

  async function wandbox(code, stdin, std, signal) {
    const body = { compiler: 'gcc-head', code, stdin, options: 'warning', 'compiler-option-raw': `-std=${std.replace('c++26', 'c++2c').replace('c++23', 'c++2b')}\n-O1\n-pthread`, save: false };
    const r = await fetch(WANDBOX, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json();
    const comp = fromLines(String(j.compiler_message || j.compiler_error || '').split('\n'));
    const built = !comp.diags.some(d => d.sev === 'error') && !/error:/.test(j.compiler_error || '');
    return { built, comp, out: j.program_output || '', err: j.program_error || '', exit: +j.status || 0, timedOut: !!j.signal, ran: built };
  }

  /** Compila ed esegue. Restituisce { ok, compileError, warnings, out, err, exit, timedOut, provider } */
  async function run(code, { stdin = '', std = 'c++23', signal } = {}) {
    const key = std + '\0' + stdin + '\0' + code;
    if (cache.has(key)) return cache.get(key);
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return { ok: false, offline: true, reason: 'offline', out: '', err: '', warnings: [], errors: [] };
    let r, provider = 'Compiler Explorer · GCC', busy = false;
    const T = withTimeout(signal, TIMEOUT);
    try {
      try { r = await godbolt(code, stdin, std, T.signal); }
      catch (e) {
        if (signal && signal.aborted) throw e;
        busy = !!e.busy;
        try { r = await wandbox(code, stdin, std, T.signal); provider = 'Wandbox · GCC'; }
        catch (e2) {
          if (signal && signal.aborted) throw e2;
          const timeout = T.signal.aborted;
          return { ok: false, offline: true, reason: timeout ? 'timeout' : busy ? 'busy' : 'unreachable', out: '', err: '', warnings: [], errors: [] };
        }
      }
    } finally { T.done(); }
    const errors = r.comp.diags.filter(d => d.sev === 'error');
    const res = {
      ok: r.built && r.ran && !r.timedOut && r.exit === 0,
      built: r.built, provider,
      compileError: r.built ? null : (errors[0] || { line: 0, col: 0, msg: 'Compilazione non riuscita', tip: 'Leggi il messaggio completo di g++ qui sotto.', en: r.comp.raw.slice(0, 600) }),
      errors, warnings: r.comp.diags.filter(d => d.sev === 'warning'), log: r.comp.raw,
      out: r.out || '', err: r.err || '', exit: r.exit, timedOut: r.timedOut,
    };
    if (r.built) { if (cache.size > 60) cache.clear(); cache.set(key, res); }
    return res;
  }
  return { run, explain };
})();
