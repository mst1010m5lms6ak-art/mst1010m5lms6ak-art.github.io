// Progression systems: Generic Abilities, Engravings (刻印), Crests (紋章), Sacred Veins (聖脈),
// Tattoos (刺青), Seven Gates (扉Ⅰ〜Ⅶ), and Party Synergies.

export const GENERIC_ABILITIES = [
  { id: 'ga_swift', name: '先陣の歩法', desc: '戦闘開始時、行動ゲージ+25%。', effect: { startAtb: 25 } },
  { id: 'ga_pierce', name: '装甲貫き', desc: '防御貫通+18%。', effect: { defPen: 0.18 } },
  { id: 'ga_ward', name: '初動障壁', desc: '各WAVE開始時に最大HP14%の防壁を得る。', effect: { waveShieldPct: 0.14 } },
  { id: 'ga_crit', name: '急所見切り', desc: '会心率+12%、会心倍率+20%。', effect: { crit: 12, critDmg: 0.20 } },
  { id: 'ga_focus', name: '呪印集中', desc: '状態異常の付与成功率+20%。', effect: { effHit: 20 } },
  { id: 'ga_resist', name: '不動の心', desc: '状態異常への抵抗率+22%。', effect: { effRes: 22 } },
  { id: 'ga_vamp', name: '吸魂の理', desc: '与ダメージの10%分、自身のHPを回復する。', effect: { lifesteal: 0.10 } },
  { id: 'ga_laststand', name: '背水の覚悟', desc: 'HP50%未満のとき、与ダメージ+22%。', effect: { lowHpDmgBonus: 0.22 } },
  { id: 'ga_weakness', name: '弱点看破', desc: '属性有利時のダメージ倍率をさらに+15%。', effect: { elemAdvBonus: 0.15 } },
  { id: 'ga_healup', name: '癒しの導き', desc: '自身が与える回復量と防壁量+20%。', effect: { healPower: 0.20 } },
  { id: 'ga_bulwark', name: '堅城の守り', desc: '最大HP+12%、防御力+12%。', effect: { hpPct: 0.12, defPct: 0.12 } },
  { id: 'ga_haste', name: '連撃の呼吸', desc: '行動速度+10%、技使用時にゲージ+10%。', effect: { spdPct: 0.10, castAtbGain: 10 } },
  { id: 'ga_execute', name: '追撃の楔', desc: 'HP40%以下の敵への与ダメージ+24%。', effect: { executeBonus: 0.24 } },
  { id: 'ga_cleanse', name: '浄化の息吹', desc: '行動終了時、25%で自身の弱体効果を1つ解除。', effect: { selfCleanseChance: 0.25 } },
  { id: 'ga_thorns', name: '棘の護り', desc: '被弾時、与えた敵に自身の防御力35%の反射ダメージ。', effect: { thornsDefRatio: 0.35 } },
  { id: 'ga_boss_slayer', name: '首領討ち', desc: 'ボス敵への与ダメージ+18%。', effect: { bossDmgBonus: 0.18 } }
];

