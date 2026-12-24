'use strict';
/* ===== 出撃。本編の地図、挑戦（イベント・闘技場・鍛錬場・レイド・ワールドボス）、交換 ===== */
(() => {
  const S = SLP, { h, icon, gl, G, num, fit, crest } = S, UI = S.UI, { put, btn, seg, cn, foot } = UI;
  const sel = { tab: 'main', ch: null, main: null, ev: { id: 'coin', i: 0 }, dr: { id: 'el-fire', i: 0, grp: '属性' }, rd: { id: 'r1', i: 0 }, wb: { id: 'w1' }, ar: { g: 1, list: [], n: 0 }, sub: 'go' };
  const CH = [['ev', 'イベント', '専用の通貨と限定冒険者', 'forge'], ['ar', '闘技場', '相手を探して対戦', 'arena'], ['dr', '鍛錬場', '欠片集め', 'sakura'], ['rd', 'レイド', '刻印鋼とレイド装備', 'park'], ['wb', 'ワールドボス', 'ダメージ量で報酬', 'orbit']];
  const foeO = id => ({ ...S.FOES[id], id, foe: 1 }), front = () => S.mainAt(Math.min(479, G.d.prog.main)), top = (k, id) => Math.min(9, G.d.prog[k][id] || 0);
  const key = () => sel.tab === 'main' ? 'main' : sel.ch;
  const cur = () => { const k = key(), x = sel[k]; return !k ? null : k === 'ar' ? x.list[x.n] || null : k === 'wb' ? { m: 'wb', id: x.id } : k === 'main' ? { ...x } : { m: k, id: x.id, i: x.i }; };
  const take = q => { sel.tab = q.m === 'main' ? 'main' : 'ch'; sel.sub = 'go'; if (q.m === 'main') { sel.main = { ...q }; return; } sel.ch = q.m; if (q.m === 'ar') { sel.ar.g = q.g; if (!sel.ar.list.some(x => x.s === q.s && x.k === q.k)) sel.ar.list = []; } else if (q.m === 'dr') sel.dr = { ...q, grp: S.DRILLS.find(x => x.id === q.id).group }; else sel[q.m] = { ...q }; };
  const open = q => { if (!sel.main) { const l = G.d.last; sel.main = l && l.m === 'main' ? { ...l } : front(); for (const [k, L] of [['ev', S.EVENTS], ['rd', S.RAIDS]]) sel[k].i = top(k, sel[k].id); sel.dr.i = top('dr', sel.dr.id); } if (q && q.m) take(q); };

  /* ---------- 部品 ---------- */
  const foesOf = d => { const m = new Map(); for (const w of d.waves()) for (const f of w) m.set(f.id, f); return [...m.values()].sort((a, b) => b.rank - a.rank); };
  /* 出てくる敵の詳細 */
  const foeSheet = d => UI.sheet('敵', b => put(b, h('div.sc', null, foesOf(d).map(f => { const w = Object.keys(S.BEATS).find(k => S.BEATS[k] === f.el), o = S.FOES[f.id], t = f.type; return h('div.sk', null, h('div.line', null, crest(f), h('div.grow', null, h('div.line', null, h('b.nm', null, f.name), f.rank >= 2 && h('span.tg.ul', null, 'BOSS')), h('div.line.sub', null, S.elIcon(f.el), UI.ig('r:' + f.race, S.RACE[f.race]), UI.ig('c:' + f.cls, S.CLS[f.cls][0]), w && ['弱点', S.elIcon(w)]))), f.sk.map((k, i) => h('p', null, h('b', null, k.name + '　'), S.saySkill(o.sk[i][2], t).join('、')))); }))));
  const crs = L => h('div.crs', null, L.map(f => crest(f))), gears = (set, n = 3) => [0, 1, 2].slice(0, n).map(i => S.gearIcon(set, i, 0));
  const lvLine = (d, b) => { const a = Math.round(S.pLv()), k = a / d.L; return h('div.line', null, h('span', null, '推奨 ', h('b.n', null, 'Lv' + d.L)), h('span.grow', null, '平均 ', h('b.n' + (k >= .95 ? '.grn' : k < .8 ? '.red' : ''), null, 'Lv' + a)), b != null && h('span', null, '特効 ', h('b.n' + (b ? '.grn' : ''), null, `+${b}%`))); };
  const foeLine = (d, drops) => h('div.line', null, h('button.grow.line', { tap: () => foeSheet(d), 'aria-label': '敵の詳細' }, crs(foesOf(d).slice(0, 5)), gl('right')), h('div.crs', null, drops));
  /* 特効の印を付ける相手 */
  const hot = c => { const e = key() === 'ev' && S.EVENTS.find(v => v.id === sel.ev.id); return e && (c.el === e.bo[0] || c.race === e.bo[1] || c.ev === e.id); };
  const teamRow = () => h('button.row.tm', { tap: () => UI.go('form') }, h('b', null, '隊' + (G.d.pi + 1)), h('div.crs.grow', null, S.party().filter(Boolean).map(id => hot(S.CMAP[id]) ? h('span.f', null, crest(S.CMAP[id]), h('span.mb.up', { 'aria-label': '特効' }, gl('inc'))) : crest(S.CMAP[id]))), h('span.sub.n.ig', null, S.mini('f:pow'), '強さ ' + num(S.party().filter(Boolean).reduce((a, id) => a + S.unit(id).pow, 0))), gl('right'));
  /* 10段の並び。本編のステージと同じ見た目 */
  const steps = (n, o) => h('div.st', null, Array.from({ length: 10 }, (_, i) => h('button' + (i === n ? '.sel' : '') + (o.done(i) ? '.dn' : o.open(i) ? '.nx' : ''), { disabled: !o.open(i), tap: () => o.pick(i), 'aria-label': `${i + 1}番` }, h('i.n', null, i === 9 && o.boss ? gl('skull') : i + 1))));
  const loop = () => seg(UI.LOOP, G.d.opt.loop, v => { G.d.opt.loop = v; G.dirty(); });
  const autoDrill = () => { const D = S.DRILLS.find(d => d.id === sel.dr.id), t = S.autoParty(D.ok); if (!t.length) { UI.toast('条件に合う仲間がいません', 'no'); return; } G.d.party[G.d.pi] = [0, 1, 2, 3].map(i => t[i] || null); G.dirty(); UI.draw(); UI.toast(`隊${G.d.pi + 1}を編成しました`, 'ok'); };
  const goFoot = () => { const q = cur(); if (!q) return null; const why = S.canGo(q), fix = q.m === 'dr' && why && S.dest(q).open; return foot([1.35, 1], loop(), fix ? btn('条件に合う編成', autoDrill, 'main') : btn(why || '出撃', () => UI.fight(q), 'main', { off: !!why })); };

  /* ---------- 本編 ---------- */
  const mini = new Map(), landPic = i => { let c = mini.get(i); if (!c) { c = S.mkc(70, 68); c.getContext('2d').drawImage(S.map.LM[i], 0, 0); mini.set(i, c); } return S.dom(c, ''); };
  const main = p => {
    const x = sel.main, lim = G.d.prog.main, base = S.mainIdx(x.t, x.l, 0), d = S.dest(cur()), to = (t, l) => { const n = Math.min(l, Math.max(0, Math.floor((lim - t * 120) / 10))); sel.main = { m: 'main', t, l: Math.min(11, n), z: Math.max(0, Math.min(9, lim - S.mainIdx(t, Math.min(11, n), 0))) }; UI.draw(); };
    put(p, h('div.strip.lands', { 'data-sc': 'lands' }, S.LANDS.map((L, i) => h('button' + (i === x.l ? '.sel' : ''), { disabled: S.mainIdx(x.t, i, 0) > lim, tap: () => to(x.t, i) }, landPic(i), h('span.fit.c', { css: { width: '94%' } }, h('span', null, L.name))))),
      steps(x.z, { boss: 1, done: i => base + i < lim, open: i => base + i <= lim, pick: i => { x.z = i; UI.draw(); } }),
      h('div.inf', null, lvLine(d), foeLine(d, gears('s' + x.l)), h('div.hr.line', null, d.done ? h('span.line', null, S.mini('win'), h('b', null, 'クリア済み')) : [h('span.line', null, S.mini('first'), h('b', null, '初クリア')), h('span.cn', null, icon('stone'), h('b.n', null, x.z === 9 ? 30 : 10))])), teamRow(), goFoot());
  };
  /* 難度は押すたびに次へ。開いていない所は飛ばし、最後まで行くと NORMAL に戻る */
  const tier = () => {
    const x = sel.main, lim = G.d.prog.main, on = i => i * 120 <= lim, n = S.TIERS.length;
    const go = () => { let i = (x.t + 1) % n; while (!on(i)) i = (i + 1) % n; if (i === x.t) { UI.toast(`${S.TIERS[1]}は${S.TIERS[0]}の${S.LANDS[11].name}10をクリアすると開放`, 'no'); return; } const l = Math.min(x.l, 11, Math.max(0, Math.floor((lim - i * 120) / 10))); sel.main = { m: 'main', t: i, l, z: Math.max(0, Math.min(9, lim - S.mainIdx(i, l, 0))) }; UI.draw(); };
    return h('button.tier.t' + x.t, { tap: go, 'aria-label': `難度 ${S.TIERS[x.t]}。押すと次の難度` }, S.icon('d:' + x.t), h('b', null, S.TIERS[x.t]), h('span.pips', null, S.TIERS.map((_, i) => h('i' + (i === x.t ? '.sel' : on(i) ? '.op' : '')))));
  };

  /* ---------- 挑戦の入口。その場所の景色をそのまま敷く ---------- */
  const pics = new Map(); let seq = 0;
  const pic = (k, scene, w, hh, foes) => { const q = [k, w, hh].join(); let c = pics.get(q); if (c) return c; const t = S.mkc(w, 240), x = t.getContext('2d'); S.scene.draw(x, 1, w, 240, scene, 60, 3); S.scene.fore(x, 1, w, 240, scene, 60, 3); c = S.mkc(w, hh); const g = c.getContext('2d'); g.drawImage(t, 0, -Math.round(144 - hh)); foes.forEach(([o, n, a]) => { if (S.SPR.has(o.id)) { g.drawImage(S.SPR.at(o.id, 'idle', 0), Math.round(w * a) - S.SPR.OX, Math.max(hh - 4 - S.SPR.OY, 5 - (S.SPR.OY - 48))); return; } const im = S.art(o, n); g.drawImage(im, Math.round(w * a - n / 2), Math.round((hh - n) / 2)); }); if (pics.size > 14) pics.clear(); pics.set(q, c); return c; };
  const gate = p => {
    const b = h('div.ban'), my = ++seq; put(p, b); const FO = { ev: [['v3', 32, .68], ['u9', 32, .87]], ar: [['h01', 32, .8]], dr: [['f01', 32, .8]], rd: [['r6', 48, .78]], wb: [['w1', 48, .78]] };
    const L = CH.map(([k, n, s, sc]) => { const on = S.isOpen(k), e = h('button' + (on ? '' : '.shut'), { tap: () => { if (!on) { UI.toast(S.openAt(k), 'no'); return; } sel.ch = k; sel.sub = 'go'; UI.draw(); } }, h('span.tx', null, fit(n), h('small.fit', null, h('span', null, on ? s : S.openAt(k))))); put(b, e); return [e, k, sc]; });
    const one = i => { if (my !== seq || i >= L.length || !b.isConnected) return; const [e, k, sc] = L[i], r = e.getBoundingClientRect(), w = Math.ceil(r.width / 2), hh = Math.ceil(r.height / 2); if (w > 4 && hh > 4) { const c = S.dom(pic(k, sc, w, hh, FO[k].map(([id, n, a]) => [S.CMAP[id] || foeO(id), hh < n ? 32 : n, a])), ''); c.style.width = w * 2 + 'px'; c.style.height = hh * 2 + 'px'; e.prepend(c); } setTimeout(one, 0, i + 1); }; requestAnimationFrame(() => one(0));
  };
  const backBar = (t, ...k) => h('div.bk', null, h('button', { 'aria-label': '挑戦へ戻る', tap: () => { sel.ch = null; UI.draw(); } }, gl('left')), icon({ ev: 'ev', ar: 'ar', dr: 'dr', rd: 'rd', wb: 'wbi' }[sel.ch]), h('span.t.grow.fit', null, h('span', null, t)), k);
  const setId = (k, id) => () => { sel[k].id = id; sel[k].i = top(k, id); UI.draw(); };
  const stepOf = k => { const x = sel[k], n = G.d.prog[k][x.id] || 0; return steps(x.i, { done: i => i < n, open: i => i <= n, pick: i => { x.i = i; UI.draw(); } }); };
  /* 稼いだ場所で交換する */
  const swapBtn = tk => h('button.cn', { css: { width: 'auto' }, tap: () => shopSheet(tk) }, icon({ arena: 'arena', drill: 'drill', wb: 'wbi' }[tk]), h('b.n', null, num(S.purse(tk))), h('span', null, '交換'), gl('right'));

  /* ---------- 交換の一覧 ---------- */
  const bought = r => { UI.money(); if (r.gear) { const g = r.gear.g, n = `${S.RAR[g.r]} ${S.SMAP[g.set].parts[g.s]}`; UI.toast(r.gear.scrap ? `${n}は鋼片${r.gear.scrap}になりました` : `${n}を入手`, 'drop'); } else if (r.tip) UI.toast(`心得「${r.tip.name}」を習得`, 'drop'); else UI.toast('交換しました', 'ok'); };
  const icOf = it => it.icon[0] === 'gear' ? S.gearIcon(it.icon[1], it.icon[2], 0) : it.icon[0] === 'hero' ? crest(S.CMAP[it.icon[1]]) : icon(it.icon[0]);
  const curIc = tk => ({ arena: 'arena', drill: 'drill', wb: 'wbi' }[tk] || tk);
  const shopRows = (tk, again) => [S.SHOP.filter(x => x.tk === tk && (!x.show || x.show())).map(it => { const c = it.cost(), left = it.left ? it.left() : 1; return h('div.row', null, icOf(it), h('div.grow', null, fit(it.name), it.icon[0] === 'gear' ? fit('R以上。Lvは本編の進行度で変化', '.sub') : it.left ? h('span.sub.n', null, `残り ${left}`) : null), h('div', { css: { width: 'calc(var(--u)*104)' } }, btn(left <= 0 ? '習得済み' : num(c), () => { const go = a => { const r = S.buy(it, a); if (r) { again(); bought(r); } else UI.toast('足りません', 'no'); }; it.pickChar ? UI.pickHero('欠片を選ぶ冒険者', go, c => '欠' + Math.min(999, S.inst(c.id).sh)) : go(); }, 's' + (S.purse(tk) >= c && left > 0 ? ' on2' : ''), { off: S.purse(tk) < c || left <= 0, icon: left > 0 ? curIc(tk) : null }))); }),
    tk === 'drill' && h('div.row', null, icon('shard'), h('div.grow', null, fit('余った欠片を鍛錬札に交換'), h('span.sub.n', null, `超越済みの冒険者の欠片 ${num(S.spare())}`)), h('div', { css: { width: 'calc(var(--u)*104)' } }, btn('まとめて', () => { const n = S.melt(); again(); UI.toast(`鍛錬札 ${n}を入手`, 'ok'); }, 's on2', { off: !S.spare() })))];
  const shopSheet = tk => UI.sheet(() => `${S.curName(tk)}の交換　${num(S.purse(tk))}`, b => put(b, h('div.sc', null, shopRows(tk, () => shopSheet(tk)))), () => UI.draw());
  UI.shopRows = shopRows;

  const body = {
    /* ---------- イベント ---------- */
    ev: p => {
      const x = sel.ev, e = S.EVENTS.find(q => q.id === x.id), E = G.d.ev[x.id], q = cur(), d = S.dest(q), L = S.LIMITED.filter(c => c.ev === x.id);
      put(p, backBar(e.name, cn('ev:' + x.id, E.c), cn('tix', E.k)), h('div.strip.evs', { 'data-sc': 'evs' }, S.EVENTS.map(v => h('button' + (v.id === x.id ? '.sel' : ''), { tap: setId('ev', v.id) }, icon('ev:' + v.id), h('span.fit.c', { css: { width: '94%' } }, h('span', null, v.name))))),
        seg([['go', '挑む'], ['rw', '通算報酬'], ['ex', '交換'], ['gc', 'イベント召喚']], sel.sub, t => { sel.sub = t; UI.draw(); }, 'tabs'));
      if (sel.sub === 'go') { const b = S.evBonus(x.id); put(p, stepOf('ev'), h('div.inf', null, lvLine(d, b), foeLine(d, [icon('ev:' + x.id), icon('tix'), icon({ coin: 'coin', steel: 'steel', exp: 'up', stone: 'stone', book: 'tip', feast: 'steel' }[x.id])]), h('div.hr.sub.fit', null, h('span', null, e.rule))), teamRow(), goFoot()); }
      else if (sel.sub === 'rw') { const nx = S.MILE.find(m => m[0] > E.t); put(p, h('div.bar', null, h('span.line', null, icon('f:mile'), h('span', null, '通算 ', h('b.n', null, num(E.t)))), h('div.grow', null, UI.meter(nx ? E.t / nx[0] : 1)), h('span.sub.n', null, nx ? `次まで ${num(nx[0] - E.t)}` : 'すべて獲得')), h('div.sc', { 'data-sc': 'rw' }, S.MILE.map(([n, w, k], i) => h('div.row' + (E.t >= n ? '.sel' : ''), null, icon(E.t >= n ? 'x:o' : 'x:' + Math.min(4, Math.floor(i / S.MILE.length * 5))), icon(w), h('div.grow', null, `${{ stone: '召喚石', tix: 'イベント召喚券', steel: '鋼片', core: '刻印鋼' }[w]} `, h('b.n', null, k)), h('span.n.sub', null, `通算 ${num(n)}`), E.t >= n && gl('check'))))); }
      else if (sel.sub === 'ex') put(p, h('div.sc', { 'data-sc': 'ex' + x.id }, shopRows('ev:' + x.id, () => UI.draw())));
      else { const w = L.map(c => c.rar >= 4 ? 1 : 2), W = w.reduce((a, b) => a + b); put(p, h('div.sc', { 'data-sc': 'gc' }, L.map((c, i) => h('div.row', null, crest(c), h('div.grow', null, h('div.line', null, h('b', null, c.name), UI.rar(c.rar), S.inst(c.id).got && h('span.sub', null, '仲間')), fit(`${S.RACE[c.race]}　${S.CLS[c.cls][0]}`, '.sub')), h('b.n', null, (S.EV_RATE * w[i] / W).toFixed(1) + '%'))), h('p.pad.sub', null, `残りの${100 - S.EV_RATE}%は通常の召喚と同じ割合`)), foot(btn('1回', () => evPull(1), '', { off: E.k < 1, icon: 'tix', sub: '1枚' }), btn('10回', () => evPull(10), 'main', { off: E.k < 10, icon: 'tix', sub: '10枚' }))); }
    },
    /* ---------- 闘技場 ---------- */
    ar: p => {
      const A = sel.ar, find = () => { A.list = S.search(A.g); A.n = 0; UI.draw(); S.sfx('roll'); S.stage.shuffle(['e0', 'e1', 'e2', 'e3'], .55); };
      put(p, backBar('闘技場', swapBtn('arena')), h('div.bar', null, h('div.grow', null, seg(S.GRADE.map((t, i) => [i, t, { el: S.mini('g:' + i) }]), A.g, g => { A.g = g; A.list = []; UI.draw(); })), btn(A.list.length ? '探し直す' : '相手を探す', find, A.list.length ? 's' : 's main', { gl: 'swap' })));
      if (!A.list.length) { put(p, UI.empty(`強さは今の編成が基準です。勝利ごとに闘技札 ${[3, 5, 8][A.g]}以上。`, 'ring'), teamRow()); return; }
      put(p, h('div.sc', { 'data-sc': 'ar' }, A.list.map((q, i) => { const a = S.arenaTeam(q); return h('div.team3' + (i === A.n ? '.sel' : ''), { tap: () => { if (A.n === i) return; A.n = i; UI.draw(); } }, h('div', null, h('div.line', null, h('b.fit', null, h('span', null, a.name)), h('span.sub.n', null, `Lv${a.L}　強さ ${num(a.pow)}`)), crs(a.team)), btn('編成', () => detail(q), 's')); })), goFoot());
    },
    /* ---------- 鍛錬場 ---------- */
    dr: p => { const x = sel.dr, grp = [...new Set(S.DRILLS.map(d => d.group))], d = S.dest(cur()), n = S.owned().filter(d.ok).length; put(p, backBar('鍛錬場', swapBtn('drill')), seg(grp.map(g => [g, g]), x.grp, g => { const f = S.DRILLS.find(q => q.group === g); x.grp = g; x.id = f.id; x.i = top('dr', f.id); UI.draw(); }, 'tabs'), h('div.bar', null, h('div.grow', null, seg(S.DRILLS.filter(q => q.group === x.grp).map(q => [q.id, q.name.replace('の間', ''), { el: q.el && S.elIcon(q.el) }]), x.id, id => setId('dr', id)()))), stepOf('dr'), h('div.inf', null, lvLine(d), foeLine(d, [icon('shard'), icon('drill')]), h('div.hr.sub.fit', null, h('span', null, `${d.rule}（仲間${n}人）`))), teamRow(), goFoot()); },
    rd: p => { const x = sel.rd, d = S.dest(cur()), s = S.SMAP[x.id]; put(p, backBar('レイド', cn('core', G.d.core)), h('div.strip.rds', { 'data-sc': 'rds' }, S.RAIDS.map(r => h('button' + (r.id === x.id ? '.sel' : ''), { tap: setId('rd', r.id) }, crest(foeO(r.id)), h('span.fit.c', { css: { width: '94%' } }, h('span', null, S.FOES[r.id].name))))), stepOf('rd'), h('div.inf', null, lvLine(d), foeLine(d, [icon('core'), ...gears(x.id)]), h('div.hr', null, fit(`${s.name} 2点　${S.sayPas(s.two, 'p').join('、')}`, '.sub'), fit(`${s.name} 3点　${S.sayPas(s.three, 'p').join('、')}`, '.sub'))), teamRow(), goFoot()); },
    wb: p => { const x = sel.wb, d = S.dest(cur()); put(p, backBar('ワールドボス', swapBtn('wb')), h('div.sc', { 'data-sc': 'wb' }, S.WBS.map(w => { const t = G.d.prog.wb[w.id] || 0; return h('button.row' + (w.id === x.id ? '.sel' : ''), { tap: () => { x.id = w.id; UI.draw(); } }, crest(foeO(w.id)), h('div.grow', null, h('div.line', null, h('b', null, S.FOES[w.id].name), S.elIcon(w.el)), h('span.sub.n', null, t ? `最高 段階${t}` : '未挑戦'))); }), ), h('div', { css: { padding: 'calc(var(--u)*5) calc(var(--u)*12)' } }, foeLine(d, [icon('wbi'), icon('core'), ...gears('x4', 1)])), teamRow(), goFoot()); }
  };
  /* 相手の編成を1人ずつ詳しく見る */
  const detail = q => { const a = S.arenaTeam(q); let n = 0; UI.sheet(`${a.name}　強さ ${num(a.pow)}`, b => { const m = a.mem[n], c = m.c, u = m.u, w = S.view(u), P = c.ps || [c.p]; put(b, h('div.slots', null, a.mem.map((x, i) => h('button.slot' + (i === n ? '.sel' : ''), { tap: () => { n = i; UI.resheet(true); } }, crest(x.c), fit(x.c.name, '.c')))), h('div.sc', null, h('div.bar', null, UI.tagLine(c), h('span.grow'), h('b.n', null, 'Lv' + m.inst.lv), m.inst.reb > 0 && h('span.sub', null, `転生${m.inst.reb}`), m.inst.lim > 0 && h('span.sub', null, `超越${m.inst.lim}`)), h('div.ab', null, UI.statList(w)), UI.head('技'), u.sk.map((s, i) => UI.skillRow(c, i)), UI.head('パッシブ'), P.map((x, i) => UI.pasRow(c, i, m.inst)), UI.head('装備'), m.gears.map(g => h('div.row', null, S.gearIcon(g.set, g.s, g.r), h('div.grow', null, h('div.line', null, h('b', null, S.SMAP[g.set].parts[g.s]), UI.rar(g.r), h('span.sub.n', null, `Lv${g.il} +${g.e}`)), fit(g.a.map(S.affText).join('　') || '追加効果なし', '.sub')))), m.inst.uw > 0 && [UI.head('専用武器'), h('div.row', null, h('b.grow', null, c.w[0]), h('span.sub', null, `${m.inst.uw}段`))], m.inst.tips.some(t => t != null) && [UI.head('心得'), h('div.pad', null, m.inst.tips.filter(t => t != null).map(t => S.TIPS[t].name).join('　'))])); }); };
  const evPull = n => { const id = sel.ev.id, R = S.evPull(id, n); if (!R) { UI.toast('イベント召喚券が足りません', 'no'); return; } UI.pullShow(R, S.EVENTS.find(e => e.id === id).scene, () => evPull(n), () => G.d.ev[id].k >= n, `${n}枚`, 'tix'); };

  /* ---------- 上の絵 ---------- */
  const topView = v => {
    const q = cur(), x = sel.main;
    if (sel.tab === 'main' || !sel.ch) { const lim = G.d.prog.main - x.t * 120; S.stage.map({ l: x.l, z: x.z, t: x.t, open: Math.min(12, Math.floor(lim / 10) + 1), prog: Math.max(0, Math.min(120, lim)) }); const L = S.LANDS[x.l]; if (sel.tab === 'main') UI.cap(v, L.st[x.z], [`${L.name} ${x.z + 1}`, S.elIcon(L.el), `難度 ${S.TIERS[x.t]}`]); else UI.cap(v, '挑戦'); return; }
    const k = sel.ch, P = S.party(), mine = P.map((id, i) => id && { key: 'p' + i, o: S.CMAP[id], n: 32, x: i % 2 ? .93 : .74, y: i < 2 ? .3 : .78 }).filter(Boolean);
    if (k === 'ar') { const a = q && S.arenaTeam(q); S.stage.show({ key: 'ar', scene: 'arena', cap: 10, items: [...(a ? a.team.map((c, i) => ({ key: 'e' + i, o: c, n: 48, x: .2, y: .5, flip: 1, ph: i * .3, at: () => [i < 2 ? 56 : 20, S.stage.spot(i)()[1]] })) : []), ...mine.map((m, i) => ({ ...m, x: .8, y: .5, ph: i * .4, at: S.stage.spot(i) }))] }); if (a) put(v, h('div.vs.l', null, fit(a.name), h('small.n', null, `強さ ${num(a.pow)}`)), h('div.vs.r', null, fit(`隊${G.d.pi + 1}`), h('small.n', null, `強さ ${num(q.k)}`))); else UI.cap(v, '闘技場'); return; }
    const d = S.dest(q);
    if (k === 'ev') { const e = d.ev, L = S.LIMITED.filter(c => c.ev === e.id), g = sel.sub === 'gc'; S.stage.show({ key: 'ev', scene: e.scene, drift: 5, items: [{ key: 'b', o: foeO(e.boss), n: g ? 48 : 80, x: g ? .14 : .26, y: .5, dim: g }, ...L.map((c, i) => ({ key: 'l' + i, o: c, n: g ? 64 : 48, x: g ? [.46, .82][i] : [.62, .86][i], y: .5 }))] }); UI.cap(v, sel.sub === 'go' ? `${e.name} ${sel.ev.i + 1}` : e.name, g ? ['限定冒険者', L.map(c => c.name).join('・')] : [`${e.get}が多い`, '特効', S.elIcon(e.bo[0]), `${S.RACE[e.bo[1]]} +15%`, '限定 +50%']); }
    else if (k === 'dr') { S.stage.show({ key: 'dr', scene: 'sakura', items: P.map((id, i) => id && { key: 'p' + i, o: S.CMAP[id], n: 48, x: .5, y: .5, at: S.stage.spot(i), ph: i * .4, dim: !d.ok(S.CMAP[id]) }).filter(Boolean) }); UI.cap(v, `${d.name} ${sel.dr.i + 1}`, [d.rule]); }
    else { const f = S.FOES[q.id], w = Object.keys(S.BEATS).find(z => S.BEATS[z] === f.el); S.stage.show({ key: k, scene: d.scene, drift: 4, items: [{ key: 'b', o: foeO(q.id), n: 104, x: .5, y: .5 }] }); UI.cap(v, k === 'rd' ? `${f.name} ${sel.rd.i + 1}` : f.name, [S.elIcon(f.el), S.ELEM[f.el][0], w && ['弱点', S.elIcon(w)]]); }
  };
  const panel = p => { if (sel.tab === 'ch' && sel.ch) { body[sel.ch](p); return; } put(p, h('div.tb2', null, seg([['main', '本編'], ['ch', '挑戦']], sel.tab, t => { sel.tab = t; UI.draw(); }, 'tabs'), sel.tab === 'main' && tier())); sel.tab === 'main' ? main(p) : gate(p); };
  UI.scr.go = { open, top: topView, panel, bgm: () => 'menu' }; UI.foesOf = foesOf; UI.goSel = sel; UI.frontQ = front; UI.foeO = foeO; UI.pickQ = q => { take(q); UI.draw(); };
})();
