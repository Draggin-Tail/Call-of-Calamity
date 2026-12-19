/* The player's wars (design/node_ownership_and_land.md, Phase 4d). Pure rules, no screens. Needs attacks.js, relations.js, unification.js and plots.js.
   - Ordering an attack: from rank 3, at a hall or the capital of your own faction, you can order an attack on a place held by a faction yours
     is at war with. It is an ordinary attack (the 3c and 3d rules: the warning, the muster, the defender's answer, the siege stages), launched
     from your faction's supplied place within marching reach that can gather the biggest army. No margin is needed: you chose it. One order at
     a time, and it does not use up your faction's own attacks or its wait between them. Step in at the place to fight a stage, or it is rolled.
   - The Hearthwatch: it never makes war, and no AI faction attacks it. From rank 4, at the same halls, you can move against it in council:
     war at once. It costs all your Hearthwatch goodwill, and standing with every faction that values mercy (your own too, if it does).
     An alliance with it breaks. After that only your orders attack its places; it never musters or strikes back.
   - The Hearthstone Priory is its capital (four stages, the last stand against Mother Agathe). Brimstone Chapel, in orc land, does not keep it
     safe. Taking the Priory ends the Hearthwatch: its places go to the taker, and four hidden refuges, one per old human area, come to light.
     They heal and shelter you like the chapels did, whatever you have done.
   - Capital gear: when a capital falls, its piece goes to you if you fought at its last stand (on either side) or ordered the attack.
     The items are in uniques.js (the plotters' leaders' pieces are first clears of their strongholds).
   A wiped-out faction's old capital becomes an ordinary place (three stages, like a castle): C.fallenCapitalSync, run on every sync.
   State: st.world.conquest ({ hearth: { day, by, faction } } once you moved against it; fell: { day, by }). Attacks carry `led` and `lastFought`. */
