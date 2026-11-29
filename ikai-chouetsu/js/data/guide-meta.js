'use strict';

// =========================================================================
// 実績24項目・星図盤（昇華永続強化12ノード）・自然な世界観ガイド辞典
// =========================================================================

export const STAR_MAP_NODES = [
  { id: 'sm_atk', name: '紅蓮の刃星', maxLv: 10, baseCost: 1, desc: '全仲間の攻撃力 +12%/Lv', stat: 'atkPct', perLv: 12 },
  { id: 'sm_hp', name: '翠玉の命星', maxLv: 10, baseCost: 1, desc: '全仲間の最大HP +14%/Lv', stat: 'hpPct', perLv: 14 },
  { id: 'sm_def', name: '鋼鉄の盾星', maxLv: 10, baseCost: 1, desc: '全仲間の防御力 +12%/Lv', stat: 'defPct', perLv: 12 },
  { id: 'sm_spd', name: '迅雷の刻星', maxLv: 8, baseCost: 2, desc: '全仲間の行動速度 +5%/Lv', stat: 'spdPct', perLv: 5 },
  { id: 'sm_crit', name: '鋭眼の貫星', maxLv: 8, baseCost: 2, desc: '全仲間の会心率 +3%/Lv・会心倍 +8%/Lv', stat: 'critPack', perLv: 1 },
  { id: 'sm_ult', name: '臨界の冠星', maxLv: 8, baseCost: 2, desc: '臨界ゲージ獲得 +10%/Lv', stat: 'ultGainPct', perLv: 10 },
  { id: 'sm_crystal', name: '霊晶の鉱星', maxLv: 10, baseCost: 1, desc: '霊晶獲得量 +20%/Lv', stat: 'crystalPct', perLv: 20 },
  { id: 'sm_dust', name: '星屑の流星', maxLv: 10, baseCost: 1, desc: '星屑獲得量 +20%/Lv', stat: 'dustPct', perLv: 20 },
  { id: 'sm_drop', name: '秘宝の導星', maxLv: 6, baseCost: 2, desc: '遺物ドロップ率＆高レア率 +12%/Lv', stat: 'dropPct', perLv: 12 },
  { id: 'sm_shield', name: '結界の環星', maxLv: 6, baseCost: 2, desc: '開戦時の全体障壁 +8%/Lv', stat: 'startShieldPct', perLv: 8 },
  { id: 'sm_offline', name: '静寂の巡星', maxLv: 6, baseCost: 2, desc: '離席中の収集効率 +22%/Lv', stat: 'offlinePct', perLv: 22 },
  { id: 'sm_prism', name: '四象の統星', maxLv: 5, baseCost: 3, desc: '全能力 +10%/Lv・全報酬 +15%/Lv', stat: 'allBoost', perLv: 1 }
];

export const ACHIEVEMENTS = [
  { id: 'a_kill_10', name: '初陣の突破', desc: '敵性体を10体撃破する', reward: { crystal: 150 }, check: (s) => s.stats.kills >= 10 },
  { id: 'a_kill_50', name: '境界の掃討者', desc: '敵性体を50体撃破する', reward: { crystal: 400, dust: 60 }, check: (s) => s.stats.kills >= 50 },
  { id: 'a_kill_200', name: '百戦の戦術家', desc: '敵性体を200体撃破する', reward: { crystal: 1200, dust: 160 }, check: (s) => s.stats.kills >= 200 },
  { id: 'a_kill_1000', name: '千斬りの軌跡', desc: '敵性体を1,000体撃破する', reward: { core: 3, dust: 450 }, check: (s) => s.stats.kills >= 1000 },
  { id: 'a_layer_2', name: '銀鐘の扉', desc: '第2層に到達する', reward: { crystal: 260, dust: 50 }, check: (s) => s.maxLayer >= 2 },
  { id: 'a_layer_3', name: '朱の演算迷宮', desc: '第3層に到達する', reward: { crystal: 600, dust: 120 }, check: (s) => s.maxLayer >= 3 },
  { id: 'a_layer_4', name: '逆転時計の頂', desc: '第4層に到達する', reward: { crystal: 1400, dust: 240, core: 2 }, check: (s) => s.maxLayer >= 4 },
  { id: 'a_layer_5', name: '虚白の踏破', desc: '第5層に到達する', reward: { crystal: 2800, dust: 420, core: 4 }, check: (s) => s.maxLayer >= 5 },
  { id: 'a_layer_6', name: '深淵への一歩', desc: '第6層（深淵回廊）へ到達する', reward: { core: 6, dust: 600 }, check: (s) => s.maxLayer >= 6 },
  { id: 'a_layer_10', name: '深淵の開拓者', desc: '第10層に到達する', reward: { core: 12, dust: 1200 }, check: (s) => s.maxLayer >= 10 },
  { id: 'a_ult_20', name: '臨界の舞', desc: '奥義を累計20回発動する', reward: { crystal: 220 }, check: (s) => s.stats.ults >= 20 },
  { id: 'a_ult_150', name: '星界の奔流', desc: '奥義を累計150回発動する', reward: { dust: 180, core: 1 }, check: (s) => s.stats.ults >= 150 },
  { id: 'a_relic_10', name: '遺物収集家', desc: '遺物を累計10個獲得する', reward: { dust: 80 }, check: (s) => s.stats.relicsFound >= 10 },
  { id: 'a_relic_50', name: '秘宝の鑑定士', desc: '遺物を累計50個獲得する', reward: { dust: 260, core: 2 }, check: (s) => s.stats.relicsFound >= 50 },
  { id: 'a_relic_gold', name: '黄金の遺物', desc: '金以上の遺物を獲得する', reward: { dust: 160, core: 1 }, check: (s) => s.stats.bestRelicTier >= 4 },
  { id: 'a_relic_rainbow', name: '虹彩の極致', desc: '虹レア遺物を獲得する', reward: { dust: 480, core: 4 }, check: (s) => s.stats.bestRelicTier >= 5 },
  { id: 'a_upgrade_15', name: '鍛錬の証', desc: '仲間強化を累計15回行う', reward: { crystal: 300 }, check: (s) => s.stats.upgrades >= 15 },
  { id: 'a_upgrade_80', name: '極限鍛錬', desc: '仲間強化を累計80回行う', reward: { crystal: 1500, core: 2 }, check: (s) => s.stats.upgrades >= 80 },
  { id: 'a_circuit_all', name: '回路設計者', desc: '刻印チップを3枠以上装着する', reward: { dust: 120 }, check: (s) => s.stats.circuitsEquipped >= 3 },
  { id: 'a_prism', name: '万象交錯の指揮', desc: '4位相すべて異なる編成で出撃する', reward: { crystal: 320, dust: 90 }, check: (s) => s.stats.prismTriggered >= 1 },
  { id: 'a_unit_9', name: '新たな契約', desc: '仲間を9人以上解放する', reward: { crystal: 500, core: 1 }, check: (s) => Object.keys(s.units).filter((k) => s.units[k].unlocked).length >= 9 },
  { id: 'a_unit_12', name: '十二星集結', desc: '全12人の仲間を解放する', reward: { core: 8, dust: 800 }, check: (s) => Object.keys(s.units).filter((k) => s.units[k].unlocked).length >= 12 },
  { id: 'a_ascend_1', name: '初回昇華', desc: '位相昇華を1回実行する', reward: { core: 3, dust: 300 }, check: (s) => s.ascensions >= 1 },
  { id: 'a_boss_10', name: '守護者撃滅', desc: 'ボスを累計10体撃破する', reward: { core: 4, dust: 400 }, check: (s) => s.stats.bossKills >= 10 }
];

