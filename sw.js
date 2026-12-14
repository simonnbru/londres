// Service worker : l'app et les billets restent disponibles sans réseau.
const VERSION = 'v1.2.0-202612142240';
const SHELL = `shell-${VERSION}`;
const TILES = 'tiles-v1';
const MEDIA = 'media-v1';

// LISTE-DEBUT (générée par tools/stamp.mjs)
const ASSETS = [
  "./css/app.css",
  "./icons/apple-touch-icon.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./index.html",
  "./js/app.js",
  "./js/config.js",
  "./js/core.js",
  "./js/db.js",
  "./js/geo.js",
  "./js/guide-data.js",
  "./js/icons.js",
  "./js/landmarks.js",
  "./js/program.js",
  "./js/sync.js",
  "./js/util.js",
  "./js/version.js",
  "./js/views/chat.js",
  "./js/views/guide.js",
  "./js/views/map.js",
  "./js/views/onboarding.js",
  "./js/views/parts.js",
  "./js/views/profile.js",
  "./js/views/program.js",
  "./js/views/recap.js",
  "./js/views/tickets.js",
  "./js/views/today.js",
  "./manifest.webmanifest",
  "./vendor/leaflet/images/layers-2x.png",
  "./vendor/leaflet/images/layers.png",
  "./vendor/leaflet/images/marker-icon-2x.png",
  "./vendor/leaflet/images/marker-icon.png",
  "./vendor/leaflet/images/marker-shadow.png",
  "./vendor/leaflet/leaflet.css",
  "./vendor/leaflet/leaflet.js",
  "./vendor/qrcode.mjs"
];
// LISTE-FIN

self.addEventListener('install', (e) => {
  // cache: 'reload' : on ignore le cache HTTP du téléphone (GitHub Pages garde les fichiers 10 min),
  // sinon la nouvelle version pourrait enregistrer d'anciens fichiers.
  e.waitUntil(caches.open(SHELL)
    .then((c) => c.addAll(['./', ...ASSETS].map((u) => new Request(u, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('shell-') && k !== SHELL) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Tuiles de carte : cache d'abord (les zones déjà vues restent dispo hors-ligne)
  if (url.hostname === 'tile.openstreetmap.org') {
    e.respondWith(cacheFirst(TILES, req.url, req));
    return;
  }
  // Photos partagées (stockage Supabase public)
  if (url.pathname.includes('/storage/v1/object/public/')) {
    e.respondWith(cacheFirst(MEDIA, req.url, req));
    return;
  }
  if (url.origin !== location.origin) return; // API : toujours le réseau
  if (url.pathname.endsWith('/version.json')) return; // vérification de version : toujours le réseau

  // Pages : l'app (routage par #)
  if (req.mode === 'navigate') {
    e.respondWith(caches.match('./').then((hit) => hit || fetch(req)));
    return;
  }
  // Fichiers de l'app : cache d'abord, puis réseau
  e.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req, { cache: 'no-cache' }).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(SHELL).then((c) => c.put(req, copy)); }
    return res;
  })));
});

async function cacheFirst(cacheName, key, req) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(key);
  if (hit) return hit;
  try {
    const res = await fetch(req);
    if (res.ok || res.type === 'opaque') cache.put(key, res.clone());
    return res;
  } catch {
    return new Response('', { status: 504 });
  }
}
