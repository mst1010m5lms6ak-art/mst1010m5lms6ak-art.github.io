'use strict';

import { deepFreeze } from '../security.js';

/* =========================================================
   12 Mixed-Worldview Dungeons (10 Main + 2 Extreme Endgame)
   - Non-WAVE random exploration events (90-120s per run)
   - Normal encounters: 1-4 enemies
   - Standalone Boss: appears exactly ONCE near end of run
   - 36 Normal Enemies + 12 Standalone Bosses = 48 Entries
   ========================================================= */
export const DUNGEONS = deepFreeze([
  {
    id: 'd01', order: 1, name: '深夜の無人ショッピングモール', area: '旧商業区画',
    recLv: 1, weaknessHint: '炎・光', unlockBy: null,
    durationSec: 94, goldBase: 520, expBase: 190,
    mats: ['m01_a', 'm01_b'], books: ['bk_01', 'bk_02'],
    firstClearGold: 900,
    desc: 'シャッターが半分閉まったまま営業終了した巨大商業施設。非常灯の下でマネキンと警備人形が巡回している。',
    events: [
      '閉店した惣菜売場の裏から使えそうな部品を拾い上げた。',
      '止まったエスカレーターの隙間から硬貨と資材を回収した。',
      '防災センターの机の引き出しを漁って備品を確保した。'
    ],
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
    events: [
      '錆びた配電盤をこじ開け、使えそうな高圧銅線を束ねた。',
      '忘れ物保管所の棚から古びた封魔テープと小銭を見つけた。',
      '停車したままの旧型車両の座席下から資材を回収した。'
    ],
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
  },
  {
    id: 'd03', order: 3, name: '蒸気採掘坑・第七縦穴', area: '赤鉄工業層',
    recLv: 16, weaknessHint: '水・風', unlockBy: 'd02',
    durationSec: 102, goldBase: 1720, expBase: 980,
    mats: ['m03_a', 'm03_b'], books: ['bk_05', 'bk_06'],
    firstClearGold: 3200,
    desc: '魔導蒸気ボイラーで稼働していた大深度鉱山。熱気が立ち込め、無人になった今も削岩機が勝手に動いている。',
    events: [
      '冷えかけた溶鉱炉の脇から良質な赤熱コークスをかき集めた。',
      '脱線したトロッコの荷台から鍛造真鍮バルブを外して確保した。',
      '坑道の見張り小屋に置かれた賃金袋を回収した。'
    ],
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
    events: [
      '施錠の外れた調剤棚から未開封の滅菌アンプルを回収した。',
      '倉庫の乾いた木箱から防湿亜麻包帯の束を見つけ出した。',
      '受付カウンターの金庫に眠っていた現金を回収した。'
    ],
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
  },
  {
    id: 'd05', order: 5, name: '電脳裏路地・旧サーバー市場', area: 'ネオン外れの下層',
    recLv: 33, weaknessHint: '闇・炎・水', unlockBy: 'd04',
    durationSec: 106, goldBase: 4400, expBase: 3450,
    mats: ['m05_a', 'm05_b'], books: ['bk_09', 'bk_10'],
    firstClearGold: 8200,
    desc: '違法回線と魔導演算機が露店のように積み上がる雨の地下市場。廃棄された防犯プログラムが密売人ごと縄張りを守る。',
    events: [
      '潰れたジャンク屋のコンテナから金メッキ基板片を回収した。',
      '天井から垂れ下がった光学繊維ケーブルを綺麗に切り出した。',
      '暗号端末のキャッシュ残高を紙幣に換えて懐へ収めた。'
    ],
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
    events: [
      '崩れた書棚の下から傷みの少ない羊皮紙の禁書断片を拾った。',
      '傾いた地下扉の蝶番から銀鋲打ちの鉄板を取り外した。',
      '古い寄進箱の底に残っていた銀貨をまとめて回収した。'
    ],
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
  },
  {
    id: 'd07', order: 7, name: '軌道エレベーター旧貨物層', area: '成層圏昇降塔',
    recLv: 52, weaknessHint: '炎・水・風', unlockBy: 'd06',
    durationSec: 110, goldBase: 9800, expBase: 9600,
    mats: ['m07_a', 'm07_b'], books: ['bk_13', 'bk_14'],
    firstClearGold: 19000,
    desc: '高度三万メートルで停止した旧世代の巨大貨物昇降室。気圧低下警報が静かに点滅し、検疫ドローンが巡回している。',
    events: [
      '断線した吊り上げ機構から強靭な炭素繊維ワイヤーを巻き取った。',
      '耐熱コンテナの破損箇所から耐熱セラミック片を剥ぎ取った。',
      '無人税関の保管庫から輸送保険金の札束を確保した。'
    ],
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
    events: [
      '閉じたままの隔壁から分厚い深海耐圧鋼板を切り出した。',
      '冷凍倉の配管ラックから極低温冷媒ボンベを取り外した。',
      '沈んだ一等客室の金庫から濡れていない金貨を回収した。'
    ],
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
  },
  {
    id: 'd09', order: 9, name: '帝政残党の空中徴税局', area: '浮遊官庁街',
    recLv: 72, weaknessHint: '闇・光', unlockBy: 'd08',
    durationSec: 114, goldBase: 21500, expBase: 24800,
    mats: ['m09_a', 'm09_b'], books: ['bk_17', 'bk_18'],
    firstClearGold: 42000,
    desc: '雲海の上に浮かぶ滅亡帝国の税務本庁。書類の山と金庫室を、今も融通の利かない官僚兵器が守り続けている。',
    events: [
      '崩れかけた国庫棚から重い帝政金貨の鋳塊を運び出した。',
      '監査室の机から検閲官の封蝋印をまとめて確保した。',
      '未処理の税収袋からそのまま使える通貨を抜き取った。'
    ],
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
    events: [
      '緩やかに回転する旧通信衛星から太陽翼パネルを取り外した。',
      '漂流中の実験カプセルから無重力結晶合金を回収した。',
      '破損した回収艇の積荷から高値で売れる希少部品を拾った。'
    ],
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
    events: [
      '冷却槽の縁から抜き取られた零号炉心の制御棒を確保した。',
      '空間の継ぎ目に固まっていた境界歪みの焼結石を叩き割って拾った。',
      '異界の紙幣と金貨が混ざった備蓄箱を丸ごと回収した。'
    ],
    normals: [
      {
        id: 'e11_1', name: '臨界余熱の炉心守衛', element: 'fire',
        stats: { hp: 16800, atk: 3950, def: 3550, int: 3850, res: 3450, spd: 2650, crt: 32 },
        skills: [{ name: '白熱制御棒なぎ', kind: 'phys', scope: 'area2', element: 'fire', mult: 168, ailment: 'burn', ailmentChance: 0.5 }],
        flavor: '黒鉛装甲の隙間から白い熱気が漏れ出す炉心直属の衛兵。'
      },
      {
        id: 'e11_2', name: '境界擦れの影獣', element: 'dark',
        stats: { hp: 15900, atk: 4150, def: 3250, int: 3920, res: 3650, spd: 3150, crt: 36 },
        skills: [{ name: '輪郭切り裂き', kind: 'phys', scope: 'single', element: 'dark', mult: 210, ailment: 'bleed', ailmentChance: 0.55 }],
        flavor: '中世の狼と工業用ワイヤーが混ざり合った境界線の獣。'
      },
      {
        id: 'e11_3', name: '多重詠唱の演算祭壇', element: 'light',
        stats: { hp: 16200, atk: 2850, def: 3450, int: 4480, res: 4150, spd: 2820, crt: 30 },
        skills: [{ name: '干渉波パルス', kind: 'mag', scope: 'all', element: 'light', mult: 152, ailment: 'silence', ailmentChance: 0.45 }],
        flavor: '石の祭壇に真空管と液晶計器を埋め込んだ異形の術式塔。'
      }
    ],
    boss: {
      id: 'b11', name: '零号炉心監理機・ヘパイストス零', element: 'fire',
      stats: { hp: 168000, atk: 5450, def: 4850, int: 5650, res: 4950, spd: 3350, crt: 38 },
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
    events: [
      '黒曜の棚から誰も触れなかった終端台帳の金属綴を外して確保した。',
      '作業台の万力に挟まれたままの原初の刻印インゴットを回収した。',
      '清算済み金庫の端から莫大な報酬資金を袋詰めにした。'
    ],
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
  }
]);

export const DUNGEON_BY_ID = new Map(DUNGEONS.map((d) => [d.id, d]));

export const ENEMY_BY_ID = new Map();
for (const d of DUNGEONS) {
  for (const n of d.normals) ENEMY_BY_ID.set(n.id, { ...n, isBoss: false, dungeonId: d.id, dungeonName: d.name });
  ENEMY_BY_ID.set(d.boss.id, { ...d.boss, isBoss: true, dungeonId: d.id, dungeonName: d.name });
}
