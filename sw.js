/* كاش بسيط وآمن: التنقل والملفات اللي بتتغيّر = من الشبكة الأول.
   الملفات الثابتة (أيقونات، ستايل) = من الكاش الأول.
   كل نشر بيغيّر رقم النسخة، فالقديم بيتمسح. */
const CACHE = 'beshry-app-v8';
const SHELL = ['./', './index.html', './app.css', './manifest.webmanifest',
  './logo.png', './icon-192.png', './icon-512.png', './icon-180.png', './icon-1024.png', './icon.svg'];
const NETWORK_FIRST = ['app.js', 'db.js'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.all(SHELL.map(u => c.add(u).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

async function networkFirst(req) {
  const c = await caches.open(CACHE);
  try {
    const res = await fetch(req);
    if (res && res.ok) c.put(req, res.clone()).catch(() => {});
    return res;
  } catch (err) {
    const hit = await c.match(req);
    if (hit) return hit;
    if (req.mode === 'navigate') {
      const shell = await c.match('./index.html');
      if (shell) return shell;
    }
    return new Response('', { status: 503, statusText: 'offline' });
  }
}

async function cacheFirst(req) {
  const c = await caches.open(CACHE);
  const hit = await c.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res && res.ok) c.put(req, res.clone()).catch(() => {});
  return res;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  const networkFirstRequest = req.mode === 'navigate' || NETWORK_FIRST.some(f => url.pathname.endsWith(f));
  e.respondWith(networkFirstRequest ? networkFirst(req) : cacheFirst(req));
});
