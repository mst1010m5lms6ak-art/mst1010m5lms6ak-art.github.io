'use strict';
/* ===== 戦闘中の下半分。味方の状態、敵の状態、記録、周回の進行 ===== */
(() => {
  const S = SLP, { h, icon, G, num, setText, clear, fit, crest, clamp } = S, UI = S.UI, put = (e, ...k) => S.add(e, k), { btn, cn } = UI;
  let q = null, B = null, run = null, view = 'us', rows = new Map(), logBox = null, logs = [], box = null, wait = 0, wake = null, lost = 0, back = null, ctrl = null;
  const LMAX = 90;

  /* ---------- 状態の行 ---------- */
  const mkRow = u => {
    const r = { u }; r.now = h('i.now'); r.lag = h('i.lag'); r.shd = h('i.shd'); r.g = h('i'); r.hp = h('span.n'); r.nm = fit(u.name, '.grow'); r.chips = h('div.chips'); r.cd = [h('span.cd.n'), h('span.cd.n')];
    r.el = h('div.ur', null, crest(u), h('div', null, h('div.t', null, r.nm, r.hp), h('div.hp', null, r.lag, r.now, r.shd), h('div.gg', null, r.g)), r.chips, h('div.cds', null, r.cd)); return r;
  };
  const paintRow = (r, hp) => { const u = r.u, v = hp == null ? u.hp : hp, k = clamp(v / u.mhp, 0, 1), t = `scaleX(${k.toFixed(4)})`; r.now.style.transform = t; r.lag.style.transform = t; const c = k > 0.5 ? 'now' : k > 0.25 ? 'now mid' : 'now low'; if (r.now.className !== c) r.now.className = c; setText(r.hp, num(v)); r.el.classList.toggle('dead', v <= 0); };
  const paintSt = r => {
    const u = r.u, keys = Object.keys(u.st).filter(k => S.ST[k]).sort((a, b) => S.ST[a][1] - S.ST[b][1]), sig = keys.map(k => k + u.st[k].n).join() + u.broken; r.shd.style.transform = `scaleX(${u.st.shield ? clamp(u.st.shield.hp / u.mhp, 0, 1).toFixed(3) : 0})`; if (r.sig === sig) return; r.sig = sig; clear(r.chips); if (u.broken) r.chips.append(h('span.chip.b', null, 'BREAK'));
    const max = u.broken ? 4 : 6; keys.slice(0, keys.length > max ? max - 1 : max).forEach(k => { const [t, d] = S.ST[k], n = u.st[k].n; r.chips.append(h('span.chip' + (d > 0 ? '' : d < -1 ? '.x' : '.b'), null, t + (n < 90 ? n : ''))); }); if (keys.length > max) r.chips.append(h('span.chip.m', null, '+' + (keys.length - max + 1)));
  };
  const paintCd = r => r.u.cds.slice(0, 2).forEach((c, i) => { setText(r.cd[i], c > 0 ? c : '技'); r.cd[i].classList.toggle('rdy', c <= 0); });
  const team = () => { clear(box.units); rows.clear(); if (view === 'log') return; for (const u of view === 'us' ? B.allies : B.foes) { const r = mkRow(u); rows.set(u, r); box.units.append(r.el); paintRow(r, shownHp.get(u)); paintSt(r); if (r.u.cds.length < 2) r.cd[1].style.visibility = 'hidden'; if (!r.u.cds.length) r.cd[0].style.visibility = 'hidden'; paintCd(r); r.g.style.transform = `scaleX(${(shownG.get(u.key) || 0).toFixed(3)})`; } S.fitAll(box.units); };
  const shownHp = new Map(), shownG = new Map();

  /* ---------- 記録。1行に必ず収め、行の部品は使い回す ---------- */
  let logW = 0, px = 12.5;
  const addLog = parts => {
    const pin = logBox.scrollHeight - logBox.scrollTop - logBox.clientHeight < 24; let line = logs.length >= LMAX ? logs.shift() : h('div', null, h('span')); const sp = line.firstChild; clear(sp); let w = 0; for (const [t, c] of parts) { if (!t) continue; w += S.measure(t, c === 'n' ? px * 1.12 : px); sp.append(h('span.' + c, null, t)); }
    const k = w * 1.02 > logW ? logW / (w * 1.02) : 1; sp.style.transform = k < 1 ? `scaleX(${k.toFixed(3)})` : ''; logBox.append(line); logs.push(line); if (pin) logBox.scrollTop = 1e7;
  };
  const measureLog = () => { px = parseFloat(getComputedStyle(logBox).fontSize); const st = getComputedStyle(logBox); logW = logBox.clientWidth - parseFloat(st.paddingLeft) - parseFloat(st.paddingRight);
    /* 高さを行の整数倍にそろえ、上下で欠ける行を出さない */
    logBox.style.borderTopWidth = '0px'; const u = parseFloat(st.fontSize) / 12.5, line = u * 18.5, rest = logBox.clientHeight - u * 4; logBox.style.borderTopWidth = Math.max(0, rest - Math.floor(rest / line) * line).toFixed(2) + 'px'; logBox.scrollTop = 1e7; };

  /* ---------- 画面 ---------- */
  const build = () => {
    const p = UI.el.panel; clear(p); p.className = ''; box = { units: h('div.units') }; logBox = h('div', { id: 'log' }); logs = []; ctrl = h('div.foot.fbar'); put(p, box.units, logBox, ctrl); drawCtrl(); px = 0; measureLog();
  };
  const drawCtrl = () => { clear(ctrl); ctrl.append(UI.seg([['us', '味方'], ['them', '敵'], ['log', '記録']], view, v => { view = v; drawCtrl(); team(); logBox.scrollTop = 1e7; }), UI.seg(UI.LOOP, G.d.opt.loop, v => { G.d.opt.loop = v; G.dirty(); drawCtrl(); }), btn('撤退', leave, 's bad')); S.fitAll(ctrl); };
  const leave = () => { S.stage.pause('ask', true); let gone = false; UI.sheet('撤退する', b => put(b, h('div.sc.pad', null, h('p', null, 'この戦いの報酬は手に入らない。'), run.n > 0 && h('p', null, `ここまで${run.n}周の報酬はそのまま残る。`)), h('div.foot.two', null, btn('続ける', UI.hide), btn('撤退', () => { gone = true; UI.hide(); S.stage.stop(); clearTimeout(wait); run.n > 0 ? total() : quit(); }, 'bad'))), () => { S.stage.pause('ask', false); }); };
  const hud = () => { const d = S.dest(q); UI.title(`${d.name}${d.sub ? '　' + d.sub : ''}　Lv${d.L}${run.n ? `　${run.n + 1}周目` : ''}${q.m === 'wb' ? `　${num(B.dealt)}　段階${Math.max(1, S.wbTier(B.dealt))}` : ''}`); };
  const quit = () => { end(); UI.go('go', q); };
  const end = () => { UI.fighting = false; clearTimeout(wait); S.stage.stop(); UI.el.app.classList.remove('fight'); if (wake) { wake.release().catch(() => { }); wake = null; } };
  const awake = async () => { if (G.d.opt.wk && navigator.wakeLock && !wake && !document.hidden) try { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => { wake = null; }); if (!UI.fighting && wake) { wake.release(); wake = null; } } catch (e) { } };

  const fight = (dest, keep) => {
    const why = S.canGo(dest); if (why) { UI.toast(why, 'no'); return; } q = dest; if (!keep) { run = { n: 0, coin: 0, stone: 0, steel: 0, core: 0, tk: {}, gear: [], sh: {}, lv: {}, tips: [] }; lost = 0; back = null; view = 'us'; }
    UI.fighting = true; UI.el.app.classList.add('fight'); const d = S.dest(q); B = S.startBattle(q); clear(UI.el.view); UI.paint(d.scene); if (!keep || !logBox || !logBox.isConnected) build(); UI.layout(); shownHp.clear(); shownG.clear(); for (const u of B.allies) shownHp.set(u, u.mhp); team(); hud(); S.sfx(keep ? 'tap' : 'go'); S.bgm(q.m === 'ar' ? 'arena' : d.boss ? 'boss' : d.scene); awake();
    S.stage.start(B, { log: addLog, act: u => { const r = rows.get(u); if (r) { r.el.classList.add('act'); setTimeout(() => r.el.classList.remove('act'), 260); paintCd(r); } }, row: (u, hp) => { shownHp.set(u, hp); const r = rows.get(u); if (r) { paintRow(r, hp); paintSt(r); } }, st: u => { const r = rows.get(u); if (r) paintSt(r); }, gauge: v => { for (const [k, g] of v) shownG.set(k, g); for (const r of rows.values()) { r.g.style.transform = `scaleX(${(shownG.get(r.u.key) || 0).toFixed(3)})`; paintSt(r); paintCd(r); } if (q.m === 'wb') hud(); }, wave: e => { for (const f of e.foes) shownHp.set(f, f.mhp); if (view === 'them') team(); }, end: done });
  };
  UI.fight = fight;

  /* ---------- 決着 ---------- */
  const gearTag = r => h('span', null, S.gearIcon(r.g.set, r.g.s, r.g.r), UI.rar(r.g.r)); const gearBox = r => { const e = gearTag(r); e.firstChild.style.setProperty('--c', S.RCOL[r.g.r]); return e; };
  const loot = R => [R.coin > 0 && cn('coin', R.coin), R.stone > 0 && cn('stone', R.stone), R.steel > 0 && cn('steel', R.steel), R.core > 0 && cn('core', R.core), Object.entries(R.tk || {}).map(([k, v]) => h('span', null, icon('tk'), S.TK[k], h('b.n', null, num(v)))), Object.entries(R.sh || {}).map(([id, n]) => h('span', null, crest(S.CMAP[id]), '欠片', h('b.n', null, n))), (R.tips || []).map(t => h('span', null, icon('tip'), t.name))];
  const ups = lv => { const L = Object.entries(lv); return L.length ? fit(L.map(([id, n]) => `${S.CMAP[id].name} Lv${S.inst(id).lv}(+${n})`).join('　'), '.sub') : null; };
  const done = r => {
    if (!UI.fighting) return; const ok = r === 'win' || q.m === 'wb'; if (!ok) return fail(); const R = S.reward(q, B), one = { ...R, tk: R.tk ? { [R.tk]: R.tkn } : {}, sh: Object.fromEntries(R.sh), tips: R.tip ? [R.tip] : [] };
    run.n++; for (const k of ['coin', 'stone', 'steel', 'core']) run[k] += R[k]; if (R.tk) run.tk[R.tk] = (run.tk[R.tk] || 0) + R.tkn; for (const [id, n] of R.sh) run.sh[id] = (run.sh[id] || 0) + n; for (const id in R.lv) run.lv[id] = (run.lv[id] || 0) + R.lv[id]; if (R.tip) run.tips.push(R.tip); run.gear.push(...R.gear); run.gear.sort((a, b) => b.g.r - a.g.r); run.gear.length = Math.min(run.gear.length, 60);
    S.sfx(R.gear.some(g => g.g.r >= 4) || R.tip ? 'rare' : 'win'); UI.money(); const mode = G.d.opt.loop, nx = S.nextOf(q), full = S.gearCount() >= S.GEAR_MAX;
    const ttl = q.m === 'wb' ? `${num(R.wd)}ダメージ　段階${R.wt}` : R.first ? '初突破' : '勝利';
    clear(UI.el.view); put(UI.el.view, h('div.res', null, h('div.line', null, h('div.ttl.grow', null, ttl), h('span.sub.n', null, run.n > 1 ? `${run.n}周` : '')), h('div.loot', null, loot(one), R.gear.map(gearBox)), ups(R.lv), R.opened && R.opened.length ? h('div.warn', null, `${R.opened.join('と')}が開いた`) : null, full && h('div.ng', null, '装備がいっぱい。新しい装備は鋼片になる'))); S.fitAll(UI.el.view);
    if (mode) { let to = q; if (mode === 2) { if (back && lost > 0 && --lost === 0) { to = back; back = null; } else if (!back && nx) to = nx; } wait = setTimeout(() => { if (UI.fighting) { if (S.canGo(to)) return over(nx); fight(to, true); } }, R.opened && R.opened.length ? 2600 : R.first || R.gear.some(g => g.g.r >= 4) ? 1700 : 1150); } else over(nx);
  };
  /* 止まった後の選択肢 */
  const choices = (...b) => { const p = UI.el.panel; ctrl.remove(); ctrl = h('div.foot', { css: { 'grid-template-columns': `repeat(${b.length},minmax(0,1fr))` } }, b); put(p, ctrl); S.fitAll(ctrl); measureLog(); };
  const over = nx => { choices(btn('戻る', quit), btn('もう一度', () => again(q)), nx ? btn('次へ進む', () => again(nx), 'main') : null); };
  const again = to => { logBox = null; fight(to); };
  /* 続けた分の合計を見せる */
  const total = () => { S.stage.stop(); clear(UI.el.view); put(UI.el.view, h('div.res', null, h('div.ttl', null, `${run.n}周の合計`), h('div.loot', null, loot(run), run.gear.slice(0, 8).map(gearBox), run.gear.length > 8 && h('span', null, `ほか${run.gear.length - 8}点`)), ups(run.lv))); S.fitAll(UI.el.view); choices(btn('戻る', quit), btn('装備を見る', () => { end(); UI.go('gear'); }), btn('続ける', () => again(q), 'main')); };
  const fail = () => {
    const [, msg, way] = B.why(), prev = q.m === 'main' ? (S.mainIdx(q.t, q.l, q.z) > 0 ? S.mainAt(S.mainIdx(q.t, q.l, q.z) - 1) : null) : q.m !== 'ar' && q.i > 0 ? { ...q, i: q.i - 1 } : null; S.sfx('lose'); clear(UI.el.view);
    const auto = G.d.opt.loop === 2 && prev && (run.n > 0 || back); const fd = B.firstDown;
    put(UI.el.view, h('div.res.lose', null, h('div.ttl', null, '敗北'), h('div.fit', null, h('span', null, msg)), fd && fit(`最初に倒れたのは${fd.name}　BREAK ${B.brks}回　行動 ${B.acts}回`, '.sub'), auto && h('div.warn', null, '1つ手前で5周してから挑み直す'))); S.fitAll(UI.el.view);
    if (auto) { back = q; lost = 5; wait = setTimeout(() => { if (UI.fighting) fight(prev, true); }, 2200); return; }
    choices(btn('戻る', quit), btn(way === 'form' ? '編成を直す' : '装備を直す', () => { end(); UI.go(way); }), btn('もう一度', () => again(q), 'main'));
  };
  UI.battle = { awake, get q() { return q; }, get b() { return B; }, get run() { return run; }, relayout: () => { if (UI.fighting && logBox && logBox.isConnected) { measureLog(); S.fitAll(UI.el.panel); } } };
})();
