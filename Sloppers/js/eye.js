/* 目。全員が同じ形で、色だけ違う。まばたきはしない。
   体は斜め前を向いているので、目も顔の真ん中ではなく、進む方へ2ドット寄せて置く。
     手前の目（NEAR）  3列をそのまま描く。後ろ側に、肌と髪が広く余る
     奥の目（FAR）    同じ形の、手前の2列だけ。残りの1列は、顔の丸みの向こうへ回って見えない（EDGE が、見える最後の列）
   ロマンシング サガ2・3 とオクトパストラベラーIIの公式の画面でも、奥の目は顔の前の縁に接していて、後ろ側に肌が余る（調べた事.md 11章）。
   形の決まり: まつげは1行だけで、両目の高さをそろえる。瞳は上から暗い→中間→明るい。白目は後ろ側だけに縦2ドット。目の間は肌2ドット。目の下には何も描かない
   OPEN は、髪や帽子をかぶせない範囲（目が読めるように空けておく所） */
var Eye = (function () {
  'use strict';
  var SHAPE = ['EEE', 'wYE', 'wIY', '.II'], TOP = 18, NEAR = 14, FAR = 19, EDGE = 20;
  var OPEN = { x0: 13, x1: 20, y0: 18, y1: 22 };
  function part() { return { x: NEAR, y: TOP, rows: SHAPE.map(function (r) { return r + '....'.slice(0, FAR - NEAR - r.length) + r.slice(0, EDGE - FAR + 1); }) }; }
  function open(x, y) { return x >= OPEN.x0 && x <= OPEN.x1 && y >= OPEN.y0 && y <= OPEN.y1; }
  return { part: part, open: open, OPEN: OPEN };
})();
