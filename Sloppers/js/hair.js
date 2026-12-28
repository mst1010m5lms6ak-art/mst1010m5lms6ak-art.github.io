/* 髪を「束」で作る仕組み。1本の束は、根もとから毛先へ細くなる曲がった形。
   束ごとに、光の当たる側・影の側・光の輪を計算するので、光の筋が毛の流れにそう。
   毛先は、根もとから遠いほど遅れて動き、束ごとに少しずつ時間がずれる。だから、かたまりではなく束がなびく。

   書き方（chara.js の hair）
     locks  奥から手前の順。[根もと x, y, 曲がる所 x, y, 毛先 x, y, 太さ, 材質（書かなければ h）]。長い束は後ろから見て S字にしたい時、材質の後に「ひねり」を足す
     cap    頭の丸みにそった下地 { x, y, rx, ry, to: 下の端の行, from: [左, 右] }。束のすき間から地肌が見えないようにする
     ring   光の輪が通る行 [上, 下]。書かなければ、頭のてっぺんの少し下。ひげには、ひげの上の方を書く
     rows   文字の設計図も一緒に使える（髪飾り・布など）。束の上に重なる
   数字はコマの中の位置（横32×縦48）。目は前髪より手前に出るので、前髪は 18行目まで下ろしてよい */