// 刻印 (3 freely swappable engraving slots per character)
export const ENGRAVINGS = [
  { id: 'eng_atk1', name: '紅刃の刻印', stat: 'atkPct', val: 0.10, text: '攻撃+10%', costGold: 0, unlockedDefault: true },
  { id: 'eng_atk2', name: '烈火の刻印', stat: 'atkPct', val: 0.18, text: '攻撃+18%', costGold: 450, costMat: 6 },
  { id: 'eng_def1', name: '鉄壁の刻印', stat: 'defPct', val: 0.12, text: '防御+12%', costGold: 0, unlockedDefault: true },
  { id: 'eng_def2', name: '金剛の刻印', stat: 'defPct', val: 0.22, text: '防御+22%', costGold: 450, costMat: 6 },
  { id: 'eng_hp1', name: '活泉の刻印', stat: 'hpPct', val: 0.12, text: 'HP+12%', costGold: 0, unlockedDefault: true },
  { id: 'eng_hp2', name: '巨樹の刻印', stat: 'hpPct', val: 0.22, text: 'HP+22%', costGold: 450, costMat: 6 },
  { id: 'eng_spd1', name: '疾風の刻印', stat: 'spdFlat', val: 8, text: '速度+8', costGold: 0, unlockedDefault: true },
  { id: 'eng_spd2', name: '神速の刻印', stat: 'spdFlat', val: 15, text: '速度+15', costGold: 600, costMat: 8 },
  { id: 'eng_crit1', name: '鋭眼の刻印', stat: 'crit', val: 10, text: '会心率+10%', costGold: 0, unlockedDefault: true },
  { id: 'eng_crit2', name: '必殺の刻印', stat: 'crit', val: 18, text: '会心率+18%', costGold: 650, costMat: 8 },
  { id: 'eng_cdmg1', name: '破滅の刻印', stat: 'critDmg', val: 0.25, text: '会心倍率+25%', costGold: 500, costMat: 7 },
  { id: 'eng_hit1', name: '呪縛の刻印', stat: 'effHit', val: 18, text: '状態命中+18%', costGold: 400, costMat: 5 },
  { id: 'eng_res1', name: '抗魔の刻印', stat: 'effRes', val: 20, text: '状態抵抗+20%', costGold: 400, costMat: 5 },
  { id: 'eng_pen1', name: '穿孔の刻印', stat: 'defPen', val: 0.14, text: '防御貫通+14%', costGold: 750, costMat: 10 },
  { id: 'eng_heal1', name: '慈愛の刻印', stat: 'healPower', val: 0.18, text: '回復力+18%', costGold: 550, costMat: 7 },
  { id: 'eng_bal1', name: '均衡の刻印', stat: 'allPct', val: 0.08, text: '攻防HP+8%', costGold: 800, costMat: 12 },
  { id: 'eng_bal2', name: '覇道の刻印', stat: 'allPct', val: 0.14, text: '攻防HP+14%', costGold: 1500, costMat: 20 },
  { id: 'eng_vamp', name: '渇血の刻印', stat: 'lifesteal', val: 0.08, text: '吸血+8%', costGold: 900, costMat: 12 }
];

// 紋章 (1 conditional combat trigger crest per character, freely swappable once unlocked)
export const CRESTS = [
  { id: 'cr_dawn', name: '黎明の紋章', desc: '開幕に自身へ攻撃+25%(2行動)を付与。', trigger: 'battleStartAtkUp', unlockedDefault: true },
  { id: 'cr_aegis', name: '蒼盾の紋章', desc: '開幕に最大HP18%の防壁を展開。', trigger: 'battleStartShield', unlockedDefault: true },
  { id: 'cr_hunt', name: '狩人の紋章', desc: '弱体中の敵を攻撃時、与ダメージ+18%。', trigger: 'bonusVsDebuffed', costGold: 500, costMat: 8 },
  { id: 'cr_surge', name: '奔流の紋章', desc: '会心発生時、自身の行動ゲージ+14%。', trigger: 'critAtbBoost', costGold: 650, costMat: 10 },
  { id: 'cr_mender', name: '聖泉の紋章', desc: 'HP45%未満になると1戦に1度HP25%回復。', trigger: 'crisisHeal', costGold: 600, costMat: 9 },
  { id: 'cr_revenge', name: '報復の紋章', desc: '被弾時、35%の確率で攻撃力65%の反撃。', trigger: 'hitCounter', costGold: 700, costMat: 10 },
  { id: 'cr_chain', name: '連環の紋章', desc: '敵撃破時、味方全体の行動ゲージ+12%。', trigger: 'killTeamAtb', costGold: 800, costMat: 12 },
  { id: 'cr_hex', name: '蝕印の紋章', desc: '攻撃時、30%で防御-30%(2行動)を付与。', trigger: 'hitDefDown', costGold: 750, costMat: 11 },
  { id: 'cr_frost', name: '氷結の紋章', desc: '行動開始時、敵ランダム1体に速度-25%(1行動)。', trigger: 'turnSlowEnemy', costGold: 750, costMat: 11 },
  { id: 'cr_ember', name: '残火の紋章', desc: '技2・技3使用時、対象に火傷(2行動)を付与。', trigger: 'skillBurn', costGold: 850, costMat: 13 },
  { id: 'cr_fortress', name: '城塞の紋章', desc: '味方が被弾するたび、自身の防御+4%(最大5重)。', trigger: 'allyHitDefStack', costGold: 900, costMat: 14 },
  { id: 'cr_apex', name: '天頂の紋章', desc: 'HP80%以上のとき与ダメージ+20%・回復量+15%。', trigger: 'highHpMastery', costGold: 1200, costMat: 18 }
];

