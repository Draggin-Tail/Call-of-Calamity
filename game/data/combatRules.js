/* Global combat constants, status definitions, terrain rules and the default battlefield.
   Values are copied from the prototype engine; entries marked (engine) are the ones the engine currently hard-codes. */
window.GAME_DATA = window.GAME_DATA || {};
window.GAME_DATA.combatRules = {
  grid: { width: 8, height: 8, layout: 'hex-odd-r' },

  turn: {                                  // (engine) nextTurn / endTurn / queue
    pointsPerTurn: 4,
    moveCost: 2,                           // flat, however many tiles
    meterThreshold: 100,                   // a unit acts when its meter reaches this
    startingMeter: 0,
    meterPenaltyPerPointSpent: 10,         // after a turn the meter resets to -(points spent) x this
    minSpeed: 3,                           // effective Speed never drops below this
    tiebreak: 'player-first',
    previewQueueLength: 9,                 // turn-order bar length
    previewRestingMeter: -20               // assumed meter for other units when projecting the queue
  },

  quarry: { damageMultiplier: 1.25 },
  longOdds: { radius: 3, max: 4, dealt: 0.10, taken: 0.05 },
  cart: { hpMult: 1.25, mend: 0.25, lanternMult: 2, lanternReach: 2, breakCooldown: 3, mule: 0.1, maxStep: 1 },   // Carter (Nell): the cart
  liens: { lienTurns: 3, lienMax: 5, liensHeld: 2, dazeAtFull: 1 },   // Reckoner (Hester Marsh): liens
  laws: { radius: 5, max: 2, outlaw: 1.4, peace: 0.5, stand: 2, curfew: 1, dashCost: 1, hue: 0.15, breaker: 2 },   // Crier (Wat Corley): the reach of a law and what each does
  witchfire: { max: 4, per: 0.2, radius: 2, spellTaken: 0.7 },   // Witch-hunter (Thorne): stacks, damage per stack, how near a spell must land, Unbent Faith's spell damage taken   // Outrider (Kit Ashby): per foe within radius beyond his allies there, +dealt damage and -taken damage, up to max      // Tracker: bonus damage the hunter deals to its Quarry (traps hit it twice as hard; a kill refunds 1 AP)
  forced: { fallPct: 8, fallStepPct: 2.5, collisionPct: 8 },   // pushes and pulls, as a share of the victim's max HP: a fall costs 8% for the first level, +(8+2.5)% for the second ...; a push stopped by a unit or rock costs 8%
  ledger: { maxHpPct: 45 },                 // Paladin: Martyr's Ledger, damage intercepted for allies, spent by Lay on Hands
  mixtures: { strong: 0.6, rim: 0.6, cloud: 0.25, cloudTurns: 2 },   // Alchemist: Concentrate's bonus, Double Batch's share beside the center, a cloud's share and turns
  metamagic: { twinFraction: 0.4, chainFraction: 0.6, chainRange: 3, splashFraction: 0.6, splashRadius: 1 },   // Wizard: Twin's second cast (full status), Twin Lightning chain, Widen splash on single-target spells
  aim: { max: 3, range: 1, crit: 25, focusTurns: 2 },   // Marksman: stacks from Steady Aim only, lost on a Move or a dash
  totems: { max: 3, radius: 2, link: 3, turns: 4, flameDmg: 0, tideMana: 5, shieldStacks: 2 },   // flameDmg 0: the Flame Totem burns foes near it instead of lifting allies' damage (user, 2026-12-20)   // Shaman
  holyGround: { patches: 2 },                            // Cleric: sanctified ground, kept per caster
  blessing: { max: 2 },                                  // Cleric: each Smite or Holy Nova banks one; a heal spends it instead of mana
  trapChain: { max: 3, reach: 3, link: 0.2 },            // Tracker: chain traps set each other off, each link hitting harder
  arrows: {                                              // Archer's Quiver: the nocked arrow rides on shots with a bow or crossbow, until the holder's next turn starts
    barbed:    { label: 'Barbed', bleed: [3, 0.1667] },                 // turns, share of Physical a turn
    pinning:   { label: 'Pinning', fx: { slow: 1 } },
    whistling: { label: 'Whistling', stagger: 8 },
    broadhead: { label: 'Broadhead', power: 1.3, range: -1 }
  },
  arrowPins: 5, chargeMult: 1.25, loft: 2, reapShare: 0.3, mantleTurns: 3, treeTurns: 3,   // class overhaul phase 6 (LO.nw)
  trial: { more: 1.3, less: 0.7 }, skinTurns: 3, vigilAt: 1 / 3, standBehind: 3,   // class overhaul phase 5 (LO.nw)
  command: { max: 3, range: 5 },   // Warlord: gained when an ally strikes his mark, spent on orders (LO.rw)
  doctrines: ['blitz', 'bastion', 'skirmish'],   // Warlord: one per team, statuses doc_<id> (bonus) and doc_<id>_cost (drawback)
  verse: { max: 6 },                       // Bard: verses banked for Crescendo (each song, and each Attack with an instrument, adds one, up to this)
  flow: { max: 3 },                                       // Monk: openers build it, finishers spend it; it lasts until a foe's blow costs HP
  // Ranger Wilds and Warden terrain (visible hexes), and the Beastlord's Warder.
  wilds: { vineLashRange: 3, lashK: 0.6, burnTurns: 2, bleedTurns: 2, spreadTurns: 3, thornCost: 1, shield: 0.33, thornsTurns: 2 },
  warder: { guardShare: 0.3, flankBonus: 0.5, biteHeal: 0.13, huntBite: 0.33, guardShield: 0.3 },   // orders (user, 2026-12-19): free, once a turn; Hunt bites now at this share of Spirit Bite, Guard shields the Warder by this share of its max HP
  volts: { max: 6 },                                      // Stormcaller's Storm Charge: generated and spent by its own skills
  debt: { capPct: 0.3, repay: 0.25, interest: 0.1 },      // Blood Knight's Crimson Debt: cap (share of max HP), repaid per damage dealt, lost as HP each own turn
  shade: { max: 5, combo: 3 },   // Shadowmage's own Charge; combo: a finisher that spends this many does something extra (user, 2026-12-25)
  coatings: { hits: 3, vanishMult: 2, poisonTurns: 6, sickened: 3, mana: 3, manaShare: 0.5, stagger: 15 },   // stagger 10 -> 15 (AI phase 6 batch 2, user 2026-12-20); mana back to 3 once coats were priced by their rider (set-up pass)   // Rogue
  link: { breakRange: 6, share: 0.25, karma: 3, tether: 0.35 },                   // Ascetic's Spirit Link
  contract: { mult: 1.15 },                               // Assassin
  vantage: { per: 0.25, max: 0.75 },                      // Zen Archer
  rifts: { turns: 3, pulseRadius: 1 },                    // Shadowmage
  charge: { max: 2, bonusPointsPerCharge: 1, spentLast: true, clearedBy: ['stagger'] },   // Wizard Charge
  cooldowns: { decrementAt: 'ownTurnEnd' },
  resourceCosts: {                         // HP-as-a-resource & low-HP threshold mechanics
    hpCostPctFloor: 'Math.floor(currentHp * pct) — never self-KOs when low on HP',
    bloodiedThreshold: 0.5                 // <= 50% maxHp triggers ability.bloodied bonuses
  },
  cast: {                                  // abilities with ct > 0: points are spent now, effect lands later
    allowedCt: [0, 20, 40, 60, 80], maxCt: 80, minThreshold: 10,
    // castMeter starts at 0 and gains the caster's effective Speed per tick; the cast resolves at
    // threshold = max(minThreshold, min(maxCt, ct) - castHaste)   (castHaste is a statMods stat, default 0)
    oneCastAtATime: true, cancelledBy: ['stagger'], resolvesBeforeTurnsOnTie: true,
    aim: 'a unit (the cast follows it) or a hex (it stays there). A followed unit that falls or vanishes leaves the cast on its last seen hex. Rules: LO.castAims, LO.castTrack'
  },                                              // e.g. Vanish cd:3
  summons: { maxPerOwner: 1, placement: 'adjacent', maxHeightStep: 1, initialMeter: 40, replaceOnRecast: true },

  // Gravity Well (Wizard): the well stays on the ground, pulls the foes inside at the end of every unit's turn, and its caster's other spells hit them harder.
  gravityWell: { turns: 2, pull: 1, bonus: 0.2, twinTurns: 1 },   // twinTurns: how much longer Twin keeps it open (user, 2026-12-23)
  // Necromancer: the dead leave corpses (summons and totems do not). rounds = how long one lasts; reach = how far a corpse can be used; minions = how many the raises can keep (a Bone Golem counts as 2).
  corpses: { max: 6, rounds: 4, reach: 3, minions: 2 },

  // Levels (campaign only; the simulator and skirmish default to level 1). A class's Physical, Magic and HP (with passive, race and creature bonuses)
  // are multiplied by 1 + (level - 1) / factorSpan: x1 at level 1, x4.5 at level 50 (design/pa_ma_redesign.md, Phase 2). Gear is added on top and grows
  // by its own tier. Mana pools grow by 1 + (level - 1) / manaSpan: x2 at level 50. Speed does not grow.
  level: {
    cap: 50,
    factorSpan: 14,
    gearSpan: 7,                 // gear grows faster than the units: 1 + (level - 1) / gearSpan (design/gear_tiers_11.md)
    manaSpan: 49,
    bareHp: { add: 0.875, full: 45 },   // creatures and summons wear no armour, so their HP makes up for its extra HP: x1 at level 1, rising evenly to x(1 + add) at level `full` (user, 2026-12-25)
    // Wild creatures (a class with `wild`): their Physical and Magic are multiplied by the curve below (level, factor; straight lines between) x the class's `wild`,
    // and their HP by the same number to the power hpPow. dread: the extra factor of a Dread creature, the rare hard one (spawns.js). Not in boss fights.
    // Tuned in the simulator so a party at its level, in gear of its level, wins about 75% (user, 2026-12-25).
    wild: { curve: [[1, 1.05], [5, 1.45], [10, 2.05], [18, 2.2], [30, 2.5], [45, 2.65]], hpPow: 0.7, dread: 2.75 },
    xp: { base: 50, step: 15 },                        // XP to go from level L to L+1 = base + step x (L - 1)
    xpAdjust: { perLevel: 0.15, min: 0.25, max: 1.5 }  // XP x (1 + perLevel x (encounter level - unit level)), clamped
  },

  build: {                                 // character slots
    primarySlots: 1, secondarySlots: 1, passiveSlots: 2,
    equipmentSlots: ['MainHand', 'OffHand', 'Head', 'Body', 'Accessory'],
    secondaryCostPenalty: 0,               // extra cost for secondary-class skills (0 = full access at normal cost)
    minAbilityCost: 1, minMoveCost: 1, minGuardCost: 0
  },

  // Weapons, armor, crit and mana (data/loadout.js reads this; both the game and the simulator use it).
  loadout: {
    attackCost: 2,                         // a weapon's own c overrides (daggers and fists cost 1)
    // The basic Attack is this coefficient times the wielder's Physical (spell weapons: Magic). Set so level 1 with default gear hits as it did before the parts model.
    attackK: { sword: 0.535, mace: 0.759, dagger: 0.357, wand: 0.52, staff: 0.669, bow: 0.55, crossbow: 0.337, greatsword: 0.649, fist: 0.33, natural: 0.545, katana: 0.625, maul: 0.667, polearm: 0.625, spear: 0.58, javelin: 0.43, handxbow: 0.533, axe1: 0.562, axe2: 0.681, instrument: 0.5 },   // basic Attack coefficient by weapon family, the same for every class; creatures and summons keep their own (classes.js attackK)
    // Bigger skills hit harder per AP: that is part of each skill's own coefficients (abilities.js), with no multiplier on top (user, 2026-12-04).
    unarmed: { name: 'Fists', r: 1, c: 1, crit: 8 },  // no weapon equipped
    natural: { name: 'Natural weapons', r: 1, c: 2, crit: 5 },   // summoned creatures
    critMultiplier: 1.5,
    critCap: 60,      // percent
    wardArmorScale: 0.1,                   // physical shields add this many shield points per point of armor %
    baseSpellCrit: 5,                      // percent, spells and spell weapons
    mitigationCap: 60,                     // armor and Resist never reduce more than this percent
    refStat: 13, refHp: 40,        // a typical level-1 unit: what gear, passive and status numbers are measured against
    resistFloor: -50,                      // Resist can go negative (a weakness) down to this
    minHit: 1,                             // a hit that connects always does at least this much
    mana: {
      costPerAP: 2,                        // default mana cost = AP cost x this (skill key m overrides); Attack and Guard cost none
      pools: {                             // by class arch (classes.js)
        caster:  { max: 30 },
        hybrid:  { max: 24 },
        martial: { max: 18 }
      },
      regenPct: 12, regenPointPct: 3       // mana back at the start of a turn, % of the unit's pool; each +1 mana regeneration on gear or a passive adds regenPointPct
    }
  },

  damage: {                                // order applied in act()/hurt()
    order: ['flankOrAmbush', 'witherOnAttacker', 'guard', 'shield'],
    flankMultiplier: 1.5,                  // round up; needs an ally on the opposite side of the target
    ambushMultiplier: 2,                   // Backstab while vanished; replaces flank, never stacks
    witherMultiplier: 0.7,                 // applied to the withered attacker's damage; round
    guardMultiplier: 0.5,                  // round up
    pierceIgnores: ['guard', 'shield', 'counter'],   // abilities flagged ignore:1
    guardCounter: { classes: [], k: 0.25, range: 1, needsGuard: true },
    healCappedAtMissingHp: true
  },

  // Rune Guard (design/rune_guard.md). Indexed by stacks held. self/ally: percent resist to the rune's element (200 = absorbed: it heals). power: release damage per stack, x Magic.
  runes: {
    max: 3, self: [0, 25, 50, 200], ally: [0, 12, 25, 50], allyTurns: 2, power: 0.5, chain: { share: 0.6, radius: 2 }, wardShield: 0.4,
    armor: 5, burnBack: 0.12, shockBack: 4,   // against weapons, per stack: Frost armor %, Fire damage to a melee attacker x Magic, Storm turn meter taken from any attacker
    kinds: {
      fire:     { n: 'Fire',  shape: s => ({ area: 'ring', self: 1, radius: s }),   fx: ma => ({ burn: [3, Math.max(1, Math.round(ma * 0.1))] }) },
      cold:     { n: 'Frost', shape: s => ({ area: 'cone', len: s }),               fx: () => ({ chill: 2 }) },
      electric: { n: 'Storm', shape: s => ({ area: 'star', self: 1, len: s + 1 }),  fx: () => ({ static: 3 }) },
      arcane:   { n: 'Ward',  shape: s => ({ area: 'ring', self: 1, radius: s }),   fx: () => ({ unraveled: 3 }) }
    }
  },

  areaShapes: {
    // Ground-aimed: tap any tile in range (empty ground included); a preview shows the footprint, tap again to cast. Geometry lives in data/shapes.js.
    splash: { desc: 'every tile within radius (default 1) of the aimed tile', power: 'full' },
    ring:   { desc: 'every tile within radius of the centre, centre excluded; with self:1 it surrounds the caster', power: 'full' },
    line:   { desc: 'a straight line from the caster toward the aimed tile, len tiles, piercing everything on it', power: 'full' },
    cone:   { desc: 'a 60-degree wedge len tiles deep, opening away from the caster toward the aimed tile', power: 'full' },
    star:   { desc: 'the aimed tile plus len tiles along all six hex axes', power: 'full' },
    wall:   { desc: 'the aimed tile and the two tiles flanking it across the line of fire', power: 'full' },
    arc:    { desc: 'the aimed tile plus tiles adjacent to both attacker and aimed tile (melee sweeps)', power: 'full' },
    // Unit-based
    chain:  { desc: 'target plus the nearest other enemies near it', extraTargets: 2, radius: 2, extraPower: 5 }
  },


  targeting: {
    dmg: 'enemies, not vanished', debuff: 'enemies, not vanished',
    heal: 'allies below max HP', buff: 'allies including self',
    meleeRange: 1, meleeMaxHeightGap: 1
  },

  height: {
    maxLevel: 2,
    defaultClimb: 1,                       // class.jump overrides (Rogue 2)
    rangedReach: { levelsPerRange: 2 },    // range += Math.trunc((attackerHeight - targetHeight) / levelsPerRange)
    minRange: 1,
    rulesText: 'Slopes and half-level steps are free to walk. A cliff can be climbed or dropped only if it is no higher than the unit\'s Jump (most units 1, Rogue 2). With Jump 2 or more a unit can leap straight over holes, deep water and lava: 1 hex per 2 Jump. Half levels round down for everything below. Melee cannot reach across a gap of 2+ levels. Ranged skills gain +1 range when attacking from 2 levels higher and lose 1 when attacking from 2 levels lower; a 1-level difference changes nothing. Height gives no damage bonus. Arrows, bolts, thrown weapons and straight spells need a clear path: ground, walls and tall things can stop them, and a stopped shot does nothing. Bows arc up to 2 levels and javelins 1; crossbows and spells fly flat. A unit in the way takes the shot, friend or foe, unless the arc passes over it. A damaging area hits everyone inside it, your own units too, and you if you aim it over yourself. Storms, gravity wells, burning and thorn hexes and oil catch anyone, their maker included. Your side never sets off your traps, but a trap\'s blast catches whoever is there. Ground made to help your side (holy ground, briars and vines) still tells friend from foe. Healing can land on foes too; they get the HP and none of the other benefits.'
  },

  movement: { passThroughAllies: true, enemiesBlock: true, endOnOccupiedTile: false,
              standardMoveOncePerTurn: true },   // Move command only; dash abilities (k:'move') ignore this

  // Tier 11 weapons: the signature status of each element. turns (stacks for Chill and Static); k = damage per tick as a share of the attacker's main stat;
  // every = at most once in that many of the target's own turns.
  weaponElements: {
    fire: { status: 'burn', turns: 2, k: 0.25 }, cold: { status: 'chill', turns: 1 }, electric: { status: 'static', turns: 1 }, poison: { status: 'poison', turns: 3, k: 0.2 },
    nature: { status: 'root', turns: 1, every: 3 }, arcane: { status: 'madness', turns: 2 }, holy: { status: 'exalted', turns: 2 }, dark: { status: 'grievous', turns: 2 }
  },
  statuses: {                              // keys match unit.st in the engine
    shield:  { label: 'Shield',  stacks: 'sum', decrement: null,       desc: 'Shield: absorbs damage before HP.' },
    poison:  { negative: true, label: 'Poison',  payload: '[turns, damage]', tick: 'ownTurnStart', desc: 'Poison: takes damage at the start of each of its turns.' },
    rot:     { negative: true, label: 'Rot', stackable: 10, desc: 'Rot: a poison that piles up. Takes damage at the start of each of its turns for every stack, until it is washed or cleansed away.' },
    bleed:   { negative: true, label: 'Bleed',   payload: '[turns, damage]', tick: 'ownTurnStart', desc: 'Bleed: takes physical hemorrhage damage at the start of each turn.' },
    regen:   { label: 'Regen',   payload: '[turns, heal]',   tick: 'ownTurnStart', desc: 'Regen: restores HP at the start of each of its turns.' },
    slow:    { negative: true, label: 'Slow',    speedDelta: -3, decrement: 'ownTurnEnd', desc: 'Slow: -3 Speed, so it acts later.' },
    dizzy:     { negative: true, label: 'Dizzy', weaponCostDelta: 1, decrement: 'ownTurnEnd', desc: 'Dizzy: basic Attack and weapon skills cost 1 more AP.' },
    disrupt:   { negative: true, label: 'Disrupt', freezeCooldowns: 1, decrement: 'ownTurnEnd', desc: 'Disrupt: cooldowns do not count down.' },
    parry:     { label: 'Parry', parryMultiplier: 0.5, clearsAtTurnStart: 1, desc: 'Parry: the next melee hit is halved and the unit strikes back with its basic Attack if in reach. Lasts until its next turn.' },
    feral:     { label: 'Feral', critMultiplier: 2, decrement: 'ownTurnEnd', desc: 'Feral: its next critical hit does x2.' },
    spotted:   { negative: true, label: 'Spotted', ignoresVanish: true, decrement: 'ownTurnEnd', desc: 'Spotted: cannot hide from the other side.' },
    suppressed: { negative: true, label: 'Suppressed', blocks: ['guard'], clearsAtTurnStart: true, desc: 'Suppressed: cannot Guard or strike back until its next turn.' },
    quick:     { label: 'Quick', moveDelta: 1, decrement: 'ownTurnEnd', desc: 'Quick: +1 Move.' },
    riding:       { label: 'Riding', decrement: 'ownTurnEnd', desc: 'Riding: aboard the cart; its next drive carries this unit.' },
    braced:       { label: 'Braced', damageTakenMultiplier: 0.5, desc: 'Braced: takes half damage (counts down on its Carter\'s turns).' },
    lantern:      { label: 'Lantern Hung', decrement: 'ownTurnEnd', desc: 'Lantern Hung: the cart mends twice as much, within 2 hexes.' },
    lien:         { negative: true, label: 'Lien', decrement: 'ownTurnEnd', desc: 'Lien: each skill it uses adds to what it owes the Reckoner.' },
    clean_slate:  { label: 'Clean Slate', damageDealtMultiplier: 1.15, decrement: 'ownTurnEnd', desc: 'Clean Slate: its debt forgiven, it deals 15% more.' },
    lawbreaker:   { negative: true, label: 'Lawbreaker', decrement: 'ownTurnEnd', desc: 'Lawbreaker: broke a Crier\'s law.' },
    pardoned:     { label: 'Pardoned', decrement: 'ownTurnEnd', desc: 'Pardoned: no law binds this unit.' },
    kings_writ:   { label: 'King\'s Writ', decrement: 'ownTurnEnd', desc: 'King\'s Writ: this Crier\'s law binds only the enemy.' },
    hue:          { label: 'Hue and Cry', decrement: 'ownTurnEnd', desc: 'Hue and Cry: deals 15% more to the Outlaw and lawbreakers.' },
    break_word:   { label: 'Break the Word', clearsAtTurnStart: 1, desc: 'Break the Word: the first foe within 2 hexes to cast a spell is struck and the spell fizzles.' },
    unbent:       { label: 'Unbent Faith', decrement: 'ownTurnEnd', desc: 'Unbent Faith: takes 30% less from spells; spells that hit give more Witchfire.' },
    chanting:     { label: 'Chanting', decrement: 'ownTurnEnd', desc: 'Chanting: has cast a spell lately.' },
    nulled:       { negative: true, label: 'Nulled', spellCostDelta: 1, decrement: 'ownTurnEnd', desc: 'Nulled: spells cost 1 more AP and feed the Witch-hunter.' },
    running_fire: { label: 'Running Fire', moveDelta: 2, decrement: 'ownTurnEnd', desc: 'Running Fire: +2 Move, and shots fly past anyone in the way.' },
    last_rider:   { label: 'Last Rider', decrement: 'ownTurnEnd', desc: 'Last Rider: Long Odds counts none of this unit\'s allies.' },
    rage:      { label: 'Rage', stackable: 4, paPerStack: 0.1, gainOnHurt: 3, decrement: 'ownTurnEnd', desc: 'Rage: +10% Physical per stack (up to 4; a Bloodied Berserker up to 6). Being hit adds a stack, unless the Rage came from War Drums.' },
    stance_riposte:  { label: 'Riposte Stance', stance: 'riposte', damageDealtMultiplier: 0.85, damageTakenMultiplier: 0.8, desc: 'Riposte Stance: takes 20% less damage, spells included. Parry renews at the start of each of its turns. Deals 15% less damage.' },
    stance_breaker:  { label: 'Breaker Stance', stance: 'breaker', armorBonus: -10, desc: 'Breaker Stance: weapon skills that hit add 2 Exposed stacks. -10% armor.' },
    stance_vanguard: { label: 'Vanguard Stance', stance: 'vanguard', damageTakenMultiplier: 1.15, gapReach: 1, strikeMult: 1.3, movedHexes: 2, desc: 'Vanguard Stance: gap closers reach 1 further; the first strike after moving 2+ hexes in a turn deals +30%. Takes 15% more damage.' },
    stance_mantis:   { label: 'Mantis Stance', stance: 'mantis', desc: 'Mantis Stance: strikes back at any foe within its reach that hits it with a physical attack.' },   // Monk (user, 2026-12-23)
    stance_willow:   { label: 'Willow Stance', stance: 'willow', evade: 0.25, moveDelta: 1, desc: 'Willow Stance: 25% chance to evade each physical hit. +1 Move.' },
    runeward:       { label: 'Rune Ward', decrement: 'ownTurnEnd', desc: 'Rune Ward: resists the elements of the runes released over it.' },
    command_mark:   { negative: true, label: "Commander's Mark", decrement: 'ownTurnEnd', desc: "Commander's Mark: each strike on it by the Warlord's allies gives the Warlord 1 Command." },
    warned:         { negative: true, label: 'Warned', decrement: 'ownTurnEnd', desc: 'Warned: moving closer to the Marksman stops it and draws a shot.' },
    breath:         { label: 'Shared Breath', apDelta: 1, decrement: 'ownTurnEnd', desc: 'Shared Breath: 1 extra action point on its next turn.' },
    vessel:         { label: 'Empty Vessel', decrement: 'ownTurnEnd', desc: 'Empty Vessel: takes every blow and harmful status aimed at its linked ally.' },
    grounding:      { label: 'Grounding', decrement: 'ownTurnEnd', desc: 'Grounding: takes half the damage of elemental spells that hit allies next to it.' },
    holdline:  { label: 'Zone of Control', zone: 1, decrement: 'ownTurnEnd', desc: 'Zone of Control: strikes foes that move out of its weapon\'s reach (once each a round), but not Vanished ones. Needs a melee weapon; Hold the Line also works with a javelin.' },
    lockdown:  { label: 'Held Line', decrement: 'ownTurnEnd', desc: 'Held Line: a foe struck for leaving its reach is stopped there.' },   // the Bulwark's Hold the Line (user, 2026-12-23)
    doc_blitz:        { label: 'Blitz', damageDealtMultiplier: 1.2, killRefund: 1, desc: 'Blitz doctrine: +20% damage; a kill returns 1 AP once a turn.' },
    doc_blitz_cost:   { label: 'Blitz drawback', armorBonus: -10, resBonus: -10, desc: 'Blitz drawback: -10 armor and Resist.' },
    doc_bastion:      { label: 'Bastion', armorBonus: 20, resBonus: 20, parryEachTurn: 1, desc: 'Bastion doctrine: +20 armor and Resist, and a Parry at the start of each turn.' },
    doc_bastion_cost: { label: 'Bastion drawback', moveDelta: -1, damageDealtMultiplier: 0.85, desc: 'Bastion drawback: -1 Move and -15% damage.' },
    doc_skirmish:     { label: 'Skirmish', speedDelta: 1, freeStep: 1, desc: 'Skirmish doctrine: +1 Speed and a free 1-hex step after attacking.' },
    doc_skirmish_cost:{ label: 'Skirmish drawback', damageDealtMultiplier: 0.8, healMultiplier: 0.75, desc: 'Skirmish drawback: -20% damage and -25% healing received.' },
    haste:   { label: 'Haste',   speedDelta: 3,  decrement: 'ownTurnEnd', desc: 'Haste: +3 Speed.' },
    tempo1:  { label: 'Anthem',  speedDelta: 1,  decrement: 'ownTurnEnd', desc: 'Anthem: +1 Speed.' },
    tempo:   { label: 'Tempo',   speedDelta: 1,  decrement: 'ownTurnEnd', desc: 'Tempo: +1 Speed.' },   // Tempo Reel (class balance, 2026-12-20)
    tempo2:  { label: 'Tempo',   speedDelta: 2,  decrement: 'ownTurnEnd', desc: 'Tempo: +2 Speed.' },
    wither:  { negative: true, label: 'Wither',  damageMultiplier: 0.7, decrement: 'ownTurnEnd', desc: 'Wither: deals 30% less damage.' },
    pin:     { negative: true, label: 'Pinned',  blocks: ['move', 'dash'], decrement: 'ownTurnEnd', desc: 'Pinned: cannot move, dash, charge or leap on its next turn. Blinks and teleports still work.' },
    taunt:   { label: 'Taunt',   decrement: 'ownTurnEnd', desc: 'Taunt: enemies prefer to attack this unit.' },
    vanish:  { label: 'Vanished', untargetable: true, clearedBy: 'offensiveAction', desc: 'Vanished: cannot be targeted until it attacks. It leaves a Zone of Control unstruck.' },
    charge:  { label: 'Charge',  storedOn: 'unit', desc: 'Charge: bonus points banked for its next turn.' },
    guard:   { label: 'Guarding', storedOn: 'unit', clearedAt: 'ownTurnStart', desc: 'Guarding: halves damage until its next turn.' },

    // ---- control & debuff statuses (rules are read by index.html and the simulator) ----
    stun:     { negative: true, label: 'Stunned',  skipsTurn: true, clearsOnApply: ['cast', 'charge'], decrement: 'ownTurnEnd',
                desc: 'Stunned: loses its next turn; any cast in progress and banked Charge are lost.' },
    silence:  { negative: true, label: 'Silenced', blocks: ['tag:spell'], decrement: 'ownTurnEnd',
                desc: 'Silenced: cannot use abilities tagged spell.' },
    root:     { negative: true, label: 'Rooted',   blocks: ['move', 'dash', 'forcedMove'], decrement: 'ownTurnEnd',
                desc: 'Rooted: cannot move, dash, charge or leap, and cannot be pushed or pulled. Blinks and teleports still work.' },
    burn:     { negative: true, label: 'Burn',     payload: '[turns, damage]', tick: 'ownTurnStart', ignoresShield: true,
                desc: 'Burn: takes fire damage at the start of each of its turns; shields do not absorb it.' },
    blind:    { negative: true, label: 'Blind',    rangeDelta: -2, critDelta: -20, decrement: 'ownTurnEnd',
                desc: 'Blind: ranged attacks and spells lose 2 range (minimum 1), and -20 crit chance.' },
    marked:   { negative: true, label: 'Marked',   damageTakenMultiplier: 1.25, ignoresVanish: true, decrement: 'ownTurnEnd',
                desc: 'Marked: takes 25% more damage and can be targeted even while vanished.' },
    charm:    { negative: true, label: 'Charmed',  switchesTeam: true, decrement: 'ownTurnEnd',
                desc: 'Charmed: fights for the other team during its own turns.' },
    empowered:{ label: 'Empowered', damageDealtMultiplier: 1.1, consumedOnAttack: true, decrement: 'ownTurnEnd',
                desc: 'Empowered: its next damaging ability deals +10% damage.' },
    siphoned: { label: 'Siphoned', damageDealtMultiplier: 1.3, vsBloodied: { below: 0.5, mult: 2 }, consumedOnAttack: true, decrement: 'ownTurnEnd',
                desc: 'Siphoned: its next damaging ability deals +30% damage, or +100% to a foe under half HP.' },   // Blood Knight's Siphon Strength (user, 2026-12-19)
    unmovable:{ label: 'Immovable', blocks: ['forcedMove'], decrement: 'ownTurnEnd',
                desc: 'Immovable: cannot be pushed or pulled (it can still move on its own).' },
    mez:      { negative: true, label: 'Mesmerized', skipsTurn: true, clearsOnApply: ['cast', 'charge'], breaksOnDamage: true, decrement: 'ownTurnEnd',
                desc: 'Mesmerized: loses its turn, but any damage snaps it out of the trance.' },
    confused: { negative: true, label: 'Confused', aiRule: 'nearestAnyUnit', decrement: 'ownTurnEnd',
                desc: 'Confused: acts on its own, using a random attack, debuff, heal or buff on a random unit of either team in range.' },
    dontAct:  { negative: true, label: "Can't Act", blocks: ['ability', 'guard'], decrement: 'ownTurnEnd',
                desc: "Can't Act: may still move, but cannot use abilities or Guard." },

    // ---- Tier-3 batch 2 ----
    intercept: { label: 'Intercepting', redirectsAllyDamage: 0.5, decrement: 'ownTurnEnd',
                desc: 'Intercepting: takes half of the damage dealt to adjacent allies.' },
    deathSave: { label: 'Death Ward', desc: 'Death Ward: the next lethal hit leaves this unit on the stored HP instead (used once).' },   // value = HP restored, no timer
    thorns:    { label: 'Thorns', reflectK: 0.3, stackable: 3, decrement: 'ownTurnEnd', desc: 'Thorns: adjacent attackers take damage (30% of this unit\'s higher stat) when they hit it. Stacks to 3.' },
    zoc:       { label: 'Zone of Control', zocRangePenalty: 1, decrement: 'ownTurnEnd', desc: 'Zone of Control: enemies that start a Move adjacent to this unit have 1 less Move range.' },
    siege:     { label: 'Sieged', rangeDelta: 1, blocks: ['move', 'dash', 'blink'], decrement: 'ownTurnEnd', desc: 'Sieged: +1 range on ranged skills, but cannot move.' },
    standfast: { label: 'Stand Fast', armorBonus: 20, decrement: 'ownTurnEnd', desc: 'Stand Fast: +20% armor against physical hits.' },
    emplaced:  { label: 'Emplaced', armorBonus: 20, weaponBonus: 0.15, blocks: ['move', 'dash', 'blink'], desc: 'Emplaced: +1 range and +15% damage on weapon skills, +20% armor, cannot move.' },
    entrench:  { label: 'Dug In', weaponBonus: 0.3, decrement: 'ownTurnEnd', desc: 'Dug In: weapon skills deal +30% this turn.' },
    empty_mind:{ negative: true, label: 'Empty Mind', noManaRegen: 1, decrement: 'ownTurnEnd', desc: 'Empty Mind: no mana returns at the start of its turns.' },
    steeled:   { label: 'Steeled', damageTakenMultiplier: 0.7, decrement: 'ownTurnEnd', desc: 'Steeled: takes 30% less damage.' },
    farsight:  { label: 'Farsight', rangeDelta: 1, jumpDelta: 1, decrement: 'ownTurnEnd', desc: 'Farsight: +1 range on ranged skills and +1 climb.' },

    // ---- Class fantasy pass (2026-11-21) ----
    // class overhaul phase 5 (rules in LO.nw)
    sure_foot:      { label: 'Sure Foot', decrement: 'ownTurnEnd', desc: 'Sure Foot: ledges and rough ground cost no extra movement.' },
    vigil:          { label: 'Vigil', decrement: 'ownTurnEnd', desc: 'Vigil: heals the first time it drops below a third of its HP.' },
    no_pass:        { label: 'None Shall Pass', clearsAtTurnStart: 1, desc: 'None Shall Pass: a foe that walks, dashes or charges into its reach must stop there.' },
    roused:         { label: 'Roused', clearsAtTurnStart: 1, desc: 'Roused: each hit it takes builds double Rage.' },
    not_yet:        { label: 'Not Yet', desc: 'Not Yet: the next killing blow leaves it on 1 HP with a turn at once. It falls after that turn unless it kills.' },
    undying:        { label: "Martyr's Prayer", decrement: 'ownTurnEnd', desc: "Martyr's Prayer: cannot drop below 1 HP." },
    linger:         { label: 'Linger', decrement: 'ownTurnEnd', desc: 'Linger: its next damage spell stays on the ground for 2 turns.' },
    mx_strong:      { label: 'Concentrated', decrement: 'ownTurnEnd', desc: 'Concentrated: its next mixture is 60% stronger.' },
    mx_wide:        { label: 'Double Batch', decrement: 'ownTurnEnd', desc: 'Double Batch: its next mixture covers 7 hexes.' },
    mx_fumes:       { label: 'Fumes', decrement: 'ownTurnEnd', desc: 'Fumes: its next mixture leaves a cloud for 2 turns.' },
    fire_tonic:     { label: 'Fire Tonic', decrement: 'ownTurnEnd', desc: 'Fire Tonic: its next hit adds fire damage.' },
    skyfall:        { label: 'Skyfall', decrement: 'ownTurnEnd', desc: 'Skyfall: its next damage spell falls from overhead, past cover and anyone in the way.' },
    dread_chain:    { negative: true, label: 'Chain of Dread', decrement: 'ownTurnEnd', desc: 'Chain of Dread: ending a turn more than 2 hexes from the Shadowknight drags it back in Fear.' },
    soul_claim:     { negative: true, label: 'Claimed Soul', decrement: 'ownTurnEnd', desc: 'Claimed Soul: if it falls, a Skeleton Warrior rises from its body for the Necromancer.' },
    trial:          { negative: true, label: 'Trial by Combat', decrement: 'ownTurnEnd', desc: 'Trial by Combat: it and its Paladin deal 30% more to each other and 30% less to anyone else.' },
    blood_price:    { label: 'Blood Price', decrement: 'ownTurnEnd', desc: 'Blood Price: the next hit on it strikes the Blood Knight instead.' },
    one_skin:       { label: 'One Skin', damageDealtMultiplier: 1.3, moveDelta: 1, decrement: 'ownTurnEnd', desc: 'One Skin: merged with its Warder. +30% damage and +1 Move.' },
    spellbreak:     { label: 'Spellbreaker', clearsAtTurnStart: 1, desc: 'Spellbreaker: the next foe in its reach to start a spell is shot, and the spell is lost.' },
    poisoned_cup:   { negative: true, label: 'Poisoned Cup', decrement: 'ownTurnEnd', desc: 'Poisoned Cup: heavy poison damage when it runs out. A cleanse removes it.' },
    // class overhaul phase 6 (rules in LO.nw)
    weak_point:     { negative: true, label: 'Weak Point', decrement: 'ownTurnEnd', desc: 'Weak Point: the next hit on it by the other side ignores its armor and Guard.' },
    shared_fate:    { negative: true, label: 'Shared Fate', decrement: 'ownTurnEnd', desc: 'Shared Fate: bound to another. Each takes 35% of every blow the other takes.' },
    called:         { label: 'Called', decrement: 'ownTurnEnd', desc: 'Called: when it next uses a skill, the Songweaver who called banks 2 verses.' },
    mantle:         { label: 'Black Mantle', clearsAtTurnStart: 1, desc: 'Black Mantle: a foe that hits it from beside it is Poisoned.' },
    hold_charge:    { label: 'Hold or Charge', decrement: 'ownTurnEnd', desc: 'Hold or Charge: stay put for a shield as its turn ends, or move 2+ hexes to deal 25% more on the next hit.' },
    aloft:          { label: 'Aloft', clearsAtTurnStart: 1, desc: 'Aloft: counts as 2 levels higher for range and height bonuses.' },
    reap:           { negative: true, label: 'Reaping', decrement: 'ownTurnEnd', desc: 'Reaping: takes 30% of the damage it deals to the other side, as Holy damage.' },
    // stackable: N = max stacks (value is the timer; stacks live in unit.stk). atStacks: {stacks: {status: turns}} fires extra statuses.
    // ---- resist statuses, one per element (design/status_effects_2.md): -10% per stack, up to 4, refreshed by a new stack. ----
    scorched:  { negative: true, label: 'Scorched', resElement: 'fire', resPerStack: -10, stackable: 4, decrement: 'ownTurnEnd', desc: 'Scorched: -10% Fire Resist per stack (up to 4).' },
    frostbite: { negative: true, label: 'Frostbite', resElement: 'cold', resPerStack: -10, stackable: 4, decrement: 'ownTurnEnd', desc: 'Frostbite: -10% Cold Resist per stack (up to 4).' },
    shock:     { negative: true, label: 'Shock', resElement: 'electric', resPerStack: -10, stackable: 4, decrement: 'ownTurnEnd', desc: 'Shock: -10% Electric Resist per stack (up to 4).' },
    condemn:   { negative: true, label: 'Condemn', resElement: 'holy', resPerStack: -10, stackable: 4, decrement: 'ownTurnEnd', desc: 'Condemn: -10% Holy Resist per stack (up to 4).' },
    gloom:     { negative: true, label: 'Gloom', resElement: 'dark', resPerStack: -10, stackable: 4, decrement: 'ownTurnEnd', desc: 'Gloom: -10% Dark Resist per stack (up to 4).' },
    sickened:  { negative: true, label: 'Sickened', resElement: 'poison', resPerStack: -10, stackable: 4, decrement: 'ownTurnEnd', desc: 'Sickened: -10% Poison Resist per stack (up to 4).' },
    spores:    { negative: true, label: 'Spores', resElement: 'nature', resPerStack: -10, stackable: 4, decrement: 'ownTurnEnd', desc: 'Spores: -10% Nature Resist per stack (up to 4).' },
    unraveled: { negative: true, label: 'Unraveled', resElement: 'arcane', resPerStack: -10, stackable: 4, decrement: 'ownTurnEnd', desc: 'Unraveled: -10% Arcane Resist per stack (up to 4).' },
    exposed:   { negative: true, label: 'Exposed', armorBonus: -10, stackable: 4, decrement: 'ownTurnEnd', desc: 'Exposed: -10% armor per stack (up to 4). Sunder stacks it.' },
    chill:     { negative: true, label: 'Chill', speedDelta: -2, stackable: 3, resetAt: 3, atStacks: { 3: { freeze: 1 } }, decrement: 'ownTurnEnd', desc: 'Chill: -2 Speed per stack (up to 3). The third stack Freezes the target and spends the Chill.' },
    freeze:    { negative: true, label: 'Frozen', skipsTurn: true, clearsOnApply: ['cast', 'charge'], decrement: 'ownTurnEnd', desc: 'Frozen: loses its next turn; any cast in progress and banked Charge are lost.' },
    static:    { negative: true, label: 'Static', stackable: 3, resetAt: 3, discharge: { k: 1.5, element: 'electric' }, decrement: 'ownTurnEnd', desc: 'Static: stacks up to 3. The third discharges a lightning burst of 150% of the attacker\'s higher stat and spends the stacks.' },
    madness:   { negative: true, label: 'Madness', spellBacklash: 1, decrement: 'ownTurnEnd', desc: 'Madness: each spell hurts its caster by the mana spent, times their level factor.' },
    // Enchanter: one enchantment on a weapon at a time. Each weapon hit adds k x the Enchanter's Magic (as cast) of the element, then the rider.
    flame_enchant: { label: 'Flame Enchant', enchant: { element: 'fire', k: 0.4, burn: { turns: 2, k: 0.25 }, fx: { scorched: 2 } }, decrement: 'ownTurnEnd', desc: 'Flame Enchant: weapon hits add fire damage, Burn and a Scorched stack.' },
    frost_enchant: { label: 'Frost Enchant', enchant: { element: 'cold', k: 0.8, fx: { chill: 2 } }, decrement: 'ownTurnEnd', desc: 'Frost Enchant: weapon hits add cold damage and a Chill stack (the third Freezes).' },
    storm_enchant: { label: 'Storm Enchant', enchant: { element: 'electric', k: 0.8, fx: { static: 3 } }, decrement: 'ownTurnEnd', desc: 'Storm Enchant: weapon hits add electric damage and a Static stack (the third discharges for 150% of the Enchanter\'s Magic).' },
    reckless:  { label: 'Reckless', selfDebuff: true, damageDealtMultiplier: 1.4, damageTakenMultiplier: 1.3, decrement: 'ownTurnEnd', desc: 'Reckless: deals 40% more damage, takes 30% more.' },
    winded:    { negative: true, label: 'Winded', moveDelta: -1, decrement: 'ownTurnEnd', desc: 'Winded: -1 Move range.' },
    dazed:     { negative: true, label: 'Dazed', rangeDelta: -1, decrement: 'ownTurnEnd', desc: 'Dazed: ranged skills and spells lose 1 range.' },
    fear:      { negative: true, label: 'Fear', decrement: 'ownTurnEnd', desc: 'Fear: cannot move closer to whoever frightened it, and cannot target them. An area aimed at the ground can still catch them.' },
    grievous:  { negative: true, label: 'Grievous', healMultiplier: 0.5, decrement: 'ownTurnEnd', desc: 'Grievous: healing received is halved.' },
    disarm:    { negative: true, label: 'Disarmed', decrement: 'ownTurnEnd', desc: 'Disarmed: the weapon is gone. Fights bare-handed, without its Physical, Magic, crit or effects.' },
    fatigue:   { negative: true, label: 'Fatigue', apDelta: -1, decrement: 'ownTurnEnd', desc: 'Fatigue: 1 fewer action point on its next turn.' },
    orders:    { label: 'Orders', apDelta: 1, decrement: 'ownTurnEnd', desc: 'Orders: 1 extra action point on its next turn.' },
    warded:    { label: 'Warded', resBonus: 30, decrement: 'ownTurnEnd', desc: 'Warded: +30% Resist.' },
    contract:    { label: 'Contract', desc: 'Contract: an Assassin has taken a contract on it. That Assassin hits it harder and it cannot hide from them.' },
    featherfall: { label: 'Featherfall', noFallDamage: 1, freeDrop: 1, decrement: 'ownTurnEnd', desc: 'Featherfall: no fall damage, and it can drop down any cliff.' },
    cloudstep:   { label: 'Cloud Step', jumpDelta: 2, decrement: 'ownTurnEnd', desc: 'Cloud Step: +2 climb until the end of this turn.' },
    evasion:   { label: 'Evasion', decrement: 'ownTurnEnd', desc: 'Evasion: the next hit against it misses (used once).' },
    exalted:   { negative: true, label: 'Exalted Light', lifeBack: 0.25, decrement: 'ownTurnEnd', desc: 'Exalted Light: foes of this unit heal for 25% of the damage they deal to it.' },
    tranquil:  { label: 'Tranquility', immune: ['stun', 'freeze', 'root', 'pin', 'mez', 'charm', 'confused', 'fear', 'silence', 'disarm', 'dontAct', 'slow', 'chill'], decrement: 'ownTurnEnd', desc: 'Tranquility: immune to control (stun, root, pin, charm, fear, silence, slow and the like).' },
    focus:     { label: 'Focus', guaranteedCrit: 1, decrement: 'ownTurnEnd', desc: 'Focus: the next shot is a sure critical hit.' },
    overwatch: { label: 'Overwatch', decrement: 'ownTurnEnd', desc: 'Overwatch: takes a free shot at the first enemy that moves into its range.' },
    clarity:   { label: 'Clarity', manaRegenPct: 10, decrement: 'ownTurnEnd', desc: 'Clarity: +10% of its mana pool at the start of its turns.' },
    bloodthirst:{ label: 'Bloodthirst', lifesteal: 25, decrement: 'ownTurnEnd', desc: 'Bloodthirst: heals for 25% of the damage it deals.' },
    judged:    { negative: true, label: 'Judged', flatTakenK: 0.15, decrement: 'ownTurnEnd', desc: 'Judged: every hit against it deals extra Holy damage (15% of the judging Paladin\'s Magic, ignores armor) and it cannot Vanish. Paladin skills punish it further; Smite Evil consumes the mark.' },
    quarry:    { negative: true, label: 'Quarry', ignoresVanish: true, decrement: 'ownTurnEnd', desc: 'Quarry: hunted by a Tracker. It cannot hide from them, and they hit it harder.' },
    // Metamagic (Wizard): the next spell this turn is reshaped. Consumed by that spell, gone at end of turn.
    widen:     { label: 'Widen', decrement: 'ownTurnEnd', desc: 'Widen: the next spell has a wider area.' },
    reach:     { label: 'Reach', rangeDelta: 2, decrement: 'ownTurnEnd', desc: 'Reach: the next spell has +2 range.' },
    quickcast: { label: 'Quick Cast', decrement: 'ownTurnEnd', desc: 'Quick Cast: the next spell costs 1 less AP.' },
    twin:      { label: 'Twin', decrement: 'ownTurnEnd', desc: 'Twin: the next spell is cast twice, in the way that suits it.' }
  },

  // =====================================================================================
  // KEYWORDS  -  vocabulary for JSON-only editing. data/triggers.js runs these; both index.html and
  // the simulator share it, and it warns in the console about any word it does not know.
  //
  // A passive, gear item or ability may carry:
  //   triggers: [ { on: 'onDamaged', if: { selfHpBelowPct: 50 }, limit: 'oncePerTurn',
  //                 effects: [ { type: 'applyStatus', target: 'attacker', status: 'slow', turns: 1 } ] } ]
  // Passives and gear fire for the unit that wears them. An ability's triggers fire for the unit that used it,
  // and only for events caused by that ability.
  // =====================================================================================
  keywords: {
    triggers: {
      onBattleStart:     'once, when the battle begins (every unit)',
      onTurnStart:       'start of the unit\'s own turn, after poison/bleed/burn/regen tick',
      onTurnEnd:         'when the unit ends its turn (not when a stun makes it skip the turn)',
      onAbilityUsed:     'the unit uses any ability or dash (ctx: ability, target)',
      onCastStart:       'the unit begins a cast-time ability',
      onCastResolve:     'a cast-time ability lands',
      onCastInterrupted: 'the unit\'s cast is cancelled (stagger, stun)',
      onMove:            'after the unit finishes a move or dash',
      onEnemyMoveNear:   'an enemy moves; subject = the mover. Add if:{withinHexes:N} to set the radius',
      onGuard:           'the unit uses Guard',
      onHit:             'the unit dealt damage (ctx: victim, damage, ability) - after the hit',
      onDamaged:         'the unit is about to take damage (ctx: attacker, damage). modifyDamage works here',
      onLethalDamage:    'the unit is about to take damage that would kill it (ctx: attacker, damage). preventDeath works here; fires after onDamaged',
      onAllyDamaged:     'a different ally is about to take damage (ctx: victim, damage). modifyDamage works here',
      onHeal:            'the unit healed someone (ctx: target, amount, overflow)',
      onHealOverflow:    'the unit\'s heal was larger than the missing HP (ctx: target, overflow)',
      onKill:            'the unit killed something (ctx: victim)',
      onAnyDeath:        'any unit dies (ctx: victim)',
      onStatusApplied:   'a status was applied to the unit (ctx: status)',
      onStatusExpired:   'a status ran out on the unit (ctx: status)',
      onBloodied:        'the unit dropped to or below the bloodied HP threshold',
      onDischarge:       'a Static discharge the unit caused went off (ctx: victim)',
      onFlankCheck:      'while testing flank; effect {type:"flankHexes", value:"rear3"} also accepts the two rear-side hexes'
    },
    conditions: {      // everything in "if" must be true. No dice: the game is deterministic.
      selfHpBelowPct: 'owner HP % is below N',          selfHpAbovePct: 'owner HP % is above N',
      selfHasStatus: 'owner has status X',              selfLacksStatus: 'owner lacks status X',
      selfBloodied: 'true/false: owner is at or below the bloodied threshold',
      subjectHpBelowPct: 'the other unit in the event is below N% HP',
      subjectHasStatus: 'the other unit has status X', subjectLacksStatus: 'the other unit lacks status X',
      withinHexes: 'owner is within N hexes of the other unit in the event',
      withinHexesAim: 'owner is within N hexes, plus its Aim stacks, of the other unit in the event',
      subjectIsEnemy: 'true/false', subjectIsAlly: 'true/false',
      heightAdvantage: 'true/false: owner stands higher than the other unit',
      abilityTag: 'the ability in the event has tag X', abilityKind: 'dmg|heal|buff|debuff|self|move|summon',
      abilityId: 'the ability in the event is X',
      distinctAbilitiesThisTurn: 'owner has used at least N different abilities this turn',
      unspentAPAtLeast: 'owner has at least N points left',
      damageAtLeast: 'the damage in the event is at least N',
      isOwnTurn: 'true/false: it is currently the owner\'s turn',
      statusIsNegative: 'true/false: the status in the event (onStatusApplied, onStatusExpired) is a bad one',
      selfHasMoved: 'true/false: owner has moved (any move or dash) this turn',
      isFlanking: 'true/false: owner is flanking the other unit in the event',
      targetCountWithin: 'N, or {count, radius?, who?: enemy|ally}: at least that many units within radius (default 1 hex, enemies)'
    },
    limits: { oncePerTurn: 'per unit, resets when its turn starts', oncePerBattle: 'per unit, for the whole battle' },
    targets: {
      self: 'the owner', attacker: 'whoever dealt the damage', victim: 'whoever was hurt or killed', subject: 'the other unit in the event',
      target: 'the target of the ability or heal in the event', alliesWithin: 'other allies within radius N', enemiesWithin: 'enemies within radius N',
      allAllies: 'every other ally', allEnemies: 'every enemy'
    },
    amounts: { amount: 'base number', scaleBy: 'unspentAP | overflow | damage  (multiplies amount, or uses mult for overflow/damage)', mult: 'used with overflow/damage', max: 'cap' },
    effects: {
      damage:       '{amount|scaleBy, target, direct?, ignoreShield?}  direct = plain HP loss that triggers nothing',
      heal:         '{amount|scaleBy, target}',
      shield:       '{amount|scaleBy, max?, target}',
      applyStatus:  '{status, turns | payload:[turns,amount], target}',
      cleanse:      '{count, statuses?, target}  removes negative statuses',
      refundAP:     '{amount}  only while it is the owner\'s own turn',
      gainCharge:   '{amount, target}',
      gainMana:     '{amount, target}  restores mana (never above the pool)',
      gainManaPct:  '{pct, target}  restores pct% of the mana pool (at least 1)',
      gainShade:    '{amount, target}  adds Shadow Charge (combatRules.shade)',
      gainLedger:   '{amount, target}  adds to the unit\'s Martyr\'s Ledger (Paladin; capped at combatRules.ledger.maxHpPct of max HP)',
      reduceCooldown: '{ability?, longest?, amount, target}',
      modifyDamage: '{flat?, mult?}  changes the damage in an onDamaged / onAllyDamaged event',
      stagger:      '{amount, target}  pushes the target back on the turn meter and cancels its cast',
      cancelCast:   '{target}',
      push:         '{hexes, target, from?}  away from the owner (or from: attacker|subject). A drop costs fall damage (combatRules.forced); a push blocked by a unit or rock costs collision damage',
      pull:         '{hexes, target, from?}  toward the owner',
      armInterrupt: '{on, if?, effects, expires?}  arms a one-shot trigger that waits for its event (Overwatch)',
      flankHexes:   '{value:"rear3"}  only meaningful on onFlankCheck',
      stripBuffs:   '{count?, statuses?, target}  removes N positive statuses (shield, haste, regen, vanish...) from the target',
      detonateDots: '{mult?, statuses?, target}  consumes the target\'s remaining poison + bleed (override with statuses) and deals the total at once',
      gainMeter:    '{amount (negative allowed), target}  adds or removes turn meter; unlike stagger it keeps casts and Charge',
      stealMeter:   '{amount, target}  takes turn meter from the target and gives it to the owner',
      teleport:     '{mode: towardTarget|adjacentTarget|behindTarget|awayFromTarget, hexes?, anchor?: subject|attacker|victim, target?}  moves the unit (default: owner) onto an open hex around the anchor',
      preventDeath: '{keepHp?}  onLethalDamage only: the hit leaves the owner on keepHp (default 1). Pair with limit:"oncePerBattle"',
      summon:       '{unitId, count?, max?}  spawns that class id on an open hex next to the owner; replaces the owner\'s previous summon of the same id'
    },
    tags: ['melee', 'ranged', 'damage', 'heal', 'buff', 'debuff', 'self', 'dash', 'summon', 'pet', 'spirit', 'area', 'physical', 'spell',
           'magic', 'weapon',
           'fire', 'cold', 'electric', 'arcane', 'holy', 'nature', 'dark', 'song', 'poison', 'bleed', 'stagger', 'pierce', 'drain', 'line', 'terrain', 'control', 'metamagic', 'mana', 'enchant', 'equip', 'revive']
  },

  ai: {                                    // (engine) aiStep / ai
    ruse: { cloak: 0.75, low: 0.6, lowBluff: 0.2, even: [0.4, 0.4, 0.2], kill: [0.05, 0.9, 0.05], hurt: [0.5, 0.15, 0.35], crowd: [0.55, 0.3, 0.15] },   // a Shadowmage's bluff (ai.js): [double, strike for real, stay hidden]
    thinkDelayMs: 550, moveStepMs: 120, maxActionsPerTurn: 12,
    healBelowFraction: 0.5, poisonScoreBonus: 8, areaScoreBonus: 3,
    canHitScoreBonus: 100, heightScorePerLevel: 0.3,
    rangedMinRange: 3, rangedHeightPerLevel: 2, rangedHeightCap: 6   // ranged units' pull to shoot from above (map pass 3, AI pass)
  },

  battlefield: {                           // likely moves to a maps file later
    heights: [
      [0,0,0,0,0,0,0,0],
      [0,0,1,1,1,0,0,0],
      [0,0,0,1,0,0,0,0],
      [0,0,0,2,2,0,0,0],
      [0,1,1,2,1,0,0,0],
      [0,0,0,1,0,0,1,1],
      [0,0,0,0,0,0,1,2],
      [0,1,0,0,0,0,0,0]
    ],
    rocks: [],
    spawns: { P: [[3,6],[2,7],[4,7]], E: [[4,1],[2,0],[5,0]] },
    defaultParties: { P: ['warrior','archer','cleric'], E: ['warrior','wizard','necro'] }
  }
};
