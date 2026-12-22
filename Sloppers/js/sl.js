// 部品をまとめる小さな仕組み。SL('名前', ['使う部品', …], (部品, …) => { … return { 渡す物 }; })
// ES modules はファイルを直接開いた時（file://）に止められるので使わない。読みこむ順は index.html に書く。
(() => { 'use strict'; const box = new Map(); window.SL = (name, deps, make) => { box.set(name, Object.freeze(make(...deps.map(d => { if (!box.has(d)) throw new Error(name + ' の前に ' + d + ' が要る'); return box.get(d); })))); }; window.SL.get = n => box.get(n); })();
