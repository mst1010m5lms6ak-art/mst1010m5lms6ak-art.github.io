/* 異界超越 Service Worker — Same-Origin Static Whitelist Cache Only */
'use strict';

const CACHE_NAME = 'ikai-chouetsu-v1.1.0';

const PRECACHE_URLS = [
  './',
  './index.html',
  './styles.css',
  './manifest.webmanifest',
  './apple-touch-icon.png',
  './icon-192.png',
  './icon-512.png',
  './js/security.js',
  './js/data_constants.js',
  './js/data_chars.js',
  './js/data_enemies.js',
  './js/data_equips.js',
  './js/data_areas.js',
  './js/data_synergy.js',
  './js/data_help.js',
  './js/sort_filter.js',
  './js/storage.js',
  './js/state.js',
  './js/assets.js',
  './js/audio.js',
  './js/vfx.js',
  './js/battle.js',
  './js/renderer.js',
  './js/ui_core.js',
  './js/ui_battle.js',
  './js/ui_party_equip.js',
  './js/ui_codex_sub.js',
  './js/main.js',
  './assets/ui_panel_main.png',
  './assets/ui_panel_sub.png',
  './assets/ui_panel_dark.png',
  './assets/ui_btn_normal.png',
  './assets/ui_btn_press.png',
  './assets/ui_btn_accent.png',
  './assets/ui_btn_disabled.png',
  './assets/ui_tab_normal.png',
  './assets/ui_tab_active.png',
  './assets/ui_gauge_frame.png',
  './assets/ui_banner.png',
  './assets/icons_attr_race.png',
  './assets/icons_class_slot.png',
  './assets/icons_status.png',
  './assets/icons_ui.png',
  './assets/char_suzune.png',
  './assets/char_lina.png',
  './assets/char_garou.png',
  './assets/char_baldo.png',
  './assets/char_enji.png',
  './assets/char_marin.png',
  './assets/char_fio.png',
  './assets/char_claire.png',
  './assets/char_nero.png',
  './assets/char_milly.png',
  './assets/slime_fire.png',
  './assets/slime_water.png',
  './assets/slime_wind.png',
  './assets/slime_light.png',
  './assets/slime_dark.png',
  './assets/slime_none.png',
  './assets/boss_slime.png',
  './assets/bg_area1.png',
  './assets/bg_area2.png',
  './assets/bg_area3.png',
  './assets/bg_area4.png',
  './assets/bg_area5.png',
  './assets/bg_area6.png',
  './assets/vfx_suzune.png',
  './assets/vfx_lina.png',
  './assets/vfx_garou.png',
  './assets/vfx_baldo.png',
  './assets/vfx_enji.png',
  './assets/vfx_marin.png',
  './assets/vfx_fio.png',
  './assets/vfx_claire.png',
  './assets/vfx_nero.png',
  './assets/vfx_milly.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k.startsWith('ikai-chouetsu-') && k !== CACHE_NAME)
          .map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Strictly serve same-origin requests only (zero external caching/proxying)
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      caches.match('./index.html', { ignoreSearch: true }).then((cached) => {
        if (cached) return cached;
        return fetch(req);
      })
    );
    return;
  }

  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetch(req);
    })
  );
});
