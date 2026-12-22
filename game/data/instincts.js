// Monster instincts (Project doc design/monster_instincts.md): leanings the battle AI follows on most turns. They add weight to
// targets, skills and tiles in GAME_AI.step (ai.js); they never forbid an action. Players are not told. Pure functions, no DOM.
// ctx: { foes (visible), mates, dist, nbrs, flank(u,t), round }
(function () {
  const OF = {}, add = (kind, ids, hitRun) => ids.split(' ').forEach(id => { OF[id] = { kind, hitRun: !!hitRun }; });
  add('pack', 'dire_wolf snow_wolf shadow_wolf drake_whelp venom_whelp shadow_whelp');
  add('pack', 'imp venom_imp storm_imp', true);
  add('predator', 'banshee mad_wisp scorpion vine_scorpion sun_scorpion giant_spider frost_spider venom_spider cave_worm grave_worm ironjaw_worm');
  add('predator', 'giant_bat vampire_bat echo_bat', true);
  add('guardian', 'cave_bear frost_bear ironhide_bear stone_golem ice_golem moss_golem marsh_crab crystal_crab pearl_crab basilisk mire_basilisk jade_basilisk water_elemental mourning_dryad mimic iron_mimic gilded_mimic man_eater blood_lily nightshade');
  add('mindless', 'ghoul plague_ghoul bog_ooze acid_ooze moss_jelly maw_horror void_maw fungal_maw fire_elemental fallen_zealot');
  add(null, 'bone_archer venom_archer spellbone_archer watching_eye storm_eye radiant_eye storm_elemental', true);

  const I = window.GAME_INSTINCTS = { OF, chance: 0.7, step: 2, leash: 3, leashRounds: 2, snareBias: 3, snaredBias: 4,
    // stealth: now and then one of these starts a fight unseen and strikes harder from hiding
    stealthChance: 0.2, stealthRounds: 2, stealthMult: 1.5,
    STEALTH: 'giant_spider frost_spider venom_spider cave_worm grave_worm ironjaw_worm shadow_wolf mimic iron_mimic gilded_mimic man_eater blood_lily nightshade'.split(' ') };
  I.startsHidden = (job, rnd) => I.STEALTH.includes(job) && (rnd || Math.random)() < I.stealthChance;
  const NONE = { kind: null, hitRun: false };
  // what this unit leans to this turn (rolled once a turn); summoned, following and escorted units have none
  I.active = (u, turn, rnd) => {
    const def = OF[u.job];
    if (!def || u.owner || u.follows || u.guest) return NONE;
    if (u.insTurn !== turn) { u.insTurn = turn; u.insOn = (rnd || Math.random)() < I.chance; }
    if (!u.insHome) u.insHome = { x: u.x, y: u.y };
    return u.insOn ? def : NONE;
  };

  const SNARE = ['root', 'slow', 'pin', 'stun', 'mez'];
  const snared = t => SNARE.some(k => t.st[k] > 0);
  const packmates = (u, c) => c.mates.filter(m => m !== u && OF[m.job] && OF[m.job].kind === 'pack');
  const nearest = (u, c) => Math.min(99, ...c.foes.map(f => c.dist(u, f)));
  // the softest foe: low health and thin armour, with a little weight for closeness
  I.prey = (u, c) => c.foes.reduce((best, f) => {
    const v = f.hp * (1 + (f.armor || 0) / 100) + c.dist(u, f) * 2;
    return !best || v < best.v ? { f, v } : best;
  }, null);
  // the foe the pack is closing on
  I.quarry = (u, c) => c.foes.reduce((best, f) => {
    const v = packmates(u, c).reduce((s, m) => s + c.dist(m, f), c.dist(u, f));
    return !best || v < best.v ? { f, v } : best;
  }, null);

  // extra value for using skill A on foe f
  I.foeBias = (ins, u, f, A, c) => {
    switch (ins.kind) {
      case 'pack': return (packmates(u, c).some(m => c.dist(m, f) === 1) ? 5 : 0) + (c.flank(u, f) ? 2 : 0);
      case 'predator': { // the weakest, and whoever is already caught: web first, then bite
        const p = I.prey(u, c), snare = !u.lurk && A.fx && SNARE.some(k => A.fx[k]);
        return (p && p.f === f ? 8 : 0) + (snare && !snared(f) ? I.snareBias : 0) + (A.k === 'dmg' && snared(f) ? I.snaredBias : 0);
      }
      case 'guardian': return (c.dist(u, f) === 1 ? 3 : 0) + (f.lastHit === u ? 6 : 0);
      case 'mindless': return c.dist(u, f) === nearest(u, c) ? 8 : 0;
      default: return 0;
    }
  };
  // how much a turn spent on itself or its side is worth to it
  I.selfMult = (ins, u, A, c) => {
    if (!['self', 'buff', 'heal'].includes(A.k)) return 1;
    if (ins.kind === 'mindless') return 0.3;
    if (ins.kind === 'pack' && A.fx && A.fx.haste && packmates(u, c).some(m => c.dist(m, u) <= 3)) return 1.8;
    return 1;
  };
  // added to a tile's score when choosing where to walk; `hits` says whether a strong skill reaches a foe from it
  I.tileBias = (ins, u, p, hits, c) => {
    let v = 0;
    const ndist = Math.min(99, ...c.foes.map(f => c.dist(p, f)));
    if (ins.hitRun && hits) v += ndist;
    switch (ins.kind) {
      case 'pack': {
        const q = I.quarry(u, c);
        if (q) v -= c.dist(p, q.f);
        const at = Object.assign({}, u, p);
        for (const f of c.foes) if (c.dist(p, f) === 1) {
          v = Math.max(v, v + (packmates(u, c).some(m => c.dist(m, f) === 1) ? 4 : 0) + (c.flank(at, f) ? 3 : 0));
        }
        break;
      }
      case 'predator': {
        const q = I.prey(u, c);
        if (q) v += (c.dist(p, q.f) <= 1 ? 40 : 0) - c.dist(p, q.f) * 2;
        break;
      }
      case 'guardian':
        if (I.leashed(u, c)) v -= Math.max(0, c.dist(p, u.insHome) - I.leash) * 60;
        break;
      case 'mindless': v -= (hits ? 2 : 0) * ndist; break;
    }
    return v;
  };
  // the same leanings for the turn planner, in HP at level-1 scale (a plain hit is worth about 5 to 10). What a tile lets it strike is already
  // in foeBias, so this is only where it wants to stand.
  I.planBias = (ins, u, p, c) => {
    if (ins.kind === 'pack') { const q = I.quarry(u, c); return q ? -0.5 * c.dist(p, q.f) : 0; }
    if (ins.kind === 'predator') { const q = I.prey(u, c); return q ? -0.7 * c.dist(p, q.f) : 0; }
    if (ins.kind === 'guardian') return I.leashed(u, c) ? -8 * Math.max(0, c.dist(p, u.insHome) - I.leash) : 0;
    return 0;
  };
  // a Guardian stays by its post while unhurt, early on, and with no one near the post
  I.leashed = (u, c) => u.hp >= u.max && c.round <= I.leashRounds && !c.foes.some(f => c.dist(u.insHome, f) <= I.leash + 1);
})();
