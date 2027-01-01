/* Gear tiers (design/gear_tiers_11.md). Ten tiers generated from the tier 1 items in gear.js, no random affixes, and an elemental eleventh tier.
   - Tier 1 is gear.js. Tiers 2 to 10 get the id t<N>_<base> (t2_iron_sword).
   - Weapons are named by weapon type (a ladder of ten names each), armour and off hands by material, accessories by grade.
   - Flat Physical and Magic bonuses and armour and shield HP are the tier 1 value x the gear factor, 1 + (level - 1) / 7 at the tier's first level (x1 to x7.29).
   - Armor or Resist on the main stat follows the table in T.armorGain; the other stat gets half of it. Mana uses the tables below.
   - Hybrid tiers (T.hybrid): the full main stat plus 25% of it in the other stat, and no crit, flank crit or armor ignore. The Attack stays that of the family.
   - Hybrid lines (runeblade, scepter, hexblade, warstaff, runebow, spellcleaver) are their own base items in gear.js and keep the family's perk.
   - Accessories do not follow the ladder: grades at tiers 1, 4, 7 and 10 (Fine, Greater, Grand). Flat Physical, Magic and HP follow the gear factor,
     percentages x1.25 / 1.5 / 1.75, mana the mana pool curve. Faction tokens are not tiered.
   - GAME_DATA.gearTiers: bands, max, tierForLevel, tierItem(id, tier), baseOf(id), pureAt(id, tier), migrate(save), shopCap. GAME_LOADOUT.tierOf(id).
   - Tier 11 (T.elite) is level 50, one item per base and element (t11_<element>_<base>; a wand or staff only in its own element: t11_wand_cold).
     Weapons add elemental damage (20% of their bonus) and the element's signature status; armour and off hands resist it. Accessories have none.
     T.max stays 10: shops, enemy gear and rewards never reach tier 11. It is only found (data/loot.js).
   - Campaign hooks (shop stock by party level and settlement, road traders, reward items) are at the bottom and wait for GAME_CAMPAIGN.
   Numbers are a first pass: tune in T below. */
