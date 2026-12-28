/* 武器と、武器を使う2つの動き（attack 通常攻撃・crit クリティカル）。
   クリティカルは、通常攻撃と同じ1回の攻撃を、深く構えて強く打つだけ。回数を増やしたり、斬る向きを変えたりしない。
   待機・歩く・走る・パンチ・キックは全員共通の素手なので、ここには書かない（motion.js の FREE）。

   武器の絵 weapon
     rows   上向きに、刃（銃は引き金の側）を右にして書く。grip は右手が握る所 [左から, 上から]
     reach  握りから先までの長さ。書かなければ grip の2つ目
     two    両手持ち。右手から左手までの長さ。正なら柄の端の側（大剣）、負なら先の側（槍・銃）
     loose  左手は下から支えるだけ（槍・銃） / push 柄を前腕にそわせて押す（槍）。手首をまっすぐにしてよい / hand:'off' 武器の手の反対の手で持つ（弓） / bow 弓の形。half 半分の高さ、arrow 矢の長さ
   side:true は、左肩を前にした半身で使う武器。姿勢は R 右手・L 左手（two が 1 の間は、柄に付いて動く。two: 0 と書くと、柄から離れて L の所へ行く）・fR 右足・fL 左足で、[前, 本人の右, 高さ] と書く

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
    attack: { keys: [[0, 'stand0'], [0.13, 'raise'], [0.24, 'coil'], [0.31, 'coil1'], [0.355, 'drive'], [0.39, 'swing'], [0.42, 'hit'], [0.46, 'thru'], [0.52, 'over'], [0.64, 'rest'], [0.76, 'rest'], [0.92, 'lower'], [1.08, 'stand0']],
      show: [0.08, 0.98], marks: { hit: 0.415 } },
    crit: { keys: [[0, 'stand0'], [0.14, 'raise'], [0.32, 'deep'], [0.56, 'deep1'], [0.61, 'driveX'], [0.65, 'swingX'], [0.68, 'smash'], [0.725, 'thruX'], [0.80, 'overX'], [0.95, 'restX'], [1.14, 'restX'], [1.32, 'lower'], [1.50, 'stand0']],
      show: [0.08, 1.38], marks: { charge: 0.18, hit: 0.675 } }
  };

  /* ===== 杖 — 星読みの魔女。離れた相手へ向けて振る。殴らない =====
     振り終わりに杖の先が相手を指して止まる。その瞬間（shoot）に術が出る。出た後、杖は反動で少し跳ね上がり、また指し直す */
  by['星読みの魔女'].battle = {
    type: 'staff', far: true, speed: 15,
    weapon: { grip: [2, 15], rows: ['..G..', '.GGg.', 'GGVgo', '.Ggo.', '.g.o.', '..l..'].concat(repeat('..l..', 18)) },
    pose: {
      raise: { w: [-6.8, 5.0, 16.8], weapon: [-46] }, coil: { hip: [-2.4, 12.2], w: [-6.8, 4.4, 20.2], weapon: [-54] }, coil1: { hip: [-2.8, 11.9], w: [-7.4, 4.2, 20.2], weapon: [-64] },
      drive: { hip: [-0.4, 12.0], lean: 4, w: [-5.0, 5.0, 21.4], weapon: [-62], feet: { near: [4.4, 2, 1.6, -8, 20], far: [-5.0, -1.5, 0.4, 10, 12] } },
      swing: { hip: [1.4, 11.8], lean: 9, w: [5.6, 5.6, 21.6], weapon: [6], feet: { near: [6.0, 2, 0, 0, 15], far: [-5.0, -1.5, 1.0, 24, 10] } },
      point: { still: true, yaw: 22, hip: [2.0, 11.6], lean: 11, twist: -14, head: [1, 0], feet: { near: [6.0, 2, 0, 0, 15], far: [-5.0, -1.5, 1.1, 28, 10] }, o: [-3.4, -4.8, 13], w: [12.2, 4, 16.6], weapon: [72] },
      kick0: { still: true, yaw: 24, hip: [1.5, 11.8], lean: 7, twist: -10, head: [1, 0], feet: { near: [6.0, 2, 0, 0, 15], far: [-5.0, -1.5, 1.0, 26, 10] }, o: [-3.0, -4.8, 13.4], w: [11.0, 4.2, 18.2], weapon: [52] },
      aim0: { still: true, yaw: 23, hip: [1.9, 11.6], lean: 10, twist: -13, head: [1, 0], feet: { near: [6.0, 2, 0, 0, 15], far: [-5.0, -1.5, 1.0, 26, 10] }, o: [-3.4, -4.8, 13], w: [12.0, 4, 16.8], weapon: [68] },
      lower: { w: [5.8, 5.6, 14.0], weapon: [38] },
      /* クリティカル: 同じ振りを、深く引いて溜め、低く踏み込んで指す */
      deep: { hip: [-3.2, 11.0], w: [-7.8, 4.0, 19.2], weapon: [-70] }, deep1: { hip: [-3.6, 10.6], w: [-8.2, 3.9, 18.8], weapon: [-78] },
      driveX: { hip: [0, 11.0], lean: 8, w: [-5.4, 4.8, 20.8], weapon: [-76] }, swingX: { hip: [2.0, 10.8], lean: 14, w: [6.2, 5.6, 21.0], weapon: [4] },
      pointX: { still: true, yaw: 18, hip: [2.8, 10.2], lean: 18, twist: -18, head: [1, 0], feet: { near: [8.4, 2, 0, 0, 13], far: [-5.6, -1.5, 1.7, 42, 8] }, o: [-4.2, -4.8, 12.6], w: [13.2, 3.8, 15.0], weapon: [80] },
      kickX: { still: true, yaw: 22, hip: [1.8, 10.7], lean: 9, twist: -10, head: [1, 0], feet: { near: [8.4, 2, 0, 0, 13], far: [-5.6, -1.5, 1.4, 34, 9] }, o: [-3.0, -4.8, 13.4], w: [10.8, 4.2, 18.0], weapon: [44] },
      aimX: { still: true, yaw: 20, hip: [2.5, 10.3], lean: 15, twist: -16, head: [1, 0], feet: { near: [8.4, 2, 0, 0, 13], far: [-5.6, -1.5, 1.6, 40, 8] }, o: [-4.0, -4.8, 12.6], w: [12.8, 3.8, 15.4], weapon: [74] }
    },
    attack: { keys: [[0, 'stand0'], [0.14, 'raise'], [0.27, 'coil'], [0.35, 'coil1'], [0.40, 'drive'], [0.44, 'swing'], [0.485, 'point'], [0.55, 'kick0'], [0.67, 'aim0'], [0.86, 'aim0'], [1.02, 'lower'], [1.20, 'stand0']],
      show: [0.08, 1.09], marks: { shoot: 0.485 } },
    crit: { keys: [[0, 'stand0'], [0.15, 'raise'], [0.36, 'deep'], [0.64, 'deep1'], [0.70, 'driveX'], [0.745, 'swingX'], [0.79, 'pointX'], [0.86, 'kickX'], [1.02, 'aimX'], [1.28, 'aimX'], [1.46, 'lower'], [1.64, 'stand0']],
      show: [0.09, 1.52], marks: { charge: 0.20, shoot: 0.79 } }
  };

  /* ===== 大剣 — 鍛冶の老人。両手。肩の後ろへかつぎ、踏み込んで、地面まで叩き下ろす =====
     重い武器なので、引く・戻すをゆっくり、振るのだけ速く。地面に当たった剣先は、一度小さく跳ね返ってから止まる。戻す時は、腰から先に起きて剣が後から付いてくる
     クリティカルは、同じ振り下ろしを、長く溜めて、腰を深く落としながら打つ */
  by['鍛冶の老人'].battle = {
    type: 'greatsword', heavy: true,
    weapon: { two: 4, grip: [3, 24], rows: ['...V...', '..VVz..', '.VVvzz.'].concat(repeat('.VvzVz.', 18), ['.VvzVz.', 'GGGGggo', '...l...', '...l...', '...l...', '...l...', '...l...', '...l...', '..Ggo..']) },
    pose: {
      raise: { hip: [-1.4, 12.4], lean: 3, twist: 8, w: [-5.0, 5.6, 17.4], weapon: [-46] },
      coil:  { hip: [-2.8, 11.6], lean: -2, twist: 14, w: [-5.6, 5.4, 19.8], weapon: [-58] }, coil1: { hip: [-3.3, 11.1], lean: -5, twist: 17, w: [-6.2, 5.2, 19.6], weapon: [-72] },
      drive: { hip: [0.0, 11.6], lean: 6, twist: 10, w: [-4.0, 5.4, 21.6], weapon: [-76] },
      swing: { hip: [1.8, 11.2], lean: 14, w: [5.4, 5.0, 22.4], weapon: [12] },
      hit:   { hip: [2.6, 10.4], lean: 22, twist: -10, w: [11.2, 3.2, 14.6], weapon: [92] },
      thru:  { hip: [2.8, 9.6], lean: 29, twist: -12, w: [10.2, 2.8, 9.8], weapon: [115] },
      over:  { hip: [2.6, 9.9], lean: 26, twist: -11, w: [10.4, 2.8, 11.2], weapon: [106] },
      rest:  { hip: [2.7, 9.7], lean: 28, twist: -12, w: [10.2, 2.8, 10.0], weapon: [114] },
      lower: { hip: [0.6, 12.2], lean: 14, twist: -4, w: [7.4, 4.2, 11.4], weapon: [112] },
      deep:  { hip: [-3.6, 10.4], lean: -5, twist: 19, w: [-6.8, 5.0, 18.4], weapon: [-78] }, deep1: { hip: [-4.0, 9.9], lean: -7, twist: 21, w: [-7.2, 4.9, 18.0], weapon: [-88] },
      driveX: { hip: [0.4, 10.8], lean: 9, twist: 12, w: [-4.4, 5.2, 21.0], weapon: [-90] }, swingX: { hip: [2.4, 10.4], lean: 18, w: [5.6, 5.0, 21.8], weapon: [10] },
      smash: { hip: [3.0, 9.2], lean: 28, twist: -13, w: [11.4, 3.2, 12.4], weapon: [98] },
      thruX: { hip: [3.1, 8.2], lean: 36, twist: -15, w: [10.0, 2.8, 7.8], weapon: [115] },
      overX: { hip: [2.8, 8.7], lean: 32, twist: -14, w: [10.4, 2.8, 10.0], weapon: [102] },
      restX: { hip: [3.0, 8.4], lean: 34, twist: -15, w: [10.0, 2.8, 8.2], weapon: [114] }
    },
    attack: { keys: [[0, 'stand0'], [0.20, 'raise'], [0.36, 'coil'], [0.46, 'coil1'], [0.52, 'drive'], [0.565, 'swing'], [0.605, 'hit'], [0.65, 'thru'], [0.72, 'over'], [0.81, 'rest'], [1.02, 'rest'], [1.24, 'lower'], [1.46, 'stand0']],
      show: [0.11, 1.33], marks: { hit: 0.60 } },
    crit: { keys: [[0, 'stand0'], [0.22, 'raise'], [0.46, 'deep'], [0.78, 'deep1'], [0.85, 'driveX'], [0.90, 'swingX'], [0.94, 'smash'], [0.985, 'thruX'], [1.07, 'overX'], [1.17, 'restX'], [1.48, 'restX'], [1.72, 'lower'], [1.96, 'stand0']],
      show: [0.11, 1.82], marks: { charge: 0.24, hit: 0.935 } }
  };

  /* ===== 槍 — 峠の槍使い。手前の右手が柄の後ろを握って押し、奥の左手は柄をすべらせて支える =====
     突く順番は、奥の足を踏み出す → 腰と肩が回る → 右腕が伸びきる。槍は、いつもほとんど水平のまま、まっすぐ前後に動く（回さない。回すと、突きではなく払いに見える）
     伸びきる直前に左手を離し、右腕と槍を1本の線にして突く。左手が付いたままだと、右ひじが曲がったままで、腹の前で棒を押すように見える。左手は引き戻す時に握り直す。
     すぐに引き戻す。突いたまま止めると、刺さって抜けないように見える
     柄は、服や革に溶けない明るい色。穂先の根もとに赤い房
     クリティカルは、同じ突きを、低く長く溜め、大きく踏み込んで一番遠くまで突く */
  var L0 = [2.6, -1.6, 0, 0, 10], R0 = [-6.0, 1.8, 0, 0, 52];
  by['峠の槍使い'].battle = {
    type: 'spear', side: true,
    weapon: { two: -10, loose: true, push: true, grip: [1, 27], rows: ['.V.', '.V.', 'VVz', 'Vvz', 'Vvz', '.v.', 'GgG', 'aAa', '.a.'].concat(repeat('.d.', 13), ['.D.'], repeat('.d.', 9), ['.g.']) },
    pose: {
      ready:  { still: true, open: 34, hip: [-1.2, 12.8], lean: 4, twist: 4, fR: R0, fL: L0, R: [-3.6, 4.6, 14.6], span: -9, weapon: [80] },
      pull:   { still: true, open: 40, hip: [-2.8, 11.8], lean: 3, twist: 12, fR: R0, fL: [2.8, -1.6, 0.5, 10, 8], R: [-8.2, 4.4, 15.8], span: -11, weapon: [87] },
      pull1:  { still: true, open: 42, hip: [-3.3, 11.4], lean: 2, twist: 16, fR: R0, fL: [3.0, -1.6, 0.8, 14, 8], R: [-9.4, 4.2, 16.0], span: -11.5, weapon: [88] },
      drive:  { open: 34, hip: [0.4, 11.5], lean: 9, twist: 6, head: [1, 0], fR: [-6.0, 1.8, 0.5, 12, 46], fL: [6.6, -1.6, 1.6, -10, 5], R: [-6.0, 4.6, 16.6], span: -11, weapon: [89] },
      thrust: { still: true, open: 20, hip: [2.8, 10.8], lean: 17, twist: -28, head: [1, 0], fR: [-6.0, 1.8, 1.5, 38, 38], fL: [8.0, -1.6, 0, 0, 4], R: [14.4, 2.4, 17.0], two: 0, L: [1.4, -5.2, 14.4], span: -5, weapon: [90] },
      thrust1: { still: true, open: 18, hip: [3.1, 10.5], lean: 20, twist: -32, head: [1, 0], fR: [-6.0, 1.8, 1.7, 42, 36], fL: [8.0, -1.6, 0, 0, 4], R: [15.6, 2.2, 16.6], two: 0, L: [-1.0, -5.2, 13.8], span: -5, weapon: [90] },
      back:   { still: true, open: 28, hip: [1.0, 11.4], lean: 8, twist: -4, head: [1, 0], fR: [-6.0, 1.8, 0.8, 20, 44], fL: [8.0, -1.6, 0, 0, 5], R: [-2.0, 4.6, 16.2], span: -10, weapon: [88] },
      home:   { still: true, open: 32, hip: [-0.4, 12.6], lean: 5, twist: 2, fR: [-5.0, 1.8, 0, 0, 50], fL: [4.6, -1.6, 0, 0, 8], R: [-3.8, 4.8, 14.6], span: -9.5, weapon: [80] },
      deep:   { still: true, open: 42, hip: [-3.6, 10.2], lean: 6, twist: 16, head: [1, 1], fR: [-6.2, 1.8, 0, 0, 54], fL: [3.0, -1.6, 0.8, 14, 8], R: [-9.4, 4.2, 14.2], span: -11.5, weapon: [86] },
      deep1:  { still: true, open: 44, hip: [-4.1, 9.6], lean: 8, twist: 19, head: [1, 1], fR: [-6.2, 1.8, 0, 0, 54], fL: [3.2, -1.6, 1.0, 18, 8], R: [-10.4, 4.0, 13.8], span: -12, weapon: [87] },
      driveX: { open: 36, hip: [0.6, 10.2], lean: 14, twist: 8, head: [1, 0], fR: [-6.2, 1.8, 0.8, 18, 46], fL: [7.8, -1.6, 1.8, -10, 5], R: [-6.4, 4.6, 15.4], span: -11, weapon: [89] },
      lunge: { still: true, open: 18, hip: [3.0, 9.5], lean: 23, twist: -30, head: [1, 0], fR: [-6.2, 1.8, 1.9, 50, 40], fL: [9.6, -1.6, 0, 0, 3], R: [15.0, 2.2, 15.6], two: 0, L: [0.6, -5.2, 13.2], span: -5, weapon: [90] },
      lunge1: { still: true, open: 17, hip: [3.3, 9.2], lean: 27, twist: -34, head: [1, 0], fR: [-6.2, 1.8, 2.0, 54, 40], fL: [9.6, -1.6, 0, 0, 3], R: [15.6, 2.0, 15.0], two: 0, L: [-2.4, -5.0, 13.4], span: -5, weapon: [90] },
      backX:  { still: true, open: 26, hip: [1.4, 10.6], lean: 12, twist: -4, head: [1, 0], fR: [-6.2, 1.8, 1.0, 26, 44], fL: [9.6, -1.6, 0, 0, 4], R: [-1.6, 4.6, 15.2], span: -10, weapon: [88] }
    },
    attack: { keys: [[0, 'stand0'], [0.14, 'ready'], [0.27, 'pull'], [0.35, 'pull1'], [0.40, 'drive'], [0.445, 'thrust'], [0.49, 'thrust1'], [0.55, 'thrust1'], [0.70, 'back'], [0.80, 'back'], [0.96, 'home'], [1.12, 'stand0']],
      show: [0.08, 1.02], marks: { hit: 0.445 } },
    crit: { keys: [[0, 'stand0'], [0.15, 'ready'], [0.36, 'deep'], [0.64, 'deep1'], [0.70, 'driveX'], [0.745, 'lunge'], [0.79, 'lunge1'], [0.92, 'lunge1'], [1.12, 'backX'], [1.26, 'backX'], [1.46, 'home'], [1.64, 'stand0']],
      show: [0.08, 1.54], marks: { charge: 0.18, hit: 0.745 } }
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
