const CACHE = 'citycafe-v32';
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

// الشبكة أولاً عشان التعديلات تظهر على طول، والكاش لما النت يفصل
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || (u.origin !== location.origin && !CDN.includes(u.hostname))) return;
  e.respondWith(
    fetch(e.request, u.origin === location.origin ? { cache: 'no-store' } : undefined).then(r => {
      if (r.ok || r.type === 'opaque') {
        const copy = r.clone();
        e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy)));
      }
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? caches.match('./index.html') : Response.error())))
  );
});
