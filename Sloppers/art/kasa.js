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
  SL.chars = SL.chars || {}; SL.chars.kasa = { w: 106, h: 114, ox: OX, oy: OY, z: ZM, draw, base, anims: { idle, attack, hurt } };
})(typeof window !== 'undefined' ? window : globalThis);
