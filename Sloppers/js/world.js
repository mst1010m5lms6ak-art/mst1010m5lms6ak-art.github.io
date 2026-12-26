/* 世界の設計図。36の地域を曲がった境で割り付け、一升 16×8点 の升目で「歩ける所・歩けない所・水・道・建物」を決める。地面はどこも平らで、段差は無い。
   絵は描かない。同じ種から必ず同じ形ができるので、絵を描く裏方(land.js)と歩く側(field.js)が、同じ関数を別々に呼んでも食い違わない。
   見えている物の形が、そのまま通れない形になる。物の裏に隠れて見えない道は作らない */
(function (G) {
  'use strict';
  const SL = G.SL, imul = Math.imul, floor = Math.floor, min = Math.min, max = Math.max, abs = Math.abs, S = Math.sin;
  const TW = 16, TH = 8, CW = 96, CH = 192, NX = 6, NY = 6;
  function h2(x, y, s) { let h = imul(x | 0, 374761393) ^ imul(y | 0, 668265263) ^ imul(s | 0, 1274126177); h = imul(h ^ (h >>> 13), 1103515245); h ^= h >>> 16; h = imul(h, 2246822519); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; }
  function vn(x, y, s) { const i = floor(x), j = floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = h2(i, j, s), b = h2(i + 1, j, s), c = h2(i, j + 1, s), d = h2(i + 1, j + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
  const fb = (x, y, s) => vn(x, y, s) * 0.62 + vn(x * 2.13 + 7.3, y * 2.13 + 3.1, s + 1) * 0.27 + vn(x * 4.4 + 1.7, y * 4.4 + 9.2, s + 2) * 0.11;
  const rng = s => { let a = s | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = imul(a ^ a >>> 15, 1 | a); t = t + imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  /* 升の種類。0:地面 1:別の地面 2:車道や道 3:舗装 7:部屋の出入り 10:橋 13:街の外れの野原 は歩ける。4:水 5:部屋の壁の面 6:部屋の壁の縁 8:建物 11:置き物 12:茂み 14:世界の外側の海 15:よその地域 は通れない。
     rd は道の向き(1:縦 2:横 3:交差)。4 は曲がった土の道や川で、輪郭をぼかして描く印 */
  const WALK = [1, 1, 1, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0];

  /* 地域の並び。下の段の左から、折り返しながら強くなる */
  const ORDER = 'sougen ekimae okujou yamazato yokocho drone dennou kanban suisou kashi jihanki densan jouki kanjou yuuen danchi yuki onshitsu kuukou sabaku taiyou kaitai bochi denwa kanchou kaitei shiokumi ichiba getsumen kidou kouku kousoku mokei kenpin chikurin hakushi'.split(' ');
  const AT = {}; ORDER.forEach((id, n) => { const r = floor(n / NX), c = n % NX; AT[id] = [r % 2 ? NX - 1 - c : c, NY - 1 - r]; });

  /* 地域の作り。L:区画の型 b:地面 p:別の地面 r:道 w:水 c:縁石や岸(型, 色, 草や雪の色) B:建物と出やすさ F:階数の幅 pr:道ばたの物 rim:林の物 o:街の外れの地面 pool:四角い池の出やすさ dec:地面の飾り
     in:建物の中(床, 色, 壁, 色, 置き物) wet:濡れた路面 pond:水の出やすさ nat:土の上に建つ家の型 */
  const q = (L, o) => Object.assign({ L, F: [2, 5], den: 0.4, dec: '', rim: '', pond: 0, neon: 0 }, o);
  const REG = {
    sougen: q('wild', { b: 'grass grass', p: 'lush meadow', r: 'dirt dirt', w: 'river', c: 'rock rockF grass', B: 'mill1 brick4 tank1', F: [1, 2], pr: 'oakTree5 oakSmall4 bush5 hay1 antenna0.8 solarP1 robotS0.5', rim: 'oakTree2 oakSmall3 bush2', dec: 'flR flY flB flW stone', in: 'wood wood plank terra crate2 barrels2 hay1 sack2', pond: 0.3 }),
    ekimae: q('city', { b: 'tile whiteR', p: 'grass meadow', r: 'asph asph', w: 'river', c: 'curb whiteR whiteR', B: 'hall1 shop4 flat2 glass1', F: [2, 5], pr: 'planter3 bench3 kiosk1 signA2 lampS4 vend2 ledTree2', dec: 'manhole', in: 'tile whiteR panel mintD bench3 kiosk2 vend2 planter2 signA1', o: 'grass meadow', rim: 'oakTree3 oakSmall3 bush2' }),
    okujou: q('city', { b: 'conc concF', p: 'grass weedG', r: 'plankD wood', w: 'aqua', c: 'brick brickF concF', B: 'flat4 tank2 hut3', F: [1, 3], pr: 'laundry4 antenna3 planter2 solarP2 barrels1 acU2', dec: 'bolt', in: 'wood wood brick brickF crate2 laundry2 acU2 planter1', o: 'grass weedG', rim: 'oakTree2 oakSmall3 bush3' }),
    yamazato: q('wild', { b: 'grass autumn', p: 'paddy paddy', r: 'dirt roadJ', w: 'river', c: 'rock stepF autumn', B: 'wood5 rack1', F: [1, 2], pr: 'mapleTree5 pineJ3 kaki1.4 toro1 jizo1 antenna0.8 robotS0.6 bush2', rim: 'mapleTree3 pineJ3', dec: 'leafR leafY stone flW', in: 'wood wood plank wood toro2 crate2 sack2 andon2', pond: 0.28 }),
    yokocho: q('city', { b: 'cobble blueG', p: 'plate iron', r: 'tile tileC', w: 'canal', c: 'brick blueG blueG', B: 'wood3 shop5 flat1', F: [2, 3], pr: 'andon3 stall2 vend2 signA2 crate2 toro1 barrels1', dec: 'puddle manhole', in: 'wood wood plank wood andon3 stall1 crate2 barrels2', wet: 1, pool: 0.09, neon: 1, lane: 0, o: 'grass mossG', rim: 'pineJ3 oakSmall2 bush2 mossRock1' }),
    drone: q('yard', { b: 'conc concF', p: 'plate steel', r: 'asph asph', w: 'seaBay', c: 'curb concF concF', B: 'cont5 plant2 tank1', F: [1, 3], pr: 'crate3 padD2 drone3 bollard2 cableR2 lampS2 cone1', dec: 'bolt manhole', in: 'conc concF panel steel crate3 padD1 drone2 cableR2 barrels1', pool: 0.09, stripe: 1, o: 'grass weedG', rim: 'oakTree2 oakSmall3 bush2 weed2' }),
    dennou: q('city', { b: 'tile tileC', p: 'plate asph', r: 'asph asph', w: 'canal', c: 'curb tileC tileC', B: 'glass3 shop4 flat2', F: [3, 9], pr: 'vend2 stall1 holo1 hover1 cone1 lampS2 pole1 signA2', dec: 'puddle manhole', in: 'tile tileC panel navy rackS2 holo1 vend2 crate2', wet: 1, neon: 1, o: 'grass weedG', rim: 'ledTree3 oakTree2 oakSmall3 bush2' }),
    kanban: q('city', { b: 'tile coralT', p: 'tile yellowT', r: 'asph asphW', w: 'river', c: 'curb coralT coralT', B: 'shop6 glass1 hall0.6', F: [2, 5], pr: 'signA5 capsule2 kiosk2 arcade2 balloon1 bench1 lampS1', dec: 'manhole', in: 'check coralT panel coral arcade4 capsule3 signA2 bench1', o: 'grass lime', rim: 'oakTree3 oakSmall3 bush2' }),
    suisou: q('city', { b: 'tile mintT', p: 'deckP blueD', r: 'plate steel', w: 'aqua', c: 'curb mintT mintT', B: 'aqua4 flat3 glass1', F: [3, 7], pr: 'coolT3 planter2 bench2 lampS2 coralC1 signA1 jelly1', dec: 'puddle', in: 'deckP blueD aquaW aqua coolT3 coralC2 jelly2 bench1', pool: 0.09, wet: 1, o: 'sand sand', rim: 'palmT4 sandRock1 bush2' }),
    kashi: q('wild', { b: 'frost pinkG', p: 'frost mintG', r: 'waffle sponge', w: 'chocW', c: 'cake sponge pinkG', B: 'candy5 plant0.6', F: [1, 2], pr: 'lolly4 lollyG3 softC2 cane2 macaron2 cookie2 gummy2 robotS0.6', rim: 'lolly2 lollyG3 cane2', dec: 'jimmy jimmy2 chip', in: 'check pinkG cake sponge macaron2 cookie2 gummy2 cane2', pond: 0.3 }),
    jihanki: q('wild', { b: 'litter mossG', p: 'tile blueG', r: 'tile mintT', w: 'aqua', c: 'curb steel mossG', B: 'shop2 rack2 cont2', F: [1, 3], pr: 'vend4 vendB3 ledTree4 bambooB2 mossRock2 capsule1 bench1', rim: 'ledTree6 vend1 vendB1 bambooB1', dec: 'fallB puddle', in: 'tile mintT panel blueD vend4 vendB4 bench1 capsule2', pond: 0.24, neon: 1, night: 1 }),
    densan: q('yard', { b: 'deckP navy', p: 'circuit navy', r: 'plate steel', w: 'cool', c: 'panel steel navy', B: 'rack5 plant1 glass1', F: [2, 4], pr: 'rackS4 coolT3 cableR3 lampS2 bollard2 signA1', dec: 'bolt', in: 'deckP navy panel navy rackS5 coolT2 cableR2', pool: 0.09, neon: 1, o: 'litter mossG', rim: 'oakTree2 oakSmall3 bush2 mossRock1' }),
    jouki: q('yard', { b: 'brick brickF', p: 'plate iron', r: 'plate iron', w: 'oil', c: 'brick brickF brickF', B: 'plant5 brick2 tank2', F: [2, 4], pr: 'boiler2 tank2 gearBig2 barrels3 lampG3 pipes1 crate2 railEnd1', dec: 'bolt oilS coal', in: 'plate iron brick brickF boiler2 barrels3 gearBig2 crate2 pipes1', pool: 0.09, o: 'dirt dirt', rim: 'deadTree3 oakSmall3 bush2' }),
    kanjou: q('city', { b: 'conc whiteR', p: 'grass lime', r: 'asph asphW', w: 'river', c: 'curb blueD whiteR', B: 'glass4 hall2 flat1', F: [3, 8], pr: 'lampS4 ledTree3 bench2 planter3 signA2 bollard1', dec: 'manhole', in: 'conc whiteR panel blueD bench4 signA2 planter2 vend1', rail: 1, o: 'grass lime', rim: 'oakTree3 oakSmall3 bush2' }),
    yuuen: q('city', { b: 'check yellowT', p: 'grass lime', r: 'tile coralT', w: 'aqua', c: 'curb coral yellowT', B: 'candy1 tent3 shop3 dome1', F: [1, 3], pr: 'balloon4 capsule3 arcade3 kiosk2 ledTree2 bench2 signA1 statueM1', dec: 'jimmy jimmy2', in: 'check yellowT panel coral arcade4 capsule3 balloon3 statueM1', o: 'grass lime', rim: 'oakTree3 oakSmall3 bush2' }),
    danchi: q('city', { b: 'conc concF', p: 'dirt dirt', r: 'asph asph', w: 'river', c: 'curb concF concF', B: 'flat7 shop2 cont1', F: [3, 6], pr: 'laundry2 bench2 acU2 crate1 oakSmall2 lampS2 cone1 vend1', dec: 'manhole', in: 'conc concF panel yellow laundry2 acU2 crate2 bench2', o: 'grass weedG', rim: 'oakTree3 oakSmall3 bush2 weed1' }),
    yuki: q('wild', { b: 'snow snow', p: 'ice ice', r: 'snow snowD', w: 'iceW', c: 'ice ice snow', B: 'brick3 dome1 rack1', F: [1, 2], pr: 'firSnow6 firSmall4 iceSpike1 snowRock2 snowman1 sled1 antenna1 robotS0.7', rim: 'firSnow4 firSmall3', dec: 'track twig stone', in: 'wood wood plank wood snowman1 crate2 barrels2 sled1', pond: 0.2 }),
    onshitsu: q('yard', { b: 'deckP whiteR', p: 'lush meadow', r: 'tile limeT', w: 'aqua', c: 'panel whiteR whiteR', B: 'dome5 white1 tank1', F: [1, 2], pr: 'podP5 planter4 oakSmall2 bush3 lampS2 drone1 anem1', dec: 'flR flB flW', in: 'lush meadow panel whiteR podP4 planter4 bush3 anem1', pool: 0.09, o: 'lush meadow', rim: 'oakTree3 oakSmall3 bush3' }),
    kuukou: q('yard', { b: 'conc concF', p: 'grass weedG', r: 'asph asph', w: 'river', c: 'curb concF concF', B: 'hall3 plant1 glass1', F: [1, 3], pr: 'padD3 drone2 cone3 bollard2 trolley3 signA2 weed3 dish1', dec: 'dande stone', in: 'tile whiteR panel blueD bench4 trolley3 signA2 kiosk1', stripe: 1, o: 'grass weedG', rim: 'oakTree1 oakSmall3 bush2 weed3' }),
    sabaku: q('wild', { b: 'sand sand', p: 'dirt sandF', r: 'cobble sandF', w: 'oasis', c: 'rock sandF sand', B: 'stone4 tank1 tent2', F: [1, 3], pr: 'cactus4 sandRock3 palmT2 obelisk0.6 jars1 ribs1 weed2 robotS1.4 solarP1', rim: 'cactus3 sandRock2 palmT1', dec: 'bone scrub stone', in: 'cobble sandF stoneW sandF jars4 crate1 obelisk1 robotS1', pond: 0.16 }),
    taiyou: q('yard', { b: 'sand sand', p: 'deckP steel', r: 'conc concF', w: 'oasis', c: 'rock sandF sand', B: 'plant2 rack1 white1', F: [1, 2], pr: 'solarP9 beacon2 drone2 cableR1 cactus1 sandRock1 robotS1', dec: 'scrub stone', in: 'deckP steel panel steel solarP2 cableR3 rackS2 crate1', o: 'sand sand', rim: 'cactus3 sandRock2 palmT2' }),
    kaitai: q('yard', { b: 'dirt rust', p: 'plate iron', r: 'conc concF', w: 'oil', c: 'brick rust rust', B: 'cont4 plant3', F: [1, 3], pr: 'robotS7 robotL3 tyre1 barrels2 crate2 wreckCar2 cone1 cableR2', dec: 'bolt oilS tyre hub', in: 'plate iron panel rust robotS4 robotL2 crate2 barrels1', pool: 0.09, o: 'dirt rust', rim: 'deadTree4 sandRock1 weed3' }),
    bochi: q('wild', { b: 'grass grave', p: 'dirt graveD', r: 'cobble graveD', w: 'bog', c: 'rock graveD grave', B: 'stone3 rack2', F: [1, 2], pr: 'deadTree4 graveB3 graveA4 graveC2 wispLamp2 gourd1 antenna1 robotS0.6', rim: 'deadTree3 graveB2', dec: 'tomb candleG leafR bone', in: 'cobble graveD stoneW graveD graveA2 graveB2 wispLamp2 rackS2', pond: 0.24, night: 1 }),
    denwa: q('city', { b: 'cobble terraT', p: 'grass mossG', r: 'cobble terraT', w: 'river', c: 'brick terra terraT', B: 'wood5 rack1 shop2 flat1', F: [1, 4], pr: 'teleph5 pole3 toro2 cableR2 pineJ2 signA1 bench1', dec: 'leafY stone', in: 'wood wood panel terra teleph4 rackS3 cableR2 toro1', lane: 0, o: 'grass mossG', rim: 'pineJ4 oakSmall3 bush2' }),
    kanchou: q('city', { b: 'tile whiteR', p: 'grass lime', r: 'asph asphW', w: 'aqua', c: 'curb blueD whiteR', B: 'mirror5 white2 hall1', F: [5, 12], pr: 'statueM2 planter4 bollard3 lampS3 bench1 ledTree1', dec: 'manhole', in: 'tile whiteR panel whiteR statueM2 planter3 bench2 bollard2', pool: 0.09, o: 'grass lime', rim: 'oakTree3 oakSmall3 bush2' }),
    kaitei: q('wild', { b: 'seabed seaS', p: 'lush seaD', r: 'seabed seaR2', w: 'cool', c: 'rock seaR seaS', B: 'aqua3 dome2 stone1', F: [1, 3], pr: 'kelpT5 coralA3 coralB2 coralC3 anem2 shellBig1 jelly2 chest0.6 robotS0.8 vend0.5', rim: 'kelpT4 coralA2 coralC2', dec: 'star shell polyp stone', in: 'deckP seaR aquaW seaD coralB2 anem2 chest1 coolT2', pond: 0.2 }),
    shiokumi: q('yard', { pool: 0.2, b: 'plate steel', p: 'deckP mintT', r: 'plate steel', w: 'seaBay', c: 'panel steel steel', B: 'plant4 tank3', F: [2, 4], pr: 'pipes2 tank1 bollard3 coolT2 beacon3 cableR2 barrels2', dec: 'bolt oilS', in: 'plate steel panel steel coolT3 pipes1 barrels2 rackS1', o: 'sand sand', rim: 'palmT4 sandRock2 bush1' }),
    ichiba: q('city', { pool: 0.18, b: 'plankD wood', p: 'tile coralT', r: 'plankD wood', w: 'seaBay', c: 'brick coral wood', B: 'shop4 tent4 hut2', F: [1, 3], pr: 'stall5 crate3 barrels2 balloon2 kiosk2 andon1 sack1 cookie1', dec: 'shell', in: 'plankD wood plank coral crate3 barrels2 stall2 sack2', o: 'sand sand', rim: 'palmT5 sandRock1 bush1' }),
    getsumen: q('wild', { b: 'moon moon', p: 'moon moonD', r: 'deckP steel', w: 'iceW', c: 'rock moonF moon', B: 'dome3 white2 plant1', F: [1, 2], pr: 'moonRock4 crystalM2 moonSmall3 flagM1 dish1 rover1 robotS1 vend0.5', rim: 'moonRock4 moonSmall3', dec: 'foot shard stone', in: 'deckP steel panel whiteR rackS2 crystalM2 crate2 podP1', pond: 0.26 }),
    kidou: q('city', { b: 'deckP blueT', p: 'grass mintG', r: 'tile whiteR', w: 'aqua', c: 'panel blueD blueD', B: 'glass3 white3 hall2', F: [3, 10], pr: 'beacon3 ledTree3 bollard2 drone2 bench2 signA2 padD1', dec: 'bolt', in: 'deckP blueD panel whiteR bench2 beacon2 signA2 drone1', pool: 0.09, o: 'grass meadow', rim: 'ledTree2 oakTree2 oakSmall3 bush2' }),
    kouku: q('yard', { b: 'moon moonF', p: 'plate yellow', r: 'plate steel', w: 'cool', c: 'panel yellow moonF', B: 'cont3 plant3 dome1', F: [1, 3], pr: 'robotL2 cone4 beacon3 crate2 cableR2 crystalM2 rover1 lampS1', dec: 'bolt shard', in: 'plate steel panel yellow crate3 robotL1 cone2 cableR2', stripe: 1, o: 'moon moon', rim: 'moonRock3 moonSmall4 crystalM1' }),
    kousoku: q('wild', { b: 'grass weedG', p: 'broken road', r: 'broken road', w: 'bog', c: 'curb concF weedG', B: 'hall1 cont2 shop1', F: [1, 2], pr: 'slabH2 wreckCar2 lampH2 weed5 guard1 cone2 bush2 roadSign1 oakSmall2 robotS1', rim: 'slabH2 oakSmall3 bush2', dec: 'dande hub tyre stone', in: 'conc concF panel yellow wreckCar1 cone3 tyre1 crate2 vend1', pond: 0.22 }),
    mokei: q('city', { b: 'check whiteT', p: 'grass lime', r: 'plankD wood', w: 'paint', c: 'cake sponge whiteT', B: 'toy6 glass1', F: [1, 4], pr: 'statueM4 capsule1 robotS2 balloon1 bollard2 lollyG2 planter1', dec: 'jimmy2', in: 'check whiteT panel yellow statueM3 robotS2 crate2 capsule1', o: 'grass lime', rim: 'oakTree3 oakSmall3 bush2' }),
    kenpin: q('yard', { b: 'conc concF', p: 'plate yellow', r: 'deckP navy', w: 'oil', c: 'panel yellow concF', B: 'cont5 plant2 rack2', F: [2, 5], pr: 'crate5 trolley4 drone4 beacon2 signA1 cone1 robotL1', dec: 'bolt', in: 'conc concF panel navy crate5 trolley3 drone2 rackS1', stripe: 1, night: 1, o: 'grass weedG', rim: 'oakTree2 oakSmall3 bush2 weed1' }),
    chikurin: q('wild', { b: 'litter mossG', p: 'lush mossG', r: 'cobble stepF', w: 'river', c: 'rock stepF mossG', B: 'wood4 rack1', F: [1, 2], pr: 'bambooA6 bambooB6 shoot2 mossRock2 andon2 toro1 teleph0.6 robotS0.7', rim: 'bambooA4 bambooB4', dec: 'sasa fallB stone', in: 'wood wood plank wood andon3 toro2 crate1 mossRock1', pond: 0.24, night: 1 }),
    hakushi: q('city', { b: 'grid whiteT', p: 'grid blueT', r: 'grid whiteR', w: 'iceW', c: 'panel whiteT whiteT', B: 'white6 mirror1', F: [1, 9], pr: 'cubeW6 statueM1 beacon1 signA1 bollard1', dec: '', in: 'grid whiteT panel whiteT cubeW4 beacon1 signA1', o: 'snow whiteT', rim: 'cubeW5 statueM1' })
  };
  const wl = s => { s = (s || '').replace(/signA([d.]*)/g, (m, n) => { n = (+(n || 1) / 3).toFixed(2); return 'signA' + n + ' signB' + n + ' signC' + n; }); const o = []; let t = 0; for (const w of (s || '').split(' ')) { const m = /^([a-zA-Z]+)([\d.]*)$/.exec(w); if (m) o.push([m[1], t += +(m[2] || 1)]); } return o; }, pickW = (L, u) => { if (!L.length) return null; u *= L[L.length - 1][1]; for (const e of L) if (u < e[1]) return e[0]; return L[L.length - 1][0]; };
  ORDER.forEach((id, n) => { const g = REG[id]; g.id = id; g.n = n; g.seed = 11 + n * 17; for (const k of ['B', 'pr', 'rim']) g[k + 'L'] = wl(g[k]); const m = g.in.split(' '); g.inF = m.slice(0, 2); g.inW = m.slice(2, 4); g.inL = wl(m.slice(4).join(' ')); });

  /* ---- 地域の割り付け ---- 地域の芯を少しずつずらし、広さに差をつけ、ゆがめた目で一番近い芯を選ぶ。境はどこも曲がり、形も広さも地域ごとに違う。
     OWN:その升の地域 OW2:境の向こうの地域 EDG:境までの遠さ(2点きざみ)。本体と裏方で同じ答えになる */
  const WW = CW * NX, WH = CH * NY, BB = {}, MID = {}, LINK = {}; let OWN = null, OW2 = null, EDG = null;
  function divide() {
    if (OWN) return; const own = new Uint8Array(WW * WH), ow2 = new Uint8Array(WW * WH), edg = new Uint8Array(WW * WH), core = ORDER.map(id => { const [i, j] = AT[id]; return [(i + 0.5 + (h2(i, j, 911) - 0.5) * 0.4) * CW * TW, (j + 0.5 + (h2(i, j, 912) - 0.5) * 0.4) * CH * TH, (h2(i, j, 913) - 0.5) * 340]; });
    /* ゆがみは 32点きざみで決め、間はなめらかにつなぐ。大きな曲がり、中の張り出し、小さなぎざぎざの三つを重ねる */
    const GX = WW / 2 + 1, GY = WH / 4 + 1, wx = new Float32Array(GX * GY), wy = new Float32Array(GX * GY); for (let j = 0, n = 0; j < GY; j++) for (let i = 0; i < GX; i++, n++) { const x = i * 32, y = j * 32; wx[n] = (vn(x / 760, y / 760, 921) - 0.5) * 720 + (vn(x / 270, y / 270, 922) - 0.5) * 300 + (vn(x / 96, y / 96, 923) - 0.5) * 110; wy[n] = (vn(x / 760, y / 760, 931) - 0.5) * 720 + (vn(x / 270, y / 270, 932) - 0.5) * 300 + (vn(x / 96, y / 96, 933) - 0.5) * 110; }
    for (let by = 0; by < WH; by += 32) for (let bx = 0; bx < WW; bx += 16) { /* 256点の枡ごとに、届きうる芯だけを残す */ const mx = bx * TW + 128, my = by * TH + 128, L = core.map((c, n) => [Math.hypot(c[0] - mx, c[1] - my) - c[2], n]).sort((a, b) => a[0] - b[0]), near = L.filter(q => q[0] < L[1][0] + 1050).map(q => q[1]);
      for (let y = by; y < by + 32; y++) for (let x = bx; x < bx + 16; x++) { const gi = (y >> 2) * GX + (x >> 1), a = (x & 1) / 2, b = (y & 3) / 4, f = w => (w[gi] * (1 - a) + w[gi + 1] * a) * (1 - b) + (w[gi + GX] * (1 - a) + w[gi + GX + 1] * a) * b, X = x * TW + 8 + f(wx), Y = y * TH + 4 + f(wy); let d1 = 1e9, d2 = 1e9, n1 = 0, n2 = 0; for (const n of near) { const c = core[n], p = c[0] - X, q = c[1] - Y, d = Math.sqrt(p * p + q * q) - c[2]; if (d < d1) { d2 = d1; n2 = n1; d1 = d; n1 = n; } else if (d < d2) { d2 = d; n2 = n; } } const i = y * WW + x; own[i] = n1; ow2[i] = n2; edg[i] = min(255, (d2 - d1) / 4); } }
    /* 飛び地は、まわりの地域へ渡す */
    const lab = new Int32Array(WW * WH), comp = [], st = new Int32Array(WW * WH); for (let s = 0; s < own.length; s++) { if (lab[s]) continue; const o = own[s], id = comp.length + 1; let sp = 0, n = 0; st[sp++] = s; lab[s] = id; while (sp) { const i = st[--sp], x = i % WW; n++; if (x > 0 && !lab[i - 1] && own[i - 1] === o) { lab[i - 1] = id; st[sp++] = i - 1; } if (x < WW - 1 && !lab[i + 1] && own[i + 1] === o) { lab[i + 1] = id; st[sp++] = i + 1; } if (i >= WW && !lab[i - WW] && own[i - WW] === o) { lab[i - WW] = id; st[sp++] = i - WW; } if (i < own.length - WW && !lab[i + WW] && own[i + WW] === o) { lab[i + WW] = id; st[sp++] = i + WW; } } comp.push({ o, n, s }); }
    const big = {}; comp.forEach((c, i) => { if (!big[c.o] || comp[big[c.o] - 1].n < c.n) big[c.o] = i + 1; }); let odd = 0; comp.forEach((c, i) => { if (big[c.o] === i + 1) c.to = c.o; else { odd = 1; const j = c.s % WW ? c.s - 1 : c.s - WW; c.to = j >= 0 ? comp[lab[j] - 1].to : c.o; } }); if (odd) for (let i = 0; i < own.length; i++) { const t = comp[lab[i] - 1].to; if (t !== own[i]) { ow2[i] = own[i]; own[i] = t; edg[i] = 0; } }
    /* 囲む四角、まん中、隣どうしの境の升 */
    const B = ORDER.map(() => [1e9, 1e9, -1, -1, 0, 0, 0, 0]), pair = {}; for (let y = 0, i = 0; y < WH; y++) for (let x = 0; x < WW; x++, i++) { const o = own[i], b = B[o]; if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y; const e = edg[i]; if (e > b[7]) { b[7] = e; b[4] = b[5] = b[6] = 0; } if (e === b[7]) { b[4] += x; b[5] += y; b[6]++; } for (const j of [x < WW - 1 ? i + 1 : i, y < WH - 1 ? i + WW : i]) if (own[j] !== o) { const k = min(o, own[j]) * 64 + max(o, own[j]); (pair[k] || (pair[k] = [])).push(i); } }
    ORDER.forEach((id, n) => { const b = B[n]; let mx = floor(b[4] / b[6]), my = floor(b[5] / b[6]); if (own[my * WW + mx] !== n) { let d0 = 1e9, bx = mx, by = my; for (let y = b[1]; y <= b[3]; y += 2) for (let x = b[0]; x <= b[2]; x++) { const i = y * WW + x; if (own[i] !== n || edg[i] < b[7] * 0.7) continue; const d = Math.hypot(x - mx, (y - my) / 2); if (d < d0) { d0 = d; bx = x; by = y; } } mx = bx; my = by; } BB[id] = b; MID[id] = [mx, my]; LINK[id] = []; });
    OWN = own; OW2 = ow2; EDG = edg;
    /* 隣へ続く道が境を越える所。境がなだらかで、二つの地域のまん中どうしを結ぶ線に近い所を選ぶ */
    for (const k in pair) { const L = pair[k], a = k >> 6, b = k & 63; if (L.length < 40) continue; const A = MID[ORDER[a]], Z = MID[ORDER[b]], lx = (Z[0] - A[0]) * 16, ly = (Z[1] - A[1]) * 8, ll = Math.hypot(lx, ly); let best = null, bs = -1e9; const step = max(1, floor(L.length / 90)); for (let q = 0; q < L.length; q += step) { const i = L[q], x = i % WW, y = (i / WW) | 0; if (x < 22 || y < 40 || x > WW - 23 || y > WH - 41) continue; let ok = 0, px = 0, py = 0, na = 0, nb = 0, qx = 0, qy = 0; for (let v = -20; v <= 20; v += 4) for (let u = -10; u <= 10; u += 2) { const o = own[(y + v) * WW + x + u]; if (o === a) { na++; px += u; py += v; } else if (o === b) { nb++; qx += u; qy += v; } else ok--; } if (!na || !nb) continue; const bal = min(na, nb) / 121, off = abs(((x - A[0]) * 16 * ly - (y - A[1]) * 8 * lx) / ll), s = ok * 0.2 + bal * 6 - off / 160 + h2(x, y, 941); if (s > bs) { bs = s; const dx = (qx / nb - px / na) * 16, dy = (qy / nb - py / na) * 8, l = Math.hypot(dx, dy) || 1; best = [x, y, dx / l, dy / l]; } }
      if (!best) continue; const [x, y, ux, uy] = best; LINK[ORDER[a]].push({ to: ORDER[b], cx: x, cy: y, ux, uy }); LINK[ORDER[b]].push({ to: ORDER[a], cx: x, cy: y, ux: -ux, uy: -uy }); }
  }
  const ownAt = (cx, cy) => { divide(); return ORDER[OWN[max(0, min(WH - 1, cy)) * WW + max(0, min(WW - 1, cx))]]; };
  const mid = id => { divide(); return MID[id]; };

  /* 地域をまたいで続く物。x,y は点。川は世界を曲がりながら流れ、林は境を気にせず広がる */
  const river = (x, y) => { const f = vn(x / 1700 + 3.7, y / 1700 + 1.3, 951) * 0.66 + vn(x / 560, y / 560, 952) * 0.27 + vn(x / 170, y / 170, 953) * 0.07 - 0.5; return abs(f) < 0.0135; };
  const grove = (x, y) => vn(x / 330, y / 260, 961) * 0.62 + vn(x / 104, y / 84, 962) * 0.38;
  const coast = (x, y) => min(x, WW * TW - x, y, WH * TH - y) < 60 + vn(x / 240, y / 240, 971) * 170 + vn(x / 70, y / 70, 972) * 50;
  const skirt = (x, y) => 60 + vn(x / 190, y / 190, 981) * 130 + vn(x / 60, y / 60, 982) * 40; /* 街の外れの幅 */

  const newRec = (id, land, cw, ch, x0, y0) => ({ id, land, cw, ch, x0, y0, k: new Uint8Array(cw * ch), lv: new Uint8Array(cw * ch), rd: new Uint8Array(cw * ch), ok: new Uint8Array(cw * ch), builds: [], props: [], gates: [], doors: [], spots: [], fr: 3 });

  /* ---- 升目の道具 ---- */
  const tools = r => { const { cw, ch, k } = r; return {
    I: (x, y) => y * cw + x, inb: (x, y) => x >= 0 && y >= 0 && x < cw && y < ch,
    all: (x0, y0, x1, y1, f) => { if (x0 < 0 || y0 < 0 || x1 >= cw || y1 >= ch) return false; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (!f(y * cw + x, x, y)) return false; return true; },
    each: (x0, y0, x1, y1, f) => { for (let y = max(0, y0); y <= min(ch - 1, y1); y++) for (let x = max(0, x0); x <= min(cw - 1, x1); x++) f(y * cw + x, x, y); }
  }; };
  /* 建物を一つ置く。x,y は左の列と下の行、w は幅(列)、h は奥行きまで含めた高さ(行)。f:正面の高さ d:屋根の奥行き sk:奥が右へずれる幅(点)。
     正面の四角と、右奥へ傾いた屋根と、右の側面。絵のかかる升をそのまま通れない升にする */
  function build(r, t, g, rnd, x, y, w, h, F, door) {
    const px = h * TH, st = SL.STYLE && SL.STYLE[g.t] || {}, fh = st.fh || 26, lo = st.lo || 30, fmin = lo + fh * max(0, F[0] - 1), want = lo + fh * floor(F[0] - 1 + rnd() * (F[1] - F[0] + 1)); let f = min(want, floor(px * min(0.84, (st.max || 0.74) + 0.09))); if (f < fmin) f = min(fmin, px - 14); f = max(24, f); const d0 = min(px - f, floor((st.deep || 110) * 0.8)), hh = Math.ceil((f + d0) / TH), d = hh * TH - f, sk = floor(d * (st.sk === undefined ? SKEW : st.sk));
    for (let q = 0; q < hh; q++) { const v = q * TH + 4, a = v < f ? 0 : (v - f) / d * sk, b = w * TW + min(1, v / d) * sk; for (let c = 0; c < w + 3; c++) { const e = c * TW + 8; if (e > a - 2 && e < b + 3 && x + c < r.cw && y - q >= 0) { const i = (y - q) * r.cw + x + c; if (r.k[i] !== 15) r.k[i] = 8; } } }
    const o = { t: g.t, x: (r.x0 + x) * TW, y: (r.y0 + y + 1) * TH, w: w * TW, f, d, sk, s: floor(rnd() * 1e6), land: r.land, door: -1 };
    if (door && w >= 3) { const c = floor(w / 2); o.door = c * TW + 8; if (y + 1 < r.ch) r.doors.push({ cx: x + c, cy: y + 1, x: (r.x0 + x + c) * TW + 8, y: (r.y0 + y + 1) * TH + 5, n: o.s % 9973, t: g.t }); }
    r.builds.push(o); return hh;
  }
  const SKEW = 0.3;

  /* 曲がった土の道。水の上は橋にする。両端はまっすぐ入る */
  function trail(r, t, a, b, bow, wob) {
    const { k, rd } = r, L = Math.hypot(a[0] - b[0], (a[1] - b[1]) * 0.6), n = Math.ceil(L * 1.6) + 1, nx = -(b[1] - a[1]) / (L || 1), ny = (b[0] - a[0]) / (L || 1);
    for (let q = 0; q <= n; q++) { const u = q / n, s = S(u * Math.PI), o = s * bow + S(u * 9 + bow) * wob * s, x = a[0] + (b[0] - a[0]) * u + nx * o * 0.8, y = a[1] + (b[1] - a[1]) * u + ny * o * 0.8, R1 = 1.9 + vn(x / 6, y / 12, 991) * 0.6; t.each(floor(x - 3), floor(y - 5), floor(x + 3), floor(y + 5), (i, X, Y) => { const e = k[i]; if (e === 15 || e === 8 || rd[i] & 3 || Math.hypot((X - x) / R1, (Y - y) / (R1 * 1.7)) > 1.05) return; k[i] = e === 4 || e === 14 || e === 10 ? 10 : 2; rd[i] = 4; }); }
  }
  /* 隣へ続く道の、境をまたぐ所。両側の地域が同じ線を引く。返すのは内側の端 */
  const cross = (r, t, q) => { const x = q.cx - r.x0, y = q.cy - r.y0, n = 11; trail(r, t, [x - q.ux * n, y - q.uy * n * 2], [x + q.ux * n, y + q.uy * n * 2], 0, 0); return [x - q.ux * n, y - q.uy * n * 2, 1]; };

  /* ---- 街 ---- 隣へ続く道を太い通りでつなぎ、残りを区画に割って建物を詰める。外れは野原のまま残す */
  function streets(r, g, t, rnd) {
    const { cw, ch, k, rd } = r, aw = 5, sw = 2, [mx, my] = MID[r.id], hx = mx - r.x0 + floor((rnd() - 0.5) * 14), hy = my - r.y0 + floor((rnd() - 0.5) * 24), hard = i => k[i] !== 15 && k[i] !== 14 && k[i] !== 13 && !(rd[i] === 4 && k[i] === 2);
    /* 水を渡る所は橋。川に沿って長く続く所は橋にせず、岸を埋める */
    const lay = (i, c, bit) => { if (!hard(i)) return; if (k[i] === 4 || k[i] === 10) { const st = bit === 1 ? cw : 1, lim = bit === 1 ? 18 : 10, w = j => j >= 0 && j < k.length && (k[j] === 4 || k[j] === 10); let n = 1; for (let q = 1; q < lim && w(i + q * st); q++) n++; for (let q = 1; q < lim && w(i - q * st); q++) n++; if (n < lim) { if (c) { k[i] = 10; rd[i] = rd[i] & 3 | bit; } return; } } if (c) { k[i] = 2; rd[i] = rd[i] & 3 | bit; } else if (k[i] !== 2) k[i] = 3; };
    const V = (x, y0, y1) => { if (y0 > y1) [y0, y1] = [y1, y0]; x = floor(x); t.each(x - 2 - sw, floor(y0) - 3, x + aw - 3 + sw, floor(y1) + 3, (i, X) => lay(i, X >= x - 2 && X <= x + aw - 3, 1)); };
    const Hh = (y, x0, x1) => { if (x0 > x1) [x0, x1] = [x1, x0]; y = floor(y); t.each(floor(x0) - 2, y - 6, floor(x1) + 2, y + 5, (i, X, Y) => lay(i, Y >= y - 3 && Y <= y + 3, 2)); };
    const xs = [hx], ys = [hy], farX = x => xs.every(q => abs(q - x) > 15), farY = y => ys.every(q => abs(q - y) > 28), town = (x, y) => t.inb(floor(x), floor(y)) && hard(floor(y) * cw + floor(x));
    const ends = r.gates.map(q => { const p = cross(r, t, q); let x = p[0], y = p[1], n = 0; while (n < 70 && !town(x, y)) { x -= q.ux; y -= q.uy * 2; n++; } if (n >= 70) return null; for (let e = 0; e < 5; e++) { x -= q.ux; y -= q.uy * 2; } return { p, x: max(4, min(cw - 5, x)), y: max(6, min(ch - 7, y)), h: abs(q.ux) > abs(q.uy) }; }).filter(Boolean);
    /* 太い通り。まん中で交わる二本と、道の入り口へ向かう枝。近すぎる通りは束ねる */
    let xa = hx, xb = hx, ya = hy, yb = hy; for (const e of ends) { if (e.h) { let y = e.y; const n = ys.find(q => abs(q - y) <= 28); if (n !== undefined) y = n; else ys.push(y); e.y2 = y; Hh(y, e.x, hx); if (y !== e.y) V(e.x, e.y, y); ya = min(ya, y); yb = max(yb, y); xa = min(xa, e.x); xb = max(xb, e.x); } else { let x = e.x; const n = xs.find(q => abs(q - x) <= 15); if (n !== undefined) x = n; else xs.push(x); V(x, e.y, hy); if (x !== e.x) Hh(e.y, e.x, x); xa = min(xa, x); xb = max(xb, x); ya = min(ya, e.y); yb = max(yb, e.y); } }
    V(hx, ya, yb); Hh(hy, xa, xb);
    /* 残りの広い所にも通りを足し、行き止まりを輪にする */
    for (const s of [-1, 1]) { const x = hx + s * (24 + floor(rnd() * 12)), y = hy + s * (44 + floor(rnd() * 20)); if (farX(x) && town(x, hy)) { xs.push(x); V(x, max(ya - 14, hy - 60), min(yb + 14, hy + 60)); } if (farY(y) && town(hx, y)) { ys.push(y); Hh(y, max(xa - 8, hx - 34), min(xb + 8, hx + 34)); } }
    for (const e of ends) trail(r, t, e.p, [e.x, e.y], (rnd() - 0.5) * 6, 1); return { hx, hy };
  }
  const pickB = (g, rnd) => ({ t: pickW(g.BL, rnd()) });
  function lots(r, g, t, rnd, kind) {
    const { cw, ch, k } = r, used = new Uint8Array(cw * ch), free = i => k[i] === 0 && !used[i], low = kind === 'yard', pool = g.pool === undefined ? 0.04 : g.pool, pave = i => { if (k[i] === 0) k[i] = 3; };
    for (let y = 4; y < ch - 4; y++) for (let x = 3; x < cw - 3; x++) {
      if (!free(y * cw + x)) continue; const mw = 7 + floor(rnd() * (low ? 14 : 12)), mh = (low ? 14 : 18) + floor(rnd() * (low ? 14 : 24)); let w = 0; while (w < mw && x + w < cw - 3 && free(y * cw + x + w)) w++; let h = 0; while (h < mh && y + h < ch - 3 && t.all(x, y + h, x + w - 1, y + h, free)) h++;
      /* すき間が細く残るなら取り込む */ let e = 0; while (e < 4 && x + w + e < cw - 3 && t.all(x + w + e, y, x + w + e, y + h - 1, free)) e++; if (e < 4) w += e;
      const al = e < 4 ? 0 : 1, be = 4; t.each(x, y, x + w - 1 + al, y + h - 1, i => { used[i] = 1; }); t.each(x + w, y, x + w + al - 1, y + h - 1, pave);
      /* 右の側面がはみ出さないよう、右に二列あけておく */
      const bw = w - 2, bot = y + h - 1 - be, H = bot - y + 1, u = rnd(); if (bw < 4 || H < 7) { t.each(x, y, x + w - 1, y + h - 1, pave); continue; }
      if (u < 0.05) { /* 広場 */ t.each(x, y, x + w - 1, y + h - 1, i => { k[i] = 3; }); continue; }
      if (u < 0.13) { /* 緑地 */ t.each(x, y, x + w - 1, y + h - 1, (i, X, Y) => { k[i] = X > x && X < x + w - 1 && Y > y && Y < y + h - 2 ? 1 : 3; }); continue; }
      if (u < 0.13 + pool && g.w && w > 6) { /* 池 */ t.each(x, y, x + w - 1, y + h - 1, (i, X, Y) => { k[i] = X > x && X < x + w - 2 && Y > y + 1 && Y < y + h - 4 ? 4 : 3; }); continue; }
      /* 建物を横に並べる。奥の列から建て、手前の列を後に置く */ let cx = x; while (cx < x + bw) { let q = min(x + bw - cx, 4 + floor(rnd() * 5)); if (x + bw - cx - q < 4) q = x + bw - cx; if (q < 3) break; const B = pickB(g, rnd); let left = H; const hw = build(r, t, B, rnd, cx, bot, q, max(6, left - floor(rnd() * 3)), g.F, r.doors.length < 9 && q >= 4 && rnd() < 0.5); left -= hw + 4; let yy = bot - hw - 4; while (left > 9) { const h1 = build(r, t, pickB(g, rnd), rnd, cx, yy, q, left, g.F, r.doors.length < 9 && q >= 4 && rnd() < 0.3) + 4; left -= h1; yy -= h1; } cx += q + (rnd() < 0.2 ? 2 : 0); }
      t.each(x, y, x + w - 1, y + h - 1, pave);
    }
    for (let i = 0; i < k.length; i++) pave(i);
    /* 空きすぎた舗装に家を足す。空きの広さは足し込み表で調べ、大きい家から順に入れる */
    let area = 0; for (const e of k) if (e < 4) area++; const Q = new Int32Array((cw + 1) * (ch + 1)), sum = () => { for (let y = 0; y < ch; y++) for (let x = 0, a = 0; x < cw; x++) { a += k[y * cw + x] === 3 ? 1 : 0; Q[(y + 1) * (cw + 1) + x + 1] = Q[y * (cw + 1) + x + 1] + a; } }, full = (x0, y0, x1, y1) => x0 >= 0 && y0 >= 0 && x1 < cw && y1 < ch && Q[(y1 + 1) * (cw + 1) + x1 + 1] - Q[y0 * (cw + 1) + x1 + 1] - Q[(y1 + 1) * (cw + 1) + x0] + Q[y0 * (cw + 1) + x0] === (x1 - x0 + 1) * (y1 - y0 + 1); sum(); const tall = Math.ceil((44 + 26 * (g.F[0] - 1)) / TH) + 3;
    const L = []; for (let i = 0; i < k.length; i++) if (k[i] === 3) L.push(i); for (let n = 0; n < 5000 && L.length && r.builds.length < area / 230; n++) { const i = L[floor(rnd() * L.length)], x = i % cw, y = (i / cw) | 0; if (k[i] !== 3) continue; let w = 5 + floor(rnd() * 7), h = tall + floor(rnd() * (low ? 7 : 13)); while (w > 3 && !full(x - 1, y - tall - 1, x + w + 1, y + 2)) w--; if (w < 4) continue; while (h > tall && !full(x - 1, y - h - 1, x + w + 1, y + 2)) h--; build(r, t, pickB(g, rnd), rnd, x, y, w, h, g.F, r.doors.length < 9 && rnd() < 0.5); sum(); }
  }

  /* ---- 野山 ---- 水と草むらを起伏から決め、家の集まる所と隣への道を、曲がった道でつなぐ */
  function wild(r, g, t, rnd) {
    const { cw, ch, k, rd } = r, s = g.seed * 100, P = [], ed = (x, y) => EDG[(y + r.y0) * WW + x + r.x0] * 2;
    for (let y = 26; y < ch - 14; y += 54) for (let x = 14; x < cw - 10; x += 31) { if (rnd() > 0.9) continue; const a = max(0, min(cw - 1, x + floor((rnd() - 0.5) * 16))), b = max(0, min(ch - 1, y + floor((rnd() - 0.5) * 30))), i = b * cw + a; if (k[i] === 0 && ed(a, b) > 90) P.push([a, b]); }
    const gate = r.gates.map(q => [q.cx - r.x0 - q.ux * 11, q.cy - r.y0 - q.uy * 22, 1]);
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const i = y * cw + x; if (k[i]) continue; const wx = (x + r.x0) * 16, wy = (y + r.y0) * 16; let md = 1e9; for (const p of P) md = min(md, Math.hypot(x - p[0], y - p[1])); for (const p of gate) md = min(md, Math.hypot(x - p[0], y - p[1])); if (g.pond && ed(x, y) > 60 && fb(wx / 560, wy / 560, s + 11) < g.pond + 0.05 - max(0, 1 - md / 13) * 0.5) { k[i] = 4; rd[i] = 4; } else k[i] = fb(wx / 300, wy / 300, s + 21) > 0.57 ? 1 : 0; }
    /* 水ぎわの角をならす */
    for (let n = 0; n < 2; n++) { const w = k.slice(); for (let y = 2; y < ch - 2; y++) for (let x = 2; x < cw - 2; x++) { const i = y * cw + x; if (w[i] === 15 || w[i] === 14) continue; let b = 0; for (let v = -2; v <= 2; v++) for (let u = -1; u <= 1; u++) b += w[i + v * cw + u] === 4 ? 1 : 0; if (b > 8) { k[i] = 4; rd[i] = 4; } else if (k[i] === 4 && b < 6) { k[i] = 0; rd[i] = 0; } } }
    /* 道。いちばん近い相手から順につなぎ、少しだけ輪を足す */
    r.gates.forEach(q => cross(r, t, q)); P.push(...gate); const road = (a, b) => trail(r, t, a, b, (rnd() - 0.5) * Math.hypot(a[0] - b[0], (a[1] - b[1]) * 0.7) * 0.4, 1.6);
    const inn = [0], out = P.map((_, i) => i).slice(1); while (out.length) { let b = null, d0 = 1e9; for (const i of inn) for (const j of out) { const d = Math.hypot(P[i][0] - P[j][0], (P[i][1] - P[j][1]) * 0.8) + (P[i][2] ? 30 : 0); if (d < d0) { d0 = d; b = [i, j]; } } road(P[b[0]], P[b[1]]); inn.push(b[1]); out.splice(out.indexOf(b[1]), 1); } for (let n = 0; n < 4; n++) { const a = P[floor(rnd() * P.length)], b = P[floor(rnd() * P.length)]; if (a !== b && Math.hypot(a[0] - b[0], a[1] - b[1]) < 90) road(a, b); }
    /* 岸の上まで橋にしない */
    { const o = k.slice(); for (let y = 3; y < ch - 3; y++) for (let x = 2; x < cw - 2; x++) { const i = y * cw + x; if (o[i] !== 10) continue; let n = 0; for (let v = -3; v <= 3; v++) for (let u = -2; u <= 2; u++) { const e = o[i + v * cw + u]; if (e !== 4 && e !== 10 && e !== 14) n++; } if (n > 6) k[i] = 2; } }
    /* 家。道の北側に、道へ正面を向けて建てる */
    for (const p of P) { if (p[2]) continue; let n = 0; for (let e = 0; e < 150 && n < 4; e++) { const w = 4 + floor(rnd() * 3), h = 8 + floor(rnd() * 5), x = floor(p[0] - 17 + rnd() * 30), y = floor(p[1] - 22 + rnd() * 44); if (!t.all(x - 1, y - h - 1, x + w + 2, y + 3, (i, X, Y) => (k[i] === 0 || k[i] === 1) && ed(X, Y) > 40)) continue; let near = 0; t.each(x, y + 1, x + w - 1, y + 9, i => { if (k[i] === 2) near++; }); if (near < 3) continue; build(r, t, { t: pickW(g.BL, rnd()) }, rnd, x, y, w, h, g.F, rnd() < 0.6 && r.doors.length < 9); t.each(x, y + 1, x + w - 1, y + 3, i => { if (k[i] !== 2) { k[i] = 2; rd[i] = 4; } }); n++; } }
    /* 道から少し入った所にも、ぽつぽつと建てる */
    let area = 0; for (const e of k) if (e < 4) area++; for (let n = 0; n < 2400 && r.builds.length < area / 620; n++) { const w = 4 + floor(rnd() * 4), h = 8 + floor(rnd() * 6), x = 5 + floor(rnd() * (cw - w - 12)), y = h + 8 + floor(rnd() * (ch - h - 18)); if (!t.all(x - 1, y - h - 2, x + w + 2, y + 4, (i, X, Y) => (k[i] === 0 || k[i] === 1) && ed(X, Y) > 60)) continue; let near = 0; t.each(x - 7, y - h, x + w + 7, y + 14, i => { if (k[i] === 2) near++; }); if (near < 4) continue; build(r, t, { t: pickW(g.BL, rnd()) }, rnd, x, y, w, h, g.F, rnd() < 0.4 && r.doors.length < 9); t.each(x, y + 1, x + w - 1, y + 2, i => { k[i] = 2; rd[i] = 4; }); }
  }

  /* ---- 仕上げ ---- 部屋の壁を升に起こし、どこからでも歩いて行けるようにつなぐ */
  function finish(r, seedCells) {
    const { cw, ch, k, lv, ok, rd } = r;
    if (r.inside) { const fr = r.fr, src = k.slice(), L = (x, y) => lv[max(0, min(ch - 1, y)) * cw + max(0, min(cw - 1, x))]; for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const i = y * cw + x, l = lv[i]; let face = 0; for (let d = 1; d <= fr * 2 && !face; d++) if (y - d >= 0 && lv[i - d * cw] - l >= Math.ceil(d / fr)) face = 1; const pass = src[i] === 2; if (face) k[i] = pass ? 7 : 5; else if (L(x - 1, y) < l || L(x + 1, y) < l || L(x, y - 1) < l) k[i] = pass ? 7 : 6; } }
    const go = () => { ok.fill(0); const st = []; for (const c of seedCells) { const i = c[1] * cw + c[0]; if (WALK[k[i]] && !ok[i]) { ok[i] = 1; st.push(i); } } while (st.length) { const i = st.pop(), x = i % cw; for (const d of [1, -1, cw, -cw]) { const j = i + d; if (j < 0 || j >= k.length || (d === 1 && x === cw - 1) || (d === -1 && x === 0) || ok[j] || !WALK[k[j]]) continue; ok[j] = 1; st.push(j); } } };
    go();
    /* 離れた所をつなぐ。広ければ道や橋を通し、狭ければ茂みで埋める */
    const seen = new Uint8Array(cw * ch); for (let s = 0; s < k.length; s++) { if (seen[s] || ok[s] || !WALK[k[s]]) continue; const comp = [s]; seen[s] = 1; for (let q = 0; q < comp.length; q++) { const i = comp[q], x = i % cw; for (const d of [1, -1, cw, -cw]) { const j = i + d; if (j < 0 || j >= k.length || (d === 1 && x === cw - 1) || (d === -1 && x === 0)) continue; if (!seen[j] && WALK[k[j]]) { seen[j] = 1; comp.push(j); } } }
      if (comp.length < 70) { for (const i of comp) k[i] = 12; continue; }
      const from = new Int32Array(k.length).fill(-1), qu = comp.slice(); for (const i of comp) from[i] = i; let hit = -1; for (let q = 0; q < qu.length && hit < 0; q++) { const i = qu[q], x = i % cw; for (const d of [cw, -cw, 1, -1]) { const j = i + d; if (j < 0 || j >= k.length || (d === 1 && x === cw - 1) || (d === -1 && x === 0) || from[j] >= 0 || k[j] === 8 || k[j] === 15) continue; from[j] = i; if (ok[j]) { hit = j; break; } qu.push(j); } } if (hit < 0) { for (const i of comp) k[i] = 12; continue; }
      for (let i = hit, n = 0; from[i] !== i && n < 400; i = from[i], n++) { const x = i % cw, y = (i / cw) | 0; for (let v = -2; v <= 2; v++) for (let u = -1; u <= 1; u++) { const X = x + u, Y = y + v; if (X < 0 || Y < 0 || X >= cw || Y >= ch) continue; const j = Y * cw + X; if (k[j] === 5 || k[j] === 6) k[j] = 7; else if (k[j] === 4 || k[j] === 14) { k[j] = 10; rd[j] = 4; } else if (k[j] === 12 || k[j] === 11) { k[j] = r.inside ? 3 : 2; rd[j] = 4; } } } go(); }
  }
  /* 置き物。まわりが広く空いている升にだけ置くので、道をふさがない */
  const RAD = p => (SL.props && SL.props[p] ? SL.props[p].r : 6) || 0;
  function scatter(r, g, t, rnd) {
    const { cw, ch, k } = r, s = g.seed * 100, near = [], put = (p, cx, cy, fl, ox, oy) => { const P = SL.props[p]; if (!P) return; near.push([cx, cy, P.w]); r.props.push([p, (r.x0 + cx) * TW + 8 + (ox || 0), (r.y0 + cy) * TH + 5 + (oy || 0), fl ? 1 : 0]); if (P.r) { const w = max(0, Math.round((P.r - 6) / TW)); for (let u = -w; u <= w; u++) if (cx + u >= 0 && cx + u < cw) { const i = cy * cw + cx + u; if (WALK[k[i]]) k[i] = 11; if (P.r > 9 && cy > 0 && WALK[k[i - cw]]) k[i - cw] = 11; } } };
    const far = (x, y, d) => !near.some(n => abs(n[1] - y) < 5 && abs(n[0] - x) * 16 < (n[2] + d) * 0.4), door = (x, y) => r.doors.some(q => abs(q.cx - x) < 3 && y - q.cy < 5 && y >= q.cy - 1), soft = c => c === 0 && wildL || c === 1 && wildL || c === 13, wildL = g.L === 'wild';
    /* 林。境をまたいで続く。幹を寄せて植え、葉を重ねる。奥の縁は低い物にして、裏を歩く人を隠さない */
    const low = g.rimL.filter(q => (SL.props[q[0]] || {}).h < 56), G0 = 0.6; if (g.rimL.length) for (let y = 3; y < ch - 1; y++) for (let x = 1; x < cw - 1; x++) { const i = y * cw + x; if (!soft(k[i])) continue; const X = (x + r.x0) * TW, Y = (y + r.y0) * TH, v = grove(X, Y); if (v < G0 || !t.all(x - 1, y - 2, x + 1, y + 2, j => k[j] !== 2 && k[j] !== 10 && k[j] !== 8 && k[j] !== 3) || door(x, y)) continue; if (v > G0 + 0.035) r.dense[i] = 1; if (h2(x + r.x0 + (y & 4 ? 1 : 0) >> 1, y + r.y0 >> 2, s + 61) < 0.86 && ((x + r.x0 + (y + r.y0 & 4 ? 1 : 0)) & 1) === 0 && ((y + r.y0) & 3) === 0) { const back = grove(X, Y - 60) > G0 && grove(X, Y - 34) > G0, p = back ? pickW(g.rimL, rnd()) : low.length ? pickW(low, rnd()) || low[0][0] : null; const P = p && SL.props[p]; /* 葉の茂る物は重ねて群れさせ、岩や看板は間をあける */ if (P && (P.sway || P.h > 58 && !P.li || (rnd() < 0.42 && far(x, y, P.w)))) put(p, x, y, rnd() < 0.5, floor((rnd() - 0.5) * 14), floor((rnd() - 0.5) * 10)); } }
    for (let i = 0; i < k.length; i++) if (r.dense[i] && WALK[k[i]]) k[i] = 11;
    for (let y = 5; y < ch - 3; y += 2) for (let x = 3; x < cw - 3; x++) {
      const i = y * cw + x, c = k[i]; if (!WALK[c] || c === 2 || c === 7 || c === 10) continue; const nat = soft(c), d = vn((x + r.x0) / 9, (y + r.y0) / 18, s + 83), side = !nat && (k[i + 1] === 2 || k[i - 1] === 2 || k[i + cw] === 2 || k[i - cw] === 2 || k[min(k.length - 1, i + cw * 3)] === 2); const p0 = nat ? 0.035 + d * d * 0.36 * g.den * 2 : c === 1 ? 0.12 : side ? 0.07 : 0.016; if (rnd() > p0) continue; const p = pickW(nat && (c === 13 || rnd() < 0.3) ? g.rimL : g.prL, rnd()), P = p && SL.props[p]; if (!P) continue; const m = max(1, Math.ceil(P.r / 16)); if (!t.all(x - m - 1, y - 3, x + m + 1, y + 2, j => WALK[k[j]]) || !far(x, y, P.w) || door(x, y)) continue;
      /* 背の高い物のすぐ北は人が隠れるので、北が道の時は置かない */ if (P.h > 60 && P.r && [2, 3, 4, 5, 6].some(n => k[i - n * cw] === 2)) continue; put(p, x, y, rnd() < 0.5 && !P.line && !/sign|vend|kiosk|arcade|holo|capsule|teleph|roadSign|stall/i.test(p));
    }
  }
  /* 戦える広さのある場所と、次の目的地 */
  function spots(r, t, rnd) { const { cw, ch, ok } = r; for (const [lim, gap] of [[84, 13], [64, 10]]) for (let n = 0; n < 1600 && r.spots.length < 20; n++) { const x = 6 + floor(rnd() * (cw - 12)), y = 8 + floor(rnd() * (ch - 14)); if (!ok[y * cw + x]) continue; let a = 0; t.each(x - 4, y - 5, x + 4, y + 5, i => { a += ok[i]; }); if (a < lim || r.spots.length > 7 && lim < 80 || r.spots.some(q => Math.hypot(q.cx - x, (q.cy - y) * 0.6) < gap)) continue; r.spots.push({ cx: x, cy: y, x: (r.x0 + x) * TW + 8, y: (r.y0 + y) * TH + 4 }); } }

  const BOX = {};
  function region(id) {
    if (BOX[id]) return BOX[id]; divide(); const g = REG[id], b = BB[id], me = ORDER.indexOf(id), r = BOX[id] = newRec(id, id, b[2] - b[0] + 1, b[3] - b[1] + 1, b[0], b[1]), t = tools(r), rnd = rng(g.seed * 7919), { k, rd, cw, ch } = r, city = g.L !== 'wild'; r.dense = new Uint8Array(cw * ch);
    r.gates = LINK[id].map(q => Object.assign({ x: q.cx * TW + 8, y: q.cy * TH + 4 }, q));
    for (let y = 0, i = 0; y < ch; y++) for (let x = 0; x < cw; x++, i++) { const X = x + b[0], Y = y + b[1], n = Y * WW + X, wx = X * TW + 8, wy = Y * TH + 4; if (OWN[n] !== me) k[i] = 15; else if (coast(wx, wy)) { k[i] = 14; rd[i] = 4; } else if (river(wx, wy)) { k[i] = 4; rd[i] = 4; } else k[i] = city && EDG[n] * 2 < skirt(wx, wy) ? 13 : 0; }
    if (city) { streets(r, g, t, rnd); lots(r, g, t, rnd, g.L); } else wild(r, g, t, rnd);
    /* 手前の建物が奥の建物に重なるよう、奥から描く順に並べる */
    r.builds.sort((a, c) => a.y - c.y || a.x - c.x);
    let seed = 0, d0 = 1e9; const mx = MID[id][0] - b[0], my = MID[id][1] - b[1]; for (let i = 0; i < k.length; i++) if (k[i] === 2) { const d = Math.hypot(i % cw - mx, ((i / cw | 0) - my) / 2); if (d < d0) { d0 = d; seed = i; } } const sc = [seed % cw, seed / cw | 0];
    finish(r, [sc]); scatter(r, g, t, rnd); finish2(r, sc); spots(r, t, rnd); r.dense = null; return r;
  }
  /* 置き物のあとで、歩ける升だけを数え直す */
  function finish2(r, s) { const { cw, ch, k, ok } = r, st = [s[1] * cw + s[0]]; ok.fill(0); ok[st[0]] = 1; while (st.length) { const i = st.pop(), x = i % cw; for (const d of [1, -1, cw, -cw]) { const j = i + d; if (j < 0 || j >= k.length || (d === 1 && x === cw - 1) || (d === -1 && x === 0) || ok[j] || !WALK[k[j]]) continue; ok[j] = 1; st.push(j); } } r.doors = r.doors.filter(q => ok[q.cy * cw + q.cx]); }

  /* ---- 建物の中 ---- 部屋を下から上へつなぐ。壁は部屋の北側だけに面が見える */
  function room(id) {
    if (BOX[id]) return BOX[id]; const p = id.split(':'), land = p[1], g = REG[land], n = +p[2], r = newRec(id, land, 48, 104, 0, 0), t = tools(r), rnd = rng(33000 + n * 131 + g.seed); r.fr = 5; r.inside = 1; r.lv.fill(1); BOX[id] = r; const ks = Object.keys(BOX).filter(k => k.includes(':')); if (ks.length > 8) delete BOX[ks[0]];
    const N = 3, R = []; let y = 99, x = 24; const cut = (x0, y0, x1, y1, v) => t.each(max(2, x0), max(7, y0), min(45, x1), min(101, y1), i => { r.lv[i] = 0; r.k[i] = v === undefined ? 0 : v; });
    for (let a = 0; a < N; a++) { const w = 14 + floor(rnd() * 10), h = 19 + floor(rnd() * 6), cx = max(w / 2 + 3, min(44 - w / 2, x + (a ? (rnd() - 0.5) * 22 : 0))) | 0, y1 = y, y0 = y - h; if (a) { const q = R[a - 1]; cut(q.cx - 2, y - 1, q.cx + 2, q.y0 + 6, 2); cut(min(q.cx, cx) - 2, y - 1, max(q.cx, cx) + 2, y + 5, 2); } cut(cx - (w >> 1), y0, cx + (w >> 1), y1); /* 敷物 */ t.each(cx - (w >> 1) + 3, y0 + 9, cx + (w >> 1) - 3, y1 - 3, i => { r.k[i] = 1; }); R.push({ cx, x0: cx - (w >> 1), x1: cx + (w >> 1), y0, y1 }); y = y0 - 9; x = cx; }
    r.rooms = R; const a = R[0], z = R[N - 1]; r.start = [a.cx * TW + 8, (a.y1 - 3) * TH]; r.exit = [z.cx * TW + 8, (z.y0 + 6) * TH + 5]; r.camps = R.slice(1).map(q => [q.cx * TW + 8, ((q.y0 + 5 + q.y1) >> 1) * TH]);
    finish(r, [[a.cx, a.y1 - 3]]); const L = g.inL; for (const q of R) for (let e = 0; e < 26; e++) { const p2 = pickW(L, rnd()), P = SL.props[p2]; if (!P) continue; const side = rnd() < 0.7, X = side ? (rnd() < 0.5 ? q.x0 + 1 + floor(rnd() * 2) : q.x1 - 1 - floor(rnd() * 2)) : q.x0 + 2 + floor(rnd() * (q.x1 - q.x0 - 3)), Y = side ? q.y0 + 7 + floor(rnd() * (q.y1 - q.y0 - 9)) : q.y0 + 6; if (abs(X - q.cx) < 4 || r.props.some(o => abs(o[1] / TW - X) < (P.w + SL.props[o[0]].w) / 36 && abs(o[2] / TH - Y) < 4) || !WALK[r.k[Y * 48 + X]]) continue; r.props.push([p2, X * TW + 8, Y * TH + 5, 0]); const m = max(0, Math.round((P.r - 6) / TW)); for (let u = -m; u <= m; u++) if (WALK[r.k[Y * 48 + X + u]]) r.k[Y * 48 + X + u] = 11; }
    finish2(r, [a.cx, a.y1 - 3]); spots(r, t, rnd); return r;
  }

  /* ---- 外から見る形 ---- */
  const MAPS = {};
  function map(id) {
    if (id !== 'w') { const r = room(id); return r.map || (r.map = { id, W: r.cw, H: r.ch, rec: (x, y) => x >= 0 && y >= 0 && x < r.cw && y < r.ch ? r : null, one: r }); }
    divide(); return MAPS.w || (MAPS.w = { id: 'w', W: WW, H: WH, rec: (x, y) => x < 0 || y < 0 || x >= WW || y >= WH ? null : region(ORDER[OWN[y * WW + x]]) });
  }
  const kindAt = (m, cx, cy) => { const r = m.rec(cx, cy); return r ? r.k[(cy - r.y0) * r.cw + cx - r.x0] : 4; };
  const okAt = (m, cx, cy) => { const r = m.rec(cx, cy); return r ? r.ok[(cy - r.y0) * r.cw + cx - r.x0] : 0; };
  SL.world = { TW, TH, CW, CH, NX, NY, WW, WH, SKEW, ORDER, AT, REG, WALK, region, map, kindAt, okAt, h2, vn, fb, pickW, grove, divide, own: ownAt, mid, edge: () => { divide(); return [OWN, OW2, EDG]; }, neighbours: id => { divide(); return LINK[id].map(q => q.to); } };
})(typeof window !== 'undefined' ? window : self);
