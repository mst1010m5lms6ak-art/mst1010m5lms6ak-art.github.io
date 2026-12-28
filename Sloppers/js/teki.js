/* 敵の共通の道具。敵は1匹につき1つのファイル（js/teki-名前.js）に全部書き、TEKI に足す。
   新しい敵の作り方は 描き方の手引き.md の18章。見本は teki-slime.js。

   1匹に書く物
     name, monster: true
     size    { wide, tall } 立っている時の、体の横幅と高さ（ドット）。当たりの計算（atari.js）も、この横幅を使う
     colors  人と同じ書き方の色
     rest    姿勢の数字の、普段の値
     moves   決めの姿勢。rest から変える数字だけを書く。数字の名前は自由（up 浮く高さ、shut 目を閉じる、だけは共通。up が効くのは fly: true と書いた、いつも飛んでいる敵だけ）
     soft    ばねで遅れて揺れる数字
     clips   stand 待機 / move 移動 / attack 攻撃 / hurt 被弾 の4つ。keys は [秒, 姿勢の名前]。rate は1秒のコマ数（書かなければ30）
             move の go は { far 1回で進む距離（16ドットで1）, beats [[進み始め, 進み終わり], ...] }。attack の marks.hit は当たる瞬間。
             step は、その間に足や羽を動かす回数。layers の m.step が 0 からその数まで増える
     layers  function (m, limb)。その時の数字 m から、重ねる部品の一覧を返す。右向きだけを書く。左向きは、できた絵が自動で裏返る
   決まり: 口・鼻・頬の点を描かない。火花・光・跡を描かない。光はいつも画面の左上から（裏返しても、丸みの影は自動で左上になる） */
