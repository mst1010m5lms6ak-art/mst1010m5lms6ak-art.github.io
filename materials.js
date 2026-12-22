'use strict';

import { deepFreeze } from '../security.js';

/* 24 Materials (2 per dungeon x 12 dungeons) */
export const MATERIALS = deepFreeze([
  { id: 'm01_a', name: '割れたマネキン樹脂', tier: 1,  dungeonId: 'd01', desc: '無人モールの陳列棚から剥がれた硬質プラスチック。' },
  { id: 'm01_b', name: '非常灯の鉛蓄電池',   tier: 1,  dungeonId: 'd01', desc: 'まだ微弱な電圧が残っている古い非常用バッテリー。' },
  { id: 'm02_a', name: '高圧銅線束',         tier: 2,  dungeonId: 'd02', desc: '廃線トンネルの壁から引き抜いた太い被覆銅線。' },
  { id: 'm02_b', name: '封魔絶縁テープ',     tier: 2,  dungeonId: 'd02', desc: '保守員が魔導ケーブル補修に使っていた黒テープ。' },
  { id: 'm03_a', name: '赤熱コークス塊',     tier: 3,  dungeonId: 'd03', desc: '採掘坑のボイラー室に残っていた高火力燃料。' },
  { id: 'm03_b', name: '鍛造真鍮バルブ',     tier: 3,  dungeonId: 'd03', desc: '高圧蒸気を止め続けてきた頑丈な真鍮製ハンドル。' },
  { id: 'm04_a', name: '滅菌ガラスアンプル', tier: 4,  dungeonId: 'd04', desc: '薬液の詰まった厚手の医療用ガラス管。' },
  { id: 'm04_b', name: '防湿亜麻包帯',       tier: 4,  dungeonId: 'd04', desc: '湿原の黴を寄せ付けない薬草染めの布地。' },
  { id: 'm05_a', name: '金メッキ基板片',     tier: 5,  dungeonId: 'd05', desc: '旧サーバー市場の露店で山積みにされた演算基板。' },
  { id: 'm05_b', name: '光学繊維ケーブル',   tier: 5,  dungeonId: 'd05', desc: '魔力も電気信号も通す細いガラス繊維の束。' },
  { id: 'm06_a', name: '羊皮紙の禁書断片',   tier: 6,  dungeonId: 'd06', desc: '端が焦げているが術式の記述だけ鮮明に残る頁。' },
  { id: 'm06_b', name: '銀鋲打ちの鉄板',     tier: 6,  dungeonId: 'd06', desc: '大聖堂の地下扉から外した魔除け銀鋲入りの鋼。' },
  { id: 'm07_a', name: '炭素繊維ワイヤー',   tier: 7,  dungeonId: 'd07', desc: '軌道エレベーターの吊り索に使われる極強靭な索。' },
  { id: 'm07_b', name: '耐熱セラミック片',   tier: 7,  dungeonId: 'd07', desc: '大気圏摩擦に耐える白い耐熱タイルの欠片。' },
  { id: 'm08_a', name: '深海耐圧鋼板',       tier: 8,  dungeonId: 'd08', desc: '沈没船の機関室を守り抜いた分厚い防錆鋼。' },
  { id: 'm08_b', name: '極低温冷媒ボンベ',   tier: 8,  dungeonId: 'd08', desc: '触れるだけで霜が降りる密閉アンモニア容器。' },
  { id: 'm09_a', name: '帝政金貨の鋳塊',     tier: 9,  dungeonId: 'd09', desc: '空中徴税局の金庫に眠っていた高純度合金塊。' },
  { id: 'm09_b', name: '検閲官の封蝋印',     tier: 9,  dungeonId: 'd09', desc: '魔力障壁を強制解除する刻印入りの重い朱蝋。' },
  { id: 'm10_a', name: '軌道衛星の太陽翼',   tier: 10, dungeonId: 'd10', desc: '宇宙空間で光を吸い続けてきた高効率受光パネル。' },
  { id: 'm10_b', name: '無重力結晶合金',     tier: 10, dungeonId: 'd10', desc: '真空中で結晶化した気泡ゼロの軽量金属。' },
  { id: 'm11_a', name: '零号炉心の制御棒',   tier: 11, dungeonId: 'd11', desc: '多重境界の臨界出力を抑え込む黒鉛複合棒。' },
  { id: 'm11_b', name: '境界歪みの焼結石',   tier: 11, dungeonId: 'd11', desc: '物理法則が擦れ合って固まった濃い緑黒の鉱石。' },
  { id: 'm12_a', name: '終端台帳の金属綴',   tier: 12, dungeonId: 'd12', desc: 'あらゆる記録を束ねる管理室の黒曜金具。' },
  { id: 'm12_b', name: '原初の刻印インゴット', tier: 12, dungeonId: 'd12', desc: '世界の境界線を打ち抜くために鋳造された最終鋼。' }
]);

