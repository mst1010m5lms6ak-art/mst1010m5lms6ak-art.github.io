// プレイヤーの操作が進行データに与える変化。画面からも自動プレイの検証からもここを通す。
SL('acts', ['rules', 'state'], ({ item, zr, pathTo, recipe, canWear, power, canOpen, nextJobs, TIER_LV, JOBS, hirePrice, lapGold, board, freePts, skillsOf, ZONES }, { G, byId, partyOf, worn, capacity, rollCand, see }) => {
const owned = id => G.gear[id] || 0;
const free = id => owned(id) - worn(id);
const busy = a => { const i = partyOf(a.id); return i >= 0 && !!G.parties[i].run; };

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
// 点が続くかぎり、その職に合う技とパッシブを優先して開ける
function autoBoard(a) { let n = 0; for (let g = 0; g < 200; g++) { let best = null, bv = -1; for (let t = 0; t <= JOBS[a.job].tier; t++) for (const c of board(a)[t].values()) if (canOpen(a, t, c.at)) { const v = (c.good ? 6 : 0) + c.links.filter(l => { const o = board(a)[t].get(l); return o.good && !a.open[t].includes(l); }).length * 2 + t * 3 + (c.p ? 1 : 0); if (v > bv) { bv = v; best = [t, c.at]; } } if (!best || !openCell(a, ...best)) break; n++; } return n; }
const canPromote = a => JOBS[a.job].tier < 2 && a.lv >= TIER_LV[JOBS[a.job].tier + 1];
function promote(a, job) { if (!canPromote(a) || !nextJobs(a).includes(job)) return false; a.job = job; for (let k = 0; k < 2; k++) if (a.eq[k] != null && !canWear(a, a.eq[k])) a.eq[k] = null; return true; }

// 技の入切。切った技は戦闘で選ばれない
function toggle(a, name) { const i = a.off.indexOf(name); if (i >= 0) a.off.splice(i, 1); else if (skillsOf(a).some(x => x.s.name === name)) a.off.push(name); return i >= 0; }

// 雇用と解雇
const price = a => hirePrice(a, Math.min(ZONES - 1, G.top));
const rerollPrice = () => Math.round(lapGold(Math.min(ZONES - 1, G.top)) * (.3 + Math.min(59, G.top) * .02) / 10) * 10;
function hire(id) { const i = G.cand.findIndex(c => c.id === id); if (i < 0) return 'gone'; const a = G.cand[i], p = price(a); if (G.adv.length >= capacity()) return 'full'; if (G.gold < p) return 'gold'; G.gold -= p; G.cand.splice(i, 1); G.adv.push(a); return 'ok'; }
function reroll() { const p = rerollPrice(); if (G.gold < p) return false; G.gold -= p; rollCand(); return true; }
function dismiss(id) { const a = byId(id); if (!a || a.lock || busy(a) || G.adv.length <= 1) return false; const p = partyOf(id); if (p >= 0) G.parties[p].mem = G.parties[p].mem.map(m => m === id ? 0 : m); G.adv = G.adv.filter(x => x.id !== id); G.sets = G.sets.map(s => { const m = s && s.filter(x => x !== id); return m && m.length ? m : null; }); return true; }

// 編成。派遣中の部隊からは動かせない
function place(pi, slot, id) { const p = G.parties[pi]; if (p.run) return false; const from = id ? partyOf(id) : -1; if (from >= 0 && G.parties[from].run) return false; const old = p.mem[slot]; if (from >= 0) { const k = G.parties[from].mem.indexOf(id); G.parties[from].mem[k] = from === pi ? old : 0; } p.mem[slot] = id; return true; }
// 編成帳。4つまで残せる。ほかの部隊で派遣中の者は動かせないので、その席は空く
function keepSet(pi, i) { const m = G.parties[pi].mem.filter(Boolean); if (!m.length) return false; G.sets[i] = m; return true; }
function callSet(pi, i) { const s = G.sets[i]; if (!s || G.parties[pi].run) return -1; for (let k = 0; k < 4; k++) place(pi, k, 0); let miss = 0; s.forEach((id, k) => { if (!place(pi, k, id)) miss++; }); return miss; }
return { rate, givers, trade, openPath, keepSet, callSet, owned, free, busy, equip, autoEquip, boss, short, lack, craft, sellPrice, kept, keep, sell, openCell, autoBoard, canPromote, promote, toggle, price, rerollPrice, hire, reroll, dismiss, place };
});
