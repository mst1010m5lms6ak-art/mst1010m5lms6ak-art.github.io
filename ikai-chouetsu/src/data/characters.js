(function (global) {
  'use strict';
  const NS = global.IKAI || (global.IKAI = Object.create(null));

  // 全24体の個性豊かなカタカナキャラクター（違和感のない洗練名・2〜5文字で省略ゼロ）
  // 初期解放4体（4界域各1体）＋召喚・踏破で全24体コンプリート可能
  const CHARACTERS = [
    // ==================== 機工界域（6体） ====================
    {
      id: 'kronos', name: 'クロノス', title: '刻限演算機', realm: 'tech', role: 'vanguard', rarity: 5, starter: true,
      baseHp: 1180, baseAtk: 158, baseSpd: 1.28, baseCrit: 0.20, baseCdmg: 1.75,
      emblem: { outer: 'hex', inner: 'clock', spokes: 6, accent: '#38e8ff' },
      skill: { name: 'クロノ斬撃', mult: 1.25, hits: 2, target: 'single', status: 'haste', statusTarget: 'self', chance: 0.35 },
      ult:   { name: '時空加速解放', mult: 3.10, hits: 3, target: 'all', status: 'haste', statusTarget: 'allies', desc: '敵全体へ3連撃を放ち、味方全体に加速を付与する。' },
      passive: { name: '秒針同期', desc: '自身の行動ごとに攻撃力が+6%累積（最大+60%）。', type: 'ramp_atk', val: 0.06 }
    },
    {
      id: 'sigma', name: 'シグマ', title: '収束砲台', realm: 'tech', role: 'striker', rarity: 4, starter: false,
      baseHp: 940, baseAtk: 185, baseSpd: 1.12, baseCrit: 0.24, baseCdmg: 1.90,
      emblem: { outer: 'hex', inner: 'crosshair', spokes: 4, accent: '#53f3ff' },
      skill: { name: '収束レーザー', mult: 1.45, hits: 1, target: 'single', status: 'shatter', statusTarget: 'enemy', chance: 0.30 },
      ult:   { name: '軌道衛星砲撃', mult: 4.40, hits: 2, target: 'all', status: 'shatter', statusTarget: 'enemy', desc: '敵全体へ超高出力砲撃を浴びせ破砕状態にする。' },
      passive: { name: '照準補正', desc: '破砕状態の敵へ与えるダメージが×1.45に上昇。', type: 'bonus_shatter', val: 1.45 }
    },
    {
      id: 'zeros', name: 'ゼロス', title: '零式守護核', realm: 'tech', role: 'guardian', rarity: 4, starter: false,
      baseHp: 1750, baseAtk: 112, baseSpd: 0.96, baseCrit: 0.12, baseCdmg: 1.50,
      emblem: { outer: 'hex', inner: 'shield', spokes: 6, accent: '#2cc8e8' },
      skill: { name: '電磁衝撃波', mult: 1.10, hits: 1, target: 'single', status: 'stun', statusTarget: 'enemy', chance: 0.22 },
      ult:   { name: '絶対防衛網', mult: 1.80, hits: 1, target: 'all', status: 'shield', statusTarget: 'allies', desc: '味方全員へ最大HP35%分の強固な結界を展開する。' },
      passive: { name: '装甲再構成', desc: '結界展開中、自身の被ダメージを30%軽減。', type: 'shield_dr', val: 0.30 }
    },
    {
      id: 'kanon', name: 'カノン', title: '並列支援機', realm: 'tech', role: 'support', rarity: 3, starter: false,
      baseHp: 1120, baseAtk: 122, baseSpd: 1.24, baseCrit: 0.14, baseCdmg: 1.55,
      emblem: { outer: 'hex', inner: 'orbit', spokes: 3, accent: '#75f5ff' },
      skill: { name: 'ナノ修復波', mult: 0.95, hits: 1, target: 'single', healAllies: 0.10 },
      ult:   { name: '並列演算支援', mult: 1.40, hits: 1, target: 'all', healAllies: 0.24, spAllies: 30, desc: '味方全員を回復し、全員のSPを+30加速供給する。' },
      passive: { name: '最適化配線', desc: '編成全員のSP獲得効率が+18%上昇。', type: 'party_sp', val: 0.18 }
    },
    {
      id: 'ark', name: 'アーク', title: '電弧処刑機', realm: 'tech', role: 'mystic', rarity: 5, starter: false,
      baseHp: 1020, baseAtk: 196, baseSpd: 1.18, baseCrit: 0.22, baseCdmg: 1.85,
      emblem: { outer: 'hex', inner: 'lightning', spokes: 8, accent: '#00d9ff' },
      skill: { name: '連鎖電撃', mult: 1.15, hits: 2, target: 'random2', status: 'stun', statusTarget: 'enemy', chance: 0.20 },
      ult:   { name: '雷霆演算嵐', mult: 3.90, hits: 4, target: 'all', status: 'stun', statusTarget: 'enemy', desc: '敵全体へ4連電弧を落とし高確率で麻痺させる。' },
      passive: { name: '過電流連鎖', desc: '麻痺または凍結中の敵に対し追加の電撃追撃を行う。', type: 'follow_cc', val: 0.65 }
    },
    {
      id: 'vega', name: 'ヴェガ', title: '織星観測機', realm: 'tech', role: 'vanguard', rarity: 3, starter: false,
      baseHp: 1060, baseAtk: 144, baseSpd: 1.32, baseCrit: 0.22, baseCdmg: 1.70,
      emblem: { outer: 'hex', inner: 'star4', spokes: 4, accent: '#62e0ff' },
      skill: { name: '光速穿孔', mult: 1.20, hits: 2, target: 'single' },
      ult:   { name: '超高速連閃', mult: 3.30, hits: 5, target: 'single', desc: '単体へ目にも留まらぬ5連穿孔を叩き込む。' },
      passive: { name: '加速慣性', desc: '通常攻撃が30%の確率でもう1回即時追撃する。', type: 'extra_hit', val: 0.30 }
    },

    // ==================== 古儀界域（6体） ====================
    {
      id: 'celes', name: 'セレス', title: '星辰大導師', realm: 'arcana', role: 'mystic', rarity: 5, starter: true,
      baseHp: 1040, baseAtk: 176, baseSpd: 1.08, baseCrit: 0.18, baseCdmg: 1.80,
      emblem: { outer: 'circle', inner: 'astrolabe', spokes: 8, accent: '#e6b85c' },
      skill: { name: '星光弾', mult: 1.30, hits: 1, target: 'single', status: 'burn', statusTarget: 'enemy', chance: 0.40 },
      ult:   { name: '天球儀墜落', mult: 4.10, hits: 2, target: 'all', status: 'burn', statusTarget: 'enemy', desc: '黄金の星辰陣を詠唱し敵全体に灼熱の天球を落とす。' },
      passive: { name: '大魔導共鳴', desc: '味方が奥義を発動するたび自身のSPが+16回復する。', type: 'sp_on_ally_ult', val: 16 }
    },
    {
      id: 'lumina', name: 'ルミナ', title: '聖灯錬金師', realm: 'arcana', role: 'support', rarity: 4, starter: false,
      baseHp: 1220, baseAtk: 128, baseSpd: 1.10, baseCrit: 0.14, baseCdmg: 1.55,
      emblem: { outer: 'circle', inner: 'sun', spokes: 12, accent: '#ffd670' },
      skill: { name: '聖杯の雫', mult: 0.90, hits: 1, target: 'single', healAllies: 0.12, status: 'regen', statusTarget: 'allies', chance: 0.45 },
      ult:   { name: '黄金再生聖域', mult: 1.50, hits: 1, target: 'all', healAllies: 0.38, status: 'regen', statusTarget: 'allies', desc: '味方全体を大回復し、継続再生の聖域を展開する。' },
      passive: { name: '慈愛の灯火', desc: '味方全員の最大HPが+20%上昇し回復効果を高める。', type: 'party_hp', val: 0.20 }
    },
    {
      id: 'elpis', name: 'エルピス', title: '希望の書記官', realm: 'arcana', role: 'support', rarity: 5, starter: false,
      baseHp: 1180, baseAtk: 150, baseSpd: 1.15, baseCrit: 0.16, baseCdmg: 1.65,
      emblem: { outer: 'circle', inner: 'chalice', spokes: 6, accent: '#f3cb74' },
      skill: { name: '祝福の聖句', mult: 1.05, hits: 1, target: 'single', status: 'fury', statusTarget: 'allies', chance: 0.35 },
      ult:   { name: '創世法典朗読', mult: 2.20, hits: 1, target: 'all', status: 'fury', statusTarget: 'allies', healAllies: 0.22, desc: '味方全員へ狂化と回復を与え火力を爆発させる。' },
      passive: { name: '黄金比の祝福', desc: '編成全員の攻撃力を乗算で+22%底上げする。', type: 'party_atk', val: 0.22 }
    },
    {
      id: 'solaris', name: 'ソラリス', title: '紅蓮太陽騎士', realm: 'arcana', role: 'striker', rarity: 5, starter: false,
      baseHp: 1260, baseAtk: 204, baseSpd: 1.06, baseCrit: 0.25, baseCdmg: 1.95,
      emblem: { outer: 'circle', inner: 'crown', spokes: 10, accent: '#ffae42' },
      skill: { name: '太陽剣閃', mult: 1.48, hits: 1, target: 'single', status: 'burn', statusTarget: 'enemy', chance: 0.50 },
      ult:   { name: '白昼超新星', mult: 4.85, hits: 2, target: 'all', status: 'burn', statusTarget: 'enemy', desc: '灼熱を纏う太陽の閃光で敵全体を焼き払う。' },
      passive: { name: '太陽炎上', desc: '灼熱状態の敵に対する与ダメージが×1.50に増幅。', type: 'bonus_burn', val: 1.50 }
    },
    {
      id: 'beryl', name: 'ベリル', title: '翠玉結界師', realm: 'arcana', role: 'guardian', rarity: 3, starter: false,
      baseHp: 1680, baseAtk: 114, baseSpd: 0.98, baseCrit: 0.12, baseCdmg: 1.50,
      emblem: { outer: 'circle', inner: 'gem', spokes: 6, accent: '#d8b468' },
      skill: { name: '結晶盾撃', mult: 1.12, hits: 1, target: 'single', status: 'shield', statusTarget: 'self', chance: 0.55 },
      ult:   { name: '翠玉方陣', mult: 2.00, hits: 1, target: 'all', status: 'shield', statusTarget: 'allies', desc: '強固な結晶方陣を張り味方全員の被弾を吸収する。' },
      passive: { name: '守護の誓約', desc: '戦闘開始時に味方全員へ結界を自動付与する。', type: 'start_shield', val: 0.22 }
    },
    {
      id: 'aurora', name: 'オーロラ', title: '極光詠唱者', realm: 'arcana', role: 'mystic', rarity: 4, starter: false,
      baseHp: 1010, baseAtk: 172, baseSpd: 1.14, baseCrit: 0.20, baseCdmg: 1.80,
      emblem: { outer: 'circle', inner: 'wave', spokes: 8, accent: '#e9cf8a' },
      skill: { name: '極光氷柱', mult: 1.25, hits: 1, target: 'random2', status: 'freeze', statusTarget: 'enemy', chance: 0.35 },
      ult:   { name: '永劫氷河詠唱', mult: 3.65, hits: 3, target: 'all', status: 'freeze', statusTarget: 'enemy', desc: '極光の冷気で敵全体を凍結させ行動を封じる。' },
      passive: { name: '寒波共鳴', desc: '敵が凍結するたび味方全体のSPを+8回復する。', type: 'sp_on_cc', val: 8 }
    },

    // ==================== 幽玄界域（6体） ====================
    {
      id: 'kagura', name: 'カグラ', title: '朱印剣巫', realm: 'yugen', role: 'striker', rarity: 5, starter: true,
      baseHp: 1080, baseAtk: 186, baseSpd: 1.26, baseCrit: 0.30, baseCdmg: 2.05,
      emblem: { outer: 'diamond', inner: 'torii', spokes: 4, accent: '#ff4757' },
      skill: { name: '朱桜一閃', mult: 1.42, hits: 2, target: 'single', status: 'fury', statusTarget: 'self', chance: 0.30 },
      ult:   { name: '幽玄神楽・絶', mult: 4.90, hits: 4, target: 'single', desc: '敵1体へ必殺の四連居合を叩き込み大爆発を起こす。' },
      passive: { name: '神楽の極意', desc: '会心発生時、自身のSPを+14追加獲得し連発する。', type: 'sp_on_crit', val: 14 }
    },
    {
      id: 'mikazuki', name: 'ミカヅキ', title: '三日月剣客', realm: 'yugen', role: 'vanguard', rarity: 4, starter: false,
      baseHp: 1150, baseAtk: 168, baseSpd: 1.30, baseCrit: 0.28, baseCdmg: 1.95,
      emblem: { outer: 'diamond', inner: 'crescent', spokes: 4, accent: '#ff6b7a' },
      skill: { name: '月影斬', mult: 1.32, hits: 1, target: 'single', status: 'counter', statusTarget: 'self', chance: 0.45 },
      ult:   { name: '朧月乱舞', mult: 3.70, hits: 3, target: 'all', status: 'counter', statusTarget: 'self', desc: '敵全体を三日月弧で薙ぎ払い反撃構えに入る。' },
      passive: { name: '見切り反撃', desc: '攻撃を回避または反撃発動時、1.5倍威力で切り返す。', type: 'counter_boost', val: 1.50 }
    },
    {
      id: 'oboro', name: 'オボロ', title: '霧隠忍筆', realm: 'yugen', role: 'vanguard', rarity: 4, starter: false,
      baseHp: 990, baseAtk: 174, baseSpd: 1.38, baseCrit: 0.32, baseCdmg: 2.00,
      emblem: { outer: 'diamond', inner: 'shuriken', spokes: 6, accent: '#ff3850' },
      skill: { name: '墨影飛刃', mult: 1.18, hits: 2, target: 'random2', status: 'poison', statusTarget: 'enemy', chance: 0.35 },
      ult:   { name: '幽霧分身滅殺', mult: 4.20, hits: 6, target: 'random_all', desc: '分身と共に6連の必殺斬撃を戦場全体へ降り注ぐ。' },
      passive: { name: '霧身回避', desc: '自身の回避率+22%。回避成功時に即時反撃する。', type: 'evade', val: 0.22 }
    },
    {
      id: 'hakuya', name: 'ハクヤ', title: '白夜陰陽師', realm: 'yugen', role: 'mystic', rarity: 5, starter: false,
      baseHp: 1090, baseAtk: 192, baseSpd: 1.16, baseCrit: 0.26, baseCdmg: 1.95,
      emblem: { outer: 'diamond', inner: 'talisman', spokes: 8, accent: '#ff5e6c' },
      skill: { name: '朱符呪縛', mult: 1.30, hits: 1, target: 'single', status: 'shatter', statusTarget: 'enemy', chance: 0.45 },
      ult:   { name: '百鬼封滅陣', mult: 4.35, hits: 3, target: 'all', status: 'shatter', statusTarget: 'enemy', desc: '巨大な朱印結界を展開し敵全体の防御を砕く。' },
      passive: { name: '陰陽相生', desc: '編成全員の会心ダメージを+35%底上げする。', type: 'party_cdmg', val: 0.35 }
    },
    {
      id: 'ryuga', name: 'リュウガ', title: '龍牙鉄壁', realm: 'yugen', role: 'guardian', rarity: 4, starter: false,
      baseHp: 1840, baseAtk: 132, baseSpd: 1.00, baseCrit: 0.18, baseCdmg: 1.70,
      emblem: { outer: 'diamond', inner: 'fang', spokes: 4, accent: '#e83a4d' },
      skill: { name: '龍牙砕', mult: 1.25, hits: 1, target: 'single', status: 'counter', statusTarget: 'self', chance: 0.60 },
      ult:   { name: '逆鱗覇気', mult: 2.90, hits: 2, target: 'all', status: 'counter', statusTarget: 'allies', desc: '味方全員へ反撃構えを付与し敵軍を圧倒する。' },
      passive: { name: '金剛不壊', desc: '被弾するたび自身の攻撃力が+8%累積し反撃が強大化。', type: 'ramp_on_hit', val: 0.08 }
    },
    {
      id: 'shion', name: 'シオン', title: '紫苑琴奏者', realm: 'yugen', role: 'support', rarity: 3, starter: false,
      baseHp: 1140, baseAtk: 126, baseSpd: 1.20, baseCrit: 0.20, baseCdmg: 1.65,
      emblem: { outer: 'diamond', inner: 'strings', spokes: 6, accent: '#ff7d8a' },
      skill: { name: '鎮魂の調べ', mult: 0.95, hits: 1, target: 'single', healAllies: 0.11 },
      ult:   { name: '戦神楽奉納', mult: 1.60, hits: 1, target: 'all', status: 'fury', statusTarget: 'allies', status2: 'haste', desc: '味方全員に狂化と加速を同時付与する。' },
      passive: { name: '響命旋律', desc: '編成全員の会心率が+10%上昇する。', type: 'party_crit', val: 0.10 }
    },

    // ==================== 深淵界域（6体） ====================
    {
      id: 'valkia', name: 'ヴァルキア', title: '虚空戦乙女', realm: 'abyss', role: 'guardian', rarity: 5, starter: true,
      baseHp: 1680, baseAtk: 146, baseSpd: 1.04, baseCrit: 0.18, baseCdmg: 1.75,
      emblem: { outer: 'prism', inner: 'wing', spokes: 6, accent: '#b36bff' },
      skill: { name: '虚空槍突', mult: 1.28, hits: 1, target: 'single', status: 'shatter', statusTarget: 'enemy', chance: 0.35 },
      ult:   { name: '星海防衛槍陣', mult: 3.10, hits: 2, target: 'all', status: 'shield', statusTarget: 'allies', desc: '敵全体を切り裂きつつ味方全員に虚空結界を張る。' },
      passive: { name: '境界守護者', desc: '自身が前列にいる時、味方全体の被ダメージを18%軽減。', type: 'front_aura', val: 0.18 }
    },
    {
      id: 'astra', name: 'アストラ', title: '星骸魔女', realm: 'abyss', role: 'mystic', rarity: 5, starter: false,
      baseHp: 980, baseAtk: 210, baseSpd: 1.12, baseCrit: 0.22, baseCdmg: 1.90,
      emblem: { outer: 'prism', inner: 'eye', spokes: 8, accent: '#c98aff' },
      skill: { name: '深淵侵食', mult: 1.25, hits: 1, target: 'random2', status: 'poison', statusTarget: 'enemy', chance: 0.65 },
      ult:   { name: '星雲崩壊儀式', mult: 4.55, hits: 3, target: 'all', status: 'poison', statusTarget: 'enemy', desc: '敵全体へ猛毒と虚空崩壊を降らせ持続ダメージを起爆。' },
      passive: { name: '侵食爆発', desc: '毒状態の敵へ与えるダメージが×1.55に増幅される。', type: 'bonus_poison', val: 1.55 }
    },
    {
      id: 'levia', name: 'レヴィア', title: '深海海嘯核', realm: 'abyss', role: 'striker', rarity: 4, starter: false,
      baseHp: 1210, baseAtk: 182, baseSpd: 1.08, baseCrit: 0.20, baseCdmg: 1.85,
      emblem: { outer: 'prism', inner: 'vortex', spokes: 6, accent: '#9955ff' },
      skill: { name: '深淵圧殺', mult: 1.40, hits: 1, target: 'single', status: 'freeze', statusTarget: 'enemy', chance: 0.28 },
      ult:   { name: '虚無海嘯', mult: 4.25, hits: 2, target: 'all', status: 'freeze', statusTarget: 'enemy', desc: '深海の重圧波で敵全体を押し潰し凍結させる。' },
      passive: { name: '重圧適応', desc: 'HPが50%以上の敵に対してダメージ×1.35。', type: 'bonus_high_hp', val: 1.35 }
    },
    {
      id: 'ignis', name: 'イグニス', title: '黒炎殲滅核', realm: 'abyss', role: 'striker', rarity: 5, starter: false,
      baseHp: 1050, baseAtk: 222, baseSpd: 1.14, baseCrit: 0.28, baseCdmg: 2.10,
      emblem: { outer: 'prism', inner: 'flame', spokes: 8, accent: '#d65cff' },
      skill: { name: '黒炎斬', mult: 1.50, hits: 1, target: 'single', status: 'burn', statusTarget: 'enemy', chance: 0.55 },
      ult:   { name: '終末黒炎柱', mult: 5.40, hits: 2, target: 'single', status: 'burn', statusTarget: 'enemy', desc: '単体へ桁違いの黒炎柱を落とし周辺へ余波を広げる。' },
      passive: { name: '滅尽の炎', desc: '敵撃破時、即座にSP+45を獲得し連続奥義へ繋ぐ。', type: 'sp_on_kill', val: 45 }
    },
    {
      id: 'nox', name: 'ノクス', title: '常闇観測者', realm: 'abyss', role: 'support', rarity: 4, starter: false,
      baseHp: 1180, baseAtk: 145, baseSpd: 1.22, baseCrit: 0.18, baseCdmg: 1.70,
      emblem: { outer: 'prism', inner: 'eclipse', spokes: 6, accent: '#8c4dff' },
      skill: { name: '闇の帳', mult: 1.15, hits: 1, target: 'single', status: 'poison', statusTarget: 'enemy', chance: 0.45 },
      ult:   { name: '永夜減衰領域', mult: 2.60, hits: 1, target: 'all', status: 'shatter', statusTarget: 'enemy', status2: 'poison', desc: '敵全体に破砕と毒を同時付与し被ダメを劇増させる。' },
      passive: { name: '深淵増幅', desc: '敵が持つ状態異常1種につき味方全体の与ダメ+18%。', type: 'party_debuff_scale', val: 0.18 }
    },
    {
      id: 'nebula', name: 'ネビュラ', title: '星霧無限核', realm: 'abyss', role: 'mystic', rarity: 5, starter: false,
      baseHp: 1120, baseAtk: 205, baseSpd: 1.18, baseCrit: 0.24, baseCdmg: 1.95,
      emblem: { outer: 'prism', inner: 'spiral', spokes: 10, accent: '#df80ff' },
      skill: { name: '星塵連弾', mult: 1.10, hits: 3, target: 'random_all' },
      ult:   { name: '銀河収束崩壊', mult: 4.70, hits: 5, target: 'all', desc: '敵全体へ星霧の5連崩壊波を放つ超広域奥義。' },
      passive: { name: '無限膨張', desc: '現在の到達層が深いほど自身の攻撃力が指数的に強化。', type: 'floor_scale', val: 0.015 }
    }
  ];

  const CHAR_MAP = Object.create(null);
  for (let i = 0; i < CHARACTERS.length; i++) CHAR_MAP[CHARACTERS[i].id] = CHARACTERS[i];

  NS.Characters = Object.freeze({
    LIST: CHARACTERS,
    MAP: CHAR_MAP,
    get(id) { return CHAR_MAP[id] || null; }
  });
})(window);
