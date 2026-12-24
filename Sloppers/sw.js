'use strict';
/* 読み込みの控え。中身を変えたら VER を必ず上げる。同じ配信元の別ゲームの控えには触れない */
const VER = '7', PRE = 'sloppers-rpg:', NAME = PRE + VER;
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'css/style.css', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-512m.png', ...['core', 'data-chars', 'data-kits', 'data-world', 'battle', 'calc', 'state', 'pix', 'art-foe', 'crest', 'parts', 'sprite', 'spr-a', 'spr-b', 'spr-c', 'spr-d', 'spr-e', 'map', 'scene', 'fx', 'data-sound', 'audio', 'synth.worker', 'stage', 'save', 'ui-core', 'ui-go', 'ui-battle', 'ui-hero', 'ui-gear', 'ui-misc', 'main'].map(n => `js/${n}.js`)];
const URLS = new Set(FILES.map(f => new URL(f, self.registration.scope).href));
self.addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll([...URLS].map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith(PRE) && n !== NAME).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return; const u = new URL(r.url); if (u.origin !== self.location.origin) return; u.search = ''; u.hash = ''; if (!URLS.has(u.href)) return;
  e.respondWith(caches.open(NAME).then(c => c.match(u.href)).then(h => h || fetch(r)));
});
