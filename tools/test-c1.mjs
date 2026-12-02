#!/usr/bin/env node
// Corso 1: ogni passo guidato deve essere risolvibile con la sua soluzione («Fallo per me»),
// e l'interprete non deve mai andare in errore interno, qualunque cosa scriva lo studente.
//   node tools/test-c1.mjs          → passi + interprete + fuzz
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ctx = {}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/interpreter.js'), 'utf8') + ';this.CPP=CPP;', ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/content/c1.js'), 'utf8') + ';this.LESSONS=LESSONS;', ctx);
const { CPP, LESSONS } = ctx;
const norm = s => String(s).replace(/[ \t]+\n/g, '\n').replace(/\s+$/, '');
let fail = 0, n = 0;
const bad = (...a) => { fail++; console.log('✖', ...a); };

/* ---------- stesso oggetto Q che il tutor costruisce nel browser (js/app.js, mkQ) ---------- */
function mkQ(code, last) {
  const c = CPP.compile(code); const toks = CPP.tokens(code);
  const tk = k => k.k === 'pp' ? k.v.replace(/\s+/g, ' ').replace(/<\s+/, '<').replace(/\s+>/, '>') : k.k === 'str' ? JSON.stringify(k.v) : k.k === 'chr' ? "'" + JSON.stringify(String.fromCharCode(k.v)).slice(1, -1).replace(/'/g, "\\'") + "'" : k.k === 'num' ? (k.raw || String(k.v)) : k.v;
  const t = toks ? toks.filter(k => k.k !== 'eof').map(tk).join(' ') : code.replace(/\s+/g, ' ');
  const cache = {};
  const Q = { code, c, ok: c.ok, t, last,
    has: re => re.test(t), count: re => (t.match(new RegExp(re.source, 'g')) || []).length,
    run: (inputs = []) => { const k = JSON.stringify(inputs); return cache[k] || (cache[k] = c.ok ? CPP.runSync(c, inputs) : { ok: false, out: '' }); },
    out: (inputs = []) => { if (!c.ok) return null; const r = Q.run(inputs); return r.ok ? r.out : null; },
    decl: (nm, ty) => c.ok && c.info.decls.some(d => d.name === nm && (!ty || d.type === ty)) };
  return Q;
}
function traceRun(code, inputs) {
  const c = CPP.compile(code); if (!c.ok) return { ok: false };
  let out = '', steps = 0; const inp = inputs.slice();
  const g = CPP.start(c, { interactive: true, trace: true, limit: 2e5, out: s => { out += s; }, warn: () => {} });
  let r = g.next();
  try { while (!r.done) { if (r.value && r.value.trace) steps++; r = g.next(r.value && r.value.need ? (inp.length ? inp.shift() + '\n' : null) : undefined); } }
  catch (e) { return { ok: false, err: e.message, internal: !(e instanceof CPP.RErr) }; }
  return { ok: true, out, traced: steps > 0, inputs };
}

/* ---------- 1. passi guidati, ripassi e sfide ---------- */
for (const L of LESSONS) {
  let code = L.code !== undefined ? L.code : (L.parts[0].code || '');
  const items = [];
  L.parts.forEach((p, pi) => { items.push({ type: 'ex', code: p.code, pi }); (p.steps || []).forEach(s => items.push(Object.assign({ type: s.quiz ? 'quiz' : (s.run || s.trace) ? 'run' : 'code' }, s))); });
  if (L.sfida) items.push(Object.assign({ type: 'sfida' }, L.sfida));
  items.forEach((it, i) => {
    const tag = `${L.id}#${i} ${it.type}`;
    if (it.type === 'ex') { if (it.code !== undefined && i > 0) code = it.code; return; }
    n++;
    try {
      if (it.type === 'quiz') { const q = it.quiz; if (!(q.a >= 0 && q.a < q.opts.length)) bad(tag, 'risposta giusta fuori elenco'); return; }
      if (it.type === 'code') {
        if (it.sol === undefined) return bad(tag, 'manca la soluzione');
        code = typeof it.sol === 'function' ? it.sol(code) : it.sol;
        if (!it.check(mkQ(code))) bad(tag, 'la soluzione non supera il controllo');
        if (it.bad) it.bad(mkQ(code));
        return;
      }
      if (it.type === 'run') {
        if (it.sol) code = it.sol;
        const c = CPP.compile(code);
        if (it.expectError) return; // il passo chiede allo studente di introdurre un errore
        if (it.expectStop) { if (CPP.runSync(code, [], 1e5).ok) bad(tag, 'doveva essere un ciclo infinito'); return; }
        if (!c.ok) return bad(tag, 'il codice non compila: ' + c.error.msg);
        const last = it.trace ? Object.assign(traceRun(code, it.inputs || []), { code }) : (() => { const r = CPP.runSync(code, (it.inputs || []).slice()); return { ok: r.ok, out: r.out, inputs: it.inputs || [], code }; })();
        const ok = it.check ? it.check(mkQ(code, last)) : (it.trace ? last.ok && last.traced : last.ok);
        if (!ok) bad(tag, 'esecuzione non superata', JSON.stringify(last).slice(0, 200));
        return;
      }
      if (it.type === 'sfida') {
        if (it.code !== undefined) code = it.code;
        const test = src => { const Q = mkQ(src); if (!Q.ok) return 'non compila: ' + Q.c.error.msg; if (it.need) { const m = it.need(Q); if (m) return m; }
          for (const t of it.tests) { const r = t.patch ? CPP.runSync(t.patch(src), t.in || []) : Q.run(t.in || []); const o = r.ok ? r.out : null;
            const p = o !== null && (typeof t.out === 'function' ? t.out(o) : t.out instanceof RegExp ? t.out.test(o) : norm(o) === norm(t.out)); if (!p) return 'test ' + JSON.stringify(t.in || []) + ' → ' + JSON.stringify(o); }
          return null; };
        if (!test(code)) bad(tag, 'il codice di partenza supera già la sfida');
        const e = test(it.sol); if (e) bad(tag, 'soluzione: ' + e);
        code = it.sol;
      }
    } catch (e) { bad(tag, 'eccezione', e.message); }
  });
}
console.log(`${fail ? '✖' : '✓'} Corso 1: ${n - fail}/${n} passi risolvibili`);

/* ---------- 2. interprete: casi noti ---------- */
const H = '#include <iostream>\nusing namespace std;\n';
const cases = [
  [H + 'int main(){ cout << 7/2 << " " << 7%2 << " " << 7.0/2 << endl; }', [], '3 1 3.5\n'],
  [H + 'int main(){ double x=1.0/3; cout << x << " " << 1e6 << " " << 0.0001 << endl; }', [], '0.333333 1e+06 0.0001\n'],
  [H + '#include <iomanip>\nint main(){ cout << fixed << setprecision(2) << 7.0/3 << "|" << setw(4) << 42 << endl; }', [], '2.33|  42\n'],
  [H + '#include <string>\nint main(){ int e; string n; cin >> e; cin.ignore(); getline(cin,n); cout << n << ":" << e; }', ['15', 'Anna Maria'], 'Anna Maria:15'],
  [H + 'int main(){ int v=7; switch(v){ case 7: cout<<"a"; case 8: cout<<"b"; break; default: cout<<"c"; } }', [], 'ab'],
  [H + 'int f(int x){ return x*2; } void g(int &y){ y+=10; } int main(){ int a=5; g(a); cout << f(a); }', [], '30'],
  [H + 'int main(){ double t=0; int n=0; double v; while(cin>>v){ t+=v; n++; } cout<<t/n; }', ['6', '7', '8'], '7'],
];
for (const [src, inp, exp] of cases) { n++; const r = CPP.runSync(src, inp); if (!r.ok || r.out !== exp) bad('interprete', JSON.stringify(src).slice(0, 70), JSON.stringify(r.out)); }

/* ---------- 3. fuzz: modifiche casuali alle soluzioni non devono mai rompere l'interprete ---------- */
let seed = +(process.env.FUZZ_SEED || 12345); const rnd = k => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % k; };
const sols = [];
for (const L of LESSONS) { L.parts.forEach(p => (p.steps || []).forEach(s => { if (typeof s.sol === 'string') sols.push(s.sol); })); if (L.sfida) sols.push(L.sfida.sol); }
const SNIPS = [';', '{', '}', '(', ')', '"', "'", '<<', '>>', '=', '==', 'int ', 'x', '0', '.', ',', '[', ']', '/', '*', '%', '!', '&&', '||', '++', 'cin', 'cout', 'endl', 'string ', 'return ', 'if', 'else', 'for', 'while', '\n', ' ', '\\', '#', '?', ':', '::', '<', '>', '-', '+', '1e', '3.', 'true', 'switch', 'case 1:', 'break;', 'continue;', 'do', 'const ', 'auto ', 'double ', 'char ', 'bool ', 'static_cast<int>(', 'getline(cin, ', '.length()', '[0]', 'main', 'void ', 'std::'];
let fuzzN = 0, internal = 0;
const t0 = Date.now();
for (let k = 0, N = +(process.env.FUZZ_N || 6000); k < N; k++) {
  let s = sols[rnd(sols.length)];
  const ops = 1 + rnd(3);
  for (let j = 0; j < ops; j++) {
    const p = rnd(s.length + 1), op = rnd(3);
    if (op === 0) s = s.slice(0, p) + s.slice(p + 1 + rnd(4));
    else if (op === 1) s = s.slice(0, p) + SNIPS[rnd(SNIPS.length)] + s.slice(p);
    else { const q = rnd(s.length + 1); s = s.slice(0, p) + s.slice(q, q + 1 + rnd(6)) + s.slice(p); }
  }
  fuzzN++;
  let c;
  try { c = CPP.compile(s); } catch (e) { internal++; if (internal < 6) bad('fuzz compile exception', e.message, JSON.stringify(s)); continue; }
  if (!c.ok) { if (/interno/i.test(c.error.msg)) { internal++; if (internal < 6) bad('fuzz errore interno del compilatore:', c.error.msg, '\n' + s); } continue; }
  const r = CPP.runSync(c, ['3', '5', 'ciao', '7', '0', '1'], 5e4);
  if (!r.ok && r.runError && /interno/i.test(r.runError.msg)) { internal++; if (internal < 6) bad('fuzz errore interno in esecuzione:', r.runError.msg, '\n' + s); }
  const tr = traceRun(s, ['2', '4']); if (tr.internal) { internal++; if (internal < 6) bad('fuzz errore interno in passo passo:', tr.err, '\n' + s); }
}
console.log(`${internal ? '✖' : '✓'} Fuzz dell'interprete: ${fuzzN} programmi modificati a caso, ${internal} errori interni (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
process.exit(fail ? 1 : 0);
