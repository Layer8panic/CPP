/* ===== C++ Academy – app e tutor =====
   Corso 1: interprete didattico locale (js/interpreter.js, js/content/c1.js).
   Corsi 2+: lezioni generate da content/*.md (tools/build.mjs), compilate con g++ vero (js/remote.js). */
const __C1 = { lessons: LESSONS, modules: MODULES };
(() => {
'use strict';
const COURSES = {};
let LESSONS = __C1.lessons, MODULES = __C1.modules, COURSE = null;
window.CPPA = { addCourse(c) { COURSES[c.id] = c; } };
const catOf = id => CATALOG.find(c => c.id === id);
const isRemote = () => !!(COURSE && COURSE.engine === 'remote');
const loading = {};
function loadCourse(id) {
  if (COURSES[id]) return Promise.resolve(COURSES[id]);
  if (loading[id]) return loading[id];
  const cat = catOf(id); if (!cat) return Promise.reject(new Error('corso inesistente'));
  return loading[id] = new Promise((res, rej) => {
    const sc = document.createElement('script'); sc.src = cat.file; sc.async = true;
    sc.onload = () => COURSES[id] ? res(COURSES[id]) : rej(new Error('corso non valido'));
    sc.onerror = () => { delete loading[id]; rej(new Error('rete')); };
    document.head.appendChild(sc);
  });
}
function useCourse(id) {
  const c = COURSES[id]; COURSE = c; LESSONS = c.lessons; MODULES = c.modules;
  $('.brand small').textContent = `Corso ${CATALOG.indexOf(catOf(id)) + 1} · ${c.title}`;
  document.body.dataset.engine = c.engine;
}
COURSES.c1 = { id: 'c1', title: 'Fondamenti', icon: '🚀', engine: 'local', lessons: __C1.lessons, modules: __C1.modules };
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const KEY = 'cppacademy.l1.v1';
const isMobile = () => matchMedia('(max-width:1000px)').matches;
const reduced = () => P.set.motion === 'reduce' || (P.set.motion !== 'full' && matchMedia('(prefers-reduced-motion: reduce)').matches);

/* ---------- stato e salvataggio ---------- */
const DEF = { xp: 0, done: {}, les: {}, xpGot: {}, badges: {}, stats: { runs: 0, fixes: 0, sfide: 0 }, cur: null, name: '', set: { theme: 'auto', contrast: 'normal', fs: 1, efs: 1, readable: false, motion: 'auto', unlock: false, focus: true } };
let P;
function load() {
  let d = null;
  try { d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { d = null; }
  if (!d || typeof d !== 'object' || Array.isArray(d)) d = null;
  P = Object.assign(JSON.parse(JSON.stringify(DEF)), d || {});
  // dati salvati incompleti o rovinati: si ripristinano i campi mancanti senza perdere il resto
  const obj = v => v && typeof v === 'object' && !Array.isArray(v);
  ['done', 'les', 'xpGot', 'badges'].forEach(k => { if (!obj(P[k])) P[k] = {}; });
  if (typeof P.xp !== 'number' || !isFinite(P.xp) || P.xp < 0) P.xp = 0;
  if (typeof P.name !== 'string') P.name = '';
  P.set = Object.assign({}, DEF.set, obj(d && d.set) ? d.set : {});
  P.set.fs = Math.min(1.5, Math.max(.85, +P.set.fs || 1)); P.set.efs = Math.min(1.8, Math.max(.7, +P.set.efs || 1));
  P.stats = Object.assign({}, DEF.stats, obj(d && d.stats) ? d.stats : {});
  if (typeof P.cur === 'number') P.cur = { c: 'c1', li: P.cur }; // migrazione dal vecchio formato
}
let saveT = 0;
let saveWarned = false;
function save() {
  clearTimeout(saveT);
  saveT = setTimeout(() => {
    try { localStorage.setItem(KEY, JSON.stringify(P)); }
    catch (e) {
      // navigazione privata o memoria piena: si continua a lavorare, ma lo diciamo una volta
      if (!saveWarned) { saveWarned = true; setTimeout(() => toast('⚠️ Non riesco a salvare i progressi su questo browser (navigazione privata o memoria piena).'), 50); }
    }
  }, 250);
}
addEventListener('pagehide', () => { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) { } });
load();

/* ---------- impostazioni ---------- */
function applySet() {
  const r = document.documentElement, s = P.set;
  const dark = s.theme === 'dark' || (s.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  r.dataset.theme = dark ? 'dark' : 'light';
  r.dataset.contrast = s.contrast;
  r.dataset.readable = s.readable ? '1' : '0';
  r.dataset.motion = s.motion === 'reduce' ? 'reduce' : 'auto';
  r.style.setProperty('--fs', s.fs);
  r.style.setProperty('--efs', s.efs);
  $('meta[name=theme-color]').content = dark ? '#171a2c' : '#4b48d6';
  syncScroll();
}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applySet);

/* ---------- livelli, XP, badge ---------- */
const LEVELS = [[0, 'Novizio'], [100, 'Esploratore'], [250, 'Apprendista'], [450, 'Programmatore in erba'], [700, 'Codificatore'], [1000, 'Sviluppatore junior'], [1400, 'Sviluppatore'], [1900, 'Sviluppatore esperto'], [2500, 'Ingegnere del codice'], [3200, 'Maestro del C++']];
function level() {
  let i = 0; while (i + 1 < LEVELS.length && P.xp >= LEVELS[i + 1][0]) i++;
  const a = LEVELS[i][0], b = LEVELS[i + 1] ? LEVELS[i + 1][0] : a + 1000;
  return { i, name: LEVELS[i][1], pct: Math.min(100, Math.round((P.xp - a) / (b - a) * 100)), next: LEVELS[i + 1] ? b : null };
}
function renderXP() {
  const l = level();
  $('#lvlName').textContent = `Liv. ${l.i + 1} · ${l.name}`;
  $('#lvlXp').textContent = `${P.xp} XP`;
  $('#xpBar i').style.width = l.pct + '%';
  $('#xpBar').setAttribute('aria-valuenow', l.pct);
  $('#xpBar').setAttribute('aria-valuetext', `${P.xp} punti, livello ${l.i + 1} ${l.name}`);
}
function addXP(n, key, el) {
  if (key) { if (P.xpGot[key]) return 0; P.xpGot[key] = 1; }
  const before = level().i;
  P.xp += n; renderXP(); save();
  if (el && !reduced()) {
    const r = el.getBoundingClientRect(), f = document.createElement('div');
    f.className = 'xpfly'; f.textContent = `+${n} XP`;
    f.style.left = Math.min(innerWidth - 90, r.right - 70) + 'px'; f.style.top = (r.top + 4) + 'px';
    document.body.appendChild(f); setTimeout(() => f.remove(), 1200);
  }
  const after = level();
  if (after.i > before) { toast(`🎉 Nuovo livello: ${after.name}!`); confetti(); announce(`Hai raggiunto il livello ${after.i + 1}: ${after.name}`); }
  return n;
}
const BADGES = () => [
  { id: 'first', i: '👋', t: 'Hello, world!', d: 'Hai eseguito il tuo primo programma' },
  { id: 'bug', i: '🐞', t: 'Cacciatore di bug', d: 'Hai corretto 5 errori segnalati dal compilatore' },
  { id: 'solo', i: '🧠', t: 'Mente autonoma', d: 'Hai completato una lezione senza nessun aiuto' },
  { id: 'sfide', i: '🎯', t: 'Sfidante', d: 'Hai superato 5 sfide finali' },
  ...MODULES.map((m, i) => ({ id: 'm' + i, i: m.icon, t: m.badge, d: `Hai completato il modulo «${m.t}»` })),
  { id: 'all', i: '🎓', t: 'Programmatore C++', d: 'Hai completato tutto il Corso 1' },
  ...CATALOG.slice(1).map((c, i) => ({ id: 'c-' + c.id, i: c.icon, t: c.title, d: `Hai completato il Corso ${i + 2}` })),
  { id: 'master', i: '👑', t: 'Maestro del C++', d: 'Hai completato tutti i corsi, da zero a esperto' },
];
function giveBadge(id) {
  if (P.badges[id]) return;
  P.badges[id] = Date.now(); save();
  const b = BADGES().find(x => x.id === id);
  if (b) { toast(`${b.i} Nuovo badge: ${b.t}`); announce(`Nuovo badge: ${b.t}. ${b.d}`); }
}

/* ---------- utilità UI ---------- */
let toastT = 0;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 3200); }
function announce(msg, assertive) { const el = $(assertive ? '#liveA' : '#live'); el.textContent = ''; setTimeout(() => { el.textContent = msg; }, 60); }
function confetti() {
  if (reduced()) return;
  const cv = $('#confetti'), ctx = cv.getContext('2d');
  cv.width = innerWidth; cv.height = innerHeight;
  const cols = ['#4b48d6', '#e8590c', '#127a3e', '#f2c200', '#d6336c', '#1c7ed6'];
  const ps = Array.from({ length: 140 }, () => ({ x: innerWidth / 2 + (Math.random() - .5) * 200, y: innerHeight / 3, vx: (Math.random() - .5) * 12, vy: Math.random() * -12 - 3, s: 5 + Math.random() * 6, c: cols[Math.random() * cols.length | 0], r: Math.random() * 6 }));
  let f = 0;
  (function loop() {
    ctx.clearRect(0, 0, cv.width, cv.height);
    ps.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy += .35; p.r += .2; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore(); });
    if (++f < 110) requestAnimationFrame(loop); else ctx.clearRect(0, 0, cv.width, cv.height);
  })();
}
const dlg = $('#dlg');
function openDlg(title, body, foot) {
  $('#dlgT').textContent = title;
  $('#dlgB').innerHTML = '';
  if (typeof body === 'string') $('#dlgB').innerHTML = body; else $('#dlgB').appendChild(body);
  const f = $('#dlgF'); f.innerHTML = '';
  (foot || [{ t: 'Chiudi', pri: true }]).forEach(b => {
    const el = document.createElement('button'); el.className = 'btn' + (b.pri ? ' pri' : ''); el.textContent = b.t;
    el.onclick = () => { if (!b.keep) closeDlg(); b.f && b.f(); }; f.appendChild(el);
  });
  if (!dlg.open) { lastFocus = document.activeElement; dlg.showModal(); }
  setTimeout(() => { const first = $('#dlgB [autofocus]') || $('#dlgF .btn.pri') || $('#dlgX'); first && first.focus(); }, 30);
}
let lastFocus = null;
function closeDlg() { if (dlg.open) dlg.close(); }
dlg.addEventListener('close', () => { if (lastFocus && document.contains(lastFocus)) try { lastFocus.focus(); } catch (e) { } });
$('#dlgX').onclick = closeDlg;
dlg.addEventListener('click', e => { if (e.target === dlg) closeDlg(); });

/* ---------- evidenziazione sintassi ---------- */
const HK = new Set(('if else while for do return break continue switch case default using namespace const true false static_cast dynamic_cast const_cast reinterpret_cast nullptr class struct union enum new delete public private protected virtual override final template typename this operator friend static inline constexpr consteval constinit noexcept explicit mutable volatile extern try catch throw sizeof alignof alignas decltype typedef concept requires co_await co_yield co_return export import module goto static_assert thread_local and or not').split(' '));
const HT = new Set(('int double float char bool void string long short unsigned signed auto size_t wchar_t char8_t char16_t char32_t int8_t int16_t int32_t int64_t uint8_t uint16_t uint32_t uint64_t ptrdiff_t string_view vector array map set unordered_map unordered_set multimap multiset list deque forward_list stack queue priority_queue pair tuple optional variant any unique_ptr shared_ptr weak_ptr function thread jthread mutex atomic future promise span ostream istream ifstream ofstream fstream stringstream istringstream ostringstream exception runtime_error logic_error out_of_range invalid_argument expected').split(' '));
const HS = new Set(['std', 'cout', 'cin', 'endl', 'getline', 'fixed', 'setprecision', 'setw', 'setfill', 'boolalpha', 'to_string', 'stoi', 'stod', 'sqrt', 'pow', 'abs', 'fabs', 'floor', 'ceil', 'round', 'max', 'min', 'swap', 'rand', 'srand', 'time', 'toupper', 'tolower', 'isdigit', 'isalpha', 'main', 'left', 'right', 'cerr', 'move', 'forward', 'make_unique', 'make_shared', 'sort', 'find', 'find_if', 'count', 'count_if', 'accumulate', 'transform', 'for_each', 'begin', 'end', 'size', 'push_back', 'emplace_back', 'printf', 'print', 'println', 'format', 'ranges', 'views', 'chrono', 'this_thread', 'lock_guard', 'scoped_lock', 'unique_lock', 'get', 'visit', 'holds_alternative', 'reverse', 'iota', 'clog', 'flush']);
/* Tokenizzatore per i colori: scorre il testo un carattere alla volta, così stringhe e commenti
   vengono riconosciuti anche se attaccati ad altri simboli (es. cout<<"ciao"<<endl;// nota). */
