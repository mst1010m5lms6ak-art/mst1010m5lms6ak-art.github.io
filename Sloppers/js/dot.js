/* ドット絵の仕組み。
   文字で書いた部品を重ね、面の向きから明暗を決めて1枚の絵にする。
   絵そのもの（設計図）は chara.js、体の組み立ては pose.js、関節は bone.js にある。
   Dot.draw（歩きの1コマ）は pose.js が入れる。

   明暗の決まり:
     1. 部品ごとに球か筒とみなし、1ドットずつ面の向きを出す
     2. 左上の手前から来る光で、明るさ(0〜1くらい)を出す
     3. 設計図の大文字・影の文字で、束やしわの分だけ明るさを足し引きする
     4. 重なった所の下と横を暗くする
     5. 明るさを5段に切り分ける。中間をぼかさない
     6. 手足と胴の境目は、黒い線ではなく「下の部品を1段暗く」で見せる。肩と股の付け根には境目を付けず、胴とつなげる。
        ほぼ黒の線は、体の外側の輪郭だけ。内側にも引くと、部品をはめた人形に見える */
var Dot = (function () {
  'use strict';

  function hyp(x, y) { return Math.sqrt(x * x + y * y); }      // Math.hypot は遅い
  var W = 32, H = 48;      // 1コマの大きさ
  var FOOT = 45;           // 足の裏が乗る行。全コマ共通

  /* 光の来る向き（左・上・手前）。ほぼ真上の手前から当て、横へはほとんど寄せない。
     左向きの絵は右向きの絵の裏返しなので、横に寄った光だと、左右で光の来る側が逆に見えてしまう */
  var LIGHT = (function (v) { var l = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]); return v.map(function (a) { return a / l; }); })([-0.14, -0.78, 0.61]);

  /* 段の切れ目。明るさがこの値を超えたら次の段になる */
  var CUT = [0.12, 0.44, 0.84, 1.03];

  /* 文字 → [材質, 印]。印は 1:出っ張り 0:ふつう -1:くぼみ 'line':線 */
  var LETTERS = {};
  [['hair', 'Hhij'], ['skin', 'Sstu'], ['main', 'Aabc'], ['sub', 'Ddef'],
   ['pants', 'Ppkq'], ['leather', 'Llmn'], ['metal', 'Ggox'], ['blade', 'VvzZ']].forEach(function (m) {
    LETTERS[m[1][0]] = [m[0], 1]; LETTERS[m[1][1]] = [m[0], 0];
    LETTERS[m[1][2]] = [m[0], -1]; LETTERS[m[1][3]] = [m[0], 'line'];
  });
  LETTERS.E = ['eye', 'E']; LETTERS.y = ['eye', 'y']; LETTERS.Y = ['eye', 'Y']; LETTERS.I = ['eye', 'I']; LETTERS.w = ['eye', 'w'];
  LETTERS.T = ['thread', 0];                             // 弓の弦。1ドットの線なので、輪郭を付けない

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  function hsb(h, s, b) {
    h = ((h % 360) + 360) % 360; s = clamp(s, 0, 1); b = clamp(b, 0, 1);
    function f(n) { var k = (n + h / 60) % 6; return b - b * s * Math.max(0, Math.min(k, 4 - k, 1)); }
    // 真っ黒と真っ白は使わない（下限24、上限246）
    return [f(5), f(3), f(1)].map(function (v) { return clamp(Math.round(v * 255), 24, 246); });
  }

  /* 色相を目標へ近い回りで、最大 step 度だけ寄せる */
  function lean(h, target, step) {
    var d = ((target - h + 540) % 360) - 180;
    return h + clamp(d, -step, step);
  }

  /* 基本色1つから6段を作る。0:線 1:深い影 2:影 3:基本 4:明るい 5:光 */
  function ramp(c) {
    var h = c[0], s = c[1] / 100, b = c[2] / 100;
    return [
      hsb(lean(h, 265, 30), s * 0.7 + 0.14, b * 0.13 + 0.075),
      hsb(lean(h, 265, 26), s * 0.95 + 0.17, b * 0.36 + 0.02),
      hsb(lean(h, 265, 14), s + 0.11, b * 0.65),
      hsb(h, s, b),
      hsb(lean(h, 52, 10), s * 0.80, b + (1 - b) * 0.40),
      hsb(lean(h, 52, 16), s * 0.42, b + (1 - b) * 0.80)
    ];
  }

  function palette(colors) {
    var p = {}, k, sk = colors.skin;
    for (k in colors) p[k] = ramp(colors[k]);
    if (!p.blade) p.blade = ramp([212, 12, 74]);
    p.thread = ramp([44, 18, 88]);
    // 肌の影だけは青へ寄せず、赤みへ寄せる。青へ寄せると顔色が悪く見える
    p.skin[1] = hsb(sk[0] - 14, sk[1] / 100 + 0.26, sk[2] / 100 * 0.60);
    p.skin[2] = hsb(sk[0] - 7, sk[1] / 100 + 0.14, sk[2] / 100 * 0.83);
    /* 髪の一番明るい段は、少し抑える。白に近いと、光の輪が1列ずつの白い筋に見え、わらの束のようになる */
    if (p.hair) p.hair[5] = p.hair[5].map(function (v, i) { return Math.round(v * 0.55 + p.hair[4][i] * 0.45); });
    /* 目。E まつげと瞳の上（髪の濃い色へ寄せる）、Y 奥の瞳、y 敵だけが使う中間の瞳、I 瞳の明るい所、w 白目 */
    var ey = colors.eye, hr = colors.hair || ey, dark = hsb(lean(hr[0], 345, 12), 0.5, 0.16);
    p.eye = { E: dark, Y: hsb(ey[0], Math.min(1, ey[1] / 100 * 0.9 + 0.18), 0.40), y: hsb(ey[0], ey[1] / 100 + 0.12, 0.62), I: hsb(ey[0], Math.min(1, ey[1] / 100 * 0.85 + 0.12), 0.84), w: [246, 246, 246] };
    return p;
  }

  /* 書き間違いを言葉で返す。無ければ空の配列 */
  function check(part) {
    var out = [];
    part.rows.forEach(function (r, y) {
      r.split('').forEach(function (ch, x) {
        if (ch !== '.' && !LETTERS[ch]) out.push((y + 1) + '行' + (x + 1) + '文字目の「' + ch + '」は使えない文字');
      });
    });
    return out;
  }

  /* ===== 面の向き =====
     x,y はコマの中の位置、a,b は同じ行でつながっている左端と右端、
     t は部品の上端からの割合(0〜1)。返すのは [右向き, 下向き] */
  function tube(x, a, b) { return ((x + 0.5) - (a + b + 1) / 2) / ((b - a + 1) / 2 + 0.35); }
  var SHAPES = {
    // 頭。1つの大きな球。下半分は落ち込みを弱める
    head: function (x, y, a, b, t, cx) {
      var u = (x + 0.5 - cx) / 8.4, v = (y + 0.5 - 17) / 8.6;
      if (y > 21 && b - a < 6 || y > 24 && b - a < 11) return [tube(x, a, b) * 0.85, 0];   // 肩へ垂れた束や結んだ先は筒
      return [u, v > 0 ? v * 0.55 : v];
    },
    face: function (x, y, a, b, t, cx) { var u = (x + 0.5 - cx) / 6.2; return [u * Math.abs(u) * 0.72, (y - 19) / 10]; },
    // 胴。胸は上を向き、腰から裾へ向かって下を向く
    body: function (x, y, a, b, t) { return [tube(x, a, b) * 0.92, t < 0.12 ? -0.62 : t < 0.42 ? -0.22 : 0.10 + t * 0.12]; },
    limb: function (x, y, a, b, t) { return [tube(x, a, b), t < 0.16 ? -0.55 : 0.16 * t]; },
    // 帽子。上は細い筒、つばは上を向いた円盤
    hat: function (x, y, a, b, t) { return b - a > 13 ? [tube(x, a, b) * 0.22 + (t - 0.86) * 1.4, -0.45] : [tube(x, a, b), -0.25]; },
    ball: function (x, y, a, b, t) { return [tube(x, a, b) * 0.9, (t - 0.45) * 1.5]; },
    flat: function (x, y, a, b, t) { return [0.25, 0.10]; }
  };

  /* ox,oy はコマの左と上に足した余白。余白が無ければ 32×48 のまま。
     k は細かさ。1 が人、2 が敵。2 なら、同じ大きさの絵を、縦横2倍の数のドットで描く。w,h,ox,oy は 1 の時の数で渡す */
  function newBuf(o) {
    var k = o.k || 1, w = (o.w || W) * k, h = (o.h || H) * k, n = w * h;
    return { k: k, w: w, h: h, ox: (o.ox || 0) * k, oy: (o.oy || 0) * k, foot: (FOOT + 1 + (o.oy || 0)) * k - 1,
      mat: new Array(n).fill(null), mark: new Array(n).fill(0), id: new Int16Array(n),
      grp: new Array(n).fill(null), nx: new Float32Array(n), ny: new Float32Array(n), cast: new Float32Array(n), dim: new Float32Array(n), seam: new Int32Array(n).fill(-1), count: 0 };
  }

  var JOIN = 2.8;          // 肩や股の付け根から、この長さ（ドット）までは、境目も影も付けず、胴の丸みとつなげる

  /* 部品を1枚重ねる。部品は rows（文字の設計図）か、dots（[x, y, 文字, 右向き, 下向き, 付け根からの長さ] の一覧。関節で動く腕など）。
     o.dx,o.dy ずらす / o.flip この部品だけ左右反転 / o.dim 奥の手足を暗く / o.shape 丸みの種類 / o.join 付け根を胴とつなげる /
     o.fx,o.fy 1ドットに満たないずれ。位置は変えず、丸みの影だけを先に動かす /
     o.cast 'down' 下に影 'all' 横にも影。いつも右向きを描く。左向きは、できた絵を render が裏返す */
  var LI = [], LM = [], LK = [], LX = [], LY = [], LN = [], HITS = [];       // 重ねる部品のドットの一覧（場所、材質、印、面の向きの横と縦、付け根か）。1ドットごとに小さな配列を作ると遅いので、使い回す
  var ON = new Int32Array(0), ADD = new Float64Array(0), turn = 0;      // 計算用の紙。部品ごとに作り直さず、番号（turn）を変えて使い回す
  function stamp(buf, part, o) {
    if (ON.length < buf.w * (buf.h + 6)) { ON = new Int32Array(buf.w * (buf.h + 6)); ADD = new Float64Array(ON.length); }
    var on = ON, me = ++turn, size = 0, id = ++buf.count, w = buf.w, mats = buf.mat, foot = buf.foot, box = buf.ox, boy = buf.oy;
    var flip = !!o.flip, cx = o.cx || 16;
    function dot(x, y, ch, nx, ny, root) {
      var px = x + box, py = y + boy, L = LETTERS[ch];
      if (!L || px < 0 || px >= w || py < 0 || py > foot) return;
      var i = py * w + px; if (on[i] === me) return;
      var m = part.mat || L[0], near = o.join && root < JOIN;
      if (near && buf.mat[i] === m) { var k = root / JOIN; nx = buf.nx[i] + (nx - buf.nx[i]) * k; ny = buf.ny[i] + (ny - buf.ny[i]) * k; }      // 肩の丸みを、胴の丸みから少しずつ腕の丸みへ変える
      on[i] = me; LI[size] = i; LM[size] = m; LK[size] = L[1]; LX[size] = nx; LY[size] = ny; LN[size++] = near;
    }
    if (part.dots) {
      var D = part.dots, dx = o.dx || 0, dy = o.dy || 0;
      for (var e = 0; e < D.length; e++) { var d = D[e]; if (flip) dot(W - 1 - d[0] - dx, d[1] + dy, d[2], -d[3], d[4], d[5]); else dot(d[0] + dx, d[1] + dy, d[2], d[3], d[4], d[5]); }
    } else {
      var rows = part.rows, shape = SHAPES[part.shape || o.shape || 'body'];
      rows.forEach(function (r, y) {
        for (var x = 0; x < r.length; x++) {
          if (!LETTERS[r[x]]) continue;
          var a = x, b = x;                          // 同じ行でつながっている端
          while (a > 0 && LETTERS[r[a - 1]]) a--;
          while (b < r.length - 1 && LETTERS[r[b + 1]]) b++;
          var l = part.x + (o.dx || 0), px = l + x, pa = l + a, pb = l + b, py = part.y + y;
          if (o.shear) { var k = o.shear(y); px += k; pa += k; pb += k; }     // 前傾。行ごとに横へずらす
          if (flip) { px = W - 1 - px; var q = pa; pa = W - 1 - pb; pb = W - 1 - q; }
          var n = shape(px - (o.fx || 0), py - (o.fy || 0), pa, pb, rows.length > 1 ? clamp((y - (o.fy || 0)) / (rows.length - 1), 0, 1) : 0, cx + (o.sx || 0)); dot(px, py + (o.dy || 0), r[x], n[0], n[1]);
        }
      });
    }
    var grp = buf.grp, G = o.grp, p, i, s;
    if (o.cast && part.cast !== false) {
      var add = ADD, hits = 0, all = o.cast === 'all';
      var hit = function (i, v) { if (on[i] === me || !mats[i] || G && grp[i] === G) return; if (!add[i]) HITS[hits++] = i; if (v > add[i]) add[i] = v; };
      var far = buf.k;                                         // 影の長さ。細かい絵では、同じ長さになるように倍にする
      for (p = 0; p < size; p++) {
        if (LN[p]) continue; i = LI[p];
        for (s = 1; s <= far; s++) {
          if (on[i + s * w] !== me) { hit(i + s * w, 0.40); hit(i + (s + far) * w, 0.20); }
          if (all) { hit(i + s, 0.42); hit(i - s, 0.24); }   // 光の反対側ほど濃い
        }
      }
      var cast = buf.cast; for (p = 0; p < hits; p++) { i = HITS[p]; if (add[i] > cast[i]) cast[i] = add[i]; add[i] = 0; }
    }
    /* 境目。同じ材質が重なる所だけ、下の部品を、上の部品より1段暗くする（色が違えば、それだけで分かれて見える）。
       どのドットの下かを覚えておき、段が決まった後で tones() が暗くする */
    if (o.edge) {
      var seam = function (i, from, m) { if (on[i] !== me && mats[i] === m && grp[i] !== G) buf.seam[i] = from; };
      for (p = 0; p < size; p++) { if (LN[p]) continue; i = LI[p]; seam(i + w, i, LM[p]); if (o.edge === 'all') { seam(i + 1, i, LM[p]); seam(i - 1, i, LM[p]); } }
    }
    var name = G || null, dim = o.dim || 0; for (p = 0; p < size; p++) {
      i = LI[p]; grp[i] = name; buf.seam[i] = -1;
      mats[i] = LM[p]; buf.mark[i] = LK[p]; buf.nx[i] = LX[p]; buf.ny[i] = LY[p];
      buf.id[i] = id; buf.cast[i] = 0; buf.dim[i] = dim;
    }
  }


  function normalOf(buf, i) {
    var x = buf.nx[i], y = buf.ny[i], l = hyp(x, y);
    if (l > 0.96) { x *= 0.96 / l; y *= 0.96 / l; }
    return [x, y, Math.sqrt(Math.max(0, 1 - x * x - y * y))];
  }

  /* 全部のドットの面の向きを、1度だけ計算して並べる */
  function units(buf) {
    var N = new Float64Array(buf.w * buf.h * 3);
    for (var i = 0, n = buf.w * buf.h; i < n; i++) { if (!buf.mat[i]) continue; var x = buf.nx[i], y = buf.ny[i], l = hyp(x, y); if (l > 0.96) { x *= 0.96 / l; y *= 0.96 / l; } N[i * 3] = x; N[i * 3 + 1] = y; N[i * 3 + 2] = Math.sqrt(Math.max(0, 1 - x * x - y * y)); }
    return N;
  }

  /* 1ドットの明るさを段にする */
  function toneOf(buf, i, stage) {
    var m = buf.mat[i], k = buf.mark[i];
    if (k === 'line') return 0;
    if (stage < 3) return 3;
    var N = buf.unit, n0 = N[i * 3], v = n0 * LIGHT[0] + N[i * 3 + 1] * LIGHT[1] + N[i * 3 + 2] * LIGHT[2];
    if (m === 'thread') return 3;
    if (m === 'skin') v = 0.64 + (v - 0.62) * 0.78;       // 顔は濁らせない
    v -= clamp(((i % buf.w - buf.ox) / buf.k - 15.5) / 15.5, -1, 1) * 0.07 + buf.dim[i];   // 体全体でも奥側を少し暗く
    if (stage >= 4) {
      if (k === 1) v += 0.28;
      if (k === -1) v -= 0.36;
      // くぼみのすぐ右は光を受ける面。暗い線の隣が明るくなり、束やひだが浮き出る
      if (k === 0 && i % buf.w && buf.id[i - 1] === buf.id[i] && buf.mark[i - 1] === -1) v += 0.20;
    }
    if (stage >= 5) v -= buf.cast[i];
    // 照り返し: 影側の一番端は、地面からの光で1段戻す
    if (n0 > 0.80 && v < CUT[0] && !buf.dim[i]) return 2;
    if (buf.k > 1) { var q = v < CUT[1] ? 1.5 + (v - CUT[0]) / (CUT[1] - CUT[0]) : v < CUT[2] ? 2.5 + (v - CUT[1]) / (CUT[2] - CUT[1]) : 3.5 + (v - CUT[2]) / (CUT[3] - CUT[2]); return clamp(Math.round(q * 2) / 2, 1, 5); }      // 細かい絵は、段と段の間にもう1段ずつ入れて、9段で塗る
    return v > CUT[3] ? 5 : v > CUT[2] ? 4 : v > CUT[1] ? 3 : v > CUT[0] ? 2 : 1;
  }

  /* 段の一覧を作り、1ドットだけ浮いた段を、まわりの段へ合わせる。色の塊が大きくなり、縮めても形が読める */
  function tones(buf, stage) {
    var T = (buf.k > 1 ? new Float32Array(buf.w * buf.h) : new Int8Array(buf.w * buf.h)).fill(-1), out, w = buf.w, i;
    var mats = buf.mat; for (i = 0; i < T.length; i++) { var m = mats[i]; if (m && m !== 'eye') T[i] = toneOf(buf, i, stage); }
    out = T.slice(); if (stage < 4) return out;
    for (i = 0; i < T.length; i++) {
      if (T[i] < 1 || mats[i] === 'metal' || mats[i] === 'blade') continue;
      /* まわりに同じ段が1つでもあれば、浮いていない。ほとんどのドットは、ここで終わる */
      var M = mats[i], t = T[i]; if (T[i - 1] === t && mats[i - 1] === M || T[i + 1] === t && mats[i + 1] === M || T[i - w] === t && mats[i - w] === M || T[i + w] === t && mats[i + w] === M) continue;
      var near = [i - 1, i + 1, i - w, i + w].filter(function (j) { return buf.mat[j] === buf.mat[i] && T[j] > 0; }), n = {}, best = -1;
      if (near.length < 2) continue;
      near.forEach(function (j) { n[T[j]] = (n[T[j]] || 0) + 1; if (best < 0 || n[T[j]] > n[best]) best = T[j]; });
      out[i] = best;
    }
    /* 境目。上の部品が一番暗い時は、上の部品の縁を1段明るくして分ける */
    if (stage >= 5) for (i = 0; i < T.length; i++) {
      var j = buf.seam[i]; if (j < 0 || out[i] < 1 || out[j] < 1) continue;
      if (out[j] === 1) out[j] = 2;
      out[i] = Math.min(out[i], out[j] - 1);
    }
    return out;
  }

  function put(img, i, c) {
    img.data[i * 4] = c[0]; img.data[i * 4 + 1] = c[1]; img.data[i * 4 + 2] = c[2]; img.data[i * 4 + 3] = 255;
  }

  /* 外側の1ドットに輪郭を付ける。色は隣の材質の「線」の色。
     光の当たる上と左は少し明るく、影側はほぼ黒。足の裏の下には付けない */
  function outline(buf, pal, img, nrm, clear) {
    var w = buf.w;
    var full = new Uint8Array(w * buf.h), top = buf.h, low = 0; for (var i = 0; i < full.length; i++) if (buf.mat[i]) { full[i] = buf.mat[i] === 'thread' ? 0 : 1; var row = i / w | 0; if (row < top) top = row; low = row; }
    function solid(i) { return full[i]; }
    for (var y = Math.max(0, top - 1); y <= Math.min(buf.foot, low + 1); y++) for (var x = 0; x < w; x++) {
      var from = -1, lit = 0; i = y * w + x;
      if (full[i] || buf.mat[i]) continue;
      if (y > 0 && solid(i - w)) from = i - w;
      else if (x > 0 && solid(i - 1)) from = i - 1;
      else if (x < w - 1 && solid(i + 1)) { from = i + 1; lit = 0.30; }
      else if (y < buf.h - 1 && solid(i + w)) { from = i + w; lit = 0.45; }
      if (from < 0) continue;
      /* 腕と胴、脚と脚の間の1ドットのすき間。外の輪郭と同じ黒で埋めると部品の縁取りに見えるので、深い影の色にする */
      if (x > 0 && x < w - 1 && solid(i - 1) && solid(i + 1) && buf.grp[i - 1] !== buf.grp[i + 1]) lit = 0.8;
      var m = buf.mat[from]; if (!pal[m] || m === 'eye') m = 'skin';
      var a = pal[m][0], b = pal[m][1];
      if (clear) { a = pal[m][2].map(function (v) { return v * 0.50; }); b = pal[m][2]; }      // 透ける物の縁は、黒くしない。黒い線で囲むと、中が詰まって見える
      put(img, i, a.map(function (v, k) { return Math.round(v + (b[k] - v) * lit); }));
      putNormal(nrm, i, normalOf(buf, from));
    }
  }
  function putNormal(nrm, i, n) { var d = nrm.data, k = i * 4; d[k] = n[0] * 127 + 128; d[k + 1] = n[1] * 127 + 128; d[k + 2] = n[2] * 127 + 128; d[k + 3] = 255; }

  /* 絵と面の向きを、その場で左右に裏返す。面の向きは、横の成分だけ逆にする（舞台の日の光や街灯は、裏返した後の向きで正しく当たる） */
  function mirror(img, nrm) {
    var w = img.width, a = new Uint32Array(img.data.buffer), b = new Uint32Array(nrm.data.buffer), d = nrm.data, x, y, i, j, t;
    for (y = 0; y < img.height; y++) for (x = 0; x < w >> 1; x++) { i = y * w + x; j = y * w + w - 1 - x; t = a[i]; a[i] = a[j]; a[j] = t; t = b[i]; b[i] = b[j]; b[j] = t; }
    for (i = 0; i < d.length; i += 4) if (d[i + 3]) d[i] = 255 - d[i];
  }

  /* 重ねる部品の一覧 [[部品, 重ね方], ...] から絵を作る。o.w,h,ox,oy で余白、o.flip で全体を左向き。左向きは、できた右向きの絵をそのまま裏返す。だから体も服も武器も陰影も、左右で1ドットまで同じ。
     o.raw なら、画用紙を作らずに点の並びのまま { color, normal } を返す（舞台へ直接送る時。速くて、画面の部品も増えない） */
  function render(list, colors, o) {
    var stage = o.stage || 6, buf = newBuf(o), pal = Dot.palette(colors);
    list.forEach(function (p) { stamp(buf, p[0], p[1]); });
    buf.unit = units(buf); var T = tones(buf, stage), img = new ImageData(buf.w, buf.h), nrm = new ImageData(buf.w, buf.h);
    for (var i = 0; i < buf.w * buf.h; i++) {
      var m = buf.mat[i]; if (!m) continue;
      var d = nrm.data, k = i * 4, u = i * 3; d[k] = buf.unit[u] * 127 + 128; d[k + 1] = buf.unit[u + 1] * 127 + 128; d[k + 2] = buf.unit[u + 2] * 127 + 128; d[k + 3] = 255;
      if (stage === 1) put(img, i, [122, 128, 140]);
      else if (m === 'eye') put(img, i, pal.eye[buf.mark[i]]);
      else put(img, i, shadeOf(pal[m], T[i]));
    }
    if (stage >= 6) outline(buf, pal, img, nrm, o.clear);
    /* 透ける物は、街灯や日の光で面ごとに明暗が割れない。面の向きを、ほとんど正面にそろえておく */
    if (o.clear) for (i = 0; i < nrm.data.length; i += 4) if (nrm.data[i + 3]) { if (o.clear < 1 && buf.mat[i >> 2] && buf.mat[i >> 2] !== 'eye' && buf.mat[i >> 2] !== 'metal') img.data[i + 3] = Math.round(255 * o.clear); nrm.data[i] = 128 + (nrm.data[i] - 128) * 0.2; nrm.data[i + 1] = 128 + (nrm.data[i + 1] - 128) * 0.2; nrm.data[i + 2] = 250; }
    if (o.flip) mirror(img, nrm);
    if (o.raw) return { color: img, normal: nrm };
    var cv = document.createElement('canvas'), nc = document.createElement('canvas');
    cv.width = nc.width = buf.w; cv.height = nc.height = buf.h;
    cv.getContext('2d').putImageData(img, 0, 0); nc.getContext('2d').putImageData(nrm, 0, 0);
    cv.normal = nc;
    return cv;
  }

  /* 段の色。細かい絵の、間の段（2.5 など）は、両どなりの色の真ん中 */
  function shadeOf(p, t) { if (t === (t | 0)) return p[t]; var h = p.half || (p.half = {}); return h[t] || (h[t] = p[t | 0].map(function (v, i) { return Math.round((v + p[(t | 0) + 1][i]) / 2); })); }

  function countColors(cv) {
    var d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data, s = {}, n = 0;
    for (var i = 0; i < d.length; i += 4) if (d[i + 3]) {
      var k = d[i] + ',' + d[i + 1] + ',' + d[i + 2]; if (!s[k]) { s[k] = 1; n++; }
    }
    return n;
  }

  return { W: W, H: H, FOOT: FOOT, LETTERS: LETTERS, BASE: null,
    draw: null, render: render, ramp: ramp, palette: palette, check: check, countColors: countColors };
})();
