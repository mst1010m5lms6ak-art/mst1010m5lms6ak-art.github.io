/* 敵「殻かぶり」。生まれた卵の殻を着たまま暴れる子どもの竜。右下向きの斜め。
   大きな丸は 頭・殻 の二つ。頭は体と同じ大きさ。割れた殻のぎざぎざと、短い翼、巻いた尾で影絵を作る。 */
(function (G) {
  'use strict';
  const SL = G.SL, S = Math.sin, C = Math.cos, PI = Math.PI, K = SL.key('kar'), OX = 61, OY = 101;
  const NEAR = {
    0: ['KKKK.......', 'dcKKKKK....', 'KyyKKKKKK..', 'WyyyKKyyyKK', 'WWyyKKyyyyK', 'KyyyKKyyyyK', '.KyyyyyyyK.', '..KKKKKKK..'],
    1: ['...........', 'KKKK.......', 'ddcKKKK....', 'edddccKKK..', 'KdddddddcKK', '.KKKKKKKKK.', '...cccc....', '...........']
  };
  const FAR = {
    0: ['....KKK', '..KKKcd', '.KKKKyK', 'KyKKyyW', 'KyKKyyW', 'KyKKyyK', '.KyyyK.', '..KKK..'],
    1: ['.......', '....KKK', '..KKKcd', '.KcdddK', 'KKdddKK', '.KKKKK.', '..ccc..', '.......']
  };
  NEAR[2] = NEAR[0].map(r => r.replace(/y/g, 'W')); FAR[2] = FAR[0].map(r => r.replace(/y/g, 'W'));
  const RF = ['crRefl', -0.4, 3], Z = { 奥の翼: 5, 尾: 10, 奥の足: 20, 首: 30, 手前の足: 40, 殻: 50, 手前の翼: 55, 奥の角: 60, 口の中: 70, 頭: 80, 手前の角: 85, 帽子の殻: 90, 目: 95 };
  const skin = o => Object.assign({ mat: 'crSkin', sep: 9, bias: -0.3, max: 6.2, refl: RF }, o);
  function draw(f, p) {
    p = Object.assign({}, base, p); f.grain = 1; f.soft = 1; f.push().move(OX + p.x, OY + p.jy); const y = p.y, part = SL.stack(f, Z), sw = S(p.lag);
    /* 短い翼。指は二本だけ。まだ飛べない大きさ */
    const wing = (s, d, far) => { const w = p.wing, e = [s[0] + d * (9 + w * 2), s[1] - 9 - w * 6], t = [s[0] + d * (23 + w * 2), s[1] - 12 - w * 11], a = [s[0] + d * (24 + w), s[1] + 1 - w * 7], b = [s[0] + d * 13, s[1] + 8 - w * 2]; f.shape([[...s, 'c'], [...e, 'c'], [...t, 'c'], [(t[0] + a[0]) / 2 - d * 4, (t[1] + a[1]) / 2], [...a, 'c'], [(a[0] + b[0]) / 2 - d * 2, (a[1] + b[1]) / 2 - 3], [...b, 'c']], { mat: 'crBelly', form: 'round', r: 8, sep: 9, bias: far ? -1.6 : -0.4, max: far ? 4 : 6 });
      f.line([e, [(e[0] + a[0]) / 2, (e[1] + a[1]) / 2 - 1], a], { mat: 'crBelly', on: 'crBelly', dv: 1.6, w: 1.4 }); f.tube([[s[0], s[1], 3], [e[0], e[1], 2.6], [t[0], t[1], 0.8]], { mat: far ? 'crBack' : 'crSkin', sep: 9, bias: 0, max: 6 }); };
    part('奥の翼', () => wing([4, -30 + y], 1, 1));
    part('尾', () => f.tube([[-10, -11 + y, 7], [-24, -8 + y * 0.5, 5.6], [-35, -9, 4.4], [-41, -17 + sw, 3.4], [-36, -25 + sw * 2, 2.6], [-29, -22 + sw * 2, 1.6], [-30, -17 + sw * 2, 0.7]], skin({ self: 9, pick: (u, v) => (v < -0.45 ? 'crBelly' : null), tex: (X, Y, u, v) => (v < -0.45 ? ((u * 13) % 1 < 0.3 ? -1.5 : 0) : (u * 7) % 1 < 0.3 && v > 0 ? -1.2 : 0) })));
    const foot = (q, far) => { const M = far ? 'crBack' : 'crSkin'; for (const [a, b] of [[-5, 0], [1, 1.4], [7, 0.2]]) { f.tube([[q[0], q[1] - 5, 4], [q[0] + a, q[1] + b - 2, 2.6]], { mat: M, sep: 1.4, bias: -0.2, max: 6 }); f.dot(q[0] + a, q[1] + b, { mat: 'crShell', lvl: far ? 4 : 6 }); } };
    part('奥の足', () => { f.tube([[8, -12 + y, 5], [p.ff[0], p.ff[1] - 5, 4]], { mat: 'crBack', sep: 9 }); foot(p.ff, 1); });
    part('手前の足', () => { f.tube([[-8, -12 + y, 5.4], [p.nf[0], p.nf[1] - 5, 4.4]], skin()); foot(p.nf, 0); });
    const hx = 9 + p.hx, hy = -45 + y + p.hy;
    part('首', () => f.shape([[-15, -14 + y], [-14, -30 + y], [hx - 14, hy + 4], [hx + 6, hy + 8], [15, -28 + y], [16, -14 + y]], skin({ form: 'cylx', pick: null, bias: -0.7 })) || f.shape([[-3, -14 + y], [-2, -30 + y], [hx - 5, hy + 6], [hx + 8, hy + 8], [15, -28 + y], [14, -14 + y]], { mat: 'crBelly', on: 'crSkin', form: 'cylx', sep: 1.4, bias: -0.2, max: 6, tex: (X, Y) => ((Y + 200) % 5 < 1.2 ? -1.6 : 0) }));
    /* 着ている殻。縁は割れたぎざぎざ、面に細いひび */
    const shell = (P, o) => f.shape(P, Object.assign({ mat: 'crShell', form: 'sphere', sep: 9, cast: 4, castA: 1.6, bias: 0, max: 6.6 }, o));
    part('殻', () => { f.push().move(0, y).turn(p.roll); shell([[-20, -26, 'c'], [-15, -20, 'c'], [-10, -25, 'c'], [-4, -18, 'c'], [2, -23, 'c'], [8, -17, 'c'], [13, -23, 'c'], [18, -19, 'c'], [22, -26, 'c'], [22, -14], [15, -5], [2, -2], [-12, -4], [-20, -13]]);
      f.line([[-4, -18], [-6, -13], [-2, -10], [-4, -6]], { mat: 'crShell', on: 'crShell', dv: -2.6 }); f.line([[13, -20], [11, -14], [14, -11]], { mat: 'crShell', on: 'crShell', dv: -2.4 }); for (const [a, b, r] of [[-13, -14, 2.6], [5, -7, 2.2], [17, -13, 1.6], [-9, -7, 1.4]]) f.ell(a, b, r, r * 0.8, { mat: 'crBelly', on: 'crShell', lvl: 5, sep: 0 }); f.pop(); });
    part('手前の翼', () => wing([-14, -28 + y], -1, 0));
    /* 頭。目は顔の半分の高さまである。鼻づらは短く丸い */
    f.push().move(hx, hy).turn(p.tilt); const o = p.open, horn = (a, b, c, d, r) => f.tube([[a, b, r], [(a + c) / 2 - 1, (b + d) / 2 - 1, r * 0.7], [c, d, 0.6]], { mat: 'crShell', sep: 9, bias: -0.6, max: 5.6 });
    part('奥の角', () => horn(12, -13, 18, -25, 3));
    part('口の中', () => { f.push().turn(o * 0.4, -6, 5); f.shape([[-9, 5], [4, 8], [20, 6], [23, 10], [14, 15], [0, 15], [-9, 11]], { mat: 'crBelly', form: 'sphere', sep: 9, bias: -0.2, max: 6 }); f.pop(); if (o > 0.1) { f.shape([[-7, 5], [8, 7], [24, 4], [21, 6 + o * 10], [8, 8 + o * 9], [-5, 6 + o * 4]], { mat: 'crMeat', lvl: 1, sep: 1 }); f.tube([[2, 7 + o * 4, 2.4], [13, 7 + o * 6, 2.6]], { mat: 'crMeat', lvl: 5, sep: 0 }); } });
    part('頭', () => { f.shape([[-19, -2], [-17, -12], [-8, -18], [6, -18], [16, -12], [19, -4], [26, -1], [28, 4], [23, 8], [11, 9.4], [-2, 9], [-13, 7]], skin({ form: 'sphere', cast: 4, castA: 1.4 }));
      f.shape([[8, 1], [16, -3], [25, -2], [28, 3], [23, 7.4], [12, 8]], skin({ form: 'sphere', sep: 1.3, bias: 0.2 })); f.ell(22, -0.4, 1.3, 0.8, { mat: 'crMeat', lvl: 1, sep: 0 }); f.ell(26, 0, 1, 0.8, { mat: 'crMeat', lvl: 1, sep: 0 });
      for (const [a, b, r] of [[-14, 1, 1.8], [-11, 4.4, 1.4], [-15, -4, 1.4]]) f.ell(a, b, r, r * 0.8, { mat: 'crSkin', on: 'crSkin', dv: -1.4, sep: 0 });
      f.shape([[-19, 0], [-26, 3, 'c'], [-20, 6], [-24, 11, 'c'], [-13, 9], [-14, 2]], skin({ form: 'sphere', sep: 1.4, bias: -0.1 }));
      for (const [a, b, h] of [[3, 8.4, 3], [10, 8.6, 3], [18, 7.6, 4], [24, 6, 3.4]]) f.shape([[a - 1.6, b - 1], [a + 0.2, b + h], [a + 1.8, b - 1]], { raw: 1, mat: 'crShell', lvl: 6, sep: 0 }); });
    part('目', () => { f.stamp(NEAR[p.eye], -6, -9, K); f.stamp(FAR[p.eye], 11, -10, K); });
    part('手前の角', () => horn(-13, -11, -25, -19, 3.4));
    part('帽子の殻', () => { f.push().move(0, -p.cap).turn(-0.12 + p.capr); shell([[-15, -11, 'c'], [-10, -14, 'c'], [-6, -9, 'c'], [-1, -14, 'c'], [4, -10, 'c'], [8, -14, 'c'], [13, -11, 'c'], [14, -18], [8, -27], [-2, -30], [-11, -25], [-16, -17]], { cast: 3 }); f.ell(-4, -23, 2.4, 2, { mat: 'crBelly', on: 'crShell', lvl: 5, sep: 0 }); f.ell(6, -19, 1.8, 1.6, { mat: 'crBelly', on: 'crShell', lvl: 4, sep: 0 }); f.line([[3, -29], [1, -25], [4, -22]], { mat: 'crShell', on: 'crShell', dv: -2.4 }); f.pop(); });
    f.pop(); part.go(); f.pop();
  }
  const base = { x: 0, jy: 0, y: 0, hx: 0, hy: 0, tilt: 0.04, open: 0, wing: 0, roll: 0, cap: 0, capr: 0, eye: 0, lag: 0, nf: [-9, 1], ff: [11, -2] }, ST = ['eye'], idle = [];
  for (let j = 0; j < 21; j++) { const i = Math.floor(j / 1.5), t = j / 21 * PI * 2; idle.push({ d: 60, p: { y: S(t) > 0.1 ? 0 : 1, hy: S(t - 0.8) > 0 ? 0 : 1, wing: 0.15 + S(t * 2) * 0.15, tilt: 0.04 + S(t - 0.5) * 0.04, lag: t, eye: i === 8 ? 1 : 0 } }); }
  const home = l => Object.assign({}, base, { lag: l });
  /* 攻撃: 殻へ頭をすっかり引っこめ、二度羽ばたいて跳び、首を伸ばしてかじりつく。着地で帽子の殻がずれて戻る */
  const attack = SL.keys(base, [
    { t: 0 }, { t: 110, e: 'o', p: { y: -1, hy: -2, wing: 0.5 } }, { t: 290, e: 'o', p: { x: -4, y: 4, hx: -4, hy: 10, tilt: -0.06, wing: -0.15, lag: 1 } }, { t: 440, e: 'io', p: { x: -8, y: 5, hy: 13, roll: -0.09, wing: -0.2 } },
    { t: 480, e: 'l', p: { x: -3, jy: -8, y: 0, hx: 0, hy: 3, wing: 1.1, roll: 0.02, nf: [-11, 4], ff: [9, 5] } }, { t: 530, e: 'l', p: { x: 5, jy: -15, hx: 3, hy: -3, tilt: -0.16, open: 1, wing: 0, cap: 4 } }, { t: 580, e: 'l', p: { x: 12, jy: -17, wing: 1.1, roll: 0.12, tilt: -0.1, hx: 5, cap: 3, nf: [-13, 1], ff: [7, 2] } }, { t: 634, e: 'l', p: { x: 18, jy: -7, hx: 9, hy: -1, tilt: 0.1, wing: 0.4 } },
    { t: 680, e: 'l', p: { x: 21, jy: 0, y: 5, hx: 10, hy: 3, tilt: 0.28, open: 0, wing: 0, cap: 0, capr: 0.16, nf: [-9, 1], ff: [12, -2], lag: 3 } }, { t: 740, e: 'o', p: { y: 2, cap: 3, capr: -0.06, hx: 8, tilt: 0.2 } }, { t: 800, e: 'i', p: { y: 3, cap: 0, capr: 0.03 } }, { t: 900, e: 'io', p: { hx: 6, y: 2, tilt: 0.14, capr: 0 } },
    { t: 1050, e: 'o', p: { x: 10, jy: -8, y: 0, hx: 0, hy: 0, tilt: -0.04, wing: 1, roll: 0, lag: 4 } }, { t: 1140, e: 'i', p: { x: 3, jy: 0, y: 3, wing: 0.1, cap: 1 } }, { t: 1280, e: 'o', p: home(6.28) }
  ], 30, ST);
  const hurt = SL.keys(base, [
    { t: 0, p: { eye: 2 } }, { t: 66, e: 'o', p: { x: -8, hx: -4, tilt: -0.22, open: 0.9, wing: 1, roll: -0.13, cap: 6, capr: -0.24, nf: [-7, -4] } }, { t: 180, e: 'i', p: { x: -13, hx: -2, tilt: -0.1, open: 0.3, wing: 0.3, roll: -0.05, cap: 0, capr: 0.1, nf: [-9, 1] } },
    { t: 320, e: 'io', p: { x: -12, y: 4, hx: 0, hy: 6, tilt: 0.1, open: 0, wing: 0, roll: 0.05, capr: 0, eye: 1 } }, { t: 480, e: 'io', p: { x: -5, y: 0, hy: -1, wing: 0.5, eye: 0 } }, { t: 620, e: 'io', p: home(3) }
  ], 30, ST);
  SL.chars = SL.chars || {}; SL.chars.karakaburi = { w: 131, h: 108, ox: OX, oy: OY, draw, base, anims: { idle, attack, hurt } };
})(typeof window !== 'undefined' ? window : globalThis);
