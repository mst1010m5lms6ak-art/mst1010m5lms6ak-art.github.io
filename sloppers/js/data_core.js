(function (SL) {
  'use strict';

  var RARITIES = ['MR', 'LR', 'UR', 'SSR', 'SR', 'R', 'N'];
  var RARITY_IDX = {};
  RARITIES.forEach(function (r, i) { RARITY_IDX[r] = i; });

  var RARITY_META = {
    MR:  { label: 'MR',  cls: 'rar-mr',  color: '#f5c852', sellGold: 2200, sellMedal: 40, baseMul: 1.12, summonW: 1.5 },
    LR:  { label: 'LR',  cls: 'rar-lr',  color: '#e87a4a', sellGold: 1400, sellMedal: 25, baseMul: 1.09, summonW: 3.5 },
    UR:  { label: 'UR',  cls: 'rar-ur',  color: '#d482f2', sellGold: 900,  sellMedal: 15, baseMul: 1.07, summonW: 7.0 },
    SSR: { label: 'SSR', cls: 'rar-ssr', color: '#5ec8f2', sellGold: 520,  sellMedal: 9,  baseMul: 1.05, summonW: 13.0 },
    SR:  { label: 'SR',  cls: 'rar-sr',  color: '#6ad48a', sellGold: 280,  sellMedal: 5,  baseMul: 1.03, summonW: 22.0 },
    R:   { label: 'R',   cls: 'rar-r',   color: '#9db4cc', sellGold: 140,  sellMedal: 2,  baseMul: 1.01, summonW: 26.0 },
    N:   { label: 'N',   cls: 'rar-n',   color: '#b8b2a6', sellGold: 70,   sellMedal: 1,  baseMul: 1.00, summonW: 27.0 }
  };

  var ELEMENTS = ['炎', '水', '風', '光', '闇', '無'];
  var ELEMENT_IDX = {};
  ELEMENTS.forEach(function (e, i) { ELEMENT_IDX[e] = i; });
  var ELEMENT_META = {
    '炎': { id: 'fire',    ico: 0, color: '#f06e32', vfxRow: 0, se: 'hit_fire' },
    '水': { id: 'water',   ico: 1, color: '#46b2f2', vfxRow: 1, se: 'hit_water' },
    '風': { id: 'wind',    ico: 2, color: '#48c88c', vfxRow: 2, se: 'hit_wind' },
    '光': { id: 'light',   ico: 3, color: '#f2cc52', vfxRow: 3, se: 'hit_light' },
    '闇': { id: 'dark',    ico: 4, color: '#b46ef0', vfxRow: 4, se: 'hit_dark' },
    '無': { id: 'neutral', ico: 5, color: '#b8c4d2', vfxRow: 5, se: 'hit_neutral' }
  };

  // Fire -> Wind -> Water -> Fire (1.35 / 0.78), Light <-> Dark (1.30), Neutral (1.0)
  function elemMatchup(atkElem, defElem) {
    if (atkElem === '無' || defElem === '無') return 1.0;
    if ((atkElem === '炎' && defElem === '風') ||
        (atkElem === '風' && defElem === '水') ||
        (atkElem === '水' && defElem === '炎')) return 1.35;
    if ((atkElem === '風' && defElem === '炎') ||
        (atkElem === '水' && defElem === '風') ||
        (atkElem === '炎' && defElem === '水')) return 0.78;
    if ((atkElem === '光' && defElem === '闇') ||
        (atkElem === '闇' && defElem === '光')) return 1.30;
    return 1.0;
  }

  var RACES = ['人間', '竜', '神', '魔物', '妖精', '獣', '機械'];
  var RACE_IDX = {};
  RACES.forEach(function (r, i) { RACE_IDX[r] = i; });

  var CLASSES = ['ナイト', 'ウォリアー', 'アサシン', 'アーチャー', 'メカニック', 'ウィザード', 'プリースト'];
  var CLASS_IDX = {};
  CLASSES.forEach(function (c, i) { CLASS_IDX[c] = i; });

  var EQUIP_SYSTEMS = ['一般装備', 'イベント装備', 'レイド装備', '闘技場装備', 'ワールドボス装備'];
  var EQUIP_SYS_IDX = {};
  EQUIP_SYSTEMS.forEach(function (s, i) { EQUIP_SYS_IDX[s] = i; });

  var EQUIP_SLOTS = ['武器', '主防具', '副防具', '装飾品'];
  var EQUIP_SLOT_IDX = {};
  EQUIP_SLOTS.forEach(function (s, i) { EQUIP_SLOT_IDX[s] = i; });

  var STAT_KEYS = ['HP', 'ATK', 'DEF', 'INT', 'RES', 'SPD', 'CRIT', 'AVD'];
  var GROW_KEYS = ['HP', 'ATK', 'DEF', 'INT', 'RES', 'SPD'];

  // 10 Confirmed Status Ailments (Structured & crystal-clear explanations!)
  var STATUS_LIST = [
    { id: 'poison',   name: '毒',   ico: 0, color: '#b462e8', dur: 3, category: '継続ダメージ',
      short: '行動終了ごとに最大HPの7%ダメージ',
      desc: '行動終了時に最大HPの7%分の固定継続ダメージを受ける。DEF・RESで軽減されない。',
      gimmick: '高HPボスや硬いナイトへの削りに極めて有効。重複はせず持続が上書きされる。',
      tip: '長期戦ではプリーストの状態異常解除や再生で相殺しよう。' },
    { id: 'burn',     name: '火傷', ico: 1, color: '#f27834', dur: 3, category: '継続ダメージ',
      short: '行動終了時に炎継続ダメ＋被ダメ+12%',
      desc: '行動終了時に最大HPの6%分の炎継続ダメージを受け、さらに受ける全ダメージが12%増加する。',
      gimmick: '「火傷特攻」を持つキャラや紅炉の鍛鉄装4部位で与ダメージが大幅アップ。',
      tip: '継続削りと火力底上げを兼ねる強力な異常。炎編成の主軸になる。' },
    { id: 'freeze',   name: '凍結', ico: 2, color: '#62c8f4', dur: 2, category: '行動阻害',
      short: '行動不能（炎属性を受けると即解除＋追撃）',
      desc: '氷に閉ざされ行動不能になる。敵の大技ターンを丸ごと止められる。',
      gimmick: '炎属性攻撃を受けると凍結が即解除される代わりに、追加の融解ダメージが発生する。',
      tip: '敵を止めたい時は炎キャラを外し、大火力コンボ狙いなら水→炎で連携！' },
    { id: 'paralyze', name: '麻痺', ico: 3, color: '#e8c438', dur: 3, category: '行動阻害',
      short: 'ATB速度-30%＋25%で行動不発',
      desc: '行動ゲージ（ATB）の蓄積速度が30%低下し、さらに行動開始時に25%の確率で行動が不発する。',
      gimmick: '行動順を大幅に遅らせられるため、高速ボスや闘技場の先制封じに有効。',
      tip: 'SPD低下デバフと重ね掛けすると敵の行動回数を劇的に減らせる。' },
    { id: 'sleep',    name: '睡眠', ico: 4, color: '#7ea6ee', dur: 2, category: '行動阻害',
      short: '行動不能（被弾で即起床＆その1撃+25%）',
      desc: '眠り込んで行動不能になる。攻撃ダメージを受けると目を覚ます。',
      gimmick: '目覚める原因になった攻撃のダメージが25%増加する。高威力の単発技3と相性抜群。',
      tip: '味方の全体攻撃でうっかり起こさないよう編成バランスを意識しよう。' },
    { id: 'silence',  name: '沈黙', ico: 5, color: '#9ca8c2', dur: 2, category: '弱体・誘導',
      short: '技2・技3が使用不可（技1のみ）',
      desc: '強力な技2・技3が封印され、基本攻撃の技1しか使えなくなる。',
      gimmick: 'ボスの技3警告（赤金枠「3」）直前に付与すれば大技を先延ばしできる。',
      tip: '回復役やバフ役を黙らせることで闘技場や高難度の突破口になる。' },
    { id: 'blind',    name: '暗闇', ico: 6, color: '#9a84cc', dur: 3, category: '弱体・誘導',
      short: '攻撃命中率-28%（回避されやすくなる）',
      desc: '視界を奪われ攻撃の命中率が28%低下し、攻撃をミスしやすくなる。',
      gimmick: '味方のAVD上昇バフや電脳影装と組み合わせると敵の猛攻を次々とかわせる。',
      tip: '物理・魔法を問わず攻撃命中を下げるため、強敵戦の被弾対策に優秀。' },
    { id: 'bleed',    name: '出血', ico: 7, color: '#d84e5e', dur: 3, category: '継続ダメージ',
      short: '行動終了時に継続ダメ＋被回復量-35%',
      desc: '行動終了時に最大HPの6%分の継続ダメージを受け、受けるHP回復量が35%減少する。',
      gimmick: '「出血特攻」持ちの火力を上げつつ、再生持ちボスや回復敵の粘りを封じる。',
      tip: '回復量の高いボス戦や闘技場の耐久編成対策に特におすすめ。' },
    { id: 'stun',     name: '気絶', ico: 8, color: '#f2ba3e', dur: 1, category: '行動阻害',
      short: '次の1行動を完全喪失＋ATB20%後退',
      desc: '意識を失って次の1行動を完全に失い、さらにATBゲージが20%押し戻される。',
      gimmick: 'ダメージを与えても解除されない確実な足止め。BREAKとの併用で長時間拘束可能。',
      tip: '持続は1行動だが即効性が抜群。敵の行動直前に差し込むと効果大。' },
    { id: 'taunt',    name: '挑発', ico: 9, color: '#eb7a3a', dur: 2, category: '弱体・誘導',
      short: '敵の単体攻撃をこのユニットへ強制誘導',
      desc: '敵の単体攻撃ターゲットをすべて挑発状態のユニットへ強制的に引き付ける。',
      gimmick: 'ナイトのDEF上昇・被ダメ軽減・障壁・反撃アビリティと組み合わせる守護の要。',
      tip: '全体攻撃や範囲攻撃の巻き込みまでは防げないため、味方全体の耐久も意識しよう。' }
  ];
  var STATUS_BY_ID = {};
  STATUS_LIST.forEach(function (s) { STATUS_BY_ID[s.id] = s; });

  // Buff / Debuff definitions (up to 3 stacks same type, multiplicative across distinct types!)
  // Each buff/debuff has its own dedicated 24x24 forged pixel icon (ico, row) and clear description!
  var BUFF_DEFS = {
    atkUp:   { label: 'ATK+',  name: 'ATK上昇',    step: 15, max: 45, good: true,  ico: 0,  row: 4, desc: '物理攻撃の与ダメージが上昇' },
    atkDown: { label: 'ATK-',  name: 'ATK低下',    step: 12, max: 36, good: false, ico: 1,  row: 4, desc: '物理攻撃の与ダメージが低下' },
    defUp:   { label: 'DEF+',  name: 'DEF上昇',    step: 15, max: 45, good: true,  ico: 2,  row: 4, desc: '物理攻撃から受けるダメージが減少' },
    defDown: { label: 'DEF-',  name: 'DEF低下',    step: 12, max: 36, good: false, ico: 3,  row: 4, desc: '物理攻撃から受けるダメージが増加' },
    intUp:   { label: 'INT+',  name: 'INT上昇',    step: 15, max: 45, good: true,  ico: 4,  row: 4, desc: '魔法威力と回復効果が上昇' },
    intDown: { label: 'INT-',  name: 'INT低下',    step: 12, max: 36, good: false, ico: 5,  row: 4, desc: '魔法威力と回復効果が低下' },
    resUp:   { label: 'RES+',  name: 'RES上昇',    step: 15, max: 45, good: true,  ico: 6,  row: 4, desc: '魔法攻撃から受けるダメージが減少' },
    resDown: { label: 'RES-',  name: 'RES低下',    step: 12, max: 36, good: false, ico: 7,  row: 4, desc: '魔法攻撃から受けるダメージが増加' },
    spdUp:   { label: 'SPD+',  name: 'SPD上昇',    step: 12, max: 36, good: true,  ico: 8,  row: 4, desc: '行動ゲージ（ATB）の溜まりが速くなる' },
    spdDown: { label: 'SPD-',  name: 'SPD低下',    step: 10, max: 30, good: false, ico: 9,  row: 4, desc: '行動ゲージ（ATB）の溜まりが遅くなる' },
    critUp:  { label: 'CRIT+', name: 'CRIT上昇',   step: 10, max: 30, good: true,  ico: 10, row: 4, desc: '会心（1.55倍ダメージ）の発生率が上昇' },
    avdUp:   { label: 'AVD+',  name: 'AVD上昇',    step: 10, max: 30, good: true,  ico: 8,  row: 4, desc: '敵の攻撃を回避する確率が上昇' },
    dmgCut:  { label: '軽減',  name: '被ダメ軽減', step: 12, max: 36, good: true,  ico: 11, row: 4, desc: '物理・魔法すべての被ダメージを軽減' },
    shield:  { label: '障壁',  name: '障壁',       step: 15, max: 45, good: true,  ico: 12, row: 2, desc: 'ダメージを肩代わりする防御結界を展開' },
    regen:   { label: '再生',  name: 'HP再生',     step: 6,  max: 18, good: true,  ico: 13, row: 2, desc: '行動終了ごとに最大HP割合ぶん回復' },
    invuln:  { label: '無敵',  name: '無敵',       step: 1,  max: 1,  good: true,  ico: 14, row: 2, desc: 'あらゆるダメージを完全に無効化' }
  };

  // 4-Axis Formation Synergies (22 Total, evaluated for 4-hero & 8-hero parties + "1-more" preview!)
  var SYNERGIES = [
    // Axis 1: Element
    { id: 'syn_fire2',  axis: '属性', name: '紅蓮共鳴',   condText: '炎属性 2体以上', need: 2, check: function (u) { return u.element === '炎'; }, bonus: { atkPct: 10, intPct: 10 }, desc: '味方全体のATK・INT+10%' },
    { id: 'syn_fire4',  axis: '属性', name: '業火の陣',   condText: '炎属性 4体以上', need: 4, check: function (u) { return u.element === '炎'; }, bonus: { atkPct: 18, critAdd: 8 }, desc: '味方全体のATK+18%・CRIT+8%' },
    { id: 'syn_water2', axis: '属性', name: '蒼流共鳴',   condText: '水属性 2体以上', need: 2, check: function (u) { return u.element === '水'; }, bonus: { defPct: 10, resPct: 10 }, desc: '味方全体のDEF・RES+10%' },
    { id: 'syn_water4', axis: '属性', name: '深海の障壁', condText: '水属性 4体以上', need: 4, check: function (u) { return u.element === '水'; }, bonus: { hpPct: 15, healPct: 15 }, desc: '味方全体のHP+15%・回復量+15%' },
    { id: 'syn_wind2',  axis: '属性', name: '疾風共鳴',   condText: '風属性 2体以上', need: 2, check: function (u) { return u.element === '風'; }, bonus: { spdPct: 10, avdAdd: 4 }, desc: '味方全体のSPD+10%・AVD+4%' },
    { id: 'syn_light2', axis: '属性', name: '聖光共鳴',   condText: '光属性 2体以上', need: 2, check: function (u) { return u.element === '光'; }, bonus: { resPct: 12, healPct: 12 }, desc: '味方全体のRES+12%・回復量+12%' },
    { id: 'syn_dark2',  axis: '属性', name: '影月共鳴',   condText: '闇属性 2体以上', need: 2, check: function (u) { return u.element === '闇'; }, bonus: { intPct: 12, critAdd: 6 }, desc: '味方全体のINT+12%・CRIT+6%' },
    { id: 'syn_neut2',  axis: '属性', name: '無垢の鋼',   condText: '無属性 2体以上', need: 2, check: function (u) { return u.element === '無'; }, bonus: { hpPct: 10, breakPct: 15 }, desc: '味方全体のHP+10%・BREAK削り+15%' },
    { id: 'syn_elem4',  axis: '属性', name: '四色混成陣', condText: '異なる属性 4種以上', distinct: 'element', need: 4, bonus: { atkPct: 8, intPct: 8, spdPct: 6 }, desc: '味方全体のATK・INT+8%、SPD+6%' },

    // Axis 2: Race
    { id: 'syn_human2', axis: '種族', name: '人の結束',   condText: '人間 2体以上', need: 2, check: function (u) { return u.race === '人間'; }, bonus: { hpPct: 8, atkPct: 8 }, desc: '味方全体のHP・ATK+8%' },
    { id: 'syn_dragon2',axis: '種族', name: '竜脈の咆哮', condText: '竜 2体以上',   need: 2, check: function (u) { return u.race === '竜'; },   bonus: { atkPct: 12, defPct: 10 }, desc: '味方全体のATK+12%・DEF+10%' },
    { id: 'syn_god2',   axis: '種族', name: '神域の加護', condText: '神 2体以上',   need: 2, check: function (u) { return u.race === '神'; },   bonus: { intPct: 12, resPct: 12 }, desc: '味方全体のINT・RES+12%' },
    { id: 'syn_demon2', axis: '種族', name: '魔界の契約', condText: '魔物 2体以上', need: 2, check: function (u) { return u.race === '魔物'; }, bonus: { atkPct: 10, intPct: 10, statusAdd: 8 }, desc: '味方全体のATK・INT+10%・状態異常率+8%' },
    { id: 'syn_fairy2', axis: '種族', name: '精霊の息吹', condText: '妖精 2体以上', need: 2, check: function (u) { return u.race === '妖精'; }, bonus: { spdPct: 8, healPct: 12 }, desc: '味方全体のSPD+8%・回復量+12%' },
    { id: 'syn_beast2', axis: '種族', name: '猛獣の群れ', condText: '獣 2体以上',   need: 2, check: function (u) { return u.race === '獣'; },   bonus: { critAdd: 8, avdAdd: 5 }, desc: '味方全体のCRIT+8%・AVD+5%' },
    { id: 'syn_mecha2', axis: '種族', name: '機工同期網', condText: '機械 2体以上', need: 2, check: function (u) { return u.race === '機械'; }, bonus: { defPct: 12, breakPct: 18 }, desc: '味方全体のDEF+12%・BREAK削り+18%' },
    { id: 'syn_race4',  axis: '種族', name: '異種共闘',   condText: '異なる種族 4種以上', distinct: 'race', need: 4, bonus: { hpPct: 10, defPct: 8, resPct: 8 }, desc: '味方全体のHP+10%・DEF・RES+8%' },

    // Axis 3: Class
    { id: 'syn_guard',  axis: 'クラス', name: '鉄壁の守護', condText: 'ナイト＋プリースト各1以上', pair: ['ナイト', 'プリースト'], pairKey: 'job', bonus: { defPct: 14, resPct: 14 }, desc: '味方全体のDEF・RES+14%' },
    { id: 'syn_assault',axis: 'クラス', name: '猛攻連撃陣', condText: 'ウォリアー＋アサシン各1以上', pair: ['ウォリアー', 'アサシン'], pairKey: 'job', bonus: { atkPct: 14, critAdd: 6 }, desc: '味方全体のATK+14%・CRIT+6%' },
    { id: 'syn_tech',   axis: 'クラス', name: '精密機工射撃', condText: 'アーチャー＋メカニック各1以上', pair: ['アーチャー', 'メカニック'], pairKey: 'job', bonus: { spdPct: 10, breakPct: 20 }, desc: '味方全体のSPD+10%・BREAK削り+20%' },
    { id: 'syn_job4',   axis: 'クラス', name: '四職均衡',   condText: '異なるクラス 4種以上', distinct: 'job', need: 4, bonus: { atkPct: 7, intPct: 7, hpPct: 7 }, desc: '味方全体のHP・ATK・INT+7%' },

    // Axis 4: Role / Status Chain
    { id: 'syn_ailment',axis: '連鎖', name: '異常侵蝕連鎖', condText: '状態異常技を持つ味方 2体以上', need: 2, check: function (u) { return !!u.hasAilment; }, bonus: { statusAdd: 12, atkPct: 8, intPct: 8 }, desc: '状態異常付与率+12%・ATK・INT+8%' },
    { id: 'syn_breaker',axis: '連鎖', name: '破砕追撃連鎖', condText: '多段連撃技を持つ味方 2体以上', need: 2, check: function (u) { return !!u.hasMultiHit; }, bonus: { breakPct: 22, critAdd: 6 }, desc: 'BREAK削り+22%・CRIT+6%' }
  ];

  function evalSynergies(heroDefs) {
    var active = [];
    var near = [];
    var totals = { hpPct:0, atkPct:0, defPct:0, intPct:0, resPct:0, spdPct:0, critAdd:0, avdAdd:0, healPct:0, breakPct:0, statusAdd:0 };

    for (var i = 0; i < SYNERGIES.length; i++) {
      var syn = SYNERGIES[i];
      var count = 0;
      var missing = 0;
      var hint = '';
      if (syn.distinct) {
        var seen = {};
        for (var h = 0; h < heroDefs.length; h++) seen[heroDefs[h][syn.distinct]] = 1;
        count = Object.keys(seen).length;
        missing = syn.need - count;
        hint = syn.condText + '（あと' + missing + '種）';
      } else if (syn.pair) {
        var hasA = false, hasB = false;
        for (var p = 0; p < heroDefs.length; p++) {
          if (heroDefs[p][syn.pairKey] === syn.pair[0]) hasA = true;
          if (heroDefs[p][syn.pairKey] === syn.pair[1]) hasB = true;
        }
        count = (hasA ? 1 : 0) + (hasB ? 1 : 0);
        missing = 2 - count;
        hint = hasA ? (syn.pair[1] + 'あと1体') : (syn.pair[0] + 'あと1体');
      } else if (syn.check) {
        for (var c = 0; c < heroDefs.length; c++) if (syn.check(heroDefs[c])) count++;
        missing = syn.need - count;
        hint = syn.condText + '（あと' + missing + '体）';
      }
      if (missing <= 0) {
        active.push(syn);
        var bk = Object.keys(syn.bonus);
        for (var b = 0; b < bk.length; b++) totals[bk[b]] += syn.bonus[bk[b]];
      } else if (missing === 1 && heroDefs.length > 0) {
        near.push({ syn: syn, hint: hint });
      }
    }
    return { active: active, near: near, totals: totals };
  }

  // Strict Sort Comparators (Locked Specifications)
  function sortHeroes(a, b) {
    return (RARITY_IDX[a.rarity] - RARITY_IDX[b.rarity]) ||
           (ELEMENT_IDX[a.element] - ELEMENT_IDX[b.element]) ||
           (RACE_IDX[a.race] - RACE_IDX[b.race]) ||
           (CLASS_IDX[a.job] - CLASS_IDX[b.job]) ||
           (a.num - b.num);
  }

  function sortEnemies(a, b) {
    var catA = a.category === 'enemy' ? 0 : 1;
    var catB = b.category === 'enemy' ? 0 : 1;
    return (catA - catB) ||
           (RARITY_IDX[a.rarity] - RARITY_IDX[b.rarity]) ||
           (ELEMENT_IDX[a.element] - ELEMENT_IDX[b.element]) ||
           (RACE_IDX[a.race] - RACE_IDX[b.race]) ||
           (CLASS_IDX[a.job] - CLASS_IDX[b.job]) ||
           (a.num - b.num);
  }

  function sortEquipDefs(a, b) {
    return (EQUIP_SYS_IDX[a.system] - EQUIP_SYS_IDX[b.system]) ||
           (RARITY_IDX[a.rarity] - RARITY_IDX[b.rarity]) ||
           (EQUIP_SLOT_IDX[a.slot] - EQUIP_SLOT_IDX[b.slot]) ||
           (a.dropOrder - b.dropOrder) ||
           (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  }

  // Adaptive Solid Matte Pixel Themes (ZERO glassmorphism, ZERO purple-blue AI gradients)
  var THEMES = {
    road:    { cls: 'theme-road',    name: '翠風石板' },
    harbor:  { cls: 'theme-harbor',  name: '蒼潮青銅' },
    foundry: { cls: 'theme-foundry', name: '紅炉鋼鉄' },
    neon:    { cls: 'theme-neon',    name: '電脳炭黒' },
    orbital: { cls: 'theme-orbital', name: '軌道白銀' },
    rift:    { cls: 'theme-rift',    name: '境界黒曜' },
    arena:   { cls: 'theme-arena',   name: '闘鉄朱金' },
    raid:    { cls: 'theme-raid',    name: '討伐深紅' },
    wb:      { cls: 'theme-wb',      name: '星海総力' },
    train:   { cls: 'theme-train',   name: '鍛錬翡翠' }
  };

  SL.DataCore = {
    RARITIES: RARITIES,
    RARITY_IDX: RARITY_IDX,
    RARITY_META: RARITY_META,
    ELEMENTS: ELEMENTS,
    ELEMENT_IDX: ELEMENT_IDX,
    ELEMENT_META: ELEMENT_META,
    elemMatchup: elemMatchup,
    RACES: RACES,
    RACE_IDX: RACE_IDX,
    CLASSES: CLASSES,
    CLASS_IDX: CLASS_IDX,
    EQUIP_SYSTEMS: EQUIP_SYSTEMS,
    EQUIP_SYS_IDX: EQUIP_SYS_IDX,
    EQUIP_SLOTS: EQUIP_SLOTS,
    EQUIP_SLOT_IDX: EQUIP_SLOT_IDX,
    STAT_KEYS: STAT_KEYS,
    GROW_KEYS: GROW_KEYS,
    STATUS_LIST: STATUS_LIST,
    STATUS_BY_ID: STATUS_BY_ID,
    BUFF_DEFS: BUFF_DEFS,
    SYNERGIES: SYNERGIES,
    evalSynergies: evalSynergies,
    sortHeroes: sortHeroes,
    sortEnemies: sortEnemies,
    sortEquipDefs: sortEquipDefs,
    THEMES: THEMES
  };
})(window.SL = window.SL || {});
