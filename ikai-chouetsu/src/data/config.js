(function (global) {
  'use strict';
  const NS = global.IKAI || (global.IKAI = Object.create(null));

  // 4つの異質界域（世界観混在の軸）
  const REALMS = {
    tech: {
      id: 'tech', name: '機工', fullName: '機工界域', en: 'MECH-CODE',
      color: '#38e8ff', soft: 'rgba(56,232,255,0.16)', motif: 'hex',
      desc: '高速演算と連撃・加速で戦場を制圧する機構文明。'
    },
    arcana: {
      id: 'arcana', name: '古儀', fullName: '古儀界域', en: 'ARCANA-LORE',
      color: '#e6b85c', soft: 'rgba(230,184,92,0.18)', motif: 'circle',
      desc: '星辰術と錬金結界により奥義回転と再生を高める魔導文明。'
    },
    yugen: {
      id: 'yugen', name: '幽玄', fullName: '幽玄界域', en: 'YUGEN-SEAL',
      color: '#ff4757', soft: 'rgba(255,71,87,0.18)', motif: 'diamond',
      desc: '居合の極み・会心の一閃と反撃・回避に秀でる陰陽文明。'
    },
    abyss: {
      id: 'abyss', name: '深淵', fullName: '深淵界域', en: 'ABYSS-VOID',
      color: '#b36bff', soft: 'rgba(179,107,255,0.18)', motif: 'prism',
      desc: '侵食・破砕・虚空追撃で敵の耐久を崩壊させる星海文明。'
    }
  };

  const ROLES = {
    vanguard: { id: 'vanguard', name: '先鋒', desc: '高い機動力と連続斬撃で前線を切り開く。' },
    striker:  { id: 'striker',  name: '殲滅', desc: '圧倒的な単体・範囲火力で敵軍を粉砕する。' },
    mystic:   { id: 'mystic',   name: '秘術', desc: '詠唱奥義と状態異常で戦況を一変させる。' },
    guardian: { id: 'guardian', name: '守護', desc: '堅牢な耐久と結界・反撃で味方を護り抜く。' },
    support:  { id: 'support',  name: '支援', desc: '回復・加速・乗算バフで編成全体を覚醒させる。' }
  };

  // 独立乗算の界域シナジー定義
  const REALM_SYNERGIES = [
    { realm: 'tech',   need: 2, label: '機工共鳴Ⅱ', atkMult: 1.25, spdMult: 1.15, desc: '攻撃×1.25 / 速度×1.15' },
    { realm: 'tech',   need: 4, label: '機工共鳴Ⅳ', atkMult: 1.85, spdMult: 1.35, desc: '攻撃×1.85 / 速度×1.35' },
    { realm: 'arcana', need: 2, label: '古儀共鳴Ⅱ', atkMult: 1.22, spMult:  1.25, desc: '攻撃×1.22 / SP獲得×1.25' },
    { realm: 'arcana', need: 4, label: '古儀共鳴Ⅳ', atkMult: 1.80, spMult:  1.55, desc: '攻撃×1.80 / SP獲得×1.55' },
    { realm: 'yugen',  need: 2, label: '幽玄共鳴Ⅱ', critAdd: 0.14, cdmgMult: 1.30, desc: '会心率+14% / 会心倍率×1.30' },
    { realm: 'yugen',  need: 4, label: '幽玄共鳴Ⅳ', critAdd: 0.28, cdmgMult: 1.85, desc: '会心率+28% / 会心倍率×1.85' },
    { realm: 'abyss',  need: 2, label: '深淵共鳴Ⅱ', atkMult: 1.30, dotMult: 1.40, desc: '攻撃×1.30 / 状態異常×1.40' },
    { realm: 'abyss',  need: 4, label: '深淵共鳴Ⅳ', atkMult: 2.05, dotMult: 2.20, desc: '攻撃×2.05 / 状態異常×2.20' }
  ];

  // 四界調和ボーナス（4界域すべてを編成に混ぜた時の世界観混在シナジー！）
  const HARMONY_SYNERGY = {
    label: '四界調和',
    atkMult: 1.65,
    hpMult: 1.50,
    spdMult: 1.18,
    dropMult: 1.35,
    desc: '全4界域を混成すると攻撃×1.65 / HP×1.50 / 速度×1.18 / 遺物獲得率×1.35'
  };

  // 3×3異界盤面の列効果（col: 0=後列, 1=中列, 2=前列）
  const BOARD_COLUMNS = [
    { col: 0, name: '後列', atkMult: 1.28, hpMult: 0.92, spdMult: 1.00, aggro: 0.65, desc: '攻撃×1.28・被弾低下' },
    { col: 1, name: '中列', atkMult: 1.12, hpMult: 1.10, spdMult: 1.16, aggro: 1.00, desc: '速度×1.16・攻防均衡' },
    { col: 2, name: '前列', atkMult: 1.00, hpMult: 1.38, spdMult: 1.00, aggro: 1.65, desc: 'HP×1.38・味方を庇護' }
  ];

  // 状態異常・強化バフ辞典
  const STATUSES = {
    poison:  { id: 'poison',  name: '毒',   type: 'debuff', color: '#8f4dff', desc: '毎秒HPを継続侵食する。重複すると威力が累積する。' },
    burn:    { id: 'burn',    name: '灼熱', type: 'debuff', color: '#ff6347', desc: '高熱の継続ダメージを与え、防御をわずかに溶かす。' },
    freeze:  { id: 'freeze',  name: '凍結', type: 'debuff', color: '#5be2ff', desc: '行動ゲージ進行を大きく減速させる。' },
    stun:    { id: 'stun',    name: '麻痺', type: 'debuff', color: '#f7d154', desc: '一時的に行動を完全停止させる。' },
    shatter: { id: 'shatter', name: '破砕', type: 'debuff', color: '#ff4757', desc: '被ダメージを1.45倍に増幅させる。' },
    shield:  { id: 'shield',  name: '結界', type: 'buff',   color: '#45d0ff', desc: 'ダメージを肩代わりする防護障壁を展開中。' },
    haste:   { id: 'haste',   name: '加速', type: 'buff',   color: '#38e8ff', desc: '行動速度と詠唱速度が1.35倍に上昇する。' },
    fury:    { id: 'fury',    name: '狂化', type: 'buff',   color: '#ff4757', desc: '攻撃力が1.45倍・会心率が上昇する。' },
    regen:   { id: 'regen',   name: '再生', type: 'buff',   color: '#3de09c', desc: '毎秒最大HPに応じた自動回復を行う。' },
    counter: { id: 'counter', name: '反撃', type: 'buff',   color: '#e6b85c', desc: '被弾時に即座に迎撃の一閃を返す構え。' }
  };

  // ガンビット戦術AI：条件と優先行動
  const GAMBIT_CONDITIONS = [
    { id: 'always',     label: '常時' },
    { id: 'sp_full',    label: 'SP満タン時' },
    { id: 'ally_low',   label: '味方HP50%未満' },
    { id: 'self_low',   label: '自身HP45%未満' },
    { id: 'boss',       label: '強敵・ボス戦' },
    { id: 'multi_3',    label: '敵3体以上' },
    { id: 'enemy_low',  label: '敵HP35%未満' },
    { id: 'no_buff',    label: '自身バフ無し' }
  ];

  const GAMBIT_ACTIONS = [
    { id: 'auto_smart',   label: '最適判断' },
    { id: 'ult_now',      label: '奥義を即解放' },
    { id: 'focus_boss',   label: '強敵を集中狙撃' },
    { id: 'focus_lowest', label: '瀕死敵を追撃' },
    { id: 'aoe_sweep',    label: '全体掃討優先' },
    { id: 'support_heal', label: '回復・結界優先' },
    { id: 'charge_guard', label: '反撃構え＋SP蓄積' }
  ];

  // 転生星盤（輪廻転生で得る「超越核」で恒久乗算を伸ばす）
  const REBIRTH_NODES = [
    { id: 'rb_atk',    name: '星辰火力増幅',   baseCost: 1, costGrowth: 1.55, maxLv: 50, effectPerLv: 0.45, mode: 'mult', desc: '全味方の最終攻撃力を独立乗算で強化（+45%/Lv）' },
    { id: 'rb_hp',     name: '境界耐久増幅',   baseCost: 1, costGrowth: 1.50, maxLv: 50, effectPerLv: 0.45, mode: 'mult', desc: '全味方の最終最大HPを独立乗算で強化（+45%/Lv）' },
    { id: 'rb_gold',   name: '黄金錬成効率',   baseCost: 1, costGrowth: 1.60, maxLv: 40, effectPerLv: 0.55, mode: 'mult', desc: '戦闘と放置で得る金貨獲得量を大幅増幅（+55%/Lv）' },
    { id: 'rb_gem',    name: '星晶共鳴採掘',   baseCost: 2, costGrowth: 1.70, maxLv: 30, effectPerLv: 0.35, mode: 'mult', desc: '召喚用の星晶獲得量を乗算増加（+35%/Lv）' },
    { id: 'rb_spd',    name: '時空加速機構',   baseCost: 2, costGrowth: 1.85, maxLv: 20, effectPerLv: 0.08, mode: 'add',  desc: '全味方の行動速度を恒久強化（+8%/Lv）' },
    { id: 'rb_crit',   name: '必殺会心回路',   baseCost: 2, costGrowth: 1.75, maxLv: 25, effectPerLv: 0.25, mode: 'mult', desc: '会心ダメージ倍率を独立乗算強化（+25%/Lv）' },
    { id: 'rb_drop',   name: '神話遺物引寄',   baseCost: 3, costGrowth: 1.90, maxLv: 20, effectPerLv: 0.20, mode: 'add',  desc: '高レア遺物の出現率とアイテムレベルを底上げ（+20%/Lv）' },
    { id: 'rb_sp',     name: '奥義連鎖循環',   baseCost: 3, costGrowth: 1.85, maxLv: 20, effectPerLv: 0.15, mode: 'add',  desc: '全味方のSP獲得効率を強化し奥義回転を高速化（+15%/Lv）' },
    { id: 'rb_syn',    name: '四界融合極致',   baseCost: 4, costGrowth: 2.00, maxLv: 15, effectPerLv: 0.30, mode: 'add',  desc: '界域シナジーと盤面隣接リンクの倍率を強化（+30%/Lv）' },
    { id: 'rb_exp',    name: '深層跳躍装置',   baseCost: 5, costGrowth: 2.10, maxLv: 15, effectPerLv: 1,    mode: 'flat', desc: '転生後の初期開始層を+3層ずつ引き上げる（高速周回）' },
    { id: 'rb_core',   name: '輪廻核増幅炉',   baseCost: 4, costGrowth: 1.95, maxLv: 25, effectPerLv: 0.40, mode: 'mult', desc: '次回輪廻転生時に獲得する超越核を増加（+40%/Lv）' },
    { id: 'rb_off',    name: '無休観測記録',   baseCost: 3, costGrowth: 1.80, maxLv: 20, effectPerLv: 0.25, mode: 'add',  desc: 'アプリ閉鎖中の自動踏破報酬効率を強化（+25%/Lv）' }
  ];

  // 純粋やり込みマイルストーン実績（デイリー・週課ゼロ！完全永続達成＆報酬）
  const ACHIEVEMENTS = [
    { id: 'ach_kill_10',   name: '初陣の観測者',     desc: '敵を累計10体撃破する',       stat: 'totalKills',     target: 10,    rewardGem: 300,  bonusAtk: 0.05 },
    { id: 'ach_kill_100',  name: '百戦の統括者',     desc: '敵を累計100体撃破する',      stat: 'totalKills',     target: 100,   rewardGem: 600,  bonusAtk: 0.10 },
    { id: 'ach_kill_1000', name: '千界の掃討者',     desc: '敵を累計1,000体撃破する',    stat: 'totalKills',     target: 1000,  rewardGem: 1500, bonusAtk: 0.20 },
    { id: 'ach_floor_10',  name: '境界の踏破者',     desc: '到達最高層10層を達成',       stat: 'maxFloor',       target: 10,    rewardGem: 500,  bonusAtk: 0.08 },
    { id: 'ach_floor_30',  name: '二界制覇',         desc: '到達最高層30層を達成',       stat: 'maxFloor',       target: 30,    rewardGem: 900,  bonusAtk: 0.15 },
    { id: 'ach_floor_60',  name: '三界制覇',         desc: '到達最高層60層を達成',       stat: 'maxFloor',       target: 60,    rewardGem: 1400, bonusAtk: 0.25 },
    { id: 'ach_floor_100', name: '深淵への門',       desc: '到達最高層100層を達成',      stat: 'maxFloor',       target: 100,   rewardGem: 3000, bonusAtk: 0.45 },
    { id: 'ach_floor_200', name: '無限深層の覇者',   desc: '到達最高層200層を達成',      stat: 'maxFloor',       target: 200,   rewardGem: 5000, bonusAtk: 0.80 },
    { id: 'ach_char_8',    name: '共鳴の集結',       desc: 'キャラクターを8体収集',      stat: 'unlockedChars',  target: 8,     rewardGem: 400,  bonusAtk: 0.10 },
    { id: 'ach_char_16',   name: '境界の群星',       desc: 'キャラクターを16体収集',     stat: 'unlockedChars',  target: 16,    rewardGem: 1000, bonusAtk: 0.20 },
    { id: 'ach_char_24',   name: '全星系譜完遂',     desc: '全24キャラクターを収集',     stat: 'unlockedChars',  target: 24,    rewardGem: 3000, bonusAtk: 0.50 },
    { id: 'ach_relic_20',  name: '遺物収集家',       desc: '遺物を累計20個獲得',         stat: 'totalRelics',    target: 20,    rewardGem: 400,  bonusAtk: 0.08 },
    { id: 'ach_relic_100', name: '古器鑑定の極み',   desc: '遺物を累計100個獲得',        stat: 'totalRelics',    target: 100,   rewardGem: 1200, bonusAtk: 0.18 },
    { id: 'ach_craft_5',   name: '錬成技師',         desc: '遺物錬成を5回実施',          stat: 'totalCrafts',    target: 5,     rewardGem: 500,  bonusAtk: 0.10 },
    { id: 'ach_rb_1',      name: '最初の輪廻',       desc: '輪廻転生を1回実行',          stat: 'rebirthCount',   target: 1,     rewardGem: 800,  bonusAtk: 0.20 },
    { id: 'ach_rb_5',      name: '螺旋の超越者',     desc: '輪廻転生を5回実行',          stat: 'rebirthCount',   target: 5,     rewardGem: 2000, bonusAtk: 0.45 },
    { id: 'ach_dmg_1m',    name: '百万の一撃',       desc: '単発ダメージ1M以上を記録',   stat: 'maxHit',         target: 1e6,   rewardGem: 700,  bonusAtk: 0.15 },
    { id: 'ach_dmg_1b',    name: '十億の崩壊',       desc: '単発ダメージ1B以上を記録',   stat: 'maxHit',         target: 1e9,   rewardGem: 1500, bonusAtk: 0.30 },
    { id: 'ach_dmg_1t',    name: '兆の彼方へ',       desc: '単発ダメージ1T以上を記録',   stat: 'maxHit',         target: 1e12,  rewardGem: 3500, bonusAtk: 0.65 },
    { id: 'ach_summon_50', name: '星盤観測の達人',   desc: '観測召喚を累計50回実行',     stat: 'totalSummons',   target: 50,    rewardGem: 800,  bonusAtk: 0.12 }
  ];

  // 深層変異ルール（階層ごとに変化する環境法則）
  const MUTATORS = [
    { id: 'none',        name: '静穏空間',   desc: '特別な変異なし。標準の法則で戦闘進行。',       enemyHp: 1.0, enemyAtk: 1.0, reward: 1.0 },
    { id: 'overclock',   name: '過給領域',   desc: '敵味方すべての行動速度が1.25倍に加速。報酬×1.2', enemyHp: 1.0, enemyAtk: 1.1, reward: 1.2, hasteAll: true },
    { id: 'iron_veil',   name: '重装甲界',   desc: '敵の耐久が1.35倍。破砕・状態異常が有効。報酬×1.3', enemyHp: 1.35, enemyAtk: 1.0, reward: 1.3 },
    { id: 'crimson_fog', name: '朱霧暴走',   desc: '敵攻撃1.25倍だが、味方の会心倍率も+40%。報酬×1.35', enemyHp: 1.1, enemyAtk: 1.25, reward: 1.35, playerCdmg: 0.4 },
    { id: 'mana_surge',  name: '霊脈奔流',   desc: 'SP蓄積が1.5倍に増大し奥義が飛び交う。報酬×1.25', enemyHp: 1.15, enemyAtk: 1.1, reward: 1.25, spBoost: 1.5 },
    { id: 'void_echo',   name: '虚空反響',   desc: '敵が強化されるが遺物獲得率が大幅上昇。報酬×1.5', enemyHp: 1.45, enemyAtk: 1.2, reward: 1.5, dropBoost: 1.6 }
  ];

  const TABS = [
    { id: 'battle',    num: '01', label: '戦況', en: 'LIVE BATTLE' },
    { id: 'formation', num: '02', label: '編成', en: '3x3 MATRIX' },
    { id: 'growth',    num: '03', label: '育成', en: 'EVOLUTION' },
    { id: 'relic',     num: '04', label: '遺物', en: 'ARTIFACTS' },
    { id: 'summon',    num: '05', label: '召喚', en: 'OBSERVATION' },
    { id: 'depths',    num: '06', label: '深層', en: 'REALM DEPTHS' },
    { id: 'codex',     num: '07', label: '図鑑', en: 'ARCHIVE' }
  ];

  const THEMES = [
    { id: 'fusion',    name: '境界融合', desc: '深淵ダーク×4界域カラー×鋭角意匠' },
    { id: 'parchment', name: '古文書計器', desc: '羊皮紙生成り×墨茶×朱印計器線' },
    { id: 'crimson',   name: '漆黒朱印', desc: '漆黒×純白×鮮烈な朱と金の極限対比' }
  ];

  NS.Config = Object.freeze({
    REALMS,
    ROLES,
    REALM_SYNERGIES,
    HARMONY_SYNERGY,
    BOARD_COLUMNS,
    STATUSES,
    GAMBIT_CONDITIONS,
    GAMBIT_ACTIONS,
    REBIRTH_NODES,
    ACHIEVEMENTS,
    MUTATORS,
    TABS,
    THEMES
  });
})(window);
