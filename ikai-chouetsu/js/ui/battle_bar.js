/* 異界超越 — Lower-Half Quick Control Bar & Zero-Scroll Real-Time Live Battle View (v3.0)
 * - 「周回中」「撤退」 buttons removed from live header (single autoLoop toggle lives in quickbar!)
 * - 戦況 (2-col), DPS (4-row / team switcher), 行動履歴 (strict non-clipping 11-row fixed log) — ZERO vertical scroll!
 * - ZERO meta wording, ZERO ellipsis, ZERO duplicate navigation buttons. */
(function (root) {
  'use strict';
  var IKAI = root.IKAI || (root.IKAI = {});
  var U = IKAI.UTIL;
  var C = IKAI.CONST;

  var liveSub = 'units'; // 'units' | 'dps' | 'log'
  var dpsMetric = 'dps'; // 'dps' | 'dmg' | 'heal' | 'taken' | 'brk'
  var dpsTeamPage = 0;   // 0..2 for 4x3 assault DPS without scrolling!
  var liveTimer = 0;
  var activeLiveHost = null;

  var DPS_COLORS = ['#56c78a', '#f2a44b', '#5cb6f0', '#d182f5'];
  var FIXED_LOG_ROWS = 11;

  function openStatusIconInfo(statusId, dur) {
    var def = statusId === 'break' ? C.BREAK_STATUS : C.STATUSES[statusId];
    if (!def) return;
    IKAI.SHELL.openSheet(def.name, function (box) {
      box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass', style: { marginBottom: '0' } }, [
        U.h('div', { cls: 'row-wrap', style: { gap: '10px', alignItems: 'center' } }, [
          U.h('div', { cls: 'st-codex-box st-ico-btn--' + def.kind }, U.statusIcoEl(statusId, 32)),
          U.h('div', { style: { flex: '1 1 0', minWidth: '0' } }, [
            U.h('div', { cls: 'card-title-row' }, [
              U.h('strong', { style: { fontSize: '14px', color: def.color }, text: def.name }),
              U.h('span', { cls: 'tag-chip', text: C.STATUS_KIND_LABEL[def.kind] || '' }),
              dur > 0 ? U.h('span', { cls: 'tag-chip txt-gold num-mono', text: '残り' + dur }) : null
            ]),
            U.h('div', { style: { marginTop: '4px', fontSize: '11.5px', lineHeight: '1.4' }, text: def.desc })
          ])
        ])
      ]));
    }, null, { noScroll: true, compact: true });
  }

  function statusSig(u) {
    var s = u.broken ? 'B|' : '';
    for (var i = 0; i < u.statuses.length; i++) s += u.statuses[i].id + ':' + u.statuses[i].dur + ',';
    return s;
  }

  function fillStatusStrip(wrap, u, limit) {
    U.clearEl(wrap);
    var shown = 0;
    if (u.broken) {
      wrap.appendChild(U.h('button', {
        type: 'button', cls: 'st-ico-btn st-ico-btn--compact st-ico-btn--break', 'aria-label': 'BREAK',
        onClick: function () { IKAI.AUDIO.play('tap'); openStatusIconInfo('break', 1); }
      }, U.statusIcoEl('break', 16)));
      shown++;
    }
    for (var i = 0; i < u.statuses.length; i++) {
      if (limit && shown >= limit) break;
      (function (st) {
        var sd = C.STATUSES[st.id];
        if (!sd) return;
        wrap.appendChild(U.h('button', {
          type: 'button',
          cls: 'st-ico-btn st-ico-btn--compact st-ico-btn--' + sd.kind,
          'aria-label': sd.name,
          onClick: function () { IKAI.AUDIO.play('tap'); openStatusIconInfo(st.id, st.dur); }
        }, U.statusIcoEl(st.id, 16)));
        shown++;
      })(u.statuses[i]);
    }
    var extra = (u.broken ? 1 : 0) + u.statuses.length - shown;
    if (extra > 0) {
      wrap.appendChild(U.h('span', { cls: 'num-mono txt-dim', style: { fontSize: '8.5px' }, text: '+' + extra }));
    }
  }

  function stopLiveLoop() {
    if (liveTimer) {
      root.clearInterval(liveTimer);
      liveTimer = 0;
    }
    activeLiveHost = null;
  }

  // Format a combat log line cleanly to guarantee ZERO line wrap & ZERO clipping & ZERO ellipsis inside 375px!
  function fitLogText(raw) {
    var s = String(raw || '').replace(/\s+/g, ' ').trim();
    // Crisp domain abbreviations only if over 31 chars (never appends '...'!)
    if (s.length > 32) {
      s = s.replace(/ダメージ/g, '傷')
           .replace(/回復した/g, '回復')
           .replace(/ブレイク/g, 'BREAK')
           .replace(/発動！/g, '！')
           .replace(/の攻撃/g, '')
           .replace(/を撃破！/g, '撃破！');
    }
    return s.length > 34 ? s.slice(0, 34) : s;
  }

  function mountLiveView(container) {
    stopLiveLoop();
    U.clearEl(container);
    var b = IKAI.ENGINE.battle;
    if (!b.stage) return;

    // 1. Clean live header bar (NO duplicate 周回中 button, NO 撤退 button!)
    var lockTextEl = U.h('strong', { cls: 'txt-gold', style: { fontSize: '11px' }, text: b.stage.shortName });
    var metaChipEl = U.h('span', { cls: 'tag-chip txt-ok num-mono', style: { fontSize: '9.5px' }, text: '' });
    var scoreChipEl = U.h('span', { cls: 'tag-chip txt-gold num-mono is-hidden', style: { fontSize: '9.5px' }, text: '' });
    container.appendChild(U.h('div', { cls: 'live-lock-bar', style: { padding: '4px 8px' } }, [
      U.h('div', { cls: 'row-wrap', style: { gap: '5px', minWidth: '0', flex: '1 1 auto', flexWrap: 'nowrap' } }, [
        U.h('span', { cls: 'live-pulse-dot', 'aria-hidden': 'true' }),
        lockTextEl
      ]),
      U.h('div', { cls: 'row-wrap', style: { gap: '4px', flex: '0 0 auto', flexWrap: 'nowrap' } }, [
        scoreChipEl,
        metaChipEl
      ])
    ]));

    // 2. Live Sub-tabs (部隊戦況 / DPS / 行動履歴)
    var subBar = U.h('div', { cls: 'sub-tab-bar', style: { padding: '3px 6px 2px', gap: '3px' } });
    [
      ['units', '戦況'],
      ['dps',   'DPS'],
      ['log',   '行動履歴']
    ].forEach(function (pair) {
      subBar.appendChild(U.h('button', {
        type: 'button',
        cls: 'sub-tab-btn' + (liveSub === pair[0] ? ' is-active' : ''),
        style: { minHeight: '24px', padding: '2px 6px', fontSize: '10.5px' },
        text: pair[1],
        onClick: function () {
          IKAI.AUDIO.play('tab');
          liveSub = pair[0];
          mountLiveView(container);
        }
      }));
    });
    container.appendChild(subBar);

    // 3. ZERO-SCROLL Flex Pane
    var pane = U.h('div', { cls: 'ns-pane' });
    container.appendChild(pane);

    var unitCache = Object.create(null);
    var builtSig = '';
    var allyListEl = null, foeListEl = null, sesStripEl = null;
    var dpsShareEl = null, dpsRowsEl = null, dpsHeadMeta = null, dpsTeamBar = null;
    var logRowEls = [], lastLogKey = '';

    function buildUnitCard(u, isSoloBoss) {
      var hpNumEl = U.h('span', { cls: 'live-card-num num-mono' });
      var subNumEl = U.h('span', { cls: 'live-card-num num-mono' });
      var hpFill = U.h('div', { cls: 'meter-fill' + (u.side === 'ally' ? '' : ' meter-fill--red'), style: { width: '100%' } });
      var shFill = U.h('div', { cls: 'meter-shield', style: { width: '0%' } });
      var subFill = U.h('div', { cls: 'meter-fill ' + (u.side === 'ally' ? 'meter-fill--blue' : 'meter-fill--gold'), style: { width: '0%' } });
      var stWrap = U.h('div', { cls: 'live-card-st' });
      var drEl = isSoloBoss ? U.h('div', { cls: 'row-wrap', style: { gap: '3px', fontSize: '9px' } }) : null;
      var warnEl = isSoloBoss ? U.h('span', { cls: 'tag-chip tag-chip--boss is-hidden', style: { fontSize: '8.5px' }, text: '▲強撃予兆' }) : null;
      var phaseEl = isSoloBoss ? U.h('span', { cls: 'tag-chip num-mono txt-gold', style: { fontSize: '8.5px' }, text: '' }) : null;
      var thumbCls = isSoloBoss ? 'unit-thumb--boss' : 'unit-thumb--xxs';
      var kind = u.side === 'ally' ? 'hero' : (u.isBoss ? 'boss' : 'enemy');
      var card = U.h('div', { cls: 'live-card' + (isSoloBoss ? ' is-boss' : '') }, isSoloBoss ? [
        U.h('div', { cls: 'live-card-top', style: { gap: '6px' } }, [
          U.makeUnitThumb(kind, u.id, thumbCls),
          U.h('div', { style: { flex: '1 1 0', minWidth: '0', display: 'flex', flexDirection: 'column', gap: '2px' } }, [
            U.h('div', { cls: 'row-wrap', style: { gap: '3px' } }, [
              U.h('span', { cls: 'tag-chip tag-chip--boss', style: { fontSize: '8.5px' }, text: 'BOSS' }),
              phaseEl
            ]),
            U.h('div', { cls: 'live-card-name', style: { fontSize: '11px', whiteSpace: 'normal' }, text: u.name || u.shortName }),
            U.h('div', { cls: 'row-wrap', style: { gap: '3px' } }, [U.elIcoEl(u.el), warnEl])
          ])
        ]),
        U.h('div', { cls: 'live-bars-stack', style: { gap: '3px' } }, [
          U.h('div', { cls: 'row-between' }, [U.h('span', { cls: 'live-card-num', text: 'HP' }), hpNumEl]),
          U.h('div', { cls: 'meter-bar', style: { height: '8px' } }, [hpFill, shFill]),
          U.h('div', { cls: 'row-between' }, [U.h('span', { cls: 'live-card-num', text: '盾' }), subNumEl]),
          U.h('div', { cls: 'meter-bar', style: { height: '6px' } }, subFill)
        ]),
        drEl,
        stWrap
      ] : [
        U.h('div', { cls: 'live-card-top' }, [
          U.makeUnitThumb(kind, u.id, thumbCls),
          U.h('div', { style: { flex: '1 1 0', minWidth: '0', display: 'flex', flexDirection: 'column', gap: '1px' } }, [
            U.h('div', { cls: 'row-between', style: { gap: '2px' } }, [
              U.h('span', { cls: 'live-card-name', text: u.shortName }),
              hpNumEl
            ]),
            U.h('div', { cls: 'meter-bar', style: { height: '5px' } }, [hpFill, shFill]),
            U.h('div', { cls: 'meter-bar', style: { height: '3px' } }, subFill)
          ])
        ]),
        U.h('div', { cls: 'row-between', style: { gap: '2px' } }, [stWrap, subNumEl])
      ]);
      return { card: card, hpNumEl: hpNumEl, subNumEl: subNumEl, hpFill: hpFill, shFill: shFill, subFill: subFill, stWrap: stWrap, drEl: drEl, warnEl: warnEl, phaseEl: phaseEl, isSoloBoss: isSoloBoss, lastSt: '' };
    }

    function syncUnitCard(u, dom) {
      var actUid = b.activeUnit ? b.activeUnit.uid : '';
      dom.card.classList.toggle('is-active', u.alive && u.uid === actUid);
      dom.card.classList.toggle('is-dead', !u.alive);
      var hpPct = Math.max(0, Math.min(100, (u.hp / Math.max(1, u.maxHp)) * 100));
      dom.hpFill.style.width = hpPct.toFixed(1) + '%';
      var barPct = u.shieldBar > 0 ? Math.min(100, (u.shieldBar / Math.max(1, u.maxHp)) * 100) : 0;
      dom.shFill.style.width = barPct.toFixed(1) + '%';
      dom.hpNumEl.textContent = dom.isSoloBoss
        ? (b.mode === 'assault' ? '総力試練' : (U.fmtNum(Math.max(0, Math.round(u.hp))) + '/' + U.fmtNum(u.maxHp)))
        : (Math.round(hpPct) + '%');

      if (u.side === 'ally') {
        var bAv = IKAI.FORMULAS.baseAV(IKAI.FORMULAS.getEffSpd(u));
        var avPct = u.alive ? Math.max(0, Math.min(100, (1 - Math.max(0, u.av) / Math.max(1, bAv)) * 100)) : 0;
        dom.subFill.style.width = avPct.toFixed(1) + '%';
        dom.subNumEl.textContent = u.alive ? (u.av <= 0.5 ? 'RDY' : ('AV' + Math.round(u.av))) : '倒';
      } else {
        var shMax = Math.max(1, u.maxBreak || 1);
        var shCur = Math.max(0, u.curBreak || 0);
        var shP = u.broken ? 0 : Math.max(0, Math.min(100, (shCur / shMax) * 100));
        dom.subFill.style.width = shP.toFixed(1) + '%';
        dom.subNumEl.textContent = u.broken ? 'BREAK' : (dom.isSoloBoss ? ('盾 ' + shCur + '/' + shMax) : ('盾' + shCur));
      }
      if (dom.isSoloBoss) {
        if (dom.phaseEl) {
          dom.phaseEl.textContent = u.bossPhases > 1 ? ('段階 ' + (u.curPhase || 1) + '/' + u.bossPhases) : '';
          dom.phaseEl.classList.toggle('is-hidden', !(u.bossPhases > 1));
        }
        if (dom.warnEl) {
          var nextUlt = Boolean(u.skills && u.skills.length >= 3 && u.cds && (u.cds[2] || 0) <= 0 && !u.hasStatus('silence') && !u.broken);
          dom.warnEl.classList.toggle('is-hidden', !nextUlt || !u.alive);
        }
        if (dom.drEl) {
          var drStep = u.ccDrStage || 0;
          var drPct = [100, 50, 25, 0][Math.min(3, drStep)];
          dom.drEl.textContent = '妨害 ' + drPct + '% ／ AV ' + Math.max(0, Math.round(u.av));
        }
      }
      var sig = statusSig(u);
      if (sig !== dom.lastSt) {
        dom.lastSt = sig;
        fillStatusStrip(dom.stWrap, u, dom.isSoloBoss ? 12 : 5);
      }
    }

    function updateSessionStrip() {
      if (!sesStripEl || !b.session) return;
      var ses = b.session;
      var wins = ses.wins || 0;
      var losses = Math.max(0, (ses.runs || 0) - wins);
      var kept = ses.kept || 0;
      var soldShards = ses.soldShards || 0;
      U.clearEl(sesStripEl);
      sesStripEl.appendChild(U.h('span', { cls: 'num-mono txt-ok', text: wins + '勝' + (losses > 0 ? ' ' + losses + '敗' : '') }));
      sesStripEl.appendChild(U.h('span', { cls: 'num-mono txt-gold', text: '金+' + U.fmtNum(ses.gold || 0) }));
      sesStripEl.appendChild(U.h('span', { cls: 'num-mono', text: '装+' + kept }));
      if (soldShards > 0) {
        sesStripEl.appendChild(U.h('span', { cls: 'num-mono txt-sub', text: '欠片+' + soldShards }));
      }
      if ((ses.medal || 0) > 0) {
        sesStripEl.appendChild(U.h('span', { cls: 'num-mono txt-ok', text: '異界+' + ses.medal }));
      }
    }

    if (liveSub === 'units') {
      var cols = U.h('div', { cls: 'live-cols-2' });
      allyListEl = U.h('div', { cls: 'live-col-list' });
      foeListEl = U.h('div', { cls: 'live-col-list' });
      cols.appendChild(U.h('div', { cls: 'live-col' }, [U.h('div', { cls: 'live-col-hd', text: '味方部隊' }), allyListEl]));
      cols.appendChild(U.h('div', { cls: 'live-col' }, [U.h('div', { cls: 'live-col-hd', text: '敵部隊' }), foeListEl]));
      pane.appendChild(cols);
      sesStripEl = U.h('div', { cls: 'live-ses-strip' });
      pane.appendChild(sesStripEl);
    } else if (liveSub === 'dps') {
      var mBar = U.h('div', { cls: 'row-between', style: { gap: '3px', flex: '0 0 auto' } });
      var pills = U.h('div', { cls: 'row-wrap', style: { gap: '2px' } });
      [['dps', 'DPS'], ['dmg', '与傷'], ['heal', '回復'], ['taken', '被傷'], ['brk', '破砕']].forEach(function (mp) {
        pills.appendChild(U.h('button', {
          type: 'button',
          cls: 'btn-pill btn-xs' + (dpsMetric === mp[0] ? ' is-gold' : ''),
          style: { minHeight: '22px', padding: '1px 7px', fontSize: '9.5px' },
          text: mp[1],
          onClick: function () { IKAI.AUDIO.play('tap'); dpsMetric = mp[0]; mountLiveView(container); }
        }));
      });
      mBar.appendChild(pills);
      if (b.mode === 'assault') {
        dpsTeamBar = U.h('div', { cls: 'row-wrap', style: { gap: '2px' } });
        mBar.appendChild(dpsTeamBar);
      }
      pane.appendChild(mBar);
      dpsHeadMeta = U.h('div', { cls: 'row-between num-mono', style: { fontSize: '10px', flex: '0 0 auto', padding: '0 2px' } });
      dpsShareEl = U.h('div', { cls: 'dps-share-strip', style: { margin: '0', height: '8px', flex: '0 0 auto' } });
      dpsRowsEl = U.h('div', { cls: 'dps-rows-4' });
      pane.appendChild(dpsHeadMeta);
      pane.appendChild(dpsShareEl);
      pane.appendChild(dpsRowsEl);
      sesStripEl = U.h('div', { cls: 'live-ses-strip' });
      pane.appendChild(sesStripEl);
    } else {
      // STRICT 11-ROW FIXED NON-CLIPPING LOG (zero vertical scroll!)
      var logGrid = U.h('div', { cls: 'live-log-11' });
      logRowEls = [];
      for (var r = 0; r < FIXED_LOG_ROWS; r++) {
        var lr = U.h('div', { cls: 'live-log-11-row txt-dim', text: '' });
        logRowEls.push(lr);
        logGrid.appendChild(lr);
      }
      pane.appendChild(logGrid);
    }

    function tickUpdate() {
      if (!container.isConnected || !b.stage) { stopLiveLoop(); return; }
      lockTextEl.textContent = b.stage.shortName;
      var wCnt = (b.stage.waves && b.stage.waves.length) || 1;
      if (b.phase === 'walk' || b.phase === 'wave_clear') metaChipEl.textContent = '移動中 ' + (b.waveIdx + 1) + '/' + wCnt;
      else if (b.phase === 'team_swap') metaChipEl.textContent = '部隊交代';
      else if (b.mode === 'assault') metaChipEl.textContent = '第' + ((b.assaultTeamIdx || 0) + 1) + '隊';
      else metaChipEl.textContent = wCnt > 1 ? ((b.waveIdx + 1) + '/' + wCnt + '戦') : '交戦中';

      if (b.mode === 'assault') {
        scoreChipEl.classList.remove('is-hidden');
        scoreChipEl.textContent = '得点 ' + U.fmtNum(b.assaultScore || 0);
      } else {
        scoreChipEl.classList.add('is-hidden');
      }

      if (liveSub === 'units') {
        var sig = b.allies.map(function (u) { return u.uid; }).join(',') + '|' + b.foes.map(function (u) { return u.uid; }).join(',');
        if (sig !== builtSig) {
          builtSig = sig;
          unitCache = Object.create(null);
          U.clearEl(allyListEl);
          U.clearEl(foeListEl);
          b.allies.forEach(function (u) {
            var d = buildUnitCard(u, false);
            unitCache[u.uid] = d;
            allyListEl.appendChild(d.card);
          });
          var soloBoss = b.foes.length === 1 && b.foes[0].isBoss;
          foeListEl.classList.toggle('live-col-list--boss', soloBoss);
          b.foes.forEach(function (u) {
            var d = buildUnitCard(u, soloBoss);
            unitCache[u.uid] = d;
            foeListEl.appendChild(d.card);
          });
        }
        for (var i = 0; i < b.allies.length; i++) {
          var au = b.allies[i];
          if (unitCache[au.uid]) syncUnitCard(au, unitCache[au.uid]);
        }
        for (var j = 0; j < b.foes.length; j++) {
          var fu = b.foes[j];
          if (unitCache[fu.uid]) syncUnitCard(fu, unitCache[fu.uid]);
        }
        updateSessionStrip();
      } else if (liveSub === 'dps') {
        var sec = Math.max(0.5, b.elapsedSec || 0.5);
        var pool = b.allies;
        if (b.mode === 'assault' && b.assaultTeams && b.assaultTeams.length) {
          if (dpsTeamBar && !dpsTeamBar.childNodes.length) {
            for (var ti = 0; ti < b.assaultTeams.length; ti++) {
              (function (idx) {
                dpsTeamBar.appendChild(U.h('button', {
                  type: 'button',
                  cls: 'btn-sec btn-xs' + (dpsTeamPage === idx ? ' is-active' : ''),
                  style: { minHeight: '20px', padding: '1px 5px', fontSize: '9px' },
                  text: '隊' + (idx + 1),
                  onClick: function () { IKAI.AUDIO.play('tap'); dpsTeamPage = idx; mountLiveView(container); }
                }));
              })(ti);
            }
          }
          var tmObj = b.assaultTeams[Math.min(dpsTeamPage, b.assaultTeams.length - 1)];
          pool = (tmObj && tmObj.units) || b.allies;
        }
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
        var labelMap = { dps: '総DPS', dmg: '総与傷', heal: '総回復', taken: '総被傷', brk: '総破砕' };
        var unitSuf = dpsMetric === 'dps' ? '/s' : (dpsMetric === 'brk' ? '回' : '');
        U.clearEl(dpsHeadMeta);
        dpsHeadMeta.appendChild(U.h('strong', { cls: 'txt-gold', text: labelMap[dpsMetric] + ' ' + U.fmtNum(total) + unitSuf }));
        dpsHeadMeta.appendChild(U.h('span', { cls: 'txt-dim', text: sec.toFixed(1) + '秒' }));

        U.clearEl(dpsShareEl);
        for (var s = 0; s < vals.length; s++) {
          var pct = total > 0 ? (vals[s].v / total) * 100 : (100 / Math.max(1, vals.length));
          if (pct <= 0.4) continue;
          dpsShareEl.appendChild(U.h('div', { cls: 'dps-share-seg', style: { width: pct.toFixed(1) + '%', background: vals[s].color } }));
        }

        var sorted = vals.slice().sort(function (a, c) { return c.v - a.v; });
        U.clearEl(dpsRowsEl);
        for (var r2 = 0; r2 < 4; r2++) {
          var item = sorted[r2];
          if (!item) {
            dpsRowsEl.appendChild(U.h('div', { cls: 'dps-card-ns txt-dim', style: { opacity: '0.28', alignItems: 'center' }, text: '—' }));
            continue;
          }
          var sharePct = total > 0 ? Math.round((item.v / total) * 100) : 0;
          var barPct = Math.round((item.v / maxV) * 100);
          dpsRowsEl.appendChild(U.h('div', { cls: 'dps-card-ns' }, [
            U.h('div', { cls: 'row-between' }, [
              U.h('span', { cls: 'row-wrap', style: { gap: '4px', fontWeight: '700', flexWrap: 'nowrap' } }, [
                U.h('span', { style: { display: 'inline-block', width: '7px', height: '7px', background: item.color } }),
                U.elIcoEl(item.u.el),
                item.u.shortName,
                (bestScore > 0 && item.u.uid === mvpUid) ? U.h('span', { cls: 'tag-chip txt-gold', style: { fontSize: '8.5px', borderColor: '#f5d478' }, text: 'MVP' }) : null
              ]),
              U.h('strong', { cls: 'num-mono', text: U.fmtNum(item.v) + unitSuf + ' (' + sharePct + '%)' })
            ]),
            U.h('div', { cls: 'meter-bar', style: { height: '6px' } },
              U.h('div', { style: { width: barPct + '%', height: '100%', background: item.color, transition: 'width 0.14s linear' } })
            ),
            U.h('div', { cls: 'txt-dim num-mono', style: { fontSize: '9px' },
              text: '与' + U.fmtNum(item.u.dmgDealt || 0) + ' / 癒' + U.fmtNum(item.u.healDone || 0) + ' / 被' + U.fmtNum(item.u.dmgTaken || 0) + ' / 破' + (item.u.breakDone || 0)
            })
          ]));
        }
        updateSessionStrip();
      } else {
        var topKey = b.log.length + ':' + (b.log[0] ? b.log[0].msg : '');
        if (topKey !== lastLogKey) {
          lastLogKey = topKey;
          for (var l = 0; l < FIXED_LOG_ROWS; l++) {
            var entry = b.log[l];
            var el = logRowEls[l];
            if (entry) {
              el.className = 'live-log-11-row ' + (entry.cls || 'txt-sub');
              el.textContent = fitLogText(entry.msg);
            } else {
              el.className = 'live-log-11-row txt-dim';
              el.textContent = '';
            }
          }
        }
      }
    }

    tickUpdate();
    activeLiveHost = container;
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
    }, [U.icoEl(11, 3), '×' + spd]));

    var b = IKAI.ENGINE && IKAI.ENGINE.battle;
    var inTower = b && b.mode === 'tower' && IKAI.ENGINE.isBattleLocked && IKAI.ENGINE.isBattleLocked();
    if (inTower) {
      var tAuto = Boolean(st.settings.towerAutoClimb);
      bar.appendChild(U.h('button', {
        type: 'button',
        cls: 'btn-pill' + (tAuto ? ' is-on' : ''),
        'aria-label': '自動登頂切替',
        onClick: function () {
          IKAI.AUDIO.play('tap');
          st.settings.towerAutoClimb = !st.settings.towerAutoClimb;
          IKAI.STATE.save();
          IKAI.SHELL.toast(st.settings.towerAutoClimb ? '自動登頂 ON' : 'この階で終了します');
          render();
        }
      }, [U.h('span', { cls: 'toggle-ico' + (tAuto ? ' is-on' : '') }), '自動登頂']));
    } else {
      var autoOn = Boolean(st.settings.autoLoop);
      bar.appendChild(U.h('button', {
        type: 'button',
        cls: 'btn-pill' + (autoOn ? ' is-on' : ''),
        'aria-label': '自動周回切替',
        onClick: function () {
          IKAI.AUDIO.play('tap');
          st.settings.autoLoop = !st.settings.autoLoop;
          IKAI.STATE.save();
          IKAI.SHELL.toast(st.settings.autoLoop ? '自動周回 ON' : 'この戦いで終了します');
          render();
        }
      }, [U.h('span', { cls: 'toggle-ico' + (autoOn ? ' is-on' : '') }), '自動周回']));
    }

    var locked = IKAI.ENGINE && IKAI.ENGINE.isBattleLocked && IKAI.ENGINE.isBattleLocked();
    if (!locked && b && b.lastStage && b.lastStage.mode !== 'arena') {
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
      var sesW = (b && b.session) ? b.session.wins : 0;
      bar.appendChild(U.h('span', { cls: 'qb-stat num-mono' }, [
        (st.settings.autoLoop && sesW > 0) ? U.h('span', { cls: 'tag-chip txt-ok', text: sesW + '勝' }) : null,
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