var TEKI = [];
var Teki = (function () {
  'use strict';
  function hyp(x, y) { return Math.sqrt(x * x + y * y); }      // Math.hypot は遅い。1コマに何万回も呼ぶので、自分で書く
  var GAIN = [0, -0.61, -0.40, 0.06, 0.55, 1.25];                   // 段ごとの、面を光へ向ける割合（dot.js の段の切れ目に合わせてある）
  var FOOT = 45.5;                                            // 地面。設計図の行で数えた、足の裏の線
  /* 細かさ。敵は、人の半分の大きさのドットで描く。だから、同じ大きさのまま、縦横2倍（全部で4倍）のドットを使える。
     場所と長さは、どの道具でも「人のドット」で数える（45.5 が地面、15.5 が真ん中）。できる点の並びだけが、細かいドットになる。
     fine は人のドットの場所 → 細かいドットの番号、unit はその逆 */
  var K = 2; function fine(v) { return v * K + (K - 1) / 2; } function unit(p) { return (p - (K - 1) / 2) / K; }

  /* 丸い体。ゼリー、袋、岩、玉、傘など。1ドットずつ、体の中の位置から文字と丸みを決める。
     o.x 真ん中 / o.wide, o.tall 横幅と高さ / o.z 地面からの高さ / o.squash 縦の伸び（1 が普段。横は同じだけ逆に変わるので、面積が変わらない）
     o.lean 上の端が前へ倒れる長さ / o.bulge 正なら下ぶくれ、負なら上ぶくれ / o.top 頭の平たさ（2 で丸、大きいほど箱に近い） / o.tuck 裾のすぼみ
     o.letter(n, u) 文字を返す。n は左端 -1〜右端 1、u は下 0〜上 1（書かなければ全部 a）。'' を返した所は抜ける。影は丸みから自動で付く
     o.tone(n, u) 透ける物・光る物だけに使う。丸みの影をやめて、明るさの段を 1（深い影）2（影）3（普段）4（明るい）5（一番明るい）で直接決める。2.5 のような間の数も使える。
     返り値の at(n, u) は、体の中の場所を [x, y] で返す。目や模様をここに置けば、体と一緒に伸び縮みする */
  function blob(o) {
    var s = o.squash || 1, H = o.tall * s, W = o.wide / 2 / s, lean = o.lean || 0, z0 = o.z || 0, top = o.top || 2.3, tuck = o.tuck === undefined ? 0.12 : o.tuck, dots = [];
    function half(u) { var b = Math.max(0, 1 - u / 0.16); return W * Math.sqrt(Math.max(0, 1 - Math.pow(u, top))) * (1 - tuck * b * b) * (1 + (o.bulge || 0) * (1 - 2 * u)); }
    function mid(u) { return o.x + lean * Math.pow(Math.max(0, u), 1.4); }
    for (var y = Math.floor(fine(FOOT - z0 - H)); y <= fine(FOOT - z0); y++) {
      var u = (FOOT - z0 - unit(y)) / H; if (u <= 0 || u >= 1) continue; var w = half(u), c = mid(u); if (u > 0.9 && w < 1.6 / K) continue;      // てっぺんに1ドットだけ飛び出すのを防ぐ
      for (var x = Math.ceil(fine(c - w)); x <= fine(c + w); x++) {
        var n = (unit(x) - c) / (w + 0.35 / K), l = o.letter ? o.letter(n, u) : 'a'; if (!l) continue;
        if (o.tone) { var q = o.tone(n, u), g = GAIN[q | 0] + ((GAIN[(q | 0) + 1] || 1.25) - GAIN[q | 0]) * (q % 1); dots.push([x, y, l, -0.177 * g, -0.984 * g]); }
        else dots.push([x, y, l, n * 0.95, u > 0.34 ? -(u - 0.34) / 0.66 * 0.86 : (0.34 - u) / 0.34 * 0.5]);
      }
    }
    return { dots: dots, at: function (n, u) { return [mid(u) + n * half(u), FOOT - z0 - u * H]; } };
  }
  /* 平たい物。羽、葉、花びら、ひれ、耳など。a 付け根 / b 先 / wide 一番広い所の幅 / belly 一番広い所（0 付け根〜1 先。書かなければ 0.62）
     letter(t, n) 文字を返す。t は付け根 0〜先 1、n は幅の -1〜1。筋や縁の色に使う（書かなければ全部 a）。'' を返した所は抜ける */
  function leaf(a, b, wide, letter, belly) {
    var dx = b[0] - a[0], dy = b[1] - a[1], L = Math.max(1, hyp(dx, dy)), ux = dx / L, uy = dy / L, k = Math.log(0.5) / Math.log(belly || 0.62), dots = [], R = wide / 2 + 1;
    for (var py = Math.floor(fine(Math.min(a[1], b[1]) - R)); py <= fine(Math.max(a[1], b[1]) + R); py++) for (var px = Math.floor(fine(Math.min(a[0], b[0]) - R)); px <= fine(Math.max(a[0], b[0]) + R); px++) {
      var x = unit(px), y = unit(py), t = ((x - a[0]) * ux + (y - a[1]) * uy) / L; if (t < 0 || t > 1) continue; var h = wide / 2 * Math.pow(Math.sin(Math.PI * Math.pow(t, k)), 0.7) + 0.4, n = ((x - a[0]) * -uy + (y - a[1]) * ux) / h; if (Math.abs(n) > 1) continue;
      var l = letter ? letter(t, n) : 'a'; if (l) dots.push([px, py, l, -uy * n * 0.45, ux * n * 0.45 - 0.35]);
    }
    return { dots: dots };
  }
  /* 足の運び。step は m.step、n は何本目か（奇数と偶数で半歩ずれる）、long は歩幅。返り値 [前後のずれ, 上げる高さ]。step が無い時は [0, 0] */
  function pace(step, n, long) { if (step === null) return [0, 0]; var a = 2 * Math.PI * (step + (n % 2) / 2); return [Math.cos(a) * long, Math.max(0, -Math.sin(a)) * long * 0.9]; }
  /* 先へ行くほど細くなる、曲がった管。首、しっぽ、たこの足、触手など。
     pts 通る点 [[x, y], ...]（なめらかにつなぐ） / r 太さの半分 [付け根, ..., 先]（間は等しく割りふる）
     letter(t, n, a, r) 文字を返す。t は付け根 0〜先 1、n は幅の -1〜1（進む向きの左が負。右へ伸びる管なら上が -1、下が 1）、a は付け根からの長さ、r は真ん中からの長さ（人のドット）。'' を返した所は抜ける
     返り値の at(t) は、その場所と向き [x, y, 向きx, 向きy] */
  /* 計算用の紙。1コマに何十回も呼ばれるので、入れ物は使い回す。GX GY は、コマの外へ少し出る分 */
  var GW = 448, GX = 128, GH = 400, GY = 128, bd = new Float64Array(GW * GH), bt = new Float64Array(GW * GH), bn = new Float64Array(GW * GH), bx = new Float64Array(GW * GH), by = new Float64Array(GW * GH), stamp = new Int32Array(GW * GH), turn = 0;
  function tube(pts, r, letter) {
    var P = [], N = pts.length - 1, order = [], dots = [], i, k;
    function cat(a, b, c, d, u) { return 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u); }
    function at(t) {
      var q = Math.min(N - 1e-6, Math.max(0, t * N)), j = Math.floor(q), u = q - j, p = pts[Math.max(0, j - 1)], s = pts[j], e = pts[j + 1], z = pts[Math.min(N, j + 2)], v = Math.min(1, u + 0.02), w = Math.max(0, u - 0.02);
      var dx = cat(p[0], s[0], e[0], z[0], v) - cat(p[0], s[0], e[0], z[0], w), dy = cat(p[1], s[1], e[1], z[1], v) - cat(p[1], s[1], e[1], z[1], w), l = hyp(dx, dy) || 1; return [cat(p[0], s[0], e[0], z[0], u), cat(p[1], s[1], e[1], z[1], u), dx / l, dy / l];
    }
    function thick(t) { var q = Math.min(r.length - 1 - 1e-6, t * (r.length - 1)), j = Math.floor(q); return r.length < 2 ? r[0] : r[j] + (r[j + 1] - r[j]) * (q - j); }
    for (i = 0, k = 0; i < N; i++) k += hyp(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    var S = Math.max(4, Math.ceil(k * K * 1.4)); turn++;
    for (i = 0; i <= S; i++) {
      var t = i / S, c = at(t), w = (thick(t) + 0.15) * K; c[0] = fine(c[0]); c[1] = fine(c[1]); for (var y = Math.ceil(c[1] - w); y <= c[1] + w; y++) for (var x = Math.ceil(c[0] - w); x <= c[0] + w; x++) {
        var ox = x - c[0], oy = y - c[1], d = Math.sqrt(ox * ox + oy * oy) / w, g = (y + GY) * GW + x + GX; if (d > 1 || x < -GX || x >= GW - GX || y < -GY || y >= GH - GY) continue;
        if (stamp[g] !== turn) { stamp[g] = turn; order.push(g); } else if (d >= bd[g]) continue; bd[g] = d; bt[g] = t; bn[g] = (ox * -c[3] + oy * c[2]) / w; bx[g] = c[2]; by[g] = c[3];
      }
    }
    for (i = 0; i < order.length; i++) { g = order[i]; var n = bn[g], ch = letter ? letter(bt[g], n, bt[g] * k, n * (thick(bt[g]) + 0.15)) : 'a'; if (ch) dots.push([g % GW - GX, Math.floor(g / GW) - GY, ch, -by[g] * n * 0.95, bx[g] * n * 0.95 - 0.08]); }
    return { dots: dots, at: at };
  }
  /* 骨のある翼。こうもりや竜の羽。s 肩 / w 手首 / tips 指の先の並び（前から後ろへ） / back 膜が胴に付く所
     letter(骨の上か, 何枚目の膜か, 手首からの遠さ 0〜1, 腕の骨か, 膜の中の場所 0〜1（となりの指から、次の指まで）) 文字を返す。指と指の間の縁は、内側へ丸くえぐれ、膜は風をはらんで丸くたるむ */
  function wing(s, w, tips, back, letter) {
    var edge = [], all = [s, w].concat(tips, [back]), dots = [], ring = [s, w], i, j;
    tips.concat([back]).forEach(function (p, n, l) {
      if (n) for (j = 1; j < 6; j++) { var a = l[n - 1], u = j / 6, m = [(a[0] + p[0]) / 2 + (w[0] - (a[0] + p[0]) / 2) * 0.24, (a[1] + p[1]) / 2 + (w[1] - (a[1] + p[1]) / 2) * 0.24]; ring.push([0, 1].map(function (k) { return (1 - u) * (1 - u) * a[k] + 2 * u * (1 - u) * m[k] + u * u * p[k]; })); }
      ring.push(p);
    });
    /* 膜の中か。1行ごとに、縁と交わる場所を先に出しておく */
    function cross(y) { var c = []; for (i = 0, j = ring.length - 1; i < ring.length; j = i++) { var a = ring[i], b = ring[j]; if (a[1] > y !== b[1] > y) c.push((b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]); } return c; }
    function near(a, b, x, y) { var dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return hyp(x - a[0] - dx * t, y - a[1] - dy * t); }
    function across(a, b, x, y, r) { var dx = b[0] - a[0], dy = b[1] - a[1], l = hyp(dx, dy) || 1, n = ((x - a[0]) * -dy + (y - a[1]) * dx) / l / r * 0.85; return [-dy / l * n, dx / l * n - 0.05]; }
    function round(a) { return a - 2 * Math.PI * Math.floor(a / (2 * Math.PI) + 0.5); }
    var aim = tips.map(function (p) { return Math.atan2(p[1] - w[1], p[0] - w[0]); }), back0 = round(aim[0] - Math.atan2(back[1] - w[1], back[0] - w[0])) < 0;
    var xs = all.map(function (p) { return p[0]; }), ys = all.map(function (p) { return p[1]; });
    var ends = aim.concat([Math.atan2(back[1] - w[1], back[0] - w[0])]), x1 = fine(Math.max.apply(0, xs) + 1), y1 = fine(Math.max.apply(0, ys) + 1);
    for (var py = Math.floor(fine(Math.min.apply(0, ys) - 1)); py <= y1; py++) { var row = cross(unit(py)); for (var px = Math.floor(fine(Math.min.apply(0, xs) - 1)); px <= x1; px++) {
      var x = unit(px), y = unit(py);
      var arm = near(s, w, x, y) < 1.3, bn = null; if (arm) bn = across(s, w, x, y, 1.3); else for (i = tips.length - 1; i >= 0 && !bn; i--) { var th = 0.80 - 0.42 * Math.min(1, hyp(x - w[0], y - w[1]) / 24); if (near(w, tips[i], x, y) < th) bn = across(w, tips[i], x, y, th); }      // 骨は丸い棒。指の骨は、先へ行くほど細い
      var bone = !!bn; if (!bone) { var c = false; for (i = 0; i < row.length; i++) if (x < row[i]) c = !c; if (!c) continue; }
      var ang = Math.atan2(y - w[1], x - w[0]), nth = 0; for (i = 0; i < tips.length; i++) if (round(aim[i] - ang) < 0 === back0) nth = i;
      var far = Math.min(1, hyp(x - w[0], y - w[1]) / 24), q = Math.max(0, Math.min(1, Math.abs(round(ang - ends[nth])) / Math.max(0.05, Math.abs(round(ends[nth + 1] - ends[nth]))))), l = letter(bone, nth, far, arm, q); if (l) dots.push([px, py, l, bone ? bn[0] : (q - 0.45) * 1.1, bone ? bn[1] : 0.10 + (q - 0.5) * 0.3]);
    } }
    return { dots: dots };
  }
  /* ===== 斜め向きと、重ねる順 =====
     敵は、真横も真正面も向かない。体の部位を、敵から見た立体の場所 [f 前, r 手前（敵の右）, u 高さ] で書き、yaw 度だけこちらへ向けて画面に写す。
     yaw は 0 が真横、90 が真正面。普段は 40 前後、攻撃で相手へ向き直っても 26 より横は向かせない。
     返り値 [画面の x, 画面の y, 奥行き d]。d は大きいほど手前。手前の足ほど下の行に着くので、4本の足が地面に散らばって見える
       o.x 真ん中の列（書かなければ 15.5） / o.near 一番手前に着く足の d（その足の裏が、地面の行になる） */
  function space(yaw, o) {
    o = o || {}; var c = Math.cos(yaw * Math.PI / 180), s = Math.sin(yaw * Math.PI / 180), x0 = o.x === undefined ? 15.5 : o.x, near = o.near || 0;
    return function (f, r, u) { var d = f * s + r * c; return [x0 + f * c - r * s, 44.6 - u + (d - near) * 0.2, d]; };
  }
  /* 部位を集めて、奥から手前の順に並べる。add(奥行き, 部品, 重ね方)。奥行きは、数字か、space が返した点の並び（平均を使う）。
     同じ奥行きなら、足した順。どれを先に描くかを人が決めないので、姿勢が変わって前後が入れ替わっても、重なりが狂わない */
  function pile() {
    var P = [], n = 0;
    return { add: function (d, part, o) { if (Array.isArray(d)) d = d.reduce(function (s, p) { return s + p[2]; }, 0) / d.length; P.push([d, n++, part, o || {}]); return part; },
      list: function () { return P.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).map(function (q) { return [q[2], q[3]]; }); } };
  }
  /* まっすぐな棒。機械の腕や脚に使う。pts は折れ線の点、r は太さの半分（数字か、点ごとの並び）。letter(a, n) 文字を返す。a は付け根からの長さ、n は幅の -1〜1 */
  function bar(pts, r, letter) {
    var dots = [], xs = pts.map(function (p) { return p[0]; }), ys = pts.map(function (p) { return p[1]; }), m = Math.max.apply(0, [].concat(r)) + 1, len = [0], i;
    for (i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.max(0.01, hyp(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])));
    for (var py = Math.floor(fine(Math.min.apply(0, ys) - m)); py <= fine(Math.max.apply(0, ys) + m); py++) for (var px = Math.floor(fine(Math.min.apply(0, xs) - m)); px <= fine(Math.max.apply(0, xs) + m); px++) {
      var x = unit(px), y = unit(py), best = null;
      for (i = 1; i < pts.length; i++) { var a = pts[i - 1], L = len[i] - len[i - 1], ux = (pts[i][0] - a[0]) / L, uy = (pts[i][1] - a[1]) / L, t = Math.max(0, Math.min(L, (x - a[0]) * ux + (y - a[1]) * uy)), ox = x - a[0] - ux * t, oy = y - a[1] - uy * t, R = r.length ? r[i - 1] + (r[i] - r[i - 1]) * t / L : r, q = hyp(ox, oy) / R; if (q <= 1 && (!best || q < best[0])) best = [q, len[i - 1] + t, ox / R, oy / R, (ox * -uy + oy * ux) / R]; }
      if (best) { var l = letter ? letter(best[1], best[4]) : 'a'; if (l) dots.push([px, py, l, best[2] * 0.95, best[3] * 0.95]); }
    }
    return { dots: dots };
  }
  /* 式で描く板。箱の胴やこぶしなど、角のある硬い物に使う。p は真ん中の場所、w, h は横幅と高さ（人のドット）。
     pen(x, y) は、真ん中を 0 とした場所から、[文字, 右向き, 下向き]（面の向き。書かなければ正面）を返す。何も返さない所は抜ける */
  function plate(p, w, h, pen) {
    var dots = [], x0 = Math.round(fine(p[0] - w / 2 + 0.5) - 0.5), y0 = Math.round(fine(p[1] - h / 2 + 0.5) - 0.5), W = Math.round(w * K), H = Math.round(h * K);
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) { var q = pen((x + 0.5 - W / 2) / K, (y + 0.5 - H / 2) / K); if (q) dots.push([x0 + x, y0 + y, q[0], q[1] || 0, q[2] || 0]); }
    return { dots: dots };
  }

  /* うろこ。a は体にそった長さ、r は横の長さ、s は1枚の大きさ（人のドット）。1 光を受ける所 / -1 重なりの影 / 0 ほか。1列ごとに半分ずらして、瓦のように並べる */
  function scale(a, r, s) { var row = Math.floor(a / s), t = a / s - row, u = r / s + (row & 1) * 0.5; u -= Math.floor(u); var d = hyp((u - 0.5) * 1.9, t); return d > 0.86 ? -1 : t < 0.42 && Math.abs(u - 0.42) < 0.24 ? 1 : 0; }
  /* 地面へ沈める。d ドット下げる。地面より下は、dot.js が描かない */
  function sink(L, d) { d = Math.round(d * K); if (d) L.forEach(function (q) { q[1] = q[1] || {}; q[1].dy = (q[1].dy || 0) + d; }); return L; }
  /* a から b へ、k だけ寄せる。点の並びにも使える */
  function mix(a, b, k) { return Array.isArray(a) ? a.map(function (v, i) { return mix(v, b[i], k); }) : a + (b - a) * k; }

  /* 文字の設計図を、置きたい場所 p を真ん中にして置く。設計図の1文字は、細かいドット1つ */
  function stick(rows, p) { return { x: Math.round(fine(p[0]) - (rows[0].length - 1) / 2), y: Math.round(fine(p[1]) - (rows.length - 1) / 2), rows: rows, shape: 'flat' }; }

  /* 人の細かさで書いた設計図を、敵の細かさ（縦横2倍）に直す。斜めの階段は、となりの文字を見て、かどを1つ丸める（どの文字も増やさない） */
  function fit(part) {
    var R = part.rows, out = [], o = {}, k; for (k in part) o[k] = part[k]; function at(x, y) { return (R[y] || '')[x] || '.'; } var w = Math.max.apply(0, R.map(function (r) { return r.length; }));
    for (var y = 0; y < R.length; y++) { var a = '', b = ''; for (var x = 0; x < w; x++) { var p = at(x, y), u = at(x, y - 1), d = at(x, y + 1), l = at(x - 1, y), r = at(x + 1, y); a += (l === u && l !== d && u !== r ? u : p) + (u === r && u !== l && r !== d ? r : p); b += (d === l && d !== r && l !== u ? l : p) + (r === d && r !== u && d !== l ? r : p); } out.push(a, b); }
    o.rows = out; o.x = part.x * K; o.y = part.y * K; return o;
  }

  return { K: K, hyp: hyp, fit: fit, fine: fine, unit: unit, bar: bar, scale: scale, plate: plate, blob: blob, leaf: leaf, tube: tube, wing: wing, sink: sink, mix: mix, stick: stick, pace: pace, space: space, pile: pile, FOOT: FOOT };
})();