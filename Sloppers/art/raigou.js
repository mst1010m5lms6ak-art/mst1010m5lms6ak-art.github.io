/* ボス「縄張り主ライゴウ」。群青のたてがみを持つ大獅子。腰を高く、頭を低く構えて右下へ迫る。
   金の体と青いたてがみの反対色で見せる。たてがみは後ろ・横・前の三層の毛束。
   重なりは 奥の脚 → 尾 → 胴 → 後ろ脚 → たてがみの後ろ → 前脚 → 下あご → 頭 → 目 → たてがみの前。 */
(function (G) {
  'use strict';
  /* 全体の縮尺。点の数をタコ（約7700点）にそろえる。頭は体より大きめの縮尺で描く */
  const ZM = 0.76;
  const SL = G.SL, S = Math.sin, C = Math.cos, PI = Math.PI, K = SL.key('rai'), T = SL.tx, RF = ['raRefl', -0.46, 3];
  const NEAR = {
    0: ['KKKK......', 'KyyyKKK...', 'KWyyKKyyKK', '.KyyKKyyK.', '..KKKKKK..'],
    1: ['..........', 'KKK.......', '.bKKKKK...', '..bbbKKKKK', '....bbbb..'],
    2: ['KKKK......', 'KWWKKKK...', 'KWWWKKWKKK', '.KWWWWWWK.', '..KKKKKK..']
  };
  const FAR = { 0: ['...KKK', '.KKKyK', 'KKyKyK', '.KyyK.', '..KK..'], 1: ['......', '...KKK', '.KKKbb', 'KKbb..', '......'], 2: ['...KKK', '.KKKWK', 'KKWKWK', '.KWWK.', '..KK..'] };
  const Z = { 奥の脚: 10, 尾: 20, 胴: 30, 後ろ脚: 40, たてがみの後ろ: 50, 前脚: 60, 首の毛: 70, 奥の耳: 75, 下あご: 80, 口の中: 85, 頭: 90, 牙: 95, 目: 100, 耳: 105, たてがみの前: 110 };

  function draw(f, p) {
    p = Object.assign({}, base, p); f.grain = 0.8; f.soft = 1; f.push().move(OX + p.x * ZM, OY + p.jy * ZM).size(ZM, ZM); const y = p.y, part = SL.stack(f, Z), br = p.br;
    const fur = o => Object.assign({ mat: 'raFur', sep: 9, self: 0, bias: -0.75, max: 6.6, refl: RF }, o);
    const paw = (x, yy, far, z) => { const m = far ? { mat: 'raBack', bias: -0.7, refl: null } : {}; for (const [a, b] of [[-7, 0], [8, 0.4], [-2, 2], [4, 2.2]]) { f.tube([[x + a * z, yy - 1.4 + b, 1.7], [x + a * z * 1.2 + 1, yy + 1 + b, 1.2], [x + a * z * 1.35 + 1.4, yy + 2.6 + b, 0.5]], { mat: 'raBone', sep: 9, bias: far ? -1.6 : -0.4 }); f.tube([[x + a * 0.4 * z, yy - 6, 3.8 * z], [x + a * z, yy - 2.4 + b, 3.3 * z]], fur(Object.assign({ sep: 9, bias: -0.5 }, m))); } };
    /* 奥の脚 */
    part('奥の脚', () => {
      const h = p.bf, e = p.ff, d = { mat: 'raBack', bias: -0.8, refl: null };
      f.tube([[-22, -42 + y, 13], [-14, -28 + y * 0.6, 8.6], [h[0] - 8, h[1] - 14, 5.4], [h[0], h[1] - 5, 5]], fur(d)); paw(h[0], h[1], 1, 0.9);
      f.tube([[26, -44 + y, 12], [34, -28 + y * 0.6, 8.6], [e[0] - 1, e[1] - 6, 6]], fur(Object.assign({ tex: T.sinew(0.9) }, d))); paw(e[0], e[1], 1, 0.95);
    });
    /* 尾。先に群青の房 */
    part('尾', () => { const w = i => S(p.lag - i * 0.9) * p.amp, P = [[-52, -50 + y, 4.4], [-66, -52 + y, 3.8], [-78, -62 + w(1), 3.2], [-80, -76 + w(2) * 1.6, 2.8], [-72, -86 + w(3) * 2, 2.4]]; for (const [a, b, r, m] of [[-20, -16, 4, 1], [2, -20, 4.4, 2], [12, -10, 3.6, 3], [-8, -24, 3.6, 4]]) f.tube([[-73 + w(3) * 0.6, -84 + w(3) * 2, r], [-70 + a * 0.5 + w(4), -88 + b * 0.5 + w(4) * 2, r * 0.8], [-68 + a + w(5) * 1.5, -88 + b + w(5) * 2.4, 0.5]], { mat: 'raMane', sep: 1.4, bias: -0.4, max: 6.6, tex: T.strand(1, m) }); f.tube(P, fur({ self: 9 })); });
    /* 胴。背は腰から肩へ上がり、腹は引き締まる */
    part('胴', () => { f.shape([[-56, -46 + y], [-50, -60 + y], [-34, -67 + y], [-12, -64 + y - br], [12, -70 + y - br], [32, -60 + y], [38, -40 + y], [28, -24 + y], [8, -22 + y + br], [-14, -30 + y + br], [-36, -30 + y], [-50, -34 + y]], fur({ form: 'sphere', bias: -0.95, tex: T.fur(-0.1, 0.8) }));
      for (const [a, b] of [[-14, 0], [-8, 1.4], [-2, 3], [4, 4.6]]) { f.line([[a, -56 + b + y], [a - 4, -44 + b + y], [a - 1, -33 + b + y]], { mat: 'raFur', on: 'raFur', dv: -1.6, w: 1.8, taper: 1 }); f.line([[a + 2, -55 + b + y], [a - 2, -44 + b + y]], { mat: 'raFur', on: 'raFur', dv: 1.1, w: 1.4, taper: 1 }); }
      for (let i = 0; i < 6; i++) f.tube([[-24 + i * 7, -30 + y + i * 1.3, 3], [-26 + i * 7, -23 + y + i * 1.3, 0.5]], fur({ sep: 1.2, bias: -1.4 })); });
    /* 後ろ脚。腿は二つの筋、すねは細く後ろへ折れる */
    part('後ろ脚', () => { const h = p.hf; f.tube([[-46, -28 + y * 0.7, 9.4], [-54 + h[0] * 0.1 + 5, -17 + h[1] * 0.4, 6], [h[0] - 8, h[1] - 12, 5], [h[0] - 1, h[1] - 5, 5]], fur({ tex: T.sinew(1) })); paw(h[0], h[1], 0, 1);
      f.shape([[-62, -40 + y], [-58, -56 + y], [-44, -64 + y], [-28, -56 + y], [-22, -38 + y], [-30, -22 + y], [-46, -18 + y], [-58, -26 + y]], fur({ form: 'sphere', cast: 3, bias: -0.6, tex: T.fur(0.3, 0.8) }));
      f.tube([[-40, -58 + y, 8], [-28, -47 + y, 10], [-26, -33 + y, 9], [-34, -23 + y, 6]], fur({ sep: 1.6, bias: -0.75, tex: T.sinew(0.9, 0.7) })); });

    /* 頭の位置。首は肩から低く前へ */
    const hx = 46 + p.hx, hy = -52 + y + p.hy, sway = i => S(p.lag - 0.6 - i * 0.7) * p.amp;
    /* 毛束。中心から外へ向かい、先は後ろへなびく */
    const lock = (cx, cy, a, r0, l, w, mat, m, b) => { const g = (T.hash(m, 3) - 0.5), L = l * (1 + g * 0.24) * (1 + p.bris * 0.16), A = a + g * 0.2, n = [cx + C(A) * r0, cy + S(A) * r0], bend = 0.34 + sway(m) * 0.05, lo = v => Math.min(-p.jy - 3 + S(m * 2.1) * 2.4, v); f.tube([[n[0], n[1], w], [n[0] + C(A) * L * 0.42, lo(n[1] + S(A) * L * 0.42), w * 0.94], [n[0] + C(A) * L * 0.78 - bend * L * 0.3, lo(n[1] + S(A) * L * 0.78 + sway(m) * 0.8), w * 0.56], [n[0] + C(A) * L - bend * L * 0.75, lo(n[1] + S(A) * L + sway(m) * 1.4 + L * 0.08), 0.5]], { mat, sep: 1.6, bias: b, max: 6.6, tex: T.strand(1, m) }); };
    part('たてがみの後ろ', () => {
      for (let i = 0; i < 15; i++) lock(hx - 14, hy - 2, -PI * 1.62 + i * 0.21, 16, 34, 6.4, 'raManeB', i, -0.1);
      /* 背すじへ続く毛 */
      for (let i = 0; i < 6; i++) lock(-22 + i * 8, -62 + y - i * 1.4, -2.2 + i * 0.05, 0, 17 + i * 1.6, 5, 'raManeB', i + 40, 0);
      for (let i = 0; i < 13; i++) lock(hx - 12, hy - 1, -PI * 1.52 + i * 0.225, 13, 27, 6, 'raMane', i + 20, -0.9); });
    /* 手前の前脚。肩の丸み → 上腕の筋 → 前腕 → 大きな前足 */
    part('前脚', () => { const h = p.nf, e = [2 + h[0] * 0.1, -30 + y * 0.7]; f.tube([[e[0], e[1], 9.6], [e[0] * 0.5 + h[0] * 0.5 + 1, -17 + h[1] * 0.6, 7.6], [h[0], h[1] - 6, 6.4]], fur({ cast: 3, bias: -0.5, tex: T.sinew(1.1) })); f.tube([[e[0] - 7, e[1] + 2, 3.4], [e[0] - 13, e[1] + 9, 0.6]], fur({ sep: 1.4, bias: -1 })); paw(h[0], h[1], 0, 1.12);
      f.shape([[-14, -48 + y], [-8, -64 + y], [6, -68 + y], [18, -58 + y], [19, -40 + y], [10, -26 + y], [-4, -26 + y], [-13, -36 + y]], fur({ form: 'sphere', cast: 4, castA: 1.6, bias: -0.55, tex: T.fur(0.6, 0.8) })); f.line([[-6, -50 + y], [2, -40 + y], [3, -30 + y]], { mat: 'raFur', on: 'raFur', dv: -1.8, w: 2, taper: 1 }); });
    part('首の毛', () => { for (let i = 0; i < 9; i++) lock(hx - 16 + (i % 3) * 3, hy + 6 + (i % 2) * 3, 0.95 + i * 0.2, 6, 24 - (i % 3) * 3, 5.4, 'raMane', i + 60, -0.9); });

    f.push().move(hx - 1, hy).turn(p.tilt).size(1.1, 1.1); const snout = () => f.push().move(-1.6, 3.4).turn(0.08); const o = p.open, ear = (x, yy, a, far) => { f.push().move(x, yy).turn(a + p.ear); f.shape([[-6, 4], [-7, -4], [-2, -10], [4, -7], [6, 3]], fur({ mat: far ? 'raBack' : 'raFur', refl: null, bias: far ? -0.8 : -0.5 })); f.shape([[-3, 3], [-3.6, -2], [-1, -6], [2, -3], [3, 3]], { mat: 'raMeat', lvl: 1.4, sep: 0 }); f.pop(); };
    part('奥の耳', () => ear(13, -19, 0.55, 1));
    const jaw = () => f.push().turn(o * 0.6, -5, 5), J = (x, yy) => { const c = C(o * 0.6), s = S(o * 0.6); return [-5 + (x + 5) * c - (yy - 5) * s, 5 + (x + 5) * s + (yy - 5) * c]; }, fang = (a, b, h, w, l) => f.shape([[a - w, b], [a - w * 0.2, b + h * 0.6], [a + 0.5, b + h], [a + w, b]], { raw: 1, mat: 'raBone', lvl: l || 6, sep: 9 });
    part('下あご', () => { snout(); jaw(); f.shape([[-10, 3], [2, 7], [14, 8], [24, 7], [27, 11], [22, 16], [10, 18], [-4, 14]], fur({ form: 'sphere', bias: -0.8, min: 1, refl: null, tex: T.fur(0.2, 0.8) })); for (const [a, b, c, d] of [[2, 15, -2, 23], [9, 16, 7, 26], [16, 16, 17, 24]]) f.tube([[a, b, 3], [c, d, 0.5]], fur({ sep: 1.2, bias: -0.7 })); f.pop(); f.pop(); });
    part('口の中', () => { snout(); f.shape([[-7, 3], [8, 3], [20, 3], [28, 2], J(24, 8), J(13, 10), J(0, 8)], { mat: 'raMeat', form: 'flat', lvl: 1, sep: 0, raw: 1 }); if (o > 0.1) { jaw(); f.tube([[-1, 6, 3], [9, 6.6, 3.6], [18, 5.4, 2.8], [23, 7, 1]], { mat: 'raMeat', sep: 1.4, bias: -0.2, max: 5.4 }); fang(21.6, 8.4, -8.6, 2.1); fang(16.6, 8.6, -3, 1.4, 5); fang(12.4, 8.8, -3.4, 1.4, 5); fang(7, 8.4, -3, 1.4, 5); f.pop(); } f.pop(); });
    part('頭', () => {
      f.shape([[-17, -2], [-15, -13], [-5, -20], [8, -20.6], [19, -17], [25, -9.6], [23, -2], [14, 6], [2, 10], [-10, 9]], fur({ form: 'sphere', cast: 3, bias: -0.65, tex: T.fur(0.5, 0.8) }));
      snout();
      /* 鼻づら。鼻筋を明るく、口もとはふくらむ */
      f.shape([[3, -9], [12, -14], [22, -13], [30, -8], [33, -1], [30, 5], [20, 6.4], [9, 6], [2, 1]], fur({ form: 'sphere', sep: 1.2, bias: -0.35 }));
      f.shape([[10, -2], [18, -4], [28, -3], [32.6, 1], [30, 6], [21, 7.6], [11, 6.6]], fur({ form: 'sphere', sep: 1.4, bias: 0, refl: null })); for (const [a, b] of [[15, 1], [18, 3.4], [21, 0.8], [24.4, 3]]) f.dot(a, b, { mat: 'raFur', lvl: 2 });
      f.shape([[25, -10], [30, -9.4], [33.6, -5.4], [30.6, -2.6], [27, -4.4]], { mat: 'raMeat', form: 'sphere', sep: 9, bias: -1.2, max: 4 }); f.line([[28.6, -3], [27.4, 1.4]], { mat: 'raFur', lvl: 1 });
      f.line([[12, -13], [20, -11.6], [25, -9.6]], { mat: 'raFur', on: 'raFur', dv: 1.6, w: 1.8, taper: 1 }); for (const [a, b] of [[14, -9], [18, -8.4], [22, -7]]) f.line([[a, b], [a - 3, b + 3.4]], { mat: 'raFur', on: 'raFur', dv: -1.8 });
      f.line([[-9, 1], [-3, 5], [6, 6.4]], { mat: 'raFur', on: 'raFur', dv: -1.8 }); f.line([[-4, -16], [2, -8], [3, -1], [1, 4]], { mat: 'raMeat', on: 'raFur', lvl: 2 }); f.pop(); });
    part('牙', () => { snout(); fang(26, 5, 11, 2.3); fang(20.6, 6.2, 3.4, 1.5, 5); fang(16.4, 6.4, 3.8, 1.5, 5); fang(11.6, 5.8, 3.4, 1.5, 5); fang(31, 4, 5, 1.4, 5); f.pop(); });
    part('目', () => { f.shape([[12, -9], [15, -17], [21, -18], [25, -12], [22, -7]], fur({ form: 'sphere', sep: 1.2, bias: -0.7, refl: null })); f.stamp(FAR[p.eye], 14.6, -11, K); f.stamp(NEAR[p.eye], -2.4, -10, K); f.shape([[12, -14.4], [18, -19], [25, -15.6], [19, -13]], fur({ form: 'sphere', sep: 1.2, bias: -0.2, refl: null })); f.shape([[-10, -14.4], [-5, -20.6], [4, -19.4], [10, -13], [13, -8, 'c'], [6, -11.2], [-1, -13.6]], fur({ form: 'sphere', sep: 1.2, bias: 0, refl: null })); });
    part('耳', () => ear(-10, -16, -0.5, 0));
    f.pop();
    part('たてがみの前', () => { for (let i = 0; i < 8; i++) lock(hx - 12, hy + 1, 1.7 + i * 0.27, 6, 19 - (i % 2) * 3, 5, 'raMane', i + 80, -0.5); for (let i = 0; i < 5; i++) lock(hx - 8 + i * 4, hy - 15 - i * 0.8, -2.95 + i * 0.2, 1, 27 - i * 2, 4.4, 'raMane', i + 95, -0.4); });
    part.go(); f.pop();
  }

  const OX = 80, OY = 99, base = { x: 0, jy: 0, y: 0, hx: 0, hy: 0, tilt: 0.12, open: 0.3, ear: 0, br: 0, bris: 0, amp: 1, eye: 0, lag: 0, nf: [4, 2], ff: [42, -7], hf: [-48, 2], bf: [-12, -8] }, ST = ['eye'], idle = [];
  for (let i = 0; i < 18; i++) { const t = i / 18 * PI * 2; idle.push({ d: 105, p: { y: S(t) * 0.9, br: S(t - 0.3) * 1, hy: S(t - 0.7) * 1.6, hx: S(t - 0.4) * 0.8, tilt: 0.12 + S(t - 0.9) * 0.03, open: 0.3 + Math.max(0, S(t - 0.6)) * 0.24, lag: t, ear: i === 5 || i === 6 ? -0.25 : 0, eye: i === 11 ? 1 : 0 } }); }
  const home = l => Object.assign({}, base, { lag: l });
  /* 攻撃: 腰を沈めて吠え、飛びかかって前足で叩きつける */
  const attack = SL.keys(base, [
    { t: 0 }, { t: 260, e: 'o', p: { x: -8, y: 7, hx: -6, hy: 6, tilt: 0.2, open: 0.1, bris: 0.6, ear: -0.4, nf: [0, 2], lag: 1.2 } }, { t: 460, e: 'io', p: { x: -10, y: 8, tilt: -0.2, hy: 1, open: 0.9, bris: 1, lag: 2.4 } },
    { t: 600, e: 'i', p: { x: 12, jy: -13, y: -2, hx: 2, hy: -3, tilt: -0.1, open: 1, nf: [26, -22], ff: [52, -22], hf: [-60, 5], bf: [-26, 0], lag: 3 } }, { t: 690, e: 'l', p: { x: 24, jy: 0, y: 6, hx: 5, hy: 8, tilt: 0.34, open: 0.5, nf: [30, 2], ff: [46, -5], hf: [-46, 2], bf: [-12, -8] } },
    { t: 880, e: 'o', p: { y: 4, tilt: 0.26, hy: 6, open: 0.4, lag: 4 } }, { t: 1120, e: 'io', p: { x: 8, jy: -4, y: 0, hx: 0, hy: 0, tilt: 0.08, nf: [6, -3], bris: 0.2, ear: 0, lag: 5.2 } }, { t: 1340, e: 'o', p: home(6.28) }
  ], 24, ST);
  const hurt = SL.keys(base, [
    { t: 0, p: { eye: 2 } }, { t: 90, e: 'o', p: { x: -8, y: 2, hx: -8, hy: -6, tilt: -0.34, open: 0.9, bris: 1, nf: [8, -5], ear: 0.5 } },
    { t: 320, e: 'o', p: { x: -9, y: 5, hx: -2, hy: 5, tilt: 0.26, open: 0.1, nf: [4, 2], eye: 1, lag: 1.6 } }, { t: 700, e: 'io', p: home(3.1) }
  ], 24, ST);
  SL.chars = SL.chars || {}; SL.chars.raigou = { w: 166, h: 109, ox: OX, oy: OY, z: ZM, draw, base, anims: { idle, attack, hurt } };
})(typeof window !== 'undefined' ? window : globalThis);
