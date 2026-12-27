const CACHE = 'citycafe-v36';
const FILES = ['./', './index.html', './menu.js', './manifest.json', './icon-192.png?v=2', './icon-512.png?v=2'];
const CDN = ['cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(f => c.add(new Request(f, { cache: 'reload' }))))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('citycafe') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// موقعك: الشبكة أولاً بمهلة 2.5 ثانية (يفتح بسرعة حتى لو النت بطيء)، وبعدها النسخة المحفوظة. الملفات الخارجية: المحفوظ أولاً
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || (u.origin !== location.origin && !CDN.includes(u.hostname))) return;
  const same = u.origin === location.origin;
  const net = fetch(e.request, same ? { cache: 'no-store' } : undefined).then(r => {
    if (r.ok || r.type === 'opaque') { const c = r.clone(); e.waitUntil(caches.open(CACHE).then(x => x.put(e.request, c))); }
    return r;
  });
  const cached = () => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? caches.match('./index.html') : null));
  if (!same) { e.respondWith(cached().then(c => c || net.catch(() => Response.error()))); return; }
  const fast = Promise.race([net.then(r => r, () => null), new Promise(res => setTimeout(() => res(null), 2500))]);
  e.respondWith(fast.then(r => r || cached().then(c => c || net.catch(() => Response.error()))));
});
