/* 異界超越 — All 48 regular enemies (7 races x 6 elements = 42 + 6 slightly-bigger slimes, ZERO insects, boosted base HP, ZERO lore!) */
(function (root) {
  'use strict';
  var IKAI = root.IKAI || (root.IKAI = {});

  function esk(name, dmgType, scope, mult, hits, ct, vfx, fx) {
    return { name: name, dmgType: dmgType, scope: scope, mult: mult, hits: hits || 1, ct: ct || 0, brk: 0, vfx: vfx || 'slash', fx: fx || [] };
  }

  var EL_PREF = {
    fire:    { adj: '熾火',   kana: 'おきび',   dot: 'burn',   deb: 'dbreak', buff: 'atkUp' },
    water:   { adj: '雫',     kana: 'しずく',   dot: 'frost',  deb: 'weaken', buff: 'defUp' },
    wind:    { adj: '翠風',   kana: 'すいふう', dot: 'bleed',  deb: 'bind',   buff: 'spdUp' },
    light:   { adj: '陽晶',   kana: 'ようしょう', dot: 'blind', deb: 'vuln',  buff: 'resUp' },
    dark:    { adj: '冥影',   kana: 'めいえい', dot: 'poison', deb: 'mbreak', buff: 'magUp' },
    neutral: { adj: '白銀',   kana: 'はくぎん', dot: 'vuln',   deb: 'dbreak', buff: 'defUp' }
  };
  var ELS = ['fire', 'water', 'wind', 'light', 'dark', 'neutral'];
  var EL_STAT = {
    fire:    { hp: 1.00, atk: 1.06, mag: 1.04, def: 0.96, mdef: 0.96, spd: 2 },
    water:   { hp: 1.06, atk: 0.96, mag: 1.04, def: 1.04, mdef: 1.06, spd: -2 },
    wind:    { hp: 0.94, atk: 1.04, mag: 0.98, def: 0.94, mdef: 0.98, spd: 9 },
    light:   { hp: 1.04, atk: 0.94, mag: 1.06, def: 1.04, mdef: 1.08, spd: 0 },
    dark:    { hp: 0.98, atk: 1.02, mag: 1.08, def: 0.96, mdef: 1.02, spd: 4 },
    neutral: { hp: 1.12, atk: 1.02, mag: 0.98, def: 1.12, mdef: 1.08, spd: -1 }
  };

  function makeRaceSix(spec) {
    return ELS.map(function (el) {
      var ep = EL_PREF[el];
      var es = EL_STAT[el];
      var id = (spec.tag === 'slime' && el === 'water') ? 'e_slime_aqua' : ('e_' + spec.tag + '_' + el);
      var b = spec.base;
      var cls = (spec.clsByEl && spec.clsByEl[el]) || spec.cls;
      return {
        id: id,
        name: ep.adj + spec.noun,
        kana: ep.kana + spec.kana,
        el: el,
        race: spec.race,
        cls: cls,
        isBoss: false,
        isBig: !!spec.isBig,
        base: {
          hp: Math.round(b.hp * es.hp),
          atk: Math.round(b.atk * es.atk),
          mag: Math.round(b.mag * es.mag),
          def: Math.round(b.def * es.def),
          mdef: Math.round(b.mdef * es.mdef),
          spd: b.spd + es.spd,
          crit: b.crit,
          shield: b.shield + (el === 'neutral' ? 1 : 0)
        },
        skills: spec.makeSkills(el, ep)
      };
    });
  }

  var LIST = []
    // 1. 魔物 — 通常スライム 6色 (crystal-free!)
    .concat(makeRaceSix({
      tag: 'slime', race: 'monster', noun: 'スライム', kana: 'すらいむ', cls: 'knight',
      clsByEl: { fire: 'wizard', water: 'knight', wind: 'assassin', light: 'priest', dark: 'wizard', neutral: 'knight' },
      base: { hp: 1480, atk: 112, mag: 114, def: 86, mdef: 88, spd: 98, crit: 0.08, shield: 4 },
      makeSkills: function (el, ep) {
        if (el === 'light') {
          return [
            esk('光粒弾', 'mag', 'single', 0.94, 1, 0, 'light', [{ id: 'blind', ch: 0.25, dur: 2 }]),
            esk('陽だまり再生', 'heal', 'allySingle', 1.05, 1, 3, 'heal', [{ id: 'regen', ch: 1, dur: 2 }])
          ];
        }
        if (el === 'neutral') {
          return [
            esk('銀滴打ち', 'phys', 'single', 0.96, 1, 0, 'neutral', []),
            esk('鏡面硬化', 'buff', 'self', 0, 1, 3, 'buff', [{ id: 'defUp', ch: 1, dur: 2 }, { id: 'resUp', ch: 1, dur: 2 }])
          ];
        }
        var isMag = (el === 'fire' || el === 'dark');
        return [
          esk(ep.adj + '体当り', isMag ? 'mag' : 'phys', 'single', 0.96, 1, 0, el, [{ id: ep.dot, ch: 0.28, dur: 2 }]),
          esk(ep.adj + 'しぶき', 'mag', 'range', 1.22, el === 'wind' ? 2 : 1, 3, el, [{ id: ep.dot, ch: 0.42, dur: 2 }])
        ];
      }
    }))
    // 2. 人間 — 旅の剣士 6色
    .concat(makeRaceSix({
      tag: 'blade', race: 'human', noun: 'の剣士', kana: 'のけんし', cls: 'warrior',
      base: { hp: 1560, atk: 136, mag: 80, def: 90, mdef: 76, spd: 104, crit: 0.12, shield: 5 },
      makeSkills: function (el, ep) {
        return [
          esk(ep.adj + '斬り', 'phys', 'single', 1.02, 1, 0, el === 'neutral' ? 'slash' : el, []),
          esk(ep.adj + '連刃', 'phys', 'single', 1.32, 2, 3, el, [{ id: ep.deb, ch: 0.38, dur: 2 }])
        ];
      }
    }))
    // 3. 竜 — 幼翼竜 6色
    .concat(makeRaceSix({
      tag: 'drake', race: 'dragon', noun: '幼竜', kana: 'ようりゅう', cls: 'warrior',
      clsByEl: { water: 'wizard', light: 'archer', dark: 'wizard' },
      base: { hp: 1720, atk: 140, mag: 126, def: 96, mdef: 90, spd: 102, crit: 0.11, shield: 5 },
      makeSkills: function (el, ep) {
        return [
          esk(ep.adj + '尾撃', 'phys', 'single', 1.00, 1, 0, 'impact', []),
          esk(ep.adj + 'ブレス', 'mag', 'range', 1.26, 1, 3, el, [{ id: ep.dot, ch: 0.45, dur: 2 }])
        ];
      }
    }))
    // 4. 神 — 光輪の守護霊 6色
    .concat(makeRaceSix({
      tag: 'spirit', race: 'god', noun: 'の護神像', kana: 'のごしんぞう', cls: 'priest',
      clsByEl: { fire: 'wizard', dark: 'wizard', neutral: 'knight' },
      base: { hp: 1620, atk: 90, mag: 136, def: 94, mdef: 108, spd: 104, crit: 0.09, shield: 5 },
      makeSkills: function (el, ep) {
        if (el === 'water' || el === 'light') {
          return [
            esk(ep.adj + '光弾', 'mag', 'single', 0.96, 1, 0, el, []),
            esk(ep.adj + '祈りの輪', 'heal', 'allyAll', 0.65, 1, 4, 'heal', [{ id: ep.buff, ch: 1, dur: 2 }])
          ];
        }
        return [
          esk(ep.adj + '光弾', 'mag', 'single', 0.98, 1, 0, el, []),
          esk(ep.adj + '天輪波', 'mag', 'range', 1.24, 1, 3, el, [{ id: ep.deb, ch: 0.42, dur: 2 }])
        ];
      }
    }))
    // 5. 妖精 — 花帽の森精 6色 (ZERO insects!)
    .concat(makeRaceSix({
      tag: 'sprite', race: 'fairy', noun: 'の妖精', kana: 'のようせい', cls: 'wizard',
      clsByEl: { wind: 'priest', light: 'priest' },
      base: { hp: 1380, atk: 78, mag: 142, def: 78, mdef: 106, spd: 112, crit: 0.11, shield: 4 },
      makeSkills: function (el, ep) {
        if (el === 'wind') {
          return [
            esk('花風弾', 'mag', 'single', 0.95, 1, 0, 'wind', []),
            esk('翠葉の癒し', 'heal', 'allySingle', 1.02, 1, 3, 'heal', [{ id: 'regen', ch: 1, dur: 2 }])
          ];
        }
        return [
          esk(ep.adj + '灯火', 'mag', 'single', 0.98, 1, 0, el, [{ id: ep.dot, ch: 0.30, dur: 2 }]),
          esk(ep.adj + '花嵐', 'mag', 'range', 1.24, 2, 3, el, [{ id: ep.deb, ch: 0.38, dur: 2 }])
        ];
      }
    }))
    // 6. 獣 — 牙狼 6色
    .concat(makeRaceSix({
      tag: 'wolf', race: 'beast', noun: '牙狼', kana: 'がろう', cls: 'assassin',
      base: { hp: 1440, atk: 142, mag: 74, def: 82, mdef: 76, spd: 116, crit: 0.15, shield: 4 },
      makeSkills: function (el, ep) {
        return [
          esk(ep.adj + '牙噛み', 'phys', 'single', 1.00, 1, 0, 'slash', [{ id: 'bleed', ch: 0.26, dur: 2 }]),
          esk(ep.adj + '疾駆爪', 'phys', 'single', 1.32, 2, 3, el, [{ id: ep.dot, ch: 0.38, dur: 2 }])
        ];
      }
    }))
    // 7. 機械 — 単眼自律機兵 6色
    .concat(makeRaceSix({
      tag: 'mech', race: 'machine', noun: '機兵', kana: 'きへい', cls: 'mechanic',
      clsByEl: { neutral: 'knight', water: 'knight' },
      base: { hp: 1760, atk: 128, mag: 112, def: 112, mdef: 92, spd: 96, crit: 0.09, shield: 6 },
      makeSkills: function (el, ep) {
        if (el === 'neutral') {
          return [
            esk('白銀砲撃', 'phys', 'single', 0.98, 1, 0, 'neutral', []),
            esk('装甲展開', 'buff', 'self', 0, 1, 3, 'buff', [{ id: 'defUp', ch: 1, dur: 2 }, { id: 'taunt', ch: 1, dur: 2 }])
          ];
        }
        return [
          esk(ep.adj + '砲撃', 'phys', 'single', 0.98, 1, 0, el, []),
          esk(ep.adj + '照準射線', 'mag', 'range', 1.24, 1, 3, el, [{ id: ep.deb, ch: 0.42, dur: 2 }])
        ];
      }
    }))
    // 8. 魔物 — 少しでかいスライム 6色 (64x64, crystal-free, preserved!)
    .concat(makeRaceSix({
      tag: 'bigslime', race: 'monster', noun: '大スライム', kana: 'だいすらいむ', cls: 'knight', isBig: true,
      clsByEl: { fire: 'warrior', water: 'knight', wind: 'assassin', light: 'priest', dark: 'wizard', neutral: 'knight' },
      base: { hp: 2220, atk: 134, mag: 142, def: 108, mdef: 108, spd: 96, crit: 0.10, shield: 6 },
      makeSkills: function (el, ep) {
        if (el === 'water') {
          return [
            esk('大波プレス', 'phys', 'single', 1.04, 1, 0, 'water', [{ id: 'frost', ch: 0.40, dur: 2 }]),
            esk('厚水膜の障壁', 'buff', 'self', 0, 1, 3, 'buff', [{ id: 'defUp', ch: 1, dur: 2 }, { id: 'shield', ch: 1, dur: 2, val: 0.18 }])
          ];
        }
        if (el === 'light') {
          return [
            esk('閃光飛沫', 'mag', 'range', 1.12, 1, 0, 'light', [{ id: 'blind', ch: 0.35, dur: 2 }]),
            esk('黄金雫の恵み', 'heal', 'allyAll', 0.85, 1, 3, 'heal', [{ id: 'regen', ch: 1, dur: 2 }])
          ];
        }
        if (el === 'neutral') {
          return [
            esk('白銀重圧撃', 'phys', 'single', 1.08, 1, 0, 'neutral', [{ id: 'dbreak', ch: 0.35, dur: 2 }]),
            esk('銀膜反射陣', 'buff', 'self', 0, 1, 3, 'buff', [{ id: 'defUp', ch: 1, dur: 2 }, { id: 'resUp', ch: 1, dur: 2 }, { id: 'counter', ch: 1, dur: 2 }])
          ];
        }
        return [
          esk('大' + ep.adj + 'のしかかり', el === 'dark' ? 'mag' : 'phys', 'single', 1.08, el === 'wind' ? 2 : 1, 0, el, [{ id: ep.dot, ch: 0.42, dur: 2 }]),
          esk('大' + ep.adj + '波動', 'mag', el === 'fire' ? 'all' : 'range', 1.26, 2, 3, el, [{ id: ep.dot, ch: 0.55, dur: 2 }])
        ];
      }
    }));

  var MAP = Object.create(null);
  for (var i = 0; i < LIST.length; i++) MAP[LIST[i].id] = LIST[i];

  IKAI.DATA_ENEMIES = Object.freeze({ LIST: LIST, MAP: MAP });
})(window);
