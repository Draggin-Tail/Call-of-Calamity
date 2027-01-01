window.GAME_DATA = window.GAME_DATA || {};

/* Headless battle engine for sim.html.
   THIS IS A PORT OF THE BATTLE CODE IN index.html (v. "scored AI"): the same turn order, damage pipeline, casts, statuses, traps,
   summons, movement and the same enemy AI (aiStep / aiConfused), run synchronously with no board drawing, log or sound.
   Function names match index.html on purpose (hurt, resolveAct, act, startCast, resolveCast, advance, nextTurn, endTurn, reach, moveTo,
   aiStep ...), so a rule change in index.html can be copied across line by line.
   Both sides are played by the game's enemy AI (the player side has no AI of its own in the game).
   Not simulated: campaign objectives (every battle is "defeat all enemies"), party placement, enemy kits (random skill subsets) and levels
   other than the one chosen in sim.html. Check drift with tests/tparity.js (the real game against this file, fight for fight). */
(function () {
  const ENTRY_IDS = ['squire', 'scout', 'acolyte', 'apprentice'];
  const LD = () => window.GAME_LOADOUT;
  const TR = () => window.GAME_TRIGGERS;

  // ------------------------------------------------------------------ loadouts (sim-only: random builds for balance runs)
  function rollLoadout(classId, cls, tier) {
    const el = document.getElementById('buildMode');
    const mode = el ? el.value : 'base';
    if (cls.selectable === false) return { gear: {}, passives: [] };
    // Gear tier (design/gear_tiers_11.md): every unit's gear is moved to the chosen tier (1 to 10) with GAME_DATA.gearTiers.tierItem. Uniques are never in the pool.
    const tierSel = document.getElementById('gearTier'), tierN = tier || (tierSel ? (parseInt(tierSel.value, 10) || 1) : 1), GT = GAME_DATA.gearTiers;
    const tiered = g => { if (tierN > 1 && GT) for (const sl of Object.keys(g)) if (g[sl]) g[sl] = GT.tierItem(g[sl], tierN); return g; };
    if (mode !== 'equipped' && mode !== 'gear') return { gear: tiered(Object.assign({}, LD().defaultGear(classId))), passives: [] };
    const P = GAME_DATA.passives || {}, innate = LD().innateOf(classId);
    const pKeys = Object.keys(P).filter(k => !innate.includes(k) && !(P[k].innateFor));   // (another class's innate can be slotted like any other)
    const passives = [];
    while (mode === 'equipped' && passives.length < Math.min(2, pKeys.length)) { const k = pKeys[Math.floor(Math.random() * pKeys.length)]; if (!passives.includes(k)) passives.push(k); }
    const gear = {};
    const pick = arr => arr.length ? arr[Math.floor(Math.random() * arr.length)] : null;
    gear.MainHand = pick(LD().itemsFor(classId, 'MainHand', passives));
    // Each non-weapon slot is left empty some of the time so 'no off hand / no armor' shows up in the loadout data (rate in combatRules.loadout.randomEmptyChance, default 0.2).
    const emptyP = (GAME_DATA.combatRules.loadout && GAME_DATA.combatRules.loadout.randomEmptyChance !== undefined) ? GAME_DATA.combatRules.loadout.randomEmptyChance : 0.2;
    for (const sl of ['OffHand', 'Head', 'Body', 'Accessory']) { const it = pick(LD().itemsFor(classId, sl, passives, gear.MainHand)); if (it && Math.random() >= emptyP) gear[sl] = it; }
    return { gear: tiered(gear), passives };
  }

  // ------------------------------------------------------------------ battle state (module level, like index.html)
  let CR, AB, JOBS, BLD, SH, TICK, DEC, NEG;
  let W = 8, H = 8, HT = [], ROCKS = new Set(), SLOPE = new Set(), VOID = new Set(), PROPS = {}, EW = new Set();
  let units = [], traps = [], active = null, spent = 0, bonus = 0, TURN = 0, over = false, winner = null, CUR = null, FLK = false, EXO = 0;
  let TEL = null, BAT = null, FAT = null;
  let walls = [], banners = [], oils = [], totems = [], holyGround = [], wells = [], rifts = [], corpses = [], rods = [], storms = [], wilds = [], rains = [], FOLLOW = null, FORCED = false, DSEQ = 0, PT = 0, NP = 1;   // Phalanx Walls, Warlord banners, doctrine order; player turns for the round count
  const ROUND = () => Math.floor(Math.max(0, PT - 1) / Math.max(1, NP)) + 1;
  let RULES_SRC = null;
  function initRules() {
    const D = GAME_DATA;
    if (RULES_SRC === D.combatRules && AB === D.abilities) return;
    RULES_SRC = D.combatRules; CR = D.combatRules; AB = D.abilities; JOBS = D.classes; BLD = CR.build; SH = window.GAME_SHAPES;
    TICK = Object.keys(CR.statuses).filter(k => CR.statuses[k].tick === 'ownTurnStart');
    DEC = Object.keys(CR.statuses).filter(k => CR.statuses[k].decrement === 'ownTurnEnd');
    NEG = Object.keys(CR.statuses).filter(k => CR.statuses[k].negative);
    STK = Object.keys(CR.statuses); BLOCKS = new Map(); IGNV = STK.filter(k => CR.statuses[k].ignoresVanish); SKIPS = STK.filter(k => CR.statuses[k].skipsTurn);
    JUMPK = STK.filter(k => CR.statuses[k].jumpDelta); RANGEK = STK.filter(k => CR.statuses[k].rangeDelta);
  }
  let STK = [], BLOCKS = new Map(), IGNV = [], SKIPS = [], JUMPK = [], RANGEK = [];   // status lists worked out once: the checks below run millions of times

  // ------------------------------------------------------------------ hex board (same maths as index.html)
  const cube = p => ({ q: p.x - (p.y - (p.y & 1)) / 2, r: p.y });
  const dist = (a, b) => { if (!a || !b || a.x === undefined || b.x === undefined) return 99; const A = cube(a), B = cube(b), dq = A.q - B.q, dr = A.r - B.r; return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2; };
  const nbrs = (x, y) => (y & 1 ? [[1, 0], [-1, 0], [0, -1], [1, -1], [0, 1], [1, 1]] : [[1, 0], [-1, 0], [0, -1], [-1, -1], [0, 1], [-1, 1]]).map(([dx, dy]) => [x + dx, y + dy]);
  const inb = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  const ht = (x, y) => (HT[y] && HT[y][x] !== undefined) ? HT[y][x] : 0;
  const rockAt = (x, y) => ROCKS.has(x + ',' + y);
  // terrain (data/terrain.js): slopes, cliffs, leaps and pulls, read from the live map like index.html
  const gapAt = k => VOID.has(k) || PROPS[k] === 'w' || PROPS[k] === 'l';
  const TER = window.GAME_TERRAIN.make({ ht: (x, y) => ht(x, y), inb: (x, y) => inb(x, y), isSlope: k => SLOPE.has(k), noBlend: k => VOID.has(k), gapAt, edgeWall: (ax, ay, bx, by) => EW.size > 0 && EW.has(ax + ',' + ay + '>' + bx + ',' + by) });
  const free = window.GAME_TERRAIN.free;
  // The ground never changes during a battle, so each tile's neighbours, cliffs and leaps are worked out once per battle (tile index = y * W + x).
  let GEO = null;
  function geo() {
    if (GEO) return GEO;
    const steps = new Array(W * H), leapsBy = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) steps[y * W + x] = nbrs(x, y).filter(([a, b]) => inb(a, b) && !rockAt(a, b)).map(([a, b]) => ({ x: a, y: b, i: b * W + a, k: a + ',' + b, out: TER.cliff(x, y, a, b), back: TER.cliff(a, b, x, y) }));
    const leaps = L => leapsBy[L] || (leapsBy[L] = steps.map((_, i) => { const x = i % W, y = (i - x) / W; return TER.leaps(x, y, L).filter(l => !rockAt(l.x, l.y)).map(l => ({ x: l.x, y: l.y, i: l.y * W + l.x, k: l.x + ',' + l.y, n: l.n, dh: Math.abs(free(ht(l.x, l.y) - ht(x, y))), up: TER.rise(ht(x, y), ht(l.x, l.y)), upBack: TER.rise(ht(l.x, l.y), ht(x, y)) })); }));
    return (GEO = { steps, leaps });
  }
  // walking distance from every tile to the nearest of `from`, for a climb of J: -1 where no walk reaches
  function walkMap(from, J, team) {
    const G = geo(), L = G.leaps(TER.leapLen(J)), D = new Int32Array(W * H).fill(-1), done = new Uint8Array(W * H), B = [[]];
    const shut = walls.length ? (x, y) => LD().wallBlocks(walls, x, y, team) : null;
    const set = (i, v) => { if (D[i] >= 0 && D[i] <= v) return; D[i] = v; (B[v] || (B[v] = [])).push(i); };
    for (const f of from) set(f.y * W + f.x, 0);
    for (let d = 0; d < B.length; d++) {
      const b = B[d]; if (!b) continue;
      for (let n = 0; n < b.length; n++) {
        const i = b[n]; if (done[i] || D[i] !== d) continue; done[i] = 1;
        for (const s of G.steps[i]) { if (done[s.i] || Math.abs(s.back) > J || (shut && shut(s.x, s.y))) continue; set(s.i, d + (s.back > 0 ? 2 : 1)); }   // the walker goes the other way: from the neighbour to here
        for (const l of L[i]) { if (done[l.i] || l.dh > J || (shut && shut(l.x, l.y))) continue; set(l.i, d + l.n + l.upBack); }
      }
    }
    return D;
  }
  const alive = () => units.filter(u => u.hp > 0);
  const lawOn = () => { if (window.GAME_LOADOUT) window.GAME_LOADOUT.lawEnv = alive; };   // the Crier's laws look over this battle's living
  const standing = () => totems.length ? alive().concat(totems) : alive();   // everything that fills a hex and can be struck: units and totems
  const at = (x, y) => standing().find(u => u.x === x && u.y === y);
  const riftAtHex = (x, y) => rifts.length > 0 ? rifts.find(r => r.x === x && r.y === y) : undefined;
  const bodyAt = (x, y) => corpses.length > 0 && corpses.some(c => c.x === x && c.y === y);
  const noStop = (x, y) => bodyAt(x, y) || !!riftAtHex(x, y);   // bodies and rifts: walked over, never stood on

  function flank(u, t) { // an ally of the attacker stands on the opposite side of the target
    if (LD().pv.flanks(u, t)) return true;   // Pack Tactics, Afterimage
    if (dist(u, t) !== 1) return false;
    const A = cube(u), T = cube(t), q = 2 * T.q - A.q, r = 2 * T.r - A.r, o = at(q + (r - (r & 1)) / 2, r);
    if (o && o !== u && o.team === u.team) return true;
    const wide = (u.trig.onFlankCheck || []).some(x => (x.spec.effects || []).some(e => e.type === 'flankHexes' && e.value === 'rear3'));
    if (wide) return nbrs(t.x, t.y).some(([x, y]) => { const w = at(x, y); return w && w !== u && w.team === u.team && dist(u, { x, y }) === 2; });
    return false;
  }

  // ------------------------------------------------------------------ units (index.html mk)
  const newSt = () => Object.fromEntries(Object.entries(CR.statuses).filter(([, v]) => !v.storedOn).map(([k]) => [k, CR.statuses[k].tick ? null : 0]));
  const sp = u => Math.max(CR.turn.minSpeed, u.spd + LD().speedMod(u));
  const ppt = () => CR.turn.pointsPerTurn + (active ? LD().apMod(active) : 0);   // Fatigue and Orders change the turn's points
  const left = () => ppt() + bonus - spent;
  const rootOf = u => u.root || u.job;

  function createUnit(classId, team, pos, idx, secId, raceId, level, tier, build) {
    const J = JOBS[classId];
    const secCls = secId && JOBS[secId] && secId !== classId ? JOBS[secId] : null;
    const sec = secCls ? secCls.ab.filter(a => AB[a] && !J.ab.includes(a)) : [];
    const lo = build || rollLoadout(classId, J, tier);
    const dv = LD().derive(classId, lo.gear, lo.passives, raceId, level || 1);
    const trigOf = d => { const t = {}; d.sources.forEach(sr => { if (TR()) TR().normalize(sr.src).map(sp1 => LD().wornTrigger(d, sp1)).forEach((sp2, i) => { (t[sp2.on] = t[sp2.on] || []).push({ id: sr.id + '#' + i, spec: sp2 }); }); }); return t; };
    const trig = trigOf(dv), bare = LD().bareLoadout(classId, lo.gear, lo.passives, raceId, level || 1);   // bare: what is left while Disarmed
    const wild = LD().wildK(classId, dv.level, build && build.dread);   // wild creatures: stronger with level, as in the game
    if (wild) for (const d of [dv, bare]) for (const k of ['pa', 'ma', 'painPower']) if (d && d[k]) d[k] *= wild.power;
    const stat = dv.stat, hp = Math.max(1, Math.round(dv.hpMax * (wild ? wild.hp : 1)));
    return LD().disarmable({
      lvl: dv.level, factor: dv.factor, job: classId, root: classId, team, baseTeam: team, id: team + '_' + idx + '_' + classId, n: J.name + ' ' + team + idx,
      hp, max: hp, spd: J.spd + stat.spd, mv: J.mv + stat.mv, jump: (J.jump || CR.height.defaultClimb) + stat.jump,
      ab: [dv.attackId].concat(J.ab, sec), secAbs: new Set(sec), secId: secCls ? secId : null, mods: { cost: dv.cost, power: dv.power }, pa: dv.pa, ma: dv.ma, shield: dv.shield, coefs: dv.coefs, immune: dv.immune, absorb: dv.absorb,
      wpn: dv.wpn, attackId: dv.attackId, armor: dv.armor, bldArmor: dv.bloodiedArmor, bldRes: dv.bloodiedRes, rangedReduce: dv.rangedReduce, apBonus: dv.apBonus || 0, innateRage: dv.innateRage || 0, longOdds: dv.longOdds || 0, saddle: dv.saddle || 0, pas: new Set(dv.passives), slotted: lo.passives || [], witchfire: dv.witchfire || 0, wf: 0, statusImmune: dv.statusImmune || null, witness: dv.witness || 0, shorten: dv.shorten || null, law: null, collector: dv.collector || 0, goodCredit: dv.goodCredit || 0, credit: 0, due: 0, dueLater: 0, liens: [], pushImmune: dv.pushImmune, res: dv.res, elemRes: dv.elemRes,
      crit: dv.crit, canGuard: dv.guard, mana: dv.manaMax, manaMax: dv.manaMax, manaRegen: dv.manaRegen,
      gearIds: dv.gear, passiveIds: dv.passives, x: pos[0], y: pos[1], meter: CR.turn.startingMeter, guard: false, charge: 0, cd: {}, st: newSt(),
      castHaste: stat.castHaste || 0, painPower: dv.painPower || 0, painMove: dv.painMove || 0, command: dv.startCommand || 0, quarry: null, aim: 0, arrow: null, shotList: null, arrowTurn: -1, metaNow: null, cast: null, hasMovedThisTurn: false, movedAny: false, trig, tf: {}, bf: {}, armed: [], usedAb: new Set(), dead: false
    }, bare, trigOf(bare));
  }
  // Point costs after the secondary penalty, passives and gear.
  const moveCost = u => Math.max(BLD.minMoveCost, CR.turn.moveCost + (u.mods.cost.move || 0));
  const guardCost = u => (JOBS[u.job].guard === null || !u.canGuard) ? null : Math.max(BLD.minGuardCost, JOBS[u.job].guard + (u.mods.cost.guard || 0));
  const qcOn = (u, a) => !!(u.st && u.st.quickcast > 0 && AB[a] && AB[a].k !== 'self' && AB[a].k !== 'summon' && LD().isSpell(AB[a]));   // Apprentice: Quick Cast takes 1 AP off the next spell
  const cost = (u, a) => AB[a].free || LD().freeCast(u, AB[a]) || LD().stanceFree(u, AB[a]) || AB[a].emplace && LD().emplaced(u) ? 0 : Math.max(BLD.minAbilityCost, (AB[a].corpseRaise && raiseSpots(u, a).length ? AB[a].corpseRaise.c : AB[a].c) + (u.secAbs.has(a) ? BLD.secondaryCostPenalty : 0) + (u.mods.cost[a] || 0) - (qcOn(u, a) ? 1 : 0) + LD().costDelta(u, AB[a]));
  const manaCost = (u, a) => LD().manaCost(AB[a], u);
  const powerBonus = (u, A, a) => LD().powerBonus(u, A, a);
  const effP = (u, A, a) => { A = LD().resolve(u, A); if (!LD().hasPower(A)) return 0; let p = LD().base(u, A); if (A.k === 'dmg') p += powerBonus(u, A, a); return Math.round(p); };

  // ------------------------------------------------------------------ status rules (combatRules.statuses)
  const jumpDelta = u => { let d = 0; if (u && u.st) for (let i = 0; i < JUMPK.length; i++) if (u.st[JUMPK[i]] > 0) d += CR.statuses[JUMPK[i]].jumpDelta; return d; };
  const jumpOf = (u, extra = 0) => (u.jump || CR.height.defaultClimb) + jumpDelta(u) + extra;
  const zocPenalty = u => alive().some(f => f.team !== u.team && f.st.zoc > 0 && dist(f, u) === 1) ? CR.statuses.zoc.zocRangePenalty : 0;
  const moveRange = u => Math.max(1, u.mv - zocPenalty(u) + LD().moveMod(u));
  const stActive = (u, pred) => STK.find(k => u.st[k] > 0 && pred(CR.statuses[k]));
  const firstOn = (u, list) => { for (let i = 0; i < list.length; i++) if (u.st[list[i]] > 0) return list[i]; };
  const blocker = (u, what) => { if (what === 'forcedMove' && LD().pv.held(u)) return 'Anchored'; let l = BLOCKS.get(what); if (!l) BLOCKS.set(what, l = STK.filter(k => (CR.statuses[k].blocks || []).includes(what))); const k = firstOn(u, l); return k ? CR.statuses[k].label : ''; };
  const isBlocked = (u, what) => !!blocker(u, what);
  const petOf = u => units.find(s => s.owner === u && s.hp > 0 && !s.dead);
  const hidden = (t, v) => !!t.st.vanish && !(v && v.contract === t) && !firstOn(t, IGNV);   // v: who is looking
  const rangeMod = u => { let d = 0; if (u && u.st) for (let i = 0; i < RANGEK.length; i++) if (u.st[RANGEK[i]] > 0) d += CR.statuses[RANGEK[i]].rangeDelta; return d; };
  const skipsTurn = u => !!firstOn(u, SKIPS);
  const bloodiedAt = u => u.hp <= u.max * CR.resourceCosts.bloodiedThreshold;
  const blockReason = (u, a) => {
    const A = AB[a];
    if (A.needsPet && !petOf(u)) return 'no summon';
    if (A.order && u.orderTurn === TURN) return 'order given';   // one order a turn
    if (A.swapPet && petOf(u) && !LD().fearOk(LD().fearOf(u), u, petOf(u).x, petOf(u).y, dist)) return 'fear';
    if (A.needsBloodied && !bloodiedAt(u)) return 'not bloodied';
    if (A.needsDebt && !u.debt) return 'no debt';
    { const rb = LD().rw.block(u, A); if (rb) return rb; }
    { const rb = LD().rune.block(u, A); if (rb) return rb; }
    if ((A.dashLine || LD().nw.dashes(A, a)) && isBlocked(u, 'dash')) return blocker(u, 'dash');
    if (A.corpse && !corpseAims(u, LD().resolve(u, A)).length) return 'no corpse';
    if (A.corpseRaise && A.corpseRaise.only && !raiseSpots(u, a).length) return 'no corpses';
    if (A.revive && !reviveSpots(u, a).length) return 'no body';
    if (isBlocked(u, 'ability')) return blocker(u, 'ability');
    if (A.k === 'move' && isBlocked(u, 'dash')) return blocker(u, 'dash');
    if (manaCost(u, a) > u.mana && !LD().pv.bloodPays(u, manaCost(u, a) - u.mana)) return 'mana';
    { const wb = LD().weaponBlocked(u, A); if (wb) return wb; }
    const k = stActive(u, D => (D.blocks || []).some(b => b.startsWith('tag:') && (A.tags || []).includes(b.slice(4)) && !(b === 'tag:spell' && (A.tags || []).includes('weapon'))));
    return k ? CR.statuses[k].label : '';
  };

  // ------------------------------------------------------------------ reach, range, targets
  function reach(u, mv = moveRange(u), jb = 0) {
    const scent = LD().pv.scent(u, mv, moveRange(u)), mv0 = mv, trail = LD().pv.trails(u), sure = LD().nw.sure(u); if (scent) mv += scent.mv;   // Blood Scent, Pathfinder
    // cheapest-path search, as in index.html: a step costs 1, plus 1 for climbing up any ledge; slopes and drops cost 1. The order tiles come out in matters to the AI.
    const FF = u.st && u.st.featherfall > 0, J = jumpOf(u, jb), G = geo(), L = G.leaps(TER.leapLen(J)), i0 = u.y * W + u.x;
    const prev = new Int32Array(W * H).fill(-1), dd = new Int32Array(W * H).fill(-1), q = [i0], done = new Uint8Array(W * H), occ = new Uint8Array(W * H), order = [], out = new Map(), h0 = (x, y) => ht(x, y), scare = LD().fearOf(u);
    const key = new Array(W * H); key[i0] = u.x + ',' + u.y; dd[i0] = 0;
    const stand = standing(), who = new Array(W * H); for (let n = stand.length - 1; n >= 0; n--) who[stand[n].y * W + stand[n].x] = stand[n];
    const relax = (from, t, nd) => { if (nd > mv || (dd[t.i] >= 0 && dd[t.i] <= nd)) return; dd[t.i] = nd; prev[t.i] = from; key[t.i] = t.k; q.push(t.i); };
    while (q.length) {
      let bi = 0; for (let n = 1; n < q.length; n++) if (dd[q[n]] < dd[q[bi]]) bi = n;
      const i = q[bi]; q.splice(bi, 1); if (done[i]) continue; done[i] = 1; order.push(i); const d = dd[i];
      if (d >= mv) continue;
      const x = i % W, y = (i - x) / W;
      for (const s of G.steps[i]) {
        if (done[s.i] || !LD().fearOk(scare, u, s.x, s.y, dist) || (walls.length && LD().wallBlocks(walls, s.x, s.y, u.team)) || !(Math.abs(s.out) <= J || (FF && h0(s.x, s.y) < h0(x, y)))) continue;
        const o = who[s.i];
        if (o && (o.team !== u.team || o.totem)) continue; // enemies and totems block, allies can be passed through
        if (o || bodyAt(s.x, s.y)) occ[s.i] = 1; relax(i, s, sure || trail && trail.has(s.k) ? d + 1 : d + (s.out > 0 && !u.saddle ? 2 : 1) + (wilds.length ? LD().wildCost(wilds, s.x, s.y, u) : 0));
      }
      for (const l of L[i]) { // leaping a gap: every hex crossed counts; climbing up to the landing costs as a ledge does
        if (done[l.i] || !LD().fearOk(scare, u, l.x, l.y, dist) || (walls.length && LD().wallBlocks(walls, l.x, l.y, u.team)) || (l.dh > J && !(FF && h0(l.x, l.y) < h0(x, y)))) continue;
        const o = who[l.i]; if (o && (o.team !== u.team || o.totem)) continue;
        if (o || bodyAt(l.x, l.y)) occ[l.i] = 1; relax(i, l, d + l.n + l.up + (wilds.length ? LD().wildCost(wilds, l.x, l.y, u) : 0));
      }
    }
    for (const i of order) { if (i === i0 || occ[i]) continue; if (scent && dd[i] > mv0 && !scent.ok(i % W, (i - i % W) / W)) continue; const path = []; for (let c = i; c >= 0; c = prev[c]) path.unshift([c % W, (c - c % W) / W]); const [kx, ky] = path[path.length - 1]; if (riftAtHex(kx, ky)) { const l = riftLand(u, kx, ky, path[path.length - 2]); if (!l || !LD().fearOk(scare, u, l[0], l[1], dist)) continue; } out.set(key[i], path.slice(1)); }
    return out;
  }
  // where a Move can take it: on foot, or straight there with Teleport (only the sure hexes: nobody gambles here)
  const moveMap = u => LD().pv.warps(u) ? LD().pv.warpMap(u, W, H, moveRange(u), (x, y) => !rockAt(x, y) && !at(x, y) && !noStop(x, y) && !LD().wallBlocks(walls, x, y, u.team)) : reach(u);
  const stepMap = u => { if (u.freeStep && u.freeStep.leap) return leapMap(u); const o = new Map(); if (u.freeStep && !isBlocked(u, 'move')) for (const [k, v] of reach(u, 2)) { const [x, y] = k.split(',').map(Number); if (v.length === 1 && dist(u, { x, y }) === 1) o.set(k, v); } return o; };   // Skirmish: the free 1-hex step
  const leapMap = u => { const o = new Map(); if (isBlocked(u, u.freeStep.blink ? 'blink' : 'dash')) return o; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!rockAt(x, y) && !at(x, y) && !noStop(x, y) && !LD().wallBlocks(walls, x, y, u.team) && dist(u, { x, y }) <= u.freeStep.leap && LD().fearOk(LD().fearOf(u), u, x, y, dist)) o.set(x + ',' + y, [[x, y]]); return o; };
  const slipMap = (u, a) => { const o = new Map(), A = LD().resolve(u, AB[a]); if (A.cartDrive) return o;   // the Carter's cart is in the game engine only

    if (A.freeLeap) { if (!isBlocked(u, 'dash')) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const d = dist(u, { x, y }); if (d < 1 || d > A.mv || !LD().fearOk(LD().fearOf(u), u, x, y, dist) || rockAt(x, y) || at(x, y) || noStop(x, y) || LD().wallBlocks(walls, x, y, u.team)) continue; if (Math.abs(free(ht(x, y) - ht(u.x, u.y))) <= jumpOf(u, A.climbBonus || 0) || (u.st.featherfall > 0 && ht(x, y) < ht(u.x, u.y))) o.set(x + ',' + y, [[x, y]]); } return o; }   // Skyward Leap
    if (A.beside === 'none') return reach(u, A.mv);
    for (const [k, v] of reach(u, A.mv, A.climbBonus || 0)) { const [x, y] = k.split(',').map(Number); if (alive().some(f => f !== u && (A.beside === 'hurt' ? f.team === u.team && !f.totem && !f.obj && f.hp <= f.max / 2 : (A.beside || f.team !== u.team)) && dist(f, { x, y }) === 1)) o.set(k, v); } return o; };
  function inRange(from, A, x, y) {
    const d = dist(from, { x, y }); if (d === 0) return true;
    const dh = Math.trunc(ht(from.x, from.y) + LD().nw.loft(from) - ht(x, y)); // whole levels only: halves round down
    if (A.r <= CR.targeting.meleeRange && !LD().empRange(from, A)) return d === 1 && Math.abs(dh) <= CR.targeting.meleeMaxHeightGap;
    return d <= Math.max(CR.height.minRange, A.r + Math.trunc(dh / CR.height.rangedReach.levelsPerRange) + rangeMod(from) + LD().empRange(from, A));
  }
  // line of fire (design/line_of_fire.md), as in the game
  let LOFM = null;
  const LOF = window.GAME_LOF.make({ ht: (x, y) => ht(x, y), map: () => LOFM, extra: (x, y) => walls.length ? LD().nw.hedge(walls, x, y) : 0 });
  const lofBody = u => (x, y) => standing().find(v => v.x === x && v.y === y && v !== u && !v.gate && !(v.team !== u.team && hidden(v, u))) || null;
  function lofBlock(u, A, from, x, y) { const max = LD().shot(u, A); return max === null ? null : LOF.need(from.x, from.y, x, y, { max, body: A.area === 'line' || (u.st && u.st.running_fire > 0) ? null : lofBody(u) }).stop; }
  const canHit = (u, A, from, t) => inRange(from, A, t.x, t.y) && !LD().pv.covered(from, t, A, u.team) && !lofBlock(u, A, from, t.x, t.y);
  function targets(u, a) {
    const A = LD().resolve(u, AB[a]);
    return (A.k === 'dmg' ? standing() : alive()).filter(t => {
      if (A.recall && t === u || LD().fears(u, t) || A.swap && t !== u && !LD().fearOk(LD().fearOf(u), u, t.x, t.y, dist)) return false;   // Fear
      if ((A.nearCart && !LD().cartNear(u, t)) || (A.onlyCart && t !== LD().cartOf(u))) return false;   // the Carter's cart is in the game engine only
      if (!LD().rw.targetOk(u, A, t) || !LD().nw.canLand(u, a, t)) return false;
      if (!(A.linkReach && t === LD().linkOf(u)) && !LD().rw.farOk(u, A, t) && !inRange(u, A, t.x, t.y) && !(A.riftReach && LD().nearRift(rifts, u, t, A.r, dist))) return false;
      if (A.linkAlly && (t === u || t === u.link) || A.drawOut && (t === u || !LD().rune.drawable(t))) return false;
      if (A.k === 'heal' && A.linkToo && t === u) { const l = LD().linkOf(u); if (l && (l.hp < l.max || NEG.some(k => l.st[k]))) return true; }
      if (A.minR && dist(u, t) < A.minR) return false;
      if (LD().pv.covered(u, t, A, u.team) || A.k === 'heal' && LD().pv.noHeal(u, t)) return false;   // Living Cover, Lone Wolf
      if (A.k === 'dmg' || A.k === 'debuff') return t.team !== u.team && (A.revealsHidden || !hidden(t, u));
      if (A.k === 'heal') return t.team === u.team && (t.hp < t.max || !!A.mix && !!A.cleanse && NEG.some(k => t.st[k]));
      if (A.k === 'buff') return t.team === u.team;
      return false;
    });
  }
  const freeHex = (u, x, y) => inb(x, y) && !rockAt(x, y) && !LD().wallBlocks(walls, x, y, u.team) && !at(x, y);
  const raiseSpots = (u, a) => corpses.length && AB[a] && AB[a].corpseRaise ? LD().raiseSpots(corpses, u, AB[a], dist, (x, y) => freeHex(u, x, y)) : [];   // Necromancer: corpse hexes a raise can use now
  const summonTiles = (u, a) => { if (a && AB[a] && AB[a].place) return LD().rw.tiles(u, LD().resolve(u, AB[a])).map(p => p.join()); if (a && AB[a] && AB[a].cart) return [];   // the Carter's cart is in the game engine only
 if (a && AB[a] && AB[a].revive) return reviveSpots(u, a).map(q => q.x + ',' + q.y); const c = a ? raiseSpots(u, a) : []; if (c.length) return c.map(q => q.x + ',' + q.y); if (a && AB[a].corpseRaise && AB[a].corpseRaise.only) return [];
    return nbrs(u.x, u.y).filter(([x, y]) => freeHex(u, x, y) && !noStop(x, y) && TER.canStep(u.x, u.y, x, y, CR.summons.maxHeightStep)).map(([x, y]) => x + ',' + y); };
  const corpseAims = (u, A) => corpses.filter(c => inRange(u, A, c.x, c.y));   // Corpse Burst
  const reviveSpots = (u, a) => { const A = AB[a]; if (!A || !A.revive || !corpses.length) return []; const R = LD().resolve(u, A); return corpses.filter(c => c.who && c.who.team === u.team && !c.who.owner && inRange(u, R, c.x, c.y) && freeHex(u, c.x, c.y)); };   // healers' revives

  const isAreaSkill = A => !!A.area || A.k === 'summon';
  const groundTargeted = A => SH.isGround(A);
  const aimOf = (u, A, aim) => A.self ? { x: u.x, y: u.y } : aim;
  const aimSpec = A => (A.area === 'line' || A.area === 'cone') && (A.len || 0) > (A.r || 1) ? Object.assign({}, A, { r: A.len }) : A;
  // Metamagic (Wizard): Widen/Reach reshape the next spell. Active while the status is up, and while that spell resolves (u.metaNow).
  const metaOn = (u, k) => u.st[k] > 0 || !!(u.metaNow && u.metaNow[k]);
  const metaA = (u, A) => {
    if (!u || !A || !LD().isSpell(A) || !(u.st.widen > 0 || u.st.reach > 0 || u.metaNow)) return A;
    let o = A; if (metaOn(u, 'widen') && A.widen) o = Object.assign({}, o, A.widen);
    if (metaOn(u, 'reach') && (o.area === 'line' || o.area === 'cone')) o = Object.assign({}, o, { len: (o.len || o.r || 1) + 2 });
    return o;
  };
  function aoeFootprint(u, A, ctr) {
    const fp = rawFootprint(u, A, ctr), R = LD().siegeA(u, metaA(u, A)); if (LD().shot(u, R) === null || !R.area || R.area === 'chain') return fp;
    if (R.area === 'line') { for (const k of [...fp.tiles]) { const [x, y] = k.split(',').map(Number); if (inb(x, y) && lofBlock(u, R, u, x, y)) { fp.tiles.delete(k); fp.hit.delete(k); } } }
    else { const w = lofBlock(u, R, u, ctr.x, ctr.y); if (w) {
      if (!w.unit) return { tiles: new Set(), hit: new Set(), ally: fp.ally, blocked: w };
      const at2 = rawFootprint(u, A, { x: w.x, y: w.y }); at2.hit.add(w.x + ',' + w.y); at2.blocked = w; return at2; } }
    return fp;
  }
  function rawFootprint(u, A, ctr) {
    A = LD().siegeA(u, metaA(u, A));
    const ally = A.k === 'heal' || A.k === 'buff' || A.k === 'totem', pool = A.k === 'trap' || A.k === 'rift' ? [] : (ally ? alive() : standing()).filter(f => (ally ? f.team === u.team || A.k === 'heal' && !A.oneSide && !f.gate && !hidden(f, u) : LD().friendly(A) && f.team === u.team ? !f.gate && (f !== u || !A.self) : f.team !== u.team && !hidden(f, u)) && (!A.onlyStatus || f.st[A.onlyStatus] > 0) && (!A.besideAlly || alive().some(m => m.team === u.team && m !== u && !m.totem && !m.obj && dist(m, f) === 1)) && (!A.myLien || LD().hasLien(f, u))), hit = new Set(), tiles = new Set();
    if (A.dashLine) { dashCells(u, A, ctr).forEach(p => tiles.add(p.x + ',' + p.y)); pool.filter(f => tiles.has(f.x + ',' + f.y)).forEach(f => hit.add(f.x + ',' + f.y)); return { tiles, hit, ally }; }   // Bolt Rush stops where the way does
    const RS = LD().riftShape(rifts, u, A, ctr, inb);   // Rift Pulse and Void Lance work through the rifts
    if (RS) { RS.forEach((sh, k) => tiles.add(k)); pool.filter(f => tiles.has(f.x + ',' + f.y)).forEach(f => hit.add(f.x + ',' + f.y)); return { tiles, hit, ally, shares: RS }; }
    if (A.k === 'rift') tiles.add(ctr.x + ',' + ctr.y);
    else if (A.k === 'totem') { // the aura it would cover
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (dist({ x, y }, ctr) <= CR.totems.radius) tiles.add(x + ',' + y);
      pool.filter(f => tiles.has(f.x + ',' + f.y)).forEach(f => hit.add(f.x + ',' + f.y));
    } else if (A.area === 'chain') {
      const C = CR.areaShapes.chain, tgt = pool.find(f => f.x === ctr.x && f.y === ctr.y); tiles.add(ctr.x + ',' + ctr.y); if (tgt) hit.add(tgt.x + ',' + tgt.y);
      pool.filter(f => f !== tgt && dist(f, ctr) <= C.radius).sort((a, b) => dist(a, ctr) - dist(b, ctr)).slice(0, C.extraTargets).forEach(f => hit.add(f.x + ',' + f.y));
    } else {
      SH.footprint(A, u, aimOf(u, A, ctr), inb).forEach(([x, y]) => tiles.add(x + ',' + y));
      pool.filter(f => tiles.has(f.x + ',' + f.y)).forEach(f => hit.add(f.x + ',' + f.y));
    }
    if (A.centerOnly) for (const key of [...hit]) if (key !== ctr.x + ',' + ctr.y) hit.delete(key);
    return { tiles, hit, ally };
  }
  const shareAt = (fp, A, f, ctr) => fp && fp.shares ? fp.shares.get(f.x + ',' + f.y) || 0 : LD().areaShare(A, f, ctr);
  const riftTileOk = (u, A, x, y) => inb(x, y) && !rockAt(x, y) && !LD().wallBlocks(walls, x, y, u.team) && !at(x, y) && !bodyAt(x, y) && LD().riftFree(rifts, x, y) && inRange(u, A, x, y);
  const areaUnits = (u, A, aim) => { const fp = aoeFootprint(u, A, aim); return (fp.ally ? alive() : standing()).filter(f => fp.hit.has(f.x + ',' + f.y)); };

  // ------------------------------------------------------------------ telemetry helpers
  const cls = u => (TEL && TEL.classStats[rootOf(u)]) || null;
  // The balance reference for the effect values (design/effect_values.md, step 2): what kinds of damage land, and on whom.
  const REF_EL = ['fire', 'cold', 'electric', 'holy', 'dark', 'poison', 'nature', 'arcane'];
  const refAdd = (k, n) => { TEL.ref[k] = (TEL.ref[k] || 0) + n; };
  function refHit(t, A, actual, crit) {
    const T = (A && A.tags) || []; refAdd('hits', 1); refAdd('hitDmg', actual); if (crit) refAdd('crits', 1);
    if (T.includes('physical')) refAdd('phys', actual); for (const e of REF_EL) if (T.includes(e)) refAdd('el_' + e, actual);
    if (T.includes('ranged')) refAdd('ranged', actual); if (T.includes('spell')) refAdd('spell', actual); if (T.includes('weapon')) { refAdd('weapon', actual); refAdd('weaponHits', 1); }
    if (T.includes('melee')) refAdd('meleeHits', 1); if (t.cast) refAdd('castHits', 1);
  }
  const abst = id => (TEL && id && TEL.abStats[id]) || null;

  // ------------------------------------------------------------------ triggers adapter (data/triggers.js)
  const cleanse = (u, n, list) => { let c = 0; for (const k of (list || NEG)) { if (c >= n) break; if (CR.statuses[k] && u.st[k]) { if (CR.statuses[k].tick) { if (n >= 99 || LD().dotPopNewest(u.st[k])) u.st[k] = null; } else u.st[k] = 0; c++; } } LD().pv.cleansed(c); };   // a one-status cleanse peels the newest stack of a DoT
  function checkBloodied(u, prev) { LD().nw.low(u); if (prev > u.max * CR.resourceCosts.bloodiedThreshold && u.hp > 0 && bloodiedAt(u)) fire('onBloodied', u, {}); }
  function payHp(u, A) { if (!A.hpCostPct && !A.hpCostMax) return; const c = Math.min(A.hpCostMax ? Math.round(u.max * A.hpCostMax) : Math.floor(u.hp * A.hpCostPct), u.hp - 1); if (c > 0) { const prev = u.hp; u.hp -= c; if (A.debt) LD().debtAdd(u, c); checkBloodied(u, prev); } }
  function directLoss(t, n, src) { n = LD().nw.cap(t, n); const prev = t.hp; t.hp = Math.max(0, t.hp - n); if (TEL && n > 0) { const vc = cls(t); if (vc && !t.owner) vc.taken += Math.min(prev, n); } if (t.hp <= 0 || LD().nw.cracked(t)) onDeath(t, src); else checkBloodied(t, prev); }
  // Forced movement (push / pull): any drop down, climb only up; falls cost more per level; a push stopped by a unit or rock hurts too (mirrors index.html)
  const trimBody = st => { while (st.length && noStop(st[st.length - 1][0], st[st.length - 1][1])) st.pop(); return st; };
  function pushPath(t, from, hexes, dir) {   // a push: straight line away from the source, never around an obstacle or across a gap; a pull finds its way (TER.pullSteps)
    const px = (x, y) => [x + (y & 1 ? 0.5 : 0), y * 0.8660254];
    let x = t.x, y = t.y; const steps = []; let hit = false;
    if (dir === 'pull') { const st = trimBody(TER.pullSteps(t, from, hexes, jumpOf(t), (a, b) => (rockAt(a, b) && !gapAt(a + ',' + b)) || LD().wallBlocks(walls, a, b, t.team) || !!at(a, b), dist)); return { steps: st, hit, fall: st.reduce((n, s) => n + (s[2] > jumpOf(t) ? LD().fallDmg(t, Math.floor(s[2])) : 0), 0) }; }
    for (let i = 0; i < hexes; i++) {
      const a0 = px(x, y), f0 = px(from.x, from.y); let vx = a0[0] - f0[0], vy = a0[1] - f0[1]; if (dir === 'pull') { vx = -vx; vy = -vy; }
      const vl = Math.hypot(vx, vy); if (vl < 1e-9) break;
      let best = null, bs = 0.5;
      for (const [a, b] of nbrs(x, y)) { const c = px(a, b), dx = c[0] - a0[0], dy = c[1] - a0[1], sc = (dx * vx + dy * vy) / (Math.hypot(dx, dy) * vl); if (sc > bs) { bs = sc; best = [a, b]; } }
      if (!best) break; const [a, b] = best;
      if (!inb(a, b)) break;
      if (dir === 'pull' && dist({ x: a, y: b }, from) < 1) break;
      if (TER.cliff(x, y, a, b) > jumpOf(t)) break;
      if (gapAt(a + ',' + b)) break; // a push stops at a gap
      if (rockAt(a, b) || LD().wallBlocks(walls, a, b, t.team) || at(a, b)) { if (dir === 'push') hit = [a, b]; break; }
      steps.push([a, b, Math.max(0, -TER.cliff(x, y, a, b))]); x = a; y = b;
    }
    trimBody(steps);
    return { steps, hit, fall: steps.reduce((n, s) => n + (s[2] > jumpOf(t) ? LD().fallDmg(t, Math.floor(s[2])) : 0), 0) };
  }
  function forcedMove(t, from, hexes, dir, opts) {
    if (!from || t.totem || isBlocked(t, 'forcedMove')) return;
    if (dir === 'push' && t.pushImmune) return;
    const fx0 = t.x, fy0 = t.y, P = pushPath(t, from, hexes, dir);
    for (const [a, b] of P.steps) { t.x = a; t.y = b; }
    if (t.x !== fx0 || t.y !== fy0) { FORCED = true; try { trapCheck(t); } finally { FORCED = false; } }   // a blocked push springs nothing underfoot
    const src = opts && opts.src;
    if (P.fall > 0 && t.hp > 0) directLoss(t, P.fall, src);
    if (P.hit && t.hp > 0) directLoss(t, LD().collisionDmg(t), src);
    LD().pv.shoved(t, src, { moved: t.x !== fx0 || t.y !== fy0, hit: P.hit || null });
  }
  const TA = {
    specsFor(o, trgName, ctx) {
      const out = (o.trig[trgName] || []).map(x => ({ id: x.id, spec: x.spec }));
      if (ctx.byOwner && ctx.ability && AB[ctx.ability] && AB[ctx.ability].triggers)
        LD().resolve(o, AB[ctx.ability]).triggers.forEach((sp2, i) => { if (sp2.on === trgName) out.push({ id: 'ab:' + ctx.ability + '#' + i, spec: sp2 }); });
      for (const ar of o.armed) if (ar.spec.on === trgName) out.push({ id: 'armed:' + ar.spec.label, spec: ar.spec, armed: ar });
      return out;
    },
    hpPct: u => u.hp / u.max * 100, has: (u, s) => !!u.st[s], bloodied: bloodiedAt, dist, height: u => ht(u.x, u.y), team: u => u.team, alive: u => u.hp > 0,
    unitsWithin: (o, r, w) => alive().filter(f => f !== o && dist(f, o) <= r && (w === 'ally' ? f.team === o.team : f.team !== o.team)),
    unspentAP: u => u === active ? Math.max(0, left()) : 0, usedCount: u => u.usedAb.size, isOwnTurn: u => u === active,
    tags: a => (AB[a] && AB[a].tags) || [], kind: a => AB[a] && AB[a].k,
    limit(o, id, kind) { const bag = kind === 'oncePerBattle' ? o.bf : o.tf; if (bag[id]) return false; bag[id] = true; return true; },
    damage(src, t, n, opt) {
      if (opt.direct) { directLoss(t, n, src); return; }
      hurt(src, t, n, opt.ignoreShield ? { ignore: 1 } : {}, null); checkEnd();
    },
    heal(src, t, n) { if (src && LD().pv.noHeal(src, t)) return; n = Math.round(n * LD().pv.give(src)); const m = LD().healMult(t); if (m !== 1) n = Math.round(n * m); const h = Math.min(n, t.max - t.hp); t.hp += h; },
    shield(src, t, n) { t.st.shield += Math.round(n * LD().pv.give(src)); },
    status(src, t, name, v) { const D = CR.statuses[name]; if (D && D.tick && !Array.isArray(v)) return; applyFx(t, { [name]: v }); },
    cleanse: (t, n, list) => cleanse(t, n, list),
    refundAP(u, n) { if (u === active) spent = Math.max(0, spent - n); },
    gainCharge(t, n) { t.charge = Math.min(CR.charge.max, t.charge + n); },
    gainMana(t, n) { if (t.manaMax) t.mana = Math.min(t.manaMax, t.mana + n); },
    reduceCooldown(t, ab, n) { for (const k in t.cd) if (!ab || k === ab) t.cd[k] = Math.max(0, t.cd[k] - n); },
    stagger(t, n) { t.meter -= n; t.charge = 0; cancelCast(t); },
    cancelCast: t => cancelCast(t),
    forcedMove,
    arm(o, spec) { o.armed.push({ spec }); },
    disarm(o, e) { o.armed = o.armed.filter(x => x !== e); },
    hasMoved: u => !!u.movedAny,
    pet: u => petOf(u) || null, aim: () => CUR && CUR.tile || null,
    flanking: (o, s) => flank(o, s) || (!!FLK && !!CUR && CUR.u === o),
    stripBuffs(t, n, list) {
      const L = list || Object.keys(CR.statuses).filter(k => !CR.statuses[k].negative && !CR.statuses[k].skipsTurn && !CR.statuses[k].stance); let c = 0;
      for (const k of L) { if (c >= n) break; if (CR.statuses[k] && t.st[k]) { t.st[k] = CR.statuses[k].tick ? null : 0; c++; } }
    },
    detonateDots(o, t, mult, list) {
      let tot = 0; for (const k of (list || ['poison', 'bleed', 'burn'])) if (t.st[k]) { tot += Math.max(0, LD().dotDefence(t, k, LD().dotTotal(t.st[k]))); t.st[k] = null; }
      tot = Math.floor(tot * mult); if (tot > 0) { directLoss(t, tot, o); checkEnd(); }
      return tot;
    },
    gainMeter(t, n) { if (t === active) t.meterBank = (t.meterBank || 0) + n; else t.meter += n; },
    hexFor(t, mode, anchor, hexes) {
      const all = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) all.push({ x, y });
      return TR().pickTeleportHex(mode, t, anchor, hexes === undefined ? undefined : hexes + (mode === 'towardTarget' && LD().vanguardOn(t) ? CR.statuses.stance_vanguard.gapReach : 0), { dist, all: () => all, free: (x, y) => !rockAt(x, y) && !at(x, y) && !noStop(x, y) && LD().fearOk(LD().fearOf(t), t, x, y, dist) });
    },
    teleport(t, mode, anchor, hexes) {
      if (!anchor || isBlocked(t, CUR && CUR.u === t && LD().nw.blinkKind(CUR.a) ? 'blink' : 'dash')) return;
      let h = TA.hexFor(t, mode, anchor, hexes); const cut = CUR && CUR.u === t ? LD().nw.rushEnd(t, CUR.a, h) : null;
      if (cut) { t.rushCut = true; h = cut.x === t.x && cut.y === t.y ? null : cut; }   // None Shall Pass
      if (h) { if (CUR && CUR.u === t && LD().nw.blinkKind(CUR.a) && CUR.a !== 'blink_strike' && CUR.a !== 'double_blink') LD().shadeBlink(t); if (t === active) t.hexMoved = (t.hexMoved || 0) + dist(t, h); t.x = h.x; t.y = h.y; if (CUR && CUR.u === t) t.aim = 0; trapCheck(t); }
    },
    summon(o, id, opt) {
      const tiles = summonTiles(o); if (!tiles.length) return;
      const mine = units.filter(s => s.owner === o && s.job === id && s.hp > 0), max = (opt && opt.max) || 1;
      while (mine.length >= max) { const s = mine.shift(); s.hp = 0; s.dead = true; }
      const [x, y] = tiles[0].split(',').map(Number), s = createUnit(id, o.team, [x, y], 500 + units.length, null, null, o.lvl, undefined, soulBuild(id, o)); s.owner = o; s.root = rootOf(o); s.meter = CR.summons.initialMeter; units.push(s);
    },
    say() {}, warn() {}
  };
  const fire = (name, o, ctx) => { if (TR()) TR().run(TA, name, o, ctx || {}); };

  function noteAbility(u, a, t) { // onAbilityUsed + cooldown + mana
    CUR = { u, a };
    if (TEL) { const c = cls(u), s = abst(a); if (c && !u.owner) c.ap += cost(u, a); if (s) s.casts++; }
    u.usedSkill = true;
    const mc = manaCost(u, a); u.mana -= LD().pv.payMana(u, mc); LD().pv.used(u, AB[a]); if (TEL && !u.owner && mc > 0) refAdd('mana', mc); LD().blessingStep(u, AB[a]); u.usedAb.add(a); if (AB[a].cd) u.cd[a] = AB[a].cd;
    if ((AB[a].tags && AB[a].tags.includes('song') && !AB[a].spendVerse) || (a === u.attackId && u.wpn && u.wpn.family === 'instrument')) u.verse = Math.min((CR.verse && CR.verse.max) || 6, (u.verse || 0) + 1);
    if (AB[a].burstMa) u.leftHex = { x: u.x, y: u.y };
    fire('onAbilityUsed', u, { ability: a, target: t || null, subject: t || null, byOwner: true });
    if (AB[a].k === 'move' && u === active) LD().flowStep(u, LD().resolve(u, AB[a]));
    const md = LD().madness(u, AB[a], mc); if (md > 0 && u.hp > 0) { if (TEL) { const sc = u.madBy && cls(u.madBy), as = abst('mind_fog'); if (sc) sc.dmg += Math.min(md, u.hp); if (as) as.dmg += Math.min(md, u.hp); } directLoss(u, md, u.madBy || null); checkEnd(); }
  }
  function onDeath(v, killer, aid, srcCls) { // onKill + onAnyDeath
    if (v.dead) return; v.dead = true; LD().castLeave(alive(), v);
    if (v.totem) { const i = totems.indexOf(v); if (i >= 0) totems.splice(i, 1); LD().nw.broke(v); return; }   // a totem is not a kill
    LD().ledgerDeath(v, killer); if (killer) LD().creditKill(killer, alive());   // Collector, Good Credit
    if (TEL) {
      const vc = cls(v); if (vc && !v.owner) { vc.deaths++; vc.deathTurn += TURN; }
      const kc = killer ? cls(killer) : (srcCls && TEL.classStats[srcCls]);
      if (kc && !v.owner) kc.kills++;
      if (aid && abst(aid) && !v.owner) abst(aid).kills++;
      if (BAT && BAT.firstKill == null && !v.owner) { BAT.firstKill = TURN; if (kc) kc.firstBlood++; }
    }
    for (const w of alive()) if (w.contract === v) { w.contract = null; w.st.vanish = 1;   // Assassin: the contract is over
      if (killer === w) { if (w === active) spent = Math.max(0, spent - 1); const k = Object.keys(w.cd).filter(k => w.cd[k] > 0).sort((a, b) => w.cd[b] - w.cd[a])[0]; if (k) w.cd[k] = 0; } }
    LD().corpseAdd(corpses, v, ROUND());
    LD().fieldDrop(wells, v); LD().fieldDrop(rifts, v); LD().fieldDrop(walls, v); LD().fieldDrop(banners, v); LD().fieldDrop(oils, v); LD().fieldDrop(totems, v); LD().fieldDrop(holyGround, v); LD().fieldDrop(rods, v); LD().fieldDrop(storms, v); LD().fieldDrop(wilds, v); LD().fieldDrop(rains, v); syncField();
    for (const s of units.filter(s => s.owner === v && s.follows && s.hp > 0)) { s.hp = 0; s.dead = true; }
    if (killer && killer.team === v.team) killer = null;   // felling your own earns nothing
    if (killer && killer === active && !killer.killRefunded && stActive(killer, D => D.killRefund)) { killer.killRefunded = true; spent = Math.max(0, spent - 1); }   // Blitz
    if (killer && killer.quarry === v && killer === active) spent = Math.max(0, spent - 1);   // Quarry: a kill refunds 1 AP
    LD().pv.fell(v, killer);   // Blood in the Water, Avenger, Death Rattle
    if (killer && killer.hp > 0) fire('onKill', killer, { victim: v, subject: v, ability: aid || null, byOwner: true });
    for (const w of alive()) fire('onAnyDeath', w, { victim: v, subject: v, killer: killer || null });
  }
  // Static's discharge and an enchantment's bonus: a strike of one element, met by Resist, soaked by Shield.
  function elemStrike(src, t, power, el, label) {
    t = LD().rw.vessel(t, src) || t; if (t.hp <= 0) return; let d = LD().elemHit(power, t, el);
    if (d < 0) { t.hp = Math.min(t.max, t.hp - d); return; }
    const sh = Math.min(t.st.shield || 0, d); t.st.shield -= sh; d -= sh; if (d <= 0) return;
    if (TEL) { const dealt = Math.min(d, t.hp), c = src && cls(src), as = abst(label); if (c) c.dmg += dealt; if (as) as.dmg += dealt; }
    for (const k in CR.statuses) if (CR.statuses[k].breaksOnDamage && t.st[k] > 0) t.st[k] = 0;
    directLoss(t, d, src || null);
  }
  function applyFx(t, fx, opt) {
    if (t.totem) return; { const v = CUR && LD().rw.vessel(t, CUR.u), bad = v && Object.keys(fx).filter(k => NEG.includes(k)); if (bad && bad.length) { const f0 = {}, f1 = {}; for (const k in fx) (bad.includes(k) ? f1 : f0)[k] = fx[k]; LD().rw.hop = true; try { applyFx(v, f1, opt); } finally { LD().rw.hop = false; } fx = f0; if (!Object.keys(fx).length) return; } }   // Empty Vessel
    LD().castTrack(alive(), hidden); const was = LD().pv.fxStart(t); fx = LD().fxShorten(t, LD().fxImmune(t, fx));   // Steel Mind, Steady Voice
    fx = LD().judgeFx(t, fx, CUR && CUR.u);   // Judged: remembers the judge's Magic; no vanishing
    if (t.st.tranquil > 0) { const no = CR.statuses.tranquil.immune; if (Object.keys(fx).some(k => no.includes(k))) fx = Object.fromEntries(Object.keys(fx).filter(k => !no.includes(k)).map(k => [k, fx[k]])); }   // Tranquility
    for (const k in fx) {
      const v = LD().quarryStretch(CUR && CUR.u, t, k, fx[k]), D = CR.statuses[k];
      if (k === 'fear') LD().fearAdd(t, CUR && CUR.u);
      if (Array.isArray(v)) LD().addDot(t, k, v, CUR && CUR.u ? rootOf(CUR.u) : null, CUR ? CUR.a : null);
      else if (D && D.stackable) { const had = D.atStacks ? Object.keys(CR.statuses).filter(n => t.st[n] > 0) : null; LD().stackApply(t, k, v);   // Exposed, Chill, Static: stacked
        if (had) for (const n in D.atStacks) for (const x in D.atStacks[n]) if (t.st[x] > 0 && !had.includes(x)) { const S = CR.statuses[x]; if ((S.clearsOnApply || []).includes('cast')) cancelCast(t); if ((S.clearsOnApply || []).includes('charge')) t.charge = 0; } }
      else if (k === 'shield') { const CA = CUR && AB[CUR.a] && LD().resolve(CUR.u, AB[CUR.a]), cp0 = CA && CA.shieldCap, cp = cp0 && cp0 + (CUR.u ? LD().wardBonus(CUR.u, CA) : 0); t.st.shield = cp ? Math.max(t.st.shield, Math.min(t.st.shield + v, cp)) : t.st.shield + v; if (TEL && CUR && CUR.u) { const c = cls(CUR.u), s = abst(CUR.a); if (c && !CUR.u.owner) c.heal += v; if (s) s.heal += v; } }
      else t.st[k] = v;
      if (D && D.clearsOnApply) { if (D.clearsOnApply.includes('cast')) cancelCast(t); if (D.clearsOnApply.includes('charge')) t.charge = 0; }
      fire('onStatusApplied', t, { status: k });
      if (k === 'vanish') LD().castTrack(alive(), hidden);
      if (k === 'burn') oilFlare(t);   // a Burn catches the oil underfoot
      if (k === 'madness') t.madBy = CUR && CUR.u ? CUR.u : null;
      if (t.discharge) { t.discharge = false; const src = CUR && CUR.u ? CUR.u : null; const pw = (opt && opt.discharge) || LD().dischargePower(src), el = CR.statuses.static.discharge.element, arc = LD().arcTargets(CUR && AB[CUR.a], alive(), t, dist); elemStrike(src, t, pw, el, 'static'); for (const f of arc) elemStrike(src, f, Math.max(1, Math.round(pw * 0.5)), el, 'static'); if (src) fire('onDischarge', src, { victim: t, subject: t }); LD().pv.discharged(src, t); if (t.hp <= 0) return; }
    }
    if (t.hp > 0) LD().pv.fxEnd(t, fx, CUR && CUR.u, was);
  }
  function oilFlare(f) {
    const o = f.hp > 0 && LD().oilUnder(oils, f); if (!o) return;
    oils.splice(oils.indexOf(o), 1); const d = LD().flareDmg(o, f);
    if (d > 0) { if (TEL) { const c = cls(o.owner), as = abst('oil_trap'); if (c) c.dmg += Math.min(d, f.hp); if (as) as.dmg += Math.min(d, f.hp); } directLoss(f, d, o.owner); }
  }

  // ------------------------------------------------------------------ damage (index.html hurt)
  let LOST = 0;   // HP the last hurt() took from its target
  function hurt(u, t, p, A, aid) {
    const D = CR.damage, GC = D.guardCounter;
    if (t.totem === 'keg') { LD().nw.boom(u, t); return 0; }   // Powder Keg
    { const v = LD().rw.vessel(t, u); if (v) { LD().rw.karma(v); t = v; } } { const w = LD().nw.price(t, u); if (w) t = w; }   // Empty Vessel, Blood Price
    let d = p, SHD = 0, ICP = 0, crit = false;
    if (t.st.evasion > 0) { t.st.evasion = 0; return 0; }   // Evasion: the hit misses
    if (u.st.wither) d = Math.round(d * D.witherMultiplier);
    for (const k of LD().onceDmg()) if (u.st[k] > 0) d = Math.ceil(d * LD().onceMult(k, t));
    { const fm = LD().totemMult(totems, u, dist); if (fm !== 1) d = Math.ceil(d * fm); }   // Flame Totem
    { const dm = LD().dealtMult(u); if (dm !== 1) d = Math.ceil(d * dm); }   // Reckless, Riposte Stance
    { const dm = LD().debtMult(u); if (dm !== 1) d = Math.ceil(d * dm); }   // Crimson Debt
    if (u.longOdds) { const lm = LD().longOddsDealt(u, alive()); if (lm !== 1) d = Math.ceil(d * lm); }   // Outrider: Long Odds
    if (t.longOdds) { const lm = LD().longOddsTaken(t, alive()); if (lm !== 1) d = Math.max(1, Math.floor(d * lm)); }
    { const lm = LD().lawDealt(u, t, A); if (lm !== 1) d = Math.ceil(d * lm); }   // the Crier's laws
    if (u.wfSpend) d = Math.ceil(d * LD().wfDealt(u));   // Witch-hunter
    { const wt = LD().wfTaken(t, A); if (wt !== 1) d = Math.max(1, Math.floor(d * wt)); } LD().wfMark(u, t, A);
    if (u.quarry === t && t.st.quarry > 0) d = Math.ceil(d * CR.quarry.damageMultiplier);   // Tracker's Quarry
    { const wm = wells.length ? LD().wellMult(wells, u, t, A, dist) : 1; if (wm !== 1) d = Math.ceil(d * wm); }   // Gravity Well
    for (const k in CR.statuses) { const D2 = CR.statuses[k]; if (D2.damageTakenMultiplier && t.st[k] > 0) d = Math.ceil(d * D2.damageTakenMultiplier); }
    if (t.st.parry > 0 && LD().meleeHit(u, A, dist(u, t))) { d = Math.ceil(d * CR.statuses.parry.parryMultiplier); t.st.parry = 0; t.riposte = u; }
    if (A.k === 'dmg') { const ch = LD().critChance(u, A, FLK); const foc = LD().focused(u, A); if (ch > 0 && Math.random() * 100 < ch) { d = Math.ceil(d * LD().critMult(u)); LD().spendCritStatus(u); if (foc) u.st.focus = 0; crit = true; } }
    LD().rune.touch(u, t, A);   // Rune Catcher, Spellward
    d = LD().mitigate(d, u, t, A);
    if (d < 0) { t.hp = Math.min(t.max, t.hp - d); return 0; }   // absorb: the hit heals
    if (d > 0) d += LD().flatTaken(t);   // Judged: extra holy damage, ignores armor
    if (u.team !== t.team) u.lastHit = t;
    const wk = LD().nw.weak(u, t);   // Weak Point
    if (!A.ignore) { if (t.guard && !wk) d = Math.ceil(d * D.guardMultiplier); const ab = (A.pierceShield ? 0 : Math.min(t.st.shield, d)); t.st.shield -= ab; d -= ab; SHD = ab; }
    if (d > 0 && !t.totem) { // Intercept: an adjacent Intercepting ally of the victim takes half of the hit (after the victim's shield)
      const ic = alive().find(w => w !== t && w.team === t.team && w.st.intercept > 0 && dist(w, t) === 1);
      if (ic) {
        const half = Math.floor(d * CR.statuses.intercept.redirectsAllyDamage);
        if (half > 0) { d -= half; ICP = half; const ab2 = Math.min(ic.st.shield, half); ic.st.shield -= ab2; if (half - ab2 > 0) directLoss(ic, half - ab2, u); }
      }
    }
    if (d > 0 && !t.totem) { const lg = LD().linkGuard(alive(), t), half = lg ? Math.floor(d * CR.link.share) : 0;   // Spirit Link
      if (half > 0) { d -= half; ICP += half; LD().rw.karma(lg); const ab3 = Math.min(lg.st.shield || 0, half); lg.st.shield -= ab3; if (half - ab3 > 0) directLoss(lg, half - ab3, u); } }
    if (d > 0) { const gd = LD().rune.ground(u, t, A, d); d -= gd; ICP += gd; }   // Grounding
    if (d > 0 && !t.totem) { const wg = LD().warderGuard(alive(), t, dist), part = wg ? Math.floor(d * CR.warder.guardShare) : 0;   // Guard Order
      if (part > 0) { d -= part; ICP += part; const ab4 = Math.min(wg.st.shield || 0, part); wg.st.shield -= ab4; if (part - ab4 > 0) directLoss(wg, part - ab4, u); } }
    const allyCtx = { attacker: u, victim: t, subject: t, damage: d, ability: aid || null };
    if (d > 0 && !t.totem) for (const w of alive()) if (w !== t && w.team === t.team) { fire('onAllyDamaged', w, allyCtx); if (allyCtx.damage <= 0) break; }
    const selfCtx = { attacker: u, victim: t, subject: u, damage: allyCtx.damage, ability: aid || null };
    fire('onDamaged', t, selfCtx); d = selfCtx.damage;
    if (d >= t.hp && t.hp > 0 && t.st.deathSave > 0) { const keep = t.st.deathSave; t.st.deathSave = 0; t.hp = keep; d = 0; }
    if (d >= t.hp && t.hp > 0) { const lc = { attacker: u, victim: t, subject: u, damage: d, ability: aid || null, preventDeath: false, keepHp: 1 }; fire('onLethalDamage', t, lc); if (lc.preventDeath) d = Math.max(0, Math.min(d, t.hp - lc.keepHp)); }
    d = LD().nw.lethal(t, d);   // Not Yet, Martyr's Prayer
    const prev = t.hp; t.hp = Math.max(0, t.hp - d);
    const actual = prev - t.hp;
    if (u.team !== t.team) LD().debtRepay(u, prev - t.hp);
    { const ls = LD().lifesteal(u); if (ls && actual > 0 && u.hp > 0) u.hp = Math.min(u.max, u.hp + Math.floor(actual * ls / 100)); }   // Bloodthirst
    if (t.st.exalted > 0 && u.team !== t.team && u.hp > 0 && actual > 0) { const g = Math.min(u.max - u.hp, Math.round(actual * CR.statuses.exalted.lifeBack * LD().healMult(u))); if (g > 0) { u.hp += g; if (TEL) { const as = abst('smite'); if (as) as.heal += g; } } }   // Exalted Light
    if (TEL) {
      const vc = cls(t); if (vc && !t.owner) { vc.taken += actual; vc.absorbed += SHD + ICP; }
      const as = abst(aid); if (as) { as.hits++; as.overkill += d - actual; as.absorbed += SHD + ICP; as.dmg += actual; }
      const sc = cls(u); if (sc) { sc.dmg += actual; if (crit) sc.crits = (sc.crits || 0) + 1; }
      if (!u.owner && !t.owner) refHit(t, A, actual, crit);
    }
    if (d > 0) for (const k in CR.statuses) if (CR.statuses[k].breaksOnDamage && t.st[k] > 0) t.st[k] = 0;
    if (t.hp <= 0 || LD().nw.cracked(t)) onDeath(t, u, aid); else checkBloodied(t, prev);
    if (d > 0 && t.hp > 0 && LD().gainsRage(t)) LD().stackApply(t, 'rage', CR.statuses.rage.gainOnHurt);   // Rage builds when struck
    if (d > 0) fire('onHit', u, { attacker: u, victim: t, subject: t, damage: d, ability: aid || null, byOwner: true });
    if (d > 0) { LD().pv.struck(u, t, A); LD().pv.onHit(u, t, d, A); }   // passives with rules of their own
    if (d > 0 && t.hp > 0 && u.st.bloodthirst > 0 && u.linkBleed) applyFx(t, { bleed: [2, u.linkBleed] });   // Blood Link
    if (d > 0 && t.st.thorns > 0 && u.hp > 0 && aid && AB[aid] && AB[aid].r <= CR.targeting.meleeRange && dist(u, t) === 1) { const raw = LD().statusAmt(t, CR.statuses.thorns.reflectK) * Math.max(1, LD().stacks(t, 'thorns')); directLoss(u, t.thornsEl ? Math.max(0, LD().applyPct(raw, LD().partPct(null, u, { stat: 'magic', element: t.thornsEl }))) : raw, t); }
    if (!A.ignore && t.guard && GC.classes.includes(t.job) && dist(u, t) === GC.range && t.hp > 0 && !LD().fears(t, u)) { const pv = u.hp; u.hp = Math.max(0, u.hp - LD().nw.cap(u, Math.max(1, Math.round(GC.k * t.pa)))); if (TEL) { const gc = cls(t); if (gc) gc.dmg += pv - u.hp; } if (u.hp <= 0) onDeath(u, t); else checkBloodied(u, pv); }
    LOST = actual;   // set last, so a hit set off by this one does not overwrite it
    return d;
  }

  // ------------------------------------------------------------------ casts and abilities (index.html act / startCast / resolveCast / resolveAct)
  function act(u, a, t, aim, how) {   // how: 'follow' or 'spot', for casts
    const A = LD().resolve(u, AB[a]), g = groundTargeted(A), fol = how === 'follow' && t && LD().castFollows(u, A, t) ? t : null;
    if (g) { if (!aim) aim = t ? { x: t.x, y: t.y } : { x: u.x, y: u.y }; aim = aimOf(u, metaA(u, A), aim); t = null; }
    let meta = null; // Metamagic: the next spell takes Widen / Reach / Twin and uses them up
    if (LD().isSpell(A) && A.k !== 'self' && A.k !== 'summon' && (u.st.widen > 0 || u.st.reach > 0 || u.st.twin > 0)) { meta = { widen: u.st.widen > 0, reach: u.st.reach > 0, twin: u.st.twin > 0 }; u.st.widen = u.st.reach = u.st.twin = 0; }
    meta = LD().nw.meta(u, A, meta);   // Linger, Skyfall
    spent += cost(u, a); if (qcOn(u, a)) u.st.quickcast = 0; u.rushCut = false; noteAbility(u, a, t); if (a === 'blink_strike') LD().freeCastEnd(u); if (u.hp <= 0) return; payHp(u, A);
    if (LD().nw.rushShort(u, A, t)) return;   // the charge was stopped before it got there
    LD().lienUse(u, A);   // a lien: each skill adds to what is owed
    { const w = LD().wordBreaker(u, A, alive(), dist); if (w) { breakWord(w, u, A); return; } }   // Break the Word
    if (A.corpse && aim) { const c = LD().corpseAt(corpses, aim.x, aim.y); if (c) corpses.splice(corpses.indexOf(c), 1); }   // the body is spent as the spell is cast
    if (A.ct > 0 && A.shotBlink) shotBlink(u, A); if (A.ct > 0) return startCast(u, a, g ? fol : t, g ? aim : (t ? { x: t.x, y: t.y } : aim || { x: u.x, y: u.y }), meta);
    resolveActM(u, a, t, g ? aim : undefined, meta);
  }
  function shotBlink(u, A) { if (u !== active || u.hp <= 0) return; if (A.flickerBlink) u.freeStep = { leap: A.flickerBlink, blink: 1 }; else if (A.shotBlink && !u.blinked) u.freeStep = { leap: A.shotBlink, shot: true, blink: 1 }; }
  function breakWord(w, u, A) { const bid = w.broke || 'wh_break_word', BA = LD().resolve(w, AB[bid]), keep = CUR; CUR = { u: w, a: bid }; hurt(w, u, Math.max(1, Math.round(LD().base(w, BA))), BA, bid); CUR = keep; LD().wfGain(w, 1); if (u.st) u.st.chanting = Math.max(u.st.chanting || 0, 2); checkEnd(); }
  function resolveActM(u, a, t, tile, meta) { u.metaNow = meta || null; const A0 = AB[a] && LD().resolve(u, AB[a]); LD().wfBefore(u, A0); lawOn(); const ln = LD().lawNow; LD().lawNow = { u, A: A0 }; LD().pv.before(u, A0, t, tile); try { resolveAct(u, a, t, tile); } finally { LD().pv.after(u, A0); u.metaNow = null; LD().lawNow = ln; LD().wfAfter(u, A0, tile || t || u, alive(), dist); LD().lawAfter(u, A0, t); LD().ledgerAfter(u, A0, t); } }
  function summon(u, a, x, y) {
    const cheap = raiseSpots(u, a).some(c => c.x === x && c.y === y);   // Necromancer: a raise on a corpse is quick and has no cast time
    spent += cost(u, a); noteAbility(u, a); if (u.hp <= 0) return; payHp(u, AB[a]);
    if (cheap) LD().raiseConsume(corpses, u, AB[a], x, y, dist);
    else if (AB[a].ct > 0) return startCast(u, a, null, { x, y });
    resolveSummon(u, a, x, y);
  }
  function startCast(u, a, t, tile, meta) {
    const A = LD().resolve(u, AB[a]);
    u.cast = { a, t: t || null, tile: tile || (t ? { x: t.x, y: t.y } : null), meter: 0, need: LD().castNeed(u, A), meta: meta || null };
    fire('onCastStart', u, { ability: a, target: t, subject: t, byOwner: true });
  }
  function cancelCast(u) { if (u.cast && LD().pv.has(u, 'unbroken') && !u.movedAny) return; if (u.cast) { const a = u.cast.a; u.cast = null; fire('onCastInterrupted', u, { ability: a, byOwner: true }); } }
  function resolveCast(u) {
    LD().castTrack(alive(), hidden); const c = u.cast; u.cast = null; if (!c || u.hp <= 0) return;
    const A = LD().resolve(u, AB[c.a]);
    if (LD().weaponBlocked(u, A)) return;   // Disarmed mid-cast
    if (A.k === 'summon') {
      if (at(c.tile.x, c.tile.y) || rockAt(c.tile.x, c.tile.y)) return;
      fire('onCastResolve', u, { ability: c.a, byOwner: true }); resolveSummon(u, c.a, c.tile.x, c.tile.y); return;
    }
    if (groundTargeted(A)) { fire('onCastResolve', u, { ability: c.a, byOwner: true }); resolveActM(u, c.a, null, c.tile, c.meta); return; }
    const t = c.t || (A.k === 'self' || !c.tile ? null : LD().castFinds(u, A, at(c.tile.x, c.tile.y), hidden));   // left on a hex: whoever stands there takes it
    if (!t && A.k !== 'self') return;
    fire('onCastResolve', u, { ability: c.a, target: t, subject: t, byOwner: true });
    resolveActM(u, c.a, t, undefined, c.meta);
  }
  function spendAllCharge(u) {
    const n = u.charge; if (n <= 0) return 0;
    if (u === active) { const unspent = Math.max(0, left() - Math.max(0, ppt() - spent)); bonus -= Math.min(unspent, n * CR.charge.bonusPointsPerCharge); }
    u.charge = 0; return n;
  }
  const echoed = u => u.usedAb.size >= 2;
  const swapPlaces = (a, b) => { const x = a.x, y = a.y; a.x = b.x; a.y = b.y; b.x = x; b.y = y; };
  function abMult(A, h, u) { let m = LD().markMult(u, A, h, u && h ? Math.trunc(ht(u.x, u.y) + LD().nw.loft(u) - ht(h.x, h.y)) : 0) * LD().aimMult(u, A) * LD().vanguardMult(u, A, u === active); if (A.quarryMult && u && h && u.quarry === h && h.st.quarry > 0) m *= A.quarryMult; for (const k in A.multVsStatus || {}) if (h && h.st[k]) m *= A.multVsStatus[k]; if (A.pincer && u && LD().pincered(u, h, alive())) m *= A.pincer.mult; if (A.multIfAny && h && A.multIfAny.keys.some(k => h.st[k] > 0)) m *= A.multIfAny.m; m *= LD().lienMult(u, A, h); return m; }   // Breaching Shot: double damage to a shielded target
  function abBonus(u, A, h, amb, chg) {
    let b = 0;
    if (u.painPower && A.k === 'dmg') b += u.painPower * LD().selfDebuffs(u);   // Berserker: Pain Is Power
    if (A.bonusFromOwnShield) b += Math.floor(u.st.shield / A.bonusFromOwnShield);
    if (A.bonusPerShieldedAlly) b += A.bonusPerShieldedAlly * alive().filter(f => f.team === u.team && f !== u && f.st.shield > 0).length;
    if (A.bonusIfMoved && u.movedAny) b += A.bonusIfMoved;
    const dh = Math.trunc(ht(u.x, u.y) + LD().nw.loft(u) - ht(h.x, h.y)); // whole levels only
    if (A.highGroundBonus && dh > 0) b += A.highGroundBonus;
    if (A.heightBonus && dh > 0) b += A.heightBonus * dh;
    return b;
  }
  // percentage bonuses on a damage skill, as a share of its damage (rules in GAME_LOADOUT.pctBonus)
  function abPct(u, A, h, amb, chg) {
    const pet = A.bonusIfPetAdjacent ? petOf(u) : null;
    return LD().pctBonus(u, A, { h, amb, chg, echoed: echoed(u), wild: LD().onWilds(wilds, u, h), flk: !!u.follows && flank(u, h), pet: !!pet && dist(pet, h) === 1, negatives: A.bonusPerNegative ? NEG.filter(k => h.st[k]).length : 0, exo: EXO, allies: alive() });
  }
  let SCALE = 1;   // Twin's second cast deals a fraction of the damage
  const enchantOfCast = (u, A) => A.enchant === 'last' ? (u.lastEnch || 'flame_enchant') : A.enchant;
  function giveEnchant(u, m, A) { if (m.totem) return; const k = enchantOfCast(u, A); LD().enchant(m, k, u.ma, A.turns, m === u && u === active); fire('onStatusApplied', m, { status: k }); }
  function biteHeal(o) { const g = Math.min(o.max - o.hp, Math.round(LD().biteHeal(o) * LD().healMult(o))); if (g > 0) o.hp += g; }
  function resolveAct(u, a, t, tile, over0) {
    let A = LD().siegeA(u, LD().resolve(u, over0 || AB[a])); CUR = { u, a, tile: tile || (t ? { x: t.x, y: t.y } : { x: u.x, y: u.y }) };
    let stop = t && !groundTargeted(A) && !A.shots ? lofBlock(u, A, u, t.x, t.y) : null;   // the shot flies as far as what stops it
    if (stop && stop.unit) { t = stop.unit; CUR.tile = { x: t.x, y: t.y }; stop = null; }   // and whoever is in the way takes it
    const fat = FAT ? FAT() : { dmg: 0, heal: 1 };
    if (A.encore) LD().songStart(u, a, A, t, tile);   // a song will sound again next turn
    if (A.k === 'rod') { if (tile) LD().rodLay(rods, u, tile.x, tile.y, A.rod); return; }
    if (A.k === 'storm') { if (tile) LD().stormLay(storms, u, a, tile.x, tile.y, A); return; }
    if (A.k === 'terrain') { if (tile) { const tl = [...aoeFootprint(u, A, tile).tiles].map(k => k.split(',').map(Number)).filter(([x, y]) => inb(x, y) && !rockAt(x, y)); LD().wildLay(wilds, u, tl, A); if (A.wild.kind === 'briar') for (const f of alive()) if (tl.some(([x, y]) => f.x === x && f.y === y)) { LD().wildEnter(WILD, f, true); CUR = { u, a, tile }; } checkEnd(); } return; }
    if (A.k === 'trap') { placeTrap(u, a, tile); return; }
    if (A.k === 'zone') { if (tile) LD().rw.rainLay(rains, u, SH.footprint(A, u, tile, inb).filter(([x, y]) => !rockAt(x, y)), A, tile); return; }   // Rain Mark
    if (A.k === 'totem') { plantTotem(u, A, a, tile); return; }
    if (A.k === 'rift') { if (tile && LD().riftFree(rifts, tile.x, tile.y) && !at(tile.x, tile.y) && !bodyAt(tile.x, tile.y)) LD().riftLay(rifts, u, tile.x, tile.y); return; }
    if (A.k === 'self') {
      if (u === active) LD().flowStep(u, A);
      if (A.shadeGain) LD().shadeGain(u, A.shadeGain);
      if (A.coat) { LD().coatSet(u, A); return; }
      if (A.spendCharge && A.spendCharge.shieldPer) { const n = spendAllCharge(u); if (n > 0) u.st.shield += n * A.spendCharge.shieldPer; }
      if (A.charge) u.charge = Math.min(CR.charge.max, u.charge + A.charge);
      if (A.cd) u.cd[a] = A.cd;
      if (A.stance) { LD().toggleStance(u, A.stance); return; }
      if (A.rageGain) LD().rageOwn(u, A.rageGain);
      if (A.equip) { u.arrow = u.arrow === A.equip ? null : A.equip; return; }
      if (A.order) { u.order = A.order; u.orderTurn = TURN; const pt = petOf(u); if (pt && pt.hp > 0 && !over) orderNow(u, pt, A.order); return; }
      if (A.emplace) { if (!LD().dig(u)) u.cd[a] = A.packCd; syncField(); return; }
      if (A.wildfire) { const due = LD().wildfire(wilds, u, A, dist); for (const f of alive().filter(f => f.team !== u.team && due.some(e => e.x === f.x && e.y === f.y))) if (u.hp > 0) hurt(u, f, Math.max(1, Math.round(LD().base(u, A))), Object.assign({}, A, { k: 'dmg' }), a); checkEnd(); return; }
      if (A.strangle) { const n = LD().stacks(u, 'thorns'), fs = LD().strangleFoes(wilds, u, alive()); LD().strangleGrow(wilds, u); if (n) for (const f of fs) hurt(u, f, Math.max(1, Math.round(LD().base(u, A) * n)), Object.assign({}, A, { k: 'dmg' }), a); checkEnd(); return; }
      if (A.aim) { LD().aimGain(u); return; }
      if (A.swapPet) { const pt = petOf(u); if (pt) swapPlaces(u, pt); }
      if (A.refundAP && u === active) bonus += A.refundAP;
      if (A.fx) applyFx(u, LD().wardFx(u, A));
      if (A.thornsElement) u.thornsEl = A.thornsElement;
      if (A.doctrine) { u.doctrine = A.doctrine; u.doctrineSeq = ++DSEQ; syncField(); }
      return;
    }
    if (A.k === 'heal' || A.k === 'buff') {
      const grp = groundTargeted(A) ? areaUnits(u, A, tile || (t ? { x: t.x, y: t.y } : { x: u.x, y: u.y })) : [t];
      let P = A.k === 'heal' ? Math.round(LD().base(u, A) * fat.heal) : 0;
      if (A.k === 'heal' && A.consumeShield) { const x = Math.min(u.st.shield, A.consumeShield); u.st.shield -= x; P += x; }
      let ch = 0; const SC = A.spendCharge;
      if (SC && (SC.healPer || SC.shieldPer)) { ch = spendAllCharge(u); if (ch === 0 && A.bankIfEmpty) u.charge = Math.min(CR.charge.max, u.charge + A.bankIfEmpty); if (SC.healPer) P += ch * SC.healPer; }
      let volts = 0; if (A.spendVolts && A.spendVolts.shieldPer) { volts = LD().voltSpend(u); if (!volts && A.bankIfEmpty) LD().voltGain(u, A.bankIfEmpty); }
      if (A.wall) raiseWall(u, A, tile || (t ? { x: t.x, y: t.y } : { x: u.x, y: u.y }));
      if (A.hallow) { LD().sanctify(holyGround, u, [...aoeFootprint(u, A, tile).tiles].map(k => k.split(',').map(Number)).filter(([x, y]) => inb(x, y) && !rockAt(x, y)), A, A.hallow, ++DSEQ); return; }
      if (A.recall && t) { forcedMove(t, u, A.recall, 'pull'); return; }
      if (A.linkToo) { const l = LD().linkOf(u); if (l && !grp.includes(l)) grp.push(l); }   // Spirit Ward reaches the linked ally
      if (!grp.length) return;
      if (A.swap && t && t !== u) { swapPlaces(u, t); return; }
      if (A.transferStatus) {
        const k = NEG.find(n => t.st[n]), foe = alive().filter(f => f.team !== u.team && !hidden(f) && dist(f, t) <= 3).sort((x, y) => dist(x, t) - dist(y, t))[0];
        if (k && foe) { LD().fearMove(t, foe, k); foe.st[k] = t.st[k]; t.st[k] = CR.statuses[k].tick ? null : 0; }
        return;
      }
      const spill = [], aim0 = tile || (t ? { x: t.x, y: t.y } : null), first = t || grp.find(m => aim0 && m.x === aim0.x && m.y === aim0.y) || grp[0];
      for (const m of grp) {
        if (A.k === 'heal' && LD().pv.noHeal(u, m)) continue;   // Lone Wolf
        const foe = A.k === 'heal' && m.team !== u.team;   // healing a foe gives HP only: no buff, cleanse or reward
        if (A.k === 'heal') {
          let Pm = P; if (A.lowHpBonus && m.hp < m.max * A.lowHpBonus.pct) Pm += A.lowHpBonus.p;
          if (A.detonateRegen && m.st.regen) { Pm += Math.floor(LD().dotTotal(m.st.regen) * A.detonateRegen); m.st.regen = null; }
          Pm = Math.round(Pm * LD().areaShare(A, m, aim0) * LD().triageMult(A, m) * LD().healMult(m)); const h = Math.min(Pm, m.max - m.hp), over = Pm - h; m.hp += h;
          if (TEL) { const c = cls(u), s = abst(a); if (c && !u.owner) { c.heal += h; c.overheal += over; } if (s) { s.heal += h; s.overheal += over; } }
          const ctx = { target: m, subject: m, amount: h, overflow: over, ability: a, byOwner: true };
          if (!foe) { LD().pv.healed(u, m); fire('onHeal', u, ctx); if (over > 0) fire('onHealOverflow', u, ctx); }
          if (over > 0 && A.sanctify && !foe) spill.push([m.x, m.y]);   // Cleric: wasted healing sanctifies the hex
        } else { if (A.enchant) giveEnchant(u, m, A); if (A.fx) { const f0 = LD().rimFx(A, LD().wardFx(u, A), m, aim0); applyFx(m, f0.tranquil && m === u ? Object.assign({}, f0, { tranquil: f0.tranquil + 1 }) : f0); } if (A.thornsElement) m.thornsEl = A.thornsElement; if (ch && SC.shieldPer) m.st.shield += ch * SC.shieldPer; if (volts) m.st.shield += Math.round(volts * A.spendVolts.shieldPer); if (A.linkBleed) m.linkBleed = A.linkBleed; if (A.giveMana && m.manaMax) m.mana = Math.min(m.manaMax, m.mana + Math.round(A.giveMana * LD().areaShare(A, m, aim0))); if (A.cdCut) for (const k in m.cd) if (m.cd[k] > 0) m.cd[k] = Math.max(0, m.cd[k] - A.cdCut); }
        if (A.linkAlly && m !== u) u.link = m;
        if (A.cleanse && !foe) cleanse(m, A.cleanse);
        if (A.echo && A.echo.shield && echoed(u) && !foe) m.st.shield += A.echo.shield;
      }
      LD().pv.buffed(u, A, grp, (m, n) => { if (!Object.keys(CR.statuses).some(k => CR.statuses[k].enchant && u.st[k] > 0)) giveEnchant(u, m, Object.assign({}, A, { turns: n })); });   // Crowd Work, Reflected
      if (A.enchant && A.enchant !== 'last') u.lastEnch = A.enchant;
      if (spill.length) LD().sanctify(holyGround, u, spill, A, A.sanctify, ++DSEQ);
      if (A.echoNet && totems.length) { const ward = A.k === 'buff'; for (const m of LD().echoTargets(totems, u, first, alive().filter(f => f.team === u.team), dist, ward)) { // the totem network passes it on
        if (ward) { const v = Math.max(1, Math.round(((LD().wardFx(u, A) || {}).shield || 0) * A.echoNet)); m.st.shield += v; if (TEL) { const c = cls(u), s = abst(a); if (c) c.shield = (c.shield || 0) + v; if (s) s.shield = (s.shield || 0) + v; } }
        else { const h = Math.min(Math.round(P * A.echoNet * LD().healMult(m)), m.max - m.hp); m.hp += h; if (TEL) { const c = cls(u), s = abst(a); if (c && !u.owner) c.heal += h; if (s) s.heal += h; } } } }
      if (A.selfFx) applyFx(u, A.selfFx);
      return;
    }
    const amb = u.st.vanish > 0; u.nowhere = amb; if (!A.keepsVanish) u.st.vanish = 0;
    const bld = !!A.bloodied && u.hp <= u.max * CR.resourceCosts.bloodiedThreshold;
    const aimed = tile || (t ? { x: t.x, y: t.y } : { x: u.x, y: u.y });
    const ground = groundTargeted(A), ctr = t || tile || { x: u.x, y: u.y }, hits = (!ground && t) ? [[t, 1]] : [], foes = alive().filter(f => (u.st.confused > 0 ? f !== u : f.team !== u.team) && f !== t);
    if (A.shots && t) { const list = u.shotList && u.shotList.length ? u.shotList : [t]; hits.length = 0; for (let i = 0; i < A.shots; i++) hits.push([list[i] || list[list.length - 1], 1]); } u.shotList = null;
    if (ground) { const fp = aoeFootprint(u, A, tile || ctr); areaUnits(u, A, tile || ctr).forEach(f => hits.push([f, shareAt(fp, A, f, ctr)])); if (hits.length) t = hits.slice().sort((x, y) => (x[0].team === u.team) - (y[0].team === u.team) || dist(x[0], ctr) - dist(y[0], ctr))[0][0]; }
    if (A.area === 'chain') { const C = CR.areaShapes.chain; foes.filter(f => dist(f, ctr) <= C.radius).sort((x, y) => dist(x, ctr) - dist(y, ctr)).slice(0, C.extraTargets).forEach(f => hits.push([f, A.chainShare])); }
    if (A.behind && t && !ground) { const b = LD().farSide(u, t), f = at(b.x, b.y); if (f && f !== u && f !== t && !f.gate) hits.push([f, A.behind]); }   // Exit Wound
    if (A.flurry && t) { hits.length = 0; for (let i = 0; i < A.flurry; i++) hits.push([t, 1]); }
    if (A.riftEcho && t) { const o = LD().riftEcho(rifts, u, t, A.riftEcho, dist); if (o) foes.filter(f => !hidden(f, u) && dist(f, o) <= A.riftEcho).forEach(f => hits.push([f, 1])); }
    if (A.shadeSpend) { u.shadeNow = u.shade || 0; u.shade = 0; }
    if (A.debtDmg) { u.debtNow = u.debt || 0; u.debt = 0; }   // Reckoning
    if (A.forkJitter && ground) { A = Object.assign({}, A, { jitter: [0, 1, 2, 3, 4, 5].map(() => Math.floor(Math.random() * 6)) }); const fp = aoeFootprint(u, A, tile || ctr); hits.length = 0; areaUnits(u, A, tile || ctr).forEach(f => hits.push([f, shareAt(fp, A, f, ctr)])); if (hits.length) t = hits[0][0]; }   // Tempest Surge: each fork strays
    if (A.storm) { const rod = LD().rodOf(rods, u); if (rod) { const cover = ground ? aoeFootprint(u, A, tile || ctr).tiles : new Set(t ? [t.x + ',' + t.y] : []); if (cover.has(rod.x + ',' + rod.y)) for (const f of alive().filter(f => !f.totem && dist(f, rod) <= 1 && !hits.some(h => h[0] === f))) hits.push([f, 0.5]); } }   // a bolt through the Rod arcs on
    const landed = new Set();
    let drawn = 0; const strike = (...x) => { const r = hurt(...x); if (r > 0) drawn += LOST; return r; };   // drawn: the HP actually taken, which is what drains feed on (no overkill)
    let tot = 0, feast = 0, fed = 0; const pDone = [], chg = A.spendCharge && A.spendCharge.dmgPer ? spendAllCharge(u) : A.spendVolts && A.spendVolts.dmgPer ? LD().voltSpend(u) : 0;
    const full = !!(A.spendVerse && A.spendVerse.atMax && (u.verse || 0) >= ((CR.verse && CR.verse.max) || 6));
    EXO = 0; if (A.exorcism) for (const m of alive().filter(f => f.team === u.team && dist(f, u) <= A.exorcism.radius)) { EXO += NEG.filter(k => m.st[k]).length; cleanse(m, 99); }
    const vanUsed = LD().vanguardMult(u, A, u === active) > 1;
    if (stop && hits.length) hits.length = 1;
    for (let [h, share] of hits) {
      if (A.shots && h.hp <= 0) { h = alive().filter(f => f.team !== u.team && !hidden(f) && canHit(u, A, u, f)).sort((x, y) => x.hp - y.hp)[0]; if (!h) continue; }   // a shot with no one left to take it picks the weakest foe in reach
      if (u.hp <= 0) break;
      if (A.flurry && h.hp <= 0) continue;
      if (!ground && (h === t || A.shots)) { const w = lofBlock(u, A, u, h.x, h.y); if (w && w.unit) h = w.unit; else if (w) continue; }
      const hadNeg = NEG.some(k => h.st[k]), hadVs = A.fxVsStatus ? Object.keys(A.fxVsStatus).filter(k => h.st[k] > 0) : [];
      const wasJudged = h.st.judged > 0, lacked = A.fxUnless ? Object.keys(A.fxUnless).filter(k => !(h.st[k] > 0)) : [], bleeds = LD().dotCount(h, 'bleed');
      const p00 = (A.debtDmg ? A.debtDmg * (u.debtNow || 0) : LD().base(u, A)) * share;
      let p = p00 > 0 && A.k === 'dmg' ? Math.max(1, Math.round((p00 * (1 + abPct(u, A, h, amb, chg)) + powerBonus(u, A, a) + abBonus(u, A, h, amb, chg) + fat.dmg) * SCALE * abMult(A, h, u))) : p00;
      const pinc = !!A.pincer && LD().pincered(u, h, alive());
      FLK = amb || flank(u, h);
      if (A.flank) { if (amb) p *= CR.damage.ambushMultiplier; else if (flank(u, h)) p = Math.ceil(p * CR.damage.flankMultiplier); }
      if (p > 0) LD().nw.willow(h, A, Math.random);
      const dodge = h.st.evasion > 0, rider = LD().enchantRider(u, A);
      const spray = A.spray ? LD().sprayHits(A, u, h, alive().filter(f => !hidden(f, u) || f.team === u.team || f === h), dist, inb) : null, triAll = A.allStacks && A.allStacks.need.every(k => h.st[k] > 0), lashers = LD().vineLashers(wilds, u, h, A, dist);
      let dealt = 0; if (p > 0) { dealt = strike(u, h, p, A, a); tot += dealt; }
      if (lashers.length && dealt > 0 && h.hp > 0) for (const e of lashers) { if (h.hp <= 0) break; elemStrike(u, h, LD().lashPower(u, e), 'nature', 'lashing_vines'); }
      if (a === 'spirit_bite' && dealt > 0 && u.owner) biteHeal(u.owner);
      LD().lienHit(u, h, A, dealt);   // Ledger Strike, Call In, Foreclose, Garnish
      if ((A.drainMana || A.burnMana) && dealt > 0 && !dodge) LD().manaHit(u, h, A);   // Seize the Breath, Pyre
      if (triAll && p > 0 && !dodge && h.hp > 0 && !h.totem) applyFx(h, A.allStacks.fx);
      if (spray) { const SA = LD().sprayAbility(A), pw = LD().base(u, SA); for (const [f, sh] of spray) { if (u.hp <= 0 || f.hp <= 0) continue; const evaded = f.st.evasion > 0; tot += strike(u, f, Math.max(1, Math.round(pw * sh)), SA, a); if (evaded || f.hp <= 0 || f.totem) continue; const had = LD().stacks(f, 'frostbite'); applyFx(f, A.spray.fx); if (A.spray.freezeAt && had < A.spray.freezeAt && LD().stacks(f, 'frostbite') >= A.spray.freezeAt) applyFx(f, { freeze: 1 }); } }
      pDone.push([h, p]); if (p > 0 && !dodge) landed.add(h);
      if (A.contract && h.team !== u.team && h.hp > 0 && !h.totem) LD().signContract(u, h, alive());
      if (A.stunIfFlank && FLK && p > 0 && !dodge && h.hp > 0 && !h.totem) applyFx(h, { stun: 1 });
      { const bf = LD().breakerFx(u, A); if (bf && p > 0 && !dodge && h.hp > 0 && !h.totem) for (let i = 0; i < LD().breakerStacks; i++) applyFx(h, bf); }   // Breaker Stance
      if (rider && p > 0 && !dodge && h.hp > 0 && !h.totem) { elemStrike(u, h, rider.power, rider.element, rider.kind); if (h.hp > 0) applyFx(h, rider.fx, { discharge: CR.statuses.static.discharge.k * rider.ma }); }   // Enchanter
      { const W = LD().weaponRider(u, A); if (W && p > 0 && !dodge && h.hp > 0 && !h.totem) { elemStrike(u, h, W.power, W.element, 'weapon_' + W.element); const sf = h.hp > 0 && LD().signatureFx(u, h, W.element, TURN); if (sf) applyFx(h, sf); } }   // tier 11 weapons
      if (A.consumeStatus && h.st[A.consumeStatus] > 0) h.st[A.consumeStatus] = 0;   // Smite Evil consumes Judged
      if (h.hp > 0) for (const k of hadVs) applyFx(h, A.fxVsStatus[k]);   // Consecrate pins Judged foes
      const landedHit = p > 0 && !dodge;
      if (A.judgedBurst && wasJudged && landedHit) { const J = A.judgedBurst, pw = Math.max(1, Math.round(LD().base(u, A) * J.frac)); for (const f of alive().filter(f => f !== h && f.team === h.team && f.st.judged > 0 && dist(f, h) <= J.radius)) elemStrike(u, f, pw, 'holy', 'smite_evil'); }
      if (A.detonate && landedHit && h.hp > 0 && !h.totem) { const D = A.detonate; let m = 1; for (const k in D.perStack || {}) m += D.perStack[k] * LD().stacks(h, k); const n = TA.detonateDots(u, h, m, D.statuses); if (n && D.heal && u.hp > 0) { const g = Math.min(u.max - u.hp, Math.round(n * D.heal * LD().healMult(u))); if (g > 0) u.hp += g; } }
      if (A.healSelfPerHit && landedHit) fed += A.healSelfPerHit.base + A.healSelfPerHit.perBleed * bleeds;
      if (A.voltPerHit && landedHit) LD().voltGain(u, A.voltPerHit);
      if (A.selfHealIfNegative && hadNeg && u.hp > 0) u.hp = Math.min(u.max, u.hp + A.selfHealIfNegative);
      if (A.petStrike && h.hp > 0) {
        const pt = petOf(u);
        if (pt && !LD().fears(pt, h)) {
          if (A.petStrike.teleport && dist(pt, h) > 1) {
            const spot = nbrs(h.x, h.y).filter(([x, y]) => inb(x, y) && !rockAt(x, y) && !at(x, y) && !noStop(x, y) && TER.canStep(h.x, h.y, x, y, jumpOf(pt))).sort((x, y) => dist({ x: x[0], y: x[1] }, pt) - dist({ x: y[0], y: y[1] }, pt))[0];
            if (spot) { pt.x = spot[0]; pt.y = spot[1]; }
          }
          if (dist(pt, h) === 1) { const bit = strike(pt, h, A.petStrike.p, {}, 'spirit_bite'); tot += bit; if (bit > 0) biteHeal(u); }
        }
      }
      if (A.swapMeter && h.team !== u.team) { TA.gainMeter(u, Math.max(0, h.meter)); h.meter = -spent * CR.turn.meterPenaltyPerPointSpent; }
      if (A.markQuarry && h.team !== u.team && h.hp > 0) { if (u.quarry && u.quarry !== h) u.quarry.st.quarry = 0; u.quarry = h; h.st.quarry = A.markQuarry; }   // Tracker: one Quarry at a time
      if (h.hp > 0 && lacked.length && !dodge) for (const k of lacked) applyFx(h, A.fxUnless[k]);   // Holy Strike judges the unjudged
      if (h.hp > 0 && A.exorcism && A.exorcism.wither && EXO && !dodge) applyFx(h, { wither: EXO });
      if (h.hp > 0) { if (A.fx) applyFx(h, A.fx); if (A.extraStacks && !dodge) for (const k in A.extraStacks) for (let i = 0; i < A.extraStacks[k]; i++) applyFx(h, { [k]: A.fx[k] }); if (A.healPerFeared && h.st.fear > 0 && !dodge) feast++; if (A.randomEach) applyFx(h, A.randomEach[Math.floor(Math.random() * A.randomEach.length)]); if (full) applyFx(h, A.spendVerse.atMax); const sg = (A.stagger || 0) + (pinc ? A.pincer.stagger : 0); if (sg) { h.meter -= sg; h.charge = 0; cancelCast(h); } }
    }
    if (A.wild && u.hp > 0) LD().wildLay(wilds, u, [...aoeFootprint(u, A, tile || ctr).tiles].map(k => k.split(',').map(Number)).filter(([x, y]) => inb(x, y) && !rockAt(x, y)), A);
    if (A.breaksWalls || A.siegeRaze && LD().emplaced(u)) LD().raze(A.siegeRaze ? [walls, wilds, holyGround, wells, rifts, oils, traps] : [walls], u, A.siegeRaze ? aoeFootprint(u, A, tile || ctr).tiles : new Set(SH.footprint(A, u, aimed, inb).map(([x, y]) => x + ',' + y)));
    if (A.ontoWild && t && t.hp > 0 && !isBlocked(t, 'forcedMove')) { const spot = LD().ontoWild(wilds, u, t, nbrs, (x, y) => freeHex(t, x, y) && !noStop(x, y)); if (spot) { t.x = spot[0]; t.y = spot[1]; FORCED = true; try { trapCheck(t); } finally { FORCED = false; } } }
    if (A.shotBlink && !A.ct || A.flickerBlink) shotBlink(u, A);
    if (A.well && u.hp > 0) { // Gravity Well: the well opens and drags what it caught toward its centre (Twin: twice)
      const c = { x: aimed.x, y: aimed.y, into: true }, passes = u.metaNow && u.metaNow.twin ? 2 : 1; LD().wellLay(wells, u, c, metaA(u, A).radius, passes > 1);
      for (let i = 0; i < passes; i++) for (const [h] of hits.slice().sort((p, q) => dist(p[0], c) - dist(q[0], c))) if (h.hp > 0 && !h.totem) forcedMove(h, c, CR.gravityWell.pull, 'pull', { src: u });
    }
    if (u.metaNow && A.k === 'dmg' && !u.metaDone) { // Metamagic riders
      const MM = CR.metamagic, meta = u.metaNow, enemies = () => alive().filter(f => f.team !== u.team && !hidden(f));
      if (meta.widen && A.widenSplash && t && pDone.length) { // Widen on a single-target spell: a splash around the target, same riders
        const pT = pDone[0][1];
        for (const f of alive().filter(f => f !== t && (f.team === u.team || !hidden(f)) && dist(f, t) <= MM.splashRadius)) { if (pT > 0) tot += strike(u, f, Math.max(1, Math.round(pT * MM.splashFraction)), A, a); if (f.hp > 0 && A.fx) applyFx(f, A.fx); }
      }
      if (meta.twin && A.twin === 'chain') { // every enemy hit sends a chain to the nearest other enemy
        for (const [h, pp] of pDone.slice()) { const f = enemies().filter(x => x !== h && dist(x, h) <= MM.chainRange).sort((x, y) => dist(x, h) - dist(y, h))[0]; if (f && pp > 0) tot += strike(u, f, Math.max(1, Math.round(pp * MM.chainFraction)), A, a); }
      }
      if (meta.twin && A.twin === 'repeat') { // cast it again: 40% damage, full status; retarget the nearest legal target, fizzle if none
        let t2 = t && t.hp > 0 && !hidden(t) ? t : enemies().filter(f => canHit(u, A, u, f)).sort((x, y) => dist(x, u) - dist(y, u))[0];
        if (t2 && !over) { SCALE = MM.twinFraction; u.metaNow = { widen: meta.widen, reach: meta.reach, skyfall: meta.skyfall }; try { resolveAct(u, a, t2, undefined); } finally { SCALE = 1; u.metaNow = meta; } }
      }
    }
    LD().shadeAfter(u, A, pDone); u.shadeNow = null; u.debtNow = 0;
    if (A.voltGain) LD().voltGain(u, A.voltGain);
    if ((fed || feast) && u.hp > 0) { const g = Math.min(u.max - u.hp, Math.round((fed + feast * (A.healPerFeared || 0)) * LD().healMult(u))); if (g > 0) u.hp += g; }
    if (A.consecrates && u.hp > 0) LD().sanctify(holyGround, u, [...aoeFootprint(u, A, tile || ctr).tiles].map(k => k.split(',').map(Number)).filter(([x, y]) => inb(x, y) && !rockAt(x, y)), A, A.consecrates, ++DSEQ);
    LD().coatStrike({ apply: applyFx, cancel: cancelCast }, u, A, [...landed], amb);
    let blinked = false;
    if (A.burst && u.leftHex) { const o = u.leftHex; u.leftHex = null; blinked = o.x !== u.x || o.y !== u.y; if (blinked) for (const f of standing().filter(f => f.team !== u.team && dist(f, o) <= 1)) elemStrike(u, f, A.burst, 'dark', 'rift_burst'); }
    if (A.shadeGain && u.hp > 0 && (A.burstMa ? blinked : pDone.some(p => p[1] > 0))) LD().shadeGain(u, A.shadeGain);
    { const lk = LD().linkOf(u); if (lk) {
      if ((A.linkShare || A.linkMend) && tot > 0) { const g = Math.min(lk.max - lk.hp, Math.round((A.linkShare ? drawn * A.linkShare : A.linkMend) * LD().healMult(lk))); if (g > 0) { lk.hp += g; if (TEL) { const c = cls(u), sa = abst(a); if (c && !u.owner) c.heal += g; if (sa) sa.heal += g; } } }
      if (A.linkMove) { const k = NEG.find(n => lk.st[n]), to = k && LD().rw.passTo(u, t, k); if (to) { LD().fearMove(lk, to, k); to.st[k] = lk.st[k]; lk.st[k] = CR.statuses[k].tick ? null : 0; } } } }
    if (A.stepAfter && u === active && u.hp > 0 && hits.length) u.freeStep = true;
    if (u === active) LD().flowStep(u, A);
    if (A.spendVerse) u.verse = 0;
    if (vanUsed && hits.length) u.vanStruck = true;
    if (A.spendAim) u.aim = 0;
    if (A.k === 'dmg') for (const k of LD().onceDmg()) if (u.st[k] > 0) u.st[k] = 0;
    if (A.drainAlly && tot > 0) {
      const al = alive().filter(f => f.team === u.team && f !== u && dist(f, u) <= 3 && f.hp < f.max).sort((x, y) => (y.max - y.hp) - (x.max - x.hp))[0];
      if (al) { const g = Math.min(al.max - al.hp, Math.round(drawn * A.drainAlly)); al.hp += g; if (TEL) { const c = cls(u); if (c) c.heal += g; } }
    }
    if (A.drain) { const pld = A.drainIfPulled && u.pulled && pDone.some(([h]) => u.pulled.has(h)); const dm = pld ? A.drainIfPulled : A.drainPerDebuff ? A.drain + A.drainPerDebuff * LD().selfDebuffs(u) : (bld && A.bloodied.drainMult || 1), h0 = u.hp; u.hp = Math.min(u.max, u.hp + Math.round(drawn * dm)); if (TEL && u.hp > h0) { const c = cls(u), s = abst(a); if (c && !u.owner) c.heal += u.hp - h0; if (s) s.heal += u.hp - h0; } }
    if (A.drainShield && tot > 0) u.st.shield += Math.round(drawn * (bld && A.bloodied.drainMult || 1));
    if (A.selfFx) applyFx(u, A.selfFx);
    if (A.orderAlly && u.hp > 0) { const al = LD().orderTarget(u, alive(), dist, A.orderAlly); if (al) applyFx(al, { orders: 1 }); }
    if (A.trample && u.hp > 0 && !over) trampleMove(u, A, aimed);
    if (A.banner && u.hp > 0) { LD().fieldDrop(banners, u); banners.push({ x: u.x, y: u.y, team: u.baseTeam, owner: u, turns: A.banner }); }
    if (u === active && hits.length && u.st.doc_skirmish > 0 && A.k === 'dmg') u.freeStep = true;
    if (u === active && A.leap && u.hp > 0 && hits.length) u.freeStep = { leap: A.leap };   // Hit and Fade
    for (const [h] of hits) if (h.riposte === u) { h.riposte = null; if (h.team !== u.team || u.st.confused > 0) riposte(h, u); }
    syncField();
    checkEnd();
  }
  function reactStrike(w, t) {   // Pile On, Follow Through: a strike out of turn with the basic Attack
    if (over || t.hp <= 0 || w.hp <= 0 || w === active || !LD().canRiposte(w, t) || blockReason(w, w.attackId) || hidden(t, w)) return;
    const A = LD().resolve(w, AB[w.attackId]); if (!canHit(w, A, w, t) || (A.throwAside && dist(w, t) > 1)) return;
    const keep = CUR, flk = FLK; if (groundTargeted(A)) resolveAct(w, w.attackId, null, { x: t.x, y: t.y }); else resolveAct(w, w.attackId, t, undefined); CUR = keep; FLK = flk;
  }
  const PVENV = {   // the battle, as the passive rules see it (LO.pv in loadout.js)
    units: () => alive(), dist: (a, b) => dist(a, b), ht: (x, y) => ht(x, y), round: () => ROUND(), active: () => active, cur: () => CUR, hidden: (t, v) => hidden(t, v), nbrs: (x, y) => nbrs(x, y), rand: () => Math.random(), say() {},
    apply: (t, fx, src) => { if (t.hp <= 0) return; const k = CUR; CUR = { u: src, a: (k && k.a) || null }; applyFx(t, fx); CUR = k; },
    heal: (t, n, src) => { const h = Math.min(t.max - t.hp, Math.round(n * LD().healMult(t))); if (h > 0) { t.hp += h; if (TEL && src) { const c = cls(src); if (c) c.heal += h; } } },
    shield: (t, n) => { t.st.shield += n; }, loss: (t, n, src) => directLoss(t, n, src), elem: (s, t, p, el, l) => elemStrike(s, t, p, el, l), strike: reactStrike, push: (t, from, n, src) => forcedMove(t, from, n, 'push', { src }), pull: (t, to, n, src) => forcedMove(t, to, n, 'pull', { src }), turn: () => TURN, strip: (t, n) => TA.stripBuffs(t, n),
    banners: () => banners, traps: () => traps, wilds: () => wilds, rains: () => rains, reach: (u, n) => reach(u, n), walk: (u, x, y, n) => moveTo(u, x, y, 0, n, false), leap: (u, x, y) => leapTo(u, x, y), pushPath: (t, from, n) => pushPath(t, from, n, 'push'), blocked: (u, k) => isBlocked(u, k), inRange: (u, A, x, y) => inRange(u, A, x, y),
    rushHex: (u, id, t) => { const e = (AB[id].triggers || []).flatMap(g => g.effects || []).find(e => e.type === 'teleport'); return e && (e.mode === 'towardTarget' || e.mode === 'behindTarget') ? TA.hexFor(u, e.mode, t, e.hexes) : null; },
    chain: r => { springChain(r, null); checkEnd(); }, free: (u, x, y) => freeHex(u, x, y) && !noStop(x, y),
    canAttack: (w, t) => { if (t.hp <= 0 || w.hp <= 0 || !LD().canRiposte(w, t) || blockReason(w, w.attackId) || hidden(t, w)) return false; const A = LD().resolve(w, AB[w.attackId]); return canHit(w, A, w, t) && !(A.throwAside && dist(w, t) > 1); },
    tiles: (A, u, aim) => SH.footprint(A, u, aim, inb), caught: (A, u, aim) => { const s = new Set(SH.footprint(A, u, aim, inb).map(p => p.join())); return alive().filter(m => s.has(m.x + ',' + m.y)); }, ap: n => { bonus += n; },
    tell() {}, strikeAs: (w, a, t) => { const k = CUR, f = FLK; CUR = { u: w, a }; resolveActM(w, a, t, undefined, null); CUR = k; FLK = f; checkEnd(); },
    rods: () => rods, toss: (t, x, y) => { t.x = x; t.y = y; FORCED = true; try { trapCheck(t); } finally { FORCED = false; } syncField(); checkEnd(); },
    corpses: () => corpses, totems: () => totems, storms: () => storms, rifts: () => rifts, walls: () => walls, inb: (x, y) => inb(x, y), rock: (x, y) => rockAt(x, y), pet: u => petOf(u),
    take: p => { units.splice(units.indexOf(p), 1); }, put: (p, x, y) => { p.x = x; p.y = y; units.push(p); syncField(); }, swap: (a, b) => { swapPlaces(a, b); trapCheck(a); trapCheck(b); syncField(); checkEnd(); }, songs: u => songsPlay(u),
    canHit: (w, A, t) => canHit(w, A, w, t), shape: (u, A, aim) => [...aoeFootprint(u, A, aim).tiles].map(k => k.split(',').map(Number)).filter(([x, y]) => inb(x, y) && !rockAt(x, y)),
    hit: (u, t, p, A, id) => { const k = CUR, f = FLK; CUR = { u, a: id }; FLK = false; const d = hurt(u, t, p, A, id); CUR = k; FLK = f; checkEnd(); return d; }, raise: (u, a, x, y) => { resolveSummon(u, a, x, y); syncField(); }, plant: (u, A, a, p) => { const w = u.walkTotem; plantTotem(u, A, a, p); u.walkTotem = w; return totems[totems.length - 1]; },
    ground: u => { const o = wilds.filter(w => w.x === u.x && w.y === u.y).map(w => w.kind); if (holyGround.some(g => g.x === u.x && g.y === u.y)) o.push('holy'); return o; },
    fields: () => holyGround.concat(wilds, wells, storms, walls, oils, rains)
  };
  function riposte(h, u) { // Parry strikes back with the basic Attack
    if (over || u.hp <= 0 || !LD().canRiposte(h, u) || blockReason(h, h.attackId)) return;
    const A = LD().resolve(h, AB[h.attackId]); if (!canHit(h, A, h, u)) return;
    const keep = CUR, flk = FLK; if (groundTargeted(A)) resolveAct(h, h.attackId, null, { x: u.x, y: u.y }); else resolveAct(h, h.attackId, u, undefined); CUR = keep; FLK = flk;
  }
  const syncField = () => { units.forEach(LD().empCheck); LD().syncDoctrines(units, banners, dist); };
  // Stormcaller: the Rod charges and the storms strike as their caster's turn starts.
  const SKY = { get rods() { return rods; }, get storms() { return storms; }, units: () => alive(), dist: (a, b) => dist(a, b), inb: (x, y) => inb(x, y) && !rockAt(x, y), get width() { return W; }, get height() { return H; }, rand: () => Math.random(),
    cast: (u, a) => { CUR = { u, a }; }, power: (u, a) => LD().base(u, LD().resolve(u, AB[a])), strike: (src, t, p, l) => elemStrike(src, t, p, 'electric', l), apply: (t, fx) => applyFx(t, fx), say() {}, bolt() {} };
  function skyTurn(u) { if (!rods.some(r => r.owner === u) && !storms.some(r => r.owner === u)) return; LD().skyTurn(SKY, u); CUR = null; checkEnd(); }
  function songsPlay(u) { // Songweaver: last turn's songs sound again, free
    if (!LD().nw.sounds(u)) return;
    for (const so of LD().songsDue(u)) {
      if (over || u.hp <= 0) break;
      const A = LD().encoreOf(AB[so.a], u, so); let tile = { x: so.x, y: so.y };
      if (A.followTarget) { if (!so.t || so.t.hp <= 0) continue; tile = { x: so.t.x, y: so.t.y }; }
      if (A.self) tile = { x: u.x, y: u.y };
      resolveAct(u, so.a, null, tile, A);
    }
    u.poet = 0;
    CUR = null;
  }
  const WILD = { get wilds() { return wilds; }, get turn() { return TURN; }, apply: (t, fx, o, ab) => { const keep = CUR; CUR = { u: o, a: ab }; applyFx(t, fx); CUR = keep; }, strike: (o, t, p, el, l) => elemStrike(o, t, p, el, l), shield: (t, n) => { t.st.shield += n; }, say() {} };
  function raiseWall(u, A, aim) { // Phalanx Wall: a line that stops the other side's movement
    LD().fieldDrop(walls, u);
    for (const k of aoeFootprint(u, A, aim).tiles) { const [x, y] = k.split(',').map(Number); if (!inb(x, y) || rockAt(x, y)) continue; const o = at(x, y); if (o && (o.team !== u.team || o.totem)) continue; walls.push({ x, y, team: u.baseTeam, owner: u, turns: A.wall }); }
  }
  function zoneCheck(m) { let held = false; // Zone of Control: every enemy zone the mover is about to step out of answers with a basic Attack
    for (const z of LD().zoneStrikers(m, { x: m.x, y: m.y }, alive(), dist, walls, ROUND())) {
      if (m.hp <= 0 || over) break;
      LD().zoneMark(z, m, ROUND());
      const keep = CUR, A = LD().resolve(z, AB[z.attackId]), h0 = m.hp + (m.st.shield || 0);
      if (groundTargeted(A)) resolveAct(z, z.attackId, null, { x: m.x, y: m.y }); else resolveAct(z, z.attackId, m, undefined);
      CUR = keep; if (z.st.lockdown > 0 && m.hp + (m.st.shield || 0) < h0) held = true;
    }
    return held || m.hp <= 0 || over;
  }
  function dashCells(u, A, aim) { // the tiles of a charge line that can be walked, in order; a lightning dash never goes off a ledge
    const line = SH.footprint(A, u, aim, inb).map(([x, y]) => ({ x, y })).sort((a, b) => dist(u, a) - dist(u, b));
    let prev = { x: u.x, y: u.y }; const path = [];
    for (const c of line) { if (rockAt(c.x, c.y) || !LD().fearOk(LD().fearOf(u), u, c.x, c.y, dist) || LD().wallBlocks(walls, c.x, c.y, u.team) || !TER.canStep(prev.x, prev.y, c.x, c.y, jumpOf(u)) || (A.dashLine && ht(prev.x, prev.y) - ht(c.x, c.y) > jumpOf(u))) break; path.push(c); prev = c; }
    return path;
  }
  // Stopped part way on a hex it was only passing over: back along the way it came, else the nearest free hex (index.html standClear)
  function standClear(u, trail) {
    if (!u || u.hp <= 0 || !(standing().some(o => o !== u && o.x === u.x && o.y === u.y) || bodyAt(u.x, u.y))) return;
    const ok = ([x, y]) => freeHex(u, x, y) && !noStop(x, y); let to = (trail || []).slice().reverse().find(ok);
    if (!to) { const seen = new Set([u.x + ',' + u.y]); let ring = [[u.x, u.y]]; while (ring.length && !to) { const nx = []; for (const [x, y] of ring) for (const c of nbrs(x, y)) if (inb(...c) && !seen.has(c + '')) { seen.add(c + ''); nx.push(c); } to = nx.find(ok); ring = nx; } }
    if (to) { u.x = to[0]; u.y = to[1]; }
  }
  function trampleMove(u, A, aim) { // Overrun, Bolt Rush: charge down the struck line to the furthest open tile
    const path = dashCells(u, A, aim); let dest = 0; path.forEach((c, i) => { if (!at(c.x, c.y) && !noStop(c.x, c.y)) dest = i + 1; });
    if (!dest || isBlocked(u, 'dash')) return;
    const cut = LD().nw.rushCut(u, path.slice(0, dest), (x, y) => !at(x, y) && !noStop(x, y)); if (cut) dest = cut.n;   // None Shall Pass
    const way = [[u.x, u.y]]; for (const c of path.slice(0, dest)) { if (zoneCheck(u)) { standClear(u, way); return; } u.x = c.x; u.y = c.y; way.push([c.x, c.y]); }
    u.movedAny = true; u.aim = 0; trapCheck(u);
  }
  function plantTotem(u, A, a, tile) { // a solid object: it fills its hex, takes blows, and casts its aura
    if (!tile || at(tile.x, tile.y)) return;
    const t = createUnit('skeleton', u.baseTeam, [tile.x, tile.y], 800 + totems.length, null, null, u.lvl), hp = Math.max(1, A.totemHp);
    Object.assign(t, { n: A.n, root: rootOf(u), totem: A.totem, owner: u, turns: CR.totems.turns, pulse: A.pulse || 0, hp, max: hp, armor: 0, bldArmor: 0, res: 0, bldRes: 0, elemRes: {}, immune: [], absorb: [], rangedReduce: 0, trig: {}, ab: [], mana: 0, manaMax: 0, shield: false, canGuard: false, pushImmune: true, meter: 0 });
    totems.push(t); LD().totemTrim(totems, u); u.walkTotem = { kind: A.totem, pulse: A.pulse || 0, n: A.n };
  }
  const totemTileOk = (u, A, x, y) => inb(x, y) && !rockAt(x, y) && !at(x, y) && !noStop(x, y) && !LD().wallBlocks(walls, x, y, u.team) && inRange(u, A, x, y);
  function fieldTurn(u) { // start of a turn: what the ground and the totems around give or take
    CUR = null;
    LD().wildTurnStart(WILD, u); CUR = null; if (u.hp <= 0) return;
    LD().nw.ground(u); CUR = null; if (u.hp <= 0) return;
    const mine = LD().groundUnder(holyGround, u, true);
    if (mine) { const h = Math.min(u.max - u.hp, Math.round(mine.regen * LD().healMult(u))); if (h > 0) { u.hp += h; if (TEL) { const c = cls(mine.owner), s = abst('hallow'); if (c) c.heal += h; if (s) s.heal += h; } } }
    const foe = LD().groundUnder(holyGround, u, false); u.onHoly = !!foe; if (foe) { holyBurn(foe, u); if (foe.fx && u.hp > 0) { CUR = { u: foe.owner, a: 'consecrate' }; applyFx(u, foe.fx); CUR = null; } }
    if (u.hp <= 0) return;
    const w = LD().totemAura(totems, u, 'ward', true, dist); if (w) { const s = u.st.shield, v = Math.min(s + w.pulse, Math.max(s, w.pulse * CR.totems.shieldStacks)); if (v > s) { u.st.shield = v; if (TEL) { const c = cls(w.owner), as = abst('ward_totem'); if (c) c.shield = (c.shield || 0) + v - s; if (as) as.shield = (as.shield || 0) + v - s; } } }
    { const fl = LD().totemAura(totems, u, 'flame', false, dist); if (fl) { applyFx(u, { scorched: 2 }); if (fl.pulse > 0 && u.hp > 0) { elemStrike(fl.owner, u, fl.pulse, 'fire', 'flame_totem'); checkEnd(); } } }   // Flame Totem: Scorched, then its fire
  }
  function holyBurn(g, f) { const d = LD().holyDmg(g, f); if (TEL) { const c = cls(g.owner), s = abst('hallow'); if (c) c.dmg += Math.min(d, f.hp); if (s) s.dmg += Math.min(d, f.hp); } directLoss(f, d, g.owner); }
  function resolveRevive(u, a, x, y) {
    const A = LD().resolve(u, AB[a]), R = A.revive, c = LD().corpseAt(corpses, x, y), v = c && c.who;
    if (!v || v.team !== u.team || !(v.hp <= 0) || at(x, y)) return;
    corpses.splice(corpses.indexOf(c), 1);
    if (R.selfCost) u.hp = Math.max(1, u.hp - Math.round(u.hp * R.selfCost));
    if (R.maxLoss) v.max = Math.max(1, Math.round(v.max * (1 - R.maxLoss)));
    v.hp = Math.max(1, Math.min(v.max, Math.round(v.max * R.hp))); v.dead = false; v.x = x; v.y = y; v.cast = null; v.meter = 0; v.charge = 0; v.st = newSt();
    if (A.fx) applyFx(v, A.fx);
  }
  const soulBuild = (id, o) => { const p = LD().pv.shared(o, o.slotted); return p.length ? Object.assign(rollLoadout(id, JOBS[id]), { passives: p }) : undefined; };   // Shared Soul
  function resolveSummon(u, a, x, y) {
    if (AB[a].place) return LD().rw.place(u, LD().resolve(u, AB[a]), { x, y });
    if (AB[a].revive) return resolveRevive(u, a, x, y);
    const id = AB[a].summonId || 'skeleton';
    for (const s of LD().summonReplaces(units, u, AB[a])) { s.hp = 0; s.dead = true; }   // one pet per summoner; a Necromancer keeps two minions
    const s = createUnit(id, u.team, [x, y], 600 + units.length, null, null, u.lvl, undefined, soulBuild(id, u));   // a summon grows with its caller's level
    s.owner = u; s.minion = AB[a].minion || 0; s.follows = !!AB[a].follows; s.root = rootOf(u); s.meter = CR.summons.initialMeter; units.push(s);
  }

  // ------------------------------------------------------------------ traps
  const trapAt = (x, y) => traps.find(r => r.x === x && r.y === y);
  function trapTileOk(u, A, x, y) { return inb(x, y) && !rockAt(x, y) && (A.persist || (!at(x, y) && !trapAt(x, y))) && inRange(u, aimSpec(A), x, y); }
  const abOf = r => AB[r.a];
  function trapHit(A, a, own, f, mult = 1) {
    const keep = CUR; CUR = { u: own, a };
    if (LD().hasPower(A)) hurt(own, f, Math.max(1, Math.round(LD().base(own, A) * mult * (own.quarry === f && f.st.quarry > 0 ? 2 : 1))), A, a);
    if (f.hp > 0 && A.fx) applyFx(f, A.fx.dizzy && f === active ? Object.assign({}, A.fx, { dizzy: A.fx.dizzy + 1 }) : A.fx);
    CUR = keep;
  }
  // A chain trap has been stepped on: it springs, then every chain trap of its side in reach, each link harder than the last.
  function springChain(first, m) {
    const chain = LD().trapChain(first, traps, abOf, dist); chain.forEach(r => traps.splice(traps.indexOf(r), 1));
    let boost = 0;
    chain.forEach((r, n) => {
      const own = r.owner, A = LD().resolve(own, AB[r.a]), at0 = { x: r.x, y: r.y }, mult = LD().chainMult(n, boost); boost = A.boost || 0;
      const tiles = new Set(SH.footprint(A, own, at0, inb).map(([x, y]) => x + ',' + y)), foes = alive().filter(f => f.team !== r.team);
      let hit = alive().filter(f => tiles.has(f.x + ',' + f.y));
      if (A.snap) { const v = n === 0 && m ? m : foes.filter(f => dist(f, at0) <= A.snap).sort((p, q) => (q === own.quarry) - (p === own.quarry) || dist(p, at0) - dist(q, at0))[0]; hit = v && v.hp > 0 ? [v] : []; }
      for (const f of hit) if (f.hp > 0) trapHit(A, r.a, own, f, mult);
      if (A.oil) LD().oilLay(oils, [...tiles].map(k => k.split(',').map(Number)).filter(([x, y]) => inb(x, y) && !rockAt(x, y)), own, A);
      if (A.ignite) for (const o of oils.filter(o => o.team === r.team && tiles.has(o.x + ',' + o.y))) { const f = at(o.x, o.y); if (f) oilFlare(f); const i = oils.indexOf(o); if (i >= 0) oils.splice(i, 1); }
    });
  }
  function placeTrap(u, a, tile) {
    const A = LD().resolve(u, AB[a]); if (A.cd) u.cd[a] = A.cd;
    if (!tile || (!A.persist && (at(tile.x, tile.y) || trapAt(tile.x, tile.y)))) return;
    if (!A.chain) traps = traps.filter(r => !(r.owner === u && r.a === a));   // a lingering hazard is one per caster: a new cast moves it
    const tl = A.persist ? SH.footprint(A, u, tile, inb).filter(([x, y]) => !rockAt(x, y)) : [[tile.x, tile.y]];
    tl.forEach(([x, y]) => traps.push({ x, y, team: u.team, owner: u, a }));
    LD().trapTrim(traps, u, abOf);
    if (A.persist) { const set = new Set(tl.map(([x, y]) => x + ',' + y)); for (const f of alive().filter(f => f.team !== u.team && set.has(f.x + ',' + f.y))) trapHit(A, a, u, f); }
  }
  function trapCheck(m) { // true when the mover sprang a one-shot trap
    if (m.hp <= 0) return false; let stop = false, any = false;
    for (const r of LD().rw.rainOn(rains, m)) { const keep = CUR, flk = FLK; resolveAct(r.owner, r.a, m, undefined); CUR = keep; FLK = flk; if (m.hp <= 0) { checkEnd(); return true; } }   // Rain Mark
    LD().empCheck(m);
    { const keep = CUR; LD().wildEnter(WILD, m, FORCED); CUR = keep; if (m.hp <= 0) { checkEnd(); return true; } }
    { const hg = LD().groundUnder(holyGround.filter(g => !g.startOnly), m, false); if (!hg) m.onHoly = false; else if (!m.onHoly) { m.onHoly = true; holyBurn(hg, m); if (m.hp <= 0) { checkEnd(); return true; } } }
    for (const r of LD().pv.has(m, 'light_feet') ? [] : traps.filter(q => q.x === m.x && q.y === m.y && q.team !== m.team)) {
      if (!traps.includes(r) || m.hp <= 0) continue;
      const own = r.owner, A = LD().resolve(own, AB[r.a]); any = true;
      if (A.persist) { trapHit(A, r.a, own, m); continue; }
      if (A.chain) { stop = true; springChain(r, m); continue; }
      traps.splice(traps.indexOf(r), 1); stop = true;
      const tiles = new Set(SH.footprint(A, own, { x: r.x, y: r.y }, inb).map(([x, y]) => x + ',' + y));
      for (const f of alive().filter(f => tiles.has(f.x + ',' + f.y))) trapHit(A, r.a, own, f);
    }
    if (any) checkEnd();
    return stop;
  }
  function moveTriggers(mover) { // onEnemyMoveNear: every enemy of the mover may react (armed interrupts like Overwatch)
    for (const w of alive()) if (w !== mover && w.team !== mover.team && !LD().fears(w, mover)) { fire('onEnemyMoveNear', w, { subject: mover, attacker: mover }); if (mover.hp <= 0 || over) return true; }
    return false;
  }
  const riftFreeSpot = (u, x, y) => inb(x, y) && !rockAt(x, y) && !LD().wallBlocks(walls, x, y, u.team) && !at(x, y) && !noStop(x, y);
  const riftLand = (u, x, y, entry) => { const r = rifts.find(q => q.x === x && q.y === y && q.team === u.baseTeam); return r ? LD().riftLanding(rifts, r, entry, (a, b) => riftFreeSpot(u, a, b), nbrs) : null; };
  function riftStep(u, entry) { const to = rifts.length && riftLand(u, u.x, u.y, entry); if (!to) return; const r = rifts.find(q => q.x === u.x && q.y === u.y && q.team === u.baseTeam); u.x = to[0]; u.y = to[1]; if (r && r.owner === u) LD().shadeGain(u, 1); trapCheck(u); syncField(); }
  function moveTo(u, x, y, mcost = moveCost(u), mvr = moveRange(u), std = true, jb = 0, aid = null) { // std=false for dash abilities
    const warp = std && !aid && LD().pv.warps(u), path = warp || aid && AB[aid] && AB[aid].freeLeap ? [[x, y]] : reach(u, mvr, jb).get(x + ',' + y); LD().lawMoved(u);
    spent += mcost; u.movedAny = true; if (!(aid && AB[aid].keepAim)) u.aim = 0; if (std) { u.hasMovedThisTurn = true; if (TEL) { const c = cls(u); if (c && !u.owner) c.moveAp += mcost; } }
    const way = [[u.x, u.y]]; let ent = null; for (const [px, py] of path) { if (!warp && zoneCheck(u) || LD().rw.warn(u, { x: px, y: py })) break; ent = [u.x, u.y]; u.x = px; u.y = py; way.push([px, py]); if (u === active) u.hexMoved = (u.hexMoved || 0) + (warp ? dist({ x: ent[0], y: ent[1] }, u) : 1); if (warp && LD().pv.has(u, 'afterimage')) u.afterimg = true; if (trapCheck(u) || !warp && LD().nw.halt(u, ent) || moveTriggers(u) || over) break; }
    if (!over) standClear(u, way);
    if (u.hp > 0 && !over) riftStep(u, ent);
    if (u.hp > 0 && !over) fire('onMove', u, { byOwner: true });
    syncField(); checkEnd();
  }

  // ------------------------------------------------------------------ the AI (index.html aiStep / aiConfused)
  // The AI's decisions are shared with the game in data/ai.js (design/ai_tactics.md); this engine supplies the board and runs each action at once.
  // Water, gates, hazards and big bodies are game-only, so their hooks are empty here.
  function leapTo(u, x, y) { if (u === active) u.hexMoved = (u.hexMoved || 0) + dist(u, { x, y }); u.x = x; u.y = y; u.movedAny = true; u.aim = 0; trapCheck(u); syncField(); checkEnd(); }
  function aiStep(u) { return window.GAME_AI.step(aiEnv(), u); }
  function aiEnv() {
    return { AB, CR, H, NEG, ROUND, SH, TURN, W, abBonus, abMult, abPct, act, aiConfused, aimSpec, alive, aoeFootprint, areaUnits, at, blockReason, canHit, corpseAims, corpses, cost, dashCells, dist, effP, enchantOfCast, flank, groundTargeted, hidden, holyGround, ht, inRange, inb, isBlocked, jumpOf, leapMap, left, lofBlock, manaCost, moveCost, moveTo, nbrs, noStop, noteAbility, petOf, pushPath, reach: (u, ...a) => a.length ? reach(u, ...a) : moveMap(u), reviveSpots, riftTileOk, rifts, rockAt, rods, shareAt, slipMap, sp, standing, stepMap, storms, summon, summonTiles, targets, totemTileOk, totems, trapTileOk, traps, units, walls, wells, wilds,
      EFX: window.GAME_EFFECTS, LO: LD(), TR: TR(), AI_OWN: 1.5, GATE: null, mayWait: true, HZ: null, gateShut: () => false, byWinch: () => false, openGateBy: () => {}, hzRisk: () => 0, wet: () => 0, under: () => false, shoreSteps: () => new Map(),
      covers: (f, x, y) => f.x === x && f.y === y, onTiles: (f, tiles) => tiles.has(f.x + ',' + f.y), canStep: (...a) => TER.canStep(...a),
      walkDist: (u, foes) => { const pd = walkMap(foes, jumpOf(u), u.team); return (x, y) => inb(x, y) ? pd[y * W + x] : -1; }, reachSafe: u => moveMap(u),
      seq: (x, f) => f(x), trace: window.AI_TRACE || null,
      leapTo };
  }
  // Confused: acts on its own against the nearest unit of EITHER team (lowest HP breaks ties); otherwise walks toward it.
  function aiConfused(u, L) {
    const others = alive().filter(f => f !== u && !hidden(f));
    if (!others.length) return false;
    const nearest = (x, y) => others.map(f => ({ f, d: dist({ x, y }, f) })).sort((a, b) => a.d - b.d || a.f.hp - b.f.hp)[0];
    const n0 = nearest(u.x, u.y);
    // random skill on a random unit of EITHER team: attacks, heals and buffs all roll
    const opts = u.ab.filter(a => ['dmg', 'debuff', 'heal', 'buff'].includes(AB[a].k) && !AB[a].corpse && cost(u, a) <= L && !(AB[a].ct > 0 && u.cast) && !(u.cd[a] > 0) && !blockReason(u, a));
    const plays = [];
    for (const a of opts) {
      const A = LD().resolve(u, AB[a]);
      const pool = alive().filter(t => !LD().fears(u, t) && (A.k === 'heal' || A.k === 'buff' || t !== u) && !(A.swap && t === u) && (t === u || !hidden(t)) && inRange(u, A, t.x, t.y) && !(A.minR && dist(u, t) < A.minR));
      if (pool.length) plays.push([a, pool]);
    }
    if (plays.length) { const [a, pool] = plays[Math.floor(Math.random() * plays.length)]; act(u, a, pool[Math.floor(Math.random() * pool.length)]); return true; }
    if (L >= moveCost(u) && !isBlocked(u, 'move') && !(CR.movement.standardMoveOncePerTurn && u.hasMovedThisTurn)) {
      let best = null, bd = n0.d;
      for (const k of moveMap(u).keys()) { const [x, y] = k.split(',').map(Number), d = dist({ x, y }, n0.f); if (d < bd) { bd = d; best = [x, y]; } }
      if (best) { moveTo(u, best[0], best[1]); return true; }
    }
    return false;
  }

  // ------------------------------------------------------------------ turn order and the battle loop (index.html advance / nextTurn / endTurn)
  const evSort = (a, b) => (Math.abs(a.t - b.t) > 1e-9 ? a.t - b.t : 0) || a.p - b.p || a.team - b.team;
  function warderTiles(u) { const tiles = [{ x: u.x, y: u.y }]; if (!isBlocked(u, 'move')) for (const k of moveMap(u).keys()) { const [x, y] = k.split(',').map(Number); tiles.push({ x, y }); } return tiles; }
  function warderFlankAt(u) { return (p, f) => { const x = u.x, y = u.y; u.x = p.x; u.y = p.y; const v = flank(u, f); u.x = x; u.y = y; return v; }; }
  function orderNow(o, pt, order) {   // Beastlord orders: the Warder acts at once (index.html orderNow)
    const foes = alive().filter(f => f.team !== pt.team && !hidden(f, pt) && !LD().fears(pt, f));
    const r = LD().orderNow({ owner: o, foes, tiles: warderTiles(pt), dist, flankAt: warderFlankAt(pt) }, pt, order);
    pt.x = r.x; pt.y = r.y; syncField();
    if (r.shield > 0) pt.st.shield = (pt.st.shield || 0) + r.shield;
    if (r.bite && r.bite.hp > 0 && pt.hp > 0) { if (hurt(pt, r.bite, r.bitePow, LD().resolve(pt, AB.spirit_bite), 'spirit_bite') > 0) biteHeal(o); checkEnd(); }
  }
  function warderTurn(u) {
    const o = u.owner, foes = alive().filter(f => f.team !== u.team && !hidden(f, u) && !LD().fears(u, f));
    const tiles = [{ x: u.x, y: u.y }]; if (!isBlocked(u, 'move')) for (const k of moveMap(u).keys()) { const [x, y] = k.split(',').map(Number); tiles.push({ x, y }); }
    const P = o && LD().warderPlan({ owner: o, foes, tiles, dist, flankAt: (p, f) => { const x = u.x, y = u.y; u.x = p.x; u.y = p.y; const v = flank(u, f); u.x = x; u.y = y; return v; } }, u); if (!P) return;
    if (P.x !== u.x || P.y !== u.y) moveTo(u, P.x, P.y);
    const A = u.hp > 0 && !over && LD().resolve(u, AB.spirit_bite), t = P.t;
    if (A && t && t.hp > 0 && inRange(u, A, t.x, t.y) && cost(u, 'spirit_bite') <= left() && !blockReason(u, 'spirit_bite')) act(u, 'spirit_bite', t);
  }
  function advance() {
    for (let i = 0; i < 200; i++) {
      const evs = [];
      for (const u of alive()) {
        if (u.follows) continue; // the Warder acts right after its master
        const own = LD().nw.owed(u), at1 = own ? 0 : Math.max(0, (CR.turn.meterThreshold - u.meter) / sp(u));   // Not Yet: a turn at once
        evs.push({ t: at1, p: own ? -1 : 1, team: u.team === 'P' ? 0 : 1, u });
        if (u.cast) evs.push({ t: Math.max(0, (u.cast.need - u.cast.meter) / sp(u)), p: 0, team: 0, u, cast: true });
      }
      if (!evs.length) return null;
      evs.sort(evSort); const e = evs[0];
      alive().forEach(u => { const d = e.t * sp(u); u.meter += d; if (u.cast) u.cast.meter += d; });
      if (!e.cast) return e.u;
      resolveCast(e.u);
      if (over) return null;
    }
    return null;
  }
  function checkEnd() {
    if (over) return;
    const p = alive().some(u => u.baseTeam === 'P'), e = alive().some(u => u.baseTeam === 'E');
    if (!p) { over = true; winner = 'E'; } else if (!e) { over = true; winner = 'P'; }
  }
  // Starts the next turn. Returns false when the unit died or the battle ended before it could act.
  function beginTurn(best) {
    TURN++; best.nTurn = (best.nTurn || 0) + 1; active = best; if (best.baseTeam === 'P' && !best.follows) PT++;
    active.team = active.baseTeam; active.guard = false; active.hasMovedThisTurn = false; active.movedAny = false; active.usedSkill = false; active.riposte = null; for (const k in CR.statuses) if (CR.statuses[k].clearsAtTurnStart) active.st[k] = 0; LD().stanceTurnStart(active); active.tf = {}; active.usedAb = new Set(); active.armed = []; active.pulled = null;
    spent = 0; bonus = active.charge * CR.charge.bonusPointsPerCharge + (active.apBonus || 0) + LD().pv.turnStart(active); { const L0 = LD().ledgerTurn(active); bonus += L0.bonus; spent = Math.min(L0.owed, ppt() + bonus); }   // the Reckoner's loans
    active.killRefunded = false; active.freeStep = false; active.blinked = false; LD().fieldTick(rains, active); LD().fieldTick(wilds, active); LD().wildSpread(wilds, active, nbrs); LD().fieldTick(walls, active); LD().fieldTick(banners, active); LD().fieldTick(oils, active); LD().fieldTick(totems, active); LD().fieldTick(holyGround, active); LD().fieldTick(wells, active); LD().riftTick(rifts, active); LD().corpseTick(corpses, ROUND()); syncField();
    if (TEL) { const c = cls(active); if (c && !active.owner) c.turns++; for (const id of active.ab) if (abst(id) && !active.owner) abst(id).avail++; }
    if (active.st.charm > 0) active.team = active.baseTeam === 'P' ? 'E' : 'P';
    for (const k of TICK) { // start of own turn: poison/bleed/burn hurt, regen heals (each stacked instance ticks on its own)
      const p = active.st[k]; if (!p) continue;
      const prev = active.hp, insts = LD().dotInsts(p).slice();
      if (CR.statuses[k].negative) {   // one total for all stacks, as in index.html; reports split it by stack
        const parts = insts.map(i => LD().dotDefence(active, k, i.d)), tick = LD().nw.cap(active, Math.max(Math.min(prev, parts.reduce((a, b) => a + b, 0)), prev - active.max));
        active.hp = Math.max(0, prev - tick);
        if (TEL) { let rest = tick; insts.forEach((i, n) => { const dealt = n === insts.length - 1 ? rest : Math.min(rest, parts[n]); rest -= dealt; const sc = i.sc && TEL.classStats[i.sc]; if (sc) { sc.dmg += dealt; sc.dot += dealt; } const as = abst(i.ab); if (as) as.dmg += dealt; }); const vc = cls(active); if (vc && !active.owner) vc.taken += tick; }
      } else {
        const want = Math.round(insts.reduce((a, i) => a + i.d, 0) * LD().healMult(active)), got = Math.min(want, active.max - active.hp);
        active.hp += got;
        if (TEL) { let rest = got; insts.forEach((i, n) => { const h = n === insts.length - 1 ? rest : Math.min(rest, i.d); rest -= h; const sc = i.sc && TEL.classStats[i.sc]; if (sc) sc.heal += h; const as = abst(i.ab); if (as) as.heal += h; }); }
      }
      if (LD().dotAdvance(p)) { active.st[k] = null; fire('onStatusExpired', active, { status: k }); }
    if (active.hp <= 0) { onDeath(active, null, insts[0].ab, insts[0].sc); break; }
      checkBloodied(active, prev);
    }
    if (active.hp > 0 && !over) fieldTurn(active);
    if (active.hp > 0 && !over) LD().debtInterest(active);   // Crimson Debt
    checkEnd();
    if (active.hp <= 0 || over) return false;
    if (!(active.st.empty_mind > 0)) active.mana = Math.min(active.manaMax, active.mana + active.manaRegen + LD().manaRegenBonus(active) + (LD().totemAura(totems, active, 'tide', true, dist) ? CR.totems.tideMana : 0)); // mana trickles back at the start of your turn
    if (!over && active.hp > 0) skyTurn(active);
    if (!over && active.hp > 0) songsPlay(active);
    fire('onTurnStart', active, {}); checkEnd();
    return !over;
  }
  function wellPull() { // Gravity Well: at the end of every unit's turn, each well drags the foes inside it toward its centre
    if (!wells.length) return;
    for (const w of wells.slice()) for (const f of LD().wellVictims(w, alive(), dist)) if (f.hp > 0) { CUR = null; forcedMove(f, { x: w.x, y: w.y, into: true }, CR.gravityWell.pull, 'pull', { src: w.owner }); }
    checkEnd();
  }
  function endTurn(skipped) {
    if (over) return;
    LD().nw.turnEnd(active);
    if (!skipped) LD().pv.turnEnd(active, left());
    if (!skipped) { fire('onTurnEnd', active, {}); checkEnd(); if (over) return; }
    const used = Math.min(bonus, Math.max(0, spent - ppt())); // bonus points are spent last
    active.charge = Math.max(0, active.charge - Math.ceil(used / CR.charge.bonusPointsPerCharge));
    const frozen = LD().cooldownsFrozen(active); active.freeStep = false;
    for (const k of DEC) if (active.st[k] > 0 && --active.st[k] <= 0) fire('onStatusExpired', active, { status: k });
    LD().pv.fade(active, DEC, k => fire('onStatusExpired', active, { status: k }));   // Serene Aura
    LD().wfTurnEnd(active);   // Witchfire fades
    if (!frozen) for (const k in active.cd) if (active.cd[k] > 0) active.cd[k]--;
    syncField();
    active.team = active.baseTeam; // charm only lasts through its own turn
    wellPull(); if (over) return;
    FOLLOW = units.find(s => s.owner === active && s.follows && s.hp > 0) || null;
    LD().flowReset(active); LD().linkCheck(alive(), active, dist);
    active.meter = -spent * CR.turn.meterPenaltyPerPointSpent + (active.meterBank || 0); active.meterBank = 0;
  }

  function pickBattlefield() {
    const maps = GAME_DATA.maps || {};
    const choice = document.getElementById('mapFilter') ? document.getElementById('mapFilter').value : 'rotate';
    const keys = Object.keys(maps).filter(k => !maps[k].placeOf); // a place layout counts once, not once per region colouring
    if (!keys.length) return { key: 'default', bf: CR.battlefield };
    if (maps[choice]) return { key: choice, bf: maps[choice] };
    const classic = ['classic_ridge', 'corner_ambush', 'twin_cliffs', 'king_spire', 'sunken_causeway'].filter(k => maps[k]);
    const pool = choice === 'classic' && classic.length ? classic : keys;
    const k = pool[Math.floor(Math.random() * pool.length)];
    return { key: k, bf: maps[k] };
  }

  function simulateBattle(partyP, partyE, telemetry) {
    LD().pv.reset(PVENV);
    initRules();
    const picked = pickBattlefield(), bf = picked.bf;
    LOFM = bf; HT = bf.heights.map(r => r.slice()); H = HT.length; W = HT[0].length;
    VOID = new Set((bf.voids || []).map(([x, y]) => x + ',' + y)); PROPS = bf.props || {};
    SLOPE = new Set(); for (const [x, y, h] of bf.slopes || []) { HT[y][x] = h; SLOPE.add(x + ',' + y); }
    EW = new Set(); for (const [ax, ay, bx, by] of bf.edgeWalls || []) { EW.add(ax + ',' + ay + '>' + bx + ',' + by); EW.add(bx + ',' + by + '>' + ax + ',' + ay); }
    ROCKS = new Set((bf.rocks || []).map(r => Array.isArray(r) ? r.join(',') : r).concat([...VOID])); // holes block like rocks, as in the game
    GEO = null;
    // Maps list spawn tiles per side; a bigger squad fills in the nearest free hexes.
    const fillSpawns = (list, n, other) => {
      const out = list.slice(0, n), taken = new Set(list.concat(other).map(q => q.join(',')));
      for (let r = 1; out.length < n && r < 8; r++)
        for (const base of list.slice())
          for (const q of nbrs(base[0], base[1]).filter(z => inb(z[0], z[1]) && !rockAt(z[0], z[1])))
            if (out.length < n && !taken.has(q.join(','))) { taken.add(q.join(',')); out.push(q); }
      return out;
    };
    const spawnsP = fillSpawns(bf.spawns.P, partyP.length, bf.spawns.E), spawnsE = fillSpawns(bf.spawns.E, partyE.length, bf.spawns.P);
    const pid = e => (typeof e === 'string' ? e : e.p), sid = e => (typeof e === 'string' ? null : e.s);   // a party entry is a class id or {p: primary, s: secondary}
    const lvEl = document.getElementById('unitLevel'), level = lvEl ? Math.max(1, parseInt(lvEl.value, 10) || 1) : 1;
    const own = (c, k, d) => (typeof c === 'object' && c[k]) || d;   // an entry may set its own level, gear tier or whole loadout: {p, s, level, tier, build: {gear, passives}}
    units = [['P', partyP, spawnsP], ['E', partyE, spawnsE]].flatMap(([t, party, at]) => party.map((c, i) => createUnit(pid(c), t, at[i], i, sid(c), null, own(c, 'level', level), own(c, 'tier'), own(c, 'build'))));
    lawOn();   // the Crier's laws: this battle
    traps = []; walls = []; banners = []; oils = []; totems = []; holyGround = []; wells = []; rifts = []; corpses = []; rods = []; storms = []; wilds = []; rains = []; FOLLOW = null; DSEQ = 0; PT = 0; NP = partyP.length; active = null; spent = 0; bonus = 0; TURN = 0; over = false; winner = null; CUR = null; EXO = 0;
    TEL = telemetry; BAT = { firstKill: null };
    // Optional sudden death (off by default: the game has none). window.SIM_FATIGUE = true adds damage and halves healing in very long fights.
    const fatStart = 40 + (partyP.length + partyE.length) * 4;
    FAT = window.SIM_FATIGUE ? () => TURN > fatStart ? { dmg: Math.floor((TURN - (fatStart - 10)) / 10), heal: 0.5 } : { dmg: 0, heal: 1 } : null;
    const maxTurns = 300 + (partyP.length + partyE.length) * 40;

    units.forEach(u => fire('onBattleStart', u, {}));
    checkEnd();
    while (!over && TURN < maxTurns) {
      const pet = FOLLOW && FOLLOW.hp > 0 ? FOLLOW : null; FOLLOW = null; const best = pet || advance();
      if (!best) break;
      const turnsBefore = TURN, cid = rootOf(best);
      if (!beginTurn(best)) continue;
      const c = TEL && !best.owner ? cls(best) : null;
      if (skipsTurn(best)) { if (c) { c.idleTurns++; c.why.stunned = (c.why.stunned || 0) + 1; } endTurn(true); continue; }   // stun: the unit loses its turn (no onTurnEnd triggers)
      best.aiWhy = null; const follower = best.follows && !(best.st.confused > 0); if (follower) warderTurn(best);
      for (let n = 0; n < CR.ai.maxActionsPerTurn && !over && !follower; n++) {
        if (best.hp <= 0) break;
        const did = aiStep(best);
        if (!did || best.hp <= 0) break;
      }
      if (c) { refAdd('turns', 1); if (best.hasMovedThisTurn) refAdd('moved', 1); if (best.usedSkill) refAdd('active', 1); }
      if (c && !best.usedSkill) { c.idleTurns++; const w = best.st.confused > 0 ? 'confused' : best.aiWhy || 'other'; c.why[w] = (c.why[w] || 0) + 1; }   // why the turn passed (design/ai_tactics.md)
      if (over) break;
      if (best.hp > 0) endTurn(); else best.team = best.baseTeam;   // a unit that died on its own turn just passes the turn on
    }
    if (TEL) for (const u of units) if (!u.owner && !u.totem && !u.obj) { const n = u.nTurn || 0, nc = Math.min(n, 20); refAdd('units', 1); refAdd('n', n); refAdd('nc', nc); refAdd('nc2', nc * nc); refAdd('maxHP', u.max); refAdd('pool', u.manaMax || 0); refAdd('stat', Math.max(u.pa || 0, u.ma || 0)); refAdd('spd', u.spd || 0); refAdd('mv', u.mv || 0); }
    const w = winner || 'Draw';
    const sv = w === 'Draw' ? [] : units.filter(u => u.baseTeam === w && u.hp > 0 && !u.owner);
    const maxSum = sv.reduce((a, u) => a + u.max, 0);
    if (telemetry) for (const u of units) if (u.hp > 0 && !u.owner) { const c = cls(u); if (c) c.survived++; }
    const res = { winner: w, turns: TURN, mapKey: picked.key, survivors: sv.length, hpPct: maxSum ? sv.reduce((a, u) => a + u.hp, 0) / maxSum : 0, firstKill: BAT.firstKill,
      loads: units.filter(u => !u.owner).map(u => ({ team: u.baseTeam, c: rootOf(u), gear: u.gearIds || {}, pas: u.passiveIds || [] })) };
    TEL = null;
    return res;
  }

  // click a column header to sort a .sortable table (numeric when the cells parse as numbers)
  function makeSortable(root) {
    root.querySelectorAll('table.sortable').forEach(tb => {
      const heads = tb.querySelectorAll('th');
      heads.forEach((th, ci) => {
        th.style.cursor = 'pointer';
        th.addEventListener('click', () => {
          const body = tb.tBodies[0], rows = Array.from(body.rows), dir = th.dataset.dir === 'desc' ? 'asc' : 'desc';
          heads.forEach(h => { delete h.dataset.dir; });
          th.dataset.dir = dir;
          const val = r => { const t = r.cells[ci].textContent.replace(/[%,]/g, '').trim(), n = parseFloat(t); return isNaN(n) ? t.toLowerCase() : n; };
          rows.sort((a, b) => { const x = val(a), y = val(b); const c = (typeof x === 'number' && typeof y === 'number') ? x - y : String(x).localeCompare(String(y)); return dir === 'desc' ? -c : c; });
          rows.forEach(r => body.appendChild(r));
        });
      });
    });
  }
  function toCsv(rows, cols) {
    const q = v => { const t = String(v === undefined || v === null ? '' : v); return /[",\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
    return cols.join(',') + '\n' + rows.map(r => cols.map(c => q(typeof r[c] === 'number' ? Math.round(r[c] * 1000) / 1000 : r[c])).join(',')).join('\n');
  }
  window.SIM_EXPORT = function (kind) {
    const L = window.SIM_LAST; if (!L) return;
    let text, name, type = 'text/csv';
    if (kind === 'classes') { text = toCsv(L.classes, Object.keys(L.classes[0])); name = 'sim-classes.csv'; }
    else if (kind === 'abilities') { text = toCsv(L.abilities, Object.keys(L.abilities[0])); name = 'sim-abilities.csv'; }
    else if (kind === 'loadouts') { const R = window.SIM_LOADOUTS || []; if (!R.length) return; text = toCsv(R, ['dim', 'label', 'cls', 'picks', 'wins', 'rate', 'ci']); name = 'sim-loadouts.csv'; }
    else if (kind === 'matchups') {
      const rows = []; Object.keys(L.matchups).forEach(a => Object.keys(L.matchups[a]).forEach(b => rows.push({ class: a, opponent: b, wins: L.matchups[a][b].w, meetings: L.matchups[a][b].n, winRate: L.matchups[a][b].w / L.matchups[a][b].n })));
      text = toCsv(rows, ['class', 'opponent', 'wins', 'meetings', 'winRate']); name = 'sim-matchups.csv';
    } else { text = JSON.stringify(L, null, 1); name = 'sim-results.json'; type = 'application/json'; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: type })); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 500);
  };
  function renderCompTable(title, colHeader, rows) {
    if (!rows.length) return '';
    return '<h2 style="font-size:1.05rem; margin:20px 0 8px; color:#f59e0b;">' + title + '</h2>' +
      '<table><thead><tr><th>' + colHeader + '</th><th>Picks</th><th>Avg Turns</th><th>Win Rate</th></tr></thead><tbody>' +
      rows.map(r => {
        const cls = r.rate >= 58 ? 'win-high' : (r.rate <= 42 ? 'win-low' : '');
        return '<tr><td><strong>' + r.label + '</strong></td><td>' + r.picks + '</td><td>' + r.avgTurns.toFixed(1) + '</td>' +
          '<td class="' + cls + '"><div class="bar-bg"><div class="bar-fill" style="width:' + Math.min(100, r.rate) + '%"></div></div>' +
          r.rate.toFixed(1) + '%</td></tr>';
      }).join('') + '</tbody></table>';
  }

  // The balance reference for the effect values from a run's telemetry (design/effect_values.md, step 2).
  // out: a turn in the fight (a skill used); outAll: any turn, walking up included.
  function refOf(telemetry) {
    const RF = telemetry.ref || {}, CSum = k => Object.values(telemetry.classStats).reduce((a, x) => a + (x[k] || 0), 0), turnsAll = Math.max(1, RF.turns || 0), dmgAll = CSum('dmg'), healAll = CSum('heal'), takenAll = CSum('taken'), hd = Math.max(1, RF.hitDmg || 0);
    return { out: (dmgAll + healAll) / Math.max(1, RF.active || 0), outAll: (dmgAll + healAll) / turnsAll, activeShare: (RF.active || 0) / turnsAll, dmgShare: dmgAll / Math.max(1, dmgAll + healAll), inc: takenAll / turnsAll, healIn: healAll / turnsAll, physShare: (RF.phys || 0) / hd,
      elemShare: REF_EL.reduce((a, e) => a + (RF['el_' + e] || 0), 0) / hd / REF_EL.length, elem: Object.fromEntries(REF_EL.map(e => [e, (RF['el_' + e] || 0) / hd])), rangedShare: (RF.ranged || 0) / hd, spellShare: (RF.spell || 0) / hd, weaponShare: (RF.weapon || 0) / hd,
      critChance: (RF.crits || 0) / Math.max(1, RF.hits || 0), castChance: (RF.castHits || 0) / Math.max(1, RF.hits || 0), moveNeed: (RF.moved || 0) / turnsAll, hitsPerTurn: (RF.weaponHits || 0) / turnsAll, adjAttacks: (RF.meleeHits || 0) / turnsAll,
      turnsLeft: RF.nc ? (RF.nc2 / RF.nc - 1) / 2 : 0,   // own turns still to come, from a turn picked at random (each unit's count capped at 20)
       turnsPerUnit: RF.units ? RF.n / RF.units : 0, manaValue: RF.mana ? dmgAll / RF.mana : 0, manaPerTurn: (RF.mana || 0) / turnsAll,
      maxHP: RF.units ? RF.maxHP / RF.units : 0, manaPool: RF.units ? RF.pool / RF.units : 0, stat: RF.units ? RF.stat / RF.units : 0, speed: RF.units ? RF.spd / RF.units : 0, mv: RF.units ? RF.mv / RF.units : 0 };
  }
  function freshTelemetry(pool) {
    const telemetry = { classStats: {}, abStats: {}, ref: {} };   // ref: the balance reference for the effect values (design/effect_values.md)
    pool.forEach(id => {
      telemetry.classStats[id] = { picks: 0, wins: 0, dmg: 0, heal: 0, turns: 0, idleTurns: 0, taken: 0, absorbed: 0, overheal: 0, kills: 0, deaths: 0, deathTurn: 0, firstBlood: 0, survived: 0, ap: 0, moveAp: 0, dot: 0, why: {} };
    });
    Object.keys(GAME_DATA.abilities || {}).forEach(abId => {
      telemetry.abStats[abId] = { casts: 0, dmg: 0, heal: 0, hits: 0, kills: 0, overkill: 0, overheal: 0, absorbed: 0, avail: 0 };
    });
    return telemetry;
  }
  const addInto = (to, from) => { for (const k in from) { const v = from[k]; if (typeof v === 'number') to[k] = (to[k] || 0) + v; else if (v && typeof v === 'object') addInto(to[k] || (to[k] = {}), v); } return to; };   // telemetry is all running totals

  // ------------------------------------------------------------------ helpers: one background worker per processor core
  // Each worker loads the same data files and this one, and plays the matches it is sent. Where workers cannot start (a page opened
  // straight from a file) the matches run on the page itself, as before. window.SIM_WORKERS sets the number (0 = none).
  const WORKER_SRC = `self.window = self; self.GAME_DATA = {}; let SET = {};
    self.document = { getElementById: id => id in SET ? { value: SET[id] } : null, querySelectorAll: () => [] };
    self.onmessage = e => { const m = e.data;
      try {
        if (m.scripts) { SET = m.settings; self.SIM_FATIGUE = m.fatigue; importScripts(...m.scripts); self.postMessage({ ready: true }); return; }
        const tel = SIM_API.freshTelemetry(m.pool), results = m.jobs.map(j => SIM_API.simulateBattle(j.pB, j.eB, tel));
        self.postMessage({ results, tel });
      } catch (err) { self.postMessage({ error: String(err && err.message || err) }); } };`;
  async function startCrew(most) {
    const asked = window.SIM_WORKERS !== undefined ? window.SIM_WORKERS : Math.min(8, (window.navigator && navigator.hardwareConcurrency) || 2);
    const n = Math.min(asked, most);
    if (!n || typeof Worker === 'undefined') return [];
    const settings = {};
    document.querySelectorAll('.controls input, .controls select').forEach(el => { if (el.id) settings[el.id] = el.value; });
    const scripts = Array.from(document.querySelectorAll('script[src]'), el => el.src);
    let url;
    try { url = URL.createObjectURL(new Blob([WORKER_SRC], { type: 'text/javascript' })); } catch (e) { return []; }
    const one = () => new Promise(done => {
      let w; try { w = new Worker(url); } catch (e) { return done(null); }
      const fail = () => { clearTimeout(timer); w.terminate(); done(null); }, timer = setTimeout(fail, 15000);
      w.onerror = fail;
      w.onmessage = e => { if (!e.data.ready) return fail(); clearTimeout(timer); done(w); };
      w.postMessage({ scripts, settings, fatigue: !!window.SIM_FATIGUE });
    });
    const crew = (await Promise.all(Array.from({ length: n }, one))).filter(Boolean);
    URL.revokeObjectURL(url);
    return crew;
  }
  const askWorker = (w, msg) => new Promise((done, fail) => {
    w.onerror = e => fail(new Error(e.message || 'a worker stopped'));
    w.onmessage = e => e.data.error ? fail(new Error(e.data.error)) : done(e.data);
    w.postMessage(msg);
  });

  window.SIM_API = { simulateBattle: simulateBattle, freshTelemetry: freshTelemetry, refOf: refOf };   // used by the workers and the tests
  // The run is cut into short slices so the page keeps answering taps (a phone would otherwise be frozen for minutes).
  let running = false, stopAsked = false;
  const lockControls = on => {
    document.querySelectorAll('.controls input, .controls select').forEach(e => { e.disabled = on; });   // a match reads some of these, so they stay put during a run
    const b = document.getElementById('runBtn'); if (b) { b.textContent = on ? 'Stop' : 'Run Sim'; b.disabled = false; }
  };
  window.runSimulation = async function() {
    if (running) { stopAsked = true; const b = document.getElementById('runBtn'); if (b) { b.textContent = 'Stopping…'; b.disabled = true; } return; }
    running = true; stopAsked = false;
    try { await runMatches(); }
    catch (e) { document.getElementById('summaryCards').innerHTML = '<div class="card" style="border:1px solid #ef4444; grid-column: 1 / -1;"><div class="lbl" style="color:#f87171;">The run failed</div><div style="font-size:0.85rem; margin-top:4px;">' + (e && e.message || e) + '</div></div>'; console.error(e); }
    finally { running = false; lockControls(false); }
  };
  async function runMatches() {
    const wanted = parseInt(document.getElementById('matchCount').value, 10) || 500;
    const filter = document.getElementById('tierFilter').value;
    const teamSize = Math.min(6, Math.max(1, parseInt(document.getElementById('teamSize') ? document.getElementById('teamSize').value : '3', 10) || 3));

    let pool = Object.keys(GAME_DATA.classes).filter(id => GAME_DATA.classes[id].selectable && !GAME_DATA.classes[id].comrade);
    if (filter === 'tier2') pool = pool.filter(id => !ENTRY_IDS.includes(id));
    if (filter === 'entry') pool = pool.filter(id => ENTRY_IDS.includes(id));

    const telemetry = freshTelemetry(pool);

    const compStats = {};
    const archStats = {};
    const recordTeam = (teamIds, won, turns) => {
      const sortedIds = teamIds.slice().sort();
      const compKey = sortedIds.join('+');
      if (!compStats[compKey]) {
        compStats[compKey] = {
          label: sortedIds.map(id => GAME_DATA.classes[id].name).join(' + '),
          picks: 0,
          wins: 0,
          turns: 0
        };
      }
      compStats[compKey].picks++;
      compStats[compKey].turns += turns;
      if (won) compStats[compKey].wins++;

      const roles = teamIds.map(id => GAME_DATA.classes[id].role).sort();
      const archKey = roles.join(' + ');
      if (!archStats[archKey]) archStats[archKey] = { label: archKey, picks: 0, wins: 0, turns: 0 };
      archStats[archKey].picks++;
      archStats[archKey].turns += turns;
      if (won) archStats[archKey].wins++;
    };

    const agg = { lens: [], side: { P: 0, E: 0 }, surv: 0, hp: 0, nw: 0, fk: 0, fkn: 0, maps: {}, vs: {} };
    let totalTurns = 0;
    let draws = 0;
    const drawsByMap = {};
    const pickTeam = () => Array.from({ length: teamSize }, () => pool.at(Math.floor(Math.random() * pool.length)));
    // Secondary class: 'random' gives every unit a random other class as its secondary (full access to its skills, no cost penalty by default)
    const secMode = document.getElementById('secMode') ? document.getElementById('secMode').value : 'none';
    const secPool = Object.keys(GAME_DATA.classes).filter(id => GAME_DATA.classes[id].selectable && !GAME_DATA.classes[id].comrade);
    const withSec = ids => secMode === 'random'
      ? ids.map(id => { const o = secPool.filter(x => x !== id); return { p: id, s: o.at(Math.floor(Math.random() * o.length)) }; })
      : ids;
    const buildModeNow = document.getElementById('buildMode') ? document.getElementById('buildMode').value : 'base';
    const trackLoads = buildModeNow === 'equipped' || buildModeNow === 'gear';
    const LS = {};   // loadout stats: 'dimension|label' -> { dim, label, cls, n, w }
    const lsAdd = (dim, label, won, cls) => { const k = dim + '|' + label + '|' + (cls || ''); const o = LS[k] || (LS[k] = { dim: dim, label: label, cls: cls || '', n: 0, w: 0 }); o.n++; if (won) o.w++; };
    const recordLoads = (loads, winner) => {
      const G = GAME_DATA.gear, ARM = ['none', 'light', 'medium', 'heavy'];
      for (const u of loads) {
        const won = u.team === winner, g = u.gear, mh = g.MainHand ? G[g.MainHand] : null, oh = g.OffHand ? G[g.OffHand] : null;
        const fam = mh ? mh.weapon.family : 'unarmed', hands = mh ? (mh.weapon.hands === 2 ? '2H' : '1H') : 'unarmed';
        const ohType = oh ? (oh.offType || 'off hand') : (mh && mh.weapon.hands === 2 ? 'none (2H weapon)' : 'none (empty)');
        const hw = g.Head ? G[g.Head].weight : 'none', bw = g.Body ? G[g.Body].weight : 'none';
        lsAdd('Weapon family', fam, won); lsAdd('Hands', hands + (hands === '1H' ? (oh ? ' + off hand' : ' + empty off hand') : ''), won);
        if (mh) lsAdd('Main hand item', mh.name, won);
        lsAdd('Off-hand type', ohType, won); if (oh) lsAdd('Off-hand item', oh.name, won);
        lsAdd('Body armor', bw, won); lsAdd('Head armor', hw, won);
        lsAdd('Armor set (head / body)', hw + ' / ' + bw, won);
        if (g.Accessory) lsAdd('Accessory', G[g.Accessory].name, won); else lsAdd('Accessory', 'none', won);
        for (const p of u.pas) lsAdd('Passive', GAME_DATA.passives[p] ? GAME_DATA.passives[p].name : p, won);
        lsAdd('Class x weapon family', GAME_DATA.classes[u.c].name + ' - ' + fam, won, u.c);
        lsAdd('Class x hands', GAME_DATA.classes[u.c].name + ' - ' + hands, won, u.c);
        lsAdd('Class x off-hand type', GAME_DATA.classes[u.c].name + ' - ' + ohType, won, u.c);
      }
    };
    const secStats = {}, pairStats = {};
    secPool.forEach(id => { secStats[id] = { picks: 0, wins: 0 }; });

    lockControls(true);
    const progress = n => { document.getElementById('summaryCards').innerHTML = '<div class="card" style="grid-column: 1 / -1;"><div class="val">' + n + ' / ' + wanted + '</div><div class="lbl">Matches run</div></div>'; };
    const breathe = () => new Promise(r => setTimeout(r, 0));
    progress(0); await breathe();
    let count = 0;   // matches finished (fewer than asked if stopped)
    const draw = () => { const pTeam = pickTeam(), eTeam = pickTeam(); return { pTeam, eTeam, pB: withSec(pTeam), eB: withSec(eTeam) }; };
    const record = ({ pTeam, eTeam, pB, eB }, res) => {
      pTeam.forEach(id => { telemetry.classStats[id].picks++; });
      eTeam.forEach(id => { telemetry.classStats[id].picks++; });
      if (secMode === 'random') {
        const mark = (builds, won) => builds.forEach(b => {
          secStats[b.s].picks++; if (won) secStats[b.s].wins++;
          const k = b.p + '|' + b.s; const pr = pairStats[k] || (pairStats[k] = { p: b.p, s: b.s, n: 0, w: 0 }); pr.n++; if (won) pr.w++;
        });
        if (res.winner !== 'Draw') { mark(pB, res.winner === 'P'); mark(eB, res.winner === 'E'); }
      }
      if (trackLoads && res.winner !== 'Draw') recordLoads(res.loads, res.winner);
      totalTurns += res.turns;
      agg.lens.push(res.turns);
      const mp = agg.maps[res.mapKey] || (agg.maps[res.mapKey] = { n: 0, p: 0, d: 0, turns: 0 });
      mp.n++; mp.turns += res.turns;
      if (res.firstKill != null) { agg.fk += res.firstKill; agg.fkn++; }
      if (res.winner === 'Draw') mp.d++;
      else {
        agg.side[res.winner]++; agg.surv += res.survivors; agg.hp += res.hpPct; agg.nw++;
        if (res.winner === 'P') mp.p++;
        const W = res.winner === 'P' ? pTeam : eTeam, Lz = res.winner === 'P' ? eTeam : pTeam;
        for (const a of new Set(W)) for (const b of new Set(Lz)) {
          (agg.vs[a] || (agg.vs[a] = {}))[b] = agg.vs[a][b] || { w: 0, n: 0 }; agg.vs[a][b].w++; agg.vs[a][b].n++;
          (agg.vs[b] || (agg.vs[b] = {}))[a] = agg.vs[b][a] || { w: 0, n: 0 }; agg.vs[b][a].n++;
        }
      }
      if (res.winner === 'Draw') {
        draws++;
        drawsByMap[res.mapKey] = (drawsByMap[res.mapKey] || 0) + 1;
      } else {
        const pWon = res.winner === 'P';
        const winTeam = pWon ? pTeam : eTeam;
        winTeam.forEach(id => { telemetry.classStats[id].wins++; });
        recordTeam(pTeam, pWon, res.turns);
        recordTeam(eTeam, !pWon, res.turns);
      }
      count++;
    };
    const began = Date.now(), crew = await startCrew(wanted);
    try {
      if (crew.length) {
        let sent = 0, shown = 0;
        await Promise.all(crew.map(async w => {
          let size = 2;   // grows or shrinks so a batch takes about a third of a second: quick to stop, little time lost in messages
          while (sent < wanted && !stopAsked) {
            const jobs = Array.from({ length: Math.min(size, wanted - sent) }, draw), t0 = Date.now();
            sent += jobs.length;
            const back = await askWorker(w, { pool, jobs });
            addInto(telemetry, back.tel);
            back.results.forEach((res, n) => record(jobs[n], res));
            size = Math.max(1, Math.min(200, Math.round(jobs.length * 330 / Math.max(20, Date.now() - t0))));
            if (Date.now() - shown > 100) { shown = Date.now(); progress(count); }
          }
        }));
      } else {
        let slice = Date.now();
        for (let i = 0; i < wanted && !stopAsked; i++) {
          if (Date.now() - slice > 50) { progress(count); await breathe(); slice = Date.now(); if (stopAsked) break; }
          const job = draw();
          record(job, simulateBattle(job.pB, job.eB, telemetry));
        }
      }
    } finally { crew.forEach(w => w.terminate()); }
    const took = (Date.now() - began) / 1000;
    if (!count) { document.getElementById('summaryCards').innerHTML = ''; return; }

    const drawSub = draws > 0
      ? Object.entries(drawsByMap).map(([k, v]) => k + ': ' + v).join(', ')
      : '0 timeouts across all maps';

    document.getElementById('summaryCards').innerHTML =
      '<div class="card"><div class="val">' + count + ' (' + teamSize + 'v' + teamSize + ')</div><div class="lbl">Matches Simulated</div></div>' +
      '<div class="card"><div class="val">' + took.toFixed(took < 10 ? 1 : 0) + ' s</div><div class="lbl">Run Time (' + (crew.length ? crew.length + (crew.length > 1 ? ' cores' : ' core') : 'on the page') + ')</div></div>' +
      '<div class="card"><div class="val">' + (document.getElementById('gearTier') ? 'Tier ' + document.getElementById('gearTier').value : 'Tier 1') + '</div><div class="lbl">Gear Tier</div></div>' +
      '<div class="card"><div class="val">' + (totalTurns / count).toFixed(1) + '</div><div class="lbl">Avg Turns / Match</div></div>' +
      '<div class="card"><div class="val" style="color:' + (draws > count * 0.02 ? '#f87171' : '#34d399') + '">' + draws + ' (' + ((draws / count) * 100).toFixed(1) + '%)</div><div class="lbl">Draws</div><div style="font-size:0.7rem;color:#9ca3af;margin-top:2px;">' + drawSub + '</div></div>' +
      '<div class="card"><div class="val">' + pool.length + '</div><div class="lbl">Classes Tested</div></div>';

    const classRows = pool.map(id => {
      const s = telemetry.classStats[id];
      const picks = s.picks || 1;
      const turns = s.turns || 1;
      const p = s.picks ? s.wins / s.picks : 0;
      return {
        id: id,
        name: GAME_DATA.classes[id].name,
        role: GAME_DATA.classes[id].role,
        picks: s.picks,
        rate: p * 100,
        ci: s.picks ? 1.96 * Math.sqrt(p * (1 - p) / s.picks) * 100 : 0,
        avgDmg: s.dmg / picks,
        avgHeal: s.heal / picks,
        avgTaken: s.taken / picks,
        avgAbs: s.absorbed / picks,
        avgOver: s.overheal / picks,
        kills: s.kills / picks,
        survive: (s.survived / picks) * 100,
        deathTurn: s.deaths ? s.deathTurn / s.deaths : 0,
        dmgPerAp: s.ap ? s.dmg / s.ap : 0,
        firstBlood: (s.firstBlood / picks) * 100,
        dotShare: s.dmg ? (s.dot / s.dmg) * 100 : 0,
        moveShare: (s.ap + s.moveAp) ? (s.moveAp / (s.ap + s.moveAp)) * 100 : 0,
        avgTurns: s.turns / picks,
        idlePct: (s.idleTurns / turns) * 100,
        idleWhy: Object.entries(s.why || {}).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, n]) => k + ' ' + Math.round(n / Math.max(1, s.idleTurns) * 100) + '%').join(', ')
      };
    }).sort((a, b) => b.rate - a.rate);

    const minCompSample = teamSize <= 2 ? (count >= 2000 ? 8 : 3) : (teamSize === 3 ? (count >= 2000 ? 4 : 2) : 2);
    const allComps = Object.values(compStats)
      .filter(t => t.picks >= minCompSample)
      .map(t => ({ label: t.label, picks: t.picks, avgTurns: t.turns / t.picks, rate: (t.wins / t.picks) * 100 }))
      .sort((a, b) => b.rate - a.rate);

    const topComps = allComps.slice(0, 10);
    const botComps = allComps.slice(-10).reverse();

    const minArchSample = teamSize <= 4 ? 5 : 3;
    const archRows = Object.values(archStats)
      .filter(a => a.picks >= minArchSample)
      .map(a => ({ label: a.label, picks: a.picks, avgTurns: a.turns / a.picks, rate: (a.wins / a.picks) * 100 }))
      .sort((a, b) => b.rate - a.rate);

    const owners = {};
    pool.forEach(cid => (GAME_DATA.classes[cid].ab || []).forEach(a => { (owners[a] = owners[a] || []).push(GAME_DATA.classes[cid].name); }));
    const abRows = Object.keys(GAME_DATA.abilities || {}).map(id => {
      const ab = GAME_DATA.abilities[id];
      const s = telemetry.abStats[id];
      return {
        id: id,
        name: ab.n,
        kind: ab.k,
        cost: ab.c,
        owners: (owners[id] || []).join(', '),
        casts: s.casts,
        perMatch: s.casts / count,
        useRate: s.avail ? s.casts / s.avail : 0,
        avgDmg: s.casts ? s.dmg / s.casts : 0,
        dmgPerAp: s.casts && ab.c ? s.dmg / (s.casts * ab.c) : 0,
        avgHeal: s.casts ? s.heal / s.casts : 0,
        hitsPerCast: s.casts ? s.hits / s.casts : 0,
        kills: s.kills,
        overkill: s.hits ? s.overkill / s.hits : 0,
        overheal: s.casts ? s.overheal / s.casts : 0,
        avail: s.avail
      };
    }).sort((a, b) => b.casts - a.casts);

    // ---- extra aggregates for the richer report
    const lens = agg.lens.slice().sort((a, b) => a - b);
    const median = lens.length ? lens[Math.floor(lens.length / 2)] : 0;
    const p90 = lens.length ? lens[Math.floor(lens.length * 0.9)] : 0;
    const bucket = 10, hist = {};
    lens.forEach(t => { const b = Math.floor(t / bucket) * bucket; hist[b] = (hist[b] || 0) + 1; });
    const histMax = Math.max(1, ...Object.values(hist));
    const decided = agg.side.P + agg.side.E;
    const extraCards =
      '<div class="card"><div class="val">' + (decided ? (agg.side.P / decided * 100).toFixed(1) : '0') + '%</div><div class="lbl">Side P Win Rate</div></div>' +
      '<div class="card"><div class="val">' + median + ' / ' + p90 + '</div><div class="lbl">Median / P90 Turns</div></div>' +
      '<div class="card"><div class="val">' + (agg.nw ? (agg.surv / agg.nw).toFixed(1) : '0') + ' · ' + (agg.nw ? (agg.hp / agg.nw * 100).toFixed(0) : '0') + '%</div><div class="lbl">Winner Survivors · HP Left</div></div>' +
      '<div class="card"><div class="val">' + (agg.fkn ? (agg.fk / agg.fkn).toFixed(1) : '-') + '</div><div class="lbl">Avg First-Kill Turn</div></div>';
    document.getElementById('summaryCards').insertAdjacentHTML('beforeend', extraCards);

    const T = (cls, v, d) => '<td class="' + cls + '">' + (v === null || v === undefined ? '' : (typeof v === 'number' ? v.toFixed(d === undefined ? 1 : d) : v)) + '</td>';
    const classTable =
      '<h2 style="font-size:1.05rem; margin:12px 0 8px; color:#f59e0b;">Class Win Rates &amp; Combat Telemetry (' + teamSize + 'v' + teamSize + ')</h2>' +
      '<div class="scroll"><table class="sortable"><thead><tr><th>Class</th><th>Role</th><th>Win Rate</th><th title="95% confidence half-width">±</th><th>Picks</th><th>Dmg/M</th><th>Taken/M</th><th title="Shield + intercept absorbed per match">Absorb/M</th><th>Heal+Shd/M</th><th title="Wasted healing per match">Overheal/M</th><th>Kills/M</th><th title="Share of picks still alive at the end">Survive %</th><th title="Average match turn when this class dies">Death Turn</th><th title="Damage per AP spent on skills">Dmg/AP</th><th title="Share of matches where this class got the first kill">1st Blood %</th><th title="Share of damage from damage-over-time">DoT %</th><th title="Share of AP spent walking">Move AP %</th><th>Turns/M</th><th>No-Skill %</th><th title="Why turns passed with no skill used (top three)">Why</th></tr></thead><tbody>' +
      classRows.map(r => {
        const cls = r.rate >= 56 ? 'win-high' : (r.rate <= 44 ? 'win-low' : '');
        const idleCls = r.idlePct >= 45 ? 'win-low' : '';
        return '<tr><td><strong>' + r.name + '</strong></td><td>' + r.role + '</td>' +
          '<td class="' + cls + '"><div class="bar-bg"><div class="bar-fill" style="width:' + Math.min(100, r.rate) + '%"></div></div>' + r.rate.toFixed(1) + '%</td>' +
          T('', r.ci) + T('', r.picks, 0) + T('', r.avgDmg) + T('', r.avgTaken) + T('', r.avgAbs) + T('', r.avgHeal) + T(r.avgOver > 4 ? 'win-low' : '', r.avgOver) +
          T('', r.kills, 2) + T('', r.survive, 0) + T('', r.deathTurn) + T('', r.dmgPerAp, 2) + T('', r.firstBlood, 0) + T('', r.dotShare, 0) + T('', r.moveShare, 0) + T('', r.avgTurns) +
          '<td class="' + idleCls + '">' + r.idlePct.toFixed(0) + '%</td><td style="white-space:nowrap">' + (r.idleWhy || '') + '</td></tr>';
      }).join('') + '</tbody></table></div>';

    // class vs class matchups
    const vsMin = Math.max(4, Math.round(count / 400));
    const cell = (a, b) => { const c = (agg.vs[a] || {})[b]; return c && c.n >= vsMin ? c : null; };
    const order = classRows.map(r => r.id);
    const heat = '<details><summary style="cursor:pointer;color:#f59e0b;margin:14px 0 6px;">Class vs Class Win-Rate Matrix (row beats column; cells need ' + vsMin + '+ meetings)</summary><div class="scroll"><table class="heat"><thead><tr><th></th>' +
      order.map(id => '<th title="' + GAME_DATA.classes[id].name + '">' + GAME_DATA.classes[id].name.slice(0, 4) + '</th>').join('') + '</tr></thead><tbody>' +
      order.map(a => '<tr><th>' + GAME_DATA.classes[a].name + '</th>' + order.map(b => {
        if (a === b) return '<td class="hx"></td>';
        const c = cell(a, b); if (!c) return '<td class="hx">·</td>';
        const r = c.w / c.n, h = Math.round(r * 120);
        return '<td style="background:hsl(' + h + ',55%,' + (28 + Math.abs(r - .5) * 18) + '%)" title="' + GAME_DATA.classes[a].name + ' vs ' + GAME_DATA.classes[b].name + ': ' + c.w + '/' + c.n + '">' + Math.round(r * 100) + '</td>';
      }).join('') + '</tr>').join('') + '</tbody></table></div></details>';
    const bw = order.map(a => {
      const list = order.filter(b => b !== a && cell(a, b)).map(b => ({ b: b, r: cell(a, b).w / cell(a, b).n, n: cell(a, b).n }));
      list.sort((x, y) => x.r - y.r);
      const nm = id => GAME_DATA.classes[id].name;
      const fmt = x => x ? nm(x.b) + ' (' + Math.round(x.r * 100) + '%)' : '-';
      return { name: nm(a), worst: list.slice(0, 3).map(fmt).join(', '), best: list.slice(-3).reverse().map(fmt).join(', ') };
    });
    const bwTable = '<h2 style="font-size:1.05rem; margin:20px 0 8px; color:#f59e0b;">Best &amp; Worst Matchups</h2><div class="scroll"><table><thead><tr><th>Class</th><th>Beats</th><th>Loses to</th></tr></thead><tbody>' +
      bw.map(r => '<tr><td><strong>' + r.name + '</strong></td><td style="text-align:left">' + r.best + '</td><td style="text-align:left">' + r.worst + '</td></tr>').join('') + '</tbody></table></div>';

    const histHtml = '<h2 style="font-size:1.05rem; margin:20px 0 8px; color:#f59e0b;">Match Length (turns)</h2><div class="hist">' +
      Object.keys(hist).map(Number).sort((a, b) => a - b).map(b => '<div class="hb"><div class="hbar" style="height:' + Math.round(hist[b] / histMax * 70) + 'px" title="' + hist[b] + ' matches"></div><span>' + b + '</span></div>').join('') + '</div>';
    const mapTable = '<h2 style="font-size:1.05rem; margin:20px 0 8px; color:#f59e0b;">By Map</h2><table><thead><tr><th>Map</th><th>Matches</th><th>Side P Win %</th><th>Draws</th><th>Avg Turns</th></tr></thead><tbody>' +
      Object.keys(agg.maps).map(k => { const m = agg.maps[k], dec = m.n - m.d; return '<tr><td><strong>' + k + '</strong></td><td>' + m.n + '</td><td>' + (dec ? (m.p / dec * 100).toFixed(1) : '-') + '%</td><td>' + m.d + '</td><td>' + (m.turns / m.n).toFixed(1) + '</td></tr>'; }).join('') + '</tbody></table>';

    const abTable =
      '<h2 style="font-size:1.05rem; margin:20px 0 8px; color:#f59e0b;">Ability Usage &amp; Output</h2>' +
      '<div class="scroll"><table class="sortable"><thead><tr><th>Ability</th><th>Owners</th><th>AP</th><th>Uses / Match</th><th title="Casts per turn taken by a unit that owns the ability. Under 0.03 = the AI almost never picks it">Casts / Owner Turn</th><th>Avg Dmg / Cast</th><th title="Damage per AP spent">Dmg/AP</th><th title="Targets damaged per cast">Hits / Cast</th><th>Avg Heal+Shd / Cast</th><th>Overheal / Cast</th><th>Kills</th><th title="Damage wasted beyond remaining HP, per hit">Overkill</th><th>Total Casts</th></tr></thead><tbody>' +
      abRows.map(a => {
        const zeroCls = a.casts === 0 ? 'win-low' : '';
        const rare = a.casts > 0 && a.useRate < 0.03 ? 'win-low' : '';
        return '<tr class="' + zeroCls + '"><td><strong>' + a.name + '</strong></td><td style="text-align:left;font-size:.72rem">' + a.owners + '</td><td>' + a.cost + '</td>' +
          T('', a.perMatch, 2) + T(rare, a.useRate, 2) + T('', a.avgDmg) + T('', a.dmgPerAp, 2) + T('', a.hitsPerCast, 2) + T('', a.avgHeal) + T('', a.overheal) + T('', a.kills, 0) + T('', a.overkill) + '<td>' + a.casts + '</td></tr>';
      }).join('') + '</tbody></table></div>';

    let secHtml = '';
    if (secMode === 'random') {
      const secRows = secPool.map(id => {
        const q = secStats[id], p = q.picks ? q.wins / q.picks : 0;
        return { id: id, name: GAME_DATA.classes[id].name, tier: GAME_DATA.classes[id].tier || 0, picks: q.picks, rate: p * 100, ci: q.picks ? 1.96 * Math.sqrt(p * (1 - p) / q.picks) * 100 : 0 };
      }).sort((a, b) => b.rate - a.rate);
      const tierMean = t => { const r = secRows.filter(x => x.tier === t && x.picks); return r.length ? r.reduce((n, x) => n + x.rate, 0) / r.length : 0; };
      const pairRows = Object.values(pairStats).filter(x => x.n >= 12).map(x => ({ p: x.p, s: x.s, n: x.n, rate: x.w / x.n * 100 })).sort((a, b) => b.rate - a.rate);
      const nm = id => GAME_DATA.classes[id].name;
      const pr = r => '<tr><td><strong>' + nm(r.p) + '</strong> + ' + nm(r.s) + '</td><td>' + r.n + '</td><td>' + r.rate.toFixed(0) + '%</td></tr>';
      secHtml = '<h2 style="font-size:1.05rem; margin:20px 0 8px; color:#f59e0b;">Secondary Kit Value (win rate of units carrying this class as their secondary)</h2>' +
        '<div class="sub">Tier means: entry ' + tierMean(1).toFixed(1) + '% · tier 2 ' + tierMean(2).toFixed(1) + '% · tier 3 ' + tierMean(3).toFixed(1) + '%</div>' +
        '<div class="scroll"><table class="sortable"><thead><tr><th>Secondary Class</th><th>Tier</th><th>Win Rate</th><th>±</th><th>Picks</th></tr></thead><tbody>' +
        secRows.map(r => '<tr><td><strong>' + r.name + '</strong></td><td>' + r.tier + '</td><td class="' + (r.rate >= 56 ? 'win-high' : (r.rate <= 44 ? 'win-low' : '')) + '">' + r.rate.toFixed(1) + '%</td><td>' + r.ci.toFixed(1) + '</td><td>' + r.picks + '</td></tr>').join('') + '</tbody></table></div>' +
        '<h2 style="font-size:1.05rem; margin:20px 0 8px; color:#f59e0b;">Strongest / Weakest Builds (primary + secondary, min 12 units; small samples)</h2>' +
        '<div class="scroll"><table><thead><tr><th>Build</th><th>Units</th><th>Win Rate</th></tr></thead><tbody>' + pairRows.slice(0, 10).map(pr).join('') + '<tr><td colspan="3" style="text-align:center">…</td></tr>' + pairRows.slice(-10).map(pr).join('') + '</tbody></table></div>';
      window.SIM_SECONDARY = { rows: secRows, pairs: Object.values(pairStats) };
    }
    let loadHtml = '';
    if (trackLoads) {
      const rows = Object.values(LS).map(o => { const p = o.n ? o.w / o.n : 0; return { dim: o.dim, label: o.label, cls: o.cls, picks: o.n, wins: o.w, rate: p * 100, ci: o.n ? 1.96 * Math.sqrt(p * (1 - p) / o.n) * 100 : 0 }; });
      window.SIM_LOADOUTS = rows;
      const dims = ['Weapon family', 'Hands', 'Off-hand type', 'Off-hand item', 'Main hand item', 'Body armor', 'Head armor', 'Armor set (head / body)', 'Accessory', 'Passive'];
      const big = ['Class x weapon family', 'Class x hands', 'Class x off-hand type'];
      const tbl = (r, withCls) => '<div class="scroll"><table class="sortable"><thead><tr><th>Loadout</th><th>Picks</th><th>Win Rate</th><th>±</th></tr></thead><tbody>' +
        r.map(x => '<tr><td><strong>' + x.label + '</strong></td><td>' + x.picks + '</td><td class="' + (x.rate >= 56 ? 'win-high' : (x.rate <= 44 ? 'win-low' : '')) + '">' + x.rate.toFixed(1) + '%</td><td>' + x.ci.toFixed(1) + '</td></tr>').join('') + '</tbody></table></div>';
      const H = '<h2 style="font-size:1.05rem; margin:20px 0 8px; color:#f59e0b;">';
      loadHtml = H + 'Loadout Win Rates (' + (buildModeNow === 'equipped' ? 'random gear + passives' : 'random gear') + '; each unit is a pick, empty slots allowed)</h2>' +
        '<div class="sub">Unit-level win rate by what the unit carried. Differences under the ± are noise. Mixed classes: compare within a class below.</div>' +
        dims.map(d => '<details open style="margin:6px 0"><summary style="cursor:pointer;color:#cbd5e1">' + d + '</summary>' + tbl(rows.filter(x => x.dim === d).sort((a, b) => b.rate - a.rate)) + '</details>').join('') +
        big.map(d => '<details style="margin:6px 0"><summary style="cursor:pointer;color:#cbd5e1">' + d + ' (per class)</summary>' + tbl(rows.filter(x => x.dim === d).sort((a, b) => a.label < b.label ? -1 : 1)) + '</details>').join('');
    }
    const buttons = '<div class="exports"><button onclick="SIM_EXPORT(\'classes\')">Download class CSV</button><button onclick="SIM_EXPORT(\'abilities\')">Download ability CSV</button><button onclick="SIM_EXPORT(\'matchups\')">Download matchup CSV</button>' + (trackLoads ? '<button onclick="SIM_EXPORT(\'loadouts\')">Download loadout CSV</button>' : '') + '<button onclick="SIM_EXPORT(\'json\')">Download all JSON</button></div>';

    const ref = refOf(telemetry);
    window.SIM_LAST = { ref, gearTier: document.getElementById('gearTier') ? +document.getElementById('gearTier').value : 1, secondary: secMode === 'random' ? secStats : null, count: count, teamSize: teamSize, classes: classRows, abilities: abRows, matchups: agg.vs, lens: lens, maps: agg.maps, side: agg.side };
    document.getElementById('resultsTable').innerHTML = buttons + classTable +
      renderCompTable('Role Archetype Synergy (' + teamSize + '-Unit Makeup)', 'Role Lineup', archRows) +
      renderCompTable('Top 10 Highest Win-Rate Squads (Min ' + minCompSample + ' Matches)', teamSize + '-Class Lineup', topComps) +
      renderCompTable('Bottom 10 Lowest Win-Rate Squads (Min ' + minCompSample + ' Matches)', teamSize + '-Class Lineup', botComps) +
      secHtml + loadHtml + heat + bwTable + histHtml + mapTable + abTable;
    makeSortable(document.getElementById('resultsTable'));
  }

  window.addEventListener('load', function() {
    const box = document.getElementById('summaryCards');
    if (!window.GAME_DATA || !GAME_DATA.classes || !GAME_DATA.abilities || !GAME_DATA.combatRules) {
      box.innerHTML = '<div class="card" style="border:1px solid #f59e0b; grid-column: 1 / -1;">' +
        '<div class="lbl" style="color:#fbbf24;">Missing Data Files</div>' +
        '<div style="font-size:0.85rem; margin-top:4px;">Check that data/combatRules.js, classes.js, and abilities.js loaded without syntax errors.</div></div>';
      return;
    }
    box.innerHTML = '<div class="card" style="grid-column: 1 / -1;"><div class="lbl">Choose your settings, then tap Run Sim</div></div>';
  });
})();
