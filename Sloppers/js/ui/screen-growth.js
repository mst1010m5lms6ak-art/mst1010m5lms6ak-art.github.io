window.Sloppers.define("ui/screen-growth", function (get) {
  "use strict";

  const C = get("data/constants");
  const dom = get("ui/dom-helpers");
  const mf = get("core/math-format");
  const storage = get("core/storage");
  const audio = get("core/audio-engine");
  const bus = get("core/event-bus");
  const nav = get("ui/nav-shell");
  const roster = get("data/roster-index");
  const growth = get("data/growth-tables");
  const schema = get("core/save-schema");

  const uiState = {
    subtab: "level",
    selectedCharId: "c_n_01",
    unlockSourceFilter: "all", // all | ready | shard | exchange | stage
    unlockRarFilter: "all"
  };

  let topElRef = null;
  let botElRef = null;

  function selectChar(cid) {
    uiState.selectedCharId = cid;
    nav.setSharedCharId(cid);
  }

  function jumpToMaterial(matKey) {
    const info = C.MATERIAL_INFO[matKey] || C.CURRENCY_INFO[matKey];
    if (!info || !info.jump) return;
    audio.playSe("tab");
    bus.emit("navigate", { screen: "sortie", params: info.jump });
  }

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

  function renderTop(save) {
    dom.clear(topElRef);
    const wrap = dom.el("div", "top-preview");
    const ch = roster.BY_ID[uiState.selectedCharId] || roster.ALL[0];
    const cs = save.chars[ch.id] || schema.createEmptyCharState(false);
    const curStats = growth.computeCharStats(save, ch.id, cs);

    const nextCs = JSON.parse(JSON.stringify(cs));
    let diffLabel = "次Lv";
    if (uiState.subtab === "star" && nextCs.star < 7) {
      nextCs.star++;
      diffLabel = "次★";
    } else if (uiState.subtab === "level") {
      nextCs.lv++;
    }
    const nextStats = growth.computeCharStats(save, ch.id, nextCs);

    wrap.appendChild(dom.taperHead([
      dom.rarTag(ch.rarity),
      dom.elChip(C, ch.element),
      ch.name,
      dom.el("span", "top-sub tnum", "Lv" + cs.lv + "/" + growth.getMaxLv(cs) + " ★" + cs.star + " 覚" + cs.awake)
    ]));

    function statVal(k) {
      const d = nextStats[k] - curStats[k];
      return mf.fmt(curStats[k]) + (d > 0 ? " (+" + mf.fmt(d) + ")" : "");
    }
    const kv = dom.el("div", "top-kv-grid");
    kv.append(
      dom.kvBox("HP", statVal("hp"), nextStats.hp > curStats.hp ? "stat-pos" : ""),
      dom.kvBox("ATK / INT", mf.fmt(curStats.atk) + " / " + mf.fmt(curStats.int)),
      dom.kvBox("DEF / RES", mf.fmt(curStats.def) + " / " + mf.fmt(curStats.res)),
      dom.kvBox("SPD / 会心", mf.fmt(curStats.spd) + " / " + curStats.crit + "%"),
      dom.kvBox("戦力(" + diffLabel + ")", statVal("power"), nextStats.power > curStats.power ? "stat-pos" : "stat-accent"),
      dom.kvBox("種族・クラス", C.RACES[ch.race].name + "・" + C.CLASSES[ch.cls].name)
    );

    const skillBox = dom.el("div", "skill-list-top");
    skillBox.appendChild(dom.el("div", "row-meta stat-accent", "固有パッシブ【" + ch.passive.name + "】" + ch.passive.desc));
    for (let i = 0; i < ch.skills.length; i++) {
      const sCard = dom.el("div", "skill-card-top");
      const sh = dom.el("div", "skill-card-head");
      sh.append(dom.el("span", "", "S" + (i + 1) + " " + ch.skills[i].name), dom.el("span", "tnum stat-teal", "Lv" + (cs.skills[i] || 1)));
      sCard.append(sh, dom.el("div", "skill-card-desc tnum", roster.formatSkillSummary(ch.skills[i], cs.skills[i] || 1)));
      skillBox.appendChild(sCard);
    }

    wrap.append(kv, skillBox);
    topElRef.appendChild(wrap);
  }

  function renderBot(save) {
    dom.clear(botElRef);

    // 固定1段目：5サブタブ
    const tabBar = dom.el("div", "subtab-bar");
    const tabs = [
      { id: "level",  label: "Lv超越" },
      { id: "star",   label: "星・覚醒" },
      { id: "skill",  label: "スキル" },
      { id: "board",  label: "潜在熟練" },
      { id: "unlock", label: "欠片解放" }
    ];
    for (let i = 0; i < tabs.length; i++) {
      const t = tabs[i];
      tabBar.appendChild(dom.btn(t.label, "subtab-btn" + (uiState.subtab === t.id ? " is-active" : ""), function () {
        audio.playSe("tab");
        uiState.subtab = t.id;
        if (t.id !== "unlock" && (!save.chars[uiState.selectedCharId] || !save.chars[uiState.selectedCharId].owned)) {
          selectChar("c_n_01");
        }
        renderAll(true);
      }));
    }
    botElRef.appendChild(tabBar);

    const owned = roster.ALL.filter(function (c) { return save.chars[c.id] && save.chars[c.id].owned; });

    // 固定2段目：下半分50%厳格限定カスタムシートトリガー
    if (uiState.subtab !== "unlock") {
      const bar = dom.el("div", "control-bar");
      const curIdx = Math.max(0, owned.findIndex(function (c) { return c.id === uiState.selectedCharId; }));
      const curCh = owned[curIdx] || owned[0];
      const prevB = dom.btn("◀", "btn btn-compact", function () {
        audio.playSe("tap");
        const nextIdx = (curIdx - 1 + owned.length) % owned.length;
        selectChar(owned[nextIdx].id);
        renderAll(false);
      }, { ariaLabel: "前のキャラ" });

      const curLabel = "[" + curCh.rarity + "] " + curCh.name + "（Lv" + save.chars[curCh.id].lv + "）";
      const pickB = dom.pickerTrigger("", curLabel, function () {
        audio.playSe("tap");
        dom.openBottomSheet({
          title: "育成キャラを選択（所持 " + owned.length + "体）",
          layout: "list",
          C: C,
          value: uiState.selectedCharId,
          options: owned.map(function (c) {
            const st = save.chars[c.id];
            return {
              value: c.id,
              label: c.name,
              rarity: c.rarity,
              element: c.element,
              rightText: "Lv" + st.lv + " ★" + st.star
            };
          }),
          onSelect: function (val) {
            audio.playSe("confirm");
            selectChar(val);
            renderAll(false);
          }
        });
      }, { ariaLabel: "育成キャラ選択" });
      pickB.style.flex = "1 1 140px";

      const nextB = dom.btn("▶", "btn btn-compact", function () {
        audio.playSe("tap");
        const nextIdx = (curIdx + 1) % owned.length;
        selectChar(owned[nextIdx].id);
        renderAll(false);
      }, { ariaLabel: "次のキャラ" });

      bar.append(prevB, pickB, nextB);
      botElRef.appendChild(bar);
    } else {
      // 欠片解放：入手種別・レア絞り込み（下半分カスタムシート）
      const bar = dom.el("div", "control-bar");
      const srcLabels = { all: "全入手経路", ready: "解放可能のみ", shard: "欠片収集", exchange: "交換所", stage: "進行/ドロップ" };
      const sBtn = dom.pickerTrigger("", srcLabels[uiState.unlockSourceFilter] || "全入手経路", function () {
        audio.playSe("tap");
        dom.openBottomSheet({
          title: "未所持キャラの入手種別絞り込み",
          layout: "grid2",
          value: uiState.unlockSourceFilter,
          options: [
            { value: "all", label: "すべて" },
            { value: "ready", label: "今すぐ解放可能" },
            { value: "shard", label: "欠片収集" },
            { value: "exchange", label: "交換所限定" },
            { value: "stage", label: "進行・青天井" }
          ],
          onSelect: function (val) {
            audio.playSe("confirm");
            uiState.unlockSourceFilter = val;
            renderAll(true);
          }
        });
      }, { ariaLabel: "入手種別絞り込み" });
      sBtn.style.flex = "1 1 115px";

      const rBtn = dom.pickerTrigger("", uiState.unlockRarFilter === "all" ? "全レア" : uiState.unlockRarFilter, function () {
        audio.playSe("tap");
        dom.openBottomSheet({
          title: "レアリティ絞り込み",
          layout: "grid3",
          value: uiState.unlockRarFilter,
          options: [{ value: "all", label: "全レア" }].concat(C.RARITY_LIST.map(function (r) {
            return { value: r, label: r, rarity: r };
          })),
          onSelect: function (val) {
            audio.playSe("confirm");
            uiState.unlockRarFilter = val;
            renderAll(true);
          }
        });
      }, { ariaLabel: "レアリティ絞り込み" });

      bar.append(sBtn, rBtn);
      botElRef.appendChild(bar);
    }

    const scroll = dom.el("div", "scroll-area");
    const list = dom.el("div", "list-stack");
    scroll.appendChild(list);

    if (uiState.subtab === "unlock") {
      // 解放可能キャラを先頭自動ソート＋入手種別/レア絞り込み
      const locked = roster.ALL.filter(function (c) {
        if (save.chars[c.id] && save.chars[c.id].owned) return false;
        if (uiState.unlockRarFilter !== "all" && c.rarity !== uiState.unlockRarFilter) return false;
        const cs = save.chars[c.id] || schema.createEmptyCharState(false);
        const need = C.RARITIES[c.rarity].unlockShards;
        const ready = c.acquire.type === "shard" && cs.shards >= need;
        if (uiState.unlockSourceFilter === "ready" && !ready) return false;
        if (uiState.unlockSourceFilter === "shard" && c.acquire.type !== "shard") return false;
        if (uiState.unlockSourceFilter === "exchange" && c.acquire.type !== "exchange") return false;
        if (uiState.unlockSourceFilter === "stage" && (c.acquire.type === "shard" || c.acquire.type === "exchange")) return false;
        return true;
      });

      locked.sort(function (a, b) {
        const csa = save.chars[a.id] || schema.createEmptyCharState(false);
        const csb = save.chars[b.id] || schema.createEmptyCharState(false);
        const ra = a.acquire.type === "shard" && csa.shards >= C.RARITIES[a.rarity].unlockShards ? 1 : 0;
        const rb = b.acquire.type === "shard" && csb.shards >= C.RARITIES[b.rarity].unlockShards ? 1 : 0;
        if (rb !== ra) return rb - ra;
        const ratioA = a.acquire.type === "shard" ? csa.shards / Math.max(1, C.RARITIES[a.rarity].unlockShards) : -1;
        const ratioB = b.acquire.type === "shard" ? csb.shards / Math.max(1, C.RARITIES[b.rarity].unlockShards) : -1;
        if (ratioB !== ratioA) return ratioB - ratioA;
        return (C.RARITIES[a.rarity].rank || 0) - (C.RARITIES[b.rarity].rank || 0);
      });

      if (locked.length === 0) {
        list.appendChild(dom.el("div", "panel row-meta", uiState.unlockSourceFilter === "all" && uiState.unlockRarFilter === "all"
          ? "全70キャラ解放済みです"
          : "条件に一致する未所持キャラがいません"));
      }
      for (let i = 0; i < locked.length; i++) {
        const ch = locked[i];
        const cs = save.chars[ch.id] || schema.createEmptyCharState(false);
        const need = C.RARITIES[ch.rarity].unlockShards;
        const canUnlock = ch.acquire.type === "shard" && cs.shards >= need;
        const isSel = uiState.selectedCharId === ch.id;

        const card = dom.el("div", "shard-card rar-box frame-char rar-" + ch.rarity + " el-stripe el-" + ch.element + (isSel ? " is-selected" : ""));
        dom.onSafeTap(card, function () {
          audio.playSe("tap");
          uiState.selectedCharId = ch.id;
          renderAll(false);
        });

        const l1 = dom.el("div", "row-line");
        const left = dom.el("div", "row-left");
        left.append(dom.rarTag(ch.rarity), dom.elChip(C, ch.element), dom.el("span", "row-title", ch.name));
        if (canUnlock) left.appendChild(dom.el("span", "badge-new", "解放可能"));
        left.appendChild(dom.selectionPill(isSel));
        l1.append(left, dom.el("span", "row-meta", ch.acquire.label));

        card.appendChild(l1);

        if (ch.acquire.type === "shard") {
          card.appendChild(dom.meterBar(cs.shards / Math.max(1, need), canUnlock ? "meter-fill-good" : "meter-fill-teal"));
        }

        const l2 = dom.el("div", "row-line");
        if (ch.acquire.type === "shard") {
          l2.append(
            dom.el("span", "row-meta tnum", "欠片 " + mf.fmt(cs.shards) + " / " + need),
            canUnlock
              ? dom.btn("確定解放", "btn btn-compact btn-primary", function (ev) {
                  ev.stopPropagation();
                  if (!save.chars[ch.id]) save.chars[ch.id] = schema.createEmptyCharState(false);
                  save.chars[ch.id].shards -= need;
                  save.chars[ch.id].owned = true;
                  storage.saveNow();
                  audio.playSe("drop_mythic");
                  bus.emit("toast", ch.name + " を解放しました");
                  renderAll(false);
                })
              : dom.btn("入手先へ移動", "btn btn-compact", function (ev) {
                  ev.stopPropagation();
                  jumpToCharSource(ch);
                })
          );
        } else {
          l2.append(
            dom.el("span", "row-meta", C.RACES[ch.race].name + "・" + C.CLASSES[ch.cls].name),
            dom.btn("入手先へ移動", "btn btn-compact", function (ev) {
              ev.stopPropagation();
              jumpToCharSource(ch);
            })
          );
        }
        card.appendChild(l2);
        list.appendChild(card);
      }
      botElRef.appendChild(scroll);
      return;
    }

    const ch = roster.BY_ID[uiState.selectedCharId] || roster.BY_ID.c_n_01;
    const cs = save.chars[ch.id];
    if (!cs || !cs.owned) {
      botElRef.appendChild(scroll);
      return;
    }

    if (uiState.subtab === "level") {
      const maxLv = growth.getMaxLv(cs);
      const lvCost = growth.getLevelUpCost(ch, cs);
      const canLv = cs.lv < maxLv && (save.materials.expChip || 0) >= lvCost.expChip && (save.currencies.gold || 0) >= lvCost.gold;

      const lvBox = dom.el("div", "panel list-stack");
      lvBox.append(
        dom.el("div", "row-title tnum", "レベル強化（Lv" + cs.lv + " / 上限 " + maxLv + "）"),
        dom.meterBar(cs.lv / Math.max(1, maxLv), "meter-fill-teal"),
        dom.el("div", "row-meta tnum", "訓練チップ " + mf.fmt(lvCost.expChip) + "（所持 " + mf.fmt(save.materials.expChip) + "） ／ クレジット " + mf.fmt(lvCost.gold))
      );
      const lvBtns = dom.el("div", "row-line");
      lvBtns.append(
        dom.btn("Lv+1", "btn btn-compact btn-primary", function () {
          if (!canLv) return;
          save.materials.expChip -= lvCost.expChip;
          save.currencies.gold -= lvCost.gold;
          cs.lv++;
          storage.scheduleSave();
          audio.playSe("upgrade");
          renderAll(false);
        }, { disabled: !canLv }),
        dom.btn("最大+10一括", "btn btn-compact btn-good", function () {
          let ups = 0;
          for (let k = 0; k < 10 && cs.lv < maxLv; k++) {
            const c = growth.getLevelUpCost(ch, cs);
            if ((save.materials.expChip || 0) < c.expChip || (save.currencies.gold || 0) < c.gold) break;
            save.materials.expChip -= c.expChip;
            save.currencies.gold -= c.gold;
            cs.lv++;
            ups++;
          }
          if (ups > 0) {
            storage.scheduleSave();
            audio.playSe("upgrade");
            bus.emit("toast", ch.name + " Lv+" + ups);
            renderAll(false);
          } else audio.playSe("error");
        }, { disabled: !canLv }),
        dom.btn("チップ入手", "btn btn-compact", function () { jumpToMaterial("expChip"); })
      );
      lvBox.appendChild(lvBtns);
      list.appendChild(lvBox);

      if (cs.capTier < 5) {
        const cbCost = growth.getCapBreakCost(ch, cs);
        const canCb = (save.materials.limitCore || 0) >= cbCost.limitCore && (save.currencies.gold || 0) >= cbCost.gold;
        const cbBox = dom.el("div", "panel list-stack");
        cbBox.append(
          dom.el("div", "row-title tnum", "上限突破 " + cs.capTier + "/5（上限Lv+10）"),
          dom.el("div", "row-meta tnum", "上限突破核 " + mf.fmt(cbCost.limitCore) + "（所持 " + mf.fmt(save.materials.limitCore) + "） ／ クレジット " + mf.fmt(cbCost.gold))
        );
        const r = dom.el("div", "row-line");
        r.append(
          dom.btn("上限突破", "btn btn-compact btn-primary", function () {
            if (!canCb) return;
            save.materials.limitCore -= cbCost.limitCore;
            save.currencies.gold -= cbCost.gold;
            cs.capTier++;
            storage.scheduleSave();
            audio.playSe("upgrade");
            renderAll(false);
          }, { disabled: !canCb }),
          dom.btn("入手先", "btn btn-compact", function () { jumpToMaterial("limitCore"); })
        );
        cbBox.appendChild(r);
        list.appendChild(cbBox);
      } else {
        const trCost = growth.getTranscendCost(ch, cs);
        const canTr = (save.materials.transcendOrb || 0) >= trCost.transcendOrb && (save.currencies.gold || 0) >= trCost.gold;
        const trBox = dom.el("div", "panel list-stack");
        trBox.append(
          dom.el("div", "row-title tnum stat-accent", "限界超越 +" + cs.transcend + "（青天井・上限Lv+5）"),
          dom.el("div", "row-meta tnum", "限界超越珠 " + mf.fmt(trCost.transcendOrb) + "（所持 " + mf.fmt(save.materials.transcendOrb) + "） ／ クレジット " + mf.fmt(trCost.gold))
        );
        const r = dom.el("div", "row-line");
        r.append(
          dom.btn("限界超越を実行", "btn btn-compact btn-primary", function () {
            if (!canTr) return;
            save.materials.transcendOrb -= trCost.transcendOrb;
            save.currencies.gold -= trCost.gold;
            cs.transcend++;
            storage.scheduleSave();
            audio.playSe("drop_high");
            renderAll(false);
          }, { disabled: !canTr }),
          dom.btn("超越珠入手(WB)", "btn btn-compact", function () { jumpToMaterial("transcendOrb"); })
        );
        trBox.appendChild(r);
        list.appendChild(trBox);
      }
    } else if (uiState.subtab === "star") {
      const stBox = dom.el("div", "panel list-stack");
      if (cs.star >= 7) {
        stBox.appendChild(dom.el("div", "row-title stat-pos", "星ランク最大 ★7 到達済み"));
      } else {
        const sc = growth.getStarUpCost(ch, cs);
        const canSt = (cs.shards || 0) >= sc.shards && (save.materials.starCrystal || 0) >= sc.starCrystal && (save.currencies.gold || 0) >= sc.gold;
        stBox.append(
          dom.el("div", "row-title tnum", "星ランク昇格 ★" + cs.star + " → ★" + (cs.star + 1)),
          dom.meterBar(cs.star / 7, ""),
          dom.el("div", "row-meta tnum", "欠片 " + sc.shards + "（所持 " + cs.shards + "） ／ 星結晶 " + sc.starCrystal + "（所持 " + (save.materials.starCrystal || 0) + "）")
        );
        const r = dom.el("div", "row-line");
        r.append(
          dom.btn("星昇格", "btn btn-compact btn-primary", function () {
            if (!canSt) return;
            cs.shards -= sc.shards;
            save.materials.starCrystal -= sc.starCrystal;
            save.currencies.gold -= sc.gold;
            cs.star++;
            storage.scheduleSave();
            audio.playSe("drop_high");
            renderAll(false);
          }, { disabled: !canSt }),
          dom.btn("欠片入手", "btn btn-compact", function () { jumpToCharSource(ch); }),
          dom.btn("結晶入手", "btn btn-compact", function () { jumpToMaterial("starCrystal"); })
        );
        stBox.appendChild(r);
      }
      list.appendChild(stBox);

      const awBox = dom.el("div", "panel list-stack");
      if (cs.awake >= 10) {
        awBox.appendChild(dom.el("div", "row-title stat-pos", "属性覚醒 最大+10 到達済み"));
      } else {
        const ac = growth.getAwakeCost(ch, cs);
        const matName = C.MATERIAL_INFO[ac.awakeMatKey].name;
        const haveMat = save.materials[ac.awakeMatKey] || 0;
        const canAw = haveMat >= ac.awakeQty && (save.currencies.gold || 0) >= ac.gold;
        awBox.append(
          dom.el("div", "row-title tnum", "属性覚醒 +" + cs.awake + " → +" + (cs.awake + 1)),
          dom.meterBar(cs.awake / 10, "meter-fill-good"),
          dom.el("div", "row-meta tnum", matName + " " + ac.awakeQty + "（所持 " + mf.fmt(haveMat) + "） ／ クレジット " + mf.fmt(ac.gold))
        );
        const r = dom.el("div", "row-line");
        r.append(
          dom.btn("覚醒強化", "btn btn-compact btn-primary", function () {
            if (!canAw) return;
            save.materials[ac.awakeMatKey] -= ac.awakeQty;
            save.currencies.gold -= ac.gold;
            cs.awake++;
            storage.scheduleSave();
            audio.playSe("upgrade");
            renderAll(false);
          }, { disabled: !canAw }),
          dom.btn(matName + "入手", "btn btn-compact", function () { jumpToMaterial(ac.awakeMatKey); })
        );
        awBox.appendChild(r);
      }
      list.appendChild(awBox);
    } else if (uiState.subtab === "skill") {
      for (let i = 0; i < 3; i++) {
        const sLv = cs.skills[i] || 1;
        const cost = growth.getSkillUpCost(ch, sLv);
        const canUp = sLv < 10 && (save.materials.skillBook || 0) >= cost.skillBook && (save.currencies.gold || 0) >= cost.gold;
        const box = dom.el("div", "panel list-stack");
        box.append(
          dom.el("div", "row-title tnum", "S" + (i + 1) + " " + ch.skills[i].name + "（Lv" + sLv + " / 10）"),
          dom.meterBar(sLv / 10, "meter-fill-teal"),
          dom.el("div", "row-meta tnum", roster.formatSkillSummary(ch.skills[i], sLv))
        );
        const r = dom.el("div", "row-line");
        if (sLv >= 10) {
          r.appendChild(dom.el("span", "row-meta stat-pos", "最大レベル"));
        } else {
          r.append(
            dom.el("span", "row-meta tnum", "教本 " + cost.skillBook + "（所持 " + mf.fmt(save.materials.skillBook) + "）"),
            dom.btn("強化", "btn btn-compact btn-primary", function () {
              if (!canUp) return;
              save.materials.skillBook -= cost.skillBook;
              save.currencies.gold -= cost.gold;
              cs.skills[i]++;
              storage.scheduleSave();
              audio.playSe("upgrade");
              renderAll(false);
            }, { disabled: !canUp }),
            dom.btn("教本入手", "btn btn-compact", function () { jumpToMaterial("skillBook"); })
          );
        }
        box.appendChild(r);
        list.appendChild(box);
      }
    } else if (uiState.subtab === "board") {
      const openedCnt = cs.board.filter(Boolean).length;
      const raceMatKey = "board_" + ch.race;
      const bHeadBox = dom.el("div", "panel list-stack");
      const bHead = dom.el("div", "row-line");
      bHead.append(
        dom.el("span", "row-title tnum", "潜在ボード（解放 " + openedCnt + "/12）"),
        dom.btn("印入手", "btn btn-compact", function () { jumpToMaterial(raceMatKey); })
      );
      bHeadBox.append(
        bHead,
        dom.meterBar(openedCnt / 12, "meter-fill-good"),
        dom.el("div", "row-meta tnum", C.MATERIAL_INFO[raceMatKey].name + " 所持：" + mf.fmt(save.materials[raceMatKey] || 0))
      );
      const bGrid = dom.el("div", "board-grid");
      for (let i = 0; i < growth.BOARD_NODES.length; i++) {
        const n = growth.BOARD_NODES[i];
        const opened = Boolean(cs.board[i]);
        const cost = growth.getBoardNodeCost(ch, i);
        const canOpen = !opened && (save.materials[cost.matKey] || 0) >= cost.qty && (save.currencies.gold || 0) >= cost.gold;
        const nb = dom.btn("", "board-node" + (opened ? " is-open" : ""), function () {
          if (!canOpen) { if (!opened) audio.playSe("error"); return; }
          save.materials[cost.matKey] -= cost.qty;
          save.currencies.gold -= cost.gold;
          cs.board[i] = 1;
          storage.scheduleSave();
          audio.playSe("upgrade");
          renderAll(false);
        }, { disabled: opened });
        nb.append(dom.el("span", "", n.label), dom.el("span", "row-meta tnum", opened ? "解放済" : "印×" + cost.qty));
        bGrid.appendChild(nb);
      }
      bHeadBox.appendChild(bGrid);
      list.appendChild(bHeadBox);

      const mLv = save.classMastery[ch.cls] || 0;
      const mCost = growth.getMasteryUpCost(ch.cls, mLv);
      const haveM = save.materials[mCost.matKey] || 0;
      const canM = haveM >= mCost.qty && (save.currencies.gold || 0) >= mCost.gold;
      const mBox = dom.el("div", "panel list-stack");
      mBox.append(
        dom.el("div", "row-title tnum", C.CLASSES[ch.cls].name + " クラス熟練度 Lv" + mLv + "（同クラス全体 +" + (mLv * 3) + "%）"),
        dom.el("div", "row-meta tnum", C.MATERIAL_INFO[mCost.matKey].name + " " + mCost.qty + "（所持 " + mf.fmt(haveM) + "） ／ クレジット " + mf.fmt(mCost.gold))
      );
      const mr = dom.el("div", "row-line");
      mr.append(
        dom.btn("熟練度UP", "btn btn-compact btn-primary", function () {
          if (!canM) return;
          save.materials[mCost.matKey] -= mCost.qty;
          save.currencies.gold -= mCost.gold;
          save.classMastery[ch.cls] = mLv + 1;
          storage.scheduleSave();
          audio.playSe("upgrade");
          renderAll(false);
        }, { disabled: !canM }),
        dom.btn("熟練章入手", "btn btn-compact", function () { jumpToMaterial(mCost.matKey); })
      );
      mBox.appendChild(mr);
      list.appendChild(mBox);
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
    mount: function (topEl, botEl, params) {
      topElRef = topEl;
      botElRef = botEl;
      const save = storage.getState();
      const shared = nav.getSharedCharId();
      if (params && params.charId && roster.BY_ID[params.charId]) {
        selectChar(params.charId);
      } else if (shared && save.chars[shared] && save.chars[shared].owned) {
        uiState.selectedCharId = shared;
      } else if (!save.chars[uiState.selectedCharId] || !save.chars[uiState.selectedCharId].owned) {
        selectChar("c_n_01");
      }
      renderAll(true);
    },
    unmount: function () {
      topElRef = null;
      botElRef = null;
    }
  };
});
