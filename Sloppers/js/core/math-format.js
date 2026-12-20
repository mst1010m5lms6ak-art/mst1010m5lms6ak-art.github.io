window.Sloppers.define("core/math-format", function () {
  "use strict";

  const MAX_SAFE = 9007199254740991;

  function safeAdd(a, b) {
    const x = Number.isFinite(a) ? a : 0;
    const y = Number.isFinite(b) ? b : 0;
    const s = x + y;
    if (!Number.isFinite(s)) return MAX_SAFE;
    if (s > MAX_SAFE) return MAX_SAFE;
    if (s < -MAX_SAFE) return -MAX_SAFE;
    return s;
  }

  function safeMul(a, b) {
    const x = Number.isFinite(a) ? a : 0;
    const y = Number.isFinite(b) ? b : 0;
    const p = x * y;
    if (!Number.isFinite(p)) return MAX_SAFE;
    if (p > MAX_SAFE) return MAX_SAFE;
    if (p < -MAX_SAFE) return -MAX_SAFE;
    return p;
  }

  function fmt(num) {
    if (typeof num === "bigint") {
      return addCommas(num.toString());
    }
    const n = Number(num);
    if (!Number.isFinite(n)) return "0";
    const rounded = Math.round(n);
    if (Math.abs(rounded) >= 1e15) {
      return addCommas(BigInt(Math.trunc(rounded)).toString());
    }
    return addCommas(String(rounded));
  }

  function addCommas(str) {
    const neg = str.startsWith("-");
    const digits = neg ? str.slice(1) : str;
    let out = "";
    const len = digits.length;
    for (let i = 0; i < len; i++) {
      if (i > 0 && (len - i) % 3 === 0) out += ",";
      out += digits[i];
    }
    return neg ? "-" + out : out;
  }

  function fmtSigned(num) {
    const n = Math.round(Number(num) || 0);
    if (n > 0) return "+" + fmt(n);
    if (n < 0) return fmt(n);
    return "±0";
  }

  function fmtPct(val, decimals) {
    const n = Number(val);
    if (!Number.isFinite(n)) return "0%";
    const d = decimals === undefined ? 0 : decimals;
    return n.toFixed(d) + "%";
  }

  function fmtDuration(sec) {
    const s = Math.max(0, Math.floor(Number(sec) || 0));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const r = s % 60;
    if (h > 0) return h + "時間" + String(m).padStart(2, "0") + "分" + String(r).padStart(2, "0") + "秒";
    if (m > 0) return m + "分" + String(r).padStart(2, "0") + "秒";
    return r + "秒";
  }

  return {
    MAX_SAFE: MAX_SAFE,
    safeAdd: safeAdd,
    safeMul: safeMul,
    fmt: fmt,
    fmtSigned: fmtSigned,
    fmtPct: fmtPct,
    fmtDuration: fmtDuration
  };
});
