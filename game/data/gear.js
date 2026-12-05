/* Gear. One item per slot: MainHand, OffHand, Head, Body, Accessory (combatRules.build.equipmentSlots).
   Shape: id: { name, slot, desc, ...effects }
   desc is the flavour text; the numbers are added from the data at load (loadout.js L.statLine, via gear_tiers.js).
   MAIN HAND items carry  weapon: { family, hands, r, c, crit, critFlank, ignoreArmor, spell, element, ranged, hybrid }
     family       sword mace dagger wand handxbow javelin fist axe | greatsword katana maul bow crossbow staff polearm spear instrument
     hands        1 or 2. A two-handed weapon leaves the OffHand slot empty.
     r, c         range (hexes) and AP cost of the basic Attack this weapon gives (Attack costs 2 unless noted)
     crit         crit chance in percent points; critFlank = extra crit when flanking or ambushing from Vanish
     ignoreArmor  percent of the target's armor this weapon's hits ignore (blunt weapons)
     spell        1 = the Attack is a spell: a Magic part, reduced by Resist (and the element's Resist)
     element      fire cold electric holy dark poison nature arcane (spell weapons)
     ranged       1 = counts as a ranged weapon (ranged weapon skills need one)
     hybrid       1 = the Attack is half Physical, half Magic
   The basic Attack is a coefficient times the wielder's stat (combatRules.loadout.attackK); the weapon adds its paBonus / maBonus to that stat.
   OFF HAND items: shields (Guard needs one: guard:1), books, holy relics.
   ARMOR (Head, Body): weight heavy | medium | light with  armor  and  res  in percent (Physical parts meet Armor, elemental parts meet Resist).
   Effect vocabulary shared with passives.js:
     paBonus, maBonus  flat Physical and Magic (decimals are kept; only final damage is rounded)
     statMods  { hp, spd, mv, jump, mana, manaRegen }
     costMods  { move, guard, <abilityId> }   point-cost deltas (floors are in combatRules.build)
     powerMods { <abilityId> | melee | ranged | unarmed | '*' }   flat power added to damaging abilities
     armor, res (percent, general Resist), elemRes { element: percent }, immune [elements], absorb [elements] (uniques and monsters only),
     crit (percent points), guard:1 (lets the wearer Guard)
   Which classes can use which item is decided by the primary class (classes.js equip) and unlocked further by passives (passives.js unlocks).
   Numbers are a first pass: tune freely.
   Tiers 2 to 7 are generated from these items by data/gear_tiers.js (design/gear_tiers.md), which also sets the HP, mana and armor numbers of armor and shields. */
