/* ==========================================================================
   Module 7: Easing 30 + Damped Spring + Game Feel (Juice) Lab
   STRICT EXCLUSION: ZERO Screen Shake (画面揺れ完全除外)!
   ========================================================================== */
(function () {
  'use strict';

  const EASINGS = {
    linear:         { fn: (x) => x, src: 'x => x', css: 'linear' },
    easeInSine:     { fn: (x) => 1 - Math.cos((x * Math.PI) / 2), src: 'x => 1 - Math.cos((x * Math.PI) / 2)', css: 'cubic-bezier(0.12, 0, 0.39, 0)' },
    easeOutSine:    { fn: (x) => Math.sin((x * Math.PI) / 2), src: 'x => Math.sin((x * Math.PI) / 2)', css: 'cubic-bezier(0.61, 1, 0.88, 1)' },
    easeInOutSine:  { fn: (x) => -(Math.cos(Math.PI * x) - 1) / 2, src: 'x => -(Math.cos(Math.PI * x) - 1) / 2', css: 'cubic-bezier(0.37, 0, 0.63, 1)' },
    easeInQuad:     { fn: (x) => x * x, src: 'x => x * x', css: 'cubic-bezier(0.11, 0, 0.5, 0)' },
    easeOutQuad:    { fn: (x) => 1 - (1 - x) * (1 - x), src: 'x => 1 - (1 - x) * (1 - x)', css: 'cubic-bezier(0.5, 1, 0.89, 1)' },
    easeInOutQuad:  { fn: (x) => x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2, src: 'x => x < 0.5 ? 2*x*x : 1 - Math.pow(-2*x+2, 2)/2', css: 'cubic-bezier(0.45, 0, 0.55, 1)' },
    easeInCubic:    { fn: (x) => x * x * x, src: 'x => x * x * x', css: 'cubic-bezier(0.32, 0, 0.67, 0)' },
    easeOutCubic:   { fn: (x) => 1 - Math.pow(1 - x, 3), src: 'x => 1 - Math.pow(1 - x, 3)', css: 'cubic-bezier(0.33, 1, 0.68, 1)' },
    easeInOutCubic: { fn: (x) => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2, src: 'x => x < 0.5 ? 4*x*x*x : 1 - Math.pow(-2*x+2, 3)/2', css: 'cubic-bezier(0.65, 0, 0.35, 1)' },
    easeInQuart:    { fn: (x) => x * x * x * x, src: 'x => x ** 4', css: 'cubic-bezier(0.5, 0, 0.75, 0)' },
    easeOutQuart:   { fn: (x) => 1 - Math.pow(1 - x, 4), src: 'x => 1 - Math.pow(1 - x, 4)', css: 'cubic-bezier(0.25, 1, 0.5, 1)' },
    easeInOutQuart: { fn: (x) => x < 0.5 ? 8 * Math.pow(x, 4) : 1 - Math.pow(-2 * x + 2, 4) / 2, src: 'x => x < 0.5 ? 8*x**4 : 1 - Math.pow(-2*x+2, 4)/2', css: 'cubic-bezier(0.76, 0, 0.24, 1)' },
    easeInQuint:    { fn: (x) => Math.pow(x, 5), src: 'x => x ** 5', css: 'cubic-bezier(0.64, 0, 0.78, 0)' },
    easeOutQuint:   { fn: (x) => 1 - Math.pow(1 - x, 5), src: 'x => 1 - Math.pow(1 - x, 5)', css: 'cubic-bezier(0.22, 1, 0.36, 1)' },
    easeInOutQuint: { fn: (x) => x < 0.5 ? 16 * Math.pow(x, 5) : 1 - Math.pow(-2 * x + 2, 5) / 2, src: 'x => x < 0.5 ? 16*x**5 : 1 - Math.pow(-2*x+2, 5)/2', css: 'cubic-bezier(0.83, 0, 0.17, 1)' },
    easeInExpo:     { fn: (x) => x === 0 ? 0 : Math.pow(2, 10 * x - 10), src: 'x => x === 0 ? 0 : Math.pow(2, 10*x - 10)', css: 'cubic-bezier(0.7, 0, 0.84, 0)' },
    easeOutExpo:    { fn: (x) => x === 1 ? 1 : 1 - Math.pow(2, -10 * x), src: 'x => x === 1 ? 1 : 1 - Math.pow(2, -10*x)', css: 'cubic-bezier(0.16, 1, 0.3, 1)' },
    easeInOutExpo:  { fn: (x) => x === 0 ? 0 : x === 1 ? 1 : x < 0.5 ? Math.pow(2, 20 * x - 10) / 2 : (2 - Math.pow(2, -20 * x + 10)) / 2, src: 'x => x===0?0:x===1?1:x<0.5?2**(20*x-10)/2:(2-2**(-20*x+10))/2', css: 'cubic-bezier(0.87, 0, 0.13, 1)' },
    easeInCirc:     { fn: (x) => 1 - Math.sqrt(1 - x * x), src: 'x => 1 - Math.sqrt(1 - x*x)', css: 'cubic-bezier(0.55, 0, 1, 0.45)' },
    easeOutCirc:    { fn: (x) => Math.sqrt(1 - Math.pow(x - 1, 2)), src: 'x => Math.sqrt(1 - (x-1)**2)', css: 'cubic-bezier(0, 0.55, 0.45, 1)' },
    easeInOutCirc:  { fn: (x) => x < 0.5 ? (1 - Math.sqrt(1 - Math.pow(2 * x, 2))) / 2 : (Math.sqrt(1 - Math.pow(-2 * x + 2, 2)) + 1) / 2, src: 'x => x<0.5?(1-Math.sqrt(1-(2*x)**2))/2:(Math.sqrt(1-(-2*x+2)**2)+1)/2', css: 'cubic-bezier(0.85, 0, 0.15, 1)' },
    easeInBack:     { fn: (x) => { const c1 = 1.70158, c3 = c1 + 1; return c3 * x * x * x - c1 * x * x; }, src: 'x => 2.70158*x**3 - 1.70158*x**2', css: 'cubic-bezier(0.36, 0, 0.66, -0.56)' },
    easeOutBack:    { fn: (x) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); }, src: 'x => 1 + 2.70158*(x-1)**3 + 1.70158*(x-1)**2', css: 'cubic-bezier(0.34, 1.56, 0.64, 1)' },
    easeInOutBack:  { fn: (x) => { const c1 = 1.70158, c2 = c1 * 1.525; return x < 0.5 ? (Math.pow(2*x,2)*((c2+1)*2*x-c2))/2 : (Math.pow(2*x-2,2)*((c2+1)*(x*2-2)+c2)+2)/2; }, src: 'x => { const c2=2.5949; return x<0.5?((2*x)**2*((c2+1)*2*x-c2))/2:((2*x-2)**2*((c2+1)*(2*x-2)+c2)+2)/2; }', css: 'cubic-bezier(0.68, -0.6, 0.32, 1.6)' },
    easeInElastic:  { fn: (x) => { const c4 = (2*Math.PI)/3; return x===0?0:x===1?1:-Math.pow(2,10*x-10)*Math.sin((x*10-10.75)*c4); }, src: 'x => x===0?0:x===1?1:-Math.pow(2,10*x-10)*Math.sin((x*10-10.75)*(2*Math.PI/3))', css: 'JS専用（CSS非対応）' },
    easeOutElastic: { fn: (x) => { const c4 = (2*Math.PI)/3; return x===0?0:x===1?1:Math.pow(2,-10*x)*Math.sin((x*10-0.75)*c4)+1; }, src: 'x => x===0?0:x===1?1:Math.pow(2,-10*x)*Math.sin((x*10-0.75)*(2*Math.PI/3))+1', css: 'JS専用（CSS非対応）' },
    easeInOutElastic:{ fn: (x) => { const c5 = (2*Math.PI)/4.5; return x===0?0:x===1?1:x<0.5?-(Math.pow(2,20*x-10)*Math.sin((20*x-11.125)*c5))/2:(Math.pow(2,-20*x+10)*Math.sin((20*x-11.125)*c5))/2+1; }, src: 'easeInOutElastic (easings.net)', css: 'JS専用（CSS非対応）' },
    easeOutBounce:  { fn: (x) => { const n1=7.5625, d1=2.75; if(x<1/d1) return n1*x*x; if(x<2/d1) return n1*(x-=1.5/d1)*x+0.75; if(x<2.5/d1) return n1*(x-=2.25/d1)*x+0.9375; return n1*(x-=2.625/d1)*x+0.984375; }, src: 'easeOutBounce (n1=7.5625, d1=2.75)', css: 'JS専用（CSS非対応）' },
    easeInBounce:   { fn: (x) => 1 - EASINGS.easeOutBounce.fn(1 - x), src: 'x => 1 - easeOutBounce(1 - x)', css: 'JS専用（CSS非対応）' },
    easeInOutBounce:{ fn: (x) => x < 0.5 ? (1 - EASINGS.easeOutBounce.fn(1 - 2 * x)) / 2 : (EASINGS.easeOutBounce.fn(2 * x - 1) + 1) / 2, src: 'easeInOutBounce', css: 'JS専用（CSS非対応）' }
  };

  function makeCurveSVG(fn) {
    let pts = '';
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      const v = fn(t);
      const x = 10 + t * 100;
      const y = 62 - v * 46;
      pts += `${x.toFixed(1)},${y.toFixed(1)} `;
    }
    return `<svg viewBox="0 0 120 74" style="width:100%;height:68px;display:block;background:var(--bg-page);border:1px solid var(--border-light)">
      <line x1="10" y1="62" x2="110" y2="62" stroke="#CFC7B8" stroke-dasharray="2 2"/>
      <line x1="10" y1="16" x2="110" y2="16" stroke="#CFC7B8" stroke-dasharray="2 2"/>
      <polyline points="${pts}" fill="none" stroke="#BF3624" stroke-width="2.2"/>
    </svg>`;
  }

  GCA.registerModule({
    id: 'easing',
    num: '07',
    group: 'extra',
    label: 'イージング30種＆Juice',
    shortLabel: 'イージング',
    desc: '全30曲線＋バネ物理＋画面揺れ抜き手触り体験',

    mount(panel) {
      let tab = 'easings'; // easings | juice
      let compareList = ['linear', 'easeOutCubic', 'easeOutBack', 'easeOutElastic', 'easeOutBounce'];
      let raceTime = 0, raceDur = 1.15;
      const spring = { stiffness: 180, damping: 14, mass: 1, x: 0, v: 0, target: 1 };

      panel.innerHTML = GCA.headerHTML(
        'MODULE 07 / EASING 30 + DAMPED SPRING + NO-SHAKE GAME FEEL',
        'イージング30種＆ゲームフィール（Juice・画面揺れ抜き）ラボ',
        'easings.net 全30種＋Linear＋バネ物理の同時再生比較と、画面を一切揺らさずに攻撃ヒットの気持ちよさを作る7要素（ヒットストップ・白フラッシュ・伸縮・ノックバック・衝撃リング・数値ポップ・残像）を体験できます。',
        ['全30種+Linear', 'バネ物理 ODE', 'Juice 7要素比較', '画面揺れ完全除外']
      );

      panel.appendChild(GCA.makeSafetyBanner(
        'free',
        '全30イージング・バネ物理・Juice 7要素はそのまま利用も自由改造もOK',
        '純粋な数学補間式・物理微分方程式・一般的演出表現のみで構成されています。商用ゲームへそのまま組み込み・数値調整して問題ありません。',
        [{ label: '詳細 → 11 知財監査', cls: 'btn-info', onClick: () => GCA.jumpTo('ip', 'audit') }]
      ));

      const tabs = GCA.el('div', { className: 'subtabs' });
      const b1 = GCA.el('button', { type: 'button', className: 'subtab active', text: '① イージング30種＆バネ物理比較' });
      const b2 = GCA.el('button', { type: 'button', className: 'subtab', text: '② ゲームフィール（Juice・画面揺れ抜き）体験ステージ' });
      tabs.append(b1, b2);
      panel.appendChild(tabs);

      const paneEasing = GCA.el('div');
      const paneJuice = GCA.el('div', { hidden: true });
      panel.append(paneEasing, paneJuice);

      b1.addEventListener('click', () => { tab = 'easings'; b1.classList.add('active'); b2.classList.remove('active'); paneEasing.hidden = false; paneJuice.hidden = true; });
      b2.addEventListener('click', () => { tab = 'juice'; b2.classList.add('active'); b1.classList.remove('active'); paneJuice.hidden = false; paneEasing.hidden = true; });

      /* ====================================================================
         PART 1: Easing 30 + Spring Race
         ==================================================================== */
      const raceBox = GCA.el('section', { className: 'section-block' });
      raceBox.innerHTML = `
        <div class="section-title">
          <span>複数カーブ同時比較レーン（下の一覧クリックで最大6本まで切替）</span>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
            <label class="ctrl-label">時間 <span id="ea-dur-v" class="mono">1.15</span>s</label>
            <input id="ea-dur" class="ctrl-range" type="range" min="0.4" max="2.5" step="0.05" value="1.15" style="width:90px">
            <button type="button" class="btn btn-sm btn-primary" id="ea-replay">↺ 同時に再生</button>
          </div>
        </div>
        <canvas id="ea-race-cv" width="760" height="230" style="width:100%;max-width:780px;height:auto;display:block;border:1.5px solid var(--border-strong);background:#1A1D24;margin-bottom:12px"></canvas>
        <div class="control-bar" style="margin-bottom:0">
          <strong style="font-size:12px">減衰バネ物理（Spring）:</strong>
          <div class="ctrl-group"><label class="ctrl-label">剛性 <span id="sp-k-v" class="mono">180</span></label><input id="sp-k" class="ctrl-range" type="range" min="40" max="420" value="180" style="width:84px"></div>
          <div class="ctrl-group"><label class="ctrl-label">減衰 <span id="sp-d-v" class="mono">14</span></label><input id="sp-d" class="ctrl-range" type="range" min="3" max="45" value="14" style="width:84px"></div>
          <div class="ctrl-group"><label class="ctrl-label">質量 <span id="sp-m-v" class="mono">1.0</span></label><input id="sp-m" class="ctrl-range" type="range" min="0.4" max="3" step="0.1" value="1" style="width:76px"></div>
          <button type="button" class="btn btn-sm" id="sp-kick">バネ目標を反転</button>
        </div>
      `;
      paneEasing.appendChild(raceBox);

      const gridSec = GCA.el('section', { className: 'section-block' });
      gridSec.innerHTML = `<div class="section-title"><span>全31曲線一覧（easings.net 全30種＋Linear）</span><span class="muted-sm">クリックで比較レーンに追加/解除</span></div>`;
      const grid = GCA.el('div', { className: 'easing-grid' });
      Object.keys(EASINGS).forEach((name) => {
        const e = EASINGS[name];
        const card = GCA.el('div', { className: 'easing-card' + (compareList.includes(name) ? ' selected' : '') });
        card.dataset.ename = name;
        card.innerHTML = `
          <div style="font-family:var(--font-mono);font-size:11.5px;font-weight:800;margin-bottom:4px;word-break:break-all">${name}</div>
          ${makeCurveSVG(e.fn)}
          <div style="display:flex;gap:4px;margin-top:6px;flex-wrap:wrap">
            <button type="button" class="btn btn-sm" data-cn>名称</button>
            <button type="button" class="btn btn-sm btn-info" data-cj>JS式</button>
          </div>
        `;
        card.addEventListener('click', (ev) => {
          if (ev.target.closest('button')) return;
          const i = compareList.indexOf(name);
          if (i >= 0 && compareList.length > 1) compareList.splice(i, 1);
          else if (i < 0) {
            if (compareList.length >= 6) compareList.shift();
            compareList.push(name);
          }
          grid.querySelectorAll('.easing-card').forEach((c) => c.classList.toggle('selected', compareList.includes(c.dataset.ename)));
          raceTime = 0;
        });
        card.querySelector('[data-cn]').addEventListener('click', () => GCA.copyText(name, name));
        card.querySelector('[data-cj]').addEventListener('click', () => GCA.copyText(`const ${name} = ${e.src};`, name + ' JS'));
        card.querySelector('div:last-child').appendChild(GCA.makePinButton({
          key: 'ease:' + name, category: 'イージング', title: name, devName: 'easing: ' + name, note: e.css
        }));
        grid.appendChild(card);
      });
      gridSec.appendChild(grid);
      paneEasing.appendChild(gridSec);

      raceBox.querySelector('#ea-dur').addEventListener('input', (e) => { raceDur = Number(e.target.value); raceBox.querySelector('#ea-dur-v').textContent = raceDur.toFixed(2); });
      raceBox.querySelector('#ea-replay').addEventListener('click', () => { raceTime = 0; spring.x = 0; spring.v = 0; spring.target = 1; });
      raceBox.querySelector('#sp-k').addEventListener('input', (e) => { spring.stiffness = Number(e.target.value); raceBox.querySelector('#sp-k-v').textContent = e.target.value; });
      raceBox.querySelector('#sp-d').addEventListener('input', (e) => { spring.damping = Number(e.target.value); raceBox.querySelector('#sp-d-v').textContent = e.target.value; });
      raceBox.querySelector('#sp-m').addEventListener('input', (e) => { spring.mass = Number(e.target.value); raceBox.querySelector('#sp-m-v').textContent = Number(e.target.value).toFixed(1); });
      raceBox.querySelector('#sp-kick').addEventListener('click', () => { spring.target = spring.target > 0.5 ? 0 : 1; });

      /* ====================================================================
         PART 2: Game Feel (Juice) Stage — STRICTLY ZERO SCREEN SHAKE
         ==================================================================== */
      const juiceFlags = {
        hitstop: true,
        flash: true,
        squash: true,
        knockback: true,
        ring: true,
        popup: true,
        trail: true
      };
      const juiceBox = GCA.el('section', { className: 'section-block' });
      juiceBox.innerHTML = `
        <div class="section-title">
          <span>画面揺れ抜きゲームフィール（Juice）比較体験ステージ</span>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="btn btn-sm btn-primary" id="jc-all-on">全ON（気持ちいい手触り）</button>
            <button type="button" class="btn btn-sm" id="jc-all-off">全OFF（素の状態と比較）</button>
          </div>
        </div>
        <div class="control-bar" id="jc-toggles"></div>
        <div style="display:flex;flex-direction:column;align-items:center;gap:10px">
          <canvas id="jc-cv" width="640" height="290" style="width:100%;max-width:680px;height:auto;border:1.5px solid var(--border-strong);background:#1A2029;cursor:pointer;touch-action:none"></canvas>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="btn btn-primary" id="jc-attack-btn">⚔ ターゲットを攻撃（またはキャンバスをタップ）</button>
          </div>
          <p class="muted-sm">画面自体は1ピクセルも揺らさず、対象側の「数フレーム停止・白閃光・弾性変形・後退・衝撃輪＆火花・数値浮遊・残像」だけで重厚な打撃感を生み出します。</p>
        </div>
      `;
      paneJuice.appendChild(juiceBox);

      const toggleDefs = [
        ['hitstop', 'ヒットストップ (4F静止)'],
        ['flash', '白フラッシュ (Hit Flash)'],
        ['squash', '伸縮 (Squash & Stretch)'],
        ['knockback', 'ノックバック後退'],
        ['ring', '衝撃リング＆火花粒子'],
        ['popup', 'ダメージ数値ポップ'],
        ['trail', '残像トレイル']
      ];
      const togHost = juiceBox.querySelector('#jc-toggles');
      toggleDefs.forEach(([k, lbl]) => {
        const l = GCA.el('label', { className: 'ctrl-label', style: 'padding:4px 8px;border:1px solid var(--border-light);background:var(--bg-page);cursor:pointer' });
        const cb = GCA.el('input', { type: 'checkbox' });
        cb.checked = juiceFlags[k];
        cb.dataset.jkey = k;
        cb.addEventListener('change', () => { juiceFlags[k] = cb.checked; });
        l.append(cb, ' ' + lbl);
        togHost.appendChild(l);
      });
      const setAllJuice = (val) => {
        Object.keys(juiceFlags).forEach((k) => juiceFlags[k] = val);
        togHost.querySelectorAll('input').forEach((cb) => cb.checked = val);
      };
      juiceBox.querySelector('#jc-all-on').addEventListener('click', () => setAllJuice(true));
      juiceBox.querySelector('#jc-all-off').addEventListener('click', () => setAllJuice(false));

      /* Juice simulation state (NO camera/screen shake!) */
      const jState = {
        heroX: 190,
        targetX: 430,
        targetBaseX: 430,
        targetVx: 0,
        sx: 1, sy: 1,
        flashT: 0,
        hitstopT: 0,
        trails: [],
        particles: [],
        rings: [],
        pops: []
      };

      function triggerJuiceHit() {
        const dmg = 42 + Math.floor(Math.random() * 48);
        jState.heroX = 275;
        if (juiceFlags.hitstop) jState.hitstopT = 0.075;
        if (juiceFlags.flash) jState.flashT = 0.12;
        if (juiceFlags.squash) { jState.sx = 0.68; jState.sy = 1.38; }
        if (juiceFlags.knockback) jState.targetVx = 310;
        if (juiceFlags.ring) {
          jState.rings.push({ x: jState.targetX, y: 165, r: 10, maxR: 72, a: 1 });
          for (let i = 0; i < 16; i++) {
            const ang = (Math.random() - 0.5) * 1.9;
            const spd = 120 + Math.random() * 240;
            jState.particles.push({ x: jState.targetX - 14, y: 165, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 60, life: 0.45 });
          }
        }
        if (juiceFlags.popup) {
          jState.pops.push({ x: jState.targetX + (Math.random() - 0.5) * 24, y: 118, vy: -82, txt: dmg >= 78 ? dmg + ' CRIT!' : String(dmg), crit: dmg >= 78, life: 0.75 });
        }
      }
      juiceBox.querySelector('#jc-attack-btn').addEventListener('click', triggerJuiceHit);
      juiceBox.querySelector('#jc-cv').addEventListener('pointerdown', triggerJuiceHit);

      /* Main rAF loop for active tab */
      const raceCv = raceBox.querySelector('#ea-race-cv');
      const rctx = raceCv.getContext('2d');
      const jCv = juiceBox.querySelector('#jc-cv');
      const jctx = jCv.getContext('2d');

      GCA.registerLoop('easing', 'main', (dt) => {
        if (tab === 'easings') {
          raceTime = (raceTime + dt) % (raceDur + 0.55);
          const p = Math.min(1, raceTime / raceDur);
          // Spring integration
          const force = -spring.stiffness * (spring.x - spring.target) - spring.damping * spring.v;
          spring.v += (force / spring.mass) * dt;
          spring.x += spring.v * dt;

          const rows = compareList.length + 1;
          const rowH = Math.floor(raceCv.height / rows);
          rctx.fillStyle = '#1A1D24';
          rctx.fillRect(0, 0, raceCv.width, raceCv.height);

          const startX = 165, endX = raceCv.width - 70;
          rctx.strokeStyle = '#333946';
          rctx.beginPath();
          rctx.moveTo(startX, 8); rctx.lineTo(startX, raceCv.height - 8);
          rctx.moveTo(endX, 8); rctx.lineTo(endX, raceCv.height - 8);
          rctx.stroke();

          compareList.forEach((name, idx) => {
            const y = idx * rowH + rowH / 2;
            const v = EASINGS[name].fn(p);
            const x = startX + v * (endX - startX);
            rctx.fillStyle = '#D5CEC0';
            rctx.font = 'bold 12px monospace';
            rctx.fillText(name, 12, y + 4);
            rctx.strokeStyle = '#2E3440';
            rctx.beginPath(); rctx.moveTo(startX, y); rctx.lineTo(endX, y); rctx.stroke();
            rctx.fillStyle = idx === 0 ? '#8FA2B2' : '#E56B45';
            rctx.fillRect(x - 10, y - 9, 20, 18);
          });

          // Last row: Spring
          const sy = compareList.length * rowH + rowH / 2;
          const sx = startX + spring.x * (endX - startX);
          rctx.fillStyle = '#92D293';
          rctx.font = 'bold 12px monospace';
          rctx.fillText('Damped Spring', 12, sy + 4);
          rctx.strokeStyle = '#2E3440';
          rctx.beginPath(); rctx.moveTo(startX, sy); rctx.lineTo(endX, sy); rctx.stroke();
          rctx.fillStyle = '#62B87A';
          rctx.beginPath(); rctx.arc(sx, sy, 10, 0, Math.PI * 2); rctx.fill();

        } else {
          // Juice stage update (NO screen shake)
          if (jState.hitstopT > 0) {
            jState.hitstopT -= dt;
          } else {
            jState.heroX += (190 - jState.heroX) * (1 - Math.exp(-12 * dt));
            if (juiceFlags.trail && Math.abs(jState.targetVx) > 25) {
              jState.trails.push({ x: jState.targetX, a: 0.45 });
            }
            jState.targetX += jState.targetVx * dt;
            jState.targetVx *= Math.exp(-11 * dt);
            jState.targetX += (jState.targetBaseX - jState.targetX) * (1 - Math.exp(-7 * dt));
            jState.sx += (1 - jState.sx) * (1 - Math.exp(-14 * dt));
            jState.sy += (1 - jState.sy) * (1 - Math.exp(-14 * dt));
            jState.flashT = Math.max(0, jState.flashT - dt);
            jState.trails.forEach((tr) => tr.a -= dt * 2.2);
            jState.trails = jState.trails.filter((tr) => tr.a > 0);
            jState.rings.forEach((rg) => { rg.r += (rg.maxR - rg.r) * (1 - Math.exp(-12 * dt)); rg.a -= dt * 3.2; });
            jState.rings = jState.rings.filter((rg) => rg.a > 0);
            jState.particles.forEach((pt) => { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 420 * dt; pt.life -= dt; });
            jState.particles = jState.particles.filter((pt) => pt.life > 0);
            jState.pops.forEach((pp) => { pp.y += pp.vy * dt; pp.vy *= 0.94; pp.life -= dt; });
            jState.pops = jState.pops.filter((pp) => pp.life > 0);
          }

          jctx.fillStyle = '#1A2029';
          jctx.fillRect(0, 0, jCv.width, jCv.height);
          // Ground floor (completely stationary — zero screen shake)
          jctx.fillStyle = '#2B3440';
          jctx.fillRect(0, 205, jCv.width, 85);
          jctx.strokeStyle = '#566475';
          jctx.beginPath(); jctx.moveTo(0, 205); jctx.lineTo(jCv.width, 205); jctx.stroke();

          // Hero attacker
          jctx.fillStyle = '#4B8CC4';
          jctx.fillRect(jState.heroX - 20, 145, 40, 60);
          jctx.strokeStyle = '#E9EEF4'; jctx.lineWidth = 2;
          jctx.strokeRect(jState.heroX - 20, 145, 40, 60);
          // Sword arc
          jctx.fillStyle = '#F2C14E';
          jctx.fillRect(jState.heroX + 20, 162, 34, 8);

          // Target afterimages
          jState.trails.forEach((tr) => {
            jctx.fillStyle = `rgba(217, 75, 56, ${tr.a.toFixed(2)})`;
            jctx.fillRect(tr.x - 24, 137, 48, 68);
          });

          // Target box with Squash & Stretch + White Flash
          jctx.save();
          jctx.translate(jState.targetX, 205);
          jctx.scale(jState.sx, jState.sy);
          jctx.fillStyle = jState.flashT > 0 ? '#FFFFFF' : '#C93E2B';
          jctx.fillRect(-24, -68, 48, 68);
          jctx.strokeStyle = '#FFF1E8';
          jctx.strokeRect(-24, -68, 48, 68);
          jctx.restore();

          // Impact rings
          jState.rings.forEach((rg) => {
            jctx.strokeStyle = `rgba(255, 224, 130, ${rg.a.toFixed(2)})`;
            jctx.lineWidth = 3;
            jctx.beginPath(); jctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2); jctx.stroke();
          });

          // Sparks
          jState.particles.forEach((pt) => {
            jctx.fillStyle = '#FFCC66';
            jctx.fillRect(pt.x - 2, pt.y - 2, 5, 5);
          });

          // Damage numbers
          jState.pops.forEach((pp) => {
            jctx.fillStyle = pp.crit ? '#FFD15C' : '#FFFFFF';
            jctx.font = pp.crit ? '900 22px monospace' : '800 17px monospace';
            jctx.fillText(pp.txt, pp.x - 16, pp.y);
          });

          if (jState.hitstopT > 0) {
            jctx.fillStyle = '#F2C14E';
            jctx.font = 'bold 12px monospace';
            jctx.fillText('HITSTOP FREEZE FRAME', 16, 26);
          }
        }
      });

      GCA.registerSearchItems('easing', Object.keys(EASINGS).map((name) => ({
        title: 'イージング: ' + name,
        devName: 'easing: ' + name,
        keywords: 'easing 曲線 アニメーション バネ Juice ヒットストップ',
        onSelect: () => { b1.click(); }
      })));
    }
  });
})();
