/* 姿勢の表と、動きの表。
   決めの姿勢だけを人が決め、その間は骨組みを動かして1コマずつ作る（絵を混ぜない）。

   動きは8つだけ。向きは左と右だけ。
     全員同じ・素手   stand 待機 / walk 歩く / run 走る / punch パンチ / kick キック（パンチとキックは作ってあるだけで、戦いでは使わない）/ hurt ひるみ（打たれた時。倒れる動きは無い）
     人ごと・武器     attack 通常攻撃 / crit クリティカル（通常攻撃と同じ1回の攻撃を、深く構えて強くした物）
   どの動きでも、体は宙に浮かない。走っている間も、いつも片方の足が地面に着いている。
   武器は攻撃の間だけ手にある。溜めの途中でぱっと出て、戻る途中でぱっと消える（出る1コマ目と消える最後の1コマだけ半分見せる）。

   姿勢の数字は「進む向き」で書く: [前, 手前, 高さ]。左を向く時も右を向く時も、前は進む方。
   **姿勢もコマも、右向きだけを作る。左向きは、できた右向きのコマに印を付けて返し、pose.js が鏡写しに描く**（できた絵をそのまま裏返す。髪だけは左向き用があればそれを使う）。
   素手の時は手を n（手前の手）と f（奥の手）で書く。武器の時は w（武器を持つ手前の手）と o（奥の手）で書く。
   弓・槍・銃は左肩を前にした半身で使う（battle.side が true）。手は R 右手と L 左手、数字は [前, 本人の右, 高さ]。 */
