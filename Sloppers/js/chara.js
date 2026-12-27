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
      hair: { x: 8, y: 8, rows: [
        '......h.........',
        '..h..hhh..h.....',
        '..hhhhhhihhhh...',
        '.hhhHhihHHhihh..',
        '.hhHHhihHhhihhh.',
        'hhhHhihhHhhhihh.',
        '.hhhhihHHhihhhhh',
        'hhhhihhHhihhhhh.',
        '.hhihhhhihhhihi.',
        'hhhihhihhiihhih.',
        '.hhihhi.ihi.ihi.',
        'hhihhi...i...ih.',
        '.hihhi........i.',
        'hhihhi........i.',
        '.iihi...........',
        '..iii...........'] },
      body: { x: 12, y: 25, rows: ['.dddddd.', 'dddDDddd', 'eddDDdde', 'aeedddea', 'aAaeeeaa', 'aaaaaaaa', 'lllllLGl'] },
      turned: { x: 13, y: 25, rows: ['.dddd.', 'dDDddd', 'aedddd', 'aaeeea', 'aAaaaa', 'aaaaaa', 'llllLG'] } },
    left: {
      hair: { x: 8, y: 8, rows: [
        '........hh......',
        '....h..hhhh..h..',
        '...hhhhihhhhhh..',
        '..hhHHhihhhihhh.',
        '.hhHHhhihhhhihh.',
        '.hhHhhihhhhihhhh',
        'hhhhhihhhhihhhh.',
        '.hhhhihhhihhhhhh',
        '.ihihhhhihhhhih.',
        '.hihiihhihhihhhh',
        '.hi.ihi.ihhihhh.',
        '.hi...i..ihhihhh',
        '.i........ihhih.',
        '.i........ihhihh',
        '...........ihii.',
        '...........iii..'] },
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
    colors: { hair: [200, 50, 42], skin: [24, 27, 96], main: [102, 54, 56], sub: [42, 20, 88],
      pants: [30, 24, 46], leather: [20, 58, 60], metal: [40, 50, 80], eye: [150, 48, 56] },
    body: { shoulder: 3.6 },
    arm: { up: 'aAaaa', lo: 'aaadd' }, leg: 'ppppppLLlll',
    skirt: { len: 7, wide: 3.8, narrow: 3, flare: 1.4, fold: 'aAabaaabaaAab', hem: 'D' },
    gear: [{ at: [[1.5, -4.2, 12.4], [1.2, -4.6, 10.2]], letters: 'mLll', r: 1.6 }],                    // 薬草の袋。左の腰
    sway: { from: 22, much: 1 }, eye: 'lash',
    right: {
      behind: { x: 9, y: 22, rows: ['hhiiiiiii', 'hhiiiiiii', 'hhiiiiii', 'hhiiiiii', 'ihhiiii', '.ihhii', '..iii'] },
      hair: { x: 8, y: 9, rows: [
        '.....hhhhhh.....',
        '...hhhhhhhhhh...',
        '..hhhhhHHhhhhh..',
        '..hhHHHhhHHHhh..',
        '.hhHHhhHhhhHHhh.',
        '.hhhhhhhhhhhhhh.',
        '.hhhhihhhihhihh.',
        '.hhhihhhhihhhih.',
        '.hhAAhhihhihhih.',
        '.hhaaiiii.iiiih.',
        '.hhhhi.......ih.',
        '.hhhhi.......ih.',
        '.hhhhi.......ih.',
        '.hhhhi.......ih.',
        '.hhhhi.......ih.',
        '.ihhhi......ihh.',
        '..DDD........DD.',
        '.hhhhi......hhh.',
        'hhhihh......ihhh',
        'hhi.hi.......ihi',
        '.i...i..........'] },
      body: { x: 12, y: 25, rows: ['.DDDDDD.', 'aDDDDDDD', 'aaeDDDDe', 'aaaeDDea', 'aAaaeeaa', 'aaaaabaa', 'lLllllll'] },
      turned: { x: 13, y: 25, rows: ['.DDDD.', 'aDDDDD', 'aaeDDD', 'aaaeed', 'aAaaaa', 'aaaaaa', 'lLllll'] } },
    left: {
      behind: { x: 14, y: 22, rows: ['iiiiiiihh', 'iiiiiiihh', '.iiiiiihh', '.iiiiiihh', '..iiiihhi', '...iihhi.', '....iii..'] },
      hair: { x: 8, y: 9, rows: [
        '.....hhhhhh.....',
        '...hhhhhhhhhh...',
        '..hhHHHhhhhhhh..',
        '..hHHhhHHHhhhh..',
        '.hhhhhhhhhHHhhh.',
        '.hhhhhhhhhhhhhh.',
        '.hhihhihhhihhhh.',
        '.hihhhihhhhihhh.',
        '.hihhihhihhihhh.',
        '.hiiii.iiiiihhh.',
        '.hi.......ihhhh.',
        '.hi.......ihhhh.',
        '.hi.......ihhhh.',
        '.hi.......ihhhh.',
        '.hi.......ihhhh.',
        '.hhi......ihhhi.',
        '.DD........DDD..',
        '.hhh......ihhhh.',
        'hhhi......hhihhh',
        'ihi.......ih.ihh',
        '..........i...i.'] },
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
    arm: { up: 'aAaaa', lo: 'aaaad', r: 1.3 }, sway: { from: 21, much: 0.8 }, eye: 'lash', leg: 'ppppppLLlll',
    skirt: { len: 8, robe: true, wide: 3.8, narrow: 3, flare: 2.2, fold: 'aaAabaaddaabaaAba', hem: 'd' },
    right: {
      hat: hatOf(tipAway, ['......dddDDDdddde.....', '......edddddddGGe.....']),
      hair: { x: 8, y: 16, rows: [
        '.hhhhhhhhhhhhhh.',
        'hhhihhhhihhhihh.',
        'hhihhhi.ihhihih.',
        'hhihhi.......ih.',
        '.hihhi.......ihh',
        '.hhihi.......ihh',
        'hhhihi.......ih.',
        'hhihhi......ihi.',
        '.hihhi......ihhh',
        'hhhii........ihh',
        'hhihi........hi.',
        '.iii..........i.'] },
      body: { x: 12, y: 25, rows: ['.aaaadd.', 'aaaaaddd', 'aaaaadda', 'aAaaadda', 'aAaaadda', 'aaaaadda', 'lllllGGl'] },
      turned: { x: 13, y: 25, rows: ['.aaadd', 'aaaadd', 'aaaaad', 'aAaaad', 'aAaaad', 'aaaaad', 'lllllG'] } },
    left: {
      hat: hatOf(tipRight, ['......dddDDDdddde.....', '......edGGdddddee.....']),
      hair: { x: 8, y: 16, rows: [
        '.hhhhhhhhhhhhhh.',
        '.hihhhihhhihhhhh',
        '.hihhihi.ihhhihh',
        '.hi.......ihhihh',
        'hhi.......ihhhi.',
        'hhi.......ihihh.',
        '.hi.......hihhhh',
        '.ihi......ihhihh',
        'hhhi......hhihi.',
        'hhi........iihhh',
        '.ih........ihihh',
        '.i..........iii.'] },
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
    sway: { from: 26, much: 0.6 }, eye: 'old',
    right: {
      hair: { x: 7, y: 11, cast: false, rows: [
        '......ssssss....',
        '....ssSSsssss...',
        '...sSSSSssssss..',
        '..ssSSsssssssss.',
        '..sssssssssssss.',
        '..hhsssssssssss.',
        'hhhhhHHHh.hHHHhh',
        '.hhhhhhhh..hhhhh',
        'hhhhhh.........h',
        '.hhhhh.........h',
        'hhihhh.........i',
        '..iihh..........'] },
      beard: { x: 11, y: 22, rows: ['h.hhhhhhhhh.', 'hhhHHhhHHhhh', 'hhhhhhhhhhhh', 'ihhhhhhhhhhh', '.hhihhhhihh.', '.ihihhhhihi.', '..iihhihhi..', '....ihhii...', '.....iii....'] },
      body: { x: 11, y: 25, rows: ['.aaaaaaaa.', 'aAallllLla', 'aaLlllllla', 'aallllllla', 'aallllllla', 'aallllllla', 'mmmmmmGGmm'] },
      turned: { x: 12, y: 25, rows: ['.aaaaaa', 'aAaaall', 'aAaalLl', 'aaaalll', 'aaaalll', 'aaaalll', 'mmmmmmG'] } },
    left: {
      hair: { x: 9, y: 11, cast: false, rows: [
        '....ssssss......',
        '...sSSSsssss....',
        '..sSSSSssssss...',
        '.ssSSsssssssss..',
        '.sssssssssssss..',
        '.sssssssssssshh.',
        'hhHHHh.hHHHhhhhh',
        'hhhhh..hhhhhhhh.',
        'h.........hhhhhh',
        'h.........hhhhh.',
        'i.........hhhihh',
        '..........hhii..'] },
      beard: { x: 9, y: 22, rows: ['.hhhhhhhhh.h', 'hhHHHhhHHhhh', 'hhhhhhhhhhhh', 'hhhhhhhhhhhi', '.hhihhhhihh.', '.ihihhhhihi.', '..ihhihhii..', '...iihhi....', '....iii.....'] },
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
    gear: [{ on: 'head', at: [[-7, 0, 33], [-12, 0, 33], [-15, 0, 28], [-14.5, 0, 22], [-12.5, 0, 17]], letters: 'DDhHhhhhhhhhhi', r: 1.6, sway: true, under: true }],   // 結んだ髪
    sway: { from: 20, much: 0.4 }, eye: 'lash',
    right: {
      hair: { x: 8, y: 8, rows: [
        '......hhhhh.....',
        '....hhhhhhhhh...',
        '...hhHHHhhhhhh..',
        '..hhHHhihhhhhhh.',
        '.hhhHhihhHhihhh.',
        '.hhhhhihHhhihhhh',
        '.DDdDDDDDDDDDDD.',
        '.hhhihhhihhihhh.',
        '.hhihhhihhi.ihh.',
        '.hhihhi.i....ih.',
        '.ihhhi........i.',
        '.ihhhi..........',
        '..ihhi..........',
        '..ihhi..........',
        '..iihi..........',
        '...ihi..........'] },
      body: { x: 12, y: 25, rows: ['.DaaaaD.', 'aaDaaDaa', 'aaaDDaaa', 'aAaaDdaa', 'aAaaaaaa', 'aaaaaaaa', 'lllllGGl'] },
      turned: { x: 13, y: 25, rows: ['.DaaaD', 'aaDaDa', 'aAaDDa', 'aAaaDd', 'aAaaaa', 'aaaaaa', 'llllGl'] } },
    left: {
      hair: { x: 8, y: 8, rows: [
        '.....hhhhh......',
        '...hhhhhhhhh....',
        '..hhHHHhhhhhhh..',
        '.hhHHhhihhhhhhh.',
        '.hhHhhihhhihhhh.',
        'hhhhihhhhihhhhh.',
        '.DDDDDDDDDdDDDD.',
        '.hhhihhihhhihhh.',
        '.hhi.ihhihhhihh.',
        '.hi....i.ihhihh.',
        '.i........ihhhi.',
        '..........ihhhi.',
        '..........ihhi..',
        '..........ihhi..',
        '..........ihii..',
        '..........ihi...'] },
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
      hair: { x: 8, y: 13, rows: [
        '.hhhhhhhhhhhhh..',
        '.hhhihhhihhihhh.',
        '.hhihhhihhi.ihh.',
        'hhhihhi.ih...ih.',
        'hhihhhi.......i.',
        '.hihhhi.......i.',
        'hhihhi........i.',
        'hhhihi..........',
        '.hhihhi.........',
        '.ihhihi.........',
        '..ihhii.........',
        '...iii..........'] },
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
      hair: { x: 8, y: 13, rows: [
        '..hhhhhhhhhhhhh.',
        '.hhhihhihhhihhh.',
        '.hhi.hhihhhhihh.',
        '.hi...hi.ihhihhh',
        '.i.......ihhhihh',
        '.i.......ihhhih.',
        '.i........ihhihh',
        '..........ihihhh',
        '.........ihhihh.',
        '.........ihihhi.',
        '.........iihhi..',
        '..........iii...'] },
      body: { x: 12, y: 25, rows: ['.dddddd.', 'aaddddaa', 'aaGddaaa', 'aadaaAaa', 'aaGaaaaa', 'aaaaaaaa', 'lGGlllll'] },
      turned: { x: 13, y: 25, rows: ['.dddd.', 'ddddaa', 'Gddaaa', 'aaaAaa', 'Gaaaaa', 'aaaaaa', 'lGllll'] } }
  };

  return [kenshi, kaji, yari, kusushi, ju, majo];                 // 剣、大剣、槍、弓、銃、杖
})();
