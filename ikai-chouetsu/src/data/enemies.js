// 34 Enemies & Bosses (NO rarity property by strict rule!).
// Every enemy has exactly 2 skills (with clear scope & multiplier), element, race, role, isBoss, and Codex-only lore.

export const ENEMIES = [
  // ================= NORMAL ENEMIES (20) =================
  {
    id: 'en_ashwolf', name: '灰狼', element: 'fire', race: 'beast', role: 'dealer', isBoss: false,
    base: { hp: 740, atk: 155, def: 85, spd: 106, crit: 12, effHit: 10, effRes: 6 },
    skills: [
      { name: '噛みつき', scope: 'single', mult: 1.05, cd: 0, kind: 'dmg' },
      { name: '火粉飛び掛り', scope: 'single', mult: 1.45, cd: 2, kind: 'dmg', status: 'burn', statusChance: 0.55, statusTurn: 2 }
    ],
    lore: '焦土の丘陵に群れる灰毛の野狼。乾いた灰を纏い、獲物の死角へ素早く飛び掛かる。'
  },
  {
    id: 'en_emberimp', name: '火精鬼', element: 'fire', race: 'monster', role: 'debuffer', isBoss: false,
    base: { hp: 690, atk: 150, def: 82, spd: 108, crit: 10, effHit: 22, effRes: 8 },
    skills: [
      { name: '火球投げ', scope: 'single', mult: 1.00, cd: 0, kind: 'dmg' },
      { name: '焦熱の粉塵', scope: 'range', mult: 1.25, cd: 3, kind: 'dmg', status: 'defDown', statusChance: 0.65, statusTurn: 2 }
    ],
    lore: '溶岩の裂け目から這い出る小鬼。燃える煤を投げつけて敵の防具を焼き歪める。'
  },
  {
    id: 'en_magmagolem', name: '熔岩兵', element: 'fire', race: 'machine', role: 'tank', isBoss: false,
    base: { hp: 1040, atk: 125, def: 150, spd: 86, crit: 6, effHit: 10, effRes: 14 },
    skills: [
      { name: '岩拳打ち', scope: 'single', mult: 1.02, cd: 0, kind: 'dmg' },
      { name: '熔鉄硬化', scope: 'self', mult: 0.20, cd: 3, kind: 'shield', status: 'taunt', statusTurn: 2 }
    ],
    lore: '熱核で駆動する古い採掘機兵。灼熱の岩塊を鎧代わりに固め、通路を塞ぐ。'
  },
  {
    id: 'en_tidecrab', name: '蒼殻蟹', element: 'water', race: 'beast', role: 'tank', isBoss: false,
    base: { hp: 1010, atk: 128, def: 155, spd: 88, crit: 6, effHit: 10, effRes: 14 },
    skills: [
      { name: '大鋏打ち', scope: 'single', mult: 1.02, cd: 0, kind: 'dmg' },
      { name: '硬殻防壁', scope: 'self', mult: 0.22, cd: 3, kind: 'shield', status: 'defUp', statusTurn: 2 }
    ],
    lore: '干潟の岩場に棲む大蟹。蒼く変質した甲羅は並の刃を弾き返す。'
  },
  {
    id: 'en_frostwisp', name: '氷霊', element: 'water', race: 'fairy', role: 'cc', isBoss: false,
    base: { hp: 720, atk: 148, def: 90, spd: 109, crit: 10, effHit: 24, effRes: 12 },
    skills: [
      { name: '冷気弾', scope: 'single', mult: 1.00, cd: 0, kind: 'dmg' },
      { name: '氷結の息', scope: 'single', mult: 1.32, cd: 3, kind: 'dmg', status: 'freeze', statusChance: 0.55, statusTurn: 1 }
    ],
    lore: '凍湖の霧が凝り固まった精霊。近づく者の関節を冷気で縛り、動きを止める。'
  },
  {
    id: 'en_siren', name: '潮歌姫', element: 'water', race: 'monster', role: 'healer', isBoss: false,
    base: { hp: 810, atk: 138, def: 100, spd: 102, crit: 8, effHit: 12, effRes: 16 },
    skills: [
      { name: '水鞭打ち', scope: 'single', mult: 1.00, cd: 0, kind: 'dmg' },
      { name: '潮騒の癒歌', scope: 'allyAll', mult: 0.18, cd: 3, kind: 'heal' }
    ],
    lore: '岩礁に響く低い歌声で仲間の魔物を癒やす海魔。放っておくと戦線が長引く。'
  },
  {
    id: 'en_galehawk', name: '疾風鷹', element: 'wind', race: 'beast', role: 'dealer', isBoss: false,
    base: { hp: 710, atk: 162, def: 82, spd: 118, crit: 16, effHit: 10, effRes: 8 },
    skills: [
      { name: '急降下爪', scope: 'single', mult: 1.08, cd: 0, kind: 'dmg' },
      { name: 'かまいたち', scope: 'range', mult: 1.38, cd: 2, kind: 'dmg' }
    ],
    lore: '断崖の気流を乗りこなす大型の猛禽。羽ばたきだけで鋭い風刃を飛ばす。'
  },
  {
    id: 'en_leafsprite', name: '翠森精', element: 'wind', race: 'fairy', role: 'buffer', isBoss: false,
    base: { hp: 770, atk: 136, def: 96, spd: 112, crit: 8, effHit: 12, effRes: 14 },
    skills: [
      { name: '葉刃飛ばし', scope: 'single', mult: 1.00, cd: 0, kind: 'dmg' },
      { name: '森風の律動', scope: 'allyAll', mult: 0.12, cd: 3, kind: 'buff', status: 'spdUp', statusTurn: 2, atbGain: 12 }
    ],
    lore: '深い樹海に棲む小さな精霊。群れの仲間に追い風を送り、手数を増やす。'
  },
  {
    id: 'en_winddrake', name: '風幼竜', element: 'wind', race: 'dragon', role: 'dealer', isBoss: false,
    base: { hp: 880, atk: 166, def: 108, spd: 110, crit: 14, effHit: 12, effRes: 12 },
    skills: [
      { name: '風牙撃', scope: 'single', mult: 1.10, cd: 0, kind: 'dmg' },
      { name: '突風ブレス', scope: 'all', mult: 1.25, cd: 3, kind: 'dmg', status: 'spdDown', statusChance: 0.55, statusTurn: 2 }
    ],
    lore: '高山の巣立ち前の若竜。未熟ながら鋭い突風を吐き、敵陣の足並みを崩す。'
  },
  {
    id: 'en_templar', name: '白鉄衛兵', element: 'light', race: 'human', role: 'tank', isBoss: false,
    base: { hp: 1030, atk: 135, def: 152, spd: 94, crit: 8, effHit: 12, effRes: 18 },
    skills: [
      { name: '白槍突き', scope: 'single', mult: 1.04, cd: 0, kind: 'dmg' },
      { name: '光盾展開', scope: 'allyAll', mult: 0.14, cd: 3, kind: 'shield', status: 'defUp', statusTurn: 2 }
    ],
    lore: '聖域の回廊を巡回する武装衛兵。統率の取れた盾捌きで味方全体を守る。'
  },
  {
    id: 'en_radiantcleric', name: '光導僧', element: 'light', race: 'human', role: 'healer', isBoss: false,
    base: { hp: 820, atk: 140, def: 104, spd: 104, crit: 8, effHit: 12, effRes: 20 },
    skills: [
      { name: '聖光弾', scope: 'single', mult: 1.00, cd: 0, kind: 'dmg' },
      { name: '祝福の祈り', scope: 'ally', mult: 0.28, cd: 2, kind: 'heal', cleanse: 1 }
    ],
    lore: '聖堂の奥で祈りを捧げる僧兵。傷ついた同胞を即座に癒やし、弱体も祓う。'
  },
  {
    id: 'en_seraphling', name: '小光翼', element: 'light', race: 'god', role: 'buffer', isBoss: false,
    base: { hp: 840, atk: 152, def: 112, spd: 112, crit: 12, effHit: 14, effRes: 18 },
    skills: [
      { name: '光羽撃ち', scope: 'single', mult: 1.06, cd: 0, kind: 'dmg' },
      { name: '聖歌の鼓舞', scope: 'allyAll', mult: 0, cd: 3, kind: 'buff', status: 'atkUp', statusTurn: 2 }
    ],
    lore: '神域の尖兵として遣わされた小さな翼の使者。澄んだ聖歌で味方の攻撃力を底上げする。'
  },
  {
    id: 'en_shadowknight', name: '黒騎士', element: 'dark', race: 'human', role: 'dealer', isBoss: false,
    base: { hp: 880, atk: 172, def: 112, spd: 106, crit: 16, effHit: 16, effRes: 12 },
    skills: [
      { name: '闇斬り', scope: 'single', mult: 1.12, cd: 0, kind: 'dmg' },
      { name: '黒刃一閃', scope: 'single', mult: 1.75, cd: 3, kind: 'dmg', ignoreDef: 0.20 }
    ],
    lore: '名も無き戦場で散った後に黒鎧へ宿った騎士。感情なく鋭利な一撃を叩き込む。'
  },
  {
    id: 'en_hexwitch', name: '呪詛巫女', element: 'dark', race: 'human', role: 'debuffer', isBoss: false,
    base: { hp: 760, atk: 158, def: 92, spd: 110, crit: 12, effHit: 26, effRes: 14 },
    skills: [
      { name: '黒針弾', scope: 'single', mult: 1.04, cd: 0, kind: 'dmg', status: 'poison', statusChance: 0.50, statusTurn: 2 },
      { name: '厄災の霧', scope: 'all', mult: 1.24, cd: 3, kind: 'dmg', status: 'fragile', statusChance: 0.65, statusTurn: 2 }
    ],
    lore: '古びた呪具を携える闇の祈祷師。敵全体の守りを脆くし、仲間の追撃を呼ぶ。'
  },
  {
    id: 'en_voidhound', name: '深淵犬', element: 'dark', race: 'monster', role: 'cc', isBoss: false,
    base: { hp: 790, atk: 160, def: 96, spd: 114, crit: 14, effHit: 25, effRes: 10 },
    skills: [
      { name: '闇噛み', scope: 'single', mult: 1.06, cd: 0, kind: 'dmg' },
      { name: '咆哮の呪縛', scope: 'range', mult: 1.32, cd: 3, kind: 'dmg', status: 'silence', statusChance: 0.60, statusTurn: 2 }
    ],
    lore: '地下裂け目の番犬。耳を劈く遠吠えで獲物の技発動を封じ込める。'
  },
  {
    id: 'en_ironscout', name: '鉄騎兵', element: 'none', race: 'machine', role: 'dealer', isBoss: false,
    base: { hp: 850, atk: 162, def: 118, spd: 105, crit: 14, effHit: 12, effRes: 14 },
    skills: [
      { name: '機関砲撃', scope: 'single', mult: 1.08, cd: 0, kind: 'dmg' },
      { name: '連装斉射', scope: 'range', mult: 1.42, cd: 3, kind: 'dmg' }
    ],
    lore: '旧文明の遺跡を自動巡回する二脚機兵。一定の周期で正確な連装射撃を行う。'
  },
  {
    id: 'en_clockwarden', name: '歯車番兵', element: 'none', race: 'machine', role: 'cc', isBoss: false,
    base: { hp: 920, atk: 145, def: 132, spd: 100, crit: 10, effHit: 24, effRes: 16 },
    skills: [
      { name: '鉄棍撃', scope: 'single', mult: 1.04, cd: 0, kind: 'dmg' },
      { name: '衝撃波発生', scope: 'single', mult: 1.42, cd: 3, kind: 'dmg', status: 'stun', statusChance: 0.62, statusTurn: 1 }
    ],
    lore: '時計塔の機構を守る大型自動人形。侵入者へ高圧衝撃波を放ち動きを止める。'
  },
  {
    id: 'en_firedrake', name: '焔幼竜', element: 'fire', race: 'dragon', role: 'dealer', isBoss: false,
    base: { hp: 910, atk: 170, def: 112, spd: 104, crit: 14, effHit: 14, effRes: 12 },
    skills: [
      { name: '火炎爪', scope: 'single', mult: 1.12, cd: 0, kind: 'dmg' },
      { name: '灼熱ブレス', scope: 'all', mult: 1.32, cd: 3, kind: 'dmg', status: 'burn', statusChance: 0.65, statusTurn: 2 }
    ],
    lore: '火口縁を縄張りとする若い炎竜。全体に火傷を撒く熱い息吹が厄介。'
  },
  {
    id: 'en_abyssdrake', name: '闇鱗竜', element: 'dark', race: 'dragon', role: 'debuffer', isBoss: false,
    base: { hp: 940, atk: 168, def: 118, spd: 104, crit: 14, effHit: 24, effRes: 16 },
    skills: [
      { name: '黒鱗撃', scope: 'single', mult: 1.12, cd: 0, kind: 'dmg' },
      { name: '腐蝕ブレス', scope: 'all', mult: 1.30, cd: 3, kind: 'dmg', status: 'healBlock', statusChance: 0.65, statusTurn: 2 }
    ],
    lore: '深層洞窟に潜む黒い竜種。癒やしの光を阻む淀んだ霧を吐き出す。'
  },
  {
    id: 'en_stoneidol', name: '古石像', element: 'none', race: 'god', role: 'buffer', isBoss: false,
    base: { hp: 980, atk: 142, def: 142, spd: 96, crit: 8, effHit: 12, effRes: 22 },
    skills: [
      { name: '石塊落とし', scope: 'single', mult: 1.06, cd: 0, kind: 'dmg' },
      { name: '古神の加護', scope: 'allyAll', mult: 0, cd: 3, kind: 'buff', status: 'guard', statusTurn: 2 }
    ],
    lore: '忘れられた祭壇に鎮座する石像。戦場へ加護を広げ、敵全体の被ダメージを抑える。'
  },

  // ================= BOSSES (14) =================
  // Chapter Bosses (6)
  {
    id: 'bs_crimson_lord', name: '紅蓮の獣王', element: 'fire', race: 'beast', role: 'dealer', isBoss: true,
    base: { hp: 3200, atk: 215, def: 135, spd: 105, crit: 18, effHit: 20, effRes: 20 },
    skills: [
      { name: '紅爪連撃', scope: 'range', mult: 1.25, cd: 0, kind: 'dmg', status: 'burn', statusChance: 0.65, statusTurn: 2 },
      { name: '焦土大咆哮', scope: 'all', mult: 1.78, cd: 3, kind: 'dmg', status: 'burn', statusChance: 0.85, statusTurn: 2 }
    ],
    lore: '焦土の荒野を統べる炎毛の巨大獣王。大地を焦がす咆哮で挑む者の覚悟を試す。'
  },
  {
    id: 'bs_abyss_leviathan', name: '蒼海巨竜', element: 'water', race: 'dragon', role: 'tank', isBoss: true,
    base: { hp: 3900, atk: 205, def: 165, spd: 99, crit: 14, effHit: 22, effRes: 24 },
    skills: [
      { name: '大海嘯の尾', scope: 'range', mult: 1.28, cd: 0, kind: 'dmg', status: 'spdDown', statusChance: 0.65, statusTurn: 2 },
      { name: '深海氷牢', scope: 'all', mult: 1.72, cd: 3, kind: 'dmg', status: 'freeze', statusChance: 0.45, statusTurn: 1 }
    ],
    lore: '沈没都市の底に眠っていた水竜の主。凍てつく大波で侵入者の隊列を寸断する。'
  },
  {
    id: 'bs_tempest_queen', name: '翠嵐の女王', element: 'wind', race: 'fairy', role: 'cc', isBoss: true,
    base: { hp: 3650, atk: 222, def: 145, spd: 118, crit: 18, effHit: 28, effRes: 22 },
    skills: [
      { name: '翠刃の旋風', scope: 'range', mult: 1.25, cd: 0, kind: 'dmg', status: 'poison', statusChance: 0.65, statusTurn: 2 },
      { name: '暴風封鎖', scope: 'all', mult: 1.75, cd: 3, kind: 'dmg', status: 'silence', statusChance: 0.65, statusTurn: 2 }
    ],
    lore: '風鳴り渓谷の頂を治める妖精女王。凄まじい速度と沈黙の嵐で相手の奥義を封じる。'
  },
  {
    id: 'bs_radiant_archon', name: '白光審判者', element: 'light', race: 'god', role: 'buffer', isBoss: true,
    base: { hp: 4300, atk: 228, def: 175, spd: 108, crit: 16, effHit: 22, effRes: 28 },
    skills: [
      { name: '断罪の光槍', scope: 'single', mult: 1.62, cd: 0, kind: 'dmg', ignoreDef: 0.20 },
      { name: '天啓の裁き', scope: 'all', mult: 1.88, cd: 3, kind: 'dmg', selfStatus: 'atkUp', selfStatusTurn: 2 }
    ],
    lore: '聖域の門前にそびえる白銀の神将。自らを鼓舞しつつ容赦ない光の槍を降り注ぐ。'
  },
  {
    id: 'bs_eclipse_emperor', name: '深淵黒帝', element: 'dark', race: 'monster', role: 'debuffer', isBoss: true,
    base: { hp: 4650, atk: 245, def: 172, spd: 110, crit: 20, effHit: 32, effRes: 26 },
    skills: [
      { name: '黒蝕の爪', scope: 'range', mult: 1.36, cd: 0, kind: 'dmg', status: 'defDown', statusChance: 0.75, statusTurn: 2 },
      { name: '絶望の大呪', scope: 'all', mult: 1.95, cd: 3, kind: 'dmg', status: 'fragile', statusChance: 0.85, statusTurn: 2 }
    ],
    lore: '黒曜の玉座に座す闇の魔帝。防御と回復を蝕む呪いを広げ、じわじわと相手を追い詰める。'
  },
  {
    id: 'bs_omega_engine', name: '零式覇機', element: 'none', race: 'machine', role: 'dealer', isBoss: true,
    base: { hp: 5100, atk: 255, def: 195, spd: 112, crit: 22, effHit: 24, effRes: 30 },
    skills: [
      { name: '重粒子連射', scope: 'range', mult: 1.40, cd: 0, kind: 'dmg' },
      { name: '全領域殲滅砲', scope: 'all', mult: 2.10, cd: 3, kind: 'dmg', ignoreDef: 0.25 }
    ],
    lore: '古代中枢炉を守る最終防衛機巧。属性の偏りを持たず、純粋な出力と装甲で挑む者を試す。'
  },

  // Raid Dedicated Bosses (4)
  {
    id: 'bs_raid_ignis', name: '灼熱災竜', element: 'fire', race: 'dragon', role: 'dealer', isBoss: true,
    base: { hp: 4800, atk: 235, def: 160, spd: 108, crit: 18, effHit: 26, effRes: 24 },
    skills: [
      { name: '熔岩爪撃', scope: 'range', mult: 1.35, cd: 0, kind: 'dmg', status: 'burn', statusChance: 0.75, statusTurn: 2 },
      { name: '火山大噴火', scope: 'all', mult: 2.02, cd: 3, kind: 'dmg', status: 'burn', statusChance: 0.90, statusTurn: 2 }
    ],
    lore: '火山の最深部でマグマを喰らう災厄の巨竜。鱗片は最上級の武具鍛造素材となる。'
  },
  {
    id: 'bs_raid_glacier', name: '氷獄巨神', element: 'water', race: 'god', role: 'cc', isBoss: true,
    base: { hp: 5200, atk: 220, def: 188, spd: 102, crit: 14, effHit: 30, effRes: 28 },
    skills: [
      { name: '氷河鉄槌', scope: 'single', mult: 1.68, cd: 0, kind: 'dmg', status: 'freeze', statusChance: 0.50, statusTurn: 1 },
      { name: '絶対零度波', scope: 'all', mult: 1.88, cd: 3, kind: 'dmg', status: 'spdDown', statusChance: 0.85, statusTurn: 2 }
    ],
    lore: '永久凍土の神殿に封じられた氷の巨神。凍てつく核からは堅牢な防具が鍛えられる。'
  },
  {
    id: 'bs_raid_gale', name: '迅雷機皇', element: 'wind', race: 'machine', role: 'dealer', isBoss: true,
    base: { hp: 4950, atk: 242, def: 168, spd: 122, crit: 22, effHit: 26, effRes: 24 },
    skills: [
      { name: '電撃槍撃', scope: 'range', mult: 1.38, cd: 0, kind: 'dmg', status: 'stun', statusChance: 0.35, statusTurn: 1 },
      { name: '高圧嵐放電', scope: 'all', mult: 1.98, cd: 3, kind: 'dmg', status: 'silence', statusChance: 0.60, statusTurn: 2 }
    ],
    lore: '雷雲の上を航行する自律型機皇。超高出力の風雷回路は希少な迅雷武具の核となる。'
  },
  {
    id: 'bs_raid_abyss', name: '虚無魔神', element: 'dark', race: 'monster', role: 'debuffer', isBoss: true,
    base: { hp: 5400, atk: 248, def: 178, spd: 112, crit: 20, effHit: 34, effRes: 28 },
    skills: [
      { name: '虚無裂断', scope: 'range', mult: 1.42, cd: 0, kind: 'dmg', status: 'fragile', statusChance: 0.80, statusTurn: 2 },
      { name: '滅びの黒潮', scope: 'all', mult: 2.08, cd: 3, kind: 'dmg', status: 'healBlock', statusChance: 0.80, statusTurn: 2 }
    ],
    lore: '境界の割れ目に巣食う大魔神。討伐で得られる黒晶は禁忌の装飾品を生み出す。'
  },

  // Tower Apex Guardians (3 specialized + reuses for themes) & Total War Sovereign (1)
  {
    id: 'bs_tower_flame', name: '塔主・紅焔', element: 'fire', race: 'dragon', role: 'dealer', isBoss: true,
    base: { hp: 5500, atk: 258, def: 185, spd: 112, crit: 22, effHit: 28, effRes: 28 },
    skills: [
      { name: '紅焔大爪', scope: 'range', mult: 1.45, cd: 0, kind: 'dmg', status: 'burn', statusChance: 0.80, statusTurn: 2 },
      { name: '業火輪廻', scope: 'all', mult: 2.18, cd: 3, kind: 'dmg', detonateDot: true }
    ],
    lore: '紅蓮の塔の頂に君臨する炎の守護主。燃え盛る火傷を起爆し一撃で戦線を焼き尽くす。'
  },
  {
    id: 'bs_tower_holy', name: '塔主・白聖', element: 'light', race: 'god', role: 'healer', isBoss: true,
    base: { hp: 5900, atk: 245, def: 205, spd: 114, crit: 18, effHit: 26, effRes: 34 },
    skills: [
      { name: '白聖の裁き', scope: 'range', mult: 1.42, cd: 0, kind: 'dmg', status: 'atkDown', statusChance: 0.70, statusTurn: 2 },
      { name: '聖域降臨', scope: 'all', mult: 2.05, cd: 3, kind: 'dmg', selfStatus: 'regen', selfStatusTurn: 2 }
    ],
    lore: '聖光の塔の最上階を守る純白の守護神。再生と強固な守りで長期戦を強いてくる。'
  },
  {
    id: 'bs_tower_void', name: '塔主・深淵', element: 'dark', race: 'monster', role: 'debuffer', isBoss: true,
    base: { hp: 6200, atk: 268, def: 198, spd: 118, crit: 24, effHit: 36, effRes: 34 },
    skills: [
      { name: '奈落の刃', scope: 'range', mult: 1.50, cd: 0, kind: 'dmg', status: 'defDown', statusChance: 0.85, statusTurn: 2 },
      { name: '深淵終焉波', scope: 'all', mult: 2.28, cd: 3, kind: 'dmg', status: 'fragile', statusChance: 0.90, statusTurn: 2 }
    ],
    lore: '深淵の塔の頂点に座す最後の守護者。あらゆる弱体を重ねて挑む者の真価を問う。'
  },
  {
    id: 'bs_total_sovereign', name: '古神機・天穹', element: 'none', race: 'god', role: 'dealer', isBoss: true,
    base: { hp: 18000, atk: 255, def: 175, spd: 112, crit: 20, effHit: 28, effRes: 26 },
    skills: [
      { name: '天穹掃射', scope: 'range', mult: 1.38, cd: 0, kind: 'dmg', status: 'defDown', statusChance: 0.65, statusTurn: 2 },
      { name: '星界裁定波', scope: 'all', mult: 2.05, cd: 3, kind: 'dmg', status: 'fragile', statusChance: 0.75, statusTurn: 2 }
    ],
    lore: '複数の精鋭部隊が連携して挑むべき巨神機。削り取った総ダメージと突破力が戦果として刻まれる。'
  }
];

export const ENEMY_MAP = Object.fromEntries(ENEMIES.map((e) => [e.id, e]));
