/* 絵を描く係。画面とは別の所で動く（Worker）ので、描くのに時間がかかっても、動きが引っかからない。
   同じ物を2つ動かす。1つは動き（関節の数字）を作る係、もう1つは絵を描く係。
   絵の係は、頼まれた「誰の、どの動きの、何番目のコマか」を描いて、色と面の向きを返す。返した物を置き場に置くのは stage.js。
   index.html を直接ダブルクリックで開いた時などは、この係を呼べない。その時は stage.js が自分で描く */
'use strict';
importScripts('dot.js', 'bone.js', 'eye.js', 'chara.js', 'hair.js', 'pose.js', 'slim.js', 'motion.js', 'battle-chara.js', 'chara-kishi.js', 'chara-yubin.js', 'chara-bike.js', 'chara-bike2.js', 'chara-kikori.js', 'chara-kobushi.js', 'chara-shinwa.js', 'chara-sf.js', 'chara-gakuen.js', 'chara-ranobe.js', 'teki.js', 'teki-slime.js', 'teki-ryu.js', 'teki-robo.js', 'teki-ika.js', 'teki-tako.js');
Slim.all(CHARAS);
var WHO = {}; CHARAS.concat(TEKI).forEach(function (c) { WHO[c.name] = c; });
onmessage = function (e) {
  var q = e.data, ch = WHO[q.who];
  if (q.clip) { Motion.give(ch, q.name, q.clip); return; }                  // できた動きを受け取る
  if (q.make) { postMessage({ who: q.who, name: q.name, clip: Motion.get(ch, q.name, 'right') }); return; }      // 動きを作る
  var c = Pose.steady(ch, Motion.get(ch, q.name, q.dir), q.i, q.st), m = c.normal.data, rg = new Uint8Array(m.length / 2);
  for (var a = 0, b = 0; a < m.length; a += 4) { rg[b++] = m[a]; rg[b++] = m[a + 1]; }
  /* 覚えている絵と同じ物を渡すと、渡した後に使えなくなる。だから写しを渡す */
  var color = new Uint8ClampedArray(c.color.data); postMessage({ key: q.key, color: color.buffer, normal: rg.buffer }, [color.buffer, rg.buffer]);
};
