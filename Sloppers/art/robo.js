/* 通常敵19体。全個体が専用15色パレット・斜め3/4複合造形・SL.stack厳密Z層・cast落ち影・refl照り返し・
   手打ち4表情stamp目（高倍率時はベクター目）・33コマ（待機10/歩行8/攻撃10/被弾5）の個体別SL.keysを備える。 */
(function (G) {
  'use strict';
  const SL = G.SL = G.SL || {}, S = Math.sin, C = Math.cos, PI = Math.PI, P2 = PI * 2, max = Math.max;
  SL.chars = SL.chars || {}; SL.BODY = SL.BODY || {}; SL.foeKit = SL.foeKit || {};
  const BODY = SL.BODY, KIT = SL.foeKit;

  /* 共通: 通常敵用 非黒目・モチーフ別 5表情アイ（0:通常 / 1:半減光 / 2:消灯 / 3:強撃白熱 / 4:被弾×エラー） */
  const ROBO_EYE = {
    lamp: {
      n: { 0: ['.gg.', 'gWgg', 'gggg', '.gg.'], 1: ['....', 'gggg', 'gggg', '....'], 2: ['....', '....', 'bbbb', '....'], 3: ['gWWg', 'WWWW', 'WWWW', 'gWWg'], 4: ['W..W', '.gg.', '.gg.', 'W..W'] },
      f: { 0: ['.g.', 'gWg', 'ggg', '.g.'], 1: ['...', 'ggg', 'ggg', '...'], 2: ['...', '...', 'bbb', '...'], 3: ['gWg', 'WWW', 'WWW', 'gWg'], 4: ['W.W', '.g.', 'W.W', '...'] }
    },
    slit: {
      n: { 0: ['KK...', 'KWgK.', '.KgWK', '..KK.'], 1: ['.....', 'KKKK.', '.KggK', '..KK.'], 2: ['.....', '.....', '.KKK.', '.....'], 3: ['gg...', 'gWWg.', '.gWWg', '..gg.'], 4: ['W..K.', '.KgW.', '.Kg..', 'W..W.'] },
      f: { 0: ['.KK', 'KgK', 'WgK', '.K.'], 1: ['...', 'KKK', 'ggK', '...'], 2: ['...', '...', 'KKK', '...'], 3: ['.gg', 'gWg', 'WWg', '.g.'], 4: ['W.K', '.g.', 'W.W', '...'] }
    },
    furnace: {
      n: { 0: ['.KK.', 'KWWK', 'KggK', '.KK.'], 1: ['.KK.', 'KKKK', 'KggK', '.KK.'], 2: ['.KK.', 'KKKK', 'KbbK', '.KK.'], 3: ['.gg.', 'gWWg', 'gWWg', '.gg.'], 4: ['.KK.', 'KWKW', 'KKgK', '.KK.'] },
      f: { 0: ['KK.', 'WgK', 'ggK', 'KK.'], 1: ['KK.', 'KKK', 'ggK', 'KK.'], 2: ['KK.', 'KKK', 'bbK', 'KK.'], 3: ['gg.', 'WWg', 'WWg', 'gg.'], 4: ['KK.', 'WKW', 'KgK', 'KK.'] }
    },
    optic: {
      n: { 0: ['.KKK.', 'KbWWK', 'KbggK', 'KgggK', '.KKK.'], 1: ['.KKK.', 'KKKKK', 'KbggK', 'KKKKK', '.KKK.'], 2: ['.KKK.', 'KKKKK', 'KbbbK', 'KKKKK', '.KKK.'], 3: ['.ggg.', 'gWWWg', 'gWggW', 'gWWWg', '.ggg.'], 4: ['.KKK.', 'KWKWK', 'KKgKK', 'KWKWK', '.KKK.'] },
      f: { 0: ['.KK.', 'KbWK', 'KggK', '.KK.'], 1: ['.KK.', 'KKKK', 'KggK', '.KK.'], 2: ['.KK.', 'KKKK', 'KbbK', '.KK.'], 3: ['.gg.', 'gWWg', 'gWgg', '.gg.'], 4: ['.KK.', 'KWKW', 'KKgK', '.KK.'] }
    }
  };
  const mkEK = (K, b, g, W) => ({ K: [K, 0], b: [b[0], b[1]], g: [g[0], g[1]], W: [W, 7] });
  function drawRoboEye(f, x, y, e, kind, ek, hi, far) {
    const set = ROBO_EYE[kind] || ROBO_EYE.lamp;
    if (!hi) {
      const tbl = far ? set.f : set.n;
      const rows = tbl[e] !== undefined ? tbl[e] : tbl[0];
      f.stamp(rows, x - rows[0].length / 2, y - rows.length / 2, ek, { rim: kind === 'lamp' ? 0 : 1 });
      return;
    }
    const dk = ek.K[0], bm = ek.b[0], gm = ek.g[0], wm = ek.W[0];
    const rx = far ? 1.4 : kind === 'slit' ? 2.2 : 1.9, ry = far ? 1.3 : kind === 'slit' ? 1.2 : 1.75;
    if (e === 2) { f.line([[x - rx, y], [x + rx, y]], { mat: bm, lvl: ek.b[1], w: 1.1 }); return; }
    if (e === 4) {
      f.line([[x - rx * 0.75, y - ry * 0.75], [x + rx * 0.75, y + ry * 0.75]], { mat: wm, lvl: 7, w: 1.0 });
      f.line([[x + rx * 0.75, y - ry * 0.75], [x - rx * 0.75, y + ry * 0.75]], { mat: wm, lvl: 7, w: 1.0 });
      return;
    }
    const half = e === 1, boost = e === 3;
    if (kind === 'slit') {
      const sl = far ? -0.35 : 0.6, h = half ? 0.5 : boost ? 1.15 : 0.82;
      f.shape([[x - rx, y - sl - h], [x + rx, y + sl - h], [x + rx, y + sl + h], [x - rx, y - sl + h]], { mat: boost ? wm : gm, lvl: boost ? 7 : ek.g[1], sep: 1, raw: 1 });
      if (!half) f.line([[x - rx * 0.7, y - sl * 0.7], [x + rx * 0.5, y + sl * 0.5]], { mat: wm, lvl: 7, w: 0.9 });
      return;
    }
    if (kind !== 'lamp') f.ell(x, y, rx + 0.3, (half ? ry * 0.5 : ry) + 0.3, { mat: dk, lvl: 0, sep: 1 });
    f.ell(x, y, rx * (boost ? 0.95 : 0.85), half ? ry * 0.36 : ry * (boost ? 0.95 : 0.82), { mat: gm, lvl: boost ? 6 : ek.g[1], sep: 0 });
    f.ell(x - rx * 0.28, y - ry * 0.26, rx * (boost ? 0.55 : 0.36), ry * (boost ? 0.5 : 0.34), { mat: wm, lvl: 7, sep: 0 });
  }
  const foot = (w, ph, st, lf) => { const a = w + ph; return [S(a) * st, -max(0, C(a)) * lf]; };
  const pTex = (sp, s) => (X, Y) => ((Math.abs(Math.round(X)) % sp === 0) && (Math.abs(Math.round(Y)) % sp === 0)) ? (s || -1.1) : 0;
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
      { t: 0, p: { eye: 4 } },
      { t: 90, e: 'o', p: { x: -3.2, y: 0.8, tilt: -0.16, a: -0.35, eye: 4, lag: 1.2 } },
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

  /* ---- 1. 釣銭食い（3/4見下ろし昭和自販機・薄荷側面＋朱赤正面＋底内蔵2脚＋LED双光点・専用15色 tsu） ---- */
  register('tsurisen', {
    bw: 28, bh: 38, col: 'Y', sh: [42, 9, 0],
    draw(f, p, hi) {
      /* 3D深度解析: 自販機底面の内側から脚が生えるため、奥足・手前足ともに筐体より奥Zへ配置して付け根を隠す */
      const Z = { コード: 10, 奥足: 16, 手前足: 22, 筐体: 34, 窓: 44, 天板蓋: 58, 目: 70, 硬貨: 80 };
      const EK = mkEK('tsBack', ['tsMain', 2], ['tsEye', 4], 'tsEye'), RF = ['tsRefl', -0.42, 3];
      const cam = SL.cam3(-1.04, -0.24, 0, -2.5);
      f.grain = 0.65; f.soft = 1;
      const part = SL.stack(f, Z), by = p.y, sw = S(p.lag), open = p.a > 0 ? p.a * 4.5 : p.a < 0 ? -0.6 : 0;
      part('コード', () => {
        cam.tube(f, [[-8, -11 + by, 4.5, 1.1], [-15 + sw, -12 + by, 7.5, 1.0], [-19 + sw * 1.4, -19 + by, 8.5, 0.9], [-16 + sw * 1.6, -22 + by, 7.0, 1.1]], { mat: 'tsSide', sep: 7, bias: -0.3 });
        const tip = cam.xy(-16 + sw * 1.6, -22 + by, 7.0);
        f.line([tip, [tip[0] - 2.6, tip[1] - 1.2]], { mat: 'tsGold', lvl: 6, w: 1 });
      });
      const leg3D = (lz, ph, back) => {
        const q = foot(p.w, ph, 3.8 * p.v, 2.8 * p.v);
        const fx = q[0], fy = q[1];
        cam.tube(f, [[0, -9 + by, lz, 1.9], [fx * 0.5, (-9 + by + fy) * 0.5, lz, 1.7], [fx, fy - 2.0, lz, 1.6]], { mat: back ? 'tsBack' : 'tsMain', sep: 8, cast: back ? 0 : 1.4, castA: 1.2, refl: RF, bias: back ? -0.35 : 0.05 });
        cam.box(f, fx - 2.5, fy - 2.6, lz - 2.1, fx + 4.2, fy, lz + 2.1, { mat: back ? 'tsBack' : 'tsGold', sep: 5, bias: back ? -0.35 : 0.1 });
      };
      part('奥足', () => leg3D(-5.2, PI, 1));
      part('手前足', () => leg3D(5.2, 0, 0));
      f.push().move(0, by).turn(p.tilt, 0, -6);
      part('筐体', () => {
        cam.box(f, -8.5, -26.5, -9.5, 8.5, -7.5, 9.5, { mat: 'tsMain', side: 'tsSide', front: 'tsMain', top: 'tsMain', sep: 9, cast: 2.4, castA: 1.5, refl: RF, tex: pTex(5, -0.65) });
        /* 側面→正面をぐるりと回る真鍮装飾帯 */
        cam.face(f, [[-8.6, -24.5, 9.7], [8.7, -24.5, 9.7], [8.7, -22.5, 9.7], [-8.6, -22.5, 9.7]], { mat: 'tsGold', lvl: 5, sep: 1.2 });
        cam.face(f, [[8.7, -24.5, 9.7], [8.7, -24.5, -9.7], [8.7, -22.5, -9.7], [8.7, -22.5, 9.7]], { mat: 'tsGold', lvl: 4, sep: 1.2 });
        /* 釣銭取出口スリット */
        cam.face(f, [[8.8, -12.0, 5.2], [8.8, -12.0, -5.2], [8.8, -9.2, -5.2], [8.8, -9.2, 5.2]], { mat: 'tsBack', lvl: 0, sep: 1.2 });
      });
      part('窓', () => {
        /* 暗い商品陳列窓＋中身の缶3本 */
        cam.face(f, [[8.8, -21.6, 7.6], [8.8, -21.6, -7.6], [8.8, -13.4, -7.6], [8.8, -13.4, 7.6]], { mat: 'tsBack', lvl: 0, sep: 2 });
        for (let i = 0; i < 3; i++) {
          const cz = 4.6 - i * 4.6;
          cam.face(f, [[9.0, -17.2, cz + 1.5], [9.0, -17.2, cz - 1.5], [9.0, -13.8, cz - 1.5], [9.0, -13.8, cz + 1.5]], { mat: i === 1 ? 'tsGold' : 'tsSide', lvl: 5, sep: 0.8 });
        }
      });
      part('天板蓋', () => {
        const oy = -open, hn = cam.xy(-8.5, -26.5, 0);
        f.push().turn(-open * 0.055, hn[0], hn[1]);
        /* 3/4立体がま口天板（側面・正面・天面＋金縁＋丸ツマミ） */
        cam.box(f, -9.2, -32.2 + oy, -10.2, 9.2, -26.5 + oy, 10.2, { mat: 'tsMain', side: 'tsMain', front: 'tsMain', top: 'tsMain', topBias: 0.45, sep: 9, cast: 2.2, castA: 1.5, refl: RF });
        cam.face(f, [[-9.4, -27.5 + oy, 10.4], [9.4, -27.5 + oy, 10.4], [9.4, -25.8 + oy, 10.4], [-9.4, -25.8 + oy, 10.4]], { mat: 'tsGold', lvl: 6, sep: 1.2 });
        cam.face(f, [[9.4, -27.5 + oy, 10.4], [9.4, -27.5 + oy, -10.4], [9.4, -25.8 + oy, -10.4], [9.4, -25.8 + oy, 10.4]], { mat: 'tsGold', lvl: 5, sep: 1.2 });
        const kn = cam.xy(0.5, -34.0 + oy, 0);
        f.ell(kn[0], kn[1], 2.5, 1.9, { mat: 'tsGold', form: 'sphere', sep: 3 });
        f.pop();
      });
      part('目', () => {
        /* 暗い表示窓の奥で温かく灯るLED双光点（黒目ゼロ！） */
        const eN = cam.xy(9.1, -19.2 - open * 0.25, 3.6), eF = cam.xy(9.1, -19.2 - open * 0.25, -3.6);
        drawRoboEye(f, eN[0], eN[1], p.eye, 'lamp', EK, hi, 0);
        drawRoboEye(f, eF[0], eF[1], p.eye, 'lamp', EK, hi, 1);
      });
      f.pop();
      part('硬貨', () => {
        if (p.a > 0.2) for (let i = 0; i < 3; i++) f.ell(14 + p.a * (5 + i * 6.5), -20 + S(i * 2 + p.lag) * 4, 2.1, 2.0, { mat: 'tsGold', lvl: 6, sep: 2 });
      });
      part.go();
    }
  });

  /* ---- 2. 薪割り（3/4斜め前 赤銅蒸気猪トラクター・V字鉄斧ヘッド＋両牙＋スリット眼・専用15色 ino） ---- */
  register('inoshishi', {
    bw: 34, bh: 35, col: 'R', sh: [50, 10, 2],
    draw(f, p, hi) {
      const Z = { 奥輪: 10, 排気: 16, 胴: 28, 背びれ: 35, 手前輪: 42, 奥牙: 48, 頭斧: 54, 手前牙: 62, 目: 68, 煙: 78 };
      const EK = mkEK('inIron', ['inMain', 2], ['inEye', 4], 'inEye'), RF = ['inRefl', -0.42, 3];
      const cam = SL.cam3(-0.58, -0.22, 0, -2.8);
      f.grain = 0.68; f.soft = 1;
      const part = SL.stack(f, Z), by = p.y, a = p.a;
      const wheel3D = (wx, wz, r, back) => {
        const c = cam.xy(wx, -r, wz), rx = r * 0.84, ry = r;
        f.ell(c[0], c[1], rx, ry, { mat: back ? 'inBack' : 'inIron', form: 'sphere', sep: 7, bias: back ? -0.35 : -0.1, cast: back ? 0 : 1.3, castA: 1.1 });
        f.ell(c[0], c[1], rx * 0.54, ry * 0.54, { mat: back ? 'inIron' : 'inMain', form: 'sphere', sep: 1.2, bias: back ? -0.3 : 0.15 });
        for (let i = 0; i < 3; i++) {
          const an = p.w + i * P2 / 3;
          f.dot(c[0] + C(an) * rx * 0.72, c[1] + S(an) * ry * 0.72, { mat: 'inMain', lvl: 6, lock: 1 });
        }
      };
      part('奥輪', () => { wheel3D(-10, -7.8, 5.0, 1); wheel3D(5.5, -7.8, 6.0, 1); });
      f.push().move(0, by).turn(p.tilt, 0, -6);
      part('排気', () => {
        cam.tube(f, [[-11, -18, -2.0, 1.7], [-16.5, -25.5, -3.5, 1.5], [-14.5, -30.5, -3.5, 1.9]], { mat: 'inIron', sep: 7, refl: RF });
      });
      /* 3/4斜め前の樽型赤銅ボイラー胴 */
      part('胴', () => {
        const bk = cam.xy(-12, -16.5, 0), fr = cam.xy(6.5, -16.5, 0);
        f.shape([
          [bk[0] - 5.5, bk[1] + 7.2], [bk[0] - 6.0, bk[1] - 6.0], [bk[0] + 1.5, bk[1] - 10.0],
          [fr[0] + 2.5, fr[1] - 9.8], [fr[0] + 7.2, fr[1] - 2.0], [fr[0] + 5.0, fr[1] + 7.6],
          [bk[0] + 1.0, bk[1] + 8.5]
        ], { mat: 'inMain', form: 'sphere', sep: 9, cast: 2.2, castA: 1.4, refl: RF, tex: pTex(5, -0.75) });
        /* 曲面に沿う補強帯 */
        cam.line(f, [[-12, -14, 7.6], [6, -14, 7.6]], { mat: 'inIron', lvl: 1, w: 1.2 });
      });
      part('背びれ', () => {
        for (let i = 0; i < 4; i++) {
          const sx = -10.5 + i * 4.8;
          cam.face(f, [[sx, -23.5, 0], [sx + 2.2, -30.5 - (i & 1) * 1.4, 0], [sx + 4.4, -23.5, 0]], { mat: 'inIron', sep: 6, bias: 0.15 });
        }
      });
      /* 3/4 V字くさび形の重鉄斧刃ヘッド＋左右一対の牙＋ツイン紅熱スリット眼 */
      const hp = cam.xy(8.5, -14.5, 0);
      f.push().turn(a < 0 ? a * 0.30 : a * 0.16, hp[0], hp[1]);
      part('奥牙', () => {
        cam.tube(f, [[10.0, -11.5, -5.0, 1.4], [14.5, -12.0, -6.2, 1.1], [16.5, -16.8, -6.2, 0.5]], { mat: 'inTusk', sep: 6, bias: -0.25 });
      });
      part('頭斧', () => {
        const tipTop = [22.5, -15.5, 0], tipBot = [21.5, -8.5, 0];
        /* 右斜面（奥側・少し暗く） */
        cam.face(f, [[7.5, -23.0, -6.5], tipTop, tipBot, [7.5, -9.2, -6.5]], { mat: 'inIron', form: 'cyly', sep: 8, bias: -0.25, refl: RF });
        /* 左斜面（手前側・明るく） */
        cam.face(f, [[7.5, -23.0, 6.5], tipTop, tipBot, [7.5, -9.2, 6.5]], { mat: 'inIron', form: 'cyly', sep: 9, cast: 2.0, castA: 1.4, bias: 0.18, refl: RF });
        /* 天面（ひさし） */
        cam.face(f, [[7.5, -23.0, -6.5], [7.5, -23.0, 6.5], tipTop], { mat: 'inIron', form: 'flat', sep: 4, bias: 0.35 });
        /* 中央の鋭い白熱斧刃エッジ */
        cam.line(f, [tipTop, tipBot], { mat: 'inTusk', lvl: 7, w: 1.5 });
      });
      part('手前牙', () => {
        cam.tube(f, [[11.5, -11.5, 5.2, 1.5], [16.8, -12.2, 6.4, 1.2], [19.5, -17.5, 6.6, 0.55]], { mat: 'inTusk', sep: 7, bias: 0.25, cast: 1.2, castA: 1.1 });
      });
      part('目', () => {
        const eN = cam.xy(14.0, -17.2, 4.4), eF = cam.xy(15.5, -17.2, -3.8);
        drawRoboEye(f, eN[0], eN[1], p.eye, 'slit', EK, hi, 0);
        drawRoboEye(f, eF[0], eF[1], p.eye, 'slit', EK, hi, 1);
      });
      f.pop(); f.pop();
      part('手前輪', () => { wheel3D(-10, 7.8, 5.2, 0); wheel3D(5.5, 7.8, 6.4, 0); });
      part('煙', () => {
        if (a > 0.2) {
          const st = cam.xy(-15.5, -31.5, -3.5);
          for (let i = 0; i < 3; i++) f.ell(st[0] - i * 5.2, st[1] - i * 2.4, 2.4 - i * 0.4, 1.9, { mat: 'inTusk', lvl: 6, sep: 2 });
        }
      });
      part.go();
    }
  });

  /* ---- 3. 傘貸し（3/4見下ろし朱蛇の目傘＋提灯顔＋光学単眼＋進行方向鉄下駄・専用15色 kas） ---- */
  register('kasa', {
    bw: 26, bh: 38, col: 'V', sh: [34, 8, 1], hop: 1,
    draw(f, p, hi) {
      const Z = { バネ足: 14, 提灯顔: 28, 目: 42, 傘裏: 50, 傘骨: 62, 頂飾り: 72, 雨粒: 82 };
      const EK = mkEK('ksIron', ['ksMain', 2], ['ksEye', 4], 'ksEye'), RF = ['ksRefl', -0.42, 3];
      const cam = SL.cam3(-0.78, -0.24, 0, -2.0);
      f.grain = 0.65; f.soft = 1;
      const part = SL.stack(f, Z), by = p.y, q = foot(p.w, 0, 3.8 * p.v, 2.8 * p.v);
      const o = 1 + p.a * 0.14 + S(p.lag) * 0.025, w = 17.2 * o;
      part('バネ足', () => {
        cam.tube(f, [[0, -13 + by, 0, 1.7], [q[0] * 0.5, -7 + q[1] * 0.5, 0, 1.5], [q[0], -2.0 + q[1], 0, 1.6]], { mat: 'ksIron', sep: 8, refl: RF, tex: (X, Y, u) => ((u * 7) % 1 < 0.35 ? 1.4 : -0.8) });
        /* 3/4進行方向(+X)を向く二本歯鉄下駄 */
        cam.box(f, q[0] - 4.0, q[1] - 2.8, -2.8, q[0] + 5.2, q[1], 2.8, { mat: 'ksMain', sep: 6, bias: 0.1 });
      });
      part('提灯顔', () => {
        const c = cam.xy(0, -15.5 + by, 0);
        f.ell(c[0], c[1], 7.4, 6.2, { mat: 'ksLamp', form: 'sphere', sep: 9, cast: 1.8, castA: 1.3, refl: RF, tex: (X, Y) => (Math.round(Y) % 2 === 0 ? -1.8 : 1.0) });
        const fc = cam.xy(4.8, -15.2 + by, 0);
        f.ell(fc[0], fc[1], 4.2, 3.8, { mat: 'ksIron', lvl: 0, sep: 1.4 });
      });
      part('目', () => {
        const e0 = cam.xy(5.6, -15.2 + by, 0);
        drawRoboEye(f, e0[0], e0[1], p.eye, 'optic', EK, hi, 0);
      });
      const uc = cam.xy(0, -18.5 + by, 0);
      f.push().move(uc[0], uc[1]).turn(S(p.lag) * 0.045 + p.a * 0.14 + p.tilt + 0.06);
      part('傘裏', () => {
        f.ell(0, 1.4, w * 0.92, 3.6, { mat: 'ksIron', lvl: 2, sep: 2, tex: (X, Y) => ((Math.round(X) & 1) ? 1.5 : -1.0) });
      });
      part('傘骨', () => {
        /* 蛇の目傘の放射パネル（朱と濃紅の交互扇形＋和紙白帯で単色塊を構造的に分断！） */
        f.shape([[-w, 0.8], [-w * 0.72, -9.2], [0.8, -14.8], [w * 0.72, -9.2], [w, 0.8], [w * 0.62, -1.2], [w * 0.3, 1.2], [0, -1.0], [-w * 0.32, 1.2], [-w * 0.65, -1.2]], { mat: 'ksMain', form: 'sphere', sep: 9, cast: 2.5, castA: 1.5, refl: RF, tex: (X, Y) => ((Math.round(X) + Math.round(Y)) & 1 ? 1.8 : -1.8) });
        f.shape([[-w * 0.44, 0.4], [-w * 0.22, -8.5], [0.8, -14.2], [-w * 0.04, -8.6], [-w * 0.14, 0.4]], { mat: 'ksBack', form: 'sphere', sep: 2 });
        f.shape([[w * 0.16, 0.4], [w * 0.14, -8.6], [0.8, -14.2], [w * 0.38, -8.4], [w * 0.48, 0.4]], { mat: 'ksBack', form: 'sphere', sep: 2 });
        for (const k of [-0.72, -0.44, -0.18, 0.14, 0.44, 0.72]) f.line([[k * w, 0.2], [k * w * 0.48 + 0.5, -8.8], [0.8, -14.2]], { mat: 'ksIron', lvl: 3, w: 1 });
        f.line([[-w * 0.74, -5.6], [0.4, -4.2], [w * 0.74, -5.6]], { mat: 'ksLamp', on: 'ksMain', lvl: 6, w: 1.6 });
        f.line([[-w * 0.56, -9.0], [0.5, -8.0], [w * 0.56, -9.0]], { mat: 'ksLamp', on: 'ksMain', lvl: 5, w: 1.3 });
        f.line([[-w * 0.32, -11.8], [0.6, -11.2], [w * 0.32, -11.8]], { mat: 'ksEye', on: 'ksMain', lvl: 5, w: 1.1 });
      });
      part('頂飾り', () => {
        f.tube([[0.8, -14.5, 1.2], [1.0, -17.5, 0.9]], { mat: 'ksEye', sep: 6, bias: 0.2 });
      });
      f.pop();
      part('雨粒', () => {
        if (p.a > 0.2) for (let i = 0; i < 5; i++) f.line([[-15 + i * 7.5, -15 + ((i * 5 + p.lag * 4) % 9)], [-16 + i * 7.5, -11 + ((i * 5 + p.lag * 4) % 9)]], { mat: 'ksRefl', lvl: 6, w: 1 });
      });
      part.go();
    }
  });

  /* ---- 4. 湯沸かし番（3/4見下ろし叩き銅茶釜・底内蔵2脚＋熾火炉腹＋丸窓炉心眼・専用15色 kam） ---- */
  register('kama', {
    bw: 30, bh: 36, col: 'R', sh: [44, 10, 0],
    draw(f, p, hi) {
      /* 3D深度解析: 茶釜底裏から脚が生えるため、奥脚・手前脚とも釜胴より奥Zにして貼り付きを根絶 */
      const Z = { 提げ手: 10, 奥脚: 16, 手前脚: 22, 注ぎ口: 28, 釜胴: 38, 炉腹: 48, 蓋: 56, 目: 64, 湯気: 76 };
      const EK = mkEK('kmIron', ['kmMain', 2], ['kmFire', 4], 'kmFire'), RF = ['kmRefl', -0.42, 3];
      const cam = SL.cam3(-0.82, -0.24, 0, -2.4);
      f.grain = 0.68; f.soft = 1;
      const part = SL.stack(f, Z), by = p.y, lid = S(p.lag * 2) * 0.7 + max(0, p.a) * 2.2;
      const leg3D = (lz, ph, back) => {
        const q = foot(p.w, ph, 3.8 * p.v, 2.8 * p.v), fx = q[0], fy = q[1];
        cam.tube(f, [[0, -9 + by, lz, 2.0], [fx * 0.5, (-9 + by + fy) * 0.5, lz, 1.8], [fx, fy - 2.0, lz, 1.7]], { mat: back ? 'kmBack' : 'kmIron', sep: 8, cast: back ? 0 : 1.4, castA: 1.2, refl: RF, bias: back ? -0.35 : 0.05 });
        cam.box(f, fx - 2.5, fy - 2.6, lz - 2.1, fx + 4.2, fy, lz + 2.1, { mat: back ? 'kmBack' : 'kmIron', sep: 5, bias: back ? -0.35 : 0.1 });
      };
      part('奥脚', () => leg3D(-5.8, PI, 1));
      part('手前脚', () => leg3D(5.8, 0, 0));
      f.push().move(0, by).turn(p.tilt, 0, -6);
      part('提げ手', () => {
        cam.tube(f, [[-11, -21, 0, 1.4], [-14, -30, 0, 1.4], [-4, -35.5, 0, 1.4], [6, -34.2, 0, 1.4]], { mat: 'kmIron', sep: 7, refl: RF });
      });
      part('注ぎ口', () => {
        cam.tube(f, [[8, -16, -6.0, 3.0], [15.5, -19.5, -8.5, 2.3], [19.5, -25.8 - max(0, p.a) * 2.4, -9.5, 1.8]], { mat: 'kmMain', sep: 8, cast: 1.8, castA: 1.3, refl: RF });
      });
      part('釜胴', () => {
        const sq = 1 + p.br * 0.03, c = cam.xy(0, -17.5, 0);
        f.ell(c[0], c[1], 13.6 * sq, 11.2, { mat: 'kmMain', form: 'sphere', sep: 9, cast: 2.4, castA: 1.5, refl: RF, tex: pTex(5, -0.7) });
        const arc = [];
        for (let i = 0; i <= 8; i++) { const a = -0.35 * PI + (i / 8) * 1.15 * PI; arc.push(cam.xy(C(a) * 13.4, -12.8, S(a) * 13.0)); }
        f.line(arc, { mat: 'kmBack', lvl: 1, w: 1.2 });
      });
      part('炉腹', () => {
        const fc = cam.xy(9.6, -16.8, 0);
        f.ell(fc[0], fc[1], 6.4, 5.8, { mat: 'kmIron', form: 'sphere', sep: 5, cast: 1.4, castA: 1.1 });
        f.ell(fc[0] + 0.4, fc[1], 4.8, 4.3, { mat: 'kmIron', lvl: 0, sep: 0 });
        f.shape([[fc[0] - 3.2, fc[1] + 3.4], [fc[0] - 1.8, fc[1] + 0.2], [fc[0] + 0.2, fc[1] + 2.0], [fc[0] + 2.2, fc[1] - 0.2], [fc[0] + 3.4, fc[1] + 3.4]], { mat: 'kmFire', lvl: 5 + max(0, Math.round(p.a * 2)), sep: 0 });
      });
      part('蓋', () => {
        const gc = cam.xy(0, -28.0 - lid, 0);
        f.ell(gc[0], gc[1], 8.2, 3.0, { mat: 'kmMain', form: 'sphere', sep: 8, cast: 1.5, castA: 1.2, refl: RF });
        f.ell(gc[0], gc[1] - 2.6, 2.3, 1.8, { mat: 'kmFire', lvl: 5, sep: 3 });
      });
      part('目', () => {
        const eN = cam.xy(10.8, -19.0, 2.8), eF = cam.xy(10.8, -19.0, -2.8);
        drawRoboEye(f, eN[0], eN[1], p.eye, 'furnace', EK, hi, 0);
        drawRoboEye(f, eF[0], eF[1], p.eye, 'furnace', EK, hi, 1);
      });
      part('湯気', () => {
        const n = p.a > 0.2 ? 4 : 2, sp = cam.xy(20.5, -26.8 - max(0, p.a) * 2.4, -9.5);
        for (let i = 0; i < n; i++) {
          const u = ((p.lag / P2) * 1.5 + i / n) % 1;
          f.ell(sp[0] + u * (p.a > 0.2 ? 11 : 4.2), sp[1] - u * 7.5, 1.6 + u * 2.0, 1.3 + u * 1.6, { mat: 'kmSteam', lvl: 6, sep: 2 });
        }
      });
      f.pop(); part.go();
    }
  });

  /* ---- 5. 灯り盗み（3/4立体街灯籠＋羊皮紙蛾羽＋鉤爪＋灯籠LED眼・専用15色 aka） ---- */
  register('akari', {
    bw: 28, bh: 36, col: 'Y', sh: [32, 7, 0], fly: 1,
    draw(f, p, hi) {
      const Z = { 奥羽: 10, 鉤爪: 20, 籠芯: 32, 鉄枠: 44, 目: 56, 手前羽: 66 };
      const EK = mkEK('akIron', ['akBrass', 3], ['akLamp', 5], 'akLamp'), RF = ['akRefl', -0.42, 3];
      const cam = SL.cam3(-0.74, -0.24, 0, -1.6);
      f.grain = 0.65; f.soft = 1;
      const part = SL.stack(f, Z), by = -5.5 + p.y + S(p.lag) * 1.4, fl = S(p.lag * 2) * 4.2 - p.a * 4.8;
      const wing3D = (s, back) => {
        cam.face(f, [[-1, -20 + by, s * 5.5], [-4, -28 + by - fl, s * 17.5], [-6, -18 + by - fl * 0.5, s * 20.5], [-3, -12 + by, s * 12.5], [-1, -14 + by, s * 5.5]], { mat: back ? 'akBack' : 'akWing', form: 'cyly', sep: 8, cast: back ? 0 : 1.8, castA: 1.3, refl: RF, tex: SL.tx.fold(5, 1.5, s) });
        cam.line(f, [[-1, -18 + by, s * 6], [-5, -22 + by - fl, s * 17]], { mat: 'akIron', lvl: 2, w: 1 });
      };
      part('奥羽', () => wing3D(-1, 1));
      part('鉤爪', () => {
        cam.tube(f, [[0, -6 + by, -3.5, 1.1], [S(p.lag) * 2, 0.5 + by * 0.4, -4.5, 0.9]], { mat: 'akIron', sep: 6 });
        cam.tube(f, [[1, -6 + by, 3.5, 1.2], [6 + max(0, p.a) * 10, -0.5 + by * 0.4 - max(0, p.a) * 5, 4.5, 1.0]], { mat: 'akBrass', sep: 7 });
      });
      f.push().move(0, by).turn(p.tilt, 0, -14);
      part('籠芯', () => {
        cam.box(f, -6.5, -22.5, -6.5, 6.5, -8.5, 6.5, { mat: 'akLamp', lvl: p.a > 0.2 ? 6 : 4, sep: 4 });
        cam.face(f, [[6.8, -19.8, 5.2], [6.8, -19.8, -5.2], [6.8, -13.2, -5.2], [6.8, -13.2, 5.2]], { mat: 'akIron', lvl: 0, sep: 1.2 });
      });
      part('鉄枠', () => {
        cam.box(f, -8.0, -26.5, -8.0, 8.0, -22.2, 8.0, { mat: 'akIron', sep: 8, cast: 1.8, castA: 1.3, refl: RF });
        const tp = cam.xy(0, -28.0, 0);
        f.ell(tp[0], tp[1], 2.2, 1.7, { mat: 'akBrass', lvl: 5, sep: 2 });
        cam.box(f, -8.2, -8.8, -8.2, 8.2, -5.2, 8.2, { mat: 'akIron', sep: 7, refl: RF });
        for (const [cx, cz] of [[-6.8, 6.8], [6.8, 6.8], [6.8, -6.8]]) cam.line(f, [[cx, -22.2, cz], [cx, -8.8, cz]], { mat: 'akIron', lvl: 2, w: 1.1 });
      });
      part('目', () => {
        const eN = cam.xy(7.1, -16.6, 2.5), eF = cam.xy(7.1, -16.6, -2.5);
        drawRoboEye(f, eN[0], eN[1], p.eye, 'lamp', EK, hi, 0);
        drawRoboEye(f, eF[0], eF[1], p.eye, 'lamp', EK, hi, 1);
      });
      f.pop();
      part('手前羽', () => wing3D(1, 0));
      part.go();
    }
  });

  /* ---- 6. 底さらい（3/4見下ろし緑青銅潜水兜・底内蔵2脚＋正統派暗がりLED眼＋伸縮鉤爪・専用15色 sok） ---- */
  register('sokosarai', {
    bw: 31, bh: 37, col: 'B', sh: [46, 10, 0],
    draw(f, p, hi) {
      const Z = { ホース尾: 10, 奥脚: 16, 手前脚: 22, 胴兜: 34, 窓枠: 46, 目: 56, 腕爪: 70 };
      const EK = mkEK('soIron', ['soMain', 3], ['soEye', 4], 'soEye'), RF = ['soRefl', -0.42, 3];
      const cam = SL.cam3(-0.84, -0.24, 0, -2.2);
      f.grain = 0.68; f.soft = 1;
      const part = SL.stack(f, Z), by = p.y, a = p.a, sw = S(p.lag);
      part('ホース尾', () => {
        cam.tube(f, [[-9, -15 + by, 1.5, 1.8], [-17, -17 + by, 3.0, 1.7], [-20, -9 + by + sw, 4.0, 1.6], [-24, -7 + by + sw * 1.4, 3.5, 1.4]], { mat: 'soIron', sep: 8, refl: RF, tex: (X, Y, u) => ((u * 11) % 1 < 0.38 ? -1.5 : 0.3) });
      });
      const leg3D = (lz, ph, back) => {
        const q = foot(p.w, ph, 3.8 * p.v, 2.8 * p.v), fx = q[0], fy = q[1];
        cam.tube(f, [[0, -9 + by, lz, 2.0], [fx * 0.5, (-9 + by + fy) * 0.5, lz, 1.8], [fx, fy - 2.0, lz, 1.7]], { mat: back ? 'soBack' : 'soMain', sep: 8, cast: back ? 0 : 1.4, castA: 1.2, refl: RF, bias: back ? -0.35 : 0.05 });
        cam.box(f, fx - 2.5, fy - 2.6, lz - 2.1, fx + 4.2, fy, lz + 2.1, { mat: back ? 'soBack' : 'soMain', sep: 5, bias: back ? -0.35 : 0.1 });
      };
      part('奥脚', () => leg3D(-5.2, PI, 1));
      part('手前脚', () => leg3D(5.2, 0, 0));
      f.push().move(0, by).turn(p.tilt, 0, -6);
      part('胴兜', () => {
        cam.box(f, -9.2, -15.0, -9.2, 9.2, -7.8, 9.2, { mat: 'soIron', sep: 8, cast: 2.2, castA: 1.4, refl: RF });
        const cl = cam.xy(0, -14.8, 0);
        f.ell(cl[0], cl[1], 11.8, 3.6, { mat: 'soVerd', form: 'cyly', sep: 6, cast: 1.5, castA: 1.2 });
        const hd = cam.xy(0, -24.2, 0);
        f.ell(hd[0], hd[1], 12.2, 11.0, { mat: 'soMain', form: 'sphere', sep: 9, cast: 2.2, castA: 1.4, refl: RF, tex: pTex(5, -0.7) });
        const tp = cam.xy(0, -35.2, 0);
        f.ell(tp[0], tp[1], 3.0, 1.8, { mat: 'soIron', lvl: 4, sep: 4 });
      });
      part('窓枠', () => {
        const w0 = cam.xy(8.6, -23.5, 0);
        f.ell(w0[0], w0[1], 6.8, 7.2, { mat: 'soMain', form: 'sphere', sep: 6, bias: 0.2, cast: 1.4, castA: 1.1 });
        f.ell(w0[0] + 0.5, w0[1], 5.0, 5.4, { mat: 'soIron', lvl: 0, sep: 0 });
        f.line([[w0[0] - 2.6, w0[1] - 3.2], [w0[0] - 0.2, w0[1] - 4.4]], { mat: 'soEye', lvl: 6, w: 1 });
      });
      part('目', () => {
        const eN = cam.xy(10.0, -23.4, 2.6), eF = cam.xy(10.0, -23.4, -2.6);
        drawRoboEye(f, eN[0], eN[1], p.eye, 'lamp', EK, hi, 0);
        drawRoboEye(f, eF[0], eF[1], p.eye, 'lamp', EK, hi, 1);
      });
      f.pop();
      part('腕爪', () => {
        const hx = a < 0 ? -4 + a * 4 : 4 + a * 26, hy = a < 0 ? -19 + by + a * 4 : -12 + by - a * 3;
        cam.tube(f, [[-2, -14 + by, 9.5, 2.3], [(hx - 2) / 2, (hy - 14 + by) / 2 + 3.5 * (1 - Math.abs(a)), 11.5, 1.9], [hx, hy, 12.0, 1.7]], { mat: 'soIron', sep: 8, cast: 1.8, castA: 1.3, refl: RF });
        for (const d of [-1, 0, 1]) cam.tube(f, [[hx, hy, 12.0, 1.4], [hx + 5.2, hy + d * (a > 0.8 ? 1.5 : 3.0), 12.5 + d * 1.2, 0.85]], { mat: 'soVerd', sep: 6 });
      });
      part.go();
    }
  });

  /* ---- 7. 殻かぶり（3/4立体CRTモニター殻＋紅カニ胴・左右6脚＋光学レンズ眼＋大鋏・専用15色 kar） ---- */
  register('karakaburi', {
    bw: 32, bh: 37, col: 'G', sh: [46, 10, -1],
    draw(f, p, hi) {
      const Z = { アンテナ: 10, 奥脚: 16, CRT殻: 28, 画面: 36, 手前脚: 46, カニ胴: 54, 目: 64, 大鋏: 74 };
      const EK = mkEK('krBack', ['krCrab', 2], ['krScr', 5], 'krScr'), RF = ['krRefl', -0.42, 3];
      const cam = SL.cam3(-0.78, -0.24, 0, -2.0);
      f.grain = 0.65; f.soft = 1;
      const part = SL.stack(f, Z), by = p.y, a = p.a;
      const crabLeg = (lx, lz, i, back) => {
        const q = foot(p.w, i * 2.1, 3.2 * p.v, 2.4 * p.v);
        cam.tube(f, [[lx, -8 + by, lz, 1.5], [lx - 2.5 + q[0] * 0.5, -5 + q[1], lz + (back ? -2.5 : 2.5), 1.3], [lx - 3.5 + q[0], -0.4 + q[1], lz + (back ? -4.0 : 4.0), 1.0]], { mat: back ? 'krBack' : 'krCrab', sep: 7, bias: back ? -0.35 : 0 });
      };
      part('奥脚', () => { for (let i = 0; i < 3; i++) crabLeg(-8 + i * 7.5, -7.0, i, 1); });
      const piv = cam.xy(-3, -14 + by, 0);
      f.push().move(0, by).turn(p.tilt - 0.05, piv[0], piv[1]);
      part('アンテナ', () => {
        cam.line(f, [[-5, -31.5, 0], [-9, -34.2, 2.2]], { mat: 'krBack', lvl: 5, w: 1 });
        cam.line(f, [[-3, -31.5, 0], [1, -34.2, -2.2]], { mat: 'krBack', lvl: 5, w: 1 });
      });
      part('CRT殻', () => {
        cam.box(f, -15.5, -31.2, -9.8, 7.5, -8.5, 9.8, { mat: 'krHull', side: 'krBack', top: 'krHull', sep: 9, cast: 2.2, castA: 1.4, refl: RF, tex: (X, Y) => ((Math.round(X) + Math.round(Y)) & 1 ? 1.8 : -1.8) });
        for (let i = 0; i < 4; i++) cam.line(f, [[-11 + i * 4.5, -31.4, -6], [-11 + i * 4.5, -31.4, 6]], { mat: 'krBack', lvl: 2, w: 1 });
        for (let i = 0; i < 3; i++) {
          const b = cam.xy(7.7, -27.5 + i * 3.6, -6.5);
          f.ell(b[0], b[1], 1.1, 1.1, { mat: i === 1 ? 'krCrab' : 'krBack', lvl: 4, sep: 1 });
        }
      });
      part('画面', () => {
        /* 3/4斜め左側面(+Z)に走査線入りブラウン管スクリーンを配置 */
        cam.face(f, [[-12.5, -28.5, 10.1], [3.5, -28.5, 10.1], [3.5, -12.5, 10.1], [-12.5, -12.5, 10.1]], { mat: 'krScr', lvl: 1, sep: 2, tex: (X, Y) => (Math.round(Y) & 1 ? 1.2 : -1.0) });
        for (let i = 0; i < 4; i++) {
          const sx = -11 + ((i * 4 + (p.lag * 2 | 0)) % 9);
          cam.face(f, [[sx, -26.5 + i * 3.0, 10.3], [sx + 4.2, -26.5 + i * 3.0, 10.3], [sx + 4.2, -25.2 + i * 3.0, 10.3], [sx, -25.2 + i * 3.0, 10.3]], { mat: 'krScr', lvl: 5, sep: 0 });
        }
      });
      f.pop();
      part('手前脚', () => { for (let i = 0; i < 3; i++) crabLeg(-8 + i * 7.5, 7.0, i + 1, 0); });
      part('カニ胴', () => {
        const cc = cam.xy(10.0, -9.2 + by, 0);
        f.ell(cc[0], cc[1], 7.4, 5.4, { mat: 'krCrab', form: 'sphere', sep: 9, cast: 1.8, castA: 1.3, refl: RF });
        for (const ez of [3.5, -3.5]) cam.tube(f, [[11.0, -12.2 + by, ez, 1.0], [12.0, -18.2 + by, ez, 0.95]], { mat: 'krCrab', sep: 6 });
      });
      part('目', () => {
        const eN = cam.xy(12.4, -19.0 + by, 3.5), eF = cam.xy(12.4, -19.0 + by, -3.5);
        drawRoboEye(f, eN[0], eN[1], p.eye, 'optic', EK, hi, 0);
        drawRoboEye(f, eF[0], eF[1], p.eye, 'optic', EK, hi, 1);
      });
      part('大鋏', () => {
        const k = max(0, a) * 12, u = a < 0 ? -a * 4.5 : 0;
        cam.tube(f, [[12, -8 + by, 5.5, 1.8], [17.5 + k, -11.5 + by - u, 7.5, 1.6]], { mat: 'krCrab', sep: 8, cast: 1.6, castA: 1.2, refl: RF });
        const cl = cam.xy(19.5 + k, -12.0 + by - u, 8.0);
        f.shape([[cl[0] - 2.5, cl[1] - 0.5], [cl[0] + 3.5, cl[1] - 6.5], [cl[0] + 9.2, cl[1] - 2.5], [cl[0] + 4.5, cl[1] - 0.2], [cl[0] + 8.8, cl[1] + 2.8], [cl[0] + 2.5, cl[1] + 5.2]], { mat: 'krTrim', form: 'sphere', sep: 8, bias: 0.2 });
      });
      part.go();
    }
  });

  /* ---- 8. 道しるべ（3/4左右立体履帯＋3面御影石台座＋立体交差標識＋LED双光点・専用15色 mic） ---- */
  register('michi', {
    bw: 28, bh: 40, col: 'G', sh: [42, 9, 0],
    draw(f, p, hi) {
      const Z = { 奥履帯: 10, 石台座: 22, 手前履帯: 32, 支柱: 40, 下標識: 50, 上標識: 62, 目: 72, 警報灯: 80 };
      const EK = mkEK('mcBack', ['mcBlue', 2], ['mcEye', 5], 'mcEye'), RF = ['mcRefl', -0.42, 3];
      const cam = SL.cam3(-0.62, -0.22, 0, -2.4);
      f.grain = 0.65; f.soft = 1;
      const part = SL.stack(f, Z), by = p.y, a = p.a;
      const track3D = (tz, back) => {
        cam.box(f, -12, -7.6, tz - 2.2, 12, -0.2, tz + 2.2, { mat: 'mcBack', sep: 8, refl: RF, bias: back ? -0.35 : 0 });
        if (!back) {
          for (let i = 0; i < 3; i++) {
            const wc = cam.xy(-8 + i * 8, -3.8, tz + 2.4);
            f.ell(wc[0], wc[1], 2.1, 2.4, { mat: 'mcRock', form: 'sphere', sep: 1.4 });
          }
          for (let i = 0; i < 5; i++) {
            const lx = -11 + (((i * 4.8 + p.w * 2) % 22) + 22) % 22;
            const b = cam.xy(lx, -0.8, tz + 2.3);
            f.dot(b[0], b[1], { mat: 'mcRock', lvl: 6, lock: 1 });
          }
        }
      };
      part('奥履帯', () => track3D(-6.2, 1));
      f.push().move(0, by).turn(p.tilt, 0, -6);
      part('石台座', () => {
        cam.box(f, -9.8, -12.8, -7.6, 9.8, -7.2, 7.6, { mat: 'mcRock', sep: 8, cast: 1.8, castA: 1.3, refl: RF, tex: pTex(4, -0.75) });
        cam.face(f, [[-9.6, -12.9, 7.7], [-3.0, -12.9, 7.7], [-4.0, -10.4, 7.7], [-9.6, -10.4, 7.7]], { mat: 'mcRefl', on: 'mcRock', lvl: 2, sep: 0 });
      });
      part('手前履帯', () => track3D(6.2, 0));
      part('支柱', () => {
        cam.tube(f, [[0, -11, 0, 2.3], [0, -33.6, 0, 2.0]], { mat: 'mcRock', sep: 8, refl: RF });
      });
      part('下標識', () => {
        const sc = cam.xy(0, -18.8, 0);
        f.push().move(sc[0], sc[1]).turn(a > 0 ? -a * 0.28 : 0);
        f.shape([[11.5, -4.0], [-9.2, -4.0], [-15.5, 0], [-9.2, 4.0], [11.5, 4.0]], { mat: 'mcYel', form: 'cyly', sep: 8, cast: 1.6, castA: 1.2, refl: RF });
        for (let i = 0; i < 3; i++) f.rect(-5 + i * 4.4, -1.2, 2.5, 2.2, { mat: 'mcBack', lvl: 1 });
        f.pop();
      });
      part('上標識', () => {
        const sc = cam.xy(0, -28.6, 0);
        f.push().move(sc[0], sc[1]).turn(a > 0 ? a * 0.42 : a * 0.18);
        f.shape([[-12.8, -4.8], [10.2, -4.8], [17.8 + max(0, a) * 5.5, 0], [10.2, 4.8], [-12.8, 4.8]], { mat: 'mcBlue', form: 'cyly', sep: 9, cast: 2.0, castA: 1.4, refl: RF });
        f.line([[-10.8, -3.2], [9.2, -3.2]], { mat: 'mcRock', lvl: 7, w: 1 });
        f.rect(-5.5, -2.4, 14.0, 5.0, { mat: 'mcBack', lvl: 0, sep: 1 });
        drawRoboEye(f, -1.6, 0.2, p.eye, 'lamp', EK, hi, 0);
        drawRoboEye(f, 5.2, 0.2, p.eye, 'lamp', EK, hi, 1);
        f.pop();
      });
      part('警報灯', () => {
        const tp = cam.xy(0, -35.6, 0);
        f.ell(tp[0], tp[1], 2.6, 2.2, { mat: 'mcEye', lvl: p.a > 0.2 ? 6 : 3, sep: 5 });
      });
      f.pop(); part.go();
    }
  });

  /* ---- 9. 改札守り（3/4立体3面ステンレス改札筐体＋紅白遮断扉＋緑LED双光点・専用15色 kai） ---- */
  register('kaisatsu', {
    bw: 28, bh: 36, col: 'G', sh: [42, 9, 0],
    draw(f, p, hi) {
      const Z = { 奥輪: 10, 切符: 18, 筐体: 28, 表示窓: 40, 目: 50, 手前輪: 58, 遮断扉: 68 };
      const EK = mkEK('kaBack', ['kaTeal', 2], ['kaEye', 4], 'kaEye'), RF = ['kaRefl', -0.42, 3];
      const cam = SL.cam3(-0.88, -0.24, 0, -2.2);
      f.grain = 0.6; f.soft = 1;
      const part = SL.stack(f, Z), by = p.y, o = max(0, p.a), c = p.a < 0 ? -p.a : 0;
      const wh3 = (wx, wz, back) => {
        const pt = cam.xy(wx, -3.6, wz);
        f.ell(pt[0], pt[1], 3.1, 3.6, { mat: back ? 'kaBack' : 'kaTeal', form: 'sphere', sep: 7, bias: back ? -0.35 : -0.1 });
        f.ell(pt[0], pt[1], 1.7, 2.0, { mat: 'kaHull', form: 'sphere', sep: 1.2 });
      };
      part('奥輪', () => { wh3(-6, -6.8, 1); wh3(6, -6.8, 1); });
      f.push().move(0, by).turn(p.tilt, 0, -5);
      part('切符', () => {
        if (o > 0.15) {
          const tp = cam.xy(2, -36.5 + (1 - o) * 4, 0);
          f.rect(tp[0] - 2.1, tp[1] - 2.6, 4.2, 5.2, { mat: 'kaEye', lvl: 6, sep: 3 });
        }
      });
      part('筐体', () => {
        cam.box(f, -10.5, -28.5, -7.8, 10.5, -5.8, 7.8, { mat: 'kaHull', sep: 9, cast: 2.2, castA: 1.4, refl: RF, tex: pTex(5, -0.65) });
        /* 天面の青緑投入口フード */
        cam.box(f, -9.8, -33.2, -7.4, 8.8, -28.4, 7.4, { mat: 'kaTeal', sep: 6, bias: 0.15 });
        cam.face(f, [[-10.6, -12.5, 8.0], [10.6, -12.5, 8.0], [10.6, -9.4, 8.0], [-10.6, -9.4, 8.0]], { mat: 'kaTeal', lvl: 4, sep: 0 });
        cam.face(f, [[10.7, -12.5, 8.0], [10.7, -12.5, -8.0], [10.7, -9.4, -8.0], [10.7, -9.4, 8.0]], { mat: 'kaTeal', lvl: 3, sep: 0 });
        cam.line(f, [[-2, -33.4, 3.5], [5, -33.4, -3.5]], { mat: 'kaBack', lvl: 0, w: 1.2 });
      });
      part('表示窓', () => {
        cam.face(f, [[10.8, -26.8, 6.2], [10.8, -26.8, -6.2], [10.8, -17.0, -6.2], [10.8, -17.0, 6.2]], { mat: 'kaBack', lvl: 0, sep: 2 });
      });
      part('目', () => {
        const eN = cam.xy(11.1, -22.0, 2.8), eF = cam.xy(11.1, -22.0, -2.8);
        drawRoboEye(f, eN[0], eN[1], p.eye, 'lamp', EK, hi, 0);
        drawRoboEye(f, eF[0], eF[1], p.eye, 'lamp', EK, hi, 1);
      });
      part('遮断扉', () => {
        const piv = cam.xy(10.5, -14.8, 0);
        f.push().move(piv[0], piv[1]).turn(-c * 0.72);
        f.shape([[-0.5, -3.4], [7 + o * 13, -4.2], [10 + o * 14, 0], [7 + o * 13, 4.2], [-0.5, 3.4]], { mat: 'kaRed', form: 'cyly', sep: 9, cast: 1.8, castA: 1.3, refl: RF });
        for (let i = 0; i < 2 + Math.round(o * 2); i++) f.rect(2 + i * 4.5, -2.4, 1.8, 4.8, { mat: 'kaHull', lvl: 7, sep: 0 });
        f.pop();
      });
      f.pop();
      part('手前輪', () => { wh3(-6, 7.6, 0); wh3(6, 7.6, 0); });
      part.go();
    }
  });

  /* ---- 10. 吸い込み番（3/4斜め前 薄荷丸胴＋硝子塵ドーム＋3D蛇腹ホース＆紅ノズル・専用15色 sui） ---- */
  register('suikomi', {
    bw: 34, bh: 34, col: 'B', sh: [48, 10, 2],
    draw(f, p, hi) {
      const Z = { 奥輪: 10, 車台: 18, 本体: 28, 塵ドーム: 38, バイザー: 48, 目: 56, 手前輪: 64, ホース: 72, 吸風: 82 };
      const EK = mkEK('suIron', ['suMain', 2], ['suEye', 4], 'suEye'), RF = ['suRefl', -0.42, 3];
      const cam = SL.cam3(-0.58, -0.22, 0, -2.4);
      f.grain = 0.62; f.soft = 1;
      const part = SL.stack(f, Z), by = p.y, a = p.a;
      const wh3 = (wx, wz, back) => {
        const pt = cam.xy(wx, -3.6, wz);
        f.ell(pt[0], pt[1], 3.1, 3.6, { mat: back ? 'suBack' : 'suIron', form: 'sphere', sep: 7, bias: back ? -0.35 : -0.1 });
        f.ell(pt[0], pt[1], 1.7, 2.0, { mat: 'suMain', form: 'sphere', sep: 1.2 });
      };
      part('奥輪', () => { wh3(-13, -8.2, 1); wh3(5, -8.2, 1); });
      part('車台', () => {
        const c = cam.xy(-4, -5.2, 0);
        f.ell(c[0], c[1], 16.5, 5.4, { mat: 'suIron', form: 'cyly', sep: 8, refl: RF });
      });
      f.push().move(0, by).turn(p.tilt, 0, -5);
      part('本体', () => {
        const bk = cam.xy(-14, -12.5, 0), fr = cam.xy(8, -12.5, 0);
        f.shape([[bk[0] - 5, bk[1] + 5.5], [bk[0] - 6, bk[1] - 4.5], [bk[0] + 2, bk[1] - 7.5], [fr[0] + 2, fr[1] - 7.5], [fr[0] + 7, fr[1] - 1.5], [fr[0] + 5, fr[1] + 5.8], [bk[0] + 1, bk[1] + 6.5]], { mat: 'suMain', form: 'sphere', sep: 9, cast: 2.2, castA: 1.4, refl: RF, tex: (X, Y) => ((Math.round(X) % 2 === 0) ? -1.5 : ((Math.round(Y) % 3 === 0) ? 1.1 : 0)) });
        cam.line(f, [[-15, -9.8, 8.8], [8, -9.8, 8.8]], { mat: 'suMain', lvl: 7, w: 1.2 });
        for (let i = 0; i < 3; i++) cam.line(f, [[-12 + i * 4.5, -14.5, 9.0], [-12 + i * 4.5, -10.8, 9.0]], { mat: 'suIron', lvl: 2, w: 1.2 });
      });
      part('塵ドーム', () => {
        const dc = cam.xy(-5, -20.0, 0);
        f.ell(dc[0], dc[1], 10.6, 7.6, { mat: 'suEye', form: 'sphere', sep: 7, bias: -0.6, refl: RF, tex: (X, Y) => ((Math.round(X) + Math.round(Y)) % 3 === 0 ? -1.4 : 0.8) });
        for (let i = 0; i < 4; i++) {
          const u = p.lag * 2 + i * 1.6;
          f.ell(dc[0] + C(u) * 5.6, dc[1] + S(u) * 3.2, 1.3, 1.2, { mat: 'suIron', lvl: 5, sep: 0 });
        }
        f.line([[dc[0] - 6.8, dc[1] - 3.0], [dc[0] - 2.4, dc[1] - 5.2]], { mat: 'suEye', lvl: 7, w: 1 });
      });
      part('バイザー', () => {
        cam.face(f, [[11.8, -16.8, 5.8], [11.8, -16.8, -5.8], [11.8, -10.8, -5.8], [11.8, -10.8, 5.8]], { mat: 'suIron', lvl: 0, sep: 1.6 });
      });
      part('目', () => {
        const eN = cam.xy(12.2, -13.8, 2.8), eF = cam.xy(12.2, -13.8, -2.8);
        drawRoboEye(f, eN[0], eN[1], p.eye, 'lamp', EK, hi, 0);
        drawRoboEye(f, eF[0], eF[1], p.eye, 'lamp', EK, hi, 1);
      });
      const nx = 18 + max(0, a) * 10, ny = a < 0 ? -18 + a * 5 : -5 - max(0, a) * 2.5;
      part('ホース', () => {
        cam.tube(f, [[-4, -27.2, 0, 2.1], [7, -32.2 + S(p.lag), 1.5, 2.0], [15, -25.2, 3.0, 2.0], [nx, ny - 4.5, 3.5, 2.2]], { mat: 'suIron', sep: 8, cast: 1.8, castA: 1.3, refl: RF, tex: (X, Y, u) => ((u * 14) % 1 < 0.42 ? -1.4 : 0.4) });
        cam.box(f, nx - 4.5, ny - 5.2, -2.2, nx + 5.8, ny + 1.5, 8.8, { mat: 'suRed', sep: 8, bias: 0.15, refl: RF });
      });
      part('吸風', () => {
        if (a > 0.2) {
          const np = cam.xy(nx + 7, ny - 3, 3.5);
          for (let i = 0; i < 3; i++) f.line([[np[0] + i * 4, np[1] - 3 + i * 2.5], [np[0] + 5 + i * 4, np[1] - 3 + i * 2.5]], { mat: 'suEye', lvl: 7, w: 1 });
        }
      });
      f.pop();
      part('手前輪', () => { wh3(-13, 8.5, 0); wh3(5, 8.5, 0); });
      part.go();
    }
  });

  /* ---- 11. はためき（3/4斜め前 双発ローター＋奥行き波打ち帆布シーツ＋LED双光点・専用15色 hat） ---- */
  register('hatameki', {
    bw: 28, bh: 38, col: 'W', sh: [34, 7, 0], fly: 1,
    draw(f, p, hi) {
      const Z = { ローター: 12, シーツ奥: 22, シーツ布: 30, 留め具: 42, 本体頭: 52, 目: 62 };
      const EK = mkEK('htBlue', ['htBlue', 2], ['htEye', 4], 'htEye'), RF = ['htRefl', -0.42, 3];
      const cam = SL.cam3(-0.56, -0.24, 0, -0.8);
      f.grain = 0.62; f.soft = 1;
      const part = SL.stack(f, Z), by = -2.2 + p.y + S(p.lag) * 1.2, w = max(0, p.a) * 10;
      part('ローター', () => {
        const rL = cam.xy(0, -33.2 + by, 15.0), rR = cam.xy(0, -33.2 + by, -15.0);
        rotor(f, rR[0], rR[1], 6.6, p.lag + 1, 'htBlue', 'htClth');
        cam.tube(f, [[0, -28.8 + by, -16.0, 1.4], [0, -28.8 + by, 16.0, 1.4]], { mat: 'htBlue', sep: 6 });
        rotor(f, rL[0], rL[1], 6.6, p.lag, 'htBlue', 'htClth');
      });
      part('シーツ奥', () => {
        /* 3/4裏側の回り込み布でシーツに厚み・立体感を出す */
        cam.face(f, [[-1.5, -28.0 + by, -15.5], [-5 - w * 0.5, -5.5 + by, -14.5], [-4 - w * 0.5, -3.5 + by, 13.5], [-1.5, -28.0 + by, 15.5]], { mat: 'htBack', form: 'cyly', sep: 6, bias: -0.35 });
      });
      part('シーツ布', () => {
        const top = [cam.xy(1, -28.0 + by, 15.5), cam.xy(1, -28.0 + by, -15.5)], bot = [];
        for (let i = 0; i <= 6; i++) {
          const u = i / 6, z = -15.5 + u * 31;
          const x = 1 + w * (0.65 + u * 0.35) + S(p.lag * 2 + u * 5) * 2.2;
          const y = -1.8 + by + S(p.lag * 2 + u * 6) * 1.8 - w * 0.4;
          bot.push(cam.xy(x, y, z));
        }
        f.shape(top.concat(bot), { mat: 'htClth', form: 'cyly', sep: 9, cast: 2.0, castA: 1.3, refl: RF, tex: SL.tx.fold(6.0, 2.4, p.lag) });
        for (let i = 0; i < 3; i++) {
          const yy = -21.5 + i * 5.6 + by;
          cam.line(f, [[1.5 + w * i * 0.22, yy, 14.5], [1.5 + w * i * 0.24, yy, -14.5]], { mat: 'htBlue', on: 'htClth', lvl: 4, w: 1.2 });
        }
      });
      part('留め具', () => {
        for (const z of [10.0, -10.0]) cam.box(f, -1.2, -30.0 + by, z - 1.2, 1.2, -25.2 + by, z + 1.2, { mat: 'htRed', lvl: 4, sep: 2 });
      });
      part('本体頭', () => {
        cam.box(f, -5.5, -33.2 + by, -6.5, 5.5, -25.0 + by, 6.5, { mat: 'htBlue', sep: 8, cast: 1.8, castA: 1.3, refl: RF });
        cam.face(f, [[5.8, -31.5 + by, 4.8], [5.8, -31.5 + by, -4.8], [5.8, -26.4 + by, -4.8], [5.8, -26.4 + by, 4.8]], { mat: 'htBlue', lvl: 0, sep: 1 });
      });
      part('目', () => {
        const eN = cam.xy(6.1, -29.0 + by, 2.4), eF = cam.xy(6.1, -29.0 + by, -2.4);
        drawRoboEye(f, eN[0], eN[1], p.eye, 'lamp', EK, hi, 0);
        drawRoboEye(f, eF[0], eF[1], p.eye, 'lamp', EK, hi, 1);
      });
      part.go();
    }
  });

  /* ---- 12. 客引き看板（3/4斜め前 山吹琺瑯A看板＋底裏内蔵2脚＋LED双光点＋紅矢印腕・専用15色 kya） ---- */
  register('kyakuhiki', {
    bw: 28, bh: 38, col: 'R', sh: [42, 9, 0],
    draw(f, p, hi) {
      const Z = { 背脚板: 8, 奥脚: 14, 手前脚: 20, 看板枠: 30, ネオン盤: 42, 電球: 50, 目: 58, 矢印腕: 70 };
      const EK = mkEK('kyIron', ['kyGold', 2], ['kyEye', 3], 'kyEye'), RF = ['kyRefl', -0.42, 3];
      const cam = SL.cam3(-0.64, -0.24, 0, -1.8);
      const part = SL.stack(f, Z), by = p.y, a = p.a;
      const leg3 = (lz, ph, back) => {
        const q = foot(p.w, ph, 3.8 * p.v, 2.8 * p.v);
        cam.tube(f, [[0, -9 + by, lz, 1.8], [q[0] * 0.5, -5.2 + by * 0.5 + q[1] * 0.5, lz, 1.6], [q[0], -1.8 + q[1], lz, 1.5]], { mat: 'kyIron', sep: 7, cast: back ? 0 : 1.4, castA: 1.2, refl: RF, bias: back ? -0.35 : 0 });
        cam.box(f, q[0] - 2.4, q[1] - 2.4, lz - 2.0, q[0] + 4.0, q[1], lz + 2.0, { mat: 'kyIron', sep: 4, bias: back ? -0.35 : 0.05 });
      };
      part('背脚板', () => {
        cam.box(f, -10.5, -29.0 + by, -9.2, -4.5, -6.5 + by, 9.2, { mat: 'kyIron', sep: 6, bias: -0.35 });
      });
      part('奥脚', () => leg3(-5.2, PI, 1));
      part('手前脚', () => leg3(5.2, 0, 0));
      f.push().move(0, by).turn(p.tilt + a * 0.14 + S(p.lag) * 0.025, 0, -6);
      part('看板枠', () => {
        cam.box(f, -4.8, -34.2, -11.4, 5.2, -7.2, 11.4, { mat: 'kyGold', sep: 9, cast: 2.2, castA: 1.4, refl: RF, tex: (X, Y) => ((Math.round(Y) % 3 === 0 || Math.round(X) % 4 === 0) ? -1.1 : 0.4) });
        for (let i = 0; i < 4; i++) cam.line(f, [[-4.0, -31 + i * 6.5, 11.6], [4.5, -31 + i * 6.5, 11.6]], { mat: 'kyIron', lvl: 2, w: 1 });
      });
      part('ネオン盤', () => {
        cam.face(f, [[5.5, -31.8, 9.4], [5.5, -31.8, -9.4], [5.5, -10.0, -9.4], [5.5, -10.0, 9.4]], { mat: 'kyIron', lvl: 0, sep: 2, tex: (X, Y) => (Math.round(Y) % 3 === 0 ? 0.65 : 0) });
        const barW = [14.8, 10.0, 13.0];
        for (let i = 0; i < 3; i++) {
          const yy = -20.0 + i * 3.4, hw = barW[i] * 0.5;
          cam.face(f, [[5.7, yy, hw], [5.7, yy, -hw], [5.7, yy + 1.8, -hw], [5.7, yy + 1.8, hw]], { mat: i === 1 ? 'kyRefl' : i === 2 ? 'kyRed' : 'kyEye', lvl: 4 + ((p.lag * 2 + i | 0) & 1), sep: 0 });
        }
      });
      part('電球', () => {
        for (let i = 0; i < 5; i++) {
          const bp = cam.xy(5.6, -33.2, 9.0 - i * 4.5);
          f.ell(bp[0], bp[1], 1.0, 1.0, { mat: 'kyEye', lvl: ((i + (p.lag * 2 | 0)) & 1) ? 7 : 3, sep: 0 });
        }
      });
      part('目', () => {
        const eN = cam.xy(5.9, -26.2, 3.8), eF = cam.xy(5.9, -26.2, -3.8);
        drawRoboEye(f, eN[0], eN[1], p.eye, 'lamp', EK, hi, 0);
        drawRoboEye(f, eF[0], eF[1], p.eye, 'lamp', EK, hi, 1);
      });
      f.pop();
      /* 看板の右外（-Z寄り前方）へ突き出して看板本体に一切被らない紅矢印腕 */
      part('矢印腕', () => {
        const k = max(0, a) * 10, u = a < 0 ? -a * 6.5 : 0;
        cam.tube(f, [[4.5, -19.5 + by, -10.5, 1.6], [10.5 + k, -18.0 + by - u, -12.0, 1.5]], { mat: 'kyIron', sep: 7 });
        const ax = 9.5 + k, ay = -18.0 + by - u, az = -12.0;
        cam.face(f, [[ax, ay - 2.8, az], [ax + 5.5, ay - 2.8, az], [ax + 5.5, ay - 6.2, az], [ax + 12.2, ay, az], [ax + 5.5, ay + 6.2, az], [ax + 5.5, ay + 2.8, az], [ax, ay + 2.8, az]], { mat: 'kyRed', form: 'cyly', sep: 8, cast: 1.8, castA: 1.3, refl: RF });
      });
      part.go();
    }
  });

  /* ---- 13. 置き配（3/4斜め前 双発ドローン＋3面段ボール箱＋奥手前スキッド＋LED双光点・専用15色 oki） ---- */
  register('okihai', {
    bw: 28, bh: 36, col: 'Y', sh: [36, 8, 0], fly: 1,
    draw(f, p, hi) {
      const Z = { 奥スキッド: 10, ローター奥: 14, 箱本体: 30, 覗き窓: 42, 目: 52, ローター前: 58, 手前スキッド: 64 };
      const EK = mkEK('okIron', ['okBox', 2], ['okEye', 4], 'okEye'), RF = ['okRefl', -0.42, 3];
      const cam = SL.cam3(-0.86, -0.24, 0, -1.6);
      const part = SL.stack(f, Z), by = -4.5 + p.y + S(p.lag) * 1.4 - (p.a < 0 ? -p.a * 4 : 0), spr = max(0, p.a) * 4.0;
      part('奥スキッド', () => {
        cam.tube(f, [[0, -6.5 + by, -6.5, 1.2], [spr, -0.5 + by * 0.4, -7.8 - spr * 0.5, 1.1]], { mat: 'okIron', sep: 6, bias: -0.35 });
        cam.tube(f, [[-5.5 + spr, -0.5 + by * 0.4, -7.8 - spr * 0.5, 1.0], [5.5 + spr, -0.5 + by * 0.4, -7.8 - spr * 0.5, 1.0]], { mat: 'okIron', sep: 5, bias: -0.35 });
      });
      part('ローター奥', () => {
        cam.tube(f, [[0, -25.2 + by, -13.5, 1.3], [0, -25.2 + by, 13.5, 1.3]], { mat: 'okIron', sep: 6 });
        const rR = cam.xy(0, -28.6 + by, -12.8);
        rotor(f, rR[0], rR[1], 7.0, p.lag + 1.2, 'okIron', 'okIron');
      });
      f.push().move(0, by).turn(p.tilt, 0, -14);
      part('箱本体', () => {
        cam.box(f, -8.5, -24.0, -9.8, 9.0, -6.2, 9.8, { mat: 'okBox', sideMat: 'okBack', sep: 9, cast: 2.0, castA: 1.4, refl: RF, tex: (X, Y) => ((Math.abs(Math.round(Y)) % 3 === 0) ? -0.9 : 0), grain: 0.6 });
        cam.face(f, [[9.2, -23.6, 1.6], [9.2, -23.6, -1.6], [9.2, -6.5, -1.6], [9.2, -6.5, 1.6]], { mat: 'okBox', lvl: 6, on: 'okBox', sep: 0 });
        cam.face(f, [[9.2, -10.5, 7.2], [9.2, -10.5, 2.5], [9.2, -7.6, 2.5], [9.2, -7.6, 7.2]], { mat: 'okRed', lvl: 6, sep: 0.8 });
        cam.face(f, [[9.2, -10.5, -4.2], [9.2, -10.5, -7.4], [9.2, -7.6, -7.4], [9.2, -7.6, -4.2]], { mat: 'okRed', lvl: 3, sep: 0.8 });
      });
      part('覗き窓', () => {
        cam.face(f, [[9.3, -19.2, 6.8], [9.3, -19.2, -6.8], [9.3, -12.6, -6.8], [9.3, -12.6, 6.8]], { mat: 'okIron', lvl: 1, sep: 1.8, tex: (X, Y) => ((Math.abs(Math.round(Y)) % 3 === 0) ? 0.9 : 0) });
      });
      part('目', () => {
        const eN = cam.xy(9.6, -15.8, 3.0), eF = cam.xy(9.6, -15.8, -3.0);
        drawRoboEye(f, eN[0], eN[1], p.eye, 'lamp', EK, hi, 0);
        drawRoboEye(f, eF[0], eF[1], p.eye, 'lamp', EK, hi, 1);
      });
      f.pop();
      part('ローター前', () => {
        const rL = cam.xy(0, -28.6 + by, 12.8);
        rotor(f, rL[0], rL[1], 7.0, p.lag, 'okIron', 'okIron');
      });
      part('手前スキッド', () => {
        cam.tube(f, [[0, -6.5 + by, 6.5, 1.2], [spr, -0.5 + by * 0.4, 7.8 + spr * 0.5, 1.1]], { mat: 'okIron', sep: 6 });
        cam.tube(f, [[-5.5 + spr, -0.5 + by * 0.4, 7.8 + spr * 0.5, 1.0], [5.5 + spr, -0.5 + by * 0.4, 7.8 + spr * 0.5, 1.0]], { mat: 'okIron', sep: 5 });
      });
      part.go();
    }
  });

  /* ---- 14. 缶つぶし（3/4斜め前 左右2履帯＋3面濃青運転台＋紅スリット眼＋油圧圧砕爪・専用15色 kan） ---- */
  register('kantsubushi', {
    bw: 34, bh: 38, col: 'R', sh: [50, 11, 1],
    draw(f, p, hi) {
      const Z = { 奥履帯: 10, 車体: 26, バイザー: 38, 目: 48, 手前履帯: 56, 油圧腕: 66, 圧砕爪: 76 };
      const EK = mkEK('knIron', ['knBlue', 2], ['knEye', 4], 'knEye'), RF = ['knYel', -0.45, 2];
      const cam = SL.cam3(-0.58, -0.22, 0, -4.4);
      const part = SL.stack(f, Z), by = p.y, a = p.a, u = a < 0 ? -a : 0, d = max(0, a);
      const track3 = (tz, back) => {
        cam.box(f, -15.5, -8.8, tz - 2.3, 12.0, -0.2, tz + 2.3, { mat: 'knIron', sep: 8, bias: back ? -0.4 : -0.1, refl: RF });
        if (!back) for (let i = 0; i < 3; i++) {
          const wp = cam.xy(-10.5 + i * 9.0, -4.5, tz + 2.4);
          f.ell(wp[0], wp[1], 2.5, 2.8, { mat: 'knBlue', form: 'sphere', sep: 1.5 });
        }
      };
      part('奥履帯', () => track3(-7.6, 1));
      f.push().move(0, by).turn(p.tilt, 0, -6);
      part('車体', () => {
        cam.box(f, -14.2, -25.2, -7.8, 10.2, -8.8, 7.8, { mat: 'knBlue', sep: 9, cast: 2.2, castA: 1.4, refl: RF, tex: pTex(5, -0.7) });
        for (let i = 0; i < 4; i++) {
          const sx = -12.0 + i * 5.2;
          cam.face(f, [[sx, -9.2, 8.0], [sx + 2.2, -12.4, 8.0], [sx + 4.2, -12.4, 8.0], [sx + 2.0, -9.2, 8.0]], { mat: 'knYel', lvl: 5, sep: 0 });
        }
      });
      part('バイザー', () => {
        cam.face(f, [[10.5, -23.2, 6.2], [10.5, -23.2, -6.2], [10.5, -15.2, -6.2], [10.5, -15.2, 6.2]], { mat: 'knIron', lvl: 0, sep: 1.8 });
      });
      part('目', () => {
        const eN = cam.xy(10.8, -19.2, 3.0), eF = cam.xy(10.8, -19.2, -3.0);
        drawRoboEye(f, eN[0], eN[1], p.eye, 'slit', EK, hi, 0);
        drawRoboEye(f, eF[0], eF[1], p.eye, 'slit', EK, hi, 1);
      });
      const cx = 16.5 + d * 8.5 - u * 9.5, cy = -28.0 - u * 4.5 + d * 14.5;
      part('油圧腕', () => {
        cam.tube(f, [[-8.5, -24.5, 0, 2.7], [-3.5 - u * 3.5, -32.2 - u * 2.5 + d * 4.5, 0, 2.4], [11.5 + d * 5 - u * 8.0, -31.5 - u * 2.5 + d * 7.5, 0, 2.3]], { mat: 'knIron', sep: 9, cast: 2.0, castA: 1.4, refl: RF });
        cam.tube(f, [[10.5 + d * 5 - u * 8.0, -31.5 - u * 2.5 + d * 7.5, 0, 1.9], [cx, cy + 1.0, 0, 2.1]], { mat: 'knYel', sep: 7 });
      });
      part('圧砕爪', () => {
        cam.box(f, cx - 5.5, cy, -5.0, cx + 7.2, cy + 8.4, 5.0, { mat: 'knRed', sep: 9, cast: 2.0, castA: 1.4, refl: RF });
        for (let i = 0; i < 3; i++) {
          const tx = cx - 4.0 + i * 4.2;
          cam.box(f, tx, cy + 6.5, -3.8, tx + 2.4, cy + 10.6, 3.8, { mat: 'knIron', lvl: 5, sep: 1 });
        }
      });
      f.pop();
      part('手前履帯', () => track3(7.6, 0));
      part.go();
    }
  });

  /* ---- 15. 巻き尺（3/4斜め前 3面コンベックス胴体＋側面ドラム窓＋正面LED双光点＋目盛鋼帯・専用15色 mak） ---- */
  register('makijaku', {
    bw: 29, bh: 34, col: 'Y', sh: [42, 9, 0],
    draw(f, p, hi) {
      const Z = { 奥輪: 10, 鋼帯: 22, ケース: 34, ドラム窓: 46, 正面バイザー: 52, 目: 60, 手前輪: 68 };
      const EK = mkEK('mkIron', ['mkYel', 2], ['mkEye', 4], 'mkEye'), RF = ['mkRefl', -0.42, 3];
      const cam = SL.cam3(-0.66, -0.22, 0, -1.4);
      const part = SL.stack(f, Z), by = p.y, L = max(0, p.a) * 34, u = p.a < 0 ? -p.a * 2.5 : 0;
      const wh3 = (wx, wz, back) => {
        const q = cam.xy(wx, -3.6, wz);
        f.ell(q[0], q[1], 3.1, 3.6, { mat: 'mkIron', form: 'sphere', sep: 7, bias: back ? -0.4 : -0.1, cast: back ? 0 : 1.2, castA: 1.1 });
        f.ell(q[0], q[1], 1.7, 1.9, { mat: back ? 'mkBack' : 'mkYel', form: 'sphere', sep: 1.2 });
      };
      part('奥輪', () => { wh3(-8.0, -6.8, 1); wh3(5.5, -6.8, 1); });
      f.push().move(0, by).turn(p.tilt, 0, -5);
      part('鋼帯', () => {
        if (L > 2) {
          cam.box(f, 9.5, -9.2, -1.8, 9.5 + L, -5.6, 1.8, { mat: 'mkIron', lvl: 6, sep: 5 });
          for (let i = 4; i < L; i += 5) {
            const mp = cam.xy(9.5 + i, -9.2, 1.9);
            f.dot(mp[0], mp[1] + 1, { mat: i % 10 < 5 ? 'mkRed' : 'mkIron', lvl: 2, lock: 1 });
          }
        }
        cam.box(f, 9.5 + L, -11.4, -2.5, 13.0 + L, -3.8, 2.5, { mat: 'mkRed', sep: 6 });
      });
      part('ケース', () => {
        /* 3/4立体丸型コンベックス（奥ドーム→外周厚み帯→手前丸面で「巻き尺」の丸シルエットを明確化！） */
        const poly = (z) => [[-13.0 - u, -7.0, z], [-13.5 - u, -19.2, z], [-7.2 - u, -27.5, z], [3.5, -27.5, z], [9.8, -20.0, z], [10.2, -4.5, z], [-10.5 - u, -4.5, z]];
        const bP = poly(-6.5), fP = poly(6.5);
        cam.face(f, bP, { mat: 'mkBack', form: 'sphere', sep: 8, bias: -0.35, refl: RF });
        /* 天面〜正面の厚み帯を連続ポリゴンで繋ぐ */
        cam.face(f, [bP[1], bP[2], bP[3], bP[4], bP[5], fP[5], fP[4], fP[3], fP[2], fP[1]], { mat: 'mkYel', form: 'cyly', sep: 8, bias: 0.18, refl: RF, tex: pTex(5, -0.8) });
        cam.face(f, fP, { mat: 'mkYel', form: 'sphere', sep: 9, cast: 2.2, castA: 1.4, refl: RF, tex: pTex(5, -0.85) });
      });
      part('ドラム窓', () => {
        const dc = cam.xy(-1.8 - u, -16.2, 6.8);
        f.ell(dc[0], dc[1], 6.4, 7.2, { mat: 'mkIron', form: 'sphere', sep: 5 });
        f.ell(dc[0], dc[1], 4.4, 5.0, { mat: 'mkIron', lvl: 0, sep: 0 });
        for (let i = 0; i < 6; i++) f.dot(dc[0] + C(i + p.w) * 5.2, dc[1] + S(i + p.w) * 5.8, { mat: 'mkIron', lvl: 6, lock: 1 });
      });
      part('正面バイザー', () => {
        cam.face(f, [[10.2, -22.2, 4.8], [10.2, -22.2, -4.8], [10.2, -14.8, -4.8], [10.2, -14.8, 4.8]], { mat: 'mkIron', lvl: 0, sep: 1.6 });
      });
      part('目', () => {
        const eN = cam.xy(10.5, -18.5, 2.2), eF = cam.xy(10.5, -18.5, -2.2);
        drawRoboEye(f, eN[0], eN[1], p.eye, 'lamp', EK, hi, 0);
        drawRoboEye(f, eF[0], eF[1], p.eye, 'lamp', EK, hi, 1);
      });
      f.pop();
      part('手前輪', () => { wh3(-8.0, 7.2, 0); wh3(5.5, 7.2, 0); });
      part.go();
    }
  });

  /* ---- 16. 撮り逃げ（3/4斜め前 正三角三脚＋3面革張り一眼カメラ＋突出レンズ筒＆光学単眼レンズ・専用15色 tor） ---- */
  register('toriniga', {
    bw: 28, bh: 38, col: 'W', sh: [36, 8, 0],
    draw(f, p, hi) {
      const Z = { 奥三脚: 12, 手前三脚: 20, カメラ胴: 34, 天板閃光: 46, レンズ筒: 58, 目: 68, 閃光線: 78 };
      const EK = mkEK('trBack', ['trChrome', 3], ['trLens', 4], 'trLens'), RF = ['trRefl', -0.42, 3];
      const cam = SL.cam3(-0.78, -0.24, 0, -4.6);
      const part = SL.stack(f, Z), by = p.y, b = -p.a * 2.2;
      const triLeg = (lx, lz, ph, back) => {
        const q = foot(p.w, ph, 3.8 * p.v, 2.8 * p.v);
        cam.tube(f, [[0, -18.5 + by, 0, 1.6], [lx * 0.55 + q[0] * 0.5, -9.2 + q[1] * 0.5, lz * 0.55, 1.4], [lx + q[0], -0.4 + q[1], lz, 1.3]], { mat: back ? 'trBack' : 'trChrome', sep: 7, bias: back ? -0.35 : 0 });
      };
      part('奥三脚', () => triLeg(5.5, -8.5, PI * 0.7, 1));
      part('手前三脚', () => { triLeg(-8.5, 6.0, 0, 0); triLeg(6.5, 7.5, PI * 1.4, 0); });
      f.push().move(b, by).turn(p.tilt + (p.a < 0 ? p.a * 0.14 : 0), 0, -20);
      part('カメラ胴', () => {
        cam.box(f, -8.2, -30.2, -10.5, 8.0, -17.6, 10.5, { mat: 'trBody', sep: 9, cast: 2.2, castA: 1.4, refl: RF, tex: (X, Y) => ((((Math.round(X) + Math.round(Y)) & 1) ? -0.95 : 0.55)), grain: 0.7 });
        cam.face(f, [[8.3, -27.0, 8.8], [8.3, -27.0, 5.8], [8.3, -24.2, 5.8], [8.3, -24.2, 8.8]], { mat: 'trRed', lvl: 4, sep: 1 });
      });
      part('天板閃光', () => {
        cam.box(f, -8.4, -32.0, -10.7, 8.2, -29.6, 10.7, { mat: 'trChrome', sep: 5, bias: 0.2 });
        cam.box(f, -4.5, -35.2, -5.2, 4.5, -31.8, 5.2, { mat: 'trChrome', sep: 6 });
        cam.face(f, [[4.7, -34.5, 3.6], [4.7, -34.5, -3.6], [4.7, -32.4, -3.6], [4.7, -32.4, 3.6]], { mat: 'trLens', lvl: p.a > 0.2 ? 7 : 5, sep: 0 });
      });
      part('レンズ筒', () => {
        cam.tube(f, [[7.0, -24.8, 0, 5.8], [13.0, -24.8, 0, 5.4]], { mat: 'trChrome', sep: 8, cast: 1.8, castA: 1.3, refl: RF });
        const lc = cam.xy(13.6, -24.8, 0);
        f.ell(lc[0], lc[1], 4.4, 4.8, { mat: 'trBack', lvl: 0, sep: 0 });
      });
      part('目', () => {
        const lc = cam.xy(14.0, -24.8, 0);
        drawRoboEye(f, lc[0], lc[1], p.eye, 'optic', EK, hi, 0);
      });
      part('閃光線', () => {
        if (p.a > 0.45) {
          const fc = cam.xy(6.0, -35.0, 0);
          for (let i = 0; i < 6; i++) {
            const an = i / 6 * P2;
            f.line([[fc[0] + C(an) * 4.5, fc[1] + S(an) * 3.8], [fc[0] + C(an) * 9.5, fc[1] + S(an) * 7.8]], { mat: 'trLens', lvl: 7, w: 1 });
          }
        }
      });
      f.pop(); part.go();
    }
  });

  /* ---- 17. 延長くらげ（3/4斜め前 4方向コード触手＋氷蒼立体傘＋タップ帯＋LED双光点・専用15色 kur） ---- */
  register('kurage', {
    bw: 28, bh: 38, col: 'V', sh: [32, 7, 0], fly: 1,
    draw(f, p, hi) {
      const Z = { 奥触手: 12, 手前触手: 20, 氷傘: 34, タップ帯: 48, 目: 60 };
      const EK = mkEK('kuBack', ['kuBell', 2], ['kuEye', 4], 'kuEye'), RF = ['kuRefl', -0.42, 3];
      const cam = SL.cam3(-0.78, -0.24, 0, -1.6);
      const part = SL.stack(f, Z), by = -5.5 + p.y + S(p.lag) * 1.6, o = 1 + S(p.lag * 2) * 0.05 + p.a * 0.12;
      const tent = (i, x, z, back) => {
        const sw = S(p.lag * 2 + i * 1.1) * 2.4, d = max(0, p.a) * (6.5 + i * 2.8);
        const tx = x - sw * 0.5 + d, ty = -2.2 + by * 0.4 - (i & 1) * 1.8 - d * 0.2;
        cam.tube(f, [[x, -15.5 + by, z, 1.3], [x + sw, -8.5 + by, z, 1.2], [tx, ty, z, 1.1]], { mat: back ? 'kuBack' : 'kuCord', sep: 7, refl: RF, bias: back ? -0.35 : 0 });
        cam.box(f, tx - 1.8, ty - 0.5, z - 1.4, tx + 2.2, ty + 2.2, z + 1.4, { mat: 'kuPlug', lvl: 5, sep: 3 });
        const pp = cam.xy(tx, ty + 2.4, z);
        f.line([[pp[0] - 1, pp[1]], [pp[0] - 1, pp[1] + 1.5]], { mat: 'kuCord', lvl: 6, w: 1 });
        f.line([[pp[0] + 1, pp[1]], [pp[0] + 1, pp[1] + 1.5]], { mat: 'kuCord', lvl: 6, w: 1 });
      };
      part('奥触手', () => { tent(0, -5.5, -6.2, 1); tent(1, 5.5, -6.2, 1); });
      part('手前触手', () => { tent(2, -5.5, 6.2, 0); tent(3, 5.5, 6.2, 0); });
      f.push().move(0, by).turn(p.tilt, 0, -20);
      part('氷傘', () => {
        const c = cam.xy(0, -21.5, 0);
        f.shape([[c[0] - 13.5 * o, c[1] + 5.8], [c[0] - 12.2 * o, c[1] - 2.5], [c[0] - 5.8, c[1] - 9.2], [c[0] + 4.8, c[1] - 9.4], [c[0] + 11.8 * o, c[1] - 3.2], [c[0] + 13.6 * o, c[1] + 5.8]], { mat: 'kuBell', form: 'sphere', sep: 9, cast: 2.2, castA: 1.4, refl: RF, tex: (X, Y) => ((Math.abs(Math.round(X)) % 3 === 0 || Math.abs(Math.round(Y)) % 4 === 0) ? -1.0 : 0.45) });
        for (const rx of [-7.2, -2.5, 2.5, 7.2]) f.line([[c[0] + rx * 0.4, c[1] - 8.2], [c[0] + rx, c[1] + 4.0]], { mat: 'kuRefl', on: 'kuBell', lvl: 6, w: 1 });
        f.ell(c[0] - 4.2, c[1] - 4.8, 3.4, 1.3, { mat: 'kuBell', lvl: 7, sep: 0 });
      });
      part('タップ帯', () => {
        const c = cam.xy(0, -14.8, 0);
        f.ell(c[0], c[1], 13.6 * o, 3.6, { mat: 'kuCord', form: 'cyly', sep: 6 });
        for (let i = 0; i < 5; i++) {
          const an = -0.3 + i * 0.42;
          const sp = cam.xy(C(an) * 12.2, -14.8, S(an) * 12.2);
          f.rect(sp[0] - 1.1, sp[1] - 1.0, 2.2, 2.0, { mat: i === ((p.lag * 1.5 | 0) % 5) ? 'kuEye' : 'kuBack', lvl: 5, sep: 0 });
        }
      });
      part('目', () => {
        const eN = cam.xy(10.2, -21.8, 3.8), eF = cam.xy(10.8, -21.8, -3.2);
        drawRoboEye(f, eN[0], eN[1], p.eye, 'lamp', EK, hi, 0);
        drawRoboEye(f, eF[0], eF[1], p.eye, 'lamp', EK, hi, 1);
      });
      f.pop(); part.go();
    }
  });

  /* ---- 18. 車庫ねずみ（3/4斜め前 ミニ路面電車ねずみ＋左右ブリキ丸耳＋LED双光点・専用15色 sha） ---- */
  register('shakoneko', {
    bw: 33, bh: 34, col: 'G', sh: [48, 10, 1],
    draw(f, p, hi) {
      const Z = { 針金尾: 10, 奥輪: 16, 奥耳: 22, 車体: 30, 窓顔: 42, 目: 52, 手前耳: 58, 手前輪: 66, 髭: 74 };
      const EK = mkEK('shBack', ['shGrn', 2], ['shEye', 4], 'shEye'), RF = ['shRefl', -0.42, 3];
      const cam = SL.cam3(-0.58, -0.22, 0, -1.4);
      const part = SL.stack(f, Z), by = p.y, sw = S(p.lag);
      const wh3 = (wx, wz, back) => {
        const q = cam.xy(wx, -3.6, wz);
        f.ell(q[0], q[1], 3.1, 3.6, { mat: back ? 'shBack' : 'shGrn', form: 'sphere', sep: 7, bias: back ? -0.4 : -0.1, cast: back ? 0 : 1.2, castA: 1.1 });
        f.ell(q[0], q[1], 1.7, 1.9, { mat: 'shBody', form: 'sphere', sep: 1.2 });
      };
      part('針金尾', () => {
        cam.tube(f, [[-15.5, -11.0 + by, 0, 1.2], [-22.5, -14.0 + by + sw * 1.8, 0, 1.0], [-26.5, -8.5 + by + sw * 2.4, 0, 0.9]], { mat: 'shBack', sep: 6 });
      });
      part('奥輪', () => { wh3(-10.0, -7.8, 1); wh3(6.5, -7.8, 1); });
      f.push().move(0, by).turn(p.tilt, 0, -5);
      part('奥耳', () => {
        const ep = cam.xy(6.0, -26.5, -5.8);
        f.ell(ep[0], ep[1], 3.8, 3.8, { mat: 'shBack', form: 'sphere', sep: 7, bias: -0.25 });
        f.ell(ep[0] + 0.5, ep[1], 2.0, 2.0, { mat: 'shPink', lvl: 3, sep: 0 });
      });
      part('車体', () => {
        cam.box(f, -15.5, -23.2, -7.8, 13.8, -5.6, 7.8, { mat: 'shBody', topMat: 'shRefl', sep: 9, cast: 2.2, castA: 1.4, refl: RF, tex: (X, Y) => ((Math.abs(Math.round(X)) % 2 === 0) ? -1.4 : ((Math.abs(Math.round(Y)) % 3 === 0) ? 1.1 : 0)) });
        cam.box(f, -11.0, -25.4, -4.5, -2.5, -23.0, 4.5, { mat: 'shGrn', sep: 5, bias: -0.1 });
        cam.face(f, [[-15.4, -12.4, 8.0], [13.6, -12.4, 8.0], [13.6, -6.2, 8.0], [-15.4, -6.2, 8.0]], { mat: 'shGrn', lvl: 4, sep: 0, tex: (X, Y) => (Math.abs(Math.round(X)) % 2 === 0 ? -1.4 : 0.9) });
        cam.face(f, [[14.0, -12.4, 7.8], [14.0, -12.4, -7.8], [14.0, -6.2, -7.8], [14.0, -6.2, 7.8]], { mat: 'shGrn', lvl: 3, sep: 0 });
        cam.line(f, [[-15.4, -12.8, 8.1], [13.8, -12.8, 8.1]], { mat: 'shEye', lvl: 5, w: 1 });
      });
      part('窓顔', () => {
        for (let i = 0; i < 3; i++) {
          const sx = -13.0 + i * 7.8;
          cam.face(f, [[sx, -20.6, 8.0], [sx + 5.2, -20.6, 8.0], [sx + 5.2, -14.8, 8.0], [sx, -14.8, 8.0]], { mat: 'shEye', lvl: 5, sep: 1 });
        }
        cam.face(f, [[14.1, -21.2, 6.2], [14.1, -21.2, -6.2], [14.1, -13.6, -6.2], [14.1, -13.6, 6.2]], { mat: 'shBack', lvl: 0, sep: 1.5 });
      });
      part('目', () => {
        const eN = cam.xy(14.4, -17.5, 2.8), eF = cam.xy(14.4, -17.5, -2.8);
        drawRoboEye(f, eN[0], eN[1], p.eye, 'lamp', EK, hi, 0);
        drawRoboEye(f, eF[0], eF[1], p.eye, 'lamp', EK, hi, 1);
      });
      part('手前耳', () => {
        const ep = cam.xy(5.0, -26.5, 5.8);
        f.ell(ep[0], ep[1], 4.2, 4.0, { mat: 'shBody', form: 'sphere', sep: 8, cast: 1.4, castA: 1.1, refl: RF });
        f.ell(ep[0] + 0.6, ep[1], 2.2, 2.2, { mat: 'shPink', lvl: 4, sep: 0 });
      });
      part('髭', () => {
        const np = cam.xy(14.8, -10.0, 0);
        f.ell(np[0], np[1], 2.0, 1.8, { mat: 'shPink', lvl: 5, sep: 2 });
        for (const s of [-1, 1]) {
          cam.line(f, [[14.6, -9.8, 1.5], [17.0, -9.8 + s * 2.0, 6.8]], { mat: 'shBack', lvl: 5, w: 1 });
          cam.line(f, [[14.6, -9.8, -1.5], [17.0, -9.8 + s * 2.0, -6.8]], { mat: 'shBack', lvl: 5, w: 1 });
        }
      });
      f.pop();
      part('手前輪', () => { wh3(-10.0, 8.0, 0); wh3(6.5, 8.0, 0); });
      part.go();
    }
  });

  /* ---- 19. 夜ふかしラジオ（3/4斜め前 底裏内蔵2脚＋3面胡桃木箱＋正面スピーカー＆発光文字盤＋LED双光点・専用15色 yof） ---- */
  register('yofukashi', {
    bw: 29, bh: 38, col: 'V', sh: [42, 9, 0],
    draw(f, p, hi) {
      const Z = { アンテナ: 10, 奥脚: 14, 手前脚: 20, 木箱: 32, スピーカー: 44, 文字盤: 50, 目: 58, 電波: 70 };
      const EK = mkEK('yfIron', ['yfBrass', 2], ['yfDial', 4], 'yfDial'), RF = ['yfRefl', -0.42, 3];
      const cam = SL.cam3(-0.88, -0.24, 0, -1.8);
      const part = SL.stack(f, Z), by = p.y, a = p.a;
      const leg3 = (lz, ph, back) => {
        const q = foot(p.w, ph, 3.8 * p.v, 2.8 * p.v);
        cam.tube(f, [[0, -9 + by, lz, 1.8], [q[0] * 0.5, -5.2 + by * 0.5 + q[1] * 0.5, lz, 1.6], [q[0], -1.8 + q[1], lz, 1.5]], { mat: back ? 'yfBack' : 'yfIron', sep: 7, cast: back ? 0 : 1.4, castA: 1.2, refl: RF, bias: back ? -0.35 : 0 });
        cam.box(f, q[0] - 2.4, q[1] - 2.4, lz - 2.0, q[0] + 4.0, q[1], lz + 2.0, { mat: 'yfIron', sep: 4, bias: back ? -0.35 : 0.05 });
      };
      part('奥脚', () => leg3(-5.2, PI, 1));
      part('手前脚', () => leg3(5.2, 0, 0));
      f.push().move(0, by).turn(p.tilt, 0, -6);
      part('アンテナ', () => {
        const ax = -8.5 - a * 2.2 + S(p.lag) * 1.1;
        cam.line(f, [[-4.5, -28.0, -3.5], [ax, -33.0, -4.8]], { mat: 'yfIron', lvl: 5, w: 1.3 });
        const tp = cam.xy(ax, -33.6, -4.8);
        f.ell(tp[0], tp[1], 1.5, 1.5, { mat: 'yfDial', lvl: 2, sep: 2 });
      });
      part('木箱', () => {
        cam.box(f, -7.2, -28.8, -11.8, 7.5, -7.5, 11.8, { mat: 'yfWood', sep: 9, cast: 2.2, castA: 1.4, refl: RF, tex: (X, Y) => ((Math.abs(Math.round(Y)) % 3 === 0) ? -1.15 : (Math.abs(Math.round(X)) % 6 === 0 ? 0.65 : 0)), grain: 0.65 });
        cam.line(f, [[7.6, -26.8, 10.5], [7.6, -26.8, -10.5]], { mat: 'yfBrass', lvl: 5, w: 1.2 });
      });
      part('スピーカー', () => {
        const sc = cam.xy(7.8, -16.8, 5.4);
        f.ell(sc[0], sc[1], 4.8, 5.6, { mat: 'yfBrass', form: 'sphere', sep: 5 });
        f.ell(sc[0], sc[1], 3.5 + max(0, a) * 0.6, 4.1 + max(0, a) * 0.7, { mat: 'yfIron', lvl: 1, sep: 0, tex: (X, Y) => ((Math.round(X) + Math.round(Y)) % 2 === 0 ? 1.5 : 0) });
      });
      part('文字盤', () => {
        cam.face(f, [[7.8, -23.8, -0.5], [7.8, -23.8, -9.8], [7.8, -16.8, -9.8], [7.8, -16.8, -0.5]], { mat: 'yfIron', lvl: 0, sep: 1.5 });
        cam.face(f, [[7.8, -14.2, -0.5], [7.8, -14.2, -9.8], [7.8, -11.8, -9.8], [7.8, -11.8, -0.5]], { mat: 'yfDial', lvl: 5, sep: 1 });
        const nz = -1.8 - ((S(p.lag) + 1) * 3.4 | 0);
        cam.line(f, [[8.0, -14.8, nz], [8.0, -11.2, nz]], { mat: 'yfDial', lvl: 1, w: 1.2 });
        for (const kz of [-2.4, -7.8]) {
          const kp = cam.xy(8.0, -9.8, kz);
          f.ell(kp[0], kp[1], 1.4, 1.5, { mat: 'yfBrass', lvl: 5, sep: 1 });
        }
      });
      part('目', () => {
        const eN = cam.xy(8.1, -20.2, -2.8), eF = cam.xy(8.1, -20.2, -7.6);
        drawRoboEye(f, eN[0], eN[1], p.eye, 'lamp', EK, hi, 0);
        drawRoboEye(f, eF[0], eF[1], p.eye, 'lamp', EK, hi, 1);
      });
      part('電波', () => {
        if (a > 0.2) {
          const oc = cam.xy(9.5, -17.0, 0);
          for (let i = 1; i <= 3; i++) {
            const r = 3.5 + i * 4.2 * a;
            f.line([[oc[0] + r * 0.65, oc[1] - r * 0.65], [oc[0] + r, oc[1]], [oc[0] + r * 0.65, oc[1] + r * 0.65]], { mat: 'yfDial', lvl: 6, w: 1.2 });
          }
        }
      });
      f.pop(); part.go();
    }
  });

  /* ---- 20. 角砂糖のハカリ（菓子×デジタル計量・3/4台はかり＋底裏内蔵2脚＋真鍮秤皿＆角砂糖＋7セグLED双灯・専用15色 hak） ---- */
  register('hakari', {
    bw: 28, bh: 37, col: 'B', sh: [40, 9, 0],
    draw(f, p, hi) {
      const Z = { 奥脚: 12, 手前脚: 18, 秤胴: 30, 表示盤: 42, 目: 52, 秤支柱: 60, 秤皿: 68, 角砂糖: 78 };
      const EK = mkEK('hlBack', ['hlIron', 2], ['hlEye', 4], 'hlEye'), RF = ['hlRefl', -0.42, 3];
      const cam = SL.cam3(-0.78, -0.24, 0, -2.4);
      f.grain = 0.62; f.soft = 1;
      const part = SL.stack(f, Z), by = p.y, a = p.a;
      const leg3 = (lz, ph, back) => {
        const q = foot(p.w, ph, 3.6 * p.v, 2.6 * p.v);
        cam.tube(f, [[0, -8.5 + by, lz, 1.8], [q[0], -1.8 + q[1], lz, 1.5]], { mat: back ? 'hlBack' : 'hlIron', sep: 7, bias: back ? -0.35 : 0 });
        cam.box(f, q[0] - 2.4, q[1] - 2.4, lz - 2.0, q[0] + 4.0, q[1], lz + 2.0, { mat: 'hlBrass', sep: 4, bias: back ? -0.35 : 0.1 });
      };
      part('奥脚', () => leg3(-5.0, PI, 1));
      part('手前脚', () => leg3(5.0, 0, 0));
      f.push().move(0, by).turn(p.tilt, 0, -6);
      part('秤胴', () => {
        cam.box(f, -8.5, -22.8, -9.8, 8.8, -7.2, 9.8, { mat: 'hlIron', side: 'hlBack', top: 'hlIron', sep: 9, cast: 2.2, castA: 1.4, refl: RF, tex: (X, Y) => ((Math.round(X) + Math.round(Y)) & 1 ? 1.8 : -1.8) });
        cam.line(f, [[-8.0, -10.5, 10.0], [8.5, -10.5, 10.0]], { mat: 'hlBrass', lvl: 5, w: 1.2 });
        cam.line(f, [[-8.0, -16.5, 10.0], [8.5, -16.5, 10.0]], { mat: 'hlBack', lvl: 2, w: 1 });
      });
      part('表示盤', () => {
        cam.face(f, [[9.1, -20.8, 7.6], [9.1, -20.8, -7.6], [9.1, -10.2, -7.6], [9.1, -10.2, 7.6]], { mat: 'hlIron', lvl: 1, sep: 2, tex: (X, Y) => (Math.round(Y) & 1 ? 1.2 : -1.0) });
        cam.line(f, [[9.2, -15.2, 7.2], [9.2, -15.2, -7.2]], { mat: 'hlBrass', lvl: 4, w: 1 });
        /* 7セグデジタル数値バー */
        for (let i = 0; i < 3; i++) {
          const zz = 5.2 - i * 4.4;
          cam.face(f, [[9.3, -13.6, zz], [9.3, -13.6, zz - 2.6], [9.3, -11.4, zz - 2.6], [9.3, -11.4, zz]], { mat: i === 2 ? 'hlBrass' : 'hlEye', lvl: 5, sep: 0 });
        }
      });
      part('目', () => {
        const eN = cam.xy(9.4, -17.4, 3.0), eF = cam.xy(9.4, -17.4, -3.0);
        drawRoboEye(f, eN[0], eN[1], p.eye, 'lamp', EK, hi, 0);
        drawRoboEye(f, eF[0], eF[1], p.eye, 'lamp', EK, hi, 1);
      });
      const tip = max(0, a) * 5.0;
      part('秤支柱', () => {
        cam.tube(f, [[0, -22.5, 0, 2.1], [tip * 0.4, -27.2, 0, 1.8]], { mat: 'hlBrass', sep: 7 });
      });
      part('秤皿', () => {
        const sc = cam.xy(tip * 0.5, -27.5, 0);
        f.ell(sc[0], sc[1], 12.6, 3.6, { mat: 'hlBrass', form: 'sphere', sep: 8, cast: 1.6, castA: 1.2, refl: RF });
      });
      part('角砂糖', () => {
        const dy = max(0, a) * 3.5;
        cam.box(f, -4.8 + tip, -33.2 - dy, -5.0, 0.8 + tip, -27.6 - dy, 0.8, { mat: 'hlCube', sep: 6, tex: pTex(2, -0.9) });
        cam.box(f, 0.6 + tip, -33.0 - dy, 0.2, 6.2 + tip, -27.5 - dy, 5.8, { mat: 'hlCube', sep: 6, tex: pTex(2, -0.9) });
        cam.box(f, -2.0 + tip * 1.4, -37.2 - dy * 1.4, -2.2, 3.6 + tip * 1.4, -32.2 - dy * 1.4, 3.4, { mat: 'hlCube', sep: 7, bias: 0.15, tex: pTex(2, -0.8) });
      });
      f.pop(); part.go();
    }
  });

  /* ---- 21. 御札のトオリ（和風×ホロサイバー・3/4朱鳥居枠＋狐面LEDスリット＋ホバー推進＋電子御札・専用15色 too） ---- */
  register('toori', {
    bw: 28, bh: 38, col: 'R', sh: [34, 7, 0], fly: 1,
    draw(f, p, hi) {
      const Z = { 奥御札: 10, 奥鳥居柱: 18, ホバー: 24, 狐面: 34, 目: 44, 手前鳥居柱: 54, 笠木: 64, 手前御札: 74 };
      const EK = mkEK('toIron', ['toBack', 2], ['toEye', 4], 'toEye'), RF = ['toRefl', -0.42, 3];
      const cam = SL.cam3(-0.76, -0.24, 0, 2.8);
      f.grain = 0.62; f.soft = 1;
      const part = SL.stack(f, Z), by = -3.2 + p.y + S(p.lag) * 1.4, a = max(0, p.a);
      const ofuda = (ox, oy, oz, idx) => {
        const w = S(p.lag * 2 + idx * 1.6) * 1.8;
        cam.face(f, [[ox, oy - 3.8 + w, oz + 1.6], [ox, oy - 3.8 + w, oz - 1.6], [ox, oy + 3.8 + w, oz - 1.6], [ox, oy + 3.8 + w, oz + 1.6]], { mat: 'toEye', lvl: 6, sep: 4, bias: 0.2 });
        cam.line(f, [[ox + 0.3, oy - 2.0 + w, oz], [ox + 0.3, oy + 2.0 + w, oz]], { mat: 'toRed', lvl: 4, w: 1 });
      };
      part('奥御札', () => ofuda(-2 + a * 18, -20 + by, -13.5, 0));
      part('奥鳥居柱', () => {
        cam.tube(f, [[0, -6.5 + by, -9.0, 2.0], [0, -30.5 + by, -9.0, 1.8]], { mat: 'toBack', sep: 8, bias: -0.35 });
        cam.box(f, -2.5, -8.5 + by, -11.5, 2.5, -5.5 + by, -6.5, { mat: 'toIron', sep: 4, bias: -0.35 });
      });
      part('ホバー', () => {
        cam.box(f, -4.2, -12.5 + by, -4.8, 4.2, -8.2 + by, 4.8, { mat: 'toIron', sep: 6 });
        const fc = cam.xy(0, -6.0 + by, 0);
        f.shape([[fc[0] - 3.4, fc[1] - 2.0], [fc[0] + 3.4, fc[1] - 2.0], [fc[0], fc[1] + 5.2 + S(p.lag * 3) * 1.2]], { mat: 'toEye', lvl: 6, sep: 2 });
      });
      f.push().move(0, by).turn(p.tilt, 0, -16);
      part('狐面', () => {
        /* 3/4立体狐面コア（左右耳＋白面＋朱隈取り） */
        cam.box(f, -4.8, -24.5, -6.2, 6.2, -13.2, 6.2, { mat: 'toMask', sep: 9, cast: 2.0, castA: 1.4, refl: RF, tex: (X, Y) => ((Math.round(X) + Math.round(Y)) % 3 === 0 ? -0.9 : 0.4) });
        for (const ez of [-4.2, 4.2]) {
          const e0 = cam.xy(1.5, -24.5, ez), e1 = cam.xy(3.0, -29.8, ez * 1.15), e2 = cam.xy(5.2, -24.5, ez * 0.7);
          f.shape([e0, e1, e2], { mat: 'toMask', sep: 5 });
          f.line([e0, e1], { mat: 'toRed', lvl: 4, w: 1 });
        }
        cam.face(f, [[6.5, -22.2, 5.2], [6.5, -22.2, -5.2], [6.5, -16.8, -5.2], [6.5, -16.8, 5.2]], { mat: 'toIron', lvl: 0, sep: 1.4 });
        cam.line(f, [[6.6, -15.2, 3.8], [6.6, -14.2, 0], [6.6, -15.2, -3.8]], { mat: 'toRed', lvl: 4, w: 1.2 });
      });
      part('目', () => {
        const eN = cam.xy(6.8, -19.5, 2.5), eF = cam.xy(6.8, -19.5, -2.5);
        drawRoboEye(f, eN[0], eN[1], p.eye, 'slit', EK, hi, 0);
        drawRoboEye(f, eF[0], eF[1], p.eye, 'slit', EK, hi, 1);
      });
      f.pop();
      part('手前鳥居柱', () => {
        cam.tube(f, [[0, -6.5 + by, 9.0, 2.0], [0, -30.5 + by, 9.0, 1.8]], { mat: 'toRed', sep: 8, cast: 1.8, castA: 1.3, refl: RF });
        cam.box(f, -2.5, -8.5 + by, 6.5, 2.5, -5.5 + by, 11.5, { mat: 'toIron', sep: 5 });
      });
      part('笠木', () => {
        cam.box(f, -3.6, -32.2 + by, -13.8, 3.6, -29.0 + by, 13.8, { mat: 'toRed', sep: 9, cast: 1.8, castA: 1.3, refl: RF, tex: (X, Y) => (Math.round(X) % 3 === 0 ? -1.0 : 0.4) });
        cam.box(f, -4.0, -33.6 + by, -14.5, 4.0, -32.0 + by, 14.5, { mat: 'toIron', sep: 5 });
        cam.box(f, -2.0, -27.2 + by, -11.5, 2.0, -25.2 + by, 11.5, { mat: 'toRed', sep: 5 });
      });
      part('手前御札', () => {
        ofuda(8 + a * 20, -24 + by, 11.5, 1);
        ofuda(11 + a * 24, -14 + by, 8.5, 2);
      });
      part.go();
    }
  });

  /* ---- 22. 霜取りのダルマ（雪原×液冷除雪機・3/4左右履帯＋雪だるま融雪ボイラー＋前面除雪オーガ＋回転灯・専用15色 smt） ---- */
  register('shimotori', {
    bw: 33, bh: 38, col: 'B', sh: [46, 10, 0],
    draw(f, p, hi) {
      const Z = { 奥履帯: 10, 液冷フィン: 18, 雪だるま胴: 30, バイザー: 42, 目: 52, 警告灯: 58, 手前履帯: 64, 除雪ローター: 76 };
      const EK = mkEK('sdBack', ['sdCool', 2], ['sdEye', 4], 'sdEye'), RF = ['sdRefl', -0.42, 3];
      const cam = SL.cam3(-0.60, -0.22, 0, -2.8);
      f.grain = 0.65; f.soft = 1;
      const part = SL.stack(f, Z), by = p.y, a = max(0, p.a);
      const track3 = (tz, back) => {
        cam.box(f, -12.5, -7.8, tz - 2.2, 10.5, -0.2, tz + 2.2, { mat: back ? 'sdBack' : 'sdCool', sep: 8, bias: back ? -0.35 : -0.05, refl: RF });
        if (!back) for (let i = 0; i < 3; i++) {
          const wp = cam.xy(-8.5 + i * 7.5, -4.0, tz + 2.3);
          f.ell(wp[0], wp[1], 2.2, 2.5, { mat: 'sdSnow', form: 'sphere', sep: 1.4 });
        }
      };
      part('奥履帯', () => track3(-7.4, 1));
      f.push().move(0, by).turn(p.tilt, 0, -5);
      part('液冷フィン', () => {
        cam.box(f, -14.5, -24.5, -5.8, -8.5, -9.5, 5.8, { mat: 'sdCool', sep: 8, tex: (X, Y) => (Math.round(Y) % 2 === 0 ? -1.2 : 0.7) });
      });
      part('雪だるま胴', () => {
        const b0 = cam.xy(-1.5, -14.2, 0), h0 = cam.xy(-0.5, -24.8, 0);
        f.ell(b0[0], b0[1], 11.2, 8.4, { mat: 'sdSnow', form: 'sphere', sep: 9, cast: 2.2, castA: 1.4, refl: RF, tex: (X, Y) => ((Math.round(X) % 3 === 0 || Math.round(Y) % 3 === 0) ? -1.1 : 0.45) });
        /* 赤いマフラー状断熱バンド */
        cam.box(f, -8.5, -20.5, -7.8, 7.5, -17.6, 7.8, { mat: 'sdRed', sep: 6 });
        f.ell(h0[0], h0[1], 8.4, 7.0, { mat: 'sdSnow', form: 'sphere', sep: 9, cast: 1.8, castA: 1.3, refl: RF, tex: (X, Y) => ((Math.round(X) + Math.round(Y)) % 3 === 0 ? -1.0 : 0.45) });
      });
      part('バイザー', () => {
        cam.face(f, [[7.6, -27.2, 5.6], [7.6, -27.2, -5.6], [7.6, -21.8, -5.6], [7.6, -21.8, 5.6]], { mat: 'sdBack', lvl: 0, sep: 1.6 });
      });
      part('目', () => {
        const eN = cam.xy(7.9, -24.5, 2.5), eF = cam.xy(7.9, -24.5, -2.5);
        drawRoboEye(f, eN[0], eN[1], p.eye, 'lamp', EK, hi, 0);
        drawRoboEye(f, eF[0], eF[1], p.eye, 'lamp', EK, hi, 1);
      });
      part('警告灯', () => {
        cam.box(f, -3.5, -32.2, -3.5, 2.5, -30.5, 3.5, { mat: 'sdCool', sep: 5 });
        const lp = cam.xy(-0.5, -33.6, 0);
        f.ell(lp[0], lp[1], 2.6, 2.4, { mat: 'sdRed', form: 'sphere', sep: 5, bias: 0.25 });
        f.ell(lp[0] - 0.6, lp[1] - 0.6, 1.0, 0.9, { mat: 'sdEye', lvl: 7, sep: 0 });
      });
      part('除雪ローター', () => {
        const rx = 12.2 + a * 7.5;
        cam.box(f, 8.2, -16.8, -9.2, rx + 3.2, -4.5, 9.2, { mat: 'sdRed', sep: 8, cast: 1.8, castA: 1.3, refl: RF, tex: (X, Y) => (Math.round(Y) % 3 === 0 ? -1.0 : 0.4) });
        cam.tube(f, [[rx + 1.5, -10.5, -8.5, 3.2], [rx + 1.5, -10.5, 8.5, 3.2]], { mat: 'sdCool', sep: 7, tex: (X, Y, u) => (((u * 6 + p.lag) % 1) < 0.45 ? 1.4 : -1.2) });
      });
      f.pop();
      part('手前履帯', () => track3(7.4, 0));
      part.go();
    }
  });

  /* ---- 23. 留守番のクロデン（墓地・古電話×電子幽霊・3/4立体黒電話＋浮遊受話器＆巻線コード＋通話波形尾・専用15色 krd） ---- */
  register('kuroden', {
    bw: 29, bh: 37, col: 'V', sh: [34, 7, 0], fly: 1,
    draw(f, p, hi) {
      const Z = { 通話波形: 12, 電話胴: 28, 真鍮ダイヤル: 40, 目: 50, 巻線コード: 58, 受話器: 68, 着信波: 78 };
      const EK = mkEK('kdBack', ['kdBak', 2], ['kdEye', 4], 'kdEye'), RF = ['kdRefl', -0.42, 3];
      const cam = SL.cam3(-0.82, -0.24, 0, -1.8);
      f.grain = 0.64; f.soft = 1;
      const part = SL.stack(f, Z), by = -4.2 + p.y + S(p.lag) * 1.5, a = max(0, p.a);
      part('通話波形', () => {
        for (let i = 0; i < 4; i++) {
          const z = -6.0 + i * 4.0, sw = S(p.lag * 2.5 + i * 1.2) * 2.2;
          cam.tube(f, [[-1, -10.5 + by, z, 1.5], [sw, -5.2 + by * 0.7, z, 1.2], [-sw * 0.8, -0.8 + by * 0.4, z, 0.7]], { mat: 'kdHolo', sep: 6, bias: 0.2 });
        }
      });
      f.push().move(0, by).turn(p.tilt, 0, -16);
      part('電話胴', () => {
        cam.box(f, -8.5, -20.5, -9.8, 8.8, -10.2, 9.8, { mat: 'kdBak', sep: 9, cast: 2.2, castA: 1.4, refl: RF, tex: (X, Y) => ((Math.round(X) % 3 === 0 || Math.round(Y) % 3 === 0) ? -1.0 : 0.5) });
        cam.box(f, -6.2, -24.2, -7.6, 5.5, -20.2, 7.6, { mat: 'kdBak', sep: 7, bias: 0.1 });
        /* クレードル（受話器受けフォーク） */
        for (const fz of [-5.2, 5.2]) cam.tube(f, [[0, -24.2, fz, 1.2], [0, -27.2, fz, 1.1]], { mat: 'kdBrass', sep: 5 });
      });
      part('真鍮ダイヤル', () => {
        const dc = cam.xy(9.2, -14.8, 0);
        f.ell(dc[0], dc[1], 5.2, 5.8, { mat: 'kdBrass', form: 'sphere', sep: 6 });
        f.ell(dc[0] + 0.3, dc[1], 3.2, 3.6, { mat: 'kdBack', lvl: 0, sep: 0 });
        for (let i = 0; i < 6; i++) {
          const an = i * P2 / 6 + p.lag * 0.4;
          f.dot(dc[0] + C(an) * 3.8, dc[1] + S(an) * 4.2, { mat: 'kdEye', lvl: 6, lock: 1 });
        }
      });
      part('目', () => {
        const eN = cam.xy(6.0, -21.8, 3.2), eF = cam.xy(6.0, -21.8, -3.2);
        drawRoboEye(f, eN[0], eN[1], p.eye, 'lamp', EK, hi, 0);
        drawRoboEye(f, eF[0], eF[1], p.eye, 'lamp', EK, hi, 1);
      });
      const hy = -30.5 - S(p.lag * 2) * 1.4 - a * 2.5, hx = 1.5 + a * 11.0;
      part('巻線コード', () => {
        cam.tube(f, [[-5.0, -15.5, 9.8, 1.2], [-8.5, -22.5, 11.5, 1.1], [hx - 2.0, hy + 2.0, 9.5, 1.1]], { mat: 'kdHolo', sep: 6, tex: (X, Y, u) => ((u * 12) % 1 < 0.45 ? -1.4 : 0.5) });
      });
      part('受話器', () => {
        cam.tube(f, [[hx, hy, -9.8, 2.2], [hx, hy - 2.6, 0, 1.8], [hx, hy, 9.8, 2.2]], { mat: 'kdBak', sep: 8, cast: 1.8, castA: 1.3, refl: RF });
        for (const rz of [-9.8, 9.8]) {
          const ep = cam.xy(hx + 1.2, hy + 1.8, rz);
          f.ell(ep[0], ep[1], 3.0, 2.4, { mat: 'kdBrass', form: 'sphere', sep: 5 });
        }
      });
      part('着信波', () => {
        if (a > 0.2) {
          const rc = cam.xy(hx + 6.0, hy + 1.0, 0);
          for (let i = 1; i <= 3; i++) {
            const r = 3.2 + i * 4.0 * a;
            f.line([[rc[0] + r * 0.6, rc[1] - r * 0.7], [rc[0] + r, rc[1]], [rc[0] + r * 0.6, rc[1] + r * 0.7]], { mat: 'kdEye', lvl: 6, w: 1.2 });
          }
        }
      });
      f.pop(); part.go();
    }
  });

  /* ---- 24. 反射のパラボラ（宇宙軌道×植物測量・金箔月面着陸4脚＋太陽電池花弁＋大型パラボラ鏡＆単眼光学レンズ・専用15色 par） ---- */
  register('parabola', {
    bw: 30, bh: 38, col: 'Y', sh: [42, 9, 0],
    draw(f, p, hi) {
      const Z = { 奥着陸脚: 12, 奥花弁: 20, 着陸胴: 30, 手前着陸脚: 38, パラボラ皿: 50, 手前花弁: 60, 受信針: 68, 目: 76, 集光線: 84 };
      const EK = mkEK('prBack', ['prSol', 2], ['prEye', 4], 'prEye'), RF = ['prRefl', -0.42, 3];
      const cam = SL.cam3(-0.72, -0.24, 0, -4.4);
      f.grain = 0.62; f.soft = 1;
      const part = SL.stack(f, Z), by = p.y, a = max(0, p.a);
      const landLeg = (lx, lz, ph, back) => {
        const q = foot(p.w, ph, 3.4 * p.v, 2.5 * p.v);
        cam.tube(f, [[lx * 0.35, -12.0 + by, lz * 0.35, 1.5], [lx + q[0], -1.2 + q[1], lz, 1.2]], { mat: back ? 'prBack' : 'prGold', sep: 7, bias: back ? -0.35 : 0.1 });
        const pd = cam.xy(lx + q[0], -0.4 + q[1], lz);
        f.ell(pd[0], pd[1], 3.0, 1.2, { mat: 'prGold', form: 'sphere', sep: 4, bias: back ? -0.3 : 0.15 });
      };
      part('奥着陸脚', () => { landLeg(-8.5, -7.8, PI, 1); landLeg(8.5, -7.8, 0, 1); });
      f.push().move(0, by).turn(p.tilt, 0, -14);
      part('奥花弁', () => {
        cam.face(f, [[-2, -23.5, -6.5], [-4, -32.5, -13.0], [3, -31.0, -14.8], [2, -22.0, -7.5]], { mat: 'prSol', sep: 7, bias: -0.25, tex: pTex(3, -1.0) });
        cam.face(f, [[-2, -15.5, -6.5], [-4, -10.0, -13.0], [3, -11.0, -14.8], [2, -17.0, -7.5]], { mat: 'prSol', sep: 7, bias: -0.25, tex: pTex(3, -1.0) });
      });
      part('着陸胴', () => {
        cam.box(f, -6.5, -18.0, -6.5, 5.5, -10.5, 6.5, { mat: 'prGold', sep: 9, cast: 2.0, castA: 1.4, refl: RF, tex: (X, Y) => ((Math.round(X) + Math.round(Y)) % 2 === 0 ? -1.1 : 0.7) });
      });
      part('パラボラ皿', () => {
        const dc = cam.xy(4.5, -22.5, 0);
        f.ell(dc[0] - 2.0, dc[1], 8.6, 10.2, { mat: 'prGold', form: 'sphere', sep: 8, cast: 2.0, castA: 1.4, refl: RF });
        f.ell(dc[0] + 0.6, dc[1], 7.6, 9.2, { mat: 'prDish', form: 'sphere', sep: 6, bias: -0.15, tex: (X, Y) => ((Math.round(X) % 3 === 0 || Math.round(Y) % 3 === 0) ? -1.1 : 0.5) });
        f.ell(dc[0] + 1.8, dc[1], 4.4, 5.4, { mat: 'prBack', lvl: 1, sep: 0 });
      });
      part('手前花弁', () => {
        cam.face(f, [[-2, -23.5, 6.5], [-5, -32.5, 13.0], [2, -31.0, 14.8], [2, -22.0, 7.5]], { mat: 'prSol', sep: 8, cast: 1.5, castA: 1.2, tex: (X, Y) => ((Math.round(X) % 3 === 0 || Math.round(Y) % 3 === 0) ? 1.1 : -0.8) });
        cam.face(f, [[-2, -15.5, 6.5], [-5, -10.0, 13.0], [2, -11.0, 14.8], [2, -17.0, 7.5]], { mat: 'prSol', sep: 8, tex: (X, Y) => ((Math.round(X) % 3 === 0 || Math.round(Y) % 3 === 0) ? 1.1 : -0.8) });
      });
      part('受信針', () => {
        cam.tube(f, [[4.5, -22.5, 0, 2.2], [12.5, -22.5, 0, 2.8]], { mat: 'prGold', sep: 7 });
        const lc = cam.xy(13.2, -22.5, 0);
        f.ell(lc[0], lc[1], 3.4, 3.8, { mat: 'prBack', lvl: 0, sep: 0 });
      });
      part('目', () => {
        const lc = cam.xy(13.6, -22.5, 0);
        drawRoboEye(f, lc[0], lc[1], p.eye, 'optic', EK, hi, 0);
      });
      part('集光線', () => {
        if (a > 0.2) {
          const lc = cam.xy(14.5, -22.5, 0);
          f.line([lc, [lc[0] + 22 * a, lc[1] + 1]], { mat: 'prEye', lvl: 7, w: 1.8 });
          f.line([[lc[0], lc[1] - 3], [lc[0] + 16 * a, lc[1] - 5]], { mat: 'prEye', lvl: 5, w: 1 });
          f.line([[lc[0], lc[1] + 3], [lc[0] + 16 * a, lc[1] + 6]], { mat: 'prEye', lvl: 5, w: 1 });
        }
      });
      f.pop();
      part('手前着陸脚', () => { landLeg(-8.5, 7.8, 0, 0); landLeg(8.5, 7.8, PI, 0); });
      part.go();
    }
  });

  /* ---- 25. 整理券のハッケン（官庁・都市×レトロSF・底裏内蔵2脚＋3面発券機＋パトランプ＋伸びる番号札テープ腕・専用15色 hkn） ---- */
  register('hakken', {
    bw: 29, bh: 38, col: 'W', sh: [40, 9, 0],
    draw(f, p, hi) {
      const Z = { 奥脚: 12, 手前脚: 18, 発券機胴: 30, 番号窓: 42, 目: 52, パトランプ: 60, 番号札腕: 72 };
      const EK = mkEK('tkBack', ['tkHull', 2], ['tkEye', 4], 'tkEye'), RF = ['tkRefl', -0.42, 3];
      const cam = SL.cam3(-0.86, -0.24, 0, -2.4);
      f.grain = 0.62; f.soft = 1;
      const part = SL.stack(f, Z), by = p.y, a = max(0, p.a);
      const leg3 = (lz, ph, back) => {
        const q = foot(p.w, ph, 3.6 * p.v, 2.6 * p.v);
        cam.tube(f, [[0, -8.5 + by, lz, 1.8], [q[0], -1.8 + q[1], lz, 1.5]], { mat: back ? 'tkBack' : 'tkRed', sep: 7, bias: back ? -0.35 : 0 });
        cam.box(f, q[0] - 2.4, q[1] - 2.4, lz - 2.0, q[0] + 4.0, q[1], lz + 2.0, { mat: 'tkBack', sep: 4, bias: back ? -0.35 : 0.1 });
      };
      part('奥脚', () => leg3(-5.0, PI, 1));
      part('手前脚', () => leg3(5.0, 0, 0));
      f.push().move(0, by).turn(p.tilt, 0, -6);
      part('発券機胴', () => {
        cam.box(f, -8.2, -31.0, -9.2, 8.6, -7.2, 9.2, { mat: 'tkHull', topMat: 'tkRefl', sep: 9, cast: 2.2, castA: 1.4, refl: RF, tex: (X, Y) => ((Math.round(X) % 3 === 0 || Math.round(Y) % 3 === 0) ? -1.1 : 0.45) });
        /* 朱色の官庁帯＆側面スリット */
        cam.face(f, [[-8.0, -13.2, 9.4], [8.4, -13.2, 9.4], [8.4, -10.2, 9.4], [-8.0, -10.2, 9.4]], { mat: 'tkRed', lvl: 4, sep: 0 });
        cam.face(f, [[8.8, -13.2, 9.2], [8.8, -13.2, -9.2], [8.8, -10.2, -9.2], [8.8, -10.2, 9.2]], { mat: 'tkRed', lvl: 4, sep: 0 });
      });
      part('番号窓', () => {
        cam.face(f, [[8.9, -28.6, 7.2], [8.9, -28.6, -7.2], [8.9, -19.2, -7.2], [8.9, -19.2, 7.2]], { mat: 'tkBack', lvl: 0, sep: 2 });
        /* 発券スロット口 */
        cam.face(f, [[8.9, -17.2, 6.2], [8.9, -17.2, -6.2], [8.9, -14.8, -6.2], [8.9, -14.8, 6.2]], { mat: 'tkBack', lvl: 0, sep: 1 });
      });
      part('目', () => {
        const eN = cam.xy(9.2, -24.0, 2.8), eF = cam.xy(9.2, -24.0, -2.8);
        drawRoboEye(f, eN[0], eN[1], p.eye, 'lamp', EK, hi, 0);
        drawRoboEye(f, eF[0], eF[1], p.eye, 'lamp', EK, hi, 1);
      });
      part('パトランプ', () => {
        cam.box(f, -3.8, -33.2, -4.0, 3.8, -30.8, 4.0, { mat: 'tkBack', sep: 5 });
        const lp = cam.xy(0, -34.8, 0);
        f.ell(lp[0], lp[1], 3.0, 2.5, { mat: 'tkRed', form: 'sphere', sep: 5, bias: 0.25 });
        f.ell(lp[0] - 0.6, lp[1] - 0.6, 1.2, 1.0, { mat: 'tkEye', lvl: 7, sep: 0 });
      });
      part('番号札腕', () => {
        const L = 8.5 + a * 22.0, sw = S(p.lag * 2) * 2.2;
        cam.tube(f, [[9.0, -16.0, 0, 2.2], [9.0 + L * 0.5, -16.5 + sw, 1.0, 2.1], [9.0 + L, -15.0 - sw, 1.5, 2.0]], { mat: 'tkTape', sep: 7, cast: 1.4, castA: 1.1, tex: (X, Y, u) => ((u * 8) % 1 < 0.25 ? -1.4 : 0.4) });
        const tp = cam.xy(9.0 + L, -15.0 - sw, 1.5);
        f.dot(tp[0] - 1, tp[1], { mat: 'tkRed', lvl: 4, lock: 1 });
      });
      f.pop(); part.go();
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
