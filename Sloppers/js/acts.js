// プレイヤーの操作が進行データに与える変化。画面からも自動プレイの検証からもここを通す。
SL('acts', ['rules', 'state'], ({ item, zr, pathTo, recipe, canWear, power, canOpen, nextJobs, TIER_LV, JOBS, board, skillsOf, rng, newSeed, refLv, makeAdv, makeUnique, RAR_RATE, RAR_NAMED, U_RAR, lapGold }, { G, byId, busy, worn, see, SIZE, CAPACITY }) => {
const owned = id => G.gear[id] || 0;
const free = id => owned(id) - worn(id);

// 装備
function equip(a, slot, id) { if (id != null && (!canWear(a, id) || Math.floor(id / 1000) !== slot || free(id) < (a.eq[slot] === id ? 0 : 1))) return false; a.eq[slot] = id; return true; }
function autoEquip(a) { let ch = false; for (let k = 0; k < 3; k++) { const now = a.eq[k]; let best = now, bp = power(a); for (const s in G.gear) { const id = +s; if (Math.floor(id / 1000) !== k || id === now || free(id) < 1 || !canWear(a, id)) continue; a.eq[k] = id; const p = power(a) + (k === 2 ? item(id).r * 3 : 0); if (p > bp) { bp = p; best = id; } } a.eq[k] = best; if (best !== now) ch = true; }
  // 同じ土地の3つをそろえたほうが強ければ、そちらにする
  const by = {}; for (const s in G.gear) { const id = +s, k = Math.floor(id / 1000); if ((free(id) > 0 || a.eq[k] === id) && canWear(a, id)) ((by[item(id).r] ??= [[], [], []])[k]).push(id); } let top = null, tp = power(a); const now = a.eq.slice();
  for (const r in by) if (by[r].every(l => l.length)) { by[r].forEach((l, k) => { let bi = l[0], bp = -1; for (const id of l) { a.eq[k] = id; const p = power(a); if (p > bp) { bp = p; bi = id; } } a.eq[k] = bi; }); const p = power(a); if (p > tp) { tp = p; top = a.eq.slice(); } a.eq = now.slice(); } if (top) { a.eq = top; ch = true; } return ch; }

// 製造
const boss = id => item(id).uniq >= 0; // ボスだけが落とす固有装備
const short = id => recipe(id).m.find(([m, n]) => (G.mats[m] || 0) < n)?.[0] ?? -1; // 足りない素材。なければ -1
const lack = id => { const r = recipe(id); return boss(id) || r.gold > G.gold || r.m.some(([m, n]) => (G.mats[m] || 0) < n); };
function craft(id) { if (lack(id)) return false; const r = recipe(id); G.gold -= r.gold; for (const [m, n] of r.m) { G.mats[m] -= n; if (!G.mats[m]) delete G.mats[m]; } G.gear[id] = owned(id) + 1; see('seenG', id); return true; }
const sellPrice = id => Math.round(recipe(id).gold * .3 / 10) * 10;
const kept = id => G.keep.includes(id);
function keep(id) { const i = G.keep.indexOf(id); if (i < 0) G.keep.push(id); else G.keep.splice(i, 1); }
function sell(id) { if (free(id) < 1 || kept(id)) return false; if (!--G.gear[id]) delete G.gear[id]; G.gold += sellPrice(id); return true; }

// 素材の交換。渡す素材が先の土地の物ほど少なく済む。もらえるのは、一度でも持ち帰った素材だけ
const rate = (give, want) => Math.max(2, Math.min(12, 3 + zr(want) - zr(give)));
const givers = want => Object.keys(G.mats).map(Number).filter(m => m !== want).sort((x, y) => G.mats[y] / rate(y, want) - G.mats[x] / rate(x, want)).slice(0, 12);
function trade(give, want, n) { const c = rate(give, want) * n; if (give === want || !G.seenM.includes(want) || !Number.isInteger(n) || n < 1 || (G.mats[give] || 0) < c) return false; G.mats[give] -= c; if (!G.mats[give]) delete G.mats[give]; G.mats[want] = (G.mats[want] || 0) + n; return true; }

// 才能と転職
function openCell(a, t, at) { if (!canOpen(a, t, at)) return false; a.open[t].push(at); return true; }
// 狙ったマスまで、近い道を順に開ける
function openPath(a, t, at) { const l = pathTo(a, t, at); if (!l.length || !l.every(c => openCell(a, t, c))) return false; return true; }
// 点が続くかぎり、その職に合うスキルとパッシブを優先して開ける
function autoBoard(a) { let n = 0; for (let g = 0; g < 200; g++) { let best = null, bv = -1; for (let t = 0; t <= JOBS[a.job].tier; t++) for (const c of board(a)[t].values()) if (canOpen(a, t, c.at)) { const v = (c.good ? 6 : 0) + c.links.filter(l => { const o = board(a)[t].get(l); return o.good && !a.open[t].includes(l); }).length * 2 + t * 3 + (c.p ? 1 : 0); if (v > bv) { bv = v; best = [t, c.at]; } } if (!best || !openCell(a, ...best)) break; n++; } return n; }
const canPromote = a => JOBS[a.job].tier < 2 && a.lv >= TIER_LV[JOBS[a.job].tier + 1];
function promote(a, job) { if (!canPromote(a) || !nextJobs(a).includes(job)) return false; a.job = job; for (let k = 0; k < 2; k++) if (a.eq[k] != null && !canWear(a, a.eq[k])) a.eq[k] = null; return true; }

// スキルの入切。切ったスキルは戦闘で選ばれない
function toggle(a, name) { const i = a.off.indexOf(name); if (i >= 0) a.off.splice(i, 1); else if (skillsOf(a).some(x => x.s.name === name)) a.off.push(name); return i >= 0; }

// ---- 召喚 ----
// 1回で石10。10回召喚は、最後の1回までにSR以上がなければ、最後がSR以上に決まる
const COST = 10, SURE = 2;
function rollRar(R, min = 0) { const sum = RAR_RATE.slice(min).reduce((a, b) => a + b, 0); let x = R() * sum; for (let i = min; i < 7; i++) if ((x -= RAR_RATE[i]) <= 0) return i; return min; }
const canSummon = n => G.stone < COST * n ? 'stone' : G.adv.length + n > CAPACITY ? 'full' : 'ok';
// 戻り値は結果の列 [{ a: 冒険者, dup: 欠片になったか }]。召喚した冒険者は、そのまま仲間に加わる
function summon(n) {
  if (canSummon(n) !== 'ok') return null; G.stone -= COST * n; const R = rng(newSeed()), out = [], lv = Math.max(1, Math.round(refLv(Math.max(0, G.top - 1)) * .75)), used = new Set(G.adv.map(a => a.name)); let high = false;
  for (let i = 0; i < n; i++) {
    const rar = rollRar(R, n >= 10 && i === n - 1 && !high ? SURE : 0), l = Math.max(1, lv + R.int(3) - 1), named = rar > 2 && R.chance(RAR_NAMED) ? U_RAR.map((r, u) => u).filter(u => U_RAR[u] === rar) : []; high = high || rar >= SURE;
    if (named.length) { const u = R.pick(named), dup = G.adv.some(a => a.u === u), a = makeUnique(u, l, dup ? 0 : G.nid++); if (dup) G.shard[u] = (G.shard[u] || 0) + 1; else G.adv.push(a); out.push({ a, dup }); }
    else { const a = makeAdv(R, l, null, G.nid++, used, rar); G.adv.push(a); out.push({ a, dup: false }); }
  }
  return out;
}
// 送還。レアリティに応じたGと引き換えに、元の世界へ還す。ロック中と編成中の者は還せない
const BACK = [.15, .3, .7, 2, 5, 12, 30];
const backGold = a => Math.round(lapGold(G.top) * BACK[a.rar] / 10) * 10;
const canBack = a => !!a && !a.lock && !busy(a.id) && G.adv.length > 1;
function sendBack(id) { const a = byId(id); if (!canBack(a)) return 0; const g = backGold(a); G.gold += g; G.adv = G.adv.filter(x => x.id !== id); G.sets = G.sets.map(s => { const m = s && s.filter(x => x !== id); return m && m.length ? m : null; }); return g; }
const spares = rar => G.adv.filter(a => a.rar <= rar && a.u < 0 && canBack(a)); // まとめて還せる者
// 編成。探索中に変えた分は、次の周から効く
function place(slot, id) { const m = G.party.mem, k = id ? m.indexOf(id) : -1; if (k >= 0) m[k] = m[slot]; m[slot] = id; }
const canLeave = slot => G.party.mem.filter(Boolean).length > 1 || !G.party.mem[slot];
function autoParty() { // 戦力順に選ぶ。回復役がいれば1人は入れる
  const l = G.adv.slice().sort((a, b) => power(b) - power(a)), m = l.slice(0, SIZE), heal = a => JOBS[a.job].line === 3; if (!m.some(heal)) { const h = l.find(heal); if (h && m.length === SIZE) m[SIZE - 1] = h; }
  const now = G.party.mem.slice(), ids = m.map(a => a.id), stay = now.map(id => ids.includes(id) ? id : 0), rest = ids.filter(id => !stay.includes(id)); G.party.mem = stay.map(id => id || rest.shift() || 0); return G.party.mem.some((id, i) => id !== now[i]);
}
function keepSet(i) { const m = G.party.mem.filter(Boolean); if (!m.length) return false; G.sets[i] = m; return true; }
function callSet(i) { const s = G.sets[i]; if (!s) return false; G.party.mem = Array.from({ length: SIZE }, (_, k) => s[k] || 0); return true; }
return { rate, givers, trade, openPath, keepSet, callSet, owned, free, equip, autoEquip, boss, short, lack, craft, sellPrice, kept, keep, sell, openCell, autoBoard, canPromote, promote, toggle, COST, canSummon, summon, backGold, canBack, sendBack, spares, place, canLeave, autoParty };
});
