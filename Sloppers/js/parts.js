'use strict';
/* ===== 画面の部品の絵。小さな絵(24ドットの座標で書き、24か16ドットで描く)と、伸び縮みする枠 ===== */
(() => {
  const S = SLP, { Spr, R, star, petal, leaf, drop, oval, PI } = S.PX, I = S.ICONS, Q = PI / 4;
  const flat = (i, e) => ({ i, flat: 1, e }), tag = (s, r) => s.poly([4, 3, 20, 3, 20, 17, 12, 22, 4, 17], 1.6, r), slab = (s, r) => s.poly([2.6, 6, 6, 2.6, 18, 2.6, 21.4, 6, 21.4, 18, 18, 21.4, 6, 21.4, 2.6, 18], 1.6, r);
  const chest = (body, band, lid, more) => s => { s.poly([2, 11, 22, 11, 21, 21.6, 3, 21.6], 1.4, body).poly([2, 11, 3.4, 5, 7, 2.8, 17, 2.8, 20.6, 5, 22, 11], 1.4, lid || body).cap(2.4, 11.4, 21.6, 11.4, 1.1, band).cap(6, 4, 6, 21, 1, band).cap(18, 4, 18, 21, 1, band).poly([9.6, 9, 14.4, 9, 14.4, 15, 12, 17, 9.6, 15], 1, band).dot(12, 12, 1, R.night, flat(0)); more && more(s); };
  const orb = (s, r) => s.ell(12, 12, 9.4, 9.4, r), note = (s, x, y, r) => s.ell(x, y, 3, 2.3, r).cap(x + 2.4, y, x + 2.4, y - 11, .8, r);
  Object.assign(I, {
    /* ---------- クラス ---------- */
    'c:kn': s => s.poly([4, 11, 6, 5, 12, 2, 18, 5, 20, 11, 20, 21, 14, 21, 12, 17, 10, 21, 4, 21], 1.8, R.steel).cap(12, 2, 12, 12, 1, R.gold).cap(6, 12, 18, 12, 1.4, R.night, flat(0)),
    'c:wa': s => s.cap(6, 22, 17, 5, 1.3, R.wood).poly([11, 5, 17, 1.6, 22.4, 7, 21, 14, 15.4, 12.4], 1.8, R.steel).cap(20.6, 5.4, 20.4, 12, .6, R.white, flat(5)).dot(6, 22, 1.4, R.red),
    'c:as': s => s.poly([21.6, 2, 20, 9, 11, 16, 8.4, 13.4, 15, 4.4], 1.6, R.steel).cap(6, 11.6, 12.8, 18.4, 1.3, R.violet).cap(8.4, 15.6, 3.4, 20.6, 1.5, R.night).dot(3.2, 21, 1.6, R.violet),
    'c:ar': s => s.ring(6, 12, 11, 1.4, -1.25, 1.25, R.wood).cap(9.4, 1.8, 9.4, 22.2, .5, R.milk, flat(5)).cap(3, 12, 20, 12, .8, R.brass).poly([18.4, 8.8, 23, 12, 18.4, 15.2], .8, R.steel).poly([1.4, 9.4, 5, 12, 1.4, 14.6], .5, R.red),
    'c:me': s => s.cap(5, 19.4, 15, 9.4, 2, R.copper).ring(17.4, 6.8, 4.2, 1.8, -.3, 4.7, R.copper).dot(5, 19.6, 1.3, R.night, flat(0)),
    'c:wi': s => s.poly([12.4, 1.4, 18, 14.6, 6, 14.6, 9, 7], 1.6, R.dusk).poly(oval(10.6, 3.6, 12, 17), 1.4, R.dusk).cap(6.6, 14.4, 17.4, 14.4, 1, R.gold).poly(star(5, 2.6, 1.1, 0, 12, 9.6), .3, R.volt, flat(4, 1)),
    'c:pr': s => s.poly([12, 3, 16.6, 6, 18, 14, 21, 18, 3, 18, 6, 14, 7.4, 6], 1.8, R.gold).ell(12, 20, 2.4, 2, R.brass).ring(12, 3, 1.8, .8, -4, 4, R.brass).cap(6, 14.4, 18, 14.4, .6, R.brown, flat(1)),
    /* ---------- 種族 ---------- */
    'r:hu': s => s.cap(7.4, 14, 5, 8.6, 1.6, R.sand).cap(9.4, 11, 8.6, 4, 1.7, R.sand).cap(12.6, 11, 12.8, 3, 1.7, R.sand).cap(15.6, 11.4, 17, 4.6, 1.6, R.sand).cap(16.4, 17, 20.4, 11.6, 1.6, R.sand).ell(12, 16, 5.6, 5.8, R.sand),
    'r:dr': s => { for (const [x, y] of [[12, 5], [7, 10], [17, 10], [12, 14]]) s.poly([x - 4.6, y - 3, x + 4.6, y - 3, x + 4, y + 3, x, y + 7, x - 4, y + 3], 1.4, R.teal); },
    'r:mo': s => s.cap(6.6, 9, 3, 2.4, 1.6, R.bone).cap(17.4, 9, 21, 2.4, 1.6, R.bone).poly([5, 7, 19, 7, 20, 14, 12, 22.4, 4, 14], 1.8, R.violet).poly([7, 11, 11, 13.4, 7.6, 14.6], .1, R.volt, flat(4, 1)).poly([17, 11, 13, 13.4, 16.4, 14.6], .1, R.volt, flat(4, 1)),
    'r:fa': s => s.poly(leaf(12, 13, -2.4, 12, 4.6), 1.2, R.ice).poly(leaf(12, 13, -.74, 12, 4.6), 1.2, R.ice).poly(leaf(12, 14, 2.5, 9, 3.4), 1, R.mint).poly(leaf(12, 14, .64, 9, 3.4), 1, R.mint).cap(12, 8, 12, 20, 1.2, R.leaf),
    'r:be': s => s.ell(12, 16, 6.2, 5, R.wood).ell(4.8, 10.6, 2.4, 3.2, R.wood).ell(9.2, 6, 2.4, 3.4, R.wood).ell(14.8, 6, 2.4, 3.4, R.wood).ell(19.2, 10.6, 2.4, 3.2, R.wood),
    'r:mc': s => s.poly([12, 1.6, 21, 6.8, 21, 17.2, 12, 22.4, 3, 17.2, 3, 6.8], 2, R.steel).dot(12, 12, 4.6, R.night, flat(0)).ring(12, 12, 4.8, 1, -4, 4, R.iron),
    /* ---------- 能力 ---------- */
    's:hp': s => s.poly([12, 21.6, 3, 12.6, 2, 7.4, 6, 3.4, 10, 4, 12, 7, 14, 4, 18, 3.4, 22, 7.4, 21, 12.6], 2.2, R.blood).ell(7, 8, 1.6, 1.4, R.white, flat(5)),
    's:atk': s => s.poly([21.6, 1.8, 20.6, 7, 10.6, 17, 7, 13.4, 17, 3], 1.6, R.steel).cap(5, 12, 12, 19, 1.4, R.gold).cap(7.4, 16.6, 3, 21, 1.4, R.wood),
    's:def': s => s.poly([12, 1.8, 21, 5, 20, 14.4, 12, 22.4, 4, 14.4, 3, 5], 2.2, R.sea).poly([12, 6, 16.6, 7.6, 16, 13, 12, 17.4], .4, R.sky, flat(4)),
    's:int': s => s.poly([1.6, 12, 6, 7, 12, 5, 18, 7, 22.4, 12, 18, 17, 12, 19, 6, 17], 1.4, R.milk).dot(12, 12, 4.8, R.violet).dot(12, 12, 2, R.night, flat(0)).dot(10.4, 10.2, 1, R.white, flat(5)),
    's:res': s => s.poly([6, 2, 18, 2, 18, 22, 12, 18.6, 6, 22], 1.2, R.pale).poly(star(4, 5, 1.8, 0, 12, 9.6), .3, R.red).cap(8.4, 16, 15.6, 16, .5, R.brown, flat(1)),
    's:spd': s => s.poly([4, 11, 10, 11, 13, 15, 20, 16.4, 21.6, 20.6, 4, 20.6], 1.6, R.leaf).cap(4, 20.8, 21.6, 20.8, .9, R.brown).poly(leaf(9, 11, -2.5, 9.6, 2.5), .7, R.milk).poly(leaf(10, 10, -1.9, 9.4, 2.4), .7, R.milk),
    's:avd': s => { for (const [x, i] of [[17, 2], [12, 3]]) s.ell(x, 6.4, 2.8, 3, R.teal, flat(i - 1)).poly([x - 3, 10.4, x + 3, 10.4, x + 4, 21.6, x - 4, 21.6], .1, R.teal, flat(i - 1)); s.ell(7, 6, 3.2, 3.4, R.mint).poly([3.6, 10.2, 10.4, 10.2, 11.4, 21.8, 2.6, 21.8], 1.4, R.mint); },
    's:crt': s => s.dot(12, 12, 10, R.red).dot(12, 12, 7, R.milk).dot(12, 12, 4.2, R.red).dot(12, 12, 1.4, R.volt, flat(5)),
    's:crd': s => s.poly(star(8, 11, 4.8, 0, 12, 12), 1.2, R.orange).poly(star(4, 6.4, 2.4, 0, 12, 12), .6, R.volt, { e: 1 }),
    /* ---------- 攻撃の種類、技の種類 ---------- */
    phys: s => s.poly([5, 8, 8, 5, 18, 5, 20.4, 9, 19.6, 16, 15, 19, 8, 19, 4.6, 14.6], 2, R.sand).cap(9.6, 6, 9.6, 11, .5, R.brown, flat(1)).cap(13, 6, 13, 11, .5, R.brown, flat(1)).cap(16.4, 6.4, 16.4, 11, .5, R.brown, flat(1)).cap(5.4, 12.4, 12, 13.6, 1.8, R.sand).cap(9, 20.4, 16, 20.4, 1.5, R.red),
    magic: s => s.poly(star(4, 10.6, 3.4, 0, 12, 12), 1.2, R.sky, { e: 1 }).dot(5, 5, 1.4, R.ice, flat(5, 1)).dot(19.4, 19, 1.4, R.ice, flat(5, 1)),
    'k:0': s => s.cap(12, 21.6, 12, 11, 1.8, R.wood).poly([5, 3, 19, 3, 20.6, 7, 19, 11, 5, 11, 3.4, 7], 1.8, R.iron),
    'k:1': s => s.poly(petal(6, 10, .3, 0, 12, 12), 1.6, R.teal).dot(12, 12, 3.4, R.volt),
    'k:2': s => s.poly([13, 1.6, 17, 8, 21, 11, 19, 19, 12, 22.6, 5, 19, 3.4, 12, 8, 12.4, 8.6, 5], 2, R.fire2, { e: 1 }).poly([12.4, 10, 15.6, 15, 12, 20, 8.6, 16.4], .6, R.volt, flat(4, 1)),
    'k:3': s => s.ring(12, 12, 8.6, 1.6, -4, 4, R.brass).dot(12, 3.4, 2, R.teal).dot(4.6, 16.4, 2, R.teal).dot(19.4, 16.4, 2, R.teal).dot(12, 12, 3, R.gold),
    /* ---------- 素質 ---------- */
    't:0': s => s.poly([12, 21.6, 3, 12.6, 2, 7.4, 6, 3.4, 10, 4, 12, 7, 14, 4, 18, 3.4, 22, 7.4, 21, 12.6], 2.2, R.grass).cap(12, 9, 12, 16, 1.2, R.milk, flat(5)).cap(8.6, 12.4, 15.4, 12.4, 1.2, R.milk, flat(5)),
    't:1': s => s.cap(4, 12, 20, 12, 1.3, R.steel).poly([4.4, 4, 8.6, 4, 8.6, 20, 4.4, 20], 1.4, R.iron).poly([15.4, 4, 19.6, 4, 19.6, 20, 15.4, 20], 1.4, R.iron).poly([1.6, 7.4, 4, 7.4, 4, 16.6, 1.6, 16.6], .8, R.red).poly([20, 7.4, 22.4, 7.4, 22.4, 16.6, 20, 16.6], .8, R.red),
    't:2': s => { for (const [x, y] of [[3, 15], [12.4, 15], [7.4, 8.6], [16.6, 8.6]]) s.poly([x, y, x + 8.6, y, x + 8.6, y + 5.6, x, y + 5.6], 1.1, R.steel); s.poly([3, 2.4, 10.4, 2.4, 10.4, 7.6, 3, 7.6], 1.1, R.steel); },
    /* ---------- 戦闘の数字 ---------- */
    'n:dmg': s => s.poly(star(7, 11, 5.4, .2, 12, 12), 1.2, R.fire2).cap(8, 16, 16, 8, 1.3, R.milk, flat(5)), 'n:per': s => s.dot(12, 12, 9.8, R.brass).poly([12, 12, 12, 2.4, 20, 7, 21.6, 13, 17, 19.6], .6, R.red), 'n:dps': s => s.dot(12, 13, 9, R.iron).dot(12, 13, 6.4, R.milk, flat(4)).cap(12, 13, 15.6, 9, .8, R.red, flat(3)).cap(12, 2.4, 12, 4, 1.6, R.gold),
    'n:act': s => s.poly([4, 3, 13, 12, 4, 21], 1.4, R.sky).poly([12, 3, 21, 12, 12, 21], 1.4, R.sky), 'n:heal': s => slab(s, R.grass).cap(12, 7, 12, 17, 1.8, R.milk, flat(5)).cap(7, 12, 17, 12, 1.8, R.milk, flat(5)), 'n:sh': s => s.poly([12, 1.8, 21, 5, 20, 14.4, 12, 22.4, 4, 14.4, 3, 5], 2.2, R.glass).cap(8, 8, 8, 13, .8, R.white, flat(5)),
    'n:tk': s => s.poly([12, 1.8, 21, 5, 20, 14.4, 12, 22.4, 4, 14.4, 3, 5], 2.2, R.rust).ln([13, 3, 10, 8, 14, 12, 11, 20], .7, R.night, flat(0)), 'n:brk': s => { s.poly([3, 6, 11, 3, 9.6, 10, 11, 14, 8, 21, 3, 17], 1.4, R.milk).poly([14, 2.6, 21, 7, 20, 18, 12, 21.6, 14, 14, 12.6, 9], 1.4, R.milk); },
    /* ---------- 難度 ---------- */
    'd:0': s => tag(s, R.teal).cap(8, 10, 11, 13.6, 1.1, R.milk, flat(5)).cap(11, 13.6, 16.4, 7.6, 1.1, R.milk, flat(5)),
    'd:1': s => tag(s, R.copper).poly([12, 5.6, 15.6, 11, 12, 16.6, 8.4, 11], 1, R.volt), 'd:2': s => s.cap(5, 7, 1.8, 2.4, 1.3, R.bone).cap(19, 7, 22.2, 2.4, 1.3, R.bone) && tag(s, R.red).poly(star(4, 5.6, 2, 0, 12, 10.6), .8, R.gold),
    'd:3': s => { s.poly([4, 7, 3, 1.4, 8, 4.4, 12, .8, 16, 4.4, 21, 1.4, 20, 7], .9, R.gold); s.poly([4, 7, 20, 7, 20, 17, 12, 23, 4, 17], 1.6, R.night).dot(8.6, 12, 1.8, R.fire2, flat(4, 1)).dot(15.4, 12, 1.8, R.fire2, flat(4, 1)).cap(9, 17, 15, 17, .7, R.bone, flat(4)); },
    /* ---------- 闘技場の相手 ---------- */
    'g:0': s => s.poly([3, 15.6, 12, 9, 21, 15.6, 21, 20, 12, 13.6, 3, 20], 1, R.bronze), 'g:1': s => s.poly([3, 11.6, 12, 5, 21, 11.6, 21, 16, 12, 9.6, 3, 16], 1, R.steel).poly([3, 18.6, 12, 12, 21, 18.6, 21, 23, 12, 16.6, 3, 23], 1, R.steel), 'g:2': s => { for (const y of [0, 6.4, 12.8]) s.poly([3, 6.8 + y, 12, .4 + y, 21, 6.8 + y, 21, 11 + y, 12, 4.8 + y, 3, 11 + y], .9, R.gold); },
    /* ---------- 結果 ---------- */
    win: s => { for (let i = 0; i < 5; i++) for (const m of [-1, 1]) { const a = PI / 2 + m * (.35 + i * .5); s.poly(leaf(12 + Math.cos(a) * 9, 12 + Math.sin(a) * 9, a + m * 1.9, 6, 1.9), .6, R.leaf); } s.poly(star(5, 6, 2.7, 0, 12, 12), 1, R.gold); },
    first: s => s.poly([3, 18, 2, 6, 7.6, 11, 12, 3, 16.4, 11, 22, 6, 21, 18], 1.4, R.gold).cap(3.4, 20, 20.6, 20, 1.4, R.gold).dot(12, 14.6, 1.8, R.red).dot(2.4, 5, 1.4, R.sky).dot(12, 2.6, 1.6, R.sky).dot(21.6, 5, 1.4, R.sky),
    lose: s => s.cap(6, 22, 6, 11, 1.2, R.wood).cap(6, 11, 10, 3, 1.2, R.wood).poly([10, 3, 19, 8, 17, 11, 20, 15, 16, 14, 13, 17, 12, 13, 7.4, 10], 1, R.navy), back: s => s.cap(5, 22, 5, 2.4, 1.1, R.wood).poly([6, 3, 14, 4.4, 21, 3, 20, 8, 21, 13, 13, 12, 6, 14], 1.2, R.milk),
    /* ---------- 宝箱 ---------- */
    'x:0': chest(R.wood, R.iron), 'x:1': chest(R.iron, R.copper), 'x:2': chest(R.sea, R.steel), 'x:3': chest(R.red, R.gold), 'x:4': chest(R.dusk, R.gold, null, s => s.poly(star(4, 3.4, 1.2, 0, 5, 4), .1, R.volt, flat(5, 1))), 'x:o': s => s.poly([3, 4, 21, 4, 22, 9, 2, 9], 1.2, R.wood).poly([3, 9, 21, 9, 21, 13, 3, 13], .1, R.night, flat(0)).poly([2, 12.4, 22, 12.4, 21, 21.6, 3, 21.6], 1.4, R.wood).cap(6, 13, 6, 21, 1, R.iron).cap(18, 13, 18, 21, 1, R.iron),
    /* ---------- 設定と操作 ---------- */
    'm:bgm': s => { note(s, 5.4, 19, R.navy); note(s, 15.4, 17, R.navy); s.cap(8, 8.4, 18, 6.4, 1.3, R.navy); }, 'm:se': s => s.poly([2, 9, 6, 9, 13, 3.4, 13, 20.6, 6, 15, 2, 15], 1.4, R.brass).ring(13, 12, 4, .8, -1, 1, R.red).ring(13, 12, 8, .8, -1, 1, R.red),
    'm:cut': s => s.cap(11, 22, 14, 10, 1.4, R.wood).poly([6, 4, 18, 6.4, 21, 10, 17, 11.4, 5.4, 9], 1.4, R.steel).dot(4, 17, 1.6, R.steel).dot(6.6, 21, 1.4, R.copper), 'm:lamp': s => s.ring(12, 5, 3, .8, -3.4, .3, R.brass).poly([7, 6, 17, 6, 18.6, 9, 5.4, 9], 1, R.brass).poly([6.6, 9, 17.4, 9, 18.6, 18, 5.4, 18], .8, R.honey, { e: 1 }).poly([12, 10.6, 14.4, 14.4, 12, 17, 9.6, 14.4], .1, R.white, flat(5, 1)).cap(5, 20, 19, 20, 1.6, R.brass),
    'm:help': s => s.cap(12, 22, 12, 14, 1.3, R.wood).poly([3, 3, 21, 3, 21, 14.6, 3, 14.6], 1.4, R.sand).ln([9, 6.4, 13, 5.4, 14.4, 7.4, 12, 9.6], .9, R.brown, flat(1)).dot(12, 12, 1, R.brown, flat(1)), 'm:send': s => s.poly([3, 12, 21, 12, 21, 21.6, 3, 21.6], 1.4, R.wood).poly([12, 1, 18.4, 7.6, 14.4, 7.6, 14.4, 15, 9.6, 15, 9.6, 7.6, 5.6, 7.6], 1, R.grass),
    'm:recv': s => s.poly([3, 12, 21, 12, 21, 21.6, 3, 21.6], 1.4, R.wood).poly([12, 16, 18.4, 9, 14.4, 9, 14.4, 1.4, 9.6, 1.4, 9.6, 9, 5.6, 9], 1, R.sky), 'm:del': s => s.poly([5, 8, 19, 8, 17.6, 22, 6.4, 22], 1.4, R.iron).cap(4, 6, 20, 6, 1.3, R.steel).cap(10, 3, 14, 3, 1, R.steel).cap(9.6, 11, 10, 19, .5, R.night, flat(0)).cap(14.4, 11, 14, 19, .5, R.night, flat(0)),
    'm:save': s => s.poly([3, 3, 18, 3, 21, 6, 21, 21, 3, 21], 1.2, R.sea).poly([7, 3, 16, 3, 16, 9, 7, 9], .8, R.steel).poly([6, 12.6, 18, 12.6, 18, 21, 6, 21], .8, R.milk),
    /* ---------- 遊び方の項目 ---------- */
    'h:order': s => { for (const [y, r] of [[4.4, R.gold], [12, R.sky], [19.6, R.sky]]) s.dot(4.6, y, 2.2, r).cap(10, y, 20.6, y, 1.5, r); }, 'h:exp': s => s.poly([12, 2, 21, 12, 16, 12, 16, 21.4, 8, 21.4, 8, 12, 3, 12], 1.6, R.grass), 'h:loop': s => s.ring(12, 12, 8, 1.7, -2.4, 2.4, R.teal).poly([8.6, 2, 8.6, 11, 2.6, 7], .8, R.teal), 'h:reb': s => s.poly([12, 1.4, 16, 8, 22, 9, 18, 14, 19, 21.6, 12, 18, 5, 21.6, 6, 14, 2, 9, 8, 8], 1.4, R.rose).dot(12, 12, 2.6, R.volt),
    'h:lim': s => { for (const [y, r] of [[13, R.bronze], [7, R.steel], [1, R.gold]]) s.poly([12, y, 21, y + 5, 21, y + 9, 12, y + 4.6, 3, y + 9, 3, y + 5], 1, r); }, 'h:st': s => s.poly([2, 12, 7, 4, 12, 12, 7, 20], 1.4, R.teal).poly([12, 12, 17, 4, 22, 12, 17, 20], 1.4, R.violet), 'h:el': s => s.dot(12, 6.6, 4.6, R.fire2).dot(6.4, 16, 4.6, R.sky).dot(17.6, 16, 4.6, R.leaf),
    /* ---------- 編成と一覧 ---------- */
    'f:auto': s => s.poly(star(5, 10.6, 4.8, 0, 12, 12), 1.6, R.gold), 'f:pow': s => s.poly([13.6, 1.4, 5, 13, 11, 13, 9, 22.6, 19, 9.6, 12.6, 9.6], 1.2, R.volt), 'f:lv': s => s.poly([12, 2.6, 21.4, 11, 21.4, 15, 12, 7.6, 2.6, 15, 2.6, 11], 1, R.grass).poly([12, 10, 21.4, 18, 21.4, 22, 12, 14.6, 2.6, 22, 2.6, 18], 1, R.grass), 'f:rate': s => slab(s, R.iron).cap(8, 16.6, 16, 7.4, 1, R.volt, flat(4)).dot(8, 8, 2, R.volt, flat(4)).dot(16, 16, 2, R.volt, flat(4)),
    'f:none': s => s.ell(12, 7, 4, 4.4, R.stone).poly([4, 21.6, 5, 14.6, 9, 12, 15, 12, 19, 14.6, 20, 21.6], 1.4, R.stone), 'f:mile': s => s.cap(12, 22, 12, 9, 1.4, R.wood).poly([4, 3, 17, 3, 21.4, 7, 17, 11, 4, 11], 1.2, R.sand).cap(7, 7, 14, 7, .7, R.brown, flat(1)), 'f:set': s => { s.ring(8, 12, 5, 1.6, -4, 4, R.gold); s.ring(16, 12, 5, 1.6, -4, 4, R.steel); }
  });

  /* ---------- 16ドットの小さい絵 ---------- */
  const mem = new Map(), one = k => { let c = mem.get(k); if (c) return c; const s = new Spr(16, 24); (I[k] || I.coin)(s); c = s.done(); mem.set(k, c); return c; };
  const mini = (k, cls = '') => S.dom(one(k), 'im ' + cls);

  /* ---------- 伸び縮みする枠。1文字1ドットの絵を6倍にして、CSSの border-image へ渡す ---------- */
  const Z = 6, url = (rows, C) => { const w = rows[0].length, c = S.mkc(w * Z, rows.length * Z), x = c.getContext('2d'); rows.forEach((r, j) => [...r].forEach((v, i) => { if (C[v]) { x.fillStyle = C[v]; x.fillRect(i * Z, j * Z, Z, Z); } })); return `url(${c.toDataURL()})`; };
  /* 石のボタン。角を欠き、上に光、下に厚み、四隅に鋲 */
  const BTN = ['..OOOOOOOOOOOO..', '.OHHHHHHHHHHHHO.', 'OHhhhhhhhhhhhhHO', 'OhhdffffffffdhhO', 'OhdLffffffffLdhO', 'OhfffffffffffffO', 'OhfffffffffffffO', 'OhfffffffffffffO', 'OffffffffffffffO', 'OffffffffffffffO', 'OffffffffffffffO', 'OfffffffffffffsO', 'OsffffffffffffsO', 'OsssssssssssssSO', '.OSSSSSSSSSSSSO.', '..OOOOOOOOOOOO..'];
  const btn = (O, H, h, f, s, SS) => url(BTN.map(r => r.replace(/d/g, 's').replace(/L/g, 'H')), { O, H, h, f, s, S: SS });
  const DN = ['..OOOOOOOOOOOO..', '.OSSSSSSSSSSSSO.', 'OSssssssssssssSO', 'OsfsffffffffsfsO', 'OsfffffffffffffO', ...Array(7).fill('OffffffffffffffO'), 'OffffffffffffffO', 'OfffffffffffffhO', '.OhhhhhhhhhhhhO.', '..OOOOOOOOOOOO..'];
  const down = (O, h, f, s, SS) => url(DN, { O, h, f, s, S: SS });
  /* 黒鉄の札。四隅に真鍮 */
  const PLATE = ['.OOOOOOOOOO.', 'OBbKKKKKKbBO', 'ObKkkkkkkKbO', 'OKkkkkkkkkKO', 'OkkkkkkkkkkO', 'OkkkkkkkkkkO', 'OkkkkkkkkkkO', 'OkkkkkkkkkkO', 'OkkkkkkkkkkO', 'ObkkkkkkkkbO', 'OBbssssssbBO', '.OOOOOOOOOO.'];
  /* 札の仕切り。上の角を欠いた金の縁 */
  const TAB = ['..OOOOOOOO..', '.OYYYYYYYYO.', 'OYGGGGGGGGYO', 'OGgffffffgGO', 'OffffffffffO', 'OffffffffffO', 'OffffffffffO', 'OffffffffffO'];
  /* 選択の枠。四隅だけ太い金 */
  const PICK = ['GGGGGGGOOOGGGGGGG', 'GYYYYYGOOOGYYYYYG', 'GYYYYGO...OGYYYYG', 'GYYGO.......OGYYG', 'GYYO.........OYYG', 'GYG...........GYG', 'GGO...........OGG', 'OO.............OO', 'OO.............OO', 'OO.............OO', 'GGO...........OGG', 'GYG...........GYG', 'GYYO.........OYYG', 'GYYGO.......OGYYG', 'GYYYYGO...OGYYYYG', 'GYYYYYGOOOGYYYYYG', 'GGGGGGGOOOGGGGGGG'];
  /* 棒の受け。両端に金具 */
  const BAR = ['.OOOOOOOOOO.', 'OMmOaaaaOmMO', 'OmmObbbbOmmO', 'OmmObbbbOmmO', 'OmsObbbbOsmO', '.OOOOOOOOOO.'];
  /* 見出しの頭に打つ鋲 */
  const RIV = ['.OOOO.', 'OHGGGO', 'OGGGgO', 'OGGggO', 'OGgggO', '.OOOO.'];
  /* 地の石目。ごく薄い欠けと筋だけ */
  const grain = () => { const n = 64, r = S.seeded(77), g = Array.from({ length: n }, () => Array(n).fill('.')); for (let i = 0; i < 15; i++) { const x = r() * n | 0, y = r() * n | 0, l = 1 + (r() * 4 | 0), v = r() < .6 ? 'a' : 'b'; for (let j = 0; j < l; j++) g[y][(x + j) % n] = v; if (l > 2 && r() < .5) g[(y + 1) % n][(x + l) % n] = v; } return g.map(q => q.join('')); };
  const FRAME = {
    'b0': () => btn('#3A423E', '#C3CABF', '#A9B2A6', '#89938A', '#69736B', '#525B55'), 'b0d': () => down('#3A423E', '#98A298', '#7C867D', '#66706A', '#515A54'),
    'b1': () => btn('#3E100A', '#F0A070', '#D8603F', '#B83A22', '#8C2212', '#6A170B'), 'b1d': () => down('#3E100A', '#C2482E', '#A02E19', '#80200F', '#64160A'),
    'b2': () => btn('#132A28', '#9CC8B8', '#619388', '#3D6B66', '#2A4E4A', '#1D3A37'), 'b2d': () => down('#132A28', '#4A7A74', '#335C57', '#284A46', '#1D3835'),
    'b3': () => btn('#26070E', '#C98088', '#9A4452', '#6E2130', '#4E1420', '#3A0D17'), 'b3d': () => down('#26070E', '#7C2C3C', '#5E1A28', '#4A121E', '#380C16'),
    'b4': () => btn('#4A3208', '#FFF0B8', '#F6CC62', '#E0A32A', '#B27A18', '#8C5C10'), 'bx': () => down('#969D92', '#C9CDC1', '#BABFB2', '#A8AEA2', '#A0A69A'),
    'plate': () => url(PLATE, { O: '#0F1417', B: '#E0A32A', b: '#8C5C10', K: '#46535A', k: '#262E33', s: '#171D20' }), 'tab': () => url(TAB, { O: '#20262A', Y: '#FFD879', G: '#E0A32A', g: '#B27A18', f: '#D9DCD2' }), 'cell': () => url(['.OOOOOOOOOO.', 'OssssssssssO', 'OsffffffffhO', 'OsffffffffhO', 'OsffffffffhO', 'OhhhhhhhhhhO', '.OOOOOOOOOO.'], { O: '#A2A99C', s: '#BCC1B4', f: '#D2D6CA', h: '#ECEEE6' }),
    'pick': () => url(PICK, { O: '#8A5A10', G: '#C8861A', Y: '#FFD879' }), 'bar': () => url(BAR, { O: '#2A3236', M: '#D8DDD0', m: '#98A297', s: '#6C766F', a: '#5E6862', b: '#7C857E' }),
    'riv': () => url(RIV, { O: '#4A3208', H: '#FFF6CC', G: '#E0A32A', g: '#A66F14' }), 'grain': () => url(grain(), { a: '#CFD3C7', b: '#E2E5DA' })
  };
  const paint = () => { const r = document.documentElement.style; for (const k in FRAME) r.setProperty('--p-' + k, FRAME[k]()); };

  /* ---------- 絵のある空き画面。72×40ドット ---------- */
  const scenes = {
    /* 装備が無い時の空の棚 */
    shelf: s => { for (const x of [7, 65]) s.cap(x, 6, x, 39, 1.6, R.wood); for (const y of [13, 26, 38]) s.cap(5, y, 67, y, 1.5, R.wood); s.cap(16, 24, 25, 15.6, .8, R.stone).cap(17, 17, 24, 24, .8, R.stone); s.poly([44, 20, 54, 20, 53, 24.6, 45, 24.6], .8, R.rust).poly([32, 33, 38, 33, 38, 36.6, 32, 36.6], .8, R.iron).ring(56, 32, 3.4, .8, -4, 4, R.iron); s.ln([60, 6, 64, 10, 60, 13], .4, R.milk, flat(4)); },
    /* 相手が決まる前の闘技場の札掛け */
    ring: s => { s.cap(4, 34, 68, 34, 1.4, R.sand).cap(10, 34, 10, 8, 1.4, R.wood).cap(62, 34, 62, 8, 1.4, R.wood).cap(8, 9, 64, 9, 1.3, R.wood); for (const [x, r] of [[20, R.red], [36, R.iron], [52, R.sea]]) { s.cap(x, 9, x, 14, .6, R.milk).poly([x - 5, 14, x + 5, 14, x + 5, 25, x, 28.4, x - 5, 25], 1, r); s.ln([x - 2, 18, x + 1.6, 17, x + 1.4, 20, x, 22], .8, R.milk, flat(5)).dot(x, 24.4, .8, R.milk, flat(5)); } }
  };
  class Wide extends Spr { constructor(w, H) { super(w, w); this.H = H; } }
  const scene = k => { const q = 'sc' + k; let c = mem.get(q); if (!c) { const s = new Wide(72, 40); scenes[k](s); const a = s.done(); c = S.mkc(72, 42); c.getContext('2d').drawImage(a, 0, 0); mem.set(q, c); } return S.dom(c, 'scn'); };
  Object.assign(S, { mini, scenePic: scene, paintParts: paint, FRAMES: FRAME, SCENES: scenes });
})();