var Hair = (function () {
  'use strict';
  var STEPS = 10, CX = 16, CY = 16.5, RX = 9.2, RY = 9.4;                // 頭の球の真ん中と半径。丸みと光の輪を決める
  var RING = [10.4, 13.2];                                               // 光の輪が通る行（頭のてっぺんから少し下がった所）
  /* 束の太さ。根もとは丸く、真ん中でふくらみ、毛先はとがる */
  function fat(t) { return t < 0.35 ? 0.72 + 0.28 * Math.sin(t / 0.35 * Math.PI / 2) : Math.pow(1 - Math.pow((t - 0.35) / 0.65, 1.9), 0.8); }

  /* 計算用の紙。絵は1コマごとに描くので、入れ物は使い回す。GW×GH は、束が届く範囲（コマの外へも少し出る） */
  var GW = 80, GH = 90, GX = 24, GY = 24, rate = new Float32Array(GW * GH), bx = new Float32Array(GW * GH), by = new Float32Array(GW * GH), thick = new Float32Array(GW * GH), taken = new Int32Array(GW * GH);
  /* back は左向き（後で鏡写しにする）。光の筋を、鏡写しにした後に左上から当たる側へ付ける
     move(t, i) は、i 番目の束の、割合 t の所が何ドットずれるか */
  function part(def, back, move) {
    taken.fill(0); var dots = [], K = def.locks.length, Z = def.zoom, cx = Z ? Z[0](CX) : CX, cy = Z ? Z[1](CY) : CY, rx = RX * (Z ? Z[2] : 1), ry = RY * (Z ? Z[3] : 1), ring = (def.ring || RING).map(function (v) { return Z ? Z[1](v) : v; }), i, j;      // zoom は slim.js が付ける、頭を縮める式
    function ball(x, y) { return [(x - cx + 0.5) / rx, (y - cy + 0.5) / ry]; }
    function put(x, y, ch, nx, ny, n, dark) { var k = (y + GY) * GW + x + GX; if (taken[k] || Eye.open(x, y)) return; taken[k] = dots.length + 1; dots.push([x, y, ch, nx, ny, 9, n, dark]); }
    for (i = K - 1; i >= 0; i--) {                                       // 手前の束から置く。後から置く物は、空いている所だけに入る
      var q = def.locks[i], P = [], w = q[6] / 2, mat = q[7] || 'h', set = mat === 'h' ? 'Hhi' : mat === 'd' ? 'Dde' : mat === 'l' ? 'Llm' : 'Aab', bend = q[8] || 0;
      for (j = 0; j <= STEPS; j++) {
        var t = j / STEPS, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), c = t * t, m = move ? move(t, i, q) : [0, 0];
        P.push([a * q[0] + b * q[2] + c * q[4] + m[0] + bend * Math.sin(t * 6.283) * t, a * q[1] + b * q[3] + c * q[5] + m[1]]);
      }
      var x0 = 99, x1 = -99, y0 = 99, y1 = -99; P.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
      x0 = Math.max(-GX, Math.floor(x0 - w)); x1 = Math.min(GW - GX - 1, Math.floor(x1 + w)); y0 = Math.max(-GY, Math.floor(y0 - w)); y1 = Math.min(GH - GY - 1, Math.floor(y1 + w));
      for (var y = y0; y <= y1; y++) for (var x = x0, g = (y + GY) * GW + GX; x <= x1; x++) rate[g + x] = 9;
      /* 束を10本の短い線に分け、線ごとに、まわりのドットだけを調べる（束全体の四角を10回調べるより、ずっと軽い） */
      for (j = 1; j <= STEPS; j++) {
        var A = P[j - 1], B = P[j], dx = B[0] - A[0], dy = B[1] - A[1], L = dx * dx + dy * dy || 0.01, R = Math.max(0.52, w);
        for (y = Math.max(y0, Math.floor(Math.min(A[1], B[1]) - R)); y <= Math.min(y1, Math.max(A[1], B[1]) + R); y++) for (x = Math.max(x0, Math.floor(Math.min(A[0], B[0]) - R)); x <= Math.min(x1, Math.max(A[0], B[0]) + R); x++) {
          var u = Math.max(0, Math.min(1, ((x - A[0]) * dx + (y - A[1]) * dy) / L)), ox = x - A[0] - dx * u, oy = y - A[1] - dy * u, d = ox * ox + oy * oy; if (d > R * R) continue;
          var h = Math.max(0.52, w * fat((j - 1 + u) / STEPS)), v = Math.sqrt(d) / h; g = (y + GY) * GW + x + GX; if (v <= 1 && v < rate[g]) { rate[g] = v; bx[g] = ox / (h + 0.3); by[g] = oy / (h + 0.3); thick[g] = h; }
        }
      }
      for (y = y0; y <= y1; y++) for (x = x0; x <= x1; x++) {
        g = (y + GY) * GW + x + GX; if (rate[g] > 1 || taken[g]) continue;
        var n = ball(x, y), lit = -(bx[g] * (back ? -0.64 : 0.64) + by[g] * 0.77), ch = set[1];      // lit 正なら光の当たる側
        if (lit < -0.42 && thick[g] > 0.8) ch = set[2];
        else if (lit > -0.12 && lit < 0.72 && y > ring[0] + Math.abs(n[0]) * 2.4 && y < ring[1] + Math.abs(n[0]) * 2.4 && thick[g] > 0.8) ch = set[0];
        put(x, y, ch, n[0] * 0.52 + bx[g] * 0.52, Math.min(0.35, n[1]) * 0.62 + by[g] * 0.42, i, set[2]);
      }
    }
    var C = def.cap; if (C) for (var yy = Math.floor(C.y - C.ry); yy <= C.to; yy++) for (var xx = Math.floor(C.x - C.rx); xx <= C.x + C.rx; xx++) {
      if (Math.pow((xx - C.x) / C.rx, 2) + Math.pow((yy - C.y) / C.ry, 2) > 1 || C.from && yy > C.from[2] && xx > C.from[0] && xx < C.from[1]) continue;
      var N = ball(xx, yy); put(xx, yy, 'i', N[0] * 0.8, N[1] * 0.8, -1, 'i');
    }
    /* 手前の束の、右か下に隠れる所を暗くする。束と束の境目が、黒い線ではなく影で分かれて見える */
    dots.forEach(function (d) { var g = (d[1] + GY) * GW + d[0] + GX; function front(k) { var e = taken[k] && dots[taken[k] - 1]; return e && e[6] > d[6]; } if (front(g - 1) || front(g - GW) || front(g + 1)) d[2] = d[7]; });
    return { dots: dots };
  }
  return { part: part };
})();
