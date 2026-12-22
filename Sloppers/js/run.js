// 派遣の進行。1周の組み立て、場面ごとの処理、再生の時計、戦利品の受け渡し。
import { rng, newSeed, WORLD, zr, zk, zoneName, zoneEnemies, zoneBoss, matName, item, itemIds, dropOf, stats, lapXp, lapGold, xpNeed, MAX_LV, ZONES, FRONT, JOBS, TIER_LV } from './rules.js';
import { G, byId, partyCount, rollCand, syncUniques, cleanLoot, see, capacity, save } from './state.js';
import { fight, advUnit, enemyUnit, marks } from './battle.js';

const LOGN = 600; // さかのぼって読める行数
export const play = [null, null, null, null];  // 再生中の出来事
export const view = [null, null, null, null];  // 画面に出す状態
let on = { event() {}, change() {}, notice() {} };
export const listen = h => { on = { ...on, ...h }; };
const DROP = 2; // ボスが固有装備を落とす確率（%）
const mix = (a, b) => (Math.imul(a ^ (b * 0x9E3779B1), 2654435761) ^ (a >>> 13)) >>> 0;
const addLoot = (a, b) => { a.gold += b.gold; a.xp += b.xp; for (const k of ['mats', 'gear']) for (const i in b[k]) a[k][i] = (a[k][i] || 0) + b[k][i]; };

export function planLap(R) { const n = 3 + R.int(3), o = Array(n).fill('B'); const ex = ['G', 'T', 'R', 'G', 'T']; for (let i = ex.length - 1; i > 0; i--) { const j = R.int(i + 1); [ex[i], ex[j]] = [ex[j], ex[i]]; } for (const e of ex.slice(0, 2 + R.int(2))) o.splice(1 + R.int(o.length), 0, e); o.push('X'); return o; }
export const members = p => p.mem.map(id => id ? byId(id) : null);
const bonus = (p, k) => members(p).reduce((s, a) => s + (a ? stats(a).bag[k] || 0 : 0), 0);

export function depart(pi) {
  const p = G.parties[pi]; if (p.run || pi >= partyCount() || !p.mem.some(Boolean) || p.z > G.top) return false;
  p.res = null; p.stop = false; p.run = newRun(p.z, 1, cleanLoot({}), members(p).map(a => a ? a.lv : 0)); view[pi] = null; begin(pi); on.change(pi); return true;
}
export function newRun(z, lap, sum, lv = [0, 0, 0, 0]) { const seed = newSeed(); return { z, lap, seed, nodes: planLap(rng(seed)), ni: 0, hp: [1, 1, 1, 1], sp: [1, 1, 1, 1], loot: cleanLoot({}), sum, lv }; }

