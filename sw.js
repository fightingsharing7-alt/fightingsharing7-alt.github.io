const CACHE = 'apextune-v1';
const CORE = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];
const CDN = ['cdn.tailwindcss.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(async c => {
    await c.addAll(CORE);
    // Tailwind is needed for the design to work offline
    try { await c.put('https://cdn.tailwindcss.com/', await fetch('https://cdn.tailwindcss.com/', { mode: 'no-cors' })); } catch (_) {}
  }).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Network first, saved copy when offline
self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  const own = url.origin === location.origin;
  if (req.method !== 'GET' || !(own || CDN.includes(url.hostname))) return;
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok || res.type === 'opaque') {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy));
      }
      return res;
    }).catch(async () => (await caches.match(req, { ignoreSearch: own })) || Response.error())
  );
});