var Motion = (function () {
  'use strict';
  var B = Bone, YAW = 42;                                     // 普段の体の向き。前を向きつつ、胸を少し見せる

  /* ===== 姿勢の数字の意味 =====
     hip [前, 高さ] / lean 前傾 / twist 胸のひねり（正なら胸をこちらへ開く） / head 頭のずれ [前, 下] / yaw 体の向き / puff 息を吸った胸の高さ
     feet near,far [前, 手前, 足首を上げる高さ, かかとを上げる角度（負ならつま先が上）, つま先の向き]
     weapon [角度, 手前へ倒す角度] / slide 武器の手が、grip から先の側へずれて握っている長さ（斧。振りながら柄をすべり下りる） / roll 刃の回り / behind 武器が背中の後ろにある
     tilt 盾の傾き（度。正なら上が前へ倒れる） / still 止まっている姿勢（重心を調べる） */
  function stand(n, f) { return { near: [n, 2, 0.4, 10, 56], far: [f, -1.5, 0, 0, 12] }; }
  function step(n, f) { return { near: [n, 2, 1, 25, 50], far: [f, -1.5, 0, 0, 5] }; }

  /* ===== 1. 素手の共通の動き。全員同じ ===== */
  var FREE = {
    /* 待機。頭・胸・腰・両足の真ん中を、縦の1本の線にそろえる（前傾もずれも0）。足は肩幅に開いて、ひざを伸ばし、腕は力を抜いて体の両わきへ下ろす。動くのは息をする胸と、それに乗る頭と腕だけ。脚と腰は動かさない */
    stand0: { still: true, hip: [0, 13.75], lean: 0, feet: { near: [-3.6, 1.6, 0, 0, 50], far: [3.6, -1.4, 0, 0, 28] }, n: [-5.6, 4.6, 11.4], f: [6.4, -3.4, 12.0] },
    stand1: { still: true, hip: [0, 13.75], lean: 0, puff: 1.0, feet: { near: [-3.6, 1.6, 0, 0, 50], far: [3.6, -1.4, 0, 0, 28] }, n: [-5.8, 4.8, 12.2], f: [6.6, -3.6, 12.8] },
    /* パンチ: 後ろ足へ体重を乗せ、手前の拳を引く → 腰と肩を回し、体ごと1発だけ打ち抜く */
    load:   { still: true, hip: [-1.9, 12.0], lean: 7, twist: 14, head: [0, 1], feet: { near: [-4.4, 2, 0, 0, 58], far: [2.8, -1.5, 0, 0, 12] }, n: [-6.4, 5.6, 16.2], f: [6.4, -2.4, 17.4] },
    straight:  { still: true, yaw: 20, hip: [3.0, 11.2], lean: 20, twist: -22, head: [1, 0], feet: { near: [-5.8, 2, 1.9, 46, 24], far: [6.8, -1.5, 0, 0, 5] }, n: [15.6, 2, 17.6], f: [0.2, -5, 14.6] },
    straight1: { still: true, yaw: 18, hip: [3.4, 10.9], lean: 22, twist: -25, head: [1, 0], feet: { near: [-5.8, 2, 2, 48, 24], far: [6.8, -1.5, 0, 0, 5] }, n: [16.0, 1.4, 17.0], f: [-0.2, -5, 14.2] },
    draw:   { still: true, yaw: 32, hip: [1.4, 12.4], lean: 8, twist: -6, head: [1, 0], feet: { near: [-4.6, 2, 0.8, 20, 44], far: [4.4, -1.5, 0, 0, 10] }, n: [4.4, 5.4, 14.6], f: [4.4, -3.4, 13.4] },
    /* キック: ひざを胸の前へ畳んで上げてから、足の裏を前へ突き出す。戻す時も一度畳む。軸足は外を向く。
       腕: 奥の手はあごの下で守ったまま。蹴る側の腕だけ、ひじを曲げて腰の横へ引き、腰の回りと釣り合わせる（伸ばしきらない） */
    lift:   { yaw: 34, hip: [1.4, 13.0], lean: 4, twist: 8, head: [0, 0], feet: { near: [4.0, 2.4, 6.6, 20, 20], far: [2.2, -1.6, 0, 0, 28] }, n: [-3.6, 6.2, 15.6], f: [7.0, -2.6, 19.0] },
    kick:   { yaw: 26, hip: [2.4, 13.2], lean: -7, twist: 10, head: [0, 0], feet: { near: [12.2, 2.0, 11.4, -62, 12], far: [2.6, -1.6, 0.4, 10, 34] }, n: [-5.0, 6.4, 15.0], f: [6.6, -3.2, 19.4] },
    kick1:  { yaw: 25, hip: [2.8, 13.2], lean: -9, twist: 11, head: [0, 0], feet: { near: [12.6, 1.8, 12.0, -60, 12], far: [2.6, -1.6, 0.6, 14, 34] }, n: [-5.6, 6.4, 14.6], f: [6.4, -3.4, 19.4] },
    fold:   { yaw: 32, hip: [1.8, 12.9], lean: 3, twist: 8, head: [0, 0], feet: { near: [6.2, 2.4, 7.4, -12, 18], far: [2.2, -1.6, 0.2, 4, 30] }, n: [-4.0, 6.2, 15.2], f: [6.8, -2.8, 18.4] },
    /* ひるみ（打たれた時）。胸から後ろへ押され、頭と腕が遅れて付いてくる → 後ろ足で踏みとどまり、腰を落とす → 前へ戻る。
       足は手前の足だけを後ろへ引き、奥の足は動かさない。居場所も動かない。目は閉じない（まばたきの絵は無い） */
    flinch:  { yaw: 50, hip: [-2.6, 12.6], lean: -9.5, twist: 14, head: [-2.2, 0.6], feet: { near: [-4.6, 2, 0.6, 12, 56], far: [2.4, -1.6, 1.0, -18, 14] }, n: [1.4, 7.0, 14.0], f: [6.4, -4.4, 18.4] },
    flinch1: { yaw: 50, hip: [-3.6, 11.5], lean: -6, twist: 15, head: [1.6, 1.8], feet: { near: [-6.4, 2, 0, 0, 58], far: [2.4, -1.6, 0.5, -10, 14] }, n: [-0.6, 7.2, 13.2], f: [5.0, -4.2, 15.8] },
    brace:   { still: true, yaw: 44, hip: [-2.4, 11.7], lean: 15, twist: 6, head: [1.6, 1.4], feet: { near: [-6.4, 2, 0, 0, 58], far: [2.4, -1.6, 0, 0, 14] }, n: [-2.6, 6.6, 11.8], f: [6.0, -3.8, 12.6] }
  };

  /* ===== 2. 片手の武器を振る姿勢（剣・短剣の土台。人ごとの違いは、その人のファイルの battle.pose に書く） =====
     1回の振りは、いつも同じ順に進む:
       raise  奥の足を後ろへ引きながら、武器を上げる
       coil   奥の足に体重を乗せ、胸をこちらへ開いて、武器を背中の後ろまで引く（coil1 はもう少し引いて、一瞬止まる所）
       drive  手前の足を踏み出し、腰と胸が先に前へ出る。武器はまだ後ろに残る。ここで体が先に動くから、腕だけで振って見えない
       swing  体はほとんど止まり、武器だけが一番速く動く
       hit    腕が伸びきって当たる
       thru   敵の中を通り抜けて、下まで振り抜く → over 勢いで少し行き過ぎる → rest 少し戻って落ち着く
       lower  体を起こしながら、武器を下ろす
     足: 引く時に動くのは奥の足だけ、踏み込む時に動くのは手前の足だけ。もう片方は地面に着けたまま動かさない（両方動かすと、足がすべって見える） */
  var BACK = [-5.0, -1.5, 0, 0, 14];
  var ARMED = {
    raise: { still: true, hip: [-1.6, 12.8], lean: 3, twist: 8, feet: { near: [-0.6, 2, 0, 0, 44], far: BACK }, o: [6.6, -1.6, 15.6], w: [-6.6, 5.0, 18.2], weapon: [-40] },
    coil:  { still: true, hip: [-2.7, 11.9], lean: -1, twist: 16, feet: { near: [0.2, 2, 0.6, 14, 34], far: BACK }, o: [7.4, -1.4, 17.2], w: [-6.4, 4.6, 22.6], weapon: [-58] },
    coil1: { still: true, hip: [-3.1, 11.5], lean: -3, twist: 19, feet: { near: [0.4, 2, 0.8, 18, 32], far: BACK }, o: [7.6, -1.4, 17.4], w: [-7.2, 4.4, 22.6], weapon: [-70] },
    drive: { hip: [0.0, 11.7], lean: 8, twist: 10, head: [1, 0], feet: { near: [5.4, 2, 1.8, -10, 20], far: [-5.0, -1.5, 0.6, 14, 12] }, o: [6.4, -2.4, 16.4], w: [-4.6, 5.2, 23.4], weapon: [-74] },
    swing: { yaw: 34, hip: [1.7, 11.2], lean: 14, twist: -4, head: [1, 0], feet: { near: [7.6, 2, 0, 0, 15], far: [-5.0, -1.5, 1.2, 28, 10] }, o: [2.0, -4.2, 14.4], w: [6.6, 6.0, 22.0], weapon: [22] },
    hit:   { still: true, yaw: 22, hip: [2.4, 10.7], lean: 19, twist: -16, head: [1, 0], feet: { near: [7.6, 2, 0, 0, 14], far: [-5.0, -1.5, 1.5, 38, 8] }, o: [-2.4, -4.8, 13.4], w: [13.0, 4.2, 14.2], weapon: [97] },
    thru:  { still: true, yaw: 18, hip: [2.7, 10.2], lean: 24, twist: -22, head: [1, 0], feet: { near: [7.6, 2, 0, 0, 14], far: [-5.0, -1.5, 1.7, 42, 8] }, o: [-4.0, -5.0, 13.0], w: [12.2, 3.2, 9.4], weapon: [122] },
    over:  { still: true, yaw: 16, hip: [2.8, 9.9], lean: 27, twist: -26, head: [1, 1], feet: { near: [7.6, 2, 0, 0, 14], far: [-5.0, -1.5, 1.8, 44, 8] }, o: [-4.8, -5.0, 13.0], w: [10.6, 2.8, 8.0], weapon: [134] },
    rest:  { still: true, yaw: 20, hip: [2.4, 10.4], lean: 21, twist: -20, head: [1, 0], feet: { near: [7.6, 2, 0, 0, 14], far: [-5.0, -1.5, 1.4, 36, 9] }, o: [-3.4, -5.0, 12.8], w: [10.8, 3.4, 9.0], weapon: [126] },
    lower: { still: true, yaw: 34, hip: [0.4, 12.6], lean: 9, twist: -6, head: [1, 0], feet: { near: [3.4, 2, 0, 0, 30], far: [-3.4, -1.5, 0.4, 12, 14] }, o: [2.4, -4.4, 12.4], w: [6.4, 5.6, 10.2], weapon: [122] },
    /* クリティカル: 同じ斬り下ろしを、もっと低く深く引き、もっと低く踏み込んで打つ */
    deep:  { still: true, hip: [-3.4, 10.4], lean: -4, twist: 22, feet: { near: [0.6, 2, 0.8, 18, 32], far: [-5.6, -1.5, 0, 0, 14] }, o: [8.0, -1.4, 16.4], w: [-8.0, 4.0, 21.4], weapon: [-80] },
    deep1: { still: true, hip: [-3.8, 9.9], lean: -6, twist: 24, feet: { near: [0.8, 2, 0.9, 20, 32], far: [-5.6, -1.5, 0, 0, 14] }, o: [8.2, -1.4, 16.2], w: [-8.6, 3.8, 20.8], weapon: [-88] },
    driveX: { hip: [0.4, 10.6], lean: 12, twist: 12, head: [1, 0], feet: { near: [6.4, 2, 1.8, -10, 18], far: [-5.6, -1.5, 0.8, 18, 12] }, o: [7.0, -2.4, 15.4], w: [-5.0, 5.0, 22.8], weapon: [-90] },
    swingX: { yaw: 32, hip: [2.3, 10.2], lean: 19, twist: -6, head: [1, 0], feet: { near: [8.8, 2, 0, 0, 13], far: [-5.6, -1.5, 1.5, 36, 10] }, o: [1.6, -4.4, 13.6], w: [7.4, 6.0, 21.4], weapon: [20] },
    smash: { still: true, yaw: 18, hip: [3.0, 9.4], lean: 26, twist: -20, head: [1, 0], feet: { near: [8.8, 2, 0, 0, 12], far: [-5.6, -1.5, 1.9, 48, 8] }, o: [-3.4, -5.0, 12.6], w: [13.6, 3.8, 12.2], weapon: [104] },
    thruX: { still: true, yaw: 14, hip: [3.2, 8.7], lean: 32, twist: -26, head: [1, 1], feet: { near: [8.8, 2, 0, 0, 12], far: [-5.6, -1.5, 2.0, 52, 8] }, o: [-5.0, -5.0, 12.4], w: [12.4, 3.0, 8.0], weapon: [126] },
    overX: { still: true, yaw: 12, hip: [3.2, 8.4], lean: 35, twist: -30, head: [1, 1], feet: { near: [8.8, 2, 0, 0, 12], far: [-5.6, -1.5, 2.0, 54, 8] }, o: [-5.8, -5.0, 12.6], w: [10.6, 2.6, 6.8], weapon: [138] },
    restX: { still: true, yaw: 16, hip: [2.8, 9.0], lean: 28, twist: -24, head: [1, 1], feet: { near: [8.8, 2, 0, 0, 12], far: [-5.6, -1.5, 1.8, 46, 8] }, o: [-4.4, -5.0, 12.4], w: [10.8, 3.2, 7.6], weapon: [130] }
  };
  /* 表の姿勢を、画面の中の本当の位置に直す。姿勢は右向きだけを作る。左向きは、できたコマを get が鏡写しにする */
  function real(ch, name) { return tall(posed(ch, name), ch); }
  /* すらり頭身の人は、同じ姿勢の数字を、脚と腕の長さの割合で延ばして使う。乗り物の人は、握りと足置きの場所が決まっているので延ばさない */
  function tall(p, ch, step) {
    var s = ch.slim; if (!s || ch.ride) return p; step = step || s.lunge; var q = {}, k, S = B.LEN.spine, T = ch.body.len.spine, hx = p.hip[0] * step, hz = 2 + (13.75 - 2) * s.leg - (13.75 - p.hip[1]) * s.leg * s.dip; for (k in p) q[k] = p[k];
    function hand(v) { return [hx + (v[0] - p.hip[0]) * s.arm, v[1] * 1.04, hz + T + (v[2] - p.hip[1] - S) * s.arm]; } function foot(f) { return [f[0] * step, f[1], f[2] + Math.max(0, f[2] - 2.5) * (s.leg - 1), f[3], f[4]]; }
    q.hip = [hx, hz, p.hip[2] || 0]; q.R = hand(p.R); q.L = hand(p.L); q.fR = foot(p.fR); q.fL = foot(p.fL); if (p.span) q.span = p.span * s.arm; if (p.slide) q.slide = p.slide * s.arm; return q;
  }
  function posed(ch, name) {
    var p = {}, own = ch.battle || {}, k, tool = own.weapon || {}, free = !!FREE[name] || !!ch.ride || !own.weapon;      // 素手の動き、乗り物の人、武器を持たない人は、手を n と f で書く
    if (FREE[name] && !ch.ride && (own.pose || {})[name]) throw new Error('姿勢の名前「' + name + '」は、素手の動きで使っています。別の名前にしてください');
    if (!free && own.side) return half(own, name);
    (ch.ride ? [ch.ride.pose[name] || rock(ch, name)] : [free ? FREE[name] : ARMED[name], (own.pose || {})[name]]).forEach(function (a) { for (k in a || {}) p[k] = a[k]; });
    if (!p.feet) throw new Error(ch.name + ' の姿勢の表に「' + name + '」がありません');
    return { yaw: p.yaw === undefined ? ch.ride ? ch.ride.yaw : YAW : p.yaw, look: YAW, twist: p.twist || 0, lean: p.lean || 0, hip: [p.hip[0], p.hip[1], 0], head: (p.head || [0, 0]).slice(),
      R: (free ? p.n : p.w).slice(), L: (free ? p.f : p.o || [0, 0, 0]).slice(), fR: p.feet.near.slice(), fL: p.feet.far.slice(), weapon: free ? null : [p.weapon[0], p.weapon[1] || 0], roll: p.roll || 0,
      two: !free && tool.two ? 1 : 0, span: p.span || tool.two || 5, slide: p.slide || 0, pull: 0, tilt: p.tilt || 0, puff: p.puff || 0, still: p.still, behind: !!p.behind, hold: tool.hand, loose: tool.loose, bike: p.bike || [0, 0] };
  }
  /* 乗り物の人のひるみ。両手と両足は離さず、上体だけが後ろへ揺れて、車体が沈む */
  function rock(ch, name) {
    var k = { flinch: [-0.7, -13, -0.8, 1.6], flinch1: [-0.9, -8, 0.2, 2.6], brace: [0.2, 6, 1.0, 1.0] }[name], s = ch.ride.pose.stand0; if (!k) return null;
    return { hip: [s.hip[0] + k[0], s.hip[1] - 0.3], lean: s.lean + k[1], head: [s.head[0] + k[2], 0.4], feet: s.feet, n: s.n, f: s.f, bike: [k[3], 0] };
  }
  /* 半身で使う武器の姿勢。open 腰を右（手前）へ開く角度、twist そこからの胸のひねり */
  function half(own, name) {
    var p = own.pose[name], tool = own.weapon; if (!p || !p.fR) throw new Error('姿勢の表に「' + name + '」がありません');
    return { yaw: p.open, look: YAW, twist: p.twist || 0, lean: p.lean || 0, hip: [p.hip[0], p.hip[1], 0], head: (p.head || [0, 0]).slice(),
      R: p.R.slice(), L: (p.L || p.R).slice(), fR: p.fR.slice(), fL: p.fL.slice(), weapon: [p.weapon[0], p.weapon[1] || 0], roll: p.roll || 0,
      two: tool.two ? p.two === undefined ? 1 : p.two : 0, span: p.span || tool.two || 5, pull: p.pull || 0, puff: 0, still: p.still, behind: false, hold: tool.hand, loose: tool.loose, push: tool.push };
  }
  /* ===== 歩きと走り =====
     足が地面に着いている間は、体の進む速さと同じ速さで後ろへ送る。だから足がすべらない。
     down を 0.5 より小さくすると、両足が浮く瞬間ができて、跳ねて進んで見える。走りでも 0.5 より小さくしない。
     time 1周の秒 / down 着いている割合 / ahead,behind 着く所と離れる所 / hip 腰の高さと上下 */
  var GAIT = {
    walk: { time: 0.60, down: 0.60, ahead: 6.5, behind: 6.5, hip: 13.1, bob: 0.65, low: 0.07, lean: 4, arm: 4.3, twist: 6, yaw: 36, head: [0, 0] },
    run:  { time: 0.34, down: 0.50, ahead: 6.6, behind: 7.0, hip: 12.6, bob: 0.9, low: 0.10, lean: 17, arm: 5.0, twist: 11, yaw: 28, head: [1, 0.4] }
  };
  function speed(kind, ch) { var g = GAIT[kind]; if (ch && ch.ride) return ch.ride.marks[kind] * Pose.WHEEL.step / g.time / 16; return (g.ahead + g.behind) / (g.down * g.time) / 16 * (ch && ch.slim ? ch.slim.step : 1); }     // 1秒に進む距離（舞台の単位）
  function rad(a) { return a * Math.PI / 180; }
  /* 浮いている足の、高さとつま先の角度。[割合, 値, 傾き] の並びを、なめらかな曲線で結ぶ。始めの値は、着いている間の終わりの値と同じにする */
  var SWING = {
    walkLift: [[0, 1.54, 3], [0.3, 2.3, 0], [0.7, 1.1, -3.4], [1, 0, -2]], walkPitch: [[0, 40, 60], [0.22, 47, 0], [0.75, -6, -70], [1, -15, 0]],
    runLift: [[0, 2.04, 15], [0.32, 5.1, 0], [0.60, 4.0, -7], [0.84, 1.8, -11], [1, 0, -6]], runPitch: [[0, 58, 90], [0.28, 80, 0], [0.60, 34, -170], [0.86, -8, -40], [1, -8, 0]]
  };
  function along(q, k) {
    var i = 1; while (i < q.length - 1 && k > q[i][0]) i++; var a = q[i - 1], b = q[i], h = b[0] - a[0], u = (k - a[0]) / h, v = u * u, w = v * u;
    return (2 * w - 3 * v + 1) * a[1] + (w - 2 * v + u) * h * a[2] + (3 * v - 2 * w) * b[1] + (w - v) * h * b[2];
  }
  function footAt(kind, ph) {
    var g = GAIT[kind], run = kind === 'run', k, x, lift, pitch;
    ph -= Math.floor(ph);
    if (ph < g.down) {
      k = ph / g.down; x = g.ahead - (g.ahead + g.behind) * k;
      pitch = k < 0.16 ? (run ? -8 : -15) * (1 - k / 0.16) : k > (run ? 0.36 : 0.5) ? Math.pow(run ? (k - 0.36) / 0.64 : (k - 0.5) / 0.5, 1.5) * (run ? 58 : 40) : 0;
      return [x, pitch > 0 ? Math.sin(rad(pitch)) * 2.4 : 0, pitch];
    }
    /* 足が浮いている間。地面を離れる瞬間と着く瞬間の速さを、着いている間の速さにそろえる。急に止まったり動き出したりすると、ひざがカクッと跳ねて見える */
    k = (ph - g.down) / (1 - g.down); var u = k * k, w = u * k, v = -(g.ahead + g.behind) / g.down * (1 - g.down);
    x = (2 * w - 3 * u + 1) * -g.behind + (w - 2 * u + k) * v * (run ? 0.7 : 0.5) + (3 * u - 2 * w) * g.ahead + (w - u) * v * (run ? 1 : 0.8);
    return [x, along(run ? SWING.runLift : SWING.walkLift, k), along(run ? SWING.runPitch : SWING.walkPitch, k)];
  }
  /* ===== 乗り物 =====
     ch.ride がある人は、いつも乗ったまま。姿勢の表は、その人の ride.pose と ride.right だけを使う。
     数字は「水平に置いたバイク」の上の位置で書き、間のコマを作った後で、バイクの傾きに合わせて体ごと回す。
     bike [沈み, 前輪を上げる角度]。回る中心は後ろの車輪の軸。角度が負なら前のめりで、前輪を地面に残して後輪が浮く */
  function mount(p, d) {
    var W = Pose.WHEEL, b = p.bike || [0, 0], a = rad(b[1]), c = Math.cos(a), s = Math.sin(a), q = {}, k; for (k in p) q[k] = p[k];
    function at(x, z) { x = x * d - W.rear; z -= b[0] + W.r; return [(W.rear + x * c - z * s) * d, W.r + x * s + z * c + W.tip(b[1])]; }
    function hand(v) { var o = at(v[0], v[2]); return [o[0], v[1], o[1]]; }
    function foot(f) { var o = at(f[0], f[2] + B.LEN.ankle); return [o[0], f[1], o[1] - B.LEN.ankle, f[3] - b[1], f[4]]; }
    var h = at(p.hip[0], p.hip[1]); q.hip = [h[0], h[1], p.hip[2]]; q.lean = p.lean - b[1]; q.R = hand(p.R); q.L = hand(p.L); q.fR = foot(p.fR); q.fL = foot(p.fL); return q;
  }
  /* 進んでいる間は、同じ姿勢のまま、道の凹凸で細かく沈む */
  function cruise(ch, kind, ph, d) {
    var p = real(ch, kind, d), w = Math.sin(4 * Math.PI * ph), v = Math.sin(4 * Math.PI * ph - 0.9), run = kind === 'run';
    p.bike = [p.bike[0] + (run ? 0.6 : 0.5) * w, p.bike[1]]; p.hip = [p.hip[0], p.hip[1] + (run ? 0.5 : 0.35) * v, 0]; p.still = false; return p;
  }
  /* 車輪の回り。目印の間を1と数える。繰り返しとつなぎの境目で、目印がずれないようにそろえる */
  function spinOf(ch, name) {
    var M = ch.ride.marks, m = name.split('>'), T = m[1] ? /run/.test(name) ? 0.12 : 0.18 : 1;
    if (M[name]) return function (t) { return t / GAIT[name].time * M[name]; };
    if (!m[1]) return null;                                    // その場で行う攻撃では、車輪は進まない
    function mark(n) { var q = /^(walk|run)(\d)$/.exec(n); return q ? [q[2] / 8 * M[q[1]], M[q[1]] / GAIT[q[1]].time] : [0, 0]; }
    var a = mark(m[0]), b = mark(m[1]), go = (a[1] + b[1]) / 2 * T, end = b[0] + Math.max(Math.ceil(a[0] - b[0]), Math.round(a[0] + go - b[0]));
    return function (t) { var u = Math.min(1, t / T), e = !a[1] ? u * u : !b[1] ? 1 - (1 - u) * (1 - u) : u; return a[0] + (end - a[0]) * e; };
  }

  /* ph は1周のどこか（0〜1）。0 で本人の右足が、0.5 で左足が着く */
  function gait(ch, kind, ph, d) {
    if (ch.ride) return cruise(ch, kind, ph, d);
    var g = GAIT[kind], run = kind === 'run', yaw = d > 0 ? g.yaw : 180 - g.yaw, F = B.frame(yaw, 0), sh = (ch.body || {}).shoulder || B.LEN.shoulder, c = Math.cos(2 * Math.PI * ph), X = [d, 0, 0];
    /* 足は進む向きへ、手は肩幅の線の上を、体の外側にそって振る */
    function at(f, out, z, side) { return B.add(B.add([0, 0, z], X, f), F.r, out * side); }
    function foot(q, side) { var a = footAt(kind, q), v = at(a[0], B.LEN.hip * (run ? 0.7 : 0.9), 0, side); return [v[0], v[1], a[1], a[2], d > 0 ? 14 : 166]; }
    var hip = g.hip - g.bob * Math.cos(4 * Math.PI * (ph - g.low)), low = hip + B.LEN.spine - 9.6;
    /* 腕は同じ側の脚と逆に振る。歩く時は振り子、走る時はひじを曲げたまま。前では拳が胸の高さへ上がり、後ろでは腰の横に来る */
    function hand(s, side) {
      if (!run) return at(0.2 + s * g.arm, sh + 1.0 - Math.max(0, s) * 1.2, low - 0.7 + Math.abs(s) * 0.7 + Math.max(0, s) * 0.8, side);
      return at(1.9 + s * g.arm, sh + 0.9 - Math.max(0, s) * 2.6, low + 3.7 + s * 3.4 + Math.max(0, s) * 1.6, side);
    }
    return tall({ yaw: yaw, look: d > 0 ? YAW : 180 - YAW, twist: g.twist * c, lean: g.lean, hip: [0, hip, 0], head: [g.head[0] * d, g.head[1]],
      fR: foot(ph, 1), fL: foot(ph + 0.5, -1), R: hand(-c, 1), L: hand(c, -1), roll: 0, two: 0, puff: 0 }, ch, (ch.slim || {}).step);
  }
  /* ===== 姿勢の間を埋める ===== */
  var GROUP = [];                                             // 数字の並び。[項目, 何番目]
  [['yaw'], ['look'], ['twist'], ['lean'], ['hip', 3], ['head', 2], ['R', 3], ['L', 3], ['fR', 5], ['fL', 5], ['weapon', 2], ['roll'], ['two'], ['span'], ['slide'], ['pull'], ['puff'], ['tilt'], ['bike', 2]].forEach(function (g) {
    if (!g[1]) GROUP.push([g[0], -1]); else for (var i = 0; i < g[1]; i++) GROUP.push([g[0], i]);
  });
  var WEAPON = GROUP.findIndex(function (g) { return g[0] === 'weapon'; });
  function pack(p) { return GROUP.map(function (g) { var v = p[g[0]]; return g[1] < 0 ? v || 0 : v ? v[g[1]] || 0 : 0; }); }
  function unpack(a, like) {
    var p = { hold: like.hold, loose: like.loose, push: like.push, still: like.still, main: like.main };
    GROUP.forEach(function (g, i) { if (g[1] < 0) p[g[0]] = a[i]; else (p[g[0]] = p[g[0]] || [])[g[1]] = a[i]; });
    return p;
  }
  /* 行き過ぎないなめらかな曲線の傾き。折り返しでは自然に止まり、通り道は弧になる */
  function slopes(T, V, loop, dur) {
    var n = T.length, S = [], m = [], i;
    function at(i) { if (!loop) return [T[i], V[i]]; var k = Math.floor(i / n); return [T[i - k * n] + k * dur, V[i - k * n]]; }
    for (i = 0; i < n; i++) {
      if (!loop && (i === 0 || i === n - 1)) { m.push(0); continue; }
      var a = at(i - 1), b = at(i), c = at(i + 1), h0 = b[0] - a[0], h1 = c[0] - b[0], d0 = (b[1] - a[1]) / h0, d1 = (c[1] - b[1]) / h1;
      m.push(d0 * d1 <= 0 ? 0 : (2 * h1 + h0 + h1 + 2 * h0) / ((2 * h1 + h0) / d0 + (h1 + 2 * h0) / d1));
    }
    return m;
  }
  function curve(def) {
    var T = def.keys.map(function (k) { return k[0]; }), P = def.keys.map(function (k) { return pack(k[1]); }), n = T.length;
    var M = GROUP.map(function (g, i) { return slopes(T, P.map(function (p) { return p[i]; }), def.loop, def.dur); });
    function seg(t) { var i = 0; while (i < n - 1 && t >= T[i + 1]) i++; return i; }
    function one(i, t) {
      if (def.loop) t = ((t % def.dur) + def.dur) % def.dur; else t = Math.max(0, Math.min(T[n - 1], t));
      var a = seg(t), b = a + 1, end = T[b], vb;
      if (b >= n) { if (!def.loop) return P[n - 1][i]; b = 0; end = def.dur; }
      vb = P[b][i]; var h = end - T[a], u = (t - T[a]) / h, v = u * u, w = v * u;
      return (2 * w - 3 * v + 1) * P[a][i] + (w - 2 * v + u) * h * M[i][a] + (3 * v - 2 * w) * vb + (w - v) * h * M[i][b];
    }
    /* 腰 → 胸 → 腕 → 武器の順に、少しずつ遅らせる */
    var LAG = { hip: -0.022, lean: -0.014, twist: -0.012, weapon: 0.014, L: 0.012, R: 0, head: 0.008 };
    if (def.keys[0][1].main === 'L') { LAG.R = 0.012; LAG.L = 0; }                     // 遅れるのは、武器の手ではない方の手
    function rise(f) { return f[2] - (f[3] > 0 ? Math.sin(rad(f[3])) * 2.4 : 0); }
    function pose(t) {
      var a = GROUP.map(function (g, i) { return one(i, t - (def.lag ? (LAG[g[0]] || 0) * def.lag : 0)); });
      var i = seg(def.loop ? t % def.dur : t), like = def.keys[i][1], next = def.keys[i + 1], p = unpack(a, like);
      p.still = like.still && (!next || next[1].still);
      p.behind = (next && t > (T[i] * 0.35 + next[0] * 0.65) ? next[1] : like).behind;      // 背中の後ろから手前へ移る瞬間
      /* 置き直す足は、地面を引きずらずに持ち上げる */
      function gap(f) { return Math.hypot(next[1][f][0] - like[f][0], next[1][f][1] - like[f][1]); }
      if (next && !def.free) ['fR', 'fL'].forEach(function (f, n) {
        var far = gap(f), other = gap(n ? 'fR' : 'fL'); if (far < 1 || far < other || far === other && n) return;      // 両足は同時に浮かせない
        var u = (t - T[i]) / (next[0] - T[i]); p[f][2] += Math.min(2, far * 0.3) * Math.sin(Math.PI * Math.max(0, Math.min(1, u)));
      });
      if (def.show) p.ghost = p.weapon;
      if (def.lag && !def.ride) { var b2 = GROUP.map(function (g, i) { return one(i, t + 1 / 60 - (LAG[g[0]] || 0) * def.lag); }), q2 = unpack(b2, like), fast = Math.abs(q2.weapon[0] - a[WEAPON]) > 6 || ['R', 'L'].some(function (n) { return Math.hypot(q2[n][0] - p[n][0], q2[n][2] - p[n][2]) > 1.2; }); p.fast = fast; }
      if (!def.show || t < def.show[0] || t >= def.show[1]) { p.weapon = null; if (!def.show) p.two = 0; }          // 武器は、出てから消えるまでの間だけ
      if (def.arrow && t >= def.arrow[1]) p.pull = 0;                                                  // 放した瞬間に、弦はまっすぐ戻る
      /* 武器を振る間に両足が浮いたら、低い方の足を地面へ下ろす。宙に浮くコマは作らない */
      if (def.show && !def.ride) { var up = Math.min(rise(p.fR), rise(p.fL)); if (up > 0) { p.fR[2] -= up; p.fL[2] -= up; } }
      return p;
    }
    return pose;
  }

  /* 素手の姿勢には武器の角度が無いので、入れておく。弓・槍・銃は、一番近い武器の姿勢の角度。
     片手の武器は、下ろした手で前へ水平・後ろへ水平・一番近い姿勢の角度の3つを pickStart で試し、手とひじが一番なめらかに動く物を選ぶ */
  function lend(keys, tool) {
    return keys.map(function (k, i) {
      if (k[1].weapon) return k;
      for (var n = 1; n < keys.length; n++) {
        var w = [keys[i - n], keys[i + n]].filter(function (q) { return q && q[1].weapon; })[0], p = {}, m; if (!w) continue;
        for (m in k[1]) p[m] = k[1][m];
        ['weapon', 'roll', 'span', 'slide', 'behind'].forEach(function (n) { p[n] = w[1][n]; }); if (!tool.loose && tool.hand !== 'off') p.lent = [84, -84, w[1].weapon[0]]; return [k[0], p];
      }
      return k;
    });
  }

  /* 武器を地面にめり込ませない。武器の絵の一番低いドットが、地面の行より下へ行く時は、行かない所まで、武器を水平の方へ寝かせる。
     振り下ろした武器は、地面のすぐ上で止まって見える。手の高さと武器の長さから毎コマ計算するので、姿勢の数字を1つずつ合わせなくてよい */
  var FLOOR = 1.6;                                            // 手の高さから引く余裕（ドット）。武器の一番下が、足の裏の行の1つ上までに収まる
  function rim(w) { return w.rim || (w.rim = w.rows.map(function (r, v) { var a = r.search(/[^.]/), b = r.length - 1; while (b > 0 && r[b] === '.') b--; return a < 0 ? null : [a - w.grip[0], b - w.grip[0], v - w.grip[1]]; }).filter(Boolean)); }
  function above(ch, p) {
    var w = ch.battle && ch.battle.weapon, W = p.weapon || p.ghost; if (!w || !w.rows || !W || p.hold === 'off') return p;
    var R = rim(w), z = p[p.main === 'L' ? 'L' : 'R'][2], e = Math.cos(rad(p.roll || 0)), wide = (e < 0 ? -1 : 1) * Math.max(0.36, Math.abs(e)), tilt = Math.max(0.3, Math.cos(rad(W[1] || 0)));
    function deep(a) { var s = Math.sin(rad(a)), c = Math.cos(rad(a)) * tilt, m = -99; R.forEach(function (q) { m = Math.max(m, Math.max(q[0] * wide * s, q[1] * wide * s) + (q[2] + (p.slide || 0)) * c); }); return m - (z - FLOOR); }
    var a = W[0], turn = Math.round(a / 180) * 180, flat = a >= turn ? turn + 90 : turn - 90, lo = 0, hi = 1; if (deep(a) <= 0 || deep(flat) >= deep(a)) return p;
    for (var i = 0; i < 12; i++) { var m = (lo + hi) / 2; if (deep(a + (flat - a) * m) > 0) lo = m; else hi = m; }
    var q = {}, k, n = [a + (flat - a) * hi, W[1] || 0]; for (k in p) q[k] = p[k]; if (p.weapon) q.weapon = n; if (p.ghost) q.ghost = n; return q;
  }

  /* 間のコマで関節に無理が出たら、手の位置と武器の角度を、直前のコマに近い所で少しだけずらす */
  function armCost(K) { var c = 0; [K.armR, K.armL].forEach(function (a) { a.faults.forEach(function (f) { c += 6 + f[1]; }); if (a.jump) c += 1 + a.jump * 3; }); return c; }
  /* 前後5コマずつの重みを付けた平均。大きく逃げる所の前から少しずつ動き出し、後で少しずつ戻る */
  function smooth(list) {
    return list.map(function (_, i) { var o = [0, 0, 0, 0, 0, 0, 0], sum = 0; for (var j = -5; j <= 5; j++) { var q = list[Math.max(0, Math.min(list.length - 1, i + j))], w = Math.exp(-j * j / 9); sum += w; for (var n = 0; n < 7; n++) o[n] += q[n] * w; } return o.map(function (v) { return v / sum; }); });
  }
  /* keep なら、off の分だけ手を動かした所から始める（ならした道筋にそう） */
  function settle(p, body, prev, off, keep) { var g = search(p, body, prev, off, keep), r; do r = g.next(); while (!r.done); return r.value; }
  function* search(p, body, prev, off, keep) {
    function put(o) { var q = {}, k; for (k in p) q[k] = p[k]; q.R = [p.R[0] + o[0], p.R[1] + o[1], p.R[2] + o[2]]; q.L = [p.L[0] + o[4], p.L[1] + o[5], p.L[2] + o[6]]; if (p.weapon) q.weapon = [p.weapon[0] + o[3] * 6, p.weapon[1]]; if (p.ghost) q.ghost = [p.ghost[0] + o[3] * 6, p.ghost[1]]; return q; }
    var base = B.solve(p, body, prev);
    function cost(o) { var K = B.arms(put(o), { hip: base.hip, chest: base.chest, head: base.head, pelvisFrame: base.pelvisFrame, chestFrame: base.chestFrame, legR: base.legR, legL: base.legL }, body, prev), s = 0; o.forEach(function (v, i) { s += v * v * 0.25 + Math.abs(v - off[i]) * 0.5; }); return { o: o, K: K, bad: armCost(K), c: armCost(K) + s }; }
    if (keep) { var near = cost(off); if (!near.bad) return { p: put(off), K: B.judge(put(off), near.K), off: off }; }
    if (!keep && !armCost(base)) return { p: p, K: base, off: [0, 0, 0, 0, 0, 0, 0] };
    var best = cost([0, 0, 0, 0, 0, 0, 0]);
    var from = cost(off); if (from.c < best.c) best = from;
    function climb(b) {
      [2, 1, 0.5].forEach(function (st) {
        for (var turn = 0, moved = true; moved && turn < 8; turn++) {
          moved = false;
          for (var i = 0; i < 7; i++) [-st, st].forEach(function (s) { var o = b.o.slice(); o[i] += s; var q = cost(o); if (q.c < b.c - 0.01) { b = q; moved = true; } });
        }
      });
      return b;
    }
    best = climb(best);
    /* まだ無理が残るなら、出発点を変えて探し直す */
    for (var i = 0; best.bad && i < 9; i++) { yield; var b = climb(cost([0, (i % 3 - 1) * 2, (Math.floor(i / 3) - 1) * 2, i % 2 ? -3 : 3, 0, 0, 0])); if (b.c < best.c) best = b; }
    var q = put(best.o); return { p: q, K: B.judge(q, best.K), off: best.o };
  }

  /* 決めの姿勢は、間を埋める前に、無理が0になる一番近い形へ寄せておく。
     出発点をいくつか変えて試し、表の数字に最も近い物を選ぶ */
  var keyed = {};
  function pose(ch, name, d) { var g = seek(ch, name, d), r; do r = g.next(); while (!r.done); return r.value; }
  /* 攻撃の決めの姿勢を、休みながら先に決めておく。途中で人を替えた時に、画面が止まらないようにする */
  function* warm(ch, name, d) { var q = !ch.monster && (ch.battle || {})[name]; if (q && q.keys) for (var i = 0; i < q.keys.length; i++) yield* seek(ch, q.keys[i][1], d); }
  function* seek(ch, name, d) {
    var s = keyed[ch.name] = keyed[ch.name] || {}, k = name + d; if (s[k]) return s[k];
    var p = real(ch, name, d), K = B.solve(p, ch.body), best = null, o;
    if (armCost(K)) {
      for (var i = 0; i < 27; i++) {
        yield; o = i ? [0, (i % 3 - 1) * 2, (Math.floor(i / 3) % 3 - 1) * 2, (Math.floor(i / 9) - 1) * 3, 0, 0, 0] : [0, 0, 0, 0, 0, 0, 0];
        var q = yield* search(p, ch.body, null, o), c = armCost(q.K) * 10; q.off.forEach(function (v) { c += v * v; });
        if (!best || c < best.c) best = { c: c, q: q };
        if (best.c < 7) break;
      }
      best.q.p.fix = best.q.off; p = best.q.p;
    }
    return s[k] = p;
  }

  /* 両足が同時に浮いたコマは、低い方の足を地面へ下ろす。歩きから走りへのつなぎで、足の運びが重なる時に起きる */
  function plant(ch, s, prev) {
    if (ch.ride) return s; var r = B.lift(s.K.legR), l = B.lift(s.K.legL), up = Math.min(r, l), k = r <= l ? 'fR' : 'fL'; if (up < 0.4) return s;
    var p = {}, n; for (n in s.p) p[n] = s.p[n]; p[k] = p[k].slice(); p[k][2] -= up; var q = settle(p, ch.body, prev, [0, 0, 0, 0, 0, 0, 0]); q.off = s.off; return q;
  }

  /* 動きの表1つから、全部のコマを作る */
  function* bake(ch, def, d) {
    var clip = { name: def.name, dur: def.dur, loop: !!def.loop, marks: def.marks || {}, show: def.show, frames: [], times: [] }, t, i;
    if (ch.monster) return bakeMonster(ch, def, d, clip);
    if (def.show && !ch.ride) yield* pickStart(ch, def);
    var get = def.gen || curve(def), own = ch.ride && (ch.battle || {})[def.name], spin = ch.ride && spinOf(ch, def.name), burn = own && own.burn; if (ch.ride) get = (function (g) { return function (t) { return mount(g(t), d); }; })(get); else if (def.show) get = (function (g) { return function (t) { return above(ch, g(t)); }; })(get);
    var slow = 1 / (def.rate || 60);
    for (t = 0; t < def.dur - 1e-6;) { clip.times.push(t); t += slow; }
    if (def.loop) { var n = clip.times.length; clip.times = clip.times.map(function (v, i) { return i * def.dur / n; }); }
    else if (def.dur - clip.times[clip.times.length - 1] > 0.004) clip.times.push(def.dur - 1e-4);
    /* 武器が出る瞬間などに、手がコマごとに違う所へ逃げると、手が飛んで見える。先に全部のコマの逃がす量を調べ、前後とならして、その近くで解き直す */
    var ease = null, prev = null, off = [0, 0, 0, 0, 0, 0, 0], flow = 0, vel = 0, drift = (def.drift || 0) * -d, hem = [0, 0], hv = [0, 0];
    if (def.show && !ch.ride) {
      var raw = []; for (i = 0; i < clip.times.length; i++) { yield; var one = settle(get(clip.times[i]), ch.body, prev, off); prev = one.K; off = one.off; raw.push(off); }
      ease = smooth(raw); prev = null; off = [0, 0, 0, 0, 0, 0, 0];
    }
    for (var pass = def.loop ? 0 : 1; pass < 2; pass++) for (i = 0; i < clip.times.length; i++) {
      t = clip.times[i]; yield;                               // 1コマごとに区切れるようにして、画面を止めずに作る
      var p = get(t), s = plant(ch, settle(p, ch.body, prev, ease ? ease[i] : off, !!ease), prev), dt = i ? t - clip.times[i - 1] : slow; prev = s.K; off = s.off;
      /* 髪と布: 頭の動きに、ばねで遅れて付いていく */
      var old = get(def.loop ? (t - 0.05 + def.dur) % def.dur : Math.max(0, t - 0.05));
      var aim = (old.hip[0] + 6.5 * Math.sin(rad(old.lean)) * Math.cos(rad(old.yaw)) + old.head[0] - p.hip[0] - 6.5 * Math.sin(rad(p.lean)) * Math.cos(rad(p.yaw)) - p.head[0]) * 1.1 + drift;
      vel = (vel + (aim - flow) * dt * 160) * Math.pow(0.0006, dt); flow += vel * dt; flow = Math.max(-4, Math.min(4, flow));
      /* 裾: 髪とは別に、腰の動きに遅れて付いていく。沈む時はふくらみ、伸び上がる時は体に沿う */
      [(old.hip[0] - p.hip[0]) * 1.3 + drift * 0.55, (old.hip[1] - p.hip[1]) * 0.55].forEach(function (to, n) {
        hv[n] = (hv[n] + (to - hem[n]) * dt * 190) * Math.pow(0.0004, dt); hem[n] = Math.max(-3, Math.min(3, hem[n] + hv[n] * dt));
      });
      if (pass < 1) continue;
      var fr = { p: s.p, K: s.K, d: d, t: t, flow: flow, hem: hem.slice(), fix: Math.max.apply(0, s.off.map(Math.abs)) };
      if (spin) fr.spin = spin(t);
      if (burn) fr.burn = burn[2] * Math.max(0, Math.min(1, (t - burn[0]) / (burn[1] - burn[0])));      // 後輪だけの空回り
      if (def.drift && def.loop) { fr.wave = Math.min(0.9, def.drift * 0.35); fr.beat = t / def.dur * 4 * Math.PI; }
      if (def.breeze) { fr.wave = def.breeze; fr.beat = t / def.dur * 4 * Math.PI; }      // 立っている間の、そよ風。体が止まる瞬間も、髪と布の端だけは動き続ける
      if (def.arrow && t >= def.arrow[0] && t < def.arrow[1]) fr.arrow = true;
      clip.frames.push(fr);
    }
    if (def.show && !ch.ride) { yield; calm(ch, clip.frames); }
    /* 武器が出る1コマ目と、消える最後の1コマだけ、握りに近い半分を見せる。間のコマは全部見せる */
    var held = clip.frames.filter(function (f) { return f.p.weapon; });
    if (held.length > 2) held[0].form = held[held.length - 1].form = 0.55;
    return clip;
  }
  function* pickStart(ch, def) {
    for (var n = 0; n < def.keys.length; n += def.keys.length - 1) {
      var k = def.keys[n][1], best = null, a = n ? def.keys[n - 1][0] : 0, b = n ? def.keys[n][0] : def.keys[1][0]; if (!k.lent) continue;
      for (var m = 0; m < k.lent.length; m++) {
        k.weapon = [k.lent[m], 0]; var g = curve(def), prev = null, off = [0, 0, 0, 0, 0, 0, 0], c = 0, P = [];
        for (var t = a; t <= b; t += 1 / 60) { yield; var s = settle(g(t), ch.body, prev, off); prev = s.K; off = s.off; P.push(s.K.armR.H.concat(s.K.armR.E, s.K.armL.H, s.K.armL.E)); s.off.forEach(function (v) { c += Math.abs(v) * 0.1; }); }
        for (var i = 1; i < P.length - 1; i++) for (var j = 0; j < 12; j++) c += Math.pow(P[i + 1][j] - 2 * P[i][j] + P[i - 1][j], 2);
        if (!best || c < best[0]) best = [c, k.lent[m]];
      }
      k.weapon = [best[1], 0]; delete k.lent;
    }
  }
  /* ひじの通り道を、前後3コマの重み付きの平均でならす */
  function calm(ch, list) {
    var main = list[0].p.main === 'L' ? 'L' : 'R';
    [['armR', 1, 'R'], ['armL', -1, 'L']].forEach(function (q) {
      var path = list.map(function (f) { return f.K[q[0]].el; });
      list.forEach(function (f, i) {
        var o = [0, 0, 0], sum = 0; for (var j = -3; j <= 3; j++) { var e = path[Math.max(0, Math.min(path.length - 1, i + j))], w = Math.exp(-j * j / 3.4); sum += w; for (var n = 0; n < 3; n++) o[n] += e[n] * w; }
        var held = f.p.weapon || f.p.ghost, a = rad(held[0]), b = rad(held[1] || 0), dir = [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)], off = f.p.hold === 'off', mine = q[2] === main;
        f.K[q[0]] = B.bendTo(f.K[q[0]], o.map(function (v) { return v / sum; }), f.K.chestFrame, q[1], mine ? (off ? null : dir) : off || f.p.two > 0.98 && !f.p.loose ? dir : null, ch.body, f.p);
      });
    });
  }
  /* 地面をはう動き。go は { far 全部で進む長さ, beats [[始め, 終わり], ...] }。
     1回ごとに、先に前の縁が伸び、後から後ろの縁が追い付く。どちらかの縁がいつも地面に残るので、すべって見えない。
     返す物: [進んだ割合 0〜1, その瞬間の体の伸び（ドット）] */
  function crawl(go, t) {
    var n = go.beats.length, s = 0, long = 0; function ease(u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }
    go.beats.forEach(function (q) { var u = (t - q[0]) / (q[1] - q[0]), F = ease(u / 0.62), R = ease((u - 0.38) / 0.62); s += (F + R) / 2; long += (F - R) * go.far / n * 16; });
    return [s / n, long];
  }
  /* 敵。姿勢は、敵ごとに自由に決めた数字の集まり（moves）。書かなかった数字は rest の値になる。間のコマは人と同じ曲線で埋める。
     soft に書いた数字だけは、ばねで遅れて付いていき、行き過ぎてから戻る（ぷるぷる・しなる物）。soft: { 数字の名前: [ばねの強さ, 1秒で残る速さ] }
     up は体が浮く高さ（ドット）。効くのは fly: true と書いた、いつも飛んでいる敵だけ。地面にいる敵は、何をしても浮かない。shut は目を閉じるか。動きに step: 3 と書くと、その間に 0〜3 まで増える step を渡す（足を3歩運ぶ、羽を3回打つ） */
  function bakeMonster(ch, def, d, clip) {
    var T = def.keys.map(function (k) { return k[0]; }), paths = [], P = def.keys.map(function (k) {
      if (!ch.moves[k[1]]) throw new Error(ch.name + ' の姿勢の表に「' + k[1] + '」がありません'); var p = {}, n; for (n in ch.rest || {}) p[n] = ch.rest[n]; for (n in ch.moves[k[1]]) p[n] = ch.moves[k[1]][n]; return p; });
    P.forEach(function (p) { Object.keys(p).forEach(function (k) { [].concat(p[k]).forEach(function (v, i, l) { var n = Array.isArray(p[k]) ? k + '.' + i : k; if (typeof v === 'number' && paths.indexOf(n) < 0) paths.push(n); }); }); });
    function read(p, n) { var q = n.split('.'), v = p[q[0]]; return (q.length > 1 ? (v || [])[q[1]] : v) || 0; }
    var V = P.map(function (p) { return paths.map(function (n) { return read(p, n); }); }), M = paths.map(function (_, i) { return slopes(T, V.map(function (v) { return v[i]; }), def.loop, def.dur); });
    function spot(t) {
      var a = 0; while (a < T.length - 1 && t >= T[a + 1]) a++;
      var b = a + 1 < T.length ? a + 1 : def.loop ? 0 : a, end = a + 1 < T.length ? T[a + 1] : def.dur, h = Math.max(0.001, end - T[a]), u = Math.min(1, (t - T[a]) / h), v = u * u, w = v * u;
      return { near: P[u > 0.5 ? b : a], v: paths.map(function (_, i) { return (2 * w - 3 * v + 1) * V[a][i] + (w - 2 * v + u) * h * M[i][a] + (3 * v - 2 * w) * V[b][i] + (w - v) * h * M[i][b]; }) };
    }
    var rate = def.rate || 30, n = Math.max(1, Math.round(def.dur * rate)), soft = ch.soft || {}, now = spot(0).v, vel = paths.map(function () { return 0; }), SUB = 8, dt = def.dur / n / SUB;
    for (var pass = def.loop ? 0 : 2; pass < 3; pass++) for (var i = 0; i < n; i++) {
      var t = i * def.dur / n, s = spot(t), m = { shut: !!s.near.shut, step: def.step ? t / def.dur * def.step : null };
      paths.forEach(function (name, k) { var q = name.split('.'), v = soft[q[0]] ? now[k] : s.v[k]; if (q.length > 1) (m[q[0]] = m[q[0]] || [])[q[1]] = v; else m[name] = v; });
      if (def.go) m.crawl = crawl(def.go, t)[1];
      if (pass === 2) { clip.times.push(t); clip.frames.push({ d: d, t: t, m: m, air: ch.fly ? m.up || 0 : 0 }); }
      for (var j = 1; j <= SUB; j++) { var to = spot(t + j * dt).v; paths.forEach(function (name, k) { var q = soft[name.split('.')[0]]; if (!q) return; vel[k] = (vel[k] + (to[k] - now[k]) * q[0] * dt) * Math.pow(q[1], dt); now[k] += vel[k] * dt; }); }
    }
    clip.go = def.go; return clip;
  }
  /* ===== 動きの表 ===== keys は [秒, 姿勢の名前] の並び */
  function clipOf(ch, name, dir) { var def = table(ch, name, dir); if (ch.ride) def.free = def.ride = true; return def; }
  function table(ch, name, dir) {
    var d = 1, own = ch.battle || {};
    /* 「run3」は走りの1周を8つに分けた3番目。走り出しと止まりを、どの足の時でもつなげる */
    function P(n) {
      var m = /^(walk|run)(\d)$/.exec(n); return m ? gait(ch, m[1], m[2] / 8, d) : pose(ch, n, d);
    }
    function K() { return Array.prototype.map.call(arguments, function (k) { return [k[0], P(k[1])]; }); }
    if (ch.monster) {
      var E = ch.clips[name], C = ch.clips;
      if (!E && name === 'down') E = C.hurt;                                    // 倒れる動きが無い敵は、被弾の後で消える
      if (!E && name === 'rise') E = { dur: 0.5, keys: [[0, C.stand.keys[0][1]], [0.5, C.stand.keys[0][1]]] };      // 出る動きが無い敵は、立った形で出る
      if (!E) throw new Error(ch.name + ' の動きに「' + name + '」がありません'); return { name: name, dur: E.dur, loop: E.loop, marks: E.marks, keys: E.keys, step: E.step, rate: E.rate, go: E.go };
    }
    switch (name) {
      case 'stand': return { dur: 2.8, loop: true, rate: 30, breeze: 0.34, keys: K([0, 'stand0'], [1.15, 'stand1'], [1.45, 'stand1']) };      // 吸うより、吐く方をゆっくり
      case 'walk': case 'run':
        return { dur: GAIT[name].time, loop: true, rate: 60, drift: name === 'run' ? 2.6 : 0.8, gen: function (t) { return gait(ch, name, t / GAIT[name].time, d); } };
      case 'punch': return { dur: 0.66, lag: 0.8, marks: { hit: 0.185 },
        keys: K([0, 'stand0'], [0.10, 'load'], [0.14, 'load'], [0.19, 'straight'], [0.24, 'straight1'], [0.38, 'straight1'], [0.50, 'draw'], [0.66, 'stand0']) };
      case 'kick': return { dur: 0.80, lag: 0.7, marks: { hit: 0.245 }, free: true,
        keys: K([0, 'stand0'], [0.08, 'load'], [0.18, 'lift'], [0.24, 'kick'], [0.30, 'kick1'], [0.44, 'kick1'], [0.56, 'fold'], [0.80, 'stand0']) };
      case 'hurt': return { dur: 0.62, lag: 0.9, keys: K([0, 'flinch'], [0.09, 'flinch1'], [0.17, 'flinch1'], [0.34, 'brace'], [0.62, 'stand0']) };
      /* 武器の2つ。中身は battle-chara.js に人ごとに書く */
      case 'attack': case 'crit':
        var q = own[name]; if (!q) throw new Error(ch.name + ' の ' + name + ' がありません');
        return { dur: q.keys[q.keys.length - 1][0], keys: own.weapon ? lend(K.apply(null, q.keys), own.weapon) : K.apply(null, q.keys), lag: 1, marks: q.marks, show: q.show, arrow: q.arrow };
    }
    if (name.indexOf('>') > 0) {                              // 「A>B」は、2つの姿勢をつなぐ短い動き。走り出しと止まりに使う
      var a = name.split('>'), b = /run/.test(name) ? 0.12 : 0.18;
      return { dur: b, keys: K([0, a[0]], [b, a[1]]) };
    }
    throw new Error('動きの表に「' + name + '」がありません');
  }
  /* 作ったコマは人ごとに覚えておく */
  var store = {}, making = {};
  function* make(ch, name, dir, d) { yield* warm(ch, name, d); var def = clipOf(ch, name, dir); def.name = name; return yield* bake(ch, def, d); }
  /* 左向きは、右向きのコマの向きの印だけを変えた物。数字は右向きのまま持ち、絵にする時に pose.js が鏡写しにする。だから左右で形も動きも必ず同じになり、作る手間も半分で済む。敵も同じ */
  function turned(c) { var o = {}, k; for (k in c) o[k] = c[k]; o.key = c.name + '|left'; o.frames = c.frames.map(function (f) { var q = Object.create(f); q.d = -1; return q; }); return o; }
  /* ms を渡すと、その時間だけ作って途中でやめる。続きは次に呼ばれた時に作る */
  function get(ch, name, dir, ms) {
    if (dir === 'left') { var c = get(ch, name, 'right', ms); return c && (c.back || (c.back = turned(c))); }
    var s = store[ch.name] = store[ch.name] || {}, k = name + '|' + dir; if (s[k]) return s[k];
    var m = making[ch.name] = making[ch.name] || {}, r, end = ms && performance.now() + ms;
    if (!m[k]) m[k] = make(ch, name, dir, 1);
    do { r = m[k].next(); if (end && !r.done && performance.now() > end) return null; } while (!r.done);
    delete m[k]; r.value.key = k; return s[k] = r.value;
  }
  /* 長さと印だけを知りたい時。コマは作らない */
  function info(ch, name, dir) { return ((store[ch.name] || {})[name + '|right']) || clipOf(ch, name, dir); }
  /* 時刻 → 何番目のコマか */
  function at(clip, t) {
    if (clip.loop) t = t % clip.dur; else if (t >= clip.dur) return clip.frames.length - 1;
    var lo = 0, hi = clip.times.length - 1; while (lo < hi) { var m = (lo + hi + 1) >> 1; if (clip.times[m] <= t + 1e-6) lo = m; else hi = m - 1; }
    return lo;
  }
  /* 右向きの動きが、もうできているか。別の所（ekaki.js）で作った物を受け取る */
  function has(ch, name) { return !!(store[ch.name] || {})[name + '|right']; }
  function give(ch, name, clip) { (store[ch.name] = store[ch.name] || {})[name + '|right'] = clip; if (making[ch.name]) delete making[ch.name][name + '|right']; }
  function clear(ch) { delete store[ch.name]; delete making[ch.name]; delete keyed[ch.name]; }

  var LIST = ['stand', 'walk', 'run', 'punch', 'kick', 'hurt', 'attack', 'crit'];
  /* 調べる動きの一覧。[動き, 向き] */
  function cases() {
    var list = LIST.slice(), out = [];
    ['walk', 'run'].forEach(function (n) { list.push('stand0>' + n + '0'); for (var i = 0; i < 8; i++) list.push(n + i + '>stand0'); });
    for (var i = 0; i < 8; i++) list.push('walk' + i + '>run' + i);
    list.forEach(function (c) { out.push([c, 'right']); });      // 左向きは鏡写しなので、右向きだけ調べればよい
    return out;
  }
  /* 全員の全コマで、関節・握り・重心を調べる。困った所だけを言葉で返す */
  function inspect(charas) {
    var out = [], n = 0, moved = 0;
    charas.forEach(function (ch) {
      var list = cases();
      list.forEach(function (q) { get(ch, q[0], q[1]).frames.forEach(function (f, i) { n++; if (f.fix) moved++; f.K.faults.forEach(function (x) { out.push(ch.name + ' ' + q.join(' ') + ' ' + i + ' ' + x); }); }); });
    });
    return { count: n, faults: out, moved: moved };
  }
  /* その動きの mark の瞬間に、体の中心から武器・拳・足の先まで何ドット届くか */
  function reachOf(ch, name, dir, mark) {
    var d = 1, c = get(ch, name, 'right'), f = c.frames[at(c, c.marks[mark || 'hit'] + 0.01)], s = Pose.sockets(ch, f), K = f.K;
    if (s.shield) return Math.max(s.tip ? s.tip[0] * d : 0, s.shield[0] * d + 2);      // 盾で押す時は、盾の表が届く所
    if (s.nose && name !== 'punch' && name !== 'kick') return s.nose[0] * d;               // 前輪の叩きつけは、前輪の先
    return (s.tip ? s.tip[0] * d : Math.max(K.armR.H[0] * d, K.armL.H[0] * d, K.legR.A[0] * d, K.legL.A[0] * d) + 1.5);
  }
  return { get: get, has: has, give: give, info: info, at: at, crawl: crawl, clear: clear, speed: speed, inspect: inspect, cases: cases, reachOf: reachOf, pose: pose, real: real, FREE: FREE, ARMED: ARMED, LIST: LIST };
})();

/* 待機の絵を1枚だけ欲しい時。dir は left right */
Dot.draw = function (ch, dir, name, o) { return Pose.render(ch, Motion.get(ch, name || 'stand', dir).frames[(o && o.frame) || 0], o); };
