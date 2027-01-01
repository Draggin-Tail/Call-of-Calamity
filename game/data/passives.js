/* Passive skills. Each character has combatRules.build.passiveSlots open slots; any passive fits any slot.
   Effect vocabulary shared with gear.js:
   statMods  { hp, spd, mv, jump }   added to the primary class stats
   costMods  { move, guard, <abilityId> }   point-cost deltas (floors are in combatRules.build)
   powerMods { <abilityId> | melee | ranged | '*' }   flat power added to damaging abilities
   BEHAVIOURAL passives use  triggers: [{ on, if, limit, effects }]  - the words you can use are listed in combatRules.keywords
   and run by data/triggers.js (shared by the game and the simulator)
   STARTER SET: placeholder content to exercise the slots, tune freely. */
window.GAME_DATA = window.GAME_DATA || {};
window.GAME_DATA.passives = {
  hardy:        { name: 'Hardy',        desc: '+6 max HP.',                       statMods: { hp: 6 } },
  swift:        { name: 'Swift',        desc: '+1 Speed.',                        statMods: { spd: 1 } },
  trailblazer:  { name: 'Trailblazer',  desc: '+1 move range.',                   statMods: { mv: 1 } },
  sharpshooter: { name: 'Sharpshooter', desc: '+2 Physical while wielding a ranged weapon.',      armed: { when: 'ranged', pa: 2 } },

  // ---- equipment passives: unlocks { weapons: [families], armor: [weights], offhand: [types] } add to what the primary class may equip ----
  weapon_block:     { name: 'Weapon Block',     desc: 'You can Guard without a shield.', guard: 1 },
  shield_training:  { name: 'Shield Training',  desc: 'Learn to carry shields (and so Guard).', unlocks: { offhand: ['shield'] } },
  heavy_training:   { name: 'Heavy Armor',      desc: 'Wear heavy armor.', unlocks: { armor: ['heavy'] } },
  medium_training:  { name: 'Medium Armor',     desc: 'Wear medium armor.', unlocks: { armor: ['medium'] } },
  light_training:   { name: 'Light Armor',      desc: 'Wear light armor and robes.', unlocks: { armor: ['light'] } },
  bow_training:     { name: 'Bow Training',     desc: 'Use bows, crossbows and hand crossbows.', unlocks: { weapons: ['bow', 'crossbow', 'handxbow'] } },
  blade_training:   { name: 'Blade Training',   desc: 'Use swords, daggers and katanas.', unlocks: { weapons: ['sword', 'dagger', 'katana'] } },
  heavy_weapons:    { name: 'Heavy Weapons',    desc: 'Use greatswords, mauls and polearms.', unlocks: { weapons: ['greatsword', 'maul', 'polearm'] } },
  arcane_training:  { name: 'Arcane Training', desc: 'Use wands, staves and spellbooks.', unlocks: { weapons: ['wand', 'staff'], offhand: ['book'] } },
  holy_training:    { name: 'Holy Training',    desc: 'Use maces and holy relics.', unlocks: { weapons: ['mace'], offhand: ['relic'] } },
  // ---- Carter (Nell, design/comrade_classes.md) ----
  mule_sense:       { name: 'Mule Sense',       desc: 'The cart regains 10% of its health each turn you end beside it.', muleSense: 1, innateFor: ['carter'] },
  steady_hands:     { name: 'Steady Hands',     desc: 'Your heals on an ally beside the cart cannot be lowered (Wither and the like).', steadyHands: 1 },
  // ---- Reckoner (Hester Marsh, design/comrade_classes.md) ----
  collector:        { name: 'Collector',        desc: 'When a foe under your lien falls, you get 1 more AP on your next turn.', collector: 1, innateFor: ['reckoner'] },
  good_credit:      { name: 'Good Credit',      desc: 'An ally who lands a killing blow while owing AP owes 1 less.', goodCredit: 1 },
  // ---- Crier (Wat Corley, design/comrade_classes.md) ----
  witness:          { name: 'Witness',          desc: 'When anyone breaks your law, they are Marked for 1 turn and you regain 1 mana.', witness: 1, innateFor: ['crier'] },
  steady_voice:     { name: 'Steady Voice',     desc: 'Silence and Stun on you last 1 turn less, so a short one cannot end your law.', shorten: { silence: 1, stun: 1 } },
  // ---- Witch-hunter (Brannoc Thorne, design/comrade_classes.md) ----
  witchfire:        { name: 'Witchfire',        desc: 'Each foe\'s spell that hits you or lands within 2 hexes gives 1 Witchfire (up to 4). Your next damage skill spends it all: +20% damage each. It fades by 1 at the end of a turn that gave you none.', witchfire: 1, innateFor: ['witch_hunter'] },
  steel_mind:       { name: 'Steel Mind',       desc: 'Immune to Charm and Confused.', statusImmune: ['charm', 'confused'] },
  // ---- Outrider (Kit Ashby, design/comrade_classes.md) ----
  long_odds:        { name: 'Long Odds',        desc: 'For each foe within 3 hexes beyond your allies there: +10% damage dealt and 5% less damage taken (up to 4).', longOdds: 1, innateFor: ['outrider'] },
  saddle_born:      { name: 'Saddle-Born',      desc: 'Climbing up a ledge costs no extra move.', saddle: 1 },
  martial_arts:     { name: 'Martial Arts',     desc: '+3 Physical and +6% crit while unarmed or wielding fist weapons such as hand wraps.', armed: { when: 'fist', pa: 3, crit: 6 } },

  // ---- behavioural passives: triggers -> [{ on, if, limit, effects }]  (vocabulary: combatRules.keywords) ----
  vanguard_momentum: { name: 'Vanguard Momentum', desc: 'Killing a unit on your own turn refunds 1 AP (once per turn).',
    triggers: [ { on: 'onKill', if: { isOwnTurn: true }, limit: 'oncePerTurn', effects: [ { type: 'refundAP', amount: 1 } ] } ] },
  opportunist: { name: 'Opportunist', desc: 'Allies on the side hexes behind your target also trigger your flank bonus.',
    triggers: [ { on: 'onFlankCheck', effects: [ { type: 'flankHexes', value: 'rear3' } ] } ] },
  inner_peace: { name: 'Inner Peace', desc: 'At end of turn, heal 55% Physical as HP per unspent AP and cleanse 1 negative status.',
    triggers: [
      { on: 'onTurnEnd', if: { unspentAPAtLeast: 1 }, effects: [ { type: 'heal', target: 'self', amount: { x: 0.55, stat: 'physical' }, scaleBy: 'unspentAP' } ] },
      { on: 'onTurnEnd', effects: [ { type: 'cleanse', target: 'self', count: 1 } ] } ] },
  overwatch: { name: 'Overwatch', desc: 'End your turn with 2+ AP unspent to arm an interrupt: the first enemy that moves within 5 hexes (plus your Aim) takes 75% Physical as damage. Expires at the start of your next turn.',
    triggers: [ { on: 'onTurnEnd', if: { unspentAPAtLeast: 2 }, effects: [
      { type: 'armInterrupt', label: 'overwatch', on: 'onEnemyMoveNear', if: { withinHexesAim: 5, subjectIsEnemy: true },
        effects: [ { type: 'damage', target: 'subject', amount: { x: 0.75, stat: 'physical' } } ] } ] } ] },
  overflowing_grace: { name: 'Overflowing Grace', desc: 'Overhealing from your heals becomes a shield on the target, up to 90% Magic.',
    triggers: [ { on: 'onHealOverflow', effects: [ { type: 'shield', target: 'target', scaleBy: 'overflow', max: { x: 0.9, stat: 'magic' } } ] } ] },
  ancestral_link: { name: 'Ancestral Link', desc: 'When an ally within 2 hexes takes damage, reduce it by 20% Magic. You take 3% of your max HP.',
    triggers: [ { on: 'onAllyDamaged', if: { withinHexes: 2, damageAtLeast: 1 }, effects: [
      { type: 'modifyDamage', flat: { x: -0.2, stat: 'magic' } }, { type: 'damage', target: 'self', amount: { hp: 0.03 }, direct: true } ] } ] },
  spellweaver: { name: 'Spellweaver', desc: 'Using 2 distinct abilities in one turn refunds 1 AP (once per turn).',
    triggers: [ { on: 'onAbilityUsed', if: { distinctAbilitiesThisTurn: 2 }, limit: 'oncePerTurn', effects: [ { type: 'refundAP', amount: 1 } ] } ] },
  soul_harvest: { name: 'Soul Harvest', desc: 'Whenever any unit dies, heal 45% Magic as HP and gain Haste for 1 turn.',
    triggers: [ { on: 'onAnyDeath', effects: [ { type: 'heal', target: 'self', amount: { x: 0.45, stat: 'magic' } }, { type: 'applyStatus', target: 'self', status: 'haste', turns: 1 } ] } ] },

  // =====================================================================================
  // CLASS PASSIVES (draft). Each class has a short list (passiveLists below): 2 for entry classes, 3 for Tier 2 and Tier 3.
  // Passives are learned with JP from the list of the class that teaches them, then work in either of the two passive slots
  // whatever class the unit is playing (FFT style). No capstones. Inspired by FFT / FFTA / FFTA2 reactions, supports and
  // movement skills, folded into one category. Every number is a first guess: keep them small, the sim run per passive comes later.
  // =====================================================================================
  // ---- entry ----
  mending_touch:   { name: 'Mending Touch',   desc: '+1 Magic.', maBonus: 1 },
  deep_well:       { name: 'Deep Well',       desc: '+4 mana.', statMods: { mana: 4 } },
  // ---- tier 2: melee and tanks ----
  counterstrike:   { name: 'Counterstrike',   desc: 'When hit in melee, strike back for 25% Physical as damage (once per turn).',
    triggers: [ { on: 'onDamaged', if: { withinHexes: 1, abilityTag: 'melee' }, limit: 'oncePerTurn', effects: [ { type: 'damage', target: 'attacker', amount: { x: 0.25, stat: 'physical' } } ] } ] },
  cover:           { name: 'Cover',           desc: 'When an ally within 1 hex takes a hit of at least 10% of your max HP, they take 10% less and you take 2% of your max HP.',
    triggers: [ { on: 'onAllyDamaged', if: { withinHexes: 1, damageAtLeast: { hp: 0.1 } }, effects: [ { type: 'modifyDamage', mult: 0.9 }, { type: 'damage', target: 'self', amount: { hp: 0.02 }, direct: true } ] } ] },
  rune_catcher:    { name: 'Rune Catcher',    desc: 'A fire, cold or electric hit from a foe gives you a free stack of that rune, once per foe each turn. A held rune resists its element (25%, 50%, then you absorb it).' },
  runeforged:      { name: 'Runeforged',      desc: 'Half of your Physical is added to your Magic.', paToMa: 0.5 },
  spellward:       { name: 'Spellward',       desc: 'After an elemental hit on you, your next weapon hit adds that element: 40% of Magic.', n: { k: 0.4 } },
  raw_nerve:       { name: 'Raw Nerve',       desc: 'Hitting a unit while Reckless heals 50% Physical as HP (once per turn).',
    triggers: [ { on: 'onHit', if: { selfHasStatus: 'reckless' }, limit: 'oncePerTurn', effects: [ { type: 'heal', target: 'self', amount: { x: 0.5, stat: 'physical' } } ] } ] },
  agony_edge:      { name: 'Agony Edge',      desc: 'Pain Is Power: each debuff on you adds 10% Physical damage.', painK: 0.1 },
  // ---- tier 2: ranged ----
  quick_draw:      { name: 'Quick Draw',      desc: 'Start the battle with Haste for 1 turn.',
    triggers: [ { on: 'onBattleStart', effects: [ { type: 'applyStatus', target: 'self', status: 'haste', turns: 1 } ] } ] },
  entrench:        { name: 'Entrench',        desc: 'End your turn without having moved to gain a shield of 35% Physical.',
    triggers: [ { on: 'onTurnEnd', if: { selfHasMoved: false }, effects: [ { type: 'shield', target: 'self', amount: { x: 0.35, stat: 'physical' } } ] } ] },
  keen_eye:        { name: 'Keen Eye',        desc: '+6% crit chance.', crit: 6 },
  predator_instinct: { name: 'Predator Instinct', desc: 'Hits on targets under 50% HP deal 20% Physical as extra damage.',
    triggers: [ { on: 'onHit', if: { subjectHpBelowPct: 50 }, effects: [ { type: 'damage', target: 'victim', amount: { x: 0.2, stat: 'physical' } } ] } ] },
  woodcraft:       { name: 'Woodcraft',       desc: 'Climb or drop 1 extra level per step.', statMods: { jump: 1 } },
  trophy_hunter:   { name: 'Trophy Hunter',   desc: 'Killing a unit on your turn reduces the cooldowns of your abilities by 1.',
    triggers: [ { on: 'onKill', if: { isOwnTurn: true }, limit: 'oncePerTurn', effects: [ { type: 'reduceCooldown', amount: 1, target: 'self' } ] } ] },
  // ---- tier 2: healers and casters ----
  purity:          { name: 'Purity',          desc: 'At the start of your turn, remove 1 negative status from yourself.',
    triggers: [ { on: 'onTurnStart', effects: [ { type: 'cleanse', target: 'self', count: 1 } ] } ] },
  verdant_mantle:  { name: 'Verdant Mantle',  desc: 'Start the battle with Regen for 6 turns: 9% of your max HP each turn.',
    triggers: [ { on: 'onBattleStart', effects: [ { type: 'applyStatus', target: 'self', status: 'regen', payload: [6, { pct: 9 }] } ] } ] },
  nature_bond:     { name: 'Nature Bond',     desc: '+3% mana regeneration.', statMods: { manaRegen: 1 } },
  spirit_ward:     { name: 'Spirit Ward',     desc: '+4% Resist.', res: 4 },
  warding_drum:    { name: 'Warding Drum',    desc: 'At the start of the battle every ally gains a shield of 30% Magic.',
    triggers: [ { on: 'onBattleStart', effects: [ { type: 'shield', target: 'allAllies', amount: { x: 0.3, stat: 'magic' } } ] } ] },
  life_tap:        { name: 'Life Tap',        desc: 'Heal 15% Magic as HP when you deal damage (once per turn).',
    triggers: [ { on: 'onHit', limit: 'oncePerTurn', effects: [ { type: 'heal', target: 'self', amount: { x: 0.15, stat: 'magic' } } ] } ] },
  festering_touch: { name: 'Festering Touch', desc: 'Your first hit each turn poisons the target: 15% Magic as damage for 4 turns.',
    triggers: [ { on: 'onHit', limit: 'oncePerTurn', effects: [ { type: 'applyStatus', target: 'victim', status: 'poison', payload: [4, { x: 0.15, stat: 'magic' }] } ] } ] },
  fleet_mind:      { name: 'Fleet Mind',      desc: 'Your casts land sooner: 20% off every cast time.', statMods: { castHaste: 20 } },
  hex_weaver:      { name: 'Hex Weaver',      desc: 'Arcane abilities that hit also slow the target for 1 turn.',
    triggers: [ { on: 'onHit', if: { abilityTag: 'arcane' }, effects: [ { type: 'applyStatus', target: 'victim', status: 'slow', turns: 1 } ] } ] },
  clear_mind:      { name: 'Clear Mind',      desc: 'When a status lands on you, remove 1 negative status (once per turn).',
    triggers: [ { on: 'onStatusApplied', limit: 'oncePerTurn', effects: [ { type: 'cleanse', target: 'self', count: 1 } ] } ] },
  encore_ready:    { name: 'Encore Ready',    desc: 'Song abilities reduce your longest cooldown by 1 (once per turn).',
    triggers: [ { on: 'onAbilityUsed', if: { abilityTag: 'song' }, limit: 'oncePerTurn', effects: [ { type: 'reduceCooldown', amount: 1, longest: true, target: 'self' } ] } ] },
  // ---- tier 3 ----
  martyr:          { name: 'Martyr',          desc: 'When an ally within 2 hexes takes a hit of at least 15% of your max HP, reduce it by 45% Physical. You take 5% of your max HP.',
    triggers: [ { on: 'onAllyDamaged', if: { withinHexes: 2, damageAtLeast: { hp: 0.15 } }, effects: [ { type: 'modifyDamage', flat: { x: -0.45, stat: 'physical' } }, { type: 'damage', target: 'self', amount: { hp: 0.05 }, direct: true } ] } ] },
  blessed_armor:   { name: 'Blessed Armor',   desc: '+4% armor and +4% Resist.', armor: 4, res: 4 },
  rallying_cry:    { name: 'Victory Shout',   desc: 'Killing a unit gives every ally a shield of 25% Physical (once per turn).',
    triggers: [ { on: 'onKill', limit: 'oncePerTurn', effects: [ { type: 'shield', target: 'allAllies', amount: { x: 0.25, stat: 'physical' } } ] } ] },
  bark_skin:       { name: 'Bark Skin',       desc: '+5% armor.', armor: 5 },
  fortified:       { name: 'Fortified',       desc: '+8 max HP.', statMods: { hp: 8 } },
  dark_pact:       { name: 'Dark Pact',       desc: 'Heal 25% Physical as HP when you deal damage (once per turn).',
    triggers: [ { on: 'onHit', limit: 'oncePerTurn', effects: [ { type: 'heal', target: 'self', amount: { x: 0.25, stat: 'physical' } } ] } ] },
  grim_resolve:    { name: 'Grim Resolve',    desc: 'Once per battle, a killing blow leaves you at 1 HP.',
    triggers: [ { on: 'onLethalDamage', limit: 'oncePerBattle', effects: [ { type: 'preventDeath', keepHp: 1 } ] } ] },
  bloodied_rage:   { name: 'Bloodied Rage',   desc: 'When you drop to the bloodied threshold, gain a shield of 60% Physical.',
    triggers: [ { on: 'onBloodied', limit: 'oncePerBattle', effects: [ { type: 'shield', target: 'self', amount: { x: 0.6, stat: 'physical' } } ] } ] },
  sanguine_vigor:  { name: 'Sanguine Vigor',  desc: 'Killing a unit heals 60% Physical as HP (once per turn).',
    triggers: [ { on: 'onKill', limit: 'oncePerTurn', effects: [ { type: 'heal', target: 'self', amount: { x: 0.6, stat: 'physical' } } ] } ] },
  crimson_hide:    { name: 'Crimson Hide',    desc: '+4% armor, and +10% armor and +10% Resist while Bloodied.', armor: 4, bloodiedArmor: 10, bloodiedRes: 10 },
  pack_hunter:     { name: 'Pack Hunter',     desc: 'Hits while flanking deal 15% Physical as extra damage.',
    triggers: [ { on: 'onHit', if: { isFlanking: true }, effects: [ { type: 'damage', target: 'victim', amount: { x: 0.15, stat: 'physical' } } ] } ] },
  wild_vitality:   { name: 'Wild Vitality',   desc: '+8 max HP.', statMods: { hp: 8 } },
  spell_ward:      { name: 'Spell Ward',      desc: '+5% Resist.', res: 5 },
  buff_breaker:    { name: 'Buff Breaker',    desc: 'Ranged hits strip 1 positive status from the target (once per turn).',
    triggers: [ { on: 'onHit', if: { abilityTag: 'ranged' }, limit: 'oncePerTurn', effects: [ { type: 'stripBuffs', count: 1, target: 'victim' } ] } ] },
  cliff_runner:    { name: 'Cliff Runner',    desc: 'Climb or drop 2 extra levels per step.', statMods: { jump: 2 } },
  ki_focus:        { name: 'Ki Focus',        desc: '+5% crit chance.', crit: 5 },
  shroud:          { name: 'Shroud',          desc: 'Killing a unit on your turn makes you Vanished (once per turn).',
    triggers: [ { on: 'onKill', if: { isOwnTurn: true }, limit: 'oncePerTurn', effects: [ { type: 'applyStatus', target: 'self', status: 'vanish', turns: 1 } ] } ] },
  venom_coat:      { name: 'Venom Coat',      desc: 'Your first flanking hit each turn poisons the target: 100% Magic as damage for 6 turns.',
    triggers: [ { on: 'onHit', if: { isFlanking: true }, limit: 'oncePerTurn', effects: [ { type: 'applyStatus', target: 'victim', status: 'poison', payload: [6, { x: 1, stat: 'magic' }] } ] } ] },
  arcane_arrow:    { name: 'Arcane Arrow',    desc: '+0.4 Magic, and 1.5 more while wielding a ranged weapon.', maBonus: 0.4, armed: { when: 'ranged', ma: 1.5 } },
  spirit_shield:   { name: 'Spirit Shield',   desc: 'Hits of at least 20% of your max HP are reduced by 15%.',
    triggers: [ { on: 'onDamaged', if: { damageAtLeast: { hp: 0.2 } }, effects: [ { type: 'modifyDamage', mult: 0.85 } ] } ] },
  righteous_fury:  { name: 'Righteous Fury',  desc: 'Killing a unit on your turn grants Haste for 1 turn (once per turn).',
    triggers: [ { on: 'onKill', if: { isOwnTurn: true }, limit: 'oncePerTurn', effects: [ { type: 'applyStatus', target: 'self', status: 'haste', turns: 1 } ] } ] },
  iron_faith:      { name: 'Iron Faith',      desc: '+5% Resist.', res: 5 },
  absolution:      { name: 'Absolution',      desc: 'Your heals remove 1 negative status from the target (once per turn).',
    triggers: [ { on: 'onHeal', limit: 'oncePerTurn', effects: [ { type: 'cleanse', target: 'target', count: 1 } ] } ] },
  storm_surge:     { name: 'Storm Surge',     desc: 'A Static discharge you cause restores 5% of your mana.',
    triggers: [ { on: 'onDischarge', effects: [ { type: 'gainManaPct', pct: 5, target: 'self' } ] } ] },
  thunder_veil:    { name: 'Thunder Veil',    desc: '+15% Electric and Cold Resist.', elemRes: { electric: 15, cold: 15 } },
  charge_rush:     { name: 'Charge Rush',     desc: 'After you move, gain 1 Shadow Charge (once per turn).',
    triggers: [ { on: 'onMove', limit: 'oncePerTurn', effects: [ { type: 'gainShade', amount: 1, target: 'self' } ] } ] },
  arcane_edge:     { name: 'Arcane Edge',     desc: '+0.3 Magic, and +0.5 Physical while wielding a melee weapon, or none.', armed: { when: 'melee', pa: 0.5 }, maBonus: 0.3 },

  // =====================================================================================
  // THE CLASS OVERHAUL (design/build_spec_2026-12-22.md, phase 2). Four passives a class, the first in passiveLists innate. Those below with no fields
  // of their own are rules in loadout.js (L.pv), read by the game, the simulator and the AI alike; `n` holds their numbers.
  // =====================================================================================
  not_today:       { name: 'Not Today',       desc: 'Once a battle, when you drop to the bloodied threshold: shake off every harmful status and heal 20% of your max HP.',
    triggers: [ { on: 'onBloodied', limit: 'oncePerBattle', effects: [ { type: 'cleanse', target: 'self', count: 99 }, { type: 'heal', target: 'self', amount: { hp: 0.2 } } ] } ] },
  shield_brother:  { name: 'Shield Brother',  desc: 'While you stand next to an ally, you and every ally beside you take 10% less damage.', n: { cut: 10 } },
  light_feet:      { name: 'Light Feet',      desc: 'You leave a foe\'s reach without being struck, and never set off traps.' },
  spotter:         { name: 'Spotter',         desc: 'A foe you damage cannot hide from your side until its next turn ends.',
    triggers: [ { on: 'onHit', if: { subjectIsEnemy: true }, effects: [ { type: 'applyStatus', target: 'victim', status: 'spotted', turns: 1 } ] } ] },
  lifted_spirits:  { name: 'Lifted Spirits',  desc: 'Allies you heal get +1 Move on their next turn.' },
  faithful:        { name: 'Faithful',        desc: 'Each harmful status your skills cleanse restores 6% of your mana.', n: { mana: 6 } },
  stored_breath:   { name: 'Stored Breath',   desc: 'Each AP you leave unspent restores 6% of your mana.', n: { mana: 6 } },
  attunement:      { name: 'Attunement',      desc: 'Your elemental skills have a 50% chance to add 1 stack of that element\'s resist penalty (-10%) to each foe they hit.', n: { chance: 0.5, turns: 2 } },
  battle_tested:   { name: 'Battle Tested',   desc: 'Each different foe you hit in a turn gives +8% armor until your next turn (up to 16%).', n: { armor: 8, max: 2 } },
  follow_through:  { name: 'Follow Through',  desc: 'Once a turn, when an ally shoves a foe next to you, you strike it with your Attack.' },
  anchored:        { name: 'Anchored',        desc: 'While you have a shield, you cannot be pushed or pulled.' },
  off_balance:     { name: 'Off Balance',     desc: 'Foes you push or pull are Exposed (-10% armor, 2 turns).', n: { turns: 2 } },
  living_cover:    { name: 'Living Cover',    desc: 'A foe cannot aim a ranged attack at an ally standing directly behind you.' },
  pile_on:         { name: 'Pile On',         desc: 'Once a round, when an ally hits a Stunned or Rooted foe beside you, you strike it with your Attack.' },
  thick_of_it:     { name: 'Thick of It',     desc: 'You deal 7% more damage for each foe next to you (up to 28%).', n: { per: 0.07, max: 4 } },
  volatile_blood:  { name: 'Volatile Blood',  desc: 'When you Burn a Poisoned foe, its poison deals a turn of damage at once.' },
  spellfist:       { name: 'Spellfist',       desc: 'Each spell you use builds 1 Flow, and your next finisher deals damage of that spell\'s element.' },
  momentum:        { name: 'Momentum',        desc: 'After you move 3 or more hexes in a turn, your first hit shoves the foe 1 hex.', n: { hexes: 3 } },
  suppression:     { name: 'Suppression',     desc: 'Foes hit by your area attacks lose their Guard and cannot strike back until their next turn.' },
  unbroken:        { name: 'Unbroken',        desc: 'While you have not moved since your turn began, nothing can interrupt your casts.' },
  blood_in_the_water: { name: 'Blood in the Water', desc: 'When your Quarry falls, the nearest foe becomes your Quarry for 2 turns.', n: { turns: 2 } },
  vow_of_mercy:    { name: 'Vow of Mercy',    desc: 'You deal 40% less damage. Your heals and shields are 40% stronger.', n: { dealt: 0.6, give: 1.4 } },
  creeping_growth: { name: 'Creeping Growth', desc: 'When you give an ally Regeneration, it also spreads to one ally beside them at half strength.', n: { share: 0.5 } },
  lasting_ground:  { name: 'Lasting Ground',  desc: 'Ground effects and zones you make last 1 turn longer.', n: { turns: 1 } },
  walking_totem:   { name: 'Walking Totem',   desc: 'You carry the aura of the last totem you planted, at 30% strength, wherever you go.', n: { share: 0.3 } },
  shatter_point:   { name: 'Shatter Point',   desc: 'Foes you Freeze can be shattered: the next weapon hit on one from your side deals 50% more damage and ends the Freeze.', n: { mult: 1.5 } },
  teleport:        { name: 'Teleport',        desc: 'Your Move takes you straight there: height, walls, water and foes in the way do not matter. You can aim past your Move range, but each extra hex has a 10% chance to fail. A failed Teleport leaves you where you are and uses up your Move. Root and Pin still stop it.', n: { miss: 10 }, jpCost: 1000 },   // user, 2027-01-01: as in FFT
  standing_ritual: { name: 'Standing Ritual', desc: 'If you have not moved this turn, your casts land sooner: 20% off the cast time.', n: { haste: 20 } },
  shared_soul:     { name: 'Shared Soul',     desc: 'Creatures you summon have the passive in your other slot.' },
  reflected:       { name: 'Reflected',       desc: 'Buffs you give to others also touch you, for half as long (shields at half strength).' },
  syncopation:     { name: 'Syncopation',     desc: 'A weapon attack or skill after a spell, or a spell after a weapon, deals 15% more damage.', n: { mult: 1.15 } },
  tempo:           { name: 'Tempo',           desc: 'If an ally acts right after you, they get +1 Move that turn.' },
  crowd_work:      { name: 'Crowd Work',      desc: 'A buff that reaches 2 or more allies returns half its mana.', n: { share: 0.5 } },
  spreading_dread: { name: 'Spreading Dread', desc: 'When you Fear a foe, the foes beside it catch its newest other harmful status.' },
  dread_armor:     { name: 'Dread Armor',     desc: '+5% armor for each foe next to you with a harmful status (up to 15%).', n: { armor: 5, max: 3 } },
  afterimage:      { name: 'Afterimage',      desc: 'After you blink or step through a rift, your next weapon hit counts as flanking.' },
  from_nowhere:    { name: 'From Nowhere',    desc: 'Spells you cast from Vanish are critical hits.' },
  pass_the_torch:  { name: 'Pass the Torch',  desc: 'End your turn with 2 or more AP unspent, and the next ally to act gets 1 more AP.', n: { ap: 2 } },
  lead_by_example: { name: 'Lead by Example', desc: 'A foe you hit takes 15% more damage from the next ally who hits it.', n: { mult: 1.15 } },
  lingering_wounds: { name: 'Lingering Wounds', desc: 'Your first hit each turn makes the foe\'s Poison and Bleed last 1 turn longer.' },
  lone_wolf:       { name: 'Lone Wolf',       desc: 'With no ally within 2 hexes you deal 20% more damage, but your allies cannot heal you.', n: { mult: 1.2, r: 2 } },
  practiced_mixer: { name: 'Practiced Mixer', desc: 'A mixture different from your last one costs 1 less mana.' },
  iron_stomach:    { name: 'Iron Stomach',    desc: 'Poison can\'t take hold of you, and you have +5% Resist.', res: 5, statusImmune: ['poison'] },
  resonance:       { name: 'Slow Release',    desc: 'Buffs you give last 1 turn longer.' },
  chorus:          { name: 'Bedside Manner',  desc: 'With 2 or more allies next to you, your heals and shields are 20% stronger.', n: { give: 1.2 } },
  spellstring:     { name: 'Spellstring',     desc: 'With a bow or crossbow in hand, your ranged spells reach as far as the weapon does.' },
  leyline_shot:    { name: 'Leyline Shot',    desc: 'Once per skill, a weapon hit on a foe with a resist penalty restores 5% of your mana.', n: { mana: 5 } },
  spell_primer:    { name: 'Spell Primer',    desc: 'After an elemental spell, your next weapon hit adds 1 stack of that element\'s resist penalty (-10%, 2 turns).', n: { turns: 2 } },
  avenger:         { name: 'Avenger',         desc: 'When an ally falls, you get 1 more AP (now, or on your next turn) and the killer is Judged for 3 turns.', n: { turns: 3 } },
  blood_casting:   { name: 'Blood Casting',   desc: 'Short of mana, you pay the rest in blood: 1.5% of your max HP for each point. Never your last HP.', n: { hp: 0.015 } },
  ground_eater:    { name: 'Ground Eater',    desc: 'Your weapon hits take on the ground you stand on: fire adds Burn, thorns and briars Bleed, holy ground 20% Magic as Holy damage, water Static, ice Chill. From vines, the hit lashes one other foe near it for 20% Physical.', n: { dot: 0.15, turns: 2, holy: 0.2, lash: 0.2 } },
  overgrown:       { name: 'Overgrown',       desc: 'End your turn on ground you made to gain a stack of Thorns (2 turns).', n: { turns: 2 } },
  thornhide:       { name: 'Thornhide',       desc: 'Each weapon attack or skill that hits you gives you a stack of Thorns (2 turns).', n: { turns: 2 } },
  demolisher:      { name: 'Demolisher',      desc: 'You deal 30% more damage to shielded foes, totems and objects.', n: { mult: 1.3 } },
  anvil:           { name: 'Anvil',           desc: 'A foe pushed into you takes double crash damage.' },
  line_breaker:    { name: 'Line Breaker',    desc: 'Hitting 2 or more foes with one skill gives you a shield of 40% Physical.', n: { shield: 0.4 } },
  from_on_high:    { name: 'From On High',    desc: 'Everything you do from higher ground, spells too, deals 10% more damage for each level (up to 30%).', n: { per: 0.1, max: 3 } },
  measured_breath: { name: 'Measured Breath', desc: 'Each AP you leave unspent gives +8% crit chance on your next turn.', n: { crit: 8 } },
  mana_leech:      { name: 'Mana Leech',      desc: 'Each weapon hit takes 5% of the foe\'s max mana (at least 1) and gives it to you.', n: { mana: 0.05 } },
  pathfinder:      { name: 'Pathfinder',      desc: 'Allies who follow the path of your last move ignore rough ground, climbs and deep going.' },
  pack_tactics:    { name: 'Pack Tactics',    desc: 'You and your summons flank a foe beside you whenever another ally is also next to it, on any side.' },
  blood_scent:     { name: 'Blood Scent',     desc: '+2 Move when the move brings you closer to a Bloodied foe.', n: { mv: 2 } },
  tithe:           { name: 'Tithe',           desc: 'Your hits heal your most wounded ally for 20% of the damage dealt.', n: { share: 0.2 } },
  serene_aura:     { name: 'Serene Aura',     desc: 'Harmful statuses on allies next to you run out twice as fast.' },
  still_point:     { name: 'Still Point',     desc: 'End your turn without attacking to gain +12% armor and Resist until your next turn.', n: { armor: 12 } },
  death_rattle:    { name: 'Death Rattle',    desc: 'When you kill a foe, its harmful statuses jump to the nearest other foe. Stun, Freeze, sleep and Charm do not.' },
  chain_reaction:  { name: 'Chain Reaction',  desc: 'A Static discharge you cause gives each foe beside it 1 stack of Static.' },
  tailwind:        { name: 'Tailwind',        desc: 'Using a spell gives you +1 Move for 2 turns.' }
};

