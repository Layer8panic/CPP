// Parser del formato lezione (Markdown + blocchi ::: speciali) → oggetto lezione.
// Nessuna dipendenza esterna: gira con Node >= 18.
//
// Formato (vedi docs/FORMATO-LEZIONI.md):
//   front matter  ---\nchiave: valore\n---
//   ## Sezione            → una "parte" della lezione (spiegazione + passi)
//   ```cpp run            → esempio eseguibile (pulsante «Prova nell'editor»)
//   ```output             → output atteso dell'esempio precedente (mostrato e verificato dai test)
//   ```cpp editor         → codice caricato nell'editor quando si arriva alla sezione
//   :::quiz … :::         → domanda a scelta multipla
//   :::run … :::          → passo «esegui e osserva» (riga «expect: testo» opzionale)
//   :::sfida … :::        → esercizio finale verificato con test automatici
//   :::recap … :::        → riepilogo

export function esc(s) {
  return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

export function inline(src) {
  const codes = [];
  let s = String(src).replace(/`([^`]+)`/g, (_, c) => { codes.push(c); return `\u0000${codes.length - 1}\u0000`; });
  s = esc(s)
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/(^|[^*\w])\*(?!\s)(.+?)\*(?!\w)/g, '$1<i>$2</i>')
    .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
    .replace(/\[\[(.+?)\]\]/g, '<kbd>$1</kbd>');
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${esc(codes[+i])}</code>`);
}

