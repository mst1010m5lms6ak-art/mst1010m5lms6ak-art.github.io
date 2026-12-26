/* Sloppers art pack: foes.js (tsurisen, inoshishi, kasa, kama, akari, sokosarai, karakaburi, michi) */
/* === art/tsurisen.js === */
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
  /* 移動: 着いた足は後ろへ流れ、上げた足は前へ戻る。step は一巡りで進む点の数 */
  const walk = SL.gait(12, 50, (u, t, g) => ({ y: 1 + S(t * 2) * 1.2, hy: S(t * 2 - 0.7) * 1.2, hx: S(t) * 1, tilt: 0.1 + S(t) * 0.035, puff: Math.max(0, S(t * 2)) * 0.5, lag: t, nf: g(-9, 3, u, 7, 5), ff: g(36, -1, u + 0.5, 7, 5), hf: g(-33, 1, u + 0.55, 7, 5) }));
  SL.chars = SL.chars || {}; SL.chars.tsurisen = { w: 114, h: 96, ox: OX, oy: OY, z: ZM, draw, base, step: 24.1, anims: { idle, walk, attack, hurt } };
})(typeof window !== 'undefined' ? window : globalThis);

/* === art/inoshishi.js === */
/* 敵「薪割り」。斧のような牙を持つ大猪。肩のこぶを左上、鼻先を右下へ向ける。
   大きな丸は 尻・肩・頭 の三つ。毛は境目の段にだけ房で置き、明るい面は広く残す。艶は付けない。 */
