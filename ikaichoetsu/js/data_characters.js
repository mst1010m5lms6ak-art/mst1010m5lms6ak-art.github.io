/* 異界超越 — 全35体キャラクター定義
   ※ 属性(炎6/水6/風6/光6/闇6/無5) × 種族(各5均等) × クラス(各5均等)
   ※ 1キャラ3スキル（強さは S1 < S2 < S3）、全スキル倍率明記
   ※ lore（紹介文）は図鑑詳細画面にのみ表示！他画面での参照厳禁！ */
'use strict';

window.IC = window.IC || {};

window.IC.Characters = (function () {
  function sk(name, dmgType, target, mult, ct, opts) {
    const o = opts || {};
    const tCat = (target === 'all' || target === 'ally_all') ? 'all'
      : (target === 'single' || target === 'ally_low' || target === 'self') ? 'single' : 'range';
    return {
      name,
      dmgType, // 'phys' | 'mag'
      target,  // 'single'|'row'|'col'|'cross'|'adj'|'all'|'ally_low'|'ally_all'|'self'
      targetCat: tCat,
      mult,    // 1.0 = 100%
      ct,      // 0 = 通常, 2..3 = S2, 4..5 = S3
      hits: o.hits || 1,
      kind: o.kind || 'atk', // 'atk' | 'heal' | 'shield' | 'buff'
      cc: o.cc || null,      // { id, chance }
      buff: o.buff || null,  // { stat, val, turns, self? }
      debuff: o.debuff || null,
      shieldMult: o.shieldMult || 0,
      healMult: o.healMult || 0,
      cleanse: Boolean(o.cleanse),
      guard: Boolean(o.guard), // ナイトの庇う
      pierce: o.pierce || 0,   // 防御無視率 (0..1)
      breakVal: o.breakVal || (o.kind === 'heal' || o.kind === 'shield' ? 0 : (o.cc ? 2 : 1)),
      fx: o.fx || (dmgType === 'phys' ? 'slash' : 'null'),
      note: o.note || ''
    };
  }

  const LIST = [
    // ======================= 炎 (6) =======================
    {
      id: 'c_akane', name: 'アカネ', kana: 'あかね', elem: 'fire', race: 'human', cls: 'warrior', realm: 'shrine',
      affinity: 'story', join: '初期加入',
      stats: { hp: 1080, atk: 205, matk: 80, def: 118, mdef: 92, spd: 112, crit: 18 },
      ability: { name: '熾火の構え', desc: '敵を倒すたびに攻撃+12%（最大3回）、自身のHP10%回復。', type: 'on_kill_atk', val: 0.12 },
      skills: [
        sk('緋斬り', 'phys', 'single', 1.15, 0, { fx: 'slash', note: '素早い一閃' }),
        sk('紅蓮払い', 'phys', 'row', 1.65, 2, { fx: 'heavy', breakVal: 2, debuff: { stat: 'def', val: -0.15, turns: 2 }, note: '横一列を焼き払い物防-15%(2T)' }),
        sk('朱鳥・大太刀', 'phys', 'single', 2.85, 4, { fx: 'fire', breakVal: 3, cc: { id: 'stun', chance: 70 }, note: '大振りの灼刃で気絶70%' })
      ],
      lore: '朱鳥の社で鍛冶の手伝いをしていた娘。鞘から漏れる焦げた松脂の匂いが、戦いの合図代わりになっている。'
    },
    {
      id: 'c_kagura', name: 'カグラ', kana: 'かぐら', elem: 'fire', race: 'dragon', cls: 'wizard', realm: 'dune',
      affinity: 'total', join: '交換所（総力勲章）',
      stats: { hp: 960, atk: 90, matk: 238, def: 96, mdef: 124, spd: 106, crit: 20 },
      ability: { name: '灼鱗の共鳴', desc: '炎属性の味方が攻撃するたび魔攻+5%（最大5回）。', type: 'ally_elem_matk', elem: 'fire', val: 0.05 },
      skills: [
        sk('火の粉弾', 'mag', 'single', 1.15, 0, { fx: 'fire', note: '熱い鱗粉を飛ばす' }),
        sk('熱砂の輪', 'mag', 'cross', 1.75, 3, { fx: 'fire', breakVal: 2, cc: { id: 'blind', chance: 60 }, note: '十字範囲に暗闇60%' }),
        sk('竜炎落星', 'mag', 'all', 2.35, 5, { fx: 'fire', breakVal: 2, debuff: { stat: 'mdef', val: -0.18, turns: 2 }, note: '敵全体に魔防-18%(2T)' })
      ],
      lore: '日干し煉瓦の屋根で昼寝をするのが日課。機嫌が悪いと、吐いた息だけで井戸の釣瓶縄が焦げ落ちる。'
    },
    {
      id: 'c_homura', name: 'ホムラ', kana: 'ほむら', elem: 'fire', race: 'god', cls: 'priest', realm: 'shrine',
      affinity: 'raid', join: 'ショップ（金貨）',
      stats: { hp: 1040, atk: 75, matk: 196, def: 104, mdef: 146, spd: 108, crit: 12 },
      ability: { name: '囲炉裏の加護', desc: '味方を回復した際、対象に攻撃+12%(2T)を添える。', type: 'heal_atk_buff', val: 0.12 },
      skills: [
        sk('灯火弾', 'mag', 'single', 1.10, 0, { fx: 'fire', note: '提灯の火玉で打つ' }),
        sk('温もりの灯', 'mag', 'ally_low', 1.70, 2, { kind: 'heal', fx: 'heal', cleanse: true, note: 'HP最少の味方を回復＋状態異常解除' }),
        sk('常灯の祝詞', 'mag', 'ally_all', 2.15, 4, { kind: 'heal', fx: 'heal', shieldMult: 0.55, note: '全体回復＋魔攻55%の障壁' })
      ],
      lore: '雪の夜の峠道に提灯を下げて回る古き火の神。お礼に供えられた焼き餅を、誰よりも律儀に食べる。'
    },
    {
      id: 'c_drek', name: 'ドレク', kana: 'どれく', elem: 'fire', race: 'demon', cls: 'knight', realm: 'abyss',
      affinity: 'tower', join: '塔 10階クリア報酬',
      stats: { hp: 1420, atk: 152, matk: 70, def: 178, mdef: 122, spd: 90, crit: 10 },
      ability: { name: '熔鉄の外殻', desc: '被弾時、50%で攻撃者に物攻85%の反撃。', type: 'counter', chance: 0.50, mult: 0.85 },
      skills: [
        sk('鉄盾打ち', 'phys', 'single', 1.10, 0, { fx: 'impact', note: '熱い盾面で殴りつける' }),
        sk('熔岩の壁', 'phys', 'self', 1.35, 3, { kind: 'shield', shieldMult: 1.55, guard: true, fx: 'shield', note: '自身に物防155%障壁＋味方を庇う(2T)' }),
        sk('灰燼の踏みつけ', 'phys', 'row', 2.25, 4, { fx: 'heavy', breakVal: 2, cc: { id: 'slow', chance: 75 }, note: '前列強打＋減速75%' })
      ],
      lore: '鍛冶場の炉のそばから動こうとしない角付きの大男。甲冑の継ぎ目に挟まった灰を、毎朝竹箒で払う。'
    },
    {
      id: 'c_hibana', name: 'ヒバナ', kana: 'ひばな', elem: 'fire', race: 'beast', cls: 'assassin', realm: 'dune',
      affinity: 'arena', join: '通常 5-4 ボス撃破',
      stats: { hp: 890, atk: 228, matk: 75, def: 86, mdef: 84, spd: 136, crit: 28 },
      ability: { name: '砂狐の急襲', desc: '後列の敵へのダメージ+22%、会心時CTを1短縮。', type: 'backline_bonus', val: 0.22 },
      skills: [
        sk('火爪', 'phys', 'single', 1.18, 0, { fx: 'multi', note: '後衛を狙いやすい二連爪' }),
        sk('燻し煙爪', 'phys', 'single', 1.85, 2, { fx: 'slash', hits: 2, cc: { id: 'blind', chance: 70 }, note: '2連撃＋暗闇70%' }),
        sk('爆ぜる尾閃', 'phys', 'single', 3.05, 4, { fx: 'fire', pierce: 0.25, breakVal: 2, note: '防御25%無視の必殺爪' })
      ],
      lore: '隊商の干し肉をかすめて逃げた記録が十四件。ただし魔獣に襲われた旅人だけは黙って道案内する。'
    },
    {
      id: 'c_teto', name: 'テト', kana: 'てと', elem: 'fire', race: 'mech', cls: 'mech', realm: 'steam',
      affinity: 'raid', join: 'ショップ（金貨）',
      stats: { hp: 1120, atk: 210, matk: 110, def: 132, mdef: 102, spd: 98, crit: 16 },
      ability: { name: '過熱ボイラー', desc: '3ターン経過するたび次の攻撃ダメージ+35%。', type: 'every_3t_boost', val: 0.35 },
      skills: [
        sk('石炭弾', 'phys', 'single', 1.16, 0, { fx: 'shot', note: '熱い鉄球を撃ち出す' }),
        sk('蒸気散弾', 'phys', 'adj', 1.78, 2, { fx: 'impact', breakVal: 2, note: '対象と隣接をまとめて吹き飛ばす' }),
        sk('全圧解放砲', 'phys', 'col', 2.65, 4, { fx: 'fire', breakVal: 3, cc: { id: 'stun', chance: 65 }, note: '縦貫通砲撃＋気絶65%' })
      ],
      lore: '蒼穹港の旧式ボイラーから生まれた蒸気機兵。圧力が上がると頭の笛から間の抜けた高い音が鳴る。'
    },

    // ======================= 水 (6) =======================
    {
      id: 'c_renato', name: 'レナート', kana: 'れなーと', elem: 'water', race: 'human', cls: 'knight', realm: 'iron',
      affinity: 'story', join: '初期加入',
      stats: { hp: 1360, atk: 148, matk: 82, def: 172, mdef: 138, spd: 95, crit: 10 },
      ability: { name: '蒼砦の誓い', desc: '戦闘開始時、味方前列に物防80%の障壁を張る。', type: 'start_front_shield', val: 0.80 },
      skills: [
        sk('蒼槍突き', 'phys', 'single', 1.12, 0, { fx: 'pierce', note: '堅実な槍の一突き' }),
        sk('白鉄の庇護', 'phys', 'self', 1.30, 3, { kind: 'shield', shieldMult: 1.50, guard: true, fx: 'shield', note: '物防150%障壁＋味方を庇う(2T)' }),
        sk('波砕きの重撃', 'phys', 'row', 2.20, 4, { fx: 'water', breakVal: 2, cc: { id: 'bind', chance: 75 }, note: '横一列を制圧＋拘束75%' })
      ],
      lore: '白鉄城塞の北門を十年守り抜いた衛士長。雨の日でも錆びぬよう、毎晩盾に鯨油を薄く塗り込む。'
    },
    {
      id: 'c_suiren', name: 'スイレン', kana: 'すいれん', elem: 'water', race: 'dragon', cls: 'priest', realm: 'shrine',
      affinity: 'tower', join: 'ショップ（金貨）',
      stats: { hp: 1090, atk: 70, matk: 204, def: 108, mdef: 158, spd: 104, crit: 10 },
      ability: { name: '湧水の鱗', desc: '毎ターン終了時、HPが最も低い味方を魔攻28%回復。', type: 'turn_regen_low', val: 0.28 },
      skills: [
        sk('水玉', 'mag', 'single', 1.08, 0, { fx: 'water', note: '澄んだ雫を弾き飛ばす' }),
        sk('清めの甘露', 'mag', 'ally_all', 1.45, 3, { kind: 'heal', fx: 'heal', cleanse: true, note: '味方全体回復＋状態異常を1つ解除' }),
        sk('蓮華の大泉', 'mag', 'ally_all', 2.40, 5, { kind: 'heal', fx: 'heal', buff: { stat: 'mdef', val: 0.20, turns: 2 }, note: '全体大回復＋魔防+20%(2T)' })
      ],
      lore: '社郷の奥池に住む水竜。蓮の葉に溜まった朝露を小瓶へ集め、麓の薬屋へ黙って置いていく。'
    },
    {
      id: 'c_snori', name: 'スノリ', kana: 'すのり', elem: 'water', race: 'god', cls: 'wizard', realm: 'frost',
      affinity: 'tower', join: '通常 6-4 ボス撃破',
      stats: { hp: 940, atk: 72, matk: 234, def: 94, mdef: 142, spd: 110, crit: 18 },
      ability: { name: '冬霜の印', desc: '凍結中の敵に対する味方全体の与ダメ+18%。', type: 'team_vs_cc', cc: 'freeze', val: 0.18 },
      skills: [
        sk('氷礫', 'mag', 'single', 1.15, 0, { fx: 'water', note: '尖った氷片を放つ' }),
        sk('霜柱の列', 'mag', 'row', 1.72, 3, { fx: 'water', breakVal: 2, cc: { id: 'freeze', chance: 55 }, note: '横列に氷柱＋凍結55%' }),
        sk('白嶺の吹雪', 'mag', 'all', 2.28, 5, { fx: 'water', breakVal: 2, cc: { id: 'freeze', chance: 48 }, note: '敵全体に凍結48%' })
      ],
      lore: '霜冠嶺の石碑に名を刻まれた寡黙な冬の神。熱い麦粥を差し出すと、一口ごとに息で冷ましてから飲む。'
    },
    {
      id: 'c_urushi', name: 'ウルシ', kana: 'うるし', elem: 'water', race: 'demon', cls: 'assassin', realm: 'abyss',
      affinity: 'arena', join: '交換所（闘技の証）',
      stats: { hp: 910, atk: 222, matk: 95, def: 90, mdef: 92, spd: 138, crit: 26 },
      ability: { name: '冷気の追い刃', desc: '状態異常の敵へ攻撃時、ダメージ+28%。', type: 'vs_any_cc', val: 0.28 },
      skills: [
        sk('氷針', 'phys', 'single', 1.16, 0, { fx: 'pierce', note: '細い氷の針を投じる' }),
        sk('凍脈突き', 'phys', 'single', 1.88, 2, { fx: 'water', cc: { id: 'freeze', chance: 68 }, note: '単体凍結68%' }),
        sk('薄氷五連刃', 'phys', 'single', 2.95, 4, { fx: 'multi', hits: 3, breakVal: 3, note: '3連撃で防護値を大きく削る' })
      ],
      lore: '地下湖の氷を削って針を拵える暗殺者。手のひらが常に霜焼けのように青く、握手をひどく嫌がる。'
    },
    {
      id: 'c_mia', name: 'ミア', kana: 'みあ', elem: 'water', race: 'fairy', cls: 'archer', realm: 'grove',
      affinity: 'story', join: '通常 2-4 ボス撃破',
      stats: { hp: 880, atk: 204, matk: 112, def: 84, mdef: 108, spd: 126, crit: 22 },
      ability: { name: '朝露の追い風', desc: '速度が対象より高いとき、与ダメ+18%。', type: 'spd_adv', val: 0.18 },
      skills: [
        sk('雫矢', 'phys', 'single', 1.14, 0, { fx: 'shot', note: '水滴を纏わせた矢' }),
        sk('霧雨の斉射', 'phys', 'row', 1.68, 2, { fx: 'water', cc: { id: 'slow', chance: 62 }, note: '横列射撃＋減速62%' }),
        sk('滝落としの矢', 'phys', 'col', 2.55, 4, { fx: 'water', breakVal: 2, pierce: 0.20, note: '縦列貫通・防御20%無視' })
      ],
      lore: '常世森の沢に住む小さな弓手。雨粒が葉を叩く音を真似るのが得意で、鳥によく返事をされる。'
    },
    {
      id: 'c_colette', name: 'コレット', kana: 'これっと', elem: 'water', race: 'mech', cls: 'mech', realm: 'steam',
      affinity: 'total', join: '交換所（古鉄片）',
      stats: { hp: 1080, atk: 98, matk: 208, def: 128, mdef: 126, spd: 105, crit: 15 },
      ability: { name: '冷却循環', desc: 'スキル2・3発動時、自身以外の味方ランダム1体のCTを1短縮。', type: 'skill_cd_ally', val: 1 },
      skills: [
        sk('水圧噴射', 'mag', 'single', 1.14, 0, { fx: 'water', note: '細管から高圧水流を放つ' }),
        sk('高圧洗浄波', 'mag', 'row', 1.72, 2, { fx: 'water', debuff: { stat: 'atk', val: -0.15, turns: 2 }, note: '横列の物攻-15%(2T)' }),
        sk('蒼穹スコール', 'mag', 'all', 2.25, 4, { fx: 'water', breakVal: 2, cc: { id: 'slow', chance: 60 }, note: '敵全体へ高圧散布＋減速60%' })
      ],
      lore: '飛行船の甲板掃除用に造られた水圧機兵。整備士の工具箱を勝手に磨き上げ、よく感謝されている。'
    },

    // ======================= 風 (6) =======================
    {
      id: 'c_finn', name: 'フィン', kana: 'ふぃん', elem: 'wind', race: 'human', cls: 'archer', realm: 'grove',
      affinity: 'story', join: '初期加入',
      stats: { hp: 920, atk: 206, matk: 72, def: 90, mdef: 92, spd: 125, crit: 24 },
      ability: { name: '風見の目', desc: '通常技(S1)発動時、30%で同対象に追加射撃(70%)。', type: 's1_followup', chance: 0.30, mult: 0.70 },
      skills: [
        sk('疾風矢', 'phys', 'single', 1.16, 0, { fx: 'shot', note: '風を切る連射矢' }),
        sk('二股の矢風', 'phys', 'adj', 1.70, 2, { fx: 'wind', cc: { id: 'slow', chance: 55 }, note: '対象と隣接へ減速55%' }),
        sk('穿つ緑嵐', 'phys', 'single', 2.82, 4, { fx: 'pierce', hits: 2, pierce: 0.25, breakVal: 2, note: '防御25%無視の2連強矢' })
      ],
      lore: '常世森の縁で鹿を追っていた猟師。風向きを読む癖が抜けず、宿屋の廊下でも指を湿らせて立てる。'
    },
    {
      id: 'c_hayate', name: 'ハヤテ', kana: 'はやて', elem: 'wind', race: 'dragon', cls: 'assassin', realm: 'shrine',
      affinity: 'arena', join: '闘技場 4勝報酬',
      stats: { hp: 930, atk: 226, matk: 88, def: 92, mdef: 90, spd: 142, crit: 27 },
      ability: { name: '先陣のつむじ', desc: '1ターン目の自身の攻撃ダメージ+35%、速度+15%。', type: 'first_turn_burst', val: 0.35 },
      skills: [
        sk('鎌風', 'phys', 'single', 1.18, 0, { fx: 'wind', note: '鋭い風刃を飛ばす' }),
        sk('喉切りつむじ', 'phys', 'single', 1.86, 2, { fx: 'multi', cc: { id: 'silence', chance: 75 }, note: '詠唱を断つ沈黙75%' }),
        sk('双竜烈風閃', 'phys', 'row', 2.48, 4, { fx: 'wind', hits: 2, breakVal: 2, note: '横一列を切り裂く2連閃' })
      ],
      lore: '社の大杉のてっぺんに腰掛ける風竜。郵便運びの飛脚より速く山を越え、団子二本で手紙を届ける。'
    },
    {
      id: 'c_maeve', name: 'メーヴ', kana: 'めーゔ', elem: 'wind', race: 'fairy', cls: 'wizard', realm: 'grove',
      affinity: 'total', join: '通常 4-4 ボス撃破',
      stats: { hp: 870, atk: 68, matk: 230, def: 84, mdef: 132, spd: 118, crit: 20 },
      ability: { name: '花粉の揺らぎ', desc: '範囲・全体スキル使用時、与ダメ+16%。', type: 'aoe_boost', val: 0.16 },
      skills: [
        sk('青葉刃', 'mag', 'single', 1.14, 0, { fx: 'wind', note: '硬い若葉を旋回させる' }),
        sk('花嵐の渦', 'mag', 'cross', 1.74, 3, { fx: 'wind', cc: { id: 'silence', chance: 55 }, note: '十字範囲に沈黙55%' }),
        sk('常世の大旋風', 'mag', 'all', 2.32, 5, { fx: 'wind', breakVal: 2, debuff: { stat: 'spd', val: -0.15, turns: 2 }, note: '敵全体強撃＋速度-15%(2T)' })
      ],
      lore: '古い切り株の上でお茶会を開く妖精。気に入らない客の紅茶には、黙ってタンポポの苦い根を沈める。'
    },
    {
      id: 'c_shion', name: 'シオン', kana: 'しおん', elem: 'wind', race: 'fairy', cls: 'priest', realm: 'grove',
      affinity: 'total', join: '交換所（尖塔晶）',
      stats: { hp: 960, atk: 65, matk: 194, def: 90, mdef: 140, spd: 124, crit: 12 },
      ability: { name: '翠風の足どり', desc: '戦闘中、味方全体の速度+8%。', type: 'team_spd', val: 0.08 },
      skills: [
        sk('風鈴の音', 'mag', 'single', 1.08, 0, { fx: 'wind', note: '澄んだ音圧で打つ' }),
        sk('そよ風の癒し', 'mag', 'ally_all', 1.38, 2, { kind: 'heal', fx: 'heal', buff: { stat: 'spd', val: 0.15, turns: 2 }, note: '全体回復＋速度+15%(2T)' }),
        sk('新緑の賛歌', 'mag', 'ally_all', 2.18, 4, { kind: 'heal', fx: 'heal', cleanse: true, buff: { stat: 'atk', val: 0.15, turns: 2 }, note: '全体回復＋異常解除＋物攻+15%' })
      ],
      lore: '枝先に吊るした硝子の風鈴を磨き続ける癒し手。風が止んだ日でも、袖が揺れると小さく鈴が鳴る。'
    },
    {
      id: 'c_zaid', name: 'ザイド', kana: 'ざいど', elem: 'wind', race: 'beast', cls: 'warrior', realm: 'dune',
      affinity: 'raid', join: 'ショップ（金貨）',
      stats: { hp: 1180, atk: 214, matk: 68, def: 124, mdef: 88, spd: 115, crit: 19 },
      ability: { name: '砂嵐の闘気', desc: '自身のHPが減るほど攻撃上昇（最大+32%）。', type: 'low_hp_atk', val: 0.32 },
      skills: [
        sk('砂斧薙ぎ', 'phys', 'single', 1.16, 0, { fx: 'slash', note: '重心を乗せた横薙ぎ' }),
        sk('旋風の大斧', 'phys', 'adj', 1.82, 2, { fx: 'heavy', breakVal: 2, note: '対象と隣接を力強く断つ' }),
        sk('豪狼の断ち割り', 'phys', 'single', 2.92, 4, { fx: 'heavy', breakVal: 3, cc: { id: 'stun', chance: 72 }, note: '単体大打撃＋気絶72%' })
      ],
      lore: '隊商の用心棒を二十年務める灰毛の狼人。大斧の柄には、これまで飲み干したヤギ乳の宿場印が並ぶ。'
    },
    {
      id: 'c_brik', name: 'ブリキ', kana: 'ぶりき', elem: 'wind', race: 'mech', cls: 'knight', realm: 'steam',
      affinity: 'story', join: '通常 3-4 ボス撃破',
      stats: { hp: 1390, atk: 140, matk: 85, def: 184, mdef: 130, spd: 92, crit: 10 },
      ability: { name: '風車発電盾', desc: '被弾を2回受けるたび、自身のHP8%を自動修復。', type: 'hit_self_heal', val: 0.08 },
      skills: [
        sk('鋲盾押し', 'phys', 'single', 1.10, 0, { fx: 'impact', note: '丸盾で押し返す' }),
        sk('旋風防壁', 'phys', 'self', 1.25, 3, { kind: 'shield', shieldMult: 1.65, guard: true, fx: 'shield', note: '物防165%障壁＋味方を庇う(2T)' }),
        sk('大風車プレス', 'phys', 'row', 2.15, 4, { fx: 'wind', breakVal: 2, debuff: { stat: 'atk', val: -0.18, turns: 2 }, note: '横列圧迫＋物攻-18%(2T)' })
      ],
      lore: '港の風車小屋の廃材で組まれた番人機兵。潮風で軋む左膝に油を差すと、律儀に一礼してくれる。'
    },

    // ======================= 光 (6) =======================
    {
      id: 'c_hilda', name: 'ヒルダ', kana: 'ひるだ', elem: 'light', race: 'human', cls: 'priest', realm: 'iron',
      affinity: 'story', join: '初期加入',
      stats: { hp: 1020, atk: 68, matk: 198, def: 102, mdef: 150, spd: 109, crit: 11 },
      ability: { name: '白灯の看護', desc: 'HP50%未満の味方への回復量+30%。', type: 'low_heal_boost', val: 0.30 },
      skills: [
        sk('白光矢', 'mag', 'single', 1.08, 0, { fx: 'light', note: '淡い光の矢で牽制' }),
        sk('祈りの手当て', 'mag', 'ally_low', 1.85, 2, { kind: 'heal', fx: 'heal', cleanse: true, note: '単体大回復＋状態異常解除' }),
        sk('白鉄の聖幕', 'mag', 'ally_all', 2.05, 4, { kind: 'heal', fx: 'heal', shieldMult: 0.70, note: '全体回復＋魔攻70%障壁' })
      ],
      lore: '城塞の救護院を一人で切り盛りする修道女。包帯の巻き方は見事だが、自分の昼食だけはよく忘れる。'
    },
    {
      id: 'c_sigur', name: 'シグル', kana: 'しぐる', elem: 'light', race: 'dragon', cls: 'knight', realm: 'frost',
      affinity: 'raid', join: 'レイド「紅竜」初級撃破',
      stats: { hp: 1460, atk: 156, matk: 95, def: 176, mdef: 152, spd: 96, crit: 12 },
      ability: { name: '白鱗の威光', desc: '味方全体の受けるダメージを8%軽減。', type: 'team_dr', val: 0.08 },
      skills: [
        sk('光鱗撃', 'phys', 'single', 1.12, 0, { fx: 'light', note: '硬質な白盾で打つ' }),
        sk('白竜の陣盾', 'phys', 'ally_all', 1.30, 3, { kind: 'shield', shieldMult: 1.30, guard: true, fx: 'shield', note: '全体へ物防130%障壁＋庇う(2T)' }),
        sk('天雷の盾砕き', 'phys', 'single', 2.55, 4, { fx: 'light', breakVal: 3, cc: { id: 'stun', chance: 78 }, note: '防護値3削り＋気絶78%' })
      ],
      lore: '吹雪で遭難した登山者を背に載せて下ろす白鱗の竜騎士。首元の毛皮にはいつも溶け残りの雪がつく。'
    },
    {
      id: 'c_inga', name: 'インガ', kana: 'いんが', elem: 'light', race: 'god', cls: 'warrior', realm: 'frost',
      affinity: 'total', join: '総力戦 累計スコア報酬',
      stats: { hp: 1160, atk: 222, matk: 105, def: 126, mdef: 118, spd: 114, crit: 22 },
      ability: { name: '日輪の戦旗', desc: 'ブレイク中の敵へ与えるダメージ+30%。', type: 'break_bonus', val: 0.30 },
      skills: [
        sk('白槍連突き', 'phys', 'single', 1.16, 0, { fx: 'pierce', note: '真っ直ぐな槍撃' }),
        sk('閃光のなぎ払い', 'phys', 'row', 1.80, 2, { fx: 'light', cc: { id: 'blind', chance: 62 }, note: '横一列を眩ませ暗闇62%' }),
        sk('日輪天衝', 'phys', 'all', 2.40, 4, { fx: 'light', breakVal: 3, note: '敵全体へ降り注ぐ光の槍雨' })
      ],
      lore: '極夜が明ける朝だけ嶺の頂に立つ戦神。磨かれた槍穂は手鏡代わりになり、本人はそれを少し気に入っている。'
    },
    {
      id: 'c_lian', name: 'リアン', kana: 'りあん', elem: 'light', race: 'fairy', cls: 'archer', realm: 'sanctum',
      affinity: 'tower', join: 'ショップ（金貨）',
      stats: { hp: 890, atk: 92, matk: 214, def: 86, mdef: 122, spd: 128, crit: 23 },
      ability: { name: '星光の矢筒', desc: '会心発生時、対象の防護値を追加で1削る。', type: 'crit_break', val: 1 },
      skills: [
        sk('光粒矢', 'mag', 'single', 1.15, 0, { fx: 'light', note: '魔力の光を射る' }),
        sk('眩星二連', 'mag', 'single', 1.82, 2, { fx: 'light', hits: 2, cc: { id: 'blind', chance: 68 }, note: '2連魔矢＋暗闇68%' }),
        sk('星降り斉射', 'mag', 'all', 2.24, 4, { fx: 'light', breakVal: 2, note: '聖堂の天井光のように降り注ぐ' })
      ],
      lore: '円環聖堂のステンドグラスの影で羽を休める妖精。色硝子を通った光を集めて矢じりに固める。'
    },
    {
      id: 'c_nadia', name: 'ナディア', kana: 'なでぃあ', elem: 'light', race: 'beast', cls: 'wizard', realm: 'dune',
      affinity: 'story', join: 'ショップ（金貨）',
      stats: { hp: 920, atk: 74, matk: 224, def: 90, mdef: 130, spd: 114, crit: 19 },
      ability: { name: '陽鏡の反射', desc: 'バトル開始から2ターン、自身の魔攻+22%。', type: 'early_matk', val: 0.22 },
      skills: [
        sk('日差し返し', 'mag', 'single', 1.15, 0, { fx: 'light', note: '銅鏡で光を跳ね返す' }),
        sk('砂塵の黙示', 'mag', 'cross', 1.76, 3, { fx: 'light', cc: { id: 'silence', chance: 58 }, note: '十字範囲に沈黙58%' }),
        sk('真昼の大鏡', 'mag', 'all', 2.28, 4, { fx: 'light', breakVal: 2, note: '影を残さぬ真昼の光柱' })
      ],
      lore: '星詠都の天文台で銅鏡を磨く猫人。曇りの日は仕事が休みになるため、屋上で糸巻きを転がしている。'
    },
    {
      id: 'c_victor', name: 'ビクター', kana: 'びくたー', elem: 'light', race: 'mech', cls: 'mech', realm: 'steam',
      affinity: 'total', join: '総力戦 初回スコア報酬',
      stats: { hp: 1100, atk: 105, matk: 216, def: 136, mdef: 128, spd: 104, crit: 18 },
      ability: { name: '精密照準網', desc: '味方全体の会心率+8%。', type: 'team_crit', val: 8 },
      skills: [
        sk('信号光弾', 'mag', 'single', 1.14, 0, { fx: 'light', note: '照準灯の光束を撃つ' }),
        sk('電磁捕縛網', 'mag', 'row', 1.72, 3, { fx: 'cc', breakVal: 2, cc: { id: 'bind', chance: 68 }, note: '横列を拘束68%' }),
        sk('灯台収束砲', 'mag', 'all', 2.34, 5, { fx: 'light', breakVal: 3, debuff: { stat: 'def', val: -0.18, turns: 2 }, note: '全体照射＋物防-18%(2T)' })
      ],
      lore: '霧の深い蒼穹港で灯台守を務めた真鍮機兵。一秒の狂いもなく鐘を鳴らし、船乗りたちの時計代わりだった。'
    },

    // ======================= 闇 (6) =======================
    {
      id: 'c_souji', name: 'ソウジ', kana: 'そうじ', elem: 'dark', race: 'human', cls: 'assassin', realm: 'shrine',
      affinity: 'arena', join: 'ショップ（金貨）',
      stats: { hp: 900, atk: 224, matk: 82, def: 88, mdef: 90, spd: 139, crit: 29 },
      ability: { name: '抜き打ちの極み', desc: '会心ダメージ倍率に+25%加算。', type: 'crit_dmg', val: 0.25 },
      skills: [
        sk('影抜き', 'phys', 'single', 1.18, 0, { fx: 'slash', note: '気配を絶った抜刀' }),
        sk('無音の切先', 'phys', 'single', 1.90, 2, { fx: 'dark', cc: { id: 'silence', chance: 76 }, note: '単体強斬＋沈黙76%' }),
        sk('宵闇・居合三連', 'phys', 'single', 3.08, 4, { fx: 'multi', hits: 3, pierce: 0.22, breakVal: 2, note: '3連居合・防御22%無視' })
      ],
      lore: '夜回りの提灯を持たずに歩く浪人。縁側で渋茶をすする音だけは大きく、近所の犬によく懐かれる。'
    },
    {
      id: 'c_mold', name: 'モルド', kana: 'もるど', elem: 'dark', race: 'dragon', cls: 'warrior', realm: 'abyss',
      affinity: 'raid', join: '通常 7-4 ボス撃破',
      stats: { hp: 1210, atk: 220, matk: 78, def: 130, mdef: 98, spd: 106, crit: 20 },
      ability: { name: '黒牙の吸収', desc: '与えたダメージの12%だけ自身のHPを回復。', type: 'lifesteal', val: 0.12 },
      skills: [
        sk('黒剣斬', 'phys', 'single', 1.18, 0, { fx: 'heavy', note: '重い黒曜の大剣' }),
        sk('鎖牙払い', 'phys', 'adj', 1.84, 2, { fx: 'dark', cc: { id: 'bind', chance: 65 }, note: '隣接範囲＋拘束65%' }),
        sk('深淵の竜顎', 'phys', 'single', 2.96, 4, { fx: 'dark', breakVal: 3, debuff: { stat: 'def', val: -0.22, turns: 2 }, note: '物防-22%(2T)＋防護値3削り' })
      ],
      lore: '黒曜石の柱を爪研ぎ代わりにしている寡黙な黒竜。欠けた石片を拾って綺麗なものだけ懐にしまう。'
    },
    {
      id: 'c_yuno', name: 'ユノ', kana: 'ゆの', elem: 'dark', race: 'god', cls: 'wizard', realm: 'sanctum',
      affinity: 'tower', join: '塔 25階クリア報酬',
      stats: { hp: 950, atk: 70, matk: 242, def: 94, mdef: 144, spd: 113, crit: 21 },
      ability: { name: '宵星の秤', desc: '敵が弱体状態1種につき、その敵への与ダメ+14%。', type: 'per_debuff_dmg', val: 0.14 },
      skills: [
        sk('宵の滴', 'mag', 'single', 1.16, 0, { fx: 'dark', note: '静かな夜色の魔弾' }),
        sk('欠け月の帳', 'mag', 'row', 1.78, 3, { fx: 'dark', debuff: { stat: 'mdef', val: -0.22, turns: 2 }, cc: { id: 'blind', chance: 55 }, note: '横列魔防-22%＋暗闇55%' }),
        sk('星蝕の鐘', 'mag', 'all', 2.42, 5, { fx: 'dark', breakVal: 2, cc: { id: 'silence', chance: 50 }, note: '敵全体強撃＋沈黙50%' })
      ],
      lore: '日暮れから夜明けまでの帳簿を預かる神。インク壺を傾けるたび、袖口に小さな銀の染みが一つ増える。'
    },
    {
      id: 'c_berga', name: 'ベルガ', kana: 'べるが', elem: 'dark', race: 'demon', cls: 'warrior', realm: 'abyss',
      affinity: 'arena', join: '闘技場 9勝報酬',
      stats: { hp: 1240, atk: 218, matk: 65, def: 134, mdef: 92, spd: 102, crit: 18 },
      ability: { name: '砕鉄の気迫', desc: '単体スキルで気絶を付与した際、自身の物攻+18%(2T)。', type: 'on_cc_atk', val: 0.18 },
      skills: [
        sk('鉄槌振り', 'phys', 'single', 1.18, 0, { fx: 'impact', note: '無骨な鉄塊を叩きつける' }),
        sk('地割れの一打', 'phys', 'row', 1.80, 2, { fx: 'impact', breakVal: 2, note: '前列の足元を砕く' }),
        sk('顎砕きの大槌', 'phys', 'single', 2.98, 4, { fx: 'heavy', breakVal: 3, cc: { id: 'stun', chance: 82 }, note: '高確率気絶82%＋防護値3削り' })
      ],
      lore: '深淵廊の落盤を素手と鉄槌で片付けた力持ち。大声で笑うたび、天井の鍾乳石から水滴が落ちてくる。'
    },
    {
      id: 'c_kushina', name: 'クシナ', kana: 'くしな', elem: 'dark', race: 'demon', cls: 'archer', realm: 'abyss',
      affinity: 'raid', join: '交換所（討伐印）',
      stats: { hp: 910, atk: 88, matk: 218, def: 88, mdef: 112, spd: 122, crit: 23 },
      ability: { name: '棘矢の執着', desc: '同じ敵を連続で攻撃するたび与ダメ+12%（最大3回）。', type: 'same_target_stack', val: 0.12 },
      skills: [
        sk('棘弩', 'mag', 'single', 1.16, 0, { fx: 'pierce', note: '黒茨の魔矢を射る' }),
        sk('縛り茨の矢', 'mag', 'col', 1.78, 2, { fx: 'dark', cc: { id: 'bind', chance: 70 }, note: '縦列を拘束70%' }),
        sk('黒薔薇の斉射', 'mag', 'single', 2.95, 4, { fx: 'dark', hits: 3, breakVal: 3, pierce: 0.20, note: '単体集中3連弩・防御20%無視' })
      ],
      lore: '光のない廊下で黒茨を育てる弩手。弦の張り具合を指で弾く音だけで、その日の湿度を言い当てる。'
    },
    {
      id: 'c_ramira', name: 'ラミラ', kana: 'らみら', elem: 'dark', race: 'beast', cls: 'priest', realm: 'dune',
      affinity: 'arena', join: '交換所（闘技の証）',
      stats: { hp: 1030, atk: 74, matk: 202, def: 98, mdef: 146, spd: 116, crit: 13 },
      ability: { name: '夜香の薫り', desc: 'スキル発動時、最も攻撃が高い味方の物攻・魔攻+10%(2T)。', type: 'buff_top_dps', val: 0.10 },
      skills: [
        sk('香炉振り', 'mag', 'single', 1.10, 0, { fx: 'dark', note: '熱い灰と煙を浴びせる' }),
        sk('月影の鎮め', 'mag', 'ally_low', 1.78, 2, { kind: 'heal', fx: 'heal', buff: { stat: 'atk', val: 0.18, turns: 2 }, note: '単体回復＋物攻+18%(2T)' }),
        sk('星夜の薫香', 'mag', 'ally_all', 2.08, 4, { kind: 'heal', fx: 'heal', cleanse: true, buff: { stat: 'matk', val: 0.18, turns: 2 }, note: '全体回復＋解除＋魔攻+18%' })
      ],
      lore: '砂漠の夜営地で薬草を焚くジャッカルの癒し手。乾いた乳香の匂いがすると、兵たちはようやく兜を外す。'
    },

    // ======================= 無 (5) =======================
    {
      id: 'c_baldo', name: 'バルド', kana: 'ばるど', elem: 'null', race: 'beast', cls: 'knight', realm: 'iron',
      affinity: 'tower', join: '通常 1-4 ボス撃破',
      stats: { hp: 1450, atk: 158, matk: 62, def: 180, mdef: 128, spd: 94, crit: 12 },
      ability: { name: '老獅子の意地', desc: 'HP50%以下で受けるダメージ-20%、反撃率+45%。', type: 'counter_low', chance: 0.45, mult: 0.90 },
      skills: [
        sk('獅子盾打ち', 'phys', 'single', 1.12, 0, { fx: 'impact', note: '厚い盾縁で叩く' }),
        sk('不動の城壁', 'phys', 'self', 1.30, 3, { kind: 'shield', shieldMult: 1.65, guard: true, fx: 'shield', note: '物防165%障壁＋味方を庇う(2T)' }),
        sk('百獣の咆哮撃', 'phys', 'row', 2.28, 4, { fx: 'null', breakVal: 2, debuff: { stat: 'atk', val: -0.20, turns: 2 }, note: '横列強打＋物攻-20%(2T)' })
      ],
      lore: '鬣に白い筋が混じる退役騎士。酒場ではいつも無口だが、新兵の剣の握りだけは黙って直してやる。'
    },
    {
      id: 'c_noa', name: 'ノア', kana: 'のあ', elem: 'null', race: 'mech', cls: 'mech', realm: 'steam',
      affinity: 'story', join: '初期加入',
      stats: { hp: 1090, atk: 196, matk: 96, def: 128, mdef: 112, spd: 111, crit: 17 },
      ability: { name: '応急整備', desc: '3ターンごとに自身と隣接味方に物防45%の障壁を付与。', type: 'every_3t_shield', val: 0.45 },
      skills: [
        sk('鋲撃ち', 'phys', 'single', 1.14, 0, { fx: 'shot', note: '鉄鋲を連射する' }),
        sk('足止めワイヤー', 'phys', 'adj', 1.68, 2, { fx: 'null', cc: { id: 'bind', chance: 65 }, note: '隣接範囲を拘束65%' }),
        sk('鉄槌リベット砲', 'phys', 'row', 2.42, 4, { fx: 'impact', breakVal: 3, debuff: { stat: 'def', val: -0.18, turns: 2 }, note: '横列物防-18%＋防護値3削り' })
      ],
      lore: '蒼穹港の造船所で生まれた整備機兵。余った銅鋲をポケットに集め、壊れた柵を見つけると勝手に直す。'
    },
    {
      id: 'c_olga', name: 'オルガ', kana: 'おるが', elem: 'null', race: 'demon', cls: 'mech', realm: 'steam',
      affinity: 'raid', join: 'レイド「巨機神」初級撃破',
      stats: { hp: 1140, atk: 214, matk: 90, def: 132, mdef: 104, spd: 106, crit: 19 },
      ability: { name: '廃鉄再利用', desc: '敵の防護値を削るたび自身の物攻+8%（最大4回）。', type: 'on_break_hit_atk', val: 0.08 },
      skills: [
        sk('レンチ投げ', 'phys', 'single', 1.16, 0, { fx: 'impact', note: '重い鉄工具をぶつける' }),
        sk('歯車ばら撒き', 'phys', 'row', 1.76, 2, { fx: 'null', breakVal: 2, cc: { id: 'slow', chance: 68 }, note: '横列へ減速68%' }),
        sk('解体スクラップ砲', 'phys', 'all', 2.38, 4, { fx: 'heavy', breakVal: 3, pierce: 0.18, note: '全体防御18%無視＋防護値3削り' })
      ],
      lore: '港のスクラップ置き場を住処にする角付きの技師。油で真っ黒な指のまま、リンゴの皮を綺麗に剥く。'
    },
    {
      id: 'c_haku', name: 'ハク', kana: 'はく', elem: 'null', race: 'fairy', cls: 'archer', realm: 'sanctum',
      affinity: 'total', join: 'ショップ（金貨）',
      stats: { hp: 910, atk: 218, matk: 85, def: 88, mdef: 114, spd: 131, crit: 25 },
      ability: { name: '無色の風羽', desc: '全攻撃が対象の防御を15%無視する。', type: 'innate_pierce', val: 0.15 },
      skills: [
        sk('白羽矢', 'phys', 'single', 1.16, 0, { fx: 'pierce', note: '音もなく飛ぶ白い矢' }),
        sk('三連白羽', 'phys', 'col', 1.76, 2, { fx: 'shot', hits: 2, breakVal: 2, note: '縦列貫通2連射' }),
        sk('境目の矢雨', 'phys', 'all', 2.30, 4, { fx: 'null', breakVal: 2, pierce: 0.25, note: '敵全体へ防御25%無視の矢雨' })
      ],
      lore: '聖堂の鳩小屋に紛れて暮らす白い妖精。抜け落ちた羽根を矢羽に仕立て、一年に一度だけ弓弦を張り替える。'
    },
    {
      id: 'c_ast', name: 'アスト', kana: 'あすと', elem: 'null', race: 'god', cls: 'assassin', realm: 'sanctum',
      affinity: 'tower', join: '通常 8-4 ボス撃破',
      stats: { hp: 980, atk: 232, matk: 120, def: 100, mdef: 114, spd: 140, crit: 28 },
      ability: { name: '境界の一歩', desc: '回避率+15%。回避成功時、自身のCTを1短縮。', type: 'evade_cd', val: 15 },
      skills: [
        sk('界刃', 'phys', 'single', 1.20, 0, { fx: 'slash', note: '隙を突く澄んだ二刃' }),
        sk('銀霜の交差', 'phys', 'adj', 1.92, 2, { fx: 'multi', cc: { id: 'freeze', chance: 62 }, note: '隣接範囲＋凍結62%' }),
        sk('円環・断界閃', 'phys', 'single', 3.15, 4, { fx: 'null', hits: 3, pierce: 0.30, breakVal: 3, note: '防御30%無視の3連奥義' })
      ],
      lore: '八つの界の継ぎ目を見回る白髪の監視者。どの世界の硬貨でも正確に釣銭を数えられるのが密かな自慢。'
    }
  ];

  // 厳格ルールに従って初期ソート済み配列を保証（属性→種族→クラス→五十音）
  LIST.sort(window.IC.Const.compareUnits);
  const MAP = new Map();
  for (let i = 0; i < LIST.length; i++) MAP.set(LIST[i].id, LIST[i]);

  return Object.freeze({ LIST, MAP, get: (id) => MAP.get(id) || null });
})();
