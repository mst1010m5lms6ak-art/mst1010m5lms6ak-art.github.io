/* 異界超越 — 全51種装備（3箇所：武器・防具・装飾 ※紋章なし）・12セット効果・12遺物
   ※ 装備Lvなし・ランダムOP厳選なし・通常セットの「極」はドロップ限定、固有15種は交換所で「極」確定可
   ※ 並び替え：箇所順（武器→防具→装飾）→ ドロップが早い順（dropOrder昇順）
   ※ lore（紹介文）は図鑑詳細画面にのみ表示！ */
'use strict';

window.IC = window.IC || {};

window.IC.Equipment = (function () {
  // 12 セット効果（2点 / 3点発動 — 数値＋挙動変化！）
  const SETS = [
    { id: 'iron',   name: '白鉄衛士', p2: '物防+14%', p3: '戦闘開始時、自身に物防65%の障壁', b2: { defPct: 0.14 }, b3: { startShieldDef: 0.65 } },
    { id: 'shrine', name: '朱鳥神楽', p2: '物攻+12%', p3: '炎・光・闇属性の与ダメ+14%', b2: { atkPct: 0.12 }, b3: { hotElemDmg: 0.14 } },
    { id: 'steam',  name: '蒼穹機関', p2: 'HP+12%',   p3: '3ターンごとに自身のCTを1短縮', b2: { hpPct: 0.12 }, b3: { every3tCd: 1 } },
    { id: 'grove',  name: '常世若葉', p2: '魔防+14%', p3: '毎ターン自身のHP6%回復', b2: { mdefPct: 0.14 }, b3: { regenPct: 0.06 } },
    { id: 'dune',   name: '金砂星詠', p2: '魔攻+12%', p3: '戦闘開始2ターン、与ダメ+18%', b2: { matkPct: 0.12 }, b3: { earlyDmg: 0.18 } },
    { id: 'frost',  name: '霜冠氷紋', p2: 'CC命中+15%', p3: '状態異常の敵へ与ダメ+20%', b2: { ccAcc: 15 }, b3: { vsCcDmg: 0.20 } },
    { id: 'abyss',  name: '灰燼黒曜', p2: '会心率+10%', p3: '与ダメの9%だけHP吸収', b2: { crit: 10 }, b3: { lifesteal: 0.09 } },
    { id: 'halo',   name: '円環聖堂', p2: '回復力+18%', p3: '味方回復時、対象に魔攻25%障壁', b2: { healPct: 0.18 }, b3: { healShield: 0.25 } },
    { id: 'fang',   name: '荒野猛牙', p2: '物攻+14%', p3: '会心ダメージ+24%', b2: { atkPct: 0.14 }, b3: { critDmg: 0.24 } },
    { id: 'gale',   name: '疾風羽衣', p2: '速度+12%', p3: '回避+10%・通常技(S1)ダメ+22%', b2: { spdPct: 0.12 }, b3: { evade: 10, s1Dmg: 0.22 } },
    { id: 'tome',   name: '古書賢者', p2: '魔攻+14%', p3: '範囲・全体スキル与ダメ+16%', b2: { matkPct: 0.14 }, b3: { aoeDmg: 0.16 } },
    { id: 'aegis',  name: '不動巨城', p2: '被ダメ-8%', p3: '被弾時30%で物攻70%反撃', b2: { dr: 0.08 }, b3: { counterChance: 0.30, counterMult: 0.70 } }
  ];
  const SET_MAP = new Map(SETS.map((s) => [s.id, s]));

  function eq(id, name, kana, slot, setId, dropOrder, source, base, opts) {
    opts = opts || {};
    return {
      id, name, kana, slot,
      setId: setId || null,
      isUnique: !setId,
      dropOrder,
      source,
      stats: base, // 普通(1.00x)基準値。品質倍率(1.00 / 1.13 / 1.28 / 1.45 / 1.66)を乗算
      affinity: opts.affinity || null, // コンテンツ特攻（任意）
      passive: opts.passive || null,   // 固定固有効果（OP厳選なし！）
      passiveText: opts.passiveText || '',
      lore: opts.lore || ''
    };
  }

  // 全51種（12セット×3箇所=36種 [極はドロップ限定] ＋ 固有単体名品15種 [交換所で極確定可]）
  const LIST = [
    // --- Set 1: 白鉄衛士 (Area 1: dropOrder 1) ---
    eq('eq_iron_w','白鉄の直剣','しろがねのちょっけん','weapon','iron',1,'通常 1-1〜1-4 / 店',
      { atk: 34, def: 10, hp: 60 }, { lore: '城塞の新兵すべてに貸与される標準剣。柄頭の重りが大きく、疲れにくい。' }),
    eq('eq_iron_a','白鉄の胸当て','しろがねのむねあて','armor','iron',1,'通常 1-1〜1-4 / 店',
      { hp: 165, def: 32, mdef: 14 }, { lore: '内張りの麻布が汗を吸うため、夏の行軍でも擦れにくいと評判だった。' }),
    eq('eq_iron_c','衛士の鉄指輪','えいしのてつゆびわ','acc','iron',1,'通常 1-2〜1-4 / 店',
      { hp: 95, def: 16, spd: 4 }, { lore: '内側に任官した年と門の番号が刻まれている。少し歪んでいるのは盾の跡。' }),

    // --- Set 9: 荒野猛牙 (Area 1後半〜2: dropOrder 2) ---
    eq('eq_fang_w','猛牙の片手斧','もうがのかたておの','weapon','fang',2,'通常 1-3〜2-2 / 店',
      { atk: 44, crit: 5 }, { lore: '薪割りにも獣の解体にも使われた無骨な斧。刃こぼれを研ぎ直した跡が光る。' }),
    eq('eq_fang_a','灰狼の毛皮鎧','はいろうのけがわよろい','armor','fang',2,'通常 1-3〜2-2 / 店',
      { hp: 150, atk: 12, def: 24 }, { lore: '雨に濡れると濃い獣の匂いが立つ。真冬の野営では敷布団代わりになる。' }),
    eq('eq_fang_c','削り牙の首飾','けずりきばのくびかざり','acc','fang',2,'通常 1-4〜2-2 / 店',
      { atk: 18, crit: 6, spd: 5 }, { lore: '紐が切れないよう鹿の腱で編み直してある。触れると先が少し冷たい。' }),

    // --- Set 2: 朱鳥神楽 (Area 2: dropOrder 3) ---
    eq('eq_shrine_w','朱塗りの打刀','しゅぬりのうちがたな','weapon','shrine',3,'通常 2-1〜2-4 / 店',
      { atk: 48, spd: 6, crit: 4 }, { lore: '朱漆の鞘は雨を弾く。抜く瞬間、鯉口が小気味よく澄んだ音を立てる。' }),
    eq('eq_shrine_a','紅葉の羽織','もみじのはおり','armor','shrine',3,'通常 2-1〜2-4 / 店',
      { hp: 180, def: 26, mdef: 26 }, { lore: '袖裏に茜草で染めた布が縫い込まれ、腕を振るたびに赤い風が走る。' }),
    eq('eq_shrine_c','朱鳥の護符','しゅちょうのごふ','acc','shrine',3,'通常 2-2〜2-4 / 店',
      { atk: 16, matk: 16, hp: 90 }, { lore: '和紙に朱墨で一筆だけ引かれた札。わずかに白檀のお香が香る。' }),

    // --- Set 3: 蒼穹機関 (Area 3: dropOrder 4) ---
    eq('eq_steam_w','真鍮の蒸気筒','しんちゅうのじょうきづつ','weapon','steam',4,'通常 3-1〜3-4 / 店',
      { atk: 42, matk: 34, def: 10 }, { lore: '撃つたびに薬室から白い湯気が漏れる。冬場は手が温まると整備士に好評。' }),
    eq('eq_steam_a','整備士の革外套','せいびしのかわがいとう','armor','steam',4,'通常 3-1〜3-4 / 店',
      { hp: 215, def: 34, mdef: 22 }, { lore: '油染みのついた内ポケットが六つ。どこかに必ず予備のナットが入っている。' }),
    eq('eq_steam_c','銅縁ゴーグル','どうぶちごーぐる','acc','steam',4,'通常 3-2〜3-4 / 店',
      { hp: 115, def: 14, crit: 5, spd: 4 }, { lore: '煤煙の中でも視界を保つ厚手硝子。ゴム帯は何度も結び直されている。' }),

    // --- Set 10: 疾風羽衣 (Area 3後半〜4: dropOrder 5) ---
    eq('eq_gale_w','風切りの短剣','かざきりのたんけん','weapon','gale',5,'通常 3-3〜4-2 / 店',
      { atk: 50, spd: 12, crit: 6 }, { lore: '峰に細い溝が彫られており、素早く振ると鳥の囀りに似た風切り音が鳴る。' }),
    eq('eq_gale_a','軽羽のベスト','かるはのべすと','armor','gale',5,'通常 3-3〜4-2 / 店',
      { hp: 168, def: 24, mdef: 24, spd: 10 }, { lore: '水に浮かぶほど軽い編み革。森の枝に引っ掛かりにくいよう飾りがない。' }),
    eq('eq_gale_c','蒼鳥の風羽','あおどりのかざはね','acc','gale',5,'通常 3-4〜4-2 / 店',
      { spd: 14, crit: 5, atk: 12 }, { lore: '耳元に近づけても無音だが、指で挟むと微かに上へ持ち上がる感覚がある。' }),

    // --- Set 4: 常世若葉 (Area 4: dropOrder 6) ---
    eq('eq_grove_w','若枝の狩弓','わかえだのかりゆみ','weapon','grove',6,'通常 4-1〜4-4 / 店',
      { atk: 52, mdef: 12, spd: 8 }, { lore: '切り出してから三年経つのに、握りの裏からまだ青い樹液の匂いがする。' }),
    eq('eq_grove_a','苔織りの外套','こけおりのがいとう','armor','grove',6,'通常 4-1〜4-4 / 店',
      { hp: 225, def: 28, mdef: 38 }, { lore: '朝霧を吸うとしっとり重くなり、乾くと羽根のように柔らかさを取り戻す。' }),
    eq('eq_grove_c','四葉の留め具','よつばのとめぐ','acc','grove',6,'通常 4-2〜4-4 / 店',
      { hp: 140, mdef: 22, spd: 6 }, { lore: '旅立ちの朝に森の子供が渡してくれる真鍮の飾り。裏に小さな指紋が残る。' }),

    // --- Set 5: 金砂星詠 (Area 5: dropOrder 7) ---
    eq('eq_dune_w','砂金の曲刀','さきんのきょくとう','weapon','dune',7,'通常 5-1〜5-4 / 店',
      { atk: 44, matk: 48, spd: 6 }, { lore: '刀身に練り込まれた砂金が陽光を弾く。鞘の底から細かい砂がこぼれる。' }),
    eq('eq_dune_a','星砂の旅衣','ほしずなのたびぎぬ','armor','dune',7,'通常 5-1〜5-4 / 店',
      { hp: 205, def: 30, mdef: 42 }, { lore: '昼の熱気を遮り、夜の冷え込みだけは内側に閉じ込める二重織りの亜麻布。' }),
    eq('eq_dune_c','日時計の垂飾','ひどけいのたれかざり','acc','dune',7,'通常 5-2〜5-4 / 店',
      { matk: 28, crit: 5, spd: 6 }, { lore: '糸で吊るして太陽へ向けると、おおよその昼飯時を指してくれる。' }),

    // --- Set 11: 古書賢者 (Area 5後半〜6: dropOrder 8) ---
    eq('eq_tome_w','星詠の古写本','ほしよみのこしゃほん','weapon','tome',8,'通常 5-3〜6-2 / 店',
      { matk: 62, mdef: 14, crit: 4 }, { lore: '余白に前の持ち主の買い出しメモが混じる。ページの端が蝋で少し硬い。' }),
    eq('eq_tome_a','学徒の星マント','がくとのほしまんと','armor','tome',8,'通常 5-3〜6-2 / 店',
      { hp: 195, matk: 18, def: 26, mdef: 44 }, { lore: 'インクをこぼしても目立たない濃紺の羅紗。襟元にチョークの粉が残る。' }),
    eq('eq_tome_c','真鍮の片眼鏡','しんちゅうのかためがね','acc','tome',8,'通常 5-4〜6-2 / 店',
      { matk: 30, spd: 7, crit: 5 }, { lore: '細かい文字を追いすぎた老司書の愛用品。鎖の輪が一つだけ銀で直してある。' }),

    // --- Set 6: 霜冠氷紋 (Area 6: dropOrder 9) ---
    eq('eq_frost_w','氷柱の細槍','つららのほそやり','weapon','frost',9,'通常 6-1〜6-4 / 店',
      { atk: 54, matk: 44, crit: 5 }, { lore: '素手で柄を握ると掌が真っ赤になる。炉端に置いても雫一つ落ちない。' }),
    eq('eq_frost_a','白銀の鎖帷子','はくぎんのくさりかたびら','armor','frost',9,'通常 6-1〜6-4 / 店',
      { hp: 240, def: 40, mdef: 38 }, { lore: '吹雪の中で擦れ合うと、硝子玉を転がすような細く澄んだ音が鳴る。' }),
    eq('eq_frost_c','霧氷の結晶片','むひょうのけっしょうへん','acc','frost',9,'通常 6-2〜6-4 / 店',
      { hp: 120, atk: 16, matk: 20, mdef: 16 }, { lore: '六角の角がわずかに丸い。耳に当てると遠くで氷が軋む音が聞こえる。' }),

    // --- Set 7: 灰燼黒曜 (Area 7: dropOrder 10) ---
    eq('eq_abyss_w','黒曜の戦鎌','こくようのせんがま','weapon','abyss',10,'通常 7-1〜7-4',
      { atk: 68, crit: 9 }, { lore: '打ち欠いた断面が硝子のように鋭い。布で拭くだけで紙より薄く切れる。' }),
    eq('eq_abyss_a','灰鉄の重鎧','はいてつのじゅうよろい','armor','abyss',10,'通常 7-1〜7-4',
      { hp: 265, def: 46, mdef: 30, atk: 12 }, { lore: '煤を焼き付けた艶消しの鉄板。松明の火を一切反射せず、闇に溶ける。' }),
    eq('eq_abyss_c','紫煙の宝珠','しえんのほうじゅ','acc','abyss',10,'通常 7-2〜7-4',
      { atk: 24, matk: 24, crit: 8 }, { lore: '球の奥で紫色の煙がゆっくり渦を巻く。振っても速さは変わらない。' }),

    // --- Set 12: 不動巨城 (Area 7後半〜8: dropOrder 11) ---
    eq('eq_aegis_w','城砕きの戦槌','しろくだきのせんつい','weapon','aegis',11,'通常 7-3〜8-3',
      { atk: 56, def: 26, hp: 120 }, { lore: '立て掛けるだけで床板が軋む鉄塊。持ち上げられるのは一握りの力自慢だけ。' }),
    eq('eq_aegis_a','巨城の板金鎧','きょじょうのばんきんよろい','armor','aegis',11,'通常 7-3〜8-3',
      { hp: 310, def: 58, mdef: 38 }, { lore: '肩当てだけで普通の鍋二つ分の鉄を使う。矢が当たると鈍い鐘の音が響く。' }),
    eq('eq_aegis_c','重鉄の勲章','じゅうてつのくんしょう','acc','aegis',11,'通常 7-4〜8-3',
      { hp: 185, def: 28, mdef: 20 }, { lore: '留め針が太く、薄手の服に着けると襟元がずり落ちてしまう。' }),

    // --- Set 8: 円環聖堂 (Area 8: dropOrder 12) ---
    eq('eq_halo_w','聖堂の白錫杖','せいどうのしろしゃくじょう','weapon','halo',12,'通常 8-1〜8-4',
      { matk: 66, mdef: 22, hp: 90 }, { lore: '三つの輪が触れ合うたびに、広間の埃が静かに床へ落ち着く。' }),
    eq('eq_halo_a','調律の法衣','ちょうりつのほうい','armor','halo',12,'通常 8-1〜8-4',
      { hp: 255, def: 34, mdef: 56 }, { lore: '金糸の刺繍は見た目よりしなやか。折り畳んでも一切皺が残らない。' }),
    eq('eq_halo_c','白金の小冠','はっきんのしょうかん','acc','halo',12,'通常 8-2〜8-4',
      { matk: 26, mdef: 28, hp: 130, spd: 6 }, { lore: '額に載せると背筋が自然と伸びる。重さは銀貨三枚ほどしかない。' }),

    // ================= 固有単体名品装備 15種（交換所で「極」確定交換可能！） =================
    // 武器 5種 (dropOrder 13..17)
    eq('eq_u_w1','紅蓮の双刃','ぐれんのそうじん','weapon',null,13,'闘技場 / 交換所(闘技)',
      { atk: 72, spd: 10, crit: 10 }, {
        affinity: 'arena',
        passive: { type: 'critDmg', val: 0.18 },
        passiveText: '闘技場特攻・会心ダメ+18%',
        lore: '砂塵舞う闘技場で三十連勝を飾った剣闘士の双剣。握り革が掌の形に沈む。'
      }),
    eq('eq_u_w2','尖塔の蒼戟','せんとうのそうげき','weapon',null,14,'塔 / 交換所(尖塔)',
      { atk: 64, matk: 56, def: 14 }, {
        affinity: 'tower',
        passive: { type: 'breakAdd', val: 1 },
        passiveText: '塔特攻・S3の防護削り+1',
        lore: '螺旋階段の狭い踊り場でも振り回せるよう、柄を二寸だけ短く詰めてある。'
      }),
    eq('eq_u_w3','竜殺しの大剣','りゅうごろしのたいけん','weapon',null,15,'レイド / 交換所(討伐)',
      { atk: 84, hp: 110, crit: 6 }, {
        affinity: 'raid',
        passive: { type: 'pierce', val: 0.16 },
        passiveText: 'レイド特攻・防御16%無視',
        lore: '紅竜の鱗で何度も刃が欠けたため、鋸のような細かい波刃に研ぎ直された。'
      }),
    eq('eq_u_w4','宵星の魔杖','よいぼしのまじょう','weapon',null,16,'レイド / 交換所(討伐)',
      { matk: 82, mdef: 20, crit: 7 }, {
        affinity: 'raid',
        passive: { type: 'vsCcDmg', val: 0.16 },
        passiveText: 'レイド特攻・状態異常敵へダメ+16%',
        lore: '先端の硝子玉は新月の夜だけ微かに重くなる。振ると甘い煙の匂いが残る。'
      }),
    eq('eq_u_w5','界境の覇剣','かいきょうのはけん','weapon',null,17,'総力戦 / 交換所(総力)',
      { atk: 78, matk: 78, spd: 8, crit: 10 }, {
        affinity: 'total',
        passive: { type: 'allDmg', val: 0.14 },
        passiveText: '総力戦特攻・全与ダメ+14%',
        lore: '八つの異界の鉄を一度に炉へ入れて打った刀身。角度で銀にも琥珀にも見える。'
      }),

    // 防具 5種 (dropOrder 13..17)
    eq('eq_u_a1','覇者の緋甲冑','はしゃのひかっちゅう','armor',null,13,'闘技場 / 交換所(闘技)',
      { hp: 295, def: 52, mdef: 36, atk: 16 }, {
        affinity: 'arena',
        passive: { type: 'firstTurnDr', val: 0.22 },
        passiveText: '闘技場特攻・1T目被ダメ-22%',
        lore: '観客席の最後列からでも目立つ緋色の鎧。傷の一つ一つに金箔が埋めてある。'
      }),
    eq('eq_u_a2','蒼天の星衣','そうてんのせいい','armor',null,14,'塔 / 交換所(尖塔)',
      { hp: 270, def: 38, mdef: 60, matk: 16 }, {
        affinity: 'tower',
        passive: { type: 'ccRes', val: 25 },
        passiveText: '塔特攻・全CC耐性+25%',
        lore: '塔の高層階で吹き込む凍風を通さない厚手の絹。袖口に小さな銀鈴が並ぶ。'
      }),
    eq('eq_u_a3','熔鱗の重装鎧','ようりんのじゅうそうよろい','armor',null,15,'レイド / 交換所(討伐)',
      { hp: 360, def: 64, mdef: 46 }, {
        affinity: 'raid',
        passive: { type: 'dr', val: 0.10 },
        passiveText: 'レイド特攻・被ダメ-10%',
        lore: '巨獣の抜け落ちた鱗を重ね留めた甲冑。寒い朝に着るとほんのり温かい。'
      }),
    eq('eq_u_a4','機工師の礼装','きこうしのれいそう','armor',null,16,'交換所(古鉄片)',
      { hp: 285, def: 46, mdef: 46, spd: 10 }, {
        affinity: 'story',
        passive: { type: 'regenPct', val: 0.05 },
        passiveText: '通常特攻・毎ターンHP5%回復',
        lore: '進水式の日にだけ袖を通す真鍮ボタンの外套。袖の内側に隠し工具差しがある。'
      }),
    eq('eq_u_a5','円環の守護鎧','えんかんのしゅごよろい','armor',null,17,'総力戦 / 交換所(総力)',
      { hp: 345, def: 58, mdef: 58, spd: 6 }, {
        affinity: 'total',
        passive: { type: 'startShieldHp', val: 0.18 },
        passiveText: '総力戦特攻・開幕最大HP18%障壁',
        lore: '胸板に三つの小さな輪が嵌まり、呼吸に合わせて僅かに噛み合って回る。'
      }),

    // 装飾 5種 (dropOrder 13..17)
    eq('eq_u_c1','闘士の赤章','とうしのあかしょう','acc',null,13,'闘技場 / 交換所(闘技)',
      { atk: 28, spd: 12, crit: 9 }, {
        affinity: 'arena',
        passive: { type: 'firstTurnDmg', val: 0.20 },
        passiveText: '闘技場特攻・1T目与ダメ+20%',
        lore: '赤い絹紐に通された銅の記章。裏面に「立つ者が勝つ」とだけ彫られている。'
      }),
    eq('eq_u_c2','尖塔の蒼結晶','せんとうのそうけっしょう','acc',null,14,'塔 / 交換所(尖塔)',
      { matk: 28, mdef: 28, hp: 145 }, {
        affinity: 'tower',
        passive: { type: 'ccAcc', val: 20 },
        passiveText: '塔特攻・CC命中+20%',
        lore: '階段の隅に滲み出た地下水が百年かけて固まった石。内部に気泡が一つ浮かぶ。'
      }),
    eq('eq_u_c3','巨獣の紅玉','きょじゅうのこうぎょく','acc',null,15,'レイド / 交換所(討伐)',
      { hp: 180, atk: 26, matk: 26, crit: 6 }, {
        affinity: 'raid',
        passive: { type: 'breakDmg', val: 0.18 },
        passiveText: 'レイド特攻・ブレイク敵へダメ+18%',
        lore: '炉の火に翳すと中心が脈打つように赤く透ける。金属の皿に置くと低く響く。'
      }),
    eq('eq_u_c4','遠征の真鍮鏡','えんせいのしんちゅうきょう','acc',null,16,'交換所(古鉄片)',
      { hp: 150, spd: 11, def: 18, mdef: 18 }, {
        affinity: 'story',
        passive: { type: 'healPct', val: 0.15 },
        passiveText: '通常特攻・回復効果+15%',
        lore: '合図の光を送るために使われた折りたたみ鏡。蓋の裏に小さな地図が貼ってある。'
      }),
    eq('eq_u_c5','超越の黄金冠','ちょうえつのおうごんかん','acc',null,17,'総力戦 / 交換所(総力)',
      { hp: 195, atk: 30, matk: 30, spd: 10, crit: 8 }, {
        affinity: 'total',
        passive: { type: 'allStats', val: 0.06 },
        passiveText: '総力戦特攻・全基本能力+6%',
        lore: '八つの界境を巡り終えた証として贈られる細身の冠。案外、普段の帽子にも収まる。'
      })
  ];

  // 厳格ルールに従って初期ソート（箇所順：武器→防具→装飾 → ドロップが早い順 dropOrder）
  LIST.sort(window.IC.Const.compareEquipDefs);
  const MAP = new Map(LIST.map((e) => [e.id, e]));

  // 品質倍率を適用した実ステータスを計算（装備Lvなし・OP厳選なしの明快固定値！）
  function calcStats(defOrId, quality) {
    const def = typeof defOrId === 'string' ? MAP.get(defOrId) : defOrId;
    if (!def) return {};
    const q = window.IC.Const.QUALITIES[quality] || window.IC.Const.QUALITIES[0];
    const out = {};
    const keys = Object.keys(def.stats);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (k === 'crit') {
        // 会心率は整数で気持ちよく伸ばす（極で+4前後）
        out[k] = Math.round(def.stats[k] * (1 + quality * 0.16));
      } else {
        out[k] = Math.round(def.stats[k] * q.mult);
      }
    }
    return out;
  }

  // 買い切り恒久遺物（12種 — ショップ・図鑑収集報酬等で獲得）
  const RELICS = [
    { id: 'rel_compass', name: '界境の羅針盤', price: 650,  cur: 'gold',  desc: '味方全体の最大HP+6%',         eff: { hpPct: 0.06 } },
    { id: 'rel_bell',    name: '朱鳥の銅鈴',   price: 900,  cur: 'gold',  desc: '味方全体の物攻+5%',           eff: { atkPct: 0.05 } },
    { id: 'rel_gear',    name: '蒼穹の黄金歯車', price: 900, cur: 'gold', desc: '味方全体の速度+4%',           eff: { spdPct: 0.04 } },
    { id: 'rel_leaf',    name: '常世の押花',   price: 1100, cur: 'gold',  desc: '味方全体の回復量+10%',        eff: { healPct: 0.10 } },
    { id: 'rel_glass',   name: '星砂の時計',   price: 1400, cur: 'gold',  desc: '遠征報酬の獲得金貨・古鉄+20%', eff: { expedPct: 0.20 } },
    { id: 'rel_rune',    name: '霜冠の刻石',   price: 1600, cur: 'gold',  desc: '味方全体の魔防+7%',           eff: { mdefPct: 0.07 } },
    { id: 'rel_horn',    name: '灰燼の角杯',   price: 2100, cur: 'gold',  desc: '味方全体の会心率+4%',         eff: { crit: 4 } },
    { id: 'rel_lamp',    name: '夜回りの角灯', price: 2400, cur: 'gold',  desc: '戦闘勝利時の獲得金貨+18%',    eff: { goldPct: 0.18 } },
    { id: 'rel_scale',   name: '鉄商人の天秤', price: 1800, cur: 'gold',  desc: '装備売却時の獲得金貨+20%',    eff: { sellPct: 0.20 } },
    { id: 'rel_scroll',  name: '古戦術の巻物', price: 2800, cur: 'gold',  desc: '味方全体の魔攻+6%',           eff: { matkPct: 0.06 } },
    { id: 'rel_mirror',  name: '陽光の銅手鏡', price: 3200, cur: 'gold',  desc: '味方全体の物防+7%',           eff: { defPct: 0.07 } },
    { id: 'rel_ring',    name: '三連天球儀',   price: 4500, cur: 'gold',  desc: 'ブレイク中敵への与ダメ+12%',  eff: { breakDmg: 0.12 } }
  ];
  const RELIC_MAP = new Map(RELICS.map((r) => [r.id, r]));

  return Object.freeze({
    SETS, SET_MAP, LIST, MAP, RELICS, RELIC_MAP,
    get: (id) => MAP.get(id) || null,
    getSet: (id) => SET_MAP.get(id) || null,
    calcStats
  });
})();
