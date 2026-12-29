/* 画面の土台。模様の絵を描いて CSS へ渡す事、部品（ボタンなど）を作る道具、下端の入口、隊の顔、場所の名前、主の体力、幕、確かめの板。
   中身の部屋は heya-*.js。1つの部屋は { id, el, open(), draw() }。draw は、数字が変わった所だけを書き直す（作り直さないので、スクロールの位置が動かない）
   文字は、必ず textContent で入れる */
var Gamen = (function () {
  'use strict';
  var S = Suuchi, D = document, root = D.documentElement, rooms = {}, now = null, T = null, stage = null, faces = {}, G = null;
  var TONE = ['#9aa09a', '#7fae7a', '#6aa3bd', '#d0a04c', '#d0693f', '#ddd3b4', '#b85a78'];      // レアリティの色

  /* ===== 作る道具 ===== */
  function el(tag, cls, text, kids) { var e = D.createElement(tag); if (cls) e.className = cls; if (text !== undefined && text !== null) e.textContent = text; if (kids) kids.forEach(function (k) { if (k) e.appendChild(k); }); return e; }
  function put(e, text) { text = String(text); if (e.textContent !== text) e.textContent = text; return e; }
  function flag(e, cls, on) { if (e.classList.contains(cls) !== !!on) e.classList.toggle(cls, !!on); return e; }
  function btn(label, fn, cls) { var b = el('button', 'btn' + (cls ? ' ' + cls : ''), label); b.type = 'button'; b.addEventListener('click', function () { if (!b.classList.contains('off') || b.why) fn(b); }); return b; }
  function able(b, on) { flag(b, 'off', !on); b.setAttribute('aria-disabled', on ? 'false' : 'true'); }
  function canvas(w, h, draw) { var c = D.createElement('canvas'); c.width = w; c.height = h; if (draw) draw(c.getContext('2d'), c); return c; }
  function meter(cls, kids) { return el('div', 'bar ' + cls, null, (kids || ['']).map(function (k) { return el('i', k); })); }
  function fill(i, r) { r = Math.round(Math.max(0, Math.min(1, r)) * 200) / 200; if (i._r !== r) { i._r = r; i.style.transform = 'scaleX(' + r + ')'; } }
  function n(v) { return Moji.short(v); }

  /* ===== 模様 ===== 鉄の板、織った帆布、枠。全部、点を1つずつ置いて描く */
  function seed(s) { return function () { s = s * 16807 % 2147483647; return s / 2147483647; }; }
  function px(g, x, y, w, h, k) { g.fillStyle = k; g.fillRect(x, y, w, h); }
  function url(c) { return 'url(' + c.toDataURL() + ')'; }
  function iron(p, s) { return canvas(64, 64, function (g) { var r = seed(s), i; px(g, 0, 0, 64, 64, p[1]); for (i = 0; i < 260; i++) px(g, r() * 64 | 0, r() * 64 | 0, 1, 1, p[0]); for (i = 0; i < 60; i++) px(g, r() * 64 | 0, r() * 64 | 0, 1, 1, p[2]); for (i = 0; i < 5; i++) { var x = r() * 44 | 0, y = r() * 64 | 0; px(g, x, y, 6 + r() * 14, 1, p[2]); } }); }
  function cloth(p, s) { return canvas(64, 64, function (g) { var r = seed(s); for (var y = 0; y < 64; y++) for (var x = 0; x < 64; x++) px(g, x, y, 1, 1, r() < 0.045 ? p[2] : (x + y) % 4 < 2 ? p[1] : p[0]); }); }
  function frame(p, f) { return canvas(12, 12, function (g) { px(g, 0, 0, 12, 12, p[0]); px(g, 0, 0, 12, 1, p[3]); px(g, 1, 1, 10, 10, p[2]); px(g, 2, 2, 9, 9, p[1]); px(g, 2, 2, 8, 8, f); }); }
  /* 地方ごとの織り帯 [地, 模様, 縁] */
  var BAND = [['#3f5a2e', '#d7c25b', '#22301c'], ['#24566a', '#e8dcc0', '#14303c'], ['#7a3a4c', '#f0d9c8', '#43202b'], ['#8a3b2c', '#d7a95b', '#4a1f18'], ['#4b6a86', '#eef2f2', '#283a4a'], ['#1f3a42', '#c9d24f', '#101f24'], ['#a56a2a', '#5a2a1c', '#5d3b18'], ['#b04a5c', '#f6e3c0', '#64293a'], ['#3a1c18', '#e07a2c', '#1f0f0d'], ['#59645f', '#e0a63c', '#2f3633'], ['#33305a', '#c25045', '#1b1932'], ['#3c4258', '#dfe4ea', '#20242f']];
  function band(k) { return canvas(8, 4, function (g) { var a = ['01100110', '11011011', '10111101', '01100110']; px(g, 0, 0, 8, 4, k[0]); a.forEach(function (l, y) { l.split('').forEach(function (v, x) { if (v === '1' && (y === 1 || y === 2) && (x + y) % 2) px(g, x, y, 1, 1, k[1]); }); }); px(g, 0, 0, 8, 1, k[2]); px(g, 0, 3, 8, 1, k[2]); px(g, 3, 1, 2, 2, k[1]); }); }
  function drape(k) { return canvas(32, 32, function (g) { for (var y = 0; y < 32; y++) for (var x = 0; x < 32; x++) { var f = Math.sin(x / 32 * 6.283) * 0.5 + 0.5; px(g, x, y, 1, 1, (x + y) % 4 < 2 === f > 0.4 ? k[2] : k[0]); if (((x + y) % 16 === 0 || (x - y + 64) % 16 === 0) && y % 2) px(g, x, y, 1, 1, k[1]); } }); }
  var land = -1; function dress(l) { if (l === land) return; land = l; var k = BAND[l] || BAND[0]; root.style.setProperty('--band', url(band(k))); root.style.setProperty('--drape', url(drape(k))); root.style.setProperty('--bandb', k[1]); }
  function paint() {
    var s = root.style; s.setProperty('--iron', url(iron(['#23282a', '#2b3133', '#3b4345'], 77))); s.setProperty('--cloth', url(cloth(['#2a3a33', '#2e4038', '#35493f'], 5))); s.setProperty('--clothsel', url(cloth(['#7a3527', '#843b2b', '#93452f'], 9)));
    s.setProperty('--fr', url(frame(['#111516', '#3b4446', '#59635f', '#1c2122'], '#465052'))); s.setProperty('--frhot', url(frame(['#111516', '#6d3819', '#d08a4c', '#2a1609'], '#8f4b24'))); dress(0);
  }

  /* ===== 小さな絵 ===== 1字が1つの色。16×16 か 12×12 */
  var INK = { k: '#111516', w: '#f3ead2', g: '#b9c4b4', d: '#7d8785', o: '#d08a35', y: '#f0c468', r: '#b8432f', b: '#5aa0a4', c: '#a6d8d4', e: '#6fae52', n: '#6b4a2c', m: '#9a6b3c', p: '#8a5a86', h: '#4c5557' };
  var PIC = {
    boken: '....rr....../....rrrr..../....krrrr.../....krrrrr../....krrr..../....krr...../....k......./....k......./....k......./.eeekee...../eeeeeeeeee../.eeeeeeeeee.', nakama: '....www...../...wwwww..../...wwwww..../....www...gg/..bbbbbb.ggg/.bbbbbbbb.gg/.bbbbbbbbbgg/.bbbbbbbbbg./.bbbbbbbb.../..bbbbbb..../..kk..kk..../..kk..kk....',
    shoukan: '.....c....../....ccb...../....ccb...../...cwcbb..../...cwcbb..../..ccwcbbb.../..ccccbbb.../..ccccbbb.../...cccbb..../....ccb...../..hhhhhhh.../.hhhhhhhhh..', chosen: '..d.dd.d..../..dddddd..../...dddd...../...dkkd...../...dddd...../...dddd...../...dkkd...../..dddddd..../..dddddd..../..ddkkdd..../.dddkkddd.../.dddkkddd...', kiroku: '.nnnnnnnn.../nmmmmmmmn.../nmwwwwwmn.../nmwkkkwmn.../nmwwwwwmn.../nmwkkkwmn.../nmwwwwwmn.../nmmmmmmmn.../nmmmmmmmnn../nwwwwwwwwn../.nnnnnnnnn../............',
    money: '...yyyy...../..yooooy..../.yooyyooy.../.yoyooyoy.../.yoyooyoy.../.yooyyooy.../..yooooy..../...yyyy.....', stone: '....cc....../...cwcb...../..cwccbb..../..cwccbb..../..ccccbb..../..cccbbb..../...ccbb...../....cb......', scroll: '.mmmmmmm..../mnwwwwwnm.../.wwkkkww..../.wwwwwww..../.wwkkkww..../.wwwwwww..../mnwwwwwnm.../.mmmmmmm....', mark: '..rrrrr...../.rrwrwrr..../.rwwwwwr..../.rrwwwrr..../.rrwrwrr..../..rrrrr...../...o.o....../..o...o.....', shard: '...yy......./..yyyo....../.yywyoo...../yywyyooo..../.yyyooo...../..yyoo....../...oo......./............', back: '......d...../....ddd...../..ddddd...../ddddddddddd./ddddddddddd./..ddddd...../....ddd...../......d.....'
  };
  /* 12地方の素材。形は3通り、色は地方ごと */
  var MATC = [['#9a6b3c', '#e0b060'], ['#c9c0d0', '#f6f2f4'], ['#5a86b8', '#d06a5a'], ['#b8432f', '#e6d2a8'], ['#d8cf9a', '#f6f2d8'], ['#3f8a5e', '#d8c050'], ['#c87a24', '#f2c060'], ['#b8c0c8', '#f4f4f6'], ['#5a6470', '#a8b4c0'], ['#2f3f6a', '#e8d890'], ['#7a9a6a', '#d8b8c8'], ['#a8aab4', '#e8e8ee']], MATS = ['...aa......./...aab....../..aaab....../.aabbaa...../.aabaaa...../.aaaaaa...../..aaaa....../............', '...bbbb...../..baaaab..../.baabaaab.../.baaaaaab.../.baaaaaab.../..baaaab..../...bbbb...../............', '..aaaaaa..../..abbbba..../..abaaba..../..abaaba..../..abbbba..../..aaaaaa..../...a..a...../............'], MATF = [0, 1, 1, 2, 0, 2, 0, 2, 2, 2, 1, 0];
  function pic(name, size) { var mat = /^mat(\d+)$/.exec(name), s = mat ? MATS[MATF[+mat[1]]] : PIC[name], C = mat ? { a: MATC[+mat[1]][0], b: MATC[+mat[1]][1] } : INK; return canvas(12, 12, function (g) { var l = s.split('/'), top = l.length < 12 ? 2 : 0; l.forEach(function (r, y) { r.split('').forEach(function (c, x) { if (C[c]) px(g, x, y + top, 1, 1, C[c]); }); }); }); }
  /* 値段や、もらった物を、絵と数で並べる。have を渡すと、足りない物の色が変わる */
  function cost(box, c, id) {
    while (box.firstChild) box.removeChild(box.firstChild); if (!c) return box; function one(p, v, have) { box.appendChild(el('span', have !== undefined && have < v ? 'no' : '', null, [pic(p), el('b', '', n(v))])).lastChild.style.fontWeight = 400; }
    if (c.shard) one('shard', c.shard, id ? G.heroes[id].s : undefined); if (c.mat && c.mat[1]) one('mat' + c.mat[0], c.mat[1], id ? G.mats[c.mat[0]] : undefined); if (c.scroll) one('scroll', c.scroll, id ? G.scroll : undefined); if (c.money) one('money', c.money, id ? G.money : undefined); if (c.stone) one('stone', c.stone); if (c.mark) one('mark', c.mark); return box;
  }

  /* ===== 顔 ===== 一度描いたら、覚えておく */
  function face(c, id) { if (c._id === id) return; c._id = id; var g = c.getContext('2d'); g.clearRect(0, 0, 26, 26); if (!id) return; if (!faces[id]) faces[id] = canvas(26, 26, function (g) { var ch = Tabi.charOf(id); g.drawImage(Dot.draw(ch, 'right', 'stand'), ch.ride ? -31 : -35, ch.ride ? -23 : -27); }); g.drawImage(faces[id], 0, 0); }
  /* 敵の顔。1つの絵の色だけを回す（stage.js と同じ式） */
  var slime = null; function foePic(c, F) {
    if (!slime) { var q = Pose.steady(TEKI[0], Motion.get(TEKI[0], 'stand', 'right'), 0, 2).color; slime = new Uint8ClampedArray(q.data); slime.w = q.width; slime.h = q.height; }
    var w = 80, h = 44, W = slime.w, H = slime.h, g = c.getContext('2d'), o = g.createImageData(c.width, c.height), a = F.dye[0] * 6.28318, s = Math.sin(a), k = Math.cos(a), x0 = (W - c.width) >> 1, y0 = H - c.height - 14, x, y;
    for (y = 0; y < c.height; y++) for (x = 0; x < c.width; x++) { var i = ((y + y0) * W + x + x0) * 4, j = (y * c.width + x) * 4, R = slime[i], G2 = slime[i + 1], B = slime[i + 2]; if (!slime[i + 3]) continue; var m = (R + G2 + B) / 3, r = R - m, gg = G2 - m, b = B - m, t = 0.57735; o.data[j] = (m + (r * k + t * (b - gg) * s) * F.dye[1]) * F.dye[2]; o.data[j + 1] = (m + (gg * k + t * (r - b) * s) * F.dye[1]) * F.dye[2]; o.data[j + 2] = (m + (b * k + t * (gg - r) * s) * F.dye[1]) * F.dye[2]; o.data[j + 3] = 255; } g.putImageData(o, 0, 0);
  }

  /* ===== 部屋の切り替え ===== */
  var nav = {}, NAV = [['boken', '冒険'], ['nakama', '仲間'], ['shoukan', '召喚'], ['chosen', '挑戦'], ['kiroku', '記録']];
  function room(r) { rooms[r.id] = r; r.el.classList.add('view'); D.getElementById('panel').appendChild(r.el); return r; }
  function go(id, arg) { var r = rooms[id]; if (!r) return; if (now && now !== r) now.el.classList.remove('on'); var was = now; now = r; r.el.classList.add('on'); if (r.open) r.open(arg, was === r); r.draw(); NAV.forEach(function (q) { flag(nav[q[0]], 'on', (r.tab || r.id) === q[0]); }); }
  function draw() { if (now) now.draw(); pips(); }
  function pips() { if (!G) return; var team = 0; G.team.forEach(function (id) { if (S && Sodachi.can(Sodachi.bornCost(id), id) || Sodachi.can(Sodachi.breakCost(id), id)) team = 1; }); flag(nav.nakama, 'has', team); flag(nav.shoukan, 'has', G.stone >= 100 || G.pull.picks > 0); flag(nav.kiroku, 'has', Sodachi.claimable() > 0); }

  /* ===== 隊の顔 ===== */
  var seats = []; function party() {
    var box = D.getElementById('party'); for (var i = 0; i < 8; i++) (function (i) { var c = canvas(26, 26), h = meter('h', ['late', 'now']), g = meter('g'), b = el('button', 'void', null, [c, h, g]); b.type = 'button'; b.setAttribute('aria-label', '隊の' + (i + 1) + '人目'); b.addEventListener('click', function () { if (seats[i].id) go('hito', seats[i].id); }); box.appendChild(b); seats.push({ b: b, c: c, late: h.firstChild, hp: h.lastChild, g: g.firstChild, id: null, r: 1 }); })(i);
  }
  function seat(dt) { var tm = T.team; for (var i = 0; i < 8; i++) { var s = seats[i], u = tm[i], id = u ? u.id : null; if (s.id !== id) { s.id = id; face(s.c, id); flag(s.b, 'void', !u); if (u) s.b.setAttribute('aria-label', S.BY[id].who); s.r = 0; } if (!u) continue; var k = u.unit, r = k.hp / k.max; fill(s.hp, r); s.r = r >= s.r ? r : s.r + (r - s.r) * (1 - Math.pow(0.04, dt)); fill(s.late, s.r); fill(s.g, Math.min(1, k.gauge / 100)); flag(s.b, 'down', k.down); flag(s.b, 'low', r < 0.3); flag(s.b, 'full', k.gauge >= 100); } }

  /* ===== 戦場に重ねる物 ===== */
  var place = null, queue = [], placeT = 0, bossBox = null, bossOf = null, bossLate = 1;
  function say(title, sub) { if (queue.length > 3) queue.shift(); queue.push([title, sub || '']); }
  function signs(dt) {
    placeT -= dt; if (placeT <= 0.35 && placeT + dt > 0.35) place.classList.remove('on'); if (placeT <= 0 && queue.length) { var q = queue.shift(); put(place.firstChild, q[0]); put(place.lastChild, q[1]); place.lastChild.style.display = q[1] ? '' : 'none'; place.classList.add('on'); placeT = 2.7; }
    var w = T.war, b = bossOf; if (b && (!w || w.foes.indexOf(b) < 0)) { bossOf = b = null; bossBox.classList.remove('on'); } if (b) { var k = b.unit, r = k.hp / k.max; bossLate = r > bossLate ? r : bossLate + (r - bossLate) * (1 - Math.pow(0.05, dt)); fill(bossBox._hp, r); fill(bossBox._late, bossLate); fill(bossBox._gd, k.broken > 0 ? 0 : k.guard / k.guardMax); }
  }
  function boss(f) { bossOf = f; bossLate = 1; put(bossBox.firstElementChild, f.F.name + '　Lv.' + f.lv); bossBox.classList.add('on'); }
  function curtain(on) { flag(D.getElementById('curtain'), 'on', on); }

  /* ===== 確かめの板 ===== lines は文字か、置く部品。ok を押すと fn */
  var askBox = null, askFn = null; function ask(title, lines, ok, fn, no) {
    var b = askBox.firstChild; while (b.firstChild) b.removeChild(b.firstChild); b.appendChild(el('h3', '', title)); lines.forEach(function (l) { b.appendChild(typeof l === 'string' ? el('p', 'sm', l) : l); });
    var r = el('div', 'row', null, [btn(no || 'やめる', shut)]); if (ok) r.appendChild(btn(ok, function (x) { var res = fn && fn(x); if (res !== false) shut(); }, 'main')); b.appendChild(r); askBox.classList.add('on');
  }
  function shut() { askBox.classList.remove('on'); if (D.activeElement && D.activeElement.blur) D.activeElement.blur(); }

  function begin() {
    paint(); var box = D.getElementById('nav'); NAV.forEach(function (q) { var b = el('button', '', null, [pic(q[0])]); b.type = 'button'; b.appendChild(D.createTextNode(q[1])); b.appendChild(el('span', 'pip')); b.addEventListener('click', function () { go(q[0]); }); box.appendChild(b); nav[q[0]] = b; });
    party(); place = D.getElementById('place'); bossBox = D.getElementById('boss'); bossBox._late = bossBox.querySelector('.late'); bossBox._hp = bossBox.querySelector('.now'); bossBox._gd = bossBox.querySelector('.gd i'); askBox = el('div', '', null, [el('div')]); askBox.id = 'ask'; askBox.addEventListener('click', function (e) { if (e.target === askBox) shut(); }); D.getElementById('panel').appendChild(askBox); guard();
  }
  /* iPhone の二度押し拡大、虫眼鏡、長押しの選択を止める。文字を打つ欄だけは、ふつうに使える */
  function guard() {
    var last = 0; function typing(t) { return t && /^(INPUT|TEXTAREA)$/.test(t.tagName); }
    D.addEventListener('touchend', function (e) { var t = Date.now(); if (t - last < 350 && !typing(e.target) && e.cancelable) { e.preventDefault(); if (e.changedTouches.length === 1 && e.target.closest) { var b = e.target.closest('button'), p = e.changedTouches[0]; if (b && D.elementFromPoint(p.clientX, p.clientY) && b.contains(D.elementFromPoint(p.clientX, p.clientY)) && !moved) b.click(); } } last = t; }, { passive: false });
    var moved = false, sx = 0, sy = 0; D.addEventListener('touchstart', function (e) { moved = false; sx = e.touches[0].clientX; sy = e.touches[0].clientY; if (e.touches.length > 1 && e.cancelable && !e.target.closest('#map')) e.preventDefault(); }, { passive: false }); D.addEventListener('touchmove', function (e) { if (Math.abs(e.touches[0].clientX - sx) + Math.abs(e.touches[0].clientY - sy) > 9) moved = true; }, { passive: true });
    ['gesturestart', 'gesturechange', 'dblclick', 'contextmenu', 'selectstart', 'copy', 'cut', 'dragstart'].forEach(function (n) { D.addEventListener(n, function (e) { if (!typing(e.target)) e.preventDefault(); }, { passive: false }); });
  }
  function join(t, s) { T = t; stage = s; G = Sodachi.G; var slow = 0; t.each(function (dt) { seat(dt); signs(dt); if (now && now.frame) now.frame(dt); slow += dt; if (slow > 0.5) { slow = 0; draw(); } }); }
  return { el: el, put: put, flag: flag, btn: btn, able: able, canvas: canvas, meter: meter, fill: fill, n: n, px: px, pic: pic, cost: cost, face: face, foePic: foePic, TONE: TONE, BAND: BAND, dress: dress, room: room, go: go, draw: draw, say: say, boss: boss, curtain: curtain, ask: ask, shut: shut, begin: begin, join: join, get now() { return now; }, get tabi() { return T; }, get stage() { return stage; } };
})();
