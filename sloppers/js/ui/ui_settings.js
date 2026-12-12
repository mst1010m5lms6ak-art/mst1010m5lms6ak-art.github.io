'use strict';

window.GAME = window.GAME || {};

(function (G) {
  // ZERO meta-words in visible UI labels/descriptions!
  function render(wrap, rerender) {
    const st = G.State.get();
    const list = G.DOM.el('div', 'stage-list');

    // BGM Volume (0..100%)
    const bgmPct = Math.round((st.settings.bgmVol || 0) * 100);
    const bgmRow = G.DOM.el('div', 'setting-row');
    const bgmHead = G.DOM.el('div', 'setting-head');
    bgmHead.appendChild(G.DOM.el('span', '', '音楽音量（BGM）'));
    const bgmVal = G.DOM.el('span', 'stat-v', bgmPct + '%');
    bgmHead.appendChild(bgmVal);
    bgmRow.appendChild(bgmHead);
    const bgmRange = G.DOM.el('input', 'px-range', null, { type: 'range', min: '0', max: '100', value: String(bgmPct), 'aria-label': '音楽音量' });
    bgmRange.addEventListener('input', () => {
      const v = (parseInt(bgmRange.value, 10) || 0) / 100;
      st.settings.bgmVol = v;
      bgmVal.textContent = Math.round(v * 100) + '%';
      G.Audio.setVolumes(st.settings.bgmVol, st.settings.seVol);
      G.State.scheduleSave();
    });
    bgmRow.appendChild(bgmRange);
    list.appendChild(bgmRow);

    // SE Volume (0..100%)
    const sePct = Math.round((st.settings.seVol || 0) * 100);
    const seRow = G.DOM.el('div', 'setting-row');
    const seHead = G.DOM.el('div', 'setting-head');
    seHead.appendChild(G.DOM.el('span', '', '効果音音量（SE）'));
    const seVal = G.DOM.el('span', 'stat-v', sePct + '%');
    seHead.appendChild(seVal);
    seRow.appendChild(seHead);
    const seRange = G.DOM.el('input', 'px-range', null, { type: 'range', min: '0', max: '100', value: String(sePct), 'aria-label': '効果音音量' });
    seRange.addEventListener('input', () => {
      const v = (parseInt(seRange.value, 10) || 0) / 100;
      st.settings.seVol = v;
      seVal.textContent = Math.round(v * 100) + '%';
      G.Audio.setVolumes(st.settings.bgmVol, st.settings.seVol);
      G.State.scheduleSave();
    });
    seRange.addEventListener('change', () => {
      if (st.settings.seVol > 0) G.Audio.playSe('confirm');
    });
    seRow.appendChild(seRange);
    list.appendChild(seRow);

    // Default Battle Speed
    const spRow = G.DOM.el('div', 'setting-row');
    spRow.appendChild(G.DOM.el('div', 'setting-head', '戦闘の進行速度'));
    const spBtns = G.DOM.el('div', 'subtabs');
    [1, 2, 3].forEach((sp) => {
      const b = G.DOM.el('button', 'px-btn px-btn-sm' + (st.settings.battleSpeed === sp ? ' is-primary' : ''), sp + '倍速');
      b.addEventListener('click', () => {
        G.Audio.playSe('tap');
        st.settings.battleSpeed = sp;
        G.State.scheduleSave();
        rerender();
      });
      spBtns.appendChild(b);
    });
    spRow.appendChild(spBtns);
    list.appendChild(spRow);

    // Data Save / Export / Import / Reset (Standard allowed labels: 保存 / 復元 / 削除)
    const dataRow = G.DOM.el('div', 'setting-row');
    dataRow.appendChild(G.DOM.el('div', 'setting-head', '記録の管理'));
    const actGrid = G.DOM.el('div', 'subtabs');

    const saveBtn = G.DOM.el('button', 'px-btn px-btn-sm is-primary', '保存');
    saveBtn.addEventListener('click', async () => {
      G.Audio.playSe('confirm');
      await G.CryptoSave.save(st);
      G.DOM.showToast('記録を保存しました');
    });

    const expBtn = G.DOM.el('button', 'px-btn px-btn-sm', '書出');
    expBtn.addEventListener('click', () => {
      G.Audio.playSe('tap');
      const code = G.CryptoSave.exportCode(st);
      G.DOM.showModal((box, close) => {
        box.appendChild(G.DOM.el('div', 'header-title', '記録の書出コード'));
        const ta = G.DOM.el('textarea', 'text-area-box', code, { readonly: 'readonly' });
        box.appendChild(ta);
        const row = G.DOM.el('div', 'subtabs');
        const cp = G.DOM.el('button', 'px-btn px-btn-sm is-primary', 'コピー');
        cp.addEventListener('click', () => {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(code).then(() => G.DOM.showToast('コピーしました')).catch(() => G.DOM.showToast('欄内を選択してコピーしてください'));
          } else {
            ta.select();
            G.DOM.showToast('欄内を選択してコピーしてください');
          }
        });
        const cl = G.DOM.el('button', 'px-btn px-btn-sm', '閉じる');
        cl.addEventListener('click', close);
        row.appendChild(cp);
        row.appendChild(cl);
        box.appendChild(row);
      });
    });

    const impBtn = G.DOM.el('button', 'px-btn px-btn-sm', '復元');
    impBtn.addEventListener('click', () => {
      G.Audio.playSe('tap');
      G.DOM.showModal((box, close) => {
        box.appendChild(G.DOM.el('div', 'header-title', '記録の復元'));
        const ta = G.DOM.el('textarea', 'text-area-box', '', { placeholder: '書出コードを貼り付け' });
        box.appendChild(ta);
        const row = G.DOM.el('div', 'subtabs');
        const ok = G.DOM.el('button', 'px-btn px-btn-sm is-primary', '復元実行');
        ok.addEventListener('click', async () => {
          const parsed = G.CryptoSave.importCode(ta.value);
          if (!parsed) {
            G.Audio.playSe('cancel');
            G.DOM.showToast('コードが正しくないか破損しています');
            return;
          }
          await G.State.replaceState(parsed);
          G.Audio.playSe('confirm');
          G.DOM.showToast('記録を復元しました');
          close();
          G.Main.navigate('home');
        });
        const cl = G.DOM.el('button', 'px-btn px-btn-sm', '戻る');
        cl.addEventListener('click', close);
        row.appendChild(ok);
        row.appendChild(cl);
        box.appendChild(row);
      });
    });

    const delBtn = G.DOM.el('button', 'px-btn px-btn-sm is-danger', '削除');
    delBtn.addEventListener('click', () => {
      G.Audio.playSe('cancel');
      G.DOM.showModal((box, close) => {
        box.appendChild(G.DOM.el('div', 'header-title', '記録の削除確認'));
        box.appendChild(G.DOM.el('div', 'stage-meta', '現在の旅団・装備・進行記録をすべて初期化します。元には戻せません。'));
        const row = G.DOM.el('div', 'subtabs');
        const yes = G.DOM.el('button', 'px-btn px-btn-sm is-danger', '初期化する');
        yes.addEventListener('click', async () => {
          await G.State.resetState();
          G.DOM.showToast('記録を初期化しました');
          close();
          G.Main.navigate('home');
        });
        const no = G.DOM.el('button', 'px-btn px-btn-sm', 'やめる');
        no.addEventListener('click', close);
        row.appendChild(yes);
        row.appendChild(no);
        box.appendChild(row);
      });
    });

    actGrid.appendChild(saveBtn);
    actGrid.appendChild(expBtn);
    actGrid.appendChild(impBtn);
    actGrid.appendChild(delBtn);
    dataRow.appendChild(actGrid);
    list.appendChild(dataRow);

    // Quick Operation Guide (zero meta-words!)
    const guide = G.DOM.el('div', 'setting-row');
    guide.appendChild(G.DOM.el('div', 'setting-head', '操作の手引き'));
    guide.appendChild(G.DOM.el('div', 'stage-meta', '・左右スワイプ：出撃先やキャラ項目・図鑑と設定を素早く切替。'));
    guide.appendChild(G.DOM.el('div', 'stage-meta', '・装備を長押し：保護のON/OFFを即座に切替。'));
    guide.appendChild(G.DOM.el('div', 'stage-meta', '・詳細表示：対象をもう一度タップすると詳細表示を解除。'));
    guide.appendChild(G.DOM.el('div', 'stage-meta', '・自動周回と自動売却：出撃準備からいつでも設定可能。'));
    list.appendChild(guide);

    wrap.appendChild(list);
  }

  G.UISettings = {
    render
  };
})(window.GAME);
