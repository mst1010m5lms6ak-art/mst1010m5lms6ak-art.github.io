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
  var dpsRafId = 0;
  var activeLiveHost = null;

  var DPS_COLORS = ['#56c78a', '#f2a44b', '#5cb6f0', '#d182f5'];
  var FIXED_LOG_ROWS = 11;

  function statusSig(u) {
    var s = u.broken ? 'B|' : '';
    for (var i = 0; i < u.statuses.length; i++) s += u.statuses[i].id + ':' + u.statuses[i].dur + ',';
    return s;
  }

  // Non-interactive 16x16 status emblem strip (tap-for-details removed; full 27-entry list stays in Codex!)
  function fillStatusStrip(wrap, u, limit) {
    U.clearEl(wrap);
    var shown = 0;
    if (u.broken) {
      wrap.appendChild(U.h('span', {
        cls: 'st-ico-chip st-ico-btn--compact st-ico-btn--break', 'aria-label': 'BREAK'
      }, U.statusIcoEl('break', 16)));
      shown++;
    }
    for (var i = 0; i < u.statuses.length; i++) {
      if (limit && shown >= limit) break;
      var st = u.statuses[i];
      var sd = C.STATUSES[st.id];
      if (!sd) continue;
      wrap.appendChild(U.h('span', {
        cls: 'st-ico-chip st-ico-btn--compact st-ico-btn--' + sd.kind,
        'aria-label': sd.name
      }, U.statusIcoEl(st.id, 16)));
      shown++;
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
    if (dpsRafId && root.cancelAnimationFrame) {
      root.cancelAnimationFrame(dpsRafId);
      dpsRafId = 0;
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
    var dpsHeadTotalEl = null, dpsHeadSecEl = null;
    var dpsPoolSig = '', dpsCards = Object.create(null), dpsSegs = Object.create(null), dpsPlaceholders = [], dpsTrays = [];
    var dpsSmooth = { inited: false, total: 0, sec: 0.5, lastTotalTxt: '', lastSecTxt: '', lastTs: 0, lastDrawTs: 0, units: Object.create(null) };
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
            U.h('div', { cls: 'live-card-name live-card-name--boss', text: u.name || u.shortName }),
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
      if (dom.lastSt !== 'skip') {
        var sig = statusSig(u);
        if (sig !== dom.lastSt) {
          dom.lastSt = sig;
          fillStatusStrip(dom.stWrap, u, dom.isSoloBoss ? 12 : 5);
        }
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
      dpsHeadTotalEl = U.h('strong', { cls: 'txt-gold', text: '' });
      dpsHeadSecEl = U.h('span', { cls: 'txt-dim', text: '' });
      dpsHeadMeta = U.h('div', { cls: 'row-between num-mono', style: { fontSize: '10px', flex: '0 0 auto', padding: '0 2px' } }, [
        dpsHeadTotalEl,
        dpsHeadSecEl
      ]);
      dpsShareEl = U.h('div', { cls: 'dps-share-strip', style: { margin: '0', height: '8px', flex: '0 0 auto' } });
      dpsRowsEl = U.h('div', { cls: 'dps-rows-4 is-smooth' });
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

    var DPS_LABEL_MAP = { dps: '総DPS', dmg: '総与傷', heal: '総回復', taken: '総被傷', brk: '総破砕' };

    function getDpsPool() {
      var src = (b.mode === 'assault' && b.assaultAllUnits && b.assaultAllUnits.length) ? b.assaultAllUnits : b.allies;
      if (b.mode === 'assault' && src.length > 4) {
        var pages = Math.ceil(src.length / 4);
        if (dpsTeamPage >= pages) dpsTeamPage = 0;
        if (dpsTeamBar && !dpsTeamBar.childNodes.length) {
          for (var pi = 0; pi < pages; pi++) {
            (function (idx) {
              var sNum = idx * 4 + 1;
              var eNum = Math.min(src.length, (idx + 1) * 4);
              dpsTeamBar.appendChild(U.h('button', {
                type: 'button',
                cls: 'btn-sec btn-xs' + (dpsTeamPage === idx ? ' is-active' : ''),
                style: { minHeight: '20px', padding: '1px 5px', fontSize: '9px' },
                text: sNum + '〜' + eNum,
                onClick: function () { IKAI.AUDIO.play('tap'); dpsTeamPage = idx; mountLiveView(container); }
              }));
            })(pi);
          }
        }
        return src.slice(dpsTeamPage * 4, dpsTeamPage * 4 + 4);
      }
      return src;
    }

    function ensureDpsDom(pool) {
      var sig = dpsMetric + '|' + pool.map(function (u) { return u.uid; }).join(',');
      if (sig === dpsPoolSig) return;
      dpsPoolSig = sig;
      dpsCards = Object.create(null);
      dpsSegs = Object.create(null);
      dpsPlaceholders = [];
      dpsTrays = [];
      dpsSmooth.inited = false;
      dpsSmooth.units = Object.create(null);
      dpsSmooth.lastTotalTxt = '';
      dpsSmooth.lastSecTxt = '';
      U.clearEl(dpsShareEl);
      U.clearEl(dpsRowsEl);

      // Persistent recessed slot backplates so multi-row rank swaps never show a blank hole!
      for (var trIdx = 0; trIdx < 4; trIdx++) {
        var tray = U.h('div', { cls: 'dps-slot-tray', 'aria-hidden': 'true' });
        dpsRowsEl.appendChild(tray);
        dpsTrays.push(tray);
      }

      for (var i = 0; i < Math.min(4, pool.length); i++) {
        var u = pool[i];
        var col = DPS_COLORS[i % DPS_COLORS.length];
        var seg = U.h('div', { cls: 'dps-share-seg', style: { width: (100 / Math.max(1, pool.length)).toFixed(2) + '%', background: col } });
        dpsShareEl.appendChild(seg);
        dpsSegs[u.uid] = seg;

        var mvpEl = U.h('span', { cls: 'tag-chip txt-gold is-hidden', style: { fontSize: '8.5px', borderColor: '#f5d478' }, text: 'MVP' });
        var valEl = U.h('strong', { cls: 'num-mono', text: '0 (0%)' });
        var barFill = U.h('div', { cls: 'dps-bar-fill', style: { width: '0%', background: col } });
        var subEl = U.h('div', { cls: 'txt-dim num-mono', style: { fontSize: '9px' }, text: '与0 / 癒0 / 被0 / 破0' });
        var card = U.h('div', { cls: 'dps-card-ns is-floating' }, [
          U.h('div', { cls: 'row-between' }, [
            U.h('span', { cls: 'row-wrap', style: { gap: '4px', fontWeight: '700', flexWrap: 'nowrap' } }, [
              U.h('span', { style: { display: 'inline-block', width: '7px', height: '7px', background: col } }),
              U.elIcoEl(u.el),
              u.shortName,
              mvpEl
            ]),
            valEl
          ]),
          U.h('div', { cls: 'meter-bar', style: { height: '6px' } }, barFill),
          subEl
        ]);
        dpsRowsEl.appendChild(card);
        dpsCards[u.uid] = { card: card, mvpEl: mvpEl, valEl: valEl, barFill: barFill, subEl: subEl, lastVal: '', lastSub: '', lastMvp: false };
      }
      for (var pIdx = pool.length; pIdx < 4; pIdx++) {
        var ph = U.h('div', { cls: 'dps-card-ns is-floating txt-dim', style: { opacity: '0.28', alignItems: 'center' }, text: '—' });
        dpsRowsEl.appendChild(ph);
        dpsPlaceholders.push({ el: ph, slot: pIdx });
      }
    }

    function stepDpsSmooth(nowTs, snap) {
      if (liveSub !== 'dps' || !dpsRowsEl || !container.isConnected || !b.stage) return;
      var pool = getDpsPool().slice(0, 4);
      ensureDpsDom(pool);

      var dt = dpsSmooth.lastTs ? Math.min(0.08, Math.max(0.001, (nowTs - dpsSmooth.lastTs) / 1000)) : 0.016;
      dpsSmooth.lastTs = nowTs;
      var kVal = (snap || !dpsSmooth.inited) ? 1 : (1 - Math.exp(-11.0 * dt));
      var kBar = (snap || !dpsSmooth.inited) ? 1 : (1 - Math.exp(-10.0 * dt));
      var kPos = (snap || !dpsSmooth.inited) ? 1 : (1 - Math.exp(-18.0 * dt));

      var rawSec = Math.max(0.5, b.elapsedSec || 0.5);
      // Smoothly advance elapsed time between frames (snaps downward on new battle/wave reset!)
      if (!dpsSmooth.inited || rawSec < dpsSmooth.sec - 0.1) dpsSmooth.sec = rawSec;
      else dpsSmooth.sec += (rawSec - dpsSmooth.sec) * kVal;

      var items = [];
      var rawTotal = 0, rawMax = 0, bestScore = 0, mvpUid = '';
      for (var i = 0; i < pool.length; i++) {
        var u = pool[i];
        var dmg = u.dmgDealt || 0, heal = u.healDone || 0, taken = u.dmgTaken || 0, brk = u.breakDone || 0;
        var rv = dpsMetric === 'dps' ? (dmg / rawSec)
          : dpsMetric === 'dmg' ? dmg
          : dpsMetric === 'heal' ? heal
          : dpsMetric === 'taken' ? taken : brk;
        var score = dmg + heal * 1.15 + brk * 400;
        rawTotal += rv;
        if (rv > rawMax) rawMax = rv;
        if (score > bestScore) { bestScore = score; mvpUid = u.uid; }
        items.push({ u: u, rv: rv, dmg: dmg, heal: heal, taken: taken, brk: brk, origIdx: i });
      }
      var safeMax = rawMax > 0.001 ? rawMax : 1;
      var sorted = items.slice().sort(function (a, c) {
        if (Math.abs(c.rv - a.rv) > 0.001) return c.rv - a.rv;
        return a.origIdx - c.origIdx;
      });
      var rankOf = Object.create(null);
      for (var ri = 0; ri < sorted.length; ri++) rankOf[sorted[ri].u.uid] = ri;

      if (!dpsSmooth.inited || rawTotal < dpsSmooth.total * 0.25 && rawTotal === 0) dpsSmooth.total = rawTotal;
      else dpsSmooth.total += (rawTotal - dpsSmooth.total) * kVal;

      var unitSuf = dpsMetric === 'dps' ? '/s' : (dpsMetric === 'brk' ? '回' : '');
      var totalTxt = DPS_LABEL_MAP[dpsMetric] + ' ' + U.fmtNum(Math.round(dpsSmooth.total)) + unitSuf;
      if (totalTxt !== dpsSmooth.lastTotalTxt) {
        dpsSmooth.lastTotalTxt = totalTxt;
        dpsHeadTotalEl.textContent = totalTxt;
      }
      var secTxt = dpsSmooth.sec.toFixed(1) + '秒';
      if (secTxt !== dpsSmooth.lastSecTxt) {
        dpsSmooth.lastSecTxt = secTxt;
        dpsHeadSecEl.textContent = secTxt;
      }

      var hostH = dpsRowsEl.clientHeight;
      var gap = 4;
      var rowH = hostH > 20 ? (hostH - gap * 3) / 4 : 0;
      var eqShare = 100 / Math.max(1, items.length);

      for (var ti2 = 0; ti2 < dpsTrays.length; ti2++) {
        var trEl = dpsTrays[ti2];
        if (rowH > 0) {
          trEl.style.top = '0px';
          trEl.style.height = rowH.toFixed(2) + 'px';
          trEl.style.transform = 'translate3d(0,' + (ti2 * (rowH + gap)).toFixed(2) + 'px,0)';
        } else {
          trEl.style.transform = '';
          trEl.style.height = 'calc((100% - 12px) / 4)';
          trEl.style.top = 'calc(' + ti2 + ' * ((100% + 4px) / 4))';
        }
      }

      for (var j = 0; j < items.length; j++) {
        var it = items[j];
        var uid = it.u.uid;
        var tgtShare = rawTotal > 0 ? (it.rv / rawTotal) * 100 : eqShare;
        var tgtLabelShare = rawTotal > 0 ? (it.rv / rawTotal) * 100 : 0;
        var tgtBar = rawMax > 0 ? (it.rv / safeMax) * 100 : 0;
        var tgtSlot = rankOf[uid];

        var sd = dpsSmooth.units[uid];
        var didReset = Boolean(sd && (it.dmg < sd.dmg - 0.5 || it.heal < sd.heal - 0.5 || it.taken < sd.taken - 0.5 || it.brk < sd.brk - 0.5));
        if (!sd || didReset) {
          sd = { v: it.rv, dmg: it.dmg, heal: it.heal, taken: it.taken, brk: it.brk, share: tgtShare, lShare: tgtLabelShare, bar: tgtBar, slotY: tgtSlot };
          dpsSmooth.units[uid] = sd;
        } else {
          sd.v      += (it.rv - sd.v) * kVal;
          sd.dmg    += (it.dmg - sd.dmg) * kVal;
          sd.heal   += (it.heal - sd.heal) * kVal;
          sd.taken  += (it.taken - sd.taken) * kVal;
          sd.brk    += (it.brk - sd.brk) * kVal;
          sd.share  += (tgtShare - sd.share) * kBar;
          sd.lShare += (tgtLabelShare - sd.lShare) * kBar;
          sd.bar    += (tgtBar - sd.bar) * kBar;
          sd.slotY  += (tgtSlot - sd.slotY) * kPos;
          if (Math.abs(it.rv - sd.v) < 0.08) sd.v = it.rv;
          if (Math.abs(it.dmg - sd.dmg) < 0.2) sd.dmg = it.dmg;
          if (Math.abs(it.heal - sd.heal) < 0.2) sd.heal = it.heal;
          if (Math.abs(it.taken - sd.taken) < 0.2) sd.taken = it.taken;
          if (Math.abs(it.brk - sd.brk) < 0.08) sd.brk = it.brk;
          if (Math.abs(tgtSlot - sd.slotY) < 0.002) sd.slotY = tgtSlot;
        }

        var segEl = dpsSegs[uid];
        if (segEl) segEl.style.width = Math.max(0, sd.share).toFixed(2) + '%';

        var dom = dpsCards[uid];
        if (!dom) continue;
        var isMvp = (bestScore > 0 && uid === mvpUid);
        if (isMvp !== dom.lastMvp) {
          dom.lastMvp = isMvp;
          dom.mvpEl.classList.toggle('is-hidden', !isMvp);
        }
        var vTxt = U.fmtNum(Math.round(sd.v)) + unitSuf + ' (' + Math.round(sd.lShare) + '%)';
        if (vTxt !== dom.lastVal) {
          dom.lastVal = vTxt;
          dom.valEl.textContent = vTxt;
        }
        var sTxt = '与' + U.fmtNum(Math.round(sd.dmg)) + ' / 癒' + U.fmtNum(Math.round(sd.heal)) + ' / 被' + U.fmtNum(Math.round(sd.taken)) + ' / 破' + Math.round(sd.brk);
        if (sTxt !== dom.lastSub) {
          dom.lastSub = sTxt;
          dom.subEl.textContent = sTxt;
        }
        dom.barFill.style.width = Math.max(0, Math.min(100, sd.bar)).toFixed(2) + '%';
        var isRising = (sd.slotY > tgtSlot + 0.06);
        dom.card.classList.toggle('is-overtaking', isRising);
        dom.card.style.zIndex = String(isRising ? (20 - tgtSlot) : (10 - tgtSlot));
        if (rowH > 0) {
          dom.card.style.top = '0px';
          dom.card.style.height = rowH.toFixed(2) + 'px';
          dom.card.style.transform = 'translate3d(0,' + (sd.slotY * (rowH + gap)).toFixed(2) + 'px,0)';
        } else {
          dom.card.style.transform = '';
          dom.card.style.height = 'calc((100% - 12px) / 4)';
          dom.card.style.top = 'calc(' + sd.slotY.toFixed(3) + ' * ((100% + 4px) / 4))';
        }
      }
      for (var pi = 0; pi < dpsPlaceholders.length; pi++) {
        var pe = dpsPlaceholders[pi];
        if (rowH > 0) {
          pe.el.style.top = '0px';
          pe.el.style.height = rowH.toFixed(2) + 'px';
          pe.el.style.transform = 'translate3d(0,' + (pe.slot * (rowH + gap)).toFixed(2) + 'px,0)';
        } else {
          pe.el.style.transform = '';
          pe.el.style.height = 'calc((100% - 12px) / 4)';
          pe.el.style.top = 'calc(' + pe.slot + ' * ((100% + 4px) / 4))';
        }
      }
      dpsSmooth.inited = true;
    }

    function runDpsRaf(ts) {
      if (liveSub !== 'dps' || !container.isConnected || !b.stage) { dpsRafId = 0; return; }
      var stCfg = IKAI.STATE.get();
      var isEco = Boolean(stCfg && stCfg.settings && stCfg.settings.smoothMode === 'eco');
      if (!isEco || (ts - dpsSmooth.lastDrawTs) >= 32) {
        dpsSmooth.lastDrawTs = ts;
        stepDpsSmooth(ts, false);
      }
      dpsRafId = root.requestAnimationFrame(runDpsRaf);
    }

    function tickUpdate() {
      if (!container.isConnected || !b.stage) { stopLiveLoop(); return; }
      lockTextEl.textContent = b.stage.shortName;
      var wCnt = (b.stage.waves && b.stage.waves.length) || 1;
      if (b.phase === 'walk' || b.phase === 'wave_clear') metaChipEl.textContent = '移動中 ' + (b.waveIdx + 1) + '/' + wCnt;
      else if (b.mode === 'assault') {
        var alAlive = b.allies.filter(function (x) { return x.alive; }).length;
        metaChipEl.textContent = '全員 ' + alAlive + '/' + b.allies.length;
      }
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
          var isCrowd = (b.mode === 'assault' && b.allies.length > 4);
          allyListEl.className = isCrowd ? 'live-assault-grid' : 'live-col-list';
          if (allyListEl.parentNode && allyListEl.parentNode.parentNode) {
            allyListEl.parentNode.parentNode.classList.toggle('is-assault-crowd', isCrowd);
          }
          b.allies.forEach(function (u) {
            if (isCrowd) {
              var hpF = U.h('div', { cls: 'meter-fill', style: { width: '100%' } });
              var shF = U.h('div', { cls: 'meter-shield', style: { width: '0%' } });
              var avF = U.h('div', { cls: 'meter-fill meter-fill--blue', style: { width: '0%' } });
              var hpN = U.h('span', { cls: 'live-a-hp num-mono' });
              var sbN = U.h('span', { style: { display: 'none' } });
              var stW = U.h('span', { style: { display: 'none' } });
              var cell = U.h('div', { cls: 'live-a-cell' }, [
                U.makeUnitThumb('hero', u.id, 'unit-thumb--xxs'),
                U.h('span', { cls: 'live-a-nm', text: u.shortName }),
                U.h('div', { cls: 'live-a-bars' }, [
                  U.h('div', { cls: 'meter-bar', style: { height: '4px' } }, [hpF, shF]),
                  U.h('div', { cls: 'meter-bar', style: { height: '2.5px' } }, avF)
                ]),
                hpN
              ]);
              unitCache[u.uid] = { card: cell, hpNumEl: hpN, subNumEl: sbN, hpFill: hpF, shFill: shF, subFill: avF, stWrap: stW, drEl: null, warnEl: null, phaseEl: null, isSoloBoss: false, lastSt: 'skip' };
              allyListEl.appendChild(cell);
            } else {
              var d = buildUnitCard(u, false);
              unitCache[u.uid] = d;
              allyListEl.appendChild(d.card);
            }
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
        if (!dpsRafId && root.requestAnimationFrame) {
          dpsSmooth.lastTs = root.performance ? root.performance.now() : Date.now();
          stepDpsSmooth(dpsSmooth.lastTs, !dpsSmooth.inited);
          dpsRafId = root.requestAnimationFrame(runDpsRaf);
        } else if (!root.requestAnimationFrame) {
          stepDpsSmooth(Date.now(), true);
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

    if (IKAI.STATE.getPendingOffline()) {
      bar.appendChild(U.h('button', {
        type: 'button', cls: 'btn-pri btn-xs', text: '帰還報酬',
        onClick: function () { IKAI.AUDIO.play('coin'); IKAI.SHELL.openOfflineRewardSheet(); }
      }));
    } else {
      var pow = IKAI.FORMULAS.calcPartyPower(st);
      bar.appendChild(U.h('span', { cls: 'qb-stat num-mono', text: '戦力 ' + U.fmtNum(pow) }));
    }
  }

  IKAI.BATTLE_BAR = Object.freeze({
    render: render,
    mountLiveView: mountLiveView,
    stopLiveLoop: stopLiveLoop
  });
})(window);
