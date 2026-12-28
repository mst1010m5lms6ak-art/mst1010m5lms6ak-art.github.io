/* 戦いの舞台になる野原。地形・道・川・草木の置き場所と、その絵を、全部コードで作る。描画は stage.js、人の動きは butai.js。
   作り方の考え方は「マップの手引き.md」。

   場所の決まり: x 横（右が正）/ z 奥行き（手前が正）/ y 高さ。1 が 16ドット。
   地面は 0.5 ごとのます。ますの四隅に高さを持ち、隣と高さが違う所が崖、斜めの所が坂や階段になる。
   カメラは手前（南）から奥（北）を見る。だから、**北へ行くほど高くする**。手前を高くすると、その向こうが隠れる。
   同じ数字からは、いつも同じ野原が出来る（乱数の種は固定）。

   地図の中身を変える時は、この下の「地図」の数字だけを直す。 */
var Field = (function () {
  'use strict';
  var W = 128, D = 96, CELL = 2, GW = W * CELL, GD = D * CELL, PPU = 16;
  var FINE = 4, FW = W * FINE, FD = D * FINE;                  // 道・水・光を持っておく細かさ
  var WATER = -0.15, STEP = 1.25;                              // 水面の低さ、崖1段の高さ

  /* ===== 地図 =====
     場所は7つ。どこも、色・高さ・目印・光のどれかが、隣の場所とはっきり違う。
     PLACES [名前, 真ん中 x, z, 戦える広さ 横, 奥]。この中には、ぶつかる物を置かない。並びは、1周する時の順 */
  var PLACES = [['野原', 53, 47, 7.5, 3.4], ['大樹の森', 22.5, 30.5, 6.6, 2.8], ['花畑', 28, 66, 9, 4], ['湖畔', 97, 56.5, 8, 3.2], ['古い遺跡', 108.5, 37.4, 8, 2.8], ['滝の上', 84, 22.4, 7, 2.6], ['滝の西', 53, 22.6, 5.6, 2.6]];
  var FALLS = [14, 28];                                        // 滝のある z。川は、ここを通るたびに2段ずつ低くなる
  var LAKE = [100, 70, 19, 6.6], POOL = [66.5, 31.6, 5.4, 3.4], WOODS = [21, 27, 23, 19], BLOOM = [27, 66, 19, 10.5];
  /* 坂と階段 [左, 右, 上の z, 下の z, 何段目へ上がるか, stone なら石の階段] */
  var RAMPS = [[20, 25, 34.4, 38.6, 1], [51.6, 56.4, 31.4, 35.4, 1], [49.6, 54.4, 25.2, 29.2, 2], [77.6, 82.4, 31.4, 35.4, 1], [80, 84.8, 25.2, 29.2, 2], [104.5, 112.5, 42, 46, 1, 'stone'], [105.5, 111.5, 30, 34, 2, 'stone']];
  var STAIRS = 12;                                             // 石段1つの段の数。絵（rittai.js）も、人の足の高さ（tread）も、これで決まる
  function smooth(k) { k = k < 0 ? 0 : k > 1 ? 1 : k; return k * k * (3 - 2 * k); }
  function riverX(z) { return 66 + 1.7 * Math.sin(z / 8 + 0.9) + 15 * smooth((z - 46) / 19); }
  function riverR(z) { return z < 14 ? 1.7 : z < 28 ? 2.0 : 2.2 + 0.4 * Math.sin(z / 5); }
  function base(z) { return z < FALLS[0] ? 4 : z < FALLS[1] ? 2 : 0; }                      // 川底の段
  function roadRaw(x) { return 47 + 1.5 * Math.sin(x / 13) + 0.7 * Math.sin(x / 5.3 + 2); }
  /* 橋 [左, 右, 奥, 手前, 高さ]。1つ目が街道、2つ目が花畑と湖をつなぐ橋、3つ目が滝の上、4つ目は湖の桟橋 */
  var BRIDGES = [47, 59, 22].map(function (z) { var x = Math.round(riverX(z) * 2) / 2; return [x - 4, x + 4, z - 1.75, z + 1.75, base(z) * STEP + 0.14]; }); BRIDGES.push([95.5, 98.5, 61.5, 67.5, 0.14]);
  var BX = (BRIDGES[0][0] + BRIDGES[0][1]) / 2;
  function roadZ(x) { return 47 + (roadRaw(x) - 47) * smooth((Math.abs(x - BX) - 4) / 5); }
  /* 小道 [道の半分の幅, 通る点…] */
  var TRAILS = [
    [1.0, [33, 47], [25, 43], [22.5, 39.5], [22.5, 30]],
    [1.0, [38, 47], [36, 55], [31, 61], [26, 66]], [0.9, [31, 62], [46, 62.4], [58, 60], [BRIDGES[1][0], 59]], [0.9, [BRIDGES[1][1], 59], [88, 57.6], [97, 56]],
    [1.1, [97, 56], [104, 51], [108.5, 47.5]], [0.9, [97, 56], [97, 62]], [1.0, [89, 47], [94, 52], [97, 56]], [1.1, [108.5, 47.5], [116, 48], [124, 47]],
    [1.0, [80, 47], [80, 35], [80, 31], [82.4, 29.6], [82.4, 24], [78, 22], [BRIDGES[2][1], 22]], [1.0, [BRIDGES[2][0], 22], [55, 22.4], [52, 24.6], [52, 29.6], [54, 31], [54, 36], [54, 47]], [1.0, [82.4, 24], [92, 23], [102, 24.6], [108.5, 25]]];
  var RUIN = [96, 122, 42], SHRINE = [99, 119, 30];            // 遺跡の下の段と上の段 [左, 右, 手前の端の z]。人が積んだ物なので、端はまっすぐ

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
  function near(list, x, z, m) { return list.some(function (b) { return x > b[0] - m && x < b[1] + m && z > b[2] - m && z < b[3] + m; }); }

  /* 水の縁までの長さ。水の中が正。橋と滝のそばでは、縁をまっすぐにする */
  function waterAt(x, z) {
    var w = (noise(x / 1.7, z / 1.7) - 0.5) * 0.7, r = z > 70 ? -9 : riverR(z) - Math.abs(x - riverX(z)), calm = near(BRIDGES, x, z, 1.5) || FALLS.some(function (f) { return Math.abs(z - f) < 1.5; });
    if (z > FALLS[1]) r = Math.max(r, inside(LAKE, x, z), inside(POOL, x, z));
    return r + w * (calm ? 0.2 : 1);
  }
  function segment(x, z, a, b) { var dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); }
  /* 道の真ん中までの長さから、道の半分の幅を引いた物。道の中が負 */
  function roadAt(x, z) {
    var m = Math.abs(z - roadZ(x)) - 1.5;
    TRAILS.forEach(function (t) { for (var i = 2; i < t.length; i++) { var a = t[i - 1], b = t[i]; if (x < Math.min(a[0], b[0]) - 4 || x > Math.max(a[0], b[0]) + 4 || z < Math.min(a[1], b[1]) - 4 || z > Math.max(a[1], b[1]) + 4) continue; m = Math.min(m, segment(x, z, a, b) - t[0]); } });
    return m;
  }

  /* ===== 地形 ===== */
  var top = new Float32Array(GW * GD * 4), walk = new Uint8Array(GW * GD), water = new Float32Array(FW * FD), road = new Float32Array(FW * FD);      // 四隅は 左奥, 右奥, 左前, 右前
  function ruin(x, z) { return x > RUIN[0] && x < RUIN[1] && z < RUIN[2] && z > 17; }
  /* その場所が何段目か。崖の線は、むらで折り曲げる。まっすぐな崖は、人が積んだ遺跡だけ */
  function level(x, z) {
    var w = (noise(x / 2.8 + 40, z / 2.4) - 0.5) * 2.4 + 0.9 * Math.sin(x / 5.2), h = 0, dx = Math.abs(x - riverX(z)), west = x < 43.5 + (noise(z / 2.4, 71) - 0.5) * 3;
    if (dx < 4) w = 0;
    if (inside([22, 25.6, 15, 9.6], x, z) + (Math.abs(x - 22.5) < 4 ? 0 : w * 0.6) > 0) h = 1;
    if (!west) { if (x < 92 + w && z < 32.6 + w * 0.7) h = 1; if (z < 28 + (x > 48 && x < 56 || x > 78 && x < 86 ? 0 : w * 0.7)) h = 2; }
    if (x > RUIN[0] && x < RUIN[1] && z < RUIN[2]) h = Math.max(h, 1); if (x > SHRINE[0] && x < SHRINE[1] && z < SHRINE[2]) h = 2; else if (x >= SHRINE[0] - 3 && x < RUIN[1] && z > 28 && z < RUIN[2]) h = 1;
    /* 北の縁。歩けない高い崖を、2段か3段に分けて見せる */
    if (z < 17.4 + w * 0.8) h = Math.max(h, west ? 2 : 3); if (z < 14 + w) h = Math.max(h, west ? 3 : 4); if (z < 10 + w) h = 4;
    if (dx < 4.2) h = Math.max(h, base(z)); if (dx < 4.2 && z > FALLS[0] && z < FALLS[1]) h = 2;
    return h;
  }
  (function () {
    var i, j, x, z, h, k;
    for (j = 0; j < FD; j++) for (i = 0; i < FW; i++) { x = (i + 0.5) / FINE; z = (j + 0.5) / FINE; water[j * FW + i] = waterAt(x, z); road[j * FW + i] = roadAt(x, z); }
    for (j = 0; j < GD; j++) for (i = 0; i < GW; i++) {
      x = (i + 0.5) / CELL; z = (j + 0.5) / CELL; h = level(x, z) * STEP; var a = h, b = h, w = waterAt(x, z), wet = w > -0.12;
      if (w > -0.9) a = b = base(z) * STEP;
      RAMPS.forEach(function (r) {
        if (x < r[0] || x > r[1] || z < r[2] - 1.5 || z > r[3] + 1) return;
        var hi = r[4] * STEP, lo = hi - STEP, at = function (q) { return hi + (lo - hi) * clamp((q - r[2]) / (r[3] - r[2]), 0, 1); };
        a = at(j / CELL); b = at((j + 1) / CELL);
      });
      k = (j * GW + i) * 4; top[k] = top[k + 1] = a; top[k + 2] = top[k + 3] = b;
      walk[j * GW + i] = !wet && x > 5 && x < W - 5 && z > 15 && z < 77 ? 1 : 0;
    }
  })();
  function cellOf(x, z) { return clamp(Math.floor(z * CELL), 0, GD - 1) * GW + clamp(Math.floor(x * CELL), 0, GW - 1); }
  function bridge(x, z) { for (var i = 0; i < BRIDGES.length; i++) { var b = BRIDGES[i]; if (x > b[0] && x < b[1] && z > b[2] && z < b[3]) return b; } return null; }
  /* その場所の、足が乗る高さ */
  function height(x, z) {
    var q = bridge(x, z); if (q) return q[4];
    var k = cellOf(x, z) * 4, v = clamp(z * CELL - Math.floor(z * CELL), 0, 1); return top[k] + (top[k + 2] - top[k]) * v;
  }
  /* 人と敵の足が乗る高さ。石段の上では、1段ずつ上がる */
  function tread(x, z) {
    for (var i = 0; i < RAMPS.length; i++) { var r = RAMPS[i]; if (r[5] && x > r[0] && x < r[1] && z > r[2] && z < r[3]) { var L = r[3] - r[2]; return r[4] * STEP - STEP * Math.floor((z - r[2]) / L * STAIRS) / STAIRS; } }
    return height(x, z);
  }
  function fine(a, x, z) {
    var u = clamp(x * FINE - 0.5, 0, FW - 1.001), v = clamp(z * FINE - 0.5, 0, FD - 1.001), i = u | 0, j = v | 0, k = j * FW + i; u -= i; v -= j;
    return (a[k] * (1 - u) + a[k + 1] * u) * (1 - v) + (a[k + FW] * (1 - u) + a[k + FW + 1] * u) * v;
  }
  BRIDGES.forEach(function (b) { for (var j = Math.ceil(b[2] * CELL); j < b[3] * CELL; j++) for (var i = 0; i < GW; i++) { var x = (i + 0.5) / CELL, z = (j + 0.5) / CELL; if (bridge(x, z) === b) walk[j * GW + i] = z < b[2] + 0.4 || z > b[3] - 0.4 ? 0 : 1; } });      // 手すりの所は歩かない
  /* どの場所か。地面の色、草木の種類、光を決める。返すのは [場所, その場所らしさ 0〜1] */
  function zone(x, z) {
    var j = (noise(x / 3.1 + 12, z / 2.7) - 0.5) * 3;
    if (x > RUIN[0] - 1.5 && x < RUIN[1] + 1.5 && z < RUIN[2] + 5 && z > 16) return 'ruin';
    if (inside(LAKE, x, z) + 5.5 + j * 0.6 > 0 && z > 52) return 'lake';
    if (inside(BLOOM, x, z) + j * 0.5 > 0) return 'bloom';
    if (x < 43 + j && z < 43.4 + j * 0.5) return 'woods';
    if (z < 37 + j && x > 40) return 'falls';
    return 'open';
  }

  /* ===== 地面の絵 =====
     1ドットずつ塗る。人より明暗の差を小さくして、人を目立たせる。
     場所ごとに草の色を変える。1つの場所は5色だけ。むらの大きな塊 → 小さな塊 → 草の株 → 小石、の順に重ね、何も無い所も必ず残す */
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function turf(c) { var g = Dot.ramp(c); return [mix(g[3], g[2], 0.80), mix(g[3], g[2], 0.36), g[3], mix(g[3], g[4], 0.26), mix(g[3], g[4], 0.62)]; }
  function* paintGround(data) {
    var grass = { open: [turf([84, 44, 56]), turf([72, 46, 60])], woods: [turf([132, 36, 38]), turf([104, 36, 40])], bloom: [turf([92, 42, 58]), turf([76, 44, 62])], lake: [turf([80, 40, 58]), turf([66, 38, 62])], ruin: [turf([68, 36, 52]), turf([52, 38, 56])], falls: [turf([126, 34, 48]), turf([98, 38, 52])] };
    var S = Dot.ramp([33, 32, 62]), B = Dot.ramp([42, 28, 74]), K = Dot.ramp([44, 14, 66]), M = Dot.ramp([88, 32, 48]), P = Dot.ramp([26, 40, 50]);
    var dirt = [mix(S[3], S[2], 0.7), mix(S[3], S[2], 0.3), S[3], mix(S[3], S[4], 0.4)], sand = [mix(B[3], B[2], 0.5), B[3], mix(B[3], B[4], 0.4)], leaf = [Dot.ramp([24, 60, 56])[3], Dot.ramp([40, 60, 62])[3]];
    var PW = W * PPU, PD = D * PPU;
    for (var y = 0; y < PD; y++) {
      if (y % 24 === 0) yield y / PD;
      var z = (y + 0.5) / PPU, name = 'open', q;
      for (var x = 0; x < PW; x++) {
        var wx = (x + 0.5) / PPU, k = cellOf(wx, z) * 4, h = top[k], wa = fine(water, wx, z); q = (y * PW + x) * 4;
        /* 水の中は塗らずに抜く。下の水面が、抜いた所から見える */
        if (wa > 0 && h < base(z) * STEP + 0.1) { data[q + 3] = 0; continue; }
        if (!(x & 1)) name = zone(wx + (noise(x / 22 + 70, y / 17) - 0.5) * 4.2 + (hash(x >> 1, y >> 1) - 0.5) * 0.35, z + (noise(x / 19, y / 21 + 33) - 0.5) * 2.4);
        var n = noise(x / 11, y / 8) * 0.62 + noise(x / 4 + 90, y / 3) * 0.38, big = noise(x / 74, y / 52 + 50) + (n - 0.5) * 0.18, edge = (noise(x / 5 + 31, y / 4 + 7) - 0.5) * 0.8, ro = fine(road, wx, z) + edge, c, g = grass[name][big > 0.55 ? 1 : 0];
        var built = name === 'ruin' && ruin(wx, z) && n + big * 0.6 < 0.98 - Math.max(0, Math.abs(wx - 108.5) - 8.5) * 0.07, stair = null;
        if (top[k] !== top[k + 2]) stair = z > 41 && wx > 100 || z > 29 && z < 35 && wx > 100 ? 'stone' : 'earth';
        if (stair === 'stone') { var s = (y + 2) % 8, sx = (x + ((y + 2) >> 3) * 11) % 23; c = s === 0 ? K[5] : s < 5 ? sx === 0 ? K[2] : mix(K[3], K[4], 0.45 + n * 0.3) : s === 5 ? K[3] : K[1]; if (n > 0.76 && s > 1) c = M[3]; }
        else if (stair === 'earth') { var e = y % 13; c = ro > 0.5 ? g[2] : e < 2 ? P[4] : e === 2 ? P[2] : e === 3 ? P[1] : dirt[n > 0.6 ? 3 : n < 0.36 ? 1 : 2]; }
        else if (wa > -0.62 + edge * 0.5 && !built) c = wa > -0.16 ? sand[0] : sand[n > 0.62 ? 2 : n < 0.36 ? 0 : 1];
        else if (built) {
          /* 石だたみ。1枚は 15×11ドット。段ごとにずらし、大きさと濃さを変える。欠けた所は草 */
          var r = Math.floor(y / 11), off = (r & 1) * 7 + Math.floor(hash(r, 9) * 5), cx = Math.floor((x + off) / 15), lx = (x + off) % 15, ly = y % 11, f = hash(cx + 3, r + 31);
          if (f > 0.93) c = g[n > 0.5 ? 2 : 1]; else if (lx === 0 || ly === 0) c = n > 0.55 ? M[2] : mix(K[2], K[1], 0.4); else { c = mix(K[3], f > 0.5 ? K[4] : K[2], Math.abs(f - 0.5) * 0.9); if (ly === 1 || lx === 1) c = mix(c, K[5], 0.34); else if (ly === 10 || lx === 14) c = mix(c, K[2], 0.5); if (n > 0.77) c = M[3]; }
        }
        else if (ro < 0) { c = dirt[n > 0.68 ? 3 : n < 0.27 ? 0 : n < 0.38 ? 1 : 2]; var st = hash((x >> 2) + 5, (y >> 2) + 9); if (st > 0.965) c = (x & 3) + (y & 3) === 0 ? K[5] : (y & 3) === 3 ? dirt[0] : (x & 3) < 3 ? K[3] : c; }
        else {
          c = ro < 0.16 ? g[0] : n > 0.70 ? g[3] : n < 0.29 ? g[1] : g[2];
          /* 短い草の株。むらの濃い所に寄せて、縦2〜4ドットの葉を3本ずつ */
          var gx = x >> 3, gy = (y / 7) | 0, t = hash(gx + 7, gy + 11);
          if (t > (n > 0.5 ? 0.56 : 0.84) && ro > 0.25) { var ax = x & 7, ay = y - gy * 7, o = 1 + (hash(gy, gx) * 4 | 0), tall = t > 0.9 ? 1 : 2; if ((ax === o || ax === o + 2) && ay > (ax === o ? tall - 1 : tall) && ay < 5) c = g[4]; else if (ax === o + 1 && ay > tall && ay < 6) c = g[0]; }
          if (name === 'woods' && hash((x >> 1) + 40, (y >> 1) + 3) > 0.985) c = leaf[(x >> 1) & 1];      // 落ち葉
        }
        /* 崖の下は暗く、崖の上の縁は明るく */
        var i = (x / PPU * CELL) | 0, j = (y / PPU * CELL) | 0, u = x / PPU * CELL - i, v = y / PPU * CELL - j, sh = 0;
        if (j > 0 && top[k - GW * 4 + 2] - h > 0.3) sh = 0.42 * (1 - v * 0.6); else if (j > 1 && top[k - GW * 8 + 2] - h > 0.3) sh = 0.17 * (1 - v);
        if (i > 0 && top[k - 3] - h > 0.3) sh = Math.max(sh, 0.36 * (1 - u)); if (i < GW - 1 && top[k + 4] - h > 0.3) sh = Math.max(sh, 0.20 * u);
        var lip = j < GD - 1 && h - top[k + GW * 4] > 0.3 && v > 0.70 ? 0.18 : 0;
        for (var m = 0; m < 3; m++) data[q + m] = c[m] * (1 - sh) + (250 - c[m]) * lip; data[q + 3] = 255;
      }
    }
  }
  /* 崖の面。256×256 の上半分が岩、下半分が遺跡の石積み。横だけがつながる。
     岩は、大きさのばらばらな石を積んだ形。石ごとに、左上の縁を明るく、右下を暗く、間のすき間を一番暗くする */
  function paintCliff() {
    var R = Dot.ramp([34, 20, 56]), R2 = Dot.ramp([24, 26, 48]), G = Dot.ramp([92, 42, 48]), K = Dot.ramp([42, 18, 64]), pts = [], x, y;
    for (var j = 0; j < 14; j++) for (var i = 0; i < 18; i++) pts.push([(i + (j & 1) * 0.5 + hash(i, j + 50) * 0.75) * 256 / 18, (j - 0.5 + hash(i + 30, j) * 0.7) * 10.4, 0.8 + hash(i, j + 90) * 0.5, hash(i + 9, j + 9)]);
    return canvasOf(256, 256, function (x, y) {
      if (y > 127) { var v = y - 128, r = Math.floor(v / 9), off = (r & 1) * 9 + Math.floor(hash(r, 3) * 4), w = 18, lx = (x + off) % 256 % w, ly = v % 9, f = hash(Math.floor((x + off) % 256 / w), r + 60), mo = noise(x / 9, y / 7 + 33);
        if (x > 251) lx = 0; if (mo > 0.72 - (v < 14 ? 0.18 : 0)) return ly === 0 ? G[2] : mix(G[3], G[2], f); if (ly === 0 || lx === 0) return K[1]; return ly === 1 || lx === 1 ? mix(K[3], K[4], 0.5 + f * 0.4) : ly === 8 || lx === w - 1 ? K[2] : f > 0.86 ? K[2] : mix(K[3], K[2], f * 0.5); }
      var a = 1e9, b = 1e9, p = null; pts.forEach(function (q) { var dx = Math.abs(x - q[0]); if (dx > 128) dx = 256 - dx; var d = Math.hypot(dx * 0.82, (y - q[1]) * 1.12) / q[2]; if (d < a) { b = a; a = d; p = q; } else if (d < b) b = d; });
      var ex = x - p[0]; if (ex > 128) ex -= 256; if (ex < -128) ex += 256; var ey = y - p[1], C = p[3] > 0.62 ? R2 : R, lit = -ex * 0.5 - ey * 0.85, gap = b - a;
      if (gap < 1.0) return C[0]; if (gap < 2.0) return lit > 1 ? C[3] : C[1];
      if (noise(x / 10 + 70, y / 8) > 0.70 && lit > 0) return lit > 4 ? G[4] : G[3];                    // 石の上に付いた苔
      return lit > 4.4 ? C[5] : lit > 1.8 ? C[4] : lit > -2.4 ? mix(C[3], C[4], p[3] * 0.4) : lit > -5 ? C[2] : C[1];
    });
  }

  /* ===== 立てて置く物の絵 ===== */
  function canvasOf(w, h, fn) {
    var c = document.createElement('canvas'); c.width = w; c.height = h; var g = c.getContext('2d'), im = g.createImageData(w, h);
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) { var p = fn(x, y); if (!p) continue; var i = (y * w + x) * 4; im.data[i] = p[0]; im.data[i + 1] = p[1]; im.data[i + 2] = p[2]; im.data[i + 3] = 255; }
    g.putImageData(im, 0, 0); return c;
  }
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
  var STONE = [44, 14, 68];
  function pillar(seed, w, h, broken) {
    var K = Dot.ramp(STONE), G = Dot.ramp([92, 40, 48]), t = new Uint8Array(w * h), m = w / 2, cap = broken ? 0 : 9;
    for (var y = 1; y < h - 1; y++) for (var x = 1; x < w - 1; x++) {
      var foot = y > h - 9, head = y < cap, r = foot ? m - 1 - (y < h - 6 ? 1 : 0) : head ? m - 1 - (y > 5 ? 1.6 : 0) : m - 3.2, e = (x + 0.5 - m) / r; if (Math.abs(e) > 1) continue;
      if (broken && y < 8 + 5 * Math.sin(x * 0.7 + seed) * 0.5 + hash(x >> 1, seed) * 5) continue;
      var v = -e * 0.9 + 0.18, joint = !foot && !head && (y - cap) % 15 === 0, flute = !foot && !head && x % 3 === 0;
      t[y * w + x] = joint ? 1 : noise(x / 3 + seed, y / 6) > 0.70 && e < 0.6 ? 11 : (foot || head) && (y === h - 9 || y === 1) ? 5 : Math.max(1, (v > 0.8 ? 5 : v > 0.35 ? 4 : v > -0.2 ? 3 : v > -0.6 ? 2 : 1) - (flute ? 1 : 0));
    }
    return inked(w, h, t, [K, G]);
  }
  /* 積んだ石で作る物。solid(x, y) が true の所を石で埋める。門・壁・石碑に使う */
  function masonry(seed, w, h, solid) {
    var K = Dot.ramp(STONE), G = Dot.ramp([92, 42, 48]), t = new Uint8Array(w * h);
    for (var y = 1; y < h - 1; y++) for (var x = 1; x < w - 1; x++) {
      if (!solid(x, y)) continue; var r = Math.floor(y / 8), off = (r & 1) * 7 + Math.floor(hash(r, seed) * 4), lx = (x + off) % 14, ly = y % 8, f = hash(Math.floor((x + off) / 14) + seed, r), topE = !solid(x, y - 1) || !solid(x, y - 2), left = !solid(x - 1, y) || !solid(x - 2, y), right = !solid(x + 1, y) || !solid(x + 2, y) || !solid(x + 3, y);
      t[y * w + x] = topE && noise(x / 5 + seed, y / 5) > 0.42 ? 12 : noise(x / 6 + seed, y / 7 + 9) > 0.68 ? 11 : topE || left ? 5 : lx === 0 || ly === 0 ? 1 : right ? 2 : ly === 1 || lx === 1 ? 4 : f > 0.8 ? 2 : 3;
    }
    return inked(w, h, t, [K, G]);
  }
  function letters(rows, sets) { return canvasOf(rows[0].length, rows.length, function (x, y) { return sets[rows[y][x]] || null; }); }
  function repeat(r, n) { return new Array(n).fill(r); }
  function pictures() {
    var K = Dot.ramp(STONE), G = Dot.ramp([92, 40, 48]), rk = Dot.ramp([36, 12, 58]), wt = Dot.ramp([212, 16, 46]), tk = Dot.ramp([24, 38, 46]), m = Dot.ramp([230, 18, 40]), wd = Dot.ramp([28, 40, 52]), cap = Dot.ramp([8, 62, 72]), pad = Dot.ramp([130, 44, 50]), st = Dot.ramp(STONE), iron = { '0': m[0], m: m[2], M: m[4], f: [214, 128, 44], F: [238, 190, 92], W: [238, 230, 180] }, wood = { '0': wd[0], a: wd[2], b: wd[3], c: wd[4], d: wd[1] };
    /* 橋の板1枚。木目は板の長い向きに流す。くぎは両はしに */
    function board(x, y, k, l) { var g = noise(l * 0.9 + k * 7, y / 9 + k * 3), b = mix(wd[2], wd[4], 0.35 + hash(k, 61) * 0.35); return l === 0 ? mix(wd[1], wd[0], 0.3) : l === 1 ? mix(b, wd[4], 0.7) : (y & 31) === 3 && (l === 3 || l === 5) ? wd[1] : g > 0.68 ? mix(b, wd[4], 0.5) : g < 0.32 ? mix(b, wd[2], 0.6) : b; }
    var arch = function (x, y) { var dx = x - 38, r = Math.hypot(dx, y < 40 ? (y - 40) * 1.02 : 0); if (y > 12 + 5 * Math.sin(x / 9) * (x > 52 ? 1 : 0) + (x > 58 ? (x - 58) * 1.4 : 0) && y < 40 && r > 21 && r < 37) return true; return y >= 40 && Math.abs(dx) > 21 && Math.abs(dx) < 37 && (dx < 0 || y > 40) || y > 76 && Math.abs(dx) > 19; };
    return {
      great: tree(23, 176, 178, 44, [104, 44, 44], { thick: 11 }), blossom: tree(77, 128, 116, 28, [336, 34, 58], { thick: 6.5, bloom: [342, 36, 94] }),
      oak: tree(11, 74, 90, 20, [98, 48, 48], { thick: 3.8 }), elm: tree(37, 62, 80, 18, [112, 44, 42]), ash: tree(71, 76, 96, 21, [80, 50, 54], { thick: 3.8 }), gold: tree(53, 66, 82, 18, [46, 58, 72]), amber: tree(59, 58, 72, 16, [28, 58, 68]),
      pineA: pine(3, 46, 98, [146, 40, 36]), pineB: pine(8, 36, 76, [134, 38, 40]), pineC: pine(15, 54, 116, [154, 40, 32]), bushA: tree(5, 34, 23, 0, [98, 46, 56]), bushB: tree(19, 26, 19, 0, [84, 46, 62]), bushC: tree(29, 32, 22, 0, [150, 38, 38]), bushP: tree(41, 32, 22, 0, [104, 42, 46], { bloom: [334, 46, 88] }),
      rockA: rock(4, 28, 19), rockB: rock(9, 18, 12), rockC: rock(14, 42, 31), rockD: rock(22, 58, 46), wetA: rock(31, 34, 20, [212, 16, 46]), wetB: rock(38, 20, 12, [212, 16, 50]),
      tuftA: blades(2, 10, 8, 7, [92, 44, 58]), tuftB: blades(6, 13, 11, 9, [80, 46, 60]), tuftC: blades(9, 8, 6, 5, [110, 40, 50]), tuftD: blades(10, 12, 10, 8, [138, 38, 42]), fern: blades(17, 20, 13, 13, [128, 44, 44]),
      reed: blades(12, 16, 28, 7, [84, 38, 50], [26, 50, 46], [2, 5]), wheat: blades(15, 17, 20, 7, [70, 42, 62], [46, 42, 84], [1, 5]),
      white: blades(21, 11, 10, 6, [98, 44, 52], [50, 6, 98], [3, 3]), pink: blades(24, 11, 11, 6, [98, 44, 50], [336, 48, 94], [3, 3]), blue: blades(27, 11, 10, 6, [104, 44, 48], [222, 54, 94], [3, 3]), yellow: blades(33, 10, 9, 6, [92, 46, 54], [48, 68, 98], [3, 3]), red: blades(35, 10, 10, 6, [98, 46, 48], [6, 68, 88], [3, 3]), violet: blades(39, 11, 13, 7, [112, 40, 48], [272, 46, 84], [2, 5]),
      hangA: fringe(3, 32, 15, [92, 42, 56]), hangB: fringe(8, 32, 18, [100, 42, 52]), hangC: fringe(13, 32, 13, [84, 42, 56]),
      pillar: pillar(3, 20, 70), pillarB: pillar(5, 20, 44, true), pillarC: pillar(9, 20, 26, true),
      arch: masonry(7, 76, 84, arch), obelisk: masonry(12, 34, 104, function (x, y) { var d = Math.abs(x - 16.5); return y > 94 ? d < 15 : y > 86 ? d < 12.5 : y > 8 ? d < 5.5 + (y - 8) * 0.045 : d < (y - 1) * 0.8; }),
      wall: masonry(17, 52, 30, function (x, y) { return y > 6 + 6 * noise(x / 6, 4) + (x > 34 ? (x - 34) * 0.7 : 0); }), block: masonry(21, 24, 18, function (x, y) { return y > 3 && x > 1 && x < 22; }),
      /* 立体に貼る絵。1 につき 16ドット。まわりの線は引かない（角の明るさは、rittai.js が面ごとに付ける） */
      sStone: canvasOf(72, 72, function (x, y) { var a = noise(x / 5 + 3, y / 4), b = hash(x + 9, y + 4), e = noise(x / 11, y / 9 + 40); return b > 0.985 ? mix(K[2], K[3], 0.4) : a > 0.72 ? mix(K[3], K[4], 0.6) : a < 0.27 ? mix(K[2], K[3], 0.72) : e > 0.70 ? mix(K[3], G[3], 0.55) : K[3]; }),
      sMoss: canvasOf(72, 72, function (x, y) { var a = noise(x / 3.4 + 8, y / 3), b = hash((x >> 1) + 2, y); return a < 0.33 ? K[3] : a < 0.40 ? G[2] : b > 0.86 ? mix(G[3], G[4], 0.4) : a > 0.60 ? G[3] : mix(G[2], G[3], 0.6); }),
      sFlute: canvasOf(48, 80, function (x, y) { var s = x % 4, a = noise(x / 6 + 2, y / 9), j = y % 20 === 0; return j ? K[2] : y % 20 === 1 ? K[4] : a > 0.70 ? G[3] : a > 0.67 ? G[2] : s === 0 ? mix(K[2], K[3], 0.25) : s === 1 ? K[4] : K[3]; }),
      sRune: canvasOf(17, 84, function (x, y) { var a = noise(x / 4 + 5, y / 5 + 9), u = x - 8, r = (y - 6) % 12, k = Math.floor((y - 6) / 12), on = y > 6 && y < 78 && Math.abs(u) < 5 && r < 9 && (r === 0 || r === 8 ? Math.abs(u) < 3 : u === 0 ? hash(k, 71) > 0.35 : Math.abs(u) === 3 ? hash(k + (r >> 2) * 7, 72) > 0.45 : r === 4 && hash(k, 73) > 0.4); return x === 1 || x === 15 ? K[4] : on ? K[1] : a > 0.72 ? G[3] : a < 0.3 ? mix(K[2], K[3], 0.5) : K[3]; }),
      sStep: canvasOf(132, 24, function (x, y) { var a = noise(x / 5 + 21, y / 3), j = (x + (y >> 3) * 9) % 27 === 0; return j ? K[2] : a > 0.84 ? G[3] : a > 0.62 ? mix(K[3], K[4], 0.6) : a < 0.22 ? mix(K[2], K[3], 0.75) : mix(K[3], K[4], 0.3); }),
      sRock: canvasOf(96, 96, function (x, y) { var a = noise(x / 6 + 60, y / 5), b = noise((x + y) / 9, (y - x) / 4 + 90), c = hash(x + 31, y + 7); return b > 0.745 ? mix(rk[2], rk[3], 0.62) : a > 0.70 ? mix(rk[3], rk[4], 0.4) : a < 0.28 ? mix(rk[2], rk[3], 0.65) : c > 0.985 ? mix(rk[3], rk[4], 0.5) : rk[3]; }),
      sWet: canvasOf(96, 96, function (x, y) { var a = noise(x / 6 + 60, y / 5), b = noise((x + y) / 9, (y - x) / 4 + 90); return b > 0.745 ? mix(wt[2], wt[3], 0.6) : a > 0.70 ? wt[4] : a < 0.28 ? mix(wt[2], wt[3], 0.45) : wt[3]; }),
      sWood: canvasOf(132, 24, function (x, y) { var g = noise(x / 14, y * 0.9 + 12), k = hash(x >> 1, y + 90); return g > 0.68 ? wd[4] : g < 0.30 ? wd[2] : k > 0.97 ? wd[1] : mix(wd[3], wd[2], 0.25); }),
      sBark: canvasOf(48, 48, function (x, y) { var g = noise(x * 0.8 + 5, y / 9 + 30), s = (x + Math.floor(noise(3, y / 6) * 3)) % 6; return s === 0 ? wd[1] : g > 0.64 ? wd[4] : g < 0.34 ? wd[2] : mix(wd[2], wd[3], 0.6); }),
      sTrunk: canvasOf(110, 84, function (x, y) { var g = noise(x * 0.5 + 15, y / 12 + 60), s = (x + Math.floor(noise(9, y / 7) * 5)) % 9, m = noise(x / 6 + 50, y / 8); return m > 0.70 && y > 30 ? (m > 0.76 ? G[3] : G[2]) : s === 0 ? tk[1] : s === 1 ? tk[4] : g > 0.66 ? tk[4] : g < 0.34 ? tk[2] : tk[3]; }),
      sRing: canvasOf(16, 16, function (x, y) { var r = Math.hypot(x - 7.5, y - 7.5) + (hash(x, y) - 0.5) * 0.5; return r > 7 ? wd[2] : r % 2.4 < 0.8 ? wd[3] : mix(wd[4], wd[5], 0.35); }),
      sSign: canvasOf(18, 7, function (x, y) { return y === 0 || y === 6 || x === 0 || x === 17 ? wd[2] : y === 2 && x > 2 && x < 14 && x % 4 !== 1 || y === 4 && x > 2 && x < 11 && x % 5 !== 0 ? wd[1] : wd[4]; }),
      sIron: canvasOf(16, 40, function (x, y) { return mix(m[1], m[3], 0.55); }),
      sGlass: canvasOf(6, 8, function (x, y) { return x === 0 || x === 5 || y === 0 || y === 7 ? [150, 78, 30] : x > 1 && x < 4 && y > 1 && y < 6 ? [250, 232, 176] : [240, 186, 90]; }),
      /* 木を厚く見せる、幹の無い葉のかたまり。本体の前と後ろに置く */
      cOak: tree(111, 44, 34, 0, [98, 48, 48]), cElm: tree(137, 38, 32, 0, [112, 44, 42]), cAsh: tree(171, 46, 36, 0, [80, 50, 54]), cGold: tree(153, 40, 32, 0, [46, 58, 72]), cAmber: tree(159, 36, 30, 0, [28, 58, 68]), cGreat: tree(123, 92, 66, 0, [104, 44, 44]), cBlossom: tree(177, 62, 46, 0, [336, 34, 58], { bloom: [342, 36, 94] }),
      greatC: tree(23, 176, 178, 44, [104, 44, 44], { thick: 11, bare: true }), blossomC: tree(77, 128, 116, 28, [336, 34, 58], { thick: 6.5, bare: true, bloom: [342, 36, 94] }),
      shroom: letters(['..000..', '.0ccc0.', '0ccwcc0', '0cwccd0', '.0sss0.', '..0s0..', '..000..'], { '0': cap[0], c: cap[3], w: [240, 230, 214], d: cap[2], s: [222, 206, 180] }),
      stump: letters(['...000000...', '.00cccccc00.', '0ccbbccbbcc0', '0bccccccccb0', '0ab000000ba0', '0abbabbabaa0', '0abbabbabaa0', '0abbabbbaad0', '0aabbabaadd0', '000000000000'], wood),
      log: letters(['..00000000000000000000...', '.0ccccccccccccccccc0cc0..', '0cbbbbcbbbbbbcbbbb0cbbc0.', '0bbabbbbbabbbbbabb0bcab0.', '0babbbbabbbbabbbba0bacb0.', '0aabaaabbaaaabaaaa0cbbc0.', '.0dddaaadddaaadddd00cc0..', '..000000000000000000000..'], wood),
      sign: letters(['000000000000000.', '0ccccccccccccc00', '0b0bb00b000bbbb0', '0bbbbbbbbbbbbb00', '000000000000000.'].concat(repeat('......0ba0......', 12), ['.....0bbaa0.....']), wood),
      fence: letters(['.0000...........................0000.', '.0cb0...........................0cb0.', '.0cb00000000000000000000000000000cb0.', '.0cbccccccccccccccccccccccccccccccb0.', '.0cbbbbbbabbbbbbbbbbabbbbbbbbbabbcb0.', '.0ca00000000000000000000000000000ca0.', '.0ca0...........................0ca0.', '.0ca00000000000000000000000000000ca0.', '.0cabbbbbbbbbabbbbbbbbbbbbabbbbbbca0.', '.0ca00000000000000000000000000000ca0.', '.0ca0...........................0ca0.', '.0aa0...........................0aa0.'], wood),
      lamp: letters(['....00000....', '...0mmmmm0...', '..0mMMMMMm0..', '..000000000..', '..0fFFFFFf0..', '..0fFWWWFf0..', '..0fFWWWFf0..', '..0fFWWWFf0..', '..0ffFFFff0..', '..000000000..', '...0mmmmm0...', '....00000....'].concat(repeat('.....0M0.....', 32), repeat('...0mmmmm0...', 4)), iron),
      pad: canvasOf(16, 14, function (x, y) { var u = (x - 7.5) / 7.5, v = (y - 6.5) / 6.5, r = u * u + v * v; return r > 1 || Math.abs(u - 0.1) < v * 0.45 && v > 0 ? null : r > 0.78 ? pad[2] : u < -0.1 ? pad[4] : pad[3]; }),
      plank: canvasOf(32, 32, function (x, y) { var k = x >> 3, l = x & 7; return board(x, y, k, l); }),
      plankX: canvasOf(32, 32, function (x, y) { return board(y, x, (y >> 3) + 5, y & 7); }),
      beam: canvasOf(32, 8, function (x, y) { return y === 0 ? wd[4] : y > 5 ? wd[0] : (x & 15) === 0 ? wd[1] : wd[2]; }),
      rail: letters(['00000000000000000000000000000000', 'cccccccccccccccccccccccccccccccc', 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb', '00000000000000000000000000000000'].concat(repeat('.0cba0..........0cba0...........', 10)), wood)
    };
  }
  /* 絵を1枚の大きな絵に詰める。描く回数を減らすため */
  function pack() {
    var P = pictures(), names = Object.keys(P).sort(function (a, b) { return P[b].height - P[a].height; }), S = 1024, T = 2048, c = document.createElement('canvas'), g, x = 2, y = 2, row = 0, at = {};
    c.width = S; c.height = T; g = c.getContext('2d');
    names.forEach(function (n) { var p = P[n]; if (x + p.width + 2 > S) { x = 2; y += row + 2; row = 0; } g.drawImage(p, x, y); at[n] = [x, y, p.width, p.height]; x += p.width + 2; row = Math.max(row, p.height); });
    if (y + row > T) throw new Error('草木の絵が1枚に入りきりません'); return { canvas: c, at: at };
  }

  /* ===== 置き場所 =====
     props  [絵の名前, x, z, 揺れる大きさ, ぶつかる半径, 影を付けるか]
     lamps  街灯 [x, 高さ, z]      beams  木もれ日 [x, z, 幅, 高さ, 濃さ]
     置く順: 目印（大きな物。手で決める） → 囲い（崖ぎわと端を、木で縁取る） → 中くらいの物 → 草と花。戦う広場と道には、ぶつかる物を置かない */
  var props = [], lamps = [], beams = [];
  (function () {
    var R = rnd(4711), x, z, i, j;
    function dry(x, z, r) { return fine(road, x, z) > r && fine(water, x, z) < -0.45 && !bridge(x, z); }
    function flat(x, z, r) { var h = height(x, z); return [[r, 0], [-r, 0], [0, r], [0, -r]].every(function (o) { return Math.abs(height(x + o[0], z + o[1]) - h) < 0.05; }); }
    /* 大きな物どうしが、めり込まないだけ離れているか */
    function clear(x, z, r) { return props.every(function (p) { return !p[4] || Math.hypot(p[1] - x, (p[2] - z) * 1.2) > p[4] + r; }); }
    function arena(x, z, m) { return PLACES.some(function (p) { return Math.pow((x - p[1]) / (p[3] + m), 2) + Math.pow((z - p[2]) / (p[4] + m * 0.7), 2) < 1; }); }
    function put(name, x, z, sway, r, shadow) { props.push([name, x, z, sway, r, shadow]); }
    function pick(l) { return l[Math.floor(R() * l.length)]; }
    /* 目印。場所ごとに1つ、遠くからでも分かる大きな物を、広場の奥（北）に立てる */
    put('great', 22.6, 24.6, 0.7, 1.5, true); put('blossom', 31.5, 60.6, 0.8, 0.9, true); put('obelisk', 108.5, 21.6, 0, 1.1, true); put('arch', 108.5, 28.6, 0, 0, true);
    [[101, 27.4, 'pillar'], [104, 24.4, 'pillar'], [113, 24.4, 'pillarB'], [116, 27.4, 'pillar'], [98.6, 33.4, 'pillarB'], [98.4, 40.4, 'pillar'], [118.8, 40.4, 'pillar'], [118.6, 33.4, 'pillarC'], [103.6, 41.2, 'pillarC'], [113.6, 41.2, 'pillarB'], [103.4, 47.4, 'pillar'], [114, 47.2, 'pillarB']].forEach(function (p) { put(p[2], p[0], p[1], 0, 0.6, true); });
    [[101.4, 33.0, 'wall'], [115.4, 32.8, 'wall'], [120, 36.6, 'block'], [97.4, 37, 'block'], [102.4, 21.4, 'wall'], [114.6, 21, 'wall'], [117, 23.4, 'block'], [119, 45, 'block'], [100.4, 45.4, 'block']].forEach(function (p) { put(p[2], p[0], p[1], 0, p[2] === 'wall' ? 1.2 : 0.7, true); });
    [[60.4, 34.6, 'rockD'], [72.6, 34.0, 'rockC'], [62.6, 36.2, 'wetA'], [70.6, 35.8, 'wetA'], [64.2, 28.9, 'wetB'], [69.4, 29.0, 'wetB'], [61.6, 20, 'rockC'], [73, 19, 'rockD'], [46.4, 24.6, 'rockD'], [90.2, 25.4, 'rockC']].forEach(function (p) { put(p[2], p[0], p[1], 0, p[2] === 'rockD' ? 1.4 : p[2][0] === 'w' ? 0 : 0.9, true); });
    [[17.4, 33.2, 'log'], [27.6, 28.2, 'stump'], [88.4, 61, 'log'], [47.6, 51.8, 'stump'], [38, 58.4, 'log']].forEach(function (p) { put(p[2], p[0], p[1], 0, 0.7, true); });
    [[34.6, 44.6], [60, 44.8], [76.6, 49.6], [95, 53.6], [58.4, 61.8]].forEach(function (p) { put('sign', p[0], p[1], 0, 0.3, true); });
    /* 木。北の崖の上と、地図の端は密に。森は、道と広場だけを空ける。ほかの場所は、縁取りに数本だけ */
    for (j = 0; j < D / 2; j++) for (i = 0; i < W / 2; i++) {
      x = i * 2 + R() * 2; z = j * 2 + R() * 2; var h = height(x, z), n = zone(x, z), rim = z < 17 || z > 86 || x < 5 || x > W - 5, by = z < 72 && (x < 8 || x > W - 8), p = z > 70 && z < 87 ? 0 : rim ? 0.86 : by ? 0.6 : { woods: 0.52, falls: 0.10, ruin: 0.05, bloom: 0.02, lake: 0.05, open: 0.055 }[n];
      if (R() > p || !dry(x, z, 1.3) || !flat(x, z, 0.7) || arena(x, z, 1.4) || Math.hypot(x - 22.6, z - 24.6) < 5 || Math.hypot(x - 31.5, z - 60.6) < 4 || Math.hypot(x - 108.5, z - 24) < 7) continue;
      if (z < 40 && Math.abs(x - 66) < 7 && !rim || n === 'ruin' && ruin(x, z)) continue;                                          // 滝の前は、何も立てない
      put(pick(n === 'woods' || rim && x < 92 ? ['pineA', 'pineB', 'pineC', 'pineA', 'elm', 'oak'] : n === 'ruin' || rim && z < 40 ? ['gold', 'amber', 'gold', 'pineB'] : n === 'falls' ? ['pineA', 'pineB', 'elm'] : n === 'lake' ? ['ash', 'elm'] : ['oak', 'ash', 'elm', 'ash']), x, z, 0.9, 0.5, true);
    }
    /* 手前（南）の端は、背の低い茂みと岩だけで囲う。高い木を立てると、その向こうの広場が隠れる */
    for (i = 0; i < 150; i++) { x = R() * W; z = 78.5 + R() * 8; if (dry(x, z, 0.7) && clear(x, z, 0.75)) put(x < 48 ? pick(['bushP', 'bushA', 'bushP']) : pick(['bushA', 'bushB', 'bushC', 'rockA']), x, z, 0.4, 0.45, true); }
    for (i = 0; i < 300; i++) { x = R() * W; z = 15 + R() * 62; n = zone(x, z); if (dry(x, z, 0.7) && flat(x, z, 0.5) && !arena(x, z, 0.6) && (n !== 'bloom' || R() < 0.5) && clear(x, z, 0.75)) put(n === 'woods' ? pick(['bushC', 'bushC', 'bushA']) : n === 'bloom' ? 'bushP' : pick(['bushA', 'bushB', 'bushB']), x, z, 0.4, 0.45, true); }
    for (i = 0; i < 170; i++) { x = R() * W; z = 15 + R() * 64; n = zone(x, z); if (dry(x, z, 0.6) && flat(x, z, 0.4) && !arena(x, z, 0.5) && n !== 'bloom') { var k = pick(['rockA', 'rockB', 'rockB', 'rockC']); var kr = n === 'ruin' ? 0.8 : k === 'rockC' ? 1.1 : k === 'rockA' ? 0.8 : 0.5; if (clear(x, z, kr + 0.4)) put(n === 'ruin' ? 'block' : k, x, z, 0, kr, true); } }
    /* 草と花。場所ごとに種類を変え、むらの濃い所へ寄せる。戦う広場の中は、低い草だけを少し */
    var GRASS = { open: ['tuftA', 'tuftB', 'tuftC', 'tuftB'], woods: ['fern', 'tuftD', 'fern', 'tuftD', 'tuftC'], bloom: ['tuftA', 'tuftC'], lake: ['tuftB', 'wheat', 'tuftA'], ruin: ['tuftA', 'wheat', 'tuftC'], falls: ['tuftD', 'fern', 'tuftA'] };
    for (i = 0; i < 5200; i++) { x = R() * W; z = 9 + R() * 80; n = zone(x, z); var g = noise(x / 3.4 + 7, z / 2.6); if (!dry(x, z, 0.15) || !flat(x, z, 0.3) || g < 0.40 && R() < 0.8) continue; if (n === 'ruin' && ruin(x, z) && R() < 0.72) continue; if (arena(x, z, 0) && R() < 0.72) continue; put(arena(x, z, 0) ? pick(['tuftC', 'tuftA']) : pick(GRASS[n]), x, z, 0.35, 0, false); }
    var BAND = ['pink', 'white', 'violet', 'yellow', 'red', 'blue', 'pink', 'white'];
    for (i = 0; i < 3200; i++) {
      var a = R() * 6.28, q = Math.sqrt(R()); x = BLOOM[0] + Math.cos(a) * q * BLOOM[2]; z = BLOOM[1] + Math.sin(a) * q * BLOOM[3]; if (!dry(x, z, 0.12) || !flat(x, z, 0.3)) continue;
      var b = z * 0.36 + x * 0.10 + noise(x / 5, z / 4) * 2.2, s = b - Math.floor(b); if (s < 0.14 || arena(x, z, 0) && Math.hypot((x - 28) / 9, (z - 66) / 4) < 0.62 + noise(x, z) * 0.3) continue;                 // 帯と帯の間と、広場の真ん中は空ける
      put(BAND[((Math.floor(b) % 8) + 8) % 8], x, z, 0.35, 0, false);
    }
    for (i = 0; i < 520; i++) { x = R() * W; z = 16 + R() * 60; n = zone(x, z); if (dry(x, z, 0.1) && flat(x, z, 0.3) && noise(x / 2.2, z / 2 + 60) > 0.55) put(n === 'woods' ? pick(['shroom', 'violet', 'white']) : n === 'ruin' ? pick(['white', 'yellow']) : n === 'falls' ? pick(['blue', 'white']) : pick(['white', 'yellow', 'blue', 'yellow']), x, z, 0.35, 0, false); }
    for (i = 0; i < 5200; i++) { x = 58 + R() * 64; z = 15 + R() * 64; q = fine(water, x, z); if (q > -0.5 && q < 0.25 && fine(road, x, z) > 0.8 && !near(BRIDGES, x, z, 0.6) && (z > 50 || noise(x / 2, z / 2) > 0.6) && Math.abs(z - 28) > 1.6 && Math.abs(z - 14) > 1.6 && !(z < 37 && z > 28) && (z < 60 || noise(x / 3, z / 3 + 4) > 0.44)) put('reed', x, z, 0.8, 0, false); }
    for (x = 24; x < 44; x += 2.2) { z = roadZ(x) + 3.1; if (Math.abs(x - 37) > 2 && !arena(x, z, 0)) put('fence', x, z, 0, 0.55, true); }
    [[10], [21], [34], [45], [58.5], [75.5], [87], [118]].forEach(function (p) { put('lamp', p[0], roadZ(p[0]) - 2.2, 0, 0.3, true); });
    [[17.6, 36.8], [26.6, 36.8], [28.4, 26.4], [36.6, 63.4], [58.6, 20.4], [75.4, 20.4], [57.2, 36], [83.4, 36], [94.6, 60.6], [99.4, 60.6], [103.2, 43.4], [113.8, 43.4], [103.8, 27.2], [113.2, 27.2]].forEach(function (p) { put('lamp', p[0], p[1], 0, 0.3, true); });
    props.forEach(function (p) { if (p[0] === 'lamp') lamps.push([p[1], height(p[1], p[2]) + 2.5, p[2] + 0.1]); });
    [[18.4, 29.6, 3.2, 9, 1], [23.4, 31.4, 4.2, 10, 1.2], [28.6, 30, 2.6, 9, 0.8], [14, 40, 2.6, 8, 0.7], [33, 38, 2.8, 8, 0.7], [37.6, 30, 2.4, 8, 0.6], [108.6, 26.6, 4.4, 11, 0.9], [101, 36, 3, 9, 0.5], [31, 63, 3.6, 9, 0.5], [77, 23, 3.4, 8, 0.5], [61, 35, 3, 9, 0.6]].forEach(function (b) { beams.push(b); });
    props.sort(function (a, b) { return a[2] - b[2]; });
    props.forEach(function (p) {
      if (!p[4]) return; var r = p[4]; for (var j = Math.floor((p[2] - r) * CELL); j <= (p[2] + r) * CELL; j++) for (var i = Math.floor((p[1] - r) * CELL); i <= (p[1] + r) * CELL; i++) if (i >= 0 && j >= 0 && i < GW && j < GD && Math.hypot((i + 0.5) / CELL - p[1], (j + 0.5) / CELL - p[2]) < r + 0.1) walk[j * GW + i] = 0;
    });
    [106.5, 110.5].forEach(function (x) { for (var i = -1; i < 1; i++) for (var j = -1; j < 1; j++) walk[cellOf(x + i * 0.5, 28.6 + j * 0.5)] = 0; });      // 門の両足
    RAMPS.forEach(function (r) { for (var z = r[2] + 1.25; z < r[3] - 0.5; z += 0.5) { walk[cellOf(r[0] - 0.25, z)] = 0; walk[cellOf(r[1] + 0.25, z)] = 0; } });      // 階段の両わきの石
  })();

  /* ===== 光の地図 =====
     1ますの4分の1ごとに、[日の当たり方, まわりの暗さ] を先に計算しておく。崖の長い影、林の中の暗さ、木もれ日が、描く時には絵を1回読むだけで出る。
     dir は影の伸びる向き [横, 奥行き]（高さ1あたり）。時刻が変わるたびに作り直す */
  function bake(dir) {
    var out = new Uint8Array(FW * FD * 4), H = new Float32Array(FW * FD), i, j, k, x, z, L = Math.hypot(dir[0], dir[1]), ux = dir[0] / L, uz = dir[1] / L;
    for (j = 0; j < FD; j++) for (i = 0; i < FW; i++) H[j * FW + i] = height((i + 0.5) / FINE, (j + 0.5) / FINE);
    /* 石段の両わきの手すり（rittai.js）も、影を作り、光を受ける */
    RAMPS.forEach(function (r) { if (!r[5]) return; for (var j = Math.floor(r[2] * FINE); j < r[3] * FINE; j++) for (var i = Math.floor((r[0] - 0.5) * FINE); i < (r[1] + 0.5) * FINE; i++) { var x = (i + 0.5) / FINE, z = (j + 0.5) / FINE; if (x < r[0] || x > r[1]) H[j * FW + i] = height((r[0] + r[1]) / 2, z) + 0.3; } });
    function at(x, z) { return H[clamp(Math.floor(z * FINE), 0, FD - 1) * FW + clamp(Math.floor(x * FINE), 0, FW - 1)]; }
    /* 林の濃さ。木のまわりを丸く足し合わせる */
    var shade = new Float32Array(FW * FD); props.forEach(function (p) {
      if (!p[5] || !p[3] || p[3] < 0.6) return; var r = p[0] === 'great' ? 5.4 : p[0] === 'blossom' ? 3.4 : 2.1, cx = p[1] + dir[0] * 2.4, cz = p[2] + dir[1] * 2.4; for (var j = Math.max(0, Math.floor((cz - r) * FINE)); j < Math.min(FD, (cz + r) * FINE); j++) for (var i = Math.max(0, Math.floor((cx - r) * FINE)); i < Math.min(FW, (cx + r) * FINE); i++) { var d = Math.hypot((i + 0.5) / FINE - cx, ((j + 0.5) / FINE - cz) * 1.25) / r; if (d < 1) shade[j * FW + i] += (1 - d * d) * 0.62; }
    });
    for (j = 0; j < FD; j++) for (i = 0; i < FW; i++) {
      k = j * FW + i; x = (i + 0.5) / FINE; z = (j + 0.5) / FINE; var h = H[k], sun = 1, s, ao = 0;
      for (s = 0.3; s < 7; s += 0.3) { var up = s / L, d = at(x - ux * s, z - uz * s) - h - up; if (d > 0) { sun = 0; break; } if (d > -0.18) sun = Math.min(sun, -d / 0.18); if (up > 5) break; }
      for (s = 0; s < 8; s++) { var c = [[0.5, 0], [-0.5, 0], [0, -0.5], [0.4, -0.4], [-0.4, -0.4], [0, -1.1], [0.9, 0], [-0.9, 0]][s]; ao += clamp(at(x + c[0], z + c[1]) - h, 0, 1.6); }
      var leaf = Math.min(0.92, shade[k]), gap = noise(x / 1.15 + 9, z / 0.95) * 0.65 + noise(x / 0.5, z / 0.42 + 31) * 0.35; leaf *= 1 - smooth((gap - 0.56) / 0.10) * 0.85;      // 葉のすき間から落ちる光
      out[k * 4] = 255 * sun * (1 - leaf); out[k * 4 + 1] = 255 * (1 - Math.min(0.42, ao * 0.085)) * (1 - Math.min(0.30, shade[k] * 0.22)); out[k * 4 + 3] = 255;
    }
    return out;
  }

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
  /* 歩き始める所。最初の広場の、滝が正面の奥に見える所 */
  var start = [PLACES[0][1], PLACES[0][2]];
  /* 歩き始める所から歩いて行けない所は、歩けない所にする。敵が、着けない場所に出ない */
  (function () {
    var s = cellOf(start[0], start[1]), list = [s], seen = new Uint8Array(GW * GD); seen[s] = 1;
    while (list.length) { var c = list.pop(); [c - 1, c + 1, c - GW, c + GW].forEach(function (n) { if (n >= 0 && n < GW * GD && !seen[n] && linked(c, n)) { seen[n] = 1; list.push(n); } }); }
    for (var i = 0; i < seen.length; i++) if (!seen[i]) walk[i] = 0;
  })();
  return { W: W, D: D, GW: GW, GD: GD, CELL: CELL, PPU: PPU, FW: FW, FD: FD, WATER: WATER, STEP: STEP, FALLS: FALLS, BRIDGES: BRIDGES, RAMPS: RAMPS, STAIRS: STAIRS, tread: tread, PLACES: PLACES, LAKE: LAKE, top: top, water: water, road: road, props: props, lamps: lamps, beams: beams, start: start,
    height: height, base: function (z) { return base(z) * STEP; }, bridge: bridge, zone: zone, built: function (x, z) { return ruin(x, z - 0.3) && z > 27; }, waterAt: function (x, z) { return fine(water, x, z); }, riverX: riverX, riverR: riverR, noise: noise, hash: hash, walkable: function (x, z) { return !!walk[cellOf(x, z)]; }, route: route, straight: clear, paintGround: paintGround, paintCliff: paintCliff, pack: pack, bake: bake };
})();
