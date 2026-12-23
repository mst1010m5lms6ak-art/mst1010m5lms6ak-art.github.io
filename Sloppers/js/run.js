// 冒険の進行。1周の組み立て、場面ごとの処理、再生の時計、獲得品の受け渡し。
// 番号は味方が 0〜4、敵が 5〜8。出撃したら、撤退するまで周を重ねる
SL('run', ['rules', 'state', 'battle'], ({ rng, newSeed, WORLD, zr, zk, zoneName, zoneEnemies, zoneBoss, matName, MOVES, FIND_FX, weather, teamOf, item, itemIds, dropOf, stats, lapXp, lapGold, xpNeed, MAX_LV, ZONES, FRONT, JOBS, TIER_LV }, { G, byId, cleanLoot, see, save, SIZE }, { fight, advUnit, enemyUnit, marks }) => {
const LOGN = 600; // さかのぼって読める行数
const now = { play: null, view: null }; // play = 再生中の出来事、view = 画面に出す状態
let on = { event() {}, change() {}, notice() {}, lap() {} };
const listen = h => { on = { ...on, ...h }; };
const DROP = 2; // ボスが固有装備を落とす確率（%）
const RARE = 2.5; // 戦闘1回ごとにレアエネミーが出る確率（%）
const REST = .3; // 休息で戻るHPの割合。倒れた者も起き上がる
const LEAD = 50; // 飲み物を取った後、次の戦闘の始まりにたまっているCT（%）
const RICH = { gold: 2.2, mats: 2, share: .6 }; // お金と素材の量の倍率、控えの冒険者が得るEXPの割合
const STONE = { boss: 2, rare: 6, box: 4, clear: 30 }; // 召喚石。ボス勝利（50%）・レアエネミー・宝箱（12%）・区の初めての踏破
const plain = (r, k, s) => ({ r: { ...r, k }, k, a: -1, d: [], s, n: [] });
const mix = (a, b) => (Math.imul(a ^ (b * 0x9E3779B1), 2654435761) ^ (a >>> 13)) >>> 0;
const addLoot = (a, b) => { a.gold += b.gold; a.xp += b.xp; a.stone += b.stone; for (const k of ['mats', 'gear']) for (const i in b[k]) a[k][i] = (a[k][i] || 0) + b[k][i]; };

// 戦闘6〜8回のあいだに採取・宝箱・休息を2〜3回はさみ、最後にボス
function planLap(R) { const n = 6 + R.int(3), o = Array(n).fill('B'); const ex = ['G', 'T', 'G', 'T']; for (let i = ex.length - 1; i > 0; i--) { const j = R.int(i + 1); [ex[i], ex[j]] = [ex[j], ex[i]]; } for (const e of ex.slice(0, 1 + R.int(2))) o.splice(1 + R.int(o.length - 1), 0, e); o.splice((o.length >> 1) + R.int(2), 0, 'R'); o.push('X'); return o; }
const fights = ns => ns.filter(c => c === 'B').length;
const members = p => p.mem.map(id => id ? byId(id) : null);
const bonus = (p, k) => members(p).reduce((s, a) => s + (a ? stats(a).bag[k] || 0 : 0), 0);

const FIVE = [0, 1, 2, 3, 4], zero = () => FIVE.map(() => [0, 0, 0]); // 1人ずつの 与えた・治した・受けた
function depart() {
  const p = G.party; if (p.run || !p.mem.some(Boolean) || p.z > G.top) return false;
  p.fell = null; p.run = newRun(p.z, 1, cleanLoot({}), p.mem, members(p).map(a => a ? a.lv : 0)); now.view = null; begin(); on.change(); return true;
}
function newRun(z, lap, sum, mem, lv = [0, 0, 0, 0, 0], tot = zero()) { const seed = newSeed(); return { z, lap, seed, nodes: planLap(rng(seed)), ni: 0, mem: mem.slice(), hp: [1, 1, 1, 1, 1], loot: cleanLoot({}), sum, lv, tot, perk: '' }; }

// 今の場面を計算して再生列を作る
function scene(r) {
  const type = r.nodes[r.ni], R = rng(mix(r.seed, r.ni + 1)), w = WORLD[zr(r.z)], ms = members(r), out = { type, ev: [], units: [], gain: cleanLoot({}), hp: r.hp.slice(), win: true, perk: r.perk }, sky = weather(r.z, r.seed), team = teamOf(ms);
  const party = []; ms.forEach((a, i) => { if (a) party.push(advUnit(a, i, r.hp[i], team)); });
  const face = u => ({ i: u.i, name: u.name, el: u.el, mh: u.st[0], hp: u.hp, g: 0, sh: u.shield, mk: marks(u), boss: !!u.boss, rare: !!u.rare, rl: u.role });
  if (type === 'B' || type === 'X') {
    const es = zoneEnemies(r.z), foes = [], rare = type === 'B' && r.z > 0 && R.chance(RARE); out.perk = ''; for (const k of { 砥: ['atk', 'int'], 守: ['def', 'res'], 軽: ['spd'] }[r.perk] || []) for (const u of party) if (u.hp > 0) u.up[k] = 5;
    if (type === 'X') { foes.push(enemyUnit(zoneBoss(r.z), r.z, SIZE)); if (zk(r.z) !== 4) foes.push(enemyUnit(R.pick(es), r.z, SIZE + 1)); }
    else if (rare) foes.push(enemyUnit(w.R, r.z, SIZE)); else { const n = r.z === 0 ? 2 : 2 + R.int(3); const pack = 2.75 / n; for (let i = 0; i < n; i++) { const u = enemyUnit(R.pick(es), r.z, SIZE + i); if (n === 4) { u.st = u.st.map((v, k) => k < 1 ? Math.round(v * pack) : v * (k === 2 || k === 4 ? .82 : 1)); u.hp = u.st[0]; } foes.push(u); } }
    const cnt = {}; for (const u of foes) cnt[u.name] = (cnt[u.name] || 0) + 1; const k = {}; for (const u of foes) if (cnt[u.name] > 1) { const b = u.name; k[b] = (k[b] || 0) + 1; u.name = b + 'ＡＢＣＤ'[k[b] - 1]; }
    out.units = [...party, ...foes].map(face); out.foes = foes.map(u => u.eid);
    const f = fight(party, foes, mix(r.seed, r.ni + 77), { boss: type === 'X', sky, lead: r.perk === '飲' ? LEAD : 0, moves: MOVES, head: type === 'X' ? 'ボス戦' : rare ? 'レアエネミー' : `バトル${fights(r.nodes.slice(0, r.ni + 1))}/${fights(r.nodes)}` });
    out.ev = f.ev; out.win = f.win; out.tot = zero(); for (const e of f.ev) for (const [i, n, k] of e.n) { if (e.a > -1 && e.a < SIZE) { if (k === 'd' && i >= SIZE) out.tot[e.a][0] += n; else if (k === 'h' && i < SIZE) out.tot[e.a][1] += n; } if (k === 'd' && i < SIZE) out.tot[i][2] += n; } if (!f.win) { const hurt = {}; for (const e of f.ev) if (e.a >= SIZE) for (const [i, n, k] of e.n) if (i < SIZE && k === 'd') hurt[e.a] = (hurt[e.a] || 0) + n; const w = Object.keys(hurt).sort((a, b) => hurt[b] - hurt[a])[0]; if (w) out.by = [out.foes[w - SIZE], hurt[w]]; } out.turn = f.turn; for (const u of party) out.hp[u.i] = u.hp / u.st[0];
    if (f.win) {
      const n = fights(r.nodes), part = type === 'X' ? .4 : .6 / n; out.gain.xp = Math.round(lapXp(r.z) * part); out.gain.gold = Math.round(lapGold(r.z) * part * RICH.gold * (1 + bonus(r, '金') / 100));
      out.gain.stone = type === 'X' ? (R.chance(50) ? STONE.boss : 0) : rare ? STONE.rare : 0; if (rare) { out.gain.gold += Math.round(lapGold(r.z) * 1.5); give(out.gain, r.z, 8); } give(out.gain, r.z, (type === 'X' ? 2 : 1) + (R.chance(40) ? 1 : 0) + luck(r, R)); if (zk(r.z) && R.chance(30)) give(out.gain, r.z - 1, 1);
      if (type === 'X' && R.chance(DROP)) { const id = dropOf(r.z); out.gain.gear[id] = 1; out.ev.push({ ...plain({ h: '固有装備', x: `${item(id).name}を獲得` }, 'rare', 'rare'), prize: id }); }
      out.ev[f.ev.length - 1].r.x = [`EXP${out.gain.xp}`, `${out.gain.gold}G`, ...(out.gain.stone ? [`召喚石×${out.gain.stone}`] : []), ...Object.entries(out.gain.mats).map(([m, n]) => `${matName(+m)}×${n}`)].join('　');
    }
  } else {
    out.units = party.map(face); const live = ms.filter((a, i) => a && r.hp[i] > 0), who = (R.pick(live.length ? live : ms.filter(Boolean))).name, m = matName(r.z), say = (h, t, k, s) => out.ev.push(plain({ h, x: t.replace('{a}', who).replace('{m}', m) }, k, s));
    if (type === 'G') { say('採取', R.pick(w.g), 'spot', 'gather'); const n = (2 + R.int(3)) * RICH.mats + luck(r, R); give(out.gain, r.z, n, 1); say('獲得', `${m}×${n}`, 'get');
      // 採取物。区ごとに1つ決まっていて、その場で効く
      const [fn, fk] = w.f[zk(r.z)]; let x = FIND_FX[fk]; if (fk === '食') { for (const u of party) if (u.hp > 0) { u.hp = Math.min(u.st[0], u.hp + Math.round(u.st[0] * .15)); out.hp[u.i] = u.hp / u.st[0]; } } else if (fk === '値') { out.gain.gold = Math.round(lapGold(r.z) * 1.2); x = `${out.gain.gold}Gで売却`; } else if (fk === '材') { give(out.gain, r.z, 3); x = `${m}×${3 * RICH.mats}を追加獲得`; } else out.perk = fk;
      out.ev.push({ ...plain({ h: '採取物', x: `${fn}　${x}` }, 'get', 'heal'), d: party.map(u => [u.i, u.hp, 0, '']) }); }
    else if (type === 'T') {
      say('宝箱', R.pick(w.t), 'spot', 'chest'); const x = R();
      if (x < .14) { const rr = zk(r.z) < 2 && zr(r.z) ? zr(r.z) - 1 : zr(r.z), id = R.pick(itemIds(R.int(3), rr)); out.gain.gear[id] = 1; say('獲得', item(id).name, 'rare', 'rare'); }
      else if (x < .26) { out.gain.stone = STONE.box; say('獲得', `召喚石×${STONE.box}`, 'rare', 'rare'); }
      else if (x < .6) { const g = Math.round(lapGold(r.z) * (.8 + R() * .8)); out.gain.gold = g; say('獲得', `${g}G`, 'get'); }
      else { const n = (2 + R.int(2)) * RICH.mats + luck(r, R); give(out.gain, r.z, n, 1); say('獲得', `${m}×${n}`, 'get'); }
    } else { say('休息', R.pick(w.r), 'spot'); for (const u of party) { u.hp = Math.min(u.st[0], u.hp + Math.round(u.st[0] * REST)); out.hp[u.i] = u.hp / u.st[0]; } say('回復', '味方全体のHPが30%回復', 'heal', 'heal'); out.ev[1].d = party.map(u => [u.i, u.hp, 0, '']); }
  }
  return out;
}
const give = (g, m, n, k = RICH.mats) => { if (n > 0) g.mats[m] = (g.mats[m] || 0) + n * k; };
const luck = (p, R) => { const b = bonus(p, '材'); return Math.floor(b / 100) + (R.chance(b % 100) ? 1 : 0); };

// 1場面の長さ。長い戦いは詰め、短い戦いは間を取る
function pace(s) { const n = s.ev.length; if (s.type === 'X') return Math.max(430, Math.min(1200, 30000 / n)); if (s.type === 'B') return Math.max(430, Math.min(1150, 17500 / n)); return 1900; }
// 出来事ごとの待ち時間。戦闘では、全体の長さの半分を行動に、残り半分をCTゲージがたまる時間に比例して割り当てる
const QUICK = { kill: 1, ail: 1, dot: 1, note: 1 };
function waits(s) { const gap = pace(s), sum = s.ev.reduce((t, e) => t + (e.dt || 0), 0); return s.ev.map(e => sum ? gap * (QUICK[e.k] ? .45 : .55) + Math.min(1300, (e.dt || 0) / sum * gap * s.ev.length * .45) : gap); }

function begin(rest = 900) {
  const r = G.party.run, s = scene(r), t = performance.now(), old = now.view;
  now.play = { s, i: 0, wait: waits(s), due: t + rest };
  const v = now.view = { from: old ? old.n : 0, sky: weather(r.z, r.seed), z: r.z, lap: r.lap, nodes: r.nodes, ni: r.ni, units: s.units, log: old ? old.log : [], n: old ? old.n : 0, type: s.type, act: -1, ct: null };
  if (s.foes) for (const e of s.foes) see('seenE', e);
  if (r.ni === 0) { log(plain({ h: `${r.lap}周目`, x: `${zoneName(r.z)}　${v.sky ? v.sky.n : '晴れ'}` }, 'lap')); v.from = v.n; }
  on.event(null); arm();
}
const lines = e => [...(e.p || []), e.r, ...(e.x || [])]; // 出来事1つぶんの記録の行
const log = e => { const v = now.view; for (const l of lines(e)) { l.i = v.n++; v.log.push(l); } if (v.log.length > LOGN + 60) v.log.splice(0, v.log.length - LOGN); };
function step(t) {
  const q = now.play;
  if (q.i < q.s.ev.length) {
    const e = q.s.ev[q.i++], v = now.view, at = i => v.units.find(x => x.i === i); v.act = e.a; if (e.el) for (const [i, el] of e.el) at(i).el = el; for (const [i, hp, sh, mk] of e.d) { const u = at(i); u.hp = hp; u.sh = sh; u.mk = mk; }
    q.due = Math.max(t, q.due) + q.wait[q.i - 1]; if (e.f) { v.ct = { f: e.f, c: e.c || e.f, t0: t, ms: q.due - t }; for (const [i, g] of v.ct.c) at(i).g = g; } // CTゲージは f から c まで、次の番が来る時刻に合わせて動く
    log(e); on.event(e); if (q.i === q.s.ev.length) q.due += 500; if (e.prize != null) q.due += 2600; return;
  }
  settle(q.s); now.play = null; const r = G.party.run;
  if (q.s.win && r.ni < r.nodes.length - 1) { r.ni++; begin(); return; }
  finish(q.s.win, false, q.s.by);
}
function settle(s, r = G.party.run) { r.hp = s.hp; r.perk = s.perk || ''; if (s.tot) s.tot.forEach((t, i) => t.forEach((n, k) => { r.tot[i][k] = Math.min(1e12, r.tot[i][k] + n); })); addLoot(r.loot, s.gain); if (s.win && s.foes) for (const e of s.foes) see('beat', e); }

function gainXp(a, v) { const ups = []; if (a.lv >= MAX_LV) return ups; a.xp += v; while (a.lv < MAX_LV && a.xp >= xpNeed(a.lv)) { a.xp -= xpNeed(a.lv); a.lv++; ups.push(a.lv); } if (a.lv >= MAX_LV) a.xp = 0; return ups; }
// 周の終わり。戻り値は知らせ
function reward(win) {
  const r = G.party.run, L = r.loot, news = []; G.gold = Math.min(1e12, G.gold + L.gold); G.stone = Math.min(1e7, G.stone + L.stone);
  for (const m in L.mats) { G.mats[m] = (G.mats[m] || 0) + L.mats[m]; see('seenM', +m); } for (const g in L.gear) { G.gear[g] = (G.gear[g] || 0) + L.gear[g]; see('seenG', +g); }
  for (const a of G.adv) { const main = r.mem.includes(a.id), b = a.lv, ups = gainXp(a, Math.round(L.xp * (main ? 1 + (stats(a).bag.経 || 0) / 100 : RICH.share))); if (main && ups.length) { news.push(['up', `${a.name}　Lv${b}→${a.lv}`]); const t = JOBS[a.job].tier; if (t < 2 && b < TIER_LV[t + 1] && a.lv >= TIER_LV[t + 1]) news.push(['big', `${a.name}が転職可能`]); } }
  addLoot(r.sum, L); r.loot = cleanLoot({});
  if (win && r.z === G.top) {
    G.top++; G.stone += STONE.clear; r.sum.stone += STONE.clear; news.push(['big', `${zoneName(r.z)}を踏破　召喚石×${STONE.clear}`]);
    if (G.top < ZONES) news.push(['big', `${zoneName(G.top)}を解放`]); if (G.top === FRONT) news.push(['big', '裏世界への航路が開かれた']); if (G.top === ZONES) news.push(['big', '白亜の塔、最上階に到達']);
  }
  return news;
}
// 次に向かう区。行き先を変えていればそこへ。進軍なら踏破のたびに次の区へ、全滅したら1つ前の区へ下がる
function onward(win) { const p = G.party, r = p.run; if (p.z !== r.z) return p.z; return p.z = win ? (p.hold ? r.z : Math.min(r.z + 1, G.top, ZONES - 1)) : Math.max(0, r.z - 1); }
function finish(win, early, by) {
  const p = G.party, r = p.run, L = r.loot, news = reward(win); for (const [k, t] of news) { const e = { ...plain({ h: k === 'big' ? '通知' : 'レベルアップ', x: t }, k, k === 'big' ? 'fanfare' : 'level'), late: true }; log(e); on.event(e); if (k === 'big') on.notice(t); }
  if (early) { p.run = null; now.play = now.view = null; on.change(); save(); return r; }
  if (win) p.fell = null; else p.fell = by ? { z: r.z, by } : null;
  const z = onward(win); on.lap({ win, z: r.z, next: z, lap: r.lap, loot: L, by, ups: news.filter(n => n[0] === 'up').length });
  if (!p.mem.some(Boolean)) p.mem = r.mem.slice(); p.run = newRun(z, r.lap + 1, r.sum, p.mem, p.mem.map((id, i) => id === r.mem[i] ? r.lv[i] : byId(id)?.lv || 0), p.mem.map((id, i) => id === r.mem[i] ? r.tot[i] : [0, 0, 0])); setTimeout(() => save(), 0); begin(win ? 2600 : 4200); on.change();
}

// ---- 時計。次の出来事まで眠るので、待っている間は何も動かない ----
let timer = 0, awake = true, slept = 0;
function arm() { clearTimeout(timer); if (awake && now.play) timer = setTimeout(tick, Math.max(8, now.play.due - performance.now())); }
function tick() { const t = performance.now(); if (now.play && now.play.due <= t + 12) step(t); arm(); }
function sleep() { if (!awake) return; awake = false; slept = performance.now(); clearTimeout(timer); }
function wake() { if (awake) return; awake = true; if (now.play) now.play.due += performance.now() - slept; arm(); }
function halt() { clearTimeout(timer); now.play = now.view = null; }
function resume() { halt(); if (G.party.run) begin(); }
// 撤退。そこまでの獲得品は持ち帰る。戻り値は終えた冒険の中身
function recall() { if (!G.party.run) return null; const r = finish(false, true); arm(); return r; }
return { zero, STONE, RICH, waits, now, listen, planLap, members, depart, newRun, scene, pace, lines, settle, gainXp, reward, onward, sleep, wake, resume, halt, recall };
});
