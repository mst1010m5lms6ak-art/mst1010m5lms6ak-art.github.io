/* 通常敵19体。全個体が専用15色パレット・斜め3/4複合造形・SL.stack厳密Z層・cast落ち影・refl照り返し・
   手打ち4表情stamp目（高倍率時はベクター目）・33コマ（待機10/歩行8/攻撃10/被弾5）の個体別SL.keysを備える。 */
(function (G) {
  'use strict';
  const SL = G.SL = G.SL || {}, S = Math.sin, C = Math.cos, PI = Math.PI, P2 = PI * 2, max = Math.max;
  SL.chars = SL.chars || {}; SL.BODY = SL.BODY || {}; SL.foeKit = SL.foeKit || {};
  const BODY = SL.BODY, KIT = SL.foeKit;

  /* 共通: 通常敵用 4表情 手打ち目スタンプ（1x: 5x4 主目 / 3x4 奥目）＆ 高解像度ベクター目（f.scl() > 1.5） */
  const EYE_MAIN = {
    0: ['.bbb.', 'bKWKb', 'bKggb', '.bbb.'],
    1: ['.....', '.bbb.', 'bKggb', '.....'],
    2: ['.....', '.....', 'bKKKb', '.....'],
    3: ['.bbb.', 'bWWKb', 'bWWWb', '.bbb.']
  };
  const EYE_FAR = {
    0: ['bb.', 'WKb', 'gKb', 'bb.'],
    1: ['...', 'bb.', 'gKb', '...'],
    2: ['...', '...', 'KKb', '...'],
    3: ['bb.', 'WWb', 'WKb', 'bb.']
  };
  const mkEK = (K, b, g, W) => ({ K: [K, 0], b: [b[0], b[1]], g: [g[0], g[1]], W: [W, 7] });
  function drawEye(f, x, y, e, ek, hi, far) {
    if (!hi) {
      const rows = (far ? EYE_FAR : EYE_MAIN)[e] || (far ? EYE_FAR[0] : EYE_MAIN[0]);
      f.stamp(rows, x - rows[0].length / 2, y - rows.length / 2, ek, { rim: 1 });
      return;
    }
    const rx = far ? 1.5 : 2.1, ry = far ? 1.5 : 1.75;
    if (e === 2) { f.line([[x - rx, y], [x + rx, y]], { mat: ek.K[0], lvl: 0, w: 1.1 }); return; }
    const half = e === 1, hurt = e === 3;
    f.ell(x, y, rx + 0.35, (half ? ry * 0.52 : ry) + 0.3, { mat: ek.K[0], lvl: 0, sep: 1 });
    f.ell(x, y, rx * 0.82, half ? ry * 0.4 : ry * 0.78, { mat: ek.g[0], lvl: hurt ? 6 : ek.g[1], sep: 0 });
    f.ell(x + 0.2, y, rx * 0.3, half ? ry * 0.3 : ry * 0.56, { mat: ek.K[0], lvl: 0, sep: 0 });
    f.ell(x - rx * 0.35, y - ry * 0.28, hurt ? rx * 0.42 : rx * 0.28, hurt ? ry * 0.36 : ry * 0.25, { mat: ek.W[0], lvl: 7, sep: 0 });
  }
  const foot = (w, ph, st, lf) => { const a = w + ph; return [S(a) * st, -max(0, C(a)) * lf]; };
  const pTex = (sp, s) => (X, Y) => ((Math.abs(Math.round(X)) % sp === 0) && (Math.abs(Math.round(Y)) % sp === 0)) ? (s || -1.1) : 0;
  const wheel = (f, x, y, r, w, rimM, hubM, back) => {
    f.ell(x, y, r, r, { mat: rimM, form: 'sphere', sep: 7, bias: back ? -0.4 : -0.1, cast: back ? 0 : 1.2, castA: 1.1 });
    f.ell(x, y, r * 0.54, r * 0.54, { mat: hubM, form: 'sphere', sep: 1.2, bias: back ? -0.3 : 0.15 });
    for (let i = 0; i < 3; i++) {
      const a = w + i * P2 / 3;
      f.dot(x + C(a) * r * 0.72, y + S(a) * r * 0.72, { mat: hubM, lvl: 6, lock: 1 });
    }
  };
  const leg2 = (f, p, ph, hx, hy, legM, shoeM, rf, back) => {
    const q = foot(p.w, ph, 4.2 * p.v, 3.2 * p.v), X = hx + q[0], Y = q[1];
    f.tube([[hx, hy, 2.0], [hx + q[0] * 0.45 + 0.8, (hy + Y) * 0.5 - 0.8, 1.7], [X, Y - 2.0, 1.6]], { mat: legM, sep: 8, cast: back ? 0 : 1.6, castA: 1.3, refl: rf, bias: back ? -0.35 : 0 });
    f.shape([[X - 3.2, Y - 2.8], [X + 2.6, Y - 3.2], [X + 4.8, Y - 0.5], [X + 4.6, Y + 0.2], [X - 3.0, Y + 0.2]], { mat: shoeM, form: 'cyly', sep: 5, bias: back ? -0.35 : 0.1 });
  };
  const rotor = (f, x, y, w, t, shaftM, bladeM) => {
    f.tube([[x, y + 3.2, 1.2], [x, y, 1.0]], { mat: shaftM, sep: 5 });
    const k = 0.42 + 0.58 * Math.abs(C(t * 5));
    f.shape([[x - w * k, y - 0.8], [x + w * k, y - 1.4], [x + w * k, y + 0.2], [x - w * k, y + 0.8]], { mat: bladeM, form: 'flat', lvl: 5, sep: 2 });
  };

  /* 通常敵 33コマ生成（待機10 / 歩行8 / 攻撃10 / 被弾5） */
  function register(id, cfg) {
    const base = Object.assign({ x: 0, y: 0, hx: 0, hy: 0, br: 0, tilt: 0, a: 0, w: 0, v: 0, lag: 0, eye: 0 }, cfg.base || {});
    const ST = ['eye'];
    const idle = Array.from({ length: 10 }, (_, i) => {
      const t = i / 10 * P2;
      return { d: 112, p: Object.assign({}, base, { y: S(t) * 0.85, br: S(t - 0.3), tilt: S(t - 0.7) * 0.025, lag: t, eye: i === 6 || i === 8 ? 1 : i === 7 ? 2 : 0 }, cfg.idle ? cfg.idle(t, i) : null) };
    });
    const walk = Array.from({ length: 8 }, (_, i) => {
      const t = i / 8 * P2;
      return { d: 72, p: Object.assign({}, base, { w: t, v: 1, lag: t * 2, y: cfg.fly ? S(t) * 1.4 : cfg.hop ? -Math.abs(S(t)) * 4.5 : -Math.abs(S(t)) * 1.1, tilt: cfg.fly ? 0.07 : C(t) * 0.03 }, cfg.walk ? cfg.walk(t, i) : null) };
    });
    const atkKeys = cfg.atkKeys || [
      { t: 0 },
      { t: 210, e: 'o', p: { x: -2.8, tilt: -0.10, a: -0.85, lag: 1.0 } },
      { t: 360, e: 'io', p: { x: -3.6, tilt: -0.13, br: 1.0, a: -1.0, eye: 3, lag: 1.8 } },
      { t: 460, e: 'i', p: { x: 4.5, tilt: 0.12, br: -0.8, a: 1.0, eye: 3, lag: 2.6 } },
      { t: 600, e: 'o', p: { x: 5.2, tilt: 0.14, a: 1.0, lag: 3.4 } },
      { t: 780, e: 'io', p: { x: 2.0, tilt: 0.04, a: 0.35, eye: 0, lag: 4.6 } },
      { t: 960, e: 'io', p: Object.assign({}, base, { lag: P2 }) }
    ];
    const attack = SL.keys(base, atkKeys, 10.42, ST); /* 960ms -> 10コマ */
    const hurt = SL.keys(base, [
      { t: 0, p: { eye: 3 } },
      { t: 90, e: 'o', p: { x: -3.2, y: 0.8, tilt: -0.16, a: -0.35, eye: 3, lag: 1.2 } },
      { t: 260, e: 'io', p: { x: -1.4, tilt: 0.05, eye: 2, lag: 2.2 } },
      { t: 470, e: 'io', p: Object.assign({}, base, { lag: 3.0 }) }
    ], 10.64, ST); /* 470ms -> 5コマ */

    const W = cfg.W || 110, H = cfg.H || 66, OX = cfg.OX || 48, OY = cfg.OY || 56;
    const draw = (f, p) => {
      p = Object.assign({}, base, p);
      const hi = f.scl() > 1.5;
      f.push().move(OX + p.x, OY);
      cfg.draw(f, p, hi);
      f.pop();
    };
    SL.chars[id] = { w: W, h: H, ox: OX, oy: OY, draw, base, step: cfg.step || 20, anims: { idle, walk, attack, hurt } };
    BODY[id] = [cfg.bw, cfg.bh];
    KIT[id] = { c: cfg.col, s: cfg.sh, blow: [cfg.blowT || 460, cfg.blowX || 36, cfg.blowY || -16], tall: cfg.bh };
  }

  /* ---- 1. 釣銭食い（3/4斜め昭和自販機＋薄荷側面＋電源コード尾＋下駄足・専用15色 tsu） ---- */
  register('tsurisen', {
    bw: 28, bh: 38, col: 'Y', sh: [42, 9, 0],
    draw(f, p, hi) {
      const Z = { コード: 10, 奥足: 18, 側面: 26, 正面: 34, 窓: 42, 手前足: 50, 天板蓋: 60, 目: 70, 硬貨: 80 };
      const EK = mkEK('tsBack', ['tsMain', 2], ['tsEye', 4], 'tsEye'), RF = ['tsRefl', -0.42, 3];
      const part = SL.stack(f, Z), by = p.y, sw = S(p.lag), open = p.a > 0 ? p.a * 4.5 : p.a < 0 ? -0.8 : 0;
      part('コード', () => {
        f.tube([[-12, -10 + by, 1.1], [-19 + sw, -12 + by, 1.1], [-22 + sw * 1.4, -19 + by, 1.0], [-18 + sw * 1.6, -21 + by, 1.2]], { mat: 'tsSide', sep: 7, bias: -0.3 });
        f.line([[-18 + sw * 1.6, -21 + by], [-21 + sw * 1.6, -22 + by]], { mat: 'tsGold', lvl: 6, w: 1 });
      });
      part('奥足', () => leg2(f, p, PI, 6, -8 + by, 'tsBack', 'tsBack', RF, 1));
      f.push().move(0, by).turn(p.tilt, 0, -6);
      part('側面', () => {
        f.shape([[-15, -29], [-6, -26.5], [-6, -7], [-15, -9]], { mat: 'tsSide', form: 'cylx', sep: 8, bias: -0.25, refl: RF, tex: (X, Y) => Y > -12 ? -1.1 : 0 });
        f.line([[-13, -18], [-8, -17]], { mat: 'tsSide', lvl: 1, w: 1 });
      });
      part('正面', () => {
        f.shape([[-6, -26.5], [13, -29], [14, -8], [-6, -7]], { mat: 'tsMain', form: 'cyly', sep: 9, cast: 2.2, castA: 1.4, refl: RF, tex: pTex(5, -0.7) });
        f.shape([[-5, -24.5], [12, -26.8], [12, -24.6], [-5, -22.6]], { mat: 'tsGold', lvl: 5, sep: 1 });
        f.shape([[-2, -12], [10, -12.5], [10, -9.5], [-2, -9]], { mat: 'tsBack', lvl: 1, sep: 1 });
      });
      part('窓', () => {
        f.shape([[-4, -22], [11, -24], [11, -14.5], [-4, -13.5]], { mat: 'tsBack', lvl: 0, sep: 2 });
        for (let i = 0; i < 3; i++) f.rect(-2.5 + i * 4.2, -17.5 - i * 0.4, 2.8, 3.2, { mat: i === 1 ? 'tsGold' : 'tsSide', lvl: 5, sep: 0.8 });
      });
      part('天板蓋', () => {
        f.push().move(-10, -29).turn(-open * 0.06);
        f.shape([[-5, -open], [4, -7.5 - open], [22, -7.8 - open], [24, -0.5 - open], [4, 2.0 - open]], { mat: 'tsMain', form: 'sphere', sep: 9, cast: 2.0, castA: 1.4, refl: RF });
        f.shape([[-4, -0.6 - open], [24, -1.0 - open], [23, 1.0 - open], [-3, 1.4 - open]], { mat: 'tsGold', lvl: 5, sep: 1.2 });
        f.ell(10, -8.5 - open, 2.4, 1.9, { mat: 'tsGold', form: 'sphere', sep: 3 });
        f.pop();
      });
      part('目', () => {
        drawEye(f, 0.5, -20.2 - open * 0.35, p.eye, EK, hi, 0);
        drawEye(f, 7.6, -21.0 - open * 0.35, p.eye, EK, hi, 1);
      });
      f.pop();
      part('手前足', () => leg2(f, p, 0, -4, -7 + by, 'tsMain', 'tsGold', RF, 0));
      part('硬貨', () => {
        if (p.a > 0.2) for (let i = 0; i < 3; i++) f.ell(14 + p.a * (5 + i * 6.5), -20 + S(i * 2 + p.lag) * 4, 2.1, 2.0, { mat: 'tsGold', lvl: 6, sep: 2 });
      });
      part.go();
    }
  });

  /* ---- 2. 薪割り（赤銅の蒸気猪トラクター＋鋸歯背びれ＋斧刃鼻先＋牙・専用15色 ino） ---- */
  register('inoshishi', {
    bw: 34, bh: 35, col: 'R', sh: [50, 10, 2],
    draw(f, p, hi) {
      const Z = { 奥輪: 10, 排気: 15, 胴: 25, 背びれ: 32, 頭斧: 45, 牙: 55, 目: 65, 手前輪: 75, 煙: 82 };
      const EK = mkEK('inIron', ['inMain', 2], ['inEye', 4], 'inEye'), RF = ['inRefl', -0.42, 3];
      const part = SL.stack(f, Z), by = p.y, a = p.a;
      part('奥輪', () => { wheel(f, -10, -5.5, 5.5, p.w, 'inBack', 'inIron', 1); wheel(f, 8, -6.5, 6.5, p.w, 'inBack', 'inIron', 1); });
      f.push().move(0, by).turn(p.tilt, 0, -6);
      part('排気', () => {
        f.tube([[-12, -19, 1.8], [-17, -26, 1.6], [-15, -31, 2.0]], { mat: 'inIron', sep: 7, refl: RF });
      });
      part('胴', () => {
        f.shape([[-16, -9], [-16, -20], [-6, -27], [8, -26], [14, -18], [13, -8], [-7, -7]], { mat: 'inMain', form: 'sphere', sep: 9, cast: 2.2, castA: 1.4, refl: RF, tex: pTex(5, -0.8) });
        f.line([[-14, -14], [12, -14]], { mat: 'inIron', lvl: 1, w: 1 });
      });
      part('背びれ', () => {
        for (let i = 0; i < 4; i++) f.shape([[-12 + i * 5.2, -23 - i * 0.6], [-9.5 + i * 5.2, -31 - (i & 1) * 1.5], [-6.5 + i * 5.2, -23.5 - i * 0.5]], { mat: 'inIron', sep: 6, bias: 0.15 });
      });
      f.push().move(10, -14).turn(a < 0 ? a * 0.34 : a * 0.16);
      part('頭斧', () => {
        f.shape([[-1, -10], [8, -7], [18, 0], [16, 6], [-1, 5.5]], { mat: 'inIron', form: 'cyly', sep: 9, cast: 2.0, castA: 1.4, refl: RF });
        f.line([[16.5, -0.5], [17.5, 5.8]], { mat: 'inTusk', lvl: 7, w: 1.5 });
      });
      part('牙', () => {
        f.shape([[5, 3.5], [10.5, 4.0], [14.5, -3.5], [8.5, 0.5]], { mat: 'inTusk', form: 'cyly', sep: 7, bias: 0.25 });
      });
      part('目', () => drawEye(f, 5.5, -3.2, p.eye, EK, hi, 0));
      f.pop(); f.pop();
      part('手前輪', () => { wheel(f, -12, -5.5, 5.5, p.w, 'inIron', 'inMain', 0); wheel(f, 6, -6.8, 6.8, p.w, 'inIron', 'inMain', 0); });
      part('煙', () => {
        if (a > 0.2) for (let i = 0; i < 3; i++) f.ell(-20 - i * 5.5, -28 - i * 2.5, 2.5 - i * 0.4, 2.0, { mat: 'inTusk', lvl: 6, sep: 2 });
      });
      part.go();
    }
  });

  /* ---- 3. 傘貸し（斜め3/4朱蛇の目傘＋提灯顔＋バネ一本足＋下駄・専用15色 kas） ---- */
  register('kasa', {
    bw: 26, bh: 38, col: 'V', sh: [34, 8, 1], hop: 1,
    draw(f, p, hi) {
      const Z = { バネ足: 15, 提灯顔: 30, 目: 45, 傘裏: 50, 傘骨: 60, 頂飾り: 72, 雨粒: 80 };
      const EK = mkEK('ksIron', ['ksMain', 2], ['ksEye', 4], 'ksEye'), RF = ['ksRefl', -0.42, 3];
      const part = SL.stack(f, Z), by = p.y, q = foot(p.w, 0, 3.8 * p.v, 2.8 * p.v);
      const o = 1 + p.a * 0.14 + S(p.lag) * 0.025, w = 17.5 * o;
      part('バネ足', () => {
        f.tube([[0, -13 + by, 1.7], [q[0] * 0.5, -7 + q[1] * 0.5, 1.5], [q[0], -1.8 + q[1], 1.7]], { mat: 'ksIron', sep: 8, refl: RF, tex: (X, Y, u) => ((u * 7) % 1 < 0.35 ? 1.4 : -0.8) });
        f.shape([[q[0] - 4.2, q[1] - 2.6], [q[0] + 5.6, q[1] - 2.6], [q[0] + 5.8, q[1] + 0.2], [q[0] - 4.0, q[1] + 0.2]], { mat: 'ksMain', form: 'cyly', sep: 6 });
      });
      part('提灯顔', () => {
        f.ell(0.5, -15.5 + by, 7.2, 6.0, { mat: 'ksLamp', form: 'sphere', sep: 9, cast: 1.8, castA: 1.3, refl: RF });
        f.ell(3.0, -15.2 + by, 4.2, 3.8, { mat: 'ksIron', lvl: 0, sep: 1.4 });
      });
      part('目', () => drawEye(f, 3.2, -15.3 + by, p.eye, EK, hi, 0));
      f.push().move(0, -18.2 + by).turn(S(p.lag) * 0.045 + p.a * 0.14 + p.tilt);
      part('傘裏', () => {
        f.ell(0, 1.0, w * 0.92, 3.0, { mat: 'ksBack', lvl: 1, sep: 2 });
      });
      part('傘骨', () => {
        f.shape([[-w, 0.5], [-w * 0.72, -9.5], [0, -15.2], [w * 0.72, -9.5], [w, 0.5], [w * 0.62, -1.6], [w * 0.3, 0.4], [0, -1.5], [-w * 0.32, 0.4], [-w * 0.65, -1.6]], { mat: 'ksMain', form: 'sphere', sep: 9, cast: 2.5, castA: 1.5, refl: RF });
        for (const k of [-0.62, -0.28, 0.12, 0.5]) f.line([[k * w, -0.5], [k * w * 0.48, -9], [0, -14.5]], { mat: 'ksBack', lvl: 1, w: 1 });
        f.line([[-w * 0.65, -6.5], [0, -7.8], [w * 0.65, -6.5]], { mat: 'ksLamp', on: 'ksMain', lvl: 6, w: 1.2 });
      });
      part('頂飾り', () => {
        f.tube([[0, -15.0, 1.2], [0, -18.0, 0.9]], { mat: 'ksEye', sep: 6, bias: 0.2 });
      });
      f.pop();
      part('雨粒', () => {
        if (p.a > 0.2) for (let i = 0; i < 5; i++) f.line([[-15 + i * 7.5, -15 + ((i * 5 + p.lag * 4) % 9)], [-16 + i * 7.5, -11 + ((i * 5 + p.lag * 4) % 9)]], { mat: 'ksRefl', lvl: 6, w: 1 });
      });
      part.go();
    }
  });

  /* ---- 4. 湯沸かし番（叩き銅茶釜＋熾火炉腹＋注ぎ口湯気＋鉄提げ手・専用15色 kam） ---- */
  register('kama', {
    bw: 30, bh: 36, col: 'R', sh: [44, 10, 0],
    draw(f, p, hi) {
      const Z = { 提げ手: 10, 奥脚: 18, 注ぎ口: 24, 釜胴: 32, 炉腹: 42, 蓋: 50, 目: 58, 手前脚: 65, 湯気: 75 };
      const EK = mkEK('kmIron', ['kmMain', 2], ['kmFire', 4], 'kmFire'), RF = ['kmRefl', -0.42, 3];
      const part = SL.stack(f, Z), by = p.y, lid = S(p.lag * 2) * 0.7 + max(0, p.a) * 2.2;
      part('奥脚', () => leg2(f, p, PI, 7, -8 + by, 'kmBack', 'kmIron', RF, 1));
      f.push().move(0, by).turn(p.tilt, 0, -6);
      part('提げ手', () => {
        f.tube([[-12, -21, 1.4], [-15, -30, 1.4], [-5, -35.5, 1.4], [6, -34.5, 1.4]], { mat: 'kmIron', sep: 7, refl: RF });
      });
      part('注ぎ口', () => {
        f.tube([[10, -15, 3.2], [17.5, -19, 2.4], [21.5, -25.5 - max(0, p.a) * 2.5, 1.9]], { mat: 'kmMain', sep: 8, cast: 1.8, castA: 1.3, refl: RF });
      });
      part('釜胴', () => {
        const sq = 1 + p.br * 0.03;
        f.ell(0, -17.5, 13.8 * sq, 11.4, { mat: 'kmMain', form: 'sphere', sep: 9, cast: 2.2, castA: 1.4, refl: RF, tex: pTex(5, -0.7) });
        f.line([[-12, -13], [12, -13]], { mat: 'kmBack', lvl: 1, w: 1 });
      });
      part('炉腹', () => {
        f.ell(3.2, -16.8, 7.0, 6.0, { mat: 'kmIron', form: 'sphere', sep: 5, cast: 1.4, castA: 1.1 });
        f.ell(3.5, -16.8, 5.2, 4.4, { mat: 'kmIron', lvl: 0, sep: 0 });
        f.shape([[0, -13.2], [1.2, -16.6], [3.6, -14.8], [5.8, -17.2], [7.2, -13.2]], { mat: 'kmFire', lvl: 5 + max(0, Math.round(p.a * 2)), sep: 0 });
      });
      part('蓋', () => {
        f.shape([[-8.5, -27 - lid], [-5.5, -30.8 - lid], [5.5, -30.8 - lid], [8.5, -27 - lid]], { mat: 'kmMain', form: 'cyly', sep: 8, cast: 1.5, castA: 1.2, refl: RF });
        f.ell(0, -32.2 - lid, 2.3, 1.8, { mat: 'kmFire', lvl: 5, sep: 3 });
      });
      part('目', () => {
        drawEye(f, 1.0, -19.2, p.eye, EK, hi, 0);
        drawEye(f, 6.2, -19.0, p.eye, EK, hi, 1);
      });
      part('湯気', () => {
        const n = p.a > 0.2 ? 4 : 2;
        for (let i = 0; i < n; i++) {
          const u = ((p.lag / P2) * 1.5 + i / n) % 1;
          f.ell(23 + u * (p.a > 0.2 ? 12 : 4.5), -27.5 - u * 8.5, 1.6 + u * 2.2, 1.3 + u * 1.8, { mat: 'kmSteam', lvl: 6, sep: 2 });
        }
      });
      f.pop();
      part('手前脚', () => leg2(f, p, 0, -7, -8 + by, 'kmIron', 'kmIron', RF, 0));
      part.go();
    }
  });

  /* ---- 5. 灯り盗み（羊皮紙蛾羽＋鉄格子街灯籠＋鉤爪・専用15色 aka） ---- */
  register('akari', {
    bw: 28, bh: 36, col: 'Y', sh: [32, 7, 0], fly: 1,
    draw(f, p, hi) {
      const Z = { 奥羽: 10, 鉤爪: 20, 籠芯: 30, 鉄枠: 40, 目: 50, 手前羽: 60 };
      const EK = mkEK('akIron', ['akBrass', 3], ['akLamp', 5], 'akLamp'), RF = ['akRefl', -0.42, 3];
      const part = SL.stack(f, Z), by = -6 + p.y + S(p.lag) * 1.5, fl = S(p.lag * 2) * 4.5 - p.a * 5.0;
      const wing = (s, back) => {
        f.shape([[s * 4, -20 + by], [s * 16, -28 + by - fl], [s * 20, -18 + by - fl * 0.5], [s * 12, -12 + by], [s * 5, -14 + by]], { mat: back ? 'akBack' : 'akWing', form: 'cyly', sep: 8, cast: back ? 0 : 1.8, castA: 1.3, refl: RF, tex: SL.tx.fold(5, 1.5, s) });
        f.line([[s * 5, -18 + by], [s * 17, -22 + by - fl]], { mat: 'akIron', lvl: 2, w: 1 });
      };
      part('奥羽', () => wing(1, 1));
      part('鉤爪', () => {
        f.tube([[-3, -6 + by, 1.1], [-5 + S(p.lag) * 2, 0.5 + by * 0.4, 0.9]], { mat: 'akIron', sep: 6 });
        f.tube([[3, -6 + by, 1.2], [7 + max(0, p.a) * 11, -0.5 + by * 0.4 - max(0, p.a) * 5, 1.0]], { mat: 'akBrass', sep: 7 });
      });
      f.push().move(0, by).turn(p.tilt, 0, -14);
      part('籠芯', () => {
        f.shape([[-7.5, -23], [7.5, -23], [8.5, -8], [-8.5, -8]], { mat: 'akLamp', lvl: p.a > 0.2 ? 6 : 4, sep: 4 });
        f.shape([[-5, -20], [6.5, -20], [6.5, -13.5], [-5, -13.5]], { mat: 'akIron', lvl: 0, sep: 1 });
      });
      part('鉄枠', () => {
        f.shape([[-8.5, -23], [-5, -28], [5, -28], [8.5, -23]], { mat: 'akIron', form: 'cyly', sep: 8, cast: 1.8, castA: 1.3, refl: RF });
        f.ell(0, -29.2, 2.2, 1.8, { mat: 'akBrass', lvl: 5, sep: 2 });
        f.shape([[-9, -8], [9, -8], [6, -4.5], [-6, -4.5]], { mat: 'akIron', form: 'cyly', sep: 7, refl: RF });
        for (const x of [-7.5, 0.2, 7.5]) f.line([[x, -23], [x, -8]], { mat: 'akIron', lvl: 2, w: 1 });
      });
      part('目', () => {
        drawEye(f, -0.5, -16.8, p.eye, EK, hi, 0);
        drawEye(f, 4.6, -16.6, p.eye, EK, hi, 1);
      });
      f.pop();
      part('手前羽', () => wing(-1, 0));
      part.go();
    }
  });

  /* ---- 6. 底さらい（緑青銅の深海潜水兜＋蛇腹管尾＋鉤爪腕・専用15色 sok） ---- */
  register('sokosarai', {
    bw: 31, bh: 37, col: 'B', sh: [46, 10, 0],
    draw(f, p, hi) {
      const Z = { ホース尾: 10, 奥脚: 18, 胴兜: 30, 窓枠: 42, 目: 52, 手前脚: 60, 腕爪: 72 };
      const EK = mkEK('soIron', ['soMain', 3], ['soEye', 4], 'soEye'), RF = ['soRefl', -0.42, 3];
      const part = SL.stack(f, Z), by = p.y, a = p.a, sw = S(p.lag);
      part('ホース尾', () => {
        f.tube([[-9, -15 + by, 1.8], [-17, -17 + by, 1.8], [-20, -9 + by + sw, 1.7], [-25, -7 + by + sw * 1.5, 1.5]], { mat: 'soIron', sep: 8, refl: RF, tex: (X, Y, u) => ((u * 11) % 1 < 0.38 ? -1.5 : 0.3) });
      });
      part('奥脚', () => leg2(f, p, PI, 6, -8 + by, 'soBack', 'soBack', RF, 1));
      f.push().move(0, by).turn(p.tilt, 0, -6);
      part('胴兜', () => {
        f.shape([[-10, -15], [10, -15], [11, -7.5], [-11, -7.5]], { mat: 'soIron', form: 'cylx', sep: 8, refl: RF });
        f.ell(0, -14.5, 12.2, 3.2, { mat: 'soVerd', form: 'cyly', sep: 6, cast: 1.5, castA: 1.2 });
        f.ell(0, -24.5, 12.5, 11.4, { mat: 'soMain', form: 'sphere', sep: 9, cast: 2.2, castA: 1.4, refl: RF, tex: pTex(5, -0.7) });
        f.shape([[-10, -29], [-4, -32], [-5, -26]], { mat: 'soVerd', on: 'soMain', lvl: 4, sep: 0 });
        f.shape([[-2.8, -36.8], [2.8, -36.8], [3.2, -34.2], [-3.2, -34.2]], { mat: 'soIron', lvl: 4, sep: 4 });
      });
      part('窓枠', () => {
        f.ell(4.5, -23.5, 8.0, 7.4, { mat: 'soMain', form: 'sphere', sep: 6, bias: 0.2, cast: 1.4, castA: 1.1 });
        f.ell(5.0, -23.2, 5.8, 5.4, { mat: 'soIron', lvl: 0, sep: 0 });
        f.line([[1.5, -26.5], [4.2, -28.0]], { mat: 'soEye', lvl: 6, w: 1 });
      });
      part('目', () => {
        drawEye(f, 2.6, -23.2, p.eye, EK, hi, 0);
        drawEye(f, 7.6, -23.0, p.eye, EK, hi, 1);
      });
      f.pop();
      part('手前脚', () => leg2(f, p, 0, -5, -8 + by, 'soMain', 'soMain', RF, 0));
      part('腕爪', () => {
        const hx = a < 0 ? -14 + a * 3 : -9 + a * 32, hy = a < 0 ? -19 + by + a * 4 : -12 + by - a * 3;
        f.tube([[-8, -14 + by, 2.4], [(hx - 8) / 2, (hy - 14 + by) / 2 + 4 * (1 - Math.abs(a)), 1.9], [hx, hy, 1.7]], { mat: 'soIron', sep: 8, cast: 1.8, castA: 1.3, refl: RF });
        for (const d of [-1, 0, 1]) f.tube([[hx, hy, 1.5], [hx + 5.5, hy + d * (a > 0.8 ? 1.5 : 3.2), 0.9]], { mat: 'soVerd', sep: 6 });
      });
      part.go();
    }
  });

  /* ---- 7. 殻かぶり（傾いたレトロCRTモニター殻＋紅カニ胴＆大鋏・専用15色 kar） ---- */
  register('karakaburi', {
    bw: 32, bh: 37, col: 'G', sh: [46, 10, -1],
    draw(f, p, hi) {
      const Z = { アンテナ: 10, 奥脚: 18, CRT殻: 30, 画面: 38, 手前脚: 46, カニ胴: 54, 目: 64, 大鋏: 74 };
      const EK = mkEK('krBack', ['krCrab', 2], ['krScr', 5], 'krScr'), RF = ['krRefl', -0.42, 3];
      const part = SL.stack(f, Z), by = p.y, a = p.a;
      part('奥脚', () => {
        for (let i = 0; i < 3; i++) {
          const q = foot(p.w, i * 2.1, 3.5 * p.v, 2.5 * p.v), lx = -10 + i * 8;
          f.tube([[lx, -8 + by, 1.6], [lx - 3.5 + q[0] * 0.5, -5 + q[1], 1.4], [lx - 4.5 + q[0], -0.4 + q[1], 1.1]], { mat: i & 1 ? 'krBack' : 'krCrab', sep: 7, bias: i & 1 ? -0.35 : 0 });
        }
      });
      f.push().move(0, by).turn(p.tilt - 0.06, -4, -14);
      part('アンテナ', () => {
        f.line([[-8, -32], [-13, -36.5]], { mat: 'krBack', lvl: 5, w: 1 });
        f.line([[-6, -32], [-2, -36.5]], { mat: 'krBack', lvl: 5, w: 1 });
      });
      part('CRT殻', () => {
        f.shape([[-16, -32], [6, -32], [10, -28], [10, -10], [6, -8], [-16, -9], [-18, -14], [-18, -28]], { mat: 'krHull', form: 'cyly', sep: 9, cast: 2.2, castA: 1.4, refl: RF, tex: pTex(6, -0.6) });
        for (let i = 0; i < 3; i++) f.ell(6.8, -28 + i * 3.8, 1.2, 1.2, { mat: i === 1 ? 'krCrab' : 'krBack', lvl: 4, sep: 1 });
      });
      part('画面', () => {
        f.shape([[-14, -29], [3.5, -29], [3.5, -13], [-14, -13]], { mat: 'krBack', lvl: 0, sep: 2 });
        for (let i = 0; i < 4; i++) f.rect(-12.5 + ((i * 4 + (p.lag * 2 | 0)) % 9), -27 + i * 3.2, 4.5, 1.1, { mat: 'krScr', lvl: 4, sep: 0 });
      });
      f.pop();
      part('カニ胴', () => {
        f.ell(9.5, -9.5 + by, 7.6, 5.6, { mat: 'krCrab', form: 'sphere', sep: 9, cast: 1.8, castA: 1.3, refl: RF });
        for (const ex of [7.5, 13.0]) f.tube([[ex, -12.5 + by, 1.0], [ex + 1.0, -18.2 + by, 0.95]], { mat: 'krCrab', sep: 6 });
      });
      part('目', () => {
        drawEye(f, 8.2, -19.2 + by, p.eye, EK, hi, 0);
        drawEye(f, 14.0, -19.0 + by, p.eye, EK, hi, 1);
      });
      part('大鋏', () => {
        const k = max(0, a) * 13, u = a < 0 ? -a * 5 : 0;
        f.tube([[13, -8 + by, 1.9], [18.5 + k, -11.5 + by - u, 1.7]], { mat: 'krCrab', sep: 8, cast: 1.6, castA: 1.2, refl: RF });
        f.shape([[16.5 + k, -12.5 + by - u], [22.5 + k, -18.5 + by - u], [28.5 + k, -14.5 + by - u], [23.5 + k, -12.2 + by - u], [28.0 + k, -9.2 + by - u], [21.5 + k, -6.5 + by - u]], { mat: 'krTrim', form: 'sphere', sep: 8, bias: 0.2 });
      });
      part.go();
    }
  });

  /* ---- 8. 道しるべ（苔むす御影石台座＋履帯＋藍＆山吹の双方向標識・専用15色 mic） ---- */
  register('michi', {
    bw: 28, bh: 40, col: 'G', sh: [42, 9, 0],
    draw(f, p, hi) {
      const Z = { 履帯: 15, 石台座: 26, 支柱: 34, 下標識: 44, 上標識: 56, 目: 68, 警報灯: 74 };
      const EK = mkEK('mcBack', ['mcBlue', 2], ['mcEye', 5], 'mcEye'), RF = ['mcRefl', -0.42, 3];
      const part = SL.stack(f, Z), by = p.y, a = p.a;
      part('履帯', () => {
        f.shape([[-12, -8], [12, -8], [15, -4.2], [12, -0.4], [-12, -0.4], [-15, -4.2]], { mat: 'mcBack', form: 'cyly', sep: 8, refl: RF });
        for (let i = 0; i < 3; i++) f.ell(-8 + i * 8, -4.2, 2.4, 2.4, { mat: 'mcRock', form: 'sphere', sep: 1.4 });
        for (let i = 0; i < 5; i++) { const lx = -11 + (((i * 4.8 + p.w * 2) % 22) + 22) % 22; f.rect(lx, -1.0, 2, 1, { mat: 'mcRock', lvl: 6 }); }
      });
      f.push().move(0, by).turn(p.tilt, 0, -6);
      part('石台座', () => {
        f.shape([[-10, -13], [10, -13], [11.5, -7.5], [-11.5, -7.5]], { mat: 'mcRock', form: 'cyly', sep: 8, cast: 1.8, castA: 1.3, refl: RF, tex: pTex(4, -0.8) });
        f.shape([[-9, -13], [-3, -13], [-4, -10.5], [-9.5, -10.5]], { mat: 'mcRefl', on: 'mcRock', lvl: 2, sep: 0 });
      });
      part('支柱', () => {
        f.tube([[0, -11, 2.4], [0, -34.0, 2.1]], { mat: 'mcRock', sep: 8, refl: RF });
      });
      part('下標識', () => {
        f.push().move(0, -18.5).turn(a > 0 ? -a * 0.3 : 0);
        f.shape([[12, -4.2], [-9.5, -4.2], [-16, 0], [-9.5, 4.2], [12, 4.2]], { mat: 'mcYel', form: 'cyly', sep: 8, cast: 1.6, castA: 1.2, refl: RF });
        for (let i = 0; i < 3; i++) f.rect(-5 + i * 4.5, -1.2, 2.6, 2.2, { mat: 'mcBack', lvl: 1 });
        f.pop();
      });
      part('上標識', () => {
        f.push().move(0, -28.5).turn(a > 0 ? a * 0.45 : a * 0.2);
        f.shape([[-13, -4.8], [10.5, -4.8], [18 + max(0, a) * 6, 0], [10.5, 4.8], [-13, 4.8]], { mat: 'mcBlue', form: 'cyly', sep: 9, cast: 2.0, castA: 1.4, refl: RF });
        f.line([[-11, -3.2], [9.5, -3.2]], { mat: 'mcRock', lvl: 7, w: 1 });
        drawEye(f, -1.5, 0.2, p.eye, EK, hi, 0);
        drawEye(f, 5.2, 0.2, p.eye, EK, hi, 1);
        f.pop();
      });
      part('警報灯', () => {
        f.ell(0, -35.8, 2.6, 2.2, { mat: 'mcEye', lvl: p.a > 0.2 ? 6 : 3, sep: 5 });
      });
      f.pop(); part.go();
    }
  });

  /* ---- 9. 改札守り（白琺瑯＆青緑帯の自動改札機＋紅白遮断扉＋切符・専用15色 kai） ---- */
  register('kaisatsu', {
    bw: 28, bh: 36, col: 'G', sh: [42, 9, 0],
    draw(f, p, hi) {
      const Z = { 奥輪: 10, 切符: 18, 筐体: 28, 表示窓: 38, 目: 48, 手前輪: 56, 遮断扉: 66 };
      const EK = mkEK('kaBack', ['kaTeal', 2], ['kaEye', 4], 'kaEye'), RF = ['kaRefl', -0.42, 3];
      const part = SL.stack(f, Z), by = p.y, o = max(0, p.a), c = p.a < 0 ? -p.a : 0;
      part('奥輪', () => wheel(f, -7, -3.8, 3.8, p.w, 'kaBack', 'kaHull', 1));
      f.push().move(0, by).turn(p.tilt, 0, -5);
      part('切符', () => {
        if (o > 0.15) f.rect(1, -38.5 + (1 - o) * 4, 4.2, 5.5, { mat: 'kaEye', lvl: 6, sep: 3 });
      });
      part('筐体', () => {
        f.shape([[-13, -29], [-9, -34.2], [8.5, -34.2], [11.5, -29], [11.5, -6], [-13, -6]], { mat: 'kaHull', form: 'cylx', sep: 9, cast: 2.2, castA: 1.4, refl: RF, tex: (X, Y) => ((Math.abs(Math.round(X)) % 4 === 0) ? -1.0 : (Math.abs(Math.round(Y)) % 5 === 0 ? 0.65 : 0)), grain: 0.55 });
        f.shape([[-13, -29], [-9, -34.2], [8.5, -34.2], [11.5, -29]], { mat: 'kaTeal', form: 'cyly', sep: 2 });
        f.rect(-12.5, -13, 23.5, 3.2, { mat: 'kaTeal', lvl: 4, sep: 0 });
        for (let i = 0; i < 3; i++) f.line([[-10, -9 + i * 1.4], [-1, -9 + i * 1.4]], { mat: 'kaBack', lvl: 2, w: 1 });
        f.rect(-2, -32.2, 8, 1.2, { mat: 'kaBack', lvl: 0 });
      });
      part('表示窓', () => {
        f.shape([[-7, -27], [9.5, -27], [9.5, -17], [-7, -17]], { mat: 'kaBack', lvl: 1, sep: 2, tex: (X, Y) => ((Math.abs(Math.round(Y)) % 3 === 0) ? 0.9 : 0) });
      });
      part('目', () => {
        drawEye(f, -1.5, -22.2, p.eye, EK, hi, 0);
        drawEye(f, 5.4, -22.0, p.eye, EK, hi, 1);
      });
      part('遮断扉', () => {
        f.push().move(8.5, -15.5).turn(-c * 0.72);
        f.shape([[-0.5, -3.5], [7 + o * 14, -4.5], [10 + o * 15, 0], [7 + o * 14, 4.5], [-0.5, 3.5]], { mat: 'kaRed', form: 'cyly', sep: 9, cast: 1.8, castA: 1.3, refl: RF });
        for (let i = 0; i < 2 + Math.round(o * 2); i++) f.rect(2 + i * 4.6, -2.5, 1.8, 5, { mat: 'kaHull', lvl: 7, sep: 0 });
        f.pop();
      });
      f.pop();
      part('手前輪', () => wheel(f, 6, -3.8, 3.8, p.w, 'kaTeal', 'kaHull', 0));
      part.go();
    }
  });

  /* ---- 10. 吸い込み番（薄荷丸胴＋硝子塵ドーム＋蛇腹ホース＆紅ノズル・専用15色 sui） ---- */
  register('suikomi', {
    bw: 34, bh: 34, col: 'B', sh: [48, 10, 2],
    draw(f, p, hi) {
      const Z = { 車台: 12, 本体: 24, 塵ドーム: 34, バイザー: 44, 目: 54, ホース: 64, 吸風: 74 };
      const EK = mkEK('suIron', ['suMain', 2], ['suEye', 4], 'suEye'), RF = ['suRefl', -0.42, 3];
      const part = SL.stack(f, Z), by = p.y, a = p.a;
      part('車台', () => {
        f.ell(-4, -5.0, 17, 4.8, { mat: 'suIron', form: 'cyly', sep: 8, refl: RF });
        wheel(f, -15, -3.6, 3.6, p.w, 'suIron', 'suMain', 0);
        wheel(f, 5, -3.6, 3.6, p.w, 'suIron', 'suMain', 0);
      });
      f.push().move(0, by).turn(p.tilt, 0, -5);
      part('本体', () => {
        f.shape([[-20, -14], [-15, -19.5], [8, -19.5], [13, -13], [11, -6.5], [-18, -6.5]], { mat: 'suMain', form: 'sphere', sep: 9, cast: 2.2, castA: 1.4, refl: RF, tex: (X, Y) => ((Math.abs(Math.round(X)) % 5 === 0) ? -0.9 : 0), grain: 0.5 });
        f.line([[-18, -10], [11, -10]], { mat: 'suMain', lvl: 7, w: 1.2 });
      });
      part('塵ドーム', () => {
        f.ell(-5.5, -20.5, 10.8, 7.6, { mat: 'suEye', form: 'sphere', sep: 7, bias: -0.6, refl: RF });
        for (let i = 0; i < 4; i++) {
          const u = p.lag * 2 + i * 1.6;
          f.ell(-5.5 + C(u) * 5.8, -20.5 + S(u) * 3.4, 1.3, 1.2, { mat: 'suIron', lvl: 5, sep: 0 });
        }
        f.line([[-12.5, -23.5], [-8.0, -26.0]], { mat: 'suEye', lvl: 7, w: 1 });
      });
      part('バイザー', () => {
        f.shape([[-1.5, -17.5], [10.5, -17.5], [10.5, -11.5], [-1.5, -11.5]], { mat: 'suIron', lvl: 0, sep: 1.5 });
      });
      part('目', () => {
        drawEye(f, 2.0, -14.5, p.eye, EK, hi, 0);
        drawEye(f, 7.2, -14.4, p.eye, EK, hi, 1);
      });
      const nx = 19 + max(0, a) * 10, ny = a < 0 ? -18 + a * 5 : -5 - max(0, a) * 2.5;
      part('ホース', () => {
        f.tube([[-4, -27.5, 2.2], [7, -32.5 + S(p.lag), 2.1], [16, -25.5, 2.1], [nx, ny - 4.5, 2.3]], { mat: 'suIron', sep: 8, cast: 1.8, castA: 1.3, refl: RF, tex: (X, Y, u) => ((u * 14) % 1 < 0.42 ? -1.4 : 0.4) });
        f.shape([[nx - 4, ny - 5.5], [nx + 4, ny - 5.5], [nx + 7.5, ny + 1.8], [nx - 6.5, ny + 1.8]], { mat: 'suRed', form: 'cyly', sep: 8, bias: 0.15, refl: RF });
      });
      part('吸風', () => {
        if (a > 0.2) for (let i = 0; i < 3; i++) f.line([[nx + 7 + i * 4, ny - 6 + i * 2.5], [nx + 12 + i * 4, ny - 6 + i * 2.5]], { mat: 'suEye', lvl: 7, w: 1 });
      });
      f.pop(); part.go();
    }
  });

  /* ---- 11. はためき（双発ローター＋波打つ生成り帆布シーツ幽霊・専用15色 hat） ---- */
  register('hatameki', {
    bw: 28, bh: 38, col: 'W', sh: [34, 7, 0], fly: 1,
    draw(f, p, hi) {
      const Z = { ローター: 12, シーツ布: 26, 留め具: 36, 本体頭: 48, 目: 58 };
      const EK = mkEK('htBlue', ['htBlue', 2], ['htEye', 4], 'htEye'), RF = ['htRefl', -0.42, 3];
      const part = SL.stack(f, Z), by = -2.5 + p.y + S(p.lag) * 1.2, w = max(0, p.a) * 11;
      part('ローター', () => {
        rotor(f, -12, -33.5 + by, 6.5, p.lag, 'htBlue', 'htClth');
        rotor(f, 12, -33.5 + by, 6.5, p.lag + 1, 'htBlue', 'htClth');
        f.tube([[-14, -29.0 + by, 1.4], [14, -29.0 + by, 1.4]], { mat: 'htBlue', sep: 6 });
      });
      part('シーツ布', () => {
        const L = [[-12.5, -28.0 + by], [12.5, -28.0 + by]], B = [];
        for (let i = 0; i <= 6; i++) {
          const u = i / 6;
          B.push([12.5 - u * 25 + w * (0.65 + u * 0.35) + S(p.lag * 2 + u * 5) * 2.2, -1.5 + by + S(p.lag * 2 + u * 6) * 2.0 - w * 0.45]);
        }
        f.shape(L.concat(B), { mat: 'htClth', form: 'cyly', sep: 9, cast: 2.0, castA: 1.3, refl: RF, tex: SL.tx.fold(6.5, 2.5, p.lag) });
        for (let i = 0; i < 3; i++) f.line([[-10 + w * i * 0.24, -22.0 + i * 5.8 + by], [10 + w * i * 0.28, -22.0 + i * 5.8 + by]], { mat: 'htBlue', on: 'htClth', lvl: 4, w: 1.2 });
      });
      part('留め具', () => {
        for (const x of [-10.5, 9.5]) f.rect(x, -30.0 + by, 2.2, 4.8, { mat: 'htRed', lvl: 4, sep: 2 });
      });
      part('本体頭', () => {
        f.shape([[-6.5, -33.5 + by], [6.5, -33.5 + by], [7.5, -25.0 + by], [-7.5, -25.0 + by]], { mat: 'htBlue', form: 'sphere', sep: 8, cast: 1.8, castA: 1.3, refl: RF });
        f.rect(-4.5, -31.5 + by, 10, 5.2, { mat: 'htBlue', lvl: 0, sep: 1 });
      });
      part('目', () => {
        drawEye(f, -1.2, -29.0 + by, p.eye, EK, hi, 0);
        drawEye(f, 3.6, -29.0 + by, p.eye, EK, hi, 1);
      });
      part.go();
    }
  });

  /* ---- 12. 客引き看板（山吹琺瑯ネオン電飾A看板＋紅矢印腕・専用15色 kya） ---- */
  register('kyakuhiki', {
    bw: 28, bh: 38, col: 'R', sh: [42, 9, 0],
    draw(f, p, hi) {
      const Z = { 奥脚: 12, 看板枠: 26, ネオン盤: 38, 電球: 48, 目: 56, 手前脚: 64, 矢印腕: 74 };
      const EK = mkEK('kyIron', ['kyGold', 2], ['kyEye', 3], 'kyEye'), RF = ['kyRefl', -0.42, 3];
      const part = SL.stack(f, Z), by = p.y, a = p.a;
      part('奥脚', () => leg2(f, p, PI, 6, -7 + by, 'kyIron', 'kyIron', RF, 1));
      f.push().move(0, by).turn(p.tilt + a * 0.16 + S(p.lag) * 0.03, 0, -6);
      part('看板枠', () => {
        f.shape([[-13, -34], [12, -35], [13.5, -7.5], [-12.5, -7]], { mat: 'kyGold', form: 'cylx', sep: 9, cast: 2.2, castA: 1.4, refl: RF, tex: pTex(4, -0.8) });
      });
      part('ネオン盤', () => {
        f.shape([[-10, -31.5], [9.5, -32.2], [10.5, -10.5], [-9.5, -10]], { mat: 'kyIron', lvl: 0, sep: 2 });
        for (let i = 0; i < 3; i++) f.rect(-7, -20.5 + i * 3.5, [13, 8.5, 11.5][i], 1.8, { mat: i === 1 ? 'kyRefl' : i === 2 ? 'kyRed' : 'kyEye', lvl: 4 + ((p.lag * 2 + i | 0) & 1), sep: 0 });
      });
      part('電球', () => {
        for (let i = 0; i < 5; i++) f.ell(-10 + i * 5.0, -33.5, 1.0, 1.0, { mat: 'kyEye', lvl: ((i + (p.lag * 2 | 0)) & 1) ? 7 : 3, sep: 0 });
      });
      part('目', () => {
        drawEye(f, -2.2, -26.5, p.eye, EK, hi, 0);
        drawEye(f, 4.5, -26.7, p.eye, EK, hi, 1);
      });
      f.pop();
      part('手前脚', () => leg2(f, p, 0, -6, -7 + by, 'kyIron', 'kyIron', RF, 0));
      part('矢印腕', () => {
        const k = max(0, a) * 12, u = a < 0 ? -a * 7 : 0;
        f.tube([[10, -20 + by, 1.7], [14.5 + k, -18 + by - u, 1.5]], { mat: 'kyIron', sep: 7 });
        f.shape([[13 + k, -21 + by - u], [19 + k, -21 + by - u], [19 + k, -25 + by - u], [26.5 + k, -18 + by - u], [19 + k, -11 + by - u], [19 + k, -15 + by - u], [13 + k, -15 + by - u]], { mat: 'kyRed', form: 'cyly', sep: 8, cast: 1.8, castA: 1.3, refl: RF });
      });
      part.go();
    }
  });

  /* ---- 13. 置き配（双発ドローン＋3/4斜め段ボール箱＋破れ覗き目・専用15色 oki） ---- */
  register('okihai', {
    bw: 28, bh: 36, col: 'Y', sh: [36, 8, 0], fly: 1,
    draw(f, p, hi) {
      const Z = { ローター: 12, 着陸脚: 20, 箱側: 28, 箱前: 38, 天面: 46, 覗き窓: 54, 目: 64 };
      const EK = mkEK('okIron', ['okBox', 2], ['okEye', 4], 'okEye'), RF = ['okRefl', -0.42, 3];
      const part = SL.stack(f, Z), by = -6 + p.y + S(p.lag) * 1.4 - (p.a < 0 ? -p.a * 4 : 0);
      part('ローター', () => {
        f.tube([[-14, -24.5 + by, 1.4], [14, -24.5 + by, 1.4]], { mat: 'okIron', sep: 6 });
        rotor(f, -14, -28 + by, 7.5, p.lag, 'okIron', 'okIron');
        rotor(f, 14, -28 + by, 7.5, p.lag + 1.2, 'okIron', 'okIron');
      });
      part('着陸脚', () => {
        for (const s of [-1, 1]) f.tube([[s * 6.5, -5.5 + by, 1.2], [s * (7.5 + max(0, p.a) * 4.5), 0 + by * 0.4, 1.1]], { mat: 'okIron', sep: 6 });
      });
      f.push().move(0, by).turn(p.tilt, 0, -14);
      part('箱側', () => {
        f.shape([[-13, -22], [-7, -20.5], [-7, -5], [-13, -6.5]], { mat: 'okBack', form: 'cylx', sep: 8, bias: -0.25, refl: RF });
      });
      part('箱前', () => {
        f.shape([[-7, -20.5], [12.5, -22], [12.5, -5.5], [-7, -5]], { mat: 'okBox', form: 'cyly', sep: 9, cast: 2.0, castA: 1.4, refl: RF, tex: (X, Y) => ((Math.abs(Math.round(Y)) % 3 === 0) ? -0.9 : 0), grain: 0.6 });
        f.rect(1, -21.5, 3.2, 16.5, { mat: 'okBox', lvl: 6, on: 'okBox', sep: 0 });
        f.rect(-5, -9.5, 5.2, 3.0, { mat: 'okRed', lvl: 6, sep: 0.8 });
        f.rect(7.5, -9.5, 2.6, 3.0, { mat: 'okRed', lvl: 3, sep: 0.8 });
      });
      part('天面', () => {
        f.shape([[-13, -22], [-7, -25.2], [12.5, -25.5], [12.5, -22], [-7, -20.5]], { mat: 'okBox', form: 'flat', lvl: 5, sep: 4 });
      });
      part('覗き窓', () => {
        f.shape([[-4.5, -17.8], [9.5, -18.5], [9.5, -12.0], [-4.5, -11.5]], { mat: 'okIron', lvl: 1, sep: 1.8, tex: (X, Y) => ((Math.abs(Math.round(Y)) % 3 === 0) ? 0.9 : 0) });
      });
      part('目', () => {
        drawEye(f, -0.4, -14.8, p.eye, EK, hi, 0);
        drawEye(f, 5.6, -15.0, p.eye, EK, hi, 1);
      });
      f.pop(); part.go();
    }
  });

  /* ---- 14. 缶つぶし（重機履帯＋濃青運転台＋油圧オーバーヘッド紅圧砕爪・専用15色 kan） ---- */
  register('kantsubushi', {
    bw: 34, bh: 38, col: 'R', sh: [50, 11, 1],
    draw(f, p, hi) {
      const Z = { 履帯: 15, 車体: 28, バイザー: 40, 目: 50, 油圧腕: 62, 圧砕爪: 74 };
      const EK = mkEK('knIron', ['knBlue', 2], ['knEye', 4], 'knEye'), RF = ['knYel', -0.45, 2];
      const part = SL.stack(f, Z), by = p.y, a = p.a, u = a < 0 ? -a : 0, d = max(0, a);
      part('履帯', () => {
        f.shape([[-16, -9.2], [11, -9.2], [14.5, -4.8], [11, -0.4], [-16, -0.4], [-19, -4.8]], { mat: 'knIron', form: 'cyly', sep: 9, refl: RF });
        for (let i = 0; i < 3; i++) f.ell(-12 + i * 9.5, -4.8, 2.8, 2.8, { mat: 'knBlue', form: 'sphere', sep: 1.5 });
      });
      f.push().move(0, by).turn(p.tilt, 0, -6);
      part('車体', () => {
        f.shape([[-15, -25.5], [8, -25.5], [10.5, -19], [10.5, -9], [-15, -9]], { mat: 'knBlue', form: 'cyly', sep: 9, cast: 2.2, castA: 1.4, refl: RF, tex: pTex(5, -0.7) });
        for (let i = 0; i < 4; i++) f.shape([[-13 + i * 5.4, -9.2], [-10.5 + i * 5.4, -12.4], [-8.5 + i * 5.4, -12.4], [-11 + i * 5.4, -9.2]], { mat: 'knYel', lvl: 5, sep: 0 });
      });
      part('バイザー', () => {
        f.shape([[-3.5, -23.5], [9.5, -23.5], [9.5, -15.5], [-3.5, -15.5]], { mat: 'knIron', lvl: 0, sep: 1.8 });
      });
      part('目', () => {
        drawEye(f, 0.4, -19.5, p.eye, EK, hi, 0);
        drawEye(f, 6.2, -19.5, p.eye, EK, hi, 1);
      });
      const cx = 17 + d * 8.5 - u * 10, cy = -30 - u * 4.5 + d * 15.5;
      part('油圧腕', () => {
        f.tube([[-9, -24.5, 3.0], [-4 - u * 3.5, -35 - u * 3 + d * 5, 2.7], [12 + d * 5 - u * 8.5, -34 - u * 3 + d * 8.5, 2.6]], { mat: 'knIron', sep: 9, cast: 2.0, castA: 1.4, refl: RF });
        f.tube([[11 + d * 5 - u * 8.5, -34 - u * 3 + d * 8.5, 2.2], [cx, cy + 1, 2.4]], { mat: 'knYel', sep: 7 });
      });
      part('圧砕爪', () => {
        f.shape([[cx - 6, cy], [cx + 7.5, cy], [cx + 8.5, cy + 9], [cx - 6, cy + 9]], { mat: 'knRed', form: 'cyly', sep: 9, cast: 2.0, castA: 1.4, refl: RF });
        for (let i = 0; i < 3; i++) f.rect(cx - 4.5 + i * 4.4, cy + 6.5, 2.6, 4.2, { mat: 'knIron', lvl: 5, sep: 1 });
      });
      f.pop(); part.go();
    }
  });

  /* ---- 15. 巻き尺（琥珀黄スパイラル巻尺蝸牛＋飛び出す目盛鋼帯・専用15色 mak） ---- */
  register('makijaku', {
    bw: 29, bh: 34, col: 'Y', sh: [42, 9, 0],
    draw(f, p, hi) {
      const Z = { 奥輪: 10, 鋼帯: 22, ケース: 34, ドラム窓: 46, 目: 56, 手前輪: 66 };
      const EK = mkEK('mkIron', ['mkYel', 2], ['mkEye', 4], 'mkEye'), RF = ['mkRefl', -0.42, 3];
      const part = SL.stack(f, Z), by = p.y, L = max(0, p.a) * 38, u = p.a < 0 ? -p.a * 2.5 : 0;
      part('奥輪', () => wheel(f, -8, -3.8, 3.8, p.w, 'mkIron', 'mkBack', 1));
      f.push().move(0, by).turn(p.tilt, 0, -5);
      part('鋼帯', () => {
        if (L > 2) {
          f.shape([[8, -9.2], [8 + L, -9.2], [8 + L, -5.2], [8, -5.2]], { mat: 'mkIron', form: 'flat', lvl: 6, sep: 5 });
          for (let i = 3; i < L; i += 4) f.rect(8 + i, -9.2, 1.0, i % 12 < 4 ? 3 : 2, { mat: i % 12 < 4 ? 'mkRed' : 'mkIron', lvl: 2 });
        }
        f.shape([[8 + L, -11.5], [11.5 + L, -11.5], [11.5 + L, -3.5], [8 + L, -3.5]], { mat: 'mkRed', form: 'cyly', sep: 6 });
      });
      part('ケース', () => {
        f.shape([[-14 - u, -7], [-14.5 - u, -20], [-7, -29.5], [4.5, -29.5], [11, -21], [11.5, -4], [-11, -4]], { mat: 'mkYel', form: 'sphere', sep: 9, cast: 2.2, castA: 1.4, refl: RF, tex: pTex(6, -0.7) });
      });
      part('ドラム窓', () => {
        f.ell(-1.5 - u, -17.5, 8.8, 8.4, { mat: 'mkIron', form: 'sphere', sep: 5 });
        f.ell(-1.5 - u, -17.5, 6.4, 6.2, { mat: 'mkIron', lvl: 0, sep: 0 });
        for (let i = 0; i < 6; i++) f.dot(-1.5 - u + C(i + p.w) * 7.6, -17.5 + S(i + p.w) * 7.2, { mat: 'mkIron', lvl: 6, lock: 1 });
      });
      part('目', () => {
        drawEye(f, -3.5 - u, -18.0, p.eye, EK, hi, 0);
        drawEye(f, 1.8 - u, -18.0, p.eye, EK, hi, 1);
      });
      f.pop();
      part('手前輪', () => wheel(f, 5, -3.8, 3.8, p.w, 'mkIron', 'mkYel', 0));
      part.go();
    }
  });

  /* ---- 16. 撮り逃げ（革張りクラシック三脚カメラ＋飛び出す閃光球＆絞りレンズ目・専用15色 tor） ---- */
  register('toriniga', {
    bw: 28, bh: 38, col: 'W', sh: [36, 8, 0],
    draw(f, p, hi) {
      const Z = { 奥三脚: 12, 手前三脚: 22, カメラ胴: 34, 天板閃光: 46, レンズ筒: 58, 目: 68, 閃光線: 78 };
      const EK = mkEK('trBack', ['trChrome', 3], ['trLens', 4], 'trLens'), RF = ['trRefl', -0.42, 3];
      const part = SL.stack(f, Z), by = p.y, b = -p.a * 2.2;
      const triLeg = (lx, ph, back) => {
        const q = foot(p.w, ph, 4.0 * p.v, 3.0 * p.v);
        f.tube([[0, -18 + by, 1.7], [lx * 0.55 + q[0] * 0.5, -9 + q[1] * 0.5, 1.4], [lx + q[0], -0.4 + q[1], 1.3]], { mat: back ? 'trBack' : 'trChrome', sep: 7, bias: back ? -0.35 : 0 });
      };
      part('奥三脚', () => triLeg(10, PI * 0.7, 1));
      part('手前三脚', () => { triLeg(-10, 0, 0); triLeg(1, PI * 1.4, 0); });
      f.push().move(b, by).turn(p.tilt + (p.a < 0 ? p.a * 0.14 : 0), 0, -20);
      part('カメラ胴', () => {
        f.shape([[-13, -32.2], [10.5, -32.2], [11.5, -18.5], [-13, -18.5]], { mat: 'trBody', form: 'cylx', sep: 9, cast: 2.2, castA: 1.4, refl: RF, tex: (X, Y) => ((((Math.round(X) + Math.round(Y)) & 1) ? -0.95 : 0.55)), grain: 0.7 });
        f.line([[-12, -22], [2, -22]], { mat: 'trChrome', lvl: 5, w: 1 });
        f.rect(-10, -27.5, 2.8, 2.8, { mat: 'trRed', lvl: 4, sep: 1 });
      });
      part('天板閃光', () => {
        f.shape([[-13, -32.2], [10.5, -32.2], [10.5, -29.2], [-13, -29.2]], { mat: 'trChrome', form: 'cyly', sep: 5, bias: 0.2 });
        f.shape([[-9, -36.5], [0, -36.5], [0, -32.0], [-9, -32.0]], { mat: 'trChrome', form: 'cylx', sep: 6 });
        f.rect(-7.8, -35.4, 6.4, 2.6, { mat: 'trLens', lvl: p.a > 0.2 ? 7 : 5, sep: 0 });
      });
      part('レンズ筒', () => {
        f.ell(7.2, -26.0, 7.2, 6.8, { mat: 'trChrome', form: 'sphere', sep: 8, cast: 1.8, castA: 1.3, refl: RF });
        f.ell(8.2, -26.0, 5.2, 4.9, { mat: 'trBack', lvl: 0, sep: 0 });
      });
      part('目', () => drawEye(f, 8.4, -26.0, p.eye, EK, hi, 0));
      part('閃光線', () => {
        if (p.a > 0.45) for (let i = 0; i < 6; i++) {
          const an = i / 6 * P2;
          f.line([[-4.5 + C(an) * 5.5, -36 + S(an) * 4.5], [-4.5 + C(an) * 11, -36 + S(an) * 8.5]], { mat: 'trLens', lvl: 7, w: 1 });
        }
      });
      f.pop(); part.go();
    }
  });

  /* ---- 17. 延長くらげ（氷蒼半透明傘＋紫紅タップ帯＋プラグ触手・専用15色 kur） ---- */
  register('kurage', {
    bw: 28, bh: 38, col: 'V', sh: [32, 7, 0], fly: 1,
    draw(f, p, hi) {
      const Z = { 触手コード: 16, 氷傘: 34, タップ帯: 48, 目: 60 };
      const EK = mkEK('kuBack', ['kuBell', 2], ['kuEye', 4], 'kuEye'), RF = ['kuRefl', -0.42, 3];
      const part = SL.stack(f, Z), by = -6 + p.y + S(p.lag) * 1.8, o = 1 + S(p.lag * 2) * 0.05 + p.a * 0.12;
      part('触手コード', () => {
        for (let i = 0; i < 4; i++) {
          const x = -8.5 + i * 5.6, sw = S(p.lag * 2 + i * 1.1) * 2.8, d = max(0, p.a) * (7 + i * 3.5);
          const tx = x - sw * 0.6 + d, ty = -3.8 + by * 0.4 - (i & 1) * 2.2 - d * 0.25;
          f.tube([[x, -15 + by, 1.3], [x + sw, -8 + by, 1.2], [tx, ty, 1.1]], { mat: i & 1 ? 'kuCord' : 'kuBack', sep: 7, refl: RF });
          f.rect(tx - 2.0, ty - 0.5, 4.4, 2.6, { mat: 'kuPlug', lvl: 5, sep: 3 });
          f.line([[tx - 1, ty + 2.1], [tx - 1, ty + 3.4]], { mat: 'kuCord', lvl: 6, w: 1 });
          f.line([[tx + 1.2, ty + 2.1], [tx + 1.2, ty + 3.4]], { mat: 'kuCord', lvl: 6, w: 1 });
        }
      });
      f.push().move(0, by).turn(p.tilt, 0, -20);
      part('氷傘', () => {
        f.shape([[-13.5 * o, -15], [-12.5 * o, -23.5], [-6.5, -30.0], [4, -30.5], [11.5 * o, -25], [14 * o, -15]], { mat: 'kuBell', form: 'sphere', sep: 9, cast: 2.2, castA: 1.4, refl: RF });
        f.ell(-4.5, -25.5, 3.2, 1.2, { mat: 'kuBell', lvl: 7, sep: 0 });
      });
      part('タップ帯', () => {
        f.shape([[-13.5, -16], [13.5, -16], [13.0, -12.2], [-13.0, -12.2]], { mat: 'kuCord', form: 'cyly', sep: 6 });
        for (let i = 0; i < 5; i++) f.rect(-10.5 + i * 4.8, -15.0, 2.2, 2.0, { mat: i === ((p.lag * 1.5 | 0) % 5) ? 'kuEye' : 'kuBack', lvl: 5, sep: 0 });
      });
      part('目', () => {
        drawEye(f, -0.2, -22.2, p.eye, EK, hi, 0);
        drawEye(f, 6.2, -22.0, p.eye, EK, hi, 1);
      });
      f.pop(); part.go();
    }
  });

  /* ---- 18. 車庫ねずみ（生成り＆翠帯の小型路面電車ねずみ＋ブリキ丸耳・専用15色 sha） ---- */
  register('shakoneko', {
    bw: 33, bh: 34, col: 'G', sh: [48, 10, 1],
    draw(f, p, hi) {
      const Z = { 針金尾: 10, 奥輪: 16, 車体: 28, 耳: 40, 窓顔: 48, 目: 58, 手前輪: 66, 髭: 74 };
      const EK = mkEK('shBack', ['shGrn', 2], ['shEye', 4], 'shEye'), RF = ['shRefl', -0.42, 3];
      const part = SL.stack(f, Z), by = p.y, sw = S(p.lag);
      part('針金尾', () => {
        f.tube([[-16, -11 + by, 1.3], [-23, -14 + by + sw * 1.8, 1.1], [-27, -8 + by + sw * 2.5, 0.9]], { mat: 'shBack', sep: 6 });
      });
      part('奥輪', () => { wheel(f, -9, -3.8, 3.8, p.w, 'shBack', 'shBody', 1); wheel(f, 8, -3.8, 3.8, p.w, 'shBack', 'shBody', 1); });
      f.push().move(0, by).turn(p.tilt, 0, -5);
      part('車体', () => {
        f.shape([[-17, -23.5], [12, -23.5], [15.5, -18], [15.5, -5.5], [-17, -5.5]], { mat: 'shBody', form: 'cyly', sep: 9, cast: 2.2, castA: 1.4, refl: RF, tex: (X, Y) => ((Math.abs(Math.round(X)) % 5 === 0) ? -1.0 : 0), grain: 0.5 });
        f.rect(-16.5, -12.5, 31.5, 6.2, { mat: 'shGrn', lvl: 4, sep: 0, tex: (X, Y) => ((Math.abs(Math.round(X)) % 4 === 0) ? -1.0 : (Math.abs(Math.round(Y)) % 3 === 0 ? 0.8 : 0)) });
        f.line([[-16.5, -13.0], [15, -13.0]], { mat: 'shEye', lvl: 5, w: 1 });
      });
      part('耳', () => {
        for (const [ex, b] of [[8.5, 1], [-3.5, 0]]) {
          f.ell(ex, -26.5, 4.4, 4.2, { mat: b ? 'shBack' : 'shBody', form: 'sphere', sep: 8, cast: 1.4, castA: 1.1, refl: RF });
          f.ell(ex + 0.5, -26.5, 2.4, 2.4, { mat: 'shPink', lvl: 4, sep: 0 });
        }
      });
      part('窓顔', () => {
        for (let i = 0; i < 3; i++) f.rect(-14.5 + i * 6.2, -20.8, 4.6, 5.5, { mat: 'shEye', lvl: 5, sep: 1 });
        f.shape([[4.5, -21.8], [14.2, -21.8], [14.2, -14.0], [4.5, -14.0]], { mat: 'shBack', lvl: 0, sep: 1.5 });
      });
      part('目', () => {
        drawEye(f, 7.6, -18.0, p.eye, EK, hi, 0);
        drawEye(f, 12.2, -17.8, p.eye, EK, hi, 1);
      });
      part('髭', () => {
        f.ell(15.6, -10.0, 2.0, 1.8, { mat: 'shPink', lvl: 5, sep: 2 });
        for (const s of [-1, 1]) f.line([[16, -9.5], [21.5, -9.5 + s * 2.2]], { mat: 'shBack', lvl: 5, w: 1 });
      });
      f.pop();
      part('手前輪', () => { wheel(f, -11, -3.8, 3.8, p.w, 'shGrn', 'shBody', 0); wheel(f, 6, -3.8, 3.8, p.w, 'shGrn', 'shBody', 0); });
      part.go();
    }
  });

  /* ---- 19. 夜ふかしラジオ（胡桃木箱＋真鍮スピーカー網＋発光文字盤＋伸縮アンテナ・専用15色 yof） ---- */
  register('yofukashi', {
    bw: 29, bh: 38, col: 'V', sh: [42, 9, 0],
    draw(f, p, hi) {
      const Z = { アンテナ: 10, 奥脚: 18, 木箱: 30, スピーカー: 42, 文字盤: 48, 目: 58, 手前脚: 66, 電波: 76 };
      const EK = mkEK('yfIron', ['yfBrass', 2], ['yfDial', 4], 'yfDial'), RF = ['yfRefl', -0.42, 3];
      const part = SL.stack(f, Z), by = p.y, a = p.a;
      part('奥脚', () => leg2(f, p, PI, 6, -7 + by, 'yfBack', 'yfIron', RF, 1));
      f.push().move(0, by).turn(p.tilt, 0, -6);
      part('アンテナ', () => {
        const ax = -14.5 - a * 2.0 + S(p.lag) * 1.1;
        f.line([[-8, -26.5], [ax, -34.2]], { mat: 'yfIron', lvl: 5, w: 1.3 });
        f.ell(ax, -35.0, 1.6, 1.6, { mat: 'yfDial', lvl: 2, sep: 2 });
      });
      part('木箱', () => {
        f.shape([[-14.5, -26.5], [-12, -29.5], [12, -29.5], [14.5, -26.5], [14.5, -7.5], [-14.5, -7.5]], { mat: 'yfWood', form: 'cylx', sep: 9, cast: 2.2, castA: 1.4, refl: RF, tex: (X, Y) => ((Math.abs(Math.round(Y)) % 3 === 0) ? -1.15 : (Math.abs(Math.round(X)) % 6 === 0 ? 0.65 : 0)), grain: 0.65 });
        f.line([[-12, -27.5], [12, -27.5]], { mat: 'yfBrass', lvl: 5, w: 1.2 });
      });
      part('スピーカー', () => {
        f.ell(-6.8, -16.2, 6.2, 6.0, { mat: 'yfBrass', form: 'sphere', sep: 5 });
        f.ell(-6.8, -16.2, 4.6 + max(0, a) * 0.8, 4.4 + max(0, a) * 0.8, { mat: 'yfIron', lvl: 1, sep: 0, tex: (X, Y) => ((Math.round(X) + Math.round(Y)) % 2 === 0 ? 1.5 : 0) });
      });
      part('文字盤', () => {
        f.shape([[1, -23.2], [12.5, -23.2], [12.5, -16.2], [1, -16.2]], { mat: 'yfIron', lvl: 0, sep: 1.5 });
        f.rect(1.2, -13.8, 11.2, 2.2, { mat: 'yfDial', lvl: 5, sep: 1 });
        f.rect(3 + ((S(p.lag) + 1) * 3.8 | 0), -14.5, 1.2, 3.6, { mat: 'yfDial', lvl: 1 });
        for (const kx of [3.5, 9.5]) f.ell(kx, -9.8, 1.6, 1.5, { mat: 'yfBrass', lvl: 5, sep: 1 });
      });
      part('目', () => {
        drawEye(f, 4.2, -19.8, p.eye, EK, hi, 0);
        drawEye(f, 9.6, -19.6, p.eye, EK, hi, 1);
      });
      part('電波', () => {
        if (a > 0.2) for (let i = 1; i <= 3; i++) {
          const r = 4 + i * 4.5 * a;
          f.line([[14 + r * 0.65, -16 - r * 0.65], [14 + r, -16], [14 + r * 0.65, -16 + r * 0.65]], { mat: 'yfDial', lvl: 6, w: 1.2 });
        }
      });
      f.pop();
      part('手前脚', () => leg2(f, p, 0, -6, -7 + by, 'yfIron', 'yfIron', RF, 0));
      part.go();
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
