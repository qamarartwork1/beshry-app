/* كاش التطبيق
   - التنقل وملفات الكود (beshry.js, beshry.css, db.js) = من الشبكة الأول، والكاش احتياطي.
   - الباقي (أيقونات، منافيست، خطوط) = من الكاش الأول.
   كل نشر بيغيّر رقم النسخة، فالقديم بيتمسح بالكامل. */
const CACHE = 'beshry-app-v18';

/* الملفات اللي بتتخزن مع التثبيت. لازم كلها موجودة فعلًا في الريبو،
   وإلا add() هيفشل ويسيب كاش ناقص. */
const SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './logo-eagle.webp',
  './logo-full.webp',
  './icon-192.png',
  './icon-512.png',
  './icon-1024.png',
  './icon-180.png',
  './favicon-32.png',
  './favicon-16.png',
  './favicon-24.png',
  './fonts/alexandria-var.woff2',
  './fonts/plex-400.woff2',
  './fonts/plex-600.woff2',
  './fonts/plex-700.woff2'
];

/* الكود بيتغير مع كل نشر، فمينفعش يتقدم من الكاش. */
const NETWORK_FIRST = ['beshry.js', 'beshry.css', 'db.js'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.all(SHELL.map(u => c.add(u).catch(err => console.warn('shell skip', u, err && err.message))));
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
    const res = await fetch(req, { cache: 'no-store' });
    if (res && res.ok) c.put(req, res.clone()).catch(() => {});
    return res;
  } catch (err) {
    const hit = await c.match(req, { ignoreSearch: true });
    if (hit) return hit;
    if (req.mode === 'navigate') {
      const shell = await c.match('./index.html', { ignoreSearch: true });
      if (shell) return shell;
    }
    return new Response('', { status: 503, statusText: 'offline' });
  }
}

async function cacheFirst(req) {
  const c = await caches.open(CACHE);
  const hit = await c.match(req, { ignoreSearch: true });
  if (hit) return hit;
  try {
    const res = await fetch(req);
    if (res && res.ok) c.put(req, res.clone()).catch(() => {});
    return res;
  } catch (err) {
    return new Response('', { status: 503, statusText: 'offline' });
  }
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  const path = url.pathname;
  const nf = req.mode === 'navigate' || NETWORK_FIRST.some(f => path.endsWith('/' + f) || path.endsWith(f));
  e.respondWith(nf ? networkFirst(req) : cacheFirst(req));
});