// 今の場面を計算して再生列を作る
export function scene(p) {
  const r = p.run, type = r.nodes[r.ni], R = rng(mix(r.seed, r.ni + 1)), w = WORLD[zr(r.z)], ms = members(p), out = { type, ev: [], units: [], gain: cleanLoot({}), hp: r.hp.slice(), sp: r.sp.slice(), win: true };
  const party = []; ms.forEach((a, i) => { if (a) party.push(advUnit(a, i, r.hp[i], r.sp[i])); });
  const face = u => ({ i: u.i, name: u.name, el: u.el, mh: u.st[0], ms: u.st[1], hp: u.hp, sp: u.sp, sh: u.shield, mk: marks(u), boss: !!u.boss, rl: u.role });
  if (type === 'B' || type === 'X') {
    const es = zoneEnemies(r.z), foes = [];
    if (type === 'X') { foes.push(enemyUnit(zoneBoss(r.z), r.z, 4)); if (zk(r.z) !== 4) foes.push(enemyUnit(R.pick(es), r.z, 5)); }
    else { const n = r.z === 0 ? 2 : 2 + R.int(3); const pack = 2.75 / n; for (let i = 0; i < n; i++) { const u = enemyUnit(R.pick(es), r.z, 4 + i); if (n === 4) { u.st = u.st.map((v, k) => k < 1 ? Math.round(v * pack) : v * (k === 2 || k === 4 ? .82 : 1)); u.hp = u.st[0]; } foes.push(u); } }
    const cnt = {}; for (const u of foes) cnt[u.name] = (cnt[u.name] || 0) + 1; const k = {}; for (const u of foes) if (cnt[u.name] > 1) { const b = u.name; k[b] = (k[b] || 0) + 1; u.name = b + 'ＡＢＣＤ'[k[b] - 1]; }
    out.units = [...party, ...foes].map(face); out.foes = foes.map(u => u.boss ? zoneBoss(r.z).id : es.find(e => u.name.startsWith(e.name)).id);
    const f = fight(party, foes, mix(r.seed, r.ni + 77), { boss: type === 'X', intro: type === 'X' ? `${foes[0].name}が待っていた` : undefined });
    out.ev = f.ev; out.win = f.win; if (!f.win) { const hurt = {}; for (const e of f.ev) if (e.a > 3) for (const [i, n, k] of e.n) if (i < 4 && k === 'd') hurt[e.a] = (hurt[e.a] || 0) + n; const w = Object.keys(hurt).sort((a, b) => hurt[b] - hurt[a])[0]; if (w) out.by = [out.foes[w - 4], hurt[w]]; } out.turn = f.turn; for (const u of party) { out.hp[u.i] = u.hp / u.st[0]; out.sp[u.i] = u.sp / u.st[1]; }
    if (f.win) {
      const n = r.nodes.filter(c => c === 'B').length, part = type === 'X' ? .4 : .6 / n; out.gain.xp = Math.round(lapXp(r.z) * part); out.gain.gold = Math.round(lapGold(r.z) * part * .8 * (1 + bonus(p, '金') / 100));
      give(out.gain, r.z, (type === 'X' ? 2 : 1) + (R.chance(40) ? 1 : 0) + luck(p, R)); if (zk(r.z) && R.chance(30)) give(out.gain, r.z - 1, 1);
      if (type === 'X' && R.chance(DROP)) { const id = dropOf(r.z); out.gain.gear[id] = 1; out.ev.push({ t: `${foes[0].name}が${item(id).name}を落とした`, k: 'rare', a: -1, d: [], s: 'rare', n: [] }); }
      out.ev[f.ev.length - 1].x = [[`経験値${out.gain.xp}と${out.gain.gold}銭`, 'get'], ...Object.entries(out.gain.mats).map(([m, n]) => [`${matName(+m)}を${n}つ拾った`, 'get'])];
    }
  } else {
    out.units = party.map(face); const live = ms.filter((a, i) => a && r.hp[i] > 0), who = (R.pick(live.length ? live : ms.filter(Boolean))).name, m = matName(r.z), say = (t, k, s) => out.ev.push({ t: t.replace('{a}', who).replace('{m}', m), k, a: -1, d: [], s, n: [] });
    if (type === 'G') { say(R.pick(['足元に何かある', '手分けして探す', '使えそうな場所だ', '静かなうちに集める']), 'walk'); say(R.pick(w.g), 'gather', 'gather'); const n = 2 + R.int(3) + luck(p, R); give(out.gain, r.z, n); say(`${m}を${n}つ手に入れた`, 'get'); }
    else if (type === 'T') {
      say(R.pick(['箱がある', '誰も手をつけていない箱だ', '鍵のかかった箱を見つけた']), 'walk'); say(R.pick(w.t), 'chest', 'chest'); const x = R();
      if (x < .14) { const rr = zk(r.z) < 2 && zr(r.z) ? zr(r.z) - 1 : zr(r.z), id = R.pick(itemIds(R.int(3), rr)); out.gain.gear[id] = 1; say(`${item(id).name}が入っていた`, 'rare', 'rare'); }
      else if (x < .5) { const g = Math.round(lapGold(r.z) * (.25 + R() * .3)); out.gain.gold = g; say(`${g}銭を分けた`, 'get'); }
      else { const n = 2 + R.int(2) + luck(p, R); give(out.gain, r.z, n); say(`${m}を${n}つ手に入れた`, 'get'); }
    } else { say(R.pick(['一息入れる', '少し休む', '見張りを立てて休む']), 'rest'); say(R.pick(w.r), 'rest'); say(R.pick(['荷物を背負い直す', '行こう、と誰かが言う', '休んだ気はしない', '休憩終わり']), 'walk'); }
  }
  return out;
}
const give = (g, m, n) => { if (n > 0) g.mats[m] = (g.mats[m] || 0) + n; };
const luck = (p, R) => { const b = bonus(p, '材'); return Math.floor(b / 100) + (R.chance(b % 100) ? 1 : 0); };

