/* 地面を作る。種から 256×256 点の区画を何枚でも描き出し、段差・水・道・置き物の位置も一緒に決める。
   低い所から見た地面に見せるため、地形と模様は縦を TILT 倍に詰める。画面の縦1点は、土地の上では 1/TILT 点ぶん */
(function (G) {
  'use strict';
  const SL = G.SL, TILT = 0.62, N = 256, M = 44, W = N + M * 2, STEP = 4, GN = W / STEP + 1, imul = Math.imul, floor = Math.floor, S = Math.sin;
  function h2(x, y, s) { let h = imul(x | 0, 374761393) ^ imul(y | 0, 668265263) ^ imul(s | 0, 1274126177); h = imul(h ^ (h >>> 13), 1103515245); h ^= h >>> 16; h = imul(h, 2246822519); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; }
  function vn(x, y, s) { const i = floor(x), j = floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = h2(i, j, s), b = h2(i + 1, j, s), c = h2(i, j + 1, s), d = h2(i + 1, j + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
  const fb = (x, y, s) => vn(x, y, s) * 0.62 + vn(x * 2.13 + 7.3, y * 2.13 + 3.1, s + 1) * 0.27 + vn(x * 4.4 + 1.7, y * 4.4 + 9.2, s + 2) * 0.11;
  const ramp = s => s.split(' ').map(h => [0, 2, 4].map(i => { const v = parseInt(h.slice(i, i + 2), 16) >> 3; return v << 3 | v >> 2; }));
  const R = {
    grass: ramp('16302c 1f4434 2c5c36 3e7638 58923e 7cae4a a6c85c d4e080'), meadow: ramp('1c3428 2c4e2c 446c30 638a36 88a844 b0c458 d2da74 ecec9c'),
    dirt: ramp('38242a 503430 6e4a38 8e6646 ae8658 c8a470 dcc08c eed8ac'), rockF: ramp('20202e 30323e 464852 5e6066 78787a 949088 b0aa9a cec6b0'),
    river: ramp('123050 18446a 205c84 2c789c 4498b4 70b8c8 a8d8dc e4f8f0'), autumn: ramp('24241c 383622 54482a 746034 947c40 b49a52 d0b86c e8d494'),
    paddyW: ramp('22303a 32464c 46605e 5e7c74 84a08c b0bea0 d6d4b4 f2ead0'), paddy: ramp('1c3a34 28503c 386a40 508646 70a24e 98be5e c0d67c e4eca8'), roadJ: ramp('3a2c2a 54403a 70584a 8e745c aa9072 c4ac8c d8c4a6 ece0c6'),
    asph: ramp('10121e 181c2a 222838 2e3648 3e4858 525e6c 707c86 98a2a4'), tileC: ramp('1a1c2c 262a3e 363c52 485066 5e687c 7a8490 9aa2a8 c0c4c0'), neon: ramp('0c4a66 1678a0 30b4cc 74ecec b8fcf4 ff9cc8 ffd8e4 ffffff'),
    sponge: ramp('6a4028 8a5832 ac7640 c89654 deb46c eccc88 f6e0a8 fcf0cc'), mintG: ramp('3c6a5c 508672 6aa48a 88bea0 a6d4b6 c2e4cc daf0de f2fcf0'), pinkG: ramp('8a4860 a86078 c67e90 dc9ca6 ecb8ba f6d0cc fce4de fff6f0'), milk: ramp('b0988c c8b0a0 dcc8b4 ecdcc8 f6ecd8 fcf6e8 fffcf4 ffffff'), chocW: ramp('2c1416 40201c 5a3024 744430 90603e ae8058 cca47c ecd0ac'),
    iron: ramp('141822 1e2430 2a3240 3a4452 4e5a66 68747c 88928e b4b8ac'), brickF: ramp('2a1a1e 40262a 5c3632 7a4a3c 966248 b07e5c c69c78 dcbc9c'), oil: ramp('0c0e18 121624 1a2234 263248 36485c 506878 7e96a0 b8c8c8'),
    snow: ramp('5a74a4 7690b8 94accc b0c6dc c8d8e8 dee8f2 f0f6fa ffffff'), ice: ramp('284a7c 3a6898 5088b4 70a8ca 94c4da b8dce8 d8eef2 f6fcfc'), snowD: ramp('48587c 5e7094 7a8cac 98aac2 b4c2d4 cedae4 e4ecf0 f8fcfc'),
    sand: ramp('6a4028 8a5a34 aa7842 c89654 deb068 ecc680 f6da9c fcecbe'), sandF: ramp('54301e 744428 965e34 b47c44 cc9a58 dfb672 eed094 f8e6b8'), oasis: ramp('104450 165c68 1e7880 30989a 54b8ae 88d4c0 bce8d6 ecfcf0'),
    grave: ramp('141c28 1c2a32 283c3c 384f46 4c6550 667e5e 88987a b0b89c'), graveD: ramp('1c1a28 2a2634 3c3642 504a50 68605e 84786e a29686 c4b8a4'), bog: ramp('101c2c 162a3c 1e3c4c 2a525c 3e6e6c 5c8e80 8ab09a c0d4bc'),
    seaS: ramp('28485c 38607a 507c8c 70989a 94b2a4 b6c8ac d4dab8 ecead0'), seaD: ramp('10283c 183a52 22506a 2f687e 44828e 629e9c 8abab0 bcd8c8'), seaR: ramp('1c2a40 2a3c54 3a526a 4e6a7e 668490 829e9e a4b8ae c8d2c0'),
    moon: ramp('1e1e2a 30303c 464650 5e5e64 787878 94928e b2aea4 d4d0c0'), moonD: ramp('14141e 20202c 30303c 44444e 5a5a60 727274 8e8c88 b0aca2'), moonF: ramp('0e0e18 181822 262630 383840 4c4c52 646466 807e7c a29e96'),
    road: ramp('20222c 2e303a 40424a 54565c 6a6a6c 84827e a09c92 c2bcac'), weedG: ramp('1c2c24 2a4028 3e5a2e 587638 789248 9cae5e bec87c dee0a4'), concF: ramp('24262e 34363e 484a50 5e6064 78787a 92908c aeaaa0 ccc6b8'),
    mossG: ramp('14261e 1e3a26 2c5230 406c3a 5a8846 7ca458 a4c072 ccda98'), litter: ramp('2c2818 443c20 605428 7e7034 9c8c44 b8a85a d2c67a e8e0a4'), stepF: ramp('22262a 32383a 484e4c 60665f 7c8074 989a88 b4b4a0 d2d0ba'),
    flR: ramp('7a1c2c b03038 dc5048 f47c64 ffac8c ffd4bc fff0e4 ffffff'), flY: ramp('8a5a18 bc8420 e4b030 f8d450 ffea84 fff6b8 fffce0 ffffff'), flB: ramp('28386c 3a58a0 5480c8 7caae4 a8ccf4 d0e6fc eef8ff ffffff'), flW: ramp('8890a8 a8b0c0 c8d0d4 e4e8e4 f6f6ee fffcf8 ffffff ffffff'), choc: ramp('2c1614 44241c 603626 7e4e34 9c6a48 ba8a64 d6b08c f0d8b8'), cyan: ramp('0c3a5a 145c84 2088ac 38b4c8 6cdcdc a8f4e8 dcfcf4 ffffff')
  };
  const DARK = [10, 8, 18];

  /* 小さな模様。+ は一段明るく、- は一段暗く */
  const TUFT = [['..+.....', '+.+.+...', '-++++...', '.---....'], ['....+...', '..+.+.+.', '..-+++-.', '...---..'], ['.+......', '.++.....', '--+.....', '........'], ['.....+..', '...+.+..', '...-+-..', '........']];
  const PEB = [['.++.....', '+++-....', '.---....', '........'], ['........', '....+...', '...+-...', '........'], ['.....++.', '....++--', '.....--.', '........']];
  const LEAFB = [['+++.....', '..-++...', '........', '........'], ['....+++.', '.++-....', '........', '........'], ['.+......', '..+.....', '..-+....', '....+...'], ['......+.', '.....+..', '....-...', '........']];
  const SPK = [['........', '...+....', '........', '........'], ['........', '......-.', '........', '........']];
  const mot = (L, x, y, cw, ch, s, p) => { const j = floor(y / ch), xx = x + (j & 1) * (cw >> 1), i = floor(xx / cw), q = h2(i, j, s); if (q > p) return 0; const m = L[floor(q / p * L.length) % L.length], c = m[y - j * ch] && m[y - j * ch][xx - i * cw]; return c === '+' ? 1 : c === '-' ? -1 : 0; };
  /* 石畳。[石の明るさ, 目地か] */
  const cell = [0, 0]; const cob = (x, y, cw, ch, s) => { const i = floor(x / cw), j = floor(y / ch); let a = 9e9, b = 9e9, v = 0, ay = 0; for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { const dx = (i + p + 0.2 + h2(i + p, j + q, s) * 0.6) * cw - x, dy = (j + q + 0.2 + h2(i + p, j + q, s + 1) * 0.6) * ch - y, d = dx * dx + dy * dy * (cw * cw) / (ch * ch); if (d < a) { b = a; a = d; v = h2(i + p, j + q, s + 2); ay = dy; } else if (d < b) b = d; } cell[0] = v; cell[1] = Math.sqrt(b) - Math.sqrt(a); return ay; };

  /* 面の描き方。返り値は明るさの段。o.r に色の並び、o.a に水や光の印を入れる */
  const F = {
    grass: (x, y, o, r, s) => { o.r = r; const t = vn(x / 62, y / 38, s) + (h2(x >> 2, y >> 1, s + 5) - 0.5) * 0.14; return 3 + (t > 0.64 ? 1 : t < 0.34 ? -1 : 0) + mot(TUFT, x, y, 8, 4, s + 9, 0.56); },
    lush: (x, y, o, r, s) => { o.r = r; const t = vn(x / 40, y / 25, s) + (h2(x >> 1, y, s + 5) - 0.5) * 0.2; return 3.4 + (t > 0.6 ? 0.8 : t < 0.36 ? -1 : 0) + mot(TUFT, x, y, 8, 4, s + 9, 0.92) * 1.2; },
    dirt: (x, y, o, r, s) => { o.r = r; const t = vn(x / 36, y / 14, s) + (h2(x >> 2, y, s) - 0.5) * 0.12; return 4 + (t > 0.66 ? 0.8 : t < 0.32 ? -0.8 : 0) + mot(PEB, x, y, 14, 7, s + 3, 0.38); },
    cobble: (x, y, o, r, s) => { o.r = r; const d = cob(x, y, 13, 6.4, s); return cell[1] < 1.7 ? 1.6 : 3.4 + cell[0] * 1.6 + (d > 1.2 ? 0.9 : d < -1.6 ? -0.7 : 0); },
    sand: (x, y, o, r, s) => { o.r = r; const w = vn(x / 90, y / 56, s), q = S((y + S(x / 26 + w * 9) * 3.2) * 0.78 + w * 16), t = vn(x / 120, y / 50, s + 4); return 4 + (t > 0.6 ? 0.7 : t < 0.36 ? -0.8 : 0) + (q > 0.86 ? 1 : q < -0.9 ? -1 : 0) + mot(SPK, x, y, 11, 7, s + 2, 0.3); },
    snow: (x, y, o, r, s) => { o.r = r; const t = vn(x / 78, y / 32, s) + (h2(x >> 2, y, s) - 0.5) * 0.08; return 5 + (t > 0.62 ? 1 : t < 0.36 ? -1 : t < 0.42 ? -0.6 : 0) + mot(SPK, x, y, 16, 8, s + 2, 0.42); },
    ice: (x, y, o, r, s) => { o.r = r; o.a = 210; const q = S((x + y) * 0.09 + vn(x / 40, y / 25, s) * 6), c = S(x * 0.16 + S(y * 0.21) * 2.4) + S(y * 0.34 - x * 0.05); return 4 + (q > 0.8 ? 1.4 : q > 0.55 ? 0.6 : 0) + (c > 1.72 ? 2 : c < -1.8 ? -1 : 0); },
    moon: (x, y, o, r, s) => { o.r = r; const t = vn(x / 80, y / 36, s) + (h2(x >> 1, y, s) - 0.5) * 0.12; return 4 + (t > 0.62 ? 0.8 : t < 0.36 ? -0.9 : 0) + mot(PEB, x, y, 14, 8, s + 3, 0.28); },
    asph: (x, y, o, r, s) => { o.r = r; const h = h2(x >> 1, y, s), t = vn(x / 60, y / 26, s + 4); return 3 + (t > 0.62 ? 0.6 : t < 0.3 ? -0.7 : 0) + (h > 0.94 ? 1 : h < 0.05 ? -1 : 0); },
    broken: (x, y, o, r, s) => { const d = cob(x, y, 60, 26, s); if (cell[1] < 1.4 + vn(x / 9, y / 6, s) * 1.8) { o.r = R.weedG; return 3 + mot(TUFT, x, y, 8, 4, s, 0.8); } o.r = r; const h = h2(x >> 1, y, s); return 3.6 + (cell[0] - 0.5) * 1.1 + (d > 9 ? 0.3 : 0) + (h > 0.95 ? 1 : h < 0.05 ? -1 : 0); },
    tile: (x, y, o, r, s) => { o.r = r; const i = floor(x / 24), j = floor(y / 11), u = x - i * 24, v = y - j * 11, q = h2(i, j, s); if (u < 1 || v < 1) return 1.6; return 3.4 + (q > 0.7 ? 0.8 : q < 0.25 ? -0.8 : 0) + (v < 2 || u < 2 ? 0.8 : 0) + (q > 0.93 && (u + v) % 5 < 1 ? -1 : 0); },
    plate: (x, y, o, r, s) => { o.r = r; const i = floor(x / 40), j = floor(y / 18), u = x - i * 40, v = y - j * 18, q = h2(i, j, s); if (u < 1 || v < 1) return 1; if (u < 2 || v < 2) return 5; if (q > 0.55) return 3 + (((x >> 1) + y * 2) % 6 === 0 ? 1.6 : ((x >> 1) - y * 2 + 600000) % 6 === 0 ? 1 : 0); if ((u === 4 || u === 36) && (v === 3 || v === 15)) return 6; if ((u === 5 || u === 37) && (v === 4 || v === 16)) return 1; return 3 + (q < 0.2 ? -0.8 : 0) + (vn(x / 14, y / 6, s) > 0.76 ? -1 : 0); },
    brick: (x, y, o, r, s) => { o.r = r; const j = floor(y / 5), xx = x + (j & 1) * 7, i = floor(xx / 14), u = xx - i * 14, v = y - j * 5, q = h2(i, j, s); return u < 1 || v < 1 ? 1.4 : 3.4 + (q > 0.7 ? 1 : q < 0.24 ? -1 : 0) + (v < 2 ? 0.6 : 0); },
    waffle: (x, y, o, r, s) => { o.r = r; const u = ((x % 16) + 16) % 16, v = ((y % 9) + 9) % 9, q = h2(floor(x / 16), floor(y / 9), s); return u < 2 || v < 1 ? 5 : u < 3 || v < 3 ? 2 : u > 14 || v > 7 ? 4.4 : 3.2 + (q > 0.8 ? 0.8 : 0); },
    frost: (x, y, o, r, s) => { o.r = r; const t = vn(x / 52, y / 23, s) + (h2(x >> 2, y >> 1, s) - 0.5) * 0.05, h = h2(x >> 1, y, s + 3); if (h > 0.992) { o.r = [R.flR, R.flY, R.flB, R.pinkG][floor(h2(x >> 1, y, s + 4) * 4)]; return 3; } return 4.6 + (t > 0.62 ? 0.9 : t < 0.36 ? -0.9 : 0); },
    seabed: (x, y, o, r, s) => { o.r = r; const w = vn(x / 70, y / 43, s), q = S((y + S(x / 20 + w * 9) * 2.6) * 0.9 + w * 12), t = vn(x / 100, y / 43, s + 4); return 4 + (t > 0.6 ? 0.8 : t < 0.36 ? -0.9 : 0) + (q > 0.88 ? 0.9 : q < -0.92 ? -0.9 : 0) + mot(PEB, x, y, 16, 8, s + 2, 0.2); },
    litter: (x, y, o, r, s) => { o.r = r; const t = vn(x / 46, y / 21, s) + (h2(x >> 2, y, s) - 0.5) * 0.12, m = mot(LEAFB, x, y, 8, 4, s + 6, 0.5); if (m > 0 && h2(x >> 3, y >> 2, s + 8) > 0.45) { o.r = R.litter; return 5; } return 3 + (t > 0.62 ? 0.9 : t < 0.36 ? -0.9 : 0) + m; },
    paddy: (x, y, o, r, s) => { const i = floor(x / 58), j = floor(y / 28), u = x - i * 58, v = y - j * 28; if (u < 5 || v < 4) { o.r = R.autumn; return u === 4 || v === 3 ? 2.4 : 4 + mot(TUFT, x, y, 8, 4, s, 0.4); } if (v < 7) { o.r = R.dirt; return 2.4 - (v - 4) * 0.4; } const a = (u - 6) % 8, b = (v - 8) % 7; if (a > 1 && a < 6 && b >= 0 && b < 5) { const g = [['..+.', '+.+.', '.++.', '.++.', '.--.'], ['.+..', '.+.+', '.++.', '.++.', '.--.']][h2(floor(x / 8), floor(y / 7), s) > 0.5 ? 1 : 0][b][a - 2]; if (g !== '.' && g) { o.r = r; return g === '+' ? 5 : 2; } } o.r = R.paddyW; o.a = 96; return 2.4 + (vn(x / 26, y / 9, s + 2) > 0.6 ? 0.8 : 0) + (h2(x >> 2, y, s) > 0.92 ? 1 : 0); }
  };
  /* 水面。dist は岸からの深さ */
  const WATER = (x, y, o, r, s, dist) => { o.r = r; o.a = 96; const f = vn(x / 10, y / 4.6, s) * 2.6; if (dist < 1.4 + f * 0.3) return 6; if (dist > 5 && dist < 6 + f * 0.4 && h2(x >> 2, y >> 1, s) > 0.4) return 5; return dist < 10 ? 3.6 : dist < 22 + f * 2 ? 2.8 : 2; };
  /* 崖の側面。d は上の縁からの深さ */
  const FACE = {
    rock: (x, d, H, o, r, s) => { o.r = r; const c = floor(x / 7 + h2(floor(d / 5), 3, s)), q = h2(c, floor(d / 5), s), u = ((x % 7) + 7) % 7; return d > H - 2 ? 1 : 3 + (q > 0.6 ? 1 : q < 0.3 ? -1 : 0) + (u < 1 ? -1 : 0) + (d % 5 === 0 ? -0.8 : 0); },
    brick: (x, d, H, o, r, s) => { o.r = r; const j = floor(d / 4), xx = x + (j & 1) * 5, u = ((xx % 10) + 10) % 10; return d > H - 2 ? 1 : d % 4 === 0 || u < 1 ? 1 : 3 + (h2(floor(xx / 10), j, s) > 0.6 ? 1 : 0); },
    cake: (x, d, H, o, r, s) => { if (d < 3 + (h2(floor(x / 5), 1, s) * 4)) { o.r = R.milk; return d < 1 ? 7 : 4; } if (d === 7 || d === 8) { o.r = R.flR; return 3; } o.r = r; return d > H - 2 ? 1 : 3 + (h2(x >> 1, d >> 1, s) > 0.8 ? -1 : 0); },
    ice: (x, d, H, o, r, s) => { o.r = r; const q = h2(floor(x / 6), 2, s); if (d < 2 + q * 5) { o.r = R.snow; return 6 - d * 0.3; } return 2 + (((x + d) % 9) + 9) % 9 / 5 + (d > H - 2 ? -1 : 0); },
    curb: (x, d, H, o, r, s) => { o.r = r; const u = ((x % 26) + 26) % 26; return d > H - 2 ? 1 : d < 2 ? 5 : u < 1 ? 1 : 3; }
  };

  /* 飾り。[行, 文字→[色の並び, 段], 目の細かさ, 出やすさ, 置く面] */
  const FL = (r, p, c) => [['.a.', 'aba', '.a.', '.s.'], { a: [r, 4], b: [R.flY, 3], s: [R.grass, 2] }, c || 22, p, 0];
  const D = {
    flR: FL(R.flR, 0.4), flY: FL(R.flY, 0.4, 19), flB: FL(R.flB, 0.34, 23), flW: FL(R.flW, 0.5, 17),
    stone: [['.aa..', 'aabc.', 'abbcc', '.ccc.'], { a: [R.rockF, 6], b: [R.rockF, 4], c: [R.rockF, 2] }, 46, 0.4, -1],
    mush: [['.aaa.', 'aabaa', '.cc..', '.cc..'], { a: [R.flR, 1], b: [R.flW, 4], c: [R.flW, 2] }, 60, 0.4, 0],
    leafR: [['.a.', 'aba', 'a.a'], { a: [R.flR, 3], b: [R.flY, 2] }, 15, 0.5, -1], leafY: [['a..', 'ab.', '.ba'], { a: [R.flY, 3], b: [R.flY, 1] }, 17, 0.45, -1],
    manhole: [['..aaaaaaa..', '.abababaaa.', 'aababababaa', '.abababaaa.', '..aaaaaaa..'], { a: [R.iron, 4], b: [R.iron, 1] }, 88, 0.4, 1],
    puddle: [['...aaaaaaa....', '.aabbbbbbbaaa.', 'aabbbbbbbbbbba', '.abbbbbbbbbaa.', '..aaaaaaaaa...'], { a: [R.asph, 1], b: [R.river, 3, 96] }, 74, 0.55, -1],
    neonL: [['a', 'a', 'b', 'a', 'a', 'a', 'b', 'a'], { a: [R.neon, 2, 180], b: [R.neon, 4, 180] }, 60, 0, 0],
    chip: [['.aa', 'aab', '.bb'], { a: [R.choc, 3], b: [R.choc, 1] }, 17, 0.5, -1], jimmy: [['a.', '.a'], { a: [R.flR, 3] }, 11, 0.4, 0], jimmy2: [['aa'], { a: [R.flB, 3] }, 12, 0.4, 0],
    bolt: [['.a.', 'aba', '.a.'], { a: [R.iron, 6], b: [R.iron, 1] }, 33, 0.3, -1], oilS: [['..aaaa...', '.aabbaaa.', 'aabbbaaaa', '.aaaaaa..'], { a: [R.oil, 1, 96], b: [R.oil, 4, 96] }, 80, 0.5, -1], coal: [['.ab.', 'abbc', 'bccc'], { a: [R.iron, 4], b: [R.iron, 1], c: [R.iron, 0] }, 50, 0.4, -1],
    track: [['aa...', 'aa...', '...aa', '...aa'], { a: [R.snow, 2] }, 28, 0.25, 0], twig: [['a..a.', '.aab.', '..b..', '..b..'], { a: [R.dirt, 2], b: [R.dirt, 1] }, 64, 0.4, 0],
    bone: [['aa...aa', '.aaaaa.', 'ab...ba'], { a: [R.milk, 4], b: [R.milk, 1] }, 90, 0.4, -1], scrub: [['a.a.a', '.aba.', '.bbb.'], { a: [R.weedG, 5], b: [R.weedG, 2] }, 44, 0.4, 0],
    candleG: [['.a.', '.b.', 'ccc', 'ccc'], { a: [R.flY, 4, 180], b: [R.flY, 2, 180], c: [R.milk, 4] }, 70, 0.3, -1], tomb: [['.aaa.', 'aabba', 'abbbb', 'cbbbc'], { a: [R.rockF, 5], b: [R.rockF, 3], c: [R.grave, 1] }, 48, 0.3, 0],
    star: [['..a..', '.aba.', 'aabaa', '.a.a.', 'a...a'], { a: [R.flR, 3], b: [R.flY, 3] }, 56, 0.4, -1], shell: [['.aba.', 'ababa', '.bbb.'], { a: [R.flW, 4], b: [R.pinkG, 2] }, 40, 0.4, -1], polyp: [['a.a.a', '.aba.', '..b..'], { a: [R.flR, 3], b: [R.flR, 1] }, 38, 0.4, 0],
    foot: [['aab', 'aab', '...', '...', '...', 'aab', 'aab'], { a: [R.moon, 2], b: [R.moon, 6] }, 34, 0.3, 0], shard: [['.a.', 'aab', 'abb', '.b.'], { a: [R.cyan, 5, 180], b: [R.cyan, 2, 180] }, 66, 0.4, 0],
    hub: [['.aaa.', 'abbba', 'abcba', 'abbba', '.aaa.'], { a: [R.iron, 5], b: [R.iron, 3], c: [R.iron, 0] }, 96, 0.35, -1], tyre: [['.aaaa.', 'aabbaa', 'ab..ba', 'aabbaa', '.aaaa.'], { a: [R.iron, 1], b: [R.iron, 3] }, 100, 0.4, -1], dande: [['.a.', 'aaa', '.s.', 'sss'], { a: [R.flY, 3], s: [R.weedG, 3] }, 26, 0.45, 0],
    sasa: [['a....a', '.aa.a.', '..ab..', '.aba..'], { a: [R.mossG, 6], b: [R.mossG, 2] }, 24, 0.5, 0], fallB: [['aaab', '..bb'], { a: [R.litter, 6], b: [R.litter, 3] }, 13, 0.4, -1]
  };

  /* 地方の作り。base:地面 patch:まだら road:道 water:水 face:崖。big/mid/tiny は [置き物, 重み]、set は目印の一そろい */
  const REG = {
    sougen: { seed: 11, base: ['grass', R.grass], patch: ['lush', R.meadow, 300, 0.58], road: ['dirt', R.dirt, 560, 15], water: [R.river, 640, 0.27], face: ['rock', R.rockF], lip: R.grass, hill: [430, 0.62, 0.76],
      dec: [D.flR, D.flY, D.flB, D.flW, D.stone, D.mush], big: [['oakTree', 5], ['oakSmall', 4], ['wallBit', 0.3]], mid: [['bush', 5], ['hay', 1], ['fence', 1.4], ['banner', 0.4]], den: 0.4,
      set: [[['windmill', 0, -40], ['hay', -46, -6], ['hay', -62, 10], ['fence', 44, -8], ['fence', 86, -8], ['sack', 26, -24]], [['cottage', -42, -34], ['cottage', 58, -14, 1], ['well', 6, 26], ['fence', -96, 6], ['crate', 22, -30], ['oakTree', -86, -60]], [['wallBit', -60, -20], ['wallBit', 62, -34, 1], ['banner', -12, -48], ['banner', 22, -48], ['crate', 40, 20], ['sack', 52, 26]], [['cottage', -70, -44], ['cottage', 4, -62], ['cottage', 78, -40, 1], ['well', 30, 6], ['hay', -104, -6], ['fence', -60, 14], ['fence', 104, 2], ['sack', -30, -22], ['banner', 46, -30]]] },
    yamazato: { seed: 23, base: ['grass', R.autumn], patch: ['paddy', R.paddy, 380, 0.5], road: ['dirt', R.roadJ, 520, 14], water: [R.river, 600, 0.25], face: ['rock', R.stepF], lip: R.autumn, hill: [380, 0.6, 0.74],
      dec: [D.leafR, D.leafY, D.stone, D.flW, D.mush], big: [['mapleTree', 5], ['pineJ', 3], ['kaki', 1.4]], mid: [['toro', 1], ['jizo', 0.8], ['bush', 2], ['mossRock', 1.4]], den: 0.42,
      set: [[['torii', 0, 0], ['toro', -44, 14], ['toro', 44, 14], ['toro', -44, -40], ['toro', 44, -40], ['minka', 0, -84]], [['minka', -48, -30], ['kaki', 36, -40], ['koi', 64, -10], ['jizo', 30, 24], ['crate', -100, -8]], [['jizo', 0, -20], ['mapleTree', -40, -30], ['mapleTree', 44, -34, 1], ['toro', 24, -10]], [['minka', -66, -46], ['minka', 54, -58, 1], ['kaki', -4, -64], ['toro', -14, -10], ['toro', 16, -10], ['koi', 108, -28], ['jizo', -106, 0], ['crate', -20, -36]]] },
    dennou: { seed: 37, base: ['tile', R.tileC], patch: ['plate', R.asph, 300, 0.62], road: ['asph', R.asph, 0, 26], grid: [320, 264], water: null, face: ['curb', R.tileC], lip: R.tileC, hill: [340, 0.7, 0.9], block: 40,
      dec: [D.puddle, D.manhole, D.bolt], big: [['denA', 3], ['denB', 3], ['pole', 1.4]], mid: [['vend', 2], ['stall', 1], ['holo', 0.8], ['hover', 1.2], ['cone', 1.6], ['crate', 1]], den: 0.5,
      set: [[['holo', 0, -10], ['stall', -62, -24], ['stall', 62, -24, 1], ['vend', -22, -52], ['vend', 4, -54], ['pole', 40, -60]], [['denA', -56, -44], ['denB', 44, -50], ['hover', 6, 10], ['cone', -32, 14], ['cone', 44, 16]], [['stall', 0, -40], ['holo', -56, -10], ['holo', 58, -10], ['vend', 36, -44], ['hover', -44, 34]], [['denA', -86, -52], ['denB', -14, -64], ['denA', 62, -54], ['vend', -44, -20], ['vend', 20, -30], ['holo', 100, -16], ['stall', -90, 8], ['cone', 26, 10]]] },
    kashi: { seed: 41, base: ['frost', R.pinkG], patch: ['frost', R.mintG, 280, 0.56], road: ['waffle', R.sponge, 540, 16], water: [R.chocW, 600, 0.29], face: ['cake', R.sponge], lip: R.pinkG, hill: [400, 0.58, 0.72],
      dec: [D.jimmy, D.jimmy2, D.chip, D.flW], big: [['lolly', 4], ['lollyG', 3], ['softC', 1.6], ['cane', 2]], mid: [['macaron', 2], ['cookie', 2.4], ['gummy', 2.4]], den: 0.4,
      set: [[['cakeHouse', 0, -40], ['cane', -62, -20], ['cane', 62, -20, 1], ['macaron', -56, 24], ['gummy', 44, 22]], [['softC', -34, -30], ['softC', 0, -46], ['softC', 34, -30], ['cookie', -18, 14], ['cookie', 26, 18]], [['cakeHouse', -50, -36], ['cakeHouse', 56, -22, 1], ['lolly', 4, -40], ['macaron', 12, 26]], [['cakeHouse', -62, -46], ['cakeHouse', 50, -58, 1], ['lolly', -4, -70], ['lollyG', 100, -26], ['macaron', -14, -10], ['cane', -108, -20], ['cookie', 24, 10], ['gummy', 84, 8]]] },
    jouki: { seed: 53, base: ['brick', R.brickF], patch: ['plate', R.iron, 280, 0.52], road: ['plate', R.iron, 0, 24], grid: [380, 300], water: [R.oil, 460, 0.3], face: ['brick', R.brickF], lip: R.brickF, hill: [320, 0.58, 0.74], block: 32,
      dec: [D.bolt, D.oilS, D.coal], big: [['boiler', 3], ['tank', 3], ['gearBig', 2], ['factory', 0.9]], mid: [['barrels', 2.4], ['lampG', 2], ['pipes', 2], ['crate', 1.6], ['railEnd', 0.8]], den: 0.42,
      set: [[['factory', 0, -46], ['lampG', -66, 0], ['lampG', 66, 0], ['barrels', 40, 24], ['crate', -44, 24]], [['gearBig', -46, -30], ['gearBig', 0, -44], ['gearBig', 46, -30], ['pipes', 0, 10], ['lampG', -74, 12]], [['tank', -52, -40], ['tank', -10, -50], ['boiler', 38, -34], ['pipes', 70, 6], ['lampG', -30, 14]], [['factory', -64, -52], ['boiler', 22, -50], ['boiler', 64, -42, 1], ['tank', 100, -28], ['lampG', -4, -6], ['barrels', -110, -2], ['pipes', 40, 6], ['crate', -28, 8]]] },
    yuki: { seed: 67, base: ['snow', R.snow], patch: ['ice', R.ice, 340, 0.66], road: ['snow', R.snowD, 540, 13], water: null, face: ['ice', R.ice], lip: R.snow, hill: [400, 0.58, 0.72],
      dec: [D.track, D.twig, D.stone], big: [['firSnow', 6], ['firSmall', 4], ['iceSpike', 1]], mid: [['snowRock', 2.4], ['snowman', 0.6], ['sled', 0.4], ['iceSpike', 0.8]], den: 0.46,
      set: [[['cabin', 0, -36], ['firSnow', -66, -50], ['firSnow', 70, -44], ['snowman', 46, 8], ['sled', -40, 14]], [['igloo', -44, -26], ['igloo', 40, -34, 1], ['sled', 0, 22], ['snowman', -4, -40]], [['iceSpike', -44, -20], ['iceSpike', 0, -46], ['iceSpike', 46, -20], ['iceSpike', 26, -44], ['iceSpike', -28, -44]], [['cabin', -64, -46], ['cabin', 46, -58, 1], ['igloo', 100, -8], ['snowman', -8, -12], ['sled', 20, 12], ['firSnow', -112, -58], ['firSnow', -4, -78], ['firSmall', 100, -62]]] },
    sabaku: { seed: 71, base: ['sand', R.sand], patch: ['dirt', R.sandF, 340, 0.62], road: ['cobble', R.sandF, 600, 13], water: [R.oasis, 700, 0.2], face: ['rock', R.sandF], lip: R.sand, hill: [420, 0.58, 0.72],
      dec: [D.bone, D.scrub, D.stone], big: [['cactus', 4], ['sandRock', 2.4], ['palmT', 1.2], ['obelisk', 0.4]], mid: [['jars', 1], ['ribs', 0.8], ['weed', 2]], den: 0.26,
      set: [[['ruinS', -40, -34], ['obelisk', 34, -44], ['obelisk', 72, -30], ['jars', 26, 14], ['ruinS', 70, 24, 1]], [['tent', -44, -26], ['tent', 38, -38, 1], ['jars', 0, -8], ['palmT', 82, -26], ['crate', -84, 4], ['sack', -8, 24]], [['ribs', 0, -10], ['sandRock', -60, -34], ['sandRock', 62, -40, 1]], [['ruinS', -62, -50], ['tent', 30, -50], ['tent', 88, -30, 1], ['obelisk', -8, -66], ['jars', 4, -8], ['palmT', -112, -30], ['crate', 56, 0], ['sack', -30, 6]]] },
    bochi: { seed: 83, base: ['grass', R.grave], patch: ['dirt', R.graveD, 260, 0.56], road: ['cobble', R.graveD, 520, 13], water: [R.bog, 560, 0.25], face: ['rock', R.graveD], lip: R.grave, hill: [380, 0.62, 0.76],
      dec: [D.tomb, D.candleG, D.leafR, D.bone], big: [['deadTree', 4], ['graveB', 2], ['graveA', 3], ['graveC', 2]], mid: [['graveA', 3], ['graveB', 2], ['graveC', 2], ['wispLamp', 1.2], ['gourd', 1], ['fenceI', 1.6]], den: 0.4,
      set: [[['mauso', 0, -44], ['wispLamp', -52, 0], ['wispLamp', 52, 0, 1], ['fenceI', -70, 24], ['fenceI', 70, 24], ['graveB', -66, -30], ['graveB', 66, -30]], [['graveA', -48, -30], ['graveA', -16, -30], ['graveA', 16, -30], ['graveA', 48, -30], ['graveB', -32, 4], ['graveB', 32, 4], ['wispLamp', 0, -52]], [['deadTree', 0, -30], ['gourd', -26, -8], ['gourd', 24, -4], ['gourd', 6, 18], ['wispLamp', 44, -20]], [['mauso', -58, -50], ['mauso', 52, -58, 1], ['wispLamp', -6, -12], ['wispLamp', 100, -10, 1], ['fenceI', -104, 6], ['graveB', -4, -58], ['graveA', 20, -24], ['gourd', 76, 4]]] },
    kaitei: { seed: 97, base: ['seabed', R.seaS], patch: ['lush', R.seaD, 300, 0.6], road: ['seabed', R.seaS, 560, 14], water: null, face: ['rock', R.seaR], lip: R.seaS, hill: [360, 0.54, 0.7],
      dec: [D.star, D.shell, D.polyp, D.stone], big: [['kelpT', 5], ['coralA', 3], ['coralB', 2], ['coralC', 2.4]], mid: [['anem', 2.4], ['shellBig', 1], ['jelly', 1.6], ['coralB', 1.4]], den: 0.42,
      set: [[['wreck', 0, -40], ['chest', 40, 12], ['kelpT', -78, -20], ['kelpT', 82, -30], ['coralA', -48, 14]], [['shellBig', 0, -20], ['coralA', -44, -30], ['coralC', 42, -34], ['anem', 24, 14], ['anem', -26, 16], ['jelly', 60, 10]], [['coralC', -36, -36], ['coralC', 0, -52], ['coralC', 38, -38], ['chest', 0, 2], ['jelly', -54, -4]], [['wreck', -44, -52], ['shellBig', 46, -46], ['chest', 18, -12], ['coralA', 90, -28], ['coralC', -112, -20], ['anem', 60, 6], ['jelly', -10, -70], ['kelpT', 112, -60]]] },
    getsumen: { seed: 103, base: ['moon', R.moon], patch: ['moon', R.moonD, 340, 0.6], road: ['moon', R.moonD, 640, 12], water: null, face: ['rock', R.moonF], lip: R.moon, hill: [400, 0.56, 0.7], crater: 1,
      dec: [D.foot, D.shard, D.stone], big: [['moonRock', 4], ['crystalM', 1.6], ['moonSmall', 3]], mid: [['moonSmall', 3], ['crystalM', 1], ['flagM', 0.4], ['dish', 0.3]], den: 0.3,
      set: [[['dome', 0, -40], ['dish', 70, -34], ['rover', -56, 14], ['flagM', 56, 10], ['crate', -72, -20]], [['lander', 0, -34], ['flagM', 44, -6], ['rover', -58, 4], ['crate', 32, 20]], [['crystalM', -40, -26], ['crystalM', -8, -46], ['crystalM', 34, -36], ['crystalM', 56, -8], ['moonRock', -68, -40]], [['dome', -58, -50], ['lander', 46, -56], ['dish', 100, -30], ['crate', 4, -14], ['crate', 28, -8], ['rover', -80, 14], ['flagM', 78, 0]]] },
    kousoku: { seed: 109, base: ['grass', R.weedG], patch: ['broken', R.road, 300, 0.52], road: ['broken', R.road, 0, 36], grid: [480, 380], water: [R.bog, 520, 0.23], face: ['curb', R.concF], lip: R.weedG, hill: [360, 0.62, 0.78], block: 0, lane: 1,
      dec: [D.dande, D.hub, D.tyre, D.stone], big: [['pillarH', 1.6], ['oakSmall', 2], ['slabH', 2], ['wreckCar', 1.6], ['lampH', 1.4]], mid: [['weed', 5], ['guard', 1], ['cone', 1.6], ['bush', 2], ['roadSign', 0.6]], den: 0.4,
      set: [[['pillarH', -52, -40], ['pillarH', 54, -40, 1], ['bus', 0, 22], ['cone', -66, 34]], [['bus', -44, -24], ['wreckCar', 42, -8], ['roadSign', 72, -34], ['guard', 0, 34], ['lampH', -100, -20]], [['wreckCar', -46, -24], ['wreckCar', 26, -36, 1], ['wreckCar', 62, 8], ['slabH', -14, 24], ['roadSign', -4, -56]], [['pillarH', -64, -56], ['bus', 34, -44], ['wreckCar', -40, 2], ['lampH', 100, -30], ['roadSign', -112, -10], ['guard', 40, 8], ['cone', -2, -10], ['cone', 10, -6]]] },
    chikurin: { seed: 127, base: ['litter', R.mossG], patch: ['lush', R.mossG, 260, 0.6], road: ['cobble', R.stepF, 480, 13], water: [R.river, 540, 0.24], face: ['rock', R.stepF], lip: R.mossG, hill: [360, 0.56, 0.7],
      dec: [D.sasa, D.fallB, D.stone, D.mush], big: [['bambooA', 6], ['bambooB', 5], ['mossRock', 1]], mid: [['shoot', 2.4], ['mossRock', 2], ['andon', 1.4], ['bFence', 1.4], ['toro', 0.6]], den: 0.5,
      set: [[['teaHouse', 0, -36], ['andon', -54, 4], ['andon', 54, 4], ['bFence', -76, -16], ['bFence', 78, -16], ['bambooA', -92, -44]], [['toro', -40, -20], ['toro', 0, -40], ['toro', 40, -20], ['jizo', 0, 10], ['bambooB', 70, -40], ['bambooB', -70, -40]], [['torii', 0, 0], ['andon', -36, 26], ['andon', 36, 26], ['bambooA', -64, -30], ['bambooA', 64, -30]], [['teaHouse', -58, -46], ['teaHouse', 50, -58, 1], ['andon', -10, -12], ['andon', 14, -14], ['bFence', 104, -14], ['toro', -108, -8], ['bambooA', -4, -82], ['shoot', 84, 8]]] }
  };
  const HILL = 20, MARK = 640;
  /* 目印の場所。一行はここを順にめぐる */
  function mark(id, i, j) { const g = REG[id]; if (g.grid) { const a = g.grid[0], b = g.grid[1] * TILT, x = Math.round((i * MARK + 120 + h2(i, j, g.seed + 60) * 400) / a) * a + a / 2, y = Math.round((j * MARK + 120 + h2(i, j, g.seed + 61) * 400) / b) * b + b / 2; return { x, y, k: floor(h2(i, j, g.seed + 62) * g.set.length) }; } return { x: i * MARK + 120 + h2(i, j, g.seed + 60) * 400, y: j * MARK + 120 + h2(i, j, g.seed + 61) * 400, k: floor(h2(i, j, g.seed + 62) * g.set.length) }; }

  const H = new Float32Array(GN * GN), WA = new Float32Array(GN * GN), RD = new Float32Array(GN * GN), PA = new Float32Array(GN * GN), lvMap = new Uint8Array(W * W);
  const bil = (A, x, y) => { const u = x / STEP, v = y / STEP, i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * GN + i; return (A[k] * (1 - a) + A[k + 1] * a) * (1 - b) + (A[k + GN] * (1 - a) + A[k + GN + 1] * a) * b; };
  function fields(g, id, X0, Y0) {
    const s = g.seed * 100, near = []; for (let j = floor((Y0 - 300) / MARK); j <= floor((Y0 + W + 300) / MARK); j++) for (let i = floor((X0 - 300) / MARK); i <= floor((X0 + W + 300) / MARK); i++) near.push(mark(id, i, j));
    const nn = new Float32Array(GN * GN);
    for (let j = 0, k = 0; j < GN; j++) for (let i = 0; i < GN; i++, k++) {
      const x = X0 + i * STEP, y = (Y0 + j * STEP) / TILT; let md = 1e9; for (const m of near) md = Math.min(md, Math.hypot(x - m.x, y - m.y / TILT));
      const bx = g.block ? floor(x / g.block) * g.block : x, by = g.block ? floor(y / g.block) * g.block : y;
      H[k] = fb(bx / g.hill[0], by / g.hill[0], s + 1) - Math.max(0, 1 - md / 220) * 0.7;
      WA[k] = g.water ? (g.water[2] - fb(x / g.water[1], y / g.water[1], s + 11)) * g.water[1] * 0.7 - Math.max(0, 1 - md / 240) * 90 : -99;
      PA[k] = fb(x / g.patch[2], y / g.patch[2], s + 21) - g.patch[3];
      if (g.grid) { const [a, b] = g.grid, dx = Math.abs(((x % a) + a) % a - a / 2), dy = Math.abs(((y % b) + b) % b - b / 2); RD[k] = Math.min(dx, dy) - g.road[3]; }
      else nn[k] = fb(x / g.road[2], y / g.road[2], s + 31) - 0.5;
      if (!g.grid) RD[k] = md;
    }
    if (!g.grid) for (let j = 0, k = 0; j < GN; j++) for (let i = 0; i < GN; i++, k++) { const a = nn[k], gx = (i < GN - 1 ? nn[k + 1] - a : a - nn[k - 1]) / STEP, gy = (j < GN - 1 ? nn[k + GN] - a : a - nn[k - GN]) / STEP * TILT; RD[k] = Math.min(Math.abs(a) / Math.max(Math.hypot(gx, gy), 0.45 / g.road[2]) - g.road[3], RD[k] - 62); }
    return near;
  }

  function chunk(id, cx, cy) {
    const g = REG[id], s = g.seed * 100, X0 = cx * N - M, Y0 = cy * N - M, near = fields(g, id, X0, Y0), out = new Uint8Array(N * N * 4), sur = new Int8Array(N * N), lev = new Uint8Array(64 * 64), o = { r: null, a: 255 };
    let hills = 0;
    for (let y = 0, k = 0; y < W; y++) for (let x = 0; x < W; x++, k++) { const wx = x + X0, wy = y + Y0, q = (x < W - 1 && y < W - 1 ? bil(H, x, y) : 0) + (g.block ? 0 : (h2(wx >> 2, wy >> 3, s) - 0.5) * 0.012); lvMap[k] = q > g.hill[2] ? 2 : q > g.hill[1] ? 1 : 0; if (lvMap[k]) hills = 1; }
    const bf = F[g.base[0]], pf = F[g.patch[0]], rf = F[g.road[0]], face = FACE[g.face[0]];
    for (let py = 0, n = 0; py < N; py++) for (let px = 0; px < N; px++, n++) {
      const x = px + M, y = py + M, wx = x + X0; let lv = 0, gy = y, fd = 0, v, col = -1; o.a = 255;
      if (hills) for (let l = 2; l > 0; l--) { const yy = y + l * HILL; if (lvMap[yy * W + x] >= l) { lv = l; gy = yy; break; } let d = 1; for (; d <= HILL; d++) if (lvMap[(yy - d) * W + x] >= l) break; if (d <= HILL) { lv = l; fd = d; break; } }
      if (fd) {
        const jag = 1 + floor(h2(wx >> 1, 7, s) * 3); if (fd <= jag && g.face[0] !== 'cake') { o.r = g.lip; v = fd === 1 ? 5 : 2; } else v = face(wx, fd, HILL, o, g.face[1], s) - (fd > HILL * 0.72 ? 1.3 : fd > HILL * 0.42 ? 0.6 : 0); /* 崖の根元ほど暗く */ col = 9;
      } else {
        const wy = gy + Y0, YY = wy / TILT, j1 = (h2(wx >> 1, wy >> 1, s + 3) - 0.5) * 2, wa = lv ? -99 : bil(WA, x, gy), rd = bil(RD, x, gy) + j1, pa = bil(PA, x, gy) + (g.patch[0] === 'paddy' ? 0 : (h2(wx >> 2, wy >> 1, s + 6) - 0.5) * 0.02);
        if (wa > 0) { const up = gy >= 7 ? bil(WA, x, gy - 5) : wa; if (up <= 0 && g.face[0] !== 'curb') { const e = bil(WA, x, gy - 3) <= 0; o.r = g.face[1]; v = e ? 3 : 1.6; } else v = WATER(wx, wy, o, g.water[0], s, wa * 0.9); col = 3; }
        else if (rd < 0 && !(g.road[0] === 'dirt' && wa > -6)) {
          v = rf(wx, wy, o, g.road[1], s + 40); col = 1;
          if (g.lane) { const [a, b] = g.grid, dx = ((wx % a) + a) % a - a / 2, dy = ((YY % b) + b) % b - b / 2, hz = Math.abs(dy) < g.road[3], L = hz ? wx : YY, q = hz ? dy : dx, w1 = hz ? 1.7 : 1.5, w2 = hz ? 1.7 : 1.2; if (o.r === g.road[1] && !(Math.abs(dx) < g.road[3] && Math.abs(dy) < g.road[3]) && h2(wx >> 1, wy >> 1, s) > 0.2 && ((Math.abs(q) < w1 && ((L % 40) + 40) % 40 < 22) || (Math.abs(Math.abs(q) - g.road[3] + 6) < w2))) { o.r = Math.abs(q) < 2 ? R.flY : R.concF; v = Math.abs(q) < 2 ? 2 : 6; } }
          if (id === 'dennou') { const [a, b] = g.grid, dx = Math.abs(((wx % a) + a) % a - a / 2), dy = Math.abs(((YY % b) + b) % b - b / 2), r = g.road[3]; if (dx > r + 3 && dx < r + 34 && dy < r - 4 && ((YY % 13) + 13) % 13 < 6.5 || dy > r + 3 && dy < r + 34 && dx < r - 4 && ((wx % 12) + 12) % 12 < 6) { o.r = R.tileC; v = 6; } else if (rd > -2.4) { o.r = R.neon; o.a = 180; v = dx < dy ? 2 : 1; } }
          else if (rd > -2 && g.road[0] !== 'snow') v -= 1; else if (gy > 3 && bil(RD, x, gy - 2) > 0 && g.road[0] !== 'waffle') v -= 1.2;
        }
        else if (pa > 0) { v = pf(wx, wy, o, g.patch[1], s + 20); col = 2; if (g.patch[0] !== 'paddy') { if (pa < 0.006) v += 1; if (g.patch[0] === 'lush' && gy > 3 && bil(PA, x, gy + 3) < 0) v -= 1; } }
        else { v = bf(wx, wy, o, g.base[1], s); col = 0; if (wa > -5 && wa > -90) v += 1; else if (rd < 2.5 && g.base[0] !== 'tile') v -= 0.8; if (g.patch[0] === 'lush' && gy > 4 && bil(PA, x, gy - 4) > 0) v -= 1; }
        if (hills) { const top = lv + 1; if (lvMap[(gy - 3) * W + x - 4] >= top || lvMap[(gy - 1) * W + x - 1] >= top) v -= 1.7; else if (lvMap[(gy - 7) * W + x - 8] >= top) v -= 0.9; else if (gy > 13 && x > 14 && lvMap[(gy - 12) * W + x - 14] >= top) v -= 0.5; if (lv && (lvMap[(gy + 1) * W + x] < lv)) v += 1.4; else if (lv && lvMap[gy * W + x - 1] < lv) v += 1; }
        if (g.grid === undefined && g.crater) { /* 月の穴 */ const cs = 84, ci = floor(wx / cs), cj = floor(YY / cs); for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { const e = h2(ci + p, cj + q, s + 70); if (e > 0.5) continue; const R0 = 8 + e * 44, ex = (ci + p + 0.25 + h2(ci + p, cj + q, s + 71) * 0.5) * cs, ey = (cj + q + 0.25 + h2(ci + p, cj + q, s + 72) * 0.5) * cs, dx = (wx - ex) / R0, dy = (YY - ey) / R0, d = Math.sqrt(dx * dx + dy * dy); if (d < 1.12) { const k = -(dx * 0.6 + dy * 0.8); v += d > 0.88 ? (k > 0 ? 1.8 : -0.4) * (d > 1 ? 0.6 : 1) : -0.8 + (k > 0.24 ? -1.4 : k < -0.4 ? 1.4 : 0); if (d < 0.88) o.r = R.moonD; } } }
      }
      const c = o.r[v < 0 ? 0 : v > 7 ? 7 : Math.round(v)], i = n * 4; out[i] = c[0]; out[i + 1] = c[1]; out[i + 2] = c[2]; out[i + 3] = o.a; sur[n] = col === 9 ? 9 : col;
    }
    /* 飾りを散らす */
    g.dec.forEach((d, di) => { const [rows, key, cs, p, on] = d, dw = rows[0].length, dh = rows.length, c0 = Math.ceil(N / cs); for (let j = 0; j < c0; j++) for (let i = 0; i < c0; i++) { const a = cx * 977 + i, b = cy * 977 + j; if (h2(a, b, s + 200 + di) > p) continue; const x = floor((i + h2(a, b, s + 220 + di)) * cs), y = floor((j + h2(a, b, s + 240 + di)) * cs); if (x + dw >= N || y + dh >= N) continue; const m = sur[(y + dh - 1) * N + x + (dw >> 1)], m2 = sur[y * N + x], m3 = sur[y * N + x + dw - 1]; if (m === 9 || m === 3 || m2 !== m || m3 !== m || (on >= 0 && m !== on)) continue; for (let v = 0; v < dh; v++) for (let u = 0; u < dw; u++) { const q = key[rows[v][u]]; if (!q) continue; const t = ((y + v) * N + x + u) * 4, c = q[0][q[1]]; out[t] = c[0]; out[t + 1] = c[1]; out[t + 2] = c[2]; out[t + 3] = q[2] || 255; } } });
    /* 高さと面の種類を4点おきに持ち帰る。歩く高さと足音に使う */
    for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) { const x = i * 4 + 2 + M, y = j * 4 + 2 + M, l = lvMap[y * W + x]; lev[j * 64 + i] = l | (!l && bil(WA, x, y) > 3 ? 4 : 0) | (bil(RD, x, y) < 0 ? 8 : 0); }
    /* 置き物 */
    const props = [], big = weigh(g.big), mid = weigh(g.mid);
    const put = (k, x, y, fl) => { const ix = Math.round(x - X0), iy = Math.round(y - Y0); let l = 0; if (ix >= 0 && iy >= 0 && ix < W && iy < W) l = lvMap[iy * W + ix]; props.push([k, Math.round(x), Math.round(y), fl ? 1 : 0, l]); };
    for (const m of near) for (const q of g.set[m.k]) { const x = m.x + q[1], y = m.y + q[2] * 0.8; if (floor(x / N) === cx && floor(y / N) === cy) put(q[0], x, y, q[3]); }
    const cs = 32; for (let j = 0; j < N / cs; j++) for (let i = 0; i < N / cs; i++) {
      const a = cx * 8 + i, b = cy * 8 + j, x = (a + 0.15 + h2(a, b, s + 80) * 0.7) * cs, y = (b + 0.15 + h2(a, b, s + 81) * 0.7) * cs, q = h2(a, b, s + 82), ix = Math.round(x - X0), iy = Math.round(y - Y0);
      let md = 1e9; for (const m of near) md = Math.min(md, Math.hypot(x - m.x, (y - m.y) * 1.45)); if (md < 132) continue;
      const wa = bil(WA, ix, iy), rd = bil(RD, ix, iy), dens = vn(x / 230, y / 230, s + 83); if (wa > -14) continue;
      const isBig = q < g.den * (0.06 + dens * 1.15), isMid = !isBig && q > 0.88; if (!isBig && !isMid) continue;
      const k = (isBig ? big : mid)(h2(a, b, s + 84)), P = SL.props[k], rr = (P.r || 4) + 3; if (rd < rr + (isBig ? 7 : 2) && !(k === 'cone' || k === 'weed' && rd > -8 || k === 'hover')) continue; if (g.patch[0] === 'paddy' && bil(PA, ix, iy) > -0.01) continue;
      const l = lvMap[iy * W + ix]; if (lvMap[(iy + 6) * W + ix] !== l || lvMap[(iy - 8) * W + ix] !== l || lvMap[iy * W + ix - rr] !== l || lvMap[iy * W + ix + rr] !== l || lvMap[Math.min(W - 1, iy + 14) * W + ix] !== l) continue;
      /* 大きな物どうしは離す。隣の升と比べて、若い番号を残す */
      if (P.r > 12 && (h2(a - 1, b, s + 82) < 0.5 || h2(a, b - 1, s + 82) < 0.5)) continue;
      put(k, x, y, h2(a, b, s + 85) > 0.5 && !/sign|den|vend|road|bus|holo/i.test(k));
    }
    return { rgba: out, lev, props };
  }
  function weigh(L) { let t = 0; const A = L.map(q => (t += q[1], [q[0], t])); return u => { u *= t; for (const q of A) if (u < q[1]) return q[0]; return A[A.length - 1][0]; }; }
  /* 地方で使う置き物の一覧 */
  const used = id => { const g = REG[id], s = new Set(); g.big.concat(g.mid).forEach(q => s.add(q[0])); g.set.forEach(l => l.forEach(q => s.add(q[0]))); s.add('glint'); return [...s]; };
  SL.land = { chunk, mark, used, N, HILL, MARK, TILT, REG, h2, vn, fb, ramps: R, DARK };
})(typeof window !== 'undefined' ? window : self);
