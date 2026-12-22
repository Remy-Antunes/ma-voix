/* Garde tout dans la tablette pour fonctionner sans wifi. */
const CACHE = 'ma-voix-1';
const OWN = ['./', 'index.html', 'style.css', 'phrases.js', 'tete.js', 'camera.js', 'app.js', 'manifest.webmanifest', 'icone-192.png', 'icone-512.png'];
const LIBS = ['cdn.jsdelivr.net', 'storage.googleapis.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(OWN)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('ma-voix-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

async function save(request, response) {
  if (response.ok || response.type === 'opaque') {
    const copy = response.clone();
    const cache = await caches.open(CACHE);
    await cache.put(request, copy).catch(() => {});
  }
  return response;
}

self.addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (LIBS.includes(url.hostname)) {
    // Versions figées : le cache suffit.
    e.respondWith(caches.match(request).then(hit => hit || fetch(request).then(r => save(request, r))));
  } else if (url.origin === location.origin) {
    // Nos fichiers : version à jour si le wifi répond vite, sinon le cache.
    e.respondWith((async () => {
      const cached = await caches.match(request, { ignoreSearch: true });
      const net = fetch(request).then(r => save(request, r));
      if (!cached) return net;
      net.catch(() => {});
      return Promise.race([
        net.catch(() => cached),
        new Promise(r => setTimeout(() => r(cached), 2500)),
      ]);
    })());
  }
});
