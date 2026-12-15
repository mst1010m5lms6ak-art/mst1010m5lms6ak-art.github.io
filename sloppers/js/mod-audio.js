/* ==========================================================================
   Module 6: Web Audio API Procedural SFX Lab (Zero External Audio Files)
   - 18 Named Game SFX Presets (UI / Action / RPG)
   - Live Parameter Controls + Real-Time Oscilloscope
   - Copyable Pure JS Code + Pure JS Offline PCM .WAV Exporter
   ========================================================================== */
(function () {
  'use strict';

  const PRESETS = [
    // UI (5)
    { id: 'sfx_ui_cursor',   cat: 'UI操作', name: 'カーソル移動',     wave: 'triangle', f0: 520, f1: 660, dur: 0.055, filter: 'lowpass', cutoff: 3200, notes: null, noise: 0 },
    { id: 'sfx_ui_confirm',  cat: 'UI操作', name: '決定・選択',       wave: 'square',   f0: 587, f1: 880, dur: 0.14,  filter: 'lowpass', cutoff: 2600, notes: [587.33, 880], step: 0.055, noise: 0 },
    { id: 'sfx_ui_cancel',   cat: 'UI操作', name: 'キャンセル・戻る', wave: 'triangle', f0: 440, f1: 240, dur: 0.13,  filter: 'lowpass', cutoff: 2200, notes: null, noise: 0 },
    { id: 'sfx_ui_error',    cat: 'UI操作', name: '選択不可ブザー',   wave: 'sawtooth', f0: 155, f1: 120, dur: 0.19,  filter: 'lowpass', cutoff: 900,  notes: [155, 130], step: 0.08, noise: 0 },
    { id: 'sfx_ui_open',     cat: 'UI操作', name: 'メニュー開閉',     wave: 'sine',     f0: 330, f1: 660, dur: 0.12,  filter: 'highpass', cutoff: 180, notes: null, noise: 0 },

    // Action (7)
    { id: 'sfx_jump',        cat: 'アクション', name: 'ジャンプ',         wave: 'square',   f0: 180, f1: 620, dur: 0.16,  filter: 'lowpass', cutoff: 3400, notes: null, noise: 0 },
    { id: 'sfx_land',        cat: 'アクション', name: '着地（足音）',     wave: 'triangle', f0: 130, f1: 48,  dur: 0.10,  filter: 'lowpass', cutoff: 650,  notes: null, noise: 0.45 },
    { id: 'sfx_dash',        cat: 'アクション', name: 'ダッシュ・回避',   wave: 'noise',    f0: 600, f1: 220, dur: 0.15,  filter: 'bandpass', cutoff: 1400, notes: null, noise: 1 },
    { id: 'sfx_slash',       cat: 'アクション', name: '剣の斬撃',         wave: 'noise',    f0: 900, f1: 180, dur: 0.14,  filter: 'highpass', cutoff: 1100, notes: null, noise: 0.85 },
    { id: 'sfx_laser',       cat: 'アクション', name: 'レーザー射撃',     wave: 'sawtooth', f0: 980, f1: 110, dur: 0.22,  filter: 'lowpass', cutoff: 2400, notes: null, noise: 0 },
    { id: 'sfx_hit',         cat: 'アクション', name: '打撃ヒット',       wave: 'square',   f0: 210, f1: 52,  dur: 0.11,  filter: 'lowpass', cutoff: 1200, notes: null, noise: 0.5 },
    { id: 'sfx_explosion',   cat: 'アクション', name: '爆発（ノイズ減衰）', wave: 'noise',  f0: 240, f1: 35,  dur: 0.48,  filter: 'lowpass', cutoff: 520,  notes: null, noise: 1 },

    // RPG / Reward (6) — All original intervals (no copyrighted game motifs)
    { id: 'sfx_coin',        cat: 'RPG・報酬', name: 'コイン取得',       wave: 'triangle', f0: 880, f1: 1760, dur: 0.24, filter: 'lowpass', cutoff: 4200, notes: [880, 1174.66, 1760], step: 0.055, noise: 0 },
    { id: 'sfx_powerup',     cat: 'RPG・報酬', name: 'パワーアップ',     wave: 'square',   f0: 330, f1: 784,  dur: 0.38, filter: 'lowpass', cutoff: 3600, notes: [330, 392, 523.25, 659.25, 783.99], step: 0.06, noise: 0 },
    { id: 'sfx_levelup',     cat: 'RPG・報酬', name: 'レベルアップ',     wave: 'triangle', f0: 440, f1: 880,  dur: 0.56, filter: 'lowpass', cutoff: 3800, notes: [440, 554.37, 659.25, 880], step: 0.11, noise: 0 },
    { id: 'sfx_heal',        cat: 'RPG・報酬', name: 'HP回復チャイム',   wave: 'sine',     f0: 523, f1: 1046, dur: 0.42, filter: 'lowpass', cutoff: 4000, notes: [523.25, 659.25, 783.99, 1046.5], step: 0.08, noise: 0 },
    { id: 'sfx_damage',      cat: 'RPG・報酬', name: '被弾・ダメージ',   wave: 'sawtooth', f0: 260, f1: 75,   dur: 0.18, filter: 'lowpass', cutoff: 950,  notes: null, noise: 0.35 },
    { id: 'sfx_gameover',    cat: 'RPG・報酬', name: '敗北下降ジングル', wave: 'triangle', f0: 392, f1: 196,  dur: 0.64, filter: 'lowpass', cutoff: 1800, notes: [392, 349.23, 311.13, 261.63], step: 0.14, noise: 0 }
  ];

  /* Pure JS PCM 16-bit WAV Encoder */
  function audioBufferToWav(buffer) {
    const ch = buffer.numberOfChannels;
    const sr = buffer.sampleRate;
    const samples = buffer.getChannelData(0);
    const dataLen = samples.length * 2;
    const ab = new ArrayBuffer(44 + dataLen);
    const v = new DataView(ab);
    const ws = (off, s) => { for (let i = 0; i < s.length; i++) v.setUint8(off + i, s.charCodeAt(i)); };
    ws(0, 'RIFF'); v.setUint32(4, 36 + dataLen, true); ws(8, 'WAVE');
    ws(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true);
    v.setUint16(22, ch, true); v.setUint32(24, sr, true);
    v.setUint32(28, sr * ch * 2, true); v.setUint16(32, ch * 2, true); v.setUint16(34, 16, true);
    ws(36, 'data'); v.setUint32(40, dataLen, true);
    let off = 44;
    for (let i = 0; i < samples.length; i++, off += 2) {
      const s = Math.max(-1, Math.min(1, samples[i]));
      v.setInt16(off, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    }
    return new Blob([v], { type: 'audio/wav' });
  }

  function scheduleSound(ctx, dest, params, t0) {
    const dur = Math.max(0.03, params.dur);
    const vol = Math.min(0.65, Math.max(0.02, params.vol));
    const filter = ctx.createBiquadFilter();
    filter.type = params.filter || 'lowpass';
    filter.frequency.setValueAtTime(Math.max(60, params.cutoff || 2400), t0);
    if (params.wave === 'noise') {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, (params.cutoff || 1200) * 0.25), t0 + dur);
    }
    filter.connect(dest);

    // Tone oscillator (or arpeggio notes)
    if (params.wave !== 'noise') {
      if (params.notes && params.notes.length) {
        const step = params.step || (dur / params.notes.length);
        params.notes.forEach((hz, idx) => {
          const nt = t0 + idx * step;
          const nd = Math.max(0.06, dur - idx * step * 0.6);
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = params.wave;
          osc.frequency.setValueAtTime(hz * (params.pitchScale || 1), nt);
          g.gain.setValueAtTime(vol * 0.65, nt);
          g.gain.exponentialRampToValueAtTime(0.001, nt + nd);
          osc.connect(g); g.connect(filter);
          osc.start(nt); osc.stop(nt + nd + 0.01);
        });
      } else {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = params.wave;
        osc.frequency.setValueAtTime(Math.max(25, params.f0), t0);
        osc.frequency.exponentialRampToValueAtTime(Math.max(25, params.f1), t0 + dur);
        g.gain.setValueAtTime(vol * 0.75, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
        osc.connect(g); g.connect(filter);
        osc.start(t0); osc.stop(t0 + dur + 0.01);
      }
    }

    // Optional Noise Layer
    const nAmt = params.wave === 'noise' ? 1 : (params.noise || 0);
    if (nAmt > 0) {
      const len = Math.max(128, Math.floor(ctx.sampleRate * dur));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(vol * nAmt * 0.7, t0);
      ng.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      src.connect(ng); ng.connect(filter);
      src.start(t0); src.stop(t0 + dur + 0.01);
    }
  }

  function buildSnippet(p) {
    return `// Zero-Dependency Web Audio SFX: ${p.id}\nfunction play_${p.id}(ctx) {\n  const t = ctx.currentTime;\n  const filter = ctx.createBiquadFilter();\n  filter.type = '${p.filter}';\n  filter.frequency.setValueAtTime(${Math.round(p.cutoff)}, t);\n  filter.connect(ctx.destination);\n  ${p.wave === 'noise'
      ? `const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * ${p.dur.toFixed(2)}), ctx.sampleRate);\n  const d = buf.getChannelData(0); for (let i=0;i<d.length;i++) d[i] = Math.random()*2-1;\n  const src = ctx.createBufferSource(); src.buffer = buf;\n  const g = ctx.createGain(); g.gain.setValueAtTime(${p.vol.toFixed(2)}, t); g.gain.exponentialRampToValueAtTime(0.001, t + ${p.dur.toFixed(2)});\n  src.connect(g); g.connect(filter); src.start(t); src.stop(t + ${p.dur.toFixed(2)});`
      : `const osc = ctx.createOscillator(), g = ctx.createGain();\n  osc.type = '${p.wave}';\n  osc.frequency.setValueAtTime(${Math.round(p.f0)}, t);\n  osc.frequency.exponentialRampToValueAtTime(${Math.round(p.f1)}, t + ${p.dur.toFixed(2)});\n  g.gain.setValueAtTime(${p.vol.toFixed(2)}, t);\n  g.gain.exponentialRampToValueAtTime(0.001, t + ${p.dur.toFixed(2)});\n  osc.connect(g); g.connect(filter); osc.start(t); osc.stop(t + ${p.dur.toFixed(2)});`
    }\n}`;
  }

  GCA.registerModule({
    id: 'audio',
    num: '06',
    group: 'extra',
    label: 'Web Audio 効果音ラボ',
    shortLabel: '効果音',
    desc: '18効果音＋環境音4種（雨/風/焚き火/洞窟）＋FMシンセ＆WAV出力',

    onDeactivate() {
      if (this._stopAmb) this._stopAmb();
    },

    mount(panel) {
      let audioCtx = null;
      let analyser = null;
      let masterGain = null;
      let ambNodes = [];
      let ambTimers = [];
      let activeAmb = null;
      const cur = Object.assign({ vol: 0.32, pitchScale: 1 }, PRESETS[5]); // default jump

      const stopAmbient = () => {
        ambTimers.forEach((t) => clearInterval(t));
        ambTimers = [];
        ambNodes.forEach((n) => { try { if (n.stop) n.stop(); n.disconnect(); } catch (e) {} });
        ambNodes = [];
        activeAmb = null;
        panel.querySelectorAll('[data-amb-btn]').forEach((b) => b.classList.remove('btn-primary'));
        const st = panel.querySelector('#amb-status');
        if (st) st.textContent = '停止中';
      };
      this._stopAmb = stopAmbient;

      panel.innerHTML = GCA.headerHTML(
        'MODULE 06 / PROCEDURAL WEB AUDIO SFX, AMBIENCE & FM SYNTH',
        'Web Audio API プロシージャル効果音・環境音＆FMシンセラボ',
        '外部音声ファイル完全ゼロ。効果音18種＋波形調整＋WAV出力に加え、Paul Kelletピンクノイズによる連続環境音4種（雨・風・焚き火・洞窟）と2オペレータFMシンセ（鐘・金属・魔法チャイム）を実試聴できます。',
        ['効果音18種', '環境音4種(雨/風/焚き火/洞窟)', '2-op FMシンセ', '純JS WAV書き出し']
      );

      panel.appendChild(GCA.makeSafetyBanner(
        'free',
        '効果音18種・環境音4種・FMシンセはそのまま利用も波形改造もOK',
        'ブラウザ内蔵オシレーターとノイズの純数学合成（録音原盤ゼロ・コイン音程も独自和音へ調整済み）です。※既存有名ゲームの象徴的なメロディ列を打ち込んで再現することだけ避けてください。',
        [{ label: '詳細 → 11 知財監査', cls: 'btn-info', onClick: () => GCA.jumpTo('ip', 'audit') }]
      ));

      function ensureAudio() {
        if (!audioCtx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          audioCtx = new AC();
          masterGain = audioCtx.createGain();
          analyser = audioCtx.createAnalyser();
          analyser.fftSize = 1024;
          masterGain.connect(analyser);
          analyser.connect(audioCtx.destination);
        }
        if (audioCtx.state === 'suspended') audioCtx.resume();
      }

      const topGrid = GCA.el('div', { className: 'section-block' });
      topGrid.innerHTML = `
        <div class="section-title">
          <span>シンセ＆波形オシロスコープ — <span id="sfx-cur-name">${GCA.esc(cur.name)}</span> <span class="dev-id" id="sfx-cur-id">${GCA.esc(cur.id)}</span></span>
          <div style="display:flex;flex-wrap:wrap;gap:6px">
            <button type="button" class="btn btn-primary" id="sfx-play-btn">▶ 試聴する</button>
            <button type="button" class="btn btn-info" id="sfx-copy-js">JSコードコピー</button>
            <button type="button" class="btn" id="sfx-dl-wav">WAVダウンロード</button>
            <span id="sfx-pin-slot"></span>
          </div>
        </div>
        <div style="background:#15181E;border:1.5px solid var(--border-strong);margin-bottom:12px">
          <canvas id="sfx-scope" width="760" height="120" style="width:100%;height:110px;display:block"></canvas>
        </div>
        <div class="control-bar" style="margin-bottom:12px">
          <div class="ctrl-group">
            <label class="ctrl-label">波形</label>
            <select id="sfx-wave" class="ctrl-select">
              <option value="sine">sine（正弦波）</option>
              <option value="square">square（矩形波・8bit）</option>
              <option value="triangle">triangle（三角波）</option>
              <option value="sawtooth">sawtooth（ノコギリ波）</option>
              <option value="noise">white-noise（ノイズ）</option>
            </select>
          </div>
          <div class="ctrl-group">
            <label class="ctrl-label">開始Hz <span id="sfx-f0-v" class="mono"></span></label>
            <input id="sfx-f0" class="ctrl-range" type="range" min="40" max="1600" step="10" style="width:90px">
          </div>
          <div class="ctrl-group">
            <label class="ctrl-label">終了Hz <span id="sfx-f1-v" class="mono"></span></label>
            <input id="sfx-f1" class="ctrl-range" type="range" min="30" max="1600" step="10" style="width:90px">
          </div>
          <div class="ctrl-group">
            <label class="ctrl-label">長さ <span id="sfx-dur-v" class="mono"></span>s</label>
            <input id="sfx-dur" class="ctrl-range" type="range" min="0.04" max="0.7" step="0.01" style="width:82px">
          </div>
          <div class="ctrl-group">
            <label class="ctrl-label">フィルタ</label>
            <select id="sfx-flt" class="ctrl-select">
              <option value="lowpass">lowpass</option>
              <option value="highpass">highpass</option>
              <option value="bandpass">bandpass</option>
            </select>
          </div>
          <div class="ctrl-group">
            <label class="ctrl-label">カットオフ <span id="sfx-cut-v" class="mono"></span>Hz</label>
            <input id="sfx-cut" class="ctrl-range" type="range" min="150" max="5000" step="50" style="width:88px">
          </div>
          <div class="ctrl-group">
            <label class="ctrl-label">安全音量 <span id="sfx-vol-v" class="mono">32%</span></label>
            <input id="sfx-vol" class="ctrl-range" type="range" min="0.05" max="0.6" step="0.01" value="0.32" style="width:76px">
          </div>
        </div>
        <pre id="sfx-code" class="code-box"></pre>
      `;
      panel.appendChild(topGrid);

      /* 18 Preset Buttons Grouped */
      const presetSec = GCA.el('section', { className: 'section-block' });
      presetSec.innerHTML = `<div class="section-title"><span>ゲーム効果音プリセット一覧（全18種・押すと即再生＆パラメータ読込）</span></div>`;
      const pGrid = GCA.el('div', { className: 'card-grid-compact' });
      PRESETS.forEach((p) => {
        const card = GCA.el('div', { className: 'spec-card' });
        card.innerHTML = `
          <div class="spec-card-head">
            <div>
              <h3 class="spec-card-title" style="font-size:12.5px">${GCA.esc(p.name)}</h3>
              <span class="dev-id">${GCA.esc(p.id)}</span>
            </div>
            <span class="pill">${GCA.esc(p.cat)}</span>
          </div>
          <div class="spec-card-actions">
            <button type="button" class="btn btn-sm btn-primary" data-play>▶ 再生</button>
            <button type="button" class="btn btn-sm" data-name>名称</button>
          </div>
        `;
        card.querySelector('[data-play]').addEventListener('click', () => {
          Object.assign(cur, p, { vol: cur.vol, pitchScale: 1 });
          syncControls();
          playCurrent();
        });
        card.querySelector('[data-name]').addEventListener('click', () => GCA.copyText(p.id, p.id));
        pGrid.appendChild(card);
      });
      presetSec.appendChild(pGrid);
      panel.appendChild(presetSec);

      /* Ambient Soundscape Generator (Rain / Wind / Campfire / Cave Drone) */
      const ambSec = GCA.el('section', { className: 'section-block' });
      ambSec.innerHTML = `
        <div class="section-title">
          <span>プロシージャル環境音ジェネレータ（外部録音ゼロ・連続再生）</span>
          <span class="pill" id="amb-status">停止中</span>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">
          <button type="button" class="btn btn-sm" data-amb-btn="rain">☔ 雨音（フィルタ白ノイズ）</button>
          <button type="button" class="btn btn-sm" data-amb-btn="wind">💨 風（ピンクノイズ＋LFO揺らぎ）</button>
          <button type="button" class="btn btn-sm" data-amb-btn="fire">🔥 焚き火（低音唸り＋木爆ぜパルス）</button>
          <button type="button" class="btn btn-sm" data-amb-btn="cave">🪨 洞窟ドローン（低域2音うなり）</button>
          <button type="button" class="btn btn-sm btn-danger-ghost" id="amb-stop-btn">■ 環境音を停止</button>
        </div>
      `;
      panel.appendChild(ambSec);

      function makePinkBuffer(ctx, secs) {
        const len = ctx.sampleRate * secs;
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const out = buf.getChannelData(0);
        let b0=0,b1=0,b2=0,b3=0,b4=0,b5=0,b6=0;
        for (let i = 0; i < len; i++) {
          const w = Math.random() * 2 - 1;
          b0 = 0.99886*b0 + w*0.0555179; b1 = 0.99332*b1 + w*0.0750759;
          b2 = 0.96900*b2 + w*0.1538520; b3 = 0.86650*b3 + w*0.3104856;
          b4 = 0.55000*b4 + w*0.5329522; b5 = -0.7616*b5 - w*0.0168980;
          out[i] = (b0+b1+b2+b3+b4+b5+b6 + w*0.5362) * 0.09;
          b6 = w * 0.115926;
        }
        return buf;
      }

      function startAmbient(type) {
        ensureAudio();
        if (activeAmb === type) { stopAmbient(); return; }
        stopAmbient();
        activeAmb = type;
        ambSec.querySelectorAll('[data-amb-btn]').forEach((b) => b.classList.toggle('btn-primary', b.dataset.ambBtn === type));
        ambSec.querySelector('#amb-status').textContent = '再生中: ' + type.toUpperCase();

        if (type === 'rain' || type === 'wind' || type === 'fire') {
          const src = audioCtx.createBufferSource();
          src.buffer = makePinkBuffer(audioCtx, 3);
          src.loop = true;
          const flt = audioCtx.createBiquadFilter();
          const g = audioCtx.createGain();
          if (type === 'rain') { flt.type = 'bandpass'; flt.frequency.value = 1800; flt.Q.value = 0.7; g.gain.value = 0.36; }
          if (type === 'wind') {
            flt.type = 'bandpass'; flt.frequency.value = 340; flt.Q.value = 3.2; g.gain.value = 0.55;
            const lfo = audioCtx.createOscillator(), lg = audioCtx.createGain();
            lfo.frequency.value = 0.22; lg.gain.value = 160;
            lfo.connect(lg); lg.connect(flt.frequency); lfo.start();
            ambNodes.push(lfo, lg);
          }
          if (type === 'fire') {
            flt.type = 'lowpass'; flt.frequency.value = 240; g.gain.value = 0.55;
            const crackle = setInterval(() => {
              if (activeAmb !== 'fire' || !audioCtx) return;
              if (Math.random() > 0.55) return;
              const t = audioCtx.currentTime;
              const o = audioCtx.createOscillator(), cg = audioCtx.createGain();
              o.type = 'triangle';
              o.frequency.setValueAtTime(1400 + Math.random() * 2400, t);
              cg.gain.setValueAtTime(0.08, t);
              cg.gain.exponentialRampToValueAtTime(0.001, t + 0.025);
              o.connect(cg); cg.connect(masterGain);
              o.start(t); o.stop(t + 0.03);
            }, 130);
            ambTimers.push(crackle);
          }
          src.connect(flt); flt.connect(g); g.connect(masterGain);
          src.start();
          ambNodes.push(src, flt, g);
        } else if (type === 'cave') {
          [65.41, 98.0].forEach((hz, i) => {
            const o = audioCtx.createOscillator(), flt = audioCtx.createBiquadFilter(), g = audioCtx.createGain();
            o.type = i === 0 ? 'sine' : 'triangle';
            o.frequency.value = hz + i * 0.4;
            flt.type = 'lowpass'; flt.frequency.value = 180;
            g.gain.value = 0.14;
            o.connect(flt); flt.connect(g); g.connect(masterGain);
            o.start();
            ambNodes.push(o, flt, g);
          });
        }
      }
      ambSec.querySelectorAll('[data-amb-btn]').forEach((b) => b.addEventListener('click', () => startAmbient(b.dataset.ambBtn)));
      ambSec.querySelector('#amb-stop-btn').addEventListener('click', stopAmbient);

      /* 2-Operator FM Synth (Bells / Metallic / Chimes) */
      const fmSec = GCA.el('section', { className: 'section-block' });
      const fmSt = { carrier: 440, ratio: 1.414, index: 320, dur: 1.1 };
      fmSec.innerHTML = `
        <div class="section-title">
          <span>2オペレータ FMシンセ（鐘・金属ヒット・魔法チャイム）</span>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="btn btn-sm btn-primary" id="fm-play">▶ FM音を鳴らす</button>
            <button type="button" class="btn btn-sm btn-info" id="fm-copy">FM JSコードコピー</button>
          </div>
        </div>
        <div class="control-bar" style="margin-bottom:0">
          <div class="ctrl-group"><label class="ctrl-label">基音 <span id="fm-c-v" class="mono">440</span>Hz</label><input id="fm-c" class="ctrl-range" type="range" min="110" max="1046" value="440" style="width:90px"></div>
          <div class="ctrl-group">
            <label class="ctrl-label">C:M比</label>
            <select id="fm-r" class="ctrl-select">
              <option value="1.414" selected>1 : 1.414（金属鐘・ベル）</option>
              <option value="2.0">1 : 2.0（澄んだチャイム）</option>
              <option value="2.76">1 : 2.76（鉄板・剣の鍔鳴り）</option>
              <option value="3.5">1 : 3.5（水晶・魔法アイテム）</option>
            </select>
          </div>
          <div class="ctrl-group"><label class="ctrl-label">変調深さ <span id="fm-i-v" class="mono">320</span></label><input id="fm-i" class="ctrl-range" type="range" min="40" max="900" value="320" style="width:90px"></div>
          <div class="ctrl-group"><label class="ctrl-label">余韻 <span id="fm-d-v" class="mono">1.10</span>s</label><input id="fm-d" class="ctrl-range" type="range" min="0.2" max="2.5" step="0.1" value="1.1" style="width:80px"></div>
        </div>
      `;
      panel.appendChild(fmSec);

      function playFM() {
        ensureAudio();
        const t = audioCtx.currentTime;
        const car = audioCtx.createOscillator(), mod = audioCtx.createOscillator();
        const mg = audioCtx.createGain(), env = audioCtx.createGain();
        car.frequency.setValueAtTime(fmSt.carrier, t);
        mod.frequency.setValueAtTime(fmSt.carrier * fmSt.ratio, t);
        mg.gain.setValueAtTime(fmSt.index, t);
        mg.gain.exponentialRampToValueAtTime(1, t + fmSt.dur);
        env.gain.setValueAtTime(0.001, t);
        env.gain.linearRampToValueAtTime(0.28, t + 0.015);
        env.gain.exponentialRampToValueAtTime(0.001, t + fmSt.dur);
        mod.connect(mg); mg.connect(car.frequency);
        car.connect(env); env.connect(masterGain);
        car.start(t); mod.start(t);
        car.stop(t + fmSt.dur + 0.05); mod.stop(t + fmSt.dur + 0.05);
      }
      fmSec.querySelector('#fm-play').addEventListener('click', playFM);
      fmSec.querySelector('#fm-c').addEventListener('input', (e) => { fmSt.carrier = Number(e.target.value); fmSec.querySelector('#fm-c-v').textContent = e.target.value; });
      fmSec.querySelector('#fm-r').addEventListener('change', (e) => { fmSt.ratio = Number(e.target.value); });
      fmSec.querySelector('#fm-i').addEventListener('input', (e) => { fmSt.index = Number(e.target.value); fmSec.querySelector('#fm-i-v').textContent = e.target.value; });
      fmSec.querySelector('#fm-d').addEventListener('input', (e) => { fmSt.dur = Number(e.target.value); fmSec.querySelector('#fm-d-v').textContent = Number(e.target.value).toFixed(2); });
      fmSec.querySelector('#fm-copy').addEventListener('click', () => GCA.copyText(
        `// 2-Op FM Bell/Chime (Zero Assets)\nfunction playFM(ctx, freq=${fmSt.carrier}, ratio=${fmSt.ratio}, modDepth=${fmSt.index}, dur=${fmSt.dur}) {\n  const t = ctx.currentTime, car = ctx.createOscillator(), mod = ctx.createOscillator();\n  const mg = ctx.createGain(), env = ctx.createGain();\n  car.frequency.setValueAtTime(freq, t); mod.frequency.setValueAtTime(freq * ratio, t);\n  mg.gain.setValueAtTime(modDepth, t); mg.gain.exponentialRampToValueAtTime(1, t + dur);\n  env.gain.setValueAtTime(0.001, t); env.gain.linearRampToValueAtTime(0.28, t + 0.015); env.gain.exponentialRampToValueAtTime(0.001, t + dur);\n  mod.connect(mg); mg.connect(car.frequency); car.connect(env); env.connect(ctx.destination);\n  car.start(t); mod.start(t); car.stop(t + dur + 0.05); mod.stop(t + dur + 0.05);\n}`,
        '2-Op FM Synth JS'
      ));

      function syncControls() {
        topGrid.querySelector('#sfx-cur-name').textContent = cur.name;
        topGrid.querySelector('#sfx-cur-id').textContent = cur.id;
        topGrid.querySelector('#sfx-wave').value = cur.wave;
        topGrid.querySelector('#sfx-f0').value = cur.f0;
        topGrid.querySelector('#sfx-f0-v').textContent = Math.round(cur.f0);
        topGrid.querySelector('#sfx-f1').value = cur.f1;
        topGrid.querySelector('#sfx-f1-v').textContent = Math.round(cur.f1);
        topGrid.querySelector('#sfx-dur').value = cur.dur;
        topGrid.querySelector('#sfx-dur-v').textContent = Number(cur.dur).toFixed(2);
        topGrid.querySelector('#sfx-flt').value = cur.filter;
        topGrid.querySelector('#sfx-cut').value = cur.cutoff;
        topGrid.querySelector('#sfx-cut-v').textContent = Math.round(cur.cutoff);
        topGrid.querySelector('#sfx-vol-v').textContent = Math.round(cur.vol * 100) + '%';
        topGrid.querySelector('#sfx-code').textContent = buildSnippet(cur);

        const slot = topGrid.querySelector('#sfx-pin-slot');
        slot.innerHTML = '';
        slot.appendChild(GCA.makePinButton({
          key: 'sfx:' + cur.id, category: 'Web Audio 効果音', title: cur.name, devName: cur.id,
          note: `${cur.wave} ${Math.round(cur.f0)}→${Math.round(cur.f1)}Hz ${Number(cur.dur).toFixed(2)}s`
        }));
      }

      function playCurrent() {
        ensureAudio();
        scheduleSound(audioCtx, masterGain, cur, audioCtx.currentTime);
      }

      topGrid.querySelector('#sfx-play-btn').addEventListener('click', playCurrent);
      topGrid.querySelector('#sfx-copy-js').addEventListener('click', () => GCA.copyText(buildSnippet(cur), cur.id + ' JS'));
      topGrid.querySelector('#sfx-dl-wav').addEventListener('click', () => {
        const sr = 44100;
        const total = Math.ceil((cur.dur + 0.15) * sr);
        const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
        if (!Offline) { GCA.toast('OfflineAudioContext未対応環境です'); return; }
        const octx = new Offline(1, total, sr);
        scheduleSound(octx, octx.destination, cur, 0.01);
        octx.startRendering().then((buf) => {
          const blob = audioBufferToWav(buf);
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = cur.id + '.wav';
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 1500);
          GCA.toast(cur.id + '.wav を生成・保存しました');
        });
      });

      const bind = (sel, key, transform) => {
        topGrid.querySelector(sel).addEventListener('input', (e) => {
          cur[key] = transform ? transform(e.target.value) : e.target.value;
          if (key === 'wave' || key === 'f0' || key === 'f1') cur.notes = null;
          syncControls();
        });
      };
      bind('#sfx-wave', 'wave');
      bind('#sfx-f0', 'f0', Number);
      bind('#sfx-f1', 'f1', Number);
      bind('#sfx-dur', 'dur', Number);
      bind('#sfx-flt', 'filter');
      bind('#sfx-cut', 'cutoff', Number);
      bind('#sfx-vol', 'vol', Number);

      /* Oscilloscope loop */
      const scope = topGrid.querySelector('#sfx-scope');
      const sctx = scope.getContext('2d');
      const waveBuf = new Uint8Array(512);
      GCA.registerLoop('audio', 'scope', () => {
        sctx.fillStyle = '#15181E';
        sctx.fillRect(0, 0, scope.width, scope.height);
        sctx.strokeStyle = '#2B313C';
        sctx.beginPath();
        sctx.moveTo(0, scope.height / 2);
        sctx.lineTo(scope.width, scope.height / 2);
        sctx.stroke();

        sctx.strokeStyle = '#E89B35';
        sctx.lineWidth = 2;
        sctx.beginPath();
        if (analyser) {
          analyser.getByteTimeDomainData(waveBuf);
          for (let i = 0; i < waveBuf.length; i++) {
            const x = (i / (waveBuf.length - 1)) * scope.width;
            const y = (waveBuf[i] / 255) * scope.height;
            if (i === 0) sctx.moveTo(x, y); else sctx.lineTo(x, y);
          }
        } else {
          sctx.moveTo(0, scope.height / 2);
          sctx.lineTo(scope.width, scope.height / 2);
        }
        sctx.stroke();
      });

      syncControls();

      GCA.registerSearchItems('audio', PRESETS.map((p) => ({
        title: '効果音: ' + p.name,
        devName: p.id,
        keywords: p.cat + ' ' + p.wave + ' Web Audio SFX 音 サウンド WAV',
        onSelect: () => { Object.assign(cur, p, { vol: cur.vol, pitchScale: 1 }); syncControls(); }
      })));
    }
  });
})();