// Markdown a blocchi: paragrafi, elenchi, tabelle, citazioni (note/tip), titoli ###.
export function blocks(lines) {
  let h = '', i = 0;
  const para = [];
  const flush = () => { if (para.length) { h += `<p>${inline(para.join(' '))}</p>`; para.length = 0; } };
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { flush(); i++; continue; }
    let m;
    if ((m = l.match(/^(#{3,4})\s+(.*)$/))) { flush(); const n = m[1].length; h += `<h${n}>${inline(m[2])}</h${n}>`; i++; continue; }
    if (/^\s*[-*]\s+/.test(l)) {
      flush(); const items = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        let t = lines[i].replace(/^\s*[-*]\s+/, ''); i++;
        while (i < lines.length && /^\s{2,}\S/.test(lines[i]) && !/^\s*[-*]\s+/.test(lines[i])) t += ' ' + lines[i++].trim();
        items.push(t);
      }
      h += `<ul>${items.map(t => `<li>${inline(t)}</li>`).join('')}</ul>`; continue;
    }
    if (/^\s*\d+\.\s+/.test(l)) {
      flush(); const items = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        let t = lines[i].replace(/^\s*\d+\.\s+/, ''); i++;
        while (i < lines.length && /^\s{2,}\S/.test(lines[i]) && !/^\s*\d+\.\s+/.test(lines[i])) t += ' ' + lines[i++].trim();
        items.push(t);
      }
      h += `<ol>${items.map(t => `<li>${inline(t)}</li>`).join('')}</ol>`; continue;
    }
    if (/^\|/.test(l)) {
      flush(); const rows = [];
      while (i < lines.length && /^\|/.test(lines[i])) rows.push(lines[i++]);
      const cells = r => r.replace(/^\||\|\s*$/g, '').split(/(?<!\\)\|/).map(c => c.trim().replace(/\\\|/g, '|'));
      const body = rows.filter(r => !/^\|[\s:|-]+\|?\s*$/.test(r));
      h += '<div class="tbl"><table>' + body.map((r, k) => `<tr>${cells(r).map(c => k === 0 ? `<th>${inline(c)}</th>` : `<td>${inline(c)}</td>`).join('')}</tr>`).join('') + '</table></div>';
      continue;
    }
    if (/^>/.test(l)) {
      flush(); const q = [];
      while (i < lines.length && /^>/.test(lines[i])) q.push(lines[i++].replace(/^>\s?/, ''));
      let cls = 'note', txt = q.join(' ');
      if (/^!\s*/.test(txt)) { cls = 'tip'; txt = txt.replace(/^!\s*/, ''); }
      h += `<p class="${cls}">${inline(txt)}</p>`; continue;
    }
    para.push(l.trim()); i++;
  }
  flush();
  return h;
}

function frontMatter(src) {
  const m = src.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
  if (!m) return { meta: {}, body: src };
  const meta = {};
  m[1].split(/\r?\n/).forEach(l => { const k = l.match(/^(\w+):\s*(.*)$/); if (k) meta[k[1]] = k[2].trim(); });
  return { meta, body: src.slice(m[0].length) };
}

// Divide il testo in token: righe normali, blocchi di codice, blocchi :::.
function tokenize(lines) {
  const out = []; let i = 0;
  while (i < lines.length) {
    const l = lines[i];
    let m;
    if ((m = l.match(/^```(\S*)\s*(.*)$/))) {
      const body = []; i++;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) body.push(lines[i++]);
      if (i >= lines.length) throw new Error(`blocco di codice non chiuso (${m[1]} ${m[2]})`);
      i++;
      out.push({ k: 'fence', lang: m[1], info: m[2], text: body.join('\n') });
      continue;
    }
    if ((m = l.match(/^:::(\w+)\s*(.*)$/))) {
      const body = []; i++; let depth = 0;
      while (i < lines.length) {
        if (/^```/.test(lines[i])) { body.push(lines[i++]); while (i < lines.length && !/^```\s*$/.test(lines[i])) body.push(lines[i++]); body.push(lines[i++]); continue; }
        if (/^:::\s*$/.test(lines[i]) && depth === 0) break;
        body.push(lines[i++]);
      }
      if (i >= lines.length) throw new Error(`blocco :::${m[1]} non chiuso`);
      i++;
      out.push({ k: 'block', type: m[1], arg: m[2], lines: body });
      continue;
    }
    out.push({ k: 'line', text: l }); i++;
  }
  return out;
}

function parseQuiz(lines, where) {
  const toks = tokenize(lines);
  const q = { q: '', opts: [], a: -1, no: {}, why: '' };
  const qText = [];
  for (const t of toks) {
    if (t.k === 'fence') { q.code = t.text; continue; }
    const l = t.text; let m;
    if ((m = l.match(/^\?\s*(.*)$/))) { qText.push(m[1]); continue; }
    if ((m = l.match(/^([+-])\s+(.*)$/))) { if (m[1] === '+') { if (q.a >= 0) throw new Error(`${where}: quiz con più risposte giuste`); q.a = q.opts.length; } q.opts.push(inline(m[2])); continue; }
    if ((m = l.match(/^\s+!\s*(.*)$/))) { q.no[q.opts.length - 1] = inline(m[1]); continue; }
    if ((m = l.match(/^>\s*(.*)$/))) { q.why += (q.why ? ' ' : '') + m[1]; continue; }
    if (l.trim()) qText.push(l.trim());
  }
  q.q = inline(qText.join(' '));
  q.why = inline(q.why);
  if (q.a < 0) throw new Error(`${where}: quiz senza risposta giusta (+)`);
  if (q.opts.length < 2) throw new Error(`${where}: quiz con meno di 2 opzioni`);
  return q;
}

function parseTest(text) {
  const L = text.split('\n');
  const sep = L.findIndex(l => l.trim() === '>>>');
  if (sep < 0) return { in: [], out: text };
  const inp = L.slice(0, sep).filter((l, k) => !(k === 0 && l.trim() === '<<<'));
  return { in: inp, out: L.slice(sep + 1).join('\n') };
}

function parseSfida(lines, where) {
  const toks = tokenize(lines);
  const s = { tests: [], hints: [] };
  const txt = [];
  for (const t of toks) {
    if (t.k === 'fence') {
      if (t.info === 'starter') s.code = t.text + '\n';
      else if (t.info === 'solution') s.sol = t.text + '\n';
      else if (t.lang === 'test') s.tests.push(parseTest(t.text));
      else if (t.lang === 'output') txt.push(`\u0001OUT${JSON.stringify(t.text)}`);
      else txt.push(`\u0001CODE${JSON.stringify(t.text)}`);
      continue;
    }
    let m;
    if ((m = t.text.match(/^hint:\s*(.*)$/))) { s.hints.push(inline(m[1])); continue; }
    if ((m = t.text.match(/^desc:\s*(.*)$/))) { (s.tests[s.tests.length - 1] || {}).desc = inline(m[1]); continue; }
    txt.push(t.text);
  }
  s.do = mixed(txt);
  if (!s.tests.length) throw new Error(`${where}: sfida senza test`);
  if (!s.sol) throw new Error(`${where}: sfida senza soluzione`);
  return s;
}

// testo con segnaposto per codice/output
function mixed(lines) {
  let h = ''; let buf = [];
  const fl = () => { if (buf.length) { h += blocks(buf); buf = []; } };
  for (const l of lines) {
    if (l.startsWith('\u0001CODE')) { fl(); h += `<pre class="code">${esc(JSON.parse(l.slice(5)))}</pre>`; }
    else if (l.startsWith('\u0001OUT')) { fl(); h += `<pre class="out">${esc(JSON.parse(l.slice(4)))}</pre>`; }
    else buf.push(l);
  }
  fl(); return h;
}

export function parseLesson(src, file) {
  const { meta, body } = frontMatter(src.replace(/\r\n/g, '\n'));
  const toks = tokenize(body.split('\n'));
  const L = { id: meta.id, t: meta.title, goal: meta.goal || '', min: +(meta.minutes || 20), parts: [], snips: [], examples: [] };
  if (!L.t) throw new Error(`${file}: manca il titolo`);
  let part = null, buf = [];
  const flushText = () => { if (part && buf.length) { part.ex += blocks(buf); buf = []; } };
  let lastRun = null, partEx = [];
  for (const t of toks) {
    if (t.k === 'line') {
      const m = t.text.match(/^##\s+(.*)$/);
      if (m) { flushText(); part = { t: m[1].trim(), ex: '', steps: [] }; L.parts.push(part); lastRun = null; partEx = []; continue; }
      if (!part) { if (t.text.trim()) throw new Error(`${file}: testo prima della prima sezione ##`); continue; }
      buf.push(t.text); continue;
    }
    if (!part) throw new Error(`${file}: blocco prima della prima sezione ##`);
    if (t.k === 'fence') {
      flushText();
      if (t.lang === 'output') {
        part.ex += `<pre class="out">${esc(t.text)}</pre>`;
        if (lastRun) { lastRun.out = t.text; lastRun = null; }
        continue;
      }
      if (t.info === 'editor') { part.code = t.text + '\n'; continue; }
      const lang = t.lang || 'cpp';
      if (t.info.startsWith('run')) {
        const idx = L.snips.length; L.snips.push(t.text + '\n');
        const sm = t.info.match(/stdin=(?:"([^"]*)"|(\S+))/);
        const ex = { code: t.text + '\n', stdin: sm ? (sm[1] ?? sm[2]) : undefined };
        if (ex.stdin) ex.stdin = ex.stdin.replace(/\\n/g, '\n');
        if (/\bnoverify\b/.test(t.info)) ex.noverify = true;
        L.examples.push(ex); lastRun = ex; partEx.push(ex);
        part.ex += `<div class="snip"><pre class="code">${esc(t.text)}</pre><button class="btn sm snip-try" data-act="try" data-s="${idx}"${ex.stdin ? ` data-in="${esc(ex.stdin)}"` : ''}>▶ Prova nell'editor</button></div>`;
      } else {
        part.ex += `<pre class="code${lang === 'cpp' || lang === 'c++' ? '' : ' plain'}">${esc(t.text)}</pre>`;
        lastRun = null;
      }
      continue;
    }
    // blocchi :::
    flushText();
    const where = `${file} › ${part.t}`;
    if (t.type === 'quiz') part.steps.push({ quiz: parseQuiz(t.lines, where) });
    else if (t.type === 'run') {
      const txt = [], st = { run: true };
      t.lines.forEach(l => { const m = l.match(/^expect:\s*(.*)$/); if (m) st.expect = m[1].replace(/\\n/g, '\n'); else txt.push(l); });
      st.do = blocks(txt);
      // «Fallo per me» di un passo «esegui»: carica l'esempio della sezione che produce l'output atteso
      const src = [...partEx].reverse().find(e => st.expect === undefined || (e.out !== undefined && e.out.includes(st.expect))) || partEx[partEx.length - 1];
      if (src) { st.sol = src.code; if (src.stdin) st.stdin = src.stdin; }
      part.steps.push(st);
    } else if (t.type === 'sfida') { L.sfida = parseSfida(t.lines, `${file} › sfida`); }
    else if (t.type === 'recap') { L.recap = t.lines.filter(l => /^\s*-\s+/.test(l)).map(l => inline(l.replace(/^\s*-\s+/, ''))); }
    else if (t.type === 'note' || t.type === 'tip' || t.type === 'warn') {
      part.ex += `<div class="box ${t.type}">${blocks(t.lines)}</div>`;
    } else throw new Error(`${where}: blocco :::${t.type} sconosciuto`);
  }
  flushText();
  L.parts = L.parts.filter(p => p.ex.trim() || p.steps.length || p.code);
  if (!L.parts.length) throw new Error(`${file}: nessuna sezione`);
  if (!L.sfida) throw new Error(`${file}: manca la sfida finale`);
  return L;
}
