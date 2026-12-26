/* 操作画面の絵。琺瑯の板、印、装備の絵、地図。すべてここで一点ずつ描き、画像の住所(blob)にして css へ渡す */
(function () {
  'use strict';
  const SL = window.SL, D = SL.D, I = SL.I = {}, floor = Math.floor, h2 = SL.land.h2;
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const paint = (w, h, fn) => { const c = sheet(w, h), x = c.getContext('2d'), im = x.createImageData(w, h); for (let j = 0, i = 0; j < h; j++) for (let k = 0; k < w; k++, i += 4) { const q = fn(k, j); if (q) { im.data[i] = q[0]; im.data[i + 1] = q[1]; im.data[i + 2] = q[2]; im.data[i + 3] = q[3] === undefined ? 255 : q[3]; } } x.putImageData(im, 0, 0); return c; };
  const big = (c, k) => { const o = sheet(c.width * k, c.height * k), x = o.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(c, 0, 0, o.width, o.height); return o; };
  const url = c => new Promise(r => c.toBlob(b => r('url("' + URL.createObjectURL(b) + '")')));
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  I.sheet = sheet; I.big = big; I.paint = paint;

  /* ---- 琺瑯の板 ---- 20点四方。角6点は伸ばさない。欠けた角からは下地の鉄と錆がのぞく */
  const CHIP = [[[0, 5, 3]], [[3, 4, 4], [1, 2, 2]], [[2, 5, 3]], [[1, 4, 4]]];
  function plate(base, line, o) {
    o = o || {}; const N = 20, b = hex(base), l = hex(line), dk = mix(b, [8, 8, 14], 0.55), lt = mix(b, [255, 255, 255], 0.22), K = [16, 15, 20], iron = [58, 54, 60], rust = [122, 66, 38];
    return paint(N, N, (x, y) => {
      const ex = Math.min(x, N - 1 - x), ey = Math.min(y, N - 1 - y); if (ex + ey < 1) return null; if (ex === 0 || ey === 0 || ex + ey < 2) return K;
      for (const [c, w, h] of CHIP[o.chip || 0]) { const cx = c & 1 ? N - 1 - x : x, cy = c & 2 ? N - 1 - y : y, d = cx / w + cy / h; if (d < 0.86) return (cx * 3 + cy * 5) % 7 < 2 ? K : iron; if (d < 1.16) return rust; }
      if (o.screw && ex >= 3 && ex <= 4 && ey >= 3 && ey <= 4) return ex === 3 && ey === 3 ? [214, 210, 200] : ex === 4 && ey === 4 ? K : [120, 118, 122];
      if (y === 1) return lt; /* 板の厚み。下の二点は影になった小口 */ if (y === N - 3) return dk; if (y === N - 2) return mix(b, [6, 6, 10], 0.74); if (!o.screw && (ex === 2 && ey >= 2 || ey === 2 && ex >= 2)) return mix(b, l, 0.8); return y > 2 && y < 6 && !o.flat ? mix(b, lt, 0.35) : b;
    });
  }
  /* 下見板の壁。上のまん中の灯りに照らされ、離れるほど暗く沈む。明るさの段の境は市松に混ぜる */
  const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], bay = (x, y) => (B4[(y & 3) * 4 + (x & 3)] + 0.5) / 16, step = (v, x, y, n) => floor(v * n + bay(x, y)) / n;
  const wall = () => paint(300, 250, (X, Y) => { const q = plank(X % 96, Y % 60), d = Math.hypot((X - 150) / 190, (Y + 10) / 230), l = step(Math.max(0, 1 - d), X, Y, 7); return [q[0] * (0.62 + l * 1.25), q[1] * (0.62 + l * 0.98), q[2] * (0.68 + l * 0.66)]; });
  const plank = (x, y) => { const r = floor(y / 15), v = y % 15, n = h2(floor(x / 7) + r * 31, r, 3), j = (r * 41 + 20) % 96, d = Math.abs(x - j); let c = [38, 34, 34]; if (v === 0) c = [54, 48, 45]; else if (v >= 13) c = v === 14 ? [18, 16, 18] : [27, 24, 26]; else { if (h2(floor(x / 5), y + r * 7, 5) > 0.84) c = [33, 29, 30]; if (n > 0.8 && v === 5) c = [44, 39, 38]; } if (d === 0 && v < 13) c = [20, 18, 20]; if ((d === 3) && (v === 3 || v === 10)) c = [84, 78, 74]; return c; };
  /* どの説明の画面でも後ろに敷く、ただ一枚の絵。夕方の詰所。左の窓から西日が差し、床に落ちる。人物が主役なので、色数も明るさも抑える
     300×230点。床は 150 点から下。奥へ行くほど右へずれる、街の建物と同じ描き方 */
  const room = () => paint(300, 230, (x, y) => {
    const F = 146; let c, l = 0.5, warm = 0; const inR = (a, b, w, h) => x >= a && x < a + w && y >= b && y < b + h;
    if (y < F) {
      /* 壁。横板と柱 */ const v = y % 14, r = floor(y / 14), n = h2(floor(x / 9) + r * 17, r, 11), j = (r * 67 + 30) % 118, e = Math.abs(x % 118 - j); c = v === 0 ? [92, 72, 62] : v >= 12 ? [44, 34, 36] : n > 0.82 && v === 6 ? [70, 54, 50] : [78, 60, 54]; if (e === 0 && v < 12) c = [42, 32, 34]; if (y > F - 9) c = y === F - 9 ? [112, 86, 68] : y > F - 3 ? [40, 30, 32] : [88, 66, 56];
      const px = x % 100; if (px < 8 && y < F) c = px === 0 ? [104, 82, 68] : px === 7 ? [40, 30, 32] : [84, 64, 56]; if (y < 7) c = y === 6 ? [30, 24, 28] : [66, 50, 48];
      /* 西日の斜めの帯 */ const k = x - (F - y) * 0.62; if (k > 74 && k < 172 && y > 26 && (k - 74) % 50 > 4) warm = 0.3 * (0.35 + y / F * 0.65);
      /* 琺瑯の看板。文字は無く、欠けと錆だけ */ if (inR(214, 34, 46, 30)) { const a = Math.min(x - 214, 259 - x), b = Math.min(y - 34, 63 - y); c = a === 0 || b === 0 ? [24, 24, 32] : a === 2 && b > 1 || b === 2 && a > 1 ? [150, 146, 136] : [36, 62, 98]; if (a + b < 4 && x > 236) c = [96, 58, 40]; if (Math.abs(x - 237) + Math.abs(y - 49) * 1.4 < 8) c = [158, 122, 62]; } if (inR(216, 64, 46, 3)) c = [46, 35, 37];
      /* 棚と、並んだ箱や瓶 */ if (inR(204, 98, 76, 4)) c = y === 98 ? [128, 98, 74] : [58, 44, 42]; if (inR(206, 102, 76, 3)) c = [48, 36, 38]; for (const [a, w, h, q] of [[208, 13, 14, [104, 78, 56]], [224, 6, 18, [62, 88, 84]], [233, 7, 11, [120, 62, 50]], [244, 16, 9, [94, 88, 74]], [263, 5, 16, [84, 74, 96]], [270, 6, 12, [62, 88, 84]]]) if (inR(a, 98 - h, w, h)) c = x === a ? q.map(z => z * 1.25) : x === a + w - 1 || y === 97 ? q.map(z => z * 0.6) : y === 98 - h ? q.map(z => z * 1.4) : q;
      /* 掛けた縄と帽子 */ if (Math.abs(Math.hypot((x - 190), (y - 62) * 0.8) - 9) < 1.2) c = [122, 98, 66]; if (inR(189, 46, 2, 6)) c = [150, 146, 136];
      /* 窓。桟で六つに分かれ、外は暮れかけの空だけ */ if (inR(26, 24, 62, 62)) { const a = x - 26, b = y - 24, bar = a < 4 || a > 57 || b < 4 || b > 57 || Math.abs(a - 30.5) < 1.6 || Math.abs(b - 30.5) < 1.6; if (bar) c = a === 0 || b === 0 ? [132, 104, 82] : a > 57 || b > 57 ? [44, 34, 36] : [96, 74, 62]; else { const t = step((b + a * 0.12) / 62, x, y, 9); c = [214 - t * 6, 146 + t * 26 - 24, 92 + (1 - t) * 26]; if (Math.sin(a * 0.11 + 1) * 4 + Math.sin(a * 0.31) * 1.6 + 26 > b && Math.sin(a * 0.11 + 1) * 4 + 20 < b) c = c.map((z, i) => z * [1.08, 1.12, 1.14][i]); return c; } } if (inR(22, 86, 72, 4)) c = y === 86 ? [140, 110, 84] : [60, 46, 44];
      if (inR(30, 90, 66, 4) || inR(88, 28, 4, 60)) c = c.map(z => z * 0.72);
      l = 0.98 - Math.min(0.5, Math.hypot((x - 80) / 330, (y - 96) / 230));
    } else {
      /* 床板。奥から手前へ、少し右から左へ流れる */ const d = y - F, s = 14 + d * 0.16, u = x + d * 0.3 + 40, q = floor(u / s), e = u % s, n = h2(q, 3, 21), g = h2(q * 7 + floor(u / 3), floor(y / 9), 22); c = e < 1 ? [36, 27, 29] : e < 2 ? [104, 78, 60] : g > 0.86 ? [74, 55, 46] : n > 0.5 ? [88, 66, 54] : [80, 60, 50]; if ((d + floor(n * 60)) % 58 === 0 && d > 4) c = [40, 30, 31]; if (d < 3) c = [42, 32, 33];
      /* 窓の形に落ちた西日 */ const w = x - 52 - d * 0.72, z = d - 12; if (z > 0 && z < 52 && w > 0 && w < 104 && Math.abs(w - 52) > 4 && Math.abs(z - 26) > 2) warm = 0.62;
      l = 0.95 - Math.min(0.5, Math.hypot((x - 120) / 330, (y - 176) / 150));
    }
    /* 四隅を沈め、灯りの段を市松で混ぜる */ const k = step(l, x, y, 12), w = step(warm, x, y, 8); return [c[0] * k * (1 + w * 1.05), c[1] * k * (1 + w * 0.66), c[2] * k * (1 + w * 0.2)];
  });

  /* ---- 小さな印 ---- */
  const INK = { K: '#15131a', r: '#a8322a', R: '#d8604a', s: '#f2c49a', b: '#2c5a92', B: '#5e93c4', w: '#c9c6bd', W: '#fffaf0', Y: '#f0c452', y: '#d99c34', n: '#7a4c2c', p: '#b27a46', P: '#d8a468', q: '#96613a', g: '#6b727c', G: '#aab0b4', c: '#5cb7dc', d: '#235a94', e: '#e8b85c', f: '#a86a2c', o: '#e07a3a', t: '#3f8f74', T: '#7cc4a0' };
  const ART = {
    hero: '.....KKKKK.....|....KrrrrrK....|...KrRRrrrrK...|...KrrrrrrrK...|..KKKKKKKKKKK..|...KsssssssK...|...KsKsssKsK...|...KsssssssK...|....KssKssK....|...KKKsssKKK...|..KbbbbbbbbbK..|.KbbBbbbbbBbbK.|.KbbBbbbbbBbbK.',
    gear: '..........KKKK.|.........KwWWK.|KKKKKKK.KwWWK..|KbbbbbbKwWWK...|KbBBBBbKWWK....|KbBYYBbKWK.....|KbBYYBbKKnK....|KbBYYBbKKnnK...|KbBYYBbK.KnnK..|.KbBBbK...KnK..|.KbbbbK....K...|..KbbK.........|...KK..........',
    place: '......KK.......|...KKKKKKKKK...|...KPPPPPPPpK..|...KpKKKKKppqK.|...KpppppppqK..|...KKKKKKKKK...|.KKKKKKKKK.....|KqPPPPPPPK.....|KqpKKKKppK.....|.KqqqqqqqK.....|..KKKKKKKK.....|......nn.......|.....KnnK......',
    call: '..KKKKKKKKKK...|.KnnnnnnnnnnK..|.KnKKKKKKKKnK..|.KnKPppKYYKnK..|.KnKpppKYWKnK..|.KnKpppKYWKnK..|.KnKppyKYWKnK..|.KnKpppKYWKnK..|.KnKpppKYWKnK..|.KnKpppKYWKnK..|.KnKqqqKYYKnK..|KKKKKKKKKKKKKK.|KggGgggGgggGgK.',
    more: '..KKKKKKKKKK...|.KrRKWWWWWWWK..|.KrrKWggggwWK..|.KrrKWWWWWWWK..|.KrrKWgggWWWK..|.KrrKWWWWWWWK..|.KrrKWggggwWK..|.KrrKWWWWWWWK..|.KrrKWggWWWWK..|.KrrKWWWWWWWK..|.KrrKwwwwwwwK..|..KKKKKKKKKKK..|...............',
    back: '......KK..|.....KWK..|....KWWK..|...KWWK...|..KWWKKKKK|.KWWWWWWWK|KWWWWWWWWK|.KWWWWWWWK|..KWWKKKKK|...KWWK...|....KWWK..|.....KWK..|......KK..',
    plus: '...KKK...|...KWK...|...KWK...|KKKKWKKKK|KWWWWWWWK|KKKKWKKKK|...KWK...|...KWK...|...KKK...',
    prev: '.....KK|....KbK|...KbbK|..KbbbK|.KbbbbK|KbbbbbK|.KbbbbK|..KbbbK|...KbbK|....KbK|.....KK',
    money: '..KKKKK..|.KYYYYyK.|KYyyyyyfK|KYyKKKyfK|KYyK.KyfK|KYyKKKyfK|KyyyyyyfK|.KyffffK.|..KKKKK..', stone: '...KKK...|..KcWcK..|.KcWcccK.|KcWccBBdK|KccccBBdK|KcccBBddK|.KcBBddK.|..KBddK..|...KKK...',
    scrap: '......KK.|..KK.KPpK|.KGgKPpnK|.KggKpnK.|..KKPpnK.|.KPpnKKK.|KPpnKGgK.|KpnK.KggK|.KK...KK.', kake: '....KKK..|...KeWeK.|..KeWeeK.|.KeWeeeK.|.KeeefeK.|KeeeffK..|KeeffK...|.KffK....|..KK.....',
    lock: '..KKKKK..|.KgGGGgK.|.KGKKKGK.|.KGK.KGK.|KKKKKKKKK|KYYyyyyfK|KYyyKyyfK|KyyyKyyfK|KKKKKKKKK', mark: '.KKKKK.|KRRRrrK|KRWrrrK|KRrrrrK|KrrrrrK|KrrrrrK|.KKKKK.',
    dex: '..KKKKKKKKKKK..|.KttKWWWWWWWWK.|.KtTKWKKWggggK.|.KttKWKRKWWWWK.|.KtTKWKKKgggWK.|.KttKWWWWWWWWK.|.KtTKWKKWggggK.|.KttKWKcKWWWWK.|.KtTKWKKKgggWK.|.KttKWWWWWWWWK.|.KttKwwwwwwwwK.|..KKKKKKKKKKK..',
    note: '...KKKKKKKK....|..KWWWWWWWWK...|..KWgggggWWK...|..KWWWWWWWWK.KK|..KWggggWWWKKYK|..KWWWWWWWWKYyK|..KWgggWWWKYyK.|..KWWWWWWKYyK..|..KWggWWKYyK...|..KWWWWWKeKK...|..KwwwwwKKwK...|...KKKKKKKK....',
    move: '...............|.KKKKKK........|.KPPPPKKKKK....|.KpppppppPK.K..|.KpKKKKKKpK.KK.|.KpKWWWWKpKKWK.|.KpKWggWKpKWWWK|.KpKWWWWKpKKWK.|.KpKKKKKKpK.KK.|.KpppppppqK.K..|.KqqqqqqqqK....|..KKKKKKKK.....',
    tune: '....KKKKK......|....KgGgK......|.KKKKGgGKKKK...|.KgGGgggGGgK...|.KGgKKKKKggK...|KKggKwwwKggKK..|KGggKwWwKgggK..|KKggKwwwKggKK..|.KggKKKKKggK...|.KggggggggGK...|.KKKKgggKKKK...|....KKKKK......'
  };
  const grid = (s, re) => { const R = s.split('|'), w = Math.max(...R.map(r => r.length)); return paint(w, R.length, (x, y) => { const c = R[y][x]; return c && c !== '.' ? hex(re && re[c] || INK[c]) : null; }); };
  const cache = {}; I.pic = n => cache[n] || (cache[n] = grid(ART[n]));
  /* 印を一つ、画面に置ける形で返す。k: 一点を何pxで見せるか */
  I.icon = (n, k) => { const s = I.pic(n), c = sheet(s.width, s.height); c.getContext('2d').drawImage(s, 0, 0); c.className = 'px'; c.style.width = s.width * (k || 2) + 'px'; c.style.height = s.height * (k || 2) + 'px'; c.setAttribute('aria-hidden', 'true'); return c; };

  /* ---- 装備の絵 ---- 17種を、地方ごとの色味で塗り分けて一枚にまとめる */
  const W = I.IW = 22, H = I.IH = 20, TINT = { sougen: ['#c8a452', 0.1], ekimae: ['#5a8fc0', 0.4], okujou: ['#c9775a', 0.42], yamazato: ['#d0692f', 0.4], yokocho: ['#a8443c', 0.45], drone: ['#8a97a6', 0.45], dennou: ['#37b6c8', 0.45], kanban: ['#e8b030', 0.5], suisou: ['#58c0b8', 0.5], kashi: ['#f08a96', 0.5], jihanki: ['#3f9a86', 0.45], densan: ['#4a6fb0', 0.5], jouki: ['#b8722e', 0.45], kanjou: ['#d8dce0', 0.5], yuuen: ['#e0604a', 0.45], danchi: ['#c8a878', 0.45], yuki: ['#8cc6e4', 0.5], onshitsu: ['#86b850', 0.48], kuukou: ['#a8b4a0', 0.45], sabaku: ['#deb060', 0.5], taiyou: ['#40639a', 0.45], kaitai: ['#a85a34', 0.5], bochi: ['#7e8f7c', 0.55], denwa: ['#b0643c', 0.45], kanchou: ['#b8c8d8', 0.5], kaitei: ['#3aa396', 0.5], shiokumi: ['#5a8a94', 0.5], ichiba: ['#e08a50', 0.45], getsumen: ['#b9bdd6', 0.55], kidou: ['#78b4e0', 0.5], kouku: ['#d0a838', 0.5], kousoku: ['#d8b030', 0.42], mokei: ['#d86a8a', 0.42], kenpin: ['#6a7088', 0.5], chikurin: ['#6fae4c', 0.5], hakushi: ['#f0eee6', 0.55] };
  const forge = (w, h, fn) => { const f = new SL.Forge(w, h); fn(f); f.finish(); return f.rgba(); };
  const M = (...L) => { for (const n of L) if (SL.M[n]) return n; return 'slab'; };
  function shape(t) {
    const A = SL.arms[t]; const HAND = { punch: ['..sssssss.....', '.sWsstssst....', 'sWsstsstsstWWw', 'ssstsstsstuWWw', 'ssttsttsttuWWw', '.sssssssstuWWw', '.ssttttttuuWw.', '...uuuuuuu....'], kick: ['.bb.............', 'bpcb............', 'bpccb...........', 'bpccccbbjjjjj...', 'bccccccbjjjjjjj.', 'bcccccbbijjjjjji', 'bccbbbb.iiijjjii', 'bccb.......iiii.', '.bb.............'] };
    return forge(W, H, f => {
      if (A && A.draw && A.draw.size) { const s = t === 'gun' ? -1 : 1, a = s * Math.PI / 4, z = A.draw.size, q = (z[3] - (z[1] - 1) / 2) * Math.SQRT1_2; for (const o of t === 'spear' ? [0, 1] : [0]) A.draw(f, { x: Math.round(W / 2 - s * q) + o, y: Math.round(H / 2 + q), a }); }
      else if (t === 'bow') { const q = { x: 8, y: 10, pull: 0, ar: 0, hand: [8, 10] }; A.draw(f, q); A.over(f, q); }
      else if (t === 'magic') { f.line([[5, 18], [13, 7]], { mat: M('plank'), w: 2.4 }); f.ell(14.5, 5.5, 4.2, 4.2, { mat: M('iceM', 'marble') }); f.line([[10, 6], [12, 10], [17, 10]], { mat: M('brassM'), w: 1.4 }); }
      else if (HAND[t]) f.stamp(HAND[t], t === 'punch' ? 4 : 3, 5, SL.key('sen'), {});
      else if (t === 'heavy') { f.shape([[4, 3], [8, 4], [11, 6], [14, 4], [18, 3], [20, 7], [17, 9], [17, 16], [11, 18], [5, 16], [5, 9], [2, 7]], { mat: M('ironM'), raw: 1 }); f.line([[11, 7], [11, 17]], { mat: M('brassM'), w: 1 }); f.line([[6, 13], [16, 13]], { mat: M('brassM'), w: 1 }); }
      else if (t === 'light') { f.shape([[7, 2], [11, 4], [15, 2], [20, 6], [18, 10], [16, 9], [16, 18], [6, 18], [6, 9], [4, 10], [2, 6]], { mat: M('clothB', 'vine'), raw: 1 }); f.line([[11, 5], [11, 17]], { mat: M('plank'), w: 1 }); f.rect(6, 12, 10, 2, { mat: M('plank') }); }
      else if (t === 'robe') { f.shape([[8, 2], [14, 2], [17, 7], [20, 18], [2, 18], [5, 7]], { mat: M('clothR', 'vermi'), raw: 1 }); f.shape([[8, 2], [14, 2], [15, 6], [11, 9], [7, 6]], { mat: M('clothW', 'plas'), raw: 1 }); f.ell(11, 7, 1.6, 1.6, { mat: M('gold') }); }
      else if (t === 'ring') { f.ell(11, 12, 7, 6.4, { mat: M('gold') }); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (Math.hypot((x - 10.5) / 4.4, (y - 11.8) / 3.8) < 1) { const i = y * W + x; f.mat[i] = 0; f.lock[i] = 0; } f.shape([[8, 2], [14, 2], [16, 5], [11, 9], [6, 5]], { mat: M('iceM', 'marble'), raw: 1 }); }
      else if (t === 'neck') { f.line([[3, 3], [4, 9], [8, 13], [11, 14], [14, 13], [18, 9], [19, 3]], { mat: M('brassM'), w: 1.8 }); f.ell(11, 15, 3.6, 3.8, { mat: M('berry', 'vermi') }); }
      else { f.ell(11, 12, 6.4, 6, { mat: M('copM') }); f.rect(9, 2, 4, 4, { mat: M('brassM') }); f.line([[5, 11], [17, 11]], { mat: M('brassM'), w: 1.4 }); f.ell(11, 15, 1.4, 1.4, { mat: M('dark') }); }
    });
  }
  let items = null; const regs = D.lands.map(l => l.id);
  I.items = () => {
    if (items) return items; const c = sheet(W * 17, H * regs.length), x = c.getContext('2d'); D.TYPES.forEach((t, i) => { const a = shape(t); regs.forEach((r, j) => { const [th, k] = TINT[r], col = hex(th), im = x.createImageData(W, H); for (let n = 0; n < a.length; n += 4) { if (!a[n + 3]) continue; const l = (a[n] * 0.3 + a[n + 1] * 0.59 + a[n + 2] * 0.11) / 150, q = l < 0.25 ? k * 0.35 : l > 1.4 ? k * 0.45 : k; for (let z = 0; z < 3; z++) im.data[n + z] = Math.min(255, a[n + z] * (1 - q) + col[z] * l * q); im.data[n + 3] = 255; } x.putImageData(im, i * W, j * H); }); }); return items = c;
  };
  I.itemPos = it => [-D.TYPES.indexOf(it.t) * W * 2, -regs.indexOf(it.g) * H * 2];

  /* ---- 顔や姿 ---- 裏方に一枚だけ頼み、届いたら貼る */
  const stills = {}; let A = null; I.use = a => { A = a; };
  const still = (key, q, cb) => { const o = stills[key] || (stills[key] = { L: [] }); if (o.c) return cb(o.c); o.L.push(cb); if (o.ask) return; o.ask = 1; A.ask('s:' + key, q.k || 'still', q.n, 6, { a: q.a, x: q.x || 0, y: q.y || 0, cb: r => { const c = sheet(r.w, r.h); c.getContext('2d', { willReadFrequently: true }).putImageData(new ImageData(new Uint8ClampedArray(r.rgba.buffer), r.w, r.h), 0, 0); o.c = c; for (const f of o.L) f(c); o.L = []; } }); };
  /* 世界地図。裏方が升目から起こした 576四方の絵を一枚だけ持ち、地図も地域の拡大もここから切り出す */
  I.world = cb => still('world', { k: 'mini', n: 'w', x: 1 }, cb);

  I.lost = () => { for (const k in kept) if (!kept[k].F) delete kept[k]; for (const k in stills) if (!stills[k].c) delete stills[k]; };
  /* 冒険者の顔。24×20点 */
  I.face = (id, k) => { const c = sheet(24, 20); c.className = 'px'; c.style.width = 24 * (k || 2) + 'px'; c.style.height = 20 * (k || 2) + 'px'; still('f' + id, { n: id, a: 'idle' }, s => { const q = SL.CR[id]; c.getContext('2d').drawImage(s, -(q[0] + 6 - s.width * 0), -(q[1] + 2)); }); return c; };
  /* 敵や扉の全身。余白を切り、幅 w 点・高さ h 点の枠へ下そろえで置く */
  const cut = s => { if (s.box) return s.box; const d = s.getContext('2d').getImageData(0, 0, s.width, s.height).data; let a = s.width, b = s.height, c = 0, e = 0; for (let y = 0; y < s.height; y++) for (let x = 0; x < s.width; x++) if (d[(y * s.width + x) * 4 + 3]) { if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > e) e = y; } return s.box = [a, b, c - a + 1, e - b + 1]; };
  I.body = (id, w, h, k, dark, fit) => { const c = sheet(w, h); c.className = 'px'; c.style.width = w * (k || 2) + 'px'; c.style.height = h * (k || 2) + 'px'; still('f' + id, { n: id, a: 'idle' }, s => { const [a, b, bw, bh] = cut(s), x = c.getContext('2d'), pad = fit ? 6 : 0, lim = fit ? 2 : 1, z = Math.min(lim, (w - pad * 2) / bw, (h - pad * 2) / bh), dw = Math.round(bw * z), dh = Math.round(bh * z), dx = Math.round((w - dw) / 2), dy = fit ? Math.round((h - dh) * 0.58) : Math.round(h - dh); x.imageSmoothingEnabled = false; x.drawImage(s, a, b, bw, bh, dx, dy, dw, dh); if (dark) { x.globalCompositeOperation = 'source-in'; x.fillStyle = '#0e0d12'; x.fillRect(0, 0, w, h); } }); return c; };
  /* 敵の顔のあたりだけを切り取る */
  I.bust = (id, w, h, k, dark) => { const c = sheet(w, h); c.className = 'px'; c.style.width = w * (k || 2) + 'px'; c.style.height = h * (k || 2) + 'px'; still('f' + id, { n: id, a: 'idle' }, s => { const [a, b, bw, bh] = cut(s), cx = bw <= w ? (bw - w) / 2 : bw * (D.foes[id] && D.foes[id].boss ? 0.3 : 0.34) - w / 2; const x = c.getContext('2d'); x.drawImage(s, -Math.round(a + Math.max(cx, bw <= w ? cx : 0)), -Math.round(bh <= h ? b + bh - h : b)); if (dark) { x.globalCompositeOperation = 'source-in'; x.fillStyle = '#0e0d12'; x.fillRect(0, 0, w, h); } }); return c; };
  /* 召喚の扉。閉じた姿のまん中だけを切り取る */
  I.door = r => { const c = sheet(48, 62); c.className = 'px'; c.style.width = '100%'; c.style.height = '62px'; c.style.objectFit = 'cover'; still('d' + r, { n: 'door' + r, a: '' }, s => c.getContext('2d').drawImage(s, -42, -52)); return c; };
  /* 動く姿。見えている間だけ、コマが変わる時にだけ描く。一度起こしたコマは控えておき、二度目からは待たせない */
  const kept = {}; const frames = (id, cb) => { const o = kept[id] || (kept[id] = { L: [] }); if (o.F) return cb(o.F); o.L.push(cb); if (o.ask) return; o.ask = 1; A.ask('v:' + id, 'char', id, 5, { a: 'idle', cb: r => { o.F = r.f.map(f => { const c = sheet(f.w, f.h), im = new ImageData(f.w, f.h); for (let n = 0; n < f.w * f.h; n++) { const m = f.data[n * 2] | (f.data[n * 2 + 1] >> 3) << 8; if (m) { const q = SL.mats[m].ramp[f.data[n * 2 + 1] & 7]; im.data[n * 4] = q[0]; im.data[n * 4 + 1] = q[1]; im.data[n * 4 + 2] = q[2]; im.data[n * 4 + 3] = 255; } } c.getContext('2d').putImageData(im, 0, 0); return [c, f.x, f.y]; }); for (const f of o.L) f(o.F); o.L = []; } }); };
  I.living = (id, w, h, k) => { const c = sheet(w, h), x = c.getContext('2d'), ch = SL.chars[id], L = ch.anims.idle; let F = null, i = 0, t = 0; c.className = 'px'; c.style.width = w * k + 'px'; c.style.height = h * k + 'px'; const draw = () => { const q = F[i]; x.clearRect(0, 0, w, h); x.drawImage(q[0], Math.round(w / 2 - ch.ox + q[1]), h - 4 - ch.oy + q[2]); }; frames(id, f => { F = f; draw(); }); c.step = ms => { if (!F) return; t += ms; let g = 0; while (t > L[i].d) { t -= L[i].d; i = (i + 1) % L.length; g = 1; } if (g) draw(); }; c.quit = () => {}; return c; };


  I.init = async () => {
    const root = document.documentElement.style, set = async (n, c, k) => root.setProperty(n, await url(k > 1 ? big(c, k) : c));
    await Promise.all([set('--wall', wall(), 2), set('--room', room(), 2), set('--navy', plate('#1d3f73', '#f6f1e2'), 4), set('--navy2', plate('#1d3f73', '#f6f1e2', { chip: 1 }), 4), set('--navy3', plate('#1d3f73', '#f6f1e2', { chip: 2 }), 4), set('--red', plate('#a8261f', '#fff0d8', { chip: 3 }), 4), set('--cream', plate('#efe3c4', '#6d5a3c', { chip: 2 }), 4), set('--cream2', plate('#efe3c4', '#6d5a3c'), 4), set('--off', plate('#45444c', '#77747a', { chip: 1, flat: 1 }), 4), set('--sign', plate('#1d3f73', '#f6f1e2', { screw: 1, chip: 1 }), 4), set('--board', plate('#efe3c4', '#6d5a3c', { screw: 1, chip: 3 }), 4), set('--items', I.items(), 2)]);
  };
})();
