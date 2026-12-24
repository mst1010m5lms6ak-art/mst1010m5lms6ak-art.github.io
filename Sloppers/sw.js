'use strict';
/* 一度開けば通信なしで動くようにする。中身を変えたら VER を上げる */
const VER = 'sl-4';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'css/app.css', 'icons/icon-32.png', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  ...'core paint sprites-heroes data-heroes sculpt sprites-foes sprites-boss worker sprites-world data-world state battle ai rogue save song audio gl zone kits builds worldgen fx icons scenes field ui ui-battle screens screens2 main'.split(' ').map(n => 'js/' + n + '.js')];
self.addEventListener('install', e => e.waitUntil(caches.open(VER).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('sl-') && n !== VER).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
  e.respondWith(caches.open(VER).then(c => c.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request))));
});
