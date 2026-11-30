// 36 distinct playable Characters (2-6 Katakana names, all 5 rarities, 6 elements, 7 races, 6 roles, 5 acquisition routes)
// Every character has either [Skill1 < Skill2 < Skill3] OR [Skill1 < Skill2 + distinct Passive],
// plus a completely non-overlapping Unique Ability (固有アビリティ), Relic (愛用品), and Codex-only Lore (図鑑のみ).

export const CHARACTERS = [
  // ================= INITIAL (5) =================
  {
    id: 'ch_ren', name: 'レン', rarity: 'R', element: 'fire', race: 'human', role: 'dealer', acquire: 'initial',
    base: { hp: 1120, atk: 245, def: 120, spd: 108, crit: 18, critDmg: 1.55, effHit: 10, effRes: 8 },
    skills: [
      { slot: 1, name: '火剣払い', scope: 'single', mult: 1.15, cd: 0, kind: 'dmg', desc: '敵単体に攻撃115%の炎ダメージ。' },
      { slot: 2, name: '烈火二連', scope: 'range', mult: 1.55, cd: 2, kind: 'dmg', status: 'burn', statusChance: 0.65, statusTurn: 2, desc: '敵範囲(2体)に攻撃155%の炎ダメージ。65%で火傷(2行動)。' },
      { slot: 3, name: '紅蓮断ち', scope: 'single', mult: 2.55, cd: 4, kind: 'dmg', bonusVsStatus: 'burn', bonusMult: 0.35, desc: '敵単体に攻撃255%の炎ダメージ。火傷対象へ+35%。' }
    ],
    unique: { id: 'uq_ren', name: '燃え上がる闘志', desc: '敵を撃破するたび、自身の攻撃力+12%(最大3重)とゲージ+20%。', awakenDesc: '撃破時、攻撃力+18%(最大4重)とゲージ+35%、HP15%回復。' },
    relic: { name: '焦げた鍛冶手袋', shardCost: 15, desc: '火傷の敵へ会心率+20%、攻撃+12%。', stat: { atkPct: 0.12, crit: 10 } },
    lore: '辺境の鍛冶村で育った若い剣士。焼き入れの失敗で黒く焦げた手袋を縁起物として外さず、熱を帯びた剣筋で先陣を切る。'
  },
  {
    id: 'ch_garudo', name: 'ガルド', rarity: 'R', element: 'none', race: 'machine', role: 'tank', acquire: 'initial',
    base: { hp: 1620, atk: 145, def: 235, spd: 94, crit: 8, critDmg: 1.45, effHit: 12, effRes: 20 },
    skills: [
      { slot: 1, name: '鉄盾打ち', scope: 'single', mult: 1.05, cd: 0, kind: 'dmg', scaleDef: 0.6, desc: '敵単体に攻撃55%+防御60%の無ダメージ。' },
      { slot: 2, name: '重装挑発', scope: 'self', mult: 0.24, cd: 3, kind: 'shield', status: 'taunt', statusTurn: 2, extraStatus: 'defUp', desc: '自身に最大HP24%の防壁、挑発と防御↑(2行動)。' },
      { slot: 3, name: '鋼鉄障壁', scope: 'allyAll', mult: 0.20, cd: 4, kind: 'shield', status: 'guard', statusTurn: 2, desc: '味方全体に最大HP20%の防壁と軽減(2行動)。' }
    ],
    unique: { id: 'uq_garudo', name: '衝撃吸収機構', desc: '防壁を保持している間、自身の防御力+25%、被弾時ゲージ+6%。', awakenDesc: '防壁保持中、防御+40%、被弾時ゲージ+10%かつ敵へ防御40%反撃。' },
    relic: { name: '真鍮の歯車核', shardCost: 15, desc: '開幕に自身へ最大HP18%の防壁、防御+14%。', stat: { defPct: 0.14, waveShieldPct: 0.18 } },
    lore: '旧時代の城門番として造られた重装機兵。命令書はとうに風化したが、背後の仲間を守る動作回路だけは今も正確に動く。'
  },
  {
    id: 'ch_seria', name: 'セリア', rarity: 'R', element: 'water', race: 'human', role: 'healer', acquire: 'initial',
    base: { hp: 1310, atk: 175, def: 155, spd: 105, crit: 10, critDmg: 1.45, effHit: 10, effRes: 18 },
    skills: [
      { slot: 1, name: '清流の矢', scope: 'single', mult: 1.05, cd: 0, kind: 'dmg', desc: '敵単体に攻撃105%の水ダメージ。' },
      { slot: 2, name: '湧水の癒し', scope: 'ally', mult: 0.34, cd: 2, kind: 'heal', cleanse: 1, desc: '最もHP割合が低い味方単体を最大HP34%回復し弱体1つ解除。' },
      { slot: 3, name: '蒼泉の祈り', scope: 'allyAll', mult: 0.28, cd: 4, kind: 'heal', status: 'regen', statusTurn: 2, desc: '味方全体を最大HP28%回復し再生(2行動)を付与。' }
    ],
    unique: { id: 'uq_seria', name: '溢れる慈水', desc: '回復で最大HPを超過した分の50%をそのまま防壁へ変換する。', awakenDesc: '超過回復の85%を防壁へ変換し、対象に防御↑(1行動)付与。' },
    relic: { name: '硝子の薬瓶', shardCost: 15, desc: '回復量+18%、状態抵抗+14%。', stat: { healPower: 0.18, effRes: 14 } },
    lore: '港町の診療所で船乗りたちの傷を縫い続けてきた薬師。冷静な手つきと裏腹に、無茶をする仲間には容赦なく苦い煎じ薬を飲ませる。'
  },
  {
    id: 'ch_mirei', name: 'ミレイ', rarity: 'R', element: 'wind', race: 'fairy', role: 'buffer', acquire: 'initial',
    base: { hp: 1180, atk: 185, def: 135, spd: 116, crit: 12, critDmg: 1.50, effHit: 14, effRes: 14 },
    skills: [
      { slot: 1, name: '風刃の舞', scope: 'single', mult: 1.05, cd: 0, kind: 'dmg', desc: '敵単体に攻撃105%の風ダメージ。' },
      { slot: 2, name: '追い風の歌', scope: 'allyAll', mult: 0.16, cd: 3, kind: 'buff', status: 'spdUp', statusTurn: 2, atbGain: 16, desc: '味方全体へ速度↑(2行動)と行動ゲージ+16%。' },
      { slot: 3, name: '緑風の祝福', scope: 'allyAll', mult: 0, cd: 4, kind: 'buff', status: 'atkUp', extraStatus: 'critUp', statusTurn: 2, desc: '味方全体へ攻撃↑と会心↑(2行動)を付与。' }
    ],
    unique: { id: 'uq_mirei', name: '調律の羽音', desc: '味方へ強化効果を付与するたび、自身の行動ゲージ+15%。', awakenDesc: '強化付与時、自身ゲージ+22%かつ最も攻撃が高い味方のゲージ+10%。' },
    relic: { name: '銀鈴の髪留め', shardCost: 15, desc: '速度+10、開幕ゲージ+15%。', stat: { spdFlat: 10, startAtb: 15 } },
    lore: '渓谷の風見塔に住まう妖精の楽士。風向きを読む耳がずば抜けており、鈴を鳴らすだけで仲間の呼吸を一つに揃える。'
  },
  {
    id: 'ch_noa', name: 'ノア', rarity: 'N', element: 'dark', race: 'monster', role: 'debuffer', acquire: 'initial',
    base: { hp: 1150, atk: 195, def: 130, spd: 110, crit: 14, critDmg: 1.50, effHit: 24, effRes: 10 },
    skills: [
      { slot: 1, name: '影針', scope: 'single', mult: 1.05, cd: 0, kind: 'dmg', status: 'poison', statusChance: 0.50, statusTurn: 2, desc: '敵単体に攻撃105%の闇ダメージ。50%で毒(2行動)。' },
      { slot: 2, name: '蝕みの霧', scope: 'all', mult: 1.25, cd: 3, kind: 'dmg', status: 'defDown', statusChance: 0.75, statusTurn: 2, desc: '敵全体に攻撃125%の闇ダメージ。75%で防御↓(2行動)。' },
      { slot: 3, name: '深淵の呪縛', scope: 'passive', mult: 0, cd: 0, kind: 'passive', passiveKey: 'noa_spread', desc: 'パッシブ：自身が弱体中の敵を攻撃した時、別の敵1体にも毒(2行動)を拡散する。' }
    ],
    unique: { id: 'uq_noa', name: '影数えの目', desc: '敵全体の弱体効果1つにつき、自身の速度+3(最大+24)。', awakenDesc: '敵の弱体1つにつき速度+4(最大+32)・状態命中+4%。' },
    relic: { name: '欠けた黒鏡', shardCost: 10, desc: '状態命中+20%、攻撃+10%。', stat: { effHit: 20, atkPct: 0.10 } },
    lore: '廃墟の鏡から抜け出した影の魔物。他人のほころびを見つけるのが得意で、鎧の隙間へ音もなく呪いを滑り込ませる。'
  },

  // ================= SUMMON N (4) =================
  {
    id: 'ch_baruto', name: 'バルト', rarity: 'N', element: 'fire', race: 'beast', role: 'tank', acquire: 'summon',
    base: { hp: 1580, atk: 160, def: 210, spd: 96, crit: 10, critDmg: 1.45, effHit: 10, effRes: 15 },
    skills: [
      { slot: 1, name: '牙砕き', scope: 'single', mult: 1.10, cd: 0, kind: 'dmg', desc: '敵単体に攻撃110%の炎ダメージ。' },
      { slot: 2, name: '焔の咆哮', scope: 'range', mult: 1.35, cd: 3, kind: 'dmg', selfStatus: 'taunt', selfStatusTurn: 2, status: 'atkDown', statusChance: 0.65, statusTurn: 2, desc: '敵範囲(2体)に135%炎ダメージ＋攻撃↓(2行動)、自身に挑発。' },
      { slot: 3, name: '赤毛の意地', scope: 'passive', mult: 0, cd: 0, kind: 'passive', passiveKey: 'baruto_burn_retaliate', desc: 'パッシブ：挑発中に被弾すると、攻撃した敵へ必ず火傷(2行動)を付与する。' }
    ],
    unique: { id: 'uq_baruto', name: '傷跡の誇り', desc: 'HPが減るほど防御力が最大+40%まで上昇する。', awakenDesc: 'HP減少に応じ防御最大+60%、HP30%未満で毎行動HP8%回復。' },
    relic: { name: '鉄鋲の首輪', shardCost: 10, desc: '最大HP+15%、防御+10%。', stat: { hpPct: 0.15, defPct: 0.10 } },
    lore: '赤毛の狼人族の古参傭兵。派手な武具を嫌い、首輪の傷の数だけを自らの戦歴として誇っている。'
  },
  {
    id: 'ch_tina', name: 'ティナ', rarity: 'N', element: 'water', race: 'fairy', role: 'cc', acquire: 'summon',
    base: { hp: 1140, atk: 185, def: 135, spd: 112, crit: 12, critDmg: 1.45, effHit: 26, effRes: 14 },
    skills: [
      { slot: 1, name: '氷粒投げ', scope: 'single', mult: 1.05, cd: 0, kind: 'dmg', desc: '敵単体に攻撃105%の水ダメージ。' },
      { slot: 2, name: '霜の輪', scope: 'single', mult: 1.45, cd: 3, kind: 'dmg', status: 'freeze', statusChance: 0.72, statusTurn: 1, desc: '敵単体に攻撃145%の水ダメージ。72%で凍結(1行動)。' },
      { slot: 3, name: '白雪の帳', scope: 'all', mult: 1.60, cd: 4, kind: 'dmg', status: 'spdDown', statusChance: 0.80, statusTurn: 2, desc: '敵全体に攻撃160%の水ダメージ。80%で速度↓(2行動)。' }
    ],
    unique: { id: 'uq_tina', name: '冷気の悪戯', desc: '凍結させた敵の行動ゲージをさらに25%後退させる。', awakenDesc: '凍結・速度↓付与時に敵ゲージ35%後退、自身ゲージ+15%。' },
    relic: { name: '氷晶のブローチ', shardCost: 10, desc: '状態命中+22%、速度+6。', stat: { effHit: 22, spdFlat: 6 } },
    lore: '冬山の氷柱を削って遊ぶ小さな雪妖精。無邪気な笑い声とともに敵の足首を凍らせ、戦列を寸断する。'
  },
  {
    id: 'ch_hakuro', name: 'ハクロ', rarity: 'N', element: 'wind', race: 'beast', role: 'dealer', acquire: 'summon',
    base: { hp: 1090, atk: 235, def: 115, spd: 120, crit: 22, critDmg: 1.55, effHit: 8, effRes: 8 },
    skills: [
      { slot: 1, name: '疾風爪', scope: 'single', mult: 1.15, cd: 0, kind: 'dmg', desc: '敵単体に攻撃115%の風ダメージ。' },
      { slot: 2, name: '旋風脚', scope: 'range', mult: 1.55, cd: 2, kind: 'dmg', desc: '敵範囲(2体)に攻撃155%の風ダメージ。' },
      { slot: 3, name: '白牙一閃', scope: 'single', mult: 2.35, cd: 3, kind: 'dmg', desc: '敵単体に攻撃235%の風ダメージ。速度が敵より高いと+25%。' }
    ],
    unique: { id: 'uq_hakuro', name: '先手必勝', desc: '敵より速度が高い時、自身の会心率+18%。', awakenDesc: '敵より速度が高い時、会心率+28%・防御貫通+15%。' },
    relic: { name: '風切りの足輪', shardCost: 10, desc: '速度+11、会心率+8%。', stat: { spdFlat: 11, crit: 8 } },
    lore: '白い毛並みの俊足な山猫の狩人。長い戦いを嫌い、相手が武器を構える前に仕留め切ることだけを追求する。'
  },
  {
    id: 'ch_meru', name: 'メル', rarity: 'N', element: 'light', race: 'human', role: 'buffer', acquire: 'summon',
    base: { hp: 1220, atk: 170, def: 150, spd: 106, crit: 10, critDmg: 1.45, effHit: 10, effRes: 16 },
    skills: [
      { slot: 1, name: '灯火の一撃', scope: 'single', mult: 1.05, cd: 0, kind: 'dmg', desc: '敵単体に攻撃105%の光ダメージ。' },
      { slot: 2, name: '鼓舞の号令', scope: 'allyAll', mult: 0, cd: 3, kind: 'buff', status: 'atkUp', statusTurn: 2, desc: '味方全体へ攻撃↑(2行動)を付与。' },
      { slot: 3, name: '灯守の誓い', scope: 'passive', mult: 0, cd: 0, kind: 'passive', passiveKey: 'meru_turn_heal', desc: 'パッシブ：自身が行動終了するたび、最もHPが低い味方のHPを8%回復する。' }
    ],
    unique: { id: 'uq_meru', name: '絶やさぬ燭台', desc: '自身が倒れていない限り、味方全体の状態抵抗+15%。', awakenDesc: '生存中、味方全体の状態抵抗+25%・被ダメージ-8%。' },
    relic: { name: '真鍮の角灯', shardCost: 10, desc: 'HP+14%、回復力+14%。', stat: { hpPct: 0.14, healPower: 0.14 } },
    lore: '夜道の隊商を先導する灯守の少女。暗闇でも揺るがない澄んだ声で仲間を鼓舞し、疲れを癒やす。'
  },

  // ================= SUMMON R (4) =================
  {
    id: 'ch_ryuka', name: 'リュカ', rarity: 'R', element: 'water', race: 'dragon', role: 'dealer', acquire: 'summon',
    base: { hp: 1240, atk: 248, def: 140, spd: 106, crit: 18, critDmg: 1.58, effHit: 14, effRes: 12 },
    skills: [
      { slot: 1, name: '蒼鱗突き', scope: 'single', mult: 1.18, cd: 0, kind: 'dmg', desc: '敵単体に攻撃118%の水ダメージ。' },
      { slot: 2, name: '渦潮裂き', scope: 'range', mult: 1.62, cd: 2, kind: 'dmg', status: 'defDown', statusChance: 0.55, statusTurn: 2, desc: '敵範囲(2体)に162%水ダメージ。55%で防御↓(2行動)。' },
      { slot: 3, name: '激流竜牙', scope: 'all', mult: 2.05, cd: 4, kind: 'dmg', desc: '敵全体に攻撃205%の水ダメージ。' }
    ],
    unique: { id: 'uq_ryuka', name: '潮汐の律動', desc: '奇数回目の行動は攻撃+20%、偶数回目の行動は防御+30%。', awakenDesc: '奇数行動は攻撃+32%＆会心+15%、偶数行動は防御+45%＆防壁12%。' },
    relic: { name: '蒼海竜の逆鱗', shardCost: 15, desc: '攻撃+14%、HP+10%。', stat: { atkPct: 0.14, hpPct: 0.10 } },
    lore: '潮の満ち引きに合わせて槍を振るう半竜の戦士。攻勢と守勢を律儀に切り替え、崩れぬ戦線を築く。'
  },
  {
    id: 'ch_eruza', name: 'エルザ', rarity: 'R', element: 'light', race: 'human', role: 'tank', acquire: 'summon',
    base: { hp: 1640, atk: 165, def: 225, spd: 98, crit: 10, critDmg: 1.45, effHit: 14, effRes: 22 },
    skills: [
      { slot: 1, name: '白銀の槍', scope: 'single', mult: 1.12, cd: 0, kind: 'dmg', desc: '敵単体に攻撃112%の光ダメージ。' },
      { slot: 2, name: '聖盾の誓い', scope: 'self', mult: 0.22, cd: 3, kind: 'shield', status: 'taunt', extraStatus: 'counter', statusTurn: 2, desc: '自身に最大HP22%の防壁、挑発と反撃(2行動)。' },
      { slot: 3, name: '栄光の号陣', scope: 'allyAll', mult: 0, cd: 4, kind: 'buff', status: 'defUp', extraStatus: 'regen', statusTurn: 2, desc: '味方全体へ防御↑と再生(2行動)を付与。' }
    ],
    unique: { id: 'uq_eruza', name: '騎士の反響', desc: '反撃発動時、最もHPの低い味方を最大HP6%回復する。', awakenDesc: '反撃発動時、味方全体を最大HP7%回復し自身の防壁+6%。' },
    relic: { name: '白銀の盾章', shardCost: 15, desc: '防御+15%、状態抵抗+16%。', stat: { defPct: 0.15, effRes: 16 } },
    lore: '聖堂騎士団の盾役を務める生真面目な槍兵。盾の傷を毎晩磨き上げるのが日課で、味方の負傷を何より嫌う。'
  },
  {
    id: 'ch_tetora', name: 'テトラ', rarity: 'R', element: 'none', race: 'machine', role: 'cc', acquire: 'summon',
    base: { hp: 1260, atk: 195, def: 165, spd: 111, crit: 12, critDmg: 1.50, effHit: 28, effRes: 16 },
    skills: [
      { slot: 1, name: '拘束弾', scope: 'single', mult: 1.08, cd: 0, kind: 'dmg', desc: '敵単体に攻撃108%の無ダメージ。' },
      { slot: 2, name: '電磁網', scope: 'range', mult: 1.45, cd: 3, kind: 'dmg', status: 'silence', statusChance: 0.75, statusTurn: 2, desc: '敵範囲(2体)に145%無ダメージ。75%で沈黙(2行動)。' },
      { slot: 3, name: '過負荷衝撃', scope: 'single', mult: 1.95, cd: 4, kind: 'dmg', status: 'stun', statusChance: 0.85, statusTurn: 1, desc: '敵単体に195%無ダメージ。85%で気絶(1行動)。' }
    ],
    unique: { id: 'uq_tetora', name: '演算照準', desc: '行動不能・沈黙の付与に失敗した場合、次行動の状態命中+35%。', awakenDesc: '付与失敗時に状態命中+50%・ゲージ+25%、成功時に敵防御↓(2行動)。' },
    relic: { name: '四連演算器', shardCost: 15, desc: '状態命中+24%、速度+7。', stat: { effHit: 24, spdFlat: 7 } },
    lore: '四つの光学レンズを備えた偵察機巧。敵の詠唱や予備動作を瞬時に計測し、的確に妨害網を撃ち込む。'
  },
  {
    id: 'ch_auru', name: 'アウル', rarity: 'R', element: 'dark', race: 'beast', role: 'healer', acquire: 'summon',
    base: { hp: 1290, atk: 190, def: 150, spd: 107, crit: 14, critDmg: 1.50, effHit: 16, effRes: 18 },
    skills: [
      { slot: 1, name: '夜梟の羽', scope: 'single', mult: 1.10, cd: 0, kind: 'dmg', desc: '敵単体に攻撃110%の闇ダメージ。' },
      { slot: 2, name: '宵闇の縫合', scope: 'ally', mult: 0.36, cd: 2, kind: 'heal', status: 'guard', statusTurn: 1, desc: '味方単体を最大HP36%回復し軽減(1行動)付与。' },
      { slot: 3, name: '夜陰の還流', scope: 'passive', mult: 0, cd: 0, kind: 'passive', passiveKey: 'auru_vamp_aura', desc: 'パッシブ：味方が弱体中の敵へ攻撃した際、与ダメージの8%分その味方を回復する。' }
    ],
    unique: { id: 'uq_auru', name: '夜目の診療', desc: '味方のHPが50%を下回った時、自身の行動ゲージ+20%(各WAVE2回)。', awakenDesc: '味方HP50%未満でゲージ+35%(回数無制限)、回復力+20%。' },
    relic: { name: '黒羽の聴診具', shardCost: 15, desc: '回復力+20%、HP+12%。', stat: { healPower: 0.20, hpPct: 0.12 } },
    lore: '夜行性の梟人族の軍医。暗い戦場ほど目が冴え、仲間の鼓動の乱れを聞き分けて素早く手当てに駆けつける。'
  },

  // ================= SUMMON SR (6) =================
  {
    id: 'ch_kain', name: 'カイン', rarity: 'SR', element: 'fire', race: 'human', role: 'dealer', acquire: 'summon',
    base: { hp: 1210, atk: 282, def: 135, spd: 112, crit: 24, critDmg: 1.65, effHit: 12, effRes: 10 },
    skills: [
      { slot: 1, name: '業火突き', scope: 'single', mult: 1.22, cd: 0, kind: 'dmg', desc: '敵単体に攻撃122%の炎ダメージ。' },
      { slot: 2, name: '焔輪斬', scope: 'range', mult: 1.72, cd: 2, kind: 'dmg', desc: '敵範囲(2体)に攻撃172%の炎ダメージ。会心時ゲージ+12%。' },
      { slot: 3, name: '獄炎一閃', scope: 'single', mult: 2.95, cd: 4, kind: 'dmg', ignoreDef: 0.30, desc: '敵単体に防御30%貫通で攻撃295%の炎ダメージ。' }
    ],
    unique: { id: 'uq_kain', name: '紅刃の連閃', desc: '会心発生時、35%の確率で対象へ攻撃65%の炎追撃を行う。', awakenDesc: '会心時、60%の確率で攻撃90%の炎追撃＋自身に会心↑(1行動)。' },
    relic: { name: '朱漆の鞘', shardCost: 20, desc: '会心率+14%、会心倍率+22%。', stat: { crit: 14, critDmg: 0.22 } },
    lore: 'かつて決闘場の無敗記録を塗り替えた赤外套の剣豪。一太刀に全てを懸ける潔さを信条とし、防御の隙間を逃さない。'
  },
  {
    id: 'ch_irisu', name: 'イリス', rarity: 'SR', element: 'water', race: 'god', role: 'buffer', acquire: 'summon',
    base: { hp: 1340, atk: 205, def: 165, spd: 115, crit: 12, critDmg: 1.50, effHit: 16, effRes: 22 },
    skills: [
      { slot: 1, name: '虹滴の槍', scope: 'single', mult: 1.12, cd: 0, kind: 'dmg', desc: '敵単体に攻撃112%の水ダメージ。' },
      { slot: 2, name: '天水鏡', scope: 'allyAll', mult: 0.16, cd: 3, kind: 'shield', status: 'atkUp', statusTurn: 2, desc: '味方全体へ最大HP16%防壁と攻撃↑(2行動)。' },
      { slot: 3, name: '七色の神託', scope: 'allyAll', mult: 0, cd: 4, kind: 'buff', status: 'spdUp', extraStatus: 'defUp', statusTurn: 2, cleanse: 1, desc: '味方全体の弱体1つ解除＋速度↑・防御↑(2行動)。' }
    ],
    unique: { id: 'uq_irisu', name: '水鏡の反響', desc: '味方が防壁を失った瞬間、その味方の行動ゲージ+14%。', awakenDesc: '防壁喪失時、味方ゲージ+22%かつHP8%回復。' },
    relic: { name: '虹彩の水盤', shardCost: 20, desc: '速度+10、回復力+18%、HP+10%。', stat: { spdFlat: 10, healPower: 0.18, hpPct: 0.10 } },
    lore: '雨上がりの虹橋を司る若き水神の巫女。水面に映る未来の波紋を読み取り、仲間を災厄から一歩先に逃がす。'
  },
  {
    id: 'ch_zorugu', name: 'ゾルグ', rarity: 'SR', element: 'dark', race: 'monster', role: 'tank', acquire: 'summon',
    base: { hp: 1840, atk: 180, def: 245, spd: 92, crit: 10, critDmg: 1.48, effHit: 20, effRes: 22 },
    skills: [
      { slot: 1, name: '黒鉄拳', scope: 'single', mult: 1.15, cd: 0, kind: 'dmg', desc: '敵単体に攻撃115%の闇ダメージ。' },
      { slot: 2, name: '魔鎧の威嚇', scope: 'all', mult: 1.25, cd: 3, kind: 'dmg', selfStatus: 'taunt', selfStatusTurn: 2, status: 'atkDown', statusChance: 0.70, statusTurn: 2, desc: '敵全体に125%闇ダメージ・70%で攻撃↓、自身に挑発(2行動)。' },
      { slot: 3, name: '渇望の黒殻', scope: 'passive', mult: 0, cd: 0, kind: 'passive', passiveKey: 'zorugu_shield_drain', desc: 'パッシブ：被弾するたび、最大HP5%の防壁を自身に重ね張りする。' }
    ],
    unique: { id: 'uq_zorugu', name: '不沈の巨体', desc: '戦闘不能になるダメージを1戦に1度HP1で耐え、最大HP30%の防壁を得る。', awakenDesc: '致命傷を1度HP1で耐え、HP25%回復＋防壁40%＋反撃(2行動)。' },
    relic: { name: '鎖縛の魔鎧片', shardCost: 20, desc: 'HP+18%、防御+15%。', stat: { hpPct: 0.18, defPct: 0.15 } },
    lore: '地下迷宮の門番を務めていた巨躯の魔人。鉄鎖を全身に巻いて自らの暴走を抑えつつ、仲間の盾となる戦いに居場所を見出した。'
  },
  {
    id: 'ch_furei', name: 'フレイ', rarity: 'SR', element: 'wind', race: 'fairy', role: 'debuffer', acquire: 'summon',
    base: { hp: 1230, atk: 235, def: 140, spd: 118, crit: 16, critDmg: 1.55, effHit: 30, effRes: 15 },
    skills: [
      { slot: 1, name: '毒風針', scope: 'single', mult: 1.15, cd: 0, kind: 'dmg', status: 'poison', statusChance: 0.60, statusTurn: 2, desc: '敵単体に115%風ダメージ。60%で毒(2行動)。' },
      { slot: 2, name: '腐蝕のつむじ', scope: 'all', mult: 1.48, cd: 3, kind: 'dmg', status: 'fragile', statusChance: 0.80, statusTurn: 2, desc: '敵全体に148%風ダメージ。80%で脆弱(2行動)。' },
      { slot: 3, name: '疫風の渦', scope: 'all', mult: 1.90, cd: 4, kind: 'dmg', status: 'healBlock', statusChance: 0.85, statusTurn: 2, desc: '敵全体に190%風ダメージ。85%で治阻(2行動)。' }
    ],
    unique: { id: 'uq_furei', name: '瘴気増幅', desc: '敵の継続ダメージ（火傷・毒）が発動するたび、そのダメージを+35%増幅する。', awakenDesc: '継続ダメージ+60%増幅、敵が継続ダメージを受けるたび自身ゲージ+6%。' },
    relic: { name: '翡翠の香料壺', shardCost: 20, desc: '状態命中+26%、速度+9。', stat: { effHit: 26, spdFlat: 9 } },
    lore: '毒草園を管理する風妖精の調合師。優雅な所作で花粉を舞わせ、敵の回復手段と防御を根こそぎ奪い去る。'
  },
  {
    id: 'ch_shion', name: 'シオン', rarity: 'SR', element: 'light', race: 'dragon', role: 'cc', acquire: 'summon',
    base: { hp: 1380, atk: 225, def: 170, spd: 113, crit: 15, critDmg: 1.52, effHit: 28, effRes: 18 },
    skills: [
      { slot: 1, name: '閃光尾', scope: 'single', mult: 1.15, cd: 0, kind: 'dmg', desc: '敵単体に攻撃115%の光ダメージ。' },
      { slot: 2, name: '白雷の楔', scope: 'range', mult: 1.60, cd: 3, kind: 'dmg', status: 'stun', statusChance: 0.62, statusTurn: 1, desc: '敵範囲(2体)に160%光ダメージ。62%で気絶(1行動)。' },
      { slot: 3, name: '光輪封陣', scope: 'all', mult: 1.85, cd: 4, kind: 'dmg', status: 'silence', statusChance: 0.82, statusTurn: 2, desc: '敵全体に185%光ダメージ。82%で沈黙(2行動)。' }
    ],
    unique: { id: 'uq_shion', name: '白雷の連鎖', desc: '気絶・沈黙中の敵へ味方が攻撃すると、味方の与ダメージ+14%。', awakenDesc: '行動阻害中の敵へ味方与ダメージ+24%、さらにシオンのゲージ+8%。' },
    relic: { name: '雷紋の竜角', shardCost: 20, desc: '状態命中+24%、攻撃+12%。', stat: { effHit: 24, atkPct: 0.12 } },
    lore: '雲海の高嶺で雷を浴びて育った白竜の若き騎士。雷鳴のような咆哮で敵の統率を一瞬で凍りつかせる。'
  },
  {
    id: 'ch_rapisu', name: 'ラピス', rarity: 'SR', element: 'none', race: 'machine', role: 'healer', acquire: 'summon',
    base: { hp: 1440, atk: 200, def: 180, spd: 109, crit: 12, critDmg: 1.48, effHit: 12, effRes: 24 },
    skills: [
      { slot: 1, name: '光束照射', scope: 'single', mult: 1.12, cd: 0, kind: 'dmg', desc: '敵単体に攻撃112%の無ダメージ。' },
      { slot: 2, name: 'ナノ修復波', scope: 'allyAll', mult: 0.24, cd: 2, kind: 'heal', cleanse: 1, desc: '味方全体を最大HP24%回復し弱体1つ解除。' },
      { slot: 3, name: '自律救急網', scope: 'passive', mult: 0, cd: 0, kind: 'passive', passiveKey: 'rapisu_auto_shield', desc: 'パッシブ：各WAVE開始時と自身の3行動ごとに、最もHPが低い味方へ最大HP22%の防壁を展開。' }
    ],
    unique: { id: 'uq_rapisu', name: '保全優先回路', desc: '自身が弱体解除に成功すると、対象の攻撃力↑(2行動)を同時付与。', awakenDesc: '弱体解除時、攻撃↑＆速度↑(2行動)とHP10%追加回復。' },
    relic: { name: '蒼玉の医療核', shardCost: 20, desc: '回復力+24%、防御+14%。', stat: { healPower: 0.24, defPct: 0.14 } },
    lore: '蒼い結晶炉を心臓部に持つ救護型機巧。冷静な音声で負傷度を報告しながら、誰一人欠けさせぬよう精密に修復を施す。'
  },

  // ================= SUMMON SSR (4) =================
  {
    id: 'ch_mikoto', name: 'ミコト', rarity: 'SSR', element: 'fire', race: 'god', role: 'buffer', acquire: 'summon',
    base: { hp: 1460, atk: 245, def: 175, spd: 120, crit: 16, critDmg: 1.55, effHit: 18, effRes: 22 },
    skills: [
      { slot: 1, name: '神火の祓い', scope: 'single', mult: 1.22, cd: 0, kind: 'dmg', desc: '敵単体に攻撃122%の炎ダメージ。' },
      { slot: 2, name: '暁の祝詞', scope: 'allyAll', mult: 0.20, cd: 3, kind: 'buff', status: 'atkUp', extraStatus: 'critUp', statusTurn: 2, atbGain: 20, desc: '味方全体へ攻撃↑・会心↑(2行動)とゲージ+20%。' },
      { slot: 3, name: '天照の熾火', scope: 'all', mult: 2.10, cd: 4, kind: 'dmg', status: 'burn', statusChance: 0.90, statusTurn: 2, desc: '敵全体に攻撃210%の炎ダメージ。90%で火傷(2行動)。' }
    ],
    unique: { id: 'uq_mikoto', name: '神楽の共鳴', desc: '味方全体に強化効果が合計4つ以上ある間、味方全体の与ダメージ+16%。', awakenDesc: '強化4つ以上で味方与ダメージ+26%、会心倍率+20%。' },
    relic: { name: '朱紐の神楽鈴', shardCost: 25, desc: '速度+12、HP+14%、攻撃+12%。', stat: { spdFlat: 12, hpPct: 0.14, atkPct: 0.12 } },
    lore: '東の火山の社を守る若き火神の舞い手。鈴と扇を振るうたび戦場の空気が澄み渡り、仲間の刃に神火が宿る。'
  },
  {
    id: 'ch_aruma', name: 'アルマ', rarity: 'SSR', element: 'water', race: 'human', role: 'dealer', acquire: 'summon',
    base: { hp: 1340, atk: 310, def: 150, spd: 116, crit: 25, critDmg: 1.70, effHit: 16, effRes: 14 },
    skills: [
      { slot: 1, name: '蒼刃斬り', scope: 'single', mult: 1.28, cd: 0, kind: 'dmg', desc: '敵単体に攻撃128%の水ダメージ。' },
      { slot: 2, name: '氷鏡連撃', scope: 'single', mult: 2.15, cd: 2, kind: 'dmg', desc: '敵単体に攻撃215%の水ダメージ。対象がボスなら+25%。' },
      { slot: 3, name: '蒼穹の剣舞', scope: 'passive', mult: 0, cd: 0, kind: 'passive', passiveKey: 'aruma_double_strike', desc: 'パッシブ：2回行動するたび、次の攻撃が追加でもう1回(倍率70%)発動する。' }
    ],
    unique: { id: 'uq_aruma', name: '静水の一念', desc: '自身のHPが70%以上の間、防御貫通+22%・攻撃+15%。', awakenDesc: 'HP60%以上で防御貫通+32%・攻撃+25%、行動時HP6%回復。' },
    relic: { name: '氷鋼の細剣', shardCost: 25, desc: '攻撃+18%、会心率+12%。', stat: { atkPct: 0.18, crit: 12 } },
    lore: '北国の剣術指南役。感情を波立てぬ静かな太刀筋は氷の湖面に例えられ、一息のうちに二度の斬撃を重ねる。'
  },
  {
    id: 'ch_zeno', name: 'ゼノ', rarity: 'SSR', element: 'none', race: 'machine', role: 'debuffer', acquire: 'summon',
    base: { hp: 1410, atk: 270, def: 175, spd: 115, crit: 18, critDmg: 1.58, effHit: 32, effRes: 18 },
    skills: [
      { slot: 1, name: '解析光線', scope: 'single', mult: 1.22, cd: 0, kind: 'dmg', status: 'defDown', statusChance: 0.55, statusTurn: 2, desc: '敵単体に122%無ダメージ。55%で防御↓(2行動)。' },
      { slot: 2, name: '構造解体波', scope: 'all', mult: 1.78, cd: 3, kind: 'dmg', status: 'fragile', statusChance: 0.85, statusTurn: 2, desc: '敵全体に178%無ダメージ。85%で脆弱(2行動)。' },
      { slot: 3, name: '零式収束砲', scope: 'single', mult: 2.85, cd: 4, kind: 'dmg', status: 'atkDown', statusChance: 1.0, statusTurn: 2, desc: '敵単体に285%無ダメージ＋確定で攻撃↓(2行動)。' }
    ],
    unique: { id: 'uq_zeno', name: '弱点構造解析', desc: '自身が弱体を付与した敵に対する味方全体の会心率+15%。', awakenDesc: '弱体付与した敵への味方会心率+24%・会心倍率+25%。' },
    relic: { name: '白金解析コア', shardCost: 25, desc: '状態命中+26%、攻撃+15%。', stat: { effHit: 26, atkPct: 0.15 } },
    lore: '失われた天文機関の観測機兵。あらゆる敵の装甲構造を瞬時に図面化し、最も脆い一点を仲間へ共有する。'
  },
  {
    id: 'ch_magika', name: 'マギカ', rarity: 'SSR', element: 'dark', race: 'fairy', role: 'dealer', acquire: 'summon',
    base: { hp: 1280, atk: 305, def: 142, spd: 117, crit: 22, critDmg: 1.65, effHit: 26, effRes: 16 },
    skills: [
      { slot: 1, name: '星屑の呪弾', scope: 'single', mult: 1.25, cd: 0, kind: 'dmg', desc: '敵単体に攻撃125%の闇ダメージ。' },
      { slot: 2, name: '夜霧の魔陣', scope: 'all', mult: 1.75, cd: 2, kind: 'dmg', status: 'poison', statusChance: 0.75, statusTurn: 2, desc: '敵全体に攻撃175%の闇ダメージ。75%で毒(2行動)。' },
      { slot: 3, name: '星蝕大崩壊', scope: 'all', mult: 2.45, cd: 4, kind: 'dmg', bonusPerDebuff: 0.14, desc: '敵全体に245%闇ダメージ。敵の弱体1つにつき倍率+14%。' }
    ],
    unique: { id: 'uq_magika', name: '禁忌の栞', desc: '自身が範囲・全体技を使うたび、クールタイム中でない味方1体のゲージ+12%。', awakenDesc: '範囲・全体技使用時、味方全体のゲージ+10%・自身の攻撃+6%(最大5重)。' },
    relic: { name: '黒革の魔導栞', shardCost: 25, desc: '攻撃+17%、状態命中+18%。', stat: { atkPct: 0.17, effHit: 18 } },
    lore: '深夜の書庫に棲む黒羽の妖精魔導士。禁書のページを破っては折り紙のように戦場へ放ち、壮大な呪陣を展開する。'
  },

  // ================= SUMMON UR (3) =================
  {
    id: 'ch_runaria', name: 'ルナリア', rarity: 'UR', element: 'dark', race: 'god', role: 'dealer', acquire: 'summon',
    base: { hp: 1420, atk: 348, def: 162, spd: 121, crit: 28, critDmg: 1.78, effHit: 22, effRes: 18 },
    skills: [
      { slot: 1, name: '月影の刃', scope: 'single', mult: 1.35, cd: 0, kind: 'dmg', desc: '敵単体に攻撃135%の闇ダメージ。' },
      { slot: 2, name: '新月斬裂', scope: 'range', mult: 2.05, cd: 2, kind: 'dmg', ignoreDef: 0.25, desc: '敵範囲(2体)に防御25%貫通で攻撃205%の闇ダメージ。' },
      { slot: 3, name: '月蝕断罪', scope: 'all', mult: 2.75, cd: 4, kind: 'dmg', ignoreDef: 0.35, desc: '敵全体に防御35%貫通で攻撃275%の闇ダメージ。' }
    ],
    unique: { id: 'uq_runaria', name: '満ち欠けの理', desc: '戦闘経過10秒ごとに自身の会心倍率+18%(最大4重)・速度+4。', awakenDesc: '8秒ごとに会心倍率+25%(最大5重)・攻撃+10%(最大4重)。' },
    relic: { name: '黒月の輪冠', shardCost: 35, desc: '攻撃+20%、会心率+14%、防御貫通+10%。', stat: { atkPct: 0.20, crit: 14, defPen: 0.10 } },
    lore: '月の満ち欠けを司る静謐な女神。時間が進むほど夜の威光を増し、戦場が長引くほど鋭利な銀光で敵陣を断ち切る。'
  },
  {
    id: 'ch_begarusu', name: 'ベガルス', rarity: 'UR', element: 'light', race: 'god', role: 'tank', acquire: 'summon',
    base: { hp: 2050, atk: 215, def: 280, spd: 102, crit: 12, critDmg: 1.50, effHit: 18, effRes: 30 },
    skills: [
      { slot: 1, name: '星鉄の槌', scope: 'single', mult: 1.25, cd: 0, kind: 'dmg', scaleDef: 0.75, desc: '敵単体に攻撃50%+防御75%の光ダメージ。' },
      { slot: 2, name: '天蓋の誓い', scope: 'allyAll', mult: 0.24, cd: 3, kind: 'shield', selfStatus: 'taunt', status: 'guard', statusTurn: 2, desc: '味方全体へ最大HP24%防壁＆軽減(2行動)、自身に挑発。' },
      { slot: 3, name: '星辰の守護', scope: 'passive', mult: 0, cd: 0, kind: 'passive', passiveKey: 'begarusu_ally_intercept', desc: 'パッシブ：味方が単体攻撃を受けた時、35%のダメージを自身が肩代わりし防御力60%で反撃する。' }
    ],
    unique: { id: 'uq_begarusu', name: '不滅の星鎧', desc: '自身が肩代わり・被弾するたび、味方全体の攻撃力+3%(最大8重)。', awakenDesc: '被弾ごとに味方全体の攻撃+5%・防御+5%(最大8重)、HP5%回復。' },
    relic: { name: '星屑の大盾', shardCost: 35, desc: 'HP+22%、防御+20%、被ダメージ-8%。', stat: { hpPct: 0.22, defPct: 0.20, dmgReduce: 0.08 } },
    lore: '星々の境界を護り続ける巨神の盾手。降る流星をその身で受け止めてきた大盾には、無数の銀の軌跡が刻まれている。'
  },
  {
    id: 'ch_sorarisu', name: 'ソラリス', rarity: 'UR', element: 'wind', race: 'dragon', role: 'buffer', acquire: 'summon',
    base: { hp: 1580, atk: 270, def: 185, spd: 126, crit: 18, critDmg: 1.58, effHit: 20, effRes: 24 },
    skills: [
      { slot: 1, name: '嵐翼の風', scope: 'single', mult: 1.25, cd: 0, kind: 'dmg', desc: '敵単体に攻撃125%の風ダメージ。' },
      { slot: 2, name: '天翔る追い風', scope: 'allyAll', mult: 0.25, cd: 3, kind: 'buff', status: 'spdUp', extraStatus: 'atkUp', statusTurn: 2, atbGain: 25, desc: '味方全体へ速度↑・攻撃↑(2行動)とゲージ+25%。' },
      { slot: 3, name: '蒼穹竜巻', scope: 'all', mult: 2.30, cd: 4, kind: 'dmg', status: 'spdDown', statusChance: 0.90, statusTurn: 2, desc: '敵全体に230%風ダメージ＋90%で速度↓(2行動)。' }
    ],
    unique: { id: 'uq_sorarisu', name: '気流支配', desc: '味方の行動速度が敵平均を上回る間、味方全体の技倍率+18%。', awakenDesc: '速度優位時、味方全体の技倍率+30%・開幕ゲージ+15%。' },
    relic: { name: '風竜の羽冠', shardCost: 35, desc: '速度+15、攻撃+15%、開幕ゲージ+18%。', stat: { spdFlat: 15, atkPct: 0.15, startAtb: 18 } },
    lore: '成層圏の気流を統べる蒼銀の天竜。一振りの翼で戦場全体の時の流れを味方へ傾け、圧倒的な手数差を作り出す。'
  },

  // ================= TOWER 100F REWARDS (5: Tower I - V) =================
  {
    id: 'ch_kaguya', name: 'カグヤ', rarity: 'UR', element: 'fire', race: 'dragon', role: 'dealer', acquire: 'tower', towerId: 1,
    base: { hp: 1520, atk: 358, def: 168, spd: 118, crit: 28, critDmg: 1.80, effHit: 20, effRes: 18 },
    skills: [
      { slot: 1, name: '紅竜爪', scope: 'single', mult: 1.38, cd: 0, kind: 'dmg', status: 'burn', statusChance: 0.65, statusTurn: 2, desc: '敵単体に138%炎ダメージ。65%で火傷(2行動)。' },
      { slot: 2, name: '爆炎連爪', scope: 'range', mult: 2.15, cd: 2, kind: 'dmg', bonusVsStatus: 'burn', bonusMult: 0.40, desc: '敵範囲(2体)に215%炎ダメージ。火傷対象へ+40%。' },
      { slot: 3, name: '紅蓮天昇', scope: 'all', mult: 2.85, cd: 4, kind: 'dmg', detonateDot: true, desc: '敵全体に285%炎ダメージ。付与中の火傷・毒を即座に起爆する。' }
    ],
    unique: { id: 'uq_kaguya', name: '竜炉の余熱', desc: '火傷を起爆・付与するたび、自身の攻撃+8%(最大5重)。', awakenDesc: '起爆・付与ごとに攻撃+12%(最大6重)、全体へ攻撃50%の炎波。' },
    relic: { name: '紅蓮の宝珠', shardCost: 35, desc: '攻撃+22%、会心倍率+26%。', stat: { atkPct: 0.22, critDmg: 0.26 } },
    lore: '第一の塔の頂に座していた紅蓮の古竜姫。塔を登り切った者の覚悟を認め、自らの炎を戦線へと貸し与えた。'
  },
  {
    id: 'ch_oruka', name: 'オルカ', rarity: 'UR', element: 'water', race: 'beast', role: 'tank', acquire: 'tower', towerId: 2,
    base: { hp: 2120, atk: 220, def: 275, spd: 100, crit: 12, critDmg: 1.50, effHit: 22, effRes: 28 },
    skills: [
      { slot: 1, name: '海王の顎', scope: 'single', mult: 1.25, cd: 0, kind: 'dmg', scaleDef: 0.70, desc: '敵単体に攻撃55%+防御70%の水ダメージ。' },
      { slot: 2, name: '深海圧殺', scope: 'all', mult: 1.65, cd: 3, kind: 'dmg', selfStatus: 'taunt', status: 'atkDown', statusChance: 0.85, statusTurn: 2, desc: '敵全体に165%水ダメージ＋85%で攻撃↓、自身に挑発(2行動)。' },
      { slot: 3, name: '渦潮の反鱗', scope: 'passive', mult: 0, cd: 0, kind: 'passive', passiveKey: 'oruka_wave_counter', desc: 'パッシブ：自身が累計3回被弾するたび、敵全体へ防御力140%の水反撃＋自身のHP12%回復。' }
    ],
    unique: { id: 'uq_oruka', name: '海獣の覇気', desc: '自身が挑発中、味方全体が受ける範囲・全体ダメージを22%軽減。', awakenDesc: '挑発中、味方全体への範囲・全体ダメージを35%軽減し敵へ速度↓。' },
    relic: { name: '白鯨の骨盾', shardCost: 35, desc: 'HP+24%、防御+18%。', stat: { hpPct: 0.24, defPct: 0.18 } },
    lore: '第二の塔の海廊を守護していた巨鯨の獣王。穏やかな眼差しと裏腹に、仲間を狙う敵には海流ごとなぎ払う剛腕を振るう。'
  },
  {
    id: 'ch_zefi', name: 'ゼフィ', rarity: 'UR', element: 'wind', race: 'fairy', role: 'cc', acquire: 'tower', towerId: 3,
    base: { hp: 1460, atk: 258, def: 165, spd: 128, crit: 18, critDmg: 1.58, effHit: 38, effRes: 22 },
    skills: [
      { slot: 1, name: '翠風縛り', scope: 'single', mult: 1.25, cd: 0, kind: 'dmg', status: 'spdDown', statusChance: 0.70, statusTurn: 2, desc: '敵単体に125%風ダメージ。70%で速度↓(2行動)。' },
      { slot: 2, name: '竜巻牢獄', scope: 'range', mult: 1.85, cd: 3, kind: 'dmg', status: 'stun', statusChance: 0.78, statusTurn: 1, desc: '敵範囲(2体)に185%風ダメージ。78%で気絶(1行動)。' },
      { slot: 3, name: '静寂の嵐', scope: 'all', mult: 2.20, cd: 4, kind: 'dmg', status: 'silence', statusChance: 0.92, statusTurn: 2, atbDrain: 25, desc: '敵全体に220%風ダメージ＋92%で沈黙(2行動)＋ゲージ25%後退。' }
    ],
    unique: { id: 'uq_zefi', name: '風の檻', desc: '敵の行動ゲージを後退させた総量に応じ、自身の速度と状態命中を強化。', awakenDesc: '行動阻害またはゲージ後退のたび、味方全体のゲージ+8%・敵被ダメ+12%。' },
    relic: { name: '翠玉の風笛', shardCost: 35, desc: '速度+15、状態命中+30%。', stat: { spdFlat: 15, effHit: 30 } },
    lore: '第三の塔の風頂に棲んでいた大妖精。気まぐれな笛の音で嵐を編み、いかなる強敵の歩みも空中で縛り上げる。'
  },
  {
    id: 'ch_serafu', name: 'セラフ', rarity: 'UR', element: 'light', race: 'god', role: 'healer', acquire: 'tower', towerId: 4,
    base: { hp: 1680, atk: 240, def: 205, spd: 118, crit: 14, critDmg: 1.50, effHit: 16, effRes: 34 },
    skills: [
      { slot: 1, name: '浄光の羽', scope: 'single', mult: 1.22, cd: 0, kind: 'dmg', desc: '敵単体に攻撃122%の光ダメージ。' },
      { slot: 2, name: '聖域の恩寵', scope: 'allyAll', mult: 0.34, cd: 2, kind: 'heal', cleanse: 2, status: 'defUp', statusTurn: 2, desc: '味方全体を最大HP34%回復＋弱体2つ解除＋防御↑(2行動)。' },
      { slot: 3, name: '不滅の翼', scope: 'passive', mult: 0, cd: 0, kind: 'passive', passiveKey: 'serafu_revive_once', desc: 'パッシブ：戦闘不能になった味方を1戦に1度HP55%で即座に蘇生し防壁20%を授ける。' }
    ],
    unique: { id: 'uq_serafu', name: '白翼の聖唱', desc: '自身が回復を行うたび、最も攻撃が高い味方のスキルCTを1短縮する。', awakenDesc: '回復時、味方全体のスキルCTを1短縮し再生(2行動)を付与。' },
    relic: { name: '純白の聖杯', shardCost: 35, desc: '回復力+30%、HP+18%、状態抵抗+20%。', stat: { healPower: 0.30, hpPct: 0.18, effRes: 20 } },
    lore: '第四の塔の聖壇を護り続けた六翼の癒し手。慈悲の光を戦場へ降らせ、絶望の淵に落ちた仲間さえ再び立ち上がらせる。'
  },
  {
    id: 'ch_nero', name: 'ネロ', rarity: 'UR', element: 'dark', race: 'monster', role: 'debuffer', acquire: 'tower', towerId: 5,
    base: { hp: 1520, atk: 318, def: 170, spd: 122, crit: 22, critDmg: 1.68, effHit: 40, effRes: 22 },
    skills: [
      { slot: 1, name: '深淵の鉤爪', scope: 'single', mult: 1.32, cd: 0, kind: 'dmg', status: 'fragile', statusChance: 0.70, statusTurn: 2, desc: '敵単体に132%闇ダメージ。70%で脆弱(2行動)。' },
      { slot: 2, name: '崩壊の刻印', scope: 'all', mult: 1.92, cd: 3, kind: 'dmg', status: 'defDown', extraStatus: 'healBlock', statusChance: 0.88, statusTurn: 2, desc: '敵全体に192%闇ダメージ＋88%で防御↓・治阻(2行動)。' },
      { slot: 3, name: '奈落の宣告', scope: 'single', mult: 3.15, cd: 4, kind: 'dmg', bonusPerDebuff: 0.20, desc: '敵単体に315%闇ダメージ。対象の弱体1つにつき倍率+20%。' }
    ],
    unique: { id: 'uq_nero', name: '終焉の蝕み', desc: '敵に付与された弱体効果が解除・消滅するたび、その敵へネロの攻撃90%の固定闇ダメージ。', awakenDesc: '弱体消滅時、攻撃145%の固定闇ダメージ＋ネロのゲージ+15%。' },
    relic: { name: '漆黒の玉座印', shardCost: 35, desc: '状態命中+32%、攻撃+20%。', stat: { effHit: 32, atkPct: 0.20 } },
    lore: '第五の塔の最深層に君臨していた深淵の王。敵のあらゆる備えを内側から蝕み、崩れ落ちる瞬間まで見逃さない。'
  },

  // ================= TOTAL WAR SCORE REWARDS (2) =================
  {
    id: 'ch_rekusu', name: 'レクス', rarity: 'SSR', element: 'light', race: 'human', role: 'buffer', acquire: 'totalWar', totalWarScore: 25000,
    base: { hp: 1520, atk: 250, def: 185, spd: 118, crit: 18, critDmg: 1.55, effHit: 16, effRes: 22 },
    skills: [
      { slot: 1, name: '指揮剣', scope: 'single', mult: 1.22, cd: 0, kind: 'dmg', desc: '敵単体に攻撃122%の光ダメージ。' },
      { slot: 2, name: '総進撃の号令', scope: 'allyAll', mult: 0.18, cd: 3, kind: 'buff', status: 'atkUp', extraStatus: 'spdUp', statusTurn: 2, atbGain: 18, desc: '味方全体へ攻撃↑・速度↑(2行動)＋ゲージ+18%。' },
      { slot: 3, name: '覇王の戦旗', scope: 'passive', mult: 0, cd: 0, kind: 'passive', passiveKey: 'rekusu_assist_call', desc: 'パッシブ：自身が技1で攻撃した時、最も攻撃が高い味方1体が即座に連携追撃(倍率80%)を行う。' }
    ],
    unique: { id: 'uq_rekusu', name: '軍師の布石', desc: '味方が連携・追撃を行うたび、味方全体の会心率+5%(最大5重)。', awakenDesc: '連携・追撃ごとに味方会心+8%・攻撃+5%(最大6重)。' },
    relic: { name: '金糸の指揮杖', shardCost: 25, desc: '速度+12、味方支援強化・HP+16%。', stat: { spdFlat: 12, hpPct: 0.16, atkPct: 0.10 } },
    lore: '幾多の連合戦役を勝利へ導いた歴戦の総司令官。自らの剣よりも仲間の刃を噛み合わせる戦術眼で戦局を制する。'
  },
  {
    id: 'ch_varu', name: 'ヴァル', rarity: 'UR', element: 'none', race: 'machine', role: 'dealer', acquire: 'totalWar', totalWarScore: 80000,
    base: { hp: 1560, atk: 362, def: 185, spd: 120, crit: 28, critDmg: 1.82, effHit: 18, effRes: 22 },
    skills: [
      { slot: 1, name: '高圧粒子砲', scope: 'single', mult: 1.38, cd: 0, kind: 'dmg', desc: '敵単体に攻撃138%の無ダメージ。' },
      { slot: 2, name: '全方位掃射', scope: 'all', mult: 2.05, cd: 2, kind: 'dmg', desc: '敵全体に攻撃205%の無ダメージ。' },
      { slot: 3, name: '極光収束撃', scope: 'single', mult: 3.45, cd: 4, kind: 'dmg', ignoreDef: 0.40, desc: '敵単体に防御40%貫通で攻撃345%の無ダメージ。' }
    ],
    unique: { id: 'uq_varu', name: '出力臨界機関', desc: '自身が技を使うたび出力段階+1(最大4)。1段階ごとに与ダメージ+9%。', awakenDesc: '出力最大6段階(1段階+11%)、最大時は毎攻撃で防御貫通+20%。' },
    relic: { name: '白銀の炉心盤', shardCost: 35, desc: '攻撃+22%、会心率+14%、防御貫通+12%。', stat: { atkPct: 0.22, crit: 14, defPen: 0.12 } },
    lore: '総力戦の極限記録を打ち立てた者だけに起動を許す決戦機巧。属性の枠に縛られぬ純粋出力で強敵の装甲を穿つ。'
  },

  // ================= ARENA EXCHANGE LIMITED (3) =================
  {
    id: 'ch_kurou', name: 'クロウ', rarity: 'SR', element: 'dark', race: 'beast', role: 'cc', acquire: 'arena', arenaCost: 220,
    base: { hp: 1290, atk: 248, def: 145, spd: 123, crit: 20, critDmg: 1.60, effHit: 32, effRes: 14 },
    skills: [
      { slot: 1, name: '鴉羽斬', scope: 'single', mult: 1.18, cd: 0, kind: 'dmg', desc: '敵単体に攻撃118%の闇ダメージ。' },
      { slot: 2, name: '暗幕急襲', scope: 'single', mult: 1.85, cd: 2, kind: 'dmg', status: 'stun', statusChance: 0.80, statusTurn: 1, desc: '敵単体に185%闇ダメージ。80%で気絶(1行動)。' },
      { slot: 3, name: '黒羽の罠', scope: 'passive', mult: 0, cd: 0, kind: 'passive', passiveKey: 'kurou_opener_silence', desc: 'パッシブ：各WAVE開始時、最も速度が高い敵1体へ85%で沈黙(2行動)を先制付与する。' }
    ],
    unique: { id: 'uq_kurou', name: '黒翼の見切り', desc: '敵が行動不能・沈黙の間、クロウへの被ダメージ-30%。', awakenDesc: '被ダメ-40%、阻害中の敵へ攻撃するとゲージ+25%。' },
    relic: { name: '黒鴉の仮装面', shardCost: 20, desc: '速度+13、状態命中+24%。', stat: { spdFlat: 13, effHit: 24 } },
    lore: '闘技場で名を馳せた鴉人族の策士。試合開始の合図と同時に相手の要を封じ込め、一瞬で主導権を奪う。'
  },
  {
    id: 'ch_aria', name: 'アリア', rarity: 'SSR', element: 'wind', race: 'human', role: 'healer', acquire: 'arena', arenaCost: 420,
    base: { hp: 1520, atk: 225, def: 175, spd: 117, crit: 14, critDmg: 1.50, effHit: 14, effRes: 26 },
    skills: [
      { slot: 1, name: '翠音の矢', scope: 'single', mult: 1.18, cd: 0, kind: 'dmg', desc: '敵単体に攻撃118%の風ダメージ。' },
      { slot: 2, name: '癒風の小夜曲', scope: 'allyAll', mult: 0.30, cd: 2, kind: 'heal', status: 'spdUp', statusTurn: 2, desc: '味方全体を最大HP30%回復＋速度↑(2行動)。' },
      { slot: 3, name: '凱旋の合唱', scope: 'allyAll', mult: 0.36, cd: 4, kind: 'heal', cleanse: 2, atbGain: 18, desc: '味方全体HP36%回復＋弱体2つ解除＋ゲージ+18%。' }
    ],
    unique: { id: 'uq_aria', name: '戦歌の余韻', desc: '回復した味方に再生(1行動)が残っていれば、その味方の攻撃+12%。', awakenDesc: '回復した全味方に再生(2行動)と攻撃+18%・被ダメ-10%。' },
    relic: { name: '銀線の竪琴', shardCost: 25, desc: '回復力+26%、速度+11。', stat: { healPower: 0.26, spdFlat: 11 } },
    lore: '闘技場の観客席をも魅了する吟遊詩人。戦いのさなかでも揺らがない澄んだ旋律で、仲間の傷と疲れを払い続ける。'
  },
  {
    id: 'ch_doreiku', name: 'ドレイク', rarity: 'UR', element: 'fire', race: 'dragon', role: 'tank', acquire: 'arena', arenaCost: 680,
    base: { hp: 2080, atk: 245, def: 268, spd: 104, crit: 16, critDmg: 1.55, effHit: 20, effRes: 28 },
    skills: [
      { slot: 1, name: '灼熱盾撃', scope: 'single', mult: 1.28, cd: 0, kind: 'dmg', scaleDef: 0.70, status: 'burn', statusChance: 0.60, statusTurn: 2, desc: '敵単体に攻撃58%+防御70%の炎ダメージ＋60%で火傷。' },
      { slot: 2, name: '竜炎の城壁', scope: 'self', mult: 0.30, cd: 3, kind: 'shield', status: 'taunt', extraStatus: 'counter', statusTurn: 2, desc: '自身に最大HP30%の防壁、挑発と反撃(2行動)。' },
      { slot: 3, name: '覇竜の咆哮', scope: 'all', mult: 2.05, cd: 4, kind: 'dmg', scaleDef: 0.90, status: 'atkDown', statusChance: 0.85, statusTurn: 2, desc: '敵全体に防御90%加算の炎ダメージ＋85%で攻撃↓(2行動)。' }
    ],
    unique: { id: 'uq_doreiku', name: '紅鱗の覇王', desc: '自身が反撃するたび、最大HP8%の防壁を獲得し敵へ火傷(2行動)。', awakenDesc: '反撃時に防壁12%＆味方全体へ攻撃↑(1行動)＋敵へ火傷。' },
    relic: { name: '紅竜王の兜角', shardCost: 35, desc: 'HP+22%、防御+22%、反撃威力+25%。', stat: { hpPct: 0.22, defPct: 0.22 } },
    lore: '闘技場の歴代覇者として語り継がれる炎竜の重装騎士。攻撃こそ最大の防御を体現し、受けた一撃を紅蓮の反撃で倍返しする。'
  }
];

export const CHARACTER_MAP = Object.fromEntries(CHARACTERS.map((c) => [c.id, c]));
