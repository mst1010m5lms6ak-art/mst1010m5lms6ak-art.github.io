// 計算の核。乱数・データの読み解き・能力値・才能盤・装備・説明文の生成。画面には触れない。
SL('rules', ['data-jobs', 'data-talents', 'data-drops', 'data-world-a', 'data-world-b', 'data-world-c', 'data-world-d', 'data-extra'], ({ JOBS, LEARN, TIER_LV, TRAITS, UNIQUES, U_TITLE, U_RAR, WEAPONS, ARMORS }, { T_SKILLS, T_PASSIVES, NAMES }, { DROPS }, { WORLD_A }, { WORLD_B }, { WORLD_C }, { WORLD_D }, { MOVES, BOSS_MOVE, RARE, WEATHER, TEAMS, TEAM_ALL, TEAM_SAME, SETS, FIND_FX, FINDS }) => {
const STATS = ['HP', 'CT', 'ATK', 'DEF', 'INT', 'RES', 'SPD'];
const SK = ['hp', 'ct', 'atk', 'def', 'int', 'res', 'spd'];
// レアリティ。能力の倍率・特性の数・召喚で出る割合（%）・才能盤を何枚の候補から選ぶか
const RAR = ['N', 'R', 'SR', 'SSR', 'UR', 'LR', 'MR'], RAR_UP = [1, 1.04, 1.09, 1.15, 1.22, 1.3, 1.4], RAR_RATE = [38, 30, 18, 9, 3.5, 1.2, .3], RAR_BOARD = [1, 1, 2, 3, 4, 6, 8], RAR_NAMED = 50; // NAMED = SSR以上で名のある者が出る割合
const ELS = ['炎', '水', '風', '光', '闇', '無'];
const ROLES = { 打: '物理', 硬: '防御', 術: '魔法', 速: '速攻', 癒: '回復', 厄: '妨害' }, WEAK = { 炎: '水', 水: '風', 風: '炎', 光: '闇', 闇: '光' }; // 役どころの呼び名、属性ごとの弱点
const CAP = 9999, CRT_CAP = 90, CRD_CAP = 9999, MAX_LV = 160, FRONT = 60, ZONES = 120; // 区は 0〜59 が表、60〜119 が裏
const cut = s => s.split('|');

// ---- 乱数（種から同じ結果を再現できる） ----
function rng(seed) {
  let a = seed >>> 0;
  const f = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.int = n => Math.floor(f() * n);
  f.pick = arr => arr[Math.floor(f() * arr.length)];
  f.chance = p => f() * 100 < p;
  return f;
}
const newSeed = () => { const b = new Uint32Array(1); crypto.getRandomValues(b); return b[0]; };

// ---- スキルとパッシブの読み解き ----
// 味方のスキルはデータにCTが書いてある。敵のスキルは威力からCTを決める
const skCache = new Map();
function skill(src, enemy = false) {
  const key = (enemy ? 'e' : 'p') + src;
  if (skCache.has(key)) return skCache.get(key);
  const p = src.split('/'); if (enemy) { const [, t, k] = p, w = +k.slice(1) || 0; p.splice(1, 0, /^[HB]/.test(k) ? 130 : Math.round(Math.min(200, 110 + 25 * w * (t === '全' ? 1.6 : t[0] === '乱' ? t.slice(1) * .9 : 1)) / 5) * 5); }
  const [name, ct, tgt, kp, el, fx = ''] = p;
  const s = { src, name, ct: +ct, tgt: tgt[0], hits: tgt[0] === '乱' ? +tgt.slice(1) : 1, kind: kp[0], pow: +(kp.slice(1) || 0), el, fx: fx ? fx.split(',').map(parseFx) : [] };
  skCache.set(key, s); return s;
}
function parseFx(t) {
  const self = t[0] === '^'; if (self) t = t.slice(1);
  let m = t.match(/^(atk|def|int|res|spd)([+-])(\d+)$/);
  if (m) return { k: m[2] === '+' ? 'up' : 'dn', st: m[1], n: +m[3], self };
  m = t.match(/^(\D+)(\d*)$/);
  return { k: m[1], n: +(m[2] || 0), self };
}
// 使った後、次に満タンになるまでに要る量。軽くできるのは4割まで
const skillCt = (s, cut = 0) => Math.max(80, Math.round(s.ct * (1 - Math.min(40, cut) / 100)));
const paCache = new Map();
function passive(src) {
  if (paCache.has(src)) return paCache.get(src);
  const [name, fx] = src.split('/');
  const p = { name, fx: fx.split(',').map(t => { const m = t.match(/^(.*?)(-?\d+)$/); return [m[1], +m[2]]; }) }; paCache.set(src, p); return p;
}
const JP = { hp: 'HP', atk: 'ATK', def: 'DEF', int: 'INT', res: 'RES', spd: 'SPD' };
const PFX = {
  会: '会心率+N%', 倍: '会心ダメージ+N%', 物軽: '被物理ダメージ-N%', 魔軽: '被魔法ダメージ-N%', 全軽: '被ダメージ-N%', 癒: '回復量+N%', 受癒: '被回復量+N%',
  気回: 'CT速度+N%', 体回: '行動時HPをN%回復', 反: '被弾時N%で反撃', 追: '攻撃後N%で追撃', 避: '回避率+N%', 吸: '与ダメージのN%を吸収', 底: 'HP半分以下で与ダメージ+N%',
  堪: '一戦に一度、致死ダメージをHP1で耐える', 討気: '撃破時CT+N%', 戦後: '勝利時HPをN%回復', 金: '獲得ゴールド+N%', 材: '素材獲得量+N%', 経: '獲得経験値+N%', 目立: '狙われ率+N%', 忍: '狙われ率-N%',
  付: '状態異常付与率+N%', 祓: '状態異常耐性+N%', 弱点: '弱点ダメージ+N%', 盾初: '開幕、最大HPのN%の障壁を展開', 技: 'スキルダメージ+N%', 通: '通常攻撃ダメージ+N%', 全体: '全体攻撃ダメージ+N%', 節: 'スキルCT-N%', 貫: '防御貫通+N%',
};
function fxText([k, n]) {
  let m = k.match(/^(\w+)%$/); if (m && JP[m[1]]) return `${JP[m[1]]}${n < 0 ? '' : '+'}${n}%`;
  m = k.match(/^初(\w+)$/); if (m && JP[m[1]]) return `開幕${n}行動${JP[m[1]]}上昇`;
  if (k[0] === '耐') return `${k.slice(1)}耐性${n < 0 ? '-' : '+'}${Math.abs(n)}%`;
  if (ELS.includes(k)) return `${k}属性ダメージ+${n}%`;
  return (PFX[k] || k + 'N').replace('N', n);
}
const passText = p => p.fx.map(fxText).join('、');
const AIL = { 毒: 1, 炎上: 1, 麻痺: 1, 凍結: 1, 眠り: 1, 沈黙: 1, 暗闇: 1, 呪い: 1 };
const isAil = k => !!AIL[k];
function skText(s) {
  const T = { 1: '敵単体', 全: '敵全体', 乱: `ランダム${s.hits}連撃`, 自: '自身', 仲: '味方単体', 皆: '味方全体' }[s.tgt];
  const o = [];
  if (s.kind === 'P') o.push(`${T}に物理${Math.round(s.pow * 100)}%`); else if (s.kind === 'M') o.push(`${T}に魔法${Math.round(s.pow * 100)}%`);
  else if (s.kind === 'H') o.push(`${T}をINTの${Math.round(s.pow * 100)}%回復`); 
  const fx = []; for (const f of s.fx) { const p = fx[fx.length - 1]; if (p && (f.k === 'up' || f.k === 'dn') && p.k === f.k && p.n === f.n && p.self === f.self) p.j += '・' + JP[f.st]; else fx.push({ ...f, j: JP[f.st] }); }
  for (const f of fx) {
    const w = f.self && s.tgt !== '自' ? '自身の' : '';
    if (f.k === 'up') o.push(`${w}${f.j}上昇(${f.n}行動)`); else if (f.k === 'dn') o.push(`${f.j}低下(${f.n}行動)`);
    else if (AIL[f.k]) o.push(`${f.n}%で${f.k}付与`);
    else o.push(({ 吸: `与ダメージの${f.n}%を吸収`, 貫: `防御${f.n}%貫通`, 会: `会心率+${f.n}%`, 瀕: `瀕死の敵に威力+${f.n}%`, 背: `HP半分以下で威力+${f.n}%`, 弱: `状態異常の敵に威力+${f.n}%`, 清: '状態異常解除', 蘇: `戦闘不能をHP${f.n}%で復活`, 盾: `${w}障壁展開`, 再: `継続回復(${f.n}行動)`, 挑: `挑発(${f.n}行動)`, 反: `反撃態勢(${f.n}行動)`, 気: `${w}CT+${f.n}%`, 遅: `CTを${f.n}%後退`, 破: '強化・障壁解除', 代: `HPを${f.n}%消費`, 祓: `状態異常無効(${f.n}行動)` })[f.k] || f.k);
  }
  return ('PMH'.includes(s.kind) ? '' : T + '：') + o.join('、');
}

// 一覧用の短い説明。詳しい数字は選んだ時に skText で出す
const SHORT = { 吸: '吸収', 貫: '防御貫通', 会: '会心', 瀕: '瀕死特効', 背: '底力', 弱: '異常特効', 清: '異常解除', 蘇: '復活', 盾: '障壁', 再: '継続回復', 挑: '挑発', 反: '反撃', 気: 'CT加速', 遅: 'CT後退', 破: '強化解除', 代: 'HP消費', 祓: '異常無効' };
const skShort = s => [{ 1: '敵単体', 全: '敵全体', 乱: `ランダム${s.hits}連`, 自: '自身', 仲: '味方単体', 皆: '味方全体' }[s.tgt] + ({ P: '物理', M: '魔法', H: '回復' }[s.kind] || ''), ...s.fx.map(f => f.k === 'up' ? JP[f.st] + '上昇' : f.k === 'dn' ? JP[f.st] + '低下' : SHORT[f.k] || f.k)].slice(0, 3).join('・');

// ---- 世界 ----
const WORLD = [...WORLD_A, ...WORLD_B, ...WORLD_C, ...WORLD_D];
const REGIONS = WORLD.length;
const enemy = (src, r, i, boss) => { const [name, el, role, verb, sk, desc] = cut(src); return { id: r * 20 + i, r, i, boss, name, el, role, verb, skills: sk.split(';').map(x => skill(x, true)), desc }; };
const ENEMIES = new Map();
WORLD.forEach((w, r) => { w.E = w.e.map((s, i) => enemy(s, r, i, false)); w.B = w.b.map((s, i) => ({ ...enemy(s, r, 10 + i, true), move: BOSS_MOVE[r][i] })); w.R = { ...enemy(RARE[r], r, 6, false), rare: true }; w.sky = WEATHER[r].split(',').map(t => t.split(':')); w.f = FINDS[r].split(',').map(t => [t.slice(0, -1), t.slice(-1)]); for (const e of [...w.E, w.R, ...w.B]) ENEMIES.set(e.id, e); });
const zr = z => Math.floor(z / 5), zk = z => z % 5;
const zoneName = z => `${WORLD[zr(z)].n} ${zk(z) + 1}区`;
const zoneEnemies = z => { const E = WORLD[zr(z)].E, k = zk(z); return [E[k], E[(k + 1) % 6], E[(k + 3) % 6], E[(k + 4) % 6]]; };
const zoneBoss = z => WORLD[zr(z)].B[zk(z)];
const STRONG = { 炎: '風', 風: '水', 水: '炎', 光: '闇', 闇: '光' }; // 左が右に強い
// 天候は周ごとに種から決まる。10回に4回はおだやかで、何も変わらない
function weather(z, seed) { const x = rng(seed ^ 0x2f6b)(), i = x < .4 ? -1 : x < .7 ? 0 : 1; if (i < 0) return null; const [n, el] = WORLD[zr(z)].sky[i]; return { n, el, dn: STRONG[el] }; }
const matName = m => cut(WORLD[zr(m)].m[zk(m)])[0];
const matDesc = m => cut(WORLD[zr(m)].m[zk(m)])[1];
const refLv = z => z < FRONT ? 1 + 2 * z : Math.round(119 + (z - 59) * .6); // 区の目安Lv

// ---- 能力値 ----
const S = L => L <= 119 ? 10 + 1.55 * L + 0.052 * L * L : 930.8 + 6 * (L - 119); // 裏では伸びを緩め、上限9999に張りつかないようにする
const gearPow = r => S(refLv(r * 5 + 2)) * 1.2;
const PHYS = [0, 1, 2, 6];
// 装備の番号: 種類(0武器 1防具 2装飾)*1000 + 地域*20 + 型
const itemCache = new Map();
function item(id) {
  if (itemCache.has(id)) return itemCache.get(id); if (id % 20 >= 10) { const u = dropItem(id); itemCache.set(id, u); return u; }
  const kind = Math.floor(id / 1000), r = Math.floor((id % 1000) / 20), i = id % 20, w = WORLD[r], G = gearPow(r), st = [0, 0, 0, 0, 0, 0, 0]; let name, desc, fx = [], crt = 0, sub, el = null;
  const R = v => Math.max(1, Math.round(v));
  if (kind === 0) {
    [name, desc] = cut(w.w[i % 20]); sub = WEAPONS[i]; el = w.el;
    if (PHYS.includes(i)) st[2] = R(G * .62); else { st[4] = R(G * .62); st[2] = R(G * .15); }
    if (i === 0) crt = 3; if (i === 1) st[3] = R(G * .16); if (i === 2) crt = 6; if (i === 3) st[5] = R(G * .16); if (i === 4) crt = 3; if (i === 5) crt = 3; if (i === 6) st[6] = R(G * .12); if (i === 7) st[6] = R(G * .1);
  } else if (kind === 1) {
    [name, desc] = cut(w.a[i]); sub = ARMORS[i];
    const m = [[2.4, 0, 0, .5, 0, .25, 0], [1.9, 0, 0, .36, 0, .34, .08], [1.4, 0, 0, .24, 0, .56, .05]][i]; m.forEach((v, k) => { if (v) st[k] = R(G * v); });
  } else { let f; [name, f, desc] = cut(w.x[i]); fx = passive('x/' + f).fx; sub = '装飾品'; st[0] = R(G * .6); }
  const it = { id, kind, r, i, ic: 'wax'[kind] + i, name, desc, st, fx, crt, sub, el, uniq: -1 };
  itemCache.set(id, it); return it;
}
// ボスが落とす固有装備。番号の型は 10＋区。中身は同じ地域の品の1.3倍の強さに固有の効果
const dropOf = z => { const t = DROPS[zr(z)][zk(z)].split('|')[1]; return 'wax'.indexOf(t[0]) * 1000 + zr(z) * 20 + 10 + zk(z); };
function dropItem(id) {
  const r = Math.floor((id % 1000) / 20), k = id % 20 - 10, [name, t, f, desc] = DROPS[r][k].split('|'), kind = 'wax'.indexOf(t[0]), i = kind === 2 ? k % 4 : +t[1], b = item(kind * 1000 + r * 20 + i);
  return { ...b, id, i, name, desc, st: b.st.map(v => Math.round(v * 1.3)), fx: passive('x/' + f).fx, crt: b.crt ? b.crt + 2 : 0, el: kind ? null : t[2] ? t.slice(2) : '無', uniq: k };
}
const itemIds = (kind, r) => Array.from({ length: [8, 3, 4][kind] }, (_, i) => kind * 1000 + r * 20 + i);
const validItem = id => Number.isInteger(id) && id >= 0 && id < 3000 && (id % 1000) / 20 < REGIONS && (id % 20 < [8, 3, 4][Math.floor(id / 1000)] || id % 20 >= 10 && id % 20 < 15 && dropOf(Math.floor((id % 1000) / 20) * 5 + id % 20 - 10) === id);
function recipe(id) {
  const it = item(id), q = .7 + Math.min(it.r, 11) * .53 + Math.max(0, it.r - 11) * .12, z = it.r * 5, n = v => Math.round(v * q);
  const m = it.uniq >= 0 ? [] : it.kind === 0 ? [[z, n(9)], [z + 1, n(6)]] : it.kind === 1 ? [[z + 1, n(9)], [z + 2, n(6)]] : [[z + 3, n(7)], [z + 4, n(5)]];
  return { m, gold: Math.round(lapGold(z + 2) * (1 + Math.min(it.r, 11) * 1.5 + Math.max(0, it.r - 11) * .3) * (1 + it.kind * .12) / 10) * 10 };
}
const canWear = (a, id) => { const it = item(id), j = JOBS[a.job]; return it.kind === 0 ? it.i === j.weapon : it.kind === 1 ? it.i === j.armor : true; };

// ---- 成長とお金 ----
const xpNeed = L => Math.round(20 + 9 * Math.pow(L, 2.05));
const zoneMinutes = z => z < FRONT ? 6 + z * 1.8 : 38 + (z - FRONT) * .35;
const lapsFor = z => zoneMinutes(z) / 2.5; // 2.5 = 1周にかかる分数
const lapXp = z => { const l = refLv(z); return Math.ceil((z < FRONT ? xpNeed(l) + xpNeed(l + 1) : xpNeed(l) * .75) / lapsFor(z)); };
const lapGold = z => Math.round(60 * Math.pow(z + 1, 1.45));

// ---- 才能盤（5列5段）。マスは技かパッシブだけ。冒険者の種から、マスの数・形・中身を決める ----
const COLS = 5, ROWS = 5, START = 12, SHEET_COST = [2, 4, 6];
const boardCache = new Map(), MAGE = [0, 0, 0, 1, 1, 1, 0, 1]; // 職の系統ごとに、魔法が主なら1
const fitSkill = (s, mg) => s.kind === 'B' ? !s.fx.some(f => f.k === 'up' && f.st === (mg ? 'atk' : 'int') && s.fx.length < 3) : (s.kind === 'P') !== !!mg;
const fitPass = (p, mg) => !p.fx.every(([k]) => (mg ? ['atk%', '初atk', '通', '反'] : ['int%', '初int', '癒']).includes(k));
function board(a) {
  const line = JOBS[a.job].line, key = a.seed + '/' + line; if (boardCache.has(key)) return boardCache.get(key);
  const R = rng(a.seed ^ 0x51ab), mg = MAGE[line], sheets = [], used = new Set();
  const draw = (pool, read, ok) => { let best = null; for (let g = 0; g < 60; g++) { const src = pool[R.int(pool.length)], x = read(src); if (used.has(x.name)) continue; best = x; if (ok(x, mg) || R.chance(18)) break; } used.add(best.name); return best; };
  for (let t = 0; t < 3; t++) {
    const cells = new Map(), order = [START], size = 9 + R.int(8); cells.set(START, { at: START, links: [], dist: 0 });
    const nb = c => { const x = c % COLS, y = (c / COLS) | 0, o = []; if (x) o.push(c - 1); if (x < COLS - 1) o.push(c + 1); if (y) o.push(c - COLS); if (y < ROWS - 1) o.push(c + COLS); return o; };
    while (cells.size < size) { const from = R.chance(50) ? order[order.length - 1] : R.pick(order), free = nb(from).filter(c => !cells.has(c)); if (!free.length) { order.unshift(order.pop()); continue; } const c = R.pick(free); cells.set(c, { at: c, links: [from], dist: cells.get(from).dist + 1 }); cells.get(from).links.push(c); order.push(c); }
    for (let i = 0; i < 3; i++) { const p = R.pick(order), q = R.pick(nb(p)); if (cells.has(q) && !cells.get(p).links.includes(q)) { cells.get(p).links.push(q); cells.get(q).links.push(p); } }
    const kinds = Array.from({ length: size - 1 }, (_, i) => i < Math.round(size * .44)); for (let i = kinds.length - 1; i > 0; i--) { const j = R.int(i + 1); [kinds[i], kinds[j]] = [kinds[j], kinds[i]]; }
    [...cells.values()].forEach((c, i) => { const sk = i > 0 && kinds[i - 1]; if (sk) { c.s = draw(T_SKILLS[t], skill, fitSkill); c.name = c.s.name; c.good = fitSkill(c.s, mg); } else { c.p = draw(T_PASSIVES[t], passive, fitPass); c.name = c.p.name; c.good = fitPass(c.p, mg); } });
    sheets.push(cells);
  }
  boardCache.set(key, sheets); if (boardCache.size > 90) boardCache.delete(boardCache.keys().next().value);
  return sheets;
}
const cellText = c => c.s ? skText(c.s) : passText(c.p);
const spentPts = a => a.open.reduce((s, o, t) => s + o.length * SHEET_COST[t], 0);
const freePts = a => a.lv - spentPts(a);
const canOpen = (a, t, at) => { const c = board(a)[t].get(at); return !!c && JOBS[a.job].tier >= t && !a.open[t].includes(at) && freePts(a) >= SHEET_COST[t] && (at === START || c.links.some(l => a.open[t].includes(l))); };

// そのマスを開けるまでに要るマス（近い道）。開いているマスか真ん中から数える
function pathTo(a, t, at) {
  const B = board(a)[t], op = a.open[t]; if (op.includes(at)) return []; const from = new Map(), q = op.length ? [...op] : [START]; for (const c of q) from.set(c, -1);
  while (q.length) { const c = q.shift(); if (c === at) break; for (const l of B.get(c).links) if (!from.has(l)) { from.set(l, c); q.push(l); } }
  const o = []; for (let c = at; c >= 0 && !op.includes(c); c = from.get(c)) o.unshift(c); return o;
}

// ---- 冒険者 ----
const jobChain = j => { const o = []; while (j >= 0) { o.unshift(j); j = JOBS[j].parent; } return o; };
const nextJobs = a => { const j = JOBS[a.job]; return j.tier < 2 ? JOBS.map((x, i) => i).filter(i => JOBS[i].parent === a.job) : []; };
function skillsOf(a) { const o = []; for (const j of jobChain(a.job)) JOBS[j].skills.forEach((s, i) => { const lv = LEARN[JOBS[j].tier][i]; o.push({ s: skill(s), lv, ok: a.lv >= lv, job: j }); }); if (a.u >= 0) o.unshift({ s: skill(UNIQUES[a.u][6]), lv: 1, ok: true, job: -1 }); eachOpen(a, c => { if (c.s) o.push({ s: c.s, lv: 1, ok: true, job: -2 }); }); return o; }
function eachOpen(a, f) { const B = board(a); a.open.forEach((op, t) => { for (const at of op) { const c = B[t].get(at); if (c) f(c); } }); }
// 特性の番号。SSR以上は2つ、LR以上は3つ。増える分は冒険者の種から決まる
function traitsOf(a) { const n = a.rar >= 5 ? 3 : a.rar >= 3 ? 2 : 1, o = [a.trait]; if (n > 1) { const R = rng(a.seed ^ 0x7a11); while (o.length < n) { const t = R.int(TRAITS.length); if (!o.includes(t)) o.push(t); } } return o; }
const usable = a => skillsOf(a).filter(x => x.ok && !a.off.includes(x.s.name)).map(x => x.s); // 覚えていて、切っていない技
function passivesOf(a) {
  const o = traitsOf(a).map(t => ({ p: passive(TRAITS[t]), from: '特性', ok: true, lv: 1 })); if (a.u >= 0) o.unshift({ p: passive(UNIQUES[a.u][7]), from: '固有', ok: true, lv: 1 });
  for (const j of jobChain(a.job)) JOBS[j].passives.forEach((s, i) => { const lv = LEARN[JOBS[j].tier][3 + i]; o.push({ p: passive(s), from: JOBS[j].name, ok: a.lv >= lv, lv }); });
  eachOpen(a, c => { if (c.p) o.push({ p: c.p, from: '才能', ok: true, lv: 1 }); });
  return o;
}
// 同じ土地の3つをそろえているか。そろっていれば、その土地の一式
const setInfo = r => { const [n, f] = SETS[WORLD[r].s]; return { n, r, fx: passive('x/' + f).fx }; };
const setOf = a => { if (a.eq.some(e => e == null)) return null; const r = item(a.eq[0]).r; return item(a.eq[1]).r === r && item(a.eq[2]).r === r ? setInfo(r) : null; };
// 職業の組。部隊の全員に効く
function teamOf(ms) {
  const l = ms.filter(Boolean).map(a => JOBS[a.job].line), has = new Set(l), o = TEAMS.filter(t => t[1].every(x => has.has(x))).map(t => [t[0], t[2]]); if (l.length === 5 && has.size === 5) o.push(TEAM_ALL); if ([...has].some(x => l.filter(y => y === x).length >= 3)) o.push(TEAM_SAME);
  return o.map(([n, f]) => ({ n, fx: passive('x/' + f).fx }));
}
function bag(a, extra) { const m = {}; const add = fx => { for (const [k, n] of fx) m[k] = (m[k] || 0) + n; }; for (const x of passivesOf(a)) if (x.ok) add(x.p.fx); for (const id of a.eq) if (id != null) add(item(id).fx); const s = setOf(a); if (s) add(s.fx); if (extra) for (const t of extra) add(t.fx); return m; }
function stats(a, extra) {
  const j = JOBS[a.job], s = S(a.lv), b = bag(a, extra), st = [], up = a.u >= 0 ? UNIQUES[a.u][5] : null;
  for (let i = 0; i < 7; i++) { if (i === 1) { st.push(Math.round(100 + (j.w[1] * a.ap[1] * (up ? up[1] : 1) - 1) * 20 + (b.気回 || 0))); continue; } // CTゲージのたまる速さ（%）
    let v = s * j.w[i] * a.ap[i] * (up ? up[i] : 1) * RAR_UP[a.rar]; if (i === 0) v = v * 4.4 + 115; for (const id of a.eq) if (id != null) v += item(id).st[i]; v *= 1 + (b[SK[i] + '%'] || 0) / 100; st.push(Math.min(CAP, Math.max(1, Math.round(v)))); }
  let crt = j.crt + (b.会 || 0); const w = a.eq[0] != null ? item(a.eq[0]) : null; if (w) crt += w.crt;
  return { st, crt: Math.min(CRT_CAP, crt), crd: Math.min(CRD_CAP, 150 + (b.倍 || 0)), bag: b, wel: w ? w.el : '無' };
}
const power = a => { const { st, crt, crd } = stats(a), m = Math.max(st[2], st[4]); return Math.round((m * (1 + crt / 100 * (crd / 100 - 1)) * 2 * st[1] / 100 + st[0] / 6 + (st[3] + st[5]) * .7 + st[6] * .6)); };

// 冒険者。used に入っている名前は避ける
function makeAdv(R, lv, job, id, used, rar = 0) {
  const line = job ?? R.int(8), free = used ? NAMES.filter(n => !used.has(n)) : NAMES, name = R.pick(free.length ? free : NAMES); used?.add(name);
  const ap = Array.from({ length: 7 }, () => Math.round((.86 + (R() + R()) * .15) * 100) / 100);
  // 高いレアリティほど、マスの多い才能盤を引きやすい
  let seed = 0, top = -1; for (let i = 0; i < RAR_BOARD[rar]; i++) { const s = Math.floor(R() * 4294967295), n = rar < 2 ? 0 : board({ seed: s, job: line }).reduce((t, b) => t + b.size, 0); if (n > top) { top = n; seed = s; } }
  return { id, u: -1, rar, name, el: R.pick(['炎', '水', '風', '炎', '水', '風', '光', '闇', '無']), job: line, lv, xp: 0, ap, trait: R.int(TRAITS.length), seed, open: [[], [], []], eq: [null, null, null], off: [], lock: false };
}
function makeUnique(u, lv, id) { const q = UNIQUES[u], R = rng(7919 * (u + 3)); return { id, u, rar: U_RAR[u], name: q[2], el: q[4], job: q[3], lv, xp: 0, ap: [1, 1, 1, 1, 1, 1, 1], trait: R.int(TRAITS.length), seed: Math.floor(R() * 4294967295), open: [[], [], []], eq: [null, null, null], off: [], lock: false }; }
const apRank = a => a.ap.reduce((s, v) => s + v, 0) / 7;
// 元になる表は起動後に書き換えられないよう凍らせる
const freeze = o => { if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); Object.values(o).forEach(freeze); } };
for (const t of [WORLD, DROPS, JOBS, TRAITS, UNIQUES, U_TITLE, U_RAR, RAR_UP, RAR_RATE, T_SKILLS, T_PASSIVES, NAMES, LEARN, TIER_LV, MOVES]) freeze(t);
return { TEAMS, TEAM_ALL, TEAM_SAME, MOVES, FIND_FX, STRONG, weather, setInfo, setOf, teamOf, pathTo, JOBS, NAMES, UNIQUES, U_TITLE, TRAITS, WEAPONS, ARMORS, LEARN, TIER_LV, STATS, SK, ELS, ROLES, CAP, cut, rng, newSeed, skill, passive, fxText, passText, isAil, skText, skShort, WORLD, REGIONS, ENEMIES, zr, zoneName, zoneEnemies, zoneBoss, matName, matDesc, refLv, S, gearPow, item, dropOf, itemIds, validItem, recipe, canWear, xpNeed, zoneMinutes, lapXp, lapGold, COLS, board, cellText, spentPts, freePts, canOpen, jobChain, nextJobs, skillsOf, usable, passivesOf, bag, stats, power, makeAdv, makeUnique, apRank, RAR, RAR_RATE, RAR_NAMED, U_RAR, skillCt, traitsOf, WEAK, zk, CRT_CAP, CRD_CAP, MAX_LV, FRONT, ZONES, ROWS, START, SHEET_COST };
});
