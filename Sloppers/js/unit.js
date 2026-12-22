// 味方と敵の1人ぶんの表示と、記録の欄。値が変わった所だけ触る。
import { h, txt, cls, fit, num, anim, icon } from './kit.js';
import { setIcon } from './art.js';
import { ROLES, WEAK } from './rules.js';
const MK = { 毒: ['毒', 'a'], 炎上: ['燃', 'a'], 麻痺: ['痺', 'a'], 凍結: ['凍', 'a'], 眠り: ['眠', 'a'], 沈黙: ['黙', 'a'], 暗闇: ['盲', 'a'], 呪い: ['呪', 'a'], 再: ['再', 'g'], 挑: ['挑', 'g'], 反: ['反', 'g'], 祓: ['祓', 'g'], 盾: ['壁', 'g'] };
const ST = { atk: '攻', def: '防', int: '知', res: '抗', spd: '速' };
export const markOf = k => MK[k] || (k.endsWith('+') ? [ST[k.slice(0, -1)], 'u'] : [ST[k.slice(0, -1)], 'd']);
const show = (e, on) => { const v = on ? '' : 'none'; if (e.style.display !== v) e.style.display = v; };
export function unitRow(foe) {
  const ic = icon('無'), name = h('span.un'), fill = h('i.fill'), trail = h('i.trail'), wall = h('i.wall'), spf = h('i.fill'), hv = h('span.hv'), sv = h('span.sv'), wk = h('span.wk'), marks = Array.from({ length: 6 }, () => h('b.mk')), mbox = h('span.ms', {}, marks), pop = h('span.pop');
  const e = h('div.unit.' + (foe ? 'foe' : 'ally'), {}, ic, name, h('span.hp', {}, trail, fill, wall), hv, mbox, foe ? wk : h('span.sp', {}, spf), sv, pop); let mv = '', low = -1, dead = null, pa = null;
  e.put = (u, jump) => {
    show(e, !!u); if (!u) return; setIcon(ic, u.el); fit(name, u.name, foe ? (u.boss ? 9.5 : 7.8) : 6.2); cls(e, 'boss', u.boss); if (foe) { txt(wk, WEAK[u.el] ? '弱点は' + WEAK[u.el] : '弱点なし'); txt(sv, u.boss ? 'ボス' : ROLES[u.rl]); }
    if (jump) e.classList.add('jump'); e.set(u); if (jump) { void e.offsetWidth; e.classList.remove('jump'); }
  };
  e.set = u => {
    const r = Math.max(0, u.hp / u.mh), t = `scaleX(${r.toFixed(4)})`; if (fill._r !== t) { fill._r = t; fill.style.transform = t; trail.style.transform = t; }
    const w = `scaleX(${Math.min(1, u.sh / u.mh).toFixed(3)})`; if (wall._r !== w) { wall._r = w; wall.style.transform = w; }
    txt(hv, foe ? num(u.hp) : `${u.hp}/${u.mh}`); if (!foe) { txt(sv, `${u.sp}/${u.ms}`); const s = `scaleX(${(u.sp / Math.max(1, u.ms)).toFixed(3)})`; if (spf._r !== s) { spf._r = s; spf.style.transform = s; } }
    const l = r <= 0 ? 0 : r < .3 ? 1 : 2; if (l !== low) { low = l; cls(e, 'weak', l === 1); } const d = u.hp <= 0; if (d !== dead) { dead = d; cls(e, 'dead', d); }
    const m = (u.sh > 0 ? '盾,' : '') + u.mk; if (m !== mv) { mv = m; const ks = m.split(',').filter(Boolean), n = marks.length; marks.forEach((b, i) => { const over = i === n - 1 && ks.length > n, k = ks[i]; if (!k) { if (b.className !== 'mk') b.className = 'mk'; txt(b, ''); return; } const [t, c] = over ? ['他', 'g'] : markOf(k); txt(b, t); const cn = 'mk ' + c; if (b.className !== cn) b.className = cn; }); }
  };
  e.hit = (v, k) => { txt(pop, k === 'h' ? '+' + v : v); pop.className = 'pop ' + k; pa?.cancel(); pa = anim(pop, [{ transform: 'translateY(35%)', opacity: 0 }, { transform: 'translateY(-10%)', opacity: 1, offset: .18 }, { transform: 'translateY(-14%)', opacity: 1, offset: .7 }, { transform: 'translateY(-45%)', opacity: 0 }], 900); };
  e.act = on => cls(e, 'act', on); return e;
}
// 記録の行。画面に入る数の行を使い回し、必ず1行に収める
export function logBox() {
  const inner = h('div.log-in'), box = h('div.log', {}, inner); let rows = [], n = 0, max = 27;
  box.layout = () => { const lh = parseFloat(getComputedStyle(inner).lineHeight) || 18, k = Math.max(2, Math.floor(box.clientHeight / lh)); max = box.clientWidth / parseFloat(getComputedStyle(inner).fontSize) - .3; if (k !== n) { n = k; inner.replaceChildren(...(rows = Array.from({ length: n }, () => h('p')))); return true; } return false; };
  const put = (p, l) => { fit(p, l ? (l[1] === 'sub' ? '　' : '') + l[0] : '', max); const cn = l ? 'k-' + l[1] : ''; if (p.className !== cn) p.className = cn; };
  // 表示中の行数。end までの行を下づめで出す
  Object.defineProperty(box, 'n', { get: () => n }); box.fill = (ls, end = ls.length) => { const a = ls.slice(Math.max(0, end - n), end); rows.forEach((p, i) => put(p, a[i - (n - a.length)])); };
  box.add = ls => { const l = ls.slice(-n); for (const x of l) { const p = rows.shift(); if (!p) return; put(p, x); inner.append(p); rows.push(p); anim(p, [{ transform: 'translateX(.5rem)', opacity: 0 }, { transform: 'none', opacity: 1 }], 160); } };
  return box;
}
