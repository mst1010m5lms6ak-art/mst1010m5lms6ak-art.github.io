/* キャラの設計図。1文字が1ドット。文字の意味は 描き方の手引き.md の表を見る。
   x, y は部品の左上の位置（コマは横32×縦48、足の裏は45行目、体の中心は x=16）。

   向きは right 右 と left 左 の2つだけ。どちらも真横ではなく、少しこちらを向いた斜めの絵。
   左右は反転せず、別々に描く。髪の分け目、髪飾り、帽子の折れる側、腰の物は、どちらから見ても本人の同じ側にある。
   body は普段の胴、turned は殴る・振るで腰を回し、胸が真横を向いた時の胴。
   頭は 9〜24行目、胴は 25〜31行目。目は eye.js、腕と脚は bone.js が作るので、ここには書かない。

   arm  up 肩からひじ、lo ひじから手首の文字 / leg 股から足首の文字
   skirt 服の裾。len 長さ、wide 腰での半分の幅、narrow 真横を向いた時の幅、flare 裾の広がり、fold ひだ、hem 裾、
         robe:true は足首までの長い服（上げた脚も布で包む）
   gear 腰の物、首巻き、結んだ髪など。at は本人から見た位置 [前, 右が正・左が負, 高さ]。on:'head' は頭に付く。sway:true は動きに遅れてなびく。
        武器やさやは書かない（武器は攻撃の間だけ出て、消える）
   sway 髪のなびき。from この行（コマの中）から下が遅れて動く、much 動く量 */

