'use strict';

const CACHE_NAME = 'sloppers-shell-v7';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon.svg',
  './css/app.css',
  './js/main.js',
  './js/security.js',
  './js/dom.js',
  './js/data/constants.js',
  './js/data/labels.js',
  './js/data/skills.js',
  './js/data/adventurers.js',
  './js/data/materials.js',
  './js/data/equipment.js',
  './js/data/dungeons.js',
  './js/data/goals.js',
  './js/engine/stats.js',
  './js/engine/combat.js',
  './js/engine/forecast.js',
  './js/engine/storage.js',
  './js/state/store.js',
  './js/ui/parts.js',
  './js/ui/upperView.js',
  './js/ui/lowerView.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(
      // Skip the browser's own HTTP cache, or a new version could be stored with leftover old files
      CORE_ASSETS.map((path) => new Request(path, { cache: 'reload' }))
    ))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try {
    url = new URL(req.url);
  } catch {
    return;
  }

  if (url.origin !== self.location.origin) return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(req, { ignoreSearch: false });
      if (cached) return cached;

      try {
        const res = await fetch(req);
        if (res && res.status === 200 && res.type === 'basic') {
          cache.put(req, res.clone());
        }
        return res;
      } catch {
        if (req.mode === 'navigate') {
          const fallback = await cache.match('./index.html');
          if (fallback) return fallback;
        }
        return new Response('', { status: 503, statusText: 'Unavailable' });
      }
    })()
  );
});
