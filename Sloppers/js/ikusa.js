/* 戦いの計算。誰が誰に、いつ当てるかは tabi.js が決めて、ここへ伝える。ここは、ダメージ・守りのバー・強化と弱体・状態異常・技の溜まりを数えて、起きた事を on(する事) へ知らせる。
   場所も絵も知らない。範囲の中に誰がいるかは、near(敵, 半径) で聞く。

   ダメージ = 攻撃の能力 × 倍率 × 2×攻撃÷(攻撃＋防御) × クリティカル × 強化。同じ強さどうしで倍率 100% なら、攻撃の数字がそのまま出る
   同じ種類の強化は足し算、違う種類は掛け算 */
var Ikusa = (function () {
  'use strict';
  var S = Suuchi, SOFT = { hp: 1, atk: 1, def: 1, int: 1, res: 1, spd: 1 }, BROKEN = 1.5;
  function rnd(a, b) { return a + Math.random() * (b - a); }

  function create(o) {
    var on = o.on || function () { }, near = o.near, team = [], foes = [], now = 0, aura = {}, over = false, B;
    function tell(type, u, e) { e = e || {}; e.type = type; e.to = u; on(e); }

    /* ===== 味方と敵を作る ===== */
    function hero(id, keep) { var H = S.BY[id], st = Sodachi.stat(id); return { hero: true, id: id, H: H, st: st, max: Math.round(st.hp), hp: keep ? Math.max(1, Math.round(st.hp * keep.hp)) : Math.round(st.hp), gauge: keep ? keep.gauge : 30, buffs: [], ill: {}, shield: 0, low: false, clocks: [0, 0, 0], taunt: 0, down: false, hold: 0 }; }
    /* 敵の強さ。many は、相手にする人数（多いほど、敵の体力と攻撃を増やす） */
    function foe(F, lv, many, solo) {
      var R = S.RANK[F.rank], M = Math.pow(S.UP, lv - 1), s = F.st, m = many || 4, hard = 1 + (m - 4) * 0.17 + Math.min(0.5, lv / 300), hp = Math.round(100 * M * R[0] * s[0] / 100 * hard * (solo ? 0.42 : 1));
      var f = { foe: true, F: F, lv: lv, rank: F.rank, st: { atk: 100 * M * R[1] * s[1] / 100 * (solo ? 0.62 : 1), int: 100 * M * R[1] * s[1] / 100 * (solo ? 0.62 : 1), def: 100 * M * s[2] / 100, res: 100 * M * s[3] / 100, spd: s[4], avd: F.rank === 3 ? 25 : 0, crt: 5, crtd: 150 }, max: hp, hp: hp, guardMax: R[2] * (solo ? 0.5 : 1) * (F.rank === 2 ? 1 + (m - 4) * 0.15 : 1), guard: 0, broken: 0, buffs: [], ill: {}, shield: 0, down: false }; f.guard = f.guardMax; return f;
    }
    function addFoe(f) { foes.push(f); return f; }
    function start(l) {
      team = l; aura = {}; team.forEach(function (u) { u.H.p.forEach(function (p, n) { if (p.w === 'team') for (var k in p.st) aura[k] = (aura[k] || 0) + p.st[k] * Sodachi.skillUp(u.st.sk[3 + n]); }); }); team.forEach(function (u) { if (!u.down) fire(u, 'start', null); });
    }

    /* ===== 能力の今の値 ===== */
    function sum(u, k) { var v = u.hero ? (aura[k] || 0) + (SOFT[k] ? 0 : u.st[k] || 0) : SOFT[k] ? 0 : u.st[k] || 0; for (var i = 0; i < u.buffs.length; i++) if (u.buffs[i].k === k) v += u.buffs[i].v; return v; }
    function val(u, k) { var v = sum(u, k); if (!SOFT[k]) return v; if (u.ill.burn && k === 'res') v -= 15; if (u.ill.shock && k === 'spd') v -= 25; return u.st[k] * Math.max(0.2, 1 + v / 100); }
    function boost(u, l, up, src, stack) {                    // l は [種類, 量, 秒]。同じ名前の物は、時間が延びるだけ。stack の時だけ、4回まで重なる
      if (u.down) return; var k = l[0], v = l[1] * up, same = u.buffs.filter(function (b) { return b.src === src && b.k === k; }), good = k === 'cut' ? v < 0 : v > 0; if (same.length >= (stack ? 4 : 1)) { same.sort(function (a, b) { return a.t - b.t; }); same[0].t = l[2]; same[0].v = v; if (stack) return; } else u.buffs.push({ k: k, v: v, t: l[2], src: src, good: good }); if (!stack || !same.length) tell('buff', u, { good: good, k: k });
    }

    /* ===== 状態異常 ===== */
    function sicken(u, k, p, by) {
      if (u.down) return; var hard = u.foe && u.rank === 2, ward = u.hero ? val(u, 'ward') : hard ? 45 : u.rank === 1 ? 20 : 0; if (Math.random() * 100 >= p * (1 - Math.min(90, ward) / 100)) return;
      if (hard && (k === 'freeze' || k === 'sleep')) { chip(u, 30, 'ill'); return; } var I = S.ILL[k], src = by ? Math.max(val(by, 'atk'), val(by, 'int')) : 0; if (u.ill[k]) { u.ill[k].t = Math.max(u.ill[k].t, I.t); return; } u.ill[k] = { t: I.t * (hard ? 0.6 : 1), n: 0, v: src }; tell('ill', u, { k: k });
    }
    function clean(u) { var n = 0; for (var k in u.ill) { delete u.ill[k]; n++; } u.buffs = u.buffs.filter(function (b) { return b.good; }); if (n) tell('clean', u); }
    function stuck(u) { return !!(u.ill.freeze || u.ill.sleep) || u.broken > 0; }

    /* ===== 守りのバー ===== */
    function chip(f, n, why) { if (!f.foe || f.broken > 0 || f.down) return false; f.guard -= n; if (f.guard > 0) return false; f.guard = 0; f.broken = f.rank === 2 ? 7 : 5; Sodachi.G.count.brk++; tell('break', f); return true; }

    /* ===== 与える・受ける ===== */
    function wound(u, n, e) {
      if (u.down) return 0; n = Math.max(1, Math.round(n)); if (u.shield > 0) { var a = Math.min(u.shield, n); u.shield -= a; e.block = a === n; n -= a; } u.hp -= n; if (u.ill.sleep && !e.ill) delete u.ill.sleep; e.n = n; tell('dmg', u, e);
      if (u.hp <= 0) { u.hp = 0; u.down = true; u.buffs = []; u.ill = {}; tell('down', u, { by: e.by }); if (e.by && e.by.hero) fire(e.by, 'kill', u); }
      else if (u.hero && !u.low && u.hp < u.max * 0.5) { u.low = true; fire(u, 'low', null); } return n;
    }
    function heal(u, n) { if (u.down || n <= 0) return; var a = Math.min(u.max - u.hp, Math.round(n * (1 + val(u, 'heal') / 200))); if (a < u.max * 0.01) return; u.hp += a; tell('heal', u, { n: a }); }
    /* 1回分の当たり。m は倍率（%） */
    function strike(u, t, k, m, o2) {
      if (t.down) return 0; if (!o2.sure && Math.random() * 100 < Math.min(60, val(t, 'avd')) && !stuck(t)) { tell('miss', t, { by: u, late: o2.late }); return 0; }
      var A = val(u, k === 'm' ? 'int' : 'atk'), D = val(t, k === 'm' ? 'res' : 'def'), weak = t.foe && t.F.weak === k, n = A * m / 100 * 2 * A / (A + D) * rnd(0.95, 1.05); if (o2.mix) n += val(u, 'atk') * m / 100 * 0.3 * 0.5;
      if (o2.crit) n *= val(u, 'crtd') / 100; n *= Math.max(0.1, 1 + val(u, 'dmg') / 100) * Math.max(0.15, 1 + val(t, 'cut') / 100); if (weak) n *= 1.15; if (t.broken > 0) n *= BROKEN; if (t.ill.freeze) n *= 1.3;
      return wound(t, n, { by: u, crit: !!o2.crit, weak: weak, k: k, late: o2.late || 0, big: !!o2.big });
    }

    /* ===== 味方の攻撃 ===== kind は attack / crit / skill。f は狙った敵 */
    function move(u, kind) { return kind === 'skill' ? u.H.s : kind === 'crit' ? u.H.c : u.H.a; }
    /* 何を出すか。技は、溜まっていて、今使う意味がある時だけ */
    function pick(u, f) {
      if (u.gauge >= 100 && !u.ill.hush && worth(u, f)) return 'skill'; if (Math.random() * 100 < val(u, 'crt')) return 'crit'; return 'attack';
    }
    function worth(u, f) {
      var M = u.H.s, L = team.filter(function (t) { return !t.down; }), lack = 0, worst = 1, sick = 0; L.forEach(function (t) { var r = t.hp / t.max; lack += (1 - r) / L.length; if (r < worst) worst = r; for (var k in t.ill) sick++; });
      if (M.raise && team.some(function (t) { return t.down; })) return true;
      if (M.heal && !M.m) return lack > 0.2 || worst < 0.42 || sick > 1;
      var life = 0; foes.forEach(function (t) { if (!t.down) life += t.hp; }); var A = val(u, M.k === 'm' ? 'int' : 'atk') * M.m / 100; if (life < A * 0.45) return false;      // もう終わる戦いでは、次のために取っておく
      if (M.shield && worst > 0.9 && lack < 0.06 && u.hold < 3) return false; if (f && f.rank === 2 && !f.broken && f.guard < f.guardMax * 0.3 && !M.g && !M.us && u.hold < 4) return false; return true;      // 主の守りが崩れる寸前なら、崩れてから撃つ
    }
    /* 技を出し始めた時（味方への強化と回復は、ここで効く） */
    function cast(u) {
      var M = u.H.s, up = Sodachi.skillUp(u.st.sk[2]), I = val(u, 'int'), hl = 1 + val(u, 'heal') / 100; u.gauge = 0; u.hold = 0; tell('skill', u, { M: M });
      if (M.raise) { var d = team.filter(function (t) { return t.down; })[0]; if (d) { d.down = false; d.hp = Math.round(d.max * Math.min(1, M.raise / 100 * (0.8 + up * 0.2))); d.gauge = 20; tell('raise', d); } }
      team.forEach(function (t) { if (t.down) return; if (M.clean) clean(t); if (M.heal) heal(t, I * M.heal / 100 * up * hl); if (M.us) boost(t, M.us, soft(up), M.n); if (M.shield) { t.shield = Math.max(t.shield, Math.round(I * M.shield / 100 * up)); tell('shield', t); } if (M.gain && t !== u) t.gauge = Math.min(120, t.gauge + M.gain); });
      if (M.me) boost(u, M.me, soft(up), M.n); if (M.taunt) { u.taunt = M.taunt; } fire(u, 'skill', null);
    }
    function soft(up) { return 1 + (up - 1) * 0.4; }          // 強化と弱体は、技のレベルで伸びすぎないようにする
    /* 当たった */
    function hit(u, f, kind) {
      var M = move(u, kind), n = kind === 'skill' ? 2 : kind === 'crit' ? 1 : 0, up = Sodachi.skillUp(u.st.sk[n]), list = M.r ? near(f, M.r) : [f], times = M.hit || 1, sum2 = 0, crit = kind === 'crit' || !!M.sure || kind === 'skill' && Math.random() * 100 < val(u, 'crt'), broke = false; if (!M.m) return; if (list.indexOf(f) < 0 && !f.down) list.unshift(f);
      list.forEach(function (t) {
        if (t.down) return; for (var i = 0; i < times; i++) sum2 += strike(u, t, M.k, M.m * up * (t === f ? 1 : 0.72) / (kind === 'skill' ? times : 1), { crit: crit, sure: kind === 'skill', late: i * 0.075, big: kind === 'skill', mix: kind === 'skill' && M.k === 'm' });
        var g = (kind === 'skill' ? 26 : kind === 'crit' ? 12 : 7) * (M.g || 1) * (t.F.weak === M.k ? 2 : 0.55) * (1 + val(u, 'brk') / 100) * (t === f ? 1 : 0.7); if (chip(t, g)) broke = true;
        if (M.ill) sicken(t, M.ill[0], M.ill[1], u); if (M.foe) boost(t, M.foe, soft(up), M.n); if (M.foe2) boost(t, M.foe2, soft(up), M.n + '2'); if (kind === 'crit') H1(u, 'crit', t);
      });
      if (M.drain) team.forEach(function (t) { heal(t, sum2 * M.drain / 100 / Math.max(1, team.length) * 1.6); }); if (kind !== 'skill') charge(u, kind === 'crit' ? 17 : 12); if (kind === 'crit') { Sodachi.G.count.crit++; fire(u, 'crit', f); } if (broke) fire(u, 'break', f);
    }
    function charge(u, n) { if (u.ill.shock) return; u.gauge = Math.min(120, u.gauge + n * (1 + val(u, 'gain') / 100)); }

    /* ===== パッシブ ===== */
    function H1(u, w, t) { u.H.p.forEach(function (p) { if (p.w === w && p.ill1) sicken(t, p.ill1[0], p.ill1[1], u); }); }
    function fire(u, w, t) { if (u.down) return; u.H.p.forEach(function (p, n) { if (p.w === w && !(p.p && Math.random() * 100 >= p.p)) work(u, p, n, t); }); }
    function work(u, p, n, t) {
      var up = Sodachi.skillUp(u.st.sk[3 + n]), sf = soft(up), I = val(u, 'int'), hl = 1 + val(u, 'heal') / 100, stack = p.w === 'crit' || p.w === 'kill'; if (p.gain) u.gauge = Math.min(120, u.gauge + p.gain * sf); if (p.gain1) charge(u, p.gain1 * sf); if (p.heal1 || p.self) heal(u, u.max * (p.heal1 || p.self) / 100 * sf); if (p.me) boost(u, p.me, sf, p.n, stack); if (p.taunt) u.taunt = p.taunt;
      if (p.us) team.forEach(function (a) { boost(a, p.us, sf, p.n, stack); }); if (p.heal) team.forEach(function (a) { heal(a, I * p.heal / 100 * up * hl); }); if (p.foes) foes.forEach(function (f) { boost(f, p.foes, sf, p.n); });
      if (t && t.foe && !t.down) { if (p.foe1) boost(t, p.foe1, sf, p.n); if (p.ill1 && p.w !== 'crit') sicken(t, p.ill1[0], p.ill1[1], u); }
      if (p.one || p.shield1 || p.clean1) { var L = team.filter(function (a) { return !a.down; }).sort(function (a, b) { return a.hp / a.max - b.hp / b.max; }), q = L[0]; if (!q) return; if (p.one) heal(q, I * p.one / 100 * up * hl); if (p.shield1) { q.shield = Math.max(q.shield, Math.round(I * p.shield1 / 100 * up)); tell('shield', q); } if (p.clean1) { var s = L.filter(function (a) { return Object.keys(a.ill).length; })[0]; if (s) clean(s); } }
    }

    /* ===== 敵の攻撃 ===== big は主の大技（倍率 2.1、まわりの人全員） */
    function bite(f, u, big) { if (f.down || u.down) return; var F = f.F, k = F.kind, m = big ? 210 : 100; if (f.rage) m *= 1 + f.rage; strike(f, u, k, m * rnd(0.9, 1.1), { crit: !big && Math.random() < 0.05, big: big }); if (u.down) return; if (F.ill) sicken(u, F.ill[0], F.ill[1] * (big ? 1.6 : 1), f); charge(u, 5); fire(u, 'hurt', f); }
    /* 敵が狙う人。引きつけている人が先 */
    function lure() { return team.filter(function (u) { return u.taunt > 0 && !u.down; }); }

    /* ===== 時間 ===== */
    function tick(dt) {
      now += dt; var i, k; function pass(u) {
        if (u.down) return; for (i = u.buffs.length; i--;) if ((u.buffs[i].t -= dt) <= 0) u.buffs.splice(i, 1);
        for (k in u.ill) { var q = u.ill[k]; q.t -= dt; if (k === 'poison' || k === 'burn') { q.n += dt; if (q.n >= 1) { q.n -= 1; var d = u.hero ? u.max * (k === 'poison' ? 0.022 : 0.034) : q.v * (k === 'poison' ? 0.30 : 0.48); wound(u, d, { ill: k }); if (u.down) return; } } if (q.t <= 0) delete u.ill[k]; }
      }
      foes.forEach(function (f) { pass(f); if (f.broken > 0 && !f.down) { f.broken -= dt; if (f.broken <= 0) { f.broken = 0; f.guard = f.guardMax; tell('mend', f); } } });
      team.forEach(function (u) { pass(u); if (u.down) return; if (u.taunt > 0) u.taunt -= dt; if (u.gauge >= 100) u.hold += dt; charge(u, 1.4 * dt); u.H.p.forEach(function (p, n) { if (p.w !== 'every') return; u.clocks[n] += dt; if (u.clocks[n] >= p.t) { u.clocks[n] = 0; work(u, p, n, null); } }); }); foes = foes.filter(function (f) { return !f.down; });
    }
    function rest(part) { team.forEach(function (u) { u.ill = {}; u.buffs = []; u.shield = 0; if (u.down) { u.down = false; u.hp = Math.round(u.max * Math.max(0.3, part)); tell('raise', u); } else heal(u, u.max * part); u.low = u.hp < u.max * 0.5; }); }
    /* 1人が次に動くまでの秒 */
    function wait(u) { return 210 / Math.max(40, val(u, 'spd')); }
    return B = { hero: hero, foe: foe, addFoe: addFoe, start: start, val: val, pick: pick, move: move, cast: cast, hit: hit, bite: bite, lure: lure, stuck: stuck, tick: tick, rest: rest, wait: wait, heal: heal, clean: clean, get team() { return team; }, get foes() { return foes; }, clear: function () { foes = []; }, get now() { return now; } };
  }

  /* どんな群れが出るか。lv 敵のレベル、land 土地、many 隊の人数、boss 主がいるか。返すのは敵の表の並び。始めに出る分と、後から出る分 */
  function herd(land, lv, many, boss, rnd, luck) {
    rnd = rnd || Math.random; var L = S.FOES.filter(function (f) { return f.land === land; }), n = many <= 1 ? 2 : lv < 6 ? 3 : 3 + Math.floor(many / 2.5), out = [], i; if (boss) { out.push(L[4]); n = many <= 1 ? 1 : 2; }
    for (i = 0; i < n; i++) out.push(L[Math.floor(rnd() * 3)]); if (!boss && lv >= 5 && rnd() < 0.34) out[0] = L[3]; if (luck && rnd() < 1 / 55) out.push(S.FOES[S.GOLD]); return out;
  }

  /* ===== 早送り ===== 絵を出さず、戦い1回だけを数字で行う。釣り合いを調べる時に使う。返すのは { win, t かかった秒, left 残った体力の割合, dealt 人ごとのダメージ } */
  function mock(ids, list, lv, o) {
    o = o || {}; var dealt = {}, B, busy = {}, t = 0; ids.forEach(function (id) { dealt[id] = 0; }); B = create({ on: function (e) { if (e.type === 'dmg' && e.by && e.by.hero) dealt[e.by.id] += e.n; }, near: function (f, r) { return B.foes.filter(function (x) { return x === f || !x.down && Math.random() < Math.min(0.85, r * 0.17); }); } });
    var team = ids.map(function (id) { var u = B.hero(id); u.cd = rnd(0.3, 1.2); return u; }), wait = list.map(function (F) { return B.foe(F, lv, ids.length, o.solo); }), first = Math.min(wait.length, 3); for (var i = 0; i < first; i++) { wait[i].cd = rnd(1.5, 3); B.addFoe(wait[i]); } wait = wait.slice(first); B.start(team); var d = 1 / 15, next = 3, bites = 0, last = 0;
    while (t < (o.limit || 150)) {
      t += d; B.tick(d); if (wait.length && t > next) { next = t + 2; var f = wait.shift(); f.cd = 1.5; B.addFoe(f); } var alive = B.foes.filter(function (x) { return !x.down; }); if (!alive.length && !wait.length) return { win: true, t: t, left: left(), dealt: dealt }; if (team.every(function (u) { return u.down; })) return { win: false, t: t, left: 0, dealt: dealt }; if (!alive.length) continue;
      team.forEach(function (u) { if (u.down || B.stuck(u)) return; u.cd -= d; if (u.cd > 0) return; if (!u.aim || u.aim.down) { u.aim = alive[Math.floor(Math.random() * alive.length)]; u.cd = 0.45; return; } var k = B.pick(u, u.aim); if (k === 'skill') B.cast(u); B.hit(u, u.aim, k); u.cd = Math.max(1.25, B.wait(u)); });
      alive.forEach(function (f) { if (f.down || B.stuck(f)) return; f.cd -= d; if (f.cd > 0 || t - last < 0.5) return; last = t; var L = B.lure(), up = team.filter(function (u) { return !u.down; }); if (!L.length) L = up; if (!L.length) return; f.cd = rnd(2.2, 3.6) * 100 / B.val(f, 'spd'); if (f.rank === 2 && (f.n = (f.n || 0) + 1) % 4 === 0) up.slice(0, 5).forEach(function (u) { if (Math.random() < 0.55) B.bite(f, u, true); }); else B.bite(f, L[Math.floor(Math.random() * L.length)]); });
    }
    function left() { var a = 0; team.forEach(function (u) { a += u.hp / u.max / team.length; }); return a; } return { win: false, t: t, left: left(), dealt: dealt };
  }
  return { create: create, herd: herd, mock: mock };
})();
