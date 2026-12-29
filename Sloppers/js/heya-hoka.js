/* 召喚と交換所、挑戦（果てなき塔・一人旅）、記録（節目・図鑑・引き継ぎ）の部屋 */
(function () {
  'use strict';
  var E = Gamen, el = E.el, S = Suuchi, D = Sodachi;
  function tabs(names, fn) { var seg = el('div', 'seg'), bs = names.map(function (t, i) { var b = el('button', '', t); b.type = 'button'; b.appendChild(el('span', 'pip')); b.addEventListener('click', function () { fn(i); }); seg.appendChild(b); return b; }); return { el: seg, b: bs, set: function (n) { bs.forEach(function (b, i) { E.flag(b, 'on', i === n); }); } }; }
  function face(id) { var c = E.canvas(26, 26); E.face(c, id); return c; }
  function rowOf(pic, title, sub, right) { return el('div', 'item row', null, [pic, el('div', 'grow', null, [title, sub])].concat(right)); }
  function swapPages(pages, n) { pages.forEach(function (p, i) { p.style.display = i === n ? '' : 'none'; }); }
  function sheet(name, size) { var c = E.pic(name); c.style.width = c.style.height = (size || 24) + 'px'; c.style.flex = '0 0 auto'; return c; }

  /* ===== 召喚と交換所 ===== */
  function shoukan() {
    var tab = 0, stone = el('b'), mark = el('b'), money = el('b'), purse = el('div', 'purse', null, [el('span', '', null, [E.pic('stone'), stone]), el('span', '', null, [E.pic('mark'), mark]), el('span', '', null, [E.pic('money'), money])]), T = tabs(['召喚', '交換所'], function (i) { tab = i; draw(); });
    [stone, mark, money].forEach(function (b) { b.style.fontWeight = 400; });
    var b1 = el('button', 'btn', null, [document.createTextNode('1回'), el('small', '', '召喚石 10')]), b10 = el('button', 'btn main', null, [document.createTextNode('10回'), el('small', '', '召喚石 100')]), dry = el('div', 'sm'), dryM = E.meter('meter'), pick = el('div', 'sm'), pickM = E.meter('meter'), bp = E.btn('選ぶ', choose), rates = el('div', 'rates');
    b1.type = b10.type = 'button'; b1.addEventListener('click', function () { pull(1); }); b10.addEventListener('click', function () { pull(10); }); S.RARE.forEach(function (r, i) { var b = el('b', '', r); b.style.setProperty('--c', E.TONE[i]); rates.appendChild(el('div', '', null, [b, el('span', '', S.RATE[i] + '%')])); });
    var p0 = el('div', 'scroll', null, [el('div', 'pull', null, [b1, b10]), el('div', 'item', null, [dry, dryM]), el('div', 'item row', null, [el('div', 'grow', null, [pick, pickM]), bp]), rates, el('p', 'sm', '同じ人が出ると、その人の欠片が10増えます。最後まで突破した人は、挑戦の印2になります。')]);
    /* 棚 */
    var sc = { n: el('div', 'sm'), b: [] }, mats = [], shards = [], st = { b: [] }, p1 = el('div', 'scroll'); function pair(l1, l2, fn) { return [E.btn(l1, function () { fn(1); draw(); E.draw(); }), E.btn(l2, function () { fn(10); draw(); E.draw(); })]; }
    p1.appendChild(el('h3', 't', '素材の棚')); sc.b = pair('5巻', '50巻', function (n) { D.buyScroll(n); }); p1.appendChild(rowOf(sheet('scroll'), el('div', '', '技の巻'), sc.n, sc.b));
    S.MAT.forEach(function (m, i) { var q = { n: el('div', 'sm') }; q.b = pair('1個', '10個', function (n) { D.buyMat(i, n); }); q.el = rowOf(sheet('mat' + i), el('div', '', m), q.n, q.b); mats.push(q); p1.appendChild(q.el); });
    p1.appendChild(el('h3', 't', '挑戦の印の棚')); st.b = pair('10個', '100個', function (n) { D.buyStone(n); }); p1.appendChild(rowOf(sheet('stone'), el('div', '', '召喚石'), el('div', 'sm', '10個で 印 12'), st.b));
    S.HERO.forEach(function (H) { var q = { n: el('div', 'sm') }; q.b = pair('1個', '10個', function (n) { D.buyShard(H.id, n); }); q.el = rowOf(face(H.id), el('div', '', H.who + 'の欠片'), q.n, q.b); q.el.firstChild.style.width = q.el.firstChild.style.height = '39px'; shards.push(q); p1.appendChild(q.el); });
    var box = el('div', '', null, [purse, T.el, p0, p1]);
    function draw() {
      var G = D.G; E.put(stone, E.n(G.stone)); E.put(mark, E.n(G.mark)); E.put(money, E.n(G.money)); T.set(tab); swapPages([p0, p1], tab); E.able(b1, G.stone >= 10); E.able(b10, G.stone >= 100);
      if (tab === 0) { E.put(dry, 'あと' + (D.DRY - G.pull.dry) + '回までに、UR以上が必ず出る'); E.fill(dryM.firstChild, G.pull.dry / D.DRY); E.put(pick, G.pull.picks ? '好きな1人を選べる（' + G.pull.picks + '回）' : 'あと' + (D.PICK - G.pull.pick) + '回で、好きな1人を選べる'); E.fill(pickM.firstChild, G.pull.picks ? 1 : G.pull.pick / D.PICK); E.able(bp, G.pull.picks > 0); E.flag(bp, 'main', G.pull.picks > 0); return; }
      var c = D.shopA()[0].cost.money; E.put(sc.n, '5巻で お金 ' + E.n(c) + '（今 ' + E.n(G.scroll) + '巻）'); E.able(sc.b[0], G.money >= c); E.able(sc.b[1], G.money >= c * 10);
      mats.forEach(function (q, i) { q.el.style.display = G.lands[i] || G.mats[i] ? '' : 'none'; var k = D.spare(i); E.put(q.n, (k < 0 ? 'ほかの素材 4個と交換' : S.MAT[k] + ' 4個と交換') + '（今 ' + E.n(G.mats[i]) + '）'); E.able(q.b[0], k >= 0); E.able(q.b[1], k >= 0 && G.mats[k] >= 40); });
      E.able(st.b[0], G.mark >= 12); E.able(st.b[1], G.mark >= 120); S.HERO.forEach(function (H, i) { var q = shards[i], h = G.heroes[H.id], c2 = D.SHARDCOST[H.r]; q.el.style.display = h && h.b < S.BREAK ? '' : 'none'; if (!h) return; E.put(q.n, '1個で 印 ' + c2 + '（今 ' + E.n(h.s) + '）'); E.able(q.b[0], G.mark >= c2); E.able(q.b[1], G.mark >= c2 * 10); });
    }
    function choose() { var g = el('div', 'heads'); S.HERO.slice().sort(function (a, b) { return a.no % 3 - b.no % 3 || a.r - b.r; }).forEach(function (H) { var b = el('button', 'cell', null, [face(H.id), el('em', '', S.RARE[H.r])]); b.type = 'button'; b.setAttribute('aria-label', H.who); b.addEventListener('click', function () { E.ask(H.who + 'を選びますか', [D.has(H.id) ? '欠片が10増えます。' : '仲間になります。'], '選ぶ', function () { var r = D.choose(H.id); if (r) { E.tabi.swap(D.G.team); show([r]); } }); }); g.appendChild(b); }); g.style.marginBottom = '10px'; E.ask('好きな1人を選ぶ', [g]); }

    /* 結果。結晶が割れて、色の付いた光が、それぞれの札の所へ飛ぶ。押すと、先へ進む */
    var showBox = el('div'), cv = E.canvas(130, 100), g = cv.getContext('2d'), cards = el('div', 'cards'), again = E.btn('もう一度', function () { pull(count); }, 'main'), end = E.btn('閉じる', function () { showBox.classList.remove('on'); run = null; E.draw(); }), run = null, count = 1; showBox.id = 'show'; showBox.appendChild(cards); showBox.appendChild(cv); showBox.appendChild(el('div', 'foot', null, [end, again])); showBox.addEventListener('click', function (e) { if (run && e.target.tagName !== 'BUTTON') run.t = Math.max(run.t, 2); }); document.getElementById('panel').appendChild(showBox);
    function pull(n) { var r = D.summon(n); if (!r) return; count = n; E.tabi.swap(D.G.team); show(r); }
    function show(r) {
      while (cards.firstChild) cards.removeChild(cards.firstChild); cards.style.gridTemplateColumns = r.length === 1 ? 'minmax(0,150px)' : ''; cards.style.justifyContent = r.length === 1 ? 'center' : ''; var list = r.map(function (q) { var H = S.BY[q.id], c = el('div', 'card', null, [face(q.id), el('b', '', S.RARE[H.r]), el('em', q.isNew ? 'new' : '', q.isNew ? '新しい仲間' : D.G.heroes[q.id].b >= S.BREAK ? '印+2' : '欠片+10')]); c.style.setProperty('--c', E.TONE[H.r]); if (r.length === 1) c.insertBefore(el('div', '', H.who), c.lastChild); cards.appendChild(c); return { el: c, r: H.r }; });
      showBox.classList.add('on'); E.able(again, D.G.stone >= 10 * r.length); again.style.display = count === r.length ? '' : 'none'; E.put(again, r.length + '回召喚する'); run = { t: 0, list: list, last: performance.now(), bits: [] }; requestAnimationFrame(step);
    }
    function step(now) {
      if (!run) { g.clearRect(0, 0, 130, 100); return; } var R = run, dt = Math.min(0.05, (now - R.last) / 1000), W = cv.width, H, b = showBox.getBoundingClientRect(); R.last = now; R.t += dt; if (cv.height !== (H = Math.max(40, Math.round(W * b.height / Math.max(1, b.width))))) cv.height = H; g.clearRect(0, 0, W, H); var cx = W / 2, cy = H * 0.44, t = R.t, open = 0.55, i, busy = false;
      if (t < open + 0.12) { var h = 15 * Math.min(1, t / 0.25), gap = Math.max(0, t - open) * 60; for (i = -h; i < h; i++) { var w = Math.max(1, (1 - Math.abs(i) / h) * 7 | 0); g.fillStyle = '#24504f'; g.fillRect(cx - w - 1 - gap, cy + i, w + 1, 1); g.fillRect(cx + gap, cy + i, w + 1, 1); g.fillStyle = '#a6d8d4'; g.fillRect(cx - w - gap, cy + i, w, 1); g.fillStyle = '#5aa0a4'; g.fillRect(cx + gap, cy + i, w, 1); } busy = true; }
      R.list.forEach(function (q, n) {
        var s = open + n * 0.07, k = (t - s) / 0.32; if (k < 0) { busy = true; return; } if (q.x === undefined) { var c = q.el.getBoundingClientRect(); q.x = (q.el.offsetLeft + q.el.offsetWidth / 2) / b.width * W; q.y = (q.el.offsetTop + q.el.offsetHeight / 2) / b.height * H; }
        if (k < 1) { busy = true; var e = 1 - (1 - k) * (1 - k), x = cx + (q.x - cx) * e, y = cy + (q.y - cy) * e - Math.sin(k * 3.14) * 9; g.fillStyle = E.TONE[q.r]; g.fillRect(x - 2 | 0, y - 2 | 0, 4, 4); g.fillStyle = '#f3ead2'; g.fillRect(x - 1 | 0, y - 1 | 0, 2, 2); R.bits.push({ x: x, y: y, vx: 0, vy: 6, t: 0.25, c: E.TONE[q.r] }); }
        else if (!q.on) { q.on = true; q.el.classList.add('on'); for (i = 0; i < 6 + q.r * 7; i++) { var a = Math.random() * 6.283, v = 10 + Math.random() * (16 + q.r * 9); R.bits.push({ x: q.x, y: q.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 8, t: 0.35 + Math.random() * (0.25 + q.r * 0.13), c: Math.random() < 0.3 ? '#f3ead2' : E.TONE[q.r] }); } }
      });
      for (i = R.bits.length; i--;) { var p = R.bits[i]; p.t -= dt; if (p.t <= 0) { R.bits.splice(i, 1); continue; } p.vy += 30 * dt; p.x += p.vx * dt; p.y += p.vy * dt; g.fillStyle = p.c; g.fillRect(p.x | 0, p.y | 0, p.t > 0.18 ? 2 : 1, p.t > 0.18 ? 2 : 1); } if (busy || R.bits.length) requestAnimationFrame(step); else g.clearRect(0, 0, W, H);
    }
    E.room({ id: 'shoukan', el: box, open: function () { showBox.classList.remove('on'); run = null; }, draw: draw }); E.hideShow = function () { showBox.classList.remove('on'); run = null; };
  }

  /* ===== 挑戦 ===== */
  function chosen() {
    var tab = 0, T = tabs(['果てなき塔', '一人旅'], function (i) { tab = i; draw(); }), big = el('div'), sub = el('div', 'sm'), gift = el('div', 'cost'), next = el('div', 'sm'), go = E.btn('登る', function () { if (E.tabi.mode === 'tower') E.tabi.leave('back'); else E.tabi.begin('tower'); draw(); }, 'main'); big.style.fontSize = '20px'; go.style.width = '116px';
    var p0 = el('div', 'scroll', null, [el('div', 'item row', null, [el('div', 'grow', null, [big, sub]), go]), el('div', 'item', null, [next, gift]), el('p', 'sm', '1階ずつ、敵が強くなります。10階ごとに主がいます。負けると、元いた所へ戻ります。何度でも、続きの階から登れます。')]), p1 = el('div', 'scroll'), lock = el('p', 'sm'), rows = {}; lock.style.padding = '8px 0'; p1.appendChild(lock);
    S.HERO.forEach(function (H) { var n = el('div', 'sm'), b = E.btn('行く', function () { var t = E.tabi; if (t.mode === 'solo') t.leave('back'); else t.begin('solo', H.id); draw(); }), r = rowOf(face(H.id), el('div', '', H.who), n, [b]); r.firstChild.style.width = r.firstChild.style.height = '39px'; b.style.width = '92px'; b.style.padding = 0; rows[H.id] = { el: r, n: n, b: b }; p1.appendChild(r); });
    function draw() {
      var G = D.G, t = E.tabi, open; T.set(tab); swapPages([p0, p1], tab); if (tab === 0) {
        open = D.open('tower'); var f = t.mode === 'tower' ? t.floor : G.tower.best + 1; E.put(big, t.mode === 'tower' ? f + '階に挑戦中' : G.tower.best ? G.tower.best + '階まで登った' : 'まだ登っていない'); E.put(sub, open ? f + '階の敵 Lv.' + D.floorLv(f) + (f % 10 ? '' : '　主がいる') : '隊の平均レベル14で登れる（今 ' + Math.floor(D.mean()) + '）'); E.put(go, t.mode === 'tower' ? '引き返す' : '登る'); E.flag(go, 'main', t.mode !== 'tower'); E.able(go, open && !t.busy && t.mode !== 'solo');
        var w = f % 10 ? { mark: 2 + Math.floor(f / 50), stone: 1 } : { mark: 8 + Math.floor(f / 15), stone: 15, scroll: 3 }, k = f + ''; E.put(next, f + '階を越えた時にもらえる物'); if (gift._k !== k) { gift._k = k; E.cost(gift, w); } return;
      }
      open = D.open('solo'); E.put(lock, open ? '1人だけで道を進みます。越えるたびに、その人の欠片がもらえます。' : '隊の平均レベル20で行ける（今 ' + Math.floor(D.mean()) + '）'); S.HERO.forEach(function (H) { var q = rows[H.id], h = G.heroes[H.id], me = t.mode === 'solo' && t.solo === H.id, n = me ? t.floor : h ? h.solo + 1 : 1; q.el.style.display = h ? '' : 'none'; if (!h) return; E.put(q.n, (me ? n + '本目の道に挑戦中' : h.solo + '本の道を越えた') + '　次の敵 Lv.' + D.soloLv(H.id, n)); E.put(q.b, me ? '引き返す' : '行く'); E.able(q.b, open && !t.busy && (me || t.mode === 'field')); });
    }
    E.room({ id: 'chosen', el: el('div', '', null, [T.el, p0, p1]), draw: draw });
  }

  /* ===== 記録 ===== */
  function kiroku() {
    var tab = 0, T = tabs(['節目', '図鑑', '引き継ぎ'], function (i) { tab = i; draw(); }), all = E.btn('まとめて受け取る', function () { var s = D.claim(); E.draw(); if (s) E.say('召喚石 ' + E.n(s), '節目のお祝い'); }, 'main'), sum = el('div', 'grow sm'), rows = [], p0 = el('div', 'scroll', null, [el('div', 'item row', null, [sum, all])]);
    D.FEATS.forEach(function (f) { var n = el('div', 'sm num'), m = E.meter('meter'), g = el('div', 'cost'), r = el('div', 'item', null, [el('div', 'row', null, [el('div', 'grow', f.name), g, n]), m]); n.style.minWidth = '104px'; rows.push({ f: f, n: n, m: m, g: g }); p0.appendChild(r); });
    var p1 = el('div', 'scroll'), dex = [], g0 = el('div', 'dex'); S.FOE.concat([null]).forEach(function (l, land) { g0.appendChild(el('h4', '', l ? Chiri.LAND[land].name : 'どこかで会える')); S.FOES.filter(function (F) { return F.land === (l ? land : -1); }).forEach(function (F) { var c = E.canvas(60, 44), e = el('em'), b = el('button', 'cell none', null, [c, e]); b.type = 'button'; b.addEventListener('click', function () { var n = D.G.dex[F.no]; if (!n) return E.ask('まだ会っていない敵', [l ? Chiri.LAND[land].name + 'にいる。' : 'どの地方でも、まれに出る。'], null, null, '閉じる'); E.ask(F.name, [(F.weak === 'p' ? '物理' : '魔法') + 'に弱い。' + (F.kind === 'p' ? '物理' : '魔法') + 'で攻撃する。' + (F.ill ? '\n攻撃に当たると、' + F.ill[1] + '%の割合で' + S.ILL[F.ill[0]].name + 'になる（' + S.ILL[F.ill[0]].text + '）。' : ''), '倒した数 ' + E.n(n)], null, null, '閉じる'); }); dex.push({ F: F, c: c, e: e, b: b }); g0.appendChild(b); }); }); p1.appendChild(g0);
    var p2 = handover();
    function draw() {
      var G = D.G; T.set(tab); swapPages([p0, p1, p2], tab); var c = D.claimable(); E.flag(T.b[0], 'has', c > 0);
      if (tab === 0) { E.put(sum, c ? '受け取れる物が' + c + 'つある' : '数が届くと、召喚石をもらえる'); E.able(all, c > 0); rows.forEach(function (q) { var o = D.feat(q.f); E.put(q.n, o.done ? '達成' : E.n(o.now) + '/' + E.n(o.at) + q.f.unit); E.fill(q.m.firstChild, o.done ? 1 : o.now / o.at); if (q.g._k !== o.n) { q.g._k = o.n; E.cost(q.g, o.done ? null : { stone: o.gift }); } }); }
      else if (tab === 1) dex.forEach(function (q) { var n = G.dex[q.F.no]; if (!q.drawn) { q.drawn = true; E.foePic(q.c, q.F); } E.flag(q.b, 'none', !n); E.put(q.e, n ? E.n(n) : '-'); q.b.setAttribute('aria-label', n ? q.F.name : 'まだ会っていない敵'); }); else p2.draw();
    }
    E.room({ id: 'kiroku', el: el('div', '', null, [T.el, p0, p1, p2]), draw: draw });
  }
  function when(t) { var d = new Date(t); function z(n) { return (n < 10 ? '0' : '') + n; } return t ? d.getMonth() + 1 + '/' + d.getDate() + ' ' + d.getHours() + ':' + z(d.getMinutes()) : '-'; }
  function gist(g) { var top = 0, id; for (id in g.heroes) top = Math.max(top, g.heroes[id].lv + g.heroes[id].r * 100); var r = Math.floor((top - 1) / 100); return '旅の時間 ' + Math.floor(g.t / 3600) + '時間' + Math.floor(g.t / 60 % 60) + '分　仲間 ' + Object.keys(g.heroes).length + '人　塔 ' + g.tower.best + '階　記録した時 ' + when(g.saved || Date.now()); }
  function handover() {
    var home = el('p', 'sm', 'ブラウザで開いた時と、ホーム画面から開いた時は、記録が別々です。移す時も、ここで作った文字列を使えます。'); home.style.margin = '0 0 8px'; if (navigator.standalone || window.matchMedia('(display-mode: standalone)').matches) home.style.display = 'none';
    function field(tag, ph, ro) { var i = el(tag); if (tag === 'input') i.type = 'text'; i.placeholder = ph; i.setAttribute('aria-label', ph); i.autocomplete = 'off'; i.spellcheck = false; i.setAttribute('autocapitalize', 'off'); if (ro) i.readOnly = true; return i; }
    var pass = field('input', '合言葉（8文字以上）'), out = field('textarea', '引き継ぎの文字列', true), msg = el('p', 'sm'), pass2 = field('input', '作った時の合言葉'), inp = field('textarea', '引き継ぎの文字列を貼る'), msg2 = el('p', 'sm'), backs = el('div'), busy = false; pass.maxLength = pass2.maxLength = 100;
    var mk = E.btn('文字列を作る', function () { if (busy) return; if (pass.value.length < 8) return E.put(msg, '合言葉は、8文字以上にしてください。'); busy = true; E.put(msg, '作っています'); Kiroku.save(); Kiroku.give(pass.value).then(function (s) { out.value = s; E.put(msg, '新しい端末で、この文字列と合言葉を入れてください。'); E.able(cp, true); E.able(sh, true); }, function () { E.put(msg, '作れませんでした。もう一度試してください。'); }).then(function () { busy = false; }); }, 'main');
    var cp = E.btn('コピーする', function () { if (!out.value) return; function ok() { E.put(msg, 'コピーしました。'); } function old() { out.focus(); out.setSelectionRange(0, out.value.length); var r = false; try { r = document.execCommand('copy'); } catch (e) { } E.put(msg, r ? 'コピーしました。' : '文字列を長押しして、コピーしてください。'); } if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(out.value).then(ok, old); else old(); });
    var sh = E.btn('ファイルで渡す', function () { if (!out.value) return; var f; try { f = new File([out.value], 'sloppers.txt', { type: 'text/plain' }); } catch (e) { } if (f && navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f] }).catch(function () { }); else { var a = el('a'), u = URL.createObjectURL(new Blob([out.value], { type: 'text/plain' })); a.href = u; a.download = 'sloppers.txt'; a.click(); setTimeout(function () { URL.revokeObjectURL(u); }, 4000); } });
    var pick = el('input'); pick.type = 'file'; pick.accept = '.txt,text/plain'; pick.style.display = 'none'; pick.addEventListener('change', function () { var f = pick.files[0]; pick.value = ''; if (!f) return; if (f.size > 4e6) return E.put(msg2, 'ファイルが大きすぎます。'); f.text().then(function (t) { inp.value = t; E.put(msg2, 'ファイルを開きました。合言葉を入れてください。'); }); });
    var op = E.btn('ファイルを開く', function () { pick.click(); }), rd = E.btn('読み込む', function () { if (busy) return; if (!inp.value || !pass2.value) return E.put(msg2, '文字列と合言葉を入れてください。'); busy = true; E.put(msg2, '確かめています'); Kiroku.take(inp.value, pass2.value).then(function (g) { E.put(msg2, ''); replace(g, '読み込む記録'); }, function (e) { E.put(msg2, e.message); }).then(function () { busy = false; }); }, 'main'); E.able(cp, false); E.able(sh, false);
    function replace(g, name) { E.ask('この記録に入れ替えますか', ['今の記録\n' + gist(D.G), name + '\n' + gist(g), '今の記録は、控えに1つ残ります。'], '入れ替える', function () { Kiroku.save(); if (Kiroku.swap(g)) location.reload(); else E.put(msg2, '入れ替えられませんでした。'); }); }
    function two(a, b) { var r = el('div', 'row', null, [a, b]); a.style.flex = b.style.flex = '1 1 0'; a.style.padding = b.style.padding = 0; r.style.margin = '8px 0'; return r; }
    [mk, rd].forEach(function (b) { b.style.margin = '8px 0'; }); var box = el('div', 'scroll', null, [el('h3', 't', 'ほかの端末へ渡す'), home, pass, mk, out, two(cp, sh), msg, el('h3', 't', 'ほかの端末から受け取る'), inp, el('div'), pass2, two(op, rd), msg2, pick, el('h3', 't', '控え'), backs]); inp.style.marginBottom = '8px';
    var drawn = 0; box.draw = function () { if (Date.now() - drawn < 20000) return; drawn = Date.now(); while (backs.firstChild) backs.removeChild(backs.firstChild); var l = Kiroku.backups(); if (!l.length) backs.appendChild(el('p', 'sm', 'まだありません。10分ごとに、3つまで残ります。')); l.forEach(function (q) { var b = E.btn('戻す', function () { replace(q.g, '控えの記録'); }); backs.appendChild(el('div', 'item row', null, [el('div', 'grow sm', gist(q.g)), b])); }); }; return box;
  }
  Gamen.hoka = function () { shoukan(); chosen(); kiroku(); };
})();
