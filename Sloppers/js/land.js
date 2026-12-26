/* 地面を作る。種から 256×256 点の区画を何枚でも描き出し、水・道・置き物の位置も一緒に決める。
   低い所から見た地面に見せるため、模様は縦を TILT 倍に詰める。画面の縦1点は、土地の上では 1/TILT 点ぶん */
(function (G) {
  'use strict';
  const SL = G.SL, TILT = 0.42, N = 256, imul = Math.imul, floor = Math.floor, S = Math.sin;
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
    dirt: (x, y, o, r, s) => { o.r = r; const t = vn(x / 36, y / 14, s) + (h2(x >> 2, y, s) - 0.5) * 0.12; return 4 + (t > 0.72 ? 0.8 : t < 0.2 ? -0.8 : 0) + mot(PEB, x, y, 14, 7, s + 3, 0.38); },
    cobble: (x, y, o, r, s) => { o.r = r; const d = cob(x, y, 13, 5.4, s); return cell[1] < 1.7 ? 1.6 : 3.4 + cell[0] * 1.6 + (d > 1.2 ? 0.9 : d < -1.6 ? -0.7 : 0); },
    sand: (x, y, o, r, s) => { o.r = r; const w = vn(x / 90, y / 56, s), q = S((y + S(x / 26 + w * 9) * 3.2) * 0.78 + w * 16), t = vn(x / 120, y / 50, s + 4); return 4 + (t > 0.6 ? 0.7 : t < 0.36 ? -0.8 : 0) + (q > 0.86 ? 1 : q < -0.9 ? -1 : 0) + mot(SPK, x, y, 11, 7, s + 2, 0.3); },
    snow: (x, y, o, r, s) => { o.r = r; const t = vn(x / 78, y / 32, s) + (h2(x >> 2, y, s) - 0.5) * 0.08; return 5 + (t > 0.62 ? 1 : t < 0.36 ? -1 : t < 0.42 ? -0.6 : 0) + mot(SPK, x, y, 16, 8, s + 2, 0.42); },
    ice: (x, y, o, r, s) => { o.r = r; o.a = 210; const q = S((x + y) * 0.09 + vn(x / 40, y / 25, s) * 6), c = S(x * 0.16 + S(y * 0.21) * 2.4) + S(y * 0.34 - x * 0.05); return 4 + (q > 0.8 ? 1.4 : q > 0.55 ? 0.6 : 0) + (c > 1.72 ? 2 : c < -1.8 ? -1 : 0); },
    moon: (x, y, o, r, s) => { o.r = r; const t = vn(x / 80, y / 36, s) + (h2(x >> 1, y, s) - 0.5) * 0.12; return 4 + (t > 0.62 ? 0.8 : t < 0.36 ? -0.9 : 0) + mot(PEB, x, y, 14, 8, s + 3, 0.28); },
    asph: (x, y, o, r, s) => { o.r = r; const h = h2(x >> 1, y, s), t = vn(x / 60, y / 26, s + 4); return 3 + (t > 0.74 ? 0.6 : t < 0.18 ? -0.7 : 0) + (h > 0.94 ? 1 : h < 0.05 ? -1 : 0); },
    broken: (x, y, o, r, s) => { const d = cob(x, y, 60, 22, s); if (cell[1] < 1.4 + vn(x / 9, y / 6, s) * 1.8) { o.r = R.weedG; return 3 + mot(TUFT, x, y, 8, 4, s, 0.8); } o.r = r; const h = h2(x >> 1, y, s); return 3.6 + (cell[0] - 0.5) * 1.1 + (d > 9 ? 0.3 : 0) + (h > 0.95 ? 1 : h < 0.05 ? -1 : 0); },
    tile: (x, y, o, r, s) => { o.r = r; const i = floor(x / 24), j = floor(y / 9), u = x - i * 24, v = y - j * 9, q = h2(i, j, s); if (u < 1 || v < 1) return 1.6; return 3.4 + (q > 0.7 ? 0.8 : q < 0.25 ? -0.8 : 0) + (v < 2 || u < 2 ? 0.8 : 0) + (q > 0.93 && (u + v) % 5 < 1 ? -1 : 0); },
    plate: (x, y, o, r, s) => { o.r = r; const i = floor(x / 40), j = floor(y / 15), u = x - i * 40, v = y - j * 15, q = h2(i, j, s); if (u < 1 || v < 1) return 1; if (u < 2 || v < 2) return 5; if (q > 0.55) return 3 + (((x >> 1) + y * 2) % 6 === 0 ? 1.6 : ((x >> 1) - y * 2 + 600000) % 6 === 0 ? 1 : 0); if ((u === 4 || u === 36) && (v === 3 || v === 12)) return 6; if ((u === 5 || u === 37) && (v === 4 || v === 13)) return 1; return 3 + (q < 0.2 ? -0.8 : 0) + (vn(x / 14, y / 6, s) > 0.76 ? -1 : 0); },
    brick: (x, y, o, r, s) => { o.r = r; const j = floor(y / 4), xx = x + (j & 1) * 7, i = floor(xx / 14), u = xx - i * 14, v = y - j * 4, q = h2(i, j, s); return u < 1 || v < 1 ? 1.4 : 3.4 + (q > 0.7 ? 1 : q < 0.24 ? -1 : 0) + (v < 2 ? 0.6 : 0); },
    waffle: (x, y, o, r, s) => { o.r = r; const u = ((x % 16) + 16) % 16, v = ((y % 8) + 8) % 8, q = h2(floor(x / 16), floor(y / 8), s); return u < 2 || v < 1 ? 5 : u < 3 || v < 3 ? 2 : u > 14 || v > 6 ? 4.4 : 3.2 + (q > 0.8 ? 0.8 : 0); },
    frost: (x, y, o, r, s) => { o.r = r; const t = vn(x / 52, y / 23, s) + (h2(x >> 2, y >> 1, s) - 0.5) * 0.05, h = h2(x >> 1, y, s + 3); if (h > 0.992) { o.r = [R.flR, R.flY, R.flB, R.pinkG][floor(h2(x >> 1, y, s + 4) * 4)]; return 3; } return 4.6 + (t > 0.62 ? 0.9 : t < 0.36 ? -0.9 : 0); },
    seabed: (x, y, o, r, s) => { o.r = r; const w = vn(x / 70, y / 43, s), q = S((y + S(x / 20 + w * 9) * 2.6) * 0.9 + w * 12), t = vn(x / 100, y / 43, s + 4); return 4 + (t > 0.6 ? 0.8 : t < 0.36 ? -0.9 : 0) + (q > 0.88 ? 0.9 : q < -0.92 ? -0.9 : 0) + mot(PEB, x, y, 16, 8, s + 2, 0.2); },
    litter: (x, y, o, r, s) => { o.r = r; const t = vn(x / 46, y / 21, s) + (h2(x >> 2, y, s) - 0.5) * 0.12, m = mot(LEAFB, x, y, 8, 4, s + 6, 0.5); if (m > 0 && h2(x >> 3, y >> 2, s + 8) > 0.45) { o.r = R.litter; return 5; } return 3 + (t > 0.62 ? 0.9 : t < 0.36 ? -0.9 : 0) + m; },
    paddy: (x, y, o, r, s) => { const i = floor(x / 58), j = floor(y / 28), u = x - i * 58, v = y - j * 28; if (u < 5 || v < 4) { o.r = R.autumn; return u === 4 || v === 3 ? 2.4 : 4 + mot(TUFT, x, y, 8, 4, s, 0.4); } if (v < 7) { o.r = R.dirt; return 2.4 - (v - 4) * 0.4; } const a = (u - 6) % 8, b = (v - 8) % 7; if (a > 1 && a < 6 && b >= 0 && b < 5) { const g = [['..+.', '+.+.', '.++.', '.++.', '.--.'], ['.+..', '.+.+', '.++.', '.++.', '.--.']][h2(floor(x / 8), floor(y / 7), s) > 0.5 ? 1 : 0][b][a - 2]; if (g !== '.' && g) { o.r = r; return g === '+' ? 5 : 2; } } o.r = R.paddyW; o.a = 96; return 2.4 + (vn(x / 26, y / 9, s + 2) > 0.6 ? 0.8 : 0) + (h2(x >> 2, y, s) > 0.92 ? 1 : 0); }
  };
  /* 水面。dist は岸からの深さ */
  const WATER = (x, y, o, r, s, dist) => { o.r = r; o.a = 96; const f = vn(x / 10, y / 4.6, s) * 2.6; if (dist < 1.4 + f * 0.3) return 6; if (dist > 5 && dist < 6 + f * 0.4 && h2(x >> 2, y >> 1, s) > 0.4) return 5; const w = S((y + S(x / 17 + f) * 2.2) * 0.62) + vn(x / 26, y / 9, s + 2) * 1.6; return (dist < 10 ? 3.4 : dist < 20 + f * 2 ? 2.7 : 2.2) + (w > 1.86 ? 1.4 : w > 1.6 ? 0.7 : w < -0.5 ? -0.6 : 0); };
  /* 部屋の壁の面。d は上の縁からの深さ */
  const FACE = {
    brick: (x, d, H, o, r, s) => { o.r = r; const j = floor(d / 4), xx = x + (j & 1) * 5, u = ((xx % 10) + 10) % 10; return d > H - 2 ? 1 : d % 4 === 0 || u < 1 ? 1 : 3 + (h2(floor(xx / 10), j, s) > 0.6 ? 1 : 0); },
    cake: (x, d, H, o, r, s) => { if (d < 3 + (h2(floor(x / 5), 1, s) * 4)) { o.r = R.milk; return d < 1 ? 7 : 4; } if (d === 7 || d === 8) { o.r = R.flR; return 3; } o.r = r; return d > H - 2 ? 1 : 3 + (h2(x >> 1, d >> 1, s) > 0.8 ? -1 : 0); }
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

  Object.assign(R, SL.RB);
  const C = Math.cos, abs = Math.abs, max = Math.max, min = Math.min, WD = SL.world, { TW, TH } = WD;
  /* 近未来の床と、室内の床 */
  Object.assign(F, {
    conc: (x, y, o, r, s) => { o.r = r; const i = floor(x / 48), j = floor(y / 20), u = x - i * 48, v = y - j * 20, q = h2(i, j, s), t = vn(x / 34, y / 16, s + 2); if (u < 1 || v < 1) return 2.4; return 4 + (q > 0.75 ? 0.5 : q < 0.2 ? -0.6 : 0) + (u < 2 || v < 2 ? 0.6 : 0) + (t > 0.72 ? -0.8 : 0) + (h2(x >> 1, y, s) > 0.975 ? -1 : 0); },
    deckP: (x, y, o, r, s) => { o.r = r; const j = floor(y / 13), xx = x + (j & 1) * 16, i = floor(xx / 32), u = xx - i * 32, v = y - j * 13, q = h2(i, j, s); if (u < 1 || v < 1) return 1.8; if (u < 2 || v < 2) return 5.4; if (q > 0.9 && u > 8 && u < 24 && v > 4 && v < 9) return v & 1 ? 1.6 : 4; if (q < 0.05 && u > 13 && u < 19 && v > 5 && v < 8) { o.r = R.neon; o.a = 180; return 3; } return 3.8 + (q > 0.7 ? 0.5 : q < 0.3 ? -0.5 : 0); },
    circuit: (x, y, o, r, s) => { o.r = r; const i = floor(x / 12), j = floor(y / 6), u = x - i * 12, v = y - j * 6, q = h2(i, j, s), w = vn(x / 50, y / 26, s + 4); if (w > 0.42 && ((q < 0.5 && v === 2) || (q >= 0.36 && u === 5))) { o.r = R.mintD; if (h2(i >> 1, j, s + 2) > 0.8) { o.r = R.neon; o.a = 180; return 2; } return 3; } if (w > 0.42 && q > 0.9 && u > 3 && u < 8 && v > 0 && v < 4) { o.r = R.yellow; return 4; } return 3 + (h2(x >> 2, y >> 1, s) > 0.9 ? 0.7 : 0); },
    check: (x, y, o, r, s) => { o.r = r; const i = floor(x / 20), j = floor(y / 8), u = x - i * 20, v = y - j * 8, q = h2(i, j, s); return ((i + j) & 1 ? 5.4 : 3.6) + (u < 1 || v < 1 ? -0.8 : 0) + (q > 0.85 ? 0.5 : q < 0.12 ? -0.5 : 0); },
    grid: (x, y, o, r, s) => { o.r = r; const u = ((x % 32) + 32) % 32, v = ((y % 13) + 13) % 13; if (u < 1 || v < 1) { o.r = R.blueT; return ((floor(x / 32) % 4) === 0 && u < 1) || ((floor(y / 13) % 4) === 0 && v < 1) ? 2.4 : 4; } return 5.2 + (h2(floor(x / 32), floor(y / 13), s) > 0.92 ? -0.7 : 0); },
    plankD: (x, y, o, r, s) => { o.r = r; const j = floor(y / 6), v = y - j * 6, xx = x + floor(h2(j, 3, s) * 70), i = floor(xx / 70), u = xx - i * 70, q = h2(i, j, s); if (v < 1) return 1; if (u < 1) return 1.4; if ((u === 3 || u === 67) && (v === 2 || v === 4)) return 1; return 3.8 + (q > 0.66 ? 0.8 : q < 0.3 ? -0.8 : 0) + (v < 2 ? 0.7 : 0) + (h2(floor(xx / 9), y, s) > 0.86 ? -0.7 : 0); },
    wood: (x, y, o, r, s) => F.plankD(x, y, o, r, s)
  });
  Object.assign(FACE, {
    panel: (x, d, H, o, r, s) => { o.r = r; const u = ((x % 32) + 32) % 32; if (d > H - 2) return 1; if (d < 2) return 6; if (u < 1 || d === 3) return 1.4; if (d === 6 && u > 5 && u < 27) { o.r = R.cyan; o.a = 180; return 4; } return 3.4 + (u < 3 ? 0.8 : 0) + (d > H - 5 ? -0.8 : 0); },
    stoneW: (x, d, H, o, r, s) => { o.r = r; const j = floor(d / 8), xx = x + (j & 1) * 9, u = ((xx % 18) + 18) % 18; return d > H - 2 ? 1 : d < 2 ? 5 : d % 8 < 1 || u < 1 ? 1.4 : 3.2 + (h2(floor(xx / 18), j, s) > 0.6 ? 0.9 : 0); },
    plank: (x, d, H, o, r, s) => { o.r = r; const u = ((x % 9) + 9) % 9, w = ((x % 54) + 54) % 54; if (d > H - 5) return d > H - 2 ? 1 : 2; if (w < 5) return w < 1 ? 5 : w > 3 ? 1.4 : 3; if (d < 3) return 5; return 3.4 + (u < 1 ? -1.4 : 0) + (h2(floor(x / 9), 1, s) - 0.5); },
    aquaW: (x, d, H, o, r, s) => { const w = ((x % 48) + 48) % 48; if (d < 5 || d > H - 6 || w < 4) { o.r = R.whiteR; return d < 2 || w < 1 ? 6 : d > H - 2 ? 2 : 4; } if (h2(floor(x / 7), floor(d / 5), s) > 0.92 && ((x % 7) + 7) % 7 < 5 && d % 5 > 1) { o.r = R.coral; return 5; } o.r = R.aqua; o.a = 180; return 4 - d / H * 2.4 + (S(x * 0.3 + d * 0.2) > 0.86 ? 1 : 0); }
  });
  const DECC = {}; const decOf = g => DECC[g.id] || (DECC[g.id] = g.dec.split(' ').filter(k => D[k]).map(k => D[k]));
  /* 建物の中では、床と壁だけを室内の物に差し替える */
  const inner = {}; const inside = g => inner[g.id] || (inner[g.id] = Object.assign({}, g, { b: g.inF.join(' '), p: g.inF[0] === 'deckP' ? 'check ' + g.inF[1] : 'deckP ' + (g.inW[1] === 'black' ? 'steel' : g.inW[1]), r: g.inF.join(' '), c: g.inW.join(' ') + ' black', dec: '', L: 'in', wet: 0, seed: g.seed + 500, bA: null }));
  /* 地面の型と色。o は野原の地面で、野山の地域では b と同じ */
  const mats = g => g.bA || (g.bA = [g.b, g.p, g.r, g.c, g.o || g.b].map(q => q.split(' ')));
  /* 街の中を通る土の道の色 */
  const trailOf = g => g.L === 'wild' ? mats(g)[2] : /sand|dirt|moon|snow/.test(g.o) ? [mats(g)[4][0], { sand: 'sandF', dirt: 'graveD', moon: 'moonD', snow: 'whiteR' }[mats(g)[4][0]]] : ['dirt', 'dirt'];

  /* 水、道、舗装、草地を、升から点へなめらかに起こす。四角い街の中と、曲がった野山を、升ごとに描き分ける */
  const PC = 26, PR = 50, OX = 5, OY = 10; /* 256点の区画に、余白つきで読む升の数 */
  const K = new Uint8Array(PC * PR), LV = new Uint8Array(PC * PR), RDm = new Uint8Array(PC * PR), SO = new Uint8Array(PC * PR), GI = new Array(PC * PR), lvP = new Uint8Array((N + 64) * (N + 96));
  /* 種類を見る点を、草の先や水ぎわの形にずらす。[横, 縦](升) */
  const jx = (x, y) => (h2(x >> 1, y >> 1, 7) - 0.5) * 0.3 + (vn(x / 11, y / 7, 9) - 0.5) * 0.8 + (vn(x / 30, y / 22, 15) - 0.5) * 0.9, jy = (x, y) => (h2(x >> 1, floor(y / 16), 8) - 0.5) * 0.7 + (vn(x / 11, y / 7, 10) - 0.5) * 0.9 + (vn(x / 30, y / 22, 16) - 0.5) * 1.5;
  const isW = e => e === 4 || e === 14;
  function chunk(id, cx, cy) {
    const map = WD.map(id), X0 = cx * N, Y0 = cy * N, out = new Uint8Array(N * N * 4), sur = new Int8Array(N * N), o = { r: null, a: 255 }, C0 = X0 / TW - OX, R0 = Y0 / TH - OY, recs = new Set(), room = id !== 'w', edge = room ? null : WD.edge(), RG = room ? null : WD.ORDER.map(q => WD.REG[q]);
    for (let j = 0, n = 0; j < PR; j++) for (let i = 0; i < PC; i++, n++) { const gx = max(0, min(map.W - 1, C0 + i)), gy = max(0, min(map.H - 1, R0 + j)), r = map.rec(gx, gy), k = (gy - r.y0) * r.cw + gx - r.x0; K[n] = r.k[k]; LV[n] = r.lv[k]; RDm[n] = r.rd[k]; GI[n] = r; SO[n] = !room && (K[n] === 13 || K[n] === 14 || RDm[n] === 4 || WD.REG[r.land].L === 'wild' && K[n] !== 8) ? 1 : 0; recs.add(r); }
    const LW = N + 64, LH = N + 96, LX = X0 - 32, LY = Y0 - 64, gOf = r => r.inside ? inside(WD.REG[r.land]) : WD.REG[r.land]; let walls = 0;
    if (room) for (let y = 0, n = 0; y < LH; y++) for (let x = 0; x < LW; x++, n++) { const l = LV[(floor((y + LY) / TH) - R0) * PC + floor((x + LX) / TW) - C0]; lvP[n] = l; if (l) walls = 1; }
    const lvAt = (x, y) => lvP[(y - LY) * LW + x - LX], look = (wx, wy) => { const ax = wx / TW - 0.5 - C0 + jx(wx, wy), ay = wy / TH - 0.5 - R0 + jy(wx, wy), i = floor(ax), j = floor(ay), a = ax - i, b = ay - j, c0 = j * PC + i; return [c0, (1 - a) * (1 - b), a * (1 - b), (1 - a) * b, a * b]; };
    const wAt = (wx, wy) => { const q = look(wx, wy); let m = 0; for (let e = 0; e < 4; e++) { const c = q[0] + (e & 1) + (e >> 1) * PC; if (isW(K[c]) && SO[c]) m += q[e + 1]; } return m; };
    for (let py = 0, n = 0; py < N; py++) for (let px = 0; px < N; px++, n++) {
      const wx = px + X0, wy = py + Y0, ci = (px >> 4) + OX, cj = (py >> 3) + OY; let c = cj * PC + ci, k = K[c], v = 0, col = 0, shade = 1; const rec = GI[c]; o.a = 255; o.r = null;
      if (room) {
        const g = gOf(rec), s = g.seed * 100, bA = mats(g), fc = bA[3], fh = 40, lv = walls ? lvAt(wx, wy) : 0; let fd = 0; if (walls) for (let d = 1; d <= fh * 2; d++) if (wy - d - LY >= 0 && lvAt(wx, wy - d) - lv >= Math.ceil(d / fh)) { fd = d; break; }
        if (lv && !fd) { o.r = R.black; const d = wy + 3 - LY < LH && !lvAt(wx, wy + 3), e = !lvAt(wx - 2, wy) || !lvAt(wx + 2, wy) || (wy - 3 >= LY && !lvAt(wx, wy - 3)); v = d ? 7 : e ? 5 : 1; if (d || e) o.r = R[fc[1]] || R.steel; col = 9; }
        else if (fd) { const dd = (fd - 1) % fh + 1; v = (FACE[fc[0]] || FACE.brick)(wx, dd, fh, o, R[fc[1]] || R.rockF, s) - (o.a === 180 ? 0 : dd > fh * 0.75 ? 1.1 : dd > fh * 0.45 ? 0.5 : 0); col = 9; }
        else { const m = k === 1 ? bA[1] : k === 2 || k === 7 ? bA[2] : bA[0]; v = F[m[0]](wx, wy, o, R[m[1]] || R.concF, s + (k === 1 ? 20 : k === 2 ? 40 : 0)); col = k === 1 ? 2 : k === 2 ? 1 : 0; if (lvAt(wx - 2, wy)) v -= 1.4; else if (lvAt(wx - 7, wy)) v -= 0.6; if (wy - 42 >= LY && lvAt(wx, wy - 42)) v -= 0.9; }
      } else {
        /* なめらかに描くか、四角く描くか。まわりの四升の重みで決める */
        const q = look(wx, wy), c0 = q[0]; let mS = 0, mW = 0, mSea = 0, mR = 0, mB = 0, mP = 0, mH = 0, hb = 0, hc = -1; for (let e = 0; e < 4; e++) { const c1 = c0 + (e & 1) + (e >> 1) * PC, z = q[e + 1], t = K[c1]; if (SO[c1]) { mS += z; if (isW(t)) mW += z; if (t === 14) mSea += z; if (t === 10) { mB += z; mR += z; } if (t === 2) mR += z; if (t === 1) mP += z; if (t === 12) mH += z; } else if (z > hb) { hb = z; hc = c1; } }
        const soft = mS > 0.5 || SO[c] && mS > 0.3;
        if (soft) {
          /* 境。向こうの地域の地面が、大小のかたまりで少しずつ入り込む */
          const wi = (max(0, min(WD.WH - 1, floor(wy / TH + jy(wx, wy) * 1.4)))) * WD.WW + max(0, min(WD.WW - 1, floor(wx / TW + jx(wx, wy) * 1.4))), ed = edge[2][wi] * 2; let g = RG[edge[0][wi]], gr = g;
          if (ed < 170) { const f = vn(wx / 58, wy / 38, 81) * 0.5 + vn(wx / 19, wy / 12, 82) * 0.32 + h2(wx >> 1, wy >> 1, 83) * 0.18, g2 = RG[edge[1][wi]]; if (f - 0.5 > ed / 170 * 0.42) g = g2; if (h2(wx >> 1, wy >> 1, 84) * 0.5 + vn(wx / 14, wy / 9, 85) * 0.5 - 0.5 > ed / 90 * 0.4) gr = g2; }
          const wild = g.L === 'wild', s = g.seed * 100, bA = mats(g), lip = R[bA[4][1]] || R.grass;
          if (mW - mB > 0.5 || mB === 0 && mW > 0.5) {
            /* 水。浅い岸から深い所へ、段を作らずに沈める */ const w = mSea > mW * 0.5 ? 'seaBay' : gr.w, r = R[w] || R.river; let up = 0; for (let d = 1; d <= 4; d++) if (wAt(wx, wy - d) <= 0.5) { up = d; break; } col = 3; if (up && up < 3) { o.r = lip; v = up < 2 ? 1.4 : 0.8; } else { v = WATER(wx, wy, o, r, gr.seed * 100, max(up ? 0 : 1, (mW - 0.5) * 34)); if (up) v = max(0, v - 2); if (w === 'iceW') o.a = 210; }
          } else if (mH > 0.5) { o.r = /sand|moon|snow|ice|white|grid|frost/.test(bA[4].join()) ? R[bA[4][1]] : R.leafD; const e = S(wx * 0.7 + S(wy * 0.6) * 1.3) + S(wy * 0.95); v = 3 + (e > 0.7 ? 1.4 : e < -0.8 ? -1.2 : 0); if (mH < 0.62) v = 1.6; col = 9; }
          else if (mB > 0.5) { const pl = !/sea|moon|conc|plate|deck/.test(gr.b) && gr.id !== 'jihanki'; const hz = isW(K[c - 1]) || isW(K[c + 1]) || isW(K[c - 2]) || isW(K[c + 2]) ? 0 : 1; v = pl ? hz ? F.plankD(wy * 2, wx, o, R.wood, 3) : F.plankD(wx, wy, o, R.wood, 3) : F.plate(wx, wy, o, R.steel, 3); if (mB < 0.64) { o.r = pl ? R.wood : R.whiteR; v = 5; } col = 1; }
          else if (mR > 0.5) { const m = trailOf(gr); v = F[m[0]](wx, wy, o, R[m[1]] || R.dirt, gr.seed * 100 + 40) - (mR < 0.62 && m[0] !== 'snow' ? 1 : 0); col = 1; }
          else {
            const p = wild && mP > 0.5, m = wild ? p ? bA[1] : bA[0] : bA[4]; v = F[m[0]](wx, wy, o, R[m[1]] || R.grass, s + (p ? 20 : 0)); col = p ? 2 : 0; if (p && mP < 0.58 && m[0] !== 'paddy') v += 0.8;
            /* 道のふちは草がかぶさって影が落ち、水ぎわは明るい。街の舗装との境は土がのぞく */ if (mR > 0.36) v -= 0.9; else if (mR > 0.24) v += 0.7; if (mW > 0.3) v += 0.9; if (mS < 0.72 && hb > 0.2 && m[0] !== 'snow') v -= 0.8;
            /* 林の下は暗く、葉のすき間から日が落ちる */ const gv = WD.grove(wx, wy); if (gv > 0.55) { const a = min(1, (gv - 0.55) / 0.07), h = vn(wx / 15, wy / 9, 87) + (h2(wx >> 1, wy >> 1, 88) - 0.5) * 0.16; shade = h > 0.68 ? 1.1 : 1 - (o.r[4][0] + o.r[4][1] + o.r[4][2] > 540 ? 0.12 : 0.3) * a; }
          }
        } else {
          if (SO[c] && hc >= 0) { c = hc; k = K[c]; } const g = gOf(GI[c]), s = g.seed * 100, bA = mats(g), fc = bA[3], cu = R[fc[1]] || R.concF, L = K[c - 1], Rr = K[c + 1], U = K[c - PC], Dn = K[c + PC], ux = wx & 15, uy = wy & 7, same = c === cj * PC + ci;
          if (k === 4) { /* 四角い池。縁石で囲む */ let up = 0; for (let d = 1; d <= 4; d++) if (K[(((py - d) >> 3) + OY) * PC + ci] !== 4) { up = d; break; } col = 3; if (up) { o.r = cu; v = up < 3 ? 1.6 : 0.8; } else v = WATER(wx, wy, o, R[g.w] || R.river, s, 12 + vn(wx / 30, wy / 14, s) * 14); if (g.w === 'iceW' && !up) o.a = 210; }
          else if (k === 12) { o.r = /sand|moon|rock|snow|ice|white|grid|plate|deck|circuit|frost/.test(g.b) ? cu : R.leafD; const q2 = S(wx * 0.7 + S(wy * 0.6) * 1.3) + S(wy * 0.95); v = 3 + (q2 > 0.7 ? 1.4 : q2 < -0.8 ? -1.2 : 0); if (U !== 12 && uy < 2) v += 1.6; if (Dn !== 12 && uy > 4) v = 1; col = 9; }
          else if (k === 10) { const pl = /plank/.test(g.r); v = pl ? F.plankD(wx, wy, o, R.wood, 3) : F.plate(wx, wy, o, R.steel, 3); if (same && (isW(L) && ux < 4 || isW(Rr) && ux > 11 || isW(U) && uy < 3 || isW(Dn) && uy > 4)) { o.r = R.whiteR; v = isW(L) && ux < 1 || isW(Rr) && ux === 12 || isW(U) && uy < 1 || isW(Dn) && uy === 5 ? 7 : 4; } col = 1; }
          else if (k === 2) {
            v = F[bA[2][0]](wx, wy, o, R[bA[2][1]] || R.road, s + 40); col = 1; const rd = RDm[c];
            if (/asph/.test(g.r) && same) { /* 白線と横断歩道 */
              const runL = n1 => { let q2 = 0; while (q2 < 6 && RDm[c - (q2 + 1) * n1] & (n1 === 1 ? 1 : 2)) q2++; return q2; }, runR = n1 => { let q2 = 0; while (q2 < 6 && RDm[c + (q2 + 1) * n1] & (n1 === 1 ? 1 : 2)) q2++; return q2; }, worn = h2(wx >> 1, wy >> 1, s) > 0.14;
              if (rd === 1) { const l = runL(1), r2 = runR(1), nearX = [1, 2, 3].some(e => RDm[c + e * PC] === 3 || RDm[c - e * PC] === 3), at = RDm[c + PC] === 3 || RDm[c + PC * 2] === 3 || RDm[c - PC] === 3 || RDm[c - PC * 2] === 3; if (at) { if (worn && ((wx % 12) + 12) % 12 < 7 && (l || ux > 3) && (r2 || ux < 12)) { o.r = R.whiteR; v = 5; } } else if (!nearX) { if (l === 2 && r2 === 2 && abs(ux - 7.5) < 1.2 && ((wy % 24) + 24) % 24 < 12 && worn) { o.r = R.yellow; v = 4; } else if ((l === 0 && ux >= 4 && ux < 6 || r2 === 0 && ux > 9 && ux < 12) && worn) { o.r = R.whiteR; v = 4.4; } } }
              else if (rd === 2) { const l = runL(PC), r2 = runR(PC), at = [1, 2].some(e => RDm[c + e] === 3 || RDm[c - e] === 3); if (at) { if (worn && ((wy % 6) + 6) % 6 < 3 && (l || uy > 2) && (r2 || uy < 6)) { o.r = R.whiteR; v = 5; } } else if (l === 3 && r2 === 3 && (uy === 3 || uy === 4) && ((wx % 36) + 36) % 36 < 20 && worn) { o.r = R.yellow; v = 4; } else if ((l === 0 && uy === 3 || r2 === 0 && uy === 4) && worn) { o.r = R.whiteR; v = 4.4; } }
            }
            if (same) { const e = k2 => k2 === 3 || k2 === 0 || k2 === 1; if (e(L) && ux < 2 || e(Rr) && ux > 13 || e(U) && uy < 1 || e(Dn) && uy > 6) { if (g.neon && g.id === 'dennou') { o.r = R.neon; o.a = 180; v = 2; } else { o.r = cu; v = 5.6; } } else if (e(U) && uy < 3) v -= 1.4; }
          }
          else if (k === 1) { v = F[bA[1][0]](wx, wy, o, R[bA[1][1]] || R.meadow, s + 20); col = 2; if (same) { if (L !== 1 && ux < 2 || Rr !== 1 && ux > 13 || U !== 1 && uy < 2 || Dn !== 1 && uy > 5) { o.r = cu; o.a = 255; v = ux > 13 || uy > 6 ? 2 : 5; } } }
          else { v = F[bA[0][0]](wx, wy, o, R[bA[0][1]] || R.grass, s); col = 0; }
          if (same && k !== 10 && k !== 4 && (L === 4 && ux < 3 && !SO[c - 1] || Rr === 4 && ux > 12 && !SO[c + 1] || U === 4 && uy < 2 && !SO[c - PC] || Dn === 4 && uy > 4 && !SO[c + PC])) { o.a = 255; o.r = R.whiteR; v = Dn === 4 && uy === 5 || U === 4 && uy < 1 || ux < 1 || ux === 13 ? 7 : 4; }
          /* 野原に接する舗装の端は、砕けて明るくなる */ if (mS > 0.34) v += h2(wx >> 1, wy >> 1, 89) > 0.5 ? 1 : -0.8;
        }
      }
      const q2 = o.r[v < 0 ? 0 : v > 7 ? 7 : Math.round(v)], t = n * 4; out[t] = min(255, q2[0] * shade); out[t + 1] = min(255, q2[1] * shade); out[t + 2] = min(255, q2[2] * (shade < 1 ? shade + 0.06 : shade)); out[t + 3] = o.a; sur[n] = col;
    }
    /* 飾り、建物の影、建物、灯り */
    const lights = [], props = [];
    for (const r of recs) {
      const g = gOf(r), s = g.seed * 100; if (!r.inside) {
        decOf(g).forEach((d, di) => { const [rows, key, cs, p, on] = d, dw = rows[0].length, dh = rows.length; for (let j = floor(Y0 / cs); j <= (Y0 + N) / cs; j++) for (let i = floor(X0 / cs); i <= (X0 + N) / cs; i++) { if (h2(i, j, s + 200 + di) > p * 0.55) continue; const x = floor((i + h2(i, j, s + 220 + di)) * cs) - X0, y = floor((j + h2(i, j, s + 240 + di)) * cs) - Y0; if (x < 0 || y < 0 || x + dw >= N || y + dh >= N) continue; const cc = ((y >> 3) + OY) * PC + (x >> 4) + OX; if (GI[cc] !== r || g.L !== 'wild' && SO[cc]) continue; const m = sur[(y + dh - 1) * N + x + (dw >> 1)], m2 = sur[y * N + x], m3 = sur[y * N + x + dw - 1]; if (m === 9 || m === 3 || m2 !== m || m3 !== m || (on >= 0 && m !== on)) continue; for (let v = 0; v < dh; v++) for (let u = 0; u < dw; u++) { const q = key[rows[v][u]]; if (!q) continue; const t = ((y + v) * N + x + u) * 4, c = q[0][q[1]]; out[t] = c[0]; out[t + 1] = c[1]; out[t + 2] = c[2]; out[t + 3] = q[2] || 255; } } });
        const dark = (x, y, a) => { const px = x - X0, py = y - Y0; if (px < 0 || py < 0 || px >= N || py >= N) return; const t = (py * N + px) * 4; if (out[t + 3] === 180) return; out[t] *= a; out[t + 1] *= a * 1.02; out[t + 2] = min(255, out[t + 2] * (a + 0.08)); };
        const see = r.builds.filter(b => !(b.x > X0 + N + 20 || b.x + b.w + b.sk + 60 < X0 || b.y + 30 < Y0 || b.y - b.f - b.d > Y0 + N));
        /* 影は全部の建物のぶんを先に落とす。左上からの日で、側面の足もとから右へのび、手前にも細く回る */
        for (const b of see) { const q = min(40, b.f * 0.42) | 0; for (let y = 0; y < 7; y++) for (let x = (y >> 1); x < b.w + (q >> 1); x++) dark(b.x + x, b.y + y, 0.56 + y * 0.06); for (let h = 0; h < b.d; h++) { const x0 = b.x + b.w + floor(h / b.d * b.sk), y = b.y - 1 - h; if (y < Y0 || y >= Y0 + N) continue; const m = floor(q * min(1, 0.5 + h / 24)); for (let x = 0; x < m; x++) dark(x0 + x, y, x > m - 3 ? 0.76 : 0.58 + x / m * 0.08); } }
        for (const b of see) {
          SL.drawBuild(b, out, X0, Y0, N);
          /* 濡れた路面には、窓明かりがにじむ */
          if (g.wet) for (let y = 1; y < 30; y++) { const py = b.y + y - Y0; if (py < 0 || py >= N) continue; for (let x = 0; x < b.w; x++) { const px = b.x + x - X0; if (px < 0 || px >= N) continue; const wv = floor(S(y * 1.1) * 2), sy = py - y * 2 + 1; if (sy < 0) continue; const t = (py * N + px) * 4, q2 = (sy * N + max(0, min(N - 1, px + wv))) * 4; if (out[q2 + 3] === 180 && out[t + 3] !== 180 && (y & 1 || h2(b.x + x >> 1, b.y + y, 3) > 0.4)) { const a = 0.55 * (1 - y / 30); out[t] += (out[q2] - out[t]) * a; out[t + 1] += (out[q2 + 1] - out[t + 1]) * a; out[t + 2] += (out[q2 + 2] - out[t + 2]) * a; } } }
          if (b.door >= 0) lights.push([b.x + b.door, b.y - 10, 46, 0]); if (g.neon || g.night) { const n = Math.max(1, Math.round(b.w / 90)); for (let i = 0; i < n; i++) lights.push([b.x + b.w * (i + 0.5) / n, b.y - 26, 64, 1 + (b.s + i) % 3]); }
        }
      }
      for (const p of r.props) if (floor(p[1] / N) === cx && floor(p[2] / N) === cy) props.push(p);
      for (const q of r.doors) if (floor(q.x / N) === cx && floor(q.y / N) === cy) props.push(['matD', q.x, q.y - 1, 0]);
    }
    return { rgba: out, props, lights: lights.filter(q => floor(q[0] / N) === cx && floor(q[1] / N) === cy) };
  }
  /* 地図の縮小。1升を1点にする。kind の色は、その土地の床の色から取る */
  function mini(id, k) {
    const map = WD.map(id), z = k || 1, w = floor(map.W / z), h = floor(map.H / (z * 2)), out = new Uint8Array(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const cx = x * z, cy = y * z * 2, r = map.rec(cx, cy), g = r.inside ? inside(WD.REG[r.land]) : WD.REG[r.land], i = (cy - r.y0) * r.cw + cx - r.x0, e = r.k[i], q = mats(g).map(q => q[1]), soft = r.rd[i] === 4; let c = e === 2 || e === 7 || e === 10 ? soft && g.L !== 'wild' ? [R[trailOf(g)[1]], 5] : [R[q[2]], 6] : e === 4 ? [R[g.w] || R.river, 3] : e === 14 ? [R.seaBay, 3] : e === 5 ? [R[q[3]] || R.rockF, 1] : e === 6 ? [R[q[3]] || R.rockF, 3] : e === 8 ? [R[q[3]] || R.rockF, 2] : e === 1 ? [R[q[1]], 3] : e === 12 ? [R.leafD, 3] : e === 13 || g.L === 'wild' ? [R[q[4]], e === 11 ? 2 : 4] : [R[q[0]], 4]; if (r.inside && r.lv[i]) c = [R.black, 1]; c = (c[0] || R.concF)[c[1]]; const t = (y * w + x) * 4; out[t] = c[0]; out[t + 1] = c[1]; out[t + 2] = c[2]; out[t + 3] = 255; } return { rgba: out, w, h };
  }
  const used = id => { const g = WD.REG[id], s = new Set(['glint', 'matD']); g.prL.concat(g.rimL).forEach(q => s.add(q[0])); return [...s].filter(k => SL.props[k]); };
  const usedIn = id => { const s = new Set(['glint']); WD.REG[id].inL.forEach(q => s.add(q[0])); return [...s].filter(k => SL.props[k]); };
  SL.land = { chunk, mini, used, usedIn, N, TILT, REG: WD.REG, h2, vn, fb, ramps: R, DARK };
})(typeof window !== 'undefined' ? window : self);
