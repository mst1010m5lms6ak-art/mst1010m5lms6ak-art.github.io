/* 世界の設計図。36の地域を 6×6 に並べ、一升 16×8点 の升目で「歩ける所・歩けない所・段差・水・道・建物」を決める。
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
  /* 升の種類。0:地面 1:別の地面 2:車道や道 3:舗装 7:階段 10:橋 は歩ける。4:水や空 5:崖の面 6:崖の縁 8:建物 9:境の尾根 11:置き物 12:届かない所 は通れない */
  const WALK = [1, 1, 1, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0];

  /* 地域の並び。下の段の左から、折り返しながら強くなる */
  const ORDER = 'sougen ekimae okujou yamazato yokocho drone dennou kanban suisou kashi jihanki densan jouki kanjou yuuen danchi yuki onshitsu kuukou sabaku taiyou kaitai bochi denwa kanchou kaitei shiokumi ichiba getsumen kidou kouku kousoku mokei kenpin chikurin hakushi'.split(' ');
  const AT = {}; ORDER.forEach((id, n) => { const r = floor(n / NX), c = n % NX; AT[id] = [r % 2 ? NX - 1 - c : c, NY - 1 - r]; });
  const GRID = []; for (const id in AT) GRID[AT[id][1] * NX + AT[id][0]] = id;

  /* 地域の作り。L:区画の型 b:地面 p:別の地面 r:道 w:水 c:崖(面, 色, 上の縁) B:建物と出やすさ F:階数の幅 pr:道ばたの物 rim:境の尾根の物 dec:地面の飾り
     in:建物の中(床, 色, 壁, 色, 置き物) wet:濡れた路面 canal:水路 hill:[大きさ, 一段目, 二段目] pond:水の出やすさ nat:土の上に建つ家の型 */
  const q = (L, o) => Object.assign({ L, F: [2, 5], den: 0.4, dec: '', rim: '', hill: [420, 0.6, 0.75], pond: 0, neon: 0 }, o);
  const REG = {
    sougen: q('wild', { b: 'grass grass', p: 'lush meadow', r: 'dirt dirt', w: 'river', c: 'rock rockF grass', B: 'mill1 brick4 tank1', F: [1, 2], pr: 'oakTree5 oakSmall4 bush5 hay1 antenna0.8 solarP1 robotS0.5', rim: 'oakTree2 oakSmall3 bush2', dec: 'flR flY flB flW stone', in: 'wood wood plank terra crate2 barrels2 hay1 sack2', pond: 0.3 }),
    ekimae: q('city', { b: 'tile whiteR', p: 'grass meadow', r: 'asph asph', w: 'river', c: 'curb whiteR whiteR', B: 'hall1 shop4 flat2 glass1', F: [2, 5], pr: 'planter3 bench3 kiosk1 signA2 lampS4 vend2 ledTree2', dec: 'manhole', in: 'tile whiteR panel mintD bench3 kiosk2 vend2 planter2 signA1' }),
    okujou: q('deck', { b: 'conc concF', p: 'grass weedG', r: 'plankD wood', w: 'sky', c: 'brick brickF concF', B: 'flat4 tank2 hut3', F: [1, 3], pr: 'laundry4 antenna3 planter2 solarP2 barrels1 acU2', dec: 'bolt', in: 'wood wood brick brickF crate2 laundry2 acU2 planter1' }),
    yamazato: q('wild', { b: 'grass autumn', p: 'paddy paddy', r: 'dirt roadJ', w: 'river', c: 'rock stepF autumn', B: 'wood5 rack1', F: [1, 2], pr: 'mapleTree5 pineJ3 kaki1.4 toro1 jizo1 antenna0.8 robotS0.6 bush2', rim: 'mapleTree3 pineJ3', dec: 'leafR leafY stone flW', in: 'wood wood plank wood toro2 crate2 sack2 andon2', pond: 0.28 }),
    yokocho: q('city', { b: 'cobble blueG', p: 'plate iron', r: 'tile tileC', w: 'canal', c: 'brick blueG blueG', B: 'wood3 shop5 flat1', F: [2, 3], pr: 'andon3 stall2 vend2 signA2 crate2 toro1 barrels1', dec: 'puddle manhole', in: 'wood wood plank wood andon3 stall1 crate2 barrels2', wet: 1, canal: 1, neon: 1, lane: 0 }),
    drone: q('yard', { b: 'conc concF', p: 'plate steel', r: 'asph asph', w: 'seaBay', c: 'curb concF concF', B: 'cont5 plant2 tank1', F: [1, 3], pr: 'crate3 padD2 drone3 bollard2 cableR2 lampS2 cone1', dec: 'bolt manhole', in: 'conc concF panel steel crate3 padD1 drone2 cableR2 barrels1', canal: 1, stripe: 1 }),
    dennou: q('city', { b: 'tile tileC', p: 'plate asph', r: 'asph asph', w: 'canal', c: 'curb tileC tileC', B: 'glass3 shop4 flat2', F: [3, 9], pr: 'vend2 stall1 holo1 hover1 cone1 lampS2 pole1 signA2', dec: 'puddle manhole', in: 'tile tileC panel navy rackS2 holo1 vend2 crate2', wet: 1, neon: 1 }),
    kanban: q('city', { b: 'tile coralT', p: 'tile yellowT', r: 'asph asphW', w: 'river', c: 'curb coralT coralT', B: 'shop6 glass1 hall0.6', F: [2, 5], pr: 'signA5 capsule2 kiosk2 arcade2 balloon1 bench1 lampS1', dec: 'manhole', in: 'check coralT panel coral arcade4 capsule3 signA2 bench1' }),
    suisou: q('city', { b: 'tile mintT', p: 'deckP blueD', r: 'plate steel', w: 'aqua', c: 'curb mintT mintT', B: 'aqua4 flat3 glass1', F: [3, 7], pr: 'coolT3 planter2 bench2 lampS2 coralC1 signA1 jelly1', dec: 'puddle', in: 'deckP blueD aquaW aqua coolT3 coralC2 jelly2 bench1', canal: 1, wet: 1 }),
    kashi: q('wild', { b: 'frost pinkG', p: 'frost mintG', r: 'waffle sponge', w: 'chocW', c: 'cake sponge pinkG', B: 'candy5 plant0.6', F: [1, 2], pr: 'lolly4 lollyG3 softC2 cane2 macaron2 cookie2 gummy2 robotS0.6', rim: 'lolly2 lollyG3 cane2', dec: 'jimmy jimmy2 chip', in: 'check pinkG cake sponge macaron2 cookie2 gummy2 cane2', pond: 0.3 }),
    jihanki: q('wild', { b: 'litter mossG', p: 'tile blueG', r: 'tile mintT', w: 'aqua', c: 'curb steel mossG', B: 'shop2 rack2 cont2', F: [1, 3], pr: 'vend7 vendB5 ledTree4 bambooB2 mossRock1 capsule1 bench1', rim: 'ledTree3 vend2 vendB2', dec: 'fallB puddle', in: 'tile mintT panel blueD vend4 vendB4 bench1 capsule2', pond: 0.24, neon: 1, night: 1 }),
    densan: q('yard', { b: 'deckP navy', p: 'circuit navy', r: 'plate steel', w: 'cool', c: 'panel steel navy', B: 'rack5 plant1 glass1', F: [2, 4], pr: 'rackS4 coolT3 cableR3 lampS2 bollard2 signA1', dec: 'bolt', in: 'deckP navy panel navy rackS5 coolT2 cableR2', canal: 1, neon: 1 }),
    jouki: q('yard', { b: 'brick brickF', p: 'plate iron', r: 'plate iron', w: 'oil', c: 'brick brickF brickF', B: 'plant5 brick2 tank2', F: [2, 4], pr: 'boiler2 tank2 gearBig2 barrels3 lampG3 pipes1 crate2 railEnd1', dec: 'bolt oilS coal', in: 'plate iron brick brickF boiler2 barrels3 gearBig2 crate2 pipes1', canal: 1 }),
    kanjou: q('city', { b: 'conc whiteR', p: 'grass lime', r: 'asph asphW', w: 'river', c: 'curb blueD whiteR', B: 'glass4 hall2 flat1', F: [4, 9], pr: 'lampS4 ledTree3 bench2 planter3 signA2 bollard1', dec: 'manhole', in: 'conc whiteR panel blueD bench4 signA2 planter2 vend1', rail: 1 }),
    yuuen: q('city', { b: 'check yellowT', p: 'grass lime', r: 'tile coralT', w: 'aqua', c: 'curb coral yellowT', B: 'candy1 tent3 shop3 dome1', F: [1, 3], pr: 'balloon4 capsule3 arcade3 kiosk2 ledTree2 bench2 signA1 statueM1', dec: 'jimmy jimmy2', in: 'check yellowT panel coral arcade4 capsule3 balloon3 statueM1' }),
    danchi: q('city', { b: 'conc concF', p: 'dirt dirt', r: 'asph asph', w: 'river', c: 'curb concF concF', B: 'flat6 cont2 shop1', F: [4, 8], pr: 'laundry2 bench2 acU2 crate1 oakSmall2 lampS2 cone1 vend1', dec: 'manhole', in: 'conc concF panel yellow laundry2 acU2 crate2 bench2' }),
    yuki: q('wild', { b: 'snow snow', p: 'ice ice', r: 'snow snowD', w: 'iceW', c: 'ice ice snow', B: 'brick3 dome1 rack1', F: [1, 2], pr: 'firSnow6 firSmall4 iceSpike1 snowRock2 snowman1 sled1 antenna1 robotS0.7', rim: 'firSnow4 firSmall3', dec: 'track twig stone', in: 'wood wood plank wood snowman1 crate2 barrels2 sled1', pond: 0.2 }),
    onshitsu: q('yard', { b: 'deckP whiteR', p: 'lush meadow', r: 'tile limeT', w: 'aqua', c: 'panel whiteR whiteR', B: 'dome5 white1 tank1', F: [1, 2], pr: 'podP5 planter4 oakSmall2 bush3 lampS2 drone1 anem1', dec: 'flR flB flW', in: 'lush meadow panel whiteR podP4 planter4 bush3 anem1', canal: 1 }),
    kuukou: q('yard', { b: 'conc concF', p: 'grass weedG', r: 'asph asph', w: 'river', c: 'curb concF concF', B: 'hall3 plant1 glass1', F: [1, 3], pr: 'padD3 drone2 cone3 bollard2 trolley3 signA2 weed3 dish1', dec: 'dande stone', in: 'tile whiteR panel blueD bench4 trolley3 signA2 kiosk1', stripe: 1 }),
    sabaku: q('wild', { b: 'sand sand', p: 'dirt sandF', r: 'cobble sandF', w: 'oasis', c: 'rock sandF sand', B: 'stone4 tank1 tent2', F: [1, 3], pr: 'cactus4 sandRock3 palmT2 obelisk0.6 jars1 ribs1 weed2 robotS1.4 solarP1', rim: 'sandRock4 cactus2', dec: 'bone scrub stone', in: 'cobble sandF stoneW sandF jars4 crate1 obelisk1 robotS1', pond: 0.16 }),
    taiyou: q('yard', { b: 'sand sand', p: 'deckP steel', r: 'conc concF', w: 'oasis', c: 'rock sandF sand', B: 'plant2 rack1 white1', F: [1, 2], pr: 'solarP9 beacon2 drone2 cableR1 cactus1 sandRock1 robotS1', dec: 'scrub stone', in: 'deckP steel panel steel solarP2 cableR3 rackS2 crate1' }),
    kaitai: q('yard', { b: 'dirt rust', p: 'plate iron', r: 'conc concF', w: 'oil', c: 'brick rust rust', B: 'cont4 plant3', F: [1, 3], pr: 'robotS7 robotL3 tyre1 barrels2 crate2 wreckCar2 cone1 cableR2', dec: 'bolt oilS tyre hub', in: 'plate iron panel rust robotS4 robotL2 crate2 barrels1', canal: 1 }),
    bochi: q('wild', { b: 'grass grave', p: 'dirt graveD', r: 'cobble graveD', w: 'bog', c: 'rock graveD grave', B: 'stone3 rack2', F: [1, 2], pr: 'deadTree4 graveB3 graveA4 graveC2 wispLamp2 gourd1 antenna1 robotS0.6', rim: 'deadTree3 graveB2', dec: 'tomb candleG leafR bone', in: 'cobble graveD stoneW graveD graveA2 graveB2 wispLamp2 rackS2', pond: 0.24, night: 1 }),
    denwa: q('city', { b: 'cobble terraT', p: 'grass mossG', r: 'cobble terraT', w: 'river', c: 'brick terra terraT', B: 'wood5 rack1 shop2 flat1', F: [1, 4], pr: 'teleph5 pole3 toro2 cableR2 pineJ2 signA1 bench1', dec: 'leafY stone', in: 'wood wood panel terra teleph4 rackS3 cableR2 toro1', lane: 0 }),
    kanchou: q('city', { b: 'tile whiteR', p: 'grass lime', r: 'asph asphW', w: 'aqua', c: 'curb blueD whiteR', B: 'mirror5 white2 hall1', F: [5, 12], pr: 'statueM2 planter4 bollard3 lampS3 bench1 ledTree1', dec: 'manhole', in: 'tile whiteR panel whiteR statueM2 planter3 bench2 bollard2', canal: 1 }),
    kaitei: q('wild', { b: 'seabed seaS', p: 'lush seaD', r: 'seabed seaR2', w: 'trench', c: 'rock seaR seaS', B: 'aqua3 dome2 stone1', F: [1, 3], pr: 'kelpT5 coralA3 coralB2 coralC3 anem2 shellBig1 jelly2 chest0.6 robotS0.8 vend0.5', rim: 'kelpT4 coralA2 coralC2', dec: 'star shell polyp stone', in: 'deckP seaR aquaW seaD coralB2 anem2 chest1 coolT2', pond: 0.2 }),
    shiokumi: q('deck', { b: 'plate steel', p: 'deckP mintT', r: 'plate steel', w: 'seaBay', c: 'panel steel steel', B: 'plant4 tank3', F: [2, 4], pr: 'pipes2 tank1 bollard3 coolT2 beacon3 cableR2 barrels2', dec: 'bolt oilS', in: 'plate steel panel steel coolT3 pipes1 barrels2 rackS1' }),
    ichiba: q('deck', { b: 'plankD wood', p: 'tile coralT', r: 'plankD wood', w: 'seaBay', c: 'brick coral wood', B: 'shop4 tent4 hut2', F: [1, 3], pr: 'stall5 crate3 barrels2 balloon2 kiosk2 andon1 sack1 cookie1', dec: 'shell', in: 'plankD wood plank coral crate3 barrels2 stall2 sack2' }),
    getsumen: q('wild', { b: 'moon moon', p: 'moon moonD', r: 'deckP steel', w: 'crater', c: 'rock moonF moon', B: 'dome3 white2 plant1', F: [1, 2], pr: 'moonRock4 crystalM2 moonSmall3 flagM1 dish1 rover1 robotS1 vend0.5', rim: 'moonRock4 moonSmall3', dec: 'foot shard stone', in: 'deckP steel panel whiteR rackS2 crystalM2 crate2 podP1', pond: 0.26 }),
    kidou: q('city', { b: 'deckP blueT', p: 'grass mintG', r: 'tile whiteR', w: 'sky', c: 'panel blueD blueD', B: 'glass3 white3 hall2', F: [3, 10], pr: 'beacon3 ledTree3 bollard2 drone2 bench2 signA2 padD1', dec: 'bolt', in: 'deckP blueD panel whiteR bench2 beacon2 signA2 drone1', canal: 1 }),
    kouku: q('deck', { b: 'moon moonF', p: 'plate yellow', r: 'plate steel', w: 'space', c: 'panel yellow moonF', B: 'cont3 plant3 dome1', F: [1, 3], pr: 'robotL2 cone4 beacon3 crate2 cableR2 crystalM2 rover1 lampS1', dec: 'bolt shard', in: 'plate steel panel yellow crate3 robotL1 cone2 cableR2', stripe: 1 }),
    kousoku: q('wild', { b: 'grass weedG', p: 'broken road', r: 'broken road', w: 'bog', c: 'curb concF weedG', B: 'hall1 cont2 shop1', F: [1, 2], pr: 'slabH2 wreckCar2 lampH2 weed5 guard1 cone2 bush2 roadSign1 oakSmall2 robotS1', rim: 'slabH2 oakSmall3 bush2', dec: 'dande hub tyre stone', in: 'conc concF panel yellow wreckCar1 cone3 tyre1 crate2 vend1', pond: 0.22 }),
    mokei: q('city', { b: 'check whiteT', p: 'grass lime', r: 'plankD wood', w: 'paint', c: 'cake sponge whiteT', B: 'toy6 glass1', F: [1, 4], pr: 'statueM4 capsule1 robotS2 balloon1 bollard2 lollyG2 planter1', dec: 'jimmy2', in: 'check whiteT panel yellow statueM3 robotS2 crate2 capsule1' }),
    kenpin: q('yard', { b: 'conc concF', p: 'plate yellow', r: 'deckP navy', w: 'oil', c: 'panel yellow concF', B: 'cont5 plant2 rack2', F: [2, 5], pr: 'crate5 trolley4 drone4 beacon2 signA1 cone1 robotL1', dec: 'bolt', in: 'conc concF panel navy crate5 trolley3 drone2 rackS1', stripe: 1, night: 1 }),
    chikurin: q('wild', { b: 'litter mossG', p: 'lush mossG', r: 'cobble stepF', w: 'river', c: 'rock stepF mossG', B: 'wood4 rack1', F: [1, 2], pr: 'bambooA6 bambooB6 shoot2 mossRock2 andon2 toro1 teleph0.6 robotS0.7', rim: 'bambooA4 bambooB4', dec: 'sasa fallB stone', in: 'wood wood plank wood andon3 toro2 crate1 mossRock1', pond: 0.24, night: 1 }),
    hakushi: q('city', { b: 'grid whiteT', p: 'grid blueT', r: 'grid whiteR', w: 'blank', c: 'panel whiteT whiteT', B: 'white6 mirror1', F: [1, 9], pr: 'cubeW6 statueM1 beacon1 signA1 bollard1', dec: '', in: 'grid whiteT panel whiteT cubeW4 beacon1 signA1' })
  };
  const wl = s => { s = (s || '').replace(/signA([d.]*)/g, (m, n) => { n = (+(n || 1) / 3).toFixed(2); return 'signA' + n + ' signB' + n + ' signC' + n; }); const o = []; let t = 0; for (const w of (s || '').split(' ')) { const m = /^([a-zA-Z]+)([\d.]*)$/.exec(w); if (m) o.push([m[1], t += +(m[2] || 1)]); } return o; }, pickW = (L, u) => { if (!L.length) return null; u *= L[L.length - 1][1]; for (const e of L) if (u < e[1]) return e[0]; return L[L.length - 1][0]; };
  ORDER.forEach((id, n) => { const g = REG[id]; g.id = id; g.n = n; g.seed = 11 + n * 17; for (const k of ['B', 'pr', 'rim']) g[k + 'L'] = wl(g[k]); const m = g.in.split(' '); g.inF = m.slice(0, 2); g.inW = m.slice(2, 4); g.inL = wl(m.slice(4).join(' ')); });

  /* 隣との門。両側の地域が同じ答えを得る。横はすべて、縦は市松につなぐ */
  const gateV = (i, j) => 44 + floor(h2(i, j, 901) * 104);               /* (i,j) と (i+1,j) の境。行 */
  const gateH = (i, j) => (i === 0 || i === NX - 1 || (i + j) % 2 === 0) ? 22 + floor(h2(i, j, 902) * 52) : -1; /* (i,j) と (i,j+1) の境。列 */

  const newRec = (id, land, cw, ch, x0, y0) => ({ id, land, cw, ch, x0, y0, k: new Uint8Array(cw * ch), lv: new Uint8Array(cw * ch), rd: new Uint8Array(cw * ch), ok: new Uint8Array(cw * ch), builds: [], props: [], gates: [], doors: [], spots: [], fr: 3 });

  /* ---- 升目の道具 ---- */
  const tools = r => { const { cw, ch, k, lv, rd } = r; return {
    I: (x, y) => y * cw + x, inb: (x, y) => x >= 0 && y >= 0 && x < cw && y < ch,
    fill: (x0, y0, x1, y1, v) => { for (let y = max(0, y0); y <= min(ch - 1, y1); y++) for (let x = max(0, x0); x <= min(cw - 1, x1); x++) k[y * cw + x] = v; },
    all: (x0, y0, x1, y1, f) => { if (x0 < 0 || y0 < 0 || x1 >= cw || y1 >= ch) return false; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (!f(y * cw + x, x, y)) return false; return true; },
    each: (x0, y0, x1, y1, f) => { for (let y = max(0, y0); y <= min(ch - 1, y1); y++) for (let x = max(0, x0); x <= min(cw - 1, x1); x++) f(y * cw + x, x, y); }
  }; };
  /* 建物を一つ置く。x,y は左の列と下の行、w は幅(列)、h は奥行きまで含めた高さ(行)。f:正面の高さ d:屋根の奥行き(点) */
  function build(r, t, g, rnd, x, y, w, h, F, door) {
    const px = h * TH, st = SL.STYLE && SL.STYLE[g.t] || {}, fh = st.fh || 26, lo = st.lo || 30, fmin = lo + fh * max(0, F[0] - 1), want = lo + fh * floor(F[0] - 1 + rnd() * (F[1] - F[0] + 1)); let f = min(want, floor(px * (st.max || 0.74))); if (f < fmin) f = min(fmin, px - 14); f = max(24, f); const d = min(px - f, st.deep || 110), hh = Math.ceil((f + d) / TH);
    t.fill(x, y - hh + 1, x + w - 1, y, 8); const o = { t: g.t, x: r.x0 * TW + x * TW, y: (r.y0 + y + 1) * TH, w: w * TW, f, d: hh * TH - f, s: floor(rnd() * 1e6), land: r.land, door: -1 };
    if (door && w >= 3) { const c = floor(w / 2); o.door = c * TW + 8; if (y + 1 < r.ch) r.doors.push({ cx: x + c, cy: y + 1, x: (r.x0 + x + c) * TW + 8, y: (r.y0 + y + 1) * TH + 5, n: o.s % 9973, t: g.t }); }
    r.builds.push(o); return hh;
  }

  /* ---- 街 ---- 門どうしを太い通りでつなぎ、残りを区画に割って建物を詰める */
  function streets(r, g, t, rnd, deck) {
    const { cw, ch, k, rd } = r, gt = d => r.gates.find(q => q.d === d), aw = 5, sw = deck ? 0 : 2, hx = 34 + floor(rnd() * 28), hy = 74 + floor(rnd() * 44);
    const V = (x, y0, y1) => { if (y0 > y1) [y0, y1] = [y1, y0]; y0 = max(0, y0 - 3); y1 = min(ch - 1, y1 + 3); t.each(x - 2 - sw, y0, x + aw - 3 + sw, y1, (i, X) => { const c = X >= x - 2 && X <= x + aw - 3; if (c) { k[i] = 2; rd[i] |= 1; } else if (k[i] !== 2) k[i] = 3; }); };
    const Hh = (y, x0, x1) => { if (x0 > x1) [x0, x1] = [x1, x0]; x0 = max(0, x0 - 2); x1 = min(cw - 1, x1 + 2); t.each(x0, y - 3 - sw * 1.5 | 0, x1, y + 3 + sw, (i, X, Y) => { const c = Y >= y - 3 && Y <= y + 3; if (c) { k[i] = 2; rd[i] |= 2; } else if (k[i] !== 2) k[i] = 3; }); };
    const xs = [], ys = []; for (const q of r.gates) { if (q.d === 'N') { V(q.c, 0, hy); xs.push(q.c); } if (q.d === 'S') { V(q.c, hy, ch - 1); xs.push(q.c); } if (q.d === 'W') { Hh(q.c, 0, hx); ys.push(q.c); } if (q.d === 'E') { Hh(q.c, hx, cw - 1); ys.push(q.c); } }
    const xa = min(hx, ...xs, 16), xb = max(hx, ...xs, cw - 18); Hh(hy, xa, xb); const ya = min(hy, ...ys, 30), yb = max(hy, ...ys, ch - 32); V(hx, ya, yb);
    /* 上下の外側にも一本ずつ通し、行き止まりを輪にする */
    if (hy - ya > 34) { const y = ya; Hh(y, xa, xb); V(rnd() < 0.5 ? xa : xb, y, hy); } if (yb - hy > 34) { Hh(yb, xa, xb); V(rnd() < 0.5 ? xa : xb, hy, yb); } return { hx, hy };
  }
  const pickB = (g, rnd) => ({ t: pickW(g.BL, rnd()) });
  function lots(r, g, t, rnd, kind) {
    const { cw, ch, k, lv } = r, used = new Uint8Array(cw * ch), free = i => k[i] === (kind === 'deck' ? 4 : 0) && !used[i], low = kind === 'yard';
    for (let y = 4; y < ch - 4; y++) for (let x = 3; x < cw - 3; x++) {
      if (!free(y * cw + x)) continue; const mw = 6 + floor(rnd() * (low ? 14 : 12)), mh = (low ? 14 : 18) + floor(rnd() * (low ? 14 : 24)); let w = 0; while (w < mw && x + w < cw - 3 && free(y * cw + x + w)) w++; let h = 0; while (h < mh && y + h < ch - 3 && t.all(x, y + h, x + w - 1, y + h, free)) h++;
      /* すき間が細く残るなら取り込む */ let e = 0; while (e < 4 && x + w + e < cw - 3 && t.all(x + w + e, y, x + w + e, y + h - 1, free)) e++; if (e < 4) w += e;
      const al = e < 4 ? 0 : 2, be = 4; t.each(x, y, x + w - 1 + al, y + h - 1, i => { used[i] = 1; });
      if (kind === 'deck') { if (w < 4 || h < 8) continue; if (rnd() < 0.3) continue; t.each(x, y, x + w - 1, y + h - 1, i => { if (k[i] === 4) k[i] = 0; }); }
      else { t.each(x + w, y, x + w + al - 1, y + h - 1, i => { if (k[i] === 0) k[i] = 3; }); }
      const bx = x + (kind === 'deck' ? 1 : 0), bw = w - (kind === 'deck' ? 2 : 0), top = y + (kind === 'deck' ? 2 : 0), bot = y + h - 1 - be, H = bot - top + 1, u = rnd();
      if (bw < 4 || H < 7) { if (kind !== 'deck') t.each(x, y, x + w - 1, y + h - 1, i => { if (k[i] === 0) k[i] = 3; }); continue; }
      if (kind !== 'deck' && u < 0.07) { /* 広場 */ t.each(x, y, x + w - 1, y + h - 1, i => { k[i] = 3; }); r.plaza = r.plaza || []; r.plaza.push([x + w / 2, y + h / 2, w, h]); continue; }
      if (kind !== 'deck' && u < 0.15) { /* 緑地 */ t.each(x, y, x + w - 1, y + h - 1, (i, X, Y) => { k[i] = X > x && X < x + w - 1 && Y > y && Y < y + h - 2 ? 1 : 3; }); continue; }
      if (kind !== 'deck' && u < 0.22 && w > 7 && H > 11) { /* 一段高い台。南に階段 */ t.each(x + 1, y + 1, x + w - 2, y + h - 5, (i, X, Y) => { k[i] = 3; lv[i] = 1; }); const c = x + floor(w / 2) - 1; t.each(c, y + h - 5, c + 2, y + h - 2, i => { k[i] = 2; r.rd[i] = 0; }); t.each(x, y, x + w - 1, y + h - 1, i => { if (k[i] === 0) k[i] = 3; }); r.podium = 1; continue; }
      if (kind !== 'deck' && u < 0.26 && g.w && w > 6) { /* 池 */ t.each(x, y, x + w - 1, y + h - 1, (i, X, Y) => { k[i] = X > x && X < x + w - 2 && Y > y + 1 && Y < y + h - 4 ? 4 : 3; }); continue; }
      /* 建物を横に並べる */ let cx = bx, first = 1; while (cx < bx + bw) { let q = min(bx + bw - cx, 4 + floor(rnd() * 5)); if (bx + bw - cx - q < 4) q = bx + bw - cx; if (q < 3) break; const B = pickB(g, rnd), gg = { t: B.t }; let yy = bot, left = H; const hw = build(r, t, gg, rnd, cx, yy, q, max(6, left - floor(rnd() * 3)), g.F, r.doors.length < 7 && q >= 4 && rnd() < 0.5); left -= hw + 5; if (left > 9) { yy -= hw + 5; build(r, t, { t: pickB(g, rnd).t }, rnd, cx, yy, q, left, g.F, false); } cx += q + (rnd() < 0.2 ? 2 : 0); first = 0; }
      t.each(x, y, x + w - 1, y + h - 1, i => { if (k[i] === 0) k[i] = 3; });
    }
    for (let i = 0; i < k.length; i++) if (k[i] === 0) k[i] = 3;
  }
  /* 水路。車道に当たる所は橋にする */
  function canal(r, g, t, rnd) { const { cw, ch, k, rd } = r; let best = -1, bs = -1; for (let n = 0; n < 24; n++) { const y = 24 + floor(rnd() * (ch - 56)); let s = 0; for (let j = 0; j < 8; j++) for (let x = 0; x < cw; x++) { const i = (y + j) * cw + x; if (rd[i] & 2) s -= 1; } if (s === 0 && rnd() > bs) { bs = rnd(); best = y; } } if (best < 0) return; for (let j = 0; j < 8; j++) for (let x = 2; x < cw - 2; x++) { const i = (best + j) * cw + x; if (rd[i] & 1 || k[i] === 3) k[i] = rd[i] & 1 || k[i] === 3 ? 10 : 4; else k[i] = 4; } t.each(2, best - 2, cw - 3, best - 1, i => { if (k[i] === 0) k[i] = 3; }); t.each(2, best + 8, cw - 3, best + 9, i => { if (k[i] === 0) k[i] = 3; }); }

  /* ---- 野山 ---- 段差と水を起伏から決め、家の集まる所と門を、曲がった道でつなぐ */
  function wild(r, g, t, rnd) {
    const { cw, ch, k, lv, rd } = r, s = g.seed * 100, X0 = r.x0, Y0 = r.y0, P = [];
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) if (rnd() < 0.86) P.push([16 + i * 32 + floor((rnd() - 0.5) * 14), 32 + j * 62 + floor((rnd() - 0.5) * 26)]); for (const q of r.gates) P.push(q.d === 'N' ? [q.c, 6, 1] : q.d === 'S' ? [q.c, ch - 7, 1] : q.d === 'W' ? [5, q.c, 1] : [cw - 6, q.c, 1]);
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const i = y * cw + x, wx = (x + X0) * 16, wy = (y + Y0) * 16; let md = 1e9; for (const p of P) md = min(md, Math.hypot(x - p[0], (y - p[1]) * 1)); const h = fb(wx / g.hill[0], wy / g.hill[0], s + 1) - max(0, 1 - md / 15) * 0.6, eg = min(x, cw - 1 - x, y, ch - 1 - y); lv[i] = eg < 5 ? 0 : h > g.hill[2] ? 2 : h > g.hill[1] ? 1 : 0; if (g.pond && !lv[i] && eg > 5 && fb(wx / 560, wy / 560, s + 11) < g.pond + 0.06 - max(0, 1 - md / 13) * 0.5) k[i] = 4; else k[i] = fb(wx / 300, wy / 300, s + 21) > 0.57 ? 1 : 0; }
    /* 角をならす。細い出っ張りは崖として読みにくい */
    for (let n = 0; n < 3; n++) { const o = lv.slice(), w = k.slice(); for (let y = 2; y < ch - 2; y++) for (let x = 2; x < cw - 2; x++) { const i = y * cw + x; let a = 0, b = 0; for (let v = -2; v <= 2; v++) for (let u = -1; u <= 1; u++) { a += o[i + v * cw + u]; b += w[i + v * cw + u] === 4 ? 1 : 0; } lv[i] = Math.round(a / 15); if (b > 8 && !lv[i]) k[i] = 4; else if (k[i] === 4) k[i] = 0; } }
    /* 道。いちばん近い相手から順につなぎ、少しだけ輪を足す */
    const road = (a, b) => { const L = Math.hypot(a[0] - b[0], (a[1] - b[1]) * 0.7), n = Math.ceil(L * 1.6), bow = (rnd() - 0.5) * L * 0.4, nx = -(b[1] - a[1]) / (L || 1), ny = (b[0] - a[0]) / (L || 1); for (let q = 0; q <= n; q++) { const u = q / n, o = S(u * Math.PI) * bow + S(u * 9 + bow) * 1.6 * S(u * Math.PI), x = a[0] + (b[0] - a[0]) * u + nx * o * 0.8, y = a[1] + (b[1] - a[1]) * u + ny * o * 0.8; t.each(floor(x - 2), floor(y - 4), floor(x + 2), floor(y + 4), (i, X, Y) => { if (X < 2 && !r.gates.some(g_ => g_.d === 'W') || Math.hypot((X - x) / 2.3, (Y - y) / 3.9) > 1.05) return; k[i] = k[i] === 4 || k[i] === 10 ? 10 : 2; rd[i] = 4; }); } };
    const settle = () => { const o = k.slice(); for (let y = 3; y < ch - 3; y++) for (let x = 2; x < cw - 2; x++) { const i = y * cw + x; if (o[i] !== 10) continue; let n = 0; for (let v = -3; v <= 3; v++) for (let u = -2; u <= 2; u++) { const e = o[i + v * cw + u]; if (e !== 4 && e !== 10) n++; } if (n > 6) k[i] = 2; } };
    const inn = [0], out = P.map((_, i) => i).slice(1); while (out.length) { let b = null, d0 = 1e9; for (const i of inn) for (const j of out) { const d = Math.hypot(P[i][0] - P[j][0], (P[i][1] - P[j][1]) * 0.8) + (P[i][2] ? 30 : 0); if (d < d0) { d0 = d; b = [i, j]; } } road(P[b[0]], P[b[1]]); inn.push(b[1]); out.splice(out.indexOf(b[1]), 1); } for (let n = 0; n < 3; n++) { const a = P[floor(rnd() * P.length)], b = P[floor(rnd() * P.length)]; if (a !== b && Math.hypot(a[0] - b[0], a[1] - b[1]) < 90) road(a, b); }
    settle();
    for (const q of r.gates) { if (q.d === 'N') t.fill(q.c - 2, 0, q.c + 2, 8, 2); if (q.d === 'S') t.fill(q.c - 2, ch - 9, q.c + 2, ch - 1, 2); if (q.d === 'W') t.fill(0, q.c - 2, 7, q.c + 4, 2); if (q.d === 'E') t.fill(cw - 8, q.c - 2, cw - 1, q.c + 4, 2); }
    /* 家。道の北側に、道へ正面を向けて建てる。段差をまたがない */
    for (const p of P) { if (p[2]) continue; let n = 0; for (let e = 0; e < 40 && n < 3; e++) { const w = 4 + floor(rnd() * 3), h = 8 + floor(rnd() * 5), x = floor(p[0] - 11 + rnd() * 18), y = floor(p[1] - 9 + rnd() * 20); if (!t.all(x - 1, y - h - 1, x + w, y + 3, i => (k[i] === 0 || k[i] === 1) && lv[i] === lv[y * cw + max(0, x)])) continue; let near = 0; t.each(x, y + 1, x + w - 1, y + 9, i => { if (k[i] === 2) near++; }); if (near < 2) continue; build(r, t, { t: pickW(g.BL, rnd()) }, rnd, x, y, w, h, g.F, rnd() < 0.6 && r.doors.length < 7); t.each(x, y + 1, x + w - 1, y + 3, i => { if (k[i] !== 2) { k[i] = 2; rd[i] = 4; } }); n++; } }
  }

  /* ---- 仕上げ ---- 崖の面と縁を升に起こし、どこからでも歩いて行けるようにつなぐ */
  function finish(r, g, seedCells) {
    const { cw, ch, k, lv, ok } = r, fr = r.fr, L = (x, y) => x < 0 || x >= cw ? lv[max(0, min(ch - 1, y)) * cw + max(0, min(cw - 1, x))] : lv[max(0, min(ch - 1, y)) * cw + x];
    const src = k.slice(); for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const i = y * cw + x; if (src[i] === 8) continue; const l = lv[i]; let face = 0; for (let d = 1; d <= fr * 2 && !face; d++) if (y - d >= 0 && lv[i - d * cw] - l >= Math.ceil(d / fr)) face = 1; const pass = src[i] === 2 || src[i] === 7 || src[i] === 10; if (face) k[i] = pass ? 7 : 5; else if (L(x - 1, y) < l || L(x + 1, y) < l || L(x, y - 1) < l) k[i] = pass ? 7 : 6; }
    if (r.ring) for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) if (r.ring(x, y)) k[y * cw + x] = 9;
    const go = () => { ok.fill(0); const st = []; for (const c of seedCells) { const i = c[1] * cw + c[0]; if (WALK[k[i]] && !ok[i]) { ok[i] = 1; st.push(i); } } while (st.length) { const i = st.pop(), x = i % cw, y = (i / cw) | 0; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + u, Y = y + v; if (X < 0 || Y < 0 || X >= cw || Y >= ch) continue; const j = Y * cw + X; if (!ok[j] && WALK[k[j]]) { ok[j] = 1; st.push(j); } } } };
    go();
    /* 離れ小島をつなぐ。広ければ階段や橋を通し、狭ければ埋める */
    const seen = new Uint8Array(cw * ch); for (let s = 0; s < k.length; s++) { if (seen[s] || ok[s] || !WALK[k[s]]) continue; const comp = [s]; seen[s] = 1; for (let q = 0; q < comp.length; q++) { const i = comp[q], x = i % cw; for (const d of [1, -1, cw, -cw]) { const j = i + d; if (j < 0 || j >= k.length || (d === 1 && x === cw - 1) || (d === -1 && x === 0)) continue; if (!seen[j] && WALK[k[j]]) { seen[j] = 1; comp.push(j); } } }
      if (comp.length < 70) { for (const i of comp) k[i] = 12; continue; }
      const from = new Int32Array(k.length).fill(-1), qu = comp.slice(); for (const i of comp) from[i] = i; let hit = -1; for (let q = 0; q < qu.length && hit < 0; q++) { const i = qu[q], x = i % cw; for (const d of [cw, -cw, 1, -1]) { const j = i + d; if (j < 0 || j >= k.length || (d === 1 && x === cw - 1) || (d === -1 && x === 0) || from[j] >= 0 || k[j] === 8 || k[j] === 9) continue; from[j] = i; if (ok[j]) { hit = j; break; } qu.push(j); } } if (hit < 0) { for (const i of comp) k[i] = 12; continue; }
      for (let i = hit, n = 0; from[i] !== i && n < 400; i = from[i], n++) { const x = i % cw, y = (i / cw) | 0; for (let v = -2; v <= 2; v++) for (let u = -1; u <= 1; u++) { const X = x + u, Y = y + v; if (X < 1 || Y < 1 || X >= cw - 1 || Y >= ch - 1) continue; const j = Y * cw + X; if (k[j] === 5 || k[j] === 6) k[j] = 7; else if (k[j] === 4) k[j] = 10; else if (k[j] === 12 || k[j] === 11) k[j] = 3; } } go(); }
  }
  /* 置き物。まわりが広く空いている升にだけ置くので、道をふさがない */
  const RAD = p => (SL.props && SL.props[p] ? SL.props[p].r : 6) || 0;
  function scatter(r, g, t, rnd) {
    const { cw, ch, k, lv } = r, s = g.seed * 100, near = [], put = (p, cx, cy, fl) => { const P = SL.props[p]; if (!P) return; near.push([cx, cy, P.w]); r.props.push([p, (r.x0 + cx) * TW + 8, (r.y0 + cy) * TH + 5, fl ? 1 : 0]); if (P.r) { const w = max(0, Math.round((P.r - 6) / TW)); for (let u = -w; u <= w; u++) if (cx + u >= 0 && cx + u < cw) { const i = cy * cw + cx + u; if (WALK[k[i]]) k[i] = 11; if (P.r > 9 && cy > 0 && WALK[k[i - cw]]) k[i - cw] = 11; } } };
    const far = (x, y, d) => !near.some(n => abs(n[0] - x) * 16 < (n[2] + d) * 0.4 && abs(n[1] - y) < 5), door = (x, y) => r.doors.some(q => abs(q.cx - x) < 3 && y - q.cy < 5 && y >= q.cy - 1);
    if (g.rimL.length && r.ring) for (let y = 1; y < ch; y += 5) for (let x = 0; x < cw; x += 2) if (r.ring(x, y) && rnd() < 0.62) put(pickW(g.rimL, rnd()), x, y, rnd() < 0.5);
    const wildL = g.L === 'wild'; for (let y = 5; y < ch - 3; y += 2) for (let x = 3; x < cw - 3; x++) {
      const i = y * cw + x, c = k[i]; if (!WALK[c] || c === 2 || c === 7 || c === 10) continue; const d = vn((x + r.x0) / 9, (y + r.y0) / 18, s + 83), side = !wildL && (k[i + 1] === 2 || k[i - 1] === 2 || k[i + cw] === 2 || k[i - cw] === 2 || k[min(k.length - 1, i + cw * 3)] === 2); const p0 = wildL ? 0.05 + d * d * 0.42 * g.den * 2 : c === 1 ? 0.13 : side ? 0.1 : 0.05; if (rnd() > p0) continue; const p = pickW(g.prL, rnd()), P = p && SL.props[p]; if (!P) continue; const m = max(1, Math.ceil(P.r / 16)); if (!t.all(x - m - 1, y - 3, x + m + 1, y + 2, j => WALK[k[j]] && lv[j] === lv[i]) || !far(x, y, P.w) || door(x, y)) continue;
      /* 背の高い物のすぐ北は人が隠れるので、北が道の時は置かない */ if (P.h > 60 && P.r && t.each && [2, 3, 4, 5, 6].some(n => k[i - n * cw] === 2)) continue; put(p, x, y, rnd() < 0.5 && !P.line && !/sign|vend|kiosk|arcade|holo|capsule|teleph|roadSign|stall/i.test(p));
    }
  }
  /* 戦える広さのある場所と、次の目的地 */
  function spots(r, t, rnd) { const { cw, ch, ok } = r; for (let n = 0; n < 900 && r.spots.length < 18; n++) { const x = 6 + floor(rnd() * (cw - 12)), y = 8 + floor(rnd() * (ch - 14)); if (!ok[y * cw + x]) continue; let a = 0; t.each(x - 4, y - 5, x + 4, y + 5, i => { a += ok[i]; }); if (a < 84 || r.spots.some(q => Math.hypot(q.cx - x, (q.cy - y) * 0.6) < 13)) continue; r.spots.push({ cx: x, cy: y, x: (r.x0 + x) * TW + 8, y: (r.y0 + y) * TH + 4 }); } }

  const BOX = {};
  function region(id) {
    if (BOX[id]) return BOX[id]; const g = REG[id], [i, j] = AT[id], r = BOX[id] = newRec(id, id, CW, CH, i * CW, j * CH), t = tools(r), rnd = rng(g.seed * 7919), { k, lv } = r;
    const add = (d, c, to) => { if (c >= 0) r.gates.push({ d, c, to: GRID[to], x: (r.x0 + (d === 'W' ? 0 : d === 'E' ? CW - 1 : c)) * TW + 8, y: (r.y0 + (d === 'N' ? 0 : d === 'S' ? CH - 1 : c)) * TH + 4 }); };
    if (j > 0) add('N', gateH(i, j - 1), (j - 1) * NX + i); if (j < NY - 1) add('S', gateH(i, j), (j + 1) * NX + i); if (i > 0) add('W', gateV(i - 1, j), j * NX + i - 1); if (i < NX - 1) add('E', gateV(i, j), j * NX + i + 1);
    const open = (x, y) => r.gates.some(q => q.d === 'N' && y < 4 && abs(x + 0.5 - q.c) < 3.4 || q.d === 'S' && y >= CH - 4 && abs(x + 0.5 - q.c) < 3.4 || q.d === 'W' && x < 4 && y >= q.c - 6 && y <= q.c + 6 || q.d === 'E' && x >= CW - 4 && y >= q.c - 6 && y <= q.c + 6);
    r.ring = (x, y) => (x < 2 || x > CW - 3 || y < 3 || y > CH - 4) && !open(x, y);
    if (g.L === 'wild') wild(r, g, t, rnd); else { if (g.L === 'deck') k.fill(4); streets(r, g, t, rnd, g.L === 'deck'); if (g.canal && g.L !== 'deck') canal(r, g, t, rnd); lots(r, g, t, rnd, g.L); }
    for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) if (r.ring(x, y)) { lv[y * CW + x] = g.L === 'wild' ? 1 : 1; k[y * CW + x] = 0; } else if (open(x, y) && (x < 2 || y < 3 || x > CW - 3 || y > CH - 4)) { lv[y * CW + x] = 0; if (k[y * CW + x] !== 2) k[y * CW + x] = 3; }
    r.builds = r.builds.filter(b => { const x0 = b.x / TW - r.x0, y1 = b.y / TH - r.y0 - 1, w = b.w / TW, h = (b.f + b.d) / TH; if (x0 >= 2 && x0 + w <= CW - 2 && y1 - h + 1 >= 3 && y1 <= CH - 4) return true; t.each(x0, y1 - h + 1, x0 + w - 1, y1, i => { if (k[i] === 8) k[i] = 3; }); return false; }); r.doors = r.doors.filter(q => r.builds.some(b => abs(b.x + b.door - q.x) < 1 && abs(b.y - q.y) < 9));
    const seed = r.gates.map(q => q.d === 'N' ? [q.c, 1] : q.d === 'S' ? [q.c, CH - 2] : q.d === 'W' ? [1, q.c] : [CW - 2, q.c]);
    finish(r, g, [seed[0]]); scatter(r, g, t, rnd); finish2(r, seed[0]); spots(r, t, rnd); return r;
  }
  /* 置き物のあとで、歩ける升だけを数え直す */
  function finish2(r, s) { const { cw, ch, k, ok } = r, st = [s[1] * cw + s[0]]; ok.fill(0); ok[st[0]] = 1; while (st.length) { const i = st.pop(), x = i % cw; for (const d of [1, -1, cw, -cw]) { const j = i + d; if (j < 0 || j >= k.length || (d === 1 && x === cw - 1) || (d === -1 && x === 0) || ok[j] || !WALK[k[j]]) continue; ok[j] = 1; st.push(j); } } r.doors = r.doors.filter(q => ok[q.cy * cw + q.cx]); }

  /* ---- 建物の中と塔の階 ---- 部屋を下から上へつなぐ。壁は崖と同じ扱いで、部屋の北側だけに面が見える */
  function room(id) {
    if (BOX[id]) return BOX[id]; const p = id.split(':'), tw = p[0] === 'tw', land = tw ? SL.themeOf(floor((+p[1] - 1) / 10)) : p[1], g = REG[land], n = +p[tw ? 1 : 2], gate = tw && n % 10 === 0, r = newRec(id, land, 48, 104, 0, 0), t = tools(r), rnd = rng((tw ? 77 : 33) * 1000 + n * 131 + g.seed); r.fr = 5; r.inside = 1; r.lv.fill(1); BOX[id] = r; const ks = Object.keys(BOX).filter(k => k.includes(':')); if (ks.length > 8) delete BOX[ks[0]];
    const N = gate ? 2 : 3, R = []; let y = 99, x = 24; const cut = (x0, y0, x1, y1, v) => t.each(max(2, x0), max(7, y0), min(45, x1), min(101, y1), i => { r.lv[i] = 0; r.k[i] = v === undefined ? 0 : v; });
    for (let a = 0; a < N; a++) { const big = gate && a === 1, w = big ? 30 : 14 + floor(rnd() * 10), h = big ? 40 : 19 + floor(rnd() * 6), cx = max(w / 2 + 3, min(44 - w / 2, x + (a ? (rnd() - 0.5) * 22 : 0))) | 0, y1 = y, y0 = y - h; if (a) { const q = R[a - 1]; cut(q.cx - 2, y - 1, q.cx + 2, q.y0 + 6, 2); cut(min(q.cx, cx) - 2, y - 1, max(q.cx, cx) + 2, y + 5, 2); } cut(cx - (w >> 1), y0, cx + (w >> 1), y1); /* 敷物 */ t.each(cx - (w >> 1) + 3, y0 + 9, cx + (w >> 1) - 3, y1 - 3, i => { r.k[i] = 1; }); R.push({ cx, x0: cx - (w >> 1), x1: cx + (w >> 1), y0, y1 }); y = y0 - 9; x = cx; }
    r.rooms = R; const a = R[0], z = R[N - 1]; r.start = [a.cx * TW + 8, (a.y1 - 3) * TH]; r.exit = [z.cx * TW + 8, (z.y0 + 6) * TH + 5]; r.camps = R.slice(gate ? 0 : 1).map((q, i) => [q.cx * TW + 8, ((q.y0 + 5 + q.y1) >> 1) * TH - (i === 0 && gate ? 16 : 0)]); r.gate = gate;
    finish(r, g, [[a.cx, a.y1 - 3]]); const L = g.inL; for (const q of R) for (let e = 0; e < 26; e++) { const p2 = pickW(L, rnd()), P = SL.props[p2]; if (!P) continue; const side = rnd() < 0.7, X = side ? (rnd() < 0.5 ? q.x0 + 1 + floor(rnd() * 2) : q.x1 - 1 - floor(rnd() * 2)) : q.x0 + 2 + floor(rnd() * (q.x1 - q.x0 - 3)), Y = side ? q.y0 + 7 + floor(rnd() * (q.y1 - q.y0 - 9)) : q.y0 + 6; if (abs(X - q.cx) < 4 || r.props.some(o => abs(o[1] / TW - X) < (P.w + SL.props[o[0]].w) / 36 && abs(o[2] / TH - Y) < 4) || !WALK[r.k[Y * 48 + X]]) continue; r.props.push([p2, X * TW + 8, Y * TH + 5, 0]); const m = max(0, Math.round((P.r - 6) / TW)); for (let u = -m; u <= m; u++) if (WALK[r.k[Y * 48 + X + u]]) r.k[Y * 48 + X + u] = 11; }
    finish2(r, [a.cx, a.y1 - 3]); spots(r, t, rnd); return r;
  }
  /* 塔の入り口。外の景色が見えるのはここだけ */
  function front(id) { if (BOX[id]) return BOX[id]; const land = id.split(':')[1], g = REG[land], r = BOX[id] = newRec(id, land, 48, 72, 0, 0), t = tools(r), rnd = rng(g.seed + 5); r.k.fill(0); for (let y = 0; y < 72; y++) for (let x = 0; x < 48; x++) { const i = y * 48 + x; if (vn(x / 6, y / 12, g.seed) > 0.62) r.k[i] = 1; if (x < 3 || x > 44 || y > 67) r.lv[i] = 1; } t.fill(21, 40, 26, 71, 2); t.each(21, 40, 26, 71, i => { r.lv[i] = 0; r.rd[i] = 4; }); t.fill(12, 40, 35, 47, 3); r.ring = (x, y) => (x < 3 || x > 44 || y > 67 || y < 3) && !(x >= 21 && x <= 26 && y > 40); build(r, t, { t: 'tower' }, () => 0.5, 14, 39, 20, 36, [1, 1], true); r.start = [24 * TW, 64 * TH]; r.exit = [24 * TW + 8, 40 * TH + 5]; r.camps = []; finish(r, g, [[24, 60]]); const L = g.prL; for (let e = 0; e < 60; e++) { const p = pickW(L, rnd()), P = SL.props[p], X = 5 + floor(rnd() * 38), Y = 14 + floor(rnd() * 50); if (!P || abs(X - 24) < 6 || !t.all(max(0, X - 2), Y - 3, min(47, X + 2), Y + 2, j => WALK[r.k[j]] && r.k[j] !== 2)) continue; r.props.push([p, X * TW + 8, Y * TH + 5, 0]); r.k[Y * 48 + X] = 11; } finish2(r, [24, 60]); return r; }

  /* ---- 外から見る形 ---- */
  const MAPS = {};
  function map(id) {
    if (id !== 'w') { const r = id[0] === 't' && id[1] === 'g' ? front(id) : room(id); return r.map || (r.map = { id, W: r.cw, H: r.ch, rec: (x, y) => x >= 0 && y >= 0 && x < r.cw && y < r.ch ? r : null, one: r }); }
    return MAPS.w || (MAPS.w = { id: 'w', W: CW * NX, H: CH * NY, rec: (x, y) => { if (x < 0 || y < 0 || x >= CW * NX || y >= CH * NY) return null; return region(GRID[floor(y / CH) * NX + floor(x / CW)]); } });
  }
  const kindAt = (m, cx, cy) => { const r = m.rec(cx, cy); return r ? r.k[(cy - r.y0) * r.cw + cx - r.x0] : 4; };
  const okAt = (m, cx, cy) => { const r = m.rec(cx, cy); return r ? r.ok[(cy - r.y0) * r.cw + cx - r.x0] : 0; };
  /* 塔の飾りつけ。十階ごとに、ちがう地域の部屋になる */
  SL.themeOf = q => ORDER[((q * 5 + 6 + floor(q / 36)) % 36 + 36) % 36];
  /* 塔の螺旋階段の、段の上面と縁の素材 */
  const DECK = SL.DECK = { sougen: 'plank slab', yamazato: 'tileB plank', dennou: 'ironM neonC', kashi: 'biscu cream', jouki: 'copM brassM', yuki: 'clothW plank', sabaku: 'sandst sandst', bochi: 'slab basalt', kaitei: 'verd shellM', getsumen: 'carW ironM', kousoku: 'conc carY', chikurin: 'bamboo plank', ekimae: 'marble carB', okujou: 'plank ibrick', yokocho: 'plank vermi', drone: 'ironM carY', kanban: 'marble clothR', suisou: 'marble mintS', jihanki: 'tileB neonC', densan: 'basalt neonG', kanjou: 'marble carB', yuuen: 'clothR gold', danchi: 'conc clothY', onshitsu: 'plank clothG', kuukou: 'conc carB', taiyou: 'sandst ironM', kaitai: 'ironM copM', denwa: 'plank tileR', kanchou: 'marble carW', shiokumi: 'ironM verd', ichiba: 'plank clothR', kidou: 'carW winB', kouku: 'ironM carY', mokei: 'plank clothY', kenpin: 'conc carY', hakushi: 'clothW clothB' }; for (const k in DECK) DECK[k] = DECK[k].split(' ');
  SL.world = { TW, TH, CW, CH, NX, NY, ORDER, AT, GRID, REG, WALK, region, map, kindAt, okAt, h2, vn, fb, pickW, gateV, gateH, neighbours: id => region(id).gates.map(q => q.to) };
})(typeof window !== 'undefined' ? window : self);
