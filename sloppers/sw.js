'use strict';

const CACHE_NAME = 'sloppers-shell-v6';
const PRECACHE_URLS = [
  './index.html',
  './manifest.webmanifest',
  './css/style.css',
  './js/config.js',
  './js/data_units.js',
  './js/data_world.js',
  './js/security.js',
  './js/audio.js',
  './js/assets.js',
  './js/battle_engine.js',
  './js/battle_renderer.js',
  './js/ui_widgets.js',
  './js/ui_screens.js',
  './js/main.js',
  './assets/icons/icon-180.png',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/game_icons.png',
  './assets/sprites/hero_cedric.png',
  './assets/sprites/hero_ren.png',
  './assets/sprites/hero_aria.png',
  './assets/sprites/hero_haruka.png',
  './assets/sprites/hero_shizuku.png',
  './assets/sprites/hero_claris.png',
  './assets/sprites/slime_fire.png',
  './assets/sprites/slime_water.png',
  './assets/sprites/slime_wind.png',
  './assets/sprites/slime_light.png',
  './assets/sprites/slime_dark.png',
  './assets/sprites/slime_none.png',
  './assets/sprites/boss_big_slime.png',
  './assets/vfx/vfx_elem_fire.png',
  './assets/vfx/vfx_elem_water.png',
  './assets/vfx/vfx_elem_wind.png',
  './assets/vfx/vfx_elem_light.png',
  './assets/vfx/vfx_elem_dark.png',
  './assets/vfx/vfx_elem_none.png',
  './assets/vfx/vfx_ult_cedric_1.png',
  './assets/vfx/vfx_ult_cedric_2.png',
  './assets/vfx/vfx_ult_ren.png',
  './assets/vfx/vfx_ult_aria.png',
  './assets/vfx/vfx_ult_haruka.png',
  './assets/vfx/vfx_ult_shizuku_1.png',
  './assets/vfx/vfx_ult_shizuku_2.png',
  './assets/vfx/vfx_ult_shizuku_3.png',
  './assets/vfx/vfx_ult_claris.png',
  './assets/bg/bg_area1.png',
  './assets/bg/bg_area2.png',
  './assets/bg/bg_area3.png',
  './assets/bg/bg_area4.png',
  './assets/bg/bg_area5.png',
  './assets/bg/bg_area6.png',
  './assets/ui/ui_panel_lg.png',
  './assets/ui/ui_panel_md.png',
  './assets/ui/ui_panel_sm.png',
  './assets/ui/ui_panel_strip.png',
  './assets/ui/ui_panel_log.png',
  './assets/ui/ui_panel_parchment.png',
  './assets/ui/ui_panel_slate.png',
  './assets/ui/ui_panel_crimson.png',
  './assets/ui/ui_card_item.png',
  './assets/ui/ui_card_item_sel.png',
  './assets/ui/ui_btn_primary.png',
  './assets/ui/ui_btn_secondary.png',
  './assets/ui/ui_btn_emerald.png',
  './assets/ui/ui_btn_cobalt.png',
  './assets/ui/ui_btn_sm.png',
  './assets/ui/ui_btn_pill.png',
  './assets/ui/ui_btn_nav.png',
  './assets/ui/ui_tab_sub.png',
  './assets/ui/ui_gauge_hp.png',
  './assets/ui/ui_gauge_break.png',
  './assets/ui/ui_gauge_boss.png',
  './assets/ui/ui_slot_icon.png',
  './assets/ui/ui_badge.png',
  './assets/ui/ui_badge_variants.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.allSettled(PRECACHE_URLS.map((u) => cache.add(u))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const reqUrl = new URL(event.request.url);
  if (reqUrl.origin !== self.location.origin) return;

  // Code/markup files use Network-First (always fresh when online, instant cache fallback offline!)
  const isCode = /\.(html|css|js|webmanifest)$/i.test(reqUrl.pathname) || reqUrl.pathname.endsWith('/');
  if (isCode) {
    event.respondWith(
      fetch(event.request).then((resp) => {
        if (resp && resp.status === 200 && resp.type === 'basic') {
          const clone = resp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return resp;
      }).catch(() => caches.match(event.request).then((c) => c || caches.match('./index.html')))
    );
    return;
  }

  // Static images/icons use fast Cache-First
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((resp) => {
        if (resp && resp.status === 200 && resp.type === 'basic') {
          const clone = resp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return resp;
      }).catch(() => caches.match('./index.html'));
    })
  );
});
