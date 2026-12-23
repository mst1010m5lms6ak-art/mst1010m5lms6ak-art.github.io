// バトルの部品。敵の札、味方の札、CTの道、記録の欄。値が変わった所だけ触る。
SL('unit', ['kit', 'art', 'rules'], ({ h, txt, cls, fit, num, anim, icon, em }, { setIcon, emblem, seal }, { WEAK }) => {
const MK = { 毒: ['毒', 'a'], 炎上: ['燃', 'a'], 麻痺: ['痺', 'a'], 凍結: ['凍', 'a'], 眠り: ['眠', 'a'], 沈黙: ['黙', 'a'], 暗闇: ['盲', 'a'], 呪い: ['呪', 'a'], 再: ['再', 'g'], 挑: ['挑', 'g'], 反: ['反', 'g'], 祓: ['祓', 'g'], 盾: ['壁', 'g'], 殻: ['殻', 'g'], 霧: ['霧', 'g'], 溜: ['溜', 'a'], 怒: ['怒', 'a'] };
const ST = { atk: '攻', def: '防', int: '知', res: '抗', spd: '速' };
const markOf = k => MK[k] || (k.endsWith('+') ? [ST[k.slice(0, -1)], 'u'] : [ST[k.slice(0, -1)], 'd']);
const see = (e, on) => { const v = on ? '' : 'none'; if (e.style.display !== v) e.style.display = v; };
const sx = (e, v) => { const t = `scaleX(${v.toFixed(4)})`; if (e._r === t) return; e._r = t; e.style.transform = t; };
// 1人ぶんの札。foe なら刻印、味方なら紋章
function card(foe, tap) {
  const N = foe ? 5 : 4, art = h('span.ua'), cut = h('i.cut'), pop = h('span.pop'), name = h('b.un'), wk = h('span.wk', {}, h('i', {}, '弱点'), icon('無')), trail = h('i.trail'), fill = h('i.fill'), wall = h('i.wall'), hv = h('span.hv'), marks = Array.from({ length: N }, () => h('b.mk'));
  const e = h((tap ? 'button' : 'div') + '.uc.' + (foe ? 'foe' : 'ally'), tap ? { tap } : {}, h('span.uf', {}, art, cut), name, h('span.hp', {}, trail, fill, wall), foe ? h('span.uh', {}, hv, wk) : hv, h('span.ms', {}, marks), pop); let mv = null, low = -1, sig = '', pa = null, el = '';
  // who = 味方なら冒険者そのもの
  e.put = (u, who) => { see(e, !!u); if (!u) return; const s = foe ? u.name + u.el : who ? who.id + '/' + who.job + '/' + who.rar : ''; if (s !== sig) { sig = s; art.replaceChildren(foe ? seal({ ...u, role: u.rl }) : who ? emblem(who) : ''); } el = u.el; fit(name, u.name, foe ? (u.boss ? 10 : 7.4) : 5.6); cls(e, 'boss', u.boss); cls(e, 'rare', u.rare); e.classList.add('jump'); e.set(u); void e.offsetWidth; e.classList.remove('jump'); };
  e.set = u => {
    if (foe) { if (u.el !== el) { el = u.el; art.replaceChildren(seal({ ...u, role: u.rl })); } see(wk, !!WEAK[u.el]); if (WEAK[u.el]) setIcon(wk.lastChild, WEAK[u.el]); }
    const r = Math.max(0, u.hp / u.mh); sx(fill, r); sx(trail, r); sx(wall, Math.min(1, u.sh / u.mh)); txt(hv, num(u.hp)); const l = r <= 0 ? 0 : r < .3 ? 1 : 2; if (l !== low) { low = l; cls(e, 'weak', l === 1); cls(e, 'dead', l === 0); }
    const m = (u.sh > 0 ? '盾,' : '') + u.mk; if (m !== mv) { mv = m; const ks = m.split(',').filter(Boolean); marks.forEach((b, i) => { const over = i === N - 1 && ks.length > N, k = ks[i]; if (!k) { if (b.className !== 'mk') b.className = 'mk'; txt(b, ''); return; } const [t, c] = over ? ['他', 'g'] : markOf(k); txt(b, t); const cn = 'mk ' + c; if (b.className !== cn) b.className = cn; }); }
  };
  // 数字と斬り筋。c = 動いた者の属性の色
  e.hit = (v, k, c, crit) => { txt(pop, k === 'h' ? '+' + num(v) : num(v)); pop.className = 'pop ' + k + (crit ? ' cr' : ''); pa?.cancel(); pa = anim(pop, [{ transform: 'translateY(45%) scale(.7)', opacity: 0 }, { transform: 'translateY(-12%) scale(1.12)', opacity: 1, offset: .14 }, { transform: 'translateY(-18%) scale(1)', opacity: 1, offset: .72 }, { transform: 'translateY(-60%) scale(1)', opacity: 0 }], 950); if (k === 'd') { cut.style.background = c; anim(cut, [{ transform: 'rotate(-38deg) scaleX(0)', opacity: 1 }, { transform: 'rotate(-38deg) scaleX(1)', opacity: 1, offset: .45 }, { transform: 'rotate(-38deg) scaleX(1)', opacity: 0 }], 330); } };
  e.act = () => anim(art, [{ transform: 'none' }, { transform: `translateY(${foe ? 9 : -9}%) scale(1.12)`, offset: .25 }, { transform: `translateY(${foe ? 9 : -9}%) scale(1.12)`, offset: .6 }, { transform: 'none' }], 460); return e;
}
// CTの道。敵は線の上、味方は線の下を右へ進み、右端に着いた者から動く
function lane() {
  const run = h('div.ln-r'), end = h('i.ln-e'), box = h('div.lane', {}, h('i.ln-t'), end, run), chips = new Map(); let sig = '';
  box.put = (units, who) => { const s = units.map(u => u.i + u.name + u.el + (who(u.i)?.job ?? '')).join(); if (s === sig) return; sig = s; chips.clear(); run.replaceChildren(...units.map(u => { const a = who(u.i), e = h('span.chip.' + (u.i > 4 ? 'f' : 'a'), {}, h('span', {}, u.i > 4 ? seal({ ...u, role: u.rl }) : a ? emblem(a) : '')); chips.set(u.i, e); return e; })); };
  // 満タンまでの割合を、箱の幅に対する位置へ直す。at = もう過ぎた時間
  const px = v => `translate3d(${(v * 100).toFixed(2)}%,0,0)`;
  box.go = (i, f, c, ms, at = 0) => { const e = chips.get(i); if (!e) return; if (e._a) { e._a.cancel(); e._a = null; } if (e._c !== c) { e._c = c; e.style.transform = px(c); } if (ms - at > 40 && Math.abs(f - c) > .002) { e._a = anim(e, [{ transform: px(f) }, { transform: px(c) }], ms, { easing: 'linear' }); if (at) e._a.currentTime = at; } };
  box.live = (i, on) => { const e = chips.get(i); if (e) cls(e, 'gone', !on); };
  box.act = i => { const e = chips.get(i); if (!e) return; for (const c of chips.values()) cls(c, 'top', c === e); anim(e.firstChild, [{ transform: 'none' }, { transform: 'scale(1.45)', offset: .3 }, { transform: 'none' }], 420); anim(end, [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.9)', opacity: 0 }], 420); };
  return box;
}
// 記録の欄。画面に入る数の行を使い回す。名前・行動・相手・数値の位置はどの行でも同じ
const makeRow = () => { const p = h('p', {}, h('span'), h('span'), h('span'), h('span.nb', {}, h('i'), h('i'), h('b'))); p.c = [...p.children]; p.g = [...p.c[3].children]; return p; };
function putRow(p, l, W) {
  const [a, b, c, d] = p.c, t = !l ? 'n' : l.two ? '2' : l.h ? 'h' : l.x != null ? 'x' : 'm'; see(a, l); see(b, l && (t !== '2' || l.two[1])); see(c, t === 'm'); see(d, t === 'm'); const cn = l ? `t-${t} k-${l.k}` : ''; if (p.className !== cn) p.className = cn; if (!l) return;
  if (t === '2') { l.two.forEach((q, i) => fit(p.c[i], `${q.w}　${q.n}${q.g.length ? '（' + q.g.join('') + '）' : ''}`, (W - 7) / 2)); a.className = b.className = ''; return; }
  if (t === 'h') { fit(a, l.h, 7); fit(b, l.x, W - em(l.h) - 1.8); a.className = b.className = ''; return; }
  fit(a, l.w, 5.9); a.className = 'w' + l.ws; b.className = ''; if (t === 'x') { fit(b, l.x, W - 6.6); return; }
  fit(b, l.a, 6.1); fit(c, l.t, W - 19.4); c.className = 'w' + l.ts; for (let i = 0; i < 2; i++) { const g = l.g[i]; see(p.g[i], g); if (g) { txt(p.g[i], g); p.g[i].className = 'g' + g; } } fit(p.g[2], l.n, 4);
}
function logBox() {
  const inner = h('div.log-in'), box = h('div.log', {}, inner); let rows = [], n = 0, W = 27;
  box.layout = () => { const s = getComputedStyle(inner), k = Math.max(2, Math.floor(box.clientHeight / (parseFloat(s.lineHeight) || 20))), w = inner.clientWidth / parseFloat(s.fontSize); if (k === n && Math.abs(w - W) < .3) return false; n = k; W = w; inner.replaceChildren(...(rows = Array.from({ length: n }, makeRow))); return true; };
  box.fill = l => { const x = l.slice(-n); rows.forEach((p, i) => putRow(p, x[i - (n - x.length)], W)); }; // 下づめで出す
  box.add = ls => { for (const x of ls.slice(-n)) { const p = rows.shift(); if (!p) return; putRow(p, x, W); inner.append(p); rows.push(p); anim(p, [{ transform: 'translateY(40%)', opacity: 0 }, { transform: 'none', opacity: 1 }], 140); } };
  return box;
}
return { card, lane, logBox, makeRow, putRow };
});
