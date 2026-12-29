/* 仲間の部屋（21人の一覧と、隊の組み替え）と、1人を育てる部屋（hito）。値段と決まりは sodachi.js、技の数字は suuchi.js */
(function () {
  'use strict';
  var E = Gamen, el = E.el, S = Suuchi, D = Sodachi, SOFT = { hp: 1, atk: 1, def: 1, int: 1, res: 1 };

  /* ===== 技の説明 ===== 今のレベルの数字を入れて、短い文にする。type は 0 通常 1 クリティカル攻撃 2 技 3 パッシブ */
  function r1(v) { v = Math.abs(v); return String(v < 10 ? Math.round(v * 10) / 10 : Math.round(v)); }
  function change(who, b, k) { var v = b[1] * k, up = v > 0, dmg = b[0] === 'cut' || b[0] === 'dmg'; return who + 'の' + S.MARK[b[0]] + 'を' + b[2] + '秒間' + r1(v) + '%' + (dmg ? up ? '増やす' : '減らす' : up ? '上げる' : '下げる'); }
  function tell(M, lv, type) {
    var up = D.skillUp(lv), soft = 1 + (up - 1) * 0.4, o = [], W = { start: '戦いの始めに', crit: 'クリティカル攻撃のたびに', skill: '技を使うと', kill: '敵を倒すと', hurt: '攻撃を受けると' + M.p + '%の割合で', low: '体力が半分を切ると、1度だけ', 'break': '敵の守りを崩すと', every: M.t + '秒ごとに' };
    if (M.m) o.push((M.r ? '敵と、まわり' + M.r + 'mに' : '敵1体に') + (M.k === 'p' ? '物理' : '魔法') + r1(M.m * up) + '%' + (M.hit > 1 ? type === 2 ? '（' + M.hit + '回に分かれる）' : 'を' + M.hit + '回' : '') + (M.sure ? '。必ずクリティカル' : '')); if (M.g >= 1.3) o.push(M.g >= 2 ? '守りをとても大きく削る' : '守りを大きく削る');
    if (M.raise) o.push('倒れた味方1人を起こす'); if (M.heal) o.push('味方全員をINTの' + r1(M.heal * up) + '%回復'); if (M.one) o.push('一番弱った味方をINTの' + r1(M.one * up) + '%回復'); if (M.heal1 || M.self) o.push('自分の体力を' + r1((M.heal1 || M.self) * soft) + '%回復'); if (M.drain) o.push('与えたダメージの一部を、味方の体力にする');
    if (M.shield) o.push('味方全員にINTの' + r1(M.shield * up) + '%の防壁'); if (M.shield1) o.push('一番弱った味方にINTの' + r1(M.shield1 * up) + '%の防壁'); if (M.clean) o.push('味方全員の状態異常を治す'); if (M.clean1) o.push('味方1人の状態異常を治す');
    var ill = M.ill || M.ill1; if (ill) o.push(ill[1] + '%の割合で' + S.ILL[ill[0]].name); if (M.foe) o.push(change('敵', M.foe, soft)); if (M.foe2) o.push(change('敵', M.foe2, soft)); if (M.foe1) o.push(change('相手', M.foe1, soft)); if (M.foes) o.push(change('敵全員', M.foes, soft)); if (M.us) o.push(change('味方全員', M.us, soft)); if (M.me) o.push(change('自分', M.me, soft));
    if (M.gain) o.push((type === 2 ? '味方の' : '') + '技の溜まり+' + r1(M.gain * (type === 2 ? 1 : soft))); if (M.gain1) o.push('技の溜まり+' + r1(M.gain1 * soft)); if (M.taunt) o.push(M.taunt + '秒間、敵を引きつける');
    if (M.st) { var l = []; for (var k in M.st) { var v = M.st[k] * up; l.push(S.MARK[k] ? S.MARK[k] + (v > 0 ? '+' : '-') + r1(v) + (k === 'spd' && M.w === 'always' ? '' : '%') : 'HP' + (v > 0 ? '+' : '-') + r1(v) + '%'); } o.push((M.w === 'team' ? '隊全員の' : '') + l.join('、')); } return (W[M.w] || '') + o.join('。') + '。';
  }
  E.tell = tell;

  /* ===== 一覧 ===== */
  var cells = {}, edit = false, bEdit, bBest, bAll, count, list;
  function make() {
    var grid = el('div', 'heads'); S.RARE.forEach(function (r, i) { var p = el('p', '', r); p.style.setProperty('--c', E.TONE[i]); grid.appendChild(p); });
    for (var k = 0; k < 3; k++) for (var r = 0; r < 7; r++) (function (H) { var c = E.canvas(26, 26), m = el('em'), b = el('button', 'cell', null, [c, m, el('span', 'pip')]); b.type = 'button'; b.setAttribute('aria-label', H.who); b.addEventListener('click', function () { tap(H.id); }); cells[H.id] = { b: b, c: c, m: m }; grid.appendChild(b); })(S.HERO.filter(function (h) { return h.r === r; })[k]);
    count = el('div', 'grow'); bEdit = E.btn('入れ替える', function () { edit = !edit; draw(); }); bBest = E.btn('強い順に組む', function () { D.setTeam(D.bestTeam()); E.tabi.swap(D.G.team); draw(); }); bAll = E.btn('みんなを強化', function () { var n = 0; D.G.team.forEach(function (id) { n += D.bulk(id); }); E.tabi.refresh(); E.draw(); if (n) E.say('隊を強化した', n + 'か所'); }, 'main');
    list = el('div', 'scroll', null, [grid]); var foot = el('div', 'foot', null, [bEdit, bBest, bAll]); [bEdit, bBest, bAll].forEach(function (b) { b.style.padding = 0; });
    E.room({ id: 'nakama', el: el('div', '', null, [list, foot]), open: function () { edit = false; }, draw: draw });
  }
  function tap(id) {
    var G = D.G; if (!edit) { if (D.has(id)) E.go('hito', id); else { var H = S.BY[id]; E.ask(H.who, [S.RARE[H.r] + '　' + H.role + '　まだ出会っていない。召喚で仲間になる。'], null, null, '閉じる'); } return; }
    if (!D.has(id)) return; var t = G.team.slice(), n = t.indexOf(id); if (n >= 0) { if (t.length === 1) return; t.splice(n, 1); } else { if (t.length >= D.joinable()) return E.ask('隊がいっぱいです', ['入れたい人の前に、外す人を押してください。'], null, null, '閉じる'); t.push(id); } D.setTeam(t); E.tabi.swap(D.G.team); draw();
  }
  function draw() {
    var G = D.G, any = false; S.HERO.forEach(function (H) { var q = cells[H.id], h = G.heroes[H.id], on = G.team.indexOf(H.id) >= 0; E.face(q.c, H.id); E.flag(q.b, 'none', !h); E.flag(q.b, 'in', on); E.put(q.m, h ? 'Lv.' + h.lv : '-'); var c = h && !edit && D.chances(H.id) > 0; if (c && on) any = true; E.flag(q.b, 'has', c); });
    E.put(bEdit, edit ? '決める ' + G.team.length + '/' + D.joinable() : '入れ替える'); E.flag(bEdit, 'main', edit); E.flag(bAll, 'main', !edit); E.able(bAll, any && !edit); E.able(bBest, true);
  }

  /* ===== 1人 ===== */
  var id = null, tab = 0, face, name, sub, segs = [], pages = [], stats = {}, note, line, xpBar, xpText, beads = [], brk, brkCost, born, bornCost, bornText, brkText, skills = [], arms = [], bulk, purse, picked = null;
  function item(kids) { return el('div', 'item', null, kids); }
  function single() {
    var back = el('button', 'back', null, [E.pic('back')]); back.type = 'button'; back.setAttribute('aria-label', '一覧へ戻る'); back.addEventListener('click', function () { E.go('nakama'); });
    face = E.canvas(26, 26); face.className = 'face'; name = el('h2'); sub = el('div', 'sm'); bulk = E.btn('まとめて強化', function () { D.bulk(id); E.tabi.refresh(); E.draw(); }, 'main'); bulk.style.padding = '0 8px';
    var head = el('div', 'head', null, [back, face, el('div', 'grow', null, [name, sub]), bulk]), seg = el('div', 'seg'); ['能力', '技', '成長盤'].forEach(function (t, i) { var b = el('button', '', t); b.type = 'button'; b.addEventListener('click', function () { tab = i; one(); }); seg.appendChild(b); segs.push(b); });
    /* 能力 */
    var grid = el('div', 'stats'); S.KEYS.forEach(function (k) { var v = el('span', 'num'), b = el('button', '', null, [el('span', '', S.STAT[k][0]), v]); b.type = 'button'; b.addEventListener('click', function () { picked = picked === k ? null : k; one(); }); stats[k] = { b: b, v: v }; grid.appendChild(b); });
    note = el('p', 'sm'); note.style.minHeight = '38px'; note.style.paddingTop = '4px'; xpBar = E.meter('xp'); xpText = el('div', 'sm num'); line = el('p', 'sm');
    var bd = el('div', 'beads'); for (var i = 0; i < S.BREAK; i++) { var q = el('i'); bd.appendChild(q); beads.push(q); } brkText = el('div', 'sm'); brkCost = el('div', 'cost'); brk = E.btn('突破', function () { if (D.doBreak(id)) { E.tabi.refresh(); E.draw(); } }); bornText = el('div', 'sm'); bornCost = el('div', 'cost');
    born = E.btn('転生', function () { var h = D.G.heroes[id]; E.ask(S.BY[id].who + 'を転生させますか', ['レベルは1に戻ります。強さは' + S.SOUL + 'レベル分上がり、レベルの上限は' + (D.cap(h) + S.STEP) + 'になります。技・突破・成長盤はそのまま残ります。'], '転生させる', function () { D.doBorn(id); E.tabi.refresh(); E.draw(); }); });
    pages.push(el('div', 'scroll', null, [xpText, xpBar, grid, note, item([el('div', 'row', null, [el('div', 'grow', null, [el('div', '', '限界突破'), brkText]), brk]), bd, brkCost]), item([el('div', 'row', null, [el('div', 'grow', null, [el('div', '', '転生'), bornText]), born]), bornCost]), line]));
    /* 技 */
    var sk = el('div', 'scroll'); for (i = 0; i < 6; i++) (function (i) { var t = el('div'), d = el('p', 'sm'), c = el('div', 'cost'), b = E.btn('強化', function () { if (D.doSkill(id, i)) { E.tabi.refresh(); E.draw(); } }); skills.push({ t: t, d: d, c: c, b: b }); sk.appendChild(item([el('div', 'row', null, [el('div', 'grow', null, [t, c]), b]), d])); })(i); pages.push(sk);
    /* 成長盤 */
    var bo = el('div', 'scroll'); ['攻めの枝', '守りの枝', '技の枝'].forEach(function (n, a) { var t = el('div', 'sm'), l = el('div', 'beads'), c = el('div', 'cost'), dots = [], b = E.btn('伸ばす', function () { if (D.doBoard(id, a)) { E.tabi.refresh(); E.draw(); } }); for (var k = 0; k < 13; k++) { var x = el('i'); l.appendChild(x); dots.push(x); } arms.push({ t: t, c: c, b: b, dots: dots }); bo.appendChild(item([el('div', 'row', null, [el('div', 'grow', null, [el('div', '', n), t]), b]), l, c])); }); pages.push(bo);
    purse = el('div', 'purse'); E.room({ id: 'hito', tab: 'nakama', el: el('div', '', null, [head, seg].concat(pages)), open: function (a) { if (a && a !== id) { id = a; picked = null; pages.forEach(function (p) { p.scrollTop = 0; }); } }, draw: one });
  }
  var ARMTEXT = { pow: 'SPATKとINT', hp: 'HP', def: 'DEF', res: 'RES', crt: 'CRT', crtd: 'CRT.D', spd: 'SPD', avd: 'AVD', gain: '技の溜まり', brk: '守りを崩す力', heal: '回復量', ward: '状態異常へのかかりにくさ' };
  function show(k, v) { return k === 'hp' || SOFT[k] ? E.n(v) : k === 'spd' ? String(Math.round(v)) : Math.round(v) + '%'; }
  function one() {
    var G = D.G, h = G.heroes[id], H = S.BY[id]; if (!h) return; var o = D.stat(id), c = D.cap(h); E.face(face, id); E.put(name, H.who); E.put(sub, S.RARE[H.r] + '　' + H.role + '　Lv.' + h.lv + (h.r ? '　転生' + h.r : '')); segs.forEach(function (b, i) { E.flag(b, 'on', i === tab); pages[i].style.display = i === tab ? '' : 'none'; });
    var ch = D.chances(id) - (D.can(D.bornCost(id), id) ? 1 : 0); E.able(bulk, ch > 0);
    if (tab === 0) {
      S.KEYS.forEach(function (k) { E.put(stats[k].v, show(k, o[k])); E.flag(stats[k].b, 'on', picked === k); }); E.put(note, picked ? S.STAT[picked][1] + '。' : '総合力 ' + E.n(D.total(id)) + '　能力を押すと、意味が出ます。'); E.fill(xpBar.firstChild, h.lv >= c ? 1 : h.xp / D.need(id)); E.put(xpText, h.lv >= c ? 'レベルの上限' : '次のレベルまで ' + E.n(D.need(id) - h.xp));
      beads.forEach(function (b, i) { E.flag(b, 'on', i < h.b); }); var bc = D.breakCost(id); E.put(brkText, bc ? '能力とCRT.Dが上がる。欠片 ' + E.n(h.s) + '/' + E.n(bc.shard) : '最後まで突破した'); same(brkCost, bc); E.able(brk, D.can(bc, id)); var rc = D.bornCost(id); E.put(bornText, h.r >= S.MAXR ? '最後まで転生した' : rc ? '今できる' : 'Lv.' + c + 'でできる'); same(bornCost, rc); E.able(born, D.can(rc, id)); E.put(line, H.line);
    } else if (tab === 1) [H.a, H.c, H.s].concat(H.p).forEach(function (M, i) { var q = skills[i], l = h.sk[i], cc = D.skillCost(id, i); E.put(q.t, M.n + '　' + (l >= S.SKILL ? '最大' : 'Lv.' + l)); E.put(q.d, ['通常　', 'クリティカル攻撃　', '技　', 'パッシブ　'][Math.min(3, i)] + tell(M, l, Math.min(3, i))); same(q.c, cc); E.able(q.b, D.can(cc, id)); });
    else arms.forEach(function (q, a) { var n = h.bd[a], w = S.ARM[a][n], cc = D.boardCost(id, a); q.dots.forEach(function (x, i) { E.flag(x, 'on', i < n); }); E.put(q.t, w ? '次は ' + ARMTEXT[w[0]] + '+' + w[1] + (w[0] === 'spd' ? '' : '%') : '全部伸ばした'); same(q.c, cc); E.able(q.b, D.can(cc, id)); });
  }
  /* 値段は、中身が変わった時だけ作り直す。素材は、名前も付ける */
  function same(box, c) { var G = D.G, k = c ? JSON.stringify(c) + D.can(c, id) + (c.mat ? G.mats[c.mat[0]] : '') + (c.scroll ? G.scroll : '') : ''; if (box._k === k) return; box._k = k; E.cost(box, c, id); if (c && c.mat) box.insertBefore(el('span', '', S.MAT[c.mat[0]] + '（' + E.n(G.mats[c.mat[0]]) + '）'), box.firstChild); if (c && c.scroll) box.insertBefore(el('span', '', '技の巻（' + E.n(G.scroll) + '）'), box.firstChild); }
  Gamen.nakama = function () { make(); single(); };
})();
