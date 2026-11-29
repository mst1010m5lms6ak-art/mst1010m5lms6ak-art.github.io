// 上半分閲覧専用HUD（完全非操作・2段バフ/デバフ分離・非干渉スリムバナー・全項目同期・命中/耐性分離・図鑑全種連動）
import { clearNode, el, formatCompact, formatExact } from '../security/sanitize.js';
import { BONDS, ELEMENT_MAP, RACE_MAP, ROLE_MAP, STATUS_DEFS } from '../config/constants.js';
import { CHARACTER_MAP } from '../config/characters.js';
import { ENEMIES } from '../config/enemies.js';
import { CREST_SET_MAP, GENERIC_ABILITY_MAP, PET_MAP, TATTOO_MAP, UNIQUE_EQUIP_MAP } from '../config/items.js';
import { computeCharacterStats, evaluatePartySynergies } from '../engine/progression.js';
import { createElementIcon, createRoleIcon } from '../renderer/icons.js';

export class UpperViewController {
  constructor(hudContainer, horizonLabel) {
    this.container = hudContainer;
    this.horizonLabel = horizonLabel;
    this.lastBattleMode = null;
    this.battleEls = null;
    this.lastStaticKey = '';
  }

  renderBattle(combat) {
    this.horizonLabel.textContent = combat.finished
      ? (combat.result === 'victory' ? '戦況観測 // 作戦勝利' : combat.result === 'sim_done' ? '戦況観測 // 計測完了' : '戦況観測 // 作戦敗北')
      : combat.paused
        ? '戦況観測 // 一時停止中'
        : `戦況観測 // ${combat.speed}倍速 自動戦闘`;

    if (this.lastBattleMode !== combat.context?.title || !this.battleEls) {
      this._mountBattleHud(combat);
    }
    this._updateBattleHud(combat);
  }

  _mountBattleHud(combat) {
    this.lastBattleMode = combat.context?.title || 'battle';
    this.lastStaticKey = '';
    clearNode(this.container);

    const titleSpan = el('span', { text: combat.context?.title || '戦況' });
    const waveBadge = el('span', { className: 'seal-badge', text: '' });
    const shackleBadge = el('span', { className: 'patina-badge', text: '' });
    const titleBox = el('div', { className: 'upper-stage-title' }, [titleSpan, waveBadge, shackleBadge]);

    const timerSpan = el('span', { className: 'tabular' });
    const dpsSpan = el('span', { className: 'tabular' });
    const timerBox = el('div', { className: 'upper-timer-box' }, [dpsSpan, timerSpan]);
    const topStrip = el('div', { className: 'upper-top-strip' }, [titleBox, timerBox]);

    // タイムライン直下のスリム非干渉バナー（味方ユニットと絶対重ならない）
    const bannerBox = el('div', { className: 'upper-banner', style: { display: 'none' } });
    const bannerMain = el('span', { className: 'upper-banner-main' });
    const bannerSub = el('span', { className: 'upper-banner-sub' });
    bannerBox.appendChild(bannerMain);
    bannerBox.appendChild(bannerSub);

    // 戦闘終了時の簡潔スタンプ（上半分上部帯）
    const resultStamp = el('div', { className: 'upper-result-stamp', style: { display: 'none' } });

    const strip = el('div', { className: 'ally-status-strip' });
    const plates = [];
    for (let i = 0; i < 4; i++) {
      const a = combat.allies[i];
      if (!a) {
        strip.appendChild(el('div', { className: 'ally-plate is-dead' }, [
          el('div', { className: 'ally-plate-name', text: '空き枠' }),
        ]));
        plates.push(null);
        continue;
      }
      const elDef = ELEMENT_MAP[a.element] || ELEMENT_MAP.none;
      const nameNode = el('span', { className: 'ally-plate-name', text: a.name });
      const stateNode = el('span', { className: 'ally-plate-state', text: '待機' });
      const head = el('div', { className: 'ally-plate-head' }, [nameNode, stateNode]);

      const ghostBar = el('div', { className: 'bar-ghost', style: { width: '100%' } });
      const hpBar = el('div', { className: 'bar-fill-hp', style: { width: '100%' } });
      const shBar = el('div', { className: 'bar-fill-shield', style: { width: '0%' } });
      const hpTrack = el('div', { className: 'bar-track' }, [ghostBar, hpBar, shBar]);

      const ultBar = el('div', { className: 'bar-fill-ult', style: { width: '0%' } });
      const ultTrack = el('div', { className: 'bar-track-ult' }, ultBar);

      const hpNum = el('span', { className: 'tabular' });
      const ultNum = el('span', { className: 'tabular' });
      const numRow = el('div', { className: 'ally-plate-hpnum' }, [hpNum, ultNum]);

      // 2段固定分離：上段＝バフ、下段＝デバフ/CC（各段最大3個＋超過時は+Nで見切れゼロ！）
      const buffRow = el('div', { className: 'status-pill-row' });
      const debuffRow = el('div', { className: 'status-pill-row' });
      const dualRows = el('div', { className: 'status-dual-rows' }, [buffRow, debuffRow]);

      const plate = el('div', {
        className: 'ally-plate',
        style: { borderLeftColor: elDef.color },
      }, [head, hpTrack, ultTrack, numRow, dualRows]);

      strip.appendChild(plate);
      plates.push({ plate, stateNode, ghostBar, hpBar, shBar, ultBar, hpNum, ultNum, buffRow, debuffRow, lastStSig: '' });
    }

    this.container.appendChild(topStrip);
    this.container.appendChild(bannerBox);
    this.container.appendChild(resultStamp);
    this.container.appendChild(strip);

    this.battleEls = { titleSpan, waveBadge, shackleBadge, timerSpan, dpsSpan, bannerBox, bannerMain, bannerSub, resultStamp, plates };
  }

