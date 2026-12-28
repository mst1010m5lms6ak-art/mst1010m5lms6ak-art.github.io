/* 武器と、武器を使う3つの動き（attack 攻撃・crit クリティカル攻撃・leap ジャンプ攻撃）。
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
     fast   1秒60コマで描く間 / air 跳んでいる間 [始め, 終わり, 高さ, 頂点の長さ（小さいほど長く浮く）]
     marks  効果を付ける時の印。hit・hit2・cut・cut2・smash 当たる / shoot 撃つ・放つ / charge 溜め始め / off 踏み切り / land 着地
   far:true は離れて攻撃する人。speed は飛ぶ物の速さ（1秒に進む舞台の単位）。飛ぶ物の絵は、ここには無い */
(function () {
  var by = {}; CHARAS.forEach(function (c) { by[c.name] = c; });
  function repeat(r, n) { return new Array(n).fill(r); }

  /* ===== 剣 — 旅の剣士。片手。腰と肩を回して斜めに斬り下ろす =====
     クリティカルは、低く沈んで剣を後ろへ引き、斬り上げから斬り下ろしへつなぐ */
  by['旅の剣士'].battle = {
    type: 'sword',
    weapon: { grip: [1, 15], rows: ['V..', 'Vv.'].concat(repeat('Vvz', 11), ['GGg', '.l.', '.l.', '.l.', '.g.']) },
    pose: { windup: { w: [0.6, -4, 21.2], weapon: [-62] }, windup1: { w: [-2.0, -4.4, 19.4], weapon: [-82] }, crouch: { w: [-1.4, -4.8, 12.4], weapon: [-106] } },
    right: { crouch: { w: [-7, 4.8, 12.4], weapon: [-106] } },
    attack: { keys: [[0, 'stand0'], [0.13, 'windup'], [0.21, 'windup1'], [0.25, 'windup1'], [0.29, 'swing'], [0.325, 'hit'], [0.37, 'thru'], [0.56, 'thru'], [0.78, 'stand0']],
      show: [0.07, 0.65], fast: [0.05, 0.40], marks: { hit: 0.32 } },
    crit: { keys: [[0, 'stand0'], [0.16, 'low'], [0.50, 'low1'], [0.555, 'under'], [0.60, 'cutup'], [0.655, 'cutup1'], [0.74, 'cutup2'], [0.86, 'windup1'], [0.92, 'windup1'], [0.995, 'smash'], [1.06, 'smash1'], [1.44, 'smash1'], [1.70, 'stand0']],
      show: [0.08, 1.56], fast: [0.06, 1.08], marks: { charge: 0.14, cut: 0.61, smash: 0.985 } },
    leap: { keys: [[0, 'stand0'], [0.13, 'crouch'], [0.18, 'crouch'], [0.26, 'rise'], [0.43, 'apex'], [0.50, 'apex'], [0.57, 'smash'], [0.63, 'smash1'], [0.92, 'smash1'], [1.16, 'stand0']],
      show: [0.08, 1.03], fast: [0.06, 0.65], air: [0.21, 0.56, 15, 0.7], marks: { off: 0.21, hit: 0.565, land: 0.565 } }
  };

  /* ===== 杖 — 星読みの魔女。離れた相手へ向けて振る。殴らない =====
     振り終わりに杖の先が相手を指して止まる。その瞬間（shoot）に術が出る。
     左を向く時は、つばの広い帽子に杖が隠れるので、肩の上ではなく腰の後ろへ低く引く */
  var POINT = { still: true, hip: [2.2, 11.9], lean: 9, twist: 6, head: [1, 0], feet: { near: [-5.4, 2, 1.0, 26, 48], far: [5.6, -1.5, 0, 0, 6] }, o: [-4.6, 5.6, 13.2], w: [12.0, -2, 17.2], weapon: [64], lid: 0 };
  by['星読みの魔女'].battle = {
    type: 'staff', far: true, speed: 15,
    weapon: { grip: [2, 15], rows: ['..G..', '.GGg.', 'GGVgo', '.Ggo.', '.g.o.', '..l..'].concat(repeat('..l..', 18)) },
    pose: {
      windup: { w: [-1.6, -4.6, 15.8], weapon: [-84] }, windup1: { w: [-3.0, -4.8, 14.2], weapon: [-100] }, swing: { w: [11, -3, 20.5], weapon: [16] },
      point: POINT, point1: Object.assign({}, POINT, { hip: [2.5, 11.7], w: [12.2, -2, 16.4], weapon: [70] }),
      /* クリティカル: 両足をそろえて杖を高く掲げる → 大きく前へ振り下ろし、低い姿勢で指す */
      cast: Object.assign({}, POINT, { hip: [2.9, 10.4], lean: 17, feet: { near: [-6.4, 2, 1.6, 42, 45], far: [7, -1.5, 0, 0, 5] }, w: [12.8, -2, 15.4], weapon: [80] }),
      cast1: Object.assign({}, POINT, { hip: [3.1, 10.1], lean: 19, feet: { near: [-6.4, 2, 1.6, 44, 45], far: [7, -1.5, 0, 0, 5] }, w: [12.8, -2, 14.6], weapon: [86] }),
      /* ジャンプ攻撃: 一番高い所で振り、浮いたまま指す */
      air0: { hip: [0.2, 13.2], lean: 0, twist: -8, feet: { near: [-4.6, 2, 3.4, 52, 45], far: [2.6, -1.5, 4.4, 22, 8] }, o: [5.4, 5, 19], w: [-2.4, -4.6, 16], weapon: [-90], lid: 4 },
      air1: { hip: [0.8, 13.0], lean: 10, twist: 6, head: [1, 0], feet: { near: [-6.4, 2, 4.2, 60, 45], far: [1.6, -1.5, 5.4, 26, 8] }, o: [-4.6, 5.6, 16], w: [11.6, -2, 16.2], weapon: [84], lid: 0 },
      soft: { still: true, hip: [0.8, 10.2], lean: 15, twist: 4, head: [1, 1], feet: { near: [-4.0, 2, 0.8, 22, 50], far: [3.6, -1.5, 0, 0, 10] }, o: [-4.0, 5.8, 14], w: [10.6, -2, 13], weapon: [72], lid: 0 }
    },
    right: {
      windup: { weapon: [-30] }, windup1: { w: [-7.0, 4.4, 20.4], weapon: [-60] }, swing: { w: [6.4, 5.5, 21], weapon: [18] },
      point: { yaw: 20, twist: -14, w: [11.8, 4, 17.2], o: [-3.4, -4.8, 13], feet: { near: [5.6, 2, 0, 0, 16], far: [-4.4, -1.5, 1.0, 28, 10] } },
      point1: { yaw: 19, twist: -16, w: [12.0, 4, 16.4], o: [-3.4, -4.8, 13], feet: { near: [5.6, 2, 0, 0, 16], far: [-4.4, -1.5, 1.0, 28, 10] } },
      cast: { yaw: 18, twist: -17, w: [12.6, 4, 15.4], o: [-3.6, -4.8, 13], feet: { near: [6.8, 2, 0, 0, 14], far: [-5.0, -1.5, 1.5, 38, 8] } },
      cast1: { yaw: 17, twist: -18, w: [12.6, 4, 14.6], o: [-3.6, -4.8, 13], feet: { near: [6.8, 2, 0, 0, 14], far: [-5.0, -1.5, 1.6, 40, 8] } },
      air0: { twist: 8, w: [-5.8, 4.6, 22], o: [6, -3, 18.6], weapon: [-44] },
      air1: { yaw: 22, twist: -14, w: [11.4, 4, 16.2], o: [-3.4, -4.8, 15.4] },
      soft: { yaw: 26, twist: -10, w: [10.4, 4.4, 13], o: [-2.8, -4.6, 13.4] }
    },
    attack: { keys: [[0, 'stand0'], [0.15, 'windup'], [0.25, 'windup1'], [0.31, 'windup1'], [0.36, 'swing'], [0.405, 'point'], [0.46, 'point1'], [0.80, 'point1'], [1.04, 'stand0']],
      show: [0.08, 0.91], fast: [0.06, 0.48], marks: { shoot: 0.41 } },
    crit: { keys: [[0, 'stand0'], [0.20, 'raise'], [0.70, 'raise'], [0.80, 'windup1'], [0.84, 'windup1'], [0.90, 'swing'], [0.95, 'cast'], [1.01, 'cast1'], [1.52, 'cast1'], [1.80, 'stand0']],
      show: [0.11, 1.66], fast: [0.09, 1.03], marks: { charge: 0.20, shoot: 0.955 } },
    leap: { keys: [[0, 'stand0'], [0.14, 'crouch'], [0.19, 'crouch'], [0.29, 'rise'], [0.42, 'air0'], [0.47, 'air0'], [0.54, 'air1'], [0.70, 'air1'], [0.80, 'soft'], [0.98, 'soft'], [1.24, 'stand0']],
      show: [0.08, 1.10], fast: [0.06, 0.82], air: [0.23, 0.78, 15, 0.6], marks: { off: 0.23, shoot: 0.535, land: 0.78 } }
  };

  /* ===== 大剣 — 鍛冶の老人。両手。肩にかついで、体ごと振り下ろす =====
     クリティカルは、斬った勢いを止めずに体の横を1周させ、もう一度振り下ろす */
  by['鍛冶の老人'].battle = {
    type: 'greatsword', heavy: true,
    weapon: { two: 4, grip: [3, 24], rows: ['...V...', '..VVz..', '.VVvzz.'].concat(repeat('.VvzVz.', 18), ['.VvzVz.', 'GGGGggo', '...l...', '...l...', '...l...', '...l...', '...l...', '...l...', '..Ggo..']) },
    pose: {
      windup: { behind: true, w: [1.0, 0.4, 16.2], weapon: [-58], twist: -15 }, windup1: { behind: true, w: [-0.8, 0.2, 16.6], weapon: [-76], twist: -18 },
      swing: { w: [9.6, 0, 21.4], weapon: [34] }, hit: { w: [11.5, -1, 14.5], weapon: [98], twist: -8 }, thru: { w: [11, -1, 13], weapon: [111], twist: -8 },
      crouch: { behind: true, w: [-0.6, 0, 14], weapon: [-74] }, rise: { behind: true, w: [1.0, 0.4, 16.4], weapon: [-64] }, apex: { behind: true, w: [-0.4, 0.2, 17.4], weapon: [-72], twist: -16 },
      smash: { w: [11, -1, 12.6], weapon: [106], twist: -8 }, smash1: { w: [10.4, -1, 11.4], weapon: [112], twist: -8 },
      /* 1周の途中。角度は 111 → 190 → 270 と足していき、前へ戻る時は 360 を足した数になる。下を通る間は手前へ倒して短く見せる */
      round: { still: true, hip: [1.6, 12.6], lean: 6, head: [1, 0], feet: { near: [-5.4, 2, 1, 26, 48], far: [5.6, -1.5, 0, 0, 8] }, o: [2, 4, 16], w: [6.4, 1.6, 17], weapon: [186, 56], lid: 4 },
      back: { still: true, behind: true, hip: [-1.8, 12.0], lean: 1, twist: -16, feet: { near: [-5.4, 2, 0.4, 12, 52], far: [4.4, -1.5, 0, 0, 10] }, o: [4, 5.8, 17], w: [-0.6, 0.4, 16.8], weapon: [278], lid: 4 },
      last: { still: true, hip: [2.8, 9.8], lean: 28, twist: -8, head: [1, 0], feet: { near: [-6.8, 2, 1.8, 48, 42], far: [7.4, -1.5, 0, 0, 5] }, o: [-5.6, 5.2, 13.6], w: [11, -1, 12.2], weapon: [467], lid: 4 },
      last1: { still: true, hip: [3.0, 9.2], lean: 30, twist: -8, head: [1, 1], feet: { near: [-6.8, 2, 1.8, 50, 42], far: [7.4, -1.5, 0, 0, 5] }, o: [-6, 5, 13.4], w: [10.4, -1, 11], weapon: [473], lid: 4 }
    },
    right: {
      windup: { behind: false, w: [-4.2, 5.6, 18.4], weapon: [-44], twist: 10 }, windup1: { behind: false, w: [-5.6, 5.4, 18.4], weapon: [-66], twist: 14 },
      swing: { w: [6.6, 4.8, 21.4], weapon: [36] }, hit: { w: [11, 3, 14.5], weapon: [98] }, thru: { w: [10.6, 2.6, 13], weapon: [111] },
      crouch: { behind: false, w: [-3, 6, 14.6], weapon: [-70] }, rise: { behind: false, w: [-4, 5.8, 18.6], weapon: [-52] }, apex: { behind: false, w: [-5.4, 5.6, 19], weapon: [-66] },
      smash: { w: [10.6, 3, 12.6], weapon: [106] }, smash1: { w: [10, 2.6, 11.4], weapon: [112] },
      round: { yaw: 34, twist: 0, w: [4.6, 5.6, 16], o: [2, 3, 15] }, back: { behind: false, twist: 12, w: [-5.4, 5.4, 18.2], o: [2, 3, 16], weapon: [290] },
      last: { yaw: 16, twist: -18, w: [10.6, 3, 12.2], feet: { near: [7.2, 2, 0, 0, 12], far: [-5.0, -1.5, 1.8, 44, 8] } }, last1: { yaw: 14, twist: -22, w: [10, 2.6, 11], feet: { near: [7.2, 2, 0, 0, 12], far: [-5.0, -1.5, 1.8, 46, 8] } }
    },
    attack: { keys: [[0, 'stand0'], [0.20, 'windup'], [0.36, 'windup1'], [0.44, 'windup1'], [0.50, 'swing'], [0.55, 'hit'], [0.62, 'thru'], [0.96, 'thru'], [1.28, 'stand0']],
      show: [0.10, 1.11], fast: [0.08, 0.64], marks: { hit: 0.545 } },
    crit: { keys: [[0, 'stand0'], [0.22, 'windup'], [0.40, 'windup1'], [0.66, 'windup1'], [0.72, 'swing'], [0.77, 'hit'], [0.82, 'thru'], [0.92, 'round'], [1.04, 'back'], [1.14, 'back'], [1.25, 'last'], [1.32, 'last1'], [1.78, 'last1'], [2.12, 'stand0']],
      show: [0.10, 1.94], fast: [0.08, 1.34], marks: { charge: 0.38, cut: 0.765, smash: 1.24 } },
    leap: { keys: [[0, 'stand0'], [0.18, 'crouch'], [0.26, 'crouch'], [0.36, 'rise'], [0.54, 'apex'], [0.63, 'apex'], [0.70, 'smash'], [0.77, 'smash1'], [1.16, 'smash1'], [1.48, 'stand0']],
      show: [0.10, 1.31], fast: [0.08, 0.79], air: [0.31, 0.695, 17, 0.7], marks: { off: 0.31, hit: 0.695, land: 0.695 } }
  };

  /* ===== 槍 — 峠の槍使い。左手は先の側を軽く支え、右手で押し出して突く =====
     突く順番は、槍 → 体 → 足。突いた時は両手が近づく（右手が柄を前へ送る）
     クリティカルは、短く2度突いてから、大きく踏み込んで一番遠くまで突く */
  by['峠の槍使い'].battle = {
    type: 'spear', side: true,
    weapon: { two: -10, loose: true, grip: [1, 27], rows: ['.V.', '.V.', 'VVz', 'Vvz', 'Vvz', '.v.', 'DdD', '.d.'].concat(repeat('.l.', 23), ['.g.']) },
    pose: {
      pull:   { still: true, open: 36, hip: [-1.8, 12.2], lean: 5, twist: 12, fR: [-5.2, 1.8, 0, 0, 58], fL: [3.6, -1.6, 0, 0, 6], R: [-7.4, 3.0, 15.4], span: -10, weapon: [87], lid: 4 },
      pull1:  { still: true, open: 38, hip: [-2.6, 11.8], lean: 4, twist: 16, fR: [-5.2, 1.8, 0, 0, 58], fL: [3.6, -1.6, 0, 0, 6], R: [-9.0, 3.2, 15.0], span: -10, weapon: [87], lid: 4 },
      thrust: { still: true, open: 28, hip: [2.4, 11.2], lean: 15, twist: -26, head: [1, 0], fR: [-5.8, 1.8, 1.5, 38, 42], fL: [7, -1.6, 0, 0, 4], R: [6.0, 1.2, 16.6], span: -5, weapon: [91], lid: 4 },
      thrust1: { still: true, open: 27, hip: [2.8, 10.8], lean: 18, twist: -30, head: [1, 0], fR: [-5.8, 1.8, 1.6, 42, 42], fL: [7, -1.6, 0, 0, 4], R: [7.4, 1.0, 16.2], span: -4, weapon: [92], lid: 4 },
      home:   { still: true, open: 30, hip: [0.4, 12.4], lean: 5, twist: 4, fR: [-4.8, 1.8, 0.4, 12, 46], fL: [4.6, -1.6, 0, 0, 6], R: [-3.4, 3.0, 15.0], span: -9, weapon: [84], lid: 4 },
      deep:   { still: true, open: 40, hip: [-2.8, 10.0], lean: 6, twist: 16, head: [1, 1], fR: [-6.0, 1.8, 0.4, 12, 58], fL: [4.6, -1.6, 0, 0, 6], R: [-8.6, 3.2, 12.4], span: -10, weapon: [80], lid: 4 },
      deep1:  { still: true, open: 42, hip: [-3.3, 9.4], lean: 8, twist: 18, head: [1, 1], fR: [-6.0, 1.8, 0.4, 12, 58], fL: [4.6, -1.6, 0, 0, 6], R: [-9.4, 3.2, 11.8], span: -10, weapon: [80], lid: 4 },
      jab:    { open: 22, hip: [1.0, 10.8], lean: 12, twist: -4, head: [1, 0], fR: [-6.4, 1.8, 0.8, 22, 40], fL: [5.4, -1.6, 0, 0, 5], R: [2.6, 2.0, 15.0], span: -7, weapon: [86], lid: 4 },
      jab0:   { open: 32, hip: [-1.2, 10.8], lean: 7, twist: 8, head: [1, 0], fR: [-6.4, 1.8, 0.2, 6, 50], fL: [5.4, -1.6, 0, 0, 5], R: [-5.4, 3.0, 14.4], span: -10, weapon: [86], lid: 4 },
      lunge:  { still: true, open: 34, hip: [2.8, 9.6], lean: 25, twist: -32, head: [1, 0], fR: [-5.8, 1.8, 1.9, 54, 52], fL: [9, -1.6, 0, 0, 3], R: [10.4, 0.8, 15.4], span: -3, weapon: [90], lid: 4 },
      lunge1: { still: true, open: 34, hip: [3.0, 9.3], lean: 28, twist: -34, head: [1, 0], fR: [-5.8, 1.8, 2.0, 56, 52], fL: [9, -1.6, 0, 0, 3], R: [11.4, 0.6, 15.0], span: -3, weapon: [91], lid: 4 },
      squat:  { still: true, open: 34, hip: [-0.6, 9.6], lean: 18, twist: 8, head: [1, 1], fR: [-4.4, 1.8, 0, 0, 54], fL: [3.6, -1.6, 0, 0, 8], R: [-5.4, 3.0, 13.4], span: -9, weapon: [74], lid: 4 },
      up:     { open: 34, hip: [0.4, 13.6], lean: 0, twist: 10, head: [0, -1], fR: [-3.0, 1.8, 2.0, 56, 40], fL: [1.6, -1.6, 1.8, 50, 8], R: [-4.4, 3.4, 20.4], span: -8, weapon: [98], lid: 0 },
      high:   { open: 38, hip: [0.0, 13.2], lean: -3, twist: 12, fR: [-5.4, 1.8, 4.4, 58, 40], fL: [3.2, -1.6, 5.4, 18, 8], R: [-6.4, 3.4, 21.6], span: -8, weapon: [116], lid: 4 },
      stab:   { still: true, open: 24, hip: [2.4, 10.0], lean: 24, twist: -14, head: [1, 0], fR: [-6.2, 1.8, 1.7, 44, 30], fL: [6.8, -1.6, 0, 0, 4], R: [4.6, 1.4, 17.4], span: -5, weapon: [117], lid: 4 },
      stab1:  { still: true, open: 24, hip: [2.6, 9.2], lean: 28, twist: -16, head: [1, 1], fR: [-6.2, 1.8, 1.8, 48, 30], fL: [6.8, -1.6, 0, 0, 4], R: [5.2, 1.2, 15.6], span: -5, weapon: [115], lid: 4 }
    },
    attack: { keys: [[0, 'stand0'], [0.14, 'pull'], [0.26, 'pull1'], [0.31, 'pull1'], [0.37, 'thrust'], [0.42, 'thrust1'], [0.58, 'thrust1'], [0.70, 'home'], [0.92, 'stand0']],
      show: [0.07, 0.80], fast: [0.05, 0.44], marks: { hit: 0.365 } },
    crit: { keys: [[0, 'stand0'], [0.18, 'deep'], [0.52, 'deep1'], [0.58, 'jab'], [0.66, 'jab0'], [0.72, 'jab'], [0.86, 'deep1'], [0.94, 'deep1'], [1.00, 'lunge'], [1.06, 'lunge1'], [1.44, 'lunge1'], [1.60, 'home'], [1.82, 'stand0']],
      show: [0.09, 1.70], fast: [0.07, 1.08], marks: { charge: 0.18, cut: 0.575, cut2: 0.715, smash: 0.995 } },
    leap: { keys: [[0, 'stand0'], [0.14, 'squat'], [0.19, 'squat'], [0.28, 'up'], [0.44, 'high'], [0.53, 'high'], [0.60, 'stab'], [0.66, 'stab1'], [0.98, 'stab1'], [1.24, 'stand0']],
      show: [0.08, 1.10], fast: [0.06, 0.68], air: [0.23, 0.595, 17, 0.7], marks: { off: 0.23, hit: 0.595, land: 0.595 } }
  };

  /* ===== 弓 — 森の薬師。左手で弓を押し、右手で弦をあごの下まで引く =====
     放した瞬間に、右手は耳の後ろへ抜け、弓を持つ手は少しだけ前へ出る。形をそのまま残す */
  by['森の薬師'].battle = {
    type: 'bow', side: true, far: true, speed: 26,
    weapon: { hand: 'off', grip: [0, 0], rows: [], reach: 4, bow: { half: 12, arrow: 15, letters: 'GLlLllmmlllLlG' } },
    pose: {
      nock:  { still: true, open: 30, hip: [-0.2, 13.2], lean: 2, twist: 2, fR: [-3.6, 1.8, 0, 0, 60], fL: [3.4, -1.6, 0, 0, 14], L: [9.0, -0.8, 17.4], R: [5.4, 1.2, 17.0], pull: 0.05, weapon: [4], lid: 0 },
      mid:   { still: true, open: 44, hip: [-0.3, 13.1], lean: 3, twist: 6, fR: [-4.2, 1.8, 0, 0, 62], fL: [4.0, -1.6, 0, 0, 14], L: [11.6, -1.0, 19.6], R: [4.2, 1.6, 19.4], pull: 0.45, weapon: [0], lid: 4 },
      full:  { still: true, open: 50, hip: [-0.4, 13.0], lean: 2, twist: 10, fR: [-4.2, 1.8, 0, 0, 64], fL: [4.0, -1.6, 0, 0, 14], L: [11.8, -1.2, 19.4], R: [-1.6, 2.4, 19.4], pull: 1, weapon: [0], lid: 4 },
      loose: { still: true, open: 52, hip: [-0.8, 13.0], lean: 0, twist: 12, fR: [-4.2, 1.8, 0, 0, 64], fL: [4.0, -1.6, 0, 0, 14], L: [12.2, -1.4, 19.8], R: [-6.6, 4.2, 20.4], weapon: [-4], lid: 4 },
      rest:  { still: true, open: 40, hip: [-0.2, 13.2], lean: 4, twist: 6, fR: [-3.8, 1.8, 0, 0, 60], fL: [3.6, -1.6, 0, 0, 14], L: [10.8, -1.0, 16.8], R: [-4.4, 4.4, 15.6], weapon: [6], lid: 0 },
      /* クリティカル: 足を大きく開いて腰を落とし、長く狙う */
      wide0: { still: true, open: 40, hip: [-0.6, 11.0], lean: 4, twist: 6, fR: [-6.6, 1.8, 0, 0, 62], fL: [6.0, -1.6, 0, 0, 12], L: [10.8, -1.0, 17.2], R: [4.6, 1.4, 17.2], pull: 0.2, weapon: [0], lid: 4 },
      wide:  { still: true, open: 52, hip: [-1.4, 10.0], lean: 2, twist: 12, fR: [-7.2, 1.8, 0, 0, 64], fL: [6.4, -1.6, 0, 0, 12], L: [10.8, -1.2, 16.6], R: [-3.0, 2.6, 16.4], pull: 1.1, weapon: [-4], lid: 4 },
      wide1: { still: true, open: 53, hip: [-1.7, 9.8], lean: 1, twist: 13, fR: [-7.2, 1.8, 0, 0, 64], fL: [6.4, -1.6, 0, 0, 12], L: [10.6, -1.2, 16.6], R: [-3.6, 2.8, 16.4], pull: 1.2, weapon: [-4], lid: 4 },
      wideL: { still: true, open: 54, hip: [-2.4, 10.4], lean: -4, twist: 14, fR: [-7.2, 1.8, 0, 0, 64], fL: [6.4, -1.6, 0, 0, 12], L: [10.4, -1.4, 18.4], R: [-8.8, 4.0, 18.4], weapon: [-12], lid: 0 },
      /* ジャンプ攻撃: 頂点で引ききり、下へ向けて放つ */
      squat: { still: true, open: 32, hip: [-0.4, 9.8], lean: 16, twist: 2, head: [1, 1], fR: [-4.4, 1.8, 0, 0, 58], fL: [3.6, -1.6, 0, 0, 12], L: [7.6, -0.8, 13.0], R: [3.4, 1.4, 13.0], pull: 0.1, weapon: [8], lid: 4 },
      up:    { open: 40, hip: [0.2, 13.6], lean: 0, twist: 6, head: [0, -1], fR: [-3.0, 1.8, 2.0, 56, 50], fL: [1.4, -1.6, 1.8, 50, 10], L: [10.8, -1.0, 20.4], R: [4.2, 1.6, 20.6], pull: 0.4, weapon: [6], lid: 0 },
      high:  { open: 50, hip: [0.0, 13.2], lean: 4, twist: 10, fR: [-5.6, 1.8, 4.6, 58, 50], fL: [2.8, -1.6, 5.6, 20, 10], L: [11.6, -1.2, 16.4], R: [-1.0, 2.4, 20.0], pull: 1, weapon: [17], lid: 4 },
      highL: { open: 52, hip: [-0.4, 13.2], lean: 0, twist: 12, fR: [-6.0, 1.8, 4.2, 58, 50], fL: [3.2, -1.6, 5.0, 16, 10], L: [11.4, -1.4, 17.0], R: [-6.2, 4.2, 21.4], weapon: [14], lid: 4 },
      soft:  { still: true, open: 40, hip: [-0.2, 10.2], lean: 10, twist: 6, head: [1, 1], fR: [-4.4, 1.8, 0, 0, 58], fL: [4.0, -1.6, 0, 0, 12], L: [9.8, -1.0, 13.4], R: [-4.6, 4.2, 13.0], weapon: [10], lid: 0 }
    },
    attack: { keys: [[0, 'stand0'], [0.16, 'nock'], [0.22, 'nock'], [0.34, 'mid'], [0.50, 'full'], [0.62, 'full'], [0.665, 'loose'], [0.88, 'loose'], [1.00, 'rest'], [1.20, 'stand0']],
      show: [0.08, 1.09], arrow: [0.14, 0.62], fast: [0.06, 0.70], marks: { charge: 0.34, shoot: 0.62 } },
    crit: { keys: [[0, 'stand0'], [0.18, 'wide0'], [0.26, 'wide0'], [0.52, 'wide'], [0.96, 'wide1'], [1.005, 'wideL'], [1.38, 'wideL'], [1.54, 'rest'], [1.76, 'stand0']],
      show: [0.09, 1.65], arrow: [0.16, 0.96], fast: [0.07, 1.04], marks: { charge: 0.30, shoot: 0.96 } },
    leap: { keys: [[0, 'stand0'], [0.14, 'squat'], [0.20, 'squat'], [0.30, 'up'], [0.46, 'high'], [0.56, 'high'], [0.605, 'highL'], [0.72, 'highL'], [0.83, 'soft'], [1.00, 'soft'], [1.24, 'stand0']],
      show: [0.08, 1.12], arrow: [0.12, 0.56], fast: [0.06, 0.85], air: [0.24, 0.81, 17, 0.55], marks: { off: 0.24, shoot: 0.56, land: 0.81 } }
  };

  /* ===== 銃 — 港の銃士。床尾を右肩に当て、左手で下から支える =====
     銃身はあごのすぐ下を通す。目を隠さない。撃った後は速く跳ね上がり、ゆっくり戻る */
  by['港の銃士'].battle = {
    type: 'gun', side: true, far: true, speed: 60,
    weapon: { two: -7, loose: true, grip: [1, 18], rows: ['.VVz', '.VV.'].concat(repeat('.Vv.', 6), ['.Ggo'], repeat('.Vll', 7), ['GVll', 'GGgg', '.LlG', '.LlG', '.Lll', 'LLlm', 'Lllll', 'Llllm', 'mmmmm']) },
    pose: {
      ready: { still: true, open: 34, hip: [-0.4, 13.0], lean: 2, twist: 2, fR: [-3.8, 1.8, 0, 0, 58], fL: [3.4, -1.6, 0, 0, 10], R: [0.8, 3.0, 15.6], weapon: [62], lid: 0 },
      aim:   { still: true, open: 42, hip: [0.2, 12.4], lean: 6, twist: 4, head: [1, 1], fR: [-5.0, 1.8, 0, 0, 58], fL: [4.6, -1.6, 0, 0, 8], R: [2.4, 3.0, 18.4], weapon: [90], lid: 4 },
      recoil: { still: true, open: 44, hip: [-1.4, 12.2], lean: -2, twist: 8, fR: [-5.0, 1.8, 0, 0, 58], fL: [4.6, -1.6, 0.3, -8, 8], R: [-0.4, 3.2, 19.2], weapon: [74], lid: 2 },
      recoil1: { still: true, open: 43, hip: [-0.8, 12.3], lean: 2, twist: 6, fR: [-5.0, 1.8, 0, 0, 58], fL: [4.6, -1.6, 0, 0, 8], R: [0.8, 3.1, 18.8], weapon: [83], lid: 4 },
      /* クリティカル: 右ひざを落として長く狙う。撃つと大きくのけぞる */
      kneel: { still: true, open: 40, hip: [-1.0, 8.2], lean: 8, twist: 4, head: [1, 1], fR: [-6.4, 1.8, 1.9, 62, 30], fL: [4.6, -1.6, 0, 0, 8], R: [2.0, 3.0, 14.4], weapon: [90], lid: 4 },
      kneel1: { still: true, open: 41, hip: [-1.2, 8.0], lean: 9, twist: 5, head: [1, 1], fR: [-6.4, 1.8, 1.9, 62, 30], fL: [4.6, -1.6, 0, 0, 8], R: [2.0, 3.0, 14.2], weapon: [90], lid: 4 },
      blast: { still: true, open: 46, hip: [-2.8, 8.8], lean: -8, twist: 10, fR: [-6.4, 1.8, 1.9, 62, 30], fL: [4.6, -1.6, 0.6, -14, 8], R: [-3.4, 3.2, 17.0], weapon: [56], lid: 2 },
      blast1: { still: true, open: 44, hip: [-2.0, 8.6], lean: 0, twist: 8, fR: [-6.4, 1.8, 1.9, 62, 30], fL: [4.6, -1.6, 0, 0, 8], R: [-0.8, 3.1, 15.6], weapon: [76], lid: 4 },
      /* ジャンプ攻撃: 頂点から斜め下へ撃ち、反動で後ろへ流れる */
      squat: { still: true, open: 34, hip: [-0.4, 9.8], lean: 16, twist: 2, head: [1, 1], fR: [-4.4, 1.8, 0, 0, 58], fL: [3.6, -1.6, 0, 0, 10], R: [-0.6, 3.2, 12.6], weapon: [66], lid: 4 },
      up:    { open: 38, hip: [0.2, 13.6], lean: 0, twist: 4, head: [0, -1], fR: [-3.0, 1.8, 2.0, 56, 50], fL: [1.4, -1.6, 1.8, 50, 8], R: [0.8, 3.2, 18.8], weapon: [84], lid: 0 },
      high:  { open: 42, hip: [0.0, 13.2], lean: 8, twist: 4, head: [1, 1], fR: [-5.4, 1.8, 4.6, 58, 50], fL: [3.0, -1.6, 5.6, 20, 8], R: [2.0, 3.0, 18.4], weapon: [108], lid: 4 },
      highK: { open: 45, hip: [-1.2, 13.2], lean: -2, twist: 8, fR: [-5.0, 1.8, 4.2, 56, 50], fL: [4.6, -1.6, 6.2, 4, 8], R: [-0.8, 3.2, 20.0], weapon: [88], lid: 2 },
      soft:  { still: true, open: 38, hip: [-0.2, 10.2], lean: 10, twist: 4, head: [1, 1], fR: [-4.6, 1.8, 0, 0, 58], fL: [4.2, -1.6, 0, 0, 8], R: [0.4, 3.2, 14.2], weapon: [78], lid: 0 }
    },
    attack: { keys: [[0, 'stand0'], [0.15, 'ready'], [0.27, 'aim'], [0.48, 'aim'], [0.525, 'recoil'], [0.58, 'recoil'], [0.72, 'recoil1'], [0.86, 'aim'], [1.00, 'ready'], [1.20, 'stand0']],
      show: [0.08, 1.10], fast: [0.06, 0.62], marks: { shoot: 0.48 } },
    crit: { keys: [[0, 'stand0'], [0.14, 'ready'], [0.34, 'kneel'], [0.94, 'kneel1'], [0.985, 'blast'], [1.07, 'blast'], [1.34, 'blast1'], [1.56, 'ready'], [1.80, 'stand0']],
      show: [0.08, 1.68], fast: [0.06, 1.12], marks: { charge: 0.36, shoot: 0.94 } },
    leap: { keys: [[0, 'stand0'], [0.14, 'squat'], [0.20, 'squat'], [0.29, 'up'], [0.42, 'high'], [0.54, 'high'], [0.585, 'highK'], [0.68, 'highK'], [0.82, 'soft'], [0.99, 'soft'], [1.24, 'stand0']],
      show: [0.08, 1.12], fast: [0.06, 0.84], air: [0.24, 0.80, 16, 0.55], marks: { off: 0.24, shoot: 0.54, land: 0.80 } }
  };
})();
