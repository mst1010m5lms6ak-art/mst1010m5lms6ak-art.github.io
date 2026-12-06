/* 異界超越 — Exact atlas dimensions, pre-measured opaque bounding boxes (file:// safe!), skins, cars, ground & ult VFX (v3.3) */
(function (root) {
  'use strict';
  var IKAI = root.IKAI || (root.IKAI = {});

  var FILES = {
    heroes_bike:     './assets/sprites/heroes_bike_atlas.png',
    heroes_car:      './assets/sprites/heroes_car_atlas.png',
    heroes_skins:    './assets/sprites/heroes_skins_atlas.png',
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
    vfx_combat:      './assets/vfx/vfx_combat.png',
    vfx_ult_1:       './assets/vfx/vfx_ult_1.png',
    vfx_ult_2:       './assets/vfx/vfx_ult_2.png',
    ground_tiles:    './assets/bg/ground_tiles_atlas.png'
  };

  var HERO_ROW = {"baldo":0,"minato":1,"koharu":2,"kaede":3,"shizuku":4,"hayate":5,"tamamo":6,"tetsujin":7,"subaru":8,"sakura":9,"nagisa":10,"rou":11,"noel":12,"akari":13,"gouki":14,"yuno":15,"shion":16,"garou":17,"arte":18,"ryuuga":19,"volt":20,"tsubaki":21,"doran":22,"mizuchi":23,"yakumo":24,"kaname":25,"ibara":26,"souga":27,"kaiga":28,"zepha":29,"solon":30,"nuera":31,"kurogane":32};
  var BIKE_ROW = {"renji":0,"kaito":1,"sorato":2,"lumina":3,"chloe":4,"gears":5};
  var CAR_ROW = {"guren":0,"marina":1,"arashi":2,"claire":3,"kagerou":4,"todoroki":5};
  var SKIN_ROW = {"baldo_spring":0};
  var ENEMY_ROW = {"e_slime_fire":0,"e_slime_aqua":1,"e_slime_wind":2,"e_slime_light":3,"e_slime_dark":4,"e_slime_neutral":5,"e_blade_fire":6,"e_blade_water":7,"e_blade_wind":8,"e_blade_light":9,"e_blade_dark":10,"e_blade_neutral":11,"e_drake_fire":12,"e_drake_water":13,"e_drake_wind":14,"e_drake_light":15,"e_drake_dark":16,"e_drake_neutral":17,"e_spirit_fire":18,"e_spirit_water":19,"e_spirit_wind":20,"e_spirit_light":21,"e_spirit_dark":22,"e_spirit_neutral":23,"e_sprite_fire":24,"e_sprite_water":25,"e_sprite_wind":26,"e_sprite_light":27,"e_sprite_dark":28,"e_sprite_neutral":29,"e_wolf_fire":30,"e_wolf_water":31,"e_wolf_wind":32,"e_wolf_light":33,"e_wolf_dark":34,"e_wolf_neutral":35,"e_mech_fire":36,"e_mech_water":37,"e_mech_wind":38,"e_mech_light":39,"e_mech_dark":40,"e_mech_neutral":41};
  var BIG_ENEMY_ROW = {"e_bigslime_fire":0,"e_bigslime_water":1,"e_bigslime_wind":2,"e_bigslime_light":3,"e_bigslime_dark":4,"e_bigslime_neutral":5};
  var BOSS_ATLAS = {"b_basalt":{"img":"boss_normal","row":0,"w":96,"h":96},"b_akagi":{"img":"boss_normal","row":1,"w":96,"h":96},"b_haganemaru":{"img":"boss_normal","row":2,"w":96,"h":96},"b_fubuki":{"img":"boss_normal","row":3,"w":96,"h":96},"b_rasuha":{"img":"boss_normal","row":4,"w":96,"h":96},"b_tellus":{"img":"boss_normal","row":5,"w":96,"h":96},"b_konoha":{"img":"boss_event","row":0,"w":96,"h":96},"b_oowada":{"img":"boss_event","row":1,"w":96,"h":96},"b_tomoshi":{"img":"boss_event","row":2,"w":96,"h":96},"b_shirokane":{"img":"boss_event","row":3,"w":96,"h":96},"b_daigo":{"img":"boss_event","row":4,"w":96,"h":96},"b_tenryu":{"img":"boss_event","row":5,"w":96,"h":96},"b_bunbuku":{"img":"boss_event","row":6,"w":96,"h":96},"b_masca":{"img":"boss_event","row":7,"w":96,"h":96},"b_tower_seiran":{"img":"boss_tower","row":0,"w":112,"h":112},"b_tower_kanaya":{"img":"boss_tower","row":1,"w":112,"h":112},"b_tower_yomi":{"img":"boss_tower","row":2,"w":112,"h":112},"b_raid_enma":{"img":"boss_raid","row":0,"w":112,"h":112},"b_raid_wadatsumi":{"img":"boss_raid","row":1,"w":112,"h":112},"b_raid_ookaze":{"img":"boss_raid","row":2,"w":112,"h":112},"b_raid_asahi":{"img":"boss_raid","row":3,"w":112,"h":112},"b_raid_yamigami":{"img":"boss_raid","row":4,"w":112,"h":112},"b_raid_obelisk":{"img":"boss_raid","row":5,"w":112,"h":112},"b_raid_grangel":{"img":"boss_raid","row":6,"w":112,"h":112},"b_as_crysta":{"img":"boss_assault","row":0,"w":112,"h":112},"b_as_gantetsu":{"img":"boss_assault","row":1,"w":112,"h":112},"b_as_narashi":{"img":"boss_assault","row":2,"w":112,"h":112}};
  var ULT_VFX = {"baldo":["vfx_ult_1",0],"renji":["vfx_ult_1",1],"minato":["vfx_ult_1",2],"koharu":["vfx_ult_1",3],"kaede":["vfx_ult_1",4],"shizuku":["vfx_ult_1",5],"hayate":["vfx_ult_1",6],"tamamo":["vfx_ult_1",7],"tetsujin":["vfx_ult_1",8],"subaru":["vfx_ult_1",9],"sakura":["vfx_ult_1",10],"nagisa":["vfx_ult_1",11],"rou":["vfx_ult_1",12],"noel":["vfx_ult_1",13],"akari":["vfx_ult_1",14],"gouki":["vfx_ult_1",15],"yuno":["vfx_ult_1",16],"shion":["vfx_ult_1",17],"garou":["vfx_ult_1",18],"arte":["vfx_ult_1",19],"ryuuga":["vfx_ult_1",20],"volt":["vfx_ult_1",21],"tsubaki":["vfx_ult_1",22],"doran":["vfx_ult_2",0],"mizuchi":["vfx_ult_2",1],"yakumo":["vfx_ult_2",2],"kaname":["vfx_ult_2",3],"ibara":["vfx_ult_2",4],"kaito":["vfx_ult_2",5],"sorato":["vfx_ult_2",6],"lumina":["vfx_ult_2",7],"chloe":["vfx_ult_2",8],"gears":["vfx_ult_2",9],"souga":["vfx_ult_2",10],"kaiga":["vfx_ult_2",11],"zepha":["vfx_ult_2",12],"solon":["vfx_ult_2",13],"nuera":["vfx_ult_2",14],"kurogane":["vfx_ult_2",15],"guren":["vfx_ult_2",16],"marina":["vfx_ult_2",17],"arashi":["vfx_ult_2",18],"claire":["vfx_ult_2",19],"kagerou":["vfx_ult_2",20],"todoroki":["vfx_ult_2",21]};

  // Exact pre-measured opaque bounding boxes (194 static + 194 union anim entries, zero runtime getImageData!)
  var SPRITE_BOUNDS = {
    baldo:[7,4,30,51], baldo_8:[7,5,28,50], minato:[7,7,28,48], minato_8:[6,8,26,47],
    koharu:[7,3,28,52], koharu_8:[7,4,25,51], kaede:[5,3,34,52], kaede_8:[3,4,29,51],
    shizuku:[6,7,29,48], shizuku_8:[5,8,31,47], hayate:[5,4,30,51], hayate_8:[3,5,29,50],
    tamamo:[5,3,30,52], tamamo_8:[3,4,29,51], tetsujin:[7,4,30,51], tetsujin_8:[7,5,26,50],
    subaru:[7,4,28,51], subaru_8:[7,5,25,50], sakura:[4,7,31,48], sakura_8:[2,8,34,47],
    nagisa:[5,3,33,52], nagisa_8:[3,4,29,51], rou:[7,3,29,52], rou_8:[7,4,25,51],
    noel:[7,3,28,52], noel_8:[7,4,25,51], akari:[6,7,33,48], akari_8:[5,8,27,47],
    gouki:[5,4,30,51], gouki_8:[3,5,29,50], yuno:[7,4,28,51], yuno_8:[7,5,25,50],
    shion:[4,3,35,52], shion_8:[2,4,30,51], garou:[5,4,30,51], garou_8:[3,5,29,50],
    arte:[2,6,37,49], arte_8:[1,7,35,48], ryuuga:[2,2,35,53], ryuuga_8:[1,3,35,52],
    volt:[2,8,39,47], volt_8:[1,9,37,46], tsubaki:[7,3,28,52], tsubaki_8:[7,4,29,51],
    doran:[7,4,30,51], doran_8:[7,5,28,50], mizuchi:[5,3,31,52], mizuchi_8:[3,4,29,51],
    yakumo:[7,4,32,51], yakumo_8:[7,5,28,50], kaname:[7,9,33,46], kaname_8:[7,10,27,45],
    ibara:[5,3,30,52], ibara_8:[3,4,29,51], souga:[1,11,45,44], souga_8:[1,17,43,38],
    kaiga:[2,11,45,44], kaiga_8:[3,13,43,42], zepha:[2,8,44,47], zepha_8:[2,6,44,49],
    solon:[2,3,43,52], solon_8:[2,4,43,51], nuera:[2,10,42,45], nuera_8:[1,7,42,48],
    kurogane:[6,4,38,51], kurogane_8:[6,5,38,50], renji:[6,3,58,51], renji_8:[1,4,67,50],
    kaito:[7,2,58,52], kaito_8:[1,3,69,51], sorato:[6,3,61,51], sorato_8:[1,4,69,50],
    lumina:[6,5,61,49], lumina_8:[1,6,69,48], chloe:[6,1,61,53], chloe_8:[1,2,66,52],
    gears:[4,4,60,50], gears_8:[1,5,67,49], guren:[5,7,66,48], guren_8:[1,9,78,46],
    marina:[5,7,66,48], marina_8:[1,9,78,46], arashi:[5,3,67,52], arashi_8:[1,5,78,50],
    claire:[5,7,66,48], claire_8:[1,9,78,46], kagerou:[5,3,67,52], kagerou_8:[1,5,78,50],
    todoroki:[5,7,66,48], todoroki_8:[1,9,78,46], baldo_spring:[7,4,30,51], baldo_spring_8:[7,5,28,50],
    e_slime_fire:[7,19,35,27], e_slime_aqua:[7,19,35,27], e_slime_wind:[7,19,35,27], e_slime_light:[7,19,35,27],
    e_slime_dark:[7,19,35,27], e_slime_neutral:[7,19,35,27], e_blade_fire:[10,4,33,42], e_blade_water:[10,4,33,42],
    e_blade_wind:[10,4,33,42], e_blade_light:[10,4,33,42], e_blade_dark:[10,4,33,42], e_blade_neutral:[10,4,33,42],
    e_drake_fire:[5,4,41,42], e_drake_water:[5,4,41,42], e_drake_wind:[5,4,41,42], e_drake_light:[5,4,41,42],
    e_drake_dark:[5,4,41,42], e_drake_neutral:[5,4,41,42], e_spirit_fire:[10,2,31,44], e_spirit_water:[10,2,31,44],
    e_spirit_wind:[10,2,31,44], e_spirit_light:[10,2,31,44], e_spirit_dark:[10,2,31,44], e_spirit_neutral:[10,2,31,44],
    e_sprite_fire:[10,4,34,42], e_sprite_water:[10,4,34,42], e_sprite_wind:[10,4,34,42], e_sprite_light:[10,4,34,42],
    e_sprite_dark:[10,4,34,42], e_sprite_neutral:[10,4,34,42], e_wolf_fire:[4,6,41,40], e_wolf_water:[4,6,41,40],
    e_wolf_wind:[4,6,41,40], e_wolf_light:[4,6,41,40], e_wolf_dark:[4,6,41,40], e_wolf_neutral:[4,6,41,40],
    e_mech_fire:[12,3,25,43], e_mech_water:[12,3,25,43], e_mech_wind:[12,3,25,43], e_mech_light:[12,3,25,43],
    e_mech_dark:[12,3,25,43], e_mech_neutral:[12,3,25,43], e_bigslime_fire:[6,24,52,38], e_bigslime_water:[6,24,52,38],
    e_bigslime_wind:[6,24,52,38], e_bigslime_light:[6,24,52,38], e_bigslime_dark:[6,24,52,38], e_bigslime_neutral:[6,24,52,38],
    b_basalt:[8,11,85,83], b_basalt_2:[2,9,92,85], b_akagi:[8,2,81,92], b_akagi_2:[2,2,81,92],
    b_haganemaru:[7,3,75,91], b_haganemaru_2:[3,2,74,92], b_fubuki:[7,12,87,82], b_fubuki_2:[2,10,92,84],
    b_rasuha:[21,4,71,90], b_rasuha_2:[7,2,79,92], b_tellus:[14,3,76,91], b_tellus_2:[4,2,80,92],
    b_konoha:[12,3,80,91], b_konoha_2:[4,2,81,92], b_oowada:[3,8,87,86], b_oowada_2:[1,7,90,87],
    b_tomoshi:[3,4,87,90], b_tomoshi_2:[2,2,83,92], b_shirokane:[9,2,82,92], b_shirokane_2:[2,2,90,92],
    b_daigo:[9,4,81,91], b_daigo_2:[1,9,83,86], b_tenryu:[15,4,76,90], b_tenryu_2:[4,2,80,92],
    b_bunbuku:[11,6,81,89], b_bunbuku_2:[1,3,86,92], b_masca:[6,4,82,90], b_masca_2:[2,2,80,92],
    b_tower_seiran:[10,5,100,105], b_tower_seiran_2:[2,4,108,106], b_tower_kanaya:[6,2,97,108], b_tower_kanaya_2:[2,2,94,108],
    b_tower_yomi:[11,2,99,108], b_tower_yomi_2:[6,2,97,108], b_raid_enma:[10,3,100,107], b_raid_enma_2:[2,3,108,107],
    b_raid_wadatsumi:[9,6,100,104], b_raid_wadatsumi_2:[2,6,108,104], b_raid_ookaze:[2,12,108,98], b_raid_ookaze_2:[2,11,108,99],
    b_raid_asahi:[18,2,92,108], b_raid_asahi_2:[4,2,98,108], b_raid_yamigami:[16,2,94,108], b_raid_yamigami_2:[9,2,94,108],
    b_raid_obelisk:[3,2,100,108], b_raid_obelisk_2:[2,2,94,108], b_raid_grangel:[10,42,93,69], b_raid_grangel_2:[9,25,86,86],
    b_as_crysta:[6,6,99,105], b_as_crysta_2:[1,3,98,108], b_as_gantetsu:[6,5,100,102], b_as_gantetsu_2:[1,5,106,102],
    b_as_narashi:[5,22,104,88], b_as_narashi_2:[2,19,108,91]
  };

  var ANIM_BOUNDS = {
    baldo_move:[5,3,32,52], baldo_idle:[6,4,31,51], minato_move:[5,6,30,49], minato_idle:[6,7,29,48],
    koharu_move:[6,2,29,53], koharu_idle:[6,3,29,52], kaede_move:[3,2,36,53], kaede_idle:[4,3,35,52],
    shizuku_move:[4,6,31,49], shizuku_idle:[5,7,30,48], hayate_move:[3,3,32,52], hayate_idle:[4,4,31,51],
    tamamo_move:[3,2,32,53], tamamo_idle:[4,3,31,52], tetsujin_move:[5,3,32,52], tetsujin_idle:[6,4,31,51],
    subaru_move:[6,3,29,52], subaru_idle:[6,4,29,51], sakura_move:[2,6,33,49], sakura_idle:[3,7,32,48],
    nagisa_move:[3,2,35,53], nagisa_idle:[4,3,34,52], rou_move:[5,2,31,53], rou_idle:[6,3,30,52],
    noel_move:[6,2,29,53], noel_idle:[6,3,29,52], akari_move:[4,6,35,49], akari_idle:[5,7,34,48],
    gouki_move:[3,3,32,52], gouki_idle:[4,4,31,51], yuno_move:[5,3,30,52], yuno_idle:[6,4,29,51],
    shion_move:[2,2,37,53], shion_idle:[3,3,36,52], garou_move:[3,3,32,52], garou_idle:[4,4,31,51],
    arte_move:[3,4,38,51], arte_idle:[2,5,37,50], ryuuga_move:[3,1,36,54], ryuuga_idle:[2,2,35,53],
    volt_move:[3,7,40,48], volt_idle:[2,8,39,47], tsubaki_move:[5,2,30,53], tsubaki_idle:[6,3,29,52],
    doran_move:[5,3,32,52], doran_idle:[6,4,31,51], mizuchi_move:[3,2,33,53], mizuchi_idle:[4,3,32,52],
    yakumo_move:[5,3,34,52], yakumo_idle:[6,4,33,51], kaname_move:[5,8,35,47], kaname_idle:[6,9,34,46],
    ibara_move:[3,2,32,53], ibara_idle:[4,3,31,52], souga_move:[1,9,45,46], souga_idle:[1,10,45,45],
    kaiga_move:[2,9,45,46], kaiga_idle:[2,10,45,45], zepha_move:[2,1,44,54], zepha_idle:[2,6,44,49],
    solon_move:[2,1,43,54], solon_idle:[2,3,43,52], nuera_move:[2,6,42,49], nuera_idle:[2,9,42,46],
    kurogane_move:[3,4,41,51], kurogane_idle:[6,4,38,51], renji_move:[2,2,63,52], renji_idle:[6,2,58,52],
    kaito_move:[2,1,68,53], kaito_idle:[6,1,59,53], sorato_move:[1,2,69,52], sorato_idle:[5,2,62,52],
    lumina_move:[1,4,69,50], lumina_idle:[5,4,62,50], chloe_move:[1,1,66,53], chloe_idle:[5,1,62,53],
    gears_move:[2,3,63,51], gears_idle:[4,3,60,51], guren_move:[2,6,77,49], guren_idle:[5,7,66,48],
    marina_move:[2,6,77,49], marina_idle:[5,7,66,48], arashi_move:[2,2,77,53], arashi_idle:[5,3,67,52],
    claire_move:[2,6,77,49], claire_idle:[5,7,66,48], kagerou_move:[2,2,77,53], kagerou_idle:[5,3,67,52],
    todoroki_move:[2,6,77,49], todoroki_idle:[5,7,66,48], baldo_spring_move:[5,3,32,52], baldo_spring_idle:[6,4,31,51],
    e_slime_fire_idle:[6,13,37,33], e_slime_aqua_idle:[6,13,37,33], e_slime_wind_idle:[6,13,37,33], e_slime_light_idle:[6,13,37,33],
    e_slime_dark_idle:[6,13,37,33], e_slime_neutral_idle:[6,13,37,33], e_blade_fire_idle:[10,3,33,43], e_blade_water_idle:[10,3,33,43],
    e_blade_wind_idle:[10,3,33,43], e_blade_light_idle:[10,3,33,43], e_blade_dark_idle:[10,3,33,43], e_blade_neutral_idle:[10,3,33,43],
    e_drake_fire_idle:[5,3,41,43], e_drake_water_idle:[5,3,41,43], e_drake_wind_idle:[5,3,41,43], e_drake_light_idle:[5,3,41,43],
    e_drake_dark_idle:[5,3,41,43], e_drake_neutral_idle:[5,3,41,43], e_spirit_fire_idle:[10,1,31,45], e_spirit_water_idle:[10,1,31,45],
    e_spirit_wind_idle:[10,1,31,45], e_spirit_light_idle:[10,1,31,45], e_spirit_dark_idle:[10,1,31,45], e_spirit_neutral_idle:[10,1,31,45],
    e_sprite_fire_idle:[10,1,34,45], e_sprite_water_idle:[10,1,34,45], e_sprite_wind_idle:[10,1,34,45], e_sprite_light_idle:[10,1,34,45],
    e_sprite_dark_idle:[10,1,34,45], e_sprite_neutral_idle:[10,1,34,45], e_wolf_fire_idle:[4,5,41,41], e_wolf_water_idle:[4,5,41,41],
    e_wolf_wind_idle:[4,5,41,41], e_wolf_light_idle:[4,5,41,41], e_wolf_dark_idle:[4,5,41,41], e_wolf_neutral_idle:[4,5,41,41],
    e_mech_fire_idle:[12,3,27,43], e_mech_water_idle:[12,3,27,43], e_mech_wind_idle:[12,3,27,43], e_mech_light_idle:[12,3,27,43],
    e_mech_dark_idle:[12,3,27,43], e_mech_neutral_idle:[12,3,27,43], e_bigslime_fire_idle:[5,18,55,44], e_bigslime_water_idle:[5,18,55,44],
    e_bigslime_wind_idle:[5,18,55,44], e_bigslime_light_idle:[5,18,55,44], e_bigslime_dark_idle:[5,18,55,44], e_bigslime_neutral_idle:[5,18,55,44],
    b_basalt_idle:[8,11,86,83], b_basalt_all:[2,9,92,85], b_akagi_idle:[8,2,83,92], b_akagi_all:[2,2,89,92],
    b_haganemaru_idle:[7,3,77,91], b_haganemaru_all:[3,2,81,92], b_fubuki_idle:[7,12,87,82], b_fubuki_all:[2,10,92,84],
    b_rasuha_idle:[21,4,73,90], b_rasuha_all:[7,2,87,92], b_tellus_idle:[14,3,78,91], b_tellus_all:[4,2,88,92],
    b_konoha_idle:[12,3,81,91], b_konoha_all:[4,2,89,92], b_oowada_idle:[3,8,87,86], b_oowada_all:[1,7,90,87],
    b_tomoshi_idle:[3,4,89,90], b_tomoshi_all:[2,2,90,92], b_shirokane_idle:[9,2,82,92], b_shirokane_all:[2,2,90,92],
    b_daigo_idle:[9,4,83,91], b_daigo_all:[1,4,91,91], b_tenryu_idle:[15,4,77,90], b_tenryu_all:[4,2,88,92],
    b_bunbuku_idle:[11,5,83,90], b_bunbuku_all:[1,3,93,92], b_masca_idle:[6,4,84,90], b_masca_all:[2,2,88,92],
    b_tower_seiran_idle:[10,5,100,105], b_tower_seiran_all:[2,4,108,106], b_tower_kanaya_idle:[6,2,98,108], b_tower_kanaya_all:[2,2,102,108],
    b_tower_yomi_idle:[11,2,99,108], b_tower_yomi_all:[6,2,104,108], b_raid_enma_idle:[10,3,100,107], b_raid_enma_all:[2,3,108,107],
    b_raid_wadatsumi_idle:[9,4,100,106], b_raid_wadatsumi_all:[2,4,108,106], b_raid_ookaze_idle:[2,6,108,104], b_raid_ookaze_all:[2,6,108,104],
    b_raid_asahi_idle:[17,2,93,108], b_raid_asahi_all:[4,2,106,108], b_raid_yamigami_idle:[16,2,94,108], b_raid_yamigami_all:[9,2,101,108],
    b_raid_obelisk_idle:[3,2,102,108], b_raid_obelisk_all:[2,2,103,108], b_raid_grangel_idle:[7,42,99,69], b_raid_grangel_all:[7,25,99,86],
    b_as_crysta_idle:[6,6,101,105], b_as_crysta_all:[1,3,106,108], b_as_gantetsu_idle:[6,3,100,104], b_as_gantetsu_all:[1,3,106,104],
    b_as_narashi_idle:[5,22,104,88], b_as_narashi_all:[2,19,108,91]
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

  function resolveSkinId(heroId, explicitSkin) {
    if (explicitSkin === 'default') return null;
    if (explicitSkin && Object.prototype.hasOwnProperty.call(SKIN_ROW, explicitSkin)) return explicitSkin;
    if (explicitSkin === undefined && IKAI.STATE && IKAI.STATE.getHeroSkin) {
      var eq = IKAI.STATE.getHeroSkin(heroId);
      if (eq && eq !== 'default' && Object.prototype.hasOwnProperty.call(SKIN_ROW, eq)) return eq;
    }
    return null;
  }

  function getSpriteRect(kind, id, frame, explicitSkin) {
    var f = frame || 0;
    if (kind === 'hero') {
      var sk = resolveSkinId(id, explicitSkin);
      if (sk) {
        return { img: images.heroes_skins, sx: (f % 10) * 48, sy: SKIN_ROW[sk] * 56, sw: 48, sh: 56, bike: false, car: false, skinId: sk };
      }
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

  function getSpriteBounds(kind, id, frame, explicitSkin) {
    var f = frame || 0;
    var lookupId = id;
    if (kind === 'hero') {
      var sk = resolveSkinId(id, explicitSkin);
      if (sk) lookupId = sk;
    }
    var key = f ? (lookupId + '_' + f) : lookupId;
    var b = SPRITE_BOUNDS[key] || SPRITE_BOUNDS[lookupId];
    if (b) return { x: b[0], y: b[1], w: b[2], h: b[3] };
    var r = getSpriteRect(kind, id, f, explicitSkin);
    return r ? { x: 0, y: 0, w: r.sw, h: r.sh } : { x: 0, y: 0, w: 48, h: 48 };
  }

  function getAnimBounds(kind, id, mode, explicitSkin) {
    var lookupId = id;
    if (kind === 'hero') {
      var sk = resolveSkinId(id, explicitSkin);
      if (sk) lookupId = sk;
    }
    var m = (mode === 'move') ? 'move' : (mode === 'all' ? 'all' : 'idle');
    var b = ANIM_BOUNDS[lookupId + '_' + m] || ANIM_BOUNDS[lookupId + '_idle'] || SPRITE_BOUNDS[lookupId];
    if (b) return { x: b[0], y: b[1], w: b[2], h: b[3] };
    return getSpriteBounds(kind, id, 0, explicitSkin);
  }

  function getUltVfxRect(heroId, frame) {
    var spec = ULT_VFX[heroId] || ULT_VFX.baldo;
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
    SKIN_ROW: SKIN_ROW,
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
