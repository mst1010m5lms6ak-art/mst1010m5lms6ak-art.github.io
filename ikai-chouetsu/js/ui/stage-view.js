'use strict';

import { ASPECTS } from '../data/aspects.js';
import { getRealmInfo } from '../data/enemies.js';
import { LIVE_STATES } from '../engine/battle.js';
import { el, clearNode, formatNum } from '../format.js';
import { createIcon } from '../icons.js';

// =========================================================================
// 画面上半分（完全閲覧専用）リアルタイム戦場＆HUDビュー
// - 層別テーマ背景、菱形行動順タイムライン、位相幾何学フレーム＆シンボル
// - 重なりゼロのフローティング数値レーン、非ブロッキング奥義/ボス警告バナー
// =========================================================================

const MAX_FLOATS = 14;

export class StageView {
  constructor(store, battle, vfx) {
    this.store = store;
    this.battle = battle;
    this.vfx = vfx;

    this.dom = {
      upperStage: document.getElementById('upper-stage'),
      realmLayer: document.getElementById('hud-realm-layer'),
      realmName: document.getElementById('hud-realm-name'),
      waveBadge: document.getElementById('hud-wave-badge'),
      resCrystal: document.getElementById('hud-res-crystal'),
      resDust: document.getElementById('hud-res-dust'),
      resCore: document.getElementById('hud-res-core'),
      synergyStrip: document.getElementById('hud-synergy-strip'),
      turnOrderBar: document.getElementById('hud-turn-order'),
      allyCol: document.getElementById('ally-column'),
      enemyCol: document.getElementById('enemy-column'),
      floatLayer: document.getElementById('floating-text-layer'),
      tickerText: document.getElementById('hud-ticker-text'),
      dpsBadge: document.getElementById('hud-dps-badge'),
      banner: document.getElementById('stage-banner'),
      bannerSub: document.getElementById('stage-banner-sub'),
      bannerMain: document.getElementById('stage-banner-main')
    };

    const icoCry = document.getElementById('icon-res-crystal');
    const icoDust = document.getElementById('icon-res-dust');
    const icoCore = document.getElementById('icon-res-core');
    if (icoCry) icoCry.appendChild(createIcon('crystal', 11));
    if (icoDust) icoDust.appendChild(createIcon('dust', 11));
    if (icoCore) icoCore.appendChild(createIcon('core', 11));

    this.unitRefs = new Map();
    this.floatSlotSeq = new Map();
    this.lastSynergyKey = '';
    this.lastTurnSig = '';
    this.lastThemeLayer = -1;
    this.activeFloatCount = 0;
    this.bannerTimer = null;

    this.rebuildMonoliths();
    this.syncHudMeta();
  }

  rebuildMonoliths() {
    clearNode(this.dom.allyCol);
    clearNode(this.dom.enemyCol);
    this.unitRefs.clear();

    for (const u of this.battle.allies) {
      const ref = this._createMonolith(u);
      this.unitRefs.set(u.uid, ref);
      this.dom.allyCol.appendChild(ref.root);
    }
    for (const u of this.battle.enemies) {
      const ref = this._createMonolith(u);
      this.unitRefs.set(u.uid, ref);
      this.dom.enemyCol.appendChild(ref.root);
    }
    this.syncUnits();
    this.syncTurnOrder();
  }

