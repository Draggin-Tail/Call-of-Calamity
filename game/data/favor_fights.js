/* Faction favors as fights (design/faction_favor_fights.md, phase 5). Needs faction_asks.js (hooks C.favorJob*) and favor_jobs*.js.
   - An offer at the hall is a job (favor_jobs_<faction>.js), drawn at random and never the one just done; one offer in five stays the old plain walk to a place.
     The offer names the job, the place and what it asks. The realm's jobs may name a place in another region (the job's `areas`), and take the colour of the realm's owner.
   - Agreeing sets the place and the deadline (as before). On arrival the place sheet shows the errand with a button; it starts the fight
     (encounter 'favor_fight', built from the job at the party's level). Walking away just lets the deadline pass.
   - A win earns the favor and the fight's usual XP and gold; a loss (or a retreat) spends the errand: no favor, no standing change, a quiet spell, and a new offer later.
   State: st.world.asks.offer { day, at, i, job?, flav? }, st.world.asks.favor { ..., job?, flav? }, st.world.asks.lastJob { f: jobId }. A favor without a job is the old walk. */
(function () {
  function go() {
    const C = window.GAME_CAMPAIGN, S = window.GAME_SAVE, J = window.GAME_FAVOR_JOBS;
    if (!C || !S || !J || !C.asksApi || !C.applyEncounterResult || C.favorFightStart) return false;
    const A = C.asksApi, ASK = C.ASKS;
    const KIND_LINE = {
      escort: 'Someone has to be walked safely to the far end of the road.', hold: 'A place has to be held until the work behind it is done.', 'hold ford': 'A ford has to be held while the foe comes across in waves.', 'ford waves': 'The foe will come across the ford in waves, and you must still hold it after the last.',
      ambush: 'You will lie in wait on both sides of them and strike first.', 'break out': 'You will be caught in a trap and must fight clear.', rescue: 'Someone is caged, and the guards must be beaten before they can be let out.',
      defend: 'Someone must be kept on their feet until their work is done.', waves: 'The foe will come in waves, and you must still be standing after the last.', 'two points': 'Two places must be held at once.',
      sabotage: 'Things must be broken before the foe can use them.', courier: 'Something heavy must be carried across to the far side.', recover: 'Something stolen must be carried back.', snatch: 'Something must be taken from the foe and brought home.',
      contraband: 'Several loads must be run across ground the foe is watching.', 'behind lines': 'You will start inside the foe\'s camp, take what is wanted, and get out before the alarm brings the rest.',
      beacon: 'A signal fire must be kept burning for a few rounds under attack.', 'take alive': 'The foe\'s leader must be beaten but left breathing.', shrine: 'A shrine must be cleansed while the dead rise around it.', evacuate: 'People must be led out before the foe reaches them.',
      duel: 'A single fight, one against one.', signing: 'An envoy must be kept alive until the paper is signed.', parley: 'An envoy must be kept alive until the meeting can begin.', survey: 'A surveyor must be kept alive while the line is run.',
      audit: 'A ledger must be carried down from a hill of armed men.', ward: 'A ward-stone must be kept standing.', shelter: 'A door must be held while the shelter is emptied.' };
    C.FAVOR_KIND_LINE = KIND_LINE;
    const flavOf = (st, f) => f === 'realm' ? ((C.union(st) || {}).flavour || 'crown') : null;
    const lvl = st => { const l = (st.party || []).map(id => ((st.roster || []).find(u => u.id === id) || {}).level || 1); return Math.max(1, Math.round(l.reduce((a, b) => a + b, 0) / Math.max(1, l.length))) || 1; };
    const settle = new Set(['town', 'village', 'market', 'poi', 'camp', 'hamlet', 'castle']);
    function realmPlace(st, job, hall, d) { // somewhere in the job's regions, not the hall's own, reachable in time
      const home = C.areaOf(hall), ok = id => id !== hall && C.NODES[id] && !C.NODES[id].hidden && !C.NODES[id].dungeon && settle.has(C.NODES[id].type) && C.isDiscovered(st, id) && (job.areas || []).includes(C.areaOf(id));
      let ids = Object.keys(C.NODES).filter(id => ok(id) && (w => w != null && w >= 2 && w <= 14)(A.walk(st, hall, id)));
      const far = ids.filter(id => C.areaOf(id) !== home); if (far.length) ids = far;
      return ids.length ? ids.sort()[A.hsh('rp|' + job.id + '|' + d) % ids.length] : null;
    }
    // Called when a new offer is made: turns it into a job (or leaves it the old walk, one time in five or when no job fits).
    C.favorJobPick = function (st, f, hall, d, offer) {
      if (A.hsh(f + '|fw|' + d) % 5 === 0) return;
      const flav = flavOf(st, f), last = (A.store(st).lastJob || {})[f], pool = J.list(f).filter(j => (!j.flavours || j.flavours.includes(flav)) && j.id !== last);
      const order = pool.map((j, i) => ({ j, k: A.hsh(f + '|fj|' + d + '|' + j.id) })).sort((x, y) => x.k - y.k).map(x => x.j);
      for (const j of order) {
        const at = f === 'realm' && j.areas ? realmPlace(st, j, hall, d) : offer.at; if (!at) continue;
        offer.job = j.id; offer.at = at; if (flav) offer.flav = flav; return;
      }
    };
    const jobOf = (f, id) => J.get(f, id);
    const built = (st, v, lv, size) => { const b = J.build(jobOf(v.f, v.job), lv, v.flav || null, size); return C.favorCast ? C.favorCast(st, v, b) : b; };   // a favor done before has new foes (favor_talk.js)
    C.favorJobText = function (st, offer) {
      const f = A.sync(st).f, j = jobOf(f, offer.job), b = J.build(j, 1, offer.flav || null);
      return `${A.askerName(st, f)} has an errand for you: ${b.name}. ${KIND_LINE[j.kind] || ''} It is at ${C.NODES[offer.at].name}, and it is settled in one fight.`;
    };
    C.favorJobOpenText = function (st) {
      const a = A.sync(st), v = a.favor, j = jobOf(v.f, v.job);
      return `You agreed to take on "${j.name}" at ${C.NODES[v.at].name}. ${KIND_LINE[j.kind] || ''} It is settled in one fight, win or lose. No hurry, but it will not wait forever.`;
    };
    C.favorJobCard = function (st) {
      const a = A.sync(st), v = a.favor; if (!v || !v.job) return null; const j = jobOf(v.f, v.job); if (!j) return null; const b = built(st, v, lvl(st));
      return { kind: 'fight', title: b.name, text: b.text + ' ' + (KIND_LINE[j.kind] || '') + ' Win or lose, it ends here.', action: 'Take it on' };
    };
    // Builds the fight as an encounter and returns it.
    C.favorFightStart = function (st) {
      const a = A.sync(st), v = a.favor; if (!v || !v.job) return { ok: false, reason: 'No errand open' };
      if (st.world.location !== v.at) return { ok: false, reason: 'You are not there' };
      const j = jobOf(v.f, v.job); if (!j) return { ok: false, reason: 'The errand is gone' };
      const lv = lvl(st), b = built(st, v, lv, Math.min(8, (st.party || []).length || 3)), rec = lv + (j.dx || 0);
      C.ENCOUNTERS.favor_fight = { name: b.name, map: b.map, rec, enemyFaction: 'outlaws', small: true, favorFight: true, once: false, text: b.text,
        enemies: b.enemyBuilds.map(e => ({ primary: e.primary, name: e.name, race: e.race, sex: e.sex, keepClass: true })), objective: b.objective, extras: b.extras, positions: b.positions || null, firstStrike: b.firstStrike || null,
        swap: !!b.swapSides, partyLimit: b.partyLimit || 0, reward: { xp: 50 + 12 * rec, gold: 10 + 4 * rec } };
      return { ok: true, enc: 'favor_fight' };
    };
    // The outcome: a win earns the favor; a loss or a retreat spends the errand.
    { const ae0 = C.applyEncounterResult; C.applyEncounterResult = function (st, encId, opt, res) {
        const out = ae0.apply(this, arguments); if (encId !== 'favor_fight') return out;
        const a = A.sync(st), v = a.favor; if (!v || !v.job) return out; const j = jobOf(v.f, v.job), b = j ? built(st, v, 1) : null; if (j && C.favorSettled) C.favorSettled(st, v);
        a.favor = null; a.favorQuiet = A.day(st) + ASK.favorQuiet; (a.lastJob = a.lastJob || {})[v.f] = v.job;
        if (res && res.won) { a.owed[v.f] = (a.owed[v.f] | 0) + 1; a.fresh = { at: v.at, day: A.day(st), text: b ? b.win : '', title: 'A favor done' }; if (b) C.relNews(st, b.win, 'news'); out.favor = { won: true, text: b ? b.win : '' }; }
        else { a.fresh = { at: v.at, day: A.day(st), text: b ? b.lose : '', title: 'A favor lost' }; out.favor = { won: false, text: b ? b.lose : '' }; }
        return out; }; }
    // A faction change drops the open favor (as for the walk); the offer's job is kept in the saved offer and favor, so old saves with neither load as before.
    C.validateFavorJobs = function () {
      const p = J.validate(window.GAME_DATA).slice(), kinds = new Set(); Object.keys(J.jobs).forEach(f => J.jobs[f].forEach(j => kinds.add(j.kind)));
      kinds.forEach(k => { if (!KIND_LINE[k]) p.push('no offer line for kind ' + k); });
      const bad = /\bMoot\b/; // the Moot is never named; light and dark are ordinary words here, not labels for deeds
      Object.keys(J.jobs).forEach(f => J.jobs[f].forEach(j => [j.name, j.text, j.win, j.lose].forEach((t, i) => { if (bad.test(t)) p.push(f + '/' + j.id + ': reserved word in ' + ['name', 'text', 'win', 'lose'][i]); })));
      Object.keys(KIND_LINE).forEach(k => { if (bad.test(KIND_LINE[k])) p.push('kind line ' + k + ': reserved word'); });
      return p;
    };
    return true;
  }
  if (!go()) { let n = 0; (function wait() { if (go()) return; if (++n < 400 && typeof setTimeout === 'function') setTimeout(wait, 25); })(); }
})();
