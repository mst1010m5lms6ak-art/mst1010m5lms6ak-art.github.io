'use strict';
/* 裏で敵の絵を描いて渡す。本編の動きを止めないため */
importScripts('core.js', 'paint.js', 'sculpt.js', 'sprites-foes.js', 'sprites-boss.js');
onmessage = e => { const q = e.data; const step = () => { const n = q.shift(); if (!n) { close(); return; } const f = G.atlas.src[n]; if (f) { const p = f(); postMessage({ n, w: p.w, h: p.h, d: p.d }, [p.d.buffer]); } setTimeout(step, 4); }; step(); };