window.GAME_DATA = window.GAME_DATA || {};
window.GAME_DATA.gear = {
  // ---------------- ONE-HANDED WEAPONS ----------------
  iron_sword:  { name: 'Iron Sword',   slot: 'MainHand', desc: 'Balanced blade.',
                 paBonus: 4,
                 weapon: { family: 'sword', hands: 1, r: 1, c: 2, crit: 10 } },
  iron_mace:   { name: 'Iron Mace',    slot: 'MainHand', desc: 'Blunt.',
                 paBonus: 4,
                 weapon: { family: 'mace', hands: 1, r: 1, c: 2, crit: 5, ignoreArmor: 20 } },
  steel_dagger:{ name: 'Iron Dagger', slot: 'MainHand', desc: 'Quick 1-AP stab, deadly from the flank.',
                 paBonus: 2,
                 weapon: { family: 'dagger', hands: 1, r: 1, c: 1, crit: 20, critFlank: 40 } },
  hand_crossbow:{ name: 'Hand Crossbow', slot: 'MainHand', desc: 'Compact ranged weapon.',
                 paBonus: 4,
                 weapon: { family: 'handxbow', hands: 1, r: 3, c: 2, crit: 10, ranged: 1 } },
  javelin:     { name: 'Javelin',      slot: 'MainHand', desc: 'Thrown spear.',
                 paBonus: 3,
                 weapon: { family: 'javelin', hands: 1, r: 3, c: 2, crit: 10, ranged: 1 } },
  wraps:       { name: 'Hand Wraps',   slot: 'MainHand', desc: 'Fist weapon: quick 1-AP strike.',
                 paBonus: 1.5,
                 weapon: { family: 'fist', hands: 1, r: 1, c: 1, crit: 12 } },
  knuckles:    { name: 'Iron Knuckles',slot: 'MainHand', desc: 'Fist weapon: weighted 1-AP strike.',
                 paBonus: 1.5,
                 weapon: { family: 'fist', hands: 1, r: 1, c: 1, crit: 8, ignoreArmor: 10 } },
  claws:       { name: 'Claws',        slot: 'MainHand', desc: 'Fist weapon: 1-AP rake.',
                 paBonus: 1.5,
                 weapon: { family: 'fist', hands: 1, r: 1, c: 1, crit: 20 } },
  wand_fire:   { name: 'Ember Wand',   slot: 'MainHand', desc: 'Spell weapon, fire.',
                 maBonus: 3,
                 weapon: { family: 'wand', hands: 1, r: 3, c: 2, crit: 10, spell: 1, element: 'fire' } },
  wand_cold:   { name: 'Frost Wand',   slot: 'MainHand', desc: 'Spell weapon, cold.',
                 maBonus: 3,
                 weapon: { family: 'wand', hands: 1, r: 3, c: 2, crit: 10, spell: 1, element: 'cold' } },
  wand_storm:  { name: 'Storm Wand',   slot: 'MainHand', desc: 'Spell weapon, electric.',
                 maBonus: 3,
                 weapon: { family: 'wand', hands: 1, r: 3, c: 2, crit: 10, spell: 1, element: 'electric' } },
  wand_arcane: { name: 'Arcane Wand',  slot: 'MainHand', desc: 'Spell weapon, arcane.',
                 maBonus: 3,
                 weapon: { family: 'wand', hands: 1, r: 3, c: 2, crit: 10, spell: 1, element: 'arcane' } },
  wand_holy:   { name: 'Radiant Wand', slot: 'MainHand', desc: 'Spell weapon, holy.',
                 maBonus: 3,
                 weapon: { family: 'wand', hands: 1, r: 3, c: 2, crit: 10, spell: 1, element: 'holy' } },
  wand_shadow: { name: 'Gloom Wand',   slot: 'MainHand', desc: 'Spell weapon, dark.',
                 maBonus: 3,
                 weapon: { family: 'wand', hands: 1, r: 3, c: 2, crit: 10, spell: 1, element: 'dark' } },
  wand_nature: { name: 'Thorn Wand',   slot: 'MainHand', desc: 'Spell weapon, nature.',
                 maBonus: 3,
                 weapon: { family: 'wand', hands: 1, r: 3, c: 2, crit: 10, spell: 1, element: 'nature' } },

  // ---------------- TWO-HANDED WEAPONS ----------------
  greatsword:  { name: 'Greatsword',   slot: 'MainHand', desc: 'Two-handed.',
                 paBonus: 6,
                 weapon: { family: 'greatsword', hands: 2, r: 1, c: 2, crit: 10 } },
  katana:      { name: 'Katana',       slot: 'MainHand', desc: 'Two-handed, keen.',
                 paBonus: 5,
                 weapon: { family: 'katana', hands: 2, r: 1, c: 2, crit: 20 } },
  maul:        { name: 'Iron Maul',    slot: 'MainHand', desc: 'Two-handed blunt.',
                 paBonus: 5.5,
                 weapon: { family: 'maul', hands: 2, r: 1, c: 2, crit: 5, ignoreArmor: 30 } },
  longbow:     { name: 'Longbow',      slot: 'MainHand', desc: 'Two-handed.',
                 paBonus: 2.5,
                 weapon: { family: 'bow', hands: 2, r: 5, c: 2, crit: 10, ranged: 1 } },
  crossbow:    { name: 'Crossbow',     slot: 'MainHand', desc: 'Two-handed bolt thrower.',
                 paBonus: 2.5,
                 weapon: { family: 'crossbow', hands: 2, r: 5, c: 2, crit: 5, ignoreArmor: 5, ranged: 1 } },
  halberd:     { name: 'Halberd',      slot: 'MainHand', desc: 'Two-handed polearm.',
                 paBonus: 5,
                 weapon: { family: 'polearm', hands: 2, r: 2, c: 2, crit: 8 } },
  spear:       { name: 'Spear',        slot: 'MainHand', desc: 'Two-handed.',
                 paBonus: 4.5,
                 weapon: { family: 'spear', hands: 2, r: 2, c: 2, crit: 10 } },
  lute:        { name: 'Lute',         slot: 'MainHand', desc: 'Two-handed instrument.',
                 maBonus: 3.5,
                 weapon: { family: 'instrument', hands: 2, r: 2, c: 2, crit: 10, magic: 1 } },
  staff_fire:  { name: 'Ember Staff',  slot: 'MainHand', desc: 'Two-handed spell weapon, fire.',
                 maBonus: 4,
                 weapon: { family: 'staff', hands: 2, r: 3, c: 2, crit: 10, spell: 1, element: 'fire' } },
  staff_cold:  { name: 'Frost Staff',  slot: 'MainHand', desc: 'Two-handed spell weapon, cold.',
                 maBonus: 4,
                 weapon: { family: 'staff', hands: 2, r: 3, c: 2, crit: 10, spell: 1, element: 'cold' } },
  staff_storm: { name: 'Storm Staff',  slot: 'MainHand', desc: 'Two-handed spell weapon, electric.',
                 maBonus: 4,
                 weapon: { family: 'staff', hands: 2, r: 3, c: 2, crit: 10, spell: 1, element: 'electric' } },
  staff_arcane:{ name: 'Arcane Staff', slot: 'MainHand', desc: 'Two-handed spell weapon, arcane.',
                 maBonus: 4,
                 weapon: { family: 'staff', hands: 2, r: 3, c: 2, crit: 10, spell: 1, element: 'arcane' } },
  staff_holy:  { name: 'Radiant Staff',slot: 'MainHand', desc: 'Two-handed spell weapon, holy.',
                 maBonus: 4,
                 weapon: { family: 'staff', hands: 2, r: 3, c: 2, crit: 10, spell: 1, element: 'holy' } },
  staff_shadow:{ name: 'Gloom Staff',  slot: 'MainHand', desc: 'Two-handed spell weapon, dark.',
                 maBonus: 4,
                 weapon: { family: 'staff', hands: 2, r: 3, c: 2, crit: 10, spell: 1, element: 'dark' } },
  staff_nature:{ name: 'Briar Staff',    slot: 'MainHand', desc: 'Two-handed spell weapon, nature.',
                 maBonus: 4,
                 weapon: { family: 'staff', hands: 2, r: 3, c: 2, crit: 10, spell: 1, element: 'nature' } },

  // ---------------- AXES (raw damage: about 5% over the sword, or over the greatsword beside the two-hander) ----------------
  hand_axe:    { name: 'Iron Hand Axe',  slot: 'MainHand', desc: 'Raw damage.', paBonus: 4.2, weapon: { family: 'axe', hands: 1, r: 1, c: 2, crit: 10 } },
  battle_axe:  { name: 'Iron Battle Axe', slot: 'MainHand', desc: 'Two-handed. Raw damage.', paBonus: 6.3, weapon: { family: 'axe', hands: 2, r: 1, c: 2, crit: 10 } },

  // ---------------- HYBRID WEAPONS: the same total as a pure piece of the tier, half Physical, half Magic. The Attack splits the same way. ----------------
  runeblade: { name: 'Iron Runeblade', slot: 'MainHand', desc: 'A blade cut with runes.', paBonus: 2, maBonus: 2,
                 weapon: { family: 'sword', hands: 1, r: 1, c: 2, crit: 10, hybrid: 1 } },
  scepter: { name: 'Iron Scepter', slot: 'MainHand', desc: 'A blunt rod of office.', paBonus: 2, maBonus: 2,
                 weapon: { family: 'mace', hands: 1, r: 1, c: 2, crit: 5, ignoreArmor: 20, hybrid: 1 } },
  hexblade: { name: 'Iron Hexblade', slot: 'MainHand', desc: 'A quick, crooked knife.', paBonus: 1, maBonus: 1,
                 weapon: { family: 'dagger', hands: 1, r: 1, c: 1, crit: 20, critFlank: 40, hybrid: 1 } },
  talons: { name: 'Iron Talons', slot: 'MainHand', desc: 'Fist weapon: hooked and humming.', paBonus: 0.75, maBonus: 0.75,
                 weapon: { family: 'fist', hands: 1, r: 1, c: 1, crit: 20, hybrid: 1 } },
  stylus: { name: 'Ash Stylus', slot: 'MainHand', desc: 'A writing wand with a point.', paBonus: 1.5, maBonus: 1.5,
                 weapon: { family: 'wand', hands: 1, r: 3, c: 2, crit: 10, ranged: 1, hybrid: 1, element: 'arcane' } },
  warstaff: { name: 'Ash Warstaff', slot: 'MainHand', desc: 'Two-handed, iron-shod.', paBonus: 2, maBonus: 2,
                 weapon: { family: 'staff', hands: 2, r: 3, c: 2, crit: 10, ranged: 1, hybrid: 1, element: 'arcane' } },
  scythe: { name: 'Iron Scythe', slot: 'MainHand', desc: 'Two-handed reaping blade.', paBonus: 2.5, maBonus: 2.5,
                 weapon: { family: 'polearm', hands: 2, r: 2, c: 2, crit: 8, hybrid: 1 } },
  runebow: { name: 'Ash Runebow', slot: 'MainHand', desc: 'Two-handed, strung with a charm.', paBonus: 1.25, maBonus: 1.25,
                 weapon: { family: 'bow', hands: 2, r: 5, c: 2, crit: 10, ranged: 1, hybrid: 1 } },
  bladed_harp: { name: 'Ash Bladed Harp', slot: 'MainHand', desc: 'Two-handed instrument with an edge.', paBonus: 1.75, maBonus: 1.75,
                 weapon: { family: 'instrument', hands: 2, r: 2, c: 2, crit: 10, magic: 1, hybrid: 1 } },
  spirit_dart: { name: 'Iron Spirit Dart', slot: 'MainHand', desc: 'A thrown dart that hunts.', paBonus: 1.5, maBonus: 1.5,
                 weapon: { family: 'javelin', hands: 1, r: 3, c: 2, crit: 10, ranged: 1, hybrid: 1 } },
  trident: { name: 'Iron Trident', slot: 'MainHand', desc: 'Two-handed, three points.', paBonus: 2.25, maBonus: 2.25,
                 weapon: { family: 'spear', hands: 2, r: 2, c: 2, crit: 10, hybrid: 1 } },
  arbalest: { name: 'Ash Arbalest', slot: 'MainHand', desc: 'Two-handed, etched crossbow.', paBonus: 1.25, maBonus: 1.25,
                 weapon: { family: 'crossbow', hands: 2, r: 5, c: 2, crit: 5, ignoreArmor: 5, ranged: 1, hybrid: 1 } },
  runesling: { name: 'Iron Runesling', slot: 'MainHand', desc: 'A hand sling-bow marked with runes.', paBonus: 2, maBonus: 2,
                 weapon: { family: 'handxbow', hands: 1, r: 3, c: 2, crit: 10, ranged: 1, hybrid: 1 } },
  flamberge: { name: 'Iron Flamberge', slot: 'MainHand', desc: 'Two-handed, waved blade.', paBonus: 3, maBonus: 3,
                 weapon: { family: 'greatsword', hands: 2, r: 1, c: 2, crit: 10, hybrid: 1 } },
  tachi: { name: 'Iron Tachi', slot: 'MainHand', desc: 'Two-handed, keen and old.', paBonus: 2.5, maBonus: 2.5,
                 weapon: { family: 'katana', hands: 2, r: 1, c: 2, crit: 20, hybrid: 1 } },
  gavel: { name: 'Iron Gavel', slot: 'MainHand', desc: 'Two-handed blunt judgement.', paBonus: 2.75, maBonus: 2.75,
                 weapon: { family: 'maul', hands: 2, r: 1, c: 2, crit: 5, ignoreArmor: 30, hybrid: 1 } },
  tomahawk: { name: 'Iron Tomahawk', slot: 'MainHand', desc: 'A light axe tied with charms.', paBonus: 2.1, maBonus: 2.1,
                 weapon: { family: 'axe', hands: 1, r: 1, c: 2, crit: 10, hybrid: 1 } },
  labrys: { name: 'Iron Labrys', slot: 'MainHand', desc: 'Two-handed double axe.', paBonus: 3.15, maBonus: 3.15,
                 weapon: { family: 'axe', hands: 2, r: 1, c: 2, crit: 10, hybrid: 1 } },
  battle_codex: { name: 'Linen Battle Codex', slot: 'OffHand', desc: 'Drill notes and war-signs.', paBonus: 0.5, maBonus: 0.5, statMods: { mana: 4 }, offType: 'book' },
  totem:       { name: 'Ash Totem', slot: 'OffHand', desc: 'A carved spirit post, small enough to carry.', paBonus: 0.75, maBonus: 0.75, statMods: { mana: 2 }, offType: 'relic' },

  // ---------------- OFF HANDS ----------------
  buckler:     { name: 'Buckler',      slot: 'OffHand', desc: 'Small shield: lets you Guard, Guard costs 1 less, +2% armor.', guard: 1, armor: 2, costMods: { guard: -1 }, offType: 'shield' },
  round_shield:{ name: 'Round Shield', slot: 'OffHand', desc: 'Lets you Guard. +5% armor.', guard: 1, armor: 5, offType: 'shield' },
  tower_shield:{ name: 'Tower Shield', slot: 'OffHand', desc: 'Lets you Guard. +8% armor, 15% less damage from ranged attacks, -1 Speed.', guard: 1, armor: 8, rangedReduce: 15, statMods: { spd: -1 }, offType: 'shield' },
  spellbook:   { name: 'Spellbook',    slot: 'OffHand', desc: 'Notes in the margins.', maBonus: 1, statMods: { mana: 4 }, offType: 'book' },
  tome_focus:  { name: 'Tome of Focus',slot: 'OffHand', desc: '+8 mana, +3% mana regeneration.', statMods: { mana: 8, manaRegen: 1 }, offType: 'book' },
  holy_relic:  { name: 'Holy Relic',   slot: 'OffHand', desc: 'A saint\'s keepsake.', maBonus: 1.5, statMods: { mana: 2 }, offType: 'relic' },
  warding_totem:{ name: 'Warding Totem', slot: 'OffHand', desc: 'Carved against ill luck.', res: 10, maBonus: 0.8, offType: 'relic' },

  // ---------------- ARMOR ----------------
  // heavy: tanks (high armor, low resistance) / medium: melee and archers (balanced) / light: casters (high resistance, spell and mana bonuses)
  plate_helm:  { name: 'Plate Helm',   slot: 'Head', weight: 'heavy',  desc: 'Heavy. +11% armor, +3% Resist.', armor: 11, res: 3 },
  plate_armor: { name: 'Plate Armor',  slot: 'Body', weight: 'heavy',  desc: 'Heavy. +24% armor, +7% Resist, -1 Speed.', armor: 24, res: 7, statMods: { spd: -1 } },
  chain_coif:  { name: 'Chain Coif',   slot: 'Head', weight: 'medium', desc: 'Medium. +8% armor, +6% Resist.', armor: 8, res: 6 },
  chain_hauberk:{ name: 'Chain Hauberk', slot: 'Body', weight: 'medium', desc: 'Medium. +12% armor, +9% Resist.', armor: 12, res: 9 },
  silk_hood:   { name: 'Linen Hood',    slot: 'Head', weight: 'light',  desc: 'Light. +2% armor, +14% Resist, +2 mana.', armor: 2, res: 14, statMods: { mana: 2 } },
  mystic_robe: { name: 'Mystic Robe',  slot: 'Body', weight: 'light',  desc: 'Light. +3% armor, +21% Resist, +2 mana.', armor: 3, res: 21, statMods: { mana: 2 } },

  // ---------------- ACCESSORIES ----------------
  swift_charm: { name: 'Swift Charm',  slot: 'Accessory', desc: '+1 Speed.', statMods: { spd: 1 }, minTier: 3 },   // one grade; shops and drops only from tier 3
  traveler_boots:{ name: 'Traveler Boots', slot: 'Accessory', desc: '+1 move range.', statMods: { mv: 1 } },
  vigor_ring:  { name: 'Ring of Vigor',slot: 'Accessory', desc: '+5 max HP.', statMods: { hp: 5 } },
  mana_ring:   { name: 'Mana Ring',    slot: 'Accessory', desc: '+8 mana.', statMods: { mana: 8 } },
  siphon_band: { name: 'Siphon Band',  slot: 'Accessory', desc: '+3% mana regeneration.', statMods: { manaRegen: 1 } },
  focus_charm: { name: 'Focus Charm',  slot: 'Accessory', desc: '+6% crit chance.', crit: 6 },
  sage_pendant:{ name: 'Sage Pendant', slot: 'Accessory', desc: '+1 Magic.', maBonus: 1 },
  healer_locket:{ name: "Healer's Locket", slot: 'Accessory', desc: '+1 Magic.', maBonus: 1 },
  warding_amulet:{ name: 'Warding Amulet', slot: 'Accessory', desc: '+6% armor, +6% Resist.', armor: 6, res: 6 },
  ember_ward:  { name: 'Ember Ward',   slot: 'Accessory', desc: '+25% Fire Resist.', elemRes: { fire: 25 } },
  frost_ward:  { name: 'Frost Ward',   slot: 'Accessory', desc: '+25% Cold Resist.', elemRes: { cold: 25 } },
  storm_ward:  { name: 'Storm Ward',   slot: 'Accessory', desc: '+25% Electric Resist.', elemRes: { electric: 25 } },
  // faction tokens, given at an induction (data/faction_quests.js). Not sold anywhere.
  keep_badge:  { name: 'Iron Badge of the Keep', slot: 'Accessory', desc: 'A Sworn Sword\'s badge. +4% armor, +3 max HP.', armor: 4, statMods: { hp: 3 }, token: 'crown' },
  runner_seal: { name: 'Runner\'s Seal', slot: 'Accessory', desc: 'A Syndicate runner\'s brass seal. +4% crit chance, +3 mana.', crit: 4, statMods: { mana: 3 }, token: 'syndicate' },
  ward_seal:   { name: 'Novice\'s Ward-Seal', slot: 'Accessory', desc: 'A Synod novice\'s wax seal. +5% Resist, +0.3 Magic.', res: 5, maBonus: 0.3, token: 'synod' },
  muster_coin: { name: 'Muster Coin', slot: 'Accessory', desc: 'An old army coin, the king\'s face worn smooth. +3 max HP, +3% crit chance.', crit: 3, statMods: { hp: 3 }, token: 'broken_banner' },
  candle_token:{ name: 'Candle-Token', slot: 'Accessory', desc: 'A Hearth-Friend\'s stub of candle. +0.6 Magic, +3% Resist.', maBonus: 0.6, res: 3, token: 'hearthwatch' }
};

