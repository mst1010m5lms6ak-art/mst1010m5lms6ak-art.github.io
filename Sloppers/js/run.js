// 派遣の進行。1周の組み立て、場面ごとの処理、再生の時計、戦利品の受け渡し。
SL('run', ['rules', 'state', 'battle'], ({ rng, newSeed, WORLD, zr, zk, zoneName, zoneEnemies, zoneBoss, matName, MOVES, FIND_FX, weather, teamOf, item, itemIds, dropOf, stats, lapXp, lapGold, xpNeed, MAX_LV, ZONES, FRONT, JOBS, TIER_LV }, { G, byId, partyCount, rollCand, syncUniques, cleanLoot, see, capacity, save }, { fight, advUnit, enemyUnit, marks }) => {
const LOGN = 600; // さかのぼって読める行数
const play = [null, null, null, null];  // 再生中の出来事
const view = [null, null, null, null];  // 画面に出す状態
let on = { event() {}, change() {}, notice() {} };
const listen = h => { on = { ...on, ...h }; };
const DROP = 2; // ボスが固有装備を落とす確率（%）
const RARE = 2.5; // 戦闘1回ごとに珍しい敵が出る確率（%）
const REST = .3; // 休息で戻るHPとSPの割合。倒れた者も起き上がる
const plain = (r, k, s) => ({ r: { ...r, k }, k, a: -1, d: [], s, n: [] });
const mix = (a, b) => (Math.imul(a ^ (b * 0x9E3779B1), 2654435761) ^ (a >>> 13)) >>> 0;
const addLoot = (a, b) => { a.gold += b.gold; a.xp += b.xp; for (const k of ['mats', 'gear']) for (const i in b[k]) a[k][i] = (a[k][i] || 0) + b[k][i]; };

// 戦闘6〜8回のあいだに採取・宝箱・休息を2〜3回はさみ、最後にボス
function planLap(R) { const n = 6 + R.int(3), o = Array(n).fill('B'); const ex = ['G', 'T', 'G', 'T']; for (let i = ex.length - 1; i > 0; i--) { const j = R.int(i + 1); [ex[i], ex[j]] = [ex[j], ex[i]]; } for (const e of ex.slice(0, 1 + R.int(2))) o.splice(1 + R.int(o.length - 1), 0, e); o.splice((o.length >> 1) + R.int(2), 0, 'R'); o.push('X'); return o; }
const fights = ns => ns.filter(c => c === 'B').length;
const members = p => p.mem.map(id => id ? byId(id) : null);
const bonus = (p, k) => members(p).reduce((s, a) => s + (a ? stats(a).bag[k] || 0 : 0), 0);

function depart(pi) {
  const p = G.parties[pi]; if (p.run || pi >= partyCount() || !p.mem.some(Boolean) || p.z > G.top) return false;
  p.res = null; p.stop = false; p.run = newRun(p.z, 1, cleanLoot({}), members(p).map(a => a ? a.lv : 0)); view[pi] = null; begin(pi); on.change(pi); return true;
}
const zero = () => [0, 1, 2, 3].map(() => [0, 0, 0]); // 1人ずつの 与えた・治した・受けた
function newRun(z, lap, sum, lv = [0, 0, 0, 0], tot = zero()) { const seed = newSeed(); return { z, lap, seed, nodes: planLap(rng(seed)), ni: 0, hp: [1, 1, 1, 1], sp: [1, 1, 1, 1], loot: cleanLoot({}), sum, lv, tot, perk: '' }; }

// 今の場面を計算して再生列を作る
function scene(p) {
  const r = p.run, type = r.nodes[r.ni], R = rng(mix(r.seed, r.ni + 1)), w = WORLD[zr(r.z)], ms = members(p), out = { type, ev: [], units: [], gain: cleanLoot({}), hp: r.hp.slice(), sp: r.sp.slice(), win: true, perk: r.perk }, sky = weather(r.z, r.seed), team = teamOf(ms);
  const party = []; ms.forEach((a, i) => { if (a) party.push(advUnit(a, i, r.hp[i], r.sp[i], team)); });
  const face = u => ({ i: u.i, name: u.name, el: u.el, mh: u.st[0], ms: u.st[1], hp: u.hp, sp: u.sp, sh: u.shield, mk: marks(u), boss: !!u.boss, rare: !!u.rare, rl: u.role });
  if (type === 'B' || type === 'X') {
    const es = zoneEnemies(r.z), foes = [], rare = type === 'B' && r.z > 0 && R.chance(RARE); out.perk = ''; for (const k of { 砥: ['atk', 'int'], 守: ['def', 'res'], 軽: ['spd'] }[r.perk] || []) for (const u of party) if (u.hp > 0) u.up[k] = 5;
    if (type === 'X') { foes.push(enemyUnit(zoneBoss(r.z), r.z, 4)); if (zk(r.z) !== 4) foes.push(enemyUnit(R.pick(es), r.z, 5)); }
    else if (rare) foes.push(enemyUnit(w.R, r.z, 4)); else { const n = r.z === 0 ? 2 : 2 + R.int(3); const pack = 2.75 / n; for (let i = 0; i < n; i++) { const u = enemyUnit(R.pick(es), r.z, 4 + i); if (n === 4) { u.st = u.st.map((v, k) => k < 1 ? Math.round(v * pack) : v * (k === 2 || k === 4 ? .82 : 1)); u.hp = u.st[0]; } foes.push(u); } }
    const cnt = {}; for (const u of foes) cnt[u.name] = (cnt[u.name] || 0) + 1; const k = {}; for (const u of foes) if (cnt[u.name] > 1) { const b = u.name; k[b] = (k[b] || 0) + 1; u.name = b + 'ＡＢＣＤ'[k[b] - 1]; }
    out.units = [...party, ...foes].map(face); out.foes = foes.map(u => u.eid);
    const f = fight(party, foes, mix(r.seed, r.ni + 77), { boss: type === 'X', sky, moves: MOVES, head: type === 'X' ? 'ボス戦' : rare ? '珍しい敵' : `戦闘${fights(r.nodes.slice(0, r.ni + 1))}/${fights(r.nodes)}` });
    out.ev = f.ev; out.win = f.win; out.tot = zero(); for (const e of f.ev) for (const [i, n, k] of e.n) { if (e.a > -1 && e.a < 4) { if (k === 'd' && i > 3) out.tot[e.a][0] += n; else if (k === 'h' && i < 4) out.tot[e.a][1] += n; } if (k === 'd' && i < 4) out.tot[i][2] += n; } if (!f.win) { const hurt = {}; for (const e of f.ev) if (e.a > 3) for (const [i, n, k] of e.n) if (i < 4 && k === 'd') hurt[e.a] = (hurt[e.a] || 0) + n; const w = Object.keys(hurt).sort((a, b) => hurt[b] - hurt[a])[0]; if (w) out.by = [out.foes[w - 4], hurt[w]]; } out.turn = f.turn; for (const u of party) { out.hp[u.i] = u.hp / u.st[0]; out.sp[u.i] = u.sp / u.st[1]; }
    if (f.win) {
      const n = fights(r.nodes), part = type === 'X' ? .4 : .6 / n; out.gain.xp = Math.round(lapXp(r.z) * part); out.gain.gold = Math.round(lapGold(r.z) * part * 1.2 * (1 + bonus(p, '金') / 100));
      if (rare) { out.gain.gold += Math.round(lapGold(r.z) * 1.5); give(out.gain, r.z, 8); } give(out.gain, r.z, (type === 'X' ? 2 : 1) + (R.chance(40) ? 1 : 0) + luck(p, R)); if (zk(r.z) && R.chance(30)) give(out.gain, r.z - 1, 1);
      if (type === 'X' && R.chance(DROP)) { const id = dropOf(r.z); out.gain.gear[id] = 1; out.ev.push({ ...plain({ h: '固有装備', x: `${item(id).name}を手に入れた` }, 'rare', 'rare'), prize: id }); }
      out.ev[f.ev.length - 1].r.x = [`経験値${out.gain.xp}`, `${out.gain.gold}銭`, ...Object.entries(out.gain.mats).map(([m, n]) => `${matName(+m)}×${n}`)].join('　');
    }
  } else {
    out.units = party.map(face); const live = ms.filter((a, i) => a && r.hp[i] > 0), who = (R.pick(live.length ? live : ms.filter(Boolean))).name, m = matName(r.z), say = (h, t, k, s) => out.ev.push(plain({ h, x: t.replace('{a}', who).replace('{m}', m) }, k, s));
    if (type === 'G') { say('採取', R.pick(w.g), 'spot', 'gather'); const n = 2 + R.int(3) + luck(p, R); give(out.gain, r.z, n); say('入手', `${m}×${n}`, 'get');
      // 採取物。区ごとに1つ決まっていて、その場で効く
      const [fn, fk] = w.f[zk(r.z)]; let x = FIND_FX[fk]; if (fk === '食' || fk === '飲') { for (const u of party) if (u.hp > 0) { if (fk === '食') u.hp = Math.min(u.st[0], u.hp + Math.round(u.st[0] * .15)); else u.sp = Math.min(u.st[1], u.sp + Math.round(u.st[1] * .2)); out.hp[u.i] = u.hp / u.st[0]; out.sp[u.i] = u.sp / u.st[1]; } } else if (fk === '値') { out.gain.gold = Math.round(lapGold(r.z) * .6); x = `${out.gain.gold}銭で売れた`; } else if (fk === '材') { give(out.gain, r.z, 3); x = `${m}×3も持てた`; } else out.perk = fk;
      out.ev.push({ ...plain({ h: '採取物', x: `${fn}　${x}` }, 'get', 'heal'), d: party.map(u => [u.i, u.hp, u.sp, 0, '']) }); }
    else if (type === 'T') {
      say('宝箱', R.pick(w.t), 'spot', 'chest'); const x = R();
      if (x < .14) { const rr = zk(r.z) < 2 && zr(r.z) ? zr(r.z) - 1 : zr(r.z), id = R.pick(itemIds(R.int(3), rr)); out.gain.gear[id] = 1; say('入手', item(id).name, 'rare', 'rare'); }
      else if (x < .5) { const g = Math.round(lapGold(r.z) * (.4 + R() * .4)); out.gain.gold = g; say('入手', `${g}銭`, 'get'); }
      else { const n = 2 + R.int(2) + luck(p, R); give(out.gain, r.z, n); say('入手', `${m}×${n}`, 'get'); }
    } else { say('休息', R.pick(w.r), 'spot'); for (const u of party) { u.hp = Math.min(u.st[0], u.hp + Math.round(u.st[0] * REST)); u.sp = Math.min(u.st[1], u.sp + Math.round(u.st[1] * REST)); out.hp[u.i] = u.hp / u.st[0]; out.sp[u.i] = u.sp / u.st[1]; } say('回復', '全員のHPとSPが3割戻った', 'heal', 'heal'); out.ev[1].d = party.map(u => [u.i, u.hp, u.sp, 0, '']); }
  }
  return out;
}
const give = (g, m, n) => { if (n > 0) g.mats[m] = (g.mats[m] || 0) + n; };
const luck = (p, R) => { const b = bonus(p, '材'); return Math.floor(b / 100) + (R.chance(b % 100) ? 1 : 0); };

// 1場面の長さ。長い戦いは詰め、短い戦いは間を取る
function pace(s) { const n = s.ev.length; if (s.type === 'X') return Math.max(430, Math.min(1150, 27000 / n)); if (s.type === 'B') return Math.max(430, Math.min(1050, 14500 / n)); return 1900; }

function begin(pi) {
  const p = G.parties[pi], s = scene(p), now = performance.now(), old = view[pi];
  play[pi] = { s, i: 0, gap: pace(s), due: now + 900 };
  view[pi] = { from: old ? old.n : 0, sky: weather(p.run.z, p.run.seed), z: p.run.z, lap: p.run.lap, nodes: p.run.nodes, ni: p.run.ni, units: s.units, log: old ? old.log : [], n: old ? old.n : 0, type: s.type, act: -1 };
  if (s.foes) for (const e of s.foes) see('seenE', e);
  if (p.run.ni === 0) { const w = view[pi].sky; log(pi, plain({ h: `${p.run.lap}周目`, x: `${zoneName(p.run.z)}　${w ? w.n : 'おだやかな天気'}` }, 'lap')); view[pi].from = view[pi].n; }
  on.event(pi, null); arm();
}
const lines = e => [...(e.p || []), e.r, ...(e.x || [])]; // 出来事1つぶんの記録の行
const log = (pi, e) => { const v = view[pi]; for (const l of lines(e)) { l.i = v.n++; v.log.push(l); } if (v.log.length > LOGN + 60) v.log.splice(0, v.log.length - LOGN); };
function step(pi, now) {
  const q = play[pi];
  if (q.i < q.s.ev.length) {
    const e = q.s.ev[q.i++], v = view[pi]; v.act = e.a; if (e.el) for (const [i, el] of e.el) v.units.find(x => x.i === i).el = el; for (const [i, hp, sp, sh, mk] of e.d) { const u = v.units.find(x => x.i === i); u.hp = hp; u.sp = sp; u.sh = sh; u.mk = mk; }
    log(pi, e); on.event(pi, e); const quick = e.k === 'kill' || e.k === 'ail' || e.k === 'dot' || e.k === 'note' ? .8 : 1; q.due = Math.max(now, q.due) + q.gap * quick; if (q.i === q.s.ev.length) q.due += 500; if (e.prize != null) q.due += 2600; return;
  }
  settle(pi, q.s); play[pi] = null; const p = G.parties[pi], r = p.run;
  if (q.s.win && r.ni < r.nodes.length - 1) { r.ni++; begin(pi); return; }
  finish(pi, q.s.win, false, q.s.by);
}
function settle(pi, s) { const p = G.parties[pi], r = p.run; r.hp = s.hp; r.sp = s.sp; r.perk = s.perk || ''; if (s.tot) s.tot.forEach((t, i) => t.forEach((n, k) => { r.tot[i][k] = Math.min(1e12, r.tot[i][k] + n); })); addLoot(r.loot, s.gain); if (s.win && s.foes) for (const e of s.foes) see('beat', e); }

function gainXp(a, v) { const ups = []; if (a.lv >= MAX_LV) return ups; a.xp += v; while (a.lv < MAX_LV && a.xp >= xpNeed(a.lv)) { a.xp -= xpNeed(a.lv); a.lv++; ups.push(a.lv); } if (a.lv >= MAX_LV) a.xp = 0; return ups; }
// 周の終わり。戻り値は知らせ
function reward(pi, win) {
  const p = G.parties[pi], r = p.run, L = r.loot, news = []; G.gold = Math.min(1e12, G.gold + L.gold);
  for (const m in L.mats) { G.mats[m] = (G.mats[m] || 0) + L.mats[m]; see('seenM', +m); } for (const g in L.gear) { G.gear[g] = (G.gear[g] || 0) + L.gear[g]; see('seenG', +g); }
  for (const a of members(p)) if (a) { const b = a.lv, ups = gainXp(a, Math.round(L.xp * (1 + (stats(a).bag.経 || 0) / 100))); if (ups.length) { news.push(['up', `${a.name}がLv${a.lv}になった`]); const t = JOBS[a.job].tier; if (t < 2 && b < TIER_LV[t + 1] && a.lv >= TIER_LV[t + 1]) news.push(['big', `${a.name}が転職できる`]); } }
  addLoot(r.sum, L); r.loot = cleanLoot({});
  if (win && r.z === G.top) {
    const pc = partyCount(), cap = capacity(); G.top++; news.push(['big', `${zoneName(r.z)}を踏破した`]);
    if (G.top < ZONES) news.push(['big', `${zoneName(G.top)}へ行ける`]); if (G.top === FRONT) news.push(['big', '世界の裏側へ渡る航路が開いた']); if (G.top === ZONES) news.push(['big', '白亜の塔の最上階に着いた']);
    if (partyCount() > pc) news.push(['big', `第${partyCount()}部隊を組める`]); if (capacity() > cap) news.push(['big', `定員が${capacity()}人に増えた`]); for (const u of syncUniques()) news.push(['big', `${u.name}が応募してきた`]);
  }
  return news;
}
// 応募者は部隊が3周するたびに入れ替わる。雇用の画面を開いている間は待つ
const lost = [null, null, null, null]; // 部隊ごとに、最後に全滅した戦闘の記録
let laps = 0, hold = () => false; const setHold = f => { hold = f; };
function visitors() { if (laps >= 3 && !hold()) { laps = 0; rollCand(); } }
function finish(pi, win, early, by) {
  laps++; visitors();
  const p = G.parties[pi], r = p.run, v = view[pi]; if (!win && !early && v) lost[pi] = { z: r.z, lap: r.lap, log: v.log.filter(l => l.i >= v.from) }; const news = reward(pi, win); for (const [k, t] of news) { const e = { ...plain({ h: k === 'big' ? '知らせ' : '成長', x: t }, k, k === 'big' ? 'fanfare' : 'level'), late: true }; log(pi, e); on.event(pi, e); if (k === 'big') on.notice(t); }
  if (!p.stop && (win ? p.loop : p.retry)) { p.run = newRun(p.z, r.lap + 1, r.sum, r.lv, r.tot); setTimeout(() => save(), 0); begin(pi); play[pi].due += 1400; on.change(pi); return; }
  p.res = { win: win || !!early, laps: r.lap, z: r.z, sum: r.sum, lv: r.lv, at: r.ni, tot: r.tot, by: by || null }; p.run = null; p.stop = false; view[pi] = null; on.notice(`第${pi + 1}部隊が${win || early ? '帰ってきた' : '引き上げてきた'}`, win || early ? 'back' : 'lose'); on.change(pi); save();
}

// ---- 時計。次の出来事まで眠るので、待っている間は何も動かない ----
let timer = 0, awake = true;
function arm() { clearTimeout(timer); if (!awake) return; let d = Infinity; for (const q of play) if (q) d = Math.min(d, q.due); if (d < Infinity) timer = setTimeout(tick, Math.max(8, d - performance.now())); }
function tick() { const now = performance.now(); for (let i = 0; i < 4; i++) if (play[i] && play[i].due <= now + 12) step(i, now); arm(); }
let slept = 0;
function sleep() { if (!awake) return; awake = false; slept = performance.now(); clearTimeout(timer); }
function wake() { if (awake) return; awake = true; const d = performance.now() - slept; for (const q of play) if (q) q.due += d; arm(); }
function resume() { G.parties.forEach((p, i) => { play[i] = null; view[i] = null; if (p.run) begin(i); }); }
function halt() { clearTimeout(timer); for (let i = 0; i < 4; i++) play[i] = view[i] = null; }
// すぐ引き上げる。そこまでの戦利品は持ち帰る
function recall(pi) { const p = G.parties[pi]; if (!p.run) return; play[pi] = null; p.stop = true; finish(pi, false, true); arm(); }
return { lost, zero, setHold, visitors, play, view, listen, planLap, members, depart, newRun, scene, pace, lines, settle, gainXp, reward, sleep, wake, resume, halt, recall };
});
