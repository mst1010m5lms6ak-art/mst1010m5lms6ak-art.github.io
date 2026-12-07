/* ============================================================================
   sort_filter.js — Mandatory Canonical Sorters & Multi-Axis Filters
   - Characters: Attr → Race → Class → Japanese 五十音 (yomi)
   - Enemies:    Tier (一般 → BOSS) → Attr → Race → Class → 五十音 (yomi)
   - Equips:     Category (一般 → イベント) → Slot (武器→主防具→副防具→装飾品) → dropOrder
   ============================================================================ */
(function () {
  'use strict';

  const IKAI = (window.IKAI = window.IKAI || Object.create(null));

  function cmpJa(a, b) {
    const sa = String(a || '');
    const sb = String(b || '');
    return sa.localeCompare(sb, 'ja');
  }

  function compareCharacters(a, b) {
    const C = IKAI.CONST;
    const dAttr = (C.ATTR_ORDER[a.attr] ?? 99) - (C.ATTR_ORDER[b.attr] ?? 99);
    if (dAttr !== 0) return dAttr;
    const dRace = (C.RACE_ORDER[a.race] ?? 99) - (C.RACE_ORDER[b.race] ?? 99);
    if (dRace !== 0) return dRace;
    const dCls = (C.CLASS_ORDER[a.cls] ?? 99) - (C.CLASS_ORDER[b.cls] ?? 99);
    if (dCls !== 0) return dCls;
    return cmpJa(a.yomi || a.name, b.yomi || b.name);
  }

  function compareEnemies(a, b) {
    const C = IKAI.CONST;
    const dTier = (C.ENEMY_TIER_ORDER[a.tier] ?? 99) - (C.ENEMY_TIER_ORDER[b.tier] ?? 99);
    if (dTier !== 0) return dTier;
    return compareCharacters(a, b);
  }

  function compareEquipDefs(a, b) {
    const C = IKAI.CONST;
    const dCat = (C.EQUIP_CAT_ORDER[a.cat] ?? 99) - (C.EQUIP_CAT_ORDER[b.cat] ?? 99);
    if (dCat !== 0) return dCat;
    const dSlot = (C.SLOT_ORDER[a.slot] ?? 99) - (C.SLOT_ORDER[b.slot] ?? 99);
    if (dSlot !== 0) return dSlot;
    const dDrop = (a.dropOrder ?? 99999) - (b.dropOrder ?? 99999);
    if (dDrop !== 0) return dDrop;
    return cmpJa(a.name, b.name);
  }

  function sortChars(list) {
    return list.slice().sort(compareCharacters);
  }

  function sortEnemies(list) {
    return list.slice().sort(compareEnemies);
  }

  function sortEquipDefs(list) {
    return list.slice().sort(compareEquipDefs);
  }

  function sortInventory(instances) {
    return instances.slice().sort((ia, ib) => {
      const da = IKAI.EQUIP_MAP[ia.defId];
      const db = IKAI.EQUIP_MAP[ib.defId];
      if (!da && !db) return 0;
      if (!da) return 1;
      if (!db) return -1;
      const d = compareEquipDefs(da, db);
      if (d !== 0) return d;
      return (ia.uid || '').localeCompare(ib.uid || '');
    });
  }

  function filterChars(list, f) {
    if (!f) return sortChars(list);
    const out = list.filter((c) => {
      if (f.attr && f.attr !== 'all' && c.attr !== f.attr) return false;
      if (f.race && f.race !== 'all' && c.race !== f.race) return false;
      if (f.cls && f.cls !== 'all' && c.cls !== f.cls) return false;
      if (f.dmgKind && f.dmgKind !== 'all' && c.dmgKind !== f.dmgKind) return false;
      if (f.target3 && f.target3 !== 'all') {
        const t3 = c.skills[2].target;
        const norm = (t3 === 'all' || t3 === 'allyAll') ? 'whole' : t3;
        if (norm !== f.target3) return false;
      }
      if (f.bike && f.bike !== 'all') {
        if (f.bike === 'bike' && !c.isBike) return false;
        if (f.bike === 'foot' && c.isBike) return false;
      }
      return true;
    });
    return sortChars(out);
  }

  function filterInventory(instances, f, equippedSet) {
    const out = instances.filter((inst) => {
      const def = IKAI.EQUIP_MAP[inst.defId];
      if (!def) return false;
      if (f.cat && f.cat !== 'all' && def.cat !== f.cat) return false;
      if (f.slot && f.slot !== 'all' && def.slot !== f.slot) return false;
      if (f.setId && f.setId !== 'all' && def.setId !== f.setId) return false;
      if (f.lock === 'locked' && !inst.locked) return false;
      if (f.lock === 'unlocked' && inst.locked) return false;
      if (f.eq === 'free' && equippedSet && equippedSet.has(inst.uid)) return false;
      if (f.eq === 'equipped' && equippedSet && !equippedSet.has(inst.uid)) return false;
      return true;
    });
    return sortInventory(out);
  }

  IKAI.sort = Object.freeze({
    compareCharacters,
    compareEnemies,
    compareEquipDefs,
    sortChars,
    sortEnemies,
    sortEquipDefs,
    sortInventory,
    filterChars,
    filterInventory,
  });
})();
