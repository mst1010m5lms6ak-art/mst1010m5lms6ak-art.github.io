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
  SL.chars = SL.chars || {}; SL.chars.kama = { w: 137, h: 91, ox: OX, oy: OY, z: ZM, draw, base, anims: { idle, attack, hurt } };
})(typeof window !== 'undefined' ? window : globalThis);