(function () {
  function go() {
    const C = window.GAME_CAMPAIGN, S = window.GAME_SAVE, D = window.GAME_DATA;
    if (!C || !S || !D || !C.ATTACK || !C.attackLaunch || !C.relDeclareWar || !C.UNION || !C.unionSync || !C.PLOT || !C.rumourSkip || !C.nodeServices || !C.applyEncounterResult || C.CONQUEST) return false;
    const HW = 'hearthwatch', PRIORY = 'hearthstone_priory';
    const K = C.CONQUEST = {
      leadRank: 3, motionRank: 4, motionRel: -0.95, mercyCost: 10,
      odds: { good: 0.6, even: 0.4 },
      freeStanding: 5,   // standing with your faction for bringing it unclaimed ground
      freeSquad: { name: 'Free folk', enemies: [{ primary: 'warrior', name: 'Free Spear' }, { primary: 'archer', name: 'Hedge Bowman' }, { primary: 'squire', name: 'Farm Hand' }] },
      assaultRel: -0.75, assaultStep: { levels: 1, men: 1 },   // a war started by your own attack; how much harder each later stage is
      gear: { crown: 'keep_wardens_plate', syndicate: 'gildhaven_key', synod: 'voldun_canon', broken_banner: 'outlaws_bell', hearthwatch: 'priory_hearthstone' },
      // one hidden refuge per old human area, a day from a quiet place
      refuges: [
        { id: 'refuge_mill_loft', name: 'The Mill Loft', parent: 'duskwater_mill', area: 'crownlands', d: [0.014, -0.012],
          desc: 'A loft over the mill-wheel, reached by a ladder the miller pulls up at night. A lamp in the window means there is room.' },
        { id: 'refuge_shepherds_hut', name: "The Shepherd's Hut", parent: 'ragged_fence', area: 'free_marches', d: [-0.014, 0.012],
          desc: 'A stone hut on the high grazing, with a fire laid and a pot on the hook. Whoever keeps it is never there when you arrive.' },
        { id: 'refuge_cask_cellar', name: 'The Cask Cellar', parent: 'cask_hollow', area: 'river_cities', d: [0.014, 0.012],
          desc: 'A cellar behind the empty casks, with straw beds and a lamp that is never let go out.' },
        { id: 'refuge_quiet_room', name: 'The Quiet Room', parent: 'pale_vigil', area: 'voldun', d: [-0.014, -0.012],
          desc: 'A back room in Pale Vigil, behind a door with no handle. The healer who kept it is gone. Someone else keeps it now.' }
      ]
    };
    const day = st => st.world.day, fname = f => (D.factions[f] && D.factions[f].name) || f, nm = id => C.NODES[id].name;
    const CS = st => st.world.conquest || (st.world.conquest = {});
    const sworn = st => (S.sworn ? S.sworn(st) : null);
    const rankIn = (st, f) => { const r = f && S.getRank ? S.getRank(st, f) : null; return r && !r.dormant ? r.rank : 0; };
    const isHall = (st, id, f) => { const n = C.NODES[id]; return !!n && C.ownerOf(st, id) === f && (n.type === 'capital' || !!n.seat); };
    const warFaction = f => !!f && f !== HW && C.REL.factions.includes(f);

    // ---- the Priory is the Hearthwatch's capital, until it falls (global data: synced per save) ----
    C.NODES[PRIORY].hearthSeat = true;
    C.hearthFallen = st => !!(C.fallen && C.fallen(st, HW));
    C.hearthSync = function (st) { const n = C.NODES[PRIORY]; if (st && C.hearthFallen(st)) { n.capital = null; n.formerCapital = true; } else { n.capital = HW; delete n.formerCapital; } };
    // a faction wiped out leaves an ordinary place behind (decided with the user in 4d): its old capital loses the mark, so whoever holds
    // it now can lose it like any castle. The union handles the absorbed factions; this handles the fallen. Global data, synced per save.
    C.fallenCapitalSync = function (st) {
      const fl = (st && st.world.fallen) || {};
      Object.keys(C.NODES).forEach(id => { const n = C.NODES[id], f = n.capital; if (f && fl[f] && !n.stronghold) { n.capital = null; n.formerCapital = true; } });
    };
    { const us0 = C.unionSync; C.unionSync = function (st) { const r = us0.apply(this, arguments); C.hearthSync(st); C.fallenCapitalSync(st); return r; }; }
    C.hearthSync(null);

    // ---- the refuges: hidden until the Hearthwatch falls ----
    K.refuges.forEach(R => {
      const par = C.NODES[R.parent]; if (!par || C.NODES[R.id]) return;
      C.NODES[R.id] = { name: R.name, region: par.region, area: R.area, type: 'poi', pos: [+(par.pos[0] + R.d[0]).toFixed(4), +(par.pos[1] + R.d[1]).toFixed(4)], desc: R.desc,
        hidden: true, refuge: true, owner: 'neutral', links: { [R.parent]: 1 } };
      par.links[R.id] = 1; if (C.EDGES) C.EDGES.push([R.parent, R.id, 1]);
    });
    const isRefuge = id => !!(C.NODES[id] && C.NODES[id].refuge);
    { const rs0 = C.rumourSkip; C.rumourSkip = (st, id) => isRefuge(id) || rs0(st, id); }   // never turned up by rumour: they come to light when the Priory falls
    // shelter: wherever the Hearthwatch holds, the refuges included
    C.sanctuaryAt = (st, id) => C.ownerOf(st, id) === HW;

    // ---- ordering an attack ----
    C.leadOk = function (st) {
      const f = sworn(st);
      if (!warFaction(f)) return { ok: false, reason: 'You serve no faction that makes war' };
      if (rankIn(st, f) < K.leadRank) return { ok: false, reason: 'Only an officer of rank ' + K.leadRank + ' or higher can order an attack' };
      if (!isHall(st, st.world.location, f)) return { ok: false, reason: 'Orders are given at a hall or the capital of the ' + fname(f) };
      if (C.attacks(st).some(a => a.led && a.by === f)) return { ok: false, busy: true, f, reason: 'Your last order is still under way' };
      return { ok: true, f };
    };
    const oddsWord = p => p >= K.odds.good ? 'good' : p >= K.odds.even ? 'even' : 'poor';
    C.leadOptions = function (st) {
      const ok = C.leadOk(st); if (!ok.ok) return [];
      const f = ok.f, foes = C.relEnemies(st, f).filter(g => !C.fallen(st, g) && !C.talking(st, f, g)); if (!foes.length) return [];
      const cut = new Set(C.supplyCut(st)), bz = C.attackBusy(st), best = {};
      for (const L of Object.keys(C.NODES)) {
        if (C.ownerOf(st, L) !== f || cut.has(L) || bz.has(L)) continue;
        const R = C.marchReach(st, f, L); let force = null;
        for (const T of Object.keys(R)) {
          const on = C.ownerOf(st, T); if (!foes.includes(on) || bz.has(T) || !C.attackTargetable(st, T, true)) continue;
          if (force === null) force = C.attackForce(st, f, L, bz, cut);
          const b = best[T]; if (!b || force > b.force || force === b.force && R[T] < b.dist) best[T] = { target: T, on, from: L, dist: R[T], force };
        }
      }
      return Object.values(best).map(o => { o.garrison = C.defendStrength(st, o.target); o.odds = o.force / (o.force + o.garrison); o.chance = oddsWord(o.odds); o.stages = C.siegeStages(o.target); return o; })
        .sort((a, b) => b.odds - a.odds || a.dist - b.dist || (a.target < b.target ? -1 : 1));
    };
    C.leadAttack = function (st, target) {
      const ok = C.leadOk(st); if (!ok.ok) return ok;
      const o = C.leadOptions(st).find(x => x.target === target); if (!o) return { ok: false, reason: 'Your faction cannot reach ' + (C.NODES[target] ? nm(target) : 'that place') + ' from here' };
      const a = C.attackLaunch(st, ok.f, o, false, true);
      return { ok: true, attack: a, text: 'Riders leave with your orders. The ' + fname(ok.f) + ' gathers at ' + nm(o.from) + ', and will be at ' + nm(o.target) + ' within a week.' };
    };

    // ---- attacking with your own party (user, 2026-12-05; design/war_news.md) ----
    // From rank 3, standing at a place of another war faction that a road joins to your faction's land, you can attack it yourself: no
    // warning and no army roll. At peace the attack starts the war (never against an ally or through a truce; the Hearthwatch only after the
    // motion). A siege is fought stage after stage, the party whole again each time and the defenders stronger. Losing, leaving, or letting
    // time pass gives the stages up. State: st.world.assault ({ n, at, f, on, stage, stages, day }).
    const pairKey = (a, b) => [a, b].sort().join('|');
    const borderFrom = (st, f, id) => C.supplyNeighbours(id).filter(y => C.ownerOf(st, y) === f).sort((a, b) => C.garrison(st, b) - C.garrison(st, a) || (a < b ? -1 : 1))[0] || null;
    // Unclaimed ground (user, 2026-12-05) is taken the same way: same rank, same border, no war and nobody else to offend.
    const FREE = 'neutral';
    // { show } when the place is one your faction could ever be attacked from; { ok } when you can do it now; otherwise the reason
    C.assaultOk = function (st, id) {
      const f = sworn(st), on = C.ownerOf(st, id);
      const free = on === FREE;
      if (!warFaction(f) || !C.NODES[id] || C.NODES[id].hidden || on === f || !(free || C.REL.factions.includes(on) && !C.fallen(st, on)) || !borderFrom(st, f, id)) return { ok: false, show: false, reason: 'Your faction has no way to attack that place' };
      const war = !free && C.relAtWar(st, f, on), base = { show: true, f, on, war, free, stages: C.siegeStages(id), from: borderFrom(st, f, id) };
      const no = reason => Object.assign(base, { ok: false, reason });
      if (rankIn(st, f) < K.leadRank) { const t = (S.RANK.ladders[f] || [])[K.leadRank - 1]; return no('You can lead an attack from the rank of ' + (t || 'a senior officer') + '.'); }
      if (!C.attackTargetable(st, id, true)) return no('A capital can be besieged only when its faction holds nothing else.');
      if (C.attackOn(st, id)) return no('An army is already on its way here.');
      if (war && C.talking(st, f, on)) return no('Envoys are talking terms. No new attacks while they do.');
      if (!war && !free) {
        if (on === HW) return no('Only a vote of your council can start a war on the Hearthwatch.');
        if (C.relAllyOf(st, f) === on) return no('The ' + fname(on) + ' are your allies.');
        if ((C.relState(st).truce[pairKey(f, on)] || 0) > day(st)) return no('The truce with the ' + fname(on) + ' still holds.');
      }
      if (st.world.location !== id) return no('Stand here with your party to attack it.');
      return Object.assign(base, { ok: true });
    };
    // the siege you have under way here, if it still stands
    C.assault = function (st) {
      const s = st.world.assault; if (!s) return null;
      if (st.world.location !== s.at || day(st) !== s.day || sworn(st) !== s.f || C.ownerOf(st, s.at) !== s.on || !(s.on === FREE || C.relAtWar(st, s.f, s.on)) || !borderFrom(st, s.f, s.at)) { delete st.world.assault; return null; }
      return s;
    };
    C.assaultQuit = st => { delete st.world.assault; };
    C.assaultStart = function (st, id) {
      const ok = C.assaultOk(st, id); if (!ok.ok) return ok;
      const going = C.assault(st); if (going) return { ok: true, assault: going, declared: false };
      if (!ok.war && !ok.free) {
        const before = C.alerts(st).slice();
        S.setRelation(st, ok.f, ok.on, Math.min(C.relValue(st, ok.f, ok.on), K.assaultRel), { both: true });
        C.relDeclareWar(st, ok.f, ok.on);
        const rs = C.relState(st); if (rs.pending && pairKey(rs.pending.faction, rs.pending.with) === pairKey(ok.f, ok.on)) rs.pending = null;
        C.clearAlerts(st, C.alerts(st).filter(n => !before.includes(n)));   // you started it: no need to be told
      }
      const w = st.world; w.assaultSeq = (w.assaultSeq || 0) + 1;
      w.assault = { n: w.assaultSeq, at: id, f: ok.f, on: ok.on, stage: 0, stages: ok.stages, day: day(st) };
      return { ok: true, assault: w.assault, declared: !ok.war && !ok.free };
    };
    // the fight for the stage you are at, built when asked for (not saved; the siege is). Later stages: a level higher and one more defender each.
    C.assaultEncounter = function (st) {
      const s = C.assault(st); if (!s) return null;
      const k = 'asl_' + s.n + '_' + s.stage; if (C.ENCOUNTERS[k] && C.ENCOUNTERS[k].siege === s) return k;
      Object.keys(C.ENCOUNTERS).forEach(x => { if (/^asl_/.test(x)) delete C.ENCOUNTERS[x]; });   // old stages (kept until now: the victory screen reads them)
      const id = s.at, T = nm(id), A = C.ATTACK, free = s.on === FREE, sq = free ? K.freeSquad : A.squads[s.on] || A.squads.crown;
      const lv = Math.max(1, Math.round(st.party.map(u => (st.roster.find(x => x.id === u) || {}).level || 1).reduce((x, y) => x + y, 0) / Math.max(1, st.party.length))) || 1;
      const last = s.stages === A.siege.stages.capital && s.stage === s.stages - 1;
      const rec = lv + s.stage * K.assaultStep.levels, map = C.siegeMap(id, s.stage, s.stages) || C.mapFor(st, C.NODES[id].region, id);
      let enemies = sq.enemies.map(e => Object.assign({}, e));
      if (last) enemies = [{ primary: 'warlord', name: A.leaders[s.on] || 'The Lord of ' + T }].concat(enemies);
      if (s.stage) {
        enemies = C.scaleEnemies({ map, rec }, { enemies, objective: last ? { type: 'leader', leader: 0 } : null }).slice();
        const cap = C.mapCap(map), more = s.stage * K.assaultStep.men;
        for (let i = 0; i < more && enemies.length < cap; i++) { const c = Object.assign({}, sq.enemies[i % sq.enemies.length]); delete c.name; enemies.push(c); }
      }
      const reward = { xp: Math.round((40 + 14 * rec) * 0.8 * (last ? 1.5 : 1)), gold: Math.round((15 + 6 * rec) * (last ? 1.5 : 1)) };
      const sn = C.stageName(s);
      const o = { id: 'attack', label: 'Attack ' + T, enemyFaction: free ? 'outlaws' : s.on, enemies, standing: free ? { [s.f]: K.freeStanding } : { [s.f]: A.standing, [s.on]: -A.standing }, reward };
      if (last) o.objective = { type: 'leader', leader: 0 };
      C.ENCOUNTERS[k] = { name: 'Your attack on ' + T + (sn ? ': ' + sn : ''), map, rec, assault: s.n, siege: s, once: false, options: [o], reward };
      return k;
    };
    function claim(st, id, f) {
      const from = borderFrom(st, f, id), g = from ? C.garrison(st, from) : 1, mv = Math.max(1, Math.ceil(g / 2));
      (st.world.nodes[id] = st.world.nodes[id] || {}).owner = f;
      const sp = C.supplyState(st); delete sp.iso[id]; delete sp.cut[id];
      C.setGarrison(st, id, mv); if (from) C.setGarrison(st, from, Math.max(1, g - mv));
      const r = C.attackState(st); (r.held = r.held || {})[id] = day(st); (r.heldBy = r.heldBy || {})[id] = f;   // newly taken, like any other capture
      C.relNews(st, nm(id) + ' now flies the colours of the ' + fname(f) + ', and you put them there.', 'attack', { at: id, quiet: true });
    }
    { const ae0 = C.applyEncounterResult; C.applyEncounterResult = function (st, encId, optionId, res) {
        const m = /^asl_(\d+)_(\d+)$/.exec(encId || ''), s = m && st.world.assault && st.world.assault.n === +m[1] && st.world.assault.stage === +m[2] ? Object.assign({}, st.world.assault) : null;
        const out = ae0.apply(this, arguments);
        if (!s || !out) return out;
        const won = !!(res && res.won && !res.draw);
        delete st.world.assault;
        if (C.ownerOf(st, s.at) !== s.on || !(s.on === FREE || C.relAtWar(st, s.f, s.on))) return out;
        if (s.on === FREE) {   // nobody to settle with: half the bordering garrison moves in
          if (won) claim(st, s.at, s.f);
          out.attack = { won, taken: won, target: s.at, by: s.f, on: FREE, direct: true }; return out; }   // the day's news overtook the fight
        const a = { n: 0, by: s.f, on: s.on, target: s.at, from: borderFrom(st, s.f, s.at) || s.at, stage: s.stage, stages: s.stages, led: true, direct: true,
          lastFought: s.stages === C.ATTACK.siege.stages.capital && s.stage === s.stages - 1 };
        out.attack = Object.assign(C.attackSettle(st, a, won ? 'attack' : 'hold'), { target: s.at, by: s.f, on: s.on, direct: true });
        if (won && !out.attack.taken) st.world.assault = Object.assign(s, { stage: a.stage, day: day(st) });
        return out; }; }

    // ---- moving against the Hearthwatch ----
    C.hearthMotionOk = function (st) {
      const f = sworn(st);
      if (C.hearthFallen(st)) return { ok: false, reason: 'The Hearthwatch is no more' };
      if (!warFaction(f)) return { ok: false, reason: 'You serve no faction that makes war' };
      if (rankIn(st, f) < K.motionRank) return { ok: false, reason: 'Only an officer of rank ' + K.motionRank + ' can bring that to the council' };
      if (!isHall(st, st.world.location, f)) return { ok: false, reason: 'The council meets at a hall or the capital of the ' + fname(f) };
      if (C.relAtWar(st, f, HW)) return { ok: false, reason: 'You are already at war with the Hearthwatch' };
      const rs = C.relState(st), k = [f, HW].sort().join('|'); if ((rs.truce[k] || 0) > day(st)) return { ok: false, reason: 'The truce with the Hearthwatch still holds' };
      return { ok: true, f, allied: C.relAllyOf(st, f) === HW };
    };
    // who will think less of you for it: every faction that values mercy, by how much it does
    C.hearthMotionCost = st => C.REL.factions.filter(g => g !== HW && !C.fallen(st, g) && ((C.IDEALS[g] || {}).mercy || 0) > 0);
    C.hearthMotion = function (st) {
      const ok = C.hearthMotionOk(st); if (!ok.ok) return ok; const f = ok.f;
      if (ok.allied) C.relBreakAlly(st, f, HW);
      S.setRelation(st, f, HW, K.motionRel, { both: true });
      C.relDeclareWar(st, f, HW);
      const rs = C.relState(st); if (rs.pending && (rs.pending.with === HW || rs.pending.faction === HW)) rs.pending = null;
      S.changeGoodwill(st, -1000, 'moved against the Hearthwatch');
      const hurt = C.hearthMotionCost(st);
      hurt.forEach(g => S.changeStanding(st, g, -K.mercyCost * C.IDEALS[g].mercy, { reason: 'moved against the Hearthwatch', ripple: false }));
      CS(st).hearth = { day: day(st), faction: f };
      C.relNews(st, 'Word goes round that it was put to the vote in the ' + fname(f) + '\'s council, and carried.', 'war', { quiet: true });
      return { ok: true, f, hurt, broke: !!ok.allied,
        text: 'Nobody speaks for a long time. Then the vote is taken, and it is yours. By morning the heralds are on the roads, and the lamps at the chapel doors are still lit.' };
    };

    // ---- the last stand and capital gear ----
    const lastStage = a => (a.stage || 0) === (a.stages || 1) - 1 && (a.stages || 1) === C.ATTACK.siege.stages.capital;
    { const ae0 = C.applyEncounterResult; C.applyEncounterResult = function (st, encId, optionId, res) {
        const m = /^atk_(\d+)$/.exec(encId || ''); if (m && res) { const a = C.attacks(st).find(x => x.n === +m[1]); if (a && lastStage(a)) a.lastFought = true; }   // won or lost, you were there
        return ae0.apply(this, arguments); }; }
    C.capitalGear = function (st, f, by, helped, a) {
      const id = K.gear[f]; if (!id || !D.gear[id]) return null;
      if (!(helped || (a && (a.led || a.lastFought)))) return null;
      const fl = st.world.flags = st.world.flags || {}; fl['capgear_' + f] = Math.max(1, day(st));
      if (C.checkUniques) C.checkUniques(st);
      return id;
    };

    // ---- the Hearthwatch falls ----
    C.afterFall = function (st, f, by, at) {
      C.fallenCapitalSync(st);
      if (f !== HW) return null;
      C.hearthSync(st); CS(st).fell = { day: day(st), by };
      const names = [];
      K.refuges.forEach(R => { if (!C.NODES[R.id]) return; (st.world.nodes[R.id] = st.world.nodes[R.id] || {}).owner = HW; C.reveal(st, R.id); names.push(R.name); });
      C.relNews(st, 'Not every lamp has gone out. Word passes quietly of Hearthwatch refuges still open: ' + names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] + '.', 'fallen');
      return { refuges: names };
    };
    C.refuges = st => K.refuges.filter(R => C.NODES[R.id] && st.world.flags && st.world.flags['reveal_' + R.id]).map(R => R.id);

    // ---- the vote and the last lamp: watch-only scenes (design/cinematics.md, 5c). The vote plays in your council's hall after the
    // motion; the last lamp is a cutaway at the Priory after the Hearthwatch falls. One option, 'on'. ----
    const Sx = (who, text) => ({ who, text }), watchOpt = [{ id: 'on', label: 'Go on', go: () => ({}) }];
    const LEADER = { crown: 'voss', syndicate: 'crane', synod: 'ilvane', broken_banner: 'old_standard' };
    C.MOVES.push({ id: 'hearth_vote', who: 'councillor', at: null, watch: true,
      trip: st => !!CS(st).hearth && !CS(st).fell && day(st) - CS(st).hearth.day <= 1,   // right after the motion, not on an old save
      setup: 'The council, behind closed doors. Your motion is on the table: war on the Hearthwatch.', lines: [],
      view: st => { const f = (CS(st).hearth || {}).faction, L = LEADER[f] || (C.rulerSpeaker ? C.rulerSpeaker(st) : 'herald');
        return [Sx(L, 'You have heard the motion. The Hearthwatch shelters the very people this council has named. It feeds our enemies, and it has the gall to call it charity.'),
          Sx('councillor', 'They fed my mother, the winter the mill burned. They never once asked whose side she was on.'),
          Sx(L, 'Noted. Hands, if you please.'), 'The hands go up, one after another. The councillor\'s stays down. It is not enough.', Sx(L, 'Carried.'),
          'Someone at the window says the lamps are still lit at the chapel doors. Nobody answers.']; },
      options: watchOpt });
    C.MOVES.push({ id: 'hearth_fall', who: 'teodor', at: null, watch: true,
      trip: st => !!CS(st).fell && day(st) - CS(st).fell.day <= 7,
      setup: 'Hearthstone Priory, the night it falls.', lines: [],
      view: st => { const by = (CS(st).fell || {}).by;
        return ['The door gives on the third blow. Soldiers' + (by ? ' of the ' + fname(by) : '') + ' come in with their swords out, and find a plain room: a table, and one candle in the window.',
          'Brother Teodor is sitting at the table, alone.', Sx('soldier', 'Where are they?'), Sx('teodor', 'Gone. All of them, hours ago. You will not find them.'),
          Sx('teodor', 'Search, by all means. Mind the step by the door; it is loose.'), 'He gets up, takes the candle from the window, and walks out between them with it. Nobody stops him.',
          'That night, in a mill loft, a shepherd\'s hut, a cask cellar and a quiet room, four candles are lit.']; },
      options: watchOpt });

    C.validateConquest = function () {
      const p = [];
      Object.entries(K.gear).forEach(([f, id]) => { if (!D.gear[id] || !D.gear[id].unique) p.push('conquest: no unique ' + id + ' for ' + f); });
      K.refuges.forEach(R => { if (!C.NODES[R.parent]) p.push('conquest: unknown refuge parent ' + R.parent); if (!C.NODES[R.id]) p.push('conquest: refuge not placed ' + R.id); });
      if (!C.NODES[PRIORY]) p.push('conquest: no Hearthstone Priory');
      if (!C.ATTACK.squads[HW]) p.push('conquest: no Hearthwatch squad');
      return p;
    };
    return true;
  }
  if (!go()) { let n = 0; (function wait() { if (go()) return; if (++n < 400 && typeof setTimeout === 'function') setTimeout(wait, 25); })(); }
})();
