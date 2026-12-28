/* 体を重ねて、1コマの絵にする仕組み。
   どんな姿勢かは motion.js、関節は bone.js が決める。ここは「何を、どの順に重ねるか」だけ。
   向きは左と右だけ。右向きを立体の位置から描き、左向きは、できた絵をそのまま裏返す。体・服・武器・陰影は、左右で1ドットまで同じ。
   髪の分け目や髪飾りのように、左右で違う物がある人だけ、左向きの髪（ch.left）を別に描く。違ってよいのは、その髪だけ。
   振った跡や光など、体から離れた効果はここでは一切描かない。体と武器の形だけで力を見せる。 */
var Pose = (function () {
  'use strict';
  var SIZE = { w: 96, h: 72, ox: 32, oy: 24 }, B = Bone;        // 槍と大剣が、振っても突いても端に触れない大きさ

  /* 進む向きから、何度こちらを向いているか。0 が真横、42 が普段の斜め */
  function facing(yaw, d) { var a = d > 0 ? yaw : 180 - yaw; return Math.abs(((a + 180) % 360 + 360) % 360 - 180); }
  var TURNED = 24;                                            // これより真横を向いたら、胴の絵を turned に替える

  /* 立体の位置 → コマの中の位置。奥の物ほど少し上に見える */
  function screen(v, tilt) { return [15.5 + v[0], 45.5 - v[2] + (tilt ? Math.min(0, (v[1] - 2) * 0.22) : 0)]; }

  /* ===== 部品を点で作る ===== */

  /* 折れ線に沿った丸い棒。関節は丸くつながるので、曲げてもすき間ができない。
     letters は根もとから先までの文字。r は太さの半径。[根もと, 先] と書くと、先へ行くほど細くなる。
     1ドットごとに、根もとからの長さも持たせる（肩や股を胴とつなげるため） */
  function rod(points, letters, r) {
    var len = [0], dots = [], i, x0 = 99, x1 = -99, y0 = 99, y1 = -99, r0 = r.length ? r[0] : r, r1 = r.length ? r[1] : r, far = Math.max(3, r0 + 1, r1 + 1);
    for (i = 1; i < points.length; i++) len.push(len[i - 1] + Math.max(0.01, Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1])));
    points.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
    for (var y = Math.floor(y0 - far); y <= y1 + far; y++) for (var x = Math.floor(x0 - far); x <= x1 + far; x++) {
      var best = null;
      for (i = 1; i < points.length; i++) {
        var a = points[i - 1], b = points[i], L = Math.max(0.01, len[i] - len[i - 1]), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L;
        var t = Math.max(0, Math.min(L, (x - a[0]) * ux + (y - a[1]) * uy)), ox = x - a[0] - ux * t, oy = y - a[1] - uy * t, q = Math.hypot(ox, oy);
        var s = len[i - 1] + t, R = r0 + (r1 - r0) * s / len[len.length - 1];
        if (q <= R && (!best || q < best[0])) best = [q, s, ox / (R + 0.35), oy / (R + 0.35)];
      }
      if (best) dots.push([x, y, letters[Math.min(letters.length - 1, Math.floor(best[1] / len[len.length - 1] * letters.length))], best[2], best[3], best[1]]);
    }
    return { dots: dots };
  }

  /* 敵の脚など、骨組みを使わない2本つなぎの棒。場所と太さは人のドットで渡し、敵の細かさ（Teki.K）の点にして返す */
  function limb(sx, sy, hx, hy, letters, width, bend, len) {
    var dx = hx - sx, dy = hy - sy, d = Math.max(0.1, Math.hypot(dx, dy)), h = len / 2;
    var out = d < len ? Math.sqrt(h * h - d * d / 4) * bend : 0;
    return rod([[sx, sy], [sx + dx / 2 - dy / d * out, sy + dy / 2 + dx / d * out], [hx, hy]].map(function (p) { return p.map(Teki.fine); }), letters, width / 2 * Teki.K);
  }

  /* 靴。つま先の向き（side 真横、slant 斜め）と、かかとの上がり方で形を選ぶ */
  var SHOE = {
    side: { flat: ['lll.', 'lllL', 'lllll'], up: ['lll.', '.llL', '..ll'], tip: ['lll.', '.lll', '..lL'], toe: ['llll', 'lllll', 'll...'], sole: ['..lL', '.lll', 'lllL', '.lll', '..ll'] },
    slant: { flat: ['lll', 'lllL', 'llll'], up: ['lll', 'lllL', '.lll'], tip: ['lll', '.llL', '..ll'], toe: ['lll.', 'llllL', 'lll.'] }
  };
  function sole(leg) { return Math.round(screen(leg.A, true)[1]) + 2; }                  // 靴の一番下の行
  /* 靴は革の文字で書いてある。boot に金具などの文字を渡すと、その材質に替える */
  function shoe(leg, d, boot) {
    var set = SHOE[facing(Math.atan2(leg.toe[1], leg.toe[0]) * 180 / Math.PI, d) > TURNED ? 'slant' : 'side'];
    var s = set[leg.pitch > 46 ? 'tip' : leg.pitch > 18 ? 'up' : leg.pitch < -40 && set.sole ? 'sole' : leg.pitch < -5 ? 'toe' : 'flat'], p = screen(leg.A, true);
    var x = Math.round(p[0]) - d, y = Math.round(p[1]) + (leg.drop || 0) - (s.length > 3 ? 3 : 0), dots = [];
    s.forEach(function (r, j) { for (var i = 0; i < r.length; i++) if (r[i] !== '.') dots.push([x + i * d, y + j, boot ? boot[r[i] === 'L' ? 0 : 1] : r[i], (i + 0.5 - r.length / 2) / (r.length / 2 + 0.4) * d, j ? 0.15 : -0.5]); });
    return { dots: dots };
  }

  /* 上向きに書いた武器を、握った手を中心に回す。手前や奥へ倒した分だけ短く見せる。
     roll は柄を軸にした回り。0 で刃が進む向き、90 で刃がこちらを向いて細く見え、180 で刃が逆側。
     form は見えている割合（1 で全部）。出る瞬間と消える瞬間の1コマだけ、握りに近い半分を描く */
  function weapon(w, h, dir, roll, d, form) {
    var long = Math.max(0.3, Math.hypot(dir[0], dir[2])), s = dir[0] / long, c = dir[2] / long, R = 40, dots = [];
    var e = Math.cos((roll || 0) * Math.PI / 180), wide = (e < 0 ? -1 : 1) * Math.max(0.36, Math.abs(e)) * d, hx = Math.round(h[0]), hy = Math.round(h[1]);
    for (var y = -R; y <= R; y++) for (var x = -R; x <= R; x++) {
      var u = Math.round((x * c + y * s) / wide + w.grip[0]), v = Math.round((-x * s + y * c) / long + w.grip[1]);
      var r = w.rows[v], ch = r && r[u];
      if (!ch || ch === '.') continue;
      if (form < 1 && Math.hypot(v - w.grip[1], u - w.grip[0]) / Math.max(w.grip[1], w.rows.length - w.grip[1]) > form) continue;
      var a = u, b = u; while (a > 0 && r[a - 1] !== '.') a--; while (b < r.length - 1 && r[b + 1] !== '.') b++;
      var n = (u - (a + b) / 2) / ((b - a + 1) / 2 + 0.4) * 0.9 * (wide < 0 ? -1 : 1);
      dots.push([hx + x, hy + y, ch, n * c, n * s]);
    }
    return { dots: dots };
  }

  /* 1ドットの線。弓の弦と矢に使う。letters は始めから終わりまでの文字 */
  function line(a, b, letters) {
    var n = Math.max(1, Math.round(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])))), dots = [];
    for (var i = 0; i <= n; i++) dots.push([Math.round(a[0] + (b[0] - a[0]) * i / n), Math.round(a[1] + (b[1] - a[1]) * i / n), letters[Math.min(letters.length - 1, Math.floor(i / (n + 1) * letters.length))], 0, -0.3]);
    return dots;
  }
  /* 弓。弦を引くほど、両端が体の方へ寄り、弓が深く曲がる。
     h 弓を握る手、s 弦を引く手、aim 矢の飛ぶ向き、pull 引いた割合、form 見えている割合 */
  function bow(w, h, s, aim, pull, form) {
    var ax = aim[0], ay = -aim[2], L = Math.hypot(ax, ay) || 1; ax /= L; ay /= L;
    var ux = ay, uy = -ax; if (uy > 0) { ux = -ux; uy = -uy; }                          // 弓の上の端の向き。必ず画面の上
    function at(f, u) { return [h[0] + ax * f + ux * u, h[1] + ay * f + uy * u]; }
    var H = w.bow.half * form, back = -(2.6 + 2.6 * pull), tall = H - 1.6 * pull, top = at(back, tall), low = at(back, -tall), k = at(-0.2, H * 0.62), j = at(-0.2, -H * 0.62);
    var wood = rod([top, k, at(0.8, H * 0.3), at(0.3, 0), at(0.8, -H * 0.3), j, low], w.bow.letters, 0.95).dots, string = [];
    if (form >= 1) string = pull > 0.02 ? line(top, s, 'T').concat(line(s, low, 'T')) : line(top, low, 'T');
    return { wood: { dots: wood }, string: { dots: string } };
  }

  /* 服の裾。腰に付いていて、脚に押されて形が変わる布。
     hem [横, 上] は、腰の動きに遅れる分。下へ行くほど大きく遅れる（腰の所では動かない）。
     しゃがんでも靴は隠さない（41行目で止める。布は床に付かず、ひざの上でたるむ）。
     脚の通る所は布が持ち上がって明るく、脚と脚の間はくぼんで暗くなる */
  var FAMILY = ['Aabc', 'Ddef', 'Llmn', 'Ggox'];
  function shade(ch, k) { for (var i = 0; i < 4; i++) { var n = FAMILY[i].indexOf(ch); if (n >= 0) return FAMILY[i][k]; } return ch; }
  function skirt(s, top, hx, legs, wide, hem) {
    var up = Math.max(-0.6, Math.min(2.4, hem[1])), end = Math.min(41, Math.round(top + s.len - 1 - Math.max(0, up))), dots = [], bones = [];
    legs.forEach(function (l) { if (!l.high) bones.push([screen(l.J), screen(l.K), screen(l.A, true)]); });
    function legAt(q, y) {
      var a = q[0], b = q[1]; if (y > b[1]) { a = q[1]; b = q[2]; }
      return a[0] + (b[0] - a[0]) * Math.max(0, Math.min(1, (y - a[1]) / Math.max(0.5, b[1] - a[1])));
    }
    for (var y = top; y <= end; y++) {
      var t = (y - top) / Math.max(1, s.len - 1), h = wide + s.flare * t + Math.max(0, up) * t * 0.7, a = hx - h + hem[0] * t * t, b = hx + h + hem[0] * t * t;
      var at = bones.map(function (q) { return legAt(q, y); });
      at.forEach(function (x) { a = Math.min(a, x - 1.8); b = Math.max(b, x + 1.8); });
      a = Math.round(a); b = Math.round(b);
      var gap = at.length > 1 ? Math.abs(at[0] - at[1]) : 0, mid = at.length > 1 ? (at[0] + at[1]) / 2 : 0;
      for (var x = a; x <= b; x++) {
        var u = (x - a + 0.5) / (b - a + 1), c = y >= end && s.hem ? s.hem : s.fold[Math.floor(u * s.fold.length)];
        if (y < end && t > 0.25) {
          if (gap > 4.5 && Math.abs(x - mid) < 1) c = shade(c, 2);
          else if (at.some(function (q) { return x - q > -1.6 && x - q < -0.4; })) c = shade(c, 0);
        }
        dots.push([x, y, c, (u - 0.5) * 1.75, t < 0.2 ? -0.1 : 0.18]);
      }
    }
    return { dots: dots };
  }
  /* ===== 乗り物 =====
     車輪は軸の無い輪。外から、タイヤ、光る帯の付いた縁、空洞。目印（帯の切れ目）が回って見える。
     車体は横から見た設計図。右から見た絵だけを描き、傾けた分だけ、後ろの車輪の軸を中心に回す */
  var WHEEL = { r: 7.5, rear: -14.5, front: 16.5, marks: 5 }; WHEEL.step = 2 * Math.PI * WHEEL.r / WHEEL.marks;      // step 目印から目印までの、地面の上の長さ
  WHEEL.tip = function (a) { return a < 0 ? (WHEEL.front - WHEEL.rear) * Math.sin(-a * Math.PI / 180) : 0; };      // 前のめりの時に、後輪が浮く高さ
  function wheel(cx, cy, turn) {
    var dots = [], X = Math.round(cx), Y = Math.round(cy);
    for (var y = -7; y < 8; y++) for (var x = -7; x < 8; x++) {
      var r = Math.hypot(x, y), a; if (r > 7.6 || r < 4.2) continue;
      a = (Math.atan2(y, x) / (2 * Math.PI) - turn / WHEEL.marks) * WHEEL.marks; a -= Math.floor(a);
      dots.push([X + x, Y + y, r > 5.5 ? (r > 6.6 && a < 0.2 ? 'L' : 'l') : a < 0.34 ? 'o' : 'D', x / 11, y / 11]);
    }
    return { dots: dots };
  }
  function bikeParts(ch, fr) {
    var R = ch.ride, d = 1, b = fr.p.bike || [0, 0], a = b[1] * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), art = R.art, dots = [], turn = (fr.spin || 0) * d;
    var px = 15.5 + WHEEL.rear * d, base = 45.5 - WHEEL.r, py = base - Math.round(WHEEL.tip(b[1])), sink = Math.round(b[0]), long = (WHEEL.front - WHEEL.rear) * d;
    for (var y = -34; y < 30; y++) for (var x = -46; x < 47; x++) {
      var u = Math.round(px + x * c - y * s) - art.x, v = Math.round(base + x * s + y * c) - art.y, r = art.rows[v], l = r && r[u]; if (!l || l === '.') continue;
      var t = v, e = v; while (t > 0 && (art.rows[t - 1][u] || '.') !== '.') t--; while (e < art.rows.length - 1 && (art.rows[e + 1][u] || '.') !== '.') e++;
      dots.push([px + x, py + y + sink, l, 0.1, e > t ? ((v - t) / (e - t) - 0.55) * 1.3 : -0.3]);
    }
    return [[wheel(px, py, turn + (fr.burn || 0) * d), { grp: 'bike' }], [wheel(px + long * c, py - long * d * s * d, turn), { grp: 'bike' }], [{ dots: dots }, { grp: 'bike', cast: 'down' }]];
  }

  /* ===== 体を組み立てる =====
     重ねる順（奥から手前）:
       後ろの髪・布 → 胴より奥の腕と武器 → 奥の脚 → 手前の脚 → 裾 → 高く上げた脚 → 胴
       → 胸の前へ出た腕と武器 → 顔・髪・目・帽子 → 頭より手前の腕と武器
     どの組に入るかは、手足の奥行きから毎コマ計算する。1本ずつ人が決めない。
     1本の中では 二の腕 → 前腕 → 武器 → 握った指。指が柄の上に来るので、握って見える */
  function build(ch, fr) {
    var p = fr.p, K = fr.K, d = 1, back = fr.d < 0, art = back && ch.left ? ch.left : ch.right, turned = facing(p.yaw + (p.twist || 0), d) <= TURNED;
    var torso = turned ? art.turned : art.body, L = [], C = K.chest, N = K.chestFrame.f, w = ch.battle && ch.battle.weapon, flow = fr.flow || 0, hem = fr.hem || [0, 0];
    var groups = { back: [], front: [], top: [] };
    function push(part, kind, o) { if (part) { o = o || {}; o.shape = kind; L.push([part, o]); } }

    /* 奥行きから組を決める */
    function layer(a, b) {
      var m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], q = B.sub(m, C), chest = B.dot(q, N) > 2.0 && N[1] > 0.3;
      if (m[1] - K.head[1] > 1.6) return 'top';
      if (chest && m[2] > 20 && m[1] - K.head[1] > 0.5) return 'top';
      return q[1] > -1.5 || chest ? 'front' : 'back';
    }
    function fingers(H, glove, rest) {
      /* 握った拳は3×3。実際より大きくすると、小さい画面でも手の動きが読める。
         腕を下へ垂らしている時だけは、力を抜いた手（横2×縦3）にする。いつも拳だと、棒の先に玉が付いた人形に見える */
      var o = [], calm = rest && !K.dir && !ch.ride; for (var y = -1; y < 2; y++) for (var x = calm ? 0 : -1; x < 2; x++) o.push([(calm ? Math.floor(H[0]) : Math.round(H[0])) + x, Math.round(H[1]) + y, (glove || ch.glove || 'Ss')[x < 1 && y < 0 ? 0 : 1], x * 0.55, y * 0.5]);
      return { dots: o };
    }
    function limbOf(A, hand) {
      var arms = ch['arm' + hand] || ch.arm;
      var S = screen(A.S), E = screen(A.E), H = screen(A.H), r = arms.r || 1.15, dim = A.S[1] < C[1] - 0.8 ? 0.16 : 0;
      var g1 = layer(A.S, A.E), g2 = layer(A.E, A.H), y = (A.E[1] + A.H[1]) / 2;
      if (g1 === 'top') g1 = 'front';                         // 肩は必ず頭より後
      /* 肩は太く、手首へ向かって細くする。同じ太さの棒だと、差し込んだ部品に見える */
      groups[g1].push({ y: (A.S[1] + A.E[1]) / 2, k: 0, part: rod([S, E], arms.up, [r * 1.18, r]), o: { shape: 'limb', dim: dim, cast: 'all', edge: 'all', join: true, grp: 'arm' + hand } });
      /* 肩当て。肩からひじの半分までをおおう、丸い金具 */
      if (arms.pad) groups[g1].push({ y: (A.S[1] + A.E[1]) / 2, k: 0.5, part: rod([[S[0], S[1] - 0.4], [S[0] + (E[0] - S[0]) * 0.36, S[1] + (E[1] - S[1]) * 0.36]], arms.pad, [2.2, 1.9]), o: { shape: 'limb', dim: dim, cast: 'down', edge: 'down', grp: 'pad' + hand } });
      groups[g2].push({ y: y, k: 1, part: rod([E, H], arms.lo, [r, r * 0.9]), o: { shape: 'limb', dim: dim, cast: 'all', edge: 'all', grp: 'arm' + hand } });
      groups[g2].push({ y: y, k: 3, part: fingers(H, arms.glove, A.E[2] - A.H[2] > 4.2), o: { shape: 'limb', dim: dim, edge: 'all', grp: 'arm' + hand } });
      return { layer: g2, y: y, H: H, H3: A.H };
    }
    /* R は武器の手、Lf はもう一方の手 */
    var main = p.main === 'L' ? 'L' : 'R', other = main === 'L' ? 'R' : 'L', R = limbOf(K['arm' + main], main), Lf = limbOf(K['arm' + other], other), hx = K.hip[0], order = { back: 0, front: 1, top: 2 };
    var form = fr.form === undefined ? 1 : fr.form;
    if (K.dir && w && w.bow) {
      /* 弓は武器の手の反対の手。弦と矢は武器の手の側に置く。体の向こうを通る分は、体に隠れる */
      var aim = [K.dir[2] * d, 0, -K.dir[0] * d], art2 = bow(w, Lf.H, R.H, aim, p.pull || 0, form);
      groups[Lf.layer].push({ y: Lf.y, k: 2, part: art2.wood, o: { shape: 'limb' } });
      groups[R.layer].push({ y: Math.min(R.y, 90), k: 1.5, part: art2.string, o: { shape: 'limb' } });
      if (fr.arrow) groups[R.layer].push({ y: R.y, k: 2, part: { dots: line([R.H[0], R.H[1]], [R.H[0] + aim[0] * w.bow.arrow, R.H[1] - aim[2] * w.bow.arrow], 'DdlllllllllllVV') }, o: { shape: 'limb' } });
    } else if (K.dir && w) {
      /* 両手持ちは、手前の手と同じ組に入れる。奥の手の指も武器の上に出す。behind の武器だけは、必ず体の後ろ */
      var g = p.two > 0.5 && order[Lf.layer] > order[R.layer] ? Lf : R, sl = p.slide || 0, tool = weapon(w, sl ? [R.H[0] - K.dir[0] * sl, R.H[1] + K.dir[2] * sl] : R.H, K.dir, p.roll, d, form);
      groups[p.behind ? 'back' : g.layer].push({ y: p.behind ? -99 : g.y, k: 2, part: tool, o: { shape: 'limb' } });
      if (g !== R && !p.behind) groups[g.layer].push({ y: g.y, k: 3, part: fingers(R.H, (ch['arm' + main] || ch.arm).glove), o: { shape: 'limb' } });
    }
    /* 盾は、武器と一緒に出て、もう一方の手に付く。手前の手なら表が、奥の手なら裏が見える。表は指の上、裏は腕の下に重ねる */
    var own = ch.battle && ch.battle.shield;
    if (K.dir && own && form >= 1) {
      var face = Lf.H3[1] > C[1], ta = (p.tilt || 0) * Math.PI / 180;
      groups[Lf.layer].push({ y: Lf.y, k: face ? 4 : -1, part: weapon({ rows: face ? own.face : own.back, grip: own.grip }, Lf.H, [Math.sin(ta), 0, Math.cos(ta)], face ? 0 : 42, d, 1), o: { shape: 'limb', cast: 'all', edge: 'all', grp: 'shield' } });
    }
    /* 腰の物、首巻きの端、結んだ髪。本人から見た位置 [前, 右, 高さ] で書く。on:'head' は頭に付いて動く */
    (ch.gear || []).forEach(function (q) {
      var pts = q.at.map(function (a, i) {
        var head = q.on === 'head', up = head || a[2] > 15, F = head ? B.frame(p.look, 0) : up ? K.chestFrame : K.pelvisFrame, v = B.add(B.add(B.add(head ? K.head : up ? K.chest : K.hip, F.f, a[0]), F.r, a[1]), F.u, a[2] - (up ? 19 : 12.5));
        if (q.sway) { v[0] += (head && flow * d > 0 ? 0.25 : 1) * flow * i * 0.75 * (+q.sway);      // 結んだ髪は、前へはほとんど回り込まない（頭の裏に消えるため）
          v[2] += (Math.min(3, Math.abs(flow) * i * 0.45) + Math.max(0, hem[1]) * i * 0.6 + (fr.wave || 0) * Math.sin((fr.beat || 0) - i * 1.7) * i * 0.8) * (q.lift === undefined ? 1 : q.lift); }
        return v;
      });
      var a = pts[0], b = pts[pts.length - 1], my = (a[1] + b[1]) / 2 - (q.at[0][2] > 15 ? C[1] : K.hip[1]);
      groups[my > 1.2 ? 'front' : 'back'].push({ y: a[1] - (q.under ? 9 : 0), k: 0, part: rod(pts.map(function (t) { return screen(t); }), q.letters, q.r), o: { shape: 'limb', cast: 'all' } });
    });
    function flush(list) { list.sort(function (a, b) { return a.y - b.y || a.k - b.k; }).forEach(function (q) { L.push([q.part, q.o]); }); }
    /* 1本の腕の中の順（二の腕→前腕→武器→指）が、奥行きの並べ替えで崩れないようにする */
    ['back', 'front', 'top'].forEach(function (n) { groups[n].forEach(function (q) { q.y += q.k * 0.001; }); });

    var top = screen(C)[1] - 26.5, dy = Math.round(top - 0.17), tx = K.head[0], ty = screen(K.head)[1] - 26.5, headX = Math.round(tx), headY = Math.round(ty + 0.17);      // 胴と頭が1ドット動くコマをずらす。同じコマに全部が動くと、カクッと見える
    var fx = tx - headX, fy = ty - headY;                     // 1ドットに満たないずれは、影の動きで見せる
    var sway = ch.sway || { from: 22, much: 0 };
    function hang(part) { if (!part) return null;                                    // 髪は下へ行くほど遅れて動く
      var end = part.y + part.rows.length - 1, span = Math.max(1, end - sway.from);
      return function (j) { var k = (part.y + j - sway.from) / span; return k <= 0 ? 0 : Math.round(flow * sway.much * Math.pow(k, 1.3) + (fr.wave || 0) * sway.much * Math.sin(k * 3 - (fr.beat || 0))); };
    }
    /* 束の髪。短い束はほとんど動かず、長い束ほど、毛先が遅れて大きく動く */
    function tufts(h) { if (!h.locks) return null;
      return Hair.part(h, function (t, i, q) {
        var long = Math.min(1.5, Math.max(0, Math.hypot(q[4] - q[0], q[5] - q[1]) - 4) / 8), k = Math.pow(t, 1.6) * long * sway.much, beat = (fr.beat || 0) - i * 0.9;
        return [k * (flow * 0.95 + (fr.wave || 0) * Math.sin(beat - t * 2) * 1.2), k * (-Math.abs(flow) * 0.22 + hem[1] * 0.35)];
      });
    }
    function atHead(o) { o.dx = headX; o.dy = headY; o.fx = fx; o.fy = fy; return o; }
    if (art.behind) push(art.behind.locks ? tufts(art.behind) : art.behind, 'flat', atHead(art.behind.locks ? { dim: 0.22 } : { dim: 0.2, shear: hang(art.behind) }));
    flush(groups.back);
    var legs = [K.legR, K.legL].sort(function (a, b) { return a.J[1] - b.J[1] || a.A[1] - b.A[1]; }), late = [];
    /* 奥の足だけで立つ瞬間は、奥の足を少し上に描く決まりを使わず、地面の行にそろえる */
    var ground = Math.max(sole(legs[0]), sole(legs[1])); if (!ch.ride && ground < Dot.FOOT) legs.forEach(function (l) { if (sole(l) === ground) l.drop = Dot.FOOT - ground; });
    legs.forEach(function (l, i) {
      if (i && ch.ride) bikeParts(ch, fr).forEach(function (q) { push(q[0], 'limb', q[1]); });      // またがっているので、車体は両脚の間
      function o() { return { dim: i ? 0 : 0.2, cast: i ? 'all' : '', edge: i ? 'all' : '', join: true, grp: 'leg' + i }; }
      l.high = l.A[2] > 8 && !(ch.ride && !i) && (!!ch.ride || l.K[2] > l.J[2] - 3.2);      // ひざを腰の近くまで上げた脚。裾の下には隠れない（走りで後ろへ蹴り上げた足は、裾の下を通る）。乗り物では、奥の脚はいつも車体の向こう
      var parts = [[rod([screen(l.J), screen(l.K), screen(l.A, true)], ch[l === K.legR ? 'legR' : 'legL'] || ch.leg || 'ppppppLll', [1.55, 1.2]), 'limb', o()], [shoe(l, d, ch.boot), 'limb', o()]];
      if (l.high) {                                           // 長い服なら、上げた脚はすねの途中まで布で包む
        if (ch.skirt && ch.skirt.robe) { var s = screen(l.K), e = screen(l.A, true); parts.push([rod([screen(l.J), s, [s[0] + (e[0] - s[0]) * 0.5, s[1] + (e[1] - s[1]) * 0.5]], 'aaAaaabaad', 2.1), 'limb', o()]); }
        late = parts;
      } else parts.forEach(function (q) { push(q[0], q[1], q[2]); });
    });
    var rows = torso.rows.length, cx = K.chest[0], bend = function (y) { return Math.round(cx + (hx - cx) * Math.min(1, y / rows)); };
    if (ch.skirt) push(skirt(ch.skirt, 25 + rows + dy, 15.5 + hx, legs, facing(p.yaw, d) <= TURNED ? ch.skirt.narrow : ch.skirt.wide, hem), 'body', { cast: 'down' });
    late.forEach(function (q) { push(q[0], q[1], q[2]); });
    push(torso, 'body', { dy: dy, shear: bend, cast: 'down', fx: cx - Math.round(cx), fy: top - dy });
    flush(groups.front);
    push(art.face || Dot.BASE.face, 'face', atHead({ cast: 'down', edge: 'down', grp: 'head', dim: -0.2 }));       // 顔は、どちらを向いても明るく保つ
    if (art.beard) push(art.beard.locks ? tufts(art.beard) : art.beard, 'ball', atHead({ cast: 'down', edge: 'down', grp: 'head', shear: art.beard.locks ? null : hang(art.beard) }));
    push(tufts(art.hair), 'head', atHead({ cast: 'down', edge: 'down', grp: 'head' }));
    if (art.hair.rows) push(art.hair, 'head', atHead({ cast: 'down', edge: 'down', grp: 'head', shear: hang(art.hair) }));
    /* 目は前髪より手前。小さい絵では、目が隠れると顔が読めない */
    if (!ch.plain) push(Eye.part(), 'face', atHead({ grp: 'head' }));
    push(art.hat, 'hat', atHead({ cast: 'down', edge: 'down', grp: 'head' }));
    flush(groups.top);
    L.forEach(function (q) { q[1].cx = 16; q[1].sx = q[1].dx || 0; });
    return L;
  }

  /* 1コマを絵にする。fr は motion.js が作ったコマ。o.stage 描く途中の段階 */
  function render(ch, fr, o) {
    o = o || {};
    var opt = { w: SIZE.w, h: SIZE.h, ox: SIZE.ox, oy: SIZE.oy, stage: o.stage, raw: o.raw };
    if (ch.monster) { opt.flip = fr.d < 0; opt.clear = ch.clear; opt.k = Teki.K; return Dot.render(ch.layers(fr.m, limb), ch.colors, opt); }
    opt.flip = fr.d < 0; return Dot.render(build(ch, fr), ch.colors, opt);      // 左向きは、できた右向きの絵の裏返し
  }
  /* 動いている絵の1コマ。1秒60コマで動かすと、斜めの手足や影の境目で「1コマだけ色が変わって、すぐ戻る」ドットが出て、細かくちらついて見える。
     前と次のコマが同じ色で、このコマだけ違うドットを、前後の色に合わせる。手や武器が速く動いている所（2コマで5ドットより速い）では、残像が消えてしまうので何もしない。
     描いた下描きは72枚まで覚えておくので、人と敵が交互に動いていても、順に見ていく間は1コマにつき1回しか描かない */
  var near = [];
  function draft(ch, clip, i) {
    for (var j = 0; j < near.length; j++) if (near[j].clip === clip && near[j].i === i) return near[j].o;
    var o = render(ch, clip.frames[i], { raw: true }); near.unshift({ clip: clip, i: i, o: o }); if (near.length > 72) near.pop(); return o;
  }
  function quick(a, b) {
    var A = a.K, C = b.K, most = 0; if (!A || !C) return false;
    [[A.armR.H, C.armR.H], [A.armL.H, C.armL.H], [A.legR.A, C.legR.A], [A.legL.A, C.legL.A]].forEach(function (q) { most = Math.max(most, Math.hypot(q[0][0] - q[1][0], q[0][2] - q[1][2])); });
    return most > 5 || a.p.weapon && b.p.weapon && Math.abs(a.p.weapon[0] - b.p.weapon[0]) > 14;
  }
  /* st は、画面に見せるコマの間隔。1つおきに見せる動きなら 2 を渡し、見せるコマどうしで比べる（見せないコマは描かなくて済む） */
  function steady(ch, clip, i, st) {
    st = st || 1; var F = clip.frames, n = F.length, p = i - st, q = i + st; if (clip.loop) { p = p < 0 ? n - 1 - (n - 1) % st : p; q = q >= n ? 0 : q; } var o = draft(ch, clip, i); if (n < 3 || p < 0 || q >= n || quick(F[p], F[q])) return o;
    var A = draft(ch, clip, p), C = draft(ch, clip, q), a = new Uint32Array(A.color.data.buffer), c = new Uint32Array(C.color.data.buffer), b = new Uint32Array(o.color.data.buffer), an = new Uint32Array(A.normal.data.buffer), bn = new Uint32Array(o.normal.data.buffer), out = null, on = null;
    for (var k = 0; k < b.length; k++) if (a[k] === c[k] && b[k] !== a[k]) { if (!out) { out = new Uint32Array(b); on = new Uint32Array(bn); } out[k] = a[k]; on[k] = an[k]; }
    if (!out) return o; var w = o.color.width, h = o.color.height; return { color: new ImageData(new Uint8ClampedArray(out.buffer), w, h), normal: new ImageData(new Uint8ClampedArray(on.buffer), w, h) };
  }
  /* 効果を付ける場所。足元の真ん中を [0, 0] とした [右が正, 上が正]（ドット）。効果そのものはここでは描かない。
     tip 武器の先（弓は矢の出る所、銃は銃口）、right 右手、left 左手、hand 武器の手、shield 盾（無ければ null）、chest 胸、head 頭、angle 武器の向き（度。0 が真上）
     乗り物の人だけ: nose 前輪の先、back 後輪が地面に着く所 */
  function sockets(ch, fr) {
    var K = fr.K, w = ch.battle && ch.battle.weapon, o = {}, main = K.armR, other = K.armL;
    function at(v) { return [v[0] * fr.d, v[2]]; }
    o.right = at(K.armR.H); o.left = at(K.armL.H); o.hand = at(main.H); o.chest = at(K.chest); o.head = [K.head[0] * fr.d, K.head[2] + 8]; o.tip = null; o.angle = 0; o.shield = K.dir && ch.battle && ch.battle.shield ? at(other.H) : null;
    if (ch.ride) { var b = (fr.p.bike || [0, 0])[1], q = b * Math.PI / 180, W = WHEEL, up = W.tip(b), L = W.front - W.rear; o.nose = [(W.rear + L * Math.cos(q) + W.r) * fr.d, W.r + L * Math.sin(q) + up]; o.back = [W.rear * fr.d, up]; }
    if (K.dir && w) {
      var h = w.bow ? other.H : main.H, u = w.bow ? [K.dir[2], 0, -K.dir[0]] : K.dir, n = (w.reach || w.grip[1]) - (fr.p.slide || 0);
      o.tip = [(h[0] + u[0] * n) * fr.d, h[2] + u[2] * n]; o.angle = Math.atan2(u[0], u[2]) * 180 / Math.PI * fr.d;
    }
    return o;
  }
  return { SIZE: SIZE, WHEEL: WHEEL, screen: screen, render: render, steady: steady, sockets: sockets };
})();