/* ===== 全員が使う顔 ===== */
Dot.BASE = (function () {
  var s8 = 'ssssssssss';
  return {
    right: { face: { x: 11, y: 14, rows: ['..sssssss.', '.sssssssss', s8, s8, s8, s8, s8, s8, s8, '.ssssssss.', '....ssss..'] } },
    left: { face: { x: 11, y: 14, rows: ['.sssssss..', 'sssssssss.', s8, s8, s8, s8, s8, s8, s8, '.ssssssss.', '..ssss....'] } }
  };
})();
var CHARAS = (function () {

  /* ===== 1. 旅の剣士 — はねた髪と赤い首巻き ===== */
  var kenshi = {
    name: '旅の剣士',
    colors: { hair: [32, 68, 78], skin: [26, 30, 95], main: [212, 66, 66], sub: [4, 76, 82],
      pants: [232, 20, 42], leather: [28, 50, 50], metal: [44, 46, 84], eye: [212, 72, 62] },
    arm: { up: 'aAaaa', lo: 'aalll' }, leg: 'ppppppppLll',
    skirt: { len: 4, wide: 4, narrow: 3, flare: 0.8, fold: 'aabaaAabaa', hem: 'b' },
    gear: [
      { at: [[-2.4, -0.8, 19.6], [-5.5, -1.6, 18.6], [-8.5, -2.2, 16.6]], letters: 'dDddde', r: 1.2, sway: true, under: true }],   // 首巻きの端。左の肩の後ろ
    sway: { from: 20, much: 0.5 },
    right: {
      hair: { cap: { x: 15.6, y: 16, rx: 7.4, ry: 7.2, to: 22, from: [12, 21.5, 16] }, locks: [
          [14, 10.4, 10.5, 9.0, 8.2, 9.8, 3], [13, 11.6, 9.4, 11.6, 7, 13.2, 3.2], [12.4, 13, 8.8, 14.6, 6.8, 17.4, 3.2], [12, 15, 9.4, 18, 7.4, 21, 3.2], [12, 17, 10.6, 21, 9.4, 24.2, 3.2],
          [17, 10.4, 18.4, 8.6, 20.4, 8.2, 3], [15, 10.4, 14, 8.8, 13.2, 7.4, 2.8], [16, 10.4, 16.6, 8.6, 17.2, 7.0, 2.8],
          [18.4, 10.6, 22.4, 11.2, 23.8, 14.8, 3.2], [18.4, 11.6, 22.6, 14, 22.4, 20.2, 2.8],
          [13.8, 11, 10.8, 14.4, 10, 20, 3.2], [14.2, 11, 12, 15.6, 11.8, 21.6, 2.8], [17.6, 10.6, 21.2, 13.6, 20.8, 18.0, 3.2], [16.8, 10.6, 18.8, 14, 18, 18.4, 3], [15.4, 10.6, 14, 14.4, 13.6, 18.4, 3.2], [16.2, 10.6, 17.0, 14.4, 15.8, 17.8, 3]] },
      body: { x: 12, y: 25, rows: ['.dddddd.', 'dddDDddd', 'eddDDdde', 'aeedddea', 'aAaeeeaa', 'aaaaaaaa', 'lllllLGl'] },
      turned: { x: 13, y: 25, rows: ['.dddd.', 'dDDddd', 'aedddd', 'aaeeea', 'aAaaaa', 'aaaaaa', 'llllLG'] } },
    left: {
      hair: { cap: { x: 15.4, y: 16, rx: 7.4, ry: 7.2, to: 22, from: [9.5, 19, 16] }, locks: [
          [17, 10.4, 20.8, 8.8, 23, 9.6, 3], [18, 11.6, 21.8, 11.4, 24.2, 13.4, 3.2], [18.6, 13, 22.6, 14.8, 24.4, 17.6, 3.2], [19, 15, 21.8, 18.2, 23.8, 20.8, 3.2], [19, 17, 20.6, 21, 21.8, 24.4, 3.2],
          [14.4, 10.4, 12.6, 8.8, 10.8, 8.4, 3], [16.4, 10.4, 17.4, 8.6, 18.8, 7.6, 2.8], [15.4, 10.4, 15, 8.6, 14.2, 7.0, 2.8],
          [13, 10.6, 8.8, 11.2, 7.4, 15, 3.2], [13, 11.6, 8.6, 14, 8.8, 20, 2.8],
          [17.4, 11, 20.4, 14.4, 21.2, 20, 3.2], [17, 11, 19.4, 15.6, 19.4, 21.4, 2.8], [13.6, 10.6, 10.4, 13.2, 10.6, 17.8, 3.2], [16.6, 10.6, 18.0, 14, 17.8, 18.2, 3.2], [14.4, 10.6, 12.6, 14, 12.8, 18.4, 3], [15.6, 10.6, 15.8, 14.4, 15, 18.0, 3.2]] },
      body: { x: 12, y: 25, rows: ['.dddddd.', 'ddDDdddd', 'edDDddde', 'aedddeea', 'aAeeeaaa', 'aaaaaaaa', 'lGLlllll'] },
      turned: { x: 13, y: 25, rows: ['.dddd.', 'dDDddd', 'ddddea', 'aeeeaa', 'aAaaaa', 'aaaaaa', 'GLllll'] } }
  };

  /* ===== 2. 森の薬師 — まっすぐな長い髪と苔色の上着 ===== */
  var herbTop = [
    '......hhhh......',
    '....hhhhhhhh....',
    '...hhhhhhhhhh...',
    '..hhHHHHHHhhhh..',
    '.hhHHhhHhhHHhhh.',
    '.hhhhhhhhhhhhhh.'];
  var kusushi = {
    name: '森の薬師',
    colors: { hair: [194, 52, 50], skin: [24, 27, 96], main: [102, 54, 56], sub: [42, 20, 88],
      pants: [30, 24, 46], leather: [20, 58, 60], metal: [40, 50, 80], eye: [150, 48, 56] },
    body: { shoulder: 3.6 },
    arm: { up: 'aAaaa', lo: 'aaadd' }, leg: 'ppppppLLlll',
    skirt: { len: 7, wide: 3.8, narrow: 3, flare: 1.4, fold: 'aAabaaabaaAab', hem: 'D' },
    gear: [{ at: [[1.5, -4.2, 12.4], [1.2, -4.6, 10.2]], letters: 'mLll', r: 1.6 }],                    // 薬草の袋。左の腰
    sway: { from: 22, much: 1 },
    right: {
      behind: { locks: [[12, 17, 10, 24, 11.4, 31.4, 5], [15.5, 18, 14.8, 25, 15.4, 30.6, 5], [10.6, 16, 8.4, 23, 9, 30.4, 4.4]] },
      hair: { cap: { x: 15.6, y: 15.8, rx: 7.2, ry: 6.8, to: 22, from: [12, 21.5, 16] }, locks: [
          [14.4, 10.6, 10, 10.6, 8.6, 18, 3.6], [17.6, 10.6, 21.8, 10.8, 22.4, 18, 3.6], [13, 12, 8.0, 15, 8.4, 28.6, 3.8], [18.4, 12, 22.8, 15, 22.4, 27.4, 3],
          [13.6, 11, 10, 15, 10.6, 26.8, 3.2], [18.4, 11, 22, 14, 21.4, 23, 2.4], [14, 10.6, 11.4, 14, 11.8, 22.4, 2.4],
          [14.6, 9.6, 13.2, 13, 13, 17.8, 3], [18.2, 9.6, 20.8, 12.6, 20.4, 18, 3], [15.4, 9.4, 15, 13, 15, 18.2, 3], [17.4, 9.4, 18.8, 13, 18.6, 18, 3], [16.4, 9.2, 16.8, 13, 16.8, 18.2, 3]],
          x: 10, y: 17, rows: ['.AA', 'AAa', '.aD'] },
      body: { x: 12, y: 25, rows: ['.DDDDDD.', 'aDDDDDDD', 'aaeDDDDe', 'aaaeDDea', 'aAaaeeaa', 'aaaaabaa', 'lLllllll'] },
      turned: { x: 13, y: 25, rows: ['.DDDD.', 'aDDDDD', 'aaeDDD', 'aaaeed', 'aAaaaa', 'aaaaaa', 'lLllll'] } },
    left: {
      behind: { locks: [[19, 17, 21, 24, 19.6, 31.4, 5], [15.5, 18, 16.2, 25, 15.6, 30.6, 5], [20.4, 16, 22.6, 23, 22, 30.4, 4.4]] },
      hair: { cap: { x: 15.4, y: 15.8, rx: 7.2, ry: 6.8, to: 22, from: [9.5, 19, 16] }, locks: [
          [16.6, 10.6, 21, 10.6, 22.4, 18, 3.6], [13.4, 10.6, 9.2, 10.8, 8.6, 18, 3.6], [18, 12, 23, 15, 22.6, 28.6, 3.8], [12.6, 12, 8.2, 15, 8.6, 27.4, 3],
          [17.4, 11, 21, 15, 20.4, 26.8, 3.2], [12.6, 11, 9, 14, 9.6, 23, 2.4], [17, 10.6, 19.6, 14, 19.2, 22.4, 2.4],
          [16.4, 9.6, 17.8, 13, 18, 17.8, 3], [12.8, 9.6, 10.2, 12.6, 10.6, 18, 3], [15.8, 9.4, 16.2, 13, 16.2, 18.2, 3], [13.6, 9.4, 12.2, 13, 12.4, 18, 3], [14.8, 9.2, 14.4, 13, 14.4, 18.2, 3]] },
      body: { x: 12, y: 25, rows: ['.DDDDDD.', 'DDDDDDDa', 'eDDDDeaa', 'aeDDeaaa', 'aAeeaaaa', 'aaabaaaa', 'lLllllll'] },
      turned: { x: 13, y: 25, rows: ['.DDDD.', 'DDDDDa', 'DDDeaa', 'deeaaa', 'aAaaaa', 'aaaaaa', 'lLllll'] } }
  };

  /* ===== 3. 星読みの魔女 — 折れた大きな帽子と裾の長い服 ===== */
  var brim = ['...aaaaaaaaaaaaaaaa...', '.aaaAAAAAAAAAAaaaaaaa.', 'aaaaaaaaaaaaaaaaaaaaaa', '.bbbbbbbbbbbbbbbbbbbb.'];
  /* 帽子の先は、本人の左後ろへ折れている。見る向きごとに、折れた先の見え方が違う */
  var tipRight = [
    '............aaa.......',
    '..........aaaaab......',
    '.........aaAAa.bb.....',
    '........aaAAaab.......',
    '........aAAaaab.......',
    '.......aaAaaaaab......',
    '.......aAaaaaaab......',
    '......aaAaaaaaabb.....',
    '......aaaaaaaaaab.....'];
  var tipAway = [                                            // 奥へ折れて、短く見える
    '......................',
    '.........aaab.........',
    '........aaAaab........',
    '........aAAaabb.......',
    '........aAAaaab.......',
    '.......aAAaaaab.......',
    '.......aAaaaaaab......',
    '......aaAaaaaabb......',
    '......aaAaaaaaab......'];
  function hatOf(tip, band) { return { x: 5, y: 3, rows: tip.concat(band, brim) }; }
  var majo = {
    name: '星読みの魔女',
    colors: { hair: [214, 18, 86], skin: [22, 24, 96], main: [272, 56, 52], sub: [42, 56, 80],
      pants: [260, 24, 34], leather: [16, 44, 44], metal: [48, 40, 90], eye: [282, 48, 62] },
    body: { shoulder: 3.6 },
    arm: { up: 'aAaaa', lo: 'aaaad', r: 1.3 }, sway: { from: 21, much: 0.8 }, leg: 'ppppppLLlll',
    skirt: { len: 8, robe: true, wide: 3.8, narrow: 3, flare: 2.2, fold: 'aaAabaaddaabaaAba', hem: 'd' },
    right: {
      hat: hatOf(tipAway, ['......dddDDDdddde.....', '......edddddddGGe.....']),
      hair: { cap: { x: 15.6, y: 17, rx: 7, ry: 5, to: 21, from: [12, 21.5, 16] }, locks: [
          [12, 15, 7.4, 18, 8.4, 28.4, 4.4, 'h', 1.3], [20, 15, 23.6, 18, 22.8, 27.6, 3.4, 'h', -1.1], [12.6, 15, 9.8, 19, 11.2, 27, 3.4, 'h', -1.1], [20, 15, 22, 18, 21.4, 23.6, 2.4, 'h', 0.6],
          [13.4, 15, 11.4, 18, 11.8, 23.4, 2.6, 'h', 0.6], [14.6, 15, 13.6, 16.4, 13, 19, 2.8], [18.6, 15, 20, 16.4, 20.4, 19, 2.8], [16, 15, 15.6, 16.4, 15, 18.4, 3], [17.4, 15, 18, 16.4, 18, 18.2, 3]] },
      body: { x: 12, y: 25, rows: ['.aaaadd.', 'aaaaaddd', 'aaaaadda', 'aAaaadda', 'aAaaadda', 'aaaaadda', 'lllllGGl'] },
      turned: { x: 13, y: 25, rows: ['.aaadd', 'aaaadd', 'aaaaad', 'aAaaad', 'aAaaad', 'aaaaad', 'lllllG'] } },
    left: {
      hat: hatOf(tipRight, ['......dddDDDdddde.....', '......edGGdddddee.....']),
      hair: { cap: { x: 15.4, y: 17, rx: 7, ry: 5, to: 21, from: [9.5, 19, 16] }, locks: [
          [19, 15, 23.6, 18, 22.6, 28.4, 4.4, 'h', -1.3], [11, 15, 7.4, 18, 8.2, 27.6, 3.4, 'h', 1.1], [18.4, 15, 21.2, 19, 19.8, 27, 3.4, 'h', 1.1], [11, 15, 9, 18, 9.6, 23.6, 2.4, 'h', -0.6],
          [17.6, 15, 19.6, 18, 19.2, 23.4, 2.6, 'h', -0.6], [16.4, 15, 17.6, 16.4, 18.2, 19, 2.8], [12.4, 15, 11, 16.4, 10.6, 19, 2.8], [13.8, 15, 13.2, 16.4, 12.8, 18.4, 3], [15.2, 15, 15.4, 16.4, 15.8, 18.2, 3]] },
      body: { x: 12, y: 25, rows: ['.ddaaaa.', 'dddaaaaa', 'addaaaaa', 'addAaaaa', 'addAaaaa', 'addaaaaa', 'lGGlllll'] },
      turned: { x: 13, y: 25, rows: ['.daaa.', 'ddaaaa', 'daaaaa', 'daAaaa', 'daAaaa', 'daaaaa', 'Glllll'] } }
  };

  /* ===== 4. 鍛冶の老人 — つるりとした頭と大きなひげ ===== */
  var kaji = {
    name: '鍛冶の老人',
    colors: { hair: [40, 10, 90], skin: [22, 44, 86], main: [34, 34, 76], sub: [8, 62, 64],
      pants: [212, 24, 42], leather: [24, 58, 54], metal: [44, 56, 84], eye: [30, 50, 50] },
    body: { shoulder: 4.3 },
    arm: { up: 'aAabs', lo: 'ssssd', r: 1.45 }, leg: 'ppppppppLll',
    skirt: { len: 6, wide: 4.4, narrow: 3.4, flare: 0.8, fold: 'alllmlllLlla', hem: 'm' },
    gear: [{ at: [[0.5, -5.0, 13], [-0.6, -5.6, 7.6]], letters: 'GgoGg', r: 0.7 }],                      // やっとこ。左の腰
    sway: { from: 26, much: 0.6 },
    right: {
      hair: { ring: [15.5, 17.5], locks: [[12.6, 15.4, 9, 14.6, 6, 16.8, 3.4], [12.4, 17, 8.6, 17, 5.6, 20, 3.6], [12.4, 18.6, 9.2, 19.6, 7, 23, 3.4], [12.6, 20, 10.6, 21.6, 9.6, 24.6, 3], [21.4, 16, 23, 17, 22.6, 21.6, 2.4]],
          x: 9, y: 9, rows: ['.....ssss.....', '...ssSSSsss...', '..sSSSSsssss..', '.sSSSSsssssss.', '.sSSsssssssss.', '.ssssssssssss.', '.sssssssssssss', '...sssssssssss', '....hHHHs.hHHh', '.....hhhhs.hhh'] },
      beard: { ring: [23, 25.5], locks: [[11.2, 21.4, 10.8, 25, 12.4, 28.6, 3], [21.4, 22, 21.6, 25, 20, 28.4, 2.8], [13, 22.6, 12.6, 27, 14, 31.4, 3.6], [19.6, 22.6, 20, 27, 18.4, 31.4, 3.4], [15, 23, 14.8, 28, 16.2, 33.4, 3.4], [17.6, 23, 17.8, 28, 16.6, 32.6, 3.2], [16.6, 23, 14, 22.6, 11.6, 25.4, 2.4], [17.2, 23, 19.4, 22.6, 21, 25, 2.2]] },
      body: { x: 11, y: 25, rows: ['.aaaaaaaa.', 'aAallllLla', 'aaLlllllla', 'aallllllla', 'aallllllla', 'aallllllla', 'mmmmmmGGmm'] },
      turned: { x: 12, y: 25, rows: ['.aaaaaa', 'aAaaall', 'aAaalLl', 'aaaalll', 'aaaalll', 'aaaalll', 'mmmmmmG'] } },
    left: {
      hair: { ring: [15.5, 17.5], locks: [[18.4, 15.4, 22, 14.6, 25, 16.8, 3.4], [18.6, 17, 22.4, 17, 25.4, 20, 3.6], [18.6, 18.6, 21.8, 19.6, 24, 23, 3.4], [18.4, 20, 20.4, 21.6, 21.4, 24.6, 3], [9.6, 16, 8, 17, 8.4, 21.6, 2.4]],
          x: 9, y: 9, rows: ['.....ssss.....', '...sSSSssss...', '..sSSSsssssss.', '.sSSSssssssss.', '.sSSsssssssss.', '.ssssssssssss.', 'sssssssssssss.', 'sssssssssss...', 'hHHh.sHHHh....', 'hhh.shhhh.....'] },
      beard: { ring: [23, 25.5], locks: [[19.8, 21.4, 20.2, 25, 18.6, 28.6, 3], [9.6, 22, 9.4, 25, 11, 28.4, 2.8], [18, 22.6, 18.4, 27, 17, 31.4, 3.6], [11.4, 22.6, 11, 27, 12.6, 31.4, 3.4], [16, 23, 16.2, 28, 14.8, 33.4, 3.4], [13.4, 23, 13.2, 28, 14.4, 32.6, 3.2], [14.4, 23, 17, 22.6, 19.4, 25.4, 2.4], [13.8, 23, 11.6, 22.6, 10, 25, 2.2]] },
      body: { x: 11, y: 25, rows: ['.aaaaaaaa.', 'alLlllllaa', 'allLlllAaa', 'alllllllaa', 'alllllllaa', 'alllllllaa', 'mmGGmmmmmm'] },
      turned: { x: 13, y: 25, rows: ['aaaaaa.', 'llaaaaa', 'lLlaAaa', 'lllaaaa', 'lllaaaa', 'lllaaaa', 'Gmmmmmm'] } }
  };

  /* ===== 5. 峠の槍使い — 高く結んだ長い髪と、紅の陣羽織 ===== */
  var yari = {
    name: '峠の槍使い',
    colors: { hair: [350, 34, 34], skin: [24, 34, 93], main: [354, 66, 68], sub: [44, 40, 92],
      pants: [36, 12, 74], leather: [18, 46, 38], metal: [42, 40, 86], eye: [28, 70, 62] },
    body: { shoulder: 3.7 },
    arm: { up: 'GGaaa', lo: 'sslll' }, leg: 'ppppppLLlll',
    skirt: { len: 6, wide: 3.8, narrow: 3, flare: 1.2, fold: 'aAabDDbaaAab', hem: 'D' },
    sway: { from: 20, much: 0.8 },
    right: {
      behind: { locks: [[10.8, 10.6, 0.6, 7.4, 0.4, 23, 4.4, 'h', -1], [10.8, 11, 3.6, 8.6, 3.8, 27.4, 4.6, 'h', 0.8], [10.8, 10.4, 2, 7.6, 1.8, 25.6, 4.8, 'h', -0.6]] },
      hair: { cap: { x: 15.6, y: 15.6, rx: 7.2, ry: 7, to: 22, from: [12, 21.5, 16] }, locks: [
          [12.4, 15, 9.4, 17, 9.4, 23.6, 3], [19, 15, 22.6, 17, 22, 21.4, 2.4],
          [21.4, 13.6, 22, 9.4, 11.4, 9.6, 3.4], [18.6, 14, 18.4, 9.2, 11, 10.4, 3.4], [15.8, 14, 15, 9.6, 10.6, 11.2, 3.4], [12.6, 14.6, 11.6, 11.4, 9.6, 11.8, 3.4],
          [12.8, 14.6, 11, 17, 11.4, 22.6, 2.8], [14, 14.6, 13, 16.6, 13, 19.4, 2.6], [15.6, 14.6, 16, 16.4, 15, 18.6, 2.8], [19.4, 14.6, 20.6, 16.4, 20.4, 19.2, 2.6], [17.6, 14.6, 18.6, 16.4, 18.2, 18.2, 2.8]],
          x: 8, y: 10, rows: ['.DD............', '.Dd............', '...............', '...............', '.eDDDDDDDDDDDD.', '..eddddddddddd.'] },
      body: { x: 12, y: 25, rows: ['.DaaaaD.', 'aaDaaDaa', 'aaaDDaaa', 'aAaaDdaa', 'aAaaaaaa', 'aaaaaaaa', 'lllllGGl'] },
      turned: { x: 13, y: 25, rows: ['.DaaaD', 'aaDaDa', 'aAaDDa', 'aAaaDd', 'aAaaaa', 'aaaaaa', 'llllGl'] } },
    left: {
      behind: { locks: [[20.2, 10.6, 30.4, 7.4, 30.6, 23, 4.4, 'h', 1], [20.2, 11, 27.4, 8.6, 27.2, 27.4, 4.6, 'h', -0.8], [20.2, 10.4, 29, 7.6, 29.2, 25.6, 4.8, 'h', 0.6]] },
      hair: { cap: { x: 15.4, y: 15.6, rx: 7.2, ry: 7, to: 22, from: [9.5, 19, 16] }, locks: [
          [18.6, 15, 21.6, 17, 21.6, 23.6, 3], [12, 15, 8.4, 17, 9, 21.4, 2.4],
          [9.6, 13.6, 9, 9.4, 19.6, 9.6, 3.4], [12.4, 14, 12.6, 9.2, 20, 10.4, 3.4], [15.2, 14, 16, 9.6, 20.4, 11.2, 3.4], [18.4, 14.6, 19.4, 11.4, 21.4, 11.8, 3.4],
          [18.2, 14.6, 20, 17, 19.6, 22.6, 2.8], [17, 14.6, 18, 16.6, 18, 19.4, 2.6], [11.6, 14.6, 10.4, 16.4, 10.6, 19.2, 2.6], [15.6, 14.6, 15.8, 16.4, 16.4, 18.6, 2.8], [13.6, 14.6, 12.8, 16.4, 13.4, 18.4, 2.8]],
          x: 9, y: 10, rows: ['...........DD.', '...........dD.', '..............', '..............', '.DDDDDDDDDDDe.', '.dddddddddde..'] },
      body: { x: 12, y: 25, rows: ['.DaaaaD.', 'aaDaaDaa', 'aaaDDaaa', 'aadDaaaa', 'aAaaaaaa', 'aaaaaaaa', 'lGGlllll'] },
      turned: { x: 13, y: 25, rows: ['DaaaD.', 'aDaDaa', 'aDDaaa', 'dDaaaa', 'aAaaaa', 'aaaaaa', 'lGllll'] } }
  };

  /* ===== 6. 港の銃士 — ひさしの付いた丸い帽子と、白い長上着 ===== */
  var ju = {
    name: '港の銃士',
    colors: { hair: [22, 52, 56], skin: [24, 30, 95], main: [42, 14, 88], sub: [204, 58, 46],
      pants: [216, 26, 36], leather: [20, 54, 44], metal: [44, 50, 84], eye: [158, 52, 56] },
    arm: { up: 'aAaaa', lo: 'aaadd' }, leg: 'pppppLLllll',
    skirt: { len: 8, wide: 4, narrow: 3.1, flare: 1.4, fold: 'aaAabbaAaabaa', hem: 'd' },
    sway: { from: 21, much: 0.4 },
    right: {
      hat: { x: 7, y: 8, rows: [
        '.....ddddddd......',
        '...dddDDDddddd....',
        '..ddDDDddddeddd...',
        '.dddDDddddedddddd.',
        '.ddddddddddeddddd.',
        '.edddddddddddddde.',
        '..eeeeeeeeeGGeeee.',
        '..........ddddDDDd'] },
      hair: { cap: { x: 15.6, y: 16, rx: 7, ry: 5, to: 22, from: [12, 21.5, 16] }, locks: [
          [12, 14, 7.2, 16, 8.4, 23.4, 3.6], [12.4, 15, 8.6, 19, 10.4, 25.6, 3.6, 'h', 0.6], [19.8, 14, 23, 16, 21.8, 21.6, 2.6], [13, 15, 10.4, 18, 11.8, 23.4, 3, 'h', -0.5],
          [13.6, 14, 12.2, 16, 12.4, 20.6, 2.6], [15, 14, 14, 15.6, 13.6, 18.4, 2.8], [19.2, 14, 20.6, 16, 20.4, 19.2, 2.6], [16.2, 14, 16.4, 15.6, 15.4, 18.2, 2.8], [17.8, 14, 18.8, 15.4, 18.4, 18.2, 2.8]] },
      body: { x: 12, y: 25, rows: ['.dddddd.', 'aaddddaa', 'aaaddGaa', 'aAaaadaa', 'aAaaaGaa', 'aaaaaaaa', 'lllllGGl'] },
      turned: { x: 13, y: 25, rows: ['.dddd.', 'aadddd', 'aAaddG', 'aAaaaa', 'aAaaaG', 'aaaaaa', 'llllGl'] } },
    left: {
      hat: { x: 7, y: 8, rows: [
        '......ddddddd.....',
        '....ddDDDddddd....',
        '...ddDDDdddeddd...',
        '.dddDDddddeddddd..',
        '.dddDddddeddddddd.',
        '.edddddddddddddde.',
        '.eeeeGGeeeeeeeee..',
        'dDDDdddd..........'] },
      hair: { cap: { x: 15.4, y: 16, rx: 7, ry: 5, to: 22, from: [9.5, 19, 16] }, locks: [
          [19, 14, 23.8, 16, 22.6, 23.4, 3.6], [18.6, 15, 22.4, 19, 20.6, 25.6, 3.6, 'h', -0.6], [11.2, 14, 8, 16, 9.2, 21.6, 2.6], [18, 15, 20.6, 18, 19.2, 23.4, 3, 'h', 0.5],
          [17.4, 14, 18.8, 16, 18.6, 20.6, 2.6], [11.8, 14, 10.4, 16, 10.6, 19.2, 2.6], [16.4, 14, 17.2, 15.6, 17.8, 18.4, 2.8], [13.2, 14, 12.2, 15.4, 12.4, 18.2, 2.8], [14.8, 14, 14.4, 15.6, 15.2, 18.2, 2.8]] },
      body: { x: 12, y: 25, rows: ['.dddddd.', 'aaddddaa', 'aaGddaaa', 'aadaaAaa', 'aaGaaaaa', 'aaaaaaaa', 'lGGlllll'] },
      turned: { x: 13, y: 25, rows: ['.dddd.', 'ddddaa', 'Gddaaa', 'aaaAaa', 'Gaaaaa', 'aaaaaa', 'lGllll'] } }
  };

  return [kenshi, kaji, yari, kusushi, ju, majo];                 // 剣、大剣、槍、弓、銃、杖
})();
