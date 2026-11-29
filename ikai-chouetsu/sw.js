'use strict';

const CACHE_NAME = 'ikai-chouetsu-v1.0.1';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './assets/fonts/DotGothic16-Regular.ttf',
  './assets/icons/apple-touch-icon.png',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './css/reset-safearea.css',
  './css/layout.css',
  './css/stage.css',
  './css/deck.css',
  './js/main.js',
  './js/security.js',
  './js/format.js',
  './js/icons.js',
  './js/data/aspects.js',
  './js/data/units.js',
  './js/data/enemies.js',
  './js/data/relics.js',
  './js/data/circuits.js',
  './js/data/guide-meta.js',
  './js/engine/state.js',
  './js/engine/battle.js',
  './js/engine/vfx-canvas.js',
  './js/ui/stage-view.js',
  './js/ui/deck-view.js',
  './js/ui/sheet-view.js',
  './js/ui/gestures.js',
  './js/ui/scrollbar.js'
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
  // セキュリティ対策: 同一オリジンのみキャッシュ対象
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (!res || res.status !== 200 || res.type !== 'basic') {
          return res;
        }
        const clone = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
        return res;
      }).catch(() => {
        if (req.mode === 'navigate') {
          return caches.match('./index.html');
        }
        return new Response('', { status: 503, statusText: 'Offline' });
      });
    })
  );
});
