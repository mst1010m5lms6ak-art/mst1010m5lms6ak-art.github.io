'use strict';

import { deepFreeze } from '../security.js';
import { DUNGEONS, ENEMY_BY_ID } from './dungeons.js';
import { ADVENTURERS } from './adventurers.js';
import { EQUIPMENT } from './equipment.js';

/* One-time goals. They are checked when a squad's haul is claimed and pay out on the spot.
   `kind` picks the counter below, `arg` narrows it down. Nothing here expires or resets. */
export const GOALS = deepFreeze([
  { id: 'g_disp_1',   name: '初日の戸締まり',       kind: 'dispatch', need: 1,     gold: 300,    text: '部隊を1回派遣する' },
  { id: 'g_disp_2',   name: '靴底の張り替え',       kind: 'dispatch', need: 50,    gold: 5000,   text: '部隊を50回派遣する' },
  { id: 'g_disp_3',   name: '擦り切れた出張簿',     kind: 'dispatch', need: 300,   gold: 60000,  text: '部隊を300回派遣する' },
  { id: 'g_disp_4',   name: '受付窓口の主',         kind: 'dispatch', need: 1000,  gold: 400000, text: '部隊を1,000回派遣する' },
  { id: 'g_d01',      name: '閉店後の買い物客',     kind: 'clear', arg: 'd01', need: 1,  gold: 400,    text: '1. 深夜の無人ショッピングモールを踏破' },
  { id: 'g_d03',      name: '縦穴の底の缶コーヒー', kind: 'clear', arg: 'd03', need: 1,  gold: 1800,   text: '3. 蒸気採掘坑・第七縦穴を踏破' },
  { id: 'g_d06',      name: '返却期限は三百年前',   kind: 'clear', arg: 'd06', need: 1,  gold: 8000,   text: '6. 赤錆びた大聖堂の地下書庫を踏破' },
  { id: 'g_d08',      name: '沈んだ船の乗船名簿',   kind: 'clear', arg: 'd08', need: 1,  gold: 20000,  text: '8. 沈没豪華客船・冷凍機関室を踏破' },
  { id: 'g_d10',      name: '一番遠い粗大ゴミ',     kind: 'clear', arg: 'd10', need: 1,  gold: 50000,  text: '10. 静止軌道・廃棄衛星墓場を踏破' },
  { id: 'g_d12',      name: '台帳の最終頁',         kind: 'clear', arg: 'd12', need: 1,  gold: 180000, text: '12. 終端アーカイブ・管理室を踏破' },
  { id: 'g_d13',      name: '引き取り人の署名',     kind: 'clear', arg: 'd13', need: 1,  gold: 500000, text: '13. 失くし物係・無限倉庫を踏破' },
  { id: 'g_side_1',   name: '回り道の湯上がり',     kind: 'side',  need: 1,    gold: 1500,   text: '寄り道をどこか1か所踏破する' },
  { id: 'g_side_4',   name: '地図の余白を埋める',   kind: 'side',  need: 4,    gold: 60000,  text: '寄り道を4か所すべて踏破する' },
  { id: 'g_all',      name: '全線走破',             kind: 'allClear', need: DUNGEONS.length, gold: 800000, text: '行き先をすべて踏破する' },
  { id: 'g_hire_8',   name: '長机がもう一つ要る',   kind: 'hire',  need: 8,    gold: 4000,   text: '冒険者を8人そろえる' },
  { id: 'g_hire_16',  name: '名札の予備が尽きた',   kind: 'hire',  need: 16,   gold: 40000,  text: '冒険者を16人そろえる' },
  { id: 'g_hire_all', name: '全員分の湯呑み',       kind: 'hire',  need: ADVENTURERS.length, gold: 300000, text: '冒険者を全員雇う' },
  { id: 'g_lv_50',    name: '現場で一目置かれる',   kind: 'level', need: 50,   gold: 15000,  text: '誰か1人をLv.50にする' },
  { id: 'g_lv_100',   name: '背中で語る',           kind: 'level', need: 100,  gold: 100000, text: '誰か1人をLv.100にする' },
  { id: 'g_lv_team',  name: '四人とも古株',         kind: 'maxed', need: 4,    gold: 250000, text: '4人をLv.100にする' },
  { id: 'g_awk',      name: '五度目の目覚まし',     kind: 'awaken', need: 5,   gold: 60000,  text: '誰か1人を覚醒5にする' },
  { id: 'g_skill',    name: '十年かかった一振り',   kind: 'skill', need: 10,   gold: 40000,  text: '誰か1人の固有技をLv.10にする' },
  { id: 'g_craft_5',  name: '釘の頭がそろう',       kind: 'craft', need: 5,    gold: 1500,   text: '装備を5個製造する' },
  { id: 'g_craft_50', name: '火の落ちない工房',     kind: 'craft', need: 50,   gold: 50000,  text: '装備を50個製造する' },
  { id: 'g_gear_40',  name: '鍵のかかる道具棚',     kind: 'gear',  need: 40,   gold: 80000,  text: '装備を40種そろえる' },
  { id: 'g_gear_all', name: '棚卸し、異状なし',     kind: 'gear',  need: EQUIPMENT.length, gold: 700000, text: '装備を全種そろえる' },
  { id: 'g_kill_1',   name: '箒とちりとり',         kind: 'kill',  need: 100,  gold: 2000,   text: '敵を100体倒す' },
  { id: 'g_kill_2',   name: '片付かない現場',       kind: 'kill',  need: 2000, gold: 60000,  text: '敵を2,000体倒す' },
  { id: 'g_kill_3',   name: '産廃処理の表彰状',     kind: 'kill',  need: 10000, gold: 400000, text: '敵を10,000体倒す' },
  { id: 'g_seen',     name: '顔見知りだらけ',       kind: 'seen',  need: ENEMY_BY_ID.size, gold: 300000, text: '敵とボスを全種倒す' },
  { id: 'g_elite_1',  name: '規格外の相手',         kind: 'elite', need: 1,    gold: 1200,   text: '強個体を1体倒す' },
  { id: 'g_elite_2',  name: '大物台帳',             kind: 'elite', need: 50,   gold: 90000,  text: '強個体を50体倒す' },
  { id: 'g_elite_3',  name: '壁に飾る場所がない',   kind: 'elite', need: 200,  gold: 400000, text: '強個体を200体倒す' },
  { id: 'g_book_1',   name: '拾い読み',             kind: 'book',  need: 10,   gold: 2500,   text: 'スキル書を10冊手に入れる' },
  { id: 'g_book_2',   name: '床が抜けそうな本棚',   kind: 'book',  need: 300,  gold: 120000, text: 'スキル書を300冊手に入れる' },
  { id: 'g_refine',   name: '捨てる物などない',     kind: 'refine', need: 20,  gold: 20000,  text: '素材を20回精錬する' }
]);