  _createMonolith(unit) {
    const isAlly = unit.side === 'ally';
    const aspectInfo = ASPECTS[unit.aspect] || ASPECTS.cyber;
    const aspectCls = aspectInfo.cssClass;
    const posText = isAlly ? (unit.isFront ? '前' : '後') : (unit.isBoss ? '主' : '敵');
    const posCls = isAlly ? (unit.isFront ? 'pos-front' : 'pos-back') : (unit.isBoss ? 'pos-boss' : '');

    const icoNode = el('span', { className: `mono-ico ${aspectCls}` }, createIcon(aspectInfo.icon || 'tactics', 10));
    const stateEl = el('span', { className: 'mono-state st-idle', text: '待機中' });
    const hpTrail = el('div', { className: 'bar-fill bar-hp-trail' });
    const hpFill = el('div', { className: `bar-fill ${isAlly ? 'bar-hp-ally' : 'bar-hp-enemy'}` });
    const shieldFill = el('div', { className: 'bar-fill bar-shield' });
    const hpNum = el('span', { className: 'bar-num', text: formatNum(unit.hp) });
    const atbFill = el('div', { className: 'bar-fill bar-atb' });
    const ultFill = el('div', { className: 'bar-fill bar-ult' });
    const effectsEl = el('div', { className: 'mono-effects' });
    const pulse = el('div', { className: 'pulse-bars' }, el('span'), el('span'), el('span'), el('span'));

    const baseClass = `monolith ${isAlly ? 'ally' : 'enemy'} ${aspectCls}${unit.isBoss ? ' is-boss' : ''}`;
    const root = el(
      'div',
      { className: baseClass },
      el('div', { className: 'mono-head' },
        el('div', { className: 'mono-id' },
          icoNode,
          el('span', { className: `mono-pos ${posCls}`, text: posText }),
          el('span', { className: 'mono-name', text: unit.name })
        ),
        stateEl
      ),
      el('div', { className: 'mono-bars' },
        el('div', { className: 'bar-row' },
          el('div', { className: 'bar-track' }, hpTrail, hpFill, shieldFill),
          hpNum
        ),
        el('div', { className: 'bar-track bar-thin' }, atbFill),
        el('div', { className: 'bar-track bar-thin' }, ultFill)
      ),
      el('div', { className: 'mono-foot' }, effectsEl, pulse)
    );

    return {
      root,
      baseClass,
      stateEl,
      hpTrail,
      hpFill,
      shieldFill,
      hpNum,
      atbFill,
      ultFill,
      effectsEl,
      lastState: '',
      lastEffectSig: '',
      lastHpText: ''
    };
  }

  syncHudMeta() {
    const st = this.store.state;
    const realm = getRealmInfo(st.realmLayer);

    // 階層別の環境テーマ背景切替
    const themeIdx = ((st.realmLayer - 1) % 5) + 1;
    if (themeIdx !== this.lastThemeLayer && this.dom.upperStage) {
      this.lastThemeLayer = themeIdx;
      this.dom.upperStage.className = `upper-stage theme-layer-${themeIdx}`;
    }

    this.dom.realmLayer.textContent = `第${st.realmLayer}層`;
    this.dom.realmName.textContent = realm.name;
    this.dom.waveBadge.textContent = `W${st.wave}/5`;
    this.dom.resCrystal.textContent = formatNum(st.resources.crystal);
    this.dom.resDust.textContent = formatNum(st.resources.dust);
    this.dom.resCore.textContent = formatNum(st.resources.core);
    this.dom.dpsBadge.textContent = `DPS ${formatNum(this.battle.currentDps)}`;

    // 共鳴バッジ差分更新（最大2個＋残数で375pxでも余裕たっぷり）
    const syn = this.store.getActiveSynergyInfo();
    const key = syn.active.map((x) => x.id).join(',');
    if (key !== this.lastSynergyKey) {
      this.lastSynergyKey = key;
      clearNode(this.dom.synergyStrip);
      if (syn.active.length === 0) {
        this.dom.synergyStrip.appendChild(el('span', { className: 'syn-badge', text: '単独稼働' }));
      } else {
        for (const s of syn.active.slice(0, 2)) {
          this.dom.synergyStrip.appendChild(el('span', { className: `syn-badge ${s.badgeClass}`, text: s.name }));
        }
        if (syn.active.length > 2) {
          this.dom.synergyStrip.appendChild(el('span', { className: 'syn-badge syn-hybrid', text: `+${syn.active.length - 2}` }));
        }
      }
    }

    this.syncTurnOrder();
  }

  syncTurnOrder() {
    if (!this.dom.turnOrderBar) return;
    const order = this.battle.getTurnOrder(5);
    const sig = order.map((u) => `${u.uid}:${u.isBoss ? 1 : 0}`).join('|');
    if (sig === this.lastTurnSig) return;
    this.lastTurnSig = sig;

    clearNode(this.dom.turnOrderBar);
    this.dom.turnOrderBar.appendChild(el('span', { className: 'to-label', text: '順' }));
    order.forEach((u, idx) => {
      const ch = u.name.slice(0, 1);
      const cls = `to-node ${u.side === 'ally' ? 'is-ally' : (u.isBoss ? 'is-boss' : 'is-enemy')}${idx === 0 ? ' is-next' : ''}`;
      this.dom.turnOrderBar.appendChild(el('span', { className: cls, text: ch }));
    });
  }

