/* 今いる所のまわりの大地。地面を作る係（tsuchi.js）に、近い区画から順に頼み、できた物を持っておく。遠くなった区画は捨てる。
   高さ・歩けるか・道順は、ここに聞く。絵は stage.js が、ここにある区画を見て描く。
   係を呼べない時（まれ）は、空のまま。その時は始められない事を知らせる */
var Daichi = (function () {
  'use strict';
  var C = Chiri.C, CELL = 2, W = C * CELL, FINE = 4, KEEP = 26, HERE = document.currentScript && document.currentScript.src.replace(/[^\/]*$/, '');
  var man = null, crew = [], drawn = {}, map = new Map(), asked = new Map(), wants = [], hooks = { chunk: null, drop: null, page: null, cliffs: null, map: null }, times = [], broken = null;
  function id(a, b) { return a + ',' + b; }
  function hire(fail) {
    if (man) return; try { crew = [0, 1].map(function () { return { w: new Worker(K.url('js/tsuchi.js')), busy: 0 }; }); } catch (e) { broken = e; if (fail) fail(e); return; }
    man = crew[0].w; crew.forEach(function (h) { h.w.onmessage = function (e) { var d = e.data; if (d.map) hooks.map(d.map, new Uint8ClampedArray(d.data)); else if (d.page !== undefined) { if (!drawn[d.page]) { drawn[d.page] = 1; hooks.page(d.page, new Uint8Array(d.data)); } } else if (d.cliffs) hooks.cliffs(new Uint8Array(d.cliffs)); else { var c = d.chunk; h.busy--; asked.delete(c.id); c.key = c.id; c.x0 = c.cx * C; c.z0 = c.cz * C; c.used = 0; map.set(c.id, c); times.push(Math.round(c.ms)); if (times.length > 60) times.shift(); hooks.chunk(c); more(); } };
    h.w.onerror = function (e) { broken = e; console.error('地面を作る係が止まりました', e.message, e.lineno); if (fail) fail(e); }; }); man.postMessage({ cliffs: true });
  }
  function more() { while (asked.size < 4 && wants.length) { var w = wants.shift(), k = id(w[0], w[1]), h = crew[0].busy <= crew[1].busy ? crew[0] : crew[1]; if (map.has(k) || asked.has(k)) continue; asked.set(k, 1); h.busy++; h.w.postMessage({ ask: [w[0], w[1]], id: k }); } }
  /* (x, z) のまわりに要る区画をそろえる。(tx, tz) は進んでいる向き。前の方を先に作る */
  function look(x, z, tx, tz) {
    if (!man) return; var a0 = Math.floor((x - 24) / C), a1 = Math.floor((x + 24) / C), b0 = Math.floor((z - 46) / C), b1 = Math.floor((z + 30) / C), l = [], i, j; tx = tx || 0; tz = tz || 0;
    for (j = b0; j <= b1; j++) for (i = a0; i <= a1; i++) { var k = id(i, j), c = map.get(k); if (c) { c.used = Date.now(); continue; } if (asked.has(k)) continue; var dx = Math.max(0, i * C - x, x - (i + 1) * C), dz = Math.max(0, j * C - z, z - (j + 1) * C), s = Math.hypot(dx * 1.5, dz) - ((i + 0.5) * C - x) * tx * 0.25 - ((j + 0.5) * C - z) * tz * 0.25; l.push([i, j, s]); }
    wants = l.sort(function (a, b) { return a[2] - b[2]; }); more();
    if (map.size > KEEP) { var old = null; map.forEach(function (c) { if (c.cx >= a0 && c.cx <= a1 && c.cz >= b0 && c.cz <= b1) return; if (!old || c.used < old.used) old = c; }); if (old) { map.delete(old.key); hooks.drop(old); } }
  }
  /* 見える範囲が、もうそろっているか。0〜1 */
  function ready(x, z) { var n = 0, h = 0; for (var j = Math.floor((z - 34) / C); j <= Math.floor((z + 20) / C); j++) for (var i = Math.floor((x - 11) / C); i <= Math.floor((x + 11) / C); i++) { n++; if (map.has(id(i, j))) h++; } return h / n; }
  function at(x, z) { return map.get(id(Math.floor(x / C), Math.floor(z / C))); }
  function height(x, z) { var c = at(x, z); if (!c) return 0; var u = (x - c.x0) * CELL, v = (z - c.z0) * CELL, i = Math.min(W - 1, u | 0), j = Math.min(W - 1, v | 0), k = (j * W + i) * 4, T = c.top; u -= i; v -= j; return (T[k] * (1 - u) + T[k + 1] * u) * (1 - v) + (T[k + 2] * (1 - u) + T[k + 3] * u) * v; }
  function walkable(x, z) { var c = at(x, z); return !!c && c.walk[Math.min(W - 1, (z - c.z0) * CELL | 0) * W + Math.min(W - 1, (x - c.x0) * CELL | 0)] === 1; }
  function free(x, z, x0, z0) { return walkable(x, z) && Math.abs(height(x, z) - height(x0, z0)) <= 0.42; }
  /* その場所の光 [昼, 夕, 夜, まわり] */
  function light(x, z, out) { var c = at(x, z); if (!c) { out[0] = out[1] = out[2] = out[3] = 1; return out; } var i = ((x - c.x0 + 1) * FINE) | 0, j = ((z - c.z0 + 1.2) * FINE) | 0, k = (Math.min(c.span - 1, j) * c.span + Math.min(c.span - 1, i)) * 4; for (var n = 0; n < 4; n++) out[n] = c.light[k + n] / 255; return out; }

  /* 道を探す（A*）。今いる所のまわり 64×64 の中だけ。着けない所を指されたら、行ける中で一番近い所まで */
  var S = 128, cost = new Float32Array(S * S), from = new Int32Array(S * S), mark = new Int32Array(S * S), done = new Int32Array(S * S), turn = 0;
  function route(x0, z0, x1, z1) {
    var ox = Math.floor(x0 * CELL) - S / 2, oz = Math.floor(z0 * CELL) - S / 2, s = S / 2 * S + S / 2, gx = K.clamp(Math.floor(x1 * CELL) - ox, 1, S - 2), gz = K.clamp(Math.floor(z1 * CELL) - oz, 1, S - 2), g = gz * S + gx, heap = [], keys = [], best = s, near = 1e9, count = 0; turn++;
    function X(c) { return (ox + c % S + 0.5) / CELL; } function Z(c) { return (oz + Math.floor(c / S) + 0.5) / CELL; } function linked(a, b) { return walkable(X(b), Z(b)) && Math.abs(height(X(a), Z(a)) - height(X(b), Z(b))) < 0.42; }
    function swap(a, b) { var t = heap[a]; heap[a] = heap[b]; heap[b] = t; t = keys[a]; keys[a] = keys[b]; keys[b] = t; }
    function push(c, k) { var i = heap.length; heap.push(c); keys.push(k); while (i) { var p = (i - 1) >> 1; if (keys[p] <= keys[i]) break; swap(i, p); i = p; } }
    function pop() { var t = heap[0], e = heap.pop(), k = keys.pop(), i = 0; if (heap.length) { heap[0] = e; keys[0] = k; for (;;) { var l = i * 2 + 1, m = i; if (l < heap.length && keys[l] < keys[m]) m = l; if (l + 1 < heap.length && keys[l + 1] < keys[m]) m = l + 1; if (m === i) break; swap(i, m); i = m; } } return t; }
    function guess(c) { return Math.hypot(c % S - gx, Math.floor(c / S) - gz); }
    cost[s] = 0; from[s] = -1; mark[s] = turn; push(s, guess(s));
    while (heap.length && count++ < 6000) {
      var c = pop(), h = guess(c); if (done[c] === turn) continue; done[c] = turn; if (h < near) { near = h; best = c; } if (c === g) break; var cx = c % S, cz = Math.floor(c / S); if (cx < 1 || cz < 1 || cx > S - 2 || cz > S - 2) continue;
      for (var dz = -1; dz < 2; dz++) for (var dx = -1; dx < 2; dx++) { if (!dx && !dz) continue; var n = c + dz * S + dx; if (done[n] === turn || !linked(c, n) || dx && dz && (!linked(c, c + dx) || !linked(c, c + dz * S))) continue; var k = cost[c] + (dx && dz ? 1.414 : 1); if (mark[n] === turn && cost[n] <= k) continue; mark[n] = turn; cost[n] = k; from[n] = c; push(n, k + guess(n)); }
    }
    var list = [], c2 = best; while (c2 >= 0) { list.push([X(c2), Z(c2)]); c2 = from[c2]; } list.reverse(); if (best === g && walkable(x1, z1)) list[list.length - 1] = [x1, z1]; list[0] = [x0, z0];
    var out = [], a = 0; while (a < list.length - 1) { var b = Math.min(list.length - 1, a + 50); while (b > a + 1 && !straight(list[a], list[b])) b--; out.push(list[b]); a = b; } return out;
  }
  function straight(a, b) { var n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 5) || 1, h = height(a[0], a[1]); for (var i = 1; i <= n; i++) { var x = a[0] + (b[0] - a[0]) * i / n, z = a[1] + (b[1] - a[1]) * i / n; if (!walkable(x - 0.12, z - 0.12) || !walkable(x + 0.12, z + 0.12)) return false; var q = height(x, z); if (Math.abs(q - h) > 0.3) return false; h = q; } return true; }
  function clear() { map.forEach(function (c) { hooks.drop(c); }); map.clear(); }
  return { hire: hire, hooks: hooks, look: look, ready: ready, at: at, all: map, height: height, walkable: walkable, free: free, light: light, route: route, straight: straight, clear: clear, chart: function (a, b, u) { crew[1].w.postMessage({ map: [a, b, u] }); }, info: function () { return { have: map.size, wait: wants.length + asked.size, ms: times.slice(-12), broken: broken && String(broken.message || broken) }; } };
})();
