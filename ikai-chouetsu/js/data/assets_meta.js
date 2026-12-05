/* 異界超越 — Exact atlas dimensions, pre-measured opaque bounding boxes (file:// safe!), & preloader */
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
    status_icons:    './assets/ui/status_icons.png',
    event_tokens:    './assets/ui/event_tokens.png',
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

  // Exact atlas + row + frame dims for all 26 bosses (4F each)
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

  // Pre-measured exact opaque pixel bounding boxes [x, y, w, h] inside each cell.
  // Guarantees pixel-accurate centering across thumbnails, turn order, cut-ins, & shadows even under file://!
  var SPRITE_BOUNDS = {
    baldo:[4,0,29,45], baldo_9:[4,0,36,45], minato:[1,5,29,38], minato_9:[4,3,34,38],
    koharu:[1,1,29,44], koharu_9:[4,1,34,44], kaede:[0,1,35,44], kaede_9:[2,1,38,44],
    shizuku:[1,5,26,40], shizuku_9:[2,5,38,40], hayate:[1,3,31,42], hayate_9:[2,3,38,42],
    tamamo:[5,2,29,43], tamamo_9:[6,2,34,43], tetsujin:[5,4,24,41], tetsujin_9:[8,4,29,41],
    subaru:[3,1,27,44], subaru_9:[6,0,32,45], sakura:[1,5,26,38], sakura_9:[4,3,36,38],
    nagisa:[0,3,37,42], nagisa_9:[3,3,37,42], rou:[4,0,30,45], rou_9:[4,0,36,45],
    noel:[1,1,29,42], noel_9:[4,0,34,41], akari:[2,3,33,42], akari_9:[3,3,37,42],
    gouki:[1,2,28,43], gouki_9:[4,2,36,43], yuno:[2,3,28,42], yuno_9:[3,2,33,43],
    shion:[1,0,33,45], shion_9:[4,0,36,45], garou:[1,5,31,40], garou_9:[2,5,38,40],
    arte:[2,6,30,37], arte_9:[5,3,35,38], ryuuga:[0,1,29,44], ryuuga_9:[3,1,34,44],
    volt:[5,4,28,41], volt_9:[8,4,32,41], tsubaki:[3,1,27,44], tsubaki_9:[6,0,34,45],
    doran:[6,3,23,42], doran_9:[9,3,28,42], mizuchi:[0,3,32,42], mizuchi_9:[3,3,37,42],
    yakumo:[4,5,28,40], yakumo_9:[4,5,36,40], kaname:[4,7,30,38], kaname_9:[4,7,36,38],
    ibara:[1,2,33,43], ibara_9:[5,2,35,43], renji:[7,4,50,43], renji_9:[0,4,63,43],
    e_goblin_fire:[3,7,30,32], e_wolf_red:[4,5,34,34], e_drake_ember:[4,9,35,30],
    e_lantern_imp:[7,4,28,35], e_slime_aqua:[7,18,27,21], e_shell_pirate:[4,5,31,34],
    e_ice_sprite:[5,2,31,37], e_snow_knight:[4,4,33,35], e_gale_hawk:[3,9,35,30],
    e_fox_bamboo:[7,5,31,34], e_wind_doll:[4,5,27,34], e_petal_spirit:[4,5,32,34],
    e_holy_golem:[6,6,31,33], e_prism_drone:[4,8,33,31], e_bell_cherub:[4,3,32,36],
    e_sun_wyvern:[5,6,32,33], e_shadow_mage:[3,3,29,36], e_bone_guard:[3,7,31,32],
    e_phantom_doll:[3,2,33,37], e_dusk_drake:[5,4,33,35], e_bandit_axe:[1,7,33,32],
    e_steam_guard:[5,4,26,35], e_school_punk:[2,4,31,35], e_dojo_monk:[7,5,28,34],
    b_basalt:[5,9,74,62], b_basalt_2:[0,4,79,67], b_akagi:[3,4,73,67], b_akagi_2:[3,2,73,69],
    b_haganemaru:[2,4,68,67], b_haganemaru_2:[2,4,68,67], b_fubuki:[7,6,71,65], b_fubuki_2:[0,3,78,68],
    b_rasuha:[4,5,74,66], b_rasuha_2:[4,3,74,68], b_tellus:[4,5,74,66], b_tellus_2:[4,3,74,68],
    b_konoha:[3,4,74,67], b_konoha_2:[3,2,74,69], b_oowada:[6,5,70,66], b_oowada_2:[0,3,76,68],
    b_tomoshi:[3,3,71,68], b_tomoshi_2:[3,1,71,70], b_shirokane:[4,3,66,68], b_shirokane_2:[4,1,66,70],
    b_daigo:[2,4,74,67], b_daigo_2:[0,2,76,69], b_tenryu:[3,4,74,68], b_tenryu_2:[0,2,77,70],
    b_bunbuku:[1,3,75,68], b_bunbuku_2:[0,3,76,68], b_masca:[4,4,69,67], b_masca_2:[4,2,69,69],
    b_tower_seiran:[7,5,88,75], b_tower_seiran_2:[7,0,88,80], b_tower_kanaya:[3,5,91,74], b_tower_kanaya_2:[3,3,91,76],
    b_tower_yomi:[6,7,85,72], b_tower_yomi_2:[6,5,85,74], b_raid_enma:[5,4,89,76], b_raid_enma_2:[5,1,89,79],
    b_raid_wadatsumi:[5,7,89,73], b_raid_wadatsumi_2:[0,5,94,75], b_raid_ookaze:[5,10,87,70], b_raid_ookaze_2:[5,10,87,70],
    b_raid_asahi:[3,8,91,71], b_raid_asahi_2:[3,5,91,74], b_raid_yamigami:[5,5,87,74], b_raid_yamigami_2:[5,3,87,76],
    b_raid_obelisk:[4,5,89,74], b_raid_obelisk_2:[4,3,89,76], b_as_crysta:[5,6,87,73], b_as_crysta_2:[5,4,87,75],
    b_as_gantetsu:[3,6,80,73], b_as_gantetsu_2:[0,6,83,73], b_as_narashi:[6,10,87,69], b_as_narashi_2:[0,4,93,75]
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
    var f = frame || 0;
    if (kind === 'hero') {
      if (id === 'renji') {
        return { img: images.hero_bike_renji, sx: (f % 10) * 64, sy: 0, sw: 64, sh: 48, bike: true };
      }
      var hr = HERO_ROW[id];
      if (hr === undefined) hr = 0;
      return { img: images.heroes, sx: (f % 10) * 40, sy: hr * 48, sw: 40, sh: 48, bike: false };
    }
    if (kind === 'boss') {
      var ba = BOSS_ATLAS[id];
      if (!ba) return null;
      return { img: images[ba.img], sx: (f % 4) * ba.w, sy: ba.row * ba.h, sw: ba.w, sh: ba.h, bike: false };
    }
    var er = ENEMY_ROW[id];
    if (er === undefined) er = 0;
    return { img: images.enemies, sx: (f % 6) * 40, sy: er * 40, sw: 40, sh: 40, bike: false };
  }

  // Returns exact opaque content box { x, y, w, h } relative to the sprite cell
  function getSpriteBounds(kind, id, frame) {
    var f = frame || 0;
    var key = f ? (id + '_' + f) : id;
    var b = SPRITE_BOUNDS[key] || SPRITE_BOUNDS[id];
    if (b) return { x: b[0], y: b[1], w: b[2], h: b[3] };
    var r = getSpriteRect(kind, id, f);
    return r ? { x: 0, y: 0, w: r.sw, h: r.sh } : { x: 0, y: 0, w: 40, h: 40 };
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
    getSpriteRect: getSpriteRect,
    getSpriteBounds: getSpriteBounds
  });
})(window);
