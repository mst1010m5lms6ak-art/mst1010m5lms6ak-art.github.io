/* 異界超越 — All 26 bespoke solo large bosses (6 normal + 8 event + 3 tower + 6 raid + 3 assault)
 * STRICT: Every boss ALWAYS appears alone (1 body), ZERO insects, lore strictly Codex-only! */
(function (root) {
  'use strict';
  var IKAI = root.IKAI || (root.IKAI = {});

  function bsk(name, dmgType, scope, mult, hits, ct, vfx, fx, isUlt) {
    return { name: name, dmgType: dmgType, scope: scope, mult: mult, hits: hits || 1, ct: ct || 0, brk: 0, vfx: vfx || 'impact', fx: fx || [], isUlt: !!isUlt };
  }

  var LIST = [
    // ===== 通常エリアボス 6体 (80x72) =====
    {
      id: 'b_basalt', name: '古砦の鉄鱗竜', shortName: '鉄鱗竜', kana: 'てつりんりゅう', cat: 'normal', el: 'fire', race: 'dragon', cls: 'knight', isBoss: true, phases: 1,
      base: { hp: 3100, atk: 158, mag: 122, def: 108, mdef: 88, spd: 96, crit: 0.10, shield: 10 },
      res: { fire: 0.25, water: -0.15 },
      skills: [
        bsk('玄武爪撃', 'phys', 'single', 1.05, 1, 0, 'slash', []),
        bsk('岩甲の唸り', 'phys', 'range', 1.32, 1, 2, 'impact', [{ id: 'defUp', ch: 1, dur: 2, target: 'self' }]),
        bsk('熔岩重砲ブレス', 'mag', 'all', 1.65, 1, 4, 'fire', [{ id: 'burn', ch: 0.70, dur: 2 }], true)
      ]
    },
    {
      id: 'b_akagi', name: '大鬼武者', shortName: '大鬼武者', kana: 'おおおにむしゃ', cat: 'normal', el: 'fire', race: 'monster', cls: 'warrior', isBoss: true, phases: 1,
      base: { hp: 3400, atk: 184, mag: 90, def: 104, mdef: 86, spd: 102, crit: 0.14, shield: 11 },
      res: { fire: 0.20, water: -0.15 },
      skills: [
        bsk('金棒薙ぎ', 'phys', 'single', 1.10, 1, 0, 'impact', []),
        bsk('鬼火の陣太鼓', 'phys', 'range', 1.38, 1, 2, 'fire', [{ id: 'atkUp', ch: 1, dur: 2, target: 'self' }, { id: 'dbreak', ch: 0.45, dur: 2 }]),
        bsk('赤鬼大粉砕', 'phys', 'all', 1.72, 2, 4, 'fire', [{ id: 'stun', ch: 0.35, dur: 1 }], true)
      ]
    },
    {
      id: 'b_haganemaru', name: '重汽巨兵', shortName: '重汽巨兵', kana: 'じゅうききょへい', cat: 'normal', el: 'neutral', race: 'machine', cls: 'mechanic', isBoss: true, phases: 1,
      base: { hp: 3900, atk: 174, mag: 96, def: 132, mdef: 90, spd: 92, crit: 0.09, shield: 12 },
      res: { fire: 0.10, wind: 0.10 },
      skills: [
        bsk('杭打ち鉄槌', 'phys', 'single', 1.08, 1, 0, 'impact', []),
        bsk('高圧蒸気噴射', 'mag', 'all', 1.24, 1, 3, 'fire', [{ id: 'blind', ch: 0.45, dur: 2 }]),
        bsk('超汽パイルブレイク', 'phys', 'range', 1.85, 1, 4, 'neutral', [{ id: 'dbreak', ch: 0.65, dur: 2 }], true)
      ]
    },
    {
      id: 'b_fubuki', name: '凍河の白狼王', shortName: '白狼王', kana: 'はくろうおう', cat: 'normal', el: 'water', race: 'beast', cls: 'assassin', isBoss: true, phases: 1,
      base: { hp: 3500, atk: 186, mag: 132, def: 96, mdef: 108, spd: 114, crit: 0.18, shield: 12 },
      res: { water: 0.25, wind: -0.15 },
      skills: [
        bsk('氷牙連襲', 'phys', 'single', 1.08, 2, 0, 'water', [{ id: 'frost', ch: 0.40, dur: 2 }]),
        bsk('白銀の遠吠え', 'mag', 'all', 1.28, 1, 3, 'water', [{ id: 'spdUp', ch: 1, dur: 2, target: 'self' }, { id: 'frost', ch: 0.55, dur: 2 }]),
        bsk('絶対零度・吹雪咆哮', 'mag', 'all', 1.72, 1, 4, 'water', [{ id: 'freeze', ch: 0.40, dur: 1 }], true)
      ]
    },
    {
      id: 'b_rasuha', name: '砂殿の双翼神', shortName: '双翼神', kana: 'そうよくしん', cat: 'normal', el: 'wind', race: 'god', cls: 'wizard', isBoss: true, phases: 1,
      base: { hp: 3650, atk: 118, mag: 196, def: 100, mdef: 128, spd: 108, crit: 0.13, shield: 12 },
      res: { wind: 0.25, fire: -0.15 },
      skills: [
        bsk('熱砂の杖撃', 'mag', 'single', 1.08, 1, 0, 'wind', []),
        bsk('日輪の審判風', 'mag', 'range', 1.42, 2, 2, 'wind', [{ id: 'mbreak', ch: 0.55, dur: 2 }, { id: 'blind', ch: 0.40, dur: 2 }]),
        bsk('大砂嵐・双翼天罰', 'mag', 'all', 1.78, 2, 4, 'wind', [{ id: 'silence', ch: 0.40, dur: 1 }], true)
      ]
    },
    {
      id: 'b_tellus', name: '星環の守護神', shortName: '守護神', kana: 'しゅごしん', cat: 'normal', el: 'light', race: 'god', cls: 'knight', isBoss: true, phases: 2,
      base: { hp: 4300, atk: 186, mag: 168, def: 124, mdef: 124, spd: 104, crit: 0.14, shield: 14 },
      res: { light: 0.25, dark: -0.15 },
      skills: [
        bsk('聖剣一閃', 'phys', 'single', 1.10, 1, 0, 'light', []),
        bsk('三重星環の加護', 'buff', 'self', 0, 1, 3, 'buff', [{ id: 'defUp', ch: 1, dur: 2 }, { id: 'atkUp', ch: 1, dur: 2 }]),
        bsk('星界裁定・グランレイ', 'mag', 'all', 1.84, 2, 4, 'light', [{ id: 'vuln', ch: 0.60, dur: 2 }], true)
      ]
    },

    // ===== イベントボス 8体 (80x72) =====
    {
      id: 'b_konoha', name: '千年桜の大樹精', shortName: '大樹精', kana: 'だいじゅせい', cat: 'event', el: 'wind', race: 'fairy', cls: 'priest', isBoss: true, phases: 1,
      base: { hp: 3600, atk: 124, mag: 162, def: 106, mdef: 122, spd: 98, crit: 0.09, shield: 11 },
      res: { wind: 0.20, fire: -0.15 },
      skills: [
        bsk('根払い', 'phys', 'single', 1.04, 1, 0, 'wind', [{ id: 'bind', ch: 0.35, dur: 1 }]),
        bsk('花霞の眠り歌', 'mag', 'range', 1.32, 1, 3, 'wind', [{ id: 'sleep', ch: 0.45, dur: 1 }, { id: 'regen', ch: 1, dur: 2, target: 'self' }]),
        bsk('千年桜・満開花嵐', 'mag', 'all', 1.68, 2, 4, 'wind', [{ id: 'sleep', ch: 0.38, dur: 1 }], true)
      ]
    },
    {
      id: 'b_oowada', name: '珊瑚礁の巨甲亀', shortName: '巨甲亀', kana: 'きょこうき', cat: 'event', el: 'water', race: 'beast', cls: 'knight', isBoss: true, phases: 1,
      base: { hp: 4100, atk: 158, mag: 136, def: 136, mdef: 104, spd: 92, crit: 0.08, shield: 13 },
      res: { water: 0.25, wind: -0.15 },
      skills: [
        bsk('重甲タックル', 'phys', 'single', 1.06, 1, 0, 'water', []),
        bsk('珊瑚防壁', 'buff', 'self', 0, 1, 3, 'buff', [{ id: 'defUp', ch: 1, dur: 2 }, { id: 'regen', ch: 1, dur: 2 }]),
        bsk('大渦タイダルウェイブ', 'mag', 'all', 1.66, 1, 4, 'water', [{ id: 'frost', ch: 0.65, dur: 2 }], true)
      ]
    },
    {
      id: 'b_tomoshi', name: '大南瓜の灯火鬼', shortName: '灯火鬼', kana: 'とうかき', cat: 'event', el: 'dark', race: 'monster', cls: 'wizard', isBoss: true, phases: 1,
      base: { hp: 3550, atk: 112, mag: 186, def: 96, mdef: 120, spd: 104, crit: 0.13, shield: 11 },
      res: { dark: 0.20, light: -0.15 },
      skills: [
        bsk('燭台火球', 'mag', 'single', 1.06, 1, 0, 'fire', [{ id: 'burn', ch: 0.35, dur: 2 }]),
        bsk('悪戯の呪霧', 'mag', 'all', 1.28, 1, 3, 'dark', [{ id: 'poison', ch: 0.55, dur: 2 }, { id: 'blind', ch: 0.40, dur: 2 }]),
        bsk('秋宵・大提灯カーニバル', 'mag', 'all', 1.74, 2, 4, 'dark', [{ id: 'burn', ch: 0.60, dur: 2 }], true)
      ]
    },
    {
      id: 'b_shirokane', name: '聖夜の白鹿神', shortName: '白鹿神', kana: 'はくろくしん', cat: 'event', el: 'light', race: 'beast', cls: 'priest', isBoss: true, phases: 1,
      base: { hp: 3750, atk: 138, mag: 174, def: 104, mdef: 128, spd: 107, crit: 0.11, shield: 12 },
      res: { light: 0.20, dark: -0.15 },
      skills: [
        bsk('聖角突き', 'phys', 'single', 1.05, 1, 0, 'light', []),
        bsk('白銀の鐘灯', 'buff', 'self', 0, 1, 3, 'heal', [{ id: 'regen', ch: 1, dur: 2 }, { id: 'resUp', ch: 1, dur: 2 }]),
        bsk('聖夜星降る角光', 'mag', 'all', 1.70, 2, 4, 'light', [{ id: 'blind', ch: 0.45, dur: 2 }], true)
      ]
    },
    {
      id: 'b_daigo', name: '鉄腕生徒会長', shortName: '生徒会長', kana: 'せいとかいちょう', cat: 'event', el: 'neutral', race: 'human', cls: 'warrior', isBoss: true, phases: 1,
      base: { hp: 3650, atk: 166, mag: 78, def: 108, mdef: 90, spd: 103, crit: 0.14, shield: 12 },
      res: { fire: 0.10, water: 0.05 },
      skills: [
        bsk('特大竹刀打ち', 'phys', 'single', 1.06, 1, 0, 'impact', []),
        bsk('生徒会訓・喝！', 'phys', 'range', 1.28, 1, 2, 'neutral', [{ id: 'atkUp', ch: 1, dur: 2, target: 'self' }, { id: 'stun', ch: 0.30, dur: 1 }]),
        bsk('異界学園頂点・豪腕面割り', 'phys', 'all', 1.58, 2, 4, 'fire', [{ id: 'dbreak', ch: 0.55, dur: 2 }], true)
      ]
    },
    {
      id: 'b_tenryu', name: '覇拳の古竜師範', shortName: '古竜師範', kana: 'こりゅうしはん', cat: 'event', el: 'wind', race: 'dragon', cls: 'warrior', isBoss: true, phases: 1,
      base: { hp: 3900, atk: 194, mag: 118, def: 114, mdef: 102, spd: 109, crit: 0.17, shield: 12 },
      res: { wind: 0.20, fire: -0.15 },
      skills: [
        bsk('竜掌打', 'phys', 'single', 1.10, 2, 0, 'wind', []),
        bsk('気功練成', 'phys', 'range', 1.40, 1, 2, 'impact', [{ id: 'critUp', ch: 1, dur: 2, target: 'self' }]),
        bsk('奥義・蒼天竜波動', 'phys', 'all', 1.80, 3, 4, 'wind', [{ id: 'vuln', ch: 0.60, dur: 2 }], true)
      ]
    },
    {
      id: 'b_bunbuku', name: '秘湯の大湯煙狸', shortName: '大湯煙狸', kana: 'おおゆけむりだぬき', cat: 'event', el: 'water', race: 'monster', cls: 'mechanic', isBoss: true, phases: 1,
      base: { hp: 4000, atk: 148, mag: 162, def: 116, mdef: 112, spd: 97, crit: 0.11, shield: 12 },
      res: { water: 0.20, fire: 0.15, wind: -0.15 },
      skills: [
        bsk('木桶水鉄砲', 'mag', 'single', 1.06, 1, 0, 'water', []),
        bsk('のぼせ湯煙弾', 'mag', 'range', 1.32, 1, 2, 'water', [{ id: 'weaken', ch: 0.55, dur: 2 }, { id: 'regen', ch: 1, dur: 2, target: 'self' }]),
        bsk('源泉大噴射・極楽砲', 'mag', 'all', 1.72, 2, 4, 'water', [{ id: 'bind', ch: 0.45, dur: 1 }], true)
      ]
    },
    {
      id: 'b_masca', name: '時計塔の怪盗王', shortName: '怪盗王', kana: 'かいとうおう', cat: 'event', el: 'dark', race: 'human', cls: 'assassin', isBoss: true, phases: 1,
      base: { hp: 3550, atk: 192, mag: 132, def: 96, mdef: 106, spd: 118, crit: 0.21, shield: 11 },
      res: { dark: 0.20, light: -0.15 },
      skills: [
        bsk('予告カード斬り', 'phys', 'single', 1.10, 2, 0, 'pierce', []),
        bsk('秒針の幻惑', 'phys', 'range', 1.36, 2, 2, 'dark', [{ id: 'silence', ch: 0.50, dur: 1 }, { id: 'evade', ch: 1, dur: 1, target: 'self' }]),
        bsk('真夜中の終幕・零時斬', 'phys', 'all', 1.80, 3, 4, 'dark', [{ id: 'bleed', ch: 0.65, dur: 2 }], true)
      ]
    },

    // ===== 塔専用 完全新規大型ボス 3体 (96x80) =====
    {
      id: 'b_tower_seiran', name: '蒼石巨竜', shortName: '蒼石巨竜', kana: 'そうせききょりゅう', cat: 'tower', el: 'water', race: 'dragon', cls: 'knight', isBoss: true, phases: 2,
      base: { hp: 5600, atk: 196, mag: 174, def: 126, mdef: 118, spd: 106, crit: 0.14, shield: 15 },
      res: { water: 0.30, fire: 0.10, wind: -0.15 },
      skills: [
        bsk('蒼翼爪撃', 'phys', 'single', 1.12, 1, 0, 'water', [{ id: 'frost', ch: 0.45, dur: 2 }]),
        bsk('氷晶旋回', 'mag', 'range', 1.44, 2, 2, 'water', [{ id: 'mbreak', ch: 0.55, dur: 2 }, { id: 'defUp', ch: 1, dur: 2, target: 'self' }]),
        bsk('蒼石絶界・氷嵐咆哮', 'mag', 'all', 1.92, 2, 4, 'water', [{ id: 'freeze', ch: 0.42, dur: 1 }], true)
      ]
    },
    {
      id: 'b_tower_kanaya', name: '赤銅の鍛冶機神', shortName: '鍛冶機神', kana: 'かじきしん', cat: 'tower', el: 'fire', race: 'machine', cls: 'warrior', isBoss: true, phases: 2,
      base: { hp: 6400, atk: 214, mag: 142, def: 138, mdef: 114, spd: 100, crit: 0.15, shield: 17 },
      res: { fire: 0.30, wind: 0.10, water: -0.15 },
      skills: [
        bsk('四腕鍛造打', 'phys', 'single', 1.14, 2, 0, 'impact', []),
        bsk('溶炉全開・赤熱鎚', 'phys', 'range', 1.50, 2, 2, 'fire', [{ id: 'burn', ch: 0.70, dur: 3 }, { id: 'dbreak', ch: 0.60, dur: 2 }]),
        bsk('神鉄鍛錬・業火大車輪', 'phys', 'all', 2.02, 3, 4, 'fire', [{ id: 'burn', ch: 0.85, dur: 3 }, { id: 'stun', ch: 0.35, dur: 1 }], true)
      ]
    },
    {
      id: 'b_tower_yomi', name: '黒曜の星蝕魔王', shortName: '星蝕魔王', kana: 'せいしょくまおう', cat: 'tower', el: 'dark', race: 'monster', cls: 'wizard', isBoss: true, phases: 3,
      base: { hp: 7200, atk: 162, mag: 228, def: 128, mdef: 142, spd: 110, crit: 0.17, shield: 19 },
      res: { dark: 0.30, light: -0.15 },
      skills: [
        bsk('星蝕の錫杖', 'mag', 'single', 1.14, 1, 0, 'dark', [{ id: 'poison', ch: 0.50, dur: 2 }]),
        bsk('黒曜四翼の呪詛', 'mag', 'all', 1.48, 2, 2, 'dark', [{ id: 'mbreak', ch: 0.65, dur: 2 }, { id: 'silence', ch: 0.45, dur: 1 }]),
        bsk('終焉星蝕・黄泉覆い', 'mag', 'all', 2.15, 3, 4, 'dark', [{ id: 'vuln', ch: 0.75, dur: 2 }, { id: 'poison', ch: 0.85, dur: 3 }], true)
      ]
    },

    // ===== レイド専用 完全新規大型ボス 6属性 (96x80・3フェーズ長尺) =====
    {
      id: 'b_raid_enma', name: '熔岩核の炎帝竜', shortName: '炎帝竜', kana: 'えんていりゅう', cat: 'raid', el: 'fire', race: 'dragon', cls: 'warrior', isBoss: true, phases: 3,
      base: { hp: 11500, atk: 196, mag: 168, def: 116, mdef: 106, spd: 104, crit: 0.15, shield: 18 },
      res: { fire: 0.40, wind: 0.15, water: -0.25 },
      skills: [
        bsk('覇王竜爪', 'phys', 'single', 1.12, 2, 0, 'fire', [{ id: 'burn', ch: 0.50, dur: 2 }]),
        bsk('紅蓮鬣・火柱連撃', 'phys', 'range', 1.46, 2, 2, 'fire', [{ id: 'burn', ch: 0.80, dur: 3 }, { id: 'dbreak', ch: 0.55, dur: 2 }]),
        bsk('炎帝咆哮・焦土開闢', 'mag', 'all', 1.98, 3, 4, 'fire', [{ id: 'burn', ch: 0.90, dur: 3 }], true)
      ]
    },
    {
      id: 'b_raid_wadatsumi', name: '深淵の海皇龍', shortName: '海皇龍', kana: 'かいおうりゅう', cat: 'raid', el: 'water', race: 'god', cls: 'wizard', isBoss: true, phases: 3,
      base: { hp: 11800, atk: 146, mag: 204, def: 112, mdef: 126, spd: 105, crit: 0.13, shield: 18 },
      res: { water: 0.40, fire: 0.15, wind: -0.25 },
      skills: [
        bsk('蒼髭水閃', 'mag', 'single', 1.10, 1, 0, 'water', [{ id: 'frost', ch: 0.50, dur: 2 }]),
        bsk('潮珠の大渦', 'mag', 'range', 1.44, 2, 2, 'water', [{ id: 'mbreak', ch: 0.65, dur: 2 }, { id: 'frost', ch: 0.75, dur: 3 }]),
        bsk('海皇天昇・深淵海嘯', 'mag', 'all', 1.96, 2, 4, 'water', [{ id: 'freeze', ch: 0.42, dur: 1 }], true)
      ]
    },
    {
      id: 'b_raid_ookaze', name: '嵐嶺の大鷲王', shortName: '大鷲王', kana: 'おおわしおう', cat: 'raid', el: 'wind', race: 'beast', cls: 'assassin', isBoss: true, phases: 3,
      base: { hp: 10800, atk: 204, mag: 142, def: 104, mdef: 108, spd: 116, crit: 0.19, shield: 17 },
      res: { wind: 0.40, water: 0.15, fire: -0.25 },
      skills: [
        bsk('黄金鉤爪', 'phys', 'single', 1.10, 2, 0, 'wind', [{ id: 'bleed', ch: 0.45, dur: 2 }]),
        bsk('竜巻羽撃き', 'phys', 'all', 1.38, 2, 2, 'wind', [{ id: 'spdUp', ch: 1, dur: 2, target: 'self' }]),
        bsk('嵐嶺絶空・大烈風', 'phys', 'all', 1.94, 3, 4, 'wind', [{ id: 'bleed', ch: 0.75, dur: 3 }], true)
      ]
    },
    {
      id: 'b_raid_asahi', name: '日輪の黄金機神', shortName: '黄金機神', kana: 'おうごんきしん', cat: 'raid', el: 'light', race: 'machine', cls: 'priest', isBoss: true, phases: 3,
      base: { hp: 12000, atk: 152, mag: 202, def: 122, mdef: 126, spd: 103, crit: 0.14, shield: 18 },
      res: { light: 0.40, dark: -0.25 },
      skills: [
        bsk('日輪光矢', 'mag', 'single', 1.10, 1, 0, 'light', []),
        bsk('天球儀の再生光', 'mag', 'range', 1.36, 1, 3, 'light', [{ id: 'regen', ch: 1, dur: 2, target: 'self' }, { id: 'blind', ch: 0.50, dur: 2 }]),
        bsk('天頂照射・暁光大砲', 'mag', 'all', 1.96, 2, 4, 'light', [{ id: 'vuln', ch: 0.65, dur: 2 }], true)
      ]
    },
    {
      id: 'b_raid_yamigami', name: '冥淵の双角竜', shortName: '双角竜', kana: 'そうかくりゅう', cat: 'raid', el: 'dark', race: 'dragon', cls: 'wizard', isBoss: true, phases: 3,
      base: { hp: 11400, atk: 158, mag: 210, def: 112, mdef: 124, spd: 108, crit: 0.16, shield: 18 },
      res: { dark: 0.40, light: -0.25 },
      skills: [
        bsk('冥環魔弾', 'mag', 'single', 1.12, 2, 0, 'dark', [{ id: 'poison', ch: 0.50, dur: 2 }]),
        bsk('六翼の虚無波', 'mag', 'range', 1.46, 2, 2, 'dark', [{ id: 'mbreak', ch: 0.65, dur: 2 }, { id: 'silence', ch: 0.45, dur: 1 }]),
        bsk('常闇創世・六翼冥哮', 'mag', 'all', 2.02, 3, 4, 'dark', [{ id: 'poison', ch: 0.85, dur: 3 }, { id: 'weaken', ch: 0.60, dur: 2 }], true)
      ]
    },
    {
      id: 'b_raid_obelisk', name: '交界の白鉄巨神', shortName: '白鉄巨神', kana: 'はくてつきょしん', cat: 'raid', el: 'neutral', race: 'machine', cls: 'knight', isBoss: true, phases: 3,
      base: { hp: 12600, atk: 192, mag: 162, def: 132, mdef: 122, spd: 99, crit: 0.12, shield: 20 },
      res: { fire: 0.12, water: 0.12, wind: 0.12, light: 0.12, dark: 0.12 },
      skills: [
        bsk('双大盾圧撃', 'phys', 'single', 1.12, 1, 0, 'neutral', []),
        bsk('交界方陣', 'phys', 'range', 1.42, 2, 3, 'neutral', [{ id: 'defUp', ch: 1, dur: 2, target: 'self' }, { id: 'bind', ch: 0.50, dur: 1 }]),
        bsk('白鉄裁断・モノリス', 'phys', 'all', 1.98, 2, 4, 'neutral', [{ id: 'dbreak', ch: 0.65, dur: 2 }, { id: 'mbreak', ch: 0.65, dur: 2 }], true)
      ]
    },
    {
      id: 'b_raid_grangel', name: '原初の巨粘体', shortName: '巨粘体', kana: 'きょねんたい', cat: 'raid', el: 'neutral', race: 'monster', cls: 'wizard', isBoss: true, phases: 3,
      base: { hp: 13200, atk: 196, mag: 224, def: 124, mdef: 130, spd: 103, crit: 0.13, shield: 18 },
      res: { fire: 0.08, water: 0.08, wind: 0.08, light: 0.08, dark: 0.08 },
      skills: [
        bsk('虹膜の触腕撃', 'mag', 'single', 1.10, 2, 0, 'water', [{ id: 'frost', ch: 0.40, dur: 2 }]),
        bsk('六彩核・共鳴波', 'mag', 'range', 1.44, 2, 2, 'neutral', [{ id: 'burn', ch: 0.40, dur: 2 }, { id: 'poison', ch: 0.40, dur: 2 }, { id: 'mbreak', ch: 0.55, dur: 2 }]),
        bsk('万象溶解・プリズムタイド', 'mag', 'all', 1.98, 3, 4, 'neutral', [{ id: 'vuln', ch: 0.65, dur: 2 }, { id: 'dbreak', ch: 0.50, dur: 2 }], true)
      ]
    },

    // ===== 総力戦専用 完全新規大型ボス 3部門 (96x80・全滅まで戦うスコア戦) =====
    {
      id: 'b_as_crysta', name: '魔鏡の結晶神官', shortName: '結晶神官', kana: 'けっしょうしんかん', cat: 'assault', el: 'light', race: 'fairy', cls: 'wizard', isBoss: true, phases: 1,
      recTag: '物理推奨',
      base: { hp: 999999, atk: 130, mag: 184, def: 78, mdef: 340, spd: 104, crit: 0.12, shield: 14 },
      res: { light: 0.15 },
      skills: [
        bsk('鏡面反射光', 'mag', 'single', 1.05, 1, 0, 'light', []),
        bsk('結晶プリズム陣', 'mag', 'range', 1.38, 2, 2, 'light', [{ id: 'blind', ch: 0.45, dur: 2 }]),
        bsk('万華鏡審判・リフレクト', 'mag', 'all', 1.78, 2, 4, 'light', [{ id: 'mbreak', ch: 0.60, dur: 2 }], true)
      ]
    },
    {
      id: 'b_as_gantetsu', name: '玄鉄の重装戦車兵', shortName: '重装戦車兵', kana: 'じゅうそうせんしゃへい', cat: 'assault', el: 'neutral', race: 'machine', cls: 'knight', isBoss: true, phases: 1,
      recTag: '魔法推奨',
      base: { hp: 999999, atk: 190, mag: 110, def: 350, mdef: 76, spd: 98, crit: 0.11, shield: 14 },
      res: {},
      skills: [
        bsk('主砲斉射', 'phys', 'single', 1.08, 1, 0, 'impact', []),
        bsk('鉄甲キャタピラ進撃', 'phys', 'range', 1.40, 2, 2, 'neutral', [{ id: 'dbreak', ch: 0.55, dur: 2 }]),
        bsk('要塞砲・玄鉄バスター', 'phys', 'all', 1.82, 2, 4, 'fire', [{ id: 'burn', ch: 0.55, dur: 2 }], true)
      ]
    },
    {
      id: 'b_as_narashi', name: '疾駆の暴風妖獣', shortName: '暴風妖獣', kana: 'ぼうふうようじゅう', cat: 'assault', el: 'wind', race: 'beast', cls: 'assassin', isBoss: true, phases: 1,
      recTag: 'CC推奨',
      base: { hp: 999999, atk: 176, mag: 148, def: 112, mdef: 112, spd: 120, crit: 0.16, shield: 10 },
      res: { wind: 0.15 },
      skills: [
        bsk('鎌鼬の三尾', 'phys', 'single', 1.04, 3, 0, 'wind', [{ id: 'bleed', ch: 0.40, dur: 2 }]),
        bsk('雷雲疾駆', 'phys', 'range', 1.36, 2, 2, 'wind', [{ id: 'spdUp', ch: 1, dur: 2, target: 'self' }]),
        bsk('暴風三尾・嵐渦斬', 'phys', 'all', 1.76, 3, 4, 'wind', [{ id: 'vuln', ch: 0.55, dur: 2 }], true)
      ]
    }
  ];

  var MAP = Object.create(null);
  for (var i = 0; i < LIST.length; i++) MAP[LIST[i].id] = LIST[i];

  IKAI.DATA_BOSSES = Object.freeze({ LIST: LIST, MAP: MAP });
})(window);