(function (G) {
  'use strict';
  /* 全体の縮尺。ふつうの敵はボスの半分ほどの点の数にする */
  const ZM = 0.74, OX = 53, OY = 72;
  const SL = G.SL, S = Math.sin, PI = Math.PI, K = SL.key('ino');
  const hash = (a, b) => { const q = S(a * 91.7 + b * 47.3) * 43758.5; return q - Math.floor(q); };
  /* 毛の房。先の細い筆あとを、面の明るさの変わり目へ寄せて置く。k は毛の流れ、l は光の当たり */
  const fur = k => (X, Y, u, v, l) => { const t = Y - X * k + 200, j = Math.floor(t / 3.4), x = X + (j % 2) * 4 + 200, i = Math.floor(x / 8), fx = x - i * 8, fy = t - j * 3.4, h = hash(i, j), on = fy < 2.4 - fx * 0.3 + h * 0.8 && fx < 7; if (!on) return h > 0.5 ? -0.5 : 0; return l > 0.75 ? (h > 0.55 ? -1.2 : 0.4) : l > 0.05 ? (h > 0.45 ? 1.4 : -1.2) : h > 0.55 ? 1.1 : -0.4; };
  const NEAR = {
    0: ['bb..........', 'KKKKb.......', 'ddcKKKKb....', '.KyyyKKKKb..', '.KWyKKyyKKKK', '..KyKKyynKb.', '..bnyyynKb..', '...bKKKKb...'],
    1: ['............', 'bb..........', 'KKKKb.......', 'dddKKKKb....', '.ccdddKKKb..', '.KKccccccKK.', '..bKKKKKKb..', '....bbbb....'],
    2: ['.KKKKKb.....', 'KWWWWKKKb...', 'KWWWWWWWKKb.', 'KWWKKWWWWWK.', 'KWWKKWWWWWK.', '.KWWWWWWWK..', '..KKwwwKK...', '....KKK.....']
  };
  const FAR = {
    0: ['......bb', '....KKKK', '..KKKcdd', 'KKKyyyK.', '.KKKyWK.', '.bKKynK.', '..bKKb..'],
    1: ['........', '......bb', '....KKKK', '..KKKddd', 'KKKddcK.', '.bKKKKb.', '..bbbb..'],
    2: ['...KKKK.', '.KKWWWWK', 'KWWWWWWK', 'KWWKKWWK', 'KWWKKWWK', '.KWWWWK.', '..KKKK..']
  };
  const HOOF = ['.cccccb.', 'ghhgKhhg', 'ghggKggg', 'aggaKgga', '.aaa.aa.'], HB = ['.bbbbb.', 'agggKga', 'aggaKga', '.aaa.a.'];
  /* 被弾は見開かず、まぶたはそのままで白目をむく */
  NEAR[2] = NEAR[0].map(r => r.replace(/y/g, 'W')); FAR[2] = FAR[0].map(r => r.replace(/y/g, 'W'));
  const RF = ['bRefl', -0.42, 3];

  /* 奥から手前へ。頭と牙はどの脚よりも手前 */
  const Z = { 奥の脚: 10, 尾: 20, 尻: 30, 後ろ脚: 40, たてがみ: 45, 肩: 50, 手前の前脚: 60, 奥の耳: 70, 奥の牙: 80, 下あご: 90, 頭: 100, 鼻: 110, 目: 120, 手前の耳: 130, 手前の牙: 140 };
  function draw(f, p) {
    p = Object.assign({}, base, p); f.grain = 0.8; f.soft = 1; f.push().move(OX + p.x * ZM, OY + p.jy * ZM).size(ZM, ZM).move(-34, 0).turn(p.pitch).move(34, 0); /* pitch は後ろ脚を軸に立ち上がる角度 */ const y = p.y - 5, part = SL.stack(f, Z);
    const leg = (a, k, q, r, back) => { f.tube([[a[0], a[1] + y, r], [k[0], k[1] + y * 0.6, r * 0.68], [q[0], q[1] - 7, r * 0.46], [q[0] + 0.6, q[1] - 3, r * 0.5]], { mat: back ? 'bBack' : 'bFur', sep: 9, bias: back ? -0.6 : -0.6, max: 6, tex: back ? null : (X, Y, u, v) => (S(v * 6 + u * 13) > 0.55 ? 0.9 : S(v * 6 + u * 13) < -0.6 ? -1.2 : 0), refl: back ? null : RF }); f.stamp(back ? HB : HOOF, q[0] - 4, q[1] - 4, K, { rim: 1 }); };
    part('奥の脚', () => { leg([-13, -22], [-9, -13], p.bf, 7.6, 1); leg([24, -24], [27, -14], p.ff, 8, 1); });
    part('尾', () => { const w = S(p.lag) * 2; f.tube([[-38, -38 + y, 2.2], [-46, -40 + y + w * 0.4, 1.8], [-50, -33 + y + w, 1.5]], { mat: 'bBack', sep: 9 }); f.tube([[-50, -34 + y + w, 2.2], [-52 + w * 0.4, -28 + y + w, 2.6], [-51 + w * 0.6, -22 + y + w, 0.7]], { mat: 'bMane', sep: 0 }); });
    part('尻', () => f.shape([[-42, -31 + y], [-38, -46 + y], [-24, -54 + y], [-6, -54 + y], [6, -38 + y], [0, -18 + y], [-18, -13 + y], [-35, -17 + y]], { mat: 'bFur', form: 'sphere', sep: 9, bias: -0.8, max: 6.6, refl: RF, tex: fur(0.25) }));
    /* 腿は丸く張り、すねは細い */
    part('後ろ脚', () => { leg([-29, -20], [-33, -13], p.hf, 7.4, 0); f.shape([[-41, -21 + y], [-39, -34 + y], [-27, -38 + y], [-15, -30 + y], [-17, -15 + y], [-30, -9 + y]], { mat: 'bFur', form: 'sphere', sep: 1.6, bias: -0.6, max: 6.6, refl: RF, tex: fur(0.1) }); });
    /* たてがみ。背の線に沿って太い房を立てる。先だけ明るい */
    const back = [[-30, -50, 0.7], [-24, -53, 0.8], [-18, -56, 0.9], [-12, -59, 1], [-6, -62, 1.1], [0, -64.5, 1.2], [6, -65.6, 1.25], [12, -65, 1.2], [18, -62, 1.1], [23, -57, 0.95]];
    part('たてがみ', () => back.forEach((q, i) => { const w = S(p.lag - i * 0.5) * 0.9 + p.bris * 2.4, k = q[2] * (i % 2 ? 0.82 : 1.1); f.tube([[q[0] + 5, q[1] + 11 + y, 5], [q[0] - 1 - w * 0.4, q[1] + y - w, 3.6], [q[0] - 9 * k - w, q[1] - 7 * k + y - w * 1.4, 0.5]], { mat: 'bMane', sep: 1.8, bias: -0.2, max: 6.4, tex: (X, Y, u, v) => (Math.abs(v + 0.3) < 0.22 ? 1.1 : v > 0.4 ? -0.8 : 0) }); }));
    part('肩', () => f.shape([[-17, -36 + y], [-13, -54 + y], [1, -63 + y], [17, -59 + y], [28, -44 + y], [28, -24 + y], [14, -14 + y], [-5, -15 + y], [-15, -21 + y]], { mat: 'bFur', form: 'sphere', sep: 1.8, bias: -0.65, max: 6.6, refl: RF, cast: 3, castA: 1.4, tex: fur(-0.3) }));
    const tuft = (L, m, b) => L.forEach(([a, c, d, l, r]) => f.tube([[a, c + y, r || 3], [a + S(d) * l * 0.5, c + y + Math.cos(d) * l * 0.5, (r || 3) * 0.75], [a + S(d) * l, c + y + Math.cos(d) * l, 0.5]], { mat: m || 'bFur', sep: 1.2, bias: b === undefined ? -0.7 : b, max: 6 }));
    part('肩', () => { tuft([[-12, -19, -0.5, 9], [-4, -16, -0.4, 10], [4, -15, -0.2, 11], [12, -15, 0.1, 10], [20, -18, 0.2, 9]]); tuft([[8, -56, 0.9, 12, 4], [14, -48, 0.7, 13, 4], [15, -38, 0.4, 13, 4], [13, -28, 0.1, 13, 4]], 'bMane', -0.4); });
    part('尻', () => tuft([[-34, -50, -2, 8], [-39, -42, -1.7, 8], [-41, -33, -1.4, 7], [-14, -15, -0.6, 8], [-8, -16, -0.3, 8]]));
    part('手前の前脚', () => { leg([3, -22], [0, -13], p.nf, 8.4, 0); });

    /* 頭。前へ突き出す大きなくさび */
    f.push().move(23 + p.hx, -33 + y + p.hy).turn(p.tilt); const o = p.open;
    const ear = (x, yy, a, far) => { f.push().move(x, yy).turn(a + p.ear); f.shape([[-5, 4], [-6, -5], [-2, -14, 'c'], [4, -7], [5, 4]], { mat: far ? 'bBack' : 'bFur', sep: 9, bias: -0.3, max: 5 }); f.shape([[-2.4, 1], [-2.8, -5], [-1, -10, 'c'], [2, -5], [2.2, 1]], { mat: 'bNose', lvl: 2, sep: 0 }); f.pop(); };
    part('奥の耳', () => ear(15, -18, 0.6, 1));
    part('奥の牙', () => f.tube([[23, 14 + o, 2.2], [31, 16 + o, 3], [37, 9 + o, 2.7], [37.6, -1 + o, 1.8], [35, -8 + o, 0.5]], { mat: 'bTusk', sep: 9, self: 0, bias: -0.9, max: 5 }));
    part('下あご', () => { f.shape([[-11, 8], [5, 12], [21, 14], [24, 19 + o * 4], [12, 23 + o * 5], [-3, 19 + o * 3]], { mat: 'bBack', form: 'sphere', sep: 9, bias: -0.4 });
      if (o > 0.1) f.shape([[2, 12], [21, 14], [21, 18 + o * 4], [8, 19 + o * 4]], { mat: 'bNose', lvl: 1, sep: 0 }); });
    part('頭', () => { f.shape([[-19, 0], [-18, -13], [-8, -21], [8, -21], [19, -13], [27, -1], [28, 10], [19, 17], [4, 16], [-11, 13]], { mat: 'bFur', form: 'sphere', sep: 9, cast: 4, castA: 1.6, bias: -0.6, max: 6.6, refl: RF, tex: (X, Y, u, v, l) => fur(X < 6 ? 0.5 : 0.15)(X, Y, u, v, l) * (X < 6 ? 1 : 0.6) });
      /* 頬の丸と、鼻筋のしわ */
      f.shape([[-14, 4], [-12, -5], [-2, -7], [5, 0], [3, 10], [-7, 13]], { mat: 'bFur', form: 'sphere', sep: 1.2, bias: -0.5, max: 6.6, tex: fur(0.5) });
      for (const [a, c, d, l] of [[-14, 2, -1.1, 9], [-13, 8, -0.8, 9], [-8, 12, -0.5, 9]]) f.tube([[a + 2, c, 3], [a + S(d) * l, c + Math.cos(d) * l, 0.5]], { mat: 'bFur', sep: 1.2, bias: -0.5 });
      f.line([[9, -2], [14, 1], [18, 2]], { mat: 'bFur', on: 'bFur', dv: -1.5 }); for (const [a, c] of [[9, 3], [12, -1], [14.6, -5]]) { f.line([[a, c], [a + 4, c + 1.6], [a + 7, c + 4.6]], { mat: 'bFur', on: 'bFur', dv: -1.9 }); f.line([[a, c + 1.4], [a + 4, c + 3], [a + 6, c + 5.4]], { mat: 'bFur', on: 'bFur', dv: 1.1 }); } f.line([[4, -20], [8, -14], [9, -8]], { mat: 'bNose', on: 'bFur', lvl: 5 }); f.line([[5, -20], [9, -14], [10, -8]], { mat: 'bNose', on: 'bFur', lvl: 2 }); });
    part('鼻', () => { f.shape([[15, 7], [17, -2], [24, -5], [31, 0], [33, 10], [27, 16], [19, 15]], { mat: 'bNose', form: 'sphere', sep: 9, bias: -0.2, max: 5.4 }); f.ell(21.8, 6.4, 2, 3, { mat: 'bNose', lvl: 1, sep: 0 }); f.ell(28.4, 7, 1.6, 2.8, { mat: 'bNose', lvl: 1, sep: 0 }); f.line([[17, -1], [22, -2.6], [28, 0]], { mat: 'bNose', on: 'bNose', dv: -1.2 }); });
    part('目', () => { f.stamp(NEAR[p.eye], -4, -14, K); f.stamp(FAR[p.eye], 13, -14, K); });
    part('手前の耳', () => ear(-8, -17, -0.4, 0));
    /* 手前の牙。鼻より前へ出る。根元は影、筋は彫る */
    part('手前の牙', () => f.tube([[12, 15 + o, 2.6], [3, 19 + o, 4.2], [-7, 15 + o, 4], [-12, 6 + o, 2.8], [-12, -3 + o, 0.6]], { mat: 'bTusk', sep: 9, self: 0, cast: 2, bias: -0.8, max: 6.4, tex: (X, Y, u, v) => (u < 0.25 ? -1.5 : (u * 6) % 1 < 0.13 ? -1.6 : S(v * 5 + u * 7) > 0.6 ? 0.8 : 0) }));
    f.pop(); part.go(); f.pop();
  }
  const base = { x: 0, jy: 0, y: 0, hx: 0, hy: 0, tilt: 0, open: 0, ear: 0, bris: 0, pitch: 0, eye: 0, lag: 0, nf: [1, 0], ff: [26, -5], hf: [-30, 0], bf: [-11, -5] }, ST = ['eye'], idle = [];
  for (let j = 0; j < 21; j++) { const i = Math.floor(j / 1.5), t = j / 21 * PI * 2, b = S(t); idle.push({ d: 63, p: { y: b > 0.2 ? 0 : 1, hy: S(t - 0.7) > 0 ? 0 : 1, hx: S(t * 2) > 0.6 ? 0.6 : 0, lag: t, ear: i === 4 || i === 5 ? 0.3 : 0, eye: i === 10 ? 1 : 0, open: Math.max(0, S(t - 0.4)) * 0.3 } }); }
  const home = l => Object.assign({}, base, { lag: l });
  /* 攻撃: 前脚で地面を二度掻き、頭を下げて二歩で突っこみ、後ろ脚で立って牙でしゃくり上げる。前脚は遅れて着地する */
  const run = (t, x, a, o) => ({ t, e: 'l', p: Object.assign({ x, y: a ? 0 : 3, jy: a ? -4 : 0, hy: a ? 4 : 5 }, a ? { nf: [14, -6], ff: [38, -11], hf: [-42, -3], bf: [-23, -8] } : { nf: [-6, 0], ff: [20, -5], hf: [-22, 0], bf: [-3, -5] }, o) });
  const attack = SL.keys(base, [
    { t: 0 }, { t: 110, e: 'o', p: { x: -3, y: 1, hy: 2, tilt: 0.14, bris: 0.5, nf: [6, -5] } }, { t: 190, e: 'i', p: { x: -4, nf: [-9, 0], hy: 4, tilt: 0.24, bris: 0.8 } }, { t: 280, e: 'o', p: { nf: [6, -6], hy: 3 } }, { t: 360, e: 'i', p: { x: -6, y: 3, nf: [-9, 0], hy: 5, tilt: 0.3, bris: 1, ear: -0.5, lag: 1 } }, { t: 520, e: 'io', p: { x: -10, y: 4, nf: [-2, 0], ff: [22, -5], hx: -1, lag: 1.8 } },
    run(566, -3, 1, { hx: 2, tilt: 0.3, open: 0.5 }), run(610, 5, 0), run(656, 13, 1), { t: 700, e: 'l', p: { x: 18, y: 3, jy: 0, hx: 4, hy: 7, tilt: 0.34, nf: [2, 0], ff: [26, -5], hf: [-24, 0], bf: [-6, -5], lag: 3 } },
    { t: 733, e: 'l', p: { x: 20, y: 0, hx: 5, hy: -3, tilt: -0.34, open: 1, pitch: -0.12, nf: [8, -4], ff: [31, -8] } }, { t: 800, e: 'o', p: { x: 21, hy: -6, tilt: -0.5, pitch: -0.26, nf: [12, -8], ff: [35, -11] } }, { t: 900, e: 'io', p: { hy: -5, tilt: -0.42, pitch: -0.22, open: 0.8 } },
    { t: 980, e: 'i', p: { x: 20, y: 4, pitch: 0, hx: 3, hy: 4, tilt: 0.16, open: 0.1, nf: [1, 0], ff: [26, -5], lag: 4 } }, { t: 1060, e: 'o', p: { y: 1, hy: 1, tilt: 0.04, bris: 0.3, ear: 0.2 } }, { t: 1180, e: 'io', p: { x: 8, nf: [-4, -4], hx: 0, open: 0, ear: 0 } }, { t: 1330, e: 'o', p: home(6.28) }
  ], 30, ST);
  const hurt = SL.keys(base, [
    { t: 0, p: { eye: 2 } }, { t: 66, e: 'o', p: { x: -8, y: 1, hx: -4, hy: -3, tilt: -0.3, pitch: -0.08, open: 0.9, nf: [5, -5], ff: [28, -8], ear: 0.5, bris: 1 } }, { t: 180, e: 'o', p: { x: -12, tilt: -0.14, hy: 0, pitch: 0 , nf: [2, 0], ff: [26, -5]} },
    { t: 320, e: 'io', p: { x: -11, y: 4, hx: -2, hy: 4, tilt: 0.16, open: 0.1, nf: [-2, 0], eye: 1, ear: -0.3 } }, { t: 460, e: 'io', p: { x: -5, y: 0, hx: 1, hy: 0, tilt: -0.04, eye: 0 } }, { t: 600, e: 'io', p: home(3) }
  ], 30, ST);
  /* 移動: 着いた足は後ろへ流れ、上げた足は前へ戻る。step は一巡りで進む点の数 */
  const walk = SL.gait(12, 55, (u, t, g) => ({ y: S(t * 2) * 1.6, hy: 2 + S(t * 2 - 0.8) * 1.6, hx: 1 + S(t * 2) * 0.8, tilt: 0.08 + S(t * 2 - 1) * 0.04, lag: t, ear: S(t * 2 - 1.4) * 0.16, bris: 0.2, nf: g(1, 0, u, 9, 7), bf: g(-11, -5, u + 0.06, 9, 6), ff: g(26, -5, u + 0.5, 9, 7), hf: g(-30, 0, u + 0.56, 9, 6) }));
  SL.chars = SL.chars || {}; SL.chars.inoshishi = { w: 121, h: 78, ox: OX, oy: OY, z: ZM, draw, base, step: 26.6, anims: { idle, walk, attack, hurt } };
})(typeof window !== 'undefined' ? window : globalThis);

/* === art/kasa.js === */
/* 敵「傘貸し」。破れ傘に化けた大茸。傘の先を左上へ傾け、顔は右下を向く。
   大きな丸は 傘・体 の二つ。傘は骨の溝を彫って、縁を波形にする。目は傘の影の中で光るので、大きく開ける。 */
