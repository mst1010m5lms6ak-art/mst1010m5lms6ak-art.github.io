/* 武器と、武器を使う2つの動き（attack 通常攻撃・crit クリティカル）。
   クリティカルは、通常攻撃と同じ1回の攻撃を、深く構えて強く打つだけ。回数を増やしたり、斬る向きを変えたりしない。
   待機・歩く・走る・パンチ・キックは全員共通の素手なので、ここには書かない（motion.js の FREE）。

   武器の絵 weapon
     rows   上向きに、刃（銃は引き金の側）を右にして書く。grip は右手が握る所 [左から, 上から]
     reach  握りから先までの長さ。書かなければ grip の2つ目
     two    両手持ち。右手から左手までの長さ。正なら柄の端の側（大剣）、負なら先の側（槍・銃）
     loose  左手は下から支えるだけ（槍・銃） / hand:'off' 利き手の反対の手で持つ（弓） / bow 弓の形。half 半分の高さ、arrow 矢の長さ
   side:true は、左肩を前にした半身で使う武器。姿勢は R 右手・L 左手・fR 右足・fL 左足で、[前, 本人の右, 高さ] と書く

   動きの書き方
     keys   [秒, 姿勢の名前] の並び。最初と最後は必ず素手の stand0
     show   武器が見えている間 [出る, 消える]。溜めの途中で出て、戻る途中で消える
     arrow  矢が弦にある間 [つがえる, 放す]
     marks  効果を付ける時の印。hit 当たる / shoot 撃つ・放つ / charge 溜め始め。当たるのは、1つの動きで1回だけ
   far:true は離れて攻撃する人。speed は飛ぶ物の速さ（1秒に進む舞台の単位）。飛ぶ物の絵は、ここには無い */
