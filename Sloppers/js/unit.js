// 味方と敵の1人ぶんの表示と、記録の欄。値が変わった所だけ触る。
SL('unit', ['kit', 'art', 'rules'], ({ h, txt, cls, fit, num, anim, icon, em }, { setIcon }, { ROLES, WEAK }) => {
const MK = { 毒: ['毒', 'a'], 炎上: ['燃', 'a'], 麻痺: ['痺', 'a'], 凍結: ['凍', 'a'], 眠り: ['眠', 'a'], 沈黙: ['黙', 'a'], 暗闇: ['盲', 'a'], 呪い: ['呪', 'a'], 再: ['再', 'g'], 挑: ['挑', 'g'], 反: ['反', 'g'], 祓: ['祓', 'g'], 盾: ['壁', 'g'], 殻: ['殻', 'g'], 霧: ['霧', 'g'], 溜: ['溜', 'a'], 怒: ['怒', 'a'] };
const ST = { atk: '攻', def: '防', int: '知', res: '抗', spd: '速' };
const markOf = k => MK[k] || (k.endsWith('+') ? [ST[k.slice(0, -1)], 'u'] : [ST[k.slice(0, -1)], 'd']);
const show = (e, on) => { const v = on ? '' : 'none'; if (e.style.display !== v) e.style.display = v; };
function unitRow(foe) {
  const ic = icon('無'), name = h('span.un'), fill = h('i.fill'), trail = h('i.trail'), wall = h('i.wall'), spf = h('i.fill'), hv = h('span.hv'), sv = h('span.sv'), wk = h('span.wk'), marks = Array.from({ length: 6 }, () => h('b.mk')), mbox = h('span.ms', {}, marks), pop = h('span.pop');
  const e = h('div.unit.' + (foe ? 'foe' : 'ally'), {}, ic, name, h('span.hp', {}, trail, fill, wall), hv, mbox, foe ? wk : h('span.sp', {}, spf), sv, pop); let mv = '', low = -1, dead = null, pa = null;
  e.put = (u, jump) => {
    show(e, !!u); if (!u) return; fit(name, u.name, foe ? (u.boss ? 8.4 : 7.6) : 6.4); cls(e, 'boss', u.boss); if (foe) { txt(sv, u.boss ? 'ボス' : u.rare ? '珍しい' : ROLES[u.rl]); }
    if (jump) e.classList.add('jump'); e.set(u); if (jump) { void e.offsetWidth; e.classList.remove('jump'); }
  };
  e.set = u => {
    setIcon(ic, u.el); if (foe) txt(wk, WEAK[u.el] ? '弱点は' + WEAK[u.el] : '弱点なし');
    const r = Math.max(0, u.hp / u.mh), t = `scaleX(${r.toFixed(4)})`; if (fill._r !== t) { fill._r = t; fill.style.transform = t; trail.style.transform = t; }
    const w = `scaleX(${Math.min(1, u.sh / u.mh).toFixed(3)})`; if (wall._r !== w) { wall._r = w; wall.style.transform = w; }
    txt(hv, foe ? num(u.hp) : `${u.hp}/${u.mh}`); if (!foe) { txt(sv, `${u.sp}/${u.ms}`); const s = `scaleX(${(u.sp / Math.max(1, u.ms)).toFixed(3)})`; if (spf._r !== s) { spf._r = s; spf.style.transform = s; } }
    const l = r <= 0 ? 0 : r < .3 ? 1 : 2; if (l !== low) { low = l; cls(e, 'weak', l === 1); } const d = u.hp <= 0; if (d !== dead) { dead = d; cls(e, 'dead', d); }
    const m = (u.sh > 0 ? '盾,' : '') + u.mk; if (m !== mv) { mv = m; const ks = m.split(',').filter(Boolean), n = marks.length; marks.forEach((b, i) => { const over = i === n - 1 && ks.length > n, k = ks[i]; if (!k) { if (b.className !== 'mk') b.className = 'mk'; txt(b, ''); return; } const [t, c] = over ? ['他', 'g'] : markOf(k); txt(b, t); const cn = 'mk ' + c; if (b.className !== cn) b.className = cn; }); }
  };
  e.hit = (v, k) => { txt(pop, k === 'h' ? '+' + v : v); pop.className = 'pop ' + k; pa?.cancel(); pa = anim(pop, [{ transform: 'translateY(35%)', opacity: 0 }, { transform: 'translateY(-10%)', opacity: 1, offset: .18 }, { transform: 'translateY(-14%)', opacity: 1, offset: .7 }, { transform: 'translateY(-45%)', opacity: 0 }], 900); };
  e.act = on => cls(e, 'act', on); return e;
}
// 記録の欄。画面に入る数の行を使い回す。名前・行動・相手・数値の位置はどの行でも同じ
function logBox() {
  const inner = h('div.log-in'), box = h('div.log', {}, inner); let rows = [], n = 0, W = 27;
  const make = () => { const p = h('p', {}, h('span'), h('span'), h('span'), h('span.nb', {}, h('i'), h('i'), h('b'))); p.c = [...p.children]; p.g = [...p.c[3].children]; return p; };
  const put = (p, l) => {
    const [a, b, c, d] = p.c, t = !l ? 'n' : l.two ? '2' : l.h ? 'h' : l.x != null ? 'x' : 'm'; show(a, l); show(b, l && (t !== '2' || l.two[1])); show(c, t === 'm'); show(d, t === 'm'); const cn = l ? `t-${t} k-${l.k}` : ''; if (p.className !== cn) p.className = cn; if (!l) return;
    if (t === '2') { l.two.forEach((q, i) => fit(p.c[i], `${q.w}　${q.n}${q.g.length ? '（' + q.g.join('') + '）' : ''}`, (W - 7) / 2)); a.className = b.className = ''; return; }
    if (t === 'h') { fit(a, l.h, 7); fit(b, l.x, W - em(l.h) - 1.8); a.className = b.className = ''; return; }
    fit(a, l.w, 5.9); a.className = 'w' + l.ws; b.className = ''; if (t === 'x') { fit(b, l.x, W - 6.6); return; }
    fit(b, l.a, 6.1); fit(c, l.t, W - 19.4); c.className = 'w' + l.ts; for (let i = 0; i < 2; i++) { const g = l.g[i]; show(p.g[i], g); if (g) { txt(p.g[i], g); p.g[i].className = 'g' + g; } } fit(p.g[2], l.n, 4);
  };
  box.layout = () => { const f = parseFloat(getComputedStyle(inner).fontSize), k = Math.max(2, Math.floor(box.clientHeight / (parseFloat(getComputedStyle(inner).lineHeight) || 20))), w = box.clientWidth / f; if (k === n && Math.abs(w - W) < .3) return false; n = k; W = w; inner.replaceChildren(...(rows = Array.from({ length: n }, make))); return true; };
  Object.defineProperty(box, 'n', { get: () => n });
  box.fill = l => rows.forEach((p, i) => put(p, l[i - (n - l.length)])); // 下づめで出す
  box.add = ls => { for (const x of ls.slice(-n)) { const p = rows.shift(); if (!p) return; put(p, x); inner.append(p); rows.push(p); anim(p, [{ transform: 'translateY(40%)', opacity: 0 }, { transform: 'none', opacity: 1 }], 140); } };
  return box;
}
return { markOf, unitRow, logBox };
});
