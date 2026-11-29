// やり込み育成5系統（刻印・紋章・聖脈・刺青・扉）・汎用アビリティ・陣形・シナジー定義
// ※転生なし・無限階層なし・自由な組み替え重視

// ===== 汎用アビリティ（全キャラ付け替え自由） =====
export const GENERIC_ABILITIES = [
  { id: 'ga_power', name: '剛力の心得', desc: 'ATK+12%', mod: { atkPct: 0.12 } },
  { id: 'ga_iron', name: '鉄壁の心得', desc: 'DEF+15% / HP+8%', mod: { defPct: 0.15, hpPct: 0.08 } },
  { id: 'ga_swift', name: '迅雷の心得', desc: 'SPD+12%', mod: { spdPct: 0.12 } },
  { id: 'ga_keen', name: '必殺の眼', desc: '会心率+12% / 会心ダメ+16%', mod: { critFlat: 12, critDmg: 0.16 } },
  { id: 'ga_focus', name: '異常掌握', desc: '状態異常命中+24%', mod: { accBonus: 0.24 } },
  { id: 'ga_ward', name: '不動の心', desc: '状態異常耐性+28%', mod: { resBonus: 0.28 } },
  { id: 'ga_breaker', name: '装甲破砕', desc: 'ブレイク削り+30% / 貫通+10%', mod: { breakBonus: 0.30, penBonus: 0.10 } },
  { id: 'ga_mender', name: '慈愛の祈り', desc: '回復量+20% / HP+10%', mod: { healBonus: 0.20, hpPct: 0.10 } },
  { id: 'ga_vanguard', name: '先陣の勢い', desc: '開始時ATB+22%', mod: { startAtb: 220 } },
  { id: 'ga_leech', name: '闘気吸収', desc: '与ダメの8%をHP吸収', mod: { lifeSteal: 0.08 } },
  { id: 'ga_boss', name: '巨獣討伐術', desc: 'ボス与ダメ+16%', mod: { bossDmg: 0.16 } },
  { id: 'ga_guard', name: '不撓の構え', desc: '被ダメ-10% / HP+10%', mod: { dmgReduce: 0.10, hpPct: 0.10 } }
];
export const GENERIC_ABILITY_MAP = Object.freeze(Object.fromEntries(GENERIC_ABILITIES.map((a) => [a.id, a])));

// ===== 陣形（6種：前衛スロット0,1,2 / 後衛スロット3,4,5） =====
export const FORMATIONS = [
  {
    id: 'square', name: '方陣', short: '均衡',
    desc: '前衛DEF+18% / 後衛ATK+14%。安定感抜群の標準陣形。',
    front: { defPct: 0.18, hpPct: 0.08 },
    back: { atkPct: 0.14 },
    team: {}
  },
  {
    id: 'crane', name: '鶴翼陣', short: '殲滅',
    desc: '後衛ATK+22%・会心+10% / 前衛被ダメ-8%。火力特化。',
    front: { dmgReduce: 0.08 },
    back: { atkPct: 0.22, critFlat: 10 },
    team: {}
  },
  {
    id: 'wedge', name: '楔形陣', short: '速攻',
    desc: '全員SPD+12%・開始ATB+15%。先制制圧に最適。',
    front: { atkPct: 0.10 },
    back: { spdPct: 0.06 },
    team: { spdPct: 0.12, startAtb: 150 }
  },
  {
    id: 'star', name: '星環陣', short: '異常',
    desc: '全員異常命中+24%・ブレイク+25%。CCと弱体連携向け。',
    front: { defPct: 0.10 },
    back: { atkPct: 0.10 },
    team: { accBonus: 0.24, breakBonus: 0.25 }
  },
  {
    id: 'lunar', name: '月輪陣', short: '耐久',
    desc: '前衛HP+20%・DEF+22% / 全員回復+18%。長期・高難度向け。',
    front: { hpPct: 0.20, defPct: 0.22 },
    back: { defPct: 0.10 },
    team: { healBonus: 0.18 }
  },
  {
    id: 'sanctum', name: '神域陣', short: '総合',
    desc: '全員ATK+10%・DEF+10%・会心ダメ+20%。総力戦向け万能陣。',
    front: { hpPct: 0.10 },
    back: { critFlat: 6 },
    team: { atkPct: 0.10, defPct: 0.10, critDmg: 0.20 }
  }
];
export const FORMATION_MAP = Object.freeze(Object.fromEntries(FORMATIONS.map((f) => [f.id, f])));

