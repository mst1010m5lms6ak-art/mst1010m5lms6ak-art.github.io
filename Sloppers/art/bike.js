/* 乗り物。hero.js の骨組みへ mount として渡す。乗り手の腕と武器の動きは、歩く冒険者とまったく同じものを使う。
   左下向きの斜め。前輪が手前（下）、後輪が奥（2段上）。車輪は縦長の楕円で、左に接地面の厚みを見せる。
   車輪の高さ15、軸の間31。腰は車輪の上端より少し上。原点は歩く冒険者と同じ足もとの地面。 */
(function (G) {
  'use strict';
  const SL = G.SL, R = Math.round, PI = Math.PI, K = SL.key('moto'), FX = -17, FY = -7.6, RX = 14, RY = -9.6, WX = 5.8, WY = 7.6;
  /* 車輪。spin で輻が回る。band は側面の輪の色 */
  function wheel(cx, cy, spin, band) {
    const L = []; for (let y = -8; y < 8; y++) for (let x = -9; x < 7; x++) {
      const u = x + 0.5, v = y + 0.5, e = Math.hypot(u / WX, v / WY), t = Math.hypot((u + 2.2) / WX, v / WY); let c = null;
      if (e <= 1) { const a = Math.atan2(v / WY, u / WX); if (e > 0.78) c = u + v < -5 ? 'b' : 'a'; else if (e > 0.56) c = band && e > 0.62 ? band : u + v < 0 ? 'h' : 'g'; else if (e < 0.2) c = 'W'; else { const q = ((a + spin) / (PI / 2.5) % 1 + 1) % 1; c = q < 0.34 ? (v < 0 ? 'h' : 'g') : 'K'; } }
      else if (t <= 1) c = ((y + R(spin * 4)) % 3 + 3) % 3 === 0 ? 'K' : v < -1 ? 'b' : 'a';
      if (c) L.push([R(cx) + x, R(cy) + y, c]);
    }
    return L;
  }
  const map = (rows, x, y) => { const L = []; rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] !== '.') L.push([x + i, y + j, r[i]]); }); return L; };
  /* 太さ2の棒。左を明るくする */
  const rod = (x0, y0, x1, y1, a, b) => { const L = [], n = Math.abs(y1 - y0); for (let i = 0; i <= n; i++) { const x = R(x0 + (x1 - x0) * i / n), y = R(y0 + (y1 - y0) * i / n); L.push([x, y, a], [x + 1, y, b]); } return L; };

  /* 部品の付き方。fork は上端だけ、wing（泥よけ）は車輪と一緒、box は荷箱。ほかは車体と一緒にばねで沈む */
  const flag = (k, L) => { L.k = k; return L; };
  const cruiser = {
    seat: 9, lean: -0.1, grip: [-5.6, -20.4], far: [-13, -21.6],
    parts: spin => [wheel(RX, RY, spin), wheel(FX, FY, spin),
      map(['...srrq..............................', '.sWssrrrq............................', '.sWsrrrrrq.....bbbbb.................', '.ssrrrrrrq.bbbbbaaaabb......sss......', '.srrrrrrrqbbaaaaaaaaaab..ssWWssrr....', '.qrrrrrqqaaaaaaaaaaaaaKssWssrrrrrr...', '..qqqqqggKKaaaaaaaaaKKsrrrrrrrrrrrryy', '..hWhggWhhhggKaaaaKKqrrrrqqqqrrrrrqro', '..gggKKggggKKhhgKKK.qqqqKKKKKKqqqqq..', '..hWhhgKhWhhgKWhgg..qqK........KKq...', '..ggggKKggggKhggg...KK...............', '..hWhhgKhWhhgKhWgg...................', '...gggKKgggKKKggK....................', '.ghhKhhgggggghhhgg...................', '..ghWWWhhhhhhhhhhhhhhhhWWWWhhhg......', '...ggghhhhhhhhhhhggggghhhhhhhggK.....', '......KKggggggK......KKKgggggK.......'], -13, -21),
      flag('fork', rod(-12, -21, FX - 1, -8, 'W', 'g')), flag('wing', map(['...rrss.', '.rrrrrrs', 'rrq...qr'], -22, -18)), map(['.hhh.', 'hyyWg', 'hyWWg', 'hyyyg', '.ggg.'], -18, -22), map(['.........bba', '......hhWabb', 'hh.hhWg.....', '.gWWg.......'], -14, -24)]
  };
  const cub = {
    seat: 9, lean: -0.06, grip: [-5.4, -20.2], far: [-12.6, -21],
    parts: spin => [wheel(RX, RY, spin, 'W'), wheel(FX, FY, spin, 'W'),
      flag('box', map(['..............................', '..............................', '..............................', '...WWWWWWWWWWw................', '..WWWWWWWWWWwwv...............', '..WoooooooooovV...............'.replace('V', 'v'), '..WWWWWWWWWWwwv...............', '..WWooWWooWWwwv...............', '..WWooWWooWWwwv...............', '..WWWWWWWWWWwwv...............', '..wwwwwwwwwwvvv...............', '...ggghggghggK................'], 9, -31)),
      map(['.lln................................', '.WlnK...............................', '.WllnK.........bbbbbb...............', '..llnK.......bbaaaaaabb.............', '..WlnK.......KnnnnnnnnKKnlll........', '..WllnK.....KnlWWllllnnnnWllln......', '...llnK....KnllnnnnnnnnnnnnnnnnK....', '...WllnK..KnllnnnnmmmmmmnnnnnnnnryyK', '...nllllnnlllnnmmKgKKg.KmmmmmmnnroK.', '....nnnnnnnnnmmKghWhgK.....KKKmmK...', '.....mmmmmmmmKghhhhhhg..............', '......KKKKKKKgWhggghgg..............', '.........gghhhhhKghgg...............', '........ghhWWWWhhhhhhhhhhhhWWhg.....', '.........gggggghhhhhhhhhhhhhhhg.....', '..............KKKKKKgggggggggK......'], -13, -20),
      flag('fork', rod(-13, -19, FX - 1, -8, 'h', 'g')), flag('wing', map(['...lWll.', '.lllnnnn', 'nnn...mm'], -22, -18)), map(['.lWln.', 'lhhhln', 'hyyWhn', 'hyWWhm', '.hhhm.'], -18, -23), map(['........bba', '.....hhWabb', 'hhhhWg.....'], -14, -23)]
  };
  /* 描く。w は前輪の浮き（加速すると持ち上がる）、b は機関の震え */
  const sag = (o, x) => R(o.sf + (o.sr - o.sf) * Math.max(-0.1, Math.min(1.1, (x - FX) / 31)));
  const draw = (B, f, spin, w, b, o) => { const s = Object.assign({ sr: 0, box: 0 }, o && o.p, { sf: o && o.p && o.p.sf2 || 0 }), at = x => R(w * Math.max(0, RX - x) / 31), low = (L, i, q) => i < 2 || L.k === 'wing' ? 0 : L.k === 'fork' ? R((sag(s, -12) + b) * Math.max(0, (-8 - q[1]) / 13)) : L.k === 'box' ? sag(s, 16) + b - s.box : sag(s, q[0]) + b; B.parts(spin).forEach((L, i) => f.dots(L.map(q => { const p = f.pt(q[0], q[1] + low(L, i, q) - at(i === 0 ? RX : i === 1 ? FX : q[0])); return [R(p[0]), R(p[1]), K[q[2]]]; }).filter(q => q[2]), 1)); };
  /* 動き。車輪は進んだ分だけ回る。ばねの沈みは勢いから解き、頭と荷箱は二コマ遅れて付いてくる */
  function motion(L, a) {
    if (a === 'walk' || a === 'run') return L.map((q, i) => { const n = L.length, e = (j, m) => (((i - j) % m + m) % m < 1 ? 1 : 0), run = a === 'run'; return { d: q.d, p: Object.assign({}, q.p, { rev: 0, sf2: run ? e(1, 4) : e(2, 8), sr: run ? e(3, 4) : e(4, 8), box: run ? e(0, 4) : e(6, 8), hy: run ? e(2, 4) : 0, lean: q.p.lean - (run ? 0.06 : 0) }) }; });
    if (a === 'idle') return L.map((q, i) => ({ d: q.d, p: Object.assign({}, q.p, { spin: 0 }) }));
    const m = SL.momentum(L, a), up = q => (q.p.rear || 0) > 1, back = a === 'back'; let spin = 0;
    return L.map((q, i) => { const s = m[i], o = m[Math.max(0, i - 2)], seat = z => z.f * 0.35 + z.r * 0.65, late = seat(o) - seat(s); if (i) spin += Math.abs(s.d - m[i - 1].d) < 0.05 ? 0 : (s.d - m[i - 1].d) / 7.6; if (a === 'attack_kick') spin = q.p.spin;
      return { d: q.d, p: Object.assign({}, q.p, { spin: back ? q.p.spin : spin, sf2: up(q) ? Math.min(0, s.f) : s.f, sr: up(q) ? Math.max(1.6, s.r) : s.r, box: Math.max(0, Math.min(2, -late * 0.9)), hy: (q.p.hy || 0) + Math.max(-1, Math.min(1, late * 0.5)), lean: q.p.lean + Math.max(-0.07, Math.min(0.09, -s.a / 26000)) }) }; });
  }
  SL.bikes = { cruiser, cub }; for (const k in SL.bikes) { const B = SL.bikes[k]; B.draw = (f, spin, w, b, o) => draw(B, f, spin, w, b, o); B.motion = motion; B.sink = p => sag({ sf: p.sf2 || 0, sr: p.sr || 0 }, 3); B.hand = p => sag({ sf: p.sf2 || 0, sr: p.sr || 0 }, -8); B.rise = w => R(w * RX / 31); }
})(typeof window !== 'undefined' ? window : globalThis);
