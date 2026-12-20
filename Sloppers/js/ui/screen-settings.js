window.Sloppers.define("ui/screen-settings", function (get) {
  "use strict";

  const dom = get("ui/dom-helpers");
  const mf = get("core/math-format");
  const storage = get("core/storage");
  const schema = get("core/save-schema");
  const audio = get("core/audio-engine");
  const bus = get("core/event-bus");
  const modal = get("ui/modal-confirm");
  const enemiesData = get("data/enemies");
  const mainStages = get("data/stages-main").STAGES;

  const uiState = {
    ioText: ""
  };

  let topElRef = null;
  let botElRef = null;

  function makeMeterTile(label, valueText, ratio, fillCls) {
    const box = dom.el("div", "settings-meter-box");
    const head = dom.el("div", "row-line");
    head.append(
      dom.el("span", "kv-label", label),
      dom.el("span", "kv-val tnum", valueText)
    );
    box.append(head, dom.meterBar(ratio, fillCls));
    return box;
  }

  function renderTop(save) {
    dom.clear(topElRef);
    const wrap = dom.el("div", "top-preview");
    const status = storage.getStatus();
    const ownedCount = Object.keys(save.chars).filter(function (k) { return save.chars[k].owned; }).length;
    const seenCount = Object.keys(save.progress.seenEnemies).length;
    const totalEnemies = enemiesData.ALL.length;
    const eqKindSet = Object.create(null);
    for (let i = 0; i < save.equips.length; i++) eqKindSet[save.equips[i].charId + "_" + save.equips[i].slot] = true;
    const eqKindCnt = Object.keys(eqKindSet).length;
    const mainClr = mainStages.filter(function (stage) { return save.progress.mainCleared[stage.id]; }).length;
    const saved = status.integrityOk && !status.writeFailed;

    wrap.appendChild(dom.taperHead([
      "設定・進行状況",
      dom.el("span", "top-sub " + (saved ? "stat-pos" : "stat-warn"), !status.integrityOk ? "元データ保護中" : status.writeFailed ? "保存失敗" : "整合性：正常")
    ]));

    const meters = dom.el("div", "top-kv-grid top-kv-grid-2");
    meters.append(
      makeMeterTile("加入キャラ", ownedCount + " / 70", ownedCount / 70, "meter-fill-good"),
      makeMeterTile("敵・ボス図鑑", seenCount + " / " + totalEnemies, seenCount / Math.max(1, totalEnemies), "meter-fill-teal"),
      makeMeterTile("専用装備図鑑", eqKindCnt + " / 210", eqKindCnt / 210, ""),
      makeMeterTile("メイン進行", mainClr + " / " + mainStages.length, mainClr / mainStages.length, "meter-fill-info"),
      makeMeterTile("装備保管枠", mf.fmt(save.equips.length) + " / " + mf.fmt(schema.MAX_EQUIPS), save.equips.length / schema.MAX_EQUIPS, save.equips.length > 1300 ? "meter-fill-warn" : ""),
      makeMeterTile("コア保管枠", mf.fmt(save.cores.length) + " / " + mf.fmt(schema.MAX_CORES), save.cores.length / schema.MAX_CORES, save.cores.length > 850 ? "meter-fill-warn" : "")
    );

    const set = save.settings;
    const kv = dom.el("div", "top-kv-grid");
    kv.append(
      dom.kvBox("BGM出力", set.bgmMute ? "ミュート" : Math.round(set.bgmVol * 100) + "%", set.bgmMute ? "stat-neg" : "stat-accent"),
      dom.kvBox("SE出力", set.seMute ? "ミュート" : Math.round(set.seVol * 100) + "%", set.seMute ? "stat-neg" : "stat-accent"),
      dom.kvBox("表示構成", (set.dmgSize === "large" ? "数値大" : "標準") + "・速報" + set.feedLines + "行")
    );

    const grow = dom.el("div", "top-grow");
    grow.appendChild(dom.el("div", "panel-tight row-meta", "音声は端末のマナーモード設定に準拠します。セーブデータは署名検証付きで自動保護され、文字列・JSON出力でバックアップ可能です。"));

    wrap.append(meters, kv, grow);
    topElRef.appendChild(wrap);
  }

  function renderBot(save) {
    dom.clear(botElRef);
    const scroll = dom.el("div", "scroll-area");
    const stack = dom.el("div", "list-stack");
    scroll.appendChild(stack);
    const set = save.settings;

    // BGM音量
    const bgmBox = dom.el("div", "panel list-stack");
    const bgmHead = dom.el("div", "row-line");
    const bgmLabel = dom.el("span", "row-title tnum", "BGM音量：" + Math.round(set.bgmVol * 100) + "%");
    bgmHead.append(
      bgmLabel,
      dom.btn(set.bgmMute ? "ミュート解除" : "ミュート", "btn btn-compact btn-fixed-lock " + (set.bgmMute ? "btn-danger" : ""), function () {
        set.bgmMute = !set.bgmMute;
        audio.applySettings(set);
        storage.scheduleSave();
        renderAll(false);
      })
    );
    const bgmSlider = dom.el("input", "range-input");
    bgmSlider.type = "range";
    bgmSlider.min = "0";
    bgmSlider.max = "100";
    bgmSlider.value = String(Math.round(set.bgmVol * 100));
    bgmSlider.setAttribute("aria-label", "BGM音量");
    bgmSlider.addEventListener("input", function () {
      set.bgmVol = Number(bgmSlider.value) / 100;
      audio.applySettings(set);
      storage.scheduleSave();
      renderTop(save);
      bgmLabel.textContent = "BGM音量：" + Math.round(set.bgmVol * 100) + "%";
    });
    bgmBox.append(bgmHead, bgmSlider);

    // SE音量
    const seBox = dom.el("div", "panel list-stack");
    const seHead = dom.el("div", "row-line");
    const seLabel = dom.el("span", "row-title tnum", "SE音量：" + Math.round(set.seVol * 100) + "%");
    seHead.append(
      seLabel,
      dom.btn(set.seMute ? "ミュート解除" : "ミュート", "btn btn-compact btn-fixed-lock " + (set.seMute ? "btn-danger" : ""), function () {
        set.seMute = !set.seMute;
        audio.applySettings(set);
        storage.scheduleSave();
        renderAll(false);
      })
    );
    const seSlider = dom.el("input", "range-input");
    seSlider.type = "range";
    seSlider.min = "0";
    seSlider.max = "100";
    seSlider.value = String(Math.round(set.seVol * 100));
    seSlider.setAttribute("aria-label", "SE音量");
    seSlider.addEventListener("input", function () {
      set.seVol = Number(seSlider.value) / 100;
      audio.applySettings(set);
      storage.scheduleSave();
      renderTop(save);
      seLabel.textContent = "SE音量：" + Math.round(set.seVol * 100) + "%";
    });
    seSlider.addEventListener("change", function () {
      audio.playSe("confirm");
    });
    seBox.append(seHead, seSlider);

    // 表示設定（数値サイズ・ドロップ速報行数）
    const dispBox = dom.el("div", "panel list-stack");
    const dRow1 = dom.el("div", "row-line");
    const dBtns1 = dom.el("div", "row-left");
    dBtns1.append(
      dom.btn("標準", "btn btn-compact " + (set.dmgSize === "normal" ? "btn-primary" : ""), function () {
        set.dmgSize = "normal"; storage.scheduleSave(); audio.playSe("tap"); renderAll(false);
      }),
      dom.btn("大きめ", "btn btn-compact " + (set.dmgSize === "large" ? "btn-primary" : ""), function () {
        set.dmgSize = "large"; storage.scheduleSave(); audio.playSe("tap"); renderAll(false);
      })
    );
    dRow1.append(dom.el("span", "row-title", "戦闘数値サイズ"), dBtns1);

    const dRow2 = dom.el("div", "row-line");
    const dBtns2 = dom.el("div", "row-left");
    dBtns2.append(
      dom.btn("4行", "btn btn-compact " + (set.feedLines === 4 ? "btn-primary" : ""), function () {
        set.feedLines = 4; storage.scheduleSave(); audio.playSe("tap"); renderAll(false);
      }),
      dom.btn("8行", "btn btn-compact " + (set.feedLines === 8 ? "btn-primary" : ""), function () {
        set.feedLines = 8; storage.scheduleSave(); audio.playSe("tap"); renderAll(false);
      })
    );
    dRow2.append(dom.el("span", "row-title", "自動周回ドロップ速報行数"), dBtns2);
    dispBox.append(dRow1, dRow2);

    // セーブ書き出し・読み込み（署名整合性検証付き・この入力欄のみ選択/ペースト許可）
    const saveBox = dom.el("div", "panel list-stack");
    saveBox.appendChild(dom.el("div", "row-title", "セーブデータ管理（署名整合性検証付き）"));
    if (!storage.getStatus().integrityOk) {
      saveBox.appendChild(dom.el("div", "panel-tight stat-warn", "元データを読み込めなかったため保存を停止しています。バックアップの読込または初期化で保存を再開します。どちらも元データを上書きします。"));
    }
    const ioArea = dom.el("textarea", "save-textarea allow-select");
    ioArea.placeholder = "書き出したセーブ文字列の表示／読み込みたいセーブ文字列の貼り付け";
    ioArea.spellcheck = false;
    ioArea.autocomplete = "off";
    ioArea.value = uiState.ioText;
    ioArea.setAttribute("aria-label", "セーブ文字列入出力欄");
    ioArea.addEventListener("input", function () {
      uiState.ioText = ioArea.value;
    });

    const btnGrid = dom.el("div", "row-line");
    btnGrid.append(
      dom.btn("手動保存", "btn btn-compact btn-good", function () {
        if (!storage.saveNow()) {
          audio.playSe("error");
          renderTop(save);
          return;
        }
        audio.playSe("confirm");
        bus.emit("toast", "現在の進行状況を保存しました");
        renderTop(save);
      }),
      dom.btn("文字列を書き出し", "btn btn-compact", function () {
        const str = storage.exportString();
        uiState.ioText = str;
        ioArea.value = str;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(str).then(function () {
            bus.emit("toast", "セーブ文字列をコピーしました");
          }).catch(function () {
            bus.emit("toast", "入力欄にセーブ文字列を書き出しました");
          });
        } else {
          bus.emit("toast", "入力欄にセーブ文字列を書き出しました");
        }
        audio.playSe("confirm");
      }),
      dom.btn("JSONファイル保存", "btn btn-compact", function () {
        const blob = new Blob([storage.exportString()], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "sloppers_save.json";
        a.click();
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
        audio.playSe("confirm");
        bus.emit("toast", "セーブファイルを書き出しました");
      })
    );

    const btnGrid2 = dom.el("div", "row-line");
    btnGrid2.appendChild(
      dom.btn("貼り付けデータを読込", "btn btn-compact btn-primary", function () {
        const text = ioArea.value.trim();
        if (!text) {
          audio.playSe("error");
          bus.emit("toast", "読み込むセーブ文字列を入力欄へ貼り付けてください");
          return;
        }
        modal.open({
          title: "セーブデータ読み込み確認",
          body: "現在の進行状況は上書きされます。署名・スキーマ検証を実行して読み込みますか？",
          okLabel: "読み込む",
          onConfirm: function () {
            const res = storage.importString(text);
            if (!res.ok) {
              audio.playSe("error");
              bus.emit("toast", "読込拒否：" + res.error);
              return;
            }
            audio.applySettings(storage.getState().settings);
            bus.emit("toast", "セーブデータを正常に読み込みました");
            renderAll(false);
          }
        });
      })
    );
    saveBox.append(ioArea, btnGrid, btnGrid2);

    // 誤タップ防止のため初期化操作を危険エリアへ明確分離
    const dangerBox = dom.el("div", "panel-danger list-stack");
    const dLine = dom.el("div", "row-line");
    dLine.append(
      dom.el("span", "row-title stat-neg", "危険操作：セーブデータ初期化"),
      dom.btn("データ初期化", "btn btn-compact btn-danger", function () {
        modal.open({
          title: "データ初期化（1段階目確認）",
          body: "すべての所持キャラ・育成・装備・進行状況が初期状態に戻ります。本当に初期化しますか？",
          okLabel: "次へ進む",
          danger: true,
          onConfirm: function () {
            modal.open({
              title: "データ初期化（最終確認）",
              body: "この操作は元に戻せません。完全に初期化を実行しますか？",
              okLabel: "完全に初期化",
              danger: true,
              onConfirm: function () {
                if (!storage.resetAll()) {
                  audio.playSe("error");
                  renderTop(save);
                  return;
                }
                uiState.ioText = "";
                audio.applySettings(storage.getState().settings);
                bus.emit("toast", "データを初期化しました");
                renderAll(true);
              }
            });
          }
        });
      })
    );
    dangerBox.append(dLine, dom.el("div", "row-meta", "二段階の確認モーダルを経て全データを初期状態へ戻します。"));

    stack.append(bgmBox, seBox, dispBox, saveBox, dangerBox);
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
