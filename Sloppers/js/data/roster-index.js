window.Sloppers.define("data/roster-index", function (get) {
  "use strict";

  const C = get("data/constants");
  const ALL_LIST = []
    .concat(get("data/roster-n"))
    .concat(get("data/roster-r"))
    .concat(get("data/roster-sr"))
    .concat(get("data/roster-ssr"))
    .concat(get("data/roster-ur"))
    .concat(get("data/roster-lr"))
    .concat(get("data/roster-mr"));

  const BY_ID = Object.create(null);
  const VALID_ID_MAP = Object.create(null);

  for (let i = 0; i < ALL_LIST.length; i++) {
    const ch = ALL_LIST[i];
    BY_ID[ch.id] = ch;
    VALID_ID_MAP[ch.id] = true;
  }

  // クラス・種族・属性・キャラ間の編成シナジー定義
  const SYNERGIES = Object.freeze([
    { id: "syn_knight_priest", name: "鉄壁看護ライン", cond: { classes: ["knight", "priest"] }, desc: "ナイト＋プリースト編成：全員DEF・RES+12%", bonus: { defPct: 12, resPct: 12 } },
    { id: "syn_double_front",  name: "前衛突破陣",     cond: { classes: ["knight", "warrior"] }, desc: "ナイト＋ウォリアー編成：全員ATK+10%・HP+8%", bonus: { atkPct: 10, hpPct: 8 } },
    { id: "syn_speed_hunt",    name: "高速狩猟連携",   cond: { classes: ["assassin", "archer"] }, desc: "アサシン＋アーチャー編成：全員SPD+8%・会心率+8%", bonus: { spdPct: 8, crit: 8 } },
    { id: "syn_tech_magic",    name: "魔導工学回路",   cond: { classes: ["mechanic", "wizard"] }, desc: "メカニック＋ウィザード編成：全員INT+14%・BREAK効率+10%", bonus: { intPct: 14, breakEff: 10 } },
    { id: "syn_race_human",    name: "現場連携(人間2+)", cond: { race: "human", count: 2 }, desc: "人間2体以上：全員ATK・INT+8%・SPD+5%", bonus: { atkPct: 8, intPct: 8, spdPct: 5 } },
    { id: "syn_race_dragon",   name: "古竜共鳴(竜2+)",   cond: { race: "dragon", count: 2 }, desc: "竜2体以上：全員HP+12%・DEF+10%", bonus: { hpPct: 12, defPct: 10 } },
    { id: "syn_race_god",      name: "神域加護(神2+)",   cond: { race: "god", count: 2 }, desc: "神2体以上：全員INT+10%・RES+12%", bonus: { intPct: 10, resPct: 12 } },
    { id: "syn_race_monster",  name: "猛進群(魔物2+)",   cond: { race: "monster", count: 2 }, desc: "魔物2体以上：全員ATK+12%・会心ダメ+12%", bonus: { atkPct: 12, cdmg: 12 } },
    { id: "syn_race_fairy",    name: "風精律動(妖精2+)", cond: { race: "fairy", count: 2 }, desc: "妖精2体以上：全員SPD+10%・回避+10", bonus: { spdPct: 10, eva: 10 } },
    { id: "syn_race_beast",    name: "野性包囲(獣2+)",   cond: { race: "beast", count: 2 }, desc: "獣2体以上：全員BREAK効率+14%・会心率+6%", bonus: { breakEff: 14, crit: 6 } },
    { id: "syn_race_machine",  name: "機体同期(機械2+)", cond: { race: "machine", count: 2 }, desc: "機械2体以上：全員DEF+10%・命中+12", bonus: { defPct: 10, acc: 12 } },
    { id: "syn_el_fire",       name: "炎属性共鳴(2+)",   cond: { element: "fire", count: 2 }, desc: "炎2体以上：全員ATK+10%", bonus: { atkPct: 10 } },
    { id: "syn_el_water",      name: "水属性共鳴(2+)",   cond: { element: "water", count: 2 }, desc: "水2体以上：全員RES+12%・HP+8%", bonus: { resPct: 12, hpPct: 8 } },
    { id: "syn_el_wind",       name: "風属性共鳴(2+)",   cond: { element: "wind", count: 2 }, desc: "風2体以上：全員SPD+10%", bonus: { spdPct: 10 } },
    { id: "syn_el_light",      name: "光属性共鳴(2+)",   cond: { element: "light", count: 2 }, desc: "光2体以上：全員会心率+10%・命中+10", bonus: { crit: 10, acc: 10 } },
    { id: "syn_el_dark",       name: "闇属性共鳴(2+)",   cond: { element: "dark", count: 2 }, desc: "闇2体以上：全員会心ダメ+18%", bonus: { cdmg: 18 } },
    { id: "syn_el_void",       name: "無属性共鳴(2+)",   cond: { element: "void", count: 2 }, desc: "無2体以上：全員HP・ATK・DEF・INT・RES+6%", bonus: { hpPct: 6, atkPct: 6, defPct: 6, intPct: 6, resPct: 6 } },
    { id: "syn_pair_furnace",  name: "高炉コンビ",       cond: { chars: ["c_n_01", "c_mr_04"] }, desc: "タカギ＋オウガ：全員DEF+15%・BREAK効率+12%", bonus: { defPct: 15, breakEff: 12 } },
    { id: "syn_pair_archive",  name: "書庫修復班",       cond: { chars: ["c_r_02", "c_lr_05"] }, desc: "ルノ＋アヤメ：全員INT+14%・RES+14%", bonus: { intPct: 14, resPct: 14 } },
    { id: "syn_pair_orbit",    name: "軌道管制ライン",   cond: { chars: ["c_lr_03", "c_mr_01"] }, desc: "04式＋V-00：全員ATK+12%・BREAK効率+18%", bonus: { atkPct: 12, breakEff: 18 } },
    { id: "syn_pair_alley",    name: "路地裏商売仲間",   cond: { chars: ["c_ssr_01", "c_ssr_08"] }, desc: "ミオ＋クロベエ：全員SPD+10%・会心ダメ+16%", bonus: { spdPct: 10, cdmg: 16 } }
  ]);

  function evaluateSynergies(charIds) {
    const active = [];
    const total = { hpPct: 0, atkPct: 0, defPct: 0, intPct: 0, resPct: 0, spdPct: 0, crit: 0, cdmg: 0, acc: 0, eva: 0, breakEff: 0 };
    const clsMap = Object.create(null);
    const raceMap = Object.create(null);
    const elMap = Object.create(null);
    const idMap = Object.create(null);

    for (let i = 0; i < charIds.length; i++) {
      const cid = charIds[i];
      const ch = cid ? BY_ID[cid] : null;
      if (!ch) continue;
      idMap[cid] = true;
      clsMap[ch.cls] = (clsMap[ch.cls] || 0) + 1;
      raceMap[ch.race] = (raceMap[ch.race] || 0) + 1;
      elMap[ch.element] = (elMap[ch.element] || 0) + 1;
    }

    for (let i = 0; i < SYNERGIES.length; i++) {
      const s = SYNERGIES[i];
      const cond = s.cond;
      let ok = true;
      if (cond.classes) {
        for (let j = 0; j < cond.classes.length; j++) {
          if (!clsMap[cond.classes[j]]) { ok = false; break; }
        }
      } else if (cond.race) {
        ok = (raceMap[cond.race] || 0) >= (cond.count || 2);
      } else if (cond.element) {
        ok = (elMap[cond.element] || 0) >= (cond.count || 2);
      } else if (cond.chars) {
        for (let j = 0; j < cond.chars.length; j++) {
          if (!idMap[cond.chars[j]]) { ok = false; break; }
        }
      }
      if (ok) {
        active.push(s);
        const bk = Object.keys(s.bonus);
        for (let k = 0; k < bk.length; k++) {
          total[bk[k]] = (total[bk[k]] || 0) + s.bonus[bk[k]];
        }
      }
    }
    return { active: active, bonus: total };
  }

  function formatSkillSummary(skill, lv) {
    const scale = 1 + ((lv || 1) - 1) * 0.08;
    const typeLabel = skill.dmgType === "heal" ? "回復" : (skill.dmgType === "mag" ? "魔法" : "物理");
    const targetMap = { single: "単体", splash: "範囲", all: "全体", self: "自身", ally: "味方単体", allies: "味方全体" };
    const tgtLabel = targetMap[skill.target] || "単体";
    const head = "[" + typeLabel + "/" + tgtLabel + "/CT" + skill.ct + "]";
    const parts = [];

    if (skill.dmgType === "heal") {
      if (skill.mult > 0) parts.push("HP" + Math.round(skill.mult * scale * 100) + "%回復");
    } else if (skill.mult > 0) {
      const st = skill.dmgType === "mag" ? "INT" : "ATK";
      parts.push(st + " " + Math.round(skill.mult * scale * 100) + "%");
    }
    if (skill.taunt) parts.push("挑発(" + skill.taunt + "T)");
    if (skill.shieldPct) parts.push("シールド" + Math.round(skill.shieldPct * scale) + "%");
    if (skill.cleanse) parts.push("異常" + skill.cleanse + "解除");
    if (skill.regen) parts.push("継続回復(" + skill.regen + "T)");
    if (skill.revive) parts.push("蘇生(HP" + Math.round(skill.revive * 100) + "%)");
    if (skill.buffs) {
      for (let i = 0; i < skill.buffs.length; i++) {
        const b = skill.buffs[i];
        parts.push((C.STAT_LABELS[b.stat] || b.stat) + "+" + Math.round(b.pct * (1 + ((lv || 1) - 1) * 0.03)) + "%(" + b.turns + "T)");
      }
    }
    if (skill.debuffs) {
      for (let i = 0; i < skill.debuffs.length; i++) {
        const d = skill.debuffs[i];
        parts.push((C.STAT_LABELS[d.stat] || d.stat) + "-" + Math.round(d.pct * (1 + ((lv || 1) - 1) * 0.03)) + "%(" + d.turns + "T)");
      }
    }
    if (skill.ailment) {
      const ai = C.AILMENTS[skill.ailment.id];
      if (ai) parts.push(ai.name + "(" + skill.ailment.turns + "T)");
    }
    if (skill.brk > 0) {
      parts.push("BREAK " + Math.round(skill.brk * (1 + ((lv || 1) - 1) * 0.04)));
    }
    return head + " " + parts.join(" / ");
  }

  return {
    ALL: ALL_LIST,
    BY_ID: BY_ID,
    VALID_ID_MAP: VALID_ID_MAP,
    SYNERGIES: SYNERGIES,
    evaluateSynergies: evaluateSynergies,
    formatSkillSummary: formatSkillSummary
  };
});