// 聖脈 (3 branches x 5 nodes = 15 nodes per character; points spent from Vein Essence, free reset!)
export const SACRED_VEINS = {
  branches: [
    {
      id: 'offense',
      name: '攻撃脈',
      color: '#d95541',
      nodes: [
        { id: 'v_o1', name: '脈点Ⅰ', desc: '攻撃+8%', stat: { atkPct: 0.08 }, cost: 1 },
        { id: 'v_o2', name: '脈点Ⅱ', desc: '会心率+6%', stat: { crit: 6 }, cost: 1 },
        { id: 'v_o3', name: '要石・烈', desc: '会心倍率+22%', stat: { critDmg: 0.22 }, cost: 2, keystone: true },
        { id: 'v_o4', name: '脈点Ⅳ', desc: '防御貫通+10%', stat: { defPen: 0.10 }, cost: 2 },
        { id: 'v_o5', name: '極脈・覇', desc: '攻撃+16%・与ダメ+10%', stat: { atkPct: 0.16, dmgMult: 0.10 }, cost: 3, keystone: true }
      ]
    },
    {
      id: 'defense',
      name: '守護脈',
      color: '#4b8fd4',
      nodes: [
        { id: 'v_d1', name: '脈点Ⅰ', desc: 'HP+10%', stat: { hpPct: 0.10 }, cost: 1 },
        { id: 'v_d2', name: '脈点Ⅱ', desc: '防御+10%', stat: { defPct: 0.10 }, cost: 1 },
        { id: 'v_d3', name: '要石・堅', desc: '被ダメージ-10%', stat: { dmgReduce: 0.10 }, cost: 2, keystone: true },
        { id: 'v_d4', name: '脈点Ⅳ', desc: '状態抵抗+16%', stat: { effRes: 16 }, cost: 2 },
        { id: 'v_d5', name: '極脈・壁', desc: 'HP+18%・開幕防壁15%', stat: { hpPct: 0.18, waveShieldPct: 0.15 }, cost: 3, keystone: true }
      ]
    },
    {
      id: 'craft',
      name: '技巧脈',
      color: '#48a678',
      nodes: [
        { id: 'v_c1', name: '脈点Ⅰ', desc: '速度+6', stat: { spdFlat: 6 }, cost: 1 },
        { id: 'v_c2', name: '脈点Ⅱ', desc: '状態命中+12%', stat: { effHit: 12 }, cost: 1 },
        { id: 'v_c3', name: '要石・巡', desc: '回復力+18%', stat: { healPower: 0.18 }, cost: 2, keystone: true },
        { id: 'v_c4', name: '脈点Ⅳ', desc: '開幕ゲージ+18%', stat: { startAtb: 18 }, cost: 2 },
        { id: 'v_c5', name: '極脈・冴', desc: '速度+12・技倍率+12%', stat: { spdFlat: 12, skillMultBonus: 0.12 }, cost: 3, keystone: true }
      ]
    }
  ]
};

