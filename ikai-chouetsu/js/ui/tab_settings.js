/* 異界超越 — Tab 6: 設定 (SE Volume 0-150%, Cut-in, Font Size, Smoothness, Help, Tutorial, Travel Record)
 * STRICT: ZERO meta/developer vocabulary! */
(function (root) {
  'use strict';
  var IKAI = root.IKAI || (root.IKAI = {});
  var U = IKAI.UTIL;

  var confirmWipe = false;

  function openHelpSheet() {
    IKAI.SHELL.openSheet('詳細な手引き（ヘルプ）', function (box) {
      IKAI.DATA_HELP.HELP_SECTIONS.forEach(function (sec) {
        box.appendChild(U.h('div', { cls: 'sec-heading', text: sec.title }));
        sec.rows.forEach(function (rw) {
          box.appendChild(U.h('div', { cls: 'info-plate', style: { padding: '5px 8px', marginBottom: '4px' } }, [
            U.h('strong', { cls: 'txt-gold', style: { fontSize: 'var(--fs-xs)' }, text: rw[0] }),
            U.h('div', { cls: 'txt-sub', style: { fontSize: 'var(--fs-xs)', marginTop: '2px', lineHeight: '1.48' }, text: rw[1] })
          ]));
        });
      });
    }, 'sheet_help');
  }

  function openRecordSheet() {
    IKAI.SHELL.openSheet('旅の記録（控えの作成／復元）', function (box) {
      box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass', text: '現在の旅の記録を文字列として控えに残せます。復元したい場合は控えの文字列をすべて貼り付けて「復元する」を押してください。' }));
      var ta = U.h('textarea', { cls: 'record-box', 'aria-label': '旅の記録の控え', placeholder: 'ここに控えが表示されます／復元時は貼り付け' });
      box.appendChild(ta);
      box.appendChild(U.h('div', { cls: 'row-wrap', style: { marginTop: '6px' } }, [
        U.h('button', {
          type: 'button', cls: 'btn-pri btn-sm', text: '控えを作成',
          onClick: function () {
            IKAI.AUDIO.play('tap');
            var raw = IKAI.STATE.exportRecord();
            ta.value = raw;
            if (navigator.clipboard && navigator.clipboard.writeText) {
              navigator.clipboard.writeText(raw).then(function () {
                IKAI.SHELL.toast('旅の記録の控えをコピーしました');
              }).catch(function () {
                IKAI.SHELL.toast('控えを作成しました（全文を選択して保存してください）');
              });
            } else {
              IKAI.SHELL.toast('控えを作成しました');
            }
          }
        }),
        U.h('button', {
          type: 'button', cls: 'btn-sec btn-sm', text: '貼り付けた控えから復元',
          onClick: function () {
            var val = ta.value.trim();
            if (!val) { IKAI.AUDIO.play('err'); IKAI.SHELL.toast('先に控えの文字列を貼り付けてください'); return; }
            var res = IKAI.STATE.importRecord(val);
            if (res.ok) {
              IKAI.AUDIO.play('forge');
              IKAI.SHELL.closeSheet();
              var gs = IKAI.STATE.get();
              var back = IKAI.DATA_WORLD.STAGE_MAP[gs.progress.lastFarmStageId] || IKAI.DATA_WORLD.NORMAL_STAGES[0];
              var hCnt = Object.keys(gs.heroes).length;
              var pow = IKAI.FORMULAS.calcPartyPower(gs);
              IKAI.ENGINE.startStage(back);
              IKAI.SHELL.toast('旅の記録を復元（仲間 ' + hCnt + '/28・戦力 ' + U.fmtNum(pow) + '・' + back.shortName + '）', 3200);
            } else {
              IKAI.AUDIO.play('err');
              IKAI.SHELL.toast(res.msg);
            }
          }
        })
      ]));
    });
  }

  function render(container) {
    var st = IKAI.STATE.get();
    U.clearEl(container);
    var sv = U.createScrollView('settings_main');
    var box = sv.body;

    // Guide & Help (easy access at top!)
    box.appendChild(U.h('div', { cls: 'sec-heading', text: '案内と手引き' }));
    box.appendChild(U.h('div', { cls: 'grid-2', style: { marginBottom: '6px' } }, [
      U.h('button', {
        type: 'button', cls: 'btn-pri btn-sm', text: '詳細な手引き',
        onClick: function () { IKAI.AUDIO.play('tap'); openHelpSheet(); }
      }),
      U.h('button', {
        type: 'button', cls: 'btn-sec btn-sm', text: '旅の案内を見返す',
        onClick: function () { IKAI.AUDIO.play('tap'); IKAI.SHELL.openTutorialSheet(0); }
      })
    ]));

    // Sound (SE only, loud default + limiter, 0..150%)
    box.appendChild(U.h('div', { cls: 'sec-heading', text: '効果音' }));
    var volLbl = U.h('strong', { cls: 'txt-gold num-mono', text: st.settings.seVolume + '%' });
    var slider = U.h('input', {
      type: 'range', cls: 'range-slider', min: 0, max: 150, step: 5, value: st.settings.seVolume,
      'aria-label': '効果音の音量',
      onInput: function (e) {
        var v = Number(e.target.value);
        st.settings.seVolume = v;
        volLbl.textContent = v + '%';
        IKAI.AUDIO.setVolume(v);
      },
      onChange: function () { IKAI.STATE.save(); IKAI.AUDIO.play('forge'); }
    });
    box.appendChild(U.h('div', { cls: 'info-plate' }, [
      U.h('div', { cls: 'row-between' }, [
        U.h('span', { text: '効果音の大きさ（0〜150%）' }),
        U.h('div', { cls: 'row-wrap' }, [
          volLbl,
          U.h('button', { type: 'button', cls: 'btn-sec btn-xs', text: '試聴', onClick: function () { IKAI.AUDIO.unlock(); IKAI.AUDIO.play('bike'); } })
        ])
      ]),
      slider
    ]));

    // Battle & Display options
    box.appendChild(U.h('div', { cls: 'sec-heading', text: '戦闘・表示の設定' }));

    function pillGroup(title, opts, cur, onPick) {
      return U.h('div', { cls: 'row-between info-plate', style: { marginBottom: '5px' } }, [
        U.h('span', { text: title }),
        U.h('div', { cls: 'row-wrap', style: { gap: '4px' } },
          opts.map(function (o) {
            return U.h('button', {
              type: 'button', cls: 'btn-pill btn-xs' + (cur === o[0] ? ' is-gold' : ''), text: o[1],
              onClick: function () { IKAI.AUDIO.play('tap'); onPick(o[0]); IKAI.STATE.save(); render(container); }
            });
          })
        )
      ]);
    }

    box.appendChild(pillGroup('戦闘速度', [[1, '×1'], [2, '×2'], [3, '×3']], st.settings.speed, function (v) {
      st.settings.speed = v;
      if (IKAI.BATTLE_BAR) IKAI.BATTLE_BAR.render();
    }));
    box.appendChild(pillGroup('奥義カットイン', [['always', '常時'], ['boss', '頭目戦のみ'], ['off', 'なし']], st.settings.cutinMode, function (v) {
      st.settings.cutinMode = v;
    }));
    box.appendChild(pillGroup('文字の大きさ', [['sm', '小'], ['md', '標準'], ['lg', '大']], st.settings.fontSize, function (v) {
      st.settings.fontSize = v;
      IKAI.STATE.applyFontClass();
    }));
    box.appendChild(pillGroup('描画のなめらかさ', [['std', '標準'], ['eco', '省電力']], st.settings.smoothMode, function (v) {
      st.settings.smoothMode = v;
    }));

    // Travel Record (Backup / Restore / Reset)
    box.appendChild(U.h('div', { cls: 'sec-heading', text: '旅の記録' }));
    box.appendChild(U.h('div', { cls: 'info-plate' }, [
      U.h('div', { cls: 'row-between' }, [
        U.h('span', { text: '控えの作成と復元' }),
        U.h('button', { type: 'button', cls: 'btn-pri btn-xs', text: '開く', onClick: function () { IKAI.AUDIO.play('tap'); openRecordSheet(); } })
      ]),
      IKAI.STORAGE.isFutureProtected()
        ? U.h('div', { cls: 'txt-warn', style: { fontSize: 'var(--fs-xs)', marginTop: '4px' }, text: '※より新しい版の記録を保護するため自動上書きを停止しています。' })
        : null
    ]));

    // Travel milestones (display only, zero stat bonus!)
    box.appendChild(U.h('div', { cls: 'sec-heading', text: 'これまでの足跡' }));
    box.appendChild(U.h('div', { cls: 'stat-table', style: { marginBottom: '8px' } }, [
      U.h('div', { cls: 'stat-cell', text: '勝利 ' + U.fmtNum(st.stats.battlesWon) }),
      U.h('div', { cls: 'stat-cell', text: '周回制覇 ' + U.fmtNum(st.stats.autoLoopClears) }),
      U.h('div', { cls: 'stat-cell', text: '闘技勝利 ' + U.fmtNum(st.stats.arenaWins) }),
      U.h('div', { cls: 'stat-cell', text: '討伐勝利 ' + U.fmtNum(st.stats.raidWins) }),
      U.h('div', { cls: 'stat-cell', text: '装備合成 ' + U.fmtNum(st.stats.mergesDone) }),
      U.h('div', { cls: 'stat-cell', text: '加入仲間 ' + Object.keys(st.heroes).length + '/28' })
    ]));

    // Currency Ledger
    box.appendChild(U.h('div', { cls: 'sec-heading', text: '所持品一覧' }));
    var curGrid = U.h('div', { cls: 'grid-2', style: { marginBottom: '10px' } });
    IKAI.CONST.CURRENCIES.forEach(function (ci) {
      curGrid.appendChild(U.h('div', { cls: 'stat-cell' }, [
        U.h('span', {}, [U.icoEl(ci.ico[0], ci.ico[1], true), ' ' + ci.name]),
        U.h('strong', { cls: 'num-mono', style: { color: ci.color }, text: U.fmtNum(st.currencies[ci.id] || 0) })
      ]));
    });
    box.appendChild(curGrid);

    // 2-step reset
    box.appendChild(U.h('div', { cls: 'info-plate', style: { borderColor: '#6e2c2c' } }, [
      U.h('div', { cls: 'row-between' }, [
        U.h('span', { cls: 'txt-bad', text: '旅を最初からやり直す' }),
        !confirmWipe
          ? U.h('button', { type: 'button', cls: 'btn-danger btn-xs', text: '初期化', onClick: function () { IKAI.AUDIO.play('tap'); confirmWipe = true; render(container); } })
          : U.h('div', { cls: 'row-wrap' }, [
              U.h('button', { type: 'button', cls: 'btn-sec btn-xs', text: 'やめる', onClick: function () { confirmWipe = false; render(container); } }),
              U.h('button', {
                type: 'button', cls: 'btn-danger btn-xs', text: '本当に消去',
                onClick: function () {
                  confirmWipe = false;
                  IKAI.STATE.resetAll().then(function () {
                    IKAI.AUDIO.play('tap');
                    IKAI.ENGINE.startStage(IKAI.DATA_WORLD.NORMAL_STAGES[0]);
                    IKAI.SHELL.toast('旅の記録を初期化しました');
                    IKAI.SHELL.switchTab('sortie');
                  });
                }
              })
            ])
      ])
    ]));

    container.appendChild(sv.el);
    sv.restore();
  }

  IKAI.SHELL.registerTab('settings', render);
})(window);
