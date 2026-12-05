/* 異界超越 — Exact atlas dimensions & preloader for all self-authored asset-studio PNGs */
(function (root) {
  'use strict';
  var IKAI = root.IKAI || (root.IKAI = {});

  var FILES = {
    hero_bike_renji: './assets/sprites/hero_bike_renji.png',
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
    equip_icons:     './assets/ui/equip_icons.png',
    vfx_combat:      './assets/vfx/vfx_combat.png'
  };

  // Exact row index inside heroes_atlas.png (40x48 x 10F per row)
  var HERO_ROW = {
    baldo: 0, minato: 1, koharu: 2, kaede: 3, shizuku: 4, hayate: 5,
    tamamo: 6, tetsujin: 7, subaru: 8, sakura: 9, nagisa: 10, rou: 11,
    noel: 12, akari: 13, gouki: 14, yuno: 15, shion: 16, garou: 17,
    arte: 18, ryuuga: 19, volt: 20, tsubaki: 21, doran: 22, mizuchi: 23,
    yakumo: 24, kaname: 25, ibara: 26
  };

  // Exact row index inside enemies_atlas.png (40x40 x 6F per row)
  var ENEMY_ROW = {
    e_goblin_fire: 0, e_wolf_red: 1, e_drake_ember: 2, e_lantern_imp: 3,
    e_slime_aqua: 4, e_shell_pirate: 5, e_ice_sprite: 6, e_snow_knight: 7,
    e_gale_hawk: 8, e_fox_bamboo: 9, e_wind_doll: 10, e_petal_spirit: 11,
    e_holy_golem: 12, e_prism_drone: 13, e_bell_cherub: 14, e_sun_wyvern: 15,
    e_shadow_mage: 16, e_bone_guard: 17, e_phantom_doll: 18, e_dusk_drake: 19,
    e_bandit_axe: 20, e_steam_guard: 21, e_school_punk: 22, e_dojo_monk: 23
  };

  // Exact atlas + row + frame dims for all 26 bespoke bosses (4F each)
  var BOSS_ATLAS = {
    b_basalt:         { img: 'boss_normal',  row: 0, w: 80, h: 72 },
    b_akagi:          { img: 'boss_normal',  row: 1, w: 80, h: 72 },
    b_haganemaru:     { img: 'boss_normal',  row: 2, w: 80, h: 72 },
    b_fubuki:         { img: 'boss_normal',  row: 3, w: 80, h: 72 },
    b_rasuha:         { img: 'boss_normal',  row: 4, w: 80, h: 72 },
    b_tellus:         { img: 'boss_normal',  row: 5, w: 80, h: 72 },
    b_konoha:         { img: 'boss_event',   row: 0, w: 80, h: 72 },
    b_oowada:         { img: 'boss_event',   row: 1, w: 80, h: 72 },
    b_tomoshi:        { img: 'boss_event',   row: 2, w: 80, h: 72 },
    b_shirokane:      { img: 'boss_event',   row: 3, w: 80, h: 72 },
    b_daigo:          { img: 'boss_event',   row: 4, w: 80, h: 72 },
    b_tenryu:         { img: 'boss_event',   row: 5, w: 80, h: 72 },
    b_bunbuku:        { img: 'boss_event',   row: 6, w: 80, h: 72 },
    b_masca:          { img: 'boss_event',   row: 7, w: 80, h: 72 },
    b_tower_seiran:   { img: 'boss_tower',   row: 0, w: 96, h: 80 },
    b_tower_kanaya:   { img: 'boss_tower',   row: 1, w: 96, h: 80 },
    b_tower_yomi:     { img: 'boss_tower',   row: 2, w: 96, h: 80 },
    b_raid_enma:      { img: 'boss_raid',    row: 0, w: 96, h: 80 },
    b_raid_wadatsumi: { img: 'boss_raid',    row: 1, w: 96, h: 80 },
    b_raid_ookaze:    { img: 'boss_raid',    row: 2, w: 96, h: 80 },
    b_raid_asahi:     { img: 'boss_raid',    row: 3, w: 96, h: 80 },
    b_raid_yamigami:  { img: 'boss_raid',    row: 4, w: 96, h: 80 },
    b_raid_obelisk:   { img: 'boss_raid',    row: 5, w: 96, h: 80 },
    b_as_crysta:      { img: 'boss_assault', row: 0, w: 96, h: 80 },
    b_as_gantetsu:    { img: 'boss_assault', row: 1, w: 96, h: 80 },
    b_as_narashi:     { img: 'boss_assault', row: 2, w: 96, h: 80 }
  };

  // Exact row index inside vfx_combat.png (40x40 x 5F per row)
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

  function getSpriteRect(kind, id, frame) {
    if (kind === 'hero') {
      if (id === 'renji') {
        return { img: images.hero_bike_renji, sx: (frame % 10) * 64, sy: 0, sw: 64, sh: 48, bike: true };
      }
      var hr = HERO_ROW[id];
      if (hr === undefined) hr = 0;
      return { img: images.heroes, sx: (frame % 10) * 40, sy: hr * 48, sw: 40, sh: 48, bike: false };
    }
    if (kind === 'boss') {
      var ba = BOSS_ATLAS[id];
      if (!ba) return null;
      return { img: images[ba.img], sx: (frame % 4) * ba.w, sy: ba.row * ba.h, sw: ba.w, sh: ba.h, bike: false };
    }
    var er = ENEMY_ROW[id];
    if (er === undefined) er = 0;
    return { img: images.enemies, sx: (frame % 6) * 40, sy: er * 40, sw: 40, sh: 40, bike: false };
  }

  function onReady(fn) {
    if (ready) fn(); else listeners.push(fn);
  }

  IKAI.ASSETS = Object.freeze({
    images: images,
    VFX_ROW: VFX_ROW,
    HERO_ROW: HERO_ROW,
    ENEMY_ROW: ENEMY_ROW,
    BOSS_ATLAS: BOSS_ATLAS,
    preload: preload,
    onReady: onReady,
    isReady: function () { return ready; },
    getSpriteRect: getSpriteRect
  });
})(window);
