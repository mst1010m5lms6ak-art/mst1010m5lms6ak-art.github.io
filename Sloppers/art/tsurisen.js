/* 敵「釣銭食い」。捨てられたがま口が化けた蝦蟇。幅88・高さ66ほど。尻を左上、顔を右下へひねる。
   大きな丸は 尻・腿・頭 の三つ。目の盛り上がりは頭から半分はみ出す別の丸。口金と二つの玉が口になる。
   肌は艶消し。斑は地色の濃淡だけで付け、点の照りは置かない。 */
(function (G) {
  'use strict';
  /* 全体の縮尺。ふつうの敵はボスの半分ほどの点の数にする */
  const ZM = 0.86, OX = 51, OY = 86;
  const SL = G.SL, S = Math.sin, C = Math.cos, PI = Math.PI, K = SL.key('tsu'), mix = (a, b, t) => a + (b - a) * t;
  const NEAR = {
    0: ['...cccbb......', '.cdddccccbb...', 'KKKcdddccccbb.', 'yyyKKKcddcccbb', 'WyyKKKKKKcccbb', 'yyKKKKKKyKKKKb', 'nyyKKKKyyyynu.', '.nyyyyyyynnu..', '..uunnnnuu....'],
    1: ['...cccbb......', '.cdddccccbb...', 'ccdddddccccbb.', 'ccccdddddcccbb', 'KKcccccccccKKb', '.bKKKKKKKKKKb.', '..bccccccbb...', '...bbbbbb.....', '..............'],
    2: ['..............', '...cccbb......', '.cdddccccbb...', 'KKKdddddcccbb.', 'yyyKKKKKdcccbb', 'WyKKKKKKKKKKKb', 'nyyKKKKyyyynu.', '.nyyyyyyynnu..', '..uunnnnuu....'],
    3: ['...cccbb......', 'KKKKddccccbb..', 'WWWWKKKdcccbb.', 'WWWWWWWKKKccbb', 'WWWKKKWWWWKKKb', 'WWWKKKWWWWWyK.', 'yWWWWWWWWWynu.', '.nyyWWWyynnu..', '..uunnnnuu....']
  };
  const FAR = {
    0: ['...bccb.', '..bcddcb', '.bcccKKK', 'bccKKyyy', 'bKKKKKyW', 'KyKKKKyy', '.nyKKyyn', '..nnnnu.'],
    1: ['...bccb.', '..bcddcb', '.bccdddc', 'bcccccdc', 'bKKccccK', '.bKKKKKb', '..bcccb.', '...bbb..'],
    2: ['........', '...bccb.', '..bcddcb', '.bccccKK', 'bccKKKyy', 'KKKKKKyW', '.nyKKyyn', '..nnnnu.'],
    3: ['...bccb.', '..bcKKKK', '.bKKWWWW', 'bKWWKKWW', 'KWWWKKWW', '.yWWWWWy', '..nyyyn.', '...uuu..']
  };
  /* 被弾は見開かず、白目をむく */
  NEAR[3] = NEAR[2].map(r => r.replace(/y/g, 'W')); FAR[3] = FAR[2].map(r => r.replace(/y/g, 'W'));
  const BALL = ['.nyyn.', 'nyyyyn', 'yyyynn', 'nyynnu', 'unnnuu', '.uuuu.'];

  /* 指を広げた足。点図の (8,2) が足首 */
  const FOOT = ['.....bccccb.....', '...bcccddccbb...', '.bccccccccccccb.', 'bddcKcddccKbccdb', 'dddKbdddcbKbbcdd', 'ccbKcdddcKKbbccb', '.b.Kccccb.Kbbb..', '....bbbb........'], DK = Object.assign({}, K, { b: K.a, c: K.b, d: K.c });
  const foot = (f, x, y, dark, flip) => f.stamp(FOOT, x - 8, y - 6, dark ? DK : K, { rim: 1, flip });
  const RF = ['tRefl', -0.42, 3];
  /* いぼ。大小を散らし、右下に影、頂に一点の光。k は散らばり方の番号 */
  const hash = (a, b) => { const q = S(a * 91.7 + b * 47.3) * 43758.5; return q - Math.floor(q); };
const WART = [['.WeW.', 'eddcb', 'edccb', '.cbba', '..aa.'], ['.ed.', 'edcb', 'dcba', '.ba.'], ['ec', 'ca']];
  const wart = (f, x0, y0, x1, y1, k, no) => { const M = SL.M.tSkin.id, W = f.W, L = { K: 0, a: 1, b: 2, c: 3, d: 5, e: 6, W: 6 }; for (let y = y0, j = 0; y < y1; y += 5, j++) for (let x = x0 + (j & 1) * 3, i = 0; x < x1; x += 6, i++) { const h = hash(i + k, j + k * 3); if (h < 0.5 || (no && no(x, y))) continue; const c = f.pt(x + (hash(i, j + k) - 0.5) * 3, y + (hash(j, i + k) - 0.5) * 2.4), R = WART[h > 0.88 ? 0 : h > 0.7 ? 1 : 2], X = Math.round(c[0]) - 2, Y = Math.round(c[1]) - 2, id = f.pid[(Y + 1) * W + X + 1]; let ok = 1; R.forEach((r, a) => { for (let b = 0; b < r.length; b++) if (r[b] !== '.' && f.mat[(Y + a) * W + X + b] !== M) ok = 0; }); if (!ok) continue; const dim = f.val[(Y + 1) * W + X + 1] < 2.2 ? 1.4 : 0; R.forEach((r, a) => { for (let b = 0; b < r.length; b++) if (r[b] !== '.') { const n = (Y + a) * W + X + b; if (f.mat[n] === M) { f.val[n] = Math.max(1, L[r[b]] - dim); f.lock[n] = 1; } } }); } };
  /* 斑。濃い輪の中を少し戻して、肌の盛り上がりにする */
  const spot = (f, x, y, a, b, m) => { f.ell(x, y, a, b, { on: m || 'tSkin', mat: 'tSkin', sep: 0, dv: -1.2 }); if (a > 2.2) f.ell(x - 0.6, y - 0.7, a * 0.5, b * 0.46, { on: m || 'tSkin', mat: 'tSkin', sep: 0, dv: 1.3 }); };

  /* 奥から手前へ。口はどの脚よりも手前 */
  const Z = { 奥の前脚: 10, 尻: 20, 後ろ脚: 30, 手前の前脚: 40, 下あご: 50, 口の中: 60, 下の口金: 70, 舌: 80, 頭: 90, 上の口金: 100, 目の丸: 105, 目: 110 };
  function draw(f, p) {
    p = Object.assign({}, base, p); f.grain = 1.3; f.soft = 1; f.push().move(OX + p.x * ZM, OY + p.jy * ZM).size(ZM * p.sx, ZM * p.sy); const y = p.y, o = p.open, puff = p.puff, part = SL.stack(f, Z);
    part('奥の前脚', () => { f.tube([[21, -22 + y, 7], [32, -15 + y * 0.5, 5.6], [p.ff[0], p.ff[1] - 4, 4.2]], { mat: 'tBack', sep: 9, bias: -0.3 }); foot(f, p.ff[0], p.ff[1], 1, 1); });
    /* 尻と背 */
    f.push().move(0, y).size(1 + puff * 0.04, 1 + puff * 0.05, -4, -4); part('尻', () => {
      f.shape([[-36, -15], [-36, -31], [-25, -45], [-6, -50], [12, -45], [22, -26], [14, -7], [-10, -4], [-29, -6]], { mat: 'tSkin', form: 'sphere', sep: 9, bias: -1, max: 6.2, refl: RF });
      for (const q of [[-23, -34, 5, 3.6], [-9, -44, 4.6, 2.2], [-31, -24, 2.6, 3.6], [-14, -28, 3.4, 3.2], [-17, -43, 2, 1.2], [-5, -34, 2.2, 2]]) spot(f, ...q); wart(f, -36, -50, 14, -8, 1); for (const [a, b, c, d] of [[-30, -41, -34, -46], [-21, -47, -24, -53], [-10, -50, -12, -56]]) f.tube([[a, b + 2, 3], [c, d, 0.6]], { mat: 'tSkin', sep: 1.2, bias: -0.6, tex: (X, Y, u) => u * 2 });
    }); f.pop();
    /* 手前の後ろ脚。腿を大きく張り、足は前へ出す */
    part('後ろ脚', () => { foot(f, p.hf[0], p.hf[1]); f.shape([[-41, -9 + y * 0.6], [-39, -21 + y], [-28, -27 + y], [-16, -22 + y], [-13, -11 + y], [-20, -3], [-33, -2]], { mat: 'tSkin', form: 'sphere', sep: 9, bias: -0.9, max: 6.2, refl: RF, cast: 3, castA: 1.3 }); for (const q of [[-32, -17, 4, 3], [-22, -14, 2.8, 2.6], [-36, -9, 2, 1.8], [-25, -23, 2, 1.2]]) spot(f, q[0], q[1] + y * 0.7, q[2], q[3]); wart(f, -40, -26 + y, -14, -4 + y, 5); });
    part('手前の前脚', () => { f.tube([[-6, -24 + y, 7.6], [-11, -14 + y * 0.6, 6.4], [p.nf[0], p.nf[1] - 4, 4.6]], { mat: 'tSkin', sep: 9, bias: -0.1, max: 6, cast: 3, castA: 1.4, refl: RF }); spot(f, -11, -15 + y * 0.6, 2.6, 2.2); foot(f, p.nf[0], p.nf[1]); });

    /* 頭と口。口の両端と、上下の唇の弧 */
    f.push().move(9 + p.hx, -27 + y + p.hy).turn(p.tilt);
    const u = 5.6 - o * 14.6, d = 9 + o * 9.5 + puff * 1.5, up = [[-23, -5], [-13 - o, mix(-5, u, 0.72)], [4, u], [19 + o, mix(-6, u, 0.7)], [30, -7]], lo = [[-23, -5], [-13 - o, mix(-5, d, 0.75)], [4, d], [19 + o, mix(-6, d, 0.74)], [30, -7]], rev = a => a.slice().reverse(), lift = o * 11;
    /* 下あごと、ふくらむ喉 */
    part('下あご', () => { f.shape([...lo, [28, 4 + o * 4], [20, 16 + o * 3 + puff * 2], [4, 22 + o * 2 + puff * 2.6], [-12, 17 + o * 3 + puff * 2], [-21, 5 + o * 3]], { mat: 'tBelly', form: 'sphere', sep: 9, cast: 4, castA: 1.5, bias: -0.2, max: 6, refl: ['tBelly', -0.5, 2] }); for (const k of [4, 7, 10]) { f.line([[-16, d + k - 6], [4, d + k], [23, d + k - 7]], { mat: 'tBelly', on: 'tBelly', dv: -1.7 }); f.line([[-12, d + k - 4], [4, d + k + 1.2], [16, d + k - 2.6]], { mat: 'tBelly', on: 'tBelly', dv: 0.9 }); } });
    if (o > 0.08) part('口の中', () => {
      f.shape([...up, ...rev(lo).slice(1, -1)], { mat: 'tHole', lvl: 1, sep: 0 });
      f.shape([[-19, -3], ...lo.slice(1, 4), [26, -5], [16, mix(u, d, 0.52)], [4, mix(u, d, 0.62)], [-11, mix(u, d, 0.5)]], { mat: 'tMeat', r: 7, sep: 0, bias: -0.8, max: 5 });
    });
    /* 上あごと頭 */
    part('頭', () => { f.shape([...rev(up), [-27, -13 - lift * 0.4], [-21, -23 - lift], [-5, -28 - lift], [13, -27 - lift], [27, -20 - lift], [33, -12 - lift * 0.4]], { mat: 'tSkin', form: 'sphere', sep: 9, bias: -0.9, max: 6.2, refl: RF, cast: 2, castA: 1 });
      for (const q of [[-21, -12, 2.6, 2.2], [6, -22, 4.4, 2.4], [-6, -6, 4, 2.4], [12, -8, 3.4, 2.4], [27, -13, 2, 2.4], [3, -13, 2, 1.4], [20, -3, 2, 1.4]]) if (o < 0.25 || q[1] < -9) spot(f, q[0], q[1] - lift, q[2], q[3]); wart(f, -24, -26 - lift, 32, 2 - lift, 9, (x, y) => y > up[2][1] - 4 - Math.abs(x - 4) * 0.36); for (const d of [0, 1]) f.line([[-22 + d * 2, -9 - lift * 0.6 + d * 4], [-15 + d * 2, -5.4 - lift * 0.4 + d * 3.4], [-7, -3 + d * 2.6 - lift * 0.3]], { mat: 'tSkin', on: 'tSkin', dv: -1.6 }); });
    /* 口金。くすんだ真鍮。刻みは影だけ */
    const rim = (P, k) => f.tube(P.map((q, i) => [q[0], q[1] + k, i % 4 ? 2 : 1.4]), { mat: 'tGold', sep: 9, self: 0, bias: -0.3, max: 6.2, tex: (X, Y, a, v) => ((a * 14) % 1 < 0.22 ? -2 : (a * 14) % 1 < 0.46 && v < 0 ? 1.2 : 0) });
    part('下の口金', () => { rim(lo, 1); f.stamp(BALL, 4 + (1 - o) * 2, d - 4 + o * 1.4, K, { rim: 1 }); }, o < 0.3 ? 101 : undefined);
    if (o > 0.08) { const t = p.tongue, w = S(p.lag * 2) * 1.5; if (t > 0.05) part('舌', () => f.tube([[5, mix(u, d, 0.55), 4], [9 + t * 3, d - 3, 4.8], [12 + t * 11, d + 2 + w, 4.2], [15 + t * 20, d + 4 - t * 4 + w, 3.2], [17 + t * 27, d + 1 - t * 10 - w, 2]], { mat: 'tMeat', sep: 9, bias: -0.1, max: 5, tex: (X, Y, a, v) => (a < 0.3 ? -1.1 : 0) + (Math.abs(v) < 0.2 ? -1.2 : 0) })); }
    part('上の口金', () => { rim(up, -1); f.stamp(BALL, -2 - (1 - o) * 1.4, u - 4 - o * 1.6, K, { rim: 1 }); });
    /* 目の盛り上がり。手前は大きく、奥は頭の線からはみ出す */
    part('目の丸', () => { f.shape([[-20, -22 - lift], [-18, -32 - lift], [-8, -36 - lift], [1, -31 - lift], [3, -22 - lift], [-3, -16 - lift], [-14, -15 - lift]], { mat: 'tSkin', form: 'sphere', sep: 1.8, bias: -0.9, max: 6.2, refl: RF, cast: 2, castA: 1.1 }); f.shape([[13, -23 - lift], [16, -32 - lift], [23, -34 - lift], [29, -28 - lift], [28, -20 - lift], [22, -16 - lift], [15, -18 - lift]], { mat: 'tSkin', form: 'sphere', sep: 1.8, bias: -0.9, max: 6.2, refl: RF, cast: 2, castA: 1 }); });
    part('目', () => { f.stamp(NEAR[p.eye], -15, -30 - lift, K); f.stamp(FAR[p.eye], 17, -30 - lift, K); });
    f.pop(); part.go();
    f.pop();
  }

  const base = { x: 0, jy: 0, y: 0, hx: 0, hy: 0, tilt: 0.1, sx: 1, sy: 1, open: 0, tongue: 0, puff: 0, eye: 0, lag: 0, nf: [-9, 3], ff: [36, -1], hf: [-33, 1] }, ST = ['eye'];
  const idle = []; for (let j = 0; j < 21; j++) { const i = Math.floor(j / 1.5), t = j / 21 * PI * 2, b = S(t); idle.push({ d: 63, p: { y: b > 0.2 ? 0 : 1, hy: S(t - 0.6) > 0 ? 0 : 1, puff: Math.max(0, S(t * 2 - 0.5)) * 0.8, lag: t, eye: i === 10 || i === 11 ? 1 : 0 } }); }
  const home = l => Object.assign({}, base, { lag: l });
  /* 攻撃: 頬をふくらませて深く縮み、口を開けて跳びかかり、着地と同時に閉じる。丸のみのあと、のどが二度動く */
  const attack = SL.keys(base, [
    { t: 0 }, { t: 130, e: 'o', p: { y: -1, hy: -1, tilt: 0.02, eye: 2 } }, { t: 300, e: 'o', p: { x: -6, y: 4, hy: 2, tilt: 0.2, puff: 0.8, sx: 1.05, sy: 0.92 } }, { t: 470, e: 'io', p: { x: -8, y: 5, puff: 1.1, sx: 1.08, sy: 0.88, lag: 1 } },
    { t: 504, e: 'l', p: { x: -2, jy: -5, y: -1, hy: -1, tilt: -0.1, open: 0.5, puff: 0, sx: 0.95, sy: 1.08, nf: [-4, 4], ff: [38, 2], hf: [-38, 5] } }, { t: 566, e: 'o', p: { x: 9, jy: -13, hy: -2, tilt: -0.2, open: 1, tongue: 0.6, sx: 0.98, sy: 1.04, nf: [4, 0], ff: [43, -5], hf: [-38, 4] } },
    { t: 610, e: 'i', p: { x: 17, jy: -5, tilt: 0.06, open: 1 } }, { t: 632, e: 'l', p: { x: 19, jy: 0, y: 4, tilt: 0.28, open: 0, tongue: 0, sx: 1.08, sy: 0.88, nf: [-7, 3], ff: [37, -1], hf: [-33, 1], hy: 2, lag: 2 } }, { t: 700, e: 'o', p: { y: 1, tilt: 0.18, sx: 0.98, sy: 1.02 } }, { t: 760, e: 'io', p: { y: 2, sx: 1, sy: 1, puff: 0.9 } },
    { t: 850, e: 'io', p: { hy: 0, puff: 0.1 } }, { t: 930, e: 'io', p: { hy: 1, puff: 0.7, x: 17, y: 3 } }, { t: 1040, e: 'o', p: { x: 9, jy: -6, y: 0, hy: 0, puff: 0, eye: 0, tilt: 0.02 } }, { t: 1120, e: 'i', p: { x: 2, jy: 0, y: 3, sx: 1.03, sy: 0.96, tilt: 0.12, lag: 5 } }, { t: 1270, e: 'o', p: home(6.28) }
  ], 30, ST);
  const hurt = SL.keys(base, [
    { t: 0, p: { eye: 3 } }, { t: 66, e: 'o', p: { x: -8, y: 2, tilt: -0.24, open: 0.6, tongue: 0.4, hy: -1, sx: 0.94, sy: 1.05, nf: [-5, 0], ff: [36, -5], eye: 3 } }, { t: 170, e: 'o', p: { x: -12, y: 3, tilt: -0.1, open: 0.3 } },
    { t: 300, e: 'io', p: { x: -11, y: 5, tilt: 0.14, open: 0, tongue: 0, hy: 2, sx: 1.06, sy: 0.92, puff: 0.5, nf: [-9, 3], ff: [36, -1] } }, { t: 440, e: 'io', p: { x: -6, y: 0, tilt: 0.04, hy: 0, sx: 1, sy: 1, puff: 0 } }, { t: 600, e: 'io', p: home(3) }
  ], 30, ST);
  SL.chars = SL.chars || {}; SL.chars.tsurisen = { w: 114, h: 96, ox: OX, oy: OY, z: ZM, draw, base, anims: { idle, attack, hurt } };
})(typeof window !== 'undefined' ? window : globalThis);
