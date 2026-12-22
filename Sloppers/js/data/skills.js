'use strict';

import { deepFreeze } from '../security.js';

/* =========================================================
   44 Random-Pool Active Skills (for Skill Book slots 1-9)
   Every active explicitly defines kind (phys/mag/heal/buff),
   scope (single/area2/area3/all/self), element, mult, sp.
   ========================================================= */
export const POOL_ACTIVES = deepFreeze([
  // Physical — Single / Area / All across elements
  { id: 'pa_heavy_strike',  name: '鉄塊ぶち抜き',   kind: 'phys', scope: 'single', element: 'none',  mult: 175, sp: 14, desc: '無属性の重い一撃。防御を貫きやすい。' },
  { id: 'pa_rivet_shot',    name: '鋲打ち連射',     kind: 'phys', scope: 'area2',  element: 'none',  mult: 125, sp: 18, desc: '無属性。隣接2体をまとめて撃ち抜く。' },
  { id: 'pa_sweep_bar',     name: '鉄骨なぎ払い',   kind: 'phys', scope: 'all',    element: 'none',  mult: 100, sp: 22, desc: '無属性。敵全体をまとめて薙ぐ。' },
  { id: 'pa_flame_wrench',  name: '焼鉄スパナ殴り', kind: 'phys', scope: 'single', element: 'fire',  mult: 170, sp: 15, ailment: 'burn', ailmentChance: 0.35, desc: '炎属性。35%で火傷を付与。' },
  { id: 'pa_slag_scatter',  name: '鉱滓まき散らし', kind: 'phys', scope: 'area2',  element: 'fire',  mult: 125, sp: 19, ailment: 'burn', ailmentChance: 0.25, desc: '炎属性。2体攻撃＋25%で火傷。' },
  { id: 'pa_boiler_rush',   name: '蒸気圧突貫',     kind: 'phys', scope: 'all',    element: 'fire',  mult: 105, sp: 24, desc: '炎属性。敵全体に熱い体当たり。' },
  { id: 'pa_ice_harpoon',   name: '冷凍銛突き',     kind: 'phys', scope: 'single', element: 'water', mult: 170, sp: 15, debuff: { stat: 'spd', pct: -15, turns: 2 }, desc: '水属性。2ターンSPD-15%。' },
  { id: 'pa_bilge_lash',    name: '高圧放水打ち',   kind: 'phys', scope: 'area2',  element: 'water', mult: 125, sp: 19, desc: '水属性。2体へ高圧水流を叩き込む。' },
  { id: 'pa_sleet_cleave',  name: '氷片ばら撒き',   kind: 'phys', scope: 'all',    element: 'water', mult: 105, sp: 24, desc: '水属性。敵全体に鋭い氷片を浴びせる。' },
  { id: 'pa_wire_whip',     name: '鋼線しなり打ち', kind: 'phys', scope: 'single', element: 'wind',  mult: 165, sp: 14, critBonus: 15, desc: '風属性。会心率+15%補正。' },
  { id: 'pa_draft_cut',     name: '横風すれ違い斬', kind: 'phys', scope: 'area2',  element: 'wind',  mult: 125, sp: 18, ailment: 'bleed', ailmentChance: 0.3, desc: '風属性。2体攻撃＋30%で出血。' },
  { id: 'pa_fan_blade',     name: '換気扇ブレード', kind: 'phys', scope: 'all',    element: 'wind',  mult: 105, sp: 24, desc: '風属性。回転刃で敵全体を切り刻む。' },
  { id: 'pa_flash_baton',   name: '閃光警棒打ち',   kind: 'phys', scope: 'single', element: 'light', mult: 165, sp: 15, ailment: 'blind', ailmentChance: 0.4, desc: '光属性。40%で暗闇を付与。' },
  { id: 'pa_prism_lance',   name: '反射鏡突き通し', kind: 'phys', scope: 'area2',  element: 'light', mult: 125, sp: 19, desc: '光属性。鋭い光槍で2体を貫く。' },
  { id: 'pa_needle_stab',   name: '検死メス急所刺', kind: 'phys', scope: 'single', element: 'dark',  mult: 170, sp: 15, ailment: 'bleed', ailmentChance: 0.45, desc: '闇属性。45%で出血を付与。' },
  { id: 'pa_venom_saw',     name: '汚水ノコ引き',   kind: 'phys', scope: 'area2',  element: 'dark',  mult: 120, sp: 19, ailment: 'poison', ailmentChance: 0.4, desc: '闇属性。2体攻撃＋40%で毒。' },
  { id: 'pa_guard_breaker', name: '蝶番こじ開け',   kind: 'phys', scope: 'single', element: 'none',  mult: 155, sp: 16, debuff: { stat: 'def', pct: -20, turns: 3 }, desc: '無属性。3ターンDEF-20%。' },
  { id: 'pa_crit_snipe',    name: '照準一点狙撃',   kind: 'phys', scope: 'single', element: 'none',  mult: 185, sp: 20, critBonus: 25, desc: '無属性。会心率+25%補正の精密射撃。' },
  { id: 'pa_net_haul',      name: '底引き網たぐり', kind: 'phys', scope: 'area3',  element: 'water', mult: 112, sp: 21, debuff: { stat: 'spd', pct: -18, turns: 2 }, desc: '水属性。3体攻撃＋2ターンSPD-18%。' },
  { id: 'pa_lantern_sweep', name: '提灯竿の大振り', kind: 'phys', scope: 'all',    element: 'light', mult: 105, sp: 24, desc: '光属性。長い竿で敵全体を打ち据える。' },
  { id: 'pa_soot_kick',     name: '煤けた回し蹴り', kind: 'phys', scope: 'all',    element: 'dark',  mult: 102, sp: 24, ailment: 'blind', ailmentChance: 0.25, desc: '闇属性。全体攻撃＋25%で暗闇。' },
  { id: 'pa_coal_shovel',   name: '石炭シャベル投げ', kind: 'phys', scope: 'area3', element: 'fire', mult: 115, sp: 21, desc: '炎属性。焼けた石炭を3体へ浴びせる。' },

  // Magical — Single / Area / All across elements
  { id: 'ma_arc_bolt',      name: '高圧アーク弾',   kind: 'mag',  scope: 'single', element: 'wind',  mult: 175, sp: 15, ailment: 'shock', ailmentChance: 0.35, desc: '風属性。35%で感電を付与。' },
  { id: 'ma_coil_burst',    name: '誘導コイル放電', kind: 'mag',  scope: 'area2',  element: 'wind',  mult: 130, sp: 20, ailment: 'shock', ailmentChance: 0.25, desc: '風属性。2体攻撃＋25%で感電。' },
  { id: 'ma_torch_ray',     name: '溶接バーナー光', kind: 'mag',  scope: 'single', element: 'fire',  mult: 180, sp: 16, ailment: 'burn', ailmentChance: 0.35, desc: '炎属性。35%で火傷を付与。' },
  { id: 'ma_ember_rain',    name: '火の粉ばら撒き', kind: 'mag',  scope: 'all',    element: 'fire',  mult: 110, sp: 25, desc: '炎属性。敵全体へ灼熱の火の粉を降らす。' },
  { id: 'ma_coolant_jet',   name: '不凍液スプレッド', kind: 'mag', scope: 'area2', element: 'water', mult: 130, sp: 20, desc: '水属性。2体に冷気を浴びせる。' },
  { id: 'ma_brine_flood',   name: '塩水高圧奔流',   kind: 'mag',  scope: 'all',    element: 'water', mult: 110, sp: 25, debuff: { stat: 'atk', pct: -15, turns: 2 }, desc: '水属性。全体攻撃＋ATK-15%。' },
  { id: 'ma_lamp_beam',     name: '集光レンズ照射', kind: 'mag',  scope: 'single', element: 'light', mult: 180, sp: 16, desc: '光属性。単体へ高密度の光を収束。' },
  { id: 'ma_neon_flare',    name: '蛍光管ぜん発光', kind: 'mag',  scope: 'all',    element: 'light', mult: 108, sp: 24, ailment: 'blind', ailmentChance: 0.25, desc: '光属性。全体攻撃＋25%で暗闇。' },
  { id: 'ma_noise_spike',   name: '雑音パケット針', kind: 'mag',  scope: 'single', element: 'dark',  mult: 175, sp: 16, ailment: 'silence', ailmentChance: 0.35, desc: '闇属性。35%で沈黙を付与。' },
  { id: 'ma_mire_wave',     name: '泥炭の呪詛波',   kind: 'mag',  scope: 'area3',  element: 'dark',  mult: 115, sp: 22, ailment: 'poison', ailmentChance: 0.3, desc: '闇属性。3体攻撃＋30%で毒。' },
  { id: 'ma_res_melt',      name: '絶縁被膜剥ぎ',   kind: 'mag',  scope: 'single', element: 'none',  mult: 155, sp: 16, debuff: { stat: 'res', pct: -20, turns: 3 }, desc: '無属性。3ターンRES-20%。' },
  { id: 'ma_gravity_drop',  name: '重力重り落とし', kind: 'mag',  scope: 'all',    element: 'none',  mult: 112, sp: 25, desc: '無属性。安定した魔法全体攻撃。' },
  { id: 'ma_gale_duct',     name: '送風ダクト逆流', kind: 'mag',  scope: 'all',    element: 'wind',  mult: 110, sp: 25, desc: '風属性。溜まった突風を敵全体へ吹き戻す。' },

  // Heal & Support
  { id: 'hs_bandage',       name: '応急包帯巻き',   kind: 'heal', scope: 'single', element: 'none',  mult: 165, sp: 14, desc: '味方単体のHPをINT基準で大きく回復。' },
  { id: 'hs_spray_pair',    name: '消毒霧吹き',     kind: 'heal', scope: 'area2',  element: 'water', mult: 120, sp: 20, cleanse: true, desc: '味方2体のHP回復＋状態異常を解除。' },
  { id: 'hs_field_aid',     name: '野戦一斉手当て', kind: 'heal', scope: 'all',    element: 'light', mult: 95,  sp: 26, desc: '味方全体のHPを回復。' },
  { id: 'bs_taunt_wall',    name: '鉄板構え挑発',   kind: 'buff', scope: 'self',   element: 'none',  mult: 100, sp: 14, buff: { stat: 'def', pct: 30, turns: 3 }, tauntTurns: 3, desc: '自身3ターンDEF+30%＆敵の狙いを集める。' },
  { id: 'bs_rally_drum',    name: '現場の掛け声',   kind: 'buff', scope: 'all',    element: 'none',  mult: 100, sp: 22, buff: { stat: 'atk', pct: 20, turns: 3 }, buff2: { stat: 'int', pct: 20, turns: 3 }, desc: '味方全体3ターンATK/INT+20%。' },
  { id: 'bs_focus_eye',     name: '検品ルーペ凝視', kind: 'buff', scope: 'all',    element: 'none',  mult: 100, sp: 20, buff: { stat: 'crt', pct: 18, turns: 3 }, buff2: { stat: 'spd', pct: 15, turns: 3 }, desc: '味方全体3ターンCRT+18%・SPD+15%。' },
  { id: 'hs_hot_soup',      name: '炊き出しの豚汁', kind: 'heal', scope: 'area3',  element: 'fire',  mult: 105, sp: 22, buff: { stat: 'atk', pct: 15, turns: 3 }, desc: '味方3体のHP回復＋3ターンATK+15%。' },
  { id: 'bs_sandbag',       name: '土のう積み',     kind: 'buff', scope: 'all',    element: 'none',  mult: 100, sp: 21, buff: { stat: 'def', pct: 22, turns: 3 }, buff2: { stat: 'res', pct: 22, turns: 3 }, desc: '味方全体3ターンDEF/RES+22%。' },
  { id: 'bs_double_shift',  name: '連勤明けの気合', kind: 'buff', scope: 'self',   element: 'none',  mult: 100, sp: 15, buff: { stat: 'atk', pct: 38, turns: 3 }, buff2: { stat: 'int', pct: 38, turns: 3 }, desc: '自身3ターンATK/INT+38%。' }
]);

