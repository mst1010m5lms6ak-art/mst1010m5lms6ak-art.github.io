/* 一度開いたあとは、電波がなくても始められるようにする控え役。
   どれかのファイルを直したら VER を必ず変える。変えないと、前の版が出続ける */
'use strict';
const VER = '1.4.1', PRE = 'sloppers-', NAME = PRE + VER, MORE = ['./', 'index.html', 'js/wall.js', 'js/bake.js', 'icon-512.png', 'sound/bamboo.mp3', 'sound/boss.mp3', 'sound/canal.mp3', 'sound/candy.mp3', 'sound/fx.wav', 'sound/grove.mp3', 'sound/lift.mp3', 'sound/memory.mp3', 'sound/mill.mp3', 'sound/night.mp3', 'sound/orbit.mp3', 'sound/reef.mp3', 'sound/road.mp3', 'sound/sand.mp3', 'sound/snow.mp3'];
/* 必要な物の一覧は index.html から拾う。書き足し忘れが起きない */
async function list() { const r = await fetch('index.html', { cache: 'reload' }); if (!r.ok) throw new Error('index'); const h = await r.text(), L = new Set(MORE); for (const m of h.matchAll(/(?:src|href)="([^":?#]+)"/g)) L.add(m[1]); return [...L]; }
self.addEventListener('install', e => e.waitUntil((async () => { const c = await caches.open(NAME), L = await list(); for (let i = 0; i < L.length; i += 8) await Promise.all(L.slice(i, i + 8).map(async u => { const r = await fetch(u, { cache: 'reload', credentials: 'omit' }); if (!r.ok || r.redirected || r.type !== 'basic') throw new Error(u); await c.put(u, r); })); await self.skipWaiting(); })().catch(async x => { await caches.delete(NAME); throw x; })));
/* 同じ住所にある、ほかの作品の控えには触らない */
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith(PRE) && k !== NAME) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('fetch', e => { const q = e.request, u = new URL(q.url); if (q.method !== 'GET' || u.origin !== self.location.origin || !u.href.startsWith(self.registration.scope)) return; e.respondWith((async () => { const c = await caches.open(NAME), hit = await c.match(q, { ignoreSearch: true }); if (hit) return hit; if (q.mode === 'navigate') { const p = await c.match('index.html'); if (p && (u.pathname.endsWith('/') || u.pathname.endsWith('/index.html'))) return p; } return fetch(q); })()); });
