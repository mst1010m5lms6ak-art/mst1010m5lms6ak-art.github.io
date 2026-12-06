/* 異界超越 — Tab 5: 設定 (SE Volume 0-100%, Cut-in, Smoothness, Help, Tutorial, Travel Record + Upper Info Stage)
 * ZERO milestones ("足跡"), ZERO font-size switcher, ZERO meta vocabulary! */
(function (root) {
  'use strict';
  var IKAI = root.IKAI || (root.IKAI = {});
  var U = IKAI.UTIL;

  var confirmWipe = false;
  var helpSecIdx = 0;

  function updateSettingsUpper(st) {
    if (!IKAI.UPPER) return;
    var vol = Math.max(0, Math.min(100, st.settings.seVolume));
    var cutLbl = st.settings.cutinMode === 'always' ? '常時' : (st.settings.cutinMode === 'off' ? 'なし' : 'BOSS戦のみ');
    var smLbl = st.settings.smoothMode === 'eco' ? '控えめ' : '標準';
    var spdLbl = '×' + (st.settings.speed || 1);
    var autoLbl = st.settings.autoLoop ? 'ON' : 'OFF';
    var towerAutoLbl = st.settings.towerAutoClimb ? 'ON' : 'OFF';
    var futProt = IKAI.STORAGE && IKAI.STORAGE.isFutureProtected && IKAI.STORAGE.isFutureProtected();

    IKAI.UPPER.show('設定', function (sh) {
      sh.appendChild(IKAI.UPPER.makeHead('環境', '現在の設定状態', U.h('span', { cls: 'up-pow num-mono', text: '音量 ' + vol + '%' })));
      sh.appendChild(U.h('div', { cls: 'up-mini-panel' }, [
        U.h('div', { cls: 'row-between' }, [
          U.h('span', { cls: 'up-sec-lbl', text: '効果音バランス（0〜100%）' }),
          U.h('span', { cls: 'num-mono txt-gold', style: { fontSize: '9.5px' }, text: vol === 0 ? '消音' : (vol + '%') })
        ]),
        IKAI.UPPER.makeProgBar(vol, 100, vol === 0 ? '#556278' : 'linear-gradient(90deg, #4fb3eb, #ffe082)')
      ]));
      sh.appendChild(U.h('div', { cls: 'up-stat-grid up-stat-grid--3' }, [
        IKAI.UPPER.makeStatCell('奥義演出', cutLbl),
        IKAI.UPPER.makeStatCell('動き', smLbl),
        IKAI.UPPER.makeStatCell('戦闘速度', spdLbl),
        IKAI.UPPER.makeStatCell('自動周回', autoLbl),
        IKAI.UPPER.makeStatCell('自動登頂', towerAutoLbl),
        IKAI.UPPER.makeStatCell('記録保護', futProt ? '保護中' : '正常')
      ]));
      sh.appendChild(U.h('div', { cls: 'up-card-grid2' }, [
        U.h('div', { cls: 'up-mini-panel' }, [
          U.h('div', { cls: 'up-sec-lbl', text: '詳細な手引き' }),
          U.h('div', { cls: 'up-note-line', text: '属性相性・絵印・品質倍率・各戦場の仕組みを早見表つきで確認できます。' })
        ]),
        U.h('div', { cls: 'up-mini-panel' }, [
          U.h('div', { cls: 'up-sec-lbl', text: '旅の記録の控え' }),
          U.h('div', { cls: 'up-note-line', text: '署名付きの控え文字列を作成し、いつでも旅の状態を復元できます。' })
        ])
      ]));
      sh.appendChild(U.h('div', { cls: 'up-foot-block' }, [
        U.h('div', { cls: 'up-ability-box' }, [
          U.h('span', { cls: 'up-ab-lbl', text: '案内' }),
          U.h('span', { cls: 'txt-sub', text: '交戦中は他タブへ移動できません。自動周回を切ると決着後に自由に切り替えられます。' })
        ])
      ]));
    });
  }

  function openHelpSheet() {
    var secs = IKAI.DATA_HELP.HELP_SECTIONS;
    if (helpSecIdx < 0 || helpSecIdx >= secs.length) helpSecIdx = 0;

    function show() {
      var curSec = secs[helpSecIdx] || secs[0];
      IKAI.SHELL.openSheet('詳細な手引き', function (box) {
        var chipRow = U.h('div', { cls: 'row-wrap', style: { gap: '3px', marginBottom: '6px' } });
        secs.forEach(function (sec, idx) {
          var shortLbl = sec.title.split('と')[0].split('・')[0];
          chipRow.appendChild(U.h('button', {
            type: 'button',
            cls: 'btn-pill btn-xs' + (helpSecIdx === idx ? ' is-gold' : ''),
            text: (idx + 1) + '.' + shortLbl,
            onClick: function () { IKAI.AUDIO.play('tab'); helpSecIdx = idx; show(); }
          }));
        });
        box.appendChild(chipRow);
        box.appendChild(U.h('div', { cls: 'sec-heading', text: curSec.title }));
        (curSec.items || curSec.rows || []).forEach(function (rw) {
          box.appendChild(U.h('div', { cls: 'info-plate', style: { padding: '5px 8px', marginBottom: '4px' } }, [
            U.h('strong', { cls: 'txt-gold', style: { fontSize: '11px' }, text: rw[0] }),
            U.h('div', { cls: 'txt-sub', style: { fontSize: '10.5px', marginTop: '2px', lineHeight: '1.46' }, text: rw[1] })
          ]));
        });
      }, 'sheet_help_' + helpSecIdx, {
        upperInfo: {
          title: '手引き — ' + curSec.title,
          buildFn: function (sh) { IKAI.UPPER.buildHelpShowcase(sh, helpSecIdx); }
        }
      });
    }
    show();
  }

  function openRecordSheet() {
    var st = IKAI.STATE.get();
    var hCnt = Object.keys(st.heroes).length;
    var pow = IKAI.FORMULAS.calcPartyPower(st);
    var futProt = IKAI.STORAGE && IKAI.STORAGE.isFutureProtected && IKAI.STORAGE.isFutureProtected();

    IKAI.SHELL.openSheet('旅の記録（控えの作成／復元）', function (box) {
      box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass', text: '現在の旅の記録を控えに残したり、貼り付けて復元できます。' }));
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
                IKAI.SHELL.toast('控えを作成しました（全文を選択して保管してください）');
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
              var nhCnt = Object.keys(gs.heroes).length;
              var npow = IKAI.FORMULAS.calcPartyPower(gs);
              IKAI.ENGINE.startIdleMarch(back);
              IKAI.SHELL.toast('旅の記録を復元（仲間 ' + nhCnt + '/' + IKAI.DATA_HEROES.LIST.length + '・戦力 ' + U.fmtNum(npow) + '）', 3200);
            } else {
              IKAI.AUDIO.play('err');
              IKAI.SHELL.toast(res.msg);
            }
          }
        })
      ]));
    }, null, {
      upperInfo: {
        title: '旅の記録',
        buildFn: function (sh) {
          sh.appendChild(IKAI.UPPER.makeHead('保全', '旅の記録の控え・復元', U.h('span', { cls: 'up-pow num-mono', text: futProt ? '上位版保護中' : '検証済' })));
          sh.appendChild(U.h('div', { cls: 'up-stat-grid up-stat-grid--2' }, [
            IKAI.UPPER.makeStatCell('加入仲間', hCnt + ' / ' + IKAI.DATA_HEROES.LIST.length),
            IKAI.UPPER.makeStatCell('通常戦力', U.fmtNum(pow)),
            IKAI.UPPER.makeStatCell('所持装備', st.bag.length + ' / ' + IKAI.CONFIG.MAX_EQUIP_BAG),
            IKAI.UPPER.makeStatCell('所持金貨', U.fmtNum(st.currencies.gold))
          ]));
          sh.appendChild(U.h('div', { cls: 'up-list-compact' }, [
            U.h('div', { cls: 'up-cat-row', style: { borderLeftColor: '#54cf8a' } }, [
              U.h('strong', { cls: 'txt-ok', style: { minWidth: '58px' }, text: '改ざん検証' }),
              U.h('span', { cls: 'txt-sub', style: { fontSize: '8.5px' }, text: '控えには整合性署名が付き、欠損や改変がある場合は復元を拒否します。' })
            ]),
            U.h('div', { cls: 'up-cat-row', style: { borderLeftColor: '#ffe082' } }, [
              U.h('strong', { cls: 'txt-gold', style: { minWidth: '58px' }, text: '保管のコツ' }),
              U.h('span', { cls: 'txt-sub', style: { fontSize: '8.5px' }, text: '先頭から末尾まで1文字も欠けずにメモ帳等へ保管してください。' })
            ]),
            U.h('div', { cls: 'up-cat-row', style: { borderLeftColor: '#4fb3eb' } }, [
              U.h('strong', { style: { color: '#4fb3eb', minWidth: '58px' }, text: '復元注意' }),
              U.h('span', { cls: 'txt-sub', style: { fontSize: '8.5px' }, text: '復元を実行すると現在の記録が控えの内容で上書きされます。' })
            ])
          ]));
        }
      }
    });
  }

  function render(container) {
    var st = IKAI.STATE.get();
    U.clearEl(container);
    updateSettingsUpper(st);
    var sv = U.createScrollView('settings_main');
    var box = sv.body;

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

    // Sound (0..100% MAX with built-in anti-clipping limiter!)
    box.appendChild(U.h('div', { cls: 'sec-heading', text: '効果音' }));
    var curVol = Math.max(0, Math.min(100, st.settings.seVolume));
    var volLbl = U.h('strong', { cls: 'txt-gold num-mono', text: curVol + '%' });
    var slider = U.h('input', {
      type: 'range', cls: 'range-slider', min: 0, max: 100, step: 5, value: curVol,
      'aria-label': '効果音の音量',
      onInput: function (e) {
        var v = Math.max(0, Math.min(100, Number(e.target.value)));
        st.settings.seVolume = v;
        volLbl.textContent = v + '%';
        IKAI.AUDIO.setVolume(v);
        updateSettingsUpper(st);
      },
      onChange: function () { IKAI.STATE.save(); IKAI.AUDIO.play('forge'); }
    });
    box.appendChild(U.h('div', { cls: 'info-plate' }, [
      U.h('div', { cls: 'row-between' }, [
        U.h('span', { text: '効果音の大きさ（0〜100%）' }),
        U.h('div', { cls: 'row-wrap' }, [
          volLbl,
          U.h('button', { type: 'button', cls: 'btn-sec btn-xs', text: '試聴', onClick: function () { IKAI.AUDIO.unlock(); IKAI.AUDIO.play('bike'); } })
        ])
      ]),
      slider
    ]));

    box.appendChild(U.h('div', { cls: 'sec-heading', text: '戦闘・動きの設定' }));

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

    box.appendChild(pillGroup('奥義カットイン', [['always', '常時'], ['boss', 'BOSS戦のみ'], ['off', 'なし']], st.settings.cutinMode, function (v) {
      st.settings.cutinMode = v;
    }));
    box.appendChild(pillGroup('動きのなめらかさ', [['std', '標準'], ['eco', '控えめ']], st.settings.smoothMode, function (v) {
      st.settings.smoothMode = v;
    }));

    // Travel Record
    box.appendChild(U.h('div', { cls: 'sec-heading', text: '旅の記録' }));
    box.appendChild(U.h('div', { cls: 'info-plate' }, [
      U.h('div', { cls: 'row-between' }, [
        U.h('span', { text: '控えの作成と復元' }),
        U.h('button', { type: 'button', cls: 'btn-pri btn-xs', text: '開く', onClick: function () { IKAI.AUDIO.play('tap'); openRecordSheet(); } })
      ]),
      IKAI.STORAGE.isFutureProtected()
        ? U.h('div', { cls: 'txt-warn', style: { fontSize: '10.5px', marginTop: '4px' }, text: '※より新しい版の記録を保護するため自動上書きを停止しています。' })
        : null
    ]));

    // 2-step reset
    box.appendChild(U.h('div', { cls: 'info-plate', style: { borderColor: '#6e2c2c', marginTop: '10px' } }, [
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
                    IKAI.ENGINE.startIdleMarch(IKAI.DATA_WORLD.NORMAL_STAGES[0]);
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
