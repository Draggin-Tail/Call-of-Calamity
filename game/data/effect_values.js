// Effect values: what every extra effect is worth, in HP (design/effect_values.md; design/ai_tactics.md, phase 2).
// One table for the AI (live context), the skill-budget tool and the cards (an average level-1 target).
// Statuses are priced from their mechanical fields (combatRules.statuses), so a new status made of known fields is priced
// at once; statuses with no fields (their rule lives in the engine by name) have their own entry in RULE.
// Sign: every value is "good for the unit that has it". A foe's harm is the negative of the value to the foe.
// REF holds the balance reference, measured by the simulator (tools/measure_ref.js).
(function () {
  const FADE = 0.8;
  // The average unit: measured by the sim (tools/measure_ref.js; 2000 3v3 matches, level 1, tier 1 gear, 2026-12-19). Measure again when balance changes.
  const REF = {
    out: 10.8,        // HP a unit's turn in the fight is worth (a turn it used a skill): damage dealt plus healing done. Checked: a stun or Slow
                      // costs a turn of a unit in the fight, not an average turn with the walking up (9.0 over every turn, 83% of turns in the fight)
    dmgShare: 0.72,   // share of out that is damage (the rest is healing)
    inc: 6.1,         // damage a unit takes per turn of its own
    physShare: 0.69,  // share of damage taken that is physical
    elemShare: 0.042, // share of damage taken of any one element (the average of the eight)
    healIn: 2.6,      // healing a unit receives per turn of its own
    turnsLeft: 3.6,
    buffEff: 0.3,   // own damage buffs: measured worth against their share of output (effect_check dmgup, dmgup9, dmgupB, 2026-12-20)   // own turns still to come, from a turn picked at random
    activeShare: 0.83, // share of turns in the fight (a skill used)
    speed: 8.9, mv: 3.5, ap: 4,
    moveNeed: 0.37,   // share of turns with a move
    rangedShare: 0.6, spellShare: 0.32, weaponShare: 0.64,   // shares of damage from ranged, spell and weapon skills
    critChance: 0.093, critBonus: 0.5,
    castChance: 0.018,  // share of hits that land on a unit mid-cast
    pBreak: 0.5,        // chance a breakable control breaks before the target's turn (not measured yet)
    manaValue: 1.17,    // damage dealt per mana point spent
    manaNeed: 0.5,      // share of a mana gain that the unit would otherwise have run short of (not measured yet; the AI uses the unit's own: 1 - mana / pool)
    manaPool: 27, maxHP: 40, stat: 13.4,
    hitsPerTurn: 0.52,  // weapon hits a unit lands per turn
    adjAttacks: 0.25,   // melee hits a unit takes per turn
    pCash: 0.8,         // chance a set-up is cashed in (not measured yet)
    pFollow: 0.3,       // chance more stacks follow before a stack runs out (from the Chill check)
    dotEff: 0.57        // share of a DoT's ticks that count: targets die or move on first, re-applied ones refresh (from the Bleed, Burn and Poison checks)
  };
  const ctxOf = c => Object.assign({}, REF, c || {});
  // a lasting effect: d turns, each later one worth FADE of the one before, no longer than the turns that still matter
  const D = (d, c) => { const n = Math.max(0, Math.min(d, c.turnsLeft)), full = Math.floor(n); let s = 0, w = 1; for (let i = 0; i < full; i++) { s += w; w *= FADE; } return s + w * (n - full); };
  // one AP: a third of a turn, not a quarter: AP come in lumps (a 2-AP skill), so one lost often costs a whole skill (checked: Fatigue)
  const ap = c => c.out / 3, hex = c => 2 / c.mv * ap(c);   // one AP, one hex of movement, in HP

  // ---- Group 1: status fields, value per turn of one stack to the unit that has it ----
  // f(value, ctx, status) -> HP per turn
  const FIELD = {
    // tempo
    speedDelta: (v, c) => v / c.speed * c.out,
    apDelta: (v, c) => v * ap(c),
    moveDelta: (v, c) => v * hex(c) * c.moveNeed,
    jumpDelta: (v, c) => v * 0.5 * hex(c) * c.moveNeed,
    weaponCostDelta: (v, c) => -v * c.weaponShare * ap(c),
    spellCostDelta: (v, c) => -v * c.spellShare * ap(c),
    freezeCooldowns: (v, c) => -0.25 * c.out,
    // mana is only worth what it buys when the unit would run short (manaNeed): a full pool gains nothing (checked: Clarity in the AI head-to-head)
    noManaRegen: (v, c) => -0.12 * c.manaPool * c.manaValue * c.manaNeed,
    manaRegenPct: (v, c) => v / 100 * c.manaPool * c.manaValue * c.manaNeed,
    // a lost turn of a unit in the fight; checked at about 0.8 of one (some stunned foes die before the turn they lose)
    skipsTurn: (v, c, s) => -c.out * 0.8 * (s.breaksOnDamage ? 1 - c.pBreak : 1) - (s.clearsOnApply ? c.castChance * c.out : 0),
    // throughput
    damageMultiplier: (v, c) => (v - 1) * c.dmgShare * c.out,
    damageDealtMultiplier: (v, c) => (v - 1) * c.dmgShare * c.out,
    parryEachTurn: (v, c) => FIELD.parryMultiplier(0.5, c),   // a fresh Parry each turn (Bastion)
    vsBloodied: (v, c, s) => (v.mult - (s.damageDealtMultiplier || 1)) * 0.35 * c.dmgShare * c.out,   // the finisher's extra, on the share of blows that land on a foe under half HP (about a third)
    weaponBonus: (v, c) => v * c.weaponShare * c.dmgShare * c.out,
    paPerStack: (v, c) => v * c.weaponShare * c.dmgShare * c.out,
    strikeMult: (v, c) => (v - 1) * 0.5 * c.dmgShare * c.out,   // the first strike after a long move: about half the turns
    gapReach: (v, c) => v * hex(c) * c.moveNeed * 0.5,
    evade: (v, c) => v * 0.6 * c.inc,   // Willow Stance: a share of the physical hits coming in
    critDelta: (v, c) => (v < 0 ? -Math.min(-v / 100, c.critChance) : v / 100) * c.critBonus * c.dmgShare * c.out,   // crit can't fall below nothing
    critMultiplier: (v, c) => (v - 1 - c.critBonus) * c.critChance * c.dmgShare * c.out,
    guaranteedCrit: (v, c) => (1 - c.critChance) * c.critBonus * c.dmgShare * c.out * 0.5,   // one shot of the turn
    rangeDelta: (v, c) => v * 0.15 * c.rangedShare * c.out,
    lifesteal: (v, c) => v / 100 * c.dmgShare * c.out,
    // what it takes
    damageTakenMultiplier: (v, c) => -(v - 1) * c.inc,
    armorBonus: (v, c) => v / 100 * c.physShare * c.inc,   // armor is a percent cut of Physical (checked 2026-12-20: +20 armor and Resist for 3 turns measured 1.9, the old half price 1.3)
    resBonus: (v, c) => v / 100 * (1 - c.physShare) * c.inc,
    resPerStack: (v, c) => v / 100 * c.elemShare * c.inc,
    flatTakenK: (v, c) => -v * c.stat * c.adjAttacks * 2,   // every hit on it adds holy damage
    healMultiplier: (v, c) => (v - 1) * c.healIn,
    lifeBack: (v, c) => -v * c.inc,
    redirectsAllyDamage: (v, c) => v * 0.3 * c.inc,
    reflectK: (v, c) => v * c.stat * c.adjAttacks,
    parryMultiplier: (v, c) => (1 - v) * 0.5 * c.inc * c.adjAttacks + 0.3 * c.out * c.adjAttacks,
    untargetable: (v, c) => 0.8 * c.inc,
    // denial
    blocks: (v, c) => v.reduce((s, b) => s + (BLOCK[b] ? BLOCK[b](c) : BLOCK.other(c)), 0),
    switchesTeam: (v, c) => -2 * c.out,   // provisional: the sim measures Charm first (user, 2026-12-19)
    immune: (v, c) => 0.15 * c.out,
    zocRangePenalty: (v, c) => 0.1 * c.out,
    zone: (v, c) => 0.3 * c.out,
    killRefund: (v, c) => 0.1 * c.out,
    freeStep: (v, c) => 0.1 * c.out,
    freeDrop: (v, c) => 0.02 * c.out, noFallDamage: (v, c) => 0.02 * c.out,
    gainOnHurt: () => 0,   // only a unit's own Rage grows when struck (rageGain prices that); lent Rage does not
    spellBacklash: (v, c) => -0.3 * c.spellShare * c.out,
    ignoresVanish: (v, c) => -0.05 * c.out,
    // HP over time: one tick a turn ([turns, amount] is read by status())
    tick: () => 0,
    // shields count what they will absorb
    stacks: () => 0,
    // stacking payoffs: a share of what the third stack does
    // a stack counts its share of the third stack's payoff, times the chance more stacks follow in time (checked: Chill)
    discharge: (v, c) => -v.k * c.stat / 3 * c.pFollow,   // the third Static discharges on its bearer
    atStacks: (v, c) => -c.out / 3 * c.pFollow,   // the third Chill Freezes
    enchant: (v, c) => c.hitsPerTurn * (v.k * c.stat + (v.burn ? v.burn.turns * v.burn.k * c.stat * 0.8 : 0)),
    // set by a skill; the skill's own price counts it
    ward: () => 0, stance: () => 0
  };
  // fields that only describe how another field works, or when it runs out
  const META = new Set(['label', 'desc', 'negative', 'decrement', 'stackable', 'clearsAtTurnStart', 'storedOn', 'aiRule', 'clearedBy', 'clearedAt',
    'clearsOnApply', 'breaksOnDamage', 'selfDebuff', 'consumedOnAttack', 'payload', 'resElement', 'resetAt', 'movedHexes',
    'ignoresShield']);   // ignoresShield: Burn gets past a shield; only the AI's live context counts it
  const BLOCK = {
    move: c => -c.moveNeed * 0.25 * c.out,   // checked: Root and Pin are worth little while the AI doesn't kite (revisit after phase 4) dash: c => -0.05 * c.out, forcedMove: c => 0.03 * c.out,
    ability: c => -0.85 * c.out, guard: c => -0.03 * c.out, 'tag:spell': c => -c.spellShare * c.out, other: c => -0.1 * c.out
  };
  // statuses whose rule lives in the engine by name (no fields), per turn
  const RULE = {
    disarm: c => -0.6 * c.weaponShare * c.out, taunt: c => 0.3 * c.inc, evasion: c => 0.5 * c.out, deathSave: c => c.out,
    guard: c => 0.5 * c.inc, charge: c => ap(c), confused: c => -0.8 * c.out, fear: c => -0.3 * c.out,   // Fear bars one target and the way to it (2026-12-22)
   
    contract: c => -0.2 * c.out, quarry: c => -0.15 * c.out, lien: c => -0.1 * c.out, lawbreaker: c => -0.1 * c.out, pardoned: c => 0.05 * c.out,
    kings_writ: c => 0.1 * c.out, hue: c => 0.1 * c.out, break_word: c => 0.4 * c.spellShare * c.out, unbent: c => 0.3 * (1 - c.physShare) * c.inc,
    chanting: () => 0, last_rider: c => 0.05 * c.out, riding: c => 0.05 * c.out, lantern: c => 0.1 * c.out, overwatch: c => 0.4 * c.out, breath: c => c.out / 3, vessel: c => 0.8 * c.inc, command_mark: c => 0.1 * c.out, warned: c => 0.25 * c.out,
    sure_foot: c => 0.05 * c.out, vigil: c => 0.35 * c.inc, no_pass: c => 0.3 * c.out, lockdown: c => 0.15 * c.out, roused: c => 0.15 * c.out, not_yet: c => 0.8 * c.out, undying: c => 1.2 * c.inc, linger: c => 0.3 * c.out, skyfall: c => 0.4 * c.out, mx_strong: c => 0.35 * c.out, mx_wide: c => 0.4 * c.out, mx_fumes: c => 0.3 * c.out, fire_tonic: c => 0.35 * c.out,
    dread_chain: c => 0.3 * c.out, trial: c => 0.25 * c.out, weak_point: c => 0.3 * c.out, shared_fate: c => 0.35 * c.out, called: c => 0.2 * c.out, mantle: c => 0.25 * c.out, hold_charge: c => 0.25 * c.out, aloft: c => 0.2 * c.out, reap: c => 0.3 * c.inc, soul_claim: c => 0.4 * c.out, blood_price: c => 0.6 * c.inc, spellbreak: c => 0.5 * c.out, poisoned_cup: c => 0.5 * c.out,
    widen: c => 0.3 * c.out, twin: c => 0.6 * c.out, quickcast: c => ap(c), reach: () => 0,
    rot: c => -2, shield: () => 0, poison: () => 0, bleed: () => 0, burn: () => 0, regen: () => 0
  };
  // paid once, not every turn: a payoff, a single hit avoided, the next spell or crit
  const ONCE = new Set(['atStacks', 'discharge', 'guaranteedCrit', 'critMultiplier', 'evasion', 'deathSave', 'quickcast', 'twin', 'widen', 'charge']);
  const statusDef = (S, name) => (S && S[name]) || null;
  // value to the unit that has it: status `name` for `turns` turns (or a DoT [turns, amount]), `stacks` stacks
  // more damage dealt, as a buff, is worth far less in play than its share of output (checked 2026-12-20: +20% for 3 turns measured 1.0 against 4.4; +100%, 3.0 against 27): REF.buffEff
  const DEALT = new Set(['enchant', 'damageMultiplier', 'damageDealtMultiplier', 'weaponBonus', 'paPerStack', 'strikeMult', 'critDelta', 'critMultiplier', 'guaranteedCrit', 'lifesteal']);
  // (a next-hit buff, consumedOnAttack, is spent on a hit it is sure of: no buffEff. A drawback on one's own standing status, such as a stance's -15%, counts the same way; a debuff put on a foe, such as Wither, keeps its full price, as measured)
  function status(S, name, turns, stacks, c0) {
    const c = ctxOf(c0), s = statusDef(S, name); if (!s && !RULE[name]) return { v: 0, missing: name };
    let n = Array.isArray(turns) ? turns[0] : turns; if (typeof n !== 'number') n = 1; if (s && s.consumedOnAttack) n = Math.min(n, 1);
    const k = stacks || 1; let per = 0, now = 0;
    if (Array.isArray(turns) || (s && s.tick)) { const amt = Array.isArray(turns) ? +turns[1] || 0 : 2; return { v: (name === 'regen' ? 1 : -1) * amt * D(n, c) * c.dotEff }; }
    if (name === 'shield') return { v: Math.min(+turns || 0, c.inc * D(3, c)) };
    if (RULE[name]) { if (ONCE.has(name)) now += RULE[name](c); else per += RULE[name](c); }
    if (s) for (const f in s) { if (META.has(f)) continue; const fn = FIELD[f]; if (!fn) return { v: 0, missing: name + '.' + f }; let x = fn(s[f], c, s); if (DEALT.has(f) && !s.consumedOnAttack && !s.negative) x *= c.buffEff; if (ONCE.has(f)) now += x; else per += x; }
    return { v: (per * D(n, c) + now) * k };
  }

  // ---- Group 2: trigger effects, value to the side that sets them off ----
  const TRIGGER = {
    applyStatus: (e, c, S) => { const v = status(S, e.status, e.turns || e.payload || 1, 1, c).v; return e.target === 'self' || e.target === 'pet' ? v : -v; },
    // on open ground a shove or pull is worth about nothing (checked): the foe steps back, and you lose your reach too.
    // What it is worth comes from the ground (a ledge, a hazard, water, a zone of control): the AI's live context adds that.
    push: (e, c) => c.ground ? c.ground(e) : 0,
    pull: (e, c) => c.ground ? c.ground(e) : 0,
    teleport: (e, c) => e.target === 'self' ? 0.3 * c.out : (e.hexes || 1) * hex(c),
    gainMeter: (e, c) => (e.amount || 0) / 100 * c.out,
    gainMana: (e, c) => (e.amount || 0) * c.manaValue * c.manaNeed,
    reduceCooldown: (e, c) => (e.amount || 1) * (e.longest ? 0.12 : 0.25) * c.out,
    stripBuffs: (e, c) => (e.count || 1) * 0.25 * c.out,
    cleanse: (e, c) => (e.count || e.amount || 1) * 0.25 * c.out,
    heal: (e, c) => +e.amount || 0, shield: (e, c) => Math.min(+e.amount || 0, c.inc)
  };

  // ---- Groups 3 to 6: skill keys ----
  const BASE = new Set(['n', 'show', 'desc', 'tip', 'nw', 'onceFight', 'notSelf', 'keepsVanish', 'wildEl', 'descT', 'tags', 'id', 'shot', 'jp', 'k', 'c', 'm', 'mAdd', 'r', 'ct', 'parts', 'wr', 'wn', 'cd', 'area', 'len', 'radius', 'self',
    'aiBonus', 'lineRange', 'fx', 'selfFx', 'triggers', 'isAttack', 'wid', 'turns', 'enchantShow', 'withSelf', 'forkJitter', 'free', 'oncePerTurn', 'oneSide', 'p', 'summonId', 'spot', 'mix', 'vial', 'ingredient', 'tonic']);
  // Group 3: keys that change the hit itself; the damage estimate counts them
  const HIT = new Set(['flank', 'ignore', 'pierceShield', 'bonusVsStatus', 'multVsStatus', 'bonusPerStack', 'bonusPerNegative', 'bonusPerDot', 'bonusIfVanished',
    'bonusOnWild', 'bonusIfPetAdjacent', 'shieldScale', 'execute', 'contractMult', 'quarryMult', 'vsBarrier', 'vsLaw', 'bloodied', 'flurry',
    'shots', 'arrows', 'rimShare', 'centerOnly', 'multIfAny', 'allStacks', 'debtDmg', 'lance', 'storm', 'holy', 'triage', 'sanctify', 'widen', 'widenSplash', 'sky', 'twin',
    'randomEach', 'burstMa', 'riftAim', 'riftReach', 'flowRadius', 'finisherAt', 'thornsElement', 'linkToo', 'bankIfEmpty', 'spendAim', 'rootedAim',
    'siegeRaze', 'breaksWalls', 'throwAside', 'fxHit', 'fxUnless', 'fxVsStatus', 'groundStartOnly', 'compound', 'ledgerHeal', 'onlyStatus', 'exorcism']);
  // Group 6: limits on when the skill can be used
  const LIMIT = new Set(['needs', 'needsSay', 'needsPet', 'needsBloodied', 'needsDebt', 'minR', 'onlyCart', 'story', 'nearCart', 'beside', 'besideAlly', 'myLien',
    'hpCostMax', 'pickup', 'putdown', 'winch', 'work', 'linkReach', 'swap', 'transferStatus', 'follows', 'packCd', 'corpse', 'ontoWild', 'climbBonus']);
  // Group 4: riders with a direct price, value to the side that uses the skill. (A: the resolved skill, dmg: its expected damage)
  const RIDER = {
    // stagger pushes the foe back in the turn order: worth over twice its share of the meter (checked), plus a cast it breaks
    stagger: (v, c) => v / 60 * c.out + (c.castChance * c.out) * Math.min(1, v / 10),
    mv: (v, c) => v * hex(c) * 0.5, leap: (v, c) => v * hex(c) * 0.5, shotBlink: (v, c) => hex(c) * 0.5, stepAfter: (v, c) => hex(c) * 0.5,
    flickerBlink: (v, c) => hex(c) * 0.5, freeLeap: (v, c) => 2 * hex(c) * 0.5, trample: (v, c) => hex(c) * 0.5, dashLine: (v, c) => 2 * hex(c) * 0.5, shove: () => 0, blast: (v, c) => hex(c) * 0.5,
    drain: (v, c, A, dmg) => v * dmg, drainPerDebuff: (v, c, A, dmg) => v * dmg * 0.5, healSelfPerHit: (v, c) => (v.base || 0) + (v.perBleed || 0),
    selfHealIfNegative: (v, c) => (+v || 0) * 0.5, drainIfPulled: (v, c, A, dmg) => 0.3 * dmg, healPerFeared: (v, c) => +v * 0.5 || 0,
    hpCostPct: (v, c) => -(v < 1 ? v : v / 100) * c.maxHP * 0.6,   // a share of current HP (written 0.15), paid from a pool that is mostly full: about 60% of max
    detonate: (v, c) => 0.3 * c.out, detonateRegen: (v, c) => 0.3 * c.out, consumeStatus: (v, c) => 0.2 * c.out, judgedBurst: (v, c) => 0.3 * c.out,
    giveMana: (v, c) => (+v || 0) * c.manaValue * c.manaNeed, burnMana: (v, c) => 4 * c.manaValue * c.manaNeed, drainMana: (v, c) => (+v || 3) * c.manaValue * c.manaNeed,
    stunIfFlank: (v, c, A, dmg, S) => 0.4 * -status(S, 'stun', 1, 1, c).v,
    extraStacks: (v, c) => (+v || 1) * 0.1 * c.out,
    cleanse: (v, c) => (+v || 1) * 0.25 * c.out,
    orderAlly: (v, c) => 0.5 * c.out, pincer: (v, c) => 0.15 * c.out,
    spray: (v, c) => 0.3 * c.out,   // Spellbow shots: elemental spray over the hexes around the target
    rot: (v, c) => (+v || 1) * 2 * D(3, c)   // Rot stacks: 2 a turn each, until washed off
  };
  // Group 5: set-ups (resources and board objects): the payoff they add, times the chance it is cashed in, one turn away.
  // A first formula of one shape for each; the class plans of phase 6 refine them.
  const later = (payoff, c, turns) => payoff * c.pCash * Math.pow(FADE, turns || 1);
  // Set-up prices read the game's own numbers (combatRules), handed in with useRules(); without them the first formulas below stand.
  let R = null; const useRules = r => { R = r; };
  const foeSt = (S, k, t, c) => -status(S, k, t, 1, c).v, ownSt = (S, k, t, c) => status(S, k, t, 1, c).v;
  const ALLIES = 3;   // units a team-wide set-up reaches (doctrines), the 3v3 reference
  const MECH = {
    // Rogue coats: the next N weapon hits each carry the coat's rider
    coat: (v, c, A, S) => { const C = R.coatings; let per = 0;
      if (v === 'poison') per = foeSt(S, 'poison', [(+A.coatDot || 0.75 * c.stat), C.poisonTurns], c) + foeSt(S, 'sickened', C.sickened, c);
      else if (v === 'sap') per = C.mana * c.manaValue * c.manaNeed * (1 + C.manaShare);
      else if (v === 'daze') per = RIDER.stagger(C.stagger, c);
      return later(C.hits * per, c); },
    // Archer arrows: ride each bow shot while nocked (one turn, one shot; user, 2026-12-23)
    equip: (v, c, A, S) => { const a = R.arrows[v]; if (!a) return 0; let per = 0;
      if (a.bleed) per += foeSt(S, 'bleed', [a.bleed[1] * c.stat, a.bleed[0]], c);
      for (const k in a.fx || {}) per += foeSt(S, k, 1, c);   // shot after shot refreshes it: about one new turn a shot
      if (a.stagger) per += RIDER.stagger(a.stagger, c);
      if (a.power) per += (a.power - 1) * c.out * c.weaponShare - (a.range < 0 ? hex(c) * 0.5 : 0);
      return per * c.rangedShare * D(1, c); },
    // Enchanter: the ally's weapon hits carry the enchant for its turns
    enchant: (v, c, A, S) => ownSt(S, v === 'last' ? 'flame_enchant' : v, A.turns || 3, c),
    // Monk / Duelist stances: a standing mode, bonus and drawback, for the rest of the fight
    stance: (v, c, A, S) => { const s = S['stance_' + v]; if (!s) return later(0.3 * c.out, c, 0); const all = D(c.turnsLeft, c);
      let bonus = 0;   // what the stance's own rule gives each turn (the status prices only its fields)
      if (v === 'riposte') bonus = ownSt(S, 'parry', 1, c);
      if (v === 'breaker') bonus = 2 * c.weaponShare * foeSt(S, 'exposed', 2, c);   // two stacks a hit
      if (v === 'mantis') bonus = 0.25 * c.out; if (v === 'willow') bonus = (s.evade || 0) * 0.6 * c.inc + (s.moveDelta || 0) * hex(c) * c.moveNeed;
      if (v === 'vanguard') bonus = ((s.strikeMult || 1) - 1) * c.out * c.weaponShare * c.moveNeed + (s.gapReach || 0) * hex(c) * 0.5 * c.moveNeed;
      return ownSt(S, 'stance_' + v, c.turnsLeft, c) + bonus * all; },
    // Warlord doctrines: bonus and drawback on every ally for the rest of the fight
    doctrine: (v, c, A, S) => S['doc_' + v] ? ALLIES * (ownSt(S, 'doc_' + v, c.turnsLeft, c) + ownSt(S, 'doc_' + v + '_cost', c.turnsLeft, c)) : later(0.4 * c.out, c, 0),
    // Siegebreaker Dig In: emplaced for about two turns, +30% on this turn's weapon skills
    emplace: (v, c, A, S) => ownSt(S, 'emplaced', 2, c) + 0.3 * c.out * c.weaponShare,
    // Bard encores: the song sounds again next turn with its encore effects
    encore: (v, c, A, S) => { let e = 0; for (const k in (v && v.fx) || {}) e += A.k === 'dmg' || A.k === 'debuff' ? foeSt(S, k, v.fx[k], c) : ownSt(S, k, v.fx[k], c); return later(e, c); },
    // Berserker Rage: +10% Physical a stack for its 3 turns
    rageGain: (v, c, A, S) => (+v || 1) * (S.rage ? S.rage.paPerStack : 0.1) * c.physShare * c.out * D(3, c),
    // Marksman Aim: +crit a stack until spent (about 2 shots), the third stack a sure crit
    aim: (v, c) => { const cd = c.critBonus || 0.5; return later((R.aim.crit / 100 * cd * 2 + cd / R.aim.max) * c.out * c.weaponShare, c, 0); },
    // Crier laws: Outlaw marks one foe for the whole side; the others tax both sides alike (a small net edge for the side that planned it)
    law: (v, c) => { const foes = 2, L = R.laws;   // about two foes inside the law's reach
      if (v === 'outlaw') return (L.outlaw - 1) * c.out * D(3, c);
      if (v === 'stand') return foes * 0.5 * L.stand * hex(c) * c.moveNeed * D(3, c);   // only the enemy: those that start beside someone (about half)
      if (v === 'curfew') return foes * (L.curfew * hex(c) * c.moveNeed + L.dashCost * ap(c) * 0.1) * D(3, c);
      return 0.15 * c.out * D(3, c); },   // King's Peace: both sides alike, a small net edge
    // Shaman totems: four turns, allies or foes within 2 (about 1.5 of them)
    totem: (v, c, A) => { const T = R.totems, n = 1.5;
      if (v === 'flame') return D(T.turns, c) * n * ((+A.pulse || 0.22 * c.stat) + 0.1 * c.elemShare * c.inc);   // fire on foes near it each turn, and their Scorched
      if (v === 'tide') return D(T.turns, c) * n * T.tideMana * c.manaValue * c.manaNeed;
      return D(T.turns, c) * n * Math.min(+A.pulse || 0.35 * c.stat, c.inc) * 0.5; },   // ward: a fresh shield each turn on about 1.5 allies, about half of it soaking a blow
    // Blood Knight Debt: +1% damage per 1% of max HP owed, repaid by damage dealt, interest each turn (the HP paid is hpCostPct's)
    debt: (v, c, A) => { const d = (A.hpCostPct || 0.15) * c.maxHP, turns = Math.min(3, d / Math.max(1, R.debt.repay * c.out * c.dmgShare));
      return (d / c.maxHP) * c.dmgShare * c.out * c.buffEff * D(turns, c) - R.debt.interest * d * D(turns, c); },
    // AP banked for next turn (Dark Pact) and AP lent to an ally (Short Loan: paid back the turn after, so only the timing is gained)
    charge: (v, c) => later((+v || 1) * ap(c), c, 1),
    loan: (v, c) => (+v || 1) * ap(c) * (1 - FADE) * 2,
    // Reckoner: a lien's points are cashed by Call In (35% of Physical each); half the credit to each side of the pair
    lien: (v, c) => later(Math.min(R.liens.lienMax, 3) * 0.35 * c.stat * 0.5, c, 2),
    callIn: (v, c) => 2 * (+v || 0.35) * c.stat * 0.5,
    // Assassin contract: +15% against one foe while it lives, and the kill's reward (1 AP, Vanish, a reset) if it dies first
    contract: (v, c, A, S) => (R.contract.mult - 1) * c.dmgShare * c.out * c.buffEff * D(3, c) + 0.4 * (ap(c) + ownSt(S, 'vanish', 1, c)),
    // summons: the minion acts on its own (about half a unit's output) and soaks blows (its HP, half of it drawing fire)
    minion: (v, c) => 0.5 * c.out * D(3, c) + 0.5 * 24,
    // a revived ally comes back weak (30% HP): a couple of turns of its output, faded
    revive: (v, c) => c.out * D(2, c),
    // Thunderstorm: its bolts over its turns, about half landing on foes, each the skill's own hit
    tempest: (v, c, A) => (v.bolts || 3) * D(v.turns || 3, c) * 0.5 * ((A.parts && A.parts[0] && +A.parts[0].k) || 0.5) * c.stat,
    // ground that hurts foes: its own damage each turn a foe stands in it (about one foe), plus burn or bleed it carries
    wild: (v, c, A) => { const hit = (v.kind === 'briar' ? ((A.parts && A.parts[0] && +A.parts[0].k) || 0.5) * c.stat : 0); return hit * D(Math.min(v.turns || 3, 2), c) + 0.3 * c.out * D(1, c); }
  };
  const viaRules = (k, first) => (v, c, A, S) => R && MECH[k] ? MECH[k](v, c, A, S) : first(v, c, A, S);
  const SETUP = {
    opener: (v, c) => later(0.25 * c.out, c), finisher: () => 0, flowPer: () => 0, flowStagger: () => 0,
    shadeGain: (v, c) => later(0.25 * c.out, c), shadeSpend: () => 0, blinkAfter: (v, c) => later(0.3 * c.out, c), shadePerHit: (v, c) => later(0.25 * c.out, c), comboLeap: (v, c) => later(0.1 * c.out, c), comboFast: (v, c) => later(0.1 * c.out, c), comboPull: (v, c) => later(0.1 * c.out, c), voltGain: (v, c) => later(0.2 * c.out, c), voltPerHit: (v, c) => later(0.1 * c.out, c),
    spendVolts: () => 0, encore: (v, c) => later(0.2 * c.out, c), spendVerse: () => 0, aim: (v, c) => later(0.3 * c.out, c), charge: (v, c) => later(ap(c), c),
    rageGain: (v, c) => later((+v || 1) * 0.1 * c.out, c), wfPer: (v, c) => later(0.1 * c.out, c), coat: (v, c) => later(3 * 0.15 * c.out, c), coatDot: () => 0, equip: (v, c) => later(0.15 * c.out, c, 0),
    contract: (v, c) => later(0.4 * c.out, c), markQuarry: (v, c) => later(0.3 * c.out, c), debt: (v, c) => later(0.3 * c.out, c),
    lien: (v, c) => later(0.3 * c.out, c), lienAdd: (v, c) => later(0.1 * c.out, c), loan: (v, c) => later(ap(c), c), forgive: (v, c) => later(0.2 * c.out, c),
    callIn: (v, c) => 0.3 * c.out, foreclose: (v, c) => 0.5 * c.out, garnish: (v, c) => ap(c) * 2, law: (v, c) => later(0.3 * c.out, c),
    stance: (v, c) => later(0.3 * c.out, c, 0), doctrine: (v, c) => later(0.4 * c.out, c, 0), order: (v, c) => later(0.3 * c.out, c, 0),
    enchant: (v, c) => later(c.hitsPerTurn * 0.3 * c.out, c, 0), blessing: (v, c) => later(0.2 * c.out, c), wild: (v, c) => later(0.3 * c.out, c),
    strangle: (v, c) => 0.5 * c.out, wildfire: (v, c) => 0.5 * c.out, igniteR: () => 0, ignite: (v, c) => 0.3 * c.out, oil: (v, c) => 0.2 * c.out,
    // class overhaul phase 4: orders, the Tether and the Tracker's and Marksman's new tools; the AI weighs the real board
    // phase 5: the AI weighs these on the real board (ai.js, newPlan)
    coverShield: v => (v || 0) * 0.6, scan: (v, c) => 0.1 * c.out, shatters: (v, c) => 0.3 * c.out, needsSt: () => 0, steals: (v, c) => 0.4 * c.out, confess: (v, c) => 0.4 * c.out, smoke: (v, c) => 0.3 * c.out, seed: (v, c) => 0.4 * c.out,
    bodyTurns: (v, c) => 0.1 * c.out, ritesShield: v => v || 0, lingerPer: () => 0, playOn: (v, c) => 0.6 * c.out, wound: (v, c) => 0.4 * c.out, merges: (v, c) => 0.5 * c.out, finale: (v, c) => 0.7 * c.out, verseWide: (v, c) => 0.15 * v * c.out,
    // phase 6
    shoveStep: (v, c) => 0.25 * c.out, pins: (v, c) => 0.4 * c.out, tree: (v, c) => 0.8 * c.out, treeRegen: () => 0, pulses: (v, c) => 0.5 * c.out, graveShield: v => v || 0, fateShare: (v, c) => 0.4 * c.out, fateTurns: () => 0, bankVerses: (v, c) => 0.1 * c.out, mantleDot: () => 0, decoyHp: (v, c) => 0.4 * c.inc,
    orderAll: (v, c) => 0.6 * c.out, holdShield: () => 0, wayOut: (v, c) => 0.3 * c.out, hangs: (v, c) => 0.6 * c.out, layHands: (v, c) => 1.2 * c.inc, swapWounds: (v, c) => 0.8 * c.out, livingWall: (v, c) => 0.5 * c.out, drags: (v, c) => 0.3 * c.out, nullify: (v, c) => 0.4 * c.out, howl: (v, c) => 0.4 * c.out, severs: (v, c) => 0.2 * c.out,
    needsVanish: (v, c) => -0.3 * c.out, strikes: (v, c) => 0.8 * c.out,
    choose: () => 0, of: () => 0, place: (v, c) => 0.4 * c.out, cmd: (v, c) => 0.6 * c.out, command: (v, c) => -0.15 * v * c.out, cmdMark: (v, c) => later(0.3 * c.out, c), spendKarma: (v, c) => 0.1 * c.out,
    needsLink: () => 0, onlyLink: () => 0, giveManaPct: (v, c) => v * 25 * c.manaValue * c.manaNeed, behind: (v, c) => 0.15 * c.out, keepAim: () => 0, zone: (v, c) => 0.8 * c.out, warns: () => 0, hexes: () => 0, chainShare: () => 0,
    // Rune Guard: a rune guards while held and pays when released; the AI weighs the real board (LO.rune.ai, LO.rune.worth)
    rune: (v, c) => later(0.3 * c.out, c), retrace: (v, c) => later(0.5 * c.out, c), release: (v, c) => 0.5 * c.out, undertow: (v, c) => 0.2 * c.out, drawOut: (v, c) => 0.4 * c.out, rootVine: (v, c) => 0.2 * c.out,
    vantage: (v, c) => 0.15 * c.out, emplace: (v, c) => later(0.3 * c.out, c, 0),
    // board objects: value per turn x expected life (fading)
    totem: (v, c) => 0.3 * c.out * D(3, c), totemHp: () => 0, pulse: () => 0, echoNet: (v, c) => 0.1 * c.out,
    wall: (v, c) => 0.3 * c.out * D(2, c), hallow: (v, c) => 0.3 * c.out * D(2, c), consecrates: (v, c) => 0.2 * c.out * D(2, c),
    groundFx: () => 0, well: (v, c) => 0.3 * c.out, rod: (v, c) => 0.3 * c.out * D(3, c), tempest: (v, c) => 0.5 * c.out * D(2, c),
    banner: (v, c) => 0.3 * c.out * D(3, c), linkAlly: (v, c) => 0.3 * c.out * D(3, c), linkShare: () => 0, linkMend: () => 0, linkMove: (v, c) => 0.2 * c.out,
    linkBleed: (v, c, A, S) => { const t = (A.fx && +A.fx.bloodthirst) || 2; return c.weaponShare * foeSt(S, 'bleed', [+v || 0.13 * c.stat, 2], c) * D(t, c); }, riftEcho: (v, c) => 0.2 * c.out,   // linkBleed: the ally's hits cause Bleed while linked
    minion: (v, c) => c.out * D(3, c) * 0.5, corpseRaise: () => 0, revive: (v, c) => c.out * D(c.turnsLeft, c), petStrike: (v, c) => 0.5 * c.out,
    cart: (v, c) => 0.3 * c.out * D(3, c), cartBoost: (v, c) => 0.2 * c.out, cartDrive: (v, c) => 0.4 * c.out, brace: (v, c) => 0.3 * c.inc,
    chain: (v, c) => 0.1 * c.out, persist: (v, c) => 0.2 * c.out, snap: () => 0, boost: () => 0
  };
  for (const k in MECH) SETUP[k] = viaRules(k, SETUP[k] || (() => 0));
  // price a resolved skill's extras (not its direct damage, heal or shield): [{ key, v }] and the total, value to its user
  function price(A, S, c0, dmg) {
    const c = ctxOf(c0), out = []; dmg = dmg || 0; const add = (key, v) => { if (v) out.push({ key, v: Math.round(v * 10) / 10 }); };
    const onFoe = A.k === 'dmg' || A.k === 'debuff' || A.k === 'trap';
    // a status put on yourself counts down at the end of this turn: half of this turn's AP is left for it, then its other turns (checked 2026-12-20)
    const own = t => Array.isArray(t) ? t : typeof t === 'number' ? Math.max(0.5, t - 0.5) : t;
   // fx land on the target: a foe for damage, debuffs and traps, a friend (or the user) otherwise
    for (const k in A.fx || {}) { if (k === 'shield') continue; const s = status(S, k, A.k === 'self' ? own(A.fx[k]) : A.fx[k], 1, c); add('fx.' + k, onFoe ? -s.v : s.v); }
    for (const k in A.selfFx || {}) add('self.' + k, status(S, k, own(A.selfFx[k]), 1, c).v);
    for (const g of A.triggers || []) for (const e of g.effects || []) if (TRIGGER[e.type]) add('trig.' + e.type, TRIGGER[e.type](e, c, S));
    for (const k in A) { if (RIDER[k]) add(k, RIDER[k](A[k], c, A, dmg, S)); else if (SETUP[k]) add(k, SETUP[k](A[k], c, A, S)); }
    return { total: Math.round(out.reduce((s, x) => s + x.v, 0) * 10) / 10, parts: out };
  }
  // Everything a skill or status uses that has no price: the coverage test fails on any of these.
  function missing(D0) {
    const S = D0.combatRules.statuses, miss = new Set(), seen = new Set();
    const checkStatus = n => { if (seen.has(n)) return; seen.add(n); const s = S[n]; if (!s && !RULE[n]) { miss.add('status ' + n); return; }
      for (const f in s || {}) if (!META.has(f) && !FIELD[f]) miss.add('status field ' + n + '.' + f);
      if (s && s.atStacks) for (const k in s.atStacks) for (const n2 in s.atStacks[k]) checkStatus(n2);
      if (s && s.enchant && s.enchant.fx) for (const n2 in s.enchant.fx) checkStatus(n2); };
    for (const n in S) checkStatus(n);
    for (const [id, A] of Object.entries(D0.abilities)) {
      for (const k in A) if (!BASE.has(k) && !HIT.has(k) && !LIMIT.has(k) && !RIDER[k] && !SETUP[k]) miss.add('skill key ' + k + ' (' + id + ')');
      for (const k in A.fx || {}) if (k !== 'shield') checkStatus(k);
      for (const k in A.selfFx || {}) if (k !== 'shield') checkStatus(k);
      for (const g of A.triggers || []) for (const e of g.effects || []) { if (!TRIGGER[e.type]) miss.add('trigger ' + e.type + ' (' + id + ')'); if (e.status) checkStatus(e.status); }
    }
    return [...miss].sort();
  }
  const api = { FADE, REF, ONCE, D, ctxOf, FIELD, META, BLOCK, RULE, TRIGGER, BASE, HIT, LIMIT, RIDER, SETUP, status, price, missing, useRules };
  if (typeof window !== 'undefined') window.GAME_EFFECTS = api; else if (typeof self !== 'undefined') self.GAME_EFFECTS = api;
  if (typeof module !== 'undefined') module.exports = api;
})();
