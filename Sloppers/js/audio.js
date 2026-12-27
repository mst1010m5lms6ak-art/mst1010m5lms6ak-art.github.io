/* Sloppers / Sound 2.2.0 — BGM6パック統合(39曲無劣化)＋SE 4:1適応ADPCM圧縮。公開API契約維持。 */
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
  const bossTracks = { raigou: 'boss', hachiro: 'boss', douran: 'boss', octo: 'boss', veruda: 'stitch', yuranagi: 'stitch', gantetsu: 'iron', sekkan: 'iron', meguri: 'iron', hokorobi: 'stitch' };
  // 39曲のBGMパック索引: [bgm{p}.pak, byteOffset, byteLength]
  const packs = {
    canal:[0,0,692540], ekimae:[0,692540,710684], okujou:[0,1403224,611396], grove:[0,2014620,600308],
    yokocho:[0,2614928,710684], drone:[0,3325612,599300], boss:[0,3924912,706652],
    night:[1,0,678932], kanban:[1,678932,681452], suisou:[1,1360384,644660], candy:[1,2005044,680444],
    jihanki:[1,2685488,632564], densan:[1,3318052,638108], iron:[1,3956160,905732],
    mill:[2,0,715724], kanjou:[2,715724,669860], yuuen:[2,1385584,656252], danchi:[2,2041836,527732],
    snow:[2,2569568,657260], onshitsu:[2,3226828,693044], stitch:[2,3919872,865916],
    kuukou:[3,0,592748], sand:[3,592748,652724], taiyou:[3,1245472,653228], kaitai:[3,1898700,700100],
    memory:[3,2598800,564524], denwa:[3,3163324,711692],
    kanchou:[4,0,645164], reef:[4,645164,698588], shiokumi:[4,1343752,736388], ichiba:[4,2080140,685484],
    orbit:[4,2765624,696068], lift:[4,3461692,717740],
    kouku:[5,0,740420], road:[5,740420,737396], mokei:[5,1477816,672380], kenpin:[5,2150196,687500],
    bamboo:[5,2837696,654236], hakushi:[5,3491932,666332]
  };
  // MP3を復号して測った音量の補正値と、前後250msの余白を含めない周期（秒）。
  const trim = {
    canal: 1.0965, ekimae: 1.0965, okujou: 1.122, grove: 1.0715,
    yokocho: 1.0965, drone: 1.1092, night: 1.0965, kanban: 1.135,
    suisou: 1.0715, candy: 1.0839, jihanki: 1.0715, densan: 1.0839,
    mill: 1.0715, kanjou: 1.0839, yuuen: 1.0715, danchi: 1.135,
    snow: 1.0593, onshitsu: 1.0839, kuukou: 1.122, sand: 1.0965,
    taiyou: 1.1482, kaitai: 1.0965, memory: 1.0965, denwa: 1.0839,
    kanchou: 1.122, reef: 1.0839, shiokumi: 1.0965, ichiba: 1.0839,
    orbit: 1.0715, lift: 1.0839, kouku: 1.122, road: 1.0965,
    mokei: 1.135, kenpin: 1.0715, bamboo: 1.0839, hakushi: 1.1092,
    boss: 1.0965, iron: 1.0715, stitch: 1.0965
  };
  const periods = {
    canal: 48.867375, ekimae: 50.163979, okujou: 43.094354, grove: 42.287917,
    yokocho: 50.178021, drone: 42.203375, night: 47.888, kanban: 48.094167,
    suisou: 45.447688, candy: 48.005729, jihanki: 44.589354, densan: 44.993646,
    mill: 50.526083, kanjou: 47.261729, yuuen: 46.285646, danchi: 37.091062,
    snow: 46.344729, onshitsu: 48.913688, kuukou: 41.739146, sand: 46.030354,
    taiyou: 46.079937, kaitai: 49.412562, memory: 39.736167, denwa: 50.235833,
    kanchou: 45.475667, reef: 49.2995, shiokumi: 51.99925, ichiba: 48.386729,
    orbit: 49.130604, lift: 50.687604, kouku: 52.303438, road: 52.07825,
    mokei: 47.426812, kenpin: 48.525354, bamboo: 46.144667, hakushi: 47.0,
    boss: 49.870125, iron: 64.117396, stitch: 61.261354
  };
  // fx.wav は24kHzモノラル。開始サンプルと長さ。latch は召喚の封を解く音。
  const cuts = {
    wind: [720, 3840], swing: [5280, 4320], fist: [10320, 4560], punch2: [15600, 5040],
    boot: [21360, 6960], kick2: [29040, 5760], cut: [35520, 7440], blunt: [43680, 6000],
    stab: [50400, 5760], pop: [56880, 4800], art: [62400, 6240], gun: [69360, 6960],
    bow: [77040, 5040], orb: [82800, 5760], miss: [89280, 4560], crit: [94560, 5280],
    cut2: [100560, 12480], blunt2: [113760, 11520], stab2: [126000, 10800], pop2: [137520, 10800],
    art2: [149040, 12960], flare: [162720, 10560], arc: [174000, 8640], frost: [183360, 12240],
    boom: [196320, 19920], furnace: [216960, 22800], glacier: [240480, 21840], surge: [263040, 20640],
    cast: [284400, 6240], cast3: [291360, 20160], heal: [312240, 14880], wall: [327840, 10080],
    stun: [338640, 10080], shards: [349440, 11280], shatter: [361440, 23520], die: [385680, 8160],
    fall: [394560, 26400], down: [421680, 18000], rise: [440400, 20640], boss: [461760, 29040],
    servo: [491520, 31680], win: [523920, 45840], wipe: [570480, 30000], item: [601200, 5520],
    rare: [607440, 32160], level: [640320, 17280], floor: [658320, 24960], glint: [684000, 10080],
    tap: [694800, 2376], back: [697896, 3600], ok: [702216, 5040], no: [707976, 5040],
    node: [713736, 7920], limit: [722376, 48720], clang: [771816, 7200], clasp: [779736, 3840],
    unclip: [784296, 5520], trade: [790536, 9840], salvage: [801096, 11520], hum: [820296, 26880],
    draw: [847896, 9600], arrival: [858216, 22560], door0: [881496, 8400], door1: [890616, 11280],
    door2: [902616, 14880], door3: [918216, 22320], door4: [941256, 32160], door5: [974136, 37920],
    door6: [1012776, 49200], latch: [813336, 6240]
  };
