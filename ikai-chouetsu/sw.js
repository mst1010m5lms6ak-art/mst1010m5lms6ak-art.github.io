/* 異界超越 Service Worker — Cache First with redirect rejection & user-approved update */
'use strict';

var CACHE_NAME = 'ikai-chouetsu-v3-4-2';
var PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/reset_safearea.css',
  './css/theme.css',
  './css/layout.css',
  './css/components.css',
  './js/core/config.js',
  './js/core/security.js',
  './js/core/storage.js',
  './js/core/audio.js',
  './js/core/util.js',
  './js/core/state.js',
  './js/data/constants.js',
  './js/data/assets_meta.js',
  './js/data/characters.js',
  './js/data/enemies.js',
  './js/data/bosses.js',
  './js/data/equipment.js',
  './js/data/synergies.js',
  './js/data/areas_events.js',
  './js/data/help_tutorial.js',
  './js/battle/formulas.js',
  './js/battle/background.js',
  './js/battle/engine.js',
  './js/battle/renderer.js',
  './js/ui/shell.js',
  './js/ui/battle_bar.js',
  './js/ui/tab_sortie.js',
  './js/ui/tab_chara.js',
  './js/ui/tab_items.js',
  './js/ui/tab_shop.js',
  './js/ui/tab_codex.js',
  './js/ui/tab_settings.js',
  './js/main.js',
  './assets/icons/icon-64.png',
  './assets/icons/icon-180.png',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/sprites/heroes_bike_atlas.png',
  './assets/sprites/heroes_car_atlas.png',
  './assets/sprites/heroes_skins_atlas.png',
  './assets/sprites/heroes_atlas.png',
  './assets/sprites/enemies_atlas.png',
  './assets/sprites/enemies_big_atlas.png',
  './assets/sprites/bosses_normal_atlas.png',
  './assets/sprites/bosses_event_atlas.png',
  './assets/sprites/bosses_tower_atlas.png',
  './assets/sprites/bosses_raid_atlas.png',
  './assets/sprites/bosses_assault_atlas.png',
  './assets/ui/ui_panels.png',
  './assets/ui/ui_buttons.png',
  './assets/ui/ui_nav_controls.png',
  './assets/ui/ui_gauges.png',
  './assets/ui/ui_slots_badges.png',
  './assets/ui/frame_brass.png',
  './assets/ui/frame_steel.png',
  './assets/ui/frame_codex.png',
  './assets/ui/frame_boss.png',
  './assets/ui/btn_pri_9.png',
  './assets/ui/btn_sec_9.png',
  './assets/ui/btn_dan_9.png',
  './assets/ui/tab_off_9.png',
  './assets/ui/tab_on_9.png',
  './assets/ui/ui_icons.png',
  './assets/ui/status_icons.png',
  './assets/ui/event_tokens.png',
  './assets/ui/equip_icons.png',
  './assets/vfx/vfx_combat.png',
  './assets/vfx/vfx_ult_1.png',
  './assets/vfx/vfx_ult_2.png',
  './assets/bg/ground_tiles_atlas.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return Promise.all(
        PRECACHE_URLS.map(function (url) {
          return fetch(url, { cache: 'no-cache' }).then(function (res) {
            if (!res || !res.ok || res.redirected || res.type !== 'basic') return;
            return cache.put(url, res);
          }).catch(function () {});
        })
      );
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.map(function (k) {
          if (k !== CACHE_NAME) return caches.delete(k);
        })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('message', function (event) {
  if (event && event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(req).then(function (cached) {
      if (cached && !cached.redirected) return cached;
      return fetch(req).then(function (res) {
        if (!res || !res.ok || res.redirected || res.type !== 'basic') return res;
        var clone = res.clone();
        caches.open(CACHE_NAME).then(function (cache) { cache.put(req, clone); }).catch(function () {});
        return res;
      }).catch(function () {
        if (req.mode === 'navigate') return caches.match('./index.html');
        return new Response('', { status: 503, statusText: 'Unavailable' });
      });
    })
  );
});
