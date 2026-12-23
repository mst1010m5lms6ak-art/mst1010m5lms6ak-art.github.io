'use strict';
/* ===== 技の書式の解釈、説明文の生成、戦闘の進行、行動判断 ===== */
(() => {
  const S = SLP, { clamp, rnd } = S;
  /* 状態一覧 [名前, 種別 1強化 -1弱体 -2異常, 説明での呼び名] */
  const ST = {
    atkUp: ['攻撃力アップ', 1, '攻撃力'], defUp: ['防御力アップ', 1, '防御力'], spdUp: ['SPDアップ', 1, 'SPD'], crtUp: ['CRTアップ', 1, 'CRT'], crdUp: ['CRT.Dアップ', 1, 'CRT.D'], avdUp: ['AVDアップ', 1, 'AVD'], dmgUp: ['与ダメージアップ', 1, '与ダメージ'],
    guard: ['被ダメージ軽減', 1, '被ダメージ'], regen: ['再生', 1, '再生'], shield: ['シールド', 1, 'シールド'], taunt: ['挑発', 1, '挑発'], immune: ['弱体・異常無効', 1, '弱体・異常無効'], reflect: ['反射', 1, '反射'], endure: ['根性', 1, '根性'],
    atkDn: ['攻撃力ダウン', -1, '攻撃力'], defDn: ['防御力ダウン', -1, '防御力'], spdDn: ['SPDダウン', -1, 'SPD'], vuln: ['被ダメージアップ', -1, '被ダメージ'], healDn: ['回復量ダウン', -1, '回復量'],
    poison: ['毒', -2, '毒'], burn: ['炎上', -2, '炎上'], bleed: ['出血', -2, '出血'], para: ['麻痺', -2, '麻痺'], sleep: ['眠り', -2, '眠り'], freeze: ['凍結', -2, '凍結'], silence: ['沈黙', -2, '沈黙'], blind: ['暗闇', -2, '暗闇']
  };
  const DOT = { poison: 1, burn: 1, bleed: 1 }, HARD = { para: 1, sleep: 1, freeze: 1 };
  const TGT = { e1: '敵単体', el: 'HPが最も低い敵', ea: '敵全体', er: 'ランダムな敵', self: '自身', a1: '味方単体', al: 'HPが最も低い味方', aa: '味方全体', dead: '倒れた味方' };
  /* vs: と cnt: で使える条件 */
  const VS = { brk: 'BREAK中', ail: '異常中', dn: '弱体中', up: '強化中' };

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
        else if ((m = /^(full|gr|lt)(\d+)$/.exec(w))) o[m[1]] = +m[2];
        else if ((m = /^cnt:(ail|buf)\+(\d+)$/.exec(w))) { o.cnt = m[1]; o.cntv = +m[2]; }
        else if (w === 'sure') o.sure = 1;
        else if ((m = /^up:(\w+)\+(\d+)x(\d+)$/.exec(w))) { o.k = 'up'; o.key = m[1]; if (!MODN[o.key]) throw new Error('能力: ' + cl); o.v = q(+m[2]); o.m = +m[3]; }
        else if ((m = /^(stl|ext|spr|det|sac)(\d+)$/.exec(w))) { o.k = m[1]; o.v = +m[2]; }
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
      if ((m = /^(self|team|per)(?:\[(\w+)\])?$/.exec(head))) {
        const v = {}; for (const w of body.split(/\s+/)) { const a = /^(\w+)\+(\d+)$/.exec(w); if (!a || !MODN[a[1]]) throw new Error('能力: ' + seg); v[a[1]] = Math.round(+a[2] * k); }
        out.mods.push({ who: m[1], only: m[2], v });
      } else if ((m = /^(start|wave|turn|hit|crit|kill|hurt|brk|down|ult|heal|ail|avo|hp(\d+)|every(\d+))(?:\?(\w+))?(?: (\d+)%)?$/.exec(head))) {
        const on = m[2] ? 'low' : m[3] ? 'every' : m[1];
        out.trig.push({ on, n: +(m[2] || m[3] || 0), q: m[4] || '', c: +(m[5] || 100), cl: parse(body, k) });
      } else throw new Error('契機: ' + seg);
    }
    return out;
  };

  /* ---------- 説明文。続けて同じ相手に掛ける物は相手の名を省く ---------- */
  const BY = { def: 'DEF', res: 'RES', hp: 'HP' };
  const body = (o, type) => {
    const c = o.c < 100 ? o.c + '%で' : '', n = o.n + '行動、';
    switch (o.k) {
      case 'dmg': {
        const e = []; if (o.b) e.push('BREAK' + o.b * o.x); if (o.pen) e.push(`防御${o.pen}%無視`); if (o.sure) e.push('必中'); if (o.crt) e.push(`CRT+${o.crt}%`); if (o.ls) e.push(`与ダメージの${o.ls}%を吸収`); if (o.lt) e.push(`与ダメージの${o.lt}%で味方全体を回復`);
        if (o.ex) e.push(`HP半分以下の敵に+${o.ex}%`); if (o.rage) e.push(`自身のHPが低いほど最大+${o.rage}%`); if (o.full) e.push(`自身のHPが高いほど最大+${o.full}%`); if (o.vs) e.push(`${VS[o.vs] || (ST[o.vs][1] === -2 ? ST[o.vs][0] : ST[o.vs][0].replace('アップ', '上昇').replace('ダウン', '低下')) + '中'}の敵に+${o.vsv}%`);
        if (o.cnt) e.push(`${o.cnt === 'ail' ? '敵の弱体・異常' : '自身の強化'}1つごとに+${o.cntv}%`); if (o.gr) e.push(`使うたび+${o.gr}%、最大5回`);
        return `${o.by ? BY[o.by] + '依存の' : ''}${type === 'm' ? '魔法' : '物理'}${o.v}%${o.x > 1 ? '×' + o.x : ''}` + (e.length ? `（${e.join('、')}）` : '');
      }
      case 'st': {
        const [nm, kind, full] = ST[o.key];
        const t = { taunt: '挑発', endure: 'HP1で1度耐える', immune: '弱体・異常無効', sleep: '眠り', freeze: '凍結', silence: '沈黙', para: `麻痺（${o.v}%で行動不能）`, blind: `暗闇（命中-${o.v}%）`, regen: `行動ごとにHP${o.v}%回復`, reflect: `反射${o.v}%`, guard: `被ダメージ-${o.v}%`, vuln: `被ダメージ+${o.v}%` }[o.key];
        return c + n + (t || (DOT[o.key] ? nm + o.v + '%' : `${full}${kind > 0 ? '+' : '-'}${o.v}%`));
      }
      case 'up': return `戦闘中${MODN[o.key]}+${o.v}%（最大${o.m}回）`;
      case 'h': return `回復${o.v}%`; case 'hp': return `HP${o.v}%回復`; case 'sh': return `最大HP${o.v}%のシールド`; case 'g': return `行動ゲージ${o.v > 0 ? '+' : ''}${o.v}%`;
      case 'cl': return `弱体・異常を${o.v}個解除`; case 'dp': return `強化を${o.v}個解除`; case 'cd': return `CT-${o.v}`; case 'rv': return `HP${o.v}%で復活`; case 'stl': return `強化を${o.v}個奪う`; case 'ext': return `強化を${o.v}行動延長`;
      case 'spr': return '弱体・異常をほかの敵にも付ける'; case 'det': return `継続ダメージの残り${o.v}%を一度に与える`; case 'sac': return `HP${o.v}%消費`;
    }
  };
  /* 対象と効果をつなぐ言葉 */
  const JT = { stl: 'の', dp: 'の', cl: 'の', ext: 'の', spr: 'の', det: 'に', hp: 'の', sac: 'の', cd: 'の', g: 'の', rv: 'を' };
  const lines = (cl, type, foe) => { let last = ''; return cl.map(o => { const T = o.t === 'e1' && foe ? foe : TGT[o.t], same = o.t === last && o.k !== 'dmg'; last = o.t; return (same ? '' : T + (JT[o.k] || 'に')) + body(o, type); }); };
  const say = (o, type) => lines([o], type)[0];
  const TRG = { start: '戦闘開始時', wave: 'WAVE開始時', turn: '行動開始時', hit: '攻撃命中時', crit: 'CRT発生時', kill: '敵を倒した時', hurt: '被弾時', brk: '敵のBREAK時', down: '味方が倒れた時', ult: '必殺の使用時', heal: '味方の回復時', ail: '異常の付与時', avo: '回避時' };
  const CND = { brk: '相手がBREAK中なら', ail: '相手が異常中なら', dn: '相手が弱体中なら' };
  const team = k => S.ELEM[k] ? S.ELEM[k][0] + '属性の味方' : S.RACE[k] ? S.RACE[k] + 'の味方' : S.CLS[k][0] + 'の味方';
  const sayPas = (str, type, k = 1) => {
    const p = parsePas(str, k), out = [];
    for (const m of p.mods) out.push((m.who === 'self' ? '自身の' : m.who === 'per' ? `${team(m.only)}1人ごとに` : m.only ? team(m.only) + 'の' : '味方全体の') + Object.entries(m.v).map(([a, v]) => a === 'cut' ? `被ダメージ-${v}%` : `${MODN[a]}+${v}%`).join('、'));
    for (const t of p.trig) {
      const cd = !t.q ? '' : t.q.startsWith('hi') ? `自身のHP${t.q.slice(2)}%以上なら` : t.q.startsWith('lo') ? `自身のHP${t.q.slice(2)}%以下なら` : CND[t.q];
      out.push(`${t.on === 'low' ? `HP${t.n}%以下で1度だけ` : t.on === 'every' ? `${t.n}行動ごと` : TRG[t.on]}、${cd}${t.c < 100 ? t.c + '%で' : ''}${lines(t.cl, type, ['hit', 'crit', 'hurt', 'ail'].includes(t.on) ? '相手' : '').join('。')}`);
    }
    return out;
  };
  const saySkill = (str, type) => lines(parse(str), type);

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
      return { ...s, side, i, key: side * 10 + i, st: {}, cds: s.sk.map((k, j) => j === 0 ? 0 : Math.min(j + (side ? 1 : 0), k.cd - 1)), use: {}, ups: {}, log: { sk: {}, heal: 0, sh: 0, taken: 0, brk: 0, brkN: 0, dmg: 0 }, g: rnd() * 220, cnt: 0, low: {}, mods: { hp: 0, atk: 0, def: 0, int: 0, res: 0, spd: 0, avd: 0, crt: 0, crd: 0, brk: 0, heal: 0, el: 0, dot: 0, ail: 0, cut: 0 }, passive: pas, hardN: 0, broken: false, dead: false };
    }
    mods(team) {
      for (const u of team) for (const p of u.passive) for (const m of p.mods) {
        if (m.who === 'per') { const n = team.filter(t => t.el === m.only || t.race === m.only || t.cls === m.only).length; for (const k in m.v) u.mods[k] += m.v[k] * n; continue; }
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
      if (o.vs && this.isIn(t, o.vs)) m *= 1 + o.vsv / 100;
      if (o.cnt) m *= 1 + o.cntv / 100 * Math.min(6, Object.keys(o.cnt === 'ail' ? t.st : a.st).filter(k => o.cnt === 'ail' ? ST[k][1] < 0 : ST[k][1] > 0).length);
      if (o.gr) m *= 1 + o.gr / 100 * Math.min(5, a.use[a.now] || 0);
      if (o.full) m *= 1 + o.full / 100 * a.hp / a.mhp;
      if (o.ex && t.hp < t.mhp / 2) m *= 1 + o.ex / 100;
      if (o.rage) m *= 1 + o.rage / 100 * (1 - a.hp / a.mhp);
      if (a.side) m *= 1 + this.fury();
      return m;
    }
    isIn(t, k) { return k === 'brk' ? t.broken : k === 'ail' ? Object.keys(t.st).some(x => ST[x][1] === -2) : k === 'dn' ? Object.keys(t.st).some(x => ST[x][1] === -1) : k === 'up' ? Object.keys(t.st).some(x => ST[x][1] === 1) : !!t.st[k]; }
    fury() { const lim = this.o.endless ? 60 : (this.big ? 130 : 55); return this.waveActs > lim ? (this.waveActs - lim) * (this.o.endless ? 0.05 : 0.03) : 0; }
    est(a, t, o) { const c = this.crtOf(a, o) / 100; return this.raw(a, t, o) * (1 + c * ((a.b.crd + this.v(a, 'crdUp')) / 100 - 1)) * o.x * (o.sure ? 1 : 1 - this.evadeOf(a, t)); }

    nextWave() {
      this.wave++; this.waveActs = 0;
      this.foes = this.o.waves[this.wave].map((s, i) => this.unit(s, 1, i)); this.mods(this.foes);
      this.big = this.foes.some(f => f.rank >= 2);
      for (const f of this.foes) f.g = rnd() * 300;
      this.emit('wave', { n: this.wave, of: this.o.waves.length, foes: this.foes });
      for (const u of this.wave ? this.foes : [...this.allies, ...this.foes]) this.fire(u, 'start', null, 0);
      for (const u of [...this.allies, ...this.foes]) this.fire(u, 'wave', null, 0);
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
      u.g = 0; this.on = u; this.acts++; this.waveActs++; this.turn(u);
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
        const ult = c.i === u.sk.length - 1 && sk.cd >= 6; u.now = sk.name;
        this.emit('act', { u, name: sk.name, ult, i: c.i, t: c.t, basic: c.i < 0 });
        this.src = sk.name; this.run(u, sk.cl, c.t, 0, c.a); u.use[sk.name] = (u.use[sk.name] || 0) + 1; this.src = '';
        if (ult) this.fire(u, 'ult', null, 0);
      }
      if (u.dead) return;
      for (const k in u.st) { const s = u.st[k]; if (s.n < 90 && --s.n <= 0) { delete u.st[k]; this.emit('off', { u, key: k }); } }
      this.checkLow(u);
    }
    /* 契機つき効果 */
    fire(u, on, other, depth) {
      const L = u.trig && u.trig[on]; if (!L || u.dead || depth > 1) return; const src = this.src;
      for (const t of L) if (rnd() * 100 < t.c && this.cond(u, other, t.q)) { this.src = '追撃'; this.run(u, t.cl, other, depth + 1); }
      this.src = src;
    }
    cond(u, o, q) {
      if (!q) return true; const p = u.hp / u.mhp * 100; if (q.startsWith('hi')) return p >= +q.slice(2); if (q.startsWith('lo')) return p <= +q.slice(2);
      return !!o && !o.dead && this.isIn(o, q);
    }
    checkLow(u) { const L = u.trig.low; if (!L || u.dead) return; const p = u.hp / u.mhp * 100; for (const t of L) if (p <= t.n && !u.low[t.n]) { u.low[t.n] = 1; this.emit('note', { u, key: 'low' }); const s = this.src; this.src = '追撃'; this.run(u, t.cl, null, 1); this.src = s; } }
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
      let hitT = null, crit = false; const hurt = new Set(), did = this.did, now = this.did = {};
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
      if (now.heal) this.fire(u, 'heal', null, depth); if (now.ail && !now.ail.dead) this.fire(u, 'ail', now.ail, depth); this.did = did;
      if (hitT) { this.fire(u, 'hit', hitT, depth); if (crit) this.fire(u, 'crit', hitT, depth); }
      for (const t of hurt) if (!t.dead) { this.fire(t, 'hurt', u, depth); this.checkLow(t); }
    }
    strike(u, t, o, x) {
      if (!o.sure && rnd() < this.evadeOf(u, t)) { this.emit('miss', { u, t, x }); this.fire(t, 'avo', u, 1); return null; }
      const crit = rnd() * 100 < this.crtOf(u, o); let d = this.raw(u, t, o) * (0.94 + rnd() * 0.12); if (crit) d *= (u.b.crd + this.v(u, 'crdUp')) / 100;
      const er = elemRate(u.el, t.el); let brk = 0;
      if (t.bmax && !t.broken && o.b) { brk = o.b * (1 + u.mods.brk / 100) * (er > 1 ? 1.4 : 1) * (t.st.freeze ? 1.5 : 1); brk = Math.min(t.brk, brk); t.brk -= brk; u.log.brk += brk; }
      this.damage(t, d, { u, crit, er, x });
      if (o.lt && !u.dead) for (const a of this.live(u.side)) this.heal(u, a, Math.min(d * o.lt / 100, a.mhp * 0.08), '吸収');
      if (o.ls && !u.dead) this.heal(u, u, Math.min(d * o.ls / 100, u.mhp * 0.25), '吸収');
      if (t.st.reflect && !u.dead) this.hurtRaw(u, Math.min(d * t.st.reflect.v / 100, u.mhp * 0.06), 'reflect', t);
      if (t.st.sleep) { delete t.st.sleep; this.emit('off', { u: t, key: 'sleep' }); }
      if (!t.dead && t.bmax && !t.broken && t.brk <= 0) {
        t.broken = true; t.g = -550; this.brks++; u.log.brkN++; this.emit('break', { t, u }); for (const a of this.live(u.side)) this.fire(a, 'brk', t, 0);
      }
      return { crit };
    }
    damage(t, d, i) {
      d = Math.max(1, Math.round(d)); if (i.u && i.u !== t) { const L = i.u.log, k = i.dot === 'reflect' ? '反射' : i.dot ? '継続ダメージ' : this.src || '追撃', q = L.sk[k] = L.sk[k] || { v: 0, n: 0, m: 0 }; q.v += d; q.n++; q.m = Math.max(q.m, d); L.dmg += d; } t.log.taken += d; let left = d, sh = t.st.shield;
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
      t.hp += r; if (!t.side) this.healed += r; u.log.heal += r; if (this.did && t !== u) this.did.heal = 1; this.emit('heal', { u, t, v: r, hp: t.hp, why });
    }
    apply(u, t, o) {
      switch (o.k) {
        case 'h': return this.heal(u, t, this.atkOf(u) * o.v / 100 * 0.54 * (1 + u.mods.heal / 100));
        case 'hp': return this.heal(u, t, t.mhp * o.v / 100 * (1 + u.mods.heal / 200));
        case 'sh': { const v = Math.round(t.mhp * o.v / 100 * (1 + u.mods.heal / 200)), c = t.st.shield; t.st.shield = { v: 1, n: 4, hp: Math.min(t.mhp * 0.6, Math.max(c ? c.hp : 0, v) + (c ? Math.min(c.hp, v) * 0.35 : 0)) }; u.log.sh += v; return this.emit('st', { u, t, key: 'shield', v: o.v }); }
        case 'g': { let g = o.v * 10; if (g < 0) { if (t.st.immune || t.broken) return; if (t.rank >= 2) g *= 0.5; } t.g = clamp(t.g + g, t.broken ? -600 : 0, GAUGE); if (g < -99 || g > 249) this.emit('push', { u, t, v: g / 10 }); return; }
        case 'cd': for (let i = 0; i < t.cds.length; i++) t.cds[i] = Math.max(0, t.cds[i] - o.v); return;
        case 'up': { const n = u.ups[o.key] = u.ups[o.key] || {}, id = t.key + o.key + o.v; if ((n[id] || 0) >= o.m) return; n[id] = (n[id] || 0) + 1; const v = o.v / 100, b = t.base;
          if (o.key === 'hp') { const p = t.mhp; t.mhp = Math.round(t.mhp + b.hp * v); t.hp += t.mhp - p; } else if (o.key === 'crt' || o.key === 'crd' || o.key === 'avd') t.b[o.key] += o.v; else if (t.b[o.key] != null) t.b[o.key] += b[o.key] * v; else t.mods[o.key] += o.v;
          t.stk = t.stk || {}; t.stk[o.key] = (t.stk[o.key] || 0) + o.v; return this.emit('up', { u: t, key: o.key, v: o.v, n: n[id] }); }
        case 'sac': { const v = Math.min(t.hp - 1, Math.round(t.mhp * o.v / 100)); if (v > 0) { t.hp -= v; this.emit('sac', { u: t, v, hp: t.hp }); } return; }
        case 'ext': for (const k in t.st) if (ST[k][1] > 0 && t.st[k].n < 6) t.st[k].n += o.v; return this.emit('ext', { u: t });
        case 'stl': { const L = Object.keys(t.st).filter(k => ST[k][1] > 0 && k !== 'taunt').slice(0, o.v); for (const k of L) { const s = t.st[k]; delete t.st[k]; if (!u.st[k] || u.st[k].v < s.v) u.st[k] = { ...s, n: Math.max(2, s.n) }; this.emit('st', { u, t: u, key: k, v: s.v }); } if (L.length) this.emit('strip', { u, t, keys: L }); return; }
        case 'spr': { for (const k in t.st) if (ST[k][1] < 0 && !HARD[k]) for (const e of this.live(t.side)) if (e !== t && !e.st.immune && (!e.st[k] || e.st[k].v < t.st[k].v)) { e.st[k] = { ...t.st[k] }; this.emit('st', { u, t: e, key: k, v: t.st[k].v }); } return; }
        case 'det': { if (t.dead) return; let d = 0; for (const k in DOT) if (t.st[k]) { d += t.st[k].d * t.st[k].n; } if (d) this.damage(t, d * o.v / 100, { u, dot: 'burst' }); return; }
        case 'cl': case 'dp': { let n = o.v; const bad = o.k === 'cl', L = Object.keys(t.st).filter(k => bad ? ST[k][1] < 0 : ST[k][1] > 0 && k !== 'taunt').sort((a, b) => ST[a][1] - ST[b][1]); const gone = []; while (n-- > 0 && L.length) { const k = L.shift(); delete t.st[k]; gone.push(k); } if (gone.length) this.emit('strip', { u, t, keys: gone, good: bad }); return; }
        case 'rv': if (!t.dead) return; t.dead = false; t.hp = Math.round(t.mhp * o.v / 100); t.g = 0; t.st = {}; return this.emit('revive', { u, t, hp: t.hp });
        case 'st': {
          if (t.dead) return; const kind = ST[o.key][1]; let c = o.c;
          if (kind < 0) {
            if (t.st.immune) return this.emit('resist', { u, t, key: o.key });
            if (kind < -1) { c *= 1 - clamp(t.mods.ail, 0, 85) / 100; if (S.RRES[t.race] === o.key) c *= 0.4; if (HARD[o.key]) { if (t.broken) return; if (t.rank >= 2) c *= 0.55; c *= Math.pow(0.6, t.hardN); } }
            if (rnd() * 100 >= c) { if (kind < -1) this.emit('resist', { u, t, key: o.key }); return; }
            if (HARD[o.key]) t.hardN++; if (kind < -1 && this.did) this.did.ail = t;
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
      /* 主はHPが半分を切ると、大技を早めに使う */
      const mad = u.side && u.rank >= 2 && u.hp < u.mhp / 2, cand = [[-1, u.basic]]; if (!u.st.silence) u.sk.forEach((k, i) => { if (!u.cds[i]) cand.push([i, k]); });
      for (const [i, sk] of cand) {
        const need = sk.cl.some(o => o.t === 'e1'); const T = need ? this.taunted(u, E) : [null];
        for (const t of T) {
          let s = 0; for (const o of sk.cl) s += this.value(u, o, t, E, A, sk);
          if (i >= 0) s = s * 1.06 + 0.02; if (mad && i === u.sk.length - 1) s *= 1.5;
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
          case 'up': s += o.v / 100 * 1.2; break; case 'sac': s -= o.v / 100 * (p < 0.4 ? 2 : 0.4); break;
          case 'ext': s += 0.07 * Object.keys(t.st).filter(k => ST[k][1] > 0).length; break;
          case 'stl': s += 0.25 * Math.min(o.v, Object.keys(t.st).filter(k => ST[k][1] > 0 && k !== 'taunt').length); break;
          case 'spr': s += 0.13 * Object.keys(t.st).filter(k => ST[k][1] < 0).length * (E.length - 1); break;
          case 'det': { let d = 0; for (const k in DOT) if (t.st[k]) d += t.st[k].d * t.st[k].n; s += Math.min(d * o.v / 100, t.hp) / t.mhp * this.threat(t) * (t.rank >= 2 ? 4 : 1); break; }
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
  Object.assign(S, { ST, TGT, lines, MODN, parse, parsePas, say, saySkill, sayPas, elemRate, Battle, DOTS: DOT });
})();
