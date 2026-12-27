/* 記録の保存と引き継ぎ。端末の中だけで完結し、どこにも送らない
   保存: IndexedDB に二つの置き場を交互に使い、localStorage にも控えを置く。どれも AES-GCM で暗号化する
   引き継ぎ: 合言葉から PBKDF2(SHA-256, 60万回) で鍵を作り、暗号化した一つのファイルにする
   読み込んだ中身は形も範囲も信用せず、check() で組み立て直す */
(function () {
  'use strict';
  const SL = window.SL, D = SL.D, R = SL.R, C = window.crypto && window.crypto.subtle, enc = new TextEncoder(), dec = new TextDecoder(), ST = SL.store = { ok: true };
  const KEYNAME = 'sloppers', LS = 'sloppers.copy'; let db = null, key = null, slot = 0, busy = false, again = false;

  const open = () => new Promise(res => { try { const q = indexedDB.open(KEYNAME, 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onsuccess = () => { db = q.result; db.onversionchange = () => { db.close(); db = null; }; res(true); }; q.onerror = q.onblocked = () => res(false); } catch (e) { res(false); } });
  const get = k => new Promise(res => { if (!db) return res(undefined); try { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result); q.onerror = () => res(undefined); } catch (e) { res(undefined); } });
  const put = (k, v) => new Promise(res => { if (!db) return res(false); try { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = () => res(true); t.onerror = t.onabort = () => res(false); } catch (e) { res(false); } });
  const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); }, unb = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const rand = n => crypto.getRandomValues(new Uint8Array(n)), join = (...a) => { let n = 0; for (const x of a) n += x.length; const o = new Uint8Array(n); n = 0; for (const x of a) { o.set(x, n); n += x.length; } return o; };
  /* 鍵は端末の中で作り、取り出せない形で置く */
  async function ready() { if (key || !C) return; key = await get('key'); if (!key) { key = await C.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); await put('key', key); } }
  const lsKey = async salt => C.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt, info: enc.encode('copy') }, await C.importKey('raw', enc.encode('Sloppers/v1/' + location.origin), 'HKDF', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  const seal = async (k, data) => { const iv = rand(12); return join(iv, new Uint8Array(await C.encrypt({ name: 'AES-GCM', iv }, k, data))); };
  const unseal = async (k, u) => new Uint8Array(await C.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12) }, k, u.slice(12)));

  /* 数の範囲を守らせる */
  const num = (v, lo, hi, d) => typeof v === 'number' && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d === undefined ? lo : d, int = (v, lo, hi, d) => Math.floor(num(v, lo, hi, d)), obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const BIG = 1e30, OLD_HERO = { tama: 'suzu', toto: 'mika', gama: 'tetsu', mimi: 'touma', baru: 'gou', hane: 'yuzu', penta: 'fuyu', hotaru: 'shion', karo: 'sora' };
  ST.check = raw => {
    raw = obj(raw); const S = R.fresh(), now = Date.now(); S.t = num(raw.t, 0, now, now); S.born = num(raw.born, 0, now, now);
    /* 旧版（1.9.1以前）の削除キャラIDは育成状態ごと新IDへ自動移行 */
    const Hraw = obj(raw.heroes), H = Object.assign({}, Hraw);
    for (const oldId in OLD_HERO) { const newId = OLD_HERO[oldId]; if (own(Hraw, oldId) && (!own(H, newId) || (+obj(Hraw[oldId]).l || 0) > (+obj(H[newId]).l || 0))) H[newId] = Hraw[oldId]; }
    S.heroes = {}; for (const id of D.HERO) { if (!own(H, id)) continue; const q = obj(H[id]), h = R.newHero(), r = D.heroes[id].r; h.b = int(q.b, 0, D.rar[r].step); h.l = int(q.l, 1, R.cap(r, h.b)); h.x = num(q.x, 0, R.need(h.l)); h.k = int(q.k, 0, BIG); h.ex = int(q.ex, 0, 11); h.aw = int(q.aw, 0, R.AWMAX); h.n = int(q.n, 1, 1e9, 1); h.s = [0, 1, 2].map(i => int((Array.isArray(q.s) ? q.s : [])[i], 0, 1e9));
      const bd = obj(q.bd); h.bd.n = int(bd.n, 1, 200, 1); const f = Array.isArray(bd.f) ? bd.f : [], c = obj(bd.c); h.bd.f = [0]; for (const i of f) if (Number.isInteger(i) && i > 0 && i < 61 && !h.bd.f.includes(i)) h.bd.f.push(i);
      const B = R.board(id, h.bd.n); for (const i of h.bd.f) if (B[i][0] === 'b') h.bd.c[i] = c[i] === 1 ? 1 : 0; const lim = h.bd.n * 60; for (const k in obj(q.bs)) if (own(D.STAT, k)) h.bs[k] = num(q.bs[k], 0, lim * (k === 'crd' ? 5 : 1.5)); const bm = Array.isArray(q.bm) ? q.bm : []; for (let i = 0; i < 3; i++) for (const k in obj(bm[i])) if (/^(p|q|b|cr|x|d|v)\d{1,3}$|^ct\d{1,2}%?$/.test(k)) h.bm[i][k] = int(bm[i][k], 0, h.bd.n * 3);
      S.heroes[id] = h; h.eqr = obj(q.eq); }
    if (!S.heroes.rolf) S.heroes.rolf = R.newHero();
    const I = obj(raw.items); let mx = 0, cnt = 0; for (const k of Object.keys(I)) { if (cnt >= 400) break; const q = obj(I[k]), id = int(q.id, 1, 1e12, 0); if (!id || S.items[id] || !D.TYPES.includes(q.t) || !own(D.names, q.g)) continue; const r = int(q.r, 0, 6), a = [], sl = D.slotOf(q.t); for (const e of Array.isArray(q.a) ? q.a : []) { if (!Array.isArray(e) || a.length >= r) continue; const f = own(D.affOf, e[0]) && D.affOf[e[0]]; if (!f || !f[5].includes(sl) || a.some(z => z[0] === e[0])) continue; a.push([e[0], Math.round(num(e[1], 0, f[2] + f[4] * r + 0.1) * 10) / 10]); } S.items[id] = { id, t: q.t, g: q.g, l: int(q.l, 1, 1e6), r, a, k: q.k ? 1 : 0 }; mx = Math.max(mx, id); cnt++; }
    S.nid = Math.max(mx + 1, int(raw.nid, 1, 1e12)); const taken = {}; for (const id in S.heroes) { const h = S.heroes[id], e = h.eqr || {}; for (const sl of ['w', 'a', 'c']) { const i = int(e[sl], 0, 1e12); if (i && S.items[i] && !taken[i] && D.slotOf(S.items[i].t) === sl) { h.eq[sl] = i; taken[i] = 1; } } delete h.eqr; }
    const ar = obj(raw.area); for (const l of D.lands) if (own(ar, l.id)) { const q = obj(ar[l.id]); S.area[l.id] = { k: int(q.k, 0, 1e9), n: int(q.n, 0, 1e15), b: int(q.b, 0, 1e9) }; }
    /* 前の版で開いていた編成枠は減らさない。1.9.1 までは主の初討伐の数、もっと前は塔の階で決まっていた */
    const tw = obj(raw.tower), oldTop = int(tw.top, 0, 1e6); const won = D.lands.filter(l => S.area[l.id] && S.area[l.id].b > 0).length; S.seat = own(raw, 'seat') ? int(raw.seat, 4, 10, 4) : 4 + Math.max([3, 7, 12, 18, 24, 29].filter(n => won >= n).length, [10, 30, 70, 150, 300, 500].filter(f => oldTop >= f).length);
    S.party = []; for (const rawId of Array.isArray(raw.party) ? raw.party : []) { const id = OLD_HERO[rawId] || rawId; if (S.heroes[id] && own(S.heroes, id) && !S.party.includes(id) && S.party.length < R.seats(S)) S.party.push(id); } if (!S.party.length) S.party = [Object.keys(S.heroes)[0]];
    S.land = own(D.land, raw.land) ? raw.land : own(D.land, tw.back) ? tw.back : 'sougen'; for (const k of ['money', 'stone', 'scrap', 'pearl']) S[k] = int(raw[k], 0, BIG); for (const k of ['draws', 'ex']) S[k] = int(raw[k], 0, 1e12); S.sure = int(raw.sure, 0, D.SURE);
    const fo = obj(raw.foes); for (const id of D.FOE) if (own(fo, id)) { const q = obj(fo[id]); S.foes[id] = { k: int(q.k, 0, 1e15), t: num(q.t, 0, now, now), lv: int(q.lv, 0, 1e7) }; }
    const ge = obj(raw.gear); for (const g of Object.keys(D.names)) for (const t of D.TYPES) if (own(ge, g + t)) S.gear[g + t] = int(ge[g + t], 1, 7);
    const keRaw = obj(raw.keep), ke = Object.assign({}, keRaw);
    for (const oldId in OLD_HERO) { const newId = OLD_HERO[oldId]; if (own(keRaw, oldId)) ke[newId] = int(ke[newId], 0, BIG) + int(keRaw[oldId], 0, BIG); }
    for (const id of D.HERO) if (own(ke, id) && !S.heroes[id]) (S.keep || (S.keep = {}))[id] = int(ke[id], 0, BIG);
    const st = obj(raw.stat); for (const k in S.stat) S.stat[k] = num(st[k], 0, k === 'best' ? BIG : 1e15); const op = obj(raw.opt); S.opt.bgm = num(op.bgm, 0, 1, 0.35); S.opt.se = num(op.se, 0, 1, 0.45); S.opt.dis = int(op.dis, -1, 6, 1); S.opt.map = int(op.map, 0, 1, 1); if (['pow', 'new', 'rar'].includes(op.sort)) S.opt.sort = op.sort; const dn = obj(raw.done); for (const k of Object.keys(dn).slice(0, 60)) if (/^[a-z0-9]{1,16}$/i.test(k)) S.done[k] = 1; return S;
  };

  ST.init = async () => {
    await open(); if (C) try { await ready(); } catch (e) { key = null; } const cand = []; for (const n of ['a', 'b']) { const u = await get('save' + n); if (!u) continue; try { const t = u.plain ? u.plain : dec.decode(await unseal(key, u)); cand.push([JSON.parse(t), n]); } catch (e) { /* 壊れた置き場は使わない */ } }
    try { const s = localStorage.getItem(LS); if (s) { const u = unb(s); const t = C ? dec.decode(await unseal(await lsKey(u.slice(0, 16)), u.slice(16))) : dec.decode(u); cand.push([JSON.parse(t), 'b']); } } catch (e) { /* 控えも読めない */ }
    if (!cand.length) return null; cand.sort((p, q) => (+q[0].t || 0) - (+p[0].t || 0)); slot = cand[0][1] === 'a' ? 1 : 0; return ST.check(cand[0][0]);
  };
  ST.persist = () => { try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) { /* 断られても続ける */ } };
  ST.save = async S => {
    if (busy) { again = true; return; } busy = true; S.t = Date.now(); const t = JSON.stringify(S); try { let ok = false; if (C && key) ok = await put('save' + 'ab'[slot], await seal(key, enc.encode(t))); else if (!C) ok = await put('save' + 'ab'[slot], { plain: t }); slot ^= 1; ST.ok = ok; try { if (C) { const salt = rand(16); localStorage.setItem(LS, b64(join(salt, await seal(await lsKey(salt), enc.encode(t))))); ST.ok = true; } else { localStorage.setItem(LS, b64(enc.encode(t))); ST.ok = true; } } catch (e) { /* 控えが入らない時は本体だけ */ } } catch (e) { ST.ok = false; }
    busy = false; if (again) { again = false; ST.save(S); }
  };
  ST.wipe = async () => { for (const k of ['savea', 'saveb']) await put(k, null); try { localStorage.removeItem(LS); } catch (e) { /* なし */ } };

  /* ---- 引き継ぎ ---- */
  const MAGIC = enc.encode('SLOPPERS1'), ITER = 600000; ST.can = !!C;
  const LIM = 3e7, passKey = async (p, salt) => C.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITER }, await C.importKey('raw', enc.encode(p.normalize('NFKC')), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  const squeeze = async (u, un) => { const T = un ? window.DecompressionStream : window.CompressionStream; if (!T) return null; /* ふくらみすぎる物は途中でやめる */ const rd = new Blob([u]).stream().pipeThrough(new T('gzip')).getReader(), L = []; let n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; n += value.length; if (n > LIM) { rd.cancel().catch(() => {}); throw new Error('form'); } L.push(value); } return join(...L); };
  ST.pack = async (S, pass) => { S.t = Date.now(); const raw = enc.encode(JSON.stringify(S)), z = await squeeze(raw).catch(() => null), salt = rand(16); return new Blob([MAGIC, new Uint8Array([z ? 1 : 0]), salt, await seal(await passKey(pass, salt), z || raw)], { type: 'application/octet-stream' }); };
  ST.unpack = async (buf, pass) => { const u = new Uint8Array(buf), m = MAGIC.length; if (u.length < m + 45 || u.length > 8e6 || !MAGIC.every((v, i) => u[i] === v)) throw new Error('form'); let d; try { d = await unseal(await passKey(pass, u.slice(m + 1, m + 17)), u.slice(m + 17)); } catch (e) { throw new Error('pass'); } if (u[m] === 1) { d = await squeeze(d, 1); if (!d) throw new Error('old'); } if (d.length > LIM) throw new Error('form'); return ST.check(JSON.parse(dec.decode(d))); };
  ST.send = async blob => { const d = new Date(), z = n => (n < 10 ? '0' : '') + n, name = 'sloppers-' + d.getFullYear() + z(d.getMonth() + 1) + z(d.getDate()) + '.dat', f = new File([blob], name, { type: 'application/octet-stream' }); if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); return 'share'; } catch (e) { if (e && e.name === 'AbortError') return 'stop'; } } const a = document.createElement('a'), url = URL.createObjectURL(blob); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000); return 'file'; };
  /* 同じ記録を二つの画面で同時に動かさない */
  ST.lock = () => new Promise(res => { if (!navigator.locks) return res(true); navigator.locks.request('sloppers', { ifAvailable: true }, l => { if (!l) { res(false); return undefined; } res(true); return new Promise(() => {}); }).catch(() => res(true)); });
})();
