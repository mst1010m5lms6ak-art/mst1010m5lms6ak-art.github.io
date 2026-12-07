/* ============================================================================
   data_equips.js — Equipment Sets (8 series x 4 slots = 32 items) & Exchange
   - NO quality tiers (per confirmed spec — clean extensible schema)
   - NO equipment Lv, NO random substat farming!
   - 4 slots: weapon(武器) / mainArmor(主防具) / subArmor(副防具) / accessory(装飾品)
   - Categories: 'normal' (一般) / 'event' (イベント)
   - Sort order: category → slot order → dropOrder (earliest area first, exchange last)
   - 2-piece & 4-piece set effects include behavioral changes (not just flat stats!)
   - codexBio is ONLY displayed inside the Codex screen!
   ============================================================================ */
(function () {
  'use strict';

  const IKAI = (window.IKAI = window.IKAI || Object.create(null));

  const SETS = [
    {
      id: 'sakura', name: '灰桜', areaId: 1, source: 'area', coinType: 'copper', coinCost: 4,
      p2: { label: '2点：攻撃+14% / 会心+8%', atkPct: 0.14, crit: 8 },
      p4: { label: '4点：炎上・裂傷の蓄積+25% / 与ダメ+12%', buildupPct: 0.25, dmgPct: 0.12 },
    },
    {
      id: 'tide', name: '蒼潮', areaId: 2, source: 'area', coinType: 'copper', coinCost: 7,
      p2: { label: '2点：魔攻+14% / 魔防+14%', matkPct: 0.14, mdefPct: 0.14 },
      p4: { label: '4点：治癒量+22% / 開幕に味方障壁10%', healPct: 0.22, startBarrier: 0.10 },
    },
    {
      id: 'gale', name: '翠嵐', areaId: 3, source: 'area', coinType: 'silver', coinCost: 4,
      p2: { label: '2点：速度+14 / 会心+10%', spdFlat: 14, crit: 10 },
      p4: { label: '4点：開幕行動順20%前倒し / BREAK削り+1', startAdvance: 0.20, breakFlat: 1 },
    },
    {
      id: 'clock', name: '白金時計', areaId: 4, source: 'area', coinType: 'silver', coinCost: 7,
      p2: { label: '2点：HP+18% / 防御+16%', hpPct: 0.18, defPct: 0.16 },
      p4: { label: '4点：毎行動開始時にHP5%回復 / 状態異常耐性+20%', selfRegenPct: 0.05, statusResFlat: 0.20 },
    },
    {
      id: 'rail', name: '宵闇廃線', areaId: 5, source: 'area', coinType: 'gold', coinCost: 4,
      p2: { label: '2点：魔攻+18% / 攻撃+12%', matkPct: 0.18, atkPct: 0.12 },
      p4: { label: '4点：弱体/異常中の敵へ与ダメ+22% / 蓄積+30%', bonusVsDebuffed: 0.22, buildupPct: 0.30 },
    },
    {
      id: 'star', name: '星鉄', areaId: 6, source: 'area', coinType: 'gold', coinCost: 7,
      p2: { label: '2点：全攻防+14% / HP+12%', atkPct: 0.14, matkPct: 0.14, defPct: 0.14, mdefPct: 0.14, hpPct: 0.12 },
      p4: { label: '4点：BREAK中の敵へ与ダメ+28% / 防貫通+15%', bonusVsBroken: 0.28, defPen: 0.15 },
    },
    // Exchange-exclusive Medal sets (dropOrder after area 1..6)
    {
      id: 'rider', name: '疾走機輪', areaId: 7, source: 'medal', medalCost: 10,
      p2: { label: '2点：速度+20 / 攻撃+16% / 魔攻+16%', spdFlat: 20, atkPct: 0.16, matkPct: 0.16 },
      p4: { label: '4点：開幕行動順25%前倒し / 技3使用後に行動前倒し25%', startAdvance: 0.25, skill3Advance: 0.25 },
    },
    {
      id: 'horizon', name: '境界超越', areaId: 8, source: 'medal', medalCost: 14,
      p2: { label: '2点：HP+22% / 全攻防+16%', hpPct: 0.22, atkPct: 0.16, matkPct: 0.16, defPct: 0.16, mdefPct: 0.16 },
      p4: { label: '4点：BREAK削り+2 / 毎WAVE開始時に全CT-1', breakFlat: 2, waveCtReduce: 1 },
    },
  ];

  // Raw item descriptors (area 1..6 scaled smoothly for Lv-less 60-stage progression!)
  const EQUIPS = [
    // --- Set 1: 灰桜 (Area 1, dropOrder 101..104) ---
    { id: 'eq_sakura_w', setId: 'sakura', cat: 'normal', slot: 'weapon',    dropOrder: 101, dropArea: 'エリア1', name: '灰桜の刃',     stats: { atk: 34, matk: 18, crit: 4 }, sellTier: 1, codexBio: '古戦場の灰を焼き込んだ細身の刀身。軽く振り抜くだけで赤い火花が尾を引く。' },
    { id: 'eq_sakura_m', setId: 'sakura', cat: 'normal', slot: 'mainArmor', dropOrder: 102, dropArea: 'エリア1', name: '灰桜の羽織鎧', stats: { hp: 180, def: 22, mdef: 16 }, sellTier: 1, codexBio: '鉄片を縫い込んだ茜色の羽織。動きやすさと胸元の守りを両立している。' },
    { id: 'eq_sakura_s', setId: 'sakura', cat: 'normal', slot: 'subArmor',  dropOrder: 103, dropArea: 'エリア1', name: '灰桜の籠手',   stats: { hp: 90, atk: 12, def: 12, spd: 4 }, sellTier: 1, codexBio: '桜紋の鋲を打った革籠手。柄を握る手首のブレを抑えてくれる。' },
    { id: 'eq_sakura_a', setId: 'sakura', cat: 'normal', slot: 'accessory', dropOrder: 104, dropArea: 'エリア1', name: '灰桜の根付',   stats: { hp: 80, atk: 10, matk: 10, crit: 5 }, sellTier: 1, codexBio: '枯れない花弁を硝子玉に封じた守り札。ほのかに温かい。' },

    // --- Set 2: 蒼潮 (Area 2, dropOrder 201..204) ---
    { id: 'eq_tide_w',   setId: 'tide',   cat: 'normal', slot: 'weapon',    dropOrder: 201, dropArea: 'エリア2', name: '蒼潮の杖剣',   stats: { atk: 30, matk: 56, crit: 4 }, sellTier: 2, codexBio: '沈没都市の青い珊瑚石を芯に据えた杖剣。魔力の通りが極めて滑らか。' },
    { id: 'eq_tide_m',   setId: 'tide',   cat: 'normal', slot: 'mainArmor', dropOrder: 202, dropArea: 'エリア2', name: '蒼潮の法衣',   stats: { hp: 290, def: 28, mdef: 40 }, sellTier: 2, codexBio: '潮風に濡れても重くならない織物の衣。熱気や呪詛を弾く。' },
    { id: 'eq_tide_s',   setId: 'tide',   cat: 'normal', slot: 'subArmor',  dropOrder: 203, dropArea: 'エリア2', name: '蒼潮の腕輪',   stats: { hp: 140, matk: 18, mdef: 22, spd: 5 }, sellTier: 2, codexBio: '波紋が刻まれた銀青の腕当て。澄んだ水膜を薄く生じさせる。' },
    { id: 'eq_tide_a',   setId: 'tide',   cat: 'normal', slot: 'accessory', dropOrder: 204, dropArea: 'エリア2', name: '蒼潮の真珠環', stats: { hp: 150, matk: 20, mdef: 16 }, sellTier: 2, codexBio: '海底神殿の柱影で拾われる大粒の真珠をはめた指輪。' },

    // --- Set 3: 翠嵐 (Area 3, dropOrder 301..304) ---
    { id: 'eq_gale_w',   setId: 'gale',   cat: 'normal', slot: 'weapon',    dropOrder: 301, dropArea: 'エリア3', name: '翠嵐の風弓刃', stats: { atk: 84, matk: 54, spd: 8, crit: 7 }, sellTier: 3, codexBio: '浮遊樹海のしなやかな大枝と軽合金で組まれた武器。振るう音がほとんどしない。' },
    { id: 'eq_gale_m',   setId: 'gale',   cat: 'normal', slot: 'mainArmor', dropOrder: 302, dropArea: 'エリア3', name: '翠嵐の軽鎧',   stats: { hp: 410, def: 46, mdef: 42, spd: 6 }, sellTier: 3, codexBio: '風を受け流す重ね革の胸当て。高所を駆ける旅人たちに愛用された。' },
    { id: 'eq_gale_s',   setId: 'gale',   cat: 'normal', slot: 'subArmor',  dropOrder: 303, dropArea: 'エリア3', name: '翠嵐の疾風靴', stats: { hp: 190, atk: 24, def: 24, spd: 12 }, sellTier: 3, codexBio: '踏み込みの反発を高める細工入りのブーツ。足取りが目に見えて軽くなる。' },
    { id: 'eq_gale_a',   setId: 'gale',   cat: 'normal', slot: 'accessory', dropOrder: 304, dropArea: 'エリア3', name: '翠嵐の羽根飾', stats: { hp: 170, atk: 22, matk: 22, spd: 8, crit: 6 }, sellTier: 3, codexBio: '風に舞う白い鳥羽を真鍮で留めたブローチ。微風を常に纏う。' },

    // --- Set 4: 白金時計 (Area 4, dropOrder 401..404) ---
    { id: 'eq_clock_w',  setId: 'clock',  cat: 'normal', slot: 'weapon',    dropOrder: 401, dropArea: 'エリア4', name: '白金時計の鉾', stats: { atk: 112, matk: 112, def: 16, mdef: 16 }, sellTier: 4, codexBio: '時計塔の長針を模した白金の穂先。打突のたびに澄んだ鐘音が鳴る。' },
    { id: 'eq_clock_m',  setId: 'clock',  cat: 'normal', slot: 'mainArmor', dropOrder: 402, dropArea: 'エリア4', name: '白金時計の鎧', stats: { hp: 640, def: 78, mdef: 72 }, sellTier: 4, codexBio: '精巧な真鍮の歯車を胸に抱いた重装鎧。あらゆる衝撃を均等に分散する。' },
    { id: 'eq_clock_s',  setId: 'clock',  cat: 'normal', slot: 'subArmor',  dropOrder: 403, dropArea: 'エリア4', name: '白金時計の盾手',stats: { hp: 310, def: 44, mdef: 38, spd: 4 }, sellTier: 4, codexBio: 'ゼンマイで噛み合う伸縮式の小手。重い一撃も軋まず受け止める。' },
    { id: 'eq_clock_a',  setId: 'clock',  cat: 'normal', slot: 'accessory', dropOrder: 404, dropArea: 'エリア4', name: '白金の懐中時計',stats: { hp: 320, def: 26, mdef: 26, spd: 8 }, sellTier: 4, codexBio: '止まったままの針を持つ懐中時計。持つ者の呼吸を穏やかに整える。' },

    // --- Set 5: 宵闇廃線 (Area 5, dropOrder 501..504) ---
    { id: 'eq_rail_w',   setId: 'rail',   cat: 'normal', slot: 'weapon',    dropOrder: 501, dropArea: 'エリア5', name: '宵闇の鋼鎌',   stats: { atk: 146, matk: 162, crit: 9 }, sellTier: 5, codexBio: '廃線の古レールを鍛え直した漆黒の刃。街灯のない夜でも紫の縁が冴える。' },
    { id: 'eq_rail_m',   setId: 'rail',   cat: 'normal', slot: 'mainArmor', dropOrder: 502, dropArea: 'エリア5', name: '宵闇の外套',   stats: { hp: 780, def: 86, mdef: 96, spd: 6 }, sellTier: 5, codexBio: '厚手の黒羅紗に防刃繊維を織り込んだ外套。夜霧と瘴気を寄せつけない。' },
    { id: 'eq_rail_s',   setId: 'rail',   cat: 'normal', slot: 'subArmor',  dropOrder: 503, dropArea: 'エリア5', name: '宵闇の鋲靴',   stats: { hp: 360, atk: 42, matk: 48, def: 42, spd: 12 }, sellTier: 5, codexBio: '砂利道や鉄骨の上でも滑らない頑丈な黒革のブーツ。' },
    { id: 'eq_rail_a',   setId: 'rail',   cat: 'normal', slot: 'accessory', dropOrder: 504, dropArea: 'エリア5', name: '廃線の真鍮切符',stats: { hp: 330, atk: 44, matk: 52, crit: 8 }, sellTier: 5, codexBio: '行き先の欄が空白のまま残された古い切符。夜の境界を渡る証とも噂される。' },

    // --- Set 6: 星鉄 (Area 6, dropOrder 601..604) ---
    { id: 'eq_star_w',   setId: 'star',   cat: 'normal', slot: 'weapon',    dropOrder: 601, dropArea: 'エリア6', name: '星鉄の大刃',   stats: { atk: 205, matk: 205, crit: 10 }, sellTier: 6, codexBio: '星屑の欠片を精錬した無垢なる刃。どの属性の力も濁りなく受け止める。' },
    { id: 'eq_star_m',   setId: 'star',   cat: 'normal', slot: 'mainArmor', dropOrder: 602, dropArea: 'エリア6', name: '星鉄の胸甲',   stats: { hp: 1060, def: 124, mdef: 120 }, sellTier: 6, codexBio: '鏡のように星明かりを映す無傷のプレート。驚くほど軽く疲れにくい。' },
    { id: 'eq_star_s',   setId: 'star',   cat: 'normal', slot: 'subArmor',  dropOrder: 603, dropArea: 'エリア6', name: '星鉄の具足',   stats: { hp: 500, atk: 54, matk: 54, def: 62, mdef: 58, spd: 10 }, sellTier: 6, codexBio: '精緻な目地が刻まれた星鉄の脛当て。激しい連戦でも歪みを知らない。' },
    { id: 'eq_star_a',   setId: 'star',   cat: 'normal', slot: 'accessory', dropOrder: 604, dropArea: 'エリア6', name: '星環の羅針盤', stats: { hp: 460, atk: 58, matk: 58, def: 32, mdef: 32, spd: 10, crit: 8 }, sellTier: 6, codexBio: '六つの異界の方位を静かに指し示す小さな天球儀。' },

    // --- Set 7: 疾走機輪 (Exchange Medal, dropOrder 701..704) ---
    { id: 'eq_rider_w',  setId: 'rider',  cat: 'normal', slot: 'weapon',    dropOrder: 701, dropArea: '交換所',  name: '機輪の連装刃', stats: { atk: 175, matk: 175, spd: 14, crit: 12 }, sellTier: 6, codexBio: '単車での高速戦闘に合わせて重心を手元へ寄せた特注兵器。' },
    { id: 'eq_rider_m',  setId: 'rider',  cat: 'normal', slot: 'mainArmor', dropOrder: 702, dropArea: '交換所',  name: '機輪の革装ジャケット', stats: { hp: 880, def: 96, mdef: 96, spd: 12 }, sellTier: 6, codexBio: '防風性と耐久性を極めた厚革のライダー装束。肩に真鍮の補強板を備える。' },
    { id: 'eq_rider_s',  setId: 'rider',  cat: 'normal', slot: 'subArmor',  dropOrder: 703, dropArea: '交換所',  name: '機輪の過給具足', stats: { hp: 420, atk: 48, matk: 48, def: 48, spd: 18 }, sellTier: 6, codexBio: 'ペグの踏み込みを安定させ、瞬発力を引き上げる鋼芯入りブーツ。' },
    { id: 'eq_rider_a',  setId: 'rider',  cat: 'normal', slot: 'accessory', dropOrder: 704, dropArea: '交換所',  name: '機輪の真鍮ゴーグル', stats: { hp: 380, atk: 52, matk: 52, spd: 14, crit: 10 }, sellTier: 6, codexBio: '砂塵も閃光も和らげる特注レンズを収めた旅人のゴーグル。' },

    // --- Set 8: 境界超越 (Exchange Medal, dropOrder 801..804) ---
    { id: 'eq_horz_w',   setId: 'horizon',cat: 'normal', slot: 'weapon',    dropOrder: 801, dropArea: '交換所',  name: '超越の星剣',   stats: { atk: 235, matk: 235, spd: 10, crit: 12 }, sellTier: 6, codexBio: '六色の光を宿す輪を鍔に配した象徴の剣。異界の境を断つと伝えられる。' },
    { id: 'eq_horz_m',   setId: 'horizon',cat: 'normal', slot: 'mainArmor', dropOrder: 802, dropArea: '交換所',  name: '超越の黒曜鎧', stats: { hp: 1220, def: 140, mdef: 138, spd: 6 }, sellTier: 6, codexBio: '黒曜石と真鍮を幾重にも鍛え合わせた礼装鎧。圧倒的な威厳と堅牢さを誇る。' },
    { id: 'eq_horz_s',   setId: 'horizon',cat: 'normal', slot: 'subArmor',  dropOrder: 803, dropArea: '交換所',  name: '超越の護輪手', stats: { hp: 580, atk: 64, matk: 64, def: 72, mdef: 70, spd: 12 }, sellTier: 6, codexBio: '六つの属性紋が静かに回る精密な籠手。装備者の技の冴えを引き出す。' },
    { id: 'eq_horz_a',   setId: 'horizon',cat: 'normal', slot: 'accessory', dropOrder: 804, dropArea: '交換所',  name: '超越の六紋章', stats: { hp: 540, atk: 70, matk: 70, def: 40, mdef: 40, spd: 12, crit: 10 }, sellTier: 6, codexBio: 'すべての異界を巡った者へ贈られる、真鍮と六宝玉の勲章。' },
  ];

  const SET_MAP = Object.create(null);
  for (let i = 0; i < SETS.length; i++) SET_MAP[SETS[i].id] = SETS[i];

  const EQUIP_MAP = Object.create(null);
  for (let i = 0; i < EQUIPS.length; i++) EQUIP_MAP[EQUIPS[i].id] = EQUIPS[i];

  // Random coin reward probabilities on selling an equipment item (copper / silver / gold)
  function rollSellCoins(def) {
    const t = def ? def.sellTier : 1;
    const r = Math.random();
    if (t <= 2) {
      if (r < 0.68) return { type: 'copper', amount: 1 + (t === 2 && Math.random() < 0.45 ? 1 : 0) };
      if (r < 0.94) return { type: 'silver', amount: 1 };
      return { type: 'gold', amount: 1 };
    }
    if (t <= 4) {
      if (r < 0.35) return { type: 'copper', amount: 2 };
      if (r < 0.80) return { type: 'silver', amount: 1 + (t === 4 && Math.random() < 0.4 ? 1 : 0) };
      return { type: 'gold', amount: 1 };
    }
    if (r < 0.16) return { type: 'copper', amount: 3 };
    if (r < 0.56) return { type: 'silver', amount: 2 };
    return { type: 'gold', amount: 1 + (Math.random() < 0.35 ? 1 : 0) };
  }

  IKAI.SETS = SETS;
  IKAI.SET_MAP = SET_MAP;
  IKAI.EQUIPS = EQUIPS;
  IKAI.EQUIP_MAP = EQUIP_MAP;
  IKAI.rollSellCoins = rollSellCoins;
})();
