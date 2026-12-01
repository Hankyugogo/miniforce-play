





const VERSION = new URL(location.href).searchParams.get('v') || 'dev';
const CACHE = 'mf-' + VERSION;
const BARE = u => new URL(u, location.href).href.split(/[?#]/)[0];
async function tell(msg) {
  for (const c of await self.clients.matchAll({ includeUncontrolled: true, type: 'window' })) c.postMessage(Object.assign({ mf: 'off', v: VERSION }, msg));
}

self.addEventListener('install', e => e.waitUntil((async () => {
  const list = await (await fetch('./offline-files.json', { cache: 'no-store' })).json();
  const c = await caches.open(CACHE), files = list.files, have = new Set((await c.keys()).map(r => r.url));
  let done = 0;
  for (let i = 0; i < files.length; i += 6) {
    await Promise.all(files.slice(i, i + 6).map(async f => {
      const u = BARE(f);
      if (!have.has(u)) {
        const r = await fetch(u, { cache: 'reload' });
        if (!r.ok) throw new Error(f + ' ' + r.status);
        await c.put(u, r);
      }
      done++;
    }));
    tell({ done, total: files.length });
  }
  await c.put(BARE('./offline-files.json'), new Response(JSON.stringify(list), { headers: { 'Content-Type': 'application/json' } }));
  await self.skipWaiting();
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('mf-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
  const n = (await (await caches.open(CACHE)).keys()).length;
  tell({ ready: true, done: n, total: n });
})()));

const ENTRY = /\/(index\.html|offline-files\.json|manifest\.webmanifest|voice2\/index\.json)?$/;
async function netFirst(req) {
  const c = await caches.open(CACHE);
  try {
    const r = await Promise.race([fetch(req), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 1200))]);
    if (r && r.ok) c.put(BARE(req.url), r.clone());
    return r;
  } catch (err) {
    const m = await c.match(BARE(req.url));
    if (m) return m;
    
    if (new URL(req.url).pathname.endsWith('/')) { const ix = await c.match(BARE('./index.html')); if (ix) return ix; }
    throw err;
  }
}
async function cacheFirst(req) {
  const c = await caches.open(CACHE), m = await c.match(BARE(req.url));
  if (m) return m;
  const r = await fetch(req);
  if (r && r.ok) c.put(BARE(req.url), r.clone());
  return r;
}
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  const fresh = ENTRY.test(url.pathname);
  e.respondWith(fresh ? netFirst(req) : cacheFirst(req));
});
self.addEventListener('message', async e => {
  if (e.data && e.data.mf === 'status') {
    const n = (await (await caches.open(CACHE)).keys()).length;
    e.source.postMessage({ mf: 'off', v: VERSION, ready: true, done: n, total: n });
  }
});
