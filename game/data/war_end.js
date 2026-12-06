/* A war that ends (design/war_or_moot.md, build plan phase 1). Off by default: nothing in the game switches it on yet.
   Once C.startWarToEnd(st) is called, the war factions that are still standing and not allied are at war until the realm is one:
   - no peace, no truces, no new alliances, no talks of terms, no trade grabs, and the council no longer asks;
   - attacks come with a smaller margin, more often, from further off; failures don't weary and losers rally less;
   - the longer it runs, the harder the attackers press (C.WAR_END.ramp), so it cannot stall for ever.
   The Hearthwatch keeps its own rules. State: st.world.warEnd = { since }.
   Hooks used: C.relHold (relations.js), C.atkTune (attacks.js). */
(function () {
  function go() {
    const C = window.GAME_CAMPAIGN, S = window.GAME_SAVE;
    if (!C || !S || !C.REL || !C.ATTACK || !C.attackState || !C.unify || !C.CONQUEST || C.WAR_END) return false;
    const D = window.GAME_DATA;
    const W = C.WAR_END = {
      factions: ['crown', 'syndicate', 'synod', 'broken_banner'],
      tune: { margin: 1.15, weary: 0, cooldown: 5, maxActive: 3, reach: 5, rallyDefend: 1.15, rallyFast: 1, edge: 1.15, noTerms: true, capitalFalls: true, capitalWorth: 8, sally: true },
      // after `after` days the press grows each `every` days: the margin falls and the attackers' edge rises, up to the limits
      ramp: { after: 120, every: 45, margin: -0.07, marginMin: 0.8, edge: 0.15, edgeMax: 2, reach: 1, reachMax: 12, share: 0.15, passAt: 3 },
      // the sides are not the same size (the Crown starts with 35 places, the Banner with 5), so each man of a smaller side counts
      // for more while this war lasts. Set by simulation: the four win about as often, the Crown a little more.
      might: { crown: 1.25, syndicate: 0.61, synod: 1.11, broken_banner: 2.25 },
      // a capital stops hiding behind scattered holdings once its faction is down to this share of its starting places
      capitalShare: 0.35
    };
    const on = st => !!(st && st.world && st.world.warEnd && !st.world.union && !st.world.unionPending);
    C.warToEnd = on;
    const alive = st => W.factions.filter(f => !C.fallen(st, f));
    const held = (st, f) => Object.keys(C.NODES).filter(id => C.ownerOf(st, id) === f).length;
    const start = {};
    const startCount = f => start[f] || (start[f] = Object.keys(C.NODES).filter(id => C.defaultOwner(id) === f).length);
    const steps = st => { const R = W.ramp; return Math.max(0, Math.floor((st.world.day - st.world.warEnd.since - R.after) / R.every) + 1); };
    const openCapital = (st, f) => W.factions.includes(f) && held(st, f) <= (W.capitalShare + W.ramp.share * steps(st)) * startCount(f);
    // late in the war an army marches through its enemy's land to get at the heart of it
    const passFoes = (st, f, o) => steps(st) >= W.ramp.passAt && W.factions.includes(o) && C.relAtWar(st, f, o);
    C.atkMight = (st, f) => on(st) ? W.might[f] || 1 : 1;
    C.atkTune = function (st, k) {
      if (!on(st)) return undefined;
      if (k === 'openCapital') return openCapital;
      if (k === 'pass') return passFoes;
      let v = W.tune[k];
      const R = W.ramp, n = steps(st);
      if (k === 'margin') v = Math.max(R.marginMin, v + R.margin * n);
      if (k === 'edge') v = Math.min(R.edgeMax, v + R.edge * n);
      if (k === 'reach') v = Math.min(R.reachMax, v + R.reach * n);
      return v;
    };
    // the relations tick leaves a held pair alone: an unallied pair of war factions is put at war and stays there
    C.relHold = function (st, a, b) {
      if (!on(st) || !W.factions.includes(a) || !W.factions.includes(b)) return false;
      if (C.relAllyOf(st, a) !== b && !C.relAtWar(st, a, b)) C.relDeclareWar(st, a, b);
      return true;
    };
    // a faction that lost its capital some other way (or holds nothing an army could reach) is finished too
    const capOf = f => Object.keys(C.NODES).find(id => C.NODES[id].capital === f);
    C.warEndSweep = function (st) {
      if (!on(st)) return [];
      const out = [];
      for (const f of alive(st)) {
        if (alive(st).length < 2) break;
        const c = capOf(f); if (!c) continue;
        const o = C.ownerOf(st, c), reachable = Object.keys(C.NODES).some(id => C.ownerOf(st, id) === f && !C.NODES[id].hidden && C.NODES[id].region === C.NODES[c].region);
        if (o === f && reachable) continue;
        const others = alive(st).filter(g => g !== f), by = others.includes(o) ? o : others.sort((x, y) => held(st, y) - held(st, x))[0];
        C.wipeOut(st, f, by, false, c); out.push(f);
      }
      if (out.length && C.unionCheck) C.unionCheck(st);
      return out;
    };
    { const rt0 = C.relTick; C.relTick = function (st) { const r = rt0.apply(this, arguments); C.warEndSweep(st); return r; }; }
    C.startWarToEnd = function (st) {
      if (!st || !st.world) return { ok: false, reason: 'No world' };
      if (st.world.union || st.world.unionPending || st.world.realm) return { ok: false, reason: 'The realm already has a ruler' };
      if (st.world.warEnd) return { ok: false, reason: 'The war is already past stopping' };
      st.world.warEnd = { since: Math.max(1, st.world.day) };
      const r = C.relState(st), atk = C.attackState(st);
      r.pending = null; atk.talks = {}; atk.grab = null;
      const F = alive(st);
      F.forEach((a, i) => F.slice(i + 1).forEach(b => C.relHold(st, a, b)));
      return { ok: true };
    };
    return true;
  }
  if (!go()) { const t = setInterval(() => { if (go()) clearInterval(t); }, 20); }
})();
