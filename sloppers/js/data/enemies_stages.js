(function (G) {
  'use strict';

  function esk(id, name, bp, power, hits, dmgType, target, opts) {
    return Object.assign({
      id, name, bp, power, hits, dmgType, target,
      buff: null, debuff: null, ailment: null, heal: 0, breakPow: 14, vfx: null, desc: ''
    }, opts || {});
  }

  function eab(name, type, val, desc) {
    return { name, type, val, desc };
  }

  // ===========================================================================
  // 23 ENEMIES (8 Normal + 6 Area Bosses + 6 Raid Dragons + 3 World Bosses)
  // Normal enemies: 0 abilities, 2 skills.
  // Bosses: 1-3 abilities, 3 skills, and EVERY boss has its OWN unique Skill 3 VFX!
  // ZERO insect enemies!
  // ===========================================================================
  const ENEMIES = [
    // --- 8 NORMAL ENEMIES (0 abilities, 2 skills) ---
    {
      id: 'en_golem_arc', name: '魔導ゴーレム', sprite: 'en_golem_arc', isBoss: false,
      rarity: 'N', element: 'neutral', race: 'machine', cls: 'knight',
      base: { hp: 520, atk: 62, mag: 44, def: 72, mdef: 58, spd: 82 },
      breakMax: 80, abilities: [],
      skills: [
        esk('eg1', '魔石ナックル', 0, 1.00, 1, 'phys', 'single', { desc: '重い魔石の拳で単体を殴打' }),
        esk('eg2', 'アーク・クラッシュ', 3, 1.36, 1, 'phys', 'area2', { debuff: 'def_down', desc: '衝撃波で範囲2体へ攻撃＋防御低下' })
      ]
    },
    {
      id: 'en_cyber_hound', name: 'サイバーハウンド', sprite: 'en_cyber_hound', isBoss: false,
      rarity: 'R', element: 'fire', race: 'beast', cls: 'assassin',
      base: { hp: 460, atk: 74, mag: 38, def: 48, mdef: 46, spd: 118 },
      breakMax: 70, abilities: [],
      skills: [
        esk('eh1', 'プラズマ牙', 0, 1.00, 2, 'phys', 'single', { desc: '素早い2連噛みつき攻撃' }),
        esk('eh2', 'ヒートラッシュ', 3, 1.38, 2, 'phys', 'single', { ailment: 'burn', desc: '炎熱を帯びた突進＋火傷付与' })
      ]
    },
    {
      id: 'en_frost_spirit', name: '氷晶スピリット', sprite: 'en_frost_spirit', isBoss: false,
      rarity: 'R', element: 'water', race: 'fairy', cls: 'wizard',
      base: { hp: 480, atk: 36, mag: 78, def: 46, mdef: 72, spd: 104 },
      breakMax: 75, abilities: [],
      skills: [
        esk('ef1', 'アイシクル針', 0, 1.02, 1, 'magic', 'single', { desc: '冷気の結晶を飛ばす水魔法' }),
        esk('ef2', 'チル・ミスト', 3, 1.32, 1, 'magic', 'area2', { ailment: 'freeze', desc: '凍える霧で範囲2体へ水魔法＋凍結' })
      ]
    },
    {
      id: 'en_mecha_trooper', name: '機甲トルーパー', sprite: 'en_mecha_trooper', isBoss: false,
      rarity: 'SR', element: 'light', race: 'machine', cls: 'mechanic',
      base: { hp: 560, atk: 76, mag: 54, def: 68, mdef: 62, spd: 98 },
      breakMax: 85, abilities: [],
      skills: [
        esk('em1', 'パルスライフル', 0, 1.02, 2, 'phys', 'single', { desc: '光粒子ライフルによる2連射撃' }),
        esk('em2', '閃光グレネード', 3, 1.34, 1, 'phys', 'area2', { debuff: 'atk_down', desc: '閃光弾で範囲2体へ攻撃＋攻撃低下' })
      ]
    },
    {
      id: 'en_star_wyvern', name: '星翔ワイバーン', sprite: 'en_star_wyvern', isBoss: false,
      rarity: 'SR', element: 'wind', race: 'dragon', cls: 'archer',
      base: { hp: 540, atk: 80, mag: 62, def: 56, mdef: 60, spd: 116 },
      breakMax: 85, abilities: [],
      skills: [
        esk('ew1', 'ゲイルフェザー', 0, 1.02, 2, 'phys', 'single', { desc: '鋭い風羽根を2連射出' }),
        esk('ew2', 'スカイダイブ嵐', 3, 1.38, 1, 'phys', 'area3', { desc: '上空からの強襲で範囲3体へ風攻撃' })
      ]
    },
    {
      id: 'en_astral_knight', name: '星界の衛士', sprite: 'en_astral_knight', isBoss: false,
      rarity: 'SSR', element: 'light', race: 'god', cls: 'warrior',
      base: { hp: 620, atk: 84, mag: 66, def: 74, mdef: 70, spd: 102 },
      breakMax: 95, abilities: [],
      skills: [
        esk('ea1', '星剣一閃', 0, 1.05, 1, 'phys', 'single', { desc: '光を纏う剣で単体を斬り裂く' }),
        esk('ea2', 'アストラル・クロス', 3, 1.42, 2, 'phys', 'area2', { buff: 'def_up', desc: '範囲2連光斬撃＋自身防御上昇' })
      ]
    },
    {
      id: 'en_beast_berserker', name: '狂牙の獣戦士', sprite: 'en_beast_berserker', isBoss: false,
      rarity: 'SR', element: 'fire', race: 'beast', cls: 'warrior',
      base: { hp: 600, atk: 86, mag: 36, def: 58, mdef: 48, spd: 108 },
      breakMax: 90, abilities: [],
      skills: [
        esk('eb1', 'ビースト斧撃', 0, 1.06, 1, 'phys', 'single', { desc: '剛腕の戦斧による一撃' }),
        esk('eb2', 'ワイルド・スイング', 3, 1.40, 2, 'phys', 'area2', { buff: 'atk_up', desc: '範囲2連薙ぎ払い＋自身攻撃上昇' })
      ]
    },
    {
      id: 'en_shadow_mage', name: '深淵の魔導士', sprite: 'en_shadow_mage', isBoss: false,
      rarity: 'SSR', element: 'dark', race: 'monster', cls: 'wizard',
      base: { hp: 510, atk: 40, mag: 88, def: 52, mdef: 76, spd: 106 },
      breakMax: 85, abilities: [],
      skills: [
        esk('es1', 'シャドウ弾', 0, 1.04, 1, 'magic', 'single', { desc: '闇の魔力弾を放つ' }),
        esk('es2', 'ヴェノム・カース', 3, 1.38, 1, 'magic', 'area2', { ailment: 'poison', desc: '呪いの霧で範囲2体へ闇魔法＋毒' })
      ]
    },

    // --- 6 AREA BOSSES (1-3 abilities, 3 skills, unique Skill 3 VFX) ---
    {
      id: 'boss_area1', name: '学園守護卿アルカディア', sprite: 'boss_area1', isBoss: true,
      rarity: 'SR', element: 'light', race: 'god', cls: 'wizard',
      base: { hp: 2200, atk: 78, mag: 112, def: 84, mdef: 96, spd: 104 },
      breakMax: 160,
      abilities: [
        eab('蒼穹の魔障壁', 'dmg_cut', 0.12, '自身の被ダメージを12%軽減'),
        eab('賢者の書', 'mag_up_pct', 0.14, '自身の魔法攻撃力+14%')
      ],
      skills: [
        esk('ba1_1', 'ルーン・レイ', 0, 1.05, 1, 'magic', 'single', { desc: '単体へ光魔法の矢を放つ' }),
        esk('ba1_2', 'アーク・サークル', 3, 1.38, 1, 'magic', 'area2', { buff: 'def_up', desc: '範囲2体へ魔法陣攻撃＋防御上昇' }),
        esk('ba1_3', 'アルカディア・ジャッジメント', 5, 1.72, 2, 'magic', 'all', { debuff: 'def_down', vfx: 's3_boss_area1', desc: '敵全体へ審判の魔導光2連＋防御低下' })
      ]
    },
    {
      id: 'boss_area2', name: '電脳覇王オーバークロック', sprite: 'boss_area2', isBoss: true,
      rarity: 'SSR', element: 'dark', race: 'machine', cls: 'assassin',
      base: { hp: 3100, atk: 124, mag: 94, def: 94, mdef: 88, spd: 126 },
      breakMax: 190,
      abilities: [
        eab('高速演算', 'spd_up_pct', 0.14, '自身の行動速度+14%'),
        eab('暗黒回路', 'elem_up', 0.16, '闇属性ダメージ+16%')
      ],
      skills: [
        esk('ba2_1', 'サイバー斬', 0, 1.05, 2, 'phys', 'single', { desc: '電脳刃による単体2連撃' }),
        esk('ba2_2', 'システム・ハック', 3, 1.40, 1, 'magic', 'area2', { debuff: 'atk_down', ailment: 'stun', desc: '範囲2体へ妨害電撃＋攻撃低下' }),
        esk('ba2_3', 'オーバークロック・ゼロ', 5, 1.78, 3, 'phys', 'all', { debuff: 'def_down', vfx: 's3_boss_area2', desc: '敵全体へ3連の電脳嵐を放つ' })
      ]
    },
    {
      id: 'boss_area3', name: '氷晶女帝フロストリア', sprite: 'boss_area3', isBoss: true,
      rarity: 'SSR', element: 'water', race: 'fairy', cls: 'wizard',
      base: { hp: 4100, atk: 84, mag: 142, def: 102, mdef: 126, spd: 112 },
      breakMax: 210,
      abilities: [
        eab('絶対零度の衣', 'dmg_cut', 0.14, '自身の被ダメージを14%軽減'),
        eab('氷精の王冠', 'elem_up', 0.18, '水属性ダメージ+18%')
      ],
      skills: [
        esk('ba3_1', 'クリスタル・ダート', 0, 1.05, 2, 'magic', 'single', { desc: '鋭利な氷柱を2連射出' }),
        esk('ba3_2', 'ダイアモンド・ヴェール', 3, 1.38, 1, 'magic', 'area3', { ailment: 'freeze', desc: '範囲3体へ吹雪＋凍結付与' }),
        esk('ba3_3', 'エターナル・ブリザード', 5, 1.82, 2, 'magic', 'all', { ailment: 'freeze', debuff: 'atk_down', vfx: 's3_boss_area3', desc: '敵全体へ永久凍土の氷嵐2連' })
      ]
    },
    {
      id: 'boss_area4', name: '鉄機要塞アイアン・レックス', sprite: 'boss_area4', isBoss: true,
      rarity: 'UR', element: 'fire', race: 'machine', cls: 'mechanic',
      base: { hp: 5400, atk: 158, mag: 108, def: 138, mdef: 112, spd: 102 },
      breakMax: 240,
      abilities: [
        eab('重装甲バルクヘッド', 'dmg_cut', 0.16, '自身の被ダメージを16%軽減'),
        eab('核融合出力', 'atk_up_pct', 0.16, '自身の物理攻撃力+16%'),
        eab('緊急修復', 'heal_up', 0.20, '回復効果+20%')
      ],
      skills: [
        esk('ba4_1', 'パイルバンカー', 0, 1.10, 1, 'phys', 'single', { desc: '高圧鋼杭で単体を貫く' }),
        esk('ba4_2', 'ミサイル一斉射', 3, 1.42, 2, 'phys', 'area3', { ailment: 'burn', desc: '範囲3体へ2連爆撃＋火傷' }),
        esk('ba4_3', 'メガトン・ギガキャノン', 5, 2.24, 3, 'phys', 'single', { debuff: 'def_down', vfx: 's3_boss_area4', desc: '単体へ必殺の超高出力荷電砲3連' })
      ]
    },
    {
      id: 'boss_area5', name: '星環竜オメガ・スター', sprite: 'boss_area5', isBoss: true,
      rarity: 'UR', element: 'wind', race: 'dragon', cls: 'warrior',
      base: { hp: 6800, atk: 172, mag: 154, def: 132, mdef: 134, spd: 124 },
      breakMax: 270,
      abilities: [
        eab('星間気流', 'spd_up_pct', 0.16, '自身の行動速度+16%'),
        eab('竜鱗の煌き', 'dmg_cut', 0.15, '自身の被ダメージを15%軽減'),
        eab('軌道加速', 'multi_up', 0.15, '連撃ダメージ+15%')
      ],
      skills: [
        esk('ba5_1', 'スター・クロー', 0, 1.08, 2, 'phys', 'single', { desc: '星光を纏う竜爪の2連撃' }),
        esk('ba5_2', 'コメット・ストーム', 3, 1.44, 2, 'magic', 'area3', { debuff: 'def_down', desc: '範囲3体へ流星嵐2連＋防御低下' }),
        esk('ba5_3', 'ギャラクシー・ノヴァ', 5, 1.90, 3, 'magic', 'all', { buff: 'spd_up', vfx: 's3_boss_area5', desc: '敵全体へ銀河を裂く星嵐3連' })
      ]
    },
    {
      id: 'boss_area6', name: '境界神アストラル・ゼノ', sprite: 'boss_area6', isBoss: true,
      rarity: 'LR', element: 'neutral', race: 'god', cls: 'priest',
      base: { hp: 8600, atk: 168, mag: 186, def: 148, mdef: 158, spd: 122 },
      breakMax: 300,
      abilities: [
        eab('境界の理', 'dmg_cut', 0.18, '自身の被ダメージを18%軽減'),
        eab('星界の権能', 'mag_up_pct', 0.18, '自身の魔法攻撃力+18%'),
        eab('永遠なる循環', 'bp_regen', 1, '3行動ごとにBP+1を追加獲得')
      ],
      skills: [
        esk('ba6_1', '次元波動', 0, 1.08, 2, 'magic', 'single', { desc: '空間を歪める無属性2連波動' }),
        esk('ba6_2', '神域の再構築', 3, 1.42, 1, 'magic', 'area3', { buff: 'atk_up', heal: 0.08, desc: '範囲3体へ裁き＋自身強化＆回復' }),
        esk('ba6_3', 'アストラル・エンド', 5, 1.96, 3, 'magic', 'all', { debuff: 'def_down', vfx: 's3_boss_area6', desc: '世界境界を揺るがす終焉の星環3連' })
      ]
    },

    // --- 6 RAID DRAGONS (Lv.1-10 scaled in content_rules, unique Skill 3 VFX) ---
    {
      id: 'raid_dragon_fire', name: '紅蓮災竜イグニザード', sprite: 'raid_dragon_fire', isBoss: true,
      rarity: 'UR', element: 'fire', race: 'dragon', cls: 'warrior',
      base: { hp: 9200, atk: 162, mag: 148, def: 126, mdef: 118, spd: 114 },
      breakMax: 280,
      abilities: [
        eab('灼熱の外殻', 'elem_up', 0.22, '炎属性ダメージ+22%'),
        eab('災竜の威圧', 'atk_up_pct', 0.15, '自身の攻撃力+15%'),
        eab('溶岩再生', 'dmg_cut', 0.12, '被ダメージ12%軽減')
      ],
      skills: [
        esk('rf1', 'フレイムファング', 0, 1.08, 2, 'phys', 'single', { ailment: 'burn', desc: '単体2連炎牙＋火傷' }),
        esk('rf2', 'マグマ・ブレス', 3, 1.44, 1, 'magic', 'area3', { ailment: 'burn', desc: '範囲3体へ灼熱の炎息＋火傷' }),
        esk('rf3', 'インフェルノ・カタストロフ', 5, 1.92, 3, 'magic', 'all', { ailment: 'burn', vfx: 's3_raid_fire', desc: '戦場全体を焼き尽くす紅蓮竜咆3連' })
      ]
    },
    {
      id: 'raid_dragon_water', name: '蒼海災竜レヴィアノス', sprite: 'raid_dragon_water', isBoss: true,
      rarity: 'UR', element: 'water', race: 'dragon', cls: 'wizard',
      base: { hp: 9400, atk: 138, mag: 168, def: 124, mdef: 136, spd: 112 },
      breakMax: 280,
      abilities: [
        eab('深海の護り', 'dmg_cut', 0.14, '被ダメージ14%軽減'),
        eab('潮流支配', 'elem_up', 0.22, '水属性ダメージ+22%'),
        eab('冷徹な瞳', 'mag_up_pct', 0.15, '自身の魔力+15%')
      ],
      skills: [
        esk('rw1', 'タイダル・テール', 0, 1.08, 1, 'phys', 'single', { desc: '激流を纏う尾撃' }),
        esk('rw2', 'アビス・ウェーブ', 3, 1.44, 1, 'magic', 'area3', { ailment: 'freeze', desc: '範囲3体へ深海の大波＋凍結' }),
        esk('rw3', 'メイルシュトローム', 5, 1.92, 3, 'magic', 'all', { ailment: 'freeze', vfx: 's3_raid_water', desc: '敵全体を飲み込む大渦潮3連' })
      ]
    },
    {
      id: 'raid_dragon_wind', name: '翠嵐災竜テンペストル', sprite: 'raid_dragon_wind', isBoss: true,
      rarity: 'UR', element: 'wind', race: 'dragon', cls: 'assassin',
      base: { hp: 8800, atk: 168, mag: 142, def: 118, mdef: 118, spd: 132 },
      breakMax: 270,
      abilities: [
        eab('暴風の翼', 'spd_up_pct', 0.18, '自身の行動速度+18%'),
        eab('裂空の風', 'elem_up', 0.22, '風属性ダメージ+22%'),
        eab('疾風連撃', 'multi_up', 0.16, '連撃ダメージ+16%')
      ],
      skills: [
        esk('rn1', 'ソニック・ウィング', 0, 1.06, 2, 'phys', 'single', { desc: '音速の翼刃による2連撃' }),
        esk('rn2', 'ハリケーン・ブレス', 3, 1.44, 2, 'magic', 'area3', { debuff: 'def_down', desc: '範囲3体へ竜巻の息吹2連' }),
        esk('rn3', 'テンペスト・ヴォルテックス', 5, 1.90, 4, 'phys', 'all', { buff: 'spd_up', vfx: 's3_raid_wind', desc: '敵全体を斬り刻む超大竜巻4連' })
      ]
    },
    {
      id: 'raid_dragon_light', name: '聖輝災竜ルミナス・レクス', sprite: 'raid_dragon_light', isBoss: true,
      rarity: 'LR', element: 'light', race: 'dragon', cls: 'knight',
      base: { hp: 9800, atk: 160, mag: 162, def: 138, mdef: 136, spd: 116 },
      breakMax: 300,
      abilities: [
        eab('黄金の聖鱗', 'dmg_cut', 0.16, '被ダメージ16%軽減'),
        eab('天光の威光', 'elem_up', 0.22, '光属性ダメージ+22%'),
        eab('裁きの波動', 'crit_up', 0.18, 'クリティカル率+18%')
      ],
      skills: [
        esk('rl1', 'ホーリー・クロー', 0, 1.08, 2, 'phys', 'single', { desc: '聖光の竜爪2連撃' }),
        esk('rl2', 'シャイニング・レイ', 3, 1.46, 1, 'magic', 'area3', { debuff: 'atk_down', desc: '範囲3体へ聖光柱＋攻撃低下' }),
        esk('rl3', 'セラフィック・ジャッジ', 5, 1.95, 3, 'magic', 'all', { buff: 'def_up', vfx: 's3_raid_light', desc: '天より降り注ぐ審判の聖光雨3連' })
      ]
    },
    {
      id: 'raid_dragon_dark', name: '黒蝕災竜エクリプシオン', sprite: 'raid_dragon_dark', isBoss: true,
      rarity: 'LR', element: 'dark', race: 'dragon', cls: 'wizard',
      base: { hp: 9600, atk: 154, mag: 174, def: 126, mdef: 134, spd: 120 },
      breakMax: 290,
      abilities: [
        eab('常闇の瘴気', 'elem_up', 0.22, '闇属性ダメージ+22%'),
        eab('深淵の魔力', 'mag_up_pct', 0.18, '自身の魔力+18%'),
        eab('蝕の呪縛', 'crit_up', 0.16, 'クリティカル率+16%')
      ],
      skills: [
        esk('rd1', 'アビス・バイト', 0, 1.08, 2, 'phys', 'single', { ailment: 'poison', desc: '闇の牙2連＋毒付与' }),
        esk('rd2', 'ダークネス・ブレス', 3, 1.46, 1, 'magic', 'area3', { debuff: 'def_down', ailment: 'poison', desc: '範囲3体へ暗黒の息吹＋防御低下' }),
        esk('rd3', 'エクリプス・オブリビオン', 5, 1.96, 3, 'magic', 'all', { debuff: 'atk_down', vfx: 's3_raid_dark', desc: '敵全体を虚無へ呑む黒蝕波動3連' })
      ]
    },
    {
      id: 'raid_dragon_neutral', name: '星煌災竜アストラルド', sprite: 'raid_dragon_neutral', isBoss: true,
      rarity: 'LR', element: 'neutral', race: 'dragon', cls: 'mechanic',
      base: { hp: 10200, atk: 168, mag: 168, def: 136, mdef: 136, spd: 120 },
      breakMax: 310,
      abilities: [
        eab('次元装甲', 'dmg_cut', 0.16, '被ダメージ16%軽減'),
        eab('星核共鳴', 'atk_up_pct', 0.16, '自身の攻撃力+16%'),
        eab('全能の波動', 'mag_up_pct', 0.16, '自身の魔力+16%')
      ],
      skills: [
        esk('rx1', 'プリズム・ストライク', 0, 1.10, 2, 'phys', 'single', { desc: '無属性の星結晶2連打' }),
        esk('rx2', 'アストラル・パルス', 3, 1.48, 2, 'magic', 'area3', { debuff: 'def_down', desc: '範囲3体へ星界衝撃波2連' }),
        esk('rx3', 'コズミック・レゾナンス', 5, 1.98, 3, 'magic', 'all', { buff: 'atk_up', vfx: 's3_raid_neutral', desc: '星々の共鳴爆発で敵全体を貫く3連' })
      ]
    },

    // --- 3 WORLD BOSSES (8-char Party, distinct rule bonuses + unique Skill 3 VFX) ---
    {
      id: 'wb_physical', name: '鋼鉄巨神ティタノ・ブレイカー', sprite: 'wb_physical', isBoss: true,
      rarity: 'MR', element: 'fire', race: 'machine', cls: 'knight',
      wbRule: 'physical', wbRuleName: '物理有利（物理×1.35 / 魔法×0.65）',
      base: { hp: 36000, atk: 196, mag: 132, def: 128, mdef: 186, spd: 112 },
      breakMax: 420,
      abilities: [
        eab('魔導吸収外装', 'wb_phys_favored', 1.35, '物理ダメージ+35%・魔法ダメージ-35%'),
        eab('重装オーバーロード', 'atk_up_pct', 0.18, '自身の攻撃力+18%'),
        eab('不屈の巨躯', 'dmg_cut', 0.10, '被ダメージ10%軽減')
      ],
      skills: [
        esk('wb1_1', 'ギガトン・スマッシュ', 0, 1.10, 2, 'phys', 'area2', { desc: '前衛2体へ巨腕の2連強打' }),
        esk('wb1_2', 'アース・クエイク波', 3, 1.44, 1, 'phys', 'area3', { debuff: 'def_down', desc: '範囲3体へ地殻粉砕＋防御低下' }),
        esk('wb1_3', 'ティタノ・メテオフォール', 5, 1.88, 3, 'phys', 'all', { ailment: 'burn', vfx: 's3_wb_physical', desc: '8人全員へ降り注ぐ鋼鉄流星雨3連' })
      ]
    },
    {
      id: 'wb_magical', name: '星詠の虚空神アザト・ルミナ', sprite: 'wb_magical', isBoss: true,
      rarity: 'MR', element: 'dark', race: 'god', cls: 'wizard',
      wbRule: 'magical', wbRuleName: '魔法有利（魔法×1.35 / 物理×0.65）',
      base: { hp: 36000, atk: 134, mag: 204, def: 186, mdef: 124, spd: 118 },
      breakMax: 420,
      abilities: [
        eab('物理位相障壁', 'wb_mag_favored', 1.35, '魔法ダメージ+35%・物理ダメージ-35%'),
        eab('星詠の禁忌', 'mag_up_pct', 0.20, '自身の魔力+20%'),
        eab('虚空循環', 'bp_regen', 1, '3行動ごとにBP+1')
      ],
      skills: [
        esk('wb2_1', 'ボイド・レーザー', 0, 1.10, 2, 'magic', 'area2', { desc: '2体へ虚空の魔力光線2連' }),
        esk('wb2_2', 'アストラル・カース', 3, 1.44, 1, 'magic', 'area3', { debuff: 'atk_down', ailment: 'poison', desc: '範囲3体へ呪縛魔法＋攻撃低下・毒' }),
        esk('wb2_3', 'ディメンション・コラプス', 5, 1.90, 3, 'magic', 'all', { debuff: 'def_down', vfx: 's3_wb_magical', desc: '8人全員へ次元崩壊の星嵐3連' })
      ]
    },
    {
      id: 'wb_aoe', name: '多核群星機ハイヴ・オメガ', sprite: 'wb_aoe', isBoss: true,
      rarity: 'MR', element: 'light', race: 'machine', cls: 'mechanic',
      wbRule: 'aoe', wbRuleName: '範囲・全体有利（範囲/全体×1.40 / 単体×0.75）',
      base: { hp: 38000, atk: 178, mag: 178, def: 146, mdef: 146, spd: 122 },
      breakMax: 450,
      abilities: [
        eab('多核分散コア', 'wb_aoe_favored', 1.40, '範囲・全体技ダメージ+40%・単体技-25%'),
        eab('衛星砲リンク', 'multi_up', 0.16, '連撃ダメージ+16%'),
        eab('並列演算', 'spd_up_pct', 0.14, '行動速度+14%')
      ],
      skills: [
        esk('wb3_1', 'クラスター・ビーム', 0, 1.06, 2, 'magic', 'area2', { desc: '複数ビットから2連収束照射' }),
        esk('wb3_2', 'ワイド・バラージ', 3, 1.42, 2, 'phys', 'area3', { ailment: 'freeze', desc: '範囲3体へ2連広域砲撃＋凍結' }),
        esk('wb3_3', 'オメガ・サテライト・バースト', 5, 1.92, 4, 'magic', 'all', { debuff: 'def_down', vfx: 's3_wb_aoe', desc: '8人全員を包囲する軌道衛星斉射4連' })
      ]
    }
  ];

  const ENEMY_MAP = Object.create(null);
  for (let i = 0; i < ENEMIES.length; i++) ENEMY_MAP[ENEMIES[i].id] = ENEMIES[i];

  // ===========================================================================
  // 6 MAIN AREAS x 10 STAGES x 4 WAVES (Auto-synced World Themes!)
  // ===========================================================================
  const MAIN_AREAS = [
    { id: 1, name: '第1領域：蒼穹の魔法学園都市', theme: 'academy', bossId: 'boss_area1', mobs: ['en_golem_arc', 'en_frost_spirit', 'en_astral_knight'], recLv: 1,  dropOrder: 1 },
    { id: 2, name: '第2領域：ネオン・サイバー街', theme: 'cyber',   bossId: 'boss_area2', mobs: ['en_cyber_hound', 'en_mecha_trooper', 'en_shadow_mage'], recLv: 14, dropOrder: 2 },
    { id: 3, name: '第3領域：氷晶の精霊渓谷',     theme: 'frost',   bossId: 'boss_area3', mobs: ['en_frost_spirit', 'en_star_wyvern', 'en_beast_berserker'], recLv: 28, dropOrder: 3 },
    { id: 4, name: '第4領域：鋼鉄の機甲ドック',   theme: 'dock',    bossId: 'boss_area4', mobs: ['en_mecha_trooper', 'en_golem_arc', 'en_cyber_hound'], recLv: 44, dropOrder: 4 },
    { id: 5, name: '第5領域：星間軌道スターゲート', theme: 'orbital', bossId: 'boss_area5', mobs: ['en_star_wyvern', 'en_astral_knight', 'en_mecha_trooper'], recLv: 62, dropOrder: 5 },
    { id: 6, name: '第6領域：星界の境界神殿',     theme: 'temple',  bossId: 'boss_area6', mobs: ['en_astral_knight', 'en_shadow_mage', 'en_beast_berserker'], recLv: 80, dropOrder: 6 }
  ];

  // ===========================================================================
  // EVENT AREA (3 Permanent Switchable Themes + Exchange Shop)
  // ===========================================================================
  const EVENTS = [
    {
      id: 'ev_magitech', name: '蒼穹魔導祭', theme: 'academy', tokenName: '魔導祭メダル',
      desc: '学園都市の魔導競技会。専用装備や強化素材を交換できる。',
      bossId: 'boss_area1', mobs: ['en_golem_arc', 'en_astral_knight', 'en_frost_spirit'],
      stages: [
        { lv: 12, name: '魔導祭・前哨戦' },
        { lv: 24, name: '魔導祭・選抜戦' },
        { lv: 38, name: '魔導祭・準決勝' },
        { lv: 52, name: '魔導祭・決勝戦' },
        { lv: 68, name: '魔導祭・超級試練' }
      ]
    },
    {
      id: 'ev_cyberrun', name: 'ネオン疾走作戦', theme: 'cyber', tokenName: 'ネオンチップ',
      desc: '電脳街を駆け抜ける高速掃討作戦。高速系イベント装備を狙え。',
      bossId: 'boss_area2', mobs: ['en_cyber_hound', 'en_mecha_trooper', 'en_shadow_mage'],
      stages: [
        { lv: 18, name: '街区突破・初段' },
        { lv: 32, name: '電脳幹線・中段' },
        { lv: 46, name: '中枢塔・上段' },
        { lv: 60, name: '覇王領域・決戦' },
        { lv: 76, name: '極限オーバードライブ' }
      ]
    },
    {
      id: 'ev_starlight', name: '星界聖域の巡礼', theme: 'temple', tokenName: '星界の聖印',
      desc: '神殿の守護試練。高レア装備と召喚結晶を効率よく集められる。',
      bossId: 'boss_area6', mobs: ['en_astral_knight', 'en_star_wyvern', 'en_shadow_mage'],
      stages: [
        { lv: 26, name: '外縁回廊' },
        { lv: 42, name: '星紋の広間' },
        { lv: 58, name: '双極の祭壇' },
        { lv: 74, name: '境界の聖座' },
        { lv: 90, name: '星界神域・極' }
      ]
    }
  ];

  const EVENT_SHOP = [
    { id: 'shop_gem_pack',  name: '星結晶 ×300',       cost: 80,  kind: 'gems',      val: 300,  desc: '召喚に使える星結晶を獲得' },
    { id: 'shop_mat_pack',  name: '強化精鉱 ×40',      cost: 50,  kind: 'mats',      val: 40,   desc: '装備強化・育成に使う精鉱を獲得' },
    { id: 'shop_shard_pack', name: '覚醒結晶 ×20',     cost: 90,  kind: 'shards',    val: 20,   desc: '仲間の覚醒を進める共通結晶を獲得' },
    { id: 'shop_ev_weapon', name: '星祭の魔導剣(SSR)',  cost: 120, kind: 'gear',      tplId: 'eq_ev_weapon', rarity: 'SSR', desc: 'イベント専用セット効果付き武器' },
    { id: 'shop_ev_armor',  name: '星祭の礼装(SSR)',    cost: 120, kind: 'gear',      tplId: 'eq_ev_main',   rarity: 'SSR', desc: 'イベント専用セット効果付き主防具' },
    { id: 'shop_ev_sub',    name: '星祭の魔導盾(UR)',   cost: 200, kind: 'gear',      tplId: 'eq_ev_sub',    rarity: 'UR',  desc: 'イベント専用セット効果付き副防具' },
    { id: 'shop_ev_acc',    name: '星祭の輝章(UR)',     cost: 200, kind: 'gear',      tplId: 'eq_ev_acc',    rarity: 'UR',  desc: 'イベント専用セット効果付き装飾品' }
  ];

  // ===========================================================================
  // ARENA (10 Solo NPC Ranks — Authentic 4v4 Hero Clashes, ZERO Real PvP!)
  // ===========================================================================
  const ARENA_RANKS = [
    { rank: 10, name: '第10階級：見習い騎士団',     lv: 10, party: ['rev', 'aegis7', 'lumina', 'sera'] },
    { rank: 9,  name: '第9階級：疾風の偵察隊',      lv: 18, party: ['zephyra', 'fen', 'ch_wind_03', 'ch_water_04'] },
    { rank: 8,  name: '第8階級：紅蓮の機甲連隊',    lv: 26, party: ['rev', 'ch_fire_01', 'ch_fire_02', 'ch_fire_04'] },
    { rank: 7,  name: '第7階級：蒼氷の魔導院',      lv: 35, party: ['lumina', 'ch_water_01', 'ch_water_02', 'ch_water_03'] },
    { rank: 6,  name: '第6階級：白銀の聖堂騎士',    lv: 44, party: ['aegis7', 'ch_light_01', 'ch_light_02', 'ch_light_03'] },
    { rank: 5,  name: '第5階級：月蝕の夜行団',      lv: 54, party: ['fen', 'ch_dark_01', 'ch_dark_02', 'ch_dark_04'] },
    { rank: 4,  name: '第4階級：翠嵐の竜翼軍',      lv: 64, party: ['zephyra', 'ch_wind_01', 'ch_wind_02', 'ch_wind_04'] },
    { rank: 3,  name: '第3階級：星界の裁定者',      lv: 74, party: ['sera', 'ch_neutral_01', 'ch_neutral_02', 'ch_neutral_03'] },
    { rank: 2,  name: '第2階級：六属性の精鋭',      lv: 84, party: ['ch_fire_01', 'ch_water_02', 'ch_light_01', 'ch_dark_02'] },
    { rank: 1,  name: '第1階級：覇王の近衛四傑',    lv: 95, party: ['ch_fire_01', 'ch_light_01', 'ch_dark_02', 'ch_neutral_02'] }
  ];

  // ===========================================================================
  // RAID (6 Element Dragons x Lv.1-10)
  // ===========================================================================
  const RAIDS = [
    { id: 'raid_fire',    element: 'fire',    bossId: 'raid_dragon_fire',    name: '炎災レイド：イグニザード' },
    { id: 'raid_water',   element: 'water',   bossId: 'raid_dragon_water',   name: '水災レイド：レヴィアノス' },
    { id: 'raid_wind',    element: 'wind',    bossId: 'raid_dragon_wind',    name: '風災レイド：テンペストル' },
    { id: 'raid_light',   element: 'light',   bossId: 'raid_dragon_light',   name: '光災レイド：ルミナス・レクス' },
    { id: 'raid_dark',    element: 'dark',    bossId: 'raid_dragon_dark',    name: '闇災レイド：エクリプシオン' },
    { id: 'raid_neutral', element: 'neutral', bossId: 'raid_dragon_neutral', name: '無災レイド：アストラルド' }
  ];

  // ===========================================================================
  // WORLD BOSS (3 Bosses — 8-Char Staggered 2-Row Formation!)
  // ===========================================================================
  const WORLD_BOSSES = [
    { id: 'wb_physical', bossId: 'wb_physical', name: '物理試練：鋼鉄巨神', ruleText: '物理攻撃×1.35 / 魔法攻撃×0.65' },
    { id: 'wb_magical',  bossId: 'wb_magical',  name: '魔法試練：星詠の虚空神', ruleText: '魔法攻撃×1.35 / 物理攻撃×0.65' },
    { id: 'wb_aoe',      bossId: 'wb_aoe',      name: '広域試練：多核群星機', ruleText: '範囲・全体技×1.40 / 単体技×0.75' }
  ];

  // ===========================================================================
  // TRAINING GROUNDS (20 Categories = 6 Elements + 7 Races + 7 Classes)
  // ===========================================================================
  const TRAINING_GROUPS = [
    {
      group: 'element', label: '属性別鍛錬',
      items: G.CONST.ELEMENTS.map(function (el) {
        return { id: 'tr_el_' + el.id, name: el.name + '属性の鍛錬場', icon: el.icon, filterType: 'element', filterVal: el.id, bonusDesc: el.name + '属性キャラの成長率・経験値2倍' };
      })
    },
    {
      group: 'race', label: '種族別鍛錬',
      items: G.CONST.RACES.map(function (rc) {
        return { id: 'tr_rc_' + rc.id, name: rc.name + '族の鍛錬場', icon: rc.icon, filterType: 'race', filterVal: rc.id, bonusDesc: rc.name + 'キャラの成長率・経験値2倍' };
      })
    },
    {
      group: 'cls', label: 'クラス別鍛錬',
      items: G.CONST.CLASSES.map(function (cl) {
        return { id: 'tr_cl_' + cl.id, name: cl.name + 'の鍛錬場', icon: cl.icon, filterType: 'cls', filterVal: cl.id, bonusDesc: cl.name + 'キャラの成長率・経験値2倍' };
      })
    }
  ];

  G.ENEMIES = ENEMIES;
  G.ENEMY_MAP = ENEMY_MAP;
  G.STAGES = {
    MAIN_AREAS,
    EVENTS,
    EVENT_SHOP,
    ARENA_RANKS,
    RAIDS,
    WORLD_BOSSES,
    TRAINING_GROUPS
  };
})(window.G = window.G || {});
