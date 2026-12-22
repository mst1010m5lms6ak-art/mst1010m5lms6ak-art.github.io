'use strict';

import { deepFreeze } from '../security.js';

/* =========================================================
   82 Handcrafted Craftable Equipment Items
   - 30 Weapons (each with its own passive)
   - 26 Armors, 26 Accessories (side-route and final-tier pieces carry passives)
   Deterministic stats; higher dungeon tier materials yield
   decisively stronger gear.
   ========================================================= */
export const EQUIPMENT = deepFreeze([
  // ==================== MAIN ROUTE WEAPONS ====================
  {
    id: 'w01_crowbar', name: 'ビニール巻きの鉄梃', slot: 'weapon', tier: 1, element: 'none', unlockDungeon: null,
    cost: 450, mats: { m01_a: 2, m01_b: 1 },
    stats: { atk: 75, def: 15, spd: 12, crt: 4 },
    passive: { name: 'こじ開け慣れ', effect: { physDmgPct: 8 }, desc: '物理ダメージ+8%。' },
    flavor: '無人モールの防災倉庫から拾った赤いバール。柄に滑り止めテープが雑に巻いてある。'
  },
  {
    id: 'w01_lamp', name: '蓄電池式の非常灯杖', slot: 'weapon', tier: 1, element: 'light', unlockDungeon: null,
    cost: 480, mats: { m01_a: 1, m01_b: 2 },
    stats: { int: 82, sp: 28, res: 18, crt: 3 },
    passive: { name: '残電圧の閃き', effect: { spRegenFlat: 4 }, desc: '毎ターンSP+4自然回復。' },
    flavor: '棒の先端に非常灯を括りつけた簡易魔導杖。スイッチを入れると低い唸り音が鳴る。'
  },
  {
    id: 'w02_insulated', name: '絶縁ゴム巻きのバール', slot: 'weapon', tier: 2, element: 'wind', unlockDungeon: 'd01',
    cost: 1200, mats: { m02_a: 3, m02_b: 2 },
    stats: { atk: 165, def: 32, spd: 58, crt: 7, crtd: 15 },
    passive: { name: '配電保守の勘', effect: { elWindPct: 14, spdPct: 6 }, desc: '風属性ダメージ+14%・SPD+6%。' },
    flavor: '旧環状線の保守員が魔導ケーブル切断用に巻いた鉄梃。握り部分に油染みが残っている。'
  },
  {
    id: 'w02_coilrod', name: '銅線巻き集束ロッド', slot: 'weapon', tier: 2, element: 'wind', unlockDungeon: 'd01',
    cost: 1300, mats: { m02_a: 3, m02_b: 2 },
    stats: { int: 178, sp: 54, res: 36, spd: 28, crt: 5 },
    passive: { name: '誘導起電力', effect: { magDmgPct: 10 }, desc: '魔法ダメージ+10%。' },
    flavor: '鉄パイプに高圧銅線をぎっしり巻き付けた魔導器。雨の日は静電気で髪が逆立つ。'
  },
  {
    id: 'w03_rivetgun', name: '蒸気圧リベット砲', slot: 'weapon', tier: 3, element: 'fire', unlockDungeon: 'd02',
    cost: 2400, mats: { m03_a: 3, m03_b: 2 },
    stats: { atk: 295, hp: 140, crt: 10, crtd: 25 },
    passive: { name: '高熱鋲打ち', effect: { elFirePct: 16 }, desc: '炎属性ダメージ+16%。' },
    flavor: '採掘坑の鉄骨留め工具を戦闘用に改造した大型銃。反動が強く、撃つたび蒸気が噴く。'
  },
  {
    id: 'w03_brazier', name: '真鍮バルブの火鉢杖', slot: 'weapon', tier: 3, element: 'fire', unlockDungeon: 'd02',
    cost: 2550, mats: { m03_a: 2, m03_b: 3 },
    stats: { int: 315, sp: 88, def: 48, res: 65, crt: 6 },
    passive: { name: '炉内循環', effect: { spRegenFlat: 6, elFirePct: 12 }, desc: '毎ターンSP+6自然回復・炎ダメージ+12%。' },
    flavor: '柄のバルブをひねると先端の赤熱コークスに空気が送られ、術式の火力が一段跳ねる。'
  },
  {
    id: 'w04_scalpel', name: '滅菌鋼の連装メス', slot: 'weapon', tier: 4, element: 'dark', unlockDungeon: 'd03',
    cost: 4100, mats: { m04_a: 3, m04_b: 3 },
    stats: { atk: 430, spd: 145, crt: 16, crtd: 35 },
    passive: { name: '精密縫合外し', effect: { crtFlat: 8, physDmgPct: 10 }, desc: 'CRT+8%・物理ダメージ+10%。' },
    flavor: '廃病院の外科用トレイから厳選した硬質刃。指の腹に馴染むよう亜麻布を巻いてある。'
  },
  {
    id: 'w04_ampoule', name: '薬液循環アンプル杖', slot: 'weapon', tier: 4, element: 'water', unlockDungeon: 'd03',
    cost: 4300, mats: { m04_a: 4, m04_b: 2 },
    stats: { int: 460, hp: 220, sp: 130, res: 115 },
    passive: { name: '点滴処置', effect: { healPct: 22, hpRegenPct: 4 }, desc: '回復効果+22%・毎ターン最大HP4%自然回復。' },
    flavor: '杖の中を淡い薬草液がゆっくり循環している。振るとガラス管が小さく鳴る。'
  },
  {
    id: 'w05_talisman_gun', name: '呪符貼り付け式拳銃', slot: 'weapon', tier: 5, element: 'fire', unlockDungeon: 'd04',
    cost: 6800, mats: { m05_a: 3, m05_b: 3 },
    stats: { atk: 620, int: 190, spd: 165, crt: 18, crtd: 45 },
    passive: { name: '光学照準札', effect: { crtdFlat: 30, elFirePct: 14 }, desc: 'CRT.D+30%・炎ダメージ+14%。' },
    flavor: '六連発の回転弾倉に朱印の護符を巻き、光学繊維の照門を載せた改造拳銃。'
  },
  {
    id: 'w05_fiberdeck', name: '光繊維の演算デッキ', slot: 'weapon', tier: 5, element: 'dark', unlockDungeon: 'd04',
    cost: 7100, mats: { m05_a: 4, m05_b: 3 },
    stats: { int: 660, sp: 210, spd: 195, res: 155, crt: 10 },
    passive: { name: '低遅延並列処理', effect: { spCostPct: -14, elDarkPct: 16 }, desc: '消費SP-14%・闇ダメージ+16%。' },
    flavor: '旧サーバー市場で組み上げられた携帯端末。キーボードの印字は半分以上擦り切れている。'
  },
  {
    id: 'w06_silver_lance', name: '銀鋲打ちの破城槍', slot: 'weapon', tier: 6, element: 'light', unlockDungeon: 'd05',
    cost: 10800, mats: { m06_a: 3, m06_b: 4 },
    stats: { atk: 840, hp: 420, def: 240, res: 160, crt: 12 },
    passive: { name: '魔除けの重み', effect: { dmgReducePct: 10, elLightPct: 16 }, desc: '被ダメージ-10%・光ダメージ+16%。' },
    flavor: '大聖堂地下の鉄扉を鍛え直した長槍。穂先に打たれた銀鋲が闇属性の敵を容赦なく穿つ。'
  },
  {
    id: 'w06_grimoire', name: '焦げ跡の禁書バインダー', slot: 'weapon', tier: 6, element: 'light', unlockDungeon: 'd05',
    cost: 11200, mats: { m06_a: 4, m06_b: 3 },
    stats: { int: 890, sp: 290, res: 260, crt: 14, crtd: 30 },
    passive: { name: '索引即時呼び出し', effect: { magDmgPct: 15, spRegenFlat: 8 }, desc: '魔法ダメージ+15%・毎ターンSP+8自然回復。' },
    flavor: '焼却を免れた羊皮紙頁を金属金具で強引に綴じた厚冊。付箋がびっしり挟まっている。'
  },
  {
    id: 'w07_carbon_blade', name: '炭素索の大型カッター', slot: 'weapon', tier: 7, element: 'wind', unlockDungeon: 'd06',
    cost: 16500, mats: { m07_a: 4, m07_b: 3 },
    stats: { atk: 1120, spd: 390, crt: 20, crtd: 55 },
    passive: { name: '高張力切断', effect: { spdPct: 12, physDmgPct: 14 }, desc: 'SPD+12%・物理ダメージ+14%。' },
    flavor: '軌道エレベーターの吊り索を焼き固めて研いだ長大刀。驚くほど軽く、振り抜きが速い。'
  },
  {
    id: 'w07_ceramic_staff', name: '耐熱タイル収束器', slot: 'weapon', tier: 7, element: 'fire', unlockDungeon: 'd06',
    cost: 17000, mats: { m07_a: 3, m07_b: 4 },
    stats: { int: 1180, sp: 380, def: 220, res: 310, crt: 14, crtd: 35 },
    passive: { name: '大気圏熱反射', effect: { elFirePct: 20, magDmgPct: 12 }, desc: '炎ダメージ+20%・魔法ダメージ+12%。' },
    flavor: '再突入船の耐熱材で術式炉を包んだ杖。どれだけ連続発動しても持ち手が熱くならない。'
  },
  {
    id: 'w08_cryo_harpoon', name: '深海耐圧・冷媒銛', slot: 'weapon', tier: 8, element: 'water', unlockDungeon: 'd07',
    cost: 24500, mats: { m08_a: 4, m08_b: 4 },
    stats: { atk: 1460, hp: 580, def: 320, crt: 16, crtd: 45 },
    passive: { name: '極寒貫通', effect: { elWaterPct: 22, bossDmgPct: 14 }, desc: '水ダメージ+22%・ボス与ダメ+14%。' },
    flavor: '冷媒ボンベを柄に直結した重銛。突き刺した瞬間に周囲の水分ごと対象を凍らせる。'
  },
  {
    id: 'w08_sonar_rod', name: '深海ソナー調律杖', slot: 'weapon', tier: 8, element: 'water', unlockDungeon: 'd07',
    cost: 25200, mats: { m08_a: 3, m08_b: 5 },
    stats: { int: 1540, sp: 480, res: 420, spd: 260, crt: 12 },
    passive: { name: '反響処置', effect: { healPct: 28, spRegenFlat: 10 }, desc: '回復効果+28%・毎ターンSP+10自然回復。' },
    flavor: '沈没客船の測深器を魔導杖へ流用した一品。一定間隔で澄んだ低い発信音が鳴る。'
  },
  {
    id: 'w09_gilded_halberd', name: '帝政金塊の儀礼戟', slot: 'weapon', tier: 9, element: 'none', unlockDungeon: 'd08',
    cost: 36000, mats: { m09_a: 4, m09_b: 4 },
    stats: { atk: 1850, hp: 720, def: 420, crt: 18, crtd: 60 },
    passive: { name: '重金属の圧迫', effect: { atkPct: 15, physDmgPct: 16 }, desc: 'ATK+15%・物理ダメージ+16%。' },
    flavor: '飾り用にしては重すぎる高純度合金の戦斧槍。金庫室の床に立て掛けると跡が残る。'
  },
  {
    id: 'w09_seal_scepter', name: '検閲官の封蝋錫杖', slot: 'weapon', tier: 9, element: 'dark', unlockDungeon: 'd08',
    cost: 37500, mats: { m09_a: 3, m09_b: 5 },
    stats: { int: 1960, sp: 590, res: 510, crt: 16, crtd: 55 },
    passive: { name: '強制差押え', effect: { elDarkPct: 24, intPct: 14 }, desc: '闇ダメージ+24%・INT+14%。' },
    flavor: '重い朱蝋印を先端に嵌めた監査杖。打ち下ろした相手の術式障壁を規則違反として剥ぐ。'
  },
  {
    id: 'w10_orbit_rifle', name: '無重力合金の長銃', slot: 'weapon', tier: 10, element: 'wind', unlockDungeon: 'd09',
    cost: 52000, mats: { m10_a: 4, m10_b: 5 },
    stats: { atk: 2280, spd: 640, crt: 24, crtd: 75 },
    passive: { name: '真空弾道計算', effect: { crtFlat: 12, crtdFlat: 45 }, desc: 'CRT+12%・CRT.D+45%。' },
    flavor: '気泡ゼロの結晶合金で削り出した超長射程ライフル。引き金が羽のように軽い。'
  },
  {
    id: 'w10_solar_prism', name: '太陽翼の集光魔導器', slot: 'weapon', tier: 10, element: 'light', unlockDungeon: 'd09',
    cost: 54000, mats: { m10_a: 5, m10_b: 4 },
    stats: { int: 2400, sp: 740, res: 610, spd: 420, crt: 18, crtd: 65 },
    passive: { name: '恒星発電セル', effect: { elLightPct: 26, spRegenFlat: 14 }, desc: '光ダメージ+26%・毎ターンSP+14自然回復。' },
    flavor: '廃棄衛星の太陽パネルを折り畳み式に再構築した魔導砲。暗い地下でも蓄電分だけで眩い。'
  },
  {
    id: 'w11_control_rod', name: '零号制御棒パイル', slot: 'weapon', tier: 11, element: 'fire', unlockDungeon: 'd10',
    cost: 78000, mats: { m11_a: 5, m11_b: 5 },
    stats: { atk: 2820, hp: 1050, def: 580, crt: 22, crtd: 85 },
    passive: { name: '臨界余熱', effect: { atkPct: 18, bossDmgPct: 22 }, desc: 'ATK+18%・ボス与ダメ+22%。' },
    flavor: '炉心の出力を抑えていた黒鉛複合棒をそのまま打突兵器にした代物。常に微熱を帯びている。'
  },
  {
    id: 'w11_rift_conduit', name: '境界焼結の調律炉杖', slot: 'weapon', tier: 11, element: 'dark', unlockDungeon: 'd10',
    cost: 81000, mats: { m11_a: 5, m11_b: 5 },
    stats: { int: 2950, sp: 920, res: 760, spd: 520, crt: 20, crtd: 85 },
    passive: { name: '境界出力開放', effect: { intPct: 18, magDmgPct: 20, spCostPct: -15 }, desc: 'INT+18%・魔法ダメ+20%・消費SP-15%。' },
    flavor: '異界同士の摩擦で生まれた緑黒石を核に据えた杖。魔力も電気も等しく増幅して吐き出す。'
  },
  {
    id: 'w12_final_pile', name: '終端刻印の破界大槌', slot: 'weapon', tier: 12, element: 'none', unlockDungeon: 'd11',
    cost: 125000, mats: { m12_a: 6, m12_b: 6 },
    stats: { atk: 3450, hp: 1400, def: 780, spd: 680, crt: 26, crtd: 110 },
    passive: { name: '最終工程・全出力', effect: { atkPct: 24, physDmgPct: 24, bossDmgPct: 25 }, desc: 'ATK+24%・物理ダメ+24%・ボス与ダメ+25%。' },
    flavor: '世界の境界杭を打ち込むために鋳造された最終鋼の大槌。振るうたびに空気の継ぎ目が軋む。'
  },
  {
    id: 'w12_ledger_staff', name: '終端台帳の黒曜笏', slot: 'weapon', tier: 12, element: 'none', unlockDungeon: 'd11',
    cost: 128000, mats: { m12_a: 6, m12_b: 6 },
    stats: { int: 3580, sp: 1250, res: 960, spd: 720, crt: 24, crtd: 110 },
    passive: { name: '全記録参照権限', effect: { intPct: 24, magDmgPct: 24, spRegenFlat: 18 }, desc: 'INT+24%・魔法ダメ+24%・毎ターンSP+18回復。' },
    flavor: '管理室の黒曜金具と最終鋼で組まれた笏。あらゆる時代と文明の術式を単一の書式で実行する。'
  },

  // ==================== MAIN ROUTE ARMORS ====================
  {
    id: 'a01_apron', name: '樹脂板入りの作業エプロン', slot: 'armor', tier: 1, element: 'none', unlockDungeon: null,
    cost: 420, mats: { m01_a: 2, m01_b: 1 },
    stats: { hp: 180, def: 65, res: 42 },
    flavor: 'マネキンの硬質樹脂を前掛けの裏に縫い込んだ即席防具。動きやすく軽い。'
  },
  {
    id: 'a02_rubber_coat', name: '絶縁ゴム引きの保守外套', slot: 'armor', tier: 2, element: 'wind', unlockDungeon: 'd01',
    cost: 1150, mats: { m02_a: 2, m02_b: 3 },
    stats: { hp: 340, def: 138, res: 122, spd: 32 },
    flavor: '地下鉄の漏電区域に入る保守員の雨合羽。感電と湿気の両方をよく弾く。'
  },
  {
    id: 'a02_rail_vest', name: '鉄板重ねの保線ベスト', slot: 'armor', tier: 2, element: 'none', unlockDungeon: 'd01',
    cost: 1250, mats: { m02_a: 3, m02_b: 2 },
    stats: { hp: 460, def: 175, res: 84 },
    flavor: 'レールの継ぎ目板を胸元に仕込んだ重量ベスト。物理打撃に頼もしい。'
  },
  {
    id: 'a03_boiler_suit', name: '耐火帆布の火夫つなぎ', slot: 'armor', tier: 3, element: 'fire', unlockDungeon: 'd02',
    cost: 2350, mats: { m03_a: 3, m03_b: 2 },
    stats: { hp: 640, def: 260, res: 195, atk: 55 },
    flavor: 'ボイラー室の熱気に耐える厚手の耐火布作業着。ポケットに真鍮の補強鋲が打たれている。'
  },
  {
    id: 'a04_linen_robe', name: '薬草染めの隔離白衣', slot: 'armor', tier: 4, element: 'water', unlockDungeon: 'd03',
    cost: 3950, mats: { m04_a: 2, m04_b: 4 },
    stats: { hp: 780, sp: 110, def: 280, res: 390 },
    flavor: '防湿亜麻で仕立てた長白衣。濃い薬草の匂いが染み付いており毒や魔術を和らげる。'
  },
  {
    id: 'a04_brace_jacket', name: '副木補強の救護ジャケット', slot: 'armor', tier: 4, element: 'none', unlockDungeon: 'd03',
    cost: 4200, mats: { m04_a: 3, m04_b: 3 },
    stats: { hp: 960, def: 380, res: 245, spd: 48 },
    flavor: '骨折固定用のアルミ副木を肩と肋骨まわりに組み込んだ頑丈な上着。'
  },
  {
    id: 'a05_kevlar_haori', name: '防弾繊維の和裁羽織', slot: 'armor', tier: 5, element: 'none', unlockDungeon: 'd04',
    cost: 6600, mats: { m05_a: 3, m05_b: 3 },
    stats: { hp: 1150, def: 520, res: 410, spd: 95 },
    flavor: '街角の仕立屋がケブラー繊維と光繊維を和裁で仕立てた羽織。刃も弾もそこそこ弾く。'
  },
  {
    id: 'a05_shield_cloak', name: '電波遮蔽の銀裏マント', slot: 'armor', tier: 5, element: 'dark', unlockDungeon: 'd04',
    cost: 6900, mats: { m05_a: 4, m05_b: 3 },
    stats: { hp: 980, sp: 185, def: 390, res: 560, int: 120 },
    flavor: '内側に金メッキ網を縫い込んだ外套。ハッキングも呪詛も外へ逃がしてくれる。'
  },
  {
    id: 'a06_rivet_plate', name: '銀鋲打ちの大聖堂鎧', slot: 'armor', tier: 6, element: 'light', unlockDungeon: 'd05',
    cost: 10500, mats: { m06_a: 2, m06_b: 5 },
    stats: { hp: 1620, def: 740, res: 510 },
    flavor: '地下書庫の鉄扉を丸ごと叩き直した重装板金。着ると肩が凝るが滅多なことでは抜かれない。'
  },
  {
    id: 'a06_parchment_mantle', name: '禁書写本の法衣外套', slot: 'armor', tier: 6, element: 'light', unlockDungeon: 'd05',
    cost: 10800, mats: { m06_a: 5, m06_b: 2 },
    stats: { hp: 1220, sp: 260, def: 480, res: 760, int: 190 },
    flavor: '裏地一面に防護術式の写本を縫い付けた外套。司書たちの制服を戦場仕様に厚くした。'
  },
  {
    id: 'a07_eva_shell', name: '船外作業用の耐圧外殻', slot: 'armor', tier: 7, element: 'wind', unlockDungeon: 'd06',
    cost: 16200, mats: { m07_a: 4, m07_b: 4 },
    stats: { hp: 1920, def: 940, res: 780, spd: 180 },
    flavor: '軌道エレベーターの保守作業服を軽量化した装甲。耐熱セラミック板が関節を守る。'
  },
  {
    id: 'a08_deep_hull', name: '深海耐圧鋼の潜水鎧', slot: 'armor', tier: 8, element: 'water', unlockDungeon: 'd07',
    cost: 24000, mats: { m08_a: 5, m08_b: 3 },
    stats: { hp: 2420, def: 1260, res: 920 },
    flavor: '沈没船の機関室隔壁を切り出した分厚い防錆装甲。水圧にも爆風にもびくともしない。'
  },
  {
    id: 'a08_cryo_parka', name: '極低温作業の防寒外套', slot: 'armor', tier: 8, element: 'water', unlockDungeon: 'd07',
    cost: 24500, mats: { m08_a: 3, m08_b: 5 },
    stats: { hp: 1950, sp: 380, def: 960, res: 1180, spd: 210 },
    flavor: '冷凍倉の荷役長たちが着る分厚い断熱外套。熱線も冷気も通さない。'
  },
  {
    id: 'a09_imperial_coat', name: '帝政監査官の重礼服', slot: 'armor', tier: 9, element: 'dark', unlockDungeon: 'd08',
    cost: 35500, mats: { m09_a: 4, m09_b: 4 },
    stats: { hp: 2560, sp: 490, def: 1380, res: 1460, int: 310 },
    flavor: '金糸と封蝋防護を織り込んだ重厚な軍礼服。威圧感のせいか敵の狙いが微妙に逸れる。'
  },
  {
    id: 'a09_vault_cuirass', name: '金庫扉鋳造の胸甲', slot: 'armor', tier: 9, element: 'none', unlockDungeon: 'd08',
    cost: 36500, mats: { m09_a: 5, m09_b: 3 },
    stats: { hp: 2980, def: 1680, res: 1150, atk: 240 },
    flavor: '空中徴税局の金庫扉をそのまま鍛造した異常な硬度の胸甲。重量も相応。'
  },
  {
    id: 'a10_zero_g_suit', name: '無重力結晶の機動外装', slot: 'armor', tier: 10, element: 'light', unlockDungeon: 'd09',
    cost: 51500, mats: { m10_a: 4, m10_b: 5 },
    stats: { hp: 3050, sp: 580, def: 1750, res: 1680, spd: 460 },
    flavor: '軌道上で精製された無気泡合金の薄板外装。紙のように軽いのに砲弾を受け止める。'
  },
  {
    id: 'a11_reactor_plate', name: '零号炉心の鉛黒鉛重鎧', slot: 'armor', tier: 11, element: 'fire', unlockDungeon: 'd10',
    cost: 76000, mats: { m11_a: 5, m11_b: 5 },
    stats: { hp: 3720, def: 2240, res: 1920, atk: 340 },
    flavor: '臨界区域の作業用に組まれた黒鉛複合装甲。あらゆる物理・熱放射を黙って受け止める。'
  },
  {
    id: 'a11_rift_robe', name: '境界焼結の防壁外套', slot: 'armor', tier: 11, element: 'dark', unlockDungeon: 'd10',
    cost: 78000, mats: { m11_a: 4, m11_b: 6 },
    stats: { hp: 3250, sp: 780, def: 1850, res: 2420, int: 460 },
    flavor: '焼結石の微粉末を繊維へ練り込んだ法衣。術式の直撃を空間の皺へ逃がす。'
  },
  {
    id: 'a12_obsidian_aegis', name: '終端黒曜の完全隔壁鎧', slot: 'armor', tier: 12, element: 'none', unlockDungeon: 'd11',
    cost: 122000, mats: { m12_a: 6, m12_b: 6 },
    stats: { hp: 4450, def: 2820, res: 2480, spd: 320 },
    flavor: '終端管理室の隔壁鋼と黒曜金具を寸分違わず噛み合わせた究極の前衛装甲。'
  },
  {
    id: 'a12_archive_mantle', name: '終端台帳の綴じ外套', slot: 'armor', tier: 12, element: 'none', unlockDungeon: 'd11',
    cost: 124000, mats: { m12_a: 6, m12_b: 6 },
    stats: { hp: 3880, sp: 1050, def: 2280, res: 2980, int: 620, spd: 440 },
    flavor: 'あらゆる時代と世界の防護記録を裏地に刻んだ長外套。術者の負担を最小限に抑える。'
  },

  // ==================== MAIN ROUTE ACCESSORIES ====================
  {
    id: 'c01_watch', name: '秒針の狂った腕時計', slot: 'accessory', tier: 1, element: 'none', unlockDungeon: null,
    cost: 400, mats: { m01_a: 1, m01_b: 2 },
    stats: { spd: 48, crt: 5, crtd: 10 },
    flavor: 'モールの時計店に置き去りだった機械式時計。なぜか戦闘中だけ正確に時を刻む。'
  },
  {
    id: 'c02_pass', name: '期限切れの磁気定期券', slot: 'accessory', tier: 2, element: 'wind', unlockDungeon: 'd01',
    cost: 1100, mats: { m02_a: 2, m02_b: 2 },
    stats: { spd: 112, crt: 7, sp: 45 },
    flavor: '第三環状線の最終日に発行された定期券。改札の磁場を読む感覚が身につく。'
  },
  {
    id: 'c02_fuse', name: '銅線直結ヒューズ箱', slot: 'accessory', tier: 2, element: 'none', unlockDungeon: 'd01',
    cost: 1180, mats: { m02_a: 3, m02_b: 1 },
    stats: { atk: 88, int: 88, crtd: 20 },
    flavor: '安全装置をわざと短絡させた小型配電箱。出力が跳ねる代わりに少し焦げ臭い。'
  },
  {
    id: 'c03_gauge', name: '真鍮の圧力計バックル', slot: 'accessory', tier: 3, element: 'fire', unlockDungeon: 'd02',
    cost: 2250, mats: { m03_a: 2, m03_b: 3 },
    stats: { hp: 310, atk: 145, def: 95, crtd: 25 },
    flavor: 'ボイラーから外した丸い圧力計をベルト金具にしたもの。赤い針が振り切れると燃える。'
  },
  {
    id: 'c04_vial', name: '常備薬のアンプル入れ', slot: 'accessory', tier: 4, element: 'water', unlockDungeon: 'd03',
    cost: 3800, mats: { m04_a: 3, m04_b: 2 },
    stats: { hp: 460, sp: 140, res: 185, int: 160 },
    flavor: '腰に吊るす革製の薬瓶ホルダー。戦場でも片手で栓を抜けるよう工夫されている。'
  },
  {
    id: 'c04_stethoscope', name: '古い聴診器の首飾り', slot: 'accessory', tier: 4, element: 'none', unlockDungeon: 'd03',
    cost: 4050, mats: { m04_a: 2, m04_b: 3 },
    stats: { spd: 195, crt: 13, crtd: 30 },
    flavor: '敵の機械音や鼓動の乱れを聞き分けて急所を突くための無骨な聴診器。'
  },
  {
    id: 'c05_chip', name: '金メッキ演算ブローチ', slot: 'accessory', tier: 5, element: 'dark', unlockDungeon: 'd04',
    cost: 6400, mats: { m05_a: 4, m05_b: 2 },
    stats: { sp: 210, int: 310, spd: 210, crt: 9, crtd: 25 },
    flavor: '旧サーバー市場の掘り出し物基板を磨いた胸飾り。思考の回転が一段速くなる。'
  },
  {
    id: 'c05_loupe', name: '光繊維の検品ルーペ', slot: 'accessory', tier: 5, element: 'wind', unlockDungeon: 'd04',
    cost: 6600, mats: { m05_a: 2, m05_b: 4 },
    stats: { atk: 290, spd: 255, crt: 16, crtd: 40 },
    flavor: '微細なひび割れを光で浮かび上がらせる工業用拡大鏡。急所狙いに最適。'
  },
  {
    id: 'c06_bookmark', name: '銀糸の禁書しおり', slot: 'accessory', tier: 6, element: 'light', unlockDungeon: 'd05',
    cost: 10200, mats: { m06_a: 4, m06_b: 2 },
    stats: { sp: 320, int: 440, res: 310, crtd: 35 },
    flavor: '羊皮紙の栞に銀糸の房を付けた魔導具。詠唱の手順を飛ばしても暴発しなくなる。'
  },
  {
    id: 'c06_rosary', name: '鉄鋲の数珠ブレスレット', slot: 'accessory', tier: 6, element: 'none', unlockDungeon: 'd05',
    cost: 10500, mats: { m06_a: 2, m06_b: 4 },
    stats: { hp: 820, def: 360, res: 320, atk: 240 },
    flavor: '大聖堂の古い鉄鋲を磨いて繋いだ腕輪。ずっしり重いが気持ちが不思議と落ち着く。'
  },
  {
    id: 'c07_gyro', name: '軌道貨物の姿勢制御ジャイロ', slot: 'accessory', tier: 7, element: 'wind', unlockDungeon: 'd06',
    cost: 15800, mats: { m07_a: 4, m07_b: 3 },
    stats: { spd: 520, atk: 490, crt: 17, crtd: 45 },
    flavor: '内部のコマが静かに回り続けている小型平衡器。どんな足場でも体勢が崩れない。'
  },
  {
    id: 'c07_tile_brooch', name: '衛星破片の耐熱ブローチ', slot: 'accessory', tier: 7, element: 'light', unlockDungeon: 'd06',
    cost: 16200, mats: { m07_a: 3, m07_b: 4 },
    stats: { sp: 410, int: 560, res: 420, crt: 12, crtd: 40 },
    flavor: '大気圏で焼け残った衛星基板を留め金にした飾り。微弱な時報信号を受信し続けている。'
  },
  {
    id: 'c08_compass', name: '沈没船の耐圧羅針盤', slot: 'accessory', tier: 8, element: 'water', unlockDungeon: 'd07',
    cost: 23500, mats: { m08_a: 4, m08_b: 3 },
    stats: { hp: 1180, def: 520, res: 490, spd: 360 },
    flavor: '凍らない油で満たされた真鍮羅針盤。北ではなく強い敵の気配へ針が震える。'
  },
  {
    id: 'c08_thermo', name: '極低温サーモスタット', slot: 'accessory', tier: 8, element: 'water', unlockDungeon: 'd07',
    cost: 24200, mats: { m08_a: 3, m08_b: 4 },
    stats: { atk: 680, int: 680, crt: 16, crtd: 55 },
    flavor: '常に一定温度を保つ冷媒調整弁。頭を冷やし続けて精密な一撃を叩き込める。'
  },
  {
    id: 'c09_abacus', name: '帝政会計官の真鍮算盤', slot: 'accessory', tier: 9, element: 'dark', unlockDungeon: 'd08',
    cost: 35000, mats: { m09_a: 4, m09_b: 4 },
    stats: { int: 920, sp: 620, crt: 19, crtd: 70 },
    flavor: '金貨合金の珠を並べた携帯用算盤。弾く音と同時に相手の損益と弱点が割り出される。'
  },
  {
    id: 'c09_stamp', name: '強制差押えの朱肉印章', slot: 'accessory', tier: 9, element: 'none', unlockDungeon: 'd08',
    cost: 36000, mats: { m09_a: 4, m09_b: 4 },
    stats: { atk: 960, hp: 1250, crt: 20, crtd: 75 },
    flavor: '帝政徴税局の公印。懐に忍ばせるだけで攻撃の重みと迫力が跳ね上がる。'
  },
  {
    id: 'c10_sextant', name: '静止軌道の結晶六分儀', slot: 'accessory', tier: 10, element: 'light', unlockDungeon: 'd09',
    cost: 51000, mats: { m10_a: 4, m10_b: 4 },
    stats: { spd: 920, atk: 880, int: 880, crt: 22, crtd: 80 },
    flavor: '無重力結晶で削り出した星測儀。敵の軌道と行動の隙間が一目で読める。'
  },
  {
    id: 'c11_dosimeter', name: '零号炉心の黒鉛線量計', slot: 'accessory', tier: 11, element: 'fire', unlockDungeon: 'd10',
    cost: 75000, mats: { m11_a: 5, m11_b: 4 },
    stats: { hp: 1850, atk: 1250, int: 1250, def: 720, res: 720, crtd: 95 },
    flavor: '多重境界の揺らぎを数値化する無骨な計器。極限環境下でも出力を安定させる。'
  },
  {
    id: 'c12_chrono_key', name: '終端管理室のマスターキー', slot: 'accessory', tier: 12, element: 'none', unlockDungeon: 'd11',
    cost: 120000, mats: { m12_a: 6, m12_b: 5 },
    stats: { hp: 2200, sp: 950, atk: 1580, int: 1580, spd: 1380, crt: 25, crtd: 120 },
    flavor: 'すべての扉と境界線の錠を開ける黒曜の鍵束。持つ者の限界を一段押し広げる。'
  },
  {
    id: 'c12_ledger_ring', name: '原初刻印の黒曜指輪', slot: 'accessory', tier: 12, element: 'none', unlockDungeon: 'd11',
    cost: 122000, mats: { m12_a: 5, m12_b: 6 },
    stats: { hp: 2600, def: 1320, res: 1320, atk: 1380, int: 1380, crt: 28, crtd: 135 },
    flavor: '最終鋼の切れ端を丸めて打った無骨な指輪。装飾は一切ないが、確かな重みが指に残る。'
  },

  // ==================== SIDE ROUTES & FINAL TIER ====================
  {
    id: 'ws1_oke', name: '檜桶の釣瓶打ち', slot: 'weapon', tier: 3, element: 'water', unlockDungeon: 'd02',
    cost: 2300, mats: { ms1_a: 3, ms1_b: 2 },
    stats: { atk: 280, hp: 180, def: 40, crt: 8 },
    passive: { name: '湯加減', effect: { elWaterPct: 16, drainPct: 3 }, desc: '水ダメージ+16%・与ダメージの3%をHP回復。' },
    flavor: '鎖の先に檜の桶を括った得物。当たると軽い音がするのに骨まで響く。'
  },
  {
    id: 'ws2_hook', name: '沖仲仕の手鉤', slot: 'weapon', tier: 5, element: 'none', unlockDungeon: 'd04',
    cost: 6700, mats: { ms2_a: 3, ms2_b: 3 },
    stats: { atk: 640, hp: 260, def: 90, crt: 14, crtd: 30 },
    passive: { name: '荷さばきの早さ', effect: { killSpFlat: 12, physDmgPct: 12 }, desc: '敵を倒すたびSP+12・物理ダメージ+12%。' },
    flavor: '米俵も怪物も同じ角度で引っ掛ける鉄の鉤。柄は手の脂で黒く光る。'
  },
  {
    id: 'ws3_lantern', name: '検札係の合図灯', slot: 'weapon', tier: 7, element: 'light', unlockDungeon: 'd06',
    cost: 16800, mats: { ms3_a: 4, ms3_b: 3 },
    stats: { int: 1140, sp: 360, res: 300, spd: 240, crt: 12 },
    passive: { name: '遅延証明', effect: { elLightPct: 20, ailChancePct: 20 }, desc: '光ダメージ+20%・状態異常付与率1.2倍。' },
    flavor: '赤と緑の硝子を切り替える手提げ灯。吹雪の向こうからでも見落とされない。'
  },
  {
    id: 'ws4_talon', name: '鶏冠飾りの蹴爪刀', slot: 'weapon', tier: 9, element: 'fire', unlockDungeon: 'd08',
    cost: 36800, mats: { ms4_a: 4, ms4_b: 4 },
    stats: { atk: 1800, spd: 520, crt: 22, crtd: 70 },
    passive: { name: '闘鶏の間合い', effect: { elFirePct: 22, crtFlat: 8 }, desc: '炎ダメージ+22%・CRT+8%。' },
    flavor: '月面鶏の蹴爪を二枚重ねた短刀。鍔に付いた赤い飾りは雛の足輪でできている。'
  },
  {
    id: 'w13_umbrella', name: '番号札つきの仕込み傘', slot: 'weapon', tier: 13, element: 'none', unlockDungeon: 'd12',
    cost: 260000, mats: { m13_a: 7, m13_b: 7 },
    stats: { atk: 3900, hp: 1500, spd: 980, crt: 28, crtd: 130 },
    passive: { name: '返却期限なし', effect: { atkPct: 26, physDmgPct: 30, drainPct: 5 }, desc: 'ATK+26%・物理ダメ+30%・与ダメージの5%をHP回復。' },
    flavor: '開けば盾、閉じれば刃。預かり番号の札が付いたまま、二百年誰も取りに来ない。'
  },
  {
    id: 'w13_ledger_lamp', name: '遺失物台帳の読書灯', slot: 'weapon', tier: 13, element: 'light', unlockDungeon: 'd12',
    cost: 265000, mats: { m13_a: 7, m13_b: 7 },
    stats: { int: 4050, sp: 1400, res: 1100, spd: 900, crt: 26, crtd: 125 },
    passive: { name: '全棚照会', effect: { intPct: 26, magDmgPct: 30, spRegenFlat: 22 }, desc: 'INT+26%・魔法ダメ+30%・毎ターンSP+22回復。' },
    flavor: '失くした物の名を書くと、その在りかへ光が伸びる卓上灯。敵の急所にもよく伸びる。'
  },
  {
    id: 'as1_happi', name: '湯屋の刺し子半纏', slot: 'armor', tier: 3, element: 'water', unlockDungeon: 'd02',
    cost: 2300, mats: { ms1_a: 2, ms1_b: 3 },
    stats: { hp: 600, def: 230, res: 230, spd: 30 },
    passive: { name: '湯冷め知らず', effect: { hpRegenPct: 2 }, desc: '毎ターン最大HPの2%を自然回復。' },
    flavor: '糸目の詰まった藍の半纏。何度湯をかぶっても、背中の屋号だけは色が落ちない。'
  },
  {
    id: 'as2_lifevest', name: '波止場の救命胴衣', slot: 'armor', tier: 5, element: 'water', unlockDungeon: 'd04',
    cost: 6700, mats: { ms2_a: 4, ms2_b: 2 },
    stats: { hp: 1280, def: 480, res: 400 },
    passive: { name: '沈まない体', effect: { guts: 1 }, desc: '派遣1回につき1度だけ、倒れる攻撃をHP1で耐える。' },
    flavor: '橙の布に波板の芯を入れた胴衣。背中の笛はまだ鳴る。'
  },
  {
    id: 'as3_quilt', name: '二等寝台の羽毛外套', slot: 'armor', tier: 7, element: 'none', unlockDungeon: 'd06',
    cost: 16400, mats: { ms3_a: 2, ms3_b: 5 },
    stats: { hp: 1780, sp: 260, def: 820, res: 960 },
    passive: { name: '夜行の寝つき', effect: { ailResistPct: 30, spRegenFlat: 6 }, desc: '状態異常耐性+30%・毎ターンSP+6自然回復。' },
    flavor: '掛け布をそのまま仕立てた外套。着て座ると、どこでも四秒で眠れる。'
  },
  {
    id: 'as4_eggmail', name: '卵殻重ねの小札鎧', slot: 'armor', tier: 9, element: 'light', unlockDungeon: 'd08',
    cost: 36000, mats: { ms4_a: 6, ms4_b: 2 },
    stats: { hp: 2700, def: 1520, res: 1340, spd: 120 },
    passive: { name: '殻の内側', effect: { dmgReducePct: 8 }, desc: '被ダメージ-8%。' },
    flavor: '六角に割った卵殻を絹糸で綴じた鎧。白く軽く、朝日で薄い桃色に透ける。'
  },
  {
    id: 'a13_raincoat', name: '預かり品の黒絹合羽', slot: 'armor', tier: 13, element: 'dark', unlockDungeon: 'd12',
    cost: 255000, mats: { m13_a: 6, m13_b: 8 },
    stats: { hp: 4200, sp: 900, def: 3100, res: 3300, spd: 560 },
    passive: { name: '降られ慣れ', effect: { dmgReducePct: 12, ailResistPct: 30 }, desc: '被ダメージ-12%・状態異常耐性+30%。' },
    flavor: '雨粒が表面で止まり、しばらく考えてから落ちる。襟の内に知らない家の紋がある。'
  },
  {
    id: 'a13_locker', name: '貸しロッカーの扉甲冑', slot: 'armor', tier: 13, element: 'none', unlockDungeon: 'd12',
    cost: 258000, mats: { m13_a: 8, m13_b: 6 },
    stats: { hp: 5100, def: 3450, res: 2700, atk: 520 },
    passive: { name: '硬貨返却式', effect: { guts: 1, hpRegenPct: 3 }, desc: '1度だけHP1で耐える・毎ターンHP3%自然回復。' },
    flavor: '三十二番から三十五番までの扉を継いだ鎧。胸の投入口に硬貨が一枚詰まっている。'
  },
  {
    id: 'cs1_tag', name: '下足箱の木札', slot: 'accessory', tier: 3, element: 'none', unlockDungeon: 'd02',
    cost: 2200, mats: { ms1_a: 2, ms1_b: 2 },
    stats: { sp: 70, int: 130, spd: 90, crt: 6 },
    passive: { name: '湯上がりの勘定', effect: { expPct: 6 }, desc: '派遣で得るEXP+6%。' },
    flavor: 'い・ろ・は、の「ぬ」の札。返し忘れた客が代々のお守りにしていた。'
  },
  {
    id: 'cs2_bollard', name: '係船柱の鉄指輪', slot: 'accessory', tier: 5, element: 'water', unlockDungeon: 'd04',
    cost: 6500, mats: { ms2_a: 2, ms2_b: 4 },
    stats: { hp: 620, atk: 260, def: 240, crt: 10 },
    passive: { name: '荷主の信用', effect: { goldPct: 8, physDmgPct: 6 }, desc: '派遣で得る資金+8%・物理ダメージ+6%。' },
    flavor: '船をつなぐ鉄柱の欠片を輪にしたもの。冬でも妙に生温かい。'
  },
  {
    id: 'cs3_spoon', name: '食堂車の銀匙', slot: 'accessory', tier: 7, element: 'light', unlockDungeon: 'd06',
    cost: 16000, mats: { ms3_a: 5, ms3_b: 2 },
    stats: { hp: 620, sp: 440, int: 520, res: 380 },
    passive: { name: 'おかわり自由', effect: { healPct: 16, spCostPct: -8 }, desc: '回復効果+16%・消費SP-8%。' },
    flavor: '柄に列車番号の刻まれた匙。薄いスープでも濃く感じる。'
  },
  {
    id: 'cs4_feather', name: '金色羽根の帽子飾り', slot: 'accessory', tier: 9, element: 'fire', unlockDungeon: 'd08',
    cost: 35600, mats: { ms4_a: 2, ms4_b: 6 },
    stats: { atk: 820, int: 820, spd: 620, crt: 18, crtd: 60 },
    passive: { name: '夜明けの一声', effect: { bossDmgPct: 12 }, desc: 'ボスへの与ダメージ+12%。' },
    flavor: '挿すと背筋が伸びる長い尾羽。明け方に少しだけ震える。'
  },
  {
    id: 'c13_ticket', name: '引換券の半券', slot: 'accessory', tier: 13, element: 'none', unlockDungeon: 'd12',
    cost: 250000, mats: { m13_a: 6, m13_b: 7 },
    stats: { hp: 2400, atk: 1850, int: 1850, spd: 1500, crt: 26, crtd: 150 },
    passive: { name: '引き取りの権利', effect: { bossDmgPct: 20, killSpFlat: 20 }, desc: 'ボス与ダメ+20%・敵を倒すたびSP+20。' },
    flavor: 'もう半分は管理室の壁に貼られている。番号は毎朝ひとつ減っていく。'
  },
  {
    id: 'c13_bell', name: '呼び出し用の卓上ベル', slot: 'accessory', tier: 13, element: 'light', unlockDungeon: 'd12',
    cost: 252000, mats: { m13_a: 7, m13_b: 6 },
    stats: { hp: 2900, sp: 1200, def: 1450, res: 1450, int: 1300, atk: 1300 },
    passive: { name: '係員がすぐ参ります', effect: { healPct: 30, spRegenFlat: 16, dmgReducePct: 6 }, desc: '回復効果+30%・毎ターンSP+16・被ダメ-6%。' },
    flavor: '押すと必ず誰かが返事をする。倉庫には自分しかいないはずなのに。'
  }
]);

export const EQUIPMENT_BY_ID = new Map(EQUIPMENT.map((e) => [e.id, e]));
