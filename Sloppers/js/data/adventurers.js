'use strict';

import { deepFreeze } from '../security.js';

/* =========================================================
   24 Handcrafted Mixed-Worldview Adventurers
   - 4 Starters (Squad 1 ready from minute 0)
   - 20 Unlockable via dungeon clears + one-time hire gold
   - Each has: 1 Unique Active Skill + 1 Unique Passive
   - Base (Lv.1) & Cap (Lv.100 before awaken/equip/books) stats
   ========================================================= */
export const ADVENTURERS = deepFreeze([
  {
    id: 'berta',
    name: '鉄殻のベルタ',
    title: '溶接重装の城壁衛兵',
    element: 'fire',
    starter: true,
    unlockDungeon: null,
    hireCost: 0,
    base: { hp: 390, sp: 58, atk: 68, def: 82, int: 24, res: 54, spd: 44, crt: 8 },
    max:  { hp: 5600, sp: 680, atk: 2450, def: 3550, int: 620, res: 2150, spd: 1350, crt: 22 },
    uniqueSkill: {
      id: 'uq_berta', name: '焼鉄パイル突き', kind: 'phys', scope: 'single', element: 'fire',
      mult: 195, sp: 16, buff: { stat: 'def', pct: 25, turns: 3 }, tauntTurns: 2,
      desc: '炎属性。単体へ熱鉄の杭を打ち込み、自身3ターンDEF+25%＆挑発。'
    },
    uniquePassive: {
      name: '前衛の溶接装甲',
      effect: { frontlineReducePct: 18, defPct: 10 },
      desc: '1枠配置時の被ダメージ-18%・常時DEF+10%。覚醒で軽減率強化。'
    },
    flavor: '中世城砦の門番だったが、異界から拾った工事用鉄板を溶接しまくった結果、戦車並みの鎧になった。'
  },
  {
    id: 'tatsumi',
    name: '修理屋タツミ',
    title: '廃線駅の配電技師',
    element: 'wind',
    starter: true,
    unlockDungeon: null,
    hireCost: 0,
    base: { hp: 295, sp: 74, atk: 76, def: 48, int: 46, res: 46, spd: 86, crt: 16 },
    max:  { hp: 4100, sp: 940, atk: 2950, def: 1850, int: 1350, res: 1750, spd: 3450, crt: 38 },
    uniqueSkill: {
      id: 'uq_tatsumi', name: '配電ショート', kind: 'phys', scope: 'area2', element: 'wind',
      mult: 145, sp: 18, debuff: { stat: 'def', pct: -20, turns: 3 }, ailment: 'shock', ailmentChance: 0.35,
      desc: '風属性。2体攻撃＋3ターンDEF-20%・35%で感電。'
    },
    uniquePassive: {
      name: '工具箱の勘',
      effect: { spdPct: 12, crtFlat: 8 },
      desc: 'SPD+12%・CRT+8%。配線図さえ見れば魔導炉でも直せると思っている。'
    },
    flavor: '閉鎖された環状線駅の配電室に居座る整備屋。作業服のポケットはいつも銅線の切れ端で重い。'
  },
  {
    id: 'michiru',
    name: '三号機ミチル',
    title: '旧式看護アンドロイド',
    element: 'water',
    starter: true,
    unlockDungeon: null,
    hireCost: 0,
    base: { hp: 310, sp: 96, atk: 34, def: 58, int: 74, res: 76, spd: 62, crt: 6 },
    max:  { hp: 4450, sp: 1420, atk: 880, def: 2250, int: 2850, res: 3050, spd: 2150, crt: 16 },
    uniqueSkill: {
      id: 'uq_michiru', name: '冷却液散布', kind: 'heal', scope: 'all', element: 'water',
      mult: 125, sp: 24, cleanse: true,
      desc: '味方全体のHPをINT基準で回復し、状態異常を解除。'
    },
    uniquePassive: {
      name: '予備バッテリー循環',
      effect: { spRegenFlat: 8, healPct: 15 },
      desc: '毎ターンSP+8自然回復・回復スキル効果+15%。'
    },
    flavor: '湿原の廃病院倉庫から再起動された看護機体。切り傷も魔導砲の火傷も同じ手順書で丁寧に消毒する。'
  },
  {
    id: 'otto',
    name: '古書店オットー',
    title: '延滞本取り立て司書',
    element: 'light',
    starter: true,
    unlockDungeon: null,
    hireCost: 0,
    base: { hp: 245, sp: 108, atk: 28, def: 38, int: 92, res: 82, spd: 58, crt: 12 },
    max:  { hp: 3350, sp: 1680, atk: 740, def: 1380, int: 3650, res: 3150, spd: 2050, crt: 28 },
    uniqueSkill: {
      id: 'uq_otto', name: '白紙目録・照射', kind: 'mag', scope: 'single', element: 'light',
      mult: 220, sp: 20, debuff: { stat: 'res', pct: -18, turns: 3 },
      desc: '光属性。単体へ収束魔光＋3ターンRES-18%。'
    },
    uniquePassive: {
      name: '延滞督促の執念',
      effect: { intPct: 14, elLightPct: 15 },
      desc: 'INT+14%・光属性ダメージ+15%。貸出期限切れの客は軌道上でも追い詰める。'
    },
    flavor: '古書店の奥で帳簿をつける初老の店主。本を濡らした客には容赦なく閃光を浴びせる。'
  },
  {
    id: 'nao',
    name: '銃鍛冶のナオ',
    title: '和紙呪符ガンナー',
    element: 'fire',
    starter: false,
    unlockDungeon: 'd01',
    hireCost: 1200,
    base: { hp: 270, sp: 76, atk: 88, def: 44, int: 48, res: 44, spd: 76, crt: 22 },
    max:  { hp: 3750, sp: 980, atk: 3450, def: 1550, int: 1420, res: 1580, spd: 2950, crt: 46 },
    uniqueSkill: {
      id: 'uq_nao', name: '六連朱印リボルバー', kind: 'phys', scope: 'single', element: 'fire',
      mult: 210, sp: 18, critBonus: 22, ailment: 'burn', ailmentChance: 0.3,
      desc: '炎属性。会心率+22%の単体連射＋30%で火傷。'
    },
    uniquePassive: {
      name: '真鍮薬莢の癖',
      effect: { crtFlat: 12, crtdFlat: 35 },
      desc: 'CRT+12%・CRT.D+35%。撃つたびに焦げた和紙の匂いが辺りに漂う。'
    },
    flavor: '回転拳銃の弾倉に一枚ずつ火除け札を巻き込む変人職人。市販の弾薬は信用していない。'
  },
  {
    id: 'gorou',
    name: '解体工ゴロウ',
    title: '鉄筋重機の破壊屋',
    element: 'none',
    starter: false,
    unlockDungeon: 'd01',
    hireCost: 1500,
    base: { hp: 365, sp: 54, atk: 94, def: 66, int: 18, res: 36, spd: 46, crt: 14 },
    max:  { hp: 5250, sp: 640, atk: 3750, def: 2650, int: 480, res: 1280, spd: 1480, crt: 30 },
    uniqueSkill: {
      id: 'uq_gorou', name: '油圧ジャッキ粉砕', kind: 'phys', scope: 'area2', element: 'none',
      mult: 165, sp: 19, debuff: { stat: 'def', pct: -22, turns: 3 },
      desc: '無属性。2体へ強烈な一撃＋3ターンDEF-22%。'
    },
    uniquePassive: {
      name: '鉄骨割り',
      effect: { physDmgPct: 16, bossDmgPct: 14 },
      desc: '物理ダメージ+16%・ボス与ダメージ+14%。硬い壁ほど笑って殴る。'
    },
    flavor: 'ビルの解体現場からそのまま異界派遣へ転職した男。弁当箱のサイズが異常に大きい。'
  },
  {
    id: 'tsubaki',
    name: '巫女崩れツバキ',
    title: '裏路地の出張拝み屋',
    element: 'light',
    starter: false,
    unlockDungeon: 'd02',
    hireCost: 2600,
    base: { hp: 280, sp: 102, atk: 42, def: 48, int: 82, res: 86, spd: 68, crt: 10 },
    max:  { hp: 3950, sp: 1540, atk: 1250, def: 1850, int: 3150, res: 3450, spd: 2450, crt: 22 },
    uniqueSkill: {
      id: 'uq_tsubaki', name: '祝詞・厄払い', kind: 'heal', scope: 'area2', element: 'light',
      mult: 155, sp: 20, cleanse: true, buff: { stat: 'res', pct: 20, turns: 3 },
      desc: '味方2体のHP大回復＋状態異常解除＋RES+20%。'
    },
    uniquePassive: {
      name: '塩袋のお守り',
      effect: { ailResistPct: 35, hpRegenPct: 5 },
      desc: '状態異常耐性+35%・毎ターン最大HPの5%を自然回復。'
    },
    flavor: '神社を飛び出して雑居ビルの2階で開業した祈祷師。除霊より電子機器の厄払い依頼が多い。'
  },
  {
    id: 'ines',
    name: '演算師イネス',
    title: '旧軌道回線ハッカー',
    element: 'dark',
    starter: false,
    unlockDungeon: 'd03',
    hireCost: 4200,
    base: { hp: 240, sp: 112, atk: 24, def: 36, int: 96, res: 78, spd: 78, crt: 14 },
    max:  { hp: 3250, sp: 1780, atk: 650, def: 1280, int: 3850, res: 2950, spd: 3050, crt: 32 },
    uniqueSkill: {
      id: 'uq_ines', name: '過負荷パケット嵐', kind: 'mag', scope: 'all', element: 'dark',
      mult: 132, sp: 26, ailment: 'shock', ailmentChance: 0.35,
      desc: '闇属性。敵全体へ魔法ダメージ＋35%で感電。'
    },
    uniquePassive: {
      name: '並列キャッシュ',
      effect: { spCostPct: -15, magDmgPct: 14 },
      desc: '消費SP-15%・魔法ダメージ+14%。古い端末を片手で叩きながら歩く。'
    },
    flavor: '通信衛星の死角から闇市場へ接続していた技術屋。コーヒーは必ず冷めてから飲む。'
  },
  {
    id: 'genzou',
    name: '火夫のゲンゾウ',
    title: '高炉ボイラー番長',
    element: 'fire',
    starter: false,
    unlockDungeon: 'd04',
    hireCost: 6500,
    base: { hp: 350, sp: 66, atk: 98, def: 62, int: 32, res: 42, spd: 54, crt: 16 },
    max:  { hp: 4950, sp: 820, atk: 3980, def: 2450, int: 850, res: 1520, spd: 1850, crt: 34 },
    uniqueSkill: {
      id: 'uq_genzou', name: '炉心直火打ち', kind: 'phys', scope: 'single', element: 'fire',
      mult: 240, sp: 22, ailment: 'burn', ailmentChance: 0.45,
      desc: '炎属性。単体へ高火力の直撃＋45%で火傷。'
    },
    uniquePassive: {
      name: '石炭くべの底力',
      effect: { elFirePct: 22, atkPct: 12 },
      desc: '炎属性ダメージ+22%・ATK+12%。熱い場所ほど機嫌がいい。'
    },
    flavor: '蒸気機関の火室を三十年見守り続けた職人。素手で焼けた鉄蓋の調子を測る癖が抜けない。'
  },
  {
    id: 'haruka',
    name: '配送員ハルカ',
    title: '境界特急バイク便',
    element: 'wind',
    starter: false,
    unlockDungeon: 'd04',
    hireCost: 7200,
    base: { hp: 265, sp: 80, atk: 84, def: 42, int: 38, res: 46, spd: 102, crt: 20 },
    max:  { hp: 3650, sp: 1040, atk: 3250, def: 1520, int: 1120, res: 1680, spd: 4100, crt: 42 },
    uniqueSkill: {
      id: 'uq_haruka', name: '急行すり抜け斬り', kind: 'phys', scope: 'area3', element: 'wind',
      mult: 138, sp: 22, ailment: 'blind', ailmentChance: 0.35,
      desc: '風属性。砂埃を上げて3体攻撃＋35%で暗闇。'
    },
    uniquePassive: {
      name: '時間厳守の脚力',
      effect: { spdPct: 20, elWindPct: 16 },
      desc: 'SPD+20%・風属性ダメージ+16%。配達の遅れだけは絶対に許さない。'
    },
    flavor: 'どんな異界の番地でもハンコをもらいに行く配達員。荷台には常に予備タイヤと角材を積んでいる。'
  },
  {
    id: 'miyako',
    name: '薬草師ミヤコ',
    title: '湿原の毒草調剤師',
    element: 'water',
    starter: false,
    unlockDungeon: 'd05',
    hireCost: 11000,
    base: { hp: 295, sp: 104, atk: 36, def: 52, int: 88, res: 84, spd: 66, crt: 10 },
    max:  { hp: 4150, sp: 1580, atk: 980, def: 2050, int: 3450, res: 3350, spd: 2350, crt: 22 },
    uniqueSkill: {
      id: 'uq_miyako', name: '煎じ毒霧・散布', kind: 'mag', scope: 'all', element: 'water',
      mult: 126, sp: 25, ailment: 'poison', ailmentChance: 0.5,
      desc: '水属性。敵全体にダメージ＋50%で毒を付与。'
    },
    uniquePassive: {
      name: '煎じ薬の常飲',
      effect: { hpRegenPct: 6, spRegenFlat: 7 },
      desc: '毎ターンHP6%・SP7を自然回復。苦い薬ほど効くと思っている。'
    },
    flavor: '湿原の端に小さな薬屋を構える調剤師。薬棚の右半分が治療薬、左半分が劇薬で見た目が同じ。'
  },
  {
    id: 'rolf',
    name: '錆甲冑のロルフ',
    title: '旧城砦の無口番卒',
    element: 'none',
    starter: false,
    unlockDungeon: 'd06',
    hireCost: 16000,
    base: { hp: 440, sp: 52, atk: 62, def: 96, int: 18, res: 76, spd: 36, crt: 6 },
    max:  { hp: 6400, sp: 620, atk: 2250, def: 4150, int: 460, res: 3150, spd: 1080, crt: 16 },
    uniqueSkill: {
      id: 'uq_rolf', name: '大盾受け流し陣', kind: 'buff', scope: 'all', element: 'none',
      mult: 100, sp: 20, buff: { stat: 'def', pct: 30, turns: 3 }, tauntTurns: 3,
      desc: '味方全体3ターンDEF+30%＆自身が敵の攻撃を引きつける。'
    },
    uniquePassive: {
      name: '厚錆の不動',
      effect: { dmgReducePct: 16, hpRegenPct: 5 },
      desc: '被ダメージ-16%・毎ターン最大HPの5%自然回復。'
    },
    flavor: '油を差さないまま百年以上使い込んだ鎧を着ている。歩くたびに蝶番が低く軋む音がする。'
  },
  {
    id: 'shigure',
    name: '検死官シグレ',
    title: '法医学メス遣い',
    element: 'dark',
    starter: false,
    unlockDungeon: 'd07',
    hireCost: 24000,
    base: { hp: 270, sp: 84, atk: 96, def: 46, int: 56, res: 54, spd: 92, crt: 26 },
    max:  { hp: 3750, sp: 1120, atk: 3820, def: 1680, int: 1680, res: 1980, spd: 3750, crt: 52 },
    uniqueSkill: {
      id: 'uq_shigure', name: '解剖線・急所断ち', kind: 'phys', scope: 'single', element: 'dark',
      mult: 230, sp: 21, critBonus: 25, ailment: 'bleed', ailmentChance: 0.55,
      desc: '闇属性。会心率+25%の単体精密斬撃＋55%で出血。'
    },
    uniquePassive: {
      name: '解剖図の記憶',
      effect: { crtFlat: 15, crtdFlat: 50 },
      desc: 'CRT+15%・CRT.D+50%。相手の関節の弱点だけが目に入る。'
    },
    flavor: '白衣の下に手入れ済みの手術器具一式を並べている。怪物の死因を調べるのが趣味。'
  },
  {
    id: 'kepler',
    name: '航法士ケプラー',
    title: '退役宇宙船の測量官',
    element: 'light',
    starter: false,
    unlockDungeon: 'd08',
    hireCost: 34000,
    base: { hp: 285, sp: 114, atk: 36, def: 52, int: 94, res: 88, spd: 74, crt: 14 },
    max:  { hp: 4050, sp: 1820, atk: 960, def: 1980, int: 3780, res: 3520, spd: 2850, crt: 30 },
    uniqueSkill: {
      id: 'uq_kepler', name: '星図測距・収束砲', kind: 'mag', scope: 'area3', element: 'light',
      mult: 158, sp: 26, buff: { stat: 'crt', pct: 15, turns: 3 },
      desc: '光属性。3体へ精密光線＋自身3ターンCRT+15%。'
    },
    uniquePassive: {
      name: '軌道計算の余裕',
      effect: { spRegenFlat: 10, intPct: 15 },
      desc: '毎ターンSP+10自然回復・INT+15%。古い六分儀を今も腰に下げている。'
    },
    flavor: '廃船になった貨物宇宙船の元二等航海士。紙の星図と計算尺を電算機より信頼している。'
  },
  {
    id: 'kurobe',
    name: '冷凍運搬クロベ',
    title: '深海冷凍船の荷役長',
    element: 'water',
    starter: false,
    unlockDungeon: 'd09',
    hireCost: 48000,
    base: { hp: 375, sp: 74, atk: 94, def: 74, int: 46, res: 64, spd: 60, crt: 16 },
    max:  { hp: 5450, sp: 960, atk: 3780, def: 2980, int: 1420, res: 2480, spd: 2150, crt: 34 },
    uniqueSkill: {
      id: 'uq_kurobe', name: '氷塊クレーン落とし', kind: 'phys', scope: 'area2', element: 'water',
      mult: 180, sp: 22, debuff: { stat: 'atk', pct: -22, turns: 3 },
      desc: '水属性。2体へ極寒の重撃＋3ターンATK-22%。'
    },
    uniquePassive: {
      name: '氷点下の持久力',
      effect: { elWaterPct: 22, defPct: 14 },
      desc: '水属性ダメージ+22%・DEF+14%。防寒着の下は半袖一枚。'
    },
    flavor: '深海輸送船の冷凍倉を仕切っていた大男。凍ったマグロと怪物を同じ手つきで担ぐ。'
  },
  {
    id: 'veronika',
    name: '徴税官ヴェロニカ',
    title: '帝政残党の監査役',
    element: 'dark',
    starter: false,
    unlockDungeon: 'd10',
    hireCost: 68000,
    base: { hp: 290, sp: 124, atk: 32, def: 50, int: 108, res: 94, spd: 82, crt: 18 },
    max:  { hp: 4100, sp: 2050, atk: 820, def: 1880, int: 4350, res: 3780, spd: 3250, crt: 38 },
    uniqueSkill: {
      id: 'uq_veronika', name: '未納追徴・強制執行', kind: 'mag', scope: 'single', element: 'dark',
      mult: 265, sp: 26, ailment: 'silence', ailmentChance: 0.5, debuff: { stat: 'res', pct: -25, turns: 3 },
      desc: '闇属性。単体へ極大魔撃＋50%で沈黙・RES-25%。'
    },
    uniquePassive: {
      name: '複式簿記の厳格',
      effect: { elDarkPct: 24, crtdFlat: 45, bossDmgPct: 16 },
      desc: '闇属性ダメージ+24%・CRT.D+45%・ボス与ダメ+16%。'
    },
    flavor: '滅びた帝国の税務署で今も帳尻を合わせ続ける監査官。領収書のない魔物は容赦なく差し押さえる。'
  },
  {
    id: 'kasumi',
    name: '番頭カスミ',
    title: '湯屋の帳場をあずかる番頭',
    element: 'water',
    starter: false,
    unlockDungeon: 's01',
    hireCost: 2200,
    base: { hp: 300, sp: 100, atk: 40, def: 54, int: 78, res: 74, spd: 88, crt: 10 },
    max:  { hp: 4200, sp: 1500, atk: 1050, def: 2050, int: 2980, res: 2900, spd: 3500, crt: 24 },
    uniqueSkill: {
      id: 'uq_kasumi', name: '一番風呂の木札', kind: 'buff', scope: 'all', element: 'water',
      mult: 100, sp: 20, buff: { stat: 'spd', pct: 20, turns: 3 }, buff2: { stat: 'crt', pct: 16, turns: 3 },
      desc: '味方全体3ターンSPD・CRTを高める。技Lvで上昇量が伸びる。'
    },
    uniquePassive: {
      name: '下足札の記憶',
      effect: { spRegenFlat: 9, expPct: 10 },
      desc: '毎ターンSP+9自然回復・派遣で得るEXP+10%。'
    },
    flavor: '常連の下足札を全部覚えている。釣り銭は濡れた手でも間違えたことがない。'
  },
  {
    id: 'ryuka',
    name: '煙突掃除リュカ',
    title: '屋根伝いの煤払い',
    element: 'wind',
    starter: false,
    unlockDungeon: 's01',
    hireCost: 2400,
    base: { hp: 250, sp: 102, atk: 38, def: 40, int: 88, res: 66, spd: 84, crt: 14 },
    max:  { hp: 3500, sp: 1580, atk: 920, def: 1480, int: 3550, res: 2500, spd: 3300, crt: 30 },
    uniqueSkill: {
      id: 'uq_ryuka', name: '吹き上げ煤嵐', kind: 'mag', scope: 'all', element: 'wind',
      mult: 134, sp: 25, ailment: 'blind', ailmentChance: 0.35,
      desc: '風属性。敵全体へ魔法ダメージ＋35%で暗闇。'
    },
    uniquePassive: {
      name: '高所の風読み',
      effect: { elWindPct: 18, killSpFlat: 10 },
      desc: '風属性ダメージ+18%・敵を1体倒すたびSP+10。'
    },
    flavor: '長いブラシ一本で町中の煙突を渡り歩く。降りてくるのは食事と給金の話のときだけ。'
  },
  {
    id: 'isobe',
    name: '潜水夫イソベ',
    title: '七番埠頭の引き揚げ屋',
    element: 'water',
    starter: false,
    unlockDungeon: 's02',
    hireCost: 8600,
    base: { hp: 380, sp: 66, atk: 92, def: 64, int: 28, res: 52, spd: 62, crt: 16 },
    max:  { hp: 5350, sp: 820, atk: 3700, def: 2500, int: 780, res: 1980, spd: 2250, crt: 34 },
    uniqueSkill: {
      id: 'uq_isobe', name: '錨鎖ひきずり', kind: 'phys', scope: 'area3', element: 'water',
      mult: 142, sp: 21, ailment: 'bleed', ailmentChance: 0.35,
      desc: '水属性。3体を鎖でまとめて引き倒す＋35%で出血。'
    },
    uniquePassive: {
      name: '長い息',
      effect: { drainPct: 7, hpPct: 10 },
      desc: '与ダメージの7%を自身のHPに回復・最大HP+10%。'
    },
    flavor: '真鍮の潜水兜を枕にして寝る。沈んだ金庫を三つ揚げたが、中身はどれも書類だった。'
  },
  {
    id: 'farida',
    name: '通訳ファリダ',
    title: '港の九か国語通訳',
    element: 'none',
    starter: false,
    unlockDungeon: 's02',
    hireCost: 9200,
    base: { hp: 255, sp: 110, atk: 30, def: 42, int: 92, res: 80, spd: 76, crt: 14 },
    max:  { hp: 3600, sp: 1720, atk: 760, def: 1600, int: 3680, res: 3050, spd: 2900, crt: 30 },
    uniqueSkill: {
      id: 'uq_farida', name: '誤訳のない罵倒', kind: 'mag', scope: 'area2', element: 'none',
      mult: 168, sp: 22, ailment: 'silence', ailmentChance: 0.4, debuff: { stat: 'atk', pct: -18, turns: 3 },
      desc: '無属性。2体へ魔法ダメージ＋40%で沈黙・3ターンATK-18%。'
    },
    uniquePassive: {
      name: '訛りの聞き分け',
      effect: { ailChancePct: 30, magDmgPct: 14 },
      desc: '状態異常の付与率が1.3倍・魔法ダメージ+14%。'
    },
    flavor: '荷主と海賊と税関の間に立って十五年。怪物の唸り声にも方言があると言い張る。'
  },
  {
    id: 'nikolai',
    name: '車掌ニコライ',
    title: '寝台特急の検札係',
    element: 'light',
    starter: false,
    unlockDungeon: 's03',
    hireCost: 19000,
    base: { hp: 425, sp: 64, atk: 66, def: 88, int: 40, res: 86, spd: 48, crt: 8 },
    max:  { hp: 6150, sp: 780, atk: 2400, def: 3850, int: 1100, res: 3600, spd: 1550, crt: 18 },
    uniqueSkill: {
      id: 'uq_nikolai', name: '乗車券拝見', kind: 'phys', scope: 'area2', element: 'light',
      mult: 150, sp: 19, buff: { stat: 'res', pct: 28, turns: 3 }, tauntTurns: 3,
      desc: '光属性。2体を検札鋏で打つ＋自身3ターンRES+28%＆挑発。'
    },
    uniquePassive: {
      name: '終着駅までの務め',
      effect: { guts: 1, dmgReducePct: 14 },
      desc: '派遣1回につき1度だけHP1で耐える・被ダメージ-14%。'
    },
    flavor: '雪で九日止まった列車でも検札を欠かさなかった。懐中時計は三個持ち、全部同じ時刻を指す。'
  },
  {
    id: 'momoyo',
    name: '養鶏家モモヨ',
    title: '月面ドームの世話係',
    element: 'fire',
    starter: false,
    unlockDungeon: 's04',
    hireCost: 39000,
    base: { hp: 330, sp: 112, atk: 44, def: 58, int: 86, res: 84, spd: 72, crt: 12 },
    max:  { hp: 4700, sp: 1720, atk: 1250, def: 2350, int: 3520, res: 3420, spd: 2700, crt: 26 },
    uniqueSkill: {
      id: 'uq_momoyo', name: '産みたて卵粥', kind: 'heal', scope: 'all', element: 'fire',
      mult: 138, sp: 26, buff: { stat: 'atk', pct: 18, turns: 3 },
      desc: '味方全体のHPを回復し、3ターンATK+18%。'
    },
    uniquePassive: {
      name: '早起きの習い',
      effect: { healPct: 20, spCostPct: -12 },
      desc: '回復スキル効果+20%・消費SP-12%。'
    },
    flavor: '一羽ずつ名前を付けて呼び分ける。重力が六分の一でも、飼料袋は二つまでと決めている。'
  },
  {
    id: 'ginji',
    name: '質屋のギンジ',
    title: '境界通りの鑑定屋',
    element: 'dark',
    starter: false,
    unlockDungeon: 'd11',
    hireCost: 120000,
    base: { hp: 320, sp: 88, atk: 104, def: 56, int: 52, res: 60, spd: 90, crt: 24 },
    max:  { hp: 4500, sp: 1180, atk: 4150, def: 2100, int: 1600, res: 2200, spd: 3650, crt: 48 },
    uniqueSkill: {
      id: 'uq_ginji', name: '目利き崩し', kind: 'phys', scope: 'area3', element: 'dark',
      mult: 178, sp: 24, debuff: { stat: 'def', pct: -24, turns: 3 },
      desc: '闇属性。3体の傷んだ箇所を突く＋3ターンDEF-24%。'
    },
    uniquePassive: {
      name: '値踏みの癖',
      effect: { goldPct: 20, crtdFlat: 60, physDmgPct: 14 },
      desc: '派遣で得る資金+20%・CRT.D+60%・物理ダメージ+14%。'
    },
    flavor: '持ち込まれた聖剣を三秒で贋作と見抜いた。店の奥には返しそびれた魔王の指輪が転がっている。'
  },
  {
    id: 'oyu',
    name: '傘直しオユウ',
    title: '軒先を借りる修繕職人',
    element: 'wind',
    starter: false,
    unlockDungeon: 'd12',
    hireCost: 180000,
    base: { hp: 300, sp: 92, atk: 110, def: 52, int: 60, res: 62, spd: 108, crt: 28 },
    max:  { hp: 4250, sp: 1280, atk: 4400, def: 1950, int: 1800, res: 2300, spd: 4350, crt: 54 },
    uniqueSkill: {
      id: 'uq_oyu', name: '骨接ぎ一閃', kind: 'phys', scope: 'single', element: 'wind',
      mult: 285, sp: 25, critBonus: 25, debuff: { stat: 'spd', pct: -20, turns: 3 },
      desc: '風属性。会心率+25%の単体居合＋3ターンSPD-20%。'
    },
    uniquePassive: {
      name: '雨音の拍子',
      effect: { crtdFlat: 65, bossDmgPct: 15, spdPct: 10 },
      desc: 'CRT.D+65%・ボス与ダメージ+15%・SPD+10%。'
    },
    flavor: '竹骨と黒絹で傘を直して回る。修理代は取るが、雨の日に貸した傘を返せと言ったことはない。'
  }
]);

export const ADVENTURER_BY_ID = new Map(ADVENTURERS.map((a) => [a.id, a]));