// 1場面の長さ。長い戦いは詰め、短い戦いは間を取る
export function pace(s) { const n = s.ev.length; if (s.type === 'X') return Math.max(430, Math.min(1150, 27000 / n)); if (s.type === 'B') return Math.max(430, Math.min(1050, 14500 / n)); return 1500; }

function begin(pi) {
  const p = G.parties[pi], s = scene(p), now = performance.now(), old = view[pi];
  play[pi] = { s, i: 0, gap: pace(s), due: now + 900 };
  view[pi] = { z: p.run.z, lap: p.run.lap, nodes: p.run.nodes, ni: p.run.ni, units: s.units, log: old ? old.log : [], n: old ? old.n : 0, type: s.type, act: -1 };
  if (s.foes) for (const e of s.foes) see('seenE', e);
  if (p.run.ni === 0) { const e = { t: `${zoneName(p.run.z)}　${p.run.lap}周目`, k: 'lap' }; log(pi, e); }
  on.event(pi, null); arm();
}
export const lines = e => [...(e.p || []), [e.t, e.k], ...(e.x || [])]; // 出来事1つぶんの記録の行
const log = (pi, e) => { const v = view[pi]; v.log.push(...lines(e)); v.n += lines(e).length; if (v.log.length > LOGN + 60) v.log.splice(0, v.log.length - LOGN); };
function step(pi, now) {
  const q = play[pi];
  if (q.i < q.s.ev.length) {
    const e = q.s.ev[q.i++], v = view[pi]; v.act = e.a; for (const [i, hp, sp, sh, mk] of e.d) { const u = v.units.find(x => x.i === i); u.hp = hp; u.sp = sp; u.sh = sh; u.mk = mk; }
    log(pi, e); on.event(pi, e); const quick = e.k === 'kill' || e.k === 'ail' || e.k === 'dot' || e.k === 'note' ? .8 : 1; q.due = Math.max(now, q.due) + q.gap * quick; if (q.i === q.s.ev.length) q.due += 500; return;
  }
  settle(pi, q.s); play[pi] = null; const p = G.parties[pi], r = p.run;
  if (q.s.win && r.ni < r.nodes.length - 1) { r.ni++; begin(pi); return; }
  finish(pi, q.s.win, false, q.s.by);
}
export function settle(pi, s) { const p = G.parties[pi], r = p.run; r.hp = s.hp; r.sp = s.sp; addLoot(r.loot, s.gain); if (s.win && s.foes) for (const e of s.foes) see('beat', e); }

