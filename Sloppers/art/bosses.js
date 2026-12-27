/* 地域ボス9体＋ゲリラボス「ニーパス」（内部ID: octo）。
   全10体が専用15色パレット・SL.stack厳密Z層・cast落ち影・refl照り返し・手打ち4表情stamp目（高倍率時はベクター目）・
   44コマ（待機14/歩行10/攻撃14/被弾6）の個体別SL.keysモーションを備える。 */
(function (G) {
  'use strict';
  const SL = G.SL = G.SL || {}, S = Math.sin, C = Math.cos, PI = Math.PI, P2 = PI * 2, max = Math.max, min = Math.min;
  SL.chars = SL.chars || {}; SL.BODY = SL.BODY || {}; SL.foeKit = SL.foeKit || {}; SL.bossGeom = SL.bossGeom || {};
  const BODY = SL.BODY, KIT = SL.foeKit;

  /* 共通: 機械・異形ボス用 非黒目 5表情アイ（0:通常 / 1:半減光 / 2:消灯 / 3:強撃白熱 / 4:被弾エラー×）
     kind: 'furnace'（丸窓炉心・ヘッドライト）/ 'slit'（装甲スリットセンサー）/ 'lamp'（暗がりLED）/ 'optic'（光学レンズ）/ 'hollow'（仮面・提灯妖光） */
  const MECH_EYE = {
    furnace: {
      n: {
        0: ['.KKK.', 'KWWgK', 'KWggK', 'KgggK', '.KKK.'],
        1: ['.KKK.', 'KKKKK', 'KggWK', 'KKKKK', '.KKK.'],
        2: ['.KKK.', 'KKKKK', 'KbbbK', 'KKKKK', '.KKK.'],
        3: ['.ggg.', 'gWWWg', 'gWWWg', 'gWggW', '.ggg.'],
        4: ['.KKK.', 'KWKWK', 'KKgKK', 'KWKWK', '.KKK.']
      },
      f: {
        0: ['.KK.', 'KWgK', 'KggK', '.KK.'],
        1: ['.KK.', 'KKKK', 'KggK', '.KK.'],
        2: ['.KK.', 'KKKK', 'KbbK', '.KK.'],
        3: ['.gg.', 'gWWg', 'gWgg', '.gg.'],
        4: ['.KK.', 'KWKW', 'KKgK', '.KK.']
      }
    },
    slit: {
      n: {
        0: ['KK....', 'KWgKK.', '.KgWWK', '..KKK.'],
        1: ['......', 'KKKKK.', '.KgggK', '..KKK.'],
        2: ['......', '......', '.KKKK.', '......'],
        3: ['gg....', 'gWWgg.', '.gWWWg', '..ggg.'],
        4: ['KW..K.', '.KgWK.', '..KgK.', 'KW..WK']
      },
      f: {
        0: ['..KK', '.KgK', 'KWgK', '.KK.'],
        1: ['....', '.KKK', 'KggK', '.KK.'],
        2: ['....', '....', 'KKKK', '....'],
        3: ['..gg', '.gWg', 'gWWg', '.gg.'],
        4: ['K.K.', '.gK.', 'K.WK', '....']
      }
    },
    lamp: {
      n: {
        0: ['.gg.', 'gWWg', 'gggg', '.gg.'],
        1: ['....', 'gggg', 'gggg', '....'],
        2: ['....', '....', 'bbbb', '....'],
        3: ['gWWg', 'WWWW', 'WWWW', 'gWWg'],
        4: ['W..W', '.gg.', '.gg.', 'W..W']
      },
      f: {
        0: ['.g.', 'gWg', 'ggg', '.g.'],
        1: ['...', 'ggg', 'ggg', '...'],
        2: ['...', '...', 'bbb', '...'],
        3: ['gWg', 'WWW', 'WWW', 'gWg'],
        4: ['W.W', '.g.', 'W.W', '...']
      }
    },
    optic: {
      n: {
        0: ['.KKK.', 'KbbWK', 'KbggK', 'KgggK', '.KKK.'],
        1: ['.KKK.', 'KKKKK', 'KbggK', 'KKKKK', '.KKK.'],
        2: ['.KKK.', 'KKKKK', 'KbbbK', 'KKKKK', '.KKK.'],
        3: ['.ggg.', 'gWWWg', 'gWggW', 'gWWWg', '.ggg.'],
        4: ['.KKK.', 'KWKWK', 'KKgKK', 'KWKWK', '.KKK.']
      },
      f: {
        0: ['.KK.', 'KbWK', 'KggK', '.KK.'],
        1: ['.KK.', 'KKKK', 'KggK', '.KK.'],
        2: ['.KK.', 'KKKK', 'KbbK', '.KK.'],
        3: ['.gg.', 'gWWg', 'gWgg', '.gg.'],
        4: ['.KK.', 'KWKW', 'KKgK', '.KK.']
      }
    },
    hollow: {
      n: {
        0: ['.KKK.', 'KKWWK', 'KgggK', '.KKK.'],
        1: ['.....', '.KKK.', 'KgggK', '.KKK.'],
        2: ['.....', '.....', '.KKK.', '.....'],
        3: ['.ggg.', 'gWWWg', 'gWWWg', '.ggg.'],
        4: ['.KKK.', 'KWKWK', 'KKgKK', '.KKK.']
      },
      f: {
        0: ['.KK.', 'KWWK', 'KggK', '.KK.'],
        1: ['....', '.KK.', 'KggK', '.KK.'],
        2: ['....', '....', '.KK.', '....'],
        3: ['.gg.', 'gWWg', 'gWWg', '.gg.'],
        4: ['.KK.', 'KWKW', 'KKgK', '.KK.']
      }
    }
  };
  /* eyeKey: { K:暗, b:縁, g:発光, W:ハイライト } を専用15色セットから構築 */
  const mkEyeKey = (K, b, g, W) => ({ K: [K[0], 0], b: [b[0], b[1]], g: [g[0], g[1]], W: [W[0], 7] });
  function drawMechEye(f, x, y, e, kind, ek, hi, far) {
    const set = MECH_EYE[kind] || MECH_EYE.furnace;
    if (!hi) {
      const tbl = far ? set.f : set.n;
      const rows = tbl[e] !== undefined ? tbl[e] : tbl[0];
      f.stamp(rows, x - rows[0].length / 2, y - rows.length / 2, ek, { rim: kind === 'lamp' ? 0 : 1 });
      return;
    }
    const dk = ek.K[0], bm = ek.b[0], gm = ek.g[0], wm = ek.W[0];
    const rx = far ? 1.6 : kind === 'slit' ? 2.8 : 2.3, ry = far ? 1.5 : kind === 'slit' ? 1.4 : 2.1;
    if (e === 2) {
      f.line([[x - rx, y], [x + rx, y]], { mat: bm, lvl: ek.b[1], w: 1.2 });
      return;
    }
    if (e === 4) {
      f.ell(x, y, rx + 0.3, ry + 0.3, { mat: dk, lvl: 0, sep: 1 });
      f.line([[x - rx * 0.75, y - ry * 0.75], [x + rx * 0.75, y + ry * 0.75]], { mat: wm, lvl: 7, w: 1.1 });
      f.line([[x + rx * 0.75, y - ry * 0.75], [x - rx * 0.75, y + ry * 0.75]], { mat: wm, lvl: 7, w: 1.1 });
      return;
    }
    const half = e === 1, boost = e === 3;
    if (kind === 'slit') {
      const sl = far ? -0.45 : 0.75, h = half ? 0.55 : boost ? 1.35 : 0.95;
      f.shape([[x - rx, y - sl - h], [x + rx, y + sl - h], [x + rx, y + sl + h], [x - rx, y - sl + h]], { mat: boost ? wm : gm, lvl: boost ? 7 : ek.g[1], sep: 1.2, raw: 1 });
      if (!half) f.line([[x - rx * 0.75, y - sl * 0.75], [x + rx * 0.55, y + sl * 0.55]], { mat: wm, lvl: 7, w: 1.0 });
      return;
    }
    f.ell(x, y, rx + 0.35, (half ? ry * 0.52 : ry) + 0.35, { mat: dk, lvl: 0, sep: 1.1 });
    f.ell(x, y, rx * (boost ? 0.98 : 0.84), (half ? ry * 0.36 : ry * (boost ? 0.95 : 0.80)), { mat: gm, lvl: boost ? 6 : ek.g[1], sep: 0 });
    f.ell(x - rx * 0.28, y - ry * 0.26, rx * (boost ? 0.58 : 0.38), ry * (boost ? 0.52 : 0.34), { mat: wm, lvl: 7, sep: 0 });
  }
  const gaitFoot = (w, phase, stride, lift) => {
    const a = w + phase;
    return [S(a) * stride, -max(0, C(a)) * lift];
  };
  /* リベットや金属帯の曲面テクスチャ */
  const plateTex = (sp, str) => (X, Y) => ((Math.abs(Math.round(X)) % sp === 0) && (Math.abs(Math.round(Y)) % sp === 0)) ? (str || -1.2) : 0;
  const rivetLine = (f, pts, mat, hi) => {
    for (const [x, y] of pts) {
      if (hi) f.ell(x, y, 0.75, 0.75, { mat, lvl: 6, sep: 0.8 });
      else f.dot(x, y, { mat, lvl: 6, lock: 1 });
    }
  };
  /* ボス共通 44コマアニメーション生成（待機14 / 歩行10 / 攻撃14 / 被弾6） */
  function mkBossAnims(base, opts) {
    const ST = ['eye'];
    const idle = Array.from({ length: 14 }, (_, i) => {
      const t = i / 14 * P2;
      const p = Object.assign({ y: S(t) * 1.0, hy: S(t - 0.6) * 0.8, hx: S(t - 0.4) * 0.5, br: S(t - 0.3), tilt: S(t - 0.8) * 0.025, lag: t, eye: i === 9 || i === 11 ? 1 : i === 10 ? 2 : 0 }, opts.idle ? opts.idle(t, i) : null);
      return { d: 112, p };
    });
    const walk = Array.from({ length: 10 }, (_, i) => {
      const t = i / 10 * P2;
      const p = Object.assign({ w: t, v: 1, lag: t * 2, y: -Math.abs(S(t)) * 1.4, tilt: 0.04 + C(t) * 0.03 }, opts.walk ? opts.walk(t, i) : null);
      return { d: 72, p };
    });
    const attack = SL.keys(base, opts.atkKeys, 11.11, ST); /* 1260ms -> 14コマ */
    const hurt = SL.keys(base, opts.hurtKeys || [
      { t: 0, p: { eye: 4 } },
      { t: 95, e: 'o', p: { x: -3.2, hx: -2.6, hy: 1.5, y: 1.0, tilt: -0.15, br: -1.2, jaw: 0.6, eye: 4, lag: 1.2 } },
      { t: 285, e: 'io', p: { x: -1.4, hx: -1.2, hy: 0.5, tilt: 0.04, eye: 2, jaw: 0.2, lag: 2.2 } },
      { t: 570, e: 'io', p: Object.assign({}, base, { lag: 3.1 }) }
    ], 10.52, ST); /* 570ms -> 6コマ */
    return { idle, walk, attack, hurt };
  }

  /* ============================================================================
     B0. ゲリラボス: ニーパス（内部ID: octo ／ コンパクト高密度48px基準モデル・専用15色 hac）
     ============================================================================ */
  (() => {
    const K = SL.key('hac');
    const NEAR = {
      0: ['.bbb.....', 'cddcb....', 'KKcddbb..', 'yKKKcdbb.', 'WyKKyyKo.', 'Wyyyyyyo.', '.nyyyoo..'],
      1: ['.........', '.bbb.....', 'cddcbb...', 'ccdddcbb.', 'KKccKKKb.', '.nyyyyyo.', '..nyyoo..'],
      2: ['.........', '.........', '.bbbb....', 'cddccbb..', 'KKccccKb.', '.bKKKKb..', '.........'],
      3: ['.bbb.....', 'cddcb....', 'KKcddbb..', 'WWKKcdbb.', 'WWKKWWKo.', 'yWWWWyyo.', '.nyyyoo..']
    };
    const FAR = {
      0: ['...bb', '..bdc', '.bcKK', 'bKKye', '.oKye', '.oyy.'],
      1: ['.....', '...bb', '..bdc', '.bcdc', '.KKye', '.oyy.'],
      2: ['.....', '.....', '..bb.', '.bcdc', 'KKcKK', '.bKb.'],
      3: ['...bb', '..bdc', '.bcKK', 'bKWWe', '.oKWe', '.oWy.']
    };
    const NEARZ = [-0.16, -0.16, -0.1, 0.02, 0.02, 0.2, 0.2, 0.28];
    const SUCK = { u: 1, v: 3, w: 5, W: 7 };
    const Z = { 奥の脚: 10, 胴: 20, 手前の脚: 30, 襟の影: 40, 襟の奥: 50, 首の穴: 60, 襟の手前: 65, 袋: 70, 顔: 80, 目: 90, 口: 100 };

    const spine = (q, p, i) => {
      const n = 28, P = [], ds = q[2] / n; let x = q[0], y = q[1], a = q[4];
      for (let j = 0; j <= n; j++) {
        const u = j / n, k = q[5 + min(5, Math.floor(u * 6))] * 6 / n;
        const z = 1 + NEARZ[i] * S(PI * min(1, 0.18 + u * 0.95));
        P.push([x, y, (q[3] * Math.pow(1 - u, 0.78) + 0.65) * z]);
        a += k + C(p.lag - u * 5 + i * 1.7) * p.amp * u * 0.055;
        x += C(a) * ds; y += S(a) * ds;
      }
      return P;
    };
    const under = (q, u) => {
      const side = q[10] < 0 ? -1 : 1, at = i => q[5 + max(0, min(5, i))] * side;
      const g = u * 6 - 0.5, i = Math.floor(g), k = at(i) + (at(i + 1) - at(i)) * (g - i);
      return u < 0.08 ? 2 : 0.92 - min(0.72, max(0, (k + 0.1) * 0.62)) * min(1, u * 5);
    };
    const REST = [
      [-5.4, -22.2, 36, 3.3, PI + 0.18, 0.10, 0.50, 0.62, 0.36, 1.60, 3.0],
      [10.0, -22.2, 35, 3.3, -0.34, -0.10, -0.50, -0.62, -0.26, -1.60, -3.0],
      [-6.2, -20.5, 33, 3.3, PI - 0.02, 0.20, 0.12, -0.40, -0.82, -1.60, -2.9],
      [-7.0, -19.6, 36, 3.7, 2.76, 0.12, -0.28, 0.42, 0.84, 1.70, 3.0],
      [10.8, -19.8, 36, 3.7, 0.26, 0.20, -0.40, -0.40, 0.62, 1.60, 3.0],
      [-4.2, -18.8, 37, 4.0, 2.24, 0.34, 0.56, 0.68, 0.96, 1.70, 3.0],
      [8.2, -18.8, 37, 4.0, 0.92, -0.26, -0.56, -0.68, -0.88, -1.70, -3.0],
      [0.2, -18.4, 34, 4.0, 2.16, 0.16, -0.76, -0.96, -0.56, -1.60, -2.9]
    ];
    const pose = o => REST.map((q, i) => {
      const r = q.slice(), m = o[i];
      if (m) { if (m.L) r[2] = m.L; if (m.a !== undefined) r[4] = m.a; if (m.k) m.k.forEach((v, j) => { r[5 + j] = v; }); }
      return r;
    });
    SL.bossGeom.octo = { REST, NEARZ, spine, under, pose };

    const legO = (f, q, p, i, back, hi) => {
      const side = q[10] < 0 ? -1 : 1, L = q[2], P = spine(q, p, i);
      f.tube(P, {
        mat: back ? 'hBack' : 'hSkin', sep: 9, self: 9, bias: back ? -0.25 : 0.12,
        cast: back ? 0 : 2.5, castA: 1.5, refl: ['hRefl', -0.4, 3],
        pick: (u, v) => (v * side > under(q, u) ? 'hSuck' : null),
        hold: (u, v) => v * side > under(q, u) - 0.14,
        tex: (X, Y, u, v) => {
          const w = v * side, m = under(q, u), d = u * L;
          if (w > m) return back ? -1.5 : -0.55;
          if (w > m - 0.14) return -1.8;
          const r = 3.2 * (1 - u) + 0.8, c = (d + v * v * r * 0.9 + (Math.floor(d / 6) % 2) * 0.9) % 6, g = Math.abs(w + 0.24) / 0.66;
          return u > 0.1 && g < 1 && Math.abs(c - 2) < 1.25 * (1 - g * g) + 0.18 ? -1.3 : 0;
        }
      });
      const done = [];
      for (let j = 3, last = -9; j < P.length - 2; j++) {
        const u = j / (P.length - 1), m = under(q, u), r = P[j][2];
        if (m > 0.8) continue;
        const gap = max(1.9, r * 0.72);
        if (u * L - last < gap) continue;
        last = u * L;
        const dx = P[j + 1][0] - P[j - 1][0], dy = P[j + 1][1] - P[j - 1][1], l = Math.hypot(dx, dy) || 1;
        const v = side * min(0.8, (m + 1) / 2 - 0.02);
        const X = P[j][0] - dy / l * v * r, Y = P[j][1] + dx / l * v * r, c = f.pt(X, Y);
        if (done.some(o => Math.hypot(o[0] - c[0], o[1] - c[1]) < gap * 0.85 * f.scl())) continue;
        done.push(c);
        if (hi) {
          const sr = max(0.55, r * 0.34);
          f.ell(X, Y, sr, sr * 0.82, { mat: 'hSuck', lvl: back ? 3 : 5, sep: 1.2 });
          f.ell(X + 0.15, Y + 0.15, sr * 0.48, sr * 0.42, { mat: 'hSuck', lvl: 1, sep: 0 });
          if (!back && r > 2.4) f.ell(X - sr * 0.25, Y - sr * 0.25, sr * 0.25, sr * 0.2, { mat: 'hSuck', lvl: 7, sep: 0 });
          continue;
        }
        const lit = Y < P[j][1] ? 1 : 0, t = back ? 'v' : 'w';
        const big = r > 3.2 && !back && m < 0.6;
        const rows = big ? ['.wW', 'wuv', '.vv'] : r > 1.9 ? [t + (lit && !back ? 'W' : t), 'vu'] : [t];
        const x0 = Math.round(c[0] - rows[0].length / 2), y0 = Math.round(c[1] - rows.length / 2);
        rows.forEach((row, yy) => {
          for (let xx = 0; xx < row.length; xx++) {
            const k = K[row[xx]]; if (!k) continue;
            const px = x0 + xx, py = y0 + yy;
            if (px < 0 || px >= f.W || py < 0 || py >= f.H) continue;
            const id = py * f.W + px;
            if (f.mat[id] !== SL.M.hSuck.id) continue;
            f.val[id] = SUCK[row[xx]]; f.lock[id] = 1;
          }
        });
      }
    };
    const vecEye = (f, e) => {
      if (e === 2) {
        f.shape([[-4.2, -3.2], [0.5, -4.4], [4.2, -1.8], [3.6, -0.4], [-0.5, -1.6], [-4.2, -1.5]], { mat: 'hSkin', lvl: 3, sep: 1.5 });
        f.line([[-4.2, -1.6], [0, -2.0], [4.0, -0.8]], { mat: 'hDark', lvl: 0, w: 1.3 });
      } else {
        const half = e === 1, hurt = e === 3;
        f.ell(0.2, -1.9, 4.3, half ? 2.1 : 3.2, { mat: 'hDark', lvl: 0, sep: 1.2 });
        f.ell(0.1, -1.6, 3.6, half ? 1.4 : 2.5, { mat: 'hEye', lvl: hurt ? 6 : 4, sep: 0 });
        f.ell(-0.8, -1.8, hurt ? 1.0 : 1.15, half ? 1.0 : 2.0, { mat: 'hDark', lvl: 0, sep: 0 });
        f.ell(-2.2, -2.5, hurt ? 1.4 : 0.9, hurt ? 1.1 : 0.75, { mat: 'hEye', lvl: 7, sep: 0 });
        if (hurt) f.ell(1.4, -1.7, 0.85, 0.65, { mat: 'hEye', lvl: 7, sep: 0 });
        const lidY = half ? -2.2 : -3.4;
        f.shape([[-4.6, lidY - 1.4], [0.2, lidY - 1.7], [4.8, lidY + 1.4], [4.3, lidY + 2.5], [0.0, lidY + 0.3], [-4.5, lidY + 0.5]], { mat: 'hSkin', form: 'sphere', bias: 0.3, sep: 1.6 });
        f.line([[-4.6, lidY + 0.4], [0.0, lidY + 0.2], [4.6, lidY + 2.3]], { mat: 'hDark', lvl: 0, w: 1.1 });
      }
      if (e === 2) f.line([[10.2, -2.2], [12.5, -2.8], [14.8, -1.8]], { mat: 'hDark', lvl: 0, w: 1.2 });
      else {
        const half = e === 1, hurt = e === 3;
        f.ell(12.6, -2.2, 2.3, half ? 1.6 : 2.5, { mat: 'hDark', lvl: 0, sep: 1.2 });
        f.ell(12.8, -2.0, 1.7, half ? 1.1 : 1.9, { mat: 'hEye', lvl: hurt ? 6 : 4, sep: 0 });
        f.ell(12.4, -2.1, 0.75, half ? 0.8 : 1.5, { mat: 'hDark', lvl: 0, sep: 0 });
        f.ell(13.5, -2.6, hurt ? 0.85 : 0.55, hurt ? 0.75 : 0.5, { mat: 'hEye', lvl: 7, sep: 0 });
        const lidY = half ? -2.8 : -3.8;
        f.shape([[10.1, lidY + 0.6], [12.8, lidY - 1.0], [15.1, lidY - 0.8], [14.9, lidY + 0.4], [12.6, lidY + 0.4], [10.3, lidY + 1.4]], { mat: 'hSkin', form: 'sphere', bias: 0.1, sep: 1.4 });
      }
    };
    const baseO = { x: 0, y: 0, hx: 0, hy: 0, br: 0, tilt: 0, mouth: 0, eye: 0, lag: 0, amp: 1, legs: REST };
    const ST = ['eye'];
    function drawO(f, p) {
      p = Object.assign({}, baseO, p);
      const hi = f.scl() > 1.5, part = SL.stack(f, Z);
      f.push().move(50 + p.x, 68);
      const by = p.y, hx = p.hx, hy = p.hy + by, L = p.legs;
      const at = q => [q[0] + hx * 0.4, q[1] + by * 0.6, ...q.slice(2)];
      part('奥の脚', () => { for (const i of [0, 1, 2]) legO(f, at(L[i]), p, i, 1, hi); });
      part('胴', () => f.shape([[-10.5, -24.0 + by], [0, -28 + by], [12.5, -24.0 + by], [14.5, -16.5 + by], [8.5, -10.5 + by], [-3.2, -9.5 + by], [-11.5, -13.5 + by]], { mat: 'hBack', r: 7.5, sep: 9, bias: -0.7 }));
      part('手前の脚', () => { for (const i of [3, 4, 5, 6, 7]) legO(f, at(L[i]), p, i, 0, hi); });
      const cx = 2.6 + hx, cy = -22.2 + hy;
      const E = (a, r) => [cx + C(a) * 13.6 * r, cy + S(a) * 6.0 * r - C(a) * 1.5];
      const pleat = O => { for (const a of O) { const p0 = E(a, 0.60), p1 = E(a, 0.88), p2 = E(a, 1.09), lit = S(a) > 0 ? 0.42 : -0.62; f.tube([[p0[0], p0[1], 0.68], [p1[0], p1[1], 1.22], [p2[0], p2[1], 1.50]], { mat: 'hRuff', sep: 9, self: 0, bias: lit, cast: S(a) > 0.2 ? 3.0 : 0, castA: 1.6 }); if (!hi) f.dot(p2[0] + 0.3, p2[1] + 0.5, { mat: 'hRuff', lvl: 1 }); } };
      const O = []; for (let i = 0; i < 18; i++) O.push(P2 * i / 18 - PI / 2); O.sort((a, b) => S(a) - S(b));
      part('襟の影', () => f.ell(cx + 1.6, cy + 6.8, 15.6, 4.9, { on: ['hSkin', 'hSuck', 'hBack'], mat: 'hSkin', sep: 0, dv: -1.25 }));
      part('襟の奥', () => pleat(O.filter(a => S(a) < -0.05)));
      part('首の穴', () => f.ell(cx + 0.6, cy + 0.5, 9.6, 4.2, { mat: 'hDark', lvl: 0, sep: 0 }));
      part('襟の手前', () => pleat(O.filter(a => S(a) >= -0.05)));
      f.push().move(2.2 + hx, -28.4 + hy).turn(p.tilt);
      const sq = 1 + p.br * 0.032, RF = ['hRefl', -0.44, 3];
      const sp = (x, y, a, b) => { f.ell(x, y, a, b, { on: 'hSkin', mat: 'hSkin', sep: 0, dv: -1.45 }); f.ell(x - 0.35, y - 0.4, a * 0.52, b * 0.46, { on: 'hSkin', mat: 'hSkin', sep: 0, dv: 1.8 }); };
      part('袋', () => {
        f.shape([[7.8, -12.6 * sq], [2.8, -18.2 * sq], [-5.2, -19.6 * sq], [-12.0, -16.0 * sq], [-14.0, -9.0], [-10.8, -3.0], [-4.2, 0.2], [4.4, -1.8], [9.2, -7.2]], { mat: 'hSkin', form: 'sphere', sep: 9, bias: -0.22, max: 6.3, refl: RF });
        for (const q of [[-8.8, -6.8, 2.2, 1.6], [-1.2, -16.2, 1.9, 1.0], [-11.6, -10.8, 1.0, 1.8], [2.8, -13.2, 1.6, 1.2], [-3.2, -10.8, 1.7, 1.4], [6.0, -10.6, 0.95, 1.1]]) sp(...q);
        f.push().turn(-0.5, -7.0, -13.8); f.ell(-7.0, -13.8, 2.4, 0.9, { mat: 'hSkin', lvl: 7, sep: 0 }); f.ell(-3.2, -14.2, 0.8, 0.5, { mat: 'hSkin', lvl: 7, sep: 0 }); f.pop();
      });
      part('顔', () => {
        f.shape([[-8.2, -2.0], [-4.8, -7.0], [1.2, -9.2], [7.8, -9.2], [12.8, -6.4], [14.4, -1.0], [13.2, 4.0], [9.4, 7.6], [3.2, 8.2], [-2.6, 6.0], [-6.6, 2.0]], { mat: 'hSkin', form: 'sphere', sep: 1.4, bias: -0.26, max: 6, refl: RF, cast: 2.2, castA: 1.55 });
        f.line([[-7.2, -4.8], [-3.2, -8.2], [2.4, -9.9], [7.8, -9.6]], { mat: 'hSkin', on: 'hSkin', dv: -1.6 });
        f.shape([[-5.6, -2.2], [-4.3, -6.6], [0.0, -7.8], [4.4, -5.4], [5.0, -1.0], [2.3, 2.2], [-2.8, 1.7]], { mat: 'hSkin', form: 'sphere', sep: 1.5, bias: 0.12, max: 6.2, cast: 1.4, castA: 1.0 });
        f.shape([[7.8, -4.4], [10.2, -7.2], [13.5, -6.6], [15.6, -3.2], [14.6, 0.2], [11.2, 1.2], [8.3, -1.0]], { mat: 'hSkin', form: 'sphere', sep: 1.5, bias: 0.02, max: 6.0, cast: 1.1, castA: 1.0 });
        sp(-4.8, 3.2, 1.05, 0.85); sp(6.6, -7.0, 0.95, 0.6);
      });
      part('目', () => { if (hi) vecEye(f, p.eye); else { f.stamp(NEAR[p.eye], -4.0, -5.7, K, { rim: 1 }); f.stamp(FAR[p.eye], 9.8, -5.1, K, { rim: 1 }); } });
      f.pop();
      f.push().move(2.2 + hx, -28.4 + hy).turn(p.tilt);
      part('口', () => {
        const m = p.mouth;
        f.tube([[7.4, 4.9, 2.5], [9.0, 6.4, 2.65 + m * 0.45]], { mat: 'hSkin', sep: 9, bias: -0.28, max: 5, refl: RF });
        f.ell(9.5, 6.8, 2.15 + m * 0.55, 1.85 + m * 0.55, { mat: 'hSkin', lvl: 5, sep: 1.5 });
        f.ell(9.8, 7.1, 1.4 + m * 0.55, 1.15 + m * 0.55, { mat: 'hDark', lvl: 0, sep: 0 });
        f.ell(10.0, 7.6 + m * 0.45, 0.75 + m * 0.35, 0.42 + m * 0.25, { mat: 'hDark', lvl: 5, sep: 0 });
      });
      f.pop(); part.go(); f.pop();
    }
    const idle = Array.from({ length: 14 }, (_, i) => { const t = i / 14 * P2; return { d: 115, p: { y: S(t) * 1.1, hy: S(t - 0.65) * 0.95, hx: S(t - 0.4) * 0.65, br: S(t - 0.3), tilt: S(t - 0.85) * 0.025, lag: t, mouth: max(0, S(t - 1.1)) * 0.45, eye: i === 9 || i === 11 ? 1 : i === 10 ? 2 : 0 } }; });
    const walk = Array.from({ length: 10 }, (_, i) => { const t = i / 10 * P2, s = S(t), c = C(t); return { d: 72, p: { y: -Math.abs(s) * 1.8, hx: c * 1.6, hy: -Math.abs(s) * 1.1, br: s * 0.7, tilt: 0.055 + c * 0.04, lag: t * 2, amp: 2.0, legs: pose({ 3: { a: 2.76 + s * 0.28 }, 4: { a: 0.26 - s * 0.28 }, 5: { a: 2.24 - c * 0.24 }, 6: { a: 0.92 + c * 0.24 }, 7: { a: 2.16 + s * 0.22 } }) } }; });
    const home = l => Object.assign({}, baseO, { lag: l });
    const up = pose({ 4: { a: -0.98, k: [-0.48, -0.38, 0.48, 0.95, 1.38, 2.3], L: 44 }, 6: { a: 0.52, k: [-0.28, -0.58, -0.38, -0.58, -1.55, -2.9] } });
    const slam = pose({ 4: { a: 0.34, k: [0.08, 0.06, -0.04, -0.14, -0.26, -0.55], L: 48 }, 6: { a: 1.02 } });
    const after = pose({ 4: { a: 0.30, k: [0.05, 0.05, -0.10, -0.30, -0.80, -1.75], L: 45 } });
    const attack = SL.keys(baseO, [{ t: 0 }, { t: 240, e: 'o', p: { hx: -3.2, hy: 0.7, y: 1.2, tilt: -0.11, legs: up, eye: 0, lag: 1.0 } }, { t: 460, e: 'io', p: { hx: -4.4, hy: 1.3, tilt: -0.15, br: 1.0, legs: up, eye: 3, lag: 2.1 } }, { t: 590, e: 'i', p: { hx: 4.5, hy: 1.2, y: 1.2, tilt: 0.15, br: -1.0, legs: slam, lag: 2.8, amp: 0.4 } }, { t: 720, e: 'o', p: { hx: 5.0, hy: 2.4, y: 1.8, tilt: 0.17, legs: slam, lag: 3.3 } }, { t: 920, e: 'io', p: { hx: 2.4, hy: 1.2, y: 1.1, tilt: 0.06, legs: after, eye: 0, amp: 1.0, lag: 4.5 } }, { t: 1260, e: 'io', p: home(P2) }], 11.11, ST);
    const recoil = REST.map(q => { const r = q.slice(); r[2] *= 0.92; for (let j = 5; j < 11; j++) r[j] *= 1.12; return r; });
    const hurt = SL.keys(baseO, [{ t: 0, p: { eye: 3 } }, { t: 95, e: 'o', p: { x: -2.5, hx: -3.8, hy: 1.8, y: 1.2, tilt: -0.16, br: -1.3, legs: recoil, mouth: 1.0, amp: 1.9 } }, { t: 290, e: 'io', p: { hx: -2.4, tilt: 0.05, hy: 0.6, legs: REST, eye: 2, mouth: 0.35, lag: 1.6 } }, { t: 570, e: 'io', p: home(3.0) }], 10.52, ST);
    SL.chars.octo = { w: 112, h: 82, ox: 50, oy: 68, draw: drawO, base: baseO, step: 22, anims: { idle, walk, attack, hurt } };
    BODY.octo = [42, 48]; KIT.octo = { c: 'R', s: [54, 10, 3], blow: [590, 38, -18], tall: 48 };
  })();

  /* ============================================================================
     B1. 楽長ハチロウ（燻し真鍮×濃藍鉄×緑青のからくりタコ楽長・専用15色 ha2）
     ============================================================================ */
  /* ============================================================================
     B1. 楽長ハチロウ（3/4見下ろし真鍮×濃藍鉄×緑青のからくりタコ楽長・コート底裏内蔵6脚＋丸窓炉心眼・専用15色 ha2）
     ============================================================================ */
  (() => {
    /* 3D深度解析: コート裾の内側から6本触手脚が生えるため、全6脚を胴体より奥Zへ配置して付け根を完全に隠す */
    const Z = { 奥管: 10, 奥脚: 16, 手前脚: 22, 胴: 34, 襟: 46, 左腕: 52, 頭: 60, 帽子: 68, 目: 76, 右腕: 86, 音符: 92 };
    const EK = mkEyeKey(['hbIron'], ['hbBrass', 2], ['hbEye', 4], ['hbEye']);
    const RF = ['hbRefl', -0.42, 3];
    const cam = SL.cam3(-0.76, -0.22, 0, -5.2);
    const base = { x: 0, y: 0, hx: 0, hy: 0, br: 0, tilt: 0, arm: 0, lag: 0, w: 0, v: 0, eye: 0, note: 0 };
    function draw(f, p) {
      p = Object.assign({}, base, p); const hi = f.scl() > 1.5, part = SL.stack(f, Z);
      f.grain = 0.7; f.soft = 1;
      f.push().move(52 + p.x, 66);
      const by = p.y, hx = p.hx, hy = p.hy + by, sw = S(p.lag);
      /* 背面5本パイプオルガン（3/4斜め背面に配置） */
      part('奥管', () => {
        for (let i = 0; i < 5; i++) {
          const pz = -9.5 + i * 4.7, h = [12, 17, 20, 16, 11][i] + S(p.lag * 2 + i * 0.9) * 0.9;
          cam.tube(f, [[-11, -16 + by, pz, 1.7], [-12.5, -16 - h + by, pz, 1.6]], { mat: i & 1 ? 'hbVerd' : 'hbBack', sep: 2.2, bias: -0.35, refl: RF });
          const tp = cam.xy(-12.5, -16.6 - h + by, pz);
          f.ell(tp[0], tp[1], 1.8, 0.9, { mat: 'hbIron', lvl: 1, sep: 1 });
        }
      });
      /* 6本の真鍮・緑青からくり触手脚（付け根はコート底裏 y=-12、全6本が放射状に3D接地） */
      const jTex = (X, Y, u) => ((u * 8) % 1 < 0.24 ? -1.4 : 0);
      const mkLeg3 = (pts, mat, back) => cam.tube(f, pts, { mat, sep: 9, self: 9, cast: back ? 0 : 1.8, castA: 1.3, refl: RF, tex: jTex, bias: back ? -0.35 : 0.1 });
      const s0 = S(p.w) * 3.4 * p.v, c0 = C(p.w) * 3.0 * p.v;
      part('奥脚', () => {
        mkLeg3([[-7, -12 + by, -7, 2.3], [-15, -8 + by + sw, -11, 1.9], [-20 + s0, -1.6, -12, 1.5]], 'hbBack', 1);
        mkLeg3([[7, -12 + by, -7, 2.3], [15, -8 + by - sw, -11, 1.9], [20 - s0, -1.6, -11, 1.5]], 'hbBack', 1);
      });
      part('手前脚', () => {
        mkLeg3([[-8, -11 + by, 5, 2.7], [-16, -6 + by, 9, 2.3], [-18 + s0, -1.2, 11, 1.8]], 'hbBrass', 0);
        mkLeg3([[-2, -11 + by, 8, 2.8], [-5, -5 + by, 12, 2.4], [-3 - c0, -1.0, 13, 1.9]], 'hbBrass', 0);
        mkLeg3([[6, -11 + by, 8, 2.8], [10, -5 + by, 12, 2.4], [11 + c0, -1.0, 13, 1.9]], 'hbBrass', 0);
        mkLeg3([[10, -12 + by, 3, 2.6], [18, -7 + by + sw * 0.7, 6, 2.2], [22 - s0, -2.8 + sw, 7, 1.5]], 'hbVerd', 0);
      });
      /* 濃藍鉄フロックコート胴＋楕円弧の緑青裾帯（6脚の付け根を完全に覆い下に落ち影を落とす！） */
      part('胴', () => {
        const botArc = [];
        for (let i = 0; i <= 8; i++) { const a = 0.78 * PI - (i / 8) * 1.15 * PI; botArc.push(cam.xy(C(a) * 13.5, -8.2 + by, S(a) * 12.2)); }
        f.shape([[-12.2, -10 + by], [-10.8, -24 + by], [-3, -27 + by], [6, -27 + by], [12.5, -22 + by], [13.2, -10 + by]].concat(botArc), { mat: 'hbIron', form: 'cylx', sep: 9, refl: RF, cast: 2.6, castA: 1.6, tex: plateTex(6, -0.7) });
        const hemT = [], hemB = [];
        for (let i = 0; i <= 8; i++) {
          const a = -0.35 * PI + (i / 8) * 1.12 * PI;
          hemT.push(cam.xy(C(a) * 13.0, -11.8 + by, S(a) * 11.8));
          hemB.unshift(cam.xy(C(a) * 13.6, -8.0 + by, S(a) * 12.4));
        }
        f.shape(hemT.concat(hemB), { mat: 'hbVerd', form: 'cylx', sep: 2, bias: 0.12, refl: RF, raw: 1 });
        /* 3/4正面(+X)に沿って並ぶ真鍮ボタン＆肋骨飾り */
        for (let i = 0; i < 3; i++) {
          const yy = -22 + i * 3.8 + by;
          cam.line(f, [[8.8, yy, -5.2], [11.2, yy, 0], [8.8, yy, 5.2]], { mat: 'hbBrass', lvl: 5, w: 1 });
          rivetLine(f, [cam.xy(10.8, yy, 2.2), cam.xy(10.8, yy, -2.2)], 'hbBrass', hi);
        }
      });
      /* 3/4楕円の蛇腹真鍮襟 */
      part('襟', () => {
        for (let i = -3; i <= 3; i++) {
          const a = i * 0.38;
          cam.tube(f, [[C(a) * 6.5 + hx, -25.4 + hy, S(a) * 6.5, 0.95], [C(a) * 11.2 + hx, -24.0 + hy, S(a) * 10.6, 1.65]], { mat: 'hbBrass', sep: 6, bias: i > 0 ? 0.25 : -0.2, cast: 1.8, castA: 1.3 });
        }
      });
      /* 3/4斜め前 真鍮ボイラー頭＋メガホン口＋シャコー帽＋黒目なし丸窓炉心眼 */
      const hc = cam.xy(1.2 + hx, -28.0 + hy, 0);
      f.push().move(hc[0], hc[1]).turn(p.tilt);
      part('頭', () => {
        const sq = 1 + p.br * 0.03;
        f.shape([[-9.0, -2], [-7.8, -8.2 * sq], [-1, -10.0 * sq], [7.8, -8.0 * sq], [10.4, -2], [9.2, 4.8], [2.8, 6.4], [-5.8, 4.8]], { mat: 'hbBrass', form: 'sphere', sep: 9, refl: RF, cast: 2.2, castA: 1.4, tex: plateTex(5, -0.8) });
        f.shape([[-3.5, -3.2], [4.2, -4.4], [9.8, -2.0], [9.2, 3.4], [2.5, 4.6], [-3.5, 2.8]], { mat: 'hbIron', form: 'cylx', sep: 2.2, bias: -0.2 });
        f.tube([[5.0, 3.2, 1.8], [8.2, 4.5, 2.1]], { mat: 'hbVerd', sep: 4, bias: 0.2 });
        f.ell(8.6, 4.8, 1.1, 1.3, { mat: 'hbIron', lvl: 0, sep: 0 });
        rivetLine(f, [[-6.2, -3.5], [-5.4, 1.8], [2, -6.5]], 'hbBrass', hi);
      });
      part('帽子', () => {
        f.shape([[-9.4, -6.0], [-7.8, -11.4], [6.8, -11.8], [9.6, -6.2], [1.5, -4.8]], { mat: 'hbIron', form: 'cylx', sep: 8, cast: 2.4, castA: 1.5, refl: RF });
        f.shape([[-10.4, -6.2], [10.6, -6.4], [9.4, -4.4], [-9.2, -4.2]], { mat: 'hbBrass', form: 'cyly', sep: 2, bias: 0.2 });
        f.ell(3.2, -9.0, 1.9, 1.6, { mat: 'hbBrass', lvl: 5, sep: 1.2 });
        f.tube([[-1.5, -11.6, 1.3], [-4.2 + sw * 1.2, -13.0, 1.4], [-8.2 + sw * 1.8, -12.4, 0.9]], { mat: 'hbVerd', sep: 6, bias: 0.3 });
      });
      part('目', () => {
        drawMechEye(f, 1.4, -0.4, p.eye, 'furnace', EK, hi, 0);
        drawMechEye(f, 7.6, -0.2, p.eye, 'furnace', EK, hi, 1);
      });
      f.pop();
      /* 奥の左腕＆最手前の右指揮棒腕 */
      const a = p.arm;
      part('左腕', () => {
        const p3 = [[-2, -21 + by, -9, 2.2], [5, -19 + by - a * 4, -13, 1.8], [10, -26 + by - a * 7 + sw * 1.4, -14, 1.6]];
        cam.tube(f, p3, { mat: 'hbBack', sep: 7, bias: -0.35, refl: RF });
        const tip = cam.xy(p3[2][0], p3[2][1], p3[2][2]);
        f.ell(tip[0], tip[1], 2.0, 1.8, { mat: 'hbBrass', lvl: 4, sep: 1.5 });
      });
      part('右腕', () => {
        const ex = 6 + a * 6, ey = -19 + by - (a < 0 ? -a * 6 : a * 2);
        const rx = 14 + (a > 0 ? a * 11 : a * 4), ry = -25 + by + (a < 0 ? a * 10 : a * 7);
        cam.tube(f, [[-2, -21 + by, 10, 2.5], [ex, ey, 13, 2.1], [rx, ry, 14, 1.9]], { mat: 'hbIron', sep: 8, cast: 2.2, castA: 1.4, refl: RF });
        const hp = cam.xy(rx, ry, 14);
        f.ell(hp[0], hp[1], 2.3, 2.1, { mat: 'hbBrass', lvl: 5, sep: 2 });
        const bx = hp[0] + (a < 0 ? -4 : 14 + a * 6), by2 = hp[1] - (a < 0 ? 11 : 4 - a * 5);
        f.line([hp, [bx, by2]], { mat: 'hbBrass', lvl: 6, w: 1.6 });
        f.ell(bx, by2, 1.4, 1.4, { mat: 'hbEye', lvl: 6, sep: 0 });
      });
      part('音符', () => {
        if (p.note > 0.1) {
          for (let i = 0; i < 3; i++) {
            const nx = 28 + i * 7 * p.note, ny = -29 + i * 6 + S(p.lag + i * 2) * 2;
            f.ell(nx, ny, 2.0, 1.5, { mat: 'hbEye', lvl: 5, sep: 1 });
            f.line([[nx + 1.4, ny], [nx + 1.4, ny - 5.5], [nx + 4.2, ny - 4.5]], { mat: 'hbEye', lvl: 6, w: 1 });
          }
        }
      });
      part.go(); f.pop();
    }
    const anims = mkBossAnims(base, {
      idle: t => ({ arm: S(t) * 0.18 }),
      walk: t => ({ arm: C(t) * 0.25 }),
      atkKeys: [
        { t: 0 },
        { t: 250, e: 'o', p: { hx: -2.5, tilt: -0.10, arm: -0.85, lag: 1.0 } },
        { t: 460, e: 'io', p: { hx: -3.5, tilt: -0.14, br: 1.0, arm: -1.0, eye: 3, lag: 2.0 } },
        { t: 580, e: 'i', p: { x: 4, hx: 3.5, tilt: 0.14, br: -0.8, arm: 1.0, note: 0.85, eye: 3, lag: 2.9 } },
        { t: 740, e: 'o', p: { x: 5, hx: 4.0, tilt: 0.16, arm: 1.05, note: 1.0, lag: 3.6 } },
        { t: 960, e: 'io', p: { x: 2, hx: 1.5, tilt: 0.05, arm: 0.4, note: 0.4, eye: 0, lag: 4.8 } },
        { t: 1260, e: 'io', p: Object.assign({}, base, { lag: P2 }) }
      ]
    });
    SL.chars.hachiro = { w: 112, h: 80, ox: 52, oy: 66, draw, base, step: 22, anims };
    BODY.hachiro = [42, 48]; KIT.hachiro = { c: 'Y', s: [56, 11, 2], blow: [580, 42, -20], tall: 48 };
  })();

  /* ============================================================================
     B2. 鐘呑みドウラン（3/4見下ろし古銅梵鐘ゴーレム・鐘底内蔵4本脚＋丸窓炉心眼・専用15色 dou）
     ============================================================================ */
  (() => {
    /* 3D深度解析: 鐘リム(r=19.5)が全4脚の付け根(r=12.5)より手前のため、全4脚を鐘内・下顎より奥(小さいZ)へ配置 */
    const Z = { 左奥脚: 10, 右奥脚: 14, 左手前脚: 18, 右手前脚: 22, 鐘内: 28, 下鐘顎: 38, 上鐘胴: 50, 龍頭: 58, 目枠: 66, 目: 74, 衝撃: 84 };
    const EK = mkEyeKey(['dIron'], ['dBrass', 2], ['dEye', 4], ['dEye']);
    const RF = ['dRefl', -0.42, 3];
    const cam = SL.cam3(-0.78, -0.22, 0, -3.5);
    const base = { x: 0, y: 0, hx: 0, hy: 0, br: 0, tilt: 0, jaw: 0, w: 0, v: 0, lag: 0, eye: 0, wave: 0 };
    function draw(f, p) {
      p = Object.assign({}, base, p); const hi = f.scl() > 1.5, part = SL.stack(f, Z);
      f.grain = 0.72; f.soft = 1;
      f.push().move(54 + p.x, 66);
      const by = p.y, j = p.jaw * 5.2;
      /* 3D空間上の4本脚（全員進行方向+X向き、付け根は鐘底の内側 y=-10.5 に収まり下鐘リムの裏へ隠れる） */
      const drawLeg3D = (lx, lz, ph, back) => {
        const q = gaitFoot(p.w, ph, 3.8 * p.v, 2.8 * p.v);
        const hx = lx * 0.85, hy = -10.5 + by, hz = lz * 0.85;
        const fx = lx + q[0], fy = q[1], fz = lz;
        const mLeg = back ? 'dBack' : 'dIron', mFoot = back ? 'dBack' : 'dBell';
        cam.tube(f, [[hx, hy, hz, back ? 3.0 : 3.4], [(hx + fx) * 0.5, (hy + fy - 2.0) * 0.5, (hz + fz) * 0.5, back ? 2.8 : 3.2], [fx, fy - 2.0, fz, back ? 2.7 : 3.1]], { mat: mLeg, sep: 8, cast: back ? 0 : 1.6, castA: 1.3, refl: RF, bias: back ? -0.35 : 0.05 });
        /* 進行方向(+X)を向いた重鉄蹄足（3/4投影で全4脚が自然に右斜め前を向く） */
        cam.box(f, fx - 3.2, fy - 3.0, fz - 2.8, fx + 4.4, fy, fz + 2.8, { mat: mFoot, side: mFoot, front: mFoot, top: mFoot, sep: 5, bias: back ? -0.35 : 0.08 });
        if (!back) {
          const c1 = cam.xy(fx + 4.2, fy - 1.1, fz + 1.4), c2 = cam.xy(fx + 4.2, fy - 1.1, fz - 1.2);
          f.dot(c1[0], c1[1], { mat: 'dBrass', lvl: 6, lock: 1 });
          f.dot(c2[0], c2[1], { mat: 'dBrass', lvl: 6, lock: 1 });
        }
      };
      part('左奥脚', () => drawLeg3D(-9.2, -8.5, 0, 1));
      part('右奥脚', () => drawLeg3D(9.2, -8.5, PI, 1));
      part('左手前脚', () => drawLeg3D(-9.2, 8.5, PI, 0));
      part('右手前脚', () => drawLeg3D(9.2, 8.5, 0, 0));

      f.push().move(0, by).turn(p.tilt, 0, -10);
      /* 鐘の内部（大口を開くと灼熱琥珀の撞木コア＋奥から手前へ並ぶ鉄牙） */
      part('鐘内', () => {
        f.shape([[-18, -24], [18, -24], [20, -11 + j], [13, -7.5 + j], [-13, -7.5 + j], [-19, -11 + j]], { mat: 'dIron', lvl: 0, sep: 0 });
        const glow = 0.35 + p.jaw * 0.65;
        f.ell(3.5, -17.0 + j * 0.45, 7.2 + p.jaw * 2.4, 4.0 + p.jaw * 2.0, { mat: 'dEye', lvl: p.jaw > 0.25 ? 5 : 2, sep: 0 });
        if (glow > 0.5) f.ell(3.5, -17.3 + j * 0.45, 3.4, 2.0, { mat: 'dEye', lvl: 7, sep: 0 });
        /* 3D楕円弧に沿って並ぶ上歯・下歯（正面+X側に向かってクッキリ白金牙を配置） */
        for (let i = 0; i < 6; i++) {
          const a = -0.92 + i * 0.37, rx = 17.2, rz = 17.2;
          const x = C(a) * rx, z = S(a) * rz;
          const u1 = cam.xy(x, -20.2, z), u2 = cam.xy(x, -15.6, z);
          const d1 = cam.xy(x, -11.6 + j, z), d2 = cam.xy(x, -16.0 + j, z);
          f.shape([[u1[0] - 2.0, u1[1]], [u1[0] + 2.0, u1[1]], [u2[0], u2[1]]], { mat: 'dBrass', form: 'flat', lvl: 7, sep: 1.4, raw: 1 });
          f.shape([[d1[0] - 1.9, d1[1]], [d1[0] + 1.9, d1[1]], [d2[0], d2[1]]], { mat: 'dBrass', form: 'flat', lvl: 6, sep: 1.4, raw: 1 });
        }
      });
      /* 下鐘（下顎リム。4本脚の付け根の上を完全に覆い、下に落ち影を落とす） */
      part('下鐘顎', () => {
        const rimTop = [], rimBot = [];
        for (let i = 0; i <= 10; i++) {
          const a = -0.35 * PI + (i / 10) * 1.15 * PI;
          const pT = cam.xy(C(a) * 19.6, -12.4 + j, S(a) * 19.6);
          const pB = cam.xy(C(a) * 18.8, -7.4 + j, S(a) * 18.8);
          rimTop.push(pT); rimBot.unshift(pB);
        }
        f.shape(rimTop.concat(rimBot), { mat: 'dBell', form: 'cylx', sep: 9, cast: 2.6, castA: 1.6, refl: RF, tex: plateTex(5, -0.5) });
        const bArc = [];
        for (let i = 0; i <= 10; i++) { const a = -0.30 * PI + (i / 10) * 1.05 * PI; bArc.push(cam.xy(C(a) * 19.5, -10.1 + j, S(a) * 19.5)); }
        f.line(bArc, { mat: 'dBrass', lvl: 5, w: 1.5 });
      });
      /* 3/4見下ろし梵鐘上部本体（楕円弧の金帯2本＋乳突起＋撞座） */
      part('上鐘胴', () => {
        const sq = 1 + p.br * 0.024;
        const botArc = [];
        for (let i = 0; i <= 10; i++) { const a = 0.78 * PI - (i / 10) * 1.12 * PI; botArc.push(cam.xy(C(a) * 20.2, -18.2, S(a) * 20.2)); }
        const bodyPts = [[-19.6, -21.0], [-18.2, -30.2 * sq], [-12.2, -37.2 * sq], [-3.5, -39.8 * sq], [6.5, -39.5 * sq], [14.5, -35.6 * sq], [19.2, -27.8], [20.0, -20.5]].concat(botArc);
        f.shape(bodyPts, { mat: 'dBell', form: 'cylx', sep: 9, cast: 2.6, castA: 1.6, refl: RF, tex: (X, Y) => ((Math.abs(Math.round(Y)) % 7 === 0) ? -0.55 : 0) });
        /* 見下ろし曲面に沿う下に凸の真鍮帯2本 */
        for (const [yy, rr] of [[-20.2, 20.0], [-31.8 * sq, 16.8]]) {
          const top = [], bot = [];
          for (let i = 0; i <= 10; i++) {
            const a = -0.32 * PI + (i / 10) * 1.08 * PI;
            top.push(cam.xy(C(a) * rr, yy - 1.1, S(a) * rr));
            bot.unshift(cam.xy(C(a) * (rr + 0.4), yy + 1.1, S(a) * (rr + 0.4)));
          }
          f.shape(top.concat(bot), { mat: 'dBrass', form: 'cylx', sep: 1.6, bias: 0.25, raw: 1 });
        }
        /* 梵鐘の乳（3D円周に沿って並ぶ真鍮突起） */
        const pts = [];
        for (const [yy, rr] of [[-36.5 * sq, 12.4], [-34.0 * sq, 14.6]]) {
          for (let i = 0; i < 6; i++) {
            const a = -0.22 * PI + (i / 5) * 0.90 * PI;
            pts.push(cam.xy(C(a) * rr, yy, S(a) * rr));
          }
        }
        rivetLine(f, pts, 'dBrass', hi);
      });
      /* 龍頭吊り輪（3/4立体アーチ・目標高さ48〜50pxへ収める） */
      part('龍頭', () => {
        cam.tube(f, [[-4.8, -38.4, 0, 1.9], [-4.2, -42.6, 0, 1.9], [4.2, -42.6, 0, 1.9], [4.8, -38.4, 0, 1.9]], { mat: 'dBrass', sep: 8, cast: 1.6, castA: 1.2, refl: RF });
        const topC = cam.xy(0, -43.2, 0);
        f.ell(topC[0], topC[1], 2.6, 1.3, { mat: 'dBrass', lvl: 6, sep: 1 });
      });
      /* 3D鐘面の両丸窓枠＆黒目なしの炉心発光眼 */
      const eN = cam.xy(15.2, -26.8, 9.2), eF = cam.xy(15.2, -26.8, -9.2);
      part('目枠', () => {
        f.ell(eN[0], eN[1], 4.4, 4.1, { mat: 'dBrass', form: 'sphere', sep: 4, cast: 1.5, castA: 1.2 });
        f.ell(eF[0], eF[1], 3.4, 3.6, { mat: 'dBrass', form: 'sphere', sep: 4, bias: -0.15 });
      });
      part('目', () => {
        drawMechEye(f, eN[0], eN[1], p.eye, 'furnace', EK, hi, 0);
        drawMechEye(f, eF[0], eF[1], p.eye, 'furnace', EK, hi, 1);
      });
      f.pop();
      part('衝撃', () => {
        if (p.wave > 0.1) {
          for (let i = 0; i < 2; i++) {
            const x = 24 + i * 7 * p.wave;
            f.line([[x, -31], [x + 4.5, -18], [x, -7]], { mat: 'dEye', lvl: 6 - i, w: 1.5 });
          }
        }
      });
      part.go(); f.pop();
    }
    const anims = mkBossAnims(base, {
      idle: t => ({ jaw: max(0, S(t - 0.8)) * 0.18 }),
      walk: t => ({ jaw: max(0, S(t * 2)) * 0.10, y: -Math.abs(S(t)) * 1.1 }),
      atkKeys: [
        { t: 0 },
        { t: 260, e: 'o', p: { x: -2.5, y: 1.4, tilt: -0.09, jaw: 0.25, lag: 1.0 } },
        { t: 480, e: 'io', p: { x: -3.6, y: 1.8, tilt: -0.12, br: 1.1, jaw: 0.95, eye: 3, lag: 2.0 } },
        { t: 600, e: 'i', p: { x: 4.0, y: -1.4, tilt: 0.08, br: -1.0, jaw: 1.0, wave: 1.0, eye: 3, lag: 2.9 } },
        { t: 740, e: 'o', p: { x: 4.8, y: 1.4, tilt: 0.09, jaw: 0.85, wave: 0.9, lag: 3.6 } },
        { t: 960, e: 'io', p: { x: 1.8, y: 0.4, tilt: 0.03, jaw: 0.25, wave: 0.2, eye: 0, lag: 4.8 } },
        { t: 1260, e: 'io', p: Object.assign({}, base, { lag: P2 }) }
      ]
    });
    SL.chars.douran = { w: 116, h: 80, ox: 54, oy: 66, draw, base, step: 20, anims };
    BODY.douran = [44, 48]; KIT.douran = { c: 'Y', s: [58, 12, 0], blow: [600, 42, -18], tall: 48 };
  })();

  /* ============================================================================
     B3. 縄張り主ライゴウ（3/4斜め前 雷電重機虎・胸板張り出し＋立体4脚＋スリット眼・専用15色 rai）
     ============================================================================ */
  (() => {
    const Z = { 奥後脚: 12, 尾: 18, 奥前脚: 24, 胴: 34, 手前後脚: 44, 胸肩: 50, 手前前脚: 58, 奥耳: 62, 顎: 66, 頭: 74, 手前耳角: 80, 目: 86, 電撃: 92 };
    const EK = mkEyeKey(['raIron'], ['raArmor', 2], ['raEye', 4], ['raEye']);
    const RF = ['raRefl', -0.42, 3];
    const cam = SL.cam3(-0.56, -0.22, 0, -3.4);
    const base = { x: 0, y: 0, hx: 0, hy: 0, br: 0, tilt: 0, jaw: 0, paw: 0, w: 0, v: 0, lag: 0, eye: 0, bolt: 0 };
    function draw(f, p) {
      p = Object.assign({}, base, p); const hi = f.scl() > 1.5, part = SL.stack(f, Z);
      f.grain = 0.72; f.soft = 1;
      f.push().move(56 + p.x, 64);
      const by = p.y, sw = S(p.lag);
      const drawLeg3D = (hx, hy, hz, ph, back, frontLeg) => {
        const q = gaitFoot(p.w, ph, 5.2 * p.v, 3.6 * p.v);
        const fx = hx + q[0], fy = q[1], fz = hz;
        const kx = (hx + fx) * 0.5 + (frontLeg ? 1.5 : -2.2), ky = (hy + fy) * 0.5 - 1.0, kz = hz;
        const mLeg = back ? 'raBack' : 'raArmor', mPaw = back ? 'raBack' : 'raIron';
        cam.tube(f, [[hx, hy, hz, back ? 3.0 : 3.5], [kx, ky, kz, back ? 2.4 : 2.8], [fx, fy - 2.0, fz, back ? 2.1 : 2.4]], { mat: mLeg, sep: 9, cast: back ? 0 : 2.0, castA: 1.4, refl: RF, bias: back ? -0.35 : 0.1 });
        /* 3/4進行方向(+X)を向く爪付き獣脚足先 */
        cam.box(f, fx - 2.6, fy - 2.8, fz - 2.4, fx + 4.4, fy, fz + 2.4, { mat: mPaw, side: mPaw, front: mPaw, top: mPaw, sep: 4, bias: back ? -0.35 : 0.08 });
        if (!back) {
          for (const cz of [-1.2, 1.0]) cam.line(f, [[fx + 4.0, fy - 1.2, fz + cz], [fx + 6.2, fy - 0.3, fz + cz]], { mat: 'raClaw', lvl: 6, w: 1.1 });
        }
      };
      part('奥後脚', () => drawLeg3D(-13.5, -16 + by, -7.2, PI, 1, 0));
      part('尾', () => {
        const t1 = [-16, -21 + by, -1.5, 2.3], t2 = [-24, -24 + by + sw, -4.5, 1.9], t3 = [-27, -33 + by + sw * 1.5, -5.5, 1.5], t4 = [-21 + sw * 2.0, -37 + by + C(p.lag) * 1.6, -4.5, 1.2];
        cam.tube(f, [t1, t2, t3, t4], { mat: 'raIron', sep: 8, refl: RF, tex: (X, Y, u) => ((u * 8) % 1 < 0.35 ? 1.5 : -0.7) });
        const orb = cam.xy(t4[0] + 1.0, t4[1] - 0.8, t4[2]);
        f.ell(orb[0], orb[1], 2.7, 2.6, { mat: 'raEye', lvl: 6, sep: 1.5 });
      });
      part('奥前脚', () => drawLeg3D(9.5, -17 + by, -7.2, 0, 1, 1));
      /* 3/4斜め前の立体虎胴体（後ろ腰を左奥へ絞り、手前右へ胸郭を大きく張り出す） */
      part('胴', () => {
        const sq = 1 + p.br * 0.03;
        const hip = cam.xy(-13, -19.5 + by, 0), mid = cam.xy(-2, -21.5 * sq + by, 0), chs = cam.xy(9.5, -20.5 * sq + by, 0);
        f.shape([
          [hip[0] - 8.5, hip[1] + 5.5], [hip[0] - 8.5, hip[1] - 6.8], [mid[0] - 2.0, mid[1] - 9.2],
          [chs[0] + 5.5, chs[1] - 9.5], [chs[0] + 10.2, chs[1] - 2.0], [chs[0] + 7.5, chs[1] + 7.8],
          [mid[0] - 1.0, mid[1] + 8.5], [hip[0] - 4.0, hip[1] + 7.5]
        ], { mat: 'raArmor', form: 'sphere', sep: 9, cast: 2.5, castA: 1.5, refl: RF });
        /* 3/4背骨の曲面に沿う紺鉄の虎縞（斜めに回り込む帯） */
        for (let i = 0; i < 4; i++) {
          const sx = -12 + i * 5.8;
          const a0 = cam.xy(sx, -28.5 * sq + by, -2.5), a1 = cam.xy(sx + 2.8, -28.8 * sq + by, -1.5);
          const b0 = cam.xy(sx + 0.6, -19.5 + by + (i & 1) * 2.0, 7.6);
          f.shape([a0, a1, b0], { mat: 'raIron', on: 'raArmor', lvl: 2, sep: 0, raw: 1 });
        }
      });
      part('手前後脚', () => drawLeg3D(-13.5, -16 + by, 7.2, 0, 0, 0));
      /* 手前側へ張り出す重厚な胸板＋肩装甲（真横感を断つ立体ボリュームの要！） */
      part('胸肩', () => {
        const sh = cam.xy(9.5, -21.0 + by, 4.5), chest = cam.xy(14.5, -19.5 + by, -0.5);
        f.ell(chest[0], chest[1], 7.6, 8.2, { mat: 'raIron', form: 'sphere', sep: 2.0, bias: -0.15, refl: RF });
        f.ell(sh[0], sh[1], 8.2, 7.4, { mat: 'raArmor', form: 'sphere', sep: 2.4, cast: 1.8, castA: 1.2, refl: RF, bias: 0.22 });
        /* 胸板の雷紋Vライン */
        const cTop = cam.xy(16.2, -23.5 + by, 2.5), cMid = cam.xy(17.4, -18.0 + by, 0.2), cBot = cam.xy(15.2, -14.5 + by, -2.8);
        f.line([cTop, cMid, cBot], { mat: 'raClaw', lvl: 6, w: 1.2 });
      });
      /* 手前右前脚（攻撃時は手前斜め前へ鋭く爪で斬り裂く！） */
      part('手前前脚', () => {
        if (p.paw > 0.05) {
          const k = p.paw;
          cam.tube(f, [[9.5, -18 + by, 7.2, 3.6], [18 + k * 7, -18.5 + by - k * 3, 9.0, 2.8], [24 + k * 13, -11.5 + by + k * 4, 10.5, 2.5]], { mat: 'raArmor', sep: 9, cast: 2.5, castA: 1.5, refl: RF });
          for (const d of [-1, 0, 1]) cam.line(f, [[25 + k * 13, -11.5 + by + k * 4, 10.5 + d * 2.2], [33 + k * 16, -8.5 + by + k * 5, 11.2 + d * 2.8]], { mat: 'raClaw', lvl: 6, w: 1.4 });
        } else drawLeg3D(9.5, -17 + by, 7.2, PI, 0, 1);
      });
      /* 3/4斜め前を睨む立体猛虎頭（鼻筋＋左右頬たてがみ＋左右耳＋黒目なしツインスリット眼） */
      const hd = cam.xy(16.5 + p.hx, -28.0 + p.hy + by, 1.0);
      f.push().move(hd[0], hd[1]).turn(p.tilt);
      const j = p.jaw * 4.5;
      part('奥耳', () => {
        f.shape([[3.8, -8.2], [7.8, -14.5], [10.2, -7.2]], { mat: 'raBack', sep: 6, bias: -0.25 });
      });
      part('顎', () => {
        f.shape([[-1.5, 3.2 + j * 0.2], [11.8, 2.4 + j * 0.2], [10.6, 6.8 + j], [-0.5, 7.0 + j * 0.5]], { mat: 'raIron', form: 'cyly', sep: 8, refl: RF });
        for (const [fx, fy] of [[1.5, 2.8], [5.8, 2.6], [9.6, 2.4]]) {
          f.shape([[fx - 1.1, fy], [fx + 1.1, fy], [fx + 0.2, fy + 3.2]], { mat: 'raClaw', lvl: 7, sep: 1, raw: 1 });
        }
      });
      part('頭', () => {
        /* 3/4頭蓋＋左右頬装甲 */
        f.shape([[-10.2, -2.5], [-6.5, -9.8], [3.5, -10.5], [12.2, -6.4], [14.2, 0.8], [8.5, 4.4], [-3.2, 4.8], [-10.5, 1.2]], { mat: 'raArmor', form: 'sphere', sep: 9, cast: 2.4, castA: 1.5, refl: RF });
        /* 手前の頬たてがみ装甲（立体的に張り出す） */
        f.shape([[-10.2, -4.2], [-14.2, -8.5], [-12.5, -0.5], [-6.2, 4.2], [-4.2, -1.2]], { mat: 'raIron', form: 'cyly', sep: 5, bias: -0.1, refl: RF });
        /* 前方マズル（鼻先が右斜め前へ突き出す） */
        f.shape([[3.2, -1.2], [12.5, -2.0], [14.5, 1.8], [9.8, 4.2], [2.5, 3.2]], { mat: 'raArmor', form: 'sphere', sep: 2.2, bias: 0.25 });
        f.ell(12.2, -0.6, 2.2, 1.4, { mat: 'raIron', lvl: 1, sep: 1 });
        /* 深いバイザー暗がり（左右両目が斜め立体配置） */
        f.shape([[-1.8, -5.8], [12.2, -4.6], [11.6, 0.2], [-1.2, 0.4]], { mat: 'raIron', lvl: 0, sep: 1.6 });
      });
      part('手前耳角', () => {
        f.shape([[-5.5, -8.5], [-4.2, -15.6], [1.2, -9.2]], { mat: 'raArmor', sep: 6, cast: 1.4, castA: 1.1, bias: 0.18 });
        f.shape([[-4.2, -9.2], [-3.6, -13.4], [-0.4, -9.6]], { mat: 'raIron', lvl: 1, sep: 0 });
        f.tube([[1.0, -9.5, 1.8], [-1.8, -13.6, 1.4], [2.6, -15.6, 1.1], [0.4, -18.2, 0.65]], { mat: 'raEye', sep: 7, bias: -0.6 });
      });
      part('目', () => {
        drawMechEye(f, 2.0, -2.5, p.eye, 'slit', EK, hi, 0);
        drawMechEye(f, 9.6, -2.2, p.eye, 'slit', EK, hi, 1);
      });
      f.pop();
      part('電撃', () => {
        if (p.bolt > 0.1) {
          for (let i = 0; i < 3; i++) {
            const x0 = 25 + i * 5;
            f.line([[x0, -32 + i * 2], [x0 + 10 * p.bolt, -18], [x0 + 5 * p.bolt, -5]], { mat: 'raEye', lvl: 6, w: 1.6 });
          }
        }
      });
      part.go(); f.pop();
    }
    const anims = mkBossAnims(base, {
      idle: t => ({ jaw: max(0, S(t - 1.0)) * 0.16 }),
      walk: t => ({ y: -Math.abs(S(t)) * 2.0, hx: C(t) * 1.4, tilt: 0.04 + S(t) * 0.035 }),
      atkKeys: [
        { t: 0 },
        { t: 230, e: 'o', p: { x: -4.2, y: 2.2, hx: -2.2, tilt: -0.13, jaw: 0.4, lag: 1.0 } },
        { t: 440, e: 'io', p: { x: -5.6, y: 2.8, hx: -3.0, tilt: -0.16, br: 1.1, jaw: 0.85, eye: 3, lag: 2.0 } },
        { t: 560, e: 'i', p: { x: 6.2, y: -1.4, hx: 4.2, tilt: 0.11, br: -1.0, jaw: 1.0, paw: 1.0, bolt: 0.9, eye: 3, lag: 2.9 } },
        { t: 720, e: 'o', p: { x: 7.2, y: 0.5, hx: 4.8, tilt: 0.13, jaw: 0.9, paw: 1.0, bolt: 1.0, lag: 3.6 } },
        { t: 940, e: 'io', p: { x: 2.8, y: 0.7, hx: 1.6, tilt: 0.04, jaw: 0.25, paw: 0.35, bolt: 0.2, eye: 0, lag: 4.8 } },
        { t: 1260, e: 'io', p: Object.assign({}, base, { lag: P2 }) }
      ]
    });
    SL.chars.raigou = { w: 120, h: 78, ox: 56, oy: 64, draw, base, step: 24, anims };
    BODY.raigou = [46, 47]; KIT.raigou = { c: 'Y', s: [62, 13, 2], blow: [560, 48, -18], tall: 47 };
  })();

  /* ============================================================================
     B4. 留守番のヴェルダ（3/4見下ろし深紫ベルベット機械執事×陶磁仮面妖光×真鍮鍵杖×吊り灯・専用15色 ver）
     ============================================================================ */
  (() => {
    const Z = { 吊り灯腕: 10, 奥袖: 18, 裏地: 22, 外套: 32, エプロン: 42, 頭: 56, ボンネット: 66, 目: 76, 手前腕: 84, 鍵杖: 90, 吊り灯: 96 };
    const EK = mkEyeKey(['veCloak'], ['vePorc', 2], ['veEye', 4], ['veEye']);
    const RF = ['veRefl', -0.42, 3];
    const cam = SL.cam3(-0.88, -0.22, 0, -2.0);
    const base = { x: 0, y: 0, hx: 0, hy: 0, br: 0, tilt: 0, arm: 0, lag: 0, w: 0, v: 0, eye: 0, glow: 0 };
    function draw(f, p) {
      p = Object.assign({}, base, p); const hi = f.scl() > 1.5, part = SL.stack(f, Z);
      f.grain = 0.68; f.soft = 1;
      f.push().move(50 + p.x, 66);
      const by = -0.6 + p.y + S(p.lag) * 1.0, sw = S(p.lag - 0.8) * 1.6;
      /* 背面から頭上へ伸びる3D鉄ランタンアーム */
      const lp3 = [-9.5 + p.hx * 0.5 + sw * 0.4, -39.5 + by, 2.5];
      part('吊り灯腕', () => {
        cam.tube(f, [[-5, -28 + by, -2, 1.3], [-13, -34.5 + by, 1.0, 1.2], [-12.5, -42.5 + by, 2.2, 1.0], [lp3[0] + 1.5, lp3[1] - 2.0, lp3[2], 0.9]], { mat: 'veBack', sep: 6, refl: RF });
      });
      part('奥袖', () => {
        cam.tube(f, [[1, -25.5 + by, -7.5, 2.3], [7, -19.5 + by, -10.5, 1.9], [10, -15.5 + by, -7.5, 1.7]], { mat: 'veBack', sep: 8, bias: -0.3, refl: RF });
      });
      /* 3/4楕円裾裏地＆深紫ドレープ外套 */
      part('裏地', () => {
        const c = cam.xy(sw * 0.5, -1.6, 0);
        f.ell(c[0], c[1], 14.2, 4.2, { mat: 'veEye', lvl: 1, sep: 0 });
      });
      part('外套', () => {
        const botArc = [];
        for (let i = 0; i <= 10; i++) { const a = 0.80 * PI - (i / 10) * 1.18 * PI; botArc.push(cam.xy(C(a) * 15.2 + sw * 0.5, -1.8, S(a) * 13.8)); }
        f.shape([[-8.2, -26.5 + by], [-12.2, -16.5 + by], [-15.8 + sw * 0.6, -3.5]].concat(botArc).concat([[15.0 + sw * 0.6, -4.0], [10.8, -16.5 + by], [8.0, -26.5 + by]]), { mat: 'veCloak', form: 'cylx', sep: 9, cast: 2.2, castA: 1.4, refl: RF, tex: SL.tx.fold(4.8, 3.0, p.lag * 0.5), grain: 0.65 });
        for (let i = 0; i < 6; i++) {
          const a = -0.32 * PI + (i / 5) * 1.05 * PI;
          const g = cam.xy(C(a) * 15.0 + sw * 0.5, -3.0, S(a) * 13.6);
          f.ell(g[0], g[1], 1.8, 1.1, { mat: 'veBrass', lvl: 5, sep: 1 });
        }
      });
      /* 3/4正面(+X)へ向けた陶磁色エプロン＋肩ケープ */
      part('エプロン', () => {
        const a1 = cam.xy(8.2, -24.5 + by, 4.8), a2 = cam.xy(8.2, -24.5 + by, -4.8);
        const b1 = cam.xy(14.8 + sw * 0.4, -2.6, 6.2), b2 = cam.xy(14.8 + sw * 0.4, -2.6, -6.2);
        f.shape([a1, a2, b2, b1], { mat: 'vePorc', form: 'cylx', sep: 6, cast: 1.4, castA: 1.1, bias: 0.15, raw: 1 });
        const cTop = [], cBot = [];
        for (let i = 0; i <= 8; i++) {
          const a = -0.38 * PI + (i / 8) * 1.15 * PI;
          cTop.push(cam.xy(C(a) * 8.6, -26.2 + by, S(a) * 8.2));
          cBot.unshift(cam.xy(C(a) * 10.6, -22.2 + by, S(a) * 9.8));
        }
        f.shape(cTop.concat(cBot), { mat: 'vePorc', form: 'cyly', sep: 5, cast: 1.8, castA: 1.3, raw: 1 });
      });
      /* 3/4陶磁器オートマタ頭＋フリルボンネット＋黒目なし仮面妖光眼 */
      const hc = cam.xy(1.0 + p.hx, -32.2 + p.hy + by, 0);
      f.push().move(hc[0], hc[1]).turn(p.tilt);
      part('頭', () => {
        f.shape([[-7.0, -2.0], [-5.8, -7.0], [1.0, -8.4], [7.2, -6.2], [8.0, -0.5], [6.4, 5.0], [0.5, 6.4], [-5.4, 4.4]], { mat: 'vePorc', form: 'sphere', sep: 9, cast: 2.2, castA: 1.4, refl: RF });
        f.shape([[-2.4, -3.2], [4.2, -3.6], [7.6, -1.4], [7.0, 3.0], [1.8, 4.0], [-2.6, 2.2]], { mat: 'veCloak', lvl: 0, sep: 1.4 });
      });
      part('ボンネット', () => {
        f.shape([[-9.2, -3.5], [-8.0, -9.4], [-1.0, -11.2], [7.0, -9.6], [8.4, -4.5], [2.4, -6.2], [-5.2, -4.8]], { mat: 'veCloak', form: 'sphere', sep: 8, cast: 2.0, castA: 1.4, refl: RF });
        for (let i = 0; i < 4; i++) f.ell(-6.0 + i * 4.1, -6.6 - (i & 1) * 0.8, 2.0, 1.5, { mat: 'vePorc', form: 'sphere', sep: 2.5, bias: 0.2 });
      });
      part('目', () => {
        drawMechEye(f, 1.0, -0.2, p.eye, 'hollow', EK, hi, 0);
        drawMechEye(f, 5.8, -0.1, p.eye, 'hollow', EK, hi, 1);
      });
      f.pop();
      /* 手前側(+Z)袖腕＋立体真鍮鍵杖 */
      const a = p.arm, hx3 = [8 + (a > 0 ? a * 11 : a * 3), -19.5 + by + (a < 0 ? a * 8 : -a * 2), 9.5];
      part('手前腕', () => {
        cam.tube(f, [[0, -25.5 + by, 7.5, 2.4], [5 + a * 3, -21.5 + by, 9.0, 2.0], [hx3[0], hx3[1], hx3[2], 1.8]], { mat: 'veCloak', sep: 8, cast: 2.2, castA: 1.4, refl: RF });
        const hp = cam.xy(hx3[0], hx3[1], hx3[2]);
        f.ell(hp[0], hp[1], 2.0, 1.9, { mat: 'vePorc', lvl: 5, sep: 2 });
      });
      part('鍵杖', () => {
        const hp = cam.xy(hx3[0], hx3[1], hx3[2]);
        const kx = hp[0] + 13 + max(0, a) * 5, ky = hp[1] - 4 + (a < 0 ? a * 5 : 0);
        f.tube([[hp[0] - 3, hp[1] + 1.5, 1.3], [kx, ky, 1.2]], { mat: 'veBrass', sep: 7, bias: 0.25 });
        f.ell(hp[0] - 4, hp[1] + 2.5, 2.7, 2.7, { mat: 'veBrass', form: 'sphere', sep: 4 });
        f.ell(hp[0] - 4, hp[1] + 2.5, 1.0, 1.0, { mat: 'veCloak', lvl: 0, sep: 0 });
        f.rect(kx - 4.4, ky, 1.8, 4.2, { mat: 'veBrass', lvl: 5, sep: 1 });
        f.rect(kx - 1.5, ky - 0.6, 1.8, 4.8, { mat: 'veBrass', lvl: 6, sep: 1 });
      });
      /* 3/4立体琥珀ランタン */
      part('吊り灯', () => {
        const l0 = lp3[0] + sw * 0.4, l1 = lp3[1], l2 = lp3[2];
        cam.box(f, l0 - 2.6, l1, l2 - 2.6, l0 + 2.6, l1 + 6.2, l2 + 2.6, { mat: 'veEye', lvl: p.glow > 0.3 ? 7 : 5, sep: 4 });
        cam.box(f, l0 - 3.3, l1 - 1.5, l2 - 3.3, l0 + 3.3, l1 + 0.3, l2 + 3.3, { mat: 'veBrass', sep: 2, bias: 0.2 });
        cam.box(f, l0 - 3.0, l1 + 6.0, l2 - 3.0, l0 + 3.0, l1 + 7.4, l2 + 3.0, { mat: 'veBrass', sep: 2, bias: 0.1 });
      });
      part.go(); f.pop();
    }
    const anims = mkBossAnims(base, {
      idle: t => ({ arm: S(t) * 0.12 }),
      walk: t => ({ tilt: 0.08 + C(t) * 0.03, arm: 0.15 }),
      atkKeys: [
        { t: 0 },
        { t: 250, e: 'o', p: { x: -2.5, tilt: -0.10, arm: -0.8, glow: 0.6, lag: 1.0 } },
        { t: 470, e: 'io', p: { x: -3.5, tilt: -0.13, br: 1.0, arm: -1.0, glow: 1.0, eye: 3, lag: 2.0 } },
        { t: 590, e: 'i', p: { x: 4.5, hx: 3.0, tilt: 0.12, arm: 1.0, glow: 1.0, eye: 3, lag: 2.9 } },
        { t: 740, e: 'o', p: { x: 5.2, hx: 3.5, tilt: 0.14, arm: 1.05, glow: 0.85, lag: 3.6 } },
        { t: 960, e: 'io', p: { x: 1.8, tilt: 0.04, arm: 0.35, glow: 0.3, eye: 0, lag: 4.8 } },
        { t: 1260, e: 'io', p: Object.assign({}, base, { lag: P2 }) }
      ]
    });
    SL.chars.veruda = { w: 108, h: 80, ox: 50, oy: 66, draw, base, step: 22, anims };
    BODY.veruda = [36, 49]; KIT.veruda = { c: 'V', s: [48, 10, 0], blow: [590, 40, -22], tall: 49 };
  })();

  /* ============================================================================
     B5. 拾い主ユラナギ（3/4斜め前 群青機械怪鳥×広翼展開×碧胸窓×スリット眼・専用15色 yur）
     ============================================================================ */
  (() => {
    const Z = { 奥翼: 10, 奥脚: 20, 胴: 30, 胸窓: 42, 手前脚: 52, 頭: 62, 嘴: 70, 目: 78, 手前翼: 84, 拾い物: 90 };
    const EK = mkEyeKey(['yuPlume'], ['yuGold', 3], ['yuEye', 4], ['yuEye']);
    const RF = ['yuRefl', -0.42, 3];
    const cam = SL.cam3(-0.68, -0.22, 0, -2.0);
    const base = { x: 0, y: 0, hx: 0, hy: 0, br: 0, tilt: 0, wing: 0, claw: 0, lag: 0, w: 0, v: 0, eye: 0 };
    function draw(f, p) {
      p = Object.assign({}, base, p); const hi = f.scl() > 1.5, part = SL.stack(f, Z);
      f.grain = 0.68; f.soft = 1;
      f.push().move(56 + p.x, 66);
      const by = -2.2 + p.y + S(p.lag) * 1.4, fl = S(p.lag * 2) * 3.5 + p.wing * 7.2;
      /* 3D空間上で左右(-Z奥翼 / +Z手前翼)へ大きく羽ばたく4枚装甲翼 */
      const drawWing3D = (side, back) => {
        const mat = back ? 'yuBack' : 'yuPlume';
        for (let i = 0; i < 4; i++) {
          const baseZ = side * 6.5, tipZ = side * (19 + i * 5.2), tipX = -5 - i * 2.5 + (back ? 6 : -3);
          const by0 = -25 + by + i * 2.0, ty = -35 + by + i * 3.6 - fl * (0.45 + i * 0.16);
          cam.face(f, [[-1, by0, baseZ], [tipX, ty, tipZ], [tipX - 2, ty + 4.5, tipZ + side * 2.5], [tipX + 2, ty + 9.2, tipZ - side * 2.0], [-1, by0 + 5.0, baseZ]], { mat, form: 'cyly', sep: 7, cast: back ? 0 : 2.0, castA: 1.3, refl: RF, bias: back ? -0.32 : (i & 1 ? 0.18 : -0.08) });
        }
      };
      part('奥翼', () => drawWing3D(-1, 1));
      const mkTalon = (pt, mat) => {
        for (const d of [-1, 0, 1]) f.line([pt, [pt[0] + d * 3.0 + 1.6, pt[1] + 3.2]], { mat, lvl: 5, w: 1.3 });
      };
      part('奥脚', () => {
        const p3 = [[1, -12 + by, -5.0, 2.0], [3, -6.5 + by, -5.2, 1.6], [4, -3.2 + by * 0.4, -5.0, 1.3]];
        cam.tube(f, p3, { mat: 'yuBack', sep: 7, bias: -0.3 });
        mkTalon(cam.xy(p3[2][0], p3[2][1], p3[2][2]), 'yuGold');
      });
      part('胴', () => {
        const c = cam.xy(0, -19.5 + by, 0);
        f.shape([[c[0] - 9.2, c[1] - 9.5], [c[0] - 10.2, c[1] + 2.5], [c[0] - 3.5, c[1] + 10.5], [c[0] + 5.2, c[1] + 10.5], [c[0] + 10.4, c[1] + 2.5], [c[0] + 9.4, c[1] - 9.5], [c[0], c[1] - 12.2]], { mat: 'yuPlume', form: 'sphere', sep: 9, cast: 2.2, castA: 1.4, refl: RF });
      });
      part('胸窓', () => {
        const w0 = cam.xy(7.8, -19.2 + by, 0.5);
        f.ell(w0[0], w0[1], 5.0, 6.2, { mat: 'yuGold', form: 'sphere', sep: 4 });
        f.ell(w0[0] + 0.3, w0[1], 3.5, 4.6, { mat: 'yuGlass', lvl: 3, sep: 0 });
        f.ell(w0[0] - 0.8, w0[1] - 1.8, 1.2, 1.7, { mat: 'yuEye', lvl: 6, sep: 0 });
        f.ell(w0[0] + 1.0, w0[1] + 1.0, 1.4, 1.4, { mat: 'yuRefl', lvl: 4, sep: 0 });
      });
      part('手前脚', () => {
        const k = p.claw;
        const p3 = [[1, -12 + by, 5.2, 2.2], [3 + k * 14, -6 + by - k * 3, 6.2, 1.8], [6 + k * 21, -2.6 + by * 0.4 - k * 5, 6.8, 1.5]];
        cam.tube(f, p3, { mat: 'yuPlume', sep: 8, cast: 1.8, castA: 1.3, refl: RF });
        mkTalon(cam.xy(p3[2][0], p3[2][1], p3[2][2]), 'yuGold');
      });
      /* 3/4斜め前フクロウ怪鳥頭＋冠羽＋立体真鍮嘴＋黒目なし蒼白スリット眼 */
      const hc = cam.xy(2.0 + p.hx, -32.2 + p.hy + by, 0);
      f.push().move(hc[0], hc[1]).turn(p.tilt);
      part('頭', () => {
        f.shape([[-8.2, -1], [-6.2, -7.2], [1, -8.8], [8.2, -6.4], [9.4, -0.5], [7.2, 5.0], [0, 6.2], [-6.8, 4.0]], { mat: 'yuPlume', form: 'sphere', sep: 9, cast: 2.2, castA: 1.4, refl: RF });
        for (let i = 0; i < 3; i++) f.shape([[-5 + i * 3.5, -7.2], [-11 + i * 4.2, -12.4 + i * 1.0], [-1 + i * 3.5, -8.2]], { mat: i & 1 ? 'yuGold' : 'yuPlume', sep: 5 });
        f.shape([[-2.0, -3.6], [8.5, -3.0], [7.8, 2.4], [-1.8, 2.2]], { mat: 'yuBack', lvl: 0, sep: 1.4 });
      });
      part('嘴', () => {
        f.shape([[7.5, -1.6], [15.8, 0.8], [13.5, 4.4], [7.2, 2.6]], { mat: 'yuGold', form: 'cyly', sep: 7, cast: 1.5, castA: 1.2 });
      });
      part('目', () => {
        drawMechEye(f, 1.4, -0.6, p.eye, 'slit', EK, hi, 0);
        drawMechEye(f, 7.0, -0.4, p.eye, 'slit', EK, hi, 1);
      });
      f.pop();
      part('手前翼', () => drawWing3D(1, 0));
      part('拾い物', () => {
        const y0 = -24 + by - fl * 0.45;
        const t1 = cam.xy(-6, y0, 18), t2 = cam.xy(-8, y0 + 3.5, 24), t3 = cam.xy(-10, y0 + 6.5, 29);
        f.ell(t1[0], t1[1], 2.2, 2.2, { mat: 'yuGold', lvl: 6, sep: 2 });
        f.ell(t2[0], t2[1], 1.9, 1.7, { mat: 'yuRefl', lvl: 5, sep: 2 });
        f.ell(t3[0], t3[1], 1.7, 2.1, { mat: 'yuGlass', lvl: 5, sep: 2 });
      });
      part.go(); f.pop();
    }
    const anims = mkBossAnims(base, {
      idle: t => ({ wing: S(t) * 0.15 }),
      walk: t => ({ tilt: 0.10, wing: S(t * 2) * 0.4 }),
      atkKeys: [
        { t: 0 },
        { t: 240, e: 'o', p: { x: -3.5, y: -3.0, tilt: -0.14, wing: 0.9, lag: 1.0 } },
        { t: 460, e: 'io', p: { x: -4.8, y: -4.2, tilt: -0.18, wing: 1.1, eye: 3, lag: 2.0 } },
        { t: 580, e: 'i', p: { x: 6.5, y: 2.0, hx: 3.2, tilt: 0.16, wing: -0.8, claw: 1.0, eye: 3, lag: 2.9 } },
        { t: 740, e: 'o', p: { x: 7.5, y: 2.5, hx: 3.6, tilt: 0.18, wing: -0.9, claw: 1.0, lag: 3.6 } },
        { t: 960, e: 'io', p: { x: 2.5, y: 0.5, tilt: 0.05, wing: -0.2, claw: 0.3, eye: 0, lag: 4.8 } },
        { t: 1260, e: 'io', p: Object.assign({}, base, { lag: P2 }) }
      ]
    });
    SL.chars.yuranagi = { w: 118, h: 82, ox: 56, oy: 66, draw, base, step: 24, anims };
    BODY.yuranagi = [44, 48]; KIT.yuranagi = { c: 'V', s: [54, 10, 2], blow: [580, 44, -20], tall: 48 };
  })();

  /* ============================================================================
     B6. 止まらずのガンテツ（3/4斜め前 重装甲蒸気機関竜・台枠＋独立3連車輪＋V字排障器＋双灯ヘッドライト眼・専用15色 gan）
     ============================================================================ */
  (() => {
    /* 車輪を x=-19,-8.5,+2 に寄せて排障器(x=10.5..26)と完全分離、台枠で全車体を一体接合 */
    const Z = { 奥車輪: 10, 煙: 16, 台枠: 22, 運転室: 28, ボイラー: 38, 煙突: 46, 排障器: 54, 顔面: 66, 目: 74, 手前車輪: 80, ロッド: 86 };
    const EK = mkEyeKey(['gaIron'], ['gaBrass', 3], ['gaFire', 4], ['gaFire']);
    const RF = ['gaRefl', -0.42, 3];
    const cam = SL.cam3(-0.56, -0.22, 0, -3.2);
    const base = { x: 0, y: 0, hx: 0, hy: 0, br: 0, tilt: 0, jaw: 0, w: 0, v: 0, lag: 0, eye: 0, puff: 0 };
    function draw(f, p) {
      p = Object.assign({}, base, p); const hi = f.scl() > 1.5, part = SL.stack(f, Z);
      f.grain = 0.7; f.soft = 1;
      f.push().move(58 + p.x, 64);
      const by = p.y, w = p.w;
      const wheel3D = (wx, wz, r, back) => {
        const c = cam.xy(wx, -r, wz), rx = r * 0.84, ry = r;
        f.ell(c[0], c[1], rx, ry, { mat: back ? 'gaBack' : 'gaRed', form: 'sphere', sep: 8, cast: back ? 0 : 1.5, castA: 1.2 });
        f.ell(c[0], c[1], rx * 0.56, ry * 0.56, { mat: back ? 'gaBack' : 'gaIron', form: 'sphere', sep: 1.4 });
        f.ell(c[0], c[1], rx * 0.22, ry * 0.22, { mat: 'gaBrass', lvl: 6, sep: 0 });
        for (let i = 0; i < 4; i++) {
          const a = w + i * PI / 2;
          f.line([c, [c[0] + C(a) * rx * 0.8, c[1] + S(a) * ry * 0.8]], { mat: 'gaBrass', lvl: 4, w: 1 });
        }
      };
      part('奥車輪', () => { wheel3D(-19, -8.8, 5.4, 1); wheel3D(-8.5, -8.8, 5.4, 1); wheel3D(2.0, -8.8, 5.4, 1); });
      f.push().move(0, by).turn(p.tilt, 0, -6);
      part('煙', () => {
        const n = p.puff > 0.2 ? 4 : 3;
        const st = cam.xy(7.5, -39.2, 0);
        for (let i = 0; i < n; i++) {
          const u = ((p.lag / P2) * 1.4 + i / n) % 1;
          f.ell(st[0] - u * (13 + p.puff * 8), st[1] - u * 5.2, 2.0 + u * 2.5, 1.6 + u * 1.8, { mat: 'gaIron', lvl: 6 - Math.round(u * 2), sep: 3, bias: 0.2 });
        }
      });
      /* 黒鉄の連結台枠（ランニングボード：車輪・ボイラー・排障器を貫く背骨） */
      part('台枠', () => {
        cam.box(f, -24.5, -11.8, -9.8, 12.5, -8.2, 9.8, { mat: 'gaIron', sep: 7, bias: -0.2, refl: RF });
      });
      part('運転室', () => {
        cam.box(f, -24.5, -33.5, -9.5, -10.5, -10.8, 9.5, { mat: 'gaIron', sep: 9, cast: 2.2, castA: 1.4, refl: RF, tex: plateTex(5, -0.7) });
        cam.box(f, -26.2, -37.8, -10.6, -9.0, -33.2, 10.6, { mat: 'gaRed', sep: 7, cast: 1.8, castA: 1.3 });
        cam.face(f, [[-22.0, -30.5, 9.7], [-13.2, -30.5, 9.7], [-13.2, -22.5, 9.7], [-22.0, -22.5, 9.7]], { mat: 'gaFire', lvl: 5, sep: 1.6 });
        cam.line(f, [[-20.6, -29.0, 9.8], [-14.6, -29.0, 9.8]], { mat: 'gaFire', lvl: 7, w: 1 });
      });
      part('ボイラー', () => {
        const sq = 1 + p.br * 0.024, R = 9.6;
        const bTop = cam.xy(-11, -21 - R * sq, 0), fTop = cam.xy(14, -21 - R * sq, 0);
        const fBot = cam.xy(14, -21 + R, 0), bBot = cam.xy(-11, -21 + R, 0);
        const fMid = cam.xy(14, -21, R), bMid = cam.xy(-11, -21, R);
        f.shape([bTop, fTop, [fMid[0] + 4.5, fMid[1]], fBot, bBot, [bMid[0] - 2.5, bMid[1]]], { mat: 'gaIron', form: 'cyly', sep: 9, cast: 2.4, castA: 1.5, refl: RF, tex: plateTex(6, -0.75) });
        for (const bx of [-4.5, 4.5]) {
          const arcA = [], arcB = [];
          for (let i = 0; i <= 8; i++) {
            const a = -PI * 0.45 + (i / 8) * PI * 0.92;
            arcA.push(cam.xy(bx - 1.1, -21 + S(a) * R * sq, C(a) * R));
            arcB.unshift(cam.xy(bx + 1.1, -21 + S(a) * R * sq, C(a) * R));
          }
          f.shape(arcA.concat(arcB), { mat: 'gaBrass', form: 'cyly', sep: 1.8, bias: 0.25, raw: 1 });
        }
        const dm = cam.xy(-3.0, -32.0 * sq, 0);
        f.ell(dm[0], dm[1], 4.2, 3.2, { mat: 'gaBrass', form: 'sphere', sep: 7, cast: 1.6, castA: 1.2 });
        rivetLine(f, [cam.xy(-8, -28, 7), cam.xy(0, -28, 7), cam.xy(9, -28, 7)], 'gaBrass', hi);
      });
      part('煙突', () => {
        cam.tube(f, [[7.5, -30.5, 0, 2.7], [7.8, -39.0, 0, 3.4]], { mat: 'gaIron', sep: 8, cast: 1.8, castA: 1.3, refl: RF });
        const rim = cam.xy(7.8, -39.8, 0);
        f.ell(rim[0], rim[1], 4.5, 1.7, { mat: 'gaBrass', form: 'sphere', sep: 4, bias: 0.25 });
      });
      /* 前輪(x<=7.6)より完全に前方に位置するV字くさび排障器（一切干渉せずスッキリ接続！） */
      part('排障器', () => {
        const lg = p.jaw * 3.0;
        const tip = [26.8 + lg, -0.4, 0], topTip = [20.2 + lg * 0.5, -10.8, 0];
        cam.face(f, [[11.0, -10.8, -9.2], topTip, tip, [11.0, -0.4, -9.2]], { mat: 'gaRed', form: 'cylx', sep: 8, bias: -0.28, refl: RF });
        cam.face(f, [[11.0, -10.8, 9.2], topTip, tip, [11.0, -0.4, 9.2]], { mat: 'gaRed', form: 'cylx', sep: 9, cast: 2.0, castA: 1.4, bias: 0.18, refl: RF });
        /* 上面バンパー桁 */
        cam.face(f, [[11.0, -10.8, -9.2], [11.0, -10.8, 9.2], topTip], { mat: 'gaIron', form: 'flat', sep: 4, bias: 0.25 });
        for (let i = 1; i <= 3; i++) {
          const u = i / 4;
          cam.line(f, [[11.0 + (topTip[0] - 11.0) * u, -10.4, 9.2 * (1 - u)], [11.0 + (tip[0] - 11.0) * u, -0.8, 9.2 * (1 - u)]], { mat: 'gaIron', lvl: 1, w: 1 });
        }
      });
      part('顔面', () => {
        const fc = cam.xy(14.8, -20.8, 0), rx = 7.4, ry = 10.0;
        f.ell(fc[0], fc[1], rx + 2.0, ry + 0.6, { mat: 'gaIron', form: 'sphere', sep: 9, cast: 2.2, castA: 1.5, refl: RF });
        f.ell(fc[0] + 1.2, fc[1], rx, ry * 0.84, { mat: 'gaBrass', form: 'sphere', sep: 2.2, bias: 0.22 });
        f.ell(fc[0] + 1.8, fc[1], rx * 0.78, ry * 0.68, { mat: 'gaIron', lvl: 0, sep: 0 });
        const j = p.jaw * 2.4;
        cam.face(f, [[16.4, -18.2, 4.6], [16.4, -18.2, -4.6], [16.4, -14.2 + j, -4.0], [16.4, -14.2 + j, 4.0]], { mat: 'gaFire', lvl: 5 + Math.round(p.jaw * 2), sep: 1 });
        for (let i = -1; i <= 1; i++) cam.line(f, [[16.6, -18.2, i * 2.2], [16.6, -14.2 + j, i * 2.0]], { mat: 'gaIron', lvl: 1, w: 1 });
      });
      part('目', () => {
        const eN = cam.xy(16.6, -23.4, 3.6), eF = cam.xy(16.6, -23.4, -3.6);
        drawMechEye(f, eN[0], eN[1], p.eye, 'furnace', EK, hi, 0);
        drawMechEye(f, eF[0], eF[1], p.eye, 'furnace', EK, hi, 1);
      });
      f.pop();
      /* 手前3連駆動輪（全輪が台枠下に収まり排障器と干渉ゼロ！）＋往復連結ピストンロッド */
      part('手前車輪', () => { wheel3D(-19, 9.2, 5.6, 0); wheel3D(-8.5, 9.2, 5.6, 0); wheel3D(2.0, 9.2, 5.6, 0); });
      part('ロッド', () => {
        const rx = C(w) * 2.4, ry = S(w) * 2.4;
        cam.line(f, [[-19 + rx, -5.6 + ry, 10.6], [2.0 + rx, -5.6 + ry, 10.6]], { mat: 'gaBrass', lvl: 6, w: 2.0 });
      });
      part.go(); f.pop();
    }
    const anims = mkBossAnims(base, {
      idle: t => ({ y: S(t * 2) * 0.5, jaw: max(0, S(t)) * 0.2 }),
      walk: t => ({ y: S(t * 2) * 0.8, puff: 0.4 }),
      atkKeys: [
        { t: 0 },
        { t: 260, e: 'o', p: { x: -4.5, tilt: -0.06, jaw: 0.35, puff: 0.8, w: -0.8, lag: 1.0 } },
        { t: 480, e: 'io', p: { x: -6.0, tilt: -0.08, br: 1.2, jaw: 0.7, puff: 1.0, eye: 3, w: -1.4, lag: 2.0 } },
        { t: 600, e: 'i', p: { x: 8.5, tilt: 0.07, br: -0.8, jaw: 1.0, puff: 1.0, eye: 3, w: 3.4, lag: 2.9 } },
        { t: 760, e: 'o', p: { x: 10.0, tilt: 0.08, jaw: 0.9, puff: 0.8, w: 4.8, lag: 3.6 } },
        { t: 980, e: 'io', p: { x: 3.5, tilt: 0.02, jaw: 0.25, puff: 0.3, eye: 0, w: 5.8, lag: 4.8 } },
        { t: 1260, e: 'io', p: Object.assign({}, base, { w: P2, lag: P2 }) }
      ]
    });
    SL.chars.gantetsu = { w: 126, h: 76, ox: 58, oy: 64, draw, base, step: 24, anims };
    BODY.gantetsu = [52, 46]; KIT.gantetsu = { c: 'R', s: [64, 13, 0], blow: [600, 48, -18], tall: 46 };
  })();

  /* ============================================================================
     B7. 積算のセキカン（3/4斜め前 重機クレーン機関竜・左右立体履帯＋3面胴＋両目スリット竜頭・専用15色 sek）
     ============================================================================ */
  (() => {
    const Z = { 奥履帯: 10, 尾: 16, 重機胴: 28, 操縦室: 38, 手前履帯: 46, クレーン首: 54, 吊り鉤: 62, 顎: 68, 竜頭: 76, 目: 84, 前腕: 90 };
    const EK = mkEyeKey(['skIron'], ['skYel', 2], ['skRed', 4], ['skEye']);
    const RF = ['skRefl', -0.42, 3];
    const cam = SL.cam3(-0.56, -0.22, 0, -2.8);
    const base = { x: 0, y: 0, hx: 0, hy: 0, br: 0, tilt: 0, jaw: 0, arm: 0, w: 0, v: 0, lag: 0, eye: 0 };
    function draw(f, p) {
      p = Object.assign({}, base, p); const hi = f.scl() > 1.5, part = SL.stack(f, Z);
      f.grain = 0.7; f.soft = 1;
      f.push().move(58 + p.x, 66);
      const by = p.y, a = p.arm, sw = S(p.lag);
      const drawTrack3D = (tz, back) => {
        const m = back ? 'skBack' : 'skIron';
        cam.box(f, -19, -9.8, tz - 2.6, 12.5, -0.2, tz + 2.6, { mat: m, sep: 9, cast: back ? 0 : 1.5, castA: 1.2, refl: RF, bias: back ? -0.35 : 0 });
        if (!back) {
          for (let i = 0; i < 4; i++) {
            const wc = cam.xy(-15 + i * 8.8, -5.0, tz + 2.8);
            f.ell(wc[0], wc[1], 2.6, 3.0, { mat: 'skYel', form: 'sphere', sep: 2, bias: -0.15 });
          }
          for (let i = 0; i < 6; i++) {
            const lx = -18 + (((i * 5.2 + p.w * 2.5) % 30) + 30) % 30;
            const b1 = cam.xy(lx, -0.8, tz + 2.7), t1 = cam.xy(lx, -9.6, tz + 2.7);
            f.dot(b1[0], b1[1], { mat: 'skYel', lvl: 6, lock: 1 });
            f.dot(t1[0], t1[1], { mat: 'skYel', lvl: 6, lock: 1 });
          }
        }
      };
      part('奥履帯', () => drawTrack3D(-8.2, 1));
      part('尾', () => {
        cam.tube(f, [[-17, -13 + by, -1.5, 2.7], [-26, -15 + by + sw, -3.5, 2.1], [-34, -24 + by + sw * 1.5, -4.0, 1.5]], { mat: 'skBack', sep: 8, refl: RF, tex: (X, Y, u) => ((u * 8) % 1 < 0.35 ? -1.4 : 0) });
        const tip = cam.xy(-34, -24 + by + sw * 1.5, -4.0);
        f.shape([[tip[0] - 2, tip[1] - 1], [tip[0], tip[1] - 7.5], [tip[0] + 4, tip[1] + 0.5]], { mat: 'skIron', sep: 6 });
      });
      /* 3/4立体安全山吹重機胴（低重心3面箱＋警戒斜線＋後部機関室で首の伸びやかさを引き立てる） */
      part('重機胴', () => {
        cam.box(f, -18.5, -21.5 + by, -8.8, 9.5, -9.8 + by, 8.8, { mat: 'skYel', sep: 9, cast: 2.2, castA: 1.4, refl: RF, tex: plateTex(6, -0.65) });
        for (let i = 0; i < 5; i++) {
          const sx = -16.5 + i * 5.0;
          cam.face(f, [[sx, -10.2 + by, 9.0], [sx + 2.2, -13.2 + by, 9.0], [sx + 4.0, -13.2 + by, 9.0], [sx + 1.8, -10.2 + by, 9.0]], { mat: 'skIron', lvl: 1, sep: 0 });
        }
        cam.box(f, -22.5, -26.8 + by, -7.2, -11.5, -18.0 + by, 7.2, { mat: 'skIron', sep: 7, bias: -0.15 });
        cam.line(f, [[-21.2, -24.0 + by, 7.4], [-13.0, -24.0 + by, 7.4]], { mat: 'skRed', lvl: 4, w: 1.4 });
      });
      part('操縦室', () => {
        cam.face(f, [[-4.5, -20.2 + by, 9.1], [5.5, -20.2 + by, 9.1], [6.5, -14.2 + by, 9.1], [-4.5, -14.2 + by, 9.1]], { mat: 'skEye', lvl: 4, sep: 2.5 });
        cam.face(f, [[9.7, -20.2 + by, 5.8], [9.7, -20.2 + by, -5.8], [9.7, -14.2 + by, -5.8], [9.7, -14.2 + by, 5.8]], { mat: 'skEye', lvl: 3, sep: 2.5 });
        cam.line(f, [[-2.5, -15.5 + by, 9.2], [2.0, -19.0 + by, 9.2]], { mat: 'skEye', lvl: 7, w: 1.1 });
      });
      part('手前履帯', () => drawTrack3D(8.2, 0));
      /* 伸びやかなS字トラスクレーン首＋視認性抜群の吊り鉤フック */
      const nx = 13.5 + p.hx + (a > 0 ? a * 8.5 : a * 5.5), ny = -38.0 + p.hy + by + (a > 0 ? a * 11 : a * 4);
      part('クレーン首', () => {
        cam.tube(f, [[-6.5, -21.0 + by, 0, 3.5], [-3.0 + a * 2.5, -31.5 + by + a * 5.5, 0, 3.0], [nx - 4.0, ny + 2.0, 0, 2.6]], { mat: 'skYel', sep: 9, cast: 2.2, castA: 1.4, refl: RF, tex: (X, Y, u) => ((u * 10) % 1 < 0.45 ? -1.5 : 0.4) });
        for (let i = 0; i < 3; i++) {
          const sp = cam.xy(-6.0 + i * 2.4, -24.5 - i * 3.4 + by, 0);
          f.shape([[sp[0], sp[1]], [sp[0] - 5, sp[1] - 3.5], [sp[0] + 3.5, sp[1] - 2.5]], { mat: 'skIron', sep: 5 });
        }
      });
      part('吊り鉤', () => {
        const baseH = cam.xy(nx + 4.0, ny + 4.5, 2.0), fTip = cam.xy(nx + 5.5 + sw * 2.2, ny + 15.8 - max(0, a) * 3, 2.5);
        f.line([baseH, fTip], { mat: 'skIron', lvl: 6, w: 1.2 });
        f.tube([[fTip[0], fTip[1], 1.3], [fTip[0] + 3.2, fTip[1] + 2.4, 1.4], [fTip[0] + 0.6, fTip[1] + 5.0, 1.3], [fTip[0] - 2.2, fTip[1] + 3.0, 1.0]], { mat: 'skYel', sep: 6, bias: 0.35 });
      });
      /* 3/4斜め前を睨む重機竜頭（両角＋両目スリット眼・黒目ゼロ！） */
      const hp = cam.xy(nx, ny, 0);
      f.push().move(hp[0], hp[1]).turn(p.tilt + a * 0.26);
      const j = p.jaw * 3.6;
      part('顎', () => {
        f.shape([[-0.5, 3.5 + j * 0.2], [14.5, 3.8 + j * 0.3], [13.0, 7.0 + j], [1.2, 6.8 + j * 0.4]], { mat: 'skIron', form: 'cyly', sep: 7, refl: RF });
        for (let i = 0; i < 3; i++) f.shape([[3.8 + i * 3.4, 3.6], [6.0 + i * 3.4, 3.6], [4.9 + i * 3.4, 6.2]], { mat: 'skYel', lvl: 7, sep: 1, raw: 1 });
      });
      part('竜頭', () => {
        f.tube([[3.5, -4.0, 1.4], [-1.5, -8.5, 1.1], [-7.5, -9.8, 0.6]], { mat: 'skBack', sep: 6 });
        f.shape([[-6.2, -4.5], [3.8, -6.2], [14.5, -2.0], [18.0, 1.4], [16.0, 4.4], [2.5, 4.5], [-5.8, 3.5]], { mat: 'skYel', form: 'cyly', sep: 9, cast: 2.2, castA: 1.4, refl: RF });
        f.tube([[-1.0, -3.5, 1.7], [-8.0, -7.2, 1.3], [-14.0, -6.4, 0.75]], { mat: 'skIron', sep: 7 });
        f.shape([[1.2, -3.6], [13.5, -1.8], [12.8, 1.8], [1.6, 1.4]], { mat: 'skIron', lvl: 0, sep: 1.4 });
      });
      part('目', () => {
        drawMechEye(f, 4.8, -1.0, p.eye, 'slit', EK, hi, 0);
        drawMechEye(f, 11.0, -0.6, p.eye, 'slit', EK, hi, 1);
      });
      f.pop();
      /* 手前側(+Z)から伸びる油圧3本爪前腕 */
      part('前腕', () => {
        const px = 19 + max(0, a) * 10 - (a < 0 ? -a * 4 : 0), py = -11 + by - (a < 0 ? -a * 5.5 : 0);
        cam.tube(f, [[6, -15 + by, 9.0, 2.5], [14 + max(0, a) * 5, -17 + by - (a < 0 ? -a * 4 : 0), 10.5, 2.1], [px, py, 11.2, 1.9]], { mat: 'skIron', sep: 8, cast: 2.0, castA: 1.4, refl: RF });
        for (const d of [-1, 0, 1]) cam.tube(f, [[px, py, 11.2 + d * 1.4, 1.3], [px + 5.2, py + d * 2.6, 11.5 + d * 1.8, 0.75]], { mat: 'skRed', sep: 5 });
      });
      part.go(); f.pop();
    }
    const anims = mkBossAnims(base, {
      idle: t => ({ arm: S(t) * 0.08, jaw: max(0, S(t - 0.8)) * 0.2 }),
      walk: t => ({ y: S(t * 2) * 0.6 }),
      atkKeys: [
        { t: 0 },
        { t: 250, e: 'o', p: { x: -3.0, tilt: -0.10, arm: -0.75, jaw: 0.3, lag: 1.0 } },
        { t: 470, e: 'io', p: { x: -4.2, tilt: -0.14, br: 1.0, arm: -1.0, jaw: 0.8, eye: 3, lag: 2.0 } },
        { t: 590, e: 'i', p: { x: 5.5, hx: 3.5, tilt: 0.14, arm: 1.0, jaw: 1.0, eye: 3, lag: 2.9 } },
        { t: 740, e: 'o', p: { x: 6.5, hx: 4.0, tilt: 0.16, arm: 1.05, jaw: 0.9, lag: 3.6 } },
        { t: 960, e: 'io', p: { x: 2.2, tilt: 0.04, arm: 0.35, jaw: 0.2, eye: 0, lag: 4.8 } },
        { t: 1260, e: 'io', p: Object.assign({}, base, { w: P2, lag: P2 }) }
      ]
    });
    SL.chars.sekkan = { w: 128, h: 80, ox: 58, oy: 66, draw, base, step: 22, anims };
    BODY.sekkan = [52, 47]; KIT.sekkan = { c: 'Y', s: [64, 13, -1], blow: [590, 48, -20], tall: 47 };
  })();

  /* ============================================================================
     B8. 環状のメグリ（3D奥行きS字カーブ連結電車龍・3面立体車両＋両目スリット竜頭・専用15色 meg）
     ============================================================================ */
  (() => {
    const Z = { 蛇腹背骨: 10, 尾鰭: 14, 車0: 20, 車1: 26, 車2: 32, 車3: 38, 車4: 44, 顎: 56, 竜頭: 66, 角髭: 74, 目: 82 };
    const EK = mkEyeKey(['mgBack'], ['mgJade', 2], ['mgEye', 4], ['mgEye']);
    const RF = ['mgRefl', -0.42, 3];
    const cam = SL.cam3(-0.54, -0.24, 0, 0.5);
    const base = { x: 0, y: 0, hx: 0, hy: 0, br: 0, tilt: 0, jaw: 0, lunge: 0, w: 0, v: 0, lag: 0, eye: 0 };
    const spineP = p => {
      const d = max(0, p.lunge), u = p.lunge < 0 ? -p.lunge : 0;
      const hx = 14 + d * 11 - u * 5.5 + p.hx, hy = -33 - u * 3 + d * 9.5 + p.hy + p.y;
      const raw = [
        [-34, -22, -13], [-29, -8.5, -10], [-18, -6.0, -3], [-6, -7.2, 6],
        [5, -10.0, 9], [10 + d * 3, -19, 5], [8 + d * 5 - u * 3, -27 + d * 5, 2], [hx - 4, hy + 2, 0]
      ];
      return {
        hx, hy,
        P: raw.map((q, i) => [q[0] + S(p.lag + i * 0.85) * (i < 3 ? 1.4 : 0.65), q[1] + C(p.lag * 1.5 + i * 0.9) * (i < 5 ? 0.65 : 0.85), q[2]])
      };
    };
    SL.bossGeom.meguri = { spineP };
    function draw(f, p) {
      p = Object.assign({}, base, p); const hi = f.scl() > 1.5, part = SL.stack(f, Z);
      f.grain = 0.68; f.soft = 1;
      f.push().move(58 + p.x, 64);
      const { hx, hy, P } = spineP(p), d = max(0, p.lunge), u = p.lunge < 0 ? -p.lunge : 0;
      part('蛇腹背骨', () => {
        cam.tube(f, P.map((q, i) => [q[0], q[1], q[2], 2.4 + S(i / 7 * PI) * 0.8]), { mat: 'mgBack', sep: 8, refl: RF, tex: (X, Y, q) => ((q * 20) % 1 < 0.42 ? -1.4 : 0.4) });
      });
      part('尾鰭', () => {
        const T = cam.xy(P[0][0], P[0][1], P[0][2]);
        f.shape([[T[0] + 2, T[1] + 2], [T[0] - 6, T[1] - 7], [T[0] + 1, T[1] - 5], [T[0] + 5, T[1] - 11], [T[0] + 4, T[1] + 1]], { mat: 'mgJade', form: 'cyly', sep: 7, refl: RF });
      });
      /* 5両の3面立体連結車両を3Dカメラ深度(depth)順で動的ソートして描画！ */
      const cars = [];
      for (let i = 0; i < 5; i++) {
        const A = P[i], B = P[i + 1], cx = (A[0] + B[0]) / 2, cy = (A[1] + B[1]) / 2, cz = (A[2] + B[2]) / 2;
        const proj = cam.p(cx, cy, cz);
        cars.push({ i, A, B, cx, cy, cz, depth: proj[2] });
      }
      cars.sort((a, b) => a.depth - b.depth);
      cars.forEach((c, rank) => {
        part('車' + c.i, () => {
          const i = c.i, cw = [4.5, 5.2, 5.6, 5.5, 5.2][i], ch = [3.4, 4.2, 4.8, 4.7, 4.3][i], cd = 4.2;
          const m = i < 2 ? 'mgBack' : 'mgHull';
          /* 屋根背びれ */
          cam.face(f, [[c.cx - 2.2, c.cy - ch, c.cz], [c.cx - 4.2, c.cy - ch - 4.0, c.cz], [c.cx + 2.2, c.cy - ch, c.cz]], { mat: 'mgJade', sep: 5, bias: 0.25 });
          /* 3面立体車両ボックス */
          cam.box(f, c.cx - cw, c.cy - ch, c.cz - cd, c.cx + cw, c.cy + ch, c.cz + cd, { mat: m, sep: 8, cast: 1.8, castA: 1.3, refl: RF });
          /* 側面(+Z)翡翠帯＆発光窓2枚 */
          cam.face(f, [[c.cx - cw, c.cy + ch * 0.2, c.cz + cd + 0.2], [c.cx + cw, c.cy + ch * 0.2, c.cz + cd + 0.2], [c.cx + cw, c.cy + ch * 0.62, c.cz + cd + 0.2], [c.cx - cw, c.cy + ch * 0.62, c.cz + cd + 0.2]], { mat: 'mgJade', lvl: i < 2 ? 3 : 4, sep: 0 });
          for (const qx of [-0.55, 0.12]) cam.face(f, [[c.cx + cw * qx, c.cy - ch * 0.55, c.cz + cd + 0.3], [c.cx + cw * qx + 3.0, c.cy - ch * 0.55, c.cz + cd + 0.3], [c.cx + cw * qx + 3.0, c.cy - ch * 0.05, c.cz + cd + 0.3], [c.cx + cw * qx, c.cy - ch * 0.05, c.cz + cd + 0.3]], { mat: 'mgEye', lvl: 5, sep: 0.8 });
        }, 20 + rank * 6);
      });
      /* 3/4斜め前 流線型電車竜頭＋パンタ真鍮角＆髭＋黒目なしツインスリット眼 */
      const hc = cam.xy(hx, hy, 0);
      f.push().move(hc[0], hc[1]).turn(p.tilt + d * 0.18 - u * 0.18);
      const j = p.jaw * 3.5;
      part('顎', () => {
        f.shape([[-2, 5.2], [14.5, 4.8 + j * 0.4], [12.5, 8.2 + j], [0, 8.5 + j * 0.4]], { mat: 'mgBack', form: 'cyly', sep: 7, refl: RF });
      });
      part('竜頭', () => {
        f.shape([[-8.5, -6.2], [3.5, -7.2], [13.5, -3.5], [19.2, 2.0], [17.6, 4.8], [-4.5, 5.8], [-9.2, 2.5]], { mat: 'mgHull', form: 'cyly', sep: 9, cast: 2.2, castA: 1.4, refl: RF });
        f.shape([[-8.5, 1.0], [18.2, 2.4], [17.6, 4.8], [-7.5, 4.2]], { mat: 'mgJade', lvl: 4, sep: 0 });
        f.shape([[0.8, -5.0], [12.2, -2.6], [12.8, 0.6], [1.2, -0.2]], { mat: 'mgBack', lvl: 0, sep: 1.4 });
        f.ell(16.2, 1.6, 1.5, 1.3, { mat: 'mgEye', lvl: 7, sep: 0 });
      });
      part('角髭', () => {
        f.tube([[0.5, -6.5, 1.3], [-4.2, -11.8, 1.0], [-9.5, -13.5, 0.55]], { mat: 'mgBrass', sep: 6 });
        f.tube([[-3.5, -5.8, 1.6], [-10.5, -10.5, 1.3], [-17.5, -9.5, 0.7]], { mat: 'mgBrass', sep: 7, bias: 0.25 });
        const ws = S(p.lag) * 2.0;
        f.tube([[13, 4.5, 0.9], [20, 7.2 + ws, 0.7], [25, 5.5 + ws * 1.4, 0.5]], { mat: 'mgBrass', sep: 5, bias: 0.3 });
      });
      part('目', () => {
        drawMechEye(f, 4.8, -2.2, p.eye, 'slit', EK, hi, 0);
        drawMechEye(f, 10.6, -1.5, p.eye, 'slit', EK, hi, 1);
      });
      f.pop();
      part.go(); f.pop();
    }
    const anims = mkBossAnims(base, {
      idle: t => ({ jaw: max(0, S(t - 0.8)) * 0.15 }),
      walk: t => ({ lag: t * 2, y: S(t * 2) * 0.8 }),
      atkKeys: [
        { t: 0 },
        { t: 240, e: 'o', p: { lunge: -0.75, tilt: -0.10, jaw: 0.35, lag: 1.0 } },
        { t: 460, e: 'io', p: { lunge: -1.0, tilt: -0.14, jaw: 0.8, eye: 3, lag: 2.0 } },
        { t: 580, e: 'i', p: { lunge: 1.0, tilt: 0.14, jaw: 1.0, eye: 3, lag: 2.9 } },
        { t: 740, e: 'o', p: { lunge: 1.05, tilt: 0.15, jaw: 0.9, lag: 3.6 } },
        { t: 960, e: 'io', p: { lunge: 0.35, tilt: 0.04, jaw: 0.25, eye: 0, lag: 4.8 } },
        { t: 1260, e: 'io', p: Object.assign({}, base, { lag: P2 }) }
      ]
    });
    SL.chars.meguri = { w: 128, h: 78, ox: 58, oy: 64, draw, base, step: 26, anims };
    BODY.meguri = [54, 45]; KIT.meguri = { c: 'G', s: [64, 12, 0], blow: [580, 48, -20], tall: 45 };
  })();

  /* ============================================================================
     B9. 綴じ目のホコロビ（3/4斜め前 白亜縫製翼竜・立体展開帆布翼＋両目スリット竜頭・専用15色 hok）
     ============================================================================ */
  (() => {
    const Z = { 奥翼: 10, 尾: 18, 奥脚: 26, 胴: 34, 手前脚: 42, 手前翼: 50, 首: 58, 顎: 64, 竜頭: 72, 角: 78, 目: 84, 糸鞭: 92 };
    const EK = mkEyeKey(['hkIron'], ['hkBone', 2], ['hkStitch', 4], ['hkEye']);
    const RF = ['hkRefl', -0.42, 3];
    const cam = SL.cam3(-0.62, -0.22, 0, -2.0);
    const base = { x: 0, y: 0, hx: 0, hy: 0, br: 0, tilt: 0, wing: 0, jaw: 0, lunge: 0, lag: 0, w: 0, v: 0, eye: 0, thread: 0 };
    function draw(f, p) {
      p = Object.assign({}, base, p); const hi = f.scl() > 1.5, part = SL.stack(f, Z);
      f.grain = 0.68; f.soft = 1;
      f.push().move(58 + p.x, 66);
      const by = -3.8 + p.y + S(p.lag) * 1.4, fl = S(p.lag * 2) * 3.4 + p.wing * 7.2;
      const d = max(0, p.lunge), u = p.lunge < 0 ? -p.lunge : 0;
      const drawWing3D = (s, back) => {
        const bx = -1, by0 = -23 + by, bz = s * 5.0;
        const T = [back ? 4 : -6, -37.5 + by - fl, s * 18], E = [back ? 8 : -12, -29 + by - fl * 1.25, s * 31];
        cam.face(f, [[bx, by0, bz], T, E, [back ? 5 : -9, -21 + by - fl * 0.75, s * 28], [back ? 2 : -5, -18 + by - fl * 0.4, s * 20], [bx, -14 + by, s * 12]], { mat: back ? 'hkBack' : 'hkBone', form: 'cyly', sep: 8, cast: back ? 0 : 2.2, castA: 1.4, refl: RF, tex: SL.tx.fold(6, 2, s) });
        cam.tube(f, [[bx, by0, bz, 1.4], [T[0], T[1], T[2], 1.3], [E[0], E[1], E[2], 0.95]], { mat: back ? 'hkBack' : 'hkIron', sep: 5, bias: back ? -0.3 : 0.2 });
        for (let i = 0; i < 3; i++) {
          const sp = cam.xy((bx + E[0]) * (0.32 + i * 0.18), -22 + by - i * 1.8 - fl * 0.5, s * (12 + i * 5.5));
          f.line([[sp[0] - 1.4, sp[1] - 1.4], [sp[0] + 1.4, sp[1] + 1.4]], { mat: 'hkStitch', lvl: i & 1 ? 5 : 3, w: 1 });
          f.line([[sp[0] + 1.4, sp[1] - 1.4], [sp[0] - 1.4, sp[1] + 1.4]], { mat: 'hkStitch', lvl: i & 1 ? 5 : 3, w: 1 });
        }
      };
      part('奥翼', () => drawWing3D(-1, 1));
      part('尾', () => {
        const sw = S(p.lag) * 2.0, t4 = [-25, -13 + by + sw, -3.5];
        cam.tube(f, [[-4, -12 + by, 0, 2.7], [-14, -7.5 + by, -1.5, 2.1], [-20, -8.5 + by + sw * 0.6, -2.5, 1.6], [t4[0], t4[1], t4[2], 1.1]], { mat: 'hkBone', sep: 8, refl: RF });
        const tp = cam.xy(t4[0], t4[1], t4[2]);
        f.line([tp, [tp[0] - 7.2, tp[1] - 5.0]], { mat: 'hkIron', lvl: 6, w: 1.4 });
        f.line([tp, [tp[0] - 6.8, tp[1] + 2.8]], { mat: 'hkIron', lvl: 5, w: 1.4 });
      });
      const drawLeg = (lz, back) => {
        const p3 = [[0, -12 + by, lz, 2.5], [2 + d * 4, -6 + by, lz, 2.0], [2 + d * 5, -1.5 + by * 0.4, lz, 1.7]];
        cam.tube(f, p3, { mat: back ? 'hkBack' : 'hkBone', sep: 8, bias: back ? -0.3 : 0.05 });
        const fp = cam.xy(p3[2][0], p3[2][1], p3[2][2]);
        for (const c of [-1, 0, 1]) f.line([fp, [fp[0] + 1.8 + c * 2.4, fp[1] + 2.4]], { mat: 'hkEye', lvl: 6, w: 1.5 });
      };
      part('奥脚', () => drawLeg(-4.5, 1));
      part('胴', () => {
        const c = cam.xy(0, -17.5 + by, 0);
        f.shape([[c[0] - 7.5, c[1] - 7.5], [c[0] - 8.5, c[1] + 3.5], [c[0] - 2, c[1] + 10.0], [c[0] + 5.5, c[1] + 7.0], [c[0] + 8.5, c[1] - 3.5], [c[0] + 4.5, c[1] - 10.5]], { mat: 'hkBone', form: 'sphere', sep: 9, cast: 2.2, castA: 1.4, refl: RF });
        cam.line(f, [[5.5, -24.5 + by, 2.0], [7.0, -16.5 + by, 2.4], [4.5, -9.5 + by, 2.0]], { mat: 'hkIron', lvl: 1, w: 1.2 });
        for (let i = 0; i < 4; i++) cam.line(f, [[4.5, -23.0 + i * 3.6 + by, 4.2], [6.5, -22.5 + i * 3.6 + by, -1.5]], { mat: 'hkStitch', lvl: i & 1 ? 5 : 3, w: 1 });
      });
      part('手前脚', () => drawLeg(4.5, 0));
      part('手前翼', () => drawWing3D(1, 0));
      /* S字首＋3/4斜め前針角竜頭（両目スリット眼・黒目なし！） */
      const hx3 = [12 + d * 8.5 - u * 4.5 + p.hx, -33.2 + by + d * 7.5 - u * 2 + p.hy, 0.5];
      part('首', () => {
        cam.tube(f, [[3, -24 + by, 0, 3.1], [7 - u * 3, -30 + by, 0.2, 2.6], [hx3[0] - 2, hx3[1] + 2, hx3[2], 2.4]], { mat: 'hkBone', sep: 8, cast: 1.8, castA: 1.3, refl: RF });
      });
      const hp = cam.xy(hx3[0], hx3[1], hx3[2]);
      f.push().move(hp[0], hp[1]).turn(p.tilt + d * 0.22 - u * 0.18);
      const j = p.jaw * 3.2;
      part('顎', () => {
        f.shape([[0, 3.5 + j * 0.2], [11.5, 4.2 + j * 0.4], [9.5, 6.8 + j], [1.0, 6.6 + j * 0.3]], { mat: 'hkBack', form: 'cyly', sep: 7 });
      });
      part('竜頭', () => {
        f.shape([[-5.0, -4.5], [3.5, -5.2], [12.0, -1.5], [16.0, 2.0], [13.2, 4.5], [-2.5, 4.0]], { mat: 'hkBone', form: 'cyly', sep: 9, cast: 2.0, castA: 1.4, refl: RF });
        f.shape([[1.0, -3.4], [11.5, -1.4], [10.8, 1.4], [1.6, 1.0]], { mat: 'hkIron', lvl: 0, sep: 1.3 });
      });
      part('角', () => {
        f.tube([[1.0, -3.8, 1.2], [-3.8, -8.5, 0.9], [-9.0, -10.2, 0.5]], { mat: 'hkEye', sep: 6 });
        f.tube([[-1.5, -3.2, 1.4], [-8.0, -6.2, 1.1], [-14.0, -5.0, 0.55]], { mat: 'hkEye', sep: 6, bias: 0.2 });
      });
      part('目', () => {
        drawMechEye(f, 4.4, -1.0, p.eye, 'slit', EK, hi, 0);
        drawMechEye(f, 9.6, -0.5, p.eye, 'slit', EK, hi, 1);
      });
      f.pop();
      part('糸鞭', () => {
        if (p.thread > 0.1) {
          for (let i = 0; i < 3; i++) {
            const tx = hp[0] + 16 + p.thread * 18, ty = hp[1] + 2 + (i - 1) * 7 + S(p.lag * 2 + i) * 2;
            f.line([[hp[0] + 14, hp[1] + 3], [hp[0] + 16 + p.thread * 9, hp[1] + 3 + (i - 1) * 3], [tx, ty]], { mat: 'hkStitch', lvl: [3, 5, 6][i], w: 1.3 });
          }
        }
      });
      part.go(); f.pop();
    }
    const anims = mkBossAnims(base, {
      idle: t => ({ wing: S(t) * 0.15 }),
      walk: t => ({ tilt: 0.08, wing: S(t * 2) * 0.4 }),
      atkKeys: [
        { t: 0 },
        { t: 250, e: 'o', p: { lunge: -0.75, wing: 0.85, jaw: 0.3, lag: 1.0 } },
        { t: 470, e: 'io', p: { lunge: -1.0, wing: 1.05, jaw: 0.75, eye: 3, lag: 2.0 } },
        { t: 590, e: 'i', p: { lunge: 1.0, wing: -0.8, jaw: 1.0, thread: 0.95, eye: 3, lag: 2.9 } },
        { t: 740, e: 'o', p: { lunge: 1.05, wing: -0.9, jaw: 0.9, thread: 1.0, lag: 3.6 } },
        { t: 960, e: 'io', p: { lunge: 0.35, wing: -0.2, jaw: 0.25, thread: 0.3, eye: 0, lag: 4.8 } },
        { t: 1260, e: 'io', p: Object.assign({}, base, { lag: P2 }) }
      ]
    });
    SL.chars.hokorobi = { w: 126, h: 82, ox: 58, oy: 66, draw, base, step: 24, anims };
    BODY.hokorobi = [48, 47]; KIT.hokorobi = { c: 'V', s: [56, 10, 2], blow: [590, 48, -20], tall: 47 };
  })();

  /* ============================================================================
     B10. 窯焼きのザラメ（菓子×サイバーSF・焦がしカラメル鉄鍋胴＋飴細工結晶翼＋温度計バイザー製糖機械竜・専用15色 zar）
     ============================================================================ */
  (() => {
    const Z = { 奥翼: 10, 尾: 16, 奥脚: 22, 鉄鍋胴: 32, 計器面: 42, 手前脚: 48, 手前翼: 56, 蒸気首: 64, 顎: 70, 竜頭: 78, 角: 84, 目: 90, 飴波: 96 };
    const EK = mkEyeKey(['zrSteel'], ['zrPot', 2], ['zrEye', 4], ['zrEye']);
    const RF = ['zrRefl', -0.42, 3];
    const cam = SL.cam3(-0.60, -0.22, 0, -2.6);
    const base = { x: 0, y: 0, hx: 0, hy: 0, br: 0, tilt: 0, wing: 0, jaw: 0, lunge: 0, lag: 0, w: 0, v: 0, eye: 0 };
    function draw(f, p) {
      p = Object.assign({}, base, p); const hi = f.scl() > 1.5, part = SL.stack(f, Z);
      f.grain = 0.68; f.soft = 1;
      f.push().move(58 + p.x, 66);
      const by = p.y, fl = S(p.lag * 2) * 2.8 + p.wing * 6.0, d = max(0, p.lunge), u = p.lunge < 0 ? -p.lunge : 0, sw = S(p.lag);
      const candyWing = (s, back) => {
        const bz = s * 7.5, bx = -2;
        const t1 = [back ? 2 : -7, -34 + by - fl, s * 17], t2 = [back ? 6 : -13, -27 + by - fl * 1.2, s * 27], t3 = [back ? 2 : -9, -18 + by - fl * 0.5, s * 22];
        cam.face(f, [[bx, -23 + by, bz], t1, t2, t3, [bx, -14 + by, s * 11]], { mat: back ? 'zrBack' : 'zrCandy', form: 'cyly', sep: 8, cast: back ? 0 : 2.0, castA: 1.4, refl: RF, tex: (X, Y) => ((Math.round(X) + Math.round(Y)) % 3 === 0 ? 1.1 : -0.7) });
        cam.tube(f, [[bx, -23 + by, bz, 1.4], [t1[0], t1[1], t1[2], 1.2], [t2[0], t2[1], t2[2], 0.9]], { mat: 'zrSteel', sep: 5, bias: back ? -0.3 : 0.2 });
        cam.line(f, [t1, [bx + 1, -17 + by, s * 14]], { mat: 'zrEye', lvl: 6, w: 1 });
      };
      part('奥翼', () => candyWing(-1, 1));
      part('尾', () => {
        cam.tube(f, [[-12, -13 + by, -1, 2.8], [-22, -14 + by + sw, -2.5, 2.2], [-30, -20 + by + sw * 1.6, -3.5, 1.5]], { mat: 'zrPot', sep: 8, refl: RF, tex: (X, Y, q) => ((q * 9) % 1 < 0.4 ? -1.4 : 0.4) });
        const tp = cam.xy(-30, -20 + by + sw * 1.6, -3.5);
        f.shape([[tp[0], tp[1]], [tp[0] - 6, tp[1] - 5], [tp[0] - 2, tp[1] - 1], [tp[0] - 6, tp[1] + 2]], { mat: 'zrCandy', sep: 5, bias: 0.25 });
      });
      const leg3 = (lx, lz, ph, back) => {
        const q = gaitFoot(p.w, ph, 4.0 * p.v, 2.8 * p.v);
        cam.tube(f, [[lx, -11 + by, lz, 2.6], [lx + q[0] * 0.5, -5.5 + q[1] * 0.5, lz, 2.3], [lx + q[0], -1.6 + q[1], lz, 2.0]], { mat: back ? 'zrBack' : 'zrSteel', sep: 8, cast: back ? 0 : 1.5, castA: 1.2, bias: back ? -0.35 : 0.05 });
        cam.box(f, lx + q[0] - 2.6, q[1] - 2.4, lz - 2.2, lx + q[0] + 4.4, q[1], lz + 2.2, { mat: back ? 'zrBack' : 'zrPot', sep: 5, bias: back ? -0.35 : 0.1 });
      };
      part('奥脚', () => { leg3(-8.5, -6.5, PI, 1); leg3(5.5, -6.5, 0, 1); });
      part('鉄鍋胴', () => {
        cam.box(f, -14.0, -23.5 + by, -8.2, 9.8, -9.2 + by, 8.2, { mat: 'zrPot', sep: 9, cast: 2.4, castA: 1.5, refl: RF, tex: plateTex(4, -1.1) });
        /* 天面の白アイシング垂れ＋背面冷却ファンダクト */
        cam.box(f, -13.2, -25.8 + by, -7.6, 8.8, -23.2 + by, 7.6, { mat: 'zrCandy', lvl: 5, sep: 4, bias: 0.2 });
        cam.box(f, -17.5, -24.5 + by, -5.5, -13.5, -13.5 + by, 5.5, { mat: 'zrSteel', sep: 7, bias: -0.15 });
      });
      part('計器面', () => {
        /* 側面ネオン温度計バー＆冷却ファン格子 */
        cam.face(f, [[-11.5, -21.2 + by, 8.4], [-3.5, -21.2 + by, 8.4], [-3.5, -11.8 + by, 8.4], [-11.5, -11.8 + by, 8.4]], { mat: 'zrSteel', lvl: 0, sep: 1.8 });
        for (let i = 0; i < 3; i++) {
          const yy = -19.8 + i * 2.8 + by;
          cam.line(f, [[-10.4, yy, 8.6], [-4.8, yy, 8.6]], { mat: 'zrEye', lvl: [4, 5, 6][i], w: 1.2 });
        }
        const fc = cam.xy(3.5, -16.5 + by, 8.5);
        f.ell(fc[0], fc[1], 3.8, 4.2, { mat: 'zrSteel', form: 'sphere', sep: 4 });
        f.ell(fc[0], fc[1], 2.2, 2.4, { mat: 'zrEye', lvl: 5, sep: 0 });
      });
      part('手前脚', () => { leg3(-8.5, 6.8, 0, 0); leg3(5.5, 6.8, PI, 0); });
      part('手前翼', () => candyWing(1, 0));
      const hx3 = [12.5 + d * 8.5 - u * 4.5 + p.hx, -34.0 + by + d * 8.0 - u * 2.0 + p.hy, 0.2];
      part('蒸気首', () => {
        cam.tube(f, [[4, -22 + by, 0, 3.4], [8.5 - u * 2.5, -29 + by, 0, 2.9], [hx3[0] - 2.5, hx3[1] + 2, hx3[2], 2.6]], { mat: 'zrSteel', sep: 8, cast: 2.0, castA: 1.3, refl: RF, tex: (X, Y, q) => ((q * 10) % 1 < 0.45 ? -1.4 : 0.4) });
      });
      const hp = cam.xy(hx3[0], hx3[1], hx3[2]);
      f.push().move(hp[0], hp[1]).turn(p.tilt + d * 0.22 - u * 0.16);
      const j = p.jaw * 3.5;
      part('顎', () => {
        f.shape([[-1.0, 3.5 + j * 0.2], [12.5, 4.0 + j * 0.4], [10.8, 7.2 + j], [0.8, 7.0 + j * 0.4]], { mat: 'zrSteel', form: 'cyly', sep: 7, refl: RF });
      });
      part('竜頭', () => {
        f.shape([[-6.0, -4.5], [3.5, -5.8], [13.5, -1.8], [16.8, 1.6], [14.8, 4.6], [1.5, 4.6], [-5.2, 3.6]], { mat: 'zrPot', form: 'cyly', sep: 9, cast: 2.2, castA: 1.4, refl: RF });
        /* デジタル温度表示バイザー */
        f.shape([[0.8, -3.6], [12.8, -1.6], [12.0, 1.8], [1.2, 1.4]], { mat: 'zrSteel', lvl: 0, sep: 1.4 });
      });
      part('角', () => {
        f.tube([[1.5, -4.2, 1.3], [-3.2, -9.2, 1.0], [-8.8, -10.6, 0.55]], { mat: 'zrCandy', sep: 6 });
        f.tube([[-1.8, -3.5, 1.5], [-8.2, -6.8, 1.2], [-14.2, -5.6, 0.6]], { mat: 'zrCandy', sep: 7, bias: 0.25 });
      });
      part('目', () => {
        drawMechEye(f, 4.4, -1.0, p.eye, 'slit', EK, hi, 0);
        drawMechEye(f, 10.2, -0.5, p.eye, 'slit', EK, hi, 1);
      });
      f.pop();
      part('飴波', () => {
        if (d > 0.25) {
          for (let i = 0; i < 3; i++) {
            const bx = hp[0] + 16 + d * (12 + i * 5), by2 = hp[1] + 2 + (i - 1) * 5;
            f.ell(bx, by2, 2.6, 1.8, { mat: i & 1 ? 'zrEye' : 'zrCandy', lvl: 6, sep: 2 });
          }
        }
      });
      part.go(); f.pop();
    }
    const anims = mkBossAnims(base, {
      idle: t => ({ wing: S(t) * 0.14, jaw: max(0, S(t - 0.7)) * 0.18 }),
      walk: t => ({ y: -Math.abs(S(t)) * 1.2, wing: S(t * 2) * 0.3 }),
      atkKeys: [
        { t: 0 },
        { t: 250, e: 'o', p: { lunge: -0.75, wing: 0.85, jaw: 0.35, lag: 1.0 } },
        { t: 470, e: 'io', p: { lunge: -1.0, wing: 1.0, jaw: 0.8, eye: 3, lag: 2.0 } },
        { t: 590, e: 'i', p: { lunge: 1.0, wing: -0.75, jaw: 1.0, eye: 3, lag: 2.9 } },
        { t: 740, e: 'o', p: { lunge: 1.05, wing: -0.85, jaw: 0.9, lag: 3.6 } },
        { t: 960, e: 'io', p: { lunge: 0.35, wing: -0.2, jaw: 0.25, eye: 0, lag: 4.8 } },
        { t: 1260, e: 'io', p: Object.assign({}, base, { lag: P2 }) }
      ]
    });
    SL.chars.zarame = { w: 128, h: 82, ox: 58, oy: 66, draw, base, step: 24, anims };
    BODY.zarame = [52, 48]; KIT.zarame = { c: 'R', s: [60, 12, 0], blow: [590, 48, -20], tall: 48 };
  })();

  /* ============================================================================
     B11. 凍て燈籠のシモツキ（和風・雪原×液冷サイバー・石燈籠＋朱鳥居＋液冷翼＋電子御札神輿・専用15色 shm）
     ============================================================================ */
  (() => {
    const Z = { 奥御札: 10, 奥液冷翼: 18, 推進氷柱: 24, 燈籠胴: 34, 火袋奥: 44, 目: 52, 鳥居枠: 62, 石笠: 72, 手前液冷翼: 80, 手前御札: 90 };
    const EK = mkEyeKey(['smBack'], ['smIce', 2], ['smEye', 4], ['smEye']);
    const RF = ['smRefl', -0.42, 3];
    const cam = SL.cam3(-0.74, -0.24, 0, -1.8);
    const base = { x: 0, y: 0, hx: 0, hy: 0, br: 0, tilt: 0, fan: 0, cast: 0, lag: 0, w: 0, v: 0, eye: 0 };
    function draw(f, p) {
      p = Object.assign({}, base, p); const hi = f.scl() > 1.5, part = SL.stack(f, Z);
      f.grain = 0.66; f.soft = 1;
      f.push().move(56 + p.x, 66);
      const by = -3.8 + p.y + S(p.lag) * 1.4, cf = max(0, p.cast), sw = S(p.lag);
      const radWing = (s, back) => {
        const z0 = s * 9.5, z1 = s * 22.5, dy = S(p.lag * 2 + s) * 1.6 - p.fan * 3.5;
        cam.box(f, -4.5, -27.5 + by + dy, Math.min(z0, z1), 3.8, -14.0 + by + dy, Math.max(z0, z1), { mat: back ? 'smBack' : 'smIce', sep: 8, cast: back ? 0 : 1.8, castA: 1.3, refl: RF, tex: (X, Y) => (Math.round(Y) % 3 === 0 ? -1.4 : 0.7) });
        /* 透明冷却管ループ */
        cam.tube(f, [[0, -25.0 + by, s * 8.5, 1.3], [0, -27.5 + by + dy, s * 16.0, 1.2], [0, -15.5 + by + dy, s * 16.0, 1.2], [0, -14.5 + by, s * 8.5, 1.3]], { mat: 'smEye', sep: 5, bias: back ? -0.25 : 0.25 });
      };
      const talisman = (tx, ty, tz, idx) => {
        const oy = S(p.lag * 2 + idx * 1.5) * 2.0;
        cam.face(f, [[tx, ty - 4.2 + oy, tz + 1.8], [tx, ty - 4.2 + oy, tz - 1.8], [tx, ty + 4.2 + oy, tz - 1.8], [tx, ty + 4.2 + oy, tz + 1.8]], { mat: 'smEye', lvl: 6, sep: 4, bias: 0.25 });
        cam.line(f, [[tx + 0.3, ty - 2.4 + oy, tz], [tx + 0.3, ty + 2.4 + oy, tz]], { mat: 'smRed', lvl: 4, w: 1 });
      };
      part('奥御札', () => {
        talisman(-6 + cf * 14, -22 + by, -16, 0);
        talisman(4 + cf * 20, -32 + by, -12, 1);
      });
      part('奥液冷翼', () => radWing(-1, 1));
      part('推進氷柱', () => {
        cam.box(f, -6.5, -12.5 + by, -6.5, 6.5, -7.2 + by, 6.5, { mat: 'smBack', sep: 7, refl: RF });
        for (const [ix, iz] of [[-3.8, 3.8], [3.8, 3.8], [3.8, -3.8], [-3.8, -3.8]]) {
          const top = cam.xy(ix, -7.5 + by, iz), tip = cam.xy(ix, -0.5 + by * 0.4 + S(p.lag * 2 + ix) * 1.2, iz);
          f.shape([[top[0] - 1.8, top[1]], [top[0] + 1.8, top[1]], [tip[0], tip[1]]], { mat: 'smEye', lvl: 5, sep: 3 });
        }
      });
      f.push().move(0, 0).turn(p.tilt, 0, -24);
      part('燈籠胴', () => {
        cam.box(f, -8.5, -28.0 + by, -8.5, 8.5, -12.2 + by, 8.5, { mat: 'smStone', sep: 9, cast: 2.2, castA: 1.4, refl: RF, tex: plateTex(4, -1.2) });
      });
      part('火袋奥', () => {
        cam.face(f, [[8.8, -25.8 + by, 6.4], [8.8, -25.8 + by, -6.4], [8.8, -15.5 + by, -6.4], [8.8, -15.5 + by, 6.4]], { mat: 'smBack', lvl: 0, sep: 1.8 });
        cam.face(f, [[-6.2, -25.2 + by, 8.8], [6.2, -25.2 + by, 8.8], [6.2, -16.2 + by, 8.8], [-6.2, -16.2 + by, 8.8]], { mat: 'smIce', lvl: 4, sep: 1.5 });
      });
      part('目', () => {
        const eN = cam.xy(9.1, -20.8 + by, 2.8), eF = cam.xy(9.1, -20.8 + by, -2.8);
        drawMechEye(f, eN[0], eN[1], p.eye, 'hollow', EK, hi, 0);
        drawMechEye(f, eF[0], eF[1], p.eye, 'hollow', EK, hi, 1);
      });
      part('鳥居枠', () => {
        /* 正面両脇に立つ朱塗りの小鳥居柱＋貫＋注連縄 */
        for (const tz of [-9.4, 9.4]) cam.tube(f, [[6.8, -12.0 + by, tz, 1.5], [6.8, -32.2 + by, tz, 1.4]], { mat: 'smRed', sep: 7, cast: 1.4, castA: 1.1 });
        cam.box(f, 5.2, -33.2 + by, -12.8, 9.0, -30.5 + by, 12.8, { mat: 'smRed', sep: 8, bias: 0.15 });
        cam.line(f, [[8.4, -27.2 + by, 9.2], [8.8, -25.6 + by, 0], [8.4, -27.2 + by, -9.2]], { mat: 'smEye', lvl: 6, w: 1.4 });
      });
      part('石笠', () => {
        cam.box(f, -11.5, -34.2 + by, -11.5, 11.5, -28.2 + by, 11.5, { mat: 'smStone', sep: 9, cast: 2.2, castA: 1.5, refl: RF, tex: plateTex(4, -1.1) });
        cam.box(f, -7.2, -37.8 + by, -7.2, 7.2, -34.0 + by, 7.2, { mat: 'smStone', sep: 7, bias: 0.15 });
        const bp = cam.xy(0, -40.2 + by, 0);
        f.ell(bp[0], bp[1], 3.2, 3.0, { mat: 'smRed', form: 'sphere', sep: 6, bias: 0.2 });
        f.ell(bp[0], bp[1] - 2.6, 1.2, 1.6, { mat: 'smEye', lvl: 7, sep: 0 });
      });
      f.pop();
      part('手前液冷翼', () => radWing(1, 0));
      part('手前御札', () => {
        talisman(10 + cf * 22, -26 + by, 14, 2);
        talisman(14 + cf * 26, -15 + by, 10, 3);
      });
      part.go(); f.pop();
    }
    const anims = mkBossAnims(base, {
      idle: t => ({ fan: S(t) * 0.2 }),
      walk: t => ({ tilt: 0.06, fan: S(t * 2) * 0.35 }),
      atkKeys: [
        { t: 0 },
        { t: 250, e: 'o', p: { x: -3.0, tilt: -0.09, fan: 0.9, cast: 0.1, lag: 1.0 } },
        { t: 470, e: 'io', p: { x: -4.2, tilt: -0.12, fan: 1.0, cast: 0.25, eye: 3, lag: 2.0 } },
        { t: 590, e: 'i', p: { x: 4.5, tilt: 0.10, fan: -0.5, cast: 1.0, eye: 3, lag: 2.9 } },
        { t: 740, e: 'o', p: { x: 5.2, tilt: 0.12, fan: -0.6, cast: 1.05, lag: 3.6 } },
        { t: 960, e: 'io', p: { x: 1.8, tilt: 0.03, fan: 0, cast: 0.3, eye: 0, lag: 4.8 } },
        { t: 1260, e: 'io', p: Object.assign({}, base, { lag: P2 }) }
      ]
    });
    SL.chars.shimotsuki = { w: 126, h: 82, ox: 56, oy: 66, draw, base, step: 22, anims };
    BODY.shimotsuki = [46, 48]; KIT.shimotsuki = { c: 'B', s: [54, 10, 0], blow: [590, 48, -22], tall: 48 };
  })();

  /* ============================================================================
     B12. 天測のラシン（古天球儀×軌道宇宙SF・真鍮渾天儀リング＋群青ソーラー翼＋測距単眼レンズ竜・専用15色 ras）
     ============================================================================ */
  (() => {
    const Z = { 奥太陽翼: 10, 歯車尾: 18, 渾天環奥: 26, コア球: 36, 渾天環前: 46, 手前太陽翼: 54, 望遠首: 62, 竜頭: 72, 目: 82, 測距線: 90 };
    const EK = mkEyeKey(['rsIron'], ['rsBrass', 2], ['rsEye', 4], ['rsEye']);
    const RF = ['rsRefl', -0.42, 3];
    const cam = SL.cam3(-0.60, -0.22, 0, -1.8);
    const base = { x: 0, y: 0, hx: 0, hy: 0, br: 0, tilt: 0, wing: 0, lunge: 0, beam: 0, lag: 0, w: 0, v: 0, eye: 0 };
    function draw(f, p) {
      p = Object.assign({}, base, p); const hi = f.scl() > 1.5, part = SL.stack(f, Z);
      f.grain = 0.66; f.soft = 1;
      f.push().move(58 + p.x, 66);
      const by = -3.8 + p.y + S(p.lag) * 1.4, fl = S(p.lag * 2) * 2.8 + p.wing * 6.0, d = max(0, p.lunge), u = p.lunge < 0 ? -p.lunge : 0, sw = S(p.lag);
      const solarWing = (s, back) => {
        const bz = s * 7.5, t1 = [back ? 2 : -7, -34 + by - fl, s * 17], t2 = [back ? 6 : -12, -26 + by - fl * 1.2, s * 28], t3 = [back ? 2 : -8, -16 + by - fl * 0.5, s * 24];
        cam.face(f, [[0, -22 + by, bz], t1, t2, t3, [0, -13 + by, s * 11]], { mat: back ? 'rsBack' : 'rsSol', form: 'cyly', sep: 8, cast: back ? 0 : 2.0, castA: 1.4, refl: RF, tex: (X, Y) => ((Math.round(X) % 3 === 0 || Math.round(Y) % 3 === 0) ? 1.1 : -0.7) });
        cam.tube(f, [[0, -22 + by, bz, 1.4], [t1[0], t1[1], t1[2], 1.2], [t2[0], t2[1], t2[2], 1.0]], { mat: 'rsBrass', sep: 5, bias: back ? -0.3 : 0.25 });
        for (let i = 1; i <= 2; i++) {
          const k = i / 3;
          cam.line(f, [[t1[0] * k, -22 + by - (12 + fl) * k, s * (8 + 10 * k)], [t3[0] * k, -13 + by - (3 + fl * 0.5) * k, s * (11 + 13 * k)]], { mat: 'rsBrass', lvl: 5, w: 1 });
        }
      };
      part('奥太陽翼', () => solarWing(-1, 1));
      part('歯車尾', () => {
        cam.tube(f, [[-8, -15 + by, 0, 2.4], [-18, -10 + by + sw, -2.5, 2.0], [-27, -15 + by + sw * 1.5, -4.0, 1.5]], { mat: 'rsBrass', sep: 8, refl: RF, tex: (X, Y, q) => ((q * 10) % 1 < 0.4 ? -1.4 : 0.4) });
        const gc = cam.xy(-27, -15 + by + sw * 1.5, -4.0);
        f.ell(gc[0], gc[1], 4.2, 4.2, { mat: 'rsBrass', form: 'sphere', sep: 6 });
        f.ell(gc[0], gc[1], 1.8, 1.8, { mat: 'rsIron', lvl: 0, sep: 0 });
      });
      const ringHalf = (front) => {
        const pts = [];
        for (let i = 0; i <= 10; i++) {
          const a = (front ? 0 : PI) + (i / 10) * PI;
          const x = C(a) * 13.5, y = -18.5 + by + S(a) * 6.5, z = S(a) * 11.5;
          pts.push([x, y, z, 1.4]);
        }
        cam.tube(f, pts, { mat: front ? 'rsBrass' : 'rsBack', sep: 6, bias: front ? 0.25 : -0.35 });
      };
      part('渾天環奥', () => ringHalf(false));
      part('コア球', () => {
        const c = cam.xy(0, -18.5 + by, 0);
        f.ell(c[0], c[1], 9.2, 9.2, { mat: 'rsSol', form: 'sphere', sep: 9, cast: 2.2, castA: 1.4, refl: RF, tex: plateTex(4, -1.1) });
        /* 経度緯度真鍮バンド */
        cam.line(f, [[-9.0, -18.5 + by, 0], [0, -18.5 + by, 9.2], [9.0, -18.5 + by, 0]], { mat: 'rsBrass', lvl: 6, w: 1.2 });
        cam.line(f, [[0, -27.5 + by, 0], [4.5, -18.5 + by, 8.0], [0, -9.5 + by, 0]], { mat: 'rsBrass', lvl: 5, w: 1.1 });
        /* 下部測距錘 */
        cam.tube(f, [[0, -9.2 + by, 0, 1.2], [0, -2.5 + by * 0.4, 0, 2.0], [0, -0.4 + by * 0.4, 0, 0.8]], { mat: 'rsBrass', sep: 6 });
      });
      part('渾天環前', () => ringHalf(true));
      part('手前太陽翼', () => solarWing(1, 0));
      const hx3 = [12.5 + d * 8.5 - u * 4.5 + p.hx, -33.2 + by + d * 7.0 - u * 2.0 + p.hy, 0.2];
      part('望遠首', () => {
        cam.tube(f, [[3.5, -24 + by, 0, 3.0], [8.0 - u * 2.5, -29.5 + by, 0, 2.6], [hx3[0] - 2.0, hx3[1] + 2, hx3[2], 2.3]], { mat: 'rsBrass', sep: 8, cast: 1.8, castA: 1.3, refl: RF });
      });
      const hp = cam.xy(hx3[0], hx3[1], hx3[2]);
      f.push().move(hp[0], hp[1]).turn(p.tilt + d * 0.2 - u * 0.16);
      part('竜頭', () => {
        f.tube([[1.0, -4.0, 1.2], [-4.5, -9.5, 0.9], [-10.0, -11.0, 0.5]], { mat: 'rsBrass', sep: 6 });
        f.shape([[-5.5, -4.5], [4.0, -5.8], [13.2, -2.5], [15.5, 0.8], [13.5, 4.5], [2.0, 5.0], [-5.2, 3.8]], { mat: 'rsBrass', form: 'cyly', sep: 9, cast: 2.0, castA: 1.4, refl: RF });
        f.tube([[-1.5, -3.5, 1.4], [-8.5, -6.5, 1.1], [-14.5, -5.0, 0.55]], { mat: 'rsIron', sep: 6 });
        /* 突出レーザー望遠鏡鏡筒 */
        f.ell(11.5, -0.5, 5.2, 5.0, { mat: 'rsIron', form: 'sphere', sep: 6 });
        f.ell(12.2, -0.5, 3.8, 3.6, { mat: 'rsIron', lvl: 0, sep: 0 });
      });
      part('目', () => {
        drawMechEye(f, 12.2, -0.5, p.eye, 'optic', EK, hi, 0);
      });
      f.pop();
      part('測距線', () => {
        if (p.beam > 0.15) {
          const lx = hp[0] + 14, ly = hp[1] - 0.5;
          f.line([[lx, ly], [lx + 24 * p.beam, ly + 1]], { mat: 'rsEye', lvl: 7, w: 2.0 });
          f.line([[lx, ly - 3], [lx + 18 * p.beam, ly - 5]], { mat: 'rsEye', lvl: 5, w: 1 });
          f.line([[lx, ly + 3], [lx + 18 * p.beam, ly + 6]], { mat: 'rsEye', lvl: 5, w: 1 });
        }
      });
      part.go(); f.pop();
    }
    const anims = mkBossAnims(base, {
      idle: t => ({ wing: S(t) * 0.15 }),
      walk: t => ({ tilt: 0.07, wing: S(t * 2) * 0.35 }),
      atkKeys: [
        { t: 0 },
        { t: 250, e: 'o', p: { lunge: -0.75, wing: 0.85, lag: 1.0 } },
        { t: 470, e: 'io', p: { lunge: -1.0, wing: 1.0, beam: 0.35, eye: 3, lag: 2.0 } },
        { t: 590, e: 'i', p: { lunge: 1.0, wing: -0.75, beam: 1.0, eye: 3, lag: 2.9 } },
        { t: 740, e: 'o', p: { lunge: 1.05, wing: -0.85, beam: 1.0, lag: 3.6 } },
        { t: 960, e: 'io', p: { lunge: 0.35, wing: -0.2, beam: 0.25, eye: 0, lag: 4.8 } },
        { t: 1260, e: 'io', p: Object.assign({}, base, { lag: P2 }) }
      ]
    });
    SL.chars.rashin = { w: 128, h: 82, ox: 58, oy: 66, draw, base, step: 24, anims };
    BODY.rashin = [50, 48]; KIT.rashin = { c: 'Y', s: [58, 11, 0], blow: [590, 48, -22], tall: 48 };
  })();
})(typeof window !== 'undefined' ? window : globalThis);
