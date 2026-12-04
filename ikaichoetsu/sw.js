/* 異界超越 Service Worker — 同一オリジン・GET・200・basic のみ厳格キャッシュ */
'use strict';

const CACHE_VERSION = 'ikaichoetsu-cache-v5';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/tokens.css',
  './css/layout.css',
  './css/components.css',
  './js/atlas_meta.js',
  './js/security.js',
  './js/storage.js',
  './js/safearea.js',
  './js/scrollbar.js',
  './js/audio.js',
  './js/assets.js',
  './js/data_constants.js',
  './js/data_characters.js',
  './js/data_enemies.js',
  './js/data_equipment.js',
  './js/data_stages.js',
  './js/data_help.js',
  './js/state.js',
  './js/battle_engine.js',
  './js/battle_renderer.js',
  './js/ui_stage.js',
  './js/ui_panels.js',
  './js/main.js',
  './assets/icons/favicon.svg',
  './assets/icons/icon-180.png',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/sprites/chars_atlas.png',
  './assets/sprites/enemies_atlas.png',
  './assets/sprites/bosses_atlas.png',
  './assets/sprites/equip_atlas.png',
  './assets/sprites/icons_atlas.png',
  './assets/sprites/relics_atlas.png',
  './assets/sprites/title_emblem.png',
  './assets/fx/fx_phys_atlas.png',
  './assets/fx/fx_magic_atlas.png',
  './assets/bg/bg_tiles_atlas.png',
  './assets/ui/frame_main.png',
  './assets/ui/frame_sub.png',
  './assets/ui/frame_modal.png',
  './assets/ui/frame_card.png',
  './assets/ui/frame_card_sel.png',
  './assets/ui/frame_card_kiwami.png',
  './assets/ui/frame_slot.png',
  './assets/ui/frame_slot_kiwami.png',
  './assets/ui/parchment.png',
  './assets/ui/btn_pri_n.png',
  './assets/ui/btn_pri_h.png',
  './assets/ui/btn_pri_p.png',
  './assets/ui/btn_pri_d.png',
  './assets/ui/btn_sec_n.png',
  './assets/ui/btn_sec_h.png',
  './assets/ui/btn_sec_p.png',
  './assets/ui/btn_sec_d.png',
  './assets/ui/btn_dng_n.png',
  './assets/ui/btn_dng_p.png',
  './assets/ui/tab_n.png',
  './assets/ui/tab_a.png',
  './assets/ui/nav_n.png',
  './assets/ui/nav_a.png',
  './assets/ui/chip_n.png',
  './assets/ui/chip_a.png',
  './assets/ui/gauge_back.png',
  './assets/ui/gauge_hp.png',
  './assets/ui/gauge_ehp.png',
  './assets/ui/gauge_ct.png',
  './assets/ui/gauge_brk.png',
  './assets/ui/gauge_frame.png',
  './assets/ui/scroll_track.png',
  './assets/ui/scroll_thumb.png',
  './assets/ui/divider_safe.png',
  './assets/ui/divider_mid.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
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
  // 同一オリジンのみ許可（キャッシュポイズニング防止）
  if (url.origin !== self.location.origin) return;
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return;

  // クエリパラメータを無視した正規パスで事前キャッシュと照合
  event.respondWith(
    caches.match(req, { ignoreSearch: false }).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((resp) => {
        if (resp && resp.ok && resp.status === 200 && resp.type === 'basic') {
          const clone = resp.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put(req, clone)).catch(() => {});
        }
        return resp;
      }).catch(() => caches.match('./index.html'));
    })
  );
});
