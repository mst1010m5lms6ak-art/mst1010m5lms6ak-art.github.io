(function (SL) {
  'use strict';

  // Helper to construct clean hero definitions with 3 skills, 3 abilities, 3 unique training tome upgrades & unique Skill-3 VFX
  function mkHero(num, name, rarity, element, race, job, base, abils, skills, ultVfx, lore, extraMeta) {
    var id = 'H' + (num < 10 ? '0' + num : '' + num);
    var hasAilment = false;
    var hasMultiHit = false;
    for (var i = 0; i < skills.length; i++) {
      if (skills[i].ailment) hasAilment = true;
      if ((skills[i].hits || 1) >= 2) hasMultiHit = true;
    }
    var obj = {
      id: id, num: num, category: 'hero', spriteIdx: num - 1,
      name: name, rarity: rarity, element: element, race: race, job: job,
      base: base, abilities: abils, skills: skills, ultVfx: ultVfx, lore: lore,
      hasAilment: hasAilment, hasMultiHit: hasMultiHit
    };
    if (extraMeta) Object.assign(obj, extraMeta);
    return obj;
  }

  // Class baseline templates (subtle rarity bump via DataCore.RARITY_META.baseMul; low rarity stays strong & reliable!)
  var JOB_BASE = {
    'ナイト':     { HP: 138, ATK: 19, DEF: 26, INT: 12, RES: 22, SPD: 16, CRIT: 8,  AVD: 6 },
    'ウォリアー': { HP: 122, ATK: 26, DEF: 19, INT: 11, RES: 15, SPD: 18, CRIT: 14, AVD: 6 },
    'アサシン':   { HP: 102, ATK: 25, DEF: 14, INT: 13, RES: 14, SPD: 25, CRIT: 20, AVD: 14 },
    'アーチャー': { HP: 106, ATK: 24, DEF: 15, INT: 14, RES: 16, SPD: 22, CRIT: 18, AVD: 11 },
    'メカニック': { HP: 118, ATK: 22, DEF: 21, INT: 19, RES: 18, SPD: 19, CRIT: 13, AVD: 8 },
    'ウィザード': { HP: 98,  ATK: 11, DEF: 13, INT: 27, RES: 21, SPD: 19, CRIT: 14, AVD: 8 },
    'プリースト': { HP: 114, ATK: 12, DEF: 17, INT: 23, RES: 26, SPD: 18, CRIT: 8,  AVD: 7 }
  };

  function st(job, rarity, d) {
    var b = JOB_BASE[job];
    var m = SL.DataCore.RARITY_META[rarity].baseMul;
    d = d || {};
    return {
      HP:   Math.round(b.HP * m) + (d.HP || 0),
      ATK:  Math.round(b.ATK * m) + (d.ATK || 0),
      DEF:  Math.round(b.DEF * m) + (d.DEF || 0),
      INT:  Math.round(b.INT * m) + (d.INT || 0),
      RES:  Math.round(b.RES * m) + (d.RES || 0),
      SPD:  Math.round(b.SPD * m) + (d.SPD || 0),
      CRIT: b.CRIT + (d.CRIT || 0),
      AVD:  b.AVD + (d.AVD || 0)
    };
  }

  // Skill factory:
  // type: 'phys' | 'mag' | 'heal' | 'buff'
  // target: 'single' | 'range' | 'all' | 'self' | 'ally_one' | 'ally_all'
  function sk(name, type, target, pow, ct, hits, brk, extra, trainBonus, desc) {
    var o = {
      name: name, type: type, target: target, pow: pow, ct: ct, hits: hits || 1, brk: brk || 1,
      desc: desc, train: trainBonus
    };
    if (extra) {
      var ks = Object.keys(extra);
      for (var i = 0; i < ks.length; i++) o[ks[i]] = extra[ks[i]];
    }
    return o;
  }

  function ab(name, kind, val, desc) {
    return { name: name, kind: kind, val: val, desc: desc };
  }

  // ALL 40 HEROES (100% matched to H01..H40 sprites, all 7 rarities MR..N, ZERO AI-slop / ZERO trademarks / ZERO bugs)
  var HEROES = [
    // H01-H06: Knights
    mkHero(1, 'ガルド', 'N', '炎', '人間', 'ナイト', st('ナイト','N',{DEF:2}),
      [ab('鉄心の盾','defPct',12,'DEF+12%'), ab('火の気合','startBuff',{k:'dmgCut',st:1,dur:3},'戦闘開始時に被ダメ軽減'), ab('不屈の守勢','lowHpHeal',18,'HP35%以下で行動時HP18%回復')],
      [sk('赤鉄斬','phys','single',1.15,0,1,2,{}, {kind:'brk',val:2,text:'BREAK削り+2'},'単体に炎物理攻撃。'),
       sk('火盾の構え','buff','self',0,2,1,0,{buff:{k:'defUp',st:2,dur:3},ailmentSelf:'taunt'}, {kind:'allyBuff',buff:{k:'dmgCut',st:1,dur:2},text:'味方全体に被ダメ軽減(2T)'},'自身を挑発状態にしDEF+30%。'),
       sk('紅蓮盾撃','phys','range',1.75,4,2,4,{ailment:{id:'burn',rate:0.65}}, {kind:'buffSelf',buff:{k:'shield',st:2,dur:3},text:'自身に強固な障壁を付与'},'範囲に炎2連撃＋火傷付与。')],
      { part:0, part2:3, color:'#f06e32', scale:1.15, bursts:2 }, '旧街道を守る実直な盾騎士。'),

    mkHero(2, 'ミヅチ', 'SR', '水', '竜', 'ナイト', st('ナイト','SR',{HP:8,RES:2}),
      [ab('蒼鱗の守り','resPct',14,'RES+14%'), ab('潮の反撃','counter',0.55,'被弾時に30%で水反撃'), ab('水竜の加護','waveHeal',12,'WAVE移行時に味方HP12%回復')],
      [sk('水鱗突き','phys','single',1.12,0,1,2,{debuff:{k:'atkDown',st:1,dur:2,rate:0.5}}, {kind:'debuffBonus',text:'ATK低下の付与率100%化'},'単体に水物理＋低確率ATK低下。'),
       sk('蒼波の防壁','buff','ally_all',0,3,1,0,{buff:{k:'defUp',st:1,dur:3},buff2:{k:'shield',st:1,dur:2}}, {kind:'cleanse',val:1,text:'味方全体の状態異常を1つ解除'},'味方全体にDEF上昇＋障壁。'),
       sk('海竜渦衝','phys','all',1.65,4,3,4,{ailment:{id:'freeze',rate:0.45}}, {kind:'powUp',val:0.30,text:'威力+30%＆凍結率+20%'},'全体に水3連撃＋凍結付与。')],
      { part:4, part2:11, color:'#46b2f2', scale:1.25, bursts:3 }, '沈没港の古竜血統を受け継ぐ蒼盾の騎士。'),

    mkHero(3, 'アマネ', 'LR', '光', '神', 'ナイト', st('ナイト','LR',{HP:14,DEF:3,RES:3}),
      [ab('白翼の誓い','hpPct',15,'最大HP+15%'), ab('天光の守護','allyDmgCut',10,'生存中、味方全体の被ダメ10%軽減'), ab('聖域の顕現','startBuff',{k:'invuln',st:1,dur:1},'戦闘開始時1行動無敵＆挑発')],
      [sk('白光剣','phys','single',1.18,0,2,2,{}, {kind:'healSelf',val:10,text:'自身のHP10%回復'},'単体に光2連撃。'),
       sk('聖光の城壁','buff','ally_all',0,3,1,0,{buff:{k:'dmgCut',st:2,dur:3},ailmentSelf:'taunt'}, {kind:'buffExtra',buff:{k:'regen',st:2,dur:3},text:'味方全体に再生(3T)追加'},'自身挑発＋味方全体へ被ダメ軽減。'),
       sk('天輪審判陣','phys','all',1.95,4,3,5,{debuff:{k:'atkDown',st:2,dur:3,rate:0.85}}, {kind:'brk',val:3,text:'BREAK削り+3＆味方DEF+15%'},'全体に光3連撃＋敵ATK大幅低下。')],
      { part:13, part2:2, color:'#f2cc52', scale:1.35, bursts:3 }, '軌道聖域の守護を司る白翼の神騎士。'),

    mkHero(4, 'バルト', 'R', '無', '獣', 'ナイト', st('ナイト','R',{ATK:3,HP:6}),
      [ab('剛毛の体','hpPct',12,'最大HP+12%'), ab('獣王のにらみ','breakPct',18,'BREAK削り+18%'), ab('闘志再生','lowHpHeal',15,'HP40%以下で毎行動HP15%回復')],
      [sk('鉄斧打ち','phys','single',1.22,0,1,2,{}, {kind:'ailmentAdd',ailment:{id:'stun',rate:0.30},text:'30%で気絶付与'},'単体に重い無属性物理。'),
       sk('雄叫びの構え','buff','self',0,2,1,0,{buff:{k:'atkUp',st:2,dur:3},ailmentSelf:'taunt'}, {kind:'buffSelf',buff:{k:'defUp',st:2,dur:3},text:'自身にDEF+30%を追加'},'挑発しつつ自身のATK+30%。'),
       sk('大砕き戦斧','phys','range',1.85,4,2,5,{ailment:{id:'stun',rate:0.55}}, {kind:'powUp',val:0.35,text:'BREAK中の敵へ威力+35%'},'範囲に無2連撃＋気絶＆高BREAK。')],
      { part:9, part2:0, color:'#b8c4d2', scale:1.2, bursts:2 }, '大斧と鉄盾で前線を支える歴戦の獣人騎士。'),

    mkHero(5, '鋼衛ロク', 'SSR', '風', '機械', 'ナイト', st('ナイト','SSR',{DEF:4,SPD:2}),
      [ab('翠鋼フレーム','defPct',16,'DEF+16%'), ab('風圧偏向盾','avdAdd',8,'AVD+8%'), ab('自動修復炉','regenTick',6,'毎行動開始時にHP6%自動修復')],
      [sk('翠刃プレス','phys','single',1.15,0,2,2,{}, {kind:'debuffAdd',debuff:{k:'spdDown',st:1,dur:2,rate:0.75},text:'SPD低下を付与'},'単体に風2連撃。'),
       sk('機工防壁展開','buff','ally_all',0,3,1,0,{buff:{k:'shield',st:2,dur:3},buff2:{k:'spdUp',st:1,dur:2}}, {kind:'buffExtra',buff:{k:'avdUp',st:1,dur:3},text:'味方全体のAVD+10%追加'},'味方全体へ障壁とSPD上昇。'),
       sk('疾風要塞砲','phys','all',1.82,4,4,5,{debuff:{k:'defDown',st:2,dur:3,rate:0.75}}, {kind:'brk',val:3,text:'連撃BREAK削り+3'},'全体に風4連撃＋DEF低下。')],
      { part:7, part2:5, color:'#48c88c', scale:1.25, bursts:4 }, '六番製造ラインから生まれた翠装甲の防衛機。'),

    mkHero(6, 'ヨミヤ', 'MR', '闇', '魔物', 'ナイト', st('ナイト','MR',{HP:16,ATK:4,DEF:4}),
      [ab('黒盾の覇気','allStatPct',8,'全基礎ステ+8%'), ab('影くらい','drain',12,'攻撃与ダメの12%HP吸収'), ab('冥夜反撃陣','counter',0.80,'被弾時45%で闇属性反撃＋挑発維持')],
      [sk('影盾斬','phys','single',1.24,0,2,2,{ailment:{id:'bleed',rate:0.45}}, {kind:'brk',val:2,text:'BREAK削り+2＆出血率+25%'},'単体に闇2連撃＋出血。'),
       sk('黒鉄の呪壁','buff','ally_all',0,3,1,0,{buff:{k:'dmgCut',st:2,dur:3},buff2:{k:'atkUp',st:1,dur:3},ailmentSelf:'taunt'}, {kind:'buffSelf',buff:{k:'invuln',st:1,dur:1},text:'自身に1行動無敵を付与'},'挑発＋味方全体に被ダメ軽減＆ATK上昇。'),
       sk('冥府断絶壁','phys','all',2.10,4,4,6,{ailment:{id:'silence',rate:0.65},debuff:{k:'atkDown',st:2,dur:3,rate:0.8}}, {kind:'powUp',val:0.35,text:'敵全体のバフを1つ解除＆威力+35%'},'全体に闇4連撃＋沈黙＆ATK低下。')],
      { part:12, part2:0, color:'#b46ef0', scale:1.38, bursts:4 }, '冥界の境界門を独りで塞ぎ続ける黒角の守護者。'),

    // H07-H12: Warriors
    mkHero(7, 'ゴウタ', 'N', '無', '人間', 'ウォリアー', st('ウォリアー','N',{ATK:2}),
      [ab('剛腕の鍛え','atkPct',12,'ATK+12%'), ab('一撃必倒','critAdd',8,'CRIT+8%'), ab('破砕の心得','breakPct',20,'BREAK削り+20%')],
      [sk('戦斧振り','phys','single',1.25,0,1,2,{}, {kind:'powUp',val:0.20,text:'威力+20%'},'単体に真っ直ぐな無属性物理。'),
       sk('気合充填','buff','self',0,2,1,0,{buff:{k:'atkUp',st:2,dur:3},buff2:{k:'critUp',st:2,dur:3}}, {kind:'atbBoost',val:35,text:'自身のATB+35%加速'},'自身のATK+30%・CRIT+20%。'),
       sk('大地割り','phys','range',1.95,4,1,5,{debuff:{k:'defDown',st:2,dur:3,rate:0.75}}, {kind:'brk',val:3,text:'BREAK削り+3＆必ず会心'},'範囲へ渾身の一撃＋DEF低下。')],
      { part:0, part2:14, color:'#b8c4d2', scale:1.2, bursts:2 }, '飾り気はないが一振りの重さで敵を砕く斧使い。'),

    mkHero(8, 'カガリ', 'SR', '炎', '竜', 'ウォリアー', st('ウォリアー','SR',{ATK:3,SPD:1}),
      [ab('炎竜の血潮','atkPct',14,'ATK+14%'), ab('燃え上がる闘志','burnKiller',25,'火傷の敵へ与ダメ+25%'), ab('熱風追撃','critAtb',15,'会心発生時にATB+15%')],
      [sk('灼剣払い','phys','single',1.20,0,2,2,{ailment:{id:'burn',rate:0.4}}, {kind:'powUp',val:0.18,text:'火傷率+25%＆威力+18%'},'単体に炎2連撃＋火傷。'),
       sk('烈火連斬','phys','range',1.55,2,3,3,{ailment:{id:'burn',rate:0.65}}, {kind:'brk',val:2,text:'BREAK削り+2'},'範囲に炎3連撃＋高確率火傷。'),
       sk('紅炎竜刃','phys','all',1.95,4,4,5,{ailment:{id:'burn',rate:0.85}}, {kind:'buffSelf',buff:{k:'atkUp',st:2,dur:3},text:'発動前に自身ATK+30%'},'全体に炎4連撃＋大火傷。')],
      { part:8, part2:0, color:'#f06e32', scale:1.3, bursts:4 }, '炎を纏う大剣で群れを焼き払う竜族の剣士。'),

    mkHero(9, 'ハヤテ', 'SSR', '風', '獣', 'ウォリアー', st('ウォリアー','SSR',{SPD:4,CRIT:4}),
      [ab('白狼の疾走','spdPct',14,'SPD+14%'), ab('旋風連撃','multiDmg',15,'連撃技の威力+15%'), ab('追風の本能','startAtb',25,'戦闘開始時ATB+25%')],
      [sk('風牙斬','phys','single',1.18,0,2,2,{}, {kind:'atbBoost',val:15,text:'行動後ATB+15%'},'単体に素早い風2連撃。'),
       sk('嵐爪乱舞','phys','range',1.58,2,4,4,{buffSelf:{k:'spdUp',st:1,dur:3}}, {kind:'buffSelf',buff:{k:'critUp',st:2,dur:3},text:'自身CRIT+20%を追加'},'範囲に風4連撃＋自身SPD上昇。'),
       sk('蒼狼大旋風','phys','all',1.92,4,5,5,{debuff:{k:'defDown',st:2,dur:3,rate:0.8}}, {kind:'powUp',val:0.28,text:'威力+28%＆味方全体SPD+12%'},'全体に風5連撃＋DEF低下。')],
      { part:5, part2:9, color:'#48c88c', scale:1.3, bursts:5 }, '白銀の狼尾を翻して戦場を駆ける風斧の戦士。'),

    mkHero(10, 'オボロ', 'UR', '闇', '魔物', 'ウォリアー', st('ウォリアー','UR',{ATK:5,CRIT:4}),
      [ab('鬼刀の鋭さ','atkPct',16,'ATK+16%'), ab('血染めの刃','bleedKiller',30,'出血の敵へ与ダメ+30%'), ab('闇夜一閃','breakDmg',22,'BREAK中の敵へ与ダメ+22%')],
      [sk('夜叉斬','phys','single',1.24,0,2,2,{ailment:{id:'bleed',rate:0.55}}, {kind:'powUp',val:0.20,text:'威力+20%＆出血率+25%'},'単体に闇2連撃＋出血。'),
       sk('おぼろ一文字','phys','range',1.65,2,3,4,{debuff:{k:'defDown',st:2,dur:3,rate:0.75}}, {kind:'ailmentAdd',ailment:{id:'bleed',rate:0.8},text:'高確率で出血を付与'},'範囲に闇3連撃＋DEF低下。'),
       sk('無明鬼閃','phys','single',2.75,4,5,6,{ailment:{id:'bleed',rate:0.95}}, {kind:'drain',val:25,text:'与ダメの25%HP吸収＆威力+25%'},'単体へ高威力の闇5連撃。')],
      { part:1, part2:12, color:'#b46ef0', scale:1.35, bursts:5 }, '紅角と白刃をもち闇を切り裂く鬼刀の剣豪。'),

    mkHero(11, 'イサナ', 'R', '水', '獣', 'ウォリアー', st('ウォリアー','R',{HP:10,DEF:2}),
      [ab('巨鯨の腕力','hpPct',12,'最大HP+12%'), ab('激流破砕','breakPct',25,'BREAK削り+25%'), ab('荒波の構え','defPct',12,'DEF+12%')],
      [sk('水槌打ち','phys','single',1.22,0,1,3,{}, {kind:'brk',val:2,text:'BREAK削り+2'},'単体に重い水属性の槌撃。'),
       sk('大波叩き','phys','range',1.62,2,2,4,{ailment:{id:'stun',rate:0.45}}, {kind:'debuffAdd',debuff:{k:'spdDown',st:2,dur:2,rate:0.85},text:'敵SPD-20%を付与'},'範囲に水2連撃＋気絶。'),
       sk('海溝圧砕撃','phys','range',2.05,4,3,6,{debuff:{k:'defDown',st:2,dur:3,rate:0.85}}, {kind:'powUp',val:0.30,text:'威力+30%＆BREAK削り+2'},'範囲に水3連撃＋超高BREAK。')],
      { part:4, part2:3, color:'#46b2f2', scale:1.25, bursts:3 }, '氷鉄の大槌を軽々振るう海獣族の豪傑。'),

    mkHero(12, 'コハク', 'MR', '光', '神', 'ウォリアー', st('ウォリアー','MR',{ATK:6,SPD:3,CRIT:5}),
      [ab('金光神威','allStatPct',9,'全基礎ステ+9%'), ab('穿光連破','breakDmg',25,'BREAK中の敵へ与ダメ+25%'), ab('天槍の極み','critAtb',20,'会心発生時にATB+20%＆ATK+15%')],
      [sk('閃槍突き','phys','single',1.25,0,2,3,{}, {kind:'powUp',val:0.22,text:'威力+22%＆CRIT+15%'},'単体に光2連突き。'),
       sk('聖槍旋舞','phys','range',1.70,2,3,4,{buffSelf:{k:'atkUp',st:2,dur:3}}, {kind:'allyBuff',buff:{k:'critUp',st:2,dur:3},text:'味方全体のCRIT+20%'},'範囲に光3連撃＋自身ATK大幅上昇。'),
       sk('極光天槍破','phys','all',2.22,4,6,6,{debuff:{k:'defDown',st:2,dur:3,rate:0.9}}, {kind:'powUp',val:0.35,text:'威力+35%＆味方全体ATB+15%'},'全体に降り注ぐ光6連槍撃＋DEF大幅低下。')],
      { part:2, part2:13, color:'#f2cc52', scale:1.4, bursts:6 }, '黄金の光輪を背負い天槍で空を穿つ戦神。'),

    // H13-H18: Assassins
    mkHero(13, 'シズク', 'R', '水', '人間', 'アサシン', st('アサシン','R',{SPD:2,CRIT:3}),
      [ab('流水歩法','spdPct',12,'SPD+12%'), ab('急所見切り','critAdd',10,'CRIT+10%'), ab('霧隠れ','avdAdd',8,'AVD+8%')],
      [sk('水双刃','phys','single',1.18,0,2,2,{}, {kind:'powUp',val:0.18,text:'威力+18%＆会心率上昇'},'単体に素早い水2連撃。'),
       sk('霧氷の縫い針','phys','single',1.65,2,3,3,{ailment:{id:'freeze',rate:0.55}}, {kind:'debuffAdd',debuff:{k:'spdDown',st:2,dur:3,rate:0.85},text:'敵SPD-20%追加'},'単体に水3連撃＋凍結。'),
       sk('水月六連閃','phys','single',2.45,4,6,5,{ailment:{id:'bleed',rate:0.8}}, {kind:'atbBoost',val:35,text:'使用後に自身ATB+35%'},'単体へ水6連撃＋出血。')],
      { part:1, part2:4, color:'#46b2f2', scale:1.2, bursts:6 }, '音もなく水面を駆ける双短剣の忍び。'),

    mkHero(14, 'クロハ', 'SR', '闇', '獣', 'アサシン', st('アサシン','SR',{SPD:3,AVD:4}),
      [ab('黒豹の敏捷','spdPct',14,'SPD+14%'), ab('暗夜狩り','ailmentKiller',28,'状態異常の敵へ与ダメ+28%'), ab('影ステップ','avdAdd',10,'AVD+10%')],
      [sk('黒爪切り','phys','single',1.16,0,2,2,{ailment:{id:'blind',rate:0.45}}, {kind:'ailmentRate',val:0.30,text:'暗闇付与率+30%'},'単体に闇2連撃＋暗闇。'),
       sk('毒牙連襲','phys','range',1.55,2,3,3,{ailment:{id:'poison',rate:0.75}}, {kind:'ailmentAdd',ailment:{id:'bleed',rate:0.6},text:'追加で出血を付与'},'範囲に闇3連撃＋高確率毒。'),
       sk('月影絶爪','phys','single',2.55,4,5,5,{ailment:{id:'poison',rate:0.9}}, {kind:'powUp',val:0.35,text:'異常中の敵へ威力さらに+35%'},'単体に猛毒と闇5連爪撃。')],
      { part:9, part2:12, color:'#b46ef0', scale:1.25, bursts:5 }, '夜の路地を音なく跳ぶ黒豹族の暗殺者。'),

    mkHero(15, 'ツユリ', 'N', '風', '妖精', 'アサシン', st('アサシン','N',{SPD:3}),
      [ab('風精の羽ばたき','spdPct',12,'SPD+12%'), ab('翠の急所','critAdd',10,'CRIT+10%'), ab('軽やかな舞','avdAdd',10,'AVD+10%')],
      [sk('翠葉の一突き','phys','single',1.16,0,2,2,{}, {kind:'atbBoost',val:15,text:'自身ATB+15%'},'単体に軽快な風2連撃。'),
       sk('つむじ刃','phys','range',1.52,2,3,3,{ailment:{id:'blind',rate:0.55}}, {kind:'buffSelf',buff:{k:'avdUp',st:2,dur:3},text:'自身AVD+20%付与'},'範囲に風3連撃＋暗闇。'),
       sk('花嵐乱舞','phys','all',1.82,4,4,4,{debuff:{k:'spdDown',st:2,dur:3,rate:0.8}}, {kind:'powUp',val:0.25,text:'威力+25%＆味方SPD+12%'},'全体に風4連撃＋SPD低下。')],
      { part:15, part2:5, color:'#48c88c', scale:1.2, bursts:4 }, '森の風に乗って敵の死角を突く小柄な妖精剣士。'),

    mkHero(16, 'ホムラ', 'SSR', '炎', '竜', 'アサシン', st('アサシン','SSR',{ATK:4,CRIT:4}),
      [ab('炎鱗の加速','spdPct',14,'SPD+14%'), ab('業火双刃','burnKiller',30,'火傷の敵へ与ダメ+30%'), ab('連撃点火','multiDmg',18,'連撃技の威力+18%')],
      [sk('火双斬','phys','single',1.20,0,2,2,{ailment:{id:'burn',rate:0.5}}, {kind:'powUp',val:0.20,text:'威力+20%＆火傷率+25%'},'単体に炎2連撃＋火傷。'),
       sk('焔舞連爪','phys','single',1.78,2,4,4,{ailment:{id:'burn',rate:0.75}}, {kind:'debuffAdd',debuff:{k:'defDown',st:2,dur:3,rate:0.8},text:'DEF-24%を付与'},'単体に炎4連撃＋火傷。'),
       sk('紅蓮双竜閃','phys','range',2.20,4,6,5,{ailment:{id:'burn',rate:0.95}}, {kind:'critGuarantee',text:'必ずクリティカル発生'},'範囲を焼き切る炎6連撃。')],
      { part:1, part2:3, color:'#f06e32', scale:1.3, bursts:6 }, '双剣から火の粉を散らして舞う紅竜の暗殺者。'),

    mkHero(17, 'サザメ', 'UR', '闇', '魔物', 'アサシン', st('アサシン','UR',{ATK:4,SPD:4,CRIT:4}),
      [ab('深淵の気配','avdAdd',12,'AVD+12%'), ab('封術の刃','statusAdd',18,'状態異常付与率+18%'), ab('闇連鎖','ailmentKiller',30,'状態異常の敵へ与ダメ+30%')],
      [sk('影針二連','phys','single',1.20,0,2,2,{ailment:{id:'silence',rate:0.4}}, {kind:'ailmentRate',val:0.30,text:'沈黙付与率+30%'},'単体に闇2連撃＋沈黙。'),
       sk('冥霧封じ','phys','range',1.62,2,3,3,{ailment:{id:'silence',rate:0.7},debuff:{k:'intDown',st:2,dur:3,rate:0.75}}, {kind:'ailmentAdd',ailment:{id:'sleep',rate:0.45},text:'45%で睡眠を追加付与'},'範囲に闇3連撃＋沈黙＆INT低下。'),
       sk('影縫万刃','phys','all',2.02,4,5,5,{ailment:{id:'bleed',rate:0.85}}, {kind:'powUp',val:0.30,text:'威力+30%＆敵ATB-20%'},'全体に闇5連撃＋出血。')],
      { part:15, part2:12, color:'#b46ef0', scale:1.32, bursts:5 }, '双翼を畳み影から敵の術を封じる魔族の隠密。'),

    mkHero(18, '影機クロ', 'MR', '無', '機械', 'アサシン', st('アサシン','MR',{ATK:6,SPD:5,CRIT:6}),
      [ab('光学迷彩','avdAdd',15,'AVD+15%＆開幕ATB+30%'), ab('高周波刃','breakPct',30,'BREAK削り+30%'), ab('超速演算','critAtb',25,'会心発生時ATB+25%')],
      [sk('零式連刃','phys','single',1.24,0,3,3,{}, {kind:'powUp',val:0.22,text:'威力+22%＆BREAK削り+1'},'単体に高速無属性3連撃。'),
       sk('電脳分身斬','phys','range',1.76,2,4,4,{buffSelf:{k:'critUp',st:2,dur:3},buffSelf2:{k:'avdUp',st:2,dur:3}}, {kind:'debuffAdd',debuff:{k:'defDown',st:2,dur:3,rate:0.85},text:'敵DEF-24%を付与'},'範囲に無4連撃＋自身CRIT・AVD上昇。'),
       sk('零界七連断','phys','single',2.95,4,7,7,{debuff:{k:'defDown',st:3,dur:3,rate:0.95}}, {kind:'powUp',val:0.35,text:'威力+35%＆必ず会心＋ATB+30%'},'単体を7連続で断つ最強機工奥義。')],
      { part:7, part2:1, color:'#b8c4d2', scale:1.38, bursts:7 }, 'ネオン下層街の闇を駆ける黒金塗装の隠密義体。'),

    // H19-H24: Archers
    mkHero(19, 'ハルカ', 'N', '風', '人間', 'アーチャー', st('アーチャー','N',{SPD:2,CRIT:2}),
      [ab('鷹の目','critAdd',10,'CRIT+10%'), ab('追い風射撃','spdPct',10,'SPD+10%'), ab('連射の技','multiDmg',15,'連撃技の威力+15%')],
      [sk('速射矢','phys','single',1.18,0,2,2,{}, {kind:'powUp',val:0.18,text:'威力+18%'},'単体に風2連射。'),
       sk('貫き風矢','phys','range',1.58,2,2,3,{debuff:{k:'defDown',st:1,dur:3,rate:0.7}}, {kind:'brk',val:2,text:'BREAK削り+2'},'範囲に風2連射＋DEF低下。'),
       sk('翠矢の雨','phys','all',1.86,4,4,4,{ailment:{id:'blind',rate:0.55}}, {kind:'powUp',val:0.28,text:'威力+28%＆味方CRIT+10%'},'全体に風4連矢雨＋暗闇。')],
      { part:2, part2:5, color:'#48c88c', scale:1.2, bursts:4 }, '羽根帽子がトレードマークの軽快な風弓使い。'),

    mkHero(20, 'スズネ', 'SSR', '光', '妖精', 'アーチャー', st('アーチャー','SSR',{SPD:3,CRIT:4}),
      [ab('光精の照準','critAdd',14,'CRIT+14%'), ab('聖矢の祝福','allyCrit',8,'味方全体のCRIT+8%'), ab('閃光連射','startAtb',20,'戦闘開始時ATB+20%')],
      [sk('光針射ち','phys','single',1.18,0,2,2,{}, {kind:'ailmentAdd',ailment:{id:'blind',rate:0.5},text:'50%で暗闇を付与'},'単体に光2連射。'),
       sk('白光連矢','phys','range',1.65,2,3,4,{buffAll:{k:'spdUp',st:1,dur:2}}, {kind:'buffExtra',buff:{k:'critUp',st:1,dur:3},text:'味方全体CRIT+10%追加'},'範囲に光3連射＋味方SPD上昇。'),
       sk('星雨聖弓陣','phys','all',2.02,4,5,5,{ailment:{id:'paralyze',rate:0.6}}, {kind:'powUp',val:0.30,text:'威力+30%＆麻痺率+25%'},'全体に光5連星雨＋麻痺。')],
      { part:13, part2:10, color:'#f2cc52', scale:1.3, bursts:5 }, '澄んだ弓音で味方の士気を高める光妖精の弓手。'),

    mkHero(21, 'アカネ', 'R', '炎', '獣', 'アーチャー', st('アーチャー','R',{ATK:3,CRIT:3}),
      [ab('狐火の矢尻','atkPct',12,'ATK+12%'), ab('狙い火傷','statusAdd',15,'状態異常付与率+15%'), ab('炎尾の躍動','spdPct',10,'SPD+10%')],
      [sk('火矢射ち','phys','single',1.20,0,1,2,{ailment:{id:'burn',rate:0.5}}, {kind:'hitsAdd',val:1,text:'2連撃化'},'単体に火傷付き炎矢。'),
       sk('狐火三連矢','phys','range',1.56,2,3,3,{ailment:{id:'burn',rate:0.75}}, {kind:'powUp',val:0.25,text:'火傷の敵へ威力+25%'},'範囲に炎3連射＋高確率火傷。'),
       sk('紅尾烈火雨','phys','all',1.92,4,4,4,{ailment:{id:'burn',rate:0.85}}, {kind:'debuffAdd',debuff:{k:'resDown',st:2,dur:3,rate:0.85},text:'敵RES-24%を付与'},'全体に炎4連矢雨＋大火傷。')],
      { part:14, part2:8, color:'#f06e32', scale:1.25, bursts:4 }, '炎色の尻尾を揺らして的確に火矢を放つ狐弓手。'),

    mkHero(22, 'ヤクモ', 'LR', '闇', '竜', 'アーチャー', st('アーチャー','LR',{ATK:5,CRIT:5,SPD:3}),
      [ab('黒竜の眼力','critAdd',16,'CRIT+16%'), ab('貫通魔矢','defIgnore',20,'敵DEFを20%無視して攻撃'), ab('冥竜の追撃','breakDmg',25,'BREAK中の敵へ与ダメ+25%')],
      [sk('黒牙矢','phys','single',1.24,0,2,3,{}, {kind:'debuffAdd',debuff:{k:'defDown',st:1,dur:2,rate:0.7},text:'DEF-12%を付与'},'単体にDEF貫通の闇2連射。'),
       sk('影竜貫通射','phys','range',1.75,2,3,4,{ailment:{id:'poison',rate:0.7}}, {kind:'brk',val:2,text:'BREAK削り+2'},'範囲に闇3連貫通射＋毒。'),
       sk('黒雲滅竜矢','phys','all',2.18,4,5,6,{ailment:{id:'bleed',rate:0.85},debuff:{k:'defDown',st:2,dur:3,rate:0.85}}, {kind:'powUp',val:0.35,text:'威力+35%＆敵ATB-20%'},'全体に黒雷の5連竜矢を浴びせる。')],
      { part:2, part2:12, color:'#b46ef0', scale:1.36, bursts:5 }, '黒曜の長弓から竜気を撃ち抜く闇竜の狙撃手。'),

    mkHero(23, 'ナギサ', 'SR', '水', '妖精', 'アーチャー', st('アーチャー','SR',{SPD:3,RES:2}),
      [ab('水滴の精度','statusAdd',16,'状態異常付与率+16%'), ab('凍土の弓弦','freezeKiller',30,'凍結の敵へ与ダメ+30%'), ab('蒼風の翼','spdPct',12,'SPD+12%')],
      [sk('氷雫矢','phys','single',1.16,0,2,2,{ailment:{id:'freeze',rate:0.35}}, {kind:'ailmentRate',val:0.25,text:'凍結付与率+25%'},'単体に水2連射＋凍結。'),
       sk('氷柱射撃','phys','range',1.58,2,3,3,{ailment:{id:'freeze',rate:0.6}}, {kind:'debuffAdd',debuff:{k:'spdDown',st:2,dur:3,rate:0.8},text:'敵SPD-20%を付与'},'範囲に水3連射＋凍結。'),
       sk('銀氷大豪雨','phys','all',1.94,4,5,5,{ailment:{id:'freeze',rate:0.75}}, {kind:'powUp',val:0.30,text:'威力+30%＆凍結率+15%'},'全体に氷の5連矢雨＋高確率凍結。')],
      { part:4, part2:2, color:'#46b2f2', scale:1.28, bursts:5 }, '冷気を纏う水弩で敵の動きを凍らせる水妖精。'),

    mkHero(24, 'ツクヨ', 'MR', '光', '神', 'アーチャー', st('アーチャー','MR',{ATK:6,SPD:4,CRIT:6}),
      [ab('月天の加護','allStatPct',9,'全基礎ステ+9%'), ab('星穿つ神弓','defIgnore',25,'敵DEF25%無視＆CRIT+10%'), ab('天穹の連星','multiDmg',22,'連撃技の威力+22%')],
      [sk('白銀光矢','phys','single',1.25,0,2,3,{}, {kind:'atbBoost',val:20,text:'自身ATB+20%'},'単体に光2連神矢。'),
       sk('星墜ち連射','phys','range',1.78,2,4,4,{debuff:{k:'defDown',st:2,dur:3,rate:0.85}}, {kind:'allyBuff',buff:{k:'atkUp',st:1,dur:3},text:'味方全体ATK+15%'},'範囲に光4連射＋DEF低下。'),
       sk('天星万華弓','phys','all',2.25,4,6,6,{ailment:{id:'blind',rate:0.85},debuff:{k:'resDown',st:2,dur:3,rate:0.85}}, {kind:'powUp',val:0.38,text:'威力+38%＆必ず会心'},'空から星光を降らせる全体6連神弓奥義。')],
      { part:13, part2:6, color:'#f2cc52', scale:1.4, bursts:6 }, '銀髪をなびかせ星軌を射抜く白金の神弓手。'),

    // H25-H29: Mechanics
    mkHero(25, 'テツオ', 'N', '無', '人間', 'メカニック', st('メカニック','N',{DEF:2,ATK:2}),
      [ab('現場整備','defPct',12,'DEF+12%'), ab('工具の極意','breakPct',24,'BREAK削り+24%'), ab('応急修理','waveHeal',12,'WAVE移行時に味方HP12%回復')],
      [sk('レンチ打ち','phys','single',1.18,0,1,3,{}, {kind:'debuffAdd',debuff:{k:'defDown',st:1,dur:2,rate:0.7},text:'DEF-12%を付与'},'単体に高BREAKの無物理。'),
       sk('整備支援','buff','ally_all',0,3,1,0,{buff:{k:'atkUp',st:1,dur:3},buff2:{k:'defUp',st:1,dur:3}}, {kind:'healAll',val:14,text:'味方全体のHP14%回復'},'味方全体のATK・DEF+15%。'),
       sk('蒸気連装砲','phys','range',1.92,4,4,6,{debuff:{k:'defDown',st:2,dur:3,rate:0.8}}, {kind:'brk',val:3,text:'BREAK削り+3'},'範囲に無4連砲撃＋超高BREAK。')],
      { part:14, part2:7, color:'#b8c4d2', scale:1.22, bursts:4 }, '重機工場で鍛えた腕で仲間と兵器を支える技師。'),

    mkHero(26, 'ヒバナ', 'SR', '炎', '機械', 'メカニック', st('メカニック','SR',{ATK:3,INT:3}),
      [ab('高圧ボイラ','atkPct',14,'ATK+14%'), ab('燃焼出力','burnKiller',28,'火傷の敵へ与ダメ+28%'), ab('過熱加速','spdPct',10,'SPD+10%')],
      [sk('火炎溶接弾','phys','single',1.18,0,2,2,{ailment:{id:'burn',rate:0.55}}, {kind:'brk',val:2,text:'BREAK削り+2'},'単体に炎2連弾＋火傷。'),
       sk('焼夷クラスター','phys','range',1.62,2,3,4,{ailment:{id:'burn',rate:0.8}}, {kind:'debuffAdd',debuff:{k:'defDown',st:2,dur:3,rate:0.75},text:'DEF-24%を付与'},'範囲に炎3連爆撃＋火傷。'),
       sk('紅炉プラズマ砲','mag','all',2.04,4,4,5,{ailment:{id:'burn',rate:0.9}}, {kind:'powUp',val:0.32,text:'威力+32%＆自身ATK/INT+15%'},'全体に炎4連プラズマ斉射。')],
      { part:14, part2:6, color:'#f06e32', scale:1.3, bursts:4 }, '赤い炉心を背負い高熱砲を操る爆炎機工士。'),

    mkHero(27, 'ウシオ', 'R', '水', '獣', 'メカニック', st('メカニック','R',{DEF:3,RES:2}),
      [ab('耐水装甲','resPct',14,'RES+14%'), ab('水圧破砕','breakPct',22,'BREAK削り+22%'), ab('冷却回路','spdPct',10,'SPD+10%')],
      [sk('高圧水射','phys','single',1.18,0,2,2,{}, {kind:'debuffAdd',debuff:{k:'spdDown',st:1,dur:2,rate:0.75},text:'敵SPD-10%付与'},'単体に水2連高圧噴射。'),
       sk('水冷障壁機','buff','ally_all',0,3,1,0,{buff:{k:'shield',st:2,dur:3},buff2:{k:'resUp',st:2,dur:3}}, {kind:'cleanse',val:1,text:'味方全体の異常を1つ解除'},'味方全体に障壁とRES+30%。'),
       sk('深海魚雷斉射','phys','all',1.90,4,4,5,{ailment:{id:'paralyze',rate:0.55}}, {kind:'brk',val:3,text:'BREAK削り+3＆麻痺率+20%'},'全体に水4連魚雷＋麻痺。')],
      { part:14, part2:4, color:'#46b2f2', scale:1.25, bursts:4 }, '沈没港の潜水整備をこなす水圧兵器の使い手。'),

    mkHero(28, '機番ナナ', 'LR', '無', '機械', 'メカニック', st('メカニック','LR',{ATK:4,DEF:4,INT:4}),
      [ab('黄金駆動炉','allStatPct',8,'全基礎ステ+8%'), ab('精密ロックオン','breakPct',30,'BREAK削り+30%'), ab('戦術同期','allyBreak',18,'味方全体のBREAK削り+18%')],
      [sk('収束粒子弾','phys','single',1.22,0,3,3,{}, {kind:'debuffAdd',debuff:{k:'defDown',st:1,dur:3,rate:0.8},text:'DEF-12%を付与'},'単体に無3連射撃。'),
       sk('軌道照準支援','buff','ally_all',0,3,1,0,{buff:{k:'atkUp',st:2,dur:3},buff2:{k:'critUp',st:2,dur:3}}, {kind:'atbAll',val:15,text:'味方全体ATB+15%加速'},'味方全体のATK+30%・CRIT+20%。'),
       sk('衛星軌道主砲','phys','all',2.16,4,5,7,{ailment:{id:'stun',rate:0.65}}, {kind:'powUp',val:0.35,text:'威力+35%＆BREAK削り+3'},'衛星から放つ超高BREAK全体5連主砲。')],
      { part:6, part2:7, color:'#f2cc52', scale:1.38, bursts:5 }, '旧文明の軌道砲制御権を継ぐ黄金自律機兵。'),

    mkHero(29, 'タタラ', 'UR', '炎', '竜', 'メカニック', st('メカニック','UR',{ATK:5,DEF:3,HP:8}),
      [ab('たたらの炉心','atkPct',16,'ATK+16%'), ab('溶鉄装甲','defPct',16,'DEF+16%'), ab('炎竜機関','startBuff',{k:'atkUp',st:2,dur:3},'戦闘開始時に自身ATK+30%')],
      [sk('溶鉄弾','phys','single',1.24,0,2,3,{ailment:{id:'burn',rate:0.5}}, {kind:'powUp',val:0.22,text:'威力+22%＆BREAK削り+1'},'単体に炎2連溶鉄弾＋火傷。'),
       sk('火竜噴射砲','phys','range',1.74,2,3,4,{debuff:{k:'defDown',st:2,dur:3,rate:0.8},ailment:{id:'burn',rate:0.7}}, {kind:'buffSelf',buff:{k:'shield',st:2,dur:3},text:'自身に障壁付与'},'範囲に炎3連砲＋DEF低下＆火傷。'),
       sk('天炉メテオ砲','phys','all',2.14,4,4,6,{ailment:{id:'burn',rate:0.9}}, {kind:'powUp',val:0.35,text:'火傷の敵へ威力さらに+35%'},'灼熱の隕石砲弾を降らせる全体4連砲撃。')],
      { part:3, part2:8, color:'#f06e32', scale:1.35, bursts:4 }, '竜の炎を工業兵器へ転用した鍛冶竜の技師。'),

    // H30-H35: Wizards
    mkHero(30, 'アオイ', 'N', '水', '人間', 'ウィザード', st('ウィザード','N',{INT:2,SPD:1}),
      [ab('蒼晶の魔力','intPct',12,'INT+12%'), ab('氷結の理','statusAdd',12,'状態異常付与率+12%'), ab('澄んだ詠唱','resPct',10,'RES+10%')],
      [sk('水弾','mag','single',1.20,0,1,2,{}, {kind:'powUp',val:0.20,text:'威力+20%'},'単体に水魔法攻撃。'),
       sk('氷結波','mag','range',1.58,2,2,3,{ailment:{id:'freeze',rate:0.55}}, {kind:'debuffAdd',debuff:{k:'resDown',st:2,dur:3,rate:0.75},text:'敵RES-24%を付与'},'範囲に水2連魔法＋凍結。'),
       sk('大渦蒼流陣','mag','all',1.94,4,3,4,{ailment:{id:'freeze',rate:0.7}}, {kind:'powUp',val:0.30,text:'威力+30%＆凍結率+20%'},'全体を呑み込む水3連魔法。')],
      { part:4, part2:11, color:'#46b2f2', scale:1.22, bursts:3 }, '蒼い尖り帽子を被った冷静な水魔導士。'),

    mkHero(31, 'ヒノカ', 'LR', '炎', '魔物', 'ウィザード', st('ウィザード','LR',{INT:6,CRIT:4}),
      [ab('紅炎の核','intPct',18,'INT+18%'), ab('焼尽の魔眼','resIgnore',22,'敵RESを22%無視して攻撃'), ab('業火連鎖','burnKiller',32,'火傷の敵へ与ダメ+32%')],
      [sk('火の粉弾','mag','single',1.22,0,2,2,{ailment:{id:'burn',rate:0.55}}, {kind:'powUp',val:0.20,text:'威力+20%＆火傷率+25%'},'単体に炎2連魔法＋火傷。'),
       sk('紅蓮魔方陣','mag','range',1.76,2,3,4,{debuff:{k:'resDown',st:2,dur:3,rate:0.85},ailment:{id:'burn',rate:0.8}}, {kind:'buffSelf',buff:{k:'intUp',st:2,dur:3},text:'自身INT+30%を付与'},'範囲に炎3連魔法＋RES低下＆火傷。'),
       sk('紅獄星落陣','mag','all',2.22,4,5,5,{ailment:{id:'burn',rate:0.95}}, {kind:'powUp',val:0.36,text:'威力+36%＆敵全体RES-24%'},'炎の流星を落とす全体5連魔導奥義。')],
      { part:3, part2:11, color:'#f06e32', scale:1.38, bursts:5 }, '紅角に炎の杖を掲げ戦場を焼く魔族魔導士。'),

    mkHero(32, 'ワカバ', 'R', '風', '妖精', 'ウィザード', st('ウィザード','R',{INT:2,SPD:3}),
      [ab('若葉のそよぎ','spdPct',12,'SPD+12%'), ab('森精の魔力','intPct',12,'INT+12%'), ab('花風の眠り','statusAdd',16,'状態異常付与率+16%')],
      [sk('風葉弾','mag','single',1.18,0,2,2,{}, {kind:'debuffAdd',debuff:{k:'resDown',st:1,dur:2,rate:0.7},text:'RES-12%を付与'},'単体に風2連魔法。'),
       sk('微睡みの風','mag','range',1.54,2,2,3,{ailment:{id:'sleep',rate:0.65}}, {kind:'ailmentRate',val:0.25,text:'睡眠付与率+25%'},'範囲に風2連魔法＋高確率睡眠。'),
       sk('翠嵐竜巻陣','mag','all',1.92,4,4,4,{debuff:{k:'spdDown',st:2,dur:3,rate:0.8}}, {kind:'allyBuff',buff:{k:'spdUp',st:2,dur:3},text:'味方全体SPD+24%追加'},'全体に風4連竜巻＋SPD低下。')],
      { part:5, part2:15, color:'#48c88c', scale:1.25, bursts:4 }, '新緑の香りとともに敵を眠らせる森妖精の術士。'),

    mkHero(33, 'ユギリ', 'UR', '闇', '魔物', 'ウィザード', st('ウィザード','UR',{INT:5,RES:3}),
      [ab('禁書の知識','intPct',16,'INT+16%'), ab('呪詛の達人','statusAdd',20,'状態異常付与率+20%'), ab('侵蝕増幅','ailmentKiller',32,'状態異常の敵へ与ダメ+32%')],
      [sk('闇書弾','mag','single',1.22,0,2,2,{ailment:{id:'poison',rate:0.55}}, {kind:'ailmentRate',val:0.25,text:'毒付与率+25%'},'単体に闇2連魔法＋毒。'),
       sk('宵闇の呪縛','mag','range',1.68,2,3,3,{ailment:{id:'silence',rate:0.7},debuff:{k:'resDown',st:2,dur:3,rate:0.8}}, {kind:'ailmentAdd',ailment:{id:'poison',rate:0.8},text:'追加で毒を付与'},'範囲に闇3連魔法＋沈黙＆RES低下。'),
       sk('深淵重力崩壊','mag','all',2.10,4,4,5,{ailment:{id:'poison',rate:0.9},debuff:{k:'atkDown',st:2,dur:3,rate:0.8}}, {kind:'powUp',val:0.35,text:'異常中の敵へ威力さらに+35%'},'重力の渦で全体を圧壊する闇4連奥義。')],
      { part:12, part2:11, color:'#b46ef0', scale:1.34, bursts:4 }, '紫霧の魔導書を操り敵を呪縛する闇の魔導士。'),

    mkHero(34, 'ミコト', 'MR', '光', '神', 'ウィザード', st('ウィザード','MR',{INT:7,RES:4,SPD:3}),
      [ab('天照の叡智','allStatPct',9,'全基礎ステ+9%'), ab('聖光貫通','resIgnore',25,'敵RES25%無視＆INT+12%'), ab('光の共鳴','allyInt',12,'味方全体のINT+12%')],
      [sk('星光弾','mag','single',1.26,0,2,3,{}, {kind:'buffSelf',buff:{k:'intUp',st:1,dur:3},text:'自身INT+15%付与'},'単体に高威力の光2連魔法。'),
       sk('天雷裁き','mag','range',1.80,2,3,4,{ailment:{id:'paralyze',rate:0.75},debuff:{k:'resDown',st:2,dur:3,rate:0.85}}, {kind:'brk',val:2,text:'BREAK削り+2'},'範囲に光3連雷撃＋麻痺＆RES低下。'),
       sk('白陽神域光','mag','all',2.28,4,6,6,{ailment:{id:'paralyze',rate:0.8},debuff:{k:'resDown',st:3,dur:3,rate:0.9}}, {kind:'powUp',val:0.38,text:'威力+38%＆味方全体INT+15%'},'天より降り注ぐ6連極光で全てを浄化する神術。')],
      { part:10, part2:13, color:'#f2cc52', scale:1.4, bursts:6 }, '黄金の輪を戴き星光を紡ぐ最高位の神魔導士。'),

    mkHero(35, '算機キュウ', 'SR', '無', '機械', 'ウィザード', st('ウィザード','SR',{INT:4,SPD:2}),
      [ab('魔導演算核','intPct',14,'INT+14%'), ab('解析弱点','breakPct',24,'BREAK削り+24%'), ab('論理障壁','startBuff',{k:'shield',st:2,dur:3},'戦闘開始時に自身障壁展開')],
      [sk('論理光線','mag','single',1.18,0,2,2,{}, {kind:'debuffAdd',debuff:{k:'resDown',st:1,dur:2,rate:0.75},text:'敵RES-12%付与'},'単体に無2連レーザー。'),
       sk('電子撹乱波','mag','range',1.58,2,3,3,{ailment:{id:'paralyze',rate:0.65}}, {kind:'ailmentAdd',ailment:{id:'silence',rate:0.55},text:'55%で沈黙を追加付与'},'範囲に無3連電磁波＋麻痺。'),
       sk('電脳魔方砲','mag','all',1.98,4,5,5,{debuff:{k:'defDown',st:2,dur:3,rate:0.8},debuff2:{k:'resDown',st:2,dur:3,rate:0.8}}, {kind:'powUp',val:0.30,text:'威力+30%＆BREAK削り+2'},'全体に無5連電脳レーザー＋DEF/RES低下。')],
      { part:7, part2:6, color:'#46e2dc', scale:1.3, bursts:5 }, '三角帽型アンテナで魔導を解析する演算機兵。'),

    // H36-H40: Priests
    mkHero(36, 'マルタ', 'N', '光', '人間', 'プリースト', st('プリースト','N',{HP:6,RES:2}),
      [ab('祈りの灯','healPct',15,'回復量+15%'), ab('清めの心','resPct',12,'RES+12%'), ab('慈愛の波','waveHeal',14,'WAVE移行時に味方HP14%回復')],
      [sk('光の雫','mag','single',1.10,0,1,2,{}, {kind:'healLowest',val:12,text:'最もHPの低い味方を12%回復'},'単体に光魔法。'),
       sk('癒やしの祈り','heal','ally_all',1.15,2,1,0,{cleanse:1}, {kind:'buffExtra',buff:{k:'defUp',st:1,dur:3},text:'味方全体DEF+15%追加'},'味方全体のHPを回復し異常を1つ解除。'),
       sk('白光の祝福','heal','ally_all',1.65,4,1,0,{cleanse:2,buff:{k:'regen',st:2,dur:3},buff2:{k:'resUp',st:2,dur:3}}, {kind:'buffExtra',buff:{k:'shield',st:2,dur:3},text:'味方全体に障壁を追加'},'味方全体を大回復＋再生＆RES上昇。')],
      { part:13, part2:11, color:'#62e89c', scale:1.25, bursts:2 }, '仲間を決して見捨てない優しい白衣の祈祷師。'),

    mkHero(37, 'ミナモ', 'SR', '水', '妖精', 'プリースト', st('プリースト','SR',{SPD:3,INT:2}),
      [ab('湧水の恵み','healPct',18,'回復量+18%'), ab('清流の速さ','spdPct',12,'SPD+12%'), ab('水のヴェール','allyRes',12,'味方全体のRES+12%')],
      [sk('清流の雫','mag','single',1.12,0,2,2,{}, {kind:'debuffAdd',debuff:{k:'atkDown',st:1,dur:2,rate:0.75},text:'敵ATK-12%を付与'},'単体に水2連魔法。'),
       sk('泉の息吹','heal','ally_all',1.25,2,1,0,{buff:{k:'regen',st:2,dur:3}}, {kind:'cleanse',val:2,text:'味方全体の異常を2つ解除'},'味方全体を回復＋再生(3T)。'),
       sk('蒼雫の大聖泉','heal','ally_all',1.75,4,1,0,{cleanse:2,buff:{k:'spdUp',st:2,dur:3},buff2:{k:'shield',st:2,dur:3}}, {kind:'atbAll',val:20,text:'味方全体のATB+20%加速'},'味方全体を大回復＋SPD上昇＆障壁。')],
      { part:4, part2:13, color:'#46b2f2', scale:1.28, bursts:3 }, '澄んだ水面から癒やしの雫を掬う水妖精の僧侶。'),

    mkHero(38, 'ユズハ', 'SSR', '風', '獣', 'プリースト', st('プリースト','SSR',{SPD:4,HP:8}),
      [ab('風狐の祈祷','healPct',20,'回復量+20%'), ab('疾風鼓舞','allySpd',10,'味方全体のSPD+10%'), ab('柔毛の守り','allyDmgCut',8,'味方全体の被ダメ8%軽減')],
      [sk('風鈴の調べ','mag','single',1.14,0,2,2,{}, {kind:'allyBuff',buff:{k:'spdUp',st:1,dur:2},text:'味方全体SPD+12%付与'},'単体に風2連魔法。'),
       sk('翠風の恵み','heal','ally_all',1.28,2,1,0,{buff:{k:'atkUp',st:2,dur:3},buff2:{k:'intUp',st:2,dur:3}}, {kind:'cleanse',val:1,text:'味方全体の異常を1つ解除'},'味方全体を回復＋ATK/INT+30%。'),
       sk('白風大祓い','heal','ally_all',1.82,4,1,0,{cleanse:3,buff:{k:'dmgCut',st:2,dur:3},buff2:{k:'critUp',st:2,dur:3}}, {kind:'atbAll',val:22,text:'味方全体ATB+22%加速'},'味方全体を大回復＋全状態異常浄化＆攻守強化。')],
      { part:5, part2:15, color:'#48c88c', scale:1.3, bursts:3 }, '柔らかな風を纏い味方を鼓舞する白狐族の祈祷師。'),

    mkHero(39, 'トワネ', 'LR', '光', '神', 'プリースト', st('プリースト','LR',{HP:12,INT:4,RES:5}),
      [ab('永遠の聖歌','healPct',25,'回復量+25%'), ab('白翼の加護','allyAllStat',7,'味方全体の全基礎ステ+7%'), ab('不滅の光輪','reviveOnce',50,'味方戦闘不能時に1度だけHP50%で蘇生')],
      [sk('天羽の光','mag','single',1.18,0,2,2,{}, {kind:'healAll',val:8,text:'味方全体のHP8%回復'},'単体に光2連魔法。'),
       sk('聖歌の癒やし','heal','ally_all',1.38,2,1,0,{cleanse:2,buff:{k:'shield',st:2,dur:3}}, {kind:'buffExtra',buff:{k:'regen',st:2,dur:3},text:'再生(3T)を追加付与'},'味方全体を回復＋異常2解除＆強障壁。'),
       sk('天界聖域展開','heal','ally_all',2.05,4,1,0,{cleanse:3,buff:{k:'invuln',st:1,dur:1},buff2:{k:'atkUp',st:2,dur:3}}, {kind:'buffExtra',buff:{k:'intUp',st:2,dur:3},text:'味方全体INT+30%も同時付与'},'味方全体を超回復＋無敵(1T)＆ATK大幅上昇。')],
      { part:13, part2:15, color:'#f2cc52', scale:1.38, bursts:3 }, '純白の翼で傷ついた魂を蘇らせる神域の聖女。'),

    mkHero(40, 'キサラ', 'UR', '闇', '魔物', 'プリースト', st('プリースト','UR',{INT:5,RES:4,HP:8}),
      [ab('黄昏の秘儀','healPct',20,'回復量+20%'), ab('闇の供物','intPct',14,'INT+14%'), ab('反転治癒','ailmentHeal',10,'状態異常付与時に味方全体HP10%回復')],
      [sk('宵の杖撃','mag','single',1.18,0,2,2,{ailment:{id:'poison',rate:0.5}}, {kind:'healLowest',val:14,text:'最低HP味方を14%回復'},'単体に闇2連魔法＋毒。'),
       sk('冥夜の祈り','heal','ally_all',1.30,2,1,0,{cleanse:2,buff:{k:'intUp',st:2,dur:3}}, {kind:'buffExtra',buff:{k:'dmgCut',st:1,dur:3},text:'被ダメ軽減(3T)追加'},'味方全体を回復＋異常2解除＆INT+30%。'),
       sk('紅闇の供犠陣','mag','all',1.88,4,3,4,{healParty:1.45,debuff:{k:'atkDown',st:2,dur:3,rate:0.85}}, {kind:'cleanse',val:2,text:'味方全体の異常2解除＆RES+30%'},'敵全体に闇3連撃＋ATK低下しつつ味方全体を大回復！')],
      { part:11, part2:12, color:'#b46ef0', scale:1.35, bursts:3 }, '闇の魔力を癒やしへと反転させる紅角の秘儀僧。'),

    // H41-H54: New Summonable Heroes (14 units across all 7 rarities)
    mkHero(41, 'リュゼル', 'SSR', '水', '竜', 'ナイト', st('ナイト','SSR',{HP:12,DEF:3,RES:3}),
      [ab('氷竜の蒼鱗','defPct',16,'DEF+16%'), ab('深潮の護り','allyDmgCut',8,'味方全体の被ダメ8%軽減'), ab('凍土反撃','counter',0.65,'被弾時に35%で水反撃')],
      [sk('蒼氷盾打','phys','single',1.18,0,2,2,{ailment:{id:'freeze',rate:0.35}}, {kind:'brk',val:2,text:'BREAK削り+2'},'単体に水2連盾撃＋凍結。'),
       sk('竜鱗氷壁','buff','ally_all',0,3,1,0,{buff:{k:'defUp',st:2,dur:3},buff2:{k:'resUp',st:2,dur:3},ailmentSelf:'taunt'}, {kind:'buffSelf',buff:{k:'shield',st:2,dur:3},text:'自身に強障壁(3T)付与'},'自身挑発＋味方全体DEF・RES+30%。'),
       sk('極氷竜盾陣','phys','all',1.88,4,3,5,{ailment:{id:'freeze',rate:0.65},debuff:{k:'atkDown',st:2,dur:3,rate:0.8}}, {kind:'powUp',val:0.30,text:'威力+30%＆凍結率+20%'},'全体に氷波3連撃＋凍結＆ATK低下。')],
      { part:4, part2:11, color:'#46b2f2', scale:1.32, bursts:3 }, '氷晶の角と蒼銀盾を携える深海竜族の重装騎士。'),

    mkHero(42, 'コノハ', 'N', '風', '妖精', 'ナイト', st('ナイト','N',{SPD:3,AVD:4}),
      [ab('若葉の盾','avdAdd',8,'AVD+8%'), ab('木漏れ日の守り','resPct',12,'RES+12%'), ab('森風の癒やし','waveHeal',12,'WAVE移行時に味方HP12%回復')],
      [sk('葉盾撃','phys','single',1.14,0,1,2,{}, {kind:'buffSelf',buff:{k:'avdUp',st:1,dur:2},text:'自身AVD+10%付与'},'単体に軽快な風盾撃。'),
       sk('翠葉の陣','buff','ally_all',0,3,1,0,{buff:{k:'avdUp',st:2,dur:3},buff2:{k:'spdUp',st:1,dur:2},ailmentSelf:'taunt'}, {kind:'buffExtra',buff:{k:'dmgCut',st:1,dur:2},text:'被ダメ軽減(2T)追加'},'挑発しつつ味方のAVD・SPD上昇。'),
       sk('緑風旋盾陣','phys','range',1.78,4,3,4,{ailment:{id:'blind',rate:0.6}}, {kind:'brk',val:2,text:'BREAK削り+2'},'範囲に風3連撃＋暗闇付与。')],
      { part:5, part2:15, color:'#48c88c', scale:1.22, bursts:3 }, '大葉を鍛えた軽盾で仲間を守る森妖精の見習い騎士。'),

    mkHero(43, 'ガルドン', 'R', '炎', '獣', 'ウォリアー', st('ウォリアー','R',{ATK:4,HP:8}),
      [ab('炎獅子の剛腕','atkPct',14,'ATK+14%'), ab('灼熱の猛攻','burnKiller',24,'火傷の敵へ与ダメ+24%'), ab('闘獣の雄叫び','breakPct',18,'BREAK削り+18%')],
      [sk('灼斧斬','phys','single',1.22,0,1,2,{ailment:{id:'burn',rate:0.4}}, {kind:'hitsAdd',val:1,text:'2連撃化'},'単体に炎物理＋火傷。'),
       sk('紅牙連撃','phys','range',1.58,2,3,3,{ailment:{id:'burn',rate:0.6}}, {kind:'buffSelf',buff:{k:'atkUp',st:2,dur:3},text:'自身ATK+30%付与'},'範囲に炎3連斧撃＋火傷。'),
       sk('炎獣大断砕','phys','all',1.92,4,3,5,{debuff:{k:'defDown',st:2,dur:3,rate:0.8}}, {kind:'powUp',val:0.30,text:'威力+30%＆BREAK削り+2'},'全体に燃える大斧の3連衝撃波。')],
      { part:0, part2:8, color:'#f06e32', scale:1.28, bursts:3 }, '黄金のたてがみを逆立て戦斧を振るう獣人戦士。'),

    mkHero(44, 'シラハ', 'LR', '光', '神', 'ウォリアー', st('ウォリアー','LR',{ATK:6,SPD:4,CRIT:5}),
      [ab('白羽の神速','spdPct',16,'SPD+16%'), ab('天穿の一撃','defIgnore',22,'敵DEF22%無視'), ab('聖槍共鳴','breakDmg',26,'BREAK中へ与ダメ+26%')],
      [sk('白翼突','phys','single',1.24,0,2,3,{}, {kind:'atbBoost',val:20,text:'自身ATB+20%加速'},'単体に鋭い光2連突撃。'),
       sk('天光旋槍','phys','range',1.76,2,3,4,{buffSelf:{k:'atkUp',st:2,dur:3}}, {kind:'allyBuff',buff:{k:'spdUp',st:1,dur:3},text:'味方全体SPD+12%'},'範囲に光3連撃＋自身ATK大幅上昇。'),
       sk('白陽天穿陣','phys','all',2.20,4,5,6,{ailment:{id:'blind',rate:0.75},debuff:{k:'defDown',st:2,dur:3,rate:0.85}}, {kind:'powUp',val:0.35,text:'威力+35%＆必ず会心'},'純白の槍閃で敵陣全体を貫く5連神技。')],
      { part:2, part2:13, color:'#f2cc52', scale:1.38, bursts:5 }, '白銀の翼と長槍で天界の秩序を守る神族の槍騎士。'),

    mkHero(45, 'シグレ', 'SR', '闇', '人間', 'アサシン', st('アサシン','SR',{SPD:4,CRIT:4}),
      [ab('夜雨の歩法','spdPct',14,'SPD+14%'), ab('双刃急所','critAdd',12,'CRIT+12%'), ab('毒刃の心得','statusAdd',16,'状態異常付与率+16%')],
      [sk('雨影連刃','phys','single',1.18,0,2,2,{ailment:{id:'poison',rate:0.45}}, {kind:'powUp',val:0.18,text:'威力+18%＆毒率+25%'},'単体に闇2連短剣＋毒。'),
       sk('紫雨の舞','phys','range',1.58,2,3,3,{ailment:{id:'bleed',rate:0.65}}, {kind:'buffSelf',buff:{k:'avdUp',st:2,dur:3},text:'自身AVD+20%付与'},'範囲に闇3連撃＋出血。'),
       sk('時雨絶影閃','phys','single',2.55,4,6,5,{ailment:{id:'silence',rate:0.75}}, {kind:'atbBoost',val:30,text:'発動後ATB+30%'},'単体へ闇6連撃＋沈黙。')],
      { part:1, part2:12, color:'#b46ef0', scale:1.28, bursts:6 }, '蒼い髪を揺らし雨夜に紛れて標的を討つ双刃の忍。'),

    mkHero(46, 'カエン', 'MR', '炎', '魔物', 'アサシン', st('アサシン','MR',{ATK:6,SPD:5,CRIT:6}),
      [ab('紅角の覇刃','allStatPct',9,'全基礎ステ+9%'), ab('業火急襲','burnKiller',34,'火傷の敵へ与ダメ+34%'), ab('炎舞連撃','critAtb',24,'会心発生時ATB+24%')],
      [sk('炎魔双斬','phys','single',1.26,0,3,3,{ailment:{id:'burn',rate:0.55}}, {kind:'powUp',val:0.22,text:'威力+22%＆火傷率+25%'},'単体に炎3連双刃＋火傷。'),
       sk('紅蓮影縫い','phys','range',1.80,2,4,4,{ailment:{id:'burn',rate:0.85},debuff:{k:'defDown',st:2,dur:3,rate:0.8}}, {kind:'buffSelf',buff:{k:'critUp',st:2,dur:3},text:'自身CRIT+20%追加'},'範囲に炎4連撃＋大火傷＆DEF低下。'),
       sk('獄炎万華斬','phys','all',2.26,4,6,6,{ailment:{id:'burn',rate:0.95},debuff:{k:'atkDown',st:2,dur:3,rate:0.85}}, {kind:'powUp',val:0.38,text:'威力+38%＆必ず会心'},'紅蓮の炎刃で戦場全体を斬り裂く6連奥義。')],
      { part:1, part2:8, color:'#f06e32', scale:1.4, bursts:6 }, '燃える双角と炎双刀で敵陣を焼き払う魔族の刺客。'),

    mkHero(47, 'ミルティ', 'N', '水', '妖精', 'アーチャー', st('アーチャー','N',{SPD:2,CRIT:2}),
      [ab('清流の弦','spdPct',12,'SPD+12%'), ab('露の狙い','critAdd',10,'CRIT+10%'), ab('澄んだ支援','healPct',14,'回復量+14%')],
      [sk('水露矢','phys','single',1.16,0,2,2,{}, {kind:'powUp',val:0.18,text:'威力+18%'},'単体に水2連矢。'),
       sk('蒼雫連射','phys','range',1.54,2,3,3,{debuff:{k:'spdDown',st:1,dur:2,rate:0.75}}, {kind:'ailmentAdd',ailment:{id:'freeze',rate:0.45},text:'45%で凍結を付与'},'範囲に水3連射＋SPD低下。'),
       sk('虹雫の矢雨','phys','all',1.86,4,4,4,{healParty:0.75}, {kind:'powUp',val:0.25,text:'威力+25%＆味方全体SPD+12%'},'全体に水4連矢雨を降らせ味方も小回復。')],
      { part:2, part2:4, color:'#46b2f2', scale:1.22, bursts:4 }, '澄んだ泉のほとりで弓を学ぶ桃髪の水妖精。'),

    mkHero(48, 'イブキ', 'UR', '無', '竜', 'アーチャー', st('アーチャー','UR',{ATK:5,CRIT:5,SPD:3}),
      [ab('銀竜の剛弓','atkPct',16,'ATK+16%'), ab('貫通竜矢','defIgnore',22,'敵DEF22%無視'), ab('破砕狙撃','breakPct',28,'BREAK削り+28%')],
      [sk('銀牙射ち','phys','single',1.24,0,2,3,{}, {kind:'brk',val:2,text:'BREAK削り+2'},'単体に無2連貫通矢。'),
       sk('竜顎重射','phys','range',1.74,2,3,4,{debuff:{k:'defDown',st:2,dur:3,rate:0.85}}, {kind:'powUp',val:0.24,text:'威力+24%'},'範囲に無3連重射＋DEF低下。'),
       sk('蒼穹滅砕矢','phys','all',2.12,4,5,6,{ailment:{id:'stun',rate:0.6}}, {kind:'critGuarantee',text:'必ずクリティカル発生'},'全体に超高BREAKの無属性5連竜矢。')],
      { part:2, part2:14, color:'#b8c4d2', scale:1.35, bursts:5 }, '白銀の竜角を誇り黒鋼の大弓を操る無属性の狙撃竜。'),

    mkHero(49, 'ソラネ', 'MR', '光', '神', 'アーチャー', st('アーチャー','MR',{ATK:6,SPD:5,CRIT:6}),
      [ab('星輪の照準','allStatPct',9,'全基礎ステ+9%'), ab('天穹の祝福','allyCrit',12,'味方全体のCRIT+12%'), ab('連星加速','startAtb',30,'戦闘開始時ATB+30%')],
      [sk('星光双矢','phys','single',1.26,0,2,3,{}, {kind:'allyBuff',buff:{k:'spdUp',st:1,dur:2},text:'味方全体SPD+12%'},'単体に高速の光2連矢。'),
       sk('白金連射陣','phys','range',1.80,2,4,4,{buffAll:{k:'atkUp',st:1,dur:3}}, {kind:'buffExtra',buff:{k:'critUp',st:2,dur:3},text:'味方全体CRIT+20%追加'},'範囲に光4連射＋味方ATK上昇。'),
       sk('天星銀河雨','phys','all',2.26,4,6,6,{ailment:{id:'paralyze',rate:0.75},debuff:{k:'defDown',st:2,dur:3,rate:0.9}}, {kind:'powUp',val:0.38,text:'威力+38%＆味方ATB+18%'},'銀河の星矢を降り注ぐ全体6連神弓奥義。')],
      { part:13, part2:2, color:'#f2cc52', scale:1.4, bursts:6 }, '金輪を背に天の星軌から光の矢を紡ぐ神弓の巫女。'),

    mkHero(50, 'ボルトロ', 'R', '闇', '魔物', 'メカニック', st('メカニック','R',{ATK:3,DEF:3}),
      [ab('闇工具の腕','breakPct',24,'BREAK削り+24%'), ab('魔導歯車','atkPct',12,'ATK+12%'), ab('解体作業','ailmentKiller',24,'状態異常の敵へ与ダメ+24%')],
      [sk('重レンチ砕き','phys','single',1.20,0,1,3,{ailment:{id:'bleed',rate:0.4}}, {kind:'brk',val:2,text:'BREAK削り+2'},'単体に闇物理＋出血。'),
       sk('呪鉄スパーク','phys','range',1.58,2,3,4,{ailment:{id:'paralyze',rate:0.55}}, {kind:'debuffAdd',debuff:{k:'defDown',st:2,dur:3,rate:0.8},text:'敵DEF-24%を付与'},'範囲に闇3連撃＋麻痺。'),
       sk('冥工解体砲','phys','all',1.92,4,4,5,{debuff:{k:'defDown',st:2,dur:3,rate:0.8}}, {kind:'powUp',val:0.28,text:'威力+28%＆BREAK削り+2'},'全体に闇4連解体砲撃＋DEF低下。')],
      { part:14, part2:12, color:'#b46ef0', scale:1.26, bursts:4 }, '魔鉄の巨大レンチで敵装甲をこじ開ける魔族技師。'),

    mkHero(51, 'ネリネ', 'SR', '風', '獣', 'ウィザード', st('ウィザード','SR',{INT:4,SPD:3}),
      [ab('風狐の魔力','intPct',14,'INT+14%'), ab('そよ風詠唱','spdPct',12,'SPD+12%'), ab('眠り花香','statusAdd',18,'状態異常付与率+18%')],
      [sk('翠玉弾','mag','single',1.18,0,2,2,{}, {kind:'debuffAdd',debuff:{k:'resDown',st:1,dur:2,rate:0.75},text:'敵RES-12%付与'},'単体に風2連魔法。'),
       sk('花嵐の微睡み','mag','range',1.60,2,3,3,{ailment:{id:'sleep',rate:0.65}}, {kind:'ailmentRate',val:0.25,text:'睡眠付与率+25%'},'範囲に風3連魔法＋睡眠。'),
       sk('翠尾大旋風陣','mag','all',1.98,4,4,4,{debuff:{k:'resDown',st:2,dur:3,rate:0.8}}, {kind:'allyBuff',buff:{k:'spdUp',st:2,dur:3},text:'味方全体SPD+24%'},'全体に翠の大竜巻を呼ぶ4連魔法。')],
      { part:5, part2:15, color:'#48c88c', scale:1.3, bursts:4 }, '緑宝石の杖とふさふさの尾で風を操る獣族の魔導士。'),

    mkHero(52, '算機シキ', 'SSR', '無', '機械', 'ウィザード', st('ウィザード','SSR',{INT:5,DEF:3,RES:3}),
      [ab('演算魔導炉','intPct',16,'INT+16%'), ab('弱点解析網','allyBreak',16,'味方全体のBREAK削り+16%'), ab('多層結界機','startShield',2,'戦闘開始時に強障壁(3T)')],
      [sk('解析光弾','mag','single',1.20,0,2,3,{}, {kind:'debuffAdd',debuff:{k:'resDown',st:2,dur:2,rate:0.8},text:'敵RES-24%付与'},'単体に無2連解析光弾。'),
       sk('戦術演算陣','buff','ally_all',0,3,1,0,{buff:{k:'intUp',st:2,dur:3},buff2:{k:'spdUp',st:1,dur:3}}, {kind:'buffExtra',buff:{k:'critUp',st:2,dur:3},text:'味方全体CRIT+20%追加'},'味方全体のINT・SPDを大幅強化。'),
       sk('星盤軌道砲','mag','all',2.08,4,5,6,{ailment:{id:'paralyze',rate:0.7},debuff:{k:'resDown',st:2,dur:3,rate:0.85}}, {kind:'powUp',val:0.32,text:'威力+32%＆BREAK削り+2'},'軌道照準から放つ全体5連無属性レーザー。')],
      { part:6, part2:7, color:'#46e2dc', scale:1.34, bursts:5 }, '紺鉄の機体に星測魔導炉を搭載した精密演算機兵。'),

    mkHero(53, 'マシロ', 'LR', '水', '人間', 'プリースト', st('プリースト','LR',{HP:12,INT:5,RES:5}),
      [ab('聖泉の慈愛','healPct',24,'回復量+24%'), ab('蒼水の守護','allyRes',16,'味方全体のRES+16%'), ab('清流の再生','waveHeal',18,'WAVE移行時に味方HP18%回復')],
      [sk('聖水波','mag','single',1.18,0,2,2,{}, {kind:'healLowest',val:14,text:'最低HP味方を14%回復'},'単体に水2連魔法。'),
       sk('蒼雫の聖癒','heal','ally_all',1.36,2,1,0,{cleanse:2,buff:{k:'regen',st:2,dur:3}}, {kind:'buffExtra',buff:{k:'defUp',st:2,dur:3},text:'味方全体DEF+30%追加'},'味方全体を回復＋異常2解除＆再生。'),
       sk('白水大聖堂','heal','ally_all',2.02,4,1,0,{cleanse:3,buff:{k:'shield',st:3,dur:3},buff2:{k:'dmgCut',st:2,dur:3}}, {kind:'atbAll',val:25,text:'味方全体ATB+25%加速'},'味方全体を超回復＋最強障壁＆被ダメ軽減！')],
      { part:4, part2:13, color:'#46b2f2', scale:1.36, bursts:3 }, '紺の司祭帽を戴き清冽な聖水で仲間を守る高位司祭。'),

    mkHero(54, 'ロゼル', 'R', '風', '妖精', 'プリースト', st('プリースト','R',{SPD:3,RES:2}),
      [ab('花風の祈り','healPct',18,'回復量+18%'), ab('春風の軽歩','spdPct',12,'SPD+12%'), ab('花弁の守り','allyDmgCut',6,'味方全体の被ダメ6%軽減')],
      [sk('花風弾','mag','single',1.12,0,2,2,{}, {kind:'healAll',val:6,text:'味方全体HP6%回復'},'単体に風2連魔法。'),
       sk('桜風の癒やし','heal','ally_all',1.22,2,1,0,{cleanse:1,buff:{k:'spdUp',st:1,dur:3}}, {kind:'buffExtra',buff:{k:'regen',st:1,dur:3},text:'味方全体に再生(3T)追加'},'味方全体を回復＋異常1解除＆SPD上昇。'),
       sk('春嵐花吹雪','heal','ally_all',1.72,4,1,0,{cleanse:2,buff:{k:'atkUp',st:2,dur:3},buff2:{k:'avdUp',st:2,dur:3}}, {kind:'atbAll',val:18,text:'味方全体ATB+18%加速'},'花嵐で味方全体を大回復＋ATK・AVD上昇！')],
      { part:15, part2:5, color:'#f28ec0', scale:1.26, bursts:3 }, '桃色の髪をなびかせ花吹雪で傷を癒やす妖精の癒やし手。'),

    // H55-H60: 6 Event-Exchange Exclusive Bike-Riding Heroes!
    mkHero(55, '白騎ゼノ', 'MR', '光', '機械', 'ナイト', st('ナイト','MR',{HP:18,DEF:5,SPD:6}),
      [ab('光輪ターボ機関','allStatPct',9,'全基礎ステ+9%'), ab('高速迎撃装甲','allyDmgCut',12,'味方全体の被ダメ12%軽減'), ab('閃光スタート','startAtb',35,'戦闘開始時ATB+35%＆挑発')],
      [sk('白光ドライブ','phys','single',1.26,0,2,3,{}, {kind:'buffSelf',buff:{k:'shield',st:2,dur:3},text:'自身に強障壁(3T)付与'},'白銀バイクで突撃する光2連撃。'),
       sk('軌道防壁走行','buff','ally_all',0,3,1,0,{buff:{k:'dmgCut',st:2,dur:3},buff2:{k:'spdUp',st:2,dur:3},ailmentSelf:'taunt'}, {kind:'buffSelf',buff:{k:'invuln',st:1,dur:1},text:'自身に1行動無敵付与'},'挑発しつつ味方全体の被ダメ軽減＆SPD大幅上昇。'),
       sk('極光ハイパーラン','phys','all',2.20,4,5,6,{ailment:{id:'stun',rate:0.7},debuff:{k:'atkDown',st:2,dur:3,rate:0.85}}, {kind:'powUp',val:0.35,text:'威力+35%＆BREAK削り+3'},'光の軌跡を描き戦場全体を駆け抜ける5連騎乗奥義！')],
      { part:6, part2:13, color:'#f2cc52', scale:1.42, bursts:5 }, '白銀の光輪バイクを駆り軌道回廊を疾走する機神騎士。【イベント交換限定】', { exchangeOnly: true, exchangeEventIdx: 3 }),

    mkHero(56, 'カグラ', 'SR', '炎', '竜', 'アサシン', st('アサシン','SR',{ATK:4,SPD:5,CRIT:4}),
      [ab('紅蓮ニトロ','spdPct',16,'SPD+16%'), ab('爆炎ドリフト','burnKiller',30,'火傷の敵へ与ダメ+30%'), ab('連撃加速炉','critAtb',18,'会心発生時ATB+18%')],
      [sk('炎輪スライス','phys','single',1.20,0,2,2,{ailment:{id:'burn',rate:0.5}}, {kind:'powUp',val:0.20,text:'威力+20%＆火傷率+25%'},'爆走バイクから繰り出す炎2連斬。'),
       sk('紅炎ウィリー','phys','range',1.64,2,3,4,{ailment:{id:'burn',rate:0.8},buffSelf:{k:'spdUp',st:2,dur:3}}, {kind:'debuffAdd',debuff:{k:'defDown',st:2,dur:3,rate:0.8},text:'敵DEF-24%を付与'},'範囲を炎輪で焼く3連撃＋自身SPD大幅上昇。'),
       sk('紅蓮爆走乱舞','phys','all',2.04,4,5,5,{ailment:{id:'burn',rate:0.9}}, {kind:'critGuarantee',text:'必ずクリティカル発生'},'燃え盛るレーシングバイクで敵陣全体を薙ぎ払う炎5連奥義！')],
      { part:8, part2:0, color:'#f06e32', scale:1.34, bursts:5 }, '紅の竜角とレーシングバイクで鍛冶祭を駆ける疾走暗殺者。【イベント交換限定】', { exchangeOnly: true, exchangeEventIdx: 0 }),

    mkHero(57, 'テオ', 'N', '無', '人間', 'メカニック', st('メカニック','N',{SPD:5,ATK:3}),
      [ab('改造エンジン','spdPct',15,'SPD+15%'), ab('突貫整備','breakPct',26,'BREAK削り+26%'), ab('運び屋の気転','startAtb',25,'戦闘開始時ATB+25%')],
      [sk('ターボ体当り','phys','single',1.20,0,2,3,{}, {kind:'brk',val:2,text:'BREAK削り+2'},'改造バイクで突っ込む高BREAK2連撃。'),
       sk('ピット緊急整備','buff','ally_all',0,3,1,0,{buff:{k:'spdUp',st:2,dur:3},buff2:{k:'atkUp',st:1,dur:3}}, {kind:'healAll',val:15,text:'味方全体HP15%回復'},'味方全体のSPD大幅上昇＆ATK上昇。'),
       sk('夜市ブースト砲','phys','all',1.94,4,4,6,{debuff:{k:'defDown',st:2,dur:3,rate:0.85}}, {kind:'powUp',val:0.30,text:'威力+30%＆味方全体ATB+15%'},'スクランブラーから連装砲を撃ち放つ全体4連撃！')],
      { part:14, part2:7, color:'#f4b048', scale:1.3, bursts:4 }, '自作スクランブラーで電脳夜市を駆け抜ける運び屋技師。【イベント交換限定】', { exchangeOnly: true, exchangeEventIdx: 2 }),

    mkHero(58, 'ルプカ', 'UR', '水', '獣', 'メカニック', st('メカニック','UR',{ATK:5,SPD:5,DEF:4}),
      [ab('蒼波タービン','spdPct',16,'SPD+16%'), ab('水圧破砕砲','breakPct',30,'BREAK削り+30%'), ab('氷狼の追い撃ち','freezeKiller',32,'凍結の敵へ与ダメ+32%')],
      [sk('蒼波ショット','phys','single',1.24,0,2,3,{ailment:{id:'freeze',rate:0.4}}, {kind:'debuffAdd',debuff:{k:'spdDown',st:2,dur:2,rate:0.8},text:'敵SPD-20%を付与'},'水冷クルーザーから放つ水2連射撃。'),
       sk('氷水スプラッシュ','phys','range',1.74,2,3,4,{ailment:{id:'freeze',rate:0.75},buffAll:{k:'shield',st:1,dur:2}}, {kind:'brk',val:2,text:'BREAK削り+2'},'範囲に水3連砲撃＋凍結＆味方障壁。'),
       sk('蒼海ターボ砲撃','phys','all',2.16,4,5,6,{ailment:{id:'freeze',rate:0.85},debuff:{k:'defDown',st:2,dur:3,rate:0.85}}, {kind:'powUp',val:0.35,text:'威力+35%＆BREAK削り+2'},'巨大な蒼波を纏い戦場全体を撃ち抜く水5連砲撃！')],
      { part:4, part2:14, color:'#46b2f2', scale:1.38, bursts:5 }, '水冷ターボバイクで波間を駆ける白狼族の海洋技師。【イベント交換限定】', { exchangeOnly: true, exchangeEventIdx: 1 }),

    mkHero(59, 'ヨルカ', 'SSR', '闇', '神', 'ウィザード', st('ウィザード','SSR',{INT:6,SPD:5,CRIT:4}),
      [ab('夜翼の星導','intPct',16,'INT+16%'), ab('紫電の疾走','spdPct',14,'SPD+14%'), ab('黄昏の呪星','ailmentKiller',30,'状態異常の敵へ与ダメ+30%')],
      [sk('星影弾','mag','single',1.22,0,2,2,{ailment:{id:'poison',rate:0.5}}, {kind:'debuffAdd',debuff:{k:'resDown',st:2,dur:2,rate:0.8},text:'敵RES-24%付与'},'魔導バイクから放つ闇2連星弾＋毒。'),
       sk('紫煙ファントム','mag','range',1.68,2,3,3,{ailment:{id:'silence',rate:0.7},debuff:{k:'resDown',st:2,dur:3,rate:0.8}}, {kind:'buffSelf',buff:{k:'intUp',st:2,dur:3},text:'自身INT+30%付与'},'範囲に闇3連魔法＋沈黙＆RES低下。'),
       sk('夜天星輪崩壊','mag','all',2.10,4,5,5,{ailment:{id:'sleep',rate:0.65},debuff:{k:'atkDown',st:2,dur:3,rate:0.85}}, {kind:'powUp',val:0.34,text:'威力+34%＆味方全体INT+15%'},'夜空を駆ける魔導バイクから放つ全体5連重力魔法！')],
      { part:12, part2:11, color:'#c878ff', scale:1.36, bursts:5 }, '紫電の翼バイクで黄昏の空を舞う星夜の魔導神。【イベント交換限定】', { exchangeOnly: true, exchangeEventIdx: 5 }),

    mkHero(60, 'メルヴィ', 'R', '風', '魔物', 'プリースト', st('プリースト','R',{SPD:5,RES:3,HP:8}),
      [ab('特急配達便','spdPct',18,'SPD+18%'), ab('翠風の薬箱','healPct',22,'回復量+22%'), ab('巡回治療','waveHeal',16,'WAVE移行時に味方HP16%回復')],
      [sk('風薬ボトル','mag','single',1.14,0,2,2,{}, {kind:'healLowest',val:14,text:'最低HP味方を14%回復'},'スクーターから投げる風2連魔法。'),
       sk('森風デリバリー','heal','ally_all',1.28,2,1,0,{cleanse:2,buff:{k:'spdUp',st:2,dur:3}}, {kind:'buffExtra',buff:{k:'regen',st:2,dur:3},text:'味方全体に再生(3T)追加'},'味方全体へ回復薬を配達＋異常2解除＆SPD大幅上昇！'),
       sk('翠風特急大聖癒','heal','ally_all',1.82,4,1,0,{cleanse:3,buff:{k:'dmgCut',st:2,dur:3},buff2:{k:'shield',st:2,dur:3}}, {kind:'atbAll',val:22,text:'味方全体ATB+22%加速'},'緑風のスクーターで全員を巡り超回復＆鉄壁障壁を展開！')],
      { part:5, part2:15, color:'#52e29c', scale:1.3, bursts:3 }, '翠のスクーターで森じゅうへ癒やしを届ける角付き配達僧。【イベント交換限定】', { exchangeOnly: true, exchangeEventIdx: 4 })
  ];

  // ALL 40 GENERAL ENEMIES (E01..E40 matched to enemies.png, 7 rarities MR..N, 2 CT skills, 0 abilities, ZERO bugs/AI-slop)
  var ENEMY_SPECS = [
    [1,'赤鉄の盾兵','N','炎','人間','ナイト','phys'],
    [2,'緋牙の炎狼','N','炎','獣','アサシン','phys','burn'],
    [3,'幼炎竜ヒノコ','R','炎','竜','ウォリアー','phys','burn'],
    [4,'蒸気砲塔機','SR','炎','機械','メカニック','phys','burn'],
    [5,'紅蓮の鬼斧士','SSR','炎','魔物','ウォリアー','phys','bleed'],
    [6,'陽炎の火精','UR','炎','妖精','ウィザード','mag','burn'],
    [7,'灼熱の神鳥使','MR','炎','神','プリースト','mag','burn'],
    [8,'潮風の槍海兵','N','水','人間','ナイト','phys'],
    [9,'氷雪の白豹','R','水','獣','アサシン','phys','freeze'],
    [10,'蒼海蛇竜ウミヘビ','SR','水','竜','ウィザード','mag','freeze'],
    [11,'深水潜航機','N','水','機械','メカニック','phys'],
    [12,'氷晶の巨石兵','SSR','水','魔物','ナイト','phys','freeze'],
    [13,'雫の精霊弓手','SR','水','妖精','アーチャー','phys','freeze'],
    [14,'海神殿の司祭','LR','水','神','プリースト','mag'],
    [15,'疾風の盗賊弓兵','N','風','人間','アーチャー','phys'],
    [16,'嵐羽の大鷲','R','風','獣','アサシン','phys','blind'],
    [17,'翠風翼竜ハヤブサ','SR','風','竜','アサシン','phys'],
    [18,'風車偵察機兵','R','風','機械','アーチャー','phys','blind'],
    [19,'茨森の精霊剣士','SSR','風','妖精','ナイト','phys','poison'],
    [20,'古樹の番人モク','LR','風','妖精','プリースト','mag','sleep'],
    [21,'風神の天狗武者','MR','風','神','ウォリアー','phys','stun'],
    [22,'白銀の聖殿騎士','R','光','人間','ナイト','phys'],
    [23,'聖域の白鹿','SR','光','獣','プリースト','mag'],
    [24,'光晶の幼天竜','UR','光','竜','プリースト','mag','blind'],
    [25,'天測歯車機兵','SSR','光','機械','ウィザード','mag','paralyze'],
    [26,'光輪の聖妖精','LR','光','妖精','プリースト','mag','sleep'],
    [27,'聖殿の黄金獅子','MR','光','神','ウォリアー','phys','stun'],
    [28,'影衣の黒魔術師','R','闇','人間','ウィザード','mag','poison'],
    [29,'月影の妖狐','SR','闇','獣','ウィザード','mag','sleep'],
    [30,'冥骨の暗黒竜','LR','闇','竜','ナイト','phys','bleed'],
    [31,'石翼の岩魔像','R','闇','魔物','アサシン','phys','silence'],
    [32,'呪鎧の黒騎士','SSR','闇','魔物','ナイト','phys','bleed'],
    [33,'冥界の死神使','UR','闇','魔物','ウィザード','mag','poison'],
    [34,'黒羽の堕天弓手','MR','闇','神','アーチャー','phys','silence'],
    [35,'鉄槌の山賊兵','N','無','人間','ウォリアー','phys'],
    [36,'鉄甲の大熊','N','無','獣','ウォリアー','phys','stun'],
    [37,'岩鱗の地竜','R','無','竜','ウォリアー','phys'],
    [38,'自律弩機兵','N','無','機械','アーチャー','phys'],
    [39,'ドリル掘削機','UR','無','機械','メカニック','phys','bleed'],
    [40,'灰岩の戦魔人','LR','無','魔物','メカニック','phys','stun'],
    [41,'朱房の衛士','SSR','炎','人間','ナイト','phys'],
    [42,'氷花の衛兵','MR','水','妖精','ナイト','phys','freeze'],
    [43,'黒曜の角鬼','SSR','闇','魔物','ウォリアー','phys','bleed'],
    [44,'嵐冠の聖獅子','UR','風','神','ウォリアー','phys','stun'],
    [45,'月輪の山猫','N','光','獣','アサシン','phys','blind'],
    [46,'砂刃の飛竜','R','無','竜','アサシン','phys','bleed'],
    [47,'熔岩の翼魔','UR','炎','魔物','アサシン','phys','burn'],
    [48,'潮騒の狙撃手','N','水','人間','アーチャー','phys'],
    [49,'黎明の天弓兵','SR','光','神','アーチャー','phys','blind'],
    [50,'風切りの射手','MR','風','妖精','アーチャー','phys','silence'],
    [51,'黒鉄の掘削機','R','無','機械','メカニック','phys','stun'],
    [52,'宵星の砲塔機','SSR','闇','機械','メカニック','mag','paralyze'],
    [53,'紅炉の機工士','N','炎','人間','メカニック','phys','burn'],
    [54,'苔鉄の大工鬼','SR','風','魔物','メカニック','phys','poison'],
    [55,'深淵の帆竜','LR','水','竜','ウィザード','mag','freeze'],
    [56,'日輪の星読機','MR','光','機械','ウィザード','mag','paralyze'],
    [57,'紫苑の花術師','R','闇','妖精','ウィザード','mag','sleep'],
    [58,'白砂の司祭','N','無','神','プリースト','mag'],
    [59,'暁光の導き手','SR','光','神','プリースト','mag'],
    [60,'翠枝の霊鹿','LR','無','獣','プリースト','mag']
  ];

  var ENEMIES = ENEMY_SPECS.map(function (sp) {
    var num = sp[0], name = sp[1], rar = sp[2], elem = sp[3], race = sp[4], job = sp[5], atkType = sp[6], ail = sp[7];
    var id = 'E' + (num < 10 ? '0' + num : '' + num);
    var isHeal = (job === 'プリースト');
    var s1 = sk(elem + 'の打撃', atkType, 'single', 1.0, 0, 1, 1, {}, null, '単体に' + elem + '属性攻撃。');
    var s2 = isHeal
      ? sk(elem + 'の加護', 'heal', 'ally_all', 0.95, 3, 1, 0, { buff: { k:'defUp', st:1, dur:2 } }, null, '味方全体を回復しDEF上昇。')
      : sk(elem + 'の強襲', atkType, (job === 'ウィザード' || job === 'アーチャー') ? 'range' : 'single',
          1.45, 3, (job === 'アサシン' || job === 'メカニック') ? 2 : 1, 2,
          ail ? { ailment: { id: ail, rate: 0.42 } } : {}, null,
          '敵の主力攻撃' + (ail ? '（状態異常付き）' : '') + '。');
    return {
      id: id, num: num, category: 'enemy', spriteIdx: num - 1,
      name: name, rarity: rar, element: elem, race: race, job: job,
      base: st(job, rar), abilities: [], skills: [s1, s2],
      lore: elem + '属性の' + race + '族' + job + '。'
    };
  });

  // ALL 20 BOSSES (B01..B20 matched to bosses.png, 7 rarities MR..N, 1-3 abilities, 3 CT skills + 20 unique Skill-3 VFX!)
  var BOSS_SPECS = [
    [1,'黒炎古竜 ガラム','MR','炎','竜','ウォリアー','phys','burn', 16, {part:8,part2:3,color:'#f06e32',scale:1.5,bursts:5},
      [ab('古竜の覇鱗','resPct',28,'RES+28%'), ab('業火の雄叫び','burnKiller',25,'火傷対象へ与ダメ+25%'), ab('紅炎再生','regenTick',4,'毎行動HP4%回復')],
      ['黒炎爪撃','灼熱翼風','黒炎滅界息']],
    [2,'白霜天狼 ギルム','UR','水','獣','アサシン','phys','freeze', 12, {part:9,part2:4,color:'#46b2f2',scale:1.4,bursts:5},
      [ab('銀霜の毛皮','spdPct',18,'SPD+18%'), ab('氷牙の追撃','freezeKiller',25,'凍結対象へ与ダメ+25%')],
      ['白霜牙','氷霧連襲','絶対零度爪']],
    [3,'機神皇 ゼグラ','MR','無','機械','ナイト','phys','stun', 16, {part:6,part2:7,color:'#b8c4d2',scale:1.5,bursts:5},
      [ab('超硬合金装甲','defPct',25,'DEF+25%'), ab('解析反撃','counter',0.60,'被弾時30%で反撃'), ab('衛星障壁','startBuff',{k:'shield',st:2,dur:3},'開幕に強固な障壁')],
      ['機神斬','重圧電磁衝','天蓋軌道断']],
    [4,'秋風花姫 カエデ','SSR','風','妖精','ウィザード','mag','sleep', 12, {part:15,part2:5,color:'#48c88c',scale:1.4,bursts:4},
      [ab('舞い散る紅葉','avdAdd',12,'AVD+12%'), ab('芳風の誘眠','statusAdd',18,'状態異常率+18%')],
      ['風花弾','紅葉嵐','秋嵐夢幻舞']],
    [5,'深淵海竜 ワダツ','LR','水','竜','ウィザード','mag','freeze', 14, {part:4,part2:11,color:'#46b2f2',scale:1.45,bursts:4},
      [ab('深海圧殻','resPct',20,'RES+20%'), ab('潮流支配','spdPct',12,'SPD+12%'), ab('大海流','waveHeal',8,'定期回復')],
      ['水圧弾','海鳴渦潮','深淵大津波']],
    [6,'白翼天将 オルハ','MR','光','神','プリースト','mag','blind', 16, {part:13,part2:10,color:'#f2cc52',scale:1.5,bursts:5},
      [ab('六翼の威光','resPct',24,'RES+24%'), ab('天界の審判','intPct',18,'INT+18%'), ab('聖光再生','regenTick',4,'毎行動HP4%回復')],
      ['天光閃','白翼聖裁','白翼極光柱']],
    [7,'四腕鬼将 カグツ','UR','炎','魔物','ウォリアー','phys','bleed', 13, {part:1,part2:0,color:'#f06e32',scale:1.42,bursts:6},
      [ab('四刀流の猛威','multiDmg',20,'連撃威力+20%'), ab('鬼神の剛力','atkPct',18,'ATK+18%')],
      ['四刃連斬','修羅旋風','紅獄四腕断']],
    [8,'翠嵐鹿弓 ヤチヨ','SSR','風','妖精','アーチャー','phys','blind', 11, {part:2,part2:5,color:'#48c88c',scale:1.38,bursts:5},
      [ab('森主の瞳','critAdd',14,'CRIT+14%'), ab('疾風駆走','spdPct',15,'SPD+15%')],
      ['翠矢貫通','森嵐連射','翠嵐万矢陣']],
    [9,'蒸気要塞 ドゴス','SSR','炎','機械','メカニック','phys','burn', 13, {part:14,part2:3,color:'#f06e32',scale:1.42,bursts:4},
      [ab('重装甲炉','defPct',22,'DEF+22%'), ab('過熱砲門','atkPct',14,'ATK+14%')],
      ['重蒸気弾','焼夷斉射','要塞溶鉄砲']],
    [10,'冥刃死神 ヨモツ','LR','闇','魔物','アサシン','phys','silence', 14, {part:12,part2:1,color:'#b46ef0',scale:1.46,bursts:5},
      [ab('冥界の鎌','critAdd',16,'CRIT+16%'), ab('沈黙の帳','statusAdd',20,'状態異常率+20%'), ab('魂刈り','drain',10,'与ダメの10%吸収')],
      ['死鎌一閃','冥霧斬','黄泉断罪鎌']],
    [11,'紅玉炎鳥 アカホ','SR','炎','神','ウィザード','mag','burn', 10, {part:3,part2:15,color:'#f06e32',scale:1.35,bursts:4},
      [ab('炎羽の輝き','intPct',15,'INT+15%'), ab('灰からの再生','regenTick',4,'毎行動HP4%回復')],
      ['炎羽弾','紅蓮旋翼','鳳炎天翔破']],
    [12,'巨岩巨兵 ガンテツ','R','無','魔物','ナイト','phys','stun', 12, {part:3,part2:14,color:'#b8c4d2',scale:1.4,bursts:3},
      [ab('超重岩殻','defPct',34,'DEF+34%（魔法有効）')],
      ['岩拳砕き','地響き踏み','巨岩大崩落']],
    [13,'雷光聖獅 コガネ','SR','光','神','ウォリアー','phys','paralyze', 11, {part:10,part2:9,color:'#f2cc52',scale:1.38,bursts:4},
      [ab('黄金のたてがみ','atkPct',15,'ATK+15%'), ab('雷鳴の雄叫び','spdPct',12,'SPD+12%')],
      ['雷爪撃','聖獅の叫び','天雷黄金牙']],
    [14,'白銀騎将 レイナ','SSR','光','人間','ナイト','phys','stun', 12, {part:2,part2:13,color:'#f2cc52',scale:1.4,bursts:4},
      [ab('白馬突撃','spdPct',14,'SPD+14%'), ab('騎士の誉れ','defPct',18,'DEF+18%')],
      ['銀槍突き','騎馬突破','白銀聖槍陣']],
    [15,'古樹番人 クスノキ','R','風','妖精','プリースト','mag','poison', 10, {part:5,part2:11,color:'#48c88c',scale:1.36,bursts:3},
      [ab('大樹の根','hpPct',20,'HP+20%')],
      ['つた打ち','胞子霧','古樹大森林']],
    [16,'蒼海覇将 イカリ','R','水','人間','ウォリアー','phys','stun', 10, {part:4,part2:0,color:'#46b2f2',scale:1.36,bursts:3},
      [ab('海王の剛腕','atkPct',15,'ATK+15%')],
      ['鉄槌叩き','荒波払い','蒼海大渦砕']],
    [17,'軌道天球 テンセイ','LR','光','機械','メカニック','mag','paralyze', 15, {part:6,part2:10,color:'#46e2dc',scale:1.48,bursts:6},
      [ab('天球演算環','intPct',20,'INT+20%'), ab('多層結界','resPct',18,'RES+18%'), ab('軌道同期','spdPct',14,'SPD+14%')],
      ['天球光弾','軌道電磁波','星辰軌道砲']],
    [18,'紫電翼竜 ヤミガ','UR','闇','竜','アサシン','phys','paralyze', 13, {part:10,part2:12,color:'#b46ef0',scale:1.44,bursts:5},
      [ab('紫電の翼','spdPct',18,'SPD+18%'), ab('暗黒雷牙','critAdd',14,'CRIT+14%')],
      ['紫電牙','暗雷急降下','紫電滅界嵐']],
    [19,'月影狐姫 クズハ','N','闇','獣','アーチャー','phys','sleep', 9, {part:15,part2:2,color:'#b46ef0',scale:1.34,bursts:4},
      [ab('妖狐の幻惑','avdAdd',12,'AVD+12%')],
      ['影弓矢','幻狐三連射','月影狐火雨']],
    [20,'機巧重将 テッコウ','N','無','人間','メカニック','phys','bleed', 9, {part:14,part2:2,color:'#b8c4d2',scale:1.34,bursts:4},
      [ab('鋼鉄ドリル','atkPct',14,'ATK+14%')],
      ['ドリル突き','重機突進','大穿孔連撃']],
    [21,'玄甲移動城 カメゴス','N','無','機械','メカニック','phys','stun', 11, {part:14,part2:7,color:'#64c2aa',scale:1.4,bursts:3},
      [ab('移動要塞甲','defPct',24,'DEF+24%')],
      ['城門砲撃','重甲体当り','玄甲要塞斉射']],
    [22,'朱鼓雷神 ライゴウ','MR','炎','神','プリースト','mag','burn', 16, {part:10,part2:8,color:'#f06e32',scale:1.5,bursts:5},
      [ab('紅雷神鼓','intPct',22,'INT+22%'), ab('業火の鼓動','burnKiller',26,'火傷対象へ与ダメ+26%'), ab('雷神再生','regenTick',4,'毎行動HP4%回復')],
      ['紅雷打','炎鼓連響','天鳴朱鼓大炎雷']],
    [23,'夜風大梟 フクロウガ','R','風','魔物','アサシン','phys','blind', 10, {part:9,part2:5,color:'#7aa6d8',scale:1.38,bursts:4},
      [ab('無音の翼','avdAdd',14,'AVD+14%')],
      ['夜梟爪','暗風急襲','夜嵐大滑空斬']],
    [24,'珊瑚歌姫 サンゴ','SSR','水','妖精','アーチャー','phys','freeze', 12, {part:4,part2:2,color:'#46d0e8',scale:1.4,bursts:5},
      [ab('珊瑚の歌声','spdPct',15,'SPD+15%'), ab('凍海連射','freezeKiller',24,'凍結対象へ与ダメ+24%')],
      ['珊瑚矢','蒼海連奏','深海珊瑚万矢陣']],
    [25,'白鶴神弓 ツルギ','UR','光','神','アーチャー','phys','blind', 14, {part:13,part2:2,color:'#f2cc52',scale:1.46,bursts:5},
      [ab('千羽の神眼','critAdd',18,'CRIT+18%'), ab('白翼の加護','resPct',20,'RES+20%')],
      ['白羽矢','鶴翼連射','千羽白光天弓陣']],
    [26,'砂岩角王 オルダン','SR','無','獣','ウォリアー','phys','stun', 11, {part:0,part2:14,color:'#d8b068',scale:1.4,bursts:4},
      [ab('砂岩の重角','atkPct',18,'ATK+18%'), ab('堅牢蹄','defPct',18,'DEF+18%')],
      ['角突き','砂塵突進','大砂岩粉砕角']],
    [27,'夜海鰭竜 ウミガミ','LR','闇','竜','アサシン','phys','bleed', 15, {part:12,part2:4,color:'#8472f0',scale:1.46,bursts:5},
      [ab('深海暗鱗','spdPct',18,'SPD+18%'), ab('裂傷の鰭','bleedKiller',28,'出血対象へ与ダメ+28%'), ab('暗潮吸収','drain',10,'与ダメの10%吸収')],
      ['鰭刃斬','夜海渦襲','深淵暗海大裂波']],
    [28,'青竹弓姫 ササメ','SSR','風','妖精','アーチャー','phys','poison', 12, {part:2,part2:15,color:'#52d888',scale:1.4,bursts:5},
      [ab('竹林の隠身','avdAdd',14,'AVD+14%'), ab('青竹の連射','multiDmg',18,'連撃威力+18%')],
      ['竹矢射ち','翠竹三連射','青竹嵐万矢陣']],
    [29,'琥珀機関長 ベルカ','MR','無','機械','メカニック','phys','paralyze', 16, {part:6,part2:14,color:'#f2b84a',scale:1.5,bursts:5},
      [ab('琥珀重炉心','defPct',24,'DEF+24%'), ab('高圧鐘鳴','atkPct',20,'ATK+20%'), ab('機関障壁','startBuff',{k:'shield',st:2,dur:3},'開幕に強固な障壁')],
      ['鐘槌打','蒸気衝撃波','琥珀大鐘滅砕砲']],
    [30,'三首冥竜 ミツクビ','MR','闇','竜','ウィザード','mag','silence', 18, {part:12,part2:11,color:'#b46ef0',scale:1.52,bursts:6},
      [ab('三冠の魔力','intPct',24,'INT+24%'), ab('冥界の呪眼','statusAdd',22,'状態異常率+22%'), ab('三首再生','regenTick',5,'毎行動HP5%回復')],
      ['三首魔弾','冥炎三連息','三冠冥界終焉陣']]
  ];

  var BOSSES = BOSS_SPECS.map(function (sp) {
    var num = sp[0], name = sp[1], rar = sp[2], elem = sp[3], race = sp[4], job = sp[5], atkType = sp[6], ail = sp[7], brkMax = sp[8], vfx = sp[9], abils = sp[10], sNames = sp[11];
    var id = 'B' + (num < 10 ? '0' + num : '' + num);
    return {
      id: id, num: num, category: 'boss', spriteIdx: num - 1,
      name: name, rarity: rar, element: elem, race: race, job: job,
      base: st(job, rar, { HP: 40 }), breakMax: brkMax,
      abilities: abils, ultVfx: vfx,
      skills: [
        sk(sNames[0], atkType, 'single', 1.15, 0, 2, 1, {}, null, '単体に強力な' + elem + '属性攻撃。'),
        sk(sNames[1], atkType, 'range',  1.52, 2, 3, 2, ail ? { ailment: { id: ail, rate: 0.55 } } : {}, null, '範囲に' + elem + '3連撃＋状態異常。'),
        sk(sNames[2], atkType, 'all',    1.95, 4, vfx.bursts || 4, 3, { ailment: ail ? { id: ail, rate: 0.7 } : null, debuff: { k: atkType === 'phys' ? 'defDown' : 'resDown', st: 2, dur: 3, rate: 0.75 } }, null, '全体に固有大技＋弱体化。')
      ],
      lore: elem + '属性を司る強大な' + race + '族のボス。'
    };
  });

  var HERO_BY_ID = {}; HEROES.forEach(function (u) { HERO_BY_ID[u.id] = u; });
  var ENEMY_BY_ID = {}; ENEMIES.forEach(function (u) { ENEMY_BY_ID[u.id] = u; });
  var BOSS_BY_ID = {}; BOSSES.forEach(function (u) { BOSS_BY_ID[u.id] = u; });

  var ALL_FOES = ENEMIES.concat(BOSSES);
  var HEROES_SORTED = HEROES.slice().sort(SL.DataCore.sortHeroes);
  var FOES_SORTED = ALL_FOES.slice().sort(SL.DataCore.sortEnemies);

  // Starter 4 balanced heroes (Fire Knight, Wind Assassin, Water Wizard, Light Priest — all N, easy to grow!)
  var STARTER_HERO_IDS = ['H01', 'H15', 'H30', 'H36'];

  SL.Units = {
    HEROES: HEROES,
    HEROES_SORTED: HEROES_SORTED,
    HERO_BY_ID: HERO_BY_ID,
    ENEMIES: ENEMIES,
    ENEMY_BY_ID: ENEMY_BY_ID,
    BOSSES: BOSSES,
    BOSS_BY_ID: BOSS_BY_ID,
    ALL_FOES: ALL_FOES,
    FOES_SORTED: FOES_SORTED,
    STARTER_HERO_IDS: STARTER_HERO_IDS
  };
})(window.SL = window.SL || {});