(function () {
  var by = {}; CHARAS.forEach(function (c) { by[c.name] = c; });
  function repeat(r, n) { return new Array(n).fill(r); }

  /* ===== 剣 — 旅の剣士。片手。腰と肩を回して斜めに斬り下ろす =====
     クリティカルは、同じ斬り下ろしを、深く振りかぶって、低く踏み込んで打つ */
  by['旅の剣士'].battle = {
    type: 'sword',
    weapon: { grip: [1, 15], rows: ['V..', 'Vv.'].concat(repeat('Vvz', 11), ['GGg', '.l.', '.l.', '.l.', '.g.']) },
    pose: { windup: { w: [0.6, -4, 21.2], weapon: [-62] }, windup1: { w: [-2.0, -4.4, 19.4], weapon: [-82] }, windup2: { w: [-2.8, -4.6, 18.0], weapon: [-94] }, windup3: { w: [-3.4, -4.7, 17.2], weapon: [-102] } },
    attack: { keys: [[0, 'stand0'], [0.13, 'windup'], [0.21, 'windup1'], [0.25, 'windup1'], [0.29, 'swing'], [0.325, 'hit'], [0.37, 'thru'], [0.56, 'thru'], [0.78, 'stand0']],
      show: [0.07, 0.65], marks: { hit: 0.32 } },
    crit: { keys: [[0, 'stand0'], [0.16, 'windup'], [0.32, 'windup2'], [0.54, 'windup3'], [0.595, 'swing'], [0.635, 'smash'], [0.69, 'smash1'], [1.06, 'smash1'], [1.36, 'stand0']],
      show: [0.08, 1.20], marks: { charge: 0.18, hit: 0.63 } }
  };

  /* ===== 杖 — 星読みの魔女。離れた相手へ向けて振る。殴らない =====
     振り終わりに杖の先が相手を指して止まる。その瞬間（shoot）に術が出る。
     左を向く時は、つばの広い帽子に杖が隠れるので、肩の上ではなく腰の後ろへ低く引く */
  var POINT = { still: true, hip: [2.2, 11.9], lean: 9, twist: 6, head: [1, 0], feet: { near: [-5.4, 2, 1.0, 26, 48], far: [5.6, -1.5, 0, 0, 6] }, o: [-4.6, 5.6, 13.2], w: [12.0, -2, 17.2], weapon: [64] };
  by['星読みの魔女'].battle = {
    type: 'staff', far: true, speed: 15,
    weapon: { grip: [2, 15], rows: ['..G..', '.GGg.', 'GGVgo', '.Ggo.', '.g.o.', '..l..'].concat(repeat('..l..', 18)) },
    pose: {
      windup: { w: [-1.6, -4.6, 15.8], weapon: [-84] }, windup1: { w: [-3.0, -4.8, 14.2], weapon: [-100] }, swing: { w: [11, -3, 20.5], weapon: [16] },
      point: POINT, point1: Object.assign({}, POINT, { hip: [2.5, 11.7], w: [12.2, -2, 16.4], weapon: [70] }),
      /* クリティカル: 同じ振りを、深く引いて溜め、低く踏み込んで指す */
      windup2: { w: [-3.8, -4.9, 13.4], weapon: [-106] }, windup3: { w: [-4.4, -4.9, 12.8], weapon: [-110] },
      cast: Object.assign({}, POINT, { hip: [2.9, 10.4], lean: 17, feet: { near: [-6.4, 2, 1.6, 42, 45], far: [7, -1.5, 0, 0, 5] }, w: [12.8, -2, 15.4], weapon: [80] }),
      cast1: Object.assign({}, POINT, { hip: [3.1, 10.1], lean: 19, feet: { near: [-6.4, 2, 1.6, 44, 45], far: [7, -1.5, 0, 0, 5] }, w: [12.8, -2, 14.6], weapon: [86] })
    },
    right: {
      windup: { weapon: [-30] }, windup1: { w: [-7.0, 4.4, 20.4], weapon: [-60] }, windup2: { w: [-7.8, 4.2, 19.8], weapon: [-70] }, windup3: { w: [-8.4, 4.0, 19.4], weapon: [-76] }, swing: { w: [6.4, 5.5, 21], weapon: [18] },
      point: { yaw: 20, twist: -14, w: [11.8, 4, 17.2], o: [-3.4, -4.8, 13], feet: { near: [5.6, 2, 0, 0, 16], far: [-4.4, -1.5, 1.0, 28, 10] } },
      point1: { yaw: 19, twist: -16, w: [12.0, 4, 16.4], o: [-3.4, -4.8, 13], feet: { near: [5.6, 2, 0, 0, 16], far: [-4.4, -1.5, 1.0, 28, 10] } },
      cast: { yaw: 18, twist: -17, w: [12.6, 4, 15.4], o: [-3.6, -4.8, 13], feet: { near: [6.8, 2, 0, 0, 14], far: [-5.0, -1.5, 1.5, 38, 8] } },
      cast1: { yaw: 17, twist: -18, w: [12.6, 4, 14.6], o: [-3.6, -4.8, 13], feet: { near: [6.8, 2, 0, 0, 14], far: [-5.0, -1.5, 1.6, 40, 8] } }
    },
    attack: { keys: [[0, 'stand0'], [0.15, 'windup'], [0.25, 'windup1'], [0.31, 'windup1'], [0.36, 'swing'], [0.405, 'point'], [0.46, 'point1'], [0.80, 'point1'], [1.04, 'stand0']],
      show: [0.08, 0.91], marks: { shoot: 0.41 } },
    crit: { keys: [[0, 'stand0'], [0.18, 'windup'], [0.36, 'windup2'], [0.62, 'windup3'], [0.68, 'swing'], [0.73, 'cast'], [0.79, 'cast1'], [1.22, 'cast1'], [1.52, 'stand0']],
      show: [0.09, 1.37], marks: { charge: 0.20, shoot: 0.735 } }
  };

  /* ===== 大剣 — 鍛冶の老人。両手。肩にかついで、体ごと振り下ろす =====
     クリティカルは、同じ振り下ろしを、長く溜めて、腰を落としながら打つ */
  by['鍛冶の老人'].battle = {
    type: 'greatsword', heavy: true,
    weapon: { two: 4, grip: [3, 24], rows: ['...V...', '..VVz..', '.VVvzz.'].concat(repeat('.VvzVz.', 18), ['.VvzVz.', 'GGGGggo', '...l...', '...l...', '...l...', '...l...', '...l...', '...l...', '..Ggo..']) },
    pose: {
      windup: { behind: true, w: [1.0, 0.4, 16.2], weapon: [-58], twist: -15 }, windup1: { behind: true, w: [-0.8, 0.2, 16.6], weapon: [-76], twist: -18 },
      swing: { w: [9.6, 0, 21.4], weapon: [34] }, hit: { w: [11.5, -1, 14.5], weapon: [98], twist: -8 }, thru: { w: [11, -1, 13], weapon: [111], twist: -8 },
      windup2: { behind: true, w: [-1.0, 0.2, 15.8], weapon: [-80], twist: -20 }, windup3: { behind: true, w: [-1.4, 0.2, 15.4], weapon: [-84], twist: -22 },
      smash: { w: [11, -1, 12.6], weapon: [106], twist: -8 }, smash1: { w: [10.4, -1, 11.4], weapon: [112], twist: -8 }
    },
    right: {
      windup: { behind: false, w: [-4.2, 5.6, 18.4], weapon: [-44], twist: 10 }, windup1: { behind: false, w: [-5.6, 5.4, 18.4], weapon: [-66], twist: 14 },
      swing: { w: [6.6, 4.8, 21.4], weapon: [36] }, hit: { w: [11, 3, 14.5], weapon: [98] }, thru: { w: [10.6, 2.6, 13], weapon: [111] },
      windup2: { behind: false, w: [-6.2, 5.2, 17.6], weapon: [-74], twist: 16 }, windup3: { behind: false, w: [-6.6, 5.2, 17.2], weapon: [-78], twist: 18 },
      smash: { w: [10.6, 3, 12.6], weapon: [106] }, smash1: { w: [10, 2.6, 11.4], weapon: [112] }
    },
    attack: { keys: [[0, 'stand0'], [0.20, 'windup'], [0.36, 'windup1'], [0.44, 'windup1'], [0.50, 'swing'], [0.55, 'hit'], [0.62, 'thru'], [0.96, 'thru'], [1.28, 'stand0']],
      show: [0.10, 1.11], marks: { hit: 0.545 } },
    crit: { keys: [[0, 'stand0'], [0.22, 'windup'], [0.42, 'windup2'], [0.74, 'windup3'], [0.81, 'swing'], [0.865, 'smash'], [0.94, 'smash1'], [1.44, 'smash1'], [1.80, 'stand0']],
      show: [0.10, 1.62], marks: { charge: 0.24, hit: 0.86 } }
  };

  /* ===== 槍 — 峠の槍使い。左手は先の側を軽く支え、右手で押し出して突く =====
     突く順番は、槍 → 体 → 足。突いた時は両手が近づく（右手が柄を前へ送る）
     クリティカルは、同じ突きを、低く構えて長く溜め、大きく踏み込んで一番遠くまで突く */
  by['峠の槍使い'].battle = {
    type: 'spear', side: true,
    weapon: { two: -10, loose: true, grip: [1, 27], rows: ['.V.', '.V.', 'VVz', 'Vvz', 'Vvz', '.v.', 'DdD', '.d.'].concat(repeat('.l.', 23), ['.g.']) },
    pose: {
      pull:   { still: true, open: 36, hip: [-1.8, 12.2], lean: 5, twist: 12, fR: [-5.2, 1.8, 0, 0, 58], fL: [3.6, -1.6, 0, 0, 6], R: [-7.4, 3.0, 15.4], span: -10, weapon: [87] },
      pull1:  { still: true, open: 38, hip: [-2.6, 11.8], lean: 4, twist: 16, fR: [-5.2, 1.8, 0, 0, 58], fL: [3.6, -1.6, 0, 0, 6], R: [-9.0, 3.2, 15.0], span: -10, weapon: [87] },
      thrust: { still: true, open: 28, hip: [2.4, 11.2], lean: 15, twist: -26, head: [1, 0], fR: [-5.8, 1.8, 1.5, 38, 42], fL: [7, -1.6, 0, 0, 4], R: [6.0, 1.2, 16.6], span: -5, weapon: [91] },
      thrust1: { still: true, open: 27, hip: [2.8, 10.8], lean: 18, twist: -30, head: [1, 0], fR: [-5.8, 1.8, 1.6, 42, 42], fL: [7, -1.6, 0, 0, 4], R: [7.4, 1.0, 16.2], span: -4, weapon: [92] },
      home:   { still: true, open: 30, hip: [0.4, 12.4], lean: 5, twist: 4, fR: [-4.8, 1.8, 0.4, 12, 46], fL: [4.6, -1.6, 0, 0, 6], R: [-3.4, 3.0, 15.0], span: -9, weapon: [84] },
      deep:   { still: true, open: 40, hip: [-2.8, 10.0], lean: 6, twist: 16, head: [1, 1], fR: [-6.0, 1.8, 0.4, 12, 58], fL: [4.6, -1.6, 0, 0, 6], R: [-8.6, 3.2, 12.4], span: -10, weapon: [80] },
      deep1:  { still: true, open: 42, hip: [-3.3, 9.4], lean: 8, twist: 18, head: [1, 1], fR: [-6.0, 1.8, 0.4, 12, 58], fL: [4.6, -1.6, 0, 0, 6], R: [-9.4, 3.2, 11.8], span: -10, weapon: [80] },
      lunge:  { still: true, open: 34, hip: [2.8, 9.6], lean: 25, twist: -32, head: [1, 0], fR: [-5.8, 1.8, 1.9, 54, 52], fL: [9, -1.6, 0, 0, 3], R: [10.4, 0.8, 15.4], span: -3, weapon: [90] },
      lunge1: { still: true, open: 34, hip: [3.0, 9.3], lean: 28, twist: -34, head: [1, 0], fR: [-5.8, 1.8, 2.0, 56, 52], fL: [9, -1.6, 0, 0, 3], R: [11.4, 0.6, 15.0], span: -3, weapon: [91] }
    },
    attack: { keys: [[0, 'stand0'], [0.14, 'pull'], [0.26, 'pull1'], [0.31, 'pull1'], [0.37, 'thrust'], [0.42, 'thrust1'], [0.58, 'thrust1'], [0.70, 'home'], [0.92, 'stand0']],
      show: [0.07, 0.80], marks: { hit: 0.365 } },
    crit: { keys: [[0, 'stand0'], [0.16, 'pull'], [0.34, 'deep'], [0.58, 'deep1'], [0.645, 'lunge'], [0.70, 'lunge1'], [1.04, 'lunge1'], [1.20, 'home'], [1.44, 'stand0']],
      show: [0.08, 1.31], marks: { charge: 0.18, hit: 0.64 } }
  };

  /* ===== 弓 — 森の薬師。左手で弓を押し、右手で弦をあごの下まで引く =====
     放した瞬間に、右手は耳の後ろへ抜け、弓を持つ手は少しだけ前へ出る。形をそのまま残す */
  by['森の薬師'].battle = {
    type: 'bow', side: true, far: true, speed: 26,
    weapon: { hand: 'off', grip: [0, 0], rows: [], reach: 4, bow: { half: 12, arrow: 15, letters: 'GLlLllmmlllLlG' } },
    pose: {
      nock:  { still: true, open: 30, hip: [-0.2, 13.2], lean: 2, twist: 2, fR: [-3.6, 1.8, 0, 0, 60], fL: [3.4, -1.6, 0, 0, 14], L: [9.0, -0.8, 17.4], R: [5.4, 1.2, 17.0], pull: 0.05, weapon: [4] },
      mid:   { still: true, open: 44, hip: [-0.3, 13.1], lean: 3, twist: 6, fR: [-4.2, 1.8, 0, 0, 62], fL: [4.0, -1.6, 0, 0, 14], L: [11.6, -1.0, 19.6], R: [4.2, 1.6, 19.4], pull: 0.45, weapon: [0] },
      full:  { still: true, open: 50, hip: [-0.4, 13.0], lean: 2, twist: 10, fR: [-4.2, 1.8, 0, 0, 64], fL: [4.0, -1.6, 0, 0, 14], L: [11.8, -1.2, 19.4], R: [-1.6, 2.4, 19.4], pull: 1, weapon: [0] },
      loose: { still: true, open: 52, hip: [-0.8, 13.0], lean: 0, twist: 12, fR: [-4.2, 1.8, 0, 0, 64], fL: [4.0, -1.6, 0, 0, 14], L: [12.2, -1.4, 19.8], R: [-6.6, 4.2, 20.4], weapon: [-4] },
      rest:  { still: true, open: 40, hip: [-0.2, 13.2], lean: 4, twist: 6, fR: [-3.8, 1.8, 0, 0, 60], fL: [3.6, -1.6, 0, 0, 14], L: [10.8, -1.0, 16.8], R: [-4.4, 4.4, 15.6], weapon: [6] },
      /* クリティカル: 同じ構えのまま、足を少し広げて深く引き、長く狙う */
      deep:  { still: true, open: 50, hip: [-0.8, 12.0], lean: 2, twist: 11, fR: [-5.4, 1.8, 0, 0, 64], fL: [5.0, -1.6, 0, 0, 13], L: [11.6, -1.2, 18.6], R: [-2.4, 2.5, 18.5], pull: 1.1, weapon: [0] },
      deep1: { still: true, open: 52, hip: [-1.0, 11.8], lean: 1, twist: 12, fR: [-5.4, 1.8, 0, 0, 64], fL: [5.0, -1.6, 0, 0, 13], L: [11.5, -1.2, 18.6], R: [-3.0, 2.7, 18.5], pull: 1.2, weapon: [0] },
      deepL: { still: true, open: 54, hip: [-1.6, 12.1], lean: -3, twist: 14, fR: [-5.4, 1.8, 0, 0, 64], fL: [5.0, -1.6, 0, 0, 13], L: [11.6, -1.4, 19.2], R: [-7.8, 4.2, 19.8], weapon: [-7] }
    },
    attack: { keys: [[0, 'stand0'], [0.16, 'nock'], [0.22, 'nock'], [0.34, 'mid'], [0.50, 'full'], [0.62, 'full'], [0.665, 'loose'], [0.88, 'loose'], [1.00, 'rest'], [1.20, 'stand0']],
      show: [0.08, 1.09], arrow: [0.14, 0.62], marks: { charge: 0.34, shoot: 0.62 } },
    crit: { keys: [[0, 'stand0'], [0.16, 'nock'], [0.22, 'nock'], [0.36, 'mid'], [0.56, 'deep'], [0.92, 'deep1'], [0.965, 'deepL'], [1.26, 'deepL'], [1.40, 'rest'], [1.62, 'stand0']],
      show: [0.08, 1.50], arrow: [0.14, 0.92], marks: { charge: 0.36, shoot: 0.92 } }
  };

  /* ===== 銃 — 港の銃士。床尾を右肩に当て、左手で下から支える =====
     銃身はあごのすぐ下を通す。目を隠さない。撃った後は速く跳ね上がり、ゆっくり戻る */
  by['港の銃士'].battle = {
    type: 'gun', side: true, far: true, speed: 60,
    weapon: { two: -7, loose: true, grip: [1, 18], rows: ['.VVz', '.VV.'].concat(repeat('.Vv.', 6), ['.Ggo'], repeat('.Vll', 7), ['GVll', 'GGgg', '.LlG', '.LlG', '.Lll', 'LLlm', 'Lllll', 'Llllm', 'mmmmm']) },
    pose: {
      ready: { still: true, open: 34, hip: [-0.4, 13.0], lean: 2, twist: 2, fR: [-3.8, 1.8, 0, 0, 58], fL: [3.4, -1.6, 0, 0, 10], R: [0.8, 3.0, 15.6], weapon: [62] },
      aim:   { still: true, open: 42, hip: [0.2, 12.4], lean: 6, twist: 4, head: [1, 1], fR: [-5.0, 1.8, 0, 0, 58], fL: [4.6, -1.6, 0, 0, 8], R: [2.4, 3.0, 18.4], weapon: [90] },
      recoil: { still: true, open: 44, hip: [-1.4, 12.2], lean: -2, twist: 8, fR: [-5.0, 1.8, 0, 0, 58], fL: [4.6, -1.6, 0.3, -8, 8], R: [-0.4, 3.2, 19.2], weapon: [74] },
      recoil1: { still: true, open: 43, hip: [-0.8, 12.3], lean: 2, twist: 6, fR: [-5.0, 1.8, 0, 0, 58], fL: [4.6, -1.6, 0, 0, 8], R: [0.8, 3.1, 18.8], weapon: [83] },
      /* クリティカル: 同じ構えのまま、腰を落として長く狙う。撃つと大きく反動を受ける */
      deep:  { still: true, open: 42, hip: [0.2, 11.2], lean: 9, twist: 4, head: [1, 1], fR: [-5.8, 1.8, 0, 0, 58], fL: [5.4, -1.6, 0, 0, 8], R: [2.6, 3.0, 17.2], weapon: [90] },
      deep1: { still: true, open: 42, hip: [0.2, 11.0], lean: 10, twist: 4, head: [1, 1], fR: [-5.8, 1.8, 0, 0, 58], fL: [5.4, -1.6, 0, 0, 8], R: [2.6, 3.0, 17.0], weapon: [90] },
      blast: { still: true, open: 45, hip: [-2.2, 11.2], lean: -6, twist: 9, fR: [-5.8, 1.8, 0, 0, 58], fL: [5.4, -1.6, 0.4, -10, 8], R: [-1.8, 3.2, 18.6], weapon: [64] },
      blast1: { still: true, open: 44, hip: [-1.4, 11.3], lean: 0, twist: 7, fR: [-5.8, 1.8, 0, 0, 58], fL: [5.4, -1.6, 0, 0, 8], R: [0.0, 3.1, 18.0], weapon: [79] }
    },
    attack: { keys: [[0, 'stand0'], [0.15, 'ready'], [0.27, 'aim'], [0.48, 'aim'], [0.525, 'recoil'], [0.58, 'recoil'], [0.72, 'recoil1'], [0.86, 'aim'], [1.00, 'ready'], [1.20, 'stand0']],
      show: [0.08, 1.10], marks: { shoot: 0.48 } },
    crit: { keys: [[0, 'stand0'], [0.15, 'ready'], [0.30, 'deep'], [0.78, 'deep1'], [0.825, 'blast'], [0.90, 'blast'], [1.14, 'blast1'], [1.30, 'ready'], [1.52, 'stand0']],
      show: [0.08, 1.41], marks: { charge: 0.32, shoot: 0.78 } }
  };
})();
