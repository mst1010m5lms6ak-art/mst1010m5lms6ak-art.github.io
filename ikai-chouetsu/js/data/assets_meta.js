/* 異界超越 — Exact atlas dimensions, pre-measured opaque bounding boxes (file:// safe!), vehicles, ground & ult VFX (v3.6) */
(function (root) {
  'use strict';
  var IKAI = root.IKAI || (root.IKAI = {});

  var FILES = {
    heroes_bike:     './assets/sprites/heroes_bike_atlas.png',
    heroes_car:      './assets/sprites/heroes_car_atlas.png',
    heroes:          './assets/sprites/heroes_atlas.png',
    enemies:         './assets/sprites/enemies_atlas.png',
    enemies_big:     './assets/sprites/enemies_big_atlas.png',
    boss_event:      './assets/sprites/bosses_event_atlas.png',
    boss_raid:       './assets/sprites/bosses_raid_atlas.png',
    ui_panels:       './assets/ui/ui_panels.png',
    ui_buttons:      './assets/ui/ui_buttons.png',
    ui_nav:          './assets/ui/ui_nav_controls.png',
    ui_gauges:       './assets/ui/ui_gauges.png',
    ui_slots:        './assets/ui/ui_slots_badges.png',
    ui_icons:        './assets/ui/ui_icons.png',
    status_icons:    './assets/ui/status_icons.png',
    event_tokens:    './assets/ui/event_tokens.png',
    equip_icons:     './assets/ui/equip_icons.png',
    vfx_combat:      './assets/vfx/vfx_combat.png',
    vfx_ult_1:       './assets/vfx/vfx_ult_1.png',
    ground_tiles:    './assets/bg/ground_tiles_atlas.png'
  };

  var HERO_ROW = {"kagura":0,"murasame":1,"sumire":2,"lilia":3,"seraphina":4,"velvet":5,"daiya":6,"brioche":7,"raizou":8,"clepsya":9,"reverb":10,"odette":11,"louvel":12,"vectra":13,"kohaku":14,"yumebaku":15,"zephyr":16,"pearl_lynx":17,"cerbe":18,"clock_owl":19};
  var BIKE_ROW = {"renji":0,"kaito":1,"sorato":2,"lumina":3,"chloe":4,"gears":5,"mira_broom":6,"cipher_hover":7};
  var CAR_ROW = {"guren":0,"marina":1,"arashi":2,"claire":3,"kagerou":4,"todoroki":5,"vulcan_loco":6,"valkia_mech":7};
  var ENEMY_ROW = {"e_slime_fire":0,"e_slime_aqua":1,"e_slime_wind":2,"e_slime_light":3,"e_slime_dark":4,"e_slime_neutral":5,"e_coffer_fire":6,"e_coffer_water":7,"e_coffer_wind":8,"e_coffer_light":9,"e_coffer_dark":10,"e_coffer_neutral":11,"e_tinsoldier_fire":12,"e_tinsoldier_water":13,"e_tinsoldier_wind":14,"e_tinsoldier_light":15,"e_tinsoldier_dark":16,"e_tinsoldier_neutral":17,"e_kintsugi_fire":18,"e_kintsugi_water":19,"e_kintsugi_wind":20,"e_kintsugi_light":21,"e_kintsugi_dark":22,"e_kintsugi_neutral":23};
  var BIG_ENEMY_ROW = {"e_bigslime_fire":0,"e_bigslime_water":1,"e_bigslime_wind":2,"e_bigslime_light":3,"e_bigslime_dark":4,"e_bigslime_neutral":5};
  var BOSS_ATLAS = {"b_new_grimoire":{"img":"boss_event","row":0,"w":96,"h":96},"b_raid_grangel":{"img":"boss_raid","row":0,"w":112,"h":112},"b_new_seraph":{"img":"boss_raid","row":1,"w":112,"h":112},"b_new_daruma":{"img":"boss_raid","row":2,"w":112,"h":112},"b_new_airship":{"img":"boss_raid","row":3,"w":112,"h":112}};
  var ULT_VFX = {"kagura":["vfx_ult_1",0],"murasame":["vfx_ult_1",1],"sumire":["vfx_ult_1",2],"lilia":["vfx_ult_1",3],"seraphina":["vfx_ult_1",4],"velvet":["vfx_ult_1",5],"daiya":["vfx_ult_1",6],"brioche":["vfx_ult_1",7],"raizou":["vfx_ult_1",8],"clepsya":["vfx_ult_1",9],"reverb":["vfx_ult_1",10],"odette":["vfx_ult_1",11],"louvel":["vfx_ult_1",12],"vectra":["vfx_ult_1",13],"kohaku":["vfx_ult_1",14],"yumebaku":["vfx_ult_1",15],"zephyr":["vfx_ult_1",16],"pearl_lynx":["vfx_ult_1",17],"cerbe":["vfx_ult_1",18],"clock_owl":["vfx_ult_1",19],"renji":["vfx_ult_1",20],"kaito":["vfx_ult_1",21],"sorato":["vfx_ult_1",22],"lumina":["vfx_ult_1",23],"chloe":["vfx_ult_1",24],"gears":["vfx_ult_1",25],"mira_broom":["vfx_ult_1",26],"cipher_hover":["vfx_ult_1",27],"guren":["vfx_ult_1",28],"marina":["vfx_ult_1",29],"arashi":["vfx_ult_1",30],"claire":["vfx_ult_1",31],"kagerou":["vfx_ult_1",32],"todoroki":["vfx_ult_1",33],"vulcan_loco":["vfx_ult_1",34],"valkia_mech":["vfx_ult_1",35]};

  // Exact pre-measured opaque bounding boxes (112 static + 147 union anim entries, zero runtime getImageData!)
  var SPRITE_BOUNDS = {
    kagura:[4,1,36,54], kagura_8:[4,1,31,54], murasame:[3,1,36,54], murasame_8:[1,3,34,52],
    sumire:[5,2,35,53], sumire_8:[3,3,29,52], lilia:[3,4,35,51], lilia_8:[2,5,32,50],
    seraphina:[1,4,44,51], seraphina_8:[1,5,40,50], velvet:[3,4,37,51], velvet_8:[3,5,29,50],
    daiya:[4,2,33,53], daiya_8:[6,3,29,52], brioche:[8,3,32,52], brioche_8:[7,4,33,51],
    raizou:[4,4,37,51], raizou_8:[4,5,27,50], clepsya:[3,4,36,51], clepsya_8:[3,5,31,50],
    reverb:[2,8,44,47], reverb_8:[2,9,44,46], odette:[3,8,40,47], odette_8:[1,9,38,46],
    louvel:[1,5,39,50], louvel_8:[1,6,37,49], vectra:[2,3,40,52], vectra_8:[1,4,39,51],
    kohaku:[1,6,44,49], kohaku_8:[1,7,42,48], yumebaku:[2,14,45,41], yumebaku_8:[1,11,44,44],
    zephyr:[1,9,44,46], zephyr_8:[1,8,42,47], pearl_lynx:[3,9,37,46], pearl_lynx_8:[1,10,37,45],
    cerbe:[3,10,37,45], cerbe_8:[1,11,35,44], clock_owl:[2,11,35,44], clock_owl_8:[1,13,35,42],
    renji:[6,3,58,51], renji_8:[1,4,67,50], kaito:[7,2,58,52], kaito_8:[1,3,69,51],
    sorato:[6,3,61,51], sorato_8:[1,4,69,50], lumina:[6,5,61,49], lumina_8:[1,6,69,48],
    chloe:[6,1,61,53], chloe_8:[1,2,66,52], gears:[4,4,60,50], gears_8:[1,5,67,49],
    mira_broom:[9,1,57,54], mira_broom_8:[2,3,61,52], cipher_hover:[3,8,65,47], cipher_hover_8:[1,5,64,50],
    guren:[5,7,66,48], guren_8:[1,9,78,46], marina:[5,7,66,48], marina_8:[1,9,78,46],
    arashi:[5,3,67,52], arashi_8:[1,5,78,50], claire:[5,7,66,48], claire_8:[1,9,78,46],
    kagerou:[5,3,67,52], kagerou_8:[1,5,78,50], todoroki:[5,7,66,48], todoroki_8:[1,9,78,46],
    vulcan_loco:[9,7,68,48], vulcan_loco_8:[6,7,68,48], valkia_mech:[11,3,59,52], valkia_mech_8:[8,3,60,52],
    e_slime_fire:[7,19,35,27], e_slime_aqua:[7,19,35,27], e_slime_wind:[7,19,35,27], e_slime_light:[7,19,35,27],
    e_slime_dark:[7,19,35,27], e_slime_neutral:[7,19,35,27], e_coffer_fire:[7,12,36,34], e_coffer_water:[7,12,36,34],
    e_coffer_wind:[7,12,36,34], e_coffer_light:[7,12,36,34], e_coffer_dark:[7,12,36,34], e_coffer_neutral:[7,12,36,34],
    e_tinsoldier_fire:[5,1,39,45], e_tinsoldier_water:[5,1,39,45], e_tinsoldier_wind:[5,1,39,45], e_tinsoldier_light:[5,1,39,45],
    e_tinsoldier_dark:[5,1,39,45], e_tinsoldier_neutral:[5,1,39,45], e_kintsugi_fire:[7,5,33,41], e_kintsugi_water:[7,5,33,41],
    e_kintsugi_wind:[7,5,33,41], e_kintsugi_light:[7,5,33,41], e_kintsugi_dark:[7,5,33,41], e_kintsugi_neutral:[7,5,33,41],
    e_bigslime_fire:[6,24,52,38], e_bigslime_water:[6,24,52,38], e_bigslime_wind:[6,24,52,38], e_bigslime_light:[6,24,52,38],
    e_bigslime_dark:[6,24,52,38], e_bigslime_neutral:[6,24,52,38], b_new_grimoire:[5,13,88,81], b_new_grimoire_2:[1,14,92,80],
    b_raid_grangel:[10,42,93,69], b_raid_grangel_2:[9,25,86,86], b_new_seraph:[9,3,99,107], b_new_seraph_2:[1,5,107,105],
    b_new_daruma:[6,8,100,102], b_new_daruma_2:[1,12,101,98], b_new_airship:[3,11,97,99], b_new_airship_2:[3,14,103,96]
  };

  var ANIM_BOUNDS = {
    kagura_move:[1,1,39,54], kagura_idle:[2,1,38,54], murasame_move:[3,1,36,54], murasame_idle:[3,1,36,54],
    sumire_move:[4,1,36,54], sumire_idle:[5,2,35,53], lilia_move:[1,4,37,51], lilia_idle:[2,4,36,51],
    seraphina_move:[1,3,44,52], seraphina_idle:[1,4,44,51], velvet_move:[1,3,38,52], velvet_idle:[1,4,39,51],
    daiya_move:[1,1,36,54], daiya_idle:[3,2,34,53], brioche_move:[7,2,33,53], brioche_idle:[8,3,32,52],
    raizou_move:[1,3,40,52], raizou_idle:[3,4,38,51], clepsya_move:[1,3,38,52], clepsya_idle:[2,4,37,51],
    reverb_move:[1,7,45,48], reverb_idle:[1,8,45,47], odette_move:[3,7,40,48], odette_idle:[3,8,40,47],
    louvel_move:[1,4,39,51], louvel_idle:[1,5,39,50], vectra_move:[2,2,40,53], vectra_idle:[2,3,40,52],
    kohaku_move:[1,5,44,50], kohaku_idle:[1,6,44,49], yumebaku_move:[2,10,45,45], yumebaku_idle:[2,11,45,44],
    zephyr_move:[1,8,44,47], zephyr_idle:[1,9,44,46], pearl_lynx_move:[3,8,37,47], pearl_lynx_idle:[3,9,37,46],
    cerbe_move:[3,9,37,46], cerbe_idle:[3,10,37,45], clock_owl_move:[2,9,35,46], clock_owl_idle:[2,11,35,44],
    renji_move:[2,2,63,52], renji_idle:[6,2,58,52], kaito_move:[2,1,68,53], kaito_idle:[6,1,59,53],
    sorato_move:[1,2,69,52], sorato_idle:[5,2,62,52], lumina_move:[1,4,69,50], lumina_idle:[5,4,62,50],
    chloe_move:[1,1,66,53], chloe_idle:[5,1,62,53], gears_move:[2,3,63,51], gears_idle:[4,3,60,51],
    mira_broom_move:[1,1,65,54], mira_broom_idle:[7,1,59,54], cipher_hover_move:[1,6,67,49], cipher_hover_idle:[3,5,65,50],
    guren_move:[2,6,77,49], guren_idle:[5,7,66,48], marina_move:[2,6,77,49], marina_idle:[5,7,66,48],
    arashi_move:[2,2,77,53], arashi_idle:[5,3,67,52], claire_move:[2,6,77,49], claire_idle:[5,7,66,48],
    kagerou_move:[2,2,77,53], kagerou_idle:[5,3,67,52], todoroki_move:[2,6,77,49], todoroki_idle:[5,7,66,48],
    vulcan_loco_move:[9,6,68,49], vulcan_loco_idle:[9,7,68,48], valkia_mech_move:[11,1,59,54], valkia_mech_idle:[11,3,59,52],
    e_slime_fire_move:[6,13,37,33], e_slime_fire_idle:[6,13,37,33], e_slime_aqua_move:[6,13,37,33], e_slime_aqua_idle:[6,13,37,33],
    e_slime_wind_move:[6,13,37,33], e_slime_wind_idle:[6,13,37,33], e_slime_light_move:[6,13,37,33], e_slime_light_idle:[6,13,37,33],
    e_slime_dark_move:[6,13,37,33], e_slime_dark_idle:[6,13,37,33], e_slime_neutral_move:[6,13,37,33], e_slime_neutral_idle:[6,13,37,33],
    e_coffer_fire_move:[7,7,36,39], e_coffer_fire_idle:[7,7,36,39], e_coffer_water_move:[7,7,36,39], e_coffer_water_idle:[7,7,36,39],
    e_coffer_wind_move:[7,7,36,39], e_coffer_wind_idle:[7,7,36,39], e_coffer_light_move:[7,7,36,39], e_coffer_light_idle:[7,7,36,39],
    e_coffer_dark_move:[7,7,36,39], e_coffer_dark_idle:[7,7,36,39], e_coffer_neutral_move:[7,7,36,39], e_coffer_neutral_idle:[7,7,36,39],
    e_tinsoldier_fire_move:[5,1,39,45], e_tinsoldier_fire_idle:[5,1,39,45], e_tinsoldier_water_move:[5,1,39,45], e_tinsoldier_water_idle:[5,1,39,45],
    e_tinsoldier_wind_move:[5,1,39,45], e_tinsoldier_wind_idle:[5,1,39,45], e_tinsoldier_light_move:[5,1,39,45], e_tinsoldier_light_idle:[5,1,39,45],
    e_tinsoldier_dark_move:[5,1,39,45], e_tinsoldier_dark_idle:[5,1,39,45], e_tinsoldier_neutral_move:[5,1,39,45], e_tinsoldier_neutral_idle:[5,1,39,45],
    e_kintsugi_fire_move:[7,4,33,42], e_kintsugi_fire_idle:[7,4,33,42], e_kintsugi_water_move:[7,4,33,42], e_kintsugi_water_idle:[7,4,33,42],
    e_kintsugi_wind_move:[7,4,33,42], e_kintsugi_wind_idle:[7,4,33,42], e_kintsugi_light_move:[7,4,33,42], e_kintsugi_light_idle:[7,4,33,42],
    e_kintsugi_dark_move:[7,4,33,42], e_kintsugi_dark_idle:[7,4,33,42], e_kintsugi_neutral_move:[7,4,33,42], e_kintsugi_neutral_idle:[7,4,33,42],
    e_bigslime_fire_move:[5,18,55,44], e_bigslime_fire_idle:[5,18,55,44], e_bigslime_water_move:[5,18,55,44], e_bigslime_water_idle:[5,18,55,44],
    e_bigslime_wind_move:[5,18,55,44], e_bigslime_wind_idle:[5,18,55,44], e_bigslime_light_move:[5,18,55,44], e_bigslime_light_idle:[5,18,55,44],
    e_bigslime_dark_move:[5,18,55,44], e_bigslime_dark_idle:[5,18,55,44], e_bigslime_neutral_move:[5,18,55,44], e_bigslime_neutral_idle:[5,18,55,44],
    b_new_grimoire_move:[5,8,88,86], b_new_grimoire_idle:[5,8,88,86], b_raid_grangel_move:[7,42,99,69], b_raid_grangel_idle:[7,42,99,69],
    b_new_seraph_move:[9,1,99,109], b_new_seraph_idle:[9,1,99,109], b_new_daruma_move:[6,7,105,103], b_new_daruma_idle:[6,7,105,103],
    b_new_airship_move:[1,7,99,103], b_new_airship_idle:[1,7,99,103], b_new_grimoire_all:[1,8,92,86], b_raid_grangel_all:[7,25,99,86],
    b_new_seraph_all:[1,1,107,109], b_new_daruma_all:[1,7,110,103], b_new_airship_all:[1,7,105,103]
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

  function isBikeHero(id) { return Object.prototype.hasOwnProperty.call(BIKE_ROW, id); }
  function isCarHero(id) { return Object.prototype.hasOwnProperty.call(CAR_ROW, id); }
  function isVehicleHero(id) { return isBikeHero(id) || isCarHero(id); }
  function isBigEnemy(id) { return Object.prototype.hasOwnProperty.call(BIG_ENEMY_ROW, id); }

  function getSpriteRect(kind, id, frame) {
    var f = frame || 0;
    if (kind === 'hero') {
      if (isBikeHero(id)) {
        return { img: images.heroes_bike, sx: (f % 10) * 72, sy: BIKE_ROW[id] * 56, sw: 72, sh: 56, bike: true, car: false };
      }
      if (isCarHero(id)) {
        return { img: images.heroes_car, sx: (f % 10) * 80, sy: CAR_ROW[id] * 56, sw: 80, sh: 56, bike: false, car: true };
      }
      var hr = HERO_ROW[id];
      if (hr === undefined) hr = 0;
      return { img: images.heroes, sx: (f % 10) * 48, sy: hr * 56, sw: 48, sh: 56, bike: false, car: false };
    }
    if (kind === 'boss') {
      var ba = BOSS_ATLAS[id];
      if (!ba) return null;
      return { img: images[ba.img], sx: (f % 4) * ba.w, sy: ba.row * ba.h, sw: ba.w, sh: ba.h, bike: false, car: false };
    }
    if (isBigEnemy(id)) {
      return { img: images.enemies_big, sx: (f % 6) * 64, sy: BIG_ENEMY_ROW[id] * 64, sw: 64, sh: 64, bike: false, car: false, big: true };
    }
    var er = ENEMY_ROW[id];
    if (er === undefined) er = 0;
    return { img: images.enemies, sx: (f % 6) * 48, sy: er * 48, sw: 48, sh: 48, bike: false, car: false };
  }

  function getSpriteBounds(kind, id, frame) {
    var f = frame || 0;
    var key = f ? (id + '_' + f) : id;
    var b = SPRITE_BOUNDS[key] || SPRITE_BOUNDS[id];
    if (b) return { x: b[0], y: b[1], w: b[2], h: b[3] };
    var r = getSpriteRect(kind, id, f);
    return r ? { x: 0, y: 0, w: r.sw, h: r.sh } : { x: 0, y: 0, w: 48, h: 48 };
  }

  function getAnimBounds(kind, id, mode) {
    var m = (mode === 'move') ? 'move' : (mode === 'all' ? 'all' : 'idle');
    var b = ANIM_BOUNDS[id + '_' + m] || ANIM_BOUNDS[id + '_idle'] || SPRITE_BOUNDS[id];
    if (b) return { x: b[0], y: b[1], w: b[2], h: b[3] };
    return getSpriteBounds(kind, id, 0);
  }

  function getUltVfxRect(heroId, frame) {
    var spec = ULT_VFX[heroId] || ULT_VFX.odette || ULT_VFX.renji;
    var img = images[spec[0]];
    if (!img) return null;
    var f = Math.max(0, Math.min(5, Math.floor(frame || 0)));
    return { img: img, sx: f * 96, sy: spec[1] * 96, sw: 96, sh: 96 };
  }

  function onReady(fn) {
    if (ready) fn(); else listeners.push(fn);
  }

  IKAI.ASSETS = Object.freeze({
    images: images,
    VFX_ROW: VFX_ROW,
    HERO_ROW: HERO_ROW,
    BIKE_ROW: BIKE_ROW,
    CAR_ROW: CAR_ROW,
    ENEMY_ROW: ENEMY_ROW,
    BIG_ENEMY_ROW: BIG_ENEMY_ROW,
    BOSS_ATLAS: BOSS_ATLAS,
    ULT_VFX: ULT_VFX,
    isBikeHero: isBikeHero,
    isCarHero: isCarHero,
    isVehicleHero: isVehicleHero,
    isBigEnemy: isBigEnemy,
    preload: preload,
    onReady: onReady,
    isReady: function () { return ready; },
    getSpriteRect: getSpriteRect,
    getSpriteBounds: getSpriteBounds,
    getAnimBounds: getAnimBounds,
    getUltVfxRect: getUltVfxRect
  });
})(window);