// 自然な世界観ガイド辞典（メタ発言なし・ルールと操作を網羅）
export const GUIDE_SECTIONS = [
  {
    title: '操作の基本（タップ・ドラッグ・スワイプ）',
    items: [
      '【タップ】強化・方針切替・詳細閲覧・ワンタップ装着を素早く行えます。',
      '【横スワイプ】下の操作デッキを左右にスワイプすると、戦術・編成・遺物・刻印・探索・記録の6タブを瞬時に切り替えられます。',
      '【ドラッグ＆ドロップ】編成では仲間を前衛・後衛スロットへ直接移動、遺物では装備を仲間アイコンへ直接装着、刻印では回路チップを3つのスロットへ直接組み込めます。右端の三本線グリップを掴むと即座に移動できます。',
      '【下スワイプ】詳細シートの上部ハンドルを下に払うと素早く閉じられます。'
    ]
  },
  {
    title: '前衛・後衛とリアルタイム状態の見方',
    items: [
      '【前衛（左2枠）】敵に狙われやすく、防御+15%・被弾時の臨界蓄積が増加します。反撃型や耐久型に適しています。',
      '【後衛（右2枠）】被弾率が下がり、攻撃+10%の補正を受けます。狙撃・呪印・回復・支援役に向きます。',
      '【リアルタイム状態】戦場プレート右上に「待機中・攻撃中・詠唱中・必殺発動・障壁展開・回復中・追撃連係・弱点看破・過負荷・被弾・感電」などが常時表示され、仲間の戦況をひと目で把握できます。'
    ]
  },
  {
    title: '四位相と共鳴シナジー',
    items: [
      '仲間は「機工・霊式・秘儀・星律」のいずれかの位相を持ちます。',
      '同じ位相を2人または4人揃えると強力な単位相共鳴が発動します。',
      '異なる位相を組み合わせると「電霊結界（機工＋霊式）」「星蝕呪律（秘儀＋星律）」「解析呪装（機工＋秘儀）」「天叢雲陣（霊式＋星律）」などの複合共鳴が発動します。',
      '4人全員が異なる位相の時は「万象交錯」が発動し全能力が大幅に高まります。'
    ]
  },
  {
    title: '遺物・戦術回路・位相昇華',
    items: [
      '【遺物】武装・護符・中核の3部位に装着。同じ組の遺物を2つ以上装備すると強力なセット効果が発動します。不要な遺物は星屑へ分解・精製できます。',
      '【刻印（戦術回路）】各仲間3枠までチップを装着可能。開戦加速・追撃・吸血・不屈など役割を自在に変化させられます。',
      '【位相昇華】第3層以降で実行でき、層進行を初期化する代わりに「異核」を獲得して星図盤で永続的に強くなれます。解放済みの仲間・遺物・刻印・実績は引き継がれます。'
    ]
  }
];
