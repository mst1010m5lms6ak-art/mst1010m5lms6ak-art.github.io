/* ==========================================================================
   Module 5: Optimal Game-Screen Color Allocation List + CVD & WCAG 2.1 Audit
   - 12 Curated Game-Screen Palettes (Zero AI-Slop, No Neon-Purple Defaults)
   - Explicit 7-Role Area Allocation (%) + Design Rationale + 3 Live Mock Scenes
   - Machado 2009 linearRGB Colorblind Simulation (P/D/T/Luma) + WCAG 2.1 Matrix
   ========================================================================== */
(function () {
  'use strict';

  const ROLE_META = [
    { key: 'bg',      label: '遠景・空間ベース',   en: 'Background / Sky' },
    { key: 'terrain', label: '地形・床・壁',       en: 'Terrain / Playfield' },
    { key: 'player',  label: '自機・操作キャラ',   en: 'Player / Focus' },
    { key: 'hazard',  label: '敵・危険・警告',     en: 'Hazard / Enemy' },
    { key: 'pickup',  label: '報酬・ギミック目標', en: 'Interactive / Goal' },
    { key: 'uiBg',    label: 'UIパネル・HUD地',   en: 'HUD Surface' },
    { key: 'uiText',  label: 'UI文字・枠線',       en: 'HUD Text & Frame' }
  ];

  const PALETTES = [
    {
      id: 'pal-sunlit-rpg',
      name: '陽光ファンタジー冒険（王道2D RPG）',
      devName: 'palette-alloc: sunlit-fantasy-rpg',
      genre: '見下ろしRPG / 冒険アクション',
      origin: 'オリジナル実戦配分（60-25-15準拠）',
      rationale: '遠景と草原を中明度・低〜中彩度に抑えることで、白〜青の自機と赤橙の敵・黄金アイテムが背景に沈まず即座に視認できる。HUDは濃紺地に象牙文字で11:1以上の高コントラストを確保。',
      roles: {
        bg:      { hex: '#6E99B8', pct: 42, note: '澄んだ中彩度空（白飛び防止）' },
        terrain: { hex: '#557A46', pct: 28, note: '彩度を抑えた草地・石畳' },
        player:  { hex: '#FFF4DE', pct: 6,  note: '高明度マントで視線中心化' },
        hazard:  { hex: '#C9382B', pct: 5,  note: '敵・トゲの明快な朱赤' },
        pickup:  { hex: '#F2B830', pct: 4,  note: '宝箱・コインの黄金ハイライト' },
        uiBg:    { hex: '#182436', pct: 10, note: '背景から完全分離する濃紺枠' },
        uiText:  { hex: '#F7F3E6', pct: 5,  note: '純白より目に優しい象牙白' }
      }
    },
    {
      id: 'pal-dungeon-torch',
      name: '深層ダンジョン＆松明探索（暗室・紫ネオンなし）',
      devName: 'palette-alloc: deep-dungeon-torch',
      genre: 'ダンジョンRPG / ローグライク / メトロイドヴァニア',
      origin: 'オリジナル暗室設計（炭紺×石材×松明）',
      rationale: '暗所ステージでも「真っ黒＋紫ネオン」を避け、炭色背景と暖灰色の石床に明度差を設けて通路境界を明確化。自機を明青灰、松明や宝箱を琥珀色に振り、暗室でも長時間プレイして疲れない配分。',
      roles: {
        bg:      { hex: '#1B1F26', pct: 46, note: '完全黒を避けた炭紺の奥行き' },
        terrain: { hex: '#434A54', pct: 26, note: '歩ける石床と壁を明度差で分離' },
        player:  { hex: '#8CC5E3', pct: 6,  note: '暖色敵と色相分離した明青灰' },
        hazard:  { hex: '#E04D36', pct: 5,  note: '暗床に鋭く浮かぶ朱色' },
        pickup:  { hex: '#F0AE3C', pct: 4,  note: '松明・鍵の温かい琥珀色' },
        uiBg:    { hex: '#12151A', pct: 9,  note: '最暗階調でHUD枠を固定' },
        uiText:  { hex: '#EDE6D6', pct: 4,  note: '高視認の暖白テキスト' }
      }
    },
    {
      id: 'pal-tactical-olive',
      name: 'タクティカル計器＆戦略シミュレーション',
      devName: 'palette-alloc: tactical-olive-ochre',
      genre: 'SRPG / ミリタリー / ロボ・艦隊戦略',
      origin: '航空計器・地図印刷ベース',
      rationale: '盤面全体を低彩度オリーブとスレートで静かにまとめ、工業オレンジ（自軍/選択）と深紅（敵射程）だけが飛び出す高情報密度向けの配分。',
      roles: {
        bg:      { hex: '#262C29', pct: 44, note: '低彩度スレート地（計器ベース）' },
        terrain: { hex: '#495449', pct: 28, note: '作戦マップの地形グリッド' },
        player:  { hex: '#E68A2E', pct: 6,  note: '視認性最優先の工業オレンジ' },
        hazard:  { hex: '#D13B3B', pct: 5,  note: '敵ユニット・危険射程帯' },
        pickup:  { hex: '#94C973', pct: 4,  note: '補給地点・安全移動マス' },
        uiBg:    { hex: '#191D1B', pct: 9,  note: '引き締まった暗緑パネル' },
        uiText:  { hex: '#E4EAE4', pct: 4,  note: '冷たすぎない明灰文字' }
      }
    },
    {
      id: 'pal-handheld-4',
      name: 'レトロ携帯機 4階調オリーブ（モノクロ明度設計）',
      devName: 'palette-alloc: retro-handheld-olive-4shade',
      genre: 'レトロアクション / パズル / 携帯機風RPG',
      origin: '古典4階調LCD参考（商標名不使用）',
      rationale: '色相に一切頼らず「4段階の明度差だけ」で背景・地形・キャラ・UIを識別させる究極の教材パレット。色覚多様性100%完全対応の理想モデル。※商用表記に旧ハード商標名を使わないこと。',
      roles: {
        bg:      { hex: '#9BBC0F', pct: 48, note: '最明オリーブ（空・空間）' },
        terrain: { hex: '#8BAC0F', pct: 24, note: '第2階調（地面・背景模様）' },
        player:  { hex: '#0F380F', pct: 7,  note: '最暗インクで自機シルエット強調' },
        hazard:  { hex: '#306230', pct: 5,  note: '第3階調＋トゲ形状で敵識別' },
        pickup:  { hex: '#0F380F', pct: 3,  note: '白抜き枠＋最暗ドットで強調' },
        uiBg:    { hex: '#0F380F', pct: 9,  note: '最暗帯のHUDバー' },
        uiText:  { hex: '#9BBC0F', pct: 4,  note: '最明反転文字でくっきり表示' }
      }
    },
    {
      id: 'pal-fantasy-16',
      name: 'ファンタジーコンソール 16色準拠（明快アーケード）',
      devName: 'palette-alloc: fantasy-console-16-bright',
      genre: 'アーケード / ドット絵アクション / ミニゲーム',
      origin: '公開16色パレット規格参考（商標名不使用）',
      rationale: '定番16色規格から画面役割ごとに最適配置。濃紺(#1D2B53)の夜空と茶(#AB5236)の地形に対し、象牙白(#FFF1E8)・真紅(#FF004D)・明黄(#FFEC27)が瞬時に映える。※商用名に他社コンソール商標を使わないこと。',
      roles: {
        bg:      { hex: '#1D2B53', pct: 44, note: 'Dark Blue（夜空・空間）' },
        terrain: { hex: '#AB5236', pct: 26, note: 'Warm Brown（レンガ・大地）' },
        player:  { hex: '#29ADFF', pct: 6,  note: 'Bright Blue（鮮明な自機）' },
        hazard:  { hex: '#FF004D', pct: 6,  note: 'Alert Red（弾・トゲ・敵）' },
        pickup:  { hex: '#FFEC27', pct: 4,  note: 'Sun Yellow（コイン・星）' },
        uiBg:    { hex: '#000000', pct: 10, note: 'Black（明確なHUD帯）' },
        uiText:  { hex: '#FFF1E8', pct: 4,  note: 'Warm White（温かみある白）' }
      }
    },
    {
      id: 'pal-sweetie16',
      name: 'Sweetie 16 準拠（高調和インディーピクセル）',
      devName: 'palette-alloc: sweetie-16-grafxkid',
      genre: '横スクロールアクション / インディーRPG',
      origin: 'Lospec Verified: Sweetie 16 (GrafxKid)',
      rationale: '紫系に頼らず深い群青(#29366F)と青緑(#257179)で背景を統一し、珊瑚オレンジ(#EF7D57)と若草(#A7F070)を主役・ギミックに据えた抜群の視認バランス。',
      roles: {
        bg:      { hex: '#29366F', pct: 43, note: 'Sweetie16 Deep Blue（遠景）' },
        terrain: { hex: '#38B764', pct: 27, note: 'Sweetie16 Green（足場・草地）' },
        player:  { hex: '#F4F4F4', pct: 6,  note: 'Sweetie16 White（操作主役）' },
        hazard:  { hex: '#B13E53', pct: 5,  note: 'Sweetie16 Crimson（敵・危険）' },
        pickup:  { hex: '#FFCD75', pct: 5,  note: 'Sweetie16 Gold（アイテム）' },
        uiBg:    { hex: '#1A1C2C', pct: 10, note: 'Sweetie16 Ink Dark（HUD地）' },
        uiText:  { hex: '#73EFF7', pct: 4,  note: 'Sweetie16 Ice Cyan（計器文字）' }
      }
    },
    {
      id: 'pal-endesga32',
      name: 'Endesga 32 準拠（温冷対比ドット冒険）',
      devName: 'palette-alloc: endesga-32-adventure',
      genre: 'メトロイドヴァニア / クラフトサバイバル',
      origin: 'Lospec Verified: Endesga 32 (ENDESGA)',
      rationale: '人気1位クラスの実績パレットEndesga 32から、冷色の深藍背景と暖色のテラコッタ地形・黄金報酬を対比させ、画面に奥行きと立体感を生む王道配分。',
      roles: {
        bg:      { hex: '#262B44', pct: 44, note: 'Endesga Dark Slate Blue（背景）' },
        terrain: { hex: '#B86F50', pct: 27, note: 'Endesga Warm Terracotta（岩場）' },
        player:  { hex: '#2CE8F5', pct: 6,  note: 'Endesga Bright Cyan（自機）' },
        hazard:  { hex: '#E43B44', pct: 5,  note: 'Endesga Alert Red（敵・罠）' },
        pickup:  { hex: '#FEE761', pct: 4,  note: 'Endesga Sun Yellow（報酬）' },
        uiBg:    { hex: '#181425', pct: 10, note: 'Endesga Deep Ink（HUDパネル）' },
        uiText:  { hex: '#EAD4AA', pct: 4,  note: 'Endesga Parchment（読みやすい文字）' }
      }
    },
    {
      id: 'pal-slso8',
      name: 'SLSO8 黄昏・砂漠アドベンチャー（8色限定）',
      devName: 'palette-alloc: slso8-twilight-8color',
      genre: '雰囲気系探索 / 砂漠旅 / ストーリーゲーム',
      origin: 'Lospec Verified: SLSO8 (8色)',
      rationale: 'たった8色で夕暮れの空気感と操作視認性を両立。濃紺(#0D2B45)の影と砂金(#FFAA5E〜#FFECD6)の光の対比だけで極めて情緒的なゲーム画面が完成する。',
      roles: {
        bg:      { hex: '#203C56', pct: 44, note: '黄昏の深い群青空' },
        terrain: { hex: '#544E68', pct: 26, note: '夕陽の逆光を受けた岩・砂丘' },
        player:  { hex: '#FFECD6', pct: 6,  note: '最明クリーム色で逆光から分離' },
        hazard:  { hex: '#D08159', pct: 5,  note: '赤銅色の敵・障害物' },
        pickup:  { hex: '#FFAA5E', pct: 5,  note: '輝く夕陽アンバーの目標物' },
        uiBg:    { hex: '#0D2B45', pct: 10, note: '最暗紺のHUDバー' },
        uiText:  { hex: '#FFD4A3', pct: 4,  note: '温かい砂白テキスト' }
      }
    },
    {
      id: 'pal-ukiyoe-washi',
      name: '和風・浮世絵＆和紙アクション（明背景ベース）',
      devName: 'palette-alloc: japanese-ukiyoe-washi',
      genre: '和風剣戟 / カードバトル / 歴史SLG',
      origin: '伝統配色（和紙・藍・朱・墨・松葉）',
      rationale: '暗色ばかりになりがちなゲーム画面をあえて生成り和紙地(#EFE8D5)で設計。墨色地形と藍色自機に、朱色(#C43628)の一撃と金茶(#C9922A)が圧倒的な和の品格を生む。',
      roles: {
        bg:      { hex: '#EFE8D5', pct: 48, note: '生成り和紙ベース（目が疲れにくい明地）' },
        terrain: { hex: '#4B5E52', pct: 24, note: '落ち着いた松葉・瓦の地形' },
        player:  { hex: '#1F4B73', pct: 6,  note: '藍染の袴・装束で明快に分離' },
        hazard:  { hex: '#C43628', pct: 5,  note: '印章の朱色（敵・攻撃予告）' },
        pickup:  { hex: '#C9922A', pct: 4,  note: '金箔・小判の黄土金' },
        uiBg:    { hex: '#22201E', pct: 9,  note: '漆塗りの墨黒HUD枠' },
        uiText:  { hex: '#F7F1E1', pct: 4,  note: '和紙白のくっきり文字' }
      }
    },
    {
      id: 'pal-fog-horror',
      name: '霧の廃墟ホラー＆サバイバル（低彩度緊張設計）',
      devName: 'palette-alloc: muted-fog-horror',
      genre: 'ホラー探索 / ステルス / 終末サバイバル',
      origin: '低彩度グレースケール＋単色アクセント手法',
      rationale: '彩度を意図的に15%以下に落とした灰緑の霧で不安感を演出しつつ、危険色（暗赤）と光源（淡黄）だけに彩度を許すことで、最小限の情報でプレイヤーの視線を誘導する。',
      roles: {
        bg:      { hex: '#38403E', pct: 48, note: '霧のかかった低彩度灰緑' },
        terrain: { hex: '#252928', pct: 26, note: '湿った暗灰の床・廃材' },
        player:  { hex: '#C9C4B5', pct: 5,  note: 'くすんだ灰白のコート' },
        hazard:  { hex: '#A82626', pct: 5,  note: '唯一高彩度の鮮血クリムゾン' },
        pickup:  { hex: '#D4B66A', pct: 3,  note: 'かすかな懐中電灯・鍵の黄' },
        uiBg:    { hex: '#151716', pct: 9,  note: '静かな炭黒UIパネル' },
        uiText:  { hex: '#D6D2C4', pct: 4,  note: '眩しさを抑えた古紙文字' }
      }
    },
    {
      id: 'pal-crisp-puzzle',
      name: '昼の高明快パズル＆ボードゲーム（色覚配慮型）',
      devName: 'palette-alloc: high-clarity-puzzle',
      genre: '落ちものパズル / ボード / パーティゲーム',
      origin: 'Okabe-Ito 色覚ユニバーサル配慮ベース',
      rationale: 'P型・D型色覚でも混同しにくい「青・橙・黄・暗炭」のユニバーサル配色を採用。クリーム盤面上で駒やブロックを0.1秒で誤認なく見分けられる。',
      roles: {
        bg:      { hex: '#F3EFE4', pct: 45, note: '盤面を邪魔しない明るい象牙地' },
        terrain: { hex: '#D6CEBD', pct: 24, note: '控えめな格子ボード枠' },
        player:  { hex: '#0072B2', pct: 7,  note: 'Okabe-Ito Blue（操作ピース）' },
        hazard:  { hex: '#D55E00', pct: 6,  note: 'Okabe-Ito Vermilion（お邪魔・危険）' },
        pickup:  { hex: '#E69F00', pct: 5,  note: 'Okabe-Ito Orange-Gold（ボーナス）' },
        uiBg:    { hex: '#232830', pct: 9,  note: '引き締まったスコアボード枠' },
        uiText:  { hex: '#FFFFFF', pct: 4,  note: '最大コントラスト白文字' }
      }
    },
    {
      id: 'pal-1bit-ink',
      name: '1-Bit モノクロ2色＋ディザリング（極限コントラスト）',
      devName: 'palette-alloc: 1bit-monochrome-dither',
      genre: 'インディーミステリー / レトロPC / 1-bit RPG',
      origin: '1-bit グラフィック設計（暖黒×古紙白）',
      rationale: 'わずか2色（暖炭黒×象牙紙）のみを使用し、面積比率と市松ディザパターンで「背景・地形・キャラ・UI」をすべて表現。純黒×純白より目の残像を抑えた実戦2色。',
      roles: {
        bg:      { hex: '#1F1E1C', pct: 52, note: '暖みのある墨黒（空間・夜）' },
        terrain: { hex: '#383632', pct: 20, note: '実運用時は2色の25%ディザで表現' },
        player:  { hex: '#F0EAD8', pct: 6,  note: '象牙白シルエット（自機）' },
        hazard:  { hex: '#F0EAD8', pct: 5,  note: '白黒反転トゲ形状で敵を識別' },
        pickup:  { hex: '#F0EAD8', pct: 3,  note: '点滅・星形で報酬を区別' },
        uiBg:    { hex: '#1F1E1C', pct: 10, note: '白太枠＋墨黒地ウィンドウ' },
        uiText:  { hex: '#F0EAD8', pct: 4,  note: '象牙白（コントラスト 13.7:1）' }
      }
    },
    {
      id: 'pal-apollo-46',
      name: 'Apollo 準拠（深い群青×森林×暖金バランス）',
      devName: 'palette-alloc: apollo-maritime-46',
      genre: '探索アクション / RPG / ピクセル冒険',
      origin: 'Lospec Verified: Apollo (AdamCYounis)',
      rationale: '深藍(#172038)と森林緑(#25562E)で背景・足場を重厚に押さえ、白灰(#EBEDE9)・朱(#CF573C)・山吹(#DE9E41)を主役・危険・報酬へ割り当てた高汎用パレット。',
      roles: {
        bg:      { hex: '#172038', pct: 44, note: 'Apollo Deep Navy（夜空・奥行き）' },
        terrain: { hex: '#25562E', pct: 26, note: 'Apollo Forest Green（地形・木々）' },
        player:  { hex: '#EBEDE9', pct: 6,  note: 'Apollo Off-White（くっきり自機）' },
        hazard:  { hex: '#CF573C', pct: 5,  note: 'Apollo Vermilion（敵・危険）' },
        pickup:  { hex: '#DE9E41', pct: 5,  note: 'Apollo Gold（宝箱・目標）' },
        uiBg:    { hex: '#090A14', pct: 10, note: 'Apollo Ink（最暗HUD枠）' },
        uiText:  { hex: '#A4DDDB', pct: 4,  note: 'Apollo Pale Cyan（冷涼HUD文字）' }
      }
    },
    {
      id: 'pal-db16',
      name: 'DawnBringer 16 準拠（古典インディーRPG万能16色）',
      devName: 'palette-alloc: dawnbringer-16-classic',
      genre: 'クラシックRPG / ローグライク / 街づくり',
      origin: 'Lospec Verified: DawnBringer 16',
      rationale: '限られた16色で全バイオームを表現する古典名作パレット。落ち着いた藍(#30346D)と緑(#346524)の盤面上に象牙白自機と赤敵・黄目標が自然に際立つ。',
      roles: {
        bg:      { hex: '#30346D', pct: 43, note: 'DB16 Indigo Blue（遠景・夜空）' },
        terrain: { hex: '#346524', pct: 27, note: 'DB16 Moss Green（草原・地形）' },
        player:  { hex: '#DEEED6', pct: 6,  note: 'DB16 Cream White（操作主役）' },
        hazard:  { hex: '#D04648', pct: 6,  note: 'DB16 Crimson（敵・ダメージ）' },
        pickup:  { hex: '#DAD45E', pct: 4,  note: 'DB16 Ochre Yellow（報酬・鍵）' },
        uiBg:    { hex: '#140C1C', pct: 10, note: 'DB16 Deep Shadow（HUDパネル）' },
        uiText:  { hex: '#6DC2CA', pct: 4,  note: 'DB16 Sky Teal（高視認HUD文字）' }
      }
    },
    {
      id: 'pal-arctic-coral',
      name: '極地氷雪＆珊瑚アクセント（寒冷ステージ特化）',
      devName: 'palette-alloc: arctic-ice-coral',
      genre: '雪山アクション / サバイバル / 探索',
      origin: 'オリジナル寒暖対比設計',
      rationale: '白雪ステージは眩しすぎると敵弾が見えなくなるため、背景を淡い氷青灰(#C8DAE6)に抑え、濃紺自機と珊瑚オレンジ(#D95436)の敵・警告を明確に分離。',
      roles: {
        bg:      { hex: '#C8DAE6', pct: 48, note: '眩しさを抑えた氷空（高明度低彩度）' },
        terrain: { hex: '#7A99AE', pct: 24, note: '影のついた氷塊・雪原足場' },
        player:  { hex: '#1A3147', pct: 6,  note: '濃紺防寒着（白背景上で最大分離）' },
        hazard:  { hex: '#D95436', pct: 5,  note: '雪原で一発判別できる珊瑚朱' },
        pickup:  { hex: '#E09A24', pct: 4,  note: '温かい焚き火・補給アンバー' },
        uiBg:    { hex: '#182634', pct: 9,  note: '引き締まった極地ネイビーHUD' },
        uiText:  { hex: '#F5F8FA', pct: 4,  note: '高コントラスト雪白テキスト' }
      }
    },
    {
      id: 'pal-orbital-cockpit',
      name: '軌道コックピット計器（紫ネオンなしの硬派SF）',
      devName: 'palette-alloc: orbital-instrument-navy',
      genre: '宇宙STG / メカ・操縦 / 基地管理シム',
      origin: '航空計器・宇宙船パネル設計（AI-slop完全回避）',
      rationale: 'SFでも紫ネオン発光を使わず、深い海事ネイビー(#132030)と鉄鋼スレート(#34495C)に、計器琥珀(#E6A42E)と警告赤(#D94234)を組み合わせた実機感あるSF配分。',
      roles: {
        bg:      { hex: '#132030', pct: 46, note: '深い軌道ネイビー（紫味ゼロ）' },
        terrain: { hex: '#34495C', pct: 26, note: '艦体パネル・装甲足場' },
        player:  { hex: '#F2EFE6', pct: 6,  note: 'セラミック白の自機シルエット' },
        hazard:  { hex: '#D94234', pct: 5,  note: '警戒・敵ミサイルの信号赤' },
        pickup:  { hex: '#E6A42E', pct: 4,  note: '推進エネルギー・計器アンバー' },
        uiBg:    { hex: '#0C141E', pct: 9,  note: '無反射計器コンソール黒紺' },
        uiText:  { hex: '#9AD4D6', pct: 4,  note: '長時間見やすい淡青緑計器文字' }
      }
    }
  ];

  /* Exact WCAG 2.1 Relative Luminance & Contrast Ratio */
  function hexToRgb(hex) {
    const h = hex.replace('#', '');
    return [
      parseInt(h.slice(0, 2), 16),
      parseInt(h.slice(2, 4), 16),
      parseInt(h.slice(4, 6), 16)
    ];
  }

  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0, l = (max + min) / 2;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
      else if (max === g) h = ((b - r) / d + 2) * 60;
      else h = ((r - g) / d + 4) * 60;
    }
    return `hsl(${Math.round(h)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`;
  }

  function relativeLuminance(hex) {
    const [r, g, b] = hexToRgb(hex).map((c) => {
      const s = c / 255;
      return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  function contrastRatio(hexA, hexB) {
    const l1 = relativeLuminance(hexA);
    const l2 = relativeLuminance(hexB);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }

  function readableInk(bgHex) {
    return contrastRatio(bgHex, '#17191E') >= contrastRatio(bgHex, '#FFFFFF') ? '#17191E' : '#FFFFFF';
  }

  /* Draw 3 Authentic Mock Game Screens using the Selected Palette Roles */
  function drawMockGameScreen(canvas, pal, sceneMode) {
    const W = 540, H = 304;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    const c = pal.roles;

    if (sceneMode === 'side') {
      // 1) Side-Scroller Action Scene
      ctx.fillStyle = c.bg.hex;
      ctx.fillRect(0, 0, W, H);

      // Subtle distant hills (blended slightly toward terrain)
      ctx.fillStyle = c.terrain.hex;
      ctx.globalAlpha = 0.32;
      ctx.beginPath();
      ctx.moveTo(0, 210); ctx.lineTo(100, 140); ctx.lineTo(220, 196);
      ctx.lineTo(350, 125); ctx.lineTo(470, 185); ctx.lineTo(540, 150);
      ctx.lineTo(540, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 1;

      // Ground + floating platforms (Terrain ~26%)
      ctx.fillStyle = c.terrain.hex;
      ctx.fillRect(0, 224, W, 80);
      ctx.fillRect(190, 158, 128, 22);
      ctx.fillRect(364, 122, 110, 22);
      ctx.strokeStyle = c.uiBg.hex;
      ctx.lineWidth = 3;
      ctx.strokeRect(0, 224, W, 80);
      ctx.strokeRect(190, 158, 128, 22);
      ctx.strokeRect(364, 122, 110, 22);

      // Player Character (Focus Actor)
      const px = 112, py = 186;
      ctx.fillStyle = c.player.hex;
      ctx.fillRect(px, py, 24, 36);
      ctx.strokeStyle = c.uiBg.hex;
      ctx.lineWidth = 2;
      ctx.strokeRect(px, py, 24, 36);
      ctx.fillStyle = c.uiBg.hex;
      ctx.fillRect(px + 14, py + 8, 5, 5); // eye
      // Cape / weapon marker
      ctx.fillStyle = c.pickup.hex;
      ctx.fillRect(px + 24, py + 14, 14, 5);

      // Enemies & Spikes (Hazard)
      ctx.fillStyle = c.hazard.hex;
      // Spiky enemy on platform
      ctx.beginPath();
      ctx.moveTo(255, 130); ctx.lineTo(275, 158); ctx.lineTo(235, 158); ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Ground enemy
      ctx.fillRect(390, 192, 30, 32);
      ctx.strokeRect(390, 192, 30, 32);
      ctx.fillStyle = c.uiText.hex;
      ctx.fillRect(395, 200, 6, 5);
      // Hazard spikes
      ctx.fillStyle = c.hazard.hex;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(286 + i * 16, 224); ctx.lineTo(294 + i * 16, 208); ctx.lineTo(302 + i * 16, 224);
        ctx.closePath(); ctx.fill();
      }

      // Pickups (Coins & Goal Chest)
      ctx.fillStyle = c.pickup.hex;
      [212, 236, 405, 430].forEach((x, idx) => {
        const y = idx < 2 ? 136 : 98;
        ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = c.uiBg.hex; ctx.stroke();
      });
      // Goal flag on top-right platform
      ctx.fillStyle = c.uiText.hex; ctx.fillRect(452, 74, 4, 48);
      ctx.fillStyle = c.pickup.hex;
      ctx.beginPath(); ctx.moveTo(456, 74); ctx.lineTo(482, 84); ctx.lineTo(456, 94); ctx.closePath(); ctx.fill();

      // Top HUD Bar (UI Surface + UI Text)
      ctx.fillStyle = c.uiBg.hex;
      ctx.fillRect(0, 0, W, 42);
      ctx.strokeStyle = c.uiText.hex;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, 42); ctx.lineTo(W, 42); ctx.stroke();
      ctx.fillStyle = c.uiText.hex;
      ctx.font = 'bold 13px monospace';
      ctx.fillText('HP', 14, 26);
      ctx.strokeRect(40, 14, 116, 14);
      ctx.fillStyle = c.hazard.hex; ctx.fillRect(42, 16, 86, 10);
      ctx.fillStyle = c.uiText.hex;
      ctx.fillText('COIN 024', 180, 26);
      ctx.fillText('STAGE 1-2', 310, 26);
      ctx.fillText('TIME 184', 442, 26);

    } else if (sceneMode === 'topdown') {
      // 2) Top-Down 2D RPG Scene
      ctx.fillStyle = c.bg.hex;
      ctx.fillRect(0, 0, W, H);
      const T = 36;
      // Playfield floor room
      ctx.fillStyle = c.terrain.hex;
      ctx.fillRect(48, 28, W - 96, 190);
      ctx.strokeStyle = c.uiBg.hex;
      ctx.lineWidth = 2;
      for (let x = 48; x <= W - 48; x += T) {
        ctx.beginPath(); ctx.moveTo(x, 28); ctx.lineTo(x, 218); ctx.stroke();
      }
      for (let y = 28; y <= 218; y += T) {
        ctx.beginPath(); ctx.moveTo(48, y); ctx.lineTo(W - 48, y); ctx.stroke();
      }
      // Walls / pillars
      ctx.fillStyle = c.bg.hex;
      ctx.fillRect(156, 64, 72, 36); ctx.strokeRect(156, 64, 72, 36);
      ctx.fillRect(336, 100, 36, 72); ctx.strokeRect(336, 100, 36, 72);

      // Hero
      ctx.fillStyle = c.player.hex;
      ctx.beginPath(); ctx.arc(138, 148, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Enemies
      ctx.fillStyle = c.hazard.hex;
      [[300, 82], [412, 154]].forEach(([ex, ey]) => {
        ctx.beginPath();
        ctx.moveTo(ex, ey - 14); ctx.lineTo(ex + 14, ey); ctx.lineTo(ex, ey + 14); ctx.lineTo(ex - 14, ey);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      });
      // Treasure chest & key
      ctx.fillStyle = c.pickup.hex;
      ctx.fillRect(422, 48, 28, 22); ctx.strokeRect(422, 48, 28, 22);

      // Bottom RPG Dialogue + Status HUD
      ctx.fillStyle = c.uiBg.hex;
      ctx.fillRect(16, 228, W - 32, 66);
      ctx.strokeStyle = c.uiText.hex;
      ctx.lineWidth = 3;
      ctx.strokeRect(16, 228, W - 32, 66);
      ctx.fillStyle = c.uiText.hex;
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText('案内人「右上の宝箱に鍵がある。赤い番人に気をつけろ。」', 32, 256);
      ctx.font = 'bold 12px monospace';
      ctx.fillText('HP 84/100   MP 40/60   LV.14   [A] 決定', 32, 280);

    } else {
      // 3) Battle Command HUD Scene
      ctx.fillStyle = c.bg.hex;
      ctx.fillRect(0, 0, W, 190);
      ctx.fillStyle = c.terrain.hex;
      ctx.fillRect(0, 140, W, 72);
      ctx.strokeStyle = c.uiBg.hex; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, 140); ctx.lineTo(W, 140); ctx.stroke();

      // Enemy Boss Center-Right
      ctx.fillStyle = c.hazard.hex;
      ctx.fillRect(320, 62, 84, 96);
      ctx.strokeStyle = c.uiBg.hex; ctx.lineWidth = 3; ctx.strokeRect(320, 62, 84, 96);
      ctx.fillStyle = c.pickup.hex;
      ctx.fillRect(336, 84, 14, 12); ctx.fillRect(374, 84, 14, 12);
      // Boss HP bar
      ctx.fillStyle = c.uiBg.hex; ctx.fillRect(308, 42, 108, 12);
      ctx.fillStyle = c.hazard.hex; ctx.fillRect(310, 44, 72, 8);

      // Player Party Left
      ctx.fillStyle = c.player.hex;
      ctx.fillRect(102, 106, 36, 56); ctx.strokeRect(102, 106, 36, 56);
      ctx.fillStyle = c.pickup.hex;
      ctx.fillRect(138, 118, 22, 7);

      // Command Panel + Status Panel
      ctx.fillStyle = c.uiBg.hex;
      ctx.fillRect(14, 206, 190, 86);
      ctx.fillRect(216, 206, 310, 86);
      ctx.strokeStyle = c.uiText.hex; ctx.lineWidth = 2.5;
      ctx.strokeRect(14, 206, 190, 86);
      ctx.strokeRect(216, 206, 310, 86);

      ctx.fillStyle = c.pickup.hex;
      ctx.font = 'bold 14px monospace';
      ctx.fillText('▶ たたかう', 28, 232);
      ctx.fillStyle = c.uiText.hex;
      ctx.fillText('  スキル    ぼうぎょ', 28, 256);
      ctx.fillText('  アイテム  にげる', 28, 280);

      ctx.fillText('勇者   HP 84/100  MP 42', 232, 236);
      ctx.fillText('魔導士 HP 56/65   MP 78', 232, 260);
      ctx.fillStyle = c.pickup.hex;
      ctx.fillText('弱点: 炎属性 / 行動順: 1位', 232, 282);
    }
  }

  GCA.registerModule({
    id: 'colors',
    num: '05',
    group: 'core',
    label: '画面カラーリング配分',
    shortLabel: '画面配色',
    desc: '16配分仕様＋色微調整・3模擬画面・色覚＆WCAG（商標安全済）',

    onJump(sub) {
      if (this._setFilter) this._setFilter(sub);
    },

    mount(panel) {
      let currentId = PALETTES[0].id;
      let sceneMode = 'side'; // side | topdown | battle
      let cvdMode = 'normal'; // normal | protanopia | deuteranopia | tritanopia | grayscale
      let palFilter = 'all'; // all | free | strict
      const customOverrides = {}; // palId -> { roleKey: hex }

      const REF_PAL_IDS = new Set(['pal-handheld-4', 'pal-fantasy-16', 'pal-sweetie16', 'pal-endesga32', 'pal-slso8', 'pal-apollo-46', 'pal-db16']);
      const isRefPal = (id) => REF_PAL_IDS.has(id);

      function getEffectivePalette(pal) {
        const ov = customOverrides[pal.id];
        if (!ov) return pal;
        const roles = {};
        ROLE_META.forEach((r) => {
          roles[r.key] = Object.assign({}, pal.roles[r.key], ov[r.key] ? { hex: ov[r.key] } : {});
        });
        return Object.assign({}, pal, { roles });
      }

      panel.innerHTML = GCA.headerHTML(
        'MODULE 05 / GAME SCREEN COLOR ALLOCATION & ACCESSIBILITY',
        '最適なゲーム画面カラーリング配分リスト（16種＋ライブ色微調整＆WCAG 2.1）',
        '「背景・地形・自機・敵/危険・報酬・UI地・UI文字」の7役割ごとに面積配分(%)と設計理由を明記。各色のカラーピッカー微調整にも即座に模擬画面3シーンとWCAGコントラスト比が連動します。',
        ['厳選16パレット', 'ライブ色微調整対応', '3模擬画面プレビュー', 'Machado色覚＆WCAG2.1']
      );

      panel.appendChild(GCA.makeSafetyBanner(
        'mixed',
        '画面配色の利用区分（色コード・配分比率は全16種 自由利用＆改造OK／参考系7種のみ商標名不使用を厳守）',
        '色そのものや面積比率に著作権はなく16種すべて自由に改造・商用利用できます。ただし参考系パレット（黄ラベル7種）では、参考元の他社コンソール名・ハード商標を自分のゲームタイトルや宣伝文言に使わないルールを守ってください。',
        [
          { label: '🟢 完全オリジナル9種のみ', cls: 'btn-primary', onClick: () => applyPalFilter('free') },
          { label: '🟡 商標注意7種のみ', cls: '', onClick: () => applyPalFilter('strict') },
          { label: 'すべて表示(16)', cls: '', onClick: () => applyPalFilter('all') },
          { label: '詳細 → 11 知財監査', cls: 'btn-info', onClick: () => GCA.jumpTo('ip', 'audit') }
        ]
      ));

      const layout = GCA.el('div', { className: 'palette-layout' });
      const listCol = GCA.el('div', { className: 'palette-list' });
      const detailCol = GCA.el('div', { style: 'min-width:0' });
      layout.append(listCol, detailCol);
      panel.appendChild(layout);

      PALETTES.forEach((p, idx) => {
        const ref = isRefPal(p.id);
        const btn = GCA.el('button', { type: 'button', className: 'palette-pick' + (idx === 0 ? ' active' : '') });
        btn.dataset.pid = p.id;
        btn.dataset.psafe = ref ? 'strict' : 'free';
        const sw = ROLE_META.map((r) => `<span style="background:${p.roles[r.key].hex}"></span>`).join('');
        btn.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:4px">
            <div style="font-weight:800;font-size:12.5px;line-height:1.3">${String(idx + 1).padStart(2, '0')}. ${GCA.esc(p.name)}</div>
            <span class="use-dot ${ref ? 'use-dot-strict' : 'use-dot-free'}" style="margin-top:4px" title="${ref ? '色改造OK・商標名不使用厳守' : '完全オリジナル・自由改造OK'}"></span>
          </div>
          <div class="muted-sm" style="font-size:11px">${GCA.esc(p.genre)}</div>
          <div class="mini-swatches">${sw}</div>
        `;
        btn.addEventListener('click', () => selectPalette(p.id));
        listCol.appendChild(btn);
      });

      function applyPalFilter(f) {
        palFilter = f || 'all';
        let firstVisible = null;
        listCol.querySelectorAll('.palette-pick').forEach((b) => {
          const show = palFilter === 'all' || b.dataset.psafe === palFilter;
          b.hidden = !show;
          if (show && !firstVisible) firstVisible = b.dataset.pid;
        });
        const curBtn = listCol.querySelector(`.palette-pick[data-pid="${currentId}"]`);
        if (curBtn && curBtn.hidden && firstVisible) selectPalette(firstVisible);
      }
      this._setFilter = applyPalFilter;

      function renderDetail() {
        const rawPal = PALETTES.find((x) => x.id === currentId) || PALETTES[0];
        const pal = getEffectivePalette(rawPal);
        const hasCustom = Boolean(customOverrides[rawPal.id] && Object.keys(customOverrides[rawPal.id]).length);
        listCol.querySelectorAll('.palette-pick').forEach((b) => b.classList.toggle('active', b.dataset.pid === pal.id));

        const cssVars = `:root {\n${ROLE_META.map((r) => `  --game-${r.key}: ${pal.roles[r.key].hex}; /* ${r.label} ${pal.roles[r.key].pct}% */`).join('\n')}\n}`;
        const jsonSpec = JSON.stringify({ id: pal.devName, name: pal.name, allocation: pal.roles }, null, 2);

        const allocSegs = ROLE_META.map((r) => {
          const d = pal.roles[r.key];
          return `<div class="alloc-seg" style="width:${d.pct}%;background:${d.hex};color:${readableInk(d.hex)}" title="${r.label}: ${d.pct}% (${d.hex})">${d.pct >= 9 ? d.pct + '%' : ''}</div>`;
        }).join('');

        const wcagPairs = [
          { label: 'UI文字 × UIパネル地（最優先可読性）', a: pal.roles.uiText.hex, b: pal.roles.uiBg.hex, req: 4.5 },
          { label: '自機キャラ × 遠景ベース（背景分離）', a: pal.roles.player.hex, b: pal.roles.bg.hex, req: 3.0 },
          { label: '自機キャラ × 地形床（足場分離）', a: pal.roles.player.hex, b: pal.roles.terrain.hex, req: 3.0 },
          { label: '敵・危険 × 遠景ベース（視認即応）', a: pal.roles.hazard.hex, b: pal.roles.bg.hex, req: 3.0 },
          { label: '報酬・目標 × 地形床（発見しやすさ）', a: pal.roles.pickup.hex, b: pal.roles.terrain.hex, req: 3.0 }
        ];

        detailCol.innerHTML = `
          <div class="section-block">
            <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;gap:10px;margin-bottom:10px">
              <div>
                <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-bottom:3px">
                  <h3 style="margin:0;font-size:17px;font-weight:800">${GCA.esc(pal.name)}</h3>
                  ${GCA.safetyBadgeHTML(isRefPal(pal.id) ? 'strict' : 'free', isRefPal(pal.id) ? '色改造OK／商標名不使用厳守' : '完全オリジナル・自由改造OK')}
                </div>
                <span class="dev-id">${GCA.esc(pal.devName)}</span>
                <span class="pill" style="margin-left:6px">${GCA.esc(pal.origin)}</span>
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:6px" id="pal-actions"></div>
            </div>
            ${isRefPal(pal.id) ? `<div class="card-strict-note" style="margin-bottom:10px"><span><strong>指定ルール:</strong> HEX色コードと面積配分の利用・改造は100%自由です。参考元の他社コンソール商標や作品名を商用タイトル・宣伝文言へ記載しないでください。</span><button type="button" class="btn btn-sm btn-info" id="pal-go-ip">詳細 → 11 知財監査</button></div>` : ''}
            <p style="margin:0 0 12px;font-size:13px"><strong>配分設計の根拠:</strong> ${GCA.esc(pal.rationale)}</p>

            <div class="control-bar" style="margin-bottom:12px">
              <div class="ctrl-group">
                <span class="ctrl-label">模擬ゲーム画面:</span>
                <button type="button" class="btn btn-sm ${sceneMode==='side'?'btn-primary':''}" data-sc="side">横スクロール</button>
                <button type="button" class="btn btn-sm ${sceneMode==='topdown'?'btn-primary':''}" data-sc="topdown">見下ろしRPG</button>
                <button type="button" class="btn btn-sm ${sceneMode==='battle'?'btn-primary':''}" data-sc="battle">戦闘コマンド</button>
              </div>
              <div class="ctrl-group">
                <span class="ctrl-label">色覚シミュレーション (Machado 2009):</span>
                <select id="pal-cvd-sel" class="ctrl-select">
                  <option value="normal" ${cvdMode==='normal'?'selected':''}>通常視 (Normal)</option>
                  <option value="protanopia" ${cvdMode==='protanopia'?'selected':''}>P型 1型2色覚 (Protanopia)</option>
                  <option value="deuteranopia" ${cvdMode==='deuteranopia'?'selected':''}>D型 2型2色覚 (Deuteranopia)</option>
                  <option value="tritanopia" ${cvdMode==='tritanopia'?'selected':''}>T型 3型2色覚 (Tritanopia)</option>
                  <option value="grayscale" ${cvdMode==='grayscale'?'selected':''}>モノクロ輝度チェック（明度差検証）</option>
                </select>
              </div>
            </div>

            <div class="cvd-wrap" data-cvd="${cvdMode}">
              <div style="background:#15181E;padding:10px;display:flex;justify-content:center;border:1.5px solid var(--border-strong);margin-bottom:12px">
                <canvas id="pal-mock-canvas" style="width:100%;max-width:540px;height:auto;display:block"></canvas>
              </div>
              <div style="font-size:11.5px;font-weight:800;margin-bottom:4px">画面面積配分バー（合計100% — 左から 遠景 / 地形 / 自機 / 敵 / 報酬 / UI地 / UI文字）</div>
              <div class="alloc-bar">${allocSegs}</div>
            </div>

            <div class="data-table-wrap" style="margin-top:12px">
              <table class="data-table">
                <thead><tr><th>色見本</th><th>画面上の役割</th><th>面積比率</th><th>HEX / RGB / HSL</th><th>配色意図</th></tr></thead>
                <tbody id="pal-role-tbody"></tbody>
              </table>
            </div>
          </div>

          <div class="section-block">
            <div class="section-title">
              <span>WCAG 2.1 コントラスト比＆視認性自動検証</span>
              <span class="muted-sm">UI文字は 4.5:1 以上(AA)、図形・キャラ分離は 3.0:1 以上を推奨</span>
            </div>
            <div class="data-table-wrap">
              <table class="data-table">
                <thead><tr><th>検証ペア</th><th>色対比</th><th>コントラスト比</th><th>判定</th></tr></thead>
                <tbody>
                  ${wcagPairs.map((pr) => {
                    const ratio = contrastRatio(pr.a, pr.b);
                    const cls = ratio >= 7 ? 'pill-ok' : ratio >= pr.req ? 'pill-ok' : ratio >= 2.2 ? 'pill-warn' : 'pill-err';
                    const txt = ratio >= 7 ? 'AAA 極めて明瞭' : ratio >= 4.5 ? 'AA 合格' : ratio >= 3.0 ? '大型/図形 OK' : '要明度差・縁取り補助';
                    return `<tr>
                      <td><strong>${GCA.esc(pr.label)}</strong></td>
                      <td><span style="display:inline-flex;align-items:center;gap:4px"><span style="display:inline-block;width:18px;height:18px;background:${pr.a};border:1px solid #000"></span>on<span style="display:inline-block;width:18px;height:18px;background:${pr.b};border:1px solid #000"></span></span></td>
                      <td class="mono" style="font-weight:800">${ratio.toFixed(2)} : 1</td>
                      <td><span class="pill ${cls}">${txt}</span></td>
                    </tr>`;
                  }).join('')}
                </tbody>
              </table>
            </div>
          </div>
        `;

        const actHost = detailCol.querySelector('#pal-actions');
        const bN = GCA.el('button', { type: 'button', className: 'btn btn-sm', text: '名称コピー' });
        bN.addEventListener('click', () => GCA.copyText(pal.devName, pal.devName));
        const bCss = GCA.el('button', { type: 'button', className: 'btn btn-sm btn-info', text: 'CSS変数コピー' });
        bCss.addEventListener('click', () => GCA.copyText(cssVars, pal.name + ' CSS変数'));
        const bJson = GCA.el('button', { type: 'button', className: 'btn btn-sm', text: 'JSON配分コピー' });
        bJson.addEventListener('click', () => GCA.copyText(jsonSpec, pal.name + ' JSON'));
        if (hasCustom) {
          const bRst = GCA.el('button', { type: 'button', className: 'btn btn-sm btn-danger-ghost', text: '初期色に戻す' });
          bRst.addEventListener('click', () => { delete customOverrides[rawPal.id]; renderDetail(); });
          actHost.appendChild(bRst);
        }
        const bPin = GCA.makePinButton({
          key: 'color:' + pal.id, category: '画面カラーリング配分', title: pal.name, devName: pal.devName,
          note: ROLE_META.map((r) => `${r.key}:${pal.roles[r.key].hex}(${pal.roles[r.key].pct}%)`).join(' ')
        });
        actHost.append(bN, bCss, bJson, bPin);

        const roleTbody = detailCol.querySelector('#pal-role-tbody');
        ROLE_META.forEach((r) => {
          const d = pal.roles[r.key];
          const [rr, gg, bb] = hexToRgb(d.hex);
          const tr = GCA.el('tr');
          tr.innerHTML = `
            <td>
              <div style="display:flex;align-items:center;gap:4px">
                <input type="color" value="${d.hex}" title="色微調整（即座に模擬画面＆WCAG再計算）" style="width:34px;height:26px;border:1.5px solid #111;padding:0;cursor:pointer">
                <button type="button" class="btn btn-sm" style="min-height:24px;padding:1px 6px" title="HEXコピー">HEX</button>
              </div>
            </td>
            <td><strong>${GCA.esc(r.label)}</strong><div class="muted-sm" style="font-size:11px">${GCA.esc(r.en)}</div></td>
            <td class="mono" style="font-weight:800">${d.pct}%</td>
            <td class="mono" style="font-size:11.5px"><div><strong>${d.hex.toUpperCase()}</strong></div><div style="color:var(--ink-muted)">rgb(${rr},${gg},${bb}) / ${rgbToHsl(rr,gg,bb)}</div></td>
            <td>${GCA.esc(d.note)}</td>
          `;
          tr.querySelector('input[type="color"]').addEventListener('change', (e) => {
            if (!customOverrides[rawPal.id]) customOverrides[rawPal.id] = {};
            customOverrides[rawPal.id][r.key] = e.target.value.toUpperCase();
            renderDetail();
          });
          tr.querySelector('button').addEventListener('click', () => GCA.copyText(d.hex.toUpperCase(), r.label + ' ' + d.hex.toUpperCase()));
          roleTbody.appendChild(tr);
        });

        detailCol.querySelectorAll('[data-sc]').forEach((b) => {
          b.addEventListener('click', () => { sceneMode = b.dataset.sc; renderDetail(); });
        });
        detailCol.querySelector('#pal-cvd-sel').addEventListener('change', (e) => {
          cvdMode = e.target.value;
          detailCol.querySelector('.cvd-wrap').setAttribute('data-cvd', cvdMode);
        });

        const goIpBtn = detailCol.querySelector('#pal-go-ip');
        if (goIpBtn) goIpBtn.addEventListener('click', () => GCA.jumpTo('ip', 'audit'));

        drawMockGameScreen(detailCol.querySelector('#pal-mock-canvas'), pal, sceneMode);
        GCA._syncPinButtons();
      }

      function selectPalette(id) {
        currentId = id;
        renderDetail();
      }

      renderDetail();

      GCA.registerSearchItems('colors', PALETTES.map((p) => ({
        title: p.name,
        devName: p.devName,
        keywords: p.genre + ' ' + p.origin + ' ' + p.rationale + ' 配色 カラー パレット 色覚 WCAG',
        onSelect: () => selectPalette(p.id)
      })));
    }
  });
})();