(function (G) {
  'use strict';
  /* 全体の縮尺。ふつうの敵はボスの半分ほどの点の数にする */
  const ZM = 0.72, OX = 48, OY = 101;
  const SL = G.SL, S = Math.sin, C = Math.cos, PI = Math.PI, K = SL.key('kas');
  const NEAR = {
    0: ['KKKK..........', 'vtKKKKK.......', 'KyyyKKKKKK....', 'WyyyKKKKyKKKK.', 'WWyKKKKKyyyyKK', 'yyyKKKKKyyyyuK', 'KyyyKKKyyyyuK.', '.KKyyyyyyuKK..', '...KKKKKKK....'],
    1: ['..............', '..............', 'KKKK..........', 'vvvKKKKK......', 'vwwwvvvKKKKK..', 'KKvwwwwvvvvKKK', '.KKKKKKKKKKKK.', '...vvvvvvv....', '..............'],
    2: ['...KKKKKKK....', '.KKWWWWWWWKK..', 'KWWWWWWWWWWWK.', 'KWWWWKKKWWWWWK', 'KWWWWKKKWWWWWK', 'KWWWWKKKWWWWWK', '.KWWWWWWWWWWK.', '..KKwwwwwwKK..', '....KKKKKK....']
  };
  const FAR = {
    0: ['......KKK', '...KKKKtv', '.KKKKyyyK', 'KKyyKKKyW', 'KyyKKKKWW', '.KyKKKKyK', '.KyyKKyK.', '..KKKKK..'],
    1: ['.........', '......KKK', '...KKKKvv', '.KKvvwwwv', 'KKvvvvvKK', '.KKKKKKK.', '..vvvvv..', '.........'],
    2: ['...KKKK..', '.KKWWWWK.', 'KWWWWWWWK', 'KWWWKKWWK', 'KWWWKKWWK', 'KWWWWWWWK', '.KKwwwKK.', '...KKK...']
  };
  /* 被弾は見開かず、まぶたはそのままで白目をむく */
  NEAR[2] = NEAR[0].map(r => r.replace(/y/g, 'W')); FAR[2] = FAR[0].map(r => r.replace(/y/g, 'W'));
  const RF = ['mRefl', -0.42, 3], hash = (a, b) => { const q = S(a * 91.7 + b * 47.3) * 43758.5; return q - Math.floor(q); };
  /* 木の皮。縦に裂けた筋。溝の右どなりだけ明るい */
  const bark = (X, Y, u, v, l) => { const q = X * 0.42 + S(Y * 0.17) * 1.1 + 40, i = Math.floor(q), h = q - i, r = hash(i, Math.floor((Y + 200 + i * 5) / 11)); return r > 0.72 ? 0 : h < 0.3 ? -1.5 : h < 0.62 ? 0.8 : 0; };
  const twist = (X, Y, u, v) => { const q = S(v * 6 + u * 9); return q > 0.5 ? 0.9 : q < -0.55 ? -1.2 : 0; };

  /* 奥から手前へ。腕は付け根が傘の下、上げた手前の手は傘の縁より手前。奥の手は傘の裏へ入る */
  const Z = { 奥の足: 10, 奥の腕: 20, 手前の足: 30, 体: 40, 首の輪: 45, 顔: 50, 手前の腕: 60, 傘の裏: 5, 傘: 80, 手前の手: 90 };
  function draw(f, p) {
    p = Object.assign({}, base, p); f.grain = 1.2; f.soft = 1; f.push().move(OX + p.x * ZM, OY + p.jy * ZM).size(ZM, ZM); const y = p.y, w = S(p.lag), part = SL.stack(f, Z);
    /* 根の足。三つに割れた太い根 */
    const foot = (x, yy, far) => { for (const [dx, dy, r] of [[-15, 1, 3], [14, 0.6, 3], [-7, 3.4, 3.4], [6, 3.6, 3.4]]) f.tube([[x + dx * 0.1, yy - 10, 5], [x + dx * 0.5, yy - 5 + dy * 0.5, r + 0.6], [x + dx * 0.8, yy - 2 + dy, r * 0.66], [x + dx * 1.1, yy + dy, 0.5]], { mat: far ? 'mStemB' : 'mStem', sep: 9, self: 0, bias: far ? -0.6 : -0.5, max: 6.4, tex: twist, refl: far ? null : RF }); };
    part('奥の足', () => foot(p.ff[0], p.ff[1], 1));
    /* 根が編まれた腕。指は細長い根の先 */
    const arm = (s, e, h, far, fore) => { const M = far ? 'mStemB' : 'mStem', bi = far ? -0.6 : -0.45, a = Math.atan2(h[1] - e[1], h[0] - e[0]); for (const [d, l, r] of [[-1.05, 9, 1.7], [0.95, 9, 1.7], [-0.35, 13, 1.9], [0.3, 12, 1.9]]) f.tube([[h[0] + C(a + d) * 1.4, h[1] + S(a + d) * 1.4, r + 0.5], [h[0] + C(a + d) * l * 0.55, h[1] + S(a + d) * l * 0.55, r], [h[0] + C(a + d * 0.55) * l, h[1] + S(a + d * 0.55) * l + 1.6, 0.5]], { mat: M, sep: 9, bias: bi, max: 6.4 }); f.tube(fore ? [[e[0], e[1], 3.4], [(e[0] + h[0]) / 2, (e[1] + h[1]) / 2, 3], [h[0], h[1], 3.2]] : [[s[0], s[1], 4.6], [e[0], e[1], 3.4], [h[0], h[1], 3.2]], { mat: M, sep: fore ? 0 : 9, self: 0, bias: bi, max: 6.4, tex: twist, refl: far ? null : RF }); if (!fore) f.tube([[e[0], e[1], 2.4], [e[0] - (far ? -5 : 5), e[1] + 3, 0.5]], { mat: M, sep: 1.4, bias: bi }); };
    part('奥の腕', () => arm([17, -31 + y], [27, -25 + y], [p.fh[0], p.fh[1] + y], 1));
    part('手前の足', () => foot(p.nf[0], p.nf[1], 0));
    f.push().move(0, y).size(1 + p.sq * 0.04, 1 - p.sq * 0.04, 0, -4);
    part('体', () => { f.shape([[-20, -10], [-23, -23], [-19, -39], [-9, -54], [6, -56], [18, -48], [23, -29], [22, -15], [15, -6], [0, -3], [-12, -4]], { mat: 'mStem', form: 'sphere', sep: 9, bias: -0.55, max: 6.4, refl: RF, tex: bark });
      for (const [a, b, r, q] of [[-16, -11, 5, 3], [-9, -6, 4, 2], [15, -8, 4.6, 2.4], [-19, -20, 2, 3.4], [19, -17, 2, 2.6]]) f.ell(a, b, r, q, { mat: 'mMoss', on: 'mStem', sep: 0, bias: -0.5, max: 6, grain: 2.6 }); });
    f.pop();
    /* 顔。体の前面へ置く */
    f.push().move(1 + p.hx * 0.6, 5 + y + p.hy * 0.5);
    part('顔', () => { f.ell(3, -44, 26, 9, { mat: 'mStem', on: 'mStem', sep: 0, dv: -1.5 });
      f.stamp(NEAR[p.eye], -12, -39, K); f.stamp(FAR[p.eye], 9, -38, K);
      /* 口は幹の裂け目。ささくれがそのまま牙になる */
      const o = p.open, g = 1.6 + o * 8, T = [[-14, -29], [-10, -25.4], [-6, -26.6], [-3, -23.4], [1, -24.6], [5, -22.6], [9, -25], [13, -24.4], [19, -29.4]], D = T.slice(1, -1).map((q, i) => [q[0] + (i % 2 ? 1 : -0.6), q[1] + g + (i % 2 ? 0.4 : 3.4)]).reverse();
      f.shape([...T.map(q => [q[0], q[1] - 1, 'c']), ...D.map(q => [q[0], q[1], 'c'])], { raw: 1, mat: 'mDark', lvl: 1, sep: 9 }); if (o > 0.4) f.shape([[-4, -20 + o * 4], [5, -22 + o * 4], [12, -20 + o * 3], [5, -17 + o * 5]], { mat: 'mCap', on: 'mDark', lvl: 3, sep: 0 });
      for (const [a, b, h] of [[-9, -25.6, 3.4], [-1, -23.6, 3], [6.6, -23.6, 3], [14, -25.4, 3.4]]) f.shape([[a - 1.5, b - 0.8], [a + 0.4, b + h], [a + 1.7, b - 0.8]], { raw: 1, mat: 'mSpot', on: 'mDark', lvl: 5, sep: 0 });
      f.line([[-14, -30], [-16.4, -33]], { mat: 'mStem', on: 'mStem', dv: -1.6 }); f.line([[19, -30], [21, -32.4]], { mat: 'mStem', on: 'mStem', dv: -1.6 }); });
    f.pop();
    /* 手前の腕。手招きする */
    { const a = [[-19, -30 + y], [-31, -22 + y], [p.nh[0], p.nh[1] + y], 0]; part('手前の腕', () => arm(...a)); if (p.nh[1] < -26) part('手前の手', () => arm(...a, 1)); }

    /* 傘 */
    f.push().move(1 + p.hx, -51 + y + p.hy).turn(p.tilt + w * 0.02).size(1 + p.sq * 0.04, 1 - p.sq * 0.05);
    const n = 7, R0 = 43, tip = [-10, -43], P = [], edge = []; for (let i = 0; i <= n; i++) { const a = PI * (1 - i / n); edge.push([C(a) * R0 + 1, 2 + S(a) * 10 - (Math.abs(C(a)) > 0.9 ? 1 : 0)]); }
    /* 傘の裏のひだ。縁の下からのぞく */
    part('傘の裏', () => f.ell(1, 4, 37, 9, { mat: 'mStemB', lvl: 2, sep: 9, tex: (X, Y) => { const q = Math.atan2(Y + 14, X) * 13; return S(q * 2) > 0 ? -1 : 0.4; } }));
    part('傘', () => {
      /* 縁: 骨の先が尖り、骨と骨のあいだは弓なりに引っこむ */
      for (let i = 0; i <= n; i++) { P.push([...edge[i], 'c']); if (i < n) P.push([(edge[i][0] + edge[i + 1][0]) / 2, (edge[i][1] + edge[i + 1][1]) / 2 - 4]); }
      P.push([44, -12], [35, -27], [17, -39], [-3, -43.5], [-24, -39], [-39, -26], [-43, -12]);
      f.shape(P, { mat: 'mCap', form: 'sphere', sep: 9, cast: 5, castA: 1.6, bias: -0.5, max: 6.7, refl: ['mCap', -0.62, 3], tex: (X, Y, u, v, l) => { const a = Math.atan2(Y - tip[1], (X - tip[0]) * 0.55) * 15 + 90, i = Math.floor(a), r = Math.hypot((X - tip[0]) * 0.55, Y - tip[1]), h = hash(i, Math.floor((r + hash(i, 1) * 9) / 9)); return h > 0.8 ? 1.1 : h < 0.26 ? -1.2 : 0; } });
      /* 骨。溝を彫り、その左に布の張りを少し戻す */
      for (let i = 1; i < n; i++) { const e = edge[i], q = [(tip[0] + e[0]) / 2 + (e[0] - tip[0]) * 0.17, (tip[1] + e[1]) / 2 - 5]; f.line([[tip[0] + (e[0] - tip[0]) * 0.16, tip[1] + 5], q, [e[0], e[1] - 1]], { mat: 'mCap', on: 'mCap', dv: -1.3, w: 1.6 }); }
      /* 白い斑。盛り上がりなので、右下に影を付ける */
      /* いぼ。剥がれかけた皮なので、形をそろえず、欠けさせ、割れ目を入れる */
      for (const [a, b, r, q] of [[-25, -22, 5.6, 0.8], [-17, -17, 2.4, 0.8], [0, -30, 6, 0.6], [10, -31, 2.2, 0.6], [20, -20, 5, 0.86], [14, -14, 2, 0.8], [-8, -10, 5, 0.76], [2, -8, 2.2, 0.8], [13, -3, 3.4, 0.8], [-35, -8, 2.8, 1.3], [-27, -5, 2, 0.8], [36, -10, 2.4, 1.4], [-14, -36, 2.6, 0.6], [-20, -31, 1.8, 0.7], [-4, -19, 1.8, 0.7], [27, -10, 1.8, 0.9], [-18, 0, 2, 0.8]]) {
        const P2 = n => { const O = []; for (let i = 0; i < 7; i++) { const t = i / 7 * PI * 2, k = 0.78 + hash(a + i, b) * 0.44; O.push([a + n + C(t) * r * k, b + n * 1.2 + S(t) * r * q * k]); } return O; };
        f.shape(P2(1), { mat: 'mCap', on: 'mCap', sep: 0, dv: -1.8 }); f.shape(P2(0), { mat: 'mSpot', on: 'mCap', form: r > 3 ? 'sphere' : 'flat', lvl: r > 3 ? undefined : a > 12 ? 3 : 5, sep: 0, bias: a > 15 ? -1.3 : -0.6, max: 6.6, grain: 2 }); }
      /* 破れ目 */
      f.shape([[26, 5], [22, -5], [27, -3], [30, -12], [33, 1]], { raw: 1, mat: 'mDark', on: ['mCap', 'mSpot'], lvl: 1, sep: 0 });
      f.tube([[tip[0] + 1, tip[1] + 2, 3.2], [tip[0] - 1, tip[1] - 5, 2.3], [tip[0] - 3, tip[1] - 11, 1.2]], { mat: 'mSpot', sep: 9, self: 0, bias: -0.4, max: 5.6 });
    });
    f.pop(); part.go(); f.pop();
  }
  const base = { x: 0, jy: 0, y: 0, hx: 0, hy: 0, tilt: -0.1, sq: 0, open: 0, eye: 0, lag: 0, nf: [-10, 0], ff: [12, -3], nh: [-37, -31], fh: [33, -16] }, ST = ['eye'], idle = [];
  for (let j = 0; j < 24; j++) { const i = Math.floor(j / 1.5), t = j / 24 * PI * 2; idle.push({ d: 63, p: { y: S(t) > 0.2 ? 0 : 1, hy: S(t - 0.8) > 0 ? 0 : 1, hx: S(t) * 0.8, tilt: -0.1 + S(t - 0.5) * 0.03, sq: S(t - 0.4) * 0.6, lag: t, nh: [-37 + S(t * 2) * 2.4, -31 - Math.max(0, C(t * 2)) * 2.4], eye: i === 11 ? 1 : 0 } }); }
  const home = l => Object.assign({}, base, { lag: l });
  /* 攻撃: 傘のふちまで沈み、高く跳び、傘のてっぺんから落ちて頭突きする。はずんで、両手を広げて踏みとどまる */
  const attack = SL.keys(base, [
    { t: 0 }, { t: 120, e: 'o', p: { y: -1, sq: -0.8, nh: [-37, -36], fh: [33, -26] } }, { t: 300, e: 'o', p: { x: -4, y: 5, sq: 2, hy: -1, tilt: -0.2, nh: [-31, -9], fh: [29, -7], lag: 1 } }, { t: 430, e: 'io', p: { x: -7, sq: 2.5, y: 6 } },
    { t: 466, e: 'l', p: { x: -3, jy: -8, y: 0, sq: -2.4, tilt: -0.06, nh: [-38, -20], fh: [34, -18], nf: [-11, 3], ff: [11, 1] } }, { t: 560, e: 'o', p: { x: 8, jy: -21, sq: -1.6, hy: -2, tilt: 0.1, nh: [-37, -40], fh: [33, -38], nf: [-12, 0], ff: [10, -2], open: 1 } }, { t: 634, e: 'i', p: { x: 17, jy: -12, tilt: 0.22, hx: 3, hy: 0, sq: -0.6 } },
    { t: 699, e: 'l', p: { x: 21, jy: 0, y: 5, tilt: 0.24, hx: 3, sq: 2.6, open: 0, nf: [-12, 0], ff: [14, -3], nh: [-40, -24], fh: [36, -20], lag: 3 } }, { t: 760, e: 'o', p: { y: 1, sq: -1, tilt: 0.14, jy: -2 } }, { t: 820, e: 'i', p: { y: 3, sq: 1.2, jy: 0 } }, { t: 920, e: 'o', p: { y: 1, sq: 0, tilt: 0.1, hx: 2, nh: [-38, -20], fh: [34, -16] } },
    { t: 1060, e: 'o', p: { x: 8, jy: -6, y: 0, tilt: -0.04, hx: 0, hy: 0, sq: -0.8, nh: [-36, -26], fh: [33, -22], lag: 4 } }, { t: 1150, e: 'i', p: { x: 2, jy: 0, y: 3, sq: 1.2, nf: [-10, 0], ff: [12, -3] } }, { t: 1300, e: 'o', p: home(6.28) }
  ], 30, ST);
  const hurt = SL.keys(base, [
    { t: 0, p: { eye: 2 } }, { t: 66, e: 'o', p: { x: -8, tilt: -0.34, hx: -5, hy: 1, sq: -1.6, open: 0.9, nh: [-40, -36], fh: [30, -36], nf: [-7, -3] } }, { t: 180, e: 'o', p: { x: -12, tilt: -0.2, hx: -3, sq: 0, nf: [-10, 0] } },
    { t: 320, e: 'io', p: { x: -11, y: 5, tilt: 0.08, hx: 0, hy: 0, sq: 1.8, open: 0, eye: 1, nh: [-34, -11], fh: [32, -9] } }, { t: 460, e: 'io', p: { x: -5, y: 0, tilt: -0.12, sq: -0.6, eye: 0 } }, { t: 600, e: 'io', p: home(3) }
  ], 30, ST);
  /* 移動: 着いた足は後ろへ流れ、上げた足は前へ戻る。step は一巡りで進む点の数 */
  const walk = SL.gait(12, 47, (u, t, g) => ({ y: -Math.abs(S(t)) * 2.4 + 1, hy: S(t * 2 - 0.8) * 0.9, hx: S(t) * 1, tilt: -0.04 + S(t) * 0.07, sq: S(t * 2) * 0.7, lag: t, nf: g(-10, 0, u, 6.5, 6), ff: g(12, -3, u + 0.5, 6.5, 6), nh: [-37 - S(t) * 5, -31 + C(t) * 2], fh: [33 + S(t) * 4, -16 - C(t) * 2] }));
  SL.chars = SL.chars || {}; SL.chars.kasa = { w: 106, h: 114, ox: OX, oy: OY, z: ZM, draw, base, step: 22.4, anims: { idle, walk, attack, hurt } };
})(typeof window !== 'undefined' ? window : globalThis);

