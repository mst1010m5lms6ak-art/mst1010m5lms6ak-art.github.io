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

  const uiState = {
    subtab: "chars", // chars | enemies | equips | cores | rules
    rarFilter: "all",
    elFilter: "all",
    ownFilter: "all", // all | owned | unowned
    enemyFilter: "all", // all | seen | boss | normal
    selCharId: "c_n_01",
    selEnemyId: "e_fire_1",
    selCoreId: "core_01"
  };

  let topElRef = null;
  let botElRef = null;

  function jumpToCharSource(ch) {
    if (!ch || !ch.acquire) return;
    audio.playSe("tab");
    if (ch.acquire.type === "exchange") {
      const shopMap = { arenaMedal: "arena", raidSeal: "raid", trainMark: "training", eventToken: "event", wbCrest: "wb" };
      bus.emit("navigate", { screen: "sortie", params: { mode: "exchange", shopId: shopMap[ch.acquire.currency] || "all" } });
    } else if (ch.acquire.stageId) {
      bus.emit("navigate", { screen: "sortie", params: { stageId: ch.acquire.stageId } });
    } else {
      bus.emit("navigate", { screen: "sortie", params: { mode: "main" } });
    }
  }

  function renderTop(save) {
    dom.clear(topElRef);
    const wrap = dom.el("div", "top-preview");

    if (uiState.subtab === "chars" || uiState.subtab === "equips") {
      const ch = roster.BY_ID[uiState.selCharId] || roster.ALL[0];
      const owned = Boolean(save.chars[ch.id] && save.chars[ch.id].owned);
      const head = dom.el("div", "top-head");
      const left = dom.el("div", "row-left");
      left.append(dom.rarTag(ch.rarity), dom.elChip(C, ch.element), dom.el("span", "top-title", ch.name));
      head.append(left, dom.el("span", "top-sub " + (owned ? "stat-pos" : ""), owned ? "所持済み" : "未所持・" + ch.acquire.label));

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
      wrap.append(head, meta, eqLine, skills);

    } else if (uiState.subtab === "enemies") {
      const en = enemiesData.BY_ID[uiState.selEnemyId] || enemiesData.ALL[0];
      const seen = Boolean(save.progress.seenEnemies[en.id]);
      const seenCount = Object.keys(save.progress.seenEnemies).length;
      const head = dom.el("div", "top-head");
      head.append(
        dom.el("div", "top-title", seen ? en.name : "未観測ターゲット (???)"),
        seen ? dom.elChip(C, en.element) : dom.el("span", "top-sub tnum", "遭遇 " + seenCount + "/" + enemiesData.ALL.length)
      );
      if (!seen) {
        const progBox = dom.el("div", "settings-meter-box");
        const pLine = dom.el("div", "row-line");
        pLine.append(
          dom.el("span", "kv-label", "敵・ボス遭遇率"),
          dom.el("span", "row-meta tnum", seenCount + " / " + enemiesData.ALL.length + "種")
        );
        progBox.append(pLine, dom.meterBar(seenCount / Math.max(1, enemiesData.ALL.length), "meter-fill-info"));

        const hint = dom.el("div", "panel row-meta", "この敵・ボスとはまだ戦闘していません。メイン・イベント・レイド・鍛錬場・ワールドボスへ出撃して遭遇すると、スキル倍率・弱点属性・BREAK上限値が開示されます。");
        const hint2 = dom.el("div", "panel-tight row-meta stat-accent", "種別ヒント：" + (en.isBoss ? "強敵ボス（3スキル・高BREAK上限）" : "通常ユニット（2スキル）"));
        wrap.append(head, progBox, hint, hint2);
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
        wrap.append(head, kv, sList);
      }

    } else if (uiState.subtab === "cores") {
      const cd = coresData.BY_ID[uiState.selCoreId] || coresData.ALL[0];
      const head = dom.el("div", "top-head");
      head.append(dom.el("div", "top-title", cd.name), dom.el("span", "top-sub", "専用装備コア(着脱無料)"));
      const desc = dom.el("div", "panel row-meta", cd.desc);

      const vN1 = coresData.getCoreEffectiveValue({ coreId: cd.id, rarity: "N", lv: 1 });
      const vSsr10 = coresData.getCoreEffectiveValue({ coreId: cd.id, rarity: "SSR", lv: 10 });
      const vMr20 = coresData.getCoreEffectiveValue({ coreId: cd.id, rarity: "MR", lv: 20 });
      const kv = dom.el("div", "top-kv-grid");
      kv.append(
        dom.kvBox("N Lv1", vN1 + cd.unit),
        dom.kvBox("SSR Lv10", vSsr10 + cd.unit, "stat-accent"),
        dom.kvBox("MR Lv20", vMr20 + cd.unit, "stat-pos")
      );
      const scale = dom.el("div", "panel-tight row-meta", "レアリティ(N〜MR)とコア結晶粉による強化(Lv1〜20)で効果量が大きく伸長します。");
      wrap.append(head, desc, kv, scale);

    } else {
      const head = dom.el("div", "top-head");
      head.append(dom.el("div", "top-title", "戦闘規約・属性相性・状態異常9種"), dom.el("span", "top-sub", "基本ルール辞典"));
      const elBox = dom.el("div", "panel-tight row-meta", "属性相性：炎→風→水→炎（有利1.35倍 / 不利0.75倍）／ 光⇔闇（相互1.35倍）／ 無（等倍安定）");
      const brkBox = dom.el("div", "panel-tight row-meta", "BREAK：敵・ボスのゲージを0にすると行動遅延＋1T行動不能＋被ダメージ1.5倍＋ボス大技中断（闘技場はBREAKなし）");
      const calcBox = dom.el("div", "panel-tight row-meta", "計算区分：物理はATK対DEF、魔法はINT対RES。同種バフ・デバフは高い倍率で上書き＆ターン更新。");
      const loopBox = dom.el("div", "panel-tight row-meta stat-accent", "状態異常9種（下の一覧で各効果と戦闘プレート略称を確認可能）");
      wrap.append(head, elBox, brkBox, calcBox, loopBox);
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

    // 固定2段目：コンパクト絞り込みバー（ページ分割なし・全件連続スクロール）
    if (uiState.subtab === "chars" || uiState.subtab === "equips") {
      const bar = dom.el("div", "control-bar");
      const rarOpts = [{ value: "all", label: "全レア" }].concat(C.RARITY_LIST.map(function (r) {
        return { value: r, label: r };
      }));
      const elOpts = [{ value: "all", label: "全属性" }].concat(C.ELEMENT_LIST.map(function (e) {
        return { value: e, label: C.ELEMENTS[e].name };
      }));
      const ownOpts = [
        { value: "all", label: "所持・未所持" },
        { value: "owned", label: "所持のみ" },
        { value: "unowned", label: "未所持のみ" }
      ];
      const s1 = dom.selectBox(rarOpts, uiState.rarFilter, function (v) { audio.playSe("tap"); uiState.rarFilter = v; renderAll(true); }, "レア絞り込み");
      const s2 = dom.selectBox(elOpts, uiState.elFilter, function (v) { audio.playSe("tap"); uiState.elFilter = v; renderAll(true); }, "属性絞り込み");
      const s3 = dom.selectBox(ownOpts, uiState.ownFilter, function (v) { audio.playSe("tap"); uiState.ownFilter = v; renderAll(true); }, "所持絞り込み");
      s1.style.flex = "1 1 70px";
      s2.style.flex = "1 1 70px";
      s3.style.flex = "1 1 92px";
      bar.append(s1, s2, s3);
      botElRef.appendChild(bar);
    } else if (uiState.subtab === "enemies") {
      const bar = dom.el("div", "control-bar");
      const seenCount = Object.keys(save.progress.seenEnemies).length;
      const eOpts = [
        { value: "all", label: "全ターゲット(" + enemiesData.ALL.length + ")" },
        { value: "seen", label: "遭遇済みのみ(" + seenCount + ")" },
        { value: "boss", label: "ボスのみ" },
        { value: "normal", label: "通常敵のみ" }
      ];
      const s = dom.selectBox(eOpts, uiState.enemyFilter, function (v) { audio.playSe("tap"); uiState.enemyFilter = v; renderAll(true); }, "敵絞り込み");
      s.style.flex = "1 1 160px";
      bar.appendChild(s);
      botElRef.appendChild(bar);
    }

    const scroll = dom.el("div", "scroll-area");
    const stack = dom.el("div", "list-stack");
    scroll.appendChild(stack);

    if (uiState.subtab === "chars" || uiState.subtab === "equips") {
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
        const row = dom.el("div", "item-row el-stripe el-" + ch.element + (uiState.selCharId === ch.id ? " is-selected" : ""));
        if (!owned) row.style.opacity = "0.82";
        dom.onSafeTap(row, function () {
          audio.playSe("tap");
          uiState.selCharId = ch.id;
          renderAll(false);
        });
        const l1 = dom.el("div", "row-line");
        const left = dom.el("div", "row-left");
        left.append(dom.rarTag(ch.rarity), dom.elChip(C, ch.element), dom.el("span", "row-title", ch.name));
        l1.append(left, dom.el("span", "row-meta " + (owned ? "stat-pos" : ""), owned ? "所持済" : ch.acquire.label));

        const l2 = dom.el("div", "row-line");
        if (uiState.subtab === "equips") {
          l2.appendChild(dom.el("span", "row-meta", ch.equipNames.weapon + " ／ " + ch.equipNames.armor + " ／ " + ch.equipNames.acc));
        } else {
          l2.append(
            dom.el("span", "row-meta", C.RACES[ch.race].name + "・" + C.CLASSES[ch.cls].name),
            dom.btn("入手先へ", "btn btn-compact", function (ev) {
              ev.stopPropagation();
              jumpToCharSource(ch);
            })
          );
        }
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
        const row = dom.btn("", "item-row" + (seen ? " el-stripe el-" + en.element : "") + (uiState.selEnemyId === en.id ? " is-selected" : ""), function () {
          audio.playSe("tap");
          uiState.selEnemyId = en.id;
          renderAll(false);
        });
        const l1 = dom.el("div", "row-line");
        const left = dom.el("div", "row-left");
        if (seen) left.appendChild(dom.elChip(C, en.element));
        left.appendChild(dom.el("span", "row-title", seen ? en.name : "未観測 (???)"));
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
        const row = dom.btn("", "item-row" + (uiState.selCoreId === cd.id ? " is-selected" : ""), function () {
          audio.playSe("tap");
          uiState.selCoreId = cd.id;
          renderAll(false);
        });
        const l1 = dom.el("div", "row-line");
        l1.append(
          dom.el("span", "row-title", cd.name),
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
