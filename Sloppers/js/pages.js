/* 画面の中身。戦いの情報、冒険者、装備、行き先、召喚、図鑑、設定。
   上半分(#top)は読む所で表示専用、下半分(#desk)は選ぶ物と押す物だけを置き、全操作をここで行う */
(function () {
  'use strict';
  const SL = window.SL, D = SL.D, R = SL.R, T = SL.T, I = SL.I, { el, text, cls, btn, act, seg, keyed, bar, rar } = SL;
  const pg = (...k) => el('div', 'pg', ...k), sc = (...k) => el('div', 'sc', ...k), hd = s => el('p', 'hd', s), note = s => el('p', 'note', s), sm = s => el('p', 'sm', s);
  const pair = (L, c) => el('div', 'tb ' + (c || ''), L.map(([a, b]) => el('div', '', el('span', '', a), el('span', '', b))));
  const table = (L, c) => { const o = {}, r = el('div', 'tb ' + (c || ''), L.map(([k, n]) => el('div', '', el('span', '', n), o[k] = el('span', '')))); r.set = (k, v) => text(o[k], v); r.of = k => o[k]; return r; };
  /* 戦力の差。上がる時は水色、下がる時はくすんだ赤。必ず符号も付ける */
  const tint = (e, d) => { cls(e, 'up', d > 0); cls(e, 'dn', d < 0); };
  const diff = (e, a, b) => { const d = (b / a - 1) * 100, q = Math.abs(d); tint(e, q < 0.05 ? 0 : d); text(e, q < 0.05 ? '±0%' : (d > 0 ? '+' : '-') + (q >= 1000 ? T.num(q) : q.toFixed(1)) + '%'); };
  /* 今と後を並べる表。変わる所だけ矢印と後の値が出る */
  const versus = (L, c) => { const o = {}, r = el('div', 'tv ' + (c || ''), L.map(([k, n]) => { const a = el('span', 'was', ''), b = el('span', 'now', ''), e = el('div', '', el('span', '', n), a, el('i', 'to'), b); o[k] = [e, a, b]; return e; })); r.set = (k, a, b, d) => { const [e, x, y] = o[k], z = b !== undefined && a !== b; text(x, a); cls(e, 'mv', z); text(y, z ? b : ''); tint(y, z ? d : 0); }; return r; };
  const flip = (d, name, fn, c) => { const b = btn('b nar ' + (c || ''), fn, I.icon('prev', 2)); if (d > 0) b.firstChild.style.transform = 'scaleX(-1)'; b.setAttribute('aria-label', name); return b; };

  SL.Pages = function (ui) {
    const app = ui.app, G = {}, S = () => app.S, H = id => S().heroes[id];
    const ready = id => R.canBreak(S(), id) || R.canAwaken(S(), id) || (S().party.includes(id) && R.left(id, H(id)) >= 14 * H(id).bd.n && R.canAny(S(), id)); G.ready = ready;
    const tall = () => !document.getElementById('app').classList.contains('low');

    /* ==== 冒険者 ==== 上半分は現在の編成の立ち姿、下半分で編成と選択を行う */
    const card = (id, fn) => { const lv = el('b', ''), b = btn('hc', () => fn(id), I.face(id, 2), el('span', 'nm', D.heroes[id].n), el('span', 'lv', rar(D.heroes[id].r), ' Lv', lv), el('span', 'mk', I.icon('mark', 1))); b.lv = lv; b.no = el('span', 'no'); b.append(b.no); return b; };
    const shade = id => el('div', 'hc un', I.body(id, 24, 20, 2, 1), el('span', 'nm', '？？？'), el('span', 'lv', rar(D.heroes[id].r)));
    const sorted = () => { const s = S(), rest = Object.keys(s.heroes).filter(i => !s.party.includes(i)).sort((a, b) => D.heroes[b].r - D.heroes[a].r || H(b).l - H(a).l || D.HERO.indexOf(a) - D.HERO.indexOf(b)); return s.party.concat(rest); };
    /* 上半分の舞台。後ろの絵は起動の時に一枚だけ作った物を、どの画面でも使い回す */
    const stage = (...k) => el('div', 'stage', ...k);
    ui.reg('hero', () => {
      const pw = el('b', ''), seat = el('span', ''), nxt = el('small', ''), was = el('span', 'df', ''), grid = el('div', 'heroes'), yet = el('div', 'heroes yet'), scr = sc(grid, yet);
      const cast = el('div', 'cast'), top = stage(cast, el('div', 'topband', el('span', 'pw', el('small', '', '戦力 '), pw, ' ', was), el('span', '', nxt, ' ', seat)));
      /* draft: 編成の下書き。決定するまで戦いには何も起きない。よそへ移ると捨てる */
      let draft = null, order = null, sig = '', live = [];
      const now = () => draft || S().party;
      const go = act('編成する', () => { draft = S().party.slice(); order = sorted(); p.sync(); }, 'red'), stop = act('やめる', () => { draft = order = null; p.sync(); }), best = act('おまかせ', () => { draft = bestParty(); p.sync(); }), ok = act('編成を確定', () => { const L = draft; draft = order = null; if (app.party(L)) ui.say('編成を確定しました'); p.sync(); }, 'red');
      const quit = () => { for (const q of live) q.quit(); live = []; sig = ''; cast.replaceChildren(); };
      /* 選んでいる顔ぶれを並べて立たせる */
      const line = () => { const P = now(), s = P.join(); if (s === sig) return; quit(); sig = s; const n = P.length, r = n > 5 ? 2 : 1, a = Math.ceil(n / r); P.forEach((id, i) => { const row = Math.floor(i / a), c = row ? n - a : a, x = (i % a + 0.5) / c * 84 + 8 + (r > 1 ? (row ? 3 : -3) : 0), im = I.living(id, 64, 56, 2), d = el('div', 'st', im); d.style.left = x + '%'; d.style.bottom = r > 1 ? (row ? 40 : 110) + 'px' : 56 + 'px'; live.push(im); cast.append(d); }); };
      const press = id => { if (!draft) { ui.push(detail(id)); return; } const s = S(), i = draft.indexOf(id); if (i >= 0) draft.splice(i, 1); else { if (draft.length >= R.seats(s)) { const nx = R.nextSeat(s); ui.say(nx ? '編成枠の上限です（誰かがLv' + nx + 'になると枠+1）' : '編成枠の上限です', 1); return; } draft.push(id); } p.sync(); };
      const p = { title: () => draft ? '編成' : '冒険者', top, root: pg(scr, el('div', 'foot', go, stop, best, ok)), scr, sync() { const s = S(), P = now(); line(); ui.name(p.title()); const v = R.partyPow(s, P), v0 = R.partyPow(s); text(pw, T.num(v)); was.hidden = !draft || !P.length || Math.abs(v / v0 - 1) < 0.001; if (!was.hidden) diff(was, v0, v); const nx = R.nextSeat(s); text(seat, P.length + ' / ' + R.seats(s) + '人'); text(nxt, nx ? '最高Lv' + R.topLv(s) + ' / ' + nx + 'で枠+1' : ''); go.hidden = !!draft; stop.hidden = best.hidden = ok.hidden = !draft; ok.disabled = !P.length;
        keyed(grid, order && order.length === Object.keys(s.heroes).length ? order : sorted(), q => q, id => card(id, press), (b, id) => { const i = P.indexOf(id); cls(b, 'on', !!draft && i >= 0); text(b.no, i >= 0 ? i + 1 : ''); text(b.lv, H(id).l); cls(b, 'has', !draft && ready(id)); }); yet.hidden = !!draft; if (!draft) keyed(yet, D.HERO.filter(q => !s.heroes[q]), q => q, shade); }, live() { p.sync(); }, step(ms) { for (const q of live) q.step(ms); }, leave() { draft = order = null; quit(); }, edit() { if (!draft) go.click(); } };
      return p;
    });
    function bestParty() { const s = S(), n = R.seats(s), L = Object.keys(s.heroes).map(id => [id, R.stat(s, id).pow]).sort((a, b) => b[1] - a[1]).map(q => q[0]), out = L.slice(0, n), isH = i => D.heroes[i].role === 'heal' || D.heroes[i].s.some(k => k[2].some(e => e.k === 'heal' || e.k === 'regen')), isD = i => D.heroes[i].role === 'def' || D.heroes[i].s.some(k => k[2].some(e => e.k === 'taunt')); if (n >= 3) for (const fn of [isH, isD]) { if (out.some(fn)) continue; const c = L.find(fn); if (!c) continue; for (let i = out.length - 1; i >= 0; i--) { if (!isH(out[i]) && !isD(out[i])) { out.splice(i, 1); break; } } if (out.length < n) out.push(c); } const W = { def: 0, atk: 1, all: 2, mag: 3, heal: 4 }; return out.sort((a, b) => (W[D.heroes[a].role] ?? 9) - (W[D.heroes[b].role] ?? 9)); }

    /* ---- 冒険者の詳細 ---- 上半分の左に立ち姿、右に名前と戦力。その下は、下半分で選んだ物の説明に入れ替わる */
    let lastTab = 'stat';
    function detail(id0) {
      let id = id0, tab = lastTab, view = null, im = null; const who = el('div', 'st one'), nm = el('div', 'nm'), pw = el('b', ''), lv = el('b', ''), cap = el('small', ''), xp = bar('gold'), more = el('div', 'mo'), box = el('div', 'pg in');
      const top = stage(who, el('div', 'rd', nm, el('div', 'pl', el('span', '', el('small', '', '戦力 '), pw), el('span', '', el('small', '', 'Lv '), lv, cap)), xp, more));
      const quit = () => { if (im) im.quit(); im = null; }, look = () => { quit(); const X = D.heroes[id]; im = I.living(id, 64, 56, tall() ? 3 : 2); who.replaceChildren(im); nm.replaceChildren(rar(X.r), el('b', '', X.n), el('small', '', T.role[X.role] + '、' + T.dmgType[X.t])); };
      const move = d => { const L = sorted(), i = (L.indexOf(id) + d + L.length) % L.length; id = L[i]; look(); build(); ui.sync(); };
      const sg = seg([['stat', '能力'], ['skill', '技'], ['board', 'ボード'], ['limit', '突破']], tab, k => { tab = lastTab = k; build(); p.sync(); });
      const marks = {}; for (const k of ['board', 'limit']) { marks[k] = el('span', 'mk', I.icon('mark', 1)); sg.of[k].append(marks[k]); }
      const V = { stat: vStat, skill: vSkill, board: vBoard, limit: vLimit }, build = () => { view = V[tab](id, () => p.sync()); box.replaceChildren(view.root); more.replaceChildren(...[view.top].flat()); };
      const head = () => { const h = H(id); text(pw, T.num(R.stat(S(), id).pow)); text(lv, h.l); text(cap, ' / ' + R.cap(D.heroes[id].r, h.b)); xp.set(h.x / R.need(h.l)); };
      const p = { title: () => D.heroes[id].full, top, root: pg(box, el('div', 'tabs', flip(-1, '前の冒険者', () => move(-1), 'bare'), sg, flip(1, '次の冒険者', () => move(1), 'bare'))), reset() { lastTab = 'stat'; }, enter() { look(); build(); }, leave() { quit(); view = null; box.replaceChildren(); more.replaceChildren(); }, resize() { if (view && view.resize) view.resize(); }, sync() { cls(sg.of.board, 'has', R.canAny(S(), id) && R.left(id, H(id)) >= H(id).bd.n * 14); cls(sg.of.limit, 'has', R.canBreak(S(), id) || R.canAwaken(S(), id)); head(); if (view) view.sync(); }, live() { head(); if (view) view.sync(1); }, step(ms) { if (im) im.step(ms); if (view && view.step) view.step(ms); } }; return p;
    }
    function vStat(id) {
      const tb = table(D.STATS.map(k => [k, D.STAT[k]]).concat([['arm', '武器']])), eq = {}, E = Object.keys(D.SLOT).map(k => { const i = el('span', 'it'), n = el('span', 'nm'), l = el('span', 'sb'), b = btn('row go eqb', () => ui.push(gear(id, k)), i, el('div', 'gr', n, l)); eq[k] = [i, n, l]; return b; });
      return { top: tb, root: sc(E, note(D.heroes[id].story)), sync() { const s = S(), h = H(id), o = R.stat(s, id); for (const k of D.STATS) tb.set(k, k === 'spd' ? Math.round(o.spd) : T.stat(k, o[k])); tb.set('arm', D.ARMS[o.arm].n); for (const k in eq) { const it = s.items[h.eq[k]], [i, n, l] = eq[k], z = it ? it.id + '/' + it.l : ''; cls(i, 'no', !it); if (it) SL.repic(i, it); if (n.$z === z) continue; n.$z = z; n.replaceChildren(...(it ? [rar(it.r), R.itemName(it), el('small', '', 'Lv' + T.num(it.l))] : [D.SLOT[k] + 'なし'])); text(l, it ? it.a.map(T.aff).join('、') || '追加効果なし' : '押して選ぶ'); } } };
    }
    const exMul = h => h.ex ? '全基本ステータス+' + Math.round((0.2 + 0.04 * (h.ex - 1)) * 100) + '%。' : '所持で全基本ステータス+20%。';
    function vSkill(id) {
      const X = D.heroes[id]; let now = 0; const nm = el('h3', ''), lv = el('p', 'sm', ''), tx = el('p', ''), nx = el('p', 'nx', '');
      /* スキルは横いっぱいの三段、パッシブと専用武器はその下に二列 */
      const op = (n, s, b) => { const i = L.length, q = el('span', 'sb', s || ''), e = btn(b ? 'op w' : 'op', () => { now = i; p.sync(); }, el('span', 'nm', n), q, b); e.q = q; e.b = b; L.push(e); return e; }, L = [];
      const A = X.s.map((s, i) => Object.assign(op(s[0], '', bar('')), { f() { const h = H(id), k = R.skill(id, i, h), n = R.nodeLv.findIndex(v => k.lv < v); return [s[0], 'Lv' + k.lv + '　CT ' + T.sec(k.ct), T.skill(id, i, h).join('。') + '。', n >= 0 ? 'Lv' + R.nodeLv[n] + 'で解放: ' + T.mod(X.s[i][3].split(' ')[n]) : k.lv >= R.skillMax ? '最大Lvに達しています' : '使うほど威力が上がります']; } }));
      X.p.forEach((q, i) => Object.assign(op(q[0], 'パッシブ'), { f: () => [q[0], 'パッシブ', T.pas(id, i, H(id)) + '。', ''] }));
      const xe = Object.assign(op(X.x[0], '専用武器'), { f() { const h = H(id); return [X.x[0], '専用武器　' + (h.ex ? '★' + h.ex + ' / 11' : '未所持'), T.ex(id, h) + '。' + exMul(h), h.ex ? '' : 'どの地域でも、所持している冒険者のものがまれに落ちます']; } });
      const p = { top: [nm, lv, tx, nx], root: sc(el('div', 'opts', L)), sync() { const h = H(id); A.forEach((e, i) => { const k = R.skill(id, i, h), a = R.skillUse(k.lv), b = R.skillUse(k.lv + 1); text(e.q, 'Lv' + k.lv + '　CT ' + T.sec(k.ct)); e.b.set(k.lv >= R.skillMax ? 1 : (h.s[i] - a) / (b - a)); }); cls(xe, 'no', !h.ex); L.forEach((e, i) => cls(e, 'on', i === now)); const q = L[now].f(); text(nm, q[0]); text(lv, q[1]); text(tx, q[2]); text(nx, q[3]); } }; return p;
    }
    /* 能力のボード。61個の端子を線でつないだ配線図。端末の解像度いっぱいの線で描く。開けた端子は、開けた順の親子の線で起点から通電して色が付く。
       選んだ端子の中身は上半分に出し、下半分は横幅いっぱいを図に使って、空いた四隅へ数と二つのボタンを置く */
    const TONE = { hp: '#dd6f5c', atk: '#e2a046', def: '#639ada', int: '#d08bc0', res: '#58b79c', spd: '#cfc35a', m: '#efe6cd', b: '#f3cf7a', o: '#8d98a8' }, SIGN = { crt: 'aim', crd: 'crack', avd: 'spd', dmg: 'atk', cut: 'def', brk: 'crack', heal: 'hp', weak: 'aim', bbrk: 'crack', ail: 'drop', nrm: 'atk', skl: 'int' };
    let sel = {};
    function vBoard(id, again) {
      const cv = el('canvas', ''), x = cv.getContext('2d'), nm = el('h3', ''), inn = el('p', 'in'), tb = table([['pt', '能力Pt'], ['sc', '端材'], ['all', '今の合計']], 'one'), sum = el('div', 'sum'), no = el('b', ''), got = el('span', ''), pt = el('b', ''), one = act('解放する', () => main(), 'red');
      const all = act('一括解放', () => { const h = H(id); if (h.bd.f.length >= 61) { pick(); return; } const m = h.bd.f.length, n = R.openAll(S(), id); if (n) { lit(h.bd.f.slice(m)); done('node'); ui.say(n + '個の端子を解放しました'); } else ui.say(why(0), 1); });
      const root = el('div', 'bd', cv, el('div', 'bq tl', el('span', '', no, '枚目'), got), el('div', 'bq tr', el('small', '', '残り能力Pt'), pt), el('div', 'bq bl', all), el('div', 'bq br', one));
      /* 合計の一覧を出せない低い画面でだけ、選んだ能力の合計を一行で出す */ tb.of('all').parentNode.className = 'lo'; let sig = '', G2 = null, glow = null; const RING = R.HEX.map(q => q[2]), cell = () => { const h = H(id), i = sel[id] || 0; return [h, i, R.board(id, h.bd.n)[i], h.bd.f.includes(i)]; };
      const why = i => { const h = H(id), c = R.board(id, h.bd.n)[i]; if (i && !R.canOpen(h, i)) return '線がつながった端子から順に解放できます'; if (R.left(id, h) < (i ? c[3] : h.bd.n)) return '能力Ptが不足しています（Lvアップで獲得）'; if (i && S().scrap < c[4]) return '端材が不足しています'; return '一括解放できる端子がありません（菱形は個別に選びます）'; };
      const done = n => { app.changed(); SL.snd.play(n, 0.6); sig = ''; again(); }, lit = L => { glow = { t: 0, L }; }, open = c => { const i = sel[id] || 0; if (R.open(S(), id, i, c)) { lit([i]); done('node'); } else ui.say(why(i), 1); };
      /* 菱形の端子は、技の強化を二つのうちから選ぶ。開けた後も入れ替えられる */
      const pick = () => { const [h, i, c, op] = cell(); if (c[0] !== 'b') return; if (!op && (!R.canOpen(h, i) || R.left(id, h) < c[3] || S().scrap < c[4])) { ui.say(why(i), 1); return; } ui.win('「' + D.heroes[id].s[c[1][0]][0] + '」の強化', [note(op ? '効果はいつでも変えられます。' : 'どちらか一つを選んで解放します。後から変えられます。'), el('div', 'duo', c[1][1].map((q, n) => act(T.mod(q), () => { ui.shut(); if (!op) open(n); else if (h.bd.c[i] !== n && R.swapBig(S(), id, i)) { done('ok'); ui.say('強化効果を変更しました'); } }, op && h.bd.c[i] === n ? 'on' : '')))], [['やめる', null]]); };
      const main = () => { const [h, , c] = cell(); if (h.bd.f.length >= 61) { if (R.nextBoard(S(), id)) { sel[id] = 0; glow = null; done('limit'); } } else if (c[0] === 'b') pick(); else open(); };
      /* 端子の置き場所。横の間は幅から、縦の間は高さから決める */
      const fit = () => { const w = root.clientWidth, h = root.clientHeight, dp = Math.min(4, window.devicePixelRatio || 1); if (w < 10 || h < 10) return; const dx = Math.min(46, (w - 34) / 8, w < 350 ? 34 : 40 + Math.max(0, w - 390) / 14), dy = Math.min(dx * 0.87, (h - 26) / 8.3), r = Math.min(13, dy * 0.42, dx * 0.36); cv.width = Math.round(w * dp); cv.height = Math.round(h * dp); cv.style.width = w + 'px'; cv.style.height = h + 'px'; G2 = { w, h, dp, r, P: R.HEX.map(q => [w / 2 + (q[0] + q[1] / 2) * dx, h / 2 + q[1] * dy]) }; cv.P = G2.P; draw(); };
      const draw = () => {
        if (!G2) return; const { w, h: hh, dp, r, P } = G2, h = H(id), B = R.board(id, h.bd.n), F = h.bd.f, cur = sel[id] || 0, at = B.map((_, i) => F.indexOf(i)), TAU = Math.PI * 2; x.setTransform(dp, 0, 0, dp, 0, 0); x.clearRect(0, 0, w, hh); x.lineCap = 'round';
        /* q: 解放してからの進み。0〜1。ふだんは 1 */
        const q = i => { const k = glow ? glow.L.indexOf(i) : -1; return k < 0 ? 1 : Math.max(0, Math.min(1, (glow.t - (glow.L.length > 1 ? k / glow.L.length * 320 : 0)) / 280)); };
        const from = i => { let b = -1, v = 1e9; for (const j of R.NEAR[i]) { const u = at[i] >= 0 ? (at[j] >= 0 && at[j] < at[i] ? at[j] : 1e9) : at[j] >= 0 ? RING[j] : RING[j] < RING[i] ? 100 + RING[j] : 1e9; if (u < v) { v = u; b = j; } } return b; };
        const wire = (a, b, k, c, l) => { x.strokeStyle = c; x.lineWidth = l; x.beginPath(); x.moveTo(P[a][0], P[a][1]); x.lineTo(P[a][0] + (P[b][0] - P[a][0]) * k, P[a][1] + (P[b][1] - P[a][1]) * k); x.stroke(); };
        const can = B.map((_, i) => i > 0 && at[i] < 0 && R.NEAR[i].some(j => at[j] >= 0)), pa = B.map((_, i) => i ? from(i) : -1);
        for (let i = 1; i < 61; i++) if (at[i] < 0 && !can[i]) wire(pa[i], i, 1, '#364051', 1.2); for (let i = 1; i < 61; i++) if (can[i] || at[i] > 0 && q(i) < 1) wire(pa[i], i, 1, '#6d7280', 1.2); for (let i = 1; i < 61; i++) if (at[i] > 0) wire(pa[i], i, Math.min(1, q(i) * 1.7), '#f3dfae', 2.2);
        const shape = (k, X, Y, z) => { x.beginPath(); if (k === 'b') { x.moveTo(X, Y - z); x.lineTo(X + z, Y); x.lineTo(X, Y + z); x.lineTo(X - z, Y); x.closePath(); } else x.arc(X, Y, z, 0, TAU); };
        const node = (i, st) => { const c = B[i], k = c[0], [X, Y] = P[i], z = k === 'b' ? r * 1.42 : k === 'm' ? r * 1.14 : r, col = TONE[k === 's' ? c[1] : k]; shape(k, X, Y, z); x.fillStyle = st > 1 ? col : st ? '#1c2431' : '#161c27'; x.fill(); x.strokeStyle = st > 1 ? '#10151e' : st ? col : '#465062'; x.lineWidth = st === 1 ? 1.7 : 1.2; x.stroke();
          if (k === 'o') { x.fillStyle = '#f3dfae'; shape('', X, Y, z); x.fill(); x.strokeStyle = '#10151e'; x.lineWidth = 2; shape('', X, Y, z * 0.55); x.stroke(); return; }
          const g = k === 's' ? c[1] : k === 'm' ? SIGN[c[1]] : 'plus', e = (k === 'b' ? r * 1.25 : r * 1.24) / 24; x.save(); x.translate(X - 12 * e, Y - 12 * e); x.scale(e, e); x.fillStyle = st > 1 ? '#141a24' : st ? col : '#7b8597'; x.fill(SL.I.path(g), 'evenodd'); x.restore(); };
        for (let i = 0; i < 61; i++) { const k = at[i] >= 0 ? q(i) : 0; if (k < 1) node(i, can[i] || at[i] >= 0 ? 1 : 0); if (k > 0.5) { x.globalAlpha = Math.min(1, (k - 0.5) * 2); node(i, 2); x.globalAlpha = 1; } }
        const k = B[cur][0], z = (k === 'b' ? r * 1.42 + 5 : k === 'm' ? r * 1.14 + 3.6 : r + 3.6); shape(k, P[cur][0], P[cur][1], z); x.strokeStyle = '#10151e'; x.lineWidth = 5; x.stroke(); x.strokeStyle = '#fff6dc'; x.lineWidth = 2.2; x.stroke();
      };
      /* いちばん近い端子を選ぶ。選んだ端子をもう一度押すと、そのまま解放する */
      cv.addEventListener('click', e => { if (!G2) return; const r = cv.getBoundingClientRect(), X = e.clientX - r.left, Y = e.clientY - r.top; let b = 0, d0 = 1e9; G2.P.forEach((q, i) => { const d = Math.hypot(q[0] - X, q[1] - Y); if (d < d0) { d0 = d; b = i; } }); if (d0 > 44) return; if ((sel[id] || 0) === b && b) { const [, , c, op] = cell(); if (c[0] === 'b') { pick(); return; } if (!op) { open(); return; } } sel[id] = b; SL.snd.play('tap', 0.4); sig = ''; again(); });
      const many = v => String(+v.toFixed(2)), have = (e, a, b) => { text(e, a); cls(e, 'dn', b); };
      return { top: [nm, inn, tb, sum], root, resize: fit, step(ms) { if (!glow) return; glow.t += ms; draw(); if (glow.t > 640) { glow = null; draw(); } }, sync() {
        if (!G2) fit(); const s = S(), [h, i, c, op] = cell(), left = R.left(id, h), full = h.bd.f.length >= 61, big = c[0] === 'b', none = c[0] === 'o', can = !none && !op && R.canOpen(h, i), z = [h.bd.n, h.bd.f.length, i, JSON.stringify(h.bd.c)].join('/'); if (z !== sig) { sig = z; draw(); const K = Object.keys(D.STAT).filter(k => h.bs[k]); sum.replaceChildren(...(K.length ? [el('small', '', 'ボードの合計'), ...K.map(k => el('span', '', D.STAT[k] + ' ', el('b', '', '+' + many(h.bs[k]) + '%')))] : [])); }
        text(nm, none ? 'ボードの起点' : big ? '「' + D.heroes[id].s[c[1][0]][0] + '」の強化' : D.STAT[c[1]] + ' +' + c[2] + '%'); text(inn, none ? '線がつながった端子から解放できます。' : big ? (op ? '選択中: ' + T.mod(c[1][1][h.bd.c[i]]) : c[1][1].map(T.mod).join(' か ')) : op ? '解放済み' : can ? '解放できます' : '線がまだつながっていません');
        const need = !none && !op; have(tb.of('pt'), need ? T.num(c[3]) + ' / ' + T.num(left) : '-', need && left < c[3]); have(tb.of('sc'), need && c[4] ? T.num(c[4]) + ' / ' + T.num(s.scrap) : '-', need && s.scrap < c[4]);
        tb.set('all', big || none ? '-' : '+' + many(h.bs[c[1]] || 0) + '%'); text(no, h.bd.n); text(got, h.bd.f.length + ' / 61'); text(pt, T.num(left)); text(all.firstChild, full ? '効果を変更' : '一括解放'); all.hidden = full && !big; text(one.firstChild, full ? '次のボード' : big ? op ? '効果を変更' : '効果を選ぶ' : '解放する'); one.disabled = !full && (none || (big ? !op && !(can && left >= c[3] && s.scrap >= c[4]) : !can || left < c[3] || s.scrap < c[4]));
      } };
    }    function vLimit(id, again) {
      const X = D.heroes[id], r = X.r, Q = D.rar[r], tv = versus([['n', '限界突破'], ['cap', '最大Lv'], ['aw', '覚醒'], ['pow', '戦力']]), msg = el('p', 'nx', ''), kk = el('span', ''), kb = bar('gold'), pips = el('div', 'pips', Array.from({ length: Q.step }, () => el('i', ''))), awLbl = el('span', '', '黒真珠（覚醒）'), pk = el('span', ''), pb = bar('gold');
      const awBtn = act('覚醒する', () => { if (R.awaken(S(), id)) { app.changed(); SL.snd.play('limit', 0.8); ui.say(X.n + 'が覚醒しました（全基本能力 +' + ((H(id).aw || 0) * 5) + '%）'); again(); } });
      const go = act('限界突破する', () => { if (R.breakLimit(S(), id)) { app.changed(); SL.snd.play('limit', 0.8); ui.say(X.n + 'が限界突破しました'); again(); } }, 'red');
      return { top: [tv, msg], root: pg(sc(
        el('div', 'set lim', I.face(id, 2), el('div', 'gr', el('div', 'l', el('span', '', X.n + 'の欠片'), kk), kb, pips)),
        el('div', 'set lim', el('span', 'pp', I.icon('pearl', 4)), el('div', 'gr', el('div', 'l', awLbl, pk), pb)),
        sm('欠片は全地域、黒真珠はゲリラボス「' + D.foes.octo.n + '」撃破で入手できます。')      ), el('div', 'foot', awBtn, go)), sync() {
        const s = S(), h = H(id), full = h.b >= Q.step, c = full ? 0 : R.kakeNeed(r, h.b), pw = R.stat(s, id).pow;
        [...pips.children].forEach((e, i) => cls(e, 'on', i < h.b)); const aw = h.aw || 0, awFull = aw >= R.AWMAX, awC = awFull ? 0 : R.awNeed(aw), pr = s.pearl || 0;
        text(kk, full ? T.num(h.k) : T.num(h.k) + ' / ' + T.num(c)); kb.set(full ? 1 : h.k / c);
        text(awLbl, '黒真珠（覚醒 +' + aw * 5 + '%）');
        text(pk, awFull ? T.num(pr) + '（最大）' : T.num(pr) + ' / ' + T.num(awC)); pb.set(awFull ? 1 : pr / awC);
        if (full) { tv.set('n', h.b + ' / ' + Q.step); tv.set('cap', R.cap(r, h.b)); } else { tv.set('n', h.b + ' / ' + Q.step, h.b + 1 + ' / ' + Q.step, 1); tv.set('cap', R.cap(r, h.b), R.cap(r, h.b + 1), 1); }
        if (awFull) tv.set('aw', aw + ' / ' + R.AWMAX); else tv.set('aw', aw + ' / ' + R.AWMAX, (aw + 1) + ' / ' + R.AWMAX, 1);
        if (!full) { h.b++; const p2 = R.stat(s, id).pow; h.b--; tv.set('pow', T.num(pw), T.num(p2), 1); }
        else if (!awFull) { h.aw = aw + 1; const p2 = R.stat(s, id).pow; h.aw = aw; tv.set('pow', T.num(pw), T.num(p2), 1); }
        else tv.set('pow', T.num(pw));
        text(msg, !full ? (h.k < c ? '欠片があと' + T.num(c - h.k) + '個で突破できます' : '限界突破できます') : !awFull ? (pr < awC ? '黒真珠があと' + T.num(awC - pr) + '個で覚醒できます' : '覚醒できます') : '限界突破・覚醒ともに最大です');
        go.disabled = !R.canBreak(s, id); awBtn.disabled = !R.canAwaken(s, id);
      } };
    }

    /* ==== 装備 ==== 上半分に、選んだ人が選んだ装備へ替えた時の差。下半分で人と装備を選び、その場で付け替える */
    const SORT = { pow: '戦力順', new: '入手順', rar: 'レア度順' };
    const cell = (it, fn) => { const o = el('span', 'own'), l = el('span', 'lk', I.icon('lock', 1)), v = el('span', 'lv', 'Lv' + T.num(it.l)), b = btn('gc q' + it.r, () => fn(it.id), SL.itemPic(it), v, o, l); b.o = o; b.k = l; b.v = v; b.setAttribute('aria-label', D.RAR[it.r] + ' ' + R.itemName(it)); return b; };
    ui.reg('gear', () => gear());
    function gear(id0, sl0) {
      let who = id0 || S().party[0], sl = sl0 || 'w', cur = 0, ver = '', seenAt = '', liveVer = '', im = null;
      const fig = el('div', 'st one'), nm = el('div', 'nm'), tv = versus([['pow', '戦力']].concat(D.STATS.map(k => [k, D.STAT[k]]))), vs = el('div', 'vs'), top = stage(fig, el('div', 'rd', nm, tv), vs); fig.classList.add('hi');
      const strip = el('div', 'who'), grid = el('div', 'gears'), none = note('敵を倒すと手に入ります。');
      const auto = act('おまかせ', () => { const P = S().party, n = R.auto(S(), P.includes(who) ? P : [who].concat(P)); if (n) { app.changed(); SL.snd.play('clang', 0.5); } app.seen('gear'); cur = 0; ver = ''; ui.say(n ? n + 'か所の装備を更新しました' : '現在の装備が最適です'); p.sync(); });
      const scr = sc(none, grid), sg = seg(Object.entries(D.SLOT), sl, k => { sl = k; ver = ''; cur = 0; p.y = 0; scr.scrollTop = 0; p.sync(); });
      /* たまにしか使わない働き(並べ替え、ロック、分解)は「整理」の小窓へまとめ、一覧を広く取る */
      const br = () => { const it = S().items[cur]; if (!it) return; ui.win('装備を分解', [note(D.RAR[it.r] + '「' + R.itemName(it) + '」を分解して端材を' + R.scrapOf(it) + '個獲得します。元には戻せません。')], [['やめる', null], ['分解する', () => { R.breakItems(S(), [it.id]); app.changed(1); SL.snd.play('salvage', 0.58); cur = 0; ver = ''; p.sync(); }, 'red']]); };
      const tidy = act('整理', () => { const s = S(), it = s.items[cur], o = it ? R.ownerOf(s, cur) : '', name = () => it.k ? 'ロックを外す' : 'ロックする', b2 = act('分解', br), b1 = act('', () => { it.k = it.k ? 0 : 1; SL.snd.play(it.k ? 'clasp' : 'unclip', 0.43); app.save(); ver = ''; p.sync(); text(b1.firstChild, name()); b2.disabled = !!it.k || !!o; });
        if (it) { text(b1.firstChild, name()); b2.disabled = !!it.k || !!o; } ui.win('装備の整理', [seg(Object.entries(SORT), SORT[s.opt.sort] ? s.opt.sort : 'pow', k => { S().opt.sort = k; ver = ''; app.save(); p.sync(); scr.scrollTop = 0; })].concat(it ? [el('div', 'fld', line('選択中', it, o)), el('div', 'bar2', b1, b2)] : []), [['閉じる', null], ['一括分解', () => { setTimeout(() => junk(() => { ver = ''; ui.sync(); }), 0); }]]); });      const eq = act('装備する', () => { const s = S(), it = s.items[cur]; if (!it) return; const o = R.ownerOf(s, cur); if (o === who) { H(who).eq[sl] = 0; SL.snd.play('unclip', 0.46); ui.say(D.heroes[who].n + 'から外しました'); } else { R.equip(s, who, cur); SL.snd.play('clang', 0.5); ui.say(D.heroes[who].n + (o ? 'と' + D.heroes[o].n + 'の装備を交換しました' : 'に装備しました')); } app.changed(); ver = ''; p.sync(); }, 'red');
      const line = (tag, it, o) => el('div', 'itl', el('small', '', tag), it ? SL.itemPic(it) : el('span', 'it no'), el('div', 'gr', it ? [el('div', 'nm', rar(it.r), R.itemName(it), el('small', '', 'Lv' + T.num(it.l))), el('div', 'sb', (o ? D.heroes[o].n + 'が装備中。' : '') + (it.a.map(T.aff).join('、') || '追加効果なし'))] : el('div', 'sb', D.SLOT[sl] + 'なし')));
      const face = () => { if (im) im.quit(); im = I.living(who, 64, 56, tall() ? 3 : 2); fig.replaceChildren(im); nm.replaceChildren(rar(D.heroes[who].r), el('b', '', D.heroes[who].n)); };
      const pickItem = d => { cur = d; if (grid.$k) for (const [k, b] of grid.$k) cls(b, 'on', k === cur); look(); };
      const look = () => {
        const s = S(), it = s.items[cur], o = it ? R.ownerOf(s, cur) : '', on = o === who && !!it, old = s.items[H(who).eq[sl]], z = [who, sl, cur, o, it && it.k, app.ver, H(who).l, old && old.id].join();
        eq.disabled = !it; text(eq.firstChild, on ? '外す' : '装備する'); cls(eq, 'red', !on);
        if (z === seenAt) return; seenAt = z; const a = R.stat(s, who), b = it && !on ? R.stat(s, who, { [sl]: it }) : null, f = (k, v) => k === 'spd' ? String(Math.round(v)) : k === 'pow' ? T.num(v) : T.stat(k, v);
        for (const k of ['pow'].concat(D.STATS)) tv.set(k, f(k, a[k]), b ? f(k, b[k]) : undefined, b ? b[k] - a[k] : 0);
        vs.replaceChildren(...(it && !on ? [line('今', old), line('後', it, o)] : [line('今', old)]));
      };
      const p = { title: () => '装備 ' + Object.keys(S().items).length + ' / ' + R.BAG, top, root: pg(strip, scr, el('div', 'foot', tidy, auto, eq), el('div', 'tabs', sg)), scr, enter() { ver = seenAt = liveVer = ''; if (!H(who)) who = S().party[0]; face(); app.seen('gear'); }, leave() { if (im) im.quit(); im = null; }, reset() { who = S().party[0]; sl = 'w'; sg.set(sl); cur = 0; ver = liveVer = ''; p.y = 0; }, sync() {
        const s = S(), nIt = Object.keys(s.items).length; keyed(strip, s.party.includes(who) ? s.party : [who].concat(s.party), q => q, id => { const b = btn('fa', () => { if (who === id) return; who = id; cur = 0; ver = ''; face(); p.sync(); b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }, I.face(id, 2)); b.setAttribute('aria-label', D.heroes[id].n); return b; }, (b, id) => cls(b, 'on', id === who));
        const v = [who, sl, s.nid, nIt, s.opt.sort, app.ver].join(); if (v !== ver) { const pw = {}, base = R.stat(s, who).pow; let L = Object.values(s.items).filter(i => D.slotOf(i.t) === sl); for (const i of L) pw[i.id] = R.stat(s, who, { [sl]: i }).pow; const by = { pow: (a, b) => pw[b.id] - pw[a.id], new: (a, b) => b.id - a.id, rar: (a, b) => b.r - a.r || pw[b.id] - pw[a.id] }, own = {}; L = L.sort(by[s.opt.sort] || by.pow); if (!s.items[cur]) cur = H(who).eq[sl] || (L.length ? L[0].id : 0); ver = v; for (const h in s.heroes) for (const k in s.heroes[h].eq) if (s.heroes[h].eq[k]) own[s.heroes[h].eq[k]] = h; none.hidden = !!L.length;
          keyed(grid, L, i => i.id, i => cell(i, pickItem), (b, i) => { const h = own[i.id] || ''; if (b.h !== h) { b.h = h; b.o.replaceChildren(...(h ? [I.face(h, 1)] : [])); } b.k.hidden = !i.k; cls(b.v, 'up', pw[i.id] > base * 1.0005); cls(b, 'on', i.id === cur); }); }
        else if (grid.$k) for (const [k, b] of grid.$k) cls(b, 'on', k === cur);
        liveVer = [who, sl, s.nid, nIt, app.ver, H(who).l].join(); look(); }, live() { const s = S(), lv = [who, sl, s.nid, Object.keys(s.items).length, app.ver, H(who) && H(who).l].join(); if (lv !== liveVer) ui.sync(); }, step(ms) { if (im) im.step(ms); } }; return p;
    }
    function junk(then) {
      let lim = 1; const out = note(''), ids = () => { const s = S(); return Object.values(s.items).filter(i => i.r <= lim && !i.k && !R.ownerOf(s, i.id)).map(i => i.id); }, up = () => { const L = ids(); let n = 0; for (const i of L) n += R.scrapOf(S().items[i]); text(out, L.length ? L.length + '個を分解 → 端材 +' + T.num(n) : '対象の装備がありません。'); };
      const sg = seg([0, 1, 2, 3, 4, 5].map(r => [r, D.RAR[r]]), lim, k => { lim = +k; up(); }); up(); ui.win('一括分解', [sg, el('div', 'fld', out), sm('選んだレア度以下が対象です。装備中とロック済みは残ります。')], [['やめる', null], ['分解する', () => { const L = ids(); if (!L.length) return false; const [n, q] = R.breakItems(S(), L); app.changed(1); SL.snd.play('salvage', 0.58); ui.say(n + '個を分解しました（端材 +' + T.num(q) + '）'); then(); }, 'red']]);
    }

    /* ==== 行き先 ==== 敵の強さはどこでも編成の戦力に合わせるので、選ぶ手がかりは落ちる装備と敵の顔ぶれ。上半分に世界地図と選んだ地域の詳細、下半分で36地域を選択・出撃 */
    const won = s => D.lands.filter(l => s.area[l.id] && s.area[l.id].b > 0).length, gearOf = (s, id) => D.TYPES.filter(t => s.gear[id + t]).length;
    const CLS = f => D.foes[f].weak.map(c => D.CLASS[c]).join('、'), WD = SL.world;
    /* 地域の一段。左の印は 旗:今いる所 印:主を倒した所(図鑑では全部そろえた所)、下の線は手に入れた装備の割合 */
    const landBtn = (l, fn) => { const f = bar(''), M = { pin: I.icon('pin', 14), check: I.icon('check', 14) }, b = btn('ld', fn, el('span', 'i', M.pin, M.check), el('span', 'nm', l.n), f); b.set = (k, m) => { for (const q in M) M[q].toggleAttribute('hidden', q !== m); f.set(k / 17); cls(f, 'full', k >= 17); b.setAttribute('aria-label', l.n + ' 装備' + k + '/17' + (m === 'pin' ? ' 現在地' : m ? ' 達成' : '')); }; return b; };
    ui.reg('place', () => {
      const cv = I.sheet(8, 8), here = el('span', 'here', I.icon('pin', 22)), map = el('div', 'world', cv, here);
      const tName = el('h2', ''), tClr = el('small', 'ok', 'ボス撃破済み'), tb = table([['lv', '敵のLv'], ['me', '編成戦力'], ['got', '落ちる装備']], 'one'), tNote = el('p', 'tp-note', ''), tKake = el('div', 'tp-kake'), tFoes = el('div', 'fos');
      const top = el('div', 'tplace', el('div', 'tp-top', map, el('div', 'tp-meta', tName, tClr, tb, tNote)), tKake, tFoes);
      const clrStat = el('span', 'gr', ''), listBox = el('div', 'lands'), scr = sc(listBox);
      const turn = d => flip(d, d > 0 ? '次の地域' : '前の地域', () => { sel = D.lands[(D.land[sel].i + d + D.lands.length) % D.lands.length].id; p.sync(); scrollSel(); });
      const hereBtn = act('現在地', () => { sel = S().land; p.sync(); scrollSel(); }), go = act('', () => { app.go(sel); ui.say(D.land[sel].n + 'へ移動します'); ui.home(); }, 'red');
      let sel = '', sz = '', sig = '', liveSig = '';
      const scrollSel = () => { const b = listBox.$k && listBox.$k.get(sel); if (b) b.scrollIntoView({ block: 'nearest' }); };
      const draw = () => {
        const w = top.clientWidth, h = top.clientHeight, dp = window.devicePixelRatio || 1; if (!w || !h) return;
        const q = Math.max(120, Math.floor(Math.min(w * 0.56, h - (h > 330 ? 206 : 112)) / 6) * 6), cl = won(S()), k = q + '/' + dp + '/' + cl + '/' + sel + '/' + app.W.land;
        if (k === sz) return; sz = k; map.style.width = map.style.height = q + 'px';
        const N = Math.round(q * dp);
        I.world(s => {
          if (sz !== k) return; cv.width = cv.height = N; cv.style.width = cv.style.height = q + 'px';
          const x = cv.getContext('2d'); x.imageSmoothingEnabled = N < 576 * 1.5; x.imageSmoothingQuality = 'high'; x.drawImage(s, 0, 0, N, N);
          const st = S();
          /* 土地の形どおりに境を引き、選んだ所の縁を明るく取る。倒した主の印はまん中に置く */
          const G_ = 288, own = WD.edge()[0], m = I.sheet(G_, G_), y = m.getContext('2d'), im = y.createImageData(G_, G_), me = WD.ORDER.indexOf(sel), at_ = (i, j) => own[Math.min(1151, j * 4) * 576 + Math.min(575, i * 2)];
          for (let j = 0; j < G_; j++) for (let i = 0; i < G_; i++) { const o = at_(i, j), e = i < G_ - 1 && at_(i + 1, j) !== o || j < G_ - 1 && at_(i, j + 1) !== o, w2 = o === me && (e || i > 1 && at_(i - 1, j) !== o || j > 1 && at_(i, j - 1) !== o || at_(Math.min(G_ - 1, i + 2), j) !== o || at_(i, Math.min(G_ - 1, j + 2)) !== o || at_(Math.max(0, i - 2), j) !== o || at_(i, Math.max(0, j - 2)) !== o), k = (j * G_ + i) * 4; const v = w2 ? [250, 240, 214, 255] : e ? [15, 14, 19, 170] : [0, 0, 0, 0]; for (let q = 0; q < 4; q++) im.data[k + q] = v[q]; }
          y.putImageData(im, 0, 0); x.imageSmoothingEnabled = true; x.drawImage(m, 0, 0, N, N);
          for (const l of D.lands) if (st.area[l.id] && st.area[l.id].b > 0) { const p = WD.mid(l.id), d = Math.max(3, Math.round(dp * 2.5)), X = Math.round(p[0] / WD.WW * N), Y = Math.round(p[1] / WD.WH * N); x.fillStyle = '#0f0e13'; x.fillRect(X - 1, Y - 1, d + 2, d + 2); x.fillStyle = '#f0c452'; x.fillRect(X, Y, d, d); }
          if (sel && sel !== app.W.land && D.land[sel]) { const p = WD.mid(sel), r = Math.max(5, Math.round(dp * 4.5)), X = Math.round(p[0] / WD.WW * N), Y = Math.round(p[1] / WD.WH * N); x.strokeStyle = '#0e121b'; x.lineWidth = Math.max(2, dp * 2); x.beginPath(); x.arc(X, Y, r, 0, Math.PI * 2); x.stroke(); x.strokeStyle = '#fff3c4'; x.lineWidth = Math.max(1.2, dp * 1.1); x.beginPath(); x.arc(X, Y, r, 0, Math.PI * 2); x.stroke(); }
        });
      };
      const at = (e, id) => { const a = D.land[id] && WD.mid(id); e.hidden = !a; if (a) { e.style.left = Math.max(8, Math.min(92, a[0] / WD.WW * 100)) + '%'; e.style.top = Math.max(12, Math.min(93, a[1] / WD.WH * 100)) + '%'; } };
      const fillTop = id => {
        const l = D.land[id], s = S(), a = s.area[id] || { k: 0, b: 0 }, own = D.TYPES.map(t => s.gear[id + t] ? 1 : 0), k = id + own.join('');
        text(tName, l.n); cls(tClr, 'hide', !(a.b > 0)); tb.set('lv', T.num(R.foeLv(s))); tb.set('me', T.num(R.partyPow(s))); tb.set('got', own.filter(v => v).length + ' / 17');
        if (sig !== k) {
          sig = k; text(tNote, l.note);
          tKake.replaceChildren(...D.TYPES.map((t, i) => { const e = SL.itemPic({ t, g: id }); cls(e, 'un', !own[i]); return e; }));
          tFoes.replaceChildren(...l.foes.concat(l.boss).map(f => el('div', 'fo', I.body(f, 84, 88, 1, 0, 1), el('div', 'nm' + (f === l.boss ? ' bo' : ''), D.foes[f].n), el('div', 'sm', '弱点 ' + CLS(f)))));
        }
      };
      const p = {
        title: '行き先', top, root: pg(scr, el('div', 'foot', turn(-1), hereBtn, turn(1), go)), scr, reset() { sel = ''; liveSig = ''; p.y = 0; },
        enter() { if (!sel || !D.land[sel]) sel = S().land; liveSig = ''; app.seen('place'); setTimeout(scrollSel, 0); }, resize() { sz = ''; },
        sync() {
          const s = S();
          if (!sel || !D.land[sel]) sel = s.land;
          draw(); at(here, app.W.land); fillTop(sel);
          keyed(listBox, D.lands, l => l.id, l => {
            return landBtn(l, () => { sel = l.id; p.sync(); });
          }, (b, l) => { const a = s.area[l.id], cur = app.W.land === l.id; b.set(gearOf(s, l.id), cur ? 'pin' : a && a.b > 0 ? 'check' : ''); cls(b, 'on', l.id === sel); });          const on = s.land === sel; go.disabled = on;
          text(go.firstChild, on ? '探索中' : 'ここへ移動');
          liveSig = [app.W.land, s.land, sel, app.ver, Object.keys(s.gear).length, won(s)].join();
        },
        live() { const s = S(), k = [app.W.land, s.land, sel, app.ver, Object.keys(s.gear).length, won(s)].join(); if (k !== liveSig) p.sync(); }
      };
      return p;
    });

    /* ==== 戦いの情報 ==== 上半分の戦いを見ながら、全員の体力と技のたまり具合、量の計測、稼ぎ、拾った物を読む */
    ui.reg('', () => {
      let m = 'd', n = -1; const rk = el('b', ''), rm = el('b', ''), rs = el('b', ''), rate = el('div', 'rate', el('small', '', '毎分'), el('span', '', el('small', '', '討伐'), rk), el('span', '', I.icon('money', 2), rm), el('span', '', I.icon('stone', 2), rs)), grid = el('div', 'ten'), got = el('div', 'loot'), sg = seg([['d', '与ダメージ'], ['t', '被ダメージ'], ['h', '回復']], m, k => { m = k; p.live(); });
      const make = q => {
        if (!q.u) return q.no ? el('div', 'mc lk', I.icon('lock', 2), el('small', '', 'Lv' + q.no)) : btn('mc em', () => { ui.root('hero'); const t = ui.top(); if (t.edit) t.edit(); }, I.icon('plus', 2), el('small', '', '空き'));
        const u = q.u, hb = bar('hp'), ct = u.sk.map(() => { const f = el('i', ''), c = el('span', 'ct', f); c.f = f; return c; }), v = el('b', ''), vb = bar('thin'), hv = el('small', 'hv', ''), r = btn('mc', () => { ui.root('hero'); ui.push(detail(u.id)); }, el('span', 'fc', I.face(u.id, 2)), el('span', 'nm', D.heroes[u.id].n), hb, hv, el('span', 'cts', ct), v, vb); r.setAttribute('aria-label', D.heroes[u.id].n); return Object.assign(r, { hb, hv, ct, v, vb });
      };
      const p = { title: () => { const W = app.W; return W.wipe > 0 ? '全滅。立て直し中' : W.boss && W.boss.hp > 0 ? 'ボスと交戦中' : W.fight ? '戦闘中' : '探索中'; }, root: pg(grid, rate, got, el('div', 'tabs', sg)), sync() { p.live(); }, live() {
        const s = S(), W = app.W, k = app.gain, mn = Math.max(0.5, (W.t - k.t) / 60); ui.name(p.title());
        text(rk, (k.kills / mn).toFixed(1)); text(rm, T.num(k.money / mn)); text(rs, (k.stone / mn).toFixed(1));
        const old = W.past && (W.ft || 0) < 3, t = old ? W.past.t : Math.max(1, W.ft || 0), of = u => { const q = old && u.mp || u.m; return q ? q[m] : 0; }, seats = R.seats(s); let mx = 1; for (const u of W.party) mx = Math.max(mx, of(u));
        /* 五人までの間は一段にして、顔を大きくし、名前とHPの数も出す */
        const few = seats <= 5 && W.party.length <= 5; cls(grid, 'one', few); const L = []; for (let i = 0; i < (few ? 5 : 10); i++) { const u = W.party[i]; if (u) L.push({ k: u.id + u.sk.length, u }); else if (i < seats) L.push({ k: 'e' + i }); else L.push({ k: 'l' + i, no: D.SEATS[i - 4] }); }
        keyed(grid, L, q => q.k, make, (r, q) => { const u = q.u; if (!u) return; const a = of(u); r.hb.set(u.hp / u.mhp); if (few) text(r.hv, T.num(Math.max(0, u.hp))); cls(r.hb, 'red', u.hp < u.mhp * 0.35); cls(r, 'ko', u.hp <= 0); u.sk.forEach((c, i) => { const f = r.ct[i]; cls(f, 'on', c.cd <= 0); const v = 'scaleX(' + Math.max(0, Math.min(1, 1 - c.cd / c.ct)).toFixed(2) + ')'; if (f.v !== v) f.f.style.transform = f.v = v; }); text(r.v, u.hp <= 0 ? '戦闘不能' : m === 'd' ? T.num(a / t) + '/秒' : T.num(a)); r.vb.set(a / mx); });
        if (n !== k.n) { n = k.n; got.replaceChildren(...(k.L.length ? k.L.slice(0, 8).map(e => e.it ? el('span', 'gc q' + e.it.r + (e.keep ? '' : ' off'), SL.itemPic(e.it)) : e.pearl ? el('span', 'gc kk q5', I.icon('pearl', 2), el('span', 'lv', '+' + e.pearl)) : el('span', 'gc kk' + (e.ex ? ' q6' : ''), I.face(e.id, 1), el('span', 'lv', e.ex ? '専用' : '+' + e.v))) : [el('small', '', '獲得品がここに並びます')])); }
      } }; return p;
    });

    /* ==== 召喚 ==== 上半分は戦闘／扉演出、下半分のみで操作 */
    ui.reg('call', () => {
      const box = el('div', 'pg in'); let k = 'draw', V = {}; const sg = seg([['draw', '召喚'], ['shop', '交換所'], ['kake', '欠片'], ['who', '提供割合']], k, q => { k = q; build(); ui.sync(); });
      const make = { draw, shop, kake, who }, build = () => { const v = V[k] || (V[k] = make[k]()); box.replaceChildren(v.root); };
      const p = { title: () => V[k] ? V[k].title : '召喚', root: pg(box, el('div', 'tabs', sg)), enter() { build(); }, sync() { if (V[k]) V[k].sync(); }, live() { p.sync(); }, reset() { k = 'draw'; V = {}; sg.set(k); } }; return p;
    });
    const cost = (b, k, a, c) => b.firstChild.replaceChildren(...(a ? [a] : []), I.icon(k, 2), el('small', '', c));
    function draw() {
      const sure = el('b', ''), sb = bar('gold'), b1 = act('', () => pull(1)), b10 = act('', () => pull(10), 'red'); cost(b1, 'stone', '1回召喚', D.DRAW); cost(b10, 'stone', '10連召喚', D.DRAW * 10);
      const rates = el('div', 'rates', D.rar.map((q, r) => el('div', '', I.door(r), rar(r), el('small', '', q.rate + '%'))));
      return { title: '召喚', root: pg(sc(rates, el('div', 'sure', el('div', 'l', el('span', '', 'UR以上が確定するまで'), sure), sb), sm('仲間にしている冒険者が出た時は、欠片10個になります。')), el('div', 'foot', b1, b10)), sync() { const s = S(); text(sure, 'あと' + (D.SURE - s.sure) + '回'); sb.set(s.sure / D.SURE); b1.disabled = s.stone < D.DRAW; b10.disabled = s.stone < D.DRAW * 10; } };
    }
    function who() { return { title: '提供割合', root: pg(sc(D.RAR.map((n, r) => r).reverse().map(r => { const L = D.HERO.filter(h => D.heroes[h].r === r), pct = +(D.rar[r].rate / L.length).toFixed(3); return el('div', 'row', rar(r), el('div', 'gr', L.map(h => D.heroes[h].full).join('、')), el('span', 'dif', '各 ' + pct + '%')); }), sm('UR以上が49回続けて出なければ、50回目はUR以上が確定します。その内訳はUR 66.7%、LR 26.7%、MR 6.7%です。'))), sync() {} }; }
    let busy = false;
    function pull(n) {
      if (busy) return; const L = R.draw(S(), n); if (!L) { ui.say('召喚石が不足しています', 1); return; } app.save(1); app.ver++; busy = true;
      const cells = L.map(q => el('div', 'hc wait' + (q.fresh ? ' on' : ''), I.face(q.id, 2), el('span', 'nm', D.heroes[q.id].n), el('span', 'lv', rar(q.r), ' ', q.fresh ? '新規' : '欠片+10'))), got = el('div', 'got g' + n, cells), all = act('一括スキップ', () => app.door.skip()), more = act(n === 1 ? 'もう1回' : 'もう10連', () => { ui.back(); pull(n); }, 'red'), end = act('閉じる', () => ui.back()); more.hidden = end.hidden = true;
      const p = { title: '召喚結果', root: pg(sc(got), el('div', 'foot', all, end, more)), sync() { more.disabled = S().stone < D.DRAW * n; }, leave() { if (busy) app.door.skip(); app.door.stop(); busy = false; } }; ui.push(p);
      app.door.play(L, i => { const c = cells[i]; if (!c.classList.contains('wait')) return; c.classList.remove('wait'); if (c.animate) c.animate([{ transform: 'translate3d(0,10px,0)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 180, easing: 'ease-out' }); }, () => { busy = false; all.hidden = true; more.hidden = end.hidden = false; p.sync(); });
    }
    function shop() {
      const bs = [], rows = D.shop.map(q => { const b = act('', () => { const s = S(); if (s.money < q.c) return; s.money -= q.c; s[q.g] += q.q; app.save(); SL.snd.play('trade', 0.5); ui.money(); p.sync(); }, 'buy'); cost(b, 'money', '', T.num(q.c)); b.c = q.c; bs.push(b); return el('div', 'row', I.icon(q.g, 3), el('div', 'gr', el('div', 'nm', q.n + ' ×' + q.q)), b); });
      const p = { title: '交換所', root: pg(sc(rows)), sync() { for (const b of bs) b.disabled = S().money < b.c; }, live() { p.sync(); } }; return p;
    }
    function kake() {
      const box = el('div', ''), scr = sc(box), p = { title: '冒険者の欠片', root: pg(scr), scr, sync() { const s = S(); keyed(box, sorted(), q => q, id => { const c = D.kakePrice[D.heroes[id].r], sb = el('div', 'sb'), B = [1, 10].map(n => { const b = act('', () => { const s = S(); if (s.money < c * n) return; s.money -= c * n; R.giveKake(s, id, n); app.save(); SL.snd.play('trade', 0.5); ui.money(); p.sync(); }, 'k2'); b.firstChild.replaceChildren('×' + n, el('small', '', T.num(c * n))); b.c = c * n; return b; }), e = el('div', 'row', I.face(id, 2), el('div', 'gr', el('div', 'nm', rar(D.heroes[id].r), D.heroes[id].n), sb), B); e.B = B; e.s = sb; return e; }, (e, id) => { const h = H(id), r = D.heroes[id].r, full = h.b >= D.rar[r].step; text(e.s, full ? '完凸 ' + T.num(h.k) : T.num(h.k) + ' / ' + T.num(R.kakeNeed(r, h.b))); for (const b of e.B) b.disabled = s.money < b.c; }); }, live() { p.sync(); } }; return p;
    }

    /* ==== 図鑑 ==== */
    ui.reg('dex', () => dex('hero'));
    /* 図鑑。下半分の一覧で選ぶと、同じ画面のまま上半分の説明が入れ替わる */
    function dex(k) {
      let im = null; const pick = {}, top = stage(), box = el('div', ''), scr = sc(box), sg = seg([['hero', '冒険者'], ['foe', 'モンスター'], ['gear', '装備']], k, q => { k = q; build(); scr.scrollTop = 0; ui.sync(); });
      const quit = () => { if (im && im.quit) im.quit(); im = null; }, TOP = { hero: heroTop, foe: foeTop, gear: gearTop };
      const look = (id, b) => { pick[k] = id; for (const e of box.querySelectorAll('.on')) cls(e, 'on', 0); if (b) cls(b, 'on', 1); quit(); if (!id) { top.className = 'stage'; top.replaceChildren(el('p', 'sm mid', 'まだ記録がありません')); return; } const q = TOP[k](id); im = q.im || null; top.className = 'stage ' + k; top.replaceChildren(...q.kids); };
      const build = () => { const s = S(); let first = null; const put = (id, b) => { b.addEventListener('click', () => look(id, b)); if (!first || pick[k] === id) first = [id, b]; return b; };
        if (k === 'hero') box.replaceChildren(el('div', 'heroes', D.HERO.map(id => s.heroes[id] ? put(id, btn('hc', () => {}, I.face(id, 2), el('span', 'nm', D.heroes[id].n), el('span', 'lv', rar(D.heroes[id].r)))) : shade(id))));
        else if (k === 'foe') box.replaceChildren(el('div', 'foes', D.FOE.map(f => { const q = s.foes[f], has = q && q.k, a = [I.bust(f, 88, 54, 1, !has), el('span', 'nm', has ? D.foes[f].n : '？？？')]; return has ? put(f, btn('fc3', () => {}, a)) : el('div', 'fc3 un', a); })));
        else box.replaceChildren(el('div', 'lands', D.lands.map(l => { const b = landBtn(l, () => {}), n = gearOf(s, l.id); b.set(n, n >= 17 ? 'check' : ''); return put(l.id, b); })));
        look(first && first[0], first && first[1]); };
      const count = () => { const s = S(); return k === 'hero' ? Object.keys(s.heroes).length + ' / ' + D.HERO.length : k === 'foe' ? Object.keys(s.foes).filter(f => s.foes[f].k).length + ' / ' + D.FOE.length : Object.keys(s.gear).length + ' / ' + D.lands.length * 17; };
      return { reset() { k = 'hero'; sg.set(k); scr.scrollTop = 0; }, title: () => '図鑑 ' + count(), top, root: pg(scr, el('div', 'tabs', sg)), scr, enter() { build(); }, leave: quit, step(ms) { if (im && im.step) im.step(ms); }, sync() {} };
    }
    function heroTop(id) { const X = D.heroes[id], im = I.living(id, 64, 56, tall() ? 3 : 2); return { im, kids: [el('div', 'st one', im), el('div', 'rd', el('div', 'nm', rar(X.r), el('b', '', X.n), el('small', '', T.role[X.role])), note(X.story), pair(X.s.map((s, i) => [i ? '' : 'スキル', s[0]]).concat([['専用武器', X.x[0]], ['召喚した回数', T.num(H(id).n)]]), 'one lg'))] }; }
    function foeTop(f) { const X = D.foes[f], q = S().foes[f], Ls = D.lands.filter(l => l.foes.includes(f) || l.boss === f); return { kids: [el('div', 'fpic', el('div', 'st', I.body(f, 130, 88, tall() ? 2 : 1))), el('div', 'fx', el('div', 'nm', el('b', '', X.n), X.boss ? el('small', 'hot', X.rare ? 'ゲリラボス' : 'ボス') : null), el('p', 'lead', X.note), pair([['弱点', CLS(f)], ['討伐数', T.num(q.k)], ['耐性', X.hard.map(c => D.CLASS[c]).join('、') || 'なし'], ['最高討伐Lv', T.num(q.lv || 0)]]), X.a.map((a, i) => el('p', '', el('b', '', a[0]), '　' + T.foeSkill(f, i).join('。') + '。')), el('p', 'sm', '出現: ' + (Ls.length ? Ls.map(l => l.n).join('、') : '全地域（まれに乱入・黒真珠）')))] }; }
    function gearTop(id) { return { kids: [el('div', 'all17', D.TYPES.map((t, i) => { const r = S().gear[id + t]; return el('div', r ? '' : 'un', r ? SL.itemPic({ t, g: id }) : el('span', 'it no'), el('span', 'nm', r ? D.names[id][i] : '？？？'), r ? rar(r - 1) : el('small', '', D.typeName(t))); }))] }; }
    function carry() {
      const inp = (l, o) => { const i = el('input', ''); Object.assign(i, o); i.setAttribute('aria-label', l); return i; }, P1 = inp('出力用の合言葉', { type: 'text', placeholder: '合言葉（6文字以上）', maxLength: 64, autocomplete: 'off', spellcheck: false }), P2 = inp('復元用の合言葉', { type: 'text', placeholder: '出力時の合言葉を入力', maxLength: 64, autocomplete: 'off', spellcheck: false }), F = inp('引き継ぎファイル', { type: 'file' });
      const out = act('ファイルを作成', async () => { if (!SL.store.can) { ui.say('この環境では利用できません', 1); return; } if (P1.value.trim().length < 6) { ui.say('合言葉は6文字以上必要です', 1); return; } out.disabled = true; text(out.firstChild, '作成中…'); try { const b = await SL.store.pack(S(), P1.value.trim()); const r = await SL.store.send(b); if (r !== 'stop') ui.say('ファイルを作成しました'); } catch (e) { ui.say('出力に失敗しました', 1); } out.disabled = false; text(out.firstChild, 'ファイルを作成'); }, 'red wide');
      const inb = act('データを復元', async () => { const f = F.files && F.files[0]; if (!f) { ui.say('ファイルを選択してください', 1); return; } if (f.size > 8e6) { ui.say('引き継ぎファイルではありません', 1); return; } inb.disabled = true; text(inb.firstChild, '確認中…'); let q = null; try { q = await SL.store.unpack(await f.arrayBuffer(), P2.value.trim()); } catch (e) { ui.say(e.message === 'pass' ? '合言葉が違うか、ファイルが破損しています' : e.message === 'old' ? 'この端末では開けない形式です' : '引き継ぎファイルではありません', 1); } inb.disabled = false; text(inb.firstChild, 'データを復元'); if (!q) return; const cur = S(), cmp = pair([['冒険者', Object.keys(cur.heroes).length + '人 → ' + Object.keys(q.heroes).length + '人'], ['ボス撃破', won(cur) + '地域 → ' + won(q) + '地域'], ['総討伐数', T.num(cur.stat.kills) + ' → ' + T.num(q.stat.kills)]], 'one'); ui.win('セーブデータを上書き', [cmp, sm('現在のデータは上書きされ、元に戻せません。')], [['やめる', null], ['上書きする', () => { app.replace(q); }, 'red']]); }, 'wide');
      return { title: '引き継ぎ', root: pg(sc(hd('控えを作る'), P1, el('div', 'fld', out), sm('合言葉がないと復元できません。忘れずに控えてください。'), hd('控えから復元する'), F, el('div', 'fld', P2), inb)), sync() {} };
    }
    /* ==== 設定 ==== 上半分は戦歴。下半分に音量、地図、自動分解、引き継ぎ、記録の消去 */
    ui.reg('tune', () => {
      const rec = table([['play', 'プレイ時間'], ['away', '放置時間'], ['kills', '総討伐数'], ['boss', 'ボス討伐数'], ['areas', 'ボス撃破地域'], ['best', '最大ダメージ'], ['brk', 'BREAK回数'], ['draws', '総召喚回数'], ['items', '獲得装備数'], ['broke', '分解装備数'], ['ex', '専用武器入手'], ['wipe', '全滅回数']], 'rec');
      const s = S(), sl = (k, n) => { const i = el('input', ''); i.type = 'range'; i.min = 0; i.max = 100; i.step = 5; i.value = Math.round(s.opt[k] * 100); const v = el('span', 'dif', i.value), fill = () => i.style.setProperty('--v', i.value + '%'); fill(); i.setAttribute('aria-label', n); i.addEventListener('input', () => { S().opt[k] = i.value / 100; text(v, i.value); fill(); SL.snd.vol(S().opt.bgm, S().opt.se); }); i.addEventListener('change', () => { app.save(); if (k === 'se') SL.snd.play('item', 0.6); }); v.style.width = '32px'; return el('div', 'set', el('span', 'lb', n), i, v); };
      const dis = seg([[-1, 'なし'], [0, 'N'], [1, 'R'], [2, 'SR'], [3, 'SSR'], [4, 'UR'], [5, 'LR']], s.opt.dis > 5 ? 5 : s.opt.dis, k => { S().opt.dis = +k; app.save(); }), map = seg([[1, '表示'], [0, '非表示']], s.opt.map, v => { S().opt.map = +v; app.save(); });
      const wipe = () => ui.win('セーブデータ削除', [note('冒険者、装備、探索の進行がすべて消えます。元には戻せません。')], [['やめる', null], ['削除へ進む', () => { setTimeout(() => ui.win('最終確認', [note('ロルフ1人の状態からやり直します。')], [['やめる', null], ['すべて消去', () => { app.wipe(); }, 'red']]), 0); }, 'red']]);
      const row = (n, s, f) => btn('row go', f, el('div', 'gr', el('span', 'nm', n), el('span', 'sb', s)));
      return { title: '設定', top: stage(el('div', 'recs', hd('戦歴'), rec)), root: pg(sc(sl('bgm', 'BGM'), sl('se', 'SE'), el('div', 'set', el('span', 'lb', 'ミニマップ'), map), hd('手に入れた時の自動分解'), dis, sm('選んだレア度以下が対象です。'), hd('セーブデータ'), row('引き継ぎ', '控えの作成と復元', () => ui.push(carry())), row('セーブデータ削除', 'すべて消して最初から', wipe), sm(SL.store.ok ? 'この端末に自動保存されます。履歴やアイコンを消すと失われることがあるため、「引き継ぎ」で控えを取ってください。' : 'この端末では自動保存できません。「引き継ぎ」で控えを取ってください。'))),
        sync() { const s = S(), q = s.stat; rec.set('play', T.time(q.play)); rec.set('away', T.time(q.away)); for (const i of ['kills', 'boss', 'best', 'brk', 'items', 'broke', 'wipe']) rec.set(i, T.num(q[i])); rec.set('areas', won(s) + ' / ' + D.lands.length); rec.set('draws', T.num(s.draws)); rec.set('ex', T.num(s.ex)); }, live() { this.sync(); } };
    });

    /* ---- 帰還報告（不在中の戦果） ---- */
    G.away = a => {
      if (!a || !a.kills) return; const ks = Object.keys(a.kake), lv = Object.keys(a.lv).filter(i => S().party.includes(i)), it = a.items.slice().sort((p, q) => q.r - p.r), rows = [pair([['経過時間', T.time(a.min * 60000)], ['討伐数', T.num(a.kills)], ['所持金', '+' + T.num(a.money)], ['召喚石', '+' + T.num(a.stone)], ['端材', '+' + T.num(a.scrap)]])], many = (L, f) => el('div', 'many', L.map(i => el('span', '', I.face(i, 1), D.heroes[i].n + ' ' + f(i))));
      if (lv.length) rows.push(hd('レベルアップ'), many(lv, i => 'Lv' + a.lv[i][0] + ' → ' + a.lv[i][1])); if (ks.length) rows.push(hd('獲得した欠片'), many(ks, i => '+' + T.num(a.kake[i]))); if (a.ex.length) rows.push(hd('専用武器'), el('p', '', [...new Set(a.ex)].map(i => D.heroes[i].x[0]).join('、'))); if (it.length || a.broke) rows.push(hd('獲得装備'), it.length ? el('div', 'gears mini', it.slice(0, 12).map(i => el('div', 'gc q' + i.r, SL.itemPic(i), el('span', 'lv', D.RAR[i.r])))) : null, a.broke ? sm((it.length > 12 ? 'ほか' + (it.length - 12) + '個。' : '') + T.num(a.broke) + '個を自動分解しました。') : null);
      ui.win('帰還報告', rows, [['閉じる', null, 'red']]);
    };
    return G;
  };
})();
