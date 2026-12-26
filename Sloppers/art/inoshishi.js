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
  SL.chars = SL.chars || {}; SL.chars.inoshishi = { w: 121, h: 78, ox: OX, oy: OY, z: ZM, draw, base, anims: { idle, attack, hurt } };
})(typeof window !== 'undefined' ? window : globalThis);