  _updateBattleHud(combat) {
    const b = this.battleEls;
    if (!b) return;
    if (combat.totalWaves > 1) {
      b.waveBadge.style.display = 'inline-flex';
      b.waveBadge.textContent = `${combat.waveIndex + 1}/${combat.totalWaves}`;
    } else {
      b.waveBadge.style.display = 'none';
    }
    const shPct = combat.context?.shackleRewardPct || 0;
    if (shPct > 0) {
      b.shackleBadge.style.display = 'inline-flex';
      b.shackleBadge.textContent = `枷+${shPct}%`;
    } else {
      b.shackleBadge.style.display = 'none';
    }

    const totalDmg = combat.allies.reduce((s, a) => s + a.metrics.totalDamage, 0);
    const dps = Math.round(totalDmg / Math.max(0.5, combat.elapsed));
    b.dpsSpan.textContent = `DPS ${formatCompact(dps)}`;
    b.timerSpan.textContent = `${combat.elapsed.toFixed(1)}s/${combat.timeLimit}s`;

    if (combat.finished) {
      b.bannerBox.style.display = 'none';
      b.resultStamp.style.display = 'block';
      b.resultStamp.style.borderColor = combat.result === 'defeat' ? '#D93829' : '#C8A86B';
      const label = combat.result === 'victory' ? '作戦勝利' : combat.result === 'sim_done' ? '計測完了' : '作戦敗北';
      b.resultStamp.textContent = `${label} ｜ ${combat.elapsed.toFixed(1)}秒 ｜ 部隊DPS ${formatCompact(dps)}`;
    } else {
      b.resultStamp.style.display = 'none';
      if (combat.banner) {
        b.bannerBox.style.display = 'flex';
        b.bannerBox.style.borderColor = combat.banner.color;
        b.bannerMain.textContent = combat.banner.text;
        b.bannerSub.textContent = combat.banner.sub;
      } else {
        b.bannerBox.style.display = 'none';
      }
    }

    combat.allies.forEach((a, idx) => {
      const p = b.plates[idx];
      if (!p) return;
      p.plate.classList.toggle('is-dead', !a.alive);
      p.stateNode.textContent = a.stateText;
      const isCc = Boolean(a.statuses.stun || a.statuses.freeze || a.statuses.silence || a.statuses.timestop);
      p.stateNode.classList.toggle('is-cc', isCc);

      const hpPct = Math.max(0, Math.min(100, (a.hp / Math.max(1, a.maxHp)) * 100));
      const ghPct = Math.max(0, Math.min(100, (a.ghostHp / Math.max(1, a.maxHp)) * 100));
      const shPctVal = Math.max(0, Math.min(100, (a.shield / Math.max(1, a.maxHp)) * 100));
      p.hpBar.style.width = `${hpPct.toFixed(1)}%`;
      p.ghostBar.style.width = `${ghPct.toFixed(1)}%`;
      p.shBar.style.width = `${shPctVal.toFixed(1)}%`;
      p.ultBar.style.width = `${Math.min(100, a.ult).toFixed(0)}%`;
      p.hpNum.textContent = formatCompact(a.hp);
      p.ultNum.textContent = `奥${Math.floor(a.ult)}%`;

      const keys = Object.keys(a.statuses);
      const sig = keys.map((k) => `${k}:${a.statuses[k].stacks}:${Math.ceil(a.statuses[k].dur)}`).join('|');
      if (sig !== p.lastStSig) {
        p.lastStSig = sig;
        clearNode(p.buffRow);
        clearNode(p.debuffRow);
        const buffs = keys.filter((k) => STATUS_DEFS[k]?.kind === 'buff');
        const debuffs = keys.filter((k) => STATUS_DEFS[k] && STATUS_DEFS[k].kind !== 'buff');

        const renderRow = (targetRow, list) => {
          const maxShow = list.length > 3 ? 2 : 3;
          list.slice(0, maxShow).forEach((k) => {
            const st = a.statuses[k];
            const def = STATUS_DEFS[k];
            const lbl = st.stacks > 1 ? `${def.short}${st.stacks}` : `${def.short}${Math.ceil(st.dur)}`;
            targetRow.appendChild(el('span', {
              className: 'status-mini tabular',
              style: { background: def.color },
              text: lbl,
            }));
          });
          if (list.length > 3) {
            targetRow.appendChild(el('span', { className: 'status-mini is-more tabular', text: `+${list.length - maxShow}` }));
          }
        };
        renderRow(p.buffRow, buffs);
        renderRow(p.debuffRow, debuffs);
      }
    });
  }

