/* ==========================================================================
   Module 4: Creatable Game UI Gallery
   4 Theoretical Taxonomies (Non-Diegetic / Diegetic / Spatial / Meta) + Menus
   14 Live Interactive Game UI Components × 4 Genre Skins
   STRICT EXCLUSION: Zero screen shake, zero vibration!
   ========================================================================== */
(function () {
  'use strict';

  const SKINS = [
    { id: 'flat', label: '高視認フラット（標準）', dev: 'ui-skin: high-clarity-flat' },
    { id: 'jrpg', label: 'クラシックJRPG枠', dev: 'ui-skin: classic-jrpg-frame' },
    { id: 'tactical', label: '計器タクティカル', dev: 'ui-skin: tactical-instrument' },
    { id: 'parchment', label: '羊皮紙ファンタジー', dev: 'ui-skin: parchment-craft' }
  ];

  const UI_CATALOG = [
    { id: 'ui-vitals', cat: 'Non-Diegetic', title: 'HP/MP遅延減少ゲージ＆ボスバー', devName: 'game-ui: hud-delayed-vitals-boss' },
    { id: 'ui-minimap', cat: 'Non-Diegetic', title: 'ミニマップ＆方角コンパスバー', devName: 'game-ui: hud-minimap-compass' },
    { id: 'ui-combat-flow', cat: 'Non-Diegetic', title: 'コンボ・スコア＆ターン順タイムライン', devName: 'game-ui: hud-combo-turn-timeline' },
    { id: 'ui-diegetic', cat: 'Diegetic', title: '装備内臓ゲージ＆世界内端末パネル', devName: 'game-ui: diegetic-rig-terminal' },
    { id: 'ui-spatial', cat: 'Spatial', title: '頭上HPバー・インタラクト標示・浮遊ダメージ', devName: 'game-ui: spatial-overhead-interact' },
    { id: 'ui-meta', cat: 'Meta', title: '低HP外縁パルス＆状態異常フレーム演出', devName: 'game-ui: meta-status-vignette' },
    { id: 'ui-dialog', cat: 'メニュー＆操作', title: 'RPGダイアログ（文字送り・ルビ・分岐・履歴）', devName: 'game-ui: rpg-dialogue-branch-log' },
    { id: 'ui-inventory', cat: 'メニュー＆操作', title: 'インベントリグリッド（入替・レア枠・詳細）', devName: 'game-ui: inventory-grid-swap' },
    { id: 'ui-radial', cat: 'メニュー＆操作', title: 'ラジアル／武器ホイールメニュー', devName: 'game-ui: radial-weapon-wheel', safety: 'strict', strictRule: '武器・アイテム選択用途のみOK。会話の感情/性格を円周の固定位置へ割当てる会話専用ホイールへの改造はNG（US8082499B2・2029-10-29迄有効）。', altTarget: 'ui-dialog', altLabel: '安全な会話UIを見る →' },
    { id: 'ui-skilltree', cat: 'メニュー＆操作', title: 'スキルツリー／前提解放ノード', devName: 'game-ui: skill-tree-graph' },
    { id: 'ui-cards', cat: 'メニュー＆操作', title: 'カードハンド＆JRPGコマンド選択', devName: 'game-ui: card-hand-jrpg-cmd' },
    { id: 'ui-saves', cat: 'メニュー＆操作', title: 'タイトル＆セーブ/ロードスロット', devName: 'game-ui: title-save-load-slots' },
    { id: 'ui-settings', cat: 'メニュー＆操作', title: '設定パネル・確認モーダル＆実績トースト', devName: 'game-ui: settings-modal-achievement' },
    { id: 'ui-vpad', cat: 'メニュー＆操作', title: 'スマホ仮想パッド（固定枠・特許安全設計）', devName: 'game-ui: mobile-fixed-virtual-gamepad', safety: 'strict', strictRule: '画面上の「固定枠」のまま使う場合のみ安全寄り。任意位置タッチ起点の可変スティック＋長押し離し攻撃への改造は国内操作系特許リスク大のためNG。', altTarget: 'ip-patents', altLabel: '特許詳細＆回避策 →' },
    { id: 'ui-subtitle', cat: 'Non-Diegetic', title: 'アクセシビリティ字幕ボックス（46px基準・話者色・帯調整）', devName: 'game-ui: accessible-subtitle-box' },
    { id: 'ui-quest', cat: 'Non-Diegetic', title: 'クエストトラッカー＆進捗チェックリスト', devName: 'game-ui: quest-objective-tracker' },
    { id: 'ui-equip-diff', cat: 'メニュー＆操作', title: '装備差分比較ツールチップ（+/-＆▲▼記号併用）', devName: 'game-ui: equipment-diff-tooltip' },
    { id: 'ui-keybind', cat: 'メニュー＆操作', title: 'キーコンフィグ実キーリマップ（衝突検出付き）', devName: 'game-ui: keybind-remapper' }
  ];

  GCA.registerModule({
    id: 'ui',
    num: '04',
    group: 'core',
    label: '作成可能なゲームUI',
    shortLabel: 'ゲームUI',
    desc: '4類型・18種（自由改造16種＋指定方式厳守2種）×4スキン',

    onJump(sub) {
      if (this._handleJump) this._handleJump(sub);
    },

    mount(panel) {
      let currentSkin = 'flat';
      let currentCat = 'すべて';
      let safetyFilter = 'all'; // all | free | strict

      panel.innerHTML = GCA.headerHTML(
        'MODULE 04 / INTERACTIVE GAME UI PATTERNS',
        '作成可能なゲームUIギャラリー（4類型・18種×4スキン実操作対応）',
        'Game UI Database / Interface in Game / Game Accessibility Guidelines の実戦分類に基づき、HTML/CSS/JSだけで構築できる18種のゲームUIを直接操作して試せます。※画面揺れ・バイブレーションなし。',
        ['自由改造OK 16種', '指定方式厳守 2種', '4系統スキン切替', '外部UIライブラリゼロ']
      );

      panel.appendChild(GCA.makeSafetyBanner(
        'mixed',
        'ゲームUIの利用区分（18種中16種は自由改造OK／2種のみ改造禁止境界あり）',
        '「スマホ仮想パッド（固定枠）」と「ラジアル／武器ホイール」は、現在の指定方式のまま使うことで特許リスクを避けています。改造NGラインは各カード下部の黄色枠で確認できます。',
        [
          { label: '🟡 指定方式厳守2種だけ確認', cls: 'btn-primary', onClick: () => setSafetyFilter('strict') },
          { label: '🟢 自由改造OK16種のみ表示', cls: '', onClick: () => setSafetyFilter('free') },
          { label: '詳細ルール → 11 知財監査', cls: 'btn-info', onClick: () => GCA.jumpTo('ip', 'audit') }
        ]
      ));

      /* Skin & Category Bar */
      const bar = GCA.el('div', { className: 'control-bar' });
      bar.innerHTML = `
        <div class="ctrl-group">
          <span class="ctrl-label">見た目スキン:</span>
          <div id="ui-skin-btns" style="display:flex;flex-wrap:wrap;gap:6px"></div>
        </div>
        <div class="ctrl-group">
          <span class="ctrl-label">利用区分:</span>
          <div id="ui-safe-btns" style="display:flex;flex-wrap:wrap;gap:5px"></div>
        </div>
        <div class="ctrl-group" style="margin-left:auto">
          <span class="ctrl-label">UI分類:</span>
          <div id="ui-cat-btns" style="display:flex;flex-wrap:wrap;gap:6px"></div>
        </div>
      `;
      panel.appendChild(bar);

      const root = GCA.el('div', { className: 'ui-sandbox-root card-grid', 'data-skin': currentSkin });
      panel.appendChild(root);

      const skinHost = bar.querySelector('#ui-skin-btns');
      SKINS.forEach((s) => {
        const b = GCA.el('button', { type: 'button', className: 'btn btn-sm' + (s.id === currentSkin ? ' btn-primary' : ''), text: s.label });
        b.dataset.sk = s.id;
        b.addEventListener('click', () => {
          currentSkin = s.id;
          root.setAttribute('data-skin', s.id);
          skinHost.querySelectorAll('button').forEach((x) => x.classList.toggle('btn-primary', x.dataset.sk === s.id));
        });
        skinHost.appendChild(b);
      });

      function applyFilters() {
        root.querySelectorAll('[data-ui-cat]').forEach((card) => {
          const catOk = currentCat === 'すべて' || card.dataset.uiCat === currentCat;
          const sfOk = safetyFilter === 'all' || card.dataset.uiSafety === safetyFilter;
          card.hidden = !(catOk && sfOk);
        });
      }

      const safeHost = bar.querySelector('#ui-safe-btns');
      function setSafetyFilter(sf) {
        safetyFilter = sf;
        safeHost.querySelectorAll('button').forEach((x) => x.classList.toggle('btn-primary', x.dataset.usf === sf));
        applyFilters();
      }
      [
        ['all', 'すべて(18)'],
        ['free', '🟢 自由改造OK(16)'],
        ['strict', '🟡 指定方式厳守(2)']
      ].forEach(([sf, lbl]) => {
        const b = GCA.el('button', { type: 'button', className: 'btn btn-sm' + (sf === safetyFilter ? ' btn-primary' : ''), text: lbl });
        b.dataset.usf = sf;
        b.addEventListener('click', () => setSafetyFilter(sf));
        safeHost.appendChild(b);
      });

      const cats = ['すべて', 'Non-Diegetic', 'Diegetic', 'Spatial', 'Meta', 'メニュー＆操作'];
      const catHost = bar.querySelector('#ui-cat-btns');
      cats.forEach((c) => {
        const b = GCA.el('button', { type: 'button', className: 'btn btn-sm' + (c === currentCat ? ' btn-info' : ''), text: c });
        b.dataset.uc = c;
        b.addEventListener('click', () => {
          currentCat = c;
          catHost.querySelectorAll('button').forEach((x) => x.classList.toggle('btn-info', x.dataset.uc === c));
          applyFilters();
        });
        catHost.appendChild(b);
      });

      this._handleJump = (sub) => {
        currentCat = 'すべて';
        catHost.querySelectorAll('button').forEach((x) => x.classList.toggle('btn-info', x.dataset.uc === 'すべて'));
        if (sub === 'strict' || sub === 'free') {
          setSafetyFilter(sub);
          return;
        }
        setSafetyFilter('all');
        const el = document.getElementById('card-' + sub);
        if (el) {
          el.classList.add('highlight-hit');
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          setTimeout(() => el.classList.remove('highlight-hit'), 1800);
        }
      };

      function makeCard(meta, codeSnippet, buildBody) {
        const level = meta.safety === 'strict' ? 'strict' : 'free';
        const card = GCA.el('article', {
          className: 'spec-card',
          id: 'card-' + meta.id,
          'data-ui-cat': meta.cat,
          'data-ui-safety': level
        });
        card.innerHTML = `
          <div class="spec-card-head">
            <div>
              <h3 class="spec-card-title">${GCA.esc(meta.title)}</h3>
              <span class="dev-id">${GCA.esc(meta.devName)}</span>
            </div>
            <div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px">
              ${GCA.safetyBadgeHTML(level, level === 'strict' ? '指定方式厳守' : '自由利用・改造OK')}
              <span class="pill">${GCA.esc(meta.cat)}</span>
            </div>
          </div>
        `;
        const body = GCA.el('div', { className: 'spec-card-body' });
        buildBody(body);
        if (level === 'strict' && meta.strictRule) {
          const note = GCA.el('div', { className: 'card-strict-note' });
          note.innerHTML = `<span><strong>禁止境界:</strong> ${GCA.esc(meta.strictRule)}</span>`;
          const gBtn = GCA.el('button', { type: 'button', className: 'btn btn-sm btn-info', text: meta.altLabel || '詳細 → 11 知財監査' });
          gBtn.addEventListener('click', () => {
            if (meta.altTarget === 'ui-dialog') {
              const target = document.getElementById('card-ui-dialog');
              if (target) {
                setSafetyFilter('all');
                target.classList.add('highlight-hit');
                target.scrollIntoView({ behavior: 'smooth', block: 'center' });
                setTimeout(() => target.classList.remove('highlight-hit'), 1800);
              }
            } else {
              GCA.jumpTo('ip', 'patents');
            }
          });
          note.appendChild(gBtn);
          body.appendChild(note);
        }
        const actions = GCA.el('div', { className: 'spec-card-actions' });
        const bN = GCA.el('button', { type: 'button', className: 'btn btn-sm', text: '名称コピー' });
        bN.addEventListener('click', () => GCA.copyText(meta.devName, meta.devName));
        const bC = GCA.el('button', { type: 'button', className: 'btn btn-sm btn-info', text: 'HTML/CSSコピー' });
        bC.addEventListener('click', () => GCA.copyText(codeSnippet, meta.title));
        const bP = GCA.makePinButton({
          key: 'ui:' + meta.id, category: 'ゲームUI', title: meta.title, devName: meta.devName, note: meta.cat
        });
        actions.append(bN, bC, bP);
        card.append(body, actions);
        root.appendChild(card);
      }

      /* 1. Delayed Vitals & Boss Bar */
      makeCard(UI_CATALOG[0],
        `<div class="gauge-track"><div class="gauge-lag" style="width:72%"></div><div class="gauge-fill" style="width:72%;background:#C8372D"></div></div>`,
        (body) => {
          let hp = 84, mp = 60, st = 90, boss = 78;
          const scene = GCA.el('div', { className: 'gui-scene-canvas' });
          scene.innerHTML = `
            <div class="gui-box" style="margin-bottom:10px">
              <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:800"><span>HP（遅延減少バー付き）</span><span id="v-hp-t">84 / 100</span></div>
              <div class="gauge-track"><div id="v-hp-lag" class="gauge-lag" style="width:84%"></div><div id="v-hp-bar" class="gauge-fill" style="width:84%;background:var(--gui-hp)"></div></div>
              <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:800;margin-top:6px"><span>MP</span><span id="v-mp-t">60 / 100</span></div>
              <div class="gauge-track" style="height:11px"><div id="v-mp-bar" class="gauge-fill" style="width:60%;background:var(--gui-mp)"></div></div>
              <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:800;margin-top:6px"><span>STAMINA</span><span id="v-st-t">90%</span></div>
              <div class="gauge-track" style="height:9px"><div id="v-st-bar" class="gauge-fill" style="width:90%;background:var(--gui-stamina)"></div></div>
            </div>
            <div style="font-size:11px;font-weight:800;letter-spacing:0.06em;margin-bottom:3px">BOSS: 鉄塔の番人・アルガス <span id="v-boss-t">78%</span></div>
            <div class="gauge-track" style="height:14px"><div id="v-boss-lag" class="gauge-lag" style="width:78%"></div><div id="v-boss-bar" class="gauge-fill" style="width:78%;background:var(--gui-accent)"></div></div>
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px">
              <button type="button" class="gui-btn" data-act="dmg">被弾 -22</button>
              <button type="button" class="gui-btn" data-act="heal">回復 +25</button>
              <button type="button" class="gui-btn" data-act="skill">魔法 -18MP</button>
              <button type="button" class="gui-btn" data-act="boss">ボス攻撃</button>
            </div>
          `;
          body.appendChild(scene);
          const sync = () => {
            scene.querySelector('#v-hp-t').textContent = `${hp} / 100`;
            scene.querySelector('#v-hp-bar').style.width = hp + '%';
            setTimeout(() => { const el = scene.querySelector('#v-hp-lag'); if (el) el.style.width = hp + '%'; }, 240);
            scene.querySelector('#v-mp-t').textContent = `${mp} / 100`;
            scene.querySelector('#v-mp-bar').style.width = mp + '%';
            scene.querySelector('#v-st-t').textContent = st + '%';
            scene.querySelector('#v-st-bar').style.width = st + '%';
            scene.querySelector('#v-boss-t').textContent = boss + '%';
            scene.querySelector('#v-boss-bar').style.width = boss + '%';
            setTimeout(() => { const el = scene.querySelector('#v-boss-lag'); if (el) el.style.width = boss + '%'; }, 260);
          };
          scene.querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', () => {
            const a = b.dataset.act;
            if (a === 'dmg') hp = Math.max(0, hp - 22);
            if (a === 'heal') { hp = Math.min(100, hp + 25); mp = Math.min(100, mp + 15); st = 100; }
            if (a === 'skill') { mp = Math.max(0, mp - 18); st = Math.max(0, st - 25); }
            if (a === 'boss') boss = boss <= 15 ? 100 : boss - 17;
            sync();
          }));
        }
      );

      /* 2. Minimap & Compass */
      makeCard(UI_CATALOG[1],
        `<!-- SVG Radar + Compass Bar -->\n<svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="54" fill="#18222B" stroke="#D5CEC0"/></svg>`,
        (body) => {
          let heading = 35;
          const scene = GCA.el('div', { className: 'gui-scene-canvas' });
          scene.innerHTML = `
            <div class="gui-box" style="padding:6px 10px;margin-bottom:10px;overflow:hidden">
              <div style="display:flex;justify-content:space-between;font-family:var(--font-mono);font-size:12px;font-weight:800" id="cmp-strip"></div>
            </div>
            <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap">
              <svg id="radar-svg" width="118" height="118" viewBox="0 0 120 120" style="border:2px solid var(--gui-border);background:#152028;border-radius:50%;flex-shrink:0">
                <circle cx="60" cy="60" r="38" fill="none" stroke="rgba(255,255,255,0.18)"/>
                <path d="M60 6V114M6 60H114" stroke="rgba(255,255,255,0.14)"/>
                <path id="radar-cone" d="M60 60 L40 16 A50 50 0 0 1 80 16 Z" fill="rgba(232,166,60,0.28)"/>
                <circle cx="88" cy="36" r="4" fill="#E0523D"/>
                <rect x="28" y="42" width="7" height="7" fill="#52B788"/>
                <polygon points="60,52 66,65 60,62 54,65" fill="#FFF1E8"/>
              </svg>
              <div style="flex:1;min-width:140px">
                <label class="ctrl-label" style="color:var(--gui-ink)">向いている方位: <span id="cmp-deg" class="mono">35°</span></label>
                <input id="cmp-rng" type="range" class="ctrl-range" min="0" max="359" value="35" style="width:100%;margin-top:6px">
                <p style="font-size:11.5px;margin:8px 0 0;color:var(--gui-muted)">赤点=敵 / 緑四角=宝箱 / 扇形=カメラ視野</p>
              </div>
            </div>
          `;
          body.appendChild(scene);
          const dirs = ['N','NE','E','SE','S','SW','W','NW'];
          const update = () => {
            scene.querySelector('#cmp-deg').textContent = heading + '°';
            scene.querySelector('#radar-cone').setAttribute('transform', `rotate(${heading} 60 60)`);
            const center = Math.round(heading / 45) % 8;
            const seq = [-2,-1,0,1,2].map((o) => {
              const d = dirs[(center + o + 8) % 8];
              return o === 0 ? `<span style="color:var(--gui-accent);text-decoration:underline">[${d}]</span>` : `<span>${d}</span>`;
            }).join('');
            scene.querySelector('#cmp-strip').innerHTML = seq;
          };
          scene.querySelector('#cmp-rng').addEventListener('input', (e) => { heading = Number(e.target.value); update(); });
          update();
        }
      );

      /* 3. Combo, Score & Turn Order Timeline */
      makeCard(UI_CATALOG[2],
        `<div class="turn-timeline"><span class="turn-active">勇者</span><span>盗賊</span><span>魔導士</span><span>敵A</span></div>`,
        (body) => {
          let combo = 12, score = 14800;
          const queue = ['勇者', '盗賊', '敵・兵士', '魔導士', '敵・弓兵'];
          const scene = GCA.el('div', { className: 'gui-scene-canvas' });
          scene.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:10px">
              <div><span style="font-size:28px;font-weight:900;color:var(--gui-accent);font-variant-numeric:tabular-nums" id="cb-num">12</span> <strong>HITS</strong></div>
              <div class="mono" style="font-size:15px;font-weight:800;font-variant-numeric:tabular-nums">SCORE <span id="cb-sc">014,800</span></div>
            </div>
            <div style="font-size:11px;font-weight:800;margin-bottom:4px">TURN ORDER（行動順タイムライン）</div>
            <div id="turn-row" style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:10px"></div>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <button type="button" class="gui-btn" id="btn-hit-add">コンボ加算 +1</button>
              <button type="button" class="gui-btn" id="btn-turn-next">次のターンへ送る</button>
            </div>
          `;
          body.appendChild(scene);
          const renderTurns = () => {
            scene.querySelector('#turn-row').innerHTML = queue.map((u, i) => `
              <span style="padding:4px 8px;border:2px solid var(--gui-border);font-size:11.5px;font-weight:800;background:${i===0?'var(--gui-accent)':'var(--gui-panel)'};color:${i===0?'#FFF':'var(--gui-ink)'}">
                ${i === 0 ? '▶ ' : ''}${GCA.esc(u)}
              </span>`).join('');
          };
          scene.querySelector('#btn-hit-add').addEventListener('click', () => {
            combo++;
            score += 250 * Math.min(combo, 20);
            scene.querySelector('#cb-num').textContent = String(combo);
            scene.querySelector('#cb-sc').textContent = String(score).padStart(6, '0').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
          });
          scene.querySelector('#btn-turn-next').addEventListener('click', () => {
            queue.push(queue.shift());
            renderTurns();
          });
          renderTurns();
        }
      );

      /* 4. Diegetic Suit Gauge & World Terminal */
      makeCard(UI_CATALOG[3],
        `<!-- Diegetic Spine/Pack Gauge rendered as in-world hardware -->`,
        (body) => {
          let cells = 5;
          const scene = GCA.el('div', { className: 'gui-scene-canvas' });
          scene.innerHTML = `
            <div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap">
              <div style="width:92px;padding:10px;border:2px solid #86918A;background:#272D2A;text-align:center">
                <div style="font-size:10px;color:#B5C2B9;font-family:var(--font-mono);margin-bottom:6px">SUIT RIG</div>
                <div id="die-segs" style="display:flex;flex-direction:column;gap:4px"></div>
                <div style="font-size:10px;color:#E6B85C;font-family:var(--font-mono);margin-top:6px" id="die-lbl">5/6 CELLS</div>
              </div>
              <div class="gui-box" style="flex:1;min-width:165px">
                <div style="font-size:11px;font-weight:800;margin-bottom:4px">世界内・整備端末 #04</div>
                <p style="margin:0 0 8px;font-size:12px">HUDの数字ではなく、キャラの装備背面や端末画面に物理残量を刻むことで没入感を高めます。</p>
                <div style="display:flex;gap:6px">
                  <button type="button" class="gui-btn" id="die-use">出力消費</button>
                  <button type="button" class="gui-btn" id="die-chg">充電</button>
                </div>
              </div>
            </div>
          `;
          body.appendChild(scene);
          const draw = () => {
            const col = cells <= 2 ? '#D94B38' : cells <= 4 ? '#E6A732' : '#4CC37A';
            let h = '';
            for (let i = 6; i >= 1; i--) {
              h += `<div style="height:10px;border:1px solid #111;background:${i <= cells ? col : '#181C1A'}"></div>`;
            }
            scene.querySelector('#die-segs').innerHTML = h;
            scene.querySelector('#die-lbl').textContent = `${cells}/6 CELLS`;
          };
          scene.querySelector('#die-use').addEventListener('click', () => { cells = Math.max(0, cells - 1); draw(); });
          scene.querySelector('#die-chg').addEventListener('click', () => { cells = Math.min(6, cells + 1); draw(); });
          draw();
        }
      );

      /* 5. Spatial Overhead Bar, Interact Prompt & Damage Float (NO screen shake) */
      makeCard(UI_CATALOG[4],
        `<div class="spatial-tag">[E] 宝箱を開ける</div>\n<!-- Floating damage animates translateY & opacity only (no screen shake) -->`,
        (body) => {
          let ehp = 100;
          const scene = GCA.el('div', { className: 'gui-scene-canvas', style: 'min-height:175px' });
          scene.innerHTML = `
            <div style="display:flex;justify-content:space-around;align-items:flex-end;height:145px;position:relative" id="sp-arena">
              <div style="text-align:center;position:relative">
                <div style="width:76px;height:8px;background:#111;border:1px solid #FFF;margin:0 auto 4px"><div id="sp-ehp" style="height:100%;width:100%;background:#D9483B;transition:width 0.15s"></div></div>
                <button type="button" class="gui-btn" id="sp-enemy" style="width:68px;height:68px">敵スライム<br><small>タップ攻撃</small></button>
              </div>
              <div style="text-align:center">
                <div style="display:inline-block;padding:2px 7px;background:var(--gui-panel);border:2px solid var(--gui-border);font-size:11px;font-weight:800;margin-bottom:6px">[E] 調べる</div><br>
                <button type="button" class="gui-btn" id="sp-chest" style="width:68px;height:52px">宝箱</button>
              </div>
            </div>
            <div id="sp-msg" style="font-size:11.5px;margin-top:6px;color:var(--gui-muted)">敵をタップで空間ダメージ数値ポップ（画面固定・揺れなし）</div>
          `;
          body.appendChild(scene);
          const arena = scene.querySelector('#sp-arena');
          scene.querySelector('#sp-enemy').addEventListener('click', () => {
            const dmg = 18 + Math.floor(Math.random() * 19);
            const crit = dmg >= 32;
            ehp = ehp - dmg <= 0 ? 100 : ehp - dmg;
            scene.querySelector('#sp-ehp').style.width = ehp + '%';
            const pop = GCA.el('span', {
              text: crit ? `${dmg} CRIT!` : String(dmg),
              style: `position:absolute;left:22%;top:28px;font-weight:900;font-size:${crit?18:15}px;color:${crit?'#F5C542':'#FFF'};text-shadow:2px 2px 0 #000;pointer-events:none;transition:transform 0.6s ease-out,opacity 0.6s`
            });
            arena.appendChild(pop);
            requestAnimationFrame(() => { pop.style.transform = 'translateY(-28px)'; pop.style.opacity = '0'; });
            setTimeout(() => pop.remove(), 650);
          });
          scene.querySelector('#sp-chest').addEventListener('click', () => {
            scene.querySelector('#sp-msg').textContent = '宝箱を開けた！ 「鉄の鍵」を手に入れた。';
          });
        }
      );

      /* 6. Meta Status Feedback Frame (NO screen shake) */
      makeCard(UI_CATALOG[5],
        `/* Meta UI: Screen-edge radial status framing without screen shake */\nbox-shadow: inset 0 0 42px rgba(186, 36, 28, 0.72);`,
        (body) => {
          const states = {
            normal: { label: '通常', shadow: 'none', text: '視界クリア（障害なし）' },
            lowhp:  { label: '瀕死(低HP)', shadow: 'inset 0 0 46px rgba(196, 32, 24, 0.78)', text: '画面外縁の暗赤ビネットで数値を見ずに危険を直感伝達' },
            frost:  { label: '凍結', shadow: 'inset 0 0 44px rgba(112, 198, 232, 0.72)', text: '冷気フレームで移動速度低下状態を視覚伝達' },
            poison: { label: '毒状態', shadow: 'inset 0 0 44px rgba(116, 158, 42, 0.72)', text: '外縁の苔緑フレームで継続ダメージ状態を表現' }
          };
          const scene = GCA.el('div', { className: 'gui-scene-canvas', style: 'min-height:150px;transition:box-shadow 0.25s' });
          scene.innerHTML = `
            <div style="text-align:center;padding:18px 8px">
              <div style="font-weight:800;font-size:14px;margin-bottom:6px" id="meta-st-lbl">状態: 通常</div>
              <p id="meta-st-desc" style="font-size:12px;margin:0 0 12px;color:var(--gui-muted)">視界クリア（障害なし）</p>
              <div style="display:flex;justify-content:center;gap:6px;flex-wrap:wrap" id="meta-btns"></div>
            </div>
          `;
          body.appendChild(scene);
          const wrap = scene.querySelector('#meta-btns');
          Object.keys(states).forEach((k) => {
            const b = GCA.el('button', { type: 'button', className: 'gui-btn', text: states[k].label });
            b.addEventListener('click', () => {
              scene.style.boxShadow = states[k].shadow;
              scene.querySelector('#meta-st-lbl').textContent = '状態: ' + states[k].label;
              scene.querySelector('#meta-st-desc').textContent = states[k].text;
            });
            wrap.appendChild(b);
          });
        }
      );

      /* 7. RPG Dialog with Ruby, Typewriter, Branches & Log */
      makeCard(UI_CATALOG[6],
        `<div class="rpg-dialog"><div class="speaker">案内人</div><p><ruby>古<rt>いにしえ</rt></ruby>の塔へようこそ。</p></div>`,
        (body) => {
          const lines = [
            { spk: '測量士・ミオ', plain: 'この塔の地図は完全だ。どの階層から調査する？', ruby: 'この<ruby>塔<rt>とう</rt></ruby>の<ruby>地図<rt>ちず</rt></ruby>は<ruby>完全<rt>かんぜん</rt></ruby>だ。どの<ruby>階層<rt>かいそう</rt></ruby>から<ruby>調査<rt>ちょうさ</rt></ruby>する？' },
            { spk: '測量士・ミオ', plain: '上層は風が強いが、見晴らしが良いぞ。', ruby: '<ruby>上層<rt>じょうそう</rt></ruby>は<ruby>風<rt>かぜ</rt></ruby>が<ruby>強<rt>つよ</rt></ruby>いが、<ruby>見晴<rt>みは</rt></ruby>らしが<ruby>良<rt>よ</rt></ruby>いぞ。' },
            { spk: '測量士・ミオ', plain: '地下室は松明の明かりが頼りだ。慎重に進もう。', ruby: '<ruby>地下室<rt>ちかしつ</rt></ruby>は<ruby>松明<rt>たいまつ</rt></ruby>の<ruby>明<rt>あ</rt></ruby>かりが<ruby>頼<rt>たよ</rt></ruby>りだ。<ruby>慎重<rt>しんちょう</rt></ruby>に<ruby>進<rt>すす</rt></ruby>もう。' }
          ];
          let timer = null, log = [lines[0].plain];
          const scene = GCA.el('div', { className: 'gui-scene-canvas' });
          scene.innerHTML = `
            <div class="gui-box">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
                <strong id="dlg-spk" style="color:var(--gui-accent)">測量士・ミオ</strong>
                <button type="button" class="gui-btn" id="dlg-log-btn" style="min-height:26px;padding:2px 8px;font-size:11px">履歴ログ</button>
              </div>
              <div id="dlg-text" style="min-height:48px;font-size:13.5px;line-height:1.7"></div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
                <button type="button" class="gui-btn" data-ch="1">▶ 上層を調べる</button>
                <button type="button" class="gui-btn" data-ch="2">▶ 地下室へ降りる</button>
                <button type="button" class="gui-btn" data-ch="0">↺ 最初から文字送り</button>
              </div>
              <div id="dlg-log" hidden style="margin-top:8px;padding-top:8px;border-top:1px solid var(--gui-border);font-size:11.5px;max-height:76px;overflow:auto"></div>
            </div>
          `;
          body.appendChild(scene);
          const playLine = (idx) => {
            clearInterval(timer);
            const l = lines[idx];
            scene.querySelector('#dlg-spk').textContent = l.spk;
            const out = scene.querySelector('#dlg-text');
            let n = 0;
            out.textContent = '';
            timer = setInterval(() => {
              n++;
              out.textContent = l.plain.slice(0, n);
              if (n >= l.plain.length) {
                clearInterval(timer);
                out.innerHTML = l.ruby; // Show furigana ruby on completion
              }
            }, 28);
            if (log[log.length - 1] !== l.plain) log.push(l.plain);
            scene.querySelector('#dlg-log').innerHTML = log.map((t, i) => `<div>${i + 1}. ${GCA.esc(t)}</div>`).join('');
          };
          scene.querySelectorAll('[data-ch]').forEach((b) => b.addEventListener('click', () => playLine(Number(b.dataset.ch))));
          scene.querySelector('#dlg-log-btn').addEventListener('click', () => {
            const el = scene.querySelector('#dlg-log');
            el.hidden = !el.hidden;
          });
          playLine(0);
        }
      );

      /* 8. Inventory Grid (Click-to-Swap + Rarity Frames + Details) */
      makeCard(UI_CATALOG[7],
        `<div class="inv-grid"><button class="inv-slot inv-rarity-rare">鉄剣<span class="inv-qty">1</span></button></div>`,
        (body) => {
          const slots = [
            { name: '鉄の長剣', qty: 1, rarity: 'rare', desc: '攻撃+14 / 扱いやすい標準剣' },
            { name: '回復薬', qty: 5, rarity: 'common', desc: 'HPを40回復する調合薬' },
            { name: '古の護符', qty: 1, rarity: 'relic', desc: '全状態異常耐性+25%' },
            { name: '松明', qty: 3, rarity: 'common', desc: '暗い通路の視界を広げる' },
            { name: '炎の巻物', qty: 2, rarity: 'epic', desc: '前方へ火柱を放つ消費書' },
            null, null, null
          ];
          let picked = 0;
          const scene = GCA.el('div', { className: 'gui-scene-canvas' });
          scene.innerHTML = `
            <div class="inv-grid" id="inv-grid"></div>
            <div class="gui-box" style="margin-top:8px;padding:8px 10px" id="inv-detail"></div>
          `;
          body.appendChild(scene);
          const render = () => {
            const g = scene.querySelector('#inv-grid');
            g.innerHTML = '';
            slots.forEach((it, idx) => {
              const b = GCA.el('button', {
                type: 'button',
                className: 'inv-slot' + (it ? ' inv-rarity-' + it.rarity : '') + (picked === idx ? ' selected' : '')
              });
              b.innerHTML = it ? `<span>${GCA.esc(it.name)}</span><span class="inv-qty">×${it.qty}</span>` : '<span style="opacity:0.45">空</span>';
              b.addEventListener('click', () => {
                if (picked === null) { picked = idx; }
                else if (picked === idx) { picked = null; }
                else {
                  const tmp = slots[picked]; slots[picked] = slots[idx]; slots[idx] = tmp;
                  picked = idx;
                }
                render();
              });
              g.appendChild(b);
            });
            const cur = picked !== null ? slots[picked] : null;
            scene.querySelector('#inv-detail').innerHTML = cur
              ? `<strong>${GCA.esc(cur.name)}</strong> <span class="pill">${cur.rarity.toUpperCase()}</span><div style="font-size:11.5px;margin-top:3px">${GCA.esc(cur.desc)}（別スロットを押すと入替）</div>`
              : '<span style="font-size:12px">任意のスロットを押して選択し、別スロットを押すと入替できます。</span>';
          };
          render();
        }
      );

      /* 9. Radial Weapon Wheel */
      makeCard(UI_CATALOG[8],
        `<!-- 6-Slice Interactive SVG Radial Menu -->\nconst sector = Math.floor(((Math.atan2(dy, dx) + Math.PI * 2.5) % (Math.PI * 2)) / (Math.PI * 2 / 6));`,
        (body) => {
          const items = ['長剣', '大盾', '短弓', '回復薬', '爆弾', '松明'];
          let active = 0;
          const scene = GCA.el('div', { className: 'gui-scene-canvas', style: 'text-align:center' });
          const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
          svg.setAttribute('viewBox', '0 0 220 220');
          svg.style.cssText = 'width:196px;height:196px;display:block;margin:0 auto;touch-action:none;cursor:pointer';
          scene.appendChild(svg);
          const lbl = GCA.el('div', { style: 'font-size:12px;font-weight:800;margin-top:6px' });
          scene.appendChild(lbl);
          body.appendChild(scene);

          const render = () => {
            let out = '';
            const cx = 110, cy = 110, rOut = 98, rIn = 42;
            for (let i = 0; i < 6; i++) {
              const a0 = (i * 60 - 120) * Math.PI / 180;
              const a1 = ((i + 1) * 60 - 120) * Math.PI / 180;
              const x1 = cx + rOut * Math.cos(a0), y1 = cy + rOut * Math.sin(a0);
              const x2 = cx + rOut * Math.cos(a1), y2 = cy + rOut * Math.sin(a1);
              const x3 = cx + rIn * Math.cos(a1), y3 = cy + rIn * Math.sin(a1);
              const x4 = cx + rIn * Math.cos(a0), y4 = cy + rIn * Math.sin(a0);
              const mid = (a0 + a1) / 2;
              const tx = cx + 70 * Math.cos(mid), ty = cy + 70 * Math.sin(mid) + 4;
              const fill = i === active ? 'var(--gui-accent)' : 'var(--gui-panel)';
              const tc = i === active ? '#FFFFFF' : 'var(--gui-ink)';
              out += `<path data-sec="${i}" d="M${x1},${y1} A${rOut},${rOut} 0 0 1 ${x2},${y2} L${x3},${y3} A${rIn},${rIn} 0 0 0 ${x4},${y4} Z" fill="${fill}" stroke="var(--gui-border)" stroke-width="2"/>`;
              out += `<text x="${tx}" y="${ty}" text-anchor="middle" fill="${tc}" font-size="11.5" font-weight="800" pointer-events="none">${items[i]}</text>`;
            }
            out += `<circle cx="${cx}" cy="${cy}" r="${rIn - 3}" fill="var(--gui-bg)" stroke="var(--gui-border)" stroke-width="2"/>`;
            out += `<text x="${cx}" y="${cy + 4}" text-anchor="middle" fill="var(--gui-ink)" font-size="12" font-weight="800">${items[active]}</text>`;
            svg.innerHTML = out;
            lbl.textContent = `選択中装備: ${items[active]}（リングをなぞる・タップで即切替）`;
          };
          const pickFromEvent = (e) => {
            const rc = svg.getBoundingClientRect();
            const dx = e.clientX - (rc.left + rc.width / 2);
            const dy = e.clientY - (rc.top + rc.height / 2);
            if (Math.hypot(dx, dy) < 16) return;
            const deg = (Math.atan2(dy, dx) * 180 / Math.PI + 360 + 120) % 360;
            active = Math.floor(deg / 60) % 6;
            render();
          };
          svg.addEventListener('pointerdown', pickFromEvent);
          svg.addEventListener('pointermove', (e) => { if (e.buttons) pickFromEvent(e); });
          render();
        }
      );

      /* 10. Skill Tree */
      makeCard(UI_CATALOG[9],
        `// 前提ノード(req)が解放済みかつSP>0のときのみ取得可能\nconst canUnlock = !node.unlocked && sp > 0 && (!node.req || nodes[node.req].unlocked);`,
        (body) => {
          let sp = 3;
          const nodes = [
            { id: 'root', label: '基礎剣術', req: null, x: 110, y: 26, unlocked: true },
            { id: 'l1', label: '連撃', req: 'root', x: 52, y: 88, unlocked: false },
            { id: 'r1', label: 'パリィ', req: 'root', x: 168, y: 88, unlocked: false },
            { id: 'l2', label: '旋風斬', req: 'l1', x: 52, y: 150, unlocked: false },
            { id: 'r2', label: '鉄壁', req: 'r1', x: 168, y: 150, unlocked: false }
          ];
          const scene = GCA.el('div', { className: 'gui-scene-canvas' });
          scene.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
              <strong id="sk-sp">残りSP: 3</strong>
              <button type="button" class="gui-btn" id="sk-rst" style="min-height:26px;padding:2px 8px;font-size:11px">リセット</button>
            </div>
            <div style="position:relative;height:186px;max-width:240px;margin:0 auto" id="sk-canvas"></div>
          `;
          body.appendChild(scene);
          const render = () => {
            scene.querySelector('#sk-sp').textContent = '残りSP: ' + sp;
            const host = scene.querySelector('#sk-canvas');
            let lines = '<svg viewBox="0 0 220 186" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none">';
            nodes.forEach((n) => {
              if (!n.req) return;
              const p = nodes.find((x) => x.id === n.req);
              lines += `<line x1="${p.x}" y1="${p.y}" x2="${n.x}" y2="${n.y}" stroke="${n.unlocked ? 'var(--gui-accent)' : 'var(--gui-border)'}" stroke-width="${n.unlocked ? 3 : 1.5}"/>`;
            });
            lines += '</svg>';
            host.innerHTML = lines;
            nodes.forEach((n) => {
              const parentOk = !n.req || nodes.find((x) => x.id === n.req).unlocked;
              const btn = GCA.el('button', {
                type: 'button',
                className: 'gui-btn',
                text: (n.unlocked ? '✓ ' : '') + n.label,
                style: `position:absolute;left:${n.x - 42}px;top:${n.y - 16}px;width:84px;min-height:32px;padding:2px 4px;font-size:11px;opacity:${parentOk || n.unlocked ? 1 : 0.45};background:${n.unlocked ? 'var(--gui-accent)' : 'var(--gui-panel)'};color:${n.unlocked ? '#FFF' : 'var(--gui-ink)'}`
              });
              btn.addEventListener('click', () => {
                if (!n.unlocked && parentOk && sp > 0) { n.unlocked = true; sp--; render(); }
              });
              host.appendChild(btn);
            });
          };
          scene.querySelector('#sk-rst').addEventListener('click', () => {
            sp = 3;
            nodes.forEach((n) => n.unlocked = n.id === 'root');
            render();
          });
          render();
        }
      );

      /* 11. Card Hand & JRPG Command */
      makeCard(UI_CATALOG[10],
        `.play-card:hover { transform: translateY(-14px); }`,
        (body) => {
          let cost = 3;
          const deck = [
            { name: '斬撃', c: 1, d: '敵に6ダメージ' },
            { name: '防御陣', c: 1, d: 'ブロック+7' },
            { name: '火球', c: 2, d: '全体8ダメージ' },
            { name: '集中', c: 0, d: 'マナ+1・1枚引く' }
          ];
          const scene = GCA.el('div', { className: 'gui-scene-canvas' });
          scene.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:center">
              <strong id="cd-mp">残コスト: 3 / 3</strong>
              <button type="button" class="gui-btn" id="cd-end" style="min-height:28px;font-size:11px">ターン終了（回復）</button>
            </div>
            <div class="card-hand-stage" id="cd-hand"></div>
            <div id="cd-log" style="font-size:11.5px;color:var(--gui-muted)">カードをタップ/クリックで使用</div>
          `;
          body.appendChild(scene);
          const handEl = scene.querySelector('#cd-hand');
          deck.forEach((c) => {
            const btn = GCA.el('button', { type: 'button', className: 'play-card' });
            btn.innerHTML = `<div style="display:flex;justify-content:space-between;font-weight:900"><span>${GCA.esc(c.name)}</span><span style="color:var(--gui-accent)">${c.c}</span></div><div style="font-size:11px;line-height:1.35">${GCA.esc(c.d)}</div>`;
            btn.addEventListener('click', () => {
              if (cost < c.c) { scene.querySelector('#cd-log').textContent = 'コスト不足！ターン終了で回復してください。'; return; }
              cost = Math.min(5, cost - c.c + (c.c === 0 ? 1 : 0));
              scene.querySelector('#cd-mp').textContent = `残コスト: ${cost} / 3`;
              scene.querySelector('#cd-log').textContent = `「${c.name}」を使用 → ${c.d}`;
            });
            handEl.appendChild(btn);
          });
          scene.querySelector('#cd-end').addEventListener('click', () => {
            cost = 3;
            scene.querySelector('#cd-mp').textContent = '残コスト: 3 / 3';
            scene.querySelector('#cd-log').textContent = '新しいターンを開始しました。';
          });
        }
      );

      /* 12. Title & Save/Load Slots */
      makeCard(UI_CATALOG[11],
        `<div class="save-slot"><strong>SLOT 01</strong><span>Lv.24 / 鉄塔3F / 04:12</span></div>`,
        (body) => {
          const slots = [
            { id: 1, loc: '鉄塔・第3層', lv: 24, time: '04:12' },
            { id: 2, loc: '港町アルカ', lv: 11, time: '01:35' },
            { id: 3, loc: '（空きスロット）', lv: 0, time: '--:--' }
          ];
          const scene = GCA.el('div', { className: 'gui-scene-canvas' });
          scene.innerHTML = `<div id="sv-list" style="display:flex;flex-direction:column;gap:6px"></div><div id="sv-msg" style="font-size:11.5px;margin-top:8px;color:var(--gui-muted)">各スロットへ上書き保存・読込テストができます</div>`;
          body.appendChild(scene);
          const render = () => {
            const list = scene.querySelector('#sv-list');
            list.innerHTML = '';
            slots.forEach((s) => {
              const row = GCA.el('div', { className: 'gui-box', style: 'padding:8px 10px;display:flex;justify-content:space-between;align-items:center;gap:8px' });
              row.innerHTML = `<div><strong>SLOT 0${s.id}</strong> ${GCA.esc(s.loc)}<div style="font-size:11px;color:var(--gui-muted)">${s.lv ? `LV.${s.lv} / プレイ ${s.time}` : 'データなし'}</div></div>`;
              const btns = GCA.el('div', { style: 'display:flex;gap:4px' });
              const bS = GCA.el('button', { type: 'button', className: 'gui-btn', text: '保存', style: 'min-height:28px;padding:2px 8px' });
              bS.addEventListener('click', () => {
                const now = new Date();
                s.loc = '現在地・標本室';
                s.lv = Math.max(1, s.lv + 1);
                s.time = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
                scene.querySelector('#sv-msg').textContent = `SLOT 0${s.id} にセーブしました。`;
                render();
              });
              const bL = GCA.el('button', { type: 'button', className: 'gui-btn', text: '読込', style: 'min-height:28px;padding:2px 8px' });
              bL.addEventListener('click', () => {
                scene.querySelector('#sv-msg').textContent = s.lv ? `SLOT 0${s.id}（${s.loc}）を読み込みました。` : `SLOT 0${s.id} は空です。`;
              });
              btns.append(bS, bL);
              row.appendChild(btns);
              list.appendChild(row);
            });
          };
          render();
        }
      );

      /* 13. Settings, Confirm Modal & Achievement Toast */
      makeCard(UI_CATALOG[12],
        `<div class="achievement-toast">★ 実績解除: 初回の鉄塔踏破</div>`,
        (body) => {
          const scene = GCA.el('div', { className: 'gui-scene-canvas', style: 'position:relative;min-height:175px' });
          scene.innerHTML = `
            <div class="gui-box">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
                <label style="font-size:12px;font-weight:800">BGM音量</label>
                <input type="range" class="ctrl-range" min="0" max="100" value="70" style="width:120px">
              </div>
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
                <label style="font-size:12px;font-weight:800">テキスト速度</label>
                <select class="ctrl-select" style="min-height:28px;padding:2px 6px"><option>標準</option><option selected>高速</option><option>瞬間表示</option></select>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                <button type="button" class="gui-btn" id="btn-show-modal">確認モーダルを開く</button>
                <button type="button" class="gui-btn" id="btn-show-ach">実績通知を出す</button>
              </div>
            </div>
            <div id="ui-ach-banner" hidden style="position:absolute;top:8px;right:8px;left:8px;background:var(--gui-accent);color:#FFF;padding:8px 12px;border:2px solid var(--gui-border);font-weight:800;font-size:12px">★ 実績解除: 精密設計の達人</div>
            <div id="ui-confirm-ov" hidden style="position:absolute;inset:0;background:rgba(0,0,0,0.62);display:flex;align-items:center;justify-content:center;padding:12px">
              <div class="gui-box" style="max-width:250px;width:100%;text-align:center">
                <div style="font-weight:800;margin-bottom:6px">タイトルへ戻りますか？</div>
                <p style="font-size:11.5px;margin:0 0 10px">未保存の進行は失われます。</p>
                <div style="display:flex;justify-content:center;gap:8px">
                  <button type="button" class="gui-btn" id="ov-ok">戻る</button>
                  <button type="button" class="gui-btn" id="ov-cancel">キャンセル</button>
                </div>
              </div>
            </div>
          `;
          body.appendChild(scene);
          scene.querySelector('#btn-show-modal').addEventListener('click', () => { scene.querySelector('#ui-confirm-ov').hidden = false; });
          scene.querySelector('#ov-ok').addEventListener('click', () => { scene.querySelector('#ui-confirm-ov').hidden = true; });
          scene.querySelector('#ov-cancel').addEventListener('click', () => { scene.querySelector('#ui-confirm-ov').hidden = true; });
          let achTimer = null;
          scene.querySelector('#btn-show-ach').addEventListener('click', () => {
            const el = scene.querySelector('#ui-ach-banner');
            el.hidden = false;
            clearTimeout(achTimer);
            achTimer = setTimeout(() => { el.hidden = true; }, 2000);
          });
        }
      );

      /* 14. Mobile Virtual Gamepad (NO vibration!) */
      makeCard(UI_CATALOG[13],
        `/* Mobile touch controls: touch-action: none; NO navigator.vibrate */`,
        (body) => {
          const scene = GCA.el('div', { className: 'gui-scene-canvas' });
          scene.innerHTML = `
            <div class="vpad-zone">
              <div class="dpad-grid" id="vp-dpad">
                <div></div><button type="button" class="dpad-btn" data-dir="UP">↑</button><div></div>
                <button type="button" class="dpad-btn" data-dir="LEFT">←</button><div style="background:var(--gui-panel-alt);border:1px solid var(--gui-border)"></div><button type="button" class="dpad-btn" data-dir="RIGHT">→</button>
                <div></div><button type="button" class="dpad-btn" data-dir="DOWN">↓</button><div></div>
              </div>
              <div class="vstick-base" id="vp-stick"><div class="vstick-knob" id="vp-knob"></div></div>
              <div class="abxy-grid" id="vp-abxy">
                <div></div><button type="button" class="abxy-btn" data-btn="Y">Y</button><div></div>
                <button type="button" class="abxy-btn" data-btn="X">X</button><div></div><button type="button" class="abxy-btn" data-btn="B">B</button>
                <div></div><button type="button" class="abxy-btn" data-btn="A">A</button><div></div>
              </div>
            </div>
            <div id="vp-readout" class="mono" style="font-size:11.5px;margin-top:4px;padding:6px 8px;background:var(--gui-panel);border:1px solid var(--gui-border)">STICK: (0.00, 0.00) | INPUT: 待機中</div>
          `;
          body.appendChild(scene);
          const readout = scene.querySelector('#vp-readout');
          const pressed = new Set();
          let sx = 0, sy = 0;
          const show = () => {
            const list = pressed.size ? Array.from(pressed).join('+') : '待機中';
            readout.textContent = `STICK: (${sx.toFixed(2)}, ${sy.toFixed(2)}) | INPUT: ${list}`;
          };
          scene.querySelectorAll('[data-dir],[data-btn]').forEach((b) => {
            const key = b.dataset.dir || b.dataset.btn;
            b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.classList.add('pressed'); pressed.add(key); show(); });
            const rel = () => { b.classList.remove('pressed'); pressed.delete(key); show(); };
            b.addEventListener('pointerup', rel);
            b.addEventListener('pointerleave', rel);
            b.addEventListener('pointercancel', rel);
          });

          const base = scene.querySelector('#vp-stick');
          const knob = scene.querySelector('#vp-knob');
          let activePtr = null;
          const moveStick = (e) => {
            const rc = base.getBoundingClientRect();
            const cx = rc.left + rc.width / 2, cy = rc.top + rc.height / 2;
            const maxR = 34;
            let dx = e.clientX - cx, dy = e.clientY - cy;
            const d = Math.hypot(dx, dy);
            if (d > maxR) { dx = dx / d * maxR; dy = dy / d * maxR; }
            knob.style.left = (32 + dx) + 'px';
            knob.style.top = (32 + dy) + 'px';
            sx = dx / maxR; sy = dy / maxR;
            show();
          };
          base.addEventListener('pointerdown', (e) => { activePtr = e.pointerId; base.setPointerCapture(e.pointerId); moveStick(e); });
          base.addEventListener('pointermove', (e) => { if (e.pointerId === activePtr) moveStick(e); });
          const endStick = (e) => {
            if (e.pointerId !== activePtr) return;
            activePtr = null; sx = 0; sy = 0;
            knob.style.left = '32px'; knob.style.top = '32px';
            show();
          };
          base.addEventListener('pointerup', endStick);
          base.addEventListener('pointercancel', endStick);
        }
      );

      /* 15. Accessible Subtitle Box (Game Accessibility Guidelines: 46px@1080p, <=40ch, speaker color, backdrop opacity) */
      makeCard(UI_CATALOG[14],
        `<div class="subtitle-bar" style="background:rgba(0,0,0,0.78);color:#FFF;padding:8px 14px;border-left:4px solid #F2C14E">【案内人】「古い塔の扉が開いたぞ。」</div>`,
        (body) => {
          let bgOp = 0.78, sz = 16, spkIdx = 0;
          const lines = [
            { spk: '案内人・ミオ', col: '#F2C14E', text: '「古い塔の東門は、鐘が鳴る時刻だけ開く。」' },
            { spk: '警備兵', col: '#78C6E8', text: '「霧が深くなってきた。松明を絶やすな！」' },
            { spk: '［環境音］', col: '#A8D8A0', text: '（遠くで重い鉄扉のきしむ音）' }
          ];
          const scene = GCA.el('div', { className: 'gui-scene-canvas' });
          scene.innerHTML = `
            <div style="min-height:84px;display:flex;align-items:flex-end;justify-content:center;padding:8px;background:linear-gradient(180deg,#4D7A9C,#8CB591)">
              <div id="sub-box" style="max-width:40ch;padding:8px 12px;color:#FFFFFF;line-height:1.45;font-weight:700;text-shadow:1px 1px 0 #000"></div>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:8px">
              <label style="font-size:11px;font-weight:800">帯濃度 <input id="sub-op" type="range" class="ctrl-range" min="0.2" max="1" step="0.05" value="0.78" style="width:74px"></label>
              <label style="font-size:11px;font-weight:800">文字 <input id="sub-sz" type="range" class="ctrl-range" min="13" max="22" value="16" style="width:70px"></label>
              <button type="button" class="gui-btn" id="sub-next">次のセリフ/効果音字幕</button>
            </div>
          `;
          body.appendChild(scene);
          const sync = () => {
            const l = lines[spkIdx];
            const box = scene.querySelector('#sub-box');
            box.style.background = `rgba(12, 15, 20, ${bgOp})`;
            box.style.fontSize = sz + 'px';
            box.style.borderLeft = `4px solid ${l.col}`;
            box.innerHTML = `<span style="color:${l.col};margin-right:6px">[${GCA.esc(l.spk)}]</span>${GCA.esc(l.text)}`;
          };
          scene.querySelector('#sub-op').addEventListener('input', (e) => { bgOp = Number(e.target.value); sync(); });
          scene.querySelector('#sub-sz').addEventListener('input', (e) => { sz = Number(e.target.value); sync(); });
          scene.querySelector('#sub-next').addEventListener('click', () => { spkIdx = (spkIdx + 1) % lines.length; sync(); });
          sync();
        }
      );

      /* 16. Quest Objective Tracker */
      makeCard(UI_CATALOG[15],
        `<div class="quest-tracker"><strong>■ 主目的: 鉄塔の鍵を探す</strong><div>[✓] 番人を突破 (1/1)</div><div>[ ] 宝箱を開ける (0/1)</div></div>`,
        (body) => {
          const steps = [
            { txt: '東門の合言葉を確認する', cur: 1, max: 1 },
            { txt: '見張りスライムを撃退する', cur: 2, max: 3 },
            { txt: '塔頂の鐘を鳴らす', cur: 0, max: 1 }
          ];
          const scene = GCA.el('div', { className: 'gui-scene-canvas' });
          scene.innerHTML = `
            <div class="gui-box">
              <div style="font-size:11px;font-weight:800;color:var(--gui-accent)">ACTIVE QUEST</div>
              <div style="font-weight:800;font-size:13.5px;margin-bottom:6px">古塔の測量調査</div>
              <div id="qt-list" style="display:flex;flex-direction:column;gap:5px"></div>
            </div>
          `;
          body.appendChild(scene);
          const render = () => {
            const list = scene.querySelector('#qt-list');
            list.innerHTML = '';
            steps.forEach((s) => {
              const done = s.cur >= s.max;
              const btn = GCA.el('button', {
                type: 'button',
                className: 'gui-btn',
                style: `text-align:left;display:flex;justify-content:space-between;align-items:center;opacity:${done ? 0.65 : 1};text-decoration:${done ? 'line-through' : 'none'}`
              });
              btn.innerHTML = `<span>${done ? '☑' : '☐'} ${GCA.esc(s.txt)}</span><span class="mono">${s.cur}/${s.max}</span>`;
              btn.addEventListener('click', () => { s.cur = s.cur >= s.max ? 0 : s.cur + 1; render(); });
              list.appendChild(btn);
            });
          };
          render();
        }
      );

      /* 17. Equipment Diff Comparison Tooltip (Colorblind-safe ▲/▼ + +/-) */
      makeCard(UI_CATALOG[16],
        `<div class="equip-diff">ATK 14 → 22 <span class="diff-up">▲ +8</span> / SPD 10 → 8 <span class="diff-down">▼ -2</span></div>`,
        (body) => {
          const equipped = { name: '鉄の長剣', atk: 14, def: 4, spd: 10 };
          const candidates = [
            { name: '重鉄の大剣', atk: 24, def: 6, spd: 6 },
            { name: '疾風の短剣', atk: 11, def: 2, spd: 18 },
            { name: '古塔の儀式剣', atk: 19, def: 8, spd: 11 }
          ];
          let idx = 0;
          const scene = GCA.el('div', { className: 'gui-scene-canvas' });
          scene.innerHTML = `
            <div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:8px" id="eq-tabs"></div>
            <div class="gui-box" id="eq-diff-box"></div>
          `;
          body.appendChild(scene);
          const render = () => {
            const c = candidates[idx];
            const diffRow = (lbl, a, b) => {
              const d = b - a;
              const tag = d > 0 ? `<span class="diff-up">▲ +${d}</span>` : d < 0 ? `<span class="diff-down">▼ ${d}</span>` : '<span>― ±0</span>';
              return `<div style="display:flex;justify-content:space-between;font-family:var(--font-mono);font-size:12px;padding:2px 0"><span>${lbl}</span><span>${a} → <strong>${b}</strong> ${tag}</span></div>`;
            };
            scene.querySelector('#eq-diff-box').innerHTML = `
              <div style="font-size:11px;color:var(--gui-muted)">装備中: ${GCA.esc(equipped.name)} → 候補: <strong style="color:var(--gui-accent)">${GCA.esc(c.name)}</strong></div>
              <div style="margin-top:6px">
                ${diffRow('攻撃 ATK', equipped.atk, c.atk)}
                ${diffRow('防御 DEF', equipped.def, c.def)}
                ${diffRow('速度 SPD', equipped.spd, c.spd)}
              </div>
              <div style="font-size:11px;margin-top:6px;color:var(--gui-muted)">※色だけでなく「▲+/▼-」記号を併用し色覚多様性に対応</div>
            `;
          };
          const tHost = scene.querySelector('#eq-tabs');
          candidates.forEach((c, i) => {
            const b = GCA.el('button', { type: 'button', className: 'gui-btn', text: c.name });
            b.addEventListener('click', () => { idx = i; render(); });
            tHost.appendChild(b);
          });
          render();
        }
      );

      /* 18. Keybind Remapper with Conflict Warning */
      makeCard(UI_CATALOG[17],
        `window.addEventListener('keydown', e => { binds[waitingAction] = e.code; });`,
        (body) => {
          const binds = [
            { id: 'jump', label: 'ジャンプ', code: 'Space' },
            { id: 'atk',  label: '攻撃',     code: 'KeyZ' },
            { id: 'dash', label: '回避',     code: 'KeyX' },
            { id: 'menu', label: 'メニュー', code: 'Escape' }
          ];
          let waiting = null;
          const scene = GCA.el('div', { className: 'gui-scene-canvas' });
          scene.innerHTML = `<div id="kb-rows" style="display:flex;flex-direction:column;gap:5px"></div><div id="kb-msg" style="font-size:11.5px;margin-top:6px;color:var(--gui-muted)">行を押してから好きなキーボードキーを押すと割当変更（重複検出付き）</div>`;
          body.appendChild(scene);
          const render = () => {
            const rows = scene.querySelector('#kb-rows');
            rows.innerHTML = '';
            binds.forEach((b) => {
              const dup = binds.filter((x) => x.code === b.code).length > 1;
              const btn = GCA.el('button', {
                type: 'button',
                className: 'gui-btn',
                style: `display:flex;justify-content:space-between;align-items:center;border-color:${waiting === b.id ? 'var(--gui-accent)' : dup ? '#D9483B' : 'var(--gui-border)'}`
              });
              btn.innerHTML = `<span>${GCA.esc(b.label)}</span><span class="mono">${waiting === b.id ? 'キー入力待ち...' : GCA.esc(b.code) + (dup ? ' ⚠重複' : '')}</span>`;
              btn.addEventListener('click', () => {
                waiting = b.id;
                scene.querySelector('#kb-msg').textContent = `「${b.label}」に割り当てるキーを押してください...`;
                render();
              });
              rows.appendChild(btn);
            });
          };
          window.addEventListener('keydown', (e) => {
            if (!waiting || GCA.activeModuleId !== 'ui') return;
            e.preventDefault();
            const target = binds.find((b) => b.id === waiting);
            if (target) target.code = e.code;
            const dup = binds.filter((x) => x.code === e.code).length > 1;
            scene.querySelector('#kb-msg').textContent = dup
              ? `⚠ ${e.code} は他アクションと重複しています（別キーを選んでください）`
              : `「${target.label}」を ${e.code} に変更しました。`;
            waiting = null;
            render();
          });
          render();
        }
      );

      GCA.registerSearchItems('ui', UI_CATALOG.map((u) => ({
        title: u.title,
        devName: u.devName,
        keywords: u.cat + ' UI HUD メニュー ゲームUI',
        onSelect: () => {
          currentCat = 'すべて';
          catHost.querySelector('[data-uc="すべて"]').click();
          const el = document.getElementById('card-' + u.id);
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      })));
    }
  });
})();
