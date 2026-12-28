/* 電波が無くても開けるように、使う物を全部、端末にしまっておく。外のサイトとは一切やり取りしない。
   ファイルを1つでも直したら VERSION を1つ増やす。増やさないと、入れてある端末に新しい絵が届かない。
   自分のパソコン（localhost）で開いた時だけは、いつも新しい方を先に読み、読めない時にしまった物を使う。 */
'use strict';
var VERSION = 10, NAME = 'minichara-dot-' + VERSION, HOME = self.location.hostname === 'localhost';
var FILES = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  'js/dot.js', 'js/bone.js', 'js/eye.js', 'js/chara.js', 'js/hair.js', 'js/pose.js', 'js/slim.js', 'js/motion.js', 'js/battle-chara.js', 'js/chara-kishi.js', 'js/chara-yubin.js', 'js/chara-bike.js', 'js/chara-bike2.js', 'js/chara-kikori.js', 'js/chara-kobushi.js', 'js/chara-shinwa.js', 'js/chara-sf.js', 'js/chara-gakuen.js', 'js/chara-ranobe.js', 'js/teki.js', 'js/teki-slime.js', 'js/teki-ryu.js', 'js/teki-robo.js', 'js/teki-ika.js', 'js/teki-tako.js', 'js/atari.js', 'js/field.js', 'js/rittai.js', 'js/stage.js', 'js/ekaki.js', 'js/butai.js'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(NAME).then(function (c) { return c.addAll(FILES.map(function (f) { return new Request(f, { cache: 'reload' }); })); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (l) { return Promise.all(l.filter(function (n) { return /^minichara-(sanpo|dot)-/.test(n) && n !== NAME; }).map(function (n) { return caches.delete(n); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== self.location.origin) return;
  function kept() { return caches.open(NAME).then(function (c) { return c.match(e.request, { ignoreSearch: true }); }); }
  e.respondWith(HOME ? fetch(e.request).catch(function () { return kept().then(function (r) { return r || Response.error(); }); }) : kept().then(function (r) { return r || fetch(e.request); }));
});
