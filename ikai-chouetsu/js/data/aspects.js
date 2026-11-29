'use strict';

// =========================================================================
// 4位相（世界観混在）＆ 共鳴シナジー定義（発動条件テキスト完全明記）
// =========================================================================

export const ASPECTS = {
  cyber: {
    id: 'cyber',
    name: '機工',
    color: '#22e5ff',
    cssClass: 'aspect-cyber',
    icon: 'bolt',
    desc: '高速演算と連撃・弱点解析に長けた鋼の位相'
  },
  spirit: {
    id: 'spirit',
    name: '霊式',
    color: '#ff4d6d',
    cssClass: 'aspect-spirit',
    icon: 'shield',
    desc: '霊符結界と反撃・追撃連係に長けた朱の位相'
  },
  arcane: {
    id: 'arcane',
    name: '秘儀',
    color: '#c084fc',
    cssClass: 'aspect-arcane',
    icon: 'core',
    desc: '呪印・吸収・詠唱大技に長けた深紫の位相'
  },
  astral: {
    id: 'astral',
    name: '星律',
    color: '#34d399',
    cssClass: 'aspect-astral',
    icon: 'dust',
    desc: '時空加速・障壁展開・臨界増幅に長けた星界の位相'
  }
};

export const ASPECT_LIST = ['cyber', 'spirit', 'arcane', 'astral'];

export const SYNERGIES = [
  {
    id: 'syn_cyber_2',
    name: '並列演算',
    cond: '機工 2〜3体',
    badgeClass: 'syn-cyber',
    check: (c) => c.cyber >= 2 && c.cyber < 4,
    summary: '速度+12%・追撃率+14%',
    bonus: { spdPct: 12, extraHitChance: 0.14 }
  },
  {
    id: 'syn_cyber_4',
    name: '完全同期回路',
    cond: '機工 4体',
    badgeClass: 'syn-cyber',
    check: (c) => c.cyber >= 4,
    summary: '速度+28%・会心率+18%・追撃率+28%',
    bonus: { spdPct: 28, critRate: 18, extraHitChance: 0.28 }
  },
  {
    id: 'syn_spirit_2',
    name: '朱符結界',
    cond: '霊式 2〜3体',
    badgeClass: 'syn-spirit',
    check: (c) => c.spirit >= 2 && c.spirit < 4,
    summary: '反撃率+20%・被ダメ-10%',
    bonus: { counterChance: 0.2, dmgRedPct: 10 }
  },
  {
    id: 'syn_spirit_4',
    name: '百鬼霊陣',
    cond: '霊式 4体',
    badgeClass: 'syn-spirit',
    check: (c) => c.spirit >= 4,
    summary: '反撃率+42%・攻撃+25%・被ダメ-20%',
    bonus: { counterChance: 0.42, atkPct: 25, dmgRedPct: 20 }
  },
  {
    id: 'syn_arcane_2',
    name: '深淵呪共鳴',
    cond: '秘儀 2〜3体',
    badgeClass: 'syn-arcane',
    check: (c) => c.arcane >= 2 && c.arcane < 4,
    summary: '攻撃+16%・吸血+10%',
    bonus: { atkPct: 16, lifesteal: 0.1 }
  },
  {
    id: 'syn_arcane_4',
    name: '紅月秘儀盤',
    cond: '秘儀 4体',
    badgeClass: 'syn-arcane',
    check: (c) => c.arcane >= 4,
    summary: '攻撃+36%・吸血+20%・呪印倍率+40%',
    bonus: { atkPct: 36, lifesteal: 0.2, curseAmp: 0.4 }
  },
  {
    id: 'syn_astral_2',
    name: '星環調和',
    cond: '星律 2〜3体',
    badgeClass: 'syn-astral',
    check: (c) => c.astral >= 2 && c.astral < 4,
    summary: '臨界獲得+22%・開戦障壁+15%',
    bonus: { ultGainPct: 22, startShieldPct: 15 }
  },
  {
    id: 'syn_astral_4',
    name: '天球律令',
    cond: '星律 4体',
    badgeClass: 'syn-astral',
    check: (c) => c.astral >= 4,
    summary: '臨界獲得+48%・開戦障壁+34%・全防御+24%',
    bonus: { ultGainPct: 48, startShieldPct: 34, defPct: 24 }
  },
  {
    id: 'syn_hyb_cyb_spi',
    name: '電霊結界',
    cond: '機工1＋霊式1',
    badgeClass: 'syn-hybrid',
    check: (c) => c.cyber >= 1 && c.spirit >= 1,
    summary: '攻撃時18%で霊符追撃＋小障壁',
    bonus: { hybridCyberSpirit: true }
  },
  {
    id: 'syn_hyb_arc_ast',
    name: '星蝕呪律',
    cond: '秘儀1＋星律1',
    badgeClass: 'syn-hybrid',
    check: (c) => c.arcane >= 1 && c.astral >= 1,
    summary: '敵の弱体1種ごとに与ダメ+12%',
    bonus: { hybridArcaneAstral: true }
  },
  {
    id: 'syn_hyb_cyb_arc',
    name: '解析呪装',
    cond: '機工1＋秘儀1',
    badgeClass: 'syn-hybrid',
    check: (c) => c.cyber >= 1 && c.arcane >= 1,
    summary: '弱点看破中の敵へ会心ダメ+30%',
    bonus: { hybridCyberArcane: true }
  },
  {
    id: 'syn_hyb_spi_ast',
    name: '天叢雲陣',
    cond: '霊式1＋星律1',
    badgeClass: 'syn-hybrid',
    check: (c) => c.spirit >= 1 && c.astral >= 1,
    summary: '回復・障壁発動時に行動ゲージ+14%',
    bonus: { hybridSpiritAstral: true }
  },
  {
    id: 'syn_prism_4',
    name: '万象交錯',
    cond: '4位相すべて別',
    badgeClass: 'syn-hybrid',
    check: (c) => c.cyber >= 1 && c.spirit >= 1 && c.arcane >= 1 && c.astral >= 1,
    summary: '四位相統合：全能力+20%・臨界獲得+25%',
    bonus: { atkPct: 20, defPct: 20, hpPct: 20, spdPct: 12, ultGainPct: 25 }
  }
];

export function evaluateSynergies(partyUnitDefs) {
  const counts = { cyber: 0, spirit: 0, arcane: 0, astral: 0 };
  for (const def of partyUnitDefs) {
    if (def && counts[def.aspect] !== undefined) counts[def.aspect] += 1;
  }
  const active = [];
  const total = {
    atkPct: 0, defPct: 0, hpPct: 0, spdPct: 0, critRate: 0, dmgRedPct: 0,
    extraHitChance: 0, counterChance: 0, lifesteal: 0, curseAmp: 0, ultGainPct: 0,
    startShieldPct: 0, hybridCyberSpirit: false, hybridArcaneAstral: false,
    hybridCyberArcane: false, hybridSpiritAstral: false
  };
  for (const syn of SYNERGIES) {
    if (syn.check(counts)) {
      active.push(syn);
      for (const [k, v] of Object.entries(syn.bonus)) {
        if (typeof v === 'boolean') total[k] = total[k] || v;
        else total[k] = (total[k] || 0) + v;
      }
    }
  }
  return { counts, active, total };
}
