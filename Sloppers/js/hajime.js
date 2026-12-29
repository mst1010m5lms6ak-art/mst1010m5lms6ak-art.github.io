/* 起動。記録を読み、画面を組み、舞台と旅を始める。知らせ（戦い・場所・もらった物）を、画面へつなぐ */
(function () {
  'use strict';
  var E = Gamen, load = document.getElementById('load'), cv = load.querySelector('canvas'), text = load.querySelector('p'), failed = false;
  function fail(s) { failed = true; text.textContent = s; load.classList.remove('off'); }
  function show(r) { var g = cv.getContext('2d'); g.fillStyle = '#14191a'; g.fillRect(0, 27, 78, 3); g.fillStyle = '#d08a35'; g.fillRect(1, 28, Math.round(76 * r), 1); }
  Slim.all(CHARAS); var G = Kiroku.load() || Sodachi.fresh(); if (!G.born) G.born = Date.now(); Sodachi.bind(G); cv.width = 78; cv.height = 30; G.team.slice(0, 3).forEach(function (id, i) { var c = E.canvas(26, 26); E.face(c, id); cv.getContext('2d').drawImage(c, i * 26, 0); }); show(0);
  Moji.load(); E.begin(); E.chizu(); E.nakama(); E.hoka();
  Kiroku.alone(function () { if (T) T.stop(); fail('別の画面で開いたので、ここでは止めました。こちらで続ける時は、この画面を開き直してください。'); });
  function lost() { fail('画面を描く準備ができませんでした。ほかのアプリを閉じてから、もう一度開いてください。'); }
  var T = null, t0 = performance.now(), saveT = 0; Daichi.hire(lost);
  Stage.start(document.getElementById('field'), null, function (s) {
    if (!s) return fail('この端末のブラウザでは動きません。新しい Safari か Chrome で開いてください。'); T = Tabi.create(s); T.on(hear); Kouka.create(s, T); E.join(T, s); E.dress(Chiri.site(G.at[0], G.at[1]).land); E.go('boken');
    T.each(function (dt) { saveT += dt; if (saveT > 12) { saveT = 0; Kiroku.save(); } }); T.play(); (function look() { if (failed) return; var r = Math.min(T.drawn, 1) * 0.6 + Daichi.ready(T.cam[0], T.cam[2]) * 0.4, late = performance.now() - t0; show(r); if (r >= 0.999 || late > 15000 && Daichi.ready(T.cam[0], T.cam[2]) === 1) load.classList.add('off'); else setTimeout(look, 100); })();
    window.addEventListener('resize', s.measure); if (window.ResizeObserver) new ResizeObserver(function () { s.measure(); }).observe(document.getElementById('stage'));
  });
  function hear(e) {
    var o, L = Chiri.LAND; switch (e.type) {
      case 'place': E.dress(e.land); if (e.name) E.say(e.name, e.out ? '外縁' : ''); break; case 'fight': if (e.boss) { var b = T.foes.filter(function (f) { return f.F.rank === 2; })[0]; if (b) E.boss(b); } break; case 'curtain': E.curtain(e.on); break; case 'lost': E.say(e.back ? '歯が立たず、引き返した' : e.mode === 'field' ? '隊が倒れた' : e.floor + (e.mode === 'tower' ? '階' : '本目') + 'で倒れた', e.mode === 'field' ? '野営地で休んで、弱い敵から出直す' : '元いた所へ戻る'); break; case 'camp': if (e.first) E.say('野営地を見つけた', '次からは、ここへ早く移れる'); break;
      case 'floor': E.say(e.mode === 'tower' ? e.floor + '階' : e.floor + '本目の道', e.boss ? '主がいる' : ''); if (E.now && E.now.id === 'boken') E.draw(); break; case 'mode': E.draw(); break; case 'goal': E.say('着いた', ''); break;
      case 'gain': o = e.gain; if (o.beat) E.say('主を倒した', '召喚石 100'); if (o.found) E.say('名所を見つけた', '召喚石 30'); if (o.doors) o.doors.forEach(function (d) { E.say(d.text, d.ask); }); if (o.beat || o.doors) Kiroku.save(); break;
    }
  }
  function keep() { if (T) Kiroku.save(); } document.addEventListener('visibilitychange', function () { if (document.hidden) keep(); }); window.addEventListener('pagehide', keep);
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () { });
  if ('serviceWorker' in navigator && location.protocol !== 'file:' && location.hash !== '#nosw') window.addEventListener('load', function () { navigator.serviceWorker.register(K.url('sw.js'), { scope: './' }).catch(function () { }); });
})();
