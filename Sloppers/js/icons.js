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
      if (y === 1) return lt; if (y === N - 2) return dk; if (!o.screw && (ex === 2 && ey >= 2 || ey === 2 && ex >= 2)) return mix(b, l, 0.8); return y > 2 && y < 6 && !o.flat ? mix(b, lt, 0.35) : b;
    });
  }
  /* 下見板の壁 */
  const wall = () => paint(96, 60, (x, y) => { const r = floor(y / 15), v = y % 15, n = h2(floor(x / 7) + r * 31, r, 3), j = (r * 41 + 20) % 96, d = Math.abs(x - j); let c = [38, 34, 34]; if (v === 0) c = [54, 48, 45]; else if (v >= 13) c = v === 14 ? [18, 16, 18] : [27, 24, 26]; else { if (h2(floor(x / 5), y + r * 7, 5) > 0.84) c = [33, 29, 30]; if (n > 0.8 && v === 5) c = [44, 39, 38]; } if (d === 0 && v < 13) c = [20, 18, 20]; if ((d === 3) && (v === 3 || v === 10)) c = [84, 78, 74]; return c; });

  /* ---- 小さな印 ---- */
  const INK = { K: '#15131a', r: '#a8322a', R: '#d8604a', s: '#f2c49a', b: '#2c5a92', B: '#5e93c4', w: '#c9c6bd', W: '#fffaf0', Y: '#f0c452', y: '#d99c34', n: '#7a4c2c', p: '#b27a46', P: '#d8a468', q: '#96613a', g: '#6b727c', G: '#aab0b4', c: '#5cb7dc', d: '#235a94', e: '#e8b85c', f: '#a86a2c', o: '#e07a3a', t: '#3f8f74', T: '#7cc4a0' };
  const ART = {
    hero: '.....KKKKK.....|....KrrrrrK....|...KrRRrrrrK...|...KrrrrrrrK...|..KKKKKKKKKKK..|...KsssssssK...|...KsKsssKsK...|...KsssssssK...|....KssKssK....|...KKKsssKKK...|..KbbbbbbbbbK..|.KbbBbbbbbBbbK.|.KbbBbbbbbBbbK.',
    gear: '..........KKKK.|.........KwWWK.|KKKKKKK.KwWWK..|KbbbbbbKwWWK...|KbBBBBbKWWK....|KbBYYBbKWK.....|KbBYYBbKKnK....|KbBYYBbKKnnK...|KbBYYBbK.KnnK..|.KbBBbK...KnK..|.KbbbbK....K...|..KbbK.........|...KK..........',
    place: '......KK.......|...KKKKKKKKK...|...KPPPPPPPpK..|...KpKKKKKppqK.|...KpppppppqK..|...KKKKKKKKK...|.KKKKKKKKK.....|KqPPPPPPPK.....|KqpKKKKppK.....|.KqqqqqqqK.....|..KKKKKKKK.....|......nn.......|.....KnnK......',
    call: '..KKKKKKKKKK...|.KnnnnnnnnnnK..|.KnKKKKKKKKnK..|.KnKPppKYYKnK..|.KnKpppKYWKnK..|.KnKpppKYWKnK..|.KnKppyKYWKnK..|.KnKpppKYWKnK..|.KnKpppKYWKnK..|.KnKpppKYWKnK..|.KnKqqqKYYKnK..|KKKKKKKKKKKKKK.|KggGgggGgggGgK.',
    more: '..KKKKKKKKKK...|.KrRKWWWWWWWK..|.KrrKWggggwWK..|.KrrKWWWWWWWK..|.KrrKWgggWWWK..|.KrrKWWWWWWWK..|.KrrKWggggwWK..|.KrrKWWWWWWWK..|.KrrKWggWWWWK..|.KrrKWWWWWWWK..|.KrrKwwwwwwwK..|..KKKKKKKKKKK..|...............',
    back: '......KK..|.....KWK..|....KWWK..|...KWWK...|..KWWKKKKK|.KWWWWWWWK|KWWWWWWWWK|.KWWWWWWWK|..KWWKKKKK|...KWWK...|....KWWK..|.....KWK..|......KK..',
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
  const W = I.IW = 22, H = I.IH = 20, TINT = { sougen: ['#c8a452', 0.1], yamazato: ['#d0692f', 0.4], dennou: ['#37b6c8', 0.45], kashi: ['#f08a96', 0.5], jouki: ['#b8722e', 0.45], yuki: ['#8cc6e4', 0.5], sabaku: ['#deb060', 0.5], bochi: ['#7e8f7c', 0.55], kaitei: ['#3aa396', 0.5], getsumen: ['#b9bdd6', 0.55], kousoku: ['#d8b030', 0.42], chikurin: ['#6fae4c', 0.5] };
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
    if (items) return items; const c = sheet(W * 17, H * 12), x = c.getContext('2d'); D.TYPES.forEach((t, i) => { const a = shape(t); regs.forEach((r, j) => { const [th, k] = TINT[r], col = hex(th), im = x.createImageData(W, H); for (let n = 0; n < a.length; n += 4) { if (!a[n + 3]) continue; const l = (a[n] * 0.3 + a[n + 1] * 0.59 + a[n + 2] * 0.11) / 150, q = l < 0.25 ? k * 0.35 : l > 1.4 ? k * 0.45 : k; for (let z = 0; z < 3; z++) im.data[n + z] = Math.min(255, a[n + z] * (1 - q) + col[z] * l * q); im.data[n + 3] = 255; } x.putImageData(im, i * W, j * H); }); }); return items = c;
  };
  I.itemPos = it => [-D.TYPES.indexOf(it.t) * W * 2, -regs.indexOf(it.g) * H * 2];

  /* ---- 地図 ---- 地方ごとの地面の色で塗り、境目を手で引いたように揺らす */
  const LAND = { sougen: ['#5f8f42', '#7dac4e', '#4c7838'], yamazato: ['#a5642f', '#c6853c', '#844c28'], dennou: ['#2b3558', '#3b4a76', '#1f2744'], kashi: ['#e09aa6', '#f2bcbc', '#c47a8a'], jouki: ['#6d5444', '#8a6c52', '#523f36'], yuki: ['#c2d6e2', '#e6f0f2', '#9db8cc'], sabaku: ['#d8ae64', '#ecca86', '#b88c4c'], bochi: ['#56624f', '#6d7a60', '#414c40'], kaitei: ['#23707c', '#36919a', '#18545f'], getsumen: ['#85858c', '#a6a6a8', '#67676f'], kousoku: ['#8d8a72', '#a8a486', '#6f6c5a'], chikurin: ['#3f7a48', '#57985a', '#2d5c39'] };
  I.LAND = LAND;
  const MARKS = {
    sougen: f => { f.shape([[6, 15], [7, 6], [11, 6], [12, 15]], { mat: M('plas'), raw: 1 }); f.shape([[6, 6], [9, 2], [12, 6]], { mat: M('tileR'), raw: 1 }); f.line([[4, 2], [14, 10]], { mat: M('plank'), w: 1.4, lvl: 6 }); f.line([[14, 2], [4, 10]], { mat: M('plank'), w: 1.4, lvl: 6 }); },
    yamazato: f => { f.rect(8, 9, 2, 7, { mat: M('dead', 'plank') }); f.ell(9, 6, 6, 5, { mat: M('maple') }); for (const [x, y] of [[6, 5], [11, 4], [10, 8]]) f.ell(x, y, 1.2, 1.2, { mat: M('carY'), lvl: 5 }); },
    dennou: f => { f.rect(3, 5, 5, 11, { mat: M('ironM'), lvl: 2 }); f.rect(9, 1, 6, 15, { mat: M('ironM'), lvl: 3 }); for (let i = 0; i < 5; i++) { f.dot(4 + i % 2 * 2, 7 + i * 2, { mat: M('neonC'), lvl: 5 }); f.dot(10 + (i * 3) % 4, 3 + i * 2, { mat: M(i % 2 ? 'neonP' : 'neonY'), lvl: 5 }); } },
    kashi: f => { f.rect(3, 9, 12, 7, { mat: M('biscu') }); f.rect(3, 7, 12, 3, { mat: M('cream') }); f.ell(9, 5, 2.4, 2.4, { mat: M('berry') }); },
    jouki: f => { f.rect(2, 9, 13, 7, { mat: M('ibrick') }); f.rect(4, 3, 3, 7, { mat: M('copM') }); f.rect(10, 5, 3, 5, { mat: M('copM') }); f.ell(7, 2, 3, 1.8, { mat: M('conc'), lvl: 6 }); },
    yuki: f => { f.rect(4, 9, 10, 7, { mat: M('plank') }); f.shape([[2, 10], [9, 3], [16, 10]], { mat: M('cream'), raw: 1, lvl: 6 }); f.rect(8, 11, 3, 3, { mat: M('win'), lvl: 6 }); },
    sabaku: f => { f.shape([[1, 16], [8, 4], [15, 16]], { mat: M('sandst'), raw: 1 }); f.shape([[8, 4], [15, 16], [9, 16]], { mat: M('sandst'), raw: 1, lvl: 2 }); },
    bochi: f => { f.shape([[5, 15], [5, 6], [9, 2], [13, 6], [13, 15]], { mat: M('slab'), raw: 1 }); f.rect(3, 14, 12, 2, { mat: M('basalt') }); f.rect(8, 6, 1, 5, { mat: M('dark'), lvl: 2 }); },
    kaitei: f => { f.line([[8, 16], [8, 8], [4, 3]], { mat: M('corP', 'berry'), w: 2.4 }); f.line([[8, 11], [13, 5]], { mat: M('corP', 'berry'), w: 2.2 }); f.ell(13, 14, 2.4, 1.8, { mat: M('shellM', 'cream') }); },
    getsumen: f => { f.shape([[6, 10], [6, 5], [9, 1], [12, 5], [12, 10]], { mat: M('carW'), raw: 1 }); f.line([[6, 10], [3, 15]], { mat: M('ironM'), w: 1.4 }); f.line([[12, 10], [15, 15]], { mat: M('ironM'), w: 1.4 }); f.ell(9, 5, 1.4, 1.4, { mat: M('iceM') }); },
    kousoku: f => { f.rect(1, 6, 9, 3, { mat: M('conc') }); f.shape([[10, 6], [15, 9], [14, 11], [10, 9]], { mat: M('conc'), raw: 1, lvl: 3 }); f.rect(3, 9, 3, 7, { mat: M('conc'), lvl: 2 }); f.rect(2, 7, 7, 1, { mat: M('carY'), lvl: 5 }); },
    chikurin: f => { for (const [x, y] of [[4, 3], [8, 1], [12, 4]]) { f.rect(x, y, 2, 16 - y, { mat: M('bamboo') }); f.line([[x + 1, y + 3], [x + 4, y + 1]], { mat: M('bamboo'), w: 1, lvl: 6 }); } },
    tower: f => { f.shape([[4, 26], [5, 3], [13, 3], [14, 26]], { mat: M('slab'), raw: 1 }); for (let i = 0; i < 4; i++) f.line([[3, 8 + i * 5], [15, 5 + i * 5]], { mat: M('plank'), w: 2.4 }); f.shape([[4, 4], [9, 0], [14, 4]], { mat: M('tileR'), raw: 1 }); for (const y of [11, 16, 21]) f.rect(8, y, 2, 2, { mat: M('win'), lvl: 6 }); }
  };
  I.mark = n => { const w = 18, h = n === 'tower' ? 27 : 17, c = sheet(w, h), x = c.getContext('2d'); x.putImageData(new ImageData(forge(w, h, MARKS[n]), w, h), 0, 0); return c; };
  /* w,h: 点の数 P: { 地方: [x,y] } 0〜1 */
  I.map = (w, h, P) => {
    const ids = regs, pt = ids.map(i => [P[i][0] * w, P[i][1] * h]), sea = [[24, 52, 74], [30, 64, 88], [44, 84, 106]], own = new Int8Array(w * h), n = (x, y, s, q) => SL.land.vn ? SL.land.vn(x / s, y / s, q) : 0.5;
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { const X = x + (n(x, y, 9, 3) - 0.5) * 15 + (n(x, y, 3.4, 5) - 0.5) * 4, Y = y + (n(x, y, 9, 4) - 0.5) * 13; let b = -1, d0 = 1e9; pt.forEach((p, k) => { const d = Math.hypot(X - p[0], (Y - p[1]) * 1.25); if (d < d0) { d0 = d; b = k; } }); const edge = Math.min(x, w - 1 - x, (y + 1) * 1.1, (h - 1 - y) * 1.1), coast = 3 + n(x, y, 13, 6) * 8; own[i] = edge < coast ? -1 : b; }
    const at = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? -1 : own[y * w + x];
    const c = paint(w, h, (x, y) => { const o = at(x, y); if (o < 0) { const near = at(x, y - 1) >= 0 || at(x - 1, y) >= 0 || at(x + 1, y) >= 0; if (at(x, y - 1) >= 0 || at(x, y - 2) >= 0) return [16, 34, 50]; if (near) return sea[2]; return (y % 6 === (floor(x / 9) % 2) * 3) && h2(floor(x / 5), y, 8) > 0.6 ? sea[2] : h2(floor(x / 3), floor(y / 2), 9) > 0.86 ? sea[1] : sea[0]; } const L = LAND[ids[o]].map(hex), dif = at(x + 1, y) !== o || at(x, y + 1) !== o; if (dif) return mix(L[2], [18, 16, 24], 0.45); const v = h2(x, y, 11) * 0.45 + n(x, y, 6, 12) * 0.75; return v > 0.74 ? L[1] : v < 0.38 ? L[2] : L[0]; });
    const g = c.getContext('2d'); /* 道は適正戦力の低い順につなぐ */
    for (let k = 0; k + 1 < pt.length; k++) { const a = pt[k], b = pt[k + 1], L = Math.hypot(a[0] - b[0], a[1] - b[1]), m = Math.floor(L / 4), nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L, bow = (h2(k, 3, 2) - 0.5) * 16; for (let i = 1; i < m; i++) { const t = i / m, s = Math.sin(t * Math.PI) * bow, x = Math.round(a[0] + (b[0] - a[0]) * t + nx * s), y = Math.round(a[1] + (b[1] - a[1]) * t + ny * s); g.fillStyle = '#1a1820'; g.fillRect(x - 1, y, 3, 2); g.fillStyle = '#f2e4bc'; g.fillRect(x, y, 2, 1); } }
    ids.forEach((id, k) => { const m = I.mark(id); g.drawImage(m, Math.round(pt[k][0] - 31), Math.round(pt[k][1] - 10)); }); const T = P.tower, m = I.mark('tower'); g.drawImage(m, Math.round(T[0] * w - 9), Math.round(T[1] * h - 27)); return c;
  };

  /* ---- 顔や姿 ---- 裏方に一枚だけ頼み、届いたら貼る */
  const stills = {}; let A = null; I.use = a => { A = a; };
  const still = (key, q, cb) => { const o = stills[key] || (stills[key] = { L: [] }); if (o.c) return cb(o.c); o.L.push(cb); if (o.ask) return; o.ask = 1; A.ask('s:' + key, 'still', q.n, 6, { a: q.a, x: q.x || 0, y: q.y || 0, cb: r => { const c = sheet(r.w, r.h); c.getContext('2d', { willReadFrequently: true }).putImageData(new ImageData(new Uint8ClampedArray(r.rgba.buffer), r.w, r.h), 0, 0); o.c = c; for (const f of o.L) f(c); o.L = []; } }); };
  I.lost = () => { for (const k in stills) if (!stills[k].c) delete stills[k]; };
  /* 冒険者の顔。24×20点 */
  I.face = (id, k) => { const c = sheet(24, 20); c.className = 'px'; c.style.width = 24 * (k || 2) + 'px'; c.style.height = 20 * (k || 2) + 'px'; still('f' + id, { n: id, a: 'idle' }, s => { const q = SL.CR[id]; c.getContext('2d').drawImage(s, -(q[0] + 6 - s.width * 0), -(q[1] + 2)); }); return c; };
  /* 敵や扉の全身。余白を切り、幅 w 点・高さ h 点の枠へ下そろえで置く */
  const cut = s => { if (s.box) return s.box; const d = s.getContext('2d').getImageData(0, 0, s.width, s.height).data; let a = s.width, b = s.height, c = 0, e = 0; for (let y = 0; y < s.height; y++) for (let x = 0; x < s.width; x++) if (d[(y * s.width + x) * 4 + 3]) { if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > e) e = y; } return s.box = [a, b, c - a + 1, e - b + 1]; };
  I.body = (id, w, h, k, dark, fit) => { const c = sheet(w, h); c.className = 'px'; c.style.width = w * (k || 2) + 'px'; c.style.height = h * (k || 2) + 'px'; still('f' + id, { n: id, a: 'idle' }, s => { const [a, b, bw, bh] = cut(s), x = c.getContext('2d'), pad = fit ? 6 : 0, lim = fit ? 2 : 1, z = Math.min(lim, (w - pad * 2) / bw, (h - pad * 2) / bh), dw = Math.round(bw * z), dh = Math.round(bh * z), dx = Math.round((w - dw) / 2), dy = fit ? Math.round((h - dh) * 0.58) : Math.round(h - dh); x.imageSmoothingEnabled = false; x.drawImage(s, a, b, bw, bh, dx, dy, dw, dh); if (dark) { x.globalCompositeOperation = 'source-in'; x.fillStyle = '#0e0d12'; x.fillRect(0, 0, w, h); } }); return c; };
  /* 敵の顔のあたりだけを切り取る */
  I.bust = (id, w, h, k, dark) => { const c = sheet(w, h); c.className = 'px'; c.style.width = w * (k || 2) + 'px'; c.style.height = h * (k || 2) + 'px'; still('f' + id, { n: id, a: 'idle' }, s => { const [a, b, bw, bh] = cut(s), cx = bw <= w ? (bw - w) / 2 : bw * (D.foes[id] && D.foes[id].boss ? 0.3 : 0.34) - w / 2; const x = c.getContext('2d'); x.drawImage(s, -Math.round(a + Math.max(cx, bw <= w ? cx : 0)), -Math.round(bh <= h ? b + bh - h : b)); if (dark) { x.globalCompositeOperation = 'source-in'; x.fillStyle = '#0e0d12'; x.fillRect(0, 0, w, h); } }); return c; };
  /* 召喚の扉。閉じた姿のまん中だけを切り取る */
  I.door = r => { const c = sheet(48, 62); c.className = 'px'; c.style.width = '100%'; c.style.height = '62px'; c.style.objectFit = 'cover'; still('d' + r, { n: 'door' + r, a: '' }, s => c.getContext('2d').drawImage(s, -42, -52)); return c; };
  /* 動く姿。見えている間だけ、コマが変わる時にだけ描く */
  I.living = (id, w, h, k) => { const c = sheet(w, h), x = c.getContext('2d'), ch = SL.chars[id]; c.className = 'px'; c.style.width = w * k + 'px'; c.style.height = h * k + 'px'; const L = ch.anims.idle; let F = null, i = 0, t = 0; A.ask('v:' + id, 'char', id, 5, { a: 'idle', cb: r => { F = r.f.map(f => { const o = sheet(f.w, f.h), im = new ImageData(f.w, f.h); for (let n = 0; n < f.w * f.h; n++) { const m = f.data[n * 2] | (f.data[n * 2 + 1] >> 3) << 8; if (m) { const q = SL.mats[m].ramp[f.data[n * 2 + 1] & 7]; im.data[n * 4] = q[0]; im.data[n * 4 + 1] = q[1]; im.data[n * 4 + 2] = q[2]; im.data[n * 4 + 3] = 255; } } o.getContext('2d').putImageData(im, 0, 0); return [o, f.x, f.y]; }); draw(); } }); const draw = () => { const q = F[i]; x.clearRect(0, 0, w, h); x.drawImage(q[0], Math.round(w / 2 - ch.ox + q[1]), h - 4 - ch.oy + q[2]); }; c.step = ms => { if (!F) return; t += ms; let g = 0; while (t > L[i].d) { t -= L[i].d; i = (i + 1) % L.length; g = 1; } if (g) draw(); }; c.quit = () => A.forget(q => q === 'v:' + id); return c; };

  I.init = async () => {
    const root = document.documentElement.style, set = async (n, c, k) => root.setProperty(n, await url(k > 1 ? big(c, k) : c));
    await Promise.all([set('--wall', wall(), 2), set('--navy', plate('#1d3f73', '#f6f1e2'), 4), set('--navy2', plate('#1d3f73', '#f6f1e2', { chip: 1 }), 4), set('--navy3', plate('#1d3f73', '#f6f1e2', { chip: 2 }), 4), set('--red', plate('#a8261f', '#fff0d8', { chip: 3 }), 4), set('--cream', plate('#efe3c4', '#6d5a3c', { chip: 2 }), 4), set('--cream2', plate('#efe3c4', '#6d5a3c'), 4), set('--off', plate('#45444c', '#77747a', { chip: 1, flat: 1 }), 4), set('--sign', plate('#1d3f73', '#f6f1e2', { screw: 1, chip: 1 }), 4), set('--board', plate('#efe3c4', '#6d5a3c', { screw: 1, chip: 3 }), 4), set('--items', I.items(), 2)]);
  };
})();