(function () {
  const D = window.GAME_DATA, G = D && D.gear; if (!G || D.gearTiers) return;
  const list = s => s.split(', ');
  const T = D.gearTiers = {
    max: 10,
    elite: { tier: 11, level: 50, price: 8, armorGain: 6, elemShare: 0.2, resist: { Body: 25, Head: 15, OffHand: 15 },
      mana: { mystic_robe: 12, silk_hood: 6, chain_hauberk: 4, chain_coif: 2, spellbook: 8, tome_focus: 16, holy_relic: 4, battle_codex: 8, totem: 4 },
      elements: ['fire', 'cold', 'electric', 'holy', 'dark', 'poison', 'nature', 'arcane'],
      wood: ['longbow', 'runebow', 'crossbow', 'hand_crossbow', 'lute', 'warstaff'],       // weapons named in wood (with wands and staffs); wraps are cloth, the rest metal
      materials: {
        fire:     { metal: 'Incarnadine', leather: 'Emberhide',       cloth: 'Blazebraid',      wood: 'Emberwood' },
        cold:     { metal: 'Cobalt',      leather: 'Rimehide',        cloth: 'Frostweave',      wood: 'Frostbark' },
        electric: { metal: 'Ohmium',      leather: 'Voltaic Leather', cloth: 'Charged Cloth',   wood: 'Stormheart Wood' },
        holy:     { metal: 'Beryllium',   leather: 'Hallowed Hide',   cloth: 'Celestial Cloth', wood: 'Cloudgrove' },
        dark:     { metal: 'Ebonite',     leather: 'Darkhide',        cloth: 'Ebonweave',       wood: 'Ebonwood' },
        poison:   { metal: 'Blightsteel', leather: 'Tainted Leather', cloth: 'Baneweave',       wood: 'Swampash' },
        nature:   { metal: 'Fey Steel',   leather: 'Thicket Hide',    cloth: 'Vineweave',       wood: 'Entwood' },
        arcane:   { metal: 'Xenium',      leather: 'Mystic Leather',  cloth: 'Aethersilk',      wood: 'Seerwood' }
      } },
    materials: {
      metal:   list('Bronze, Iron, Steel, Silver, Palladium, Orichalcum, Viridium, Mithril, Adamantine, Starmetal'),
      leather: list('Rawhide, Leather, Fine Leather, Thick Leather, Rugged Leather, Savage Leather, Exotic Leather, Primeval Leather, Abyssal Leather, Dragonscale'),
      cloth:   list('Cotton, Linen, Wool, Fur, Silk, Velvet, Shadowsilk, Moonweave, Runecloth, Starweave'),
      wood:    list('Pine, Fir, Hickory, Ash, Hazel, Yew, Rosewood, Redwood, Duskwood, Worldwood')
    },
    ladders: {                                                                // weapon names, tiers 1 to 10
      iron_sword:    list('Shortsword, Scimitar, Sabre, Falchion, Broadsword, Longsword, Gladius, Cutlass, Falcata, Conquest Sword'),
      iron_mace:     list('Club, Spiked Club, Mace, Morningstar, War Hammer, Cudgel, Flanged Mace, Battle Hammer, Devil Star, Scourge'),
      steel_dagger:  list('Knife, Dagger, Dirk, Kris, Poignard, Rondel, Cinquedea, Stiletto, Anelace, Kukri'),
      hand_axe:      list('Hand Axe, Axe, Double Axe, Hatchet, Cleaver, War Axe, Dane Axe, Tomahawk, Naga, Berserker Axe'),
      battle_axe:    list('Wood Axe, Large Axe, Labrys, Battle Axe, Great Axe, Bearded Axe, Gothic Axe, Decapitator, Champion Axe, Feral Axe'),
      greatsword:    list('Two-Handed Sword, Claymore, Flamberge, Greatsword, Espadon, Dacian Falx, Gothic Sword, Zweihander, Executioner Sword, Highland Blade'),
      halberd:       list('Bardiche, Voulge, Scythe, Poleaxe, Halberd, War Scythe, Bill, Partizan, Bec de Corbin, Giant Thresher'),
      maul:          list('Maul, Great Maul, War Club, Gavel, Ogre Maul, Horseman\'s Pick, Dire Mace, Giant Hammer, Cyclops Club, Dire Flail'),
      longbow:       list('Short Bow, Hunter\'s Bow, Long Bow, Composite Bow, Compound Bow, Battle Bow, War Bow, Double Bow, Siege Bow, Gothic Bow'),
      katana:        list('Wakizashi, Ninjato, Uchigatana, Katana, Shirasaya, Nagamaki, Changdao, Tachi, Dotanuki, Kensei Blade'),
      spear:         list('Short Spear, Spear, Boar Spear, Pike, Trident, War Spear, Ranseur, Spetum, Lance, Dragon Lance'),
      javelin:       list('Dart, Javelin, Pilum, Spirit Dart, Angon, Harpoon, War Dart, Soliferrum, Storm Javelin, Sky Piercer'),
      crossbow:      list('Light Crossbow, Crossbow, Arbalest, Latchbow, Cranequin, Windlass Crossbow, Repeater, War Crossbow, Great Crossbow, Ballista'),
      hand_crossbow: list('Hand Crossbow, Pistol Bow, Dart Bow, Slurbow, Bolt Caster, Stinger, Twin Bolter, Quickbolt, Runesling, Nightfall Bow'),
      claws:         list('Claws, Cat Claws, Hook Claws, Talons, Katar, Wrist Blades, War Claws, Raptor Claws, Suwayyah, Dragon Claws'),
      knuckles:      list('Knuckles, Spiked Knuckles, Cestus, Tekko, War Cestus, Iron Fist, Battle Gauntlet, Stone Fist, Ogre Fist, Titan Fist'),
      lute:          list('Lute, Lyre, Mandolin, Rebec, Bladed Harp, Vielle, Theorbo, War Lyre, Siren Harp, Celestial Harp'),
      wand:          list('Wand, Yew Wand, Bone Wand, Grim Wand, Burnt Wand, Stylus, Tomb Wand, Polished Wand, Ghost Wand, Lich Wand'),
      staff:         list('Short Staff, Long Staff, Gnarled Staff, Jo Staff, Gothic Staff, Rune Staff, Elder Staff, Ent Staff, Shillelagh, Archon Staff'),
      scepter:       list('Baton, Rod, Scepter, Censer Rod, Crozier, Jeweled Scepter, Rune Scepter, War Scepter, Regent Scepter, Sovereign Scepter'),
      runeblade:     list('Etched Blade, Sigil Sword, Runeblade, Glyph Sabre, Spellsteel, Mageblade, Aether Edge, Oathrune, Eldritch Blade, Starbound Blade'),
      hexblade:      list('Ritual Knife, Athame, Sacrificial Dirk, Hexblade, Curse Fang, Soul Needle, Gloom Kris, Witchfang, Doom Athame, Nightmare Edge'),
      warstaff:      list('Quarterstaff, Bo Staff, Shod Staff, Warstaff, Ring Staff, Khakkhara, Battle Pillar, Dragon Staff, Titan Staff, World Pillar'),
      runebow:       list('Carved Bow, Sigil Bow, Runebow, Glyph Bow, Spellstring, Mage Bow, Aether Bow, Oathbow, Eldritch Bow, Starfall Bow'),
      spellcleaver:  list('Etched Claymore, Sigil Greatsword, Spellcleaver, Glyph Claymore, Runecleaver, Mage Reaver, Aether Cleaver, Oathcleaver, Eldritch Greatsword, Starcleaver')
    },
    elementWords: { wand: { fire: 'Ember', cold: 'Frost', storm: 'Storm', arcane: 'Arcane', holy: 'Radiant', shadow: 'Gloom', nature: 'Thorn', poison: 'Venom' },
      staff: { fire: 'Ember', cold: 'Frost', storm: 'Storm', arcane: 'Arcane', holy: 'Radiant', shadow: 'Gloom', nature: 'Briar', poison: 'Venom' } },
    hybrid: {                                                                 // hybrid tiers of the families that have no hybrid line: tier -> card text
      hand_axe: { 8: 'A light axe tied with charms.', 9: 'Worked with old marks.' },
      battle_axe: { 3: 'Two-handed double axe.', 7: 'Worked with old marks.' },
      halberd: { 3: 'Two-handed reaping blade.', 8: 'Worked with old marks.' },
      maul: { 4: 'Two-handed blunt judgement.', 7: 'Worked with old marks.' },
      wand: { 3: 'Carved from something that once cast.', 6: 'A writing wand with a point.', 9: 'Worked with old marks.' },
      katana: { 5: 'Worked with old marks.', 8: 'Two-handed, keen and old.' },
      spear: { 5: 'Two-handed, three points.', 8: 'Worked with old marks.' },
      javelin: { 4: 'A thrown dart that hunts.', 8: 'Worked with old marks.' },
      crossbow: { 3: 'Two-handed, etched crossbow.', 7: 'Worked with old marks.' },
      hand_crossbow: { 5: 'Worked with old marks.', 9: 'A hand sling-bow marked with runes.' },
      claws: { 4: 'Fist weapon: hooked and humming.', 9: 'Fist weapon worked with old marks.' },
      knuckles: { 8: 'Fist weapon worked with old marks.' },
      lute: { 5: 'Two-handed instrument with an edge.', 9: 'Two-handed instrument worked with old marks.' }
    },
    hybridShare: 0.25,
    grades: { 1: '', 4: 'Fine', 7: 'Greater', 10: 'Grand' },                // accessories
    gradeMult: { 1: 1, 4: 1.25, 7: 1.5, 10: 1.75 },                          // their percentages
    bands: [1, 5, 10, 15, 20, 25, 30, 35, 40, 45],                            // first level of each tier
    price: [1, 1.4, 1.9, 2.4, 3, 3.8, 4.6, 5.5, 6.7, 8],
    armorGain: [0, 1, 1, 2, 2, 3, 4, 4, 5, 5],                                // armor or Resist added to the main stat, per tier
    // armor tables: main = the stat that takes T.armorGain; hp = tier 1 value (grows by the gear factor); mana = a number per tier
    armor: {
      // HP by weight (user, 2026-12-20): heavy the most, medium HP and a little mana, light low HP and more mana; HP grows with the gear factor, so better armour matters.
      // hpTop (user, 2026-12-25): extra HP on top of that, none at tier 1, rising evenly by the tier's level to this much at tier 10. It gives back at high level the class HP cut that day.
      plate_armor:   { main: 'armor', hp: 15, hpTop: 110 },
      plate_helm:    { main: 'armor', hp: 8, hpTop: 60 },
      chain_hauberk: { main: 'armor', hp: 7, hpTop: 85, mana: [2, 2, 2, 3, 3, 3, 3, 3, 4, 4] },
      chain_coif:    { main: 'armor', hp: 3, hpTop: 40, mana: [1, 1, 1, 1, 1, 1, 2, 2, 2, 2] },
      mystic_robe:   { main: 'res',   hp: 3, hpTop: 70, mana: [5, 6, 6, 7, 8, 8, 9, 10, 10, 11] },
      silk_hood:     { main: 'res',   hp: 1, hpTop: 30, mana: [3, 3, 3, 4, 4, 4, 5, 5, 5, 6] }
    },
    off: {
      buckler:      { main: 'armor', hp: 3 },
      round_shield: { main: 'armor', hp: 4 },
      tower_shield: { main: 'armor', hp: 6 },
      warding_totem:{ main: 'res' },
      spellbook:    { mana: [4, 4, 5, 5, 6, 6, 6, 7, 7, 8] },
      tome_focus:   { mana: [8, 9, 9, 10, 11, 12, 13, 14, 14, 15] },
      holy_relic:   { mana: [2, 2, 2, 3, 3, 3, 3, 3, 4, 4] },
      battle_codex: { mana: [4, 4, 5, 5, 6, 6, 6, 7, 7, 8] },
      totem:        { mana: [2, 2, 2, 3, 3, 3, 3, 3, 4, 4] }
    },
    shopCap: { village: 3, town: 5, market: 7, hall: 7, capital: 10 }        // highest tier a settlement of that type stocks (default 3)
  };
  // Weapons' and off hands' flat Physical and Magic bonuses, and HP on armour and shields, grow with the gear curve at the tier's first level.
  // It is steeper than the level curve of the units (user, 2026-12-05: x8 for gear only).
  const clampTier = t => Math.max(1, Math.min(T.max, t));
  const levelOf = t => t === T.elite.tier ? T.elite.level : T.bands[clampTier(t) - 1];
  T.factor = t => 1 + (levelOf(t) - 1) / D.combatRules.level.gearSpan;
  const poolFactor = t => 1 + (levelOf(t) - 1) / D.combatRules.level.manaSpan;
  const exact = n => Math.round(n * 1000) / 1000;
  const grow = (it, b, f) => ['paBonus', 'maBonus'].forEach(x => { if (b[x]) it[x] = exact(b[x] * f); });
  const clone = o => JSON.parse(JSON.stringify(o));
  const baseIds = Object.keys(G).filter(i => !G[i].mythic);
  const isAcc = it => it.slot === 'Accessory' && !it.token;
  const add = (o, k, n) => { if (n) o[k] = (o[k] || 0) + n; };
  const sm = (it, k, v) => { it.statMods = Object.assign({}, it.statMods); it.statMods[k] = v; };
  const elemental = id => /^(wand|staff)_(.+)$/.exec(id);
  const ladderKey = id => { const m = elemental(id); return m ? m[1] : id; };

  // the item at tier t (a fresh object). t is 1 to 10; accessories use the grade tiers. `pure` skips the hybrid tiers (uniques).
  function scaled(id, t, pure) {
    const b = G[id], it = clone(b), k = t - 1; it.base = id; it.tier = t; delete it.price;
    if (b.weapon) {
      const w = it.weapon;
      grow(it, b, T.factor(t));
      if (w.ignoreArmor) w.ignoreArmor += k;
      if (!pure && (T.hybrid[ladderKey(id)] || {})[t]) {
        const main = it.maBonus && !it.paBonus ? 'maBonus' : 'paBonus', other = main === 'paBonus' ? 'maBonus' : 'paBonus';
        it[other] = exact(it[main] * T.hybridShare); it.hybridTier = 1; w.crit = 0; delete w.critFlank; delete w.ignoreArmor;
        it.flavour = T.hybrid[ladderKey(id)][t];
      }
    } else if (T.armor[id] || T.off[id]) {
      const R = T.armor[id] || T.off[id], top = t === T.elite.tier, g = top ? T.elite.armorGain : T.armorGain[k];
      if (R.main) { const other = R.main === 'armor' ? 'res' : 'armor'; add(it, R.main, g); if (T.armor[id]) add(it, other, Math.floor(g / 2)); }
      if (R.hp) sm(it, 'hp', Math.round(R.hp * T.factor(t) + (R.hpTop || 0) * (levelOf(t) - 1) / (levelOf(T.max) - 1)));
      if (R.mana) sm(it, 'mana', top ? T.elite.mana[id] : R.mana[k]);
      if (T.off[id]) grow(it, b, T.factor(t));
    } else if (isAcc(b) && t > 1) {
      const m = T.gradeMult[t], r = v => Math.round(v * m);
      ['armor', 'res', 'crit'].forEach(x => { if (it[x]) it[x] = r(it[x]); });
      grow(it, b, T.factor(t));
      for (const e in it.elemRes || {}) it.elemRes[e] = r(it.elemRes[e]);
      for (const s in it.statMods || {}) if (s === 'hp') it.statMods[s] = Math.round(it.statMods[s] * T.factor(t)); else if (s === 'mana') it.statMods[s] = Math.round(it.statMods[s] * poolFactor(t));
    }
    return it;
  }
  // the item card text: the flavour line, then every number, built from the data (loadout.js)
  function describe(it) {
    const LO = window.GAME_LOADOUT, line = LO && LO.statLine ? LO.statLine(it) : '';
    return (it.flavour || '') + (it.flavour && line ? ' ' : '') + line;
  }
  const material = id => {
    if (id === 'wraps') return ['cloth', 'Wraps'];
    if (T.armor[id]) { const w = G[id].weight, head = G[id].slot === 'Head';
      return w === 'heavy' ? ['metal', head ? 'Plate Helm' : 'Plate Armor'] : w === 'medium' ? ['leather', head ? 'Cap' : 'Jerkin'] : ['cloth', head ? 'Hood' : 'Robe']; }
    return { buckler: ['metal', 'Buckler'], round_shield: ['metal', 'Round Shield'], tower_shield: ['metal', 'Tower Shield'], holy_relic: ['metal', 'Holy Relic'],
      spellbook: ['cloth', 'Spellbook'], tome_focus: ['cloth', 'Tome of Focus'], battle_codex: ['cloth', 'Battle Codex'], warding_totem: ['wood', 'Warding Totem'], totem: ['wood', 'Totem'] }[id];
  };
  const baseName = {};
  const nameOf = (id, t) => {
    if (isAcc(G[id])) return t === 1 ? baseName[id] : T.grades[t] + ' ' + baseName[id];
    const m = material(id); if (m) return T.materials[m[0]][t - 1] + ' ' + m[1];
    const e = elemental(id); if (e) return T.elementWords[e[1]][e[2]] + ' ' + T.ladders[e[1]][t - 1];
    return T.ladders[id] ? T.ladders[id][t - 1] : baseName[id];
  };
  const priceOf = (b, t) => Math.round(b.price * T.price[t - 1] / 5) * 5;

  // ---- build: tiers 2 to 10 from the gear.js items, then the tier 1 names and numbers ----
  const made = {}, pristine = {};
  // tier 1 weapons and armour keep gear.js's flavour text and get their numbers from the data; accessories keep their own text (swapped number by number below)
  baseIds.forEach(id => { const b = G[id]; if (b.token || !(b.weapon || T.armor[id] || T.off[id] || isAcc(b))) return; b.tier = 1; b.base = id; baseName[id] = b.name;
    if (T.armor[id] || T.off[id]) { const s1 = scaled(id, 1); ['armor', 'res', 'statMods'].forEach(x => { if (s1[x] !== undefined) b[x] = s1[x]; }); }
    if (!isAcc(b)) { b.flavour = b.weapon || b.slot === 'OffHand' && b.offType !== 'shield' ? b.desc : ''; if (b.offType === 'shield') b.flavour = ''; if (b.weight) b.flavour = ''; b.name = nameOf(id, 1); b.desc = describe(b); } made[id] = true; });
  baseIds.forEach(id => { if (!made[id]) return; const b = G[id]; pristine[id] = true;
    for (let t = 2; t <= T.max; t++) {
      if (isAcc(b) && (b.minTier || !(t in T.grades))) continue;   // an item with a minTier has no higher grades
      const it = scaled(id, t); it.name = nameOf(id, t); it.price = priceOf(b, t); if (!isAcc(b)) it.desc = describe(it); G['t' + t + '_' + id] = it;
    }
  });
  // accessory descriptions: swap each number in the base text for the scaled one
  Object.keys(G).forEach(id => { const it = G[id]; if (!(it.tier > 1 && isAcc(it))) return; const b = G[it.base]; let d = b.desc;
    if (it.statMods && it.statMods.hp !== undefined && b.statMods) d = d.replace(/\+\d+ max HP/, '+' + it.statMods.hp + ' max HP');
    if (it.statMods && it.statMods.mana !== undefined && b.statMods && b.statMods.mana) d = d.replace(/\+\d+ mana(?! reg)/, '+' + it.statMods.mana + ' mana');
    if (it.crit) d = d.replace(/\+\d+% crit/, '+' + it.crit + '% crit');
    if (it.maBonus) d = d.replace(/\+[\d.]+ Magic/, '+' + (Math.round(it.maBonus * 10) / 10) + ' Magic');
    if (it.armor) d = d.replace(/\+\d+% armor/, '+' + it.armor + '% armor'); if (it.res) d = d.replace(/\+\d+% Resist/, '+' + it.res + '% Resist');
    for (const e in it.elemRes || {}) d = d.replace(/\+\d+% (\w+) Resist/, '+' + it.elemRes[e] + '% $1 Resist'); it.desc = d; });

  // ---- tier 11: the elemental pieces, found only ----
  const E = T.elite, matOf = id => { const m = material(id); if (m) return m[0]; return elemental(id) || E.wood.includes(id) ? 'wood' : 'metal'; };
  const WAND_ELEMENT = { storm: 'electric', shadow: 'dark' };
  T.eliteIds = [];
  baseIds.forEach(id => { if (!made[id] || isAcc(G[id])) return; const b = G[id], own = elemental(id);
    (own ? [WAND_ELEMENT[own[2]] || own[2]] : E.elements).forEach(el => {
      const it = scaled(id, E.tier, true), word = E.materials[el][matOf(id)], m = material(id);
      it.element = el; it.price = Math.round(b.price * E.price / 5) * 5;
      it.name = word + ' ' + (m ? m[1] : T.ladders[own ? own[1] : id][T.max - 1]);
      if (it.weapon) it.weapon.elem = { element: el, power: exact(E.elemShare * Math.max(it.paBonus || 0, it.maBonus || 0)) };
      else { it.elemRes = Object.assign({}, it.elemRes); add(it.elemRes, el, E.resist[it.slot]); }
      it.desc = describe(it);
      const key = own ? 't11_' + id : 't11_' + el + '_' + id; G[key] = it; T.eliteIds.push(key);
    });
  });

  // every tiered weapon needs its Attack ability (loadout.js registered only the tier 1 weapons when it loaded)
  if (window.GAME_LOADOUT && window.GAME_LOADOUT.registerAttacks) window.GAME_LOADOUT.registerAttacks();

  // ---- helpers ----
  T.baseOf = id => (G[id] && G[id].base) || id;
  // false while an item with a minTier is still out of reach of this tier (shops and drops)
  T.reached = (id, t) => !(G[T.baseOf(id)] && G[T.baseOf(id)].minTier > t);
  T.pureAt = (id, t) => { if (!pristine[id]) return null; const it = scaled(id, t, true); if (!isAcc(it)) it.desc = describe(it); return it; };
  T.tierForLevel = lv => { let t = 1; T.bands.forEach((b, i) => { if (lv >= b) t = i + 1; }); return t; };
  T.tierOfItem = id => (G[id] && G[id].tier) || 1;
  T.tierItem = function (id, t) {
    const b = T.baseOf(id), it = G[b]; if (!it || it.token || !it.tier) return id; t = clampTier(t);
    if (isAcc(it)) { let g = 1; [4, 7, 10].forEach(x => { if (t >= x) g = x; }); t = g; }
    const out = t === 1 ? b : 't' + t + '_' + b; return G[out] ? out : id;
  };
  T.tierGear = (gear, t) => { const o = {}; for (const sl in gear || {}) o[sl] = T.tierItem(gear[sl], t); return o; };
  const LO = window.GAME_LOADOUT;
  if (LO) {
    LO.tierOf = T.tierOfItem;
    // lists that offer every item of a slot (the skirmish builder) show tier 1 only; the stash and shops use ids directly
    if (LO.itemsFor && !LO._tiersWrapped) { LO._tiersWrapped = true; const f = LO.itemsFor; LO.itemsFor = function () { return f.apply(this, arguments).filter(id => !(G[id].tier > 1)); }; }
  }

  // ---- saves from the seven material tiers (before design/gear_tiers_11.md) ----
  const OLD_TIER = [1, 2, 4, 5, 6, 8, 10], OLD_GRADE = { 3: 4, 5: 7, 7: 10 };
  // the 50/50 base weapons that are now names inside their family's ladder (flamberge's line is the Spellcleaver)
  const GONE = { talons: 'claws', stylus: 'wand_arcane', scythe: 'halberd', bladed_harp: 'lute', spirit_dart: 'javelin', trident: 'spear', arbalest: 'crossbow',
    runesling: 'hand_crossbow', flamberge: 'spellcleaver', tachi: 'katana', gavel: 'maul', tomahawk: 'hand_axe', labrys: 'battle_axe' };
  T.migrateId = function (id) {
    const m = /^(?:t([2-7])_)?(.+)$/.exec(String(id)); if (!m) return id;
    const old = m[1] ? +m[1] : 1, base = GONE[m[2]] || m[2];
    if (!G[base] || !G[base].tier) return id;
    if (G[base].minTier) return base;
    const t = isAcc(G[base]) ? (OLD_GRADE[old] || 1) : OLD_TIER[old - 1];
    return t === 1 ? base : 't' + t + '_' + base;
  };
  // Renames every item in a save once; st.gearVer marks a save that already uses the ten tiers (the old and new t<N>_ ids overlap).
  T.VERSION = 2;
  T.migrate = function (st) {
    if (st.gearVer === T.VERSION) return false;
    let changed = false;
    const swap = v => { const n = T.migrateId(v); if (n !== v) changed = true; return n; };
    const gear = g => { for (const sl in g || {}) if (g[sl]) g[sl] = swap(g[sl]); };
    const items = st.inventory && st.inventory.items;
    if (items) { const out = {}; for (const k in items) { const n = swap(k); out[n] = (out[n] || 0) + (Number(items[k]) || 0); } st.inventory.items = out; }
    for (const u of Array.isArray(st.roster) ? st.roster : []) if (u) gear(u.gear);
    // anything else that holds a tiered id (a pending road fight, a saved reward): only the unmistakable t<N>_ ids
    const walk = o => { if (!o || typeof o !== 'object') return; for (const k of Object.keys(o)) { if (o === st && (k === 'inventory' || k === 'roster')) continue;
      let v = o[k]; if (typeof v === 'string' && /^t[2-7]_/.test(v)) o[k] = swap(v); else walk(v);
      if (/^t[2-7]_/.test(k) && G[k]) { const n = swap(k); if (n !== k) { const x = o[k]; delete o[k]; o[n] = x; } } } };
    walk(st);
    st.gearVer = T.VERSION; return changed;
  };

  // ---- campaign hooks: shops, road traders, rewards ----
  function hooks() {
    const C = window.GAME_CAMPAIGN; if (!C || !C.nodeServices || C.GEAR_TIERS) return false; C.GEAR_TIERS = true;
    const hsh = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
    const topLevel = st => Math.max(1, ...(st.party || []).map(id => ((st.roster || []).find(u => u.id === id) || {}).level || 1));
    // a shop without a style (the arena stall) only. The top tier it stocks: the party's level band, capped by the size of the settlement, one more at Friendly or Allied standing
    C.shopTier = function (st, nodeId, standing) {
      const n = C.NODES[nodeId] || {}, cap = T.shopCap[n.type] || 3, t = Math.min(T.tierForLevel(topLevel(st)), cap) + (standing === 'friendly' || standing === 'allied' ? 1 : 0);
      return clampTier(t);
    };
    // each item in a stock is sold at the top tier or one below
    C.promoteStock = (stock, top, seed) => stock.map(id => T.tierItem(id, top - (hsh(seed + '|' + id) % 2 ? 1 : 0)));
    const ns = C.nodeServices;
    C.nodeServices = function (st, id) {
      const sv = ns.apply(this, arguments); if (sv && sv.shop) { 
        const styled = C.shopLevel && (C.NODES[id] || {}).shopStyles, band = T.tierForLevel(topLevel(st));
        if (styled) {   // a smith, an outfitter or an arcanum: the whole line at the tier unlocked for it (data/shop_unlocks.js)
          const at = i => C.shopLevel(st, id, C.shopStyleAt(id, i)); sv.shop.stock = sv.shop.stock.filter(i => T.reached(i, at(i))).map(i => T.tierItem(i, at(i))); sv.shop.topTier = Math.max(...styled.map(s => C.shopLevel(st, id, s))); return sv; }
        const top = C.shopTier(st, id, sv.tier); sv.shop.stock = sv.shop.stock.filter(i => T.reached(i, band)); if (sv.shop.notes) sv.shop.notes = sv.shop.notes.filter(n => T.reached(n.out || n.pedlar, band)); sv.shop.stock = C.promoteStock(sv.shop.stock, top, id + '|' + Math.floor(st.world.day / 4)); sv.shop.topTier = top; }
      return sv;
    };
    // reward items take the tier of the fight's level band; a dungeon's last floor is one above
    C.rewardTier = function (encId, lv) {
      let t = T.tierForLevel(lv || 1); const m = /^(dg_.+)_(\d+)$/.exec(encId || '');
      if (m) { const last = Math.max(...Object.keys(C.ENCOUNTERS).map(k => { const x = new RegExp('^' + m[1] + '_(\\d+)$').exec(k); return x ? +x[1] : 0; })); if (+m[2] === last && t > 1) t = Math.min(T.max, t + 1); }
      return t;
    };
    return true;
  }
  if (!hooks() && typeof setTimeout === 'function') { let n = 0; (function wait() { if (hooks()) return; if (++n < 400) setTimeout(wait, 25); })(); }
})();