// ---- PRICES (gold). First-tier gear only for now; first pass, tune freely. Shops multiply these by faction standing (Friendly 0.9, Allied 0.8) and
// buy back at half price (GAME_SAVE.RULES.shop.sellFraction). Rough scale: a plain weapon about 60, a good one 100 to 120, armor 50 to 180, accessories 60 to 120.
(function () {
  const P = {
    iron_sword: 60, iron_mace: 60, steel_dagger: 50, hand_crossbow: 70, javelin: 55, wraps: 40, knuckles: 55, claws: 60,
    hand_axe: 65, battle_axe: 135, runeblade: 60, scepter: 60, hexblade: 50, talons: 60, stylus: 80, warstaff: 120, scythe: 120, runebow: 130, bladed_harp: 90,
    spirit_dart: 55, trident: 100, arbalest: 130, runesling: 70, flamberge: 130, tachi: 130, gavel: 130, tomahawk: 65, labrys: 135, battle_codex: 70, totem: 80,
    wand_fire: 80, wand_cold: 80, wand_storm: 80, wand_arcane: 80, wand_holy: 80, wand_shadow: 80, wand_nature: 80,
    greatsword: 130, katana: 130, maul: 130, longbow: 130, crossbow: 130, halberd: 120, spear: 100, lute: 90,
    staff_fire: 120, staff_cold: 120, staff_storm: 120, staff_arcane: 120, staff_holy: 120, staff_shadow: 120, staff_nature: 120,
    buckler: 50, round_shield: 75, tower_shield: 110, spellbook: 70, tome_focus: 110, holy_relic: 80, warding_totem: 90,
    chain_coif: 50, chain_hauberk: 90, silk_hood: 55, mystic_robe: 100, plate_helm: 90, plate_armor: 180,
    swift_charm: 290, traveler_boots: 100, vigor_ring: 80, mana_ring: 70, siphon_band: 90, focus_charm: 90, sage_pendant: 100, healer_locket: 90,
    warding_amulet: 110, ember_ward: 60, frost_ward: 60, storm_ward: 60
  };
  const G = window.GAME_DATA.gear;
  for (const id of Object.keys(P)) if (G[id]) G[id].price = P[id];
})();
