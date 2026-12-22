// プレイヤーの操作が進行データに与える変化。画面からも自動プレイの検証からもここを通す。
import { item, recipe, canWear, power, canOpen, nextJobs, TIER_LV, JOBS, hirePrice, lapGold, board, freePts, skillsOf, ZONES } from './rules.js';
import { G, byId, partyOf, worn, capacity, rollCand, see } from './state.js';

export const owned = id => G.gear[id] || 0;
export const free = id => owned(id) - worn(id);
export const busy = a => { const i = partyOf(a.id); return i >= 0 && !!G.parties[i].run; };

// 装備
export function equip(a, slot, id) { if (id != null && (!canWear(a, id) || Math.floor(id / 1000) !== slot || free(id) < (a.eq[slot] === id ? 0 : 1))) return false; a.eq[slot] = id; return true; }
export function autoEquip(a) { let ch = false; for (let k = 0; k < 3; k++) { const now = a.eq[k]; let best = now, bp = power(a); for (const s in G.gear) { const id = +s; if (Math.floor(id / 1000) !== k || id === now || free(id) < 1 || !canWear(a, id)) continue; a.eq[k] = id; const p = power(a) + (k === 2 ? item(id).r * 3 : 0); if (p > bp) { bp = p; best = id; } } a.eq[k] = best; if (best !== now) ch = true; } return ch; }

// 製造
export const boss = id => item(id).uniq >= 0; // ボスだけが落とす固有装備
export const short = id => recipe(id).m.find(([m, n]) => (G.mats[m] || 0) < n)?.[0] ?? -1; // 足りない素材。なければ -1
export const lack = id => { const r = recipe(id); return boss(id) || r.gold > G.gold || r.m.some(([m, n]) => (G.mats[m] || 0) < n); };
export function craft(id) { if (lack(id)) return false; const r = recipe(id); G.gold -= r.gold; for (const [m, n] of r.m) { G.mats[m] -= n; if (!G.mats[m]) delete G.mats[m]; } G.gear[id] = owned(id) + 1; see('seenG', id); return true; }
export const sellPrice = id => Math.round(recipe(id).gold * .3 / 10) * 10;
export const kept = id => G.keep.includes(id);
export function keep(id) { const i = G.keep.indexOf(id); if (i < 0) G.keep.push(id); else G.keep.splice(i, 1); }
export function sell(id) { if (free(id) < 1 || kept(id)) return false; if (!--G.gear[id]) delete G.gear[id]; G.gold += sellPrice(id); return true; }

// 才能と転職
export function openCell(a, t, at) { if (!canOpen(a, t, at)) return false; a.open[t].push(at); return true; }
// 点が続くかぎり、その職に合う技とパッシブを優先して開ける
export function autoBoard(a) { let n = 0; for (let g = 0; g < 200; g++) { let best = null, bv = -1; for (let t = 0; t <= JOBS[a.job].tier; t++) for (const c of board(a)[t].values()) if (canOpen(a, t, c.at)) { const v = (c.good ? 6 : 0) + c.links.filter(l => { const o = board(a)[t].get(l); return o.good && !a.open[t].includes(l); }).length * 2 + t * 3 + (c.p ? 1 : 0); if (v > bv) { bv = v; best = [t, c.at]; } } if (!best || !openCell(a, ...best)) break; n++; } return n; }
export const canPromote = a => JOBS[a.job].tier < 2 && a.lv >= TIER_LV[JOBS[a.job].tier + 1];
export function promote(a, job) { if (!canPromote(a) || !nextJobs(a).includes(job)) return false; a.job = job; for (let k = 0; k < 2; k++) if (a.eq[k] != null && !canWear(a, a.eq[k])) a.eq[k] = null; return true; }

// 技の入切。切った技は戦闘で選ばれない
export function toggle(a, name) { const i = a.off.indexOf(name); if (i >= 0) a.off.splice(i, 1); else if (skillsOf(a).some(x => x.s.name === name)) a.off.push(name); return i >= 0; }

// 雇用と解雇
export const price = a => hirePrice(a, Math.min(ZONES - 1, G.top));
export const rerollPrice = () => Math.round(lapGold(Math.min(ZONES - 1, G.top)) * (.3 + Math.min(59, G.top) * .02) / 10) * 10;
export function hire(id) { const i = G.cand.findIndex(c => c.id === id); if (i < 0) return 'gone'; const a = G.cand[i], p = price(a); if (G.adv.length >= capacity()) return 'full'; if (G.gold < p) return 'gold'; G.gold -= p; G.cand.splice(i, 1); G.adv.push(a); return 'ok'; }
export function reroll() { const p = rerollPrice(); if (G.gold < p) return false; G.gold -= p; rollCand(); return true; }
export function dismiss(id) { const a = byId(id); if (!a || a.lock || busy(a) || G.adv.length <= 1) return false; const p = partyOf(id); if (p >= 0) G.parties[p].mem = G.parties[p].mem.map(m => m === id ? 0 : m); G.adv = G.adv.filter(x => x.id !== id); return true; }

// 編成。派遣中の部隊からは動かせない
export function place(pi, slot, id) { const p = G.parties[pi]; if (p.run) return false; const from = id ? partyOf(id) : -1; if (from >= 0 && G.parties[from].run) return false; const old = p.mem[slot]; if (from >= 0) { const k = G.parties[from].mem.indexOf(id); G.parties[from].mem[k] = from === pi ? old : 0; } p.mem[slot] = id; return true; }
