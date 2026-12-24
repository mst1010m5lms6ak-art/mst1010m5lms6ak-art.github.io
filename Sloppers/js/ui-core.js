'use strict';
/* ===== 画面の土台。寸法、切り替え、重ねる面、部品 ===== */
(() => {
  const S = SLP, { h, icon, gl, G, num, setText, clear, fitAll, fit } = S, $ = id => document.getElementById(id), put = (e, ...k) => S.add(e, k);
  const UI = S.UI = { scr: {}, cur: '', fighting: false };
  const NAV = [['go', '出撃', 'go'], ['form', '編成', 'form'], ['hero', '冒険者', 'hero'], ['gear', '装備', 'gear'], ['call', '召喚', 'call'], ['book', '図鑑', 'book'], ['set', '設定', 'set']];
  const el = {}, mem = {}, navs = {}; let geo = { w: 0, h: 0 };

  const init = () => {
    for (const k of ['app', 'sat', 'top', 'cv', 'hud', 'view', 'toast', 'bot', 'panel', 'nav', 'sheet', 'probe']) el[k] = $(k);
    for (const [k, t, i] of NAV) el.nav.append(navs[k] = h('button', { tap: () => { if (!UI.fighting) go(k); }, 'aria-label': t }, icon(i), h('span', null, t)));
    el.coin = h('b.n', null, '0'); el.stone = h('b.n', null, '0'); put(el.hud, h('div', null, icon('coin'), el.coin), h('div', null, icon('stone'), el.stone));
    el.tt = h('span'); el.toast.append(h('span.fit', null, el.tt)); S.paintParts(); S.stage.mount(el.cv); S.bindTaps(el.bot); layout();
  };
  /* ---------- 寸法。起動直後や回転で後から変わるので、その都度測り直す ---------- */
  const alone = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches;
  const layout = () => {
    const cs = getComputedStyle(el.probe), root = document.documentElement; let t = parseFloat(cs.paddingTop) || 0; const b = parseFloat(cs.paddingBottom) || 0, W = window.innerWidth, H = window.innerHeight; if (!W || !H) return;
    /* 画面いっぱいに広がっているのに上の余白が0と返る端末では、機種の高さから帯の高さを決める */
    if (!t && alone() && /iPhone/.test(navigator.userAgent) && H >= screen.height - 1) t = screen.height >= 852 ? 62 : screen.height >= 780 ? 50 : 20;
    root.style.setProperty('--sat', t + 'px'); root.style.setProperty('--sab', Math.min(b, 34) + 'px'); root.style.setProperty('--vh', H + 'px');
    const w = Math.min(W, 520), bh = H - t, u = Math.max(.76, Math.min(w / 390, bh / 640, 1.25)); root.style.setProperty('--u', u.toFixed(4) + 'px');
    const r = el.top.getBoundingClientRect(), g = { w: Math.round(r.width), h: Math.round(r.height), u, b }; if (!g.w || !g.h) return; const same = geo.w === g.w && geo.h === g.h && geo.u === u && geo.b === b; geo = UI.geo = g; if (same) return;
    UI.small = (H / 2 - Math.min(b, 34)) / u < 380; el.app.classList.toggle('small', UI.small); S.stage.size(g.w, g.h, 0, u); if (UI.cur && !UI.fighting) draw(); else fitAll(el.app);
  };

  /* 所持金は数えながら動かす */
  const shown = { coin: 0, stone: 0 }; let tick = 0;
  const money = now => { const d = G.d, out = () => { setText(el.coin, num(shown.coin)); setText(el.stone, num(shown.stone)); }; if (now) { shown.coin = d.coin; shown.stone = d.stone; } if (shown.coin === d.coin && shown.stone === d.stone) return out(); const a = { ...shown }, t0 = performance.now(); cancelAnimationFrame(tick); const f = t => { const k = Math.min(1, (t - t0) / 420); for (const q of ['coin', 'stone']) shown[q] = Math.round(a[q] + (d[q] - a[q]) * k); out(); if (k < 1) tick = requestAnimationFrame(f); }; tick = requestAnimationFrame(f); };

  /* ---------- 上下を組み直す。一覧の位置は覚えておいて戻す ---------- */
  const keep = () => { const m = mem[UI.cur] = mem[UI.cur] || {}; for (const e of el.panel.querySelectorAll('[data-sc]')) m[e.dataset.sc] = [e.scrollTop, e.scrollLeft]; };
  const back = () => { const m = mem[UI.cur] || {}; for (const e of el.panel.querySelectorAll('[data-sc]')) { const p = m[e.dataset.sc]; if (p) { e.scrollTop = p[0]; e.scrollLeft = p[1]; } const s = e.classList.contains('strip') && e.querySelector('.sel'); if (s && (!p || s.offsetLeft < e.scrollLeft || s.offsetLeft + s.offsetWidth > e.scrollLeft + e.clientWidth)) e.scrollLeft = s.offsetLeft - e.clientWidth / 2 + s.offsetWidth / 2; } };
  const draw = () => { const c = UI.scr[UI.cur]; if (!c || UI.fighting) return; keep(); clear(el.panel); el.panel.className = ''; c.panel(el.panel); redrawTop(); back(); fitAll(el.app); marks(); };
  const redrawTop = () => { const c = UI.scr[UI.cur]; clear(el.view); el.view.className = ''; c.top && c.top(el.view); fitAll(el.view); money(); };
  const go = (name, arg) => { if (UI.cur) keep(); hide(); UI.cur = name; const c = UI.scr[name]; if (c.open) c.open(arg); for (const k in navs) navs[k].classList.toggle('sel', k === name); S.bgm(c.bgm ? c.bgm() : 'menu'); draw(); };
  const marks = () => { const d = G.d; navs.hero.classList.toggle('dot', S.CHARS.some(c => S.canGrow(c.id))); navs.call.classList.toggle('dot', d.stone >= S.PULL * 10); navs.gear.classList.toggle('dot', Object.values(d.gear).some(g => g.nw && g.r >= 3)); };

  let tw = 0; const toast = (t, snd) => { setText(el.tt, t); el.tt._k = 0; el.tt.style.transform = ''; fitAll(el.toast); el.toast.classList.add('show'); clearTimeout(tw); tw = setTimeout(() => el.toast.classList.remove('show'), 1900); if (snd) S.sfx(snd); };

  /* ---------- 下半分に重ねる面 ---------- */
  let sh = null; const sheet = (ttl, build, onClose) => { sh = { ttl, build, onClose }; resheet(true); el.sheet.classList.add('show'); };
  const resheet = first => { if (!sh) return; const sc = first ? 0 : (el.sheet.querySelector('.sc') || {}).scrollTop; clear(el.sheet); put(el.sheet, h('div.shead', null, h('div.grow.fit', null, h('span', null, typeof sh.ttl === 'function' ? sh.ttl() : sh.ttl)), h('button', { tap: () => hide(), 'aria-label': '閉じる' }, gl('x')))); sh.build(el.sheet); const q = el.sheet.querySelector('.sc'); if (q && sc) q.scrollTop = sc; fitAll(el.sheet); };
  const hide = () => { if (!sh) return; const f = sh.onClose; sh = null; el.sheet.classList.remove('show'); f && f(); };
  const ask = (ttl, lines, yes, f, bad) => sheet(ttl, b => put(b, h('div.sc.pad', null, lines.map(t => h('p', null, t))), foot(btn('やめる', hide), btn(yes, () => { hide(); f(); }, bad ? 'bad' : 'main'))));

  /* ---------- 部品 ---------- */
  const btn = (t, tap, cls = '', o = {}) => h('button.btn' + (cls ? '.' + cls.split(' ').join('.') : ''), { tap, disabled: o.off, 'data-native': o.native, 'data-snd': o.snd, 'aria-label': o.label }, o.icon && icon(o.icon), o.im && S.mini(o.im), o.gl && gl(o.gl), t != null && h('span.fit', null, h('span', null, t)), o.sub && h('small.fit', null, h('span', null, o.sub)));
  /* 下端の操作列。w で横幅の比を渡す */
  const foot = (...k) => { let w = null; if (Array.isArray(k[0]) && typeof k[0][0] === 'number') w = k.shift(); k = k.flat().filter(Boolean); return h('div.foot', { css: { 'grid-template-columns': (w || k.map(() => 1)).map(n => `minmax(0,${n}fr)`).join(' ') } }, k); };
  /* 切り替え。押した時は中身だけ差し替えられるよう、選択の印は自分で動かす */
  const seg = (list, cur, f, cls = 'seg') => { const e = h('div.' + cls, null, list.map(([v, t, o = {}]) => h('button' + (v === cur ? '.sel' : '') + (o.dot ? '.dot' : '') + (o.cls || ''), { tap: (_, b) => { if (b.classList.contains('sel')) return; for (const q of e.children) { q.classList.toggle('sel', q === b); q.setAttribute('aria-pressed', q === b); } f(v); }, disabled: o.off, 'aria-pressed': v === cur ? 'true' : 'false' }, o.icon && icon(o.icon), o.el, h('span', null, t)))); return e; };
  /* 絵つきの言葉 */
  const ig = (k, t) => h('span.ig', null, S.mini(k), h('span', null, t));
  const rar = r => h('span.rar.r' + r, null, S.RAR[r]);
  /* 見出し。右に小さな数を置ける */
  const head = (t, r) => h('div.hd', null, h('span.fit.grow', null, h('span', null, t)), r != null && r !== false && h('span.sub', null, r));
  const meter = (k, cls = '') => h('div.meter' + cls, null, h('i', { css: { transform: `scaleX(${Math.max(0, Math.min(1, k)).toFixed(3)})` } }));
  /* 段階の目盛り。n 済み、max 全部 */
  const pips = (n, max) => h('span.pp', { role: 'img', 'aria-label': `${max}段階中${n}` }, Array.from({ length: max }, (_, i) => h('i' + (i < n ? '.f' : i === n ? '.x' : ''))));
  /* 欠片の集まり具合。10等分の刻みつき */
  const shards = (v, need) => h('div.line.grow', null, icon('shard'), h('div.meter.nt.grow', null, h('i', { css: { transform: `scaleX(${Math.min(1, v / need).toFixed(3)})` } })), h('b.n' + (v >= need ? '.grn' : ''), null, `${num(v)}/${need}`));
  /* 前と後。上がれば緑、下がれば赤 */
  const delta = (nm, a, b) => { const d = b - a, z = Math.abs(d) < .5; return h('span.dl', null, h('small', null, nm), !z && a >= .5 && [num(a), gl('right')], h('b' + (z ? '' : d > 0 ? '.ok' : '.ng'), null, num(b)), !z && gl(d > 0 ? 'inc' : 'dec', d > 0 ? 'ok' : 'ng')); };
  const tile = (id, o = {}) => { const c = S.CMAP[id], x = G.d.ch[id]; return h('button.tile' + (o.sel ? '.sel' : '') + (x.got ? '' : '.off') + (o.in ? '.in' : ''), { tap: o.tap, 'data-id': id, 'aria-label': c.name }, S.crest(c, x.got ? '' : 'dim'), h('span.fit.c', null, h('span', null, c.name)), h('span.fit.c.n', null, h('span', null, x.got ? 'Lv' + x.lv : `${Math.min(999, x.sh)}/${S.JOIN}`)), o.mark && h('span.mk', null, o.mark), S.canGrow(id) && h('i.nw')); };
  const gtile = (gid, o = {}) => { const g = G.d.gear[gid]; return h('button.gtile' + (o.sel ? '.sel' : ''), { tap: o.tap, 'data-id': gid, css: { '--c': S.RCOL[g.r] }, 'aria-label': S.SMAP[g.set].parts[g.s] }, S.gearIcon(g.set, g.s, g.r), g.e > 0 && h('b.e.n', null, '+' + g.e), o.by && S.crest(S.CMAP[o.by], 'w'), (g.lk || g.nw && !o.by) && h('span.mb' + (g.lk ? '' : '.new'), null, g.lk ? gl('lock') : gl('star'))); };
  /* 数の付いた品 */
  const cn = (k, v, name) => h('span.cn', null, k.nodeType ? k : icon(k), name && h('span', null, name), h('b.n', null, typeof v === 'number' ? num(v) : v));
  const empty = (t, pic, ...b) => h('div.empty', null, pic && S.scenePic(pic), h('p', null, t), b);
  const statList = (v, w) => [['HP', v.hp], ['ATK', v.atk], ['DEF', v.def], ['INT', v.int], ['RES', v.res], ['SPD', v.spd], ['AVD', v.avd, 1], ['CRT', v.crt, 1], ['CRT.D', v.crd, 1]].map(([n, x, p]) => h('div', null, ig('s:' + (n === 'CRT.D' ? 'crd' : n.toLowerCase()), n), h('b.n', null, num(x) + (p ? '%' : ''))));
  /* 上の絵の左下に置く名前と説明 */
  const cap = (v, big, sub, ...k) => put(v, h('div.cap', null, k, sub && h('div.s', null, [sub].flat(2).filter(Boolean).map(x => x.nodeType ? x : h('span', null, x))), h('div.h.fit', null, h('span', null, big))));

  /* ---------- 冒険者一覧の並べ替えと絞り込み。編成と冒険者で共有 ---------- */
  const F = { sort: 'pow', el: null, cls: null, race: null, rar: null, got: false }, SORT = { pow: '強さ', lv: 'Lv', rar: 'レア度', el: '属性' };
  const heroes = got => { const d = G.d; let L = S.CHARS.filter(c => (!(got || F.got) || d.ch[c.id].got) && (F.el == null || c.el === F.el) && (F.cls == null || c.cls === F.cls) && (F.race == null || c.race === F.race) && (F.rar == null || c.rar === F.rar)); const pw = c => S.unit(c.id).pow, k = { pow: (a, b) => pw(b) - pw(a), lv: (a, b) => d.ch[b.id].lv - d.ch[a.id].lv || pw(b) - pw(a), rar: (a, b) => b.rar - a.rar || pw(b) - pw(a), el: (a, b) => S.EL.indexOf(a.el) - S.EL.indexOf(b.el) || pw(b) - pw(a) }[F.sort]; return L.sort((a, b) => (d.ch[b.id].got - d.ch[a.id].got) || k(a, b)); };
  const filterOn = () => F.el != null || F.cls != null || F.race != null || F.rar != null || F.got;
  const filterSheet = done => sheet('並べ替えと絞り込み', b => {
    const line = (t, k, L, cls) => h('div.fr', null, h('span.sub', null, t), seg([[null, '全'], ...L], F[k], v => { F[k] = v; }, cls || 'seg'));
    put(b, h('div.sc.fl', null, h('div.fr', null, h('span.sub', null, '順番'), seg(Object.entries(SORT), F.sort, v => { F.sort = v; })), line('属性', 'el', S.EL.map(e => [e, S.ELEM[e][0], { el: S.elIcon(e) }])), line('クラス', 'cls', Object.keys(S.CLS).map(c => [c, S.CLS[c][0]]), 'seg.w4'), line('種族', 'race', Object.keys(S.RACE).map(r => [r, S.RACE[r]])), line('レア度', 'rar', S.RAR.map((r, i) => [i, r])), h('div.fr', null, h('span.sub', null, '表示'), seg([[false, '全員'], [true, '仲間だけ']], F.got, v => { F.got = v; }))), foot(btn('元に戻す', () => { F.el = F.cls = F.race = F.rar = null; F.got = false; F.sort = 'pow'; resheet(); }), btn('決める', hide, 'main')));
  }, done || (() => draw()));
  const filterBtn = () => btn(filterOn() ? '絞込中' : '並べ替え', () => filterSheet(), filterOn() ? 's on2' : 's', { gl: 'sort' });
  /* 冒険者を1人選ぶ */
  const pickHero = (ttl, f, mark) => sheet(ttl, b => put(b, h('div.sc.grid.g6', null, heroes().map(c => tile(c.id, { mark: mark ? mark(c) : null, tap: () => { hide(); f(c.id); } })))));
  Object.assign(UI, { ig, init, layout, go, draw, redrawTop, toast, sheet, resheet, hide, ask, btn, foot, seg, rar, head, pips, shards, delta, meter, tile, gtile, cn, empty, statList, cap, heroes, filterBtn, filterSheet, pickHero, money, el, marks, F, put });
})();
