// 完全オフライン対応＋オンライン自動最新版反映 Service Worker（Network-First + Cache Fallback）
const CACHE_NAME = 'ikai-choetsu-v2-0-0';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/icon.svg',
  './styles/base.css',
  './styles/theme.css',
  './styles/components.css',
  './src/main.js',
  './src/security/sanitize.js',
  './src/security/cryptoStorage.js',
  './src/config/constants.js',
  './src/config/characters.js',
  './src/config/items.js',
  './src/config/enemies.js',
  './src/config/guide.js',
  './src/engine/audio.js',
  './src/engine/progression.js',
  './src/engine/state.js',
  './src/engine/combat.js',
  './src/renderer/icons.js',
  './src/renderer/stageCanvas.js',
  './src/ui/gestures.js',
  './src/ui/upperView.js',
  './src/ui/battleTab.js',
  './src/ui/characterTab.js',
  './src/ui/forgeTab.js',
  './src/ui/summonTab.js',
  './src/ui/codexTab.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Network-First：オンライン時は常に最新ファイルを取得してキャッシュ更新、オフライン時は即座にキャッシュから起動
  event.respondWith(
    fetch(req, { cache: 'no-cache' })
      .then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req).then((cached) => cached || caches.match('./index.html')))
  );
});
