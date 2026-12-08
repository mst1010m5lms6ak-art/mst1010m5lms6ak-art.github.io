'use strict';

window.SLOPPERS = window.SLOPPERS || {};

(function (G) {
  // =========================================================================
  // 6 INITIAL HEROES — Every hero has tendency sum = +10 (zero power creep!),
  // distinct strategic identity, 3 escalating skills (CT0 < CT2-3 < CT4-5),
  // explicit skill multipliers, and Encyclopedia-ONLY intro text!
  // =========================================================================
  const HEROES = Object.freeze([
    {
      id: 'cedric',
      name: 'セドリック',
      kana: 'せどりっく',
      title: '竜血の紅盾騎士',
      element: 'fire',
      races: ['human', 'dragon'],
      classId: 'knight',
      spriteKey: 'hero_cedric',
      cutInColor: '#b83228',
      cutInAccent: '#ffbf59',
      baseStats: { hp: 310, atk: 18, matk: 10, def: 21, mdef: 17, spd: 14 },
      tendency:  { hp: 4, atk: 2, matk: -3, def: 5, mdef: 2, spd: 0 }, // sum = +10
      elemRes:   { fire: 25, water: -15, wind: 15, light: 0, dark: 0, none: 5 },
      statusRes: { burn: 50, stun: 20, bleed: 15 },
      intro: '古き竜の血脈を受け継ぐ王国の前衛騎士。紅いマントと竜角の肩当てを纏い、炎紋の大盾で仲間を庇いながら幅広の大剣で敵陣を切り拓く。無骨だが仲間想い。',
      skills: [
        {
          id: 'cedric_s1', tier: 1, name: '紅蓮斬り', ct: 0, initCt: 0,
          dmgType: 'phys', scope: 'single', maxTargets: 1, hits: 1, mult: 1.15,
          breakPower: 18, vfxKey: 'vfx_elem_fire',
          effects: [{ type: 'status', id: 'burn', chance: 0.25, turns: 2 }],
          desc: '敵単体に物理115%の炎ダメージ。25%で火傷(2行動)を付与。'
        },
        {
          id: 'cedric_s2', tier: 2, name: '守護の炎壁', ct: 3, initCt: 1,
          dmgType: 'support', scope: 'allyAll', maxTargets: 4, hits: 1, mult: 0,
          breakPower: 0, vfxKey: 'vfx_elem_fire',
          effects: [
            { type: 'barrier', scale: 'def', mult: 1.8 },
            { type: 'buff', stat: 'defUp', value: 0.25, turns: 2 },
            { type: 'selfBuff', stat: 'taunt', value: 1, turns: 2 }
          ],
          desc: '味方全体に障壁(物防×180%)と物防UP(+25%/2行動)を付与し、自身に挑発(2行動)。'
        },
        {
          id: 'cedric_s3', tier: 3, name: '竜炎の裁き', ct: 5, initCt: 2,
          dmgType: 'phys', scope: 'area', maxTargets: 2, hits: 2, mult: 1.45,
          breakPower: 34, vfxKeyByCount: { 1: 'vfx_ult_cedric_1', 2: 'vfx_ult_cedric_2' },
          effects: [{ type: 'status', id: 'burn', chance: 0.85, turns: 2 }],
          desc: '敵範囲(最大2体)に物理145%×2回の炎ダメージ＋高BREAK削り。85%で火傷(2行動)。'
        }
      ]
    },
    {
      id: 'shizuku',
      name: 'シズク',
      kana: 'しずく',
      title: '白狐の氷弓士',
      element: 'water',
      races: ['beast'],
      classId: 'archer',
      spriteKey: 'hero_shizuku',
      cutInColor: '#1b5a96',
      cutInAccent: '#80e5ff',
      baseStats: { hp: 235, atk: 20, matk: 14, def: 13, mdef: 15, spd: 20 },
      tendency:  { hp: 0, atk: 4, matk: -1, def: -1, mdef: 2, spd: 6 }, // sum = +10
      elemRes:   { fire: 15, water: 25, wind: -15, light: 5, dark: 0, none: 0 },
      statusRes: { freeze: 50, blind: 25, delay: 15 },
      intro: '霧深い山の古社を守る白銀の狐耳弓士。氷晶を宿した長和弓から放たれる矢は、敵の足元ごと凍てつかせ、的確な急所射撃で戦況を静かに支配する。',
      skills: [
        {
          id: 'shizuku_s1', tier: 1, name: '氷雨の一矢', ct: 0, initCt: 0,
          dmgType: 'phys', scope: 'single', maxTargets: 1, hits: 1, mult: 1.15,
          breakPower: 16, vfxKey: 'vfx_elem_water',
          effects: [{ type: 'status', id: 'blind', chance: 0.25, turns: 2 }],
          desc: '敵単体に物理115%の水ダメージ。25%で暗闇(2行動)を付与。'
        },
        {
          id: 'shizuku_s2', tier: 2, name: '水鏡の連射', ct: 2, initCt: 1,
          dmgType: 'phys', scope: 'area', maxTargets: 2, hits: 2, mult: 0.90,
          breakPower: 22, vfxKey: 'vfx_elem_water',
          effects: [{ type: 'status', id: 'bleed', chance: 0.70, turns: 2 }],
          desc: '敵範囲(最大2体)に物理90%×2回の水ダメージ。70%で裂傷(2行動)を付与。'
        },
        {
          id: 'shizuku_s3', tier: 3, name: '白狐の氷牢矢', ct: 4, initCt: 2,
          dmgType: 'phys', scope: 'area', maxTargets: 3, hits: 2, mult: 1.15,
          breakPower: 30, vfxKeyByCount: { 1: 'vfx_ult_shizuku_1', 2: 'vfx_ult_shizuku_2', 3: 'vfx_ult_shizuku_3' },
          effects: [{ type: 'status', id: 'freeze', chance: 0.75, turns: 1 }],
          desc: '敵範囲(最大3体)に物理115%×2回の水ダメージ。75%で凍結(1行動)を付与。'
        }
      ]
    },
    {
      id: 'haruka',
      name: 'ハルカ',
      kana: 'はるか',
      title: '風精霊の放課後祈祷師',
      element: 'wind',
      races: ['human', 'fairy'],
      classId: 'priest',
      spriteKey: 'hero_haruka',
      cutInColor: '#1f7a4c',
      cutInAccent: '#9cf5b8',
      baseStats: { hp: 260, atk: 11, matk: 19, def: 15, mdef: 21, spd: 18 },
      tendency:  { hp: 2, atk: -3, matk: 4, def: 0, mdef: 4, spd: 3 }, // sum = +10
      elemRes:   { fire: -15, water: 15, wind: 25, light: 10, dark: 0, none: 0 },
      statusRes: { silence: 45, poison: 30, burn: 20 },
      intro: '放課後の帰り道で風の精霊と出会い、異界を渡る力を授かった学生。通学鞄と風鈴の杖を携え、傷ついた仲間を癒やし状態異常を清める一行の要。',
      skills: [
        {
          id: 'haruka_s1', tier: 1, name: 'そよ風の刃', ct: 0, initCt: 0,
          dmgType: 'mag', scope: 'single', maxTargets: 1, hits: 1, mult: 1.10,
          breakPower: 14, vfxKey: 'vfx_elem_wind',
          effects: [{ type: 'healLowest', scale: 'matk', mult: 1.35 }],
          desc: '敵単体に魔法110%の風ダメージ。さらに最もHP比率の低い味方を回復(魔攻×135%)。'
        },
        {
          id: 'haruka_s2', tier: 2, name: '清風の祈り', ct: 3, initCt: 1,
          dmgType: 'support', scope: 'allyAll', maxTargets: 4, hits: 1, mult: 0,
          breakPower: 0, vfxKey: 'vfx_elem_wind',
          effects: [
            { type: 'heal', scale: 'matk', mult: 2.30 },
            { type: 'cleanse', count: 2 }
          ],
          desc: '味方全体のHPを回復(魔攻×230%)し、状態異常を最大2種解除する。'
        },
        {
          id: 'haruka_s3', tier: 3, name: '蒼天の追い風', ct: 5, initCt: 2,
          dmgType: 'mag', scope: 'all', maxTargets: 5, hits: 1, mult: 1.30,
          breakPower: 22, vfxKey: 'vfx_ult_haruka',
          effects: [
            { type: 'allyHeal', scale: 'matk', mult: 2.40 },
            { type: 'allyBuff', stat: 'spdUp', value: 0.25, turns: 2 },
            { type: 'allyBuff', stat: 'atkUp', value: 0.20, turns: 2 }
          ],
          desc: '敵全体に魔法130%の風ダメージ＋味方全体大回復(魔攻×240%)＆速度UP(+25%)・物攻UP(+20%)/2行動。'
        }
      ]
    },
    {
      id: 'aria',
      name: 'アリア',
      kana: 'ありあ',
      title: '神機馬の閃槍騎兵',
      element: 'light',
      races: ['god', 'machine'],
      classId: 'warrior',
      spriteKey: 'hero_aria',
      cutInColor: '#a87b1e',
      cutInAccent: '#fff099',
      baseStats: { hp: 265, atk: 22, matk: 11, def: 17, mdef: 16, spd: 17 },
      tendency:  { hp: 2, atk: 6, matk: -3, def: 2, mdef: 1, spd: 2 }, // sum = +10
      elemRes:   { fire: 0, water: 0, wind: 0, light: 25, dark: -15, none: 10 },
      statusRes: { stun: 40, freeze: 20, silence: 20 },
      intro: '神代の技で鍛えられた白銀の機械馬を駆る槍騎兵。天を突く白銀長槍の一撃は重装甲すら貫き、強敵の体勢を正面から打ち砕く単体突破の切り札。',
      skills: [
        {
          id: 'aria_s1', tier: 1, name: '閃槍突き', ct: 0, initCt: 0,
          dmgType: 'phys', scope: 'single', maxTargets: 1, hits: 1, mult: 1.25,
          breakPower: 18, vfxKey: 'vfx_elem_light',
          effects: [],
          desc: '敵単体に物理125%の光ダメージ。安定した単体火力を叩き出す。'
        },
        {
          id: 'aria_s2', tier: 2, name: '聖機突貫', ct: 3, initCt: 1,
          dmgType: 'phys', scope: 'single', maxTargets: 1, hits: 1, mult: 1.95,
          breakPower: 30, vfxKey: 'vfx_elem_light',
          effects: [{ type: 'status', id: 'stun', chance: 0.75, turns: 1 }],
          desc: '敵単体に物理195%の光ダメージ＋高BREAK削り。75%でスタン(1行動)を付与。'
        },
        {
          id: 'aria_s3', tier: 3, name: '天駆ける雷槍', ct: 5, initCt: 2,
          dmgType: 'phys', scope: 'single', maxTargets: 1, hits: 3, mult: 1.25,
          breakPower: 42, defIgnore: 0.30, vfxKey: 'vfx_ult_aria',
          effects: [{ type: 'debuff', stat: 'defDown', value: 0.25, turns: 2 }],
          desc: '敵単体に防御30%無視の物理125%×3回の光ダメージ＋超大BREAK削り。物防DOWN(-25%/2行動)。'
        }
      ]
    },
    {
      id: 'claris',
      name: 'クラリス',
      kana: 'くらりす',
      title: '紅傘の夜族魔導師',
      element: 'dark',
      races: ['monster'],
      classId: 'wizard',
      spriteKey: 'hero_claris',
      cutInColor: '#5c227a',
      cutInAccent: '#f282c8',
      baseStats: { hp: 225, atk: 10, matk: 23, def: 12, mdef: 19, spd: 16 },
      tendency:  { hp: -1, atk: -3, matk: 7, def: -1, mdef: 5, spd: 3 }, // sum = +10
      elemRes:   { fire: 0, water: 0, wind: 0, light: -15, dark: 25, none: 10 },
      statusRes: { poison: 45, blind: 30, bleed: 20 },
      intro: '洋風のレース衣と深紅の魔導洋傘を嗜む夜族の魔導師。優雅に傘を翻すだけで敵陣全体に魔方陣を展開し、猛毒と沈黙の呪詛で群れを一掃する。',
      skills: [
        {
          id: 'claris_s1', tier: 1, name: '黒薔薇の棘', ct: 0, initCt: 0,
          dmgType: 'mag', scope: 'single', maxTargets: 1, hits: 1, mult: 1.20,
          breakPower: 15, vfxKey: 'vfx_elem_dark',
          effects: [{ type: 'status', id: 'poison', chance: 0.35, turns: 3 }],
          desc: '敵単体に魔法120%の闇ダメージ。35%で猛毒(3行動)を付与。'
        },
        {
          id: 'claris_s2', tier: 2, name: '宵闇の霧', ct: 3, initCt: 1,
          dmgType: 'mag', scope: 'all', maxTargets: 5, hits: 1, mult: 1.10,
          breakPower: 20, vfxKey: 'vfx_elem_dark',
          effects: [
            { type: 'status', id: 'silence', chance: 0.65, turns: 2 },
            { type: 'debuff', stat: 'mdefDown', value: 0.20, turns: 2 }
          ],
          desc: '敵全体に魔法110%の闇ダメージ。65%で沈黙(2行動)＋魔防DOWN(-20%/2行動)。'
        },
        {
          id: 'claris_s3', tier: 3, name: '深淵の円舞曲', ct: 5, initCt: 2,
          dmgType: 'mag', scope: 'all', maxTargets: 5, hits: 3, mult: 0.95,
          breakPower: 28, vfxKey: 'vfx_ult_claris',
          effects: [
            { type: 'status', id: 'poison', chance: 0.85, turns: 3 },
            { type: 'debuff', stat: 'mdefDown', value: 0.25, turns: 2 }
          ],
          desc: '敵全体に魔法95%×3回の闇ダメージ。85%で猛毒(3行動)＋魔防DOWN(-25%/2行動)。'
        }
      ]
    },
    {
      id: 'ren',
      name: 'レン',
      kana: 'れん',
      title: '轟輪の義腕整備士',
      element: 'none',
      races: ['human', 'machine'],
      classId: 'mechanic',
      spriteKey: 'hero_ren',
      cutInColor: '#9c601c',
      cutInAccent: '#ffd966',
      baseStats: { hp: 255, atk: 19, matk: 12, def: 16, mdef: 14, spd: 22 },
      tendency:  { hp: 1, atk: 3, matk: -2, def: 1, mdef: 0, spd: 7 }, // sum = +10
      elemRes:   { fire: 5, water: 5, wind: 5, light: 5, dark: 5, none: 20 },
      statusRes: { delay: 50, stun: 25, blind: 20 },
      intro: '自ら組み上げた鉄馬バイクを駆る義腕の整備士。無属性ゆえにどの異界でも不利を受けず、圧倒的な機動力と多段連撃で敵のBREAKゲージを瞬く間に粉砕する。',
      skills: [
        {
          id: 'ren_s1', tier: 1, name: 'バーンナウト', ct: 0, initCt: 0,
          dmgType: 'phys', scope: 'single', maxTargets: 1, hits: 2, mult: 0.62,
          breakPower: 22, vfxKey: 'vfx_elem_none',
          effects: [{ type: 'status', id: 'delay', chance: 0.30, turns: 1 }],
          desc: '敵単体に物理62%×2回の無ダメージ＋BREAK削り中。30%で遅延を付与。'
        },
        {
          id: 'ren_s2', tier: 2, name: 'ニトロチャージ', ct: 2, initCt: 1,
          dmgType: 'phys', scope: 'single', maxTargets: 1, hits: 1, mult: 1.60,
          breakPower: 26, vfxKey: 'vfx_elem_none',
          effects: [
            { type: 'selfBuff', stat: 'spdUp', value: 0.25, turns: 2 },
            { type: 'selfBuff', stat: 'atkUp', value: 0.20, turns: 2 }
          ],
          desc: '敵単体に物理160%の無ダメージ。自身に速度UP(+25%)・物攻UP(+20%)/2行動。'
        },
        {
          id: 'ren_s3', tier: 3, name: 'フルスロットル突撃', ct: 4, initCt: 2,
          dmgType: 'phys', scope: 'all', maxTargets: 5, hits: 4, mult: 0.78,
          breakPower: 38, vfxKey: 'vfx_ult_ren',
          effects: [{ type: 'status', id: 'delay', chance: 0.80, turns: 1 }],
          desc: '敵全体に物理78%×4回の無ダメージ＋超大BREAK削り。80%で遅延を付与。'
        }
      ]
    }
  ]);

  // =========================================================================
  // ENEMIES — 6 Elemental General Slimes (2 skills each) + 1 Boss Big Slime (3 skills, neutral)
  // =========================================================================
  const ENEMIES = Object.freeze([
    {
      id: 'slime_fire', name: '炎スライム', kana: 'ほのおすらいむ',
      isBoss: false, element: 'fire', races: ['monster'], classId: 'warrior',
      spriteKey: 'slime_fire',
      statWeights: { hp: 0.95, atk: 1.08, matk: 0.95, def: 0.90, mdef: 0.88, spd: 1.02 },
      breakMaxBase: 48,
      elemRes: { fire: 30, water: -25, wind: 15, light: 0, dark: 0, none: 0 },
      statusRes: { burn: 60 },
      intro: '熱い魔素を吸い込んで朱色に輝くぷるぷるのスライム。体当たりに火の粉を帯びており、触れると火傷を負わせることがある。',
      skills: [
        { id: 'sf_1', tier: 1, name: 'ほのお体当たり', ct: 0, dmgType: 'phys', scope: 'single', maxTargets: 1, hits: 1, mult: 1.00, vfxKey: 'vfx_elem_fire', effects: [], desc: '敵単体に物理100%の炎ダメージ。' },
        { id: 'sf_2', tier: 2, name: '火の粉はね', ct: 3, dmgType: 'mag', scope: 'single', maxTargets: 1, hits: 1, mult: 1.25, vfxKey: 'vfx_elem_fire', effects: [{ type: 'status', id: 'burn', chance: 0.45, turns: 2 }], desc: '敵単体に魔法125%の炎ダメージ。45%で火傷(2行動)。' }
      ]
    },
    {
      id: 'slime_water', name: '水スライム', kana: 'みずすらいむ',
      isBoss: false, element: 'water', races: ['monster'], classId: 'priest',
      spriteKey: 'slime_water',
      statWeights: { hp: 1.05, atk: 0.90, matk: 1.04, def: 0.98, mdef: 1.05, spd: 0.96 },
      breakMaxBase: 52,
      elemRes: { fire: 15, water: 30, wind: -25, light: 0, dark: 0, none: 0 },
      statusRes: { freeze: 60 },
      intro: '澄み切った湧き水のように透き通るぷるぷるスライム。柔らかい体で衝撃を吸収し、冷たいしぶきを飛ばして反撃する。',
      skills: [
        { id: 'sw_1', tier: 1, name: 'みず鉄砲', ct: 0, dmgType: 'mag', scope: 'single', maxTargets: 1, hits: 1, mult: 1.00, vfxKey: 'vfx_elem_water', effects: [], desc: '敵単体に魔法100%の水ダメージ。' },
        { id: 'sw_2', tier: 2, name: 'つめたい飛沫', ct: 3, dmgType: 'mag', scope: 'area', maxTargets: 2, hits: 1, mult: 0.92, vfxKey: 'vfx_elem_water', effects: [{ type: 'debuff', stat: 'spdDown', value: 0.15, turns: 2 }], desc: '敵範囲(最大2体)に魔法92%の水ダメージ。速度DOWN(-15%/2行動)。' }
      ]
    },
    {
      id: 'slime_wind', name: '風スライム', kana: 'かぜすらいむ',
      isBoss: false, element: 'wind', races: ['monster'], classId: 'assassin',
      spriteKey: 'slime_wind',
      statWeights: { hp: 0.90, atk: 1.04, matk: 0.96, def: 0.86, mdef: 0.92, spd: 1.15 },
      breakMaxBase: 45,
      elemRes: { fire: -25, water: 15, wind: 30, light: 0, dark: 0, none: 0 },
      statusRes: { delay: 40 },
      intro: 'そよ風のように身軽に跳ねる翠色のぷるぷるスライム。素早い動きで先手を取り、鋭いかまいたちを飛ばしてくる。',
      skills: [
        { id: 'sn_1', tier: 1, name: 'はやて跳ね', ct: 0, dmgType: 'phys', scope: 'single', maxTargets: 1, hits: 1, mult: 1.00, vfxKey: 'vfx_elem_wind', effects: [], desc: '敵単体に物理100%の風ダメージ。' },
        { id: 'sn_2', tier: 2, name: 'つむじ落とし', ct: 3, dmgType: 'phys', scope: 'single', maxTargets: 1, hits: 2, mult: 0.65, vfxKey: 'vfx_elem_wind', effects: [{ type: 'status', id: 'bleed', chance: 0.40, turns: 2 }], desc: '敵単体に物理65%×2回の風ダメージ。40%で裂傷(2行動)。' }
      ]
    },
    {
      id: 'slime_light', name: '光スライム', kana: 'ひかりすらいむ',
      isBoss: false, element: 'light', races: ['monster'], classId: 'knight',
      spriteKey: 'slime_light',
      statWeights: { hp: 1.06, atk: 0.96, matk: 1.02, def: 1.08, mdef: 1.04, spd: 0.94 },
      breakMaxBase: 56,
      elemRes: { fire: 0, water: 0, wind: 0, light: 30, dark: -25, none: 0 },
      statusRes: { blind: 60 },
      intro: '朝日を閉じ込めたように黄金に輝くぷるぷるスライム。眩しい閃光を放って冒険者の視界を奪い、仲間の守りを固める。',
      skills: [
        { id: 'sl_1', tier: 1, name: 'きらめき突き', ct: 0, dmgType: 'mag', scope: 'single', maxTargets: 1, hits: 1, mult: 1.00, vfxKey: 'vfx_elem_light', effects: [], desc: '敵単体に魔法100%の光ダメージ。' },
        { id: 'sl_2', tier: 2, name: 'まばゆい光粒', ct: 3, dmgType: 'mag', scope: 'single', maxTargets: 1, hits: 1, mult: 1.20, vfxKey: 'vfx_elem_light', effects: [{ type: 'status', id: 'blind', chance: 0.45, turns: 2 }], desc: '敵単体に魔法120%の光ダメージ。45%で暗闇(2行動)。' }
      ]
    },
    {
      id: 'slime_dark', name: '闇スライム', kana: 'やみすらいむ',
      isBoss: false, element: 'dark', races: ['monster'], classId: 'wizard',
      spriteKey: 'slime_dark',
      statWeights: { hp: 0.94, atk: 0.92, matk: 1.12, def: 0.88, mdef: 1.06, spd: 1.00 },
      breakMaxBase: 50,
      elemRes: { fire: 0, water: 0, wind: 0, light: -25, dark: 30, none: 0 },
      statusRes: { poison: 60, silence: 40 },
      intro: '深い宵闇の魔素を宿した紫色のぷるぷるスライム。妖しい毒のしぶきや魔力干渉で冒険者をじわじわと苦しめる。',
      skills: [
        { id: 'sd_1', tier: 1, name: 'やみ弾き', ct: 0, dmgType: 'mag', scope: 'single', maxTargets: 1, hits: 1, mult: 1.02, vfxKey: 'vfx_elem_dark', effects: [], desc: '敵単体に魔法102%の闇ダメージ。' },
        { id: 'sd_2', tier: 2, name: 'どくどく飛沫', ct: 3, dmgType: 'mag', scope: 'single', maxTargets: 1, hits: 1, mult: 1.18, vfxKey: 'vfx_elem_dark', effects: [{ type: 'status', id: 'poison', chance: 0.45, turns: 3 }], desc: '敵単体に魔法118%の闇ダメージ。45%で猛毒(3行動)。' }
      ]
    },
    {
      id: 'slime_none', name: '無スライム', kana: 'むすらいむ',
      isBoss: false, element: 'none', races: ['monster'], classId: 'knight',
      spriteKey: 'slime_none',
      statWeights: { hp: 1.04, atk: 1.00, matk: 0.96, def: 1.02, mdef: 1.00, spd: 1.00 },
      breakMaxBase: 54,
      elemRes: { fire: 5, water: 5, wind: 5, light: 5, dark: 5, none: 15 },
      statusRes: { stun: 20 },
      intro: 'どの属性にも染まらない透明感あふれる白銀のぷるぷるスライム。弱点がなく均整の取れた粘性を持ち、あらゆる異界に姿を見せる。',
      skills: [
        { id: 'sx_1', tier: 1, name: 'ぷるぷる体当たり', ct: 0, dmgType: 'phys', scope: 'single', maxTargets: 1, hits: 1, mult: 1.02, vfxKey: 'vfx_elem_none', effects: [], desc: '敵単体に物理102%の無ダメージ。' },
        { id: 'sx_2', tier: 2, name: '弾性バウンド', ct: 3, dmgType: 'phys', scope: 'area', maxTargets: 2, hits: 1, mult: 0.95, vfxKey: 'vfx_elem_none', effects: [], desc: '敵範囲(最大2体)に物理95%の無ダメージ。' }
      ]
    },
    {
      id: 'boss_big_slime', name: 'でかスライム', kana: 'でかすらいむ',
      isBoss: true, element: 'none', races: ['monster'], classId: 'warrior',
      spriteKey: 'boss_big_slime',
      statWeights: { hp: 4.10, atk: 1.24, matk: 1.22, def: 1.14, mdef: 1.14, spd: 1.05 },
      breakMaxBase: 145,
      elemRes: { fire: 0, water: 0, wind: 0, light: 0, dark: 0, none: 10 },
      statusRes: { stun: 35, freeze: 35, silence: 25, poison: 20 },
      intro: '数多のスライムが長い年月を経て一つに溶け合った巨大な純粋スライム。飾り気は一切ないが、その圧倒的な質量とぷるぷるの弾力から繰り出される一撃は大地を震わせる。各領域の最奥にただ一体で君臨する。',
      skills: [
        { id: 'bs_1', tier: 1, name: '巨体プレス', ct: 0, dmgType: 'phys', scope: 'single', maxTargets: 1, hits: 1, mult: 1.15, vfxKey: 'vfx_elem_none', effects: [], desc: '敵単体に物理115%の無ダメージ。重い体当たりで前衛を圧迫する。' },
        { id: 'bs_2', tier: 2, name: 'ぷるぷる大波', ct: 3, dmgType: 'mag', scope: 'area', maxTargets: 2, hits: 1, mult: 1.18, vfxKey: 'vfx_elem_water', effects: [{ type: 'debuff', stat: 'defDown', value: 0.20, turns: 2 }], desc: '敵範囲(最大2体)に魔法118%の無ダメージ。物防DOWN(-20%/2行動)。' },
        { id: 'bs_3', tier: 3, name: '大膨張衝撃', ct: 5, dmgType: 'phys', scope: 'all', maxTargets: 4, hits: 2, mult: 0.72, vfxKey: 'vfx_elem_none', effects: [{ type: 'status', id: 'delay', chance: 0.50, turns: 1 }], desc: '敵全体に物理72%×2回の無ダメージ。50%で遅延を付与。BREAKで阻止可能。' }
      ]
    }
  ]);

  // =========================================================================
  // PARTY FORMATION SYNERGIES (編成シナジー — 10 meaningful synergies!)
  // =========================================================================
  const SYNERGIES = Object.freeze([
    {
      id: 'syn_diversity', name: '異界の調和', condText: '編成内の属性が4種類すべて異なる',
      effectText: '全員の全能力 +5%',
      check: (party) => new Set(party.map((h) => h.element)).size >= 4,
      bonus: { hpPct: 0.05, atkPct: 0.05, matkPct: 0.05, defPct: 0.05, mdefPct: 0.05, spdPct: 0.05 }
    },
    {
      id: 'syn_tri_elem', name: '三原の巡り', condText: '炎・水・風の3属性がすべて編成に含まれる',
      effectText: '全員の物攻・魔攻 +8%、属性有利倍率 +5%',
      check: (party) => ['fire', 'water', 'wind'].every((el) => party.some((h) => h.element === el)),
      bonus: { atkPct: 0.08, matkPct: 0.08, elemAdvAdd: 0.05 }
    },
    {
      id: 'syn_twilight', name: '光闇の均衡', condText: '光属性と闇属性が両方編成に含まれる',
      effectText: '全員の会心率 +8%、魔防 +10%',
      check: (party) => party.some((h) => h.element === 'light') && party.some((h) => h.element === 'dark'),
      bonus: { critAdd: 0.08, mdefPct: 0.10 }
    },
    {
      id: 'syn_human', name: '人の連帯', condText: '種族「人間」を持つ仲間が3体以上',
      effectText: '全員のHP +10%、速度 +6%',
      check: (party) => party.filter((h) => h.races.includes('human')).length >= 3,
      bonus: { hpPct: 0.10, spdPct: 0.06 }
    },
    {
      id: 'syn_machine', name: '機工同盟', condText: '種族「機械」を持つ仲間が2体以上',
      effectText: '全員の物防 +12%、BREAK削り +18%',
      check: (party) => party.filter((h) => h.races.includes('machine')).length >= 2,
      bonus: { defPct: 0.12, breakMultAdd: 0.18 }
    },
    {
      id: 'syn_mystic', name: '幻想の血脈', condText: '種族「竜・神・魔物・妖精・獣」が合計3体以上',
      effectText: '全員の魔攻 +10%、状態異常付与率 +10%',
      check: (party) => party.filter((h) => h.races.some((r) => ['dragon', 'god', 'monster', 'fairy', 'beast'].includes(r))).length >= 3,
      bonus: { matkPct: 0.10, statusChanceAdd: 0.10 }
    },
    {
      id: 'syn_guard_heal', name: '鉄壁と癒し', condText: 'ナイトとプリーストが両方編成に含まれる',
      effectText: '全員の物防・魔防 +12%、回復量 +15%',
      check: (party) => party.some((h) => h.classId === 'knight') && party.some((h) => h.classId === 'priest'),
      bonus: { defPct: 0.12, mdefPct: 0.12, healMultAdd: 0.15 }
    },
    {
      id: 'syn_vanguard', name: '轟進の双騎', condText: 'ウォリアーとメカニックが両方編成に含まれる',
      effectText: '全員の物攻 +12%、BREAK削り +15%',
      check: (party) => party.some((h) => h.classId === 'warrior') && party.some((h) => h.classId === 'mechanic'),
      bonus: { atkPct: 0.12, breakMultAdd: 0.15 }
    },
    {
      id: 'syn_ranged', name: '遠距離連携', condText: 'アーチャーとウィザードが両方編成に含まれる',
      effectText: '全員の速度 +8%、状態異常付与率 +12%',
      check: (party) => party.some((h) => h.classId === 'archer') && party.some((h) => h.classId === 'wizard'),
      bonus: { spdPct: 0.08, statusChanceAdd: 0.12 }
    },
    {
      id: 'syn_dual_race', name: '交差する双血', condText: '2種族持ちの仲間が3体以上',
      effectText: '全員のHP +8%、全属性耐性 +8',
      check: (party) => party.filter((h) => h.races.length >= 2).length >= 3,
      bonus: { hpPct: 0.08, allElemResAdd: 8 }
    }
  ]);

  const HERO_MAP = new Map(HEROES.map((h) => [h.id, h]));
  const ENEMY_MAP = new Map(ENEMIES.map((e) => [e.id, e]));

  G.UNITS = Object.freeze({
    HEROES,
    ENEMIES,
    SYNERGIES,
    HERO_MAP,
    ENEMY_MAP
  });
})(window.SLOPPERS);
