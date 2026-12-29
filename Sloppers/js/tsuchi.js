/* 地面を作る係。画面とは別の所（Worker）で動く。頼まれた1区画（32×32）の、地形・地面の絵・草木・建物・光の地図・歩ける所を作って返す。
   受け取る物  { ask: [区画の番号 x, z], id }
   返す物      { page: 地方の番号, data } 景色の絵1ページ（その地方が初めて出た時だけ） / { chunk: … } 1区画分 */
'use strict';
importScripts('dot.js', 'kiso.js', 'chiri.js', 'keshiki.js', 'katachi.js');
var Tsuchi = (function () {
  var C = Chiri.C, CELL = 2, STEP = Chiri.STEP, PPU = 16, FINE = 4, far = K.far, hash = K.hash, noise = K.noise, clamp = K.clamp, smooth = K.smooth, mix = K.mix, turf = Keshiki.turf;
  /* 影の伸びる向き [横, 奥行き]。昼・夕・夜（stage.js の TIMES と同じ） */
  var DIRS = [[0.62, -0.46], [1.25, -0.34], [0.50, -0.40]];

  /* ===== 地方ごとの景色 =====
     ground 地面の種類 / a, b 地面の色2つ / road 道の種類 / plaza 広場の種類 / rim 水辺の色 / cliff 崖の色と種類
     tree 木 [名前…] と多さ / bush / tuft 草 / flower 花 / rock 岩 / built 狩り場の奥に置く物 / side 広い道の脇に置く物 / marks 名所3つ / lair / camp */
  var SCENE = [
    { ground: 'grass', a: [84, 44, 56], b: [100, 42, 52], road: 'dirt', plaza: 'grass', rim: [42, 28, 74], cliff: 'rock', cc: [34, 20, 56], tree: ['oak', 'elm', 'ash', 'pineA', 'oak'], dense: 0.34, bush: ['bushA', 'bushP', 'bushB'], tuft: ['tuftA', 'tuftB', 'fern', 'tuftC'], flower: ['pink', 'white', 'violet', 'yellow', 'blue'], bloom: 0.5, rock: ['rockA', 'rockB', 'rockC'], built: ['wall', 'stones', 'hut', 'rockC', 'log', 'stump'], side: ['lamp', 'fence', 'sign'], marks: [['trunk', 'stones'], ['mill', 'fence'], ['hut', 'fence', 'stones']], lair: ['stump', 'rockC', 'trunk'], camp: ['camp'] },
    { ground: 'coast', a: [80, 36, 62], b: [44, 30, 86], road: 'plank', plaza: 'sand', rim: [42, 26, 90], cliff: 'rock', cc: [38, 14, 70], tree: ['palmA', 'palmB'], dense: 0.10, bush: ['bushS', 'bushB'], tuft: ['grassA', 'tuftB'], flower: ['pinkS', 'shell'], bloom: 0.25, rock: ['rockA', 'rockB'], built: ['hall', 'boat', 'nets', 'crates', 'stallS', 'barrel'], side: ['lamp', 'barrel', 'crates'], marks: [['light', 'crates'], ['stallS', 'stallS', 'hall'], ['wreck', 'crates']], lair: ['wreck', 'rockC', 'nets'], camp: ['nets', 'camp'] },
    { ground: 'grass', a: [92, 34, 60], b: [74, 32, 64], road: 'asphalt', plaza: 'yard', rim: [40, 10, 70], cliff: 'wall', cc: [44, 8, 68], tree: ['cherry', 'cherry', 'ginkgo'], dense: 0.15, bush: ['hedge', 'hedge', 'bushB'], tuft: ['tuftA', 'tuftC'], flower: ['tulip', 'fluff', 'yellow'], bloom: 0.3, rock: ['rockB'], built: ['homeS', 'wallC', 'vend', 'homeS', 'wallC'], side: ['poleE', 'poleE', 'vend', 'wallC'], marks: [['school'], ['crossing', 'poleE', 'crossing'], ['candyS', 'vend']], lair: ['wallC', 'school', 'wallC'], camp: ['stop', 'vend'] },
    { ground: 'paddy', a: [88, 46, 54], b: [70, 42, 58], road: 'stone', plaza: 'moss', rim: [36, 26, 56], cliff: 'wall', cc: [60, 14, 54], tree: ['maple', 'cedar', 'bambooA', 'bambooB', 'maple'], dense: 0.22, bush: ['azalea', 'bushA'], tuft: ['susuki', 'tuftB', 'tuftA'], flower: ['iris', 'white'], bloom: 0.2, rock: ['rockA', 'rockB'], built: ['toro', 'teahouse', 'jizo', 'toriiS', 'toro'], side: ['toro', 'jizo', 'toro'], marks: [['toriiS', 'torii', 'toriiS'], ['toro', 'shrine', 'toro'], ['jizo', 'toro']], lair: ['toro', 'torii', 'toro'], camp: ['teahouse', 'toro'] },
    { ground: 'snow', a: [210, 10, 94], b: [206, 16, 86], road: 'trod', plaza: 'trod', rim: [206, 12, 90], cliff: 'rock', cc: [214, 14, 62], cap: true, tree: ['pineS', 'pineT', 'pineU', 'bareW'], dense: 0.26, bush: ['bushW'], tuft: ['dry', 'berry'], flower: ['snowman'], bloom: 0.02, rock: ['rockA', 'rockB', 'drift', 'ice'], built: ['cabin', 'ice', 'log', 'drift', 'rockC'], side: ['lamp', 'sign', 'drift'], marks: [['spa', 'lamp'], ['icefall'], ['cabin', 'log', 'cabin']], lair: ['ice', 'icefall', 'ice'], camp: ['cabin', 'fire'] },
    { ground: 'city', a: [206, 16, 34], b: [196, 20, 28], road: 'wetroad', plaza: 'city', rim: [205, 14, 30], cliff: 'metal', cc: [206, 14, 38], tree: ['ficus'], dense: 0.03, bush: ['hedgeC', 'pipes'], tuft: ['weed', 'can'], flower: ['umbrella'], bloom: 0.02, rock: ['pipes'], built: ['towerA', 'towerB', 'towerA', 'stallN', 'pipes'], side: ['lampN', 'lampN', 'pipes'], marks: [['rail', 'stallN'], ['towerB', 'towerA', 'towerB'], ['lift', 'pipes']], lair: ['pipes', 'lift', 'pipes'], camp: ['stallN', 'lampN'] },
    { ground: 'sand', a: [36, 40, 86], b: [32, 44, 78], road: 'track', plaza: 'packed', rim: [70, 34, 56], cliff: 'strata', cc: [28, 40, 72], tree: ['cactusA', 'cactusB', 'palmD'], dense: 0.06, bush: ['thorn', 'cactusB'], tuft: ['thorn', 'sage'], flower: ['skullH', 'bone'], bloom: 0.05, rock: ['rockA', 'rockB', 'jars'], built: ['shack', 'awning', 'column', 'jars', 'shack'], side: ['jars', 'column', 'sign'], marks: [['shack', 'awning', 'shack'], ['wellD', 'column'], ['colossus']], lair: ['column', 'colossus', 'column'], camp: ['awning', 'jars'] },
    { ground: 'candy', a: [152, 24, 82], b: [340, 20, 92], road: 'biscuit', plaza: 'biscuit', rim: [40, 14, 97], cliff: 'cake', cc: [30, 40, 78], tree: ['candyA', 'candyB', 'pop'], dense: 0.16, bush: ['gumi', 'mint', 'cane'], tuft: ['sprig'], flower: ['jelly', 'lemon', 'pop', 'cane'], bloom: 0.14, rock: ['block', 'donut'], built: ['booth', 'block', 'donut', 'booth'], side: ['lampB', 'lampB', 'block'], marks: [['wheel', 'booth'], ['merry'], ['gateC', 'block']], lair: ['booth', 'merry', 'booth'], camp: ['booth', 'lampB'] },
    { ground: 'lava', a: [258, 10, 30], b: [14, 16, 26], road: 'ash', plaza: 'slab', rim: [16, 40, 24], cliff: 'rock', cc: [262, 10, 32], tree: ['burntA', 'burntB'], dense: 0.10, bush: ['obsid', 'ore'], tuft: ['ashG'], flower: ['ember'], bloom: 0.12, rock: ['rockA', 'rockB', 'cols', 'vent'], built: ['forge', 'anvil', 'cols', 'mold', 'vent'], side: ['anvil', 'vent', 'lamp'], marks: [['bellow', 'anvil'], ['steps', 'cols'], ['mold', 'forge', 'mold']], lair: ['cols', 'forge', 'cols'], camp: ['forge', 'log'] },
    { ground: 'plate', a: [202, 8, 58], b: [84, 24, 52], road: 'deck', plaza: 'plate', rim: [200, 10, 40], cliff: 'metal', cc: [204, 8, 56], tree: ['sprout'], dense: 0.05, bush: ['vine', 'solar'], tuft: ['grassM', 'grassM', 'bolt'], flower: ['panel'], bloom: 0.1, rock: ['box9', 'rockB'], built: ['module', 'box9', 'dish', 'solar', 'module'], side: ['beacon', 'beacon', 'box9'], marks: [['launch', 'box9'], ['dish', 'dish'], ['hangar']], lair: ['box9', 'module', 'box9'], camp: ['module', 'beacon'] },
    { ground: 'hell', a: [252, 22, 36], b: [232, 20, 32], road: 'gravel', plaza: 'gravel', rim: [250, 12, 48], cliff: 'rock', cc: [252, 18, 40], tree: ['willow', 'deadP'], dense: 0.12, bush: ['higanA', 'higanB'], tuft: ['ghostG', 'fog'], flower: ['higanA', 'higanB', 'higanA', 'pale'], bloom: 0.5, rock: ['rockA', 'rockB', 'graves'], built: ['graves', 'toroH', 'hutH', 'gateH', 'graves'], side: ['toroH', 'toroH', 'graves'], marks: [['ferry', 'hutH'], ['toroH', 'gateH', 'toroH'], ['graves', 'graves', 'graves']], lair: ['toroH', 'gateH', 'toroH'], camp: ['hutH', 'toroH'] },
    { ground: 'moon', a: [230, 5, 68], b: [230, 7, 60], road: 'tread', plaza: 'moon', rim: [230, 6, 50], cliff: 'rock', cc: [230, 6, 58], tree: ['crysA'], dense: 0.03, bush: ['crysB', 'crysA'], tuft: ['dust'], flower: ['crysB', 'rabbit'], bloom: 0.015, rock: ['rockA', 'rockB', 'rim'], built: ['dome', 'rim', 'mast', 'flagM', 'rockC'], side: ['mast', 'rockB', 'flagM'], marks: [['lander', 'flagM'], ['rim', 'flagM', 'rim'], ['dome', 'mast']], lair: ['rim', 'rockC', 'rim'], camp: ['dome', 'mast'] }
  ];
  var LEAVES = { oak: [['cOak', 0.75, 2.9, -0.7], ['cOak', -0.6, 1.8, 0.55]], elm: [['cOak', -0.6, 2.5, -0.6]], ash: [['cOak', 0.8, 3, -0.7]], maple: [['cMaple', 0.7, 2.6, -0.6], ['cMaple', -0.6, 1.7, 0.5]], cherry: [['cCherry', 0.8, 2.8, -0.7], ['cCherry', -0.7, 1.9, 0.5]], candyA: [['cCandy', 0.6, 2.8, -0.6]], trunk: [['great', 0, 0, 0], ['cGreat', -2.6, 5, -1.5], ['cGreat', 2.4, 5.6, -1.7], ['cGreat', -1.9, 3.5, 1.0], ['cGreat', 2.3, 3.9, 0.8]] };
  var SWAY = { oak: 0.9, elm: 0.9, ash: 0.9, maple: 0.9, cherry: 0.9, ginkgo: 0.8, willow: 0.9, great: 0.6, cGreat: 0.7, reed: 0.8, susuki: 0.8, bambooA: 0.8, bambooB: 0.8, palmA: 0.6, palmB: 0.6, palmD: 0.6, candyA: 0.5, candyB: 0.5, umbrella: 0, can: 0, bone: 0, shell: 0, bolt: 0, snowman: 0, rabbit: 0, crysA: 0, crysB: 0, obsid: 0, ore: 0, pop: 0.1, cane: 0, dust: 0, cactusA: 0, cactusB: 0, burntA: 0.1, burntB: 0.1 };
  var WATERS = [[0.12, 0.38, 0.48], [0.08, 0.38, 0.54], [0.16, 0.36, 0.42], [0.14, 0.36, 0.36], [0.24, 0.48, 0.60], [0.05, 0.20, 0.27], [0.12, 0.44, 0.44], [0.86, 0.46, 0.58], [1.7, 0.46, 0.10], [0.10, 0.36, 0.30], [0.22, 0.12, 0.32], [0.10, 0.12, 0.16]];

  /* ===== 景色の絵 ===== */
  var pages = {}, tex = {};
  function page(n) { if (pages[n]) return pages[n]; var p = Keshiki.page(n), o = Keshiki.origin(n), at = {}; for (var k in p.at) at[k] = [p.at[k][0] + o[0], p.at[k][1] + o[1], p.at[k][2], p.at[k][3]]; pages[n] = at; postMessage({ page: n, data: p.data.buffer }, [p.data.buffer]); return at; }
  function owner(name) { for (var i = 0; i < 12; i++) { var s = SCENE[i]; if ([].concat(s.built, s.side, s.rock, s.lair, s.camp, s.bush, s.marks[0], s.marks[1], s.marks[2]).indexOf(name) >= 0) return i; } return -1; }
  function book(n) { if (tex[n]) return tex[n]; var a = page(12), b = page(n), o = {}, k; for (k in a) o[k] = a[k]; for (k in b) o[k] = b[k]; return tex[n] = o; }

  /* ===== 地面の色 ===== 1ドットずつ。x, y は世界の中のドットの番号。n 細かいむら、big 大きなむら */
  var pal = new Map(), pal2 = new Map(); function ramp(c) { var k = c[0] * 1048576 + c[1] * 1024 + c[2], r = pal.get(k); if (!r) pal.set(k, r = Dot.ramp(c)); return r; } function lawn(c) { var k = c[0] * 1048576 + c[1] * 1024 + c[2], r = pal2.get(k); if (!r) pal2.set(k, r = turf(c)); return r; }
  function mod(a, b) { return ((a % b) + b) % b; }
  function blade(g, x, y, n, base) {
    var gx = x >> 3, gy = Math.floor(y / 7), t = hash(gx + 7, gy + 11); if (t <= (n > 0.5 ? 0.56 : 0.84)) return base;
    var ax = x & 7, ay = y - gy * 7, o = 1 + (hash(gy, gx) * 4 | 0), h = t > 0.9 ? 1 : 2; return (ax === o || ax === o + 2) && ay > (ax === o ? h - 1 : h) && ay < 5 ? g[4] : ax === o + 1 && ay > h && ay < 6 ? g[0] : base;
  }
  function field(g, n) { return n > 0.70 ? g[3] : n < 0.29 ? g[1] : g[2]; }
  var OPEN = {
    grass: function (S, x, y, n, big) { var g = lawn(big > 0.55 ? S.b : S.a); return blade(g, x, y, n, field(g, n)); },
    coast: function (S, x, y, n, big) { if (big > 0.52) return OPEN.sand(SCENE[1], x, y, n, 0.9); var g = lawn(S.a); return blade(g, x, y, n, field(g, n)); },
    paddy: function (S, x, y, n, big) {
      if (big < 0.40) return OPEN.grass(S, x, y, n, big); var r = Math.floor(y / 76), o = Math.floor(hash(r, 91) * 60), c = Math.floor((x + o) / 128), u = mod(x + o, 128), v = mod(y, 76), g = lawn(S.a), e = Math.min(u, 127 - u, v, 75 - v) + (noise(x / 5, y / 5) - 0.5) * 2;
      if (e < 5) return blade(g, x, y, n, field(g, n)); var ripe = hash(c + 5, r + 60), w = ramp([190, 26, 56]), l = ripe > 0.6 ? ramp([50, 60, 80]) : ramp([84, 54, 62]); if (e < 7) return ramp([32, 34, 40])[3];
      var row = mod(y, 6), col = mod(x + (Math.floor(y / 6) & 1) * 3, 6), k = noise(x / 14, y / 5); if (ripe > 0.6) return row < 2 ? l[4] : (x + row) % 3 === 0 ? l[2] : l[3]; return row < 4 && (col === 1 || col === 3 && row > 0 || col === 2 && row > 1) ? (row === 0 ? l[4] : l[3]) : k > 0.66 ? w[5] : k > 0.58 ? w[4] : mix(w[3], w[2], 0.5);
    },
    snow: function (S, x, y, n, big) { var g = ramp(big > 0.6 ? S.b : S.a), t = noise(x / 26, y / 11); return hash(x, y) > 0.996 ? [255, 255, 255] : t > 0.64 ? [250, 252, 255] : t < 0.30 ? mix(g[3], [186, 202, 226], 0.55) : t < 0.36 ? mix(g[3], [186, 202, 226], 0.28) : g[3]; },
    sand: function (S, x, y, n, big) { var g = ramp(S.b), w = Math.sin((y + noise(x / 24, y / 18) * 22 + x * 0.12) / 3.1); return big > 0.42 && w > 0.72 ? mix(g[3], g[4], 0.7) : big > 0.42 && w < -0.78 ? mix(g[3], g[2], 0.42) : hash(x, y) > 0.985 ? g[2] : n > 0.66 ? mix(g[3], g[4], 0.28) : g[3]; },
    city: function (S, x, y, n, big) { var g = ramp(S.a), u = mod(x, 24), v = mod(y, 16), f = hash(Math.floor(x / 24), Math.floor(y / 16)); if (n + big * 0.3 > 0.88) return mix(ramp([188, 44, 52])[noise(x / 9, y / 2.2) > 0.6 ? 4 : 3], g[2], 0.35); return u === 0 || v === 0 ? g[1] : u === 1 || v === 1 ? mix(g[3], g[4], 0.5) : f > 0.9 ? g[2] : mix(g[3], g[2], f * 0.6); },
    candy: function (S, x, y, n, big) { var g = lawn(big > 0.5 ? S.b : S.a), s = hash((x >> 1) + 9, (y >> 1) + 5); if (s > 0.988) return [[250, 120, 140], [255, 214, 110], [120, 200, 220], [255, 255, 250]][((x >> 1) + (y >> 1)) & 3]; return n > 0.70 ? g[4] : n < 0.29 ? g[1] : g[2]; },
    lava: function (S, x, y, n, big) { var g = ramp(big > 0.55 ? S.b : S.a), c = Math.abs(noise(x / 30, y / 22) - 0.5 + (n - 0.5) * 0.10); if (big > 0.45 && c < 0.008) return HOT; if (big > 0.45 && c < 0.020) return [104, 40, 26]; return hash(x >> 1, y >> 1) > 0.97 ? g[4] : n > 0.68 ? mix(g[3], g[4], 0.6) : n < 0.32 ? g[2] : g[3]; },
    plate: function (S, x, y, n, big) { if (big > 0.60 + (n - 0.5) * 0.3) { var l = lawn(S.b); return blade(l, x, y, n, field(l, n)); } var g = ramp(S.a), u = mod(x, 48), v = mod(y, 32), f = hash(Math.floor(x / 48) + 3, Math.floor(y / 32) + 8), r = ramp([18, 46, 48]); if (u === 0 || v === 0) return g[1]; if (u === 1 || v === 1) return g[4]; if ((u === 4 || u === 44) && (v === 4 || v === 28)) return g[2]; if (noise(x / 13 + 40, y / 9) > 0.74) return r[n > 0.5 ? 3 : 2]; return f > 0.84 ? (mod(x + y, 6) < 2 ? g[2] : g[3]) : mix(g[3], g[4], f * 0.35); },
    hell: function (S, x, y, n, big) { var g = lawn(big > 0.5 ? S.b : S.a); return blade(g, x, y, n, field(g, n)); },
    moon: function (S, x, y, n, big) {
      var g = ramp(big > 0.55 ? S.b : S.a), best = null; for (var k = 0; k < 2; k++) { var s = k ? 88 : 34, cx = Math.floor(x / s), cy = Math.floor(y / s), h = hash(cx + k * 40, cy + 70); if (h < 0.5) continue; var r = s * (0.16 + (h - 0.5) * 0.5), px = (cx + 0.5) * s + (hash(cx, cy + 3) - 0.5) * s * 0.3, py = (cy + 0.5) * s + (hash(cx + 6, cy) - 0.5) * s * 0.3, dx = (x - px) / r, dy = (y - py) / (r * 0.78), d = Math.sqrt(dx * dx + dy * dy); if (d < 1.12) best = d > 0.86 ? (dx + dy < 0 ? g[2] : g[5]) : dx + dy < -0.35 ? g[2] : mix(g[3], g[2], 0.35); }
      return best || (hash(x, y) > 0.99 ? g[4] : n > 0.70 ? mix(g[3], g[4], 0.4) : n < 0.29 ? mix(g[3], g[2], 0.5) : g[3]);
    }
  }, HOT = [255, 150, 54];
  function cobble(g, x, y, n, w, h, moss) { var r = Math.floor(y / h), o = (r & 1) * (w >> 1) + Math.floor(hash(r, 9) * 5), cx = Math.floor((x + o) / w), lx = mod(x + o, w), ly = mod(y, h), f = hash(cx + 3, r + 31); if (moss && f > 0.9) return moss[n > 0.5 ? 2 : 1]; if (lx === 0 || ly === 0) return moss && n > 0.55 ? moss[0] : mix(g[2], g[1], 0.4); var c = mix(g[3], f > 0.5 ? g[4] : g[2], Math.abs(f - 0.5) * 0.9); return ly === 1 || lx === 1 ? mix(c, g[5], 0.34) : ly === h - 1 || lx === w - 1 ? mix(c, g[2], 0.5) : c; }
  function planks(c, x, y, n) { var g = ramp(c), k = Math.floor(y / 8), l = mod(y, 8), q = noise(x / 11 + k * 7, l * 0.9), b = mix(g[2], g[4], 0.35 + hash(k, 61) * 0.35); return l === 0 ? g[1] : l === 1 ? mix(b, g[4], 0.6) : mod(x + k * 23, 58) === 0 ? g[1] : q > 0.68 ? mix(b, g[4], 0.4) : q < 0.32 ? mix(b, g[2], 0.5) : b; }
  /* 道。d は道の縁からの長さ（中が負）、w は道の半分の幅 */
  var WAY = {
    dirt: function (x, y, n) { var S = ramp([33, 32, 62]), k = ramp([44, 14, 66]), s = hash((x >> 2) + 5, (y >> 2) + 9), c = n > 0.68 ? mix(S[3], S[4], 0.4) : n < 0.27 ? mix(S[3], S[2], 0.7) : n < 0.38 ? mix(S[3], S[2], 0.3) : S[3]; return s > 0.965 ? ((x & 3) + (y & 3) === 0 ? k[5] : (x & 3) < 3 && (y & 3) < 3 ? k[3] : c) : c; },
    plank: function (x, y, n) { return planks([30, 30, 66], x, y, n); },
    asphalt: function (x, y, n, d) { var g = ramp([220, 6, 44]); if (d > -0.32 && d < -0.20) return mod(x + y, 40) < 30 && n > 0.24 ? [222, 222, 216] : g[3]; return hash(x, y) > 0.93 ? g[4] : hash(x + 3, y) < 0.05 ? g[2] : n > 0.72 ? mix(g[3], g[4], 0.3) : g[3]; },
    stone: function (x, y, n) { return cobble(ramp([44, 10, 66]), x, y, n, 17, 12, lawn([88, 40, 52])); },
    trod: function (x, y, n) { var g = ramp([214, 18, 82]), f = hash(x >> 3, y >> 2); return f > 0.86 && (x & 7) < 4 && (y & 3) < 3 ? g[2] : n > 0.6 ? g[4] : n < 0.3 ? mix(g[3], g[2], 0.5) : g[3]; },
    wetroad: function (x, y, n, d) { var g = ramp([212, 16, 25]); if (d > -0.26 && d < -0.16) return [206, 168, 74]; var r = noise(x / 16, y / 3.5); return r > 0.70 ? ramp([186, 34, 50])[3] : r > 0.63 ? g[4] : hash(x, y) > 0.95 ? g[4] : g[3]; },
    track: function (x, y, n) { var g = ramp([30, 40, 72]); return n > 0.64 ? g[4] : n < 0.32 ? g[2] : mix(g[3], g[2], 0.2); },
    biscuit: function (x, y, n) { return cobble(ramp([32, 44, 82]), x, y, n, 16, 16, null); },
    ash: function (x, y, n) { var g = ramp([20, 8, 44]); return hash(x >> 1, y >> 1) > 0.96 ? g[5] : n > 0.64 ? g[4] : n < 0.3 ? g[2] : g[3]; },
    deck: function (x, y, n, d) { var g = ramp([206, 10, 48]); if (d > -0.34 && d < -0.14) return mod(x + y, 16) < 8 ? [212, 168, 58] : [52, 50, 52]; return mod(x, 6) === 0 && mod(y, 4) < 2 || mod(x, 6) === 3 && mod(y, 4) > 1 ? g[4] : mod(y, 24) === 0 ? g[1] : g[3]; },
    gravel: function (x, y, n) { var g = ramp([250, 10, 58]), s = hash(x >> 1, y >> 1); return s > 0.86 ? g[4] : s < 0.16 ? g[2] : mix(g[3], g[2], n * 0.4); },
    tread: function (x, y, n, d) { var g = ramp([230, 6, 60]), t = Math.abs(d + 0.72); return t < 0.16 && mod(x + y, 5) < 2 ? g[2] : n > 0.66 ? g[4] : g[3]; }
  };
  var YARD = {
    grass: function (S, x, y, n, e) { return e + (n - 0.5) * 0.8 < 0.36 ? WAY.dirt(x, y, n) : null; }, sand: function (S, x, y, n) { return OPEN.sand(S, x, y, n, 0.9); }, yard: function (S, x, y, n, e) { var g = ramp([36, 26, 78]); if (e > 0.78 && e < 0.80) return [240, 238, 228]; return n > 0.66 ? g[4] : n < 0.3 ? mix(g[3], g[2], 0.4) : g[3]; },
    moss: function (S, x, y, n) { return cobble(ramp([44, 10, 64]), x, y, n, 21, 15, lawn([92, 44, 48])); }, trod: function (S, x, y, n) { return WAY.trod(x, y, n); }, city: function (S, x, y, n) { return cobble(ramp([204, 14, 40]), x, y, n, 32, 24, null); }, packed: function (S, x, y, n) { return cobble(ramp([34, 34, 82]), x, y, n, 26, 18, null); }, biscuit: function (S, x, y, n) { return cobble(ramp([(Math.floor(x / 32) + Math.floor(y / 32)) & 1 ? 346 : 40, (Math.floor(x / 32) + Math.floor(y / 32)) & 1 ? 28 : 22, 94]), x, y, n, 16, 16, null); },
    slab: function (S, x, y, n) { return cobble(ramp([258, 9, 40]), x, y, n, 28, 20, null); }, plate: function (S, x, y, n) { return cobble(ramp([204, 8, 64]), x, y, n, 40, 40, null); }, gravel: function (S, x, y, n) { return WAY.gravel(x, y, n); }, moon: function () { return null; }
  };
  var BRIDGE = [[28, 40, 54], [30, 30, 66], [48, 6, 66], [10, 70, 66], [24, 40, 50], [204, 12, 48], [30, 40, 66], [16, 52, 44], [14, 18, 34], [204, 10, 60], [350, 50, 42], [220, 6, 74]];

  /* ===== 1区画を作る ===== */
  var ST = [0, 0, 0, false], PL = [0, 0, null];
  function build(cx, cz) {
    var x0 = cx * C, z0 = cz * C, near = Chiri.gather(x0 - 9, z0 - 9, x0 + C + 9, z0 + C + 17), i, j, k, x, z, home = Chiri.landAt(x0 + C / 2, z0 + C / 2);
    /* 高さ。まわりに少し広く（P ます）作ってから、真ん中だけ使う */
    var P = 16, B = 20, N = C * CELL + P * 2, H = N + B, lev = new Float32Array(N * H), top = new Float32Array(N * H * 4), wet = new Float32Array(N * H), rd = new Float32Array(N * H), ry = new Float32Array(N * H), pe = new Float32Array(N * H), kind = new Uint8Array(N * H), south = new Float32Array(N * H);
    for (j = 0; j < H; j++) for (i = 0; i < N; i++) {
      k = j * N + i; x = x0 + (i - P + 0.5) / CELL; z = z0 + (j - P + 0.5) / CELL; Chiri.road(near, x, z, ST); Chiri.plaza(near, x, z, PL); var w = Chiri.water(x, z), s = PL[2];
      wet[k] = w; rd[k] = ST[0]; ry[k] = ST[1]; pe[k] = PL[0]; var y = Chiri.level(x, z, w) * STEP;
      /* 広場のまわりは、奥（北）へ広めに平らにする。建物を置くため */
      var e = s ? Math.hypot((x - s.x) / (s.rx + 1), (z - s.z) / (z < s.z ? s.rz + 4.6 : s.rz + 0.6)) : 9;
      if (e < 1) { y = s.y; kind[k] = 1; } else {
        if (ST[0] < 0.9) { y = ST[1]; kind[k] = 2; }
        /* 手前（南）を高くすると、向こうの道や広場が隠れる。だから、手前は低くおさえる */
        else { var cap = 99; if (z > ST[2] && ST[0] < 8) cap = Math.floor(Math.max(0, ST[0] - 2) / 3.4) * STEP + Math.floor(ST[1] / STEP + 0.01) * STEP; if (s && z > s.z && e < 2.6) cap = Math.min(cap, s.y + Math.floor(Math.max(0, (e - 1) * 5 - 2) / 3.4) * STEP); y = Math.min(y, cap); }
      }
      if (kind[k] !== 1 && w > -0.9 && kind[k] !== 2) y = 0; lev[k] = y; south[k] = z > ST[2] ? ST[0] : 99;
    }
    /* 北側は、崖ではなく坂にする。手前の高い所の裏が、なだらかに下りる */
    for (i = 0; i < N; i++) { var h = lev[(H - 1) * N + i]; for (j = H - 1; j >= 0; j--) { k = j * N + i; var a, b; if (kind[k] || wet[k] > -1.2) { a = b = lev[k]; } else { b = Math.max(lev[k], h); a = Math.max(lev[k], h - 0.3); if (b - a < 0.01) a = b; } top[k * 4] = top[k * 4 + 1] = a; top[k * 4 + 2] = top[k * 4 + 3] = b; h = a; } }
    /* 道は坂にそって傾ける。四隅ごとに高さを決めるので、隣のますとつながる */
    for (j = 0; j < H; j++) for (i = 0; i < N; i++) { k = j * N + i; if (kind[k] !== 2) continue; var lo = 1e9, hi = -1e9; for (var c = 0; c < 4; c++) { x = x0 + (i - P + (c & 1)) / CELL; z = z0 + (j - P + (c >> 1)) / CELL; Chiri.road(near, x, z, ST); y = ST[1]; Chiri.plaza(near, x, z, PL); s = PL[2]; if (s) { e = Math.hypot((x - s.x) / (s.rx + 1), (z - s.z) / (z < s.z ? s.rz + 4.6 : s.rz + 0.6)); if (e < 1) y = s.y; } if (wet[k] > -0.4) y = Math.max(y, 0.16); top[k * 4 + c] = y; } }
    function cell(x, z) { return clamp(Math.floor((z - z0) * CELL) + P, 0, H - 1) * N + clamp(Math.floor((x - x0) * CELL) + P, 0, N - 1); }
    function height(x, z) { var k = cell(x, z) * 4, u = (x - x0) * CELL, v = (z - z0) * CELL; u -= Math.floor(u); v -= Math.floor(v); return (top[k] * (1 - u) + top[k + 1] * u) * (1 - v) + (top[k + 2] * (1 - u) + top[k + 3] * u) * v; }
    function flat(x, z, r) { var h = height(x, z); return Math.abs(height(x + r, z) - h) < 0.12 && Math.abs(height(x - r, z) - h) < 0.12 && Math.abs(height(x, z + r) - h) < 0.12 && Math.abs(height(x, z - r) - h) < 0.12; }
    /* 細かい地図。水と道。まわりに1ずつ広い */
    var FN = (C + 2) * FINE, FW = new Float32Array(FN * FN), FR = new Float32Array(FN * FN), FP = new Float32Array(FN * FN), FM = new Uint8Array(FN * FN);
    for (j = 0; j < FN; j++) for (i = 0; i < FN; i++) { k = j * FN + i; x = x0 - 1 + (i + 0.5) / FINE; z = z0 - 1 + (j + 0.5) / FINE; Chiri.road(near, x, z, ST); Chiri.plaza(near, x, z, PL); FR[k] = ST[0]; FM[k] = ST[3] ? 1 : 0; FP[k] = PL[0]; w = Chiri.water(x, z); if (PL[0] < 1.45) w = Math.min(w, (PL[0] - 1.16) * 6); FW[k] = w; }
    function fine(a, x, z) { var u = clamp((x - x0 + 1) * FINE - 0.5, 0, FN - 1.001), v = clamp((z - z0 + 1) * FINE - 0.5, 0, FN - 1.001), i = u | 0, j = v | 0, k = j * FN + i; u -= i; v -= j; return (a[k] * (1 - u) + a[k + 1] * u) * (1 - v) + (a[k + FN] * (1 - u) + a[k + FN + 1] * u) * v; }
    function dampen(x, z) { var w = Chiri.water(x, z); Chiri.plaza(near, x, z, PL); return PL[0] < 1.45 ? Math.min(w, (PL[0] - 1.16) * 6) : w; }

    /* ===== 置く物 ===== [名前, x, z, 種, 半分の幅, 半分の奥行き, 揺れ, 影, 高い物か, 立体か] */
    var items = [], kata = Katachi.begin(height);
    function mine(x, z) { return x >= x0 && x < x0 + C && z >= z0 && z < z0 + C; }
    function roomy(x, z, w, d) {      // 道・水・段差にかからないか
      for (var a = -1; a < 2; a++) for (var b = -1; b < 2; b++) { var X = x + a * w, Z = z + b * d; Chiri.road(near, X, Z, ST); if (ST[0] < 0.15 || dampen(X, Z) > -0.4 || Math.abs(height(X, Z) - height(x, z)) > 0.2) return false; } return true;
    }
    function solid(n, x, z, s, wide) { var m = kata.info(n); if (!m) return false; var w = Math.max(m[0], wide || 0.2), d = Math.max(m[1], 0.2); if (m[0] && !roomy(x, z, w, d)) return false; if (items.some(function (o) { return Math.abs(o[1] - x) < o[4] + w + 0.1 && Math.abs(o[2] - z) < o[5] + d + 0.1; })) return false; items.push([n, x, z, s, m[0], m[1], 0, m[0] > 0, m[2], true]); return true; }
    /* 道をふさぐ時は、左右へずらして置ける所を探す */
    function fit(n, x, z, s, wide) { for (var i = 0; i < 9; i++) if (solid(n, x + (i & 1 ? 1 : -1) * Math.ceil(i / 2) * 1.5, z, s, wide)) return true; return false; }
    near.sites.forEach(function (s) {
      var S = SCENE[s.land], r = function (n) { return far(s.i, s.j, 500 + n); }, zn = s.z - s.rz, l, n;
      if (s.kind === 'camp') { fit(S.camp[0], s.x - 0.4, zn - 0.6, s.i); if (S.camp[1]) fit(S.camp[1], s.x + 3.6, zn - 0.3, s.j); fit('fire', s.x + 0.6, s.z - 1.2, 1); fit('crates', s.x - 4.4, zn + 0.6, 3); }
      else if (s.kind === 'mark' || s.kind === 'lair') { l = s.kind === 'mark' ? S.marks[s.no] : S.lair; n = l.length; var big = l.map(function (o) { return kata.info(o) ? Math.max(kata.info(o)[0], 1.2) : 1; }), all = big.reduce(function (a, b) { return a + b * 2 + 0.7; }, 0), X = s.x - all / 2; l.forEach(function (o, q) { X += big[q] + 0.35; fit(o, X, zn - 1.3 - (q % 2) * 0.4, s.i + q, 0.5); X += big[q] + 0.35; }); if (s.kind === 'mark' && s.land === 3 && s.no === 0) for (n = 0; n < 5; n++) items.push(['toriiS', s.x + 6.2 + n * 0.1, s.z - 2.4 + n * 1.3, n, 0, 0, 0, false, 1, true]); }
      else if (s.kind === 'find') fit('chest', s.x, s.z - 1.6, 1);
      if (s.kind === 'hunt' || s.kind === 'find' || s.kind === 'lair') for (n = 0; n < 4; n++) if (r(n) < 0.72) fit(S.built[Math.floor(r(n + 10) * S.built.length)], s.x + (n - 1.5) * 4.6 + (r(n + 20) - 0.5) * 1.6, zn - 1.5 - r(n + 30) * 2.2, s.i * 31 + s.j * 7 + n);
      for (n = 0; n < 3; n++) if (r(n + 40) < 0.5) solid(S.rock[Math.floor(r(n + 50) * S.rock.length)] , s.x + (r(n + 60) < 0.5 ? -1 : 1) * (s.rx + 1.4 + r(n + 70)), s.z + (r(n + 80) - 0.5) * 6, n + s.i);
    });
    near.links.forEach(function (l) { if (!l.main) return; for (var n = 2; n < 9; n += 2) { if (far(l.a.i * 7 + n, l.a.j * 5 + l.e, 81) < 0.34) continue; var p = l.pts[n], q = l.pts[n + 1], dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz), side = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 1 : -1) : (n & 2 ? 1 : -1), X = p[0] + dz / L * (l.w + 0.85) * side, Z = p[1] - dx / L * (l.w + 0.85) * side, S = SCENE[Chiri.landAt(X, Z)]; solid(S.side[Math.floor(far(l.a.i + n, l.a.j, 82) * S.side.length)], X, Z, n + l.a.i); } });
    /* 木と茂みと岩。2 ごとのますに1つまで */
    var G = 2.1, m0 = Math.floor((x0 - 4) / G), m1 = Math.floor((x0 + C + 4) / G), q0 = Math.floor((z0 - 4) / G), q1 = Math.floor((z0 + C + 4) / G);
    for (j = q0; j <= q1; j++) for (i = m0; i <= m1; i++) {
      x = (i + 0.2 + far(i, j, 51) * 0.6) * G; z = (j + 0.2 + far(i, j, 52) * 0.6) * G; k = cell(x, z); Chiri.road(near, x, z, ST); Chiri.plaza(near, x, z, PL); if (ST[0] < 1.0 || PL[0] < 1.12 || dampen(x, z) > -0.7 || !flat(x, z, 0.6)) continue;
      var S = SCENE[Chiri.landAt(x, z)], u = far(i, j, 53), grove = noise(x / 17 + 5, z / 13 + 3), low = z > ST[2] && ST[0] < 9 || PL[2] && z > PL[2].z && PL[0] < 3, q = S.dense * (grove > 0.55 ? 2.0 : 0.5), v = far(i, j, 54), n;
      if (u < q && !low) { n = S.tree[Math.floor(v * S.tree.length)]; if (items.some(function (o) { return Math.abs(o[1] - x) < o[4] + 1.2 && Math.abs(o[2] - z) < o[5] + 1.0; })) continue; items.push([n, x, z, i * 13 + j, 0.45, 0.4, SWAY[n] === undefined ? 0.9 : SWAY[n], true, 1, false]); }
      else if (u > 0.90) { n = S.rock[Math.floor(v * S.rock.length)]; if (kata.info(n) && !(low && kata.info(n)[2])) solid(n, x, z, i * 7 + j); }
      else if (u > 0.80 - S.dense * 0.3) { n = S.bush[Math.floor(v * S.bush.length)]; if (kata.has(n)) solid(n, x, z, i + j); else if (!items.some(function (o) { return Math.abs(o[1] - x) < o[4] + 0.6 && Math.abs(o[2] - z) < o[5] + 0.5; })) items.push([n, x, z, i, 0.4, 0.35, SWAY[n] === undefined ? 0.4 : SWAY[n], true, 0, false]); }
    }

    /* ===== 歩ける所 ===== */
    var W = C * CELL, walk = new Uint8Array(W * W), tops = new Float32Array(W * W * 4);
    for (j = 0; j < W; j++) for (i = 0; i < W; i++) { k = (j + P) * N + i + P; for (c = 0; c < 4; c++) tops[(j * W + i) * 4 + c] = top[k * 4 + c]; walk[j * W + i] = kind[k] === 1 || rd[k] < 0.05 || wet[k] < -0.3 ? 1 : 0; }
    items.forEach(function (o) { if (!o[4]) return; for (var j = Math.floor((o[2] - o[5] - z0) * CELL); j <= (o[2] + o[5] - z0) * CELL; j++) for (var i = Math.floor((o[1] - o[4] - x0) * CELL); i <= (o[1] + o[4] - x0) * CELL; i++) if (i >= 0 && j >= 0 && i < W && j < W && rd[(j + P) * N + i + P] > -0.2) walk[j * W + i] = 0; });

    /* ===== 草と花 ===== */
    var cards = [], solids = [], airs = [], lamps = [];
    function light(x, z) { return [0, 0, 0, 0]; }
    function card(list, at, x, y, z, sway, self) { list.push([x - x0, y, z - z0, sway, at[2] / 2 / PPU, at[3] / PPU, 0, self || 0, at[0], at[1], at[0] + at[2], at[1] + at[3], x, z]); }
    var A = Keshiki.origin, T = 1 / Math.cos(28 * Math.PI / 180);
    items.forEach(function (o) {
      if (o[9] || !mine(o[1], o[2])) { if (o[9] && LEAVES[o[0]] && mine(o[1], o[2])) leaves(o); return; } var bk = book(Chiri.landAt(o[1], o[2])), at = bk[o[0]]; if (!at) return; var y = height(o[1], o[2]); card(cards, at, o[1], y, o[2], o[6]); if (o[7]) card(solids, at, o[1], y, o[2], o[6]); if (LEAVES[o[0]]) leaves(o);
    });
    function leaves(o) { var bk = book(Chiri.landAt(o[1], o[2])), y = height(o[1], o[2]); LEAVES[o[0]].forEach(function (l, i) { var at = bk[l[0]]; if (!at) return; var s = hash(Math.round(o[1] * 7), i + 3) > 0.5 && l[3] ? -1 : 1; card(cards, at, o[1] + l[1] * s, y + l[2] * T, o[2] + l[3], SWAY[l[0]] === undefined ? 0.8 : SWAY[l[0]]); if (l[0] === 'great') card(solids, at, o[1], y, o[2], 0.6); }); }
    var g = 0.62, a0 = Math.ceil(x0 / g), a1 = Math.ceil((x0 + C) / g), b0 = Math.ceil(z0 / g), b1 = Math.ceil((z0 + C) / g);
    for (j = b0; j < b1; j++) for (i = a0; i < a1; i++) {
      u = far(i, j, 61); if (u > 0.62) continue; x = (i + far(i, j, 62)) * g; z = (j + far(i, j, 63)) * g; if (!mine(x, z)) continue; var ro = fine(FR, x, z), pz = fine(FP, x, z), wa = fine(FW, x, z);
      if (wa > -0.5 && wa < 0.3) { S = SCENE[Chiri.landAt(x, z)]; if (u < 0.30 && ro > 0.8 && pz > 1.3 && (S.ground === 'grass' || S.ground === 'paddy') && noise(x / 3, z / 3) > 0.42) card(cards, book(home).reed, x, Math.max(height(x, z) - (wa > 0 ? 0.3 : 0), -0.3), z, 0.8); continue; }
      if (wa > 0 || ro < 0.12 || !flat(x, z, 0.25) || pz < 0.5) continue; var m = noise(x / 3.4 + 7, z / 2.6); S = SCENE[Chiri.landAt(x, z)]; var fl = noise(x / 6 + 60, z / 5 + 20) > 0.58; if (S.ground === 'paddy' && noise((x * 16) / 74, (z * 16) / 52 + 50) > 0.38 && pz > 1.2) continue;
      var many = S.ground === 'grass' || S.ground === 'hell' ? 1 : S.ground === 'plate' ? 0.4 : S.ground === 'paddy' || S.ground === 'candy' ? 0.6 : 0.16; if (pz < 1) many *= 0.3; if (items.some(function (o) { return o[9] && Math.abs(o[1] - x) < o[4] && z < o[2] + o[5] && z > o[2] - o[5] - 0.6; })) continue;
      if (fl && u < 0.62 * S.bloom * (pz < 1 ? 0.3 : 1)) n = S.flower[Math.floor((noise(x / 9 + 30, z / 7) * 1.4 + far(i, j, 64) * 0.4) * S.flower.length) % S.flower.length]; else if (u < (m > 0.40 ? 0.5 : 0.1) * many) n = S.tuft[Math.floor(far(i, j, 65) * S.tuft.length)]; else continue;
      var at = book(Chiri.landAt(x, z))[n]; if (at) card(cards, at, x, height(x, z), z, SWAY[n] === undefined ? 0.35 : SWAY[n]);
    }
    if (home === 0 || home === 3) for (i = 0; i < 3; i++) { x = x0 + far(cx * 3 + i, cz, 71) * C; z = z0 + far(cx * 3 + i, cz, 72) * C; if (noise(x / 17 + 5, z / 13 + 3) < 0.5) continue; y = height(x, z); w = 1.0 + far(cx + i, cz, 73) * 0.7; quad(airs, [x - w - 3.6 - x0, y + 8, z - z0, 0, 0, 0.34], [x + w * 0.6 - 3.6 - x0, y + 8, z - z0, 1, 0, 0.34], [x - w - x0, y, z - z0, 0, 1, 0.34], [x + w - x0, y, z - z0, 1, 1, 0.34]); }
    function steam(x, z, w, h) { for (var i = 0; i < 3; i++) { var y = height(x, z), q = z - z0 + 0.3 * i - 0.2, X = x - x0 + (i - 1) * w * 0.4; quad(airs, [X - w, y + h, q, 0, 0, 1], [X + w, y + h, q, 1, 0, 1], [X - w, y, q, 0, 1, 1], [X + w, y, q, 1, 1, 1]); } }

    /* ===== 立体 ===== */
    var rigid = { low: [], high: [] };
    /* 地方の境目では、建物の持ち主の地方と、立っている所の地方が違うことがある。その時は、持ち主の模様で作る */
    function build3(o, land) { try { return kata.make(o[0], o[1], o[2], o[3], book(land)); } catch (e) { var w = owner(o[0]); try { return w < 0 ? null : kata.make(o[0], o[1], o[2], o[3], book(w)); } catch (x) { return null; } } }
    items.forEach(function (o) {
      if (!o[9] || !mine(o[1], o[2])) return; var land = Chiri.landAt(o[1], o[2]), v = build3(o, land), m = kata.info(o[0]); if (!v) return; for (var i = 0; i < v.length; i += 6) { v[i] -= x0; v[i + 2] -= z0; } rigid[o[8] ? 'high' : 'low'].push([o[2] - z0, v]);
      if (m[4]) lamps.push([o[1] + m[4][0], height(o[1], o[2]) + m[4][1] * T, o[2] + m[4][2], land === 8 ? 2 : land === 5 || land === 9 || land === 10 ? 1 : 0]); if (o[0] === 'spa') steam(o[1], o[2] + 0.4, 2, 3.4); if (o[0] === 'vent' || o[0] === 'forge') steam(o[1], o[2] + 0.3, 1.2, 3);
    });
    function stack(l) { l.sort(function (a, b) { return a[0] - b[0]; }); var n = 0, from = [0]; l.forEach(function (q) { n += q[1].length; from.push(n / 6); }); var out = new Float32Array(n), p = 0; l.forEach(function (q) { out.set(q[1], p); p += q[1].length; }); return { list: out, z: l.map(function (q) { return q[0]; }), from: from }; }
    var lowS = stack(rigid.low), highS = stack(rigid.high);

    /* ===== 光の地図 ===== [昼の日なた, 夕の日なた, 夜の月明かり, まわりの明るさ] */
    var LN = FN, lm = new Uint8Array(LN * LN * 4), HH = new Float32Array(LN * LN);
    var shades = DIRS.map(function () { return new Float32Array(LN * LN); });
    items.forEach(function (o) { var r = o[0] === 'trunk' ? 5 : o[9] ? 0 : o[8] ? 2.1 : 0; if (!r || SWAY[o[0]] === 0) return; DIRS.forEach(function (d, t) { var X = o[1] + d[0] * 2.4, Z = o[2] + d[1] * 2.4; for (var j = Math.max(0, Math.floor((Z - r - z0 + 1) * FINE)); j < Math.min(LN, (Z + r - z0 + 1) * FINE); j++) for (var i = Math.max(0, Math.floor((X - r - x0 + 1) * FINE)); i < Math.min(LN, (X + r - x0 + 1) * FINE); i++) { var q = Math.hypot(x0 - 1 + (i + 0.5) / FINE - X, (z0 - 1 + (j + 0.5) / FINE - Z) * 1.25) / r; if (q < 1) shades[t][j * LN + i] += (1 - q * q) * 0.62; } }); });
    /* 立体の影。箱とみなして、影の向きへずらした四角を暗くする */
    var casts = items.filter(function (o) { return o[9] && o[4] > 0.5; }).map(function (o) { return [o[1], o[2], o[4], o[5], o[8] ? 3.2 : 1.0]; });
    function hAt(x, z) { return top[cell(x, z) * 4]; }
    var peak = -1e9; for (k = 0; k < N * H; k++) if (top[k * 4] > peak) peak = top[k * 4];
    for (j = 0; j < LN; j++) for (i = 0; i < LN; i++) {
      k = j * LN + i; x = x0 - 1 + (i + 0.5) / FINE; z = z0 - 1 + (j + 0.5) / FINE; h = height(x, z); var ao = 0;
      for (var t = 0; t < 3; t++) {
        var d = DIRS[t], L = Math.hypot(d[0], d[1]), ux = d[0] / L, uz = d[1] / L, sun = 1; for (var st = 0.35; st < 6; st += 0.35) { var up = st / L; if (peak - h - up <= -0.2) break; var dd = hAt(x - ux * st, z - uz * st) - h - up; if (dd > 0) { sun = 0; break; } if (dd > -0.2) sun = Math.min(sun, -dd / 0.2); if (up > 4) break; }
        for (var ci = 0; ci < casts.length && sun > 0; ci++) { var o = casts[ci]; if (Math.abs(x - o[0]) > o[2] + o[4] * 1.3 || Math.abs(z - o[1]) > o[3] + 0.1 + o[4] * 0.5) continue; for (var f = 0; f <= 1; f += 0.34) { var ox = x - o[0] - d[0] * o[4] * f, oz = z - o[1] - d[1] * o[4] * f; if (Math.abs(ox) < o[2] * 0.95 && Math.abs(oz) < o[3] * 0.9 + 0.1) { sun = 0; break; } } }
        var leaf = Math.min(0.92, shades[t][k]); if (leaf > 0) { var gap = noise(x / 1.15 + 9, z / 0.95) * 0.65 + noise(x / 0.5, z / 0.42 + 31) * 0.35; leaf *= 1 - smooth((gap - 0.56) / 0.10) * 0.85; } lm[k * 4 + t] = 255 * sun * (1 - leaf);
      }
      ao = clamp(hAt(x + 0.5, z) - h, 0, 1.6) + clamp(hAt(x - 0.5, z) - h, 0, 1.6) + clamp(hAt(x, z - 0.5) - h, 0, 1.6) * 1.6 + clamp(hAt(x, z - 1.1) - h, 0, 1.6) + clamp(hAt(x + 0.9, z) - h, 0, 1.6) * 0.6 + clamp(hAt(x - 0.9, z) - h, 0, 1.6) * 0.6; lm[k * 4 + 3] = 255 * (1 - Math.min(0.42, ao * 0.085)) * (1 - Math.min(0.30, shades[0][k] * 0.22));
    }
    function lit(x, z) { var i = clamp(Math.floor((x - x0 + 1) * FINE), 0, LN - 1), j = clamp(Math.floor((z - z0 + 1.2) * FINE), 0, LN - 1), k = (j * LN + i) * 4; return [lm[k] / 255, lm[k + 1] / 255, lm[k + 2] / 255, lm[k + 3] / 255]; }
    function table(l) { l.sort(function (a, b) { return a[2] - b[2]; }); var out = new Float32Array(l.length * 16); l.forEach(function (c, i) { var q = lit(c[12], c[13]); if (c[5] > 2) q = [0.62 + q[0] * 0.38, 0.62 + q[1] * 0.38, 0.62 + q[2] * 0.38, 1]; out.set([c[0], c[1], c[2], c[3], c[4], c[5], c[6], c[7], c[8], c[9], c[10], c[11], q[0], q[1], q[2], q[3]], i * 16); }); return out; }
    var shore = new Uint8Array(FN * FN); for (i = 0; i < shore.length; i++) shore[i] = clamp((FW[i] + 1) / 4 * 255, 0, 255);

    /* ===== 地面の絵 ===== */
    var PX = C * PPU, soil = new Uint8ClampedArray(PX * PX * 4), wx0 = x0 * PPU, wz0 = z0 * PPU, one = true, any = false;
    for (i = 0; i < 5 && one; i++) for (j = 0; j < 5; j++) { var q3 = Chiri.mixAt(x0 + i * C / 4, z0 + j * C / 4); if (q3[2] > 0 || q3[0] !== home) { one = false; break; } }
    for (var py = 0; py < PX; py++) {
      z = z0 + (py + 0.5) / PPU; var Y = wz0 + py, lnd = home, fv = (z - z0 + 1) * FINE - 0.5, fj = fv | 0; fv -= fj;
      for (var px = 0; px < PX; px++) {
        x = x0 + (px + 0.5) / PPU; var X = wx0 + px, ci2 = (py >> 3) + P, ck = (ci2 * N + (px >> 3) + P) * 4, hh = top[ck], fu = (x - x0 + 1) * FINE - 0.5, fi = fu | 0, fk = fj * FN + fi, qq = (py * PX + px) * 4; fu -= fi; var f0 = (1 - fu) * (1 - fv), f1 = fu * (1 - fv), f2 = (1 - fu) * fv, f3 = fu * fv, wv = FW[fk] * f0 + FW[fk + 1] * f1 + FW[fk + FN] * f2 + FW[fk + FN + 1] * f3; ro = FR[fk] * f0 + FR[fk + 1] * f1 + FR[fk + FN] * f2 + FR[fk + FN + 1] * f3;
        var br = ro < 0.05 && wet[ck >> 2] > -0.5 && kind[ck >> 2] === 2; if (wv > 0 && !br && kind[ck >> 2] !== 1) { soil[qq + 3] = 0; any = true; continue; }
        if (!one && !(px & 1)) lnd = Chiri.landAt(x + (noise(X / 22 + 70, Y / 17) - 0.5) * 5 + (hash(X >> 1, Y >> 1) - 0.5) * 0.5, z + (noise(X / 19, Y / 21 + 33) - 0.5) * 3);
        S = SCENE[lnd]; var n1 = noise(X / 11, Y / 8) * 0.62 + noise(X / 4 + 90, Y / 3) * 0.38, bg = noise(X / 74, Y / 52 + 50) + (n1 - 0.5) * 0.18, eg = (noise(X / 5 + 31, Y / 4 + 7) - 0.5) * 0.8, hard = S.road === 'asphalt' || S.road === 'wetroad' || S.road === 'deck' || S.road === 'plank' || S.road === 'biscuit', rr = ro + (hard ? eg * 0.12 : eg), col = null, pp = FP[fk] * f0 + FP[fk + 1] * f1 + FP[fk + FN] * f2 + FP[fk + FN + 1] * f3 + eg * 0.12, warm = false;
        if (br) { var bw = BRIDGE[lnd]; col = planks(bw, Y, X, n1); if (ro > -0.16) col = ramp(bw)[ro > -0.08 ? 1 : 4]; }
        else if (rr < 0 && FM[(Math.min(FN - 1, (py >> 2) + 4)) * FN + Math.min(FN - 1, (px >> 2) + 4)]) col = WAY[S.road](X, Y, n1, ro);
        else if (pp < 1) col = YARD[S.plaza](S, X, Y, n1, pp);
        if (!col && rr < -0.25 + (n1 - 0.5) * 0.9) { col = WAY[S.road === 'plank' ? 'track' : S.road === 'asphalt' ? 'dirt' : S.road === 'deck' ? 'deck' : S.road](X, Y, n1, ro - 9); }
        if (!col && wv > -0.62 + eg * 0.5) { var rm = ramp(S.rim); col = wv > -0.16 ? mix(rm[3], rm[2], 0.5) : n1 > 0.62 ? mix(rm[3], rm[4], 0.4) : rm[3]; }
        if (!col) { col = OPEN[S.ground](S, X, Y, n1, bg); if (rr < 0.16 && S.ground !== 'lava') col = mix(col, [40, 40, 44], 0.12); }
        warm = col === HOT;
        /* 崖の下は暗く、崖の上の縁は明るく */
        var cu = (px & 7) / 8, cv = (py & 7) / 8, sh = 0, NN = N * 4; if (top[ck - NN + 2] - hh > 0.3) sh = 0.42 * (1 - cv * 0.6); else if (top[ck - NN * 2 + 2] - hh > 0.3) sh = 0.17 * (1 - cv); if (top[ck - 3] - hh > 0.3) sh = Math.max(sh, 0.36 * (1 - cu)); if (top[ck + 4] - hh > 0.3) sh = Math.max(sh, 0.2 * cu); var lip = top[ck + 2] - top[ck + NN] > 0.3 && cv > 0.7 ? 0.18 : 0; if (S.cap && lip) lip = 0.6;
        soil[qq] = col[0] * (1 - sh) + (250 - col[0]) * lip; soil[qq + 1] = col[1] * (1 - sh) + (250 - col[1]) * lip; soil[qq + 2] = col[2] * (1 - sh) + (250 - col[2]) * lip; soil[qq + 3] = warm ? 190 : 255;
      }
    }

    /* ===== 三角形 ===== */
    var land = [], walls = [], pond = [];
    function quad(l, a, b, c, d) { for (var i = 0; i < 6; i++) { var v = i === 0 ? a : i === 1 || i === 4 ? b : i === 5 ? d : c; l.push(v[0], v[1], v[2], v[3], v[4], v[5]); } }
    for (j = 0; j < W; j++) for (i = 0; i < W;) {
      k = ((j + P) * N + i + P) * 4; a = top[k]; b = top[k + 2]; var level = top[k + 1] === a && top[k + 3] === b, en = i + 1; if (level) while (en < W) { var kk = ((j + P) * N + en + P) * 4; if (top[kk] !== a || top[kk + 1] !== a || top[kk + 2] !== b || top[kk + 3] !== b) break; en++; }
      var X0 = i / CELL, X1 = en / CELL, Z0 = j / CELL, Z1 = (j + 1) / CELL, o1 = level ? a : top[k + 1], o3 = level ? b : top[k + 3]; quad(land, [X0, a, Z0, X0 * PPU, Z0 * PPU, 1], [X1, o1, Z0, X1 * PPU, Z0 * PPU, 1], [X0, b, Z1, X0 * PPU, Z1 * PPU, 1], [X1, o3, Z1, X1 * PPU, Z1 * PPU, 1]); i = en;
    }
    var CL = SCENE.map(function (s, n) { return n; });
    function wall(ax, az, bx, bz, t0, t1, d0, d1, l) { var r = Chiri.landAt(x0 + ax, z0 + az), u0 = mod((x0 + ax + z0 + az) * PPU, 256), u1 = u0 + Math.hypot(bx - ax, bz - az) * PPU, v = r * 128 + 0.5, dark = Math.max(0.52, 1 - (t0 - d0) * 0.17) * l, m = 126 / PPU; if (t0 - d0 > m) d0 = t0 - m; if (t1 - d1 > m) d1 = t1 - m; quad(walls, [ax, t0, az, u0, v, l], [bx, t1, bz, u1, v, l], [ax, d0, az, u0, v + (t0 - d0) * PPU, dark], [bx, d1, bz, u1, v + (t1 - d1) * PPU, dark]); }
    for (j = 0; j < W; j++) for (i = 0; i < W; i++) {
      k = ((j + P) * N + i + P) * 4; var sx = i / CELL, sz = j / CELL, ss = 1 / CELL, KN = k + N * 4, KE = k + 4, KW = k - 4; if (top[k] < 0.3 && kind[k >> 2] === 2 && wet[k >> 2] > -0.5 && rd[k >> 2] > 0.05) continue;
      if (top[k + 2] - top[KN] > 0.02 || top[k + 3] - top[KN + 1] > 0.02) wall(sx, sz + ss, sx + ss, sz + ss, top[k + 2], top[k + 3], Math.min(top[k + 2], top[KN]), Math.min(top[k + 3], top[KN + 1]), 0.96);
      if (top[k + 1] - top[KE] > 0.02 || top[k + 3] - top[KE + 2] > 0.02) wall(sx + ss, sz, sx + ss, sz + ss, top[k + 1], top[k + 3], Math.min(top[k + 1], top[KE]), Math.min(top[k + 3], top[KE + 2]), 0.46);
      if (top[k] - top[KW + 1] > 0.02 || top[k + 2] - top[KW + 3] > 0.02) wall(sx, sz, sx, sz + ss, top[k], top[k + 2], Math.min(top[k], top[KW + 1]), Math.min(top[k + 2], top[KW + 3]), 0.99);
    }
    if (any) { var tint = function (x, z) { var m = Chiri.mixAt(x, z); return mix(WATERS[m[0]], WATERS[m[1]], m[2]); }; for (j = 0; j < 4; j++) for (i = 0; i < 4; i++) { var v4 = []; for (c = 0; c < 4; c++) { x = (i + (c & 1)) * 8; z = (j + (c >> 1)) * 8; var tt = tint(x0 + x, z0 + z); v4.push([x, Chiri.WATER, z, tt[0], tt[1], tt[2]]); } quad(pond, v4[0], v4[1], v4[2], v4[3]); } }
    var res = { cx: cx, cz: cz, land: home, top: tops, walk: walk, soil: soil, light: lm, shore: shore, ground: new Float32Array(land), walls: new Float32Array(walls), pond: new Float32Array(pond), cards: table(cards), solids: table(solids), low: lowS, high: highS, airs: new Float32Array(airs), lamps: lamps, span: LN };
    return res;
  }
  /* 崖の面。地方ごとに 256×128。横につながる */
  function cliffs() {
    var W = 256, out = new Uint8Array(W * 128 * 12 * 4); SCENE.forEach(function (S, n) {
      var R = ramp(S.cc), R2 = ramp([S.cc[0] - 10 < 0 ? S.cc[0] + 350 : S.cc[0] - 10, S.cc[1] + 5, S.cc[2] * 0.86]), G = S.cap ? ramp([210, 8, 92]) : n === 0 || n === 1 || n === 3 ? ramp([92, 42, 48]) : null, pts = [], bin = {}, x, y;
      for (var j = 0; j < 14; j++) for (var i = 0; i < 18; i++) { var p = [(i + (j & 1) * 0.5 + hash(i, j + 50) * 0.75) * 256 / 18 % 256, (j - 0.5 + hash(i + 30, j) * 0.7) * 10.4, 0.8 + hash(i, j + 90) * 0.5, hash(i + 9, j + 9)]; pts.push(p); }
      pts.forEach(function (p) { for (var a = -2; a < 3; a++) for (var b = -2; b < 3; b++) { var q = ((Math.floor(p[0] / 16) + a + 16) % 16) + ',' + (Math.floor(p[1] / 16) + b); (bin[q] = bin[q] || []).push(p); } });
      for (y = 0; y < 128; y++) for (x = 0; x < W; x++) {
        var c, a, b, p2, f, r, u;
        if (S.cliff === 'rock') {
          a = b = 1e9; p2 = null; (bin[(x >> 4) + ',' + (y >> 4)] || pts).forEach(function (q) { var dx = Math.abs(x - q[0]); if (dx > 128) dx = 256 - dx; var d = Math.sqrt(dx * dx * 0.67 + (y - q[1]) * (y - q[1]) * 1.25) / q[2]; if (d < a) { b = a; a = d; p2 = q; } else if (d < b) b = d; });
          var ex = x - p2[0]; if (ex > 128) ex -= 256; if (ex < -128) ex += 256; var lt = -ex * 0.5 - (y - p2[1]) * 0.85, gp = b - a, Q = p2[3] > 0.62 ? R2 : R; c = gp < 1 ? Q[0] : gp < 2 ? (lt > 1 ? Q[3] : Q[1]) : G && noise(x / 10 + 70, y / 8) > 0.70 && lt > 0 ? (lt > 4 ? G[4] : G[3]) : lt > 4.4 ? Q[5] : lt > 1.8 ? Q[4] : lt > -2.4 ? mix(Q[3], Q[4], p2[3] * 0.4) : lt > -5 ? Q[2] : Q[1]; if (n === 8 && gp < 1 && noise(x / 20, y / 16) > 0.6) c = [220, 96, 40];
        } else if (S.cliff === 'strata') { f = Math.floor((y + noise(x / 32, 3) * 9) / 9); c = mix(R[3], R[hash(f, 5) > 0.5 ? 4 : 2], 0.7); if (Math.floor(y + noise(x / 32, 3) * 9) % 9 === 0) c = R[1]; if (noise(x / 5, y / 3) > 0.72) c = R[2]; }
        else if (S.cliff === 'cake') { c = y < 12 + Math.sin(x / 256 * 6.283 * 9) * 4 ? [252, 244, 236] : y % 34 < 5 ? [246, 158, 172] : noise(x / 4, y / 4) > 0.7 ? R[2] : R[3]; }
        else { var bh = S.cliff === 'metal' ? 24 : 10, bwid = S.cliff === 'metal' ? 32 : 16; r = Math.floor(y / bh); u = (x + (r & 1) * (S.cliff === 'metal' ? 0 : 8)) % bwid; f = hash(Math.floor(((x + (r & 1) * 8) % 256) / bwid), r + 60 + n); c = y % bh === 0 || u === 0 ? R[1] : y % bh === 1 || u === 1 ? mix(R[3], R[4], 0.7) : y % bh === bh - 1 || u === bwid - 1 ? R[2] : mix(R[3], R[2], f * 0.6); if (G && noise(x / 9, y / 7 + 33) > 0.72) c = G[3]; }
        var q4 = ((n * 128 + y) * W + x) * 4; out[q4] = c[0]; out[q4 + 1] = c[1]; out[q4 + 2] = c[2]; out[q4 + 3] = 255;
      }
    }); return out;
  }
  return { build: build, cliffs: cliffs, page: page, SCENE: SCENE };
})();
/* 地図の1枚（64×64点）。1点は u の広さ。色は地方の地面の色から取り、水と段の影だけを足す */
var SEA = { 7: [330, 34, 84], 8: [16, 82, 82], 10: [232, 42, 40], 5: [200, 40, 34], 3: [178, 44, 52], 4: [200, 34, 72] };
function chart(tx, ty, u) {
  var N = 64, d = new Uint8ClampedArray(N * N * 4), up = new Int8Array(N), x, y; function hsv(c, k) { var h = c[0] / 60, s = c[1] / 100, v = Math.min(1, c[2] / 100 * k); function g(n) { var a = (n + h) % 6; return v * (1 - s * Math.max(0, Math.min(a, 4 - a, 1))); } return [g(5) * 255, g(3) * 255, g(1) * 255]; }
  for (x = 0; x < N; x++) up[x] = -1;
  for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
    var X = (tx * N + x + 0.5) * u, Z = (ty * N + y + 0.5) * u, m = Chiri.mixAt(X, Z), land = m[2] > 0 && K.hash(x * 7 + tx, y * 13 + ty) < m[2] ? m[1] : m[0], S = Tsuchi.SCENE[land], w = Chiri.water(X, Z), c, l = 0, r = K.hash(x + tx * 64, y + ty * 64);
    if (w > 0) { c = hsv(SEA[land] || [198, 56, 54], w < 1.2 ? 1.18 : 1); up[x] = 0; } else { l = Chiri.level(X, Z, w); c = hsv(r < 0.5 ? S.a : S.b, 0.84 + l * 0.06 + r * 0.05); if (S.dense > 0.2 && r > 0.86) c = [c[0] * 0.72, c[1] * 0.78, c[2] * 0.72]; if (up[x] > l) c = [c[0] * 0.62, c[1] * 0.62, c[2] * 0.64]; if (w > -1) c = [c[0] * 0.8, c[1] * 0.8, c[2] * 0.8]; up[x] = l; }
    var k = (y * N + x) * 4; d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = 255;
  } return d;
}
onmessage = function (e) {
  var q = e.data; if (q.map) { var mp = chart(q.map[0], q.map[1], q.map[2]); postMessage({ map: q.map, data: mp.buffer }, [mp.buffer]); return; }
  if (q.cliffs) { var c = Tsuchi.cliffs(); postMessage({ cliffs: c.buffer }, [c.buffer]); return; } if (q.page !== undefined) { Tsuchi.page(q.page); return; }
  var t = performance.now(), r = Tsuchi.build(q.ask[0], q.ask[1]); r.ms = performance.now() - t; r.id = q.id;
  postMessage({ chunk: r }, [r.top.buffer, r.walk.buffer, r.soil.buffer, r.light.buffer, r.shore.buffer, r.ground.buffer, r.walls.buffer, r.pond.buffer, r.cards.buffer, r.solids.buffer, r.low.list.buffer, r.high.list.buffer, r.airs.buffer]);
};
