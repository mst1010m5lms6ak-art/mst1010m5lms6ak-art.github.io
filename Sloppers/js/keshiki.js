/* 景色の絵。草木の板と、立体に貼る絵を、12地方ぶん全部コードで描く。裏で動く係の中で、使う地方の分だけ描く。
   PAGE[地方の番号] にその地方の絵、PAGE[12] にどこでも使う絵。1ページ 512×512、全部で 2048×2048 の1枚になる。
   絵は { w, h, data } 。名前と大きさは make を呼ぶまで分からないので、ページごとに描いてから詰める */
var Keshiki = (function () {
  'use strict';
  var rnd = K.rnd, hash = K.hash, noise = K.noise, mix = K.mix, SIDE = 512;
  function canvasOf(w, h, fn) { var d = new Uint8ClampedArray(w * h * 4); for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) { var p = fn(x, y); if (!p) continue; var i = (y * w + x) * 4; d[i] = p[0]; d[i + 1] = p[1]; d[i + 2] = p[2]; d[i + 3] = 255; } return { width: w, height: h, data: d }; }
  function turf(c) { var g = Dot.ramp(c); return [mix(g[3], g[2], 0.80), mix(g[3], g[2], 0.36), g[3], mix(g[3], g[4], 0.26), mix(g[3], g[4], 0.62)]; }
  /* 段の一覧から絵にして、まわりに1ドットの輪郭を付ける。人の輪郭より薄くして、人を前へ出す。t は 0 が空き、それ以外は [色の列, 段] を1つの数にした物 */
  function inked(w, h, t, sets) {
    function at(x, y) { return x < 0 || y < 0 || x >= w || y >= h ? 0 : t[y * w + x]; }
    return canvasOf(w, h, function (x, y) {
      var v = at(x, y), n; if (v) return sets[v >> 3][v & 7];
      n = at(x, y - 1) || at(x - 1, y) || at(x + 1, y) || at(x, y + 1); return n ? mix(sets[n >> 3][0], sets[n >> 3][1], 0.5) : null;
    });
  }
  /* 広葉樹と茂み。
     1. 枝ぶり（丸い葉のかたまりの集まり）を決める  2. かたまりを奥から順に、まず暗い色で塗る  3. その上に、3〜4ドットの葉の形を、下から上へ何枚も重ねる。
     葉の明るさは、かたまりの中の位置（左上ほど明るい）と、木全体での高さで決める。葉の形で塗るので、ぼんやりした綿に見えない
     o: thick 幹の太さ、bloom 花の色（葉のかわりに混ぜる）、gap 枝が見えるすき間 */
  var LEAF = [[[0, 0], [1, 0], [0, 1]], [[0, 0], [1, 0], [2, 0], [1, 1]], [[1, 0], [0, 1], [1, 1]], [[0, 0], [1, 1], [1, 0], [2, 1]]];
  function tree(seed, w, h, trunk, color, o) {
    o = o || {}; var R = rnd(seed), sets = [Dot.ramp(color), Dot.ramp([24, 38, 44]), Dot.ramp(o.bloom || color)], blobs = [], fh = h - trunk, n = trunk ? 9 + (w >> 3) : 5, t = new Uint8Array(w * h), x, y, i, thick = o.thick || 3.4, mid = w / 2;
    function set(x, y, v) { if (x > 0 && y > 0 && x < w - 1 && y < h - (trunk ? 0 : 1)) t[y * w + x] = v; }
    for (i = 0; i < n; i++) { var a = i / n * 6.283 + R() * 0.8, q = 0.55 + R() * 0.45, bw = w * (trunk ? 0.13 + R() * 0.06 : 0.19 + R() * 0.06); blobs.push([mid + Math.cos(a) * q * (mid - bw - 2), fh / 2 + Math.sin(a) * q * (fh / 2 - bw * 0.86 - 1), bw]); }
    for (i = 0; i < (trunk ? 5 : 2); i++) blobs.push([mid + (R() - 0.5) * w * 0.42, fh * (0.30 + R() * 0.34), w * (0.17 + R() * 0.05)]);
    blobs.sort(function (a, b) { return b[1] - a[1]; });
    if (trunk) {
      function limb(x0, y0, x1, y1, r0, r1) { var L = Math.ceil(Math.hypot(x1 - x0, y1 - y0)); for (var k = 0; k <= L; k++) { var u = k / L, r = r0 + (r1 - r0) * u, cx = x0 + (x1 - x0) * u + Math.sin(u * 5 + seed) * 0.7, cy = y0 + (y1 - y0) * u; for (var e = -Math.ceil(r); e <= r; e++) { var v = e / r; if (Math.abs(v) <= 1) set(Math.round(cx + e), Math.round(cy), 8 + (v > 0.45 ? 1 : v > 0.05 ? 2 : hash(Math.round(cx + e) + seed, Math.round(cy) >> 2) > 0.6 ? 2 : v < -0.5 ? 4 : 3)); } } }
      blobs.forEach(function (b, k) { if (k % 2 === 0) limb(mid, fh + 2, b[0], b[1] + b[2] * 0.4, thick * 0.6, 1); });
      if (!o.bare) for (y = Math.floor(fh * 0.55); y < h; y++) { var r = thick + Math.max(0, y - h + 7) * 0.55 + (y < fh ? 0 : 0.2); for (x = Math.floor(mid - r - 1); x <= mid + r + 1; x++) { var e = (x + 0.5 - mid - Math.sin(y / 9) * 0.8) / r; if (Math.abs(e) < 1 && !(y > h - 3 && hash(x, seed) > 0.6)) set(x, y, 8 + (y < fh + 3 ? 1 : e > 0.5 ? 1 : e > 0.1 ? 2 : hash(x + seed, y >> 3) > 0.68 ? 2 : e < -0.55 ? 4 : 3)); } }
    }
    blobs.forEach(function (b, k) {
      var A = b[2], H = A * 0.84, cnt = Math.round(A * H * 0.62), list = [];
      for (y = Math.floor(b[1] - H * 1.1); y < b[1] + H * 1.1; y++) for (x = Math.floor(b[0] - A * 1.1); x < b[0] + A * 1.1; x++) { var dx = (x + 0.5 - b[0]) / A, dy = (y + 0.5 - b[1]) / H; if (dx * dx + dy * dy < 0.86 + (hash((x >> 1) + seed, y >> 1) - 0.5) * 0.44) set(x, y, dy > 0.35 ? 1 : 2); }
      for (i = 0; i < cnt; i++) { var a = R() * 6.283, q = Math.sqrt(R()) * 1.04; list.push([Math.cos(a) * q, Math.sin(a) * q, R(), Math.floor(R() * 4)]); }
      list.sort(function (p, q) { return q[1] - p[1]; });
      list.forEach(function (p) {
        var v = -p[1] * 0.80 - p[0] * 0.46 + (p[2] - 0.5) * 0.85 + (0.46 - (b[1] + p[1] * H) / fh) * 0.75 - (b[0] - mid) / w * 0.5, tone = v > 0.98 ? 5 : v > 0.44 ? 4 : v > -0.16 ? 3 : v > -0.66 ? 2 : 1, flower = o.bloom && p[2] > (trunk ? 0.10 : 0.86) && tone > 1 ? 16 : 0, X = Math.round(b[0] + p[0] * A), Y = Math.round(b[1] + p[1] * H);
        LEAF[p[3]].forEach(function (d) { set(X + d[0], Y + d[1], flower + tone); }); if (tone > 2) set(X + 1, Y + 2, flower + tone - 2 || 1);
      });
    });
    return inked(w, h, t, sets);
  }
  /* 針葉樹。段々の枝。枝先は下がって、とがる */
  function pine(seed, w, h, color) {
    var sets = [Dot.ramp(color), Dot.ramp([22, 34, 36])], t = new Uint8Array(w * h), fh = h - 10, T = 13;
    for (var y = 1; y < h; y++) for (var x = 1; x < w - 1; x++) {
      var e = x + 0.5 - w / 2, k = y / fh, tooth = Math.abs(((x + seed) % 5) - 2) * 0.9, yy = y + tooth, s = (yy % T) / T, r = (0.8 + k * (w / 2 - 3)) * (0.50 + 0.50 * s);
      if (y >= 2 && y < fh + 2 - tooth && Math.abs(e) < r) { var v = -e / (r + 1) * 0.75 + (0.42 - s) * 1.7 + (hash(x * 3 + seed, y) - 0.5) * 0.55 - k * 0.2; t[y * w + x] = v > 0.86 ? 5 : v > 0.42 ? 4 : v > -0.22 ? 3 : v > -0.84 ? 2 : 1; }
      else if (y >= fh && Math.abs(e) < 2.6 + Math.max(0, y - h + 3) * 0.6) t[y * w + x] = 8 + (e > 0.5 ? 2 : 3);
    }
    return inked(w, h, t, sets);
  }
  /* 岩。面を、いくつかの平らな面に割る。面ごとに1つの明るさにし、面の境目に明るい角を1ドット入れる */
  function rock(seed, w, h, color) {
    var sets = [Dot.ramp(color || [36, 12, 58]), Dot.ramp([92, 42, 48])], t = new Uint8Array(w * h), R = rnd(seed), p = [R() * 6, R() * 6], f = [], i;
    for (i = 0; i < 7; i++) f.push([(R() - 0.5) * 1.8, -R() * 1.1, R()]);
    function face(u, v) { var a = 9, q = null; f.forEach(function (k) { var d = Math.hypot(u - k[0], (v - k[1]) * 1.2); if (d < a) { a = d; q = k; } }); return q; }
    for (var y = 1; y < h; y++) for (var x = 1; x < w - 1; x++) {
      var u = (x + 0.5 - w / 2) / (w / 2 - 1), v = (y - h + 1) / (h - 2), edge = 1 + 0.12 * Math.sin(u * 5 + p[0]) - 0.12 * Math.abs(Math.sin(u * 3 + p[1])); if (u * u + v * v > edge) continue;
      var q = face(u, v), lit = -q[0] * 0.7 - (q[1] + 0.45) * 1.1 + (q[2] - 0.5) * 0.4, n = face(u + 2.2 / w, v + 2.2 / h) !== q; t[y * w + x] = y > h - 3 && hash(x + seed, 3) > 0.45 ? 10 : v < -0.55 && noise(x / 4 + seed, y / 3) > 0.62 ? 11 : lit > 0.55 ? n ? 5 : 4 : lit > 0 ? n ? 4 : 3 : lit > -0.6 ? 2 : u > 0.5 ? 1 : 2;
    }
    return inked(w, h, t, sets);
  }
  /* 草の株・葦・しだ。葉を1本ずつ弓なりに描く。tip があれば穂や花を付ける */
  function blades(seed, w, h, n, color, tip, size) {
    var R = rnd(seed), g = Dot.ramp(color), f = tip && Dot.ramp(tip), px = {}, i, y, x, k;
    for (i = 0; i < n; i++) {
      var x0 = w * 0.5 + (R() - 0.5) * w * (h > 14 ? 0.8 : 0.5), lean = (R() - 0.5) * w * 0.7, tall = h * (0.55 + R() * 0.43), tone = 2 + Math.floor(R() * 3);
      for (y = 0; y < tall; y++) { k = y / tall; x = Math.round(x0 + lean * k * k); if (x >= 0 && x < w) px[x + ',' + (h - 1 - y)] = g[k > 0.7 ? Math.min(4, tone + 1) : k < 0.12 ? 1 : k < 0.3 ? 2 : tone]; }
      if (f && i % 2 === 0) { var tx = Math.round(x0 + lean), ty = Math.max(1, Math.round(h - tall)); for (var a = 0; a < size[1]; a++) for (var b = 0; b < size[0]; b++) if (size[0] < 3 || (a + b) % 2 || a === 1 && b === 1) px[(tx + b - (size[0] >> 1)) + ',' + (ty + a)] = a === 1 && b === 1 && size[0] > 2 ? [246, 214, 110] : f[b + a < size[0] ? 4 : 3]; }
    }
    return canvasOf(w, h, function (x, y) { return px[x + ',' + y] || null; });
  }
  /* 崖の縁から垂れる草。長さをばらばらにして、まっすぐな崖の線を消す。上の3ドットは崖の上の草と同じ色なので、つなぎ目が見えない */
  function fringe(seed, w, h, color) {
    var g = turf(color), R = rnd(seed), len = [], l = 5; for (var x = 0; x < w; x++) { if (x % 3 === 0) l = 4 + Math.floor(R() * R() * (h - 5)); len.push(Math.max(3, l - (x % 3 === 1 ? 0 : 2))); }
    return canvasOf(w, h, function (x, y) { return y >= len[x] ? null : y < 2 ? g[2] : y === len[x] - 1 ? g[0] : x % 3 === 0 ? g[1] : y < 4 ? g[4] : g[3]; });
  }
  /* 遺跡の石。丸い柱は、縦の溝と、左上からの光。broken で上が欠ける */
  function letters(rows, sets) { return canvasOf(rows[0].length, rows.length, function (x, y) { return sets[rows[y][x]] || null; }); }
  function repeat(r, n) { return new Array(n).fill(r); }

  /* ===== 立体に貼る絵を作る道具 ===== 1 につき16ドット。まわりの線は引かない */
  function grain(w, h, c, seed, o) {                          // むらのある面。o.line 横の継ぎ目の間隔、o.post 縦の継ぎ目、o.rust 錆や汚れの色
    o = o || {}; var g = Dot.ramp(c), r = o.rust && Dot.ramp(o.rust); return canvasOf(w, h, function (x, y) {
      var a = noise(x / 5 + seed, y / 4), b = hash(x + seed, y + 4), l = o.line && y % o.line === 0, p = o.post && x % o.post === 0;
      if (l || p) return mix(g[2], g[1], 0.35); if (o.line && y % o.line === 1 || o.post && x % o.post === 1) return mix(g[3], g[4], 0.55);
      if (r && noise(x / 7 + seed * 3, y / 6 + 9) > 0.66) return a > 0.5 ? r[3] : r[2]; return b > 0.985 ? mix(g[2], g[3], 0.4) : a > 0.72 ? mix(g[3], g[4], 0.45) : a < 0.27 ? mix(g[2], g[3], 0.68) : g[3];
    });
  }
  function boards(w, h, c, seed, size) { var g = Dot.ramp(c); size = size || 6; return canvasOf(w, h, function (x, y) { var k = Math.floor(y / size), l = y % size, n = noise(x / 13 + k * 7, l * 0.9 + seed), b = mix(g[2], g[4], 0.3 + hash(k, seed) * 0.4); return l === 0 ? g[1] : l === 1 ? mix(b, g[4], 0.5) : (x + k * 17) % 41 === 0 ? g[1] : n > 0.68 ? mix(b, g[4], 0.4) : n < 0.32 ? mix(b, g[2], 0.5) : b; }); }
  function tiles(w, h, c, seed) { var g = Dot.ramp(c); return canvasOf(w, h, function (x, y) { var r = Math.floor(y / 5), l = y % 5, u = (x + (r & 1) * 4) % 8, f = hash(Math.floor((x + (r & 1) * 4) / 8) + seed, r); return l === 4 ? g[1] : u === 0 ? g[1] : l === 0 ? mix(g[3], g[4], 0.7) : f > 0.86 ? g[2] : mix(g[3], g[2], f * 0.5); }); }
  /* 窓の並ぶ壁。lit の色の窓は、暗い時刻に光る（明るい黄や水色のドットは、描く側が光らせる） */
  function windows(w, h, wall, o) {
    o = o || {}; var g = Dot.ramp(wall), sx = o.sx || 12, sy = o.sy || 14, ww = o.ww || 6, wh = o.wh || 7, gl = Dot.ramp(o.glass || [205, 34, 44]), li = o.lit || [[246, 206, 120], [255, 228, 160]], s = o.seed || 1, rate = o.rate === undefined ? 0.4 : o.rate;
    return canvasOf(w, h, function (x, y) {
      var cx = Math.floor(x / sx), cy = Math.floor(y / sy), u = x % sx - ((sx - ww) >> 1), v = y % sy - ((sy - wh) >> 1), n = noise(x / 6 + s, y / 5); if (u < -1 || v < -1 || u > ww || v > wh) return y % sy === 0 ? mix(g[2], g[1], 0.3) : n > 0.7 ? mix(g[3], g[4], 0.4) : n < 0.3 ? mix(g[3], g[2], 0.45) : g[3];
      if (u < 0 || v < 0 || u === ww) return g[1]; if (v === wh) return g[4]; var on = hash(cx + s, cy + s * 3) < rate; if (u === ww >> 1 && o.bar !== false) return on ? mix(li[0], g[1], 0.5) : gl[1]; return on ? (v < 2 ? li[1] : li[0]) : u + v < 4 ? gl[4] : v > wh - 3 ? gl[2] : gl[3];
    });
  }
  function stripes(w, h, a, b, step, slant) { var p = Dot.ramp(a), q = Dot.ramp(b); return canvasOf(w, h, function (x, y) { var k = Math.floor((x + (slant || 0) * y) / step), g = k & 1 ? p : q, u = ((x + (slant || 0) * y) % step + step) % step; return u < 1 ? mix(g[3], g[4], 0.7) : u > step - 2 ? mix(g[3], g[2], 0.6) : hash(x, y >> 1) > 0.94 ? g[2] : g[3]; }); }
  function plain(w, h, c) { var g = Dot.ramp(c); return canvasOf(w, h, function (x, y) { return y === 0 ? g[4] : hash(x + 5, y) > 0.9 ? mix(g[3], g[2], 0.5) : g[3]; }); }
  /* 看板。文字の代わりに、棒と丸の印を並べる。読めない字は書かない */
  function board(w, h, back, ink, seed, glow) { var g = Dot.ramp(back), c = glow || Dot.ramp(ink)[4]; return canvasOf(w, h, function (x, y) { if (x === 0 || y === 0 || x === w - 1 || y === h - 1) return g[1]; if (x === 1 || y === 1) return g[4]; var long = h > w, u = long ? y : x, v = long ? x : y, m = long ? w : h, k = Math.floor((u - 3) / 7), l = (u - 3) % 7; if (u < 3 || u > (long ? h : w) - 5 || v < 3 || v > m - 4 || l > 4) return g[3]; var t = hash(k + seed, 5), q = v - 3, n = m - 7; return (t < 0.33 ? l === 2 || q === n >> 1 : t < 0.66 ? l === 0 || l === 4 || q === 0 || q === n : q % 3 === 0 || l === 2 && q < n - 1) ? c : g[3]; }); }
  /* 光る紙（灯籠、提灯、行灯） */
  function paper(w, h, a, b) { return canvasOf(w, h, function (x, y) { return x === 0 || x === w - 1 || y === 0 || y === h - 1 ? b : (y % 4 === 0) ? mix(a, b, 0.35) : a; }); }
  /* 1枚の板で描く小物。rows は字の絵、sets は字ごとの色 */
  function lay(c) { var o = {}; Object.keys(c).forEach(function (k) { o[k] = typeof c[k][0] === 'number' && c[k].length === 4 ? Dot.ramp(c[k].slice(0, 3))[c[k][3]] : c[k]; }); return o; }
  function fall(seed, w, h, trunk, color, o) { return tree(seed, w, h, trunk, color, o); }
  /* やしの木 */
  function palm(seed, w, h) { var g = Dot.ramp([104, 46, 50]), b = Dot.ramp([30, 36, 52]), t = new Uint8Array(w * h), m = w / 2, R = rnd(seed), x, y, k; function set(x, y, v) { x = Math.round(x); y = Math.round(y); if (x > 0 && y > 0 && x < w - 1 && y < h) t[y * w + x] = v; }
    for (y = 18; y < h; y++) { k = (y - 18) / (h - 18); for (x = -2; x <= 2; x++) set(m + x + Math.sin(k * 2.2) * 5 - 2, y, 8 + (y % 5 === 0 ? 1 : x > 0 ? 2 : x < -1 ? 4 : 3)); }
    for (var i = 0; i < 9; i++) { var a = -2.9 + i / 8 * 2.7 + (R() - 0.5) * 0.2, L = w * 0.46; for (k = 0; k < 1; k += 0.02) { var px = m - 2 + Math.cos(a) * L * k, py = 18 + Math.sin(a) * L * 0.45 * k + k * k * 17; for (var d = 0; d < 5 * Math.sin(k * 2.9) + 1; d++) set(px + (d & 1), py + d, d === 0 ? 5 : d < 2 ? 4 : d < 4 ? 3 : 2); } } return inked(w, h, t, [g, b]); }
  /* 竹 */
  function bamboo(seed, w, h) { var g = Dot.ramp([96, 48, 56]), l = Dot.ramp([88, 46, 54]), t = new Uint8Array(w * h), R = rnd(seed); function set(x, y, v) { if (x > 0 && y > 0 && x < w - 1 && y < h) t[y * w + x] = v; }
    for (var i = 0; i < 4; i++) { var x0 = 5 + Math.floor((w - 12) * (i + R() * 0.6) / 4), top = 3 + Math.floor(R() * 14); for (var y = top; y < h; y++) { var x = x0 + Math.round(Math.sin((h - y) / h * 1.6) * 3 * (R() * 0 + (i & 1 ? 1 : -1))), n = (y + i * 5) % 13 === 0; set(x, y, n ? 1 : 4); set(x + 1, y, n ? 1 : 3); set(x + 2, y, n ? 1 : 2); if (y < h * 0.62 && R() < 0.42) { var s = R() < 0.5 ? -1 : 1, e = 4 + R() * 6; for (var k = 0; k < e; k++) set(x + 1 + s * k, y + Math.round(k * k * 0.09), 8 + (k < 2 ? 2 : k > 4 ? 4 : 3)); } } } return inked(w, h, t, [g, l]); }
  /* 葉の無い木 */
  function dead(seed, w, h, color) { var g = Dot.ramp(color), t = new Uint8Array(w * h), R = rnd(seed); function limb(x, y, a, L, r) { for (var k = 0; k < L; k++) { x += Math.cos(a); y += Math.sin(a); a += (R() - 0.5) * 0.22; for (var d = -Math.ceil(r); d <= r; d++) { var X = Math.round(x + d), Y = Math.round(y); if (X > 0 && Y > 0 && X < w - 1 && Y < h) t[Y * w + X] = d > r * 0.4 ? 1 : d < -r * 0.4 ? 4 : 3; } r *= 0.985; } if (L > 5) { var n = L > 14 ? 3 : 2; for (var i = 0; i < n; i++) limb(x, y, a + (i - (n - 1) / 2) * 0.75 + (R() - 0.5) * 0.3, L * (0.5 + R() * 0.24), r * 0.7); } } limb(w / 2, h - 1, -1.57, h * 0.34, w * 0.055); return inked(w, h, t, [g]); }
  /* さぼてん */
  function cactus(seed, w, h) { var g = Dot.ramp([120, 40, 46]), f = Dot.ramp([330, 50, 88]), t = new Uint8Array(w * h), m = w / 2; function pipe(x, y0, y1, r) { for (var y = y0; y < y1; y++) for (var d = -r; d <= r; d++) { var top = y - y0 < 2 ? r - 1 : r; if (Math.abs(d) <= top) t[y * w + Math.round(x + d)] = (d + r) % 3 === 0 ? 2 : d < -r / 3 ? 4 : d > r / 2 ? 1 : 3; } }
    pipe(m, 4, h, 4); pipe(m - 9, h * 0.34 | 0, h * 0.62 | 0, 2); pipe(m + 9, h * 0.22 | 0, h * 0.5 | 0, 2); for (var x = -9; x < 10; x++) { var y = x < 0 ? h * 0.60 | 0 : h * 0.48 | 0; if (Math.abs(x) > 3) for (var k = 0; k < 4; k++) t[(y + k) * w + Math.round(m + x)] = k === 0 ? 4 : k > 2 ? 1 : 3; } if (seed & 1) { t[3 * w + m] = 12; t[3 * w + m + 1] = 12; t[2 * w + m] = 13; } return inked(w, h, t, [g, f]); }
  /* 結晶 */
  function crystal(seed, w, h, c) { var g = Dot.ramp(c), t = new Uint8Array(w * h), R = rnd(seed); for (var i = 0; i < 4; i++) { var x = w * (0.25 + 0.5 * R()), H = h * (0.5 + R() * 0.48), r = w * (0.09 + R() * 0.07), s = (R() - 0.5) * 0.5; for (var y = 0; y < H; y++) { var k = y / H, q = r * Math.min(1, (1 - k) * 3), cx = x + s * y; for (var d = -Math.ceil(q); d <= q; d++) { var X = Math.round(cx + d); if (X > 0 && X < w - 1) t[(h - 1 - y) * w + X] = d < -q * 0.3 ? 5 : d < q * 0.3 ? 4 : 2; } } } return inked(w, h, t, [g]); }
  /* 彼岸花・綿毛など、茎の先に大きな花が1つ */
  function stalk(w, h, stem, rows, col) { var g = Dot.ramp(stem), c = Dot.ramp(col), n = rows.length, k = rows[0].length, ox = (w - k) >> 1; return canvasOf(w, h, function (x, y) { if (y < n && x >= ox && x < ox + k) { var q = rows[y][x - ox]; if (q !== '.') return c[+q]; } return y >= n - 2 && x === w >> 1 ? (y & 3 ? g[3] : g[2]) : y > h - 5 && (x === (w >> 1) - (h - y > 2 ? 2 : 1)) ? g[3] : null; }); }
  function pole(w, h, c, o) { var g = Dot.ramp(c); return canvasOf(w, h, function (x, y) { var m = w >> 1; if (o && o(x, y)) return o(x, y); return x === m - 1 ? g[4] : x === m ? g[3] : x === m + 1 ? g[1] : null; }); }

  /* ===== 地方ごとの絵 =====
     名前の頭の s は、立体に貼る絵。ほかは立てる板 */
  var ST = [44, 14, 68], WD = [28, 40, 52];
  var PAGE = {
    12: function () {                                         // どこでも使う物
      var k = Dot.ramp(ST), G = Dot.ramp([92, 40, 48]), wd = Dot.ramp(WD), tk = Dot.ramp([24, 38, 46]), rk = Dot.ramp([36, 12, 58]), pad = Dot.ramp([130, 44, 50]);
      return {
        sStone: canvasOf(72, 72, function (x, y) { var a = noise(x / 5 + 3, y / 4), b = hash(x + 9, y + 4); return b > 0.985 ? mix(k[2], k[3], 0.4) : a > 0.72 ? mix(k[3], k[4], 0.6) : a < 0.27 ? mix(k[2], k[3], 0.72) : k[3]; }),
        sMoss: canvasOf(72, 72, function (x, y) { var a = noise(x / 3.4 + 8, y / 3), b = hash((x >> 1) + 2, y); return a < 0.33 ? k[3] : a < 0.40 ? G[2] : b > 0.86 ? mix(G[3], G[4], 0.4) : a > 0.60 ? G[3] : mix(G[2], G[3], 0.6); }),
        sWood: boards(96, 36, WD, 3, 12), sPlank: boards(80, 60, [26, 34, 56], 7), sDark: boards(64, 48, [20, 34, 36], 9),
        sBark: canvasOf(48, 48, function (x, y) { var g = noise(x * 0.8 + 5, y / 9 + 30), s = (x + Math.floor(noise(3, y / 6) * 3)) % 6; return s === 0 ? wd[1] : g > 0.64 ? wd[4] : g < 0.34 ? wd[2] : mix(wd[2], wd[3], 0.6); }),
        sTrunk: canvasOf(96, 84, function (x, y) { var g = noise(x * 0.5 + 15, y / 12 + 60), s = (x + Math.floor(noise(9, y / 7) * 5)) % 9, m = noise(x / 6 + 50, y / 8); return m > 0.70 && y > 30 ? (m > 0.76 ? G[3] : G[2]) : s === 0 ? tk[1] : s === 1 ? tk[4] : g > 0.66 ? tk[4] : g < 0.34 ? tk[2] : tk[3]; }),
        sRing: canvasOf(16, 16, function (x, y) { var r = Math.hypot(x - 7.5, y - 7.5) + (hash(x, y) - 0.5) * 0.5; return r > 7 ? wd[2] : r % 2.4 < 0.8 ? wd[3] : mix(wd[4], wd[5], 0.35); }),
        sRock: canvasOf(96, 80, function (x, y) { var a = noise(x / 6 + 60, y / 5), b = noise((x + y) / 9, (y - x) / 4 + 90); return b > 0.745 ? mix(rk[2], rk[3], 0.62) : a > 0.70 ? mix(rk[3], rk[4], 0.4) : a < 0.28 ? mix(rk[2], rk[3], 0.65) : rk[3]; }),
        sIron: grain(40, 40, [215, 12, 44], 5), sGlass: canvasOf(6, 8, function (x, y) { return x === 0 || x === 5 || y === 0 || y === 7 ? [150, 78, 30] : x > 1 && x < 4 && y > 1 && y < 6 ? [250, 232, 176] : [240, 186, 90]; }),
        sSign: board(20, 9, WD, [30, 30, 20], 2), sTent: stripes(64, 40, [38, 34, 82], [14, 58, 66], 9), sFire: canvasOf(12, 12, function (x, y) { var a = noise(x / 3, y / 3); return a > 0.6 ? [255, 214, 110] : a > 0.4 ? [240, 140, 50] : [120, 44, 26]; }), sGold: grain(40, 24, [42, 62, 84], 4), sRed: grain(48, 24, [8, 62, 62], 6),
        tuftA: blades(2, 10, 8, 7, [92, 44, 58]), tuftB: blades(6, 13, 11, 9, [80, 46, 60]), tuftC: blades(9, 8, 6, 5, [110, 40, 50]), reed: blades(12, 16, 28, 7, [84, 38, 50], [26, 50, 46], [2, 5]),
        white: blades(21, 11, 10, 6, [98, 44, 52], [50, 6, 98], [3, 3]), yellow: blades(33, 10, 9, 6, [92, 46, 54], [48, 68, 98], [3, 3]), bushA: tree(5, 34, 23, 0, [98, 46, 56]), bushB: tree(19, 26, 19, 0, [84, 46, 62]),
        pad: canvasOf(16, 14, function (x, y) { var u = (x - 7.5) / 7.5, v = (y - 6.5) / 6.5, r = u * u + v * v; return r > 1 || Math.abs(u - 0.1) < v * 0.45 && v > 0 ? null : r > 0.78 ? pad[2] : u < -0.1 ? pad[4] : pad[3]; })
      };
    },
    0: function () { return {
      great: tree(23, 176, 178, 44, [104, 44, 44], { thick: 11, bare: true }), cGreat: tree(123, 92, 66, 0, [104, 44, 44]),
      oak: tree(11, 74, 90, 20, [98, 48, 48], { thick: 3.8 }), elm: tree(37, 62, 80, 18, [112, 44, 42]), ash: tree(71, 76, 96, 21, [80, 50, 54], { thick: 3.8 }), pineA: pine(3, 46, 98, [146, 40, 36]), cOak: tree(111, 44, 34, 0, [98, 48, 48]),
      fern: blades(17, 20, 13, 13, [128, 44, 44]), bushP: tree(41, 32, 22, 0, [104, 42, 46], { bloom: [334, 46, 88] }), pink: blades(24, 11, 11, 6, [98, 44, 50], [336, 48, 94], [3, 3]), violet: blades(39, 11, 13, 7, [112, 40, 48], [272, 46, 84], [2, 5]), blue: blades(27, 11, 10, 6, [104, 44, 48], [222, 54, 94], [3, 3]),
      sThatch: canvasOf(80, 48, function (x, y) { var g = Dot.ramp([44, 44, 62]), s = noise(x * 0.9, y / 7); return y % 11 === 10 ? g[1] : s > 0.62 ? g[4] : s < 0.35 ? g[2] : g[3]; }), sWall: grain(72, 40, [40, 16, 86], 8, { post: 24 }) }; },
    1: function () { return {
      palmA: palm(4, 62, 92), palmB: palm(9, 54, 74), grassA: blades(61, 15, 15, 8, [66, 38, 66]), shell: letters(['..000..', '.01210.', '0121210', '.02120.', '..000..'], lay({ 0: [18, 30, 50], 1: [20, 24, 96], 2: [14, 34, 86] })), pinkS: blades(64, 11, 9, 6, [96, 36, 56], [348, 50, 92], [3, 3]), bushS: tree(66, 30, 20, 0, [92, 32, 58]),
      sWhite: grain(96, 72, [38, 6, 95], 12, { line: 12 }), sBlue: boards(72, 48, [204, 46, 60], 4), sTile: tiles(72, 48, [12, 56, 66], 3), sNet: canvasOf(48, 32, function (x, y) { var g = Dot.ramp([174, 30, 48]); return (x + y) % 6 === 0 || (x - y + 60) % 6 === 0 ? g[4] : g[2]; }), sSail: stripes(64, 64, [38, 10, 92], [8, 58, 72], 12), sHull: boards(80, 32, [24, 46, 40], 14, 5), sLamp: paper(16, 16, [255, 236, 170], [190, 120, 60]) }; },
    2: function () { return {
      cherry: tree(77, 84, 86, 22, [336, 26, 62], { thick: 4.4, bloom: [342, 34, 95] }), cCherry: tree(177, 52, 38, 0, [336, 30, 64], { bloom: [342, 34, 95] }), ginkgo: tree(53, 62, 88, 20, [50, 62, 78]), hedge: tree(80, 40, 20, 0, [108, 42, 46]), tulip: blades(82, 10, 11, 5, [104, 42, 48], [6, 68, 92], [3, 3]), fluff: blades(83, 9, 10, 5, [96, 42, 52], [60, 4, 98], [3, 3]),
      sSchool: windows(96, 84, [38, 14, 88], { sx: 16, sy: 28, ww: 11, wh: 15, rate: 0.12 }), sConc: grain(72, 72, [48, 6, 72], 21, { line: 24 }), sHouse: windows(72, 48, [30, 24, 82], { sx: 24, sy: 24, ww: 11, wh: 10, rate: 0.5, seed: 4 }), sRoof: tiles(72, 48, [212, 28, 46], 8), sRoofR: tiles(72, 40, [14, 50, 58], 5),
      sClock: canvasOf(26, 26, function (x, y) { var u = x - 12.5, v = y - 12.5, r = Math.hypot(u, v); return r > 12.5 ? [120, 96, 70] : r > 10.8 ? [86, 60, 44] : r > 9 && (Math.abs(u) < 1 || Math.abs(v) < 1) ? [40, 38, 44] : Math.abs(u) < 1 && v < 1 && v > -8 || Math.abs(v - u * 0.5) < 0.9 && u > 0 && u < 6 ? [46, 40, 48] : [246, 240, 222]; }),
      sVend: canvasOf(16, 30, function (x, y) { var c = [[214, 70, 60], [236, 178, 70], [80, 140, 170], [120, 160, 90]]; return x === 0 || x === 15 || y === 0 ? [120, 32, 32] : y < 15 ? (y % 5 === 0 ? [120, 120, 126] : x % 3 === 0 ? [214, 232, 236] : c[((x / 3 | 0) + (y / 5 | 0) * 2) % 4]) : y > 21 && y < 26 && x > 3 && x < 12 ? [50, 34, 38] : [196, 58, 52]; }), sCross: stripes(48, 10, [48, 76, 92], [220, 10, 20], 8, 1), sNeonR: board(16, 16, [6, 70, 60], [48, 40, 98], 3) }; },
    3: function () { return {
      maple: tree(91, 70, 82, 20, [12, 66, 66]), cMaple: tree(191, 42, 32, 0, [14, 66, 70]), bambooA: bamboo(3, 40, 104), bambooB: bamboo(8, 34, 86), cedar: pine(94, 48, 112, [138, 34, 34]), susuki: blades(95, 20, 24, 9, [58, 34, 62], [42, 22, 88], [2, 6]), azalea: tree(96, 32, 21, 0, [116, 38, 42], { bloom: [330, 54, 84] }), iris: blades(97, 11, 15, 6, [112, 40, 46], [262, 48, 82], [3, 3]), rice: blades(98, 14, 12, 9, [82, 52, 66]),
      sVermil: grain(48, 72, [10, 78, 80], 31), sBlackW: grain(48, 24, [230, 16, 26], 33), sKawara: tiles(96, 48, [218, 16, 38], 11), sPlaster: canvasOf(72, 40, function (x, y) { var w = Dot.ramp([44, 6, 95]), b = Dot.ramp([24, 34, 34]); return x % 24 < 2 || y < 2 || y > 37 ? b[3] : y > 26 ? (x % 4 === 0 ? b[2] : b[3]) : noise(x / 6, y / 5) > 0.7 ? w[4] : w[3]; }), sShoji: canvasOf(40, 32, function (x, y) { return x % 10 === 0 || y % 8 === 0 ? [96, 62, 40] : [252, 236, 190]; }), sToro: paper(14, 12, [255, 214, 130], [90, 74, 60]), sNoren: stripes(32, 12, [218, 50, 42], [218, 44, 50], 8) }; },
    4: function () {
      function cap(p) { var w = p.width, h = p.height, d = p.data, o = new Uint8ClampedArray(d); for (var x = 0; x < w; x++) for (var y = 1, n = 0; y < h; y++) { var i = (y * w + x) * 4; if (!d[i + 3]) { n = 0; continue; } n++; var deep = 3 + hash(x >> 1, y >> 4) * 4; if (n > 1 && n < deep || d[i + 1] > 92 && d[i + 1] > d[i] && hash(x, y) > 0.25) { var s = n < deep - 1 ? [238, 244, 250] : [188, 206, 226]; o[i] = s[0]; o[i + 1] = s[1]; o[i + 2] = s[2]; } } return { width: w, height: h, data: o }; }
      return { pineS: cap(pine(3, 50, 104, [168, 34, 34])), pineT: cap(pine(8, 38, 78, [160, 32, 38])), pineU: cap(pine(15, 56, 118, [172, 34, 30])), bareW: cap(dead(7, 56, 72, [24, 20, 44])), bushW: cap(tree(29, 32, 22, 0, [150, 26, 42])), dry: blades(101, 13, 12, 7, [46, 24, 70]), berry: blades(102, 11, 11, 6, [150, 24, 44], [2, 72, 80], [2, 2]), snowman: letters(['....000....', '...0www0...', '..0wbwbw0..', '..0wwoww0..', '..0rrrrr0..', '.0wwwwrsw0.', '0wwwwwrssw0', '0wwwwwwssw0', '0wwwwwsssw0', '.0wwwsssw0.', '..0000000..'], lay({ 0: [212, 26, 58], w: [212, 4, 98], s: [212, 16, 84], b: [220, 30, 24], o: [24, 76, 90], r: [4, 62, 68] })),
        sSnow: canvasOf(72, 48, function (x, y) { var a = noise(x / 8, y / 6); return a > 0.66 ? [250, 252, 255] : a < 0.3 ? [212, 224, 240] : [234, 241, 250]; }), sLog: boards(96, 48, [24, 42, 46], 17, 8), sIce: canvasOf(56, 72, function (x, y) { var a = noise(x / 3, y / 16), g = Dot.ramp([196, 34, 88]); return a > 0.64 ? [244, 252, 255] : a < 0.34 ? g[2] : x % 9 === 0 ? g[4] : g[3]; }), sWin: windows(32, 24, [24, 42, 46], { sx: 16, sy: 24, ww: 8, wh: 9, rate: 1 }), sSlate: tiles(64, 32, [214, 14, 48], 9) }; },
    5: function () { return {
      ficus: tree(111, 44, 62, 16, [150, 34, 42]), hedgeC: tree(112, 40, 20, 0, [160, 30, 38]), weed: blades(113, 12, 10, 7, [140, 26, 50]), umbrella: letters(['....0....', '..00r00..', '.0rrrRr0.', '0rrrRRRr0', '000000000', '....k....', '....k....', '....k....', '....k....', '...kk....'], lay({ 0: [6, 60, 34], r: [6, 70, 72], R: [10, 64, 90], k: [220, 10, 40] })), can: letters(['.000.', '0mMm0', '0mMm0', '0dmd0', '.000.'], lay({ 0: [210, 30, 24], m: [190, 28, 56], M: [186, 18, 82], d: [200, 34, 38] })),
      sTowerA: windows(96, 112, [208, 20, 38], { sx: 12, sy: 14, ww: 7, wh: 8, rate: 0.46, seed: 2, lit: [[250, 196, 110], [255, 224, 150]] }), sTowerB: windows(96, 96, [190, 16, 46], { sx: 16, sy: 10, ww: 13, wh: 5, rate: 0.36, seed: 9, bar: false, lit: [[120, 226, 214], [196, 250, 238]] }), sPipe: grain(48, 32, [196, 14, 52], 41, { post: 8, rust: [18, 50, 48] }), sMetal: grain(72, 48, [208, 12, 46], 43, { line: 16, post: 24 }), sSignA: board(18, 58, [208, 34, 20], [0, 0, 0], 4, [126, 236, 216]), sSignB: board(48, 16, [12, 40, 22], [0, 0, 0], 8, [255, 178, 92]), sSignC: board(16, 44, [350, 34, 22], [0, 0, 0], 12, [255, 138, 124]), sNoodle: stripes(48, 12, [4, 62, 62], [40, 16, 92], 7), sWire: plain(16, 16, [215, 14, 22]) }; },
    6: function () { return {
      cactusA: cactus(3, 30, 48), cactusB: cactus(4, 28, 38), palmD: palm(12, 58, 86), thorn: blades(121, 16, 11, 8, [52, 32, 60]), sage: blades(122, 12, 9, 7, [92, 16, 64]), bone: letters(['.00....00.', '0ww0..0ww0', '0wwwwwwww0', '0wsssssww0', '0ss0..0ss0', '.00....00.'], lay({ 0: [34, 30, 48], w: [44, 10, 96], s: [38, 20, 82] })), skullH: blades(124, 10, 10, 6, [58, 30, 60], [22, 70, 92], [3, 3]),
      sSandS: grain(96, 72, [36, 34, 78], 51, { line: 14, post: 30 }), sGlyph: canvasOf(48, 72, function (x, y) { var g = Dot.ramp([34, 36, 74]), r = y % 14, k = Math.floor(y / 14), u = (x - 4) % 12, c = Math.floor((x - 4) / 12), on = x > 4 && x < 44 && r > 2 && r < 11 && u < 8 && (hash(c + k * 5, 7) > 0.5 ? (r === 3 || r === 10 || u === 0) : (u === 4 || r === 6)); return r === 0 ? g[1] : on ? g[2] : noise(x / 5, y / 4) > 0.7 ? g[4] : g[3]; }), sTin: stripes(64, 32, [200, 10, 62], [18, 44, 54], 4), sTinB: stripes(64, 32, [178, 22, 58], [178, 18, 66], 4), sCloth: stripes(64, 32, [12, 60, 72], [40, 40, 86], 10), sCloth2: stripes(64, 32, [186, 38, 56], [40, 26, 88], 8), sMud: grain(72, 40, [26, 36, 66], 55), sJar: grain(32, 20, [16, 52, 62], 58) }; },
    7: function () { return {
      candyA: tree(131, 60, 84, 24, [336, 34, 78], { thick: 3.2, bloom: [342, 26, 97] }), candyB: tree(132, 60, 80, 22, [166, 30, 74], { thick: 3.2, bloom: [160, 18, 94] }), cCandy: tree(133, 44, 34, 0, [336, 34, 78], { bloom: [342, 26, 97] }), gumi: tree(134, 30, 20, 0, [20, 58, 84]), mint: tree(135, 28, 18, 0, [158, 34, 70]), sprig: blades(136, 11, 9, 7, [150, 30, 70]), jelly: blades(137, 11, 10, 5, [150, 28, 66], [350, 56, 94], [3, 3]), lemon: blades(138, 11, 10, 5, [150, 28, 66], [48, 58, 98], [3, 3]),
      pop: (function () { var g = Dot.ramp([350, 58, 88]), w = Dot.ramp([40, 8, 98]), s = Dot.ramp([40, 14, 92]); return canvasOf(26, 50, function (x, y) { var u = x - 12.5, v = y - 12.5, r = Math.hypot(u, v), a = Math.atan2(v, u) + r * 0.32; if (r < 12.6) return r > 11.6 ? g[1] : (Math.floor(a / 6.283 * 6 + 60) & 1) ? (v < -2 ? g[4] : g[3]) : w[4]; return y > 23 && x > 11 && x < 15 ? (x === 14 ? s[2] : s[4]) : null; }); })(),
      cane: (function () { var g = Dot.ramp([4, 72, 78]), w = Dot.ramp([40, 6, 98]); return canvasOf(22, 46, function (x, y) { var d = y < 9 ? Math.abs(Math.hypot(x - 11, y - 10) - 6.5) : Math.abs(x - 4.5); if (y < 13 && x > 11 && y >= 9) d = Math.abs(x - 17.5); if (y >= 13 && x > 9) return null; return d < 2.6 ? (((x + y) >> 2) & 1 ? (d > 1.5 && x > 5 ? g[2] : g[3]) : d > 1.5 && x > 5 ? w[2] : w[4]) : null; }); })(),
      sBiscuit: canvasOf(72, 72, function (x, y) { var g = Dot.ramp([32, 46, 78]), u = x % 12, v = y % 12; return u === 0 || v === 0 ? g[2] : u === 1 || v === 1 ? g[4] : u === 6 && v === 6 ? g[1] : noise(x / 5, y / 4) > 0.68 ? mix(g[3], g[4], 0.5) : g[3]; }), sChoco: canvasOf(64, 40, function (x, y) { var g = Dot.ramp([16, 54, 36]), u = x % 10, v = y % 8; return u === 0 || v === 0 ? g[1] : u === 1 || v === 1 ? g[4] : g[3]; }), sCream: grain(64, 32, [40, 12, 98], 63), sPinkC: grain(64, 40, [346, 34, 92], 64), sMintC: grain(64, 40, [160, 26, 82], 65), sTentR: stripes(96, 48, [4, 62, 78], [44, 8, 97], 10), sTentB: stripes(96, 48, [196, 44, 74], [44, 8, 97], 10), sBrass: grain(48, 24, [42, 58, 82], 66), sBulb: paper(8, 8, [255, 236, 170], [220, 150, 80]) }; },
    8: function () { return {
      burntA: dead(5, 60, 82, [16, 14, 26]), burntB: dead(11, 48, 62, [18, 16, 30]), ashG: blades(141, 12, 10, 7, [28, 14, 46]), ember: blades(142, 12, 11, 7, [20, 20, 36], [18, 82, 94], [2, 2]), ore: crystal(143, 28, 26, [18, 74, 78]), obsid: crystal(144, 32, 34, [250, 18, 34]),
      sBasalt: canvasOf(96, 72, function (x, y) { var g = Dot.ramp([260, 10, 30]), a = noise(x / 6 + 71, y / 5), c = noise((x + y) / 8, (y - x) / 5 + 20); return Math.abs(c - 0.5) < 0.012 ? [214, 92, 40] : a > 0.7 ? mix(g[3], g[4], 0.5) : a < 0.3 ? g[2] : g[3]; }), sBrick: canvasOf(72, 60, function (x, y) { var g = Dot.ramp([12, 48, 48]), r = Math.floor(y / 6), u = (x + (r & 1) * 6) % 12; return y % 6 === 0 || u === 0 ? g[1] : y % 6 === 1 ? g[4] : hash(Math.floor((x + (r & 1) * 6) / 12), r) > 0.8 ? g[2] : g[3]; }), sForge: grain(64, 48, [24, 14, 36], 73, { line: 12, post: 16, rust: [14, 56, 44] }), sHot: canvasOf(24, 24, function (x, y) { var a = noise(x / 4, y / 4 + 7); return a > 0.62 ? [255, 236, 150] : a > 0.42 ? [255, 168, 66] : [226, 92, 40]; }), sAnvil: grain(40, 20, [214, 12, 34], 74), sBellow: boards(48, 32, [14, 46, 40], 75, 5) }; },
    9: function () { return {
      vine: tree(151, 34, 24, 0, [96, 34, 46]), sprout: tree(152, 40, 58, 16, [92, 36, 50]), grassM: blades(153, 12, 11, 8, [86, 34, 56]), panel: blades(154, 10, 9, 6, [92, 30, 54], [194, 40, 92], [3, 3]), bolt: letters(['.000.', '0mMm0', '0M0m0', '0mmd0', '.000.'], lay({ 0: [212, 20, 30], m: [40, 14, 62], M: [44, 8, 86], d: [22, 40, 46] })),
      sHullW: grain(96, 72, [40, 5, 84], 81, { line: 18, post: 26, rust: [18, 52, 54] }), sHullO: grain(72, 40, [20, 66, 78], 82, { line: 20, rust: [16, 40, 42] }), sHullG: grain(72, 60, [200, 10, 50], 83, { line: 12, post: 20, rust: [18, 50, 46] }), sSolar: canvasOf(64, 40, function (x, y) { var g = Dot.ramp([214, 54, 44]); return x % 8 === 0 || y % 10 === 0 ? [170, 178, 184] : (x + y) % 16 < 4 ? g[4] : g[3]; }), sHaz: stripes(64, 12, [44, 78, 90], [220, 12, 22], 8, 1), sPort: canvasOf(20, 20, function (x, y) { var r = Math.hypot(x - 9.5, y - 9.5); return r > 9.5 ? [196, 194, 186] : r > 7.5 ? [96, 98, 102] : x + y < 14 ? [150, 206, 214] : [52, 92, 112]; }), sDish: grain(48, 48, [44, 6, 90], 84), sLed: paper(10, 6, [150, 240, 200], [60, 90, 84]) }; },
    10: function () { return {
      higanA: stalk(17, 22, [120, 34, 42], ['..4.....4..', '4..3...3..4', '.3..343..3.', '..3343433..', '.4.33333.4.', '4.3.232.3.4', '...4.2.4...'], [356, 82, 84]), higanB: stalk(15, 17, [120, 34, 40], ['4...4...4', '.3.343.3.', '4.34343.4', '.3.333.3.', '4..232..4'], [352, 80, 78]), willow: (function () { var g = Dot.ramp([180, 18, 40]), b = Dot.ramp([270, 14, 30]), w = 72, h = 96, t = new Uint8Array(w * h), R = rnd(161), x, y; for (y = 30; y < h; y++) for (x = -4; x < 5; x++) { var r = 3 + Math.max(0, y - 86) * 0.4; if (Math.abs(x) <= r) t[y * w + 36 + x + Math.round(Math.sin(y / 12) * 2)] = 8 + (x > 1 ? 1 : x < -1 ? 4 : 3); } for (var i = 0; i < 74; i++) { var a = R() * 6.28, q = Math.sqrt(R()), X = Math.round(36 + Math.cos(a) * q * 31), Y = Math.round(20 + Math.sin(a) * q * 15), L = 16 + R() * 44; for (y = 0; y < L && Y + y < h - 6; y++) if (Y + y > 0 && X > 1 && X < w - 2) { var v = (i % 3) + (y < 5 ? 3 : 2); t[(Y + y) * w + X + ((y >> 3) & 1)] = Math.min(5, v); } } return inked(w, h, t, [g, b]); })(),
      deadP: dead(15, 54, 78, [270, 14, 32]), ghostG: blades(164, 13, 12, 8, [190, 22, 46]), pale: blades(165, 11, 12, 6, [180, 20, 44], [198, 30, 96], [3, 3]), fog: blades(166, 10, 8, 6, [240, 16, 46]),
      sGrave: grain(40, 40, [230, 10, 50], 91), sPurple: canvasOf(96, 72, function (x, y) { var g = Dot.ramp([252, 18, 42]), a = noise(x / 6 + 91, y / 5); return a > 0.7 ? mix(g[3], g[4], 0.5) : a < 0.3 ? g[2] : g[3]; }), sToroH: paper(14, 14, [168, 226, 236], [70, 86, 110]), sLacq: grain(48, 48, [350, 62, 40], 93), sOld: boards(72, 40, [280, 12, 34], 94), sKawaraH: tiles(72, 40, [246, 20, 30], 12) }; },
    11: function () { return {
      crysA: crystal(171, 34, 36, [190, 30, 88]), crysB: crystal(172, 24, 22, [46, 34, 92]), dust: canvasOf(9, 4, function (x, y) { var g = Dot.ramp([230, 6, 66]); return Math.hypot((x - 4) / 4.5, (y - 3.5) / 3.6) < 1 ? (y < 2 ? g[4] : g[2]) : null; }), rabbit: letters(['..00..00...', '..0w0.0w0..', '..0w0.0w0..', '..0ww0ww0..', '.0wwwwwww0.', '.0wbwwwbw0.', '.0wwwwwww0.', '..0wwwss0..', '.0wwwwwss0.', '.0wwwwwss0.', '..0000000..'], lay({ 0: [230, 20, 44], w: [230, 3, 97], s: [230, 12, 78], b: [350, 60, 60] })),
      sMoon: canvasOf(96, 72, function (x, y) { var g = Dot.ramp([230, 5, 66]), a = noise(x / 6 + 5, y / 5 + 60); return hash(x, y + 9) > 0.985 ? g[4] : a > 0.7 ? mix(g[3], g[4], 0.5) : a < 0.3 ? g[2] : g[3]; }), sFoil: canvasOf(48, 40, function (x, y) { var g = Dot.ramp([40, 62, 84]), a = noise(x / 3, y / 3); return a > 0.6 ? g[5] : a > 0.45 ? g[4] : a < 0.3 ? g[2] : g[3]; }), sLander: grain(64, 48, [44, 4, 90], 173, { line: 14, post: 16 }), sFlag: stripes(24, 14, [8, 60, 78], [44, 8, 96], 6), sGlassM: canvasOf(64, 40, function (x, y) { return x % 12 === 0 || y % 12 === 0 ? [210, 214, 220] : (x + y) % 24 < 6 ? [170, 206, 222] : [96, 140, 170]; }), sDark2: grain(48, 40, [230, 12, 30], 174) }; }
  };
  /* 1ページ描いて、詰める。返すのは 512×512 の点と、名前ごとの場所（ページの左上から） */
  function page(n) {
    var P = PAGE[n](), names = Object.keys(P).sort(function (a, b) { return P[b].height - P[a].height; }), out = new Uint8ClampedArray(SIDE * SIDE * 4), at = {}, x = 1, y = 1, row = 0;
    names.forEach(function (k) {
      var p = P[k]; if (x + p.width + 2 > SIDE) { x = 1; y += row + 2; row = 0; } if (y + p.height + 1 > SIDE) throw new Error('景色の絵が1ページに入りきりません ' + n + ' ' + k);
      for (var j = 0; j < p.height; j++) out.set(p.data.subarray(j * p.width * 4, (j + 1) * p.width * 4), ((y + j) * SIDE + x) * 4); at[k] = [x, y, p.width, p.height]; x += p.width + 2; row = Math.max(row, p.height);
    });
    return { data: out, at: at };
  }
  function origin(n) { return [(n & 3) * SIDE, (n >> 2) * SIDE]; }
  return { SIDE: SIDE, SIZE: SIDE * 4, page: page, origin: origin, turf: turf, canvasOf: canvasOf };
})();
