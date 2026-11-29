(function (global) {
  'use strict';
  const NS = global.IKAI || (global.IKAI = Object.create(null));

  // 超インフレ数値を常に6〜7文字以内へ美しく収める（枠はみ出し・貫通を完全防止）
  const SUFFIX_EN = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc', 'Ud', 'Dd', 'Td'];
  const SUFFIX_JP = ['', '万', '億', '兆', '京', '垓', '𥝱', '穣', '溝', '澗', '正', '載'];

  let notationMode = 'en'; // 'en' | 'jp' | 'sci'

  function setMode(mode) {
    if (mode === 'en' || mode === 'jp' || mode === 'sci') notationMode = mode;
  }

  function getMode() {
    return notationMode;
  }

  function safe(n) {
    if (!Number.isFinite(n)) return 0;
    return n;
  }

  function format(value, digits) {
    const v = safe(value);
    const neg = v < 0 ? '-' : '';
    const abs = Math.abs(v);
    if (abs < 1000) {
      if (abs >= 100 || abs === Math.floor(abs)) return neg + Math.floor(abs).toString();
      return neg + abs.toFixed(digits !== undefined ? digits : 1).replace(/\.0$/, '');
    }

    if (notationMode === 'sci') {
      const exp = Math.floor(Math.log10(abs));
      const mant = abs / Math.pow(10, exp);
      return neg + mant.toFixed(2) + 'e' + exp;
    }

    if (notationMode === 'jp') {
      if (abs < 10000) return neg + Math.floor(abs).toString();
      const tier = Math.floor(Math.log10(abs) / 4);
      if (tier < SUFFIX_JP.length) {
        const scaled = abs / Math.pow(10000, tier);
        const dec = scaled >= 100 ? 0 : scaled >= 10 ? 1 : 2;
        return neg + scaled.toFixed(dec).replace(/\.0+$/, '') + SUFFIX_JP[tier];
      }
      const exp = Math.floor(Math.log10(abs));
      return neg + (abs / Math.pow(10, exp)).toFixed(2) + 'e' + exp;
    }

    // 標準短縮（K / M / B / T / Qa ...）
    const tier = Math.floor(Math.log10(abs) / 3);
    if (tier < SUFFIX_EN.length) {
      const scaled = abs / Math.pow(1000, tier);
      const dec = scaled >= 100 ? 0 : scaled >= 10 ? 1 : 2;
      return neg + scaled.toFixed(dec).replace(/\.0+$/, '') + SUFFIX_EN[tier];
    }
    const exp = Math.floor(Math.log10(abs));
    return neg + (abs / Math.pow(10, exp)).toFixed(2) + 'e' + exp;
  }

  function formatPercent(ratio) {
    const v = safe(ratio) * 100;
    if (v >= 1000) return format(v) + '%';
    return Math.round(v) + '%';
  }

  function formatMult(mult) {
    const v = safe(mult);
    if (v >= 1000) return '×' + format(v);
    if (v >= 10) return '×' + v.toFixed(1).replace(/\.0$/, '');
    return '×' + v.toFixed(2).replace(/0$/, '').replace(/\.$/, '');
  }

  NS.BigNum = Object.freeze({
    setMode,
    getMode,
    safe,
    format,
    formatPercent,
    formatMult
  });
})(window);
