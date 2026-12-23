'use strict';
/* ===== 出撃先を選ぶ画面と交換所 ===== */
(() => {
  const S = SLP, { h, s, icon, G, num, fit, crest } = S, UI = S.UI, put = (e, ...k) => S.add(e, k), { btn, seg, cn } = UI;
  const TABS = [['main', '本編'], ['ev', '催し'], ['ar', '闘技場'], ['dr', '鍛錬場'], ['rd', 'レイド'], ['wb', 'WB'], ['shop', '交換所']];
  const sel = { tab: 'main', main: null, ev: { id: 'coin', i: 0 }, dr: { id: 'el-fire', i: 0, grp: '属性' }, rd: { id: 'r1', i: 0 }, wb: { id: 'w1' }, ar: { n: 100 }, shop: { tk: 'coin' } };
  const EV_IC = { coin: 'coin', steel: 'steel', exp: 'up', stone: 'stone', book: 'tip', feast: 'tk' };
  const cur = () => { const k = sel.tab, x = sel[k]; return k === 'shop' ? null : k === 'ar' ? { m: 'ar', n: x.n } : k === 'wb' ? { m: 'wb', id: x.id } : k === 'main' ? { m: 'main', t: x.t, l: x.l, z: x.z } : { m: k, id: x.id, i: x.i }; };
  const front = () => S.mainAt(Math.min(479, G.d.prog.main)), top = (k, id) => Math.min(9, G.d.prog[k][id] || 0);
  const take = q => { if (!q) return; sel.tab = q.m; sel[q.m] = q.m === 'dr' ? { ...q, grp: S.DRILLS.find(x => x.id === q.id).group } : { ...q }; };
  const open = q => { if (!sel.main) { const l = G.d.last; sel.main = l && l.m === 'main' ? { ...l } : front(); for (const [k, L] of [['ev', S.EVENTS], ['rd', S.RAIDS]]) sel[k].i = top(k, sel[k].id); sel.dr.i = top('dr', sel.dr.id); sel.ar.n = Math.max(1, G.d.prog.arena); } if (q && q.m) take(q); };
  const pickQ = q => { take(q); UI.draw(); };

  /* 敵の紋章を重複なしで並べる */
  const foesOf = d => { const m = new Map(); for (const w of d.waves()) for (const f of w) m.set(f.id, f); return [...m.values()].sort((a, b) => b.rank - a.rank).slice(0, 6); };
  const foeRow = L => h('div.foes', null, L.map(f => h('div.f', null, crest(f), S.elIcon(f.el))));
  const lvText = d => { const a = Math.round(S.pLv()), k = a / d.L; return h('div.lvs', null, h('span', null, '推奨 ', h('b.n', null, 'Lv' + d.L)), h('span', null, '平均 ', h('b.n.' + (k >= 0.95 ? 'ok' : k >= 0.8 ? 'warn' : 'ng'), null, 'Lv' + a))); };
  const gears = set => [0, 1, 2].map(i => S.gearIcon(set, i, 0));
  const card = (q, d) => {
    const drops = q.m === 'main' ? gears('s' + q.l) : q.m === 'rd' ? [icon('core'), ...gears(q.id)] : q.m === 'wb' ? [icon('tk'), ...gears('x4')] : q.m === 'ev' ? [icon(EV_IC[q.id])] : q.m === 'dr' ? [icon('shard'), icon('tk')] : [icon('tk')];
    const note = q.m === 'ev' ? d.ev.rule : q.m === 'dr' ? d.rule + '　条件に合う冒険者の欠片' : q.m === 'wb' ? 'HPは尽きない。与えたダメージで報酬が増える' : q.m === 'rd' ? '専用武器を鍛える刻印鋼とレイド装備' : q.m === 'ar' ? '順位が上がるほど強い相手になる' : '';
    return h('div.card', null, h('div.line', null, d.el && S.elIcon(d.el), h('div.fit.big.grow', null, h('span', null, d.name + (d.sub ? '　' + d.sub : ''))), lvText(d)), note && fit(note, '.sub'), h('div.line', null, foeRow(foesOf(d)), h('div.drops', null, drops)));
  };
  const pinAt = (v, l) => { const g = UI.geo, [x, y] = S.mapPos(S.LANDS[l], g.w, g.h), off = g.top; return [x + 'px', (y - off) + 'px']; };
  let pin = null;
  const topView = v => {
    const q = cur(); if (sel.tab === 'shop') { shopTop(v); return; } const d = S.dest(q);
    if (sel.tab === 'main') {
      const lim = Math.floor((G.d.prog.main - q.t * 120) / 10); S.LANDS.forEach((L, i) => { if (i > lim) { const [x, y] = pinAt(v, i); put(v, h('div.lockp', { css: { left: x, top: y } }, icon('lock'))); } });
      const [x, y] = pinAt(v, q.l); const p = s('svg', { viewBox: '0 0 26 32', class: 'pin' }, s('path', { d: 'M13 30L3 16A12 12 0 1 1 23 16ZM13 6A5 5 0 1 0 13.1 6Z' })); p.style.left = pin ? pin[0] : x; p.style.top = pin ? pin[1] : y; put(v, p); if (pin) { p.getBoundingClientRect(); p.style.left = x; p.style.top = y; } pin = [x, y];
    }
    put(v, card(q, d));
  };
  const scene = () => { if (sel.tab === 'main') return 'map'; if (sel.tab === 'shop') return 'room'; return S.dest(cur()).scene; };

  /* ---------- 下側 ---------- */
  const LOOP = [[0, '1回'], [1, '同じ所'], [2, '先へ']];
  const loopSeg = () => seg(LOOP, G.d.opt.loop, v => { G.d.opt.loop = v; G.dirty(); UI.draw(); });
  /* 鍛錬場の条件に合う4人を選ぶ */
  const autoDrill = () => { const D = S.DRILLS.find(d => d.id === sel.dr.id), t = S.autoParty(D.ok); if (!t.length) { UI.toast('条件に合う仲間がいない', 'no'); return; } G.d.party[G.d.pi] = [0, 1, 2, 3].map(i => t[i] || null); G.dirty(); UI.draw(); UI.toast(`隊${G.d.pi + 1}を${t.length}人で組んだ`, 'ok'); };
  const foot = () => { const q = cur(), why = S.canGo(q), fix = q.m === 'dr' && why && S.dest(q).open; return h('div.foot', { css: { 'grid-template-columns': 'minmax(0,1.25fr) minmax(0,1fr)' } }, h('div', null, loopSeg()), fix ? btn('条件に合う編成', autoDrill, 's') : btn(why || '出撃', () => UI.fight(q), 'main s', { off: !!why, icon: why ? null : 'go' })); };
  /* 空いた高さに収まる分だけ出す行 */
  const teamRow = () => h('button.row', { tap: () => UI.go('form') }, h('b', null, '隊' + (G.d.pi + 1)), h('div.foes', null, S.party().filter(Boolean).map(id => h('div.f', null, crest(S.CMAP[id])))), h('span.grow.n', null, 'Lv' + Math.round(S.pLv())), h('span.sub', null, '編成'), icon('right'));
  const setRow = id => { const s = S.SMAP[id]; return h('div.row', null, S.gearIcon(id, 0, 0), h('div.grow', null, fit(`${s.name}セット　2点 ${S.sayPas(s.two, 'p').join('、')}`), fit(`3点 ${S.sayPas(s.three, 'p').join('、')}`, '.sub'))); };
  const zoneBtn = (n, o) => h('button.zone' + (o.sel ? '.sel' : ''), { tap: o.tap, disabled: !o.open, 'aria-label': n + '番' }, h('span.n', null, n), h('span.lv.n', null, 'Lv' + o.L), !o.open ? icon('lock') : o.done ? icon('check') : null, o.boss && icon('skull', 'bs'));
  const main = p => {
    const x = sel.main, d = G.d, lim = d.prog.main, L = S.LANDS[x.l], base = S.mainIdx(x.t, x.l, 0); const mv = l => { const b = S.mainIdx(x.t, l, 0); sel.main = { m: 'main', t: x.t, l, z: Math.max(0, Math.min(9, lim - b)) }; UI.draw(); }; const okL = l => l >= 0 && l < 12 && S.mainIdx(x.t, l, 0) <= lim;
    put(p, h('div.land', null, btn(null, () => mv(x.l - 1), '', { icon: 'left', off: !okL(x.l - 1), label: '前の土地' }), h('div.nm.fit.c', null, h('span', { css: { 'font-size': 'calc(var(--u)*15)', 'font-weight': '800' } }, L.name)), btn(null, () => mv(x.l + 1), '', { icon: 'right', off: !okL(x.l + 1), label: '次の土地' }),
      seg(S.TIERS.map((t, i) => [i, t, { off: i * 120 > lim }]), x.t, t => { const nl = Math.min(11, Math.max(0, Math.floor((lim - t * 120) / 10))), l = Math.min(x.l, nl); sel.main = { m: 'main', t, l, z: Math.max(0, Math.min(9, lim - S.mainIdx(t, l, 0))) }; UI.draw(); })),
      h('div.zones', null, Array.from({ length: 10 }, (_, z) => zoneBtn(z + 1, { L: S.stageLv(x.t, x.l, z), sel: z === x.z, open: base + z <= lim, done: base + z < lim, boss: z === 9, tap: () => { x.z = z; UI.draw(); } }))), h('div.extra', null, teamRow(), setRow('s' + x.l)), foot());
  };
  const stepper = (label, sub, a, b) => h('div.step', null, btn(null, a, 's', { icon: 'left', off: !a, label: '前' }), h('div', null, h('b.n', { css: { 'font-size': 'calc(var(--u)*17)' } }, label), h('span.sub', null, '　' + sub)), btn(null, b, 's', { icon: 'right', off: !b, label: '次' }));
  const steps = (k, lvOf) => { const x = sel[k], n = top(k, x.id), mv = i => () => { x.i = i; UI.draw(); }; return stepper(`${x.i + 1}段`, `Lv${lvOf(x.i)}　${x.i < (G.d.prog[k][x.id] || 0) ? '突破済み' : '未突破'}`, x.i > 0 ? mv(x.i - 1) : null, x.i < n ? mv(x.i + 1) : null); };
  const chooser = (list, cls = 'g2') => h('div.sc.grid.' + cls, { 'data-sc': sel.tab + (sel[sel.tab].grp || '') }, list.map(o => h('button.pick' + (o.sel ? '.sel' : ''), { tap: o.tap }, o.ic, h('div.grow', null, fit(o.name), o.sub && fit(o.sub, '.sub')))));
  const setId = (k, id) => () => { sel[k].id = id; sel[k].i = top(k, id); UI.draw(); };
  const body = {
    main, ev: p => put(p, chooser(S.EVENTS.map(e => ({ sel: e.id === sel.ev.id, tap: setId('ev', e.id), ic: icon(EV_IC[e.id]), name: e.name, sub: e.get + 'が多い' }))), steps('ev', S.evLv), foot()),
    dr: p => { const grp = [...new Set(S.DRILLS.map(d => d.group))], x = sel.dr; put(p, h('div.bar', null, h('div.grow', null, seg(grp.map(g => [g, g]), x.grp, g => { const f = S.DRILLS.find(d => d.group === g); x.grp = g; x.id = f.id; x.i = top('dr', f.id); UI.draw(); }))), chooser(S.DRILLS.filter(d => d.group === x.grp).map(d => ({ sel: d.id === x.id, tap: setId('dr', d.id), ic: d.el ? S.elIcon(d.el) : null, name: d.name })), 'g3'), steps('dr', S.drLv), foot()); },
    rd: p => put(p, chooser(S.RAIDS.map(r => ({ sel: r.id === sel.rd.id, tap: setId('rd', r.id), ic: crest({ ...S.FOES[r.id], foe: 1 }), name: S.FOES[r.id].name, sub: S.SMAP[r.id].name + '装備' }))), steps('rd', S.rdLv), foot()),
    wb: p => put(p, h('div.sc', { 'data-sc': 'wb' }, S.WBS.map(w => { const t = G.d.prog.wb[w.id] || 0; return h('button.row' + (w.id === sel.wb.id ? '.sel' : ''), { tap: () => { sel.wb.id = w.id; UI.draw(); } }, h('div', { css: { width: 'calc(var(--u)*40)' } }, crest({ ...S.FOES[w.id], foe: 1 })), h('div.grow', null, fit(S.FOES[w.id].name), h('span.sub', null, t ? `最高の報酬段階 ${t}` : 'まだ挑んでいない')), S.elIcon(w.el)); }), h('p.note', null, '敵のLvは隊の平均に合わせて決まる。最高の段階を更新すると召喚石が増える。')), foot()),
    ar: p => {
      const n0 = Math.max(1, G.d.prog.arena), L = []; for (let n = Math.max(1, n0 - 1); n <= Math.min(100, n0 + 30); n++) L.push(n);
      put(p, h('div.sc', { 'data-sc': 'ar' }, L.map(n => { const a = S.arenaTeam(n), op = n >= G.d.prog.arena; return h('button.row' + (n === sel.ar.n ? '.sel' : ''), { disabled: !op, tap: () => { sel.ar.n = n; UI.draw(); } }, h('b.n', { css: { width: 'calc(var(--u)*44)', 'font-size': 'calc(var(--u)*15)' } }, n + '位'), h('div.grow', null, fit(a.name), h('span.sub.n', null, 'Lv' + a.L)), h('div.foes', null, a.team.map(c => h('div.f', null, crest(c)))), op ? n > G.d.prog.arena ? icon('check') : icon('go') : icon('lock')); })), foot());
    }
  };

  /* ---------- 交換所 ---------- */
  const TKS = ['coin', 'arena', 'drill', 'feast', 'wb'], FROM = { coin: 'どの戦いでも手に入る', arena: '闘技場で勝つと手に入る', drill: '鍛錬場で勝つと手に入る', feast: '催しの大鍋祭りで手に入る', wb: 'ワールドボスで手に入る' };
  const shopTop = v => { const k = sel.shop.tk; put(v, h('div.card', null, h('div.line', null, h('div.big.grow', null, S.TK[k]), h('b.n.big', null, num(S.purse(k)))), h('div.sub', null, FROM[k]), h('div.loot', null, cn('steel', G.d.steel), cn('core', G.d.core), h('span', null, icon('gear'), h('b.n', null, `${S.gearCount()}/${S.GEAR_MAX}`))))); };
  const bought = r => { UI.draw(); if (r.gear) { const g = r.gear.g; UI.toast(r.gear.scrap ? `${S.RAR[g.r]} ${S.SMAP[g.set].parts[g.s]}は鋼片${r.gear.scrap}になった` : `${S.RAR[g.r]} ${S.SMAP[g.set].parts[g.s]}を手に入れた`, 'drop'); } else if (r.tip) UI.toast(`心得「${r.tip.name}」を覚えた`, 'drop'); else UI.toast('交換した', 'ok'); };
  const pickHero = (ttl, f) => UI.sheet(ttl, b => put(b, h('div.sc.grid.g6', null, UI.heroes().map(c => UI.tile(c.id, { mark: '欠' + Math.min(999, S.inst(c.id).sh), tap: () => { UI.hide(); f(c.id); } })))));
  body.shop = p => {
    const k = sel.shop.tk, sp = S.spare(); put(p, h('div.bar', null, h('div.grow', null, seg(TKS.map(t => [t, S.TK[t]]), k, t => { sel.shop.tk = t; UI.draw(); }))), h('div.sc', { 'data-sc': 'shop' + k }, S.SHOP.filter(x => x.tk === k).map(it => { const c = it.cost(), left = it.left ? it.left() : 1; return h('div.row', null, it.icon[0] === 'gear' ? S.gearIcon(it.icon[1], it.icon[2], 0) : icon(it.icon[0]), h('div.grow', null, fit(it.name), it.icon[0] === 'gear' ? h('span.sub', null, 'R以上。Lvは本編の進み具合で決まる') : it.left ? h('span.sub', null, `残り ${left}`) : null), h('div.price', null, btn(left <= 0 ? '全部ある' : num(c), () => { const go = a => { const r = S.buy(it, a); if (r) bought(r); else UI.toast('足りない', 'no'); }; it.pickChar ? pickHero('欠片を選ぶ冒険者', go) : go(); }, 's', { off: S.purse(k) < c || left <= 0 }))); }),
      k === 'drill' && h('div.row', null, icon('shard'), h('div.grow', null, fit('余った欠片を鍛錬札にする'), h('span.sub', null, `超越を終えた冒険者の欠片 ${sp}`)), h('div.price', null, btn('まとめて', () => { const n = S.melt(); UI.draw(); UI.toast(`鍛錬札${n}になった`, 'ok'); }, 's', { off: !sp })))));
  };
  UI.scr.go = { title: () => sel.tab === 'main' ? 'ワールドマップ' : TABS.find(t => t[0] === sel.tab)[1], scene, open, top: topView, panel: p => { put(p, seg(TABS.map(t => [t[0], t[1], { cls: S.isOpen(t[0]) ? '' : '.shut' }]), sel.tab, t => { if (!S.isOpen(t)) { UI.toast(S.openAt(t), 'no'); return; } sel.tab = t; UI.draw(); }, 'tabs')); body[sel.tab](p); } };
  UI.foesOf = foesOf; UI.pickQ = pickQ; UI.pickHero = pickHero; UI.goSel = sel; UI.frontQ = front; UI.LOOP = LOOP;
})();
