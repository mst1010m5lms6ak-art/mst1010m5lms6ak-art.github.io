// 画面の骨組み。全画面の景色、下の札、戦況の小窓、せり上がる面、どの画面でも使う部品。
SL('ui', ['kit', 'art', 'rules', 'state', 'acts', 'audio'], ({ h, txt, cls, show, fit, num, seg, icon, anim, bindNotice, bindDialog, dismiss, em }, { landscape, mix, emblem }, { JOBS, RAR, U_TITLE, power, stats, STATS, WORLD, ZONES, FRONT, zr, xpNeed, MAX_LV }, { G, inParty }, { canPromote }, { se }) => {
const root = document.documentElement, S = {};
// ---- 景色。文書に1つだけ置き、どの画面でも後ろに見せる ----
const lands = h('div.lands'), bg = h('div.bg', {}, h('div.sky'), lands, h('div.ground'), h('div.scrim'));
const ui = { cur: '', region: r => {
  if (ui._r === r) return; const first = ui._r == null; ui._r = r; const c = WORLD[r].c, s = root.style; s.setProperty('--r0', c[0]); s.setProperty('--r1', c[1]); s.setProperty('--r2', c[2]); s.setProperty('--g1', mix(c[1], '#0e151c', .62)); s.setProperty('--g2', mix(c[1], '#0e151c', .84)); lands.replaceChildren(...landscape(r)); if (!first) anim(lands, [{ transform: 'translate3d(0,8%,0)', opacity: 0 }, { transform: 'none', opacity: 1 }], 320);
}, pan: (k, jump) => [...lands.children].forEach((e, i) => { cls(e, 'jump', jump); e.style.transform = `translate3d(${-((k * [2, 5, 9][i]) % 50)}%,0,0)`; if (jump) { void e.getBoundingClientRect(); e.classList.remove('jump'); } }) };

// ---- 骨組み ----
const TAB = [['field', '冒険'], ['heroes', '冒険者'], ['summon', '召喚'], ['craft', '工房'], ['menu', 'メニュー']], HOME = { map: 'field', form: 'heroes', member: 'heroes', book: 'menu', named: 'menu', help: 'menu', setting: 'menu' };
const gold = h('b'), stone = h('b'), purse = h('div.purse', {}, icon('stone'), stone, icon('coin'), gold), note = h('div.note', {}, h('span')), screens = h('div.screens'), host = h('div.host');
const tabs = TAB.map(([k, t]) => Object.assign(h('button.tab', { tap: () => go(k), 'aria-label': t }, icon(k), h('span', {}, t), h('i.dot')), { k })), mark = h('i.tabmark'), nav = h('nav.nav', {}, mark, tabs);
// 戦況の小窓。ほかの画面を見ている間も、味方のHPと進み具合がわかる。押すとバトルへ戻る
const mPlace = h('span.mp'), mWhat = h('b.mw'), mHp = [0, 1, 2, 3, 4].map(() => h('i')), mFoe = h('i'), mini = h('button.mini', { tap: () => go('field'), 'aria-label': 'バトルへ戻る' }, h('span.mt', {}, mWhat, mPlace), h('span.mh', {}, mHp.map(x => h('span', {}, x))), h('span.mf', {}, mFoe), icon('next'));
const shell = h('div.shell', {}, bg, screens, purse, h('div.note-w', {}, note), host, mini, nav);
bindNotice(note); bindDialog(host);
function register(k, s) { S[k] = s; s.box = h('section.scr.s-' + k, {}, s.top, s.low); s.top.classList.add('up'); s.low.classList.add('dn'); s.box.hidden = true; screens.append(s.box); }
const depth = k => HOME[k] ? 1 : 0, order = k => TAB.findIndex(t => t[0] === (HOME[k] || k));
function go(k, arg) {
  if (k === 'field' && !G.party.run) k = 'map'; const from = ui.cur; if (from === k && arg == null) { S[k].again?.(); return; } closeSheet(true); dismiss();
  if (from) { const o = S[from]; o._st = [...o.low.querySelectorAll('.list')].map(e => e.scrollTop); o.leave?.(); if (from !== k) o.box.hidden = true; }
  ui.cur = k; const s = S[k]; s.box.hidden = false; root.className = 'at-' + k; if (['heroes', 'member', 'form', 'summon', 'menu', 'setting', 'help', 'named'].includes(k)) ui.region(zr(G.party.run?.z ?? G.party.z)); s.enter(arg); if (s._st && arg == null) [...s.low.querySelectorAll('.list')].forEach((e, i) => { e.scrollTop = s._st[i] || 0; });
  const i = order(k); tabs.forEach((t, j) => cls(t, 'on', j === i)); mark.style.transform = `translateX(${i * 100}%)`;
  if (from && from !== k) { const dx = (depth(k) !== depth(from) ? depth(k) > depth(from) : order(k) > order(from)) ? 1 : -1; anim(s.low, [{ transform: `translate3d(${dx * 40}px,0,0)`, opacity: 0 }, { transform: 'none', opacity: 1 }], 210); anim(s.top, [{ transform: `translate3d(${dx * 18}px,0,0)`, opacity: 0 }, { transform: 'none', opacity: 1 }], 240); }
  sync();
}
let gv = -1, sv = -1; function sync() {
  if (gv !== G.gold) { gv = G.gold; txt(gold, num(gv)); } if (sv !== G.stone) { sv = G.stone; txt(stone, num(sv)); } const run = !!G.party.run, on = run && ui.cur !== 'field' && !HOME[ui.cur]; cls(shell, 'withmini', on); show(mini, on);
  cls(tabs[1], 'has', G.adv.some(a => inParty(a.id) && canPromote(a))); cls(tabs[2], 'has', G.stone >= 100);
}
const each = (m, ...a) => { S[ui.cur]?.[m]?.(...a); sync(); };
const setX = (e, v) => { const t = `scaleX(${v.toFixed(3)})`; if (e._r !== t) { e._r = t; e.style.transform = t; } };
function miniSync(v, what, place) { if (mini.hidden || !v) return; fit(mWhat, what, 6); fit(mPlace, place, 9); mHp.forEach((x, k) => { const u = v.units.find(u => u.i === k); setX(x, u ? Math.max(0, u.hp / u.mh) : 0); }); const f = v.units.filter(u => u.i > 4); setX(mFoe, f.length ? f.reduce((s, u) => s + u.hp, 0) / f.reduce((s, u) => s + u.mh, 0) : 0); }

// ---- せり上がる面。画面の下側に重ねる ----
let open = null; function sheet(title, body, o = {}) { closeSheet(true); const x = h('button.sx', { tap: () => closeSheet(), se: 'back', 'aria-label': '閉じる' }, icon('close')), box = h('div.sht', {}, h('div.sht-h', {}, h('b', {}, title), o.tabs || null, x), body); open = { box, end: o.end }; host.append(box); anim(box, [{ transform: 'translateY(100%)' }, { transform: 'none' }], 220); return box; }
function closeSheet(now) { if (!open) return; const { box, end } = open; open = null; end?.(); if (now) { box.remove(); return; } anim(box, [{ transform: 'none' }, { transform: 'translateY(100%)' }], 160).onfinish = () => box.remove(); }

// ---- 部品 ----
const rarB = r => { const e = h('i.rar'); e.put = r => { txt(e, RAR[r]); const c = 'rar r' + r; if (e.className !== c) e.className = c; return e; }; return e.put(r); };
const line = (t, c = 'p', n = 27) => fit(h(c), t, n);
// 長い文を、句読点を目安に2行までに分ける
const para = (t, c = 'p', n = 27) => { if (em(t) <= n) return [line(t, c, n)]; let k = 0, best = 0, w = 0; for (const ch of t) { w += em(ch); k += ch.length; if (w > n) break; if ('。、」'.includes(ch) && w > n * .4) best = k; } return [line(t.slice(0, best || k - 1), c, n), line(t.slice(best || k - 1), c, n)]; };
const wrapFx = (d, n = 26) => { const o = []; let c = ''; for (const w of d.split('、')) { const q = c ? c + '、' + w : w; if (em(q) > n && c) { o.push(c); c = w; } else c = q; } if (c) o.push(c); return o.slice(0, 3).map(t => line(t)); };
const block = (t, ...k) => h('div.blk', {}, t ? h('h3', {}, t) : null, ...k.flat().filter(Boolean));
// 冒険者1人の紋章の札。5列に並べて使う
function cell(a, tap) {
  let sig = ''; const art = h('span.ca'), lv = h('em'), nm = h('b'), flag = icon('party', 'ic fl'), pin = icon('pin', 'ic pn'), up = h('i.up'), e = h('button.cell', { tap: () => tap(e.a) }, art, lv, nm, flag, pin, up);
  e.put = (a, o = {}) => { e.a = a; const s = a.id + '/' + a.job + '/' + a.rar; if (sig !== s) { sig = s; art.replaceChildren(emblem(a)); } txt(lv, 'Lv' + a.lv); fit(nm, a.name, 5.6); show2(flag, inParty(a.id)); show2(pin, a.lock); show2(up, canPromote(a)); cls(e, 'on', !!o.on); cls(e, 'dim', !!o.dim); e.setAttribute('aria-label', a.name); return e; }; return e;
}
const show2 = (e, on) => { const v = on ? '' : 'none'; if (e.style.display !== v) e.style.display = v; };
// 冒険者の大きな札。属性の色の面に紋章と名前を置く
const xpBar = a => { const f = h('i'); setX(f, a.lv >= MAX_LV ? 1 : a.xp / xpNeed(a.lv)); return h('div.xp', {}, h('div', {}, f), h('span', {}, a.lv >= MAX_LV ? 'MAX' : `次のLvまで${num(xpNeed(a.lv) - a.xp)}`)); };
const poster = (a, o = {}) => h('div.post.e' + '炎水風光闇無'.indexOf(a.el) + (o.slim ? '.slim' : ''), {}, h('div.pe', {}, emblem(a)), h('div.pt', {}, h('div.p1', {}, rarB(a.rar), fit(h('span'), a.u >= 0 ? U_TITLE[a.u] : ['下級職', '上級職', '最上級職'][JOBS[a.job].tier], 8), a.lock ? icon('pin', 'ic pn') : null), fit(h('div.p2'), a.name, 5.3), h('div.p3', {}, fit(h('b'), JOBS[a.job].name, 6), h('span', {}, 'Lv' + a.lv), icon(a.el)), o.slim ? null : xpBar(a)), h('div.pp', {}, h('i', {}, '戦力'), h('b', {}, power(a))));
const sgn = n => (n > 0 ? '+' : '') + n;
const statGrid = (a, was, team) => { const s = stats(a, team), f = (n, i) => i === 1 ? n + '%' : String(n), v = [...s.st.map(f), s.crt + '%', s.crd + '%'], o = was ? [...was.st.map(f), was.crt + '%', was.crd + '%'] : v; return h('div.sg', {}, [...STATS, 'CRT', 'CRT.D'].map((k, i) => { const d = parseFloat(v[i]) - parseFloat(o[i]); return h('span' + (d > 0 ? '.up' : d < 0 ? '.dn2' : ''), {}, h('i', {}, k), h('b', {}, v[i]), was?.diff && d ? h('em', {}, sgn(Math.round(d))) : null); })); };
const head = (t, sub) => h('div.hd', {}, fit(h('h1'), t, 9), sub ? fit(h('span'), sub, 13) : null);

// ---- 並び順 ----
const SORT = [['戦力順', (a, b) => power(b) - power(a)], ['レア順', (a, b) => b.rar - a.rar || power(b) - power(a)], ['Lv順', (a, b) => b.lv - a.lv], ['職業順', (a, b) => JOBS[a.job].line - JOBS[b.job].line || b.job - a.job], ['属性順', (a, b) => '炎水風光闇無'.indexOf(a.el) - '炎水風光闇無'.indexOf(b.el)], ['新しい順', (a, b) => b.id - a.id]]; let so = 0;
const nextSort = () => { so = (so + 1) % SORT.length; }, sortName = () => SORT[so][0], sortAdv = l => { const p = new Map(l.map(a => [a, inParty(a.id) ? 1 : 0])); return l.slice().sort((a, b) => p.get(b) - p.get(a) || SORT[so][1](a, b) || a.id - b.id); }; // 編成中の者がいつも先頭
// ---- 土地の送り。裏が開いたら表と裏の札が付く ----
const lastR = () => zr(Math.min(ZONES - 1, G.top));
function stepper(get, set) {
  const n = h('b.rn'), mv = d => { const v = get() + d; if (v < 0 || v > lastR()) return; set(v, d); }, p = h('button.step', { tap: () => mv(-1), 'aria-label': '前の土地' }, icon('prev')), q = h('button.step', { tap: () => mv(1), 'aria-label': '次の土地' }, icon('next')), half = seg(['表', '裏'], () => get() < 12 ? 0 : 1, i => { const v = get(), t = Math.min(lastR(), v % 12 + i * 12); if (t !== v) set(t, i ? 1 : -1); }), e = h('div.stepw', {}, half, h('div.stepper', {}, p, n, q));
  e.sync = () => { const r = get(); show(half, G.top >= FRONT); half.sync(); fit(n, WORLD[r].n, 9); cls(p, 'off', r <= 0); cls(q, 'off', r >= lastR()); }; return e;
}
return { ui, shell, register, go, sync, each, miniSync, sheet, closeSheet, setX, rarB, line, para, wrapFx, block, cell, poster, statGrid, head, sgn, nextSort, sortName, sortAdv, lastR, stepper };
});
