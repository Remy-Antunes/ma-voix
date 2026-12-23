/*
 * Garde tout dans la tablette pour fonctionner sans wifi.
 * À CHAQUE mise en ligne : augmenter VERSION, sinon la tablette garde l'ancienne version.
 */
const VERSION = 30;
const CACHE = 'ma-voix-' + VERSION;
const LIB_CACHE = 'bibliotheque-visage';
const JS = ['app', 'bandeau', 'base', 'calibrage', 'camera', 'choisir', 'ecran', 'editeur', 'epeler', 'etat', 'famille', 'favoris', 'images', 'menu', 'mouvements', 'navigation', 'phrases', 'reglages', 'souvent', 'stockage', 'tete', 'toucher', 'voix'];
const OWN = ['./', 'index.html', 'style.css', 'manifest.webmanifest', 'icone-192.png', 'icone-512.png', ...JS.map(f => `js/${f}.js`)];
const LIBS = ['cdn.jsdelivr.net', 'storage.googleapis.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];
const isLib = url => LIBS.includes(new URL(url).hostname);

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(OWN.map(u => new Request(u, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const libs = await caches.open(LIB_CACHE);
    for (const key of await caches.keys()) {
      if (!key.startsWith('ma-voix-') || key === CACHE) continue;
      // Évite de retélécharger le suivi du visage (18 Mo).
      const old = await caches.open(key);
      for (const r of await old.keys()) if (isLib(r.url)) await libs.put(r, await old.match(r));
      await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET') return;
  if (isLib(request.url)) {
    e.respondWith((async () => {
      const libs = await caches.open(LIB_CACHE);
      const hit = await libs.match(request);
      if (hit) return hit;
      const r = await fetch(request);
      if (r.ok || r.type === 'opaque') await libs.put(request, r.clone()).catch(() => {});
      return r;
    })());
  } else if (new URL(request.url).origin === location.origin) {
    // Tous nos fichiers viennent de la même version, jamais d'un mélange.
    e.respondWith(caches.open(CACHE).then(c => c.match(request, { ignoreSearch: true })).then(hit => hit || fetch(request)));
  }
});
