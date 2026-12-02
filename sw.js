/* Service worker: app disponibile offline (il Corso 1 funziona interamente senza rete).
   VERSION viene aggiornata da tools/build.mjs a ogni build. */
const VERSION = 'd74523a234';
const CACHE = 'cppacademy-' + VERSION;
const CORE = ['./', 'index.html', 'css/app.css', 'js/interpreter.js', 'js/remote.js', 'js/catalog.js', 'js/content/c1.js', 'js/app.js', 'manifest.webmanifest', 'assets/icon.svg'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('cppacademy-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // il compilatore remoto va sempre in rete
  // stale-while-revalidate: risposta immediata dalla cache, aggiornamento in background
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
