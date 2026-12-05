/* 異界超越 — Lower-Half Battle Quick Control Bar (Speed x1/x2/x3, Auto-Loop, Next-Battle Badge, Status Drawer) */
(function (root) {
  'use strict';
  var IKAI = root.IKAI || (root.IKAI = {});
  var U = IKAI.UTIL;
  var C = IKAI.CONST;

  function openBattleStatusDrawer() {
    var b = IKAI.ENGINE.battle;
    IKAI.SHELL.openSheet('戦況詳細・履歴', function (box) {
      if (!b.stage) return;
      var ses = b.session || { runs: 0, wins: 0, gold: 0, medal: 0, kept: 0, sold: 0 };
      box.appendChild(U.h('div', { cls: 'info-plate', style: { padding: '5px 8px' } }, [
        U.h('div', { cls: 'row-between', style: { marginBottom: '4px' } }, [
          U.h('strong', { cls: 'txt-gold', style: { fontSize: 'var(--fs-xs)' }, text: '今回の周回累計' }),
          ses.runs > 0
            ? U.h('button', {
                type: 'button', cls: 'btn-sec btn-xs', text: '累計リセット',
                onClick: function () {
                  IKAI.AUDIO.play('tap');
                  if (IKAI.ENGINE.resetSession) IKAI.ENGINE.resetSession();
                  render();
                  openBattleStatusDrawer();
                }
              })
            : U.h('span', { cls: 'txt-dim', style: { fontSize: 'var(--fs-xs)' }, text: '戦闘終了ごとに加算' })
        ]),
        U.h('div', { cls: 'stat-table' }, [
          U.h('div', { cls: 'stat-cell', text: '出撃 ' + U.fmtNum(ses.runs) }),
          U.h('div', { cls: 'stat-cell', text: '勝利 ' + U.fmtNum(ses.wins) }),
          U.h('div', { cls: 'stat-cell txt-gold', text: '金貨 ' + U.fmtNum(ses.gold) }),
          U.h('div', { cls: 'stat-cell txt-ok', text: 'メダル ' + U.fmtNum(ses.medal) }),
          U.h('div', { cls: 'stat-cell', text: '保持 ' + U.fmtNum(ses.kept) }),
          U.h('div', { cls: 'stat-cell txt-dim', text: '売却 ' + U.fmtNum(ses.sold) })
        ])
      ]));

      box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass' }, [
        U.h('div', { cls: 'row-between' }, [
          U.h('strong', { cls: 'txt-gold', text: b.stage.name }),
          U.starsEl(b.stage.stars)
        ]),
        U.h('div', { cls: 'txt-sub', style: { fontSize: 'var(--fs-xs)', marginTop: '2px' },
          text: b.mode === 'assault'
            ? ('累計得点：' + U.fmtNum(b.assaultScore) + ' ／ 頭目行動：' + b.assaultBossTurns + '回')
            : ('連戦：' + (b.waveIdx + 1) + ' / ' + b.totalWaves + (b.autoLoopSnapshot ? ' ／ 自動周回中（勝利で異界メダル）' : ' ／ 単発戦'))
        })
      ]));

      function renderUnitRow(u) {
        var hpPct = b.mode === 'assault' && u.isBoss ? 100 : Math.round((u.hp / Math.max(1, u.maxHp)) * 100);
        var stTags = u.statuses.map(function (s) {
          var sd = C.STATUSES[s.id];
          return U.h('span', { cls: 'tag-chip', style: { borderColor: sd ? sd.color : '#888' }, text: (sd ? sd.name : s.id) + '(' + s.dur + ')' });
        });
        return U.h('div', { cls: 'info-plate', style: { marginBottom: '4px', padding: '5px 7px' } }, [
          U.h('div', { cls: 'row-between' }, [
            U.h('span', { style: { fontWeight: '700' } }, [
              U.h('span', { cls: 'el-' + u.el, text: '[' + C.EL_MAP[u.el].name + '] ' }),
              u.name,
              u.isBoss ? U.h('span', { cls: 'tag-chip tag-chip--boss', style: { marginLeft: '4px' }, text: '頭目' }) : null
            ]),
            U.h('span', { cls: 'num-mono txt-sub', style: { fontSize: 'var(--fs-xs)' },
              text: !u.alive ? '戦闘不能' : (b.mode === 'assault' && u.isBoss ? '不滅' : (U.fmtNum(u.hp) + ' / ' + U.fmtNum(u.maxHp)))
            })
          ]),
          U.h('div', { cls: 'meter-bar', style: { margin: '3px 0' } },
            U.h('div', { cls: 'meter-fill', style: { width: hpPct + '%', background: u.side === 'ally' ? '#3ec475' : '#de4f45' } })
          ),
          U.h('div', { cls: 'row-wrap', style: { fontSize: 'var(--fs-xs)', gap: '4px' } }, [
            u.side === 'ally' ? U.h('span', { cls: 'txt-dim', text: '技Ⅱ待機:' + u.cds[1] + ' / 技Ⅲ待機:' + u.cds[2] }) : null,
            u.side === 'foe' && u.maxBreak > 0 ? U.h('span', { cls: 'txt-warn', text: u.broken ? 'BREAK中!' : ('盾 ' + u.curBreak + '/' + u.maxBreak) }) : null,
            u.shieldBar > 0 ? U.h('span', { cls: 'txt-ok', text: '障壁 ' + U.fmtNum(u.shieldBar) }) : null
          ].concat(stTags))
        ]);
      }

      box.appendChild(U.h('div', { cls: 'sec-heading', text: '味方部隊' }));
      for (var i = 0; i < b.allies.length; i++) box.appendChild(renderUnitRow(b.allies[i]));

      // Battle contribution / MVP breakdown (sparks tactical party & equipment tweaking!)
      var maxScore = 1;
      var mvpUid = '';
      var bestMetric = 0;
      for (var m = 0; m < b.allies.length; m++) {
        var au = b.allies[m];
        var dd = au.dmgDealt || 0;
        var hd = au.healDone || 0;
        var met = dd + hd * 1.15 + (au.breakDone || 0) * 400;
        if (dd > maxScore) maxScore = dd;
        if (hd > maxScore) maxScore = hd;
        if (met > bestMetric) { bestMetric = met; mvpUid = au.uid; }
      }
      box.appendChild(U.h('div', { cls: 'sec-heading', text: 'この戦闘の活躍度（編成研究用）' }));
      for (var m2 = 0; m2 < b.allies.length; m2++) {
        var u2 = b.allies[m2];
        var dPct = Math.round(((u2.dmgDealt || 0) / maxScore) * 100);
        var hPct = Math.round(((u2.healDone || 0) / maxScore) * 100);
        box.appendChild(U.h('div', { cls: 'info-plate', style: { padding: '4px 7px', marginBottom: '3px', fontSize: 'var(--fs-xs)' } }, [
          U.h('div', { cls: 'row-between' }, [
            U.h('span', { style: { fontWeight: '700' } }, [
              u2.name,
              (bestMetric > 0 && u2.uid === mvpUid) ? U.h('span', { cls: 'tag-chip txt-gold', style: { marginLeft: '5px', borderColor: '#f5d478' }, text: 'MVP' }) : null
            ]),
            U.h('span', { cls: 'num-mono txt-sub', text: '与 ' + U.fmtNum(u2.dmgDealt || 0) + ' / 癒 ' + U.fmtNum(u2.healDone || 0) + ' / 被 ' + U.fmtNum(u2.dmgTaken || 0) + ((u2.breakDone || 0) > 0 ? ' / 破 ' + u2.breakDone : '') })
          ]),
          U.h('div', { cls: 'meter-bar', style: { height: '5px', marginTop: '2px' } },
            U.h('div', { cls: 'meter-fill meter-fill--gold', style: { width: dPct + '%' } })
          ),
          (u2.healDone || 0) > 0
            ? U.h('div', { cls: 'meter-bar', style: { height: '4px', marginTop: '2px' } },
                U.h('div', { cls: 'meter-fill', style: { width: hPct + '%' } })
              )
            : null
        ]));
      }

      box.appendChild(U.h('div', { cls: 'sec-heading', text: '敵部隊' }));
      for (var j = 0; j < b.foes.length; j++) box.appendChild(renderUnitRow(b.foes[j]));

      box.appendChild(U.h('div', { cls: 'sec-heading', text: '行動履歴（最新順）' }));
      for (var l = 0; l < b.log.length; l++) {
        box.appendChild(U.h('div', { cls: 'txt-sub ' + b.log[l].cls, style: { fontSize: 'var(--fs-xs)', padding: '2px 0', borderBottom: '1px solid #1f273b' }, text: b.log[l].msg }));
      }
    }, 'sheet_battle_status');
  }

  function render() {
    var bar = document.getElementById('battle-quickbar');
    var st = IKAI.STATE.get();
    if (!bar || !st) return;
    U.clearEl(bar);

    var spd = st.settings.speed || 1;
    bar.appendChild(U.h('button', {
      type: 'button',
      cls: 'btn-pill' + (spd > 1 ? ' is-gold' : ''),
      'aria-label': '戦闘速度切替',
      onClick: function () {
        IKAI.AUDIO.play('tap');
        st.settings.speed = spd === 1 ? 2 : (spd === 2 ? 3 : 1);
        IKAI.STATE.save();
        render();
      }
    }, [U.icoEl(11, 3, true), '速度 ×' + spd]));

    var autoOn = Boolean(st.settings.autoLoop);
    bar.appendChild(U.h('button', {
      type: 'button',
      cls: 'btn-pill' + (autoOn ? ' is-on' : ''),
      'aria-label': '自動周回切替',
      text: autoOn ? '自動周回 ON' : '自動周回 OFF',
      onClick: function () {
        IKAI.AUDIO.play('tap');
        st.settings.autoLoop = !st.settings.autoLoop;
        IKAI.STATE.save();
        IKAI.SHELL.toast(st.settings.autoLoop ? '自動周回 ON（次戦クリアから異界メダル獲得）' : '自動周回 OFF（1戦完結）');
        render();
      }
    }));

    bar.appendChild(U.h('button', {
      type: 'button', cls: 'btn-sec btn-xs', text: '戦況',
      onClick: function () { IKAI.AUDIO.play('tap'); openBattleStatusDrawer(); }
    }));

    bar.appendChild(U.h('button', {
      type: 'button', cls: 'btn-sec btn-xs', text: '再戦',
      onClick: function () { IKAI.AUDIO.play('tap'); IKAI.ENGINE.restartCurrent(); }
    }));

    if (IKAI.STATE.isPendingPartyUpdate()) {
      bar.appendChild(U.h('span', { cls: 'tag-chip tag-chip--pending', text: '次戦反映予約' }));
    }

    if (IKAI.STATE.getPendingOffline()) {
      bar.appendChild(U.h('button', {
        type: 'button', cls: 'btn-pri btn-xs', text: '帰還報酬あり',
        onClick: function () { IKAI.AUDIO.play('coin'); IKAI.SHELL.openOfflineRewardSheet(); }
      }));
    } else {
      var pow = IKAI.FORMULAS.calcPartyPower(st);
      var sesW = (IKAI.ENGINE && IKAI.ENGINE.battle && IKAI.ENGINE.battle.session) ? IKAI.ENGINE.battle.session.wins : 0;
      bar.appendChild(U.h('span', { cls: 'qb-stat num-mono' }, [
        (autoOn && sesW > 0) ? U.h('span', { cls: 'tag-chip txt-ok', text: sesW + '勝' }) : null,
        '戦力 ' + U.fmtNum(pow)
      ]));
    }
  }

  IKAI.BATTLE_BAR = Object.freeze({ render: render, openStatus: openBattleStatusDrawer });
})(window);