// 刺青 (High-risk, high-reward trade-off customization; free to switch any time!)
export const TATTOOS = [
  { id: 'tat_none', name: '未刻', merit: '標準状態', demerit: 'なし', mod: {} },
  { id: 'tat_glass', name: '紅蓮の呪紋', merit: '与ダメージ+30%', demerit: '被ダメージ+18%', mod: { dmgMult: 0.30, dmgTakenMult: 0.18 } },
  { id: 'tat_berserk', name: '狂戦士の針', merit: '行動速度+20%', demerit: '受ける回復量-25%', mod: { spdPct: 0.20, healReceivedPenalty: 0.25 } },
  { id: 'tat_steady', name: '無心の黒線', merit: '全攻撃ダメージ+24%固定', demerit: '会心が発生しない', mod: { dmgMult: 0.24, noCrit: true } },
  { id: 'tat_bastion', name: '鉄鎖の誓紋', merit: '被ダメージ-22%・HP+18%', demerit: '与ダメージ-15%', mod: { dmgReduce: 0.22, hpPct: 0.18, dmgMult: -0.15 } },
  { id: 'tat_hexer', name: '禍津の蛇紋', merit: '状態命中+35%・速度+10', demerit: '防御力-20%', mod: { effHit: 35, spdFlat: 10, defPct: -0.20 } },
  { id: 'tat_martyr', name: '献身の白紋', merit: '回復力＆防壁+35%', demerit: '最大HP-15%', mod: { healPower: 0.35, hpPct: -0.15 } },
  { id: 'tat_duel', name: '決闘者の印', merit: '単体技の倍率+32%', demerit: '範囲・全体技の倍率-20%', mod: { singleSkillBonus: 0.32, aoeSkillPenalty: 0.20 } },
  { id: 'tat_storm', name: '嵐牙の刻紋', merit: '範囲・全体技の倍率+26%', demerit: '単体技の倍率-15%', mod: { aoeSkillBonus: 0.26, singleSkillPenalty: 0.15 } },
  { id: 'tat_gambit', name: '背水の大紋', merit: '会心率+25%・会心倍率+40%', demerit: '防御力-25%', mod: { crit: 25, critDmg: 0.40, defPct: -0.25 } }
];

// 扉Ⅰ〜Ⅶ (Seven Gates milestone progression using Character Shards & PvE Gate Stones)
export const GATES = [
  { gate: 1, roman: 'Ⅰ', title: '覚醒', name: '扉Ⅰ・覚醒', shards: 5, gateStones: 3, gold: 200, summary: '基礎能力+12%', bonus: { allPct: 0.12 } },
  { gate: 2, roman: 'Ⅱ', title: '研鑽', name: '扉Ⅱ・研鑽', shards: 10, gateStones: 6, gold: 450, summary: '技1・技2の倍率+15%', bonus: { skill12Bonus: 0.15 } },
  { gate: 3, roman: 'Ⅲ', title: '拡張', name: '扉Ⅲ・拡張', shards: 15, gateStones: 10, gold: 800, summary: '汎用アビリティ枠+1・基礎+10%', bonus: { allPct: 0.10, genericSlots: 1 } },
  { gate: 4, roman: 'Ⅳ', title: '共鳴', name: '扉Ⅳ・共鳴', shards: 20, gateStones: 15, gold: 1300, summary: '愛用品の真価解放(1.5倍)・速度+8', bonus: { relicBoost: 0.5, spdFlat: 8 } },
  { gate: 5, roman: 'Ⅴ', title: '極致', name: '扉Ⅴ・極致', shards: 28, gateStones: 22, gold: 2000, summary: '技3またはパッシブ強化・基礎+15%', bonus: { allPct: 0.15, skill3Bonus: 0.22 } },
  { gate: 6, roman: 'Ⅵ', title: '円環', name: '扉Ⅵ・円環', shards: 36, gateStones: 30, gold: 3000, summary: '汎用アビリティ枠+1・会心率+10%', bonus: { genericSlots: 1, crit: 10 } },
  { gate: 7, roman: 'Ⅶ', title: '開門', name: '扉Ⅶ・開門', shards: 50, gateStones: 45, gold: 5000, summary: '固有アビリティ覚醒・基礎+20%', bonus: { allPct: 0.20, uniqueAwaken: true } }
];