  renderStatic(state, tab, extras = {}) {
    this.lastBattleMode = null;
    this.battleEls = null;

    const syn = evaluatePartySynergies(state);
    // 全関連値をキャッシュキーに含め、工房・召喚・図鑑・キャラすべての即時同期を100%保証！
    const key = [
      tab,
      state.ui.selectedCharId,
      syn.totalPower,
      state.party.formationId,
      state.party.slots.join(','),
      Object.keys(state.roster).length,
      state.currencies.crystal,
      state.currencies.gold,
      state.currencies.dust,
      state.currencies.seals,
      state.currencies.overlordCore,
      state.currencies.pityCount,
      state.currencies.summonPoints,
      state.inventory.equips.length,
      state.inventory.engravings.length,
      state.inventory.crests.length,
      state.inventory.pets.length,
      state.settings.pickupElement,
      state.progress.clearedStages.length,
      extras.codexSig || '',
    ].join('|');

    if (key === this.lastStaticKey) return;
    this.lastStaticKey = key;
    clearNode(this.container);

    const titles = {
      battle: '戦況待機 // 出撃準備',
      char: '戦術編成・能力観測',
      forge: '機鋼鍛造・共鳴観測',
      summon: '星図契約・召喚観測',
      codex: '万象記録・図鑑観測',
    };
    this.horizonLabel.textContent = titles[tab] || '観測中';

    if (tab === 'char') {
      this._renderCharUpper(state, syn);
    } else if (tab === 'summon') {
      this._renderSummonUpper(state);
    } else if (tab === 'codex') {
      this._renderCodexUpper(state, extras.codexFocus);
    } else if (tab === 'forge') {
      this._renderForgeUpper(state, syn);
    } else {
      this._renderBattleIdleUpper(state, syn);
    }
  }

