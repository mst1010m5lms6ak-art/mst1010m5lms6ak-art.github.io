/* ボス「止まらずのガンテツ」。歩き出した工場。煉瓦の胴、二本の煙突、鎚の腕と鋏の腕。正面を右下へ向ける。
   大きな平たい面は 正面・側面・屋根 の三つに明るさを分け、煉瓦・鋲・配管・錆で面を割る。火だけが光る。
   重なりは 奥の脚 → 奥の腕 → 煙突 → 側面 → 屋根 → 正面 → 炉の口 → 目 → 手前の脚 → 歯車の肩 → 手前の腕。 */
(function (G) {
  'use strict';
  /* 全体の縮尺。点の数をタコ（約7700点）にそろえる。頭は体より大きめの縮尺で描く */
  const ZM = 0.68;
  const SL = G.SL, S = Math.sin, C = Math.cos, PI = Math.PI, K = SL.key('gan'), T = SL.tx, mix = (a, b, t) => a + (b - a) * t;
  const Z = { 奥の脚: 10, 奥の腕: 20, 煙突: 30, 側面: 40, 屋根: 50, 正面: 60, 目: 70, 炉の口: 80, 手前の脚: 90, 肩: 100, 手前の腕: 110 };
  const EYE = {
    0: ['nnnnnnnnnnnn', 'mKKKKKKKKKKm', 'mKrpywwyprKm', 'mKrpwWWwprKm', 'mmKrppppprKm', '.mmmmmmmmmm.'],
    1: ['nnnnnnnnnnnn', 'mooooooooonm', 'mnnnnnnnnnnm', 'mKKKKKKKKKKm', 'mmKrrrrrrKmm', '.mmmmmmmmmm.'],
    2: ['nnnnnnnnnnnn', 'mKKKKWKKKKKm', 'mKwWWKWWWwKm', 'mKwWKWWKWwKm', 'mmKwWWWWwKmm', '.mmmmmmmmmm.']
  };
  /* 煉瓦。段ごとにずらし、欠けと煤を散らす。k は面の傾き */
  const brick = (k, w) => (X, Y) => { const t = Y - X * k + 300, r = Math.floor(t / 6.4), x = X + 300 + (r & 1) * w / 2, c = Math.floor(x / w), fx = x - c * w, fy = t - r * 6.4, h = T.hash(r, c); return fy < 1.5 || fx < 1.5 ? -1.9 : (fy < 3 ? 0.9 : fy > 5.2 ? -0.7 : 0) + (h > 0.78 ? 0.9 : h < 0.24 ? -1 : 0); };
  function draw(f, p) {
    p = Object.assign({}, base, p); f.grain = 0.9; f.soft = 1; f.push().move(OX + p.x * ZM, OY + p.jy * ZM).size(ZM, ZM); const y = p.y, part = SL.stack(f, Z), o = p.open;
    const ir = q => Object.assign({ mat: 'gaIron', sep: 9, self: 0, bias: -0.7, max: 6.6 }, q), ru = q => Object.assign({ mat: 'gaRust', sep: 9, self: 0, bias: -0.7, max: 6.2 }, q), br = q => Object.assign({ mat: 'gaBrass', sep: 9, self: 0, bias: -0.6, max: 6.4 }, q);
    const rivet = L => { for (const [a, b] of L) { f.dot(a, b, { mat: 'gaIron', lvl: 6 }); f.dot(a + 1, b + 1, { mat: 'gaIron', lvl: 0 }); } };
    /* 歯車 */
    const gear = (x, yy, r, n, a, b, m) => { const P = []; for (let i = 0; i < n; i++) for (const [d, q] of [[-0.3, 0.8], [-0.17, 1], [0.17, 1], [0.3, 0.8]]) { const t = a + (i + d) / n * PI * 2; P.push([x + C(t) * r * q, yy + S(t) * r * q, 'c']); } f.shape(P, { raw: 1, mat: m || 'gaRust', form: 'sphere', sep: 9, cast: 3, bias: b, max: 6.4 }); f.ell(x, yy, r * 0.62, r * 0.62, ir({ sep: 1.6, bias: b - 0.2 })); for (let i = 0; i < 5; i++) { const t = a + i / 5 * PI * 2; f.ell(x + C(t) * r * 0.4, yy + S(t) * r * 0.4, r * 0.12, r * 0.12, { mat: 'gaDark', lvl: 0, sep: 0 }); } f.ell(x, yy, r * 0.22, r * 0.22, br({ bias: b + 0.4 })); };
    /* 脚。油圧の筒と、三つ爪の足 */
    const leg = (a, q, far) => { const b = far ? -1.6 : -0.6; f.tube([[a[0], a[1] + y, 9], [mix(a[0], q[0], 0.45), mix(a[1] + y, q[1], 0.45), 8.4]], ir({ bias: b })); f.tube([[mix(a[0], q[0], 0.4), mix(a[1] + y, q[1], 0.4), 5.4], [q[0], q[1] - 7, 5]], br({ bias: b - 0.2, tex: (X, Y) => (Math.floor(Y + 200) % 4 === 0 ? -1.8 : 0) })); for (const [d, e] of [[-12, 0], [13, 0], [2, 4]]) f.tube([[q[0] + d * 0.2, q[1] - 7, 6], [q[0] + d * 0.8, q[1] - 4 + e * 0.6, 5], [q[0] + d * 1.3, q[1] + 1 + e, 1]], ir({ bias: b })); f.tube([[q[0] - 7, q[1] - 11, 3], [q[0] + 7, q[1] - 11, 3]], ru({ bias: b })); };
    part('奥の脚', () => { leg([36, -30], p.ff, 1); leg([-8, -26], p.mf, 1); });
    /* 腕の先。大きな鍛冶の鎚は奥の腕、三本の鋏は手前の腕。鎚を奥に付けるのは、振り下ろしても顔を隠さないため */
    const hammer = (h, b) => { f.push().move(h[0], h[1]).turn(p.ha); f.shape([[-17, 2, 'c'], [-13, -5, 'c'], [13, -5, 'c'], [17, 2, 'c'], [17, 22, 'c'], [13, 26, 'c'], [-13, 26, 'c'], [-17, 22, 'c']], ir({ form: 'cylx', cast: 4, bias: b, tex: (X, Y) => (T.hash(Math.floor(X / 3), Math.floor(Y / 3)) > 0.85 ? -1.4 : 0) })); for (const q of [3, 19]) f.tube([[-17, q, 2], [0, q + 1.6, 2.4], [17, q, 2]], br({ bias: b })); f.shape([[-14, 25, 'c'], [14, 25, 'c'], [11, 31, 'c'], [-11, 31, 'c']], ir({ form: 'cylx', bias: b - 0.7 })); for (const a of [-11, -4, 4, 11]) { f.dot(a, 11, { mat: 'gaIron', lvl: 6 }); f.dot(a + 1, 12, { mat: 'gaIron', lvl: 0 }); } f.pop(); };
    const claw = (h, e, b) => { const a = Math.atan2(h[1] - e[1], h[0] - e[0]); for (const [d, l] of [[-1, 24], [0.05, 26], [0.95, 23]]) f.tube([[h[0], h[1], 5.4], [h[0] + C(a + d) * 13, h[1] + S(a + d) * 13, 5], [h[0] + C(a + d * 0.5) * l, h[1] + S(a + d * 0.5) * l, 0.6]], ir({ bias: b, tex: (X, Y, u, v) => (Math.abs(v + 0.2) < 0.14 ? 1.3 : 0) })); f.ell(h[0], h[1], 6.6, 6.6, br({ bias: b })); f.ell(h[0], h[1], 2.6, 2.6, { mat: 'gaDark', lvl: 1, sep: 0 }); };
    part('奥の腕', () => { const h = [p.fh[0], p.fh[1] + y], e = [p.fe[0], p.fe[1] + y]; f.tube([[42, -82 + y, 8], [e[0], e[1], 7]], ir({ bias: -1.3, tex: (X, Y, u) => ((u * 6) % 1 < 0.3 ? -1.6 : 0.3) })); f.tube([[e[0], e[1], 6.6], [h[0], h[1], 7.4]], ru({ bias: -0.9 })); f.ell(e[0], e[1], 7, 7, br({ bias: -0.8 })); f.ell(e[0], e[1], 2.8, 2.8, { mat: 'gaDark', lvl: 1, sep: 0 }); hammer(h, -0.8); });
    f.push().move(0, y).turn(p.tilt, 0, -20);
    /* 煙突。上へ広がる口、鉄の輪、煉瓦 */
    part('煙突', () => { for (const [x, t, r, b] of [[24, -124, 9, -1.5], [-10, -136, 11, -0.7]]) { f.tube([[x, -92, r + 1.6], [x - 1, (t - 92) / 2, r], [x - 2, t + 9, r * 0.92]], ru({ bias: b, tex: (X, Y, u, v) => { const q = Y + 300, j = Math.floor(q / 6.4), c = v * 2 + (j & 1) * 0.5 + 9; return q - j * 6.4 < 1.6 || c - Math.floor(c) < 0.16 ? -1.7 : T.hash(j, Math.floor(c)) > 0.7 ? 1 : 0; } })); for (const q of [0.3, 0.68]) f.tube([[x - r - 1, mix(-92, t, q), 1.8], [x - 1, mix(-92, t, q) + 2, 2.2], [x + r - 1, mix(-92, t, q), 1.8]], ir({ bias: b + 0.1 })); f.shape([[x - 2 - r, t + 7], [x - 5 - r, t - 2], [x + 1 + r, t - 2], [x - 2 + r, t + 7]], ir({ form: 'cylx', bias: b })); f.ell(x - 2, t - 2.6, r + 3, 3.4, ir({ bias: b + 0.6 })); f.ell(x - 2, t - 2.6, r, 2.2, { mat: 'gaDark', lvl: 0, sep: 0 }); f.ell(x - 1, t - 1.8, r * 0.6, 1.2, { mat: 'gaFire', lvl: 2, sep: 0 }); } });
    /* 側面。暗い煉瓦と、外へ這う配管 */
    part('側面', () => { f.shape([[-52, -82, 'c'], [-20, -94, 'c'], [-20, -18, 'c'], [-46, -26, 'c'], [-54, -44, 'c']], ru({ form: 'flat', lvl: 2.6, tex: brick(-0.3, 13), grain: 1 })); f.tube([[-46, -74, 3.4], [-48, -54, 3.4], [-36, -48, 3.4], [-36, -28, 3.4]], br({ bias: -0.4, tex: (X, Y, u) => ((u * 7) % 1 < 0.2 ? -1.5 : 0) })); f.tube([[-40, -80, 2.4], [-30, -62, 2.4], [-28, -30, 2.4]], ir({ bias: -0.4 })); for (const [a, b] of [[-48, -54], [-36, -48]]) f.ell(a, b, 4.4, 4.4, br({ bias: -0.3 })); });
    /* 屋根。鋸の歯のように並ぶ三枚 */
    part('屋根', () => { for (const [x, b] of [[30, -1.6], [4, -1], [-24, -0.4]]) { f.shape([[x - 28, -80, 'c'], [x - 20, -106, 'c'], [x + 12, -88, 'c'], [x + 22, -74, 'c'], [x - 4, -72, 'c']], ir({ form: 'flat', lvl: 4 + b, tex: (X, Y) => { const q = (X * 0.9 + Y * 0.4 + 300) % 8; return q < 1.8 ? -1.6 : q < 3.6 ? 1 : 0; } })); f.shape([[x - 20, -106, 'c'], [x - 16, -107, 'c'], [x + 24, -76, 'c'], [x + 22, -72, 'c']], br({ form: 'flat', lvl: 4 + b * 0.8 })); } });
    /* 正面。鉄枠で締めた煉瓦 */
    part('正面', () => { f.shape([[-26, -84, 'c'], [48, -76, 'c'], [52, -32, 'c'], [42, -14, 'c'], [-18, -14, 'c'], [-28, -34, 'c']], ru({ form: 'sphere', bias: -0.1, min: 1.4, max: 5.8, grain: 0.3, tex: brick(0.1, 14) }));
      for (const P of [[[-26, -82], [12, -79], [48, -74]], [[-28, -34], [-18, -15], [12, -13], [42, -15], [52, -32]]]) f.tube(P.map(q => [q[0], q[1], 4]), ir({ bias: -0.4, tex: (X, Y, u, v) => (v < -0.4 ? 0.8 : 0) })); f.tube([[-26, -82, 4], [-28, -34, 4]], ir({ bias: -0.1 })); f.tube([[48, -74, 3.4], [52, -32, 3.4]], ir({ bias: -1.5 }));
      rivet([[-20, -82], [-8, -81], [4, -80], [16, -79], [28, -77], [40, -76], [-27, -72], [-27, -60], [-28, -48], [-22, -25], [0, -14], [14, -14], [30, -15]]);
      /* 圧力計と、錆の垂れ */
      f.ell(-15, -46, 7, 7, br({ bias: -0.2 })); f.ell(-15, -46, 5, 5, { mat: 'gaGlass', lvl: 5, sep: 0 }); f.line([[-15, -46], [-15 + C(p.dial) * 4, -46 + S(p.dial) * 4]], { mat: 'gaFire', lvl: 2 }); for (const [a, b] of [[-19, -46], [-15, -50], [-11, -46]]) f.dot(a, b, { mat: 'gaDark', lvl: 0 });
      for (const [a, b, l] of [[-6, -76, 10], [34, -73, 13], [44, -70, 9]]) f.shape([[a - 1.6, b], [a + 1.8, b], [a + 0.8, b + l * 0.6], [a, b + l]], { mat: 'gaDark', on: 'gaRust', lvl: 2, sep: 0 }); });
    /* 目。ひさしの下でつながる二つの灯 */
    part('目', () => { f.stamp(EYE[p.eye], -9, -69, K, { rim: 1 }); f.stamp(EYE[p.eye].map(r => r.slice(0, 10)), 23, -66, K, { rim: 1 }); f.shape([[-14, -71], [4, -73], [14, -63, 'c'], [2, -67]], ir({ form: 'round', r: 4, sep: 9, cast: 2, bias: -0.1 })); f.shape([[38, -68], [22, -71], [15, -63, 'c'], [24, -65]], ir({ form: 'round', r: 4, sep: 9, cast: 2, bias: -1 })); });
    /* 炉の口。鉄の歯が上下から噛む */
    part('炉の口', () => { const h = 11 + o * 6, Q = (k, g) => [[-7 + k, -38 - g + k, 'c'], [16, -42 - g + k], [38 - k, -37 - g + k, 'c'], [41 - k, -34 + g * 0.2], [35 - k, -34 + h - k + g, 'c'], [15, -32 + h - k + g], [-4 + k, -34 + h - k + g, 'c'], [-9 + k, -36 + g * 0.2]]; f.shape(Q(0, 3), ir({ form: 'round', r: 4, cast: 4, castA: 1.8, bias: -0.3 })); f.shape(Q(4, 3), { mat: 'gaDark', lvl: 0, sep: 0 });
      const y1 = -34 + h - 1.4, z = 1 + S(p.lag * 4) * 0.14 + o * 0.5, fl = (x, w, t, l) => f.shape([[x - w, y1], [x - w * 0.8, y1 - t * 0.45], [x + S(p.lag * 3 + x) * 2, y1 - t, 'c'], [x + w * 0.8, y1 - t * 0.4], [x + w, y1]], { mat: 'gaFire', on: ['gaDark', 'gaFire'], lvl: l, sep: 0 }); for (const [x, w, t, l] of [[2, 7, 10, 2], [27, 7, 10, 2], [15, 9, 13, 3], [5, 4.4, 6, 4], [24, 4.4, 6.4, 4], [15, 5.4, 8, 5], [15, 2.6, 4, 6]]) fl(x, w, t * z, l);
      for (let i = 0; i < 6; i++) { const x = -1.4 + i * 6.6; f.shape([[x - 2.8, -39.4 - (i % 5 ? 1.4 : 0)], [x + 2.8, -39.4 - (i % 5 ? 1.4 : 0)], [x + 0.6, -31.6], [x - 0.6, -31.6]], { raw: 1, mat: 'gaIron', on: ['gaDark', 'gaFire'], lvl: 5, sep: 9 }); if (i < 5) f.shape([[x + 0.8, y1 + 0.6], [x + 5.8, y1 + 0.6], [x + 3.7, y1 - 6.4], [x + 2.9, y1 - 6.4]], { raw: 1, mat: 'gaIron', on: ['gaDark', 'gaFire'], lvl: 4, sep: 9 }); } });
    f.pop();
    part('手前の脚', () => leg([-34, -26], p.nf, 0));
    part('肩', () => { gear(-46, -80 + y, 19, 12, p.spin, -0.5); gear(-60, -58 + y, 10, 8, -p.spin * 1.6, -0.6, 'gaBrass'); });
    /* 手前の腕。蛇腹の管の先に鋏 */
    part('手前の腕', () => { const h = [p.nh[0], p.nh[1] + y], e = [p.ne[0], p.ne[1] + y]; f.tube([[-46, -80 + y, 7], [e[0], e[1], 7]], ir({ tex: (X, Y, u) => ((u * 7) % 1 < 0.32 ? -1.8 : 0.4) })); f.tube([[e[0], e[1], 7], [h[0], h[1], 7]], ru({ bias: -0.4, tex: (X, Y, u, v) => (Math.abs(v + 0.3) < 0.13 ? 1.3 : 0) })); claw(h, e, -0.4); f.ell(e[0], e[1], 7.4, 7.4, br({ bias: -0.3 })); f.ell(e[0], e[1], 3, 3, { mat: 'gaDark', lvl: 1, sep: 0 }); });
    part.go(); f.pop();
  }
  const OX = 69, OY = 117, base = { x: 0, jy: 0, y: 0, tilt: 0, open: 0.2, eye: 0, spin: 0, dial: -2.4, lag: 0, ne: [-66, -62], nh: [-64, -40], ha: -0.08, fe: [68, -78], fh: [74, -58], nf: [-36, 0], mf: [-6, -4], ff: [42, -7] }, ST = ['eye'], idle = [];
  for (let i = 0; i < 20; i++) { const t = i / 20 * PI * 2; idle.push({ d: 105, p: { y: S(t * 2) > 0 ? 0 : 1, tilt: S(t) * 0.012, open: 0.2 + Math.max(0, S(t * 2)) * 0.24, spin: i / 20 * PI / 3, dial: -2.4 + (S(t * 2) + 1) * 0.5, lag: t, nh: [-64, -40 + S(t) * 1.4], fh: [74, -58 + S(t - 0.8) * 1.6], eye: i === 9 ? 1 : 0 } }); }
  const home = l => Object.assign({}, base, { lag: l, spin: PI / 3 });
  /* 攻撃: 鎚を煙突の高さまで振り上げ、胴ごと傾けて叩きつける */
  const attack = SL.keys(base, [
    { t: 0 }, { t: 320, e: 'o', p: { x: -5, y: 3, tilt: -0.07, fe: [64, -112], fh: [62, -136], ha: -3.2, nh: [-70, -44], open: 0.6, spin: -0.8, dial: -1, lag: 1.6 } }, { t: 520, e: 'io', p: { x: -8, y: 5, tilt: -0.1, fe: [62, -114], fh: [56, -138], ha: -3.4, open: 1, spin: -1, dial: 0.2, lag: 2.6 } },
    { t: 640, e: 'i', p: { x: 12, y: 0, tilt: 0.05, fe: [74, -106], fh: [92, -116], ha: -1.9, spin: 0.4, lag: 3.2 } }, { t: 720, e: 'l', p: { x: 22, y: 8, tilt: 0.12, fe: [74, -72], fh: [88, -50], ha: -0.35, nh: [-60, -46], nf: [-30, 1], spin: 1, lag: 3.8 } },
    { t: 940, e: 'o', p: { y: 6, tilt: 0.09, open: 0.5, lag: 4.6 } }, { t: 1200, e: 'io', p: { x: 7, y: 1, tilt: 0, fe: [68, -78], fh: [76, -62], ha: -0.1, nh: [-64, -40], open: 0.2, nf: [-36, -3], dial: -2.4, lag: 5.6 } }, { t: 1420, e: 'o', p: home(6.28) }
  ], 24, ST);
  const hurt = SL.keys(base, [
    { t: 0, p: { eye: 2 } }, { t: 90, e: 'o', p: { x: -6, tilt: -0.1, open: 1, ne: [-70, -66], nh: [-72, -46], fh: [78, -66], ha: -0.5, ff: [42, -11], dial: 0.4, spin: -0.5 } }, { t: 330, e: 'o', p: { x: -7, y: 4, tilt: 0.05, open: 0.1, eye: 1, ne: [-66, -60], nh: [-62, -38], fh: [72, -54], ha: 0.05, ff: [42, -7] } }, { t: 740, e: 'io', p: Object.assign(home(3.1), { spin: 0 }) }
  ], 24, ST);
  SL.chars = SL.chars || {}; SL.chars.gantetsu = { w: 167, h: 126, ox: OX, oy: OY, z: ZM, draw, base, anims: { idle, attack, hurt } };
})(typeof window !== 'undefined' ? window : globalThis);
