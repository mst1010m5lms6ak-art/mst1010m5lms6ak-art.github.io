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
  SL.chars = SL.chars || {}; SL.chars.sokosarai = { w: 151, h: 91, ox: OX, oy: OY, draw, base, anims: { idle, attack, hurt } };
})(typeof window !== 'undefined' ? window : globalThis);