/* =========================================================
   40 Random-Pool Passives (for Skill Book slots 1-9)
   NOTE: HP & SP natural recovery exists ONLY via passives!
   ========================================================= */
export const POOL_PASSIVES = deepFreeze([
  // HP & SP Natural Recovery (Exclusive source of regen!)
  { id: 'pp_hp_regen_s',   name: '応急再生回路',     effect: { hpRegenPct: 4 },              desc: '毎ターン終了時、最大HPの4%を自然回復。' },
  { id: 'pp_hp_regen_m',   name: '生体修復ジェル',   effect: { hpRegenPct: 8 },              desc: '毎ターン終了時、最大HPの8%を自然回復。' },
  { id: 'pp_sp_regen_s',   name: '補助乾電池',       effect: { spRegenFlat: 6 },             desc: '毎ターン終了時、SPを6自然回復。' },
  { id: 'pp_sp_regen_m',   name: '小型発電ダイナモ', effect: { spRegenFlat: 13 },            desc: '毎ターン終了時、SPを13自然回復。' },
  { id: 'pp_post_recover', name: '戦闘後の深呼吸',   effect: { postHpPct: 12, postSpFlat: 14 }, desc: '戦闘勝利時、HP12%・SP14を自然回復。' },
  { id: 'pp_sp_save',      name: '省電力配線',       effect: { spCostPct: -18 },             desc: '全アクティブスキルの消費SPを18%軽減。' },

  // Stat Percentage & Flat Boosts
  { id: 'pp_hp_pct',       name: '分厚い作業着',     effect: { hpPct: 14 },                  desc: '最大HP+14%。' },
  { id: 'pp_sp_pct',       name: '増設コンデンサ',   effect: { spPct: 18 },                  desc: '最大SP+18%。' },
  { id: 'pp_atk_pct',      name: '現場の腕力',       effect: { atkPct: 14 },                 desc: 'ATK+14%。' },
  { id: 'pp_def_pct',      name: '二重鉄板裏打ち',   effect: { defPct: 16 },                 desc: 'DEF+16%。' },
  { id: 'pp_int_pct',      name: '高速暗算癖',       effect: { intPct: 14 },                 desc: 'INT+14%。' },
  { id: 'pp_res_pct',      name: '鉛入りエプロン',   effect: { resPct: 16 },                 desc: 'RES+16%。' },
  { id: 'pp_spd_pct',      name: '軽量ブーツ改造',   effect: { spdPct: 15 },                 desc: 'SPD+15%。' },
  { id: 'pp_atk_flat',     name: '鍛えた握力',       effect: { atkFlat: 240 },               desc: 'ATK+240。' },
  { id: 'pp_int_flat',     name: '古書の記憶術',     effect: { intFlat: 240 },               desc: 'INT+240。' },
  { id: 'pp_hp_flat',      name: '頑丈な骨格',       effect: { hpFlat: 550 },                desc: '最大HP+550。' },
  { id: 'pp_def_res_flat', name: '防塵防滴シール',   effect: { defFlat: 180, resFlat: 180 }, desc: 'DEF+180・RES+180。' },
  { id: 'pp_spd_flat',     name: '早歩き常習',       effect: { spdFlat: 220 },               desc: 'SPD+220。' },

  // Critical & Damage Scaling
  { id: 'pp_crt_s',        name: '隙間見切り',       effect: { crtFlat: 9 },                 desc: 'CRT+9%。' },
  { id: 'pp_crt_m',        name: '急所マーキング',   effect: { crtFlat: 17 },                desc: 'CRT+17%。' },
  { id: 'pp_crtd_s',       name: 'てこの原理',       effect: { crtdFlat: 35 },               desc: 'CRT.D+35%。' },
  { id: 'pp_crtd_m',       name: '全力振り抜き',     effect: { crtdFlat: 75 },               desc: 'CRT.D+75%。' },
  { id: 'pp_phys_up',      name: '打撃のコツ',       effect: { physDmgPct: 14 },             desc: '物理ダメージ+14%。' },
  { id: 'pp_mag_up',       name: '詠唱短縮メモ',     effect: { magDmgPct: 14 },              desc: '魔法ダメージ+14%。' },
  { id: 'pp_heal_up',      name: '清潔な処置台',     effect: { healPct: 22 },                desc: '回復スキル効果+22%。' },
  { id: 'pp_boss_slayer',  name: '大物解体手順',     effect: { bossDmgPct: 20 },             desc: 'ボスへの与ダメージ+20%。' },

  // Elemental & Defense / Ailment Resist
  { id: 'pp_el_fire',      name: '火種常備',         effect: { elFirePct: 18 },              desc: '炎属性ダメージ+18%。' },
  { id: 'pp_el_water',     name: '結露制御',         effect: { elWaterPct: 18 },             desc: '水属性ダメージ+18%。' },
  { id: 'pp_el_wind',      name: '風向き読み',       effect: { elWindPct: 18 },              desc: '風属性ダメージ+18%。' },
  { id: 'pp_el_light',     name: '反射板磨き',       effect: { elLightPct: 18 },             desc: '光属性ダメージ+18%。' },
  { id: 'pp_el_dark',      name: '裏帳簿の勘',       effect: { elDarkPct: 18 },              desc: '闇属性ダメージ+18%。' },
  { id: 'pp_ail_res',      name: '免疫ワクチン接種', effect: { ailResistPct: 45, dmgReducePct: 8 }, desc: '状態異常耐性+45%・被ダメージ-8%。' },
  { id: 'pp_hp_def',       name: '厚手の腹巻き',     effect: { hpPct: 9, defPct: 9 },        desc: '最大HP+9%・DEF+9%。' },

  // On-hit, last stand and haul bonuses
  { id: 'pp_drain',        name: '転んでも拾う手',   effect: { drainPct: 5 },                desc: '与えたダメージの5%だけHP回復（1回の行動で最大HPの15%まで）。' },
  { id: 'pp_guts',         name: '最後の踏ん張り',   effect: { guts: 1 },                    desc: '派遣1回につき1度だけ、倒れる攻撃をHP1で耐える。' },
  { id: 'pp_ail_up',       name: '薬品の目利き',     effect: { ailChancePct: 30 },           desc: '状態異常の付与率が1.3倍になる。' },
  { id: 'pp_kill_sp',      name: '手早い片付け',     effect: { killSpFlat: 14 },             desc: '敵を1体倒すたびSPを14回復。' },
  { id: 'pp_crt_mix',      name: '研ぎ直しの習慣',   effect: { crtFlat: 8, crtdFlat: 28 },   desc: 'CRT+8%・CRT.D+28%。' },
  { id: 'pp_gold_up',      name: '自販機の下の小銭', effect: { goldPct: 12 },                desc: '派遣で得る資金+12%（部隊で合算、最大+100%）。' },
  { id: 'pp_exp_up',       name: '几帳面な作業日報', effect: { expPct: 10 },                 desc: '派遣で得るEXP+10%（部隊で合算、最大+100%）。' }
]);