function hlTokens(code) {
  const out = [], n = code.length;
  let i = 0, plain = '', lineStart = true;
  const flush = () => { if (plain) { out.push(['', plain]); plain = ''; } };
  const push = (c, t) => { flush(); out.push([c, t]); };
  while (i < n) {
    const ch = code[i], nx = code[i + 1];
    if (ch === '\n') { plain += ch; i++; lineStart = true; continue; }
    if (ch === ' ' || ch === '\t' || ch === '\r') { plain += ch; i++; continue; }
    if (ch === '/' && nx === '/') { let j = code.indexOf('\n', i); if (j < 0) j = n; push('h-com', code.slice(i, j)); i = j; continue; }
    if (ch === '/' && nx === '*') { let j = code.indexOf('*/', i + 2); j = j < 0 ? n : j + 2; push('h-com', code.slice(i, j)); i = j; lineStart = false; continue; }
    if (ch === '#' && lineStart) {
      let j = code.indexOf('\n', i); if (j < 0) j = n;
      const line = code.slice(i, j); const m = /^(#\s*\w*)(\s*)(<[^>\n]*>?|"[^"\n]*"?)?(.*)$/.exec(line);
      if (m) { push('h-pp', m[1]); if (m[2]) plain += m[2]; if (m[3]) push('h-str', m[3]); if (m[4]) out.push(...hlTokens(m[4]).filter(x => x[1])); }
      else push('h-pp', line);
      i = j; lineStart = false; continue;
    }
    lineStart = false;
    // stringa grezza R"x( ... )x"
    if ((ch === 'R' && nx === '"') || (/[uUL8]/.test(ch) && /^(u8|u|U|L)R"/.test(code.slice(i, i + 4)))) {
      const q = code.indexOf('"', i); const p = code.indexOf('(', q);
      if (p > q && p - q <= 17 && !/[\s\\)]/.test(code.slice(q + 1, p))) {
        const delim = ')' + code.slice(q + 1, p) + '"'; let j = code.indexOf(delim, p); j = j < 0 ? n : j + delim.length;
        push('h-str', code.slice(i, j)); i = j; continue;
      }
    }
    if (ch === '"' || ch === "'") {
      let j = i + 1;
      while (j < n && code[j] !== ch && code[j] !== '\n') j += code[j] === '\\' && code[j + 1] !== '\n' ? 2 : 1;
      if (code[j] === ch) j++;
      push('h-str', code.slice(i, Math.min(j, n))); i = Math.min(j, n); continue;
    }
    if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(nx || ''))) {
      let j = i + 1;
      while (j < n && (/[0-9A-Za-z_.]/.test(code[j]) || (code[j] === "'" && /[0-9A-Fa-f]/.test(code[j + 1] || '')) || (/[+-]/.test(code[j]) && /[eEpP]/.test(code[j - 1]) && !/^0[xX]/.test(code.slice(i, j))))) j++;
      push('h-num', code.slice(i, j)); i = j; continue;
    }
    if (/[A-Za-z_]/.test(ch)) {
      let j = i + 1; while (j < n && /[A-Za-z0-9_]/.test(code[j])) j++;
      const w = code.slice(i, j);
      const c = HK.has(w) ? 'h-kw' : HT.has(w) ? 'h-ty' : HS.has(w) ? 'h-std' : '';
      if (c) push(c, w); else plain += w;
      i = j; continue;
    }
    push('h-op', ch); i++;
  }
  flush();
  return out;
}
function hlLines(code, marks) {
  const lines = [[]];
  for (const [c, txt] of hlTokens(code)) {
    const parts = txt.split('\n');
    parts.forEach((p, i) => { if (i) lines.push([]); if (p) lines[lines.length - 1].push(c ? `<span class="${c}">${esc(p)}</span>` : esc(p)); });
  }
  // una riga = un blocco alto esattamente una riga: niente scarti accumulati tra testo colorato e area di scrittura
  return '<div class="hlw">' + lines.map((l, i) => { const mk = marks && marks[i + 1]; return `<div class="L${mk ? ' ' + mk : ''}">${l.join('') || ' '}</div>`; }).join('') + '</div>';
}
function hlBlock(code) { return hlTokens(code).map(([c, t]) => c ? `<span class="${c}">${esc(t)}</span>` : esc(t)).join(''); }

/* ---------- editor ---------- */
const ta = $('#code'), pre = $('#hl'), gut = $('#gutter');
let marks = {}, escMode = false;
let edRaf = 0, gutKey = '';
function renderEditor() { if (!edRaf) edRaf = requestAnimationFrame(renderEditorNow); }
function renderEditorNow() {
  edRaf = 0;
  const code = ta.value;
  pre.innerHTML = hlLines(code, marks);
  const n = code.split('\n').length;
  const key = n + '|' + JSON.stringify(marks);
  if (key !== gutKey) {
    gutKey = key;
    let g = '';
    for (let i = 1; i <= n; i++) { const m = marks[i]; g += `<div class="${m === 'err' ? 'e' : m === 'warn' ? 'w' : m === 'cur' ? 'c' : ''}">${i}</div>`; }
    gut.innerHTML = g + '<div style="height:40vh"></div>';
  }
  syncScroll();
}
function syncScroll() { pre.scrollTop = ta.scrollTop; pre.scrollLeft = ta.scrollLeft; gut.scrollTop = ta.scrollTop; }
ta.addEventListener('scroll', syncScroll);
function insertText(str, selStart, selEnd) {
  if (selStart !== undefined) ta.setSelectionRange(selStart, selEnd);
  ta.focus();
  let ok = false;
  try { ok = document.execCommand('insertText', false, str); } catch (e) { ok = false; }
  if (!ok) { const s = ta.selectionStart, e = ta.selectionEnd; ta.setRangeText(str, s, e, 'end'); onCode(); }
}
function setCode(code, quiet) {
  if (document.activeElement === ta && !quiet) {
    ta.select();
    let ok = false; try { ok = document.execCommand('insertText', false, code); } catch (e) { }
    if (!ok) { ta.value = code; onCode(); }
    ta.setSelectionRange(0, 0); ta.scrollTop = 0;
  } else { ta.value = code; ta.scrollTop = 0; onCode(); }
}
function lineAt(pos) { const v = ta.value; const s = v.lastIndexOf('\n', pos - 1) + 1; let e = v.indexOf('\n', pos); if (e < 0) e = v.length; return { s, e, text: v.slice(s, e) }; }
ta.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); runProgram(); return; }
  if (e.key === 'Escape') { escMode = true; announce('Ora Tab sposta lo stato attivo fuori dall\'editor'); return; }
  if (e.key === 'Tab') {
    if (escMode) { escMode = false; return; }
    e.preventDefault();
    const s = ta.selectionStart, en = ta.selectionEnd, v = ta.value;
    if (s !== en && v.slice(s, en).includes('\n')) {
      const ls = v.lastIndexOf('\n', s - 1) + 1;
      const block = v.slice(ls, en);
      const nb = e.shiftKey ? block.replace(/^ {1,4}/gm, '') : block.replace(/^/gm, '    ');
      insertText(nb, ls, en); ta.setSelectionRange(ls, ls + nb.length);
    } else if (e.shiftKey) {
      const L = lineAt(s); const m = /^ {1,4}/.exec(L.text);
      if (m) { insertText(L.text.slice(m[0].length), L.s, L.e); ta.setSelectionRange(Math.max(L.s, s - m[0].length), Math.max(L.s, s - m[0].length)); }
    } else insertText('    ');
    return;
  }
  escMode = false;
  if (e.key === 'Enter' && !e.shiftKey && !e.altKey && !e.ctrlKey && !e.metaKey && !e.isComposing) {
    e.preventDefault();
    const s = ta.selectionStart, v = ta.value;
    const L = lineAt(s);
    const before = v.slice(L.s, s);
    const ind = (/^[ \t]*/.exec(L.text) || [''])[0].slice(0, s - L.s);
    const prevCh = before.trimEnd().slice(-1), nextCh = v.slice(s, L.e).trimStart()[0];
    if (prevCh === '{' && nextCh === '}') { insertText('\n' + ind + '    ' + '\n' + ind); const p = s + 1 + ind.length + 4; ta.setSelectionRange(p, p); }
    else insertText('\n' + ind + (prevCh === '{' ? '    ' : ''));
    return;
  }
  if (e.key === '}' && !e.ctrlKey && !e.metaKey) {
    const s = ta.selectionStart; const L = lineAt(s);
    const before = ta.value.slice(L.s, s);
    if (/^ +$/.test(before) && before.length >= 4 && s === ta.selectionEnd) { e.preventDefault(); insertText('}', s - 4, s); }
    return;
  }
  if ((e.ctrlKey || e.metaKey) && e.key === '/') {
    e.preventDefault();
    const s = ta.selectionStart, en = ta.selectionEnd, v = ta.value;
    const ls = v.lastIndexOf('\n', s - 1) + 1; let le = v.indexOf('\n', en); if (le < 0) le = v.length;
    const block = v.slice(ls, le); const all = block.split('\n').every(l => /^\s*\/\//.test(l) || !l.trim());
    const nb = all ? block.replace(/^(\s*)\/\/ ?/gm, '$1') : block.replace(/^(\s*)(?=\S)/gm, '$1// ');
    insertText(nb, ls, le);
  }
});
const fixQuotes = t => t.replace(/[“”«»„″]/g, '"').replace(/[‘’‚′]/g, "'").replace(/\u00a0/g, ' ');
ta.addEventListener('beforeinput', e => {
  // le tastiere di iPhone e Android inseriscono virgolette «curve» che il C++ non accetta
  if (e.data && e.inputType && e.inputType.startsWith('insert') && /[“”«»„″‘’‚′\u00a0]/.test(e.data)) { e.preventDefault(); insertText(fixQuotes(e.data)); }
});
ta.addEventListener('input', () => {
  if (/[“”«»„″‘’‚′\u00a0]/.test(ta.value)) {
    const a = ta.selectionStart, b = ta.selectionEnd; ta.value = fixQuotes(ta.value); ta.setSelectionRange(a, b);
  }
  onCode();
});
ta.addEventListener('paste', e => {
  const t = e.clipboardData && e.clipboardData.getData('text/plain');
  if (t && /[“”«»„″‘’‚′\u00a0\t\r]/.test(t)) { e.preventDefault(); insertText(fixQuotes(t).replace(/\r\n?/g, '\n').replace(/\t/g, '    ')); }
});
function updPos() {
  const v = ta.value.slice(0, ta.selectionStart); const l = v.split('\n');
  $('#edPos').textContent = `Riga ${l.length}, colonna ${l[l.length - 1].length + 1}`;
}
['keyup', 'click', 'select', 'focus'].forEach(ev => ta.addEventListener(ev, updPos));

// tastiera simboli (mobile)
const KEYS = [['⇥', '    ', 'Tab, quattro spazi'], ['{', '{'], ['}', '}'], ['(', '('], [')', ')'], [';', ';', 'punto e virgola'], ['<<', ' << ', 'frecce di cout'], ['>>', ' >> ', 'frecce di cin'], ['"', '"', 'virgolette'], ["'", "'", 'apice'], ['=', ' = '], ['==', ' == '], ['<', '<'], ['>', '>'], ['+', '+'], ['-', '-'], ['*', '*'], ['/', '/'], ['%', '%'], ['&&', ' && '], ['||', ' || '], ['!', '!'], ['#', '#'], ['_', '_'], [':', ':'], ['[', '['], [']', ']'], ['\\n', '\\n', 'a capo dentro il testo']];
$('#keys').innerHTML = KEYS.map(([l, v, a], i) => `<button type="button" data-i="${i}" aria-label="${esc(a || l)}">${esc(l)}</button>`).join('');
$('#keys').addEventListener('pointerdown', e => { if (e.target.closest('button')) e.preventDefault(); });
$('#keys').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; insertText(KEYS[+b.dataset.i][1]); });
$('#btnFontUp').onclick = () => { P.set.efs = Math.min(1.8, +(P.set.efs + .1).toFixed(2)); applySet(); save(); };
$('#btnFontDown').onclick = () => { P.set.efs = Math.max(.7, +(P.set.efs - .1).toFixed(2)); applySet(); save(); };

/* ---------- compilazione dal vivo ---------- */
let liveT = 0, checkT = 0, badT = 0, lastCompile = null;
function onCode() {
  if (R && R.trace && ta.value !== R.code) { stopRun(); conAdd('s', '\n■ Hai modificato il codice: il passo passo si è fermato. Premi di nuovo 👣 per ripartire.\n'); conState('', 'fermata'); }
  renderEditor(); updPos();
  if (CUR.L) { lesState().code = ta.value; save(); }
  clearTimeout(liveT); clearTimeout(checkT); clearTimeout(badT);
  $('#edLive').textContent = ''; $('#edLive').className = 'live';
  if (isRemote()) { $('#edLive').textContent = 'g++ reale · premi ▶ Esegui per compilare'; marks = {}; return; }
  checkT = setTimeout(() => tutorCheck(false), 320);
  liveT = setTimeout(liveCompile, 1100);
  badT = setTimeout(() => tutorCheck(true), 1600);
}
function liveCompile() {
  const c = CPP.compile(ta.value); lastCompile = c;
  const m = {};
  const st = $('#edLive');
  if (!c.ok) { m[c.error.line] = 'err'; st.textContent = `● Riga ${c.error.line}: ${c.error.msg}`; st.className = 'live e'; }
  else if (c.warnings.length) { c.warnings.forEach(w => m[w.line] = 'warn'); st.textContent = `▲ Riga ${c.warnings[0].line}: ${c.warnings[0].msg}`; st.className = 'live w'; }
  else { st.textContent = '✓ Nessun errore'; st.className = 'live'; }
  marks = m; renderEditor();
}

