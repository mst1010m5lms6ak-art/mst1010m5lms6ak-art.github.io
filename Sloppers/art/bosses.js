/* 地域ボス9体＋ゲリラボス「ニーパス」（内部ID: octo）。
   全10体が専用15色パレット・SL.stack厳密Z層・cast落ち影・refl照り返し・手打ち4表情stamp目（高倍率時はベクター目）・
   44コマ（待機14/歩行10/攻撃14/被弾6）の個体別SL.keysモーションを備える。 */
(function (G) {
  'use strict';
  const SL = G.SL = G.SL || {}, S = Math.sin, C = Math.cos, PI = Math.PI, P2 = PI * 2, max = Math.max, min = Math.min;
  SL.chars = SL.chars || {}; SL.BODY = SL.BODY || {}; SL.foeKit = SL.foeKit || {}; SL.bossGeom = SL.bossGeom || {};
  const BODY = SL.BODY, KIT = SL.foeKit;

  /* 共通: ボス用 4表情 手打ち目スタンプ（1x）＆ 高解像度ベクター目（f.scl() > 1.5）
     kind: 'optic'（丸窓レンズ型 6x5）/ 'fierce'（斜め猛獣・竜眼型 7x5）/ 'far'（奥目遠近 4x4） */
  const OPTIC_R = {
    0: ['.bbbb.', 'bKWWKb', 'bKggKb', 'bKggKb', '.bbbb.'],
    1: ['......', '.bbbb.', 'bKggKb', '.bKKb.', '......'],
    2: ['......', '......', 'bKKKKb', '.bbbb.', '......'],
    3: ['.bbbb.', 'bWWWWb', 'bWKKWb', 'bWWWWb', '.bbbb.']
  };
  const FIERCE_R = {
    0: ['bbb....', 'Kbbb...', 'WgKKbb.', 'WgggKb.', '.bbbb..'],
    1: ['.......', 'bbbb...', 'KggKbb.', '.bKKb..', '.......'],
    2: ['.......', '.......', 'bKKKKb.', '.bbbb..', '.......'],
    3: ['bbb....', 'Kbbb...', 'WWKKbb.', 'WWgWWb.', '.bbbb..']
  };
  const FAR_R = {
    0: ['.bb.', 'bWKb', 'bgKb', '.bb.'],
    1: ['....', '.bb.', 'bgKb', '.bb.'],
    2: ['....', '....', 'bKKb', '....'],
    3: ['.bb.', 'bWWb', 'bWKb', '.bb.']
  };
  /* eyeKey: { K:暗, b:縁, g:発光, W:ハイライト } を専用15色セットから構築 */
  const mkEyeKey = (K, b, g, W) => ({ K: [K[0], 0], b: [b[0], b[1]], g: [g[0], g[1]], W: [W[0], 7] });
  function drawBossEye(f, x, y, e, kind, ek, hi) {
    if (!hi) {
      const tbl = kind === 'optic' ? OPTIC_R : kind === 'far' ? FAR_R : FIERCE_R;
      const rows = tbl[e] || tbl[0];
      f.stamp(rows, x - rows[0].length / 2, y - rows.length / 2, ek, { rim: 1 });
      return;
    }
    const dk = ek.K[0], bm = ek.b[0], gm = ek.g[0], wm = ek.W[0];
    const rx = kind === 'far' ? 1.8 : kind === 'optic' ? 2.6 : 3.2, ry = kind === 'far' ? 1.8 : 2.2;
    if (e === 2) {
      f.line([[x - rx, y], [x, y + 0.4], [x + rx, y - 0.2]], { mat: dk, lvl: 0, w: 1.2 });
      return;
    }
    const half = e === 1, hurt = e === 3;
    f.ell(x, y, rx + 0.4, (half ? ry * 0.55 : ry) + 0.35, { mat: dk, lvl: 0, sep: 1.2 });
    f.ell(x, y, rx * 0.85, (half ? ry * 0.42 : ry * 0.78), { mat: gm, lvl: hurt ? 6 : 4, sep: 0 });
    f.ell(x + (kind === 'fierce' ? 0.3 : 0), y, rx * 0.32, (half ? ry * 0.32 : ry * 0.6), { mat: dk, lvl: 0, sep: 0 });
    f.ell(x - rx * 0.38, y - ry * 0.28, hurt ? rx * 0.42 : rx * 0.28, hurt ? ry * 0.35 : ry * 0.24, { mat: wm, lvl: 7, sep: 0 });
    if (kind === 'fierce') {
      const ly = y - (half ? 0.5 : 1.5);
      f.shape([[x - rx - 0.4, ly - 0.8], [x + 0.2, ly - 0.6], [x + rx + 0.4, ly + 1.1], [x + rx, ly + 1.8], [x - rx - 0.4, ly + 0.3]], { mat: bm, lvl: ek.b[1], sep: 1.2 });
    }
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
      { t: 0, p: { eye: 3 } },
      { t: 95, e: 'o', p: { x: -3.2, hx: -2.6, hy: 1.5, y: 1.0, tilt: -0.15, br: -1.2, jaw: 0.6, eye: 3, lag: 1.2 } },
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
  (() => {
    const Z = { 奥管: 10, 奥脚: 20, 胴: 30, 手前脚: 40, 襟: 50, 頭: 60, 帽子: 70, 目: 80, 左腕: 55, 右腕: 90, 音符: 95 };
    const EK = mkEyeKey(['hbIron'], ['hbBrass', 2], ['hbEye', 4], ['hbEye']);
    const RF = ['hbRefl', -0.42, 3];
    const base = { x: 0, y: 0, hx: 0, hy: 0, br: 0, tilt: 0, arm: 0, lag: 0, w: 0, v: 0, eye: 0, note: 0 };
    function draw(f, p) {
      p = Object.assign({}, base, p); const hi = f.scl() > 1.5, part = SL.stack(f, Z);
      f.push().move(52 + p.x, 66);
      const by = p.y, hx = p.hx, hy = p.hy + by, sw = S(p.lag);
      /* 背面パイプオルガン5本（真鍮＆緑青・位相遅れで上下振動） */
      part('奥管', () => {
        for (let i = 0; i < 5; i++) {
          const px = -14 + i * 5.0, h = [14, 19, 22, 18, 13][i] + S(p.lag * 2 + i * 0.9) * 1.0;
          f.tube([[px, -15 + by, 1.8], [px - 1.1, -15 - h + by, 1.65]], { mat: i & 1 ? 'hbVerd' : 'hbBack', sep: 2.2, bias: -0.35, refl: RF });
          f.ell(px - 1.1, -15.6 - h + by, 1.9, 0.9, { mat: 'hbIron', lvl: 1, sep: 1 });
        }
      });
      /* 奥の真鍮からくり脚2本（蛇腹リング紋） */
      const jTex = (X, Y, u) => ((u * 8) % 1 < 0.24 ? -1.4 : 0);
      const mkLeg = (pts, mat, back) => f.tube(pts, { mat, sep: 9, self: 9, cast: back ? 0 : 2.2, castA: 1.4, refl: RF, tex: jTex, bias: back ? -0.35 : 0.1 });
      part('奥脚', () => {
        const s1 = S(p.w) * 3 * p.v;
        mkLeg([[-6, -14 + by, 2.6], [-17, -11 + by + sw, 2.2], [-24 + s1, -3, 1.8], [-22 + s1, -1, 1.5]], 'hbBack', 1);
        mkLeg([[10, -14 + by, 2.6], [19, -11 + by - sw, 2.2], [25 - s1, -3, 1.7], [23 - s1, -1, 1.4]], 'hbBack', 1);
      });
      /* 濃藍鉄の楽団フロックコート胴＋真鍮ボタン帯 */
      part('胴', () => {
        f.shape([[-13, -10 + by], [-12, -24 + by], [-4, -27 + by], [6, -27 + by], [13, -22 + by], [14, -10 + by], [6, -7 + by], [-7, -7 + by]], { mat: 'hbIron', form: 'cylx', sep: 9, refl: RF, cast: 2.4, castA: 1.4, tex: plateTex(6, -0.7) });
        f.shape([[-12, -12 + by], [13, -12 + by], [15, -8 + by], [-14, -8 + by]], { mat: 'hbVerd', form: 'cylx', sep: 2, bias: 0.1, refl: RF });
        for (let i = 0; i < 3; i++) {
          const yy = -22 + i * 4.2 + by;
          f.line([[-7, yy], [8, yy + 0.5]], { mat: 'hbBrass', lvl: 5, w: 1 });
          rivetLine(f, [[1, yy], [6, yy + 0.4]], 'hbBrass', hi);
        }
      });
      /* 手前の真鍮からくり脚4本（接地 y = 0 にぴったり着地） */
      part('手前脚', () => {
        const s0 = S(p.w) * 3.5 * p.v, c0 = C(p.w) * 3.0 * p.v;
        mkLeg([[-9, -11 + by, 3.2], [-18, -7 + by, 2.7], [-19 + s0, -1.2, 2.2], [-14 + s0, -1.6, 1.5]], 'hbBrass', 0);
        mkLeg([[-2, -10 + by, 3.4], [-7, -5 + by, 2.8], [-5 - c0, -1.2, 2.3], [-1 - c0, -1.6, 1.5]], 'hbBrass', 0);
        mkLeg([[6, -10 + by, 3.4], [11, -5 + by, 2.8], [10 + c0, -1.2, 2.3], [14 + c0, -1.6, 1.5]], 'hbBrass', 0);
        mkLeg([[11, -12 + by, 3.0], [20, -8 + by + sw * 0.7, 2.5], [22 - s0, -1.8, 2.0], [26 - s0, -4.5 + sw, 1.4]], 'hbVerd', 0);
      });
      /* 蛇腹真鍮のからくり襟（ニーパスの布ひだ襟の機械版オマージュ） */
      part('襟', () => {
        for (let i = -3; i <= 3; i++) {
          const a = i * 0.34, rx = 1 + hx + S(a) * 10.5, ry = -24.5 + hy + C(a) * 2.2;
          f.tube([[1 + hx + S(a) * 6, -25.2 + hy, 1.0], [rx, ry, 1.75]], { mat: 'hbBrass', sep: 6, bias: i > 0 ? 0.25 : -0.25, cast: 2.0, castA: 1.3 });
        }
      });
      /* 3/4斜め真鍮ボイラー頭＋丸窓目＋指揮帽 */
      f.push().move(1.5 + hx, -29.8 + hy).turn(p.tilt);
      part('頭', () => {
        const sq = 1 + p.br * 0.03;
        f.shape([[-9.0, -2], [-8.0, -8.2 * sq], [-1, -10.4 * sq], [8.0, -8.2 * sq], [10.8, -2], [9.5, 5.0], [3, 6.8], [-5.8, 5.0]], { mat: 'hbBrass', form: 'sphere', sep: 9, refl: RF, cast: 2.2, castA: 1.4, tex: plateTex(5, -0.8) });
        /* 顔面濃鉄バイザー＋真鍮メガホン口 */
        f.shape([[-5.0, -3.2], [3.5, -4.6], [10.0, -2.2], [9.6, 3.5], [2.5, 4.8], [-4.6, 3.0]], { mat: 'hbIron', form: 'cylx', sep: 2.2, bias: -0.2 });
        f.tube([[5.2, 3.2, 1.9], [8.2, 4.5, 2.2]], { mat: 'hbVerd', sep: 4, bias: 0.2 });
        f.ell(8.8, 4.8, 1.2, 1.4, { mat: 'hbIron', lvl: 0, sep: 0 });
        rivetLine(f, [[-6.5, -3.8], [-5.6, 1.8], [2, -6.8]], 'hbBrass', hi);
      });
      part('帽子', () => {
        /* 傾いた楽団シャコー帽＋緑青の羽飾り（全高48〜50pxへ精密収容） */
        f.shape([[-9.8, -6.5], [-8.0, -13.0], [7.0, -13.5], [10.0, -6.8], [1.5, -5.2]], { mat: 'hbIron', form: 'cylx', sep: 8, cast: 2.4, castA: 1.5, refl: RF });
        f.shape([[-10.8, -6.8], [11.0, -7.0], [9.8, -4.8], [-9.6, -4.6]], { mat: 'hbBrass', form: 'cyly', sep: 2, bias: 0.2 });
        f.ell(3.2, -10.0, 2.0, 1.8, { mat: 'hbBrass', lvl: 5, sep: 1.2 });
        f.tube([[-1.5, -13.2, 1.4], [-4.2 + sw * 1.3, -15.0, 1.6], [-8.4 + sw * 2.0, -14.2, 1.0]], { mat: 'hbVerd', sep: 6, bias: 0.3 });
      });
      part('目', () => {
        drawBossEye(f, 0.8, -0.5, p.eye, 'optic', EK, hi);
        drawBossEye(f, 8.2, -0.2, p.eye, 'far', EK, hi);
      });
      f.pop();
      /* 背面左指揮腕＋手前右指揮棒腕 */
      part('左腕', () => {
        const a = p.arm;
        f.tube([[-10, -21 + by, 2.4], [-17, -19 + by - a * 4, 2.0], [-21, -26 + by - a * 7 + sw * 1.5, 1.8]], { mat: 'hbIron', sep: 7, bias: -0.35, refl: RF });
        f.ell(-21, -26.5 + by - a * 7 + sw * 1.5, 2.2, 2.0, { mat: 'hbBrass', lvl: 4, sep: 1.5 });
      });
      part('右腕', () => {
        const a = p.arm;
        const ex = 15 + a * 6, ey = -19 + by - (a < 0 ? -a * 6 : a * 2);
        const rx = 18 + (a > 0 ? a * 12 : a * 4), ry = -25 + by + (a < 0 ? a * 11 : a * 8);
        f.tube([[10, -21 + by, 2.6], [ex, ey, 2.2], [rx, ry, 2.0]], { mat: 'hbIron', sep: 8, cast: 2.2, castA: 1.4, refl: RF });
        f.ell(rx, ry, 2.4, 2.2, { mat: 'hbBrass', lvl: 5, sep: 2 });
        /* 指揮棒 */
        const bx = rx + (a < 0 ? -5 : 15 + a * 6), by2 = ry - (a < 0 ? 12 : 4 - a * 5);
        f.line([[rx, ry], [bx, by2]], { mat: 'hbBrass', lvl: 6, w: 1.6 });
        f.ell(bx, by2, 1.4, 1.4, { mat: 'hbEye', lvl: 6, sep: 0 });
      });
      part('音符', () => {
        if (p.note > 0.1) {
          for (let i = 0; i < 3; i++) {
            const nx = 30 + i * 7 * p.note, ny = -29 + i * 6 + S(p.lag + i * 2) * 2;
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
     B2. 鐘呑みドウラン（緑青青銅の古梵鐘×燻し金帯×鋳鉄顎＆爪・専用15色 dou）
     ============================================================================ */
  (() => {
    const Z = { 奥脚: 10, 鐘内: 20, 顎: 30, 鐘胴: 40, 手前脚: 50, 龍頭: 60, 目: 70, 衝撃: 80 };
    const EK = mkEyeKey(['dIron'], ['dBrass', 2], ['dEye', 4], ['dEye']);
    const RF = ['dRefl', -0.42, 3];
    const base = { x: 0, y: 0, hx: 0, hy: 0, br: 0, tilt: 0, jaw: 0, w: 0, v: 0, lag: 0, eye: 0, wave: 0 };
    function draw(f, p) {
      p = Object.assign({}, base, p); const hi = f.scl() > 1.5, part = SL.stack(f, Z);
      f.push().move(54 + p.x, 66);
      const by = p.y, j = p.jaw * 7.0;
      const drawLeg = (lx, ph, back) => {
        const q = gaitFoot(p.w, ph, 4.5 * p.v, 3.5 * p.v);
        f.tube([[lx, -13 + by, 3.8], [lx + q[0] * 0.5, -7 + q[1] * 0.5, 3.6], [lx + q[0], -2.2 + q[1], 3.4]], { mat: back ? 'dBack' : 'dIron', sep: 9, cast: back ? 0 : 2.2, castA: 1.5, refl: RF, bias: back ? -0.35 : 0 });
        f.shape([[lx - 4.8 + q[0], -3.6 + q[1]], [lx + 4.4 + q[0], -3.8 + q[1]], [lx + 6.2 + q[0], -0.8 + q[1]], [lx - 4.6 + q[0], -0.8 + q[1]]], { mat: back ? 'dBack' : 'dBell', form: 'cyly', sep: 6, bias: back ? -0.3 : 0.1 });
        if (!back) for (const cx of [3.4, 5.4]) f.dot(lx + cx + q[0], -1.2 + q[1], { mat: 'dBrass', lvl: 6, lock: 1 });
      };
      part('奥脚', () => { drawLeg(-12, PI, 1); drawLeg(14, 0, 1); });
      f.push().move(0, by).turn(p.tilt, 0, -6);
      /* 鐘の内部（大口を開くと灼熱琥珀の撞木コアが輝く） */
      part('鐘内', () => {
        f.shape([[-16, -24], [19, -24], [21, -10 + j], [13, -7 + j], [-14, -7 + j], [-19, -11 + j]], { mat: 'dIron', lvl: 0, sep: 0 });
        if (j > 0.8) {
          f.ell(4, -16 + j * 0.4, 7.5 + p.jaw * 2.5, 4.5 + p.jaw * 1.8, { mat: 'dEye', lvl: 5, sep: 0 });
          f.ell(4, -16 + j * 0.4, 3.6, 2.2, { mat: 'dEye', lvl: 7, sep: 0 });
        }
      });
      /* 上下顎の鉄牙と下鐘縁 */
      part('顎', () => {
        f.shape([[-20, -13 + j], [-15, -8 + j], [15, -8 + j], [22, -12 + j], [19, -15 + j], [-17, -15 + j]], { mat: 'dBell', form: 'cylx', sep: 8, cast: 2.0, castA: 1.4, refl: RF });
        f.line([[-18, -11 + j], [19, -11 + j]], { mat: 'dBrass', lvl: 5, w: 1.4 });
        for (let i = 0; i < 5; i++) {
          const tx = -11 + i * 5.8;
          f.shape([[tx - 2.0, -23.5], [tx + 2.0, -23.5], [tx + 0.4, -18.8]], { mat: 'dIron', form: 'flat', lvl: 5, sep: 1.4 });
          f.shape([[tx - 1.4, -13.5 + j], [tx + 2.4, -13.5 + j], [tx + 0.6, -18.0 + j]], { mat: 'dIron', form: 'flat', lvl: 5, sep: 1.4 });
        }
      });
      /* 3/4斜め梵鐘ボディ（乳・撞座・金帯を完備） */
      part('鐘胴', () => {
        const sq = 1 + p.br * 0.025;
        f.shape([[-21, -18], [-19, -31 * sq], [-13, -39 * sq], [-4, -42.5 * sq], [7, -42 * sq], [16, -37 * sq], [21, -27], [22, -18], [16, -22.5], [-16, -22.5]], { mat: 'dBell', form: 'cylx', sep: 9, cast: 2.6, castA: 1.5, refl: RF, tex: (X, Y) => ((Math.abs(Math.round(Y)) % 7 === 0) ? -0.6 : 0) });
        f.shape([[-19.5, -24.5], [20.5, -24.0], [21.5, -21.6], [-20.5, -22.0]], { mat: 'dBrass', form: 'cylx', sep: 1.6, bias: 0.25 });
        f.shape([[-15.5, -35.2], [16.8, -34.6], [17.8, -32.6], [-16.6, -33.2]], { mat: 'dBrass', form: 'cylx', sep: 1.6, bias: 0.25 });
        /* 梵鐘の乳（イボ突起） */
        const pts = []; for (let r = 0; r < 2; r++) for (let c = 0; c < 5; c++) pts.push([-10 + c * 5.2, -39 + r * 3.0]);
        rivetLine(f, pts, 'dBrass', hi);
        /* 目の真鍮丸枠 */
        for (const [ex, ey, er] of [[-2.5, -29.2, 4.4], [11.8, -29.0, 3.8]]) {
          f.ell(ex, ey, er, er * 0.92, { mat: 'dBrass', form: 'sphere', sep: 4, cast: 1.4, castA: 1.1 });
        }
      });
      part('龍頭', () => {
        f.tube([[-5.0, -40.5, 2.0], [-4.2, -44.8, 2.0], [4.2, -44.8, 2.0], [5.0, -40.5, 2.0]], { mat: 'dBrass', sep: 8, cast: 1.6, castA: 1.2, refl: RF });
        f.ell(0, -45.2, 2.6, 1.3, { mat: 'dBrass', lvl: 6, sep: 1 });
      });
      part('目', () => {
        drawBossEye(f, -2.0, -29.2, p.eye, 'optic', EK, hi);
        drawBossEye(f, 12.2, -29.0, p.eye, 'far', EK, hi);
      });
      f.pop();
      part('手前脚', () => { drawLeg(-15, 0, 0); drawLeg(10, PI, 0); });
      part('衝撃', () => {
        if (p.wave > 0.1) {
          for (let i = 0; i < 2; i++) {
            const x = 25 + i * 7 * p.wave;
            f.line([[x, -30], [x + 4, -18], [x, -7]], { mat: 'dEye', lvl: 6 - i, w: 1.5 });
          }
        }
      });
      part.go(); f.pop();
    }
    const anims = mkBossAnims(base, {
      idle: t => ({ jaw: max(0, S(t - 0.8)) * 0.2 }),
      walk: t => ({ jaw: max(0, S(t * 2)) * 0.12 }),
      atkKeys: [
        { t: 0 },
        { t: 260, e: 'o', p: { x: -2.5, y: 1.5, tilt: -0.10, jaw: 0.25, lag: 1.0 } },
        { t: 480, e: 'io', p: { x: -3.8, y: 2.0, tilt: -0.13, br: 1.2, jaw: 0.95, eye: 3, lag: 2.0 } },
        { t: 600, e: 'i', p: { x: 4.2, y: -1.5, tilt: 0.08, br: -1.0, jaw: 1.0, wave: 1.0, eye: 3, lag: 2.9 } },
        { t: 740, e: 'o', p: { x: 5.0, y: 1.6, tilt: 0.10, jaw: 0.85, wave: 0.9, lag: 3.6 } },
        { t: 960, e: 'io', p: { x: 2.0, y: 0.5, tilt: 0.03, jaw: 0.25, wave: 0.2, eye: 0, lag: 4.8 } },
        { t: 1260, e: 'io', p: Object.assign({}, base, { lag: P2 }) }
      ]
    });
    SL.chars.douran = { w: 116, h: 80, ox: 54, oy: 66, draw, base, step: 20, anims };
    BODY.douran = [44, 47]; KIT.douran = { c: 'Y', s: [60, 12, 0], blow: [600, 42, -18], tall: 47 };
  })();

  /* ============================================================================
     B3. 縄張り主ライゴウ（雷電を纏う重機虎・山吹琥珀×雷電紺鉄×紅眼・専用15色 rai）
     ============================================================================ */
  (() => {
    const Z = { 奥脚: 10, 尾: 15, 胴: 30, 手前奥脚: 35, 頭: 55, 顎: 50, 角: 65, 目: 75, 前脚: 80, 電撃: 90 };
    const EK = mkEyeKey(['raIron'], ['raArmor', 2], ['raEye', 4], ['raEye']);
    const RF = ['raRefl', -0.42, 3];
    const base = { x: 0, y: 0, hx: 0, hy: 0, br: 0, tilt: 0, jaw: 0, paw: 0, w: 0, v: 0, lag: 0, eye: 0, bolt: 0 };
    function draw(f, p) {
      p = Object.assign({}, base, p); const hi = f.scl() > 1.5, part = SL.stack(f, Z);
      f.push().move(56 + p.x, 64);
      const by = p.y, sw = S(p.lag);
      const mkLeg = (hx, hy, ph, back) => {
        const q = gaitFoot(p.w, ph, 6.0 * p.v, 4.2 * p.v);
        const mx = hx + q[0] * 0.45 - 2.2, my = (hy + q[1]) * 0.5 - 1;
        const fx = hx + q[0], fy = -2.2 + q[1];
        f.tube([[hx, hy, 3.6], [mx, my, 2.7], [fx, fy, 2.3]], { mat: back ? 'raBack' : 'raArmor', sep: 9, cast: back ? 0 : 2.2, castA: 1.5, refl: RF, bias: back ? -0.35 : 0.1 });
        f.shape([[fx - 3.6, fy - 1.5], [fx + 4.4, fy - 1.4], [fx + 6.2, fy + 2.0], [fx - 3.4, fy + 2.0]], { mat: back ? 'raBack' : 'raIron', form: 'cyly', sep: 4, bias: back ? -0.3 : 0.1 });
        if (!back) f.line([[fx + 4.2, fy + 0.8], [fx + 6.8, fy + 1.6]], { mat: 'raClaw', lvl: 5, w: 1.2 });
      };
      part('奥脚', () => { mkLeg(-12, -16 + by, PI, 1); mkLeg(11, -17 + by, 0, 1); });
      /* 絶縁コイル尾＋蓄電球 */
      part('尾', () => {
        const tx = -24 + sw * 2.2, ty = -35 + by + C(p.lag) * 1.8;
        f.tube([[-17, -21 + by, 2.4], [-26, -24 + by + sw, 2.0], [-28, -32 + by + sw * 1.6, 1.6], [tx, ty, 1.3]], { mat: 'raIron', sep: 8, refl: RF, tex: (X, Y, u) => ((u * 8) % 1 < 0.35 ? 1.5 : -0.7) });
        f.ell(tx + 1.0, ty - 0.8, 2.6, 2.5, { mat: 'raEye', lvl: 6, sep: 1.5 });
      });
      /* 低重心・3/4斜め虎ボディ＋紺鉄虎縞装甲 */
      part('胴', () => {
        const sq = 1 + p.br * 0.03;
        f.shape([[-20, -16 + by], [-19, -26 * sq + by], [-7, -30.5 * sq + by], [9, -30 * sq + by], [17, -23 + by], [15, -13 + by], [-4, -12 + by]], { mat: 'raArmor', form: 'cyly', sep: 9, cast: 2.5, castA: 1.5, refl: RF, tex: (X, Y) => (Math.abs((X + 20) % 7.5) < 2.2 && Y < -16 + by ? -1.4 : 0) });
        /* 肩装甲の段差と紺鉄縞 */
        f.shape([[2, -29 + by], [14, -27 + by], [17, -18 + by], [6, -16 + by]], { mat: 'raArmor', form: 'sphere', sep: 2.2, cast: 1.8, castA: 1.2, refl: RF, bias: 0.25 });
        for (let i = 0; i < 4; i++) {
          const sx = -14 + i * 6.5;
          f.shape([[sx, -29 + by], [sx + 3.2, -29.5 + by], [sx + 1.4, -20 + by + (i & 1) * 2]], { mat: 'raIron', on: 'raArmor', lvl: 2, sep: 0 });
        }
      });
      part('手前奥脚', () => { mkLeg(-15, -16 + by, 0, 0); });
      /* 猛虎機械頭部（3/4斜め・角耳・雷角・可動下顎） */
      f.push().move(19 + p.hx, -28 + p.hy + by).turn(p.tilt);
      const j = p.jaw * 4.5;
      part('顎', () => {
        f.shape([[-2, 3 + j * 0.2], [11, 2 + j * 0.2], [10, 6.2 + j], [-1, 6.5 + j * 0.6]], { mat: 'raIron', form: 'cyly', sep: 8, refl: RF });
        for (let i = 0; i < 3; i++) f.shape([[2 + i * 3.2, 2.5], [4.2 + i * 3.2, 2.5], [3.1 + i * 3.2, 5.6]], { mat: 'raClaw', lvl: 6, sep: 1 });
      });
      part('頭', () => {
        f.shape([[-9, -4], [-4, -10.5], [5, -10], [13.5, -5.5], [14.5, 1.5], [7, 4.2], [-5, 3.8], [-10, 0]], { mat: 'raArmor', form: 'sphere', sep: 9, cast: 2.4, castA: 1.5, refl: RF });
        /* 金属たてがみ頬装甲＋耳 */
        f.shape([[-9.5, -5], [-13, -10.5], [-5, -9.5]], { mat: 'raIron', sep: 4, bias: -0.2 });
        f.shape([[-3, -9.5], [-1, -15.5], [3.2, -9.8]], { mat: 'raArmor', sep: 6, bias: 0.1 });
        f.shape([[3.5, -9.2], [6.5, -14.8], [8.8, -8.5]], { mat: 'raBack', sep: 6, bias: -0.25 });
        /* 額バイザー */
        f.shape([[0, -5.2], [11.5, -3.5], [10.5, 0.5], [1, 0.2]], { mat: 'raIron', lvl: 1, sep: 1.4 });
      });
      part('角', () => {
        f.tube([[1.5, -9.5, 1.8], [-1.5, -14.0, 1.4], [2.8, -16.2, 1.1], [0.5, -19.2, 0.65]], { mat: 'raEye', sep: 7, bias: 0.4 });
      });
      part('目', () => {
        drawBossEye(f, 3.2, -2.5, p.eye, 'fierce', EK, hi);
        drawBossEye(f, 10.2, -1.8, p.eye, 'far', EK, hi);
      });
      f.pop();
      /* 手前右前脚（攻撃時は鋭く斬り裂く爪の一撃！） */
      part('前脚', () => {
        if (p.paw > 0.05) {
          const k = p.paw;
          f.tube([[10, -18 + by, 3.8], [19 + k * 8, -19 + by - k * 3, 2.9], [25 + k * 14, -12 + by + k * 4, 2.5]], { mat: 'raArmor', sep: 9, cast: 2.5, castA: 1.5, refl: RF });
          for (const d of [-1, 0, 1]) f.line([[26 + k * 14, -12 + by + k * 4 + d * 1.8], [33 + k * 16, -9 + by + k * 5 + d * 2.4]], { mat: 'raClaw', lvl: 6, w: 1.4 });
        } else mkLeg(10, -17 + by, PI, 0);
      });
      part('電撃', () => {
        if (p.bolt > 0.1) {
          for (let i = 0; i < 3; i++) {
            const x0 = 26 + i * 5;
            f.line([[x0, -32 + i * 2], [x0 + 10 * p.bolt, -18], [x0 + 5 * p.bolt, -5]], { mat: 'raEye', lvl: 6, w: 1.6 });
          }
        }
      });
      part.go(); f.pop();
    }
    const anims = mkBossAnims(base, {
      idle: t => ({ jaw: max(0, S(t - 1.0)) * 0.18 }),
      walk: t => ({ y: -Math.abs(S(t)) * 2.2, hx: C(t) * 1.5, tilt: 0.05 + S(t) * 0.04 }),
      atkKeys: [
        { t: 0 },
        { t: 230, e: 'o', p: { x: -4.5, y: 2.4, hx: -2.5, tilt: -0.14, jaw: 0.4, lag: 1.0 } },
        { t: 440, e: 'io', p: { x: -6.0, y: 3.0, hx: -3.2, tilt: -0.18, br: 1.2, jaw: 0.85, eye: 3, lag: 2.0 } },
        { t: 560, e: 'i', p: { x: 6.5, y: -1.5, hx: 4.5, tilt: 0.12, br: -1.0, jaw: 1.0, paw: 1.0, bolt: 0.9, eye: 3, lag: 2.9 } },
        { t: 720, e: 'o', p: { x: 7.5, y: 0.5, hx: 5.0, tilt: 0.14, jaw: 0.9, paw: 1.0, bolt: 1.0, lag: 3.6 } },
        { t: 940, e: 'io', p: { x: 3.0, y: 0.8, hx: 1.8, tilt: 0.04, jaw: 0.25, paw: 0.35, bolt: 0.2, eye: 0, lag: 4.8 } },
        { t: 1260, e: 'io', p: Object.assign({}, base, { lag: P2 }) }
      ]
    });
    SL.chars.raigou = { w: 120, h: 78, ox: 56, oy: 64, draw, base, step: 24, anims };
    BODY.raigou = [46, 46]; KIT.raigou = { c: 'Y', s: [64, 12, 2], blow: [560, 48, -18], tall: 46 };
  })();

  /* ============================================================================
     B4. 留守番のヴェルダ（深紫ベルベット外套×陶磁肌×真鍮鍵杖×吊り灯・専用15色 ver）
     ============================================================================ */
  (() => {
    const Z = { 吊り灯腕: 10, 奥袖: 18, 裏地: 22, 外套: 30, エプロン: 40, 頭: 55, ボンネット: 65, 目: 75, 手前腕: 85, 鍵杖: 90, 吊り灯: 95 };
    const EK = mkEyeKey(['veCloak'], ['vePorc', 2], ['veEye', 4], ['veEye']);
    const RF = ['veRefl', -0.42, 3];
    const base = { x: 0, y: 0, hx: 0, hy: 0, br: 0, tilt: 0, arm: 0, lag: 0, w: 0, v: 0, eye: 0, glow: 0 };
    function draw(f, p) {
      p = Object.assign({}, base, p); const hi = f.scl() > 1.5, part = SL.stack(f, Z);
      f.push().move(50 + p.x, 66);
      const by = -0.5 + p.y + S(p.lag) * 1.0, sw = S(p.lag - 0.8) * 1.8;
      /* 背面から頭上へ伸びる鉄ランタンアーム */
      const lx = -10 + p.hx * 0.6 + sw * 0.5, ly = -38.5 + by;
      part('吊り灯腕', () => {
        f.tube([[-6, -28 + by, 1.3], [-13, -34.5 + by, 1.2], [-12, -40.8 + by, 1.0], [lx + 2, ly - 2.2, 0.9]], { mat: 'veBack', sep: 6, refl: RF });
      });
      part('奥袖', () => {
        f.tube([[-7, -26 + by, 2.4], [-13, -19.5 + by, 2.0], [-7, -14.5 + by, 1.8]], { mat: 'veBack', sep: 8, bias: -0.3, refl: RF });
      });
      /* 裾裏地と深紫ドレープ外套（曲面ひだ tex ＋ 真鍮縁装飾） */
      part('裏地', () => {
        f.shape([[-16 + sw, -1.5], [16 + sw, -1.5], [12, -10 + by], [-12, -10 + by]], { mat: 'veEye', lvl: 1, sep: 0 });
      });
      part('外套', () => {
        f.shape([[-8, -27 + by], [-12, -17.5 + by], [-17 + sw, -2.5], [-8 + sw * 0.7, -1.2], [6 + sw * 0.7, -1.2], [16 + sw, -2.8], [11, -17.5 + by], [8, -27 + by]], { mat: 'veCloak', form: 'cylx', sep: 9, cast: 2.2, castA: 1.4, refl: RF, tex: SL.tx.fold(4.8, 3.2, p.lag * 0.5), grain: 0.65 });
        for (let i = 0; i < 5; i++) f.ell(-13 + i * 6.5 + sw * 0.9, -2.8, 2.0, 1.1, { mat: 'veBrass', lvl: 5, sep: 1 });
      });
      /* 陶磁色の前掛けエプロン＋レース縁 */
      part('エプロン', () => {
        f.shape([[-4, -25 + by], [-6 + sw * 0.5, -2.2], [6 + sw * 0.5, -2.2], [4.5, -25 + by]], { mat: 'vePorc', form: 'cylx', sep: 6, cast: 1.4, castA: 1.1, bias: 0.15 });
        f.shape([[-7, -26 + by], [7, -26 + by], [9, -22.5 + by], [-9, -22.5 + by]], { mat: 'vePorc', form: 'cyly', sep: 5, cast: 1.8, castA: 1.3 });
      });
      /* 陶磁器オートマタ頭部＋貴婦人ボンネット */
      f.push().move(1.2 + p.hx, -32.6 + p.hy + by).turn(p.tilt);
      part('頭', () => {
        f.shape([[-7.0, -2.0], [-5.8, -7.2], [1.0, -8.5], [7.2, -6.4], [8.0, -0.5], [6.4, 5.2], [0.5, 6.6], [-5.4, 4.5]], { mat: 'vePorc', form: 'sphere', sep: 9, cast: 2.2, castA: 1.4, refl: RF });
        f.shape([[-3.0, -3.2], [3.5, -3.6], [7.6, -1.5], [7.0, 3.2], [1.5, 4.2], [-3.2, 2.4]], { mat: 'veCloak', lvl: 0, sep: 1.4 });
      });
      part('ボンネット', () => {
        f.shape([[-9.2, -3.5], [-8.0, -9.6], [-1.0, -11.4], [7.2, -9.8], [8.5, -4.6], [2.5, -6.5], [-5.2, -5.0]], { mat: 'veCloak', form: 'sphere', sep: 8, cast: 2.0, castA: 1.4, refl: RF });
        for (let i = 0; i < 4; i++) f.ell(-6.2 + i * 4.2, -6.8 - (i & 1) * 0.8, 2.0, 1.6, { mat: 'vePorc', form: 'sphere', sep: 2.5, bias: 0.2 });
      });
      part('目', () => {
        drawBossEye(f, 0.5, -0.2, p.eye, 'optic', EK, hi);
        drawBossEye(f, 6.2, -0.1, p.eye, 'far', EK, hi);
      });
      f.pop();
      /* 手前右腕＋大鍵杖 */
      const a = p.arm, hx2 = 11 + (a > 0 ? a * 12 : a * 3), hy2 = -20 + by + (a < 0 ? a * 9 : -a * 2);
      part('手前腕', () => {
        f.tube([[7, -26 + by, 2.5], [11 + a * 3, -22 + by, 2.1], [hx2, hy2, 1.9]], { mat: 'veCloak', sep: 8, cast: 2.2, castA: 1.4, refl: RF });
        f.ell(hx2, hy2, 2.0, 1.9, { mat: 'vePorc', lvl: 5, sep: 2 });
      });
      part('鍵杖', () => {
        const kx = hx2 + 13 + max(0, a) * 5, ky = hy2 - 4 + (a < 0 ? a * 5 : 0);
        f.tube([[hx2 - 3, hy2 + 1.5, 1.3], [kx, ky, 1.2]], { mat: 'veBrass', sep: 7, bias: 0.25 });
        f.ell(hx2 - 4, hy2 + 2.5, 2.8, 2.8, { mat: 'veBrass', form: 'sphere', sep: 4 });
        f.ell(hx2 - 4, hy2 + 2.5, 1.1, 1.1, { mat: 'veCloak', lvl: 0, sep: 0 });
        f.rect(kx - 4.5, ky, 1.8, 4.2, { mat: 'veBrass', lvl: 5, sep: 1 });
        f.rect(kx - 1.6, ky - 0.6, 1.8, 4.8, { mat: 'veBrass', lvl: 6, sep: 1 });
      });
      /* 頭上の琥珀ランタン */
      part('吊り灯', () => {
        const swing = sw * 0.6;
        f.shape([[lx - 2.6 + swing, ly], [lx + 2.6 + swing, ly], [lx + 3.4 + swing, ly + 6.5], [lx - 3.4 + swing, ly + 6.5]], { mat: 'veEye', lvl: p.glow > 0.3 ? 7 : 5, sep: 4 });
        f.shape([[lx - 3.6 + swing, ly - 1.4], [lx + 3.6 + swing, ly - 1.4], [lx + 2.2 + swing, ly + 0.5], [lx - 2.2 + swing, ly + 0.5]], { mat: 'veBrass', lvl: 5, sep: 2 });
        f.shape([[lx - 3.2 + swing, ly + 6.2], [lx + 3.2 + swing, ly + 6.2], [lx + 1.8 + swing, ly + 7.8], [lx - 1.8 + swing, ly + 7.8]], { mat: 'veBrass', lvl: 4, sep: 2 });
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
     B5. 拾い主ユラナギ（群青翼装甲×真鍮嘴鉤爪×碧胸窓×宝物抱え・専用15色 yur）
     ============================================================================ */
  (() => {
    const Z = { 奥翼: 10, 奥脚: 20, 胴: 30, 胸窓: 40, 手前脚: 50, 頭: 60, 嘴: 68, 目: 75, 手前翼: 80, 拾い物: 85 };
    const EK = mkEyeKey(['yuPlume'], ['yuGold', 3], ['yuEye', 4], ['yuEye']);
    const RF = ['yuRefl', -0.42, 3];
    const base = { x: 0, y: 0, hx: 0, hy: 0, br: 0, tilt: 0, wing: 0, claw: 0, lag: 0, w: 0, v: 0, eye: 0 };
    function draw(f, p) {
      p = Object.assign({}, base, p); const hi = f.scl() > 1.5, part = SL.stack(f, Z);
      f.push().move(56 + p.x, 66);
      const by = -2.0 + p.y + S(p.lag) * 1.4, fl = S(p.lag * 2) * 3.5 + p.wing * 7.5;
      const drawWing = (dir, back) => {
        const mat = back ? 'yuBack' : 'yuPlume';
        for (let i = 0; i < 4; i++) {
          const bx = dir * 5, by0 = -25 + by + i * 2.2;
          const tx = dir * (16 + i * 4.8), ty = -34 + by + i * 3.8 - fl * (0.45 + i * 0.18);
          f.shape([[bx, by0], [tx, ty], [tx + dir * 3.5, ty + 4.5], [tx - dir * 1.5, ty + 9.2], [bx, by0 + 5.2]], { mat, form: 'cyly', sep: 7, cast: back ? 0 : 2.0, castA: 1.3, refl: RF, bias: back ? -0.3 : (i & 1 ? 0.15 : -0.1) });
        }
      };
      part('奥翼', () => drawWing(1, 1));
      /* 鉄の鉤爪脚2本（攻撃時は前脚が鋭く奪い取る） */
      const mkTalon = (tx, ty, mat) => {
        for (const d of [-1, 0, 1]) f.line([[tx, ty], [tx + d * 3.2 + 1.5, ty + 3.4]], { mat, lvl: 5, w: 1.3 });
      };
      part('奥脚', () => {
        f.tube([[-4, -12 + by, 2.0], [-7, -7 + by, 1.6], [-5, -3.5 + by * 0.4, 1.3]], { mat: 'yuBack', sep: 7 });
        mkTalon(-5, -3.5 + by * 0.4, 'yuGold');
      });
      part('胴', () => {
        f.shape([[-9, -29 + by], [-10, -17 + by], [-3.5, -9 + by], [5, -9 + by], [10.5, -17 + by], [9.5, -29 + by], [0, -32 + by]], { mat: 'yuPlume', form: 'sphere', sep: 9, cast: 2.2, castA: 1.4, refl: RF });
      });
      part('胸窓', () => {
        f.ell(2.5, -19.5 + by, 5.4, 6.2, { mat: 'yuGold', form: 'sphere', sep: 4 });
        f.ell(2.8, -19.5 + by, 3.8, 4.6, { mat: 'yuGlass', lvl: 3, sep: 0 });
        f.ell(1.4, -21.5 + by, 1.3, 1.8, { mat: 'yuEye', lvl: 6, sep: 0 });
        f.ell(3.5, -18.5 + by, 1.5, 1.5, { mat: 'yuRefl', lvl: 4, sep: 0 });
      });
      part('手前脚', () => {
        const k = p.claw;
        const kx = 4 + k * 14, ky = -6 + by - k * 3;
        const fx = 6 + k * 21, fy = -2.8 + by * 0.4 - k * 5;
        f.tube([[4, -12 + by, 2.2], [kx, ky, 1.8], [fx, fy, 1.5]], { mat: 'yuPlume', sep: 8, cast: 1.8, castA: 1.3, refl: RF });
        mkTalon(fx, fy, 'yuGold');
      });
      /* フクロウ怪鳥頭＋冠羽＋曲がった真鍮嘴 */
      f.push().move(2.5 + p.hx, -32.2 + p.hy + by).turn(p.tilt);
      part('頭', () => {
        f.shape([[-8, -1], [-6, -7.2], [1, -8.8], [8.2, -6.5], [9.5, -0.5], [7.2, 5.0], [0, 6.2], [-6.8, 4.0]], { mat: 'yuPlume', form: 'sphere', sep: 9, cast: 2.2, castA: 1.4, refl: RF });
        for (let i = 0; i < 3; i++) f.shape([[-5 + i * 3.5, -7.2], [-11 + i * 4.2, -12.6 + i * 1.0], [-1 + i * 3.5, -8.2]], { mat: i & 1 ? 'yuGold' : 'yuPlume', sep: 5 });
        f.shape([[-2.5, -3.5], [8.5, -3.0], [7.8, 2.4], [-2.0, 2.2]], { mat: 'yuBack', lvl: 0, sep: 1.4 });
      });
      part('嘴', () => {
        f.shape([[7.8, -1.5], [15.5, 1.0], [13.5, 4.2], [7.5, 2.6]], { mat: 'yuGold', form: 'cyly', sep: 7, cast: 1.5, castA: 1.2 });
      });
      part('目', () => {
        drawBossEye(f, 1.2, -0.5, p.eye, 'fierce', EK, hi);
        drawBossEye(f, 7.0, -0.4, p.eye, 'far', EK, hi);
      });
      f.pop();
      /* 手前の翼＋内側に抱えた落とし物（懐中時計・紅石・小瓶） */
      part('手前翼', () => drawWing(-1, 0));
      part('拾い物', () => {
        const y0 = -24 + by - fl * 0.45;
        f.ell(-14, y0, 2.3, 2.3, { mat: 'yuGold', lvl: 6, sep: 2 });
        f.ell(-20, y0 + 3.5, 2.0, 1.8, { mat: 'yuRefl', lvl: 5, sep: 2 });
        f.ell(-25, y0 + 6.5, 1.8, 2.2, { mat: 'yuGlass', lvl: 5, sep: 2 });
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
     B6. 止まらずのガンテツ（重装甲蒸気機関竜・黒鉄×煉瓦朱×真鍮×灼熱炉心・専用15色 gan）
     ============================================================================ */
  (() => {
    const Z = { 奥車輪: 10, 煙: 15, 運転室: 25, ボイラー: 35, 煙突: 45, 排障器: 55, 顔面: 65, 目: 75, 手前車輪: 80, ロッド: 88 };
    const EK = mkEyeKey(['gaIron'], ['gaBrass', 3], ['gaFire', 4], ['gaFire']);
    const RF = ['gaRefl', -0.42, 3];
    const base = { x: 0, y: 0, hx: 0, hy: 0, br: 0, tilt: 0, jaw: 0, w: 0, v: 0, lag: 0, eye: 0, puff: 0 };
    function draw(f, p) {
      p = Object.assign({}, base, p); const hi = f.scl() > 1.5, part = SL.stack(f, Z);
      f.push().move(58 + p.x, 64);
      const by = p.y, w = p.w;
      const wheel = (wx, r, back) => {
        f.ell(wx, -r, r, r, { mat: back ? 'gaBack' : 'gaRed', form: 'sphere', sep: 8, cast: back ? 0 : 1.5, castA: 1.2 });
        f.ell(wx, -r, r * 0.56, r * 0.56, { mat: back ? 'gaBack' : 'gaIron', form: 'sphere', sep: 1.4 });
        f.ell(wx, -r, r * 0.22, r * 0.22, { mat: 'gaBrass', lvl: 6, sep: 0 });
        for (let i = 0; i < 4; i++) {
          const a = w + i * PI / 2;
          f.line([[wx, -r], [wx + C(a) * r * 0.8, -r + S(a) * r * 0.8]], { mat: 'gaBrass', lvl: 4, w: 1 });
        }
      };
      part('奥車輪', () => { wheel(-17, 6.2, 1); wheel(-4, 6.2, 1); wheel(9, 6.2, 1); });
      f.push().move(0, by).turn(p.tilt, 0, -6);
      /* 煙突からの層状スチーム煙（位相遅れ） */
      part('煙', () => {
        const n = p.puff > 0.2 ? 4 : 3;
        for (let i = 0; i < n; i++) {
          const u = ((p.lag / P2) * 1.4 + i / n) % 1;
          f.ell(8 - u * (14 + p.puff * 8), -40 - u * 8, 2.2 + u * 3.0, 1.8 + u * 2.2, { mat: 'gaIron', lvl: 6 - Math.round(u * 2), sep: 3, bias: 0.2 });
        }
      });
      /* 後部運転室（3/4斜め屋根・暖灯窓） */
      part('運転室', () => {
        f.shape([[-27, -10], [-27, -34], [-11, -34], [-10, -10]], { mat: 'gaIron', form: 'cylx', sep: 9, cast: 2.2, castA: 1.4, refl: RF, tex: plateTex(5, -0.7) });
        f.shape([[-29, -34], [-26, -38.5], [-10, -38.5], [-8.5, -34]], { mat: 'gaRed', form: 'cyly', sep: 7, cast: 1.8, castA: 1.3 });
        f.shape([[-23.5, -31], [-14, -31], [-14, -22.5], [-23.5, -22.5]], { mat: 'gaFire', lvl: 5, sep: 1.5 });
        f.line([[-22, -29.5], [-16, -29.5]], { mat: 'gaFire', lvl: 7, w: 1 });
      });
      /* リベット円筒ボイラー胴＋真鍮帯＋蒸気ドーム */
      part('ボイラー', () => {
        const sq = 1 + p.br * 0.025;
        f.shape([[-12, -31 * sq], [15, -31 * sq], [19, -21], [15, -10], [-12, -10]], { mat: 'gaIron', form: 'cyly', sep: 9, cast: 2.4, castA: 1.5, refl: RF, tex: plateTex(6, -0.8) });
        for (const bx of [-5, 4]) f.shape([[bx, -31.2 * sq], [bx + 2.4, -31.2 * sq], [bx + 2.4, -10], [bx, -10]], { mat: 'gaBrass', form: 'cyly', sep: 1.8, bias: 0.25 });
        f.ell(-4, -32.2 * sq, 4.4, 3.4, { mat: 'gaBrass', form: 'sphere', sep: 7, cast: 1.6, castA: 1.2 });
        rivetLine(f, [[-9, -28], [-1, -28], [8, -28], [-9, -14], [8, -14]], 'gaBrass', hi);
      });
      part('煙突', () => {
        f.tube([[8.5, -31, 2.8], [9.0, -39.5, 3.6]], { mat: 'gaIron', sep: 8, cast: 1.8, castA: 1.3, refl: RF });
        f.ell(9.0, -40.2, 4.8, 1.8, { mat: 'gaBrass', form: 'sphere', sep: 4, bias: 0.25 });
      });
      /* 煉瓦朱の斜め排障器（カウキャッチャー） */
      part('排障器', () => {
        const lung = p.jaw * 3.5;
        f.shape([[12, -10], [24, -11], [31 + lung, -0.5], [10, -0.5]], { mat: 'gaRed', form: 'cylx', sep: 9, cast: 2.0, castA: 1.4, refl: RF });
        for (let i = 0; i < 4; i++) f.line([[14 + i * 3.2, -9.5], [15 + i * 4.5 + lung * 0.5, -1.2]], { mat: 'gaIron', lvl: 1, w: 1 });
      });
      /* 機関竜の煙室顔面＋灼熱石炭炉の顎 */
      part('顔面', () => {
        f.ell(16.5, -21, 9.6, 10.6, { mat: 'gaIron', form: 'sphere', sep: 9, cast: 2.2, castA: 1.5, refl: RF });
        f.ell(18.2, -21, 7.6, 8.2, { mat: 'gaBrass', form: 'sphere', sep: 2.2, bias: 0.2 });
        f.ell(18.8, -21, 6.0, 6.6, { mat: 'gaIron', lvl: 0, sep: 0 });
        /* 灼熱炉心グリル口 */
        const j = p.jaw * 2.5;
        f.shape([[13.5, -18.5], [23.8, -18.5], [22.6, -14.8 + j], [14.6, -14.8 + j]], { mat: 'gaFire', lvl: 5 + Math.round(p.jaw * 2), sep: 1 });
        for (let i = 0; i < 4; i++) f.line([[15.5 + i * 2.3, -18.5], [15.5 + i * 2.3, -15.0 + j]], { mat: 'gaIron', lvl: 1, w: 1 });
      });
      part('目', () => {
        drawBossEye(f, 16.0, -23.4, p.eye, 'optic', EK, hi);
        drawBossEye(f, 22.8, -23.0, p.eye, 'far', EK, hi);
      });
      f.pop();
      /* 手前駆動輪3連＋往復連結ピストンロッド */
      part('手前車輪', () => { wheel(-19, 6.5, 0); wheel(-6, 6.5, 0); wheel(7, 6.5, 0); });
      part('ロッド', () => {
        const rx = C(w) * 3.2, ry = S(w) * 3.2;
        f.line([[-19 + rx, -6.5 + ry], [7 + rx, -6.5 + ry]], { mat: 'gaBrass', lvl: 6, w: 2.2 });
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
    BODY.gantetsu = [52, 45]; KIT.gantetsu = { c: 'R', s: [64, 12, 0], blow: [600, 48, -18], tall: 45 };
  })();

  /* ============================================================================
     B7. 積算のセキカン（重機クレーン機関竜・安全山吹×濃紺トラス×警戒朱・専用15色 sek）
     ============================================================================ */
  (() => {
    const Z = { 尾: 10, キャタピラ: 20, 重機胴: 30, 操縦室: 40, クレーン首: 50, 吊り鉤: 58, 竜頭: 70, 顎: 65, 目: 80, 前腕: 85 };
    const EK = mkEyeKey(['skIron'], ['skYel', 2], ['skEye', 2], ['skEye']);
    const RF = ['skRefl', -0.42, 3];
    const base = { x: 0, y: 0, hx: 0, hy: 0, br: 0, tilt: 0, jaw: 0, arm: 0, w: 0, v: 0, lag: 0, eye: 0 };
    function draw(f, p) {
      p = Object.assign({}, base, p); const hi = f.scl() > 1.5, part = SL.stack(f, Z);
      f.push().move(58 + p.x, 66);
      const by = p.y, a = p.arm, sw = S(p.lag);
      /* 鉄骨カウンターウェイト尾 */
      part('尾', () => {
        f.tube([[-17, -14 + by, 3.0], [-25, -15 + by + sw, 2.3], [-32, -21 + by + sw * 1.6, 1.7]], { mat: 'skBack', sep: 8, refl: RF, tex: (X, Y, u) => ((u * 8) % 1 < 0.35 ? -1.4 : 0) });
        f.shape([[-34, -22 + by + sw * 1.6], [-32, -29 + by + sw * 1.6], [-28, -21 + by + sw * 1.6]], { mat: 'skIron', sep: 6 });
      });
      /* 重装甲キャタピラ履帯（接地 y = 0） */
      part('キャタピラ', () => {
        f.shape([[-20, -10.5], [14, -10.5], [18, -5.5], [14, -0.5], [-20, -0.5], [-24, -5.5]], { mat: 'skIron', form: 'cyly', sep: 9, cast: 1.5, castA: 1.2, refl: RF });
        for (let i = 0; i < 4; i++) f.ell(-16 + i * 9.5, -5.5, 3.2, 3.2, { mat: 'skYel', form: 'sphere', sep: 2, bias: -0.2 });
        for (let i = 0; i < 7; i++) {
          const lx = -19 + (((i * 5.2 + p.w * 2.5) % 34) + 34) % 34;
          f.rect(lx, -1.2, 2.2, 1.0, { mat: 'skIron', lvl: 6 });
          f.rect(14 - (lx + 19), -10.6, 2.2, 1.0, { mat: 'skIron', lvl: 6 });
        }
      });
      /* 安全山吹クレーン胴＋警戒斜線帯＋後部機関室 */
      part('重機胴', () => {
        f.shape([[-21, -11 + by], [-20, -25 + by], [6, -25 + by], [12, -17 + by], [11, -10 + by]], { mat: 'skYel', form: 'cyly', sep: 9, cast: 2.2, castA: 1.4, refl: RF, tex: plateTex(6, -0.7) });
        for (let i = 0; i < 5; i++) f.shape([[-18 + i * 5.2, -10.5 + by], [-15.5 + i * 5.2, -14.2 + by], [-13.5 + i * 5.2, -14.2 + by], [-16 + i * 5.2, -10.5 + by]], { mat: 'skIron', lvl: 1, sep: 0 });
        f.shape([[-24, -20 + by], [-24, -31 + by], [-12, -31 + by], [-12, -20 + by]], { mat: 'skIron', form: 'cylx', sep: 7, bias: -0.2 });
        f.line([[-22, -28 + by], [-14, -28 + by]], { mat: 'skRed', lvl: 4, w: 1.4 });
      });
      part('操縦室', () => {
        f.shape([[-6, -23 + by], [5, -23 + by], [7, -15 + by], [-6, -15 + by]], { mat: 'skEye', lvl: 4, sep: 3 });
        f.line([[-4, -17 + by], [1, -21.5 + by]], { mat: 'skEye', lvl: 7, w: 1.2 });
      });
      /* S字トラス構造のクレーン首 */
      const nx = 10 + p.hx + (a > 0 ? a * 9 : a * 6), ny = -35.8 + p.hy + by + (a > 0 ? a * 12 : a * 4);
      part('クレーン首', () => {
        f.tube([[-4, -24 + by, 3.8], [0 + a * 3, -31 + by + a * 6, 3.2], [nx - 3, ny + 2, 2.8]], { mat: 'skYel', sep: 9, cast: 2.2, castA: 1.4, refl: RF, tex: (X, Y, u) => ((u * 10) % 1 < 0.45 ? -1.5 : 0.4) });
        for (let i = 0; i < 3; i++) f.shape([[-5 + i * 2.5, -27 - i * 2.5 + by], [-10 + i * 2.5, -31 - i * 2 + by], [-1 + i * 2.5, -30 - i * 2.5 + by]], { mat: 'skIron', sep: 5 });
      });
      /* 首から揺れる紅鉄のクレーンフック（位相遅れ） */
      part('吊り鉤', () => {
        const fx = nx + 4 + sw * 2.0, fy = ny + 14 - max(0, a) * 3;
        f.line([[nx + 3, ny + 4], [fx, fy]], { mat: 'skIron', lvl: 5, w: 1 });
        f.tube([[fx, fy, 1.3], [fx + 3, fy + 2.5, 1.4], [fx + 0.5, fy + 5.2, 1.3], [fx - 2.2, fy + 3.2, 1.0]], { mat: 'skRed', sep: 6, bias: 0.25 });
      });
      /* クレーン竜の頭部＋鉄角＋下顎 */
      f.push().move(nx, ny).turn(p.tilt + a * 0.28);
      const j = p.jaw * 3.8;
      part('顎', () => {
        f.shape([[0, 3.5 + j * 0.2], [15, 4.0 + j * 0.3], [13.5, 7.2 + j], [1.5, 7.0 + j * 0.4]], { mat: 'skIron', form: 'cyly', sep: 7, refl: RF });
        for (let i = 0; i < 3; i++) f.shape([[4 + i * 3.5, 3.6], [6.2 + i * 3.5, 3.6], [5.1 + i * 3.5, 6.2]], { mat: 'skYel', lvl: 7, sep: 1 });
      });
      part('竜頭', () => {
        f.tube([[0, -3.5, 1.8], [-7, -7.2, 1.4], [-13, -6.5, 0.8]], { mat: 'skIron', sep: 7 });
        f.tube([[3, -4.0, 1.6], [-2, -8.5, 1.2], [-8, -9.8, 0.7]], { mat: 'skBack', sep: 6 });
        f.shape([[-6, -4.5], [4, -6.2], [14.5, -2.0], [18.5, 1.5], [16.5, 4.5], [3, 4.5], [-5.5, 3.5]], { mat: 'skYel', form: 'cyly', sep: 9, cast: 2.2, castA: 1.4, refl: RF });
        f.shape([[2, -3.5], [10.5, -1.5], [9.5, 1.8], [2.2, 1.4]], { mat: 'skIron', lvl: 0, sep: 1.2 });
      });
      part('目', () => { drawBossEye(f, 5.6, -1.0, p.eye, 'fierce', EK, hi); });
      f.pop();
      /* 油圧クレーン前腕＋3本爪 */
      part('前腕', () => {
        const px = 21 + max(0, a) * 11 - (a < 0 ? -a * 4 : 0), py = -11 + by - (a < 0 ? -a * 6 : 0);
        f.tube([[7, -16 + by, 2.6], [15 + max(0, a) * 6, -18 + by - (a < 0 ? -a * 4 : 0), 2.2], [px, py, 2.0]], { mat: 'skIron', sep: 8, cast: 2.0, castA: 1.4, refl: RF });
        for (const d of [-1, 0, 1]) f.tube([[px, py, 1.4], [px + 5.2, py + d * 2.8, 0.85]], { mat: 'skRed', sep: 5 });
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
     B8. 環状のメグリ（生成りホーロー連結電車龍×翡翠帯×真鍮パンタ角・専用15色 meg）
     ============================================================================ */
  (() => {
    const Z = { 蛇腹背骨: 10, 尾鰭: 15, 後車両: 25, 中車両: 35, 前車両: 45, 顎: 55, 竜頭: 65, 角髭: 75, 目: 80 };
    const EK = mkEyeKey(['mgBack'], ['mgJade', 2], ['mgEye', 4], ['mgEye']);
    const RF = ['mgRefl', -0.42, 3];
    const base = { x: 0, y: 0, hx: 0, hy: 0, br: 0, tilt: 0, jaw: 0, lunge: 0, w: 0, v: 0, lag: 0, eye: 0 };
    const spineP = p => {
      const d = max(0, p.lunge), u = p.lunge < 0 ? -p.lunge : 0;
      const hx = 14 + d * 12 - u * 6 + p.hx, hy = -34 - u * 3 + d * 10 + p.hy + p.y;
      const raw = [[-36, -22], [-31, -8], [-19, -5.5], [-6, -6.5], [6, -9], [11 + d * 3, -19], [9 + d * 5 - u * 3, -27 + d * 5], [hx - 4, hy + 2]];
      return { hx, hy, P: raw.map((q, i) => [q[0] + S(p.lag + i * 0.85) * (i < 3 ? 1.5 : 0.7), q[1] + C(p.lag * 1.5 + i * 0.9) * (i < 5 ? 0.7 : 0.9)]) };
    };
    SL.bossGeom.meguri = { spineP };
    function draw(f, p) {
      p = Object.assign({}, base, p); const hi = f.scl() > 1.5, part = SL.stack(f, Z);
      f.push().move(58 + p.x, 64);
      const { hx, hy, P } = spineP(p), d = max(0, p.lunge), u = p.lunge < 0 ? -p.lunge : 0;
      /* 連結蛇腹背骨 */
      part('蛇腹背骨', () => {
        f.tube(P.map((q, i) => [q[0], q[1], 2.5 + S(i / 7 * PI) * 0.8]), { mat: 'mgBack', sep: 8, refl: RF, tex: (X, Y, q) => ((q * 20) % 1 < 0.42 ? -1.4 : 0.4) });
      });
      part('尾鰭', () => {
        const T = P[0];
        f.shape([[T[0] + 2, T[1] + 2], [T[0] - 6, T[1] - 7], [T[0] + 1, T[1] - 5], [T[0] + 5, T[1] - 11], [T[0] + 4, T[1] + 1]], { mat: 'mgJade', form: 'cyly', sep: 7, refl: RF });
      });
      /* 5両の曲線ホーロー連結車両（奥→手前へ Z順管理） */
      const drawCar = i => {
        const A = P[i], B = P[i + 1], cx = (A[0] + B[0]) / 2, cy = (A[1] + B[1]) / 2, an = Math.atan2(B[1] - A[1], B[0] - A[0]);
        const cw = [4.8, 5.4, 5.8, 5.6, 5.2][i], ch = [3.6, 4.4, 5.0, 4.8, 4.4][i];
        f.push().move(cx, cy).turn(an);
        f.shape([[-2.2, -ch], [-4.5, -ch - 4.2], [2.4, -ch]], { mat: 'mgJade', sep: 5, bias: 0.25 });
        f.shape([[-cw, -ch + 1], [-cw + 1.5, -ch], [cw - 1.5, -ch], [cw, -ch + 1], [cw, ch - 1], [cw - 1.5, ch], [-cw + 1.5, ch], [-cw, ch - 1]], { mat: i < 2 ? 'mgBack' : 'mgHull', form: 'cyly', sep: 8, cast: 1.8, castA: 1.3, refl: RF });
        f.rect(-cw + 0.5, ch * 0.22, cw * 2 - 1, ch * 0.38, { mat: 'mgJade', lvl: i < 2 ? 3 : 4, sep: 0 });
        for (const qx of [-0.52, 0.14]) f.rect(cw * qx, -ch * 0.52, 3.0, 2.6, { mat: 'mgEye', lvl: 5, sep: 0.8 });
        f.pop();
      };
      part('後車両', () => { drawCar(0); drawCar(1); });
      part('中車両', () => { drawCar(2); drawCar(3); });
      part('前車両', () => { drawCar(4); });
      /* 流線型電車竜の頭部＋パンタグラフ真鍮角＋たなびく髭 */
      f.push().move(hx, hy).turn(p.tilt + d * 0.18 - u * 0.18);
      const j = p.jaw * 3.5;
      part('顎', () => {
        f.shape([[-2, 5.2], [14.5, 4.8 + j * 0.4], [12.5, 8.2 + j], [0, 8.5 + j * 0.4]], { mat: 'mgBack', form: 'cyly', sep: 7, refl: RF });
      });
      part('竜頭', () => {
        f.shape([[-8.5, -6.2], [3.5, -7.2], [13.5, -3.5], [19.5, 2.2], [17.8, 5.0], [-4.5, 5.8], [-9.2, 2.5]], { mat: 'mgHull', form: 'cyly', sep: 9, cast: 2.2, castA: 1.4, refl: RF });
        f.shape([[-8.5, 1.0], [18.5, 2.4], [17.8, 4.8], [-7.5, 4.2]], { mat: 'mgJade', lvl: 4, sep: 0 });
        f.shape([[1, -5.0], [10.5, -2.8], [11.5, 0.4], [1.2, -0.4]], { mat: 'mgBack', lvl: 0, sep: 1.2 });
        f.ell(16.5, 1.6, 1.5, 1.3, { mat: 'mgEye', lvl: 7, sep: 0 });
      });
      part('角髭', () => {
        f.tube([[-3.5, -5.8, 1.6], [-10.5, -10.5, 1.3], [-17.5, -9.5, 0.7]], { mat: 'mgBrass', sep: 7, bias: 0.25 });
        f.tube([[0.5, -6.5, 1.4], [-4.2, -12.0, 1.1], [-9.5, -14.0, 0.6]], { mat: 'mgBrass', sep: 6 });
        const ws = S(p.lag) * 2.0;
        f.tube([[13, 4.5, 0.9], [20, 7.2 + ws, 0.7], [25, 5.5 + ws * 1.4, 0.5]], { mat: 'mgBrass', sep: 5, bias: 0.3 });
      });
      part('目', () => {
        drawBossEye(f, 5.0, -2.4, p.eye, 'fierce', EK, hi);
        drawBossEye(f, 10.6, -1.6, p.eye, 'far', EK, hi);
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
    BODY.meguri = [54, 44]; KIT.meguri = { c: 'G', s: [64, 12, 0], blow: [580, 48, -20], tall: 44 };
  })();

  /* ============================================================================
     B9. 綴じ目のホコロビ（白亜の縫製翼竜・帆布翼×朱蒼仮縫い糸×裁ち鋏尾・専用15色 hok）
     ============================================================================ */
  (() => {
    const Z = { 奥翼: 10, 尾: 18, 脚: 28, 胴: 35, 手前翼: 48, 首: 58, 顎: 64, 竜頭: 72, 角: 78, 目: 84, 糸鞭: 92 };
    const EK = mkEyeKey(['hkIron'], ['hkBone', 2], ['hkEye', 2], ['hkEye']);
    const RF = ['hkRefl', -0.42, 3];
    const base = { x: 0, y: 0, hx: 0, hy: 0, br: 0, tilt: 0, wing: 0, jaw: 0, lunge: 0, lag: 0, w: 0, v: 0, eye: 0, thread: 0 };
    function draw(f, p) {
      p = Object.assign({}, base, p); const hi = f.scl() > 1.5, part = SL.stack(f, Z);
      f.push().move(58 + p.x, 66);
      const by = -4 + p.y + S(p.lag) * 1.5, fl = S(p.lag * 2) * 3.5 + p.wing * 7.5;
      const d = max(0, p.lunge), u = p.lunge < 0 ? -p.lunge : 0;
      const drawWing = (s, back) => {
        const bx = s * 4, by0 = -23 + by, T = [s * 18, -36.5 + by - fl], E = [s * 31, -28 + by - fl * 1.3];
        f.shape([[bx, by0], T, E, [s * 28, -20 + by - fl * 0.8], [s * 20, -17 + by - fl * 0.4], [s * 13, -14 + by]], { mat: back ? 'hkBack' : 'hkBone', form: 'cyly', sep: 8, cast: back ? 0 : 2.2, castA: 1.4, refl: RF, tex: SL.tx.fold(6, 2, s) });
        f.tube([[bx, by0, 1.5], [T[0], T[1], 1.4], [E[0], E[1], 1.0]], { mat: back ? 'hkBack' : 'hkIron', sep: 5, bias: back ? -0.3 : 0.2 });
        for (let i = 0; i < 3; i++) {
          const sx = s * (12 + i * 4.8), sy = -22 + by - i * 1.8 - fl * 0.5;
          f.line([[sx - 1.5, sy - 1.5], [sx + 1.5, sy + 1.5]], { mat: 'hkStitch', lvl: i & 1 ? 5 : 3, w: 1 });
          f.line([[sx + 1.5, sy - 1.5], [sx - 1.5, sy + 1.5]], { mat: 'hkStitch', lvl: i & 1 ? 5 : 3, w: 1 });
        }
      };
      part('奥翼', () => drawWing(1, 1));
      /* 裁ち鋏を尾先に持つ細長い尾 */
      part('尾', () => {
        const sw = S(p.lag) * 2.0, tx = -26, ty = -13 + by + sw;
        f.tube([[-4, -12 + by, 2.8], [-14, -7 + by, 2.2], [-21, -8 + by + sw * 0.6, 1.7], [tx, ty, 1.2]], { mat: 'hkBone', sep: 8, refl: RF });
        f.line([[tx, ty], [tx - 7.5, ty - 5.2]], { mat: 'hkIron', lvl: 6, w: 1.4 });
        f.line([[tx, ty], [tx - 7.0, ty + 2.8]], { mat: 'hkIron', lvl: 5, w: 1.4 });
      });
      /* 細身の磁器竜脚2本 */
      part('脚', () => {
        for (const [lx, b] of [[-4, 0], [4, 1]]) {
          f.tube([[lx, -12 + by, 2.0], [lx + 2 + d * 4, -6 + by, 1.6], [lx + 1 + d * 5, -1.8 + by * 0.4, 1.3]], { mat: b ? 'hkBack' : 'hkBone', sep: 7, bias: b ? -0.3 : 0 });
          for (const c of [-1, 1]) f.line([[lx + 1 + d * 5, -1.8 + by * 0.4], [lx + 2 + c * 2.4 + d * 5, 0.2 + by * 0.4]], { mat: 'hkEye', lvl: 5, w: 1.2 });
        }
      });
      /* 胸に縫い目が走る磁器竜胴 */
      part('胴', () => {
        f.shape([[-7.5, -25 + by], [-8.5, -14 + by], [-2, -7.5 + by], [5.5, -10.5 + by], [8.5, -21 + by], [4.5, -28 + by]], { mat: 'hkBone', form: 'sphere', sep: 9, cast: 2.2, castA: 1.4, refl: RF });
        f.line([[1.5, -26 + by], [3.0, -17 + by], [1.0, -9 + by]], { mat: 'hkIron', lvl: 1, w: 1.2 });
        for (let i = 0; i < 4; i++) f.line([[-0.5, -24 + i * 3.8 + by], [4.5, -23.5 + i * 3.8 + by]], { mat: 'hkStitch', lvl: i & 1 ? 5 : 3, w: 1 });
      });
      part('手前翼', () => drawWing(-1, 0));
      /* 優雅なS字首＋針角竜頭＋仮縫い糸鞭 */
      const hx = 12 + d * 9 - u * 5 + p.hx, hy = -33.2 + by + d * 8 - u * 2 + p.hy;
      part('首', () => {
        f.tube([[3, -24 + by, 3.2], [7 - u * 3, -30 + by, 2.7], [hx - 2, hy + 2, 2.5]], { mat: 'hkBone', sep: 8, cast: 1.8, castA: 1.3, refl: RF });
      });
      f.push().move(hx, hy).turn(p.tilt + d * 0.22 - u * 0.18);
      const j = p.jaw * 3.2;
      part('顎', () => {
        f.shape([[0, 3.5 + j * 0.2], [11.5, 4.2 + j * 0.4], [9.5, 6.8 + j], [1.0, 6.6 + j * 0.3]], { mat: 'hkBack', form: 'cyly', sep: 7 });
      });
      part('竜頭', () => {
        f.shape([[-5.0, -4.5], [3.5, -5.2], [12.0, -1.5], [16.2, 2.0], [13.5, 4.5], [-2.5, 4.0]], { mat: 'hkBone', form: 'cyly', sep: 9, cast: 2.0, castA: 1.4, refl: RF });
        f.shape([[1.5, -3.2], [8.8, -1.4], [8.0, 1.2], [2.0, 1.0]], { mat: 'hkIron', lvl: 0, sep: 1.2 });
      });
      part('角', () => {
        f.tube([[-1.5, -3.2, 1.4], [-8.0, -6.2, 1.1], [-14.0, -5.0, 0.55]], { mat: 'hkEye', sep: 6, bias: 0.2 });
        f.tube([[1.0, -3.8, 1.2], [-3.8, -8.5, 0.9], [-9.0, -10.2, 0.5]], { mat: 'hkEye', sep: 6 });
      });
      part('目', () => { drawBossEye(f, 4.8, -1.0, p.eye, 'fierce', EK, hi); });
      f.pop();
      part('糸鞭', () => {
        if (p.thread > 0.1) {
          for (let i = 0; i < 3; i++) {
            const tx = hx + 16 + p.thread * 18, ty = hy + 2 + (i - 1) * 7 + S(p.lag * 2 + i) * 2;
            f.line([[hx + 14, hy + 3], [hx + 16 + p.thread * 9, hy + 3 + (i - 1) * 3], [tx, ty]], { mat: 'hkStitch', lvl: [3, 5, 6][i], w: 1.3 });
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
})(typeof window !== 'undefined' ? window : globalThis);