/* === art/kama.js === */
/* 敵「湯沸かし番」。歩く大釜。焚き口が口、のぞき窓が目。
   大きな丸は 胴 の一つだけ。鋳物なので光らせず、広い面をくすんだ青灰で塗り、銅の部品と火だけを暖かくする。
   いちばん手前は焚き口の扉。注ぎ口は左、顔は右下を向く。 */
(function (G) {
  'use strict';
  /* 全体の縮尺。ふつうの敵はボスの半分ほどの点の数にする */
  const ZM = 0.74, OX = 61, OY = 79;
  const SL = G.SL, S = Math.sin, C = Math.cos, PI = Math.PI, K = SL.key('kam');
  const NEAR = {
    0: ['mnnn..........', 'KKoonnnn......', 'KKKKKoonnnn...', 'KppKKKKKoonnn.', '.KpwpKKKKKKoon', '.mKpwwKKwppKKm', '..mKKpppppKKm.', '...mmKKKKKmm..', '.....mmmmm....'],
    1: ['..............', 'mnnn..........', 'KKoonnnn......', 'ccKKKoonnnn...', 'bcccKKKKKonnn.', '.bccccccKKKKKm', '..mbbbbbbbbbm.', '...mmmmmmmmm..', '..............'],
    2: ['.mnnnnnnn.....', 'mKKKKKKKKnn...', 'KppwwwppKKKnn.', 'KpwWWWwwpppKKm', 'KpwWKKWWwwppKm', '.KpwWWWwwppKm.', '..KKpppppKKm..', '...mKKKKKmm...', '.....mmmm.....']
  };
  const FAR = {
    0: ['......nm', '...nnoKK', '.noKKKKK', 'mKKKKppK', 'KKwKwpKm', 'KppppKm.', '.mKKKm..'],
    1: ['........', '......nm', '...nnoKK', '.noKKKcc', 'mKKKcccb', '.mbbbbm.', '..mmm...'],
    2: ['...nnnnm', '.nKKKKKK', 'mKKpwwpK', 'KppwWWwK', 'KpwWKWwK', '.KpwwpKm', '..mKKm..']
  };
  /* 被弾は見開かず、まぶたはそのままで白目をむく */
  NEAR[2] = NEAR[0].map(r => r.replace(/p/g, 'W')); FAR[2] = FAR[0].map(r => r.replace(/p/g, 'W'));
  const RF = ['oRefl', -0.42, 3], hash = (a, b) => { const q = S(a * 91.7 + b * 47.3) * 43758.5; return q - Math.floor(q); };
  /* 鋳物の肌。槌の跡と、上から垂れた煤の筋 */
  const cast = (X, Y, u, v, l) => { const i = Math.floor((X + 100) / 2.6), h = hash(i, 3), t = Y + 70 - h * 46; return h > 0.62 && t > 0 && t < 13 ? -1.2 : 0; };

  /* 奥から手前へ。焚き口は口なので、どの脚よりも手前。その前に来てよいのは手前の腕だけ */
  const Z = { 奥の脚: 10, 奥の腕: 20, 煙突: 30, 注ぎ口: 40, 釣り手の奥: 45, 胴: 50, 蓋: 60, 釣り手: 70, 手前の脚: 80, 目: 90, 焚き口: 100, 手前の腕: 110 };
  function draw(f, p) {
    p = Object.assign({}, base, p); f.grain = 1.35; f.soft = 1; f.push().move(OX + p.x * ZM, OY + p.jy * ZM).size(ZM, ZM); const y = p.y, o = p.open, part = SL.stack(f, Z);
    const iron = o => Object.assign({ mat: 'oIron', sep: 9, bias: -0.6, max: 6.7, refl: RF }, o), cop = o => Object.assign({ mat: 'oCop', sep: 9, bias: -0.65, max: 6.4 }, o);
    /* 脚。鋳物の短い脚と、丸い銅の靴 */
    const leg = (a, q, far) => { f.tube([[a[0], a[1] + y, 6.6], [(a[0] + q[0]) / 2 + a[2], (a[1] + y + q[1]) / 2 - 2, 5.2], [q[0], q[1] - 6, 4.6]], far ? { mat: 'oDull', sep: 9, bias: -0.6 } : iron()); for (const [d, l] of [[-9, 0], [10, 0], [1, 3]]) f.tube([[q[0] + d * 0.2, q[1] - 6, 4.4], [q[0] + d * 0.7, q[1] - 3.4 + l * 0.5, 3.4], [q[0] + d * 1.2, q[1] + 0.6 + l, 0.6]], cop({ bias: far ? -1.7 : -0.6 })); f.tube([[q[0] - 5.4, q[1] - 8.6, 2.4], [q[0] + 5.4, q[1] - 8.6, 2.4]], cop({ self: 0, bias: far ? -1.9 : -0.9 })); };
    part('奥の脚', () => { leg([18, -14, 1], p.ff, 1); leg([-1, -12, 0], p.mf, 1); });
    /* 腕。蛇腹の管に、丸い肘と三本指 */
    const arm = (s, e, h, far) => {
      f.ell(s[0], s[1], 7, 6.6, cop({ sep: 9, cast: 3, bias: far ? -1.7 : -0.8 })); f.ell(s[0] + 0.6, s[1] + 0.6, 3.4, 3.2, { mat: 'oIron', sep: 9, bias: far ? -1.6 : -0.6 });
      const M = far ? { mat: 'oDull', sep: 9, bias: -0.4 } : iron(); f.tube([[s[0], s[1], 3.6], [e[0], e[1], 3.4], [h[0], h[1], 3.8]], Object.assign({}, M, { self: 0, tex: (X, Y, u) => ((u * 12) % 1 < 0.36 ? -1.8 : 0.4) })); f.ell(e[0], e[1], 4.2, 4.2, cop({ bias: far ? -1.6 : -0.7 })); f.dot(e[0], e[1], { mat: 'oCop', lvl: 1 });
      const a = Math.atan2(h[1] - e[1], h[0] - e[0]); for (const d of [-1, -0.15, 0.8]) f.tube([[h[0] + C(a + d) * 3, h[1] + S(a + d) * 3, 2.6], [h[0] + C(a + d * 1.1) * 9, h[1] + S(a + d * 1.1) * 9, 2.4], [h[0] + C(a + d * 0.45) * 17, h[1] + S(a + d * 0.45) * 17, 0.5]], M); f.shape([[h[0] - 5, h[1] - 3], [h[0], h[1] - 5.4], [h[0] + 5, h[1] - 2.6], [h[0] + 4.4, h[1] + 3.4], [h[0] - 0.6, h[1] + 5.4], [h[0] - 5, h[1] + 3]], cop({ form: 'sphere', sep: 9, bias: far ? -1.7 : -0.6 })); };
    part('奥の腕', () => arm([27, -42 + y], [40, -36 + y], [p.fh[0], p.fh[1] + y], 1));
    f.push().move(0, y + p.hy).turn(p.tilt, 0, -14);
    part('煙突', () => { f.tube([[-16, -54, 6], [-20, -70, 5.6], [-25, -82, 5.6]], { mat: 'oDull', sep: 9, self: 0 }); f.tube([[-23, -76.6, 7], [-24.6, -80.6, 7]], cop({ self: 0 })); f.ell(-25.6, -84, 6.2, 2.8, { mat: 'oHole', lvl: 1, sep: 0 }); });
    /* 注ぎ口。胴の左から白鳥の首のように立ち上がる */
    part('注ぎ口', () => { f.tube([[-22, -28, 10], [-37, -31, 7.4], [-43, -46, 5.4], [-52, -57, 4.8]], iron({ self: 0 })); f.ell(-53.4, -59.4, 5, 3.2, cop()); f.ell(-53.8, -60, 2.8, 1.5, { mat: 'oHole', lvl: 1, sep: 0 }); });
    /* 胴。大きな丸ひとつ */
    part('胴', () => { f.shape([[-35, -32], [-32, -48], [-19, -61], [0, -65], [19, -61], [32, -48], [36, -32], [31, -16], [17, -6], [-1, -4], [-20, -8], [-32, -18]], iron({ form: 'sphere', bias: -0.7, tex: cast }));
      for (const q of [[[-14, -58], [-19, -36], [-14, -9]], [[24, -56], [28, -36], [24, -11]]]) { f.line(q.map(v => [v[0] + 1.4, v[1]]), { mat: 'oIron', on: 'oIron', dv: 1.4 }); f.line(q, { mat: 'oIron', on: 'oIron', dv: -2, w: 1.4 }); }
      for (const [a, b] of [[-23, -47], [-25, -37], [-24, -27], [-20, -17], [31, -46], [32, -34], [30, -23]]) { f.dot(a, b, { mat: 'oIron', lvl: 6 }); f.dot(a + 1, b + 1, { mat: 'oIron', lvl: 1 }); }
      for (const [a, b, h] of [[-29, -43, 11], [-10, -40, 9], [27, -47, 13], [-6, -14, 7], [33, -30, 8]]) f.shape([[a - 2.4, b], [a + 2.4, b - 0.6], [a + 1.4, b + h * 0.6], [a, b + h], [a - 1.2, b + h * 0.5]], { mat: 'oCop', on: 'oIron', lvl: 2.6, sep: 0, grain: 2.6 });
      /* 煤と緑青。地色の濃淡を大きく、少なく */
      for (const [a, b, r, q] of [[-25, -36, 4.6, 5.4], [-13, -52, 5, 2.4], [-24, -18, 5, 3.4], [22, -52, 4, 2.4]]) { f.ell(a, b, r, q, { mat: 'oIron', on: 'oIron', sep: 0, dv: -1 }); } for (const [a, b, r] of [[-25, -15, 3], [-20, -12, 2.2], [-29, -24, 1.8]]) f.ell(a, b, r * 1.3, r, { mat: 'oPat', on: 'oIron', sep: 0, lvl: 3 });
      /* 継ぎ目と肩の銅の帯。胴の丸みに沿って下へふくらむ */
      const T = [], n = 16; for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1; T.push([0.6 + u * 26.4, -53 + (1 - u * u) * 7, 2.7 - Math.pow(Math.abs(u), 6) * 1.4]); } f.tube(T, cop({ sep: 1.8, self: 0, tex: (X, Y, u) => (u > 0.72 ? -1.4 : u < 0.12 ? -0.8 : 0) })); for (let i = 1; i < n; i += 2) { const c = f.pt(T[i][0], T[i][1]); f.dots([[Math.round(c[0]), Math.round(c[1]), K.y], [Math.round(c[0]) + 1, Math.round(c[1]) + 1, K.m]]); } });
    f.push().move(p.lid * 0.3, -62 - Math.max(0, p.lid) * 1.3); part('蓋', () => { f.ell(0, 0, 20, 6.4, iron({ cast: 2, bias: -1 })); f.ell(0, -4, 16, 7, iron({ sep: 1.6, bias: -0.6, tex: X => ((X + 60) % 8 < 1.4 ? -1.5 : 0) })); f.tube([[-3.6, -10, 1.8], [0, -15, 2.2], [3.6, -10, 1.8]], cop()); }); f.pop();
    part('釣り手の奥', () => f.tube([[24, -56, 2.2], [24, -76, 2.2], [14, -86, 2.2]], { mat: 'oDull', sep: 9, self: 0, bias: -0.4 }));
    part('釣り手', () => { f.tube([[-20, -57, 2.4], [-19, -76, 2.4], [-7, -87, 2.4], [10, -87, 2.2]], { mat: 'oDull', sep: 9, self: 0, bias: 0.4 }); f.tube([[-8, -87, 3.8], [2, -88.4, 4.2], [12, -87, 3.8]], cop({ self: 0 })); });
    part('目', () => { f.stamp(NEAR[p.eye], -16, -48, K, { rim: 1 }); f.stamp(FAR[p.eye], 13, -47, K, { rim: 1 }); });
    /* 焚き口。枠 → 火 → 格子の歯 */
    f.push().move(8, -23); part('焚き口', () => { const h = 10.6 + o * 4.6; f.shape([[-19, 0], [-17, -h + 1.4], [-6, -h - 1], [10, -h - 0.8], [20, -h + 3], [22, 0], [19, h - 2.4], [7, h + 1], [-7, h + 1], [-17, h - 2.4]], cop({ form: 'round', r: 3, cast: 3, castA: 1.6, bias: -1.1, grain: 1.8 }));
      for (const [a, b] of [[-15.6, -h + 3], [-5, -h + 0.8], [6, -h + 0.8], [17.6, -h + 4.4], [-16, h - 4.4], [-5, h - 1], [7, h - 1], [18, h - 4.6]]) { f.dot(a, b, { mat: 'oCop', lvl: 7 }); f.dot(a + 1, b + 1, { mat: 'oCop', lvl: 0 }); f.dot(a + 1, b, { mat: 'oCop', lvl: 5 }); f.dot(a, b + 1, { mat: 'oCop', lvl: 3 }); }
      const g = h - 3; f.shape([[-14.6, 0], [-13.4, -g + 0.8], [-5, -g - 0.8], [9, -g - 0.6], [15.6, -g + 2], [17.4, 0], [14.6, g - 1.4], [6, g + 0.4], [-6, g + 0.4], [-13, g - 1.4]], { mat: 'oHole', lvl: 1, sep: 0 });
      const fl = (x, w, t, l) => f.shape([[x - w, g - 0.6], [x - w * 0.9, g - t * 0.45], [x + S(p.lag * 3 + x) * 2, g - t, 'c'], [x + w * 0.9, g - t * 0.4], [x + w, g - 0.6]], { mat: 'oFire', on: ['oHole', 'oFire'], lvl: l, sep: 0 }), z = 1 + S(p.lag * 4) * 0.12 + o * 0.5;
      fl(-8, 7, 9 * z, 2); fl(8.6, 7.4, 10 * z, 2); fl(0.4, 8, 12.4 * z, 3); fl(-7, 4, 5.6 * z, 4); fl(8, 4.4, 6 * z, 4); fl(0.8, 4.6, 7.6 * z, 5); fl(0.8, 2, 3.6 * z, 6);
      /* 縦の鉄格子。先のとがった棒が上下から噛み合う */
      for (let i = 0; i < 7; i++) { const x = -11.4 + i * 4.4; for (const q of [-1, 1]) { const y0 = q * (g + 0.8), L = (i % 2 ? 0.86 : 0.6) * g; f.shape([[x - 1.3, y0], [x + 1.3, y0], [x + 1.1, y0 - q * L * 0.6, 'c'], [x, y0 - q * L, 'c'], [x - 1.1, y0 - q * L * 0.6, 'c']], { raw: 1, on: ['oHole', 'oFire'], mat: 'oIron', lvl: q < 0 ? 5 : 3, sep: 0 }); } } });
    f.pop();
    f.pop();
    part('手前の脚', () => leg([-20, -15, -1], p.nf, 0));
    part('手前の腕', () => { const d = p.tilt * 34; arm([-27 + d, -40 + y - d * 0.7], [-38 + d * 0.7, -29 + y - d * 0.4], [p.nh[0], p.nh[1] + y], 0); }); /* 肩は胴の傾きについて動く。目の前へは出ない */
    part.go(); f.pop();
  }
  const base = { x: 0, jy: 0, y: 0, hy: 0, tilt: 0, open: 0, lid: 0, eye: 0, lag: 0, nf: [-21, 0], mf: [-1, -6], ff: [19, -4], nh: [-39, -17], fh: [46, -19] }, ST = ['eye'], idle = [];
  for (let j = 0; j < 24; j++) { const i = Math.floor(j / 1.5), t = j / 24 * PI * 2, b = S(t * 2); idle.push({ d: 60, p: { y: S(t) > 0 ? 0 : 1, tilt: S(t) * 0.025, lid: Math.max(0, b) * 1.8, lag: t, nh: [-39, -17 + S(t - 0.6)], fh: [46, -19 + S(t - 1)], eye: i === 9 ? 1 : 0 } }); }
  const home = l => Object.assign({}, base, { lag: l });
  /* 攻撃: 腕を高く掲げて反り、跳びこむ勢いで鉄の爪を打ち下ろす。ふたは着地で跳ね上がり、一拍遅れて落ちる */
  const attack = SL.keys(base, [
    { t: 0 }, { t: 110, e: 'o', p: { x: 2, y: 3, tilt: 0.06, fh: [48, -13] } }, { t: 290, e: 'o', p: { x: -5, y: 1, tilt: -0.18, fh: [49, -63], nh: [-42, -21], lid: 1, lag: 1.4 } }, { t: 480, e: 'io', p: { x: -9, y: 4, tilt: -0.25, fh: [45, -70], nh: [-43, -14], open: 0.3, lag: 2.4 } },
    { t: 520, e: 'l', p: { x: -1, jy: -6, y: 0, tilt: -0.1, fh: [54, -66], nf: [-16, -4], mf: [3, -9], ff: [24, -8] } }, { t: 566, e: 'l', p: { x: 10, jy: -9, tilt: 0.08, fh: [62, -50], open: 0.8, lid: 3 } }, { t: 599, e: 'l', p: { x: 17, jy: -3, tilt: 0.18, fh: [63, -26] } },
    { t: 632, e: 'l', p: { x: 20, jy: 0, y: 5, tilt: 0.24, fh: [59, -10], nh: [-38, -26], open: 1, nf: [-23, 0], mf: [-1, -6], ff: [21, -4], lid: 5, lag: 3 } }, { t: 680, e: 'o', p: { y: 3, tilt: 0.18, lid: 11, fh: [58, -14] } }, { t: 740, e: 'i', p: { y: 4, tilt: 0.21, lid: 0, fh: [58, -10] } }, { t: 780, e: 'o', p: { lid: 2.4 } }, { t: 820, e: 'i', p: { lid: 0 } }, { t: 900, e: 'io', p: { y: 3, tilt: 0.18, open: 0.4, nh: [-37, -16] } },
    { t: 1050, e: 'io', p: { x: 8, y: 0, tilt: 0.02, open: 0, fh: [48, -24], nh: [-34, -15], nf: [-17, -4], lag: 5 } }, { t: 1130, e: 'i', p: { x: 3, y: 2, nf: [-21, 0], lid: 1.6 } }, { t: 1270, e: 'o', p: home(6.283) }
  ], 30, ST);
  const hurt = SL.keys(base, [
    { t: 0, p: { eye: 2 } }, { t: 66, e: 'o', p: { x: -8, tilt: -0.24, lid: 10, open: 0.6, nh: [-41, -32], fh: [41, -46], ff: [18, -11] } }, { t: 190, e: 'i', p: { x: -12, tilt: -0.1, lid: 1, ff: [19, -4] } },
    { t: 320, e: 'io', p: { x: -11, y: 4, tilt: 0.1, lid: 0, open: 0, eye: 1, nh: [-33, -11], fh: [46, -14] } }, { t: 460, e: 'io', p: { x: -5, y: 0, tilt: -0.03, lid: 2, eye: 0 } }, { t: 600, e: 'io', p: home(6.283) }
  ], 30, ST);
  /* 移動: 着いた足は後ろへ流れ、上げた足は前へ戻る。step は一巡りで進む点の数 */
  const walk = SL.gait(12, 43, (u, t, g) => ({ y: S(t * 3) * 0.9, tilt: S(t) * 0.045, lid: Math.max(0, S(t * 3)) * 2.4, lag: t, nf: g(-21, 0, u, 6, 5), mf: g(-1, -6, u + 0.36, 6, 4), ff: g(19, -4, u + 0.68, 6, 5), nh: [-39 + S(t) * 3, -17 + S(t - 0.6) * 2], fh: [46 + S(t) * 3, -19 + S(t - 1) * 2] }));
  SL.chars = SL.chars || {}; SL.chars.kama = { w: 137, h: 91, ox: OX, oy: OY, z: ZM, draw, base, step: 20.6, anims: { idle, walk, attack, hurt } };
})(typeof window !== 'undefined' ? window : globalThis);

