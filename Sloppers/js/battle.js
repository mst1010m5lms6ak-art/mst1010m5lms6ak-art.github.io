'use strict';
/* ===== 技の書式の解釈、説明文の生成、戦闘の進行、行動判断 ===== */
(() => {
  const S = SLP, { clamp, rnd } = S;
  /* 状態一覧 [短い表記, 種別 1強化 -1弱体 -2異常, 説明] */
  const ST = {
    atkUp: ['攻↑', 1, '攻撃'], defUp: ['守↑', 1, '守り'], spdUp: ['速↑', 1, 'SPD'], crtUp: ['会↑', 1, 'CRT'], crdUp: ['傷↑', 1, 'CRT.D'], avdUp: ['避↑', 1, 'AVD'], dmgUp: ['与↑', 1, '与ダメージ'],
    guard: ['軽減', 1, '被ダメージ減'], regen: ['再生', 1, '再生'], shield: ['盾', 1, '盾'], taunt: ['挑発', 1, '挑発'], immune: ['無効', 1, '弱体と異常を無効'], reflect: ['反射', 1, '反射'], endure: ['根性', 1, '根性'],
    atkDn: ['攻↓', -1, '攻撃'], defDn: ['守↓', -1, '守り'], spdDn: ['速↓', -1, 'SPD'], vuln: ['脆い', -1, '被ダメージ増'], healDn: ['癒↓', -1, '回復量'],
    poison: ['毒', -2, '毒'], burn: ['炎上', -2, '炎上'], bleed: ['出血', -2, '出血'], para: ['麻痺', -2, '麻痺'], sleep: ['眠り', -2, '眠り'], freeze: ['凍結', -2, '凍結'], silence: ['沈黙', -2, '沈黙'], blind: ['暗闇', -2, '暗闇']
  };
  const DOT = { poison: 1, burn: 1, bleed: 1 }, HARD = { para: 1, sleep: 1, freeze: 1 };
  const TGT = { e1: '敵1体', el: '最も弱った敵', ea: '敵全体', er: '敵ランダム', self: '自分', a1: '味方1人', al: '最も傷ついた味方', aa: '味方全体', dead: '倒れた味方' };

  /* ---------- 書式の解釈。k=効果量の倍率（専用武器の段階で使う） ---------- */
  const cache = new Map();
  const parse = (str, k = 1) => {
    const key = k + str; let r = cache.get(key); if (r) return r;
    r = str.split(';').map(x => x.trim()).filter(Boolean).map(cl => {
      const tk = cl.split(/\s+/), t = tk.shift(), o = { t }; const q = v => Math.round(v * k);
      for (let i = 0; i < tk.length; i++) {
        const w = tk[i]; let m;
        if (w[0] === '+') {
          o.k = 'st'; o.key = w.slice(1); if (!ST[o.key]) throw new Error('状態: ' + cl);
          o.v = q(+tk[++i]); o.n = +tk[++i]; o.c = 100; if (tk[i + 1] && tk[i + 1].endsWith('%')) o.c = parseInt(tk[++i], 10);
        } else if ((m = /^d(\d+)(?:x(\d+))?$/.exec(w))) { o.k = 'dmg'; o.v = q(+m[1]); o.x = +(m[2] || 1); o.b = 0; }
        else if ((m = /^b(\d+)$/.exec(w))) o.b = q(+m[1]);
        else if ((m = /^(pen|crt|ls|ex|rage)(\d+)$/.exec(w))) o[m[1]] = +m[2];
        else if ((m = /^vs:(\w+)\+(\d+)$/.exec(w))) { o.vs = m[1]; o.vsv = +m[2]; }
        else if ((m = /^by(DEF|RES|HP)$/.exec(w))) o.by = m[1].toLowerCase();
        else if ((m = /^(hp|h|sh|g|cl|dp|cd|rv)(-?\d+)$/.exec(w))) { o.k = m[1]; o.v = 'cl dp cd'.includes(m[1]) ? +m[2] : q(+m[2]); }
        else throw new Error('書式: ' + cl + ' / ' + w);
      }
      if (!TGT[t] || !o.k) throw new Error('対象: ' + cl);
      return o;
    });
    cache.set(key, r); return r;
  };
  const MODN = { hp: 'HP', atk: 'ATK', def: 'DEF', int: 'INT', res: 'RES', spd: 'SPD', avd: 'AVD', crt: 'CRT', crd: 'CRT.D', brk: 'BREAK', heal: '回復量', el: '弱点ダメージ', dot: '継続ダメージ', ail: '異常耐性', cut: '被ダメージ減' };
  const parsePas = (str, k = 1) => {
    const out = { mods: [], trig: [] };
    if (!str) return out;
    for (const seg of str.split('|')) {
      const i = seg.indexOf(': '), head = seg.slice(0, i).trim(), body = seg.slice(i + 2).trim(); let m;
      if ((m = /^(self|team)(?:\[(\w+)\])?$/.exec(head))) {
        const v = {}; for (const w of body.split(/\s+/)) { const a = /^(\w+)\+(\d+)$/.exec(w); if (!a || !MODN[a[1]]) throw new Error('能力: ' + seg); v[a[1]] = Math.round(+a[2] * k); }
        out.mods.push({ who: m[1], only: m[2], v });
      } else if ((m = /^(start|turn|hit|crit|kill|hurt|brk|down|hp(\d+)|every(\d+))(?: (\d+)%)?$/.exec(head))) {
        const on = m[2] ? 'low' : m[3] ? 'every' : m[1];
        out.trig.push({ on, n: +(m[2] || m[3] || 0), c: +(m[4] || 100), cl: parse(body, k) });
      } else throw new Error('契機: ' + seg);
    }
    return out;
  };

  /* ---------- 説明文 ---------- */
  const say = (o, type) => {
    const T = TGT[o.t], c = o.c < 100 ? `（${o.c}%）` : '';
    if (o.k === 'dmg') {
      let s = `${T}に${o.by ? { def: 'DEF基準', res: 'RES基準', hp: 'HP基準' }[o.by] + 'の' : ''}${type === 'm' ? '魔法' : '物理'}${o.v}%${o.x > 1 ? '×' + o.x : ''}`; const e = [];
      if (o.b) e.push('BREAK' + o.b * o.x); if (o.pen) e.push(`防御${o.pen}%無視`); if (o.crt) e.push(`CRT+${o.crt}%`); if (o.ls) e.push(`${o.ls}%吸収`); if (o.ex) e.push(`HP半分以下の敵に+${o.ex}%`);
      if (o.rage) e.push(`自分のHPが減るほど最大+${o.rage}%`); if (o.vs) e.push(`${ST[o.vs][1] < -1 ? ST[o.vs][0] : ST[o.vs][2] + '低下'}の敵に+${o.vsv}%`);
      return s + (e.length ? `（${e.join('、')}）` : '');
    }
    if (o.k === 'st') {
      const [nm, kind, full] = ST[o.key], n = `${o.n}行動`;
      if (o.key === 'taunt') return `${T}に敵の狙いを集める ${n}`;
      if (DOT[o.key]) return `${T}に${nm}${o.v}% ${n}${c}`;
      if (o.key === 'para') return `${T}に麻痺（${o.v}%で動けない） ${n}${c}`;
      if (o.key === 'blind') return `${T}に暗闇（命中-${o.v}%） ${n}${c}`;
      if (kind === -2) return `${T}に${nm} ${n}${c}`;
      if (o.key === 'endure') return `${T}が一度だけHP1で耐える ${n}`;
      if (o.key === 'immune') return `${T}は弱体と異常を受けない ${n}`;
      if (o.key === 'regen') return `${T}が行動ごとにHP${o.v}%再生 ${n}`;
      if (o.key === 'reflect') return `${T}が受けたダメージの${o.v}%を反射 ${n}`;
      if (o.key === 'guard') return `${T}の被ダメージ-${o.v}% ${n}`;
      if (o.key === 'vuln') return `${T}の被ダメージ+${o.v}% ${n}${c}`;
      return `${T}の${full}${kind > 0 ? '+' : '-'}${o.v}% ${n}${c}`;
    }
    return { h: `${T}を${o.v}%で回復`, hp: `${T}のHPを${o.v}%回復`, sh: `${T}に最大HP${o.v}%の盾`, g: o.v > 0 ? `${T}の行動を${o.v}%早める` : `${T}の行動を${-o.v}%遅らせる`, cl: `${T}の弱体と異常を${o.v}個消す`, dp: `${T}の強化を${o.v}個消す`, cd: `${T}の技の待ちを${o.v}短縮`, rv: `${T}1人をHP${o.v}%で起こす` }[o.k];
  };
  const TRG = { start: '戦闘開始時', turn: '行動のたび', hit: '攻撃を当てると', crit: '会心が出ると', kill: '敵を倒すと', hurt: '攻撃を受けると', brk: '敵がBREAKすると', down: '味方が倒れると' };
  const sayPas = (str, type, k = 1) => {
    const p = parsePas(str, k), out = [];
    for (const m of p.mods) out.push(`${m.who === 'self' ? '自分' : m.only ? '味方の' + (S.ELEM[m.only] ? S.ELEM[m.only][0] + '属性' : S.RACE[m.only]) : '味方全体'}の${Object.entries(m.v).map(([a, v]) => `${MODN[a]}+${v}%`).join('、')}`);
    for (const t of p.trig) out.push(`${t.on === 'low' ? `HP${t.n}%以下になると一度だけ` : t.on === 'every' ? `${t.n}行動ごとに` : TRG[t.on]}${t.c < 100 ? t.c + '%で' : ''} ${t.cl.map(o => say(o, type)).join('、')}`);
    return out;
  };
  const saySkill = (str, type) => parse(str).map(o => say(o, type));

  /* ---------- 戦闘 ---------- */
  const GAUGE = 1000;
  const elemRate = (a, b) => S.BEATS[a] === b ? 1.5 : S.BEATS[b] === a && !(a === 'light' || a === 'dark') ? 0.75 : 1;
  const BRKMAX = [70, 170, 340, 620, 700];

  class Battle {
    /* o: {allies:[spec], waves:[[spec]], endless, limit} */
    constructor(o) {
      this.o = o; this.wave = -1; this.ev = []; this.over = null; this.acts = 0; this.waveActs = 0; this.dealt = 0; this.taken = 0; this.healed = 0; this.brks = 0; this.seq = 0; this.firstDown = null; this.lastHitBy = null;
      this.allies = o.allies.map((s, i) => this.unit(s, 0, i)); this.foes = [];
      this.mods(this.allies); this.nextWave();
    }
    unit(s, side, i) {
      const pas = [].concat(s.pas || []);
      return { ...s, side, i, key: side * 10 + i, st: {}, cds: s.sk.map((k, j) => j === 0 ? 0 : Math.min(2, k.cd - 1)), g: rnd() * 220, cnt: 0, low: {}, mods: { hp: 0, atk: 0, def: 0, int: 0, res: 0, spd: 0, avd: 0, crt: 0, crd: 0, brk: 0, heal: 0, el: 0, dot: 0, ail: 0, cut: 0 }, passive: pas, hardN: 0, broken: false, dead: false };
    }
    mods(team) {
      for (const u of team) for (const p of u.passive) for (const m of p.mods) {
        for (const t of m.who === 'self' ? [u] : team) { if (m.only && t.el !== m.only && t.race !== m.only && t.cls !== m.only) continue; for (const k in m.v) t.mods[k] += m.v[k]; }
      }
      for (const u of team) {
        if (u.xmod) for (const k in u.xmod) u.mods[k] += u.xmod[k];
        const b = u.base, m = u.mods; u.b = { atk: b.atk * (1 + m.atk / 100), int: b.int * (1 + m.int / 100), def: b.def * Math.max(0.1, 1 + m.def / 100), res: b.res * Math.max(0.1, 1 + m.res / 100), spd: b.spd * (1 + m.spd / 100), avd: b.avd + m.avd, crt: b.crt + m.crt, crd: b.crd + m.crd };
        u.mhp = Math.max(1, Math.round(b.hp * (1 + m.hp / 100))); u.hp = u.mhp;
        if (u.side) { u.bmax = Math.round(BRKMAX[u.rank || 0] * Math.max(0.3, 1 + m.brk / 100)); u.brk = u.bmax; } else u.bmax = 0;
        u.trig = {}; for (const p of u.passive) for (const t of p.trig) (u.trig[t.on] = u.trig[t.on] || []).push(t);
      }
    }
    live(side) { return (side ? this.foes : this.allies).filter(u => !u.dead); }
    emit(k, d) { d.k = k; this.ev.push(d); return d; }
    v(u, key) { const s = u.st[key]; return s ? s.v : 0; }
    atkOf(u, by) { const m = 1 + (this.v(u, 'atkUp') - this.v(u, 'atkDn')) / 100; if (by === 'hp') return u.mhp * 0.078 * m; if (by) return u.b[by] * (1 + (this.v(u, 'defUp') - this.v(u, 'defDn')) / 100) * m; return (u.type === 'm' ? u.b.int : u.b.atk) * Math.max(0.2, m); }
    defOf(u, type) { return (type === 'm' ? u.b.res : u.b.def) * Math.max(0.15, 1 + (this.v(u, 'defUp') - this.v(u, 'defDn') - (u.st.burn ? 10 : 0)) / 100); }
    spdOf(u) { return u.b.spd * clamp(1 + (this.v(u, 'spdUp') - this.v(u, 'spdDn')) / 100, 0.35, 2); }
    crtOf(u, o) { return clamp(u.b.crt + this.v(u, 'crtUp') + (o && o.crt || 0), 0, 90); }
    evadeOf(a, t) { if (t.broken || t.st.sleep || t.st.freeze) return this.v(a, 'blind') / 100; return 1 - (1 - clamp(t.b.avd + this.v(t, 'avdUp'), 0, 60) / 100) * (1 - this.v(a, 'blind') / 100); }
    /* 会心と乱数を除いた1発分 */
    raw(a, t, o) {
      const A = this.atkOf(a, o.by), D = this.defOf(t, a.type) * (1 - (o.pen || 0) / 100), er = elemRate(a.el, t.el);
      let m = o.v / 100 * A * A / (A + D) * er * (er > 1 ? 1 + a.mods.el / 100 : 1);
      m *= (1 + this.v(a, 'dmgUp') / 100) * (1 + this.v(t, 'vuln') / 100) * (1 - clamp(t.mods.cut, 0, 60) / 100) * (1 - this.v(t, 'guard') / 100);
      if (t.broken) m *= 1.6;
      if (o.vs && t.st[o.vs]) m *= 1 + o.vsv / 100;
      if (o.ex && t.hp < t.mhp / 2) m *= 1 + o.ex / 100;
      if (o.rage) m *= 1 + o.rage / 100 * (1 - a.hp / a.mhp);
      if (a.side) m *= 1 + this.fury();
      return m;
    }
    fury() { const lim = this.o.endless ? 60 : (this.big ? 130 : 55); return this.waveActs > lim ? (this.waveActs - lim) * (this.o.endless ? 0.05 : 0.03) : 0; }
    est(a, t, o) { const c = this.crtOf(a, o) / 100; return this.raw(a, t, o) * (1 + c * ((a.b.crd + this.v(a, 'crdUp')) / 100 - 1)) * o.x * (1 - this.evadeOf(a, t)); }

    nextWave() {
      this.wave++; this.waveActs = 0;
      this.foes = this.o.waves[this.wave].map((s, i) => this.unit(s, 1, i)); this.mods(this.foes);
      this.big = this.foes.some(f => f.rank >= 2);
      for (const f of this.foes) f.g = rnd() * 300;
      this.emit('wave', { n: this.wave, of: this.o.waves.length, foes: this.foes });
      for (const u of this.wave ? this.foes : [...this.allies, ...this.foes]) this.fire(u, 'start', null, 0);
      return true;
    }
    /* 1行動ぶん進めて出来事の一覧を返す */
    next() {
      if (this.over) return this.take();
      if (!this.live(1).length) { if (this.wave + 1 < this.o.waves.length) { this.nextWave(); return this.take(); } return this.finish('win'); }
      if (!this.live(0).length) return this.finish('lose');
      if (this.o.limit && this.acts >= this.o.limit) return this.finish('time');
      const all = [...this.live(0), ...this.live(1)]; let u = null, best = Infinity;
      for (const x of all) { const need = Math.max(0, (GAUGE - x.g) / this.spdOf(x)); if (need < best) { best = need; u = x; } }
      for (const x of all) x.g += this.spdOf(x) * best;
      u.g = 0; this.acts++; this.waveActs++; this.turn(u);
      this.emit('gauge', { v: [...this.allies, ...this.foes].map(x => [x.key, clamp(x.g / GAUGE, 0, 1)]) });
      if (!this.live(0).length) this.finish('lose', 1);
      else if (!this.live(1).length && this.wave + 1 >= this.o.waves.length) this.finish('win', 1);
      return this.take();
    }
    take() { const e = this.ev; this.ev = []; return e; }
    finish(r, keep) { if (!this.over) { this.over = r; this.emit('end', { r }); } return keep ? null : this.take(); }

    turn(u) {
      u.cnt++;
      if (u.broken) { u.broken = false; u.bmax = Math.round(u.bmax * 1.12); u.brk = u.bmax; this.emit('recover', { u }); }
      for (let i = 0; i < u.cds.length; i++) if (u.cds[i] > 0) u.cds[i]--;
      for (const k in DOT) { const s = u.st[k]; if (s) { this.hurtRaw(u, s.d, k, s.by); if (u.dead) return; } }
      if (u.st.regen) this.heal(u, u, u.mhp * u.st.regen.v / 100, '再生');
      this.fire(u, 'turn', null, 0);
      if (u.trig.every) for (const t of u.trig.every) if (u.cnt % t.n === 0 && rnd() * 100 < t.c) this.run(u, t.cl, null, 1);
      if (u.dead || !this.live(1 - u.side).length) return;
      const cc = u.st.sleep ? 'sleep' : u.st.freeze ? 'freeze' : u.st.para && rnd() * 100 < u.st.para.v ? 'para' : null;
      if (cc) this.emit('skip', { u, why: cc });
      else {
        const c = this.choose(u), sk = c.i < 0 ? u.basic : u.sk[c.i];
        if (c.i >= 0) u.cds[c.i] = sk.cd;
        this.emit('act', { u, name: sk.name, ult: c.i === 1 && sk.cd >= 6, t: c.t, basic: c.i < 0 });
        this.run(u, sk.cl, c.t, 0, c.a);
      }
      if (u.dead) return;
      for (const k in u.st) { const s = u.st[k]; if (s.n < 90 && --s.n <= 0) { delete u.st[k]; this.emit('off', { u, key: k }); } }
      this.checkLow(u);
    }
    /* 契機つき効果 */
    fire(u, on, other, depth) {
      const L = u.trig && u.trig[on]; if (!L || u.dead || depth > 1) return;
      for (const t of L) if (rnd() * 100 < t.c) this.run(u, t.cl, other, depth + 1);
    }
    checkLow(u) { const L = u.trig.low; if (!L || u.dead) return; const p = u.hp / u.mhp * 100; for (const t of L) if (p <= t.n && !u.low[t.n]) { u.low[t.n] = 1; this.emit('note', { u, key: 'low' }); this.run(u, t.cl, null, 1); } }
    targets(u, code, foe, ally) {
      const E = this.live(1 - u.side), A = this.live(u.side);
      switch (code) {
        case 'e1': return foe && !foe.dead && foe.side !== u.side ? [foe] : E.length ? [this.aim(u, E)] : [];
        case 'el': { const T = this.taunted(u, E); return T.length ? [T.reduce((a, b) => a.hp / a.mhp <= b.hp / b.mhp ? a : b)] : []; }
        case 'ea': return E; case 'er': return E; case 'self': return u.dead ? [] : [u];
        case 'a1': { if (ally && !ally.dead) return [ally]; const o = A.filter(x => x !== u); return [(o.length ? o : A).reduce((a, b) => this.worth(a) >= this.worth(b) ? a : b)]; }
        case 'al': return A.length ? [A.reduce((a, b) => a.hp / a.mhp <= b.hp / b.mhp ? a : b)] : [];
        case 'aa': return A; case 'dead': { const d = (u.side ? this.foes : this.allies).filter(x => x.dead); return d.length ? [d.reduce((a, b) => this.worth(a) >= this.worth(b) ? a : b)] : []; }
      }
      return [];
    }
    taunted(u, E) { const t = E.filter(x => x.st.taunt); return t.length ? t : E; }
    aim(u, E) { E = this.taunted(u, E); return E.reduce((a, b) => this.threat(a) * (1.6 - a.hp / a.mhp) >= this.threat(b) * (1.6 - b.hp / b.mhp) ? a : b); }
    /* 効果の列を実行。foe=主な対象 */
    run(u, cls, foe, depth, ally) {
      let hitT = null, crit = false; const hurt = new Set();
      for (const o of cls) {
        if (u.dead && o.t === 'self') continue;
        if (o.k === 'dmg') {
          const T = this.targets(u, o.t, foe); if (!T.length) continue;
          for (let x = 0; x < o.x; x++) {
            const L = o.t === 'er' ? [S.pick(this.taunted(u, this.live(1 - u.side)).length ? this.live(1 - u.side) : T)] : T;
            for (const t of L) { if (!t || t.dead) continue; const r = this.strike(u, t, o, x); if (r) { hitT = hitT && !hitT.dead ? hitT : t; if (r.crit) crit = true; hurt.add(t); } if (u.dead) break; }
            if (u.dead || !this.live(1 - u.side).length) break;
          }
          continue;
        }
        for (const t of this.targets(u, o.t, foe, ally)) this.apply(u, t, o);
      }
      if (hitT) { this.fire(u, 'hit', hitT, depth); if (crit) this.fire(u, 'crit', hitT, depth); }
      for (const t of hurt) if (!t.dead) { this.fire(t, 'hurt', u, depth); this.checkLow(t); }
    }
    strike(u, t, o, x) {
      if (rnd() < this.evadeOf(u, t)) { this.emit('miss', { u, t, x }); return null; }
      const crit = rnd() * 100 < this.crtOf(u, o); let d = this.raw(u, t, o) * (0.94 + rnd() * 0.12); if (crit) d *= (u.b.crd + this.v(u, 'crdUp')) / 100;
      const er = elemRate(u.el, t.el); let brk = 0;
      if (t.bmax && !t.broken && o.b) { brk = o.b * (1 + u.mods.brk / 100) * (er > 1 ? 1.4 : 1) * (t.st.freeze ? 1.5 : 1); t.brk = Math.max(0, t.brk - brk); }
      this.damage(t, d, { u, crit, er, x });
      if (o.ls && !u.dead) this.heal(u, u, Math.min(d * o.ls / 100, u.mhp * 0.25), '吸収');
      if (t.st.reflect && !u.dead) this.hurtRaw(u, Math.min(d * t.st.reflect.v / 100, u.mhp * 0.06), 'reflect', t);
      if (t.st.sleep) { delete t.st.sleep; this.emit('off', { u: t, key: 'sleep' }); }
      if (!t.dead && t.bmax && !t.broken && t.brk <= 0) {
        t.broken = true; t.g = -550; this.brks++; this.emit('break', { t, u }); for (const a of this.live(u.side)) this.fire(a, 'brk', t, 0);
      }
      return { crit };
    }
    damage(t, d, i) {
      d = Math.max(1, Math.round(d)); let left = d, sh = t.st.shield;
      if (sh) { const a = Math.min(sh.hp, left); sh.hp -= a; left -= a; if (sh.hp <= 0) { delete t.st.shield; this.emit('off', { u: t, key: 'shield' }); } }
      t.hp -= left; if (t.side) this.dealt += d; else { this.taken += d; this.lastHitBy = i.u || null; }
      if (t.hp <= 0 && t.st.endure) { t.hp = 1; delete t.st.endure; this.emit('note', { u: t, key: 'endure' }); }
      if (this.o.endless && t.side && t.rank === 4 && t.hp <= 0) t.hp = t.mhp;
      t.hp = Math.max(0, t.hp);
      this.emit('dmg', { u: i.u, t, v: d, crit: !!i.crit, er: i.er || 1, hp: t.hp, dot: i.dot, x: i.x || 0, brk: t.bmax ? t.brk / t.bmax : 0 });
      if (t.hp <= 0) this.kill(t, i.u);
    }
    hurtRaw(t, d, dot, by) { this.damage(t, d, { u: by, dot }); }
    kill(t, by) {
      t.dead = true; t.hp = 0; t.st = {}; t.broken = false; this.emit('down', { t }); if (!t.side && !this.firstDown) this.firstDown = t;
      if (by && by.side !== t.side) this.fire(by, 'kill', null, 0);
      for (const a of this.live(t.side)) this.fire(a, 'down', null, 0);
    }
    heal(u, t, v, why) {
      if (t.dead) return; v *= 1 - this.v(t, 'healDn') / 100; const r = Math.min(Math.round(v), t.mhp - t.hp); if (r <= 0) return;
      t.hp += r; if (!t.side) this.healed += r; this.emit('heal', { u, t, v: r, hp: t.hp, why });
    }
    apply(u, t, o) {
      switch (o.k) {
        case 'h': return this.heal(u, t, this.atkOf(u) * o.v / 100 * 0.54 * (1 + u.mods.heal / 100));
        case 'hp': return this.heal(u, t, t.mhp * o.v / 100 * (1 + u.mods.heal / 200));
        case 'sh': { const v = Math.round(t.mhp * o.v / 100 * (1 + u.mods.heal / 200)), c = t.st.shield; t.st.shield = { v: 1, n: 4, hp: Math.min(t.mhp * 0.6, Math.max(c ? c.hp : 0, v) + (c ? Math.min(c.hp, v) * 0.35 : 0)) }; return this.emit('st', { u, t, key: 'shield', v: o.v }); }
        case 'g': { let g = o.v * 10; if (g < 0) { if (t.st.immune || t.broken) return; if (t.rank >= 2) g *= 0.5; } t.g = clamp(t.g + g, t.broken ? -600 : 0, GAUGE); if (g < -99 || g > 249) this.emit('push', { u, t, v: g / 10 }); return; }
        case 'cd': for (let i = 0; i < t.cds.length; i++) t.cds[i] = Math.max(0, t.cds[i] - o.v); return;
        case 'cl': case 'dp': { let n = o.v; const bad = o.k === 'cl', L = Object.keys(t.st).filter(k => bad ? ST[k][1] < 0 : ST[k][1] > 0 && k !== 'taunt').sort((a, b) => ST[a][1] - ST[b][1]); const gone = []; while (n-- > 0 && L.length) { const k = L.shift(); delete t.st[k]; gone.push(k); } if (gone.length) this.emit('strip', { u, t, keys: gone, good: bad }); return; }
        case 'rv': if (!t.dead) return; t.dead = false; t.hp = Math.round(t.mhp * o.v / 100); t.g = 0; t.st = {}; return this.emit('revive', { u, t, hp: t.hp });
        case 'st': {
          if (t.dead) return; const kind = ST[o.key][1]; let c = o.c;
          if (kind < 0) {
            if (t.st.immune) return this.emit('resist', { u, t, key: o.key });
            if (kind < -1) { c *= 1 - clamp(t.mods.ail, 0, 85) / 100; if (S.RRES[t.race] === o.key) c *= 0.4; if (HARD[o.key]) { if (t.broken) return; if (t.rank >= 2) c *= 0.55; c *= Math.pow(0.6, t.hardN); } }
            if (rnd() * 100 >= c) { if (kind < -1) this.emit('resist', { u, t, key: o.key }); return; }
            if (HARD[o.key]) t.hardN++;
          }
          const s = t.st[o.key], n = o.n + (t === u ? 1 : 0), d = DOT[o.key] ? this.atkOf(u) * o.v / 100 * 0.6 * (1 + u.mods.dot / 100) : 0;
          if (s) { s.v = Math.max(s.v, o.v); s.n = Math.max(s.n, n); if (d > (s.d || 0)) { s.d = d; s.by = u; } } else t.st[o.key] = { v: o.v, n, d, by: u };
          return this.emit('st', { u, t, key: o.key, v: o.v });
        }
      }
    }

    /* ---------- 行動判断。技と対象の組ごとに見込みを点数にして最大を選ぶ ---------- */
    worth(x) { return this.atkOf(x) * this.spdOf(x) * (x.cls === 'pr' ? 0.55 : x.cls === 'kn' ? 0.5 : 1); }
    /* 放置した時の危なさ */
    threat(x) { let v = x.cls === 'pr' ? 1.5 : x.cls === 'kn' ? 0.65 : x.cls === 'wi' || x.cls === 'as' || x.cls === 'ar' ? 1.25 : 1; if (x.rank >= 1 && x.side) v *= 1.15; if (x.st.atkUp || x.st.dmgUp) v *= 1.15; if (x.st.sleep || x.st.freeze) v *= 0.55; return v; }
    choose(u) {
      const E = this.live(1 - u.side), A = this.live(u.side); let best = { i: -1, t: null, s: -1 };
      const noise = u.side ? (u.rank >= 2 ? 0.05 : 0.22) : 0.03;
      const cand = [[-1, u.basic]]; if (!u.st.silence) u.sk.forEach((k, i) => { if (!u.cds[i]) cand.push([i, k]); });
      for (const [i, sk] of cand) {
        const need = sk.cl.some(o => o.t === 'e1'); const T = need ? this.taunted(u, E) : [null];
        for (const t of T) {
          let s = 0; for (const o of sk.cl) s += this.value(u, o, t, E, A, sk);
          if (i >= 0) s = s * 1.06 + 0.02;
          s *= 1 + (rnd() - 0.5) * noise * 2;
          if (s > best.s) best = { i, t, s };
        }
      }
      return best;
    }
    value(u, o, foe, E, A, sk) {
      let s = 0; const n = Math.min(o.n || 0, 3);
      if (o.k === 'dmg') {
        const L = o.t === 'e1' ? [foe] : o.t === 'el' ? this.targets(u, 'el') : E, split = o.t === 'er' ? 1 / E.length : 1;
        for (const t of L) {
          if (!t) continue; const e = this.est(u, t, o) * split, sh = t.st.shield ? t.st.shield.hp : 0, hp = t.hp + sh, th = this.threat(t);
          s += Math.min(e, hp) / t.mhp * th * (t.rank >= 2 ? 4 : 1); if (e >= hp * 0.98) s += 0.55 * th;
          if (t.bmax && !t.broken && o.b) { const b = o.b * o.x * split * (1 + u.mods.brk / 100) * (elemRate(u.el, t.el) > 1 ? 1.4 : 1); s += b >= t.brk ? 0.8 * th : b / t.bmax * 0.7 * th; }
          /* 大技はBREAK直前なら少し待つ */
          if (sk.cd >= 6 && o.v * o.x >= 350 && t.rank >= 2 && t.bmax && !t.broken && t.brk / t.bmax < 0.25 && o.b * o.x < t.brk) s *= 0.55;
        }
        return s;
      }
      const L = this.targets(u, o.t, foe);
      for (const t of L) {
        const miss = 1 - t.hp / t.mhp, p = t.hp / t.mhp;
        switch (o.k) {
          case 'h': case 'hp': { if (miss < 0.08) break; const v = o.k === 'h' ? this.atkOf(u) * o.v / 100 * 0.54 * (1 + u.mods.heal / 100) : t.mhp * o.v / 100; s += Math.min(v, t.mhp - t.hp) / t.mhp * (1 + 2.6 * miss * miss) * (p < 0.35 ? 1.7 : 1) * (this.v(t, 'healDn') ? 0.5 : 1); break; }
          case 'sh': if (!t.st.shield) s += o.v / 100 * (p < 0.5 ? 1.3 : 0.8); break;
          case 'g': if (o.v > 0) s += o.v / 100 * 0.45 * (t === u ? 0.9 : 1); else if (!t.broken && !t.st.immune) s += -o.v / 100 * 0.5 * this.threat(t) * (t.rank >= 2 ? 0.9 : 1); break;
          case 'cd': s += o.v * 0.07 * t.cds.filter(c => c > 0).length; break;
          case 'cl': { const b = Object.keys(t.st).filter(k => ST[k][1] < 0); s += Math.min(o.v, b.length) * 0.16 + (b.some(k => HARD[k] || k === 'silence') ? 0.3 : 0); break; }
          case 'dp': { const b = Object.keys(t.st).filter(k => ST[k][1] > 0 && k !== 'taunt'); s += Math.min(o.v, b.length) * 0.18; break; }
          case 'rv': s += 1.6; break;
          case 'st': {
            const cur = t.st[o.key]; if (cur && cur.n > 1 && cur.v >= o.v * 0.9) break; const c = o.c / 100, v = o.v / 100;
            if (ST[o.key][1] > 0) {
              const w = this.worth(t) / (this.worth(u) || 1);
              s += ({ atkUp: v * 0.75 * Math.min(1.6, w), dmgUp: v * 0.85 * Math.min(1.6, w), spdUp: v * 0.7, crtUp: v * 0.6 * Math.min(1.5, w), crdUp: v * 0.25, defUp: v * 0.35, avdUp: v * 0.45, guard: v * 0.55, regen: v * 2.2 * (miss + 0.35), taunt: t.hp / t.mhp > 0.4 ? 0.22 + 0.25 * Math.max(...A.map(x => x === t ? 0 : 1 - x.hp / x.mhp), 0) : 0, immune: 0.14, reflect: v * 0.25, endure: p < 0.5 ? 0.4 : 0.1 }[o.key] || 0) * n * 0.6;
            } else {
              if (t.st.immune) break; const th = this.threat(t) * (t.rank >= 2 ? 1.5 : 1);
              if (HARD[o.key]) { if (t.broken || t.st.sleep || t.st.freeze) break; s += c * 0.42 * th * Math.pow(0.6, t.hardN) * (t.rank >= 2 ? 0.5 : 1); break; }
              if (DOT[o.key]) { s += c * Math.min(this.atkOf(u) * v * 0.6 * n, t.hp) / t.mhp * th * (t.rank >= 2 ? 2.4 : 1); break; }
              s += ({ atkDn: v * 0.55, defDn: v * 0.6, spdDn: v * 0.5, vuln: v * 0.85, healDn: E.some(x => x.cls === 'pr') || t.st.regen ? 0.14 : 0.03, silence: t.sk.length ? 0.17 : 0, blind: v * 0.55 }[o.key] || 0) * c * n * 0.5 * th;
            }
          }
        }
      }
      return s;
    }
    /* 敗因の見立て */
    why() {
      const F = this.live(1), left = F.reduce((a, f) => a + f.hp, 0) / Math.max(1, this.foes.reduce((a, f) => a + f.mhp, 0)), A = this.allies, mhp = A.reduce((a, x) => a + x.mhp, 0);
      const bad = F.length ? A.filter(a => S.BEATS[F[0].el] === a.el).length : 0;
      if (this.waveActs < 14 || this.taken / Math.max(1, this.acts) > mhp / 26) return ['tough', bad >= 2 ? `${S.ELEM[F[0].el][0]}属性に弱い味方が${bad}人いる` : '受けるダメージが大きすぎる', bad >= 2 ? 'form' : 'gear'];
      if (this.big && !this.brks) return ['brk', '一度もBREAKできていない', 'form'];
      if (this.healed < this.taken * 0.25 && !A.some(a => a.cls === 'pr')) return ['heal', '回復役がいない', 'form'];
      if (this.waveActs > (this.big ? 130 : 55)) return ['dps', '倒しきる前に敵が勢いづいた', 'gear'];
      return left > 0.5 ? ['dps', '火力が足りない', 'gear'] : ['close', `あと${Math.max(1, Math.round(left * 100))}%だった`, 'gear'];
    }
  }
  Object.assign(S, { ST, TGT, MODN, parse, parsePas, say, saySkill, sayPas, elemRate, Battle, DOTS: DOT });
})();
