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
      gender: 'male',
      spriteKey: 'hero_cedric',
      cutInColor: '#b83228',
      cutInAccent: '#ffbf59',
      baseStats: { hp: 310, atk: 18, matk: 10, def: 21, mdef: 17, spd: 14 },
      tendency:  { hp: 4, atk: 2, matk: -3, def: 5, mdef: 2, spd: 0 }, // sum = +10
      elemRes:   { fire: 25, water: -15, wind: 15, light: 0, dark: 0, none: 5 },
      statusRes: { burn: 50, stun: 20, bleed: 15 },
      intro: '古き竜の血脈を受け継ぐ王国の前衛騎士。紅いマントと竜角の肩当てを纏い、炎紋の大盾で仲間を庇いながら幅広の大剣で敵陣を切り拓く。無骨だが仲間想い。',
      abilities: [
        {
          id: 'ab_cedric_1', name: '竜血の堅盾', tag: '開幕・耐久',
          desc: '戦闘開始時に自身へ障壁(物防×120%)を張り、HP50%以下の時は被ダメージを18%軽減する。'
        },
        {
          id: 'ab_cedric_2', name: '紅蓮の守護陣', tag: '連携',
          desc: '自身が挑発状態のあいだ、味方全体の物防+12%、自身の火傷付与率+15%。'
        }
      ],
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
      gender: 'female',
      spriteKey: 'hero_shizuku',
      cutInColor: '#1b5a96',
      cutInAccent: '#80e5ff',
      baseStats: { hp: 235, atk: 20, matk: 14, def: 13, mdef: 15, spd: 20 },
      tendency:  { hp: 0, atk: 4, matk: -1, def: -1, mdef: 2, spd: 6 }, // sum = +10
      elemRes:   { fire: 15, water: 25, wind: -15, light: 5, dark: 0, none: 0 },
      statusRes: { freeze: 50, blind: 25, delay: 15 },
      intro: '霧深い山の古社を守る白銀の狐耳弓士。氷晶を宿した長和弓から放たれる矢は、敵の足元ごと凍てつかせ、的確な急所射撃で戦況を静かに支配する。',
      abilities: [
        {
          id: 'ab_shizuku_1', name: '氷狐の慧眼', tag: '常時・特効',
          passive: { critAdd: 0.12 },
          desc: '会心率+12%。状態異常を受けている敵への与ダメージ+18%。'
        },
        {
          id: 'ab_shizuku_2', name: '静寂の先矢', tag: '開幕',
          desc: '各WAVE開始時、自身に速度UP(+15%/2行動)を付与する。'
        }
      ],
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
      gender: 'female',
      spriteKey: 'hero_haruka',
      cutInColor: '#1f7a4c',
      cutInAccent: '#9cf5b8',
      baseStats: { hp: 260, atk: 11, matk: 19, def: 15, mdef: 21, spd: 18 },
      tendency:  { hp: 2, atk: -3, matk: 4, def: 0, mdef: 4, spd: 3 }, // sum = +10
      elemRes:   { fire: -15, water: 15, wind: 25, light: 10, dark: 0, none: 0 },
      statusRes: { silence: 45, poison: 30, burn: 20 },
      intro: '放課後の帰り道で風の精霊と出会い、異界を渡る力を授かった学生。通学鞄と風鈴の杖を携え、傷ついた仲間を癒やし状態異常を清める一行の要。',
      abilities: [
        {
          id: 'ab_haruka_1', name: '風精霊の加護', tag: '常時・癒し',
          passive: { healMultAdd: 0.18 },
          desc: '自身の回復効果+18%。毎行動開始時、最もHP比率の低い味方を回復(魔攻×45%)。'
        },
        {
          id: 'ab_haruka_2', name: '清らかな追い風', tag: '解除連携',
          desc: '自身の技で状態異常を解除した味方の行動ゲージを+15%加速する。'
        }
      ],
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
      gender: 'female',
      spriteKey: 'hero_aria',
      cutInColor: '#a87b1e',
      cutInAccent: '#fff099',
      baseStats: { hp: 265, atk: 22, matk: 11, def: 17, mdef: 16, spd: 17 },
      tendency:  { hp: 2, atk: 6, matk: -3, def: 2, mdef: 1, spd: 2 }, // sum = +10
      elemRes:   { fire: 0, water: 0, wind: 0, light: 25, dark: -15, none: 10 },
      statusRes: { stun: 40, freeze: 20, silence: 20 },
      intro: '神代の技で鍛えられた白銀の機械馬を駆る槍騎兵。天を突く白銀長槍の一撃は重装甲すら貫き、強敵の体勢を正面から打ち砕く単体突破の切り札。',
      abilities: [
        {
          id: 'ab_aria_1', name: '神機の突貫', tag: '常時・体勢',
          passive: { breakMultAdd: 0.22, breakBonusAdd: 0.20 },
          desc: 'BREAK削り+22%。BREAK中の敵に対する与ダメージ+20%。'
        },
        {
          id: 'ab_aria_2', name: '白銀の穿槍', tag: '単体特効',
          desc: '敵単体を対象とする技で攻撃する時、与ダメージ+15%。'
        }
      ],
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
      gender: 'female',
      spriteKey: 'hero_claris',
      cutInColor: '#5c227a',
      cutInAccent: '#f282c8',
      baseStats: { hp: 225, atk: 10, matk: 23, def: 12, mdef: 19, spd: 16 },
      tendency:  { hp: -1, atk: -3, matk: 7, def: -1, mdef: 5, spd: 3 }, // sum = +10
      elemRes:   { fire: 0, water: 0, wind: 0, light: -15, dark: 25, none: 10 },
      statusRes: { poison: 45, blind: 30, bleed: 20 },
      intro: '洋風のレース衣と深紅の魔導洋傘を嗜む夜族の魔導師。優雅に傘を翻すだけで敵陣全体に魔方陣を展開し、猛毒と沈黙の呪詛で群れを一掃する。',
      abilities: [
        {
          id: 'ab_claris_1', name: '夜族の魔導傘', tag: '常時・全体',
          passive: { statusChanceAdd: 0.15 },
          desc: '状態異常付与率+15%。敵全体を対象とする技の与ダメージ+14%。'
        },
        {
          id: 'ab_claris_2', name: '深淵の呪韻', tag: '異常特効',
          desc: '猛毒または沈黙状態の敵を攻撃する時、与ダメージ+16%。'
        }
      ],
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
      gender: 'male',
      spriteKey: 'hero_ren',
      cutInColor: '#9c601c',
      cutInAccent: '#ffd966',
      baseStats: { hp: 255, atk: 19, matk: 12, def: 16, mdef: 14, spd: 22 },
      tendency:  { hp: 1, atk: 3, matk: -2, def: 1, mdef: 0, spd: 7 }, // sum = +10
      elemRes:   { fire: 5, water: 5, wind: 5, light: 5, dark: 5, none: 20 },
      statusRes: { delay: 50, stun: 25, blind: 20 },
      intro: '自ら組み上げた鉄馬バイクを駆る義腕の整備士。無属性ゆえにどの異界でも不利を受けず、圧倒的な機動力と多段連撃で敵のBREAKゲージを瞬く間に粉砕する。',
      abilities: [
        {
          id: 'ab_ren_1', name: '過給ターボ機構', tag: '常時・連撃',
          passive: { spdPct: 0.10 },
          desc: '自身の速度+10%。2回以上の多段攻撃時、BREAK削り+18%。'
        },
        {
          id: 'ab_ren_2', name: '義腕オーバーブースト', tag: '体勢崩壊',
          desc: '敵をBREAKさせた時、自身の行動ゲージ+35%＆物攻UP(+15%/2行動)。'
        }
      ],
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
    },
    {
      id: 'kagura',
      name: 'カグラ',
      kana: 'かぐら',
      title: '紅蓮の疾走刃',
      element: 'fire',
      races: ['human', 'dragon'],
      classId: 'assassin',
      gender: 'female',
      spriteKey: 'hero_kagura',
      cutInColor: '#9e241b',
      cutInAccent: '#ffb652',
      baseStats: { hp: 235, atk: 23, matk: 12, def: 13, mdef: 13, spd: 23 },
      tendency:  { hp: -1, atk: 6, matk: -2, def: 0, mdef: 0, spd: 7 }, // sum = +10
      elemRes:   { fire: 28, water: -15, wind: 15, light: 0, dark: 5, none: 0 },
      statusRes: { burn: 70, delay: 35, stun: 20 },
      intro: '紅蓮の流線形バイクで戦場を駆け抜ける双短剣の使い手。炎の尾を引きながら敵陣へ切り込み、火傷を負った標的に容赦ない追撃を叩き込む。',
      abilities: [
        {
          id: 'ab_kagura_1', name: '紅蓮過給', tag: '常時・会心',
          passive: { critAdd: 0.12, spdPct: 0.06 },
          desc: '自身の会心率+12%・速度+6%。'
        },
        {
          id: 'ab_kagura_2', name: '灼熱の追撃', tag: '火傷特効',
          desc: '火傷状態の敵へ与ダメージ+22%。会心発動時、自身の行動ゲージ+12%。'
        }
      ],
      skills: [
        {
          id: 'kagura_s1', tier: 1, name: '焔刃スライス', ct: 0, initCt: 0,
          dmgType: 'phys', scope: 'single', maxTargets: 1, hits: 2, mult: 0.65,
          breakPower: 16, vfxKey: 'vfx_elem_fire',
          effects: [{ type: 'status', id: 'burn', chance: 0.35, turns: 2 }],
          desc: '敵単体に物理65%×2回の炎ダメージ。35%で火傷(2行動)を付与。'
        },
        {
          id: 'kagura_s2', tier: 2, name: 'ターボイグニッション', ct: 2, initCt: 1,
          dmgType: 'phys', scope: 'single', maxTargets: 1, hits: 1, mult: 1.65,
          breakPower: 20, vfxKey: 'vfx_elem_fire',
          effects: [
            { type: 'selfBuff', stat: 'atkUp', value: 0.22, turns: 2 },
            { type: 'selfBuff', stat: 'spdUp', value: 0.18, turns: 2 }
          ],
          desc: '敵単体に物理165%の炎ダメージ。自身に物攻UP(+22%)・速度UP(+18%)/2行動。'
        },
        {
          id: 'kagura_s3', tier: 3, name: '紅蓮閃光ドライブ', ct: 4, initCt: 2,
          dmgType: 'phys', scope: 'all', maxTargets: 5, hits: 4, mult: 0.80,
          breakPower: 32, vfxKey: 'vfx_ult_kagura',
          effects: [
            { type: 'status', id: 'burn', chance: 0.75, turns: 3 },
            { type: 'debuff', stat: 'defDown', value: 0.20, turns: 2 }
          ],
          desc: '敵全体に物理80%×4回の炎ダメージ。75%で火傷(3行動)＋物防DOWN(-20%/2行動)。'
        }
      ]
    },
    {
      id: 'minato',
      name: 'ミナト',
      kana: 'みなと',
      title: '蒼波の狙撃手',
      element: 'water',
      races: ['human', 'machine'],
      classId: 'archer',
      gender: 'male',
      spriteKey: 'hero_minato',
      cutInColor: '#185b8a',
      cutInAccent: '#7ee8ff',
      baseStats: { hp: 245, atk: 20, matk: 16, def: 15, mdef: 16, spd: 20 },
      tendency:  { hp: 1, atk: 4, matk: 2, def: 0, mdef: 1, spd: 2 }, // sum = +10
      elemRes:   { fire: 15, water: 28, wind: -15, light: 5, dark: 0, none: 0 },
      statusRes: { freeze: 65, blind: 40, delay: 25 },
      intro: '後部に高圧水槽を積んだ軽快な蒼いスクーターで戦場を巡る狙撃手。水圧ブラスターで敵の足並みを乱し、体勢を崩した瞬間に一斉掃射を浴びせる。',
      abilities: [
        {
          id: 'ab_minato_1', name: '加圧タンク機構', tag: '常時・体勢削り',
          passive: { atkPct: 0.08, breakMultAdd: 0.16 },
          desc: '自身の物攻+8%・BREAK削り+16%。'
        },
        {
          id: 'ab_minato_2', name: '水圧ロックオン', tag: '弱体特効',
          desc: '能力DOWN状態の敵へ与ダメージ+18%。速度DOWN付与時に追加でBREAKを10削る。'
        }
      ],
      skills: [
        {
          id: 'minato_s1', tier: 1, name: 'ハイドロショット', ct: 0, initCt: 0,
          dmgType: 'phys', scope: 'single', maxTargets: 1, hits: 1, mult: 1.15,
          breakPower: 16, vfxKey: 'vfx_elem_water',
          effects: [{ type: 'debuff', stat: 'spdDown', value: 0.15, turns: 2 }],
          desc: '敵単体に物理115%の水ダメージ。速度DOWN(-15%/2行動)を付与。'
        },
        {
          id: 'minato_s2', tier: 2, name: '高圧スプラッシュ', ct: 2, initCt: 1,
          dmgType: 'phys', scope: 'area', maxTargets: 2, hits: 2, mult: 0.72,
          breakPower: 22, vfxKey: 'vfx_elem_water',
          effects: [
            { type: 'status', id: 'freeze', chance: 0.55, turns: 1 },
            { type: 'debuff', stat: 'defDown', value: 0.15, turns: 2 }
          ],
          desc: '敵範囲(最大2体)に物理72%×2回の水ダメージ。55%で凍結(1行動)＋物防DOWN(-15%/2行動)。'
        },
        {
          id: 'minato_s3', tier: 3, name: '激流キャノン斉射', ct: 4, initCt: 2,
          dmgType: 'phys', scope: 'all', maxTargets: 5, hits: 3, mult: 0.96,
          breakPower: 36, vfxKey: 'vfx_ult_minato',
          effects: [
            { type: 'debuff', stat: 'spdDown', value: 0.22, turns: 2 },
            { type: 'status', id: 'freeze', chance: 0.50, turns: 1 }
          ],
          desc: '敵全体に物理96%×3回の水ダメージ＋大BREAK削り。速度DOWN(-22%/2行動)＋50%で凍結。'
        }
      ]
    },
    {
      id: 'sora',
      name: 'ソラ',
      kana: 'そら',
      title: '疾風の空輪技師',
      element: 'wind',
      races: ['fairy', 'machine'],
      classId: 'mechanic',
      gender: 'female',
      spriteKey: 'hero_sora',
      cutInColor: '#1d7552',
      cutInAccent: '#8cf7c2',
      baseStats: { hp: 240, atk: 19, matk: 15, def: 15, mdef: 15, spd: 24 },
      tendency:  { hp: 0, atk: 4, matk: 0, def: 0, mdef: 0, spd: 6 }, // sum = +10
      elemRes:   { fire: -15, water: 15, wind: 28, light: 5, dark: 0, none: 5 },
      statusRes: { delay: 60, bleed: 40, stun: 25 },
      intro: '荒地を跳ね駆けるオフロードバイクと回転風刃を操る陽気な技師。妖精の風の加護を機関へ注ぎ込み、仲間全体の機動力を一気に引き上げる。',
      abilities: [
        {
          id: 'ab_sora_1', name: '空力タービン', tag: '常時・速度',
          passive: { spdPct: 0.12, critAdd: 0.08 },
          desc: '自身の速度+12%・会心率+8%。'
        },
        {
          id: 'ab_sora_2', name: '追い風整備', tag: 'WAVE開始',
          desc: '各WAVE開始時、味方全体に速度UP(+12%/2行動)を付与する。'
        }
      ],
      skills: [
        {
          id: 'sora_s1', tier: 1, name: 'ウィンドブレード', ct: 0, initCt: 0,
          dmgType: 'phys', scope: 'single', maxTargets: 1, hits: 2, mult: 0.62,
          breakPower: 18, vfxKey: 'vfx_elem_wind',
          effects: [{ type: 'status', id: 'bleed', chance: 0.35, turns: 2 }],
          desc: '敵単体に物理62%×2回の風ダメージ。35%で裂傷(2行動)を付与。'
        },
        {
          id: 'sora_s2', tier: 2, name: 'エアロブースト', ct: 3, initCt: 1,
          dmgType: 'support', scope: 'allyAll', maxTargets: 4, hits: 1, mult: 0,
          breakPower: 0, vfxKey: 'vfx_elem_wind',
          effects: [
            { type: 'allyBuff', stat: 'spdUp', value: 0.20, turns: 2 },
            { type: 'allyBuff', stat: 'atkUp', value: 0.15, turns: 2 }
          ],
          desc: '味方全体に速度UP(+20%)・物攻UP(+15%)/2行動を付与。'
        },
        {
          id: 'sora_s3', tier: 3, name: '翠嵐サイクロン走破', ct: 4, initCt: 2,
          dmgType: 'phys', scope: 'all', maxTargets: 5, hits: 3, mult: 0.92,
          breakPower: 38, vfxKey: 'vfx_ult_sora',
          effects: [
            { type: 'status', id: 'delay', chance: 0.70, turns: 1 },
            { type: 'status', id: 'bleed', chance: 0.60, turns: 2 }
          ],
          desc: '敵全体に物理92%×3回の風ダメージ＋超大BREAK削り。70%で遅延＋60%で裂傷(2行動)。'
        }
      ]
    },
    {
      id: 'lucian',
      name: 'ルシアン',
      kana: 'るしあん',
      title: '白銀の光輪騎士',
      element: 'light',
      races: ['god', 'human'],
      classId: 'knight',
      gender: 'male',
      spriteKey: 'hero_lucian',
      cutInColor: '#9c7b1e',
      cutInAccent: '#fff2a6',
      baseStats: { hp: 280, atk: 20, matk: 15, def: 21, mdef: 19, spd: 18 },
      tendency:  { hp: 3, atk: 3, matk: 0, def: 3, mdef: 1, spd: 0 }, // sum = +10
      elemRes:   { fire: 5, water: 5, wind: 5, light: 30, dark: -15, none: 5 },
      statusRes: { blind: 65, stun: 40, silence: 30 },
      intro: '黄金の翼尾を備えた白銀のカフェレーサーに跨がる聖騎士。戦闘開始と同時に光の障壁で仲間を守り、体勢を崩した邪悪へ聖剣の断罪を振るう。',
      abilities: [
        {
          id: 'ab_lucian_1', name: '聖光フレーム', tag: '常時・開幕障壁',
          passive: { defPct: 0.10, mdefPct: 0.10 },
          desc: '自身の物防・魔防+10%。戦闘開始時、味方全体へ魔防×70%の障壁を展開する。'
        },
        {
          id: 'ab_lucian_2', name: '断罪の聖輪', tag: 'BREAK特効',
          desc: 'BREAK中の敵へ与ダメージ+25%。'
        }
      ],
      skills: [
        {
          id: 'lucian_s1', tier: 1, name: 'シャインランス', ct: 0, initCt: 0,
          dmgType: 'phys', scope: 'single', maxTargets: 1, hits: 1, mult: 1.16,
          breakPower: 18, vfxKey: 'vfx_elem_light',
          effects: [{ type: 'status', id: 'blind', chance: 0.30, turns: 2 }],
          desc: '敵単体に物理116%の光ダメージ。30%で暗闇(2行動)を付与。'
        },
        {
          id: 'lucian_s2', tier: 2, name: 'オーラシールド', ct: 3, initCt: 1,
          dmgType: 'support', scope: 'allyAll', maxTargets: 4, hits: 1, mult: 0,
          breakPower: 0, vfxKey: 'vfx_elem_light',
          effects: [
            { type: 'barrier', scale: 'def', mult: 0.90 },
            { type: 'allyBuff', stat: 'defUp', value: 0.20, turns: 2 }
          ],
          desc: '味方全体に物防依存の障壁＋物防UP(+20%/2行動)を付与。'
        },
        {
          id: 'lucian_s3', tier: 3, name: '聖光翼クロスカット', ct: 4, initCt: 2,
          dmgType: 'phys', scope: 'all', maxTargets: 5, hits: 2, mult: 1.38,
          breakPower: 34, vfxKey: 'vfx_ult_lucian',
          effects: [
            { type: 'status', id: 'blind', chance: 0.75, turns: 2 },
            { type: 'debuff', stat: 'defDown', value: 0.18, turns: 2 }
          ],
          desc: '敵全体に物理138%×2回の光ダメージ。75%で暗闇(2行動)＋物防DOWN(-18%/2行動)。'
        }
      ]
    },
    {
      id: 'crow',
      name: 'クロウ',
      kana: 'くろう',
      title: '冥轟の黒鉄覇者',
      element: 'dark',
      races: ['monster', 'machine'],
      classId: 'warrior',
      gender: 'male',
      spriteKey: 'hero_crow',
      cutInColor: '#4a1f6e',
      cutInAccent: '#d499ff',
      baseStats: { hp: 270, atk: 24, matk: 11, def: 18, mdef: 13, spd: 17 },
      tendency:  { hp: 3, atk: 7, matk: -3, def: 2, mdef: -1, spd: 2 }, // sum = +10
      elemRes:   { fire: 5, water: 0, wind: 0, light: -15, dark: 30, none: 5 },
      statusRes: { stun: 55, poison: 50, silence: 30 },
      intro: '地響きを鳴らす黒鉄チョッパーを駆り、重厚な戦槌を軽々と振り回す豪傑。傷つくほど闘志を燃やし、敵を打ち砕くたびに戦場の覇気を己の糧とする。',
      abilities: [
        {
          id: 'ab_crow_1', name: '重爆エンジン', tag: '常時・破壊',
          passive: { atkPct: 0.12, breakMultAdd: 0.15 },
          desc: '自身の物攻+12%・BREAK削り+15%。'
        },
        {
          id: 'ab_crow_2', name: '冥鉄の反骨', tag: '逆境・撃破回復',
          desc: '自身のHP60%以下で物理与ダメージ+24%。敵を撃破した時、自身のHPを12%回復。'
        }
      ],
      skills: [
        {
          id: 'crow_s1', tier: 1, name: 'クラッシュハンマー', ct: 0, initCt: 0,
          dmgType: 'phys', scope: 'single', maxTargets: 1, hits: 1, mult: 1.24,
          breakPower: 20, vfxKey: 'vfx_elem_dark',
          effects: [{ type: 'debuff', stat: 'defDown', value: 0.15, turns: 2 }],
          desc: '敵単体に物理124%の闇ダメージ。物防DOWN(-15%/2行動)を付与。'
        },
        {
          id: 'crow_s2', tier: 2, name: 'デスアクセル', ct: 3, initCt: 1,
          dmgType: 'phys', scope: 'single', maxTargets: 1, hits: 1, mult: 1.90,
          breakPower: 30, defIgnore: 0.20, vfxKey: 'vfx_elem_dark',
          effects: [{ type: 'status', id: 'stun', chance: 0.45, turns: 1 }],
          desc: '敵単体に防御20%無視の物理190%闇ダメージ＋大BREAK削り。45%で気絶(1行動)。'
        },
        {
          id: 'crow_s3', tier: 3, name: '冥界轟鉄スマッシュ', ct: 4, initCt: 2,
          dmgType: 'phys', scope: 'all', maxTargets: 5, hits: 2, mult: 1.48,
          breakPower: 40, vfxKey: 'vfx_ult_crow',
          effects: [
            { type: 'debuff', stat: 'defDown', value: 0.25, turns: 2 },
            { type: 'status', id: 'stun', chance: 0.50, turns: 1 }
          ],
          desc: '敵全体に物理148%×2回の闇ダメージ＋超大BREAK削り。物防DOWN(-25%/2行動)＋50%で気絶。'
        }
      ]
    },
    {
      id: 'baldo',
      name: 'バルド',
      kana: 'ばるど',
      title: '赤鎧の重装騎将',
      element: 'fire',
      races: ['human', 'beast'],
      classId: 'knight',
      gender: 'male',
      spriteKey: 'hero_baldo',
      cutInColor: '#8a2118',
      cutInAccent: '#ffbe66',
      baseStats: { hp: 305, atk: 20, matk: 10, def: 23, mdef: 15, spd: 15 },
      tendency:  { hp: 5, atk: 3, matk: -3, def: 5, mdef: 1, spd: -1 }, // sum = +10
      elemRes:   { fire: 28, water: -15, wind: 15, light: 0, dark: 0, none: 5 },
      statusRes: { stun: 60, burn: 60, bleed: 35 },
      intro: '緋色の馬衣を纏う重装甲の黒軍馬と共に最前線へ立つ老練の騎将。大盾で敵の猛攻を一身に受け止めつつ、味方の士気を高めて紅蓮の突撃を先導する。',
      abilities: [
        {
          id: 'ab_baldo_1', name: '鉄騎の重装甲', tag: '常時・堅守',
          passive: { hpPct: 0.10, dmgTakenMult: 0.90 },
          desc: '自身のHP+10%・被ダメージ-10%。'
        },
        {
          id: 'ab_baldo_2', name: '紅蓮の突撃陣', tag: '挑発連動',
          desc: '自身の挑発中、自身の与ダメージ+20%＆味方全体の物攻+10%。'
        }
      ],
      skills: [
        {
          id: 'baldo_s1', tier: 1, name: '焔騎の一閃', ct: 0, initCt: 0,
          dmgType: 'phys', scope: 'single', maxTargets: 1, hits: 1, mult: 1.18,
          breakPower: 16, vfxKey: 'vfx_elem_fire',
          effects: [{ type: 'status', id: 'burn', chance: 0.35, turns: 2 }],
          desc: '敵単体に物理118%の炎ダメージ。35%で火傷(2行動)を付与。'
        },
        {
          id: 'baldo_s2', tier: 2, name: '重装ランパート', ct: 3, initCt: 0,
          dmgType: 'support', scope: 'self', maxTargets: 1, hits: 1, mult: 0,
          breakPower: 0, vfxKey: 'vfx_elem_fire',
          effects: [
            { type: 'selfBuff', stat: 'taunt', value: 1, turns: 2 },
            { type: 'barrier', scale: 'def', mult: 1.25 },
            { type: 'selfBuff', stat: 'defUp', value: 0.28, turns: 2 }
          ],
          desc: '自身に挑発(2行動)・物防依存障壁・物防UP(+28%/2行動)を付与。'
        },
        {
          id: 'baldo_s3', tier: 3, name: '紅蓮重騎突貫', ct: 4, initCt: 2,
          dmgType: 'phys', scope: 'area', maxTargets: 3, hits: 2, mult: 1.42,
          breakPower: 34, vfxKey: 'vfx_ult_baldo',
          effects: [
            { type: 'status', id: 'burn', chance: 0.80, turns: 3 },
            { type: 'debuff', stat: 'atkDown', value: 0.20, turns: 2 }
          ],
          desc: '敵範囲(最大3体)に物理142%×2回の炎ダメージ。80%で火傷(3行動)＋物攻DOWN(-20%/2行動)。'
        }
      ]
    },
    {
      id: 'serina',
      name: 'セリナ',
      kana: 'せりな',
      title: '蒼泉の慈愛騎姫',
      element: 'water',
      races: ['fairy', 'god'],
      classId: 'priest',
      gender: 'female',
      spriteKey: 'hero_serina',
      cutInColor: '#1b6985',
      cutInAccent: '#8cf0ff',
      baseStats: { hp: 255, atk: 11, matk: 21, def: 14, mdef: 23, spd: 19 },
      tendency:  { hp: 2, atk: -3, matk: 4, def: 0, mdef: 5, spd: 2 }, // sum = +10
      elemRes:   { fire: 15, water: 30, wind: -15, light: 10, dark: 0, none: 0 },
      statusRes: { freeze: 70, silence: 60, burn: 40 },
      intro: '水泡のように澄んだ淡青の愛馬に寄り添う聖泉の祈り手。宝珠杖から湧き出る清らかな水輪で傷と穢れを癒やし、柔らかな守護の膜で仲間を包み込む。',
      abilities: [
        {
          id: 'ab_serina_1', name: '聖泉の祝福', tag: '常時・治癒',
          passive: { healMultAdd: 0.18, mdefPct: 0.10 },
          desc: '自身の回復量+18%・魔防+10%。'
        },
        {
          id: 'ab_serina_2', name: '蒼波の守護輪', tag: '回復連動',
          desc: '回復技を発動した時、味方全体へ自身の魔防×45%の障壁を付与する。'
        }
      ],
      skills: [
        {
          id: 'serina_s1', tier: 1, name: 'アクアレイ', ct: 0, initCt: 0,
          dmgType: 'mag', scope: 'single', maxTargets: 1, hits: 1, mult: 1.10,
          breakPower: 12, vfxKey: 'vfx_elem_water',
          effects: [{ type: 'healLowest', scale: 'matk', mult: 0.75 }],
          desc: '敵単体に魔法110%の水ダメージ＋最も傷ついた味方1体を回復(魔攻×75%)。'
        },
        {
          id: 'serina_s2', tier: 2, name: '清泉の癒し', ct: 2, initCt: 1,
          dmgType: 'support', scope: 'allyAll', maxTargets: 4, hits: 1, mult: 0,
          breakPower: 0, vfxKey: 'vfx_elem_water',
          effects: [
            { type: 'heal', scale: 'matk', mult: 1.55 },
            { type: 'cleanse', count: 1 },
            { type: 'allyBuff', stat: 'mdefUp', value: 0.20, turns: 2 }
          ],
          desc: '味方全体のHPを回復＋状態異常を1つ解除＋魔防UP(+20%/2行動)。'
        },
        {
          id: 'serina_s3', tier: 3, name: '蒼天聖泉の祈り', ct: 4, initCt: 2,
          dmgType: 'support', scope: 'allyAll', maxTargets: 4, hits: 1, mult: 0,
          breakPower: 0, vfxKey: 'vfx_ult_serina',
          effects: [
            { type: 'heal', scale: 'matk', mult: 2.35 },
            { type: 'cleanse', count: 2 },
            { type: 'barrier', scale: 'mdef', mult: 0.85 }
          ],
          desc: '味方全体のHPを大回復＋状態異常を2つ解除＋魔防依存の強固な障壁を付与。'
        }
      ]
    },
    {
      id: 'felis',
      name: 'フェリス',
      kana: 'ふぇりす',
      title: '草原の疾風騎射手',
      element: 'wind',
      races: ['beast', 'human'],
      classId: 'archer',
      gender: 'female',
      spriteKey: 'hero_felis',
      cutInColor: '#266e3a',
      cutInAccent: '#a8f78c',
      baseStats: { hp: 235, atk: 22, matk: 12, def: 13, mdef: 14, spd: 24 },
      tendency:  { hp: 0, atk: 5, matk: -2, def: 0, mdef: 0, spd: 7 }, // sum = +10
      elemRes:   { fire: -15, water: 15, wind: 28, light: 0, dark: 0, none: 5 },
      statusRes: { delay: 55, blind: 55, bleed: 30 },
      intro: '飾り気のない栗毛の駿馬と息を合わせ、疾走しながら矢を放つ草原の騎射手。風のように素早い身のこなしで敵を上回り、流星のごとき矢雨を降らせる。',
      abilities: [
        {
          id: 'ab_felis_1', name: '駿馬の騎射術', tag: '常時・連射',
          passive: { spdPct: 0.10, critAdd: 0.10 },
          desc: '自身の速度+10%・会心率+10%。'
        },
        {
          id: 'ab_felis_2', name: '疾風追矢', tag: '高速特効',
          desc: '対象より自身の速度が高い時、与ダメージ+20%。'
        }
      ],
      skills: [
        {
          id: 'felis_s1', tier: 1, name: 'ギャロップアロー', ct: 0, initCt: 0,
          dmgType: 'phys', scope: 'single', maxTargets: 1, hits: 2, mult: 0.64,
          breakPower: 16, vfxKey: 'vfx_elem_wind',
          effects: [{ type: 'status', id: 'bleed', chance: 0.35, turns: 2 }],
          desc: '敵単体に物理64%×2回の風ダメージ。35%で裂傷(2行動)を付与。'
        },
        {
          id: 'felis_s2', tier: 2, name: '旋風連射', ct: 2, initCt: 1,
          dmgType: 'phys', scope: 'area', maxTargets: 2, hits: 3, mult: 0.56,
          breakPower: 24, vfxKey: 'vfx_elem_wind',
          effects: [{ type: 'status', id: 'bleed', chance: 0.45, turns: 2 }],
          desc: '敵範囲(最大2体)に物理56%×3回の風ダメージ。45%で裂傷(2行動)を付与。'
        },
        {
          id: 'felis_s3', tier: 3, name: '翠風流星雨', ct: 4, initCt: 2,
          dmgType: 'phys', scope: 'all', maxTargets: 5, hits: 5, mult: 0.66,
          breakPower: 34, vfxKey: 'vfx_ult_felis',
          effects: [
            { type: 'status', id: 'bleed', chance: 0.70, turns: 3 },
            { type: 'debuff', stat: 'spdDown', value: 0.18, turns: 2 }
          ],
          desc: '敵全体に物理66%×5回の風ダメージ。70%で裂傷(3行動)＋速度DOWN(-18%/2行動)。'
        }
      ]
    },
    {
      id: 'nox',
      name: 'ノクス',
      kana: 'のくす',
      title: '黒炎の夜駆騎刃',
      element: 'dark',
      races: ['monster', 'dragon'],
      classId: 'assassin',
      gender: 'male',
      spriteKey: 'hero_nox',
      cutInColor: '#421763',
      cutInAccent: '#e08cff',
      baseStats: { hp: 245, atk: 23, matk: 16, def: 14, mdef: 15, spd: 22 },
      tendency:  { hp: 0, atk: 5, matk: 1, def: -1, mdef: 0, spd: 5 }, // sum = +10
      elemRes:   { fire: 10, water: 0, wind: 0, light: -15, dark: 30, none: 0 },
      statusRes: { poison: 55, blind: 45, silence: 40 },
      intro: '紫炎のたてがみをなびかせる黒曜の魔馬を駆る孤高の騎刃。双曲刀による鋭利な会心連撃で弱った獲物を確実に仕留め、夜の闇へと消える。',
      abilities: [
        {
          id: 'ab_nox_1', name: '夜馬の凶刃', tag: '常時・会心',
          passive: { critAdd: 0.14, critDmgAdd: 0.20 },
          desc: '自身の会心率+14%・会心ダメージ+20%。'
        },
        {
          id: 'ab_nox_2', name: '紫炎の刈り取り', tag: '瀕死特効',
          desc: 'HPが50%以下の敵へ与ダメージ+24%。'
        }
      ],
      skills: [
        {
          id: 'nox_s1', tier: 1, name: 'ナイトメアスラッシュ', ct: 0, initCt: 0,
          dmgType: 'phys', scope: 'single', maxTargets: 1, hits: 2, mult: 0.65,
          breakPower: 16, vfxKey: 'vfx_elem_dark',
          effects: [{ type: 'status', id: 'poison', chance: 0.35, turns: 2 }],
          desc: '敵単体に物理65%×2回の闇ダメージ。35%で猛毒(2行動)を付与。'
        },
        {
          id: 'nox_s2', tier: 2, name: '黒炎の双月', ct: 2, initCt: 1,
          dmgType: 'phys', scope: 'single', maxTargets: 1, hits: 2, mult: 0.96,
          breakPower: 22, defIgnore: 0.20, vfxKey: 'vfx_elem_dark',
          effects: [{ type: 'status', id: 'blind', chance: 0.50, turns: 2 }],
          desc: '敵単体に防御20%無視の物理96%×2回の闇ダメージ。50%で暗闇(2行動)。'
        },
        {
          id: 'nox_s3', tier: 3, name: '紫炎冥騎連斬', ct: 4, initCt: 2,
          dmgType: 'phys', scope: 'single', maxTargets: 1, hits: 4, mult: 0.88,
          breakPower: 34, defIgnore: 0.25, vfxKey: 'vfx_ult_nox',
          effects: [
            { type: 'status', id: 'poison', chance: 0.80, turns: 3 },
            { type: 'debuff', stat: 'defDown', value: 0.22, turns: 2 }
          ],
          desc: '敵単体に防御25%無視の物理88%×4回の闇ダメージ。80%で猛毒(3行動)＋物防DOWN(-22%/2行動)。'
        }
      ]
    },
    {
      id: 'garon',
      name: 'ガロン',
      kana: 'がろん',
      title: '旅商の重騎大剣士',
      element: 'none',
      races: ['human'],
      classId: 'warrior',
      gender: 'male',
      spriteKey: 'hero_garon',
      cutInColor: '#6e4e2a',
      cutInAccent: '#f5d89a',
      baseStats: { hp: 290, atk: 23, matk: 10, def: 20, mdef: 15, spd: 16 },
      tendency:  { hp: 4, atk: 5, matk: -3, def: 3, mdef: 1, spd: 0 }, // sum = +10
      elemRes:   { fire: 8, water: 8, wind: 8, light: 8, dark: 8, none: 22 },
      statusRes: { stun: 45, delay: 45, bleed: 35 },
      intro: 'ランタンと旅荷を積んだぶち毛の大型挽馬に跨がり、街道を守り続ける大剣の用心棒。属性に左右されない確かな剛剣と不屈の体力で長旅を支える。',
      abilities: [
        {
          id: 'ab_garon_1', name: '街道の豪腕', tag: '常時・剛力',
          passive: { atkPct: 0.10, hpPct: 0.08 },
          desc: '自身の物攻+10%・HP+8%。'
        },
        {
          id: 'ab_garon_2', name: '隊商の灯火', tag: '毎行動',
          desc: '自身の行動開始時、最大HPの6%分を回復し、自身の弱体デバフを1つ解除する。'
        }
      ],
      skills: [
        {
          id: 'garon_s1', tier: 1, name: '重鉄薙ぎ', ct: 0, initCt: 0,
          dmgType: 'phys', scope: 'single', maxTargets: 1, hits: 1, mult: 1.24,
          breakPower: 18, vfxKey: 'vfx_elem_none',
          effects: [],
          desc: '敵単体に物理124%の無ダメージ＋BREAK削り中。'
        },
        {
          id: 'garon_s2', tier: 2, name: '挽馬ブレイクチャージ', ct: 2, initCt: 1,
          dmgType: 'phys', scope: 'area', maxTargets: 2, hits: 1, mult: 1.38,
          breakPower: 28, vfxKey: 'vfx_elem_none',
          effects: [{ type: 'debuff', stat: 'atkDown', value: 0.18, turns: 2 }],
          desc: '敵範囲(最大2体)に物理138%の無ダメージ＋大BREAK削り。物攻DOWN(-18%/2行動)。'
        },
        {
          id: 'garon_s3', tier: 3, name: '街道覇断・大車輪', ct: 4, initCt: 2,
          dmgType: 'phys', scope: 'all', maxTargets: 5, hits: 2, mult: 1.44,
          breakPower: 38, vfxKey: 'vfx_ult_garon',
          effects: [
            { type: 'selfBuff', stat: 'atkUp', value: 0.22, turns: 2 },
            { type: 'status', id: 'delay', chance: 0.65, turns: 1 }
          ],
          desc: '敵全体に物理144%×2回の無ダメージ＋超大BREAK削り。自身に物攻UP(+22%/2行動)＋65%で遅延。'
        }
      ]
    },
    {
      id: 'borg',
      name: 'ボルグ',
      kana: 'ぼるぐ',
      title: '砕岩の巨斧戦士',
      element: 'none',
      races: ['beast', 'human'],
      classId: 'warrior',
      gender: 'male',
      spriteKey: 'hero_borg',
      cutInColor: '#7a3f1d',
      cutInAccent: '#ffd280',
      baseStats: { hp: 295, atk: 26, matk: 9, def: 19, mdef: 12, spd: 15 },
      tendency:  { hp: 4, atk: 8, matk: -4, def: 3, mdef: -1, spd: 0 }, // sum = +10
      elemRes:   { fire: 8, water: 8, wind: 8, light: 5, dark: 5, none: 24 },
      statusRes: { stun: 55, freeze: 45, bleed: 40 },
      intro: '白銀の狼毛皮を肩に纏い、身の丈ほどもある巨斧を叩き下ろす豪腕の戦士。細工も属性も頼らず、純粋な一撃の重みであらゆる装甲と体勢を粉砕する。',
      abilities: [
        {
          id: 'ab_borg_1', name: '怪力無双', tag: '常時・重撃',
          passive: { atkPct: 0.14, physDmgAdd: 0.10 },
          desc: '自身の物攻+14%・物理与ダメージ+10%。'
        },
        {
          id: 'ab_borg_2', name: '粉砕の一撃', tag: '単体破壊',
          desc: '単体攻撃時、BREAK削り+25%＆対象の防御を12%無視する。'
        }
      ],
      skills: [
        {
          id: 'borg_s1', tier: 1, name: '剛斧カチ割り', ct: 0, initCt: 0,
          dmgType: 'phys', scope: 'single', maxTargets: 1, hits: 1, mult: 1.28,
          breakPower: 22, vfxKey: 'vfx_elem_none',
          effects: [{ type: 'debuff', stat: 'defDown', value: 0.18, turns: 2 }],
          desc: '敵単体に物理128%の無ダメージ＋BREAK削り中。物防DOWN(-18%/2行動)。'
        },
        {
          id: 'borg_s2', tier: 2, name: '裂岩フルスイング', ct: 3, initCt: 1,
          dmgType: 'phys', scope: 'single', maxTargets: 1, hits: 1, mult: 2.05,
          breakPower: 34, defIgnore: 0.25, vfxKey: 'vfx_elem_none',
          effects: [{ type: 'status', id: 'stun', chance: 0.45, turns: 1 }],
          desc: '敵単体に防御25%無視の物理205%無ダメージ＋大BREAK削り。45%で気絶(1行動)。'
        },
        {
          id: 'borg_s3', tier: 3, name: '大地両断・豪斧撃', ct: 4, initCt: 2,
          dmgType: 'phys', scope: 'single', maxTargets: 1, hits: 2, mult: 1.85,
          breakPower: 46, defIgnore: 0.30, vfxKey: 'vfx_ult_borg',
          effects: [{ type: 'debuff', stat: 'defDown', value: 0.28, turns: 2 }],
          desc: '敵単体に防御30%無視の物理185%×2回の無ダメージ＋極大BREAK削り。物防DOWN(-28%/2行動)。'
        }
      ]
    },
    {
      id: 'lilith',
      name: 'リリス',
      kana: 'りりす',
      title: '宵月の死鎌魔女',
      element: 'dark',
      races: ['monster', 'fairy'],
      classId: 'wizard',
      gender: 'female',
      spriteKey: 'hero_lilith',
      cutInColor: '#4a1554',
      cutInAccent: '#f299ff',
      baseStats: { hp: 225, atk: 12, matk: 25, def: 12, mdef: 21, spd: 20 },
      tendency:  { hp: -1, atk: -2, matk: 7, def: -1, mdef: 4, spd: 3 }, // sum = +10
      elemRes:   { fire: 0, water: 5, wind: 5, light: -15, dark: 32, none: 0 },
      statusRes: { poison: 65, silence: 55, bleed: 45 },
      intro: '尖りフードの奥から蒼紫の瞳を覗かせ、三日月形の大鎌を振るう魔術師。裂傷と猛毒を撒き散らしながら敵の生気を刈り取り、自らの魔力へと還元する。',
      abilities: [
        {
          id: 'ab_lilith_1', name: '宵月の魔鎌', tag: '常時・魔力',
          passive: { matkPct: 0.12, statusChanceAdd: 0.12 },
          desc: '自身の魔攻+12%・状態異常付与率+12%。'
        },
        {
          id: 'ab_lilith_2', name: '魂刈りの残響', tag: '異常吸収',
          desc: '状態異常中の敵を攻撃した時、与ダメージの12%分、自身のHPを回復する。'
        }
      ],
      skills: [
        {
          id: 'lilith_s1', tier: 1, name: 'リーパーサイズ', ct: 0, initCt: 0,
          dmgType: 'mag', scope: 'single', maxTargets: 1, hits: 1, mult: 1.22,
          breakPower: 14, vfxKey: 'vfx_elem_dark',
          effects: [{ type: 'status', id: 'bleed', chance: 0.40, turns: 2 }],
          desc: '敵単体に魔法122%の闇ダメージ。40%で裂傷(2行動)を付与。'
        },
        {
          id: 'lilith_s2', tier: 2, name: '月蝕の鎌閃', ct: 2, initCt: 1,
          dmgType: 'mag', scope: 'area', maxTargets: 2, hits: 2, mult: 0.78,
          breakPower: 20, vfxKey: 'vfx_elem_dark',
          effects: [
            { type: 'status', id: 'silence', chance: 0.55, turns: 2 },
            { type: 'debuff', stat: 'mdefDown', value: 0.18, turns: 2 }
          ],
          desc: '敵範囲(最大2体)に魔法78%×2回の闇ダメージ。55%で沈黙(2行動)＋魔防DOWN(-18%/2行動)。'
        },
        {
          id: 'lilith_s3', tier: 3, name: '紅月・冥界大鎌葬', ct: 4, initCt: 2,
          dmgType: 'mag', scope: 'all', maxTargets: 5, hits: 3, mult: 1.02,
          breakPower: 30, vfxKey: 'vfx_ult_lilith',
          effects: [
            { type: 'status', id: 'bleed', chance: 0.80, turns: 3 },
            { type: 'status', id: 'poison', chance: 0.70, turns: 3 }
          ],
          desc: '敵全体に魔法102%×3回の闇ダメージ。80%で裂傷(3行動)＋70%で猛毒(3行動)。'
        }
      ]
    },
    {
      id: 'varga',
      name: 'ヴァルガ',
      kana: 'ゔぁるが',
      title: '無銘の黒鉄重鎧',
      element: 'none',
      races: ['dragon', 'machine'],
      classId: 'knight',
      gender: 'unknown',
      spriteKey: 'hero_varga',
      cutInColor: '#5c1921',
      cutInAccent: '#f2c46b',
      baseStats: { hp: 315, atk: 21, matk: 12, def: 25, mdef: 21, spd: 14 },
      tendency:  { hp: 5, atk: 2, matk: -2, def: 5, mdef: 3, spd: -3 }, // sum = +10
      elemRes:   { fire: 14, water: 14, wind: 14, light: 14, dark: 14, none: 25 },
      statusRes: { stun: 65, poison: 65, bleed: 65, burn: 40 },
      intro: '真紅のマントと角付き重兜に身を包み、素顔も声も明かさない全身鎧の騎士。あらゆる攻撃を黒鉄の装甲で受け止め、衝撃を力へと変えて大剣を振るう。',
      abilities: [
        {
          id: 'ab_varga_1', name: '完全装甲殻', tag: '常時・不動',
          passive: { defPct: 0.15, mdefPct: 0.15, dmgTakenMult: 0.88 },
          desc: '自身の物防・魔防+15%、被ダメージ-12%。'
        },
        {
          id: 'ab_varga_2', name: '鉄壁の反響', tag: '被弾強化',
          desc: '攻撃を受けた時、自身に物攻UP(+15%/2行動)を付与し行動ゲージ+10%。'
        }
      ],
      skills: [
        {
          id: 'varga_s1', tier: 1, name: '黒鉄大剣撃', ct: 0, initCt: 0,
          dmgType: 'phys', scope: 'single', maxTargets: 1, hits: 1, mult: 1.20,
          breakPower: 18, vfxKey: 'vfx_elem_none',
          effects: [{ type: 'debuff', stat: 'atkDown', value: 0.15, turns: 2 }],
          desc: '敵単体に物理120%の無ダメージ。物攻DOWN(-15%/2行動)を付与。'
        },
        {
          id: 'varga_s2', tier: 2, name: 'アイアンフォートレス', ct: 3, initCt: 0,
          dmgType: 'support', scope: 'self', maxTargets: 1, hits: 1, mult: 0,
          breakPower: 0, vfxKey: 'vfx_elem_none',
          effects: [
            { type: 'selfBuff', stat: 'taunt', value: 1, turns: 2 },
            { type: 'barrier', scale: 'def', mult: 1.40 },
            { type: 'allyBuff', stat: 'defUp', value: 0.18, turns: 2 }
          ],
          desc: '自身に挑発(2行動)と強固な物防障壁＋味方全体に物防UP(+18%/2行動)。'
        },
        {
          id: 'varga_s3', tier: 3, name: '黒鉄断罪クレイモア', ct: 4, initCt: 2,
          dmgType: 'phys', scope: 'all', maxTargets: 5, hits: 2, mult: 1.42,
          breakPower: 36, vfxKey: 'vfx_ult_varga',
          effects: [
            { type: 'debuff', stat: 'atkDown', value: 0.24, turns: 2 },
            { type: 'status', id: 'stun', chance: 0.50, turns: 1 }
          ],
          desc: '敵全体に物理142%×2回の無ダメージ＋大BREAK削り。物攻DOWN(-24%/2行動)＋50%で気絶。'
        }
      ]
    },
    {
      id: 'veil',
      name: 'ヴェール',
      kana: 'ゔぇーる',
      title: '白磁仮面の星影',
      element: 'light',
      races: ['god', 'human'],
      classId: 'assassin',
      gender: 'unknown',
      spriteKey: 'hero_veil',
      cutInColor: '#263370',
      cutInAccent: '#fff2a8',
      baseStats: { hp: 230, atk: 22, matk: 20, def: 14, mdef: 18, spd: 25 },
      tendency:  { hp: -1, atk: 4, matk: 2, def: -1, mdef: 1, spd: 5 }, // sum = +10
      elemRes:   { fire: 5, water: 5, wind: 5, light: 30, dark: -10, none: 10 },
      statusRes: { blind: 70, silence: 50, delay: 50 },
      intro: '金飾りの白磁仮面で顔を完全に覆い、深紺の燕尾外套を翻す謎の双剣士。誰よりも速く影から踏み込み、星光を纏う双短剣で敵の急所を音もなく貫く。',
      abilities: [
        {
          id: 'ab_veil_1', name: '星影の仮面', tag: '常時・神速',
          passive: { spdPct: 0.14, critAdd: 0.12 },
          desc: '自身の速度+14%・会心率+12%。'
        },
        {
          id: 'ab_veil_2', name: '虚実の双閃', tag: '先制・貫通',
          desc: '戦闘開始時に自身の行動ゲージ+30%。会心発動時、対象の防御をさらに18%無視する。'
        }
      ],
      skills: [
        {
          id: 'veil_s1', tier: 1, name: 'アストラルダガー', ct: 0, initCt: 0,
          dmgType: 'phys', scope: 'single', maxTargets: 1, hits: 2, mult: 0.64,
          breakPower: 16, vfxKey: 'vfx_elem_light',
          effects: [{ type: 'status', id: 'blind', chance: 0.35, turns: 2 }],
          desc: '敵単体に物理64%×2回の光ダメージ。35%で暗闇(2行動)を付与。'
        },
        {
          id: 'veil_s2', tier: 2, name: '星影の舞', ct: 2, initCt: 1,
          dmgType: 'phys', scope: 'single', maxTargets: 1, hits: 3, mult: 0.62,
          breakPower: 24, defIgnore: 0.20, vfxKey: 'vfx_elem_light',
          effects: [{ type: 'selfBuff', stat: 'spdUp', value: 0.22, turns: 2 }],
          desc: '敵単体に防御20%無視の物理62%×3回の光ダメージ。自身に速度UP(+22%/2行動)。'
        },
        {
          id: 'veil_s3', tier: 3, name: '白磁星影・双極滅閃', ct: 4, initCt: 2,
          dmgType: 'phys', scope: 'all', maxTargets: 5, hits: 4, mult: 0.82,
          breakPower: 34, defIgnore: 0.25, vfxKey: 'vfx_ult_veil',
          effects: [
            { type: 'status', id: 'blind', chance: 0.80, turns: 2 },
            { type: 'status', id: 'silence', chance: 0.60, turns: 2 }
          ],
          desc: '敵全体に防御25%無視の物理82%×4回の光ダメージ。80%で暗闇(2行動)＋60%で沈黙(2行動)。'
        }
      ]
    }
  ]);

  // =========================================================================
  // ENEMIES — 7 Races x 6 Elements (42 general) + 6 Unique Area Bosses = 48 Enemies!
  // =========================================================================
  const ELEM_ENEMY_TEMPLATES = {
    fire:  { elName: '炎', adj: '紅炎の', adjKana: 'こうえんの', res: { fire: 30, water: -25, wind: 15, light: 0, dark: 0, none: 0 }, st: { type: 'status', id: 'burn', chance: 0.45, turns: 2 }, stDesc: '45%で火傷(2行動)', sRes: { burn: 55 } },
    water: { elName: '水', adj: '蒼水の', adjKana: 'そうすいの', res: { fire: 15, water: 30, wind: -25, light: 0, dark: 0, none: 0 }, st: { type: 'status', id: 'freeze', chance: 0.35, turns: 1 }, stDesc: '35%で凍結(1行動)', sRes: { freeze: 55 } },
    wind:  { elName: '風', adj: '翠嵐の', adjKana: 'すいらんの', res: { fire: -25, water: 15, wind: 30, light: 0, dark: 0, none: 0 }, st: { type: 'status', id: 'bleed', chance: 0.42, turns: 2 }, stDesc: '42%で裂傷(2行動)', sRes: { delay: 40, bleed: 40 } },
    light: { elName: '光', adj: '煌光の', adjKana: 'こうこうの', res: { fire: 0, water: 0, wind: 0, light: 30, dark: -25, none: 0 }, st: { type: 'status', id: 'blind', chance: 0.45, turns: 2 }, stDesc: '45%で暗闇(2行動)', sRes: { blind: 55 } },
    dark:  { elName: '闇', adj: '宵闇の', adjKana: 'よいやみの', res: { fire: 0, water: 0, wind: 0, light: -25, dark: 30, none: 0 }, st: { type: 'status', id: 'poison', chance: 0.45, turns: 3 }, stDesc: '45%で猛毒(3行動)', sRes: { poison: 55, silence: 35 } },
    none:  { elName: '無', adj: '白銀の', adjKana: 'はくぎんの', res: { fire: 5, water: 5, wind: 5, light: 5, dark: 5, none: 18 }, st: { type: 'debuff', stat: 'defDown', value: 0.15, turns: 2 }, stDesc: '物防DOWN(-15%/2行動)', sRes: { stun: 25 } }
  };

  const RACE_ENEMY_SPECS = [
    {
      race: 'human', suffix: '鎧歩兵', suffixKana: 'よろいほへい', classId: 'knight',
      statWeights: { hp: 1.08, atk: 1.06, matk: 0.84, def: 1.16, mdef: 0.94, spd: 0.94 },
      breakMaxBase: 58,
      intro: (el) => `${el.elName}の魔素を帯びた重鎧に身を包む無言の歩兵。堅牢な盾で正面からの斬撃を弾き、重厚な剣戟で前衛を押し返す。`,
      s1: (el) => ({ name: '鉄剣斬り', dmgType: 'phys', scope: 'single', maxTargets: 1, hits: 1, mult: 1.04, effects: [], desc: `敵単体に物理104%の${el.elName}ダメージ。` }),
      s2: (el) => ({ name: `${el.elName}の重盾撃`, dmgType: 'phys', scope: 'single', maxTargets: 1, hits: 1, mult: 1.24, effects: [el.st], desc: `敵単体に物理124%の${el.elName}ダメージ。${el.stDesc}。` })
    },
    {
      race: 'dragon', suffix: '小飛竜', suffixKana: 'しょうひりゅう', classId: 'warrior',
      statWeights: { hp: 1.12, atk: 1.14, matk: 1.08, def: 1.02, mdef: 0.98, spd: 1.04 },
      breakMaxBase: 62,
      intro: (el) => `${el.elName}の鱗を煌めかせて空を舞う若き飛竜。強靭な翼と鋭い鉤爪を備え、喉奥から属性の吐息を浴びせてくる。`,
      s1: (el) => ({ name: '竜爪裂き', dmgType: 'phys', scope: 'single', maxTargets: 1, hits: 1, mult: 1.06, effects: [], desc: `敵単体に物理106%の${el.elName}ダメージ。` }),
      s2: (el) => ({ name: `${el.elName}竜ブレス`, dmgType: 'mag', scope: 'area', maxTargets: 2, hits: 1, mult: 0.96, effects: [el.st], desc: `敵範囲(最大2体)に魔法96%の${el.elName}ダメージ。${el.stDesc}。` })
    },
    {
      race: 'god', suffix: '星輪使徒', suffixKana: 'せいりんしと', classId: 'priest',
      statWeights: { hp: 1.02, atk: 0.88, matk: 1.16, def: 0.94, mdef: 1.18, spd: 1.00 },
      breakMaxBase: 56,
      intro: (el) => `${el.elName}の星輪を背負い異界の理を監視する神秘の御使い。高い魔防で術を退け、神聖な光弾と裁きの法陣で侵入者を試す。`,
      s1: (el) => ({ name: '星光弾', dmgType: 'mag', scope: 'single', maxTargets: 1, hits: 1, mult: 1.04, effects: [], desc: `敵単体に魔法104%の${el.elName}ダメージ。` }),
      s2: (el) => ({ name: `${el.elName}輪の審判`, dmgType: 'mag', scope: 'area', maxTargets: 2, hits: 1, mult: 0.95, effects: [el.st], desc: `敵範囲(最大2体)に魔法95%の${el.elName}ダメージ。${el.stDesc}。` })
    },
    {
      race: 'fairy', suffix: '花晶精霊', suffixKana: 'かしょうせいれい', classId: 'wizard',
      statWeights: { hp: 0.90, atk: 0.82, matk: 1.18, def: 0.84, mdef: 1.14, spd: 1.12 },
      breakMaxBase: 48,
      intro: (el) => `${el.elName}に透き通る花弁状の光晶翼を広げる精霊。軽やかに宙を舞い、結晶化した魔力の花嵐で冒険者を惑わせる。`,
      s1: (el) => ({ name: '花晶の矢', dmgType: 'mag', scope: 'single', maxTargets: 1, hits: 1, mult: 1.02, effects: [], desc: `敵単体に魔法102%の${el.elName}ダメージ。` }),
      s2: (el) => ({ name: `${el.elName}晶の花嵐`, dmgType: 'mag', scope: 'area', maxTargets: 2, hits: 1, mult: 0.94, effects: [el.st], desc: `敵範囲(最大2体)に魔法94%の${el.elName}ダメージ。${el.stDesc}。` })
    },
    {
      race: 'beast', suffix: '魔狼', suffixKana: 'まろう', classId: 'assassin',
      statWeights: { hp: 0.94, atk: 1.16, matk: 0.86, def: 0.88, mdef: 0.88, spd: 1.18 },
      breakMaxBase: 50,
      intro: (el) => `${el.elName}の鬣を逆立てて疾駆する獰猛な魔狼。卓越した俊足で間合いを詰め、鋭利な連牙で獲物の守りを引き裂く。`,
      s1: (el) => ({ name: '魔狼噛み', dmgType: 'phys', scope: 'single', maxTargets: 1, hits: 1, mult: 1.04, effects: [], desc: `敵単体に物理104%の${el.elName}ダメージ。` }),
      s2: (el) => ({ name: `${el.elName}の連牙`, dmgType: 'phys', scope: 'single', maxTargets: 1, hits: 2, mult: 0.65, effects: [el.st], desc: `敵単体に物理65%×2回の${el.elName}ダメージ。${el.stDesc}。` })
    },
    {
      race: 'machine', suffix: '歯車機兵', suffixKana: 'はぐるまきへい', classId: 'mechanic',
      statWeights: { hp: 1.14, atk: 1.08, matk: 0.92, def: 1.20, mdef: 0.92, spd: 0.90 },
      breakMaxBase: 64,
      intro: (el) => `${el.elName}の炉心と真鍮歯車を噛み合わせて稼働する自律機兵。分厚い鉄殻で衝撃に耐え、高圧噴射と共に鉄拳を叩き込む。`,
      s1: (el) => ({ name: '歯車パンチ', dmgType: 'phys', scope: 'single', maxTargets: 1, hits: 1, mult: 1.05, effects: [], desc: `敵単体に物理105%の${el.elName}ダメージ。` }),
      s2: (el) => ({ name: `${el.elName}炉心噴射`, dmgType: 'phys', scope: 'area', maxTargets: 2, hits: 1, mult: 0.95, effects: [el.st], desc: `敵範囲(最大2体)に物理95%の${el.elName}ダメージ。${el.stDesc}。` })
    }
  ];

  const GENERATED_RACE_ENEMIES = [];
  for (const spec of RACE_ENEMY_SPECS) {
    for (const elId of ['fire', 'water', 'wind', 'light', 'dark', 'none']) {
      const el = ELEM_ENEMY_TEMPLATES[elId];
      const id = `enemy_${spec.race}_${elId}`;
      const sk1 = spec.s1(el);
      const sk2 = spec.s2(el);
      GENERATED_RACE_ENEMIES.push({
        id,
        name: `${el.adj}${spec.suffix}`,
        kana: `${el.adjKana}${spec.suffixKana}`,
        isBoss: false,
        element: elId,
        races: [spec.race],
        classId: spec.classId,
        gender: 'unknown',
        spriteKey: id,
        statWeights: { ...spec.statWeights },
        breakMaxBase: spec.breakMaxBase,
        elemRes: { ...el.res },
        statusRes: { ...el.sRes },
        intro: spec.intro(el),
        skills: [
          { id: `${id}_1`, tier: 1, ct: 0, vfxKey: `vfx_elem_${elId}`, ...sk1 },
          { id: `${id}_2`, tier: 2, ct: 3, vfxKey: `vfx_elem_${elId}`, ...sk2 }
        ]
      });
    }
  }

  const ENEMIES = Object.freeze([
    {
      id: 'slime_fire', name: '炎スライム', kana: 'ほのおすらいむ',
      isBoss: false, element: 'fire', races: ['monster'], classId: 'warrior', gender: 'unknown',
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
      isBoss: false, element: 'water', races: ['monster'], classId: 'priest', gender: 'unknown',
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
      isBoss: false, element: 'wind', races: ['monster'], classId: 'assassin', gender: 'unknown',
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
      isBoss: false, element: 'light', races: ['monster'], classId: 'knight', gender: 'unknown',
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
      isBoss: false, element: 'dark', races: ['monster'], classId: 'wizard', gender: 'unknown',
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
      isBoss: false, element: 'none', races: ['monster'], classId: 'knight', gender: 'unknown',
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
    ...GENERATED_RACE_ENEMIES,
    {
      id: 'boss_big_slime', name: 'でかスライム', kana: 'でかすらいむ',
      isBoss: true, element: 'none', races: ['monster'], classId: 'warrior', gender: 'unknown',
      spriteKey: 'boss_big_slime',
      statWeights: { hp: 4.10, atk: 1.24, matk: 1.22, def: 1.14, mdef: 1.14, spd: 1.05 },
      breakMaxBase: 145,
      elemRes: { fire: 0, water: 0, wind: 0, light: 0, dark: 0, none: 10 },
      statusRes: { stun: 35, freeze: 35, silence: 25, poison: 20 },
      intro: '数多のスライムが長い年月を経て一つに溶け合った巨大な純粋スライム。飾り気は一切ないが、その圧倒的な質量とぷるぷるの弾力から繰り出される一撃は大地を震わせる。古道の草原の最奥にただ一体で君臨する。',
      abilities: [
        {
          id: 'ab_boss_slime_1', name: '弾性巨体', tag: 'BOSS特性',
          desc: '未BREAK時は行動阻害を大量のBREAK削りへ変換する。HPが50%未満になると一度だけ速度UP(+15%/2行動)を発動。'
        }
      ],
      skills: [
        { id: 'bs_1', tier: 1, name: '巨体プレス', ct: 0, dmgType: 'phys', scope: 'single', maxTargets: 1, hits: 1, mult: 1.15, vfxKey: 'vfx_elem_none', effects: [], desc: '敵単体に物理115%の無ダメージ。重い体当たりで前衛を圧迫する。' },
        { id: 'bs_2', tier: 2, name: 'ぷるぷる大波', ct: 3, dmgType: 'mag', scope: 'area', maxTargets: 2, hits: 1, mult: 1.18, vfxKey: 'vfx_elem_water', effects: [{ type: 'debuff', stat: 'defDown', value: 0.20, turns: 2 }], desc: '敵範囲(最大2体)に魔法118%の無ダメージ。物防DOWN(-20%/2行動)。' },
        { id: 'bs_3', tier: 3, name: '大膨張衝撃', ct: 5, dmgType: 'phys', scope: 'all', maxTargets: 4, hits: 2, mult: 0.72, vfxKey: 'vfx_elem_none', effects: [{ type: 'status', id: 'delay', chance: 0.50, turns: 1 }], desc: '敵全体に物理72%×2回の無ダメージ。50%で遅延を付与。BREAKで阻止可能。' }
      ]
    },
    {
      id: 'boss_crimson_dragon', name: '紅蓮古竜イグニスレクス', kana: 'ぐれんこりゅういぐにすれくす',
      isBoss: true, element: 'fire', races: ['dragon'], classId: 'warrior', gender: 'unknown',
      spriteKey: 'boss_crimson_dragon',
      statWeights: { hp: 4.35, atk: 1.32, matk: 1.26, def: 1.16, mdef: 1.10, spd: 1.04 },
      breakMaxBase: 160,
      elemRes: { fire: 35, water: -22, wind: 15, light: 0, dark: 5, none: 0 },
      statusRes: { burn: 80, stun: 40, freeze: 30, poison: 25 },
      intro: '赤熱した旧高架の頂に巣食う太古の紅蓮竜。溶岩のごとき鱗と巨大な翼膜を広げ、侵入者を焼き払う灼熱の咆哮を轟かせる。',
      abilities: [
        {
          id: 'ab_boss_dragon_1', name: '古竜の紅鱗', tag: 'BOSS特性',
          desc: '未BREAK時は行動阻害を大量のBREAK削りへ変換する。HPが50%未満になると一度だけ物攻・魔攻UP(+18%/3行動)を発動。'
        }
      ],
      skills: [
        { id: 'bd_1', tier: 1, name: '紅竜の裂爪', ct: 0, dmgType: 'phys', scope: 'single', maxTargets: 1, hits: 1, mult: 1.22, vfxKey: 'vfx_elem_fire', effects: [{ type: 'status', id: 'bleed', chance: 0.35, turns: 2 }], desc: '敵単体に物理122%の炎ダメージ。35%で裂傷(2行動)を付与。' },
        { id: 'bd_2', tier: 2, name: '灼熱の翼薙ぎ', ct: 3, dmgType: 'phys', scope: 'area', maxTargets: 2, hits: 1, mult: 1.16, vfxKey: 'vfx_elem_fire', effects: [{ type: 'status', id: 'burn', chance: 0.55, turns: 2 }], desc: '敵範囲(最大2体)に物理116%の炎ダメージ。55%で火傷(2行動)。' },
        { id: 'bd_3', tier: 3, name: '煉獄古竜ブレス', ct: 5, dmgType: 'mag', scope: 'all', maxTargets: 4, hits: 2, mult: 0.78, vfxKey: 'vfx_elem_fire', effects: [{ type: 'status', id: 'burn', chance: 0.70, turns: 3 }, { type: 'debuff', stat: 'defDown', value: 0.20, turns: 2 }], desc: '敵全体に魔法78%×2回の炎ダメージ。70%で火傷(3行動)＋物防DOWN(-20%/2行動)。' }
      ]
    },
    {
      id: 'boss_mist_spirit', name: '白面の祟り大精霊', kana: 'しろめんのたたりだいせいれい',
      isBoss: true, element: 'water', races: ['fairy', 'god'], classId: 'wizard', gender: 'unknown',
      spriteKey: 'boss_mist_spirit',
      statWeights: { hp: 4.20, atk: 1.12, matk: 1.36, def: 1.08, mdef: 1.26, spd: 1.10 },
      breakMaxBase: 155,
      elemRes: { fire: 15, water: 35, wind: -22, light: 5, dark: 10, none: 0 },
      statusRes: { freeze: 80, silence: 50, stun: 35, blind: 40 },
      intro: '霧深い鳥居渓谷の奥社に棲まう白磁狐面の大精霊。黒振袖と五本の尾を揺らし、凍てつく鬼火と祟り霧で旅人の歩みを封じる。',
      abilities: [
        {
          id: 'ab_boss_spirit_1', name: '霧面の神隠し', tag: 'BOSS特性',
          desc: '未BREAK時は行動阻害を大量のBREAK削りへ変換する。HPが50%未満になると一度だけ魔防×120%の障壁と速度UP(+15%/2行動)を発動。'
        }
      ],
      skills: [
        { id: 'bm_1', tier: 1, name: '氷狐の鬼火', ct: 0, dmgType: 'mag', scope: 'single', maxTargets: 1, hits: 1, mult: 1.20, vfxKey: 'vfx_elem_water', effects: [{ type: 'status', id: 'freeze', chance: 0.35, turns: 1 }], desc: '敵単体に魔法120%の水ダメージ。35%で凍結(1行動)。' },
        { id: 'bm_2', tier: 2, name: '祟り霧の縛鎖', ct: 3, dmgType: 'mag', scope: 'area', maxTargets: 2, hits: 1, mult: 1.15, vfxKey: 'vfx_elem_water', effects: [{ type: 'debuff', stat: 'spdDown', value: 0.20, turns: 2 }, { type: 'status', id: 'silence', chance: 0.45, turns: 2 }], desc: '敵範囲(最大2体)に魔法115%の水ダメージ。速度DOWN(-20%/2行動)＋45%で沈黙(2行動)。' },
        { id: 'bm_3', tier: 3, name: '白面・蒼氷百鬼夜行', ct: 5, dmgType: 'mag', scope: 'all', maxTargets: 4, hits: 3, mult: 0.56, vfxKey: 'vfx_elem_water', effects: [{ type: 'status', id: 'freeze', chance: 0.55, turns: 1 }, { type: 'debuff', stat: 'mdefDown', value: 0.22, turns: 2 }], desc: '敵全体に魔法56%×3回の水ダメージ。55%で凍結(1行動)＋魔防DOWN(-22%/2行動)。' }
      ]
    },
    {
      id: 'boss_masked_sage', name: '禁書の仮面大賢者', kana: 'きんしょのかめんだいけんじゃ',
      isBoss: true, element: 'dark', races: ['human', 'monster'], classId: 'wizard', gender: 'unknown',
      spriteKey: 'boss_masked_sage',
      statWeights: { hp: 4.30, atk: 1.10, matk: 1.40, def: 1.12, mdef: 1.28, spd: 1.08 },
      breakMaxBase: 162,
      elemRes: { fire: 5, water: 5, wind: 5, light: -22, dark: 35, none: 0 },
      statusRes: { silence: 80, poison: 70, stun: 40, blind: 40 },
      intro: '夕映えの学舎の禁書庫を守り続ける仮面の古賢者。浮遊する真鍮天球儀と魔導大禁書を操り、深淵の呪詛で挑む者の理性を蝕む。',
      abilities: [
        {
          id: 'ab_boss_sage_1', name: '禁呪天球儀', tag: 'BOSS特性',
          desc: '未BREAK時は行動阻害を大量のBREAK削りへ変換する。HPが50%未満になると一度だけ魔攻UP(+22%/3行動)を発動。'
        }
      ],
      skills: [
        { id: 'bk_1', tier: 1, name: '禁呪の闇矢', ct: 0, dmgType: 'mag', scope: 'single', maxTargets: 1, hits: 1, mult: 1.22, vfxKey: 'vfx_elem_dark', effects: [{ type: 'status', id: 'poison', chance: 0.40, turns: 2 }], desc: '敵単体に魔法122%の闇ダメージ。40%で猛毒(2行動)。' },
        { id: 'bk_2', tier: 2, name: '天球の封術', ct: 3, dmgType: 'mag', scope: 'area', maxTargets: 2, hits: 1, mult: 1.18, vfxKey: 'vfx_elem_dark', effects: [{ type: 'status', id: 'silence', chance: 0.55, turns: 2 }, { type: 'debuff', stat: 'mdefDown', value: 0.20, turns: 2 }], desc: '敵範囲(最大2体)に魔法118%の闇ダメージ。55%で沈黙(2行動)＋魔防DOWN(-20%/2行動)。' },
        { id: 'bk_3', tier: 3, name: '深淵禁書・終末詠唱', ct: 5, dmgType: 'mag', scope: 'all', maxTargets: 4, hits: 2, mult: 0.80, vfxKey: 'vfx_elem_dark', effects: [{ type: 'status', id: 'poison', chance: 0.65, turns: 3 }, { type: 'status', id: 'blind', chance: 0.50, turns: 2 }], desc: '敵全体に魔法80%×2回の闇ダメージ。65%で猛毒(3行動)＋50%で暗闇(2行動)。' }
      ]
    },
    {
      id: 'boss_steam_colossus', name: '蒸気魔導巨兵', kana: 'じょうきまどうきょへい',
      isBoss: true, element: 'wind', races: ['machine'], classId: 'mechanic', gender: 'unknown',
      spriteKey: 'boss_steam_colossus',
      statWeights: { hp: 4.65, atk: 1.34, matk: 1.14, def: 1.32, mdef: 1.10, spd: 0.98 },
      breakMaxBase: 178,
      elemRes: { fire: -22, water: 15, wind: 35, light: 5, dark: 5, none: 10 },
      statusRes: { stun: 60, poison: 70, bleed: 65, delay: 40 },
      intro: '鉄の歯車工廠の最深炉を護る巨大蒸気機兵。轟音を立てて煙突から嵐気を吹き上げ、分厚い鉄塊のパイル腕で床ごと標的を圧砕する。',
      abilities: [
        {
          id: 'ab_boss_colossus_1', name: '過圧ボイラー炉心', tag: 'BOSS特性',
          desc: '未BREAK時は行動阻害を大量のBREAK削りへ変換する。HPが50%未満になると一度だけ物防UP(+25%)・物攻UP(+18%)/3行動を発動。'
        }
      ],
      skills: [
        { id: 'bc_1', tier: 1, name: 'パイル鉄拳', ct: 0, dmgType: 'phys', scope: 'single', maxTargets: 1, hits: 1, mult: 1.24, vfxKey: 'vfx_elem_wind', effects: [{ type: 'status', id: 'stun', chance: 0.35, turns: 1 }], desc: '敵単体に物理124%の風ダメージ。35%で気絶(1行動)。' },
        { id: 'bc_2', tier: 2, name: '高圧嵐気噴出', ct: 3, dmgType: 'phys', scope: 'area', maxTargets: 2, hits: 1, mult: 1.18, vfxKey: 'vfx_elem_wind', effects: [{ type: 'status', id: 'delay', chance: 0.55, turns: 1 }, { type: 'debuff', stat: 'defDown', value: 0.20, turns: 2 }], desc: '敵範囲(最大2体)に物理118%の風ダメージ。55%で遅延＋物防DOWN(-20%/2行動)。' },
        { id: 'bc_3', tier: 3, name: '全炉心開放・暴風圧砕', ct: 5, dmgType: 'phys', scope: 'all', maxTargets: 4, hits: 2, mult: 0.82, vfxKey: 'vfx_elem_wind', effects: [{ type: 'status', id: 'delay', chance: 0.60, turns: 1 }, { type: 'status', id: 'bleed', chance: 0.50, turns: 2 }], desc: '敵全体に物理82%×2回の風ダメージ。60%で遅延＋50%で裂傷(2行動)。' }
      ]
    },
    {
      id: 'boss_astral_god', name: '星辰の熾天古神', kana: 'せいしんのしてんこしん',
      isBoss: true, element: 'light', races: ['god'], classId: 'knight', gender: 'unknown',
      spriteKey: 'boss_astral_god',
      statWeights: { hp: 4.80, atk: 1.36, matk: 1.36, def: 1.22, mdef: 1.24, spd: 1.12 },
      breakMaxBase: 185,
      elemRes: { fire: 8, water: 8, wind: 8, light: 35, dark: -22, none: 8 },
      statusRes: { blind: 80, stun: 45, freeze: 45, silence: 45, poison: 45 },
      intro: '星天の狭間を統べる六翼の古神。宇宙を映す翼と交差する黄金星輪を背負い、異界を往く者たちの資格を星剣の審判によって測る。',
      abilities: [
        {
          id: 'ab_boss_god_1', name: '星辰の六翼', tag: 'BOSS特性',
          desc: '未BREAK時は行動阻害を大量のBREAK削りへ変換する。HPが50%未満になると一度だけ物攻・魔攻・速度UP(+18%/3行動)と障壁を展開。'
        }
      ],
      skills: [
        { id: 'ba_1', tier: 1, name: '熾天の星剣', ct: 0, dmgType: 'phys', scope: 'single', maxTargets: 1, hits: 1, mult: 1.26, vfxKey: 'vfx_elem_light', effects: [{ type: 'status', id: 'blind', chance: 0.35, turns: 2 }], desc: '敵単体に物理126%の光ダメージ。35%で暗闇(2行動)。' },
        { id: 'ba_2', tier: 2, name: '天球裁きの光輪', ct: 3, dmgType: 'mag', scope: 'area', maxTargets: 2, hits: 1, mult: 1.22, vfxKey: 'vfx_elem_light', effects: [{ type: 'debuff', stat: 'defDown', value: 0.20, turns: 2 }, { type: 'debuff', stat: 'mdefDown', value: 0.20, turns: 2 }], desc: '敵範囲(最大2体)に魔法122%の光ダメージ。物防・魔防DOWN(-20%/2行動)。' },
        { id: 'ba_3', tier: 3, name: '星辰崩壊・熾天審判', ct: 5, dmgType: 'mag', scope: 'all', maxTargets: 4, hits: 3, mult: 0.60, vfxKey: 'vfx_elem_light', effects: [{ type: 'status', id: 'blind', chance: 0.65, turns: 2 }, { type: 'status', id: 'delay', chance: 0.45, turns: 1 }], desc: '敵全体に魔法60%×3回の光ダメージ。65%で暗闇(2行動)＋45%で遅延。' }
      ]
    }
  ]);

  // =========================================================================
  // PARTY FORMATION SYNERGIES (編成シナジー — 13 meaningful synergies!)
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
      effectText: '全員のHP +8%、全属性耐性 +8%',
      check: (party) => party.filter((h) => h.races.length >= 2).length >= 3,
      bonus: { hpPct: 0.08, allElemResAdd: 8 }
    },
    {
      id: 'syn_valkyrie', name: '戦乙女の円陣', condText: '性別「女」の仲間が3体以上',
      effectText: '全員の魔攻 +8%、速度 +8%',
      check: (party) => party.filter((h) => h.gender === 'female').length >= 3,
      bonus: { matkPct: 0.08, spdPct: 0.08 }
    },
    {
      id: 'syn_comrades', name: '男女の協奏', condText: '性別「男」と「女」が両方編成に含まれる',
      effectText: '全員のHP +6%、物攻 +6%、会心率 +5%',
      check: (party) => party.some((h) => h.gender === 'male') && party.some((h) => h.gender === 'female'),
      bonus: { hpPct: 0.06, atkPct: 0.06, critAdd: 0.05 }
    },
    {
      id: 'syn_masked_pact', name: '無銘の密約', condText: '性別「不明」の仲間が2体以上',
      effectText: '全員の会心率 +10%、物防・魔防 +10%',
      check: (party) => party.filter((h) => h.gender === 'unknown').length >= 2,
      bonus: { critAdd: 0.10, defPct: 0.10, mdefPct: 0.10 }
    },
    {
      id: 'syn_dragon_roar', name: '竜の咆哮', condText: '種族「竜」を持つ仲間が2体以上',
      effectText: '全員の物攻 +10%、会心ダメージ +15%',
      check: (party) => party.filter((h) => h.races.includes('dragon')).length >= 2,
      bonus: { atkPct: 0.10, critDmgAdd: 0.15 }
    },
    {
      id: 'syn_fairy_blessing', name: '妖精の祝福', condText: '種族「妖精」を持つ仲間が2体以上',
      effectText: '全員の魔防 +12%、回復量 +15%',
      check: (party) => party.filter((h) => h.races.includes('fairy')).length >= 2,
      bonus: { mdefPct: 0.12, healMultAdd: 0.15 }
    },
    {
      id: 'syn_sanctuary', name: '聖域の加護', condText: '種族「神」を持つ仲間が2体以上',
      effectText: '全員の魔攻 +10%、全属性耐性 +10%',
      check: (party) => party.filter((h) => h.races.includes('god')).length >= 2,
      bonus: { matkPct: 0.10, allElemResAdd: 10 }
    },
    {
      id: 'syn_beast_rush', name: '野性の連撃', condText: '種族「獣」を持つ仲間が2体以上',
      effectText: '全員の速度 +10%、BREAK削り +15%',
      check: (party) => party.filter((h) => h.races.includes('beast')).length >= 2,
      bonus: { spdPct: 0.10, breakMultAdd: 0.15 }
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
