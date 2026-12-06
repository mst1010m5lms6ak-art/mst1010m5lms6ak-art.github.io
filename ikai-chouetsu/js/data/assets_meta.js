/* 異界超越 — Exact atlas dimensions, pre-measured opaque bounding boxes (file:// safe!), & preloader (v3.1) */
(function (root) {
  'use strict';
  var IKAI = root.IKAI || (root.IKAI = {});

  var FILES = {
    heroes_bike:     './assets/sprites/heroes_bike_atlas.png',
    heroes:          './assets/sprites/heroes_atlas.png',
    enemies:         './assets/sprites/enemies_atlas.png',
    enemies_big:     './assets/sprites/enemies_big_atlas.png',
    boss_normal:     './assets/sprites/bosses_normal_atlas.png',
    boss_event:      './assets/sprites/bosses_event_atlas.png',
    boss_tower:      './assets/sprites/bosses_tower_atlas.png',
    boss_raid:       './assets/sprites/bosses_raid_atlas.png',
    boss_assault:    './assets/sprites/bosses_assault_atlas.png',
    ui_panels:       './assets/ui/ui_panels.png',
    ui_buttons:      './assets/ui/ui_buttons.png',
    ui_nav:          './assets/ui/ui_nav_controls.png',
    ui_gauges:       './assets/ui/ui_gauges.png',
    ui_slots:        './assets/ui/ui_slots_badges.png',
    ui_icons:        './assets/ui/ui_icons.png',
    status_icons:    './assets/ui/status_icons.png',
    event_tokens:    './assets/ui/event_tokens.png',
    equip_icons:     './assets/ui/equip_icons.png',
    vfx_combat:      './assets/vfx/vfx_combat.png'
  };

  // Exact row index inside heroes_atlas.png (48x56 x 10F: f0..3 idle, f4..7 walk, f8..9 atk)
  var HERO_ROW = {
    baldo: 0, minato: 1, koharu: 2, kaede: 3, shizuku: 4, hayate: 5,
    tamamo: 6, tetsujin: 7, subaru: 8, sakura: 9, nagisa: 10, rou: 11,
    noel: 12, akari: 13, gouki: 14, yuno: 15, shion: 16, garou: 17,
    arte: 18, ryuuga: 19, volt: 20, tsubaki: 21, doran: 22, mizuchi: 23,
    yakumo: 24, kaname: 25, ibara: 26, souga: 27
  };

  // Exact row index inside heroes_bike_atlas.png (72x56 x 10F — 6 bespoke distinct elemental bikes!)
  var BIKE_ROW = { renji: 0, kaito: 1, sorato: 2, lumina: 3, chloe: 4, gears: 5 };

  // Exact row index inside enemies_atlas.png (48x48 x 6F — 24 existing + 5 new elemental slimes = 29)
  var ENEMY_ROW = {
    e_goblin_fire: 0, e_wolf_red: 1, e_drake_ember: 2, e_lantern_imp: 3,
    e_slime_aqua: 4, e_shell_pirate: 5, e_ice_sprite: 6, e_snow_knight: 7,
    e_gale_hawk: 8, e_fox_bamboo: 9, e_wind_doll: 10, e_petal_spirit: 11,
    e_holy_golem: 12, e_prism_drone: 13, e_bell_cherub: 14, e_sun_wyvern: 15,
    e_shadow_mage: 16, e_bone_guard: 17, e_phantom_doll: 18, e_dusk_drake: 19,
    e_bandit_axe: 20, e_steam_guard: 21, e_school_punk: 22, e_dojo_monk: 23,
    e_slime_fire: 24, e_slime_wind: 25, e_slime_light: 26, e_slime_dark: 27, e_slime_neutral: 28
  };

  // Exact row index inside enemies_big_atlas.png (64x64 x 6F — 6 slightly-bigger elemental slimes!)
  var BIG_ENEMY_ROW = {
    e_bigslime_fire: 0, e_bigslime_water: 1, e_bigslime_wind: 2,
    e_bigslime_light: 3, e_bigslime_dark: 4, e_bigslime_neutral: 5
  };

  // Exact SQUARE atlas + row + frame dims for all 27 bosses (4F each: 96x96 & 112x112!)
  var BOSS_ATLAS = {
    b_basalt:         { img: 'boss_normal',  row: 0, w: 96,  h: 96 },
    b_akagi:          { img: 'boss_normal',  row: 1, w: 96,  h: 96 },
    b_haganemaru:     { img: 'boss_normal',  row: 2, w: 96,  h: 96 },
    b_fubuki:         { img: 'boss_normal',  row: 3, w: 96,  h: 96 },
    b_rasuha:         { img: 'boss_normal',  row: 4, w: 96,  h: 96 },
    b_tellus:         { img: 'boss_normal',  row: 5, w: 96,  h: 96 },
    b_konoha:         { img: 'boss_event',   row: 0, w: 96,  h: 96 },
    b_oowada:         { img: 'boss_event',   row: 1, w: 96,  h: 96 },
    b_tomoshi:        { img: 'boss_event',   row: 2, w: 96,  h: 96 },
    b_shirokane:      { img: 'boss_event',   row: 3, w: 96,  h: 96 },
    b_daigo:          { img: 'boss_event',   row: 4, w: 96,  h: 96 },
    b_tenryu:         { img: 'boss_event',   row: 5, w: 96,  h: 96 },
    b_bunbuku:        { img: 'boss_event',   row: 6, w: 96,  h: 96 },
    b_masca:          { img: 'boss_event',   row: 7, w: 96,  h: 96 },
    b_tower_seiran:   { img: 'boss_tower',   row: 0, w: 112, h: 112 },
    b_tower_kanaya:   { img: 'boss_tower',   row: 1, w: 112, h: 112 },
    b_tower_yomi:     { img: 'boss_tower',   row: 2, w: 112, h: 112 },
    b_raid_enma:      { img: 'boss_raid',    row: 0, w: 112, h: 112 },
    b_raid_wadatsumi: { img: 'boss_raid',    row: 1, w: 112, h: 112 },
    b_raid_ookaze:    { img: 'boss_raid',    row: 2, w: 112, h: 112 },
    b_raid_asahi:     { img: 'boss_raid',    row: 3, w: 112, h: 112 },
    b_raid_yamigami:  { img: 'boss_raid',    row: 4, w: 112, h: 112 },
    b_raid_obelisk:   { img: 'boss_raid',    row: 5, w: 112, h: 112 },
    b_raid_grangel:   { img: 'boss_raid',    row: 6, w: 112, h: 112 },
    b_as_crysta:      { img: 'boss_assault', row: 0, w: 112, h: 112 },
    b_as_gantetsu:    { img: 'boss_assault', row: 1, w: 112, h: 112 },
    b_as_narashi:     { img: 'boss_assault', row: 2, w: 112, h: 112 }
  };

  // Pre-measured exact opaque pixel bounding boxes [x, y, w, h] for all 157 entries (file:// safe, 0 getImageData).
  var SPRITE_BOUNDS = {
    baldo:[7,4,30,49], baldo_9:[5,4,40,49], minato:[7,7,28,46], minato_9:[5,7,40,46],
    koharu:[7,3,28,50], koharu_9:[5,3,40,50], kaede:[5,3,34,50], kaede_9:[5,3,43,50],
    shizuku:[6,7,29,46], shizuku_9:[5,7,43,46], hayate:[5,4,30,49], hayate_9:[5,4,43,49],
    tamamo:[5,3,30,50], tamamo_9:[5,3,40,50], tetsujin:[7,4,30,49], tetsujin_9:[5,4,40,49],
    subaru:[7,4,28,49], subaru_9:[5,4,40,49], sakura:[4,7,31,46], sakura_9:[5,7,43,46],
    nagisa:[5,3,33,50], nagisa_9:[5,3,43,50], rou:[7,3,29,50], rou_9:[5,3,43,50],
    noel:[7,3,28,50], noel_9:[5,3,40,50], akari:[6,7,33,46], akari_9:[5,7,43,46],
    gouki:[5,4,30,49], gouki_9:[5,4,43,49], yuno:[7,4,28,49], yuno_9:[5,4,38,49],
    shion:[4,3,35,50], shion_9:[5,3,43,50], garou:[5,4,30,49], garou_9:[5,4,43,49],
    arte:[7,9,29,44], arte_9:[5,9,42,44], ryuuga:[5,3,32,50], ryuuga_9:[5,3,40,50],
    volt:[7,6,29,47], volt_9:[5,6,43,47], tsubaki:[7,3,28,50], tsubaki_9:[5,3,43,50],
    doran:[7,4,30,49], doran_9:[5,4,40,49], mizuchi:[5,3,31,50], mizuchi_9:[5,3,42,50],
    yakumo:[7,4,32,49], yakumo_9:[5,4,43,49], kaname:[7,9,33,44], kaname_9:[5,9,43,44],
    ibara:[5,3,30,50], ibara_9:[5,3,40,50], souga:[1,11,45,42], souga_9:[3,9,45,45],
    renji:[2,1,64,52], renji_9:[0,0,66,53], kaito:[1,0,66,53], kaito_9:[0,0,67,53],
    sorato:[2,5,65,48], sorato_9:[0,3,67,50], lumina:[2,2,67,52], lumina_9:[0,0,69,54],
    chloe:[0,2,71,53], chloe_9:[0,0,71,53], gears:[2,7,67,46], gears_9:[2,5,67,48],
    e_goblin_fire:[8,7,31,39], e_wolf_red:[4,11,40,35], e_drake_ember:[3,9,42,37], e_lantern_imp:[10,7,34,32],
    e_slime_aqua:[7,22,35,25], e_shell_pirate:[6,13,37,33], e_ice_sprite:[7,4,36,36], e_snow_knight:[6,4,33,40],
    e_gale_hawk:[4,9,41,29], e_fox_bamboo:[9,6,36,40], e_wind_doll:[10,9,29,35], e_petal_spirit:[7,9,35,30],
    e_holy_golem:[8,3,35,41], e_prism_drone:[8,6,33,32], e_bell_cherub:[7,6,35,33], e_sun_wyvern:[6,8,38,26],
    e_shadow_mage:[5,3,37,43], e_bone_guard:[7,9,32,36], e_phantom_doll:[13,4,30,42], e_dusk_drake:[3,9,42,32],
    e_bandit_axe:[4,9,35,37], e_steam_guard:[7,5,30,39], e_school_punk:[5,7,32,39], e_dojo_monk:[10,8,31,38],
    e_slime_fire:[7,22,35,25], e_slime_wind:[7,22,35,25], e_slime_light:[7,22,35,25], e_slime_dark:[7,22,35,25],
    e_slime_neutral:[7,22,35,25], e_bigslime_fire:[6,22,51,40], e_bigslime_water:[6,22,51,40], e_bigslime_wind:[6,22,51,40],
    e_bigslime_light:[6,22,51,40], e_bigslime_dark:[6,22,51,40], e_bigslime_neutral:[6,22,51,40], b_basalt:[6,8,90,86],
    b_basalt_2:[0,6,96,88], b_akagi:[4,5,85,89], b_akagi_2:[0,4,89,90], b_haganemaru:[4,1,85,95],
    b_haganemaru_2:[0,0,89,96], b_fubuki:[5,8,91,86], b_fubuki_2:[0,6,96,88], b_rasuha:[3,3,93,86],
    b_rasuha_2:[3,0,93,89], b_tellus:[6,8,90,86], b_tellus_2:[1,6,95,88], b_konoha:[1,3,95,87],
    b_konoha_2:[1,3,95,87], b_oowada:[3,8,87,86], b_oowada_2:[0,7,90,87], b_tomoshi:[0,5,89,87],
    b_tomoshi_2:[0,5,87,87], b_shirokane:[8,0,84,90], b_shirokane_2:[0,0,92,90], b_daigo:[10,11,84,83],
    b_daigo_2:[1,10,90,84], b_tenryu:[15,3,78,90], b_tenryu_2:[3,2,90,90], b_bunbuku:[7,6,88,86],
    b_bunbuku_2:[0,4,95,88], b_masca:[2,6,89,88], b_masca_2:[0,5,90,89], b_tower_seiran:[8,1,104,109],
    b_tower_seiran_2:[0,0,112,110], b_tower_kanaya:[0,0,111,110], b_tower_kanaya_2:[0,0,111,107], b_tower_yomi:[0,2,112,105],
    b_tower_yomi_2:[0,2,112,104], b_raid_enma:[8,0,104,111], b_raid_enma_2:[0,0,112,111], b_raid_wadatsumi:[8,3,103,107],
    b_raid_wadatsumi_2:[0,3,111,107], b_raid_ookaze:[0,7,112,102], b_raid_ookaze_2:[0,6,112,103], b_raid_asahi:[0,6,112,95],
    b_raid_asahi_2:[0,2,112,99], b_raid_yamigami:[1,1,111,109], b_raid_yamigami_2:[1,1,111,109], b_raid_obelisk:[0,0,104,111],
    b_raid_obelisk_2:[1,3,103,106], b_raid_grangel:[7,25,99,84], b_raid_grangel_2:[6,9,100,100], b_as_crysta:[8,7,97,93],
    b_as_crysta_2:[4,7,104,93], b_as_gantetsu:[6,8,100,93], b_as_gantetsu_2:[0,8,106,93], b_as_narashi:[4,16,107,89],
    b_as_narashi_2:[0,13,111,92]
  };

  var VFX_ROW = {
    slash: 0, impact: 1, pierce: 2, bike_flame: 3,
    fire: 4, water: 5, wind: 6, light: 7, dark: 8, neutral: 9,
    heal: 10, buff: 11, cc: 12, break: 13
  };

  var images = Object.create(null);
  var ready = false;
  var listeners = [];

  function preload() {
    var keys = Object.keys(FILES);
    var left = keys.length;
    return new Promise(function (resolve) {
      function done() {
        left -= 1;
        if (left <= 0) {
          ready = true;
          for (var i = 0; i < listeners.length; i++) {
            try { listeners[i](); } catch (e) {}
          }
          listeners = [];
          resolve(images);
        }
      }
      for (var i = 0; i < keys.length; i++) {
        (function (k) {
          var img = new Image();
          img.decoding = 'async';
          img.onload = function () { images[k] = img; done(); };
          img.onerror = function () { done(); };
          img.src = FILES[k];
        })(keys[i]);
      }
    });
  }

  function isBikeHero(id) {
    return Object.prototype.hasOwnProperty.call(BIKE_ROW, id);
  }

  function isBigEnemy(id) {
    return Object.prototype.hasOwnProperty.call(BIG_ENEMY_ROW, id);
  }

  function getSpriteRect(kind, id, frame) {
    var f = frame || 0;
    if (kind === 'hero') {
      if (isBikeHero(id)) {
        return { img: images.heroes_bike, sx: (f % 10) * 72, sy: BIKE_ROW[id] * 56, sw: 72, sh: 56, bike: true };
      }
      var hr = HERO_ROW[id];
      if (hr === undefined) hr = 0;
      return { img: images.heroes, sx: (f % 10) * 48, sy: hr * 56, sw: 48, sh: 56, bike: false };
    }
    if (kind === 'boss') {
      var ba = BOSS_ATLAS[id];
      if (!ba) return null;
      return { img: images[ba.img], sx: (f % 4) * ba.w, sy: ba.row * ba.h, sw: ba.w, sh: ba.h, bike: false };
    }
    if (isBigEnemy(id)) {
      return { img: images.enemies_big, sx: (f % 6) * 64, sy: BIG_ENEMY_ROW[id] * 64, sw: 64, sh: 64, bike: false, big: true };
    }
    var er = ENEMY_ROW[id];
    if (er === undefined) er = 0;
    return { img: images.enemies, sx: (f % 6) * 48, sy: er * 48, sw: 48, sh: 48, bike: false };
  }

  function getSpriteBounds(kind, id, frame) {
    var f = frame || 0;
    var key = f ? (id + '_' + f) : id;
    var b = SPRITE_BOUNDS[key] || SPRITE_BOUNDS[id];
    if (b) return { x: b[0], y: b[1], w: b[2], h: b[3] };
    var r = getSpriteRect(kind, id, f);
    return r ? { x: 0, y: 0, w: r.sw, h: r.sh } : { x: 0, y: 0, w: 48, h: 48 };
  }

  function onReady(fn) {
    if (ready) fn(); else listeners.push(fn);
  }

  IKAI.ASSETS = Object.freeze({
    images: images,
    VFX_ROW: VFX_ROW,
    HERO_ROW: HERO_ROW,
    BIKE_ROW: BIKE_ROW,
    ENEMY_ROW: ENEMY_ROW,
    BIG_ENEMY_ROW: BIG_ENEMY_ROW,
    BOSS_ATLAS: BOSS_ATLAS,
    isBikeHero: isBikeHero,
    isBigEnemy: isBigEnemy,
    preload: preload,
    onReady: onReady,
    isReady: function () { return ready; },
    getSpriteRect: getSpriteRect,
    getSpriteBounds: getSpriteBounds
  });
})(window);
