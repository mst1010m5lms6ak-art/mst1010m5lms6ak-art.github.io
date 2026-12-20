window.Sloppers.define("battle/vfx-canvas", function (get) {
  "use strict";

  const C = get("data/constants");
  const mf = get("core/math-format");

  // 画面振動・画面フラッシュ完全禁止、固定プール＋アイドル停止で60fps低発熱維持
  function createVfxLayer(canvasEl) {
    const MAX_EFFECTS = 40;
    const MAX_POPS = 32;
    const effects = [];
    const pops = [];
    let isDirty = false;
    let dmgSizeMode = "normal";

    function setDmgSize(mode) {
      dmgSizeMode = mode === "large" ? "large" : "normal";
    }

    function spawnEffect(kind, x, y, color, extra) {
      if (effects.length >= MAX_EFFECTS) effects.shift();
      effects.push({
        kind: kind,
        x: x,
        y: y,
        color: color || "#E88B2E",
        t: 0,
        dur: kind === "break" ? 0.52 : (kind === "mag" ? 0.42 : 0.32),
        angle: (Math.random() - 0.5) * 1.4,
        extra: extra || null
      });
      isDirty = true;
    }

    let popLane = 0;

    function spawnPopup(x, y, text, color, isCrit) {
      if (pops.length >= MAX_POPS) pops.shift();
      const laneOffsetY = (popLane % 3) * 11;
      const laneOffsetX = ((popLane % 3) - 1) * 10;
      popLane = (popLane + 1) % 6;
      pops.push({
        x: x + laneOffsetX,
        y: y + laneOffsetY,
        text: text,
        color: color || "#F4F4F0",
        isCrit: Boolean(isCrit),
        t: 0,
        dur: 0.58
      });
      isDirty = true;
    }

    function spawnHit(rect, dmgType, element, damage, crit, elMult) {
      const cx = rect.x + rect.w * 0.5;
      const cy = rect.y + rect.h * 0.52;
      const py = rect.y + Math.min(14, rect.h * 0.22);
      const col = (C.ELEMENTS[element] && C.ELEMENTS[element].color) || "#E88B2E";
      spawnEffect(dmgType === "mag" ? "mag" : "slash", cx, cy, col);
      const label = (crit ? "会心 " : "") + mf.fmt(damage);
      const txtCol = crit ? "#F4DB8D" : (elMult > 1 ? "#FF8A65" : "#F4F4F0");
      spawnPopup(cx, py, label, txtCol, crit);
    }

    function spawnBreak(rect) {
      const cx = rect.x + rect.w * 0.5;
      const cy = rect.y + rect.h * 0.52;
      spawnEffect("break", cx, cy, "#E3B02B");
      spawnPopup(cx, rect.y + 8, "BREAK!", "#F4DB8D", true);
    }

    function spawnHeal(rect, amount) {
      const cx = rect.x + rect.w * 0.5;
      const cy = rect.y + rect.h * 0.52;
      spawnEffect("heal", cx, cy, "#46D178");
      spawnPopup(cx, rect.y + Math.min(14, rect.h * 0.22), "+" + mf.fmt(amount), "#46D178", false);
    }

    function spawnText(rect, text, color) {
      const cx = rect.x + rect.w * 0.5;
      const py = rect.y + Math.min(14, rect.h * 0.22);
      spawnPopup(cx, py, text, color || "#C6CAD4", false);
    }

    function updateAndRender(dt) {
      if (!canvasEl) return;
      if (!isDirty && effects.length === 0 && pops.length === 0) return;

      const cw = canvasEl.clientWidth;
      const ch = canvasEl.clientHeight;
      if (cw <= 0 || ch <= 0) return;

      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const tw = Math.round(cw * dpr);
      const th = Math.round(ch * dpr);
      if (canvasEl.width !== tw || canvasEl.height !== th) {
        canvasEl.width = tw;
        canvasEl.height = th;
      }

      const ctx = canvasEl.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cw, ch);

      // 幾何学VFX描画（画面振動・画面フラッシュ一切なし）
      for (let i = effects.length - 1; i >= 0; i--) {
        const fx = effects[i];
        fx.t += dt;
        const p = fx.t / fx.dur;
        if (p >= 1) {
          effects.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - p);
        ctx.strokeStyle = fx.color;

        if (fx.kind === "slash") {
          const len = 32 + p * 28;
          ctx.lineWidth = 3 * (1 - p) + 1;
          ctx.beginPath();
          ctx.moveTo(fx.x - Math.cos(fx.angle) * len, fx.y - Math.sin(fx.angle) * len);
          ctx.lineTo(fx.x + Math.cos(fx.angle) * len, fx.y + Math.sin(fx.angle) * len);
          ctx.stroke();

          // 戦術ターゲットレティクル4隅ブラケット
          const r = 16 - p * 5;
          const b = 5;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(fx.x - r, fx.y - r + b); ctx.lineTo(fx.x - r, fx.y - r); ctx.lineTo(fx.x - r + b, fx.y - r);
          ctx.moveTo(fx.x + r - b, fx.y - r); ctx.lineTo(fx.x + r, fx.y - r); ctx.lineTo(fx.x + r, fx.y - r + b);
          ctx.moveTo(fx.x - r, fx.y + r - b); ctx.lineTo(fx.x - r, fx.y + r); ctx.lineTo(fx.x - r + b, fx.y + r);
          ctx.moveTo(fx.x + r - b, fx.y + r); ctx.lineTo(fx.x + r, fx.y + r); ctx.lineTo(fx.x + r, fx.y + r - b);
          ctx.stroke();
        } else if (fx.kind === "mag") {
          const r = 10 + p * 30;
          ctx.lineWidth = 2;
          ctx.beginPath();
          for (let k = 0; k < 6; k++) {
            const a = fx.angle + (k * Math.PI) / 3 + p * 0.8;
            const px = fx.x + Math.cos(a) * r;
            const py = fx.y + Math.sin(a) * r;
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.stroke();
        } else if (fx.kind === "break") {
          // 局所破砕片（8方向幾何学シャード）
          ctx.fillStyle = fx.color;
          for (let k = 0; k < 8; k++) {
            const a = (k * Math.PI) / 4 + 0.2;
            const dist = 10 + p * 46;
            const px = fx.x + Math.cos(a) * dist;
            const py = fx.y + Math.sin(a) * dist;
            const sz = 5 * (1 - p) + 1;
            ctx.fillRect(px - sz * 0.5, py - sz * 0.5, sz, sz);
          }
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(fx.x, fx.y, 12 + p * 44, 0, Math.PI * 2);
          ctx.stroke();
        } else if (fx.kind === "heal") {
          ctx.lineWidth = 2;
          for (let k = -1; k <= 1; k++) {
            const lx = fx.x + k * 14;
            const ly = fx.y + 10 - p * 28;
            ctx.beginPath();
            ctx.moveTo(lx, ly + 8);
            ctx.lineTo(lx, ly - 8);
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      // カンマ区切りダメージ数値ポップアップ（桁数自動スケールで枠外はみ出し防止）
      const baseFont = dmgSizeMode === "large" ? 16 : 13;
      for (let i = pops.length - 1; i >= 0; i--) {
        const pop = pops[i];
        pop.t += dt;
        const p = pop.t / pop.dur;
        if (p >= 1) {
          pops.splice(i, 1);
          continue;
        }
        const alpha = p < 0.7 ? 1 : (1 - p) / 0.3;
        const py = Math.max(14, Math.min(ch - 8, pop.y - (1 - Math.pow(1 - p, 2)) * 22));
        const lenShrink = pop.text.length > 10 ? 0.85 : 1.0;
        const fSize = Math.round((pop.isCrit ? baseFont + 2 : baseFont) * lenShrink);
        const clampedX = Math.max(36, Math.min(cw - 36, pop.x));

        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.font = "800 " + fSize + "px 'Hiragino Kaku Gothic ProN', 'Yu Gothic UI', sans-serif";
        ctx.textAlign = "center";
        ctx.lineWidth = 4;
        ctx.strokeStyle = "#0E1014";
        ctx.strokeText(pop.text, clampedX, py);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, clampedX, py);
        ctx.restore();
      }

      isDirty = effects.length > 0 || pops.length > 0;
    }

    function clear() {
      effects.length = 0;
      pops.length = 0;
      isDirty = true;
      updateAndRender(0);
    }

    return {
      setDmgSize: setDmgSize,
      spawnHit: spawnHit,
      spawnBreak: spawnBreak,
      spawnHeal: spawnHeal,
      spawnText: spawnText,
      updateAndRender: updateAndRender,
      clear: clear
    };
  }

  return {
    createVfxLayer: createVfxLayer
  };
});
