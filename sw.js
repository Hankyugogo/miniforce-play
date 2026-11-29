// 미니특공대 게임을 폰에 저장해 인터넷 없이 돌린다(r26, 서비스 워커).
// 주소가 바뀌면 브라우저가 다른 것으로 보므로 이 파일은 이름에 날짜·판 번호를 붙이지 않는다(index.html과 같다).
// 게임 화면이 'sw.js?v=<저장 목록 판>'으로 등록한다. 저장 목록(offline-files.json)이 바뀌면 판이 바뀌어 새로 받는다.
// 저장 목록은 scripts/261124_offline-pack_r1.py가 만든다. 밖으로 보내는 것은 없고 이 주소의 파일만 다룬다.
// r27: 이름에 판 번호가 붙은 파일(게임 HTML·3d 모듈·three·음성·그림)은 저장분을 바로 쓰고, 이름이 고정된 입구 파일만 서버에 먼저 물어본다(1.2초).
//      r26은 html·js·json을 모두 서버에 먼저 물어(3초) 밖에서 Tailscale이 꺼져 있으면 모듈마다 3초씩 기다릴 수 있었다.
const VERSION = new URL(location.href).searchParams.get('v') || 'dev';
const CACHE = 'mf-' + VERSION;
const BARE = u => new URL(u, location.href).href.split(/[?#]/)[0];
async function tell(msg) {
  for (const c of await self.clients.matchAll({ includeUncontrolled: true, type: 'window' })) c.postMessage(Object.assign({ mf: 'off', v: VERSION }, msg));
}
// 저장: 목록의 파일을 여섯 개씩 받아 넣는다. 중간에 끊겼다가 다시 하면 받은 것은 건너뛴다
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
// 새 판을 다 받았으면 예전 저장분을 지우고 바로 쓴다
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('mf-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
  const n = (await (await caches.open(CACHE)).keys()).length;
  tell({ ready: true, done: n, total: n });
})()));
// 입구 파일(index.html, 저장 목록, 음성 목록, manifest)은 서버에 닿으면 새것을, 1.2초 안에 안 닿으면 저장분을 쓴다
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
    // r30: 폴더 주소(…/miniforce-play/)로 열었는데 저장분에 그 주소가 없으면 index.html 저장분을 준다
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
