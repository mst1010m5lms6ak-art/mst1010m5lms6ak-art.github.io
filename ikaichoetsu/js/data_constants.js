/* 異界超越 — 基本定数・相性表・品質・CC・厳格並び替え比較器 */
'use strict';

window.IC = window.IC || {};

window.IC.Const = (function () {
  // 属性（固定順：炎 → 水 → 風 → 光 → 闇 → 無）
  const ELEMENTS = [
    { id: 'fire',  order: 0, name: '炎', color: '#eb6d4b', icon: 'el_fire' },
    { id: 'water', order: 1, name: '水', color: '#59b2eb', icon: 'el_water' },
    { id: 'wind',  order: 2, name: '風', color: '#5cd192', icon: 'el_wind' },
    { id: 'light', order: 3, name: '光', color: '#f2d46b', icon: 'el_light' },
    { id: 'dark',  order: 4, name: '闇', color: '#b68be8', icon: 'el_dark' },
    { id: 'null',  order: 5, name: '無', color: '#d4d0c5', icon: 'el_null' }
  ];

  // 種族（固定順：人間 → 竜 → 神 → 魔物 → 妖精 → 獣 → 機械）
  const RACES = [
    { id: 'human',  order: 0, name: '人間', icon: 'rc_human' },
    { id: 'dragon', order: 1, name: '竜',   icon: 'rc_dragon' },
    { id: 'god',    order: 2, name: '神',   icon: 'rc_god' },
    { id: 'demon',  order: 3, name: '魔物', icon: 'rc_demon' },
    { id: 'fairy',  order: 4, name: '妖精', icon: 'rc_fairy' },
    { id: 'beast',  order: 5, name: '獣',   icon: 'rc_beast' },
    { id: 'mech',   order: 6, name: '機械', icon: 'rc_mech' }
  ];

  // クラス（固定順：ナイト → ウォリアー → アサシン → アーチャー → メカニック → ウィザード → プリースト）
  const CLASSES = [
    { id: 'knight',   order: 0, name: 'ナイト',     icon: 'cl_knight' },
    { id: 'warrior',  order: 1, name: 'ウォリアー', icon: 'cl_warrior' },
    { id: 'assassin', order: 2, name: 'アサシン',   icon: 'cl_assassin' },
    { id: 'archer',   order: 3, name: 'アーチャー', icon: 'cl_archer' },
    { id: 'mech',     order: 4, name: 'メカニック', icon: 'cl_mech' },
    { id: 'wizard',   order: 5, name: 'ウィザード', icon: 'cl_wizard' },
    { id: 'priest',   order: 6, name: 'プリースト', icon: 'cl_priest' }
  ];

  // 装備箇所（固定順：武器 → 防具 → 装飾 ※紋章なし）
  const EQUIP_SLOTS = [
    { id: 'weapon', order: 0, name: '武器', icon: 'sl_weapon' },
    { id: 'armor',  order: 1, name: '防具', icon: 'sl_armor' },
    { id: 'acc',    order: 2, name: '装飾', icon: 'sl_acc' }
  ];

  // 品質5段階（普通 → 上質 → 名品 → 逸品 → 極）
  const QUALITIES = [
    { id: 0, name: '普通', mult: 1.00, color: '#c8c4b8', sellGold: 35,  sellIron: 1,  badge: '普通' },
    { id: 1, name: '上質', mult: 1.13, color: '#7fd49a', sellGold: 70,  sellIron: 2,  badge: '上質' },
    { id: 2, name: '名品', mult: 1.28, color: '#6dc2f5', sellGold: 135, sellIron: 4,  badge: '名品' },
    { id: 3, name: '逸品', mult: 1.45, color: '#d494f2', sellGold: 260, sellIron: 9,  badge: '逸品' },
    { id: 4, name: '極',   mult: 1.66, color: '#fff3b8', sellGold: 620, sellIron: 24, badge: '★極' }
  ];

  // 難易度帯別の品質ドロップ確率（上位ほど明確に低確率、最高品質「極」は終盤でも希少！）
  const QUALITY_WEIGHTS_BY_TIER = [
    [600, 260, 105, 30,  5],  // tier 0 (序盤: 極 0.5%)
    [490, 280, 160, 58, 12],  // tier 1 (中盤前: 極 1.2%)
    [390, 290, 200, 100, 20], // tier 2 (中盤後: 極 2.0%)
    [310, 280, 235, 145, 30]  // tier 3 (終盤/高難度: 極 3.0%)
  ];

  // CC 6種（挑発・睡眠なし、同種CC累積逓減なし・敵固有耐性制）
  const CCS = [
    { id: 'stun',    name: '気絶', icon: 'cc_stun',    color: '#fae16b', desc: '1行動の間、行動できない。' },
    { id: 'freeze',  name: '凍結', icon: 'cc_freeze',  color: '#9ee0ff', desc: '1行動の間、行動不能になり受ける物理傷が15%増える。' },
    { id: 'silence', name: '沈黙', icon: 'cc_silence', color: '#c892e8', desc: '2行動の間、スキル2とスキル3が使えない。' },
    { id: 'blind',   name: '暗闇', icon: 'cc_blind',   color: '#b5b0cc', desc: '2行動の間、攻撃の命中率が40%下がる。' },
    { id: 'bind',    name: '拘束', icon: 'cc_bind',    color: '#ebdcb9', desc: '2行動の間、回避できずスキル待機が減らない。' },
    { id: 'slow',    name: '減速', icon: 'cc_slow',    color: '#85c6db', desc: '2行動の間、速度が30%下がる。' }
  ];

  // コンテンツ5区分（特攻＆出撃タブ共通）
  const MODES = [
    { id: 'story', name: '通常',   fullName: '通常エリア', icon: 'md_story', color: '#7fd49a' },
    { id: 'arena', name: '闘技場', fullName: '闘技場',     icon: 'md_arena', color: '#eb7a70' },
    { id: 'tower', name: '塔',     fullName: '超越の尖塔', icon: 'md_tower', color: '#7ec8f2' },
    { id: 'raid',  name: 'レイド', fullName: '巨獣レイド', icon: 'md_raid',  color: '#e882a8' },
    { id: 'total', name: '総力戦', fullName: '総力戦',     icon: 'md_total', color: '#f2d46b' }
  ];

  // 攻撃区分・対象区分
  const DMG_TYPES = [
    { id: 'phys', name: '物理', icon: 'ut_phys', color: '#f2b872' },
    { id: 'mag',  name: '魔法', icon: 'ut_mag',  color: '#9fd0ff' }
  ];
  const TARGET_CATS = [
    { id: 'single', name: '単体', icon: 'tg_single' },
    { id: 'range',  name: '範囲', icon: 'tg_range' },
    { id: 'all',    name: '全体', icon: 'tg_all' }
  ];

  // 通貨6種
  const CURRENCIES = [
    { id: 'gold',  name: '金貨',     icon: 'cu_gold',  color: '#f5cc58' },
    { id: 'iron',  name: '古鉄片',   icon: 'cu_iron',  color: '#b8c7de' },
    { id: 'arena', name: '闘技の証', icon: 'cu_arena', color: '#eb8475' },
    { id: 'tower', name: '尖塔晶',   icon: 'cu_tower', color: '#8ec8f5' },
    { id: 'raid',  name: '討伐印',   icon: 'cu_raid',  color: '#e38ab8' },
    { id: 'total', name: '総力勲章', icon: 'cu_total', color: '#fae078' }
  ];

  // 8異界マスタ
  const REALMS = [
    { id: 'iron',    name: '白鉄の城塞領', bg: 'iron',    skyTop: '#111622', skyBot: '#212b3f', fog: '#8fa5c7' },
    { id: 'shrine',  name: '朱鳥の社郷',   bg: 'shrine',  skyTop: '#1b1116', skyBot: '#382022', fog: '#d9785f' },
    { id: 'steam',   name: '歯車の蒼穹港', bg: 'steam',   skyTop: '#141720', skyBot: '#2e2b24', fog: '#c9a66b' },
    { id: 'grove',   name: '翠玉の常世森', bg: 'grove',   skyTop: '#0d1915', skyBot: '#1d3629', fog: '#74c294' },
    { id: 'dune',    name: '金砂の星詠都', bg: 'dune',    skyTop: '#1a1518', skyBot: '#3f2e1c', fog: '#e3b564' },
    { id: 'frost',   name: '霜冠の神域嶺', bg: 'frost',   skyTop: '#0f1926', skyBot: '#223d57', fog: '#9fd8f5' },
    { id: 'abyss',   name: '灰燼の深淵廊', bg: 'abyss',   skyTop: '#120d17', skyBot: '#291c33', fog: '#a97acc' },
    { id: 'sanctum', name: '境界の円環聖堂', bg: 'sanctum', skyTop: '#15161f', skyBot: '#2d2d3d', fog: '#e3c888' }
  ];

  // 索引 Map
  const byId = (arr) => {
    const m = new Map();
    for (let i = 0; i < arr.length; i++) m.set(arr[i].id, arr[i]);
    return m;
  };
  const ELEM_MAP = byId(ELEMENTS);
  const RACE_MAP = byId(RACES);
  const CLASS_MAP = byId(CLASSES);
  const SLOT_MAP = byId(EQUIP_SLOTS);
  const CC_MAP = byId(CCS);
  const MODE_MAP = byId(MODES);
  const CUR_MAP = byId(CURRENCIES);
  const REALM_MAP = byId(REALMS);

  // 属性相性倍率（炎＞風＞水＞炎: 1.30 / 0.78、光⇔闇: 1.25、無: 全1.00）
  function elemMult(atkElem, defElem) {
    if (atkElem === 'null' || defElem === 'null') return 1.0;
    if (
      (atkElem === 'fire' && defElem === 'wind') ||
      (atkElem === 'wind' && defElem === 'water') ||
      (atkElem === 'water' && defElem === 'fire')
    ) return 1.30;
    if (
      (atkElem === 'fire' && defElem === 'water') ||
      (atkElem === 'water' && defElem === 'wind') ||
      (atkElem === 'wind' && defElem === 'fire')
    ) return 0.78;
    if (
      (atkElem === 'light' && defElem === 'dark') ||
      (atkElem === 'dark' && defElem === 'light')
    ) return 1.25;
    return 1.0;
  }

  // 日本語五十音ソート（ひらがな読み kana を厳密比較）
  const jaCollator = (typeof Intl !== 'undefined' && Intl.Collator)
    ? new Intl.Collator('ja', { sensitivity: 'base', numeric: true })
    : null;

  function compareKana(a, b) {
    const ka = a.kana || a.name || '';
    const kb = b.kana || b.name || '';
    if (jaCollator) return jaCollator.compare(ka, kb);
    return ka < kb ? -1 : ka > kb ? 1 : 0;
  }

  // 厳格並び替え：キャラ・敵 = 属性順 → 種族順 → クラス順 → 五十音順
  function compareUnits(a, b) {
    const eo = (ELEM_MAP.get(a.elem)?.order ?? 99) - (ELEM_MAP.get(b.elem)?.order ?? 99);
    if (eo !== 0) return eo;
    const ro = (RACE_MAP.get(a.race)?.order ?? 99) - (RACE_MAP.get(b.race)?.order ?? 99);
    if (ro !== 0) return ro;
    const co = (CLASS_MAP.get(a.cls)?.order ?? 99) - (CLASS_MAP.get(b.cls)?.order ?? 99);
    if (co !== 0) return co;
    const ko = compareKana(a, b);
    if (ko !== 0) return ko;
    return String(a.id).localeCompare(String(b.id));
  }

  // 厳格並び替え：装備定義 = 箇所順(武器→防具→装飾) → ドロップが早い順(dropOrder昇順)
  function compareEquipDefs(a, b) {
    const so = (SLOT_MAP.get(a.slot)?.order ?? 99) - (SLOT_MAP.get(b.slot)?.order ?? 99);
    if (so !== 0) return so;
    const d = (a.dropOrder ?? 999) - (b.dropOrder ?? 999);
    if (d !== 0) return d;
    return compareKana(a, b);
  }

  // 厳格並び替え：所持装備インスタンス = 箇所順 → ドロップが早い順 → 品質降順 → uid昇順
  function compareEquipInstances(a, b, defMap) {
    const da = defMap.get(a.defId);
    const db = defMap.get(b.defId);
    if (!da || !db) return 0;
    const c = compareEquipDefs(da, db);
    if (c !== 0) return c;
    if (b.quality !== a.quality) return b.quality - a.quality;
    return (a.uid || 0) - (b.uid || 0);
  }

  // 品質ロール
  function rollQuality(tier) {
    const t = Math.max(0, Math.min(QUALITY_WEIGHTS_BY_TIER.length - 1, tier || 0));
    const weights = QUALITY_WEIGHTS_BY_TIER[t];
    let total = 0;
    for (let i = 0; i < weights.length; i++) total += weights[i];
    let r = Math.random() * total;
    for (let i = 0; i < weights.length; i++) {
      r -= weights[i];
      if (r <= 0) return i;
    }
    return 0;
  }

  const MAX_EQUIP_BAG = 400;
  const DEF_K = 160; // 比率防御式定数 K / (K + DEF)
  const BREAK_MULT = 1.55;
  const CRIT_MULT = 1.50;
  const AFFINITY_MULT = 1.25; // コンテンツ特攻 +25% (与ダメ・回復+25% / 被ダメ-15%)
  const EXPEDITION_CAP_MS = 12 * 3600 * 1000; // 遠征報酬上限12時間
  const EXPEDITION_MIN_MS = 1 * 60 * 1000;    // 1分から受取可

  return Object.freeze({
    ELEMENTS, RACES, CLASSES, EQUIP_SLOTS, QUALITIES, QUALITY_WEIGHTS_BY_TIER,
    CCS, MODES, DMG_TYPES, TARGET_CATS, CURRENCIES, REALMS,
    ELEM_MAP, RACE_MAP, CLASS_MAP, SLOT_MAP, CC_MAP, MODE_MAP, CUR_MAP, REALM_MAP,
    elemMult, compareKana, compareUnits, compareEquipDefs, compareEquipInstances, rollQuality,
    MAX_EQUIP_BAG, DEF_K, BREAK_MULT, CRIT_MULT, AFFINITY_MULT, EXPEDITION_CAP_MS, EXPEDITION_MIN_MS
  });
})();