export function gainXp(a, v) { const ups = []; if (a.lv >= MAX_LV) return ups; a.xp += v; while (a.lv < MAX_LV && a.xp >= xpNeed(a.lv)) { a.xp -= xpNeed(a.lv); a.lv++; ups.push(a.lv); } if (a.lv >= MAX_LV) a.xp = 0; return ups; }
// 周の終わり。戻り値は知らせ
export function reward(pi, win) {
  const p = G.parties[pi], r = p.run, L = r.loot, news = []; G.gold = Math.min(1e12, G.gold + L.gold);
  for (const m in L.mats) { G.mats[m] = (G.mats[m] || 0) + L.mats[m]; see('seenM', +m); } for (const g in L.gear) { G.gear[g] = (G.gear[g] || 0) + L.gear[g]; see('seenG', +g); }
  for (const a of members(p)) if (a) { const b = a.lv, ups = gainXp(a, Math.round(L.xp * (1 + (stats(a).bag.経 || 0) / 100))); if (ups.length) { news.push(['up', `${a.name}がLv${a.lv}になった`]); const t = JOBS[a.job].tier; if (t < 2 && b < TIER_LV[t + 1] && a.lv >= TIER_LV[t + 1]) news.push(['big', `${a.name}が転職できる`]); } }
  addLoot(r.sum, L); r.loot = cleanLoot({});
  if (win && r.z === G.top) {
    const pc = partyCount(), cap = capacity(); G.top++; news.push(['big', `${zoneName(r.z)}を踏破した`]);
    if (G.top < ZONES) news.push(['big', `${zoneName(G.top)}へ行ける`]); if (G.top === FRONT) news.push(['big', '縦穴の底が抜けた。その下に裏がある']); if (G.top === ZONES) news.push(['big', '裏の底に着いた。もう下はない']);
    if (partyCount() > pc) news.push(['big', `第${partyCount()}部隊を組める`]); if (capacity() > cap) news.push(['big', `定員が${capacity()}人に増えた`]); for (const u of syncUniques()) news.push(['big', `${u.name}が応募してきた`]);
  }
  return news;
}
function finish(pi, win, early, by) {
  const p = G.parties[pi], r = p.run, news = reward(pi, win), v = view[pi]; for (const [k, t] of news) { const e = { t, k, a: -1, d: [], n: [], s: k === 'big' ? 'fanfare' : 'level', late: true }; log(pi, e); on.event(pi, e); if (k === 'big') on.notice(t); }
  if (!p.stop && (win ? p.loop : p.retry)) { p.run = newRun(p.z, r.lap + 1, r.sum, r.lv); setTimeout(() => save(), 0); begin(pi); play[pi].due += 1400; on.change(pi); return; }
  p.res = { win: win || !!early, laps: r.lap, z: r.z, sum: r.sum, lv: r.lv, at: r.ni, by: by || null }; p.run = null; p.stop = false; view[pi] = null; rollCand(); on.notice(`第${pi + 1}部隊が${win || early ? '帰ってきた' : '引き上げてきた'}`, win || early ? 'back' : 'lose'); on.change(pi); save();
}

// ---- 時計。次の出来事まで眠るので、待っている間は何も動かない ----
let timer = 0, awake = true;
function arm() { clearTimeout(timer); if (!awake) return; let d = Infinity; for (const q of play) if (q) d = Math.min(d, q.due); if (d < Infinity) timer = setTimeout(tick, Math.max(8, d - performance.now())); }
function tick() { const now = performance.now(); for (let i = 0; i < 4; i++) if (play[i] && play[i].due <= now + 12) step(i, now); arm(); }
let slept = 0;
export function sleep() { if (!awake) return; awake = false; slept = performance.now(); clearTimeout(timer); }
export function wake() { if (awake) return; awake = true; const d = performance.now() - slept; for (const q of play) if (q) q.due += d; arm(); }
export function resume() { G.parties.forEach((p, i) => { play[i] = null; view[i] = null; if (p.run) begin(i); }); }
export function halt() { clearTimeout(timer); for (let i = 0; i < 4; i++) play[i] = view[i] = null; }
// すぐ引き上げる。そこまでの戦利品は持ち帰る
export function recall(pi) { const p = G.parties[pi]; if (!p.run) return; play[pi] = null; p.stop = true; finish(pi, false, true); arm(); }