export const MATERIAL_BY_ID = new Map(MATERIALS.map((m) => [m.id, m]));

/* =========================================================
   24 Skill Book Archetypes (2 per dungeon x 12 dungeons)
   Slot 10 (Lv.100) is fixed to finalSkillId.
   Slots 1-9 (Lv.10-90) are randomly rolled on drop:
   5 Passives (Lv.10,30,50,70,90) + 4 Actives (Lv.20,40,60,80).
   ========================================================= */
export const BOOK_ARCHETYPES = deepFreeze([
  { id: 'bk_01', name: '商業施設防災マニュアル', dungeonId: 'd01', finalSkillId: 'fa_mall_shutter',  sellGold: 420 },
  { id: 'bk_02', name: '深夜搬入トラック日誌',   dungeonId: 'd01', finalSkillId: 'fa_cart_ram',      sellGold: 460 },
  { id: 'bk_03', name: '環状線高圧配電教本',     dungeonId: 'd02', finalSkillId: 'fa_third_rail',    sellGold: 620 },
  { id: 'bk_04', name: 'トンネル掘削現場手帳',   dungeonId: 'd02', finalSkillId: 'fa_tunnel_pierce', sellGold: 650 },
  { id: 'bk_05', name: '第七縦穴・炉心管理簿',   dungeonId: 'd03', finalSkillId: 'fa_slag_furnace',  sellGold: 850 },
  { id: 'bk_06', name: '蒸気重機整備要綱',       dungeonId: 'd03', finalSkillId: 'fa_piston_hammer', sellGold: 880 },
  { id: 'bk_07', name: '隔離病棟トリアージ帳',   dungeonId: 'd04', finalSkillId: 'fa_triage_all',    sellGold: 1120 },
  { id: 'bk_08', name: '廃液処理と劇薬調合録',   dungeonId: 'd04', finalSkillId: 'fa_toxin_mist',    sellGold: 1150 },
  { id: 'bk_09', name: '旧電脳市場の配線図集',   dungeonId: 'd05', finalSkillId: 'fa_root_override', sellGold: 1450 },
  { id: 'bk_10', name: '液冷サーバー保守記録',   dungeonId: 'd05', finalSkillId: 'fa_cool_cascade',  sellGold: 1480 },
  { id: 'bk_11', name: '地下書庫の禁書焼却令',   dungeonId: 'd06', finalSkillId: 'fa_censor_light',  sellGold: 1850 },
  { id: 'bk_12', name: '大聖堂鐘楼の号令譜',     dungeonId: 'd06', finalSkillId: 'fa_bell_toll',     sellGold: 1900 },
  { id: 'bk_13', name: '高軌道貨物荷役規定',     dungeonId: 'd07', finalSkillId: 'fa_orbital_drop',  sellGold: 2350 },
  { id: 'bk_14', name: '船外減圧作業チェック表', dungeonId: 'd07', finalSkillId: 'fa_vac_vent',      sellGold: 2400 },
  { id: 'bk_15', name: '冷凍機関室・冷却配管図', dungeonId: 'd08', finalSkillId: 'fa_cryo_lance',    sellGold: 2950 },
  { id: 'bk_16', name: '沈没船隔壁閉鎖マニュアル', dungeonId: 'd08', finalSkillId: 'fa_hull_breach', sellGold: 3000 },
  { id: 'bk_17', name: '帝政強制徴収執行令',     dungeonId: 'd09', finalSkillId: 'fa_audit_seal',    sellGold: 3650 },
  { id: 'bk_18', name: '儀礼砲兵隊の操典',       dungeonId: 'd09', finalSkillId: 'fa_gilded_volley', sellGold: 3750 },
  { id: 'bk_19', name: '静止衛星・集光運用書',   dungeonId: 'd10', finalSkillId: 'fa_solar_mirror',  sellGold: 4500 },
  { id: 'bk_20', name: 'デブリ回収船の航海記',   dungeonId: 'd10', finalSkillId: 'fa_debris_storm',  sellGold: 4600 },
  { id: 'bk_21', name: '零号炉心臨界運転記録',   dungeonId: 'd11', finalSkillId: 'fa_reactor_vent',  sellGold: 5800 },
  { id: 'bk_22', name: '多重境界防衛要塞教本',   dungeonId: 'd11', finalSkillId: 'fa_iron_bastion',  sellGold: 5900 },
  { id: 'bk_23', name: '管理室・黒塗り検閲台帳', dungeonId: 'd12', finalSkillId: 'fa_archive_erase', sellGold: 7200 },
  { id: 'bk_24', name: '終端杭打ち工事仕様書',   dungeonId: 'd12', finalSkillId: 'fa_final_verdict', sellGold: 7500 }
]);

export const BOOK_ARCHETYPE_BY_ID = new Map(BOOK_ARCHETYPES.map((b) => [b.id, b]));