/* ---------- console ed esecuzione ---------- */
const conOut = $('#conOut');
let R = null, lastRun = null, lastRunFailed = false;
function conClear() { conOut.innerHTML = ''; }
function conAdd(cls, text) {
  const last = conOut.lastElementChild;
  if (last && last.classList.contains(cls) && !last.classList.contains('blk') && cls === 'o') last.textContent += text;
  else { const s = document.createElement('span'); s.className = cls; s.textContent = text; conOut.appendChild(s); }
  conOut.scrollTop = conOut.scrollHeight;
}
function conBlock(cls, title, body) {
  const d = document.createElement('div'); d.className = 'blk ' + cls;
  d.innerHTML = `<b>${esc(title)}</b>${body ? `<div class="tipc">${esc(body)}</div>` : ''}`;
  conOut.appendChild(d); conOut.scrollTop = conOut.scrollHeight;
}
function conState(state, txt) { $('#conDot').className = 'dot ' + (state || ''); $('#conState').textContent = txt; }
$('#btnClear').onclick = () => { conClear(); conOut.innerHTML = '<span class="con-empty">Console pulita.</span>'; };
$('#btnStop').onclick = () => { if (RC) { RC.abort(); RC = null; $('#btnStop').disabled = true; conAdd('s', '\n■ Compilazione annullata.\n'); conState('', 'annullata'); return; } if (R) { const run = R; stopRun(); flush(run); conAdd('s', '\n■ Programma fermato da te.\n'); conState('', 'fermata'); lastRun = { ok: false, stopped: true, code: run.code, out: run.out, inputs: run.inputs, at: Date.now() }; onRunDone(); } };
function stopRun() { if (!R) return; const run = R; clearTimeout(R.timer); R = null; $('#conIn').classList.add('hidden'); $('#btnStop').disabled = true; if (run.trace) traceEnd(run, true); }
function runProgram(opts = {}) {
  if (isRemote()) return runRemote(opts);
  stopRun();
  const code = ta.value;
  P.stats.runs++; save();
  conClear();
  if (isMobile()) setPane('out');
  const c = CPP.compile(code); lastCompile = c;
  marks = {};
  if (!c.ok) {
    const e = c.error;
    marks[e.line] = 'err'; renderEditor();
    conState('err', 'errore di compilazione');
    conBlock('e', `✖ Errore di compilazione alla riga ${e.line}: ${e.msg}`, e.tip ? '💡 ' + e.tip : '');
    conAdd('s', 'Il programma non è partito. Correggi l\'errore e premi di nuovo ▶ Esegui.\n');
    $('#edLive').textContent = `● Riga ${e.line}: ${e.msg}`; $('#edLive').className = 'live e';
    announce(`Errore di compilazione alla riga ${e.line}: ${e.msg}. ${e.tip || ''}`, true);
    lastRunFailed = true;
    lastRun = { ok: false, compileError: e, code, out: '', inputs: [], at: Date.now() };
    onRunDone();
    return;
  }
  c.warnings.forEach(w => { marks[w.line] = 'warn'; conBlock('w', `▲ Attenzione, riga ${w.line}: ${w.msg}`, w.tip ? '💡 ' + w.tip : ''); });
  renderEditor();
  if (lastRunFailed) { P.stats.fixes++; lastRunFailed = false; if (P.stats.fixes >= 5) giveBadge('bug'); save(); }
  conAdd('ok', '✓ Compilazione riuscita. Il programma è partito.\n');
  $('#edLive').textContent = '✓ Nessun errore'; $('#edLive').className = 'live';
  const run = { code, out: '', inputs: [], buf: '', auto: (opts.auto || []).slice(), timer: 0, warns: [], trace: opts.trace ? { mode: opts.play ? 'play' : 'step', n: 0, prev: null, base: Object.assign({}, marks), speed: opts.speed || 900 } : null };
  traceUI(run.trace ? 'on' : 'off');
  if (run.trace) conAdd('s', '👣 Modalità passo passo: premi «Avanti» per eseguire una riga alla volta e guarda la memoria.\n');
  run.gen = CPP.start(c, {
    interactive: true, limit: run.trace ? 2e5 : 3e6, trace: !!run.trace,
    out: s => { run.out += s; run.buf += s; },
    warn: w => { run.warns.push(w); flush(run); conBlock('w', `▲ Riga ${w.line}: ${w.msg}`, w.tip ? '💡 ' + w.tip : ''); }
  });
  R = run; run.feed = undefined;
  $('#btnStop').disabled = false;
  conState('run', 'in esecuzione…');
  pump();
}
function flush(run) { if (run.buf) { conAdd('o', run.buf); run.buf = ''; } }
function pump() {
  const run = R; if (!run) return;
  const t0 = performance.now();
  try {
    for (;;) {
      const res = run.gen.next(run.feed); run.feed = undefined;
      if (res.done) { flush(run); finishRun(run, res.value); return; }
      if (res.value && res.value.need) { flush(run); askInput(run); return; }
      if (res.value && res.value.trace) {
        if (!run.trace || run.trace.mode === 'end') continue;
        flush(run); traceStep(run, res.value);
        if (run.trace.mode === 'play') run.timer = setTimeout(pump, run.trace.speed);
        return;
      }
      if (run.out.length > 200000) { flush(run); stopRun(); conBlock('e', '✖ Il programma ha stampato troppo testo e l\'ho fermato', '💡 Forse un ciclo non finisce mai: controlla che la variabile del ciclo cambi a ogni giro.'); conState('err', 'fermata'); lastRun = { ok: false, stopped: true, code: run.code, out: run.out, inputs: run.inputs, at: Date.now() }; onRunDone(); return; }
      if (performance.now() - t0 > 24) break;
    }
  } catch (e) { flush(run); runtimeError(run, e); return; }
  flush(run);
  run.timer = setTimeout(pump, 0);
}
function askInput(run) {
  conState('wait', 'aspetta un input…');
  const f = $('#conIn'); f.classList.remove('hidden');
  const inp = $('#conInput'); inp.value = '';
  if (run.auto.length) {
    const v = run.auto.shift();
    setTimeout(() => { if (R !== run) return; feedInput(run, v); }, 500);
    return;
  }
  setTimeout(() => inp.focus({ preventScroll: true }), 30);
  announce('Il programma aspetta che tu scriva qualcosa nella console.');
}
function feedInput(run, v) {
  v = fixQuotes(String(v)).replace(/[\r\n]+/g, ' ');
  conAdd('i', v + '\n');
  run.inputs.push(v);
  $('#conIn').classList.add('hidden');
  conState('run', 'in esecuzione…');
  run.feed = v + '\n';
  pump();
}
$('#conIn').addEventListener('submit', e => { e.preventDefault(); if (!R) return; feedInput(R, $('#conInput').value); });
function finishRun(run, code) {
  R = null; $('#btnStop').disabled = true; $('#conIn').classList.add('hidden');
  if (run.out && !run.out.endsWith('\n')) conAdd('o', '\n');
  conAdd('s', `— Programma terminato (codice ${code}) —\n`);
  conState('', 'terminato');
  lastRun = { ok: true, code: run.code, out: run.out, inputs: run.inputs, exit: code, warns: run.warns, at: Date.now(), traced: !!(run.trace && run.trace.n > 0) };
  traceEnd(run);
  giveBadge('first');
  announce('Programma terminato. Output: ' + (run.out.trim().slice(0, 300) || 'nessun testo stampato'));
  onRunDone();
}
function runtimeError(run, e) {
  R = null; $('#btnStop').disabled = true; $('#conIn').classList.add('hidden');
  traceEnd(run, true);
  const isR = e instanceof CPP.RErr;
  if (isR && e.line) { marks[e.line] = 'err'; renderEditor(); }
  conBlock('e', `✖ Errore durante l'esecuzione${isR && e.line ? ' alla riga ' + e.line : ''}: ${isR ? e.message : 'errore interno (' + e.message + ')'}`, isR && e.tip ? '💡 ' + e.tip : '');
  conState('err', 'interrotto');
  lastRun = { ok: false, runError: { line: e.line, msg: e.message }, code: run.code, out: run.out, inputs: run.inputs, at: Date.now() };
  announce('Errore durante l\'esecuzione: ' + e.message, true);
  onRunDone();
}
$('#btnRun').onclick = () => runProgram();

/* ---------- passo passo: una riga alla volta, con la memoria in vista ---------- */
function traceUI(state) {
  const box = $('#trace'); if (!box) return;
  box.classList.toggle('hidden', state === 'off');
  $('#work').classList.toggle('tracing', state !== 'off');
  box.classList.toggle('done', state === 'done');
  $$('#trace .tr-ctl').forEach(b => { b.disabled = state !== 'on'; });
  if (state === 'on') { $('#mem').innerHTML = '<p class="mem-empty">La memoria è vuota: nessuna variabile ancora creata.</p>'; $('#trInfo').textContent = 'Pronto: premi «Avanti».'; $('#trPlay').textContent = '▶ Automatico'; }
}
function memHTML(vars, prev) {
  if (!vars.length) return '<p class="mem-empty">Nessuna variabile in memoria in questo punto.</p>';
  const old = new Map((prev || []).map(v => [v.name + '|' + v.d, v.v]));
  return vars.map(v => {
    const ch = prev && old.has(v.name + '|' + v.d) && old.get(v.name + '|' + v.d) !== v.v;
    const nw = prev && !old.has(v.name + '|' + v.d);
    return `<div class="var${ch ? ' chg' : ''}${nw ? ' new' : ''}${v.init ? '' : ' uninit'}" role="listitem"><span class="vt">${esc(v.t)}</span><span class="vn">${esc(v.name)}</span><span class="vv" title="${v.init ? '' : 'Non ha ancora un valore: in C++ conterrebbe un numero casuale'}">${esc(v.v)}</span></div>`;
  }).join('');
}
function traceStep(run, st) {
  const T = run.trace; T.n++;
  conState('wait', `passo ${T.n}`);
  marks = Object.assign({}, T.base); if (!st.end) marks[st.line] = 'cur';
  renderEditor();
  // porta in vista la riga corrente
  const lh = parseFloat(getComputedStyle(ta).lineHeight) || 24, top = 12 + (st.line - 1) * lh;
  if (top < ta.scrollTop + lh || top > ta.scrollTop + ta.clientHeight - 2 * lh) ta.scrollTop = Math.max(0, top - ta.clientHeight / 3);
  $('#mem').innerHTML = memHTML(st.vars, T.prev);
  T.prev = st.vars;
  const src = (ta.value.split('\n')[st.line - 1] || '').trim();
  $('#trInfo').innerHTML = st.end ? '🏁 Fine di main: ecco la memoria alla fine.' : `Passo ${T.n} · <b>riga ${st.line}</b>${st.loop ? ' (controllo la condizione del ' + st.loop + ')' : ''}: <code>${esc(src.slice(0, 80))}</code>`;
  if (!st.end) announce(`Riga ${st.line}: ${src}. ` + st.vars.map(v => `${v.name} vale ${v.v}`).join(', '));
}
function traceEnd(run, failed) {
  if (!run || !run.trace) return;
  marks = Object.assign({}, run.trace.base); renderEditor();
  traceUI('done');
  $('#trInfo').textContent = failed ? 'Il programma si è interrotto: la memoria mostra l\'ultimo stato.' : `Fatto: ${run.trace.n} passi. La memoria mostra lo stato finale.`;
}
function traceGo(mode) {
  const run = R; if (!run || !run.trace) return;
  if ($('#conIn') && !$('#conIn').classList.contains('hidden')) { toast('Prima scrivi il dato che il programma ti chiede'); $('#conInput').focus(); return; }
  clearTimeout(run.timer);
  if (mode === 'play' && run.trace.mode === 'play') { run.trace.mode = 'step'; $('#trPlay').textContent = '▶ Automatico'; return; }
  run.trace.mode = mode;
  $('#trPlay').textContent = mode === 'play' ? '⏸ Pausa' : '▶ Automatico';
  pump();
}
function traceStart(opts = {}) { if (isRemote()) return; runProgram(Object.assign({ trace: true }, opts)); }
$('#btnTrace').onclick = () => traceStart();
$('#trNext').onclick = () => traceGo('step');
$('#trPlay').onclick = () => traceGo('play');
$('#trEnd').onclick = () => traceGo('end');

