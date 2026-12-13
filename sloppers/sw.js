'use strict';

var CACHE_NAME = 'sloppers-cache-v7';

// NEVER include './' directory root in PRECACHE_URLS!
var PRECACHE_URLS = [
  './index.html',
  './manifest.webmanifest',
  './css/base.css',
  './css/ui.css',
  './js/security.js',
  './js/storage.js',
  './js/audio.js',
  './js/input.js',
  './js/data_core.js',
  './js/data_units.js',
  './js/data_world.js',
  './js/state.js',
  './js/ai.js',
  './js/battle.js',
  './js/vfx_ult.js',
  './js/renderer.js',
  './js/ui_top.js',
  './js/ui_screens_a.js',
  './js/ui_screens_b.js',
  './js/ui_screens_c.js',
  './js/app.js',
  './assets/icon_192.png',
  './assets/icon_512.png',
  './assets/vfx_common.png',
  './assets/vfx_ult_parts.png',
  './assets/ui_icons.png',
  './assets/bg_main.png',
  './assets/bg_special.png',
  './assets/ui_panel.png',
  './assets/ui_panel_gold.png',
  './assets/ui_panel_lg.png',
  './assets/ui_panel_gold_lg.png',
  './assets/ui_stage_matte.png',
  './assets/ui_hud_plate.png',
  './assets/ui_btn.png',
  './assets/ui_btn_press.png',
  './assets/ui_btn_primary.png',
  './assets/ui_btn_danger.png',
  './assets/ui_btn_lg.png',
  './assets/ui_btn_lg_primary.png',
  './assets/ui_btn_lg_gold.png',
  './assets/ui_btn_lg_danger.png',
  './assets/ui_btn_lg_press.png',
  './assets/ui_btn_sm.png',
  './assets/ui_btn_sm_active.png',
  './assets/ui_tab.png',
  './assets/ui_tab_active.png',
  './assets/ui_nav_active.png',
  './assets/ui_toggle_off.png',
  './assets/ui_toggle_on.png',
  './assets/ui_gauge_frame.png',
  './assets/ui_divider.png',
  './assets/atlas_h0.png',
  './assets/atlas_h1.png',
  './assets/atlas_h2.png',
  './assets/atlas_h3.png',
  './assets/atlas_h4.png',
  './assets/atlas_h5.png',
  './assets/atlas_e0.png',
  './assets/atlas_e1.png',
  './assets/atlas_e2.png',
  './assets/atlas_b0.png',
  './assets/atlas_b1.png',
  './assets/atlas_b2.png',
  './assets/atlas_b3.png',
  './assets/atlas_b4.png',
  './assets/atlas_b5.png',
  './assets/atlas_b6.png',
  './assets/atlas_b7.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return Promise.all(PRECACHE_URLS.map(function (u) {
        return fetch(new Request(u, { cache: 'reload' })).then(function (resp) {
          if (resp && resp.ok) return cache.put(u, resp);
        });
      }));
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        if (k !== CACHE_NAME) return caches.delete(k);
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

function isCoreAsset(url) {
  return /\.(html|css|js|webmanifest)(\?.*)?$/i.test(url.pathname) || url.pathname.endsWith('/');
}

self.addEventListener('fetch', function (event) {
  if (event.request.method !== 'GET') return;
  var url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  if (isCoreAsset(url)) {
    event.respondWith(
      fetch(event.request, { cache: 'no-store' }).then(function (resp) {
        if (resp && resp.ok) {
          var clone = resp.clone();
          caches.open(CACHE_NAME).then(function (c) { c.put(event.request, clone); });
        }
        return resp;
      }).catch(function () {
        return caches.match(event.request).then(function (hit) {
          return hit || caches.match('./index.html');
        });
      })
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then(function (cached) {
      if (cached) return cached;
      return fetch(event.request).then(function (resp) {
        if (resp && resp.ok) {
          var clone = resp.clone();
          caches.open(CACHE_NAME).then(function (c) { c.put(event.request, clone); });
        }
        return resp;
      });
    })
  );
});
