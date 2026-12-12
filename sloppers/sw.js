'use strict';

const CACHE_NAME = 'sloppers-cache-v2';
// Directory root './' is strictly omitted to prevent stale index mismatch
const PRECACHE_URLS = [
  'index.html',
  'manifest.json',
  'css/base.css',
  'css/ui.css',
  'css/screens.css',
  'assets/icon-192.png',
  'assets/icon-512.png',
  'assets/atlas_heroes_a.png',
  'assets/atlas_heroes_b.png',
  'assets/atlas_enemies.png',
  'assets/atlas_bosses_a.png',
  'assets/atlas_bosses_b.png',
  'assets/atlas_vfx_common.png',
  'assets/atlas_vfx_skill3.png',
  'assets/atlas_ui_icons.png',
  'assets/bg_layers_a.png',
  'assets/bg_layers_b.png',
  'assets/bg_layers_c.png',
  'js/core/guard.js',
  'js/core/dom.js',
  'js/core/crypto_save.js',
  'js/core/audio.js',
  'js/data/atlas_meta.js',
  'js/data/constants.js',
  'js/data/roster_data.js',
  'js/data/gear_data.js',
  'js/data/stages_data.js',
  'js/engine/state.js',
  'js/engine/ai.js',
  'js/engine/battle.js',
  'js/engine/renderer.js',
  'js/ui/ui_home.js',
  'js/ui/ui_quest.js',
  'js/ui/ui_battle.js',
  'js/ui/ui_chara.js',
  'js/ui/ui_summon.js',
  'js/ui/ui_codex.js',
  'js/ui/ui_settings.js',
  'js/main.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    for (const u of PRECACHE_URLS) {
      try {
        const res = await fetch(new Request(u, { cache: 'reload' }));
        if (res && res.ok) await cache.put(u, res);
      } catch (_) {
        // Ignore single-asset failure during install so offline boot remains resilient
      }
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Network-First for all same-origin app assets (prevents stale cache pollution while remaining 100% offline-capable)
  event.respondWith((async () => {
    try {
      const fresh = await fetch(new Request(req, { cache: 'no-cache' }));
      if (fresh && fresh.ok) {
        const cache = await caches.open(CACHE_NAME);
        cache.put(req, fresh.clone());
      }
      return fresh;
    } catch (_) {
      const cached = await caches.match(req);
      if (cached) return cached;
      if (req.mode === 'navigate') return caches.match('index.html');
      return new Response('', { status: 503 });
    }
  })());
});
