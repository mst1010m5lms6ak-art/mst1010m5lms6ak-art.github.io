// 画面の切り替え、境目の帯、下の札、冒険者一覧の共通部分。
import { h, txt, cls, show, fit, num, seg, icon, anim, bindNotice, bindDialog } from './kit.js';
import { setIcon } from './art.js';
import { JOBS, power, WORLD, ZONES, FRONT, zr } from './rules.js';
import { G, partyOf } from './state.js';
import { canPromote } from './acts.js';
import { se } from './audio.js';

export const ui = { cur: '', region: r => { if (ui._r === r) return; ui._r = r; const c = WORLD[r].c, s = document.documentElement.style; s.setProperty('--r0', c[0]); s.setProperty('--r1', c[1]); s.setProperty('--r2', c[2]); } };
const S = {}; const TAB = [['field', '戦況'], ['roster', '名簿'], ['hire', '雇用'], ['craft', '製造'], ['book', '図鑑'], ['gear', '設定']]; const HOME = { dest: 'field', form: 'field', member: 'roster' };
const topBox = h('div.top'), lowBox = h('div.low'), note = h('div.note', {}, h('span')), gold = h('b.gold'), goldW = h('span.gold-w', {}, icon('coin'), gold, h('em', {}, '銭')), band = h('div.band', {}, h('div.note-w', {}, note), goldW), tabs = TAB.map(([k, t]) => { const e = h('button.tab', { tap: () => go(k), 'aria-label': t }, icon(k), h('span', {}, t), h('i.dot')); e.k = k; return e; }), tabMark = h('i.tabmark'), nav = h('nav.nav', {}, tabMark, tabs);
export const shell = h('div.shell', {}, topBox, band, lowBox, nav);
bindNotice(note); bindDialog(lowBox);
export function register(k, s) { S[k] = s; s.top.hidden = s.low.hidden = true; topBox.append(s.top); lowBox.append(s.low); }
const depth = k => HOME[k] ? 1 : 0, order = k => TAB.findIndex(t => t[0] === (HOME[k] || k));
export function go(k, arg) {
  const from = ui.cur; if (from === k && !arg) { S[k].again?.(); return; } if (from) { const o = S[from]; o._st = [...o.low.querySelectorAll('.list')].map(e => e.scrollTop); o.leave?.(); o.top.hidden = o.low.hidden = true; }
  ui.cur = k; const s = S[k]; s.top.hidden = s.low.hidden = false; s.enter(arg); if (s._st && !arg) [...s.low.querySelectorAll('.list')].forEach((e, i) => { e.scrollTop = s._st[i] || 0; });
  const i = order(k); tabs.forEach((t, j) => cls(t, 'on', j === i)); tabMark.style.transform = `translateX(${i * 100}%)`;
  if (from) { const dx = depth(k) !== depth(from) ? (depth(k) > depth(from) ? 28 : -28) : order(k) > order(from) ? 28 : -28; anim(s.low, [{ transform: `translate3d(${dx}px,0,0)`, opacity: 0 }, { transform: 'none', opacity: 1 }], 190); anim(s.top, [{ transform: 'translate3d(0,-10px,0)', opacity: 0 }, { transform: 'none', opacity: 1 }], 220); }
  sync();
}
let gv = -1; export function sync() { if (gv !== G.gold) { gv = G.gold; txt(gold, num(G.gold)); } cls(tabs[1], 'has', G.adv.some(canPromote)); cls(tabs[2], 'has', G.cand.some(c => c.u >= 0)); cls(tabs[0], 'has', ui.cur !== 'field' && G.parties.some(p => p.res && !p.run)); }
export const each = (m, ...a) => { S[ui.cur]?.[m]?.(...a); sync(); };
export const screen = k => S[k];

// ---- 冒険者の並び ----
const SORT = [['強さ順', (a, b) => power(b) - power(a)], ['Lv順', (a, b) => b.lv - a.lv], ['職業順', (a, b) => JOBS[a.job].line - JOBS[b.job].line || b.job - a.job], ['属性順', (a, b) => '炎水風光闇無'.indexOf(a.el) - '炎水風光闇無'.indexOf(b.el)], ['部隊順', (a, b) => (partyOf(a.id) + 5) % 5 - (partyOf(b.id) + 5) % 5]]; let so = 0;
export const nextSort = () => { so = (so + 1) % SORT.length; }; export const sortName = () => SORT[so][0]; export const sortAdv = l => l.slice().sort((a, b) => b.lock - a.lock || SORT[so][1](a, b) || a.id - b.id); // 印を付けた者がいつも上
export function advRow(a, tap) {
  const ic = icon(a.el), n = h('b'), j = h('span'), lv = h('em'), p = h('span.pw'), tag = h('span.tg'), pin = icon('pin', 'ic pin'), e = h('button.arow', { tap }, ic, n, j, lv, p, tag, pin);
  e.put = (a, t, alert) => { setIcon(ic, a.el); pin.style.display = a.lock ? '' : 'none'; fit(n, a.name, 5.8); fit(j, JOBS[a.job].name, 5); txt(lv, 'Lv' + a.lv); txt(p, power(a)); fit(tag, t || '', 4.2); cls(tag, 'al', !!alert); }; return e;
}
// ---- 地域の送り。裏が開いたら表と裏の札が付く ----
export const lastR = () => zr(Math.min(ZONES - 1, G.top));
export function stepper(get, set) {
  const n = h('b.rn'), p = h('button.step', { tap: () => mv(-1), 'aria-label': '前の地域' }, icon('prev')), q = h('button.step', { tap: () => mv(1), 'aria-label': '次の地域' }, icon('next')), half = seg(['表', '裏'], () => get() < 12 ? 0 : 1, i => { const v = get(), t = Math.min(lastR(), v % 12 + i * 12); if (t !== v) set(t, i ? 1 : -1); }), e = h('div.stepw', {}, half, h('div.stepper', {}, p, n, q));
  const mv = d => { const v = get() + d; if (v < 0 || v > lastR()) return; set(v, d); };
  e.sync = () => { const r = get(); show(half, G.top >= FRONT); half.sync(); fit(n, `${r % 12 + 1}　${WORLD[r].n}`, 10); cls(p, 'off', r <= 0); cls(q, 'off', r >= lastR()); }; return e;
}
