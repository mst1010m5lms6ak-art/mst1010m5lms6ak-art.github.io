/* 散歩する野原。地形・道・川・草木の置き場所と、その絵を、全部コードで作る。描画は stage.js、歩く仕組みは walk.js。

   場所の決まり: x 横（右が正）/ z 奥行き（手前が正）/ y 高さ。1 が 16ドット。
   地面は 0.5 ごとのます。ますの四隅に高さを持ち、隣と高さが違う所が崖、斜めの所が坂になる。
   同じ数字からは、いつも同じ野原が出来る（乱数の種は固定）。

   地図の中身を変える時は、この下の「地図」の数字だけを直す。 */
var Field = (function () {
  'use strict';
  var W = 128, D = 96, CELL = 2, GW = W * CELL, GD = D * CELL, PPU = 16;
  var FINE = 4, FW = W * FINE, FD = D * FINE;                  // 道や水までの距離を持っておく細かさ
  var WATER = -0.15, STEP = 1.25, RIDGE = 13;      // 水面、川底、崖1段の高さ、北の尾根の終わり

  /* ===== 地図 ===== */
  var HILLS = [[30, 27, 18, 9, 1], [28, 24.5, 11, 5.5, 2], [26, 22.5, 5, 3, 3], [102, 27, 15, 8, 1], [108, 25, 6, 4, 2]];      // [真ん中 x, z, 横, 奥, 何段目]
  var RAMPS = [[28.5, 31.5, 34.5, 38.5, 1], [33, 35.5, 28.5, 32, 2], [25, 27, 24.5, 28, 3], [96, 99, 32.5, 36.5, 1], [104.5, 106.5, 26.5, 30, 2]];      // [左, 右, 上, 下, 何段目へ上がるか]
  var LAKE = [68, 69, 14, 6.5], MEADOW = [34, 60, 15, 8], WOODS = [106, 62, 17, 12], GLADE = [108, 59, 4.5, 3.2];
  var TRAILS = [
    [[30, 46], [30, 38.5], [30, 34], [32.6, 32.8], [34.2, 32], [34.2, 28.4], [30, 28.6], [26, 28.2], [26, 24], [25.6, 23]],
    [[95, 46], [97.5, 37], [97.5, 32], [102, 30.6], [105.5, 30.2], [105.5, 26], [108, 25]],
    [[83, 46], [84, 58], [83, 66]], [[44, 47], [46, 58], [51, 65]],
    [[96, 47], [100, 54], [108, 59], [104, 66], [111, 71]],
    [[50, 45], [54, 34], [62, 25], [68, 24], [74, 24], [82, 27], [88, 38], [90, 46]]];
  var STONES = 24;                                             // 飛び石のある所の z
  function riverX(z) { return 66 + 6 * Math.sin(z / 13) + 2 * Math.sin(z / 5.1 + 1); }
  function riverR(z) { return 1.9 + 0.4 * Math.sin(z / 7); }
  function roadRaw(x) { return 46 + 3.2 * Math.sin(x / 15) + 1.2 * Math.sin(x / 6.3 + 2); }
  var BX = riverX(46), BZ = Math.round(roadRaw(BX) * 2) / 2; BX = Math.round(riverX(BZ) * 2) / 2;
  function roadZ(x) { var k = Math.max(0, Math.min(1, (Math.abs(x - BX) - 4) / 5)); k = k * k * (3 - 2 * k); return BZ + (roadRaw(x) - BZ) * k; }
  var BRIDGE = [BX - 3.5, BX + 3.5, BZ - 1.5, BZ + 1.5, 0.14];

  /* ===== 乱数とむら ===== */
  function rnd(seed) { var s = seed; return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  var TAB = (function () { var R = rnd(90210), t = new Float32Array(65536); for (var i = 0; i < 65536; i++) t[i] = R(); return t; })();
  function hash(x, y) { return TAB[((x & 255) + ((y & 255) << 8))]; }
  function noise(x, y) {
    var a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    var p = hash(a, b), q = hash(a, b + 1); p += (hash(a + 1, b) - p) * u; q += (hash(a + 1, b + 1) - q) * u; return p + (q - p) * v;
  }
  function inside(e, x, z) { return (1 - Math.hypot((x - e[0]) / e[2], (z - e[1]) / e[3])) * Math.min(e[2], e[3]); }      // 中なら正。縁までのおよその長さ
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  /* 水の縁までの長さ。水の中が正 */
  function waterAt(x, z) {
    var w = (noise(x / 1.7, z / 1.7) - 0.5) * 0.7, r = riverR(z) - Math.abs(x - riverX(z));
    return Math.max(r, inside(LAKE, x, z)) + w * (Math.abs(z - BZ) < 3 || Math.abs(z - STONES) < 2 ? 0.2 : 1);
  }
  function segment(p, a, b) { var dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dz * t); }
  /* 道の真ん中までの長さから、道の半分の幅を引いた物。道の中が負 */
  function roadAt(x, z) {
    var m = Math.abs(z - roadZ(x)) - 1.45; if (m > 14 && z < 14) return m;
    TRAILS.forEach(function (t) { for (var i = 1; i < t.length; i++) { var a = t[i - 1], b = t[i]; if (x < Math.min(a[0], b[0]) - 4 || x > Math.max(a[0], b[0]) + 4 || z < Math.min(a[1], b[1]) - 4 || z > Math.max(a[1], b[1]) + 4) continue; m = Math.min(m, segment([x, z], a, b) - 0.85); } });
    return m;
  }

  /* ===== 地形 ===== */
  var top = new Float32Array(GW * GD * 4), walk = new Uint8Array(GW * GD), water = new Float32Array(FW * FD), road = new Float32Array(FW * FD);      // 四隅は 左奥, 右奥, 左前, 右前
  function level(x, z) {
    var w = (noise(x / 2.6 + 40, z / 2.2) - 0.5) * 2.2, h = 0, r = RIDGE + 1.6 * Math.sin(x / 9) + (noise(x / 3, 9) - 0.5) * 2;
    if (Math.abs(x - riverX(z)) < 5) r = RIDGE;
    if (z < r) h = 2; if (z < r - 5 - 2 * Math.sin(x / 6)) h = 3;
    HILLS.forEach(function (e) { if (inside(e, x, z) + w * 0.5 > 0) h = Math.max(h, e[4]); });
    return h * STEP;
  }
  (function () {
    var i, j, x, z, h, k;
    for (j = 0; j < FD; j++) for (i = 0; i < FW; i++) { x = (i + 0.5) / FINE; z = (j + 0.5) / FINE; water[j * FW + i] = waterAt(x, z); road[j * FW + i] = roadAt(x, z); }
    for (j = 0; j < GD; j++) for (i = 0; i < GW; i++) {
      x = (i + 0.5) / CELL; z = (j + 0.5) / CELL; h = level(x, z); var a = h, b = h, wet = waterAt(x, z) > -0.12;
      if (waterAt(x, z) > -0.9 && (!wet || z < RIDGE || h < 2)) a = b = z < RIDGE ? 2 * STEP : 0;
      RAMPS.forEach(function (r) {
        if (x < r[0] || x > r[1] || z < r[2] - 1.5 || z > r[3] + 1) return;
        var hi = r[4] * STEP, lo = hi - STEP, at = function (q) { return hi + (lo - hi) * clamp((q - r[2]) / (r[3] - r[2]), 0, 1); };
        a = at(j / CELL); b = at((j + 1) / CELL);
      });
      k = (j * GW + i) * 4; top[k] = top[k + 1] = a; top[k + 2] = top[k + 3] = b;
      walk[j * GW + i] = !wet && x > 5 && x < W - 5 && z > RIDGE + 1 && z < 79 ? 1 : 0;
    }
  })();
  function cellOf(x, z) { return clamp(Math.floor(z * CELL), 0, GD - 1) * GW + clamp(Math.floor(x * CELL), 0, GW - 1); }
  function onBridge(x, z) { return x > BRIDGE[0] && x < BRIDGE[1] && z > BRIDGE[2] && z < BRIDGE[3]; }
  var stones = []; (function () { var c = riverX(STONES), r = riverR(STONES) + 0.5; for (var x = c - r + 0.2; x < c + r; x += 1.12) stones.push([x, STONES + (hash(Math.round(x * 7), 3) - 0.5) * 0.3]); })();
  function onStone(x, z) { return Math.abs(z - STONES) < 0.75 && Math.abs(x - riverX(STONES)) < riverR(STONES) + 0.8; }
  /* その場所の、足が乗る高さ */
  function height(x, z) {
    if (onBridge(x, z)) return BRIDGE[4];
    var k = cellOf(x, z) * 4, v = clamp(z * CELL - Math.floor(z * CELL), 0, 1), h = top[k] + (top[k + 2] - top[k]) * v;
    return onStone(x, z) && fine(water, x, z) > -0.1 ? 0.02 : h;
  }
  function fine(a, x, z) {
    var u = clamp(x * FINE - 0.5, 0, FW - 1.001), v = clamp(z * FINE - 0.5, 0, FD - 1.001), i = u | 0, j = v | 0, k = j * FW + i; u -= i; v -= j;
    return (a[k] * (1 - u) + a[k + 1] * u) * (1 - v) + (a[k + FW] * (1 - u) + a[k + FW + 1] * u) * v;
  }
  for (var bj = 0; bj < GD; bj++) for (var bi = 0; bi < GW; bi++) { var bx = (bi + 0.5) / CELL, bz = (bj + 0.5) / CELL; if (onBridge(bx, bz) || onStone(bx, bz)) walk[bj * GW + bi] = 1; }

  /* ===== 地面の絵 =====
     1ドットずつ塗る。人より明暗の差を小さくして、人を目立たせる */
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function* paintGround(data) {
    var G1 = Dot.ramp([92, 40, 52]), G2 = Dot.ramp([76, 42, 56]), G3 = Dot.ramp([118, 34, 44]), S = Dot.ramp([34, 30, 62]), B = Dot.ramp([44, 24, 66]);
    var grass = [G1, G2, G3].map(function (g) { return [mix(g[3], g[2], 0.62), mix(g[3], g[2], 0.3), g[3], mix(g[3], g[4], 0.22), mix(g[3], g[4], 0.5)]; });
    var dirt = [mix(S[3], S[2], 0.6), mix(S[3], S[2], 0.25), S[3], mix(S[3], S[4], 0.35)], sand = [mix(B[3], B[2], 0.4), B[3], mix(B[3], B[4], 0.3)];
    var PW = W * PPU, PD = D * PPU;
    for (var y = 0; y < PD; y++) {
      if (y % 24 === 0) yield y / PD;
      var z = (y + 0.5) / PPU;
      for (var x = 0; x < PW; x++) {
        var wx = (x + 0.5) / PPU, n = noise(x / 11, y / 8) * 0.62 + noise(x / 4 + 90, y / 3) * 0.38, big = noise(x / 90, y / 70 + 50) + (n - 0.5) * 0.16, edge = (noise(x / 5 + 31, y / 4 + 7) - 0.5) * 0.8;
        var wa = fine(water, wx, z), ro = fine(road, wx, z) + edge, c, k = cellOf(wx, z) * 4, h = top[k], g;
        /* 水の中は塗らずに抜く。下の水面が、抜いた所から見える */
        if (wa > 0 && h < 2 * STEP + 0.1) { data[(y * PW + x) * 4 + 3] = 0; continue; }
        if (wa > -0.42 + edge * 0.5 && ro > -0.2) c = sand[n > 0.62 ? 2 : n < 0.34 ? 0 : 1];
        else if (ro < 0) c = dirt[n > 0.68 ? 3 : n < 0.27 ? 0 : n < 0.38 ? 1 : 2];
        else {
          g = grass[big > 0.62 ? 1 : big < 0.36 ? 2 : 0]; c = ro < 0.14 ? g[0] : n > 0.72 ? g[3] : n < 0.27 ? g[1] : g[2];
          /* 短い草の株。縦2〜3ドットの葉を、まばらに */
          var cx = x >> 3, cy = (y / 6) | 0, f = hash(cx + 7, cy + 11);
          if (f > 0.66 && ro > 0.3) { var lx = x & 7, ly = y - cy * 6, ox = 1 + (hash(cy, cx) * 3 | 0); if ((lx === ox || lx === ox + 2) && ly > (lx === ox ? 1 : 2) && ly < 5) c = g[4]; else if (lx === ox + 1 && ly > 2 && ly < 6) c = g[0]; }
        }
        /* 崖の下は暗く、崖の上の縁は明るく */
        var i = (x / PPU * CELL) | 0, j = (y / PPU * CELL) | 0, u = x / PPU * CELL - i, v = y / PPU * CELL - j, sh = 0;
        if (j > 0 && top[k - GW * 4 + 2] - h > 0.3) sh = 0.34 * (1 - v * 0.75); else if (j > 1 && top[k - GW * 8 + 2] - h > 0.3) sh = 0.09 * (1 - v);
        if (i > 0 && top[k - 3] - h > 0.3) sh = Math.max(sh, 0.34 * (1 - u)); if (i < GW - 1 && top[k + 4] - h > 0.3) sh = Math.max(sh, 0.16 * u);
        var lip = j < GD - 1 && h - top[k + GW * 4] > 0.3 && v > 0.76 ? 0.16 : 0, q = (y * PW + x) * 4;
        for (var m = 0; m < 3; m++) data[q + m] = c[m] * (1 - sh) + (250 - c[m]) * lip; data[q + 3] = 255;
      }
    }
  }
  /* 崖の面。上の端は、垂れた草 */
  function paintCliff() {
    var R = Dot.ramp([32, 24, 50]), G = Dot.ramp([92, 40, 52]);
    return canvasOf(128, 64, function (x, y) {
      var hang = 3 + Math.floor(hash(x >> 1, 77) * 4) + (hash(x, 5) > 0.7 ? 2 : 0); if (y < hang) return y < hang - 2 ? G[3] : y === hang - 1 ? G[1] : G[2];
      var row = Math.floor(y / 9), off = row * 7 + Math.floor(hash(row, 9) * 6), cx = Math.floor((x + off) / 13), lx = (x + off) % 13, ly = y % 9, h = hash(cx, row + 20);
      if (ly === 0 || lx === 0) return R[1]; if (y < hang + 2) return R[1];
      return ly === 1 || lx === 1 && ly < 5 ? mix(R[3], R[4], 0.3 + h * 0.3) : ly > 6 || lx > 10 ? R[2] : mix(R[3], R[2], h * 0.6);
    });
  }

  /* ===== 立てて置く物の絵 ===== */
  function canvasOf(w, h, fn) {
    var c = document.createElement('canvas'); c.width = w; c.height = h; var g = c.getContext('2d'), im = g.createImageData(w, h);
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) { var p = fn(x, y); if (!p) continue; var i = (y * w + x) * 4; im.data[i] = p[0]; im.data[i + 1] = p[1]; im.data[i + 2] = p[2]; im.data[i + 3] = 255; }
    g.putImageData(im, 0, 0); return c;
  }
  /* 段の一覧から絵にして、まわりに1ドットの輪郭を付ける。t は 0 が空き、それ以外は [色の列, 段] を1つの数にした物 */
  function inked(w, h, t, sets) {
    function at(x, y) { return x < 0 || y < 0 || x >= w || y >= h ? 0 : t[y * w + x]; }
    return canvasOf(w, h, function (x, y) {
      var v = at(x, y), n; if (v) return sets[v >> 3][v & 7];
      n = at(x, y - 1) || at(x - 1, y) || at(x + 1, y) || at(x, y + 1); return n ? mix(sets[n >> 3][0], sets[n >> 3][1], 0.35) : null;
    });
  }
  /* 広葉樹と茂み。葉のかたまりごとに、上を明るく下を暗くする。枝は葉のすき間から見える */
  function tree(seed, w, h, trunk, color, thick) {
    var R = rnd(seed), sets = [Dot.ramp(color), Dot.ramp([24, 36, 42])], blobs = [], fh = h - trunk, n = trunk ? 12 + (w >> 4) : 6, t = new Uint8Array(w * h), x, y; thick = thick || 3.4;
    if (trunk) for (y = Math.floor(fh * 0.5); y < h; y++) for (x = 0; x < w; x++) { var e = Math.abs(x + 0.5 - w / 2 - Math.sin(y / 9) * 0.8), r = thick + (y > h - 4 ? (y - h + 4) * 0.8 : 0); if (e < r) t[y * w + x] = 8 + (x > w / 2 + thick * 0.3 || y < fh + 2 ? 2 : hash(x, y >> 2) > 0.7 ? 4 : 3); }
    for (var i = 0; i < n; i++) { var a = R() * 6.28, q = Math.sqrt(R()), bw = w * (trunk ? 0.17 : 0.2); blobs.push([w / 2 + Math.cos(a) * q * (w / 2 - bw * 1.3 - 2), fh / 2 + Math.sin(a) * q * (fh / 2 - bw * 1.1 - 1), bw * (0.8 + R() * 0.5)]); }
    if (trunk) blobs.push([w / 2, fh * 0.55, w * 0.24]);
    blobs.sort(function (a, b) { return b[1] - a[1]; });
    blobs.forEach(function (b) {
      for (y = Math.max(1, Math.floor(b[1] - b[2] * 1.1)); y < Math.min(h - 1, b[1] + b[2] * 1.1); y++) for (x = Math.max(1, Math.floor(b[0] - b[2] * 1.2)); x < Math.min(w - 1, b[0] + b[2] * 1.2); x++) {
        var dx = (x + 0.5 - b[0]) / b[2], dy = (y + 0.5 - b[1]) / (b[2] * 0.85), leaf = hash((x >> 1) + seed, y >> 1);
        if (dx * dx + dy * dy > 1 + (leaf - 0.5) * 0.4) continue;
        var v = -dy * 0.8 - dx * 0.3 + (hash((x + (y >> 1)) / 3 + seed | 0, y >> 1) - 0.5) * 0.95 + (0.5 - y / fh) * 0.8;
        t[y * w + x] = v > 1.05 ? 5 : v > 0.5 ? 4 : v > -0.25 ? 3 : v > -0.85 ? 2 : 1;
      }
    });
    return inked(w, h, t, sets);
  }
  /* 針葉樹。段々の枝 */
  function pine(seed, w, h, color) {
    var sets = [Dot.ramp(color), Dot.ramp([22, 34, 36])], t = new Uint8Array(w * h), fh = h - 9;
    for (var y = 1; y < h; y++) for (var x = 1; x < w - 1; x++) {
      var e = x + 0.5 - w / 2, k = y / fh, s = (y % 13) / 13, r = (0.6 + k * (w / 2 - 3)) * (0.62 + 0.38 * s) + (hash(x + seed, y >> 1) - 0.5) * 2.4;
      if (y < fh && Math.abs(e) < r) { var v = -e / (r + 1) * 0.6 + (0.45 - s) * 1.5 + (hash(x * 3 + seed, y) - 0.5) * 0.7; t[y * w + x] = v > 0.75 ? 4 : v > -0.15 ? 3 : v > -0.8 ? 2 : 1; }
      else if (y >= fh && Math.abs(e) < 2.6) t[y * w + x] = 8 + (e > 0.5 ? 2 : 3);
    }
    return inked(w, h, t, sets);
  }
  function rock(seed, w, h, color) {
    var sets = [Dot.ramp(color || [215, 9, 56]), Dot.ramp([92, 40, 50])], t = new Uint8Array(w * h), R = rnd(seed), p = [R() * 6, R() * 6];
    for (var y = 1; y < h; y++) for (var x = 1; x < w - 1; x++) {
      var u = (x + 0.5 - w / 2) / (w / 2 - 1), v = (y - h + 1) / (h - 2), edge = 1 + 0.12 * Math.sin(u * 5 + p[0]) - 0.1 * Math.abs(Math.sin(u * 3 + p[1])); if (u * u + v * v > edge) continue;
      var f = (u * 0.8 + Math.floor((x + y * 0.6) / 5 + seed) % 2 * 0.3) + (-v - 0.45) * -1.5; t[y * w + x] = y > h - 3 && hash(x + seed, 3) > 0.45 ? 10 : f < -0.75 ? 5 : f < -0.15 ? 4 : f < 0.6 ? 3 : 2;
    }
    return inked(w, h, t, sets);
  }
  /* 草の株・葦。葉を1本ずつ弓なりに描く。tip があれば穂や花を付ける */
  function blades(seed, w, h, n, color, tip, size) {
    var R = rnd(seed), g = Dot.ramp(color), f = tip && Dot.ramp(tip), px = {}, i, y, x, k;
    for (i = 0; i < n; i++) {
      var x0 = w * 0.5 + (R() - 0.5) * w * (h > 14 ? 0.8 : 0.5), lean = (R() - 0.5) * w * 0.7, tall = h * (0.55 + R() * 0.43), tone = 2 + Math.floor(R() * 3);
      for (y = 0; y < tall; y++) { k = y / tall; x = Math.round(x0 + lean * k * k); if (x >= 0 && x < w) px[x + ',' + (h - 1 - y)] = g[k > 0.7 ? Math.min(4, tone + 1) : k < 0.12 ? 1 : k < 0.3 ? 2 : tone]; }
      if (f && i % 2 === 0) { var tx = Math.round(x0 + lean), ty = Math.max(1, Math.round(h - tall)); for (var a = 0; a < size[1]; a++) for (var b = 0; b < size[0]; b++) if (size[0] < 3 || (a + b) % 2 || a === 1 && b === 1) px[(tx + b - (size[0] >> 1)) + ',' + (ty + a)] = a === 1 && b === 1 && size[0] > 2 ? [246, 214, 110] : f[b + a < size[0] ? 4 : 3]; }
    }
    return canvasOf(w, h, function (x, y) { return px[x + ',' + y] || null; });
  }
  function letters(rows, sets) { return canvasOf(rows[0].length, rows.length, function (x, y) { return sets[rows[y][x]] || null; }); }
  function repeat(r, n) { return new Array(n).fill(r); }
  function pictures() {
    var m = Dot.ramp([230, 18, 40]), wd = Dot.ramp([28, 40, 52]), cap = Dot.ramp([8, 62, 72]), pad = Dot.ramp([130, 44, 50]), iron = { '0': m[0], m: m[2], M: m[4], f: [214, 128, 44], F: [238, 190, 92], W: [238, 230, 180] }, wood = { '0': wd[0], a: wd[2], b: wd[3], c: wd[4], d: wd[1] };
    return {
      great: tree(23, 128, 138, 34, [96, 44, 48], 8), oak: tree(11, 62, 80, 17, [98, 44, 48]), elm: tree(37, 54, 70, 15, [112, 40, 42]), ash: tree(71, 64, 84, 18, [80, 46, 54]), gold: tree(53, 56, 72, 16, [52, 52, 66]),
      pineA: pine(3, 42, 86, [140, 40, 36]), pineB: pine(8, 34, 70, [128, 38, 40]), bushA: tree(5, 30, 20, 0, [100, 44, 50]), bushB: tree(19, 24, 17, 0, [86, 42, 54]),
      rockA: rock(4, 26, 17), rockB: rock(9, 17, 11), rockC: rock(14, 38, 27),
      tuftA: blades(2, 10, 8, 7, [92, 42, 56]), tuftB: blades(6, 13, 11, 9, [80, 44, 58]), tuftC: blades(9, 8, 6, 5, [110, 38, 48]),
      reed: blades(12, 16, 26, 7, [84, 36, 50], [26, 50, 46], [2, 5]), wheat: blades(15, 17, 20, 7, [70, 40, 60], [46, 40, 80], [1, 5]),
      white: blades(21, 11, 10, 6, [98, 42, 52], [50, 6, 96], [3, 3]), pink: blades(24, 11, 11, 6, [98, 42, 50], [336, 44, 92], [3, 3]), blue: blades(27, 11, 10, 6, [104, 42, 48], [222, 48, 92], [3, 3]), yellow: blades(33, 10, 9, 6, [92, 44, 54], [46, 62, 96], [3, 3]),
      shroom: letters(['..000..', '.0ccc0.', '0ccwcc0', '0cwccd0', '.0sss0.', '..0s0..', '..000..'], { '0': cap[0], c: cap[3], w: [240, 230, 214], d: cap[2], s: [222, 206, 180] }),
      stump: letters(['...000000...', '.00cccccc00.', '0ccbbccbbcc0', '0bccccccccb0', '0ab000000ba0', '0abbabbabaa0', '0abbabbabaa0', '0abbabbbaad0', '0aabbabaadd0', '000000000000'], wood),
      log: letters(['..00000000000000000000...', '.0ccccccccccccccccc0cc0..', '0cbbbbcbbbbbbcbbbb0cbbc0.', '0bbabbbbbabbbbbabb0bcab0.', '0babbbbabbbbabbbba0bacb0.', '0aabaaabbaaaabaaaa0cbbc0.', '.0dddaaadddaaadddd00cc0..', '..000000000000000000000..'], wood),
      sign: letters(['000000000000000.', '0ccccccccccccc00', '0b0bb00b000bbbb0', '0bbbbbbbbbbbbb00', '000000000000000.'].concat(repeat('......0ba0......', 12), ['.....0bbaa0.....']), wood),
      fence: letters(['.0000...........................0000.', '.0cb0...........................0cb0.', '.0cb00000000000000000000000000000cb0.', '.0cbccccccccccccccccccccccccccccccb0.', '.0cbbbbbbabbbbbbbbbbabbbbbbbbbabbcb0.', '.0ca00000000000000000000000000000ca0.', '.0ca0...........................0ca0.', '.0ca00000000000000000000000000000ca0.', '.0cabbbbbbbbbabbbbbbbbbbbbabbbbbbca0.', '.0ca00000000000000000000000000000ca0.', '.0ca0...........................0ca0.', '.0aa0...........................0aa0.'], wood),
      lamp: letters(['....00000....', '...0mmmmm0...', '..0mMMMMMm0..', '..000000000..', '..0fFFFFFf0..', '..0fFWWWFf0..', '..0fFWWWFf0..', '..0fFWWWFf0..', '..0ffFFFff0..', '..000000000..', '...0mmmmm0...', '....00000....'].concat(repeat('.....0M0.....', 32), repeat('...0mmmmm0...', 4)), iron),
      pad: canvasOf(16, 14, function (x, y) { var u = (x - 7.5) / 7.5, v = (y - 6.5) / 6.5, r = u * u + v * v; return r > 1 || Math.abs(u - 0.1) < v * 0.45 && v > 0 ? null : r > 0.78 ? pad[2] : u < -0.1 ? pad[4] : pad[3]; }),
      plank: canvasOf(32, 32, function (x, y) { var k = x >> 3, l = x & 7; return l === 0 ? wd[1] : l === 7 ? wd[2] : l === 1 ? wd[4] : hash(k * 5 + (y >> 3), k) > 0.8 ? wd[2] : mix(wd[3], wd[4], hash(k, 61) * 0.5); }),
      beam: canvasOf(32, 8, function (x, y) { return y === 0 ? wd[4] : y > 5 ? wd[0] : (x & 15) === 0 ? wd[1] : wd[2]; }),
      slab: canvasOf(16, 14, function (x, y) { var u = (x - 7.5) / 8, v = (y - 6.5) / 7, r = Math.pow(Math.abs(u), 3) + Math.pow(Math.abs(v), 3), s = Dot.ramp([210, 9, 62]); return r > 0.95 ? null : r > 0.7 ? s[2] : hash(x >> 1, y >> 1) > 0.75 ? s[2] : v < -0.3 ? s[4] : s[3]; }),
      rail: letters(['00000000000000000000000000000000', 'cccccccccccccccccccccccccccccccc', 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb', '00000000000000000000000000000000'].concat(repeat('.0cba0..........0cba0...........', 10)), wood)
    };
  }
  /* 絵を1枚の大きな絵に詰める。描く回数を減らすため */
  function pack() {
    var P = pictures(), names = Object.keys(P).sort(function (a, b) { return P[b].height - P[a].height; }), S = 512, c = document.createElement('canvas'), g, x = 2, y = 2, row = 0, at = {};
    c.width = c.height = S; g = c.getContext('2d');
    names.forEach(function (n) { var p = P[n]; if (x + p.width + 2 > S) { x = 2; y += row + 2; row = 0; } g.drawImage(p, x, y); at[n] = [x, y, p.width, p.height]; x += p.width + 2; row = Math.max(row, p.height); });
    if (y + row > S) throw new Error('草木の絵が1枚に入りきりません'); return { canvas: c, at: at };
  }

  /* ===== 置き場所 =====
     [絵の名前, x, z, 揺れる大きさ, ぶつかる半径, 影を付けるか] */
  var props = [], lamps = [];
  (function () {
    var R = rnd(4711), x, z, i, j;
    function free(x, z, r) { return fine(road, x, z) > r && fine(water, x, z) < -0.45; }
    function flat(x, z, r) { var h = height(x, z); return [[r, 0], [-r, 0], [0, r], [0, -r]].every(function (o) { return Math.abs(height(x + o[0], z + o[1]) - h) < 0.1; }); }
    function put(name, x, z, sway, r, shadow) { props.push([name, x, z, sway, r, shadow]); }
    function pick(l) { return l[Math.floor(R() * l.length)]; }
    put('great', 23.6, 21.6, 0.7, 1.2, true);
    /* 木。林の中と、地図のまわりは密に。ほかはまばらに */
    for (j = 0; j < D / 2; j++) for (i = 0; i < W / 2; i++) {
      x = i * 2 + R() * 2; z = j * 2 + R() * 2; var w = inside(WOODS, x, z), deep = z < RIDGE - 0.5 || z > 80 || x < 5 || x > W - 5, p = deep ? 0.8 : w > 0 && inside(GLADE, x, z) < 0 ? 0.62 : inside(MEADOW, x, z) > 0 ? 0 : 0.075;
      if (R() > p || !free(x, z, 1.3) || !flat(x, z, 0.7) || Math.hypot(x - 23.6, z - 21.6) < 4) continue;
      put(z < RIDGE || w > 3 ? pick(['pineA', 'pineB', 'pineA', 'oak', 'elm']) : pick(['oak', 'elm', 'ash', 'ash', 'gold']), x, z, 0.9, 0.5, true);
    }
    for (i = 0; i < 260; i++) { x = R() * W; z = 14 + R() * 68; if (free(x, z, 0.7) && flat(x, z, 0.5) && inside(MEADOW, x, z) < 0) put(pick(['bushA', 'bushB', 'bushB']), x, z, 0.4, 0.45, true); }
    for (i = 0; i < 150; i++) { x = R() * W; z = 14 + R() * 66; if (free(x, z, 0.6) && flat(x, z, 0.4)) { var n = pick(['rockA', 'rockB', 'rockB', 'rockC']); put(n, x, z, 0, n === 'rockC' ? 0.9 : n === 'rockA' ? 0.65 : 0.4, true); } }
    /* 草と花。花は花畑に集め、ほかは少しずつ */
    for (i = 0; i < 3000; i++) { x = R() * W; z = 10 + R() * 78; if (free(x, z, 0.15) && flat(x, z, 0.3)) put(pick(['tuftA', 'tuftB', 'tuftC', 'tuftA', 'tuftC', 'tuftB', noise(x / 6, z / 5) > 0.62 ? 'wheat' : 'tuftA']), x, z, 0.35, 0, false); }
    for (i = 0; i < 1500; i++) {
      var e = i < 1100 ? MEADOW : i < 1250 ? GLADE : null, a = R() * 6.28, q = Math.sqrt(R()); x = e ? e[0] + Math.cos(a) * q * e[2] : R() * W; z = e ? e[1] + Math.sin(a) * q * e[3] : 14 + R() * 66;
      if (free(x, z, 0.1) && flat(x, z, 0.3)) put(e ? ['white', 'pink', 'blue', 'yellow'][Math.floor(noise(x / 3.4, z / 2.6) * 3.99)] : pick(['white', 'yellow', 'blue']), x, z, 0.35, 0, false);
    }
    for (i = 0; i < 2600; i++) { x = 50 + R() * 36; z = 14 + R() * 68; q = fine(water, x, z); if (q > -0.5 && q < 0.25 && fine(road, x, z) > 0.8 && !onBridge(x, z) && Math.abs(z - STONES) > 1.5) put('reed', x, z, 0.8, 0, false); }
    for (i = 0; i < 60; i++) { x = WOODS[0] + (R() - 0.5) * 30; z = WOODS[1] + (R() - 0.5) * 20; if (free(x, z, 0.4)) put('shroom', x, z, 0, 0, false); }
    [[104.4, 57.6, 'stump'], [111.6, 60.6, 'log'], [92, 54, 'log'], [48.6, 63.6, 'log'], [86.4, 64.6, 'stump'], [38, 40.6, 'stump']].forEach(function (p) { put(p[2], p[0], p[1], 0, 0.7, true); });
    [[31.9, 43.6], [93.4, 43], [45.8, 49.6], [98.4, 50.2], [81.4, 49.6]].forEach(function (p) { put('sign', p[0], p[1], 0, 0.3, true); });
    for (x = 20; x < 42; x += 2.2) { z = roadZ(x) + 3.1; if (Math.abs(x - 30) > 1.2) put('fence', x, z, 0, 0.55, true); }
    for (x = 8; x < W - 4; x += 13) { z = roadZ(x) - 2.1; if (Math.abs(x - BX) < 4.4) x += 4.6; put('lamp', x, roadZ(x) - 2.1, 0, 0.3, true); lamps.push([x, 2.5, roadZ(x) - 2.0]); }
    props.sort(function (a, b) { return a[2] - b[2]; });
    props.forEach(function (p) {
      if (!p[4]) return; var r = p[4]; for (var j = Math.floor((p[2] - r) * CELL); j <= (p[2] + r) * CELL; j++) for (var i = Math.floor((p[1] - r) * CELL); i <= (p[1] + r) * CELL; i++) if (i >= 0 && j >= 0 && i < GW && j < GD && Math.hypot((i + 0.5) / CELL - p[1], (j + 0.5) / CELL - p[2]) < r + 0.1) walk[j * GW + i] = 0;
    });
  })();

  /* ===== 道を探す =====
     ますをたどる A*。着けない所を指されたら、行ける中で一番近い所まで行く */
  function linked(a, b) { return walk[b] && Math.abs(mid(a) - mid(b)) < 0.36; }
  function mid(c) { var x = (c % GW + 0.5) / CELL, z = (Math.floor(c / GW) + 0.5) / CELL; return height(x, z); }
  var cost = new Float32Array(GW * GD), from = new Int32Array(GW * GD), mark = new Int32Array(GW * GD), turn = 0;
  function route(x0, z0, x1, z1) {
    var s = cellOf(x0, z0), g = cellOf(x1, z1), gx = g % GW, gz = Math.floor(g / GW), heap = [], keys = [], best = s, near = 1e9, count = 0; turn++;
    function push(c, k) { var i = heap.length; heap.push(c); keys.push(k); while (i) { var p = (i - 1) >> 1; if (keys[p] <= keys[i]) break; swap(i, p); i = p; } }
    function swap(a, b) { var t = heap[a]; heap[a] = heap[b]; heap[b] = t; t = keys[a]; keys[a] = keys[b]; keys[b] = t; }
    function pop() { var t = heap[0], e = heap.pop(), k = keys.pop(), i = 0; if (heap.length) { heap[0] = e; keys[0] = k; for (;;) { var l = i * 2 + 1, m = i; if (l < heap.length && keys[l] < keys[m]) m = l; if (l + 1 < heap.length && keys[l + 1] < keys[m]) m = l + 1; if (m === i) break; swap(i, m); i = m; } } return t; }
    function guess(c) { return Math.hypot(c % GW - gx, Math.floor(c / GW) - gz); }
    cost[s] = 0; from[s] = -1; mark[s] = turn; push(s, guess(s));
    var done = {};
    while (heap.length && count++ < 60000) {
      var c = pop(), h = guess(c); if (done[c]) continue; done[c] = 1;
      if (h < near) { near = h; best = c; } if (c === g) break;
      for (var dz = -1; dz < 2; dz++) for (var dx = -1; dx < 2; dx++) {
        if (!dx && !dz) continue; var n = c + dz * GW + dx; if (!linked(c, n) || dx && dz && (!linked(c, c + dx) || !linked(c, c + dz * GW))) continue;
        var k = cost[c] + (dx && dz ? 1.414 : 1); if (mark[n] === turn && cost[n] <= k) continue;
        mark[n] = turn; cost[n] = k; from[n] = c; push(n, k + guess(n));
      }
    }
    var list = [], c2 = best; while (c2 >= 0) { list.push([(c2 % GW + 0.5) / CELL, (Math.floor(c2 / GW) + 0.5) / CELL]); c2 = from[c2]; } list.reverse();
    if (best === g && walk[g]) list[list.length - 1] = [x1, z1]; list[0] = [x0, z0];
    /* まっすぐ行ける所は、途中の点を抜く */
    var out = [], a = 0; while (a < list.length - 1) { var b = Math.min(list.length - 1, a + 60); while (b > a + 1 && !clear(list[a], list[b])) b--; out.push(list[b]); a = b; }
    return out;
  }
  function clear(a, b) {
    var n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * CELL * 3), last = cellOf(a[0], a[1]);
    for (var i = 1; i <= n; i++) for (var s = -1; s < 2; s += 2) { var x = a[0] + (b[0] - a[0]) * i / n, z = a[1] + (b[1] - a[1]) * i / n, c = cellOf(x + s * 0.12, z + s * 0.12); if (!walk[c]) return false; if (s > 0) { c = cellOf(x, z); if (c !== last && !linked(last, c)) return false; last = c; } }
    return true;
  }
  /* 歩き始める所。道の上の、すぐ近くに橋が見える所 */
  var start = [BX - 9, roadZ(BX - 9)];
  return { W: W, D: D, GW: GW, GD: GD, CELL: CELL, PPU: PPU, FW: FW, FD: FD, WATER: WATER, RIDGE: RIDGE, STEP: STEP, BRIDGE: BRIDGE, top: top, water: water, stones: stones, props: props, lamps: lamps, start: start,
    height: height, waterAt: function (x, z) { return fine(water, x, z); }, riverX: riverX, riverR: riverR, noise: noise, hash: hash, walkable: function (x, z) { return !!walk[cellOf(x, z)]; }, route: route, paintGround: paintGround, paintCliff: paintCliff, pack: pack };
})();