  _renderCharUpper(state, syn) {
    const charId = state.ui.selectedCharId || syn.memberIds[0] || 'cain';
    const calc = computeCharacterStats(state, charId);
    const def = CHARACTER_MAP[charId] || CHARACTER_MAP.cain;
    const elDef = ELEMENT_MAP[def.element];
    const raceDef = RACE_MAP[def.race];
    const roleDef = ROLE_MAP[def.role];

    const topStrip = el('div', { className: 'upper-top-strip' }, [
      el('div', { className: 'upper-stage-title' }, [
        createElementIcon(def.element, 14),
        createRoleIcon(def.role, 13),
        el('span', { text: def.name }),
        el('span', { className: 'micro-tag', text: `${elDef.name}/${raceDef.name}/${roleDef.name}` }),
      ]),
      el('div', { className: 'upper-timer-box tabular' }, [
        el('span', { text: calc ? `Lv.${calc.owned.level} 覚+${calc.owned.awaken} 魂R${calc.soul.rank}` : '未契約' }),
      ]),
    ]);

    const wrap = el('div', { className: 'upper-preview-panel' });
    wrap.appendChild(topStrip);

    const synRow = el('div', { className: 'synergy-badge-row' }, [
      el('span', { className: 'synergy-pill tabular', text: `部隊戦力 ${formatExact(syn.totalPower)}` }),
      el('span', { className: 'synergy-pill', text: syn.formation.name }),
      ...syn.activeBonds.map((b) => el('span', { className: 'synergy-pill is-bond', text: `宿縁:${b.name}` })),
      ...syn.elemSynergies.map((s) => el('span', { className: 'synergy-pill', text: s.name })),
      ...syn.raceSynergies.map((s) => el('span', { className: 'synergy-pill', text: s.name })),
    ]);

    // 基礎値＋補正値の2列明確表示（命中と耐性も完全分離！）
    const card = el('div', { className: 'upper-char-card' });
    if (calc) {
      const makeStat = (label, baseVal, bonusVal, isPct = false) => {
        const bText = isPct ? `${Math.round(baseVal * 100)}%` : formatExact(baseVal);
        const dNum = isPct ? Math.round(bonusVal * 100) : Math.round(bonusVal);
        const dText = dNum === 0 ? '' : `${dNum > 0 ? '+' : ''}${isPct ? `${dNum}%` : formatExact(dNum)}`;
        return el('div', { className: 'stat-pair-row' }, [
          el('span', { className: 'stat-pair-label', text: label }),
          el('span', { className: 'stat-pair-vals tabular' }, [
            el('span', { className: 'stat-base', text: bText }),
            dText ? el('span', { className: `stat-bonus ${dNum < 0 ? 'is-neg' : ''}`, text: dText }) : null,
          ]),
        ]);
      };
      const leftCol = el('div', {}, [
        makeStat('HP', calc.base.hp, calc.bonus.hp),
        makeStat('攻撃', calc.base.atk, calc.bonus.atk),
        makeStat('防御', calc.base.def, calc.bonus.def),
        makeStat('速度', calc.base.spd, calc.bonus.spd),
        makeStat('耐性', calc.base.res, calc.bonus.res, true),
      ]);
      const rightCol = el('div', {}, [
        makeStat('会心率', calc.base.crit, calc.bonus.crit, true),
        makeStat('会心倍', calc.base.critDmg, calc.bonus.critDmg, true),
        makeStat('貫通', calc.base.pen, calc.bonus.pen, true),
        makeStat('命中', calc.base.acc, calc.bonus.acc, true),
        el('div', { className: 'stat-pair-row' }, [
          el('span', { className: 'stat-pair-label', text: '戦力' }),
          el('span', { className: 'stat-base tabular', style: { color: '#C8A86B' }, text: formatExact(calc.power) }),
        ]),
      ]);
      card.appendChild(leftCol);
      card.appendChild(rightCol);
    } else {
      card.appendChild(el('div', { className: 'micro-tag', text: '未契約キャラ：召喚または確定スカウトで獲得できます' }));
    }

    wrap.appendChild(el('div', { style: { marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: '3px' } }, [synRow, card]));
    this.container.appendChild(wrap);
  }