// ===== シナジー（属性・種族・ロール組み合わせ） =====
export const SYNERGIES = [
  // 属性シナジー（同属性2体以上）
  { id: 'syn_fire2', name: '烈火共鳴', cond: { type: 'element', key: 'fire', count: 2 }, desc: '炎2体: 全体ATK+10% / 炎ダメ+12%', mod: { atkPct: 0.10, fireDmg: 0.12 } },
  { id: 'syn_fire3', name: '紅蓮覇道', cond: { type: 'element', key: 'fire', count: 3 }, desc: '炎3体: 全体ATK+18% / 会心ダメ+22%', mod: { atkPct: 0.18, critDmg: 0.22 } },
  { id: 'syn_water2', name: '蒼流循環', cond: { type: 'element', key: 'water', count: 2 }, desc: '水2体: 全体HP+12% / 回復+15%', mod: { hpPct: 0.12, healBonus: 0.15 } },
  { id: 'syn_wind2', name: '疾風連携', cond: { type: 'element', key: 'wind', count: 2 }, desc: '風2体: 全体SPD+12% / 会心+8%', mod: { spdPct: 0.12, critFlat: 8 } },
  { id: 'syn_light2', name: '白光結界', cond: { type: 'element', key: 'light', count: 2 }, desc: '光2体: 全体DEF+15% / 被ダメ-8%', mod: { defPct: 0.15, dmgReduce: 0.08 } },
  { id: 'syn_dark2', name: '深淵侵蝕', cond: { type: 'element', key: 'dark', count: 2 }, desc: '闇2体: 全体異常命中+20% / 貫通+12%', mod: { accBonus: 0.20, penBonus: 0.12 } },
  { id: 'syn_none2', name: '無垢均衡', cond: { type: 'element', key: 'none', count: 2 }, desc: '無2体: 全体ATK+10% / DEF+12%', mod: { atkPct: 0.10, defPct: 0.12 } },
  { id: 'syn_prism4', name: '四象調和', cond: { type: 'distinctElements', count: 4 }, desc: '4属性以上: 全体全能力+10%', mod: { atkPct: 0.10, defPct: 0.10, hpPct: 0.10, spdPct: 0.08 } },

  // 種族シナジー（同種族2体以上）
  { id: 'syn_human2', name: '人理の絆', cond: { type: 'race', key: 'human', count: 2 }, desc: '人間2体: 全体会心+10% / SPD+8%', mod: { critFlat: 10, spdPct: 0.08 } },
  { id: 'syn_dragon2', name: '竜脈覚醒', cond: { type: 'race', key: 'dragon', count: 2 }, desc: '竜2体: 全体ATK+14% / HP+10%', mod: { atkPct: 0.14, hpPct: 0.10 } },
  { id: 'syn_god2', name: '神威降臨', cond: { type: 'race', key: 'god', count: 2 }, desc: '神2体: 全体与ダメ+12% / 異常耐性+18%', mod: { allDmg: 0.12, resBonus: 0.18 } },
  { id: 'syn_demon2', name: '魔界狂宴', cond: { type: 'race', key: 'demon', count: 2 }, desc: '魔物2体: 全体吸収+7% / ATK+12%', mod: { lifeSteal: 0.07, atkPct: 0.12 } },
  { id: 'syn_fairy2', name: '精霊の輪舞', cond: { type: 'race', key: 'fairy', count: 2 }, desc: '妖精2体: 全体回復+20% / SPD+8%', mod: { healBonus: 0.20, spdPct: 0.08 } },
  { id: 'syn_beast2', name: '百獣の群れ', cond: { type: 'race', key: 'beast', count: 2 }, desc: '獣2体: 全体会心ダメ+24% / ブレイク+20%', mod: { critDmg: 0.24, breakBonus: 0.20 } },
  { id: 'syn_machine2', name: '機工同期', cond: { type: 'race', key: 'machine', count: 2 }, desc: '機械2体: 全体DEF+18% / 貫通+10%', mod: { defPct: 0.18, penBonus: 0.10 } },

  // ロール戦術シナジー
  { id: 'syn_tactical4', name: '完璧戦列', cond: { type: 'distinctRoles', count: 4 }, desc: '4ロール以上: 全体与ダメ+10% / 被ダメ-8%', mod: { allDmg: 0.10, dmgReduce: 0.08 } }
];

