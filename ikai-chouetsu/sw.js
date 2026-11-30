const CACHE_NAME = 'ikai-chouetsu-v6.0.0';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './styles/tokens.css',
  './styles/layout.css',
  './styles/components.css',
  './styles/animations.css',
  './src/boot.js',
  './src/main.js',
  './src/config/constants.js',
  './src/data/characters.js',
  './src/data/enemies.js',
  './src/data/pets.js',
  './src/data/equipment.js',
  './src/data/progression.js',
  './src/data/stages.js',
  './src/core/rng.js',
  './src/core/sort.js',
  './src/core/security.js',
  './src/core/storage.js',
  './src/core/audio.js',
  './src/core/state.js',
  './src/battle/ai.js',
  './src/battle/engine.js',
  './src/battle/forecast.js',
  './src/ui/dom.js',
  './src/ui/svg.js',
  './src/ui/fxCanvas.js',
  './src/ui/viewBattle.js',
  './src/ui/viewRoster.js',
  './src/ui/viewSummon.js',
  './src/ui/viewCodex.js',
  './src/ui/viewSettings.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(event.request, clone));
        }
        return res;
      }).catch(() => caches.match('./index.html'));
    })
  );
});
