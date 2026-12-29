/* 育成と持ち物。記録（1つの大きな入れ物 G）の中身と、それを変える決まりは、全部ここにある。画面にも舞台にも触らない。
   G の形は fresh() を見る。画面から変える時は、必ずここの関数を通す（足りない時は false を返して、何も変えない） */
var Sodachi = (function () {
  'use strict';
  var S = Suuchi, UP = S.UP, num = S.num, G = null, dirty = true, cache = {}, news = [];
  function hero() { return { lv: 1, xp: 0, r: 0, b: 0, s: 0, sk: [1, 1, 1, 1, 1, 1], bd: [0, 0, 0], solo: 0 }; }
  function fresh() {
    var g = { v: 1, t: 0, born: 0, money: 200, stone: 100, scroll: 5, mark: 0, mats: S.MAT.map(function () { return 0; }), heroes: {}, team: S.START.slice(), slots: 4, pull: { n: 0, dry: 0, pick: 0, picks: 0, seed: (Math.random() * 4294967295) >>> 0 },
      at: [Chiri.start.i, Chiri.start.j], camp: [Chiri.start.i, Chiri.start.j], goal: null, camps: [[Chiri.start.i, Chiri.start.j]], ease: 1, off: -1, seen: {}, bosses: S.FOE.map(function () { return 0; }), marks: S.FOE.map(function () { return 0; }), lands: S.FOE.map(function () { return 0; }),
      dex: S.FOES.map(function () { return 0; }), tower: { best: 0 }, count: { win: 0, lose: 0, kill: 0, brk: 0, site: 0, find: 0, out: 0, pull: 0, reborn: 0, solo: 0, walk: 0, crit: 0 }, feat: {}, look: { type: 0 } };
    S.START.forEach(function (id) { g.heroes[id] = hero(); }); return g;
  }
  function bind(g) { G = g; dirty = true; cache = {}; news = []; }
  function touch() { dirty = true; cache = {}; }
  function has(id) { return !!G.heroes[id]; }

  /* ===== 1人の強さ ===== */
  function cap(h) { return S.CAP + S.STEP * h.r; }
  function breakUp(no, b) { var r = S.HERO[no].r; return S.HEAD[r] + S.BREAKS[r] * b / S.BREAK; }
  /* 能力の数字。level などを変えた時の値を見たい時は、h に写しを渡す */
  function stat(id, h) {
    h = h || G.heroes[id]; if (h === G.heroes[id] && cache[id]) return cache[id];
    var H = S.BY[id], M = Math.pow(UP, h.lv - 1 + breakUp(H.no, h.b) + S.SOUL * h.r), add = { pow: 0, hp: 0, def: 0, res: 0, spd: 0, avd: 0, crt: 0, crtd: 0, brk: 0, gain: 0, heal: 0, ward: 0, cut: 0, dmg: 0 }, o = {}, i;
    S.ARM.forEach(function (arm, a) { for (var n = 0; n < h.bd[a]; n++) add[arm[n][0]] += arm[n][1]; });
    var self = { hp: 0, atk: 0, def: 0, int: 0, res: 0, spd: 0, avd: 0, crt: 0, crtd: 0, brk: 0, gain: 0, heal: 0, ward: 0, cut: 0, dmg: 0 };
    H.p.forEach(function (p, n) { if (p.w === 'always') for (var k in p.st) self[k] += p.st[k] * skillUp(h.sk[3 + n]); });
    var board = { hp: add.hp, atk: add.pow, def: add.def, int: add.pow, res: add.res };
    S.KEYS.forEach(function (k, n) {
      var v = H.st[n]; if (n < 5) o[k] = (k === 'hp' ? 10 : 1) * v * M * (1 + board[k] / 100) * (1 + self[k] / 100); else o[k] = v + add[k] + self[k] + (k === 'crtd' ? 10 * h.r + 4 * h.b : 0);
    });
    ['brk', 'gain', 'heal', 'ward', 'cut', 'dmg'].forEach(function (k) { o[k] = add[k] + self[k]; }); o.sk = h.sk; o.crt = Math.min(100, o.crt); o.avd = Math.min(60, o.avd);
    if (h === G.heroes[id]) cache[id] = o; return o;
  }
  function skillUp(l) { return 1 + 0.05 * (l - 1); }
  /* 総合力。攻めと守りを掛けて、平方根を取った物 */
  function power(id, h) {
    var o = stat(id, h), H = S.BY[id], hh = h || G.heroes[id], main = H.kind === 'm' ? o.int : o.atk, sk = 0; for (var i = 0; i < 6; i++) sk += skillUp(hh.sk[i]) / 6;
    var off = main * sk * (1 + o.crt / 100 * (o.crtd / 100 - 1) * 0.5) * o.spd / 100, def = o.hp / 10 * Math.pow(o.def * o.res, 0.25) / 10 / Math.max(0.4, 1 - o.avd / 100); return Math.sqrt(off * Math.pow(def, 0.6667 * 2)) * 1.0;
  }
  /* 強さの目盛り（敵のレベルと同じ物差し） */
  var base = null; function grade(id, h) { if (base === null) { base = 0; S.START.forEach(function (i) { base += Math.log(power(i, hero())) / 4; }); } return 1 + (Math.log(power(id, h)) - base) / Math.log(UP) / 1.5; }
  function teamGrade() { var s = 0; G.team.forEach(function (id) { s += grade(id); }); return s / G.team.length + (G.team.length - 4) * 2.2; }
  function total(id, h) { return num(power(id, h) * 3); }

  /* ===== 経験とレベル ===== */
  function hours(r) { return 9.5 * Math.pow(1.28, Math.min(r, 9)) * Math.pow(1.56, Math.max(0, r - 9)); }      // 転生 r 回目の人が、上限まで育つのに掛かる時間の目安
  function ref(l, r) { var u = r + l / (S.CAP + S.STEP * r); return l + S.SOUL * r + 95 * (1 - Math.exp(-u / 7)) + 9 * Math.min(1, u); }      // その頃の隊が相手にしているはずの、敵のレベル
  function need(id, h) { h = h || G.heroes[id]; var l = h.lv, c = S.CAP + S.STEP * h.r, w = (0.25 + 1.75 * Math.pow(l / c, 1.2)) / (0.25 + 1.75 / 2.2) / c; return num(foeXp(ref(l, h.r)) * w * hours(h.r) * PER * S.NEED[S.BY[id].r]); }
  var PER = 140;                                              // 1時間に戦う数の目安
  function foeXp(lv) { return 10 * Math.pow(1.045, lv); }
  /* 経験を配る。隊の人は全部、待っている人は半分。レベルが上がった人の一覧を返す */
  function learn(xp, only) {
    var up = []; for (var id in G.heroes) { var h = G.heroes[id], c = cap(h), k = only ? (id === only ? 1 : 0) : G.team.indexOf(id) >= 0 ? 1 : 0.5; if (!k || h.lv >= c) continue; h.xp += xp * k; var was = h.lv, n; while (h.lv < c && h.xp >= (n = need(id, h))) { h.xp -= n; h.lv++; } if (h.lv >= c) h.xp = 0; if (h.lv !== was) up.push(id); }
    if (up.length) touch(); return up;
  }

  /* ===== 育てる ===== それぞれ、値段 cost と、行う do がある。値段は { money, scroll, mats: [種類, 数], shard } */
  function can(c, id) { return !!c && (c.money || 0) <= G.money && (c.scroll || 0) <= G.scroll && (!c.mat || G.mats[c.mat[0]] >= c.mat[1]) && (!c.shard || G.heroes[id].s >= c.shard); }
  function pay(c, id) { if (!can(c, id)) return false; G.money -= c.money || 0; G.scroll -= c.scroll || 0; if (c.mat) G.mats[c.mat[0]] -= c.mat[1]; if (c.shard) G.heroes[id].s -= c.shard; touch(); return true; }
  function breakCost(id) { var h = G.heroes[id]; if (h.b >= S.BREAK) return null; var n = h.b + 1; return { shard: num(S.SHARD[S.BY[id].r] * n * n), money: num(60 * Math.pow(3.1, h.b)) }; }
  function doBreak(id) { if (!pay(breakCost(id), id)) return false; G.heroes[id].b++; return true; }
  function skillCost(id, n) { var l = G.heroes[id].sk[n]; if (l >= S.SKILL) return null; return { scroll: num(Math.pow(1.41, l - 1) + l - 1), money: num(30 * Math.pow(1.78, l - 1)) }; }
  function doSkill(id, n) { if (!pay(skillCost(id, n), id)) return false; G.heroes[id].sk[n]++; return true; }
  function boardCost(id, a) { var h = G.heroes[id], n = h.bd[a]; if (n >= 13) return null; return { mat: [Math.min(11, Math.floor((n + a * 0.34) * 12 / 13)), num(6 * Math.pow(1.74, n))], money: num(45 * Math.pow(2.65, n)) }; }
  function doBoard(id, a) { if (!pay(boardCost(id, a), id)) return false; G.heroes[id].bd[a]++; return true; }
  function bornCost(id) { var h = G.heroes[id]; if (h.r >= S.MAXR || h.lv < cap(h)) return null; return { money: num(1500 * Math.pow(2.1, h.r)) }; }
  function doBorn(id) { if (!pay(bornCost(id), id)) return false; var h = G.heroes[id]; h.r++; h.lv = 1; h.xp = 0; G.count.reborn++; touch(); return true; }
  /* 今できる育成が、いくつあるか。印を出すのに使う */
  function chances(id) { var n = 0, i; if (can(breakCost(id), id)) n++; for (i = 0; i < 6; i++) if (can(skillCost(id, i), id)) n++; for (i = 0; i < 3; i++) if (can(boardCost(id, i), id)) n++; if (can(bornCost(id), id)) n++; return n; }
  /* 転生のほかを、安い物から順に、できるだけ行う。行った数を返す。ほかの人の分を残すため、使うのは持ち分の part まで */
  function bulk(id) {
    var n = 0, i, f = { m: G.money, s: G.scroll }; for (var guard = 0; guard < 400; guard++) {
      var best = null; function look(c, f2) { if (can(c, id)) { var v = (c.money || 0) / (G.money + 1) + (c.scroll || 0) / (G.scroll + 1) * 0.6; if (!best || v < best.v) best = { v: v, f: f2 }; } }
      look(breakCost(id), function () { doBreak(id); }); for (i = 0; i < 6; i++) (function (i) { look(skillCost(id, i), function () { doSkill(id, i); }); })(i); for (i = 0; i < 3; i++) (function (i) { look(boardCost(id, i), function () { doBoard(id, i); }); })(i);
      if (!best) break; best.f(); n++;
    } return n;
  }

  /* ===== 隊 ===== */
  function joinable() { return Math.min(8, G.slots); }
  function setTeam(list) { var seen = {}, l = list.filter(function (id) { if (!has(id) || seen[id]) return false; return seen[id] = true; }).slice(0, joinable()); if (!l.length) return false; G.team = l; touch(); return true; }
  /* 役目の釣り合いを見て、強い順に組む。守りと癒しを先に1人ずつ、残りは強い順 */
  function bestTeam() {
    var ids = Object.keys(G.heroes).sort(function (a, b) { return grade(b) - grade(a); }), out = [], n = joinable(); function take(role, lim) { for (var i = 0; i < ids.length; i++) if (S.BY[ids[i]].role === role && out.indexOf(ids[i]) < 0 && grade(ids[i]) > grade(ids[0]) - lim) { out.push(ids[i]); return; } }
    take('癒し', 40); if (n > 4) take('守り', 30); if (n > 5) take('崩し', 24); if (n > 6) take('弱らせ', 20); if (n > 7) take('支え', 20); ids.forEach(function (id) { if (out.length < n && out.indexOf(id) < 0) out.push(id); }); return out;
  }

  /* ===== 召喚 =====
     80回続けて UR 以上が出なければ、次は必ず UR 以上。300回ごとに、好きな1人を選べる */
  var COST = 10, DRY = 80, PICK = 300, DUP = 10;
  function dice() { var p = G.pull, t = p.seed = (p.seed + 0x6D2B79F5) >>> 0; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  function add(id) { var h = G.heroes[id], isNew = !h; if (isNew) { h = G.heroes[id] = hero(); var lv = 0; G.team.forEach(function (t) { lv += G.heroes[t].r ? S.CAP : G.heroes[t].lv; }); h.lv = Math.max(1, Math.min(S.CAP, Math.floor(lv / G.team.length * 0.8))); if (G.team.length < joinable()) G.team.push(id); touch(); } else if (h.b >= S.BREAK) G.mark += 2; else h.s += DUP; return isNew; }
  function summon(n) {
    if (G.stone < COST * n) return null; G.stone -= COST * n; var out = [];
    for (var i = 0; i < n; i++) {
      var p = G.pull, v = dice() * 100, r = 0; p.n++; p.dry++; p.pick++; while (r < 6 && v >= S.RATE[r]) { v -= S.RATE[r]; r++; } if (p.dry >= DRY && r < 4) { v = dice() * 5; r = v < 3.5 ? 4 : v < 4.7 ? 5 : 6; } if (r >= 4) p.dry = 0; if (p.pick >= PICK) { p.pick -= PICK; p.picks++; }
      var l = S.HERO.filter(function (h) { return h.r === r; }), h = l[Math.min(2, Math.floor(dice() * 3))]; out.push({ id: h.id, isNew: add(h.id) });
    }
    G.count.pull += n; return out;
  }
  function choose(id) { if (!G.pull.picks || !S.BY[id]) return null; G.pull.picks--; return { id: id, isNew: add(id) }; }

  /* ===== 交換所 ===== 素材の棚と、挑戦の印の棚。在庫も期限も無い */
  function shopA() {
    var lv = Math.max(1, G.ease), m = Math.pow(1.03, lv); return [
      { id: 'scroll', name: '技の巻', n: 5, cost: { money: num(150 * m) }, give: function () { G.scroll += 5; } }
    ].concat(S.MAT.map(function (name, i) { return { id: 'mat' + i, name: name, n: 1, mat: i, cost: { any: 4 }, give: function () { G.mats[i] += 1; }, hide: !G.lands[i] }; })).filter(function (x) { return !x.hide; });
  }
  /* いちばん余っている素材から、4つを出す */
  function spare(i) { var b = -1; G.mats.forEach(function (n, k) { if (k !== i && n >= 4 && (b < 0 || n > G.mats[b])) b = k; }); return b; }
  function buyMat(i, times) { var n = 0; for (; n < times; n++) { var k = spare(i); if (k < 0) break; G.mats[k] -= 4; G.mats[i]++; } if (n) touch(); return n; }
  function buyScroll(times) { var c = shopA()[0].cost.money, n = Math.min(times, Math.floor(G.money / c)); if (n < 1) return 0; G.money -= c * n; G.scroll += 5 * n; touch(); return n; }
  var SHARDCOST = [2, 3, 4, 6, 10, 18, 28];
  function buyShard(id, times) { var c = SHARDCOST[S.BY[id].r], n = Math.min(times, Math.floor(G.mark / c)); if (n < 1 || !has(id)) return 0; G.mark -= c * n; G.heroes[id].s += n; touch(); return n; }
  function buyStone(times) { var n = Math.min(times, Math.floor(G.mark / 12)); if (n < 1) return 0; G.mark -= 12 * n; G.stone += 10 * n; return n; }

  /* ===== 歩いた所 ===== 広場 32×32 ごとに、1つの札（1024の印）を持つ */
  function bit(i, j) { var a = i >> 5, b = j >> 5; return [a + ',' + b, (j & 31) * 32 + (i & 31)]; }
  function known(i, j) { var q = bit(i, j), m = G.seen[q[0]]; return !!m && !!(m[q[1] >> 3] & 1 << (q[1] & 7)); }
  function mark(i, j) { var q = bit(i, j), m = G.seen[q[0]] || (G.seen[q[0]] = new Uint8Array(128)); if (m[q[1] >> 3] & 1 << (q[1] & 7)) return false; m[q[1] >> 3] |= 1 << (q[1] & 7); G.count.site++; return true; }

  /* ===== もらう ===== 何をもらったかを返す { xp, money, scroll, stone, mat: [種類, 数], mark, up: レベルが上がった人 } */
  function rich(lv) { return Math.pow(1.03, lv); }
  function reward(o) { G.money += o.money || 0; G.scroll += o.scroll || 0; G.stone += o.stone || 0; G.mark += o.mark || 0; if (o.mat) G.mats[o.mat[0]] += o.mat[1]; if (o.xp) o.up = learn(o.xp, o.only); return o; }
  function winField(site, foes, rnd) {
    rnd = rnd || Math.random; var lv = site.lv, first = mark(site.i, site.j), n = 0, gold = false; foes.forEach(function (f) { G.dex[f.no]++; G.count.kill++; n += f.rank === 1 ? 2 : f.rank === 2 ? 8 : 1; if (f.rank === 3) gold = true; }); G.count.win++; if (site.out) G.count.out++;
    var boss = site.kind === 'lair', o = { xp: foeXp(lv) * n / 5, money: num(9 * rich(lv) * n / 5 * (0.8 + rnd() * 0.4)), mat: [site.land, 1 + (rnd() < 0.5 ? 1 : 0) + (boss ? 6 : 0)], scroll: rnd() < 0.2 ? 1 : 0, stone: first ? 1 : 0, first: first };
    if (gold) { o.scroll += 5; o.stone += 10; } if (boss) { var b = G.bosses[site.land]++; if (!b && !site.out) { o.stone += 100; o.beat = true; } else o.stone += 5; o.scroll += 3; }
    if (site.kind === 'mark') { var m = 1 << site.no; if (!(G.marks[site.land] & m) && !site.out) { G.marks[site.land] |= m; o.stone += 30; o.found = true; } } return unlock(reward(o));
  }
  function winFind(site) { var first = mark(site.i, site.j); G.count.find++; return unlock(reward({ stone: first ? 6 : 0, scroll: first ? 3 : 1, money: num(20 * rich(site.lv)), mat: [site.land, first ? 4 : 2], first: first })); }
  function floorLv(f) { return Math.round(6 + f * 0.8 + (f % 10 === 0 ? 3 : 0)); }
  function winTower(f, foes) { foes.forEach(function (x) { G.dex[x.no]++; G.count.kill++; }); var first = f > G.tower.best, o = { xp: foeXp(floorLv(f)) * 0.8, money: num(6 * rich(floorLv(f))) }; if (first) { G.tower.best = f; o.mark = f % 10 ? 2 + Math.floor(f / 50) : 8 + Math.floor(f / 15); o.stone = f % 10 ? 1 : 15; o.scroll = f % 10 ? 0 : 3; o.first = true; } return unlock(reward(o)); }
  function soloLv(id, n) { return Math.round(4 + n * 3.2); }
  function winSolo(id, n, foes) { foes.forEach(function (x) { G.dex[x.no]++; G.count.kill++; }); var h = G.heroes[id], o = { xp: foeXp(soloLv(id, n)) * 0.6, only: id }; if (n > h.solo) { h.solo = n; G.count.solo++; o.mark = 1 + Math.floor(n / 20); o.stone = 1; o.shard = num([5, 4, 3.5, 3, 2, 1.2, 1][S.BY[id].r] * (1 + n / 40)); h.s += o.shard; o.first = true; } return unlock(reward(o)); }
  function lose() { G.count.lose++; }

  /* ===== 開く物 ===== */
  var DOORS = [
    { id: 'five', s: '5人目の枠', text: '隊に5人目を入れられる', ask: '隊の平均レベル 10', ok: function (g) { return mean(g) >= 10; } }, { id: 'tower', s: '果てなき塔', text: '果てなき塔に登れる', ask: '隊の平均レベル 14', ok: function (g) { return mean(g) >= 14; } },
    { id: 'solo', s: '一人旅', text: '一人旅に出られる', ask: '隊の平均レベル 20', ok: function (g) { return mean(g) >= 20; } }, { id: 'six', s: '6人目の枠', text: '隊に6人目を入れられる', ask: '切り株のぬしを倒す', ok: function (g) { return g.bosses[0] > 0; } },
    { id: 'seven', s: '7人目の枠', text: '隊に7人目を入れられる', ask: '灯台荒らしを倒す', ok: function (g) { return g.bosses[1] > 0; } }, { id: 'eight', s: '8人目の枠', text: '隊に8人目を入れられる', ask: 'プールの居残りを倒す', ok: function (g) { return g.bosses[2] > 0; } }
  ];
  function mean(g) { var s = 0; g.team.forEach(function (id) { s += g.heroes[id].lv + g.heroes[id].r * 100; }); return s / g.team.length; }
  function open(id) { return !!G.feat['d_' + id]; }
  function unlock(o) { DOORS.forEach(function (d) { if (!G.feat['d_' + d.id] && d.ok(G)) { G.feat['d_' + d.id] = 1; if (d.id === 'five' || d.id === 'six' || d.id === 'seven' || d.id === 'eight') G.slots = Math.min(8, G.slots + 1); (o.doors = o.doors || []).push(d); } }); return o; }

  /* ===== 節目 ===== 数が届くと、召喚石をもらえる。次の数は、いつまでも続く */
  function lad(a) { return function (n) { return n < a.length ? a[n] : a[a.length - 1] * Math.pow(2, n - a.length + 1); }; }
  var FEATS = [
    { id: 'kill', name: '倒した敵', unit: '匹', at: lad([20, 100, 300, 1000, 3000, 10000, 30000, 100000]), now: function () { return G.count.kill; } }, { id: 'site', name: '歩いた場所', unit: 'か所', at: lad([5, 20, 50, 100, 200, 400, 800, 1500, 3000]), now: function () { return G.count.site; } },
    { id: 'brk', name: '守りを崩した', unit: '回', at: lad([10, 50, 200, 1000, 5000, 20000]), now: function () { return G.count.brk; } }, { id: 'lv', name: '一番高いレベル', unit: '', at: lad([10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 120, 140, 160, 180, 200, 220, 240, 260, 280, 300]), end: 20, now: function () { var m = 0; for (var i in G.heroes) m = Math.max(m, G.heroes[i].lv); return m; } },
    { id: 'hero', name: '出会った冒険者', unit: '人', at: lad([6, 8, 10, 12, 14, 16, 18, 19, 20, 21]), end: 10, now: function () { return Object.keys(G.heroes).length; } }, { id: 'pull', name: '召喚した回数', unit: '回', at: lad([10, 50, 100, 300, 600, 1000, 2000, 5000]), now: function () { return G.count.pull; } },
    { id: 'tower', name: '塔で登った階', unit: '階', at: lad([5, 10, 20, 30, 50, 75, 100, 150, 200, 300, 400, 500, 600, 800, 1000]), now: function () { return G.tower.best; } }, { id: 'solo', name: '一人旅で越えた道', unit: '本', at: lad([3, 10, 30, 60, 100, 200, 400, 800, 1500]), now: function () { return G.count.solo; } },
    { id: 'mark', name: '見つけた名所', unit: 'か所', at: lad([1, 3, 6, 9, 12, 18, 24, 30, 36]), end: 9, now: function () { var n = 0; G.marks.forEach(function (m) { n += (m & 1) + (m >> 1 & 1) + (m >> 2 & 1); }); return n; } }, { id: 'boss', name: '倒した主', unit: '種', at: lad([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]), end: 12, now: function () { return G.bosses.filter(Boolean).length; } },
    { id: 'born', name: '転生した回数', unit: '回', at: lad([1, 3, 8, 15, 30, 60, 100, 150, 210, 300, 420]), end: 11, now: function () { return G.count.reborn; } }, { id: 'dex', name: '図鑑にのった敵', unit: '種', at: lad([5, 10, 15, 20, 30, 40, 50, 61]), end: 8, now: function () { return G.dex.filter(Boolean).length; } },
    { id: 'time', name: '旅をした時間', unit: '時間', at: lad([1, 3, 6, 10, 20, 40, 70, 100, 200, 400, 700, 1000, 2000]), now: function () { return Math.floor(G.t / 3600); } }, { id: 'out', name: '外縁で勝った', unit: '回', at: lad([1, 20, 100, 500, 2000, 10000]), now: function () { return G.count.out; } }
  ];
  function feat(f) { var n = G.feat[f.id] || 0, done = f.end && n >= f.end; return { n: n, done: done, at: done ? f.at(f.end - 1) : f.at(n), now: f.now(), gift: 10 + Math.min(40, n * 5) }; }
  /* 冒険の画面に1行だけ出す、次の目標。まだ開いていない物が先。全部開いたら、一番届きそうな節目。届くまでは同じ物を出し続ける */
  var aimed = null;
  function aim() {
    var d = DOORS.filter(function (d) { return !G.feat['d_' + d.id]; })[0]; if (d) return '次：' + d.s + '　' + d.ask;
    function left(f) { var q = feat(f); return !q.done && q.now < q.at; } if (!aimed || !left(aimed)) { aimed = null; var top = -1; FEATS.forEach(function (f) { if (!left(f)) return; var q = feat(f), r = q.now / q.at; if (r > top) { top = r; aimed = f; } }); }
    if (!aimed) return ''; var q = feat(aimed); return '次：' + aimed.name + '　' + Moji.short(q.now) + '/' + Moji.short(q.at) + aimed.unit;
  }
  function claimable() { var c = 0; FEATS.forEach(function (f) { var q = feat(f); if (!q.done && q.now >= q.at) c++; }); return c; }
  function claim() { var s = 0; FEATS.forEach(function (f) { for (var k = 0; k < 40; k++) { var q = feat(f); if (q.done || q.now < q.at) break; s += q.gift; G.feat[f.id] = q.n + 1; } }); G.stone += s; return s; }

  return { fresh: fresh, hero: hero, bind: bind, get G() { return G; }, touch: touch, has: has, cap: cap, stat: stat, skillUp: skillUp, power: power, total: total, grade: grade, teamGrade: teamGrade, need: need, foeXp: foeXp, learn: learn, can: can, breakCost: breakCost, doBreak: doBreak, skillCost: skillCost, doSkill: doSkill, boardCost: boardCost, doBoard: doBoard, bornCost: bornCost, doBorn: doBorn, chances: chances, bulk: bulk,
    joinable: joinable, setTeam: setTeam, bestTeam: bestTeam, COST: COST, DRY: DRY, PICK: PICK, summon: summon, choose: choose, shopA: shopA, buyMat: buyMat, buyScroll: buyScroll, SHARDCOST: SHARDCOST, buyShard: buyShard, buyStone: buyStone, spare: spare, known: known, mark: mark, winField: winField, winFind: winFind, winTower: winTower, floorLv: floorLv, soloLv: soloLv, winSolo: winSolo, lose: lose, DOORS: DOORS, open: open, mean: function () { return mean(G); }, FEATS: FEATS, feat: feat, claimable: claimable, aim: aim, claim: claim };
})();
