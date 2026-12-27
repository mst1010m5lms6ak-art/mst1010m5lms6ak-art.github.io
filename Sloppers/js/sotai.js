/* 素体。服も髪も無い、動きを決めるための見本の体。
   新しい動きは、まずこれで作る。右の手足は赤、左の手足は青なので、
   「どちらの手か」「前後が入れ替わっていないか」「形が影絵で読めるか」がすぐ分かる。
   全員がこの体と同じ骨の長さを使うので、ここで直した動きは、そのまま全員に出る。 */
var SOTAI = (function () {
  'use strict';
  function head(cross) {                                      // 丸い頭。顔の向きを十字の線で示す
    var rows = ['.....ssssss.....', '...ssssssssss...', '..ssssssssssss..', '.ssssssssssssss.', '.ssssssssssssss.', 'ssssssssssssssss', 'ssssssssssssssss', 'ssssssssssssssss', 'ssssssssssssssss', 'ssssssssssssssss', '.ssssssssssssss.', '.ssssssssssssss.', '..ssssssssssss..', '....ssssssss....'];
    return { x: 8, y: 11, rows: rows.map(function (r, y) { return r.split('').map(function (c, x) { return c !== '.' && (x === cross || y === 7 && Math.abs(x - cross) < 6) ? 'u' : c; }).join(''); }) };
  }
  var belly = ['.gggg.', 'gggggg', 'gggggg', 'gggggg', '.gggg.', '.gggg.', 'gggggg'], wide = ['.gggggg.', 'gggggggg', 'gggggggg', '.gggggg.', '.gggggg.', '.gggggg.', 'gggggggg'];
  function view(cross) { return { hair: head(cross), body: { x: 12, y: 25, rows: wide }, turned: { x: 13, y: 25, rows: belly } }; }
  var self = {
    name: '素体', plain: true,
    colors: { hair: [40, 10, 80], skin: [36, 18, 90], main: [4, 62, 82], sub: [212, 62, 82], pants: [4, 62, 82], leather: [40, 14, 58], metal: [40, 14, 78], eye: [212, 60, 50] },
    arm: { up: 'aaaaa', lo: 'aaaaa' }, armR: { up: 'aaaaa', lo: 'aaaaa' }, armL: { up: 'ddddd', lo: 'ddddd' }, leg: 'ppppppppppp', legR: 'ppppppppppp', legL: 'ddddddddddd',
    right: view(11), left: view(4)
  };
  /* その人の肩幅と武器を持たせた素体。武器の動きも素体で確かめられる */
  self.of = function (ch) {
    var c = Object.create(self); c.name = '素体 ' + ch.name; c.body = ch.body; c.battle = ch.battle; c.hand = ch.hand; return c;
  };
  return self;
})();