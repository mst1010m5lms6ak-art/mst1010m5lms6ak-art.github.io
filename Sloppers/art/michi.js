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
  SL.chars = SL.chars || {}; SL.chars.michi = { w: 149, h: 92, ox: OX, oy: OY, draw, base, anims: { idle, attack, hurt } };
})(typeof window !== 'undefined' ? window : globalThis);
