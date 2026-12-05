/* 異界超越 — Lower-Half Quick Control Bar & Real-Time Live Battle Status View (DOM-diff updated, zero scroll jump!) */
(function (root) {
  'use strict';
  var IKAI = root.IKAI || (root.IKAI = {});
  var U = IKAI.UTIL;
  var C = IKAI.CONST;

  var liveSub = 'units'; // 'units' | 'dps' | 'log'
  var dpsMetric = 'dps'; // 'dps' | 'dmg' | 'heal' | 'taken' | 'brk'
  var liveTimer = 0;
  var activeLiveHost = null;
  var activeLiveUpdater = null;

  var DPS_COLORS = ['#56c78a', '#f2a44b', '#5cb6f0', '#d182f5', '#f26a5e', '#f2dc5c', '#5ce6d8', '#ff94c2', '#9db4d9', '#c2e665', '#ffa07a', '#b894ff'];

  function openStatusIconInfo(statusId, dur) {
    var def = statusId === 'break' ? C.BREAK_STATUS : C.STATUSES[statusId];
    if (!def) return;
    IKAI.SHELL.openSheet('状態異常：' + def.name, function (box) {
      box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass' }, [
        U.h('div', { cls: 'row-wrap', style: { gap: '10px', alignItems: 'center' } }, [
          U.h('div', { cls: 'st-codex-box' }, U.statusIcoEl(statusId, 32)),
          U.h('div', { style: { flex: '1 1 auto' } }, [
            U.h('div', { cls: 'card-title-row' }, [
              U.h('strong', { style: { fontSize: '15px', color: def.color }, text: def.name }),
              U.h('span', { cls: 'tag-chip', text: C.STATUS_KIND_LABEL[def.kind] || '' }),
              dur > 0 ? U.h('span', { cls: 'tag-chip txt-gold num-mono', text: '残り ' + dur + ' 行動' }) : null
            ]),
            U.h('div', { style: { marginTop: '4px', fontSize: '12px' }, text: def.desc })
          ])
        ]),
        def.note ? U.h('div', { cls: 'txt-sub', style: { marginTop: '6px', paddingTop: '5px', borderTop: '1px solid #354563', fontSize: '11px' }, text: def.note }) : null
      ]));
    });
  }

  function makeStatusStrip(u) {
    var wrap = U.h('div', { cls: 'live-status-strip' });
    if (u.broken) {
      wrap.appendChild(U.h('button', {
        type: 'button', cls: 'st-ico-btn st-ico-btn--break', 'aria-label': 'BREAK',
        onClick: function () { IKAI.AUDIO.play('tap'); openStatusIconInfo('break', 1); }
      }, U.statusIcoEl('break', 16)));
    }
    for (var i = 0; i < u.statuses.length; i++) {
      (function (st) {
        var sd = C.STATUSES[st.id];
        if (!sd) return;
        wrap.appendChild(U.h('button', {
          type: 'button',
          cls: 'st-ico-btn st-ico-btn--' + sd.kind,
          'aria-label': sd.name,
          onClick: function () { IKAI.AUDIO.play('tap'); openStatusIconInfo(st.id, st.dur); }
        }, U.statusIcoEl(st.id, 16)));
      })(u.statuses[i]);
    }
    return wrap;
  }

  function statusSig(u) {
    var s = u.broken ? 'B|' : '';
    for (var i = 0; i < u.statuses.length; i++) s += u.statuses[i].id + ':' + u.statuses[i].dur + ',';
    return s;
  }

  function stopLiveLoop() {
    if (liveTimer) {
      root.clearInterval(liveTimer);
      liveTimer = 0;
    }
    activeLiveHost = null;
    activeLiveUpdater = null;
  }

  // Mount full real-time live battle console inside `container` (used directly inside 出撃 tab while fighting!)
  function mountLiveView(container) {
    stopLiveLoop();
    U.clearEl(container);
    var b = IKAI.ENGINE.battle;
    if (!b.stage) return;

    var st = IKAI.STATE.get();
    var isTowerAuto = (b.mode === 'tower' && st.settings.towerAutoClimb);
    var isAuto = Boolean(st.settings.autoLoop && (b.mode === 'normal' || b.mode === 'event' || b.mode === 'raid'));

    // 1. Top lock banner with live status, stop-loop & retreat controls
    var lockTextEl = U.h('strong', { cls: 'txt-gold', style: { fontSize: '11.5px' }, text: b.stage.shortName });
    var phaseChipEl = U.h('span', { cls: 'tag-chip txt-ok num-mono', text: '' });
    var stopLoopBtn = null;
    if (b.mode === 'normal' || b.mode === 'event' || b.mode === 'raid') {
      stopLoopBtn = U.h('button', {
        type: 'button',
        cls: 'btn-pill btn-xs' + (isAuto ? ' is-on' : ''),
        onClick: function () {
          IKAI.AUDIO.play('tap');
          st.settings.autoLoop = !st.settings.autoLoop;
          IKAI.STATE.save();
          IKAI.SHELL.toast(st.settings.autoLoop ? '自動周回を継続します' : 'この戦闘が終わり次第、行軍へ戻ります');
          render();
          mountLiveView(container);
        }
      }, [U.h('span', { cls: 'toggle-ico' + (isAuto ? ' is-on' : '') }), isAuto ? '周回中' : '今戦で終了']);
    } else if (b.mode === 'tower') {
      stopLoopBtn = U.h('button', {
        type: 'button',
        cls: 'btn-pill btn-xs' + (isTowerAuto ? ' is-on' : ''),
        onClick: function () {
          IKAI.AUDIO.play('tap');
          st.settings.towerAutoClimb = !st.settings.towerAutoClimb;
          IKAI.STATE.save();
          IKAI.SHELL.toast(st.settings.towerAutoClimb ? '自動登頂 ON' : 'この階で登頂を止めます');
          mountLiveView(container);
        }
      }, [U.h('span', { cls: 'toggle-ico' + (isTowerAuto ? ' is-on' : '') }), isTowerAuto ? '自動登頂' : '今階で終了']);
    }

    var lockBar = U.h('div', { cls: 'live-lock-bar' }, [
      U.h('div', { cls: 'row-wrap', style: { gap: '5px', minWidth: '0', flex: '1 1 auto' } }, [
        U.h('span', { cls: 'live-pulse-dot', 'aria-hidden': 'true' }),
        lockTextEl,
        phaseChipEl
      ]),
      U.h('div', { cls: 'row-wrap', style: { gap: '4px', flex: '0 0 auto' } }, [
        stopLoopBtn,
        U.h('button', {
          type: 'button', cls: 'btn-danger btn-xs', text: '撤退',
          onClick: function () {
            IKAI.AUDIO.play('tap');
            IKAI.ENGINE.retreat();
            IKAI.SHELL.toast('撤退しました（別の戦場を選べます）');
          }
        })
      ])
    ]);
    container.appendChild(lockBar);

    // 2. Live Sub-tabs (部隊戦況 / DPS・活躍 / 履歴)
    var subBar = U.h('div', { cls: 'sub-tab-bar' });
    [
      ['units', '部隊戦況'],
      ['dps',   'DPS・活躍'],
      ['log',   '行動履歴']
    ].forEach(function (pair) {
      subBar.appendChild(U.h('button', {
        type: 'button',
        cls: 'sub-tab-btn' + (liveSub === pair[0] ? ' is-active' : ''),
        text: pair[1],
        onClick: function () {
          IKAI.AUDIO.play('tab');
          liveSub = pair[0];
          mountLiveView(container);
        }
      }));
    });
    container.appendChild(subBar);

    // 3. Scrollable body (scrollTop strictly preserved across real-time ticks!)
    var sv = U.createScrollView('live_' + liveSub);
    var box = sv.body;
    container.appendChild(sv.el);

    // Build DOM node cache for flicker-free incremental updates
    var unitCache = Object.create(null);
    var builtSig = '';
    var allyListEl = null, foeListEl = null, sesPlateEl = null, noteBannerEl = null;
    var dpsShareEl = null, dpsRowsEl = null, dpsHeadMeta = null, assaultTeamsBar = null;
    var logListEl = null, lastLogTop = '';

    function buildUnitDom(u) {
      var hpNumEl = U.h('span', { cls: 'num-mono', style: { fontSize: '10.5px', color: '#dce4f2' } });
      var hpFillEl = U.h('div', { cls: 'meter-fill' + (u.side === 'foe' ? ' meter-fill--red' : '') });
      var shFillEl = U.h('div', { cls: 'meter-shield' });
      var subFillEl = U.h('div', { cls: 'meter-fill ' + (u.side === 'ally' ? 'meter-fill--blue' : 'meter-fill--gold') });
      var metaEl = U.h('div', { cls: 'row-wrap', style: { fontSize: '10px', gap: '5px', color: '#9aa8c2' } });
      var stHostEl = U.h('div', {});
      var row = U.h('div', { cls: 'live-unit' + (u.isBoss ? ' is-boss' : '') }, [
        U.makeUnitThumb(u.kind, u.id, u.isBoss ? 'unit-thumb--sm' : 'unit-thumb--xs'),
        U.h('div', { cls: 'live-unit-body' }, [
          U.h('div', { cls: 'row-between', style: { gap: '4px' } }, [
            U.h('span', { cls: 'row-wrap', style: { gap: '3px', fontSize: '11.5px', fontWeight: '700' } }, [
              U.elIcoEl(u.el, true),
              u.shortName,
              u.isBoss ? U.h('span', { cls: 'tag-chip tag-chip--boss', text: 'BOSS' }) : null
            ]),
            hpNumEl
          ]),
          U.h('div', { cls: 'live-bars-stack' }, [
            U.h('div', { cls: 'meter-bar', style: { height: '6px' } }, [hpFillEl, shFillEl]),
            U.h('div', { cls: 'meter-bar', style: { height: '3px', borderColor: '#253048' } }, subFillEl)
          ]),
          metaEl,
          stHostEl
        ])
      ]);
      return { row: row, hpNumEl: hpNumEl, hpFillEl: hpFillEl, shFillEl: shFillEl, subFillEl: subFillEl, metaEl: metaEl, stHostEl: stHostEl, lastStSig: '__init__' };
    }

    function syncUnitDom(u, dom) {
      var isAssBoss = (b.mode === 'assault' && u.isBoss);
      dom.row.classList.toggle('is-active', b.activeUnit === u);
      dom.row.classList.toggle('is-dead', !u.alive);
      if (!u.alive) {
        dom.hpNumEl.textContent = '戦闘不能';
        dom.hpFillEl.style.width = '0%';
        dom.shFillEl.style.width = '0%';
        dom.subFillEl.style.width = '0%';
      } else if (isAssBoss) {
        dom.hpNumEl.textContent = '累計 ' + U.fmtNum(b.assaultScore) + ' pt';
        dom.hpFillEl.style.width = '100%';
        dom.hpFillEl.className = 'meter-fill meter-fill--purple';
        dom.shFillEl.style.width = '0%';
      } else {
        var hpPct = Math.max(0, Math.min(100, (u.hp / Math.max(1, u.maxHp)) * 100));
        dom.hpNumEl.textContent = U.fmtNum(u.hp) + ' / ' + U.fmtNum(u.maxHp);
        dom.hpFillEl.style.width = hpPct.toFixed(1) + '%';
        dom.shFillEl.style.width = u.shieldBar > 0 ? Math.min(100, (u.shieldBar / Math.max(1, u.maxHp)) * 100).toFixed(1) + '%' : '0%';
      }
      if (u.alive) {
        if (u.side === 'ally') {
          var avPct = Math.max(0, Math.min(100, (u.dispAvRatio || 0) * 100));
          dom.subFillEl.style.width = avPct.toFixed(1) + '%';
          dom.subFillEl.className = 'meter-fill ' + (avPct >= 98 ? 'meter-fill--gold' : 'meter-fill--blue');
        } else if (u.maxBreak > 0) {
          var brPct = u.broken ? 100 : Math.max(0, Math.min(100, (u.curBreak / u.maxBreak) * 100));
          dom.subFillEl.style.width = brPct.toFixed(1) + '%';
        }
      }
      // Compact stat line
      var parts = [];
      if (u.side === 'ally') {
        parts.push('技Ⅱ:' + (u.cds[1] <= 0 ? '準備完了' : (u.cds[1] + 'T')));
        parts.push('技Ⅲ:' + (u.cds[2] <= 0 ? '準備完了' : (u.cds[2] + 'T')));
      } else if (u.maxBreak > 0) {
        parts.push(u.broken ? 'BREAK中' : ('盾 ' + u.curBreak + '/' + u.maxBreak));
        if (u.isBoss) {
          var dr = ['100%', '50%', '25%', '耐性'][Math.min(3, u.ccDrStage)];
          parts.push('妨害 ' + dr);
        }
      }
      if (u.shieldBar > 0) parts.push('障壁 ' + U.fmtNum(u.shieldBar));
      if (u.alive) parts.push('AV ' + Math.max(0, Math.round(u.av)));
      var mText = parts.join(' / ');
      if (dom.metaEl.textContent !== mText) dom.metaEl.textContent = mText;

      // Text-free unique 16x16 status icons (rebuild ONLY when statuses change!)
      var sig = statusSig(u);
      if (sig !== dom.lastStSig) {
        dom.lastStSig = sig;
        U.clearEl(dom.stHostEl);
        if (u.alive && (u.broken || u.statuses.length > 0)) {
          dom.stHostEl.appendChild(makeStatusStrip(u));
        }
      }
    }

    if (liveSub === 'units') {
      noteBannerEl = U.h('div', { cls: 'txt-dim', style: { fontSize: '10px', marginBottom: '4px' }, text: '交戦・周回中は他の戦場へ移れません（絵印を押すと状態異常の詳細）' });
      box.appendChild(noteBannerEl);
      if (b.mode === 'assault' && b.assaultTeams.length > 0) {
        assaultTeamsBar = U.h('div', { cls: 'grid-3', style: { marginBottom: '5px' } });
        box.appendChild(assaultTeamsBar);
      }
      box.appendChild(U.h('div', { cls: 'sec-heading', text: '敵戦況' }));
      foeListEl = U.h('div', {});
      box.appendChild(foeListEl);
      box.appendChild(U.h('div', { cls: 'sec-heading', text: '味方戦況' }));
      allyListEl = U.h('div', {});
      box.appendChild(allyListEl);
      sesPlateEl = U.h('div', { cls: 'info-plate', style: { marginTop: '6px', padding: '5px 8px' } });
      box.appendChild(sesPlateEl);
    } else if (liveSub === 'dps') {
      var mBar = U.h('div', { cls: 'row-wrap', style: { marginBottom: '5px' } });
      [
        ['dps', 'DPS'],
        ['dmg', '与ダメ'],
        ['heal', '回復'],
        ['taken', '被ダメ'],
        ['brk', '盾破砕']
      ].forEach(function (mp) {
        mBar.appendChild(U.h('button', {
          type: 'button',
          cls: 'btn-pill btn-xs' + (dpsMetric === mp[0] ? ' is-gold' : ''),
          text: mp[1],
          onClick: function () { IKAI.AUDIO.play('tap'); dpsMetric = mp[0]; mountLiveView(container); }
        }));
      });
      box.appendChild(mBar);
      dpsHeadMeta = U.h('div', { cls: 'row-between txt-sub', style: { fontSize: '10.5px' } });
      box.appendChild(dpsHeadMeta);
      dpsShareEl = U.h('div', { cls: 'dps-share-strip' });
      box.appendChild(dpsShareEl);
      dpsRowsEl = U.h('div', {});
      box.appendChild(dpsRowsEl);
      sesPlateEl = U.h('div', { cls: 'info-plate', style: { marginTop: '6px', padding: '5px 8px' } });
      box.appendChild(sesPlateEl);
    } else {
      box.appendChild(U.h('div', { cls: 'sec-heading', text: '行動履歴（最新順）' }));
      logListEl = U.h('div', {});
      box.appendChild(logListEl);
    }

    function updateSessionPlate() {
      if (!sesPlateEl) return;
      var ses = b.session || { runs: 0, wins: 0, gold: 0, medal: 0, kept: 0, sold: 0 };
      var sig = ses.runs + ':' + ses.wins + ':' + ses.gold + ':' + ses.medal + ':' + ses.kept + ':' + ses.sold;
      if (sesPlateEl.dataset.sig === sig) return;
      sesPlateEl.dataset.sig = sig;
      U.clearEl(sesPlateEl);
      sesPlateEl.appendChild(U.h('div', { cls: 'row-between', style: { marginBottom: '4px' } }, [
        U.h('strong', { cls: 'txt-gold', style: { fontSize: '10.5px' }, text: '今回の戦果累計' }),
        ses.runs > 0
          ? U.h('button', {
              type: 'button', cls: 'btn-sec btn-xs', text: '累計リセット',
              onClick: function () { IKAI.AUDIO.play('tap'); IKAI.ENGINE.resetSession(); render(); updateSessionPlate(); }
            })
          : U.h('span', { cls: 'txt-dim', style: { fontSize: '10px' }, text: '決着ごとに加算' })
      ]));
      sesPlateEl.appendChild(U.h('div', { cls: 'stat-table' }, [
        U.h('div', { cls: 'stat-cell', text: '出撃 ' + U.fmtNum(ses.runs) }),
        U.h('div', { cls: 'stat-cell', text: '勝利 ' + U.fmtNum(ses.wins) }),
        U.h('div', { cls: 'stat-cell txt-gold', text: '金貨 ' + U.fmtNum(ses.gold) }),
        U.h('div', { cls: 'stat-cell txt-ok', text: 'メダル ' + U.fmtNum(ses.medal) }),
        U.h('div', { cls: 'stat-cell', text: '装備 ' + U.fmtNum(ses.kept) }),
        U.h('div', { cls: 'stat-cell txt-dim', text: '売却 ' + U.fmtNum(ses.sold) })
      ]));
    }

    function tickUpdate() {
      if (!container.isConnected || !IKAI.ENGINE.isBattleLocked()) {
        stopLiveLoop();
        return;
      }
      lockTextEl.textContent = b.stage.shortName;
      if (b.mode === 'assault') {
        phaseChipEl.textContent = '部隊' + (b.assaultTeamIdx + 1) + '/' + Math.max(1, b.assaultTeams.length) + ' ・ ' + U.fmtNum(b.assaultScore) + 'pt';
      } else if (b.mode === 'tower') {
        phaseChipEl.textContent = b.stage.floor + 'F';
      } else if (b.mode === 'arena') {
        phaseChipEl.textContent = '闘技場';
      } else {
        phaseChipEl.textContent = 'W ' + (b.waveIdx + 1) + '/' + b.totalWaves;
      }

      if (liveSub === 'units') {
        if (assaultTeamsBar && b.assaultTeams.length) {
          var tSig = b.assaultTeamIdx + ':' + b.assaultTeams.map(function (t) {
            return t.units.filter(function (u) { return u.alive; }).length;
          }).join(',');
          if (assaultTeamsBar.dataset.sig !== tSig) {
            assaultTeamsBar.dataset.sig = tSig;
            U.clearEl(assaultTeamsBar);
            for (var ti = 0; ti < b.assaultTeams.length; ti++) {
              var tm = b.assaultTeams[ti];
              var aliveN = tm.units.filter(function (u) { return u.alive; }).length;
              var stateTxt = ti === b.assaultTeamIdx ? ('交戦 ' + aliveN + '/' + tm.units.length)
                : (ti < b.assaultTeamIdx ? '戦闘不能' : ('待機 ' + tm.units.length + '人'));
              assaultTeamsBar.appendChild(U.h('div', {
                cls: 'stat-cell',
                style: { borderColor: ti === b.assaultTeamIdx ? '#f5d887' : '#32415e', justifyContent: 'center', fontSize: '10px' },
                text: tm.label + ' ' + stateTxt
              }));
            }
          }
        }
        var sig = b.allies.map(function (u) { return u.uid; }).join(',') + '|' + b.foes.map(function (u) { return u.uid; }).join(',');
        if (sig !== builtSig) {
          builtSig = sig;
          unitCache = Object.create(null);
          U.clearEl(foeListEl);
          U.clearEl(allyListEl);
          for (var fi = 0; fi < b.foes.length; fi++) {
            var fd = buildUnitDom(b.foes[fi]);
            unitCache[b.foes[fi].uid] = fd;
            foeListEl.appendChild(fd.row);
          }
          for (var ai = 0; ai < b.allies.length; ai++) {
            var ad = buildUnitDom(b.allies[ai]);
            unitCache[b.allies[ai].uid] = ad;
            allyListEl.appendChild(ad.row);
          }
          sv.sync();
        }
        for (var fi2 = 0; fi2 < b.foes.length; fi2++) {
          var fu = b.foes[fi2];
          if (unitCache[fu.uid]) syncUnitDom(fu, unitCache[fu.uid]);
        }
        for (var ai2 = 0; ai2 < b.allies.length; ai2++) {
          var au = b.allies[ai2];
          if (unitCache[au.uid]) syncUnitDom(au, unitCache[au.uid]);
        }
        updateSessionPlate();
      } else if (liveSub === 'dps') {
        var sec = Math.max(0.5, b.elapsedSec || 0.5);
        var pool = (b.mode === 'assault' && b.assaultAllUnits.length) ? b.assaultAllUnits : b.allies;
        var vals = pool.map(function (u, idx) {
          var v = 0;
          if (dpsMetric === 'dps') v = Math.round((u.dmgDealt || 0) / sec);
          else if (dpsMetric === 'dmg') v = u.dmgDealt || 0;
          else if (dpsMetric === 'heal') v = u.healDone || 0;
          else if (dpsMetric === 'taken') v = u.dmgTaken || 0;
          else v = u.breakDone || 0;
          var score = (u.dmgDealt || 0) + (u.healDone || 0) * 1.15 + (u.breakDone || 0) * 400;
          return { u: u, v: v, score: score, color: DPS_COLORS[idx % DPS_COLORS.length] };
        });
        var total = 0, maxV = 1, bestScore = 0, mvpUid = '';
        for (var k = 0; k < vals.length; k++) {
          total += vals[k].v;
          if (vals[k].v > maxV) maxV = vals[k].v;
          if (vals[k].score > bestScore) { bestScore = vals[k].score; mvpUid = vals[k].u.uid; }
        }
        var labelMap = { dps: '合計 DPS', dmg: '合計与ダメ', heal: '合計回復', taken: '合計被ダメ', brk: '合計盾破砕' };
        var unitSuf = dpsMetric === 'dps' ? '/s' : (dpsMetric === 'brk' ? '回' : '');
        U.clearEl(dpsHeadMeta);
        dpsHeadMeta.appendChild(U.h('span', { text: labelMap[dpsMetric] + '：' + U.fmtNum(total) + unitSuf }));
        dpsHeadMeta.appendChild(U.h('span', { cls: 'num-mono txt-dim', text: '経過 ' + sec.toFixed(1) + '秒' }));

        U.clearEl(dpsShareEl);
        for (var s = 0; s < vals.length; s++) {
          var pct = total > 0 ? (vals[s].v / total) * 100 : (100 / Math.max(1, vals.length));
          if (pct <= 0.4) continue;
          dpsShareEl.appendChild(U.h('div', {
            cls: 'dps-share-seg',
            style: { width: pct.toFixed(1) + '%', background: vals[s].color }
          }));
        }

        var sorted = vals.slice().sort(function (a, c) { return c.v - a.v; });
        U.clearEl(dpsRowsEl);
        for (var r = 0; r < sorted.length; r++) {
          var item = sorted[r];
          var sharePct = total > 0 ? Math.round((item.v / total) * 100) : 0;
          var barPct = Math.round((item.v / maxV) * 100);
          dpsRowsEl.appendChild(U.h('div', { cls: 'dps-row' }, [
            U.h('div', { cls: 'row-between' }, [
              U.h('span', { cls: 'row-wrap', style: { gap: '4px', fontWeight: '700' } }, [
                U.h('span', { style: { display: 'inline-block', width: '8px', height: '8px', background: item.color } }),
                U.elIcoEl(item.u.el, true),
                b.mode === 'assault' ? U.h('span', { cls: 'tag-chip num-mono', text: '隊' + item.u.teamNo }) : null,
                item.u.shortName,
                (bestScore > 0 && item.u.uid === mvpUid) ? U.h('span', { cls: 'tag-chip txt-gold', style: { borderColor: '#f5d478' }, text: 'MVP' }) : null
              ]),
              U.h('span', { cls: 'num-mono', text: U.fmtNum(item.v) + unitSuf + ' (' + sharePct + '%)' })
            ]),
            U.h('div', { cls: 'meter-bar', style: { height: '6px', marginTop: '3px' } },
              U.h('div', { style: { width: barPct + '%', height: '100%', background: item.color, transition: 'width 0.16s linear' } })
            ),
            U.h('div', { cls: 'txt-dim num-mono', style: { fontSize: '9.5px', marginTop: '2px' },
              text: '与 ' + U.fmtNum(item.u.dmgDealt || 0) + ' / 癒 ' + U.fmtNum(item.u.healDone || 0) + ' / 被 ' + U.fmtNum(item.u.dmgTaken || 0) + ' / 破 ' + (item.u.breakDone || 0)
            })
          ]));
        }
        updateSessionPlate();
        sv.sync();
      } else {
        var topKey = b.log.length + ':' + (b.log[0] ? b.log[0].msg : '');
        if (topKey !== lastLogTop) {
          lastLogTop = topKey;
          U.clearEl(logListEl);
          for (var l = 0; l < b.log.length; l++) {
            logListEl.appendChild(U.h('div', { cls: 'live-log-row txt-sub ' + b.log[l].cls, text: b.log[l].msg }));
          }
          sv.sync();
        }
      }
    }

    tickUpdate();
    sv.restore();
    activeLiveHost = container;
    activeLiveUpdater = tickUpdate;
    liveTimer = root.setInterval(tickUpdate, 160);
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
    }, [U.icoEl(11, 3, true), '×' + spd]));

    var autoOn = Boolean(st.settings.autoLoop);
    bar.appendChild(U.h('button', {
      type: 'button',
      cls: 'btn-pill' + (autoOn ? ' is-on' : ''),
      'aria-label': '自動周回切替',
      onClick: function () {
        IKAI.AUDIO.play('tap');
        st.settings.autoLoop = !st.settings.autoLoop;
        IKAI.STATE.save();
        IKAI.SHELL.toast(st.settings.autoLoop ? '自動周回 ON（勝利で異界メダル獲得）' : '自動周回 OFF');
        render();
        if (activeLiveHost && activeLiveHost.isConnected) mountLiveView(activeLiveHost);
      }
    }, [U.h('span', { cls: 'toggle-ico' + (autoOn ? ' is-on' : '') }), '自動周回']));

    var locked = IKAI.ENGINE && IKAI.ENGINE.isBattleLocked && IKAI.ENGINE.isBattleLocked();
    if (locked) {
      if (IKAI.SHELL && IKAI.SHELL.getActiveTab && IKAI.SHELL.getActiveTab() !== 'sortie') {
        bar.appendChild(U.h('button', {
          type: 'button', cls: 'btn-sec btn-xs', text: '戦況へ',
          onClick: function () { IKAI.AUDIO.play('tab'); IKAI.SHELL.switchTab('sortie'); }
        }));
      }
    } else if (IKAI.ENGINE && IKAI.ENGINE.battle && IKAI.ENGINE.battle.lastStage && IKAI.ENGINE.battle.lastStage.mode !== 'arena') {
      bar.appendChild(U.h('button', {
        type: 'button', cls: 'btn-sec btn-xs', text: '再戦',
        onClick: function () {
          IKAI.AUDIO.play('tap');
          IKAI.ENGINE.restartCurrent();
          if (IKAI.SHELL.getActiveTab() !== 'sortie') IKAI.SHELL.switchTab('sortie');
        }
      }));
    }

    if (IKAI.STATE.isPendingPartyUpdate()) {
      bar.appendChild(U.h('span', { cls: 'tag-chip tag-chip--pending', text: '次戦反映' }));
    }

    if (IKAI.STATE.getPendingOffline()) {
      bar.appendChild(U.h('button', {
        type: 'button', cls: 'btn-pri btn-xs', text: '帰還報酬',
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

  IKAI.BATTLE_BAR = Object.freeze({
    render: render,
    mountLiveView: mountLiveView,
    stopLiveLoop: stopLiveLoop,
    openStatusIconInfo: openStatusIconInfo
  });
})(window);