/* ---------- esecuzione con il compilatore reale (corsi 2+) ---------- */
let RC = null;
const EXIT = { 139: 'Segmentation fault: il programma ha letto o scritto memoria non sua (puntatore nullo o non valido, indice fuori dai limiti, ricorsione infinita).', 134: 'Il programma è stato interrotto (abort): un assert fallito, un\'eccezione non gestita o un errore rilevato dalla libreria.', 136: 'Errore aritmetico: probabilmente una divisione intera per zero.' };
const offlineMsg = why => why === 'offline' ? 'Sei offline: per compilare dal Corso 2 serve internet' : why === 'timeout' ? 'Il compilatore online non ha risposto in tempo' : why === 'busy' ? 'Il compilatore online è sovraccarico in questo momento' : 'Non riesco a raggiungere il compilatore online';
const readsInput = code => /\b(cin|getline|scanf|getchar)\b/.test(code.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:[^"\\\n]|\\.)*"/g, ''));
async function runRemote(opts = {}) {
  stopRun(); if (RC) RC.abort();
  const code = ta.value;
  P.stats.runs++; save();
  if (opts.stdin !== undefined) $('#stdin').value = opts.stdin;
  const stdin = $('#stdin').value;
  conClear(); if (isMobile()) setPane('out');
  marks = {}; renderEditor();
  conState('run', 'compilo con g++…');
  conAdd('s', '⏳ Compilo con g++ (' + (COURSE.std || 'c++23').toUpperCase() + ') ed eseguo…\n');
  $('#btnStop').disabled = false;
  const ac = RC = new AbortController();
  let r;
  try { r = await CPPRemote.run(code, { stdin: stdin ? stdin.replace(/\n?$/, '\n') : '', std: COURSE.std, signal: ac.signal }); }
  catch (e) { if (ac.signal.aborted) return; r = { offline: true }; }
  if (RC !== ac) return;
  RC = null; $('#btnStop').disabled = true;
  conClear();
  const st = $('#edLive');
  if (r.offline) {
    conBlock('e', '✖ ' + offlineMsg(r.reason), '💡 Dal Corso 2 in poi il codice viene compilato da un vero g++ via internet. Il tuo codice resta nell\'editor: riprova tra poco, oppure compila sul tuo computer con: g++ -std=c++23 main.cpp -o main');
    conState('err', 'offline'); lastRun = { ok: false, offline: true, code, out: '', at: Date.now() }; onRunDone(); return;
  }
  r.warnings.slice(0, 3).forEach(w => { marks[w.line] = 'warn'; });
  if (!r.built) {
    r.errors.forEach(e => { if (e.line) marks[e.line] = 'err'; });
    renderEditor();
    conState('err', 'errore di compilazione');
    if (r.errors.length) r.errors.slice(0, 3).forEach(e => conBlock('e', `✖ Errore alla riga ${e.line}: ${e.msg}`, (e.tip ? '💡 ' + e.tip : '') + (e.en !== e.msg ? '\n⚙️ g++: ' + e.en : '')));
    else conBlock('e', '✖ Compilazione non riuscita', r.log.slice(0, 900));
    if (r.errors.length > 3) conAdd('s', `(e altri ${r.errors.length - 3} errori: correggi prima il primo)\n`);
    const e = r.compileError;
    st.textContent = `● Riga ${e.line}: ${e.msg}`; st.className = 'live e';
    announce(`Errore di compilazione alla riga ${e.line}: ${e.msg}`, true);
    lastRunFailed = true;
    lastRun = { ok: false, compileError: e, code, out: '', at: Date.now() }; onRunDone(); return;
  }
  renderEditor();
  r.warnings.slice(0, 3).forEach(w => conBlock('w', `▲ Attenzione, riga ${w.line}: ${w.msg}`, (w.tip ? '💡 ' + w.tip : '') + (w.en !== w.msg ? '\n⚙️ g++: ' + w.en : '')));
  if (lastRunFailed) { P.stats.fixes++; lastRunFailed = false; if (P.stats.fixes >= 5) giveBadge('bug'); save(); }
  st.textContent = r.warnings.length ? `▲ ${r.warnings.length} avvisi` : '✓ Compilato senza errori'; st.className = r.warnings.length ? 'live w' : 'live';
  conAdd('ok', `✓ Compilato da ${r.provider}.${stdin.trim() ? ' Input: ' + stdin.trim().split('\n').join(' ⏎ ') : ''}\n`);
  if (!stdin.trim() && readsInput(code)) conBlock('w', '▲ Il programma legge dati con cin, ma il riquadro «Input del programma» è vuoto', '💡 Scrivi i valori nel riquadro (uno per riga) e premi di nuovo ▶ Esegui: senza input cin non riceve nulla e le variabili restano senza valore.');
  if (r.out) conAdd('o', r.out.length > 100000 ? r.out.slice(0, 100000) + '\n… (output troppo lungo, tagliato)\n' : (r.out.endsWith('\n') ? r.out : r.out + '\n'));
  if (r.err) conAdd('e', r.err.endsWith('\n') ? r.err : r.err + '\n');
  let ok = true;
  if (r.timedOut) { ok = false; conBlock('e', '✖ Il programma ci ha messo troppo ed è stato fermato', '💡 Forse un ciclo infinito, oppure aspetta un input: scrivilo nel riquadro «Input del programma».'); }
  else if (r.exit !== 0) { ok = false; conBlock('e', `✖ Il programma è terminato con codice ${r.exit}`, '💡 ' + (EXIT[r.exit] || 'Un main che termina correttamente restituisce 0. Un altro codice indica un errore.')); }
  conAdd('s', `— Programma terminato (codice ${r.exit}) —\n`);
  conState(ok ? '' : 'err', ok ? 'terminato' : 'interrotto');
  lastRun = { ok, code, out: r.out, exit: r.exit, at: Date.now(), runError: ok ? null : { msg: 'codice ' + r.exit } };
  if (ok) giveBadge('first');
  announce('Programma terminato. Output: ' + (r.out.trim().slice(0, 300) || 'nessun testo stampato'));
  onRunDone();
}

/* ---------- tutor ---------- */
const CUR = { L: null, li: -1, items: [], i: 0, stepStart: 0, startCode: '', hintN: 0 };
function itemsOf(L) {
  if (L._items) return L._items;
  const items = [];
  L.parts.forEach((p, pi) => {
    items.push({ type: 'ex', t: p.t, html: p.ex, code: p.code, pi, key: L.id + ':' + pi + 'x' });
    (p.steps || []).forEach((s, si) => {
      const o = Object.assign({ type: s.quiz ? 'quiz' : (s.run || s.trace) ? 'run' : 'code', pi, key: L.id + ':' + pi + '.' + si }, s);
      if (s.trace && !s.check) o.check = Q => !!(Q.last && Q.last.ok && Q.last.traced);
      if (s.run && s.expect !== undefined && !s.check) o.check = Q => !!(Q.last && Q.last.ok && norm(Q.last.out).includes(norm(s.expect)));
      items.push(o);
    });
  });
  if (L.sfida) items.push(Object.assign({ type: 'sfida', pi: L.parts.length, key: L.id + ':sfida' }, L.sfida));
  L._items = items; return items;
}
/* Ripasso lampo: all'inizio di ogni lezione due domande delle lezioni precedenti (una della lezione
   appena fatta e una più vecchia). Richiamare a distanza di tempo è il modo più efficace per ricordare. */
