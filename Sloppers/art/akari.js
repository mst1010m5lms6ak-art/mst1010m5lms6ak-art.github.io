/* 敵「灯り盗み」。町の灯りを抱えて逃げる妖精。右下向きの斜め。
   大きな丸は頭ひとつ。横へ長い耳と、後ろへ折れたつぼみの帽子で影絵を作る。あごと腹は抱えた灯りで下から照らす。 */
(function (G) {
  'use strict';
  const SL = G.SL, S = Math.sin, C = Math.cos, PI = Math.PI, K = SL.key('aka'), OX = 62, OY = 91;
  const NEAR = {
    0: ['KKK........', 'dcKKKKK....', 'KyyyKKKKK..', 'WyyKKKyyyKK', 'WyyKKKyyyyK', 'KyyKKKyyyK.', '.KKyyyyKK..', '...KKKK....'],
    1: ['...........', 'KKK........', 'ddcKKKK....', 'edddccKKKK.', 'KKdddddccKK', '.KKKKKKKKK.', '...cccc....', '...........']
  };
  const FAR = {
    0: ['.....KK', '..KKKcd', 'KKKKyyK', 'KyKKKyW', 'KyKKKyK', '.KyyyK.', '..KKK..'],
    1: ['.......', '.....KK', '.KKKKcd', 'KKcdddK', 'KcddKK.', '.KKK...', '.......']
  };
  NEAR[2] = NEAR[0].map(r => r.replace(/y/g, 'W')); FAR[2] = FAR[0].map(r => r.replace(/y/g, 'W'));
  const RF = ['akRefl', -0.3, 3], Z = { 奥の耳: 5, 奥の足: 10, 奥の腕: 15, 体: 20, 手前の足: 30, 灯り: 50, 手前の腕: 60, 帽子: 70, 頭: 80, 手前の耳: 90, 目: 95 };
  function draw(f, p) {
    p = Object.assign({}, base, p); f.grain = 1; f.soft = 1; f.push().move(OX + p.x, OY + p.jy); const y = p.y, part = SL.stack(f, Z), sw = S(p.lag);
    const foot = (q, far) => { for (const [a, b, r] of [[-5, 0, 2], [0, 1.2, 2.2], [5, 0.4, 2]]) f.tube([[q[0], q[1] - 4, 2.6], [q[0] + a, q[1] + b - 1.4, r]], { mat: far ? 'akBack' : 'akSkin', sep: 1.4, bias: -0.3, max: 6 }); };
    part('奥の足', () => { f.tube([[8, -12 + y, 3], [p.ff[0] + 1, p.ff[1] - 5, 2.6]], { mat: 'akBack', sep: 9 }); foot(p.ff, 1); });
    /* 葉を重ねた服。すそはとがった葉先 */
    part('体', () => { f.shape([[-9, -27 + y], [7, -28 + y], [14, -19 + y], [17, -7 + y, 'c'], [11, -10 + y], [8, -3 + y, 'c'], [2, -8 + y], [-5, -2 + y, 'c'], [-9, -8 + y], [-17, -4 + y, 'c'], [-14, -16 + y]], { mat: 'akLeaf', form: 'sphere', sep: 9, bias: -0.2, max: 6, tex: SL.tx.fold(8, 3, 1) }); });
    part('手前の足', () => { f.tube([[-6, -10 + y, 3.2], [p.nf[0], p.nf[1] - 5, 2.8]], { mat: 'akSkin', sep: 9, bias: -0.3, max: 6 }); foot(p.nf, 0); });
    /* 灯り。真鍮の枠に入った火。腕の中で少し揺れる */
    const lx = p.lx, ly = p.ly + y;
    const hand = (x, yy, far, d) => { for (const [a, b] of d) f.tube([[x, yy, 2.4], [x + a, yy + b, 1.5]], { mat: far ? 'akBack' : 'akSkin', sep: 1.4, bias: 0, max: 6 }); };
    part('奥の腕', () => f.tube([[10, -24 + y, 3], [16, -18 + y, 2.6], [lx + 6, ly, 2.4]], { mat: 'akBack', sep: 9 }));
    part('灯り', () => { f.push().move(lx, ly).turn(p.la + sw * 0.04);
      f.line([[-4, -9], [-3, -14], [3, -14], [4, -9]], { mat: 'akBrass', lvl: 5, w: 1.4 }); f.shape([[-3, -12], [3, -12], [9, -7], [-9, -7]], { mat: 'akBrass', form: 'cylx', sep: 9, bias: 0 });
      f.shape([[-7, -7], [7, -7], [8, 6], [-8, 6]], { mat: 'akLamp', lvl: 3, sep: 9 }); f.ell(0, 1, 5, 5.4, { mat: 'akLamp', lvl: 5, sep: 0 }); f.ell(0, 2, 2.6, 3.6, { mat: 'akLamp', lvl: 6, sep: 0 });
      for (const a of [-3.4, 3.4]) f.line([[a, -7], [a * 1.12, 6]], { mat: 'akBrass', lvl: 2 }); f.shape([[-9, 5], [9, 5], [10, 9], [-10, 9]], { mat: 'akBrass', form: 'cylx', sep: 9, bias: 0 }); f.pop(); });
    part('手前の腕', () => { const h = [lx - 7 + p.gx, ly + 2 + p.gy]; f.tube([[-10, -24 + y, 3.4], [(h[0] - 10) / 2 - 5, (h[1] - 24 + y) / 2 + 2, 3], [h[0], h[1], 2.6]], { mat: 'akSkin', sep: 9, bias: -0.2, max: 6, refl: RF }); hand(h[0], h[1], 0, [[5, -2.4], [5.6, 0.4], [4.6, 3]]); });
    /* 頭 */
    f.push().move(3 + p.hx, -39 + y + p.hy).turn(p.tilt); const o = p.open;
    const ear = (q, far, m) => { f.shape(q, { mat: far ? 'akBack' : 'akSkin', form: 'sphere', sep: 9, bias: far ? 0 : -0.1, max: 6.2 }); f.shape(m, { mat: 'akMeat', lvl: far ? 2 : 3, on: far ? 'akBack' : 'akSkin', sep: 0 }); };
    part('奥の耳', () => ear([[12, -10], [20, -17 - p.ear], [38, -20 - p.ear * 2, 'c'], [31, -9 - p.ear], [18, 1]], 1, [[18, -8], [24, -14 - p.ear], [32, -16 - p.ear * 2], [26, -8 - p.ear]]));
    part('帽子', () => { f.tube([[1, -9, 17], [-5, -20, 11], [-14, -27, 6.4], [-24, -26 + sw, 3], [-29, -21 + sw * 2, 0.8]], { mat: 'akLeaf', sep: 9, bias: 0, max: 6.2, tex: (X, Y, u, v) => { const q = S(v * 7 + u * 2); return q > 0.5 ? 0.9 : q < -0.55 ? -1.3 : 0; } }); });
    part('頭', () => { f.shape([[-19, -1], [-17, -11], [-7, -16], [8, -16.6], [19, -11], [22, -2], [19, 8], [10, 15], [0, 15], [-11, 11]], { mat: 'akSkin', form: 'sphere', sep: 9, cast: 3, castA: 1.4, bias: -0.35, max: 6.2, refl: RF });
      /* 帽子のふち。葉先が額へかかる */
      f.shape([[-20, -8], [-13, -18], [4, -21], [18, -16], [23, -7, 'c'], [16, -8], [12, -2, 'c'], [6, -9], [0, -4, 'c'], [-6, -10], [-13, -3, 'c'], [-15, -9]], { mat: 'akLeaf', form: 'round', r: 6, sep: 9, cast: 3, castA: 1.4, bias: 0.1, max: 6 });
      /* 口。灯りで照らされる歯 */
      const m = 7 + o * 0.6, d = 3.6 + o * 5; f.shape([[-9, m - 2, 'c'], [0, m + 1], [9, m + 0.6], [18, m - 4, 'c'], [15, m + d - 3], [7, m + d], [-2, m + d - 1]], { mat: 'akMeat', lvl: 1, sep: 9 });
      for (const [a, b] of [[-5, -0.6], [-1, 0.8], [3, 1], [7, 0.8], [11, -0.4], [15, -2.4]]) f.shape([[a - 1.6, m + b - 0.6], [a, m + b + 3], [a + 1.6, m + b - 0.6]], { raw: 1, mat: 'akSkin', lvl: 7, sep: 0 });
      f.tube([[9, 0, 2.4], [14, 3, 3]], { mat: 'akSkin', sep: 1.4, bias: 0.3, max: 6.4 }); });
    part('目', () => { f.stamp(NEAR[p.eye], -7, -4, K); f.stamp(FAR[p.eye], 13, -5, K); });
    part('手前の耳', () => ear([[-14, 4], [-20, -6], [-34, -13 - p.ear, 'c'], [-45, -9 - p.ear * 2, 'c'], [-33, 2 - p.ear], [-20, 8]], 0, [[-18, 2], [-24, -4], [-38, -8 - p.ear * 1.6], [-28, 1 - p.ear]]));
    f.pop(); part.go(); f.pop();
  }
  const base = { x: 0, jy: 0, y: 0, hx: 0, hy: 0, tilt: 0, open: 0, ear: 0, eye: 0, lag: 0, lx: 9, ly: -13, la: 0, gx: 0, gy: 0, nf: [-7, 0], ff: [11, -2] }, ST = ['eye'], idle = [];
  for (let j = 0; j < 21; j++) { const i = Math.floor(j / 1.5), t = j / 21 * PI * 2; idle.push({ d: 63, p: { y: S(t) > 0.1 ? 0 : 1, hy: S(t - 0.8) > 0 ? 0 : 1, ear: S(t - 1.4) * 1.6, tilt: S(t - 0.6) * 0.03, lag: t, eye: i === 9 ? 1 : 0 } }); }
  const home = l => Object.assign({}, base, { lag: l });
  /* 攻撃: 灯りを背中まで引いて縮み、跳びながら横なぎに振り抜く。灯りの重みで体が半歩流れ、灯りは振り子のように揺れ戻る */
  const attack = SL.keys(base, [
    { t: 0 }, { t: 120, e: 'o', p: { y: -1, lx: 13, la: -0.2, ear: 2 } }, { t: 300, e: 'o', p: { x: -5, y: 5, hx: -2, tilt: -0.1, lx: -14, ly: -12, la: 0.6, ear: -3, open: 0.2, lag: 1 } }, { t: 460, e: 'io', p: { x: -9, y: 6, lx: -18, ly: -13, la: 0.95, ear: -4, tilt: -0.13, lag: 1.6 } },
    { t: 500, e: 'l', p: { x: -3, jy: -6, y: 0, lx: -10, la: 0.7, hx: 1, tilt: 0, nf: [-9, 4], ff: [9, 3], open: 0.6 } }, { t: 566, e: 'l', p: { x: 9, jy: -13, hx: 3, tilt: 0.12, lx: 12, ly: -9, la: -0.1, open: 1, ear: 6, nf: [-12, 1], ff: [8, 0] } }, { t: 599, e: 'l', p: { x: 15, jy: -8, lx: 23, ly: -12, la: -0.75, ear: 7 } }, { t: 632, e: 'l', p: { x: 20, jy: -1, lx: 27, ly: -14, la: -1.15, tilt: 0.16, lag: 3 } },
    { t: 680, e: 'l', p: { x: 23, jy: 0, y: 5, lx: 26, ly: -15, la: -1.25, open: 0.6, nf: [-10, 0], ff: [13, -2] } }, { t: 800, e: 'o', p: { x: 24, y: 3, lx: 24, ly: -11, la: -0.5, ear: -2 } }, { t: 900, e: 'io', p: { lx: 15, ly: -11, la: 0.35, hx: 1, y: 1, tilt: 0.04, open: 0, lag: 4 } },
    { t: 1040, e: 'o', p: { x: 11, jy: -7, lx: 10, ly: -12, la: -0.15, y: 0, ear: 3 } }, { t: 1130, e: 'i', p: { x: 4, jy: 0, y: 3, la: 0.15, ear: -2 } }, { t: 1270, e: 'o', p: home(6.28) }
  ], 30, ST);
  const hurt = SL.keys(base, [
    { t: 0, p: { eye: 2 } }, { t: 66, e: 'o', p: { x: -8, hx: -4, hy: 1, tilt: -0.2, open: 1, ear: -5, la: 0.5, nf: [-5, -4] } }, { t: 180, e: 'o', p: { x: -13, tilt: -0.12, la: -0.3, nf: [-7, 0] } }, { t: 320, e: 'io', p: { x: -12, y: 5, hx: 0, hy: 0, tilt: 0.08, open: 0.1, ear: 3, la: 0.2, eye: 1 } },
    { t: 460, e: 'io', p: { x: -6, y: 0, tilt: -0.03, ear: -1.5, la: -0.1, eye: 0 } }, { t: 600, e: 'io', p: home(3) }
  ], 30, ST);
  SL.chars = SL.chars || {}; SL.chars.akari = { w: 137, h: 102, ox: OX, oy: OY, draw, base, anims: { idle, attack, hurt } };
})(typeof window !== 'undefined' ? window : globalThis);