/* =========================================================
   34 Fixed Lv.100 Final Signature Skills (Slot 10 of Books)
   ========================================================= */
export const FINAL_ACTIVES = deepFreeze([
  { id: 'fa_mall_shutter',   name: '非常シャッター圧潰',   kind: 'phys', scope: 'all',    element: 'none',  mult: 175, sp: 34, desc: '無属性。重い防火扉のように敵全体を押し潰す。' },
  { id: 'fa_cart_ram',       name: '山積みカート暴走',     kind: 'phys', scope: 'single', element: 'fire',  mult: 290, sp: 28, ailment: 'burn', ailmentChance: 0.5, desc: '炎属性。単体へ超高速突進＋50%で火傷。' },
  { id: 'fa_third_rail',     name: '第三軌条ショート解放', kind: 'mag',  scope: 'all',    element: 'wind',  mult: 185, sp: 36, ailment: 'shock', ailmentChance: 0.45, desc: '風属性。敵全体へ高圧放電＋45%で感電。' },
  { id: 'fa_tunnel_pierce',  name: 'シールド掘進機突き',   kind: 'phys', scope: 'single', element: 'none',  mult: 320, sp: 32, debuff: { stat: 'def', pct: -30, turns: 3 }, desc: '無属性。単体へ極大打撃＋DEF-30%。' },
  { id: 'fa_slag_furnace',   name: '高炉一斉吹き出し',     kind: 'mag',  scope: 'area3',  element: 'fire',  mult: 225, sp: 34, ailment: 'burn', ailmentChance: 0.5, desc: '炎属性。3体を焼き払う＋50%で火傷。' },
  { id: 'fa_piston_hammer',  name: '蒸気ハンマー連打',     kind: 'phys', scope: 'single', element: 'fire',  mult: 310, sp: 30, critBonus: 20, desc: '炎属性。会心率+20%の単体超重撃。' },
  { id: 'fa_triage_all',     name: '緊急総治療プロトコル', kind: 'heal', scope: 'all',    element: 'water', mult: 190, sp: 38, cleanse: true, desc: '味方全体のHPを大幅回復＋状態異常を全解除。' },
  { id: 'fa_toxin_mist',     name: '廃液タンク開放',       kind: 'mag',  scope: 'all',    element: 'dark',  mult: 175, sp: 35, ailment: 'poison', ailmentChance: 0.55, desc: '闇属性。敵全体攻撃＋55%で毒。' },
  { id: 'fa_root_override',  name: '特権回線強制切断',     kind: 'mag',  scope: 'single', element: 'dark',  mult: 315, sp: 32, ailment: 'silence', ailmentChance: 0.55, desc: '闇属性。単体極大＋55%で沈黙。' },
  { id: 'fa_cool_cascade',   name: '液冷パイプ大決壊',     kind: 'mag',  scope: 'all',    element: 'water', mult: 185, sp: 36, debuff: { stat: 'spd', pct: -25, turns: 3 }, desc: '水属性。全体攻撃＋3ターンSPD-25%。' },
  { id: 'fa_censor_light',   name: '禁書焼却炉・白熱',     kind: 'mag',  scope: 'area2',  element: 'light', mult: 255, sp: 34, ailment: 'blind', ailmentChance: 0.5, desc: '光属性。2体を焼き切る＋50%で暗闇。' },
  { id: 'fa_bell_toll',      name: '錆び鐘の大共鳴',       kind: 'buff', scope: 'all',    element: 'light', mult: 100, sp: 34, buff: { stat: 'atk', pct: 35, turns: 4 }, buff2: { stat: 'int', pct: 35, turns: 4 }, desc: '味方全体4ターンATK/INT+35%の号令。' },
  { id: 'fa_orbital_drop',   name: '貨物コンテナ自由落下', kind: 'phys', scope: 'area3',  element: 'none',  mult: 230, sp: 36, desc: '無属性。軌道上から3体をまとめて押し潰す。' },
  { id: 'fa_vac_vent',       name: '減圧バルブ全開',       kind: 'mag',  scope: 'all',    element: 'wind',  mult: 190, sp: 36, debuff: { stat: 'res', pct: -25, turns: 3 }, desc: '風属性。全体攻撃＋3ターンRES-25%。' },
  { id: 'fa_cryo_lance',     name: '極低温アンモニア槍',   kind: 'phys', scope: 'single', element: 'water', mult: 330, sp: 33, ailment: 'bleed', ailmentChance: 0.5, desc: '水属性。単体極大＋50%で出血。' },
  { id: 'fa_hull_breach',    name: '隔壁破断・濁流',       kind: 'mag',  scope: 'area3',  element: 'water', mult: 230, sp: 35, desc: '水属性。3体を呑み込む極寒の奔流。' },
  { id: 'fa_audit_seal',     name: '資産差押え強制執行',   kind: 'mag',  scope: 'single', element: 'dark',  mult: 340, sp: 34, debuff: { stat: 'def', pct: -25, turns: 3 }, desc: '闇属性。単体へ容赦ない極大術式＋DEF-25%。' },
  { id: 'fa_gilded_volley',  name: '儀礼砲一斉斉射',       kind: 'phys', scope: 'all',    element: 'light', mult: 190, sp: 38, desc: '光属性。敵全体へ重装砲撃を浴びせる。' },
  { id: 'fa_solar_mirror',   name: '衛星反射鏡・焦熱点',   kind: 'mag',  scope: 'single', element: 'light', mult: 355, sp: 36, critBonus: 20, desc: '光属性。会心率+20%の単体収束光線。' },
  { id: 'fa_debris_storm',   name: '軌道デブリ散弾雨',     kind: 'phys', scope: 'all',    element: 'wind',  mult: 195, sp: 38, ailment: 'bleed', ailmentChance: 0.4, desc: '風属性。全体攻撃＋40%で出血。' },
  { id: 'fa_reactor_vent',   name: '零号炉心・臨界噴射',   kind: 'mag',  scope: 'single', element: 'fire',  mult: 390, sp: 40, ailment: 'burn', ailmentChance: 0.65, desc: '炎属性。単体へ最大級の熱線＋65%で火傷。' },
  { id: 'fa_iron_bastion',   name: '多重隔壁総展開',       kind: 'buff', scope: 'all',    element: 'none',  mult: 100, sp: 36, buff: { stat: 'def', pct: 40, turns: 4 }, buff2: { stat: 'res', pct: 40, turns: 4 }, desc: '味方全体4ターンDEF/RES+40%の堅陣。' },
  { id: 'fa_archive_erase',  name: '台帳抹消・黒塗り',     kind: 'mag',  scope: 'all',    element: 'dark',  mult: 215, sp: 42, debuff: { stat: 'res', pct: -30, turns: 3 }, desc: '闇属性。敵全体へ極大魔法＋RES-30%。' },
  { id: 'fa_final_verdict',  name: '終端杭打ち・全出力',   kind: 'phys', scope: 'single', element: 'none',  mult: 420, sp: 42, critBonus: 30, desc: '無属性。会心率+30%・規格外の単体最終打撃。' },
  { id: 'fa_boiler_flood',   name: '大釜ひっくり返し',     kind: 'mag',  scope: 'area3',  element: 'water', mult: 215, sp: 33, debuff: { stat: 'atk', pct: -20, turns: 3 }, desc: '水属性。3体へ熱湯を浴びせる＋3ターンATK-20%。' },
  { id: 'fa_soot_dragon',    name: '煙突の煤払い・大風',   kind: 'phys', scope: 'all',    element: 'wind',  mult: 172, sp: 34, ailment: 'blind', ailmentChance: 0.4, desc: '風属性。敵全体攻撃＋40%で暗闇。' },
  { id: 'fa_gantry_drop',    name: 'ガントリー吊り荷切り', kind: 'phys', scope: 'area2',  element: 'none',  mult: 260, sp: 33, ailment: 'shock', ailmentChance: 0.4, desc: '無属性。2体へ40フィートの箱を落とす＋40%で感電。' },
  { id: 'fa_harbor_chant',   name: '荷揚げ唄の音頭',       kind: 'buff', scope: 'all',    element: 'none',  mult: 100, sp: 32, buff: { stat: 'atk', pct: 30, turns: 4 }, buff2: { stat: 'spd', pct: 25, turns: 4 }, desc: '味方全体4ターンATK+30%・SPD+25%。' },
  { id: 'fa_snow_plow',      name: '除雪車頭・押し通し',   kind: 'phys', scope: 'all',    element: 'water', mult: 188, sp: 36, debuff: { stat: 'spd', pct: -25, turns: 3 }, desc: '水属性。敵全体攻撃＋3ターンSPD-25%。' },
  { id: 'fa_night_kitchen',  name: '食堂車の夜食配膳',     kind: 'heal', scope: 'all',    element: 'fire',  mult: 165, sp: 36, buff: { stat: 'res', pct: 25, turns: 3 }, desc: '味方全体のHP回復＋3ターンRES+25%。' },
  { id: 'fa_egg_barrage',    name: '採卵レーン逆回転',     kind: 'phys', scope: 'area3',  element: 'light', mult: 245, sp: 36, critBonus: 15, desc: '光属性。会心率+15%で3体へ硬い卵を撃ち込む。' },
  { id: 'fa_dome_lamp',      name: '育雛ランプ最大照度',   kind: 'mag',  scope: 'all',    element: 'fire',  mult: 196, sp: 37, ailment: 'burn', ailmentChance: 0.45, desc: '炎属性。敵全体攻撃＋45%で火傷。' },
  { id: 'fa_lost_claim',     name: '保管期限切れ・一斉処分', kind: 'mag', scope: 'all',   element: 'light', mult: 225, sp: 43, debuff: { stat: 'def', pct: -30, turns: 3 }, desc: '光属性。敵全体へ極大魔法＋DEF-30%。' },
  { id: 'fa_thousand_hands', name: '千手棚卸し',           kind: 'phys', scope: 'area2',  element: 'dark',  mult: 360, sp: 42, ailment: 'bleed', ailmentChance: 0.55, desc: '闇属性。2体へ息つく間もない連打＋55%で出血。' }
]);

export const ACTIVE_BY_ID = new Map(
  [...POOL_ACTIVES, ...FINAL_ACTIVES].map((s) => [s.id, s])
);

export const PASSIVE_BY_ID = new Map(
  POOL_PASSIVES.map((p) => [p.id, p])
);