// ===== やり込み育成1：刻印（5系統・Lv1〜10・無料切替） =====
export const ENGRAVINGS = [
  { id: 'eng_fury', name: '烈火の刻印', short: '攻型', desc: 'Lv毎にATK+4%・会心ダメ+3%', perLv: { atkPct: 0.04, critDmg: 0.03 } },
  { id: 'eng_bastion', name: '鉄壁の刻印', short: '防型', desc: 'Lv毎にDEF+5%・HP+4%', perLv: { defPct: 0.05, hpPct: 0.04 } },
  { id: 'eng_tempest', name: '疾風の刻印', short: '速型', desc: 'Lv毎にSPD+3%・会心率+1.5%', perLv: { spdPct: 0.03, critFlat: 1.5 } },
  { id: 'eng_hex', name: '呪縛の刻印', short: '異型', desc: 'Lv毎に異常命中+4%・貫通+2.5%', perLv: { accBonus: 0.04, penBonus: 0.025 } },
  { id: 'eng_grace', name: '慈愛の刻印', short: '癒型', desc: 'Lv毎に回復量+4.5%・HP+3.5%', perLv: { healBonus: 0.045, hpPct: 0.035 } }
];
export const ENGRAVING_MAP = Object.freeze(Object.fromEntries(ENGRAVINGS.map((e) => [e.id, e])));
export const MAX_ENGRAVING_LV = 10;

// ===== やり込み育成2：紋章（8種・2枠自由装着・Lv1〜5） =====
export const CRESTS = [
  { id: 'cr_atk', name: '覇王の紋章', desc: 'Lv毎にATK+5%', perLv: { atkPct: 0.05 } },
  { id: 'cr_def', name: '堅城の紋章', desc: 'Lv毎にDEF+6%・被ダメ-2%', perLv: { defPct: 0.06, dmgReduce: 0.02 } },
  { id: 'cr_spd', name: '流星の紋章', desc: 'Lv毎にSPD+4%・開始ATB+4%', perLv: { spdPct: 0.04, startAtb: 40 } },
  { id: 'cr_crit', name: '白刃の紋章', desc: 'Lv毎に会心率+3%・会心ダメ+5%', perLv: { critFlat: 3, critDmg: 0.05 } },
  { id: 'cr_boss', name: '巨神殺の紋章', desc: 'Lv毎にボス与ダメ+6%', perLv: { bossDmg: 0.06 } },
  { id: 'cr_pen', name: '貫徹の紋章', desc: 'Lv毎に防御貫通+5%', perLv: { penBonus: 0.05 } },
  { id: 'cr_acc', name: '封鎖の紋章', desc: 'Lv毎に異常命中+7%・ブレイク+6%', perLv: { accBonus: 0.07, breakBonus: 0.06 } },
  { id: 'cr_res', name: '浄化の紋章', desc: 'Lv毎に異常耐性+8%・HP+4%', perLv: { resBonus: 0.08, hpPct: 0.04 } }
];
export const CREST_MAP = Object.freeze(Object.fromEntries(CRESTS.map((c) => [c.id, c])));
export const MAX_CREST_LV = 5;

// ===== やり込み育成3：聖脈（分岐ツリー12ノード・無料リセット可） =====
export const SACRED_VEINS = [
  // 中心起点
  { id: 'v_root', name: '始原の脈', branch: '起点', req: null, cost: 1, desc: 'HP+8% / ATK+8% / DEF+8%', mod: { hpPct: 0.08, atkPct: 0.08, defPct: 0.08 } },
  // 殲滅脈 (3ノード)
  { id: 'v_off1', name: '殲滅脈Ⅰ', branch: '殲滅', req: 'v_root', cost: 2, desc: 'ATK+12%', mod: { atkPct: 0.12 } },
  { id: 'v_off2', name: '殲滅脈Ⅱ', branch: '殲滅', req: 'v_off1', cost: 3, desc: '会心率+10% / 会心ダメ+18%', mod: { critFlat: 10, critDmg: 0.18 } },
  { id: 'v_off3', name: '殲滅脈・極', branch: '殲滅', req: 'v_off2', cost: 5, desc: '防御貫通+16% / 与ダメ+14%', mod: { penBonus: 0.16, allDmg: 0.14 } },
  // 守護脈 (3ノード)
  { id: 'v_def1', name: '守護脈Ⅰ', branch: '守護', req: 'v_root', cost: 2, desc: 'HP+14% / DEF+12%', mod: { hpPct: 0.14, defPct: 0.12 } },
  { id: 'v_def2', name: '守護脈Ⅱ', branch: '守護', req: 'v_def1', cost: 3, desc: '被ダメ-10% / 回復+14%', mod: { dmgReduce: 0.10, healBonus: 0.14 } },
  { id: 'v_def3', name: '守護脈・極', branch: '守護', req: 'v_def2', cost: 5, desc: '開始時障壁20% / 異常耐性+22%', mod: { startShieldPct: 0.20, resBonus: 0.22 } },
  // 奇策脈 (3ノード)
  { id: 'v_tac1', name: '奇策脈Ⅰ', branch: '奇策', req: 'v_root', cost: 2, desc: 'SPD+10%', mod: { spdPct: 0.10 } },
  { id: 'v_tac2', name: '奇策脈Ⅱ', branch: '奇策', req: 'v_tac1', cost: 3, desc: '異常命中+20% / ブレイク+22%', mod: { accBonus: 0.20, breakBonus: 0.22 } },
  { id: 'v_tac3', name: '奇策脈・極', branch: '奇策', req: 'v_tac2', cost: 5, desc: '開始ATB+28% / 吸収+8%', mod: { startAtb: 280, lifeSteal: 0.08 } },
  // 統括ノード (2ノード：いずれかの上位取得で解放)
  { id: 'v_apex1', name: '星辰の要', branch: '極意', req: 'v_off2', cost: 4, desc: 'ボス与ダメ+18% / ATK+10%', mod: { bossDmg: 0.18, atkPct: 0.10 } },
  { id: 'v_apex2', name: '調和の要', branch: '極意', req: 'v_def2', cost: 4, desc: '毎行動HP5%回復 / DEF+10%', mod: { selfHealPct: 0.05, defPct: 0.10 } }
];
export const SACRED_VEIN_MAP = Object.freeze(Object.fromEntries(SACRED_VEINS.map((v) => [v.id, v])));

