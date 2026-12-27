/* 敵: 灯籠がに。今の散歩には敵がいないので、どのページも読み込んでいない。絵を失わないために置いてある。
   使う時は motion.js の後ろで読み込むと、TOROGANI として使える。 */
(function () {
  'use strict';
  /* ===== 敵: 灯籠がに — 石灯籠を背負って歩く、森のかに。明かりの光は別に実装するので、窓は紙の色だけで描く ===== */
  var lantern = { x: 1, y: 6, shape: 'body', rows: [
    '..........gg',
    '.........gggg',
    '.........gggg',
    '..........gg',
    '........gggggg',
    '......dddggggggg',
    '....ddDDdddggggggg',
    '..ddddgddggggggggggg',
    'gdddgggdgggggggggggggg',
    'oodoooooooooooooooooo',
    '....ggggggggggggggg',
    '....gooooooggoooooo',
    '....goSSSSoggoSSSoo',
    '....goSSSSoggoSSSoo',
    '....goSSSSoggoSSSoo',
    '....goSSSSoggoSSSoo',
    '....gooooooggoooooo',
    '....ggggggggggggggo',
    '..ggggggggggggggggggo',
    '.dddggggggggggggggggoo',
    '.edddddgggggggggggggoo',
    '...ooooooooooooooooo'] };
  var shell = { x: -1, y: 27, shape: 'ball', rows: [
    '......aaaaaaaaaaaaaaa',
    '...aaaaaaaaaaaaaaaaaaaa',
    '..aaaaAAAAaaaaaaaaaaaaaaa',
    '.aaaAAAAaaaaaaaaaaaaaaaaaa',
    '.aaaaaaaaaaaaaaaaaaaaaaaaa',
    'aaabaaabaaaabaaaabaaaabaaaa',
    '.aaabaaabaaaabaaabaaaabaaa',
    '..aaaabaaabaaaabaaabaaaaa',
    '...baaaaaaaaaaaaaaaaaaab',
    '.....bbbbbbbbbbbbbbbbb'] };
  var claw = { x: 28, y: 22, shape: 'ball', rows: [
    '.....aaaaaa....',
    '...aaAAAaaaaa..',
    '..aaAAAaaaaaaa.',
    '.aaaAAaaaaaaaaa',
    'aaaaAaaa...aaaa',
    'aaaaaaa......aa',
    'aaaaaa........a',
    'aaaaaa.........',
    'aaaaaa.........',
    'aaaaaaa......aa',
    '.aaaaaaaaaaaaa.',
    '..aaaaaaaaaaa..',
    '....aaaaaaa....'] };
  var stalks = { x: 19, y: 19, shape: 'ball', rows: [
    '.EE...EE',
    'EwEE.EwEE',
    'EEEE.EEEE',
    '.EE...EE',
    '.sS...sS',
    '.ss...ss',
    '..ss..ss',
    '..ss..ss',
    '..ss..ss'] };
  var shutEyes = { x: 19, y: 19, shape: 'ball', rows: [
    '........',
    '.ss...ss',
    'ssss.ssss',
    'EEEE.EEEE',
    '.ss...ss',
    '.ss...ss',
    '..ss..ss',
    '..ss..ss',
    '..ss..ss'] };
  /* 小さい方のはさみ。体の反対側にある */
  var small = { x: 23, y: 33, shape: 'ball', rows: ['..aaaa.', '.aAAaaa', 'aaAa.aa', 'aaaa...', 'aaaa.aa', '.aaaaa.'] };
  /* body は胴のずれ、stone は灯籠のずれ、claw は大きなはさみのずれ。間のコマは motion.js が埋める */
  var MOVES = {
    ready0: { body: [0, 2], stone: [0, 2], claw: [0, 1] },
    ready1: { body: [0, 3], stone: [0, 3.2], claw: [0, 2.4] },
    walk0:  { body: [0, 1.4], stone: [0, 1.6], claw: [1, 0] },
    walk1:  { body: [0, 2.6], stone: [0, 3], claw: [-1, 1.6] },
    windup: { body: [-3, 3], stone: [-5, 3], claw: [-6, -8] },
    hit:    { body: [3, 3], stone: [4, 3], claw: [3, 7] },
    hurt:   { body: [-3, 0], stone: [-5, -1], claw: [-3, -3], shut: true },
    down:   { body: [0, 6], stone: [-3, 7], claw: [-2, 9], shut: true, flat: 1 }
  };
  window.TOROGANI = {
    name: '灯籠がに', monster: true, moves: MOVES,
    clips: {
      ready: { dur: 1.4, loop: true, keys: [[0, 'ready0'], [0.7, 'ready1']] },
      walk:  { dur: 0.44, loop: true, step: true, keys: [[0, 'walk0'], [0.11, 'walk1'], [0.22, 'walk0'], [0.33, 'walk1']] },
      attack: { dur: 0.98, keys: [[0, 'ready0'], [0.30, 'windup'], [0.46, 'windup'], [0.54, 'hit'], [0.80, 'hit'], [0.98, 'ready0']], marks: { hit: 0.53 } },
      hurt:  { dur: 0.46, keys: [[0, 'ready0'], [0.05, 'hurt'], [0.24, 'hurt'], [0.46, 'ready0']] },
      down:  { dur: 0.5, keys: [[0, 'ready0'], [0.12, 'hurt'], [0.5, 'down']] }
    },
    lamp: [10, 21],                                      // 灯籠の窓の位置（コマの中）。明かりの効果を付ける時に使う
    colors: { main: [14, 56, 58], skin: [22, 44, 78], sub: [88, 42, 46], metal: [70, 9, 60], leather: [12, 48, 44], eye: [40, 60, 60] },
    /* left は左向き。大きなはさみは右のはさみなので、右を向けば手前、左を向けば奥になる */
    layers: function (m, limb, left) {
      var b = m.body.map(Math.round), s = m.stone.map(Math.round), c = m.claw.map(Math.round), flat = m.flat || 0, L = [];
      function add(p, o) { L.push([p, o]); }
      function legs(list, dim, half) {
        list.forEach(function (q, i) {
          var out = q[1] < 14 ? -1 : 1, foot = q[1] + (out < 0 ? -2 : 4) * flat, up = 0;
          if (m.step !== null && m.step !== undefined) { var ph = 2 * Math.PI * (m.step + ((i + half) % 2) / 2); foot += Math.cos(ph) * 2.6; up = Math.max(0, -Math.sin(ph)) * 2.4; }
          add(limb(q[0] + b[0], 32 + b[1], foot, 44 - up, 'aaaaaaaabbb', 2.6, -out, q[2]), { dim: dim, cast: 'all' });
        });
      }
      function big(dim) {
        add(limb(20 + b[0], 34 + b[1], 30 + c[0], 32 + c[1], 'aaaaaaaa', 4, 1, 11), { cast: 'all', dim: dim });
        add(claw, { dx: c[0], dy: c[1], cast: 'all', dim: dim });
      }
      legs([[3, -8, 22], [8, 2, 17], [18, 25, 17]], 0.28, 1);
      if (left) big(0.12); else add(small, { dx: b[0] + 2, dy: b[1] - 3, dim: 0.26 });
      add(lantern, { dx: s[0], dy: s[1], cast: 'down' });
      legs([[2, -10, 22], [5, -3, 19], [19, 31, 21]], 0, 0);
      add(shell, { dx: b[0], dy: b[1], cast: 'down' });
      add(m.shut ? shutEyes : stalks, { dx: b[0], dy: b[1], cast: 'down' });
      if (left) add(small, { dx: b[0] + 1, dy: b[1], cast: 'all' }); else big(0);
      return L;
    }
  };
})();
