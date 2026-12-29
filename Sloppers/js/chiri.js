/* 大陸の地図。どこに何地方があり、道・川・広場・野営地・名所がどこにあるかを、場所の数字だけから決める。
   絵は何も描かない。画面でも、地面を作る係（tsuchi.js）でも、同じ答えを返す。

   場所の決まり: x 横（右が正）/ z 奥行き（手前が正）/ y 高さ。1 が 16ドット
     地方   横 1024 × 奥行き 768 の区切りを、境目を曲げて並べる。4×3 で12地方。その外は「外縁」。地方の種をばらまいて、限りなく続く
     広場   40 ごとに1つ（site）。全部の広場は、東と南の隣の広場と、必ず歩ける道でつながっている。だから、どこへでも必ず歩いて行ける
     高さ   1段 1.25。広場と道の所だけ、なめらかにならす。水は、いつも一番低い段にある
   地図の中身を変える時は、下の LAND の表だけを直す */
var Chiri = (function () {
  'use strict';
  var C = 32, G = 40, CELL = 2, STEP = 1.25, WATER = -0.15, RW = 1024, RD = 768, COLS = 4, ROWS = 3, far = K.far, wide = K.wide, clamp = K.clamp, smooth = K.smooth;
  var GRID = [[4, 11, 10, 9], [0, 3, 5, 8], [1, 2, 6, 7]];      // 北から南へ、西から東へ。数字は LAND の番号
  /* name 地方の名前 / short 地図の札 / lv 敵の強さの幅 / amp 起伏 / wet 水の多さ / marks 名所3つ / lair 主のすみか / camp 野営地の呼び名 */
  var LAND = [
    { name: '草原と大樹の森', short: '大樹の森', lv: [1, 36], amp: 2.0, wet: 1.0, marks: ['千年樫', '水車小屋', '羊飼いの丘'], lair: '切り株のほら', camp: '焚き火あと' },
    { name: '海辺の港', short: '港', lv: [34, 62], amp: 1.0, wet: 0.7, marks: ['白塗りの灯台', '魚市場', '沈んだ帆船'], lair: '満ち潮の入り江', camp: '網小屋' },
    { name: '放課後の学校町', short: '学校町', lv: [60, 88], amp: 0.8, wet: 0.5, marks: ['時計塔の校舎', '踏切', '駄菓子屋の角'], lair: '使われないプール', camp: 'バス停' },
    { name: '棚田と鳥居', short: '棚田', lv: [86, 116], amp: 2.8, wet: 1.0, marks: ['千本鳥居', '石段の社', '竹の抜け道'], lair: '水口の淵', camp: '茶店' },
    { name: '雪山と湯煙', short: '雪山', lv: [114, 146], amp: 3.2, wet: 0.7, marks: ['露天の湯', '凍った滝', '峠の山小屋'], lair: '湯元の洞', camp: '雪囲いの小屋' },
    { name: '雨の未来都市', short: '雨の街', lv: [142, 178], amp: 1.0, wet: 1.0, marks: ['高架下の屋台', '傘の交差点', '止まった昇降機'], lair: '地下配水場', camp: '軒下' },
    { name: '砂漠と隠れたスラム', short: '砂漠', lv: [174, 212], amp: 1.5, wet: 0.2, marks: ['トタンの市', '涸れた井戸', '半分埋まった巨像'], lair: '砂の下の貯水池', camp: '日よけの幕' },
    { name: '菓子と遊園地', short: '遊園地', lv: [208, 248], amp: 1.2, wet: 0.7, marks: ['観覧車', '回転木馬', '焼き菓子の門'], lair: '綿あめ工場', camp: '切符売り場' },
    { name: '火山と鍛冶場', short: '火山', lv: [244, 286], amp: 3.0, wet: 0.8, marks: ['大ふいご', '黒曜の階段', '鋳型の谷'], lair: '休まない炉', camp: '炭焼き小屋' },
    { name: '廃れた軌道基地', short: '軌道基地', lv: [282, 322], amp: 1.2, wet: 0.4, marks: ['傾いた発射台', '受信皿の丘', '七番格納庫'], lair: '燃料槽', camp: '気密室' },
    { name: '冥府の川辺', short: '冥府', lv: [318, 360], amp: 1.8, wet: 1.5, marks: ['渡し場', '灯籠の並木', '名の無い墓地'], lair: '六文の関', camp: '渡し守の小屋' },
    { name: '月面', short: '月面', lv: [356, 398], amp: 1.6, wet: 0, marks: ['着陸船', '足あとの丘', '青い星の見える縁'], lair: '静かの海の底', camp: '観測所' }
  ];
  var W = RW * COLS, D = RD * ROWS;

  /* ===== 地方 ===== */
  function bent(x, z) { return [x + (wide(x / 300, z / 300, 1) - 0.5) * 150 + (wide(x / 60, z / 60, 3) - 0.5) * 22, z + (wide(x / 300, z / 300, 2) - 0.5) * 130 + (wide(x / 60, z / 60, 4) - 0.5) * 22]; }
  function blockLand(c, r) {
    if (c >= 0 && r >= 0 && c < COLS && r < ROWS) return GRID[r][c];
    var n = Math.floor(far(c, r, 77) * 12); if (far(c - 1, r, 77) * 12 >> 0 === n) n = (n + 5) % 12; return n;
  }
  function landAt(x, z) { var p = bent(x, z); return blockLand(Math.floor(p[0] / RW), Math.floor(p[1] / RD)); }
  /* 境目の近くでは、2つの地方を混ぜる。返すのは [地方a, 地方b, bの割合 0〜0.5] */
  function mixAt(x, z) {
    var p = bent(x, z), c = Math.floor(p[0] / RW), r = Math.floor(p[1] / RD), u = p[0] - c * RW, v = p[1] - r * RD, a = blockLand(c, r), dx = Math.min(u, RW - u), dz = Math.min(v, RD - v), d = Math.min(dx, dz), B = 26;
    if (d >= B) return [a, a, 0]; var b = dx < dz ? blockLand(u < RW / 2 ? c - 1 : c + 1, r) : blockLand(c, v < RD / 2 ? r - 1 : r + 1); return [a, b, 0.5 * (1 - smooth(d / B))];
  }
  function blend(x, z, key) { var m = mixAt(x, z); return LAND[m[0]][key] * (1 - m[2]) + LAND[m[1]][key] * m[2]; }

  /* ===== 水と起伏 ===== */
  /* 水の縁までの長さ。中が正 */
  function water(x, z) {
    var m = mixAt(x, z), wet = LAND[m[0]].wet * (1 - m[2]) + LAND[m[1]].wet * m[2]; if (wet < 0.05) return -20;
    var n = wide(x / 190, z / 160, 11) + (wide(x / 37, z / 31, 12) - 0.5) * 0.16, d = Math.abs(n - 0.5) * 118, w = 2.5 * Math.min(1.5, wet) - d - (wet < 0.45 ? 1 : 0);
    if (wet > 0.3) { var l = wide(x / 58, z / 44, 13) * 0.8 + wide(x / 21, z / 17, 14) * 0.2; w = Math.max(w, (l - (0.86 - 0.10 * Math.min(1, wet))) * 46); }
    /* 港の南は、海 */
    if (m[0] === 1 || m[1] === 1) { var p = bent(x, z), v = p[1] - Math.floor(p[1] / RD) * RD; if (m[0] === 1) w = Math.max(w, Math.min(8, (v - RD * 0.60) * 0.5 + (wide(x / 50, z / 50, 15) - 0.5) * 34)); }
    return clamp(w, -20, 8);
  }
  function level(x, z, wa) {
    var a = blend(x, z, 'amp'), n = wide(x / 74, z / 62, 21) * 0.66 + wide(x / 27, z / 22, 22) * 0.34, f = smooth((-(wa === undefined ? water(x, z) : wa) - 1.6) / 6);
    return Math.max(0, Math.floor((smooth((n - 0.30) / 0.42) * a + (wide(x / 9, z / 8, 23) - 0.5) * 0.34) * f + 0.18));
  }

  /* ===== 広場（site） =====
     kind  hunt 敵の群れがいる / camp 野営地 / mark 名所 / lair 主のすみか / find 拾い物 */
  var kept = new Map();
  function specials(c, r) {                                   // 地方の区切り1つの中の、名所3つと、主のすみか。広場の番号で返す
    var key = 's' + c + ',' + r, s = kept.get(key); if (s) return s;
    function h(n) { return far(c, r, 300 + n); } var i0 = Math.ceil(c * RW / G), j0 = Math.ceil(r * RD / G);
    s = { marks: [[i0 + 4 + Math.floor(h(1) * 5), j0 + 9 + Math.floor(h(2) * 4)], [i0 + 10 + Math.floor(h(3) * 5), j0 + 3 + Math.floor(h(4) * 4)], [i0 + 12 + Math.floor(h(5) * 4), j0 + 12 + Math.floor(h(6) * 3)]], lair: [i0 + 19 + Math.floor(h(7) * 3), j0 + 12 + Math.floor(h(8) * 3)] };
    s.marks.forEach(function (m) { if ((m[0] % 5 + 5) % 5 === 2 && (m[1] % 5 + 5) % 5 === 2) m[0]++; }); if ((s.lair[0] % 5 + 5) % 5 === 2 && (s.lair[1] % 5 + 5) % 5 === 2) s.lair[0]++; kept.set(key, s); return s;
  }
  function site(i, j) {
    var key = i + ',' + j, s = kept.get(key); if (s) return s; if (kept.size > 30000) kept.clear();
    var x = (i + 0.5) * G + (far(i, j, 31) - 0.5) * 16, z = (j + 0.5) * G + (far(i, j, 32) - 0.5) * 13, p = [(i + 0.5) * G, (j + 0.5) * G], c = Math.floor(p[0] / RW), r = Math.floor(p[1] / RD), S = specials(c, r), land = landAt(x, z), home = blockLand(c, r), kind = 'hunt', no = -1;
    if ((i % 5 + 5) % 5 === 2 && (j % 5 + 5) % 5 === 2) kind = 'camp';
    else if (land === home && S.lair[0] === i && S.lair[1] === j) kind = 'lair';
    else { S.marks.forEach(function (m, n) { if (land === home && m[0] === i && m[1] === j) { kind = 'mark'; no = n; } }); if (kind === 'hunt' && far(i, j, 33) > 0.90) kind = 'find'; }
    var wa = water(x, z), L = LAND[home], q = clamp(1 - Math.hypot((i - S.lair[0]) / 23, (j - S.lair[1]) / 17) / 1.12, 0, 1), out = c < 0 || r < 0 || c >= COLS || r >= ROWS;
    var lv = out ? 398 + Math.hypot(Math.max(0, -p[0], p[0] - W), Math.max(0, -p[1], p[1] - D)) / G * 1.6 : L.lv[0] + (L.lv[1] - L.lv[0]) * Math.pow(q, 1.15);
    if (land !== home && !out) lv = Math.max(lv, 0) * 0.5 + 0.5 * (LAND[land].lv[0] + LAND[land].lv[1]) / 2;
    if (home === 0 && !out) lv = Math.min(lv, 1 + Math.hypot(i - 7, j - 22) * 2.2);      // 始まりの野営地のまわりは、必ず弱い敵だけ
    s = { i: i, j: j, id: key, x: x, z: z, kind: kind, no: no, land: land, out: out, block: c + ',' + r, lv: Math.max(1, Math.round(lv + (kind === 'lair' ? 2 : 0))), y: wa > -2 ? 0 : level(x, z, wa) * STEP, rx: kind === 'lair' ? 11 : 9, rz: kind === 'lair' ? 5.6 : 4.8 };
    kept.set(key, s); return s;
  }
  function nameOf(s) { var L = LAND[s.land]; return s.kind === 'mark' ? L.marks[s.no] : s.kind === 'lair' ? L.lair : s.kind === 'camp' ? L.camp : L.name; }

  /* ===== 道 =====
     (i,j) から、東（e=0）か南（e=1）の隣の広場への道。ゆるく曲がる。main は、はばの広い道 */
  function link(i, j, e) {
    var key = 'l' + i + ',' + j + ',' + e, l = kept.get(key); if (l) return l;
    var a = site(i, j), b = e ? site(i, j + 1) : site(i + 1, j), dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz), o = (far(i, j, 41 + e) - 0.5) * 15, mx = (a.x + b.x) / 2 - dz / L * o, mz = (a.z + b.z) / 2 + dx / L * o, pts = [], n = 10;
    for (var k = 0; k <= n; k++) { var t = k / n, u = 1 - t; pts.push([u * u * a.x + 2 * u * t * mx + t * t * b.x, u * u * a.z + 2 * u * t * mz + t * t * b.z, a.y + (b.y - a.y) * smooth((t - 0.26) / 0.48)]); }
    l = { a: a, b: b, e: e, main: far(i, j, 43 + e) < 0.5, pts: pts }; l.w = l.main ? 1.5 : 0.95;
    l.box = [Math.min(a.x, b.x, mx), Math.max(a.x, b.x, mx), Math.min(a.z, b.z, mz), Math.max(a.z, b.z, mz)]; kept.set(key, l); return l;
  }
  /* 四角い範囲の近くにある、広場と道を集める */
  function gather(x0, z0, x1, z1) {
    var i0 = Math.floor(x0 / G) - 1, i1 = Math.floor(x1 / G) + 1, j0 = Math.floor(z0 / G) - 1, j1 = Math.floor(z1 / G) + 1, S = [], L = [], i, j;
    for (j = j0; j <= j1; j++) for (i = i0; i <= i1; i++) { var s = site(i, j); if (s.x > x0 - 14 && s.x < x1 + 14 && s.z > z0 - 12 && s.z < z1 + 12) S.push(s); for (var e = 0; e < 2; e++) { var l = link(i, j, e); if (l.box[1] > x0 - 9 && l.box[0] < x1 + 9 && l.box[3] > z0 - 9 && l.box[2] < z1 + 9) L.push(l); } }
    return { sites: S, links: L };
  }
  /* 一番近い道までの長さ。[道の縁までの長さ（中が負）, 道の高さ, 道の真ん中の z, main] */
  function road(near, x, z, out) {
    var best = 1e9, y = 0, cz = 0, main = false; for (var k = 0; k < near.links.length; k++) {
      var l = near.links[k], b = l.box; if (x < b[0] - 9 || x > b[1] + 9 || z < b[2] - 9 || z > b[3] + 9) continue;
      for (var n = 1; n < l.pts.length; n++) { var p = l.pts[n - 1], q = l.pts[n], dx = q[0] - p[0], dz = q[1] - p[1], t = clamp(((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz), 0, 1), X = x - p[0] - dx * t, Z = z - p[1] - dz * t, d = Math.sqrt(X * X + Z * Z) - l.w; if (d < best) { best = d; y = p[2] + (q[2] - p[2]) * t; cz = z - Z; main = l.main; } }
    }
    out[0] = best; out[1] = y; out[2] = cz; out[3] = main; return out;
  }
  /* 広場の中か。1 より小さければ中。out[0] 縁までの割合, out[1] 高さ, out[2] 広場 */
  function plaza(near, x, z, out) { var best = 99, s = null; for (var k = 0; k < near.sites.length; k++) { var q = near.sites[k], a = (x - q.x) / q.rx, b = (z - q.z) / q.rz, e = Math.sqrt(a * a + b * b); if (e < best) { best = e; s = q; } } out[0] = best; out[1] = s ? s.y : 0; out[2] = s; return out; }

  /* ===== 遠くへの道順 ===== 広場から広場へ。東西南北の隣へ1つずつ進む。近い所は、敵の強さ limit を超える広場をよける */
  function trip(from, to, limit) {
    var open = [[from.i, from.j]], came = {}, cost = {}, key = from.id, goal = to.id, count = 0, best = key, near = 1e9; cost[key] = 0; came[key] = null;
    var heap = [[0, from.i, from.j]];
    while (heap.length && count++ < 5000) {
      var m = 0; for (var q = 1; q < heap.length; q++) if (heap[q][0] < heap[m][0]) m = q; var c = heap[m]; heap[m] = heap[heap.length - 1]; heap.pop(); var k = c[1] + ',' + c[2]; if (came[k + '!']) continue; came[k + '!'] = 1; var g = Math.abs(c[1] - to.i) + Math.abs(c[2] - to.j); if (g < near) { near = g; best = k; } if (k === goal) break;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var i = c[1] + d[0], j = c[2] + d[1], n = i + ',' + j; if (came[n + '!']) return; var s = site(i, j), v = cost[k] + 1 + (limit && s.lv > limit && n !== goal ? Math.min(6, (s.lv - limit) * 0.25) : 0) + (s.kind === 'lair' && n !== goal ? 5 : 0); if (cost[n] === undefined || v < cost[n]) { cost[n] = v; came[n] = k; heap.push([v + Math.abs(i - to.i) + Math.abs(j - to.j), i, j]); } });
    }
    var list = [], k2 = best; while (k2) { var a = k2.split(','); list.push(site(+a[0], +a[1])); k2 = came[k2]; } return list.reverse();
  }
  /* 隣どうしの広場をつなぐ道の点。a から b の向き */
  function path(a, b) { var l = b.i > a.i ? link(a.i, a.j, 0) : b.i < a.i ? link(b.i, b.j, 0) : b.j > a.j ? link(a.i, a.j, 1) : link(b.i, b.j, 1), p = l.pts.map(function (q) { return [q[0], q[1]]; }); return l.a === a || l.a.id === a.id ? p : p.reverse(); }
  function nearest(x, z) { var i = Math.floor(x / G), j = Math.floor(z / G), best = null, d = 1e9; for (var b = -1; b < 2; b++) for (var a = -1; a < 2; a++) { var s = site(i + a, j + b), q = Math.hypot(s.x - x, s.z - z); if (q < d) { d = q; best = s; } } return best; }
  function campNear(x, z) { var i = Math.round((x / G - 2.5) / 5) * 5 + 2, j = Math.round((z / G - 2.5) / 5) * 5 + 2; return site(i, j); }
  var start = site(7, 22);

  return { C: C, G: G, CELL: CELL, STEP: STEP, WATER: WATER, W: W, D: D, RW: RW, RD: RD, COLS: COLS, ROWS: ROWS, GRID: GRID, LAND: LAND, start: start, landAt: landAt, mixAt: mixAt, blockLand: blockLand, specials: specials, water: water, level: level, site: site, nameOf: nameOf, link: link, gather: gather, road: road, plaza: plaza, trip: trip, path: path, nearest: nearest, campNear: campNear };
})();
