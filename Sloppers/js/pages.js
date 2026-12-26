/* 画面の中身。戦いの情報、冒険者、装備、行き先、召喚、その他。
   上半分(#top)は表示専用、下半分(#desk)のみで全操作を行う */
(function () {
  'use strict';
  const SL = window.SL, D = SL.D, R = SL.R, T = SL.T, I = SL.I, { el, text, cls, btn, plate, seg, keyed, bar, rar } = SL;
  const pg = (...k) => el('div', 'pg', ...k), sc = (...k) => el('div', 'sc', ...k), hd = s => el('p', 'hd', s), note = s => el('p', 'note', s);
  const table = (L, c) => { const o = {}, r = el('div', 'tb ' + (c || ''), L.map(([k, n]) => el('div', '', el('span', '', n), o[k] = el('span', '')))); r.set = (k, v) => text(o[k], v); return r; };
  const diff = (e, a, b) => { const d = (b / a - 1) * 100; cls(e, 'up', d >= 0.05); cls(e, 'dn', d <= -0.05); text(e, Math.abs(d) < 0.05 ? '同じ' : (d > 0 ? '+' : '-') + (Math.abs(d) >= 1000 ? T.num(Math.abs(d)) : Math.abs(d).toFixed(1)) + '%'); };

  SL.Pages = function (ui) {
    const app = ui.app, G = {}, S = () => app.S, H = id => S().heroes[id];
    const ready = id => R.canBreak(S(), id) || (S().party.includes(id) && R.left(id, H(id)) >= 14 * H(id).bd.n && R.canAny(S(), id)); G.ready = ready;

    /* ==== 冒険者 ==== 上半分は現在の編成の立ち姿（表示専用）、下半分で編成と選択を行う */
    const card = (id, fn) => { const b = btn('hc', () => fn(id), I.face(id, 2), rar(D.heroes[id].r)); b.nm = el('span', 'nm', D.heroes[id].n); b.lv = el('span', 'lv'); b.no = el('span', 'no'); b.append(b.nm, b.lv, b.no, el('span', 'mk', I.icon('mark', 2))); return b; };
    const sorted = () => { const s = S(), rest = Object.keys(s.heroes).filter(i => !s.party.includes(i)).sort((a, b) => D.heroes[b].r - D.heroes[a].r || H(b).l - H(a).l || D.HERO.indexOf(a) - D.HERO.indexOf(b)); return s.party.concat(rest); };
    /* 上半分の舞台。後ろの絵は起動の時に一枚だけ作った物を、どの画面でも使い回す */
    const stage = (...k) => el('div', 'stage', ...k), tall = () => window.innerHeight > 700;
    ui.reg('hero', () => {
      const pw = el('b', ''), seat = el('small', ''), was = el('small', 'df', ''), grid = el('div', 'heroes'), yet = el('div', 'heroes yet'), scr = sc(grid, yet);
      const top = el('div', 'stage'), cast = el('div', 'stage'), band = el('div', 'topband', el('span', '', '戦力 ', pw, ' ', was), seat); top.append(cast, band);
      /* draft: 編成の下書き。決定するまで戦いには何も起きない。よそへ移ると捨てる */
      let draft = null, order = null, sig = '', live = [];
      const now = () => draft || S().party;
      const go = plate('編成する', () => { draft = S().party.slice(); order = sorted(); p.sync(); }, 'red'), stop = plate('やめる', () => { draft = order = null; p.sync(); }), best = plate('おまかせ', () => { draft = bestParty(); p.sync(); }), ok = plate('決定', () => { const L = draft; draft = order = null; if (app.party(L)) ui.say('編成を決定しました'); p.sync(); }, 'red');
      const quit = () => { for (const q of live) q.quit(); live = []; sig = ''; cast.replaceChildren(); };
      /* 選んでいる顔ぶれを並べて立たせる（表示専用・操作不可） */
      const line = () => { const P = now(), s = P.join(); if (s === sig) return; quit(); sig = s; const n = P.length, r = n > 5 ? 2 : 1, a = Math.ceil(n / r); P.forEach((id, i) => { const row = Math.floor(i / a), c = row ? n - a : a, x = (i % a + 0.5) / c * 84 + 8 + (r > 1 ? (row ? 3 : -3) : 0), im = I.living(id, 64, 56, 2), d = el('div', 'st', im); d.style.left = x + '%'; if (r > 1) d.style.height = '56px'; d.style.bottom = r > 1 ? (row ? 38 : 108) + 'px' : 56 + 'px'; live.push(im); cast.append(d); }); };
      const press = id => { if (!draft) { ui.push(detail(id)); return; } const s = S(), i = draft.indexOf(id); if (i >= 0) draft.splice(i, 1); else { if (draft.length >= R.seats(s)) { const nx = R.nextSeat(s), cl = R.bossCleared(s); ui.say(nx ? '編成枠の上限です（あと' + (nx - cl) + '地域のボス撃破で枠+1）' : '編成枠の上限です', 1); return; } draft.push(id); } p.sync(); };
      const p = { title: () => draft ? '編成' : '冒険者', top, root: pg(scr, el('div', 'foot', go, stop, best, ok)), scr, sync() { const s = S(), P = now(); line(); ui.name(p.title()); const v = R.partyPow(s, P), v0 = R.partyPow(s); text(pw, T.num(v)); was.hidden = !draft || !P.length || Math.abs(v / v0 - 1) < 0.001; if (!was.hidden) diff(was, v0, v); const nx = R.nextSeat(s), cl = R.bossCleared(s); text(seat, P.length + ' / ' + R.seats(s) + '人' + (nx ? '（ボス' + cl + '/' + nx + '地域で枠+1）' : '')); go.hidden = !!draft; stop.hidden = best.hidden = ok.hidden = !draft; ok.disabled = !P.length;
        keyed(grid, order && order.length === Object.keys(s.heroes).length ? order : sorted(), q => q, id => card(id, press), (b, id) => { const i = P.indexOf(id); cls(b, 'in', i >= 0); text(b.no, i >= 0 ? i + 1 : ''); b.no.hidden = i < 0; text(b.lv, 'Lv' + H(id).l); cls(b, 'has', !draft && ready(id)); }); yet.hidden = !!draft; if (!draft) keyed(yet, D.HERO.filter(q => !s.heroes[q]), q => q, id => el('div', 'hc un', I.body(id, 24, 20, 2, 1), rar(D.heroes[id].r), el('span', 'nm', '？？？'))); }, live() { p.sync(); }, step(ms) { for (const q of live) q.step(ms); }, leave() { draft = order = null; quit(); }, edit() { if (!draft) go.click(); } };
      return p;
    });
    function bestParty() { const s = S(), n = R.seats(s), L = Object.keys(s.heroes).map(id => [id, R.stat(s, id).pow]).sort((a, b) => b[1] - a[1]).map(q => q[0]), out = L.slice(0, n), isH = i => D.heroes[i].role === 'heal' || D.heroes[i].s.some(k => k[2].some(e => e.k === 'heal' || e.k === 'regen')), isD = i => D.heroes[i].role === 'def' || D.heroes[i].s.some(k => k[2].some(e => e.k === 'taunt')); if (n >= 3) for (const fn of [isH, isD]) { if (out.some(fn)) continue; const c = L.find(fn); if (!c) continue; for (let i = out.length - 1; i >= 0; i--) { if (!isH(out[i]) && !isD(out[i])) { out.splice(i, 1); break; } } if (out.length < n) out.push(c); } const W = { def: 0, atk: 1, all: 2, mag: 3, heal: 4 }; return out.sort((a, b) => (W[D.heroes[a].role] ?? 9) - (W[D.heroes[b].role] ?? 9)); }

    /* ---- 冒険者の詳細 ---- 上半分は出会える土地に立つ姿と要約（表示専用）、下半分はタブと育成操作 */
    let lastTab = 'stat';
    function figure(id) { const X = D.heroes[id], k = tall() ? 3 : 2, im = I.living(id, 64, 56, k), pw = el('b', 'pw', ''), lv = el('b', ''), cap = el('small', ''), xp = bar('gold'), st = el('div', 'st one', im), e = stage(st, el('div', 'card', el('div', 'nm', rar(X.r), X.n), el('small', '', T.role[X.role] + '・' + T.dmgType[X.t]), el('div', 'l', el('span', '', '戦力'), pw), el('div', 'l', el('span', '', 'Lv'), el('span', '', lv, ' ', cap)), xp)); return { e, step: im.step, quit: im.quit, sync() { const h = H(id), o = R.stat(S(), id); text(pw, T.num(o.pow)); text(lv, h.l); text(cap, '/ ' + R.cap(X.r, h.b)); xp.set(h.x / R.need(h.l)); } }; }
    function detail(id0) {
      let id = id0, tab = lastTab, view = null, fig = null; const top = el('div', 'stage'), box = el('div', 'pg in');
      const move = d => { const L = sorted(), i = (L.indexOf(id) + d + L.length) % L.length; id = L[i]; look(); build(); ui.sync(); };
      const sg = seg([['stat', '能力'], ['skill', '技'], ['board', '盤'], ['limit', '突破']], tab, k => { tab = lastTab = k; build(); p.sync(); }), a = plate('', () => move(-1)), b = plate('', () => move(1)); a.firstChild.append(I.icon('prev', 2)); b.firstChild.append(I.icon('prev', 2)); b.firstChild.style.transform = 'scaleX(-1)'; a.style.width = b.style.width = '40px'; a.setAttribute('aria-label', '前の冒険者'); b.setAttribute('aria-label', '次の冒険者');
      const marks = {}; for (const k of ['board', 'limit']) { marks[k] = el('span', 'mk', I.icon('mark', 2)); sg.of[k].append(marks[k]); }
      const V = { stat: vStat, skill: vSkill, board: vBoard, limit: vLimit }, look = () => { if (fig) fig.quit(); fig = figure(id); top.replaceChildren(fig.e); }, build = () => { view = V[tab](id, () => p.sync()); box.replaceChildren(view.root); };
      const p = { title: () => D.heroes[id].full, top, root: pg(box, el('div', 'tabs', a, sg, b)), reset() { lastTab = 'stat'; }, enter() { look(); build(); }, leave() { if (fig) fig.quit(); fig = view = null; box.replaceChildren(); top.replaceChildren(); }, resize() { if (view && view.resize) view.resize(); }, sync() { cls(sg.of.board, 'has', R.canAny(S(), id) && R.left(id, H(id)) >= H(id).bd.n * 14); cls(sg.of.limit, 'has', R.canBreak(S(), id)); if (fig) fig.sync(); if (view) view.sync(); }, live() { if (fig) fig.sync(); if (view) view.sync(1); }, step(ms) { if (fig) fig.step(ms); } }; return p;
    }
    function vStat(id) {
      const X = D.heroes[id], tb = table(D.STATS.map(k => [k, D.STAT[k]]).concat([['arm', '武器']])), eq = {}, E = el('div', 'eq3', Object.keys(D.SLOT).map(k => { const i = el('span', 'it no'), n = el('span', 'nm'), l = el('span', 'sm'); const b = btn('eqb', () => ui.push(choose(id, k)), i, n, l); eq[k] = [i, n, l]; return b; }));
      return { root: sc(el('div', 'box', tb), hd('装備'), E, hd('プロフィール'), note(X.story)), sync() { const s = S(), h = H(id), o = R.stat(s, id); for (const k of D.STATS) tb.set(k, k === 'spd' ? Math.round(o.spd) : T.stat(k, o[k])); tb.set('arm', D.ARMS[o.arm].n); for (const k in eq) { const it = s.items[h.eq[k]], [i, n, l] = eq[k]; cls(i, 'no', !it); if (it) SL.repic(i, it); text(n, it ? R.itemName(it) : D.SLOT[k]); text(l, it ? D.RAR[it.r] + ' Lv' + T.num(it.l) : '未装備'); } } };
    }
    function vSkill(id) {
      const X = D.heroes[id], L = X.s.map((s, i) => { const lv = el('span', 'r'), tx = el('p', ''), nx = el('p', 'nx'), b = bar(''); return { i, lv, tx, nx, b, e: el('div', 'box sk', el('h4', '', s[0], lv), tx, nx, b) }; }), P = X.p.map((q, i) => { const tx = el('p', ''); return { i, tx, e: el('div', 'box sk', el('h4', '', q[0]), tx) }; }), xt = el('p', ''), xl = el('span', 'r'), xe = el('div', 'box sk', el('h4', '', X.x[0], xl), xt);
      return { root: sc(hd('スキル'), L.map(q => q.e), hd('パッシブ'), P.map(q => q.e), hd('専用武器'), xe), sync() { const h = H(id); for (const q of L) { const k = R.skill(id, q.i, h), u = h.s[q.i], a = R.skillUse(k.lv), b = R.skillUse(k.lv + 1); text(q.lv, 'Lv' + k.lv + '　CT ' + T.sec(k.ct)); text(q.tx, T.skill(id, q.i, h).join('。') + '。'); const n = R.nodeLv.findIndex(v => k.lv < v); text(q.nx, n >= 0 ? 'Lv' + R.nodeLv[n] + '解放: ' + T.mod(X.s[q.i][3].split(' ')[n]) : k.lv >= R.skillMax ? '最大Lv到達' : '使用回数で威力上昇'); q.b.set(k.lv >= R.skillMax ? 1 : (u - a) / (b - a)); } for (const q of P) text(q.tx, T.pas(id, q.i, h) + '。'); cls(xe, 'no', !h.ex); text(xl, h.ex ? '★' + h.ex + ' / 11' : '未所持'); text(xt, T.ex(id, h) + '。'); } };
    }
    /* 能力盤。ドット絵の六角盤を描き、タップ位置に最も近いマスを選択する */
    const LET = { hp: '#.#|#.#|###|#.#|#.#', atk: '.#.|#.#|###|#.#|#.#', def: '##.|#.#|#.#|#.#|##.', int: '###|.#.|.#.|.#.|###', res: '##.|#.#|##.|#.#|#.#', spd: '.##|#..|.#.|..#|##.' }, BC = { hp: '#b8483a', atk: '#c9822c', def: '#3c6fb0', int: '#6a56a8', res: '#3f8a78', spd: '#b0a23a', m: '#efe3c4', b: '#a8261f', o: '#77747a' };
    let sel = {};
    function vBoard(id, again) {
      const CW = 14, CH = 17, PT = 13, AW = CW * 9 + 2, AH = PT * 8 + CH + 2, cv = I.sheet(AW, AH), x = cv.getContext('2d'), hexA = el('div', 'hex', cv), t1 = el('b', ''), t2 = el('span', ''), inn = el('div', 'in'), one = plate('解放する', () => open(), 'red'), two = [0, 1].map(c => { const b = plate('', () => open(c)); b.classList.add('two'); return b; }), all = plate('一括解放', () => { const n = R.openAll(S(), id); if (n) { done('node'); ui.say(n + 'マスを解放しました'); } else ui.say(why(0), 1); }), next = plate('次の盤へ', () => { if (R.nextBoard(S(), id)) { sel[id] = 0; done('limit'); } }, 'red'), root = el('div', 'bd', hexA, el('div', 'bs', el('div', 'bhd', t1, t2), inn, two, one, all, next)); let k = 2, sig = '', at = 0;
      const pos = R.HEX.map(q => [Math.round((q[0] + q[1] / 2 + 4) * CW + CW / 2 + 1), (q[1] + 4) * PT + Math.floor(CH / 2) + 1]); const why = i => { const h = H(id), c = R.board(id, h.bd.n)[i]; if (i && !R.canOpen(h, i)) return '隣接するマスから順に解放できます'; if (R.left(id, h) < (i ? c[3] : h.bd.n)) return '能力Ptが不足（Lvアップで獲得）'; if (i && S().scrap < c[4]) return '端材が不足しています'; return '一括解放できるマスなし（大マスは個別選択）'; };
      const done = n => { app.changed(); SL.snd.play(n, 0.6); sig = ''; again(); }; const open = c => { const i = sel[id] || 0, h = H(id); if (h.bd.f.includes(i) && c !== undefined) { if (h.bd.c[i] !== c && R.swapBig(S(), id, i)) { done('ok'); ui.say('強化効果を変更しました'); } return; } if (R.open(S(), id, i, c)) done('node'); else ui.say(why(i), 1); };
      const hexIn = (dx, dy) => Math.abs(dx) <= CW / 2 - 0.6 && Math.abs(dy) + Math.abs(dx) * 0.58 <= CH / 2 + 0.1;
      const draw = () => { const h = H(id), B = R.board(id, h.bd.n), cur = sel[id] || 0, im = x.createImageData(AW, AH), put = (X, Y, c) => { if (X < 0 || Y < 0 || X >= AW || Y >= AH) return; const j = (Y * AW + X) * 4; im.data[j] = c[0]; im.data[j + 1] = c[1]; im.data[j + 2] = c[2]; im.data[j + 3] = 255; }, hx = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), mul = (c, m, a) => c.map((v, i) => Math.min(255, v * m + (a ? a[i] : 0)));
        B.forEach((c, i) => { const [X, Y] = pos[i], op = h.bd.f.includes(i), can = !op && R.canOpen(h, i), col = hx(BC[c[0] === 's' ? c[1] : c[0]]), base = op ? col : can ? mul(col, 0.42, [16, 16, 20]) : mul(col, 0.16, [24, 23, 28]); for (let dy = -9; dy <= 9; dy++) for (let dx = -7; dx <= 6; dx++) { const ux = dx + 0.5; if (!hexIn(ux, dy)) continue; const rim = !hexIn(ux - 1.01, dy) || !hexIn(ux + 1.01, dy) || !hexIn(ux, dy - 1.01) || !hexIn(ux, dy + 1.01); put(X + dx, Y + dy, i === cur ? rim ? [255, 236, 160] : base : rim ? can ? [214, 200, 164] : [15, 14, 19] : op && dy < -4 ? mul(base, 1.22) : base); }
          const ink = op ? c[0] === 'm' ? [70, 58, 40] : [255, 250, 240] : can ? [240, 230, 204] : [104, 100, 108]; if (c[0] === 's') { LET[c[1]].split('|').forEach((r, b) => [...r].forEach((q, a) => { if (q === '#') put(X - 1 + a, Y - 2 + b, ink); })); } else if (c[0] === 'm') { for (let a = -3; a <= 2; a++) for (let b = -3; b <= 2; b++) if (Math.hypot(a + 0.5, b + 0.5) < 3 && (Math.hypot(a + 0.5, b + 0.5) > 1.2)) put(X + a, Y + b + 1, ink); } else if (c[0] === 'b') { for (let a = -4; a <= 3; a++) for (let b = -4; b <= 3; b++) { const d = Math.abs(a + 0.5) + Math.abs(b + 0.5); if (d < 4.6 && d > 2.2 || d < 1.2) put(X + a, Y + b + 1, ink); } } }); x.putImageData(im, 0, 0); };
      const fit = () => { const w = hexA.clientWidth - 6, h = hexA.clientHeight - 6, dp = window.devicePixelRatio || 1; if (w < 10 || h < 10) return; k = Math.max(1, Math.floor(Math.min(w / AW, h / AH) * dp) / dp); cv.style.width = AW * k + 'px'; cv.style.height = AH * k + 'px'; };
      cv.addEventListener('click', e => { const r = cv.getBoundingClientRect(), X = (e.clientX - r.left) / k, Y = (e.clientY - r.top) / k; let b = 0, d0 = 1e9; pos.forEach((q, i) => { const d = Math.hypot(q[0] - X, (q[1] - Y) * 0.95); if (d < d0) { d0 = d; b = i; } }); if ((sel[id] || 0) === b && b) { const h = H(id), c = R.board(id, h.bd.n)[b]; if (c[0] !== 'b' && !h.bd.f.includes(b)) { open(); return; } } sel[id] = b; SL.snd.play('tap', 0.4); sig = ''; again(); });
      return { root, resize: fit, sync() {
        if (!at) { fit(); at = 1; } const s = S(), h = H(id), B = R.board(id, h.bd.n), i = sel[id] || 0, c = B[i], op = h.bd.f.includes(i), left = R.left(id, h), full = h.bd.f.length >= 61, z = h.bd.n + '/' + h.bd.f.length + '/' + i + '/' + JSON.stringify(h.bd.c); text(t1, h.bd.n + '枚目'); text(t2, '残Pt ' + T.num(left)); if (z !== sig) { sig = z; draw(); }
        const o = [c[0] === 'o' ? 'マスを選択して詳細表示' : c[0] === 'b' ? '「' + D.heroes[id].s[c[1][0]][0] + '」強化分岐' : D.STAT[c[1]] + ' +' + c[2] + '%', c[0] === 'o' ? '' : op ? c[0] === 'b' ? 'タップでいつでも切替可' : '解放済み' : '必要: ' + c[3] + 'Pt' + (c[4] ? '、端材' + T.num(c[4]) : '')]; if (inn.$z !== o.join()) { inn.$z = o.join(); inn.replaceChildren(el('div', '', o[0]), el('div', 'sm', o[1])); }
        two.forEach((b, n) => { b.hidden = c[0] !== 'b'; if (c[0] === 'b') { text(b.firstChild, c[1][1].length ? T.mod(c[1][1][n]) : ''); cls(b, 'on', op && h.bd.c[i] === n); } }); one.hidden = c[0] === 'b' || full; one.disabled = c[0] === 'o' || op || !R.canOpen(h, i) || left < c[3] || s.scrap < c[4]; all.hidden = full; next.hidden = !full;
      } };
    }
    function vLimit(id, again) {
      const X = D.heroes[id], r = X.r, Q = D.rar[r], n = el('b', ''), kk = el('span', ''), kb = bar('gold'), tb = table([['cap', '最大Lv'], ['mul', 'ステータス倍率']], 'one'), go = plate('限界突破する', () => { if (R.breakLimit(S(), id)) { app.changed(); SL.snd.play('limit', 0.8); ui.say(X.n + 'が限界突破しました'); again(); } }, 'red'), xl = el('span', 'r'), xt = el('p', ''), xe = el('div', 'box sk', el('h4', '', X.x[0], xl), el('p', 'note', X.x[1]), xt), lands = D.lands.filter(l => l.kake.includes(id)).map(l => l.n).join('、');
      return { root: sc(el('div', 'box', el('div', 'set', el('span', 'lb', '限界突破 '), n, el('span', 'gr', ''), kk), kb, tb, el('div', 'fld', go), el('p', 'sm', 'ドロップ地域: ' + lands)), hd('専用武器'), xe, el('p', 'sm', '同地域でまれにドロップします。')), sync() { const h = H(id), full = h.b >= Q.step, c = full ? 0 : R.kakeNeed(r, h.b); text(n, h.b + ' / ' + Q.step); text(kk, full ? '欠片 ' + T.num(h.k) : '欠片 ' + T.num(h.k) + ' / ' + T.num(c)); kb.set(full ? 1 : h.k / c); tb.set('cap', R.cap(r, h.b) + (full ? '（最大）' : ' → ' + R.cap(r, h.b + 1))); tb.set('mul', full ? '最大' : '×' + (Math.round(Q.grow * 100) / 100)); go.disabled = !R.canBreak(S(), id); go.style.width = '100%'; cls(xe, 'no', !h.ex); text(xl, h.ex ? '★' + h.ex + ' / 11' : '未所持'); text(xt, T.ex(id, h) + '。' + (h.ex ? '全基本ステータス+' + Math.round((0.2 + 0.04 * (h.ex - 1)) * 100) + '%。' : '')); } };
    }

    /* ==== 装備 ==== 上半分に選んだ装備の詳細（表示専用）、下半分で一覧・絞り込み・操作 */
    const SORT = { pow: '戦力順', new: '入手順', rar: 'レア度順' }, by = { pow: (a, b) => R.worth(b) - R.worth(a), new: (a, b) => b.id - a.id, rar: (a, b) => b.r - a.r || R.worth(b) - R.worth(a) };
    const cell = (it, fn) => { const o = el('span', 'own'), l = el('span', 'lk', I.icon('lock', 1)), b = btn('gc q' + it.r, () => fn(it.id), SL.itemPic(it), el('span', 'lv', 'Lv' + T.num(it.l)), o, l); b.o = o; b.k = l; b.setAttribute('aria-label', D.RAR[it.r] + ' ' + R.itemName(it)); return b; };
    ui.reg('gear', () => {
      let sl = 'w', ver = '', cur = 0, seenAt = ''; const grid = el('div', 'gears'), none = note('まだ装備を持っていません。敵を倒すとドロップします。'), peek = el('div', 'tpeek');
      const autoBtn = plate('おまかせ', () => { const n = R.auto(S(), S().party); if (n) { app.changed(); SL.snd.play('clang', 0.5); } app.seen('gear'); ver = ''; ui.say(n ? n + 'か所の装備を更新しました' : '現在の装備が最適です'); p.sync(); }), junkBtn = plate('一括分解', () => junk(() => { ver = ''; ui.sync(); }));
      const sort = plate('', () => { const K = Object.keys(SORT); S().opt.sort = K[(K.indexOf(S().opt.sort) + 1) % K.length]; ver = ''; app.save(); p.sync(); }), scr = sc(el('div', 'bar2', sort, autoBtn, junkBtn), none, grid), sg = seg(Object.entries(D.SLOT), sl, k => { sl = k; ver = ''; cur = 0; p.y = 0; scr.scrollTop = 0; p.sync(); });

      const br = plate('分解', () => { const it = S().items[cur]; if (!it) return; ui.win('装備を分解', [note2(D.RAR[it.r] + '「' + R.itemName(it) + '」を分解して端材を' + R.scrapOf(it) + '個獲得します。元には戻せません。')], [['やめる', null], ['分解する', () => { R.breakItems(S(), [it.id]); app.changed(1); SL.snd.play('clang', 0.6); cur = 0; ver = ''; p.sync(); }, 'red']]); });
      const lk = plate('ロック', () => { const it = S().items[cur]; if (!it) return; it.k = it.k ? 0 : 1; app.save(); ver = ''; p.sync(); });
      const eq = plate('装備する', () => { if (S().items[cur]) ui.push(wearer(cur)); }, 'red');
      const look = () => {
        const it = S().items[cur], o = it ? R.ownerOf(S(), cur) : '', z = it ? [cur, o, it.k].join() : 'empty';
        br.disabled = !it || !!it.k || !!o; lk.disabled = !it; eq.disabled = !it; text(lk.firstChild, it && it.k ? 'ロック解除' : 'ロック');
        if (z === seenAt) return; seenAt = z; cls(peek, 'empty', !it);
        if (!it) { peek.replaceChildren(el('p', 'sm', '装備を選ぶと詳細がここに表示されます。')); return; }
        const L = D.lands.find(l => l.id === it.g), pic = el('div', 'gc q' + it.r, SL.itemPic(it));
        peek.replaceChildren(el('div', 'pt', pic, el('div', 'gr', el('div', 'nm', rar(it.r), R.itemName(it)), el('div', 'sm', D.typeName(it.t) + '　Lv' + T.num(it.l) + '　' + L.n + '産'), el('div', 'sm', o ? D.heroes[o].n + 'が装備中' : 'だれも装備していない'))), el('div', 'pb', el('div', 'tb', lines(it).map(([n, v]) => el('div', '', el('span', '', n), el('span', '', v))), it.a.map(a => el('div', 'af', el('span', '', D.STAT[a[0]]), el('span', '', '+' + a[1] + '%'))))));
      };
      const p = { title: () => '装備 ' + Object.keys(S().items).length + ' / ' + R.BAG, top: peek, root: pg(scr, el('div', 'foot', br, lk, eq), el('div', 'tabs', sg)), scr, enter() { ver = ''; app.seen('gear'); }, reset() { sl = 'w'; sg.set(sl); cur = 0; ver = ''; p.y = 0; }, sync() { const s = S(); text(sort.firstChild, SORT[s.opt.sort] || SORT.pow); const v = sl + s.nid + '/' + Object.keys(s.items).length + s.opt.sort + app.ver + '/' + cur; if (v !== ver) { ver = v; const L = Object.values(s.items).filter(i => D.slotOf(i.t) === sl).sort(by[s.opt.sort] || by.pow), own = {}; if (!s.items[cur]) { cur = L.length ? L[0].id : 0; ver = ''; } for (const h in s.heroes) for (const k in s.heroes[h].eq) if (s.heroes[h].eq[k]) own[s.heroes[h].eq[k]] = h; none.hidden = !!L.length; keyed(grid, L, i => i.id, i => cell(i, d => { cur = d; ver = ''; p.sync(); }), (b, i) => { const h = own[i.id]; b.o.hidden = !h; if (h) text(b.o, D.heroes[h].n); b.k.hidden = !i.k; cls(b, 'on', i.id === cur); }); } look(); }, live() { ui.sync(); } }; return p;
    });
    function junk(then) {
      let lim = 1; const out = el('p', 'note', ''), ids = () => { const s = S(); return Object.values(s.items).filter(i => i.r <= lim && !i.k && !R.ownerOf(s, i.id)).map(i => i.id); }, up = () => { const L = ids(); let n = 0; for (const i of L) n += R.scrapOf(S().items[i]); text(out, L.length ? L.length + '個を分解 → 端材 +' + T.num(n) : '対象の装備がありません。'); }; out.style.color = '#2b2a33';
      const sg = seg([0, 1, 2, 3, 4, 5].map(r => [r, D.RAR[r]]), lim, k => { lim = +k; up(); }); sg.classList.add('tight'); up(); ui.win('一括分解', [sg, el('div', 'fld', out), el('p', 'sm', '選んだレア度以下が対象です。装備中とロック済は残ります。')], [['やめる', null], ['分解する', () => { const L = ids(); if (!L.length) return false; const [n, q] = R.breakItems(S(), L); app.changed(1); SL.snd.play('clang', 0.6); ui.say(n + '個を分解（端材 +' + T.num(q) + '）'); then(); }, 'red']]);
    }
    const lines = it => { const s = R.itemStats(it); return ['hp', 'atk', 'def', 'int', 'res'].filter(k => s[k] >= 1).map(k => [D.STAT[k], T.num(s[k])]); };
    const note2 = s => { const n = note(s); n.style.color = '#2b2a33'; return n; };
    /* 装備する冒険者を選ぶ（下半分のみ） */
    function wearer(iid) {
      const it = S().items[iid]; if (!it) { const p = { title: '装備する冒険者', root: pg(sc()), sync() { setTimeout(() => ui.top() === p && ui.back(), 0); } }; return p; }
      const sl = D.slotOf(it.t), box = el('div', ''), scr = sc(box); const p = { title: '装備する冒険者', root: pg(scr), scr, sync() { const s = S(); if (!s.items[iid]) { setTimeout(() => ui.top() === p && ui.back(), 0); return; } keyed(box, sorted(), q => q, id => { const d = el('span', 'dif'), c = el('div', 'sb'), b = btn('row', () => { if (R.ownerOf(S(), iid) === id) { ui.say('すでに装備中です', 1); return; } R.equip(S(), id, iid); app.changed(); SL.snd.play('clang', 0.5); ui.say(D.heroes[id].n + 'に装備しました'); ui.back(); }, I.face(id, 2), el('div', 'gr', el('div', 'nm', rar(D.heroes[id].r), D.heroes[id].n), c), d); b.d = d; b.c = c; return b; }, (b, id) => { const e = s.items[H(id).eq[sl]]; text(b.c, e ? '現在: ' + D.RAR[e.r] + ' ' + R.itemName(e) : '現在: 未装備'); if (e && e.id === iid) { cls(b.d, 'up', 0); cls(b.d, 'dn', 0); text(b.d, '装備中'); } else diff(b.d, R.stat(s, id).pow, R.stat(s, id, { [sl]: it }).pow); }); } }; return p;
    }
    /* 冒険者の側から装備を選ぶ（下半分のみ） */
    function choose(id, sl) {
      const box = el('div', ''), scr = sc(box), off = plate('外す', () => { H(id).eq[sl] = 0; app.changed(); p.sync(); }), auto = plate('おまかせ装備', () => { const n = R.auto(S(), [id].concat(S().party.filter(i => i !== id))); app.changed(); ui.say(n ? n + 'か所の装備を更新しました' : '現在の装備が最適です'); p.sync(); }, 'red'); let ver = -1;
      const p = { title: () => D.heroes[id].n + 'の' + D.SLOT[sl], root: pg(scr, el('div', 'foot', off, auto)), scr, sync() {
        const s = S(), base = R.stat(s, id).pow, cur = H(id).eq[sl], cnt = s.nid + '/' + Object.keys(s.items).length; if (ver !== cnt || !p.L) { p.L = Object.values(s.items).filter(i => D.slotOf(i.t) === sl).map(i => [i.id, R.stat(s, id, { [sl]: i }).pow]).sort((a, b) => b[1] - a[1]).map(q => q[0]); ver = cnt; } const L = p.L.filter(i => s.items[i]); off.disabled = !cur; if (!L.length) { box.replaceChildren(note('装備できるアイテムがありません。敵を倒すとドロップします。')); box.$k = null; return; }
        keyed(box, L, q => q, iid => { const it = s.items[iid], d = el('span', 'dif'), c = el('div', 'sb'), b = btn('row', () => { if (H(id).eq[sl] === iid) return; const o = R.ownerOf(S(), iid); R.equip(S(), id, iid); app.changed(); SL.snd.play('clang', 0.5); if (o) ui.say(D.heroes[o].n + 'と装備を交換しました'); p.sync(); }, SL.itemPic(it), el('div', 'gr', el('div', 'nm', rar(it.r), R.itemName(it)), c), d); c.classList.add('w'); b.d = d; b.c = c; b.a = it.a.map(T.aff).join('、') || '追加効果なし'; b.v = 'Lv' + T.num(it.l) + ' '; return b; }, (b, iid) => { const o = R.ownerOf(s, iid); cls(b, 'on', iid === cur); text(b.c, b.v + (o && o !== id ? '（' + D.heroes[o].n + '装備中）' : '') + b.a); if (iid === cur) { cls(b.d, 'up', 0); cls(b.d, 'dn', 0); text(b.d, '装備中'); } else diff(b.d, base, R.stat(s, id, { [sl]: s.items[iid] }).pow); }); }, live() { p.sync(); } }; return p;
    }

    /* ==== 行き先 ==== 上半分に世界地図と選んだ地域の詳細（表示専用）、下半分で36地域を選択・出撃 */
    const CLS = f => D.foes[f].weak.map(c => D.CLASS[c]).join('・'), WD = SL.world;
    ui.reg('place', () => {
      const cv = I.sheet(8, 8), here = el('span', 'here', I.icon('place', 2)), map = el('div', 'world', cv, here);
      const tCode = el('span', 'tagc', ''), tName = el('h2', ''), tClr = el('span', 'tagb', '撃破済'), tLv = el('span', 'sm', ''), tPow = el('b', ''), tBoss = el('small', ''), tNote = el('p', 'tp-note', ''), tKake = el('div', 'tp-kake'), tFoes = el('div', 'fos');
      const top = el('div', 'tplace', el('div', 'tp-top', map, el('div', 'tp-meta', el('div', 'tp-head', tCode, tName, tClr), el('div', 'tp-pow', tLv, tPow), tBoss, tNote, tKake)), el('div', 'tp-bot', tFoes));
      const mine = el('b', ''), clrStat = el('small', ''), listBox = el('div', 'lands'), scr = sc(listBox);
      const fitBtn = plate('適正地域', () => { sel = R.fitLand(S()).id; p.sync(); scrollSel(); }), turn = d => { const b = plate('', () => { sel = D.lands[(D.land[sel].i + d + D.lands.length) % D.lands.length].id; p.sync(); scrollSel(); }, 'navy nar'); b.firstChild.append(I.icon('prev', 2)); if (d > 0) b.firstChild.style.transform = 'scaleX(-1)'; b.setAttribute('aria-label', d > 0 ? '次の地域' : '前の地域'); return b; };
      const go = plate('', () => { app.go(sel); ui.say(D.land[sel].n + 'へ向かいます'); p.sync(); }, 'red');
      let sel = '', sz = '', sig = '';
      const scrollSel = () => { const b = listBox.$k && listBox.$k.get(sel); if (b) b.scrollIntoView({ block: 'nearest' }); };
      const draw = () => {
        const w = top.clientWidth, h = top.clientHeight, dp = window.devicePixelRatio || 1; if (!w || !h) return;
        const q = Math.max(120, Math.floor(Math.min(w * 0.55, h - (h > 330 ? 172 : 118)) / 6) * 6), cl = R.bossCleared(S()), k = q + '/' + dp + '/' + R.fitLand(S()).i + '/' + cl + '/' + sel;
        if (k === sz) return; sz = k; map.style.width = map.style.height = q + 'px';
        const N = Math.round(q * dp);
        I.world(s => {
          if (sz !== k) return; cv.width = cv.height = N; cv.style.width = cv.style.height = q + 'px';
          const x = cv.getContext('2d'); x.imageSmoothingEnabled = N < 576 * 1.5; x.imageSmoothingQuality = 'high'; x.drawImage(s, 0, 0, N, N);
          const pw = R.partyPow(S()), st = S();
          /* 土地の形どおりに、まだ早い所を暗くし、選んだ所の縁を明るく取る。倒した主の印はまん中に置く */
          const G_ = 288, own = WD.edge()[0], m = I.sheet(G_, G_), y = m.getContext('2d'), im = y.createImageData(G_, G_), low = WD.ORDER.map(q => pw < R.reqPow(D.land[q].lv) * 0.8), me = WD.ORDER.indexOf(sel), at_ = (i, j) => own[Math.min(1151, j * 4) * 576 + Math.min(575, i * 2)];
          for (let j = 0; j < G_; j++) for (let i = 0; i < G_; i++) { const o = at_(i, j), e = i < G_ - 1 && at_(i + 1, j) !== o || j < G_ - 1 && at_(i, j + 1) !== o, w2 = o === me && (e || i > 1 && at_(i - 1, j) !== o || j > 1 && at_(i, j - 1) !== o || at_(Math.min(G_ - 1, i + 2), j) !== o || at_(i, Math.min(G_ - 1, j + 2)) !== o || at_(Math.max(0, i - 2), j) !== o || at_(i, Math.max(0, j - 2)) !== o), k = (j * G_ + i) * 4; const v = w2 ? [250, 240, 214, 255] : e ? [15, 14, 19, 170] : low[o] ? [16, 15, 22, 128] : [0, 0, 0, 0]; for (let q = 0; q < 4; q++) im.data[k + q] = v[q]; }
          y.putImageData(im, 0, 0); x.imageSmoothingEnabled = true; x.drawImage(m, 0, 0, N, N);
          for (const l of D.lands) if (st.area[l.id] && st.area[l.id].b > 0) { const p = WD.mid(l.id), d = Math.max(3, Math.round(dp * 2.5)), X = Math.round(p[0] / 576 * N), Y = Math.round(p[1] / 1152 * N); x.fillStyle = '#0f0e13'; x.fillRect(X - 1, Y - 1, d + 2, d + 2); x.fillStyle = '#f0c452'; x.fillRect(X, Y, d, d); }
        });
      };
      const at = (e, id) => { const a = D.land[id] && WD.mid(id); e.hidden = !a; if (a) { e.style.left = a[0] / 5.76 + '%'; e.style.top = a[1] / 11.52 + '%'; } };
      const fillTop = id => {
        const l = D.land[id], s = S(), pw = R.partyPow(s), q = R.reqPow(l.lv), a = s.area[id] || { k: 0, b: 0 };
        text(tCode, l.i + 1); text(tName, l.n); tClr.hidden = !(a.b > 0); text(tLv, '適正Lv ' + l.lv); text(tPow, '推奨 ' + T.num(q)); cls(tPow, 'up', pw >= q); cls(tPow, 'dn', pw < q * 0.8);
        text(tBoss, pw < q * 0.8 ? 'ボス出現には推奨の8割が必要' : 'ボスがときどき現れます');
        if (sig !== id) {
          sig = id; text(tNote, l.note);
          tKake.replaceChildren(...l.kake.map(h => el('div', 'kh', I.face(h, 2), el('span', '', D.heroes[h].n))));
          tFoes.replaceChildren(...l.foes.concat(l.boss).map(f => el('div', 'fo' + (f === l.boss ? ' bo' : ''), I.body(f, 84, 88, 1, 0, 1), el('div', 'nm', D.foes[f].n), el('div', 'sm', CLS(f)))));
        }
      };
      const p = {
        title: '行き先', top, root: pg(el('div', 'rate', el('span', 'gr', '戦力 ', mine), clrStat), scr, el('div', 'foot', turn(-1), fitBtn, turn(1), go)), scr, reset() { sel = ''; p.y = 0; },
        enter() { if (!sel || !D.land[sel]) sel = S().land; app.seen('place'); setTimeout(scrollSel, 0); }, resize() { sz = ''; },
        sync() {
          const s = S(), pw = R.partyPow(s), nb = WD.neighbours(app.W.land), cl = R.bossCleared(s), nx = R.nextSeat(s);
          if (!sel || !D.land[sel]) sel = s.land;
          draw(); at(here, app.W.land); fillTop(sel);
          text(mine, T.num(pw)); text(clrStat, 'ボス撃破 ' + cl + '/' + D.lands.length + (nx ? '（' + nx + 'で枠+1）' : ''));
          keyed(listBox, D.lands, l => l.id, l => {
            const sb = el('span', 'sb'), df = el('span', 'dif'), tg = el('span', 'tagb', '撃破'), b = btn('ld', () => { sel = l.id; p.sync(); }, el('span', 'a', el('span', 'tagc', l.i + 1), el('span', 'nm', l.n)), el('span', 'a', sb, tg, df));
            b.sb = sb; b.df = df; b.tg = tg; return b;
          }, (b, l) => {
            const q = R.reqPow(l.lv), a = s.area[l.id], isCur = app.W.land === l.id, isNb = nb.includes(l.id);
            cls(b, 'on', l.id === sel); b.tg.hidden = !(a && a.b > 0);
            text(b.sb, isCur ? '現在地' : isNb ? '隣' : 'Lv' + l.lv); cls(b.sb, 'hot', isCur || isNb);
            text(b.df, T.num(q)); cls(b.df, 'up', pw >= q); cls(b.df, 'dn', pw < q * 0.8);
          });
          const on = s.land === sel; go.disabled = on;
          text(go.firstChild, on ? app.W.dest ? '移動中' : '探索中' : nb.includes(sel) ? '歩いて向かう' : 'ここへ出撃');
        },
        live() { p.sync(); }
      };
      return p;
    });

    /* ==== 戦いの情報 ==== 上半分の戦いを見ながら、次のボスまでの道のり、全員の具合、量の計測、拾った物を読む */
    ui.reg('', () => {
      let m = 'd', n = -1; const st = el('span', 'gr', ''), rk = el('b', ''), rm = el('b', ''), rs = el('b', ''), rate = el('div', 'rate', st, el('span', 'q', '討伐 ', rk), el('span', 'q', I.icon('money', 1), rm), el('span', 'q', I.icon('stone', 1), rs), el('small', '', '/分')), grid = el('div', 'ten'), got = el('div', 'loot'), sg = seg([['d', '与ダメージ'], ['t', '被ダメージ'], ['h', '回復']], m, k => { m = k; p.live(); });
      const make = q => {
        if (!q.u) return q.no ? el('div', 'mc lk', I.icon('lock', 2), el('small', '', 'ボス'), el('small', '', q.no)) : btn('mc em', () => { ui.root('hero'); const t = ui.top(); if (t.edit) t.edit(); }, I.icon('plus', 2), el('small', '', '空き'));
        const u = q.u, hb = bar('grn'), ct = u.sk.map(() => { const f = el('i', ''), c = el('span', 'ct', f); c.f = f; return c; }), v = el('b', ''), vb = bar('blue'), r = btn('mc', () => { ui.root('hero'); ui.push(detail(u.id)); }, el('span', 'fc', I.face(u.id, 2)), hb, el('span', 'cts', ct), v, vb); r.setAttribute('aria-label', D.heroes[u.id].n); return Object.assign(r, { hb, ct, v, vb });
      };
      const p = { title: () => D.land[app.W.land].n, root: pg(rate, grid, got, el('div', 'tabs', sg)), sync() { p.live(); }, live() {
        const s = S(), W = app.W, k = app.gain, mn = Math.max(0.5, (W.t - k.t) / 60); ui.name(p.title());
        text(st, W.wipe > 0 ? '全滅。立て直し中' : W.boss && W.boss.hp > 0 ? 'ボスと交戦中' : W.dest ? D.land[W.dest].n + 'へ' : W.fight ? '戦闘 ' + Math.floor(W.ft || 0) + '秒' : W.scene === 'room' ? '建物を探索中' : '探索中');
        text(rk, (k.kills / mn).toFixed(1)); text(rm, T.num(k.money / mn)); text(rs, (k.stone / mn).toFixed(1));
        const old = W.past && (W.ft || 0) < 3, t = old ? W.past.t : Math.max(1, W.ft || 0), of = u => { const q = old && u.mp || u.m; return q ? q[m] : 0; }, seats = R.seats(s), cl = R.bossCleared(s); let mx = 1; for (const u of W.party) mx = Math.max(mx, of(u));
        const L = []; for (let i = 0; i < 10; i++) { const u = W.party[i]; if (u) L.push({ k: u.id + u.sk.length, u }); else if (i < seats) L.push({ k: 'e' + i }); else { const need = D.SEATS[i - 4]; L.push({ k: 'l' + i + '/' + cl, no: cl + '/' + need }); } }
        keyed(grid, L, q => q.k, make, (r, q) => { const u = q.u; if (!u) return; const a = of(u); r.hb.set(u.hp / u.mhp); cls(r.hb, 'red', u.hp < u.mhp * 0.35); cls(r, 'ko', u.hp <= 0); u.sk.forEach((c, i) => { const f = r.ct[i]; cls(f, 'on', c.cd <= 0); const v = 'scaleX(' + Math.max(0, Math.min(1, 1 - c.cd / c.ct)).toFixed(2) + ')'; if (f.v !== v) f.f.style.transform = f.v = v; }); text(r.v, u.hp <= 0 ? '戦闘不能' : m === 'd' ? T.num(a / t) + '/秒' : T.num(a)); r.vb.set(a / mx); cls(r.vb, 'red', m === 't'); cls(r.vb, 'grn', m === 'h'); });
        if (n !== k.n) { n = k.n; got.replaceChildren(...(k.L.length ? k.L.slice(0, 8).map(e => e.it ? el('span', 'gc q' + e.it.r + (e.keep ? '' : ' off'), SL.itemPic(e.it)) : el('span', 'gc kk' + (e.ex ? ' q6' : ''), I.face(e.id, 1), el('span', 'lv', e.ex ? '専用' : '+' + e.v))) : [el('small', '', '拾った物がここに並びます')])); }
      } }; return p;
    });

    /* ==== 召喚 ==== 上半分は戦闘／扉演出、下半分のみで操作 */
    ui.reg('call', () => {
      const box = el('div', 'pg in'); let k = 'draw', V = {}; const sg = seg([['draw', '召喚'], ['shop', '交換所'], ['kake', '欠片'], ['who', '提供割合']], k, q => { k = q; build(); ui.sync(); });
      const make = { draw, shop, kake, who }, build = () => { const v = V[k] || (V[k] = make[k]()); box.replaceChildren(v.root); };
      const p = { title: () => V[k] ? V[k].title : '召喚', root: pg(box, el('div', 'tabs', sg)), enter() { build(); }, sync() { if (V[k]) V[k].sync(); }, live() { p.sync(); }, reset() { k = 'draw'; V = {}; sg.set(k); } }; return p;
    });
    function draw() {
      const sure = el('span', '', ''), sb = bar('gold'), b1 = plate('', () => pull(1), 'navy'), b10 = plate('', () => pull(10), 'red'), set = (b, a, c) => { b.firstChild.replaceChildren(a, el('small', '', I.icon('stone', 1), ' ' + c)); b.classList.add('tall'); }; set(b1, '1回召喚', D.DRAW); set(b10, '10連召喚', D.DRAW * 10);
      const rates = el('div', 'rates', D.rar.map((q, r) => el('div', '', I.door(r), rar(r), el('div', '', q.rate + '%'))));
      return { title: '召喚', root: pg(sc(rates, el('div', 'box sure', sure, sb), el('p', 'sm', '所持済みの冒険者は欠片×10に変換されます。')), el('div', 'foot', b1, b10)), sync() { const s = S(); text(sure, 'あと' + (D.SURE - s.sure) + '回以内にUR以上が確定'); sb.set(s.sure / D.SURE); b1.disabled = s.stone < D.DRAW; b10.disabled = s.stone < D.DRAW * 10; } };
    }
    function who() { return { title: '提供割合', root: pg(sc(D.RAR.map((n, r) => r).reverse().map(r => { const L = D.HERO.filter(h => D.heroes[h].r === r), pct = +(D.rar[r].rate / L.length).toFixed(3); return el('div', 'row', rar(r), el('div', 'gr', L.map(h => D.heroes[h].full).join('、')), el('span', 'dif', '各 ' + pct + '%')); }), el('p', 'sm', 'UR以上が49回続けて出なければ、50回目はUR以上が確定します。その内訳はUR 66.7%、LR 26.7%、MR 6.7%です。'))), sync() {} }; }
    let busy = false;
    function pull(n) {
      if (busy) return; const L = R.draw(S(), n); if (!L) { ui.say('召喚石が不足しています', 1); return; } app.save(1); app.ver++; busy = true;
      const cells = L.map(q => { const X = D.heroes[q.id], c = el('div', 'hc wait' + (q.fresh ? ' in' : ''), I.face(q.id, 2), rar(q.r), el('span', 'nm', X.n), el('span', q.fresh ? 'tag new' : 'tag', q.fresh ? '新規' : '欠片+10')); return c; }), got = el('div', 'got g' + n, cells), all = plate('一括スキップ', () => app.door.skip()), more = plate(n === 1 ? 'もう1回' : 'もう10連', () => { ui.back(); pull(n); }, 'red'), end = plate('閉じる', () => ui.back()); more.hidden = end.hidden = true;
      const p = { title: '召喚結果', root: pg(sc(got), el('div', 'foot', all, end, more)), sync() { more.disabled = S().stone < D.DRAW * n; }, leave() { if (busy) app.door.skip(); app.door.stop(); busy = false; } }; ui.push(p);
      app.door.play(L, i => { const c = cells[i]; if (!c.classList.contains('wait')) return; c.classList.remove('wait'); if (c.animate) c.animate([{ transform: 'translate3d(0,10px,0)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 180, easing: 'ease-out' }); }, () => { busy = false; all.hidden = true; more.hidden = end.hidden = false; p.sync(); });
    }
    function shop() {
      const price = (n, c, buy) => { const b = plate('', buy, 'cream'); b.style.width = '104px'; b.firstChild.replaceChildren(I.icon('money', 2), ' ' + T.num(c)); b.firstChild.style.cssText = 'display:flex;align-items:center;justify-content:center;gap:5px'; b.c = c; return b; }, bs = [];
      const rows = D.shop.map(q => { const b = price(q.q, q.c, () => { const s = S(); if (s.money < q.c) return; s.money -= q.c; s[q.g] += q.q; app.save(); SL.snd.play('item', 0.6); ui.money(); p.sync(); }); bs.push(b); return el('div', 'row', I.icon(q.g, 3), el('div', 'gr', el('div', 'nm', q.n + ' ×' + q.q)), b); });
      const p = { title: '交換所', root: pg(sc(rows)), sync() { for (const b of bs) b.disabled = S().money < b.c; }, live() { p.sync(); } }; return p;
    }
    function kake() {
      const box = el('div', ''), scr = sc(box), p = { title: '冒険者の欠片', root: pg(scr), scr, sync() { const s = S(); keyed(box, sorted(), q => q, id => { const c = D.kakePrice[D.heroes[id].r], sb = el('div', 'sb'), B = [1, 10].map(n => { const b = plate('', () => { const s = S(); if (s.money < c * n) return; s.money -= c * n; R.giveKake(s, id, n); app.save(); SL.snd.play('item', 0.6); ui.money(); p.sync(); }, 'cream k2'); b.firstChild.replaceChildren('×' + n, el('br'), el('small', '', T.num(c * n))); b.firstChild.style.lineHeight = '16px'; b.c = c * n; return b; }), e = el('div', 'row', I.face(id, 2), el('div', 'gr', el('div', 'nm', rar(D.heroes[id].r), D.heroes[id].n), sb), B); e.B = B; e.s = sb; return e; }, (e, id) => { const h = H(id), r = D.heroes[id].r, full = h.b >= D.rar[r].step; text(e.s, full ? '済 ' + T.num(h.k) : T.num(h.k) + ' / ' + T.num(R.kakeNeed(r, h.b))); for (const b of e.B) b.disabled = s.money < b.c; }); }, live() { p.sync(); } }; return p;
    }

    /* ==== その他 ==== 下半分のみで操作完結 */
    ui.reg('more', () => {
      const c = {}, tile = (k, n, pic, f) => btn('tile', () => ui.push(f()), el('span', 'pc', pic), el('span', 'nm', n), c[k] = el('small', ''));
      const p = { title: 'その他', root: pg(sc(el('div', 'tiles', tile('hero', '冒険者図鑑', I.icon('hero', 3), () => dex('hero')), tile('foe', 'モンスター図鑑', I.icon('dex', 3), () => dex('foe')), tile('gear', '装備図鑑', I.icon('gear', 3), () => dex('gear')), tile('log', '戦歴', I.icon('note', 3), record), tile('move', '引き継ぎ', I.icon('move', 3), carry), tile('tune', '設定', I.icon('tune', 3), setting)))), sync() { const s = S(); text(c.hero, Object.keys(s.heroes).length + ' / ' + D.HERO.length); text(c.foe, Object.keys(s.foes).filter(f => s.foes[f].k).length + ' / ' + D.FOE.length); text(c.gear, Object.keys(s.gear).length + ' / ' + D.lands.length * 17); text(c.log, '討伐 ' + T.num(s.stat.kills)); text(c.move, '控えと復元'); text(c.tune, '音量など'); }, live() { p.sync(); } }; return p;
    });
    function record() {
      const tb = table([['play', 'プレイ時間'], ['away', '放置時間'], ['kills', '総討伐数'], ['boss', 'ボス討伐数'], ['areas', 'ボス撃破地域'], ['best', '最大ダメージ'], ['brk', 'BREAK回数'], ['draws', '総召喚回数'], ['items', '獲得装備数'], ['broke', '分解装備数'], ['ex', '専用武器入手'], ['wipe', '全滅回数']]);
      const p = { title: '戦歴', root: pg(sc(el('div', 'box', tb))), sync() { const s = S(), q = s.stat; tb.set('play', T.time(q.play)); tb.set('away', T.time(q.away)); for (const i of ['kills', 'boss', 'best', 'brk', 'items', 'broke', 'wipe']) tb.set(i, T.num(q[i])); tb.set('areas', R.bossCleared(s) + ' / ' + D.lands.length); tb.set('draws', T.num(s.draws)); tb.set('ex', T.num(s.ex)); }, live() { p.sync(); } }; return p;
    }
    function dex(k) {
      const box = el('div', ''), scr = sc(box), sg = seg([['hero', '冒険者'], ['foe', 'モンスター'], ['gear', '装備']], k, q => { k = q; build(); scr.scrollTop = 0; });
      const build = () => { const s = S(); if (k === 'hero') box.replaceChildren(el('p', 'hd', '仲間にした冒険者 ' + Object.keys(s.heroes).length + ' / ' + D.HERO.length), el('div', 'heroes', D.HERO.map(id => { const has = s.heroes[id]; if (!has) { const c = el('div', 'hc un', I.body(id, 24, 20, 2, 1), rar(D.heroes[id].r), el('span', 'nm', '？？？')); return c; } const b = btn('hc', () => ui.push(heroNote(id)), I.face(id, 2), rar(D.heroes[id].r), el('span', 'nm', D.heroes[id].n), el('span', 'lv', has.n + '回')); return b; })));
        else if (k === 'foe') box.replaceChildren(el('p', 'hd', '討伐済みモンスター ' + Object.keys(s.foes).filter(f => s.foes[f].k).length + ' / ' + D.FOE.length), el('div', '', D.FOE.map(f => { const q = s.foes[f]; if (!q || !q.k) return el('div', 'row', I.bust(f, 88, 54, 1, 1), el('div', 'gr', el('div', 'nm', '？？？'), el('div', 'sb', D.lands.filter(l => l.foes.includes(f) || l.boss === f).map(l => l.n)[0] + 'などに出現'))); return btn('row go', () => ui.push(foeNote(f)), I.bust(f, 88, 54, 1), el('div', 'gr', el('div', 'nm', D.foes[f].n), el('div', 'sb', '討伐数 ' + T.num(q.k)))); })));
        else box.replaceChildren(el('p', 'hd', '入手済み装備 ' + Object.keys(s.gear).length + ' / ' + D.lands.length * 17), el('div', '', D.lands.map(l => { const n = D.TYPES.filter(t => s.gear[l.id + t]).length; return btn('row go', () => ui.push(gearNote(l)), SL.itemPic({ t: 'sword', g: l.id }), el('div', 'gr', el('div', 'nm', l.n), el('div', 'sb', n + ' / 17'))); }))); };
      return { title: '図鑑', root: pg(scr, el('div', 'tabs', sg)), scr, enter() { build(); }, sync() {} };
    }
    function heroNote(id) { const X = D.heroes[id], im = I.living(id, 64, 56, tall() ? 3 : 2); return { title: X.full, top: stage(el('div', 'st mid', im), el('div', 'tagline', rar(X.r), T.role[X.role])), root: pg(sc(note(X.story), hd('スキル'), el('div', 'box', X.s.map(s => el('div', '', s[0]))), H(id).ex ? [hd('専用武器'), el('div', 'box', el('b', '', X.x[0]), note(X.x[1]))] : null)), step: im.step, leave: im.quit, sync() {} }; }
    function foeNote(f) { const X = D.foes[f], q = S().foes[f], Ls = D.lands.filter(l => l.foes.includes(f) || l.boss === f); return { title: X.n, top: stage(el('div', 'st mid', I.body(f, 130, 88, 2)), X.boss ? el('div', 'tagline', el('span', 'rar r4', 'ボス')) : null), root: pg(sc(note(X.note), el('div', 'box', el('div', 'tb one', [['討伐数', T.num(q.k)], ['最高討伐Lv', T.num(q.lv || 0)], ['初討伐日時', T.clock(q.t)], ['弱点', CLS(f)], ['耐性', X.hard.map(c => D.CLASS[c]).join('・') || 'なし']].map(([a, b]) => el('div', '', el('span', '', a), el('span', '', b))))), hd('使用スキル'), X.a.map((a, i) => el('div', 'box sk', el('h4', '', a[0]), el('p', '', T.foeSkill(f, i).join('。') + '。'))), hd('出現地域'), note(Ls.map(l => l.n).join('、')))), sync() {} }; }
    function gearNote(l) { return { title: l.n + 'の装備', root: pg(sc(D.TYPES.map(t => { const r = S().gear[l.id + t]; return el('div', 'row', r ? SL.itemPic({ t, g: l.id }) : el('span', 'it none'), el('div', 'gr', el('div', 'nm', r ? D.names[l.id][D.TYPES.indexOf(t)] : '？？？'), el('div', 'sb', D.typeName(t))), r ? rar(r - 1) : null); }))), sync() {} }; }
    function carry() {
      const inp = (l, o) => { const i = el('input', ''); Object.assign(i, o); i.setAttribute('aria-label', l); return i; }, P1 = inp('出力用の合言葉', { type: 'text', placeholder: '合言葉（6文字以上）', maxLength: 64, autocomplete: 'off', spellcheck: false }), P2 = inp('復元用の合言葉', { type: 'text', placeholder: '出力時の合言葉を入力', maxLength: 64, autocomplete: 'off', spellcheck: false }), F = inp('引き継ぎファイル', { type: 'file' });
      const out = plate('ファイルを作成', async () => { if (!SL.store.can) { ui.say('この環境では利用できません', 1); return; } if (P1.value.trim().length < 6) { ui.say('合言葉は6文字以上必要です', 1); return; } out.disabled = true; text(out.firstChild, '作成中…'); try { const b = await SL.store.pack(S(), P1.value.trim()); const r = await SL.store.send(b); if (r !== 'stop') ui.say('ファイルを作成しました'); } catch (e) { ui.say('出力に失敗しました', 1); } out.disabled = false; text(out.firstChild, 'ファイルを作成'); }, 'red');
      const inb = plate('データを復元', async () => { const f = F.files && F.files[0]; if (!f) { ui.say('ファイルを選択してください', 1); return; } if (f.size > 8e6) { ui.say('引き継ぎファイルではありません', 1); return; } inb.disabled = true; text(inb.firstChild, '確認中…'); let q = null; try { q = await SL.store.unpack(await f.arrayBuffer(), P2.value.trim()); } catch (e) { ui.say(e.message === 'pass' ? '合言葉が違うか、ファイルが破損しています' : e.message === 'old' ? 'この端末では開けない形式です' : '引き継ぎファイルではありません', 1); } inb.disabled = false; text(inb.firstChild, 'データを復元'); if (!q) return; const info = r => '冒険者' + Object.keys(r.heroes).length + '人 / ボス撃破' + R.bossCleared(r) + '地域 / 討伐' + T.num(r.stat.kills); ui.win('セーブデータを上書き', [note2('復元データ: ' + info(q)), note2('現在のデータ: ' + info(S())), el('p', 'sm', '現在のデータは上書きされ、元に戻せません。')], [['やめる', null], ['上書きする', () => { app.replace(q); }, 'red']]); });
      out.style.width = inb.style.width = '100%'; return { title: '引き継ぎ', root: pg(sc(hd('引き継ぎデータの作成'), el('div', 'box', P1, el('div', 'fld', out), el('p', 'sm', '合言葉がないと復元できません。忘れずに控えてください。')), hd('引き継ぎデータの復元'), el('div', 'box', F, el('div', 'fld', P2), inb))), sync() {} };
    }
    function setting() {
      const s = S(), sl = (k, n) => { const i = el('input', ''); i.type = 'range'; i.min = 0; i.max = 100; i.step = 5; i.value = Math.round(s.opt[k] * 100); const v = el('span', 'dif', i.value); i.setAttribute('aria-label', n); i.addEventListener('input', () => { S().opt[k] = i.value / 100; text(v, i.value); SL.snd.vol(S().opt.bgm, S().opt.se); }); i.addEventListener('change', () => { app.save(); if (k === 'se') SL.snd.play('item', 0.6); }); v.style.width = '32px'; return el('div', 'set', el('span', 'lb', n), i, v); };
      const dis = seg([[-1, 'なし'], [0, 'N'], [1, 'R'], [2, 'SR'], [3, 'SSR'], [4, 'UR'], [5, 'LR']], s.opt.dis > 5 ? 5 : s.opt.dis, k => { S().opt.dis = +k; app.save(); }); dis.classList.add('tight'); const sw = (k, n) => { const q = seg([[1, '表示'], [0, '非表示']], s.opt[k], v => { S().opt[k] = +v; app.save(); }), l = el('span', 'lb', n); l.style.width = '88px'; return el('div', 'set', l, q); };
      const wipe = plate('データを初期化', () => ui.win('データ初期化', [note2('冒険者、装備、探索の進行がすべて消えます。元には戻せません。')], [['やめる', null], ['次へ', () => { setTimeout(() => ui.win('最終確認', [note2('ロルフ1人の最初から始まります。')], [['やめる', null], ['すべて消去', () => { app.wipe(); }, 'red']]), 0); }, 'red']])); wipe.style.width = '100%';
      return { title: '設定', root: pg(sc(el('div', 'box', sl('bgm', 'BGM'), sl('se', 'SE')), hd('戦闘画面'), el('div', 'box', sw('map', 'ミニマップ')), hd('獲得時の自動分解'), el('div', 'box', dis, el('p', 'sm', '選んだレア度以下が対象です。')), hd('セーブデータ'), el('div', 'box', el('p', 'sm', SL.store.ok ? 'この端末に自動保存されます。履歴やアイコンを消すと失われることがあるため、「引き継ぎ」で控えを取ってください。' : 'この端末では自動保存できません。「引き継ぎ」で控えを取ってください。'), el('div', 'fld', wipe)))), sync() {} };
    }

    /* ---- 帰還報告（不在中の戦果） ---- */
    G.away = a => {
      if (!a || !a.kills) return; const L = [['経過時間', T.time(a.min * 60000)], ['討伐数', T.num(a.kills)], ['所持金', '+' + T.num(a.money)], ['召喚石', '+' + T.num(a.stone)], ['端材', '+' + T.num(a.scrap)]], ks = Object.keys(a.kake), lv = Object.keys(a.lv).filter(i => S().party.includes(i)), it = a.items.slice().sort((p, q) => q.r - p.r); const rows = [el('div', 'tb one', L.map(([n, v]) => el('div', '', el('span', '', n), el('span', '', v))))];
      if (lv.length) rows.push(el('h3', '', 'レベルアップ'), el('p', '', lv.map(i => D.heroes[i].n + ' Lv' + a.lv[i][0] + '→' + a.lv[i][1]).join('　'))); if (ks.length) rows.push(el('h3', '', '獲得した欠片'), el('p', '', ks.map(i => D.heroes[i].n + ' +' + T.num(a.kake[i])).join('　'))); if (a.ex.length) rows.push(el('h3', '', '専用武器'), el('p', '', [...new Set(a.ex)].map(i => D.heroes[i].x[0]).join('、'))); if (it.length || a.broke) rows.push(el('h3', '', '獲得装備'), it.length ? el('div', 'gears mini', it.slice(0, 12).map(i => { const c = el('div', 'gc q' + i.r, SL.itemPic(i), el('span', 'lv', D.RAR[i.r])); return c; })) : null, a.broke ? el('p', 'sm', (it.length > 12 ? 'ほか' + (it.length - 12) + '個。' : '') + T.num(a.broke) + '個を自動分解しました。') : null);
      ui.win('帰還報告', rows, [['閉じる', null, 'red']]);
    };
    return G;
  };
})();
