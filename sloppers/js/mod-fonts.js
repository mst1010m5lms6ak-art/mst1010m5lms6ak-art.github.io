/* ==========================================================================
   Module 1: Fonts Gallery (Zero External Fonts — System Stacks + Procedural)
   ========================================================================== */
(function () {
  'use strict';

  const MODERN_STACKS = [
    { id: 'mfs-system-ui', name: 'System UI（OS標準UI）', devName: 'modern-font-stacks: system-ui', css: 'system-ui, sans-serif', use: '汎用ゲームUI・設定画面・ボタンラベル' },
    { id: 'mfs-transitional', name: 'Transitional（移行期セリフ）', devName: 'modern-font-stacks: transitional', css: "Charter, 'Bitstream Charter', 'Sitka Text', Cambria, serif", use: '物語・日記・歴史系UI本文' },
    { id: 'mfs-old-style', name: 'Old Style（オールドスタイル）', devName: 'modern-font-stacks: old-style', css: "'Iowan Old Style', 'Palatino Linotype', 'URW Palladio L', P052, serif", use: '古典ファンタジー・章タイトル・碑文' },
    { id: 'mfs-humanist', name: 'Humanist（ヒューマニスト）', devName: 'modern-font-stacks: humanist', css: "Seravek, 'Gill Sans Nova', Ubuntu, Calibri, 'DejaVu Sans', source-sans-pro, sans-serif", use: '読みやすい長文ガイド・チュートリアル' },
    { id: 'mfs-geometric', name: 'Geometric Humanist（幾何学系）', devName: 'modern-font-stacks: geometric-humanist', css: "Avenir, Montserrat, Corbel, 'URW Gothic', source-sans-pro, sans-serif", use: 'モダン・SF・パズル・ミニマルHUD' },
    { id: 'mfs-classical', name: 'Classical Humanist（古典サンセリフ）', devName: 'modern-font-stacks: classical-humanist', css: "Optima, Candara, 'Noto Sans', source-sans-pro, sans-serif", use: '上品なアドベンチャー・魔法世界メニュー' },
    { id: 'mfs-neo-grotesque', name: 'Neo-Grotesque（ネオグロテスク）', devName: 'modern-font-stacks: neo-grotesque', css: "Inter, Roboto, 'Helvetica Neue', 'Arial Nova', 'Nimbus Sans', Arial, sans-serif", use: '明快な計器ラベル・スポーツスコアボード' },
    { id: 'mfs-mono-slab', name: 'Monospace Slab Serif（タイプライター等幅）', devName: 'modern-font-stacks: monospace-slab-serif', css: "'Nimbus Mono PS', 'Courier New', monospace", use: '調査メモ・推理・レトロ端末ログ' },
    { id: 'mfs-mono-code', name: 'Monospace Code（コード等幅）', devName: 'modern-font-stacks: monospace-code', css: "ui-monospace, 'Cascadia Code', 'Source Code Pro', Menlo, Consolas, 'DejaVu Sans Mono', monospace", use: 'HP/タイム/座標・コンソールUI・デバッグHUD' },
    { id: 'mfs-industrial', name: 'Industrial（工業・幅狭ディスプレイ）', devName: 'modern-font-stacks: industrial', css: "Bahnschrift, 'DIN Alternate', 'Franklin Gothic Medium', 'Nimbus Sans Narrow', sans-serif-condensed, sans-serif", use: 'ミリタリー・レース・ロボ計器・警告表示' },
    { id: 'mfs-rounded', name: 'Rounded Sans（丸ゴシック・ディスプレイ）', devName: 'modern-font-stacks: rounded-sans', css: "ui-rounded, 'Hiragino Maru Gothic ProN', Quicksand, Comfortaa, 'Arial Rounded MT Bold', Calibri, sans-serif", use: 'カジュアル・育成・子ども向け・ポップUI' },
    { id: 'mfs-slab-serif', name: 'Slab Serif（スラブセリフ）', devName: 'modern-font-stacks: slab-serif', css: "Rockwell, 'Rockwell Nova', 'Roboto Slab', 'DejaVu Serif', 'Sitka Small', serif", use: '西部劇・ボードゲーム・力強いロゴ見出し' },
    { id: 'mfs-antique', name: 'Antique（アンティーク）', devName: 'modern-font-stacks: antique', css: "Superclarendon, 'Bookman Old Style', 'URW Bookman', 'Georgia Pro', Georgia, serif", use: 'ビクトリア調・スチームパンク・書籍風メニュー' },
    { id: 'mfs-didone', name: 'Didone（ディドニ高コントラスト）', devName: 'modern-font-stacks: didone', css: "Didot, 'Bodoni MT', 'Noto Serif Display', 'URW Palladio L', P052, Sylfaen, serif", use: '劇的タイトル・ミステリー・章見出し' },
    { id: 'mfs-handwritten', name: 'Handwritten（手書き風）', devName: 'modern-font-stacks: handwritten', css: "'Segoe Print', 'Bradley Hand', Chilanka, casual, cursive", use: '手帳メモ・手紙・絵本風インディーゲーム' }
  ];

  const JP_STACKS = [
    { id: 'jp-ui-gothic', name: '日本語ゲームUI標準ゴシック', devName: 'jp-stack: ui-gothic', css: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Yu Gothic UI", "Noto Sans JP", Meiryo, sans-serif', use: '全OSで崩れにくい万能HUD・メニュー・ボタン（英数優先配置）' },
    { id: 'jp-ud-gothic', name: '高視認UDゴシック（誤読防止）', devName: 'jp-stack: ud-gothic', css: '"Segoe UI", "BIZ UDPGothic", "Hiragino Sans", "Noto Sans JP", "Yu Gothic UI", sans-serif', use: '0とO、1とlの判別が重要なRPG数値・長文チュートリアル' },
    { id: 'jp-mincho', name: '日本語ストーリー明朝（和風・幻想）', devName: 'jp-stack: story-mincho', css: 'Georgia, Cambria, "Hiragino Mincho ProN", "Yu Mincho", "BIZ UDMincho", "Noto Serif JP", "MS PMincho", serif', use: 'ノベル・和風アクション・ホラー・重厚なRPGセリフ' },
    { id: 'jp-maru', name: '日本語やわらか丸ゴシック', devName: 'jp-stack: casual-maru', css: 'ui-rounded, "Hiragino Maru Gothic ProN", "Yu Gothic UI", Meiryo, "Noto Sans JP", sans-serif', use: 'パズル・農場シム・会話バルーン・カジュアルUI' },
    { id: 'jp-mono', name: '日英等幅（ステータス・ログ・ASCII）', devName: 'jp-stack: jp-monospace', css: 'ui-monospace, Consolas, Menlo, "BIZ UDGothic", "MS Gothic", "Osaka-Mono", monospace', use: '戦闘ログ・ローグライク・表形式ステータス整列' },
    { id: 'jp-display-bold', name: '太字インパクト見出し（タイトル・警告）', devName: 'jp-stack: display-heavy', css: 'Bahnschrift, "Arial Black", "Hiragino Sans", "Yu Gothic", "Noto Sans JP", sans-serif', use: 'STAGE CLEAR / BOSS WARNING / コンボ見出し（weight 800推奨）', extraCss: 'font-weight: 800; letter-spacing: 0.04em;' },
    { id: 'jp-tabular-num', name: '等幅数字 HUD（ブレ防止 tabular-nums）', devName: 'jp-stack: tabular-hud-numeric', css: 'Bahnschrift, "Segoe UI", "Helvetica Neue", "Hiragino Sans", "Noto Sans JP", sans-serif', use: 'カウントアップしても横幅がガタつかないHP・タイマー・スコア', extraCss: 'font-variant-numeric: tabular-nums; font-weight: 700;' },
    { id: 'jp-retro-win', name: 'レトロPC / 低解像度クッキリ書体', devName: 'jp-stack: retro-bitmap-like', css: '"MS Gothic", "MS PGothic", "Osaka", Consolas, monospace', use: '90年代PCゲーム・ノスタルジック端末・軽量UI' }
  ];

  const OS_PROBE_FONTS = [
    { family: 'Segoe UI', os: 'Windows', cat: '欧文UI' },
    { family: 'Bahnschrift', os: 'Windows 10/11', cat: '工業・幅狭' },
    { family: 'Consolas', os: 'Windows', cat: '欧文等幅' },
    { family: 'Yu Gothic UI', os: 'Windows 10/11', cat: '和文UIゴシック' },
    { family: 'BIZ UDPGothic', os: 'Windows 11', cat: '和文UDゴシック' },
    { family: 'BIZ UDMincho', os: 'Windows 11', cat: '和文UD明朝' },
    { family: 'Meiryo', os: 'Windows', cat: '和文ゴシック' },
    { family: 'Yu Mincho', os: 'Windows/macOS', cat: '和文明朝' },
    { family: 'MS Gothic', os: 'Windows', cat: '和文等幅' },
    { family: 'Hiragino Sans', os: 'macOS/iOS', cat: '和文ゴシック' },
    { family: 'Hiragino Mincho ProN', os: 'macOS/iOS', cat: '和文明朝' },
    { family: 'Hiragino Maru Gothic ProN', os: 'macOS', cat: '和文丸ゴシック' },
    { family: 'Avenir', os: 'macOS/iOS', cat: '幾何学欧文' },
    { family: 'Optima', os: 'macOS/iOS', cat: '古典欧文' },
    { family: 'Menlo', os: 'macOS/iOS', cat: '欧文等幅' },
    { family: 'Roboto', os: 'Android/ChromeOS', cat: '欧文UI' },
    { family: 'Noto Sans JP', os: 'Android/Win11', cat: '和文ゴシック' },
    { family: 'Noto Serif JP', os: 'Android', cat: '和文明朝' },
    { family: 'Georgia', os: 'Win/Mac/iOS', cat: '欧文セリフ' },
    { family: 'Impact', os: 'Win/Mac', cat: '極太ロゴ' },
    { family: 'Rockwell', os: 'Win/Mac', cat: 'スラブセリフ' },
    { family: 'Courier New', os: '全OS共通', cat: 'タイプ等幅' }
  ];

  /* Compact 5x7 crisp retro pixel font (expanded to 8px cell with 1px spacing) */
  const BITMAP_5X7 = {
    '0': ['01110','10001','10011','10101','11001','10001','01110'],
    '1': ['00100','01100','00100','00100','00100','00100','01110'],
    '2': ['01110','10001','00001','00110','01000','10000','11111'],
    '3': ['11110','00001','00001','01110','00001','00001','11110'],
    '4': ['00010','00110','01010','10010','11111','00010','00010'],
    '5': ['11111','10000','11110','00001','00001','10001','01110'],
    '6': ['01110','10000','11110','10001','10001','10001','01110'],
    '7': ['11111','00001','00010','00100','01000','01000','01000'],
    '8': ['01110','10001','10001','01110','10001','10001','01110'],
    '9': ['01110','10001','10001','01111','00001','00001','01110'],
    'A': ['01110','10001','10001','11111','10001','10001','10001'],
    'B': ['11110','10001','10001','11110','10001','10001','11110'],
    'C': ['01110','10001','10000','10000','10000','10001','01110'],
    'D': ['11110','10001','10001','10001','10001','10001','11110'],
    'E': ['11111','10000','10000','11110','10000','10000','11111'],
    'F': ['11111','10000','10000','11110','10000','10000','10000'],
    'G': ['01110','10001','10000','10111','10001','10001','01110'],
    'H': ['10001','10001','10001','11111','10001','10001','10001'],
    'I': ['01110','00100','00100','00100','00100','00100','01110'],
    'J': ['00111','00010','00010','00010','10010','10010','01100'],
    'K': ['10001','10010','10100','11000','10100','10010','10001'],
    'L': ['10000','10000','10000','10000','10000','10000','11111'],
    'M': ['10001','11011','10101','10001','10001','10001','10001'],
    'N': ['10001','11001','10101','10011','10001','10001','10001'],
    'O': ['01110','10001','10001','10001','10001','10001','01110'],
    'P': ['11110','10001','10001','11110','10000','10000','10000'],
    'Q': ['01110','10001','10001','10001','10101','10010','01101'],
    'R': ['11110','10001','10001','11110','10100','10010','10001'],
    'S': ['01111','10000','10000','01110','00001','00001','11110'],
    'T': ['11111','00100','00100','00100','00100','00100','00100'],
    'U': ['10001','10001','10001','10001','10001','10001','01110'],
    'V': ['10001','10001','10001','10001','10001','01010','00100'],
    'W': ['10001','10001','10001','10001','10101','11011','10001'],
    'X': ['10001','10001','01010','00100','01010','10001','10001'],
    'Y': ['10001','10001','01010','00100','00100','00100','00100'],
    'Z': ['11111','00001','00010','00100','01000','10000','11111'],
    '!': ['00100','00100','00100','00100','00100','00000','00100'],
    '?': ['01110','10001','00001','00110','00100','00000','00100'],
    '+': ['00000','00100','00100','11111','00100','00100','00000'],
    '-': ['00000','00000','00000','11111','00000','00000','00000'],
    '/': ['00001','00010','00010','00100','01000','01000','10000'],
    ':': ['00000','00100','00100','00000','00100','00100','00000'],
    '.': ['00000','00000','00000','00000','00000','01100','01100'],
    ' ': ['00000','00000','00000','00000','00000','00000','00000']
  };

  /* 7-Segment bitmask: a(top),b(tr),c(br),d(bot),e(bl),f(tl),g(mid) */
  const SEG7_MAP = {
    '0': [1,1,1,1,1,1,0], '1': [0,1,1,0,0,0,0], '2': [1,1,0,1,1,0,1],
    '3': [1,1,1,1,0,0,1], '4': [0,1,1,0,0,1,1], '5': [1,0,1,1,0,1,1],
    '6': [1,0,1,1,1,1,1], '7': [1,1,1,0,0,0,0], '8': [1,1,1,1,1,1,1],
    '9': [1,1,1,1,0,1,1], '-': [0,0,0,0,0,0,1], 'E': [1,0,0,1,1,1,1],
    'H': [0,1,1,0,1,1,1], 'P': [1,1,0,0,1,1,1], 'L': [0,0,0,1,1,1,0],
    ' ': [0,0,0,0,0,0,0]
  };

  /* Arcade Vector Stroke Glyphs (normalized 0..10 x 0..14 polylines) */
  const VECTOR_STROKES = {
    '0': [[[1,1],[9,1],[9,13],[1,13],[1,1]],[[1,11],[9,3]]],
    '1': [[[3,3],[5,1],[5,13]],[[2,13],[8,13]]],
    '2': [[[1,3],[3,1],[7,1],[9,3],[9,6],[1,13],[9,13]]],
    '3': [[[1,1],[9,1],[5,6],[9,9],[9,12],[7,13],[2,13],[1,11]]],
    '4': [[[7,13],[7,1],[1,9],[9,9]]],
    '5': [[[9,1],[1,1],[1,6],[7,6],[9,8],[9,12],[7,13],[1,13]]],
    '6': [[[8,1],[2,1],[1,6],[1,12],[3,13],[8,13],[9,11],[9,7],[1,7]]],
    '7': [[[1,1],[9,1],[4,13]]],
    '8': [[[1,1],[9,1],[9,13],[1,13],[1,1]],[[1,7],[9,7]]],
    '9': [[[9,7],[1,7],[1,2],[3,1],[9,1],[9,13],[2,13]]],
    'A': [[[1,13],[5,1],[9,13]],[[2.5,9],[7.5,9]]],
    'C': [[[9,2],[7,1],[2,1],[1,3],[1,11],[2,13],[7,13],[9,12]]],
    'D': [[[1,13],[1,1],[7,1],[9,4],[9,10],[7,13],[1,13]]],
    'E': [[[9,1],[1,1],[1,13],[9,13]],[[1,7],[7,7]]],
    'G': [[[9,2],[7,1],[2,1],[1,3],[1,11],[2,13],[8,13],[9,11],[9,7],[5,7]]],
    'H': [[[1,1],[1,13]],[[9,1],[9,13]],[[1,7],[9,7]]],
    'I': [[[2,1],[8,1]],[[5,1],[5,13]],[[2,13],[8,13]]],
    'L': [[[1,1],[1,13],[9,13]]],
    'M': [[[1,13],[1,1],[5,7],[9,1],[9,13]]],
    'N': [[[1,13],[1,1],[9,13],[9,1]]],
    'O': [[[2,1],[8,1],[9,3],[9,11],[8,13],[2,13],[1,11],[1,3],[2,1]]],
    'P': [[[1,13],[1,1],[8,1],[9,3],[9,6],[8,7],[1,7]]],
    'R': [[[1,13],[1,1],[8,1],[9,3],[9,6],[8,7],[1,7]],[[5,7],[9,13]]],
    'S': [[[9,2],[7,1],[2,1],[1,3],[1,6],[9,8],[9,11],[7,13],[2,13],[1,12]]],
    'T': [[[1,1],[9,1]],[[5,1],[5,13]]],
    'U': [[[1,1],[1,11],[3,13],[7,13],[9,11],[9,1]]],
    'V': [[[1,1],[5,13],[9,1]]],
    'W': [[[1,1],[2.5,13],[5,7],[7.5,13],[9,1]]],
    'X': [[[1,1],[9,13]],[[9,1],[1,13]]],
    '!': [[[5,1],[5,9]],[[5,12],[5,13]]],
    ' ': []
  };

  function detectFontAvailability(fontName) {
    const canvas = detectFontAvailability._c || (detectFontAvailability._c = document.createElement('canvas'));
    const ctx = canvas.getContext('2d');
    const testStr = 'mmmmmmmmmmlli漢字永0123456789';
    const baseFamilies = ['monospace', 'sans-serif', 'serif'];
    for (let i = 0; i < baseFamilies.length; i++) {
      ctx.font = '48px ' + baseFamilies[i];
      const baseW = ctx.measureText(testStr).width;
      ctx.font = '48px "' + fontName + '", ' + baseFamilies[i];
      const testW = ctx.measureText(testStr).width;
      if (Math.abs(testW - baseW) > 0.4) return true;
    }
    return false;
  }

  function drawBitmapText(canvas, text, scale, fg, outline) {
    const str = (text || 'HP 9999 CRIT!').toUpperCase();
    const charW = 6;
    const charH = 8;
    const pad = 4;
    const cols = Math.max(str.length, 1);
    const w = (cols * charW + pad * 2) * scale;
    const h = (charH + pad * 2) * scale;
    canvas.width = Math.min(Math.max(w, 220), 960);
    canvas.height = Math.max(h, 48);
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const drawPass = (dx, dy, color) => {
      ctx.fillStyle = color;
      for (let idx = 0; idx < str.length; idx++) {
        const glyph = BITMAP_5X7[str[idx]] || BITMAP_5X7['?'];
        const ox = (pad + idx * charW) * scale;
        const oy = pad * scale;
        for (let r = 0; r < glyph.length; r++) {
          for (let c = 0; c < glyph[r].length; c++) {
            if (glyph[r][c] === '1') {
              ctx.fillRect(ox + c * scale + dx, oy + r * scale + dy, scale, scale);
            }
          }
        }
      }
    };

    if (outline) {
      const o = Math.max(1, Math.floor(scale * 0.5));
      [[-o,0],[o,0],[0,-o],[0,o],[-o,-o],[o,-o],[-o,o],[o,o]].forEach(([dx,dy]) => drawPass(dx, dy, '#111418'));
    }
    drawPass(0, 0, fg);
  }

  function build7SegSVG(text, onCol, offCol) {
    const str = (text || '084290').toUpperCase().replace(/[^0-9\-EHPL ]/g, ' ').slice(0, 12);
    const cw = 32;
    const w = Math.max(str.length, 1) * cw + 12;
    const segPaths = [
      'M6,4 L22,4 L19,8 L9,8 Z',        // a
      'M23,5 L26,8 L25,21 L21,19 L21,9 Z', // b
      'M24,24 L23,37 L20,40 L18,36 L19,26 Z', // c
      'M6,41 L20,41 L17,37 L9,37 Z',     // d
      'M5,24 L9,26 L8,36 L4,39 L4,25 Z', // e
      'M6,5 L10,9 L9,19 L5,21 L5,8 Z',   // f
      'M7,22 L10,20 L20,20 L23,22 L20,24 L10,24 Z' // g
    ];
    let inner = '';
    for (let i = 0; i < str.length; i++) {
      const mask = SEG7_MAP[str[i]] || SEG7_MAP[' '];
      const tx = 6 + i * cw;
      inner += `<g transform="translate(${tx},4) skewX(-6)">`;
      for (let s = 0; s < 7; s++) {
        inner += `<path d="${segPaths[s]}" fill="${mask[s] ? onCol : offCol}"/>`;
      }
      inner += '</g>';
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} 52" height="52" style="max-width:100%;display:block">${inner}</svg>`;
  }

  function buildVectorStrokeSVG(text, strokeCol) {
    const str = (text || 'ARCADE 1982!').toUpperCase().slice(0, 18);
    const step = 14;
    const w = Math.max(str.length, 1) * step + 12;
    let lines = '';
    for (let i = 0; i < str.length; i++) {
      const strokes = VECTOR_STROKES[str[i]] || [];
      const ox = 6 + i * step;
      strokes.forEach((poly) => {
        const pts = poly.map(([x, y]) => `${(ox + x).toFixed(1)},${(y + 4).toFixed(1)}`).join(' ');
        lines += `<polyline points="${pts}" fill="none" stroke="${strokeCol}" stroke-width="1.6" stroke-linecap="square" stroke-linejoin="miter"/>`;
      });
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} 22" height="44" style="max-width:100%;display:block">${lines}</svg>`;
  }

  const PRESET_TEXTS = [
    { label: '日英混在RPG', text: 'HP 840/999 勇者は 128 ダメージを与えた！ CRIT!' },
    { label: '数値・タイマー', text: 'SCORE 012,480  TIME 03:45.89  LV.42' },
    { label: '物語セリフ', text: '「古い地図に記された塔は、霧の向こうにまだ建っている。」' },
    { label: 'タイトルロゴ', text: 'CHRONICLE OF IRON TOWER 1994' }
  ];

  GCA.registerModule({
    id: 'fonts',
    num: '01',
    group: 'core',
    label: '使用可能なフォント',
    shortLabel: 'フォント',
    desc: 'OS標準15+8種（CSS参照厳守）・自作文字3方式（自由改造OK）',

    onJump(sub) {
      if (this._switchTab) this._switchTab(sub);
    },

    mount(panel) {
      const state = {
        tab: 'jp',
        sample: PRESET_TEXTS[0].text,
        size: 20,
        weight: '600',
        tracking: 0,
        bg: 'paper',
        fx: 'none',
        procText: 'HP 9999 CRIT!',
        procScale: 4
      };

      panel.innerHTML = GCA.headerHTML(
        'MODULE 01 / TYPOGRAPHY & PROCEDURAL TEXT',
        '使用可能なフォント標本帳（外部フォント完全ゼロ）',
        'Modern Font Stacks 全15種・日本語ゲームUI標準スタック8種・この端末の搭載フォント自動実測・外部ファイル不要の自作ドット/7セグ/ベクター文字を一括体験できます。',
        ['Modern Stacks 15種', '日本語スタック 8種', '自作文字 3方式(改造OK)', 'OS実測 22書体']
      );

      panel.appendChild(GCA.makeSafetyBanner(
        'mixed',
        'フォントの利用区分（自作文字は自由改造OK／OS標準スタックはCSS参照のみ厳守）',
        'OS標準フォントスタックは「CSSの font-family 参照」でのみ安全です（OS内 .ttf/.otf ファイル抽出同梱や画像ベイク再配布はNG）。完全OS非依存＆自由に改変したい場合は「自作プロシージャル文字 (3方式)」をご利用ください。',
        [
          { label: '🟢 自由改造OKの自作文字へ →', cls: 'btn-primary', onClick: () => switchTab('proc') },
          { label: '詳細ルール → 11 知財監査', cls: 'btn-info', onClick: () => GCA.jumpTo('ip', 'audit') }
        ]
      ));

      /* Shared Live Playground Controls */
      const ctrl = GCA.el('div', { className: 'control-bar' });
      ctrl.innerHTML = `
        <div class="ctrl-group" style="flex:1 1 280px">
          <label class="ctrl-label" for="font-sample-in">試し打ち:</label>
          <input id="font-sample-in" class="ctrl-input" style="flex:1;min-width:180px" value="${GCA.esc(state.sample)}">
        </div>
        <div class="ctrl-group" id="font-presets"></div>
        <div class="ctrl-group">
          <label class="ctrl-label">サイズ <span id="font-sz-val">20</span>px</label>
          <input id="font-sz" class="ctrl-range" type="range" min="12" max="42" value="20" style="width:90px">
        </div>
        <div class="ctrl-group">
          <label class="ctrl-label">太さ</label>
          <select id="font-wt" class="ctrl-select">
            <option value="400">400 標準</option>
            <option value="600" selected>600 中太</option>
            <option value="800">800 極太</option>
          </select>
        </div>
        <div class="ctrl-group">
          <label class="ctrl-label">字間 <span id="font-tr-val">0</span>em</label>
          <input id="font-tr" class="ctrl-range" type="range" min="-0.04" max="0.2" step="0.01" value="0" style="width:78px">
        </div>
        <div class="ctrl-group">
          <label class="ctrl-label">背景</label>
          <select id="font-bg" class="ctrl-select">
            <option value="paper">紙面（明）</option>
            <option value="dark">暗室HUD</option>
            <option value="grid">設計グリッド</option>
            <option value="sky">空＋草原ゲーム背景</option>
          </select>
        </div>
        <div class="ctrl-group">
          <label class="ctrl-label">縁取り/影</label>
          <select id="font-fx" class="ctrl-select">
            <option value="none">なし</option>
            <option value="outline">2px黒縁取り（ゲーム定番）</option>
            <option value="shadow">硬質ドロップシャドウ</option>
          </select>
        </div>
      `;
      panel.appendChild(ctrl);

      const presetWrap = ctrl.querySelector('#font-presets');
      PRESET_TEXTS.forEach((p) => {
        const b = GCA.el('button', { type: 'button', className: 'btn btn-sm', text: p.label });
        b.addEventListener('click', () => {
          state.sample = p.text;
          ctrl.querySelector('#font-sample-in').value = p.text;
          updateSpecimens();
        });
        presetWrap.appendChild(b);
      });

      /* Subtabs */
      const tabs = GCA.el('div', { className: 'subtabs' });
      const tabDefs = [
        { id: 'jp',    label: '🟡 日本語ゲームUIスタック (8・CSS参照厳守)' },
        { id: 'mfs',   label: '🟡 Modern Font Stacks 欧文 (15・CSS参照厳守)' },
        { id: 'proc',  label: '🟢 自作プロシージャル文字 (3方式・自由改造OK)' },
        { id: 'probe', label: '🟡 この端末のOS書体実測 (22)' },
        { id: 'pair',  label: '🟢 ペアリング＆1080pサイズ基準' }
      ];
      function switchTab(id) {
        if (!tabDefs.some((t) => t.id === id)) return;
        state.tab = id;
        tabs.querySelectorAll('.subtab').forEach((x) => x.classList.toggle('active', x.dataset.ftab === id));
        renderTab();
      }
      this._switchTab = switchTab;

      tabDefs.forEach((t) => {
        const b = GCA.el('button', {
          type: 'button',
          className: 'subtab' + (t.id === state.tab ? ' active' : ''),
          text: t.label
        });
        b.dataset.ftab = t.id;
        b.addEventListener('click', () => switchTab(t.id));
        tabs.appendChild(b);
      });
      panel.appendChild(tabs);

      const body = GCA.el('div');
      panel.appendChild(body);

      function buildStackCards(list, categoryTag) {
        const grid = GCA.el('div', { className: 'card-grid' });
        list.forEach((item) => {
          const cssSnippet = `font-family: ${item.css};${item.extraCss ? '\n' + item.extraCss : ''}`;
          const card = GCA.el('article', { className: 'spec-card', id: 'card-' + item.id });
          card.innerHTML = `
            <div class="spec-card-head">
              <div>
                <h3 class="spec-card-title">${GCA.esc(item.name)}</h3>
                <span class="dev-id">${GCA.esc(item.devName)}</span>
              </div>
              ${GCA.safetyBadgeHTML('strict', 'CSS参照厳守')}
            </div>
            <div class="spec-card-body">
              <div class="font-stage-box font-bg-${state.bg}${state.fx !== 'none' ? ' font-fx-' + state.fx : ''}"
                   data-font-sample
                   style="font-family:${GCA.esc(item.css)};${item.extraCss || ''};font-size:${state.size}px;font-weight:${state.weight};letter-spacing:${state.tracking}em">
                ${GCA.esc(state.sample)}
              </div>
              <p class="muted-sm" style="margin-top:8px"><strong>向く用途:</strong> ${GCA.esc(item.use)}</p>
              <div class="card-strict-note">
                <span><strong>必須ルール:</strong> CSS指定のみOK（OS内フォント抽出同梱・画像化再配布NG）</span>
                <button type="button" class="btn btn-sm" data-go-proc>自作文字へ →</button>
              </div>
              <div class="mono" style="font-size:11px;color:var(--ink-muted);margin-top:6px;word-break:break-all">${GCA.esc(item.css)}</div>
            </div>
          `;
          card.querySelector('[data-go-proc]').addEventListener('click', () => switchTab('proc'));
          const actions = GCA.el('div', { className: 'spec-card-actions' });
          const bName = GCA.el('button', { type: 'button', className: 'btn btn-sm', text: '名称コピー' });
          bName.addEventListener('click', () => GCA.copyText(item.devName, item.devName));
          const bCss = GCA.el('button', { type: 'button', className: 'btn btn-sm btn-info', text: 'CSSコピー' });
          bCss.addEventListener('click', () => GCA.copyText(cssSnippet, item.name + ' CSS'));
          const bPin = GCA.makePinButton({
            key: 'font:' + item.id,
            category: 'フォント',
            title: item.name,
            devName: item.devName,
            note: item.use,
            snippet: cssSnippet
          });
          actions.append(bName, bCss, bPin);
          card.appendChild(actions);
          grid.appendChild(card);
        });
        return grid;
      }

      function renderProcedural() {
        const wrap = GCA.el('div');
        const bar = GCA.el('div', { className: 'control-bar' });
        bar.innerHTML = `
          <div class="ctrl-group" style="flex:1 1 240px">
            <label class="ctrl-label">英数字テスト:</label>
            <input id="proc-text-in" class="ctrl-input mono" style="flex:1" value="${GCA.esc(state.procText)}" placeholder="A-Z 0-9 !?+-/:.">
          </div>
          <div class="ctrl-group">
            <label class="ctrl-label">ドット倍率 <span id="proc-sc-val">${state.procScale}</span>x</label>
            <input id="proc-sc" class="ctrl-range" type="range" min="2" max="7" value="${state.procScale}">
          </div>
        `;
        wrap.appendChild(bar);

        const grid = GCA.el('div', { className: 'card-grid' });

        /* 1. 8x8 Bitmap Canvas Font */
        const c1 = GCA.el('article', { className: 'spec-card', id: 'card-proc-bitmap' });
        c1.innerHTML = `
          <div class="spec-card-head">
            <div>
              <h3 class="spec-card-title">自作 5×7/8px ドットビットマップ文字（Canvas 2D）</h3>
              <span class="dev-id">procedural-font: bitmap-5x7-canvas</span>
            </div>
            ${GCA.safetyBadgeHTML('free', '自由利用・改造OK')}
          </div>
          <div class="spec-card-body">
            <div class="font-stage-box font-bg-dark" style="padding:12px">
              <canvas id="proc-bmp-canvas" class="pixel-canvas" style="max-width:100%;height:auto"></canvas>
            </div>
            <p class="muted-sm" style="margin-top:8px">全端末・スマホで1ピクセルの狂いもなく同一描画。レトロRPGのHP/スコア/ダメージ数値に最適。</p>
          </div>
        `;
        const a1 = GCA.el('div', { className: 'spec-card-actions' });
        const b1n = GCA.el('button', { type: 'button', className: 'btn btn-sm', text: '名称コピー' });
        b1n.addEventListener('click', () => GCA.copyText('procedural-font: bitmap-5x7-canvas', 'bitmap-5x7-canvas'));
        const b1c = GCA.el('button', { type: 'button', className: 'btn btn-sm btn-info', text: 'JS描画コードコピー' });
        b1c.addEventListener('click', () => GCA.copyText(
          `// 5x7 ゼロ依存ビットマップ文字描画\nconst FONT_5X7 = ${JSON.stringify(BITMAP_5X7)};\nfunction drawPixelText(ctx, text, x, y, scale=3, color='#FFF1E8') {\n  ctx.fillStyle = color;\n  text.toUpperCase().split('').forEach((ch, idx) => {\n    const g = FONT_5X7[ch] || FONT_5X7[' '];\n    g.forEach((row, r) => { for (let c=0; c<row.length; c++) if (row[c]==='1') ctx.fillRect(x+(idx*6+c)*scale, y+r*scale, scale, scale); });\n  });\n}`,
          'Bitmap Font JS'
        ));
        a1.append(b1n, b1c, GCA.makePinButton({
          key: 'font:proc-bitmap',
          category: 'フォント',
          title: '自作ドットビットマップ文字 (5x7 Canvas)',
          devName: 'procedural-font: bitmap-5x7-canvas',
          note: 'OS非依存・レトロHUD/ダメージ数値'
        }));
        c1.appendChild(a1);
        grid.appendChild(c1);

        /* 2. 7-Segment LED Font */
        const c2 = GCA.el('article', { className: 'spec-card', id: 'card-proc-7seg' });
        c2.innerHTML = `
          <div class="spec-card-head">
            <div>
              <h3 class="spec-card-title">自作 7セグメントLEDデジタル数字（SVG）</h3>
              <span class="dev-id">procedural-font: seven-segment-svg</span>
            </div>
            ${GCA.safetyBadgeHTML('free', '自由利用・改造OK')}
          </div>
          <div class="spec-card-body">
            <div class="font-stage-box font-bg-dark" id="proc-7seg-host"></div>
            <p class="muted-sm" style="margin-top:8px">アーケードのタイマー・レースの速度計・SF残弾カウンタに。消灯セグメント残像で本物の計器感を出せます。</p>
          </div>
        `;
        const a2 = GCA.el('div', { className: 'spec-card-actions' });
        const b2n = GCA.el('button', { type: 'button', className: 'btn btn-sm', text: '名称コピー' });
        b2n.addEventListener('click', () => GCA.copyText('procedural-font: seven-segment-svg', 'seven-segment-svg'));
        const b2c = GCA.el('button', { type: 'button', className: 'btn btn-sm btn-info', text: 'SVGコピー' });
        b2c.addEventListener('click', () => GCA.copyText(build7SegSVG(state.procText.replace(/[^0-9\-EHPL ]/gi, '') || '084290', '#F5A623', '#2F261A'), '7-Segment SVG'));
        a2.append(b2n, b2c, GCA.makePinButton({
          key: 'font:proc-7seg',
          category: 'フォント',
          title: '自作7セグメントLED数字 (SVG)',
          devName: 'procedural-font: seven-segment-svg',
          note: 'タイマー・速度計・残弾カウンタ'
        }));
        c2.appendChild(a2);
        grid.appendChild(c2);

        /* 3. Vector Stroke Font */
        const c3 = GCA.el('article', { className: 'spec-card', id: 'card-proc-vector' });
        c3.innerHTML = `
          <div class="spec-card-head">
            <div>
              <h3 class="spec-card-title">自作アーケード単線ベクター文字（SVG Polyline）</h3>
              <span class="dev-id">procedural-font: arcade-vector-stroke</span>
            </div>
            ${GCA.safetyBadgeHTML('free', '自由利用・改造OK')}
          </div>
          <div class="spec-card-body">
            <div class="font-stage-box font-bg-dark" id="proc-vec-host"></div>
            <p class="muted-sm" style="margin-top:8px">ベクタースキャン筐体やワイヤーフレーム3D・レーダー画面に調和する、線分座標のみで構築された軽量文字。</p>
          </div>
        `;
        const a3 = GCA.el('div', { className: 'spec-card-actions' });
        const b3n = GCA.el('button', { type: 'button', className: 'btn btn-sm', text: '名称コピー' });
        b3n.addEventListener('click', () => GCA.copyText('procedural-font: arcade-vector-stroke', 'arcade-vector-stroke'));
        const b3c = GCA.el('button', { type: 'button', className: 'btn btn-sm btn-info', text: 'SVGコピー' });
        b3c.addEventListener('click', () => GCA.copyText(buildVectorStrokeSVG(state.procText, '#A7E8A1'), 'Vector Stroke SVG'));
        a3.append(b3n, b3c, GCA.makePinButton({
          key: 'font:proc-vector',
          category: 'フォント',
          title: '自作アーケード単線ベクター文字',
          devName: 'procedural-font: arcade-vector-stroke',
          note: 'ベクター画面・レーダーHUD向け'
        }));
        c3.appendChild(a3);
        grid.appendChild(c3);

        wrap.appendChild(grid);

        const redrawProc = () => {
          const bmp = wrap.querySelector('#proc-bmp-canvas');
          if (bmp) drawBitmapText(bmp, state.procText, state.procScale, '#FFF1E8', state.fx === 'outline');
          const segHost = wrap.querySelector('#proc-7seg-host');
          if (segHost) {
            const digits = state.procText.toUpperCase().replace(/[^0-9\-EHPL ]/g, '').trim() || '084290';
            segHost.innerHTML = build7SegSVG(digits, '#F29F24', '#2F271A');
          }
          const vecHost = wrap.querySelector('#proc-vec-host');
          if (vecHost) vecHost.innerHTML = buildVectorStrokeSVG(state.procText, '#B8E994');
        };

        bar.querySelector('#proc-text-in').addEventListener('input', (e) => {
          state.procText = e.target.value;
          redrawProc();
        });
        bar.querySelector('#proc-sc').addEventListener('input', (e) => {
          state.procScale = Number(e.target.value);
          bar.querySelector('#proc-sc-val').textContent = String(state.procScale);
          redrawProc();
        });

        setTimeout(redrawProc, 0);
        return wrap;
      }

      function renderOSProbe() {
        const box = GCA.el('div', { className: 'section-block' });
        const availCount = OS_PROBE_FONTS.filter((f) => detectFontAvailability(f.family)).length;
        box.innerHTML = `
          <div class="section-title">
            <span>このブラウザ・OS環境で実測検出された標準フォント（${availCount} / ${OS_PROBE_FONTS.length} 書体有効）</span>
            <span class="muted-sm">Canvas実測幅差分方式（完全オフライン・権限不要）</span>
          </div>
          <div class="data-table-wrap">
            <table class="data-table">
              <thead>
                <tr><th>判定</th><th>開発用フォント名</th><th>主な搭載OS</th><th>分類</th><th>実際の表示プレビュー</th><th>操作</th></tr>
              </thead>
              <tbody id="os-probe-tbody"></tbody>
            </table>
          </div>
        `;
        const tbody = box.querySelector('#os-probe-tbody');
        OS_PROBE_FONTS.forEach((f) => {
          const ok = detectFontAvailability(f.family);
          const tr = GCA.el('tr');
          tr.innerHTML = `
            <td><span class="pill ${ok ? 'pill-ok' : ''}">${ok ? '利用可能' : '未搭載/代替'}</span></td>
            <td><span class="dev-id">${GCA.esc(f.family)}</span></td>
            <td>${GCA.esc(f.os)}</td>
            <td>${GCA.esc(f.cat)}</td>
            <td style="font-family:'${GCA.esc(f.family)}', sans-serif;font-size:16px">HP 120 / 勇者の剣 ABC 0123</td>
            <td></td>
          `;
          const b = GCA.el('button', { type: 'button', className: 'btn btn-sm', text: '名称コピー' });
          b.addEventListener('click', () => GCA.copyText(`"${f.family}"`, f.family));
          tr.lastElementChild.appendChild(b);
          tbody.appendChild(tr);
        });
        return box;
      }

      function renderPairings() {
        const pairs = [
          { genre: '王道ファンタジーRPG', head: "Old Style / 明朝 (Georgia, 'Hiragino Mincho ProN', 'Yu Mincho', serif)", body: 'UDゴシック ("BIZ UDPGothic", "Hiragino Sans", sans-serif)', num: '等幅数字 tabular-nums', why: '見出しに物語の重みを出しつつ、HPや説明文は疲れにくいUDゴシックで可読性を両立。' },
          { genre: 'タクティカル計器・戦略', head: "Industrial (Bahnschrift, 'DIN Alternate', sans-serif)", body: 'UI標準ゴシック ("Segoe UI", "Hiragino Sans", sans-serif)', num: 'Monospace Code (Consolas, Menlo, monospace)', why: '幅狭工業フォントのラベル＋等幅数値で航空計器のような情報密度と整列感を確保。' },
          { genre: '和風アクション・ノベル', head: "明朝太字 ('Hiragino Mincho ProN', 'Yu Mincho', serif)", body: "明朝標準 ('Hiragino Mincho ProN', 'Yu Mincho', serif)", num: 'Didone / Georgia serif', why: '縦横どちらの和風画面でも筆致の気品を保ち、朱色アクセントと調和する。' },
          { genre: 'カジュアル・パズル', head: "Rounded Sans (ui-rounded, 'Hiragino Maru Gothic ProN', sans-serif)", body: 'UI標準ゴシック (Meiryo / Noto Sans JP)', num: 'Rounded Bold + 2px黒縁取り', why: '親しみやすい丸見出しと、明るい盤面上でも負けない黒縁取りスコアの組み合わせ。' },
          { genre: 'ホラー・推理・端末探索', head: "Monospace Slab ('Courier New', 'MS Mincho', monospace)", body: '日英等幅 ("BIZ UDGothic", "MS Gothic", monospace)', num: '7セグメントLED / 等幅', why: '報告書・観測ログ風の無機質さで緊張感を演出。紫ネオン等の安易な演出に頼らない。' }
        ];
        const wrap = GCA.el('div');
        const s1 = GCA.el('section', { className: 'section-block' });
        s1.innerHTML = `
          <div class="section-title"><span>ジャンル別・日本語×欧文フォントペアリング早見表（すべてOS標準ゼロ依存）</span></div>
          <div class="data-table-wrap">
            <table class="data-table">
              <thead><tr><th>ジャンル</th><th>見出し・タイトル</th><th>本文・UI説明</th><th>数値・HUD</th><th>設計ポイント</th></tr></thead>
              <tbody>
                ${pairs.map((p) => `<tr><td><strong>${GCA.esc(p.genre)}</strong></td><td class="mono" style="font-size:11.5px">${GCA.esc(p.head)}</td><td class="mono" style="font-size:11.5px">${GCA.esc(p.body)}</td><td class="mono" style="font-size:11.5px">${GCA.esc(p.num)}</td><td>${GCA.esc(p.why)}</td></tr>`).join('')}
              </tbody>
            </table>
          </div>
        `;
        const s2 = GCA.el('section', { className: 'section-block' });
        s2.innerHTML = `
          <div class="section-title"><span>Game Accessibility Guidelines 可読文字サイズ目安（1080p / スマホ換算）</span></div>
          <div style="display:flex;flex-direction:column;gap:10px">
            <div class="font-stage-box font-bg-dark" style="font-size:28px;font-weight:700">28px — TV / 1080p 通常UI最小推奨サイズ（HP 840/999）</div>
            <div class="font-stage-box font-bg-dark" style="font-size:20px;line-height:1.5;flex-direction:column;align-items:flex-start">
              <div style="font-size:11px;color:#F2C14E;font-family:var(--font-mono)">字幕設計基準: 1080pで46px以上（スマホ縮小時は16〜20px）・1行40字以内×2行・半透明暗帯</div>
              <div style="background:rgba(0,0,0,0.72);padding:6px 12px;margin-top:4px;border-left:4px solid #F2C14E">【案内人】「塔の東門は夜明けに開く。準備を整えておけ。」</div>
            </div>
            <div class="font-stage-box font-bg-paper" style="font-size:14px">14px — スマホ本文・説明文の実用下限サイズ（12px未満の多用はスマホ可読性が急落するため回避）</div>
          </div>
        `;
        wrap.append(s1, s2);
        return wrap;
      }

      function renderTab() {
        body.innerHTML = '';
        if (state.tab === 'jp') body.appendChild(buildStackCards(JP_STACKS, '日本語スタック'));
        else if (state.tab === 'mfs') body.appendChild(buildStackCards(MODERN_STACKS, 'Modern Stacks'));
        else if (state.tab === 'proc') body.appendChild(renderProcedural());
        else if (state.tab === 'pair') body.appendChild(renderPairings());
        else body.appendChild(renderOSProbe());
        GCA._syncPinButtons();
      }

      function updateSpecimens() {
        body.querySelectorAll('[data-font-sample]').forEach((el) => {
          el.textContent = state.sample;
          el.style.fontSize = state.size + 'px';
          el.style.fontWeight = state.weight;
          el.style.letterSpacing = state.tracking + 'em';
          el.className = 'font-stage-box font-bg-' + state.bg + (state.fx !== 'none' ? ' font-fx-' + state.fx : '');
        });
        const bmp = body.querySelector('#proc-bmp-canvas');
        if (bmp) drawBitmapText(bmp, state.procText, state.procScale, '#FFF1E8', state.fx === 'outline');
      }

      ctrl.querySelector('#font-sample-in').addEventListener('input', (e) => {
        state.sample = e.target.value;
        updateSpecimens();
      });
      ctrl.querySelector('#font-sz').addEventListener('input', (e) => {
        state.size = Number(e.target.value);
        ctrl.querySelector('#font-sz-val').textContent = String(state.size);
        updateSpecimens();
      });
      ctrl.querySelector('#font-wt').addEventListener('change', (e) => {
        state.weight = e.target.value;
        updateSpecimens();
      });
      ctrl.querySelector('#font-tr').addEventListener('input', (e) => {
        state.tracking = Number(e.target.value);
        ctrl.querySelector('#font-tr-val').textContent = state.tracking.toFixed(2);
        updateSpecimens();
      });
      ctrl.querySelector('#font-bg').addEventListener('change', (e) => {
        state.bg = e.target.value;
        updateSpecimens();
      });
      ctrl.querySelector('#font-fx').addEventListener('change', (e) => {
        state.fx = e.target.value;
        updateSpecimens();
      });

      renderTab();

      /* Register search entries */
      const searchList = [];
      JP_STACKS.forEach((it) => searchList.push({
        title: it.name, devName: it.devName, keywords: it.css + ' ' + it.use + ' フォント 日本語',
        onSelect: () => { state.tab = 'jp'; tabs.querySelector('[data-ftab="jp"]').click(); }
      }));
      MODERN_STACKS.forEach((it) => searchList.push({
        title: it.name, devName: it.devName, keywords: it.css + ' ' + it.use + ' font stack',
        onSelect: () => { state.tab = 'mfs'; tabs.querySelector('[data-ftab="mfs"]').click(); }
      }));
      searchList.push(
        { title: '自作ドットビットマップ文字 (5x7)', devName: 'procedural-font: bitmap-5x7-canvas', keywords: 'ドット ピクセル pixel bitmap font', onSelect: () => tabs.querySelector('[data-ftab="proc"]').click() },
        { title: '自作7セグメントLED数字', devName: 'procedural-font: seven-segment-svg', keywords: '7seg デジタル タイマー スコア', onSelect: () => tabs.querySelector('[data-ftab="proc"]').click() },
        { title: '自作アーケード単線ベクター文字', devName: 'procedural-font: arcade-vector-stroke', keywords: 'ベクター arcade stroke vector', onSelect: () => tabs.querySelector('[data-ftab="proc"]').click() }
      );
      GCA.registerSearchItems('fonts', searchList);
    }
  });
})();
