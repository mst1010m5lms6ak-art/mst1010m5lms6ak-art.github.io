// 戦闘。始まる前に最後まで計算し、出来事の列として返す（表示側は順に再生するだけ）。
// ATB: 全員のCTゲージが同時にたまり、満タンになった者から動く。使った行動のCTが大きいほど、次にたまるまで長くかかる。
// 出来事: { r:記録の行, k:種類, a:動いた者, d:[[番号,HP,障壁,印]], s:効果音, n:[[番号,数字,種類]], p:[前に添える行], x:[後に添える行],
//          f:[[番号,ゲージ]] この直後の値, c:[[番号,ゲージ]] 次の番が来た時の値, dt:次の番までの時間 }。f・c・dt は一人の番の最後の出来事だけに付く
// 記録の行: { w:名前, ws:0味方/1敵, a:行動, t:相手, ts, n:数値, g:[会/弱/耐], sub:細かい行 }。x があれば名前の後ろへ文を通す。h は区切り、two は内訳
SL('battle', ['rules', 'data-jobs'], ({ rng, isAil, STRONG, stats, usable, skillCt, S, refLv, zr, JOBS, CRT_CAP }, { WVERB }) => {
const affinity = (a, d) => STRONG[a] === d ? 1.5 : STRONG[d] === a && a !== '光' && a !== '闇' ? .75 : 1;
const ROLE = { 打: [1, 1.12, .95, .8, .9, 1], 硬: [1.35, .85, 1.45, .75, 1.2, .8], 術: [.85, .6, .8, 1.2, 1.15, 1], 速: [.78, 1, .75, .8, .8, 1.4], 癒: [.95, .75, .9, .95, 1.15, 1.05], 厄: [.95, .85, .9, 1, 1.05, 1.1] };

// 敵の強さ。CURVE は自動プレイで決めた地域ごとの補正
const CURVE = {
  atk: [1.08, 1.05, 1.08, 1.08, 1.12, 1.02, 1.05, 1.03, 0.98, 1.19, 1.06, 0.96, 1.18, 1.26, 1.4, 1.3, 1.33, 1.32, 1.51, 1.53, 1.38, 1.35, 1.39, 1.31],
  hp: [1.22, 1.28, 1.28, 1.4, 2.07, 1.89, 1.95, 2.07, 2.81, 3.66, 4.15, 4.88, 5.33, 5.12, 5.45, 5.45, 5.34, 5.45, 5.67, 5.67, 5.45, 5.45, 5.67, 5.55],
};
function enemyBase(z) { const L = refLv(z), t = Math.min(1, z / 59) + Math.max(0, z - 59) / 200; return S(L) * 1.3 * (1.32 + .75 * t); }
function enemyUnit(e, z, i) {
  const B = enemyBase(z), r = ROLE[e.role], c = zr(z), big = e.boss ? (e.i === 14 ? 7.4 : 5.9) : 1;
  const w = e.rare ? 2.1 : 1, hp = Math.round(B * 2.4 * r[0] * big * w * CURVE.hp[c]), a = B * (e.boss ? 1.7 : 1.45) * CURVE.atk[c];
  return unit({ side: 1, i, eid: e.id, name: e.name, el: e.el, st: [hp, 100, a * r[1], B * .72 * r[2] * (e.boss ? 1.1 : 1), a * r[3], B * .72 * r[4] * (e.boss ? 1.1 : 1), B * .8 * r[5] * (e.boss ? 1.12 : 1)], crt: 5, crd: 150, bag: e.boss ? { 祓: 45 } : e.rare ? { 避: 15, 祓: 60 } : {}, move: e.move, turns: 0, stage: 0, wel: e.el, skills: e.skills, verb: e.verb, boss: e.boss, rare: e.rare, role: e.role, mag: r[3] > r[1] });
}
function advUnit(a, i, hpR = 1, team) {
  const s = stats(a, team), u = unit({ side: 0, i, name: a.name, el: a.el, st: s.st, crt: s.crt, crd: s.crd, bag: s.bag, wel: s.wel, skills: usable(a), verb: WVERB[JOBS[a.job].weapon], mag: s.st[4] > s.st[2] });
  u.hp = Math.max(0, Math.round(u.st[0] * hpR)); return u;
}
// ct = 満タンまでの残り、max = 満タンに要る量、hold = ゲージが止まっている残り時間、push = 自分の番の終わりに進める割合
function unit(o) { return Object.assign({ hp: o.st[0], up: {}, dn: {}, ail: {}, shield: 0, regen: 0, regenV: 0, taunt: 0, counter: 0, ward: 0, saved: false, ct: 100, max: 100, hold: 0, push: 0, cd: {} }, o); }
const NM = { atk: 'ATK', def: 'DEF', int: 'INT', res: 'RES', spd: 'SPD' };
const GOT = { 毒: '毒におかされた', 炎上: '炎上した', 麻痺: '麻痺した', 凍結: '凍結した', 眠り: '眠りに落ちた', 沈黙: 'スキルを封じられた', 暗闇: '暗闇に包まれた', 呪い: '呪われた' };
const FREE = { 凍結: '凍結が解けた', 眠り: '目を覚ました' }, HOLD = { 凍結: 75, 眠り: 150 }; // ゲージが止まる長さ
const IDX = { atk: 2, def: 3, int: 4, res: 5, spd: 6 };
const val = (u, k) => u.st[IDX[k]] * (u.up[k] ? 1.35 : 1) * (u.dn[k] ? .7 : 1);
const alive = us => us.filter(u => u.hp > 0);
const B = (u, k) => u.bag[k] || 0;
const fill = u => u.hp > 0 ? Math.max(0, Math.min(1, 1 - u.ct / u.max)) : 0;
function marks(u) {
  const o = []; for (const k in u.ail) if (u.ail[k]) o.push(k); for (const k in u.up) if (u.up[k]) o.push(k + '+'); for (const k in u.dn) if (u.dn[k]) o.push(k + '-');
  if (u.shell) o.push('殻'); if (u.charge) o.push('溜'); if (u.rage) o.push('怒'); if (u.fog) o.push('霧'); if (u.regen) o.push('再'); if (u.taunt) o.push('挑'); if (u.counter) o.push('反'); if (u.ward) o.push('祓'); return o.join(',');
}

function fight(party, foes, seed, opt = {}) {
  const R = rng(seed), ev = [], all = [...party, ...foes], dirty = new Set();
  const snap = u => [u.i, u.hp, u.shield, marks(u)], fills = () => all.map(u => [u.i, +fill(u).toFixed(3)]);
  let nums = [], pre = [], sub = [], grp = new Map(), els = []; const sky = opt.sky;
  const crowd = l => l.length > 1 ? { w: (l[0].side ? '敵' : '味方') + l.length + (l[0].side ? '体' : '人'), ws: l[0].side } : { w: l[0].name, ws: l[0].side };
  // 同じ変化が何人にも起きた時も、1人にいくつも起きた時も、1行にまとめる
  const gather = (u, t, st) => { const k = t + '|' + u.side; if (!grp.has(k)) grp.set(k, [new Set(), new Set()]); const g = grp.get(k); g[0].add(u); if (st) g[1].add(NM[st]); };
  const flush = () => { const by = new Map(); for (const [k, [us, st]] of grp) { const l = [...us], id = l.map(u => u.i).join(), t = (st.size ? [...st].join('・') : '') + k.slice(0, -2); by.has(id) ? by.get(id).x.push(t) : by.set(id, { l, x: [t] }); } for (const { l, x } of by.values()) sub.push({ ...crowd(l), x: x.join('、'), k: 'sub', sub: true }); grp.clear(); };
  const detail = l => { for (let i = 0; i < l.length; i += 2) sub.push({ two: l.slice(i, i + 2), k: 'sub', sub: true }); };
  const push = (r, k, a, s) => { flush(); const e = { r: { ...r, k }, k, a: a ? a.i : -1, d: [...dirty].map(snap), s, n: nums }; if (pre.length) e.p = pre; if (sub.length) e.x = sub; if (els.length) { e.el = els; els = []; } ev.push(e); dirty.clear(); nums = []; pre = []; sub = []; };
  const foesOf = u => alive(u.side ? party : foes), palsOf = u => alive(u.side ? foes : party);
  const avg = all.reduce((s, u) => s + u.st[6], 0) / all.length;
  for (const u of all) {
    for (const k in IDX) if (B(u, '初' + k)) u.up[k] = B(u, '初' + k);
    if (B(u, '盾初') && u.hp > 0) u.shield = Math.round(u.st[0] * B(u, '盾初') / 100);
    u.ct = Math.max(0, 60 + R() * 40 - (u.side ? 0 : opt.lead || 0)); dirty.add(u); // lead = 飲み物などで先にたまっている分
  }
  { const c = new Map(); for (const f of foes) { const n = f.name.replace(/[ＡＢＣＤ]$/u, ''); c.set(n, (c.get(n) || 0) + 1); } if (sky) sub.push({ w: sky.n, ws: 0, x: `${sky.el}属性が強化、${sky.dn}属性が弱体`, k: 'sub', sub: true }); for (const f of foes) if (f.move) sub.push({ w: f.name, ws: 1, x: `ボス特性「${opt.moves[f.move][0]}」`, k: 'sub' }); push({ h: opt.head || '戦闘', x: [...c].map(([n, k]) => k > 1 ? `${n}×${k}` : n).join('、') }, opt.boss ? 'boss' : 'start', null, opt.boss ? 'boss' : 'meet'); }
  let turn = 0;

  // ---- CTゲージ ----
  // 1の時間にたまる量。SPDは平均との比、CT（st[1]）はたまる速さの割合
  const rate = u => Math.sqrt(Math.max(.25, Math.min(6, u.st[6] / avg))) * u.st[1] / 100 * (u.up.spd ? 1.3 : 1) * (u.dn.spd ? .75 : 1) * (u.ail.麻痺 ? .55 : 1) * (u.move === '急' ? 1 + .6 * (1 - u.hp / u.st[0]) : 1);
  const left = u => u.hold + Math.max(0, u.ct) / rate(u);
  const gain = (u, p) => { u.ct = Math.max(0, u.ct - u.max * p / 100); }, lose = (u, p) => { u.ct = Math.min(u.max, u.ct + u.max * p / 100); };
  function pass(dt) { for (const u of alive(all)) { const v = rate(u), h = Math.min(u.hold, dt); u.hold -= h; u.ct -= (dt - h) * v; if (h && u.hold < 1e-6) free(u); } }
  function free(u) { u.hold = 0; for (const k in FREE) if (u.ail[k]) { delete u.ail[k]; dirty.add(u); pre.push({ w: u.name, ws: u.side, x: FREE[k], k: 'sub', sub: true }); } }

  function hurt(t, dmg, crit) { let d = dmg; if (t.shield > 0) { const a = Math.min(t.shield, d); t.shield -= a; d -= a; gather(t, t.shield ? '障壁が防いだ' : '障壁が砕けた'); } if (d >= t.hp && B(t, '堪') && !t.saved && t.hp > 0) { t.saved = true; d = t.hp - 1; t.just = true; } t.hp = Math.max(0, t.hp - d); if (t.ail.眠り && dmg > 0) { delete t.ail.眠り; t.hold = 0; gather(t, FREE.眠り); } dirty.add(t); nums.push([t.i, dmg, 'd', crit]); }
  function mend(t, v) { v = Math.round(v * (1 + B(t, '受癒') / 100) * (t.ail.呪い ? .4 : 1)); const b = t.hp; t.hp = Math.min(t.st[0], t.hp + v); dirty.add(t); nums.push([t.i, t.hp - b, 'h']); return t.hp - b; }
  function clear(t) { t.ail = {}; t.dn = {}; t.hold = 0; dirty.add(t); }
  let sucked = 0; const drained = u => { if (sucked) sub.push({ w: u.name, ws: u.side, x: `HPを${sucked}吸収`, k: 'sub', sub: true }); sucked = 0; };
  function strike(u, t, s, o) {
    const phys = s.kind === 'P', el = s.el === '武' ? u.wel : s.el, f = {}; for (const x of s.fx) f[x.k] = x.n;
    let miss = B(t, '避') + (t.fog ? 25 : 0); if (u.ail.暗闇) miss += 45; if (t.hold > 0 || t.ail.麻痺) miss = u.ail.暗闇 ? 45 : 0;
    if (R.chance(Math.min(75, miss))) return { miss: true };
    const A = val(u, phys ? 'atk' : 'int'), D = val(t, phys ? 'def' : 'res') * (1 - Math.min(80, (f.貫 || 0) + B(u, '貫')) / 100), aff = affinity(el, t.el);
    let d = s.pow * A * A / (A + D * 1.05 + 4) * 1.15 * (.93 + R() * .14) * aff * (1 + B(u, el) / 100) * (1 - Math.min(75, B(t, '耐' + el)) / 100);
    if (aff > 1) d *= 1 + B(u, '弱点') / 100; if (sky) d *= el === sky.el ? 1.2 : el === sky.dn ? .85 : 1;
    if (t.shell) d *= .4; if (t.move === '鏡' && t.turns) d *= phys === t.mirror ? .6 : 1.1; if (u.focus === t) d *= 1.6; if (u.move === '長') d *= 1 + Math.min(.6, u.turns * .025);
    d *= 1 + B(u, o.normal ? '通' : '技') / 100; if (s.tgt === '全') d *= 1 + B(u, '全体') / 100;
    if (u.hp < u.st[0] / 2) d *= 1 + (B(u, '底') + (f.背 || 0)) / 100; if (t.hp < t.st[0] * .35) d *= 1 + (f.瀕 || 0) / 100; if (f.弱 && Object.keys(t.ail).length) d *= 1 + f.弱 / 100;
    const crit = R.chance(Math.min(CRT_CAP, u.crt + (f.会 || 0))); if (crit) d *= u.crd / 100;
    d *= (1 - Math.min(80, B(t, '全軽') + B(t, phys ? '物軽' : '魔軽')) / 100); if (turn > 70) d *= 1 + (turn - 70) * .05;
    d = Math.max(1, Math.round(d)); hurt(t, d, crit);
    if (u.move === '奪' && t.hp > 0) { lose(t, 14); gather(t, 'CTを奪われた'); }
    const suck = (f.吸 || 0) + B(u, '吸') + (u.move === '飢' ? 50 : 0); if (suck && u.hp > 0) { const h0 = u.hp; u.hp = Math.min(u.st[0], u.hp + Math.round(Math.min(d, t.st[0]) * suck / 100 * (u.ail.呪い ? .4 : 1))); dirty.add(u); sucked += u.hp - h0; }
    return { d, crit, aff };
  }
  const TERM = { 毒: 4, 炎上: 3, 麻痺: 2, 凍結: 9, 眠り: 9, 沈黙: 3, 暗闇: 3, 呪い: 4 }; // 続く行動の数。凍結と眠りは時間で解ける
  function side(u, t, s, notes) { // 当たった後の追加効果
    for (const f of s.fx) {
      if (f.self || t.hp <= 0) continue;
      if (f.k === 'dn') { if (R.chance(t.boss ? 65 : 88)) { t.dn[f.st] = Math.max(t.dn[f.st] || 0, f.n); delete t.up[f.st]; dirty.add(t); gather(t, '低下', f.st); } }
      else if (f.k === '遅') { if (R.chance(t.boss ? 60 : 90)) { lose(t, f.n * (t.boss ? .6 : 1)); gather(t, 'CTが後退'); } }
      else if (f.k === '破') { if (Object.keys(t.up).length || t.shield) gather(t, '強化が解除された'); t.up = {}; t.shield = 0; t.regen = t.counter = 0; dirty.add(t); }
      else if (isAil(f.k)) {
        if (t.ward || t.ail[f.k]) continue; const hard = f.k === '麻痺' || !!HOLD[f.k]; let p = f.n * (1 + B(u, '付') / 100) * (1 - Math.min(90, B(t, '祓')) / 100); if (hard && t.numb) p *= .4; if (!R.chance(p)) continue;
        t.ail[f.k] = TERM[f.k]; if (hard) t.numb = 4; if (HOLD[f.k]) { t.hold = Math.max(t.hold, HOLD[f.k] * (t.boss ? .5 : 1)); if (t.charge) { t.charge = false; gather(t, '溜めた力が霧散した'); } }
        if (f.k === '炎上') t.burn = Math.round(Math.max(u.st[2], u.st[4]) * .28); dirty.add(t); notes.push([t, f.k]);
      }
    }
  }
  function boon(u, t, s) {
    for (const f of s.fx) {
      const x = f.self ? u : t;
      if (f.k === 'up') { x.up[f.st] = Math.max(x.up[f.st] || 0, f.n + (x === u ? 1 : 0)); delete x.dn[f.st]; gather(x, '上昇', f.st); }
      else if (f.k === '清') { if (Object.keys(x.ail).length || Object.keys(x.dn).length) gather(x, '状態異常を解除'); clear(x); }
      else if (f.k === '盾') { x.shield = Math.max(x.shield, Math.round((u.st[3] + Math.max(u.st[4], u.st[5])) * f.n / 100 * (u.side ? 1.6 : 1))); gather(x, '障壁を展開'); }
      else if (f.k === '再') { x.regen = f.n; x.regenV = Math.round(Math.max(x.st[0] * .045, Math.min(u.st[4] * .5, x.st[0] * .1))); if (u.side && u.boss) x.regenV = Math.round(x.st[0] * .015); gather(x, '継続回復を付与'); }
      else if (f.k === '挑') { x.taunt = f.n + 1; gather(x, '敵の攻撃を引きつける'); }
      else if (f.k === '反') { x.counter = f.n + 1; gather(x, '反撃態勢'); }
      else if (f.k === '祓') { x.ward = f.n; gather(x, '状態異常を防ぐ加護'); }
      else if (f.k === '気') { if (x === u) u.push += f.n; else gain(x, f.n); gather(x, `CT+${f.n}%`); }
      else continue; dirty.add(x);
    }
  }
  // ---- ボスのくせ。shift は減ったHPで起きる変化、habit は動く番の前（true なら、それで1回ぶん使う） ----
  const NEXT = { 炎: '水', 水: '風', 風: '炎', 光: '闇', 闇: '光', 無: '炎' }, tell = (u, x) => push({ w: u.name, ws: u.side, x }, 'move', u, 'buff');
  function shift(u) {
    const r = u.hp / u.st[0];
    if (u.move === '変' && r < (2 - u.stage) / 3 && u.stage < 2) { u.stage++; u.el = u.wel = NEXT[u.el]; els.push([u.i, u.el]); dirty.add(u); tell(u, `${u.el}属性に変化した`); }
    else if (r < .5 && !u.stage) { if (u.move === '怒') { u.rage = true; u.st[2] *= 1.25; u.st[4] *= 1.25; u.st[3] *= .8; u.st[5] *= .8; } else if (u.move === '霧') u.fog = true; else if (u.move !== '急') return; u.stage = 1; dirty.add(u); tell(u, { 怒: '激昂。攻撃上昇、防御低下', 霧: '霧をまとい、回避上昇', 急: '加速。CTのたまりが速くなる' }[u.move]); }
  }
  function habit(u) {
    const n = u.turns++, m = u.move; if (u.shell) { u.shell = false; dirty.add(u); }
    if (m === '溜') { if (!u.charge && n % 4 === 2) { u.charge = true; dirty.add(u); tell(u, '力を溜めている'); return true; } }
    else if (m === '殻') { if (n % 4 === 2) { u.shell = true; dirty.add(u); tell(u, '防御態勢に入った'); return true; } }
    else if (m === '狙') { if (n % 3 === 1) { u.focus = R.pick(foesOf(u)); tell(u, `${u.focus.name}に狙いを定めた`); return true; } if (u.focus && u.focus.hp <= 0) u.focus = null; }
    else if (m === '払') { if (n % 4 === 3 && (Object.keys(u.ail).length || Object.keys(u.dn).length)) { clear(u); tell(u, '状態異常と弱体を振り払った'); } }
    else if (m === '鏡') { if (n % 3 === 0) { u.mirror = !u.mirror; tell(u, `${u.mirror ? '物理' : '魔法'}攻撃を見切った`); } }
    else if (m === '長' && (n === 8 || n === 16)) tell(u, '闘気が増していく');
    return false;
  }
  const BLAST = { name: '全力解放', ct: 130, tgt: '全', hits: 1, pow: 1.5, el: '武', fx: [] };
  function fallen(us) { fell(us); for (const t of us) if (t.move && t.hp > 0) shift(t); }
  function fell(us) { for (const t of us) if (t.hp <= 0 && !t.gone) { t.gone = true; t.ail = {}; t.up = {}; t.dn = {}; t.shield = t.regen = t.taunt = t.counter = t.hold = 0; dirty.add(t); push({ w: t.name, ws: t.side, x: t.side ? '撃破' : '戦闘不能' }, t.side ? 'kill' : 'down', t, t.side ? 'kill' : 'down'); } else if (t.just) { t.just = false; dirty.add(t); push({ w: t.name, ws: t.side, x: 'HP1で踏みとどまった' }, 'note', t); } }
  function aim(u, list) {
    const ta = list.filter(t => t.taunt); if (ta.length && R.chance(85)) return R.pick(ta); if (u.focus && u.focus.hp > 0) return u.focus;
    if (u.side) { const w = list.map(t => Math.max(.15, 1 + (B(t, '目立') - B(t, '忍')) / 100)); let x = R() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < list.length; i++) if ((x -= w[i]) <= 0) return list[i]; return list[0]; }
    return R.chance(60) ? list.reduce((a, b) => b.hp / b.st[0] < a.hp / a.st[0] || b.hp < a.hp * .5 ? b : a) : R.pick(list);
  }
  const weight = (u, s) => skillCt(s, B(u, '節')); // その行動のあと、満タンに要る量
  // 行動の選び方。味方はCT100あたりの働きで比べる。null なら通常攻撃
  function choose(u) {
    const es = foesOf(u), ps = palsOf(u), c = [];
    if (u.ail.沈黙) return null;
    if (u.side && !R.chance(u.boss ? 62 : 42)) return null;
    for (const s of u.skills) {
      let v = 0;
      if (s.kind === 'P' || s.kind === 'M') {
        const el = s.el === '武' ? u.wel : s.el, n = s.tgt === '全' ? es.length : s.hits, A = s.kind === 'P' ? u.st[2] : u.st[4], af = es.reduce((a, t) => a + affinity(el, t.el), 0) / es.length;
        v = s.pow * n * af * A / Math.max(u.st[2], u.st[4]) * (1 + B(u, '技') / 100); for (const f of s.fx) { if (isAil(f.k)) v += f.n / 100 * .9; if (f.k === '遅') v += f.n / 100 * (s.tgt === '全' ? n : 1); if (f.k === 'dn') v += .25; if (f.k === '弱' && es.some(t => Object.keys(t.ail).length)) v *= 1 + f.n / 130; if (f.k === '瀕' && es.some(t => t.hp < t.st[0] * .35)) v *= 1 + f.n / 130; }
      } else if (s.kind === 'H') {
        const dead = (u.side ? foes : party).some(t => t.hp <= 0), low = Math.min(...ps.map(t => t.hp / t.st[0])), mid = ps.reduce((a, t) => a + t.hp / t.st[0], 0) / ps.length, rev = s.fx.some(f => f.k === '蘇'), cl = s.fx.some(f => f.k === '清') && ps.some(t => Object.keys(t.ail).length);
        if (rev && dead) v = 12; else if (rev) v = low < .4 ? s.pow : 0; else if (s.tgt === '皆') v = mid < .72 ? 3 + s.pow * (1 - mid) * 6 : 0; else if (s.tgt === '自') v = u.hp < u.st[0] * .5 ? 4 : 0; else v = low < .62 ? 3 + s.pow * (1 - low) * 2.4 : 0;
        if (cl && v < 2.4) v = 2.4;
      } else {
        if ((u.cd[s.name] || 0) > 0) continue; const tg = s.tgt === '自' ? [u] : ps;
        for (const f of s.fx) { const x = f.self ? [u] : tg; if (f.k === 'up') v += x.filter(t => !t.up[f.st]).length * .85; else if (f.k === '盾') v += x.filter(t => t.shield < t.st[0] * .05).length * 1.1; else if (f.k === '挑') v += u.taunt || ps.length < 2 ? 0 : 2.2; else if (f.k === '反') v += u.counter ? 0 : 1; else if (f.k === '再') v += x.filter(t => !t.regen && t.hp < t.st[0] * .85).length * .8; else if (f.k === '気') v += x.length * f.n / 100; else if (f.k === '清') v += x.filter(t => Object.keys(t.ail).length).length; }
        if (es.length === 1 && es[0].hp < es[0].st[0] * .15) v = 0;
      }
      if (v > 0) c.push([s, u.side ? v : v / weight(u, s)]);
    }
    if (!c.length) return null; if (!u.side) c.push([null, es.reduce((a, t) => a + affinity(u.wel, t.el), 0) / es.length * (1 + B(u, '通') / 100) / 100]);
    const top = Math.max(...c.map(x => x[1])), pool = c.filter(x => x[1] >= top * .66); let x = R() * pool.reduce((a, p) => a + p[1], 0); for (const p of pool) if ((x -= p[1]) <= 0) return p[0]; return pool[0][0];
  }
  const ATK = {}; const normal = u => ATK[u.i] || (ATK[u.i] = { name: '', ct: 100, tgt: '1', hits: 1, kind: u.mag ? 'M' : 'P', pow: 1, el: '武', fx: [] });
  const tags = r => r.miss ? [] : [r.crit ? '会' : '', r.aff > 1 ? '弱' : r.aff < 1 ? '耐' : ''].filter(Boolean);
  function basic(u, t, lead) {
    const r = strike(u, t, normal(u), { normal: true }), row = { w: u.name, ws: u.side, a: lead || u.verb, t: t.name, ts: t.side, n: r.miss ? '回避' : r.d, g: tags(r) }; drained(u);
    if (r.miss) push(row, 'miss', u, 'miss'); else push(row, r.crit ? 'crit' : 'hit', u, r.crit ? 'crit' : u.mag ? 'zap' : 'hit'); return r;
  }
  // 1回の行動。使ったCTを返す
  function act(u) {
    const s = u.charge ? { ...BLAST, kind: u.mag ? 'M' : 'P' } : choose(u); let hitUs = [], used = 100; if (u.charge) { u.charge = false; dirty.add(u); }
    if (!s) { const t = aim(u, foesOf(u)); basic(u, t); hitUs = [t]; }
    else {
      used = weight(u, s); if (s.kind === 'B' || s.kind === 'H') u.cd[s.name] = 4; for (const f of s.fx) if (f.k === '代') { u.hp = Math.max(1, u.hp - Math.round(u.st[0] * f.n / 100)); dirty.add(u); }
      if (s.kind === 'P' || s.kind === 'M') {
        const notes = [], per = new Map(); let sum = 0, crit = false, hit = 0, last = null;
        const ts = s.tgt === '全' ? foesOf(u) : s.tgt === '乱' ? null : [aim(u, foesOf(u))];
        const go = t => { const r = strike(u, t, s, {}); last = t; if (!hitUs.includes(t)) hitUs.push(t); const q = per.get(t) || { w: t.name, ws: t.side, n: 0, g: new Set() }; per.set(t, q); for (const x of tags(r)) q.g.add(x); if (r.miss) return; q.n += r.d; hit++; sum += r.d; crit = crit || r.crit; side(u, t, s, notes); };
        if (ts) ts.forEach(go); else for (let i = 0; i < s.hits; i++) { const l = foesOf(u); if (!l.length) break; go(R.pick(l)); }
        boon(u, u, { fx: s.fx.filter(f => f.self) }); const many = hitUs.length > 1, side1 = u.side ? '味方' : '敵', un = u.side ? '人' : '体'; if (many) detail([...per.values()].map(q => ({ ...q, n: q.n || '回避', g: [...q.g] }))); drained(u);
        if (notes.length) { const by = {}; for (const [t, k] of notes) if (t.hp > 0) (by[k] = by[k] || []).push(t); for (const k in by) sub.push({ ...crowd(by[k]), x: GOT[k], k: 'ail' }); }
        push({ w: u.name, ws: u.side, a: s.name, t: many ? `${side1}${hitUs.length}${un}` : last.name, ts: 1 - u.side, n: hit ? sum : '回避', g: many ? (crit ? ['会'] : []) : [...per.get(last).g] }, !hit ? 'miss' : crit ? 'crit' : 'skill', u, !hit ? 'miss' : s.kind === 'P' ? (crit ? 'crit' : 'slash') : { 炎: 'fire', 水: 'water', 風: 'wind', 光: 'light', 闇: 'dark' }[s.el === '武' ? u.wel : s.el] || 'zap');
      } else if (s.kind === 'H') {
        const rev = s.fx.find(f => f.k === '蘇'), dead = (u.side ? foes : party).filter(t => t.hp <= 0); let tot = 0;
        if (rev && dead.length) { const who = R.pick(dead); who.hp = Math.round(who.st[0] * rev.n / 100); who.gone = false; who.ct = who.max = 100; dirty.add(who); nums.push([who.i, who.hp, 'h']); push({ w: u.name, ws: u.side, a: s.name, t: who.name, ts: who.side, n: '復活', g: [] }, 'heal', u, 'revive'); }
        else { const pa = palsOf(u), ts = s.tgt === '皆' ? pa : s.tgt === '自' ? [u] : [pa.reduce((a, b) => { const q = t => t.hp / t.st[0] - (s.fx.some(f => f.k === '清') && Object.keys(t.ail).length ? .25 : 0); return q(b) < q(a) ? b : a; })]; const hs = []; for (const t of ts) { const h1 = mend(t, u.st[4] * s.pow * (u.side ? 1.1 : 1.15) * (1 + B(u, '癒') / 100) * (.95 + R() * .1)); tot += h1; hs.push({ w: t.name, ws: t.side, n: '+' + h1, g: [] }); boon(u, t, s); } if (ts.length > 1) detail(hs); push({ w: u.name, ws: u.side, a: s.name, t: ts.length > 1 ? (u.side ? '敵全体' : '味方全体') : ts[0] === u ? '自身' : ts[0].name, ts: u.side, n: '+' + tot, g: [] }, 'heal', u, 'heal'); }
      } else { const ts = s.tgt === '自' ? [u] : palsOf(u); ts.forEach(t => boon(u, t, { fx: s.fx.filter(f => !f.self) })); boon(u, u, { fx: s.fx.filter(f => f.self) }); push({ w: u.name, ws: u.side, a: s.name, t: s.tgt === '自' ? '自身' : u.side ? '敵全体' : '味方全体', ts: u.side, n: '', g: [] }, 'buff', u, 'buff'); }
    }
    const down = hitUs.filter(t => t.hp <= 0); fallen(hitUs);
    if (down.length && B(u, '討気')) u.push += B(u, '討気');
    for (const t of hitUs) if (t.hp > 0 && u.hp > 0 && !t.hold && t.side !== u.side && R.chance(Math.min(80, B(t, '反') + (t.counter ? 45 : 0)))) { basic(t, u, '反撃'); fallen([u]); break; }
    if (u.hp > 0 && hitUs.length && R.chance(Math.min(70, B(u, '追')))) { const l = foesOf(u); if (l.length) { const t = aim(u, l); basic(u, t, '追撃'); fallen([t]); } }
    return used;
  }
  function upkeep(u) { // 番が来た時の継続ダメージと継続回復。倒れたら false
    const a = u.ail;
    if (a.毒 || a.炎上) { let d = 0; if (a.毒) d += Math.round(u.st[0] * (u.boss ? .012 : u.side ? .07 : .05)); if (a.炎上) d += Math.min(u.burn || 1, Math.round(u.st[0] * .12)); const w = a.毒 && a.炎上 ? '毒と炎上' : a.毒 ? '毒' : '炎上'; u.hp = Math.max(u.side ? 0 : 1, u.hp - d); dirty.add(u); nums.push([u.i, d, 'd']); push({ w: u.name, ws: u.side, a: w, t: '', ts: u.side, n: d, g: [] }, 'dot', u, 'dot'); if (u.hp <= 0) { fallen([u]); return false; } }
    if (u.regen) mend(u, u.regenV); if (B(u, '体回')) mend(u, u.st[0] * B(u, '体回') / 100);
    nums = nums.filter(x => x[2] !== 'h'); return true;
  }
  function decay(u) { const end = []; for (const [o, w] of [[u.up, '上昇'], [u.dn, '低下'], [u.ail, '']]) for (const k in o) { if (HOLD[k]) continue; if (--o[k] <= 0) { delete o[k]; end.push((NM[k] || k) + w); } } if (end.length) pre.push({ w: u.name, ws: u.side, x: end.join('・') + 'が終了', k: 'sub', sub: true }); for (const k in u.cd) u.cd[k]--; for (const k of ['regen', 'taunt', 'counter', 'ward', 'numb']) if (u[k]) u[k]--; dirty.add(u); }
  // 時間を進め、満タンになった者に番を回す
  while (alive(party).length && alive(foes).length && turn < 160) {
    const u = alive(all).reduce((a, b) => left(b) < left(a) ? b : a), dt = left(u), last = ev[ev.length - 1]; last.f = fills(); pass(dt); u.ct = 0; last.c = fills(); last.dt = dt;
    turn++; let used = 100; if (upkeep(u) && (!u.move || !habit(u))) { const f = u.focus; used = act(u); if (f) u.focus = null; }
    if (u.hp > 0) { decay(u); u.ct = u.max = used; if (u.push) gain(u, Math.min(90, u.push)); u.push = 0; }
  }
  const win = alive(party).length > 0 && !alive(foes).length;
  if (win) for (const u of alive(party)) { u.hp = Math.min(u.st[0], u.hp + Math.round(u.st[0] * (10 + B(u, '戦後')) / 100)); u.ail = {}; u.up = {}; u.dn = {}; u.shield = u.regen = u.taunt = u.counter = 0; dirty.add(u); }
  push(win ? { h: '勝利', x: '' } : alive(party).length ? { h: '時間切れ', x: '決着つかず、撤退する' } : { h: '全滅', x: '' }, win ? 'win' : 'lose', null, win ? 'win' : 'lose'); ev[ev.length - 1].f = fills();
  return { ev, win, turn, party };
}
return { affinity, CURVE, enemyBase, enemyUnit, advUnit, marks, fight };
});