function reviewFor(li) {
  if (li < 1) return [];
  // solo domande che si capiscono da sole, fuori dal contesto della loro lezione
  const alone = q => { const t = q.q.replace(/<[^>]+>/g, ''); return !/editor|nell'esempio|questo programma|qui sopra|sopra|precedente|^\s*(e|ed|anche|invece|e se|e per)\b/i.test(t) && (q.code || !/\bil programma\b|nel ramo|perché stampa/i.test(t)); };
  const pool = k => (k >= 0 && k < li ? itemsOf(LESSONS[k]).filter(x => x.type === 'quiz' && alone(x.quiz)) : []);
  const pick = (arr, seed) => arr.length ? arr[seed % arr.length] : null;
  const out = [];
  const a = pick(pool(li - 1), li * 7 + 3);
  if (a) out.push({ src: a, from: li - 1 });
  for (const d of [3, 5, 2, 4, 6, 8]) { const b = pick(pool(li - d), li * 13 + d); if (b && b !== a) { out.push({ src: b, from: li - d }); break; } }
  return out.map((r, k) => ({ type: 'quiz', review: true, quiz: r.src.quiz, pi: -1, from: r.from, key: LESSONS[li].id + ':rev' + k }));
}
function itemsWithReview(li) {
  const L = LESSONS[li];
  if (!L._rev) L._rev = reviewFor(li).concat(itemsOf(L));
  return L._rev;
}
function lesState(L = CUR.L) { return P.les[L.id] || (P.les[L.id] = { i: 0, code: null, hint: false, solved: false, sc: null, v: 2 }); }
function unlocked(li) { if (P.set.unlock || li === 0) return true; return !!P.done[LESSONS[li - 1].id] || !!P.done[LESSONS[li].id]; }
function mkQ(code) {
  if (isRemote()) return { code, ok: true, remote: true, has: re => re.test(code), count: re => (code.match(new RegExp(re.source, 'g')) || []).length, out: () => null, last: lastRun && lastRun.at >= CUR.stepStart ? lastRun : null };
  const c = CPP.compile(code);
  const toks = CPP.tokens(code);
  const tk = k => k.k === 'pp' ? k.v.replace(/\s+/g, ' ').replace(/<\s+/, '<').replace(/\s+>/, '>') : k.k === 'str' ? JSON.stringify(k.v) : k.k === 'chr' ? "'" + JSON.stringify(String.fromCharCode(k.v)).slice(1, -1).replace(/'/g, "\\'") + "'" : k.k === 'num' ? (k.raw || String(k.v)) : k.v;
  const t = toks ? toks.filter(k => k.k !== 'eof').map(tk).join(' ') : code.replace(/\s+/g, ' ');
  const cache = {};
  const Q = {
    code, c, ok: c.ok, t,
    has: re => re.test(t),
    count: re => (t.match(new RegExp(re.source, 'g')) || []).length,
    run: (inputs = []) => { const k = JSON.stringify(inputs); return cache[k] || (cache[k] = c.ok ? CPP.runSync(c, inputs) : { ok: false, out: '' }); },
    out: (inputs = []) => { if (!c.ok) return null; const r = Q.run(inputs); return r.ok ? r.out : null; },
    decl: (name, type) => c.ok && c.info.decls.some(d => d.name === name && (!type || d.type === type)),
    last: lastRun && lastRun.at >= CUR.stepStart ? lastRun : null,
  };
  return Q;
}
function openLesson(li, opts = {}) {
  stopRun();
  const L = LESSONS[li];
  CUR.L = L; CUR.li = li; CUR.items = itemsWithReview(li);
  P.cur = { c: COURSE.id, li };
  try { history.replaceState(null, '', `?c=${COURSE.id}&l=${li + 1}`); } catch (e) { }
  focusStart();
  const st = lesState(L);
  if (opts.restart || (P.done[L.id] && st.i >= CUR.items.length)) { P.les[L.id] = { i: 0, code: null, hint: false, solved: false, sc: null, v: 2 }; }
  const s = lesState(L);
  if (s.v !== 2) { if (s.i > 0) s.i += CUR.items.length - itemsOf(L).length; s.v = 2; } // progressi salvati prima del ripasso
  CUR.i = Math.min(s.i, CUR.items.length);
  showWs();
  const firstCode = L.code !== undefined ? L.code : (L.parts[0].code || (isRemote() ? '#include <iostream>\n\nint main() {\n    \n}\n' : ''));
  marks = {};
  setCode(s.code !== null && s.code !== undefined ? s.code : firstCode, true);
  if (s.code === null || s.code === undefined) s.code = ta.value;
  CUR.startCode = s.sc !== null && s.sc !== undefined ? s.sc : ta.value;
  CUR.stepStart = Date.now(); CUR.hintN = 0;
  conClear(); conOut.innerHTML = '<span class="con-empty">Premi ▶ Esegui per compilare e avviare il programma. Qui vedrai cosa stampa.</span>'; conState('', 'pronta');
  lastRun = null;
  traceUI('off');
  $('#tMod').innerHTML = `<span>${MODULES[L.m].icon || ''} Corso ${courseNo()} · Modulo ${L.m + 1} · ${esc(MODULES[L.m].t)}</span><span class="min" title="Durata pensata per una sessione di attenzione di 20 minuti">⏱ ${L.min || 20} min</span>`;
  $('#stdinBox').hidden = !isRemote();
  if (isRemote()) { $('#stdin').value = ''; $('#edLive').textContent = 'g++ reale · premi ▶ Esegui per compilare'; $('#edLive').className = 'live'; }
  $('#tTitle').textContent = `${li + 1}. ${L.t}`;
  $('#btnBadges').dataset.course = COURSE.id;
  $('#tGoal').textContent = L.goal || '';
  document.title = `${L.t} · C++ Academy`;
  $('#btnPrevL').disabled = li === 0;
  $('#btnNextL').disabled = li === LESSONS.length - 1 || !unlocked(li + 1);
  renderTutor(true);
  save();
  if (isMobile()) setPane('lesson');
  if (!opts.noFocus) setTimeout(() => { $('#tTitle').focus({ preventScroll: true }); }, 40);
}
function curItem() { return CUR.items[CUR.i]; }
function renderTutor(scrollTo) {
  const body = $('#tBody'); const L = CUR.L; const items = CUR.items;
  const n = items.filter(x => x.type !== 'ex').length;
  const doneN = items.slice(0, CUR.i).filter(x => x.type !== 'ex').length;
  $('#tCount').textContent = `Passo ${Math.min(doneN + 1, n)} di ${n}`;
  $('#tBar').style.width = Math.round(doneN / n * 100) + '%';
  const best = P.done[L.id]; $('#tStars').textContent = best ? '★'.repeat(best.stars) + '☆'.repeat(3 - best.stars) : '';
  $('#tStars').setAttribute('aria-label', best ? `Miglior risultato: ${best.stars} stelle su 3` : '');
  let h = ''; let stepNo = 0;
  const curPi = items[Math.min(CUR.i, items.length - 1)].pi;
  items.forEach((it, i) => {
    if (it.type !== 'ex') stepNo++;
    if (i > CUR.i) return;
    if (it.type === 'ex') {
      const isCur = i === CUR.i;
      if (!isCur && it.pi !== curPi) { h += `<details class="old item"><summary>📖 Rivedi: ${esc(it.t)}</summary><div class="ex">${it.html}</div></details>`; return; }
      h += `<article class="item ex" id="it${i}" tabindex="-1" aria-labelledby="exh${i}"><h2 id="exh${i}"><span aria-hidden="true">📖</span> ${esc(it.t)}</h2>${it.html}${isCur ? `<div class="continue"><button class="btn pri" data-act="go">Ho capito: all'esercizio <span aria-hidden="true">↓</span></button></div>` : ''}</article>`;
      return;
    }
    if (it.pi !== curPi && i < CUR.i) return;
    const done = i < CUR.i, cur = i === CUR.i;
    const kind = it.type === 'quiz' ? (it.review ? 'Ripasso lampo' : 'Domanda') : it.trace ? 'Guarda dentro il programma' : it.type === 'run' ? 'Esegui e osserva' : it.type === 'sfida' ? 'Sfida finale · senza guida' : 'Esercizio guidato';
    h += `<article class="item step ${done ? 'done' : ''} ${cur ? 'cur' : ''} ${it.type === 'quiz' ? 'quiz' : ''}" id="it${i}" tabindex="-1" aria-current="${cur ? 'step' : 'false'}">
      <div class="num" aria-hidden="true">${done ? '✓' : stepNo}</div>
      <div><div class="kind">${kind}${done ? ' · fatto' : ''}</div><div class="do">${stepHTML(it, done)}</div>
      ${cur ? curControls(it, i) : ''}</div></article>`;
  });
  if (CUR.i >= items.length) h += `<div class="item ex"><h2>🎉 Lezione completata</h2><p>Ottimo lavoro! Puoi rifarla per migliorare le stelle o passare alla successiva.</p><div class="acts" style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" data-act="restart">Rifai la lezione</button>${CUR.li < LESSONS.length - 1 ? '<button class="btn pri" data-act="nextL">Lezione successiva →</button>' : '<button class="btn pri" data-act="cert">Il tuo attestato 🎓</button>'}</div></div>`;
  body.innerHTML = h;
  $$('pre.code', body).forEach(p => { if (!p.dataset.done) { p.innerHTML = hlBlock(p.textContent); p.dataset.done = 1; } });
  renderMini();
  if (scrollTo) {
    const el = $('#it' + CUR.i, body) || body.lastElementChild;
    if (el) requestAnimationFrame(() => {
      if (isMobile()) { if (scrollTo === 'focus') el.scrollIntoView({ block: 'start' }); }
      else el.scrollIntoView({ block: CUR.items[CUR.i] && CUR.items[CUR.i].type === 'ex' ? 'start' : 'nearest' });
    });
  }
}
function stepHTML(it, done) {
  if (it.type === 'quiz') {
    const q = it.quiz;
    const from = it.review && LESSONS[it.from] ? `<p class="rev-from">🔁 Ripassiamo dalla lezione ${it.from + 1}, «${esc(LESSONS[it.from].t)}»: ricordare a distanza di tempo fissa quello che hai imparato.</p>` : '';
    return `${from}<p>${q.q}</p>${q.code ? `<pre class="code">${esc(q.code)}</pre>` : ''}`;
  }
  return it.do;
}
function curControls(it, i) {
  let h = '';
  if (it.type === 'quiz') {
    h += `<div class="opts" role="group" aria-label="Risposte">${it.quiz.opts.map((o, k) => `<button class="btn opt" data-act="ans" data-k="${k}">${o}</button>`).join('')}</div>`;
    h += `<div class="fb" id="fb" role="status"></div>`;
    return h;
  }
  if (it.type === 'sfida') {
    h += `<ul class="tests" id="tests" aria-label="Risultati dei test"></ul>`;
  }
  h += `<div id="hints">${(CUR.hintN ? it.hints.slice(0, CUR.hintN) : []).map(x => `<div class="hint">💡 ${x}</div>`).join('')}</div>`;
  h += `<div class="fb" id="fb" role="status"></div>`;
  h += `<div class="acts">`;
  if (isMobile() && it.type !== 'quiz') h += `<button class="btn sm pri" data-act="code">⌨️ Vai al codice</button>`;
  if (it.type === 'run') h += it.trace ? `<button class="btn sm run" data-act="trace">👣 Passo passo</button>` : `<button class="btn sm run" data-act="run">▶ Esegui</button>`;
  if (it.type === 'sfida') h += `<button class="btn sm pri" data-act="verify">✔ Verifica la soluzione</button>`;
  if (it.hints && it.hints.length) h += `<button class="btn sm" data-act="hint" ${CUR.hintN >= it.hints.length ? 'disabled' : ''}>💡 Suggerimento${it.hints.length > 1 ? ` (${Math.min(CUR.hintN, it.hints.length)}/${it.hints.length})` : ''}</button>`;
  if (it.sol !== undefined || it.type === 'run') h += `<button class="btn sm ghost" data-act="solve">${it.type === 'sfida' ? '👀 Mostra la soluzione' : '🪄 Fallo per me'}</button>`;
  h += `</div>`;
  return h;
}
function fb(kind, html) { const f = $('#fb'); if (!f) return; f.className = 'fb show ' + kind; f.innerHTML = html; renderMini(kind, html); }
function renderMini(kind, html) {
  const m = $('#mini'); if (!m || !CUR.L) return;
  const it = curItem();
  if (!it) { m.innerHTML = '<b>🎉 Lezione completata!</b>'; return; }
  if (it.type === 'ex') { m.innerHTML = `<b>📖 Leggi la spiegazione</b> nella scheda Lezione.`; return; }
  const txt = it.type === 'quiz' ? 'Rispondi alla domanda nella scheda Lezione.' : it.do;
  m.innerHTML = `<div class="mini-do"><b>${it.type === 'sfida' ? '🏆 Sfida' : 'Ora:'}</b> ${txt}</div>${kind ? `<div class="mini-fb ${kind}">${html}</div>` : ''}`;
}
$('#tBody').addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act, it = curItem();
  if (a === 'go') return exDone();
  if (a === 'hint') return showHint();
  if (a === 'solve') return solveStep();
  if (a === 'run') return runProgram();
  if (a === 'trace') return traceStart();
  if (a === 'code') return setPane('code', true);
  if (a === 'verify') return verifySfida();
  if (a === 'ans') return answer(+b.dataset.k, b);
  if (a === 'restart') return openLesson(CUR.li, { restart: true });
  if (a === 'nextL') return gotoLesson(CUR.li + 1);
  if (a === 'cert') return showCert();
  if (a === 'try') { const code = CUR.L.snips[+b.dataset.s]; setCode(code); marks = {}; renderEditor(); runProgram({ stdin: b.dataset.in || '' }); return; }
  if (a === 'nextC') return openNextCourse();
});
function exDone() {
  const it = curItem();
  const fromTutor = $('#tutor').contains(document.activeElement);
  if (it.code !== undefined && CUR.i > 0) { setCode(it.code, true); }
  advance(true, fromTutor);
}
function advance(silent, focus) {
  CUR.i++;
  const s = lesState(); s.i = CUR.i;
  CUR.stepStart = Date.now(); CUR.hintN = 0;
  CUR.startCode = ta.value; s.sc = CUR.startCode; s.code = ta.value;
  save();
  if (CUR.i >= CUR.items.length) { renderTutor(true); return lessonDone(); }
  renderTutor(focus ? 'focus' : true);
  const it = curItem();
  if (focus) { const el = $('#it' + CUR.i); el && el.focus({ preventScroll: true }); }
  if (!silent) { }
  if (isRemote() && it.type === 'sfida') { if (it.code) { setCode(it.code, true); CUR.startCode = ta.value; s.sc = s.code = ta.value; } $('#stdin').value = it.tests[0] && it.tests[0].in.length ? it.tests[0].in.join('\n') : ''; }
  if (it.type !== 'ex') announce('Nuovo passo: ' + stripTags(it.type === 'quiz' ? it.quiz.q : it.do));
  // controlla subito se il passo è già soddisfatto (es. codice già corretto)
  if (it.type === 'code') setTimeout(() => tutorCheck(false), 400);
}
function stripTags(h) { const d = document.createElement('div'); d.innerHTML = h; return d.textContent; }
function stepDone(msg) {
  const it = curItem(); const i = CUR.i;
  const el = $('#it' + i);
  const base = it.type === 'sfida' ? 30 : 10;
  const bonus = CUR.hintN === 0 && !it._solved ? (it.type === 'sfida' ? 10 : 5) : 0;
  addXP(base + bonus, it.key || CUR.L.id + ':' + i, el);
  if (it.type === 'sfida') { P.stats.sfide++; if (P.stats.sfide >= 5) giveBadge('sfide'); }
  fb('ok', `✅ ${msg || it.ok || 'Perfetto!'}`);
  announce('Passo completato. ' + stripTags(msg || it.ok || 'Perfetto!'));
  if (el) el.classList.add('done');
  const delay = it.type === 'sfida' ? 1300 : 1100;
  CUR.lock = true;
  setTimeout(() => { CUR.lock = false; if (curItem() === it) advance(); }, delay);
  if (isMobile() && $('#ws').dataset.pane !== 'lesson') toast('✅ ' + stripTags(msg || it.ok || 'Passo completato'));
}
function tutorCheck(idle) {
  const it = curItem(); if (!it || CUR.lock) return;
  if (it.type !== 'code') return;
  let Q;
  try { Q = mkQ(ta.value); } catch (e) { return; }
  let ok = false;
  try { ok = !!it.check(Q); } catch (e) { ok = false; }
  if (ok) return stepDone();
  if (!idle) { const f = $('#fb'); if (f && f.classList.contains('bad')) { f.className = 'fb'; renderMini(); } return; }
  let msg = null;
  try { msg = it.bad ? it.bad(Q) : null; } catch (e) { msg = null; }
  if (msg) fb('bad', '🤔 ' + msg);
}
function onRunDone() {
  const it = curItem(); if (!it || CUR.lock) return;
  const Q = mkQ(ta.value);
  if (it.type === 'run' && (it.expectError || it.expectStop)) {
    let ok = false; try { ok = it.check ? !!it.check(Q) : true; } catch (e) { }
    const hit = it.expectError ? lastRun && lastRun.compileError : lastRun && (lastRun.stopped || lastRun.runError);
    if (hit && ok) stepDone();
    else if (it.expectError) fb('bad', lastRun && lastRun.ok ? 'Il programma è partito senza errori: per questo passo serve che il compilatore segnali l\'errore. Rileggi la consegna.' : 'Il compilatore ha segnalato un errore diverso da quello che cerchiamo. Rileggi la consegna.');
    else fb('bad', 'Il programma è terminato da solo: per questo passo deve girare all\'infinito. Rileggi la consegna.');
    return;
  }
  if (it.type === 'run') {
    if (lastRun && !lastRun.ok) {
      if (lastRun.compileError) fb('bad', `Il compilatore ha trovato un errore alla <b>riga ${lastRun.compileError.line}</b>. Leggi il messaggio nella console, correggi e premi di nuovo ▶ Esegui.`);
      else fb('bad', 'Il programma si è interrotto con un errore: leggi il messaggio nella console.');
      return;
    }
    let ok = false; try { ok = it.check ? !!it.check(Q) : !!(Q.last && Q.last.ok); } catch (e) { ok = false; }
    if (ok) stepDone();
    else if (it.trace && lastRun && lastRun.ok && !lastRun.traced) fb('bad', '🤔 Per questo passo usa il pulsante <b>👣 Passo passo</b> e segui il programma riga per riga fino alla fine.');
    else { let m = null; try { m = it.bad ? it.bad(Q) : null; } catch (e) { } fb('bad', '🤔 ' + (m || 'Il programma è partito, ma il risultato non è ancora quello richiesto. Rileggi la consegna.')); }
    return;
  }
  if (it.type === 'code') {
    let ok = false; try { ok = !!it.check(Q); } catch (e) { }
    if (ok) return stepDone();
    if (lastRun && lastRun.compileError) fb('bad', `Errore alla <b>riga ${lastRun.compileError.line}</b>: ${esc(lastRun.compileError.msg)}. Il messaggio completo è nella console.`);
  }
}
function showHint() {
  const it = curItem(); if (!it.hints) return;
  if (CUR.hintN < it.hints.length) CUR.hintN++;
  lesState().hint = true; save();
  const box = $('#hints'); if (box) box.innerHTML = it.hints.slice(0, CUR.hintN).map(x => `<div class="hint">💡 ${x}</div>`).join('');
  const b = $('[data-act=hint]'); if (b) { b.disabled = CUR.hintN >= it.hints.length; b.textContent = `💡 Suggerimento${it.hints.length > 1 ? ` (${CUR.hintN}/${it.hints.length})` : ''}`; }
  announce('Suggerimento: ' + stripTags(it.hints[CUR.hintN - 1]));
}
function solveStep() {
  const it = curItem();
  const s = lesState(); s.solved = true; it._solved = true; save();
  if (it.type === 'quiz') return;
  let code = typeof it.sol === 'function' ? it.sol(ta.value) : it.sol;
  if (code !== undefined && code !== null) { setCode(code); marks = {}; renderEditor(); }
  if (it.type === 'run' && it.trace) { traceStart({ play: true, speed: 350, auto: it.inputs || [] }); return; }
  if (it.type === 'run') { runProgram(isRemote() ? { stdin: it.stdin || '' } : { auto: it.inputs || [] }); return; }
  if (it.type === 'sfida') { setTimeout(verifySfida, 100); return; }
  setTimeout(() => tutorCheck(false), 50);
}
function answer(k, btn) {
  const it = curItem(); const q = it.quiz;
  if (k === q.a) {
    btn.classList.add('right');
    $$('.opt').forEach(b => b.disabled = true);
    const first = !it._wrong;
    const el = $('#it' + CUR.i);
    addXP(it.review ? (first ? 5 : 2) : (first ? 10 : 5), it.key || CUR.L.id + ':' + CUR.i, el);
    fb('ok', `✅ ${first ? 'Esatto!' : 'Ora sì!'} ${q.why || ''}`);
    announce('Risposta corretta. ' + stripTags(q.why || ''));
    CUR.lock = true;
    const cur = it;
    setTimeout(() => { CUR.lock = false; if (curItem() === cur) advance(false, true); }, Math.max(1500, Math.min(4000, stripTags(q.why || '').length * 35)));
  } else {
    it._wrong = true;
    btn.classList.add('wrong'); btn.disabled = true;
    const why = q.no && q.no[k] ? q.no[k] : 'Rileggi la spiegazione qui sopra e riprova.';
    fb('bad', `❌ Non è corretto. ${why}`);
    announce('Risposta sbagliata. ' + stripTags(why));
  }
}
async function verifySfidaRemote(it) {
  if (CUR.verifying) return; CUR.verifying = true;
  const list = $('#tests'), code = ta.value;
  const btn = $('[data-act=verify]'); if (btn) btn.disabled = true;
  fb('info', `⏳ Compilo con g++ ed eseguo ${it.tests.length} test…`);
  let allOk = true, h = '';
  try {
    for (const [k, t] of it.tests.entries()) {
      const r = await CPPRemote.run(code, { stdin: t.in.length ? t.in.join('\n') + '\n' : '', std: COURSE.std });
      if (curItem() !== it) return;
      if (r.offline) { fb('bad', esc(offlineMsg(r.reason)) + '. Il codice resta nell\'editor: riprova tra qualche secondo.'); return; }
      if (!r.built) {
        const e = r.compileError; marks = {}; r.errors.forEach(x => { if (x.line) marks[x.line] = 'err'; }); renderEditor();
        fb('bad', `Il programma non si compila: <b>riga ${e.line}</b> – ${esc(e.msg)}${e.tip ? '<br>💡 ' + esc(e.tip) : ''}${e.en !== e.msg ? '<br><small>g++: ' + esc(e.en) + '</small>' : ''}`);
        if (list) list.innerHTML = ''; return;
      }
      const pass = !r.timedOut && norm(r.out) === norm(t.out);
      if (!pass) allOk = false;
      const inTxt = t.in.length ? `con input <code>${esc(t.in.join(' ⏎ '))}</code>` : '';
      const exp = t.desc || `deve stampare <code>${esc(t.out.trim().slice(0, 300))}</code>`;
      h += `<li class="${pass ? 'p' : 'f'}"><span class="r">${pass ? '✓' : '✗'}</span><span>Test ${k + 1} ${inTxt}: ${exp}${!pass ? `<pre>${r.timedOut ? 'Tempo scaduto: forse un ciclo infinito o manca un input.' : 'Il tuo programma stampa:\n' + (esc(r.out.slice(0, 500)) || '(niente)')}${r.exit && !r.timedOut ? '\n(terminato con codice ' + r.exit + ')' : ''}</pre>` : ''}</span></li>`;
      if (list) list.innerHTML = h;
    }
    if (allOk) stepDone(it.ok || 'Tutti i test superati con un vero compilatore: sfida vinta!');
    else { fb('bad', '🤔 Alcuni test non passano. Guarda i dettagli qui sopra, correggi e verifica di nuovo.'); announce('Alcuni test non sono superati.'); }
  } finally { CUR.verifying = false; const b2 = $('[data-act=verify]'); if (b2) b2.disabled = false; }
}
function verifySfida() {
  const it = curItem(); if (!it || it.type !== 'sfida') return;
  if (isRemote()) return verifySfidaRemote(it);
  const Q = mkQ(ta.value);
  const list = $('#tests');
  if (!Q.ok) {
    const e = Q.c.error;
    fb('bad', `Il programma non si compila: <b>riga ${e.line}</b> – ${esc(e.msg)}${e.tip ? '<br>💡 ' + esc(e.tip) : ''}`);
    marks = { [e.line]: 'err' }; renderEditor();
    if (list) list.innerHTML = '';
    return;
  }
  let allOk = true; let h = '';
  if (it.need) { const m = it.need(Q); if (m) { allOk = false; h += `<li class="f"><span class="r">✗</span><span>${m}</span></li>`; } }
  it.tests.forEach((t, k) => {
    const r = t.patch ? CPP.runSync(t.patch(ta.value), t.in || []) : Q.run(t.in || []);
    const out = r.ok ? r.out : null;
    let pass = false;
    if (out !== null) pass = typeof t.out === 'function' ? !!t.out(out) : t.out instanceof RegExp ? t.out.test(out) : norm(out) === norm(t.out);
    if (!pass) allOk = false;
    const inTxt = t.in && t.in.length ? `con input <code>${esc(t.in.join(' ⏎ '))}</code>` : '';
    const exp = t.desc || (typeof t.out === 'string' ? `deve stampare <code>${esc(t.out.trim())}</code>` : '');
    h += `<li class="${pass ? 'p' : 'f'}"><span class="r">${pass ? '✓' : '✗'}</span><span>Test ${k + 1} ${inTxt}: ${exp}${!pass ? (r.ok ? `<pre>Il tuo programma stampa:\n${esc(out.slice(0, 400)) || '(niente)'}</pre>` : `<pre>${esc(r.runError ? 'Errore: ' + r.runError.msg : 'Errore')}</pre>`) : ''}</span></li>`;
  });
  if (list) list.innerHTML = h;
  if (allOk) stepDone(it.ok || 'Tutti i test superati: sfida vinta!');
  else { fb('bad', '🤔 Alcuni test non passano. Guarda i dettagli qui sopra, correggi e verifica di nuovo.'); announce('Alcuni test non sono superati.'); }
}
const norm = s => String(s).replace(/[ \t]+\n/g, '\n').replace(/\s+$/, '');

