// キャラクター30体（カタカナ2〜6文字・全5入手経路・全6属性・全7種族・全6ロール・3技型＆2技+個性パッシブ型）
// ※紹介文（codexLore）は図鑑タブでのみ表示する規約

export const CHARACTERS = [
  // ===== 初期キャラ (5体) =====
  {
    id: 'kagura', name: 'カグラ', rarity: 'SR', element: 'fire', race: 'human', role: 'dealer',
    obtain: 'starter', obtainDetail: '旅立ちと共に加入',
    stats: { hp: 1080, atk: 168, def: 82, spd: 118, crit: 18 },
    skills: [
      { id: 'k1', name: '火影斬', tier: 1, scope: 'single', cd: 0, mul: 1.05, stat: 'atk', desc: '敵単体にATK105%の炎斬撃。' },
      { id: 'k2', name: '紅蓮十字', tier: 2, scope: 'row', cd: 2, mul: 1.48, stat: 'atk', effect: { status: 'burn', chance: 0.55, dur: 4 }, desc: '敵一列にATK148%ダメ＋55%で燃焼。' },
      { id: 'k3', name: '陽炎天翔', tier: 3, scope: 'single', cd: 4, mul: 2.45, stat: 'atk', bonusOnStatus: 'burn', bonusMul: 1.35, desc: '敵単体にATK245%ダメ。燃焼対象に1.35倍。' }
    ],
    passive: null,
    uniqueAbility: { name: '業火の太刀筋', desc: '炎属性ダメージ+14%、会心時ATK+6%(重複3回)。', fireDmg: 0.14, critAtkStack: 0.06 },
    keepsake: { name: '朱漆の鍔', stat: 'atk', bonus: 0.16, perk: '紅蓮十字の燃焼確率+25%' },
    codexLore: '旧都の鍛冶街で無銘の赤鉄刀を継いだ剣士。燃え尽きた街の記憶を刀身に宿し、迷う者の前へ真っ先に踏み出す。'
  },
  {
    id: 'setsuna', name: 'セツナ', rarity: 'SR', element: 'water', race: 'fairy', role: 'healer',
    obtain: 'starter', obtainDetail: '旅立ちと共に加入',
    stats: { hp: 1120, atk: 126, def: 94, spd: 114, crit: 10 },
    skills: [
      { id: 's1', name: '雫の礫', tier: 1, scope: 'single', cd: 0, mul: 0.95, stat: 'atk', healLowest: 0.12, desc: '敵単体にATK95%ダメ＋最低HP味方を12%回復。' },
      { id: 's2', name: '清流の祈', tier: 2, scope: 'ally_all', cd: 3, healMul: 1.35, stat: 'atk', effect: { status: 'regen', chance: 1.0, dur: 4 }, desc: '味方全体をATK135%回復＋再生付与。' },
      { id: 's3', name: '蒼穹の泉', tier: 3, scope: 'ally_all', cd: 5, healMul: 1.85, stat: 'atk', cleanse: 1, shieldMul: 0.45, desc: '味方全体をATK185%回復＋弱体1解除＋障壁展開。' }
    ],
    passive: null,
    uniqueAbility: { name: '朝露の残響', desc: '回復量+18%、WAVE開始時に味方全体へ小再生。', healBonus: 0.18, waveRegen: true },
    keepsake: { name: '硝子雫の鈴', stat: 'hp', bonus: 0.16, perk: '清流の祈に防御↑付与' },
    codexLore: '霧深い鏡湖の畔に生まれた水精。人の悲鳴を雨音として聞き分ける力を持ち、傷ついた旅人を静かに癒やす。'
  },
  {
    id: 'galdo', name: 'ガルド', rarity: 'SR', element: 'none', race: 'machine', role: 'tank',
    obtain: 'starter', obtainDetail: '旅立ちと共に加入',
    stats: { hp: 1580, atk: 110, def: 156, spd: 96, crit: 8 },
    skills: [
      { id: 'g1', name: '鉄槌打', tier: 1, scope: 'single', cd: 0, mul: 1.10, stat: 'def', desc: '敵単体にDEF110%の打撃。' },
      { id: 'g2', name: '重装防壁', tier: 2, scope: 'self', cd: 3, shieldMul: 1.55, stat: 'def', effect: { status: 'taunt', chance: 1.0, dur: 5 }, desc: '自身にDEF155%の障壁＋5秒挑発。' }
    ],
    passive: {
      id: 'galdo_p', name: '自動迎撃機構',
      trigger: 'onAllyLowHit',
      desc: 'HP50%未満の味方が単体攻撃を受ける時、1WAVE2回まで肩代わりしDEF130%で反撃。'
    },
    uniqueAbility: { name: '硬化装甲板', desc: '被ダメージ-12%、防御力+15%。', dmgReduce: 0.12, defPct: 0.15 },
    keepsake: { name: '旧式動力核', stat: 'def', bonus: 0.18, perk: '肩代わり回数が1WAVE3回に増加' },
    codexLore: 'かつて軌道要塞を守護していた自律重装機。主を失った今も「背後の生命を護る」という最古の命令だけを守り続ける。'
  },
  {
    id: 'lilith', name: 'リリス', rarity: 'R', element: 'dark', race: 'demon', role: 'debuffer',
    obtain: 'starter', obtainDetail: '旅立ちと共に加入',
    stats: { hp: 960, atk: 146, def: 78, spd: 122, crit: 14 },
    skills: [
      { id: 'l1', name: '影針', tier: 1, scope: 'single', cd: 0, mul: 1.00, stat: 'atk', effect: { status: 'poison', chance: 0.45, dur: 4 }, desc: '敵単体にATK100%ダメ＋45%で猛毒。' },
      { id: 'l2', name: '蝕みの霧', tier: 2, scope: 'area', cd: 2, mul: 1.25, stat: 'atk', effect: { status: 'defDown', chance: 0.85, dur: 5 }, desc: '敵3体にATK125%ダメ＋85%で防御↓。' },
      { id: 'l3', name: '深淵刻印', tier: 3, scope: 'all', cd: 4, mul: 1.48, stat: 'atk', effect: { status: 'atkDown', chance: 0.90, dur: 5 }, desc: '敵全体にATK148%ダメ＋90%で攻撃↓。' }
    ],
    passive: null,
    uniqueAbility: { name: '黒薔薇の囁き', desc: '状態異常命中+20%、弱体敵への味方与ダメ+8%。', accBonus: 0.20, debuffedAmp: 0.08 },
    keepsake: { name: '黒曜の小瓶', stat: 'atk', bonus: 0.15, perk: '蝕みの霧に猛毒を同時付与' },
    codexLore: '夜宴の宮廷から追放された魔族の調薬師。毒と薬は紙一重と嘯き、戦場では敵の鎧の継ぎ目ばかりを的確に腐らせる。'
  },
  {
    id: 'sylph', name: 'シルフ', rarity: 'R', element: 'wind', race: 'fairy', role: 'buffer',
    obtain: 'starter', obtainDetail: '旅立ちと共に加入',
    stats: { hp: 980, atk: 122, def: 84, spd: 128, crit: 12 },
    skills: [
      { id: 'sy1', name: '風刃', tier: 1, scope: 'single', cd: 0, mul: 1.00, stat: 'atk', desc: '敵単体にATK100%の風刃。' },
      { id: 'sy2', name: '追い風の詩', tier: 2, scope: 'ally_all', cd: 3, buffMul: 1, effect: { status: 'spdUp', chance: 1.0, dur: 5 }, atbPush: 160, desc: '味方全体に速度↑＋行動ゲージ+16%。' },
      { id: 'sy3', name: '翠嵐の加護', tier: 3, scope: 'ally_all', cd: 5, buffMul: 1, effect: { status: 'atkUp', chance: 1.0, dur: 6 }, secondStatus: 'critUp', desc: '味方全体に攻撃↑＋会心↑を6秒付与。' }
    ],
    passive: null,
    uniqueAbility: { name: '軽やかな翼', desc: '自身速度+12%、バトル開始時ATB+20%。', spdPct: 0.12, startAtb: 200 },
    keepsake: { name: '緑風の羽ペン', stat: 'spd', bonus: 0.14, perk: '追い風の詩のATB加速+8%' },
    codexLore: '高層塔の風見鶏に腰掛けて歌う風精。気まぐれに見えるが、仲間が息切れする前に必ず涼やかな追い風を届ける。'
  },

  // ===== 召喚限定 (13体: N3 / R2 / SR3 / SSR3 / UR2) =====
  {
    id: 'hayate', name: 'ハヤテ', rarity: 'N', element: 'wind', race: 'human', role: 'dealer',
    obtain: 'summon', obtainDetail: '星環召喚より出現',
    stats: { hp: 890, atk: 152, def: 70, spd: 134, crit: 20 },
    skills: [
      { id: 'ha1', name: '疾風突き', tier: 1, scope: 'single', cd: 0, mul: 1.05, stat: 'atk', desc: '敵単体にATK105%の速攻突き。' },
      { id: 'ha2', name: '旋風連刃', tier: 2, scope: 'row', cd: 2, mul: 1.45, stat: 'atk', desc: '敵一列にATK145%の連斬。' }
    ],
    passive: {
      id: 'hayate_p', name: '連撃の残心',
      trigger: 'onKill',
      desc: '敵を撃破すると自身のATBを+65%充填し、次の技のダメージが+30%上昇。'
    },
    uniqueAbility: { name: '韋駄天の歩法', desc: '会心率+10%、先手行動が得意。', critFlat: 10 },
    keepsake: { name: '風切りの鉢金', stat: 'spd', bonus: 0.16, perk: '撃破時さらにHP12%回復' },
    codexLore: '辺境の郵便配達人から傭兵へ転じた軽装槍使い。誰よりも速く駆け抜け、敵が構える前に戦列を切り裂く。'
  },
  {
    id: 'bolt', name: 'ボルト', rarity: 'N', element: 'none', race: 'machine', role: 'tank',
    obtain: 'summon', obtainDetail: '星環召喚より出現',
    stats: { hp: 1420, atk: 98, def: 142, spd: 92, crit: 6 },
    skills: [
      { id: 'bo1', name: '鋲打ち', tier: 1, scope: 'single', cd: 0, mul: 1.08, stat: 'def', desc: '敵単体にDEF108%の衝撃打。' },
      { id: 'bo2', name: '電磁挑発', tier: 2, scope: 'self', cd: 3, shieldMul: 1.25, stat: 'def', effect: { status: 'taunt', chance: 1.0, dur: 4 }, desc: '自身にDEF125%障壁＋挑発。' },
      { id: 'bo3', name: '鉄壁展開', tier: 3, scope: 'ally_row', cd: 4, shieldMul: 0.95, stat: 'def', effect: { status: 'defUp', chance: 1.0, dur: 5 }, desc: '前衛味方にDEF95%障壁＋防御↑。' }
    ],
    passive: null,
    uniqueAbility: { name: '簡易補修回路', desc: '行動終了時、自身HPを5%自動修復。', selfHealPct: 0.05 },
    keepsake: { name: '真鍮の歯車', stat: 'def', bonus: 0.16, perk: '自動修復量が8%に強化' },
    codexLore: '廃鉱の作業機を改造して組み上げられた無骨な盾役。きしむ関節音を響かせながら、最前線で泥臭く耐え抜く。'
  },
  {
    id: 'miko', name: 'ミコ', rarity: 'N', element: 'light', race: 'human', role: 'healer',
    obtain: 'summon', obtainDetail: '星環召喚より出現',
    stats: { hp: 960, atk: 118, def: 82, spd: 112, crit: 10 },
    skills: [
      { id: 'mi1', name: '白紙の札', tier: 1, scope: 'single', cd: 0, mul: 0.96, stat: 'atk', desc: '敵単体にATK96%の光札。' },
      { id: 'mi2', name: '祓いの祝詞', tier: 2, scope: 'ally_single', cd: 2, healMul: 1.80, stat: 'atk', cleanse: 1, desc: '最も負傷した味方をATK180%回復＋弱体解除。' },
      { id: 'mi3', name: '御神楽の輪', tier: 3, scope: 'ally_all', cd: 4, healMul: 1.38, stat: 'atk', effect: { status: 'defUp', chance: 1.0, dur: 4 }, desc: '味方全体をATK138%回復＋防御↑。' }
    ],
    passive: null,
    uniqueAbility: { name: '清めの鈴音', desc: '回復量+12%、闇属性からの被ダメ-15%。', healBonus: 0.12, darkResist: 0.15 },
    keepsake: { name: '白檀の御幣', stat: 'hp', bonus: 0.15, perk: '祓いの祝詞の対象が2体に拡大' },
    codexLore: '山あいの古社を守る見習い巫女。大技はまだ拙いが、澄んだ祝詞の声はどんな瘴気もすっと晴らす。'
  },
  {
    id: 'fenri', name: 'フェンリ', rarity: 'R', element: 'water', race: 'beast', role: 'cc',
    obtain: 'summon', obtainDetail: '星環召喚より出現',
    stats: { hp: 1060, atk: 142, def: 88, spd: 124, crit: 15 },
    skills: [
      { id: 'fe1', name: '氷牙噛', tier: 1, scope: 'single', cd: 0, mul: 1.05, stat: 'atk', effect: { status: 'freeze', chance: 0.35, dur: 2.5 }, desc: '敵単体にATK105%ダメ＋35%で凍結。' },
      { id: 'fe2', name: '凍土の遠吠', tier: 2, scope: 'row', cd: 3, mul: 1.38, stat: 'atk', effect: { status: 'freeze', chance: 0.60, dur: 3.0 }, desc: '敵一列にATK138%ダメ＋60%で凍結。' }
    ],
    passive: {
      id: 'fenri_p', name: '白狼の追撃',
      trigger: 'onEnemyCC',
      desc: '味方が敵を凍結・気絶させる度、その敵へATK110%の追撃噛みつきを発動。'
    },
    uniqueAbility: { name: '極寒の毛並み', desc: '状態異常命中+18%、ブレイク削り+25%。', accBonus: 0.18, breakBonus: 0.25 },
    keepsake: { name: '凍てつく銀牙', stat: 'atk', bonus: 0.16, perk: '白狼の追撃倍率が140%に上昇' },
    codexLore: '永久凍土の氷河を駆ける白銀の巨狼。獲物の足元を吐息で凍らせ、群れの連携を完璧に導く。'
  },
  {
    id: 'ignis', name: 'イグニス', rarity: 'R', element: 'fire', race: 'dragon', role: 'dealer',
    obtain: 'summon', obtainDetail: '星環召喚より出現',
    stats: { hp: 1120, atk: 162, def: 90, spd: 108, crit: 16 },
    skills: [
      { id: 'ig1', name: '炎爪撃', tier: 1, scope: 'single', cd: 0, mul: 1.08, stat: 'atk', desc: '敵単体にATK108%の炎爪。' },
      { id: 'ig2', name: '灼熱息吹', tier: 2, scope: 'area', cd: 2, mul: 1.42, stat: 'atk', effect: { status: 'burn', chance: 0.65, dur: 4 }, desc: '敵3体にATK142%ダメ＋65%で燃焼。' },
      { id: 'ig3', name: '溶岩噴壊', tier: 3, scope: 'all', cd: 4, mul: 1.72, stat: 'atk', effect: { status: 'burn', chance: 0.75, dur: 5 }, desc: '敵全体にATK172%ダメ＋75%で燃焼。' }
    ],
    passive: null,
    uniqueAbility: { name: '若竜の炉心', desc: '攻撃力+12%、燃焼中の敵に対し会心率+20%。', atkPct: 0.12, burnCrit: 20 },
    keepsake: { name: '赤熱の逆鱗', stat: 'atk', bonus: 0.17, perk: '溶岩噴壊の倍率+25%' },
    codexLore: '火山帯の巣立ちを終えたばかりの紅鱗の若竜。誇り高く直情径行だが、強敵と見るや嬉々として炎を滾らせる。'
  },
  {
    id: 'nox', name: 'ノクス', rarity: 'SR', element: 'dark', race: 'god', role: 'cc',
    obtain: 'summon', obtainDetail: '星環召喚より出現',
    stats: { hp: 1110, atk: 154, def: 92, spd: 121, crit: 14 },
    skills: [
      { id: 'no1', name: '宵闇の楔', tier: 1, scope: 'single', cd: 0, mul: 1.04, stat: 'atk', effect: { status: 'blind', chance: 0.45, dur: 4 }, desc: '敵単体にATK104%ダメ＋45%で暗闇。' },
      { id: 'no2', name: '静寂の帳', tier: 2, scope: 'area', cd: 3, mul: 1.38, stat: 'atk', effect: { status: 'silence', chance: 0.70, dur: 4 }, desc: '敵3体にATK138%ダメ＋70%で沈黙。' },
      { id: 'no3', name: '常夜の鎖', tier: 3, scope: 'all', cd: 5, mul: 1.62, stat: 'atk', effect: { status: 'stun', chance: 0.55, dur: 2.8 }, desc: '敵全体にATK162%ダメ＋55%で気絶。' }
    ],
    passive: null,
    uniqueAbility: { name: '夜神の威圧', desc: '状態異常命中+24%、敵全体の初期ATB-10%。', accBonus: 0.24, enemyAtbCut: 100 },
    keepsake: { name: '黒夜の天秤', stat: 'spd', bonus: 0.15, perk: '常夜の鎖の気絶確率+18%' },
    codexLore: '星のない夜を司る寡黙な古神。声を奪う帳と動きを封じる鎖で、戦場の喧騒を一瞬にして沈黙へ沈める。'
  },
  {
    id: 'aria', name: 'アリア', rarity: 'SR', element: 'light', race: 'fairy', role: 'buffer',
    obtain: 'summon', obtainDetail: '星環召喚より出現',
    stats: { hp: 1090, atk: 134, def: 96, spd: 126, crit: 12 },
    skills: [
      { id: 'ar1', name: '光韻弾', tier: 1, scope: 'single', cd: 0, mul: 1.00, stat: 'atk', desc: '敵単体にATK100%の光音弾。' },
      { id: 'ar2', name: '星光の合唱', tier: 2, scope: 'ally_all', cd: 3, buffMul: 1, effect: { status: 'atkUp', chance: 1.0, dur: 5 }, shieldMul: 0.40, desc: '味方全体に攻撃↑＋ATK40%障壁。' }
    ],
    passive: {
      id: 'aria_p', name: '共鳴アンサンブル',
      trigger: 'onWaveStart',
      desc: '各WAVE開始時、敵先頭の強化効果を1つ解除し、味方全員のスキル待機を1短縮。'
    },
    uniqueAbility: { name: '響く銀糸', desc: '味方全体の攻撃力+8%、速度+5%。', partyAtk: 0.08, partySpd: 0.05 },
    keepsake: { name: '白銀の竪琴', stat: 'spd', bonus: 0.16, perk: '星光の合唱に会心↑を追加' },
    codexLore: '雲海の聖堂で旋律を紡ぐ光妖精。その竪琴が鳴り響くたび、味方の歩調は奇跡のように噛み合っていく。'
  },
  {
    id: 'balk', name: 'バルク', rarity: 'SR', element: 'fire', race: 'demon', role: 'tank',
    obtain: 'summon', obtainDetail: '星環召喚より出現',
    stats: { hp: 1690, atk: 128, def: 148, spd: 95, crit: 10 },
    skills: [
      { id: 'ba1', name: '獄炎拳', tier: 1, scope: 'single', cd: 0, mul: 1.12, stat: 'def', effect: { status: 'burn', chance: 0.40, dur: 4 }, desc: '敵単体にDEF112%ダメ＋40%で燃焼。' },
      { id: 'ba2', name: '焦熱の咆哮', tier: 2, scope: 'self', cd: 3, shieldMul: 1.45, stat: 'def', effect: { status: 'taunt', chance: 1.0, dur: 5 }, secondStatus: 'counter', desc: '自身にDEF145%障壁＋挑発＋反撃態勢。' },
      { id: 'ba3', name: '紅蓮地割', tier: 3, scope: 'row', cd: 4, mul: 1.75, stat: 'def', effect: { status: 'atkDown', chance: 0.75, dur: 4 }, desc: '敵一列にDEF175%ダメ＋75%で攻撃↓。' }
    ],
    passive: null,
    uniqueAbility: { name: '熔鉄の皮膚', desc: '最大HP+14%、被弾時に攻撃者へ35%で燃焼付与。', hpPct: 0.14, thornBurn: 0.35 },
    keepsake: { name: '鎖鉄の腕輪', stat: 'hp', bonus: 0.18, perk: '反撃ダメージ倍率+35%' },
    codexLore: '溶岩監獄の番人を務めた剛腕の魔人。火傷すら勲章と笑い飛ばし、燃える拳で前線を一歩も譲らない。'
  },
  {
    id: 'raven', name: 'レイヴン', rarity: 'SSR', element: 'water', race: 'dragon', role: 'dealer',
    obtain: 'summon', obtainDetail: '星環召喚より出現',
    stats: { hp: 1290, atk: 196, def: 104, spd: 122, crit: 22 },
    skills: [
      { id: 'ra1', name: '蒼氷爪', tier: 1, scope: 'single', cd: 0, mul: 1.12, stat: 'atk', desc: '敵単体にATK112%の氷竜爪。' },
      { id: 'ra2', name: '海嘯裂斬', tier: 2, scope: 'row', cd: 2, mul: 1.68, stat: 'atk', effect: { status: 'defDown', chance: 0.65, dur: 4 }, desc: '敵一列にATK168%ダメ＋65%で防御↓。' }
    ],
    passive: {
      id: 'raven_p', name: '竜血覚醒',
      trigger: 'onHpThreshold',
      desc: 'HP60%未満になると覚醒し、海嘯裂斬が敵全体化＋与ダメージ+35%（戦闘終了まで継続）。'
    },
    uniqueAbility: { name: '深海竜の鱗', desc: '水属性ダメージ+18%、会心ダメージ+25%。', waterDmg: 0.18, critDmg: 0.25 },
    keepsake: { name: '蒼鱗の双牙', stat: 'atk', bonus: 0.20, perk: '覚醒条件がHP75%未満に緩和' },
    codexLore: '深海の裂け目を統べる蒼竜の継承者。平常時は冷徹な剣技で敵を捌くが、血が昂ぶると荒波の如き本性を現す。'
  },
  {
    id: 'seraphi', name: 'セラフィ', rarity: 'SSR', element: 'light', race: 'god', role: 'healer',
    obtain: 'summon', obtainDetail: '星環召喚より出現',
    stats: { hp: 1360, atk: 158, def: 118, spd: 118, crit: 12 },
    skills: [
      { id: 'se1', name: '聖光矢', tier: 1, scope: 'single', cd: 0, mul: 1.02, stat: 'atk', healLowest: 0.16, desc: '敵単体にATK102%ダメ＋最低HP味方を16%回復。' },
      { id: 'se2', name: '天使の福音', tier: 2, scope: 'ally_all', cd: 3, healMul: 1.65, stat: 'atk', cleanse: 2, desc: '味方全体をATK165%回復＋弱体2解除。' },
      { id: 'se3', name: '天界聖域', tier: 3, scope: 'ally_all', cd: 5, healMul: 2.10, stat: 'atk', shieldMul: 0.65, effect: { status: 'regen', chance: 1.0, dur: 5 }, desc: '味方全体をATK210%回復＋障壁＋再生。' }
    ],
    passive: null,
    uniqueAbility: { name: '慈愛の翼光', desc: '回復量+24%、過剰回復の50%を障壁へ変換。', healBonus: 0.24, overhealShield: 0.50 },
    keepsake: { name: '純白の光輪', stat: 'hp', bonus: 0.19, perk: '天界聖域で戦闘不能以外の全員に攻↑' },
    codexLore: '六枚の光の羽を持つ天界の救済神。どれほど絶望的な戦場でも、彼女の祈りが降り注ぐ場所に崩れ落ちる者はいない。'
  },
  {
    id: 'zeros', name: 'ゼロス', rarity: 'SSR', element: 'none', race: 'machine', role: 'debuffer',
    obtain: 'summon', obtainDetail: '星環召喚より出現',
    stats: { hp: 1240, atk: 178, def: 112, spd: 129, crit: 18 },
    skills: [
      { id: 'ze1', name: '解析光線', tier: 1, scope: 'single', cd: 0, mul: 1.08, stat: 'atk', effect: { status: 'defDown', chance: 0.55, dur: 4 }, desc: '敵単体にATK108%ダメ＋55%で防御↓。' },
      { id: 'ze2', name: '重力干渉', tier: 2, scope: 'area', cd: 3, mul: 1.52, stat: 'atk', atbCut: 220, effect: { status: 'atkDown', chance: 0.80, dur: 5 }, desc: '敵3体にATK152%ダメ＋ATB-22%＋攻撃↓。' },
      { id: 'ze3', name: '零式解体', tier: 3, scope: 'all', cd: 5, mul: 1.88, stat: 'atk', stripBuff: 1, effect: { status: 'defDown', chance: 0.95, dur: 6 }, desc: '敵全体にATK188%ダメ＋強化解除＋防御↓。' }
    ],
    passive: null,
    uniqueAbility: { name: '弱点演算装置', desc: '防御貫通+18%、状態異常命中+20%。', penBonus: 0.18, accBonus: 0.20 },
    keepsake: { name: '量子演算核', stat: 'spd', bonus: 0.18, perk: '零式解体のブレイク削り+40%' },
    codexLore: '未知文明が遺した戦術解析機。あらゆる敵の装甲構造と魔力循環を瞬時に可視化し、最小の力で瓦解へ導く。'
  },
  {
    id: 'hibana', name: 'ヒバナ', rarity: 'UR', element: 'fire', race: 'god', role: 'dealer',
    obtain: 'summon', obtainDetail: '星環召喚限定（天井対応）',
    stats: { hp: 1380, atk: 228, def: 108, spd: 130, crit: 26 },
    skills: [
      { id: 'hi1', name: '陽炎刃', tier: 1, scope: 'single', cd: 0, mul: 1.18, stat: 'atk', effect: { status: 'burn', chance: 0.55, dur: 4 }, desc: '敵単体にATK118%ダメ＋55%で燃焼。' },
      { id: 'hi2', name: '日輪焦滅', tier: 2, scope: 'all', cd: 3, mul: 1.82, stat: 'atk', effect: { status: 'burn', chance: 0.85, dur: 5 }, desc: '敵全体にATK182%ダメ＋85%で燃焼。' },
      { id: 'hi3', name: '天照終焉焔', tier: 3, scope: 'single', cd: 4, mul: 3.10, stat: 'atk', detonateBurn: true, desc: '敵単体にATK310%ダメ＋燃焼を即時起爆。' }
    ],
    passive: null,
    uniqueAbility: { name: '太陽神の熾火', desc: '炎ダメ+22%、攻撃力+16%、会心ダメ+30%。', fireDmg: 0.22, atkPct: 0.16, critDmg: 0.30 },
    keepsake: { name: '日輪の焔冠', stat: 'atk', bonus: 0.22, perk: '天照終焉焔が周囲にも40%延焼' },
    codexLore: '太陽炉の中心で生まれた熾火の戦神。奔放な笑顔の裏に星すら熔かす熱量を秘め、一閃で戦場を白昼へ変える。'
  },
  {
    id: 'levia', name: 'レヴィア', rarity: 'UR', element: 'water', race: 'dragon', role: 'cc',
    obtain: 'summon', obtainDetail: '星環召喚限定（天井対応）',
    stats: { hp: 1460, atk: 204, def: 124, spd: 126, crit: 18 },
    skills: [
      { id: 'le1', name: '氷結の尾', tier: 1, scope: 'row', cd: 0, mul: 1.10, stat: 'atk', effect: { status: 'freeze', chance: 0.40, dur: 2.5 }, desc: '敵一列にATK110%ダメ＋40%で凍結。' },
      { id: 'le2', name: '絶対零度海', tier: 2, scope: 'all', cd: 3, mul: 1.85, stat: 'atk', effect: { status: 'freeze', chance: 0.72, dur: 3.2 }, atbCut: 200, desc: '敵全体にATK185%ダメ＋72%凍結＋ATB-20%。' }
    ],
    passive: {
      id: 'levia_p', name: '氷河領域展開',
      trigger: 'onTurnCycle',
      desc: '自身の行動2回ごとに絶対零度の波動を放ち、敵全体のATB-15%＋ブレイク値を大幅削減。'
    },
    uniqueAbility: { name: '原初海竜の威', desc: '状態異常命中+30%、ブレイク削り+35%。', accBonus: 0.30, breakBonus: 0.35 },
    keepsake: { name: '氷海の竜珠', stat: 'spd', bonus: 0.20, perk: '凍結状態の敵への味方与ダメ+18%' },
    codexLore: '七つの凍海を統べる原初の海竜。彼女が鱗を震わせるだけで波濤は静止し、時間すら凍りついた錯覚に陥る。'
  },

  // ===== 塔の報酬 (4体) =====
  {
    id: 'alma', name: 'アルマ', rarity: 'SR', element: 'wind', race: 'human', role: 'buffer',
    obtain: 'tower', obtainDetail: '塔Ⅰ 15F 踏破報酬',
    stats: { hp: 1140, atk: 140, def: 96, spd: 127, crit: 14 },
    skills: [
      { id: 'al1', name: '指揮の号令', tier: 1, scope: 'single', cd: 0, mul: 1.02, stat: 'atk', desc: '敵単体にATK102%の剣撃。' },
      { id: 'al2', name: '蒼風陣形', tier: 2, scope: 'ally_all', cd: 3, buffMul: 1, effect: { status: 'spdUp', chance: 1.0, dur: 5 }, secondStatus: 'atkUp', desc: '味方全体に速度↑＋攻撃↑を5秒付与。' },
      { id: 'al3', name: '必勝の旗印', tier: 3, scope: 'ally_all', cd: 5, buffMul: 1, atbPush: 250, effect: { status: 'critUp', chance: 1.0, dur: 6 }, desc: '味方全体のATB+25%＋会心↑を6秒付与。' }
    ],
    passive: null,
    uniqueAbility: { name: '尖塔の軍師', desc: '味方全体の速度+8%、会心率+6%。', partySpd: 0.08, partyCrit: 6 },
    keepsake: { name: '蒼金の指揮杖', stat: 'spd', bonus: 0.17, perk: '必勝の旗印で味方全体HP15%回復' },
    codexLore: '幾多の遠征隊を尖塔の上層へ導いた若き軍師。戦況を盤面として俯瞰し、最小の損耗で勝利への布石を打つ。'
  },
  {
    id: 'drake', name: 'ドレイク', rarity: 'SSR', element: 'fire', race: 'dragon', role: 'tank',
    obtain: 'tower', obtainDetail: '塔Ⅰ 50F 踏破報酬',
    stats: { hp: 1860, atk: 144, def: 176, spd: 98, crit: 12 },
    skills: [
      { id: 'dr1', name: '竜尾砕', tier: 1, scope: 'single', cd: 0, mul: 1.18, stat: 'def', desc: '敵単体にDEF118%の竜尾打撃。' },
      { id: 'dr2', name: '紅鱗の城塞', tier: 2, scope: 'ally_all', cd: 3, shieldMul: 1.15, stat: 'def', effect: { status: 'taunt', chance: 1.0, dur: 5 }, desc: '味方全体にDEF115%障壁＋自身に挑発。' }
    ],
    passive: {
      id: 'drake_p', name: '逆鱗の反衝',
      trigger: 'onParityTurn',
      desc: '奇数回目行動は被ダメ-30%の防御態勢、偶数回目行動は蓄積被ダメを上乗せした貫通炎撃を放つ。'
    },
    uniqueAbility: { name: '古竜の堅殻', desc: '防御力+20%、被ダメージ-14%。', defPct: 0.20, dmgReduce: 0.14 },
    keepsake: { name: '炎竜王の盾鱗', stat: 'def', bonus: 0.20, perk: '紅鱗の城塞に防御↑を追加' },
    codexLore: '紅蓮の尖塔の中層を守護していた老練な竜騎士。試練を乗り越えた者にのみ盾を預け、揺るがぬ壁となる。'
  },
  {
    id: 'yggdo', name: 'ユグド', rarity: 'SSR', element: 'wind', race: 'fairy', role: 'healer',
    obtain: 'tower', obtainDetail: '塔Ⅰ 100F 踏破報酬',
    stats: { hp: 1440, atk: 152, def: 122, spd: 120, crit: 10 },
    skills: [
      { id: 'yg1', name: '翠葉の風', tier: 1, scope: 'single', cd: 0, mul: 1.00, stat: 'atk', healLowest: 0.18, desc: '敵単体にATK100%ダメ＋最低HP味方を18%回復。' },
      { id: 'yg2', name: '世界樹の芽', tier: 2, scope: 'ally_all', cd: 3, healMul: 1.60, stat: 'atk', effect: { status: 'regen', chance: 1.0, dur: 6 }, desc: '味方全体をATK160%回復＋6秒再生。' },
      { id: 'yg3', name: '生命の還流', tier: 3, scope: 'ally_all', cd: 5, healMul: 2.05, stat: 'atk', revive: 0.45, desc: '味方全体ATK205%回復＋戦闘不能1体をHP45%蘇生。' }
    ],
    passive: null,
    uniqueAbility: { name: '万緑の恵み', desc: '回復量+22%、味方全体の最大HP+10%。', healBonus: 0.22, partyHp: 0.10 },
    keepsake: { name: '世界樹の小枝', stat: 'hp', bonus: 0.20, perk: '蘇生時に対象へ障壁とATB+30%' },
    codexLore: '尖塔の頂に芽吹く大樹の精霊。散りゆく命の循環を掌に宿し、折れた刃と魂を再び芽吹かせる。'
  },
  {
    id: 'solana', name: 'ソラナ', rarity: 'UR', element: 'light', race: 'god', role: 'buffer',
    obtain: 'tower', obtainDetail: '塔Ⅱ 50F 踏破報酬',
    stats: { hp: 1520, atk: 186, def: 128, spd: 136, crit: 16 },
    skills: [
      { id: 'so1', name: '星輝の一閃', tier: 1, scope: 'single', cd: 0, mul: 1.15, stat: 'atk', desc: '敵単体にATK115%の星光閃。' },
      { id: 'so2', name: '天球の調律', tier: 2, scope: 'ally_all', cd: 3, buffMul: 1, effect: { status: 'atkUp', chance: 1.0, dur: 6 }, secondStatus: 'spdUp', atbPush: 200, desc: '味方全体に攻撃↑・速度↑＋ATB+20%。' }
    ],
    passive: {
      id: 'solana_p', name: '星辰の導き',
      trigger: 'onAllySkill3',
      desc: '味方が技3または覚醒技を発動する度、味方全体の会心ダメ+12%（最大4重複）＋小回復。'
    },
    uniqueAbility: { name: '白昼の天冠', desc: '味方全体の攻撃力+12%、速度+8%。', partyAtk: 0.12, partySpd: 0.08 },
    keepsake: { name: '黄金の天球儀', stat: 'spd', bonus: 0.22, perk: 'バトル開始時に味方全体ATB+18%' },
    codexLore: '星図を編む書架の最奥に座す黎明神。未来の軌道をわずかに傾けることで、劣勢を鮮やかに覆す。'
  },

  // ===== 総力戦の報酬 (4体) =====
  {
    id: 'gilgas', name: 'ギルガス', rarity: 'SSR', element: 'dark', race: 'demon', role: 'dealer',
    obtain: 'assault', obtainDetail: '総力戦 戦功報酬 / 証交換',
    stats: { hp: 1310, atk: 206, def: 98, spd: 119, crit: 24 },
    skills: [
      { id: 'gi1', name: '魔剣一文字', tier: 1, scope: 'single', cd: 0, mul: 1.16, stat: 'atk', desc: '敵単体にATK116%の闇剣撃。' },
      { id: 'gi2', name: '断罪の渦', tier: 2, scope: 'area', cd: 2, mul: 1.70, stat: 'atk', lifeSteal: 0.25, desc: '敵3体にATK170%ダメ＋与ダメ25%吸収。' },
      { id: 'gi3', name: '覇王滅尽斬', tier: 3, scope: 'single', cd: 4, mul: 2.88, stat: 'atk', penExtra: 0.30, desc: '敵単体に防御30%無視のATK288%ダメ。' }
    ],
    passive: null,
    uniqueAbility: { name: '魔皇の闘気', desc: '闇ダメ+18%、ボスへの与ダメ+18%。', darkDmg: 0.18, bossDmg: 0.18 },
    keepsake: { name: '黒鉄の大剣柄', stat: 'atk', bonus: 0.20, perk: '覇王滅尽斬に吸収20%を追加' },
    codexLore: '総力戦線の最深部で幾千の軍勢を屠ってきた魔剣士。強者との死闘のみを糧とし、刃が欠けるほどに威力を増す。'
  },
  {
    id: 'agist', name: 'アギスト', rarity: 'SSR', element: 'none', race: 'machine', role: 'tank',
    obtain: 'assault', obtainDetail: '総力戦 戦功報酬 / 証交換',
    stats: { hp: 1920, atk: 136, def: 184, spd: 96, crit: 8 },
    skills: [
      { id: 'ag1', name: '衝撃砲', tier: 1, scope: 'row', cd: 0, mul: 1.06, stat: 'def', desc: '敵一列にDEF106%の衝撃波。' },
      { id: 'ag2', name: '絶対防衛陣', tier: 2, scope: 'ally_all', cd: 3, shieldMul: 1.25, stat: 'def', effect: { status: 'defUp', chance: 1.0, dur: 5 }, desc: '味方全体にDEF125%障壁＋防御↑。' },
      { id: 'ag3', name: '要塞反撃砲', tier: 3, scope: 'all', cd: 4, mul: 1.80, stat: 'def', effect: { status: 'taunt', chance: 1.0, dur: 5 }, desc: '敵全体にDEF180%砲撃＋自身に挑発。' }
    ],
    passive: null,
    uniqueAbility: { name: '多層エネルギー盾', desc: '味方全体の被ダメ-8%、自身防御+22%。', partyDmgReduce: 0.08, defPct: 0.22 },
    keepsake: { name: '白金装甲核', stat: 'def', bonus: 0.21, perk: '障壁維持中は自身の異常耐性+50%' },
    codexLore: '決戦兵器として設計された機動要塞機。六角形の光学防壁を空中に展開し、砲火の嵐から全軍を護り切る。'
  },
  {
    id: 'cain', name: 'カイン', rarity: 'UR', element: 'dark', race: 'god', role: 'debuffer',
    obtain: 'assault', obtainDetail: '総力戦 制圧報酬 / 証交換',
    stats: { hp: 1410, atk: 214, def: 114, spd: 132, crit: 20 },
    skills: [
      { id: 'ca1', name: '終末の烙印', tier: 1, scope: 'single', cd: 0, mul: 1.15, stat: 'atk', effect: { status: 'defDown', chance: 0.65, dur: 5 }, desc: '敵単体にATK115%ダメ＋65%で防御↓。' },
      { id: 'ca2', name: '黄昏の宣告', tier: 2, scope: 'all', cd: 3, mul: 1.78, stat: 'atk', effect: { status: 'poison', chance: 0.90, dur: 5 }, secondStatus: 'atkDown', desc: '敵全体にATK178%ダメ＋猛毒＋攻撃↓。' }
    ],
    passive: {
      id: 'cain_p', name: '因果蝕食',
      trigger: 'onDebuffScale',
      desc: '敵に付与された弱体・状態異常1種につき、味方全体からその敵への最終ダメージ+9%（最大+45%）。'
    },
    uniqueAbility: { name: '深淵律の主', desc: '状態異常命中+28%、闇属性ダメージ+20%。', accBonus: 0.28, darkDmg: 0.20 },
    keepsake: { name: '黒冠の聖印', stat: 'atk', bonus: 0.22, perk: '黄昏の宣告に敵強化2種解除を追加' },
    codexLore: '滅びの理を記す古神。敵が誇る堅牢な結界や加護を紙片のように剥ぎ取り、崩壊への秒読みを開始させる。'
  },
  {
    id: 'valka', name: 'ヴァルカ', rarity: 'UR', element: 'none', race: 'dragon', role: 'dealer',
    obtain: 'assault', obtainDetail: '総力戦 制圧報酬 / 証交換',
    stats: { hp: 1480, atk: 236, def: 116, spd: 128, crit: 28 },
    skills: [
      { id: 'va1', name: '星砕爪', tier: 1, scope: 'single', cd: 0, mul: 1.22, stat: 'atk', desc: '敵単体にATK122%の無属性竜爪。' },
      { id: 'va2', name: '銀翼流星群', tier: 2, scope: 'area', cd: 2, mul: 1.88, stat: 'atk', penExtra: 0.20, desc: '敵3体に防御20%無視のATK188%連撃。' },
      { id: 'va3', name: '虚空竜閃', tier: 3, scope: 'all', cd: 4, mul: 2.38, stat: 'atk', penExtra: 0.25, desc: '敵全体に防御25%無視のATK238%殲滅光。' }
    ],
    passive: null,
    uniqueAbility: { name: '星銀竜の覇', desc: '全属性に対し有利補正+12%、会心ダメ+32%。', allAdvantage: 0.12, critDmg: 0.32 },
    keepsake: { name: '星屑の竜翼', stat: 'atk', bonus: 0.23, perk: '虚空竜閃が単体ボス時は倍率1.35倍' },
    codexLore: '星間を翔ける白銀の古竜。どの属性にも染まらない純粋な質量と速度で、立ち塞がる軍団ごと空間を薙ぎ払う。'
  },

  // ===== 闘技場限定 (4体) =====
  {
    id: 'crow', name: 'クロウ', rarity: 'SR', element: 'dark', race: 'beast', role: 'dealer',
    obtain: 'arena', obtainDetail: '闘技場 500,000位達成 / 勲章交換',
    stats: { hp: 1090, atk: 178, def: 82, spd: 136, crit: 24 },
    skills: [
      { id: 'cr1', name: '黒羽閃', tier: 1, scope: 'single', cd: 0, mul: 1.12, stat: 'atk', desc: '敵単体にATK112%の高速斬撃。' },
      { id: 'cr2', name: '影縫い襲撃', tier: 2, scope: 'single', cd: 2, mul: 1.95, stat: 'atk', targetLowestHp: true, desc: '最弱の敵単体へATK195%の狙撃斬。' }
    ],
    passive: {
      id: 'crow_p', name: '鴉の死角',
      trigger: 'onFirstStrike',
      desc: '戦闘開始直後に先制して敵後衛へATK135%の奇襲を放ち、自身の会心率を4秒間+35%。'
    },
    uniqueAbility: { name: '漆黒の翼影', desc: '速度+15%、会心率+12%。', spdPct: 0.15, critFlat: 12 },
    keepsake: { name: '黒鴉の双短剣', stat: 'atk', bonus: 0.18, perk: '影縫い襲撃の会心ダメージ+35%' },
    codexLore: '闘技場の夜戦を無敗で駆け抜けた漆黒の獣人暗殺者。観客が瞬きした瞬間には、すでに標的の背後に立っている。'
  },
  {
    id: 'leon', name: 'レオン', rarity: 'SR', element: 'light', race: 'beast', role: 'tank',
    obtain: 'arena', obtainDetail: '闘技場 100,000位達成 / 勲章交換',
    stats: { hp: 1680, atk: 134, def: 158, spd: 106, crit: 12 },
    skills: [
      { id: 'ln1', name: '獅子撃', tier: 1, scope: 'single', cd: 0, mul: 1.14, stat: 'def', desc: '敵単体にDEF114%の剛撃。' },
      { id: 'ln2', name: '黄金の咆哮', tier: 2, scope: 'self', cd: 3, shieldMul: 1.50, stat: 'def', effect: { status: 'taunt', chance: 1.0, dur: 5 }, desc: '自身にDEF150%障壁＋5秒挑発。' },
      { id: 'ln3', name: '王者の連帯', tier: 3, scope: 'ally_all', cd: 4, shieldMul: 0.90, stat: 'def', effect: { status: 'atkUp', chance: 1.0, dur: 4 }, desc: '味方全体にDEF90%障壁＋攻撃↑。' }
    ],
    passive: null,
    uniqueAbility: { name: '百獣の誇り', desc: '防御力+18%、味方の獣種族1体につきHP+6%。', defPct: 0.18, beastBond: 0.06 },
    keepsake: { name: '黄金鬣の肩当', stat: 'def', bonus: 0.18, perk: '黄金の咆哮で自身の弱体を全解除' },
    codexLore: '百戦錬磨の獅子戦士。闘技場の歓声を背に受け、仲間が反撃する一瞬を創るため何度でも立ち上がる。'
  },
  {
    id: 'shion', name: 'シオン', rarity: 'SSR', element: 'wind', race: 'human', role: 'cc',
    obtain: 'arena', obtainDetail: '闘技場 10,000位達成 / 勲章交換',
    stats: { hp: 1220, atk: 180, def: 100, spd: 138, crit: 20 },
    skills: [
      { id: 'sh1', name: '紫電脚', tier: 1, scope: 'single', cd: 0, mul: 1.10, stat: 'atk', effect: { status: 'stun', chance: 0.35, dur: 2.2 }, desc: '敵単体にATK110%ダメ＋35%で気絶。' },
      { id: 'sh2', name: '烈風拘束陣', tier: 2, scope: 'row', cd: 2, mul: 1.56, stat: 'atk', effect: { status: 'silence', chance: 0.75, dur: 4 }, atbCut: 200, desc: '敵一列にATK156%ダメ＋沈黙＋ATB-20%。' },
      { id: 'sh3', name: '迅雷天衝', tier: 3, scope: 'all', cd: 4, mul: 1.85, stat: 'atk', effect: { status: 'stun', chance: 0.62, dur: 2.6 }, desc: '敵全体にATK185%ダメ＋62%で気絶。' }
    ],
    passive: null,
    uniqueAbility: { name: '刹那の見切り', desc: '速度+18%、状態異常命中+22%。', spdPct: 0.18, accBonus: 0.22 },
    keepsake: { name: '嵐糸の籠手', stat: 'spd', bonus: 0.20, perk: '迅雷天衝のブレイク削り+35%' },
    codexLore: '闘技場上位陣から「風縛り」と畏れられる格闘家。敵の呼吸の切れ目を的確に衝き、技を放つ前に制圧する。'
  },
  {
    id: 'asuka', name: 'アスカ', rarity: 'UR', element: 'fire', race: 'beast', role: 'dealer',
    obtain: 'arena', obtainDetail: '闘技場 1,000位達成 / 勲章交換',
    stats: { hp: 1360, atk: 232, def: 106, spd: 137, crit: 28 },
    skills: [
      { id: 'as1', name: '焔爪連撃', tier: 1, scope: 'single', cd: 0, mul: 1.24, stat: 'atk', desc: '敵単体にATK124%の二連爪撃。' },
      { id: 'as2', name: '紅蓮覇王脚', tier: 2, scope: 'row', cd: 2, mul: 2.08, stat: 'atk', effect: { status: 'burn', chance: 0.75, dur: 4 }, desc: '敵一列にATK208%ダメ＋75%で燃焼。' }
    ],
    passive: {
      id: 'asuka_p', name: '闘神の鼓動',
      trigger: 'onCritCombo',
      desc: '会心が発生する度、自身の速度+8%・攻撃+8%（最大5重複）し、3重複以上で通常技が列攻撃化。'
    },
    uniqueAbility: { name: '緋狐の戦舞', desc: '会心率+16%、会心ダメージ+30%。', critFlat: 16, critDmg: 0.30 },
    keepsake: { name: '緋玉の戦鈴', stat: 'atk', bonus: 0.23, perk: '開始時から闘神の鼓動を2重複保持' },
    codexLore: '覇道闘技場の頂点に名を刻んだ九尾の武神。戦いが長引くほど瞳の炎は冴え渡り、誰にも止められぬ連撃へ至る。'
  }
];

export const CHARACTER_MAP = Object.freeze(Object.fromEntries(CHARACTERS.map((c) => [c.id, c])));
