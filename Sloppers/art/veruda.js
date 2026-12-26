/* ボス「留守番のヴェルダ」。両手を柄に重ね、大剣を地に突いて待つ女王。右下をにらむ。素顔は白い仮面に隠れ、どの動きでも面は変わらない。
   等倍で描く。骨組み（肩・腰・手の位置）を先に決め、腕は長さの変わらない二つ折れの関節で柄まで届かせる。
   下半身は床まで届く一枚の衣。ひだは腰の一点から裾へ扇に開く。飾りは 冠・肩の角・剣 の三つだけに絞る。
   上半身は腰を軸に傾く。大剣は手前の肩へ担ぎ、頭の後ろと上を通して右下の床まで斬り下ろす。どの瞬間も刃は仮面を横切らない。
   重なりは 外套 → 衣 → 胴 → 奥の腕 → 手前の腕 → 剣 → 拳 → 頭 → 冠 → 仮面。頭から上を隠してよい部品は一つもない。 */
(function (G) {
  'use strict';
  const ZM = 1;
  const SL = G.SL, S = Math.sin, C = Math.cos, PI = Math.PI, K = SL.key('ver'), T = SL.tx, mix = (a, b, t) => a + (b - a) * t, RF = ['veRefl', -0.46, 2];
  /* 仮面。まっすぐな細い目の穴と、額からあごへ下りる赤い一本線だけ。どの動きでも同じ面 */
  const FACE = ['.............', '.............', '.......WWW...', '...WWWrWWWi..', '..WWWWrWWWih.', '.KKKKWrWKKKh.', '.iiiiWrWiiih.', '.WWWWWrWWWih.', '.iWWWWrWWWih.', '.iWWWWrWWih..', '..iWWWrWWih..', '...iWWrWih...', '....iWqih....', '.....hh......'];

  /* 担いだ剣は手前の肩当ての下をくぐる（draw の中で順を替える） */
  const Z = { 外套: 10, 後ろ髪: 15, 奥の肩当て: 18, 足: 20, 衣: 40, 腰当て: 45, 胴: 50, 帯: 55, 奥の腕: 60, 上腕: 70, 肩当て: 74, 前腕: 76, 剣: 80, 奥の拳: 84, 拳: 86, 頭: 90, 冠: 94, 仮面: 98 };
  /* 二つ折れの腕。a 肩 h 手首 k 肘の出る側 */
  function bend(a, h, l1, l2, k) { const dx = h[0] - a[0], dy = h[1] - a[1], d = Math.max(0.01, Math.hypot(dx, dy)), e = Math.min(d, l1 + l2 - 0.2), ux = dx / d, uy = dy / d, q = (l1 * l1 - l2 * l2 + e * e) / (2 * e), n = Math.sqrt(Math.max(0, l1 * l1 - q * q)) * k; return [[a[0] + ux * q - uy * n, a[1] + uy * q + ux * n], [a[0] + ux * e, a[1] + uy * e]]; }
  /* 扇に開くひだ。上端で細かく、裾へ向かって深くなる */
  const fan = (c0, y0, w0, c1, y1, w1, n, ph) => (X, Y) => { const t = Math.max(0, Math.min(1, (Y - y0) / (y1 - y0))), u = (X - mix(c0, c1, t)) / mix(w0, w1, t), q = S(u * n + ph + S(t * 3 + ph) * 0.35), a = 0.35 + t * 0.75; return q > 0.5 ? 1.25 * a : q < -0.86 ? -2.6 * a : q < -0.35 ? -1.5 * a : 0; };

  function draw(f, p) {
    p = Object.assign({}, base, p); f.grain = 0.34; f.soft = 1; f.push().move(OX + p.x, OY + p.jy); const y = p.y, part = SL.stack(f, Z), w = i => S(p.lag - i * 0.7) * p.amp;
    const st = o => Object.assign({ mat: 'veSteel', sep: 9, self: 0, bias: -0.5, max: 7, refl: RF }, o), go = o => Object.assign({ mat: 'veGold', sep: 9, self: 0, bias: -0.2, max: 6.4 }, o);
    /* 上半身は腰（0,-58）を軸に傾ける */
    const up = fn => { f.push().move(0, -58 + y).turn(p.lean).move(0, 58); fn(); f.pop(); };
    const HN = [p.h[0], p.h[1]], ax = [-S(p.sa), C(p.sa)], HF = [HN[0] - ax[0] * 5, HN[1] - ax[1] * 5], sN = [-11 + p.tw * 5, -81], sF = [14 + p.tw * 3, -80], [eN, wN] = bend(sN, HN, 16, 15.5, p.kn), [eF, wF] = bend(sF, HF, 15.5, 15, -1);
    const lx = S(p.lean) * 26, stp = Math.max(0, p.ff - 14), d1 = p.d1, d2 = p.d2, li = Math.min(12, Math.abs(d2) * 0.45 + Math.max(0, p.u2) * 0.8);
    part('外套', () => f.shape([[-9 + lx, -87 + y], [13 + lx, -87 + y], [21 + lx * 0.7, -68 + y], [24, -38], [28 + w(3) + stp * 0.5 + d2 * 0.9, -5 - Math.max(0, d2) * 0.7, 'c'], [16 + d2 * 0.4, -8], [-8 + d2 * 0.4, -7 - li * 0.3], [-20 + w(3) + d2 * 0.8, -2 - li * 0.5, 'c'], [-27 + w(3) + d2 * 0.9, -8 - li * 0.7], [-40 + w(4) * 2 + d2 * 1.2, -3 - li, 'c'], [-34 + w(3) * 1.4 + d2 * 0.8 + d1 * 0.3, -28 - li * 0.5], [-25 + w(2) + d1 * 0.7, -54 + y], [-19 + lx * 0.7, -74 + y]], { mat: 'veCloth', form: 'cylx', sep: 9, bias: -0.7, max: 6.2, refl: RF, tex: fan(1 + lx, -87 + y, 11, -6 + w(3) + d2 * 0.8, -4, 33, 9, 0.6) }));
    const hx = 4 + p.hx, hy = -95 + p.hy;
    part('後ろ髪', () => up(() => { for (const [a, l, r, m, b] of [[4, 26, 4, 2, -1.7], [-2, 34, 6, 0, -1]]) f.tube([[hx + a * 0.6, hy - 2, r + 1], [hx + a * 1.4 + w(1 + m) * 0.6, hy + l * 0.36, r + 0.6], [hx + a * 1.9 + w(2 + m) * 1.4 + d1 * 0.4, hy + l * 0.72 - Math.abs(d1) * 0.2, r * 0.8], [hx + a * 2.4 + w(3 + m) * 1.6 + d1 * 0.6, hy + l - Math.abs(d1) * 0.6, 0.7]], { mat: 'veHair', sep: 1.6, self: 0, bias: b, max: 6.2, tex: T.strand(1, m) }); }));
    /* 肩当て。丸い一枚と、その下の一枚。角は一本 */
    const guard = (x, yy, z, far) => { const b = far ? -1.3 : -0.35, d = far ? 1 : -1; f.tube([[x + d * 3, yy - 3, 3.4 * z], [x + d * 7, yy - 9, 2.5 * z], [x + d * 9.4, yy - 18, 0.6]], st({ bias: b })); f.ell(x + d * 1.6, yy + 4.6, 7 * z, 5.4 * z, st({ form: 'sphere', bias: b - 0.7 })); f.ell(x, yy, 8.4 * z, 6.8 * z, st({ form: 'sphere', bias: b })); f.line([[x - 7.4 * z, yy + 2.6 * z], [x, yy + 5.6 * z], [x + 7.4 * z, yy + 2.6 * z]], { mat: 'veGold', on: 'veSteel', lvl: far ? 3 : 5, w: 1.4 }); };
    part('奥の肩当て', () => up(() => guard(sF[0] + 2, -81, 0.8, 1)));
    /* 衣の裾からのぞく鉄靴 */
    part('足', () => { for (const [x, yy, b] of [[p.ff, -2 - p.fl, -1.4], [p.nf, 0, -0.5]]) f.tube([[x - 5, yy - 4, 4.4], [x + 2, yy - 3, 3.8], [x + 9, yy - 0.8, 1]], st({ bias: b })); });
    /* 衣。腰から床まで一枚。踏み出した足の側だけ裾が伸びる */
    part('衣', () => { f.shape([[-6 + lx * 0.2, -62 + y], [10 + lx * 0.2, -62 + y], [15, -50 + y], [18 + stp * 0.4, -26], [22 + stp + w(2) + d2 * 0.5, -3 - Math.max(0, d2) * 0.4, 'c'], [12 + stp * 0.6 + d2 * 0.3, -1], [0 + d2 * 0.3, -3], [-12 + d2 * 0.4, 0], [-25 + w(3) + d2 * 0.6, -2 - Math.max(0, -d2) * 0.5, 'c'], [-20 + w(2) + d2 * 0.35, -26], [-13, -48 + y]], { mat: 'veLin', form: 'cylx', sep: 9, bias: -0.2, max: 5.7, cast: 2, grain: 0.75, tex: fan(2, -62 + y, 9, -1 + stp * 0.5 + d2 * 0.4, -2, 24, 8.4, 2.4) });
      /* 裾の柄。金の菱と、その上の細い線 */
      f.line([[-22 + w(3) + d2 * 0.55, -10 - Math.max(0, -d2) * 0.5], [-11 + d2 * 0.4, -8.6], [0 + d2 * 0.3, -11], [12 + stp * 0.6 + d2 * 0.3, -9.4], [20 + stp + w(2) + d2 * 0.45, -11 - Math.max(0, d2) * 0.4]], { mat: 'veLin', on: 'veLin', lvl: 2, w: 1 }); for (const [a, b] of [[Math.round(-17 + d2 * 0.45), -7], [Math.round(-6 + d2 * 0.35), -7], [Math.round(13 + stp * 0.6 + d2 * 0.3), -7]]) f.dots([[a - 1, b, 'y'], [a, b - 1, 'y'], [a + 1, b, 'n'], [a, b + 1, 'n'], [a, b, 'q']].map(q => { const v = f.pt(q[0], q[1]); return [Math.round(v[0]), Math.round(v[1]), K[q[2]]]; }), 0);
      f.line([[-24 + w(3) + d2 * 0.6, -4 - Math.max(0, -d2) * 0.5], [-12 + d2 * 0.4, -2.4], [0 + d2 * 0.3, -5], [12 + stp * 0.6 + d2 * 0.3, -3.4], [21 + stp + w(2) + d2 * 0.5, -5 - Math.max(0, d2) * 0.4]], { mat: 'veGold', on: 'veLin', lvl: 5, w: 1.6 }); });
    /* 腰当て。左右に一枚ずつ、縁だけ金 */
    part('腰当て', () => { for (const [P, b] of [[[[9, -60 + y], [15, -55 + y], [21, -40 + y], [17, -33 + y, 'c'], [11, -44 + y]], -1.2], [[[-7, -60 + y], [1, -58 + y], [-3, -44 + y], [-13, -29 + y, 'c'], [-20, -40 + y], [-14, -54 + y]], -0.25]]) { f.shape(P, st({ form: 'sphere', bias: b, cast: 2 })); f.line(P.slice(1, P.length - (P.length > 5 ? 1 : 0)), { mat: 'veGold', on: 'veSteel', lvl: b < -1 ? 3 : 5, w: 1.3 }); } });
    /* 胴。胸から腰へ細くなる板金 */
    part('胴', () => up(() => { f.shape([[-9, -85], [2, -89], [13, -85], [14, -76], [10, -66], [10, -59], [-6, -59], [-6, -66], [-10, -76]], { mat: 'veLin', form: 'cylx', sep: 9, bias: -0.7, max: 5, cast: 2 }); f.ell(-2.6, -75, 5.8, 5.4, { mat: 'veLin', form: 'sphere', sep: 0, bias: -0.1, max: 5.4 }); f.ell(8, -75, 4.8, 5, { mat: 'veLin', form: 'sphere', sep: 0, bias: -0.7, max: 5 });
      f.shape([[-2, -88], [8, -88], [7, -83], [3.4, -78, 'c'], [-1, -83]], { mat: 'veSkin', form: 'flat', lvl: 3.4, sep: 9 }); f.line([[-9, -84], [-3, -84.6], [3.4, -77.4], [9, -84.6], [13, -84]], { mat: 'veGold', lvl: 5, w: 1.8 }); f.ell(3.4, -76.6, 1.8, 2, { mat: 'veSteel', sep: 9, bias: 1 }); }));
    part('帯', () => up(() => { f.tube([[-7, -60.6, 2.2], [2, -59, 2.6], [11, -60.8, 2]], go()); }));
    const arm = (a, e, h, far) => { const b = far ? -1.3 : -0.45; f.tube([[a[0], a[1], 4.2], [e[0], e[1], 3.4]], st({ bias: b - 0.3 })); }, fore = (e, h, far) => { const b = far ? -1.2 : -0.3; f.tube([[e[0], e[1], 3.9], [mix(e[0], h[0], 0.45), mix(e[1], h[1], 0.45), 3.7], [h[0], h[1], 2.7]], st({ bias: b })); f.ell(e[0], e[1], 3.4, 3.4, st({ form: 'sphere', sep: 1.2, bias: far ? -0.8 : 0.1 })); f.line([[mix(e[0], h[0], 0.86) - 3, mix(e[1], h[1], 0.86) - 1], [mix(e[0], h[0], 0.86) + 3, mix(e[1], h[1], 0.86) + 1]], { mat: 'veGold', on: 'veSteel', lvl: far ? 3 : 5, w: 1.6 }); }, fist = (h, far) => f.ell(h[0], h[1], 4, 3.5, st({ form: 'sphere', bias: far ? -0.7 : 0.1, refl: null }));
    part('奥の腕', () => up(() => { arm(sF, eF, wF, 1); fore(eF, wF, 1); }));
    part('頭', () => up(() => { f.tube([[3, -84, 3], [hx - 0.6, hy + 4, 2.8]], { mat: 'veSkin', sep: 9, self: 0, bias: -1.6 }); f.push().move(hx, hy).turn(p.tilt); f.ell(-0.6, -4, 9.6, 9, { mat: 'veHair', sep: 9, bias: -0.8, max: 6, tex: T.strand(0.8, 2) });
      f.tube([[3, -11, 4], [-6, -8, 4.4], [-8.4, 1, 3.8], [-7.6 + d1 * 0.3, 10, 3], [-9 + w(1) * 0.6 + d1 * 0.9, 20 - Math.abs(d1) * 0.3, 0.8]], { mat: 'veHair', sep: 9, self: 0, bias: -0.4, max: 6.6, tex: T.strand(1, 5) }); f.tube([[4, -11, 3.4], [8.8, -7, 2.8], [9, 0, 2.2], [8 + d1 * 0.5, 9, 0.7]], { mat: 'veHair', sep: 9, self: 0, bias: -1, tex: T.strand(0.9, 6) }); f.pop(); }));
    part('冠', () => up(() => { f.push().move(hx, hy).turn(p.tilt); for (const [a, b, c, d, r] of [[-8, -9, -15, -17, 2], [8, -9, 14, -18, 1.9], [-4.4, -11, -7.4, -20, 2.3], [5.4, -11, 7.6, -20, 2.2], [0.6, -11, 0.4, -23, 2.6]]) f.tube([[a, b, r], [(a + c) / 2, (b + d) / 2, r * 0.8], [c, d, 0.6]], st({ bias: a > 3 ? -0.8 : -0.1 })); f.tube([[-9.6, -7.6, 1.8], [0.6, -9.6, 2.2], [9.6, -8, 1.7]], go({ bias: 0.1 })); f.ell(1.4, -9.4, 1.8, 2, { mat: 'veLin', sep: 9, bias: 1 }); f.pop(); }));
    part('上腕', () => up(() => arm(sN, eN, wN, 0))); part('前腕', () => up(() => fore(eN, wN, 0)));
    part('肩当て', () => up(() => guard(sN[0] - 1.4, -82, 1, 0)));
    part('仮面', () => up(() => f.stamp(FACE, hx - 5.5, hy - 9, K, { rim: 1 })));
    /* 大剣。刃は中央の稜で明るい面と暗い面に分ける */
    part('剣', () => up(() => { f.push().move(wN[0], wN[1]).turn(p.sa);
      f.shape([[-4.6, 7], [-4.4, 43], [0, 50, 'c'], [0, 7]], { mat: 'veSteel', form: 'flat', lvl: 5.4, sep: 9, tex: (X, Y) => (S(Y * 0.23 + X * 0.6) > 0.8 ? 1.4 : 0) }); f.shape([[0, 7], [0, 50, 'c'], [4.4, 43], [4.6, 7]], { mat: 'veSteel', form: 'flat', lvl: 2.8, sep: 0 }); f.line([[0, 9], [0, 36]], { mat: 'veSteel', on: 'veSteel', lvl: 1, w: 1.2 });
      f.tube([[0, -8, 1.8], [0, 6, 1.8]], { mat: 'veLin', sep: 9, self: 0, bias: -0.4 }); f.ell(0, -10.6, 3, 3, go({ form: 'sphere', bias: 0.1 })); f.tube([[-12, 4, 0.8], [-8, 7, 2.2], [0, 6.4, 2.8], [8, 7, 2.2], [12, 4, 0.8]], go({ bias: 0 })); f.pop(); }), p.sa > 1.9 && p.sa < 3 ? 72 : undefined);
    part('奥の拳', () => up(() => fist(wF, 1))); part('拳', () => up(() => fist(wN, 0)));
    part.go(); f.pop();
  }

  const OX = 82, OY = 124, base = { x: 0, jy: 0, y: 0, hx: 0, hy: 0, tilt: 0.05, lean: 0, tw: 0, amp: 1, lag: 0, h: [4, -52], kn: 1, sa: 0, nf: -5, ff: 14, fl: 0, d1: 0, d2: 0, u2: 0 }, ST = [], idle = [];
  /* 待機: 胸が先に上がり、頭、髪、裾の順に遅れる。ときどき首をわずかに傾ける */
  for (let i = 0; i < 24; i++) { const t = i / 24 * PI * 2, b = S(t), look = Math.max(0, S(t - 2.4)) ** 3; idle.push({ d: 105, p: { y: b > 0.1 ? 0 : 1, h: [4, b > 0.1 ? -52 : -53], hy: S(t - 0.7) > 0.4 ? -1 : 0, tilt: 0.05 + look * 0.1, lean: S(t - 0.4) * 0.012, lag: t, amp: 1.25 } }); }
  const home = l => Object.assign({}, base, { lag: l });
  /* 攻撃: 沈む → 剣を床から抜いて左へ回し、手前の肩へ担ぐ → 担いだまま深く沈んで止まる → 奥の足、腰、肩、剣の順に前へ出る
     → 刃は頭の後ろから上を回り、右下の床を打つ → 一度だけ跳ね返り、床に着けたまま止まる → 腰から起き上がり、突き立てて戻る */
  const attack = SL.trail(SL.keys(base, [
    { t: 0 }, { t: 130, e: 'o', p: { y: 3, lean: 0.06, tilt: 0.1, h: [3, -50], lag: 0.6 } },
    { t: 330, e: 'io', p: { x: -5, y: 1, lean: -0.08, tw: -0.6, h: [-15, -68], sa: 1.5, hx: -1, tilt: 0, lag: 1.4 } },
    { t: 470, e: 'o', p: { kn: -1, x: -9, y: 1, lean: -0.15, tw: -1, h: [-20, -82], sa: 2.25, lag: 2 } }, { t: 690, e: 'io', p: { x: -13, y: 7, lean: -0.19, h: [-21, -82], sa: 2.42, hx: 0, tilt: 0.05, lag: 2.8 } },
    { t: 740, e: 'i', p: { x: -2, y: 4, lean: -0.04, tw: -0.5, h: [-14, -86], sa: 2.6, ff: 24, fl: 6, hx: 2 } }, { t: 768, e: 'l', p: { kn: 1, x: 9, y: 3, lean: 0.1, tw: 0.4, h: [15, -88], sa: 4.05, ff: 30, fl: 2, hx: 1 } },
    { t: 800, e: 'l', p: { x: 19, y: 6, lean: 0.24, tw: 1, h: [23, -70], sa: 5, ff: 32, fl: 0, tilt: 0.1, lag: 3.2 } }, { t: 834, e: 'l', p: { x: 23, y: 9, lean: 0.34, tw: 1.2, h: [21, -57], sa: 5.42, lag: 3.5 } },
    { t: 868, e: 'l', p: { h: [22, -60], sa: 5.3, y: 8 } }, { t: 910, e: 'l', p: { x: 24, h: [21, -57], sa: 5.42, y: 9.4 } }, { t: 1100, e: 'o', p: { x: 24.6, y: 10, lean: 0.36, lag: 4.2 } },
    { t: 1290, e: 'io', p: { x: 17, y: 5, lean: 0.14, tw: 0.5, h: [17, -62], sa: 5.6, hx: 0, lag: 4.8 } }, { t: 1470, e: 'io', p: { x: 4, y: -1, lean: -0.03, tw: 0, h: [5, -62], sa: 6.26, ff: 16, tilt: 0, lag: 5.4 } },
    { t: 1540, e: 'i', p: { x: 1, y: 4, lean: 0.05, h: [4, -48], sa: 6.283, ff: 14, tilt: 0.12 } }, { t: 1640, e: 'o', p: { x: 0, y: 1, lean: 0, h: [4, -53], tilt: 0.05, lag: 5.9 } }, { t: 1780, e: 'io', p: Object.assign(home(6.28), { sa: 6.283 }) }
  ], 30, ST));
  /* 被弾: 胸を押されて反り、剣にすがって膝まで沈み、押し返すように立つ。傾けるのは胴で、首はその半分だけ */
  const hurt = SL.trail(SL.keys(base, [
    { t: 0 }, { t: 66, e: 'o', p: { x: -9, y: 0, lean: -0.2, tw: -0.6, hx: -3, hy: 1, tilt: -0.1, h: [-1, -57], sa: 0.26, fl: 3, lag: 0.8 } }, { t: 170, e: 'o', p: { x: -13, y: 2, lean: -0.13, hx: -2, tilt: -0.06, fl: 0, lag: 1.4 } },
    { t: 360, e: 'io', p: { x: -11, y: 9, lean: 0.18, tw: 0.2, hx: 2, hy: 3, tilt: 0.13, h: [6, -46], sa: -0.05, lag: 2.2 } }, { t: 540, e: 'l', p: { y: 9.6, lean: 0.19 } }, { t: 780, e: 'io', p: { x: -3, y: 0, lean: -0.04, tw: 0, hx: 0, hy: -1, tilt: 0, h: [4, -54], sa: 0, lag: 3.6 } }, { t: 940, e: 'o', p: home(4.4) }
  ], 30, ST));
  SL.chars = SL.chars || {}; SL.chars.veruda = { w: 173, h: 135, ox: OX, oy: OY, z: ZM, draw, base, anims: { idle, attack, hurt } };
})(typeof window !== 'undefined' ? window : globalThis);
