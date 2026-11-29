(function (global) {
  'use strict';
  const NS = global.IKAI || (global.IKAI = Object.create(null));

  // 低発熱60fps Canvas 2Dレンダラー（固定長オブジェクトプール＋紋章幾何学ユニット描画）
  let canvas = null;
  let ctx = null;
  let width = 320;
  let height = 220;
  let dpr = 1;
  let clock = 0;

  // 固定長プール（GCゼロで発熱防止）
  const particles = Array.from({ length: 84 }, () => ({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, r: 2, color: '#fff' }));
  const projs = Array.from({ length: 24 }, () => ({ active: false, sx: 0, sy: 0, tx: 0, ty: 0, t: 0, dur: 0.22, color: '#fff', big: false }));
  const texts = Array.from({ length: 28 }, () => ({ active: false, x: 0, y: 0, vy: -32, text: '', color: '#fff', life: 0, maxLife: 0.85, scale: 1 }));
  const waves = Array.from({ length: 14 }, () => ({ active: false, x: 0, y: 0, r: 4, maxR: 80, life: 0, maxLife: 0.45, color: '#fff' }));
  let banner = { active: false, text: '', color: '#e6b85c', life: 0 };

  function init(canvasEl) {
    canvas = canvasEl;
    ctx = canvas.getContext('2d', { alpha: false });
    resize();
  }

  function resize() {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;
    // 発熱抑制のため最大DPRを2に制御（iPhone Retinaでも鮮明かつ軽量）
    dpr = Math.min(global.devicePixelRatio || 1, 2);
    width = Math.floor(rect.width);
    height = Math.floor(rect.height);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function spawnParticle(x, y, color, speed) {
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      if (!p.active) {
        const ang = Math.random() * Math.PI * 2;
        const spd = (speed || 55) * (0.4 + Math.random() * 0.9);
        p.active = true;
        p.x = x; p.y = y;
        p.vx = Math.cos(ang) * spd;
        p.vy = Math.sin(ang) * spd;
        p.life = 0.45 + Math.random() * 0.35;
        p.maxLife = p.life;
        p.r = 1.6 + Math.random() * 2.2;
        p.color = color;
        return;
      }
    }
  }

  function spawnProj(sx, sy, tx, ty, color, big) {
    for (let i = 0; i < projs.length; i++) {
      const p = projs[i];
      if (!p.active) {
        p.active = true;
        p.sx = sx; p.sy = sy; p.tx = tx; p.ty = ty;
        p.t = 0; p.dur = big ? 0.28 : 0.19;
        p.color = color; p.big = Boolean(big);
        return;
      }
    }
  }

  function spawnText(x, y, text, color, scale) {
    // 多段ヒット時のダメージ数値同士の衝突を自動回避するスマートスロット配置
    let sx = Math.max(24, Math.min(width - 24, x));
    let sy = Math.max(30, Math.min(height - 14, y));
    for (let attempt = 0; attempt < 5; attempt++) {
      let clash = false;
      for (let j = 0; j < texts.length; j++) {
        const o = texts[j];
        if (!o.active) continue;
        if (Math.abs(o.x - sx) < 30 && Math.abs(o.y - sy) < 13) {
          clash = true;
          break;
        }
      }
      if (!clash) break;
      sy = Math.max(28, sy - 13);
      sx = Math.max(24, Math.min(width - 24, sx + (attempt % 2 === 0 ? 14 : -14)));
    }
    for (let i = 0; i < texts.length; i++) {
      const t = texts[i];
      if (!t.active) {
        t.active = true;
        t.x = sx; t.y = sy; t.vy = -24;
        t.text = text; t.color = color;
        t.life = 0.72; t.maxLife = 0.72;
        t.scale = scale || 1;
        return;
      }
    }
  }

  function spawnWave(x, y, color, maxR) {
    for (let i = 0; i < waves.length; i++) {
      const w = waves[i];
      if (!w.active) {
        w.active = true;
        w.x = x; w.y = y;
        w.r = 6; w.maxR = maxR || 55;
        w.life = 0.38; w.maxLife = 0.38;
        w.color = color;
        return;
      }
    }
  }

  function ingestBattleFx(fxList) {
    for (let i = 0; i < fxList.length; i++) {
      const f = fxList[i];
      if (f.type === 'proj') {
        spawnProj(f.sx * width, f.sy * height, f.tx * width, f.ty * height, f.color, f.big);
      } else if (f.type === 'dmg' || f.type === 'text') {
        // ユニット名・本体と重ならないよう頭上さらに高い位置＆左右オフセットでポップアップ
        const sideShift = (Math.random() < 0.5 ? -1 : 1) * (10 + Math.random() * 12);
        const popY = Math.max(30, f.y * height - 22);
        spawnText(f.x * width + sideShift, popY, f.text, f.color, f.scale);
      } else if (f.type === 'burst') {
        const cnt = Math.min(14, f.count || 8);
        for (let k = 0; k < cnt; k++) spawnParticle(f.x * width, f.y * height, f.color, 85);
        spawnWave(f.x * width, f.y * height, f.color, 52);
      } else if (f.type === 'ult_wave') {
        spawnWave(f.x * width, f.y * height, f.color, 110);
        for (let k = 0; k < 10; k++) spawnParticle(f.x * width, f.y * height, f.color, 110);
        banner = { active: true, text: f.label, color: f.color, life: 1.1 };
      } else if (f.type === 'ring' || f.type === 'slash') {
        spawnWave(f.x * width, f.y * height, f.color, 40);
      } else if (f.type === 'banner') {
        banner = { active: true, text: f.text, color: f.color, life: 1.4 };
      }
    }
  }

  function getThemePalette() {
    const t = document.documentElement.getAttribute('data-theme') || 'fusion';
    if (t === 'parchment') {
      return { bg1: '#eee4d0', bg2: '#dfd1b6', grid: 'rgba(28,23,18,0.09)', text: '#1c1712', textSub: '#5a4e42', panel: 'rgba(245,238,224,0.88)' };
    }
    if (t === 'crimson') {
      return { bg1: '#050507', bg2: '#0f080b', grid: 'rgba(255,42,68,0.12)', text: '#ffffff', textSub: '#c8c8d6', panel: 'rgba(12,12,16,0.88)' };
    }
    return { bg1: '#090d17', bg2: '#111829', grid: 'rgba(56,232,255,0.08)', text: '#f2f5fc', textSub: '#a8b5cf', panel: 'rgba(11,15,25,0.86)' };
  }

  function drawPolygon(cx, cy, r, sides, rot) {
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
      const a = rot + (i * Math.PI * 2) / sides;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function drawUnit(u, pal) {
    const realm = NS.Config.REALMS[u.realm] || NS.Config.REALMS.tech;
    const lunge = u.actionAnim > 0 ? Math.sin((u.actionAnim / 0.28) * Math.PI) * (u.side === 'ally' ? 16 : -16) : 0;
    const bob = u.alive ? Math.sin(clock * 2.8 + u.homeY * 9) * 2.2 : 0;
    const cx = u.x * width + lunge;
    const cy = u.y * height + bob;
    const compactScale = height < 200 ? Math.max(0.76, height / 215) : 1;
    const baseR = (u.isBoss ? 20 : (u.side === 'ally' ? 14 : 12.5)) * compactScale;

    ctx.save();
    if (!u.alive) ctx.globalAlpha = 0.25;

    // 詠唱オーラ
    if (u.casting && u.alive) {
      const pct = Math.min(1, u.castTimer / u.castDuration);
      ctx.beginPath();
      ctx.arc(cx, cy, baseR + 8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
      ctx.strokeStyle = '#ffd15c';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    // 結界リング
    if (u.shield > 0 && u.alive) {
      ctx.beginPath();
      ctx.arc(cx, cy, baseR + 5, 0, Math.PI * 2);
      ctx.strokeStyle = '#45d0ff';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 界域ごとの幾何学紋章ユニット（キャライラスト一切なし）
    const rot = clock * (u.side === 'ally' ? 0.8 : -0.9);
    ctx.fillStyle = u.hitFlash > 0 ? '#ffffff' : pal.panel;
    ctx.strokeStyle = u.hitFlash > 0 ? '#ffffff' : realm.color;
    ctx.lineWidth = u.isBoss ? 2.4 : 1.7;

    if (realm.motif === 'hex') {
      drawPolygon(cx, cy, baseR, 6, rot * 0.4);
      ctx.fill(); ctx.stroke();
      drawPolygon(cx, cy, baseR * 0.52, 6, -rot);
      ctx.stroke();
    } else if (realm.motif === 'circle') {
      ctx.beginPath(); ctx.arc(cx, cy, baseR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      drawPolygon(cx, cy, baseR * 0.68, 4, rot);
      ctx.stroke();
    } else if (realm.motif === 'diamond') {
      drawPolygon(cx, cy, baseR * 1.08, 4, 0);
      ctx.fill(); ctx.stroke();
      drawPolygon(cx, cy, baseR * 0.56, 4, Math.PI / 4 + rot * 0.5);
      ctx.stroke();
    } else {
      drawPolygon(cx, cy, baseR * 1.05, 5, rot * 0.6);
      ctx.fill(); ctx.stroke();
      drawPolygon(cx, cy, baseR * 0.5, 3, -rot * 1.1);
      ctx.stroke();
    }

    // 中央コア点
    ctx.beginPath();
    ctx.arc(cx, cy, u.isBoss ? 4.5 : 3, 0, Math.PI * 2);
    ctx.fillStyle = realm.color;
    ctx.fill();

    // ユニット直下の名前＆リアルタイム状態ミニタグ＆HPバー
    const barW = u.isBoss ? 58 : 42;
    const barY = cy + baseR + 5;
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(cx - barW / 2, barY, barW, 3.5);
    const hpRatio = Math.max(0, Math.min(1, u.hp / Math.max(1, u.maxHp)));
    ctx.fillStyle = u.side === 'ally' ? (hpRatio < 0.35 ? '#ff4a60' : '#3de09c') : (u.isBoss ? '#ff2a44' : '#f5a642');
    ctx.fillRect(cx - barW / 2, barY, barW * hpRatio, 3.5);

    ctx.font = '700 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = pal.text;
    ctx.fillText(u.name, cx, cy - baseR - 5);

    if (u.alive && u.stateText) {
      ctx.font = '700 8px monospace';
      ctx.fillStyle = u.stateType === 'ult' ? '#ffd15c' : u.stateType === 'cast' ? '#c98aff' : u.stateType === 'debuff' ? '#ff6b7a' : pal.textSub;
      ctx.fillText(u.stateText, cx, barY + 11);
    }

    ctx.restore();
  }

  function render(rawDt, isLiveBattleVisible) {
    if (!ctx || !canvas) return;
    clock += rawDt;
    const fx = NS.Battle.consumeFxQueue();
    if (isLiveBattleVisible) ingestBattleFx(fx);

    const pal = getThemePalette();
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, pal.bg1);
    grad.addColorStop(1, pal.bg2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // 幾何学パースグリッド＆四界境界リング（世界観混在背景）
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    const step = 28;
    ctx.beginPath();
    for (let x = (clock * 12) % step; x < width; x += step) {
      ctx.moveTo(x, 0); ctx.lineTo(x, height);
    }
    for (let y = 0; y < height; y += step) {
      ctx.moveTo(0, y); ctx.lineTo(width, y);
    }
    ctx.stroke();

    // 中央の境界二重円（古儀×機工）
    ctx.save();
    ctx.translate(width * 0.5, height * 0.5);
    ctx.rotate(clock * 0.14);
    ctx.strokeStyle = pal.grid;
    ctx.beginPath();
    ctx.arc(0, 0, Math.min(width, height) * 0.36, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, Math.min(width, height) * 0.25, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    if (!isLiveBattleVisible) return;

    const snap = NS.Battle.getSnapshot();
    const S = NS.State.get();

    // 味方3×3隣接シナジーリンク線
    ctx.strokeStyle = 'rgba(230, 184, 92, 0.24)';
    ctx.lineWidth = 1;
    for (let i = 0; i < snap.allies.length; i++) {
      const a = snap.allies[i];
      if (!a.alive) continue;
      for (let j = i + 1; j < snap.allies.length; j++) {
        const b = snap.allies[j];
        if (!b.alive) continue;
        const r1 = Math.floor(a.cell / 3), c1 = a.cell % 3;
        const r2 = Math.floor(b.cell / 3), c2 = b.cell % 3;
        if (Math.abs(r1 - r2) + Math.abs(c1 - c2) === 1) {
          ctx.beginPath();
          ctx.moveTo(a.x * width, a.y * height);
          ctx.lineTo(b.x * width, b.y * height);
          ctx.stroke();
        }
      }
    }

    // ユニット描画
    for (let i = 0; i < snap.allies.length; i++) drawUnit(snap.allies[i], pal);
    for (let i = 0; i < snap.enemies.length; i++) drawUnit(snap.enemies[i], pal);

    // 衝撃波
    for (let i = 0; i < waves.length; i++) {
      const w = waves[i];
      if (!w.active) continue;
      w.life -= rawDt;
      if (w.life <= 0) { w.active = false; continue; }
      const p = 1 - w.life / w.maxLife;
      ctx.save();
      ctx.globalAlpha = 1 - p;
      ctx.strokeStyle = w.color;
      ctx.lineWidth = 2.2 * (1 - p) + 0.5;
      ctx.beginPath();
      ctx.arc(w.x, w.y, w.r + (w.maxR - w.r) * p, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 弾道・軌跡
    for (let i = 0; i < projs.length; i++) {
      const pr = projs[i];
      if (!pr.active) continue;
      pr.t += rawDt;
      if (pr.t >= pr.dur) { pr.active = false; continue; }
      const p = pr.t / pr.dur;
      const px = pr.sx + (pr.tx - pr.sx) * p;
      const py = pr.sy + (pr.ty - pr.sy) * p;
      const tail = Math.max(0, p - 0.28);
      const tx = pr.sx + (pr.tx - pr.sx) * tail;
      const ty = pr.sy + (pr.ty - pr.sy) * tail;
      ctx.save();
      ctx.strokeStyle = pr.color;
      ctx.lineWidth = pr.big ? 3.5 : 2;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(px, py);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(px, py, pr.big ? 3.2 : 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // パーティクル
    for (let i = 0; i < particles.length; i++) {
      const pt = particles[i];
      if (!pt.active) continue;
      pt.life -= rawDt;
      if (pt.life <= 0) { pt.active = false; continue; }
      pt.x += pt.vx * rawDt;
      pt.y += pt.vy * rawDt;
      pt.vx *= 0.94; pt.vy *= 0.94;
      ctx.save();
      ctx.globalAlpha = pt.life / pt.maxLife;
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - pt.r * 0.5, pt.y - pt.r * 0.5, pt.r, pt.r);
      ctx.restore();
    }

    // ダメージ・回復ポップアップ
    for (let i = 0; i < texts.length; i++) {
      const t = texts[i];
      if (!t.active) continue;
      t.life -= rawDt;
      if (t.life <= 0) { t.active = false; continue; }
      t.y += t.vy * rawDt;
      t.vy *= 0.92;
      ctx.save();
      ctx.globalAlpha = Math.min(1, (t.life / t.maxLife) * 1.4);
      ctx.font = '800 ' + Math.round(11 * t.scale) + 'px monospace';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(0,0,0,0.75)';
      ctx.lineWidth = 2.5;
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
      ctx.restore();
    }

    // 上端専用ティッカー帯（高さ22px：法則・奥義バナー・コンボを分離表示しユニットと絶対非衝突）
    ctx.save();
    ctx.fillStyle = pal.panel;
    ctx.fillRect(0, 0, width, 21);
    ctx.strokeStyle = banner.active ? banner.color : pal.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 21);
    ctx.lineTo(width, 21);
    ctx.stroke();

    if (snap.wave && snap.wave.mutator) {
      ctx.font = '700 9.5px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillStyle = pal.textSub;
      ctx.fillText('法則:' + snap.wave.mutator.name, 6, 14);
    }

    if (banner.active) {
      banner.life -= rawDt;
      if (banner.life <= 0) {
        banner.active = false;
      } else {
        ctx.globalAlpha = Math.min(1, banner.life * 2.2);
        ctx.font = '800 10.5px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = banner.color;
        ctx.fillText(banner.text, width * 0.5, 14);
        ctx.globalAlpha = 1;
      }
    }

    if (snap.combo >= 2) {
      ctx.font = '900 10.5px monospace';
      ctx.textAlign = 'right';
      ctx.fillStyle = '#e6b85c';
      ctx.fillText(snap.combo + ' CHAIN', width - 6, 14);
    }
    ctx.restore();

    if (S && S.paused) {
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(0, 21, width, height - 21);
      ctx.font = '900 14px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffd15c';
      ctx.fillText('PAUSED // 一時停止中', width / 2, height / 2);
      ctx.restore();
    }
  }

  NS.CanvasRenderer = Object.freeze({
    init,
    resize,
    render
  });
})(window);
