#!/usr/bin/env node
// Compila i corsi in content/ (Markdown) nei moduli JavaScript caricati dall'app.
//   node tools/build.mjs          → genera js/catalog.js e js/content/cN.js, aggiorna la versione del service worker
//   node tools/build.mjs --check  → controlla soltanto (nessun file scritto)
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { parseLesson } from './lib/parse-lesson.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHECK = process.argv.includes('--check');
const rel = p => path.relative(ROOT, p).replace(/\\/g, '/');

export function loadCourses() {
  const dir = path.join(ROOT, 'content');
  const courses = [];
  for (const d of fs.readdirSync(dir).sort()) {
    const cj = path.join(dir, d, 'course.json');
    if (!fs.existsSync(cj)) continue;
    const C = JSON.parse(fs.readFileSync(cj, 'utf8'));
    C.dir = d; C.lessons = []; C.engine = C.engine || 'remote';
    C.modules.forEach((m, mi) => {
      m.files.forEach(f => {
        const file = path.join(dir, d, f);
        if (!fs.existsSync(file)) { if (process.env.DRAFT) { console.warn(`  (manca ${rel(file)})`); return; } throw new Error(`manca il file ${rel(file)}`); }
        const L = parseLesson(fs.readFileSync(file, 'utf8'), rel(file));
        L.id = L.id || `${C.id}-${String(C.lessons.length + 1).padStart(2, '0')}`;
        L.m = mi; L.file = rel(file);
        C.lessons.push(L);
      });
    });
    courses.push(C);
  }
  return courses;
}

function course1() {
  // Il Corso 1 è scritto a mano in JS (passi guidati con controlli del tutor locale).
  const src = fs.readFileSync(path.join(ROOT, 'js/content/c1.js'), 'utf8');
  const ctx = {}; vm.createContext(ctx);
  vm.runInContext(src + '\n;this.MODULES = MODULES; this.LESSONS = LESSONS;', ctx);
  return { id: 'c1', title: 'Fondamenti', icon: '🚀', level: 'Principiante assoluto', engine: 'local', file: 'js/content/c1.js',
    desc: 'Dal primo programma ai cicli: le basi per pensare come un programmatore. Nessuna conoscenza richiesta.',
    modules: ctx.MODULES.map((m, mi) => ({ t: m.t, icon: m.icon, badge: m.badge, lessons: ctx.LESSONS.filter(l => l.m === mi).map(l => ({ id: l.id, t: l.t, min: 20 })) })) };
}

function main() {
  const courses = loadCourses();
  const ids = new Set();
  const catalog = [course1()];
  catalog[0].modules.forEach(m => m.lessons.forEach(l => ids.add(l.id)));
  for (const C of courses) {
    for (const L of C.lessons) { if (ids.has(L.id)) throw new Error(`id duplicato: ${L.id} (${L.file})`); ids.add(L.id); }
    const lessons = C.lessons.map(L => {
      const o = { id: L.id, m: L.m, t: L.t, goal: L.goal, min: L.min, parts: L.parts, sfida: L.sfida, recap: L.recap, snips: L.snips };
      return o;
    });
    const modules = C.modules.map(m => ({ t: m.t, icon: m.icon, badge: m.badge }));
    const payload = { id: C.id, title: C.title, icon: C.icon, engine: C.engine, std: C.std || 'c++23', skills: C.skills || [], modules, lessons };
    const js = `/* File generato da tools/build.mjs a partire da content/${C.dir}/ — non modificare a mano. */\nCPPA.addCourse(${JSON.stringify(payload)});\n`;
    const out = path.join(ROOT, 'js/content', C.id + '.js');
    if (!CHECK) fs.writeFileSync(out, js);
    catalog.push({ id: C.id, title: C.title, icon: C.icon, level: C.level, engine: C.engine, desc: C.desc, skills: C.skills || [], file: `js/content/${C.id}.js`,
      modules: C.modules.map((m, mi) => ({ t: m.t, icon: m.icon, badge: m.badge, lessons: C.lessons.filter(l => l.m === mi).map(l => ({ id: l.id, t: l.t, min: l.min })) })) });
  }
  const catJs = `/* File generato da tools/build.mjs — non modificare a mano. */\nwindow.CATALOG = ${JSON.stringify(catalog)};\n`;
  if (!CHECK) fs.writeFileSync(path.join(ROOT, 'js/catalog.js'), catJs);

  // versione del service worker = hash di tutti i file statici
  if (!CHECK) {
    const files = ['index.html', 'css/app.css', 'js/interpreter.js', 'js/remote.js', 'js/app.js', 'js/catalog.js', ...catalog.map(c => c.file)];
    const h = crypto.createHash('sha1');
    files.forEach(f => { const p = path.join(ROOT, f); if (fs.existsSync(p)) h.update(fs.readFileSync(p)); });
    const swp = path.join(ROOT, 'sw.js');
    if (fs.existsSync(swp)) fs.writeFileSync(swp, fs.readFileSync(swp, 'utf8').replace(/const VERSION = '[^']*';/, `const VERSION = '${h.digest('hex').slice(0, 10)}';`));
  }
  const nL = catalog.reduce((a, c) => a + c.modules.reduce((b, m) => b + m.lessons.length, 0), 0);
  console.log(`✓ ${catalog.length} corsi, ${nL} lezioni (${Math.round(nL * 20 / 60)} ore circa)${CHECK ? ' — solo controllo' : ''}`);
  catalog.forEach(c => console.log(`  ${c.id} ${c.title}: ${c.modules.reduce((b, m) => b + m.lessons.length, 0)} lezioni`));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { main(); } catch (e) { console.error('✖ ' + e.message); process.exit(1); }
}
