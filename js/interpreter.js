/* ===== Mini interprete C++ didattico =====
   Sottoinsieme di C++ per il Livello 1 (e base per i successivi):
   include, using namespace std, funzioni, variabili int/double/char/bool/string,
   operatori, cout/cin/getline, manipolatori iomanip, if/else, switch, while, do, for.
   Errori e avvisi spiegati in italiano. Esecuzione con generatori (input interattivo). */
const CPP = (() => {
  'use strict';
  class CErr extends Error {
    constructor(line, col, msg, tip) { super(msg); this.line = line; this.col = col; this.tip = tip || ''; }
  }
  class RErr extends Error {
    constructor(line, msg, tip) { super(msg); this.line = line; this.tip = tip || ''; }
  }

  const TYPEWORDS = new Set(['int', 'double', 'float', 'char', 'bool', 'string', 'void', 'long', 'short', 'unsigned', 'signed', 'auto', 'const']);
  const RESERVED = new Set(['int', 'double', 'float', 'char', 'bool', 'void', 'long', 'short', 'unsigned', 'signed', 'auto', 'const',
    'if', 'else', 'while', 'for', 'do', 'return', 'break', 'continue', 'switch', 'case', 'default', 'true', 'false',
    'using', 'namespace', 'class', 'struct', 'new', 'delete', 'nullptr', 'public', 'private', 'this', 'template', 'typename']);
  const TNAME = { int: 'int', double: 'double', char: 'char', bool: 'bool', string: 'string', cstr: 'testo tra virgolette', void: 'void', ostream: 'cout', istream: 'cin', manip: 'manipolatore' };

  /* ---------- utilità ---------- */
  function lev(a, b) {
    a = a.toLowerCase(); b = b.toLowerCase();
    const m = a.length, n = b.length; if (Math.abs(m - n) > 2) return 9;
    const d = Array.from({ length: m + 1 }, (_, i) => [i]);
    for (let j = 1; j <= n; j++) d[0][j] = j;
    for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[m][n];
  }
  function near(name, list) {
    let best = null, bd = 9;
    for (const c of list) {
      if (c === name) continue;
      const dd = c.toLowerCase() === name.toLowerCase() ? 0 : lev(name, c);
      const lim = name.length <= 4 ? 1 : 2;
      if (dd <= lim && dd < bd) { bd = dd; best = c; }
    }
    return best;
  }
  const isNum = t => t === 'int' || t === 'double' || t === 'char' || t === 'bool';
  const isStrT = t => t === 'string' || t === 'cstr';

  /* ---------- lexer ---------- */
  const OPS = ['<<=', '>>=', '::', '<<', '>>', '<=', '>=', '==', '!=', '&&', '||', '++', '--', '+=', '-=', '*=', '/=', '%=', '->',
    '+', '-', '*', '/', '%', '<', '>', '=', '!', '&', '|', '^', '~', '?', ':', ';', ',', '.', '(', ')', '{', '}', '[', ']'];
  function lex(src) {
    const T = []; let i = 0, line = 1, col = 1; const n = src.length;
    const adv = () => { const ch = src[i++]; if (ch === '\n') { line++; col = 1; } else col++; return ch; };
    const esc = () => {
      const e = adv();
      const map = { n: '\n', t: '\t', '\\': '\\', '"': '"', "'": "'", '0': '\0', r: '\r', a: '', b: '\b', '?': '?' };
      if (e in map) return map[e];
      throw new CErr(line, col - 2, `«\\${e}» non è una sequenza speciale valida`, 'Le sequenze più usate sono \\n (a capo), \\t (tabulazione), \\" (virgolette) e \\\\ (barra).');
    };
    while (i < n) {
      const ch = src[i];
      if (ch === '\n' || ch === ' ' || ch === '\t' || ch === '\r' || ch === ' ') { adv(); continue; }
      if (ch === '/' && src[i + 1] === '/') { while (i < n && src[i] !== '\n') adv(); continue; }
      if (ch === '/' && src[i + 1] === '*') {
        const l = line, c = col; adv(); adv();
        while (i < n && !(src[i] === '*' && src[i + 1] === '/')) adv();
        if (i >= n) throw new CErr(l, c, 'Il commento /* non è stato chiuso', 'Un commento su più righe si chiude con */.');
        adv(); adv(); continue;
      }
      const l = line, c = col;
      if (ch === '#') { let s = ''; while (i < n && src[i] !== '\n') s += adv(); T.push({ k: 'pp', v: s.trim(), line: l, col: c }); continue; }
      if (/[A-Za-z_]/.test(ch)) { let s = ''; while (i < n && /[A-Za-z0-9_]/.test(src[i])) s += adv(); T.push({ k: 'id', v: s, line: l, col: c }); continue; }
      if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(src[i + 1] || ''))) {
        let s = '', isF = false;
        while (i < n && /[0-9]/.test(src[i])) s += adv();
        if (src[i] === '.') { isF = true; s += adv(); while (i < n && /[0-9]/.test(src[i])) s += adv(); }
        if ((src[i] === 'e' || src[i] === 'E') && (/[0-9]/.test(src[i + 1] || '') || (/[+-]/.test(src[i + 1] || '') && /[0-9]/.test(src[i + 2] || '')))) {
          isF = true; s += adv(); if (/[+-]/.test(src[i])) s += adv(); while (i < n && /[0-9]/.test(src[i])) s += adv();
        }
        while (i < n && /[fFlLuU]/.test(src[i])) adv();
        if (i < n && /[A-Za-z_]/.test(src[i])) {
          let bad = s; while (i < n && /[A-Za-z0-9_]/.test(src[i])) bad += adv();
          throw new CErr(l, c, `«${bad}» non è un nome valido`, 'I nomi delle variabili non possono iniziare con una cifra: prova per esempio «voto1» invece di «1voto».');
        }
        if (src[i] === ',' && /[0-9]/.test(src[i + 1] || '') && !isF) {
          // 3,14 scritto all'italiana: segnalato come suggerimento nei controlli successivi
          T.push({ k: 'num', v: parseInt(s, 10), isF: false, raw: s, line: l, col: c, commaNext: true });
          continue;
        }
        T.push({ k: 'num', v: isF ? parseFloat(s) : parseInt(s, 10), isF, raw: s, line: l, col: c });
        continue;
      }
      if (ch === '"') {
        adv(); let s = '';
        for (;;) {
          if (i >= n || src[i] === '\n') throw new CErr(l, c, 'Hai aperto le virgolette " ma non le hai chiuse', 'Ogni testo inizia e finisce con le virgolette doppie, sulla stessa riga: "ciao".');
          const d = adv(); if (d === '"') break; s += d === '\\' ? esc() : d;
        }
        T.push({ k: 'str', v: s, line: l, col: c }); continue;
      }
      if (ch === "'") {
        adv(); let s = '';
        for (;;) {
          if (i >= n || src[i] === '\n') throw new CErr(l, c, "Hai aperto l'apice ' ma non l'hai chiuso", "Un singolo carattere si scrive tra apici: 'a'.");
          const d = adv(); if (d === "'") break; s += d === '\\' ? esc() : d;
        }
        if (!s.length) throw new CErr(l, c, "Tra gli apici '' non c'è nessun carattere", "Scrivi un carattere tra gli apici, per esempio 'a'.");
        if (s.length > 1) throw new CErr(l, c, `'${s}' contiene più di un carattere`, `Gli apici singoli servono per UN solo carattere. Per un testo usa le virgolette doppie: "${s}".`);
        T.push({ k: 'chr', v: s.charCodeAt(0), line: l, col: c }); continue;
      }
      if ('“”„«»'.includes(ch)) throw new CErr(l, c, `Il carattere ${ch} non è una virgoletta valida in C++`, 'Usa le virgolette dritte " (sulla tastiera del telefono tieni premuto il tasto delle virgolette e scegli quella dritta).');
      if ('‘’'.includes(ch)) throw new CErr(l, c, `Il carattere ${ch} non è un apice valido in C++`, "Usa l'apice dritto ' .");
      let op = null;
      for (const o of OPS) if (src.startsWith(o, i)) { op = o; break; }
      if (!op) throw new CErr(l, c, `Il carattere «${ch}» non si può usare qui`, 'Fuori dalle virgolette puoi usare solo lettere senza accento, cifre e i simboli del C++.');
      for (let k = 0; k < op.length; k++) adv();
      T.push({ k: 'op', v: op, line: l, col: c });
    }
    T.push({ k: 'eof', v: '', line, col });
    return T;
  }

  /* ---------- parser ---------- */
  function parse(src) {
    const T = lex(src); let p = 0;
    const warnings = [];
    const peek = (o = 0) => T[Math.min(p + o, T.length - 1)];
    const next = () => T[p++];
    const prev = () => T[Math.max(p - 1, 0)];
    const isOp = (v, o = 0) => peek(o).k === 'op' && peek(o).v === v;
    const isId = (v, o = 0) => peek(o).k === 'id' && peek(o).v === v;
    const tokStr = t => t.k === 'eof' ? 'la fine del file' : t.k === 'str' ? `"${t.v}"` : t.k === 'chr' ? `'${String.fromCharCode(t.v)}'` : `«${t.v}»`;
    const err = (t, msg, tip) => { throw new CErr(t.line, t.col, msg, tip); };
    const semi = (what) => {
      if (isOp(';')) { next(); return; }
      const pt = prev();
      const t = peek();
      if (t.k === 'num' && pt.commaNext) err(t, 'I numeri con la virgola in C++ si scrivono con il punto', 'Scrivi 3.14 e non 3,14.');
      if (t.k === 'op' && t.v === ',' && pt.commaNext) err(pt, 'I numeri con la virgola in C++ si scrivono con il punto', 'Scrivi 3.14 e non 3,14.');
      err({ line: pt.line, col: pt.col + String(pt.v).length }, `Manca il punto e virgola ; alla fine della riga ${pt.line}`, `In C++ ogni istruzione${what ? ' (' + what + ')' : ''} finisce con ;`);
    };
    const expect = (v, msg, tip) => { if (isOp(v)) return next(); err(peek(), msg || `Qui serviva «${v}» ma ho trovato ${tokStr(peek())}`, tip); };
    const includes = new Set(); let usingStd = false; const usingNames = new Set();

    const isTypeStart = (o = 0) => {
      const t = peek(o);
      if (t.k !== 'id') return false;
      if (TYPEWORDS.has(t.v)) return true;
      if (t.v === 'std' && T[p + o + 1] && T[p + o + 1].v === '::' && T[p + o + 2] && T[p + o + 2].v === 'string') return true;
      return false;
    };
    function parseType() {
      const t0 = peek(); let isConst = false; base_std = false;
      if (isId('const')) { next(); isConst = true; }
      let base = null; let sawInt = false, sawLong = 0;
      for (;;) {
        const t = peek();
        if (t.k !== 'id') break;
        if (t.v === 'unsigned' || t.v === 'signed' || t.v === 'short') { next(); sawInt = true; continue; }
        if (t.v === 'long') { next(); sawLong++; continue; }
        if (t.v === 'const') { next(); isConst = true; continue; }
        if (base) break;
        if (t.v === 'int') { next(); base = 'int'; continue; }
        if (t.v === 'double' || t.v === 'float') { next(); base = 'double'; continue; }
        if (t.v === 'char') { next(); base = 'char'; continue; }
        if (t.v === 'bool') { next(); base = 'bool'; continue; }
        if (t.v === 'void') { next(); base = 'void'; continue; }
        if (t.v === 'auto') { next(); base = 'auto'; continue; }
        if (t.v === 'string') { next(); base = 'string'; base_std = false; continue; }
        if (t.v === 'std' && isOp('::', 1) && isId('string', 2)) { next(); next(); next(); base = 'string'; base_std = true; continue; }
        break;
      }
      if (!base) base = (sawInt || sawLong) ? 'int' : null;
      if (!base) err(t0, `Mi aspettavo un tipo (int, double, string…) ma ho trovato ${tokStr(peek())}`);
      let ref = false;
      if (isOp('&')) { next(); ref = true; }
      if (isOp('*')) err(peek(), 'I puntatori (*) non sono ancora trattati in questo corso');
      return { base, isConst, ref, line: t0.line, col: t0.col, std: base_std };
    }
    let base_std = false;

    function parseProgram() {
      const funcs = [], globals = [];
      while (peek().k !== 'eof') {
        const t = peek();
        if (t.k === 'pp') {
          next();
          const m = /^#\s*include\s*<\s*([A-Za-z_.]+)\s*>\s*$/.exec(t.v);
          const m2 = /^#\s*include\s*"([^"]+)"\s*$/.exec(t.v);
          if (m) {
            const h = m[1];
            const known = ['iostream', 'string', 'cmath', 'iomanip', 'cstdlib', 'ctime', 'cctype', 'algorithm', 'limits', 'climits', 'cstdio', 'math.h', 'stdlib.h', 'vector', 'fstream', 'sstream'];
            if (!known.includes(h)) {
              const s = near(h, known);
              err(t, `Non conosco la libreria <${h}>`, s ? `Forse intendevi <${s}>?` : 'Controlla il nome della libreria.');
            }
            includes.add(h === 'math.h' ? 'cmath' : h === 'stdlib.h' ? 'cstdlib' : h);
          } else if (m2) err(t, `In questo corso non si possono includere file esterni come "${m2[1]}"`, 'Usa le librerie standard tra < >, per esempio #include <iostream>.');
          else if (/^#\s*include/.test(t.v)) err(t, "L'include è scritto male", 'La forma corretta è: #include <iostream> (con le parentesi angolari < > e senza punto e virgola).');
          else if (/^#\s*define/.test(t.v)) err(t, '#define non è usato in questo corso', 'Per i valori fissi usa una costante: const int MAX = 10;');
          else err(t, `Direttiva sconosciuta: ${t.v}`, 'Le righe che iniziano con # di solito sono #include <...>.');
          continue;
        }
        if (isId('using')) {
          next();
          if (isId('namespace')) {
            next();
            if (!isId('std')) err(peek(), 'Dopo using namespace serve std', 'Scrivi: using namespace std;');
            next(); semi('using namespace std'); usingStd = true; continue;
          }
          if (isId('std') && isOp('::', 1)) { next(); next(); const nm = next(); usingNames.add(nm.v); semi(); continue; }
          err(peek(), 'Uso di using non valido', 'Scrivi: using namespace std;');
        }
        if (isId('Using') || isId('USING')) err(t, `«${t.v}» va scritto tutto minuscolo: using`, 'In C++ le maiuscole contano.');
        if (isId('class') || isId('struct')) err(t, `«${t.v}» non è ancora trattato in questo corso`, 'Le classi le vedrai nel corso di programmazione a oggetti.');
        if (!isTypeStart()) {
          if (t.k === 'id' && peek(1).k === 'id') {
            const s = near(t.v, ['int', 'double', 'char', 'bool', 'string', 'void', 'float']);
            err(t, `«${t.v}» non è un tipo conosciuto`, s ? `Forse intendevi «${s}»? In C++ maiuscole e minuscole contano.` : 'I tipi più usati sono int, double, char, bool e string.');
          }
          if (t.k === 'id' && /^main$/i.test(t.v)) err(t, 'Prima di main serve il tipo int', 'Scrivi: int main() {');
          if (t.k === 'op' && t.v === '{') err(t, 'Questa graffa { non appartiene a nessuna funzione', 'Le istruzioni vanno dentro int main() { ... }.');
          if (t.k === 'op' && t.v === '}') err(t, 'Questa graffa } chiude qualcosa che non è stato aperto', 'Conta le graffe: ogni { deve avere la sua }.');
          if (t.k === 'id' && (t.v === 'cout' || t.v === 'cin' || t.v === 'return' || t.v === 'if')) err(t, `L'istruzione «${t.v}» è fuori da main`, 'Le istruzioni vanno scritte dentro le graffe di int main() { ... }. Controlla di non aver chiuso main troppo presto.');
          err(t, `Non mi aspettavo ${tokStr(t)} qui`, 'Fuori dalle funzioni puoi scrivere solo #include, using namespace std; e le funzioni come int main().');
        }
        const ty = parseType();
        const nameT = peek();
        if (nameT.k !== 'id') err(nameT, `Dopo il tipo ${ty.base} serve un nome`, 'Per esempio: int main() oppure int x = 5;');
        if (RESERVED.has(nameT.v)) err(nameT, `«${nameT.v}» è una parola riservata del C++ e non può essere usata come nome`);
        next();
        if (isOp('(')) {
          funcs.push(parseFunction(ty, nameT));
        } else {
          p--;
          globals.push(parseDeclRest(ty, true));
        }
      }
      return { funcs, globals, includes, usingStd, usingNames, warnings };
    }

    function parseFunction(ty, nameT) {
      expect('(');
      const params = [];
      if (isId('void') && isOp(')', 1)) next();
      while (!isOp(')')) {
        if (peek().k === 'eof') err(peek(), 'Manca la parentesi ) che chiude i parametri');
        if (!isTypeStart()) err(peek(), `Mi aspettavo il tipo del parametro ma ho trovato ${tokStr(peek())}`, 'Ogni parametro ha tipo e nome, per esempio: int a, double b.');
        const pt = parseType();
        let pn = null;
        if (peek().k === 'id') pn = next();
        if (isOp('[')) err(peek(), 'Gli array non sono ancora trattati in questo corso');
        if (isOp('=')) { next(); parseAssign(); }
        params.push({ type: pt, name: pn ? pn.v : null, line: (pn || pt).line });
        if (isOp(',')) { next(); continue; }
        if (!isOp(')')) err(peek(), 'Tra i parametri serve una virgola , oppure la parentesi ) di chiusura');
      }
      next();
      if (isOp(';')) { next(); return { k: 'proto', type: ty, name: nameT.v, params, line: nameT.line }; }
      if (!isOp('{')) {
        if (nameT.v === 'main') err(peek(), 'Dopo int main() serve la graffa aperta {', 'Scrivi: int main() {');
        err(peek(), `Dopo ${nameT.v}(...) serve la graffa aperta { oppure ;`);
      }
      const body = parseBlock(true);
      return { k: 'func', type: ty, name: nameT.v, params, body, line: nameT.line, endLine: prev().line };
    }

    function parseBlock(isFunc) {
      const open = expect('{');
      const stmts = [];
      while (!isOp('}')) {
        if (peek().k === 'eof') err({ line: prev().line, col: prev().col + 1 }, `Manca la graffa } che chiude la { aperta alla riga ${open.line}`, isFunc ? 'Alla fine di main ci vuole una } (dopo return 0;).' : 'Ogni { deve avere la sua }.');
        stmts.push(parseStmt());
      }
      next();
      return { k: 'block', stmts, line: open.line };
    }

    function parseStmt() {
      const t = peek();
      if (t.k === 'op') {
        if (t.v === '{') return parseBlock();
        if (t.v === ';') { next(); return { k: 'empty', line: t.line }; }
      }
      if (t.k === 'pp') err(t, 'Le righe con # vanno scritte in cima al file, fuori da main');
      if (t.k === 'id') {
        switch (t.v) {
          case 'if': return parseIf();
          case 'while': return parseWhile();
          case 'do': return parseDo();
          case 'for': return parseFor();
          case 'switch': return parseSwitch();
          case 'break': next(); semi('break'); return { k: 'break', line: t.line };
          case 'continue': next(); semi('continue'); return { k: 'continue', line: t.line };
          case 'return': {
            next(); let e = null;
            if (!isOp(';')) e = parseExpr();
            semi('return'); return { k: 'return', e, line: t.line };
          }
          case 'else': err(t, 'Questo else non ha un if prima', "L'else deve venire subito dopo il blocco dell'if. Controlla di non aver messo un ; dopo la } o dopo la condizione.");
          case 'case': case 'default': err(t, `«${t.v}» si può usare solo dentro uno switch`);
          case 'using': err(t, 'using namespace std; va scritto in cima al file, fuori da main');
          case 'int': if (isId('main', 1)) err(t, 'Hai scritto int main() dentro un\'altra funzione', 'Probabilmente manca la graffa } che chiude la funzione precedente, oppure main è scritto due volte.');
        }
        if (isTypeStart()) {
          const ty = parseType();
          return parseDeclRest(ty, false);
        }
        if (peek(1).k === 'id' && !RESERVED.has(t.v) && !['cout', 'cin', 'std', 'return'].includes(t.v)) {
          const s = near(t.v, ['int', 'double', 'char', 'bool', 'string', 'float', 'void']);
          if (s || /^[A-Z]/.test(t.v)) err(t, `«${t.v}» non è un tipo conosciuto`, s ? `Forse intendevi «${s}»? In C++ maiuscole e minuscole contano.` : 'I tipi più usati sono int, double, char, bool e string.');
          const s2 = near(t.v, ['cout', 'cin', 'return', 'endl', 'if', 'while', 'for']);
          if (s2) err(t, `«${t.v}» non esiste`, `Forse intendevi «${s2}»? In C++ maiuscole e minuscole contano.`);
          err(peek(1), `Dopo ${tokStr(t)} non mi aspettavo ${tokStr(peek(1))}`, `Se volevi dichiarare una variabile, ${tokStr(t)} deve essere un tipo come int o string.`);
        }
      }
      const e = parseExpr();
      semi();
      return { k: 'expr', e, line: t.line };
    }

    function parseDeclRest(ty, isGlobal) {
      const decls = [];
      for (;;) {
        const nt = peek();
        if (nt.k !== 'id') err(nt, `Dopo il tipo ${ty.base} serve il nome della variabile`, 'Per esempio: int eta = 15;');
        if (RESERVED.has(nt.v) || TYPEWORDS.has(nt.v)) err(nt, `«${nt.v}» è una parola riservata del C++ e non può essere il nome di una variabile`);
        next();
        if (isOp('(') && isGlobal === false && isOp(')', 1)) err(nt, `«${ty.base} ${nt.v}()» sembra una funzione, non una variabile`, `Per una variabile scrivi ${ty.base} ${nt.v}; oppure ${ty.base} ${nt.v} = valore;`);
        if (isOp('[')) err(peek(), 'Gli array non sono ancora trattati in questo corso', 'Per ora usa variabili singole.');
        let init = null, brace = false;
        if (isOp('=')) {
          next(); if (isOp(';') || isOp(',')) err(peek(), `Dopo = serve il valore da mettere in ${nt.v}`);
          init = parseAssign();
        } else if (isOp('{')) {
          next(); brace = true;
          if (!isOp('}')) init = parseAssign();
          expect('}', 'Manca la graffa } dopo il valore iniziale');
        } else if (isOp('(')) {
          next(); init = parseAssign(); expect(')');
        }
        decls.push({ name: nt.v, init, brace, line: nt.line, col: nt.col });
        if (isOp(',')) { next(); continue; }
        break;
      }
      if (peek().k === 'id' && !isOp(';')) {
        const pt = prev();
        err({ line: pt.line, col: pt.col + String(pt.v).length }, `Manca il punto e virgola ; alla fine della riga ${pt.line}`, 'In C++ ogni dichiarazione finisce con ;');
      }
      if (isOp('==')) err(peek(), 'Per dare un valore a una variabile si usa un solo =', 'Il doppio == serve per confrontare, non per assegnare.');
      semi('dichiarazione');
      return { k: 'decl', type: ty, decls, line: ty.line };
    }

    function parseCond(kw) {
      if (!isOp('(')) err(peek(), `Dopo ${kw} serve la condizione tra parentesi tonde`, `Esempio: ${kw} (x > 0)`);
      next();
      if (isOp(')')) err(peek(), `La condizione del ${kw} è vuota`, 'Scrivi tra le parentesi una condizione, per esempio x > 0.');
      const startTok = peek();
      const c = parseExpr();
      if (!isOp(')')) {
        if (isOp('{')) err(peek(), `Manca la parentesi ) che chiude la condizione del ${kw}`);
        err(peek(), `Nella condizione del ${kw} non mi aspettavo ${tokStr(peek())}`, 'Per unire due condizioni usa && (e) oppure || (o).');
      }
      next();
      if (c.k === 'asg' && c.op === '=' && !c.paren) warnings.push({ line: startTok.line, msg: `Nella condizione hai scritto = (assegna) invece di == (confronta)`, tip: `Per controllare se due valori sono uguali usa ==, per esempio ${kw} (x == 5).` });
      return c;
    }
    function parseIf() {
      const t = next();
      const c = parseCond('if');
      if (isOp(';')) warnings.push({ line: peek().line, msg: 'C\'è un ; subito dopo if (...)', tip: 'Quel punto e virgola chiude l\'if: il blocco dopo verrà eseguito sempre. Toglilo.' });
      const a = parseStmt();
      let b = null;
      if (isId('else')) { next(); b = parseStmt(); }
      else if (isId('Else') || isId('ELSE')) err(peek(), '«else» va scritto minuscolo');
      return { k: 'if', c, a, b, line: t.line };
    }
    function parseWhile() {
      const t = next();
      const c = parseCond('while');
      if (isOp(';')) warnings.push({ line: peek().line, msg: 'C\'è un ; subito dopo while (...)', tip: 'Quel punto e virgola diventa il corpo del ciclo: il ciclo non fa nulla e rischia di non finire mai. Toglilo.' });
      const body = parseStmt();
      return { k: 'while', c, body, line: t.line };
    }
    function parseDo() {
      const t = next();
      const body = parseStmt();
      if (!isId('while')) err(peek(), 'Dopo il blocco del do serve while (condizione);', 'La forma è: do { ... } while (condizione);');
      const wl = next().line;
      const c = parseCond('while');
      semi('do-while');
      return { k: 'do', c, body, line: t.line, cline: wl };
    }
    function parseFor() {
      const t = next();
      if (!isOp('(')) err(peek(), 'Dopo for servono le parentesi tonde', 'Esempio: for (int i = 0; i < 10; i++)');
      // conta i ; nell'intestazione
      let depth = 0, semis = 0, q = p;
      for (; q < T.length; q++) {
        const tk = T[q];
        if (tk.k === 'op') {
          if (tk.v === '(') depth++;
          else if (tk.v === ')') { depth--; if (depth === 0) break; }
          else if (tk.v === ';' && depth === 1) semis++;
          else if (tk.v === '{' || tk.v === '}') break;
        }
      }
      if (semis !== 2) err(t, `Nell'intestazione del for servono esattamente due punti e virgola (ne ho trovati ${semis})`, 'La forma è: for (inizio; condizione; passo), per esempio for (int i = 0; i < 10; i++). Le tre parti si separano con ; e non con la virgola.');
      next();
      let init = null;
      if (isOp(';')) next();
      else if (isTypeStart()) { const ty = parseType(); init = parseDeclRest(ty, false); }
      else { init = { k: 'expr', e: parseExpr(), line: peek().line }; semi(); }
      let c = null;
      if (!isOp(';')) c = parseExpr();
      expect(';');
      let step = null;
      if (!isOp(')')) step = parseExpr();
      expect(')', 'Manca la parentesi ) che chiude il for');
      if (isOp(';')) warnings.push({ line: peek().line, msg: 'C\'è un ; subito dopo for (...)', tip: 'Quel punto e virgola diventa il corpo del ciclo, che quindi non ripete nulla. Toglilo.' });
      const body = parseStmt();
      return { k: 'for', init, c, step, body, line: t.line };
    }
    function parseSwitch() {
      const t = next();
      const c = parseCond('switch');
      const open = expect('{', 'Dopo switch (...) serve la graffa {');
      const items = []; const labels = []; let hasDefault = false;
      while (!isOp('}')) {
        if (peek().k === 'eof') err(peek(), `Manca la graffa } che chiude lo switch aperto alla riga ${open.line}`);
        if (isId('case')) {
          const ct = next();
          const v = parseExpr();
          if (!isOp(':')) err(peek(), 'Dopo il valore del case servono i due punti :', 'Esempio: case 1:');
          next();
          labels.push({ v, idx: items.length, line: ct.line });
          continue;
        }
        if (isId('default')) {
          const dt = next(); expect(':', 'Dopo default servono i due punti :');
          if (hasDefault) err(dt, 'Lo switch ha già un default');
          hasDefault = true; labels.push({ def: true, idx: items.length, line: dt.line }); continue;
        }
        if (!labels.length) err(peek(), 'Dentro lo switch la prima cosa deve essere un case', 'Esempio: case 1: ... break;');
        items.push(parseStmt());
      }
      next();
      return { k: 'switch', c, items, labels, line: t.line };
    }

    /* espressioni */
    function parseExpr() {
      let e = parseAssign();
      if (isOp(',')) err(peek(), 'Non mi aspettavo una virgola qui', 'Per stampare più cose con cout separale con <<, non con la virgola.');
      return e;
    }
    function parseAssign() {
      const l = parseTernary();
      const t = peek();
      if (t.k === 'op' && ['=', '+=', '-=', '*=', '/=', '%='].includes(t.v)) {
        next();
        const r = parseAssign();
        return { k: 'asg', op: t.v, a: l, b: r, line: t.line, col: t.col };
      }
      return l;
    }
    function parseTernary() {
      const c = parseBin(0);
      if (isOp('?')) {
        const t = next();
        const a = parseAssign();
        expect(':', "Nell'operatore ? : mancano i due punti :");
        const b = parseAssign();
        return { k: 'cond', c, a, b, line: t.line, col: t.col };
      }
      return c;
    }
    const PREC = [['||'], ['&&'], ['|'], ['^'], ['&'], ['==', '!='], ['<', '>', '<=', '>='], ['<<', '>>'], ['+', '-'], ['*', '/', '%']];
    function parseBin(lvl) {
      if (lvl >= PREC.length) return parseUnary();
      let a = parseBin(lvl + 1);
      for (;;) {
        const t = peek();
        if (t.k === 'op' && PREC[lvl].includes(t.v)) {
          next();
          if (t.v === '|' || t.v === '&' || t.v === '^') {
            if (t.v === '&') err(t, 'Un solo & non è l\'operatore «e»', 'Per dire «e» nelle condizioni usa &&.');
            if (t.v === '|') err(t, 'Un solo | non è l\'operatore «o»', 'Per dire «o» nelle condizioni usa ||.');
            err(t, 'L\'operatore ^ non è la potenza in C++', 'Per le potenze usa pow(base, esponente) da <cmath>, oppure moltiplica: x * x.');
          }
          const b = parseBin(lvl + 1);
          a = { k: 'bin', op: t.v, a, b, line: t.line, col: t.col };
        } else break;
      }
      return a;
    }
    function parseUnary() {
      const t = peek();
      if (t.k === 'op') {
        if (t.v === '!' || t.v === '-' || t.v === '+') { next(); return { k: 'un', op: t.v, a: parseUnary(), line: t.line, col: t.col }; }
        if (t.v === '++' || t.v === '--') { next(); return { k: 'pre', op: t.v, a: parseUnary(), line: t.line, col: t.col }; }
        if (t.v === '(' && isTypeStart(1)) {
          // cast in stile C: (double) x
          let q = 1; while (peek(q).k === 'id' || (peek(q).k === 'op' && peek(q).v === '::')) q++;
          if (isOp(')', q)) { next(); const ty = parseType(); expect(')'); return { k: 'cast', to: ty.base, a: parseUnary(), line: t.line, col: t.col }; }
        }
      }
      return parsePostfix();
    }
    function parsePostfix() {
      let e = parsePrimary();
      for (;;) {
        const t = peek();
        if (t.k !== 'op') break;
        if (t.v === '++' || t.v === '--') { next(); e = { k: 'post', op: t.v, a: e, line: t.line, col: t.col }; continue; }
        if (t.v === '(') {
          if (e.k !== 'name') err(t, 'Qui non si può chiamare una funzione');
          next(); const args = parseArgs();
          e = { k: 'call', f: e.name, std: e.std, args, line: e.line, col: e.col }; continue;
        }
        if (t.v === '.') {
          next(); const m = peek();
          if (m.k !== 'id') err(m, 'Dopo il punto serve il nome di un metodo, per esempio .length()');
          next();
          let args = null;
          if (isOp('(')) { next(); args = parseArgs(); }
          e = { k: 'mcall', obj: e, m: m.v, args, line: m.line, col: m.col }; continue;
        }
        if (t.v === '[') {
          next(); const i = parseExpr(); expect(']', 'Manca la parentesi quadra ]');
          e = { k: 'idx', a: e, i, line: t.line, col: t.col }; continue;
        }
        break;
      }
      return e;
    }
    function parseArgs() {
      const args = [];
      while (!isOp(')')) {
        if (peek().k === 'eof' || isOp(';')) err(peek(), 'Manca la parentesi ) che chiude la chiamata');
        args.push(parseAssign());
        if (isOp(',')) { next(); continue; }
        if (!isOp(')')) err(peek(), `Tra i valori passati serve una virgola , oppure la parentesi ). Ho trovato ${tokStr(peek())}`);
      }
      next();
      return args;
    }
    function parsePrimary() {
      const t = peek();
      if (t.k === 'num') {
        next();
        if (t.commaNext && isOp(',') && peek(1).k === 'num') err(t, 'I numeri con la virgola in C++ si scrivono con il punto', `Scrivi ${t.v}.${peek(1).raw || peek(1).v} e non ${t.v},${peek(1).v}.`);
        return { k: 'num', v: t.v, isF: t.isF, line: t.line, col: t.col };
      }
      if (t.k === 'str') {
        next(); let s = t.v;
        while (peek().k === 'str') s += next().v;
        return { k: 'str', v: s, line: t.line, col: t.col };
      }
      if (t.k === 'chr') { next(); return { k: 'chr', v: t.v, line: t.line, col: t.col }; }
      if (t.k === 'id') {
        if (t.v === 'true' || t.v === 'false') { next(); return { k: 'bool', v: t.v === 'true' ? 1 : 0, line: t.line, col: t.col }; }
        if (t.v === 'nullptr' || t.v === 'NULL') { next(); return { k: 'num', v: 0, isF: false, line: t.line, col: t.col }; }
        if (t.v === 'static_cast') {
          next(); expect('<', 'Dopo static_cast servono le parentesi angolari: static_cast<double>(x)');
          const ty = parseType(); expect('>', 'Manca > dopo il tipo in static_cast<...>');
          expect('(', 'Dopo static_cast<tipo> serve (valore)'); const a = parseExpr(); expect(')');
          return { k: 'cast', to: ty.base, a, line: t.line, col: t.col };
        }
        if (TYPEWORDS.has(t.v) && t.v !== 'const' && t.v !== 'auto' && isOp('(', 1)) {
          // cast funzionale: double(x), int(x), char(x)
          next(); next(); const a = parseExpr(); expect(')');
          const to = t.v === 'float' ? 'double' : t.v === 'long' || t.v === 'short' || t.v === 'unsigned' ? 'int' : t.v;
          return { k: 'cast', to, a, line: t.line, col: t.col };
        }
        if (RESERVED.has(t.v)) {
          if (t.v === 'else') err(t, 'Questo else non ha un if prima');
          err(t, `La parola «${t.v}» non può stare in questo punto`, t.v === 'int' || t.v === 'double' ? 'Le dichiarazioni vanno su una riga a parte: int x = 5;' : '');
        }
        next();
        let std = false, name = t.v;
        if (name === 'std' && isOp('::')) {
          next(); const n2 = peek(); if (n2.k !== 'id') err(n2, 'Dopo std:: serve un nome, per esempio std::cout');
          next(); std = true; name = n2.v;
        }
        if (name === 'string' && isOp('::') && isId('npos', 1)) { next(); next(); name = 'npos'; std = true; }
        if (isOp('::')) err(peek(), `«${name}::» non è supportato`, 'L\'unico prefisso usato in questo corso è std::');
        return { k: 'name', name, std, line: t.line, col: t.col };
      }
      if (t.k === 'op' && t.v === '(') {
        next(); const e = parseExpr();
        if (!isOp(')')) err(peek(), `Manca la parentesi ) che chiude quella aperta alla riga ${t.line}`);
        next(); e.paren = true; return e;
      }
      if (t.k === 'eof') err({ line: prev().line, col: prev().col + 1 }, 'Il programma finisce all\'improvviso', 'Manca qualcosa alla fine: forse una } o un ;.');
      if (t.k === 'op' && t.v === '<') err(t, 'Le frecce sono al contrario o mancano', 'Con cout si scrive << (due simboli minore attaccati), con cin si scrive >>.');
      if (t.k === 'op' && (t.v === ')' || t.v === '}' || t.v === ';')) err(t, `Manca un valore prima di ${tokStr(t)}`);
      err(t, `Non mi aspettavo ${tokStr(t)} in questo punto`);
    }

    const prog = parseProgram();
    return prog;
  }

  /* ---------- builtin ---------- */
  // h: librerie che rendono disponibile il nome; std: richiede std:: o using namespace std
  const IOS = ['iostream'];
  const BUILT = {
    cout: { kind: 'obj', t: 'ostream', h: IOS, std: true },
    cin: { kind: 'obj', t: 'istream', h: IOS, std: true },
    cerr: { kind: 'obj', t: 'ostream', h: IOS, std: true },
    endl: { kind: 'obj', t: 'manip', h: IOS, std: true },
    fixed: { kind: 'obj', t: 'manip', h: IOS, std: true },
    boolalpha: { kind: 'obj', t: 'manip', h: IOS, std: true },
    noboolalpha: { kind: 'obj', t: 'manip', h: IOS, std: true },
    left: { kind: 'obj', t: 'manip', h: IOS, std: true },
    right: { kind: 'obj', t: 'manip', h: IOS, std: true },
    npos: { kind: 'obj', t: 'int', h: null, std: true },
    RAND_MAX: { kind: 'obj', t: 'int', h: ['cstdlib'], std: false },
    INT_MAX: { kind: 'obj', t: 'int', h: ['climits', 'limits'], std: false },
    INT_MIN: { kind: 'obj', t: 'int', h: ['climits', 'limits'], std: false },
    M_PI: { kind: 'obj', t: 'double', h: ['cmath'], std: false },
  };
  const F = (h, std, sig) => ({ kind: 'fn', h, std, sig });
  const num1 = (ret) => (a, n) => { argc(n, a, 1); needNum(a[0], n, 0); return ret || (a[0] === 'double' ? 'double' : 'int'); };
  const MATH = ['cmath'];
  Object.assign(BUILT, {
    sqrt: F(MATH, false, num1('double')), cbrt: F(MATH, false, num1('double')),
    sin: F(MATH, false, num1('double')), cos: F(MATH, false, num1('double')), tan: F(MATH, false, num1('double')),
    log: F(MATH, false, num1('double')), log10: F(MATH, false, num1('double')), exp: F(MATH, false, num1('double')),
    floor: F(MATH, false, num1('double')), ceil: F(MATH, false, num1('double')), round: F(MATH, false, num1('double')), trunc: F(MATH, false, num1('double')),
    fabs: F(MATH, false, num1('double')),
    abs: F(['cmath', 'cstdlib'], false, num1()),
    pow: F(MATH, false, (a, n) => { argc(n, a, 2); needNum(a[0], n, 0); needNum(a[1], n, 1); return 'double'; }),
    max: F(null, true, (a, n, ar) => { argc(n, a, 2); return sameType(a, n, 'max'); }),
    min: F(null, true, (a, n, ar) => { argc(n, a, 2); return sameType(a, n, 'min'); }),
    swap: F(null, true, (a, n) => { argc(n, a, 2); if (a[0] !== a[1]) cerr(n, 'swap vuole due variabili dello stesso tipo'); needLv(n.args[0], n); needLv(n.args[1], n); return 'void'; }),
    to_string: F(null, true, (a, n) => { argc(n, a, 1); needNum(a[0], n, 0, 'to_string trasforma un numero in testo: gli serve un numero'); return 'string'; }),
    stoi: F(null, true, (a, n) => { argc(n, a, 1); if (!isStrT(a[0])) cerr(n, 'stoi trasforma un testo in numero intero: gli serve un testo'); return 'int'; }),
    stod: F(null, true, (a, n) => { argc(n, a, 1); if (!isStrT(a[0])) cerr(n, 'stod trasforma un testo in numero decimale: gli serve un testo'); return 'double'; }),
    getline: F(IOS, true, (a, n) => {
      if (a.length < 2 || a.length > 3) cerr(n, 'getline si usa così: getline(cin, variabile);');
      if (a[0] !== 'istream') cerr(n, 'Il primo valore di getline deve essere cin', 'Scrivi: getline(cin, nome);');
      if (a[1] !== 'string') cerr(n, 'getline legge una riga intera: la variabile deve essere di tipo string');
      needLv(n.args[1], n); return 'istream';
    }),
    rand: F(['cstdlib'], false, (a, n) => { argc(n, a, 0); return 'int'; }),
    srand: F(['cstdlib'], false, (a, n) => { argc(n, a, 1); return 'void'; }),
    time: F(['ctime'], false, (a, n) => { argc(n, a, 1); return 'int'; }),
    toupper: F(['cctype'], false, num1('int')), tolower: F(['cctype'], false, num1('int')),
    isdigit: F(['cctype'], false, num1('int')), isalpha: F(['cctype'], false, num1('int')), isalnum: F(['cctype'], false, num1('int')),
    isupper: F(['cctype'], false, num1('int')), islower: F(['cctype'], false, num1('int')), isspace: F(['cctype'], false, num1('int')),
    setprecision: F(['iomanip'], true, (a, n) => { argc(n, a, 1); needNum(a[0], n, 0); return 'manip'; }),
    setw: F(['iomanip'], true, (a, n) => { argc(n, a, 1); needNum(a[0], n, 0); return 'manip'; }),
    setfill: F(['iomanip'], true, (a, n) => { argc(n, a, 1); if (a[0] !== 'char') cerr(n, "setfill vuole un carattere, per esempio setfill('0')"); return 'manip'; }),
  });
  function cerr(n, msg, tip) { throw new CErr(n.line, n.col, msg, tip); }
  function argc(n, a, k) {
    if (a.length !== k) cerr(n, `${n.f}(...) vuole ${k === 0 ? 'nessun valore' : k === 1 ? '1 valore' : k + ' valori'} tra le parentesi, ma ne hai scritti ${a.length}`);
  }
  function needNum(t, n, i, msg) { if (!isNum(t)) cerr(n.args[i] || n, msg || `${n.f}(...) lavora con i numeri, ma gli hai passato ${t === 'cstr' ? 'un testo' : 'un valore di tipo ' + (TNAME[t] || t)}`); }
  function needLv(a, n) { if (!(a.k === 'name' || a.k === 'idx')) cerr(a, 'Qui serve una variabile, non un valore'); }
  function sameType(a, n, f) {
    const t0 = a[0] === 'cstr' ? 'string' : a[0], t1 = a[1] === 'cstr' ? 'string' : a[1];
    if (t0 !== t1) cerr(n, `${f} vuole due valori dello stesso tipo, ma hai passato ${TNAME[a[0]]} e ${TNAME[a[1]]}`, `Per esempio usa ${f}(3.0, x) se x è double.`);
    return t0;
  }

  const STR_METHODS = {
    length: (a, n) => { if (a.length) cerr(n, 'length() non vuole valori tra le parentesi'); return 'int'; },
    size: (a, n) => { if (a.length) cerr(n, 'size() non vuole valori tra le parentesi'); return 'int'; },
    empty: (a, n) => 'bool',
    substr: (a, n) => { if (a.length < 1 || a.length > 2) cerr(n, 'substr si usa così: testo.substr(inizio, quanti)'); a.forEach((t, i) => needNum(t, n, i)); return 'string'; },
    at: (a, n) => { if (a.length !== 1) cerr(n, 'at si usa così: testo.at(posizione)'); needNum(a[0], n, 0); return 'char'; },
    find: (a, n) => { if (a.length < 1 || a.length > 2) cerr(n, 'find si usa così: testo.find("parola")'); if (!(isStrT(a[0]) || a[0] === 'char')) cerr(n, 'find cerca un testo o un carattere'); return 'int'; },
    push_back: (a, n) => { if (a.length !== 1 || a[0] !== 'char') cerr(n, "push_back aggiunge un carattere: testo.push_back('a')"); return 'void'; },
    pop_back: (a, n) => 'void',
    clear: (a, n) => 'void',
    front: (a, n) => 'char', back: (a, n) => 'char',
    append: (a, n) => { if (a.length !== 1 || !(isStrT(a[0]) || a[0] === 'char')) cerr(n, 'append aggiunge un testo: testo.append(" altro")'); return 'string'; },
    erase: (a, n) => { a.forEach((t, i) => needNum(t, n, i)); return 'string'; },
    insert: (a, n) => { if (a.length !== 2) cerr(n, 'insert si usa così: testo.insert(posizione, "testo")'); return 'string'; },
  };
  const CIN_METHODS = { ignore: (a, n) => 'void', fail: () => 'bool', clear: () => 'void', good: () => 'bool', eof: () => 'bool', get: () => 'int' };
  const COUT_METHODS = { precision: () => 'int', flush: () => 'void' };

  /* ---------- analisi semantica ---------- */
  function check(prog) {
    const warnings = prog.warnings;
    const funcs = new Map();
    const decls = []; // tutte le dichiarazioni di variabili
    let curFunc = null, loopDepth = 0, switchDepth = 0;
    const hasH = hs => !hs || hs.some(h => prog.includes.has(h)) || (hs.includes('iostream') && prog.includes.has('iostream'));
    let scope = null;
    const push = () => { scope = { vars: new Map(), parent: scope }; };
    const pop = () => { scope = scope.parent; };
    const lookup = name => { for (let s = scope; s; s = s.parent) if (s.vars.has(name)) return s.vars.get(name); return null; };
    const allNames = () => {
      const s = new Set(Object.keys(BUILT)); for (let sc = scope; sc; sc = sc.parent) for (const k of sc.vars.keys()) s.add(k);
      for (const k of funcs.keys()) s.add(k); ['main', 'return', 'if', 'else', 'while', 'for', 'int', 'double', 'string', 'char', 'bool'].forEach(x => s.add(x)); return [...s];
    };
    function stdOk(name, b, n) {
      if (!b.std) return true;
      return n.std || prog.usingStd || prog.usingNames.has(name);
    }
    function resolveBuiltin(n) {
      const b = BUILT[n.name || n.f];
      if (!b) return null;
      const name = n.name || n.f;
      if (!hasH(b.h)) {
        const need = b.h[0];
        throw new CErr(n.line, n.col, `Per usare «${name}» serve #include <${need}> in cima al file`, `Aggiungi la riga #include <${need}> insieme agli altri include.`);
      }
      if (!stdOk(name, b, n)) throw new CErr(n.line, n.col, `«${name}» non è riconosciuto: manca using namespace std;`, `Scrivi using namespace std; sotto gli #include, oppure usa il nome completo std::${name}.`);
      return b;
    }
    function lvalue(n) {
      if (n.k === 'name') {
        const v = lookup(n.name);
        if (!v) return null;
        return v;
      }
      if (n.k === 'idx') return { type: 'char', idx: true };
      return null;
    }
    function needLvalue(n, what) {
      const v = lvalue(n);
      if (!v) {
        if (n.k === 'num' || n.k === 'str' || n.k === 'chr' || n.k === 'bool') cerr(n, `${what}: a sinistra serve una variabile, non un valore`, 'Per esempio: x = 5; (la variabile a sinistra, il valore a destra).');
        cerr(n, `${what}: qui serve una variabile`);
      }
      if (v.isConst) cerr(n, `«${n.name}» è una costante (const) e non si può modificare`, 'Le costanti ricevono il valore una sola volta, quando vengono dichiarate.');
      return v;
    }
    function assignable(to, from, n, ctx) {
      if (from === 'void') cerr(n, `${ctx}: questa funzione non restituisce nessun valore (void)`);
      if (isNum(to)) {
        if (isNum(from)) return;
        if (isStrT(from)) cerr(n, `${ctx}: non puoi mettere un testo in una variabile di tipo ${to}`, `Una variabile ${to} contiene ${to === 'char' ? "un solo carattere tra apici, per esempio 'a'" : 'un numero'}. Per i testi usa il tipo string.${from === 'cstr' && to === 'char' ? " Per un carattere usa gli apici singoli: 'a'." : ''}`);
        cerr(n, `${ctx}: valore non adatto a una variabile ${to}`);
      }
      if (to === 'string') {
        if (isStrT(from) || from === 'char') return;
        if (isNum(from)) cerr(n, `${ctx}: non puoi mettere un numero in una variabile string`, 'Se ti serve il numero come testo usa to_string(numero), oppure scrivilo tra virgolette.');
        cerr(n, `${ctx}: valore non adatto a una variabile string`);
      }
    }
    function condType(t, n, kw) {
      if (isNum(t) || t === 'istream') return;
      if (isStrT(t)) cerr(n, `La condizione ${kw ? 'del ' + kw + ' ' : ''}deve essere vera o falsa, ma qui c'è un testo`, 'Confronta il testo con qualcosa, per esempio: nome == "Anna".');
      cerr(n, `Questa condizione non è vera o falsa`);
    }

    function ty(n) { const t = ty0(n); n.t = t; return t; }
    function ty0(n) {
      switch (n.k) {
        case 'num': return n.isF ? 'double' : 'int';
        case 'str': return 'cstr';
        case 'chr': return 'char';
        case 'bool': return 'bool';
        case 'name': {
          const v = lookup(n.name);
          if (v) { n.ref = v; v.used = true; return v.type; }
          if (funcs.has(n.name)) cerr(n, `«${n.name}» è una funzione: per usarla servono le parentesi, ${n.name}(...)`);
          const b = resolveBuiltin(n);
          if (b) { if (b.kind === 'fn') cerr(n, `«${n.name}» è una funzione: per usarla servono le parentesi, ${n.name}(...)`); n.builtin = n.name; return b.t; }
          const s = near(n.name, allNames());
          if (n.name === 'Cout' || n.name === 'COUT' || n.name === 'Cin' || n.name === 'Endl') cerr(n, `«${n.name}» va scritto tutto minuscolo: ${n.name.toLowerCase()}`, 'In C++ maiuscole e minuscole contano.');
          if (n.name === 'string' || n.name === 'int') cerr(n, `«${n.name}» qui non va bene`);
          cerr(n, `«${n.name}» non è stata dichiarata`, s ? `Forse intendevi «${s}»? In C++ maiuscole e minuscole contano.` : `Se è una variabile, dichiarala prima di usarla, per esempio: int ${n.name} = 0;${/^[a-zA-Z]+$/.test(n.name) ? ' Se invece è un testo da stampare, mettilo tra virgolette: "' + n.name + '".' : ''}`);
        }
        case 'un': {
          const t = ty(n.a);
          if (n.op === '!') { condType(t, n.a); return 'bool'; }
          if (!isNum(t)) cerr(n, `Il segno ${n.op} si può usare solo con i numeri`);
          return t === 'double' ? 'double' : 'int';
        }
        case 'pre': case 'post': {
          const t = ty(n.a);
          needLvalue(n.a, `${n.op}`);
          if (!isNum(t) || t === 'bool' && n.op === '--') cerr(n, `${n.op} si può usare solo con variabili numeriche`);
          return t;
        }
        case 'cast': {
          const t = ty(n.a);
          if (n.to === 'string') { if (!isStrT(t)) cerr(n, 'Non puoi convertire un numero in string così', 'Usa to_string(numero).'); return 'string'; }
          if (!isNum(t)) cerr(n, `Non puoi convertire un testo in ${n.to}`, n.to === 'int' ? 'Per trasformare un testo in numero usa stoi(testo).' : 'Per trasformare un testo in numero usa stod(testo).');
          if (n.to === 'void' || n.to === 'auto') cerr(n, 'Conversione non valida');
          return n.to;
        }
        case 'bin': return tyBin(n);
        case 'asg': {
          const lt = ty(n.a);
          needLvalue(n.a, 'Assegnazione');
          const rt = ty(n.b);
          if (lt === 'ostream' || lt === 'istream' || lt === 'manip') cerr(n, `Non puoi assegnare un valore a ${TNAME[lt]}`);
          if (n.op === '=') assignable(lt, rt, n.b, `Assegnazione a «${n.a.name || 'questa variabile'}»`);
          else {
            if (lt === 'string') {
              if (n.op !== '+=') cerr(n, `Con i testi si può usare solo +=, non ${n.op}`);
              if (!(isStrT(rt) || rt === 'char')) cerr(n.b, 'Con += a un testo puoi aggiungere solo testo o caratteri', 'Per aggiungere un numero usa to_string(numero).');
            } else {
              if (!isNum(rt)) cerr(n.b, `Con ${n.op} serve un numero`);
              if (n.op === '%=' && (lt === 'double' || rt === 'double')) cerr(n, "L'operatore % funziona solo con numeri interi");
            }
          }
          if (n.a.k === 'name') { n.a.ref.init = true; }
          return lt;
        }
        case 'cond': {
          condType(ty(n.c), n.c);
          const a = ty(n.a), b = ty(n.b);
          if (isNum(a) && isNum(b)) return a === 'double' || b === 'double' ? 'double' : (a === b ? a : 'int');
          if (isStrT(a) && isStrT(b)) return a === 'string' || b === 'string' ? 'string' : 'cstr';
          if (a === b) return a;
          cerr(n, 'Le due alternative di ? : devono essere dello stesso tipo (entrambe numeri o entrambe testi)');
        }
        case 'call': return tyCall(n);
        case 'mcall': {
          const ot = ty(n.obj);
          const table = ot === 'string' ? STR_METHODS : ot === 'istream' ? CIN_METHODS : ot === 'ostream' ? COUT_METHODS : null;
          if (!table) {
            if (ot === 'cstr') cerr(n, `Un testo tra virgolette non ha il metodo .${n.m}()`, 'Mettilo prima in una variabile string.');
            cerr(n, `Una variabile di tipo ${TNAME[ot] || ot} non ha metodi come .${n.m}()`);
          }
          if (!table[n.m]) {
            const s = near(n.m, Object.keys(table));
            cerr(n, `${TNAME[ot]} non ha il metodo «${n.m}»`, s ? `Forse intendevi .${s}()?` : '');
          }
          if (n.args === null) cerr(n, `Dopo .${n.m} servono le parentesi: .${n.m}()`);
          const at = n.args.map(ty);
          n.f = n.m;
          if (['push_back', 'pop_back', 'clear', 'append', 'erase', 'insert'].includes(n.m) && ot === 'string') {
            if (n.obj.k !== 'name') cerr(n, `.${n.m}() si usa su una variabile`);
            const v = lookup(n.obj.name); if (v && v.isConst) cerr(n, `«${n.obj.name}» è una costante e non si può modificare`);
          }
          return table[n.m](at, n);
        }
        case 'idx': {
          const ot = ty(n.a), it = ty(n.i);
          if (ot !== 'string') cerr(n, ot === 'cstr' ? 'Metti prima il testo in una variabile string' : 'Le parentesi quadre [ ] si usano con i testi (string); gli array li vedrai più avanti');
          if (!isNum(it)) cerr(n.i, 'La posizione tra [ ] deve essere un numero intero');
          return 'char';
        }
      }
      cerr(n, 'Espressione non valida');
    }
    function tyBin(n) {
      const op = n.op;
      const a = ty(n.a);
      // casi stream
      if (op === '<<') {
        if (a === 'ostream') {
          if (n.b.k === 'name' && n.b.name === 'cin') cerr(n.b, 'Non si può stampare cin', 'Con cout si stampa, con cin si legge: sono due istruzioni diverse.');
          const b = ty(n.b);
          if (b === 'void') cerr(n.b, 'Questa funzione non restituisce nulla da stampare');
          if (b === 'istream' || b === 'ostream') cerr(n.b, 'Non si può stampare cin o cout');
          return 'ostream';
        }
        if (a === 'istream') cerr(n, 'Con cin si usano le frecce >> (verso la variabile)', 'Scrivi: cin >> x;  Le frecce << sono per cout.');
      }
      if (op === '>>') {
        if (a === 'istream') {
          if (n.b.k === 'name' && n.b.name === 'endl') cerr(n.b, 'endl si usa con cout, non con cin', 'Togli >> endl: cin legge e basta.');
          if (n.b.k === 'str' || n.b.k === 'num' || n.b.k === 'chr') cerr(n.b, 'Dopo cin >> serve una variabile in cui mettere il valore letto', 'Per mostrare un messaggio usa cout prima di cin, per esempio: cout << "Quanti anni hai? "; cin >> eta;');
          const b = ty(n.b);
          const v = lvalue(n.b);
          if (!v) cerr(n.b, 'Dopo cin >> serve una variabile');
          if (v.isConst) cerr(n.b, `«${n.b.name}» è una costante: cin non può modificarla`);
          if (!(isNum(b) || b === 'string')) cerr(n.b, 'cin non può leggere in questa variabile');
          if (n.b.k === 'name') n.b.ref.init = true;
          return 'istream';
        }
        if (a === 'ostream') cerr(n, 'Con cout si usano le frecce << (verso cout)', 'Scrivi: cout << x;  Le frecce >> sono per cin.');
      }
      const b = ty(n.b);
      if (a === 'ostream' || b === 'ostream' || a === 'istream' || b === 'istream') {
        if (a === 'ostream' && (op === '<' || op === '>')) cerr(n, 'Con cout servono due simboli attaccati: <<');
        cerr(n, `Non puoi usare ${op} con cout o cin`, op === '+' ? 'Per stampare più cose separale con <<, non con +.' : '');
      }
      if (a === 'manip' || b === 'manip') cerr(n, `endl e gli altri manipolatori si usano solo con cout <<`);
      if (a === 'void' || b === 'void') cerr(n, 'Questa funzione non restituisce un valore utilizzabile');
      switch (op) {
        case '+': case '-': case '*': case '/':
          if (isNum(a) && isNum(b)) return a === 'double' || b === 'double' ? 'double' : 'int';
          if (op === '+') {
            if ((a === 'string' && (isStrT(b) || b === 'char')) || (b === 'string' && (isStrT(a) || a === 'char'))) return 'string';
            if (a === 'cstr' && b === 'cstr') cerr(n, 'Non puoi unire due testi tra virgolette con +', 'Scrivili come un unico testo, oppure stampali separati con <<.');
            if (isStrT(a) || isStrT(b)) cerr(n, 'Non puoi sommare un testo e un numero con +', 'Con cout separa i pezzi con <<: cout << "Totale: " << x;  Per unire in una string usa to_string(x).');
          }
          cerr(n, `L'operatore ${op} funziona solo con i numeri`, isStrT(a) || isStrT(b) ? 'Con i testi si può usare solo + per unirli.' : '');
        case '%':
          if ((a === 'int' || a === 'char' || a === 'bool') && (b === 'int' || b === 'char' || b === 'bool')) return 'int';
          cerr(n, "L'operatore % (resto della divisione) funziona solo con numeri interi", a === 'double' || b === 'double' ? 'Uno dei due valori è double: usa variabili int, oppure fmod da <cmath>.' : '');
        case '<<': case '>>':
          if ((a === 'int' || a === 'char') && (b === 'int' || b === 'char')) return 'int';
          cerr(n, `Le frecce ${op} si usano con ${op === '<<' ? 'cout' : 'cin'}`, op === '<<' ? 'Controlla di avere scritto cout all\'inizio dell\'istruzione.' : 'Controlla di avere scritto cin all\'inizio dell\'istruzione.');
        case '==': case '!=': case '<': case '>': case '<=': case '>=':
          if (isNum(a) && isNum(b)) return 'bool';
          if ((a === 'string' && isStrT(b)) || (b === 'string' && isStrT(a))) return 'bool';
          if (a === 'cstr' && b === 'cstr') cerr(n, 'Non si possono confrontare due testi tra virgolette', 'Metti almeno uno dei due in una variabile string.');
          if ((a === 'string' && b === 'char') || (a === 'char' && b === 'string')) cerr(n, 'Non puoi confrontare un testo (string) con un carattere (char)', "Usa le virgolette doppie per il testo: \"a\", oppure confronta un solo carattere: testo[0] == 'a'.");
          cerr(n, 'Non puoi confrontare un testo con un numero', 'Confronta numeri con numeri e testi con testi. Se il numero è tra virgolette, toglile.');
        case '&&': case '||':
          condType(a, n.a); condType(b, n.b); return 'bool';
      }
      cerr(n, `Operatore ${op} non supportato`);
    }
    function tyCall(n) {
      const at = n.args.map(ty);
      if (funcs.has(n.f) && !n.std) {
        const f = funcs.get(n.f);
        n.fn = f;
        if (at.length !== f.params.length) cerr(n, `La funzione ${n.f} vuole ${f.params.length} valori ma gliene hai passati ${at.length}`);
        f.params.forEach((p, i) => {
          if (p.type.ref) {
            if (n.args[i].k !== 'name') cerr(n.args[i], `Il parametro ${p.name} è un riferimento (&): serve una variabile`);
            const v = lookup(n.args[i].name);
            if (v.type !== p.type.base) cerr(n.args[i], `Il parametro ${p.name} è un riferimento a ${p.type.base}: serve una variabile dello stesso tipo`);
            if (v.isConst && !p.type.isConst) cerr(n.args[i], `«${n.args[i].name}» è una costante e non può essere passata per riferimento`);
            v.init = true;
          } else assignable(p.type.base, at[i], n.args[i], `Parametro ${p.name} di ${n.f}`);
        });
        f.used = true;
        return f.type.base;
      }
      const v = lookup(n.f);
      if (v) cerr(n, `«${n.f}» è una variabile, non una funzione`);
      if (BUILT[n.f] && BUILT[n.f].kind === 'fn') {
        const b = resolveBuiltin(n);
        n.builtin = n.f;
        return b.sig(at, n);
      }
      if (n.f === 'main') cerr(n, 'main non si chiama da sola: parte automaticamente');
      const later = prog.funcs.find(f => f.name === n.f);
      if (later) cerr(n, `La funzione «${n.f}» è usata prima di essere dichiarata`, `In C++ una funzione va scritta (o dichiarata con il prototipo) sopra il punto in cui la usi. Sposta ${n.f} sopra main.`);
      const s = near(n.f, [...Object.keys(BUILT), ...funcs.keys()]);
      cerr(n, `La funzione «${n.f}» non esiste`, s ? `Forse intendevi «${s}»?` : '');
    }

    function declare(name, info, n) {
      if (scope.vars.has(name)) {
        const o = scope.vars.get(name);
        cerr(n, `«${name}» è già stata dichiarata alla riga ${o.line}`, `Per cambiarle valore non serve ripetere il tipo: scrivi solo ${name} = nuovoValore;`);
      }
      if (BUILT[name] && ['cout', 'cin', 'endl'].includes(name)) cerr(n, `«${name}» è già un nome del C++: scegline un altro`);
      scope.vars.set(name, info);
      decls.push(Object.assign({ name }, info));
    }
    function chkDecl(s, isGlobal) {
      const base = s.type.base;
      if (base === 'void') cerr(s.type, 'Una variabile non può essere di tipo void', 'void si usa solo per le funzioni che non restituiscono niente.');
      if (s.type.std && !hasH(['iostream', 'string'])) {}
      if (base === 'string' && !s.type.std && !prog.usingStd && !prog.usingNames.has('string')) cerr(s.type, '«string» non è riconosciuto: manca using namespace std;', 'Scrivi using namespace std; sotto gli #include, oppure std::string.');
      for (const d of s.decls) {
        let t = base;
        if (d.init) {
          const it = ty(d.init);
          if (base === 'auto') t = it === 'cstr' ? 'string' : it;
          else assignable(base, it, d.init, `Valore iniziale di «${d.name}»`);
          if (d.brace && base === 'int' && it === 'double') cerr(d.init, `Con le graffe { } non puoi mettere un numero decimale in un int`, 'Usa un numero intero, oppure dichiara la variabile double.');
        } else {
          if (base === 'auto') cerr(d, `Con auto serve un valore iniziale: auto ${d.name} = ...;`);
          if (s.type.isConst) cerr(d, `La costante «${d.name}» deve ricevere subito un valore`, `Scrivi: const ${base} ${d.name} = valore;`);
          if (s.type.ref) cerr(d, 'Un riferimento deve essere collegato subito a una variabile');
        }
        if (s.type.ref) {
          if (!d.init || d.init.k !== 'name') cerr(d, 'Un riferimento (&) deve essere collegato a una variabile');
        }
        d.t = t;
        declare(d.name, { type: t, isConst: s.type.isConst, line: d.line, init: !!d.init || base === 'string' || isGlobal, global: isGlobal }, d);
      }
    }
    function chkStmt(s) {
      switch (s.k) {
        case 'block': push(); s.stmts.forEach(chkStmt); pop(); return;
        case 'empty': return;
        case 'decl': chkDecl(s, false); return;
        case 'expr': {
          const t = ty(s.e);
          const e = s.e;
          if (e.k === 'bin' && ['==', '<', '>', '!=', '<=', '>='].includes(e.op)) warnings.push({ line: s.line, msg: `Questo confronto (${e.op}) non fa niente da solo`, tip: e.op === '==' ? 'Per dare un valore a una variabile usa un solo =.' : 'Un confronto si usa dentro un if o un ciclo.' });
          if (e.k === 'name' && e.ref) warnings.push({ line: s.line, msg: `L'istruzione «${e.name};» non fa nulla`, tip: 'Forse volevi stamparla? cout << ' + e.name + ';' });
          if ((e.k === 'bin' && e.op === '<<' && e.a.k === 'name' && e.a.name === 'cout' && false)) { }
          return;
        }
        case 'if': condType(ty(s.c), s.c, 'if'); push(); chkStmt(s.a); pop(); if (s.b) { push(); chkStmt(s.b); pop(); } return;
        case 'while': condType(ty(s.c), s.c, 'while'); loopDepth++; push(); chkStmt(s.body); pop(); loopDepth--; return;
        case 'do': loopDepth++; push(); chkStmt(s.body); pop(); loopDepth--; condType(ty(s.c), s.c, 'while'); return;
        case 'for':
          push();
          if (s.init) chkStmt(s.init);
          if (s.c) condType(ty(s.c), s.c, 'for');
          if (s.step) ty(s.step);
          loopDepth++; push(); chkStmt(s.body); pop(); loopDepth--;
          pop(); return;
        case 'switch': {
          const t = ty(s.c);
          if (!(t === 'int' || t === 'char' || t === 'bool')) cerr(s.c, 'switch funziona solo con numeri interi e caratteri', t === 'string' || t === 'cstr' ? 'Con i testi usa una catena di if / else if.' : 'Con i numeri decimali usa if / else if.');
          const seen = new Map();
          for (const lb of s.labels) {
            if (lb.def) continue;
            const v = constVal(lb.v);
            if (v === null) cerr(lb.v, 'Dopo case serve un valore fisso (un numero o un carattere)', "Esempio: case 1: oppure case 'a':");
            if (seen.has(v)) cerr(lb.v, `Il caso ${lb.v.k === 'chr' ? "'" + String.fromCharCode(v) + "'" : v} è ripetuto (c'è già alla riga ${seen.get(v)})`);
            seen.set(v, lb.line); lb.val = v;
          }
          switchDepth++; push(); s.items.forEach(chkStmt); pop(); switchDepth--;
          return;
        }
        case 'break': if (!loopDepth && !switchDepth) cerr(s, 'break si può usare solo dentro un ciclo o uno switch'); return;
        case 'continue': if (!loopDepth) cerr(s, 'continue si può usare solo dentro un ciclo'); return;
        case 'return': {
          const rt = curFunc.type.base;
          if (s.e) {
            const t = ty(s.e);
            if (rt === 'void') cerr(s, `La funzione ${curFunc.name} è void: return non deve restituire un valore`, 'Scrivi solo return;');
            assignable(rt, t, s.e, `Valore restituito da ${curFunc.name}`);
          } else if (rt !== 'void') cerr(s, `La funzione ${curFunc.name} deve restituire un valore di tipo ${rt}`, curFunc.name === 'main' ? 'In main scrivi return 0;' : `Scrivi return seguito da un valore ${rt}.`);
          return;
        }
      }
    }
    function constVal(n) {
      if (n.k === 'num' && !n.isF) return n.v;
      if (n.k === 'chr') return n.v;
      if (n.k === 'bool') return n.v;
      if (n.k === 'un' && n.op === '-' && n.a.k === 'num' && !n.a.isF) return -n.a.v;
      if (n.k === 'name') { const v = lookup(n.name); if (v && v.isConst && v.cval !== undefined) return v.cval; }
      return null;
    }

    // globali
    push();
    const globalScope = scope;
    for (const g of prog.globals) {
      chkDecl(g, true);
      for (const d of g.decls) if (g.type.isConst && d.init) { const cv = constVal(d.init); if (cv !== null) scope.vars.get(d.name).cval = cv; }
    }
    // funzioni (in ordine: una funzione è visibile dopo la sua dichiarazione)
    const order = [];
    for (const f of prog.funcs) {
      if (f.name === 'main') {
        if (f.type.base !== 'int') cerr(f, 'main deve restituire int', 'Scrivi int main() e non ' + f.type.base + ' main().');
        if (f.params.length) cerr(f, 'In questo corso main si scrive senza parametri: int main()');
      }
      const ex = funcs.get(f.name);
      if (ex) {
        if (ex.k === 'func' && f.k === 'func') cerr(f, `La funzione ${f.name} è già stata scritta alla riga ${ex.line}`, f.name === 'main' ? 'In un programma c\'è un solo main.' : 'Ogni funzione si scrive una volta sola.');
        if (f.k === 'func') { f.proto = ex; funcs.set(f.name, f); }
      } else funcs.set(f.name, f);
      if (f.k === 'func') {
        curFunc = f;
        push();
        f.params.forEach(p => { if (!p.name) cerr(p, 'Ogni parametro deve avere un nome'); declare(p.name, { type: p.type.base, isConst: p.type.isConst, line: p.line, init: true, isRef: p.type.ref }, p); });
        f.body.stmts.forEach(chkStmt);
        pop();
        curFunc = null;
      }
    }
    const main = funcs.get('main');
    if (!main || main.k !== 'func') throw new CErr(1, 1, 'Manca la funzione main', 'Ogni programma C++ parte da int main() { ... }. Scrivila sotto gli #include.');
    for (const f of funcs.values()) if (f.k === 'proto' && f.used) cerr(f, `La funzione ${f.name} è dichiarata ma non è mai stata scritta`);
    pop();
    return { decls, funcs };
  }

  /* ---------- formattazione output ---------- */
  function fmtD(x, st) {
    if (Number.isNaN(x)) return 'nan';
    if (!Number.isFinite(x)) return x < 0 ? '-inf' : 'inf';
    if (st.fixed) return x.toFixed(Math.min(st.prec, 100));
    const P = st.prec === 0 ? 1 : st.prec;
    if (x === 0) return Object.is(x, -0) ? '-0' : '0';
    let s = x.toExponential(P - 1);
    let [m, e] = s.split('e'); let ex = parseInt(e, 10);
    if (ex < -4 || ex >= P) {
      if (m.includes('.')) m = m.replace(/0+$/, '').replace(/\.$/, '');
      return m + 'e' + (ex < 0 ? '-' : '+') + String(Math.abs(ex)).padStart(2, '0');
    }
    s = x.toFixed(Math.max(0, P - 1 - ex));
    if (s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, '');
    return s;
  }
  const chrS = v => String.fromCharCode(((v % 256) + 256) % 256);
  function toCharV(v) { let c = Math.trunc(v) & 255; if (c > 127 && c < 160) c -= 256; return c; }
  function conv(v, from, to) {
    if (to === from) return v;
    switch (to) {
      case 'int': return from === 'double' ? (Number.isFinite(v) ? (Math.trunc(v) | 0) : -2147483648) : v | 0;
      case 'double': return +v;
      case 'char': return toCharV(v);
      case 'bool': return v ? 1 : 0;
      case 'string': return from === 'char' ? chrS(v) : String(v);
    }
    return v;
  }

  /* ---------- esecuzione ---------- */
  class Sig { constructor(k, v) { this.k = k; this.v = v; } }
  const BRK = new Sig('b'), CNT = new Sig('c');

  function* execProgram(prog, info, io) {
    /* Modalità «passo passo»: prima di ogni istruzione il generatore si ferma e consegna
       la riga e una fotografia delle variabili visibili (la «memoria»). */
    const TR = !!io.trace;
    const callStack = ['main'];
    const showV = c => {
      if (!c.init) return '?';
      switch (c.t) {
        case 'double': return fmtD(c.v, { fixed: false, prec: 6 });
        case 'char': return "'" + (c.v === 10 ? '\\n' : c.v === 9 ? '\\t' : chrS(c.v)) + "'";
        case 'bool': return c.v ? 'true' : 'false';
        case 'string': { const t = JSON.stringify(String(c.v)); return t.length > 60 ? t.slice(0, 57) + '…"' : t; }
        default: return String(c.v);
      }
    };
    function snap(env) {
      const chain = []; for (let e = env; e; e = e.parent) chain.unshift(e);
      const byName = new Map();
      chain.forEach((e, depth) => { for (const [name, c] of e.vars) byName.set(name, { name, t: c.t, v: showV(c), init: !!c.init, g: e === globals, d: depth }); });
      return [...byName.values()];
    }
    const trace = (line, env, extra) => Object.assign({ trace: true, line, vars: snap(env), fn: callStack[callStack.length - 1], depth: callStack.length }, extra || {});
    let ops = 0;
    const LIMIT = io.limit || 3e6;
    let depth = 0;
    let seed = 1;
    const rnd = () => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return seed % 32768; };
    const st = { fixed: false, prec: 6, boolalpha: false, width: 0, left: false, fill: ' ' };
    const warnedUninit = new Set();
    const inp = { buf: '', pos: 0, fail: false, eof: false };
    const out = s => {
      if (st.width && s.length < st.width) { const pad = st.fill.repeat(st.width - s.length); s = st.left ? s + pad : pad + s; }
      st.width = 0; io.out(s);
    };
    function* needInput() {
      if (io.interactive) {
        const got = yield { need: 'input' };
        if (got === null || got === undefined) { inp.eof = true; return false; }
        inp.buf = inp.buf.slice(inp.pos) + got; inp.pos = 0; return true;
      }
      if (io.inputs && io.inputs.length) { inp.buf = inp.buf.slice(inp.pos) + io.inputs.shift() + '\n'; inp.pos = 0; return true; }
      inp.eof = true; return false;
    }
    function* skipWs() {
      for (;;) {
        while (inp.pos < inp.buf.length && /\s/.test(inp.buf[inp.pos])) inp.pos++;
        if (inp.pos < inp.buf.length) return true;
        if (inp.eof || !(yield* needInput())) return false;
      }
    }
    function* readVal(t, ref, line) {
      if (inp.fail) return;
      if (!(yield* skipWs())) { inp.fail = true; if (t !== 'string') ref.set(t === 'double' ? 0 : 0); return; }
      const rest = inp.buf.slice(inp.pos);
      let m;
      if (t === 'int' || t === 'bool') {
        m = /^[+-]?\d+/.exec(rest);
        if (!m) { inp.fail = true; ref.set(0); io.warn({ line, msg: 'cin aspettava un numero intero ma ha ricevuto «' + rest.split(/\s/)[0] + '»', tip: 'Quando cin non riesce a leggere, la variabile vale 0 e le letture successive vengono saltate.' }); return; }
        inp.pos += m[0].length;
        let v = parseInt(m[0], 10);
        if (t === 'bool') v = v ? 1 : 0;
        else if (v > 2147483647 || v < -2147483648) { inp.fail = true; v = v > 0 ? 2147483647 : -2147483648; }
        ref.set(v);
      } else if (t === 'double') {
        m = /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/.exec(rest);
        if (!m) {
          inp.fail = true; ref.set(0);
          io.warn({ line, msg: 'cin aspettava un numero ma ha ricevuto «' + rest.split(/\s/)[0] + '»', tip: rest[0] === ',' ? 'I decimali si scrivono con il punto: 3.5' : 'Quando cin non riesce a leggere, la variabile vale 0.' });
          return;
        }
        inp.pos += m[0].length; ref.set(parseFloat(m[0]));
        if (inp.buf[inp.pos] === ',' && /\d/.test(inp.buf[inp.pos + 1] || '')) io.warn({ line, msg: 'Hai scritto un numero con la virgola: cin ha letto solo la parte prima della virgola', tip: 'Quando il programma chiede un numero decimale, usa il punto: 3.5' });
      } else if (t === 'char') {
        ref.set(inp.buf.charCodeAt(inp.pos)); inp.pos++;
      } else if (t === 'string') {
        m = /^\S+/.exec(rest); inp.pos += m[0].length; ref.set(m[0]);
      }
    }
    function* getline(ref, delim) {
      if (inp.fail) return;
      let s = '';
      for (;;) {
        const k = inp.buf.indexOf(delim, inp.pos);
        if (k >= 0) { s += inp.buf.slice(inp.pos, k); inp.pos = k + 1; ref.set(s); return; }
        s += inp.buf.slice(inp.pos); inp.pos = inp.buf.length;
        if (inp.eof || !(yield* needInput())) { if (!s.length) inp.fail = true; ref.set(s); return; }
      }
    }
    function* ignore(n, delim) {
      for (let k = 0; k < n; k++) {
        if (inp.pos >= inp.buf.length) { if (inp.eof || !(yield* needInput())) return; }
        const c = inp.buf[inp.pos++];
        if (c === delim) return;
      }
    }

    const globals = { vars: new Map(), parent: null };
    const mk = (t, v, init) => ({ t, v, init });
    function find(env, name) { for (let e = env; e; e = e.parent) { const c = e.vars.get(name); if (c) return c; } return null; }
    const defVal = t => t === 'string' ? '' : 0;

    function printVal(v, t) {
      switch (t) {
        case 'int': return out(String(v));
        case 'double': return out(fmtD(v, st));
        case 'char': return out(chrS(v));
        case 'bool': return out(st.boolalpha ? (v ? 'true' : 'false') : (v ? '1' : '0'));
        default: return out(String(v));
      }
    }
    const tick = function* (line) {
      ops++;
      if (ops > LIMIT) throw new RErr(line, 'Il programma sta lavorando da troppo tempo e l\'ho fermato', 'Probabilmente c\'è un ciclo infinito: controlla che la condizione del ciclo prima o poi diventi falsa (per esempio che la variabile venga aumentata o diminuita).');
      if ((ops & 4095) === 0) yield { tick: true };
    };

    function ref(n, env) {
      if (n.k === 'name') {
        const c = find(env, n.name);
        return { get: () => c.v, set: v => { c.v = v; c.init = true; }, cell: c };
      }
      if (n.k === 'idx') return null; // gestito da refIdx (serve generatore)
      throw new RErr(n.line, 'Riferimento non valido');
    }
    function* lref(n, env) {
      if (n.k === 'idx') {
        if (n.a.k !== 'name') {
          const sv = yield* ev(n.a, env); const i0 = yield* ev(n.i, env);
          if (i0 < 0 || i0 >= sv.length) throw new RErr(n.line, `Posizione ${i0} fuori dal testo`, 'Le posizioni partono da 0.');
          return { get: () => toCharV(sv.charCodeAt(i0)), set: () => {}, cell: null };
        }
        const c = (yield* lref(n.a, env)).cell;
        const i = yield* ev(n.i, env);
        const chk = () => { if (i < 0 || i >= c.v.length) throw new RErr(n.line, `Posizione ${i} fuori dal testo (il testo ha ${c.v.length} caratteri, posizioni da 0 a ${c.v.length - 1})`, 'Le posizioni di una string partono da 0 e arrivano a length() - 1.'); };
        return { get: () => { chk(); return toCharV(c.v.charCodeAt(i)); }, set: v => { chk(); c.v = c.v.slice(0, i) + chrS(v) + c.v.slice(i + 1); }, cell: c };
      }
      return ref(n, env);
    }
    function readCell(n, c) {
      if (!c.init && !warnedUninit.has(c)) {
        warnedUninit.add(c);
        io.warn({ line: n.line, msg: `«${n.name}» è usata prima di avere un valore`, tip: `In un vero programma conterrebbe un numero casuale. Dai sempre un valore iniziale: ${c.t} ${n.name} = 0;` });
      }
      return c.v;
    }
    function arith(op, a, b, t, n) {
      if (t === 'double') {
        switch (op) { case '+': return a + b; case '-': return a - b; case '*': return a * b; case '/': return a / b; }
      }
      switch (op) {
        case '+': return (a + b) | 0;
        case '-': return (a - b) | 0;
        case '*': return Math.imul(a, b);
        case '/': if (b === 0) throw new RErr(n.line, 'Divisione per zero', 'Non si può dividere un intero per 0: il programma si blocca. Controlla il divisore con un if prima di dividere.'); return (a / b) | 0;
        case '%': if (b === 0) throw new RErr(n.line, 'Resto di una divisione per zero', 'Con % il secondo numero non può essere 0.'); return a % b;
      }
    }
    function* ev(n, env) {
      switch (n.k) {
        case 'num': return n.v;
        case 'str': return n.v;
        case 'chr': return n.v;
        case 'bool': return n.v;
        case 'name': {
          if (n.builtin) {
            switch (n.name) {
              case 'cout': case 'cerr': return 'OUT';
              case 'cin': return 'IN';
              case 'npos': return -1;
              case 'RAND_MAX': return 32767;
              case 'INT_MAX': return 2147483647;
              case 'INT_MIN': return -2147483648;
              case 'M_PI': return Math.PI;
              default: return { manip: n.name };
            }
          }
          const c = find(env, n.name);
          return readCell(n, c);
        }
        case 'un': {
          const v = yield* ev(n.a, env);
          if (n.op === '!') return v ? 0 : 1;
          if (n.op === '-') return n.t === 'double' ? -v : (-v) | 0;
          return v;
        }
        case 'pre': case 'post': {
          const r = yield* lref(n.a, env);
          if (n.a.k === 'name') readCell(n.a, r.cell);
          const old = r.get();
          let nv = n.op === '++' ? old + 1 : old - 1;
          nv = conv(n.t === 'double' ? nv : nv | 0, n.t === 'double' ? 'double' : 'int', n.t);
          r.set(nv);
          return n.k === 'pre' ? nv : old;
        }
        case 'cast': { const v = yield* ev(n.a, env); return conv(v, n.a.t, n.to); }
        case 'cond': { const c = yield* ev(n.c, env); return c ? conv(yield* ev(n.a, env), n.a.t, n.t) : conv(yield* ev(n.b, env), n.b.t, n.t); }
        case 'asg': {
          const r = yield* lref(n.a, env);
          const lt = n.a.t;
          let rv = yield* ev(n.b, env);
          if (n.op === '=') { r.set(conv(rv, n.b.t, lt)); return r.get(); }
          if (n.a.k === 'name') readCell(n.a, r.cell);
          const cur = r.get();
          if (lt === 'string') { r.set(cur + (n.b.t === 'char' ? chrS(rv) : rv)); return r.get(); }
          const op = n.op[0];
          const ct = lt === 'double' || n.b.t === 'double' ? 'double' : 'int';
          const res = arith(op, cur, rv, ct, n);
          r.set(conv(res, ct, lt)); return r.get();
        }
        case 'bin': return yield* evBin(n, env);
        case 'call': return yield* evCall(n, env);
        case 'mcall': return yield* evM(n, env);
        case 'idx': { const r = yield* lref(n, env); return r.get(); }
      }
      throw new RErr(n.line, 'Espressione non eseguibile');
    }
    function* evBin(n, env) {
      const op = n.op;
      if (op === '<<' && n.a.t === 'ostream') {
        yield* ev(n.a, env);
        const v = yield* ev(n.b, env);
        const t = n.b.t;
        if (t === 'manip') {
          const m = v.manip;
          switch (m) {
            case 'endl': out('\n'); break;
            case 'fixed': st.fixed = true; break;
            case 'boolalpha': st.boolalpha = true; break;
            case 'noboolalpha': st.boolalpha = false; break;
            case 'left': st.left = true; break;
            case 'right': st.left = false; break;
            case 'setprecision': st.prec = Math.max(0, v.arg | 0); break;
            case 'setw': st.width = Math.max(0, v.arg | 0); break;
            case 'setfill': st.fill = chrS(v.arg); break;
          }
        } else printVal(v, t);
        return 'OUT';
      }
      if (op === '>>' && n.a.t === 'istream') {
        yield* ev(n.a, env);
        const r = yield* lref(n.b, env);
        yield* readVal(n.b.t, r, n.line);
        return 'IN';
      }
      if (op === '&&') { const a = yield* ev(n.a, env); if (!truthy(a, n.a.t)) return 0; return truthy(yield* ev(n.b, env), n.b.t) ? 1 : 0; }
      if (op === '||') { const a = yield* ev(n.a, env); if (truthy(a, n.a.t)) return 1; return truthy(yield* ev(n.b, env), n.b.t) ? 1 : 0; }
      let a = yield* ev(n.a, env), b = yield* ev(n.b, env);
      const at = n.a.t, bt = n.b.t;
      if (n.t === 'string') return (at === 'char' ? chrS(a) : a) + (bt === 'char' ? chrS(b) : b);
      if (n.t === 'bool') {
        switch (op) { case '==': return a === b ? 1 : 0; case '!=': return a !== b ? 1 : 0; case '<': return a < b ? 1 : 0; case '>': return a > b ? 1 : 0; case '<=': return a <= b ? 1 : 0; case '>=': return a >= b ? 1 : 0; }
      }
      if (op === '<<') return (a << b) | 0;
      if (op === '>>') return a >> b;
      return arith(op, a, b, n.t, n);
    }
    const truthy = (v, t) => t === 'istream' ? !inp.fail : !!v;
    function* evCall(n, env) {
      if (n.builtin) {
        const A = [];
        if (n.f === 'getline') {
          yield* ev(n.args[0], env);
          const r = yield* lref(n.args[1], env);
          let d = '\n';
          if (n.args[2]) d = chrS(yield* ev(n.args[2], env));
          yield* getline(r, d);
          return 'IN';
        }
        if (n.f === 'swap') {
          const r1 = yield* lref(n.args[0], env), r2 = yield* lref(n.args[1], env);
          const t = r1.get(); r1.set(r2.get()); r2.set(t); return 0;
        }
        for (const a of n.args) A.push(yield* ev(a, env));
        const x = A[0];
        switch (n.f) {
          case 'sqrt': return Math.sqrt(x); case 'cbrt': return Math.cbrt(x);
          case 'sin': return Math.sin(x); case 'cos': return Math.cos(x); case 'tan': return Math.tan(x);
          case 'log': return Math.log(x); case 'log10': return Math.log10(x); case 'exp': return Math.exp(x);
          case 'floor': return Math.floor(x); case 'ceil': return Math.ceil(x); case 'trunc': return Math.trunc(x);
          case 'round': return x < 0 ? -Math.round(-x) : Math.round(x);
          case 'fabs': return Math.abs(x);
          case 'abs': return n.t === 'double' ? Math.abs(x) : Math.abs(x) | 0;
          case 'pow': return Math.pow(A[0], A[1]);
          case 'max': return n.t === 'string' ? (A[0] < A[1] ? A[1] : A[0]) : Math.max(A[0], A[1]);
          case 'min': return n.t === 'string' ? (A[1] < A[0] ? A[1] : A[0]) : Math.min(A[0], A[1]);
          case 'to_string': return n.args[0].t === 'double' ? x.toFixed(6) : n.args[0].t === 'char' ? String(x) : String(x);
          case 'stoi': { const m = /^\s*[+-]?\d+/.exec(x); if (!m) throw new RErr(n.line, `stoi: il testo «${x}» non contiene un numero intero`, 'stoi funziona solo con testi che iniziano con delle cifre, per esempio "42".'); return parseInt(m[0], 10) | 0; }
          case 'stod': { const m = /^\s*[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/.exec(x); if (!m) throw new RErr(n.line, `stod: il testo «${x}» non contiene un numero`); return parseFloat(m[0]); }
          case 'rand': return rnd();
          case 'srand': seed = (x >>> 0) || 1; return 0;
          case 'time': return Math.floor(Date.now() / 1000) | 0;
          case 'toupper': return (x >= 97 && x <= 122) ? x - 32 : x;
          case 'tolower': return (x >= 65 && x <= 90) ? x + 32 : x;
          case 'isdigit': return x >= 48 && x <= 57 ? 1 : 0;
          case 'isalpha': return /[A-Za-z]/.test(chrS(x)) ? 1 : 0;
          case 'isalnum': return /[A-Za-z0-9]/.test(chrS(x)) ? 1 : 0;
          case 'isupper': return x >= 65 && x <= 90 ? 1 : 0;
          case 'islower': return x >= 97 && x <= 122 ? 1 : 0;
          case 'isspace': return /\s/.test(chrS(x)) ? 1 : 0;
          case 'setprecision': case 'setw': case 'setfill': return { manip: n.f, arg: x };
        }
        throw new RErr(n.line, 'Funzione non disponibile: ' + n.f);
      }
      const f = n.fn.k === 'func' ? n.fn : null;
      const env2 = { vars: new Map(), parent: globals };
      for (let i = 0; i < f.params.length; i++) {
        const p = f.params[i];
        if (p.type.ref) { env2.vars.set(p.name, (yield* lref(n.args[i], env)).cell); }
        else { const v = yield* ev(n.args[i], env); env2.vars.set(p.name, mk(p.type.base, conv(v, n.args[i].t, p.type.base), true)); }
      }
      depth++; callStack.push(f.name);
      if (depth > 3000) throw new RErr(n.line, 'Troppe chiamate di funzione una dentro l\'altra', 'Se la funzione chiama sé stessa (ricorsione), controlla che ci sia un caso in cui si ferma.');
      const r = yield* execBlock(f.body.stmts, env2);
      depth--; callStack.pop();
      if (r instanceof Sig && r.k === 'r') return conv(r.v, r.t, f.type.base);
      if (f.type.base !== 'void') { io.warn({ line: f.endLine, msg: `La funzione ${f.name} è finita senza return`, tip: `Ogni funzione ${f.type.base} deve terminare con return valore;` }); return defVal(f.type.base); }
      return 0;
    }
    function* evM(n, env) {
      if (n.obj.t === 'istream') {
        const A = []; for (const a of n.args) A.push(yield* ev(a, env));
        switch (n.m) {
          case 'ignore': yield* ignore(A.length ? A[0] : 1, A.length > 1 ? chrS(A[1]) : null); return 0;
          case 'fail': return inp.fail ? 1 : 0;
          case 'good': return inp.fail ? 0 : 1;
          case 'eof': return inp.eof && inp.pos >= inp.buf.length ? 1 : 0;
          case 'clear': inp.fail = false; return 0;
          case 'get': { if (inp.pos >= inp.buf.length && !(yield* needInput())) { inp.fail = true; return -1; } return inp.buf.charCodeAt(inp.pos++); }
        }
      }
      if (n.obj.t === 'ostream') { if (n.m === 'precision') { const old = st.prec; if (n.args.length) st.prec = (yield* ev(n.args[0], env)) | 0; return old; } return 0; }
      const isMut = ['push_back', 'pop_back', 'clear', 'append', 'erase', 'insert'].includes(n.m);
      let c = null, s;
      if (isMut || n.obj.k === 'name') { c = (yield* lref(n.obj, env)).cell; s = c.v; }
      else s = yield* ev(n.obj, env);
      const A = []; for (const a of n.args) A.push(yield* ev(a, env));
      const L = s.length;
      const oor = (what) => { throw new RErr(n.line, `${what}: posizione fuori dal testo (il testo ha ${L} caratteri)`, 'Le posizioni partono da 0 e arrivano a length() - 1.'); };
      switch (n.m) {
        case 'length': case 'size': return L;
        case 'empty': return L === 0 ? 1 : 0;
        case 'substr': { const a = A[0]; if (a < 0 || a > L) oor('substr'); return A.length > 1 ? s.substr(a, Math.max(0, A[1])) : s.slice(a); }
        case 'at': if (A[0] < 0 || A[0] >= L) oor('at'); return toCharV(s.charCodeAt(A[0]));
        case 'front': if (!L) oor('front'); return toCharV(s.charCodeAt(0));
        case 'back': if (!L) oor('back'); return toCharV(s.charCodeAt(L - 1));
        case 'find': { const what = n.args[0].t === 'char' ? chrS(A[0]) : A[0]; return s.indexOf(what, A[1] || 0); }
        case 'push_back': c.v = s + chrS(A[0]); return 0;
        case 'pop_back': if (!L) oor('pop_back'); c.v = s.slice(0, -1); return 0;
        case 'clear': c.v = ''; return 0;
        case 'append': c.v = s + (n.args[0].t === 'char' ? chrS(A[0]) : A[0]); return c.v;
        case 'erase': { const a = A.length ? A[0] : 0; if (a > L) oor('erase'); c.v = A.length > 1 ? s.slice(0, a) + s.slice(a + A[1]) : s.slice(0, a); return c.v; }
        case 'insert': { if (A[0] > L) oor('insert'); c.v = s.slice(0, A[0]) + (n.args[1].t === 'char' ? chrS(A[1]) : A[1]) + s.slice(A[0]); return c.v; }
      }
      throw new RErr(n.line, 'Metodo non disponibile');
    }

    function* execBlock(stmts, env) {
      for (const s of stmts) {
        const r = yield* exec(s, env);
        if (r) return r;
      }
      return null;
    }
    function* exec(s, env, quiet) {
      yield* tick(s.line);
      if (TR && !quiet && s.k !== 'block' && s.k !== 'empty' && s.k !== 'while' && s.k !== 'for' && s.k !== 'do') yield trace(s.line, env);
      switch (s.k) {
        case 'block': return yield* execBlock(s.stmts, { vars: new Map(), parent: env });
        case 'empty': return null;
        case 'decl': {
          for (const d of s.decls) {
            const t = d.t;
            if (s.type.ref) { env.vars.set(d.name, (yield* lref(d.init, env)).cell); continue; }
            let v = defVal(t), init = t === 'string';
            if (d.init) { v = conv(yield* ev(d.init, env), d.init.t, t); init = true; }
            else if (d.brace) { init = true; }
            env.vars.set(d.name, mk(t, v, init));
          }
          return null;
        }
        case 'expr': yield* ev(s.e, env); return null;
        case 'if': {
          const c = yield* ev(s.c, env);
          if (truthy(c, s.c.t)) return yield* exec(s.a, { vars: new Map(), parent: env });
          if (s.b) return yield* exec(s.b, { vars: new Map(), parent: env });
          return null;
        }
        case 'while':
          for (;;) {
            yield* tick(s.line);
            if (TR) yield trace(s.line, env, { loop: 'while' });
            if (!truthy(yield* ev(s.c, env), s.c.t)) return null;
            const r = yield* exec(s.body, { vars: new Map(), parent: env });
            if (r === BRK) return null;
            if (r && r !== CNT) return r;
          }
        case 'do':
          for (;;) {
            yield* tick(s.line);
            const r = yield* exec(s.body, { vars: new Map(), parent: env });
            if (r === BRK) return null;
            if (r && r !== CNT) return r;
            if (TR) yield trace(s.cline || s.line, env, { loop: 'do' });
            if (!truthy(yield* ev(s.c, env), s.c.t)) return null;
          }
        case 'for': {
          const fe = { vars: new Map(), parent: env };
          if (s.init) yield* exec(s.init, fe, true);
          for (;;) {
            yield* tick(s.line);
            if (TR) yield trace(s.line, fe, { loop: 'for' });
            if (s.c && !truthy(yield* ev(s.c, fe), s.c.t)) return null;
            const r = yield* exec(s.body, { vars: new Map(), parent: fe });
            if (r === BRK) return null;
            if (r && r !== CNT) return r;
            if (s.step) yield* ev(s.step, fe);
          }
        }
        case 'switch': {
          const v = yield* ev(s.c, env);
          let start = -1;
          for (const lb of s.labels) if (!lb.def && lb.val === v) { start = lb.idx; break; }
          if (start < 0) { const d = s.labels.find(l => l.def); if (!d) return null; start = d.idx; }
          const se = { vars: new Map(), parent: env };
          for (let i = start; i < s.items.length; i++) {
            const r = yield* exec(s.items[i], se);
            if (r === BRK) return null;
            if (r) return r;
          }
          return null;
        }
        case 'break': return BRK;
        case 'continue': return CNT;
        case 'return': {
          if (!s.e) return new Sig('r', 0);
          const v = yield* ev(s.e, env);
          const sg = new Sig('r', v); sg.t = s.e.t; return sg;
        }
      }
      throw new RErr(s.line, 'Istruzione non eseguibile');
    }

    // inizializza globali
    for (const g of prog.globals) for (const d of g.decls) {
      let v = defVal(d.t);
      if (d.init) v = conv(yield* ev(d.init, globals), d.init.t, d.t);
      globals.vars.set(d.name, mk(d.t, v, true));
    }
    const main = info.funcs.get('main');
    const menv = { vars: new Map(), parent: globals };
    const r = yield* execBlock(main.body.stmts, menv);
    if (TR) yield trace(main.endLine, menv, { end: true });
    return r && r.k === 'r' ? r.v | 0 : 0;
  }

  /* ---------- API ---------- */
  function compile(src) {
    try {
      const prog = parse(src);
      const info = check(prog);
      return { ok: true, prog, info, warnings: prog.warnings };
    } catch (e) {
      if (e instanceof CErr) return { ok: false, error: { line: e.line, col: e.col, msg: e.message, tip: e.tip } };
      return { ok: false, error: { line: 1, col: 1, msg: 'Errore interno del compilatore: ' + e.message, tip: '' }, internal: e };
    }
  }
  function start(c, opts) {
    const gen = execProgram(c.prog, c.info, opts);
    return gen;
  }
  // esecuzione sincrona (per i controlli del tutor)
  function runSync(src, inputs, limit) {
    const c = typeof src === 'string' ? compile(src) : src;
    if (!c.ok) return { ok: false, compileError: c.error, out: '' };
    let out = ''; const warns = [];
    const gen = execProgram(c.prog, c.info, { out: s => { out += s; }, warn: w => warns.push(w), interactive: false, inputs: (inputs || []).slice(), limit: limit || 2e5 });
    try {
      let r = gen.next();
      while (!r.done) r = gen.next();
      return { ok: true, out, exit: r.value, warns };
    } catch (e) {
      if (e instanceof RErr) return { ok: false, runError: { line: e.line, msg: e.message, tip: e.tip }, out, warns };
      return { ok: false, runError: { line: 0, msg: 'Errore interno: ' + e.message, tip: '' }, out, warns, internal: e };
    }
  }
  function tokens(src) { try { return lex(src); } catch (e) { return null; } }
  return { compile, start, runSync, tokens, RErr, CErr, fmtD };
})();
if (typeof module !== 'undefined') module.exports = CPP;
