// Réseau d'abord, cache en secours : l'application s'ouvre même sans réseau au milieu d'un champ.
const CACHE = 'chineur-2';
const FICHIERS = ['./', 'style.css', 'app.js', 'calcul.js', 'stockage.js', 'camera.js', 'direct.js', 'suivi.js', 'manifest.webmanifest',
  'polices/bricolage.woff2', 'polices/marqueur.woff2', 'icones/icone.svg', 'icones/icone-192.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((cles) => Promise.all(cles.filter((c) => c.startsWith('chineur-') && c !== CACHE).map((c) => caches.delete(c))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const rep = await fetch(e.request, { signal: AbortSignal.timeout(4000) });
      if (rep.ok) cache.put(e.request, rep.clone());
      return rep;
    } catch {
      return (await cache.match(e.request, { ignoreSearch: true })) ?? Response.error();
    }
  })());
});
