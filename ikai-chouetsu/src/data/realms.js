(function (global) {
  'use strict';
  const NS = global.IKAI || (global.IKAI = Object.create(null));

  // 4つの界域（各25層＝100層）＋無限深層（101層〜上限なし）
  const ZONES = [
    {
      idx: 0, id: 'tech_zone', realm: 'tech', name: '第1界域・機工中枢', startFloor: 1, endFloor: 25,
      desc: '歯車と光回路が交錯する自動演算都市。',
      mobs: ['偵察ドローン', '演算歩兵', '磁気砲塔', '光線斥候', '重装機兵'],
      bosses: ['統括機オメガ', '時空防衛核デルタ', '機工皇帝ギア']
    },
    {
      idx: 1, id: 'arcana_zone', realm: 'arcana', name: '第2界域・古儀星塔', startFloor: 26, endFloor: 50,
      desc: '羊皮紙の禁書と天球儀が浮遊する大魔導書庫。',
      mobs: ['魔導ゴーレム', '星灯の番人', '錬金彫像', '炎環の術師', '水晶衛士'],
      bosses: ['星辰大司教ソロン', '黄金錬金竜アウラ', '古儀の賢王アルス']
    },
    {
      idx: 2, id: 'yugen_zone', realm: 'yugen', name: '第3界域・幽玄朱廊', startFloor: 51, endFloor: 75,
      desc: '朱塗りの鳥居と墨霧が永遠に連なる陰陽回廊。',
      mobs: ['朱符の式神', '墨影武者', '鬼火提灯', '妖刀傀儡', '雷鼓の鬼'],
      bosses: ['幽玄剣聖ムラクモ', '九尾の朱姫タマモ', '大陰陽師クズノハ']
    },
    {
      idx: 3, id: 'abyss_zone', realm: 'abyss', name: '第4界域・深淵星海', startFloor: 76, endFloor: 100,
      desc: '非ユークリッド結晶と星雲が渦巻く虚無の境界。',
      mobs: ['虚空触手', '星骸騎士', '深淵の目', '結晶捕食者', '闇霧の亡霊'],
      bosses: ['虚無龍アビス', '星海女王エクリプス', '深淵の調停者ヌル']
    },
    {
      idx: 4, id: 'endless_zone', realm: 'abyss', name: '無限深層・境界彼方', startFloor: 101, endFloor: 999999,
      desc: '四界域の法則が混ざり合い際限なく強化される無限領域。',
      mobs: ['混合機導兵', '朱印星骸', '虚空演算核', '古儀武者', '境界幻獣'],
      bosses: ['四界融合体キメラ', '無限螺旋の守護神', '終焉の星盤支配者']
    }
  ];

  function getZoneForFloor(floor) {
    const f = Math.max(1, Math.floor(floor));
    for (let i = 0; i < ZONES.length; i++) {
      if (f >= ZONES[i].startFloor && f <= ZONES[i].endFloor) return ZONES[i];
    }
    return ZONES[ZONES.length - 1];
  }

  function getMutatorForFloor(floor) {
    const list = NS.Config.MUTATORS;
    if (floor <= 3) return list[0];
    const idx = Math.floor((floor - 1) / 5) % list.length;
    return list[idx];
  }

  // 階層ごとの敵軍団生成（指数成長＋5層ごとボス戦）
  function buildWave(floor) {
    const f = Math.max(1, Math.floor(floor));
    const zone = getZoneForFloor(f);
    const mut = getMutatorForFloor(f);
    const isBoss = (f % 5 === 0);

    // 気持ちよく伸びつつ転生やハクスラで突破する絶妙な指数カーブ
    const expFactor = Math.pow(1.24, Math.min(f - 1, 140)) * (f > 140 ? Math.pow(1.30, f - 140) : 1);
    const baseHp = 480 * expFactor * mut.enemyHp;
    const baseAtk = 42 * Math.pow(1.19, Math.min(f - 1, 140)) * (f > 140 ? Math.pow(1.24, f - 140) : 1) * mut.enemyAtk;

    const enemies = [];
    const count = isBoss ? 3 : Math.min(4, 2 + (f >= 4 ? 1 : 0) + (f >= 15 ? 1 : 0));
    const realmPool = zone.idx === 4 ? ['tech', 'arcana', 'yugen', 'abyss'] : [zone.realm];

    for (let i = 0; i < count; i++) {
      const bossUnit = isBoss && i === 0;
      const realm = realmPool[(f + i) % realmPool.length];
      const name = bossUnit
        ? zone.bosses[Math.floor((f / 5 - 1)) % zone.bosses.length]
        : zone.mobs[(f * 3 + i) % zone.mobs.length];
      const hpMult = bossUnit ? 3.8 : (0.88 + (i % 3) * 0.14);
      const atkMult = bossUnit ? 1.55 : (0.92 + (i % 2) * 0.14);
      enemies.push({
        uid: 'e_' + f + '_' + i,
        name: name,
        realm: realm,
        isBoss: bossUnit,
        maxHp: Math.max(120, Math.floor(baseHp * hpMult)),
        atk: Math.max(12, Math.floor(baseAtk * atkMult)),
        spd: bossUnit ? 1.08 : (0.88 + (i % 3) * 0.12),
        slot: i
      });
    }

    const goldReward = Math.floor(85 * Math.pow(1.22, f - 1) * (isBoss ? 2.8 : 1) * mut.reward);
    const gemReward = Math.floor((isBoss ? 55 : 14) * (1 + f * 0.04) * mut.reward);
    const dropChance = Math.min(0.95, (isBoss ? 0.85 : 0.28) * (mut.dropBoost || 1));

    return {
      floor: f,
      zone: zone,
      mutator: mut,
      isBoss: isBoss,
      enemies: enemies,
      goldReward: goldReward,
      gemReward: gemReward,
      dropChance: dropChance
    };
  }

  // 世界観＆システム辞典（メタ発言ゼロ・禁止語句ゼロ・初心者でも完全理解できる解説）
  const CODEX_GUIDES = [
    {
      cat: '操作手引',
      title: '片手操作とジェスチャー',
      body: '画面上半分は戦況と編成解析をリアルタイムに映す観賞領域です。すべての操作は画面下半分で行えます。下半分を左右にスワイプすると機能タブを素早く切り替えられ、編成盤面や遺物スロットへはグリップを掴んでドラッグ＆ドロップで直感的に配置・装着できます。'
    },
    {
      cat: '戦闘法則',
      title: '完全自動戦闘と状態表示',
      body: '戦闘はすべて自動で進行します。行動ゲージが満タンになると通常技を放ち、SPが100に達すると強力な共鳴奥義を詠唱・解放します。上半分下段の帯では、各キャラクターが現在「斬撃」「詠唱」「奥義」「回復」「結界」「毒」などどの状態にあるか常時確認できます。'
    },
    {
      cat: '火力計算',
      title: '独立乗算シナジーの仕組み',
      body: '最終火力は「基礎値 × キャラ強化 × 超越覚醒 × 界域シナジー × 盤面配置 × 遺物セット × 転生星盤 × 実績ボーナス」がすべて独立した掛け算で増幅されます。単一の強化に偏るより、複数の乗算枠を同時に伸ばすことで万・億・兆の領域へ一気に到達します。'
    },
    {
      cat: '盤面戦略',
      title: '3×3異界盤面と隣接リンク',
      body: '前列は最大HPが大きく上昇し敵の攻撃を引き受けます。中列は行動速度が上昇し攻防に優れます。後列は攻撃力が大きく伸びます。さらに盤面上で上下左右に味方を隣接させると、隣接1体ごとに「共鳴リンク（攻撃・HP+8%）」が発動します。'
    },
    {
      cat: '戦術AI',
      title: '条件分岐タクティクス',
      body: '育成画面では各キャラクターに3段階の優先条件を設定できます。「味方HP50%未満→回復優先」「ボス戦→強敵集中」「SP満タン→奥義即解放」などを組むことで、強敵に対しても狙い通りの自動連携を実現できます。'
    },
    {
      cat: '遺物厳選',
      title: '遺物装着・強化・錬成',
      body: '戦闘で獲得した遺物は各キャラクターの3枠（武装核・紋章器・界域晶）へドラッグ＆ドロップまたはタップで装着できます。同じセット名の遺物を2点または3点揃えると強力なセット効果が発動します。不要な遺物は分解して結晶片にするか、3個を錬成して高レア遺物へ再構築できます。'
    },
    {
      cat: '輪廻転生',
      title: '転生と無限深層',
      body: '第10層以上に到達すると「輪廻転生」が解放されます。現在層と金貨を初期化して「超越核」を獲得し、永続の星盤ツリーを強化できます。キャラクター・遺物・図鑑・実績・星晶はすべて引き継がれ、次の周回では別次元の速度で深層を駆け上がれます。'
    },
    {
      cat: '自動観測',
      title: '離脱中の自動踏破',
      body: '画面を閉じている間も、編成された部隊は現在の階層で自動的に戦闘を継続します。再び観測を開始した際に、経過時間に応じた金貨・星晶・遺物結晶片がまとめて精算されます。'
    }
  ];

  NS.Realms = Object.freeze({
    ZONES,
    getZoneForFloor,
    getMutatorForFloor,
    buildWave,
    CODEX_GUIDES
  });
})(window);
