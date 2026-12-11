'use strict';
const CACHE_NAME = 'slp-v5-0-0';
const PRECACHE_URLS = [
  'index.html',
  'manifest.webmanifest',
  'css/base.css',
  'css/layout.css',
  'css/ui.css',
  'js/data/atlas_meta.js',
  'js/data/constants.js',
  'js/data/characters.js',
  'js/data/enemies_stages.js',
  'js/data/equipment_synergy.js',
  'js/data/codex_data.js',
  'js/core/safe_area.js',
  'js/core/security_save.js',
  'js/core/storage.js',
  'js/core/audio.js',
  'js/core/gestures.js',
  'js/core/renderer.js',
  'js/core/loop.js',
  'js/game/state.js',
  'js/game/calc.js',
  'js/game/content_rules.js',
  'js/game/battle_ai.js',
  'js/game/battle_engine.js',
  'js/game/summon.js',
  'js/ui/dom.js',
  'js/ui/top_stage.js',
  'js/ui/nav_home.js',
  'js/ui/screen_party.js',
  'js/ui/screen_equip.js',
  'js/ui/screen_sortie.js',
  'js/ui/screen_battle.js',
  'js/ui/screen_summon.js',
  'js/ui/screen_codex.js',
  'js/ui/screen_settings.js',
  'js/main.js',
  'assets/atlas_chars.png',
  'assets/atlas_enemies.png',
  'assets/atlas_vfx.png',
  'assets/atlas_s3_chars.png',
  'assets/atlas_s3_bosses.png',
  'assets/atlas_bg.png',
  'assets/atlas_ui.png',
  'assets/atlas_font.png',
  'assets/pxforge_ui.ttf',
  'assets/icon-192.png',
  'assets/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    for (const url of PRECACHE_URLS) {
      const req = new Request(url, { cache: 'reload' });
      const res = await fetch(req);
      if (res && res.ok) await cache.put(url, res.clone());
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

function isNetworkFirstPath(pathname) {
  return pathname.endsWith('.html') ||
    pathname.endsWith('.css') ||
    pathname.endsWith('.js') ||
    pathname.endsWith('.webmanifest') ||
    pathname.endsWith('/');
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (isNetworkFirstPath(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const net = await fetch(new Request(req, { cache: 'no-store' }));
        if (net && net.ok) await cache.put(req, net.clone());
        return net;
      } catch (_err) {
        const cached = await cache.match(req) || await cache.match('index.html');
        if (cached) return cached;
        return new Response('', { status: 503, statusText: 'Unavailable' });
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(req);
    if (cached) return cached;
    try {
      const net = await fetch(req);
      if (net && net.ok) await cache.put(req, net.clone());
      return net;
    } catch (_err) {
      return new Response('', { status: 503, statusText: 'Unavailable' });
    }
  })());
});
