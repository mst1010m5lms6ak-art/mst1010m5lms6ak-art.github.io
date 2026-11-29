const CACHE_NAME = 'ikai-chouetsu-v2.1.0';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/app-icon.svg',
  './styles/tokens.css',
  './styles/layout.css',
  './styles/components.css',
  './src/core/security.js',
  './src/core/bignum.js',
  './src/core/audio.js',
  './src/data/config.js',
  './src/data/characters.js',
  './src/data/relics.js',
  './src/data/realms.js',
  './src/engine/state.js',
  './src/engine/battle.js',
  './src/engine/canvasRenderer.js',
  './src/ui/svgEmblem.js',
  './src/ui/scrollbar.js',
  './src/ui/gestures.js',
  './src/ui/upperViewport.js',
  './src/ui/lowerPanels.js',
  './src/ui/app.js'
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

// Network-First + オフライン時キャッシュ自動フォールバック
// ・オンライン時は常に最新版を取得しキャッシュも同時更新
// ・オフライン時はキャッシュから即座に100%起動・動作
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(req, { cache: 'no-store' }).then((res) => {
      if (res && res.status === 200 && res.type === 'basic') {
        const copy = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
      }
      return res;
    }).catch(() => caches.match(req).then((cached) => cached || caches.match('./index.html')))
  );
});