/* === art/akari.js === */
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
  /* 移動: 着いた足は後ろへ流れ、上げた足は前へ戻る。step は一巡りで進む点の数 */
  const walk = SL.gait(12, 54, (u, t, g) => ({ y: -Math.abs(S(t)) * 2 + 1, hy: S(t * 2 - 0.8) * 0.9, hx: 1.4, ear: S(t * 2 - 1.2) * 2.4, tilt: 0.05 + S(t) * 0.05, lag: t, lx: 9 + S(t) * 2.4, ly: -13 + S(t * 2) * 1.4, la: S(t - 0.7) * 0.16, nf: g(-7, 0, u, 6.5, 6), ff: g(11, -2, u + 0.5, 6.5, 6) }));
  SL.chars = SL.chars || {}; SL.chars.akari = { w: 137, h: 102, ox: OX, oy: OY, draw, base, step: 26, anims: { idle, walk, attack, hurt } };
})(typeof window !== 'undefined' ? window : globalThis);

/* === art/sokosarai.js === */
/* 敵「底さらい」。港の底で動き続ける、銅の潜水兜の機械。右下向きの斜め。
   大きな丸は兜ひとつ。丸窓の暗がりに二つの灯がともる。手前の腕は鉄の爪で、つかんで引き寄せる。 */
