/* 世界の設計図。36の地域を曲がった境で割り付け、一升 16×8点 の升目で「歩ける所・歩けない所・水・道・建物」を決める。地面はどこも平らで、段差は無い。
   絵は描かない。同じ種から必ず同じ形ができるので、絵を描く裏方(land.js)と歩く側(field.js)が、同じ関数を別々に呼んでも食い違わない。
   境の形は 576×1152 の小さな割り付け図で決め、それを縦横 K 倍（広さ10倍）に引きのばす。建物が通れなくするのは足もとの敷地だけで、裏へ回れる */
(function (G) {
  'use strict';
  const SL = G.SL, imul = Math.imul, floor = Math.floor, min = Math.min, max = Math.max, abs = Math.abs, S = Math.sin;
  const TW = 16, TH = 8, CW = 96, CH = 192, NX = 6, NY = 6, K = 19 / 6; /* K: 小さな割り付け図から実際の世界への倍率。二乗すると約10 */
  function h2(x, y, s) { let h = imul(x | 0, 374761393) ^ imul(y | 0, 668265263) ^ imul(s | 0, 1274126177); h = imul(h ^ (h >>> 13), 1103515245); h ^= h >>> 16; h = imul(h, 2246822519); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; }
  function vn(x, y, s) { const i = floor(x), j = floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = h2(i, j, s), b = h2(i + 1, j, s), c = h2(i, j + 1, s), d = h2(i + 1, j + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
  const fb = (x, y, s) => vn(x, y, s) * 0.62 + vn(x * 2.13 + 7.3, y * 2.13 + 3.1, s + 1) * 0.27 + vn(x * 4.4 + 1.7, y * 4.4 + 9.2, s + 2) * 0.11;
  const rng = s => { let a = s | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = imul(a ^ a >>> 15, 1 | a); t = t + imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  /* 升の種類。0:地面 1:別の地面 2:車道や道 3:舗装 10:橋 13:街の外れの野原 は歩ける。4:水 5:よその地域の道 8:建物の敷地 11:置き物 12:茂み 14:世界の外側の海 15:よその地域 は通れない。
     rd は道の向き(1:縦 2:横 3:交差)。4 は曲がった土の道や川で、輪郭をぼかして描く印 */
  const WALK = [1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0];

  /* 地域の並び。下の段の左から、折り返しながら強くなる */
  const ORDER = 'sougen ekimae okujou yamazato yokocho drone dennou kanban suisou kashi jihanki densan jouki kanjou yuuen danchi yuki onshitsu kuukou sabaku taiyou kaitai bochi denwa kanchou kaitei shiokumi ichiba getsumen kidou kouku kousoku mokei kenpin chikurin hakushi'.split(' ');
  const AT = {}; ORDER.forEach((id, n) => { const r = floor(n / NX), c = n % NX; AT[id] = [r % 2 ? NX - 1 - c : c, NY - 1 - r]; });

  /* 地域の作り。L:区画の型 b:地面 p:別の地面 r:道 w:水 c:縁石や岸(型, 色, 草や雪の色) B:建物と出やすさ F:階数の幅 pr:道ばたの物 rim:林の物 o:街の外れの地面 pool:四角い池の出やすさ dec:地面の飾り
     wet:濡れた路面 pond:水の出やすさ nat:土の上に建つ家の型 */
  const q = (L, o) => Object.assign({ L, F: [2, 5], den: 0.4, dec: '', rim: '', pond: 0, neon: 0 }, o);
  const REG = {
    sougen: q('wild', { b: 'grass grass', p: 'lush meadow', r: 'dirt dirt', w: 'river', c: 'rock rockF grass', B: 'mill1 brick4 tank1', F: [1, 2], pr: 'oakTree5 oakSmall4 bush5 hay1 antenna0.8 solarP1 robotS0.5', rim: 'oakTree2 oakSmall3 bush2', dec: 'flR flY flB flW stone', pond: 0.3 }),
    ekimae: q('city', { b: 'tile whiteR', p: 'grass meadow', r: 'asph asph', w: 'river', c: 'curb whiteR whiteR', B: 'hall1 shop4 flat2 glass1', F: [2, 5], pr: 'planter3 bench3 kiosk1 signA2 lampS4 vend2 ledTree2', dec: 'manhole', o: 'grass meadow', rim: 'oakTree3 oakSmall3 bush2' }),
    okujou: q('city', { b: 'conc concF', p: 'grass weedG', r: 'plankD wood', w: 'aqua', c: 'brick brickF concF', B: 'flat4 tank2 hut3', F: [1, 3], pr: 'laundry4 antenna3 planter2 solarP2 barrels1 acU2', dec: 'bolt', o: 'grass weedG', rim: 'oakTree2 oakSmall3 bush3' }),
    yamazato: q('wild', { b: 'grass autumn', p: 'paddy paddy', r: 'dirt roadJ', w: 'river', c: 'rock stepF autumn', B: 'wood5 rack1', F: [1, 2], pr: 'mapleTree5 pineJ3 kaki1.4 toro1 jizo1 antenna0.8 robotS0.6 bush2', rim: 'mapleTree3 pineJ3', dec: 'leafR leafY stone flW', pond: 0.28 }),
    yokocho: q('city', { b: 'cobble blueG', p: 'plate iron', r: 'tile tileC', w: 'canal', c: 'brick blueG blueG', B: 'wood3 shop5 flat1', F: [2, 3], pr: 'andon3 stall2 vend2 signA2 crate2 toro1 barrels1', dec: 'puddle manhole', wet: 1, pool: 0.09, neon: 1, lane: 0, o: 'grass mossG', rim: 'pineJ3 oakSmall2 bush2 mossRock1' }),
    drone: q('yard', { b: 'conc concF', p: 'plate steel', r: 'asph asph', w: 'seaBay', c: 'curb concF concF', B: 'cont5 plant2 tank1', F: [1, 3], pr: 'crate3 padD2 drone3 bollard2 cableR2 lampS2 cone1', dec: 'bolt manhole', pool: 0.09, stripe: 1, o: 'grass weedG', rim: 'oakTree2 oakSmall3 bush2 weed2' }),
    dennou: q('city', { b: 'tile tileC', p: 'plate asph', r: 'asph asph', w: 'canal', c: 'curb tileC tileC', B: 'glass3 shop4 flat2', F: [3, 9], pr: 'vend2 stall1 holo1 hover1 cone1 lampS2 pole1 signA2', dec: 'puddle manhole', wet: 1, neon: 1, o: 'grass weedG', rim: 'ledTree3 oakTree2 oakSmall3 bush2' }),
    kanban: q('city', { b: 'tile coralT', p: 'tile yellowT', r: 'asph asphW', w: 'river', c: 'curb coralT coralT', B: 'shop6 glass1 hall0.6', F: [2, 5], pr: 'signA5 capsule2 kiosk2 arcade2 balloon1 bench1 lampS1', dec: 'manhole', o: 'grass lime', rim: 'oakTree3 oakSmall3 bush2' }),
    suisou: q('city', { b: 'tile mintT', p: 'deckP blueD', r: 'plate steel', w: 'aqua', c: 'curb mintT mintT', B: 'aqua4 flat3 glass1', F: [3, 7], pr: 'coolT3 planter2 bench2 lampS2 coralC1 signA1 jelly1', dec: 'puddle', pool: 0.09, wet: 1, o: 'sand sand', rim: 'palmT4 sandRock1 bush2' }),
    kashi: q('wild', { b: 'frost pinkG', p: 'frost mintG', r: 'waffle sponge', w: 'chocW', c: 'cake sponge pinkG', B: 'candy5 plant0.6', F: [1, 2], pr: 'lolly4 lollyG3 softC2 cane2 macaron2 cookie2 gummy2 robotS0.6', rim: 'lolly2 lollyG3 cane2', dec: 'jimmy jimmy2 chip', pond: 0.3 }),
    jihanki: q('wild', { b: 'litter mossG', p: 'tile blueG', r: 'tile mintT', w: 'aqua', c: 'curb steel mossG', B: 'shop2 rack2 cont2', F: [1, 3], pr: 'vend4 vendB3 ledTree4 bambooB2 mossRock2 capsule1 bench1', rim: 'ledTree6 vend1 vendB1 bambooB1', dec: 'fallB puddle', pond: 0.24, neon: 1, night: 1 }),
    densan: q('yard', { b: 'deckP navy', p: 'circuit navy', r: 'plate steel', w: 'cool', c: 'panel steel navy', B: 'rack5 plant1 glass1', F: [2, 4], pr: 'rackS4 coolT3 cableR3 lampS2 bollard2 signA1', dec: 'bolt', pool: 0.09, neon: 1, o: 'litter mossG', rim: 'oakTree2 oakSmall3 bush2 mossRock1' }),
    jouki: q('yard', { b: 'brick brickF', p: 'plate iron', r: 'plate iron', w: 'oil', c: 'brick brickF brickF', B: 'plant5 brick2 tank2', F: [2, 4], pr: 'boiler2 tank2 gearBig2 barrels3 lampG3 pipes1 crate2 railEnd1', dec: 'bolt oilS coal', pool: 0.09, o: 'dirt dirt', rim: 'deadTree3 oakSmall3 bush2' }),
    kanjou: q('city', { b: 'conc whiteR', p: 'grass lime', r: 'asph asphW', w: 'river', c: 'curb blueD whiteR', B: 'glass4 hall2 flat1', F: [3, 8], pr: 'lampS4 ledTree3 bench2 planter3 signA2 bollard1', dec: 'manhole', rail: 1, o: 'grass lime', rim: 'oakTree3 oakSmall3 bush2' }),
    yuuen: q('city', { b: 'check yellowT', p: 'grass lime', r: 'tile coralT', w: 'aqua', c: 'curb coral yellowT', B: 'candy1 tent3 shop3 dome1', F: [1, 3], pr: 'balloon4 capsule3 arcade3 kiosk2 ledTree2 bench2 signA1 statueM1', dec: 'jimmy jimmy2', o: 'grass lime', rim: 'oakTree3 oakSmall3 bush2' }),
    danchi: q('city', { b: 'conc concF', p: 'dirt dirt', r: 'asph asph', w: 'river', c: 'curb concF concF', B: 'flat7 shop2 cont1', F: [3, 6], pr: 'laundry2 bench2 acU2 crate1 oakSmall2 lampS2 cone1 vend1', dec: 'manhole', o: 'grass weedG', rim: 'oakTree3 oakSmall3 bush2 weed1' }),
    yuki: q('wild', { b: 'snow snow', p: 'ice ice', r: 'snow snowD', w: 'iceW', c: 'ice ice snow', B: 'brick3 dome1 rack1', F: [1, 2], pr: 'firSnow6 firSmall4 iceSpike1 snowRock2 snowman1 sled1 antenna1 robotS0.7', rim: 'firSnow4 firSmall3', dec: 'track twig stone', pond: 0.2 }),
    onshitsu: q('yard', { b: 'deckP whiteR', p: 'lush meadow', r: 'tile limeT', w: 'aqua', c: 'panel whiteR whiteR', B: 'dome5 white1 tank1', F: [1, 2], pr: 'podP5 planter4 oakSmall2 bush3 lampS2 drone1 anem1', dec: 'flR flB flW', pool: 0.09, o: 'lush meadow', rim: 'oakTree3 oakSmall3 bush3' }),
    kuukou: q('yard', { b: 'conc concF', p: 'grass weedG', r: 'asph asph', w: 'river', c: 'curb concF concF', B: 'hall3 plant1 glass1', F: [1, 3], pr: 'padD3 drone2 cone3 bollard2 trolley3 signA2 weed3 dish1', dec: 'dande stone', stripe: 1, o: 'grass weedG', rim: 'oakTree1 oakSmall3 bush2 weed3' }),
    sabaku: q('wild', { b: 'sand sand', p: 'dirt sandF', r: 'cobble sandF', w: 'oasis', c: 'rock sandF sand', B: 'stone4 tank1 tent2', F: [1, 3], pr: 'cactus4 sandRock3 palmT2 obelisk0.6 jars1 ribs1 weed2 robotS1.4 solarP1', rim: 'cactus3 sandRock2 palmT1', dec: 'bone scrub stone', pond: 0.16 }),
    taiyou: q('yard', { b: 'sand sand', p: 'deckP steel', r: 'conc concF', w: 'oasis', c: 'rock sandF sand', B: 'plant2 rack1 white1', F: [1, 2], pr: 'solarP9 beacon2 drone2 cableR1 cactus1 sandRock1 robotS1', dec: 'scrub stone', o: 'sand sand', rim: 'cactus3 sandRock2 palmT2' }),
    kaitai: q('yard', { b: 'dirt rust', p: 'plate iron', r: 'conc concF', w: 'oil', c: 'brick rust rust', B: 'cont4 plant3', F: [1, 3], pr: 'robotS7 robotL3 tyre1 barrels2 crate2 wreckCar2 cone1 cableR2', dec: 'bolt oilS tyre hub', pool: 0.09, o: 'dirt rust', rim: 'deadTree4 sandRock1 weed3' }),
    bochi: q('wild', { b: 'grass grave', p: 'dirt graveD', r: 'cobble graveD', w: 'bog', c: 'rock graveD grave', B: 'stone3 rack2', F: [1, 2], pr: 'deadTree4 graveB3 graveA4 graveC2 wispLamp2 gourd1 antenna1 robotS0.6', rim: 'deadTree3 graveB2', dec: 'tomb candleG leafR bone', pond: 0.24, night: 1 }),
    denwa: q('city', { b: 'cobble terraT', p: 'grass mossG', r: 'cobble terraT', w: 'river', c: 'brick terra terraT', B: 'wood5 rack1 shop2 flat1', F: [1, 4], pr: 'teleph5 pole3 toro2 cableR2 pineJ2 signA1 bench1', dec: 'leafY stone', lane: 0, o: 'grass mossG', rim: 'pineJ4 oakSmall3 bush2' }),
    kanchou: q('city', { b: 'tile whiteR', p: 'grass lime', r: 'asph asphW', w: 'aqua', c: 'curb blueD whiteR', B: 'mirror5 white2 hall1', F: [5, 12], pr: 'statueM2 planter4 bollard3 lampS3 bench1 ledTree1', dec: 'manhole', pool: 0.09, o: 'grass lime', rim: 'oakTree3 oakSmall3 bush2' }),
    kaitei: q('wild', { b: 'seabed seaS', p: 'lush seaD', r: 'seabed seaR2', w: 'cool', c: 'rock seaR seaS', B: 'aqua3 dome2 stone1', F: [1, 3], pr: 'kelpT5 coralA3 coralB2 coralC3 anem2 shellBig1 jelly2 chest0.6 robotS0.8 vend0.5', rim: 'kelpT4 coralA2 coralC2', dec: 'star shell polyp stone', pond: 0.2 }),
    shiokumi: q('yard', { pool: 0.2, b: 'plate steel', p: 'deckP mintT', r: 'plate steel', w: 'seaBay', c: 'panel steel steel', B: 'plant4 tank3', F: [2, 4], pr: 'pipes2 tank1 bollard3 coolT2 beacon3 cableR2 barrels2', dec: 'bolt oilS', o: 'sand sand', rim: 'palmT4 sandRock2 bush1' }),
    ichiba: q('city', { pool: 0.18, b: 'plankD wood', p: 'tile coralT', r: 'plankD wood', w: 'seaBay', c: 'brick coral wood', B: 'shop4 tent4 hut2', F: [1, 3], pr: 'stall5 crate3 barrels2 balloon2 kiosk2 andon1 sack1 cookie1', dec: 'shell', o: 'sand sand', rim: 'palmT5 sandRock1 bush1' }),
    getsumen: q('wild', { b: 'moon moon', p: 'moon moonD', r: 'deckP steel', w: 'iceW', c: 'rock moonF moon', B: 'dome3 white2 plant1', F: [1, 2], pr: 'moonRock4 crystalM2 moonSmall3 flagM1 dish1 rover1 robotS1 vend0.5', rim: 'moonRock4 moonSmall3', dec: 'foot shard stone', pond: 0.26 }),
    kidou: q('city', { b: 'deckP blueT', p: 'grass mintG', r: 'tile whiteR', w: 'aqua', c: 'panel blueD blueD', B: 'glass3 white3 hall2', F: [3, 10], pr: 'beacon3 ledTree3 bollard2 drone2 bench2 signA2 padD1', dec: 'bolt', pool: 0.09, o: 'grass meadow', rim: 'ledTree2 oakTree2 oakSmall3 bush2' }),
    kouku: q('yard', { b: 'moon moonF', p: 'plate yellow', r: 'plate steel', w: 'cool', c: 'panel yellow moonF', B: 'cont3 plant3 dome1', F: [1, 3], pr: 'robotL2 cone4 beacon3 crate2 cableR2 crystalM2 rover1 lampS1', dec: 'bolt shard', stripe: 1, o: 'moon moon', rim: 'moonRock3 moonSmall4 crystalM1' }),
    kousoku: q('wild', { b: 'grass weedG', p: 'broken road', r: 'broken road', w: 'bog', c: 'curb concF weedG', B: 'hall1 cont2 shop1', F: [1, 2], pr: 'slabH2 wreckCar2 lampH2 weed5 guard1 cone2 bush2 roadSign1 oakSmall2 robotS1', rim: 'slabH2 oakSmall3 bush2', dec: 'dande hub tyre stone', pond: 0.22 }),
    mokei: q('city', { b: 'check whiteT', p: 'grass lime', r: 'plankD wood', w: 'paint', c: 'cake sponge whiteT', B: 'toy6 glass1', F: [1, 4], pr: 'statueM4 capsule1 robotS2 balloon1 bollard2 lollyG2 planter1', dec: 'jimmy2', o: 'grass lime', rim: 'oakTree3 oakSmall3 bush2' }),
    kenpin: q('yard', { b: 'conc concF', p: 'plate yellow', r: 'deckP navy', w: 'oil', c: 'panel yellow concF', B: 'cont5 plant2 rack2', F: [2, 5], pr: 'crate5 trolley4 drone4 beacon2 signA1 cone1 robotL1', dec: 'bolt', stripe: 1, night: 1, o: 'grass weedG', rim: 'oakTree2 oakSmall3 bush2 weed1' }),
    chikurin: q('wild', { b: 'litter mossG', p: 'lush mossG', r: 'cobble stepF', w: 'river', c: 'rock stepF mossG', B: 'wood4 rack1', F: [1, 2], pr: 'bambooA6 bambooB6 shoot2 mossRock2 andon2 toro1 teleph0.6 robotS0.7', rim: 'bambooA4 bambooB4', dec: 'sasa fallB stone', pond: 0.24, night: 1 }),
    hakushi: q('city', { b: 'grid whiteT', p: 'grid blueT', r: 'grid whiteR', w: 'iceW', c: 'panel whiteT whiteT', B: 'white6 mirror1', F: [1, 9], pr: 'cubeW6 statueM1 beacon1 signA1 bollard1', dec: '', o: 'snow whiteT', rim: 'cubeW5 statueM1' })
  };
  const wl = s => { s = (s || '').replace(/signA([d.]*)/g, (m, n) => { n = (+(n || 1) / 3).toFixed(2); return 'signA' + n + ' signB' + n + ' signC' + n; }); const o = []; let t = 0; for (const w of (s || '').split(' ')) { const m = /^([a-zA-Z]+)([\d.]*)$/.exec(w); if (m) o.push([m[1], t += +(m[2] || 1)]); } return o; }, pickW = (L, u) => { if (!L.length) return null; u *= L[L.length - 1][1]; for (const e of L) if (u < e[1]) return e[0]; return L[L.length - 1][0]; };
  ORDER.forEach((id, n) => { const g = REG[id]; g.id = id; g.n = n; g.seed = 11 + n * 17; for (const k of ['B', 'pr', 'rim']) g[k + 'L'] = wl(g[k]); });

  /* ---- 地域の割り付け ---- 地域の芯を少しずつずらし、広さに差をつけ、ゆがめた目で一番近い芯を選ぶ。境はどこも曲がり、形も広さも地域ごとに違う。
     小さな割り付け図の上で決める。OWN:その升の地域 OW2:境の向こうの地域 EDG:境までの遠さ(図の上で2点きざみ)。本体と裏方で同じ答えになる */
  const GW = CW * NX, GH = CH * NY, WW = GW * K, WH = GH * K, BB = {}, MID = {}, LINK = {}; let OWN = null, OW2 = null, EDG = null;
  function divide() {
    if (OWN) return; const own = new Uint8Array(GW * GH), ow2 = new Uint8Array(GW * GH), edg = new Uint8Array(GW * GH), core = ORDER.map(id => { const [i, j] = AT[id]; return [(i + 0.5 + (h2(i, j, 911) - 0.5) * 0.4) * CW * TW, (j + 0.5 + (h2(i, j, 912) - 0.5) * 0.4) * CH * TH, (h2(i, j, 913) - 0.5) * 340]; });
    /* ゆがみは 32点きざみで決め、間はなめらかにつなぐ。大きな曲がり、中の張り出し、小さなぎざぎざの三つを重ねる */
    const GX = GW / 2 + 1, GY = GH / 4 + 1, wx = new Float32Array(GX * GY), wy = new Float32Array(GX * GY); for (let j = 0, n = 0; j < GY; j++) for (let i = 0; i < GX; i++, n++) { const x = i * 32, y = j * 32; wx[n] = (vn(x / 760, y / 760, 921) - 0.5) * 720 + (vn(x / 270, y / 270, 922) - 0.5) * 300 + (vn(x / 96, y / 96, 923) - 0.5) * 110; wy[n] = (vn(x / 760, y / 760, 931) - 0.5) * 720 + (vn(x / 270, y / 270, 932) - 0.5) * 300 + (vn(x / 96, y / 96, 933) - 0.5) * 110; }
    for (let by = 0; by < GH; by += 32) for (let bx = 0; bx < GW; bx += 16) { /* 256点の枡ごとに、届きうる芯だけを残す */ const mx = bx * TW + 128, my = by * TH + 128, L = core.map((c, n) => [Math.hypot(c[0] - mx, c[1] - my) - c[2], n]).sort((a, b) => a[0] - b[0]), near = L.filter(q => q[0] < L[1][0] + 1050).map(q => q[1]);
      for (let y = by; y < by + 32; y++) for (let x = bx; x < bx + 16; x++) { const gi = (y >> 2) * GX + (x >> 1), a = (x & 1) / 2, b = (y & 3) / 4, f = w => (w[gi] * (1 - a) + w[gi + 1] * a) * (1 - b) + (w[gi + GX] * (1 - a) + w[gi + GX + 1] * a) * b, X = x * TW + 8 + f(wx), Y = y * TH + 4 + f(wy); let d1 = 1e9, d2 = 1e9, n1 = 0, n2 = 0; for (const n of near) { const c = core[n], p = c[0] - X, q = c[1] - Y, d = Math.sqrt(p * p + q * q) - c[2]; if (d < d1) { d2 = d1; n2 = n1; d1 = d; n1 = n; } else if (d < d2) { d2 = d; n2 = n; } } const i = y * GW + x; own[i] = n1; ow2[i] = n2; edg[i] = min(255, (d2 - d1) / 4); } }
    /* 飛び地は、まわりの地域へ渡す */
    const lab = new Int32Array(GW * GH), comp = [], st = new Int32Array(GW * GH); for (let s = 0; s < own.length; s++) { if (lab[s]) continue; const o = own[s], id = comp.length + 1; let sp = 0, n = 0; st[sp++] = s; lab[s] = id; while (sp) { const i = st[--sp], x = i % GW; n++; if (x > 0 && !lab[i - 1] && own[i - 1] === o) { lab[i - 1] = id; st[sp++] = i - 1; } if (x < GW - 1 && !lab[i + 1] && own[i + 1] === o) { lab[i + 1] = id; st[sp++] = i + 1; } if (i >= GW && !lab[i - GW] && own[i - GW] === o) { lab[i - GW] = id; st[sp++] = i - GW; } if (i < own.length - GW && !lab[i + GW] && own[i + GW] === o) { lab[i + GW] = id; st[sp++] = i + GW; } } comp.push({ o, n, s }); }
    const big = {}; comp.forEach((c, i) => { if (!big[c.o] || comp[big[c.o] - 1].n < c.n) big[c.o] = i + 1; }); let odd = 0; comp.forEach((c, i) => { if (big[c.o] === i + 1) c.to = c.o; else { odd = 1; const j = c.s % GW ? c.s - 1 : c.s - GW; c.to = j >= 0 ? comp[lab[j] - 1].to : c.o; } }); if (odd) for (let i = 0; i < own.length; i++) { const t = comp[lab[i] - 1].to; if (t !== own[i]) { ow2[i] = own[i]; own[i] = t; edg[i] = 0; } }
    /* 囲む四角、まん中、隣どうしの境の升 */
    const B = ORDER.map(() => [1e9, 1e9, -1, -1, 0, 0, 0, 0]), pair = {}; for (let y = 0, i = 0; y < GH; y++) for (let x = 0; x < GW; x++, i++) { const o = own[i], b = B[o]; if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y; const e = edg[i]; if (e > b[7]) { b[7] = e; b[4] = b[5] = b[6] = 0; } if (e === b[7]) { b[4] += x; b[5] += y; b[6]++; } for (const j of [x < GW - 1 ? i + 1 : i, y < GH - 1 ? i + GW : i]) if (own[j] !== o) { const k = min(o, own[j]) * 64 + max(o, own[j]); (pair[k] || (pair[k] = [])).push(i); } }
    ORDER.forEach((id, n) => { const b = B[n]; let mx = floor(b[4] / b[6]), my = floor(b[5] / b[6]); if (own[my * GW + mx] !== n) { let d0 = 1e9, bx = mx, by = my; for (let y = b[1]; y <= b[3]; y += 2) for (let x = b[0]; x <= b[2]; x++) { const i = y * GW + x; if (own[i] !== n || edg[i] < b[7] * 0.7) continue; const d = Math.hypot(x - mx, (y - my) / 2); if (d < d0) { d0 = d; bx = x; by = y; } } mx = bx; my = by; } BB[id] = b; MID[id] = [mx, my]; LINK[id] = []; });
    OWN = own; OW2 = ow2; EDG = edg;
    /* 隣へ続く道が境を越える所。境がなだらかで、二つの地域のまん中どうしを結ぶ線に近い所を選ぶ */
    for (const k in pair) { const L = pair[k], a = k >> 6, b = k & 63; if (L.length < 40) continue; const A = MID[ORDER[a]], Z = MID[ORDER[b]], lx = (Z[0] - A[0]) * 16, ly = (Z[1] - A[1]) * 8, ll = Math.hypot(lx, ly); let best = null, bs = -1e9; const step = max(1, floor(L.length / 90)); for (let q = 0; q < L.length; q += step) { const i = L[q], x = i % GW, y = (i / GW) | 0; if (x < 22 || y < 40 || x > GW - 23 || y > GH - 41) continue; let ok = 0, px = 0, py = 0, na = 0, nb = 0, qx = 0, qy = 0; for (let v = -20; v <= 20; v += 4) for (let u = -10; u <= 10; u += 2) { const o = own[(y + v) * GW + x + u]; if (o === a) { na++; px += u; py += v; } else if (o === b) { nb++; qx += u; qy += v; } else ok--; } if (!na || !nb) continue; const bal = min(na, nb) / 121, off = abs(((x - A[0]) * 16 * ly - (y - A[1]) * 8 * lx) / ll), s = ok * 0.2 + bal * 6 - off / 160 + h2(x, y, 941); if (s > bs) { bs = s; const dx = (qx / nb - px / na) * 16, dy = (qy / nb - py / na) * 8, l = Math.hypot(dx, dy) || 1; best = [x, y, dx / l, dy / l]; } }
      if (!best) continue; const [x, y, ux, uy] = best; LINK[ORDER[a]].push({ to: ORDER[b], cx: x, cy: y, ux, uy }); LINK[ORDER[b]].push({ to: ORDER[a], cx: x, cy: y, ux: -ux, uy: -uy }); }
    /* 図の上の場所を、実際の世界の升へ引きのばす */ for (const id of ORDER) { const b = BB[id]; BB[id] = [max(0, floor(b[0] * K) - 34), max(0, floor(b[1] * K) - 68), min(WW - 1, floor((b[2] + 1) * K) + 34), min(WH - 1, floor((b[3] + 1) * K) + 40)]; MID[id] = [floor((MID[id][0] + 0.5) * K), floor((MID[id][1] + 0.5) * K)]; for (const q of LINK[id]) { q.cx = floor((q.cx + 0.5) * K); q.cy = floor((q.cy + 0.5) * K); } }
  }
  /* 世界の升が割り付け図のどこに当たるか。境の近くだけ、なめらかなゆらぎを足して階段の形を消す */
  const small = (cx, cy) => { const i = max(0, min(GH - 1, floor((cy + 0.5) / K))) * GW + max(0, min(GW - 1, floor((cx + 0.5) / K))); if (EDG[i] > 14) return i; const u = (cx + 0.5) / K + (vn(cx / 9, cy / 18, 925) - 0.5) * 2, v = (cy + 0.5) / K + (vn(cx / 9 + 40, cy / 18, 926) - 0.5) * 4; return max(0, min(GH - 1, floor(v))) * GW + max(0, min(GW - 1, floor(u))); };
  /* 点の場所から境を見る。at[0]:その地域 at[1]:境の向こう at[2]:境までの点数。遠さは図の四升からなめらかにつなぐ */
  const at = [0, 0, 0], edgeAt = (x, y) => { const cx = x / TW, cy = y / TH, i = small(floor(cx), floor(cy)); at[0] = OWN[i]; at[1] = OW2[i]; if (EDG[i] > 60) { at[2] = 999; return at; } const u = max(0, min(GW - 1.01, cx / K - 0.5)), v = max(0, min(GH - 1.01, cy / K - 0.5)), a = floor(u), b = floor(v), p = u - a, q = v - b, n = b * GW + a; at[2] = ((EDG[n] * (1 - p) + EDG[n + 1] * p) * (1 - q) + (EDG[n + GW] * (1 - p) + EDG[n + GW + 1] * p) * q) * 2 * K; return at; };
  const ownAt = (cx, cy) => { divide(); return ORDER[OWN[small(cx, cy)]]; };
  const mid = id => { divide(); return MID[id]; };

  /* 地域をまたいで続く物。x,y は点。川は世界を曲がりながら流れ、林は境を気にせず広がる。川と海岸の曲がり方は、割り付け図に合わせて引きのばす */
  const river = (x, y) => { const u = x / K, v = y / K; let f = vn(u / 1700 + 3.7, v / 1700 + 1.3, 951) * 0.66 - 0.5; if (f > 0.014 || f < -0.36) return false; f += vn(u / 560, v / 560, 952) * 0.27; if (f > 0.014 || f < -0.09) return false; f += vn(u / 170, v / 170, 953) * 0.07 + (vn(x / 150, y / 150, 954) - 0.5) * 0.008; return abs(f) < 0.0056 + vn(x / 420, y / 420, 955) * 0.003; };
  const grove = (x, y) => vn(x / 330, y / 260, 961) * 0.62 + vn(x / 104, y / 84, 962) * 0.38;
  const coast = (x, y) => { const d = min(x, WW * TW - x, y, WH * TH - y) - 130; return d < 0 || d < 614 && d < vn(x / 760, y / 760, 971) * 440 + vn(x / 210, y / 210, 972) * 130 + vn(x / 64, y / 64, 973) * 44; };
  const skirt = (x, y) => 90 + vn(x / 300, y / 300, 981) * 210 + vn(x / 80, y / 80, 982) * 60; /* 街の外れの幅 */

  const newRec = (id, cw, ch, x0, y0) => ({ id, land: id, cw, ch, x0, y0, k: new Uint8Array(cw * ch), rd: new Uint8Array(cw * ch), ok: new Uint8Array(cw * ch), keep: new Uint8Array(cw * ch), builds: [], props: [], gates: [], spots: [] });

  /* ---- 升目の道具 ---- */
  const tools = r => { const { cw, ch } = r; return {
    inb: (x, y) => x >= 0 && y >= 0 && x < cw && y < ch,
    all: (x0, y0, x1, y1, f) => { if (x0 < 0 || y0 < 0 || x1 >= cw || y1 >= ch) return false; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (!f(y * cw + x, x, y)) return false; return true; },
    each: (x0, y0, x1, y1, f) => { for (let y = max(0, y0); y <= min(ch - 1, y1); y++) for (let x = max(0, x0); x <= min(cw - 1, x1); x++) f(y * cw + x, x, y); }
  }; };

  /* ---- 建物の型紙 ---- 地域ごとに40棟ぶんの形を決めておき、街ではそれをくり返し建てる。絵も型紙ごとに一度だけ焼く
     w:幅(列) dr:敷地の奥行き(行) f:壁の高さ(点) fl:階数 door:扉のまん中(点)。はじめの8棟は、狭い所にも建つ小さな物 */
  const PROTO = {}, DEEPT = { hall: 1, plant: 1, rack: 1, cont: 1, aqua: 1, glass: 1, mirror: 1, flat: 1, white: 1 };
  function protos(land) {
    if (PROTO[land]) return PROTO[land]; const g = REG[land], rnd = rng(g.seed * 131 + 7), L = PROTO[land] = [];
    for (let i = 0; i < 40; i++) {
      const t = pickW(g.BL, (i % 8 + rnd()) / 8), st = SL.STYLE && SL.STYLE[t] || {}, big = DEEPT[t], tiny = i < 8; let w = tiny ? 4 : big ? 5 + floor(rnd() * 5) : 4 + floor(rnd() * 4), dr = tiny ? 4 : 4 + floor(rnd() * (big ? 4 : 3)); if (t === 'dome') { w = tiny ? 5 : 6 + floor(rnd() * 4); dr = tiny ? 5 : 6 + floor(rnd() * 2); } if (t === 'tank') { w = tiny ? 4 : 4 * (1 + floor(rnd() * 2)); dr = 5; }
      const fl = tiny || i < 20 && i % 3 < 2 ? 1 : max(i > 30 ? 2 : 1, g.F[0] + floor(rnd() * (g.F[1] - g.F[0] + 1))), f = min(214, (st.lo || 30) + (st.fh || 26) * (fl - 1)), door = t !== 'tank' && rnd() < 0.72 ? floor(w / 2) * TW + (w & 1 ? 8 : 0) : -1;
      L.push({ i, t, w: w * TW, cols: w, dr, d: dr * TH, f, fl, door, s: floor(rnd() * 1e6), land });
    }
    return L;
  }
  const pickP = (land, rnd, w, d, cap) => { const L = protos(land); for (let n = 0; n < 9; n++) { const p = L[floor(rnd() * L.length)]; if (p.cols <= w && p.dr <= d && !(p.f > cap) && !(cap > 110 && p.fl < 2 && n < 6)) return p; } for (let n = 0; n < 4; n++) { const p = L[floor(rnd() * 8)]; if (p.cols <= w && p.dr <= d) return p; } return null; };
  /* 一棟を建てる。x,y は敷地の左の列と手前の行。通れなくなるのは敷地だけで、壁の高さは通り道に関わらない */
  function build(r, t, p, x, y) {
    t.each(x, y - p.dr + 1, x + p.cols - 1, y, i => { if (r.k[i] !== 15) r.k[i] = 8; });
    if (p.door >= 0) { const c = x + floor(p.door / TW); t.each(c - 2, y + 1, c + 1, y + 5, i => { r.keep[i] = 1; }); }
    r.builds.push({ p: p.i, land: r.land, t: p.t, x: (r.x0 + x) * TW, y: (r.y0 + y + 1) * TH, w: p.w, d: p.d, f: p.f, s: p.s, door: p.door });
  }

  /* 曲がった土の道。水の上は橋にする。両端はまっすぐ入る */
  function trail(r, t, a, b, bow, wob) {
    const { k, rd } = r, L = Math.hypot(a[0] - b[0], (a[1] - b[1]) * 0.6), n = Math.ceil(L * 1.2) + 1, nx = -(b[1] - a[1]) / (L || 1), ny = (b[0] - a[0]) / (L || 1);
    for (let q = 0; q <= n; q++) { const u = q / n, s = S(u * Math.PI), o = s * bow + S(u * 9 + bow) * wob * s, x = a[0] + (b[0] - a[0]) * u + nx * o * 0.8, y = a[1] + (b[1] - a[1]) * u + ny * o * 0.8, R1 = 2 + vn(x / 6, y / 12, 991) * 0.7; t.each(floor(x - 3), floor(y - 5), floor(x + 3), floor(y + 5), (i, X, Y) => { const e = k[i]; if (e === 8 || rd[i] & 3 || Math.hypot((X - x) / R1, (Y - y) / (R1 * 1.7)) > 1.05) return; k[i] = e === 15 || e === 5 ? 5 : e === 4 || e === 14 || e === 10 ? 10 : 2; rd[i] = 4; }); }
  }
  /* 隣の地域へ続いて見える道の、境をまたぐ所。両側の地域が同じ線を引く。返すのは内側の端 */
  const cross = (r, t, q) => { const x = q.cx - r.x0, y = q.cy - r.y0, n = 14; trail(r, t, [x - q.ux * n, y - q.uy * n * 2], [x + q.ux * n, y + q.uy * n * 2], 0, 0); return [x - q.ux * n, y - q.uy * n * 2, 1]; };

  /* ---- 街 ---- まん中を通る二本の大通りを軸に、間隔の違う通りを何本も引く。ところどころ途切れ、少しずつ食い違うので、碁盤の目には見えない */
  function streets(r, g, t, rnd) {
    const { cw, ch, k, rd } = r, aw = 5, sw = 2, [mx, my] = MID[r.id], hx = mx - r.x0, hy = my - r.y0, hard = i => k[i] !== 15 && k[i] !== 14 && k[i] !== 13 && !(rd[i] === 4 && k[i] === 2);
    /* 水を渡る所は橋。川に沿って長く続く所は橋にせず、岸を埋める */
    const lay = (i, c, bit) => { if (!hard(i)) return; if (k[i] === 4 || k[i] === 10) { const st = bit === 1 ? cw : 1, lim = bit === 1 ? 30 : 16, w = j => j >= 0 && j < k.length && (k[j] === 4 || k[j] === 10); let n = 1; for (let q = 1; q < lim && w(i + q * st); q++) n++; for (let q = 1; q < lim && w(i - q * st); q++) n++; if (n < lim) { if (c) { k[i] = 10; rd[i] = rd[i] & 3 | bit; } return; } } if (c) { k[i] = 2; rd[i] = rd[i] & 3 | bit; } else if (k[i] !== 2) k[i] = 3; };
    const V = (x, y0, y1) => { if (y0 > y1) [y0, y1] = [y1, y0]; x = floor(x); t.each(x - 2 - sw, floor(y0) - 3, x + aw - 3 + sw, floor(y1) + 3, (i, X) => lay(i, X >= x - 2 && X <= x + aw - 3, 1)); };
    const H = (y, x0, x1) => { if (x0 > x1) [x0, x1] = [x1, x0]; y = floor(y); t.each(floor(x0) - 2, y - 6, floor(x1) + 2, y + 5, (i, X, Y) => lay(i, Y >= y - 3 && Y <= y + 3, 2)); };
    const xs = [hx], ys = [hy], town = (x, y) => t.inb(floor(x), floor(y)) && hard(floor(y) * cw + floor(x)), up = (a, b) => a - b; for (const s of [-1, 1]) { for (let x = hx + s * (32 + floor(rnd() * 22)); x > 8 && x < cw - 9; x += s * (30 + floor(rnd() * 26))) xs.push(x); for (let y = hy + s * (56 + floor(rnd() * 34)); y > 14 && y < ch - 15; y += s * (52 + floor(rnd() * 44))) ys.push(y); } xs.sort(up); ys.sort(up);
    for (const y of ys) for (let i = 0; i <= xs.length; i++) if (y === hy || rnd() > 0.14) H(y, i ? xs[i - 1] - 6 : 0, i < xs.length ? xs[i] + 6 : cw - 1);
    for (const x of xs) for (let j = 0; j <= ys.length; j++) if (x === hx || rnd() > 0.2) V(x + (x === hx || rnd() < 0.5 ? 0 : floor((rnd() - 0.5) * 13)), j ? ys[j - 1] : 0, j < ys.length ? ys[j] : ch - 1);
    const near = (L, v) => L.reduce((a, b) => abs(b - v) < abs(a - v) ? b : a);
    for (const q of r.gates) { const p = cross(r, t, q); let x = p[0], y = p[1], n = 0; while (n < 190 && !town(x, y)) { x -= q.ux; y -= q.uy * 2; n++; } if (n >= 190) continue; for (let e = 0; e < 5; e++) { x -= q.ux; y -= q.uy * 2; } x = max(4, min(cw - 5, x)); y = max(6, min(ch - 7, y)); if (abs(q.ux) > abs(q.uy)) H(y, x, near(xs, x)); else V(x, y, near(ys, y)); trail(r, t, p, [x, y], (rnd() - 0.5) * 10, 1); }
  }
  function lots(r, g, t, rnd) {
    const { cw, ch, k } = r, used = new Uint8Array(cw * ch), free = i => k[i] === 0 && !used[i], low = g.L === 'yard', pool = g.pool === undefined ? 0.04 : g.pool, pave = i => { if (k[i] === 0) k[i] = 3; };
    for (let y = 4; y < ch - 4; y++) for (let x = 3; x < cw - 3; x++) {
      if (!free(y * cw + x)) continue; const mw = 9 + floor(rnd() * (low ? 16 : 13)), mh = 16 + floor(rnd() * (low ? 16 : 22)); let w = 0; while (w < mw && x + w < cw - 3 && free(y * cw + x + w)) w++; let h = 0; while (h < mh && y + h < ch - 3 && t.all(x, y + h, x + w - 1, y + h, free)) h++;
      /* すき間が細く残るなら取り込む */ let e = 0; while (e < 4 && x + w + e < cw - 3 && t.all(x + w + e, y, x + w + e, y + h - 1, free)) e++; if (e < 4) w += e;
      t.each(x, y, x + w - 1, y + h - 1, i => { used[i] = 1; }); const bw = w - 1, bot = y + h - 4, u = rnd(); if (bw < 4 || bot - y < 4) { t.each(x, y, x + w - 1, y + h - 1, pave); continue; }
      if (u < 0.05) { /* 広場 */ t.each(x, y, x + w - 1, y + h - 1, i => { k[i] = 3; }); continue; }
      if (u < 0.15) { /* 緑地 */ t.each(x, y, x + w - 1, y + h - 1, (i, X, Y) => { k[i] = X > x && X < x + w - 1 && Y > y && Y < y + h - 2 ? 1 : 3; }); continue; }
      if (u < 0.15 + pool && g.w && w > 6) { /* 池 */ t.each(x, y, x + w - 1, y + h - 1, (i, X, Y) => { k[i] = X > x && X < x + w - 2 && Y > y + 1 && Y < y + h - 4 ? 4 : 3; }); continue; }
      /* 建物を手前から奥へ重ねて並べる。北の通りに近い棟ほど低くして、通りを歩く人が隠れないようにする */
      let cx = x; while (cx < x + bw) { let yy = bot, w0 = 0; const lim = x + bw - cx; while (yy - y >= 4) { const p = pickP(r.land, rnd, w0 || lim, yy - y + 1, 18 + (yy - y + 4) * TH * 0.62); if (!p) break; build(r, t, p, cx, yy); if (!w0) w0 = p.cols; yy -= p.dr + 4 + floor(min(9, p.f * 0.055)) + floor(rnd() * 4); } if (!w0) break; cx += w0; /* 一升だけのすき間は塞ぎ、三升あけた所は路地にする */ if (rnd() < 0.3) cx += 3; else { if (cx < x + bw) t.each(cx, bot - 3, cx, bot, i => { if (k[i] === 0) k[i] = 11; }); cx += 1; } }
      t.each(x, y, x + w - 1, y + h - 1, pave);
    }
    for (let i = 0; i < k.length; i++) pave(i);
  }

  /* ---- 野山 ---- 水と草むらを起伏から決め、家の集まる所と隣への道を、曲がった道でつなぐ */
  function wild(r, g, t, rnd) {
    const { cw, ch, k, rd } = r, s = g.seed * 100, P = [], ed = (x, y) => EDG[small(x + r.x0, y + r.y0)] * 2 * K;
    for (let y = 26; y < ch - 14; y += 54) for (let x = 14; x < cw - 10; x += 31) { if (rnd() > 0.88) continue; const a = max(0, min(cw - 1, x + floor((rnd() - 0.5) * 18))), b = max(0, min(ch - 1, y + floor((rnd() - 0.5) * 34))), i = b * cw + a; if (k[i] === 0 && ed(a, b) > 120) P.push([a, b]); }
    const gate = r.gates.map(q => [q.cx - r.x0 - q.ux * 14, q.cy - r.y0 - q.uy * 28, 1]), A = P.concat(gate);
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const i = y * cw + x; if (k[i]) continue; const wx = (x + r.x0) * 16, wy = (y + r.y0) * 16, wet = g.pond ? fb(wx / 560, wy / 560, s + 11) : 1; if (wet < g.pond + 0.05 && ed(x, y) > 60) { let md = 1e9; for (const p of A) { const a = p[0] - x, b = p[1] - y, d = a * a + b * b; if (d < md) md = d; } if (wet < g.pond + 0.05 - max(0, 1 - Math.sqrt(md) / 13) * 0.5) { k[i] = 4; rd[i] = 4; continue; } } k[i] = fb(wx / 300, wy / 300, s + 21) > 0.57 ? 1 : 0; }
    /* 水ぎわの角をならす */
    for (let n = 0; n < 2; n++) { const w = k.slice(); for (let y = 2; y < ch - 2; y++) for (let x = 2; x < cw - 2; x++) { const i = y * cw + x, e = w[i]; if (e === 15 || e === 14 || e !== 4 && w[i - 1] !== 4 && w[i + 1] !== 4 && w[i - cw] !== 4 && w[i + cw] !== 4) continue; let b = 0; for (let v = -2; v <= 2; v++) for (let u = -1; u <= 1; u++) b += w[i + v * cw + u] === 4 ? 1 : 0; if (b > 8) { k[i] = 4; rd[i] = 4; } else if (e === 4 && b < 6) { k[i] = 0; rd[i] = 0; } } }
    /* 道。いちばん近い相手から順につなぎ、近い所どうしに輪を足す */
    r.gates.forEach(q => cross(r, t, q)); P.push(...gate); if (!P.length) return; const road = (a, b) => trail(r, t, a, b, (rnd() - 0.5) * Math.hypot(a[0] - b[0], (a[1] - b[1]) * 0.7) * 0.4, 1.6), gap = (a, b) => Math.hypot(a[0] - b[0], (a[1] - b[1]) * 0.8) + (a[2] || b[2] ? 30 : 0);
    const D = P.map(() => 1e9), F = P.map(() => 0), done = P.map(() => 0); let cur = 0; for (let n = 1; n < P.length; n++) { done[cur] = 1; let b = -1; for (let j = 0; j < P.length; j++) { if (done[j]) continue; const d = gap(P[cur], P[j]); if (d < D[j]) { D[j] = d; F[j] = cur; } if (b < 0 || D[j] < D[b]) b = j; } road(P[F[b]], P[b]); cur = b; }
    for (let n = 0; n < P.length * 0.5; n++) { const a = P[floor(rnd() * P.length)], L = P.filter(q => q !== a && !q[2]).sort((p, q) => gap(a, p) - gap(a, q)).slice(2, 5); if (L.length && !a[2]) road(a, L[floor(rnd() * L.length)]); }
    /* 岸の上まで橋にしない */
    { const o = k.slice(); for (let y = 3; y < ch - 3; y++) for (let x = 2; x < cw - 2; x++) { const i = y * cw + x; if (o[i] !== 10) continue; let n = 0; for (let v = -3; v <= 3; v++) for (let u = -2; u <= 2; u++) { const e = o[i + v * cw + u]; if (e !== 4 && e !== 10 && e !== 14) n++; } if (n > 6) k[i] = 2; } }
    /* 家。道の北側に、道へ正面を向けて建てる。裏には壁の高さに見合う空きを取る */
    const home = (x, y, p, far, need) => { if (!t.all(x - 1, y - p.dr - 4, x + p.cols, y + 3, (i, X, Y) => (k[i] === 0 || k[i] === 1) && ed(X, Y) > far)) return false; let near = 0; t.each(x - (need > 3 ? 6 : 0), y + 1, x + p.cols - 1 + (need > 3 ? 6 : 0), y + (need > 3 ? 14 : 9), i => { if (k[i] === 2) near++; }); if (near < need) return false; build(r, t, p, x, y); t.each(x, y + 1, x + p.cols - 1, y + 2, i => { if (k[i] !== 2) { k[i] = 2; rd[i] = 4; } }); return true; };
    for (const p of P) { if (p[2]) continue; let n = 0; for (let e = 0; e < 150 && n < 5; e++) { const q = pickP(r.land, rnd, 9, 8); if (home(floor(p[0] - 17 + rnd() * 30), floor(p[1] - 22 + rnd() * 44), q, 60, 3)) n++; } }
    /* 道から少し入った所にも、ぽつぽつと建てる */
    let area = 0; for (const e of k) if (e < 4) area++; for (let n = 0; n < 20000 && r.builds.length < area / 560; n++) { const q = pickP(r.land, rnd, 9, 8); home(5 + floor(rnd() * (cw - 20)), 14 + floor(rnd() * (ch - 26)), q, 90, 4); }
  }

  /* ---- 仕上げ ---- どこからでも歩いて行けるようにつなぐ */
  function flood(r, L) { const { cw, k, ok } = r, st = []; for (const i of L) if (WALK[k[i]] && !ok[i]) { ok[i] = 1; st.push(i); } while (st.length) { const i = st.pop(), x = i % cw; for (const d of [1, -1, cw, -cw]) { const j = i + d; if (j < 0 || j >= k.length || (d === 1 && x === cw - 1) || (d === -1 && x === 0) || ok[j] || !WALK[k[j]]) continue; ok[j] = 1; st.push(j); } } }
  function finish(r, seed) {
    const { cw, ch, k, ok, rd } = r; ok.fill(0); flood(r, [seed]);
    /* 離れた所をつなぐ。広ければ道や橋を通し、狭ければ茂みで埋める */
    const seen = new Uint8Array(cw * ch), from = new Int32Array(k.length); let stamp = 0; const mark = new Uint16Array(k.length); for (let s = 0; s < k.length; s++) { if (seen[s] || ok[s] || !WALK[k[s]]) continue; const comp = [s]; seen[s] = 1; for (let q = 0; q < comp.length; q++) { const i = comp[q], x = i % cw; for (const d of [1, -1, cw, -cw]) { const j = i + d; if (j < 0 || j >= k.length || (d === 1 && x === cw - 1) || (d === -1 && x === 0)) continue; if (!seen[j] && !ok[j] && WALK[k[j]]) { seen[j] = 1; comp.push(j); } } }
      if (comp.length < 70) { for (const i of comp) k[i] = k[i] === 3 ? 11 : 12; continue; }
      stamp++; const qu = comp.slice(); for (const i of comp) { from[i] = i; mark[i] = stamp; } let hit = -1; for (let q = 0; q < qu.length && hit < 0; q++) { const i = qu[q], x = i % cw; for (const d of [cw, -cw, 1, -1]) { const j = i + d; if (j < 0 || j >= k.length || (d === 1 && x === cw - 1) || (d === -1 && x === 0) || mark[j] === stamp || k[j] === 8 || k[j] === 15) continue; from[j] = i; mark[j] = stamp; if (ok[j]) { hit = j; break; } qu.push(j); } } if (hit < 0) { for (const i of comp) k[i] = 12; continue; }
      for (let i = hit, n = 0; from[i] !== i && n < 900; i = from[i], n++) { const x = i % cw, y = (i / cw) | 0; for (let v = -2; v <= 2; v++) for (let u = -1; u <= 1; u++) { const X = x + u, Y = y + v; if (X < 0 || Y < 0 || X >= cw || Y >= ch) continue; const j = Y * cw + X; if (k[j] === 4 || k[j] === 14) { k[j] = 10; rd[j] = 4; } else if (k[j] === 12 || k[j] === 11) { k[j] = 2; rd[j] = 4; } } } flood(r, [comp[0]]); }
  }
  /* 置き物。まわりが広く空いている升にだけ置くので、道をふさがない */
  function scatter(r, g, t, rnd) {
    const { cw, ch, k, keep } = r, s = g.seed * 100, gw = (cw >> 3) + 1, box = new Map(), put = (p, cx, cy, fl, ox, oy) => { const P = SL.props[p]; if (!P) return; const b = (cy >> 3) * gw + (cx >> 3), L = box.get(b); if (L) L.push([cx, cy, P.w]); else box.set(b, [[cx, cy, P.w]]); r.props.push([p, (r.x0 + cx) * TW + 8 + (ox || 0), (r.y0 + cy) * TH + 5 + (oy || 0), fl ? 1 : 0]); if (P.r) { const w = max(0, Math.round((P.r - 6) / TW)); for (let u = -w; u <= w; u++) if (cx + u >= 0 && cx + u < cw) { const i = cy * cw + cx + u; if (WALK[k[i]]) k[i] = 11; if (P.r > 9 && cy > 0 && WALK[k[i - cw]]) k[i - cw] = 11; } } };
    const far = (x, y, d) => { for (let v = (y >> 3) - 1; v <= (y >> 3) + 1; v++) for (let u = (x >> 3) - 1; u <= (x >> 3) + 1; u++) { const L = box.get(v * gw + u); if (L) for (const n of L) if (abs(n[1] - y) < 5 && abs(n[0] - x) * 16 < (n[2] + d) * 0.4) return false; } return true; }, wildL = g.L === 'wild', soft = c => c === 0 && wildL || c === 1 && wildL || c === 13 || c === 15, dense = new Uint8Array(cw * ch);
    /* 林。境をまたいで続く。幹を寄せて植え、葉を重ねる。奥の縁は低い物にして、裏を歩く人を隠さない */
    const low = g.rimL.filter(q => (SL.props[q[0]] || {}).h < 56), G0 = 0.6; if (g.rimL.length) for (let y = 3; y < ch - 1; y++) for (let x = 1; x < cw - 1; x++) { const i = y * cw + x; if (!soft(k[i])) continue; const X = (x + r.x0) * TW, Y = (y + r.y0) * TH, v = grove(X, Y); if (v < G0 || keep[i] || !t.all(x - 1, y - 2, x + 1, y + 2, j => k[j] !== 2 && k[j] !== 5 && k[j] !== 10 && k[j] !== 8 && k[j] !== 3)) continue; if (v > G0 + 0.035) dense[i] = 1; if (((x + r.x0 + (y + r.y0 & 4 ? 1 : 0)) & 1) === 0 && ((y + r.y0) & 3) === 0 && h2(x + r.x0 >> 1, y + r.y0 >> 2, s + 61) < 0.86) { const back = grove(X, Y - 60) > G0 && grove(X, Y - 34) > G0, p = back ? pickW(g.rimL, rnd()) : low.length ? pickW(low, rnd()) || low[0][0] : null; const P = p && SL.props[p]; /* 葉の茂る物は重ねて群れさせ、岩や看板は間をあける */ if (P && (P.sway || P.h > 58 && !P.li || (rnd() < 0.42 && far(x, y, P.w)))) put(p, x, y, rnd() < 0.5, floor((rnd() - 0.5) * 14), floor((rnd() - 0.5) * 10)); } }
    for (let i = 0; i < k.length; i++) if (dense[i] && WALK[k[i]]) k[i] = 11;
    const word = /sign|vend|kiosk|arcade|holo|capsule|teleph|roadSign|stall/i;
    /* 建物の足もとに、扉をよけて小物を寄せる */
    for (const b of r.builds) { const bx = b.x / TW - r.x0, by = b.y / TH - r.y0, n = b.w / TW; for (let e = 0; e < 2; e++) { if (rnd() > 0.55) continue; const x = bx + (rnd() < 0.5 ? floor(rnd() * 2) : n - 1 - floor(rnd() * 2)), y = by, p = pickW(g.prL, rnd()), P = p && SL.props[p]; if (!P || P.w > 44 || P.h > 60 || !t.inb(x, y)) continue; const i = y * cw + x; if (!WALK[k[i]] || k[i] === 2 && !soft(0) || keep[i] || !far(x, y, P.w)) continue; put(p, x, y, 0); } }
    for (let y = 5; y < ch - 3; y += 2) for (let x = 3; x < cw - 3; x++) {
      const i = y * cw + x, c = k[i]; if (!WALK[c] || c === 2 || c === 10 || keep[i]) continue; const nat = soft(c); let p0; if (nat) { const d = vn((x + r.x0) / 9, (y + r.y0) / 18, s + 83); p0 = 0.035 + d * d * 0.36 * g.den * 2; } else p0 = c === 1 ? 0.13 : k[i + 1] === 2 || k[i - 1] === 2 || k[i + cw] === 2 || k[i - cw] === 2 || k[min(k.length - 1, i + cw * 3)] === 2 ? 0.075 : 0.03;
      if (rnd() > p0) continue; const p = pickW(nat && (c === 13 || rnd() < 0.3) ? g.rimL : g.prL, rnd()), P = p && SL.props[p]; if (!P) continue; const m = max(1, Math.ceil(P.r / 16)); if (!t.all(x - m - 1, y - 3, x + m + 1, y + 2, j => WALK[k[j]]) || !far(x, y, P.w)) continue;
      /* 背の高い物のすぐ北は人が隠れるので、北が道の時は置かない */ if (P.h > 60 && P.r && [2, 3, 4, 5, 6].some(n => k[i - n * cw] === 2)) continue; put(p, x, y, rnd() < 0.5 && !P.line && !word.test(p));
    }
  }
  /* 戦える広さのある場所と、次の目的地。広さに合わせて数を増やし、間の空きすぎる所を作らない */
  function spots(r, t, rnd) { const { cw, ch, ok } = r, behind = (x, y) => r.builds.some(b => b.y > y && x > b.x - 30 && x < b.x + b.w + 30 && (b.y - y) * 0.68 < b.f + 6); /* 建物の真裏は、戦いが見えないので選ばない */ let area = 0; for (const e of ok) area += e; const want = max(14, min(140, Math.round(area / 1500))); for (const [lim, gap] of [[84, 17], [64, 12]]) for (let n = 0; n < want * 90 && r.spots.length < want; n++) { const x = 6 + floor(rnd() * (cw - 12)), y = 8 + floor(rnd() * (ch - 14)); if (!ok[y * cw + x]) continue; let a = 0; t.each(x - 4, y - 5, x + 4, y + 5, i => { a += ok[i]; }); if (a < lim || r.spots.some(q => Math.hypot(q.cx - x, (q.cy - y) * 0.6) < gap) || behind((r.x0 + x) * TW + 8, (r.y0 + y) * TH + 4)) continue; r.spots.push({ cx: x, cy: y, x: (r.x0 + x) * TW + 8, y: (r.y0 + y) * TH + 4 }); } }

  /* 地域を一つ丸ごと作る。広いので、最近使った物だけを控えておく */
  const BOX = {}; let clock = 0;
  function region(id) {
    if (BOX[id]) { BOX[id].use = ++clock; return BOX[id]; } divide(); const L = Object.keys(BOX); if (L.length > 6) delete BOX[L.reduce((a, b) => BOX[b].use < BOX[a].use ? b : a)];
    const g = REG[id], b = BB[id], me = ORDER.indexOf(id), r = newRec(id, b[2] - b[0] + 1, b[3] - b[1] + 1, b[0], b[1]), t = tools(r), rnd = rng(g.seed * 7919), { k, rd, cw, ch } = r, city = g.L !== 'wild';
    r.gates = LINK[id];
    for (let y = 0, i = 0; y < ch; y++) for (let x = 0; x < cw; x++, i++) { const X = x + b[0], Y = y + b[1], n = small(X, Y); const wx = X * TW + 8, wy = Y * TH + 4; if (coast(wx, wy)) { k[i] = 14; rd[i] = 4; } else if (river(wx, wy)) { k[i] = 4; rd[i] = 4; } else if (OWN[n] !== me) k[i] = 15; else k[i] = city && EDG[n] * 2 * K < skirt(wx, wy) ? 13 : 0; }
    if (city) { streets(r, g, t, rnd); lots(r, g, t, rnd); } else wild(r, g, t, rnd);
    r.builds.sort((a, c) => a.y - c.y || a.x - c.x);
    let seed = 0, d0 = 1e9; const mx = MID[id][0] - b[0], my = MID[id][1] - b[1]; for (let i = 0; i < k.length; i++) if (k[i] === 2) { const d = Math.hypot(i % cw - mx, ((i / cw | 0) - my) / 2); if (d < d0) { d0 = d; seed = i; } }
    finish(r, seed); scatter(r, g, t, rnd); r.ok.fill(0); flood(r, [seed]); spots(r, t, rnd); r.keep = null; r.use = ++clock; return BOX[id] = r;
  }

  /* ---- 外から見る形 ---- */
  const map = () => { divide(); return map.w || (map.w = { id: 'w', W: WW, H: WH, rec: (x, y) => x < 0 || y < 0 || x >= WW || y >= WH ? null : region(ORDER[OWN[small(x, y)]]) }); };
  /* 地域 id の中だけで見る。隣の地域は歩けない所として扱うので、隣を作らずに済む */
  const kindIn = (r, cx, cy) => { const x = cx - r.x0, y = cy - r.y0; return x < 0 || y < 0 || x >= r.cw || y >= r.ch ? 15 : r.k[y * r.cw + x]; };
  const okIn = (r, cx, cy) => { const x = cx - r.x0, y = cy - r.y0; return x < 0 || y < 0 || x >= r.cw || y >= r.ch ? 0 : r.ok[y * r.cw + x]; };
  SL.world = { TW, TH, CW, CH, NX, NY, K, GW, GH, WW, WH, ORDER, AT, REG, WALK, region, protos, map, kindIn, okIn, h2, vn, fb, pickW, grove, river, coast, divide, own: ownAt, mid, edgeAt, edge: () => { divide(); return [OWN, OW2, EDG]; }, neighbours: id => { divide(); return LINK[id].map(q => q.to); } };
})(typeof window !== 'undefined' ? window : self);
