/* 冒険者の共通の骨組み。人ごとの違いは look（頭・胴の点図、布、色）で渡し、武器と動きは arms.js が持つ。
   寸法は輪郭こみで高さ34（笠や角のぶんは上へはみ出してよい）・頭15段・胴7段・腰から下10段。体格は全員同じ。左向き。原点は両足のあいだの地面。
   武器は手前の手で持つ。奥の腕は頭と胴の後ろを通り、役目のない間は胴の陰に置く。歩く・走る・詠唱・拳の構えでは見せる（sf）。骨の長さは変えず、届かない所は届く所で止める。 */
(function (G) {
  'use strict';
  const SL = G.SL, S = Math.sin, C = Math.cos, R = Math.round, PI = Math.PI, mix = (a, b, t) => a + (b - a) * t;
  const ARM = [4.5, 4.3], LEG = [4.6, 4.4];
  /* 奥から手前へ。武器は必ず前腕と拳のあいだに通す（握って見える）。肩より上へ上げたときだけ、三つまとめて頭の手前へ出る */
  const Z = { 後ろの布: 10, 奥の腕: 20, 奥の脚: 30, 乗り物: 35, 手前の布: 38, 手前の脚: 40, 弓: 45, 胴: 50, 蹴る脚: 55, 手前の腕: 58, 低い武器: 60, 手前の拳: 62, 頭: 70, 上げた腕: 78, 上げた武器: 80, 上げた拳: 90 };

  /* 二つ折れの関節。根元 a から b へ。[曲がり目, 届いた先] を返す。k は曲がる側 */
  function joint(a, b, l, k) {
    const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.max(0.01, Math.hypot(dx, dy)), e = Math.min(d, l[0] + l[1] - 0.05), ux = dx / d, uy = dy / d, q = (l[0] * l[0] - l[1] * l[1] + e * e) / (2 * e), h = Math.sqrt(Math.max(0, l[0] * l[0] - q * q)) * k;
    return [[a[0] + ux * q - uy * h, a[1] + uy * q + ux * h], [a[0] + ux * e, a[1] + uy * e]];
  }
  /* nh・fh: 手前と奥の手（肩から） / nf・ff: 手前と奥の足（地面から） / ne・fe・nk・fk: 肘と膝の曲がる側 / nt・ft: 足の形 0平ら 1踵上げ 2宙 3蹴り
     nb・fb: 手前と奥の肘を曲げる量。0で一本の棒、1でふつうの関節 / tw: 体のひねり。手前の肩が左へ出て、奥の肩が右へ引かれる / st: 立ち姿の一枚絵 / wp: 武器を出す wa: 武器の向き（0で真上、負で左へ倒れる） two: 奥の手も柄を握る（1で決めた所、小さいほど手前の手に寄る） sw: 腕を曲げずに一本で振る（aa: 腕の向き al: 腕の長さ wr: 手首の返し。武器の向きは aa+wr） pull: 弓を引く量 ar: 矢をつがえる / hn・hf: 乗り物の握りを持つ割合（手前と奥）。歩く者は使わない
     sf: 奥の手を隠さずに見せる */
  const base = { x: 0, jy: 0, y: 0, lean: 0, hx: 0, hy: 0, tw: 0, lag: 0, amp: 1, tail: 0, nh: [1.6, 7.4], fh: [-1.4, 7.2], nf: [3, 0], ff: [-3, 0], ne: -1, fe: 1, nb: 0, fb: 0, nk: 1, fk: 1, nt: 0, ft: 0, face: 0, st: 0, wp: 0, wa: 0, two: 0, sw: 0, aa: 2.9, al: 8.8, wr: 0, pull: 0, ar: 0, hn: 1, hf: 1, sf: 0 };

  /* 丸みのある管を点で打つ。P は [x, y, 半径] の列、col(u) は [明, 中, 暗]。光は左上から */
  function pipe(P, col) {
    const L = [], n = P.length - 1, at = [0]; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i <= n; i++) { const q = P[i]; if (i) at.push(at[i - 1] + Math.hypot(q[0] - P[i - 1][0], q[1] - P[i - 1][1])); x0 = Math.min(x0, q[0] - q[2]); x1 = Math.max(x1, q[0] + q[2]); y0 = Math.min(y0, q[1] - q[2]); y1 = Math.max(y1, q[1] + q[2]); }
    for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) for (let x = Math.floor(x0); x <= Math.ceil(x1); x++) {
      let bd = 1.0001, b = null; for (let i = 0; i < n; i++) { const p = P[i], q = P[i + 1], dx = q[0] - p[0], dy = q[1] - p[1], l = dx * dx + dy * dy || 1e-9; let t = ((x + 0.5 - p[0]) * dx + (y + 0.5 - p[1]) * dy) / l; t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = x + 0.5 - p[0] - dx * t, ey = y + 0.5 - p[1] - dy * t, r = mix(p[2], q[2], t), d = Math.hypot(ex, ey) / r; if (d <= bd) { bd = d; b = [ex / r, ey / r, (at[i] + (at[i + 1] - at[i]) * t) / (at[n] || 1)]; } }
      if (!b) continue; const c = col(b[2]), v = -(b[0] * 0.62 + b[1] * 0.78); L.push([x, y, c[v > 0.22 ? 0 : v > -0.42 ? 1 : 2]]);
    }
    return L;
  }
  /* 布。根元 a から向き d へ len だけ流し、w0 から w1 へ広がる。fold は横へ並ぶひだの色、hem は裾の色 */
  function cloth(a, d, len, w0, w1, fold, hem, lag, amp) {
    const M = new Map(), n = Math.ceil(len * 2.2), px = S(d), py = -C(d); let x = a[0], y = a[1], g = d;
    for (let j = 0; j <= n; j++) { const v = j / n, w = mix(w0, w1, v), sw = S(lag - v * 3.2) * amp * v * 2.2, m = Math.ceil(w * 2.2); for (let i = 0; i <= m; i++) { const u = i / m, q = (u - 0.5) * w + sw, X = R(x + px * q - 0.5), Y = Math.min(-1, R(y + py * q - 0.5)); M.set(X + ',' + Y, [X, Y, v > 1 - 1.15 / len && hem ? hem : fold[Math.min(fold.length - 1, Math.floor((u + S(v * 2 + 1) * 0.05) * fold.length))]]); } x += C(g) * len / n; y += S(g) * len / n; }
    return [...M.values()];
  }

  function figure(look) {
    const K = look.key, F = look.frame, dim = r => r.map(s => s.replace(/./g, c => look.dim[c] || c)), D3 = c => c.split('').map(q => look.dim[q] || q), sk = look.skirt;
    /* 立ち姿の奥の腕。shade: [上から何段, 左から何列] を一段暗くする */
    if (look.shade) look.stand = look.stand.map((r, i) => i < look.shade[0] ? dim([r.slice(0, look.shade[1])])[0] + r.slice(look.shade[1]) : r);
    const farBoots = look.boots.map(dim), farFist = dim(dim(look.fist)), farArm = look.farArm ? look.farArm.map(c => c.split('')) : look.arm.map(c => D3(D3(c).join(''))), farLeg = look.leg.map(D3), showArm = look.arm.map(D3), showFist = dim(look.fist), arm3 = look.arm.map(c => c.split('')), leg3 = look.leg.map(c => c.split(''));
    const px = (f, L, rim) => f.dots(L.map(q => { const p = f.pt(q[0], q[1]); return [R(p[0]), R(p[1]), K[q[2]]]; }).filter(q => q[2]), rim === undefined ? 1 : rim);
    const put = (f, rows, x, y, o) => f.stamp(rows, x, y, K, Object.assign({ rim: 1 }, o)), pick = T => u => T[Math.min(T.length - 1, Math.floor(u * T.length))];
    /* 拳の真ん中のドット。拳も武器の握りもここへ合わせるので、一点もずれない */
    const grip = (e, w) => { const a = Math.atan2(w[1] - e[1], w[0] - e[0]); return [R(w[0] + C(a) * 0.9 - 0.5), R(w[1] + S(a) * 0.9 - 0.5)]; };
    const half = v => Math.round(v - 0.5) + 0.5;

    /* 裾。腰から下の布を一枚の形で描く。脚の開きに合わせて広がるので、どの動きでも立ち姿と同じ長さの服に見える。
       edge(t) は腰0・裾1での左右の端。fold は横へ並ぶ色（. は切れ目で、後ろの脚が見える） */
    const hem = (f, hip, edge, fold, lift, c) => { const L = [], n = Math.min(sk.len, -2 - hip); for (let j = 0; j < n; j++) { const t = j / (sk.len - 1), [l, r] = edge(t).map(R), w = r - l; for (let x = l; x < r; x++) { const u = (x - l + 0.5) / w, e = n - 1 - R(lift * Math.max(0, u - 0.55) * 2.2) - (x === l || x === r - 1 ? 1 : 0); if (j > e) continue; const q = fold[Math.min(fold.length - 1, Math.floor(u * fold.length))]; if (q !== '.') L.push([x, hip + j, j === e || (j === e - 1 && e < n - 2) ? c : q]); } } px(f, L); };

    function draw(f, p) {
      p = Object.assign({}, base, p); const A = SL.arms[p.arm || 'sword'], part = SL.stack(f, Z); f.push().move(F.ox + R(p.x), F.oy + R(p.jy)); const wa = SL.snap(p.sw ? p.aa + p.wr : p.wa);
      const M = look.mount, wh = M ? Math.max(p.rear || 0, Math.min(4, Math.max(0, p.tail) * 4.6)) : 0; if (M) { p.lean = p.lean * 0.7 + M.lean; p.st = 0; p.y *= 0.6; }
      const top = R((p.st ? -17 : -16) + p.y) - (M ? M.seat + M.rise(wh) - (M.sink ? M.sink(p) : 0) : 0), hip = top + 7, nx = R(p.lean * 6), hd = [nx + look.headX + R(p.hx), top - look.head.length + R(p.hy)];
      const sN = [half(nx + 4.4 - p.tw), top + 2.5], sF = [half(nx - 3.8 + p.tw * 0.6), top + 2.5], bowed = p.wp && A.far, reach = (s, h, k, b) => { const [e, w] = joint(s, [s[0] + h[0], s[1] + h[1]], ARM, k); return [[mix((s[0] + w[0]) / 2, e[0], b), mix((s[1] + w[1]) / 2, e[1], b)], w]; };
      const swing = () => { const u = [S(p.aa), -C(p.aa)]; return [[sN[0] + u[0] * p.al * 0.5, sN[1] + u[1] * p.al * 0.5], [sN[0] + u[0] * p.al, sN[1] + u[1] * p.al]]; };
      let [eN, wN] = p.sw ? swing() : reach(sN, p.nh, p.ne, p.nb); /* 握りへ手を伸ばす。腕の長さは変えない */
      const hold = (s, w, g, k) => { const to = [g[0] - s[0], g[1] - M.rise(wh) * 1.4 + (M.hand ? M.hand(p) : 0) - s[1]], d = Math.hypot(to[0], to[1]), m = Math.min(1, 9.4 / d), q = [mix(w[0], s[0] + to[0] * m, k), mix(w[1], s[1] + to[1] * m, k)]; return [[(s[0] + q[0]) / 2, (s[1] + q[1]) / 2], q]; };
      if (M && p.hn > 0) [eN, wN] = hold(sN, wN, M.grip, p.hn);
      const dir = [S(wa), -C(wa)], gN = grip(eN, wN); /* 奥の手は、役目のない間は胴の陰に置く */
      let fh = bowed || p.sf ? p.fh : [Math.max(-1.2, Math.min(3, p.fh[0] * 0.3)), Math.max(6.4, p.fh[1])]; if (p.two && p.wp) fh = [gN[0] + 0.5 + dir[0] * A.two * p.two - sF[0], gN[1] + 0.5 + dir[1] * A.two * p.two + (A.low || 0) - sF[1]];
      let [eF, wF] = reach(sF, fh, p.fe, p.fb); if (M && p.hf > 0) [eF, wF] = hold(sF, wF, M.far, p.hf); const gF = grip(eF, wF);
      const Q = { f, x: hd[0], y: hd[1], nx, top, hip, lag: p.lag, amp: p.amp, tail: p.tail, st: p.st, px: (L, rim) => px(f, L, rim), pipe, cloth };
      part('後ろの布', () => look.back(Q)); if (look.halo) part('後ろの布', () => look.halo(Q)); if (look.over) part('手前の布', () => look.over(Q));
      const E = look.faces[p.face], H = look.head.slice(); if (E) E.forEach((r, i) => { H[look.eyeRow + i] = r; });
      part('頭', () => put(f, H, hd[0], hd[1], { rim: 2 }));
      if (p.st) { part('胴', () => { const s = p.y > 0.5 ? look.stand.filter((_, i) => i !== look.sink) : look.stand; put(f, s, look.standX === undefined ? look.headX : look.standX, top); }); }
      else {
        const fist = (g, far) => put(f, far ? (p.sf || bowed || p.two ? showFist : farFist) : look.fist, g[0] - 1, g[1] - 1), arm = (s, e, w, far, b) => {
          /* 伸ばした腕は両端だけをドットに合わせる。中ほどまで合わせると、まっすぐのはずの腕が折れて見える */
          const x = half(w[0]), y = half(w[1]), m = b > 0.05 ? [half(e[0]), half(e[1])] : [(s[0] + x) / 2, (s[1] + y) / 2]; px(f, pipe([[s[0], s[1], look.puff], [m[0], m[1], 1.6], [x, y, 1.5]], pick(far ? (p.sf ? showArm : farArm) : arm3)));
        };
        const leg = (q, hx, k, t, far) => {
          const an = [q[0] + [0, 1.4, 0.6, 3][t], q[1] - [3, 4.4, 3.6, 2.4][t]], [kn, en] = joint([hx, hip + 0.6], an, LEG, k);
          px(f, pipe([[hx, hip + 0.4, 2.2], [kn[0], kn[1], 2], [en[0], en[1], 1.8]], pick(far ? farLeg : leg3)).filter(d => d[1] < 0));
          const B = (far ? farBoots : look.boots)[t]; put(f, B, R(en[0] - (t === 3 ? 3 : 3.6)), R(en[1] - (t === 3 ? 2.5 : t ? 0.6 : 0)));
        };
        /* 乗っているときは、またがった脚。蹴る瞬間だけ手前の脚が共通の動きになる */
        if (M) part('乗り物', () => M.draw(f, p.spin || 0, wh, p.rev || 0, { go: Math.max(1 - p.hn, p.run || 0), lag: p.lag, tail: Math.max(0, p.tail), p }));
        const sit = (hx, kx, far) => { const r = M.rise(wh), kn = [kx, hip + 2.2], an = [kx + 1.6, hip + 6.6]; px(f, pipe([[hx, hip + 0.6, 2.4], [kn[0], kn[1], 2.1], [an[0], an[1], 1.8]], pick(far ? farLeg : leg3))); put(f, (far ? farBoots : look.boots)[0], R(an[0] - 3.6), R(an[1])); };
        const up = wN[1] < sN[1] - 1.5 && !(p.sw && p.aa < -0.9); /* 体の前へ出した腕と武器は、肩より高くても顔の下を通す */
        part('奥の腕', () => { arm(sF, eF, wF, 1, bowed ? p.fb : p.fb * 0.4); fist(gF, 1); }); part('奥の脚', () => M ? sit(-2.4, -8.4, 1) : leg(p.ff, -1.9, p.fk, p.ft, 1)); part(p.nt === 3 ? '蹴る脚' : '手前の脚', () => M ? (sit(2.2, -4.6, 0)) : leg(p.nf, p.nt === 3 ? -1 : 2, p.nk, p.nt, 0));
        part('胴', () => { const T = sk ? look.torso.slice(0, 7) : look.torso, n = T.length; if (sk) { const at = q => q[0] * 0.72, a = p.nt === 3 ? -2 : Math.min(at(p.nf), at(p.ff)), b = p.nt === 3 ? 2 : Math.max(at(p.nf), at(p.ff)), t1 = Math.max(0, p.tail), sway = S(p.lag - 1) * p.amp * 0.4, l = Math.min(-5 - sk.flare, a - 2.6), r = Math.max(4 + sk.flare, b + 2.6) + t1 * 2.4; hem(f, hip, t => { const e = t < 0 ? 0 : Math.pow(t, 0.8); return [mix(-5, l, e) + sway * t, mix(4, r, e) + sway * t]; }, sk.s, t1 * 2.6, sk.hem); }
          T.forEach((r, j) => { const s = R(nx * Math.max(0, 1 - j / 7)); put(f, [r], s + look.torsoX, top + j, { rim: !sk && j === n - 1 || j === 0 ? 1 : 0 }); });
 });
        part(up ? '上げた腕' : '手前の腕', () => arm(sN, eN, wN, 0, p.sw ? 0 : p.nb)); part(up ? '上げた拳' : '手前の拳', () => fist(gN, 0));
        if (p.wp && A.draw) { const g = bowed ? gF : gN; part(bowed ? '弓' : up ? '上げた武器' : '低い武器', () => A.draw(f, { x: g[0], y: g[1], a: wa, pull: p.pull, ar: p.ar, hand: gN })); if (A.over) part('低い武器', () => A.over(f, { x: g[0], y: g[1], pull: p.pull, ar: p.ar, hand: gN })); }
      }
      part.go(); f.pop();
    }
    return draw;
  }

  /* 乗り手の動き。共通の動きの前後で手を握りへ戻し、車輪の回りと機関の震えを足す。片手の武器なら奥の手は握ったまま。
     蹴りは足が前輪に届かないので、両手で握ったまま前輪を持ち上げ、踏みつける */
  const FREE = ['great', 'axe', 'spear', 'bow', 'gun', 'magic', 'punch'];
  function ride(L, a) {
    const T = L.reduce((s, q) => s + q.d, 0), still = a === 'idle', free = FREE.includes(a.replace('attack_', '')), u = v => { v = v < 0 ? 0 : v > 1 ? 1 : v; return v * v * (3 - 2 * v); }; let t = 0, spin = 0;
    if (a === 'attack_kick') { const K = [[0, 0], [130, -0.6], [330, 10], [400, 11.5], [456, 0], [560, 0], [620, 2.4], [700, 0]]; return L.map(q => { let i = 1; while (i < K.length - 1 && t > K[i][0]) i++; const A = K[i - 1], B = K[i], r = mix(A[1], B[1], u((t - A[0]) / (B[0] - A[0]))); spin += t > 130 && t < 700 ? 0.8 : 0.1; t += q.d; return { d: q.d, p: Object.assign({}, q.p, { hn: 1, hf: 1, spin, rear: Math.max(0, r), nt: 0, ft: 0, y: r > 5 ? 0 : q.p.y, lean: r > 3 ? 0.12 : q.p.lean * 0.5, tw: 0 }) }; }); }
    return L.map((q, i) => { const k = still ? 1 : Math.max(1 - u(t / 115), u((t - T + 230) / 190)); spin += still ? 0 : 0.35 + Math.max(0, q.p.tail) * 0.9; t += q.d; return { d: q.d, p: Object.assign({}, q.p, { jy: 0, hn: k, hf: free || a === 'hurt' && k > 0 ? k : 1, spin, rev: still ? (i % 4 === 1 ? 1 : 0) : 0 }) }; });
  }

  /* 乗り物が攻撃のあとで持ち場へ帰る動き。どちらも両手は握りを持ったまま。
     turn（バイク）: 前輪を上げて跳ね、背を向けて走り、横滑りで向き直る / leap（鳥）: 沈んで踏み切り、敵を見たまま大きく跳ぶ */
  function homeward(kind) {
    const L = [], N = kind === 'leap' ? 22 : 26, D = 40, u = (t, a, b) => { const v = Math.max(0, Math.min(1, (t - a) / (b - a))); return v * v * (3 - 2 * v); }; let spin = 0;
    for (let i = 0; i < N; i++) { const t = i * D, p = { hn: 1, hf: 1, face: 0, lag: t / 160, amp: 1 };
      if (kind === 'leap') { const down = u(t, 0, 130) * (1 - u(t, 130, 210)), land = u(t, 640, 690) * (1 - u(t, 700, 860)), air = u(t, 150, 220) * (1 - u(t, 600, 660)); spin = 0.2 + t / 190; Object.assign(p, { y: (down + land) * 2.4, jy: 0, run: air, spin, rear: air * 5, tail: 0, lean: air * 0.14 - (down + land) * 0.16 }); }
      else { const hop = u(t, 0, 90) * (1 - u(t, 150, 240)), go = u(t, 150, 320) * (1 - u(t, 640, 820)), skid = u(t, 780, 850) * (1 - u(t, 900, 1010)); spin += 0.12 + go * 0.95 + hop * 0.6; Object.assign(p, { y: skid * 1.6 + hop, spin, rear: hop * 7 + go * 1.4, rev: i % 2 ? go : 0, lean: hop * 0.16 - go * 0.12 + skid * 0.14 }); }
      L.push({ d: D, p }); }
    return L;
  }

  /* 乗り物の勢い。乗り手の一歩と、敵へ詰める距離から、速さと加減速を求める。そこから前後のばねの沈みを解く。
     加速すると後ろが、止まると前が沈む。打ちこんだ瞬間は前へ重さが乗る。返す値はコマごとの { v 速さ, a 加速, f 前の沈み, r 後ろの沈み, d 進んだ距離 } */
  const LOAD = { sword: 60, great: 105, axe: 100, mace: 90, spear: 50, rapier: 34, bow: -40, gun: -80, magic: 50, punch: 50, kick: 110 };
  SL.momentum = (L, an) => {
    const k = an.replace('attack_', ''), A = an !== k && SL.arms[k], go = A && (A.go || [90, 420]), hit = A && (A.hit ? A.hit[0] : 460), s = v => { v = v < 0 ? 0 : v > 1 ? 1 : v; return v * v * (3 - 2 * v); }, T = [0]; L.forEach(q => T.push(T[T.length - 1] + q.d));
    const bumps = A ? [[hit, LOAD[k] || 50, (LOAD[k] || 50) * -0.35]] : an === 'back' ? [[60, -60, 60], [205, 80, 60], [830, -50, -30], [960, 90, 50]] : an === 'hurt' ? [[20, -50, 70]] : [];
    let i = 0, v = 0, f = 0, vf = 0, r = 0, vr = 0, d = 0, last = null; const out = [], h = 5, X = j => -((L[j].p.x) || 0);
    for (let t = 0; t < T[L.length]; t += h) {
      while (i < L.length - 1 && t >= T[i + 1]) i++; const u = (t - T[i]) / L[i].d, x = mix(X(i), X(Math.min(L.length - 1, i + 1)), u) + (go ? 44 * s((t - go[0]) / (go[1] - go[0])) : 0) + (an === 'back' ? 60 * s((t - 170) / 620) : 0);
      const w = last === null ? 0 : (x - last) / h * 1000; last = x; const v0 = v; v += (w - v) * 0.2; const a = Math.max(-2600, Math.min(2600, (v - v0) / h * 1000)); d += w * h / 1000;
      for (const b of bumps) if (t <= b[0] && b[0] < t + h) { vf += b[1]; vr += b[2]; }
      vf += (-267 * f - 9 * vf - a * 0.13) * h / 1000; f += vf * h / 1000; vr += (-267 * r - 9 * vr + a * 0.17) * h / 1000; r += vr * h / 1000;
      if (!out[i]) out[i] = { v, a, d, f: Math.max(-2, Math.min(3.4, f)), r: Math.max(-1.6, Math.min(3, r)) };
    }
    return out;
  };

  /* 移動。左へ進む8コマ。足は地面に着いている間だけ同じ速さで後ろへ流れ、離れたら前へ振り出す。
     歩き: 着地 → 沈む → すれ違う → 伸びる。頭は1点だけ上下する / 走り: 接地が短く、両足が浮くコマが半歩に一つある
     両腕とも脚と逆に振り、奥の手も隠さない */
  const foot = (u, run) => { const A = run ? 6.6 : 4.4, duty = run ? 0.38 : 0.5, lift = run ? 5 : 2.6; u -= Math.floor(u); if (u < duty) { const v = u / duty; return [-1 + 2 * v, 0, v > 0.7 ? 1 : 0, A]; } const v = (u - duty) / (1 - duty), e = v * v * (3 - 2 * v); return [1 - 2 * e, -S(v * PI) * lift, v < (run ? 0.75 : 0.6) ? 2 : 0, A]; };
  function travel(run) {
    const N = 8, A = run ? 6.6 : 4.4, duty = run ? 0.38 : 0.5, L = [];
    for (let i = 0; i < N; i++) {
      const u = i / N, n = foot(u, run), f = foot(u + 0.5, run), air = run && !(u % 0.5 < duty), dip = run ? (i % 4 === 1 ? 1 : 0) : i % 4 < 2 ? 1 : 0, w = run ? 5.4 : 3.6, sl = x => x * A * -0.16;
      L.push({ d: run ? 65 : 95, p: { sf: 1, st: 0, y: dip, jy: air ? -2 : 0, lean: run ? -0.3 : -0.08, lag: u * PI * 2, amp: run ? 1.5 : 1.1, tail: run ? 0.5 : 0.14, nf: [n[0] * A + 1.1, n[1] + sl(n[0])], nt: n[2], ff: [f[0] * A - 1.1, f[1] + sl(f[0])], ft: f[2],
        nh: [-n[0] * w + 0.8, 7.4 - Math.abs(n[0]) * (run ? 1.6 : 0.5)], fh: [-f[0] * w - 0.8, 7.2 - Math.abs(f[0]) * (run ? 1.8 : 0.6)], nb: run ? 0.5 : 0, ne: -1, fb: run ? 0.5 : 0, fe: -1 } });
    }
    return L;
  }
  /* 乗ったままの移動。車輪の模様と鳥の足の運びが、8コマでちょうど一回りする */
  function rideOn(kind, run) {
    const L = [], N = 8, leap = kind === 'leap', T = leap ? PI * 2 / 1.5 : PI * 2 / 5 * (run ? 6 : 3);
    for (let i = 0; i < N; i++) { const u = i / N; L.push({ d: leap ? (run ? 60 : 95) : 55, p: { hn: 1, hf: 1, spin: u * T, run: leap ? (run ? 1 : 0.6) : 0, rev: !leap && i % (run ? 2 : 4) === 1 ? 1 : 0, y: leap && i % 4 < 2 ? 1 : 0, lean: run ? -0.1 : 0, tail: run ? (leap ? 0.1 : 0.3) : 0.05, rear: 0.01, lag: u * PI * 2, amp: run ? 1.4 : 1 } }); }
    return L;
  }

  SL.hero = look => {
    const frame = look.frame = { w: 152, h: 112, ox: 92, oy: 98 }, anims = {}, with_ = (L, arm) => L.map(q => ({ d: q.d, p: Object.assign({ arm }, q.p) }));
    anims.idle = SL.moves.idle; anims.hurt = SL.moves.hurt;
    for (const k in SL.arms) { anims['attack_' + k] = with_(SL.moves.attack[k], k); }
    if (look.mount) { for (const a in anims) anims[a] = ride(anims[a], a); anims.back = homeward(look.mount.home || 'turn'); }
    anims.walk = look.mount ? rideOn(look.mount.home, 0) : travel(0); anims.run = look.mount ? rideOn(look.mount.home, 1) : travel(1);
    if (look.mount && look.mount.motion) for (const a in anims) anims[a] = look.mount.motion(anims[a], a);
    return Object.assign({ draw: figure(look), base, anims }, frame);
  };
  SL.heroBase = base;
})(typeof window !== 'undefined' ? window : globalThis);
