'use strict';

const CACHE_NAME = 'sloppers-shell-v12';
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
  './assets/sprites/heroes_foot_atlas.png',
  './assets/sprites/heroes_bike_atlas.png',
  './assets/sprites/heroes_mount_atlas.png',
  './assets/sprites/enemy_slime_atlas.png',
  './assets/sprites/enemy_human_atlas.png',
  './assets/sprites/enemy_dragon_atlas.png',
  './assets/sprites/enemy_god_atlas.png',
  './assets/sprites/enemy_fairy_atlas.png',
  './assets/sprites/enemy_beast_atlas.png',
  './assets/sprites/enemy_machine_atlas.png',
  './assets/sprites/boss_big_slime.png',
  './assets/sprites/bosses_new_atlas.png',
  './assets/vfx/vfx_elem_atlas.png',
  './assets/vfx/vfx_ult_core64_atlas.png',
  './assets/vfx/vfx_ult_core112_atlas.png',
  './assets/vfx/vfx_ult_core128_atlas.png',
  './assets/vfx/vfx_ult_new_atlas.png',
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
  './assets/ui/ui_panel_victory.png',
  './assets/ui/ui_panel_ability.png',
  './assets/ui/ui_panel_synergy.png',
  './assets/ui/ui_panel_filter.png',
  './assets/ui/ui_card_item.png',
  './assets/ui/ui_card_item_sel.png',
  './assets/ui/ui_btn_primary.png',
  './assets/ui/ui_btn_secondary.png',
  './assets/ui/ui_btn_emerald.png',
  './assets/ui/ui_btn_cobalt.png',
  './assets/ui/ui_btn_sm.png',
  './assets/ui/ui_btn_pill.png',
  './assets/ui/ui_btn_pill_act.png',
  './assets/ui/ui_btn_nav.png',
  './assets/ui/ui_tab_sub.png',
  './assets/ui/ui_tab_sub_act.png',
  './assets/ui/ui_gauge_hp.png',
  './assets/ui/ui_gauge_break.png',
  './assets/ui/ui_gauge_act.png',
  './assets/ui/ui_gauge_boss.png',
  './assets/ui/ui_slot_icon.png',
  './assets/ui/ui_badge.png',
  './assets/ui/ui_badge_variants.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.allSettled(
        PRECACHE_URLS.map((u) =>
          fetch(new Request(u, { cache: 'reload' }))
            .then((resp) => (resp && resp.ok ? cache.put(u, resp) : null))
            .catch(() => null)
        )
      ))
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
      }).catch(() => caches.open(CACHE_NAME).then((c) => c.match(event.request).then((m) => m || c.match('./index.html'))))
    );
    return;
  }

  // Static images/icons use Cache-First scoped strictly to current CACHE_NAME (never stale caches!)
  event.respondWith(
    caches.open(CACHE_NAME).then((cache) => cache.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(new Request(event.request, { cache: 'reload' })).then((resp) => {
        if (resp && resp.status === 200 && resp.type === 'basic') {
          const clone = resp.clone();
          cache.put(event.request, clone);
        }
        return resp;
      }).catch(() => cache.match('./index.html'));
    }))
  );
});
