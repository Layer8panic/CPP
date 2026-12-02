#!/usr/bin/env node
// Verifica TUTTO il codice del corso con un compilatore vero.
//  - Corso 1: le soluzioni delle sfide passano dall'interprete didattico (js/interpreter.js)
//  - Corsi 2+: ogni esempio «cpp run» con blocco «output» e ogni soluzione di sfida
//    vengono compilati con g++ (-std=c++23 -Wall -Wextra) ed eseguiti con gli input dei test.
//
//   node tools/test-content.mjs            → tutto
//   node tools/test-content.mjs c4         → solo un corso
//   CXX=clang++ node tools/test-content.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { loadCourses } from './build.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CXX = process.env.CXX || 'g++';
const only = process.argv.slice(2).filter(a => !a.startsWith('-'));
const CACHE = path.join(ROOT, '.cache', 'bin');
fs.mkdirSync(CACHE, { recursive: true });
const RUNDIR = path.join(ROOT, '.cache', 'run');  // i programmi che scrivono file lavorano qui
fs.mkdirSync(RUNDIR, { recursive: true });
const norm = s => String(s).replace(/\r/g, '').replace(/[ \t]+\n/g, '\n').replace(/\s+$/, '');
const exe = process.platform === 'win32' ? '.exe' : '';
// std::print su MinGW richiede libstdc++exp (GCC >= 14); su Linux non serve
const LINK = process.platform === 'win32' && !process.env.CXX ? ['-lstdc++exp'] : [];

function run(cmd, args, opts = {}) {
  return new Promise(res => {
    const p = execFile(cmd, args, { timeout: opts.timeout || 60000, maxBuffer: 8 << 20, cwd: opts.cwd }, (err, stdout, stderr) =>
      res({ code: err ? (err.code ?? 1) : 0, killed: err && err.killed, stdout: String(stdout), stderr: String(stderr) }));
    if (p.stdin) p.stdin.on('error', () => {}); // il programma può terminare senza leggere l'input
    if (opts.stdin !== undefined) { p.stdin.write(opts.stdin); }
    p.stdin && p.stdin.end();
  });
}

const builds = new Map();
async function build(code, std) {
  const h = crypto.createHash('sha1').update(std + '\0' + code).digest('hex').slice(0, 16);
  if (builds.has(h)) return builds.get(h);
  const pr = (async () => {
    const bin = path.join(CACHE, h + exe);
    if (fs.existsSync(bin)) return { ok: true, bin };
    const src = path.join(CACHE, h + '.cpp');
    fs.writeFileSync(src, code);
    const r = await run(CXX, [`-std=${std}`, '-O1', '-Wall', '-Wextra', '-pthread', src, '-o', bin, ...LINK], { timeout: 120000 });
    return r.code === 0 ? { ok: true, bin, warn: r.stderr.trim() } : { ok: false, err: r.stderr.split('\n').slice(0, 12).join('\n') };
  })();
  builds.set(h, pr); return pr;
}

async function pool(tasks, n) {
  const res = []; let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (i < tasks.length) { const k = i++; res[k] = await tasks[k](); } }));
  return res;
}

function testCourse1() {
  // js/ è caricato dal browser come script classici: qui li eseguiamo in un contesto vm
  const ctx = {}; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/interpreter.js'), 'utf8') + ';this.CPP=CPP;', ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/content/c1.js'), 'utf8') + ';this.LESSONS=LESSONS;', ctx);
  const CPP = ctx.CPP;
  let fail = 0, n = 0;
  for (const L of ctx.LESSONS) {
    if (!L.sfida) continue;
    const c = CPP.compile(L.sfida.sol);
    if (!c.ok) { fail++; console.log(`✖ c1 ${L.id} soluzione non compila: ${c.error.msg}`); continue; }
    L.sfida.tests.forEach((t, k) => {
      n++;
      const src = t.patch ? CPP.compile(t.patch(L.sfida.sol)) : c;
      const r = CPP.runSync(src, t.in || []);
      const ok = r.ok && (typeof t.out === 'function' ? t.out(r.out) : t.out instanceof RegExp ? t.out.test(r.out) : norm(r.out) === norm(t.out));
      if (!ok) { fail++; console.log(`✖ c1 ${L.id} test ${k + 1}`); }
    });
  }
  console.log(`${fail ? '✖' : '✓'} Corso 1 (interprete): ${n - fail}/${n} test`);
  return fail;
}

async function main() {
  let fail = 0;
  if (!only.length || only.includes('c1')) fail += testCourse1();
  const courses = loadCourses().filter(C => !only.length || only.includes(C.id));
  const tasks = [];
  for (const C of courses) {
    const std = C.std || 'c++23';
    for (const L of C.lessons) {
      L.examples.forEach((ex, k) => {
        if (ex.noverify) return;
        tasks.push(async () => {
          const b = await build(ex.code, std);
          if (!b.ok) return `✖ ${L.file} esempio ${k + 1} non compila:\n${b.err}`;
          if (ex.out === undefined) return null;
          const r = await run(b.bin, [], { stdin: ex.stdin || '', timeout: 20000, cwd: RUNDIR });
          if (norm(r.stdout) !== norm(ex.out)) return `✖ ${L.file} esempio ${k + 1}: output diverso\n--- atteso\n${ex.out}\n--- ottenuto\n${r.stdout}`;
          return null;
        });
      });
      tasks.push(async () => {
        const s = L.sfida;
        const b = await build(s.sol, std);
        if (!b.ok) return `✖ ${L.file} soluzione della sfida non compila:\n${b.err}`;
        const errs = [];
        for (const [k, t] of s.tests.entries()) {
          const r = await run(b.bin, [], { stdin: t.in.length ? t.in.join('\n') + '\n' : '', timeout: 20000, cwd: RUNDIR });
          if (norm(r.stdout) !== norm(t.out)) errs.push(`✖ ${L.file} sfida test ${k + 1}\n--- atteso\n${t.out}\n--- ottenuto\n${r.stdout}${r.stderr}`);
        }
        // il codice di partenza può volutamente non compilare (es. «scrivi la classe»): non viene verificato
        return errs.join('\n') || null;
      });
    }
  }
  const t0 = Date.now();
  const res = await pool(tasks, Math.max(2, os.cpus().length - 1));
  const bad = res.filter(Boolean);
  bad.forEach(b => console.log(b));
  fail += bad.length;
  console.log(`${bad.length ? '✖' : '✓'} Corsi 2+ (${CXX}): ${tasks.length - bad.length}/${tasks.length} controlli in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  process.exit(fail ? 1 : 0);
}
main();
