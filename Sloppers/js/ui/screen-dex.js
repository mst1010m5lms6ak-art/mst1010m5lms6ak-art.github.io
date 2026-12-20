window.Sloppers.define("ui/screen-dex", function (get) {
  "use strict";

  const C = get("data/constants");
  const dom = get("ui/dom-helpers");
  const mf = get("core/math-format");
  const storage = get("core/storage");
  const audio = get("core/audio-engine");
  const bus = get("core/event-bus");
  const roster = get("data/roster-index");
  const enemiesData = get("data/enemies");
  const coresData = get("data/cores");
  const encounters = Object.create(null);
  for (const key of ["main", "events", "raid", "training", "worldboss"]) {
    const data = get("data/stages-" + key);
    for (const stage of data.STAGES || data.BOSSES) {
      stage.waves.forEach(function (wave, i) {
        for (const id of wave) {
          if (!encounters[id]) encounters[id] = stage.name + " 第" + (i + 1) + "波";
        }
      });
    }
  }
  const eqTpl = get("data/equip-templates");

  // 全210種専用装備カタログ（70キャラ×3部位）を事前構築
  const ALL_DEDICATED_EQUIPS = [];
  const EQUIP_BY_KEY = Object.create(null);
  const SLOTS = ["weapon", "armor", "acc"];
  for (let i = 0; i < roster.ALL.length; i++) {
    const ch = roster.ALL[i];
    for (let s = 0; s < SLOTS.length; s++) {
      const sl = SLOTS[s];
      const key = ch.id + "_" + sl;
      const entry = {
        key: key,
        charId: ch.id,
        slot: sl,
        name: eqTpl.getEquipName(ch.id, sl),
        ch: ch
      };
      ALL_DEDICATED_EQUIPS.push(entry);
      EQUIP_BY_KEY[key] = entry;
    }
  }

  const uiState = {
    subtab: "chars", // chars | enemies | equips | cores | rules
    rarFilter: "all",
    elFilter: "all",
    ownFilter: "all",   // all | owned | unowned
    slotFilter: "all",  // all | weapon | armor | acc
    enemyFilter: "all", // all | seen | boss | normal
    selCharId: "c_n_01",
    selEnemyId: "e_fire_1",
    selEquipKey: "c_n_01_weapon",
    selCoreId: "core_01"
  };

  let topElRef = null;
  let botElRef = null;

  function jumpToCharSource(ch) {
    if (!ch || !ch.acquire) return;
    audio.playSe("tab");
    if (ch.acquire.type === "exchange") {
      const shopMap = { arenaMedal: "arena", raidSeal: "raid", trainMark: "training", eventToken: "event", wbCrest: "wb" };
      bus.emit("navigate", { screen: "sortie", params: { mode: "exchange", shopId: shopMap[ch.acquire.currency] || "all", charId: ch.id } });
    } else if (ch.acquire.stageId) {
      bus.emit("navigate", { screen: "sortie", params: { stageId: ch.acquire.stageId, charId: ch.id } });
    } else {
      bus.emit("navigate", { screen: "sortie", params: { mode: "main" } });
    }
  }

  function findBestOwnedEquip(save, charId, slot) {
    let best = null;
    let bestScore = -1;
    let count = 0;
    for (let i = 0; i < save.equips.length; i++) {
      const e = save.equips[i];
      if (e.charId === charId && e.slot === slot) {
        count++;
        const sc = ((C.RARITIES[e.rarity] && C.RARITIES[e.rarity].rank) || 0) * 10000 + (e.refine || 0) * 300 + (e.lv || 1) * 20;
        if (sc > bestScore) {
          bestScore = sc;
          best = e;
        }
      }
    }
    return { best: best, count: count };
  }

  function formatCompactStats(st) {
    const keys = ["hp", "atk", "int", "def", "res", "spd", "crit", "acc", "eva"];
    const out = [];
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (st[k] > 0) out.push(C.STAT_LABELS[k] + "+" + mf.fmt(st[k]));
    }
    return out.join(" / ");
  }

  function findCore(save, uid) {
    if (!uid) return null;
    for (let i = 0; i < save.cores.length; i++) {
      if (save.cores[i].uid === uid) return save.cores[i];
    }
    return null;
  }

  function renderTop(save) {
    dom.clear(topElRef);
    const wrap = dom.el("div", "top-preview");

    if (uiState.subtab === "chars") {
      const ch = roster.BY_ID[uiState.selCharId] || roster.ALL[0];
      const owned = Boolean(save.chars[ch.id] && save.chars[ch.id].owned);
      wrap.appendChild(dom.taperHead([
        dom.rarTag(ch.rarity),
        dom.elChip(C, ch.element),
        ch.name,
        dom.el("span", "top-sub " + (owned ? "stat-pos" : ""), owned ? "所持済み" : "未所持・" + ch.acquire.label)
      ]));

      const meta = dom.el("div", "panel-tight row-meta", C.RACES[ch.race].name + " ／ " + C.CLASSES[ch.cls].name + " ／ " + ch.profile);
      const eqLine = dom.el("div", "panel-tight row-meta", "専用装備：" + ch.equipNames.weapon + "・" + ch.equipNames.armor + "・" + ch.equipNames.acc);

      const skills = dom.el("div", "skill-list-top");
      skills.appendChild(dom.el("div", "row-meta stat-accent", "パッシブ【" + ch.passive.name + "】" + ch.passive.desc));
      for (let i = 0; i < ch.skills.length; i++) {
        const sc = dom.el("div", "skill-card-top");
        sc.append(
          dom.el("div", "skill-card-head", "S" + (i + 1) + " " + ch.skills[i].name),
          dom.el("div", "skill-card-desc tnum", roster.formatSkillSummary(ch.skills[i], 1))
        );
        skills.appendChild(sc);
      }
      wrap.append(meta, eqLine, skills);

    } else if (uiState.subtab === "equips") {
      // 全210種専用装備 1つずつの個別完全詳細（理論値＋精錬+5/+10＋所持ベスト実物プレビュー）
      const entry = EQUIP_BY_KEY[uiState.selEquipKey] || ALL_DEDICATED_EQUIPS[0];
      const ch = entry.ch;
      const ownedInfo = findBestOwnedEquip(save, entry.charId, entry.slot);
      const best = ownedInfo.best;

      wrap.appendChild(dom.taperHead([
        dom.slotIcon(entry.slot),
        entry.name,
        dom.el("span", "top-sub tnum " + (best ? "stat-pos" : ""), best ? "所持" + ownedInfo.count + "・最高" + best.rarity : "未獲得")
      ]));

      const ownerBar = dom.el("div", "panel-tight row-line");
      const oLeft = dom.el("div", "row-left");
      oLeft.append(
        dom.el("span", "kv-label", "専用対象："),
        dom.rarTag(ch.rarity),
        dom.elChip(C, ch.element),
        dom.el("span", "row-title", ch.name)
      );
      ownerBar.append(oLeft, dom.el("span", "row-meta", "専用" + C.SLOT_LABELS[entry.slot] + " ／ " + C.RACES[ch.race].name + "・" + C.CLASSES[ch.cls].name));

      const stMin = eqTpl.computeEquipStats({ charId: entry.charId, slot: entry.slot, rarity: "N", lv: 1, refine: 0 });
      const stMax = eqTpl.computeEquipStats({ charId: entry.charId, slot: entry.slot, rarity: "MR", lv: 50, refine: 10 });
      const ref5 = eqTpl.getRefinePassiveText({ charId: entry.charId, slot: entry.slot, rarity: "SSR", lv: 1, refine: 5 });
      const ref10 = eqTpl.getRefinePassiveText({ charId: entry.charId, slot: entry.slot, rarity: "MR", lv: 50, refine: 10 });

      const specGrid = dom.el("div", "dex-eq-stats-grid");
      const bMin = dom.el("div", "intel-block");
      bMin.append(
        dom.el("div", "kv-label", "基礎値（N Lv1 / MR Lv50+10）"),
        dom.el("div", "skill-card-desc tnum", "初期：" + formatCompactStats(stMin)),
        dom.el("div", "skill-card-desc tnum stat-accent", "極限：" + formatCompactStats(stMax))
      );
      const bRef = dom.el("div", "intel-block intel-block-teal");
      bRef.append(
        dom.el("div", "kv-label", "極限精錬パッシブ ＆ OP枠"),
        dom.el("div", "skill-card-desc", ref5),
        dom.el("div", "skill-card-desc stat-pos", ref10),
        dom.el("div", "kv-label tnum", "OP枠：N(1) R/SR(2) SSR/UR(3) LR/MR(4)")
      );
      specGrid.append(bMin, bRef);

      const grow = dom.el("div", "top-grow");
      if (best) {
        const bestCard = dom.el("div", "panel rar-box frame-equip rar-" + best.rarity + " list-stack");
        bestCard.style.gap = "3px";
        const bh = dom.el("div", "row-line");
        const bCore = findCore(save, best.coreUid);
        const bCoreDef = bCore ? coresData.BY_ID[bCore.coreId] : null;
        bh.append(
          dom.el("span", "row-title stat-accent", "手持ち最高個体：[" + best.rarity + "] Lv" + best.lv + " 精錬+" + best.refine + (best.locked ? " [鎖]" : "")),
          dom.el("span", "kv-label stat-teal", "コア：" + (bCoreDef ? "[" + bCore.rarity + "]" + bCoreDef.name : "なし"))
        );
        const bestSt = eqTpl.computeEquipStats(best);
        bestCard.append(
          bh,
          dom.el("div", "skill-card-desc tnum", "実測ステ：" + formatCompactStats(bestSt)),
          dom.el("div", "skill-card-desc tnum", "付与OP：" + (best.ops.length > 0 ? best.ops.map(eqTpl.formatOp).join(" ／ ") : "なし"))
        );
        grow.appendChild(bestCard);
      } else {
        const unownedCard = dom.el("div", "panel-tight list-stack");
        unownedCard.style.gap = "2px";
        unownedCard.append(
          dom.el("div", "row-title", "手持ち個体：未獲得"),
          dom.el("div", "skill-card-desc", "全モード（メイン・イベント・レイド・鍛錬場・WB）の完全均等210種ドロップから獲得できます。")
        );
        grow.appendChild(unownedCard);
      }

      const colSet = Object.create(null);
      for (let i = 0; i < save.equips.length; i++) colSet[save.equips[i].charId + "_" + save.equips[i].slot] = true;
      const colCnt = Object.keys(colSet).length;
      const colBox = dom.el("div", "settings-meter-box");
      const colLine = dom.el("div", "row-line");
      colLine.append(
        dom.el("span", "kv-label", "専用装備コレクション（全210種）"),
        dom.el("span", "row-meta tnum stat-teal", colCnt + " / 210種")
      );
      colBox.append(colLine, dom.meterBar(colCnt / 210, "meter-fill-teal"));

      wrap.append(ownerBar, specGrid, grow, colBox);

    } else if (uiState.subtab === "enemies") {
      const en = enemiesData.BY_ID[uiState.selEnemyId] || enemiesData.ALL[0];
      const seen = Boolean(save.progress.seenEnemies[en.id]);
      const seenCount = Object.keys(save.progress.seenEnemies).length;
      wrap.appendChild(dom.taperHead([
        seen ? dom.elChip(C, en.element) : null,
        seen ? en.name : "未観測ターゲット (???)",
        dom.el("span", "top-sub tnum", "遭遇 " + seenCount + "/" + enemiesData.ALL.length)
      ]));
      if (!seen) {
        const progBox = dom.el("div", "settings-meter-box");
        const pLine = dom.el("div", "row-line");
        pLine.append(
          dom.el("span", "kv-label", "敵・ボス遭遇率"),
          dom.el("span", "row-meta tnum", seenCount + " / " + enemiesData.ALL.length + "種")
        );
        progBox.append(pLine, dom.meterBar(seenCount / Math.max(1, enemiesData.ALL.length), "meter-fill-teal"));
        const grow = dom.el("div", "top-grow");
        grow.append(
          dom.el("div", "panel row-meta", "遭遇するとスキル倍率・弱点属性・BREAK上限値を確認できます。"),
          dom.el("div", "panel-tight row-meta stat-accent", "出現場所　" + (encounters[en.id] || "不明"))
        );
        wrap.append(progBox, grow);
      } else {
        const kv = dom.el("div", "top-kv-grid");
        kv.append(
          dom.kvBox("種別", en.isBoss ? "ボス(3スキル)" : "通常敵(2スキル)"),
          dom.kvBox("種族", C.RACES[en.race].name),
          dom.kvBox("BREAK上限", mf.fmt(en.breakMax), "stat-accent")
        );
        const sList = dom.el("div", "skill-list-top");
        for (let i = 0; i < en.skills.length; i++) {
          const sk = en.skills[i];
          const sc = dom.el("div", "skill-card-top");
          sc.append(
            dom.el("div", "skill-card-head", "技" + (i + 1) + " " + sk.name),
            dom.el("div", "skill-card-desc tnum", roster.formatSkillSummary(sk, 1))
          );
          sList.appendChild(sc);
        }
        wrap.append(kv, sList);
      }

    } else if (uiState.subtab === "cores") {
      const cd = coresData.BY_ID[uiState.selCoreId] || coresData.ALL[0];
      wrap.appendChild(dom.taperHead([cd.name, dom.el("span", "top-sub", "専用装備コア(着脱無料)")]));
      const vN1 = coresData.getCoreEffectiveValue({ coreId: cd.id, rarity: "N", lv: 1 });
      const vSsr15 = coresData.getCoreEffectiveValue({ coreId: cd.id, rarity: "SSR", lv: 15 });
      const vMr30 = coresData.getCoreEffectiveValue({ coreId: cd.id, rarity: "MR", lv: 30 });
      const kv = dom.el("div", "top-kv-grid");
      kv.append(
        dom.kvBox("N Lv1", vN1 + cd.unit),
        dom.kvBox("SSR Lv15", vSsr15 + cd.unit, "stat-accent"),
        dom.kvBox("MR Lv30", vMr30 + cd.unit, "stat-pos")
      );
      const grow = dom.el("div", "top-grow");
      grow.append(
        dom.el("div", "panel row-meta", cd.desc),
        dom.el("div", "panel-tight row-meta", "レアリティ(N〜MR)とコア結晶粉による強化(Lv1〜30)で効果量が大きく伸長します。")
      );
      wrap.append(kv, grow);

    } else {
      wrap.appendChild(dom.taperHead(["戦闘規約・属性相性・状態異常9種"]));
      const grow = dom.el("div", "top-grow");
      grow.append(
        dom.el("div", "panel-tight row-meta", "属性相性：炎→風→水→炎（有利1.35倍 / 不利0.75倍）／ 光⇔闇（相互1.35倍）／ 無（等倍安定）"),
        dom.el("div", "panel-tight row-meta", "ワールドボスは行動不能から復帰すると、次に動くまでBREAKとスタンを防ぎます。"),
        dom.el("div", "panel-tight row-meta", "BREAK：敵・ボスのゲージを0にすると行動遅延＋1T行動不能＋被ダメージ1.5倍＋ボス大技中断（闘技場はBREAKなし）"),
        dom.el("div", "panel-tight row-meta", "計算区分：物理はATK対DEF、魔法はINT対RES。同種バフ・デバフは高い倍率で上書き＆ターン更新。"),
        dom.el("div", "panel-tight row-meta stat-teal", "状態異常9種（下の一覧で各効果と戦闘プレート略称を確認可能）")
      );
      wrap.appendChild(grow);
    }

    topElRef.appendChild(wrap);
  }

  function renderBot(save) {
    dom.clear(botElRef);

    // 固定1段目：1行5列サブタブ
    const tabBar = dom.el("div", "subtab-bar");
    const tabs = [
      { id: "chars",   label: "キャラ" },
      { id: "enemies", label: "敵・ボス" },
      { id: "equips",  label: "専用装備" },
      { id: "cores",   label: "コア" },
      { id: "rules",   label: "規約" }
    ];
    for (let i = 0; i < tabs.length; i++) {
      const t = tabs[i];
      tabBar.appendChild(dom.btn(t.label, "subtab-btn" + (uiState.subtab === t.id ? " is-active" : ""), function () {
        audio.playSe("tab");
        uiState.subtab = t.id;
        renderAll(true);
      }));
    }
    botElRef.appendChild(tabBar);

    // 固定2段目：下半分50%厳格限定カスタムシート絞り込みバー（ページ分割なし・全件連続スクロール）
    if (uiState.subtab === "chars" || uiState.subtab === "equips") {
      const bar = dom.el("div", "control-bar");
      if (uiState.subtab === "equips") {
        const slLbl = uiState.slotFilter === "all" ? "全部位" : C.SLOT_LABELS[uiState.slotFilter];
        const s0 = dom.pickerTrigger("", slLbl, function () {
          audio.playSe("tap");
          dom.openBottomSheet({
            title: "部位で絞り込み",
            layout: "grid2",
            value: uiState.slotFilter,
            options: [
              { value: "all", label: "全部位(210)" },
              { value: "weapon", label: "専用武器(70)" },
              { value: "armor", label: "専用防具(70)" },
              { value: "acc", label: "専用アクセ(70)" }
            ],
            onSelect: function (v) { audio.playSe("confirm"); uiState.slotFilter = v; renderAll(true); }
          });
        }, { ariaLabel: "部位絞り込み" });
        s0.style.flex = "1 1 68px";
        bar.appendChild(s0);
      }

      const rBtn = dom.pickerTrigger("", uiState.rarFilter === "all" ? "全レア" : uiState.rarFilter, function () {
        audio.playSe("tap");
        dom.openBottomSheet({
          title: "レアリティ絞り込み",
          layout: "grid3",
          value: uiState.rarFilter,
          options: [{ value: "all", label: "全レア" }].concat(C.RARITY_LIST.map(function (r) {
            return { value: r, label: r, rarity: r };
          })),
          onSelect: function (v) { audio.playSe("confirm"); uiState.rarFilter = v; renderAll(true); }
        });
      }, { ariaLabel: "レア絞り込み" });
      rBtn.style.flex = "1 1 62px";

      const eBtn = dom.pickerTrigger("", uiState.elFilter === "all" ? "全属性" : C.ELEMENTS[uiState.elFilter].name, function () {
        audio.playSe("tap");
        dom.openBottomSheet({
          title: "属性絞り込み",
          layout: "grid3",
          value: uiState.elFilter,
          options: [{ value: "all", label: "全属性" }].concat(C.ELEMENT_LIST.map(function (e) {
            return { value: e, label: C.ELEMENTS[e].mark + " " + C.ELEMENTS[e].name, element: e };
          })),
          onSelect: function (v) { audio.playSe("confirm"); uiState.elFilter = v; renderAll(true); }
        });
      }, { ariaLabel: "属性絞り込み" });
      eBtn.style.flex = "1 1 62px";

      const ownLbl = uiState.ownFilter === "all" ? "全て" : (uiState.ownFilter === "owned" ? "所持済" : "未獲得");
      const oBtn = dom.pickerTrigger("", ownLbl, function () {
        audio.playSe("tap");
        dom.openBottomSheet({
          title: "獲得状態で絞り込み",
          layout: "grid3",
          value: uiState.ownFilter,
          options: [
            { value: "all", label: "全て" },
            { value: "owned", label: "所持のみ" },
            { value: "unowned", label: "未獲得のみ" }
          ],
          onSelect: function (v) { audio.playSe("confirm"); uiState.ownFilter = v; renderAll(true); }
        });
      }, { ariaLabel: "所持絞り込み" });
      oBtn.style.flex = "1 1 68px";

      bar.append(rBtn, eBtn, oBtn);
      botElRef.appendChild(bar);

    } else if (uiState.subtab === "enemies") {
      const bar = dom.el("div", "control-bar");
      const seenCount = Object.keys(save.progress.seenEnemies).length;
      const eLabels = {
        all: "全ターゲット(" + enemiesData.ALL.length + ")",
        seen: "遭遇済みのみ(" + seenCount + ")",
        boss: "ボスのみ",
        normal: "通常敵のみ"
      };
      const sBtn = dom.pickerTrigger("", eLabels[uiState.enemyFilter] || eLabels.all, function () {
        audio.playSe("tap");
        dom.openBottomSheet({
          title: "敵・ボス絞り込み",
          layout: "grid2",
          value: uiState.enemyFilter,
          options: [
            { value: "all", label: eLabels.all },
            { value: "seen", label: eLabels.seen },
            { value: "boss", label: "ボスのみ" },
            { value: "normal", label: "通常敵のみ" }
          ],
          onSelect: function (v) { audio.playSe("confirm"); uiState.enemyFilter = v; renderAll(true); }
        });
      }, { ariaLabel: "敵絞り込み" });
      sBtn.style.width = "100%";
      bar.appendChild(sBtn);
      botElRef.appendChild(bar);
    }

    const scroll = dom.el("div", "scroll-area");
    const stack = dom.el("div", "list-stack");
    scroll.appendChild(stack);

    if (uiState.subtab === "chars") {
      const list = roster.ALL.filter(function (c) {
        if (uiState.rarFilter !== "all" && c.rarity !== uiState.rarFilter) return false;
        if (uiState.elFilter !== "all" && c.element !== uiState.elFilter) return false;
        const owned = Boolean(save.chars[c.id] && save.chars[c.id].owned);
        if (uiState.ownFilter === "owned" && !owned) return false;
        if (uiState.ownFilter === "unowned" && owned) return false;
        return true;
      });

      const frag = document.createDocumentFragment();
      if (list.length === 0) {
        frag.appendChild(dom.el("div", "panel row-meta", "条件に一致するキャラクターがありません"));
      }
      for (let i = 0; i < list.length; i++) {
        const ch = list[i];
        const owned = Boolean(save.chars[ch.id] && save.chars[ch.id].owned);
        const isSel = uiState.selCharId === ch.id;
        const row = dom.el("div", "item-row rar-box frame-char rar-" + ch.rarity + " el-stripe el-" + ch.element + (isSel ? " is-selected" : ""));
        if (!owned && !isSel) row.style.opacity = "0.84";
        dom.onSafeTap(row, function () {
          audio.playSe("tap");
          uiState.selCharId = ch.id;
          renderAll(false);
        });
        const l1 = dom.el("div", "row-line");
        const left = dom.el("div", "row-left");
        left.append(dom.rarTag(ch.rarity), dom.elChip(C, ch.element), dom.el("span", "row-title", ch.name));
        left.appendChild(dom.selectionPill(isSel));
        l1.append(left, dom.el("span", "row-meta " + (owned ? "stat-pos" : ""), owned ? "所持済" : ch.acquire.label));

        const l2 = dom.el("div", "row-line");
        l2.append(
          dom.el("span", "row-meta", C.RACES[ch.race].name + "・" + C.CLASSES[ch.cls].name),
          dom.btn("入手先へ", "btn btn-compact", function (ev) {
            ev.stopPropagation();
            jumpToCharSource(ch);
          })
        );
        row.append(l1, l2);
        frag.appendChild(row);
      }
      stack.appendChild(frag);

    } else if (uiState.subtab === "equips") {
      // 全210種専用装備を1つずつ個別選択・ページなし連続スクロール
      const bestMap = Object.create(null);
      for (let i = 0; i < save.equips.length; i++) {
        const e = save.equips[i];
        const k = e.charId + "_" + e.slot;
        const sc = ((C.RARITIES[e.rarity] && C.RARITIES[e.rarity].rank) || 0) * 10000 + (e.refine || 0) * 300 + (e.lv || 1) * 20;
        if (!bestMap[k]) bestMap[k] = { best: e, score: sc, count: 1 };
        else {
          bestMap[k].count++;
          if (sc > bestMap[k].score) {
            bestMap[k].best = e;
            bestMap[k].score = sc;
          }
        }
      }

      const list = ALL_DEDICATED_EQUIPS.filter(function (entry) {
        const ch = entry.ch;
        if (uiState.slotFilter !== "all" && entry.slot !== uiState.slotFilter) return false;
        if (uiState.rarFilter !== "all" && ch.rarity !== uiState.rarFilter) return false;
        if (uiState.elFilter !== "all" && ch.element !== uiState.elFilter) return false;
        const has = Boolean(bestMap[entry.key]);
        if (uiState.ownFilter === "owned" && !has) return false;
        if (uiState.ownFilter === "unowned" && has) return false;
        return true;
      });

      const frag = document.createDocumentFragment();
      if (list.length === 0) {
        frag.appendChild(dom.el("div", "panel row-meta", "条件に一致する専用装備がありません"));
      }
      for (let i = 0; i < list.length; i++) {
        const entry = list[i];
        const ch = entry.ch;
        const info = bestMap[entry.key];
        const isSel = uiState.selEquipKey === entry.key;
        const showRar = info ? info.best.rarity : ch.rarity;
        const row = dom.btn("", "item-row rar-box frame-equip rar-" + showRar + " el-stripe el-" + ch.element + (isSel ? " is-selected" : ""), function () {
          audio.playSe("tap");
          uiState.selEquipKey = entry.key;
          renderAll(false);
        });
        if (!info && !isSel) row.style.opacity = "0.84";
        const l1 = dom.el("div", "row-line");
        const left = dom.el("div", "row-left");
        left.append(
          dom.slotIcon(entry.slot),
          dom.rarTag(ch.rarity),
          dom.el("span", "row-title", entry.name)
        );
        left.appendChild(dom.selectionPill(isSel));
        l1.append(left, dom.el("span", "row-meta tnum " + (info ? "stat-pos" : ""), info ? "最高" + info.best.rarity + " (" + info.count + ")" : "未獲得"));

        const l2 = dom.el("div", "row-line");
        l2.append(
          dom.el("span", "row-meta", ch.name + "専用" + C.SLOT_LABELS[entry.slot] + " ／ " + C.ELEMENTS[ch.element].name + "・" + C.CLASSES[ch.cls].name),
          dom.el("span", "kv-label", info ? "Lv" + info.best.lv + " +" + info.best.refine : "全モード均等ドロップ")
        );
        row.append(l1, l2);
        frag.appendChild(row);
      }
      stack.appendChild(frag);

    } else if (uiState.subtab === "enemies") {
      const list = enemiesData.ALL.filter(function (en) {
        const seen = Boolean(save.progress.seenEnemies[en.id]);
        if (uiState.enemyFilter === "seen" && !seen) return false;
        if (uiState.enemyFilter === "boss" && !en.isBoss) return false;
        if (uiState.enemyFilter === "normal" && en.isBoss) return false;
        return true;
      });

      const frag = document.createDocumentFragment();
      if (list.length === 0) {
        frag.appendChild(dom.el("div", "panel row-meta", "該当する敵・ボスがいません（戦闘で遭遇すると追加されます）"));
      }
      for (let i = 0; i < list.length; i++) {
        const en = list[i];
        const seen = Boolean(save.progress.seenEnemies[en.id]);
        const isSel = uiState.selEnemyId === en.id;
        const row = dom.btn("", "item-row" + (seen ? " rar-box " + (en.isBoss ? "frame-boss rar-UR" : "frame-enemy rar-SR") + " el-stripe el-" + en.element : "") + (isSel ? " is-selected" : ""), function () {
          audio.playSe("tap");
          uiState.selEnemyId = en.id;
          renderAll(false);
        });
        const l1 = dom.el("div", "row-line");
        const left = dom.el("div", "row-left");
        if (seen) left.appendChild(dom.elChip(C, en.element));
        left.appendChild(dom.el("span", "row-title", seen ? en.name : "未観測 (???)"));
        left.appendChild(dom.selectionPill(isSel));
        l1.append(
          left,
          dom.el("span", "row-meta tnum", seen ? (en.isBoss ? "ボス" : "通常") + " / BRK " + mf.fmt(en.breakMax) : (en.isBoss ? "ボス・未遭遇" : "未遭遇"))
        );
        row.appendChild(l1);
        frag.appendChild(row);
      }
      stack.appendChild(frag);

    } else if (uiState.subtab === "cores") {
      const frag = document.createDocumentFragment();
      for (let i = 0; i < coresData.ALL.length; i++) {
        const cd = coresData.ALL[i];
        const isSel = uiState.selCoreId === cd.id;
        const row = dom.btn("", "item-row" + (isSel ? " is-selected" : ""), function () {
          audio.playSe("tap");
          uiState.selCoreId = cd.id;
          renderAll(false);
        });
        const l1 = dom.el("div", "row-line");
        const left = dom.el("div", "row-left");
        left.appendChild(dom.el("span", "row-title", cd.name));
        left.appendChild(dom.selectionPill(isSel));
        l1.append(
          left,
          dom.el("span", "row-meta tnum stat-accent", "基準 " + cd.baseVal + cd.unit)
        );
        row.append(l1, dom.el("div", "row-meta", cd.desc));
        frag.appendChild(row);
      }
      stack.appendChild(frag);

    } else {
      const frag = document.createDocumentFragment();
      C.AILMENT_LIST.forEach(function (aid) {
        const a = C.AILMENTS[aid];
        const row = dom.el("div", "panel-tight");
        const l1 = dom.el("div", "row-line");
        l1.append(
          dom.el("span", "row-title", a.name),
          dom.el("span", "st-badge st-ailment", a.short)
        );
        row.append(l1, dom.el("div", "row-meta", a.desc));
        frag.appendChild(row);
      });
      stack.appendChild(frag);
    }

    botElRef.appendChild(scroll);
  }

  function renderAll(resetScroll) {
    const save = storage.getState();
    renderTop(save);
    dom.preserveScroll(botElRef, function () {
      renderBot(save);
    }, Boolean(resetScroll));
  }

  return {
    mount: function (topEl, botEl) {
      topElRef = topEl;
      botElRef = botEl;
      renderAll(true);
    },
    unmount: function () {
      topElRef = null;
      botElRef = null;
    }
  };
});
