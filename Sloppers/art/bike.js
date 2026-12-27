/* 乗り物7種（車輪バイク5種＋近未来ホバーバイク2種）。hero.js の骨組みへ mount として渡す。
   左下向きの斜め。前輪が手前（下）、後輪が奥（2段上）。左上45度光源＋金属鏡面帯＋乗車ステップ密着設計。
   車輪の高さ15、軸の間31。腰は車輪の上端より少し上。原点は歩く冒険者と同じ足もとの地面。 */
(function (G) {
  'use strict';
  const SL = G.SL, R = Math.round, S = Math.sin, PI = Math.PI;
  const K = SL.key('moto'), K2 = SL.key('moto2'), KC = SL.key('cyber'), KO = SL.key('orbit');
  const FX = -17, FY = -7.6, RX = 14, RY = -9.6, WX = 5.8, WY = 7.6;

  /* 車輪。ゴム左上の環境光ハイライト・金属リムの鋭い鏡面光沢・ディスクブレーキ＆回転スポーク・接地トレッド溝 */
  function wheel(cx, cy, spin, band, wx, wy, tread) {
    wx = wx || WX; wy = wy || WY;
    const L = [], rx = Math.ceil(wx) + 3, ry = Math.ceil(wy) + 1;
    const step = tread ? 2 : 3;
    for (let y = -ry; y < ry; y++) for (let x = -rx; x < rx - 1; x++) {
      const u = x + 0.5, v = y + 0.5, e = Math.hypot(u / wx, v / wy), t = Math.hypot((u + 2.1) / wx, v / wy);
      let c = null;
      if (e <= 1) {
        const a = Math.atan2(v / wy, u / wx);
        if (e > 0.77) {
          c = (u + v < -4.4 && e < 0.90) ? 'g' : (u + v < -2.2 ? 'b' : (v > 3.2 ? 'K' : 'a'));
        } else if (e > 0.55) {
          if (band && e > 0.65) c = band;
          else c = u + v < -2.6 ? 'W' : (u + v < 0.8 ? 'h' : (u + v < 3.4 ? 'g' : 'b'));
        } else if (e < 0.21) {
          c = u + v < 0 ? 'W' : 'h';
        } else if (e < 0.34 && u + v < -0.5) {
          c = 'g';
        } else {
          const q = ((a + spin) / (PI / 2.5) % 1 + 1) % 1;
          c = q < 0.30 ? (u + v < 0 ? 'h' : 'g') : (e < 0.36 ? 'b' : 'K');
        }
      } else if (t <= 1) {
        const g = ((y + R(spin * 4)) % step + step) % step === 0;
        c = g ? 'K' : (v < -2.5 ? 'g' : (v < 0.5 ? 'b' : 'a'));
      }
      if (c) L.push([R(cx) + x, R(cy) + y, c]);
    }
    return L;
  }

  /* 浮遊推進ユニット（ホバー用）。耐熱焼金属ノズル＋プラズマコア＋推力連動ジェット炎＆浮遊エネルギー粒子 */
  function thruster(cx, cy, spin, rx, ry, glowC, boost) {
    const L = [], w = Math.ceil(rx) + 2, h = Math.ceil(ry) + 1, pulse = S(spin * 2.2) > 0;
    for (let y = -h; y <= h; y++) for (let x = -w; x <= w; x++) {
      const u = x + 0.5, v = y + 0.5, e = Math.hypot(u / rx, v / ry);
      if (e <= 1) {
        let c = null;
        if (e > 0.78) c = u + v < -1.8 ? 'h' : (v < 0 ? 'b' : 'a');
        else if (e > 0.54) c = u + v < -2.2 ? 'W' : (u + v < 0.6 ? 'h' : 'g');
        else if (e > 0.34) c = (pulse || boost > 0.45) ? glowC : 'j';
        else c = (pulse || boost > 0.35) ? 'W' : glowC;
        L.push([R(cx) + x, R(cy) + y, c]);
      }
    }
    const jetY = R(cy) + h + 1;
    const len = boost > 0.65 ? 4 : (boost > 0.25 ? 3 : (pulse ? 2 : 1));
    for (let j = 0; j < len; j++) {
      if (j === 0) L.push([R(cx) - 2, jetY, 'j'], [R(cx) - 1, jetY, glowC], [R(cx), jetY, 'W'], [R(cx) + 1, jetY, glowC], [R(cx) + 2, jetY, 'j']);
      else if (j === 1) L.push([R(cx) - 1, jetY + 1, 'j'], [R(cx), jetY + 1, glowC], [R(cx) + 1, jetY + 1, 'j']);
      else if (j === 2) L.push([R(cx), jetY + 2, boost > 0.6 ? glowC : 'j']);
      else L.push([R(cx) + (pulse ? 1 : -1), jetY + 3, 'i']);
    }
    /* ホバー下部のプラズマ噴射スパーク（加速・ウィリー時に発生） */
    if (boost > 0.35) {
      L.push([R(cx) - 3, R(cy) + h, glowC], [R(cx) + 3, R(cy) + h, 'j']);
    }
    return L;
  }

  const map = (rows, x, y) => { const L = []; rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] !== '.') L.push([x + i, y + j, r[i]]); }); return L; };
  /* 太さ2のフロントフォーク。上段クローム鏡面・下段アウターチューブの段差付き */
  const rod = (x0, y0, x1, y1, a, b, c) => {
    const L = [], n = Math.max(1, Math.abs(y1 - y0));
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = R(x0 + (x1 - x0) * t), y = R(y0 + (y1 - y0) * t);
      const hi = t < 0.45 ? a : (c || a), lo = t < 0.45 ? b : 'a';
      L.push([x, y, hi], [x + 1, y, lo]);
    }
    return L;
  };
  /* 部品の付き方。fork は上端だけ、wing（泥よけ）は車輪と一緒、box は荷箱。ほかは車体と一緒にばねで沈む */
  const flag = (k, L) => { L.k = k; return L; };

  /* 1) 重装アメリカン・クルーザー（ゴンゾ用：鏡面深紅タンク・Vツイン空冷フィン・二連クロームマフラー・リアサス） */
  const cruiser = {
    seat: 9, lean: -0.1, grip: [-5.6, -20.4], far: [-13, -21.6],
    parts: spin => [
      wheel(RX, RY, spin), wheel(FX, FY, spin),
      map([
        '...sWWq..............................',
        '.sWWssrrq............................',
        '.sWssrrrrq.....bbbbbb................',
        '.ssWrrrrrq..bbbbaaaaaabb.....sss.....',
        '.srrrrrrrq.bbaaaaaaaaaab..ssWWssrr...',
        '.qrrWWrrqqaaaaaaaaaaaaaKssWssrrrrrr..',
        '..qqqqqqggKKaaaaaaaaaKKsrrrrrrrrrrryy',
        '..hWhggWhWhggKaaaaKKqrrrrqqqqrrrrrqro',
        '..gggKKggggKKhWhgKK.qqqqKghgKqqqqqo..',
        '..hWhhgKhWhhgKWWhgg.qqK..hWh...KKq...',
        '..ggggKKggggKhWggg..KK...ghg.........',
        '..hWhhgKhWhhgKhWhg.......hWh.........',
        '...gggKKgggKKKgggK.......KK..........',
        '.ghhKhhWggggghWhgg...................',
        '..ghWWWhhhhhhhhhhhhhhhhWWWWhhhg......',
        '...ggghWWWhhhhhhhggggghWWWhhhggK.....',
        '......KKggggggK......KKKgggggK.......'
      ], -13, -21),
      flag('fork', rod(-12, -21, FX - 1, -8, 'W', 'h', 'g')),
      flag('wing', map(['...sWss.', '.srrrrrs', 'rrq...qr'], -22, -18)),
      map(['.hWh.', 'hyWWg', 'hyWWg', 'hyygg', '.ggg.'], -18, -22),
      map(['.........bba', '......hhWabb', 'hh.hhWg.....', '.gWWg.......'], -14, -24)
    ]
  };

  /* 2) 配達用レトロ・カブ（ミケ用：曲面レッグシールド・金具付き木箱・メッキマフラー・ウインカー） */
  const cub = {
    seat: 9, lean: -0.06, grip: [-5.4, -20.2], far: [-12.6, -21],
    parts: spin => [
      wheel(RX, RY, spin, 'W'), wheel(FX, FY, spin, 'W'),
      flag('box', map([
        '..............................',
        '..............................',
        '...hWWWWWWWWWWg...............',
        '..hWWWWWWWWWWwwg..............',
        '..Woooooooooovvv..............',
        '..WWrWWWWWWWrwwv..............',
        '..WWooWWooWWwwvv..............',
        '..WWooWWooWWwwvv..............',
        '..WWWWWWWWWWwwvv..............',
        '..gwwwwwwwwwwvvg..............',
        '...ggghggghggKK...............'
      ], 9, -30)),
      map([
        '.lWn................................',
        '.WllK...............................',
        '.WllnK.........bbbbbb...............',
        '..WlnK.......bbaaaaaabb.............',
        '..WlnK.......KnnnnnnnnKKlWll........',
        '..WllnK.....KnlWWllllnnnnWllln......',
        '...llnK....KnllnnnnnnnnnnnnnnnnK....',
        '...WllnK..KnllnnnnmmmmmmnnnnnnnnryyK',
        '...nllllnnlllnnmmKgWhg.KmmmmmmnnroK.',
        '....nnnnnnnnnmmKghWWhgK..ghgKKmmK...',
        '.....mmmmmmmmKghhhhhhg...hWh........',
        '......KKKKKKKgWhggghgg..............',
        '.........gghWhhhKghgg...............',
        '........ghhWWWWhhhhhhhhhhhhWWhg.....',
        '.........gggggghhhhhhhhhhhhhhhg.....',
        '..............KKKKKKgggggggggK......'
      ], -13, -20),
      flag('fork', rod(-13, -19, FX - 1, -8, 'W', 'g', 'h')),
      flag('wing', map(['...lWll.', '.lllnnnn', 'nnn...mm'], -22, -18)),
      map(['.lWln.', 'lhhWhn', 'hyWWhn', 'hyyWhm', '.hhhm.'], -18, -23),
      map(['........bba', '.....hhWabb', 'hhhhWg.....'], -14, -23)
    ]
  };

  /* 3) 角型折りたたみ電動ミニバイク（ユズ用：黄色モジュール枠・3連シアン充電計・アルミヒンジ・バッテリー箱） */
  const compact = {
    pal: K2, fx: -15, rx: 13, seat: 8, lean: -0.05, grip: [-5.2, -19.2], far: [-12.0, -20.0],
    parts: spin => [
      wheel(13, -7.8, spin, 'y', 5.0, 6.4), wheel(-15, -6.4, spin, 'y', 5.0, 6.4),
      flag('box', map([
        '..hWWllllllWWh..',
        '.lWyyyyyyyyyyyn.',
        '.lyWWWWWWWWWWyn.',
        '.lyWxxWxxWxxWyn.',
        '.lyWWWWWWWWWWyn.',
        '.lyyyhghhghyyyn.',
        '.nyyyyyyyyyyynn.',
        '..ggghggghggKK..'
      ], 7, -27)),
      map([
        '..lWll...............................',
        '.lWyyyn..............................',
        '.lyyyyn..........bbbbbb..............',
        '..lWyyn........bbaaaaaabb............',
        '..lyyyn.......KyyyyyyyyyyKlWlyy......',
        '..lyyyn......KyyllWWlllllyyyyyyn.....',
        '...lyyyn....KyyKxxWxxxWxxKyyyyyynr...',
        '...lyyyyn..KyyyKxxxxxxxxxKyyyyyynrr..',
        '....lyyyynWhyyyKbbbbbbbbbKyyyyynnrr..',
        '.....nyyyyyyynnKghWWhgK..Knnnnnn.....',
        '......nnnnnnnnKgghhhhhg..............',
        '.......ggggggghWhggghgg..............',
        '.........ghhWWWhhhhhhhhhhhhhWWhg.....',
        '..........gggghhhhhhhhhhhhhhhgg......'
      ], -14, -20),
      flag('fork', rod(-12, -19, -16, -7, 'W', 'g', 'h')),
      flag('wing', map(['..lWyl.', '.lyyynn', 'yy...nn'], -20, -15)),
      map(['.lWln.', 'lhhWhn', 'hWxWhn', 'hlWWhn', '.hhhn.'], -17, -22),
      map(['........bba', '.....hhWabb', 'hhhhWg.....'], -14, -22)
    ]
  };

  /* 4) 高脚オフロード・スクランブラー（ガロ・ジンタ用：ブロック大径タイヤ・金帯タンク・露出エンジン・アップマフラー） */
  const scram = {
    pal: K2, fx: -18, rx: 14, seat: 10, lean: -0.08, grip: [-5.6, -21.2], far: [-12.6, -22.2],
    parts: spin => [
      wheel(14, -9.8, spin, null, 6.2, 8.0, 1), wheel(-18, -8.0, spin, null, 6.2, 8.0, 1),
      map([
        '.....lWoll................................',
        '...llWooooomm......bbbbbb.................',
        '..loWlooyyyoom...bbaaaaaabb......oooo.....',
        '..loWooooooooom.bbaaaaaaaaaab..lloooooor..',
        '..mooooooooooom.KaaaaaaaaaaaKloooooooooorr',
        '...mmmmmmmmmmgghhKaaaaaaaaaKmooommmmmmmmrr',
        '.....hWhghWhhgWhhgKgggggggKhghWhhWWhhhm...',
        '....hWhghWhhghWhhghhWWWhhhhghWhghWWWhhg...',
        '....ggggggggggggggghhhhhhhhhggggghhhhgg...',
        '.....hWhghWhhghWhhghhWWWhhhhhhWWWhhg......',
        '.....ggggggggggggggghhhhhhhhhhhhhhgg......',
        '......hhWWWhhhgggghhhWWWhhhhhhhhhgg.......',
        '.......ggggggggggggggggggggggggggg........'
      ], -13, -22),
      flag('fork', rod(-12, -22, -19, -8, 'W', 'h', 'g')),
      flag('wing', map(['..lWooo.', '.looooom', 'oo....mm'], -24, -19)),
      map(['.hWh.', 'hyWWg', 'hyyWg', '.ggg.'], -18, -23),
      map(['........bba', '.....hhWabb', 'hhh.hWg....', '.gWWg......'], -14, -25)
    ]
  };

  /* 5) 流線形フルカウル・カフェレーサー（レイジ・レン用：Akira系ロケットカウル・シアン風防・銀レーシング帯・メガホンマフラー） */
  const cafe = {
    pal: K2, fx: -17, rx: 15, seat: 9, lean: -0.16, grip: [-6.4, -19.6], far: [-13.4, -20.6],
    parts: spin => [
      wheel(15, -9.2, spin, 'h', 5.8, 7.6), wheel(-17, -7.6, spin, 'h', 5.8, 7.6),
      map([
        '......xWWjjji...............................',
        '....xWWxjjjjjji.............................',
        '...jWjjWWhhhijjji.........bbbbbb............',
        '..lWjjWWhhhhhijjjj.....bbbaaaaaabb....jjjj..',
        '.lWWjjjjjjjjjjjjjjji..bbaaaaaaaaaabbjjWWhhjr',
        '.lyWjjjjWWhhhhijjjji.KaaaaaaaaaaaaKjjjWWhhjr',
        '..yyjjjjjjjjjjjjjjiiighhWWhgKaaaaKghjjjjjjrr',
        '..ggiiiiiiiiiiiiiiiighWhhhhgKggggKghhiiiiii.',
        '....ggggggggggggggggghhhhhhhKggggKghhWWgg...',
        '.....ghhWWWhhhhhhhhhhhhhhhhhhhhhhWWWWhhg....',
        '......ggghhhhhhhhhhhhhhhhhhhhhhhhhhhhgg.....',
        '.........ggggggggggggggggggggggggggg........'
      ], -21, -21),
      flag('fork', rod(-14, -19, -18, -8, 'W', 'h', 'g')),
      flag('wing', map(['..jjW.', '.jjjjj', 'ji..ii'], -22, -17)),
      map(['....bba', '..hhWab', 'hhWg...'], -15, -22)
    ]
  };

  /* 車輪バイク共通：ばねの沈み・ウィリー描画・物理モーション */
  const sag = (o, x, fx, span) => R(o.sf + (o.sr - o.sf) * Math.max(-0.1, Math.min(1.1, (x - fx) / span)));
  const draw = (B, f, spin, w, b, o) => {
    const pal = B.pal || K, fx = B.fx !== undefined ? B.fx : FX, rx = B.rx !== undefined ? B.rx : RX, span = rx - fx;
    const s = Object.assign({ sr: 0, box: 0 }, o && o.p, { sf: o && o.p && o.p.sf2 || 0 });
    const at = x => R(w * Math.max(0, rx - x) / span);
    const low = (L, i, q) => i < 2 || L.k === 'wing' ? 0 : L.k === 'fork' ? R((sag(s, -12, fx, span) + b) * Math.max(0, (-8 - q[1]) / 13)) : L.k === 'box' ? sag(s, 16, fx, span) + b - s.box : sag(s, q[0], fx, span) + b;
    B.parts(spin).forEach((L, i) => f.dots(L.map(q => {
      const p = f.pt(q[0], q[1] + low(L, i, q) - at(i === 0 ? rx : i === 1 ? fx : q[0]));
      return [R(p[0]), R(p[1]), pal[q[2]]];
    }).filter(q => q[2]), 1));
  };
  function motion(L, a) {
    if (a === 'walk' || a === 'run') return L.map((q, i) => {
      const e = (j, m) => (((i - j) % m + m) % m < 1 ? 1 : 0), run = a === 'run';
      return { d: q.d, p: Object.assign({}, q.p, { rev: 0, sf2: run ? e(1, 4) : e(2, 8), sr: run ? e(3, 4) : e(4, 8), box: run ? e(0, 4) : e(6, 8), hy: run ? e(2, 4) : 0, lean: q.p.lean - (run ? 0.06 : 0) }) };
    });
    if (a === 'idle') return L.map(q => ({ d: q.d, p: Object.assign({}, q.p, { spin: 0 }) }));
    const m = SL.momentum(L, a), up = q => (q.p.rear || 0) > 1, back = a === 'back'; let spin = 0;
    return L.map((q, i) => {
      const s = m[i], o = m[Math.max(0, i - 2)], seat = z => z.f * 0.35 + z.r * 0.65, late = seat(o) - seat(s);
      if (i) spin += Math.abs(s.d - m[i - 1].d) < 0.05 ? 0 : (s.d - m[i - 1].d) / 7.6;
      if (a === 'attack_kick') spin = q.p.spin;
      return { d: q.d, p: Object.assign({}, q.p, { spin: back ? q.p.spin : spin, sf2: up(q) ? Math.min(0, s.f) : s.f, sr: up(q) ? Math.max(1.6, s.r) : s.r, box: Math.max(0, Math.min(2, -late * 0.9)), hy: (q.p.hy || 0) + Math.max(-1, Math.min(1, late * 0.5)), lean: q.p.lean + Math.max(-0.07, Math.min(0.09, -s.a / 26000)) }) };
    });
  }

  /* ホバーバイク共通：SL.momentum 物理演算＋加減速ピッチ傾き＋attack_kick 豪快ホバーウィリー＋推力ブースト */
  function hoverMotion(L, a, leanRun) {
    const n = L.length;
    if (a === 'idle') {
      return L.map((q, i) => ({ d: q.d, p: Object.assign({}, q.p, { spin: i / n * PI * 2, hov: S(i / n * PI * 2) * 0.9, pitch: 0, boost: 0 }) }));
    }
    if (a === 'walk' || a === 'run') {
      const run = a === 'run';
      return L.map((q, i) => ({
        d: q.d,
        p: Object.assign({}, q.p, {
          spin: i / n * PI * 2 * (run ? 2.4 : 1.15),
          hov: S(i / n * PI * 2) * (run ? 1.1 : 0.7),
          pitch: run ? -2.4 : -0.7,
          boost: run ? 0.75 : 0.25,
          lean: q.p.lean - (run ? leanRun : 0.03)
        })
      }));
    }
    const m = SL.momentum(L, a);
    return L.map((q, i) => {
      const s = m[i] || { a: 0, f: 0, r: 0 };
      const rear = q.p.rear || 0;
      const isKick = a === 'attack_kick';
      const pitch = isKick ? 0 : Math.max(-2.8, Math.min(2.8, (s.r - s.f) * 0.95));
      const boost = isKick ? Math.min(1, rear / 5.5) : Math.min(0.9, Math.abs(s.a) / 1300);
      return {
        d: q.d,
        p: Object.assign({}, q.p, {
          spin: i * 0.68,
          hov: S(i * 0.7) * 0.6 - (isKick ? Math.min(2.4, rear * 0.22) : 0),
          pitch,
          boost,
          lean: q.p.lean + Math.max(-0.08, Math.min(0.10, -s.a / 22000))
        })
      };
    });
  }

  /* 6) ストリート紅白ホバーレーサー（ハヤト用：鋭角スプリットノーズ・冷却ルーバー・シアンHUD・双翼スタビライザー） */
  const cyber = {
    seat: 13, air: 1, home: 'turn', lean: -0.15, grip: [-6.4, -23.0], far: [-13.4, -24.0],
    rise: w => R(w * 0.62),
    sink: p => (p.hov || 0),
    hand: p => (p.hov || 0) * 0.85,
    draw(f, spin, w, rev, o) {
      o = o || { lag: 0, tail: 0 };
      const s = Object.assign({ hov: 0, pitch: 0, boost: 0 }, o.p);
      const lift = R(S(o.lag * 1.4) * 0.9) - R(s.hov) - 5;
      const fx = -16, rx = 15, span = rx - fx;
      const at = x => R((w * 0.96 + s.pitch) * Math.max(0, rx - x) / span);
      const parts = [
        thruster(rx, -10.5 + lift, spin, 5.4, 3.1, 'x', s.boost),
        thruster(fx, -9.5 + lift, spin + 1.2, 5.4, 3.1, 'x', Math.max(s.boost, w > 3 ? 1 : 0)),
        map([
          '..........rWxx................................',
          '.......rrrWWWw................................',
          '.....rrrrrWWWww..........bbbbbb...............',
          '...rrrWrrrrrWWWw......bbbaaaaaabb......rrr....',
          '.ryyWWrrrrrrrrWWwv...bbaaaaaaaaaabb..rrWrrroo.',
          'yyWWxxrrWrrrrrrrWWv.KaaaaaaaaaaaaKKrrWrrrrryoo',
          '..gWxxxxrrKggKWWwwvghhWWxxWWggKaaKghhWWrrrro..',
          '....ggWWWWKhhKwwvvghhWxxWWxxWgKggKghhWWxxxx...',
          '.......gghhgggggggghhhggggggghKggKghhhgggg....',
          '...........aaaaabbbbbggggggggggggggggbbba.....'
        ], -22, -23 + lift),
        map(['....bba', '..hhxab', 'hhWg...'], -15, -24 + lift),
        map(['...xWW', '..Wxxr', '.WWrrr', '.rrqq.'], 13, -27 + lift)
      ];
      parts.forEach((L, i) => {
        f.dots(L.map(q => {
          const px0 = i === 0 ? rx : i === 1 ? fx : q[0];
          const py = Math.min(-2, q[1] - at(px0));
          const p = f.pt(q[0], py);
          return [R(p[0]), R(p[1]), KC[q[2]]];
        }).filter(q => q[2]), 1);
      });
    },
    motion: (L, a) => hoverMotion(L, a, 0.08)
  };

  /* 7) 軌道回収用コバルト×金双発ホバーバイク（ソラ用：デュアルセンサー・シアンHUD・着脱式ドローンコンテナ・補助ノズル） */
  const orbit = {
    seat: 13, air: 1, home: 'turn', lean: -0.08, grip: [-5.6, -22.8], far: [-12.6, -23.6],
    rise: w => R(w * 0.58),
    sink: p => (p.hov || 0),
    hand: p => (p.hov || 0) * 0.85,
    draw(f, spin, w, rev, o) {
      o = o || { lag: 0, tail: 0 };
      const s = Object.assign({ hov: 0, pitch: 0, boost: 0 }, o.p);
      const lift = R(S(o.lag * 1.3 + 0.6) * 0.9) - R(s.hov) - 4;
      const fx = -15, rx = 14, span = rx - fx;
      const at = x => R((w * 0.94 + s.pitch) * Math.max(0, rx - x) / span);
      const boxLag = R(S(o.lag * 1.3) * 0.6);
      const parts = [
        thruster(rx, -10.5 + lift, spin + 0.8, 5.0, 2.9, 'x', s.boost),
        thruster(fx, -9.2 + lift, spin, 5.0, 2.9, 'x', Math.max(s.boost, w > 3 ? 1 : 0)),
        map([
          '..hWWllllWWh..',
          '.WWyyyyyyyyWW.',
          '.WjjxWWxxWjjW.',
          '.WjjjjjjjjjjW.',
          '.ijjjyWWyjjji.',
          '..ggghggghgg..'
        ], 9, -29 + lift + boxLag),
        map([
          '.....lWWx...................................',
          '....llWjjW..................................',
          '...ljjWjjW...........bbbbbb.................',
          '..lyWjjjjW........bbbaaaaaabb.......lljj....',
          '.lyyWjjjjjW......bbaaaaaaaaaabb...llWjjjjy..',
          '..yyWjjjjjjW....KaaaaaaaaaaaaKKllWjjjjjjyo..',
          '...gWjjjxxxxW..ghhWWxxWWggKaaKghhWWjjjjjoo..',
          '....ggiiiiiiiigghhWxxWWxxWgKggKghhWWxxxxi...',
          '.......ggggggggghhhggggggghKggKghhhgggg.....',
          '...........aaaaabbbbbggggggggggggggbbba.....'
        ], -20, -23 + lift),
        map(['....bba', '..hhxab', 'hhWg...'], -14, -24 + lift)
      ];
      parts.forEach((L, i) => {
        f.dots(L.map(q => {
          const px0 = i === 0 ? rx : i === 1 ? fx : q[0];
          const py = Math.min(-2, q[1] - at(px0));
          const p = f.pt(q[0], py);
          return [R(p[0]), R(p[1]), KO[q[2]]];
        }).filter(q => q[2]), 1);
      });
    },
    motion: (L, a) => hoverMotion(L, a, 0.06)
  };

  SL.bikes = { cruiser, cub, compact, scram, cafe, cyber, orbit };
  for (const k of ['cruiser', 'cub', 'compact', 'scram', 'cafe']) {
    const B = SL.bikes[k];
    const fx = B.fx !== undefined ? B.fx : FX, rx = B.rx !== undefined ? B.rx : RX, span = rx - fx;
    B.draw = (f, spin, w, b, o) => draw(B, f, spin, w, b, o);
    B.motion = motion;
    B.sink = p => sag({ sf: p.sf2 || 0, sr: p.sr || 0 }, 3, fx, span);
    B.hand = p => sag({ sf: p.sf2 || 0, sr: p.sr || 0 }, -8, fx, span);
    B.rise = w => R(w * rx / span);
  }
})(typeof window !== 'undefined' ? window : globalThis);
