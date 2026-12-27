/* 目。横向きの2方向（right 右、left 左）と、まぶたの開き具合から作る。

   決まり（オクトラの画面を拡大し、目の所を1ドットずつ数えて決めた。絵は写さず、並べ方の決まりだけを使う）:
     1. 近い目は横2ドット。上の段は2ドットとも暗いまつげ、その下は「白目 + 瞳」
     2. 瞳は縦の棒。上ほど濃く、一番下は明るい。白目の一番下の段は肌にして、角を落とす
     3. 白目は瞳の後ろ側に1ドットだけ。これで、進む向きを見ている顔になる
     4. 奥の目は横1ドット。顔の前の縁にぴったり付け、近い目より1段短く、白目も明るい段も付けない
     5. 目と目の間は肌が3ドット。白目と髪の間にも肌を1ドット残す（銀髪だと白目が髪に溶けるため）
     6. 目は前髪より手前に描く。頭の大きさがオクトラの約1.3倍なので、縦だけ1段足して4段にした */
var Eye = (function () {
  'use strict';
  var Y = 18, NEAR = 15, FAR = 20;                            // まつげの段と、右を向いた時の2つの目の左端
  /* 近い目 n と奥の目 f の、上からの段。右を向いた形で書く */
  var FORM = {
    open:  { n: ['EE', 'wY', 'wy', '.I'], f: ['E', 'Y', 'y'] },
    half:  { n: ['..', 'EE', 'wy', '.I'], f: ['.', 'E', 'y'] },
    shut:  { n: ['..', '..', 'EE'], f: ['.', '.', 'E'] },
    aim:   { n: ['E.', 'wE', 'wy', '.I'], f: ['.', 'E', 'y'] }                      // 狙う。目頭の側のまつげが下がる
  };
  var OLD = {                                                 // 老人は1段低く、小さい。白い眉の下に収まる
    open:  { n: ['..', 'EE', 'wY', '.y'], f: ['.', 'E', 'Y'] },
    half:  { n: ['..', '..', 'EE', '.y'], f: ['.', '.', 'E'] },
    shut:  { n: ['..', '..', 'EE'], f: ['.', '.', 'E'] },
    aim:   { n: ['..', 'EE', 'wY'], f: ['.', 'E', 'Y'] }
  };
  /* lid 0 開く、1 半分、2 閉じる、4 狙う / kind lash まつげが目尻へ1ドット伸びる、old 老人 */
  function part(view, lid, kind) {
    var right = view === 'right', form = (kind === 'old' ? OLD : FORM)[['open', 'half', 'shut', 'open', 'aim'][lid || 0]], g = {}, rows = [];
    function put(x, y, c) { if (c !== '.') g[(right ? x : 31 - x) + ',' + y] = c; }
    form.n.forEach(function (r, j) { put(NEAR, Y + j, r[0]); put(NEAR + 1, Y + j, r[1]); });
    form.f.forEach(function (c, j) { put(FAR, Y + j, c); });
    if (kind === 'lash') put(NEAR - 1, Y + (lid === 2 || lid === 1 ? 2 : 1), 'E');
    for (var y = Y; y < Y + 4; y++) { var s = ''; for (var x = 9; x < 23; x++) s += g[x + ',' + y] || '.'; rows.push(s); }
    return { x: 9, y: Y, rows: rows };
  }
  return { part: part };
})();