  syncUnits() {
    const all = [...this.battle.allies, ...this.battle.enemies];
    for (const u of all) {
      const ref = this.unitRefs.get(u.uid);
      if (!ref) continue;

      const hpPct = u.maxHp > 0 ? Math.max(0, Math.min(100, (u.hp / u.maxHp) * 100)) : 0;
      const shPct = u.maxHp > 0 ? Math.max(0, Math.min(100, (u.shield / u.maxHp) * 100)) : 0;
      const atbPct = Math.max(0, Math.min(100, u.atb));
      const ultPct = Math.max(0, Math.min(100, u.ult));

      ref.hpFill.style.width = `${hpPct.toFixed(1)}%`;
      ref.hpTrail.style.width = `${hpPct.toFixed(1)}%`;
      ref.shieldFill.style.width = `${shPct.toFixed(1)}%`;
      ref.atbFill.style.width = `${atbPct.toFixed(1)}%`;
      ref.ultFill.style.width = `${ultPct.toFixed(1)}%`;

      const hpStr = formatNum(u.hp);
      if (hpStr !== ref.lastHpText) {
        ref.lastHpText = hpStr;
        ref.hpNum.textContent = hpStr;
      }

      const stInfo = LIVE_STATES[u.state] || LIVE_STATES.idle;
      if (u.state !== ref.lastState) {
        ref.lastState = u.state;
        ref.stateEl.textContent = stInfo.label;
        ref.stateEl.className = `mono-state ${stInfo.cls}`;
        ref.root.className = stInfo.monoCls ? `${ref.baseClass} ${stInfo.monoCls}` : ref.baseClass;
      }

      const tags = [];
      if (u.shield > 0) tags.push(['障壁', 'eff-buff']);
      if (u.effects.overload > 0) tags.push(['過負荷', 'eff-mark']);
      if (u.effects.atkUp > 0) tags.push(['攻↑', 'eff-buff']);
      if (u.effects.counter > 0) tags.push(['反撃', 'eff-buff']);
      if (u.effects.doubleNext > 0) tags.push(['連撃', 'eff-buff']);
      if (u.effects.mark > 0) tags.push(['看破', 'eff-mark']);
      if (u.effects.curse > 0) tags.push([`呪${u.effects.curse}`, 'eff-curse']);
      if (u.effects.defDown > 0) tags.push(['防↓', 'eff-debuff']);
      if (u.effects.stun > 0) tags.push(['感電', 'eff-debuff']);

      const sig = tags.map((t) => t[0]).join('|');
      if (sig !== ref.lastEffectSig) {
        ref.lastEffectSig = sig;
        clearNode(ref.effectsEl);
        for (const [label, cls] of tags.slice(0, 3)) {
          ref.effectsEl.appendChild(el('span', { className: `eff-tag ${cls}`, text: label }));
        }
      }
    }
  }

  setTicker(msg) {
    if (this.dom.tickerText) this.dom.tickerText.textContent = msg;
  }

  showBanner(subText, mainText, variant = 'ult') {
    if (!this.dom.banner) return;
    this.dom.bannerSub.textContent = subText;
    this.dom.bannerMain.textContent = mainText;
    this.dom.banner.className = `stage-banner${variant === 'boss' ? ' banner-boss' : variant === 'overdrive' ? ' banner-overdrive' : ''}`;
    void this.dom.banner.offsetWidth;

    if (this.bannerTimer) clearTimeout(this.bannerTimer);
    this.bannerTimer = window.setTimeout(() => {
      this.dom.banner.classList.add('is-hidden');
    }, 760);
  }

  // 中央バトルレーン側＋3段スタック分散で、名前・HPバーと一切被らないフローティング数値
  spawnFloat(unit, text, extraClass = '') {
    if (this.activeFloatCount >= MAX_FLOATS) return;
    const total = unit.side === 'ally' ? this.battle.allies.length : this.battle.enemies.length;
    const seq = (this.floatSlotSeq.get(unit.uid) || 0) % 3;
    this.floatSlotSeq.set(unit.uid, seq + 1);

    const xBase = unit.side === 'ally' ? 46.5 : 53.5;
    const xJitter = (seq - 1) * 2.4;
    const yBase = ((unit.slot + 0.5) / Math.max(1, total)) * 82 + 7;
    const yOffset = (seq - 1) * 7.5;

    const node = el('div', { className: `float-num ${extraClass}`.trim(), text });
    node.style.left = `${(xBase + xJitter).toFixed(1)}%`;
    node.style.top = `${Math.max(4, Math.min(88, yBase + yOffset)).toFixed(1)}%`;
    this.dom.floatLayer.appendChild(node);
    this.activeFloatCount += 1;

    window.setTimeout(() => {
      node.remove();
      this.activeFloatCount = Math.max(0, this.activeFloatCount - 1);
    }, 630);
  }
}