function lessonDone() {
  const L = CUR.L, s = lesState();
  const stars = s.solved ? 1 : s.hint ? 2 : 3;
  const prev = P.done[L.id];
  P.done[L.id] = { stars: Math.max(stars, prev ? prev.stars : 0), at: Date.now() };
  const gx = addXP(20 + stars * 5, L.id + ':done');
  if (stars === 3) giveBadge('solo');
  const mi = L.m;
  if (COURSE.id === 'c1' && LESSONS.filter(x => x.m === mi).every(x => P.done[x.id])) giveBadge('m' + mi);
  const all = LESSONS.every(x => P.done[x.id]);
  if (all) { giveBadge('c-' + COURSE.id); if (COURSE.id === 'c1') giveBadge('all'); if (CATALOG.every(c => courseStats(c).done === courseStats(c).n)) giveBadge('master'); }
  save(); confetti();
  $('#btnNextL').disabled = CUR.li === LESSONS.length - 1;
  const body = `<div class="stars" aria-label="${stars} stelle su 3">${[0, 1, 2].map(k => `<span class="${k < stars ? '' : 'off'}" aria-hidden="true">⭐</span>`).join('')}</div>
    <p class="done-xp">${gx ? '+' + gx + ' XP' : 'Lezione ripassata'}</p>
    <p style="text-align:center">${stars === 3 ? 'Senza nessun aiuto: complimenti!' : stars === 2 ? 'Hai usato qualche suggerimento: rifalla da solo per la terza stella.' : 'Hai usato «Fallo per me»: rifai la lezione per conquistare più stelle.'}</p>
    ${L.recap ? `<div class="recap"><h3>Cosa hai imparato</h3><ul>${L.recap.map(r => `<li>${r}</li>`).join('')}</ul></div>` : ''}`;
  const foot = [{ t: 'Rifai la lezione', f: () => openLesson(CUR.li, { restart: true }) }];
  if (CUR.li < LESSONS.length - 1) foot.push({ t: 'Lezione successiva →', pri: true, f: () => gotoLesson(CUR.li + 1) });
  else { foot.push({ t: 'Attestato 🎓', f: () => showCert() }); if (nextCourse()) foot.push({ t: 'Corso successivo →', pri: true, f: openNextCourse }); }
  openDlg(all && CUR.li === LESSONS.length - 1 ? `Hai completato il corso «${COURSE.title}»!` : 'Lezione completata!', body, foot);
}
function gotoLesson(li) { if (li < 0 || li >= LESSONS.length) return; if (!unlocked(li)) { toast('🔒 Completa prima la lezione precedente'); return; } openLesson(li); }
$('#btnPrevL').onclick = () => gotoLesson(CUR.li - 1);
$('#btnNextL').onclick = () => gotoLesson(CUR.li + 1);
$('#btnReset').onclick = () => {
  if (!CUR.L) return;
  setCode(CUR.startCode); marks = {}; renderEditor(); toast('↺ Codice ripristinato (puoi annullare con Ctrl+Z)');
};

/* ---------- viste ---------- */
function showWs() {
  $('#home').classList.add('hidden'); $('#ws').classList.remove('hidden'); $('#mtabs').classList.remove('hidden');
  document.body.classList.add('in-ws');
}
function showHome() {
  stopRun(); focusPause();
  $('#ws').classList.add('hidden'); $('#mtabs').classList.add('hidden'); $('#home').classList.remove('hidden');
  document.body.classList.remove('in-ws');
  document.title = 'C++ Academy · Corso completo di C++ da zero a esperto';
  $('.brand small').textContent = 'Da zero a esperto';
  try { history.replaceState(null, '', location.pathname); } catch (e) { }
  renderHome(); window.scrollTo(0, 0);
}

