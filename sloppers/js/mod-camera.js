/* ==========================================================================
   Module 9: Camera Projection, Aspect Ratio, Safe Area & Multi-Input Tester
   STRICT EXCLUSION: ZERO Vibration (navigator.vibrate), ZERO Screen Shake!
   ========================================================================== */
(function () {
  'use strict';

  const ASPECTS = [
    { id: '16:9',   name: '16:9 ワイド標準（PC/Switch/横スマホ）', w: 320, h: 180, scale: 1.5, notch: false, note: '整数倍: 320×180 ×4 = 1280×720, ×6 = 1920×1080' },
    { id: '9:16',   name: '9:16 スマホ縦持ち（片手操作）',          w: 180, h: 320, scale: 1.05, notch: true,  note: '下部45%に主要ボタンを集約（親指リーチ快適圏）' },
    { id: '19.5:9', name: '19.5:9 現代スマホ横持ち（ノッチ安全領域）', w: 390, h: 180, scale: 1.35, notch: true,  note: '左右端 env(safe-area-inset-left/right) 内側にHUDを収める' },
    { id: '4:3',    name: '4:3 レトロTV / アーケード',               w: 240, h: 180, scale: 1.5, notch: false, note: '整数倍: 320×240 ×2 = 640×480' },
    { id: '10:9',   name: '10:9 レトロ携帯機標準 (160×144)',        w: 160, h: 144, scale: 1.85, notch: false, note: '古典携帯機解像度 160×144（整数拡大で滲みゼロ・商標名不使用）' },
    { id: '1:1',    name: '1:1 スクエア / 128×128 ファンタジー機',  w: 192, h: 192, scale: 1.45, notch: false, note: '正方形 128×128（縦横どちらのスマホでも安定・商標名不使用）' }
  ];

  const GP_NAMES = [
    '0:A/×(下)', '1:B/○(右)', '2:X/□(左)', '3:Y/△(上)',
    '4:L1/LB', '5:R1/RB', '6:L2/LT', '7:R2/RT',
    '8:Back/Share', '9:Start/Opt', '10:L3押込', '11:R3押込',
    '12:十字上', '13:十字下', '14:十字左', '15:十字右', '16:Home'
  ];

  GCA.registerModule({
    id: 'camera',
    num: '09',
    group: 'extra',
    label: 'カメラ・比率・入力',
    shortLabel: 'カメラ・入力',
    desc: '比率＆親指安全領域・カメラ追従5種・マルチ入力(振動抜き)',

    mount(panel) {
      let tab = 'aspect'; // aspect | follow | input

      panel.innerHTML = GCA.headerHTML(
        'MODULE 09 / VIEWPORT SAFE-AREA, CAMERA FOLLOW & MULTI-INPUT TESTER',
        'カメラ投影・画面比率＆スマホ操作安全領域ラボ（振動・揺れ抜き）',
        'ゲーム画面比率とノッチ安全領域・Steven Hoober親指リーチゾーンの可視化、フレームレート非依存カメラ追従5種の実操作体験、キーボード/マルチタッチ/W3C Gamepad標準17ボタン入力テスターを統合しています。',
        ['画面比率6種＆親指ゾーン', 'カメラ追従5種(揺れなし)', 'W3C Gamepad 17ボタン', 'バイブレーション除外']
      );

      panel.appendChild(GCA.makeSafetyBanner(
        'free',
        '画面比率・安全領域・カメラ追従5種・マルチ入力はすべて自由利用＆改造OK',
        '公知のカメラ補間・安全枠CSS・W3C標準Gamepad APIのみを使用しています。※スマホ操作を実装する際は「固定枠パッド」を維持し、任意位置タッチ起点の可変スティックへ改造しない点だけご注意ください。',
        [
          { label: '固定パッド仕様 → 04 UI', cls: '', onClick: () => GCA.jumpTo('ui', 'ui-vpad') },
          { label: '詳細 → 11 知財監査', cls: 'btn-info', onClick: () => GCA.jumpTo('ip', 'audit') }
        ]
      ));

      const tabs = GCA.el('div', { className: 'subtabs' });
      [
        ['aspect', '① 画面比率・安全領域・親指ゾーン'],
        ['follow', '② カメラ投影＆追従5種（操作体験）'],
        ['input', '③ 入力テスター（キーボード・タッチ・Gamepad）']
      ].forEach(([id, lbl]) => {
        const b = GCA.el('button', { type: 'button', className: 'subtab' + (id === tab ? ' active' : ''), text: lbl });
        b.dataset.ctab = id;
        b.addEventListener('click', () => {
          tab = id;
          tabs.querySelectorAll('.subtab').forEach((x) => x.classList.toggle('active', x.dataset.ctab === id));
          paneAspect.hidden = tab !== 'aspect';
          paneFollow.hidden = tab !== 'follow';
          paneInput.hidden = tab !== 'input';
        });
        tabs.appendChild(b);
      });
      panel.appendChild(tabs);

      const paneAspect = GCA.el('div');
      const paneFollow = GCA.el('div', { hidden: true });
      const paneInput = GCA.el('div', { hidden: true });
      panel.append(paneAspect, paneFollow, paneInput);

      /* ====================================================================
         TAB 1: Aspect Ratio, Safe Area & Thumb Reach Zone
         ==================================================================== */
      let curAsp = ASPECTS[0], showThumb = true, showSafe = true;
      paneAspect.innerHTML = `
        <section class="section-block">
          <div class="control-bar">
            <div class="ctrl-group">
              <label class="ctrl-label">画面比率プリセット:</label>
              <select id="asp-sel" class="ctrl-select">
                ${ASPECTS.map((a) => `<option value="${a.id}">${GCA.esc(a.name)}</option>`).join('')}
              </select>
            </div>
            <label class="ctrl-label"><input type="checkbox" id="asp-safe" checked> ノッチ/ホームバー安全領域表示</label>
            <label class="ctrl-label"><input type="checkbox" id="asp-thumb" checked> 親指リーチゾーン表示（緑=快適 / 黄=伸縮 / 赤=困難）</label>
            <button type="button" class="btn btn-sm btn-info" id="asp-copy-css">safe-area CSSコピー</button>
          </div>
          <div class="aspect-frame-outer">
            <div id="asp-device" class="aspect-device">
              <canvas id="asp-cv" style="width:100%;height:100%;display:block"></canvas>
            </div>
          </div>
          <p id="asp-note" class="muted-sm" style="margin-top:10px"></p>
        </section>
      `;

      function drawAspectPreview() {
        const dev = paneAspect.querySelector('#asp-device');
        const cv = paneAspect.querySelector('#asp-cv');
        const dw = Math.round(curAsp.w * curAsp.scale);
        const dh = Math.round(curAsp.h * curAsp.scale);
        dev.style.width = dw + 'px';
        dev.style.height = dh + 'px';
        cv.width = dw; cv.height = dh;
        const ctx = cv.getContext('2d');

        // Game background
        ctx.fillStyle = '#2B4257'; ctx.fillRect(0, 0, dw, dh);
        ctx.fillStyle = '#4B7447'; ctx.fillRect(0, dh * 0.68, dw, dh * 0.32);

        // Safe-area inset box
        const padX = curAsp.notch && dw > dh ? 34 : 12;
        const padT = curAsp.notch && dh > dw ? 28 : 12;
        const padB = curAsp.notch ? 20 : 12;
        if (showSafe) {
          ctx.strokeStyle = '#F2C14E';
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 4]);
          ctx.strokeRect(padX, padT, dw - padX * 2, dh - padT - padB);
          ctx.setLineDash([]);
          if (curAsp.notch) {
            ctx.fillStyle = '#0E1014';
            if (dh > dw) ctx.fillRect(dw / 2 - 36, 0, 72, 16);
            else ctx.fillRect(0, dh / 2 - 36, 16, 72);
            ctx.fillRect(dw / 2 - 34, dh - 8, 68, 4);
          }
        }

        // Thumb Reach Zones (Steven Hoober Ergonomics)
        if (showThumb) {
          if (dh > dw) {
            // Portrait one-handed right thumb zones
            ctx.fillStyle = 'rgba(201, 56, 43, 0.28)'; ctx.fillRect(0, 0, dw, dh * 0.34);
            ctx.fillStyle = 'rgba(232, 166, 60, 0.26)'; ctx.fillRect(0, dh * 0.34, dw, dh * 0.28);
            ctx.fillStyle = 'rgba(56, 183, 100, 0.30)';
            ctx.beginPath(); ctx.arc(dw * 0.72, dh * 0.84, dw * 0.62, Math.PI, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#FFF'; ctx.font = 'bold 11px sans-serif';
            ctx.fillText('困難ゾーン（情報表示のみ）', 14, 46);
            ctx.fillText('快適親指ゾーン（操作ボタン）', 14, dh - 30);
          } else {
            // Landscape two-thumb comfort circles at bottom-left & bottom-right
            ctx.fillStyle = 'rgba(201, 56, 43, 0.22)'; ctx.fillRect(0, 0, dw, dh * 0.26);
            ctx.fillStyle = 'rgba(56, 183, 100, 0.30)';
            ctx.beginPath(); ctx.arc(padX + 54, dh - 44, 62, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(dw - padX - 54, dh - 44, 62, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#FFF'; ctx.font = 'bold 11px sans-serif';
            ctx.fillText('左手親指(移動)', padX + 12, dh - 40);
            ctx.fillText('右手親指(行動)', dw - padX - 92, dh - 40);
          }
        }

        ctx.fillStyle = '#FFF1E8';
        ctx.font = 'bold 12px monospace';
        ctx.fillText(`${curAsp.id} (${curAsp.w}x${curAsp.h})`, padX + 6, padT + 18);
        paneAspect.querySelector('#asp-note').textContent = `仕様メモ: ${curAsp.note} / CSS変数: env(safe-area-inset-top, right, bottom, left)`;
      }

      paneAspect.querySelector('#asp-sel').addEventListener('change', (e) => {
        curAsp = ASPECTS.find((a) => a.id === e.target.value) || ASPECTS[0];
        drawAspectPreview();
      });
      paneAspect.querySelector('#asp-safe').addEventListener('change', (e) => { showSafe = e.target.checked; drawAspectPreview(); });
      paneAspect.querySelector('#asp-thumb').addEventListener('change', (e) => { showThumb = e.target.checked; drawAspectPreview(); });
      paneAspect.querySelector('#asp-copy-css').addEventListener('click', () => GCA.copyText(
        `.hud-safe {\n  padding-top: max(12px, env(safe-area-inset-top));\n  padding-right: max(12px, env(safe-area-inset-right));\n  padding-bottom: max(12px, env(safe-area-inset-bottom));\n  padding-left: max(12px, env(safe-area-inset-left));\n}`,
        'safe-area-inset CSS'
      ));
      drawAspectPreview();

      /* ====================================================================
         TAB 2: Camera Follow (5 Modes) & Projection (NO screen shake!)
         ==================================================================== */
      const camSt = {
        mode: 'deadzone', // locked | lerp | deadzone | lookahead | room
        proj: 'topdown',  // topdown | parallax
        px: 300, py: 220, vx: 0, vy: 0, faceX: 1, faceY: 0,
        cx: 300, cy: 220
      };
      const keysHeld = new Set();
      paneFollow.innerHTML = `
        <section class="section-block">
          <div class="control-bar">
            <div class="ctrl-group">
              <label class="ctrl-label">カメラ追従方式（画面揺れなし）:</label>
              <select id="cam-mode" class="ctrl-select">
                <option value="locked">完全固定ロック（Rigid Lock）</option>
                <option value="lerp">滑らか補間 Lerp (1 - exp(-k*dt))</option>
                <option value="deadzone" selected>デッドゾーン枠内自由移動</option>
                <option value="lookahead">進行方向ルックアヘッド（先読み）</option>
                <option value="room">部屋単位スクリーン切替（ゼルダ式）</option>
              </select>
            </div>
            <div class="ctrl-group">
              <label class="ctrl-label">背景投影:</label>
              <select id="cam-proj" class="ctrl-select">
                <option value="topdown">2D見下ろしグリッド（ルーム枠付き）</option>
                <option value="parallax">サイドビュー3層パララックス</option>
              </select>
            </div>
            <button type="button" class="btn btn-sm btn-info" id="cam-copy-code">追従JSコピー</button>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:14px;align-items:center">
            <canvas id="cam-cv" width="540" height="300" style="width:100%;max-width:560px;height:auto;border:1.5px solid var(--border-strong);background:#1A222B"></canvas>
            <div style="display:flex;flex-direction:column;gap:8px;align-items:center">
              <div style="font-size:12px;font-weight:800">WASD / 矢印キー またはパッド移動</div>
              <div class="dpad-grid" id="cam-dpad">
                <div></div><button type="button" class="dpad-btn" data-cd="up">↑</button><div></div>
                <button type="button" class="dpad-btn" data-cd="left">←</button><div style="border:1px solid var(--border-light)"></div><button type="button" class="dpad-btn" data-cd="right">→</button>
                <div></div><button type="button" class="dpad-btn" data-cd="down">↓</button><div></div>
              </div>
            </div>
          </div>
        </section>
      `;

      paneFollow.querySelector('#cam-mode').addEventListener('change', (e) => camSt.mode = e.target.value);
      paneFollow.querySelector('#cam-proj').addEventListener('change', (e) => camSt.proj = e.target.value);
      paneFollow.querySelector('#cam-copy-code').addEventListener('click', () => GCA.copyText(
        `// フレームレート非依存カメラLerp (画面揺れなし)\nconst alpha = 1 - Math.exp(-8 * dt);\ncam.x += (targetX - cam.x) * alpha;\ncam.y += (targetY - cam.y) * alpha;`,
        'Frame-Rate Independent Camera Lerp'
      ));

      const padDir = new Set();
      paneFollow.querySelectorAll('[data-cd]').forEach((b) => {
        const d = b.dataset.cd;
        b.addEventListener('pointerdown', (e) => { e.preventDefault(); padDir.add(d); b.classList.add('pressed'); });
        const rel = () => { padDir.delete(d); b.classList.remove('pressed'); };
        b.addEventListener('pointerup', rel); b.addEventListener('pointerleave', rel); b.addEventListener('pointercancel', rel);
      });

      /* ====================================================================
         TAB 3: Multi-Input Tester (Keyboard + Multi-Touch + W3C Gamepad — NO Vibration)
         ==================================================================== */
      paneInput.innerHTML = `
        <div class="card-grid">
          <section class="spec-card">
            <div class="spec-card-head"><div><h3 class="spec-card-title">キーボードリアルタイム可視化</h3><span class="dev-id">input: keyboard-event-code</span></div></div>
            <div class="spec-card-body">
              <div id="in-keys" style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px"></div>
              <div id="in-key-log" class="mono" style="font-size:12px;color:var(--ink-secondary)">任意のキーを押すと event.code を表示</div>
            </div>
          </section>

          <section class="spec-card">
            <div class="spec-card-head"><div><h3 class="spec-card-title">マルチタッチ＆スワイプ方向検出</h3><span class="dev-id">input: pointer-events-multitouch</span></div></div>
            <div class="spec-card-body">
              <canvas id="in-touch-cv" width="320" height="170" style="width:100%;height:auto;border:1.5px solid var(--border-strong);background:#1D232B;touch-action:none"></canvas>
              <div id="in-touch-log" class="mono" style="font-size:11.5px;margin-top:6px">キャンバス上をタッチ/ドラッグして座標・スワイプ方向を計測</div>
            </div>
          </section>

          <section class="spec-card" style="grid-column:1 / -1">
            <div class="spec-card-head"><div><h3 class="spec-card-title">W3C Gamepad API 標準17ボタン＆4軸モニター（バイブレーションなし）</h3><span class="dev-id">input: navigator.getGamepads() standard</span></div></div>
            <div class="spec-card-body">
              <div id="gp-status" class="pill" style="margin-bottom:10px">コントローラー未接続（USB/Bluetoothパッドを接続して任意ボタンを押すと自動検出）</div>
              <div id="gp-axes" class="mono" style="font-size:12px;margin-bottom:8px">L-Stick: (0.00, 0.00) | R-Stick: (0.00, 0.00)</div>
              <div id="gp-btns" style="display:flex;flex-wrap:wrap;gap:5px"></div>
            </div>
          </section>
        </div>
      `;

      const watchKeys = ['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight','Space','KeyZ','KeyX','ShiftLeft'];
      const keyHost = paneInput.querySelector('#in-keys');
      watchKeys.forEach((k) => {
        keyHost.appendChild(GCA.el('span', { className: 'stat-chip', 'data-kchip': k, text: k.replace('Key','').replace('Arrow','↑↓←→'[ ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].indexOf(k) ] || '') }));
      });
      // Fix readable arrow labels
      const labelMap = { ArrowUp: '↑ Up', ArrowDown: '↓ Down', ArrowLeft: '← Left', ArrowRight: '→ Right', ShiftLeft: 'Shift' };
      keyHost.querySelectorAll('[data-kchip]').forEach((el) => {
        const k = el.dataset.kchip;
        el.textContent = labelMap[k] || k.replace('Key', '');
      });

      window.addEventListener('keydown', (e) => {
        if (GCA.activeModuleId === 'camera' && tab === 'follow' && !/INPUT|SELECT|TEXTAREA/.test((document.activeElement && document.activeElement.tagName) || '')) {
          if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
        }
        keysHeld.add(e.code);
        const chip = keyHost.querySelector(`[data-kchip="${e.code}"]`);
        if (chip) { chip.style.background = 'var(--accent-primary)'; chip.style.color = '#FFF'; }
        const log = paneInput.querySelector('#in-key-log');
        if (log) log.textContent = `押下中: event.code="${e.code}" / key="${e.key}"`;
      });
      window.addEventListener('keyup', (e) => {
        keysHeld.delete(e.code);
        const chip = keyHost.querySelector(`[data-kchip="${e.code}"]`);
        if (chip) { chip.style.background = ''; chip.style.color = ''; }
      });

      /* Multi-touch / Swipe pad */
      const tcv = paneInput.querySelector('#in-touch-cv'), tctx = tcv.getContext('2d');
      const pointers = new Map();
      let swipeStart = null;
      const drawTouch = () => {
        tctx.fillStyle = '#1D232B'; tctx.fillRect(0, 0, tcv.width, tcv.height);
        pointers.forEach((pt, id) => {
          tctx.strokeStyle = '#F2C14E'; tctx.lineWidth = 2;
          tctx.beginPath(); tctx.arc(pt.x, pt.y, 18, 0, Math.PI * 2); tctx.stroke();
          tctx.fillStyle = '#FFF'; tctx.font = 'bold 11px monospace';
          tctx.fillText('#' + id, pt.x - 8, pt.y + 4);
        });
      };
      drawTouch();
      const mapPt = (e) => {
        const rc = tcv.getBoundingClientRect();
        return { x: (e.clientX - rc.left) * (tcv.width / rc.width), y: (e.clientY - rc.top) * (tcv.height / rc.height) };
      };
      tcv.addEventListener('pointerdown', (e) => {
        const pt = mapPt(e);
        pointers.set(e.pointerId, pt);
        swipeStart = pt;
        tcv.setPointerCapture(e.pointerId);
        drawTouch();
      });
      tcv.addEventListener('pointermove', (e) => {
        if (!pointers.has(e.pointerId)) return;
        const pt = mapPt(e);
        pointers.set(e.pointerId, pt);
        paneInput.querySelector('#in-touch-log').textContent = `同時タッチ数: ${pointers.size} / 座標: (${Math.round(pt.x)}, ${Math.round(pt.y)})`;
        drawTouch();
      });
      const endPtr = (e) => {
        if (!pointers.has(e.pointerId)) return;
        const pt = pointers.get(e.pointerId);
        if (swipeStart) {
          const dx = pt.x - swipeStart.x, dy = pt.y - swipeStart.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 22) {
            const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? '右スワイプ' : '左スワイプ') : (dy > 0 ? '下スワイプ' : '上スワイプ');
            paneInput.querySelector('#in-touch-log').textContent = `検出: ${dir} (距離 ${Math.round(dist)}px)`;
          }
        }
        pointers.delete(e.pointerId);
        drawTouch();
      };
      tcv.addEventListener('pointerup', endPtr);
      tcv.addEventListener('pointercancel', endPtr);

      /* Gamepad standard 17 buttons */
      const gpHost = paneInput.querySelector('#gp-btns');
      GP_NAMES.forEach((n, idx) => {
        gpHost.appendChild(GCA.el('span', { className: 'stat-chip', 'data-gpb': idx, text: n }));
      });

      /* Main rAF loop for Camera Follow & Gamepad polling */
      const camCv = paneFollow.querySelector('#cam-cv'), cctx = camCv.getContext('2d');
      GCA.registerLoop('camera', 'main', (dt) => {
        if (tab === 'follow') {
          let ix = 0, iy = 0;
          if (keysHeld.has('KeyA') || keysHeld.has('ArrowLeft') || padDir.has('left')) ix -= 1;
          if (keysHeld.has('KeyD') || keysHeld.has('ArrowRight') || padDir.has('right')) ix += 1;
          if (keysHeld.has('KeyW') || keysHeld.has('ArrowUp') || padDir.has('up')) iy -= 1;
          if (keysHeld.has('KeyS') || keysHeld.has('ArrowDown') || padDir.has('down')) iy += 1;
          if (ix || iy) {
            const len = Math.hypot(ix, iy);
            ix /= len; iy /= len;
            camSt.faceX = ix; camSt.faceY = iy;
          }
          camSt.px = Math.max(40, Math.min(1040, camSt.px + ix * 190 * dt));
          camSt.py = Math.max(40, Math.min(560, camSt.py + iy * 190 * dt));

          // Camera target calculation (ZERO screen shake)
          const alpha = 1 - Math.exp(-7 * dt);
          if (camSt.mode === 'locked') {
            camSt.cx = camSt.px; camSt.cy = camSt.py;
          } else if (camSt.mode === 'lerp') {
            camSt.cx += (camSt.px - camSt.cx) * alpha;
            camSt.cy += (camSt.py - camSt.cy) * alpha;
          } else if (camSt.mode === 'deadzone') {
            const dzX = 64, dzY = 44;
            if (camSt.px - camSt.cx > dzX) camSt.cx = camSt.px - dzX;
            if (camSt.px - camSt.cx < -dzX) camSt.cx = camSt.px + dzX;
            if (camSt.py - camSt.cy > dzY) camSt.cy = camSt.py - dzY;
            if (camSt.py - camSt.cy < -dzY) camSt.cy = camSt.py + dzY;
          } else if (camSt.mode === 'lookahead') {
            const tx = camSt.px + camSt.faceX * 92;
            const ty = camSt.py + camSt.faceY * 56;
            camSt.cx += (tx - camSt.cx) * (1 - Math.exp(-4.5 * dt));
            camSt.cy += (ty - camSt.cy) * (1 - Math.exp(-4.5 * dt));
          } else if (camSt.mode === 'room') {
            const rw = 360, rh = 240;
            const rx = Math.floor(camSt.px / rw) * rw + rw / 2;
            const ry = Math.floor(camSt.py / rh) * rh + rh / 2;
            camSt.cx += (rx - camSt.cx) * (1 - Math.exp(-9 * dt));
            camSt.cy += (ry - camSt.cy) * (1 - Math.exp(-9 * dt));
          }

          const W = camCv.width, H = camCv.height;
          cctx.fillStyle = '#1B252E'; cctx.fillRect(0, 0, W, H);
          const ox = W / 2 - camSt.cx, oy = H / 2 - camSt.cy;

          if (camSt.proj === 'parallax') {
            // 3 parallax layers
            cctx.fillStyle = '#2B4257'; cctx.fillRect(0, 0, W, H);
            cctx.fillStyle = '#38556B';
            for (let i = -2; i < 8; i++) {
              const mx = i * 160 - (camSt.cx * 0.25) % 160;
              cctx.beginPath(); cctx.moveTo(mx, 220); cctx.lineTo(mx + 80, 90); cctx.lineTo(mx + 160, 220); cctx.fill();
            }
            cctx.fillStyle = '#4B6E52';
            for (let i = -2; i < 10; i++) {
              const hx = i * 120 - (camSt.cx * 0.55) % 120;
              cctx.fillRect(hx, 185, 86, 65);
            }
            cctx.fillStyle = '#7A6348'; cctx.fillRect(0, 235, W, 65);
          } else {
            // World grid + room boundaries
            cctx.strokeStyle = '#2C3947';
            for (let gx = 0; gx <= 1080; gx += 45) { cctx.beginPath(); cctx.moveTo(gx + ox, oy); cctx.lineTo(gx + ox, 600 + oy); cctx.stroke(); }
            for (let gy = 0; gy <= 600; gy += 45) { cctx.beginPath(); cctx.moveTo(ox, gy + oy); cctx.lineTo(1080 + ox, gy + oy); cctx.stroke(); }
            // Room borders
            cctx.strokeStyle = '#E6A732'; cctx.lineWidth = 2;
            for (let rx = 0; rx < 1080; rx += 360) {
              for (let ry = 0; ry < 600; ry += 240) {
                cctx.strokeRect(rx + ox, ry + oy, 360, 240);
              }
            }
            cctx.lineWidth = 1;
          }

          // Deadzone guide overlay
          if (camSt.mode === 'deadzone') {
            cctx.strokeStyle = 'rgba(242, 193, 78, 0.8)';
            cctx.setLineDash([4, 4]);
            cctx.strokeRect(W / 2 - 64, H / 2 - 44, 128, 88);
            cctx.setLineDash([]);
          }

          // Player marker
          const sx = camSt.px + ox, sy = camSt.proj === 'parallax' ? 218 : camSt.py + oy;
          cctx.fillStyle = '#E04D36';
          cctx.fillRect(sx - 12, sy - 12, 24, 24);
          cctx.strokeStyle = '#FFF1E8'; cctx.lineWidth = 2;
          cctx.strokeRect(sx - 12, sy - 12, 24, 24);

          cctx.fillStyle = 'rgba(0,0,0,0.6)'; cctx.fillRect(8, 8, 280, 24);
          cctx.fillStyle = '#FFF1E8'; cctx.font = 'bold 11.5px monospace';
          cctx.fillText(`MODE: ${camSt.mode.toUpperCase()} | P(${Math.round(camSt.px)},${Math.round(camSt.py)})`, 14, 24);
        }

        if (tab === 'input' && navigator.getGamepads) {
          const pads = navigator.getGamepads();
          let activePad = null;
          for (let i = 0; i < pads.length; i++) { if (pads[i]) { activePad = pads[i]; break; } }
          const stEl = paneInput.querySelector('#gp-status');
          if (activePad) {
            stEl.className = 'pill pill-ok';
            stEl.textContent = `接続中: ${activePad.id} (mapping: ${activePad.mapping})`;
            const ax = activePad.axes.map((v) => (v || 0).toFixed(2));
            paneInput.querySelector('#gp-axes').textContent = `L-Stick: (${ax[0]||'0.00'}, ${ax[1]||'0.00'}) | R-Stick: (${ax[2]||'0.00'}, ${ax[3]||'0.00'})`;
            activePad.buttons.forEach((b, idx) => {
              const chip = gpHost.querySelector(`[data-gpb="${idx}"]`);
              if (chip) {
                chip.style.background = b.pressed ? 'var(--accent-primary)' : '';
                chip.style.color = b.pressed ? '#FFF' : '';
              }
            });
          }
        }
      });

      GCA.registerSearchItems('camera', [
        { title: '画面比率6種＆スマホ親指安全領域', devName: 'viewport: safe-area-thumb-zone', keywords: '比率 16:9 9:16 スマホ ノッチ 安全領域 親指', onSelect: () => tabs.querySelector('[data-ctab="aspect"]').click() },
        { title: 'カメラ追従5種（Lerp・デッドゾーン・先読み・部屋切替）', devName: 'camera: deadzone-lookahead-lerp', keywords: 'カメラ 追従 パララックス デッドゾーン ゼルダ', onSelect: () => tabs.querySelector('[data-ctab="follow"]').click() },
        { title: 'W3C Gamepad API＆マルチタッチ入力テスター', devName: 'input: gamepad-standard-17btn', keywords: 'Gamepad コントローラー キーボード タッチ スワイプ', onSelect: () => tabs.querySelector('[data-ctab="input"]').click() }
      ]);
    }
  });
})();
