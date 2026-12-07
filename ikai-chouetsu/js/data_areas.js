/* ============================================================================
   data_areas.js — 6 Cross-World Areas x 10 Stages = 60 Stages
   - Stage 1..9: 3 WAVEs of themed 6-attribute slime formations
   - Stage 10 (BOSS): 4 WAVEs (WAVE 4/4 is always a SINGLE "でかスライム"!)
   - Environmental particles strictly contain ZERO insects!
   - Smooth Lv-less scaling tuned to Area 1..6 equipment sets
   ============================================================================ */
(function () {
  'use strict';

  const IKAI = (window.IKAI = window.IKAI || Object.create(null));

  const AREAS = [
    {
      id: 1, name: '灰桜の古戦場', shortName: '灰桜',
      themeAttr: 'fire', bg: 'bg_area1', setId: 'sakura',
      hpMult: 1.00, atkMult: 1.00, defMult: 1.00, spdAdd: 0,
      medalBase: 1, medalBoss: 2,
      bgmMood: 'dusk',
      particle: 'petal', // sakura petals & warm embers (NO insects!)
      pool: ['slime_fire', 'slime_fire', 'slime_wind', 'slime_none'],
      desc: '夕暮れの空に灰桜が舞い、朽ちた鳥居が連なる古の戦場。炎を帯びたスライムが多く棲み着いている。',
    },
    {
      id: 2, name: '蒼潮の沈没都市', shortName: '蒼潮',
      themeAttr: 'water', bg: 'bg_area2', setId: 'tide',
      hpMult: 1.44, atkMult: 1.48, defMult: 1.36, spdAdd: 5,
      medalBase: 2, medalBoss: 3,
      bgmMood: 'aqua',
      particle: 'bubble', // rising ocean bubbles
      pool: ['slime_water', 'slime_water', 'slime_fire', 'slime_light'],
      desc: '蒼い海光の差し込む水底の神殿街。物理攻撃を受け流す水スライムの群れが回廊を漂う。',
    },
    {
      id: 3, name: '翠嵐の浮遊樹海', shortName: '翠嵐',
      themeAttr: 'wind', bg: 'bg_area3', setId: 'gale',
      hpMult: 2.02, atkMult: 2.04, defMult: 1.78, spdAdd: 10,
      medalBase: 3, medalBoss: 4,
      bgmMood: 'breeze',
      particle: 'leaf', // gentle floating wind-leaves & light motes (NO insects!)
      pool: ['slime_wind', 'slime_wind', 'slime_water', 'slime_light'],
      desc: '空に浮かぶ島々と大樹を吊り橋が結ぶ秘境。素早い風スライムが空気を溜めて突風を放つ。',
    },
    {
      id: 4, name: '白金の時計塔聖域', shortName: '白金時計',
      themeAttr: 'light', bg: 'bg_area4', setId: 'clock',
      hpMult: 2.70, atkMult: 2.66, defMult: 2.25, spdAdd: 15,
      medalBase: 4, medalBoss: 6,
      bgmMood: 'sanctuary',
      particle: 'golddust', // warm sunlit dust motes
      pool: ['slime_light', 'slime_light', 'slime_none', 'slime_water'],
      desc: '巨大な歯車が静かに回る白金と真鍮の列柱回廊。仲間を癒やし合う光スライムが行く手を阻む。',
    },
    {
      id: 5, name: '宵闇のネオン廃線', shortName: '宵闇廃線',
      themeAttr: 'dark', bg: 'bg_area5', setId: 'rail',
      hpMult: 3.45, atkMult: 3.30, defMult: 2.75, spdAdd: 20,
      medalBase: 5, medalBoss: 8,
      bgmMood: 'night',
      particle: 'mist', // quiet night drizzle / mist specks
      pool: ['slime_dark', 'slime_dark', 'slime_fire', 'slime_wind'],
      desc: '三日月と古い街灯が線路跡を照らす夜の異界。浸食や沈黙をもたらす闇スライムが潜む。',
    },
    {
      id: 6, name: '無垢の星鉄回廊', shortName: '星鉄',
      themeAttr: 'none', bg: 'bg_area6', setId: 'star',
      hpMult: 4.30, atkMult: 3.92, defMult: 3.28, spdAdd: 25,
      medalBase: 7, medalBoss: 10,
      bgmMood: 'astral',
      particle: 'star', // faint drifting starlight specks
      pool: ['slime_none', 'slime_none', 'slime_light', 'slime_dark', 'slime_fire', 'slime_water'],
      desc: '星環を仰ぐ鏡面の星鉄回廊。六属性すべてのスライムと、強大な密度を備えたでかスライムが待ち受ける。',
    },
  ];

  // Deterministic stage wave generator for any (areaId 1..6, stageNum 1..10)
  function getStageConfig(areaId, stageNum) {
    const area = AREAS[areaId - 1] || AREAS[0];
    const s = Math.max(1, Math.min(10, Math.trunc(stageNum)));
    const isBossStage = s === 10;
    const totalWaves = isBossStage ? 4 : 3;

    // Wave-paced scaling within area (gentle entry -> crisp Boss exam on stage 10!)
    const stHp = 1 + (s - 1) * 0.065;
    const stAtk = 1 + (s - 1) * 0.055;
    const stDef = 1 + (s - 1) * 0.038;
    const stSpd = Math.floor((s - 1) * 0.6);

    const waves = [];
    for (let w = 1; w <= totalWaves; w++) {
      if (isBossStage && w === 4) {
        // STRICT RULE: BOSS always appears ALONE as 1 giant enemy!
        const lateBossBoost = area.id >= 4 ? (1 + (area.id - 3) * 0.12) : 1;
        waves.push({
          wave: w,
          isBossWave: true,
          enemies: [{
            id: 'boss_slime',
            hpScale: area.hpMult * stHp * lateBossBoost,
            atkScale: area.atkMult * stAtk,
            defScale: area.defMult * stDef,
            spdAdd: area.spdAdd + stSpd,
            toughAdd: (area.id - 1) * 2,
          }],
        });
      } else {
        // Count smoothly varies 2..4 so single / area(1,2,3+) / all skills all shine!
        let count = 2;
        if (s >= 7) count = w === 3 ? 4 : 3;
        else if (s >= 4) count = w === 3 ? 3 : (w === 2 ? 3 : 2);
        else count = w === 3 ? 3 : 2;
        if (area.id >= 3 && w === 2 && count < 3) count = 3;
        if (isBossStage && w === 3) count = 3;

        const list = [];
        for (let k = 0; k < count; k++) {
          const pIdx = (s * 3 + w * 5 + k * 2 + area.id) % area.pool.length;
          // Lead enemy matches area theme attr for clear identity
          const eid = (k === 0) ? area.pool[0] : area.pool[pIdx];
          const waveBump = 1 + (w - 1) * 0.06;
          list.push({
            id: eid,
            hpScale: area.hpMult * stHp * waveBump,
            atkScale: area.atkMult * stAtk * (1 + (w - 1) * 0.03),
            defScale: area.defMult * stDef,
            spdAdd: area.spdAdd + stSpd + k * 2,
            toughAdd: Math.floor((area.id - 1) * 0.5),
          });
        }
        waves.push({ wave: w, isBossWave: false, enemies: list });
      }
    }

    // Equip drops belong to this area's set; higher stages have higher drop rate (guaranteed on Boss stage!)
    const setEquips = IKAI.EQUIPS.filter((e) => e.setId === area.setId);
    const dropChance = isBossStage ? 1.0 : Math.min(0.92, 0.52 + s * 0.04);
    const dropCount = isBossStage ? 2 : 1;

    return {
      key: `${area.id}-${s}`,
      areaId: area.id,
      stageNum: s,
      area,
      label: `${area.id}-${s}`,
      fullName: `${area.name} ${area.id}-${s}`,
      isBossStage,
      totalWaves,
      waves,
      setEquips,
      dropChance,
      dropCount,
      // Medal awarded ONLY when cleared during Auto-Loop!
      medalReward: isBossStage ? area.medalBoss : area.medalBase,
    };
  }

  IKAI.AREAS = AREAS;
  IKAI.getStageConfig = getStageConfig;
})();
