/* Sloppers / Astra 1.8 — Sound原音。再生は同梱音源だけを使う。 */
(() => {
  'use strict';
  const N = window.SL.snd = {};
  const tracks = {
    sougen: 'canal', ekimae: 'ekimae', okujou: 'okujou', yamazato: 'grove',
    yokocho: 'yokocho', drone: 'drone', dennou: 'night', kanban: 'kanban',
    suisou: 'suisou', kashi: 'candy', jihanki: 'jihanki', densan: 'densan',
    jouki: 'mill', kanjou: 'kanjou', yuuen: 'yuuen', danchi: 'danchi',
    yuki: 'snow', onshitsu: 'onshitsu', kuukou: 'kuukou', sabaku: 'sand',
    taiyou: 'taiyou', kaitai: 'kaitai', bochi: 'memory', denwa: 'denwa',
    kanchou: 'kanchou', kaitei: 'reef', shiokumi: 'shiokumi', ichiba: 'ichiba',
    getsumen: 'orbit', kidou: 'lift', kouku: 'kouku', kousoku: 'road',
    mokei: 'mokei', kenpin: 'kenpin', chikurin: 'bamboo', hakushi: 'hakushi'
  };
  const bossTracks = { gantetsu: 'iron', sekkan: 'iron', meguri: 'iron', hokorobi: 'stitch' };
  // 旧音源も新曲と同程度の聴感音量へ。ボス戦は約1dB上げる。
  const trim = { canal: .73, grove: .8, night: .86, candy: .75, snow: .74, sand: .72,
    memory: 1.05, reef: .86, orbit: .9, road: .73, bamboo: .81, boss: .83, iron: 1.12, stitch: 1.12 };
  // 前後250msは隣の周回。MP3の先頭遅延があっても周期は変わらない。
  const periods = {
    canal: 44.0, grove: 43.64, night: 38.4, candy: 44.31,
    mill: 48.0, snow: 45.33, sand: 46.08, memory: 45.6,
    reef: 45.82, orbit: 36.0, road: 44.57, bamboo: 41.74,
    lift: 44.0, boss: 35.2, ekimae: 42.69, okujou: 47.14,
    yokocho: 48.0, drone: 44.4, kanban: 41.38, suisou: 46.36,
    jihanki: 43.06, kanjou: 38.18, yuuen: 35.29, onshitsu: 35.0,
    densan: 36.0, danchi: 41.74, kuukou: 39.28, taiyou: 44.75,
    kaitai: 45.96, denwa: 41.86, kanchou: 42.58, shiokumi: 40.75,
    ichiba: 33.68, kouku: 47.21, mokei: 44.44, kenpin: 45.0,
    hakushi: 47.14, iron: 38.92, stitch: 48.0
  };
  // fx.wav の開始位置、長さ（24kHzのサンプル数）
  const cuts = {
    swing: [1200, 2819], cut: [5219, 8298], cut2: [14717, 16150], blunt: [32067, 5236],
    blunt2: [38503, 8116], stab: [47819, 4005], stab2: [53024, 6970], pop: [61194, 2557],
    pop2: [64951, 6528], art: [72679, 4736], art2: [78615, 11371], boom: [91186, 22102],
    gun: [114488, 6557], bow: [1103897, 3154], orb: [132104, 10841], crit: [144145, 2699],
    miss: [148044, 2552], heal: [151796, 11052], wall: [164048, 9661], stun: [174909, 8465],
    break: [184574, 20497], die: [206271, 9263], fall: [216734, 25489], down: [243423, 14409],
    rise: [259032, 19697], cast: [279929, 5939], cast3: [287068, 19944], item: [308212, 6565],
    rare: [315977, 34791], level: [351968, 10786], boss: [363954, 32738], win: [397892, 38876],
    wipe: [437968, 29388], floor: [468556, 12103], glint: [481859, 8895], tap: [491954, 1641],
    back: [494795, 2376], ok: [498371, 6655], no: [506226, 5001], node: [512427, 7573],
    limit: [521200, 47705], clang: [570105, 4935], hum: [576240, 27118], door0: [604558, 5984],
    door1: [611742, 12429], door2: [625371, 14159], door3: [640730, 15474], door4: [657404, 47318],
    door5: [705922, 43609], door6: [750731, 40521], fist: [792452, 3438], boot: [797090, 6413],
    shards: [804703, 9875], servo: [815778, 30156], clasp: [847134, 11036], salvage: [859370, 10276],
    draw: [870846, 15731], arc: [887777, 2966], frost: [891943, 9025], flare: [902168, 9344],
    latch: [912712, 6835], unclip: [920747, 14841], exit: [936788, 18479], trade: [956467, 8302],
    furnace: [965969, 20039], surge: [987208, 18720], glacier: [1007128, 11536], shatter: [1019864, 19947],
    arrival: [1041011, 34175], punch2: [1076386, 12749], kick2: [1090335, 7414], wind: [1098949, 3748]
  };
  const buttons = new Set(['tap','back','ok','no','node','clang','clasp','unclip','trade','salvage']);
  const regular = new Set(['swing','wind','cut','blunt','stab','pop','art','gun','bow','orb','miss','crit','die','boot','fist']);
  const focus = new Set(['boss','rare','limit','break','win','wipe','fall','level','servo','shatter','arrival']);
  const variants = { fist: 'punch2', boot: 'kick2' };
  const impact = new Set(['cut2','stab2','blunt2','art2','pop2','flare','arc','frost','boom','furnace','surge','glacier']);
  let nextHit = 0, nextSkill = 0;
  const cache = new Map(), voices = new Set(), last = new Map(), positions = new Map();
  let ac, music, effects, duck, bank, loading, current, pending, firstTap;
  let area = '', boss = false, hidden = false, bgm = .35, se = .45;
  const clip = v => Math.max(0, Math.min(1, v));
  const gain = (param, v, time = .03) => param.setTargetAtTime(v, ac.currentTime, time);
  async function bytes(file, signal) {
    const r = await fetch('sound/' + file, {signal, credentials:'omit'});
    if (!r.ok) throw Error(file);
    return r.arrayBuffer();
  }
  function warm() {
    if (!se || bank || loading || hidden) return;
    loading = bytes('fx.wav').catch(() => null);
    if (ac) unpack();
  }
  async function unpack() {
    const data = await loading;
    if (!data) { loading = null; return; }
    try { bank = await ac.decodeAudioData(data); }
    catch { bank = null; }
    loading = null;
    flushTap();
  }
  function flushTap() {
    if (!bank || ac.state !== 'running') return;
    const tap = firstTap;
    firstTap = null;
    if (bank && tap && performance.now() - tap.at < 240) N.play(...tap.args);
  }
  function stop(fade) {
    if (!current) return;
    const {src, key, level, start} = current, now = ac.currentTime;
    positions.set(key, (now - start) % periods[key]);
    gain(level.gain, 0, fade / 5);
    src.stop(now + fade);
    current = null;
  }
  function join(buffer, seconds) {
    // MP3の圧縮誤差を境界の直前で吸収し、次の標本へ波形を連続させる。
    const sr = buffer.sampleRate, i = Math.round(.25*sr), j = Math.round((.25+seconds)*sr);
    const width = Math.round(.035*sr);
    if (j > buffer.length) throw Error('short audio');
    for (let ch=0; ch<buffer.numberOfChannels; ch++) {
      const x = buffer.getChannelData(ch);
      for (let k=1; k<=width; k++) {
        const a = (1 + Math.cos(Math.PI*k/width))*.5;
        x[j-k] += (x[i-k] - x[j-k])*a;
      }
    }
  }
  function start(key, buffer) {
    const src = ac.createBufferSource(), level = ac.createGain();
    const now = ac.currentTime, pos = positions.get(key) || 0, fade = boss ? .32 : .72;
    stop(fade);
    src.buffer = buffer;
    src.loop = true;
    src.loopStart = .25;
    src.loopEnd = .25 + periods[key];
    src.connect(level).connect(music);
    level.gain.value = 0;
    gain(level.gain, trim[key] || 1, fade / 3);
    src.start(now, .25 + pos);
    current = {src, key, level, start: now - pos};
  }
  function sync() {
    if (!ac || hidden || ac.state !== 'running') return;
    flushTap();
    const key = bgm && (boss ? bossTracks[window.SL.D?.land?.[area]?.boss] || 'boss' : tracks[area]);
    if (pending && pending.key !== key) { pending.abort.abort(); pending = null; }
    if (!key) { stop(.12); return; }
    if (current?.key === key || pending) return;
    if (cache.has(key)) { start(key, cache.get(key)); return; }
    const job = pending = {key, abort:new AbortController()};
    bytes(key + '.mp3', job.abort.signal).then(a => ac.decodeAudioData(a)).then(buf => {
      if (pending !== job) return;
      join(buf,periods[key]);
      cache.set(key, buf);
      for (const old of cache.keys()) if (old !== key && old !== current?.key) cache.delete(old);
      pending = null;
      sync();
    }).catch(() => {
      if (pending === job) { pending = null; stop(.4); }
    });
  }
  N.play = (n, v = .6, pan = 0) => {
    if (!ac || !se || hidden || !Object.hasOwn(cuts,n)) return;
    const button = buttons.has(n), light = regular.has(n), main = focus.has(n) || n.startsWith('door');
    if (!bank || ac.state !== 'running') {
      if (button) firstTap = {at:performance.now(), args:[n,v,pan]};
      return;
    }
    const now = ac.currentTime, rank = main || button ? 2 : light ? 0 : 1;
    // 多人数の一斉攻撃は音の種類をまたいで間引き、操作・盾割り用の枠を残す。
    if ((light && now < nextHit) || (impact.has(n) && now < nextSkill)) return;
    const gap = button ? .035 : light ? .096 : n === 'shards' ? .42 : n === 'cast' || n === 'cast3' ? .19 : .085;
    if (now - (last.get(n) ?? -1) < gap) return;
    if (voices.size >= (light ? 5 : rank === 1 ? 9 : 12)) {
      const old = [...voices].find(a => a.rank < rank);
      if (!old) return;
      gain(old.gain, 0, .004);
      old.src.stop(now + .02);
      voices.delete(old);
    }
    if (light) nextHit = now + (n === 'swing' || n === 'wind' ? .025 : .048);
    if (impact.has(n)) nextSkill = now + .065;
    last.set(n,now);
    const take = variants[n] && Math.random() < .4 ? variants[n] : n;
    const src = ac.createBufferSource(), level = ac.createGain(), [offset,len] = cuts[take];
    const voice = {src,rank,gain:level.gain};
    src.buffer = bank;
    src.playbackRate.value = light ? .96 + Math.random() * .08 : 1;
    level.gain.value = clip(v) * (light ? .68 : button ? .88 : main ? 1 : .87) / Math.sqrt(1 + voices.size * (main || button ? .085 : .19));
    src.connect(level);
    if (pan && ac.createStereoPanner) {
      const p = ac.createStereoPanner();
      p.pan.value = Math.min(.7,Math.max(-.7,pan));
      level.connect(p).connect(effects);
    } else level.connect(effects);
    voices.add(voice);
    src.onended = () => voices.delete(voice);
    src.start(now,offset/24000,len/24000);
    if (main || n === 'shards') {
      duck.gain.cancelScheduledValues(now);
      gain(duck.gain, 1 - (main ? .27 : .13) * se, .018);
      duck.gain.setTargetAtTime(1,now + .21,.18);
    }
  };
  N.vol = (b,s) => {
    bgm = clip(b); se = clip(s);
    if (ac) {
      gain(music.gain,bgm*bgm*.82);
      gain(effects.gain,se*se*.94);
      sync();
    }
    warm();
  };
  N.init = o => N.vol(o.bgm,o.se);
  N.scene = n => { area = window.SL.D?.land?.[n]?.song || n; boss = false; sync(); };
  N.boss = b => { boss = b; sync(); };
  N.unlock = () => {
    if (hidden) return;
    if (!ac) {
      const A = window.AudioContext || window.webkitAudioContext;
      if (!A) return;
      try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch {}
      try { ac = new A({latencyHint:'interactive'}); } catch { return; }
      music = ac.createGain(); effects = ac.createGain(); duck = ac.createGain();
      const limiter = ac.createDynamicsCompressor();
      limiter.threshold.value = -5; limiter.knee.value = 5; limiter.ratio.value = 16;
      limiter.attack.value = .002; limiter.release.value = .17;
      music.gain.value = bgm*bgm*.82; effects.gain.value = se*se*.94;
      music.connect(duck).connect(limiter); effects.connect(limiter); limiter.connect(ac.destination);
      ac.onstatechange = sync;
      if (loading) unpack();
    }
    warm();
    if (ac.state !== 'running') ac.resume().then(sync).catch(()=>{});
    else sync();
  };
  N.hide = h => {
    hidden = h;
    if (!ac) return;
    if (!h) { N.unlock(); return; }
    firstTap = null;
    for (const a of voices) a.src.stop();
    voices.clear(); last.clear();
    ac.suspend().catch(()=>{});
  };
  N.ctx = () => ac;
  N.names = Object.keys(tracks);
  N.sfx = Object.keys(cuts);
})();
