const CACHE_NAME = 'ikai-choetsu-cache-v2';

const APP_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './apple-touch-icon.png',
  './styles/main.css',
  './assets/fonts/DotGothic16-Regular.ttf',
  './assets/icons/apple-touch-icon-180.png',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/icon-192.svg',
  './assets/icons/icon-512.svg',
  './src/main.js',
  './src/config/constants.js',
  './src/core/sort.js',
  './src/core/state.js',
  './src/security/integrity.js',
  './src/data/characters.js',
  './src/data/enemies.js',
  './src/data/pets.js',
  './src/data/equipment.js',
  './src/data/growth.js',
  './src/data/contents.js',
  './src/audio/sfx.js',
  './src/battle/engine.js',
  './src/battle/renderer.js',
  './src/systems/progression.js',
  './src/ui/emblem.js',
  './src/ui/scrollbar.js',
  './src/ui/upperView.js',
  './src/ui/lowerView.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    (async () => {
      const isImmutable = url.pathname.endsWith('.ttf') || url.pathname.endsWith('.svg') || url.pathname.endsWith('.png');
      if (isImmutable) {
        const cached = await caches.match(req);
        if (cached) return cached;
      }
      try {
        const res = await fetch(req);
        if (res && res.status === 200 && res.type === 'basic') {
          const cache = await caches.open(CACHE_NAME);
          cache.put(req, res.clone());
        }
        return res;
      } catch {
        const cached = await caches.match(req);
        return cached || caches.match('./index.html');
      }
    })()
  );
});
