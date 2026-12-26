/* ボス「拾い主ユラナギ」。大きな翼と光の輪を持つ神。足を着けず、衣の裾を引いて浮く。両の手のひらを上へ向け、落ちた物を受ける。
   等倍で描く。翼は一枚の大きな形で見せ、羽に分かれるのは先だけ。顔は白い仮面。目も口もない白い面に金の輪だけを描く。怒ると、代わりに翼の目が開く。
   重なりは 翼 → 光の輪 → 後ろ髪 → 奥の腕 → 衣 → 胴 → 手前の腕 → 頭 → 冠 → 仮面。羽を上げても輪は隠れず、仮面には髪も冠もかからない。
   突き出すのは敵に近い奥の手。手前の腕で胴を横切らない。 */
(function (G) {
  'use strict';
  const ZM = 1;
  const SL = G.SL, S = Math.sin, C = Math.cos, PI = Math.PI, K = SL.key('yur'), T = SL.tx, mix = (a, b, t) => a + (b - a) * t, RF = ['yuRefl', -0.46, 2];
  /* 仮面。目も口もなく、金の輪と縦の線だけ。どの動きでも同じ面 */
  const FACE = ['..............', '..............', '.......oWW....', '...WWWWoWWdc..', '..WWWooooodc..', '.WWWooWWWooc..', '.WWWoWWWWWnc..', '.WWWoWWoWWnc..', '.WWWoWWWWWnc..', '.eWWooWWWonc..', '.eWWWooonnd...', '..eWWWWoWdc...', '...eWWWodc....', '....eWWdc.....', '.....cc.......'];
  /* 翼に開く目 */
  const EYE = ['..KKKKK..', 'KKoyyyoKK', 'KWyKKyyoK', '.KoyyyoK.', '...KKK...'];
  /* 手。0 上へ向けて受ける 1 突き出す */
  const HAND = [['.....ss.', 'ss..ssst', 'sssssst.', '.sssstt.', '..ttt...'], ['.ssss...', 'sssssss.', 'ssssttss', '.sstss..', '...tt...']];
  const Z = { 奥の翼: 20, 手前の翼: 30, 輪: 35, 後ろ髪: 40, 奥の腕: 45, 奥の手: 47, 衣: 50, 胴: 60, 帯: 65, 手前の腕: 80, 手前の手: 85, 頭: 90, 冠: 95, 仮面: 98 };
  /* 二つ折れの腕。a 肩 h 手首 k 肘の出る側 */
  function bend(a, h, l1, l2, k) { const dx = h[0] - a[0], dy = h[1] - a[1], d = Math.max(0.01, Math.hypot(dx, dy)), e = Math.min(d, l1 + l2 - 0.2), ux = dx / d, uy = dy / d, q = (l1 * l1 - l2 * l2 + e * e) / (2 * e), n = Math.sqrt(Math.max(0, l1 * l1 - q * q)) * k; return [[a[0] + ux * q - uy * n, a[1] + uy * q + ux * n], [a[0] + ux * e, a[1] + uy * e]]; }
  /* 扇に開くひだ。上端で細かく、裾へ向かって深くなる */
  const fan = (c0, y0, w0, c1, y1, w1, n, ph) => (X, Y) => { const t = Math.max(0, Math.min(1, (Y - y0) / (y1 - y0))), u = (X - mix(c0, c1, t)) / mix(w0, w1, t), q = S(u * n + ph + S(t * 3 + ph) * 0.35), a = 0.35 + t * 0.75; return q > 0.5 ? 1.25 * a : q < -0.86 ? -2.6 * a : q < -0.35 ? -1.5 * a : 0; };

  /* 翼一枚。r 根元, w 手首, L 風切りの先（上から下へ）。下の羽から順に重ね、上の羽ほど手前に来る */
  function wing(f, r, w0, L0, far, a, gaze, E, wt, ws, wf) {
    /* 先へ行く羽ほど、手首を軸に遅れて回る。ws で扇を開き、wf で手首を引き寄せてたたむ（上げるときの形） */
    const w = [mix(w0[0], r[0], wf * 0.2), mix(w0[1], r[1], wf * 0.12)], z = 1 - wf * 0.3; ws -= wf * 0.3; const m0 = L0.length - 1, L = L0.map(([x, y], i) => { const g = (far ? -1 : 1) * (wt * (1 - i / m0 * 0.45) - ws * (i / m0 - 0.35)), c = C(g), q = S(g), X = (x - w0[0]) * z, Y = (y - w0[1]) * z; return [w[0] + X * c - Y * q, w[1] + X * q + Y * c]; });
    const M = far ? 'yuWingB' : 'yuWing', b = far ? -0.35 : -0.15, n = L.length, d = far ? 1 : -1, at = t => [mix(w[0], r[0], t), mix(w[1], r[1], t) - S(t * PI) * 3];
    f.push().move(r[0], r[1]).turn(a).move(-r[0], -r[1]);
    /* 羽。根元は細く、中ほどで広がり、先は尖る。隣とは薄い影だけで分ける */
    const quill = (s, e, k, bb, sag) => { const dx = e[0] - s[0], dy = e[1] - s[1], n = [-dy * sag * d, dx * sag * d], q = t => [mix(s[0], e[0], t) + n[0] * S(t * PI), mix(s[1], e[1], t) + n[1] * S(t * PI)]; f.tube([[...q(0), k * 0.7], [...q(0.35), k], [...q(0.7), k * 0.9], [...q(0.9), k * 0.5], [...q(1), 0.4]], { mat: M, sep: 2.2, self: 0, bias: bb, max: 6, tex: (X, Y, u, v) => { const z = v * d * (far ? 1 : -1); return (z > 0.3 ? -1.2 : z < -0.4 ? 0.7 : 0) - (u > 0.86 ? 0.9 : 0); } }); };
    const tip = t => { const q = t * (n - 1), a = Math.min(n - 2, Math.floor(q)), h = q - a; return [mix(L[a][0], L[a + 1][0], h), mix(L[a][1], L[a + 1][1], h)]; }, N = far ? 9 : 11;
    for (let i = N - 1; i >= 0; i--) { const t = i / (N - 1), e = tip(t); quill(at(t * 0.88), e, far ? 3.9 : 4.3, b - t * 0.3, -0.07); }
    /* 短い羽を二段。長い羽の付け根を屋根のように覆う */
    for (const [q, k, bb] of [[0.6, 3.9, 0.3], [0.36, 3.6, 0.7]]) for (let i = N - 1; i >= 0; i--) { const t = (i + (q > 0.5 ? 0.5 : 0)) / N, s = at(t * 0.92), e = tip(Math.min(1, t)); quill(s, [mix(s[0], e[0], q), mix(s[1], e[1], q)], k, b + bb - t * 0.3, -0.06); }
    f.tube([[r[0], r[1], 4], [at(0.5)[0], at(0.5)[1], 4.2], [w[0], w[1], 3.6], [mix(w[0], L[0][0], 0.4), mix(w[1], L[0][1], 0.4), 1]], { mat: M, sep: 2.2, self: 0, bias: b + 0.35, max: 6.4, refl: far ? null : RF, tex: (X, Y, u, v) => { const q = (u * 9 + Math.abs(v) * 0.7) % 1; return q < 0.2 ? -1.5 : 0; } });
    if (gaze && wf < 0.3) for (const [x, y] of E) f.stamp(EYE, x, y, K, { rim: 0 });
    f.pop();
  }

  function draw(f, p) {
    p = Object.assign({}, base, p); f.grain = 0.42; f.soft = 1; f.push().move(OX + p.x, OY + p.jy + Math.round(p.y)); const part = SL.stack(f, Z), w = i => S(p.lag - i * 0.7) * p.amp, g = p.wing;
    const up = fn => { f.push().move(1, -52).turn(p.lean).move(-1, 52); fn(); f.pop(); };
    const sN = [-7, -71], sF = [14, -71], [eN, wN] = bend(sN, p.nh, 14, 13, -1), [eF, wF] = bend(sF, p.fh, 13, 12, 1), hx = 5 + p.hx, hy = -88 + p.hy, d1 = p.d1, d2 = p.d2, u2 = p.u2;
    const ro = o => Object.assign({ mat: 'yuRobe', sep: 9, self: 0, bias: -0.5, min: 1.4, max: 5.4, refl: RF }, o), go = o => Object.assign({ mat: 'yuGold', sep: 9, self: 0, bias: -0.1, max: 6.4 }, o), sk = (P, far) => f.tube(P, { mat: 'yuSkin', sep: 9, self: 0, bias: far ? -1.1 : -0.3, max: far ? 5 : 6, grain: 0.2 });
    part('輪', () => up(() => { const cx = 4 + p.hx * 0.5 + d1 * 0.22, cy = -91 + u2 * 0.25, P = [], n = 40; for (let i = 0; i <= n; i++) { const a = i / n * PI * 2; P.push([cx + C(a) * 19, cy + S(a) * 19, 1.9]); } for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2 - PI / 2, l = i % 2 ? 3.6 : 7; f.tube([[cx + C(a) * 19, cy + S(a) * 19, 2.4], [cx + C(a) * (20 + l), cy + S(a) * (20 + l), 0.6]], go({ bias: -0.2 })); } f.tube(P, go({ tex: (X, Y, u) => ((u * 16) % 1 < 0.16 ? -1.6 : 0) })); }));
    part('奥の翼', () => up(() => wing(f, [12, -68], [31, -90], [[46, -107], [55, -96], [57, -83], [54, -70], [47, -59], [37, -51]], 1, -g * 0.3 + w(1) * 0.02, p.gaze, [[31, -83], [41, -74]], p.wt, p.ws, p.wf)));
    part('手前の翼', () => up(() => wing(f, [-5, -68], [-29, -92], [[-46, -109], [-58, -99], [-62, -85], [-61, -71], [-55, -58], [-45, -48], [-32, -42]], 0, g * 0.46 - p.lean * 0.9 - w(1) * 0.02, p.gaze, [[-37, -86], [-49, -77], [-36, -68]], p.wt, p.ws, p.wf)));
    part('後ろ髪', () => up(() => { for (const [a, l, r, m, b] of [[4, 26, 4, 2, -1.7], [-3, 38, 5.4, 0, -1.1], [-7, 32, 5, 1, -0.7]]) f.tube([[hx + a * 0.6, hy - 2, r + 1], [hx + a * 1.3 + w(1 + m) * 0.6, hy + l * 0.36, r + 0.6], [hx + a * 1.7 + w(2 + m) * 1.6 + d1 * 0.8, hy + l * 0.72 + u2 * 0.3, r * 0.8], [hx + a * 2.1 + w(3 + m) * 2 + d1, hy + l + u2 * 0.7 - Math.abs(d1) * 0.4, 0.7]], { mat: 'yuGold', sep: 1.6, self: 0, bias: b, max: 6, tex: T.strand(1, m) }); }));
    /* 腕。袖は肘まで、口が広く垂れる。肘から先は素肌に腕輪ひとつ */
    const arm = (s, e, h, far, m) => { const b = far ? -1.3 : -0.35; sk([[e[0], e[1], 2.6], [h[0], h[1], 2]], far); f.line([[mix(e[0], h[0], 0.72) - S(Math.atan2(h[1] - e[1], h[0] - e[0])) * -2.6, mix(e[1], h[1], 0.72) - C(Math.atan2(h[1] - e[1], h[0] - e[0])) * 2.6], [mix(e[0], h[0], 0.72) + S(Math.atan2(h[1] - e[1], h[0] - e[0])) * -2.6, mix(e[1], h[1], 0.72) + C(Math.atan2(h[1] - e[1], h[0] - e[0])) * 2.6]], { mat: 'yuGold', lvl: far ? 4 : 5, w: 2 });
      /* 袖口。手の出る側へ開き、肘の下へ垂れる */
      const k = h[0] < e[0] ? -1 : 1, q = [mix(e[0], h[0], 0.45), mix(e[1], h[1], 0.45)], lo = Math.max(e[1], q[1]); f.shape([[e[0] - 3.6 * k, e[1] - 3], [q[0], q[1] - 3.2], [q[0] + 2 * k, q[1] + 3], [q[0] + w(3) * 1.2 + d1 * 0.5, lo + 14 + u2 * 0.4, 'c'], [e[0] - 3.4 * k + w(3) * 0.8 + d1 * 0.4, lo + 8]], ro({ form: 'cylx', bias: b - 0.2, tex: T.fold(7, 1, m) })); f.line([[q[0] + 0.4 * k, q[1] - 2.4], [q[0] + 1.6 * k, q[1] + 3], [q[0] + w(3) * 1.2 + d1 * 0.5, lo + 12.6], [e[0] - 2.6 * k + w(3) * 0.8 + d1 * 0.4, lo + 7.4]], { mat: 'yuGold', on: 'yuRobe', lvl: far ? 3 : 5, w: 1.4 });
      f.tube([[s[0], s[1], 4.6], [mix(s[0], e[0], 0.5), mix(s[1], e[1], 0.5), 4.6], [e[0], e[1], 4]], ro({ bias: b })); };
    const hand = (h, k, far) => f.stamp(far || k ? HAND[k] : HAND[0].map(r => r.split('').reverse().join('')), h[0] - (k ? 1 : far ? 2 : 6), h[1] - 3, K, { rim: 1 });
    part('奥の腕', () => up(() => arm(sF, eF, wF, 1, 1))); part('奥の手', () => up(() => hand(wF, p.hit, 1)));
    /* 衣。腰から一枚で落ち、裾は風で左へ流れて三つに分かれる */
    part('衣', () => { const a = w(2) * 1.6 + d2 * 0.7, b = w(3) * 2.6 + d2 * 1.2, u = u2 * 0.9; f.shape([[-6, -56], [10, -56], [14, -44], [16 + a * 0.4, -26], [14 + a, -12], [6 + b, 1 + u, 'c'], [2 + a, -9 + u * 0.5], [-8 + b, 3 + u, 'c'], [-9 + a, -10 + u * 0.5], [-24 + b * 1.3, -2 + u - Math.abs(d2) * 0.4, 'c'], [-16 + a, -22], [-12, -42]], ro({ form: 'cylx', bias: 0.1, min: 1, max: 6, cast: 2, grain: 0.9, tex: (X, Y) => { const t = Math.max(0, (Y + 56) / 58), u = (X - 2 + t * 6 - d2 * t) / mix(8, 17, t), q = S(u * 7.6 + 1.2 + S(t * 3) * 0.5), k = 0.4 + t * 0.8; return q > 0.88 ? 1.7 * k : q > 0.45 ? 0.5 * k : q < -0.8 ? -2.8 * k : q < -0.25 ? -1.5 * k : 0; } }));
      f.line([[-23 + b * 1.3, -4 + u - Math.abs(d2) * 0.4], [-9 + a, -12 + u * 0.5], [-8 + b, 1 + u], [2 + a, -11 + u * 0.5], [6 + b, -1 + u], [13 + a, -13 + u * 0.3]].map((q, i) => i % 2 ? [q[0], q[1], 'c'] : q), { mat: 'yuGold', on: 'yuRobe', lvl: 5, w: 1.5 }); });
    /* 胴。白い布を胸で交差させ、金の帯で締める */
    part('胴', () => up(() => { f.shape([[-9, -74], [2, -78], [15, -74], [14, -65], [10, -57], [10, -52], [-6, -52], [-6, -57], [-10, -65]], ro({ form: 'cylx', bias: -0.4, cast: 2 })); f.shape([[-1, -78], [8, -78], [4, -68, 'c']], { mat: 'yuSkin', form: 'flat', lvl: 4, sep: 9 });
      f.tube([[-9, -75, 3.4], [-2, -70, 3], [6, -61, 2]], { mat: 'yuWing', sep: 9, self: 0, bias: 0 }); f.tube([[15, -75, 3], [10, -70, 2.6], [3, -61, 2]], { mat: 'yuWing', sep: 9, self: 0, bias: -0.9 }); }));
    part('帯', () => up(() => { f.tube([[-7, -56, 2], [2, -54.4, 2.6], [11, -56, 1.9]], go()); f.ell(3, -54.6, 2.6, 2.8, { mat: 'yuRobe', sep: 9, bias: 0.8 }); f.tube([[3, -52, 1.6], [4 + w(2) + d1 * 0.4, -42, 1.4], [3 + w(3) * 1.4 + d1 * 0.9, -32 + u2 * 0.3 - Math.abs(d1) * 0.2, 1]], go({ bias: 0 })); }));
    part('手前の腕', () => up(() => arm(sN, eN, wN, 0, 2))); part('手前の手', () => up(() => hand(wN, 0, 0)));
    part('頭', () => up(() => { sk([[3.4, -75, 2.8], [hx - 0.8, hy + 4, 2.7]], 1); f.push().move(hx, hy).turn(p.tilt); f.ell(-0.6, -4, 9.6, 8.8, { mat: 'yuGold', sep: 9, bias: -0.7, max: 6, tex: T.strand(0.8, 2) });
      f.tube([[3, -11, 4], [-6, -8, 4.2], [-8.2, 1, 3.6], [-7.4 + d1 * 0.3, 9, 2.8], [-8.6 + w(1) * 0.6 + d1 * 0.9, 18 + u2 * 0.3, 0.8]], { mat: 'yuGold', sep: 9, self: 0, bias: -0.3, max: 6.6, tex: T.strand(1, 5) }); f.tube([[4, -11, 3.4], [9, -7, 2.8], [9.6, 0, 2.2], [8.6, 9, 0.7]], { mat: 'yuGold', sep: 9, self: 0, bias: -0.9, tex: T.strand(0.9, 6) }); f.pop(); }));
    part('冠', () => up(() => { f.push().move(hx, hy).turn(p.tilt); f.tube([[-9.4, -7, 1.5], [1, -9, 1.9], [9.8, -7.4, 1.4]], { mat: 'yuWing', sep: 9, self: 0, bias: 0.3 }); f.ell(2, -9.4, 2.2, 2.6, { mat: 'yuRobe', sep: 9, bias: 1 }); f.pop(); }));
    part('仮面', () => up(() => f.stamp(FACE, hx - 5.5, hy - 9, K, { rim: 1 })));
    part.go(); f.pop();
  }

  const OX = 79, OY = 146, base = { x: 0, jy: 0, y: -5, hx: 0, hy: 0, tilt: 0.05, lean: 0, wing: 0, wt: 0, ws: 0, wf: 0, gaze: 0, hit: 0, amp: 1, lag: 0, nh: [-23, -62], fh: [30, -64], d1: 0, d2: 0, u2: 0 }, ST = ['gaze', 'hit'], idle = [];
  /* 待機: 翼は広げたままゆっくり打ち下ろし、手首からたたんで短く引き上げる。体は打ち下ろしで浮き、引き上げで沈む。羽の先は半拍遅れてしなる */
  for (let i = 0; i < 24; i++) { const v = i / 24, t = v < 0.58 ? v / 0.58 * PI : PI + (v - 0.58) / 0.42 * PI, r = v * PI * 2; idle.push({ d: 95, p: { y: -5 + C(t - 0.5) * 2.8, u2: S(t - 0.4) * 2.4, hy: C(t + 0.3) > 0.55 ? -1 : 0, tilt: 0.05 + C(t - 1) * 0.03, wing: C(t) * 0.4, wt: S(t - 0.35) * 0.28, ws: C(t) * 0.1, wf: Math.max(0, -S(t)) * 0.75, lag: r, amp: 1.15, nh: [-23, -62 + C(t - 0.9) * 1.6], fh: [30, -64 + C(t - 1.1) * 1.6], gaze: i > 4 && i < 12 ? 1 : 0 } }); }
  const home = l => Object.assign({}, base, { lag: l });
  /* 攻撃: 沈む → 翼をたたんで引き上げ、頭の上で大きく開いて止まる → 一度に打ち下ろし、その勢いで滑り込む
     → 敵に近い奥の手のひらで押す（手前の手は後ろへ残す） → 羽を下ろしきって止まる → たたんで引き上げ、二度羽ばたいて戻る */
  const attack = SL.trail(SL.keys(base, [
    { t: 0 }, { t: 160, e: 'o', p: { y: 1, lean: 0.06, wing: -0.55, wt: 0.3, ws: -0.1, nh: [-20, -55], fh: [27, -57], tilt: 0.1, lag: 0.8 } }, { t: 270, e: 'io', p: { x: -3, y: -3, lean: -0.04, wing: 0.25, wf: 1, wt: -0.35 } }, { t: 340, e: 'h', p: { gaze: 1 } },
    { t: 430, e: 'o', p: { x: -8, y: -14, lean: -0.15, wing: 1.02, wf: 0, wt: 0.1, ws: 0.42, nh: [-25, -76], fh: [31, -72], tilt: -0.05, hx: -1, lag: 1.8 } }, { t: 680, e: 'io', p: { x: -13, y: -18, lean: -0.2, wing: 1.14, wt: 0.22, ws: 0.5, fh: [25, -72], lag: 2.6 } },
    { t: 734, e: 'i', p: { x: -2, y: -12, lean: -0.06, wing: 0.62, wt: -0.4, ws: 0.25, nh: [-24, -72], fh: [24, -70], hx: 1, tilt: 0.04 } }, { t: 768, e: 'l', p: { x: 12, y: -5, lean: 0.12, wing: -0.1, wt: -0.6, ws: 0.05, nh: [-25, -66], fh: [33, -70], hit: 1, lag: 3 } }, { t: 802, e: 'l', p: { x: 24, y: 0, lean: 0.3, wing: -0.85, wt: -0.5, ws: 0, nh: [-24, -62], fh: [37, -66], hx: 2, tilt: 0.1 } },
    { t: 870, e: 'l', p: { x: 30, y: 3, lean: 0.4, wing: -1.2, wt: 0.2, ws: 0.05, nh: [-23, -62], fh: [37, -68], lag: 3.6 } }, { t: 1060, e: 'o', p: { x: 31, y: 2, lean: 0.36, wing: -1.12, wt: 0.1, lag: 4.2 } }, { t: 1070, e: 'h', p: { hit: 0 } },
    { t: 1150, e: 'io', p: { x: 24, y: -2, lean: 0.12, wing: -0.1, wf: 1, wt: -0.35, fh: [32, -66] } }, { t: 1240, e: 'o', p: { x: 18, y: -8, lean: 0, wing: 0.62, wf: 0, wt: 0.1, ws: 0.2, nh: [-23, -62], fh: [30, -64], hx: 0, tilt: 0, lag: 4.8 } }, { t: 1390, e: 'io', p: { x: 8, y: -10, lean: -0.04, wing: -0.48, wt: 0.25, ws: -0.1 } }, { t: 1400, e: 'h', p: { gaze: 0 } },
    { t: 1470, e: 'io', p: { x: 5, y: -8, wing: 0, wf: 0.75, wt: -0.25 } }, { t: 1560, e: 'o', p: { x: 2, y: -4, lean: -0.02, wing: 0.44, wf: 0, wt: 0, ws: 0.1, lag: 5.7 } }, { t: 1740, e: 'io', p: home(6.28) }
  ], 30, ST));
  /* 被弾: 押されて羽が跳ね上がり、力が抜けて沈み、ひと打ちで持ち直す。傾けるのは胴で、首はその半分だけ */
  const hurt = SL.trail(SL.keys(base, [
    { t: 0, p: { gaze: 1 } }, { t: 66, e: 'o', p: { x: -10, y: -9, lean: -0.22, wing: 0.9, wt: 0.4, ws: 0.35, hx: -3, hy: 1, tilt: -0.1, nh: [-25, -71], fh: [33, -73], lag: 0.8 } }, { t: 210, e: 'o', p: { x: -14, y: -4, lean: -0.12, wing: 0.55, wt: -0.2, tilt: -0.05, lag: 1.5 } }, { t: 400, e: 'io', p: { x: -11, y: 2, lean: 0.16, wing: -0.6, wt: 0.25, ws: -0.15, hx: 1, hy: 3, tilt: 0.12, nh: [-19, -55], fh: [27, -57], lag: 2.4 } }, { t: 410, e: 'h', p: { gaze: 0 } },
    { t: 500, e: 'io', p: { x: -9, y: 0, lean: 0.08, wing: 0, wf: 0.9, wt: -0.3 } }, { t: 610, e: 'o', p: { x: -5, y: -7, lean: -0.02, wing: 0.55, wf: 0, wt: 0.05, ws: 0.1, hx: 0, hy: 0, tilt: 0, nh: [-23, -63], fh: [30, -64], lag: 3.4 } }, { t: 860, e: 'io', p: home(4.2) }
  ], 30, ST));
  SL.chars = SL.chars || {}; SL.chars.yuranagi = { w: 183, h: 155, ox: OX, oy: OY, z: ZM, draw, base, anims: { idle, attack, hurt } };
})(typeof window !== 'undefined' ? window : globalThis);
