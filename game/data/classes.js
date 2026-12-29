/* Playable and summoned classes.
   Keys:
   name       display name
   command    secondary-slot label
   g          glyph shown on board / portraits
   role       tank | melee | ranged | healer | caster | support | entry | summon
   requires   class ids that must be MASTERED (every skill learned) before this class can be learned: entry classes need none, Tier 2 needs 1-2 entry classes, Tier 3 needs 2 Tier 2 classes (each Tier 2 class is used by exactly 2 Tier 3 classes; see tests/t30.js)
   tier       1 = entry, 2 = tier 2, 3 = tier 3 (balance target: entry lowest, tier 3 highest)
   hp         base max HP
   pa, ma     level-1 Physical and Magic (design/pa_ma_redesign.md); gear and passives add flat paBonus / maBonus
   wild       wild creatures only: how strong this kind is for its level, against combatRules.level.wild (1 = as the curve says; tuned so a party wins about 75%)
   attackK    creatures and summons only: their own basic Attack coefficient (classes use their weapon's, combatRules.loadout.attackK)
   spd        turn-meter gain per tick
   mv         hexes per standard Move (2 AP)
   jump       max terrain height delta per step
   guard      AP cost to Guard (0 = free, null = cannot Guard)
   ab         array of ability IDs from data/abilities.js
   arch       caster | hybrid | martial  (sets the mana pool: combatRules.loadout.mana.pools; a class's own `pool` replaces it)
   jpScale    multiplies the JP cost of each of its skills (class overhaul phase 5: more skills, the same total to master)
   equip      { weapons: [families], offhand: [shield|book|relic], armor: [heavy|medium|light] } what this class may equip as PRIMARY (passives can unlock more); only: [families] = no other weapon, whatever passives say; oneHand: [families] = one-handed pieces of these only
   gear       default loadout { MainHand, OffHand, Head, Body } (item ids from gear.js); the game's presets and the simulator's default build
   innate     passive ids this class always has when it is the PRIMARY (they do not use a passive slot)
   selectable true for player/sim roster, false for summons
   signature  brief tactical summary
*/
window.GAME_DATA = window.GAME_DATA || {};
window.GAME_DATA.classes = {
  // ---- TIER 1: ENTRY CLASSES (4 abilities each) ----
  squire: {
    name: 'Squire', command: 'Basics', g: 'Sq', role: 'entry', tier: 1,
    hp: 48, pa: 11, ma: 2, spd: 8, mv: 3, jump: 1, guard: 1,
    ab: ['slash', 'brace', 'rally', 'stone_toss', 'shield_bash', 'second_wind', 'cover_me'], jpScale: 0.85,
    arch: 'martial',
    equip: { weapons: ['sword', 'mace', 'spear'], offhand: ['shield'], armor: ['medium'] },
    gear: { MainHand: 'iron_sword', OffHand: 'round_shield', Head: 'chain_coif', Body: 'chain_hauberk' },
    selectable: true,
    signature: 'Balanced frontline trainee with shield bracing, ally speed rallies, and ranged pebble staggers.'
  },
  scout: {
    name: 'Scout', command: 'Skirmish', g: 'Sc', role: 'entry', tier: 1,
    hp: 27, pa: 8, ma: 3, spd: 10, mv: 4, jump: 2, guard: 1,
    ab: ['quickstep', 'shortbow', 'expose', 'pocket_sand', 'hit_and_fade', 'mark_prey', 'read_ground'], jpScale: 0.88,
    arch: 'martial',
    equip: { weapons: ['dagger', 'bow', 'handxbow', 'javelin', 'axe'], oneHand: ['axe'], offhand: [], armor: ['medium', 'light'] },
    gear: { MainHand: 'longbow', Head: 'chain_coif', Body: 'chain_hauberk' },
    selectable: true,
    signature: 'Agile flanker using 1-AP dashes, blind/wither sand, and bow staggers.'
  },
  acolyte: {
    name: 'Acolyte', command: 'Prayer', g: 'Ac', role: 'entry', tier: 1,
    hp: 40, pa: 3, ma: 12, spd: 8, mv: 3, jump: 1, guard: 1,
    ab: ['spirit_spark', 'salve', 'ward_light', 'chant', 'radiant_bolt', 'soothing_circle', 'vigil'], jpScale: 0.85,
    arch: 'caster',
    equip: { weapons: ['mace', 'staff', 'wand'], offhand: ['relic', 'book'], armor: ['light'] },
    gear: { MainHand: 'iron_mace', OffHand: 'holy_relic', Head: 'silk_hood', Body: 'mystic_robe' },
    selectable: true,
    signature: 'Support initiate blending direct salves, light wards, and haste chants.'
  },
  apprentice: {
    name: 'Apprentice', command: 'Cantrips', g: 'Ap', role: 'entry', tier: 1,
    hp: 28, pa: 2, ma: 11, spd: 9, mv: 3, jump: 1, guard: 1,
    ab: ['spark', 'ember', 'chill', 'quick_cast', 'frost_nova', 'flash_step', 'wild_spark'], jpScale: 0.83,
    arch: 'caster',
    equip: { weapons: ['wand', 'staff', 'dagger'], offhand: ['book'], armor: ['light'] },
    gear: { MainHand: 'wand_fire', OffHand: 'spellbook', Head: 'silk_hood', Body: 'mystic_robe' },
    selectable: true,
    signature: 'Fast-casting novice chaining cheap elemental sparks, burns, and self-haste.'
  },

  // ---- TIER 2: TANKS (6 abilities each) ----
  warrior: {
    name: 'Warrior', command: 'Warfare', g: 'Wa', role: 'tank', tier: 2, requires: ['squire'],
    hp: 49, pa: 13, ma: 3, spd: 8, mv: 3, jump: 1, guard: 0,
    ab: ['pommel', 'riposte_stance', 'cleave', 'shield_charge', 'breaker_stance', 'step_in', 'vanguard_stance', 'execute', 'shatter', 'break_line'], jpScale: 0.82,
    arch: 'martial',
    equip: { weapons: ['sword', 'mace', 'greatsword', 'maul', 'spear', 'polearm', 'javelin', 'axe'], offhand: ['shield'], armor: ['heavy', 'medium'] },
    gear: { MainHand: 'iron_sword', OffHand: 'round_shield', Head: 'plate_helm', Body: 'plate_armor' },
    selectable: true,
    signature: 'Front-line fighter who switches stances: Riposte, Breaker and Vanguard, with armor-cracking strikes and a piercing finisher.'
  },
  sentinel: {
    // the id stays `sentinel` (saves, sprites, scenes and enemy lists use it); the class overhaul made it the Rune Guard (design/rune_guard.md)
    name: 'Rune Guard', command: 'Runes', g: 'Rg', role: 'tank', tier: 2, requires: ['squire', 'apprentice'],
    hp: 55, pa: 4, ma: 12, spd: 8, mv: 4, jump: 1, guard: 1,
    ab: ['rune_strike', 'fire_rune', 'frost_rune', 'storm_rune', 'ward_rune', 'retrace', 'challenge_glyph', 'undertow', 'grounding', 'draw_out'],
    arch: 'hybrid',
    equip: { weapons: ['sword', 'mace', 'axe'], offhand: ['shield'], armor: ['heavy', 'medium'] },
    gear: { MainHand: 'iron_sword', OffHand: 'round_shield', Head: 'plate_helm', Body: 'plate_armor' },
    selectable: true,
    signature: 'Armored spellblade: runes of fire, frost, storm and warding shield him while he holds them, and one Rune Strike releases them all.'
  },
  bulwark: {
    name: 'Bulwark', command: 'Bastion', g: 'Bu', role: 'tank', tier: 2, requires: ['squire', 'acolyte'],
    hp: 48, pa: 12, ma: 3, spd: 8, mv: 4, jump: 1, guard: 1,
    ab: ['slam', 'fortify', 'rampart_strike', 'hold', 'phalanx', 'crushing', 'battering_charge', 'bastion_call', 'plant_shield', 'none_shall_pass'], jpScale: 0.79,
    arch: 'martial',
    equip: { weapons: ['sword', 'mace', 'maul', 'greatsword', 'polearm', 'spear', 'javelin', 'axe'], offhand: ['shield'], armor: ['heavy'] },
    gear: { MainHand: 'iron_mace', OffHand: 'tower_shield', Head: 'plate_helm', Body: 'plate_armor' },
    selectable: true,
    signature: 'Immovable juggernaut: walls off ground, strikes foes that slip its zone, and hammers harder the more shield it carries.'
  },

  // ---- TIER 2: MELEE (6 abilities each) ----
  rogue: {
    name: 'Rogue', command: 'Subtlety', g: 'Ro', role: 'melee', tier: 2, requires: ['scout', 'apprentice'],
    hp: 28, pa: 9, ma: 2, spd: 11, mv: 4, jump: 2, guard: 1,
    ab: ['backstab', 'slip', 'poison_coat', 'cheap_shot', 'vanish', 'fan_knives', 'sapping_coat', 'dazing_coat', 'lift', 'smoke_pot'], jpScale: 0.82,
    arch: 'martial',
    equip: { weapons: ['dagger', 'handxbow'], offhand: ['shield'], armor: ['medium', 'light'] },
    gear: { MainHand: 'steel_dagger', OffHand: 'buckler', Head: 'chain_coif', Body: 'chain_hauberk' },
    selectable: true,
    signature: 'Stealth trickster: slips out of sight, coats the blade in poison or worse, and strikes from behind.'
  },
  monk: {
    name: 'Monk', command: 'Martial', g: 'Mo', role: 'melee', tier: 2, requires: ['scout', 'acolyte'],
    hp: 37, pa: 11, ma: 5, spd: 11, mv: 4, jump: 2, guard: 1,
    ab: ['palm', 'wind_step', 'chakra', 'tiger_pounce', 'chi_wave', 'force_palm', 'flurry', 'whirlwind_kick', 'mantis_stance', 'willow_stance'], jpScale: 0.82,
    arch: 'martial',
    equip: { weapons: ['fist'], only: ['fist'], offhand: [], armor: ['medium', 'light'] },
    gear: { MainHand: 'wraps', Head: 'chain_coif', Body: 'chain_hauberk' },
    innate: ['martial_arts'],
    selectable: true,
    signature: 'Martial artist who builds Flow with varied openers, then spends it all in a finisher.'
  },
  berserker: {
    name: 'Berserker', command: 'Frenzy', g: 'Be', role: 'melee', tier: 2, requires: ['squire', 'scout'], painK: 0.08, painMove: 1, innateRage: 1,   // Pain Is Power: each debuff on himself adds 8% of Physical as damage, and any debuff at all gives +1 Move (user, 2026-12-27). Innate Rage: every hit taken adds a stack
    hp: 36, pa: 11, ma: 2, spd: 9, mv: 3, jump: 1, guard: null,
    ab: ['axe', 'reckless_stance', 'open_vein', 'reckless', 'rending', 'hemorrhage', 'exsanguinate', 'reaving_charge', 'come_on_then', 'not_yet'], jpScale: 0.79,
    arch: 'martial',
    equip: { weapons: ['sword', 'mace', 'greatsword', 'maul', 'polearm', 'axe'], offhand: [], armor: ['heavy', 'medium'] },
    gear: { MainHand: 'greatsword', Head: 'chain_coif', Body: 'chain_hauberk' },
    selectable: true,
    signature: 'Cannot Guard. Every hit taken feeds Rage (more when Bloodied). Pays in blood for power, bleeds foes and drinks it back.'
  },

  // ---- TIER 2: RANGED (6 abilities each) ----
  archer: {
    name: 'Archer', command: 'Archery', g: 'Ar', role: 'ranged', tier: 2, requires: ['scout'],
    hp: 20, pa: 8, ma: 2, spd: 10, mv: 3, jump: 1, guard: 1,
    ab: ['rapid_fire', 'quiver', 'arcing_shot', 'ricochet', 'parting_shot', 'volley', 'covering_fire', 'rain_mark', 'arrow_storm', 'pincushion'], jpScale: 0.89,
    arch: 'martial',
    equip: { weapons: ['bow', 'crossbow', 'handxbow', 'dagger'], offhand: [], armor: ['medium', 'light'] },
    gear: { MainHand: 'longbow', Head: 'chain_coif', Body: 'chain_hauberk' },
    selectable: true,
    signature: 'Master of volume: picks arrows for the moment, fills the sky, and decides where foes can safely walk.'
  },
  marksman: {
    name: 'Marksman', command: 'Sharpshoot', g: 'Ma', role: 'ranged', tier: 2, requires: ['squire', 'scout'],
    hp: 22, pa: 10, ma: 2, spd: 9, mv: 3, jump: 1, guard: 1,
    ab: ['disrupting_round', 'steady_aim', 'pierce_shot', 'warning_shot', 'relocate', 'exit_wound', 'explosive', 'silencing_bolt', 'snipe', 'weak_point'], jpScale: 0.9,
    arch: 'martial',
    equip: { weapons: ['crossbow', 'handxbow', 'bow', 'dagger'], offhand: ['shield'], armor: ['medium', 'heavy'] },
    gear: { MainHand: 'crossbow', Head: 'chain_coif', Body: 'chain_hauberk' },
    selectable: true,
    signature: 'Patient sniper: holds still, warns foes off, and makes one shot count.'
  },
  tracker: {
    name: 'Tracker', command: 'Survival', g: 'Tr', role: 'ranged', tier: 2, requires: ['scout', 'apprentice'],
    hp: 30, pa: 11, ma: 3, spd: 10, mv: 4, jump: 2, guard: 1,
    ab: ['hunt_shot', 'pred_mark', 'viper', 'bear_trap', 'caltrops', 'explosive_trap', 'oil_trap', 'drive_prey', 'spring_trap', 'reposition'], jpScale: 0.92,
    arch: 'martial',
    equip: { weapons: ['bow', 'javelin', 'spear', 'dagger', 'handxbow'], offhand: ['shield'], armor: ['medium', 'light'] },
    gear: { MainHand: 'longbow', Head: 'chain_coif', Body: 'chain_hauberk' },
    selectable: true,
    signature: 'Hunter who herds: lays the ground, picks a Quarry and drives it where he wants.'
  },

  // ---- TIER 2: HEALERS (6 abilities each) ----
  cleric: {
    name: 'Cleric', command: 'Devotion', g: 'Cl', role: 'healer', tier: 2, requires: ['acolyte'],
    hp: 38, pa: 4, ma: 14, spd: 8, mv: 3, jump: 1, guard: 1,
    ab: ['mend', 'heal', 'radiant_surge', 'smite', 'holy_nova', 'rise_again', 'circle_mending', 'hallow', 'last_rites', 'martyrs_prayer'], jpScale: 0.81,
    arch: 'caster',
    equip: { weapons: ['mace', 'staff', 'wand'], offhand: ['shield', 'relic', 'book'], armor: ['medium', 'light'] },
    gear: { MainHand: 'iron_mace', OffHand: 'holy_relic', Head: 'silk_hood', Body: 'mystic_robe' },
    selectable: true,
    signature: 'Devout priest of burst restoration: heals grow on the badly hurt, smites earn free heals, and hallowed ground holds the line.'
  },
  druid: {
    name: 'Druid', command: 'Nature', g: 'Dr', role: 'healer', tier: 2, requires: ['scout', 'acolyte'],
    hp: 41, pa: 4, ma: 10, spd: 9, mv: 3, jump: 1, guard: 1,
    ab: ['rejuv', 'wild_growth', 'thorns', 'entangle', 'bloom', 'overgrowth', 'return_to_seed', 'thorn_whip', 'seedling', 'tree_of_life'], jpScale: 0.76,
    arch: 'caster',
    equip: { weapons: ['staff', 'wand', 'mace'], offhand: ['book', 'relic'], armor: ['light', 'medium'] },
    gear: { MainHand: 'staff_nature', Head: 'silk_hood', Body: 'mystic_robe' },
    selectable: true,
    signature: 'Grove keeper of healing over time: stacks regeneration, then blooms it all at once, while rooting foes in thorns.'
  },
  shaman: {
    name: 'Shaman', command: 'Spirits', g: 'Sh', role: 'healer', tier: 2, requires: ['squire', 'acolyte'],
    hp: 27, pa: 3, ma: 8, spd: 9, mv: 3, jump: 1, guard: 1,
    ab: ['spirit_mend', 'warding_chant', 'ward_totem', 'flame_totem', 'tide_totem', 'chain_heal', 'earth_shock', 'call_back_spirit', 'walk_spirits', 'break_totem'], jpScale: 0.81,
    arch: 'caster',
    equip: { weapons: ['staff', 'mace', 'wand'], offhand: ['relic', 'shield', 'book'], armor: ['light', 'medium'] },
    gear: { MainHand: 'wand_nature', OffHand: 'warding_totem', Head: 'silk_hood', Body: 'mystic_robe' },
    selectable: true,
    signature: 'Ancestral mystic of shields: plants a network of totems that wards and heals echo through.'
  },

  // ---- TIER 2: CASTERS & SUPPORT (6 abilities each) ----
  wizard: {
    name: 'Wizard', command: 'Arcana', g: 'Wi', role: 'caster', tier: 2, requires: ['apprentice'],
    hp: 29, pa: 2, ma: 13, spd: 8, mv: 3, jump: 1, guard: 1,
    ab: ['fire', 'ice_blast', 'bolt', 'gravity_well', 'widen', 'reach', 'twin', 'arcane_ward', 'linger', 'skyfall'], jpScale: 0.79,
    arch: 'caster',
    equip: { weapons: ['wand', 'staff', 'dagger'], offhand: ['book'], armor: ['light'] },
    gear: { MainHand: 'staff_storm', Head: 'silk_hood', Body: 'mystic_robe' },
    selectable: true,
    signature: 'Elemental evoker: drags foes into a gravity well, then reshapes bolts of fire, ice and lightning with metamagic.'
  },
  necro: {
    name: 'Necromancer', command: 'Necromancy', g: 'Ne', role: 'caster', tier: 2, requires: ['acolyte', 'apprentice'],
    hp: 24, pa: 3, ma: 11, spd: 8, mv: 3, jump: 1, guard: 1,
    ab: ['drain', 'soul_rend', 'curse', 'skel', 'corpse_burst', 'raise_archer', 'raise_golem', 'dark_pact', 'claim_soul', 'grave_toll'], jpScale: 0.8,
    arch: 'caster',
    equip: { weapons: ['wand', 'staff', 'dagger', 'polearm'], offhand: ['book'], armor: ['light'] },
    gear: { MainHand: 'wand_shadow', OffHand: 'spellbook', Head: 'silk_hood', Body: 'mystic_robe' },
    selectable: true,
    signature: 'Death weaver who spends the fallen: raises minions from corpses, bursts them, and buys time with its own blood.'
  },
  enchanter: {
    name: 'Enchanter', command: 'Enchantment', g: 'En', role: 'caster', tier: 2, requires: ['squire', 'apprentice'],
    hp: 27, pa: 3, ma: 11, spd: 9, mv: 3, jump: 1, guard: 1,
    ab: ['mind_spike', 'flame_enchant', 'frost_enchant', 'storm_enchant', 'clarity', 'mind_fog', 'mass_enchant', 'stasis', 'puppet_string', 'shared_fate'], jpScale: 0.73,
    arch: 'caster',
    equip: { weapons: ['wand', 'staff', 'dagger'], offhand: ['book'], armor: ['light'] },
    gear: { MainHand: 'wand_arcane', OffHand: 'tome_focus', Head: 'silk_hood', Body: 'mystic_robe' },
    selectable: true,
    signature: 'Party buffer who sets allies\' weapons alight with fire, frost or storm, and clouds enemy minds.'
  },
  // Alchemist (design/alchemist_kit.md): five ingredients, any two make a mixture. Mixtures use Magic but are not spells: Silence can't stop them.
  alchemist: {
    name: 'Alchemist', command: 'Mixtures', g: 'Al', role: 'support', tier: 2, requires: ['acolyte', 'apprentice'],
    hp: 32, pa: 4, ma: 11, spd: 9, mv: 3, jump: 1, guard: 1,
    ab: ['mix_bloom', 'mix_salt', 'mix_ember', 'mix_quicksilver', 'mix_nightshade', 'quick_vial', 'concentrate', 'lingering_fumes', 'double_batch', 'revival_salts'], jpScale: 0.8,
    arch: 'caster',
    equip: { weapons: ['wand', 'dagger', 'staff', 'handxbow'], offhand: ['book'], armor: ['light', 'medium'] },
    gear: { MainHand: 'wand_nature', OffHand: 'spellbook', Head: 'silk_hood', Body: 'mystic_robe' },
    selectable: true,
    signature: 'Mixes any two of five ingredients into a flask for the moment: mend, shield, burn, root or silence.'
  },

  // ---- TIER 3: HYBRID MASTER CLASSES (batch 1) ----
  shadowknight: {
    name: 'Shadowknight', command: 'Dread', g: 'Dk', role: 'tank', tier: 3, requires: ['warrior', 'necro'],
    hp: 47, pa: 12, ma: 8, spd: 8, mv: 4, jump: 1, guard: 1,
    ab: ['dark_grip', 'call_wraith', 'clinging_dark', 'dread_gaze', 'soul_leech', 'harm_touch', 'dread_aura', 'dragging_dark', 'chain_dread', 'black_mantle'], jpScale: 0.82,
    arch: 'hybrid',
    equip: { weapons: ['sword', 'greatsword', 'mace', 'maul', 'polearm', 'axe'], offhand: ['shield', 'book'], armor: ['heavy', 'medium'] },
    gear: { MainHand: 'iron_sword', OffHand: 'round_shield', Head: 'plate_helm', Body: 'plate_armor' },
    selectable: true,
    signature: 'Unholy plate reaver pulling foes into melee, rotting them, and bursting the rot with Rupture.'
  },
  shadowmage: {
    name: 'Shadowmage', command: 'Umbra', g: 'Sm', role: 'melee', tier: 3, requires: ['rogue', 'wizard'],
    hp: 34, pa: 9, ma: 8, spd: 9, pool: 26, mv: 4, jump: 2, guard: 1,
    ab: ['arcane_shiv', 'open_rift', 'blink_strike', 'phase_cloak', 'umbral_ambush', 'rift_pulse', 'umbral_snare', 'void_lance', 'trade_shadows', 'shadow_double'], jpScale: 0.81,
    arch: 'hybrid',
    equip: { weapons: ['dagger', 'sword', 'wand'], offhand: ['book'], armor: ['medium', 'light'] },
    gear: { MainHand: 'steel_dagger', OffHand: 'spellbook', Head: 'silk_hood', Body: 'chain_hauberk' },
    selectable: true,
    signature: 'Shadow nightblade who links rifts across the field and spends built-up Charge in dark bursts.'
  },
  warlord: {
    startCommand: 1, name: 'Warlord', command: 'Banner', g: 'Wl', role: 'tank', tier: 3, requires: ['warrior', 'archer'],
    hp: 48, pa: 12, ma: 5, spd: 8, mv: 4, jump: 1, guard: 1,
    ab: ['command_strike', 'hold_order', 'advance', 'strike_order', 'fight_as_one', 'doctrine', 'banner_plant', 'overrun', 'rally_cry', 'hold_charge'], jpScale: 0.9,
    arch: 'hybrid',
    equip: { weapons: ['sword', 'greatsword', 'polearm', 'spear', 'mace', 'axe'], offhand: ['shield'], armor: ['heavy', 'medium'] },
    gear: { MainHand: 'iron_sword', OffHand: 'round_shield', Head: 'plate_helm', Body: 'plate_armor' },
    selectable: true,
    signature: 'Commander who acts through allies: marks a foe, gains Command as they strike it, and spends it on orders.'
  },
  assassin: {
    name: 'Assassin', command: 'Lethality', g: 'As', role: 'melee', tier: 3, requires: ['rogue', 'alchemist'],
    hp: 27, pa: 9, ma: 2, spd: 11, mv: 4, jump: 2, guard: 1,
    ab: ['hidden_blade', 'sign_contract', 'shadowstep', 'eviscerate', 'throwing_knives', 'garrote', 'headshot', 'coup_de_grace', 'poisoned_cup', 'way_out'], jpScale: 0.82,
    arch: 'martial',
    equip: { weapons: ['dagger', 'sword', 'katana', 'handxbow', 'javelin'], offhand: [], armor: ['medium', 'light'] },
    gear: { MainHand: 'steel_dagger', Head: 'chain_coif', Body: 'chain_hauberk' },
    selectable: true,
    signature: 'Contract killer: marks one foe, hunts it from stealth and finishes the wounded.'
  },
  // The Songweaver: the Bard's kit under a new name (user, 2026-12-26). The id stays `bard`, as saves, art and scenes use it; the old class `songweaver` is gone.
  bard: {
    name: 'Songweaver', command: 'Performance', g: 'Ba', role: 'support', tier: 3, requires: ['alchemist', 'enchanter'],
    hp: 28, pa: 4, ma: 7, spd: 10, mv: 4, jump: 1, guard: 1,
    ab: ['ballad', 'anthem', 'discord', 'dirge', 'encore', 'crescendo', 'war_drums', 'fickle_song', 'play_us_on', 'siren_song'], jpScale: 0.81,
    arch: 'hybrid',
    equip: { weapons: ['instrument', 'sword', 'dagger', 'handxbow', 'wand'], offhand: [], armor: ['light', 'medium'] },
    gear: { MainHand: 'lute', Head: 'silk_hood', Body: 'mystic_robe' },
    selectable: true,
    signature: 'Swift singer of battles whose wide songs set the tempo, banking verses for a Crescendo.'
  },
  spellbow: {
    name: 'Spellbow', command: 'Arcanery', g: 'Sp', role: 'ranged', tier: 3, requires: ['marksman', 'enchanter'],
    hp: 31, pa: 7, ma: 11, spd: 10, mv: 3, jump: 1, guard: 1,
    ab: ['ember_shot', 'frost_shot', 'arc_shot', 'quicken', 'flicker_shot', 'mesmerize', 'blink_back', 'prism_burst', 'waymark_arrow', 'stopped_arrow'], jpScale: 0.79,
    arch: 'hybrid',
    equip: { weapons: ['bow', 'crossbow', 'handxbow'], offhand: [], armor: ['light', 'medium'] },
    gear: { MainHand: 'longbow', Head: 'silk_hood', Body: 'chain_hauberk' },
    selectable: true,
    signature: 'Elemental archer whose arrows burst, spray and chain, then who blinks away.'
  },

  // ---- TIER 3: HYBRID MASTER CLASSES (batch 2) ----
  paladin: {
    name: 'Paladin', command: 'Chivalry', g: 'Pa', role: 'tank', tier: 3, requires: ['sentinel', 'cleric'],
    hp: 44, pa: 9, ma: 8, spd: 8, mv: 4, jump: 1, guard: 1,
    ab: ['holy_strike', 'condemn', 'zealous_charge', 'consecrate', 'smite_evil', 'judgement_day', 'aura_courage', 'martyrs_return', 'trial_combat', 'laying_hands'], jpScale: 0.72,
    arch: 'hybrid',
    equip: { weapons: ['sword', 'mace', 'greatsword', 'polearm', 'maul', 'spear', 'axe'], offhand: ['shield', 'relic'], armor: ['heavy', 'medium'] },
    gear: { MainHand: 'iron_mace', OffHand: 'round_shield', Head: 'plate_helm', Body: 'plate_armor' },
    selectable: true,
    signature: 'Armored holy avenger who Judges foes many ways: every ally hits them harder, Judgement Day strikes them all, Smite Evil cashes a mark in. Heals nothing.'
  },
  blood_knight: {
    name: 'Blood Knight', command: 'Crimson', g: 'Bk', role: 'tank', tier: 3, requires: ['berserker', 'sentinel'],
    hp: 42, pa: 15, ma: 3, spd: 8, mv: 4, jump: 1, guard: null,
    ab: ['crimson_aegis', 'sanguine_lance', 'crimson_tithe', 'bloodbath', 'crimson_reaping', 'sanguine_ward', 'death_defiance', 'reckoning', 'blood_price', 'shared_wounds'], jpScale: 0.78,
    arch: 'martial',
    equip: { weapons: ['sword', 'greatsword', 'mace', 'maul', 'axe'], offhand: [], armor: ['heavy', 'medium'] },
    gear: { MainHand: 'greatsword', Head: 'plate_helm', Body: 'plate_armor' },
    selectable: true,
    signature: 'Crimson juggernaut who borrows power with its own blood: Debt feeds its damage, and Reckoning settles it all at once.'
  },
  warden: {
    name: 'Warden', command: 'Grove', g: 'Wd', role: 'tank', tier: 3, requires: ['bulwark', 'druid'],
    hp: 58, pa: 10, ma: 7, spd: 8, mv: 4, jump: 1, guard: 1,
    ab: ['knotted_fist', 'rootbind', 'barkskin', 'briar_bloom', 'lashing_vines', 'earthshaker', 'vine_lash', 'strangling_briars', 'root_walk', 'living_wall'], jpScale: 0.88,
    arch: 'hybrid',
    equip: { weapons: ['mace', 'maul', 'spear', 'polearm', 'staff', 'axe'], offhand: ['shield'], armor: ['heavy', 'medium'] },
    gear: { MainHand: 'iron_mace', OffHand: 'round_shield', Head: 'plate_helm', Body: 'plate_armor' },
    selectable: true,
    signature: 'Living-bark colossus: no healing, only roots, thorns, living ground and knockback.'
  },
  siegebreaker: {
    name: 'Siegebreaker', command: 'Ballistics', g: 'Sg', role: 'tank', tier: 3, requires: ['bulwark', 'marksman'],
    hp: 36, pa: 12, ma: 3, spd: 8, mv: 4, jump: 1, guard: 1,
    ab: ['buckler_bolt', 'dig_in', 'breaching_shot', 'point_blank', 'counter_battery', 'bombardment', 'sapper_shell', 'reload', 'powder_keg', 'harpoon'], jpScale: 0.76,
    arch: 'martial',
    equip: { weapons: ['crossbow', 'handxbow', 'mace', 'maul', 'axe'], offhand: ['shield'], armor: ['heavy', 'medium'] },
    gear: { MainHand: 'crossbow', Head: 'chain_coif', Body: 'chain_hauberk' },
    selectable: true,
    signature: 'Armored artilleryman who digs in, breaks barriers and shells from range.'
  },
  zen_archer: {
    name: 'Zen Archer', command: 'Zenith', g: 'Za', role: 'ranged', tier: 3, requires: ['monk', 'archer'],
    hp: 28, pa: 7, ma: 5, spd: 11, mv: 4, jump: 2, guard: 1,
    ab: ['lofty_focus', 'skyward_leap', 'gale_shot', 'flying_kick', 'gale_sweep', 'heavens_descent', 'cloud_step_shot', 'featherfall', 'falling_star', 'stand_air'], jpScale: 0.82,
    arch: 'martial',
    equip: { weapons: ['bow', 'spear', 'fist', 'staff'], offhand: [], armor: ['light', 'medium'] },
    gear: { MainHand: 'longbow', Head: 'chain_coif', Body: 'chain_hauberk' },
    selectable: true,
    signature: 'Acrobat of the high ground: leaps anywhere, hits harder from above, and throws foes back with wind and heel.'
  },
  ranger: {
    name: 'Ranger', command: 'Wilds', g: 'Rn', role: 'ranged', tier: 3, requires: ['tracker', 'druid'],
    hp: 27, pa: 7, ma: 5, spd: 10, mv: 4, jump: 2, guard: 1,
    ab: ['cancel_magic', 'silencing_arrow', 'hawkeye_shot', 'call_of_flame', 'hail_of_thorns', 'wildfire', 'camouflage', 'hunters_insight', 'spellbreaker_arrow', 'null_arrow'], jpScale: 0.76,
    arch: 'hybrid',
    equip: { weapons: ['bow', 'crossbow', 'dagger', 'sword', 'spear', 'javelin', 'axe'], oneHand: ['axe'], offhand: [], armor: ['medium', 'light'] },
    gear: { MainHand: 'longbow', Head: 'chain_coif', Body: 'chain_hauberk' },
    selectable: true,
    signature: 'Wildland counter-caster who lays thorns and sets them alight, silences and strips magic.'
  },

  // ---- TIER 3: HYBRID MASTER CLASSES (batch 3) ----
  beastlord: {
    name: 'Beastlord', command: 'Feral', g: 'Bl', role: 'melee', tier: 3, requires: ['berserker', 'tracker'],
    hp: 42, pa: 15, ma: 5, spd: 9, mv: 4, jump: 2, guard: null,
    ab: ['call_warder', 'hunt_order', 'guard_order', 'flank_order', 'sic_em', 'feral_rend', 'rampage_order', 'savage_pounce', 'one_skin', 'howl'], jpScale: 0.8,
    arch: 'martial',
    equip: { weapons: ['sword', 'mace', 'greatsword', 'fist', 'polearm', 'axe'], offhand: [], armor: ['medium', 'heavy'] },
    gear: { MainHand: 'claws', Head: 'chain_coif', Body: 'chain_hauberk' },
    selectable: true,
    signature: 'Feral hunter whose Spirit Warder fights right after them, by pack order.'
  },
  ascetic: {
    name: 'Ascetic', command: 'Spirit', g: 'Ae', role: 'support', tier: 3, requires: ['monk', 'cleric'],
    hp: 46, pa: 10, ma: 9, spd: 11, pool: 22, mv: 4, jump: 2, guard: 1,
    ab: ['soul_palm', 'spirit_link', 'spirit_ward', 'spirit_swap', 'shared_breath', 'spirit_veil', 'transference', 'dragon_palm', 'empty_vessel', 'sever'], jpScale: 0.91,
    arch: 'hybrid',
    equip: { weapons: ['fist'], only: ['fist'], offhand: ['relic'], armor: ['light', 'medium'] },
    gear: { MainHand: 'wraps', OffHand: 'warding_totem', Head: 'silk_hood', Body: 'mystic_robe' },
    selectable: true,
    signature: 'Spirit monk with a living tether to one ally: shares their pain, mends them, and strikes every foe on the line.'
  },
  inquisitor: {
    name: 'Inquisitor', command: 'Penance', g: 'Iq', role: 'healer', tier: 3, requires: ['shaman', 'necro'],
    hp: 34, pa: 8, ma: 11, spd: 8, mv: 3, jump: 1, guard: 1,
    ab: ['lash_penance', 'absolve', 'blood_offering', 'heretics_brand', 'scourge', 'exorcism', 'brand_penance', 'cleansing_fire', 'confess', 'reap_sow'], jpScale: 0.82,
    arch: 'hybrid',
    equip: { weapons: ['mace', 'sword', 'staff', 'wand'], offhand: ['shield', 'relic', 'book'], armor: ['medium', 'light'] },
    gear: { MainHand: 'iron_mace', OffHand: 'holy_relic', Head: 'chain_coif', Body: 'chain_hauberk' },
    selectable: true,
    signature: 'Zealot who lifts afflictions off allies, hurls them at enemies, and pays blood to heal.'
  },
  stormcaller: {
    name: 'Stormcaller', command: 'Tempest', g: 'St', role: 'caster', tier: 3, requires: ['shaman', 'wizard'],
    hp: 30, pa: 2, ma: 12, spd: 9, mv: 3, jump: 1, guard: 1,
    ab: ['static_field', 'bolt_rush', 'thunder_mend', 'charged_ward', 'squall', 'lightning_rod', 'thunderstorm', 'tempest_surge', 'eye_storm', 'ride_lightning'], jpScale: 0.83,
    arch: 'caster',
    equip: { weapons: ['staff', 'wand', 'mace'], offhand: ['relic', 'book'], armor: ['light', 'medium'] },
    gear: { MainHand: 'staff_storm', Head: 'silk_hood', Body: 'mystic_robe' },
    selectable: true,
    signature: 'Storm shaman who gathers Charge from wild strikes and spends it on shields and surging lightning.'
  },

  // ---- COMRADE CLASSES (design/comrade_classes.md): one per faction comrade, theirs alone. Tier 3 strength, no requires: the class is
  // unlocked only on its comrade (S.makeComrade). `comrade` names the one unit that may hold it; pickers, enemy kits and the sims leave it out.
  // The last two skills (`story` 2 and 3 in abilities.js) open with the comrade's personal story, not with JP.
  outrider: {
    name: 'Outrider', command: 'Long Odds', g: 'Or', role: 'ranged', tier: 3, comrade: 'kit',
    hp: 30, pa: 10, ma: 3, spd: 11, mv: 5, jump: 2, guard: 1,
    ab: ['or_fast_draw', 'or_parting_shot', 'or_ride_back', 'or_scatter_shot', 'or_pin_down', 'or_running_fire', 'or_last_rider', 'or_banner_falls'],
    arch: 'martial',
    equip: { weapons: ['bow', 'crossbow', 'handxbow'], offhand: [], armor: ['medium', 'light'] },
    gear: { MainHand: 'longbow', Head: 'chain_coif', Body: 'chain_hauberk' },
    innate: ['long_odds'],
    selectable: true,
    signature: 'Kit Ashby\'s own: a rider who shoots harder the more foes close round him, and never leaves anyone in the field.'
  },

  witch_hunter: {
    name: 'Witch-hunter', command: 'Witchfire', g: 'Wh', role: 'melee', tier: 3, comrade: 'thorne',
    hp: 50, pa: 11, ma: 4, spd: 8, mv: 4, jump: 1, guard: 1,
    ab: ['wh_hunters_cut', 'wh_break_word', 'wh_seize_breath', 'wh_unbent_faith', 'wh_chain_caster', 'wh_burn_charge', 'wh_null_ground', 'wh_pyre'],
    arch: 'martial',
    equip: { weapons: ['sword', 'axe', 'mace', 'greatsword'], offhand: ['shield'], armor: ['heavy', 'medium'] },
    gear: { MainHand: 'iron_sword', OffHand: 'round_shield', Head: 'plate_helm', Body: 'plate_armor' },
    innate: ['witchfire'],
    selectable: true,
    signature: 'Brannoc Thorne\'s own: an armoured hunter who feeds on the spells cast around him and breaks the ones aimed his way.'
  },

  crier: {
    name: 'Crier', command: 'Proclamation', g: 'Cr', role: 'support', tier: 3, comrade: 'corley',
    hp: 34, pa: 6, ma: 9, spd: 10, mv: 4, jump: 1, guard: 1,
    ab: ['cr_name_outlaw', 'cr_read_charges', 'cr_kings_peace', 'cr_stand_answer', 'cr_curfew', 'cr_hue_cry', 'cr_writ_pardon', 'cr_kings_writ'],
    arch: 'hybrid',
    equip: { weapons: ['mace', 'sword', 'staff'], offhand: ['book', 'shield'], armor: ['light', 'medium'] },
    gear: { MainHand: 'iron_mace', Head: 'chain_coif', Body: 'chain_hauberk' },
    innate: ['witness'],
    selectable: true,
    signature: 'Wat Corley\'s own: a herald whose proclamations bind friend and foe alike within earshot, so the art is choosing the law that hurts them more.'
  },

  reckoner: {
    name: 'Reckoner', command: 'Ledger', g: 'Rk', role: 'support', tier: 3, comrade: 'marsh',
    hp: 38, pa: 9, ma: 7, spd: 10, mv: 4, jump: 1, guard: 1,
    ab: ['rk_lien', 'rk_call_in', 'rk_ledger_strike', 'rk_short_loan', 'rk_garnish', 'rk_compound', 'rk_forgive', 'rk_foreclose'],
    arch: 'hybrid',
    equip: { weapons: ['dagger', 'sword'], offhand: ['book'], armor: ['light', 'medium'] },
    gear: { MainHand: 'steel_dagger', Head: 'silk_hood', Body: 'chain_hauberk' },
    innate: ['collector'],
    selectable: true,
    signature: 'Hester Marsh\'s own: she writes everything down, lends her allies time and calls in what her foes owe.'
  },

  carter: {
    name: 'Carter', command: 'The Cart', g: 'Ca', role: 'healer', tier: 3, comrade: 'nell',
    hp: 40, pa: 7, ma: 8, spd: 9, mv: 4, jump: 1, guard: 1,
    ab: ['ca_bring_cart', 'ca_hearth_kettle', 'ca_whip_up', 'ca_climb_aboard', 'ca_stores', 'ca_brace', 'ca_lantern', 'ca_runaway'],
    arch: 'hybrid',
    equip: { weapons: ['staff', 'mace'], offhand: ['shield'], armor: ['light', 'medium'] },
    gear: { MainHand: 'iron_mace', OffHand: 'round_shield', Head: 'silk_hood', Body: 'chain_hauberk' },
    innate: ['mule_sense'],
    selectable: true,
    signature: 'Nell\'s own: she brings her mule cart onto the field, a moving wall that mends whoever shelters beside it.'
  },

  // ---- Favor-fight objects (design/faction_favor_fights.md): a map prop with health that is struck like a unit and never acts ----
  prop_object: {
    name: 'Object', command: 'Prop', g: '▣', role: 'summon',
    hp: 24, pa: 0, ma: 0, spd: 1, mv: 0, jump: 0, guard: 0,
    ab: [],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false,
    signature: 'A barrel, stone, beacon or cage on the map. It has health and can be struck; it never acts.'
  },
  // ---- SUMMONS ----
  spirit_warder: {
    name: 'Spirit Warder', command: 'Spirit', g: 'Wr', role: 'summon',
    hp: 18, pa: 5, ma: 4, attackK: 1.2, spd: 11, mv: 4, jump: 2, guard: 1,
    ab: ['spirit_bite'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false,
    signature: 'Agile spirit companion of Beastlords; flanks and bites on command.'
  },
  dread_wraith: {
    name: 'Dread Wraith', command: 'Spectral', g: 'Dw', role: 'summon',
    hp: 14, pa: 3, ma: 8, attackK: 2, spd: 10, mv: 4, jump: 2, guard: 1,
    ab: ['wraith_touch'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false,
    signature: 'Spectral skirmisher summoned by Shadowknights; its poison feeds Harm Touch.'
  },
  skeleton: {
    name: 'Skeleton', command: 'Undead', g: 'Sk', role: 'summon',
    hp: 24, pa: 10, ma: 2, attackK: 0.6, spd: 9, mv: 3, jump: 1, guard: 1,
    ab: ['claw'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false,
    signature: 'Risen undead minion summoned by Necromancers.'
  },
  bone_golem: {
    name: 'Bone Golem', command: 'Undead', g: 'Bg', role: 'summon',
    hp: 28, pa: 15, ma: 1, attackK: 0.4, spd: 6, mv: 2, jump: 1, guard: 1,
    ab: ['golem_slam', 'grave_bulwark'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false,
    signature: 'Hulking tank summoned by Necromancers; taunts and soaks hits.'
  },
  skeleton_archer: {
    name: 'Skeleton Archer', command: 'Undead', g: 'Sa', role: 'summon',
    hp: 12, pa: 9, ma: 2, attackK: 0.66667, spd: 10, mv: 3, jump: 1, guard: 1,
    ab: ['bone_arrow'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false,
    signature: 'Ranged skeleton summoned by Necromancers; fragile, shoots from behind.'
  },
  dire_wolf: {
    name: 'Dire Wolf', command: 'Beast', g: 'Wf', role: 'melee',
    wild: 1.45, hp: 26, pa: 10, ma: 2, attackK: 0.7, spd: 12, mv: 5, jump: 2, guard: 1,
    ab: ['m_fang','m_howl'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'beast',
    traits: {},
    signature: 'Pack hunter that runs down the wounded.'
  },
  cave_bear: {
    name: 'Cave Bear', command: 'Beast', g: 'Cb', role: 'melee',
    wild: 1, hp: 64, pa: 22, ma: 2, attackK: 0.54546, spd: 7, mv: 3, jump: 1, guard: 1,
    ab: ['m_maul','m_swipe'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'beast',
    traits: { ap: 1, armor: 15 },
    signature: 'Slow, hard-hitting brute with a thick hide.'
  },
  giant_spider: {
    name: 'Giant Spider', command: 'Beast', g: 'Sp', role: 'melee',
    wild: 0.65, hp: 40, pa: 14, ma: 6, attackK: 0.61, spd: 10, mv: 4, jump: 3, guard: 1,
    ab: ['m_spit','m_web','m_fang'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'beast',
    traits: { elemRes: { fire: -25 }, k: { m_fang: 0.7, m_spit: 0.83 } },
    signature: 'Webs foes and poisons them from range.'
  },
  ghoul: {
    name: 'Ghoul', command: 'Undead', g: 'Gh', role: 'melee',
    wild: 1.1, hp: 38, pa: 17, ma: 5, attackK: 0.52942, spd: 9, mv: 4, jump: 2, guard: 1,
    ab: ['m_rot_claw','m_fang'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'undead',
    traits: { k: { m_fang: 0.60883 }, elemRes: { holy: -35, dark: 40 } },
    signature: 'Carrion-eater that rots its prey.'
  },
  banshee: {
    name: 'Banshee', command: 'Spirit', g: 'Bn', role: 'melee',
    wild: 1.15, hp: 26, pa: 3, ma: 15, attackK: 1.92, spd: 11, mv: 4, jump: 4, guard: 1,
    ab: ['m_wail','m_drain'],
    arch: 'caster',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'undead',
    traits: { armor: 30, elemRes: { holy: -30, arcane: -20, dark: 40 }, k: { m_drain: 0.38 } },
    signature: 'Spirit that shrugs off blades but fears light.'
  },
  bone_archer: {
    name: 'Bone Archer', command: 'Undead', g: 'Ba', role: 'melee',
    wild: 0.9, hp: 26, pa: 19, ma: 3, attackK: 0.47369, spd: 9, mv: 3, jump: 2, guard: 1,
    ab: ['m_bone_hurl','m_fang'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'undead',
    traits: { k: { m_fang: 0.54474 }, rangedReduce: 20, elemRes: { holy: -25, dark: 40 } },
    signature: 'Risen archer rattling with old arrows.'
  },
  fire_elemental: {
    name: 'Fire Elemental', command: 'Elemental', g: 'Fe', role: 'melee',
    wild: 0.65, hp: 44, pa: 2, ma: 18, attackK: 6, spd: 10, mv: 4, jump: 2, guard: 1,
    ab: ['m_ember','m_flame_burst'],
    arch: 'caster',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'elemental',
    traits: { elemRes: { fire: 70, cold: -40, nature: -10 } },
    signature: 'Living flame; water and frost scatter it.'
  },
  stone_golem: {
    name: 'Stone Golem', command: 'Construct', g: 'Sg', role: 'melee',
    wild: 1, hp: 100, pa: 27, ma: 1, attackK: 0.51852, spd: 5, mv: 2, jump: 1, guard: 1,
    ab: ['m_slam','m_harden'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'elemental',
    traits: { ap: 2, armor: 40, rangedReduce: 25, pushImmune: true, elemRes: { electric: -30, arcane: -25 } },
    signature: 'Slow, nigh-unstoppable guardian of ruins.'
  },
  storm_elemental: {
    name: 'Storm Elemental', command: 'Elemental', g: 'Se', role: 'melee',
    wild: 0.95, hp: 34, pa: 2, ma: 14, attackK: 5, spd: 12, mv: 4, jump: 4, guard: 1,
    ab: ['m_spark','m_howl'],
    arch: 'caster',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'elemental',
    traits: { elemRes: { electric: 70, nature: -30, arcane: -15 } },
    signature: 'Crackling storm-spirit; hits lines of foes.'
  },
  drake_whelp: {
    name: 'Drake Whelp', command: 'Dragonkin', g: 'Dr', role: 'melee',
    wild: 0.65, hp: 55, pa: 13, ma: 8, attackK: 0.84616, spd: 10, mv: 4, jump: 5, guard: 1,
    ab: ['m_fire_breath','m_fang','m_tail'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'dragon',
    traits: { k: { m_fang: 0.97308 }, ap: 1, armor: 15, elemRes: { fire: 40, cold: -30 } },
    signature: 'Young drake; breath and bite.'
  },
  basilisk: {
    name: 'Basilisk', command: 'Horror', g: 'Bs', role: 'melee',
    wild: 0.85, hp: 58, pa: 19, ma: 8, attackK: 0.68422, spd: 7, mv: 3, jump: 2, guard: 1,
    ab: ['m_gaze','m_fang','m_spit'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'dragon',
    traits: { k: { m_spit: 0.9079 }, ap: 1, armor: 20, elemRes: { nature: 30, arcane: 30 } },
    signature: 'Stone-eyed lurker whose gaze slows and withers.'
  },
  maw_horror: {
    name: 'Maw Horror', command: 'Horror', g: 'Mh', role: 'melee',
    wild: 1, hp: 55, pa: 13, ma: 12, attackK: 0.76924, spd: 8, mv: 3, jump: 2, guard: 1,
    ab: ['m_maul','m_gaze','m_regrow'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'dragon',
    traits: { k: { m_maul: 1.23847 }, ap: 1, elemRes: { arcane: 60, holy: -20 } },
    signature: 'Gibbering thing from the deep places; regrows.'
  },
  elder_drake: {
    name: 'Elder Drake', command: 'Dragonkin', g: 'Ed', role: 'melee',
    hp: 200, pa: 14, ma: 10, attackK: 1.07143, spd: 8, mv: 4, jump: 5, guard: 2,
    ab: ['m_fire_breath','m_tail','m_maul','m_howl'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'dragon', boss: true,
    traits: { k: { m_fire_breath: 3.46115, m_tail: 1.39643, m_maul: 1.56072 }, ap: 3, armor: 25, rangedReduce: 10, elemRes: { fire: 60, cold: -30, electric: -10 } },
    signature: 'Ancient drake; a boss-grade terror.'
  },
  barrow_king: {
    name: 'Barrow King', command: 'Undead', g: 'Bk', role: 'melee',
    hp: 170, pa: 17, ma: 12, attackK: 0.82353, spd: 7, mv: 3, jump: 2, guard: 2,
    ab: ['m_rot_claw','m_drain','m_wail','m_slam'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'undead', boss: true,
    traits: { k: { m_rot_claw: 1.01471, m_drain: 1.22667, m_slam: 2.24495 }, ap: 2, armor: 20, elemRes: { holy: -35, dark: 60 } },
    signature: 'A crowned dead lord who will not stay buried.'
  },
  // ---- variants and new creatures (2026-12-12): units only, not yet placed on maps or in battles ----
  snow_wolf: {
    name: 'Snow Wolf', command: 'Beast', g: 'Sw', role: 'melee',
    wild: 1, hp: 26, pa: 10, ma: 2, attackK: 0.7, spd: 12, mv: 5, jump: 2, guard: 1,
    ab: ['m_frost_fang','m_howl'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'beast',
    traits: { elemRes: { cold: 40, fire: -25 } },
    signature: 'White-coated pack hunter whose bite chills.'
  },
  frost_bear: {
    name: 'Frost Bear', command: 'Beast', g: 'Fb', role: 'melee',
    wild: 1, hp: 64, pa: 22, ma: 2, attackK: 0.54546, spd: 7, mv: 3, jump: 1, guard: 1,
    ab: ['m_maul','m_ice_stomp'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'beast',
    traits: { ap: 1, armor: 15, elemRes: { cold: 40, fire: -25 } },
    signature: 'Snow-country brute that shakes the ice under its foes.'
  },
  frost_spider: {
    name: 'Frost Spider', command: 'Beast', g: 'Fs', role: 'melee',
    wild: 0.8, hp: 40, pa: 14, ma: 6, attackK: 0.78572, spd: 10, mv: 4, jump: 3, guard: 1,
    ab: ['m_frost_spit','m_web','m_fang'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'beast',
    traits: { k: { m_fang: 0.90358 }, elemRes: { cold: 40, fire: -40 } },
    signature: 'Pale spider that webs and chills from range.'
  },
  venom_spider: {
    name: 'Venom Spider', command: 'Beast', g: 'Vs', role: 'melee',
    wild: 0.8, hp: 40, pa: 14, ma: 6, attackK: 0.572, spd: 10, mv: 4, jump: 3, guard: 1,
    ab: ['m_spit','m_web','m_venom_bite'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'beast',
    traits: { elemRes: { poison: 50, fire: -25 }, k: { m_spit: 0.78, m_venom_bite: 0.59 } },
    signature: 'Marsh spider whose bite opens the way for more venom.'
  },
  ice_golem: {
    name: 'Ice Golem', command: 'Construct', g: 'Ig', role: 'melee',
    wild: 1, hp: 100, pa: 27, ma: 1, attackK: 0.47, spd: 5, mv: 2, jump: 1, guard: 1,
    ab: ['m_slam','m_freeze_burst'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'elemental',
    traits: { ap: 2, armor: 40, rangedReduce: 25, pushImmune: true, elemRes: { cold: 60, fire: -40, arcane: -25 }, k: { m_slam: 1.28, m_freeze_burst: 0.54 } },
    signature: 'Walking glacier that freezes whatever crowds it.'
  },
  water_elemental: {
    name: 'Water Elemental', command: 'Elemental', g: 'We', role: 'melee',
    wild: 0.6, hp: 34, pa: 2, ma: 14, attackK: 9.06, spd: 12, mv: 4, jump: 4, guard: 1,
    ab: ['m_cold_touch','m_tidal_surge'],
    arch: 'caster',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'elemental',
    traits: { elemRes: { cold: 70, fire: 30, electric: -40 }, k: { m_cold_touch: 1.36, m_tidal_surge: 1.61 } },
    signature: 'Living water; lightning runs straight through it.'
  },
  bog_ooze: {
    name: 'Bog Ooze', command: 'Horror', g: 'Bo', role: 'melee',
    wild: 0.95, hp: 62, pa: 16, ma: 10, attackK: 0.7, spd: 6, mv: 3, jump: 1, guard: 1,
    ab: ['m_slam','m_acid_splash','m_regrow'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'dragon',
    traits: { ap: 1, armor: 10, rangedReduce: 15, elemRes: { poison: 60, fire: -30 } },
    signature: 'Slow marsh slime that eats through armour and knits itself back.'
  },
  giant_bat: {
    name: 'Giant Bat', command: 'Beast', g: 'Gb', role: 'melee',
    wild: 1.5, hp: 20, pa: 10, ma: 3, attackK: 0.7, spd: 13, mv: 5, jump: 5, guard: 1,
    ab: ['m_leech_bite','m_screech'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'beast',
    traits: { elemRes: { cold: -25 } },
    signature: 'Quick flyer that feeds as it bites.'
  },
  scorpion: {
    name: 'Scorpion', command: 'Beast', g: 'Sc', role: 'melee',
    wild: 0.85, hp: 40, pa: 15, ma: 4, attackK: 1.01, spd: 9, mv: 4, jump: 2, guard: 1,
    ab: ['m_pincer','m_stinger'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'beast',
    traits: { armor: 20, elemRes: { poison: 40, cold: -25 }, k: { m_pincer: 1.16, m_stinger: 0.93 } },
    signature: 'Armoured hunter that pins its prey and stings it.'
  },
  marsh_crab: {
    name: 'Marsh Crab', command: 'Beast', g: 'Mc', role: 'melee',
    wild: 1.15, hp: 55, pa: 16, ma: 1, attackK: 0.6, spd: 6, mv: 3, jump: 1, guard: 1,
    ab: ['m_claw_crush','m_shell_up'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'beast',
    traits: { ap: 1, armor: 35, elemRes: { electric: -30 } },
    signature: 'Slow shell with claws that crack armour.'
  },
  man_eater: {
    name: 'Man-Eater Plant', command: 'Plant', g: 'Mp', role: 'melee',
    wild: 1.7, hp: 50, pa: 16, ma: 6, attackK: 0.65, spd: 7, mv: 1, jump: 1, guard: 1,
    ab: ['m_vine_lash','m_devour'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'beast',
    traits: { pushImmune: true, elemRes: { fire: -50, nature: 40 } },
    signature: 'Rooted hunger: drags prey in, then feeds.'
  },
  acid_ooze: {
    name: 'Acid Ooze', command: 'Horror', g: 'Ao', role: 'melee',
    wild: 1.15, hp: 40, pa: 8, ma: 13, attackK: 1.1, spd: 7, mv: 3, jump: 1, guard: 1,
    ab: ['m_corrosive_touch','m_acid_splash'],
    arch: 'caster',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'dragon',
    traits: { rangedReduce: 25, elemRes: { poison: 60, cold: -30 } },
    signature: 'Caustic blob that strips armour.'
  },
  cave_worm: {
    name: 'Cave Worm', command: 'Horror', g: 'Cw', role: 'melee',
    wild: 0.85, hp: 48, pa: 18, ma: 2, attackK: 0.6, spd: 8, mv: 3, jump: 1, guard: 1,
    ab: ['m_burrow','m_swallow_bite'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'dragon',
    traits: { armor: 10, elemRes: { cold: -25 } },
    signature: 'Tunnels under the line and surfaces where it is least wanted.'
  },
  imp: {
    name: 'Imp', command: 'Horror', g: 'Im', role: 'melee',
    wild: 0.95, hp: 24, pa: 11, ma: 13, attackK: 0.7, spd: 12, mv: 4, jump: 4, guard: 1,
    ab: ['m_fire_dart','m_pilfer'],
    arch: 'caster',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'dragon',
    traits: { elemRes: { fire: 50, holy: -30 } },
    signature: 'Winged mischief that steals the strength from a caster.'
  },
  watching_eye: {
    name: 'Watching Eye', command: 'Horror', g: 'Ey', role: 'melee',
    wild: 1, hp: 36, pa: 4, ma: 17, attackK: 2, spd: 9, mv: 3, jump: 4, guard: 1,
    ab: ['m_eye_beam','m_gaze'],
    arch: 'caster',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'dragon',
    traits: { elemRes: { arcane: 40, electric: -25 } },
    signature: 'It hangs in the air and does not blink.'
  },
  mimic: {
    name: 'Mimic', command: 'Horror', g: 'Mi', role: 'melee',
    wild: 1.1, hp: 60, pa: 18, ma: 4, attackK: 0.6, spd: 6, mv: 2, jump: 1, guard: 1,
    ab: ['m_chomp','m_tongue_lash'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'dragon',
    traits: { armor: 30, elemRes: { fire: -30 } },
    signature: 'A chest with an appetite.'
  },
  minotaur: {
    name: 'Minotaur', command: 'Beast', g: 'Mn', role: 'melee',
    hp: 160, pa: 20, ma: 2, attackK: 0.7, spd: 8, mv: 4, jump: 2, guard: 2,
    ab: ['m_great_cleave','m_charge','m_bellow'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'beast', boss: true,
    traits: { ap: 2, pushImmune: true },
    signature: 'Horned axe-bearer that charges the line and breaks it.'
  },
  crowned_slime: {
    name: 'Crowned Slime', command: 'Horror', g: 'Cr', role: 'melee',
    hp: 220, pa: 11, ma: 15, attackK: 0.9, spd: 6, mv: 2, jump: 1, guard: 2,
    ab: ['m_acid_splash','m_engulf','m_call_brood','m_regrow'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'dragon', boss: true,
    traits: { ap: 2, rangedReduce: 35, elemRes: { poison: 70, cold: -30, fire: -30 } },
    signature: 'The oldest thing in the sump, and it has children.'
  },
  venom_imp: {
    name: 'Venom Imp', command: 'Horror', g: 'Vm', role: 'melee',
    wild: 1, hp: 24, pa: 11, ma: 13, attackK: 0.7, spd: 12, mv: 4, jump: 4, guard: 1,
    ab: ['m_poison_dart','m_pilfer'],
    arch: 'caster',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'dragon',
    traits: { elemRes: { poison: 50, cold: -25, holy: -30 } },
    signature: 'A green imp whose darts are never clean.'
  },
  storm_eye: {
    name: 'Storm Eye', command: 'Horror', g: 'Sy', role: 'melee',
    wild: 0.8, hp: 36, pa: 4, ma: 17, attackK: 2, spd: 9, mv: 3, jump: 4, guard: 1,
    ab: ['m_spark','m_gaze'],
    arch: 'caster',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'dragon',
    traits: { elemRes: { electric: 60, arcane: -25 } },
    signature: 'It crackles before it looks at you.'
  },
  iron_mimic: {
    name: 'Iron Mimic', command: 'Horror', g: 'Ic', role: 'melee',
    wild: 1.1, hp: 60, pa: 18, ma: 4, attackK: 0.87, spd: 6, mv: 2, jump: 1, guard: 1,
    ab: ['m_chomp','m_harden'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'dragon',
    traits: { armor: 45, elemRes: { electric: -30 }, k: { m_chomp: 1.45, m_harden: 0.7 } },
    signature: 'A strongbox nobody has managed to open.'
  },
  gilded_mimic: {
    name: 'Gilded Mimic', command: 'Horror', g: 'Gm', role: 'melee',
    wild: 1.05, hp: 60, pa: 18, ma: 4, attackK: 0.6, spd: 6, mv: 2, jump: 1, guard: 1,
    ab: ['m_coin_burst','m_tongue_lash'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'dragon',
    traits: { armor: 30, elemRes: { arcane: 30, electric: -30 } },
    signature: 'Too much gold, sitting in too quiet a room.'
  },
  lava_minotaur: {
    name: 'Lava Minotaur', command: 'Beast', g: 'Ln', role: 'melee',
    hp: 160, pa: 20, ma: 2, attackK: 0.7, spd: 8, mv: 4, jump: 2, guard: 2,
    ab: ['m_molten_cleave','m_charge','m_bellow'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'beast', boss: true,
    traits: { ap: 2, pushImmune: true, elemRes: { fire: 50, cold: -30 } },
    signature: 'Its axe stays red long after the forge.'
  },
  ember_crowned_slime: {
    name: 'Ember Crowned Slime', command: 'Horror', g: 'Ec', role: 'melee',
    hp: 220, pa: 11, ma: 15, attackK: 0.9, spd: 6, mv: 2, jump: 1, guard: 2,
    ab: ['m_magma_splash','m_engulf','m_call_brood','m_regrow'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'dragon', boss: true,
    traits: { ap: 2, rangedReduce: 35, elemRes: { fire: 70, cold: -40 } },
    signature: 'It boils where it sits.'
  },
  shadow_wolf: {
    name: 'Shadow Wolf', command: 'Beast', g: 'Sw', role: 'melee',
    wild: 1.15, hp: 26, pa: 10, ma: 2, attackK: 0.7, spd: 12, mv: 5, jump: 2, guard: 1,
    ab: ['m_fang', 'm_dread_howl'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'beast',
    traits: { elemRes: { dark: 40, holy: -30 } },
    signature: 'Its howl empties a man of courage.'
  },
  ironhide_bear: {
    name: 'Ironhide Bear', command: 'Beast', g: 'Ib', role: 'melee',
    wild: 1, hp: 64, pa: 22, ma: 2, attackK: 0.48, spd: 7, mv: 3, jump: 1, guard: 1,
    ab: ['m_maul', 'm_iron_hide'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'beast',
    traits: { armor: 40, rangedReduce: 35, elemRes: { electric: -30 }, ap: 1, k: { m_maul: 0.74, m_iron_hide: 0.7 } },
    signature: 'Arrows break on it.'
  },
  vampire_bat: {
    name: 'Vampire Bat', command: 'Beast', g: 'Vb', role: 'melee',
    wild: 1.3, hp: 20, pa: 10, ma: 3, attackK: 0.7, spd: 13, mv: 5, jump: 5, guard: 1,
    ab: ['m_blood_feast', 'm_screech'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'beast',
    traits: { elemRes: { dark: 40, holy: -30 } },
    signature: 'It drinks until there is nothing left.'
  },
  echo_bat: {
    name: 'Echo Bat', command: 'Beast', g: 'Eb', role: 'melee',
    wild: 1.2, hp: 20, pa: 10, ma: 3, attackK: 0.7, spd: 13, mv: 5, jump: 5, guard: 1,
    ab: ['m_leech_bite', 'm_echo_screech'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'beast',
    traits: { elemRes: { arcane: 40, nature: -30 } },
    signature: 'Its cry comes back louder than it left.'
  },
  vine_scorpion: {
    name: 'Vine Scorpion', command: 'Beast', g: 'Vs', role: 'melee',
    wild: 0.9, hp: 40, pa: 15, ma: 4, attackK: 1.07, spd: 9, mv: 4, jump: 2, guard: 1,
    ab: ['m_vine_pincer', 'm_stinger'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'beast',
    traits: { armor: 20, elemRes: { nature: 40, fire: -30 }, k: { m_vine_pincer: 1.16, m_stinger: 0.99 } },
    signature: 'Half creature, half creeper.'
  },
  sun_scorpion: {
    name: 'Sun Scorpion', command: 'Beast', g: 'Su', role: 'melee',
    wild: 1.05, hp: 40, pa: 15, ma: 4, attackK: 1.01, spd: 9, mv: 4, jump: 2, guard: 1,
    ab: ['m_pincer', 'm_sun_sting'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'beast',
    traits: { armor: 20, elemRes: { holy: 40, dark: -30 }, k: { m_pincer: 1.16, m_sun_sting: 1.01 } },
    signature: 'Its tail shines like noon.'
  },
  crystal_crab: {
    name: 'Crystal Crab', command: 'Beast', g: 'Cc', role: 'melee',
    wild: 0.8, hp: 55, pa: 16, ma: 1, attackK: 0.6, spd: 6, mv: 3, jump: 1, guard: 1,
    ab: ['m_claw_crush', 'm_crystal_ward'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'beast',
    traits: { armor: 25, res: 30, elemRes: { arcane: 50, nature: -30 }, ap: 1 },
    signature: 'Spells slide off its facets.'
  },
  pearl_crab: {
    name: 'Pearl Crab', command: 'Beast', g: 'Pc', role: 'melee',
    wild: 1, hp: 55, pa: 16, ma: 1, attackK: 0.6, spd: 6, mv: 3, jump: 1, guard: 1,
    ab: ['m_claw_crush', 'm_pearl_glow'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'beast',
    traits: { armor: 35, elemRes: { holy: 50, dark: -30 }, ap: 1 },
    signature: 'The others gather to it.'
  },
  nightshade: {
    name: 'Nightshade', command: 'Plant', g: 'Ns', role: 'melee',
    wild: 1.5, hp: 50, pa: 16, ma: 6, attackK: 0.65, spd: 7, mv: 1, jump: 1, guard: 1,
    ab: ['m_pollen', 'm_devour'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'beast',
    traits: { pushImmune: true, elemRes: { poison: 60, fire: -50 } },
    signature: 'Smells sweet. Do not breathe.'
  },
  blood_lily: {
    name: 'Blood Lily', command: 'Plant', g: 'Bl', role: 'melee',
    wild: 1.3, hp: 50, pa: 16, ma: 6, attackK: 0.65, spd: 7, mv: 1, jump: 1, guard: 1,
    ab: ['m_vine_lash', 'm_blood_bloom'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'beast',
    traits: { pushImmune: true, elemRes: { dark: 40, holy: -40 } },
    signature: 'It grows where someone fell.'
  },
  grave_worm: {
    name: 'Grave Worm', command: 'Horror', g: 'Gw', role: 'melee',
    wild: 0.9, hp: 48, pa: 18, ma: 2, attackK: 0.6, spd: 8, mv: 3, jump: 1, guard: 1,
    ab: ['m_burrow', 'm_devour'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'dragon',
    traits: { armor: 10, elemRes: { dark: 40, holy: -30 } },
    signature: 'It grows fat in barrow earth.'
  },
  ironjaw_worm: {
    name: 'Ironjaw Worm', command: 'Horror', g: 'Iw', role: 'melee',
    wild: 0.95, hp: 48, pa: 18, ma: 2, attackK: 0.6, spd: 8, mv: 3, jump: 1, guard: 1,
    ab: ['m_burrow', 'm_iron_jaws'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'dragon',
    traits: { armor: 35, rangedReduce: 20, elemRes: { electric: -30 } },
    signature: 'It chews through ore.'
  },
  moss_golem: {
    name: 'Moss Golem', command: 'Construct', g: 'Mg', role: 'melee',
    wild: 1, hp: 100, pa: 27, ma: 1, attackK: 0.51852, spd: 5, mv: 2, jump: 1, guard: 1,
    ab: ['m_slam', 'm_regrow'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'elemental',
    traits: { armor: 30, rangedReduce: 25, pushImmune: true, ap: 2, elemRes: { nature: 60, fire: -40 } },
    signature: 'A hillside that got up.'
  },
  moss_jelly: {
    name: 'Moss Jelly', command: 'Horror', g: 'Mj', role: 'melee',
    wild: 1.05, hp: 62, pa: 16, ma: 10, attackK: 0.99, spd: 6, mv: 3, jump: 1, guard: 1,
    ab: ['m_slam', 'm_moss_splash', 'm_regrow'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'dragon',
    traits: { ap: 1, armor: 10, rangedReduce: 15, elemRes: { nature: 60, fire: -40 }, k: { m_slam: 1.99, m_moss_splash: 1.55 } },
    signature: 'Green, patient and slowly growing.'
  },
  plague_ghoul: {
    name: 'Plague Ghoul', command: 'Undead', g: 'Pg', role: 'melee',
    wild: 1, hp: 38, pa: 17, ma: 5, attackK: 0.52942, spd: 9, mv: 4, jump: 2, guard: 1,
    ab: ['m_rot_claw', 'm_plague_bite'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'undead',
    traits: { elemRes: { poison: 60, holy: -35, fire: -30 }, k: { m_plague_bite: 0.60883 } },
    signature: 'Wounds it makes do not close.'
  },
  fallen_zealot: {
    name: 'Fallen Zealot', command: 'Undead', g: 'Fz', role: 'melee',
    wild: 1, hp: 38, pa: 17, ma: 5, attackK: 0.51, spd: 9, mv: 4, jump: 2, guard: 1,
    ab: ['m_profane_smite', 'm_fang'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'undead',
    traits: { elemRes: { holy: 60, dark: -30, arcane: -25 }, k: { m_fang: 0.59, m_profane_smite: 2.32 } },
    signature: 'Still praying, to nothing kind.'
  },
  mad_wisp: {
    name: 'Mad Wisp', command: 'Spirit', g: 'Mw', role: 'melee',
    wild: 1.1, hp: 26, pa: 3, ma: 15, attackK: 3, spd: 11, mv: 4, jump: 4, guard: 1,
    ab: ['m_mad_whisper', 'm_drain'],
    arch: 'caster',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'undead',
    traits: { armor: 45, elemRes: { arcane: 40, nature: -30 } },
    signature: 'It tells you things until you believe them.'
  },
  mourning_dryad: {
    name: 'Mourning Dryad', command: 'Spirit', g: 'Md', role: 'melee',
    wild: 1.1, hp: 26, pa: 3, ma: 15, attackK: 3, spd: 11, mv: 4, jump: 4, guard: 1,
    ab: ['m_root_lament', 'm_drain'],
    arch: 'caster',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'undead',
    traits: { armor: 30, elemRes: { nature: 50, fire: -35 } },
    signature: 'Grieving for a wood that is gone.'
  },
  venom_archer: {
    name: 'Venom Archer', command: 'Undead', g: 'Va', role: 'melee',
    wild: 0.95, hp: 26, pa: 19, ma: 3, attackK: 0.47369, spd: 9, mv: 3, jump: 2, guard: 1,
    ab: ['m_venom_arrow', 'm_fang'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'undead',
    traits: { rangedReduce: 20, elemRes: { poison: 60, holy: -25 }, k: { m_fang: 0.54474 } },
    signature: 'Its quiver drips.'
  },
  spellbone_archer: {
    name: 'Spellbone Archer', command: 'Undead', g: 'Sb', role: 'melee',
    wild: 0.95, hp: 26, pa: 19, ma: 3, attackK: 0.3, spd: 9, mv: 3, jump: 2, guard: 1,
    ab: ['m_spell_arrow', 'm_fang'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'undead',
    traits: { rangedReduce: 20, elemRes: { arcane: 50, nature: -30 }, k: { m_fang: 0.35, m_spell_arrow: 2.82 } },
    signature: 'The runes on its bones still work.'
  },
  venom_whelp: {
    name: 'Venom Whelp', command: 'Dragonkin', g: 'Vw', role: 'melee',
    wild: 0.75, hp: 55, pa: 13, ma: 8, attackK: 0.84616, spd: 10, mv: 4, jump: 5, guard: 1,
    ab: ['m_venom_breath', 'm_fang', 'm_tail'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'dragon',
    traits: { ap: 1, armor: 15, elemRes: { poison: 50, arcane: -30 }, k: { m_fang: 0.97308 } },
    signature: 'Young, green and spiteful.'
  },
  shadow_whelp: {
    name: 'Shadow Whelp', command: 'Dragonkin', g: 'Sh', role: 'melee',
    wild: 0.65, hp: 55, pa: 13, ma: 8, attackK: 0.84616, spd: 10, mv: 4, jump: 5, guard: 1,
    ab: ['m_shadow_breath', 'm_fang', 'm_tail'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'dragon',
    traits: { ap: 1, armor: 15, elemRes: { dark: 50, holy: -30 }, k: { m_fang: 0.97308 } },
    signature: 'It hatched somewhere without light.'
  },
  void_drake: {
    name: 'Elder Void Drake', command: 'Dragonkin', g: 'Vd', role: 'melee',
    hp: 200, pa: 14, ma: 10, attackK: 1.07143, spd: 8, mv: 4, jump: 5, guard: 2,
    ab: ['m_void_breath', 'm_tail', 'm_maul', 'm_howl'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'dragon', boss: true,
    traits: { ap: 3, armor: 25, rangedReduce: 10, elemRes: { dark: 60, holy: -30, electric: -10 }, k: { m_tail: 1.39643, m_maul: 1.56072, m_void_breath: 3.46115 } },
    signature: 'Old enough to have forgotten the sun.'
  },
  radiant_drake: {
    name: 'Elder Radiant Drake', command: 'Dragonkin', g: 'Rd', role: 'melee',
    hp: 200, pa: 14, ma: 10, attackK: 1.07143, spd: 8, mv: 4, jump: 5, guard: 2,
    ab: ['m_radiant_breath', 'm_tail', 'm_maul', 'm_howl'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'dragon', boss: true,
    traits: { ap: 3, armor: 25, rangedReduce: 10, elemRes: { holy: 60, dark: -30, electric: -10 }, k: { m_tail: 1.39643, m_maul: 1.56072, m_radiant_breath: 3.46115 } },
    signature: 'Worshipped once, and still expects it.'
  },
  winter_drake: {
    name: 'Elder Winter Drake', command: 'Dragonkin', g: 'Id', role: 'melee',
    hp: 200, pa: 14, ma: 10, attackK: 1.07143, spd: 8, mv: 4, jump: 5, guard: 2,
    ab: ['m_winter_breath', 'm_tail', 'm_maul', 'm_howl'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'dragon', boss: true,
    traits: { ap: 3, armor: 25, rangedReduce: 10, elemRes: { cold: 60, fire: -30, electric: -10 }, k: { m_tail: 1.39643, m_maul: 1.56072, m_winter_breath: 3.46115 } },
    signature: 'It came over the ice, and it has not been cold since.'
  },
  mire_basilisk: {
    name: 'Mire Basilisk', command: 'Horror', g: 'Mb', role: 'melee',
    wild: 0.95, hp: 58, pa: 19, ma: 8, attackK: 0.39, spd: 7, mv: 3, jump: 2, guard: 1,
    ab: ['m_gaze', 'm_fang', 'm_mire_spit'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'dragon',
    traits: { ap: 1, armor: 20, elemRes: { poison: 50, electric: -30 }, k: { m_mire_spit: 0.51, m_fang: 0.46 } },
    signature: 'The water around it is dead.'
  },
  jade_basilisk: {
    name: 'Jade Basilisk', command: 'Horror', g: 'Jb', role: 'melee',
    wild: 1, hp: 58, pa: 19, ma: 8, attackK: 0.68422, spd: 7, mv: 3, jump: 2, guard: 1,
    ab: ['m_jade_gaze', 'm_fang', 'm_spit'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'dragon',
    traits: { ap: 1, armor: 20, elemRes: { nature: 50, fire: -30 }, k: { m_spit: 0.9079 } },
    signature: 'What it looks at takes root.'
  },
  void_maw: {
    name: 'Void Maw', command: 'Horror', g: 'Vm', role: 'melee',
    wild: 0.95, hp: 55, pa: 13, ma: 12, attackK: 0.76924, spd: 8, mv: 3, jump: 2, guard: 1,
    ab: ['m_devour', 'm_gaze', 'm_regrow'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'dragon',
    traits: { ap: 1, elemRes: { dark: 50, holy: -30 }, k: { m_devour: 1.23847 } },
    signature: 'A hole with teeth.'
  },
  fungal_maw: {
    name: 'Fungal Maw', command: 'Horror', g: 'Fm', role: 'melee',
    wild: 1, hp: 55, pa: 13, ma: 12, attackK: 0.76924, spd: 8, mv: 3, jump: 2, guard: 1,
    ab: ['m_maul', 'm_spore_gaze', 'm_regrow'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'dragon',
    traits: { ap: 1, elemRes: { nature: 50, fire: -35 }, k: { m_maul: 1.23847 } },
    signature: 'It breathes out mushrooms.'
  },
  storm_imp: {
    name: 'Storm Imp', command: 'Horror', g: 'Sm', role: 'melee',
    wild: 1.05, hp: 24, pa: 11, ma: 13, attackK: 0.7, spd: 12, mv: 4, jump: 4, guard: 1,
    ab: ['m_spark_dart', 'm_pilfer'],
    arch: 'caster',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'dragon',
    traits: { elemRes: { electric: 50, nature: -30, holy: -30 } },
    signature: 'Its laughter crackles.'
  },
  storm_minotaur: {
    name: 'Storm Minotaur', command: 'Beast', g: 'Sn', role: 'melee',
    hp: 160, pa: 20, ma: 2, attackK: 0.7, spd: 8, mv: 4, jump: 2, guard: 2,
    ab: ['m_great_cleave', 'm_charge', 'm_thunder_roar'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'beast', boss: true,
    traits: { ap: 2, pushImmune: true, elemRes: { electric: 50, nature: -30 } },
    signature: 'It bellows and the sky answers.'
  },
  radiant_eye: {
    name: 'Radiant Eye', command: 'Horror', g: 'Re', role: 'melee',
    wild: 1, hp: 36, pa: 4, ma: 17, attackK: 2, spd: 9, mv: 3, jump: 4, guard: 1,
    ab: ['m_sun_beam', 'm_gaze'],
    arch: 'caster',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'dragon',
    traits: { elemRes: { holy: 50, dark: -30 } },
    signature: 'Too bright to meet.'
  },
  radiant_crowned_slime: {
    name: 'Radiant Crowned Slime', command: 'Horror', g: 'Rc', role: 'melee',
    hp: 220, pa: 11, ma: 15, attackK: 0.9, spd: 6, mv: 2, jump: 1, guard: 2,
    ab: ['m_light_splash', 'm_engulf', 'm_call_brood', 'm_regrow'],
    arch: 'martial',
    equip: { weapons: [], offhand: [], armor: [] },
    selectable: false, monster: true, family: 'dragon', boss: true,
    traits: { ap: 2, rangedReduce: 35, elemRes: { holy: 70, dark: -40 } },
    signature: 'It drank a holy well dry.'
  }
};

// Faction comrades (design/comrade_classes.md): who each is, their own class, and the skills they join knowing (the class's first, free skill
// plus `start`). The id is the unit's `comrade`, and the key their portrait and board art are found by (portraits.js NPC), whatever class they are in.
// Only comrades whose class is built are listed; S.makeComrade builds the unit.
window.GAME_DATA.comrades = {
  nell: { name: 'Nell', faction: 'hearthwatch', cls: 'carter', race: 'human', sex: 'f', start: ['ca_hearth_kettle'] },
  kit: { name: 'Kit Ashby', faction: 'broken_banner', cls: 'outrider', race: 'human', sex: 'm', start: ['or_parting_shot'] },
  corley: { name: 'Wat Corley', faction: 'crown', cls: 'crier', race: 'human', sex: 'm', start: ['cr_read_charges'] },
  marsh: { name: 'Hester Marsh', faction: 'syndicate', cls: 'reckoner', race: 'human', sex: 'f', start: ['rk_call_in'] },
  thorne: { name: 'Brannoc Thorne', faction: 'synod', cls: 'witch_hunter', race: 'human', sex: 'm', start: ['wh_break_word'] }
};

