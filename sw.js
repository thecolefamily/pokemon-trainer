/* Keeps the app working offline and remembers pictures you've already seen. */
/* Raise the number on APP, and the ?v= numbers here and in index.html, with every release.
   This only stores app files and pictures. Progress lives in localStorage and the login database, which this never touches. */
const APP = 'app-v12', PICS = 'pics-v1', TEXT = 'text-v1', MAX_PICS = 700;
const FILES = ['./','index.html','style.css?v=12','treasures.js?v=12','avatar.js?v=12','tank.js?v=12','app.js?v=12','pokedata.js','font-title.woff2','font-body.woff2','icon-192.png','manifest.webmanifest'];
self.addEventListener('install', e => { e.waitUntil(caches.open(APP).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => ![APP,PICS,TEXT].includes(n)).map(n => caches.delete(n)))).then(() => self.clients.claim())); });
async function pics(req) {
  const c = await caches.open(PICS), hit = await c.match(req.url); if (hit) return hit;
  const r = await fetch(req); if (r.ok) { await c.put(req.url, r.clone()); const k = await c.keys(); for (const old of k.slice(0, Math.max(0, k.length - MAX_PICS))) await c.delete(old); } return r;
}
async function fresh(req, name) { const c = await caches.open(name); try { const r = await fetch(req.mode==='navigate' ? req : new Request(req, {cache:'no-cache'})); if (r.ok) await c.put(req.url, r.clone()); return r; } catch (e) { const hit = await c.match(req.url) || await c.match(req.url, {ignoreSearch:true}); if (hit) return hit; throw e; } }
async function stored(req) { const c = await caches.open(TEXT), hit = await c.match(req.url); if (hit) return hit; const r = await fetch(req); if (r.ok) await c.put(req.url, r.clone()); return r; }
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET') return;
  if (u.origin === location.origin) return e.respondWith(fresh(r, APP));
  if (u.href.includes('/PokeAPI/sprites/')) return e.respondWith(pics(r));
  if (/pokemon-species\/\d+\/(index\.json)?$/.test(u.pathname) && +u.pathname.match(/species\/(\d+)/)[1] <= 1025) return e.respondWith(stored(r));
});
