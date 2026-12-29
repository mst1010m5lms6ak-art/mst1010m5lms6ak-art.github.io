/* 一度開いた後は、端末に置いた物だけで動くようにする。中身を変えたら、NAME の数字を上げる */
'use strict';
var NAME = 'sloppers-2';
var JS = ['dot', 'bone', 'eye', 'chara', 'hair', 'pose', 'slim', 'motion', 'battle-chara', 'chara-kishi', 'chara-yubin', 'chara-bike', 'chara-bike2', 'chara-kikori', 'chara-kobushi', 'chara-shinwa', 'chara-sf', 'chara-gakuen', 'chara-ranobe', 'teki', 'teki-slime', 'atari', 'ekaki',
  'kiso', 'moji', 'chiri', 'keshiki', 'katachi', 'tsuchi', 'daichi', 'stage', 'suuchi', 'sodachi', 'ikusa', 'tabi', 'kouka', 'kiroku', 'gamen', 'heya-chizu', 'heya-nakama', 'heya-hoka', 'hajime'];
var FILES = ['./', 'index.html', 'style.css', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'].concat(JS.map(function (n) { return 'js/' + n + '.js'; }));
self.addEventListener('install', function (e) { e.waitUntil(caches.open(NAME).then(function (c) { return c.addAll(FILES.map(function (f) { return new Request(f, { cache: 'reload' }); })); }).then(function () { return self.skipWaiting(); })); });
/* 消すのは、自分の名前の古い物と、前にここへ置いていたドットシミュレーターの物だけ。ほかの物の分には触らない */
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (l) { return Promise.all(l.filter(function (k) { return /^(sloppers|minichara-dot|minichara-sanpo)-/.test(k) && k !== NAME; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  var r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin || u.href.indexOf(self.registration.scope) !== 0) return;
  e.respondWith(caches.open(NAME).then(function (c) { return c.match(r, { ignoreSearch: true }).then(function (m) { return m || fetch(r).catch(function (x) { if (r.mode === 'navigate') return c.match('index.html'); throw x; }); }); }));
});