/* ---------- corsi ---------- */
const courseNo = (id = COURSE.id) => CATALOG.findIndex(c => c.id === id) + 1;
const catLessons = c => c.modules.flatMap(m => m.lessons);
function courseStats(c) { const ls = catLessons(c); return { n: ls.length, done: ls.filter(l => P.done[l.id]).length, min: ls.reduce((a, l) => a + (l.min || 20), 0) }; }
function catUnlocked(c, li) { const ls = catLessons(c); return P.set.unlock || li === 0 || !!P.done[ls[li].id] || !!P.done[ls[li - 1].id]; }
function nextCourse() { const i = CATALOG.findIndex(c => c.id === COURSE.id); return CATALOG[i + 1] || null; }
function openNextCourse() { const n = nextCourse(); if (n) openCourse(n.id); }
async function openCourse(id, li, opts = {}) {
  const cat = catOf(id); if (!cat) return;
  if (!COURSES[id]) toast('⏳ Carico il corso…');
  try { await loadCourse(id); }
  catch (e) { toast('⚠️ Non riesco a caricare il corso: controlla la connessione.'); return; }
  useCourse(id);
  if (li === undefined) {
    if (P.cur && P.cur.c === id) li = P.cur.li;
    else { li = LESSONS.findIndex(l => !P.done[l.id]); if (li < 0) li = 0; }
  }
  li = Math.max(0, Math.min(LESSONS.length - 1, li));
  if (!unlocked(li)) { li = LESSONS.findIndex(l => !P.done[l.id]); if (li < 0) li = 0; }
  openLesson(li, opts);
}
function setPane(p, focus) {
  $('#ws').dataset.pane = p;
  $$('#mtabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.p === p ? 'true' : 'false'));
  if (p === 'code') { renderEditor(); if (focus) setTimeout(() => ta.focus({ preventScroll: true }), 30); }
  if (p === 'lesson') { const el = $('#it' + CUR.i); if (el) setTimeout(() => el.scrollIntoView({ block: 'start' }), 30); }
  window.scrollTo(0, 0);
}
$('#mtabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setPane(b.dataset.p); });
$('#goHome').onclick = showHome;
$('#btnStart').onclick = () => { if (P.cur && P.cur.c) openCourse(P.cur.c, P.cur.li); else openCourse('c1'); };
function renderHome() {
  const tot = CATALOG.reduce((a, c) => { const s = courseStats(c); a.n += s.n; a.done += s.done; a.min += s.min; return a; }, { n: 0, done: 0, min: 0 });
  const cont = P.cur && P.cur.c ? catOf(P.cur.c) : null;
  $('#btnStart').innerHTML = cont ? `Continua: ${esc(cont.title)} <span aria-hidden="true">→</span>` : 'Inizia da zero <span aria-hidden="true">→</span>';
  $('#heroChip').textContent = `${CATALOG.length} corsi · ${tot.n} lezioni da 20 minuti · da zero a esperto`;
  $('#heroProg').innerHTML = tot.done ? `Hai completato <b>${tot.done} lezioni su ${tot.n}</b><div class="bar" aria-hidden="true"><i style="width:${Math.round(tot.done / tot.n * 100)}%"></i></div>`
    : `${tot.n} lezioni · circa ${Math.round(tot.min / 60)} ore di pratica · ogni lezione dura una sessione di attenzione (20 min)`;
  $('#plan').innerHTML = CATALOG.map((c, i) => {
    const s = courseStats(c), pct = Math.round(s.done / s.n * 100);
    const state = s.done === s.n ? ['ok', 'Completato ✓'] : s.done ? ['', `In corso · ${pct}%`] : ['', c.level || ''];
    return `<article class="card course ${cont && cont.id === c.id ? 'now' : ''}">
      <span class="chip ${state[0]}">${esc(state[1])}</span>
      <div class="n"><span aria-hidden="true">${c.icon}</span> Corso ${i + 1}</div><h3>${esc(c.title)}</h3><p>${esc(c.desc)}</p>
      <div class="meta">${s.n} lezioni · ~${Math.round(s.min / 60 * 10) / 10} h · ${c.engine === 'local' ? 'tutor passo-passo' : 'compilatore g++ reale'}</div>
      <div class="bar" aria-hidden="true"><i style="width:${pct}%"></i></div>
      <details><summary>Programma (${c.modules.length} moduli)</summary><ol>${c.modules.map(m => `<li><b>${esc(m.t)}</b>: ${m.lessons.map(l => esc(l.t)).join(' · ')}</li>`).join('')}</ol></details>
      <button class="btn ${cont && cont.id === c.id ? 'pri' : ''}" data-course="${c.id}">${s.done === s.n ? 'Ripassa' : s.done ? 'Continua' : 'Inizia'} <span aria-hidden="true">→</span></button>
    </article>`;
  }).join('');
}
$('#plan').addEventListener('click', e => { const b = e.target.closest('[data-course]'); if (b) openCourse(b.dataset.course); });

/* ---------- dialoghi ---------- */
function showMap(cid) {
  if (typeof cid !== 'string') cid = COURSE && !$('#ws').classList.contains('hidden') ? COURSE.id : (P.cur && P.cur.c) || 'c1';
  const c = catOf(cid), ls = catLessons(c);
  const box = document.createElement('div');
  let gi = 0;
  box.innerHTML = `<div class="ctabs" role="tablist" aria-label="Corsi">${CATALOG.map((k, i) => { const s = courseStats(k); return `<button role="tab" aria-selected="${k.id === cid}" data-cid="${k.id}"><span aria-hidden="true">${k.icon}</span> ${i + 1}. ${esc(k.title)} <small>${s.done}/${s.n}</small></button>`; }).join('')}</div>`
    + c.modules.map((m, mi) => `<section class="map-mod"><h3><span aria-hidden="true">${m.icon}</span> Modulo ${mi + 1} · ${esc(m.t)}</h3><div class="map-l">${m.lessons.map(l => {
      const li = gi++; const d = P.done[l.id], u = catUnlocked(c, li);
      const st = d ? `<span aria-label="${d.stars} stelle su 3">${'★'.repeat(d.stars)}${'☆'.repeat(3 - d.stars)}</span>` : u ? (P.les[l.id] && P.les[l.id].i ? 'in corso' : `${l.min || 20}′`) : '🔒';
      return `<button data-li="${li}" ${u ? '' : 'disabled'} class="${COURSE && COURSE.id === cid && CUR.li === li && CUR.L ? 'cur' : ''}"><span class="ix">${li + 1}</span><span>${esc(l.t)}</span><span class="st">${st}</span></button>`;
    }).join('')}</div></section>`).join('')
    + `<p style="color:var(--muted);font-size:.9rem">Ogni lezione dura circa 20 minuti: una sessione di attenzione piena. Le lezioni di un corso si sbloccano una alla volta; la prima lezione di ogni corso è sempre aperta, così puoi partire dal livello che fa per te. Nelle impostazioni puoi sbloccare tutto.</p>`;
  box.addEventListener('click', e => {
    const t = e.target.closest('[data-cid]'); if (t) { showMap(t.dataset.cid); return; }
    const b = e.target.closest('[data-li]'); if (!b) return;
    closeDlg(); const li = +b.dataset.li;
    openCourse(cid, li, { restart: !!P.done[ls[li].id] && !(COURSE && COURSE.id === cid && CUR.li === li) });
  });
  openDlg('Mappa dei corsi', box);
}
$('#btnMap').onclick = showMap; $('#btnMap2').onclick = showMap;
function showBadges() {
  const l = level();
  const html = `<p>Hai <b>${P.xp} XP</b>: livello ${l.i + 1}, <b>${l.name}</b>${l.next ? ` (prossimo livello a ${l.next} XP)` : ''}.</p>
  <p style="color:var(--muted);font-size:.9rem">Programmi eseguiti: ${P.stats.runs} · Errori corretti: ${P.stats.fixes} · Sfide vinte: ${P.stats.sfide}</p>
  <div class="badges">${BADGES().map(b => `<div class="badge ${P.badges[b.id] ? '' : 'lock'}"><div class="bi" aria-hidden="true">${b.i}</div><b>${esc(b.t)}</b><small>${esc(b.d)}</small><span class="sr">${P.badges[b.id] ? 'ottenuto' : 'non ancora ottenuto'}</span></div>`).join('')}</div>`;
  const foot = [{ t: 'Attestato 🎓', f: showCert }, { t: 'Chiudi', pri: true }];
  openDlg('Traguardi', html, foot);
}
$('#btnBadges').onclick = showBadges;
function showSet() {
  const s = P.set;
  const box = document.createElement('div'); box.className = 'set';
  box.innerHTML = `
  <div class="row"><label for="sTheme"><span>Tema<small>Chiaro, scuro o come il dispositivo</small></span></label><select id="sTheme"><option value="auto">Automatico</option><option value="light">Chiaro</option><option value="dark">Scuro</option></select></div>
  <div class="row"><label for="sCon"><span>Alto contrasto<small>Colori più netti, utile con poca luce o problemi di vista</small></span></label><span class="sw"><input type="checkbox" id="sCon" role="switch"></span></div>
  <div class="row"><label for="sFs"><span>Dimensione del testo<small id="sFsV"></small></span></label><input type="range" id="sFs" min="0.85" max="1.5" step="0.05"></div>
  <div class="row"><label for="sRead"><span>Testo più leggibile<small>Più spazio tra lettere e righe (aiuta con la dislessia)</small></span></label><span class="sw"><input type="checkbox" id="sRead" role="switch"></span></div>
  <div class="row"><label for="sMot"><span>Riduci le animazioni<small>Niente coriandoli e movimenti</small></span></label><span class="sw"><input type="checkbox" id="sMot" role="switch"></span></div>
  <div class="row"><label for="sFoc"><span>Timer di attenzione (20 min)<small>Mostra il timer e propone una pausa di 5 minuti ogni 20</small></span></label><span class="sw"><input type="checkbox" id="sFoc" role="switch"></span></div>
  <div class="row"><label for="sUnl"><span>Sblocca tutte le lezioni<small>Per docenti: accesso libero a ogni lezione</small></span></label><span class="sw"><input type="checkbox" id="sUnl" role="switch"></span></div>
  <div class="row"><span>Azzera i progressi<small>Cancella XP, stelle e badge su questo dispositivo</small></span><button class="btn sm" id="sReset">Azzera</button></div>
  <p style="color:var(--muted);font-size:.88rem;margin:0">Tasti utili nell'editor: <kbd>Ctrl</kbd>+<kbd>Invio</kbd> esegue, <kbd>Tab</kbd> rientra, <kbd>Ctrl</kbd>+<kbd>/</kbd> commenta, <kbd>Esc</kbd> poi <kbd>Tab</kbd> esce dall'editor.</p>`;
  const q = id => $('#' + id, box);
  q('sTheme').value = s.theme; q('sCon').checked = s.contrast === 'high'; q('sFs').value = s.fs; q('sRead').checked = s.readable; q('sMot').checked = s.motion === 'reduce'; q('sUnl').checked = s.unlock; q('sFoc').checked = s.focus !== false;
  q('sFoc').onchange = e => { s.focus = e.target.checked; save(); renderFocus(); };
  const fsv = () => { q('sFsV').textContent = Math.round(s.fs * 100) + '%'; q('sFs').setAttribute('aria-valuetext', Math.round(s.fs * 100) + ' per cento'); }; fsv();
  q('sTheme').onchange = e => { s.theme = e.target.value; applySet(); save(); };
  q('sCon').onchange = e => { s.contrast = e.target.checked ? 'high' : 'normal'; applySet(); save(); };
  q('sFs').oninput = e => { s.fs = +e.target.value; fsv(); applySet(); save(); };
  q('sRead').onchange = e => { s.readable = e.target.checked; applySet(); save(); };
  q('sMot').onchange = e => { s.motion = e.target.checked ? 'reduce' : 'auto'; applySet(); save(); };
  q('sUnl').onchange = e => { s.unlock = e.target.checked; save(); if (CUR.L) $('#btnNextL').disabled = CUR.li === LESSONS.length - 1 || !unlocked(CUR.li + 1); };
  q('sReset').onclick = () => openDlg('Azzerare i progressi?', '<p>Verranno cancellati XP, stelle, badge e il codice salvato di tutte le lezioni. Non si può annullare.</p>', [{ t: 'Annulla' }, { t: 'Sì, azzera tutto', pri: true, f: () => { const set = P.set; P = JSON.parse(JSON.stringify(DEF)); P.set = set; try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) { } renderXP(); showHome(); toast('Progressi azzerati'); } }]);
  openDlg('Impostazioni e accessibilità', box);
}
$('#btnSet').onclick = showSet;
const C1_SKILLS = ['scrivere, compilare ed eseguire programmi C++', 'usare variabili, tipi di dato e operatori', 'leggere dati dalla tastiera e mostrare risultati formattati', 'prendere decisioni con if, else e switch', 'ripetere istruzioni con while, do-while e for', 'leggere i messaggi del compilatore e correggere gli errori'];
function showCert(cid) {
  if (typeof cid !== 'string') cid = COURSE ? COURSE.id : 'c1';
  const c = catOf(cid), ls = catLessons(c), s = courseStats(c);
  if (s.done < s.n) {
    openDlg('Attestato', `<p>L'attestato del corso <b>${esc(c.title)}</b> si sblocca quando completi tutte le ${s.n} lezioni. Ne hai completate <b>${s.done}</b>.</p>
      <p>Attestati ottenuti: ${CATALOG.filter(k => courseStats(k).done === courseStats(k).n).map(k => `<button class="btn sm" data-cert="${k.id}">${k.icon} ${esc(k.title)}</button>`).join(' ') || 'ancora nessuno'}</p>`);
    $$('#dlgB [data-cert]').forEach(b => b.onclick = () => showCert(b.dataset.cert));
    return;
  }
  const box = document.createElement('div');
  const stars = ls.reduce((a, l) => a + P.done[l.id].stars, 0);
  const skills = cid === 'c1' ? C1_SKILLS : (c.skills || []);
  box.innerHTML = `<label for="cName" style="font-weight:600">Il tuo nome e cognome</label>
    <input id="cName" autofocus style="width:100%;min-height:44px;border-radius:10px;border:1px solid var(--line);padding:0 .7em;margin:.3em 0 14px;background:var(--panel2)" value="${esc(P.name)}">
    <div class="cert" id="certPrint"><div class="logo" aria-hidden="true">C++</div><div style="letter-spacing:.2em;font-size:.8rem;text-transform:uppercase;color:#555">Attestato di completamento</div>
    <h2>C++ Academy · Corso ${courseNo(cid)}</h2><div>si certifica che</div><div class="who" id="cWho">${esc(P.name || '________')}</div>
    <div>ha completato il corso <b>${esc(c.title)}</b><br>(${s.n} lezioni, ${c.modules.length} moduli, circa ${Math.round(s.min / 60)} ore) con ${stars} stelle su ${s.n * 3}.</div>
    <ul>${skills.map(k => `<li>${esc(k)}</li>`).join('')}</ul>
    <div class="meta">${new Date().toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' })} · Mind the lab</div></div>`;
  $('#cName', box).addEventListener('input', e => { P.name = e.target.value; $('#cWho', box).textContent = P.name || '________'; save(); });
  openDlg('Il tuo attestato', box, [{ t: 'Chiudi' }, { t: '🖨️ Stampa o salva PDF', pri: true, keep: true, f: () => window.print() }]);
}

/* ---------- timer di attenzione: sessioni da 20 minuti ---------- */
const FOCUS = 20 * 60, BREAK = 5 * 60;
const FT = { on: false, sec: 0, brk: 0, t: 0, warned: false };
function focusTick() {
  if (document.hidden || (dlg.open && !FT.brk)) return;
  if (FT.brk > 0) { FT.brk--; if (!FT.brk) { toast('☕ Pausa finita: si riparte!'); announce('Pausa finita.'); FT.sec = 0; } }
  else if (FT.on) { FT.sec++; if (FT.sec >= FOCUS && !FT.warned && P.set.focus) { FT.warned = true; focusBreak(); } }
  renderFocus();
}
function renderFocus() {
  const b = $('#btnFocus'); if (!b) return;
  b.hidden = !P.set.focus;
  const mm = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  if (FT.brk) { b.innerHTML = `<span aria-hidden="true">☕</span> ${mm(FT.brk)}`; b.className = 'btn ghost focus brk'; b.setAttribute('aria-label', `Pausa in corso, mancano ${mm(FT.brk)}`); return; }
  const left = Math.max(0, FOCUS - FT.sec);
  b.innerHTML = `<span aria-hidden="true">⏱</span> ${mm(left)}`;
  b.className = 'btn ghost focus' + (left === 0 ? ' due' : '');
  b.setAttribute('aria-label', `Sessione di studio: mancano ${mm(left)} alla pausa consigliata`);
}
function focusStart() { FT.on = true; if (!FT.t) FT.t = setInterval(focusTick, 1000); renderFocus(); }
function focusPause() { FT.on = false; }
function focusBreak() {
  openDlg('⏱ 20 minuti di concentrazione!', `<p>L'attenzione piena dura in media circa <b>20 minuti</b>: per questo ogni lezione ha questa durata. Ora il cervello ha bisogno di consolidare quello che hai imparato.</p>
    <p>Consiglio: <b>5 minuti di pausa</b> lontano dallo schermo (alzati, bevi un bicchiere d'acqua). Poi riparti più fresco.</p>`,
    [{ t: 'Continuo ancora un po\'', f: () => { FT.sec = FOCUS - 5 * 60; FT.warned = false; } }, { t: '☕ Faccio 5 minuti di pausa', pri: true, f: () => { FT.brk = BREAK; FT.warned = false; renderFocus(); } }]);
}
$('#btnFocus').onclick = () => {
  const left = Math.max(0, FOCUS - FT.sec);
  openDlg('Sessioni da 20 minuti', `<p>Ogni lezione dura circa <b>20 minuti</b>, la durata media di un ciclo di attenzione piena. Il timer conta il tempo che passi sulle lezioni (si ferma se cambi scheda) e allo scadere ti propone una pausa di 5 minuti.</p>
    <p>${FT.brk ? 'Sei in pausa.' : `Mancano <b>${Math.floor(left / 60)} min</b> alla prossima pausa.`}</p><p style="color:var(--muted);font-size:.9rem">Puoi nascondere il timer nelle impostazioni.</p>`,
    [{ t: 'Azzera il timer', f: () => { FT.sec = 0; FT.brk = 0; FT.warned = false; renderFocus(); } }, { t: 'OK', pri: true }]);
};


/* ---------- dizionario: i termini del corso spiegati in parole semplici ---------- */
const GLOSS = [
  ['Programma', 'Elenco di istruzioni che il computer esegue in ordine, dall\'alto verso il basso.'],
  ['Codice sorgente', 'Il testo del programma scritto in un linguaggio come il C++. Lo leggono le persone e il compilatore.'],
  ['Compilatore', 'Il programma che controlla il codice sorgente e lo traduce in linguaggio macchina. Se trova errori, si ferma e li segnala.'],
  ['Compilare', 'Tradurre il codice sorgente in un programma eseguibile.'],
  ['Eseguire', 'Far partire il programma: il computer svolge le istruzioni una alla volta.'],
  ['Console', 'Il riquadro di testo dove il programma scrive i risultati e dove l\'utente digita i dati.'],
  ['Output', 'Quello che il programma mostra, per esempio con cout.'],
  ['Input', 'I dati che il programma riceve, per esempio dalla tastiera con cin.'],
  ['Istruzione', 'Un singolo comando del programma. In C++ quasi tutte finiscono con il punto e virgola ;'],
  ['#include', 'Riga che porta nel programma una libreria di strumenti già pronti, come <iostream> per cout e cin.'],
  ['Libreria', 'Raccolta di strumenti già scritti da altri: si includono con #include.'],
  ['main', 'La funzione principale: il programma parte sempre dalla prima riga dentro int main() { … }.'],
  ['Blocco', 'Gruppo di istruzioni racchiuso tra graffe { }.'],
  ['Rientro (indentazione)', 'Lo spostamento a destra delle righe dentro un blocco. Al compilatore non serve, alle persone sì: rende chiaro cosa sta dentro cosa.'],
  ['Commento', 'Nota per chi legge il codice, ignorata dal compilatore. Si scrive con // oppure /* … */.'],
  ['Errore di compilazione', 'Il codice non rispetta le regole del C++ (per esempio manca un ;): il programma non parte finché non lo correggi.'],
  ['Errore in esecuzione', 'Il programma è partito ma si blocca mentre lavora, per esempio dividendo per zero.'],
  ['Errore logico (bug)', 'Il programma funziona ma dà un risultato sbagliato: ha fatto esattamente quello che hai scritto, non quello che intendevi.'],
  ['Debug', 'La ricerca e correzione degli errori. Il pulsante 👣 Passo passo è uno strumento di debug.'],
  ['Variabile', 'Una «scatola» con un nome che contiene un valore. Il valore si può leggere e cambiare.'],
  ['Dichiarare', 'Creare una variabile indicando tipo e nome, per esempio int eta;'],
  ['Inizializzare', 'Dare un valore a una variabile nel momento in cui la crei: int eta = 15;'],
  ['Assegnare', 'Mettere un nuovo valore in una variabile con =, per esempio eta = 16;'],
  ['Tipo', 'Il genere di valore che una variabile contiene: int, double, char, bool, string…'],
  ['int', 'Tipo per i numeri interi (senza virgola): 0, 15, -3.'],
  ['double', 'Tipo per i numeri con la virgola, che in C++ si scrive con il punto: 2.5'],
  ['char', 'Tipo per un singolo carattere, scritto tra apici: \'A\''],
  ['bool', 'Tipo che vale true (vero) o false (falso). cout lo stampa come 1 o 0.'],
  ['string', 'Tipo per i testi, scritti tra virgolette: "ciao". Serve #include <string>.'],
  ['Costante (const)', 'Una variabile il cui valore non può più cambiare dopo la dichiarazione.'],
  ['Operatore', 'Simbolo che fa un\'operazione: + - * / % per i calcoli, == < > per i confronti, && || ! per la logica.'],
  ['Divisione intera', 'Dividendo due int il risultato è un int: la parte decimale viene tagliata (7 / 2 vale 3).'],
  ['Modulo (%)', 'Il resto della divisione intera: 7 % 2 vale 1. Serve per esempio a capire se un numero è pari.'],
  ['Conversione (cast)', 'Trasformare un valore in un altro tipo, per esempio static_cast<double>(x).'],
  ['cout', 'Lo schermo (console output). Con << gli si mandano i valori da stampare.'],
  ['cin', 'La tastiera (console input). Con >> il valore digitato finisce in una variabile.'],
  ['endl', 'Manda a capo, come \\n.'],
  ['Prompt', 'Il messaggio che il programma stampa per dire all\'utente cosa scrivere, prima di cin.'],
  ['Condizione', 'Un\'espressione vera o falsa, come eta >= 18. La usano if e i cicli.'],
  ['if / else', 'Esegue un blocco solo se la condizione è vera (if); altrimenti un altro (else).'],
  ['switch', 'Sceglie tra molti casi fissi di una variabile int o char. Ogni caso finisce di solito con break.'],
  ['Ciclo', 'Un blocco che viene ripetuto più volte: while, do-while, for.'],
  ['Iterazione (giro)', 'Una singola ripetizione del blocco di un ciclo.'],
  ['Ciclo infinito', 'Un ciclo la cui condizione non diventa mai falsa: il programma non finisce più.'],
  ['break', 'Esce subito dal ciclo (o dallo switch).'],
  ['continue', 'Salta il resto del giro e passa al giro successivo del ciclo.'],
  ['Contatore', 'Variabile che parte da 0 e aumenta di 1 ogni volta che succede qualcosa.'],
  ['Accumulatore', 'Variabile che parte da 0 e a ogni giro aggiunge un nuovo valore (per esempio la somma).'],
  ['Funzione', 'Un blocco di istruzioni con un nome, che si può richiamare più volte. main è una funzione.'],
  ['Parametro', 'Un valore che una funzione riceve quando la chiami.'],
  ['return', 'Termina la funzione e restituisce un valore a chi l\'ha chiamata.'],
  ['Array / vector', 'Elenchi di valori dello stesso tipo, a cui si accede con un indice che parte da 0 (dal Corso 2).'],
  ['Classe / oggetto', 'Una classe descrive un tipo di oggetto (dati + funzioni); un oggetto è un esemplare concreto (dal Corso 3).'],
  ['Puntatore', 'Una variabile che contiene l\'indirizzo di memoria di un\'altra variabile (dal Corso 4).'],
];
function showGloss() {
  const box = document.createElement('div');
  box.innerHTML = `<label class="sr" for="gq">Cerca un termine</label><input id="gq" class="gq" type="search" placeholder="Cerca un termine (es. variabile, ciclo)…" autocomplete="off" autofocus>
    <dl class="gloss" id="gl"></dl><p class="gl-none" id="glNone" hidden>Nessun termine trovato. Prova con un'altra parola.</p>`;
  const fill = q => {
    const nq = q.trim().toLowerCase();
    const rows = GLOSS.filter(([t, d]) => !nq || (t + ' ' + d).toLowerCase().includes(nq));
    $('#gl', box).innerHTML = rows.map(([t, d]) => `<div><dt>${esc(t)}</dt><dd>${esc(d)}</dd></div>`).join('');
    $('#glNone', box).hidden = rows.length > 0;
  };
  fill('');
  $('#gq', box).addEventListener('input', e => fill(e.target.value));
  openDlg('Dizionario del programmatore', box);
}
$('#btnGloss').onclick = showGloss;

/* ---------- rete di sicurezza: un errore imprevisto non deve bloccare la lezione ---------- */
let errShown = 0;
function softError(e) {
  try { console.error(e); } catch (x) { }
  if (Date.now() - errShown < 8000) return; errShown = Date.now();
  try { CUR.lock = false; if (R) stopRun(); toast('⚠️ Qualcosa è andato storto, ma il tuo codice è salvo. Se il problema continua, ricarica la pagina.'); } catch (x) { }
}
addEventListener('error', e => { if (e && e.error) softError(e.error); });
addEventListener('unhandledrejection', e => softError(e.reason));

/* ---------- avvio ---------- */
applySet(); renderXP(); renderFocus();
document.addEventListener('keydown', e => {
  if (e.key === 'F10' && R && R.trace) { e.preventDefault(); traceGo('step'); return; }
  if (e.key === 'F9' || ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !$('#ws').classList.contains('hidden') && document.activeElement !== ta && !dlg.open)) { e.preventDefault(); runProgram(); }
});
let wasMobile = isMobile();
window.addEventListener('resize', () => { const m = isMobile(); if (m !== wasMobile) { wasMobile = m; if (CUR.L) renderTutor(false); } syncScroll(); });
const params = new URLSearchParams(location.search);
useCourse('c1');
if (params.has('l') || params.has('c')) {
  const cid = catOf(params.get('c')) ? params.get('c') : 'c1';
  const li = Math.max(0, (+params.get('l') || 1) - 1);
  showHome(); openCourse(cid, li, { noFocus: true });
} else showHome();
if ('serviceWorker' in navigator && location.protocol.startsWith('http') && location.hostname !== 'localhost') addEventListener('load', () => {
  navigator.serviceWorker.register('sw.js').then(reg => {
    // nuova versione pubblicata: la si propone, senza ricaricare a sorpresa mentre lo studente scrive
    const offer = w => { if (!w || !navigator.serviceWorker.controller) return; showUpdate(() => { w.postMessage('skipWaiting'); }); };
    if (reg.waiting) offer(reg.waiting);
    reg.addEventListener('updatefound', () => { const w = reg.installing; if (w) w.addEventListener('statechange', () => { if (w.state === 'installed') offer(w); }); });
    setInterval(() => reg.update().catch(() => { }), 30 * 60 * 1000);
  }).catch(() => { });
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (reloaded) return; reloaded = true; save(); location.reload(); });
});
function showUpdate(go) {
  if ($('#upd')) return;
  const d = document.createElement('div'); d.id = 'upd'; d.className = 'upd'; d.setAttribute('role', 'status');
  d.innerHTML = '<span>✨ È pronta una versione aggiornata del corso.</span><button class="btn sm pri">Aggiorna</button><button class="btn sm ghost" aria-label="Più tardi">✕</button>';
  d.querySelector('.pri').onclick = () => { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) { } go(); };
  d.querySelector('.ghost').onclick = () => d.remove();
  document.body.appendChild(d);
}
window.__APP = { P, CUR, COURSES, openLesson, openCourse, mkQ, solveStep, runProgram, verifySfida, curItem, answer, exDone, setPane, get lastRun() { return lastRun; } };
})();