// Which passives each class teaches (learned with JP). Each passive appears in exactly one list.
window.GAME_DATA.passiveLists = {
  // four a class: the first is innate (free on its own class; others unlock it there and slot it)
  squire:       ['not_today', 'shield_brother', 'shield_training', 'hardy'],
  scout:        ['light_feet', 'spotter', 'bow_training', 'trailblazer'],
  acolyte:      ['lifted_spirits', 'faithful', 'holy_training', 'mending_touch'],
  apprentice:   ['stored_breath', 'attunement', 'arcane_training', 'deep_well'],
  warrior:      ['battle_tested', 'follow_through', 'counterstrike', 'heavy_weapons'],
  bulwark:      ['anchored', 'off_balance', 'living_cover', 'heavy_training'],
  berserker:    ['raw_nerve', 'agony_edge', 'pile_on', 'thick_of_it'],
  rogue:        ['swift', 'opportunist', 'volatile_blood', 'blade_training'],
  monk:         ['martial_arts', 'spellfist', 'momentum', 'inner_peace'],
  archer:       ['sharpshooter', 'suppression', 'quick_draw', 'keen_eye'],
  marksman:     ['overwatch', 'unbroken', 'entrench', 'medium_training'],
  tracker:      ['blood_in_the_water', 'predator_instinct', 'trophy_hunter', 'woodcraft'],
  cleric:       ['overflowing_grace', 'vow_of_mercy', 'purity', 'light_training'],
  druid:        ['verdant_mantle', 'creeping_growth', 'lasting_ground', 'nature_bond'],
  shaman:       ['walking_totem', 'ancestral_link', 'warding_drum', 'spirit_ward'],
  wizard:       ['spellweaver', 'shatter_point', 'standing_ritual', 'teleport'],
  necro:        ['soul_harvest', 'shared_soul', 'life_tap', 'festering_touch'],
  enchanter:    ['hex_weaver', 'reflected', 'fleet_mind', 'clear_mind'],
  alchemist:    ['practiced_mixer', 'resonance', 'chorus', 'iron_stomach'],
  shadowknight: ['dark_pact', 'spreading_dread', 'grim_resolve', 'dread_armor'],
  shadowmage:   ['charge_rush', 'afterimage', 'arcane_edge', 'from_nowhere'],
  warlord:      ['rallying_cry', 'pass_the_torch', 'vanguard_momentum', 'lead_by_example'],
  assassin:     ['shroud', 'lingering_wounds', 'lone_wolf', 'venom_coat'],
  bard:         ['encore_ready', 'syncopation', 'tempo', 'crowd_work'],   // the Songweaver
  spellbow:     ['arcane_arrow', 'spellstring', 'leyline_shot', 'spell_primer'],
  paladin:      ['martyr', 'avenger', 'blessed_armor', 'weapon_block'],
  blood_knight: ['bloodied_rage', 'blood_casting', 'sanguine_vigor', 'crimson_hide'],
  warden:       ['ground_eater', 'overgrown', 'thornhide', 'bark_skin'],
  siegebreaker: ['demolisher', 'anvil', 'line_breaker', 'fortified'],
  zen_archer:   ['cliff_runner', 'from_on_high', 'measured_breath', 'ki_focus'],
  ranger:       ['buff_breaker', 'mana_leech', 'spell_ward', 'pathfinder'],
  beastlord:    ['pack_tactics', 'pack_hunter', 'wild_vitality', 'blood_scent'],
  ascetic:      ['tithe', 'spirit_shield', 'serene_aura', 'still_point'],
  inquisitor:   ['death_rattle', 'absolution', 'righteous_fury', 'iron_faith'],
  stormcaller:  ['storm_surge', 'chain_reaction', 'thunder_veil', 'tailwind'],
  sentinel:     ['rune_catcher', 'runeforged', 'cover', 'spellward'],   // the Rune Guard
  outrider:     ['saddle_born'],
  witch_hunter: ['steel_mind'],
  crier:        ['steady_voice'],
  reckoner:     ['good_credit'],
  carter:       ['steady_hands']
};
// Base JP cost by the tier of the teaching class (a first guess; training passives could be cheaper). Also tags each passive with its teacher.
(function () {
  const P = window.GAME_DATA.passives, L = window.GAME_DATA.passiveLists, base = { 1: 150, 2: 250, 3: 400 };
  const tierOf = { squire: 1, scout: 1, acolyte: 1, apprentice: 1 };
  const T3 = ['paladin','warlord','warden','siegebreaker','shadowknight','blood_knight','beastlord','ranger','zen_archer','assassin','bard','spellbow','ascetic','inquisitor','stormcaller','shadowmage'];
  T3.forEach(c => tierOf[c] = 3);
  for (const c of Object.keys(L)) { const t = tierOf[c] || 2; L[c].forEach(id => { if (P[id]) { P[id].teacher = c; P[id].jp = P[id].jpCost || base[t]; } }); }   // jpCost: a passive priced on its own
  // the first of four is the class's innate
  const C = window.GAME_DATA.classes || {};
  for (const c of Object.keys(L)) if (L[c].length === 4 && P[L[c][0]]) { P[L[c][0]].innate = c; if (C[c]) C[c].innate = Array.from(new Set([L[c][0], ...(C[c].innate || [])])); }
  // Passives the overhaul dropped, by the class that taught them: an old save gets the JP back (GAME_SAVE.repair)
  window.GAME_DATA.passivesGone = { sentinel: ['steady_guard', 'stalwart'], warrior: ['keen_edge'], bulwark: ['unyielding', 'iron_resolve'], berserker: ['scarred_hide'], monk: ['sure_footed', 'focus_chi'], druid: ['wild_growth'], wizard: ['arcane_power', 'elemental_focus'],
    bard: ['rallying_tune', 'nimble_fingers', 'resonant_voice', 'mellow_ward', 'harmony', 'war_poet'], warlord: ['battle_hardened'], warden: ['rooted'], siegebreaker: ['siege_craft', 'breaker_force'], shadowknight: ['unholy_vigor'], beastlord: ['feral_instinct'], ranger: ['trail_sense'],
    zen_archer: ['high_ground'], assassin: ['lethal_precision'], spellbow: ['temporal_grace', 'blink_step'], ascetic: ['lotus_step'], stormcaller: ['tempest_mind'], shadowmage: ['shadow_veil'] };
  window.GAME_DATA.passiveJP = c => base[tierOf[c] || 2];
})();
