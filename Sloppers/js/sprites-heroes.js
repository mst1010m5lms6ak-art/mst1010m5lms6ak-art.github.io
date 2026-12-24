'use strict';
/* 冒険者のドット絵。頭と髪は1ドットずつの下書き、体は関節の位置から組み立てる。左上から光が当たる */
(() => {
  const W = 80, H = 64, GY = 60, CX = 40, D = Math.PI / 180, ramp = G.ramp;
  /* 姿勢。x は後ろが正、y は下が正
     hp腰 ln胸のずれ hd頭のずれ N手前の足 K奥の足[前後,上げ] n手前の手 f奥の手(肩から) wa武器の角度(0=上 90=前) fl布のなびき z目を閉じる */
  const POSES = {
    idle: { hp: [0, 0], ln: 0, N: [2, 0], K: [-2, 0], n: [1, 7.6], f: [-1.6, 7.2], fl: 0 },
    idle2: { hp: [0, 0], cy: 1, ln: 0, N: [2, 0], K: [-2, 0], n: [1.2, 7], f: [-1.8, 6.6], fl: .5 },
    walk1: { hp: [0, 0], ln: -1, N: [-3.8, 0], K: [3.6, 1], n: [4.2, 6], f: [-3.8, 5.8], fl: 1.4 },
    walk2: { hp: [0, -1], ln: -1, N: [-.4, 0], K: [1.6, 1], n: [1.6, 7.4], f: [-1.2, 7], fl: 1 },
    walk3: { hp: [0, 0], ln: -1, N: [3.8, 1], K: [-3.8, 0], n: [-3.6, 6.2], f: [3, 6.6], fl: 1.4 },
    walk4: { hp: [0, -1], ln: -1, N: [1.8, 1], K: [-.6, 0], n: [.6, 7.4], f: [-1.4, 7], fl: 1 },
    dash: { hp: [-1, 1], ln: -4, hd: [-1, 1], N: [5.4, 2], K: [-5.6, 0], n: [6.6, 2.4], f: [-5, 4.6], fl: 3 },
    ready: { hp: [0, 1], ln: -1, N: [3.8, 0], K: [-3.6, 0], n: [-2.6, 4.6], f: [-5, 2.4], fl: .7 },
    ready2: { hp: [0, 1], cy: 1, ln: -1, N: [3.8, 0], K: [-3.6, 0], n: [-2.4, 4], f: [-4.8, 2], fl: 1.2 },
    wind: { hp: [1, 1], ln: 2, hd: [-1, 0], N: [5, 0], K: [-3.6, 0], n: [3.4, -6.4], f: [-6.6, 1], wa: -58, fl: 1.4 },
    swing: { hp: [-2, 2], ln: -4, hd: [-1, 1], N: [4.6, 0], K: [-6.6, 0], n: [-7.6, 3], f: [6, 3.4], wa: 104, fl: 3 },
    magic: { hp: [0, 0], ln: 1, N: [3.4, 0], K: [-3, 0], n: [-7.4, -2.6], f: [-4.6, 5], wa: 8, fl: 2.2 },
    cast: { hp: [0, -1], ln: 1, hd: [1, 0], N: [2.4, 0], K: [-2.4, 0], n: [-7, -3.4], f: [-7, -1.6], fl: 2.2 },
    hurt: { hp: [1, 1], ln: 3, hd: [1, 1], N: [4, 0], K: [-3, 1], n: [6, 1.6], f: [-6, .6], fl: -1.4, z: 1 },
    down: { hp: [0, 0], ln: 1, N: [2, 0], K: [-2.6, 1], n: [3.4, 6.4], f: [-3, 6.6], fl: 0, z: 1, lie: 1 },
    win: { hp: [0, 0], ln: 0, N: [2.4, 0], K: [-2.6, 0], n: [5, -6.8], f: [-3.6, 5], fl: 1 }
  };

  /* 1..5=髪の濃い方から明るい方 a..c=肌の影・地・光。枠は横14×縦13、右下が影 */
  const FACE = {
    S: [1, 1, ['...bbbbbb...', '.bccbbbbbba.', 'bccbbbbbbbba', 'bcbbbbbbbbba', 'bcbbbbbbbbba', 'bcbbbbbbbbba', 'bbbbbbbbbbba', 'bbbbbbbbbbaa', 'bcbbbbbbbbaa', '.bcbbbbbbaa.', '..bbbbbbaa..', '...bbbba....']],
    F: [1, 1, ['...bbbbbb...', '.bccbbbbbba.', 'bccbbbbbbbba', 'bcbbbbbbbbba', 'bcbbbbbbbbba', 'bbbbbbbbbbba', 'bbbbbbbbbbba', 'bbbbbbbbbbba', 'bbcbbbbbbbaa', '.bbbbbbbbba.', '..bbbbbbaa..', '....bbaa....']],
    B: [1, 1, ['...bbbbbb...', '.bccbbbbbba.', 'bccbbbbbbbba', 'bcbbbbbbbbba', 'bcbbbbbbbbba', 'bbbbbbbbbbba', 'bbbbbbbbbbaa', 'bbbbbbbbbbaa', 'bbbbbbbbbbaa', '.bbbbbbbbaa.', '..bbbbbaaa..', '....aaaa....']]
  };
  const HAIR = {
    part: {
      S: [0, 0, ['....34443.....', '..3455443332..', '.345544333322.', '.3455433343322', '34543324333222', '3442.23.233222', '232....2.23222', '.2.......23322', '.........23221', '..........2221', '..........221.', '...........1..']],
      F: [0, 0, ['....344433....', '..3455443332..', '.345544333322.', '34554333433322', '34543.34343322', '3443...2334322', '343......23432', '32.........232', '3...........22', '2............2']]
    },
    bob: {
      S: [0, 0, ['....34443.....', '..3455443332..', '.345544333322.', '34554333433322', '34543343343322', '34433433433222', '3423.34.333222', '32...2..343222', '2.......343221', '........343221', '........333221', '........232221', '.........2221.']],
      F: [0, 0, ['....344433....', '..3455443332..', '.345544333322.', '34554333433322', '34543343343322', '34434334334322', '343.34.34.3432', '34..2..2...332', '34..........32', '343........332', '333........322', '2332......2322', '.22........22.']]
    },
    tail: {
      S: [0, 0, ['....34443.....', '..3455443332..', '.34554333332..', '.3543343333322', '34432334333222', '3422.23.33322.', '32....2..3322.', '3.........322.', '3.........22..', '2.........2...']],
      F: [0, 0, ['....344433....', '..3455443332..', '.345544333322.', '34554333433322', '34533433433322', '343.3432..3322', '32...32....322', '3............2', '3............2', '2............2']]
    },
    spiky: {
      S: [-1, -3, ['........4.........', '....4..44..43.....', '....44444.443..43.', '...3455444443.433.', '.4334554443434332.', '..34544334344332..', '..345433433333322.', '.34443343343332222', '.342.34.34332322..', '.32...3..33322222.', '.2.........332.22.', '...........3222...', '...........222....', '............2.....']],
      F: [-2, -3, ['........4.........', '....4..44..4......', '....44.444.44.3...', '.4...44544444.33..', '.4434455444443332.', '..44455444434333..', '.34455443343433322', '..34543343343333..', '.3443.343.34.33222', '..343..3...2.332..', '.34..........232..', '..3...........2...']]
    },
    long: {
      S: [0, 0, ['....34443.....', '..3455443332..', '.345543333332.', '34554334333322', '34533433433322', '3443.343343322', '343...3.343322', '33......343322', '32......343222', '32......334222', '.2......234222', '........23.222', '........23.222', '.........2.22.']],
      F: [0, 0, ['....344433....', '..3455443332..', '.345544333322.', '34554333433322', '34543343343322', '3443.343.34322', '343...3...3432', '343........332', '343........332', '343........332', '343........332', '343........322', '343........322', '33..........32', '32..........32', '2............2']]
    },
    twin: {
      S: [0, 0, ['....34443.....', '..3455443332..', '.345544333322.', '34554333433322', '34543343343322', '34433433433222', '3423.34.33322.', '32...2...3322.', '2.........32..', '..........2...']],
      F: [0, 0, ['....344433....', '..3455443332..', '.345544233322.', '34554324433322', '34543343343322', '34434334334322', '34..34.34..332', '3...2..2....32', '2............2']]
    },
    bun: {
      S: [0, 0, ['....34443.....', '..3455443332..', '.345544333322.', '.3455433333322', '.3.34433333222', '.....234333222', '.......2433222', '........23322.', '.........2322.', '..........22..']],
      F: [0, 0, ['....344433....', '..3455443332..', '.345544233322.', '34554324433322', '34543...343322', '343......34322', '33........3322', '3..........332', '2...........22']]
    }
  };
  const BACK = [0, 0, ['....344433....', '..3455443332..', '.345544333322.', '34554443333322', '34544343333322', '34443443433222', '34434433433222', '33434333432222', '33433343432221', '.334334343221.', '.233233232221.', '..2.22.22.21..']];
  const SPB = [-2, -3, ['........4.........', '....4..44..4......', '....44.444.44.3...', '.4...44544444.33..', '.4434455444443332.', '..44455444434333..', '.34455443343433322', '..34543343343333..', '.34434334334333222', '..343343343433322.', '.34433433433433222', '..334334334332222.', '..3.23323323222...', '....2.32.22.2.....']];

  const put = (P, m, X, Y, r, dk) => { P.part++; const [ox, oy, rows] = m; for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) { const c = rows[j][i]; if (c === '.') continue; P.set(X + ox + i, Y + oy + j, r[c < 'a' ? +c - 1 : c === 'a' ? 1 : c === 'b' ? 2 : 3], dk || r[0]); } };
  /* 風に流れる帯。根元の点から後ろへ波打って細くなる */
  const flow = (P, x, y, len, dx, dy, w0, w1, c, wave = 1, ph = 0, o) => { const r = ramp(c), n = len * 2; P.part++; let px = x, py = y; for (let i = 0; i <= n; i++) { const k = i / n, w = G.lerp(w0, w1, k), s = Math.sin(k * 5 + ph) * wave * k, X = x + dx * len * k - dy * s, Y = y + dy * len * k + dx * s + k * k * .8; const vert = Math.abs(dy) > Math.abs(dx); for (let q = 0; q < w; q++) { const a = q - w / 2 + .5, l = (o ? -1 : 0) + (q === 0 ? 3 : q >= w - 1 && w > 1.5 ? 1 : 2); vert ? P.set(X + a, Y, r[G.clamp(l, 0, 4)], r[0]) : P.set(X, Y + a, r[G.clamp(l, 0, 4)], r[0]); } px = X; py = Y; } return [px, py]; };
  /* 縦のひだ。明暗の2本を1組にする */
  const fold = (P, x1, y1, x2, y2, c, lit = 1) => { P.part--; P.line(x1, y1, x2, y2, c, 1); if (lit) { P.part--; P.line(x1 - 1, y1 + 1, x2 - 1, y2, c, 3); } };
  /* 2本の骨の曲がる位置 */
  const bend = (ax, ay, bx, by, l1, l2, sx, sy) => { let dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || .01; const M = l1 + l2 - .05; if (d > M) { dx *= M / d; dy *= M / d; bx = ax + dx; by = ay + dy; d = M; } const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)), mx = ax + dx * a / d, my = ay + dy * a / d, nx = -dy / d, ny = dx / d, s = nx * sx + ny * sy > 0 ? 1 : -1; return [mx + nx * h * s, my + ny * h * s, bx, by]; };

  function weapon(P, L, hx, hy, wa) {
    const t = L.weapon, c = L.wc || '#c9d2d8', a = wa * D, dx = -Math.sin(a), dy = -Math.cos(a), nx = -dy, ny = dx;
    const at = (d, s = 0) => [hx + dx * d + nx * s, hy + dy * d + ny * s];
    const go = (d1, d2, r1, r2, col, o) => { const p = at(d1), q = at(d2); P.cap(p[0], p[1], q[0], q[1], r1, r2, col, o); };
    if (t === 'sword') { go(2.4, 19, 1.5, .8, c); P.part--; const p0 = at(3), p1 = at(17); P.line(p0[0], p0[1], p1[0], p1[1], c, 4); go(-3, 1, .8, .8, '#6b4128'); const p = at(1.8, -3), q = at(1.8, 3); P.cap(p[0], p[1], q[0], q[1], .8, .8, L.trim || '#c98f2e'); }
    else if (t === 'axe') { go(-6, 16, .8, .8, '#7a4a2c'); const e = [at(16.6, -1), at(17.6, -6), at(13, -7.6), at(8.6, -6), at(10, -1)]; P.poly(e, c); const f = [at(17.6, -6), at(13, -7.6), at(8.6, -6), at(13, -6.2)]; P.poly(f, c, { shade: 4 }); const g = [at(15, 1), at(13, 4), at(11, 1)]; P.poly(g, c, { shade: 1 }); }
    else if (t === 'dagger') { go(1, 10, 1.2, .5, c); go(-2, .6, .8, .8, '#3d2a30'); }
    else if (t === 'bow') { P.part++; for (let k = -11; k <= 11; k++) { const x = hx - 3.6 + Math.abs(k) ** 1.7 * .075, y = hy + k; P.px(x, y, c, k < -3 ? 3 : k < 5 ? 2 : 1); P.px(x + 1, y, c, 1); } }
    else if (t === 'gun') { go(-3, 10, 1.7, 1.2, c); go(10, 13, .9, .9, '#3a3f4a'); const p = at(-2, -2); P.cap(hx, hy, p[0], p[1] + 2, 1.1, 1, '#6b4128'); const g = at(4, 1.4); P.glow(() => P.px(g[0], g[1], L.glow || '#7fe0c8', 3)); }
    else if (t === 'staff') { go(-9, 13, .8, .8, '#7d5836'); const p = at(15.4); P.ring(p[0], p[1], 3.4, L.trim || '#c98f2e', 2, 1.3); P.glow(() => P.ell(p[0], p[1], 1.7, 1.7, L.glow || c)); }
    else if (t === 'mace') { go(-3, 10, .8, .8, '#6b4128'); const p = at(12); P.ell(p[0], p[1], 3, 3, c); for (const s of [-3.4, 3.4]) { const q = at(12, s); P.ell(q[0], q[1], 1, 1, c); } const q = at(15.6); P.ell(q[0], q[1], 1, 1, L.trim || '#c98f2e'); }
    else if (t === 'lantern') { go(-2, 9, .8, .8, '#7d5836'); const p = at(9); P.line(p[0], p[1], p[0], p[1] + 3, '#7d5836', 1); P.glow(() => P.ell(p[0], p[1] + 5.5, 2.4, 2.8, L.glow || '#f3b64a')); P.rect(p[0] - 2, p[1] + 2.4, 4, 1, L.trim || '#7a3a2a', 1); }
  }

  function hat(P, L, X, Y, v) {
    const c = L.hc || L.top, t = L.trim || '#c98f2e', S = v === 'S', x = X + 7, y = Y + 6;
    switch (L.hat) {
      case 'mush': P.ell(x, y - 3.4, 9.6, 7, c, { clip: (px, py) => py < y - 2 }); P.cap(x - 8, y - 2, x + 8, y - 2, .8, .8, L.spot || '#f1e6cf', { up: -.3 }); P.part++; for (const [a, b, r] of [[-5, -6, 1.5], [1, -8.4, 1.7], [6, -5.4, 1.4], [-1, -4.4, 1]]) P.ell(x + a, y + b, r, r * .8, L.spot || '#f1e6cf'); break;
      case 'wide': P.poly([[x - 5, y - 3], [x - 3, y - 9], [x + 3, y - 12.4], [x + 9, y - 11], [x + 5, y - 8.4], [x + 6, y - 3]], c); P.cap(x - 4.6, y - 4.2, x + 5.4, y - 4.2, .8, .8, t); P.ell(x, y - 2.6, 10.4, 1.9, c); break;
      case 'cap': P.ell(x, y - 2, 7.2, 5.2, c, { clip: (px, py) => py < y - 1.4 }); if (v !== 'B') P.cap(x - 7.4, y - 1.6, x + (S ? 0 : 7), y - 1.6, .9, .9, c, { up: -.35 }); P.cap(x - 5, y - 3, x + 6, y - 3, .6, .6, t); P.ell(x + .5, y - 7, 1, .8, t); break;
      case 'crown': P.poly([[x - 5.4, y - 3], [x - 6, y - 7.4], [x - 3, y - 5.4], [x - .4, y - 9], [x + 2.6, y - 5.4], [x + 6, y - 7.4], [x + 5.4, y - 3]], t); P.glow(() => { P.px(x - 1, y - 5, L.glow || '#d8432b', 3); P.px(x - 1, y - 4, L.glow || '#d8432b', 2); }); break;
      case 'band': P.cap(x - 6, y - 2, x + 6.4, y - 2, .8, .8, t); break;
      case 'goggle': P.cap(x - 6, y - 2.8, x + 6.4, y - 2.8, .8, .8, '#4a3328'); if (v !== 'B') for (const e of S ? [-4.6, .4] : [-3, 3]) { P.ell(x + e, y - 3, 2, 1.8, t); P.glow(() => P.ell(x + e, y - 3, 1.1, 1, L.glow || '#8fd6c4')); } break;
      case 'kasa': P.poly([[x - 10.4, y - 1], [x - 1, y - 8.6], [x + 1, y - 8.6], [x + 10.4, y - 1]], c); P.part--; for (const a of [-6, -2, 3, 7]) P.line(x + a * .16, y - 7.6, x + a, y - 2, c, 1); P.ell(x, y - 1.2, 10, 1, c, { up: -.55 }); break;
      case 'cone': { const s = S ? 1 : .4; P.poly([[x - 5.8, y - 3], [x - 2, y - 9], [x + 4 * s, y - 14], [x + 9 * s, y - 13], [x + 5, y - 8], [x + 6.2, y - 3]], c); P.cap(x - 6, y - 3, x + 6.4, y - 3, 1, 1, t); P.ell(x + 9 * s, y - 12.4, 1.6, 1.6, t); break; }
    }
  }

  const ROBO = {
    box: { S: [0, 1, ['.3333333333..', '333333333332.', '3322222222222', '3KKKKKKKK2221', '3KeeKKeeK2ttt', '2KeeKKeeK2ttt', '2KKKKKKKK2ttt', '2222222222211', '.222222222111', '.21111111111.']], F: [0, 1, ['..333333333...', '.33333333322..', '.33222222222..', 'tKKKKKKKKKK2t.', 'tKeeKKKKeeK2t.', 'tKeeKKKKeeK2t.', 'tKKKKKKKKKK1t.', '.22222222221..', '.22222222211..', '..111111111...']] },
    dome: { S: [0, 0, ['....33333....', '..334433332..', '.33443333322.', '.3443333332221', '33433333322221', '3KKKKKKK222211', 'KKeeKKeeK2221.', 'KKeeKKeeK2221.', '3KKKKKKK22211.', '33222222222111', '.322222222111.', '..2121212111..']], F: [0, 0, ['....333332....', '..3344333322..', '.334433333222.', '33443333332222', '33433333322221', '3KKKKKKKKKKK21', '3KeeKKKKKeeK21', '3KeeKKKKKeeK21', '3KKKKKKKKKKK21', '.332222222221.', '.322222222211.', '..2121212121..']] },
    slim: { S: [0, 0, ['.....333332...', '...33443332222', '..334433332211', '.3344333322111', '.34433333221..', 'KKKKKKKK221...', 'eeKKeeKK221...', 'KKKKKKKK2211..', '.33322222111..', '..3322221111..', '...322221111..', '....2221......']], F: [0, 0, ['.....3333.....', '...33443322...', '..3344333222..', '.334433332221.', '.344333332221.', '.KKKKKKKKKKK1.', '.KeeKKKKKeeK1.', '.KKKKKKKKKKK1.', '..33322222211.', '...332222211..', '....3222211...', '.....2211.....']] }
  };
  function robot(P, L, X, Y, v, z) {
    const m = ROBO[L.hd || 'box'][v === 'B' ? 'F' : v], r = ramp(L.skin), t = ramp(L.trim), k = ramp('#1d242a'), e = ramp(L.eye || '#f0a63a'); P.part++;
    m[2].forEach((row, j) => { for (let i = 0; i < row.length; i++) { const c = row[i], x = X + m[0] + i, y = Y + m[1] + j; if (c === '.') continue; if (c === 't') P.set(x, y, t[j % 3 + 1], t[0]); else if (c === 'K' || c === 'e') { if (v === 'B') P.set(x, y, r[c === 'e' ? 1 : 2], r[0]); else if (c === 'e' && !(z && m[2][j - 1][i] !== 'e')) { P.em = true; P.set(x, y, e[3], e[0]); P.em = false; } else P.set(x, y, k[j % 2 ? 2 : 1], k[0]); } else P.set(x, y, r[+c - 1 + (c === '1' ? 1 : 0)], r[0]); } });
    if (L.hd === 'slim') { P.cap(X + 9, Y + 1, X + 14, Y - 4, 1, .5, L.trim); } else if (L.hd === 'dome') { P.cap(X + 3, Y + .6, X + 10, Y + .6, .9, .9, L.top); P.line(X + 9, Y - 1, X + 11, Y - 4, '#59626b', 2); P.glow(() => P.ell(X + 11.5, Y - 4.5, 1.3, 1.3, L.glow)); } else { P.rect(X + 1, Y, 11, 2, L.top, 3); P.line(X + 9, Y - 1, X + 10, Y - 4, '#59626b', 2); P.glow(() => P.ell(X + 10.5, Y - 4.5, 1.3, 1.3, L.glow || '#e0573a')); }
  }

  function head(P, L, X, Y, v, z, fl) {
    if (L.kind === 'robot') return robot(P, L, X, Y, v, z);
    const sk = ramp(L.skin), S = v === 'S', B = v === 'B', hm = HAIR[L.hs], x = X + 6.5, y = Y + 6.5;
    if (L.ears === 'beast' && S) { const e = L.ec || L.hair; P.poly([[X + 2, Y + 2], [X + 1.6, Y - 4], [X + 6, Y + 1]], e, { shade: 1 }); }
    put(P, FACE[v], X, Y, sk);
    if (L.beard && !B) { const r = ramp(L.beard); P.part++; const rows = S ? ['.........2', '........22', '.3333.222.', '..333222..', '...3222...', '....22....'] : ['..........', '3........2', '33.3322.22', '.33333222.', '..333222..', '....32....']; rows.forEach((s, j) => [...s].forEach((c, i) => { if (c !== '.') P.set(X + (S ? 1 : 2) + i, Y + 8 + j, r[+c - 1], r[0]); })); }
    if (L.mask && !B) { const r = ramp(L.mask); P.part++; for (let j = 0; j < 4; j++) for (let i = 1 + (j > 1 ? j - 1 : 0); i < (S ? 12 : 13) - (j > 1 ? j - 1 : 0) - (S ? j * .5 : 0); i++) P.set(X + i, Y + 9 + j, r[i < 4 && j < 2 ? 3 : i > 9 || j === 3 ? 1 : 2], r[0]); }
    if (hm) {
      put(P, B ? (L.hs === 'spiky' ? SPB : BACK) : hm[v], X, Y, ramp(L.hair));
      /* 前髪が落とす影 */
      if (!B) { const h = ramp(L.hair), is = (a, b, q) => { const j = ((b | 0) * P.w + (a | 0)) * 4; return P.d[j] === q[0] && P.d[j + 1] === q[1] && P.d[j + 2] === q[2]; }; for (let a = X + 1; a < X + 13; a++) for (let b = Y + 4; b < Y + 11; b++) if ((is(a, b, sk[2]) || is(a, b, sk[3])) && h.some(q => is(a, b - 1, q))) { P.part--; P.set(a, b, sk[1], sk[0]); P.part++; break; } }
    }
    if (!B) {
      /* 目。まつげ、瞳、白目。横向きでも奥の目を手前と同じ2ドット幅で描き、正面は間を2ドットあける */
      P.keep = [X, Y + 5, X + 13, Y + 11]; const e = ramp(L.eye || '#3a2430'), wh = ramp('#f4efe4'); P.part++;
      if (z) { for (const a of S ? [2, 3, 6, 7] : [4, 5, 8, 9]) P.set(X + a, Y + 8, e[0], e[0]); }
      else for (const [a, w] of S ? [[2, 1], [6, 1]] : [[5, -1], [8, 1]]) { P.set(X + a, Y + 6, e[0], e[0]); P.set(X + a + w, Y + 6, e[0], e[0]); P.set(X + a, Y + 7, e[0], e[0]); P.set(X + a, Y + 8, e[2], e[0]); P.set(X + a + w, Y + 7, wh[2], wh[1]); P.set(X + a + w, Y + 8, wh[1], wh[1]); }
      if (L.mark) { for (const a of S ? [2, 7] : [3, 10]) P.px(X + a, Y + 10, L.mark, 2); }
    }
    /* 耳、角、結んだ髪 */
    if (L.ears === 'elf') for (const s of S ? [1] : [1, -1]) P.poly(S ? [[X + 9, Y + 6], [X + 15, Y + 3.4], [X + 11, Y + 9.6]] : [[x + .5 + 5.4 * s, Y + 6], [x + .5 + 10 * s, Y + 4], [x + .5 + 5.4 * s, Y + 9]], L.skin, { shade: s > 0 && !S ? 1 : 2 });
    else if (!L.ears && !B && S && L.hs !== 'long' && L.hs !== 'bob') { P.part++; P.set(X + 9, Y + 7, sk[2], sk[0]); P.set(X + 10, Y + 7, sk[1], sk[0]); P.set(X + 9, Y + 8, sk[1], sk[0]); P.set(X + 10, Y + 8, sk[1], sk[0]); }
    if (L.ears === 'beast') { const e = L.ec || L.hair; for (const s of S ? [1] : [1, -1]) { const b = S ? X + 9 : x + .5 + 3.6 * s, d = S ? 1 : s; P.poly([[b - 3 * d, Y + 2], [b + 1.6 * d, Y - 5], [b + 3.2 * d, Y + 3]], e, { shade: s < 0 ? 3 : 'cyl' }); if (!B) P.poly([[b - 1.4 * d, Y + 1.4], [b + 1.2 * d, Y - 2.6], [b + 1.6 * d, Y + 2]], L.earIn || '#d99a86', { shade: 2 }); } }
    if (L.ears === 'fin') for (const s of S ? [1] : [1, -1]) { const a = S ? X + 10 : x + .5 + 5.4 * s; P.poly([[a, Y + 5], [a + 6 * s, Y + 2], [a + 4.4 * s, Y + 6], [a + 6.4 * s, Y + 10], [a, Y + 9.6]], L.ec || L.top, { shade: 'v' }); P.part--; P.line(a, Y + 7, a + 4 * s, Y + 4, L.ec, 4); }
    if (L.hs === 'bun') { P.ell(X + (S ? 10 : 7), Y - .8, 3, 2.6, L.hair); P.cap(X + (S ? 8 : 5), Y + 1, X + (S ? 11 : 9), Y + 1.4, .6, .6, L.trim || '#b5472f'); }
    hat(P, L, X, Y, v);
    if (L.horn) for (const [a, b, d, e, f, g] of S ? [[4, 2, 1, -1, 1, -5], [9, 2, 14, -1, 14, -6]] : [[3, 2, -2, 0, -2.4, -5], [11, 2, 16, 0, 16.4, -5]]) { P.cap(X + a, Y + b, X + d, Y + e, 1.6, 1.3, L.horn); P.cap(X + d, Y + e, X + f, Y + g, 1.3, .4, L.horn); }
  }
  /* 頭より後ろに流れる髪 */
  function mane(P, L, X, Y, v, fl, ph) {
    const s = L.hs, c = L.hair, S = v === 'S', B = v === 'B'; if (!c) return;
    const d = G.clamp(fl, -1, 3), dx = S ? .12 + d * .24 : .05, dy = Math.sqrt(Math.max(.15, 1 - dx * dx));
    if (s === 'long') { if (S) { flow(P, X + 10, Y + 5, 15, dx, dy, 4, 2, c, .8, ph); flow(P, X + 8, Y + 6, 13, dx * .8, dy, 3, 1, c, .6, ph + 1, 1); } else for (const [a, w] of B ? [[3, 4], [7, 5], [11, 4]] : [[1, 3], [12, 3]]) flow(P, X + a, Y + 6, B ? 14 : 12, B ? 0 : a < 6 ? -.1 : .1, 1, w, B ? 3 : 1, c, .5, ph + a); }
    if (s === 'tail') { const a = S ? X + 12 : B ? X + 7 : X + 11; flow(P, a, Y + 3, S ? 13 : 12, S ? .3 + d * .2 : B ? .05 : .3, S ? Math.max(.3, .9 - d * .2) : .95, 4, 1, c, 1.4, ph); P.ell(a + .4, Y + 3, 1.6, 1.6, L.trim || '#b5472f'); }
    if (s === 'twin') for (const a of S ? [11] : [0, 13]) { const g = S ? 1 : a ? 1 : -1; flow(P, X + a + g * .5, Y + 4, 13, (S ? .22 + d * .2 : .28 * g), S ? Math.max(.35, .92 - d * .18) : .95, 4, 1, c, 1.2 * g, ph); P.ell(X + a + g * .5, Y + 4, 1.5, 1.5, L.trim || '#b5472f'); }
    if (s === 'bob' && B) P.ell(X + 7, Y + 9, 6.6, 4.4, c);
  }

  G.drawHero = (L, pn, view = 'S') => {
    const q0 = POSES[pn] || POSES.idle, P = new G.Painter(W, H), v = view === 'E' ? 'S' : view, S = v === 'S', B = v === 'B', bl = L.build || 0, bot = L.kind === 'robot', wp = L.weapon, armed = pn === 'wind' || pn === 'swing' || pn === 'magic';
    let q = q0; const ph = { idle2: 1, walk2: 1.4, walk3: 2.8, walk4: 4.2, ready2: 1.4, swing: 2, dash: 1 }[pn] || 0;
    /* 武器ごとの構え */
    if (armed) { const o = wp === 'bow' ? { wind: { hp: [1, 1], ln: 1, n: [1.4, .8], f: [-7.8, .6] }, swing: { hp: [0, 1], ln: 0, N: [4.4, 0], K: [-4, 0], n: [6, -1.4], f: [-7.8, .6], fl: 2 } } : wp === 'gun' ? { wind: { hp: [1, 1], ln: 0, n: [-3.6, 3.4], f: [-6, 3.4], wa: 90 }, swing: { hp: [1, 1], ln: 2, N: [5, 0], K: [-3.6, 0], n: [-2.4, 2], f: [-5, 2], wa: 80, fl: 2 }, magic: { n: [-3.6, 3.4], f: [-6, 3.4], wa: 90 } } : wp === 'dagger' ? { wind: { hp: [1, 1], ln: -1, n: [6.6, 1.4], f: [-5.6, 1], wa: 30 }, swing: { wa: 92 } } : null; if (o && o[pn]) q = Object.assign({}, q0, o[pn]); }
    const hp = S ? q.hp : [0, Math.min(1, q.hp[1])], ln = S ? q.ln : 0, sh = Math.round((L.short || 0)), px = CX + hp[0], hy = GY - 8 + hp[1] * .75, cx = px + ln, cy = Math.round(GY - 18 + hp[1] + (q.cy || 0) + sh), fl = q.fl || 0, lift = pn === 'idle2' ? 1 : 0;
    const X = Math.round(cx - (S ? 7.4 : 7) + (S && q.hd ? q.hd[0] : 0)), Y = cy - 12 + (q.hd ? q.hd[1] : 0), sw = (S ? 3.4 : 3.8) + bl * .55, ww = (S ? 2.7 : 2.9) + bl * .5;
    const o = L.outfit, main = L.top, sub = L.top2 || main, leg = L.leg || '#4b4350', boot = L.boot || '#53382c', trim = L.trim || '#c98f2e', slv = L.sleeve || (o === 'armor' ? sub : main), DK = { up: -.42 }, metal = '#5d6670';

    /* --- 背中側の物 --- */
    const flap = [0, 1, 1, 0][Math.round(ph) & 3] + (fl > 2 ? -2 : 0);
    const wings = () => { const c = L.wing; for (const s of S ? [1] : [1, -1]) { const a = cx + (S ? 1.6 : 1.4) * s, t = cy + 2, f = flap;
      if (L.wings === 'leaf') { P.poly([[a, t + 1], [a + 4 * s, t - 6 + f], [a + 10 * s, t - 11 + f], [a + 14 * s, t - 10 + f], [a + 13 * s, t - 4 + f], [a + 7 * s, t + 1]], c, { shade: 'v' }); P.part--; P.line(a + s, t, a + 12 * s, t - 9 + f, c, 1); P.line(a + 5 * s, t - 1, a + 12 * s, t - 5 + f, c, 1); P.poly([[a, t + 2], [a + 6 * s, t + 2], [a + 11 * s, t + 6 - f], [a + 9 * s, t + 10 - f], [a + 4 * s, t + 7]], c, { shade: 'v' }); P.part--; P.line(a + 2 * s, t + 3, a + 9 * s, t + 8 - f, c, 1); }
      else if (L.wings === 'dragon') { const k = [a + 6 * s, t - 10 + f], e = [a + 16 * s, t - 7 + f]; P.poly([[a, t + 1], k, e, [a + 15 * s, t + 5], [a + 11.6 * s, t + 1], [a + 9.6 * s, t + 7], [a + 6.4 * s, t + 3], [a + 3 * s, t + 6]], c, { shade: 'v' }); P.part--; P.line(k[0], k[1], a + 11 * s, t + 1, c, 1); P.line(k[0], k[1], a + 6 * s, t + 3, c, 1); P.cap(a, t + 1, k[0], k[1], 1, .8, L.horn || c); P.cap(k[0], k[1], e[0], e[1], .8, .4, L.horn || c); }
      else for (let i = 0; i < 5; i++) { P.cap(a + s, t + i * 1.2, a + (15 - i * 1.9) * s, t - 9 + i * 4.4 + f, 1.7, .7, c, { up: i % 2 ? -.2 : .12 }); } } };
    const tail = () => { const c = L.tailc || L.hair || main, a = px + (S ? 2.4 : 1), b = hy - 1, d = S ? 1 : 1, f = flap;
      if (L.tail === 'fox') { P.cap(a, b, a + 6 * d, b + 2 - f, 1.2, 2.6, c); P.cap(a + 6 * d, b + 2 - f, a + 10 * d, b - 4 - f, 2.8, 2.4, c); P.cap(a + 10 * d, b - 4 - f, a + 10.6 * d, b - 8 - f, 1.8, .6, L.tailTip || '#f1e6cf'); }
      else if (L.tail === 'cat') { flow(P, a, b, 7, .9, .3, 2, 2, c, .6, ph); P.cap(a + 6.6, b + 2, a + 9, b - 5 - f, 1, .9, c); }
      else { P.cap(a, b, a + 6, b + 4, 2.4, 1.8, c); P.cap(a + 6, b + 4, a + 12, b + 5 - f, 1.8, 1, c); P.cap(a + 12, b + 5 - f, a + 15, b + 2 - f, 1, .4, c); P.part--; for (let i = 0; i < 4; i++) P.px(a + 3 + i * 3, b + 1 + i, c, 4); } };
    const cape = () => { const c = L.cape, e = S ? 2 + Math.max(0, fl) * 3.2 : 1.6, u = S ? Math.max(0, fl) * 1.6 : 0, w = Math.sin(ph) * .8; if (S) { P.poly([[cx - 1, cy], [cx + sw, cy], [cx + sw + 1.4 + e * .5, cy + 8], [cx + sw + 2 + e + w, GY - 4 - u], [cx + 1 + e * .5, GY - 2 - u * .4]], c); fold(P, cx + 2, cy + 4, cx + 2.4 + e * .7, GY - 4 - u, c); fold(P, cx + 4, cy + 7, cx + 4 + e, GY - 5 - u, c, 0); } else { P.poly([[cx - sw, cy], [cx + sw, cy], [cx + sw + 1.4, cy + 8], [cx + sw + 2 + w, GY - 3], [cx - sw - 2 + w, GY - 3], [cx - sw - 1.4, cy + 8]], c); if (B) for (const a of [-3, 0, 3]) fold(P, cx + a * .6, cy + 3, cx + a + w, GY - 4, c); } };
    const sash = () => { if (!L.sash) return; const a = px + (S ? ww : 2), d = .25 + Math.max(0, fl) * .22; flow(P, a, hy - 2, 8, S ? d : .2, Math.max(.3, 1 - d * .8), 2, 1, L.sash, 1, ph); flow(P, a, hy - 2, 10, S ? d + .12 : .3, Math.max(.3, .9 - d * .8), 2, 1, L.sash, 1, ph + 2, 1); };
    const scarfT = () => { if (!L.scarf) return; const d = .5 + Math.max(0, fl) * .2; flow(P, cx + (S ? 2.4 : 2), cy + 1, 11, S ? Math.min(1, d) : .3, S ? Math.max(.1, .8 - d * .7) : .9, 3, 1, L.scarf, 1.3, ph); };
    const pack = () => { const a = cx + (S ? 4.6 : 0); P.ell(a, cy + 5, S ? 3.6 : 4.8, 5, L.pack); P.cap(a - 2, cy + .4, a + 2.4, cy + .4, 1.5, 1.5, L.top2); P.part++; P.rect(a - 1, cy + 5, 2, 2, L.trim, 2); };

    /* --- 足 --- */
    const footY = GY, one = (hx, f, far) => {
      let fx, fy; const dk = far ? DK : null, tw = (o === 'wrap' ? 1.9 : 1.45) + bl * .16;
      if (S) { fx = CX + f[0] + (bl > 1 ? Math.sign(f[0]) : 0); fy = footY - f[1]; } else { fx = hx; const m = f[0] < -3 ? 1 : f[0] > 3 ? -1 : 0; fy = footY - f[1] * .8 + (B ? -m : m) * .8 - .4; }
      const ay = fy - 1.6, k = [0, 0, fx + (S ? .6 : 0), ay], kx = (hx + k[2]) / 2, ky = (hy + ay) / 2; /* 膝は曲げない。腰から足首まで1本の線で、途中から靴の色に替える */
      if (bot) { P.cap(hx, hy, kx, ky, 1.2, 1.1, metal, dk); P.cap(kx, ky, k[2], k[3], 1.7, 1.9, boot, dk); }
      else { P.cap(hx, hy - .4, kx, ky, tw + .25, tw, leg, dk); const hi = o === 'armor' || o === 'coat' || o === 'tunic'; P.cap(kx, ky + (hi ? 0 : 1.4), k[2], k[3], hi ? tw + .15 : tw, 1.4, hi ? boot : o === 'wrap' ? leg : boot, dk); if (hi && !far) { P.part--; P.px(kx - 1, ky, boot, 4); } }
      const c = boot; if (S) { P.cap(k[2] + .4, fy - .7, k[2] - 1.9 - (bot ? .5 : 0), fy - .5 + (f[1] > 1 ? .8 : 0), 1.35, 1, c, dk); } else P.cap(fx - .7, fy - .7, fx + .7, fy - .7, 1.2 + (bot ? .4 : 0), 1.2 + (bot ? .4 : 0), c, dk);
    };
    const legs = () => { if (S) { one(px - 1.1, q.K, 1); one(px + 1.1, q.N, 0); } else { const w = 1.7 + bl * .35; one(px - w, q.K, 0); one(px + w, q.N, 0); } };

    /* --- 腕。武器は攻撃の間だけ --- */
    const arm = (sx, sy, h, far) => {
      const dk = far ? DK : null, tw = 1.15 + bl * .2, e = bend(sx, sy, sx + h[0], sy + h[1], 4.1, 4.1, S ? (h[1] < -2 ? .3 : 1) : Math.sign(h[0]) || 1, .8), c = bot ? metal : slv, fc = bot ? main : o === 'armor' ? main : L.glove && o !== 'robe' ? L.glove : slv;
      P.cap(sx, sy, e[0], e[1], tw + .15, tw, c, dk); P.cap(e[0], e[1], e[2], e[3], tw, o === 'robe' ? 2.3 : tw - .1 + (bot ? .4 : 0), fc, dk); if (o === 'robe' || o === 'coat') { P.part--; const m = Math.hypot(e[2] - e[0], e[3] - e[1]) || 1, ux = (e[2] - e[0]) / m, uy = (e[3] - e[1]) / m; for (const s of [-1, 0, 1]) P.px(e[2] - uy * s * 1.2 - ux * .2, e[3] + ux * s * 1.2 - uy * .2, trim, far ? 1 : 2); }
      const d = Math.hypot(e[2] - e[0], e[3] - e[1]) || 1, hx = e[2] + (e[2] - e[0]) / d * 1, hyy = e[3] + (e[3] - e[1]) / d * 1; P.ell(hx, hyy, 1.35 + bl * .12, 1.35 + bl * .12, L.glove || (bot ? '#8a949c' : L.skin), dk);
      if (o === 'armor') { P.ell(sx + (S ? .2 : 0), sy - .3, 2.5 + bl * .2, 2.1 + bl * .2, main, dk); if (!far) { P.part--; P.px(sx - 1, sy + 1.4, trim, 2); P.px(sx, sy + 1.6, trim, 2); P.px(sx + 1, sy + 1.4, trim, 1); } }
      return [hx, hyy];
    };

    /* --- 胴と服 --- */
    const torso = (c, a = sw, b = ww, y2 = hy + .6) => P.poly([[cx - a, cy + .6], [cx - a + .8, cy], [cx + a - .8, cy], [cx + a, cy + .8], [px + b, y2], [px - b, y2]], c);
    const belt = (c, y = hy - 2, r = .9) => P.cap(px - ww - .2, y, px + ww + .2, y, r, r, c), fx = S ? -1.4 : 0, sway = S ? Math.max(-1, fl) * 1.1 : 0, wob = Math.sin(ph) * .6;
    const skirt = (c, y1, y2, w1, w2, n = 3) => { P.poly([[px - w1, y1], [px + w1, y1], [px + (w1 + w2) / 2 + sway * .5, (y1 + y2) / 2], [px + w2 + sway + wob, y2 - Math.max(0, sway) * .4], [px + sway * .5, y2 + .6], [px - w2 + sway * .3 + wob, y2]], c); for (let i = 0; i < n; i++) { const k = (i + 1) / (n + 1) * 2 - 1; fold(P, px + k * w1, y1 + 2, px + k * w2 + sway * .7 + wob, y2 - 1, c, i < 2 ? 1 : 0); } };
    const body = () => {
      if (o === 'robe') {
        torso(main); skirt(main, hy - 3, GY - 1.6, ww + .2, ww + 3.2 + bl); { P.part--; for (let a = Math.ceil(px - ww - 3 + sway * .3); a < px + ww + 3.4 + sway; a++) for (const b of [GY - 3, GY - 2]) { const j = (b * W + a) * 4; if (P.d[j + 3] && P.id[b * W + a] >= P.part - 1) P.px(a, b, trim, b === GY - 3 ? 3 : 2); } }
        if (!B) { P.poly([[cx + fx - 2.2, cy], [cx + fx + 2.2, cy], [cx + fx, cy + 4.4]], sub, { shade: 3 }); P.poly([[px + fx - 1.4, hy - 2], [px + fx + 1.4, hy - 2], [px + fx + 1.9 + sway * .5, GY - 3], [px + fx - 1.9 + sway * .5, GY - 3]], sub); P.part--; P.px(px + fx, hy + 2, trim, 2); P.px(px + fx, hy + 4, trim, 2); } belt(sub === main ? trim : trim, hy - 2.6, .8);
      } else if (o === 'armor') {
        torso(sub); skirt(sub, hy - 2, hy + 4, ww, ww + 1.4, 2); P.poly([[cx - sw + .2, cy + .4], [cx + sw - .2, cy + .4], [px + ww + .3, hy - 3.4], [px + fx, hy - 2], [px - ww - .3, hy - 3.4]], main);
        P.part--; if (!B) { P.line(cx + fx, cy + 2, px + fx, hy - 3, main, 4); P.line(cx + fx + 1, cy + 3, px + fx + 1, hy - 3, main, 1); P.line(cx - sw + 1, cy + 1, cx + sw - 2, cy + 1, trim, 2); } else P.line(cx, cy + 2, px, hy - 3, main, 1);
        for (const s of [-1, 1]) { P.poly([[px + s * .6, hy - 1], [px + s * (ww + .8), hy - 1], [px + s * (ww + 1.8) + sway * .3, hy + 3], [px + s * 1.4, hy + 3.6]], main, { shade: 'v' }); } belt(trim);
      } else if (o === 'coat') {
        torso(sub); const hem = GY - 2.6, k = S ? sway : 0; if (B) { torso(main); skirt(main, hy - 3, hem, ww, ww + 2.4); P.part--; P.line(px, hy, px + wob, hem - 1, main, 0); } else {
          P.poly([[cx + fx + 1.6, cy], [cx + sw - .4, cy], [cx + sw, cy + 1], [px + ww + .4, hy - 2], [px + ww + 2.6 + k * 1.5 + wob, hem - Math.max(0, k) * .6], [px + 1 + k, hem], [px + .4, hy - 2]], main); fold(P, px + ww - 1, hy, px + ww + k + wob, hem - 1, main);
          P.poly([[cx - sw, cy + .8], [cx + fx - 1, cy], [px + fx - .8, hy - 2], [px - ww - 1.4 + k * .4, hem - .4], [px - ww - .4, hy - 2]], main); P.part--; P.line(cx + fx - 1, cy + 1, px + fx - .8, hy, trim, 2); P.line(cx + fx + 2, cy + 1, px + fx + 2, hy, trim, 1); } belt(trim, hy - 2.4, .7);
      } else if (o === 'wrap') {
        torso(main, sw + .2, ww + .2); skirt(main, hy - 2, hy + 3.6, ww, ww + 1.3, 2); if (!B) { P.part--; for (const [d, i] of [[0, 3], [1, 2]]) { P.line(cx - sw + 1.4 + d, cy, cx + 1.6 + d, hy - 4, sub, i); } P.line(cx + sw - 1.6, cy, cx - .4, cy + 5, sub, 2); fold(P, cx + 2, cy + 6, px + 2, hy - 3, main, 0); } belt(trim, hy - 2, 1.3); P.part--; P.line(px - ww + .4, hy - 2, px + ww - 1, hy - 1.4, trim, 1);
      } else if (o === 'frame') {
        P.cap(cx, cy + 1, px, hy, 1.6, 1.6, metal); P.poly([[cx - sw - .4, cy + 1], [cx - sw + .8, cy], [cx + sw - .8, cy], [cx + sw + .4, cy + 1], [cx + sw - .4, cy + 6], [cx - sw + .4, cy + 6]], main); P.poly([[px - ww + .4, hy - 2], [px + ww - .4, hy - 2], [px + ww + .6, hy + 1.6], [px - ww - .6, hy + 1.6]], sub); P.part++;
        if (!B) { P.line(cx - sw, cy + 1, cx + sw - 1, cy + 1, trim, 2); P.rect(cx + fx - 1.4, cy + 2.6, 4, 3, '#2a3138', 1); P.glow(() => { P.px(cx + fx - .6, cy + 3.6, L.glow, 3); P.px(cx + fx + 1.2, cy + 3.6, L.eye, 3); }); } else { P.rect(cx - 2.6, cy + 2, 2, 4, trim, 2); P.rect(cx + 1, cy + 2, 2, 4, trim, 1); }
      } else {
        torso(main); skirt(main, hy - 2, hy + 3, ww, ww + 1.9, 2); if (!B) { P.poly([[cx + fx - 2, cy], [cx + fx + 2, cy], [cx + fx + .4, cy + 3.4]], sub, { shade: 3 }); fold(P, cx + 1.6, cy + 3, px + 1.4, hy - 3, main); } P.part--; for (let a = -ww - 1; a < ww + 1.6; a += 1) P.px(px + a + sway * .6, hy + 2, trim, a > 1 ? 1 : 2); belt(L.sash || trim, hy - 2.4, .8);
      }
      if (L.scarf) { P.cap(cx - sw + .6, cy + .4, cx + sw - .6, cy + .6, 1.4, 1.4, L.scarf); }
      if (L.cape && !B) { P.cap(cx - sw + .8, cy + .2, cx + sw - .6, cy + .2, 1, 1, L.cape); P.part++; P.px(cx + fx, cy + 1, trim, 4); P.px(cx + fx + 1, cy + 1, trim, 2); }
    };

    if (S) {
      if (L.wings) wings(); if (L.tail) tail(); if (L.cape) cape(); if (L.pack) pack(); sash(); scarfT(); mane(P, L, X, Y, v, fl, ph);
      const fs = [cx - sw + .8, cy + 2], ns = [cx + sw - 1.2, cy + 2.2], bow = wp === 'bow' && armed;
      legs(); const fh = arm(fs[0], fs[1], q.f, true);
      if (bow) { weapon(P, L, fh[0], fh[1]); arm(fs[0], fs[1], q.f, true); }
      body();
      if (L.shield && armed) { const a = fh[0] - .6, b = fh[1] + (pn === 'wind' ? 1 : 0); P.poly([[a - 3.4, b - 5], [a + 3.4, b - 5], [a + 3.2, b + 2], [a, b + 6], [a - 3.2, b + 2]], L.shield); P.part--; P.line(a - .5, b - 4, a - .5, b + 4, trim, 3); P.line(a - 3, b - 1, a + 2.6, b - 1, trim, 2); }
      head(P, L, X, Y, v, q.z, fl);
      if (armed && !bow && wp) { const e = bend(ns[0], ns[1], ns[0] + q.n[0], ns[1] + q.n[1], 4.1, 4.1, 1, .8); weapon(P, L, e[2], e[3], q.wa || 0); }
      const nh = arm(ns[0], ns[1], q.n, false);
      if (bow) { P.part++; const a = fh[0] + 1.4, st = pn === 'wind'; for (const s of [-1, 1]) P.line(a, fh[1] + s * 11, st ? nh[0] : a, st ? nh[1] : fh[1], '#e4dfcc', 2); if (st) { P.line(nh[0], nh[1], fh[0] - 6, fh[1], '#7a4a2c', 2); P.px(fh[0] - 6, fh[1], '#d5dcde', 3); P.px(fh[0] - 7, fh[1], '#d5dcde', 3); } }
    } else {
      const m = q.N[0] < -2 ? 1 : q.N[0] > 3 ? -1 : 0, a1 = [-1.7 - bl * .1, 7.4 - lift - Math.max(0, m) * 1.6], a2 = [1.7 + bl * .1, 7.4 - lift - Math.max(0, -m) * 1.6], as = sw - .2;
      if (!B) { if (L.wings) wings(); if (L.tail) tail(); if (L.cape) cape(); if (L.pack) pack(); scarfT(); mane(P, L, X, Y, v, fl, ph); }
      legs(); if (B) { arm(cx - as, cy + 2, a1, false); arm(cx + as, cy + 2, a2, false); }
      body(); if (!B) { arm(cx - as, cy + 2, a1, false); arm(cx + as, cy + 2, a2, false); }
      if (B) { if (L.cape) cape(); if (L.pack) pack(); scarfT(); }
      sash(); head(P, L, X, Y, v, 0, fl); if (B) { mane(P, L, X, Y, v, fl, ph); if (L.hs === 'long' && L.hat) hat(P, L, X, Y, v); if (L.tail) tail(); if (L.wings) wings(); }
    }
    if (q.lie) lay(P);
    tidy(P); return trimTo(outline(P));
  };
  /* 仕上げの掃除。周りに同じ色が無い1ドットをなじませ、平らな縁に出た1ドットを削り、くぼみを埋める */
  const tidy = P => {
    const { w, h, d, id, dk } = P, K = P.keep || [0, 0, -1, -1], c = i => d[i * 4 + 3] ? d[i * 4] << 16 | d[i * 4 + 1] << 8 | d[i * 4 + 2] : -1, src = new Int32Array(w * h); for (let i = 0; i < w * h; i++) src[i] = c(i);
    const paint = (i, j) => { for (let q = 0; q < 4; q++) d[i * 4 + q] = d[j * 4 + q]; for (let q = 0; q < 3; q++) dk[i * 3 + q] = dk[j * 3 + q]; id[i] = id[j]; };
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x, N4 = [i - w, i - 1, i + 1, i + w], n = N4.filter(j => src[j] >= 0); if (y >= K[1] && y <= K[3] && x >= K[0] && x <= K[2]) continue;
      if (src[i] < 0) { if (n.length === 4) paint(i, i - 1); continue; } if (d[i * 4 + 3] !== 255) continue;
      if (n.length === 1 && y > K[3] + 2 && K[3] > 0) { const j = n[0], v = Math.abs(j - i) === w, a = v ? 1 : w; let lone = src[j] !== src[i]; for (let q = -1; q < 2 && lone; q++) for (let k = -1; k < 2; k++) if ((q || k) && src[i + q * w + k] === src[i]) lone = false; if (lone || src[j - a] >= 0 && src[j + a] >= 0) { d[i * 4 + 3] = 0; id[i] = 0; continue; } }
      if (n.length < 3) continue; let same = 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) if ((a || b) && src[i + b * w + a] === src[i]) same++; if (same) continue;
      let best = -1, m = 0; for (const j of n) { if (id[j] !== id[i] || d[j * 4 + 3] !== 255) continue; let k = 0; for (const q of n) if (src[q] === src[j]) k++; if (k > m) { m = k; best = j; } } if (best >= 0) { const o = id[i]; paint(i, best); id[i] = o; }
    }
  };
  /* 倒れた姿は、立ち姿を横へ倒して作る */
  const lay = P => { const d = P.d, id = P.id, dk = P.dk, w = P.w, h = P.h; P.d = new Uint8Array(d.length); P.id = new Uint16Array(id.length); P.dk = new Uint8Array(dk.length); let bot = 0; const out = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const s = y * w + x; if (!d[s * 4 + 3]) continue; const ny = x, nx = CX + (GY - 15) - y; bot = Math.max(bot, ny); out.push([nx, ny, s]); } for (const [a, b, s] of out) { const y = b - bot + GY; if (a < 0 || a >= w || y < 0) continue; const t = y * w + a; for (let c = 0; c < 4; c++) P.d[t * 4 + c] = d[s * 4 + c]; P.id[t] = id[s]; for (let c = 0; c < 3; c++) P.dk[t * 3 + c] = dk[s * 3 + c]; } };
  /* 輪郭は黒ではなくその場所の濃い色。光の当たる左上は少し明るくする */
  const outline = P => { P.finish({ outline: false }); const { w, h, d, dk } = P, out = d.slice(), A = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? 0 : d[(y * w + x) * 4 + 3]; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const j = (y * w + x) * 4; if (d[j + 3]) continue; let s = 0, r = 0, g = 0, b = 0, lt = 0; for (const [a, c, l] of [[1, 0, 1], [0, 1, 1], [-1, 0, 0], [0, -1, 0]]) if (A(x + a, y + c) === 255) { const q = ((y + c) * w + x + a) * 3; r += dk[q]; g += dk[q + 1]; b += dk[q + 2]; s++; lt += l; } if (s) { const k = lt === s ? .86 : .6; out[j] = r / s * k + 7; out[j + 1] = g / s * k + 4; out[j + 2] = b / s * k + 11; out[j + 3] = 255; } } P.d = out; return P; };
  /* 左右同じ幅で余白を切り落とす。足元と中心は変わらない */
  const trimTo = P => { const { w, h, d } = P; let m = 0, t = h; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3]) { m = Math.max(m, x < CX ? CX - x : x - CX + 1); t = Math.min(t, y); } const nw = m * 2, nh = h - t, o = new G.Painter(nw, nh); for (let y = 0; y < nh; y++) { const s = ((y + t) * w + CX - m) * 4; o.d.set(d.subarray(s, s + nw * 4), y * nw * 4); } return o; };

  G.HERO_POSES = Object.keys(POSES);
  /* 必要になった時に描く。名前は h:番号:姿勢:向き */
  const skins = new Map(), skinRamp = c => { if (Array.isArray(c)) return c; let r = skins.get(c); if (!r) { const [h, a, l] = G.toHsl(G.hex(c)), T = G.toRgb, w = G.toward; r = [T(w(h, 350, 14), a * .7, l * .4), T(w(h, h > 60 && h < 300 ? 230 : 0, 9), a * .82, l * .8), G.hex(c), T(w(h, 45, 5), a, l + (1 - l) * .26), T(w(h, 45, 8), a, l + (1 - l) * .5)]; skins.set(c, r); } return r; };
  G.heroSprite = (id, pose = 'idle', view = 'S') => {
    const n = 'h:' + id + ':' + pose + ':' + view;
    if (!G.atlas.map[n]) { const L0 = (G.HEROES[id] || G.NPCS[id]).look, L = L0.kind === 'robot' ? L0 : Object.assign({}, L0, { skin: skinRamp(L0.skin) }); G.atlas.add(n, G.drawHero(L, pose, view)); }
    return n;
  };
  G.HERO_SIZE = { w: 48, h: 48, foot: 3 };
})();