const maxOf = (state, key) => Math.max(0, ...Object.values(state.adventurers).map((a) => a[key]));

const COUNTERS = Object.freeze({
  dispatch: (s) => s.stats.totalDispatches,
  clear: (s, g) => s.clearedDungeons[g.arg] || 0,
  side: (s) => DUNGEONS.filter((d) => d.side && s.clearedDungeons[d.id] > 0).length,
  allClear: (s) => DUNGEONS.filter((d) => s.clearedDungeons[d.id] > 0).length,
  hire: (s) => Object.keys(s.adventurers).length,
  level: (s) => maxOf(s, 'level'),
  maxed: (s) => Object.values(s.adventurers).filter((a) => a.level >= 100).length,
  awaken: (s) => maxOf(s, 'awaken'),
  skill: (s) => maxOf(s, 'skillLv'),
  craft: (s) => s.stats.totalCrafts,
  gear: (s) => Object.keys(s.equipmentOwned).length,
  kill: (s) => Object.values(s.kills).reduce((a, b) => a + b, 0),
  seen: (s) => Object.keys(s.kills).length,
  elite: (s) => s.stats.eliteKills,
  book: (s) => s.stats.totalBooksObtained,
  refine: (s) => s.stats.totalRefines
});

export function goalProgress(goal, state) {
  return Math.min(goal.need, COUNTERS[goal.kind](state, goal));
}

export const GOAL_BY_ID = new Map(GOALS.map((g) => [g.id, g]));
