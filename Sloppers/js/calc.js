'use strict';
/* ===== 成長と能力の計算 ===== */
(() => {
  const S = SLP, { rnd } = S;
  const LVMAX = 9999;
  /* レベルの伸び。Lv9999で約3200万倍 */
  const P = lv => Math.pow((9 + lv) / 10, 2.5);
  /* 次のLvまでの経験値と、推奨Lの1周で得る経験値 */
  const need = lv => Math.pow(lv + 3, 4) / 32;
  const levelsPer = L => 0.36 + L * 0.0022 + 0.6 * Math.exp(-L / 14);
  const stageXp = L => need(L) * levelsPer(L);
  const RMUL = [1, 1.03, 1.07, 1.11, 1.16, 1.21, 1.27];
  const HPK = 3.2;
  /* 装備1点の基礎値 */
  const PART = [{ atk: 13, int: 13 }, { hp: 42, def: 9, res: 9 }, { hp: 16, atk: 4, int: 4, def: 3, res: 3 }];
  const ENHMAX = 30;
  const gearStat = g => { const k = P(g.il) * S.RGEAR[g.r] * (1 + g.e * 0.05), o = {}; for (const s in PART[g.s]) o[s] = PART[g.s][s] * k * (s === 'hp' ? HPK : 1); return o; };
  const affText = a => { const [n] = S.AFFIX[a[0]]; return `${n}+${a[1]}%`; };
  /* 冒険者1人の能力と、戦闘に渡す内容を作る。inst={lv,tal,lim,tr,uw,tips} */
  const build = (c, inst, gears) => {
    const cb = S.CLS[c.cls][1], rm = S.RMOD[c.race], k = P(inst.lv) * RMUL[c.rar], tal = inst.tal || [0, 0, 0], uw = inst.uw || 0, uwm = uw ? 1.06 + uw * 0.04 : 1;
    const m = x => 1 + (rm[x] || 0) / 100;
    const base = { hp: cb[0] * HPK * k * m('hp') * (1 + tal[0] / 100) * uwm, atk: cb[1] * k * m('atk') * (1 + tal[1] / 100) * uwm, int: cb[3] * k * m('int') * (1 + tal[1] / 100) * uwm, def: cb[2] * k * m('def') * (1 + tal[2] / 100) * uwm, res: cb[4] * k * m('res') * (1 + tal[2] / 100) * uwm, spd: cb[5] * m('spd'), avd: cb[6] + (rm.avd || 0), crt: cb[7] + (rm.crt || 0), crd: cb[8] };
    /* 型と違う攻撃能力は、機械技師以外では伸びない */
    const x = { hp: 0, atk: 0, def: 0, int: 0, res: 0, spd: 0, avd: 0, crt: 0, crd: 0, brk: 0, heal: 0, el: 0, dot: 0, ail: 0, cut: 0 }, pas = [], sets = {};
    for (const g of gears || []) if (g) {
      /* 素質は装備の伸びにも効く */
      const v = gearStat(g); for (const s in v) base[s] += v[s] * (1 + (s === 'hp' ? tal[0] : s === 'atk' || s === 'int' ? tal[1] : tal[2]) / 100);
      for (const [a, n] of g.a) if (a === 'pow') { x.atk += n; x.int += n; } else if (a === 'grd') { x.def += n; x.res += n; } else x[a] += n;
      sets[g.set] = (sets[g.set] || 0) + 1;
    }
    const setOn = [];
    for (const id in sets) { const d = S.SMAP[id]; if (!d) continue; if (sets[id] >= 2) { pas.push(S.parsePas(d.two)); setOn.push([d, 2]); } if (sets[id] >= 3) { pas.push(S.parsePas(d.three)); setOn.push([d, 3]); } }
    pas.push(S.parsePas(c.p[1]));
    if (uw) pas.push(S.parsePas(c.w[1], 1 + (uw - 1) * 0.15));
    (inst.tr || []).forEach((v, i) => { if (v != null && i < (inst.lim || 0)) pas.push(S.parsePas(S.TRAIT[c.cls][i * 2 + v][1])); });
    for (const t of inst.tips || []) if (t != null && S.TIPS[t]) pas.push(S.parsePas(S.TIPS[t].dsl));
    return {
      id: c.id, name: c.name, el: c.el, race: c.race, cls: c.cls, type: c.type, lv: inst.lv, rank: 0, base, xmod: x, pas, sets: setOn,
      basic: { name: '通常攻撃', cd: 0, cl: S.parse('e1 d100 b10') }, sk: [c.a, c.b].map(z => ({ name: z[0], cd: z[1], cl: S.parse(z[2]) }))
    };
  };
  /* 表示用の能力（自分に掛かる常時効果まで含む） */
  const view = u => {
    const x = { ...u.xmod }; for (const p of u.pas) for (const m of p.mods) { if (m.only && ![u.el, u.race, u.cls].includes(m.only)) continue; for (const k in m.v) x[k] += m.v[k]; }
    const b = u.base, o = {}; for (const k of ['hp', 'atk', 'def', 'int', 'res']) o[k] = b[k] * (1 + x[k] / 100); o.spd = b.spd * (1 + x.spd / 100); o.avd = Math.min(60, b.avd + x.avd); o.crt = Math.min(90, b.crt + x.crt); o.crd = b.crd + x.crd; o.x = x; return o;
  };
  /* 総合の強さ。編成や並べ替えに使う */
  const power = u => { const v = view(u), a = u.type === 'm' ? v.int : v.atk; return Math.pow(a * (1 + v.crt / 100 * (v.crd / 100 - 1)) * v.spd / 100 * (1 + (v.x.brk + v.x.heal + v.x.el) / 500), 0.6) * Math.pow(v.hp * (v.def + v.res) / 2 / 100 / (1 - v.avd / 100), 0.2) * 6; };

  /* ---------- 敵 ---------- */
  /* そのLvで味方が装備・素質から得ているはずの倍率 */
  const expect = L => { const t = Math.log10(Math.max(1, L)); return 1.08 + 0.2 * t + 1.9 * Math.pow(Math.max(0, t - 1.7), 1.6); };
  const RHP = [0.4, 1.15, 3.7, 13, 40], RAT = [1.22, 1.55, 1.85, 1.95, 1.7], RDF = [0.85, 0.95, 1.05, 1.1, 1.1];
  const TIER_P = ['', 'self: hp+5', 'self: spd+5|every4: self +atkUp 20 2', 'self: spd+8 ail+15|every4: self +atkUp 25 2; self cl1'];
  const foe = (id, L, o = {}) => {
    const f = S.FOES[id], cb = S.CLS[f.cls][1], k = P(L) * expect(L), R = f.rank, e = o.ease || 1, md = o.mod || {};
    const at = 33 * k * RAT[R] * e * (o.atk || 1), type = f.cls === 'wi' || f.cls === 'pr' ? 'm' : f.cls === 'me' && (f.el === 'water' || f.el === 'light') ? 'm' : 'p';
    const base = { hp: (cb[0] * 0.5 + 50) * HPK * k * RHP[R] * e * (o.hp || 1), atk: at * (0.6 + cb[1] / 80), int: at * (0.6 + cb[3] / 80), def: cb[2] * k * RDF[R], res: cb[4] * k * RDF[R], spd: cb[5] * (R >= 2 ? 1.1 : 0.94), avd: cb[6] * 0.5, crt: cb[7] * 0.8, crd: 150 };
    const pas = [S.parsePas(f.p)]; if (o.tier) pas.push(S.parsePas(TIER_P[o.tier]));
    const n = R >= 2 ? (o.tier == null || o.tier > 0 ? 3 : 2) : f.sk.length;
    return { id, name: f.name, foe: 1, el: f.el, race: f.race, cls: f.cls, type, lv: L, rank: R, base, xmod: md, pas, basic: { name: '通常攻撃', cd: 0, cl: S.parse('e1 d100') }, sk: f.sk.slice(0, n).map(z => ({ name: z[0], cd: z[1], cl: S.parse(z[2]) })) };
  };

  /* ---------- 出撃先 ---------- */
  /* 階級ごとの推奨Lv。12土地×10区画を等比で並べる */
  const TIER_L = [[1, 200], [215, 900], [940, 3000], [3080, 9999]], TIERS = ['並', '険', '凶', '極'];
  const stageLv = (t, land, z) => { const i = (land * 10 + z) / 119, [a, b] = TIER_L[t]; return t === 0 ? Math.round(1 + 13 * (Math.pow(16.31, i) - 1)) : Math.round(a * Math.pow(b / a, i)); };
  const mainWaves = (t, land, z) => {
    const L = stageLv(t, land, z), F = S.LANDS[land].foes, r = S.seeded(1000 * t + land * 37 + z * 7 + 5), early = land === 0 && t === 0;
    const o = { tier: t, ease: early ? 0.6 + z * 0.03 : 1 }, mk = id => foe(id, L, o), pool = F.slice(0, Math.min(4, early ? 2 + (z >> 1) : 4));
    const w = n => Array.from({ length: n }, () => mk(pool[Math.floor(r() * pool.length)])); const n = early && z < 4 ? 2 : 3;
    if (z === 9) return [w(n), w(3), [mk(F[5])]];
    if (z === 4) return [w(n), w(n), [mk(F[4]), ...w(early ? 0 : 1)]];
    return [w(Math.min(n, 2 + (z > 2 ? 1 : 0))), w(n), z % 3 === 2 && !early ? [mk(F[4]), ...w(1)] : w(n + (t > 0 ? 1 : 0))];
  };
  const evLv = i => [10, 30, 70, 150, 320, 700, 1500, 3200, 6000, 9999][i];
  const drLv = i => [20, 50, 110, 220, 450, 900, 1800, 3500, 6500, 9999][i];
  const rdLv = i => [40, 100, 200, 420, 850, 1700, 3200, 5200, 7500, 9999][i];
  const eventWaves = (ev, i) => { const o = { mod: ev.mod, tier: Math.min(3, i >> 2) }, L = evLv(i), m = n => Array.from({ length: n }, (_, j) => foe(ev.foes[(j + n) % ev.foes.length], L, o)); return [m(3), m(3), [foe(ev.boss, L, o), ...m(1)]]; };
  const drillWaves = (d, i) => {
    const r = S.seeded(d.id.length * 91 + d.id.charCodeAt(3) * 7 + i * 13), L = drLv(i), ids = Object.keys(S.FOES), m0 = ids.filter(k => S.FOES[k].rank === 0), m1 = ids.filter(k => S.FOES[k].rank === 1);
    /* 不利な属性ばかりにならないよう、間の属性に合わせて敵を選ぶ */
    const ok = k => !d.el || S.BEATS[S.FOES[k].el] !== d.el; const a = m0.filter(ok), b = m1.filter(ok), o = { ease: 0.92, tier: Math.min(3, i >> 2) }, w = n => Array.from({ length: n }, () => foe(a[Math.floor(r() * a.length)], L, o));
    return [w(3), w(3), [foe(b[Math.floor(r() * b.length)], L, o), ...w(1)]];
  };
  const raidWaves = (rd, i) => [[foe(rd.id, rdLv(i), { tier: Math.min(3, i >> 2) })]];
  const wbWaves = (w, L) => [[foe(w.id, L, { hp: 1.5 })]];
  /* 闘技場。順位ごとに決まった4人組 */
  const arenaLv = n => Math.round(12 * Math.pow(9999 / 12, (100 - n) / 99));
  const arenaTeam = n => {
    const r = S.seeded(n * 977 + 3), L = arenaLv(n), rk = Math.min(6, Math.floor((100 - n) / 16)), used = new Set(), out = [];
    const slots = [['kn'], ['wa', 'as', 'ar'], ['wi', 'me', 'ar'], ['pr']];
    for (const sl of slots) { let p = S.CHARS.filter(c => sl.includes(c.cls) && !used.has(c.id) && Math.abs(c.rar - rk) <= 2); if (!p.length) p = S.CHARS.filter(c => sl.includes(c.cls)); const c = p[Math.floor(r() * p.length)]; used.add(c.id); out.push(c); }
    return { n, L, team: out, name: ARENA_N[Math.floor(r() * ARENA_N.length)] + ARENA_S[Math.floor(r() * ARENA_S.length)] };
  };
  const ARENA_N = ['裏通り', '三丁目', '日替わり', '漬物石', '寝不足', '北口', '煮込み', '居残り', '片道', '雨天', '山盛り', '早弁', '空き瓶', '抜け道', '四畳半'], ARENA_S = ['同盟', '楽団', '商店', '一家', '探検隊', '組', '連合', '食堂', '小隊', '会'];
  const arenaWaves = n => {
    const a = arenaTeam(n), e = expect(a.L), lim = Math.floor((100 - n) / 20), inst = { lv: a.L, tal: [0, 0, 0], lim, tr: [0, 1, 0, 1, 0], uw: n <= 60 ? 1 + Math.floor((60 - n) / 15) : 0, tips: [] };
    return [a.team.map(c => { const u = build(c, inst, []); for (const k of ['atk', 'int']) u.base[k] *= e * 0.5; u.base.hp *= e * 1.55; for (const k of ['def', 'res']) u.base[k] *= e * 0.95; u.basic = { name: '通常攻撃', cd: 0, cl: S.parse('e1 d100') }; u.foe = 1; u.char = 1; u.rank = 1; return u; })];
  };
  Object.assign(S, { LVMAX, P, need, stageXp, levelsPer, build, view, power, gearStat, affText, ENHMAX, HPK, foe, stageLv, TIERS, mainWaves, evLv, drLv, rdLv, eventWaves, drillWaves, raidWaves, wbWaves, arenaTeam, arenaWaves, arenaLv, expect, PART });
})();
