/* 数と文章の組み立て。data.js の効果の書き方は次のとおり
   hit   攻撃       p:倍率 n:回数 a:範囲(round/line/all) at:'tgt' で敵を中心に r:広さ b:盾を削る量 cr:会心率 pen:守りの無視 ls:吸収 by:'def' で DEF 基準
                    xa:状態異常の敵 xb:BREAK中の敵 xh:HPの低い敵 xk:状態異常の種類ごと
   heal/regen/bar   回復 / 毎秒回復 / 障壁   p:倍率 by:'int''def''mhp' to:'self''team''low' d:秒
   up/down          能力の上げ下げ  s:能力 v:割合 d:秒 m:重なる数
   ail/ailr         状態異常  a:種類 c:確率 d:秒
   taunt cool cure gauge rise stay strip st   引きつけ、CT短縮、治す、盾を直接削る、起こす、倒れない、強化を消す、常時の能力 */
(function (G) {
  'use strict';
  const SL = G.SL, D = SL.D, R = SL.R, T = SL.T = {};
  const U = [['垓', 1e20], ['京', 1e16], ['兆', 1e12], ['億', 1e8], ['万', 1e4]];
  /* 四桁までに丸める。12345 → 1.234万 */
  const cut4 = v => v >= 1000 ? String(Math.floor(v)) : v >= 100 ? (Math.floor(v * 10) / 10).toFixed(1) : v >= 10 ? (Math.floor(v * 100) / 100).toFixed(2) : (Math.floor(v * 1000) / 1000).toFixed(3);
  T.num = v => { v = +v || 0; if (v < 1e4) return String(Math.floor(v)); if (v >= 1e24) return v.toExponential(2).replace('e+', '×10^'); for (const [k, q] of U) if (v >= q) return cut4(v / q) + k; return String(Math.floor(v)); };
  /* 戦いの数字は短く。三桁まで */
  T.hit = v => { if (v < 1e4) return String(Math.max(1, Math.floor(v))); if (v >= 1e24) return '9999垓'; for (const [k, q] of U) if (v >= q) { const n = v / q; return (n >= 100 ? Math.floor(n) : (Math.floor(n * 10) / 10)) + k; } return '1'; };
  T.pct = (v, d) => { const q = Math.round(v * 100 * 10) / 10; return (d === undefined ? q : q.toFixed(d)) + '%'; };
  const sec = v => (Math.round(v * 10) / 10) + '秒';
  T.sec = sec;
  T.time = ms => { const m = Math.floor(ms / 60000), h = Math.floor(m / 60), d = Math.floor(h / 24); return d ? d + '日' + (h % 24) + '時間' : h ? h + '時間' + (m % 60) + '分' : m + '分'; };
  const pc = v => Math.round(v * 100) + '%';
  T.role = { def: '防御型', atk: '攻撃型', mag: '魔法型', all: '万能型', heal: '回復型' };
  T.dmgType = { p: '物理', m: '魔法' };
  const RATE = new Set(['avd', 'crt', 'crd', 'dmg', 'cut', 'brk', 'heal', 'skl', 'nrm', 'weak', 'bbrk', 'ail', 'ls', 'cdr', 'luck']);
  T.isRate = k => RATE.has(k);
  T.stat = (k, v) => RATE.has(k) ? T.pct(v) : T.num(v);

  /* パッシブの発動条件 */
  T.when = (on, o) => { o = o || {}; const c = o.c ? pc(o.c) + 'で' : ''; return ({ always: '【常時】', meet: '【開戦時】', hit: '【攻撃時】', crit: '【会心時】', kill: '【撃破時】', hurt: '【被弾時】', dodge: '【回避時】', brk: '【BREAK時】', every: '【' + o.v + '秒毎】', low: '【HP' + pc(o.v || 0) + '以下】', ally: '【味方HP' + pc(o.v || 0) + '以下】' })[on] + c; };
  const TO = { self: '自身', team: '味方全体', low: 'HP割合が最も低い味方' };
  const BY = { int: 'INT', def: 'DEF', mhp: '最大HP' };
  const AR = e => !e.a ? '敵単体' : e.a === 'line' ? '直線上の敵' : e.a === 'all' ? '敵全体' : e.at === 'tgt' ? '対象とその周囲' : '周囲の敵';
  const NAME = Object.assign({}, D.STAT, { vsail: '状態異常の敵への与ダメージ', solo: '敵単体時の与ダメージ', cut: '被ダメージ' });
  const signed = (s, v, neg) => { const down = s === 'cut' ? !neg : neg; return NAME[s] + (down ? '-' : '+') + pc(Math.abs(v)); };
  /* 効果ひとつを文にする。t: 攻撃の種類 */
  const line = (e, t, ev) => {
    switch (e.k) {
      case 'hit': { const q = []; let s = AR(e) + 'に' + (e.by === 'def' ? 'DEF基準' : '') + pc(e.p) + 'の' + T.dmgType[t] + 'ダメージ' + (e.n > 1 ? '×' + e.n + '回' : ''); if (e.b) q.push('盾削り+' + (Math.round(e.b * 10) / 10)); if (e.cr) q.push('CRT+' + pc(e.cr)); if (e.pen) q.push((t === 'p' ? 'DEF' : 'RES') + pc(e.pen) + '無視'); if (e.xa) q.push('状態異常特効+' + pc(e.xa)); if (e.xk) q.push('状態異常数×' + pc(e.xk) + '上昇'); if (e.xb) q.push('BREAK特効+' + pc(e.xb)); if (e.xh) q.push('HP40%未満特効+' + pc(e.xh)); if (e.ls) q.push('HP吸収' + pc(e.ls)); return s + (q.length ? '（' + q.join('、') + '）' : ''); }
      case 'heal': return TO[e.to] + 'のHPを' + BY[e.by] + 'の' + pc(e.p) + '回復';
      case 'regen': return TO[e.to] + 'に毎秒' + BY[e.by] + 'の' + pc(e.p) + '継続回復（' + sec(e.d) + '）';
      case 'bar': return TO[e.to] + 'に' + BY[e.by] + 'の' + pc(e.p) + '分の障壁を付与（' + sec(e.d) + '）';
      case 'up': return TO[e.to] + 'の' + signed(e.s, e.v) + '（' + sec(e.d) + (e.m ? '、最大' + e.m + '重複' : '') + '）';
      case 'down': return (e.to === 'hit' ? '命中した敵' : e.to === 'all' ? '敵全体' : '対象') + 'の' + signed(e.s, e.v, 1) + '（' + sec(e.d) + '）';
      case 'ail': return (ev || e.to === 'hit' ? '' : e.to === 'all' ? '敵全体に' : '対象に') + (e.c >= 1 ? '確定で' : pc(e.c) + 'で') + D.AIL[e.a] + 'を付与（' + sec(e.d) + '）';
      case 'ailr': return '撃破した敵の周囲に' + pc(e.c) + 'で' + D.AIL[e.a] + 'を付与（' + sec(e.d) + '）';
      case 'taunt': return sec(e.d) + 'の間、敵を挑発して狙いを集める';
      case 'cool': return TO[e.to] + 'のスキルCTを' + sec(e.v) + '短縮';
      case 'cure': return TO[e.to] + 'の状態異常と弱体を解除';
      case 'gauge': return '敵の盾を追加で' + (Math.round(e.v * 10) / 10) + '削る';
      case 'rise': return '戦闘不能の味方をHP' + pc(e.p) + 'で蘇生';
      case 'stay': return sec(e.d) + 'の間、HP1で踏みとどまる';
      case 'strip': return '対象の強化と障壁を解除';
      case 'st': return (e.to === 'team' ? '味方全体の' : '') + signed(e.s, e.v);
    }
    return '';
  };
  T.fx = line;
  /* スキルの説明。現在Lvの数値で組み立てる */
  T.skill = (id, i, h) => R.skill(id, i, h).fx.map(e => line(e, D.heroes[id].t));
  T.foeSkill = (id, i) => D.foes[id].a[i][2].map(e => line(e, D.foes[id].t));
  const scalePas = (L, m) => L.map(e => Object.assign({}, e, e.p ? { p: e.p * m } : e.v && e.k !== 'cool' ? { v: e.v * m } : {}));
  const scaleEx = (L, m) => L.map(e => Object.assign({}, e, e.p ? { p: e.p * m } : e.v ? { v: e.v * m } : e.c ? { c: Math.min(1, e.c * m) } : {}));
  T.pas = (id, i, h) => { const H = D.heroes[id], p = H.p[i]; return T.when(p[1], p[3]) + scalePas(p[2], h ? R.pasMul(h) : 1).map(e => line(e, H.t, 1)).join('。'); };
  T.ex = (id, h) => { const H = D.heroes[id], x = H.x, m = h && h.ex ? R.exMul(h) : 1; return T.when(x[2], x[4]) + scaleEx(x[3], m).map(e => line(e, H.t, 1)).join('。'); };

  /* 節目や能力盤のコードを説明文へ変換 */
  const MOD = { p: v => '威力+' + v + '%', q: v => '威力×' + (1 + v / 100), n: v => '攻撃回数+' + v, b: v => '盾削り+' + v, cr: v => 'CRT+' + v + '%', xb: v => 'BREAK特効+' + v + '%', r: () => '効果範囲拡大', d: v => '効果時間+' + v + '秒', c: v => '付与率+' + v + '%', v: v => '効果量+' + v + '%', x: v => '回復×' + (1 + v / 100) + '・強化×' + (1 + v / 250) };
  T.mod = c => { const m = /^([a-z]+)(\d+)(%?)$/.exec(c); if (!m) return c; if (m[1] === 'ct') return m[3] ? 'CT -' + m[2] + '%' : 'CT -' + m[2] + '秒'; return MOD[m[1]](+m[2]); };
  T.aff = a => D.STAT[a[0]] + (a[0] === 'cut' || a[0] === 'cdr' ? ' ' : ' +') + a[1] + '%';
  T.boardSmall = c => D.STAT[c[1]] + ' +' + c[2] + '%';
  /* 時刻 12/26 13:05 */
  T.clock = t => { const d = new Date(t), z = n => (n < 10 ? '0' : '') + n; return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + z(d.getHours()) + ':' + z(d.getMinutes()); };
  /* 端末の書体で書かれる長い文を、禁則を崩さずに一行の幅へ収めるための切り分け */
  T.wrap = (s, n) => { const o = []; let l = ''; for (const c of s) { if (l.length >= n && !'。、」）'.includes(c)) { o.push(l); l = ''; } l += c; } if (l) o.push(l); return o; };
})(typeof window !== 'undefined' ? window : self);
