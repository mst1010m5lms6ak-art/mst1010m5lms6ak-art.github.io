(function (G) {
  'use strict';

  const D = G.Dom;
  let confirmReset = false;

  function render(body) {
    const st = G.State.get();
    const sets = st.settings;

    G.Renderer.setMode('camp');
    G.TopStage.renderCampHud();

    // BGM Volume (0% = True Silence!)
    const bgmRow = D.el('div', 'setting-row');
    const bgmHead = D.el('div', 'row-between');
    const bgmLabel = D.el('span', '', 'BGM音量：' + sets.bgmVol + '%' + (sets.bgmVol === 0 ? '（無音）' : ''));
    bgmHead.appendChild(bgmLabel);
    bgmHead.appendChild(D.icon(sets.bgmVol > 0 ? 'ico_sound_on' : 'ico_sound_off', 'px-icon-sm'));
    bgmRow.appendChild(bgmHead);

    const bgmSlider = D.el('input', 'range-slider');
    bgmSlider.type = 'range';
    bgmSlider.min = '0';
    bgmSlider.max = '100';
    bgmSlider.step = '5';
    bgmSlider.value = String(sets.bgmVol);
    bgmSlider.addEventListener('input', function () {
      sets.bgmVol = Number(bgmSlider.value);
      bgmLabel.textContent = 'BGM音量：' + sets.bgmVol + '%' + (sets.bgmVol === 0 ? '（無音）' : '');
      G.Audio.setVolumes(sets.bgmVol, sets.seVol);
      G.State.scheduleSave();
    });
    bgmRow.appendChild(bgmSlider);
    body.appendChild(bgmRow);

    // SE Volume (0% = True Silence!)
    const seRow = D.el('div', 'setting-row');
    const seHead = D.el('div', 'row-between');
    const seLabel = D.el('span', '', '効果音音量：' + sets.seVol + '%' + (sets.seVol === 0 ? '（無音）' : ''));
    seHead.appendChild(seLabel);
    seHead.appendChild(D.icon(sets.seVol > 0 ? 'ico_sound_on' : 'ico_sound_off', 'px-icon-sm'));
    seRow.appendChild(seHead);

    const seSlider = D.el('input', 'range-slider');
    seSlider.type = 'range';
    seSlider.min = '0';
    seSlider.max = '100';
    seSlider.step = '5';
    seSlider.value = String(sets.seVol);
    seSlider.addEventListener('input', function () {
      sets.seVol = Number(seSlider.value);
      seLabel.textContent = '効果音音量：' + sets.seVol + '%' + (sets.seVol === 0 ? '（無音）' : '');
      G.Audio.setVolumes(sets.bgmVol, sets.seVol);
      G.State.scheduleSave();
    });
    seSlider.addEventListener('change', function () {
      if (sets.seVol > 0) G.Audio.playSe('confirm');
    });
    seRow.appendChild(seSlider);
    body.appendChild(seRow);

    // Battle Speed & VFX Toggle (NO UI theme lock!)
    const prefBox = D.el('div', 'setting-row');
    const spRow = D.el('div', 'row-between');
    spRow.appendChild(D.el('span', '', '戦闘速度'));
    const spBtns = D.el('div', 'row-inline');
    [1, 2, 3].forEach(function (v) {
      spBtns.appendChild(D.btn('×' + v, 'is-sm' + (sets.battleSpeed === v ? ' is-active' : ''), function () {
        sets.battleSpeed = v;
        G.State.scheduleSave();
        G.UI.renderCurrent();
      }));
    });
    spRow.appendChild(spBtns);
    prefBox.appendChild(spRow);

    const vfxRow = D.el('div', 'row-between');
    vfxRow.appendChild(D.el('span', '', '戦闘エフェクト表示'));
    vfxRow.appendChild(D.btn(sets.vfxOn ? 'ON' : 'OFF', 'is-sm' + (sets.vfxOn ? ' is-active' : ''), function () {
      sets.vfxOn = !sets.vfxOn;
      G.State.scheduleSave();
      G.UI.renderCurrent();
    }));
    prefBox.appendChild(vfxRow);
    body.appendChild(prefBox);

    // Save / Export / Import / Reset (Signed Integrity Protection!)
    const saveBox = D.el('div', 'setting-row');
    saveBox.appendChild(D.el('div', 'rpg-title', '冒険データの管理'));
    saveBox.appendChild(D.el('div', 'rpg-sub', '進行記録の保存・書き出し・復元ができます。'));

    const codeArea = D.el('textarea', 'text-area-box');
    codeArea.rows = 3;
    codeArea.placeholder = '書き出し結果の表示、または復元用データの貼り付け欄';
    saveBox.appendChild(codeArea);

    const actRow = D.el('div', 'row-inline');
    actRow.appendChild(D.btn('保存', 'is-sm is-primary', function () {
      G.State.saveNow().then(function () {
        G.Audio.playSe('confirm');
        D.toast('進行データを保存しました');
      });
    }));

    actRow.appendChild(D.btn('書き出し', 'is-sm', function () {
      const signed = G.Storage.exportCode(G.State.get());
      codeArea.value = signed;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(signed).then(function () {
          D.toast('署名付きデータを書き出しました（コピー済）');
        }).catch(function () {
          D.toast('署名付きデータを書き出しました');
        });
      } else {
        D.toast('署名付きデータを書き出しました');
      }
    }));

    actRow.appendChild(D.btn('復元', 'is-sm', function () {
      const raw = codeArea.value.trim();
      if (!raw) { D.toast('復元用データを貼り付けてください'); return; }
      const check = G.Storage.importCode(raw);
      if (!check.ok) {
        G.Audio.playSe('cancel');
        D.toast('データの破損または改ざんを検知したため拒否しました');
        return;
      }
      G.State.importPayload(check.payload).then(function () {
        G.Audio.playSe('confirm');
        D.toast('冒険データを復元しました');
        G.UI.go('home');
      });
    }));

    actRow.appendChild(D.btn(confirmReset ? '本当に初期化する' : 'データ初期化', 'is-sm is-danger', function () {
      if (!confirmReset) {
        confirmReset = true;
        D.toast('もう一度押すと全データが初期化されます');
        G.UI.renderCurrent();
        return;
      }
      confirmReset = false;
      G.State.resetAll().then(function () {
        G.Audio.playSe('cancel');
        D.toast('冒険データを初期化しました');
        G.UI.go('home');
      });
    }));
    saveBox.appendChild(actRow);
    body.appendChild(saveBox);
  }

  G.ScreenSettings = { render };
})(window.G = window.G || {});