const buttons = new Set(['tap','back','ok','no','node','clang','clasp','unclip','trade','salvage']);
  const windup = new Set(['wind','swing','bow','gun','orb','miss']);
  const hits = new Set(['cut','stab','blunt','pop','art','fist','boot']);
  const skills = new Set(['cut2','stab2','blunt2','art2','pop2','arc','flare','frost']);
  const heavy = new Set(['boom','furnace','surge','glacier','cast3']);
  const focus = new Set(['boss','servo','rare','limit','shards','shatter','win','wipe','fall','arrival']);
  const variants = { fist: 'punch2', boot: 'kick2' };
  const voices = new Set(), last = new Map(), cache = new Map(), positions = new Map(), packBufs = new Map();
  const clip = x => Math.max(0, Math.min(1, Number(x) || 0));
  let ac, music, duck, effects, battle, bank, loading, firstTap, current, pending;
  let bgm = 0, se = 0, hidden = false, area, boss = false;
  function gain(p, value, time = .012) {
    const now = ac.currentTime;
    p.cancelScheduledValues(now);
    p.setTargetAtTime(value, now, time);
  }
  async function read(file, signal) {
    const r = await fetch('sound/' + file, {signal});
    if (!r.ok) throw Error(file);
    return r.arrayBuffer();
  }
  async function readTrack(key, signal) {
    const p = packs[key];
    if (!p) throw Error(key);
    let buf = packBufs.get(p[0]);
    if (!buf) {
      buf = await read('bgm' + p[0] + '.pak', signal);
      if (packBufs.size >= 2) {
        const old = packBufs.keys().next().value;
        if (old !== undefined) packBufs.delete(old);
      }
      packBufs.set(p[0], buf);
    }
    return buf.slice(p[1], p[1] + p[2]);
  }
  // 4:1適応予測ブロックADPCM (fx.adp) を直接 AudioBuffer へ展開する（誤差累積なし・0サンプルずれ）。
  function decodeAdp(ab) {
    const dv = new DataView(ab), u8 = new Uint8Array(ab);
    const total = dv.getUint32(0, true), sr = dv.getUint32(4, true), blk = dv.getUint16(8, true);
    const b = ac.createBuffer(1, total, sr), ch = b.getChannelData(0);
    let pos = 12, p1 = 0, p2 = 0, out = 0;
    while (out < total) {
      const len = Math.min(blk, total - out);
      const hdr = u8[pos] | (u8[pos + 1] << 8); pos += 2;
      const filt = hdr & 3, sc = hdr >> 2;
      for (let i = 0; i < len; i++) {
        const byte = u8[pos + (i >> 1)];
        const nib = (i & 1) ? (byte >> 4) : (byte & 15);
        const v = nib >= 8 ? nib - 16 : nib;
        const pr = filt === 0 ? 0 : filt === 1 ? p1 : filt === 2 ? ((p1 * 15 - p2 * 7) >> 3) : ((p1 * 3) >> 2);
        let rec = pr + v * sc;
        if (rec > 32767) rec = 32767; else if (rec < -32768) rec = -32768;
        ch[out++] = rec / 32768;
        p2 = p1; p1 = rec;
      }
      pos += (len + 1) >> 1;
    }
    return b;
  }
  function flushTap() {
    if (!bank || ac.state !== 'running' || !firstTap) return;
    const tap = firstTap;
    firstTap = null;
    if (performance.now() - tap.time < 300) N.play(...tap.args);
  }
  function warm() {
    if (hidden || !se || bank) return;
    if (!loading) loading = read('fx.adp').catch(() => { loading = null; });
    if (!ac || loading.decoding) return;
    loading.decoding = true;
    loading.then(data => data && decodeAdp(data)).then(b => {
      if (b) { bank = b; loading = null; flushTap(); }
    }).catch(() => { loading = null; });
  }

  // ループ前後の同じ音を短く混ぜ、MP3の境界で波形が飛ばないようにする。
  function join(buffer, seconds) {
    const rate = buffer.sampleRate, a = Math.round(rate * .25), b = a + Math.round(rate * seconds);
    const len = Math.min(a, Math.round(.035 * rate));
    if (b > buffer.length) throw Error('loop');
    for (let c = 0; c < buffer.numberOfChannels; c++) {
      const v = buffer.getChannelData(c);
      for (let i = 0; i < len; i++) {
        const t = .5 - .5 * Math.cos(Math.PI * i / len);
        v[b-len+i] += (v[a-len+i] - v[b-len+i]) * t;
      }
    }
    return buffer;
  }
  function fadeOut() {
    if (!current) return;
    const {key, src, level, start} = current, now = ac.currentTime;
    positions.set(key, (now - start) % periods[key]);
    gain(level.gain, 0, .072);
    src.stop(now + .39);
    current = null;
  }
  function startTrack(key, buffer) {
    fadeOut();
    const src = ac.createBufferSource(), level = ac.createGain(), now = ac.currentTime;
    const pos = boss ? 0 : positions.get(key) || 0;
    src.buffer = buffer;
    src.loop = true;
    src.loopStart = .25;
    src.loopEnd = .25 + periods[key];
    src.connect(level).connect(music);
    level.gain.value = 0;
    gain(level.gain, trim[key], boss ? .05 : .105);
    src.start(now, .25 + pos);
    current = {key, src, level, start: now - pos};
  }
  function sync() {
    if (!ac || hidden || ac.state !== 'running') return;
    flushTap();
    const key = bgm && (boss ? bossTracks[window.SL.app?.W?.boss?.id || window.SL.D?.land?.[area]?.boss] || 'boss' : tracks[area]);
    if (pending && pending.key !== key) { pending.abort.abort(); pending = null; }
    if (!key) { fadeOut(); return; }
    if (pending || current?.key === key) return;
    if (cache.has(key)) { startTrack(key, cache.get(key)); return; }
    const job = pending = {key, abort: new AbortController()};
    readTrack(key, job.abort.signal).then(data => pending === job && ac.decodeAudioData(data)).then(buffer => {
      if (pending !== job || !buffer) return;
      join(buffer, periods[key]);
      if (cache.size >= 2) for (const k of cache.keys()) {
        if (k !== current?.key) { cache.delete(k); break; }
      }
      cache.set(key, buffer);
      pending = null;
      sync();
    }).catch(() => { if (pending === job) pending = null; });
  }

  // 重要音の直前に鳴っていた戦闘音も抑える。通常攻撃では曲を揺らさない。
  function dip(bus, depth, hold) {
    const now = ac.currentTime;
    if (bus.until > now) {
      depth = Math.min(depth, bus.depth);
      hold = Math.max(hold, bus.until - now);
    }
    bus.until = now + hold;
    bus.depth = depth;
    gain(bus.gain, depth, .008);
    bus.gain.setTargetAtTime(1, bus.until, .105);
  }
  N.play = (n, v = .55, pan = 0) => {
    if (!se || hidden || !Object.hasOwn(cuts,n) || !(v > 0)) return;
    const button = buttons.has(n);
    if (!bank || ac?.state !== 'running') {
      if (button) firstTap = {time:performance.now(), args:[n,v,pan]};
      return;
    }
    const now = ac.currentTime, summon = n.startsWith('door') || n === 'arrival';
    const lead = focus.has(n) || summon, big = heavy.has(n);
    const wind = windup.has(n), hit = hits.has(n), skill = skills.has(n);
    const group = wind ? 'start' : hit ? 'hit' : skill ? 'skill' : big && n !== 'cast3' ? 'heavy' : n;
    const rank = button || lead ? 4 : big ? 3 : hit || skill || n === 'crit' ? 2 : wind ? 0 : 1;
    const gap = wind ? .115 : hit ? .069 : skill ? .087 : button ? .032 :
      n === 'shards' ? .39 : n === 'cast' || n === 'cast3' ? .25 : big ? .13 : .094;
    if (now - (last.get(group) ?? -1) < gap) return;
    if (voices.size >= [4,6,8,10,12][rank]) {
      let victim;
      for (const a of voices) if (a.rank < (victim?.rank ?? rank)) victim = a;
      if (!victim) return;
      gain(victim.gain, 0, .003);
      victim.src.stop(now + .016);
      voices.delete(victim);
    }
    last.set(group, now);
    const alt = variants[n];
    if (alt) last.set(alt, !last.get(alt));
    const [offset, count] = cuts[alt && last.get(alt) ? alt : n];
    const src = ac.createBufferSource(), level = ac.createGain(), voice = {rank,src,gain:level.gain};
    const rate = hit || wind || skill || n === 'die' ? .955 + Math.random() * .09 : 1;
    src.buffer = bank;
    src.playbackRate.value = rate;
    const target = button || lead || big || n === 'draw' || n === 'latch' || n === 'hum' ? effects : battle;
    // 刺突と通常の盾割りは小型スピーカーで芯が残るよう個別に補う。
    const scale = n === 'stab' ? 1.58 : n === 'shards' ? 1 : wind ? .62 : hit ? 1.08 : button ? .81 : lead ? .85 : n === 'crit' ? .78 : .88;
    level.gain.value = Math.min(1, clip(v) * scale);
    src.connect(level);
    if (pan && ac.createStereoPanner) {
      const p = ac.createStereoPanner();
      p.pan.value = Math.max(-.52, Math.min(.52, pan * .65));
      level.connect(p).connect(target);
    } else level.connect(target);
    voices.add(voice);
    src.onended = () => voices.delete(voice);
    if (lead || big || button) {
      const hold = Math.min(.75,count / 24000 * .57);
      dip(battle, lead ? .48 : button ? .64 : .77, hold);
      if (!button) dip(duck, 1 - (lead ? .49 : .30) * Math.min(1,se/.38), hold);
    }
    src.start(now, offset / 24000, count / 24000);
  };
  N.vol = (b,s) => {
    bgm = clip(b); se = clip(s);
    if (ac) {
      gain(music.gain, bgm*bgm*.70);
      gain(effects.gain, se*se*.94);
      if (!se) { gain(duck.gain, 1); duck.until = 0; firstTap = null; }
      sync();
    }
    warm();
  };
  N.init = o => N.vol(o.bgm,o.se);
  N.scene = n => { area = window.SL.D?.land?.[n]?.song || n; boss = false; sync(); };
  N.boss = b => { boss = !!b; sync(); };
  N.unlock = () => {
    if (hidden) return;
    if (!ac) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      try { ac = new Audio({latencyHint:'interactive'}); } catch { return; }
      const master = ac.createDynamicsCompressor();
      master.threshold.value = -7; master.knee.value = 6; master.ratio.value = 16;
      master.attack.value = .002; master.release.value = .16;
      master.connect(ac.destination);
      music = ac.createGain(); duck = ac.createGain();
      effects = ac.createGain(); battle = ac.createGain();
      music.connect(duck).connect(master);
      battle.connect(effects).connect(master);
      music.gain.value = bgm*bgm*.70;
      effects.gain.value = se*se*.94;
      ac.onstatechange = sync;
      N.vol(bgm,se);
    }
    if (ac.state !== 'running') ac.resume().then(sync).catch(() => {});
    warm();
    sync();
  };
  N.hide = h => {
    hidden = !!h;
    if (!ac) return;
    if (hidden) {
      firstTap = null;
      if (pending) { pending.abort.abort(); pending = null; }
      ac.suspend().catch(() => {});
    } else N.unlock();
  };
})();