  _renderBattleIdleUpper(state, syn) {
    const wrap = el('div', { className: 'upper-preview-panel' });
    wrap.appendChild(el('div', { className: 'upper-top-strip' }, [
      el('div', { className: 'upper-stage-title', text: `部隊戦力 ${formatExact(syn.totalPower)} // ${syn.formation.name}` }),
      el('div', { className: 'upper-timer-box tabular', text: `踏破 ${state.progress.clearedStages.length}/30` }),
    ]));

    const bottomInfo = el('div', { className: 'upper-char-card', style: { gridTemplateColumns: '1fr' } }, [
      el('div', { className: 'synergy-badge-row' }, [
        ...syn.activeBonds.map((b) => el('span', { className: 'synergy-pill is-bond', text: `宿縁:${b.name}` })),
        ...syn.elemSynergies.map((s) => el('span', { className: 'synergy-pill', text: s.name })),
        ...syn.raceSynergies.map((s) => el('span', { className: 'synergy-pill', text: s.name })),
      ]),
      el('div', { className: 'micro-tag', text: '属性相性：炎＞風＞水＞炎 / 光⇔闇 / 無は相性変動なし・耐性+10%' }),
    ]);
    wrap.appendChild(bottomInfo);
    this.container.appendChild(wrap);
  }

  _renderSummonUpper(state) {
    const elName = state.settings.pickupElement === 'all' ? '全属性均等' : `${ELEMENT_MAP[state.settings.pickupElement]?.name}属性優先`;
    const wrap = el('div', { className: 'upper-preview-panel' });
    wrap.appendChild(el('div', { className: 'upper-top-strip' }, [
      el('div', { className: 'upper-stage-title', text: `星図召喚 // ${elName}` }),
      el('div', { className: 'upper-timer-box tabular', text: `天井 ${state.currencies.pityCount}/50` }),
    ]));
    wrap.appendChild(el('div', { className: 'upper-char-card', style: { gridTemplateColumns: '1fr' } }, [
      el('div', { className: 'row-between tabular' }, [
        el('span', { className: 'micro-tag', text: `契約済み仲間 ${Object.keys(state.roster).length}/24` }),
        el('span', { className: 'micro-tag', text: `星晶 ${formatExact(state.currencies.crystal)} / 契約印 ${state.currencies.seals} / Pt ${state.currencies.summonPoints}` }),
      ]),
      el('div', { className: 'micro-tag', text: '提供割合：★5 14%（優先属性65%） / ★4 86% / 50連天井で★5確定 / 副産物ペット12%' }),
    ]));
    this.container.appendChild(wrap);
  }

  _renderForgeUpper(state, syn) {
    const wrap = el('div', { className: 'upper-preview-panel' });
    wrap.appendChild(el('div', { className: 'upper-top-strip' }, [
      el('div', { className: 'upper-stage-title', text: '機鋼鍛造・調律工房' }),
      el('div', { className: 'upper-timer-box tabular', text: `星屑 ${formatExact(state.currencies.dust)} / 資金 ${formatCompact(state.currencies.gold)}` }),
    ]));
    wrap.appendChild(el('div', { className: 'upper-char-card', style: { gridTemplateColumns: '1fr' } }, [
      el('div', { className: 'row-between tabular' }, [
        el('span', { className: 'micro-tag', text: `装備 ${state.inventory.equips.length}/120` }),
        el('span', { className: 'micro-tag', text: `刻印 ${state.inventory.engravings.length}/90` }),
        el('span', { className: 'micro-tag', text: `紋章 ${state.inventory.crests.length}/90` }),
        el('span', { className: 'micro-tag', text: `ペット ${state.inventory.pets.length}/12` }),
      ]),
      el('div', { className: 'micro-tag', text: `現在部隊戦力 ${formatExact(syn.totalPower)} ｜ 強化・再鍛造・自動分解・探索収穫` }),
    ]));
    this.container.appendChild(wrap);
  }

