'use strict';

import { deepFreeze } from '../security.js';

/* =========================================================
   17 Mixed-Worldview Dungeons (10 Main + 4 Side Routes + 3 Extreme Endgame)
   - Non-WAVE random exploration events (90-120s per run)
   - Normal encounters: 1-4 enemies
   - Standalone Boss: appears exactly ONCE near end of run
   - Side routes are optional and each pays out more of one thing (bonus)
   - 51 Normal Enemies + 17 Standalone Bosses = 68 Entries
   ========================================================= */
export const DUNGEONS = deepFreeze([
  {
    id: 'd01', order: 1, name: '深夜の無人ショッピングモール', area: '旧商業区画',
    recLv: 1, weaknessHint: '炎・光', unlockBy: null,
    durationSec: 94, goldBase: 520, expBase: 190,
    mats: ['m01_a', 'm01_b'], books: ['bk_01', 'bk_02'],
    firstClearGold: 900,
    desc: 'シャッターが半分閉まったまま営業終了した巨大商業施設。非常灯の下でマネキンと警備人形が巡回している。',
    spots: ['惣菜売場の裏', '止まったエスカレーター', '防災センターの机', '三階の試着室', '迷子案内所の棚'],
    trap: '倒れてきた陳列棚',
    normals: [
      {
        id: 'e01_1', name: '関節の緩いマネキン', element: 'wind',
        stats: { hp: 165, atk: 44, def: 26, int: 18, res: 22, spd: 46, crt: 6 },
        skills: [{ name: '腕ぶん回し', kind: 'phys', scope: 'single', element: 'none', mult: 120 }],
        flavor: '展示用の樹脂人形。首の角度が毎回少し違う。'
      },
      {
        id: 'e01_2', name: '暴走お掃除カート', element: 'none',
        stats: { hp: 195, atk: 48, def: 34, int: 16, res: 20, spd: 54, crt: 8 },
        skills: [{ name: 'モップ突進', kind: 'phys', scope: 'area2', element: 'none', mult: 95 }],
        flavor: '床磨き用バッテリーが膨らんで止まらなくなった清掃車。'
      },
      {
        id: 'e01_3', name: '点滅する非常灯の蛾', element: 'dark',
        stats: { hp: 145, atk: 24, def: 20, int: 46, res: 32, spd: 58, crt: 8 },
        skills: [{ name: '鱗粉まき', kind: 'mag', scope: 'single', element: 'dark', mult: 115, ailment: 'blind', ailmentChance: 0.25 }],
        flavor: '緑の誘導灯の光を吸いすぎて丸々太った巨大な蛾。'
      }
    ],
    boss: {
      id: 'b01', name: '警備人形マスコット・一号', element: 'wind',
      stats: { hp: 820, atk: 74, def: 46, int: 42, res: 38, spd: 56, crt: 10 },
      skills: [
        { name: '閉店案内ビンタ', kind: 'phys', scope: 'single', element: 'none', mult: 145 },
        { name: 'メガホン大音量', kind: 'mag', scope: 'all', element: 'wind', mult: 88 }
      ],
      flavor: 'モールの公式着ぐるみに旧式警備フレームを仕込んだ番人。閉店アナウンスを延々と流す。'
    }
  },
  {
    id: 'd02', order: 2, name: '第三環状・廃線地下鉄跡', area: '境界路線',
    recLv: 8, weaknessHint: '光・風', unlockBy: 'd01',
    durationSec: 98, goldBase: 980, expBase: 460,
    mats: ['m02_a', 'm02_b'], books: ['bk_03', 'bk_04'],
    firstClearGold: 1800,
    desc: '二十年前に廃止された地下環状線のホームと軌道。湿ったトンネルに今も高圧電流の唸りが響く。',
    spots: ['錆びた配電盤', '忘れ物保管所', '旧型車両の座席下', '駅員の仮眠室', '水没した改札口'],
    trap: 'むき出しの給電線',
    normals: [
      {
        id: 'e02_1', name: '錆びた券売機ミミック', element: 'dark',
        stats: { hp: 380, atk: 88, def: 62, int: 54, res: 54, spd: 68, crt: 8 },
        skills: [{ name: '小銭ぶちまけ', kind: 'phys', scope: 'area2', element: 'none', mult: 105 }],
        flavor: '釣銭口から硬貨の代わりに鉄の歯を覗かせる箱型の怪物。'
      },
      {
        id: 'e02_2', name: '漏電ネズミの群れ', element: 'water',
        stats: { hp: 320, atk: 72, def: 44, int: 82, res: 58, spd: 92, crt: 12 },
        skills: [{ name: '感電かじり', kind: 'mag', scope: 'single', element: 'water', mult: 125, ailment: 'shock', ailmentChance: 0.3 }],
        flavor: '第三軌条の被膜を齧って帯電した大鼠。尻尾の先が青白く光る。'
      },
      {
        id: 'e02_3', name: '信号喰いの白蛇', element: 'dark',
        stats: { hp: 350, atk: 66, def: 50, int: 94, res: 76, spd: 86, crt: 10 },
        skills: [{ name: '赤信号の毒牙', kind: 'mag', scope: 'single', element: 'dark', mult: 130, ailment: 'poison', ailmentChance: 0.35 }],
        flavor: 'トンネルの信号灯に巻き付く半透明の蛇。噛まれると視界が赤く滲む。'
      }
    ],
    boss: {
      id: 'b02', name: '自動改札ゴーレム改', element: 'dark',
      stats: { hp: 1980, atk: 146, def: 105, int: 92, res: 86, spd: 84, crt: 12 },
      skills: [
        { name: '無賃乗車処断', kind: 'phys', scope: 'area2', element: 'dark', mult: 128 },
        { name: '遮断バー連打', kind: 'phys', scope: 'single', element: 'none', mult: 165 }
      ],
      flavor: '廃駅の改札機四台が鉄屑と怨念で合体した番人。定期券を見せても普通に殴ってくる。'
    }
  },  {
    id: 's01', order: 1, name: '終電後の銭湯・煙突裏', area: '下町ボイラー通り',
    side: true, bonus: { key: 'book', mult: 1.8, label: '書が出やすい' },
    recLv: 12, weaknessHint: '水・風・炎', unlockBy: 'd02',
    durationSec: 98, goldBase: 1350, expBase: 700,
    mats: ['ms1_a', 'ms1_b'], books: ['bk_25', 'bk_26'],
    firstClearGold: 2600,
    desc: '暖簾をしまった後も釜の火が落ちない古い湯屋。脱衣所の籠に、誰のものでもない着物が畳まれて並んでいる。',
    spots: ['脱衣所の籠', '番台の引き出し', '釜場の薪置き場', '富士の絵の裏', '止まった扇風機'],
    trap: '滑る石鹸水',
    normals: [
      {
        id: 'es1_1', name: '桶かぶりの三助', element: 'water',
        stats: { hp: 560, atk: 132, def: 98, int: 70, res: 82, spd: 82, crt: 10 },
        skills: [{ name: '桶ころがし', kind: 'phys', scope: 'area2', element: 'water', mult: 108 }],
        flavor: '顔まで桶をかぶった背中流し。力加減を知らない。'
      },
      {
        id: 'es1_2', name: '湯気坊主', element: 'wind',
        stats: { hp: 500, atk: 84, def: 72, int: 128, res: 98, spd: 104, crt: 10 },
        skills: [{ name: 'のぼせ息', kind: 'mag', scope: 'area2', element: 'wind', mult: 106, ailment: 'blind', ailmentChance: 0.3 }],
        flavor: '天窓の下に溜まった湯気が、坊主頭の形に固まったもの。'
      },
      {
        id: 'es1_3', name: '脱衣籠の付喪神', element: 'none',
        stats: { hp: 620, atk: 124, def: 116, int: 64, res: 90, spd: 76, crt: 8 },
        skills: [{ name: '帯しばり', kind: 'phys', scope: 'single', element: 'none', mult: 134 }],
        flavor: '忘れ物の帯を手足のように使う竹籠。持ち主を探している。'
      }
    ],
    boss: {
      id: 'bs1', name: '釜焚き番・火の粉の辰', element: 'fire',
      stats: { hp: 3100, atk: 212, def: 158, int: 138, res: 126, spd: 100, crt: 14 },
      skills: [
        { name: '薪くべ一気', kind: 'phys', scope: 'single', element: 'fire', mult: 172, ailment: 'burn', ailmentChance: 0.35 },
        { name: '熱湯の大波', kind: 'mag', scope: 'all', element: 'fire', mult: 100 }
      ],
      flavor: '湯屋の釜を守って八十年の火夫。湯がぬるいと言われるのを何より嫌う。'
    }
  },

  {
    id: 'd03', order: 3, name: '蒸気採掘坑・第七縦穴', area: '赤鉄工業層',
    recLv: 16, weaknessHint: '水・風', unlockBy: 'd02',
    durationSec: 102, goldBase: 1720, expBase: 980,
    mats: ['m03_a', 'm03_b'], books: ['bk_05', 'bk_06'],
    firstClearGold: 3200,
    desc: '魔導蒸気ボイラーで稼働していた大深度鉱山。熱気が立ち込め、無人になった今も削岩機が勝手に動いている。',
    spots: ['冷えかけた溶鉱炉', '脱線したトロッコ', '坑道の見張り小屋', '崩れた換気塔', '工具置き場の床下'],
    trap: '吹き出した蒸気',
    normals: [
      {
        id: 'e03_1', name: '暴走削岩オートマトン', element: 'fire',
        stats: { hp: 740, atk: 168, def: 134, int: 62, res: 86, spd: 96, crt: 10 },
        skills: [{ name: '熱鉄ドリル突き', kind: 'phys', scope: 'single', element: 'fire', mult: 140, ailment: 'burn', ailmentChance: 0.3 }],
        flavor: '岩盤と冒険者の見分けがつかなくなった旧式蒸気ロボット。'
      },
      {
        id: 'e03_2', name: 'ボイラー棲みの石炭トカゲ', element: 'fire',
        stats: { hp: 640, atk: 122, def: 102, int: 158, res: 112, spd: 128, crt: 12 },
        skills: [{ name: '火の粉ブレス', kind: 'mag', scope: 'area2', element: 'fire', mult: 112, ailment: 'burn', ailmentChance: 0.3 }],
        flavor: '赤く熾った石炭を腹に溜め込む大型爬虫類。'
      },
      {
        id: 'e03_3', name: '蒸気弁の鉄ガニ', element: 'water',
        stats: { hp: 820, atk: 152, def: 164, int: 84, res: 120, spd: 88, crt: 8 },
        skills: [{ name: '高圧スチーム噴射', kind: 'mag', scope: 'all', element: 'water', mult: 92 }],
        flavor: '配管の継ぎ目に擬態して通り掛かりを鋏で挟む甲殻機械。'
      }
    ],
    boss: {
      id: 'b03', name: '第七縦穴の蒸気巨重機', element: 'fire',
      stats: { hp: 4150, atk: 278, def: 215, int: 175, res: 158, spd: 112, crt: 14 },
      skills: [
        { name: '溶鉱スラグ投擲', kind: 'mag', scope: 'all', element: 'fire', mult: 108, ailment: 'burn', ailmentChance: 0.35 },
        { name: '蒸気パイルプレス', kind: 'phys', scope: 'single', element: 'fire', mult: 185 }
      ],
      flavor: '鉱脈ごと山を削り取るために造られた多脚重機。火室が真っ赤に過熱している。'
    }
  },
  {
    id: 'd04', order: 4, name: '湿原の廃病院・隔離棟', area: '霧沼外縁',
    recLv: 24, weaknessHint: '光・炎・風', unlockBy: 'd03',
    durationSec: 104, goldBase: 2850, expBase: 1920,
    mats: ['m04_a', 'm04_b'], books: ['bk_07', 'bk_08'],
    firstClearGold: 5200,
    desc: '沼地に沈みかけた白亜の旧療養所。薬草と消毒液の匂いが混じり、霧の中から車椅子の軋む音が響く。',
    spots: ['鍵の外れた調剤棚', '倉庫の木箱', '受付の金庫', '傾いた手術室', '沼に沈んだ渡り廊下'],
    trap: '抜け落ちた床板',
    normals: [
      {
        id: 'e04_1', name: '点滴スタンドの徘徊体', element: 'dark',
        stats: { hp: 1180, atk: 245, def: 188, int: 230, res: 210, spd: 148, crt: 12 },
        skills: [{ name: '劇薬しぶき', kind: 'mag', scope: 'area2', element: 'dark', mult: 118, ailment: 'poison', ailmentChance: 0.4 }],
        flavor: '濁った薬瓶を吊るしたまま廊下を巡回する金属骨格。'
      },
      {
        id: 'e04_2', name: '湿原ヒルの一団', element: 'wind',
        stats: { hp: 1050, atk: 262, def: 155, int: 115, res: 168, spd: 176, crt: 14 },
        skills: [{ name: '吸血かじりつき', kind: 'phys', scope: 'single', element: 'wind', mult: 148, ailment: 'bleed', ailmentChance: 0.4 }],
        flavor: '床のひび割れから這い上がってくる巨大な吸血環形動物。'
      },
      {
        id: 'e04_3', name: '誤作動ナースドローン', element: 'water',
        stats: { hp: 1120, atk: 165, def: 195, int: 268, res: 245, spd: 165, crt: 10 },
        skills: [{ name: '強制鎮静ガス', kind: 'mag', scope: 'area2', element: 'water', mult: 110, ailment: 'silence', ailmentChance: 0.3 }],
        flavor: '患者への過剰投与を止められなくなった浮遊型看護機。'
      }
    ],
    boss: {
      id: 'b04', name: '院長代理・標本瓶の主', element: 'dark',
      stats: { hp: 7200, atk: 375, def: 320, int: 435, res: 365, spd: 172, crt: 15 },
      skills: [
        { name: '混合劇薬シャワー', kind: 'mag', scope: 'all', element: 'dark', mult: 116, ailment: 'poison', ailmentChance: 0.45 },
        { name: '外科ノコ斬り下ろし', kind: 'phys', scope: 'single', element: 'none', mult: 185, ailment: 'bleed', ailmentChance: 0.45 }
      ],
      flavor: '巨大ホルマリン槽に複数の魔導脳を接続した隔離棟の管理者。白衣の裾が沼水で黒ずんでいる。'
    }
  },  {
    id: 's02', order: 2, name: '海上コンテナ団地・七番埠頭', area: '潮風の積み荷街',
    side: true, bonus: { key: 'mat', mult: 2, label: '素材が多い' },
    recLv: 29, weaknessHint: '炎・風・光', unlockBy: 'd04',
    durationSec: 104, goldBase: 3600, expBase: 2650,
    mats: ['ms2_a', 'ms2_b'], books: ['bk_27', 'bk_28'],
    firstClearGold: 6800,
    desc: '積み上げた海上コンテナに人が住み着き、出て行った跡。洗濯物の間を、無人のクレーンが荷を探して動き続ける。',
    spots: ['二段目の空き部屋', '係留索の倉庫', '共同炊事場', '検疫待ちの冷凍箱', '管制小屋の戸棚'],
    trap: '揺れて外れた吊り荷',
    normals: [
      {
        id: 'es2_1', name: '蛸壺住まいの用心棒', element: 'water',
        stats: { hp: 1420, atk: 322, def: 246, int: 190, res: 220, spd: 196, crt: 12 },
        skills: [{ name: '八本投げ', kind: 'phys', scope: 'area3', element: 'water', mult: 104 }],
        flavor: '家賃代わりに見張りを引き受けた蛸。壺ごと跳ねて移動する。'
      },
      {
        id: 'es2_2', name: '錆び鎖のブイ犬', element: 'dark',
        stats: { hp: 1300, atk: 336, def: 214, int: 160, res: 198, spd: 238, crt: 16 },
        skills: [{ name: '鎖がらみ', kind: 'phys', scope: 'single', element: 'dark', mult: 150, ailment: 'bleed', ailmentChance: 0.35 }],
        flavor: '係留ブイに犬の霊が居着いた。沖へ出る船にだけ吠える。'
      },
      {
        id: 'es2_3', name: '伝票のつむじ風', element: 'wind',
        stats: { hp: 1240, atk: 186, def: 196, int: 338, res: 282, spd: 250, crt: 12 },
        skills: [{ name: '紙吹雪の切り傷', kind: 'mag', scope: 'area2', element: 'wind', mult: 118, ailment: 'silence', ailmentChance: 0.3 }],
        flavor: '宛先不明の送り状が何千枚も渦を巻いている。'
      }
    ],
    boss: {
      id: 'bs2', name: '無人ガントリー・赤腕', element: 'wind',
      stats: { hp: 9800, atk: 486, def: 410, int: 430, res: 420, spd: 232, crt: 16 },
      skills: [
        { name: '四十尺落とし', kind: 'phys', scope: 'single', element: 'none', mult: 198, ailment: 'shock', ailmentChance: 0.35 },
        { name: '横風旋回', kind: 'phys', scope: 'all', element: 'wind', mult: 116 }
      ],
      flavor: '操作員が辞めた日から自分で荷を選び始めた岸壁クレーン。気に入った箱は返さない。'
    }
  },

  {
    id: 'd05', order: 5, name: '電脳裏路地・旧サーバー市場', area: 'ネオン外れの下層',
    recLv: 33, weaknessHint: '闇・炎・水', unlockBy: 'd04',
    durationSec: 106, goldBase: 4400, expBase: 3450,
    mats: ['m05_a', 'm05_b'], books: ['bk_09', 'bk_10'],
    firstClearGold: 8200,
    desc: '違法回線と魔導演算機が露店のように積み上がる雨の地下市場。廃棄された防犯プログラムが密売人ごと縄張りを守る。',
    spots: ['潰れたジャンク屋', '天井裏の配線束', '暗号端末の裏側', '雨樋の下の露店', '停電した両替所'],
    trap: '漏電した看板',
    normals: [
      {
        id: 'e05_1', name: '露店の過熱サーバー犬', element: 'fire',
        stats: { hp: 1780, atk: 385, def: 285, int: 310, res: 270, spd: 268, crt: 16 },
        skills: [{ name: '排熱噛みつき', kind: 'phys', scope: 'single', element: 'fire', mult: 152, ailment: 'burn', ailmentChance: 0.35 }],
        flavor: '冷却ファンが唸りを上げる四足歩行の番犬型ラック。'
      },
      {
        id: 'e05_2', name: '偽札印刷ゴースト', element: 'light',
        stats: { hp: 1560, atk: 215, def: 235, int: 430, res: 365, spd: 295, crt: 14 },
        skills: [{ name: '走査線フラッシュ', kind: 'mag', scope: 'area2', element: 'light', mult: 122, ailment: 'blind', ailmentChance: 0.4 }],
        flavor: '旧式プリンターの残留データから実体化した薄っぺらな怪異。'
      },
      {
        id: 'e05_3', name: '違法回線タコ配線', element: 'wind',
        stats: { hp: 1680, atk: 340, def: 260, int: 395, res: 320, spd: 255, crt: 14 },
        skills: [{ name: '高圧漏電鞭', kind: 'mag', scope: 'area3', element: 'wind', mult: 108, ailment: 'shock', ailmentChance: 0.35 }],
        flavor: '何百本もの電線と呪符ケーブルが絡まって動く塊。'
      }
    ],
    boss: {
      id: 'b05', name: '闇市場番長・メインフレーム九号', element: 'light',
      stats: { hp: 11800, atk: 540, def: 480, int: 690, res: 560, spd: 292, crt: 18 },
      skills: [
        { name: '強制ログアウト光線', kind: 'mag', scope: 'single', element: 'light', mult: 205, ailment: 'silence', ailmentChance: 0.45 },
        { name: '市場全域サージ放電', kind: 'mag', scope: 'all', element: 'wind', mult: 122, ailment: 'shock', ailmentChance: 0.35 }
      ],
      flavor: '地下市場の全露店から電気を吸い上げて動く巨大な旧式計算機塔。'
    }
  },
  {
    id: 'd06', order: 6, name: '赤錆びた大聖堂の地下書庫', area: '旧教区深層',
    recLv: 42, weaknessHint: '光・炎', unlockBy: 'd05',
    durationSec: 108, goldBase: 6600, expBase: 5800,
    mats: ['m06_a', 'm06_b'], books: ['bk_11', 'bk_12'],
    firstClearGold: 12500,
    desc: '鉄骨と石造りが混在する崩壊寸前の聖堂地下。鎖に繋がれた禁書と錆びた甲冑騎士が書架の間を徘徊する。',
    spots: ['崩れた書棚の下', '地下扉の蝶番', '古い寄進箱', '写字生の机', '蝋燭置き場の奥'],
    trap: '落ちてきた燭台',
    normals: [
      {
        id: 'e06_1', name: '鎖付きの噛みつき禁書', element: 'dark',
        stats: { hp: 2450, atk: 340, def: 380, int: 620, res: 540, spd: 375, crt: 16 },
        skills: [{ name: '呪文ページめくり', kind: 'mag', scope: 'area2', element: 'dark', mult: 128, ailment: 'silence', ailmentChance: 0.35 }],
        flavor: '真鍮の留め金を牙のように鳴らして飛び掛かる分厚い写本。'
      },
      {
        id: 'e06_2', name: '錆び鐘の従騎士', element: 'wind',
        stats: { hp: 2950, atk: 585, def: 520, int: 240, res: 390, spd: 315, crt: 14 },
        skills: [{ name: '重ハルバード薙ぎ', kind: 'phys', scope: 'area2', element: 'wind', mult: 128 }],
        flavor: '空っぽの兜の中に鐘の舌が吊るされた無人の鎧騎士。'
      },
      {
        id: 'e06_3', name: '蝋燭垂らしの石像', element: 'dark',
        stats: { hp: 2720, atk: 510, def: 460, int: 540, res: 480, spd: 335, crt: 14 },
        skills: [{ name: '熱蝋ぶっかけ', kind: 'mag', scope: 'single', element: 'dark', mult: 158, ailment: 'burn', ailmentChance: 0.4 }],
        flavor: '何百年分もの溶けた蝋で分厚く覆われた聖堂の守護像。'
      }
    ],
    boss: {
      id: 'b06', name: '地下書庫長・鉄鎖の大司書', element: 'dark',
      stats: { hp: 18500, atk: 840, def: 780, int: 980, res: 860, spd: 390, crt: 20 },
      skills: [
        { name: '禁書閲覧禁止令', kind: 'mag', scope: 'all', element: 'dark', mult: 128, ailment: 'silence', ailmentChance: 0.4 },
        { name: '鉄鎖の書架倒し', kind: 'phys', scope: 'area2', element: 'none', mult: 155 }
      ],
      flavor: '静粛を守らない闖入者を本棚ごと圧し潰す巨大な甲冑司書。指先に古いインクが染みている。'
    }
  },  {
    id: 's03', order: 3, name: '雪中停車の寝台特急', area: '白原区間',
    side: true, bonus: { key: 'gold', mult: 1.7, label: '資金が多い' },
    recLv: 47, weaknessHint: '風・光・闇', unlockBy: 'd06',
    durationSec: 108, goldBase: 8100, expBase: 7600,
    mats: ['ms3_a', 'ms3_b'], books: ['bk_29', 'bk_30'],
    firstClearGold: 15500,
    desc: '吹き溜まりに九日止まったままの夜行列車。機関の音は消えたのに、食堂車からは毎晩食器の触れ合う音がする。',
    spots: ['網棚の置き荷', '食堂車の戸棚', '二等寝台の枕元', '石炭車の隙間', '車掌室の金庫'],
    trap: '屋根から落ちた雪',
    normals: [
      {
        id: 'es3_1', name: '検札を待つ雪客', element: 'water',
        stats: { hp: 3250, atk: 640, def: 610, int: 560, res: 600, spd: 420, crt: 14 },
        skills: [{ name: '冷えた手', kind: 'phys', scope: 'single', element: 'water', mult: 160, ailment: 'shock', ailmentChance: 0.35 }],
        flavor: '切符を握ったまま雪になった乗客。差し出されても受け取ってはいけない。'
      },
      {
        id: 'es3_2', name: '網棚の旅行鞄', element: 'dark',
        stats: { hp: 3480, atk: 760, def: 640, int: 420, res: 520, spd: 398, crt: 16 },
        skills: [{ name: '金具の噛みつき', kind: 'phys', scope: 'area2', element: 'dark', mult: 132, ailment: 'bleed', ailmentChance: 0.35 }],
        flavor: '持ち主より長く旅をしている革鞄。中は底が見えない。'
      },
      {
        id: 'es3_3', name: '踊る銀食器', element: 'light',
        stats: { hp: 2980, atk: 520, def: 520, int: 770, res: 690, spd: 505, crt: 18 },
        skills: [{ name: '皿とフォークの輪舞', kind: 'mag', scope: 'area3', element: 'light', mult: 116, ailment: 'blind', ailmentChance: 0.35 }],
        flavor: '一番客の来なくなった食堂車で、自分たちだけで配膳の稽古をしている。'
      }
    ],
    boss: {
      id: 'bs3', name: '除雪車頭・白牙号', element: 'water',
      stats: { hp: 23800, atk: 1060, def: 950, int: 1080, res: 1000, spd: 470, crt: 20 },
      skills: [
        { name: '排雪板の突進', kind: 'phys', scope: 'area2', element: 'water', mult: 162 },
        { name: '汽笛の吹雪', kind: 'mag', scope: 'all', element: 'water', mult: 130, ailment: 'silence', ailmentChance: 0.35 }
      ],
      flavor: '雪を食って走る先頭車両。線路のないところまで除けてしまい、帰り道がない。'
    }
  },

  {
    id: 'd07', order: 7, name: '軌道エレベーター旧貨物層', area: '成層圏昇降塔',
    recLv: 52, weaknessHint: '炎・水・風', unlockBy: 'd06',
    durationSec: 110, goldBase: 9800, expBase: 9600,
    mats: ['m07_a', 'm07_b'], books: ['bk_13', 'bk_14'],
    firstClearGold: 19000,
    desc: '高度三万メートルで停止した旧世代の巨大貨物昇降室。気圧低下警報が静かに点滅し、検疫ドローンが巡回している。',
    spots: ['断線した巻上げ機', '破れた耐熱コンテナ', '無人の税関', '宇宙服の保管室', '凍った点検口'],
    trap: '急減圧した隔壁',
    normals: [
      {
        id: 'e07_1', name: '高圧洗浄ドローン', element: 'wind',
        stats: { hp: 3650, atk: 760, def: 640, int: 820, res: 720, spd: 540, crt: 18 },
        skills: [{ name: '除染ジェット噴射', kind: 'mag', scope: 'area2', element: 'wind', mult: 132, ailment: 'blind', ailmentChance: 0.35 }],
        flavor: '貨物室の汚れを落とすはずが、探索者まで埃扱いして吹き飛ばす飛行機械。'
      },
      {
        id: 'e07_2', name: '熱線パッキング機', element: 'fire',
        stats: { hp: 4150, atk: 880, def: 740, int: 620, res: 610, spd: 465, crt: 18 },
        skills: [{ name: '圧縮パック締め上げ', kind: 'phys', scope: 'single', element: 'fire', mult: 165, ailment: 'burn', ailmentChance: 0.4 }],
        flavor: '規格外の荷物を熱溶着で四角く潰す産業アーム。'
      },
      {
        id: 'e07_3', name: '真空漏れスライム', element: 'water',
        stats: { hp: 3920, atk: 620, def: 690, int: 890, res: 810, spd: 495, crt: 16 },
        skills: [{ name: '潤滑油どろ飲み', kind: 'mag', scope: 'all', element: 'water', mult: 118, ailment: 'poison', ailmentChance: 0.35 }],
        flavor: '昇降機の潤滑油と異界胞子が混ざって生まれた不定形生物。'
      }
    ],
    boss: {
      id: 'b07', name: '検疫ドローン・アガサ', element: 'wind',
      stats: { hp: 28500, atk: 1240, def: 1080, int: 1420, res: 1180, spd: 590, crt: 22 },
      skills: [
        { name: '高圧洗浄レーザー', kind: 'mag', scope: 'all', element: 'wind', mult: 134, ailment: 'shock', ailmentChance: 0.35 },
        { name: '規格外貨物パージ', kind: 'phys', scope: 'single', element: 'none', mult: 215 }
      ],
      flavor: '旧貨物層全体の検疫を統括する六枚羽根の大型機。丁寧な合成音声で撃墜を通告してくる。'
    }
  },
  {
    id: 'd08', order: 8, name: '沈没豪華客船・冷凍機関室', area: '深海海溝底',
    recLv: 62, weaknessHint: '風・炎', unlockBy: 'd07',
    durationSec: 112, goldBase: 14500, expBase: 15600,
    mats: ['m08_a', 'm08_b'], books: ['bk_15', 'bk_16'],
    firstClearGold: 28000,
    desc: '異界の海溝に沈んだまま機関が凍りついた巨大豪華客船。霜の降りた大理石廊下と冷凍倉に深海怪異が巣食う。',
    spots: ['閉じた隔壁の奥', '冷凍倉の配管棚', '一等客室の金庫', '沈んだ舞踏室', '船長室の海図台'],
    trap: '倒れ込む氷塊',
    normals: [
      {
        id: 'e08_1', name: '氷漬けの給仕オートマタ', element: 'water',
        stats: { hp: 5250, atk: 1150, def: 960, int: 1080, res: 980, spd: 675, crt: 18 },
        skills: [{ name: '氷皿フリスビー', kind: 'phys', scope: 'area2', element: 'water', mult: 138, ailment: 'bleed', ailmentChance: 0.4 }],
        flavor: 'タキシードに氷柱を下げたまま銀トレイを投げてくる給仕人形。'
      },
      {
        id: 'e08_2', name: '深海フジツボ甲殻獣', element: 'water',
        stats: { hp: 6150, atk: 1290, def: 1240, int: 680, res: 920, spd: 560, crt: 16 },
        skills: [{ name: '耐圧殻体当たり', kind: 'phys', scope: 'single', element: 'water', mult: 175 }],
        flavor: '客船の推進スクリューに寄生して巨大化した鉄殻の怪物。'
      },
      {
        id: 'e08_3', name: 'アンモニア霧のクラゲ', element: 'wind',
        stats: { hp: 4850, atk: 760, def: 820, int: 1380, res: 1220, spd: 725, crt: 20 },
        skills: [{ name: '凍傷触手しびれ', kind: 'mag', scope: 'area3', element: 'wind', mult: 122, ailment: 'shock', ailmentChance: 0.4 }],
        flavor: '冷凍機の漏れガスを吸って蒼白く発光する浮遊クラゲ。'
      }
    ],
    boss: {
      id: 'b08', name: '冷凍機関長・クラーケンボイラー', element: 'water',
      stats: { hp: 43500, atk: 1780, def: 1580, int: 1920, res: 1640, spd: 740, crt: 24 },
      skills: [
        { name: '機関室まるごと凍結波', kind: 'mag', scope: 'all', element: 'water', mult: 140, ailment: 'shock', ailmentChance: 0.4 },
        { name: '鋼鉄触手叩きつけ', kind: 'phys', scope: 'single', element: 'water', mult: 225, ailment: 'bleed', ailmentChance: 0.45 }
      ],
      flavor: '客船の冷凍タービンに絡みついて一体化した深海の大蛸。触手の先に圧力計がめり込んでいる。'
    }
  },  {
    id: 's04', order: 4, name: '月面養鶏場・第三ドーム', area: '静かの海農業区',
    side: true, bonus: { key: 'exp', mult: 1.6, label: 'EXPが多い' },
    recLv: 67, weaknessHint: '水・闇', unlockBy: 'd08',
    durationSec: 113, goldBase: 18000, expBase: 20000,
    mats: ['ms4_a', 'ms4_b'], books: ['bk_31', 'bk_32'],
    firstClearGold: 35000,
    desc: '地球の見える窓が並ぶ巨大な鶏舎。飼い主の消えた鶏たちは低重力で二階建てほどに育ち、朝を告げる方角を決めかねている。',
    spots: ['採卵レーンの下', '飼料サイロ', '孵化器の並ぶ部屋', '観測窓の手すり', '更衣室の宇宙靴'],
    trap: '転がってきた大きな卵',
    normals: [
      {
        id: 'es4_1', name: '宇宙服の若鶏', element: 'fire',
        stats: { hp: 5900, atk: 1560, def: 1180, int: 980, res: 1120, spd: 960, crt: 22 },
        skills: [{ name: '跳び蹴り三段', kind: 'phys', scope: 'area2', element: 'fire', mult: 146, ailment: 'bleed', ailmentChance: 0.35 }],
        flavor: '兜が合わず、鶏冠のところだけ特注で膨らませてある。'
      },
      {
        id: 'es4_2', name: '給餌アーム二番', element: 'none',
        stats: { hp: 6900, atk: 1480, def: 1460, int: 860, res: 1140, spd: 760, crt: 18 },
        skills: [{ name: '飼料袋落とし', kind: 'phys', scope: 'single', element: 'none', mult: 182 }],
        flavor: '時刻どおりに餌を配る腕。食べ残しと侵入者は片付ける。'
      },
      {
        id: 'es4_3', name: '浮き卵の群れ', element: 'light',
        stats: { hp: 5600, atk: 900, def: 1080, int: 1680, res: 1520, spd: 900, crt: 20 },
        skills: [{ name: 'ひび割れ閃光', kind: 'mag', scope: 'all', element: 'light', mult: 122, ailment: 'blind', ailmentChance: 0.35 }],
        flavor: '生まれる気のないまま浮かんでいる卵。近づくと内側から光る。'
      }
    ],
    boss: {
      id: 'bs4', name: '大雌鶏・玉代', element: 'fire',
      stats: { hp: 54000, atk: 2120, def: 1900, int: 2200, res: 1950, spd: 920, crt: 24 },
      skills: [
        { name: '抱卵の圧', kind: 'phys', scope: 'single', element: 'fire', mult: 232, ailment: 'burn', ailmentChance: 0.4 },
        { name: 'ドーム一周はばたき', kind: 'mag', scope: 'all', element: 'fire', mult: 144 }
      ],
      flavor: '体重二トンの女王。卵を盗る者と、名前を呼び間違える者を決して許さない。'
    }
  },

  {
    id: 'd09', order: 9, name: '帝政残党の空中徴税局', area: '浮遊官庁街',
    recLv: 72, weaknessHint: '闇・光', unlockBy: 'd08',
    durationSec: 114, goldBase: 21500, expBase: 24800,
    mats: ['m09_a', 'm09_b'], books: ['bk_17', 'bk_18'],
    firstClearGold: 42000,
    desc: '雲海の上に浮かぶ滅亡帝国の税務本庁。書類の山と金庫室を、今も融通の利かない官僚兵器が守り続けている。',
    spots: ['崩れかけた国庫棚', '監査室の机', '未処理の税収袋', '印紙の保管庫', '雲に浮く渡り廊下'],
    trap: '誤作動した警報砲',
    normals: [
      {
        id: 'e09_1', name: '窓口の自動印鑑砲塔', element: 'light',
        stats: { hp: 7400, atk: 1680, def: 1480, int: 1580, res: 1420, spd: 920, crt: 22 },
        skills: [{ name: '不備却下スタンプ', kind: 'phys', scope: 'area2', element: 'light', mult: 142, ailment: 'blind', ailmentChance: 0.4 }],
        flavor: '書類の書式ミスを見つけた瞬間に砲撃してくる真鍮製の窓口機。'
      },
      {
        id: 'e09_2', name: '滞納追立ての黒犬機', element: 'dark',
        stats: { hp: 6950, atk: 1850, def: 1320, int: 1180, res: 1260, spd: 1120, crt: 26 },
        skills: [{ name: '利子加算の牙', kind: 'phys', scope: 'single', element: 'dark', mult: 182, ailment: 'bleed', ailmentChance: 0.45 }],
        flavor: '領収書を持たない者をどこまでも嗅ぎ付ける高速猟犬型機械。'
      },
      {
        id: 'e09_3', name: '帳尻合わせの浮遊天秤', element: 'dark',
        stats: { hp: 7200, atk: 1080, def: 1360, int: 1960, res: 1740, spd: 980, crt: 20 },
        skills: [{ name: '資産凍結宣告', kind: 'mag', scope: 'area3', element: 'dark', mult: 128, ailment: 'silence', ailmentChance: 0.4 }],
        flavor: '二枚の金皿を鳴らしながら魔力を吸い上げる無人の監査装置。'
      }
    ],
    boss: {
      id: 'b09', name: '総監査長官・金庫城のバルト', element: 'light',
      stats: { hp: 64000, atk: 2450, def: 2280, int: 2680, res: 2320, spd: 1080, crt: 26 },
      skills: [
        { name: '重税一斉賦課', kind: 'mag', scope: 'all', element: 'light', mult: 148, ailment: 'silence', ailmentChance: 0.35 },
        { name: '金庫扉プレス執行', kind: 'phys', scope: 'single', element: 'none', mult: 240 }
      ],
      flavor: '帝国滅亡の通知を「書式不備」で却下し、三百年もの間ひとりで徴税を続ける巨漢の装甲長官。'
    }
  },
  {
    id: 'd10', order: 10, name: '静止軌道・廃棄衛星墓場', area: '外宇宙デブリ帯',
    recLv: 82, weaknessHint: '闇・風', unlockBy: 'd09',
    durationSec: 116, goldBase: 32000, expBase: 39000,
    mats: ['m10_a', 'm10_b'], books: ['bk_19', 'bk_20'],
    firstClearGold: 64000,
    desc: '歴代文明が打ち上げて捨てた人工衛星と魔導天球儀が帯状に漂う無重力空間。太陽光が眩しく影は漆黒。',
    spots: ['回転する通信衛星', '漂流実験カプセル', '壊れた回収艇', '天球儀の内側', '影になった推進器'],
    trap: '飛来した細かい破片',
    normals: [
      {
        id: 'e10_1', name: '迷子の気象観測衛星', element: 'water',
        stats: { hp: 10400, atk: 2150, def: 1980, int: 2620, res: 2450, spd: 1420, crt: 24 },
        skills: [{ name: '局地豪雨マイクロ波', kind: 'mag', scope: 'all', element: 'water', mult: 136, ailment: 'shock', ailmentChance: 0.4 }],
        flavor: 'もう存在しない大陸の天気予報を今も送信し続ける球体衛星。'
      },
      {
        id: 'e10_2', name: 'デブリ溶接の蟹アーム', element: 'light',
        stats: { hp: 11800, atk: 2740, def: 2380, int: 1480, res: 1950, spd: 1340, crt: 26 },
        skills: [{ name: 'チタン鋏一閃', kind: 'phys', scope: 'area2', element: 'light', mult: 155, ailment: 'bleed', ailmentChance: 0.45 }],
        flavor: '宇宙ゴミを集めて自分の殻を分厚くし続ける無人の解体機。'
      },
      {
        id: 'e10_3', name: '太陽風喰いのガラス翼', element: 'light',
        stats: { hp: 9900, atk: 1720, def: 1860, int: 2880, res: 2620, spd: 1620, crt: 28 },
        skills: [{ name: '乱反射プリズム弾', kind: 'mag', scope: 'area3', element: 'light', mult: 138, ailment: 'blind', ailmentChance: 0.45 }],
        flavor: '割れた太陽光パネルが群れになって鳥のように滑空する現象体。'
      }
    ],
    boss: {
      id: 'b10', name: '静止軌道の老番人・天球機ゼロ', element: 'light',
      stats: { hp: 96000, atk: 3450, def: 3150, int: 3820, res: 3350, spd: 1680, crt: 30 },
      skills: [
        { name: '太陽鏡一斉収束', kind: 'mag', scope: 'all', element: 'light', mult: 158, ailment: 'burn', ailmentChance: 0.45 },
        { name: '衛星落下軌道の直撃', kind: 'phys', scope: 'single', element: 'none', mult: 265 }
      ],
      flavor: '古い時代の魔導天球儀と通信衛星群が重力で合体した巨大構造体。無音の真空で静かに照準を合わせる。'
    }
  },
  {
    id: 'd11', order: 11, name: '【極限】零号炉心・多重境界回廊', area: '極限深層 I',
    recLv: 95, weaknessHint: '水・光・闇', unlockBy: 'd10',
    durationSec: 118, goldBase: 52000, expBase: 64000,
    mats: ['m11_a', 'm11_b'], books: ['bk_21', 'bk_22'],
    firstClearGold: 110000,
    desc: '複数の世界観が物理的に擦れ合って発電している禁断の地下炉心。煉瓦廊下の先に宇宙隔壁と鳥居が重なって見える。',
    spots: ['冷却槽の縁', '空間の継ぎ目', '混ざった備蓄箱', '鳥居の裏の配電室', '煉瓦廊下の行き止まり'],
    trap: '逆流した熱風',
    normals: [
      {
        id: 'e11_1', name: '臨界余熱の炉心守衛', element: 'fire',
        stats: { hp: 18800, atk: 4420, def: 3550, int: 4310, res: 3450, spd: 2650, crt: 32 },
        skills: [{ name: '白熱制御棒なぎ', kind: 'phys', scope: 'area2', element: 'fire', mult: 168, ailment: 'burn', ailmentChance: 0.5 }],
        flavor: '黒鉛装甲の隙間から白い熱気が漏れ出す炉心直属の衛兵。'
      },
      {
        id: 'e11_2', name: '境界擦れの影獣', element: 'dark',
        stats: { hp: 17800, atk: 4650, def: 3250, int: 4390, res: 3650, spd: 3150, crt: 36 },
        skills: [{ name: '輪郭切り裂き', kind: 'phys', scope: 'single', element: 'dark', mult: 210, ailment: 'bleed', ailmentChance: 0.55 }],
        flavor: '中世の狼と工業用ワイヤーが混ざり合った境界線の獣。'
      },
      {
        id: 'e11_3', name: '多重詠唱の演算祭壇', element: 'light',
        stats: { hp: 18100, atk: 3190, def: 3450, int: 5020, res: 4150, spd: 2820, crt: 30 },
        skills: [{ name: '干渉波パルス', kind: 'mag', scope: 'all', element: 'light', mult: 152, ailment: 'silence', ailmentChance: 0.45 }],
        flavor: '石の祭壇に真空管と液晶計器を埋め込んだ異形の術式塔。'
      }
    ],
    boss: {
      id: 'b11', name: '零号炉心監理機・ヘパイストス零', element: 'fire',
      stats: { hp: 188200, atk: 6100, def: 4850, int: 6330, res: 4950, spd: 3350, crt: 38 },
      skills: [
        { name: '炉心安全弁・全開放', kind: 'mag', scope: 'all', element: 'fire', mult: 178, ailment: 'burn', ailmentChance: 0.55 },
        { name: '制御棒パイル直撃', kind: 'phys', scope: 'single', element: 'none', mult: 290, ailment: 'shock', ailmentChance: 0.5 }
      ],
      flavor: 'あらゆる異界の動力を一点で捌く巨大炉心の守護機。極限の熱と圧力が壁を軋ませる。'
    }
  },
  {
    id: 'd12', order: 12, name: '【極限】終端アーカイブ・管理室', area: '極限深層 II',
    recLv: 100, weaknessHint: '光・闇', unlockBy: 'd11',
    durationSec: 120, goldBase: 82000, expBase: 95000,
    mats: ['m12_a', 'm12_b'], books: ['bk_23', 'bk_24'],
    firstClearGold: 200000,
    desc: '全領域の台帳と廃棄記録が静かに保管される最奥の事務室。蛍光灯が一本だけ低く鳴り、最終番人が机の向こうで待っている。',
    spots: ['黒曜の棚', '作業台の万力', '清算済みの金庫', '管理人の私物入れ', '蛍光灯の切れた列'],
    trap: '崩れた書類の山',
    normals: [
      {
        id: 'e12_1', name: '黒塗り検閲ドローン', element: 'dark',
        stats: { hp: 24500, atk: 5350, def: 4850, int: 6150, res: 5650, spd: 4650, crt: 40 },
        skills: [{ name: '記録抹消インク弾', kind: 'mag', scope: 'area3', element: 'dark', mult: 168, ailment: 'blind', ailmentChance: 0.5 }],
        flavor: '許可なく開かれた頁を黒いインクで塗り潰して回る静音巡回機。'
      },
      {
        id: 'e12_2', name: '最終鋼の書庫番卒', element: 'none',
        stats: { hp: 28500, atk: 6250, def: 5850, int: 4150, res: 5150, spd: 4250, crt: 38 },
        skills: [{ name: '境界杭の重打', kind: 'phys', scope: 'single', element: 'none', mult: 235, ailment: 'bleed', ailmentChance: 0.5 }],
        flavor: '装飾一つない最終鋼の甲冑を着た無言の番人。動きに一切の無駄がない。'
      },
      {
        id: 'e12_3', name: '時計仕掛けの裁定天秤', element: 'light',
        stats: { hp: 25200, atk: 4650, def: 5250, int: 6450, res: 5950, spd: 5150, crt: 42 },
        skills: [{ name: '白熱検算レーザー', kind: 'mag', scope: 'all', element: 'light', mult: 168, ailment: 'silence', ailmentChance: 0.45 }],
        flavor: '千の歯車を無音で回しながら侵入者の耐久力を測る精密天秤。'
      }
    ],
    boss: {
      id: 'b12', name: '終端管理人・大台帳の筆頭', element: 'none',
      stats: { hp: 295000, atk: 7450, def: 6650, int: 7650, res: 6850, spd: 5850, crt: 48 },
      skills: [
        { name: '全項目強制精算', kind: 'mag', scope: 'all', element: 'dark', mult: 195, ailment: 'poison', ailmentChance: 0.5 },
        { name: '終端杭打ち・実測', kind: 'phys', scope: 'single', element: 'none', mult: 320, ailment: 'bleed', ailmentChance: 0.55 },
        { name: '白紙差し戻し光線', kind: 'mag', scope: 'area2', element: 'light', mult: 215, ailment: 'silence', ailmentChance: 0.5 }
      ],
      flavor: 'あらゆる時代と世界の備品台帳をひとりで締め続ける最終番人。袖口の擦り切れた仕事着のまま、桁違いの技量を振るう。'
    }
  },
  {
    id: 'd13', order: 13, name: '【極限】失くし物係・無限倉庫', area: '極限深層 III',
    recLv: 100, weaknessHint: '光・炎・闇', unlockBy: 'd12',
    durationSec: 124, goldBase: 125000, expBase: 130000,
    mats: ['m13_a', 'm13_b'], books: ['bk_33', 'bk_34'],
    firstClearGold: 500000,
    desc: 'あらゆる世界で失くされた物が番号順に並ぶ、果てのない倉庫。どこかの棚に、あなたが子供の頃に失くした手袋もある。',
    spots: ['傘だけの通路', '片方だけの靴の棚', '鍵の引き出し', '名前のない手紙箱', '返却窓口の裏'],
    trap: '雪崩れてきた手袋',
    normals: [
      {
        id: 'e13_1', name: '持ち主を待つ傘の列', element: 'wind',
        stats: { hp: 42000, atk: 7200, def: 6200, int: 5600, res: 6000, spd: 6300, crt: 42 },
        skills: [{ name: '一斉に開く', kind: 'phys', scope: 'all', element: 'wind', mult: 150, ailment: 'bleed', ailmentChance: 0.45 }],
        flavor: '何百本もの傘が、雨の匂いのするほうへ少しずつ傾いている。'
      },
      {
        id: 'e13_2', name: '番号札の大蛇', element: 'dark',
        stats: { hp: 46000, atk: 6800, def: 6500, int: 7100, res: 6700, spd: 5700, crt: 40 },
        skills: [{ name: '九桁の巻き締め', kind: 'phys', scope: 'single', element: 'dark', mult: 240, ailment: 'poison', ailmentChance: 0.5 }],
        flavor: '引換番号の紙札が一本につながったもの。尻尾の番号はまだ増えている。'
      },
      {
        id: 'e13_3', name: '鍵束の番人', element: 'light',
        stats: { hp: 44000, atk: 5600, def: 6700, int: 7500, res: 7000, spd: 5900, crt: 44 },
        skills: [{ name: '総当たりの閃き', kind: 'mag', scope: 'area3', element: 'light', mult: 172, ailment: 'silence', ailmentChance: 0.45 }],
        flavor: '合う扉を探して鍵を鳴らし続ける。人の胸にも試そうとする。'
      }
    ],
    boss: {
      id: 'b13', name: '遺失物係長・千手の棚卸し', element: 'dark',
      stats: { hp: 640000, atk: 8900, def: 8000, int: 8900, res: 8000, spd: 6600, crt: 48 },
      skills: [
        { name: '未分類につき保留', kind: 'mag', scope: 'all', element: 'dark', mult: 198, ailment: 'silence', ailmentChance: 0.45 },
        { name: '千手の仕分け', kind: 'phys', scope: 'area3', element: 'dark', mult: 235, ailment: 'bleed', ailmentChance: 0.5 },
        { name: '保管期限の宣告', kind: 'mag', scope: 'single', element: 'none', mult: 330 }
      ],
      flavor: '腕の数だけ仕事を引き受けてきた窓口の主。返却には本人確認と、それなりの腕前を求める。'
    }
  }
]);

/* 「3.」 for the main road, 「寄2.」 for a side route */
export function dungeonLabel(d) {
  return `${d.side ? '寄' : ''}${d.order}. ${d.name}`;
}

export const DUNGEON_BY_ID = new Map(DUNGEONS.map((d) => [d.id, d]));

export const ENEMY_BY_ID = new Map();
for (const d of DUNGEONS) {
  for (const n of d.normals) ENEMY_BY_ID.set(n.id, { ...n, isBoss: false, dungeonId: d.id, dungeonName: d.name });
  ENEMY_BY_ID.set(d.boss.id, { ...d.boss, isBoss: true, dungeonId: d.id, dungeonName: d.name });
}