// Party Synergies (Element, Race, Role combinations with real mechanical rules)
export const SYNERGIES = [
  // Element Synergies
  { id: 'syn_fire', kind: 'element', key: 'fire', name: '紅蓮共鳴', req: 2, desc: '炎2体以上：炎味方の攻撃+14%、攻撃時15%で火傷付与。', req4Desc: '炎4体：攻撃+28%、火傷敵への与ダメ+20%。' },
  { id: 'syn_water', kind: 'element', key: 'water', name: '蒼海調和', req: 2, desc: '水2体以上：水味方の防御+16%、回復量+15%。', req4Desc: '水4体：防御+30%、開幕防壁18%。' },
  { id: 'syn_wind', kind: 'element', key: 'wind', name: '疾風連携', req: 2, desc: '風2体以上：風味方の速度+10%、開幕ゲージ+12%。', req4Desc: '風4体：速度+20%、会心時ゲージ+8%。' },
  { id: 'syn_light', kind: 'element', key: 'light', name: '聖光加護', req: 2, desc: '光2体以上：味方全体の状態抵抗+18%、HP+10%。', req4Desc: '光4体：毎行動時HP5%回復、HP+22%。' },
  { id: 'syn_dark', kind: 'element', key: 'dark', name: '深淵侵蝕', req: 2, desc: '闇2体以上：状態命中+18%、弱体敵への与ダメ+12%。', req4Desc: '闇4体：弱体敵への与ダメ+26%、吸血+6%。' },
  { id: 'syn_none', kind: 'element', key: 'none', name: '無垢の理', req: 2, desc: '無2体以上：無味方の攻防HP+12%、防御貫通+10%。', req4Desc: '無4体：攻防HP+24%、被ダメ-12%。' },
  { id: 'syn_prism', kind: 'mixedElement', key: 'mixed', name: '四象均衡', req: 4, desc: '4体すべて異なる属性：味方全体の攻防HP+12%、速度+6。' },

  // Race Synergies
  { id: 'syn_human', kind: 'race', key: 'human', name: '誓いの旅団', req: 2, desc: '人間2体以上：味方全体の会心率+8%、技倍率+8%。' },
  { id: 'syn_dragon', kind: 'race', key: 'dragon', name: '竜血の威圧', req: 2, desc: '竜2体以上：竜のHP+16%、攻撃+14%。' },
  { id: 'syn_god', kind: 'race', key: 'god', name: '神域の祝福', req: 2, desc: '神2体以上：開幕に味方全体へ攻↑(2行動)付与。' },
  { id: 'syn_monster', kind: 'race', key: 'monster', name: '魔性の饗宴', req: 2, desc: '魔物2体以上：吸血+8%、状態命中+15%。' },
  { id: 'syn_fairy', kind: 'race', key: 'fairy', name: '精霊の輪舞', req: 2, desc: '妖精2体以上：速度+8、回復力+18%。' },
  { id: 'syn_beast', kind: 'race', key: 'beast', name: '猛獣の群れ', req: 2, desc: '獣2体以上：会心倍率+25%、開幕ゲージ+15%。' },
  { id: 'syn_machine', kind: 'race', key: 'machine', name: '機巧同期', req: 2, desc: '機械2体以上：防御+18%、開幕防壁15%。' },

  // Role Synergies
  { id: 'syn_fortress', kind: 'roleCombo', roles: ['tank', 'healer'], name: '鉄壁の陣', desc: 'タンク＋ヒーラー：味方全体の被ダメージ-10%、回復量+12%。' },
  { id: 'syn_blitz', kind: 'roleCombo', roles: ['dealer', 'buffer'], name: '疾駆の陣', desc: 'ディーラー＋バッファー：味方全体の攻撃+10%、速度+6。' },
  { id: 'syn_lockdown', kind: 'roleCombo', roles: ['debuffer', 'cc'], name: '制圧の陣', desc: 'デバッファー＋CC：弱体・行動不能の敵へ与ダメ+16%。' },
  { id: 'syn_trinity', kind: 'roleCombo', roles: ['tank', 'dealer', 'healer'], name: '王道三極', desc: '盾＋攻＋癒の3職揃い：味方全体の全能力+8%。' },
  { id: 'syn_tactician', kind: 'roleCombo', roles: ['buffer', 'debuffer', 'dealer'], name: '策士の極み', desc: '援＋弱＋攻の3職揃い：会心率+10%、防御貫通+12%。' }
];