  _renderCodexUpper(state, focus) {
    const wrap = el('div', { className: 'upper-preview-panel' });
    let headTitle = '万象図鑑';
    let subLine = `仲間 ${Object.keys(state.roster).length}/24 ・ 敵 ${state.codex.seenEnemies.length} ・ ペット ${state.inventory.pets.length}/12 ・ ユニーク ${state.codex.seenUniques.length}/16`;

    if (focus?.kind === 'char' && CHARACTER_MAP[focus.id]) {
      const c = CHARACTER_MAP[focus.id];
      headTitle = `${c.name}（${ELEMENT_MAP[c.element].name}・${RACE_MAP[c.race].name}・${ROLE_MAP[c.role].name}）`;
      subLine = `技:${c.skill.name} / 奥義:${c.ult.name} / 愛用品:${c.beloved.name}`;
    } else if (focus?.kind === 'enemy' && ENEMIES[focus.id]) {
      const e = ENEMIES[focus.id];
      headTitle = `${e.name}（${ELEMENT_MAP[e.element].name}・${RACE_MAP[e.race].name}）`;
      subLine = e.gimmick || `HP ${formatExact(e.stats.hp)} / 攻撃 ${formatExact(e.stats.atk)} / 速度 ${e.stats.spd}`;
    } else if (focus?.kind === 'pet' && PET_MAP[focus.id]) {
      const p = PET_MAP[focus.id];
      headTitle = `ペット：${p.name}（${ELEMENT_MAP[p.element].name}）`;
      subLine = `${p.skillName}：${p.desc}`;
    } else if (focus?.kind === 'beloved' && CHARACTER_MAP[focus.id]) {
      const c = CHARACTER_MAP[focus.id];
      headTitle = `愛用品：${c.beloved.name}（${c.name}専用）`;
      subLine = c.beloved.desc;
    } else if (focus?.kind === 'unique' && UNIQUE_EQUIP_MAP[focus.id]) {
      const u = UNIQUE_EQUIP_MAP[focus.id];
      headTitle = `ユニーク：${u.name}`;
      subLine = u.desc;
    } else if (focus?.kind === 'bond') {
      const b = BONDS.find((x) => x.id === focus.id);
      if (b) { headTitle = `宿縁：${b.name}`; subLine = b.summary; }
    } else if (focus?.kind === 'crest' && CREST_SET_MAP[focus.id]) {
      const cr = CREST_SET_MAP[focus.id];
      headTitle = `紋章：${cr.name}`;
      subLine = `2枚:${cr.set2} ／ 4枚:${cr.set4}`;
    } else if (focus?.kind === 'tattoo' && TATTOO_MAP[focus.id]) {
      const t = TATTOO_MAP[focus.id];
      headTitle = `刺青：${t.name}`;
      subLine = `恩恵:${t.merit} ／ 代償:${t.demerit}`;
    } else if (focus?.kind === 'generic' && GENERIC_ABILITY_MAP[focus.id]) {
      const g = GENERIC_ABILITY_MAP[focus.id];
      headTitle = `汎用アビリティ：${g.name}`;
      subLine = `${g.desc}（解放:${g.unlock}）`;
    }

    wrap.appendChild(el('div', { className: 'upper-top-strip' }, [
      el('div', { className: 'upper-stage-title', text: headTitle }),
    ]));
    wrap.appendChild(el('div', { className: 'upper-char-card', style: { gridTemplateColumns: '1fr' } }, [
      el('div', { className: 'micro-tag', text: subLine }),
    ]));
    this.container.appendChild(wrap);
  }
}
