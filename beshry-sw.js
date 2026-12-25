/* كاش التطبيق
   - التنقل وملفات الكود (beshry.js, beshry.css, db.js) = من الشبكة الأول، والكاش احتياطي.
   - الباقي (أيقونات، منافيست، خطوط) = من الكاش الأول.
   كل نشر بيغيّر رقم النسخة، فالقديم بيتمسح بالكامل. */
const CACHE = 'beshry-app-v67';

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
  './fonts/readex-ar.woff2',
  './fonts/mark-ar.woff2',
  './fonts/readex-lat.woff2'
];

/* الكود بيتغير مع كل نشر، فمينفعش يتقدم من الكاش. */
/* beshry-config.js فوق القايمة: فيه مفاتيح التشغيل (flags)، ولازم أي تغيير
   فيها يوصل للجهاز على طول من غير ما نغيّر رقم النسخة. */
const NETWORK_FIRST = ['beshry-config.js', 'beshry-v40.js', 'beshry-v39.js', 'beshry.js', 'beshry.css', 'db-v41.js', 'db-v39.js', 'db.js'];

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

// cache bump v61

// cache bump v64

// cache bump v66
// cache bump v67
