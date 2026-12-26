/* 冒険者の共通の骨組み（第22章 完全規格準拠）。人ごとの違いは look（頭・胴の点図、布、色）で渡し、武器と動きは arms.js が持つ。
   寸法は輪郭こみで高さ34（笠や角・光輪のぶんは上へはみ出してよい）・頭15段・胴8段(腰-10)・脚6段・靴3段（約2.1頭身）。左向き。原点は両足のあいだの地面 y=0。
   立ち姿と動作中で高さを完全統一（top=-17）。腕骨[4.1,3.9]=8.0px、脚骨[3.4,3.2]=6.6px（股-9.5→足首-3.0=6.5px）。
   肘はポール誘導IKで必ず背中・下側へ曲がり、距離4.5px未満は胸前圧縮。手前の腕の肩上部は選択的色トレスで胴体へ自然に繋ぐ。
   立ち姿は手打ち stand があれば優先し、省略時は共通骨組みで自然な直立立ち姿を自動描画する。新規追加用プリセット SL.heroPresets を同梱。 */
(function (G) {
  'use strict';
  const SL = G.SL, S = Math.sin, C = Math.cos, R = Math.round, PI = Math.PI;
  const mix = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const ARM = [4.1, 3.9], LEG = [3.4, 3.2];
  /* 奥から手前へ。武器は必ず前腕と拳のあいだに通す（握って見える）。両手武器では奥の拳も武器の上（61/89）へ重ねて両手握りを見せる */
  const Z = {
    後ろの布: 10, 奥の腕: 20, 奥の脚: 30, 乗り物: 35, 手前の布: 38, 手前の脚: 40,
    弓: 45, 胴: 50, 蹴る脚: 55, 手前の腕: 58, 低い武器: 60, 奥の握り拳: 61, 手前の拳: 62,
    頭: 70, 上げた腕: 78, 上げた武器: 80, 上げた奥拳: 89, 上げた拳: 90
  };

  /* ポール誘導2ボーンIK（肘用）。ポール方向 pole 側へ必ず曲がり、maxH で横突き出し（胸前圧縮）を制限する */
  function jointPole(a, b, l, pole, maxH) {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const d = Math.max(0.01, Math.hypot(dx, dy));
    const e = Math.min(d, l[0] + l[1] - 0.05);
    const ux = dx / d, uy = dy / d;
    const q = (l[0] * l[0] - l[1] * l[1] + e * e) / (2 * e);
    let h = Math.sqrt(Math.max(0, l[0] * l[0] - q * q));
    if (maxH !== undefined && h > maxH) h = maxH;
    const n1x = -uy, n1y = ux;
    const s = (n1x * pole[0] + n1y * pole[1]) >= 0 ? 1 : -1;
    const px = n1x * s, py = n1y * s;
    return {
      m: [a[0] + ux * q + px * h, a[1] + uy * q + py * h],
      w: [a[0] + ux * e, a[1] + uy * e],
      perp: [px, py],
      h, d, e
    };
  }
  /* 二つ折れの関節（膝用）。根元 a から b へ。[曲がり目, 届いた先] を返す。人型は k=1 で前（左）へ曲がる */
  function jointKnee(a, b, l, k) {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const d = Math.max(0.01, Math.hypot(dx, dy));
    const e = Math.min(d, l[0] + l[1] - 0.05);
    const ux = dx / d, uy = dy / d;
    const q = (l[0] * l[0] - l[1] * l[1] + e * e) / (2 * e);
    const h = Math.sqrt(Math.max(0, l[0] * l[0] - q * q)) * k;
    return [[a[0] + ux * q - uy * h, a[1] + uy * q + ux * h], [a[0] + ux * e, a[1] + uy * e]];
  }

  /* nh・fh: 手前と奥の手（肩から） / nf・ff: 手前と奥の足（地面から） / ne・fe・nk・fk: 肘と膝の曲がる側 / nt・ft: 足の形 0平ら 1踵上げ 2宙 3蹴り
     nb・fb: 手前と奥の肘を曲げる量（0で伸ばし、1で関節曲げ） / ep・fp: 肘ポール方向（既定は背中・下側） / em・fm: 肘横突き出し上限
     tw: 体のひねり（±3.5以内） / lean: 上体の傾き（±0.45以内） / st: 立ち姿 / wp: 武器表示 / wa: 武器向き / two: 奥の手も柄を握る
     sw: 振り抜き直線腕（aa: 腕向き al: 長さ<=8.0 wr: 手首返し） / pull: 弓引き / ar: 矢 / hn・hf: 乗り物握り / sf: 奥の腕表示（アクティブ動作は1、立ち姿のみ0） */
  const base = {
    x: 0, jy: 0, y: 0, lean: 0, hx: 0, hy: 0, tw: 0, lag: 0, amp: 1, tail: 0,
    nh: [0.6, 6.8], fh: [-0.8, 6.6], nf: [2.2, 0], ff: [-2.2, 0],
    ne: -1, fe: -1, nb: 0.25, fb: 0.25, nk: 1, fk: 1, nt: 0, ft: 0,
    ep: [0.85, 0.55], fp: [0.85, 0.55], em: 2.3, fm: 2.2,
    face: 0, st: 0, wp: 0, wa: 0, two: 0, sw: 0, aa: 0.65, al: 8.0, wr: 0,
    pull: 0, ar: 0, hn: 1, hf: 1, sf: 1
  };

  /* 丸みのある管を点で打つ。P は [x, y, 半径] の列、col(u) は [明, 中, 暗]。光は左上から */
  function pipe(P, col) {
    const L = [], n = P.length - 1, at = [0];
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let i = 0; i <= n; i++) {
      const q = P[i];
      if (i) at.push(at[i - 1] + Math.hypot(q[0] - P[i - 1][0], q[1] - P[i - 1][1]));
      x0 = Math.min(x0, q[0] - q[2]); x1 = Math.max(x1, q[0] + q[2]);
      y0 = Math.min(y0, q[1] - q[2]); y1 = Math.max(y1, q[1] + q[2]);
    }
    for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) for (let x = Math.floor(x0); x <= Math.ceil(x1); x++) {
      let bd = 1.0001, b = null;
      for (let i = 0; i < n; i++) {
        const p = P[i], q = P[i + 1], dx = q[0] - p[0], dy = q[1] - p[1], l = dx * dx + dy * dy || 1e-9;
        let t = ((x + 0.5 - p[0]) * dx + (y + 0.5 - p[1]) * dy) / l;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const ex = x + 0.5 - p[0] - dx * t, ey = y + 0.5 - p[1] - dy * t;
        const r = mix(p[2], q[2], t), d = Math.hypot(ex, ey) / r;
        if (d <= bd) { bd = d; b = [ex / r, ey / r, (at[i] + (at[i + 1] - at[i]) * t) / (at[n] || 1)]; }
      }
      if (!b) continue;
      const c = col(b[2]), v = -(b[0] * 0.62 + b[1] * 0.78);
      L.push([x, y, c[v > 0.22 ? 0 : v > -0.42 ? 1 : 2]]);
    }
    return L;
  }

  /* 布。根元 a から向き d へ len だけ流し、w0 から w1 へ広がる。fold は横へ並ぶひだの色、hem は裾の色 */
  function cloth(a, d, len, w0, w1, fold, hem, lag, amp) {
    const M = new Map(), n = Math.ceil(len * 2.2), px = S(d), py = -C(d);
    let x = a[0], y = a[1], g = d;
    for (let j = 0; j <= n; j++) {
      const v = j / n, w = mix(w0, w1, v), sw = S(lag - v * 3.2) * amp * v * 2.2, m = Math.ceil(w * 2.2);
      for (let i = 0; i <= m; i++) {
        const u = i / m, q = (u - 0.5) * w + sw, X = R(x + px * q - 0.5), Y = Math.min(-1, R(y + py * q - 0.5));
        M.set(X + ',' + Y, [X, Y, v > 1 - 1.15 / len && hem ? hem : fold[Math.min(fold.length - 1, Math.floor((u + S(v * 2 + 1) * 0.05) * fold.length))]]);
      }
      x += C(g) * len / n; y += S(g) * len / n;
    }
    return [...M.values()];
  }

  /* 手前の腕の選択的内部シーム（プラモ・貼付け感解消）。
     肩付け根の上側〜光側は内部線を抜いて胴体へ自然に繋ぎ、脇の下・前腕が胴体へ重なる境目だけ胴体素材の最暗段（val=1 色トレス）を置く。
     外周輪郭は f.finish() が自動で描くためシルエット強度は落ちない。 */
  function dotsSelectiveArm(f, L, shoulderWorld, puffR) {
    const { W, H } = f;
    const own = new Set(L.map(q => q[1] * W + q[0]));
    const sx = shoulderWorld[0], sy = shoulderWorld[1];
    for (const q of L) {
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const x = q[0] + a, y = q[1] + b, i = y * W + x;
        if (x < 0 || y < 0 || x >= W || y >= H || own.has(i) || !f.mat[i]) continue;
        const dx = x + 0.5 - sx, dy = y + 0.5 - sy;
        if (Math.hypot(dx, dy) <= puffR + 1.4 && dy <= 0.8) continue;
        if (f.val[i] >= 1) { f.val[i] = 1; f.lock[i] = 2; }
      }
    }
    for (const q of L) f._dot(q[0], q[1], SL.M[q[2][0]], { lvl: q[2][1], lock: 2 }, null);
  }

  function figure(look) {
    const K = look.key, F = look.frame;
    const dim = r => r.map(s => s.replace(/./g, c => look.dim[c] || c));
    const D3 = c => c.split('').map(q => look.dim[q] || q);
    const sk = look.skirt;
    /* 立ち姿の奥の腕。shade: [上から何段, 左から何列] を一段暗くする */
    let standRows = look.stand ? look.stand.slice() : null;
    if (standRows && look.shade) standRows = standRows.map((r, i) => i < look.shade[0] ? dim([r.slice(0, look.shade[1])])[0] + r.slice(look.shade[1]) : r);
    const farBoots = look.boots.map(dim), farFist = dim(dim(look.fist));
    const farArm = look.farArm ? look.farArm.map(c => c.split('')) : look.arm.map(c => D3(D3(c).join('')));
    const farLeg = look.leg.map(D3), showArm = look.arm.map(D3), showFist = dim(look.fist);
    const arm3 = look.arm.map(c => c.split('')), leg3 = look.leg.map(c => c.split(''));
    const px = (f, L, rim) => f.dots(L.map(q => { const p = f.pt(q[0], q[1]); return [R(p[0]), R(p[1]), K[q[2]]]; }).filter(q => q[2]), rim === undefined ? 1 : rim);
    const put = (f, rows, x, y, o) => f.stamp(rows, x, y, K, Object.assign({ rim: 1 }, o));
    const pick = T => u => T[Math.min(T.length - 1, Math.floor(u * T.length))];
    /* 拳の真ん中のドット。拳も武器の握りもここへ合わせるので一点もずれない */
    const grip = (e, w) => { const a = Math.atan2(w[1] - e[1], w[0] - e[0]); return [R(w[0] + C(a) * 0.85 - 0.5), R(w[1] + S(a) * 0.85 - 0.5)]; };
    const half = v => Math.round(v - 0.5) + 0.5;

    const smoothFold = s => {
      if (!s || s.length < 4) return s;
      const arr = s.split(''), m0 = Math.floor(arr.length * 0.3), m1 = Math.ceil(arr.length * 0.7);
      for (let i = m0; i < m1; i++) if (arr[i] === 'a' || arr[i] === '.') arr[i] = arr[Math.max(0, i - 1)] !== 'a' && arr[Math.max(0, i - 1)] !== '.' ? arr[Math.max(0, i - 1)] : arr[Math.min(arr.length - 1, i + 1)];
      return arr.join('');
    };

    /* 裾。腰から下の布を一枚の形で描く。脚の開きに合わせて広がり、立ち姿と同じ長さを保つ */
    const hem = (f, hip, edge, fold, lift, c) => {
      const L = [], n = Math.min(sk.len, -2 - hip);
      for (let j = 0; j < n; j++) {
        const t = j / Math.max(1, sk.len - 1), [l, r] = edge(t).map(R), w = Math.max(1, r - l);
        for (let x = l; x < r; x++) {
          const u = (x - l + 0.5) / w, e = n - 1 - R(lift * Math.max(0, u - 0.55) * 2.2) - (x === l || x === r - 1 ? 1 : 0);
          if (j > e) continue;
          const q = fold[Math.min(fold.length - 1, Math.floor(u * fold.length))];
          if (q !== '.') L.push([x, hip + j, j === e || (j === e - 1 && e < n - 2) ? c : q]);
        }
      }
      px(f, L);
    };

    function draw(f, p) {
      p = Object.assign({}, base, p);
      /* 物理ガード：体幹傾き・ひねり・腕骨長の上限クランプ */
      p.lean = clamp(p.lean, -0.45, 0.45);
      p.tw = clamp(p.tw, -3.5, 3.5);
      p.al = Math.min(p.al, ARM[0] + ARM[1]);

      const A = SL.arms[p.arm || 'sword'], part = SL.stack(f, Z);
      f.push().move(F.ox + R(p.x), F.oy + R(p.jy));
      const wa = SL.snap(p.sw ? p.aa + p.wr : p.wa);
      const M = look.mount, wh = M ? Math.max(p.rear || 0, Math.min(4, Math.max(0, p.tail) * 4.6)) : 0;
      if (M) { p.lean = clamp(p.lean * 0.7 + M.lean, -0.45, 0.45); p.st = 0; p.y *= 0.6; }

      /* 立ち姿と動作中で高さを完全統一（top=-17, hip=-10） */
      const useHandStand = p.st && standRows && !p.autoStand;
      const isAutoStand = p.st && (!standRows || p.autoStand);
      const top = R(-17 + p.y) - (M ? M.seat + M.rise(wh) - (M.sink ? M.sink(p) : 0) : 0);
      const hip = top + 7, nx = R(p.lean * 6);
      const hd = [nx + look.headX + R(p.hx), top - look.head.length + R(p.hy)];

      if (isAutoStand) {
        p.sf = 0; p.nh = [0.3, 6.7]; p.fh = [1.4, 6.6]; p.nb = 0.22; p.fb = 0.1;
        p.nf = [2.2, 0]; p.ff = [-2.2, 0]; p.nt = 0; p.ft = 0; p.wp = 0; p.sw = 0;
      }

      /* 自然な下げ肩（top+3.4）＋腕を高く上げる時だけ肩甲骨が最大0.8px連動上昇。手前肩は0.4px内側へソケット接続 */
      const liftN = p.sw ? clamp(-C(p.aa) * 0.7, 0, 0.8) : clamp(-p.nh[1] / 5 * 0.8, 0, 0.8);
      const liftF = clamp(-p.fh[1] / 5 * 0.7, 0, 0.7);
      const puffR = clamp(look.puff * 0.78, 1.55, 2.15);
      const sN = [half(nx + 3.8 - p.tw), top + 3.4 - liftN];
      const sF = [half(nx - 3.6 + p.tw * 0.6), top + 3.4 - liftF];
      const bowed = p.wp && A.far;

      const reachArm = (s, hVec, pole, b, maxH) => {
        const dRaw = Math.hypot(hVec[0], hVec[1]);
        const cap = maxH >= 3 ? maxH : (dRaw < 4.5 ? mix(1.4, maxH, clamp((dRaw - 1.5) / 3.0, 0, 1)) : maxH);
        const res = jointPole(s, [s[0] + hVec[0], s[1] + hVec[1]], ARM, pole, cap);
        const mx = mix((s[0] + res.w[0]) / 2, res.m[0], b);
        const my = mix((s[1] + res.w[1]) / 2, res.m[1], b);
        return { e: [mx, my], w: res.w, perp: res.perp, hEff: res.h * b, b };
      };
      const swingArm = () => {
        const L = Math.min(p.al, ARM[0] + ARM[1]);
        const u = [S(p.aa), -C(p.aa)];
        const w = [sN[0] + u[0] * L, sN[1] + u[1] * L];
        return { e: [(sN[0] + w[0]) / 2, (sN[1] + w[1]) / 2], w, perp: [0, 0], hEff: 0, b: 0 };
      };

      let nearA = p.sw ? swingArm() : reachArm(sN, p.nh, p.ep, p.nb, p.em);
      /* 乗り物の握りへ手を伸ばす（自然な軽い肘曲げを入れる） */
      const holdMount = (s, cur, g, k, pole) => {
        const to = [g[0] - s[0], g[1] - M.rise(wh) * 1.4 + (M.hand ? M.hand(p) : 0) - s[1]];
        const d = Math.hypot(to[0], to[1]) || 0.01, m = Math.min(1, (ARM[0] + ARM[1]) / d);
        const q = [mix(cur.w[0], s[0] + to[0] * m, k), mix(cur.w[1], s[1] + to[1] * m, k)];
        const res = jointPole(s, q, ARM, pole, 1.8);
        const b = mix(cur.b, 0.55, k);
        return { e: [mix((s[0] + res.w[0]) / 2, res.m[0], b), mix((s[1] + res.w[1]) / 2, res.m[1], b)], w: res.w, perp: res.perp, hEff: res.h * b, b };
      };
      if (M && p.hn > 0) nearA = holdMount(sN, nearA, M.grip, p.hn, [0.7, 0.7]);

      const dir = [S(wa), -C(wa)], gN = grip(nearA.e, nearA.w);
      let fh = (bowed || p.sf) ? p.fh : [1.4, 6.6];
      const twoGrip = !!(p.two && p.wp && A.two);
      if (twoGrip) {
        const off = p.arm === 'great' ? -3.5 * p.two : A.two * p.two;
        fh = [gN[0] + 0.5 + dir[0] * off - sF[0], gN[1] + 0.5 + dir[1] * off + (A.low || 0) - sF[1]];
      }
      let farA = reachArm(sF, fh, p.fp, p.fb, p.fm);
      if (M && p.hf > 0) farA = holdMount(sF, farA, M.far, p.hf, [0.7, 0.7]);
      const gF = grip(farA.e, farA.w);

      const Q = { f, x: hd[0], y: hd[1], nx, top, hip, lag: p.lag, amp: p.amp, tail: p.tail, st: useHandStand ? 1 : 0, px: (L, rim) => px(f, L, rim), pipe, cloth };
      part('後ろの布', () => look.back(Q));
      if (look.halo) part('後ろの布', () => look.halo(Q));
      if (look.over) part('手前の布', () => look.over(Q));
      const E = look.faces[p.face], H = look.head.slice();
      if (E) E.forEach((r, i) => { H[look.eyeRow + i] = r; });
      part('頭', () => put(f, H, hd[0], hd[1], { rim: 2 }));

      if (useHandStand) {
        part('胴', () => {
          const s = p.y > 0.5 ? standRows.filter((_, i) => i !== look.sink) : standRows;
          put(f, s, look.standX === undefined ? look.headX : look.standX, top);
        });
      } else {
        const fist = (g, far) => put(f, far ? (p.sf || bowed || twoGrip ? showFist : farFist) : look.fist, g[0] - 1, g[1] - 1, { rim: 2 });
        const drawArm = (s, Ainfo, far) => {
          const x = half(Ainfo.w[0]), y = half(Ainfo.w[1]);
          const bent = Ainfo.b > 0.08 && Ainfo.hEff >= 0.7;
          const m = bent ? [half(Ainfo.e[0]), half(Ainfo.e[1])] : [(s[0] + x) / 2, (s[1] + y) / 2];
          const pal = far ? (p.sf || bowed || twoGrip ? showArm : farArm) : arm3;
          const dots = pipe([[s[0], s[1], puffR], [m[0], m[1], 1.28], [x, y, 1.15]], pick(pal));
          /* 曲げた内肘に1pxの暗い切れ目（腕素材の最暗段＝黒ではなく色トレス）を入れる */
          if (bent && Ainfo.hEff >= 1.15) {
            const ix = R(m[0] - Ainfo.perp[0] * 1.15 - 0.5), iy = R(m[1] - Ainfo.perp[1] * 1.15 - 0.5);
            const midPal = pal[Math.min(pal.length - 1, 1)];
            dots.push([ix, iy, look.dim[midPal[2]] || midPal[2]]);
          }
          const mapped = dots.map(q => { const pt = f.pt(q[0], q[1]); return [R(pt[0]), R(pt[1]), K[q[2]]]; }).filter(q => q[2]);
          if (far) f.dots(mapped, 1); else dotsSelectiveArm(f, mapped, f.pt(s[0], s[1]), puffR);
        };
        const drawLeg = (q, hx, k, t, far) => {
          const an = [q[0] + [0, 1.2, 0.6, 2.0][t], q[1] - [3, 4.0, 3.4, 2.2][t]];
          const [kn, en] = jointKnee([hx, hip + 0.5], an, LEG, k);
          px(f, pipe([[hx, hip + 0.4, 1.9], [kn[0], kn[1], 1.55], [en[0], en[1], 1.35]], pick(far ? farLeg : leg3)).filter(d => d[1] < 0));
          const B = (far ? farBoots : look.boots)[t];
          /* キック靴(t===3)はかかと下端(row4-5)をすね下端と一直線に揃え、つま先(row0-1)を上へ反らせる */
          put(f, B, R(en[0] - (t === 3 ? 2.6 : 3.6)), R(en[1] - (t === 3 ? 3.8 : t ? 0.6 : 0)));
        };

        if (M) part('乗り物', () => M.draw(f, p.spin || 0, wh, p.rev || 0, { go: Math.max(1 - p.hn, p.run || 0), lag: p.lag, tail: Math.max(0, p.tail), p }));
        const sit = (hx, kx, far) => {
          const kn = [kx, hip + 2.2], an = [kx + 1.5, hip + 6.4];
          px(f, pipe([[hx, hip + 0.5, 2.1], [kn[0], kn[1], 1.75], [an[0], an[1], 1.45]], pick(far ? farLeg : leg3)));
          put(f, (far ? farBoots : look.boots)[0], R(an[0] - 3.6), R(an[1]));
        };

        const up = nearA.w[1] < sN[1] - 1.5 && !(p.sw && p.aa < -0.9);
        if (!isAutoStand) {
          part('奥の腕', () => { drawArm(sF, farA, 1); if (!twoGrip) fist(gF, 1); });
          if (twoGrip) part(up ? '上げた奥拳' : '奥の握り拳', () => fist(gF, 1));
        }
        part('奥の脚', () => M ? sit(-2.4, -8.2, 1) : drawLeg(p.ff, -1.9, p.fk, p.ft, 1));
        part(p.nt === 3 ? '蹴る脚' : '手前の脚', () => M ? sit(2.2, -4.6, 0) : drawLeg(p.nf, p.nt === 3 ? -2.2 : 1.9, p.nk, p.nt, 0));
        part('胴', () => {
          const T = sk ? look.torso.slice(0, 7) : look.torso, n = T.length;
          if (sk) {
            if (isAutoStand) {
              const fl = sk.flare * 0.75, foldStr = sk.len >= 7 ? smoothFold(sk.s) : sk.s;
              hem(f, hip, t => [mix(-5.2, -5.2 - fl, t), mix(4.2, 4.2 + fl, t)], foldStr, 0, sk.hem);
            } else {
              const at = q => q[0] * 0.72, a = p.nt === 3 ? -2 : Math.min(at(p.nf), at(p.ff)), b = p.nt === 3 ? 2 : Math.max(at(p.nf), at(p.ff));
              const t1 = Math.max(0, p.tail), sway = S(p.lag - 1) * p.amp * 0.4;
              const l = Math.min(-5 - sk.flare, a - 2.4), r = Math.max(4 + sk.flare, b + 2.4) + t1 * 2.2;
              hem(f, hip, t => { const e = t < 0 ? 0 : Math.pow(t, 0.8); return [mix(-5, l, e) + sway * t, mix(4, r, e) + sway * t]; }, sk.s, t1 * 2.4, sk.hem);
            }
          }
          T.forEach((r, j) => {
            const s = R(nx * Math.max(0, 1 - j / 7));
            put(f, [r], s + look.torsoX, top + j, { rim: (!sk && j === n - 1) || j === 0 ? 1 : 0 });
          });
        });
        part(up ? '上げた腕' : '手前の腕', () => drawArm(sN, nearA, 0));
        part(up ? '上げた拳' : '手前の拳', () => fist(gN, 0));
        if (p.wp && A.draw) {
          const g = bowed ? gF : gN;
          part(bowed ? '弓' : up ? '上げた武器' : '低い武器', () => A.draw(f, { x: g[0], y: g[1], a: wa, pull: p.pull, ar: p.ar, hand: gN }));
          if (A.over) part('低い武器', () => A.over(f, { x: g[0], y: g[1], pull: p.pull, ar: p.ar, hand: gN }));
        }
      }
      part.go(); f.pop();
    }
    return draw;
  }

  /* 乗り手の動き。共通の動きの前後で手を握りへ戻し、車輪の回りと機関の震えを足す。片手の武器なら奥の手は握ったまま */
  const FREE = ['great', 'axe', 'spear', 'bow', 'gun', 'magic', 'punch'];
  function ride(L, a) {
    const T = L.reduce((s, q) => s + q.d, 0), still = a === 'idle', free = FREE.includes(a.replace('attack_', ''));
    const u = v => { v = v < 0 ? 0 : v > 1 ? 1 : v; return v * v * (3 - 2 * v); };
    let t = 0, spin = 0;
    if (a === 'attack_kick') {
      const K = [[0, 0], [130, -0.6], [330, 10], [400, 11.5], [456, 0], [560, 0], [620, 2.4], [700, 0]];
      return L.map(q => {
        let i = 1; while (i < K.length - 1 && t > K[i][0]) i++;
        const A = K[i - 1], B = K[i], r = mix(A[1], B[1], u((t - A[0]) / (B[0] - A[0])));
        spin += t > 130 && t < 700 ? 0.8 : 0.1; t += q.d;
        return { d: q.d, p: Object.assign({}, q.p, { hn: 1, hf: 1, spin, rear: Math.max(0, r), nt: 0, ft: 0, y: r > 5 ? 0 : q.p.y, lean: r > 3 ? 0.12 : q.p.lean * 0.5, tw: 0 }) };
      });
    }
    return L.map((q, i) => {
      const k = still ? 1 : Math.max(1 - u(t / 115), u((t - T + 230) / 190));
      spin += still ? 0 : 0.35 + Math.max(0, q.p.tail) * 0.9; t += q.d;
      const hurtBoost = a === 'hurt' ? { hx: (q.p.hx || 0) * 1.5, lean: (q.p.lean || 0) * 1.25 } : {};
      return { d: q.d, p: Object.assign({}, q.p, hurtBoost, { jy: 0, hn: k, hf: free || (a === 'hurt' && k > 0) ? k : 1, spin, rev: still ? (i % 4 === 1 ? 1 : 0) : 0 }) };
    });
  }

  /* 乗り物が攻撃のあとで持ち場へ帰る動き */
  function homeward(kind) {
    const L = [], N = kind === 'leap' ? 22 : 26, D = 40;
    const u = (t, a, b) => { const v = Math.max(0, Math.min(1, (t - a) / (b - a))); return v * v * (3 - 2 * v); };
    let spin = 0;
    for (let i = 0; i < N; i++) {
      const t = i * D, p = { hn: 1, hf: 1, face: 0, lag: t / 160, amp: 1 };
      if (kind === 'leap') {
        const down = u(t, 0, 130) * (1 - u(t, 130, 210)), land = u(t, 640, 690) * (1 - u(t, 700, 860)), air = u(t, 150, 220) * (1 - u(t, 600, 660));
        spin = 0.2 + t / 190;
        Object.assign(p, { y: (down + land) * 2.4, jy: 0, run: air, spin, rear: air * 5, tail: 0, lean: air * 0.14 - (down + land) * 0.16 });
      } else {
        const hop = u(t, 0, 90) * (1 - u(t, 150, 240)), go = u(t, 150, 320) * (1 - u(t, 640, 820)), skid = u(t, 780, 850) * (1 - u(t, 900, 1010));
        spin += 0.12 + go * 0.95 + hop * 0.6;
        Object.assign(p, { y: skid * 1.6 + hop, spin, rear: hop * 7 + go * 1.4, rev: i % 2 ? go : 0, lean: hop * 0.16 - go * 0.12 + skid * 0.14 });
      }
      L.push({ d: D, p });
    }
    return L;
  }

  /* 乗り物の勢い */
  const LOAD = { sword: 60, great: 105, axe: 100, mace: 90, spear: 50, rapier: 34, bow: -40, gun: -80, magic: 50, punch: 50, kick: 110 };
  SL.momentum = (L, an) => {
    const k = an.replace('attack_', ''), A = an !== k && SL.arms[k], go = A && (A.go || [90, 420]), hit = A && (A.hit ? A.hit[0] : 460);
    const s = v => { v = v < 0 ? 0 : v > 1 ? 1 : v; return v * v * (3 - 2 * v); }, T = [0];
    L.forEach(q => T.push(T[T.length - 1] + q.d));
    const bumps = A ? [[hit, LOAD[k] || 50, (LOAD[k] || 50) * -0.35]] : an === 'back' ? [[60, -60, 60], [205, 80, 60], [830, -50, -30], [960, 90, 50]] : an === 'hurt' ? [[20, -50, 70]] : [];
    let i = 0, v = 0, f = 0, vf = 0, r = 0, vr = 0, d = 0, last = null;
    const out = [], h = 5, X = j => -((L[j].p.x) || 0);
    for (let t = 0; t < T[L.length]; t += h) {
      while (i < L.length - 1 && t >= T[i + 1]) i++;
      const u = (t - T[i]) / L[i].d;
      const x = mix(X(i), X(Math.min(L.length - 1, i + 1)), u) + (go ? 44 * s((t - go[0]) / (go[1] - go[0])) : 0) + (an === 'back' ? 60 * s((t - 170) / 620) : 0);
      const w = last === null ? 0 : (x - last) / h * 1000; last = x;
      const v0 = v; v += (w - v) * 0.2;
      const a = Math.max(-2600, Math.min(2600, (v - v0) / h * 1000));
      d += w * h / 1000;
      for (const b of bumps) if (t <= b[0] && b[0] < t + h) { vf += b[1]; vr += b[2]; }
      vf += (-267 * f - 9 * vf - a * 0.13) * h / 1000; f += vf * h / 1000;
      vr += (-267 * r - 9 * vr + a * 0.17) * h / 1000; r += vr * h / 1000;
      if (!out[i]) out[i] = { v, a, d, f: Math.max(-2, Math.min(3.4, f)), r: Math.max(-1.6, Math.min(3, r)) };
    }
    return out;
  };

  /* 移動（歩き・走り8コマ）。脚骨6.6px＆腕骨8.0pxの実寸に合わせた歩幅。走りは duty=0.35 で半歩ごとに滞空フレームが発生 */
  const foot = (u, run) => {
    const A = run ? 5.2 : 3.8, duty = run ? 0.35 : 0.5, lift = run ? 3.5 : 1.8;
    u -= Math.floor(u);
    if (u < duty) { const v = u / duty; return [-1 + 2 * v, 0, v > 0.68 ? 1 : 0, A]; }
    const v = (u - duty) / (1 - duty), e = v * v * (3 - 2 * v);
    return [1 - 2 * e, -S(v * PI) * lift, v < (run ? 0.75 : 0.6) ? 2 : 0, A];
  };
  function travel(run) {
    const N = 8, A = run ? 5.2 : 3.8, duty = run ? 0.35 : 0.5, L = [];
    for (let i = 0; i < N; i++) {
      const u = i / N, n = foot(u, run), f = foot(u + 0.5, run);
      const air = run && !(u % 0.5 < duty), dip = run ? (i % 4 === 1 ? 1 : 0) : (i % 4 < 2 ? 1 : 0);
      const w = run ? 4.8 : 3.4, sl = x => x * A * -0.08, yBase = run ? 4.6 : 6.2;
      L.push({
        d: run ? 65 : 95,
        p: {
          sf: 1, st: 0, y: dip, jy: air ? -2.2 : 0, lean: run ? -0.28 : -0.07, lag: u * PI * 2, amp: run ? 1.5 : 1.1, tail: run ? 0.5 : 0.14,
          nf: [n[0] * A + 1.3, n[1] + sl(n[0])], nt: n[2], ff: [f[0] * A - 1.3, f[1] + sl(f[0])], ft: f[2],
          nh: [-n[0] * w + (run ? -0.2 : 0.4), yBase - Math.abs(n[0]) * (run ? 1.4 : 0.4)],
          fh: [-f[0] * w - (run ? 0.6 : 0.4), yBase - Math.abs(f[0]) * (run ? 1.4 : 0.4)],
          nb: run ? 0.92 : 0.32, fb: run ? 0.92 : 0.32,
          ep: run ? [0.9, 0.45] : [0.85, 0.55], fp: run ? [0.9, 0.45] : [0.85, 0.55],
          em: run ? 2.5 : 1.5, fm: run ? 2.4 : 1.5
        }
      });
    }
    return L;
  }

  function rideOn(kind, run) {
    const L = [], N = 8, leap = kind === 'leap', T = leap ? PI * 2 / 1.5 : PI * 2 / 5 * (run ? 6 : 3);
    for (let i = 0; i < N; i++) {
      const u = i / N;
      L.push({ d: leap ? (run ? 60 : 95) : 55, p: { hn: 1, hf: 1, spin: u * T, run: leap ? (run ? 1 : 0.6) : 0, rev: !leap && i % (run ? 2 : 4) === 1 ? 1 : 0, y: leap && i % 4 < 2 ? 1 : 0, lean: run ? -0.1 : 0, tail: run ? (leap ? 0.1 : 0.3) : 0.05, rear: 0.01, lag: u * PI * 2, amp: run ? 1.4 : 1 } });
    }
    return L;
  }

  /* 新規冒険者追加用プリセット（ブーツ4種・拳・裾4規格）。heroes.js から直接呼べる */
  SL.heroPresets = {
    fist: (L, M, D, big) => big ? [`.${L}${L}.`, `${L}${L}${L}${M}`, `${L}${L}${M}${M}`, `.${M}${D}.`] : [`${L}${L}${M}`, `${L}${L}${M}`, `.${M}${D}`],
    boots: (L, M, D, Rk) => {
      const r = Rk || D;
      return [
        [`..${r}${M}${M}${D}`, `.${r}${M}${M}${L}${D}`, `${r}${M}${M}${M}${L}${D}`],
        [`...${r}${M}${D}`, `..${r}${M}${M}${D}`, `.${r}${M}${M}${D}.`, `${r}${M}${M}${D}..`],
        [`..${r}${M}${M}${D}`, `.${r}${M}${M}${D}.`, `${r}${M}${M}${D}..`, `.${D}${D}...`],
        [`.${D}${D}.`, `${r}${L}${M}${D}`, `${r}${M}${M}${M}`, `${r}${M}${M}${M}`, `${r}${M}${D}${D}`, `.${D}${D}.`]
      ];
    },
    skirt: (kind, s, hem) => {
      const Cfg = { short: [5, 0.7], mid: [6, 0.9], long: [8, 1.4], robe: [9, 1.7] }[kind] || [5, 0.7];
      return { len: Cfg[0], flare: Cfg[1], s, hem };
    }
  };

  SL.hero = look => {
    const frame = look.frame = { w: 152, h: 112, ox: 92, oy: 98 }, anims = {}, with_ = (L, arm) => L.map(q => ({ d: q.d, p: Object.assign({ arm }, q.p) }));
    anims.idle = SL.moves.idle; anims.hurt = SL.moves.hurt;
    for (const k in SL.arms) anims['attack_' + k] = with_(SL.moves.attack[k], k);
    if (look.mount) { for (const a in anims) anims[a] = ride(anims[a], a); anims.back = homeward(look.mount.home || 'turn'); }
    anims.walk = look.mount ? rideOn(look.mount.home, 0) : travel(0);
    anims.run = look.mount ? rideOn(look.mount.home, 1) : travel(1);
    if (look.mount && look.mount.motion) for (const a in anims) anims[a] = look.mount.motion(anims[a], a);
    return Object.assign({ draw: figure(look), base, anims }, frame);
  };
  SL.heroBase = base;
})(typeof window !== 'undefined' ? window : globalThis);
