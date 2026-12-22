// 一度開けば通信なしで遊べるようにする控え置き場。
// ファイルを1つでも変えたら REV を上げる（上げないと古いまま動く）。
const REV = 'r4', NAME = 'sloppers-' + REV;
const FILES = ['./', './index.html', './manifest.webmanifest', './css/style.css', './icons/icon.svg', './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png',
  ...['main', 'ui', 'ui-field', 'ui-menu', 'unit', 'kit', 'art', 'audio', 'run', 'battle', 'acts', 'state', 'rules', 'data-jobs', 'data-talents', 'data-drops', 'data-world-a', 'data-world-b', 'data-world-c', 'data-world-d'].map(n => `./js/${n}.js`)];
const SET = new Set(FILES.map(f => new URL(f, self.location).href));
self.addEventListener('install', e => { e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('sloppers-') && k !== NAME).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== self.location.origin) return; u.search = ''; u.hash = '';
  if (!SET.has(u.href)) return; e.respondWith(caches.open(NAME).then(c => c.match(u.href)).then(m => m || fetch(r)));
});