(function (G) {
  'use strict';
  const SL = G.SL, S = Math.sin, C = Math.cos, PI = Math.PI, K = SL.key('sok'), OX = 72, OY = 78, hash = SL.tx.hash;
  const Z = { 奥の足: 10, 奥の腕: 15, 管: 18, 体: 20, 手前の足: 30, 襟: 40, 兜: 50, 窓: 60, 手前の腕: 70 };
  const RF = ['soRefl', -0.4, 3], EYE = { 0: [['peee.', 'eWWee', 'eWWee', 'peee.'], ['.ee', 'eWe', 'eWe', '.ee']], 1: [['.....', '.....', 'peeep', '.ppp.'], ['...', '...', 'pee', '.pp']], 2: [['.peep', 'eWWWe', 'eW.We', 'eWWWe', 'peep.'], ['pe.', 'WWe', 'W.W', 'eWe', '.ep']] };
  function draw(f, p) {
    p = Object.assign({}, base, p); f.grain = 1; f.soft = 1; f.push().move(OX + p.x, OY + p.jy).turn(p.rock, p.rock > 0 ? 16 : -14, 0); /* rock は、つま先かかかとを軸に傾く角度 */ const y = p.y, part = SL.stack(f, Z), sw = S(p.lag);
    const cop = o => Object.assign({ mat: 'soCop', sep: 9, bias: -0.3, max: 6.3, refl: RF }, o), iron = o => Object.assign({ mat: 'soIron', sep: 9, bias: -0.1, max: 6.2 }, o);
    /* 鉛の靴。つま先が丸く、底が厚い */
    const boot = (q, far) => { const b = far ? -1 : -0.1, M = far ? 'soCopB' : 'soCop'; f.tube([[q[0] - 2, q[1] - 15 + y * 0.4, 5], [q[0] - 1, q[1] - 7, 4.6]], iron({ bias: b })); f.shape([[q[0] - 8, q[1] - 7], [q[0] - 2, q[1] - 10], [q[0] + 6, q[1] - 8], [q[0] + 11, q[1] - 3], [q[0] + 10, q[1]], [q[0] - 8, q[1]]], { mat: M, form: 'sphere', sep: 9, bias: -0.1, max: 6 }); f.shape([[q[0] - 9, q[1] - 2], [q[0] + 12, q[1] - 2], [q[0] + 12, q[1] + 2], [q[0] - 9, q[1] + 2]], iron({ form: 'cyly', bias: b })); };
    part('奥の足', () => boot(p.ff, 1)); part('手前の足', () => boot(p.nf, 0));
    part('奥の腕', () => f.tube([[14, -21 + y, 5], [23, -15 + y, 4], [24, -8 + y, 4.4]], iron({ bias: -0.8 })));
    /* 空気の管。背から垂れて、切れた先が跳ねる */
    part('管', () => f.tube([[-14, -30 + y, 3.4], [-25, -31 + y, 3.4], [-34, -21 + y * 0.6, 3.4], [-37, -8, 3.2], [-45, -4 + sw, 3], [-51, -10 + sw * 2, 3]], iron({ self: 9, tex: (X, Y, u) => ((u * 15) % 1 < 0.34 ? -1.8 : 0) })));
    part('体', () => { f.shape([[-16, -24 + y], [15, -25 + y], [18, -14 + y], [12, -7 + y], [-10, -6 + y], [-18, -13 + y]], iron({ form: 'sphere', bias: 0 })); f.tube([[-17, -12 + y, 2.2], [2, -9 + y, 2.4], [17, -13 + y, 2.2]], cop({ self: 0 })); f.shape([[2, -13 + y], [9, -13.6 + y], [9, -6 + y], [3, -5.6 + y]], cop({ bias: 0.2 })); });
    f.push().move(p.hx, y + p.hy).turn(p.tilt, 0, -22);
    part('襟', () => { f.ell(1, -22, 21, 6, cop({ bias: -0.2, cast: 3 })); for (let i = 0; i < 6; i++) { const a = PI * (0.08 + i * 0.168); f.dot(1 + C(a) * 18, -22 + S(a) * 4, { mat: 'soCop', lvl: 7 }); } });
    part('兜', () => {
      f.tube([[-6, -64, 2.4], [-5, -70, 2.2], [5, -71, 2.2], [7, -65, 2.4]], iron({ self: 0 })); f.shape([[-9, -60], [-7, -66], [7, -67], [10, -61]], cop({ form: 'cylx' }));
      f.ell(1, -42, 24, 21.5, cop({ form: 'sphere', cast: 4, castA: 1.4, tex: (X, Y) => { const h = hash(Math.floor((X + 200) / 7), Math.floor((Y + 200 + Math.floor((X + 200) / 7) * 3) / 6)); return h > 0.84 ? 0.9 : h < 0.14 ? -1 : 0; } }));
      f.line([[-17, -56], [-8, -61], [2, -62], [13, -59]], { mat: 'soCop', on: 'soCop', dv: -1.8 }); f.line([[-20, -30], [-10, -24.6], [2, -23]], { mat: 'soCop', on: 'soCop', dv: -1.6 });
      /* 緑青。縁のくぼみにたまる */
      for (const [a, b, r, q] of [[-19, -33, 3, 2], [-13, -27, 4, 1.8], [-3, -60, 3.4, 1.4], [18, -55, 2.4, 2]]) f.ell(a, b, r, q, { mat: 'soPat', on: 'soCop', lvl: 3, sep: 0, grain: 2 });
      /* 横の小窓 */
      f.ell(-16, -44, 5, 6.6, cop({ sep: 1.6, bias: 0.3 })); f.ell(-16.4, -44, 2.8, 4.2, { mat: 'soGlass', lvl: 1, sep: 1.6 }); f.dot(-17, -46, { mat: 'soGlass', lvl: 5 });
    });
    part('窓', () => { f.ell(9, -40, 14.6, 14, cop({ sep: 9, bias: 0.4, max: 6.8 })); f.ell(9.6, -39.6, 10.8, 10.4, { mat: 'soGlass', lvl: 1, sep: 9 }); f.ell(9, -35, 9, 5, { mat: 'soGlass', on: 'soGlass', lvl: 2, sep: 0 });
      for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2 + 0.3; f.dot(9 + C(a) * 12.8, -40 + S(a) * 12.2, { mat: 'soCop', lvl: 1 }); }
      const e = EYE[p.eye]; f.stamp(e[0], 3.4 + p.look, -42, K); f.stamp(e[1], 13.4 + p.look, -42.6, K); if (p.eye !== 1) { f.line([[2 + p.look, -45.4], [8.4 + p.look, -42.6]], { mat: 'soIron', lvl: 0, w: 1.8 }); f.line([[16.6 + p.look, -45], [12.4 + p.look, -42.6]], { mat: 'soIron', lvl: 0, w: 1.6 }); }
      f.line([[1.6, -44], [3.6, -47.4], [7, -49]], { mat: 'soGlass', on: 'soGlass', lvl: 6, w: 1.2 }); });
    f.pop();
    /* 手前の腕。伸び縮みする軸の先に、三本の爪 */
    part('手前の腕', () => { const s = [-17, -20 + y], h = [p.nh[0], p.nh[1] + y], a = Math.atan2(h[1] - s[1], h[0] - s[0]), n = [-S(a), C(a)], e = [(s[0] + h[0]) / 2 + n[0] * p.bend, (s[1] + h[1]) / 2 + n[1] * p.bend]; f.tube([[s[0], s[1], 5], [e[0], e[1], 3.4]], iron({})); f.tube([[e[0], e[1], 3], [h[0], h[1], 3]], iron({ bias: 0.3 })); f.ell(s[0], s[1], 5.6, 5.4, cop({ bias: 0.1 })); f.ell(e[0], e[1], 3.6, 3.6, cop({ bias: 0.3 }));
      const g = Math.atan2(h[1] - e[1], h[0] - e[0]); for (const d of [-1, 0.9, 0]) { const w = d * p.grab; f.tube([[h[0], h[1], 3], [h[0] + C(g + w) * 7, h[1] + S(g + w) * 7, 2.6], [h[0] + C(g + w * 0.35) * 13, h[1] + S(g + w * 0.35) * 13, 0.7]], iron({ sep: 1.6, bias: 0.4, max: 7 })); } f.ell(h[0], h[1], 4.4, 4.4, cop({ bias: 0.2 })); });
    part.go(); f.pop();
  }
  const base = { x: 0, jy: 0, y: 0, hx: 0, hy: 0, tilt: 0, look: 0, eye: 0, lag: 0, nh: [-29, -9], bend: 5, rock: 0, grab: 0.9, nf: [-9, 0], ff: [11, -3] }, ST = ['eye'], idle = [];
  for (let j = 0; j < 24; j++) { const i = Math.floor(j / 1.5), t = j / 24 * PI * 2; idle.push({ d: 67, p: { y: S(t) > 0.1 ? 0 : 1, tilt: S(t - 0.6) * 0.03, look: i > 8 && i < 13 ? -1 : 0, nh: [-29, -9 + (S(t - 1) > 0 ? 1 : 0)], grab: 0.9 + S(t * 2) * 0.12, lag: t, eye: i === 6 ? 1 : 0 } }); }
  const home = l => Object.assign({}, base, { lag: l });
  /* 攻撃: かかとへ重みを移して爪を後ろへ引き、前へ踏み鳴らして爪を伸ばしきる。挟んだら、体ごと引いて手もとへ引きずる */
  const attack = SL.keys(base, [
    { t: 0 }, { t: 120, e: 'o', p: { y: 2, rock: 0.03, nh: [-26, -8], look: 1 } }, { t: 320, e: 'o', p: { x: -5, y: 1, rock: -0.12, tilt: -0.08, nh: [-39, -28], bend: -5, grab: 1.4, ff: [12, -5], lag: 1 } }, { t: 510, e: 'io', p: { x: -8, y: 2, rock: -0.17, nh: [-42, -33], ff: [13, -6], lag: 1.8 } },
    { t: 545, e: 'l', p: { x: 0, rock: -0.06, nh: [-20, -12], bend: 3, tilt: 0.04 } }, { t: 599, e: 'l', p: { x: 11, y: 4, rock: 0.07, tilt: 0.1, nh: [16, -11], bend: 1, grab: 1.2, nf: [-6, -2], ff: [15, -3], lag: 3 } }, { t: 632, e: 'l', p: { x: 15, rock: 0.11, nh: [39, -15], bend: 0, nf: [-8, 0] } }, { t: 666, e: 'l', p: { x: 17, nh: [43, -16], grab: 0.9 } },
    { t: 699, e: 'l', p: { grab: 0.15, nh: [42, -15] } }, { t: 850, e: 'o', p: { x: 18, y: 3, rock: 0.09, lag: 3.6 } }, { t: 930, e: 'l', p: { x: 9, y: 1, rock: -0.08, tilt: -0.08, nh: [16, -10], bend: 5, ff: [12, -4], lag: 4.4 } }, { t: 1010, e: 'o', p: { x: 6, rock: -0.05, nh: [0, -8], bend: 7 } },
    { t: 1130, e: 'io', p: { x: 2, y: 2, rock: 0.02, tilt: 0.02, nh: [-20, -7], bend: 7, grab: 0.8, ff: [11, -3] } }, { t: 1300, e: 'io', p: home(6.28) }
  ], 30, ST);
  const hurt = SL.keys(base, [
    { t: 0, p: { eye: 2 } }, { t: 66, e: 'o', p: { x: -5, hx: -3, tilt: -0.18, rock: -0.12, nh: [-38, -23], grab: 1.5, ff: [12, -6] } }, { t: 190, e: 'o', p: { x: -11, tilt: -0.1, rock: -0.06 } }, { t: 330, e: 'io', p: { x: -11, y: 4, hx: 1, tilt: 0.1, rock: 0.05, nh: [-28, -6], eye: 1, ff: [11, -3] } },
    { t: 480, e: 'io', p: { x: -5, y: 0, rock: -0.03, tilt: -0.03, eye: 0 } }, { t: 640, e: 'io', p: home(3) }
  ], 30, ST);
  /* 移動: 着いた足は後ろへ流れ、上げた足は前へ戻る。step は一巡りで進む点の数 */
  const walk = SL.gait(12, 46, (u, t, g) => ({ y: -Math.abs(S(t)) * 1.8 + 1, tilt: S(t) * 0.07, lag: t, nh: [-29 - S(t) * 3, -9 + S(t * 2) * 1.4], grab: 0.9 + S(t) * 0.12, nf: g(-9, 0, u, 5.5, 5), ff: g(11, -3, u + 0.5, 5.5, 5) }));
  SL.chars = SL.chars || {}; SL.chars.sokosarai = { w: 151, h: 91, ox: OX, oy: OY, draw, base, step: 22, anims: { idle, walk, attack, hurt } };
})(typeof window !== 'undefined' ? window : globalThis);

