/* 記録の保存と、引き継ぎ。
   ふだんは端末の中（localStorage）に置く。控えは3つ。10分より古くなった物から、順に入れ替える。
   引き継ぎの文字列は、縮めて（gzip）、合言葉で暗号にした物（PBKDF2-SHA256 60万回 → AES-GCM）。途中で書き換えられた物や、合言葉の違う物は開けない。
   読み込む時は、知っている名前の欄だけを、型と範囲を確かめながら、新しい入れ物へ写す（check）。知らない欄は捨てる */
var Kiroku = (function () {
  'use strict';
  var KEY = 'sloppers.save', BACK = ['sloppers.b1', 'sloppers.b2', 'sloppers.b3'], S = Suuchi, HEAD = 'SLP1.', TURNS = 600000, off = false, tag = Math.random().toString(36).slice(2), lastBack = 0;

  function b64(u) { var s = '', i; for (i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function unb64(s) { s = atob(s.replace(/-/g, '+').replace(/_/g, '/')); var u = new Uint8Array(s.length), i; for (i = 0; i < u.length; i++) u[i] = s.charCodeAt(i); return u; }

  function pack(g) { var o = {}, k; for (k in g) o[k] = g[k]; o.seen = {}; for (k in g.seen) o.seen[k] = b64(g.seen[k]); o.saved = Date.now(); return JSON.stringify(o); }

  /* ===== 確かめながら写す ===== */
  function check(o) {
    if (!o || typeof o !== 'object' || Array.isArray(o) || o.v !== 1) throw Error('形が違います'); var g = Sodachi.fresh(), k;
    function own(x, k) { return Object.prototype.hasOwnProperty.call(x, k); }
    function num(v, lo, hi, d) { return typeof v === 'number' && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d; } function int(v, lo, hi, d) { return Math.floor(num(v, lo, hi, d)); }
    function list(a, n, lo, hi) { var r = [], i; for (i = 0; i < n; i++) r.push(Array.isArray(a) ? int(a[i], lo, hi, lo) : lo); return r; } var BIG = 1e300, FAR = 200000;
    function spot(a, d) { return Array.isArray(a) && a.length === 2 && typeof a[0] === 'number' && typeof a[1] === 'number' && isFinite(a[0]) && isFinite(a[1]) ? [int(a[0], -FAR, FAR, 0), int(a[1], -FAR, FAR, 0)] : d; }
    g.t = num(o.t, 0, 1e12, 0); g.born = num(o.born, 0, 1e15, 0); g.money = num(o.money, 0, BIG, 0); ['stone', 'scroll', 'mark'].forEach(function (k) { g[k] = int(o[k], 0, 1e15, 0); }); g.mats = list(o.mats, 12, 0, 1e15); g.slots = int(o.slots, 4, 8, 4);
    g.heroes = {}; S.HERO.forEach(function (H) { var h = o.heroes && own(o.heroes, H.id) && o.heroes[H.id]; if (!h || typeof h !== 'object') return; var q = Sodachi.hero(); q.r = int(h.r, 0, S.MAXR, 0); q.lv = int(h.lv, 1, S.CAP + S.STEP * q.r, 1); q.xp = num(h.xp, 0, BIG, 0); q.b = int(h.b, 0, S.BREAK, 0); q.s = int(h.s, 0, 1e12, 0); q.sk = list(h.sk, 6, 1, S.SKILL); q.bd = list(h.bd, 3, 0, 13); q.solo = int(h.solo, 0, 100000, 0); g.heroes[H.id] = q; });
    S.START.forEach(function (id) { if (!g.heroes[id]) g.heroes[id] = Sodachi.hero(); }); var seen = {}; g.team = (Array.isArray(o.team) ? o.team : []).filter(function (id) { if (typeof id !== 'string' || !own(g.heroes, id) || seen[id]) return false; return seen[id] = true; }).slice(0, g.slots); if (!g.team.length) g.team = S.START.slice();
    var p = o.pull || {}; g.pull = { n: int(p.n, 0, 1e12, 0), dry: int(p.dry, 0, 79, 0), pick: int(p.pick, 0, 299, 0), picks: int(p.picks, 0, 1e9, 0), seed: int(p.seed, 0, 4294967295, 1) >>> 0 };
    g.at = spot(o.at, g.at); g.camp = spot(o.camp, g.camp); g.goal = o.goal ? spot(o.goal, null) : null; g.camps = (Array.isArray(o.camps) ? o.camps.slice(0, 400) : []).map(function (c) { return spot(c, null); }).filter(Boolean); if (!g.camps.length) g.camps = [[Chiri.start.i, Chiri.start.j]]; g.ease = num(o.ease, 1, 100000, 1); g.off = num(o.off, -40, 20, -1);
    var n = 0; if (o.seen && typeof o.seen === 'object') for (k in o.seen) if (own(o.seen, k) && /^-?\d{1,5},-?\d{1,5}$/.test(k) && typeof o.seen[k] === 'string' && o.seen[k].length < 200 && n++ < 4000) { try { var u = unb64(o.seen[k]); if (u.length === 128) g.seen[k] = u; } catch (e) { } }
    g.bosses = list(o.bosses, 12, 0, 1e12); g.marks = list(o.marks, 12, 0, 7); g.lands = list(o.lands, 12, 0, 1e12); g.dex = list(o.dex, S.FOES.length, 0, 1e15); g.tower = { best: int(o.tower && o.tower.best, 0, 1e7, 0) }; for (k in g.count) g.count[k] = num(o.count && own(o.count, k) ? o.count[k] : 0, 0, 1e15, 0);
    Sodachi.DOORS.forEach(function (d) { if (o.feat && own(o.feat, 'd_' + d.id) && o.feat['d_' + d.id]) g.feat['d_' + d.id] = 1; }); Sodachi.FEATS.forEach(function (f) { if (o.feat && own(o.feat, f.id)) g.feat[f.id] = int(o.feat[f.id], 0, 5000, 0); }); g.saved = num(o.saved, 0, 1e15, 0); return g;
  }

  /* ===== 端末の中 ===== */
  function read(k) { try { var s = localStorage.getItem(k); return s ? check(JSON.parse(s)) : null; } catch (e) { return null; } }
  function load() { var g = read(KEY); if (g) return g; for (var i = 0; i < 3; i++) { var b = backups()[i]; if (b) return b.g; } return null; }
  function backups() { return BACK.map(function (k) { var g = read(k); return g && { key: k, g: g }; }).filter(Boolean).sort(function (a, b) { return b.g.saved - a.g.saved; }); }
  function save() {
    if (off || !Sodachi.G) return false; try {
      var s = pack(Sodachi.G); localStorage.setItem(KEY, s); if (Date.now() - lastBack > 600000) { lastBack = Date.now(); var old = null; BACK.forEach(function (k) { var g = null; try { g = JSON.parse(localStorage.getItem(k)); } catch (e) { } var t = g && g.saved || 0; if (!old || t < old.t) old = { k: k, t: t }; }); if (Date.now() - old.t > 600000) localStorage.setItem(old.k, s); } return true;
    } catch (e) { console.warn('記録を残せませんでした', e.name); return false; }
  }
  /* 今の記録を控えてから、入れ替える。呼んだ後は、画面を開き直す */
  function swap(g) { var s = localStorage.getItem(KEY); try { if (s) localStorage.setItem(BACK[2], s); localStorage.setItem(KEY, pack(g)); off = true; return true; } catch (e) { return false; } }
  function stop() { off = true; }
  /* 同じ記録を、2つの画面で同時に進めないようにする。後から開いた方だけが続く */
  function alone(fn) { try { localStorage.setItem('sloppers.live', tag); } catch (e) { return; } window.addEventListener('storage', function (e) { if (e.key === 'sloppers.live' && e.newValue !== tag) { off = true; fn(); } }); }

  /* ===== 引き継ぎ ===== */
  function squeeze(u, Type) { return new Response(new Blob([u]).stream().pipeThrough(new Type('gzip'))).arrayBuffer().then(function (b) { return new Uint8Array(b); }); }
  function key(pass, salt) { return crypto.subtle.importKey('raw', new TextEncoder().encode(pass.normalize('NFKC')), 'PBKDF2', false, ['deriveKey']).then(function (k) { return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: salt, iterations: TURNS }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); }); }
  function give(pass) {
    var raw = new TextEncoder().encode(pack(Sodachi.G)), salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), z = window.CompressionStream;
    return (z ? squeeze(raw, CompressionStream) : Promise.resolve(raw)).then(function (d) { var u = new Uint8Array(d.length + 1); u[0] = z ? 1 : 0; u.set(d, 1); return key(pass, salt).then(function (k) { return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv, additionalData: new TextEncoder().encode(HEAD) }, k, u); }); }).then(function (c) { c = new Uint8Array(c); var o = new Uint8Array(28 + c.length); o.set(salt); o.set(iv, 16); o.set(c, 28); return HEAD + b64(o); });
  }
  function take(text, pass) {
    text = String(text).replace(/\s+/g, ''); if (text.length > 4e6) return Promise.reject(Error('文字列が長すぎます。')); if (text.indexOf(HEAD) !== 0) return Promise.reject(Error('引き継ぎの文字列ではありません。先頭から全部写っているか、確かめてください。')); var u; try { u = unb64(text.slice(HEAD.length)); } catch (e) { return Promise.reject(Error('文字列が途中で欠けています。')); } if (u.length < 60) return Promise.reject(Error('文字列が途中で欠けています。'));
    return key(pass, u.slice(0, 16)).then(function (k) { return crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(16, 28), additionalData: new TextEncoder().encode(HEAD) }, k, u.slice(28)); }).then(function (p) { p = new Uint8Array(p); var d = p.subarray(1); if (p[0] === 1) { if (!window.DecompressionStream) throw Error('old'); return squeeze(d, DecompressionStream); } return d; }, function () { throw Error('合言葉が違うか、文字列が途中で欠けています。'); })
      .then(function (d) { if (d.length > 2e7) throw Error('大きすぎます'); return check(JSON.parse(new TextDecoder().decode(d))); }).catch(function (e) { throw Error(/合言葉|文字列/.test(e.message) ? e.message : e.message === 'old' ? 'この端末では開けません。OSを新しくしてから、もう一度試してください。' : '記録の中身を読み取れませんでした。'); });
  }
  return { load: load, save: save, backups: backups, swap: swap, stop: stop, alone: alone, give: give, take: take, check: check, pack: pack };
})();