// ===== やり込み育成4：刺青（ハイリスク＆条件特化の個性契約8種） =====
export const TATTOOS = [
  { id: 'tat_none', name: '未刻印', short: 'なし', desc: '刺青を刻んでいない標準状態。', effect: {} },
  { id: 'tat_berserk', name: '背水の焔紋', short: '背水', desc: '被ダメ+15%の代償に、最終与ダメ+32%。', effect: { dmgTakenMul: 1.15, allDmg: 0.32 } },
  { id: 'tat_flash', name: '先手必勝紋', short: '先制', desc: '開始8秒間SPD+35%・ATK+25%（以降通常）。', effect: { earlyRush: true } },
  { id: 'tat_perfection', name: '完璧の刃紋', short: '満体', desc: 'HP80%以上の間、会心率+35%・会心ダメ+25%。', effect: { highHpCrit: true } },
  { id: 'tat_undying', name: '不屈の鼓動紋', short: '不屈', desc: 'HP40%以下の間、被ダメ-30%・毎行動HP12%再生。', effect: { lowHpFortress: true } },
  { id: 'tat_execution', name: '処刑人の牙紋', short: '処刑', desc: 'HP45%未満の敵への与ダメ+40%。', effect: { executeDmg: 0.40 } },
  { id: 'tat_breaker', name: '破城の鎖紋', short: '破城', desc: 'ブレイク削り+55%、崩壊中の敵へ与ダメ+30%。', effect: { breakBonus: 0.55, brokenAmp: 0.30 } },
  { id: 'tat_vow', name: '守護の聖誓紋', short: '聖誓', desc: '与ダメ-15%の代償に、防御+30%・回復量+35%。', effect: { allDmg: -0.15, defPct: 0.30, healBonus: 0.35 } }
];
export const TATTOO_MAP = Object.freeze(Object.fromEntries(TATTOOS.map((t) => [t.id, t])));

// ===== やり込み育成5：扉（扉Ⅰ〜扉Ⅴ：欠片＋扉の鍵で開放） =====
export const DOORS = [
  { stage: 1, roman: '扉Ⅰ', name: '扉Ⅰ・開眼', desc: 'Lv上限+10 / 全ステータス+10%', lvCap: 10, allStatPct: 0.10 },
  { stage: 2, roman: '扉Ⅱ', name: '扉Ⅱ・覚醒', desc: 'Lv上限+10 / 技倍率+12% / 愛用品解放', lvCap: 10, allStatPct: 0.10, skillMulAdd: 0.12, unlockKeepsake: true },
  { stage: 3, roman: '扉Ⅲ', name: '扉Ⅲ・双極', desc: 'Lv上限+10 / 汎用アビリティ枠+1（計2枠）', lvCap: 10, allStatPct: 0.12, extraGenericSlot: true },
  { stage: 4, roman: '扉Ⅳ', name: '扉Ⅳ・深化', desc: 'Lv上限+10 / 技倍率さらに+15% / 開始ATB+15%', lvCap: 10, allStatPct: 0.14, skillMulAdd: 0.15, startAtb: 150 },
  { stage: 5, roman: '扉Ⅴ', name: '扉Ⅴ・到達', desc: 'Lv上限+10 / 全能力+20% / 固有特性極致', lvCap: 10, allStatPct: 0.20, skillMulAdd: 0.18 }
];
