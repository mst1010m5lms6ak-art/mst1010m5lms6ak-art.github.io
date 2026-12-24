'use strict';
/* ===== 保存と引き継ぎ。端末内は抜き出せない鍵で暗号化し、2世代を交互に残す =====
   同じ配信元の別ゲームとぶつからないよう、名前は必ず NAME を付ける */
(() => {
  const S = SLP, { G, clamp } = S, NAME = 'sloppers-rpg-1', C = globalThis.crypto && crypto.subtle;
  const enc = new TextEncoder(), dec = new TextDecoder();

  /* ---------- 検査。知っている項目だけを型と範囲を確かめて写す ---------- */
  const int = (v, a, b, d = a) => typeof v === 'number' && Number.isFinite(v) ? clamp(Math.floor(v), a, b) : d;
  const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, arr = v => Array.isArray(v) ? v : [], own = (o, k) => Object.prototype.hasOwnProperty.call(o, k) ? o[k] : undefined;
  const BIG = 1e15;
  const check = raw => {
    if (!raw || typeof raw !== 'object' || raw.v !== 1) return null; const d = G.fresh(), r = raw;
    d.coin = int(r.coin, 0, BIG); d.stone = int(r.stone, 0, 1e9); d.steel = int(r.steel, 0, 1e12); d.core = int(r.core, 0, 1e9); d.pulls = int(r.pulls, 0, 1e9); d.hint = int(r.hint, 0, 999);
    for (const k in d.tk) d.tk[k] = int(own(obj(r.tk), k), 0, 1e9);
    for (const e of S.EVENTS) { const x = obj(own(obj(r.ev), e.id)), o = d.ev[e.id]; o.c = int(x.c, 0, 1e9); o.t = Math.max(o.c, int(x.t, 0, 1e12)); o.k = int(x.k, 0, 1e6); }
    /* 以前の祭り札は、大鍋祭りの通貨として引き継ぐ */
    if (!r.ev) d.ev.feast.c = d.ev.feast.t = int(own(obj(r.tk), 'feast'), 0, 1e9);
    d.tips = [...new Set(arr(r.tips).filter(t => Number.isInteger(t) && S.TIPS[t]))]; d.foes = [...new Set(arr(r.foes).filter(f => typeof f === 'string' && own(S.FOES, f)))]; d.sets = [...new Set(arr(r.sets).filter(f => typeof f === 'string' && own(S.SMAP, f)))];
    const gs = obj(r.gear); let top = 0, cnt = 0;
    for (const k of Object.keys(gs)) {
      const id = Number(k), g = obj(gs[k]); if (!Number.isInteger(id) || id < 1 || id > 1e12 || cnt >= S.GEAR_MAX || typeof g.set !== 'string' || !own(S.SMAP, g.set)) continue; const q = int(g.r, 0, 6), s = int(g.s, 0, 2);
      const a = [], seen = new Set(); for (const e of arr(g.a).slice(0, S.AFFN[q])) { const [n, v] = arr(e); if (typeof n !== 'string' || !S.SLOT_AFF[s].includes(n) || seen.has(n) || typeof v !== 'number' || !Number.isFinite(v)) continue; seen.add(n); a.push([n, clamp(Math.round(v * 10) / 10, 0, S.AFFIX[n][2] * (1 + q * 0.22) + 0.1)]); }
      d.gear[id] = { set: g.set, r: q, s, il: int(g.il, 1, 11000), e: int(g.e, 0, S.ENHMAX), a, lk: g.lk === true, nw: g.nw === true }; top = Math.max(top, id); cnt++;
    }
    d.gid = Math.max(top + 1, int(r.gid, 1, 1e12)); const used = new Set(), ch = obj(r.ch);
    for (const c of S.CHARS) {
      const o = d.ch[c.id], x = obj(own(ch, c.id)); o.got = x.got === true || S.STARTERS.includes(c.id); o.lv = int(x.lv, 1, S.LVMAX); o.xp = typeof x.xp === 'number' && Number.isFinite(x.xp) ? clamp(x.xp, 0, S.need(o.lv)) : 0; o.reb = int(x.reb, 0, 1e6); o.pt = int(x.pt, 0, 1e9); o.tal = [0, 1, 2].map(i => int(arr(x.tal)[i], 0, 1e9)); o.lim = int(x.lim, 0, 5); o.uw = int(x.uw, 0, S.UW_MAX); o.sh = int(x.sh, 0, 1e9); o.tr = [0, 1, 2, 3, 4].map(i => int(arr(x.tr)[i], 0, 1));
      o.eq = [0, 1, 2].map(i => { const g = int(arr(x.eq)[i], 0, 1e12); if (!g || !d.gear[g] || d.gear[g].s !== i || used.has(g)) return 0; used.add(g); return g; });
      const ts = new Set(); o.tips = [0, 1, 2, 3].map(i => { const t = arr(x.tips)[i]; if (!Number.isInteger(t) || !d.tips.includes(t) || ts.has(t) || o.reb < S.TIP_SLOT[i]) return null; ts.add(t); return t; });
    }
    const p = obj(r.prog); d.prog.main = int(p.main, 0, 480); for (const [k, L, m] of [['ev', S.EVENTS, 10], ['dr', S.DRILLS, 10], ['rd', S.RAIDS, 10], ['wb', S.WBS, 99]]) for (const e of L) { const v = int(own(obj(p[k]), e.id), 0, m); if (v) d.prog[k][e.id] = v; }
    d.party = [0, 1, 2, 3].map(i => { const u = new Set(); return [0, 1, 2, 3].map(j => { const id = arr(arr(r.party)[i])[j]; if (typeof id !== 'string' || !own(S.CMAP, id) || !d.ch[id].got || u.has(id)) return null; u.add(id); return id; }); }); d.pi = int(r.pi, 0, 3); if (!d.party[d.pi].some(Boolean)) d.party[d.pi] = S.STARTERS.slice();
    const o = obj(r.opt); /* 周回の初期値を「1回」に変えた。印 lp のない以前のデータは一度だけ戻す */
    d.opt = { loop: o.lp === 1 ? int(o.loop, 0, 2) : 0, lp: 1, bgm: int(o.bgm, 0, 10, 6), se: int(o.se, 0, 10, 7), ad: int(o.ad, -1, 5, -1), wk: int(o.wk, 0, 1) };
    const q = obj(r.last), n = int; if (q.m === 'main') d.last = { m: 'main', t: n(q.t, 0, 3), l: n(q.l, 0, 11), z: n(q.z, 0, 9) }; else if (q.m === 'ar') d.last = { m: 'ar', g: n(q.g, 0, 2), s: n(q.s, 1, 2e9), k: n(q.k, 120, BIG, 400) }; else for (const [k, L] of [['ev', S.EVENTS], ['dr', S.DRILLS], ['rd', S.RAIDS], ['wb', S.WBS]]) if (q.m === k && L.some(e => e.id === q.id)) d.last = { m: k, id: q.id, i: n(q.i, 0, 9) };
    return d;
  };

  /* ---------- 端末への保存 ---------- */
  let db = null, key = null, seq = 0, slot = 0, mode = 'none', stopped = false, lost = null;
  const open = () => new Promise((ok, ng) => { const r = indexedDB.open(NAME, 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => { db = r.result; db.onclose = () => { db = null; }; db.onversionchange = () => { db.close(); db = null; }; ok(db); }; r.onerror = () => ng(r.error); r.onblocked = () => ng(new Error('blocked')); });
  const tx = (m, f) => new Promise((ok, ng) => { const t = db.transaction('kv', m), st = t.objectStore('kv'); let out; f(st, v => { out = v; }, t); t.oncomplete = () => ok(out); t.onerror = t.onabort = () => ng(t.error || new Error('abort')); });
  const get = k => tx('readonly', (s, r) => { const q = s.get(k); q.onsuccess = () => r(q.result); });
  const wait = (p, ms) => Promise.race([p, new Promise((_, ng) => setTimeout(() => ng(new Error('timeout')), ms))]);
  const load = async () => {
    try {
      if (!C || !globalThis.indexedDB) throw new Error('none'); await wait(open(), 4000); key = await get('k');
      if (!key) { const k = await C.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); await tx('readwrite', (s, r) => { const q = s.get('k'); q.onsuccess = () => { if (q.result) r(q.result); else { s.put(k, 'k'); r(k); } }; }).then(v => { key = v; }); }
      mode = 'idb'; const L = [await get('a'), await get('b')].map((x, i) => x && { ...x, i }).filter(Boolean).sort((a, b) => b.n - a.n);
      for (const x of L) try { const d = check(JSON.parse(dec.decode(await C.decrypt({ name: 'AES-GCM', iv: x.iv, additionalData: enc.encode(NAME + x.n) }, key, x.ct)))); if (d) { seq = L[0].n; slot = 1 - x.i; return d; } } catch (e) { }
      if (L.length) { seq = L[0].n; lost = true; }
    } catch (e) {
      mode = 'none'; try { localStorage.setItem(NAME + '-t', '1'); localStorage.removeItem(NAME + '-t'); mode = 'ls'; const t = localStorage.getItem(NAME); if (t) return check(JSON.parse(t)); } catch (e2) { }
    }
    return null;
  };
  let busy = null, dirty = false, timer = 0;
  const write = async () => {
    dirty = false; const text = JSON.stringify(G.d); if (mode === 'ls') { try { localStorage.setItem(NAME, text); } catch (e) { } return; } if (mode !== 'idb') return;
    const n = seq + 1, iv = crypto.getRandomValues(new Uint8Array(12)), ct = await C.encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(NAME + n) }, key, enc.encode(text));
    if (!db) await wait(open(), 4000);
    const ok = await tx('readwrite', (s, r) => { const a = s.get('a'), b = s.get('b'); b.onsuccess = () => { if (Math.max(a.result ? a.result.n : 0, b.result ? b.result.n : 0) > seq) return r(false); s.put({ n, iv, ct }, slot ? 'b' : 'a'); r(true); }; });
    if (!ok) { stopped = true; S.onStale && S.onStale(); return; } seq = n; slot = 1 - slot;
  };
  /* 続けて呼ばれても1つずつ書く */
  const flush = () => { clearTimeout(timer); timer = 0; if (!dirty || stopped) return busy || Promise.resolve(); if (busy) return busy.then(flush); busy = write().catch(() => { db = null; dirty = true; if (!timer) timer = setTimeout(flush, 5000); }).then(() => { busy = null; }); return busy; };
  G.dirty = () => { dirty = true; if (!timer && !stopped) timer = setTimeout(flush, 1500); };
  const wipe = async () => { stopped = true; clearTimeout(timer); await busy; try { if (mode === 'idb') await tx('readwrite', s => { s.delete('a'); s.delete('b'); s.delete('k'); }); else localStorage.removeItem(NAME); } catch (e) { } };

  /* ---------- 引き継ぎ。6桁の番号から鍵を作り、書き換えも見破る ---------- */
  const ITER = 600000, HEAD = 'SLP1.';
  const pipe = async (b, T) => { const r = new Response(new Blob([b]).stream().pipeThrough(T)).body.getReader(), o = []; let n = 0; for (; ;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (n > 2e6) { r.cancel(); throw new Error('big'); } o.push(value); } const u = new Uint8Array(n); let p = 0; for (const x of o) { u.set(x, p); p += x.length; } return u; };
  const b64 = u => { let t = ''; for (let i = 0; i < u.length; i += 8192) t += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const un64 = t => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const pinKey = async (pin, salt, use) => C.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITER }, await C.importKey('raw', enc.encode(NAME + pin), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, [use]);
  const exportCode = async pin => {
    let b = enc.encode(JSON.stringify(G.d)), z = 0; if (typeof CompressionStream !== 'undefined') try { b = await pipe(b, new CompressionStream('deflate-raw')); z = 1; } catch (e) { b = enc.encode(JSON.stringify(G.d)); }
    const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), h = new Uint8Array([1, z]), ct = new Uint8Array(await C.encrypt({ name: 'AES-GCM', iv, additionalData: h }, await pinKey(pin, salt, 'encrypt'), b));
    const o = new Uint8Array(30 + ct.length); o.set(h); o.set(salt, 2); o.set(iv, 18); o.set(ct, 30); return HEAD + b64(o);
  };
  /* 戻り値は検査済みのデータ。だめなら理由を投げる */
  const importCode = async (text, pin) => {
    text = String(text).replace(/\s+/g, ''); if (text.length > 1e6 || !text.startsWith(HEAD) || !/^[\w-]+$/.test(text.slice(5))) throw new Error('引き継ぎ用のデータではありません'); let o; try { o = un64(text.slice(5)); } catch (e) { throw new Error('コードが途中で切れています'); }
    if (o.length < 60 || o[0] !== 1) throw new Error('コードが途中で切れています'); let b; try { b = new Uint8Array(await C.decrypt({ name: 'AES-GCM', iv: o.subarray(18, 30), additionalData: o.subarray(0, 2) }, await pinKey(pin, o.subarray(2, 18), 'decrypt'), o.subarray(30))); } catch (e) { throw new Error('番号が違うか、データが壊れています'); }
    try { if (o[1]) { if (typeof DecompressionStream === 'undefined') throw 0; b = await pipe(b, new DecompressionStream('deflate-raw')); } } catch (e) { throw new Error('この端末では開けません。OSの更新が必要です'); }
    let d = null; try { d = check(JSON.parse(dec.decode(b))); } catch (e) { } if (!d) throw new Error('データを読み込めません'); return d;
  };
  S.save = { load, flush, check, wipe, exportCode, importCode, mark: text => text.startsWith(HEAD), get mode() { return mode; }, get lost() { return lost; }, canMove: !!C };
})();
