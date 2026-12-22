// 進行データの入れ物、検査、保存と控え。外から来たデータは必ず clean() を通す。
SL('state', ['rules', 'data-talents'], ({ rng, newSeed, NAMES, skillsOf, makeAdv, makeUnique, JOBS, UNIQUES, TRAITS, ZONES, MAX_LV, WORLD, ENEMIES, validItem, canWear, board, spentPts, START, refLv, zr, zk }, { OLD_SKILLS }) => {
const G = {}; // 進行データ本体
const VERSION = 2; // 1 = 名前を付け替える前の版。clean() が今の形へ直す

function fresh() {
  const R = rng(newSeed()), used = new Set(), adv = [0, 1, 3, 4].map((j, i) => { const a = makeAdv(R, 1, j, i + 1, used); a.el = ['炎', '無', '水', '光'][i]; return a; });
  return { v: VERSION, gold: 400, mats: { 0: 6, 1: 4 }, gear: {}, adv, nid: 5, top: 0, parties: [0, 1, 2, 3].map(i => ({ mem: i ? [0, 0, 0, 0] : [1, 2, 3, 4], z: 0, loop: true, retry: false, stop: false, run: null, res: null })), cand: [], sets: [null, null, null, null], beat: [], seenE: [], seenM: [0, 1], seenG: [], keep: [], tip: 0, set: { bgm: true, se: true, vb: 5, vs: 7, vw: 0, lg: 0 } };
}
const byId = id => G.adv.find(a => a.id === id) || null;
const partyCount = () => G.top >= 7 ? 4 : G.top >= 4 ? 3 : G.top >= 2 ? 2 : 1; // top = 踏破した区の数
const capacity = () => Math.min(60, 12 + 4 * Math.floor(G.top / 5));
const partyOf = id => G.parties.findIndex(p => p.mem.includes(id));
const worn = id => G.adv.reduce((s, a) => s + a.eq.filter(e => e === id).length, 0);
const openZone = z => z <= G.top && z < ZONES;
const see = (k, id) => { if (!G[k].includes(id)) G[k].push(id); };

function rollCand() {
  const R = rng(newSeed()), lv = Math.max(1, Math.round(refLv(Math.max(0, G.top - 1)) * .75)), lines = [0, 1, 2, 3, 4, 5, 6, 7].sort(() => R() - .5).slice(0, 5);
  const used = new Set(G.adv.map(a => a.name)), list = lines.map(j => makeAdv(R, Math.max(1, lv + R.int(3) - 1), j, G.nid++, used));
  G.cand = [...waitingUniques(), ...list];
}
function waitingUniques() { return UNIQUES.map((q, u) => u).filter(u => { const z = UNIQUES[u][0] * 5 + UNIQUES[u][1]; return G.top > z && !G.adv.some(a => a.u === u); }).slice(0, 3).map(u => G.cand.find(c => c.u === u) || makeUnique(u, Math.max(1, Math.round(refLv(UNIQUES[u][0] * 5 + UNIQUES[u][1]) * .9), Math.round(refLv(Math.max(0, G.top - 1)) * .8)), G.nid++)); }
function syncUniques() { const w = waitingUniques(), had = new Set(G.cand.map(c => c.id)), add = w.filter(c => !had.has(c.id)); if (add.length) G.cand = [...add, ...G.cand]; return add; }

// 前の版の技名は、番号にした表で今の名前へ引き当てる
const hash = s => { let x = 2166136261; for (const c of s) x = Math.imul(x ^ c.codePointAt(0), 16777619); return x >>> 0; };
const newName = n => typeof n === 'string' && n.length < 16 ? OLD_SKILLS.get(hash(n)) : undefined;
const KANA = /^[ァ-ヴー]{1,8}$/; // 冒険者の名前はカタカナだけ
// ---- 検査。知らない項目は捨て、範囲外は丸める ----
const int = (v, lo, hi, d) => Number.isInteger(v) && v >= lo && v <= hi ? v : d;
const num = (v, lo, hi, d) => typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d;
const arr = v => Array.isArray(v) ? v : [];
const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
const tot4 = v => [0, 1, 2, 3].map(k => [0, 1, 2].map(j => Math.floor(num(arr(arr(v)[k])[j], 0, 1e12, 0))));
const lv4 = v => [0, 1, 2, 3].map(k => int(arr(v)[k], 0, MAX_LV, 0));
function cleanAdv(a, old) {
  a = obj(a); const u = int(a.u, -1, UNIQUES.length - 1, -1), id = int(a.id, 1, 1e9, 0); if (!id) return null;
  const job = int(a.job, 0, JOBS.length - 1, 0), lv = int(a.lv, 1, MAX_LV, 1), seed = int(a.seed, 0, 4294967295, 1), el = ['炎', '水', '風', '光', '闇', '無'].includes(a.el) ? a.el : '無';
  const base = u >= 0 ? makeUnique(u, lv, id) : null;
  const o = { id, u, name: base ? base.name : typeof a.name === 'string' && KANA.test(a.name) ? a.name : NAMES[seed % NAMES.length], el: base ? base.el : el, job, lv, xp: int(a.xp, 0, 1e9, 0), ap: Array.from({ length: 7 }, (_, i) => base ? 1 : num(arr(a.ap)[i], .86, 1.16, 1)), trait: base ? base.trait : int(a.trait, 0, TRAITS.length - 1, 0), seed: base ? base.seed : seed, open: [[], [], []], eq: [null, null, null], off: [], lock: a.lock === true };
  const B = board(o); for (let t = 0; t <= JOBS[job].tier; t++) { const want = new Set(arr(arr(a.open)[t]).filter(c => B[t].has(c))); if (want.has(START)) { const q = [START], got = new Set([START]); while (q.length) for (const l of B[t].get(q.pop()).links) if (want.has(l) && !got.has(l)) { got.add(l); q.push(l); } o.open[t] = [...got]; } }
  if (spentPts(o) > lv) o.open = [[], [], []];
  for (let k = 0; k < 3; k++) { const e = arr(a.eq)[k]; if (validItem(e) && Math.floor(e / 1000) === k && canWear(o, e)) o.eq[k] = e; }
  const has = new Set(skillsOf(o).map(x => x.s.name)); o.off = [...new Set(arr(a.off).slice(0, 80).map(n => old ? newName(n) : n).filter(n => has.has(n)))];
  return o;
}
function clean(d) {
  d = obj(d); if (d.v !== 1 && d.v !== VERSION) return null; const old = d.v === 1, fix = a => cleanAdv(a, old); const f = fresh(), o = { v: VERSION, gold: Math.floor(num(d.gold, 0, 1e12, 0)), mats: {}, gear: {}, top: int(d.top, 0, ZONES, 0), tip: int(d.tip, 0, 99, 0) };
  for (let m = 0; m < ZONES; m++) { const n = int(obj(d.mats)[m], 1, 1e7, 0); if (n) o.mats[m] = n; }
  for (const k of Object.keys(obj(d.gear))) { const id = +k, n = int(d.gear[k], 1, 1e6, 0); if (validItem(id) && n) o.gear[id] = n; }
  const seen = new Set(), us = new Set(); o.adv = arr(d.adv).slice(0, 60).map(fix).filter(a => a && !seen.has(a.id) && (a.u < 0 || !us.has(a.u)) && (seen.add(a.id), us.add(a.u), true)); if (!o.adv.length) return null;
  const wn = {}; for (const a of o.adv) a.eq.forEach((e, k) => { if (e != null && (wn[e] = (wn[e] || 0) + 1) > (o.gear[e] || 0)) { wn[e]--; a.eq[k] = null; } }); // 持っている数より多くは着けられない
  o.cand = arr(d.cand).slice(0, 12).map(fix).filter(a => a && !seen.has(a.id) && (seen.add(a.id), true)).map(a => (a.eq = [null, null, null], a));
  o.nid = Math.max(int(d.nid, 1, 1e9, 1), ...[...o.adv, ...o.cand].map(a => a.id + 1));
  const used = new Set(), ids = new Set(o.adv.map(a => a.id));
  o.parties = [0, 1, 2, 3].map(i => {
    const p = obj(arr(d.parties)[i]), q = f.parties[i]; q.mem = [0, 1, 2, 3].map(k => { const m = arr(p.mem)[k]; return ids.has(m) && !used.has(m) ? (used.add(m), m) : 0; });
    q.z = int(p.z, 0, Math.min(ZONES - 1, o.top), 0); q.loop = p.loop !== false; q.retry = p.retry === true; q.stop = p.stop === true;
    const r = obj(p.run); if (p.run && q.mem.some(Boolean) && Number.isInteger(r.seed)) { const nodes = arr(r.nodes).filter(c => 'BGTRX'.includes(c) && c.length === 1).slice(0, 14); if (nodes.length && nodes[nodes.length - 1] === 'X') q.run = { z: int(r.z, 0, Math.min(ZONES - 1, o.top), 0), lap: int(r.lap, 1, 1e7, 1), seed: int(r.seed, 0, 4294967295, 1), nodes, ni: int(r.ni, 0, nodes.length - 1, 0), hp: [0, 1, 2, 3].map(k => num(arr(r.hp)[k], 0, 1, 1)), sp: [0, 1, 2, 3].map(k => num(arr(r.sp)[k], 0, 1, 1)), loot: cleanLoot(r.loot), sum: cleanLoot(r.sum), lv: lv4(r.lv), tot: tot4(r.tot), perk: ['砥', '守', '軽'].includes(r.perk) ? r.perk : '' }; }
    if (p.res) q.res = { win: obj(p.res).win === true, laps: int(obj(p.res).laps, 0, 1e7, 1), z: int(obj(p.res).z, 0, ZONES - 1, 0), sum: cleanLoot(obj(p.res).sum), lv: lv4(obj(p.res).lv), tot: tot4(obj(p.res).tot), at: int(obj(p.res).at, 0, 13, 0), by: ENEMIES.has(arr(obj(p.res).by)[0]) ? [p.res.by[0], int(p.res.by[1], 0, 1e9, 0)] : null }; return q;
  });
  o.sets = [0, 1, 2, 3].map(i => { const m = [...new Set(arr(arr(d.sets)[i]).slice(0, 4).filter(x => ids.has(x)))]; return m.length ? m : null; }); // 編成帳
  for (const [k, ok] of [['seenE', x => ENEMIES.has(x)], ['seenM', x => Number.isInteger(x) && x >= 0 && x < ZONES], ['seenG', validItem], ['keep', validItem], ['beat', x => ENEMIES.has(x)]]) o[k] = [...new Set(arr(d[k]).filter(ok))];
  const s = obj(d.set); o.set = { bgm: s.bgm !== false, se: s.se !== false, vb: int(s.vb, 0, 10, 5), vs: int(s.vs, 0, 10, 7), vw: int(s.vw, 0, 3, 0), lg: int(s.lg, 0, 1, 0) }; return o;
}
function cleanLoot(l) { l = obj(l); const o = { gold: Math.floor(num(l.gold, 0, 1e10, 0)), xp: Math.floor(num(l.xp, 0, 1e10, 0)), mats: {}, gear: {} }; for (let m = 0; m < ZONES; m++) { const n = int(obj(l.mats)[m], 1, 1e6, 0); if (n) o.mats[m] = n; } for (const k of Object.keys(obj(l.gear))) { const n = int(l.gear[k], 1, 1e4, 0); if (validItem(+k) && n) o.gear[+k] = n; } return o; }

// ---- 保存。2つの枠に交互に書き、署名の合う新しいほうを読む ----
// 署名の道具が使えない開き方（鍵の付かない通信など）では、書き損じだけを見分ける簡単な検査にする
const subtle = globalThis.crypto?.subtle; let failed = () => {}; const onFail = f => { failed = f; };
let db = null, key = null, gen = 0, busy = false, again = false, wiped = false;
const te = new TextEncoder(), td = new TextDecoder();
const req = r => new Promise((ok, ng) => { r.onsuccess = () => ok(r.result); r.onerror = () => ng(r.error); });
const st = mode => db.transaction('s', mode).objectStore('s');
const guard = (k, v) => k === '__proto__' || k === 'constructor' || k === 'prototype' ? undefined : v;
const parse = t => JSON.parse(t, guard);
async function open() {
  db = await new Promise((ok, ng) => { const r = indexedDB.open('sloppers', 1); r.onupgradeneeded = () => r.result.createObjectStore('s'); r.onsuccess = () => ok(r.result); r.onerror = () => ng(r.error); });
  if (subtle) key = await req(st('readonly').get('key'));
  if (subtle && !key) { key = await subtle.generateKey({ name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']); await req(st('readwrite').put(key, 'key')); }
  try { await navigator.storage?.persist?.(); } catch { /* 断られても保存はできる */ }
}
async function load() {
  const got = []; let any = false;
  for (const k of ['a', 'b']) { const r = await req(st('readonly').get(k)); if (!r) continue; any = true; try { if (subtle ? await subtle.verify('HMAC', key, r.mac, te.encode(r.n + r.body)) : r.mac === hash(r.n + r.body)) got.push(r); } catch { /* 壊れた枠は使わない */ } }
  got.sort((x, y) => y.n - x.n);
  for (const r of got) { try { const o = clean(parse(r.body)); if (o) { gen = r.n; Object.assign(G, o); return 'ok'; } } catch { /* 次の枠へ */ } }
  Object.assign(G, fresh()); rollCand(); return any ? 'broken' : 'new';
}
async function save() {
  if (!db || wiped) return; if (busy) { again = true; return; } busy = true;
  try { const n = gen + 1, body = JSON.stringify(G), mac = subtle ? await subtle.sign('HMAC', key, te.encode(n + body)) : hash(n + body); if (!wiped) { await req(st('readwrite').put({ n, body, mac }, n % 2 ? 'a' : 'b')); gen = n; } } catch { failed(); /* 容量不足など。次の機会にまた書く */ }
  busy = false; if (again) { again = false; save(); }
}
async function wipe() { wiped = true; while (busy) await new Promise(r => setTimeout(r, 20)); await req(st('readwrite').delete('a')); await req(st('readwrite').delete('b')); }

// ---- 控え（ファイル） ----
const HEAD = 'SLOPPERS1';
async function fileKey() { const m = await subtle.importKey('raw', te.encode('縦穴の底に置いてきた合鍵'), 'HKDF', false, ['deriveKey']); return subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: te.encode(HEAD), info: te.encode('控え') }, m, { name: 'HMAC', hash: 'SHA-256', length: 256 }, false, ['sign', 'verify']); }
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
const un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function exportText() { if (!subtle) return null; const body = te.encode(JSON.stringify(G)), mac = new Uint8Array(await subtle.sign('HMAC', await fileKey(), body)); return `${HEAD}.${b64(mac)}.${b64(body)}`; }
async function importText(t) {
  if (!subtle || typeof t !== 'string' || t.length > 3e6) return null; const p = t.trim().split('.'); if (p.length !== 3 || p[0] !== HEAD) return null;
  try { const mac = un64(p[1]), body = un64(p[2]); if (!await subtle.verify('HMAC', await fileKey(), mac, body)) return null; return clean(parse(td.decode(body))); } catch { return null; }
}
function adopt(o) { for (const k of Object.keys(G)) delete G[k]; Object.assign(G, o); }
return { onFail, G, VERSION, fresh, byId, partyCount, capacity, partyOf, worn, openZone, see, rollCand, syncUniques, clean, cleanLoot, parse, open, load, save, wipe, exportText, importText, adopt };
});
