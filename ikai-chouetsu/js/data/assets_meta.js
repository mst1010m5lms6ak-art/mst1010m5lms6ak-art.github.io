/* 異界超越 — Exact atlas dimensions, pre-measured opaque bounding boxes (file:// safe!), & preloader (v3.0) */
(function (root) {
  'use strict';
  var IKAI = root.IKAI || (root.IKAI = {});

  var FILES = {
    heroes_bike:     './assets/sprites/heroes_bike_atlas.png',
    heroes:          './assets/sprites/heroes_atlas.png',
    enemies:         './assets/sprites/enemies_atlas.png',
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

  // Exact row index inside heroes_atlas.png (48x56 x 10F per row — 27 humanoids + quadruped souga)
  var HERO_ROW = {
    baldo: 0, minato: 1, koharu: 2, kaede: 3, shizuku: 4, hayate: 5,
    tamamo: 6, tetsujin: 7, subaru: 8, sakura: 9, nagisa: 10, rou: 11,
    noel: 12, akari: 13, gouki: 14, yuno: 15, shion: 16, garou: 17,
    arte: 18, ryuuga: 19, volt: 20, tsubaki: 21, doran: 22, mizuchi: 23,
    yakumo: 24, kaname: 25, ibara: 26, souga: 27
  };

  // Exact row index inside heroes_bike_atlas.png (72x56 x 10F per row — all 6 elements!)
  var BIKE_ROW = { renji: 0, kaito: 1, sorato: 2, lumina: 3, chloe: 4, gears: 5 };

  // Exact row index inside enemies_atlas.png (48x48 x 6F per row)
  var ENEMY_ROW = {
    e_goblin_fire: 0, e_wolf_red: 1, e_drake_ember: 2, e_lantern_imp: 3,
    e_slime_aqua: 4, e_shell_pirate: 5, e_ice_sprite: 6, e_snow_knight: 7,
    e_gale_hawk: 8, e_fox_bamboo: 9, e_wind_doll: 10, e_petal_spirit: 11,
    e_holy_golem: 12, e_prism_drone: 13, e_bell_cherub: 14, e_sun_wyvern: 15,
    e_shadow_mage: 16, e_bone_guard: 17, e_phantom_doll: 18, e_dusk_drake: 19,
    e_bandit_axe: 20, e_steam_guard: 21, e_school_punk: 22, e_dojo_monk: 23
  };

  // Exact SQUARE atlas + row + frame dims for all 26 bosses (4F each: 96x96 & 112x112!)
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
    b_as_crysta:      { img: 'boss_assault', row: 0, w: 112, h: 112 },
    b_as_gantetsu:    { img: 'boss_assault', row: 1, w: 112, h: 112 },
    b_as_narashi:     { img: 'boss_assault', row: 2, w: 112, h: 112 }
  };

  // Pre-measured exact opaque pixel bounding boxes [x, y, w, h] inside each cell (file:// safe, 0 getImageData).
  var SPRITE_BOUNDS = {
    baldo:[7,4,30,49], baldo_9:[4,2,34,51], minato:[7,7,28,46], minato_9:[4,3,32,50],
    koharu:[7,3,28,50], koharu_9:[4,1,32,52], kaede:[5,3,34,50], kaede_9:[4,1,33,52],
    shizuku:[6,7,29,46], shizuku_9:[4,5,32,48], hayate:[5,4,30,49], hayate_9:[4,2,32,51],
    tamamo:[5,3,30,50], tamamo_9:[4,1,32,52], tetsujin:[7,8,30,45], tetsujin_9:[4,6,34,47],
    subaru:[7,4,28,49], subaru_9:[4,2,32,51], sakura:[4,7,31,46], sakura_9:[4,5,32,48],
    nagisa:[5,3,33,50], nagisa_9:[4,1,32,52], rou:[7,3,29,50], rou_9:[4,1,32,52],
    noel:[7,3,28,50], noel_9:[4,1,32,52], akari:[6,7,33,46], akari_9:[4,5,33,48],
    gouki:[5,4,30,49], gouki_9:[4,2,32,51], yuno:[7,4,28,49], yuno_9:[4,2,32,51],
    shion:[4,3,35,50], shion_9:[4,1,33,52], garou:[5,4,30,49], garou_9:[4,2,32,51],
    arte:[7,9,29,44], arte_9:[4,7,32,46], ryuuga:[5,3,32,50], ryuuga_9:[4,1,34,52],
    volt:[7,6,29,47], volt_9:[4,4,32,49], tsubaki:[7,3,28,50], tsubaki_9:[4,1,32,52],
    doran:[7,4,30,49], doran_9:[4,2,34,51], mizuchi:[5,3,31,50], mizuchi_9:[4,1,32,52],
    yakumo:[7,4,32,49], yakumo_9:[4,2,33,51], kaname:[7,9,33,44], kaname_9:[4,7,34,46],
    ibara:[5,3,30,50], ibara_9:[4,1,32,52], souga:[3,11,44,43], souga_9:[4,8,44,46],
    renji:[2,2,61,50], renji_9:[0,0,70,51], kaito:[2,1,61,51], kaito_9:[0,0,70,51],
    sorato:[2,5,61,47], sorato_9:[0,3,70,48], lumina:[2,3,61,49], lumina_9:[0,1,70,50],
    chloe:[2,1,64,51], chloe_9:[0,0,72,51], gears:[2,8,62,46], gears_9:[0,6,70,46],
    e_goblin_fire:[8,7,31,39], e_wolf_red:[4,11,40,35], e_drake_ember:[3,9,42,37], e_lantern_imp:[10,7,34,32],
    e_slime_aqua:[7,22,35,24], e_shell_pirate:[6,13,37,33], e_ice_sprite:[7,4,36,36], e_snow_knight:[6,4,33,40],
    e_gale_hawk:[4,9,41,29], e_fox_bamboo:[9,6,36,40], e_wind_doll:[10,9,29,35], e_petal_spirit:[7,9,35,30],
    e_holy_golem:[8,3,35,41], e_prism_drone:[8,6,33,32], e_bell_cherub:[7,6,35,33], e_sun_wyvern:[6,8,38,26],
    e_shadow_mage:[5,3,37,43], e_bone_guard:[7,9,32,36], e_phantom_doll:[13,4,30,42], e_dusk_drake:[3,9,42,32],
    e_bandit_axe:[4,9,35,37], e_steam_guard:[7,5,30,39], e_school_punk:[5,7,32,39], e_dojo_monk:[10,8,31,38],
    b_basalt:[3,1,93,92], b_basalt_2:[0,0,96,93], b_akagi:[7,2,84,92], b_akagi_2:[0,1,89,93],
    b_haganemaru:[3,0,87,95], b_haganemaru_2:[0,0,90,95], b_fubuki:[5,10,88,84], b_fubuki_2:[0,9,93,85],
    b_rasuha:[7,1,89,92], b_rasuha_2:[4,0,92,93], b_tellus:[4,1,92,92], b_tellus_2:[4,0,92,93],
    b_konoha:[2,6,93,90], b_konoha_2:[0,5,95,91], b_oowada:[5,7,84,89], b_oowada_2:[0,6,88,90],
    b_tomoshi:[7,2,76,91], b_tomoshi_2:[4,1,79,92], b_shirokane:[2,5,91,89], b_shirokane_2:[0,3,93,91],
    b_daigo:[7,8,84,86], b_daigo_2:[0,6,89,88], b_tenryu:[13,1,77,93], b_tenryu_2:[3,0,87,94],
    b_bunbuku:[0,7,96,86], b_bunbuku_2:[0,6,96,87], b_masca:[6,0,89,94], b_masca_2:[6,0,88,94],
    b_tower_seiran:[4,1,107,111], b_tower_seiran_2:[0,0,111,112], b_tower_kanaya:[4,5,108,106], b_tower_kanaya_2:[0,5,111,106],
    b_tower_yomi:[8,1,104,108], b_tower_yomi_2:[5,0,107,109], b_raid_enma:[4,1,107,111], b_raid_enma_2:[0,0,111,112],
    b_raid_wadatsumi:[3,2,106,110], b_raid_wadatsumi_2:[0,1,109,111], b_raid_ookaze:[2,11,110,101], b_raid_ookaze_2:[2,9,110,103],
    b_raid_asahi:[7,5,105,104], b_raid_asahi_2:[6,5,106,104], b_raid_yamigami:[4,1,107,111], b_raid_yamigami_2:[0,0,111,112],
    b_raid_obelisk:[16,12,80,98], b_raid_obelisk_2:[12,11,84,99], b_as_crysta:[11,0,99,109], b_as_crysta_2:[11,0,98,109],
    b_as_gantetsu:[0,5,108,104], b_as_gantetsu_2:[0,5,108,104], b_as_narashi:[6,10,104,99], b_as_narashi_2:[0,9,110,100]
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
    BOSS_ATLAS: BOSS_ATLAS,
    isBikeHero: isBikeHero,
    preload: preload,
    onReady: onReady,
    isReady: function () { return ready; },
    getSpriteRect: getSpriteRect,
    getSpriteBounds: getSpriteBounds
  });
})(window);