/* === art/karakaburi.js === */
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
  /* 移動: 着いた足は後ろへ流れ、上げた足は前へ戻る。step は一巡りで進む点の数 */
  const walk = SL.gait(12, 50, (u, t, g) => ({ y: -Math.abs(S(t)) * 2 + 1, hy: S(t * 2 - 0.8) * 1.2, hx: 1, tilt: 0.05 + S(t) * 0.09, wing: 0.35 + S(t * 2) * 0.35, cap: Math.max(0, S(t * 2 - 0.6)) * 1.2, capr: S(t - 0.5) * 0.05, lag: t, nf: g(-9, 1, u, 6, 6), ff: g(11, -2, u + 0.5, 6, 6) }));
  SL.chars = SL.chars || {}; SL.chars.karakaburi = { w: 131, h: 108, ox: OX, oy: OY, draw, base, step: 24, anims: { idle, walk, attack, hurt } };
})(typeof window !== 'undefined' ? window : globalThis);

/* === art/michi.js === */
/* 敵「道しるべ」。分かれ道に立つ石の神。右下向きの斜め。
   大きな形は、頭の丸い石ひとつ。面は荒く欠けた石肌、しめ縄と紙垂を巻き、離れて浮く両手で殴る。 */
(function (G) {
  'use strict';
  const SL = G.SL, S = Math.sin, C = Math.cos, PI = Math.PI, K = SL.key('mic'), OX = 70, OY = 86, hash = SL.tx.hash;
  const NEAR = { 0: ['KKKKK.....', 'bKKKKKKK..', 'KyyyKKKyKK', 'WWyyKKKyyK', 'KyyyKKKyK.', '.KKKKKKK..'], 1: ['KKKKK.....', 'bccKKKKK..', 'bbcccccKKK', 'KKbbccccbK', '.KKKKKKKK.', '..........'] };
  const FAR = { 0: ['....KKK', '..KKKKb', '.KKKyyK', 'KyKKyWK', '.KKKyK.', '...KK..'], 1: ['....KKK', '..KKKcb', '.KKcccK', 'KbccbKK', '.KKKK..', '.......'] };
  NEAR[2] = NEAR[0].map(r => r.replace(/y/g, 'W')); FAR[2] = FAR[0].map(r => r.replace(/y/g, 'W'));
  const RF = ['stRefl', -0.4, 3], Z = { 奥の手: 5, 石: 20, 顔: 30, 縄: 40, 苔: 45, 目: 50, 手前の手: 60 };
  /* 石肌。大きな割れ面をまばらに置く */
  const rock = (X, Y) => { const j = Math.floor((Y + 300) / 6), h = hash(Math.floor((X + 300 + (j % 2) * 5) / 9), j); return h > 0.82 ? 1 : h < 0.2 ? -1 : 0; };
  function draw(f, p) {
    p = Object.assign({}, base, p); f.grain = 1.2; f.soft = 1; f.push().move(OX + p.x, OY + p.jy); const y = p.y, part = SL.stack(f, Z), sw = S(p.lag);
    const st = o => Object.assign({ mat: 'stRock', sep: 9, bias: -0.35, max: 6.2, refl: RF, tex: rock }, o);
    /* 浮く手。握った拳。指は四つの角ばった石 */
    const fist = (h, a, far) => { const M = far ? { mat: 'stRockB', bias: -0.2, refl: null } : { bias: -0.1 }; f.push().move(h[0], h[1] + y * 0.6).turn(a); f.shape([[-9, -8], [2, -10], [10, -6], [11, 4], [5, 9], [-7, 8], [-11, 1]], st(Object.assign({ form: 'sphere' }, M))); for (const [q, w] of [[-5.6, 4], [-0.6, 4.4], [4.4, 4]]) f.shape([[4, q - w * 0.5], [12, q - w * 0.5 + 0.4], [13, q + w * 0.5], [4, q + w * 0.5 + 0.6]], st(Object.assign({ form: 'sphere', sep: 1.5, tex: null }, M, { bias: far ? 0 : 0.2 }))); f.tube([[-1, 7, 3], [6, 8.4, 2.6]], st(Object.assign({ sep: 1.5, tex: null }, M)));
      f.tube([[-10, -7, 1.8], [-12.6, 0, 2], [-9, 8, 1.8]], { mat: 'stRope', sep: 9, self: 0, bias: far ? -1 : 0, tex: (X, Y, u) => ((u * 6) % 1 < 0.34 ? -1.8 : 0) }); f.pop(); };
    part('奥の手', () => fist(p.fh, p.fa, 1));
    f.push().move(0, y).turn(p.tilt, p.tilt > 0 ? 18 : -19, 0); /* 底の角を軸に傾く */
    part('石', () => { f.shape([[-20, 0], [-22, -20], [-21, -44], [-15, -58], [-2, -65], [11, -62], [20, -50], [22, -28], [21, -4], [12, 1], [-6, 2]], st({ form: 'sphere' }));
      /* 側面の厚み。左の面を一段暗い面で切る */
      f.shape([[-22, -2], [-24, -22], [-22, -44], [-15, -58], [-13, -44], [-15, -20], [-13, 1]], st({ on: 'stRock', form: 'flat', sep: 0, dv: 0, bias: -0.8 }));
      f.line([[-14, -56], [-12.6, -44], [-14.6, -20], [-12.6, 0]], { mat: 'stRock', on: 'stRock', dv: 1.6, w: 1.2 });
      /* 欠けと割れ目 */
      f.shape([[14, -61], [22, -58], [21, -46], [17, -50]], { raw: 1, mat: 'stRock', on: 'stRock', lvl: 2, sep: 0 }); f.line([[18, -46], [13, -42], [15, -36], [11, -33]], { mat: 'stRock', on: 'stRock', dv: -2.2 }); f.line([[-9, -4], [-5, -9], [-7, -13]], { mat: 'stRock', on: 'stRock', dv: -2.2 }); });
    part('顔', () => { const o = p.open; f.ell(5, -42, 14, 6, { mat: 'stRock', on: 'stRock', sep: 0, dv: -1.6 });
      /* 眉の庇と鼻。石から彫り出した厚い稜 */
      f.shape([[-11, -47], [-9, -53], [1, -50], [6, -46], [11, -51], [18, -52], [18.6, -46], [10, -43.6], [6, -41], [1, -43.6]], st({ form: 'round', r: 4, sep: 9, cast: 3, castA: 1.4, bias: 0.3, tex: null })); f.shape([[4, -45], [8.6, -45], [12, -33], [8, -30.6], [2, -32]], st({ form: 'sphere', sep: 1.6, cast: 3, castA: 1.4, bias: 0.3, tex: null }));
      f.shape([[-4, -27, 'c'], [6, -27.6], [17, -28, 'c'], [15, -24 + o * 6], [6, -22.6 + o * 7], [-2, -23.4 + o * 5]], { raw: 1, mat: o > 0.3 ? 'stEye' : 'stRock', lvl: 1, sep: 9 }); for (const a of [-1, 4.4, 9.6, 14]) f.shape([[a - 1.8, -28], [a - 1.6, -24.8], [a + 1.6, -24.8], [a + 1.8, -28]], { raw: 1, mat: 'stRock', lvl: 5, sep: 0 }); });
    part('目', () => { f.stamp(NEAR[p.eye], -7, -44, K); f.stamp(FAR[p.eye], 11, -44.6, K); });
    part('縄', () => { f.tube([[-23, -17, 3], [-12, -13.4, 3.8], [4, -12, 4.2], [22, -16, 3]], { mat: 'stRope', sep: 9, self: 0, cast: 4, castA: 1.6, bias: -0.1, max: 6.4, tex: (X, Y, u, v) => { const q = (u * 11 + v * 0.45 + 9) % 1; return q < 0.26 ? -2 : q < 0.55 ? 0.8 : 0; } });
      for (const [a, b, k] of [[-14, -10, 0], [1, -8.4, 1], [15, -10.6, 2]]) { const d = S(p.lag - 0.8 - k * 0.5) * 0.8 * p.amp; f.shape([[a - 2, b, 'c'], [a + 2.6, b, 'c'], [a + 2.6 + d * 0.5, b + 4, 'c'], [a + 5 + d, b + 4, 'c'], [a + 5 + d, b + 9, 'c'], [a + 1 + d, b + 9, 'c'], [a + 1 + d * 0.5, b + 5, 'c'], [a - 2, b + 5, 'c']], { raw: 1, mat: 'stPaper', lvl: k === 2 ? 3 : 5, sep: 9 }); } });
    part('苔', () => { f.shape([[-19, -49], [-15, -59], [-3, -66.4], [9, -64], [14, -58], [9, -59], [6, -55], [1, -60], [-4, -56], [-8, -59], [-12, -51], [-15, -53]], { mat: 'stMoss', form: 'round', r: 5, sep: 9, cast: 2, castA: 1.2, bias: 0.1, max: 6.4, grain: 2, tex: (X, Y) => (hash(Math.floor(X / 3), Math.floor(Y / 2)) > 0.7 ? 1 : 0) }); for (const [a, b, r, q] of [[-18, -3, 6, 3], [9, 0, 7, 2.4], [18, -7, 3, 4], [-19, -30, 2.4, 4]]) f.ell(a, b, r, q, { mat: 'stMoss', on: 'stRock', sep: 0, bias: -0.2, grain: 2.4 });
      f.line([[1, -64], [1.4 + sw * 0.5, -70], [-2 + sw, -73]], { mat: 'stMoss', lvl: 5, w: 1.4 }); f.ell(3 + sw, -73, 2.4, 1.6, { mat: 'stMoss', lvl: 6, sep: 9 }); });
    f.pop();
    part('手前の手', () => fist(p.nh, p.na, 0)); part.go(); f.pop();
  }
  const base = { x: 0, jy: 0, y: 0, tilt: 0, open: 0, eye: 0, lag: 0, amp: 1, nh: [-30, -22], na: 0.25, fh: [28, -30], fa: 0.1 }, ST = ['eye'], idle = [];
  for (let j = 0; j < 24; j++) { const i = Math.floor(j / 1.5), t = j / 24 * PI * 2; idle.push({ d: 67, p: { nh: [-30 + S(t - 0.5), -22 + Math.round(S(t) * 1.8)], fh: [28, -30 + Math.round(S(t - 1.6) * 1.6)], na: 0.25 + S(t - 0.6) * 0.06, lag: t, eye: i === 11 ? 1 : 0 } }); }
  const home = l => Object.assign({}, base, { lag: l });
  /* 攻撃: 石ごと後ろへ傾いて手前の拳を高く引き、底の角で踏みきって跳ぶ。石が地面を打つ勢いで拳を打ち出し、奥の手は後ろへ引く */
  const attack = SL.keys(base, [
    { t: 0 }, { t: 120, e: 'o', p: { tilt: 0.04, nh: [-27, -18], fh: [28, -26] } }, { t: 320, e: 'o', p: { x: -4, tilt: -0.17, nh: [-42, -39], na: -0.25, fh: [27, -38], open: 0.2, amp: 2, lag: 1 } }, { t: 480, e: 'io', p: { x: -6, tilt: -0.22, nh: [-46, -44], na: -0.35, lag: 1.8 } },
    { t: 510, e: 'l', p: { x: -2, jy: -4, tilt: -0.12, nh: [-36, -24] } }, { t: 545, e: 'l', p: { x: 5, jy: -8, tilt: 0, nh: [-10, -6], na: 0.1, open: 0.9 } }, { t: 580, e: 'l', p: { x: 11, jy: -4, tilt: 0.08, nh: [22, -5], fh: [22, -26] } }, { t: 624, e: 'l', p: { x: 15, jy: 0, tilt: 0.14, nh: [42, -15], na: 0.05, open: 1, amp: 4, fh: [17, -24], lag: 3 } },
    { t: 666, e: 'l', p: { x: 16, tilt: 0.17, nh: [45, -15] } }, { t: 720, e: 'o', p: { tilt: 0.11, nh: [42, -16] } }, { t: 850, e: 'io', p: { x: 17, tilt: 0.13, nh: [42, -14], amp: 2 } }, { t: 1000, e: 'io', p: { x: 10, jy: -3, tilt: -0.06, open: 0, nh: [6, -8], na: 0.3, fh: [27, -28], lag: 4 } }, { t: 1090, e: 'i', p: { x: 5, jy: 0, tilt: 0.04, nh: [-14, -10], amp: 2.4 } }, { t: 1180, e: 'io', p: { x: 1, tilt: -0.02, nh: [-28, -17], amp: 1.6 } }, { t: 1330, e: 'io', p: home(6.28) }
  ], 30, ST);
  const hurt = SL.keys(base, [
    { t: 0, p: { eye: 2 } }, { t: 66, e: 'o', p: { x: -3, tilt: -0.2, open: 0.9, nh: [-39, -36], fh: [25, -43], amp: 4 } }, { t: 200, e: 'i', p: { x: -9, tilt: 0.03, nh: [-36, -24], fh: [26, -34] } }, { t: 290, e: 'o', p: { x: -10, tilt: -0.07, open: 0, amp: 2.4 } }, { t: 390, e: 'i', p: { tilt: 0.03, nh: [-31, -12], fh: [27, -20], eye: 1, amp: 1.8 } }, { t: 520, e: 'io', p: { x: -4, tilt: 0, eye: 0 } }, { t: 660, e: 'io', p: home(3) }
  ], 30, ST);
  /* 移動: 着いた足は後ろへ流れ、上げた足は前へ戻る。step は一巡りで進む点の数 */
  const walk = SL.gait(12, 63, (u, t, g) => ({ jy: -Math.abs(S(t)) * 2, tilt: S(t) * 0.13, lag: t, nh: [-30 - S(t) * 3, -22 + C(t) * 3], fh: [28 - S(t) * 3, -30 - C(t) * 3], na: 0.25 + S(t) * 0.2, fa: 0.1 - S(t) * 0.16 }));
  SL.chars = SL.chars || {}; SL.chars.michi = { w: 149, h: 92, ox: OX, oy: OY, draw, base, step: 30, anims: { idle, walk, attack, hurt } };
})(typeof window !== 'undefined' ? window : globalThis);

