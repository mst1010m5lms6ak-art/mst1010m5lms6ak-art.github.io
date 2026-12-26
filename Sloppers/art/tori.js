/* 乗り物「走り鳥」。hero.js へ mount として渡す（バイクと同じ約束）。左下向きの斜め。
   背は高く盛り上がり、尻の羽は房になって垂れる。足首は人の膝と逆へ折れ、足先は三本指。
   o.go が走りの大きさ（0で両足を着ける）、spin が足の運び、w が前の浮き。 */
(function (G) {
  'use strict';
  const SL = G.SL, S = Math.sin, C = Math.cos, R = Math.round, PI = Math.PI, K = SL.key('tori');
  const HEAD = ['......wWw....', '.....wWwwv...', '....wWwwwv...', '....wwwwvv...', '...iwwwvvi...', '..illwvviii..', '.hllKKlliii..', 'hWhlyKyliia..', 'hhhhKKliiia..', '.nhhnlliia...', '...nnniia....'];
  /* すね9と、足首から先13.6。関節は必ず後ろへ折れる。足が近づくほど深くたたまれる */
  const heel = (h, t) => { const dx = t[0] - h[0], dy = t[1] - h[1], d = Math.max(4, Math.min(22.3, Math.hypot(dx, dy))), k = (81 - 185 + d * d) / (2 * d), o = Math.sqrt(Math.max(0, 81 - k * k)), l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l; return [h[0] + ux * k + uy * o, h[1] + uy * k - ux * o]; };
  /* 足先の道すじ。着いている間は同じ速さで後ろへ流れ、離れたら高くたたんで前へ振り出す。A 歩幅、U 上げ幅、duty 着いている割合 */
  const step = (u, x, y, A, U, duty) => { u -= Math.floor(u); if (u < duty) return [x - A + 2 * A * u / duty, y, 0]; const v = (u - duty) / (1 - duty), e = v * v * (3 - 2 * v); return [x + A - 2 * A * e, y - S(v * PI) * U, v < 0.7 ? 1 : 0]; };
  function leg(f, hip, foot, far) {
    const M = far ? 'trFar' : 'trFea', L = 'trLeg', bi = far ? -1.4 : -0.1, an = heel(hip, foot);
    f.tube([[hip[0], hip[1], 5.6], [(hip[0] + an[0]) / 2 + 0.6, (hip[1] + an[1]) / 2, 3.6], [an[0] - 0.4, an[1] - 0.6, 1.9]], { mat: M, sep: 9, bias: far ? 0 : -0.2, max: 5.6 });
    f.tube([[an[0], an[1], 1.8], [foot[0] + 1, foot[1] - 2.4, 1.4]], { mat: L, sep: 9, self: 0, bias: bi, tex: (X, Y) => (Math.floor(Y) % 2 ? -0.9 : 0) });
    for (const [x, y] of foot[2] ? [[-4.6, 3], [-2.4, 3.6], [2, 1.6]] : [[-6, 0.4], [-3.4, 1.6], [3, 0.2]]) f.tube([[foot[0] + 1, foot[1] - 2, 1.3], [foot[0] + x, foot[1] + y - 1, 0.9]], { mat: L, sep: 0, self: 0, bias: bi });
  }
  const tori = {
    seat: 17, home: 'leap', lean: -0.05, grip: [-6.6, -30.4], far: [-11, -31.4], rise: w => R(w * 0.5),
    draw(f, spin, w, rev, o) {
      o = o || { go: 0, lag: 0, tail: 0 }; const s = Object.assign({ go: 0, gait: 1, sink: 0, nx: 0, ny: 0, fan: 0, tuck: 0, wide: 0 }, o.p), go = Math.max(0, Math.min(1, s.go)), u = spin / PI / 2, up = R(w * 0.5) - R(s.sink), b = R(S(o.lag) * 0.6), wave = S(o.lag - 0.7), duty = s.gait > 1 ? 0.4 : 0.56;
      const foot = (u, x, y) => { const q = step(u, x, y, (s.gait > 1 ? 10 : 7) * go, (s.gait > 1 ? 9 : 5) * go, duty); return [q[0] + s.tuck * 5, q[1] - s.tuck * 7, go > 0.3 && q[2] || s.tuck > 0.4 ? 1 : 0]; };
      leg(f, [12, -20 - up], foot(u + 0.5, 16 + s.wide * 3, -3), 1);
      const nf = foot(u, -4 - s.wide * 3.4, -1); nf[0] -= w * 0.9; nf[1] -= w * 0.75; leg(f, [1, -18 - up], nf, 0);
      f.push().move(0, -up - 4).turn(w * 0.012, 10, -14);
      /* 尻の羽。奥から手前へ、房を重ねて垂らす */
      for (const [x, y, x1, y1, r] of [[17, -26, 31, -17, 4.6], [16, -22, 28, -10, 4.4], [12, -19, 21, -7, 4], [6, -17, 12, -6, 3.4]]) f.tube([[x, y, r + 1.6], [(x + x1) / 2 + 1.4, (y + y1) / 2 - 1.6, r], [x1 + wave + o.tail * 3 + s.fan * 2, y1 - o.tail * 5 - s.fan * 4, 0.7]], { mat: 'trFea', sep: 1.8, bias: -0.4, max: 5.4, tex: (X, Y, u, v) => (Math.abs(v - 0.25) < 0.16 && u > 0.2 ? -1 : 0) });
      f.shape([[-12, -20], [-10, -28], [0, -32], [12, -31], [21, -25], [20, -16], [9, -11], [-4, -12]], { mat: 'trFea', form: 'sphere', sep: 9, bias: -0.25, max: 5.8 });
      for (const [x, y] of [[-4, -17], [3, -14.6], [10, -15.4], [15, -20]]) f.line([[x, y], [x + 2.6, y + 1.6], [x + 6, y + 1.8]], { mat: 'trFea', on: 'trFea', dv: 1.1 });
      /* 鞍と、胸の赤い帯 */
      f.shape([[-5, -31], [6, -33], [13, -31], [14, -25], [8, -22], [-2, -23], [-6, -26]], { mat: 'trRed', form: 'sphere', sep: 9, bias: -0.1, max: 5 }); f.line([[-5, -25.4], [0, -23.4], [8, -23], [13, -25.6]], { mat: 'trEye', lvl: 3 });
      /* 首。胸から立ち上がり、頭の下で前へ曲がる */
      const hx = -23 - o.tail * 5 + s.nx, hy = -44 + b + o.tail * 4 + s.ny;
      f.tube([[-8, -21, 6.6], [-14, -26, 5], [-17.6 - o.tail * 3 + s.nx * 0.5, -33 + o.tail * 3 + s.ny * 0.5, 3.4], [hx + 5.4, hy + 5, 2.8]], { mat: 'trNeck', sep: 9, self: 0, bias: -0.1, max: 5.6, pick: u => (u < 0.24 ? 'trFea' : u < 0.42 ? 'trRed' : 'trNeck') });
      f.stamp(HEAD, hx - 3.4, hy - 6, K, { rim: 1 });
      f.tube([[hx + 3.4, hy + 5, 1.4], [hx + 2.6 + wave * 0.5, hy + 9, 1.7], [hx + 3.2 + wave, hy + 12, 0.9]], { mat: 'trRed', sep: 9, self: 0 });
      /* 手綱 */
      const g = f.pt(-6, -26), h = f.pt(hx + 1.4, hy + 3.6); f.line([[hx + 1.4, hy + 3.6], [-14, -30.4], [-6, -26]], { mat: 'trEye', lvl: 2 });
      f.pop();
    }
  };
  /* 動き。頭は宙に留まり、体だけが弾む。詰める間は大股で駆け、足を前後に開いて踏んばり、打つ瞬間に首を突き出す。尻の羽は遅れて開く */
  tori.sink = p => p.sink || 0; tori.hand = p => (p.sink || 0) * 0.9;
  tori.motion = (L, a) => {
    const n = L.length, u = v => { v = v < 0 ? 0 : v > 1 ? 1 : v; return v * v * (3 - 2 * v); }, set = (q, o) => ({ d: q.d, p: Object.assign({}, q.p, o) });
    if (a === 'walk') return L.map((q, i) => { const v = (i % 4) / 4, bob = [1, 1, 0, 0][i % 4]; return set(q, { y: 0, spin: i / n * PI * 2, go: 1, gait: 1, sink: bob, ny: -bob, nx: v < 0.3 ? -2 : -2 + (v - 0.25) * 5 }); });
    if (a === 'run') return L.map((q, i) => { const bob = [1, 2, 0, -1][i % 4]; return set(q, { y: 0, spin: i / n * PI * 2, go: 1, gait: 2, sink: bob, ny: 4 - bob, nx: -4, fan: [0, 0.4, 0.9, 0.5][i % 4], hy: [0, 0, 1, 0][i % 4], lean: q.p.lean - 0.06 }); });
    if (a === 'idle') return L.map((q, i) => set(q, { spin: 0 }));
    if (a === 'back') { let t = 0; return L.map(q => { const down = u(t / 120) * (1 - u((t - 130) / 70)), land = u((t - 635) / 45) * (1 - u((t - 700) / 150)), air = u((t - 150) / 80) * (1 - u((t - 560) / 90)); t += q.d; return set(q, { run: 0, spin: 0, go: 0, y: 0, sink: down * 5 + land * 5 - air, tuck: air, nx: -air * 3 + down * 3, ny: air * 3 - down * 2 - land * 3, fan: air + land * 0.5, wide: land, rear: air * 2.4 }); }); }
    const k = a.replace('attack_', ''), A = a !== k && SL.arms[k], m = SL.momentum(L, a), G0 = A ? A.go || [90, 420] : null, H = A ? (A.hit ? A.hit[0] : 460) : 0, far = /bow|gun|magic/.test(k); let t = 0;
    return L.map((q, i) => {
      const c = t + 1, s = m[i], o = m[Math.max(0, i - 2)], sag = z => z.f * 0.45 + z.r * 0.6; t += q.d;
      if (!A) { const j = u(c / 70) * (1 - u((c - 260) / 260)); return set(q, { spin: 0, go: 0, sink: sag(s) + j * 1.5, nx: j * 6, ny: j * 3 - 1, wide: j * 0.6, fan: j * 0.8 }); }
      const run = u((c - G0[0]) / 70) * (1 - u((c - G0[1] + 30) / 60)), wind = u((c - H + 300) / 160) * (1 - u((c - H + 60) / 60)), peck = u((c - H + 60) / 60) * (1 - u((c - H - 150) / 240)), plant = u((c - G0[1] + 40) / 60) * (1 - u((c - H - 260) / 200)), sk = sag(s) * 0.8 + plant * 1.6 + wind;
      return set(q, { spin: u((c - G0[0]) / (G0[1] - G0[0])) * PI * 2 * 1.5, go: run, gait: 2, wide: plant * (1 - run), sink: k === 'kick' ? Math.min(sk, 1) : sk, nx: far ? wind * 1.5 - peck : wind * 4 - peck * 3.4 - run * 2, ny: (far ? peck * 1.5 : peck * 2.6 - wind * 2 + run * 1.6) - sk * 0.7, fan: Math.max(run * 0.6, peck), hy: (q.p.hy || 0) + Math.max(-1, Math.min(1, (sag(o) - sag(s)) * 0.5)) });
    });
  };
  /* 実験用の飛ぶ鳥「潮風鳥」（大翼の海鳥）。地上から約14〜16点浮いて羽ばたく。
     打ち下ろしは翼を広く張って遅め（60%）、引き上げは手首を畳んで速め（40%）。翼の押し下げと逆位相で体が上下する */
  const KS = SL.key('skyb');
  const SKYH = ['.....WWWw....', '....WWWWww...', '...WwwWWwwv..', '..yWKwWWwwv..', 'lyyyWWwwwvv..', '.nynnwwwvv...', '...nnvvv.....'];
  /* 羽ばたき位相 u(0..1) → [y振り幅(-1下..+1上), 張り(0.58畳み..1.05全開), 体の浮き沈み] */
  const flap = u => {
    u = ((u % 1) + 1) % 1;
    if (u < 0.6) { const v = u / 0.6, e = v * v * (3 - 2 * v); return [1 - 2 * e, 0.94 + S(v * PI) * 0.12, -1.2 + e * 2.8]; }
    const v = (u - 0.6) / 0.4, e = v * v * (3 - 2 * v); return [-1 + 2 * e, 0.58 + 0.36 * e * e, 1.6 - e * 2.8];
  };
  function wing(f, sx, sy, amp, spread, far) {
    const M = far ? 'skFar' : 'skFea', sign = far ? -1 : 1;
    /* 翼の付け根 → 手首（前縁の湾曲） → 翼端。打ち下ろしでも地面 y=-4 以上に留め、幅広い帆の形を保つ */
    const wx = sx + (far ? -8.5 : 9.5) * spread;
    const wy = Math.min(-10, sy - amp * (far ? 7.5 : 8.5) - (1 - spread) * 3.5);
    const tx = wx + (far ? -10.5 : 13.5) * spread;
    const ty = Math.min(-5.5, wy - amp * (far ? 4.5 : 5.8) + (amp < 0 ? 1.8 : -1.5));
    /* 幅広の翼面（内翼＋外翼） */
    const bx = sx + (far ? -3 : 4), by = sy + 3.5;
    const mx = wx + (far ? 1.5 : -1.5), my = Math.min(-6, wy + (spread > 0.8 ? 5.2 : 3.2));
    f.shape([[sx, sy - 1.5], [wx, wy - 1.5], [tx, ty], [mx, my], [bx, by]], { mat: M, form: 'sphere', sep: 9, bias: far ? -0.35 : -0.1, max: 5.8 });
    /* 前縁の骨格と初列風切羽（打ち下ろしで後縁へ扇状に開く） */
    f.tube([[sx, sy - 0.8, far ? 2.6 : 3.2], [wx, wy - 0.8, far ? 2.2 : 2.6], [tx, ty, 1.0]], { mat: M, sep: 9, self: 0, bias: far ? -0.25 : 0.05, max: 6.0 });
    const fan = spread > 0.8 ? 1 : 0.45;
    for (let i = 0; i < 4; i++) {
      const u = (i + 1) / 4, fx0 = sx + (wx - sx) * (0.4 + u * 0.6), fy0 = sy + (wy - sy) * (0.4 + u * 0.6);
      const fx1 = fx0 + sign * (4.5 + i * 2.4) * spread, fy1 = Math.min(-4.5, fy0 + (3.8 + i * 0.9 - amp * 2.2) * fan);
      f.tube([[fx0, fy0, 1.9 - i * 0.15], [fx1, fy1, 0.8]], { mat: M, sep: 1.4, self: 0, bias: far ? -0.4 : -0.15, max: 5.4 });
    }
  }
  const sky = {
    seat: 16, air: 1, home: 'leap', lean: -0.08, grip: [-6.4, -29.2], far: [-11.2, -30.2], rise: w => R(w * 0.4),
    draw(f, spin, w, rev, o) {
      o = o || { lag: 0, tail: 0 };
      const s = Object.assign({ ph: 0, sink: 0, nx: 0, ny: 0, fan: 0 }, o.p);
      const [amp, spr, lift] = flap(s.ph), up = R(lift + w * 0.45 - s.sink), wave = S(o.lag - 0.6);
      f.push().move(0, -up).turn(w * 0.01 - amp * 0.02, 4, -22);
      /* 奥の翼 */
      wing(f, -2, -25, amp, spr, 1);
      /* たたんだ足（空中なので下へ垂らすだけ。地面 y=0 には着けない） */
      for (const [lx, ly] of [[4, -15], [-2, -14]]) f.tube([[lx, ly, 1.3], [lx + 4, ly + 4, 0.9]], { mat: 'skBeak', sep: 9, self: 0 });
      /* 尾羽の舵（打ち下ろしで開き、引き上げで締まる） */
      const tf = 0.6 + (amp < 0 ? 0.5 : 0) + s.fan * 0.5;
      for (const dy of [-2.2, 0, 2.2]) f.tube([[13, -22, 2.2], [25 + o.tail * 3, -21 + dy * tf + wave, 0.85]], { mat: 'skFea', sep: 1.4, bias: -0.2, max: 5.2 });
      /* 流線型の胴（白〜銀灰の胸とスレート青の背） */
      f.shape([[-13, -22], [-9, -28], [2, -30], [14, -26], [16, -20], [6, -15], [-7, -16]], { mat: 'skBody', form: 'sphere', sep: 9, bias: -0.15, max: 6.2 });
      f.shape([[-9, -27], [3, -30], [15, -26], [12, -22], [-2, -23]], { mat: 'skFea', form: 'sphere', sep: 9, bias: -0.2, max: 5.6 });
      /* 鞍（朱色の革ハーネス） */
      f.shape([[-5, -29], [5, -31], [11, -28], [10, -23], [-2, -24]], { mat: 'skRed', form: 'sphere', sep: 9, bias: -0.1, max: 5 });
      /* 首と安定した頭（体は上下しても頭は水平を保つ） */
      const hx = -23 - o.tail * 4 + s.nx, hy = -34 - up * 0.35 + s.ny;
      f.tube([[-9, -22, 4.8], [-15, -26, 3.6], [hx + 5, hy + 4, 2.5]], { mat: 'skBody', sep: 9, self: 0, max: 6.2 });
      f.stamp(SKYH, hx - 4, hy - 2, KS, { rim: 1 });
      /* 手綱 */
      f.line([[hx + 2, hy + 4], [-13, -28], [-6, -25]], { mat: 'skBeak', lvl: 2 });
      /* 手前の翼（胴の横下から力強く羽ばたく） */
      wing(f, 1, -22, amp, spr, 0);
      f.pop();
    }
  };
  sky.sink = p => (p.sink || 0) - flap(p.ph || 0)[2];
  sky.hand = p => sky.sink(p) * 0.9;
  sky.motion = (L, a) => {
    const n = L.length, u = v => { v = v < 0 ? 0 : v > 1 ? 1 : v; return v * v * (3 - 2 * v); }, set = (q, o) => ({ d: q.d, p: Object.assign({}, q.p, o) });
    if (a === 'idle') return L.map((q, i) => set(q, { ph: i / n, y: 0 }));
    if (a === 'walk') return L.map((q, i) => set(q, { ph: i / n, y: 0, nx: -2, ny: 1, lean: q.p.lean - 0.04 }));
    if (a === 'run') return L.map((q, i) => set(q, { ph: (i * 2) / n, y: 0, nx: -5, ny: 2, fan: 0.6, lean: q.p.lean - 0.08 }));
    if (a === 'back') return L.map((q, i) => set(q, { ph: (i * 1.5) / n, y: 0, sink: -2, fan: 0.8 }));
    const k = a.replace('attack_', ''), A = a !== k && SL.arms[k], H = A ? (A.hit ? A.hit[0] : 460) : 0; let t = 0;
    return L.map((q, i) => {
      const c = t + 1; t += q.d;
      if (!A) return set(q, { ph: (i / n) * 1.5, sink: 2, nx: 4, ny: 2, fan: 0.7 });
      const wind = u((c - H + 260) / 140) * (1 - u((c - H + 40) / 50)), strike = u((c - H + 40) / 50) * (1 - u((c - H - 150) / 220));
      return set(q, { ph: (c / 520) % 1, sink: strike * 2 - wind * 1.5, nx: wind * 2 - strike * 4, ny: strike * 2 - wind, fan: strike });
    });
  };
  SL.birds = { tori, sky };
})(typeof window !== 'undefined' ? window : globalThis);
