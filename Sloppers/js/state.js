// 進行データの入れ物、検査、保存と控え。外から来たデータは必ず clean() を通す。
SL('state', ['rules', 'data-talents'], ({ rng, newSeed, NAMES, skillsOf, makeAdv, makeUnique, apRank, U_RAR, JOBS, UNIQUES, TRAITS, ZONES, MAX_LV, ENEMIES, validItem, canWear, board, spentPts, START }, { OLD_SKILLS }) => {
const G = {}; // 進行データ本体
const VERSION = 4; // 1〜3 = 前の版。clean() が今の形へ直す
const SIZE = 5, CAPACITY = 100; // パーティの人数と、仲間にできる人数

function fresh() {
  const R = rng(newSeed()), used = new Set(), adv = [0, 1, 3, 4, 2].map((j, i) => { const a = makeAdv(R, 1, j, i + 1, used, 1); a.el = ['炎', '無', '水', '光', '風'][i]; return a; });
  return { v: VERSION, gold: 400, stone: 100, shard: {}, mats: { 0: 6, 1: 4 }, gear: {}, adv, nid: 6, top: 0, party: { mem: [1, 2, 3, 4, 5], z: 0, hold: false, run: null, fell: null }, sets: [null, null, null, null], beat: [], seenE: [], seenM: [0, 1], seenG: [], keep: [], set: { bgm: true, se: true, vb: 5, vs: 7 } };
}
const byId = id => G.adv.find(a => a.id === id) || null;
const inParty = id => G.party.mem.includes(id), busy = id => inParty(id) || !!G.party.run?.mem.includes(id); // busy = 編成中か、今まさに戦っている
const worn = id => G.adv.reduce((s, a) => s + a.eq.filter(e => e === id).length, 0);
const openZone = z => z <= G.top && z < ZONES;
const see = (k, id) => { if (!G[k].includes(id)) G[k].push(id); };

// 前の版のスキル名は、番号にした表で今の名前へ引き当てる
const hash = s => { let x = 2166136261; for (const c of s) x = Math.imul(x ^ c.codePointAt(0), 16777619); return x >>> 0; };
const newName = (n, old) => typeof n === 'string' && n.length < 16 ? OLD_SKILLS[old - 1].get(hash(n)) : undefined;
const KANA = /^[ァ-ヴー]{1,8}$/; // 冒険者の名前はカタカナだけ
// ---- 検査。知らない項目は捨て、範囲外は丸める ----
const int = (v, lo, hi, d) => Number.isInteger(v) && v >= lo && v <= hi ? v : d;
const num = (v, lo, hi, d) => typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d;
const arr = v => Array.isArray(v) ? v : [];
const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
const FIVE = [0, 1, 2, 3, 4], tot5 = v => FIVE.map(k => [0, 1, 2].map(j => Math.floor(num(arr(arr(v)[k])[j], 0, 1e12, 0))));
const lv5 = v => FIVE.map(k => int(arr(v)[k], 0, MAX_LV, 0));
function cleanAdv(a, old) {
  a = obj(a); const u = int(a.u, -1, UNIQUES.length - 1, -1), id = int(a.id, 1, 1e9, 0); if (!id) return null;
  const job = int(a.job, 0, JOBS.length - 1, 0), lv = int(a.lv, 1, MAX_LV, 1), seed = int(a.seed, 0, 4294967295, 1), el = ['炎', '水', '風', '光', '闇', '無'].includes(a.el) ? a.el : '無';
  const base = u >= 0 ? makeUnique(u, lv, id) : null, ap = Array.from({ length: 7 }, (_, i) => base ? 1 : num(arr(a.ap)[i], .86, 1.16, 1)), q = apRank({ ap });
  const rar = base ? U_RAR[u] : old ? (q >= 1.045 ? 2 : q >= 1 ? 1 : 0) : int(a.rar, 0, 6, 0); // 前の版の冒険者は、素質の高さからレアリティを決める
  const o = { id, u, rar, name: base ? base.name : typeof a.name === 'string' && KANA.test(a.name) ? a.name : NAMES[seed % NAMES.length], el: base ? base.el : el, job, lv, xp: int(a.xp, 0, 1e9, 0), ap, trait: base ? base.trait : int(a.trait, 0, TRAITS.length - 1, 0), seed: base ? base.seed : seed, open: [[], [], []], eq: [null, null, null], off: [], lock: a.lock === true };
  const B = board(o); for (let t = 0; t <= JOBS[job].tier; t++) { const want = new Set(arr(arr(a.open)[t]).filter(c => B[t].has(c))); if (want.has(START)) { const q = [START], got = new Set([START]); while (q.length) for (const l of B[t].get(q.pop()).links) if (want.has(l) && !got.has(l)) { got.add(l); q.push(l); } o.open[t] = [...got]; } }
  if (spentPts(o) > lv) o.open = [[], [], []];
  for (let k = 0; k < 3; k++) { const e = arr(a.eq)[k]; if (validItem(e) && Math.floor(e / 1000) === k && canWear(o, e)) o.eq[k] = e; }
  const has = new Set(skillsOf(o).map(x => x.s.name)); o.off = [...new Set(arr(a.off).slice(0, 80).map(n => old ? newName(n, old) : n).filter(n => has.has(n)))];
  return o;
}
function clean(d) {
  d = obj(d); if (![1, 2, 3, VERSION].includes(d.v)) return null; const old = d.v < 3 ? d.v : 0, fix = a => cleanAdv(a, old); const f = fresh(), o = { v: VERSION, gold: Math.floor(num(d.gold, 0, 1e12, 0)), mats: {}, gear: {}, top: int(d.top, 0, ZONES, 0), stone: 0, shard: {} };
  o.stone = old ? 100 + 20 * o.top : int(d.stone, 0, 1e7, 0); // 前の版からは、踏破した区の分の召喚石を渡す
  for (let u = 0; u < UNIQUES.length; u++) { const n = int(obj(d.shard)[u], 1, 1e6, 0); if (n) o.shard[u] = n; }
  for (let m = 0; m < ZONES; m++) { const n = int(obj(d.mats)[m], 1, 1e7, 0); if (n) o.mats[m] = n; }
  for (const k of Object.keys(obj(d.gear))) { const id = +k, n = int(d.gear[k], 1, 1e6, 0); if (validItem(id) && n) o.gear[id] = n; }
  const seen = new Set(), us = new Set(); o.adv = [...arr(d.adv).slice(0, CAPACITY), ...(d.v === 3 ? arr(d.cand).slice(0, 20) : [])].slice(0, CAPACITY).map(fix).filter(a => a && !seen.has(a.id) && (a.u < 0 || !us.has(a.u)) && (seen.add(a.id), us.add(a.u), true)); if (!o.adv.length) return null;
  const wn = {}; for (const a of o.adv) a.eq.forEach((e, k) => { if (e != null && (wn[e] = (wn[e] || 0) + 1) > (o.gear[e] || 0)) { wn[e]--; a.eq[k] = null; } }); // 持っている数より多くは着けられない
  o.nid = Math.max(int(d.nid, 1, 1e9, 1), ...o.adv.map(a => a.id + 1));
  // 前の版は4人ずつの4部隊。最初の部隊を引き継ぎ、空いた席はほかの部隊の者で埋める
  const ids = new Set(o.adv.map(a => a.id)), src = d.v < 4 ? obj(arr(d.parties)[0]) : obj(d.party), p = f.party, pick = l => { const m = [...new Set(arr(l).filter(x => ids.has(x)))].slice(0, SIZE); return FIVE.map(k => m[k] || 0); };
  if (d.v < 4) p.mem = pick(arr(d.parties).slice(0, 4).flatMap(q => arr(obj(q).mem))); else { const got = new Set(); p.mem = FIVE.map(k => { const m = arr(src.mem)[k]; return ids.has(m) && !got.has(m) ? (got.add(m), m) : 0; }); } if (!p.mem.some(Boolean)) p.mem = pick(o.adv.map(a => a.id));
  p.z = int(src.z, 0, Math.min(ZONES - 1, o.top), 0); p.hold = src.hold === true; const fe = obj(src.fell); if (d.v === 4 && ENEMIES.has(arr(fe.by)[0])) p.fell = { z: int(fe.z, 0, ZONES - 1, 0), by: [fe.by[0], int(fe.by[1], 0, 1e9, 0)] };
  const r = obj(src.run); if (d.v === 4 && src.run && Number.isInteger(r.seed)) { const nodes = arr(r.nodes).filter(c => typeof c === 'string' && c.length === 1 && 'BGTRX'.includes(c)).slice(0, 14), mem = pick(r.mem); if (mem.some(Boolean) && nodes.length && nodes[nodes.length - 1] === 'X') p.run = { z: int(r.z, 0, Math.min(ZONES - 1, o.top), 0), lap: int(r.lap, 1, 1e7, 1), seed: int(r.seed, 0, 4294967295, 1), nodes, ni: int(r.ni, 0, nodes.length - 1, 0), mem, hp: FIVE.map(k => num(arr(r.hp)[k], 0, 1, 1)), loot: cleanLoot(r.loot), sum: cleanLoot(r.sum), lv: lv5(r.lv), tot: tot5(r.tot), perk: ['砥', '守', '軽', '飲'].includes(r.perk) ? r.perk : '' }; }
  o.party = p;
  o.sets = [0, 1, 2, 3].map(i => { const m = [...new Set(arr(arr(d.sets)[i]).slice(0, SIZE).filter(x => ids.has(x)))]; return m.length ? m : null; }); // 編成の保存枠
  for (const [k, ok] of [['seenE', x => ENEMIES.has(x)], ['seenM', x => Number.isInteger(x) && x >= 0 && x < ZONES], ['seenG', validItem], ['keep', validItem], ['beat', x => ENEMIES.has(x)]]) o[k] = [...new Set(arr(d[k]).filter(ok))];
  const s = obj(d.set); o.set = { bgm: s.bgm !== false, se: s.se !== false, vb: int(s.vb, 0, 10, 5), vs: int(s.vs, 0, 10, 7) }; return o;
}
function cleanLoot(l) { l = obj(l); const o = { gold: Math.floor(num(l.gold, 0, 1e10, 0)), xp: Math.floor(num(l.xp, 0, 1e10, 0)), stone: int(l.stone, 0, 1e7, 0), mats: {}, gear: {} }; for (let m = 0; m < ZONES; m++) { const n = int(obj(l.mats)[m], 1, 1e6, 0); if (n) o.mats[m] = n; } for (const k of Object.keys(obj(l.gear))) { const n = int(l.gear[k], 1, 1e4, 0); if (validItem(+k) && n) o.gear[+k] = n; } return o; }

// ---- 保存。2つの枠に交互に書き、署名の合う新しいほうを読む ----
// 署名の道具が使えない開き方（鍵の付かない通信など）では、書き損じだけを見分ける簡単な検査にする
const subtle = globalThis.crypto?.subtle; let failed = () => {}; const onFail = f => { failed = f; };
let db = null, key = null, gen = 0, writing = false, again = false, wiped = false;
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
  Object.assign(G, fresh()); return any ? 'broken' : 'new';
}
async function save() {
  if (!db || wiped) return; if (writing) { again = true; return; } writing = true;
  try { const n = gen + 1, body = JSON.stringify(G), mac = subtle ? await subtle.sign('HMAC', key, te.encode(n + body)) : hash(n + body); if (!wiped) { await req(st('readwrite').put({ n, body, mac }, n % 2 ? 'a' : 'b')); gen = n; } } catch { failed(); /* 容量不足など。次の機会にまた書く */ }
  writing = false; if (again) { again = false; save(); }
}
async function wipe() { wiped = true; while (writing) await new Promise(r => setTimeout(r, 20)); await req(st('readwrite').delete('a')); await req(st('readwrite').delete('b')); }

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
return { onFail, G, VERSION, SIZE, CAPACITY, fresh, byId, inParty, busy, worn, openZone, see, clean, cleanLoot, parse, open, load, save, wipe, exportText, importText, adopt };
});
