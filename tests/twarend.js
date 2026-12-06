// A war that ends (design/war_or_moot.md, build plan phase 1): off by default; once on, no peace, and the war finishes.
let seed = 99; Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const w = require(process.env.LD || './real_ld.js')(); const C = w.GAME_CAMPAIGN, S = w.GAME_SAVE; C.ROAD.on = false;   // the war itself; who starts it is tswitch.js
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const fresh = () => { const st = C.newGame({ race: 'human', name: 'T' }); st.world.rng = (Math.random() * 4294967295) >>> 0; st.world.rbNext = 1e9; return st; };
const days = (st, n) => { for (let i = 0; i < n; i++) S.advanceDay(st); };
const W = C.WAR_END, F = W.factions, pk = (a, b) => [a, b].sort().join('|');

// ---- off by default ----
let st = fresh(); days(st, 5);
ok(!C.warToEnd(st) && !st.world.warEnd, 'a new game has no war to the end');
ok(F.every(f => C.atkTune(st, 'margin') === undefined && !C.relHold(st, 'crown', f)), 'off: no number changes and no pair is held');
ok(C.attackMargin(st, 'crown') === C.ATTACK.margin, 'off: the usual margin');

// ---- switching it on ----
st = fresh(); days(st, 10);
const rs = C.relState(st); rs.truce[pk('crown', 'synod')] = 999; rs.allies.syndicate = 'synod'; rs.allies.synod = 'syndicate';
rs.pending = { kind: 'war', faction: 'crown', with: 'synod', day: st.world.day }; C.attackState(st).talks = { 'crown|synod': { by: 'crown', to: 'synod', day: 1 } };
ok(C.startWarToEnd(st).ok && C.warToEnd(st), 'it can be switched on');
ok(F.every(a => F.every(b => a >= b || (C.relAllyOf(st, a) === b ? !C.relAtWar(st, a, b) : C.relAtWar(st, a, b)))), 'every unallied pair of war factions is at war; allies stay allies');
ok(!rs.truce[pk('crown', 'synod')] && !rs.pending && !Object.keys(C.attackState(st).talks).length, 'truces, the waiting council and talks are gone');
ok(!C.relAtWar(st, 'crown', 'hearthwatch'), 'the Hearthwatch is left out');
ok(!C.startWarToEnd(st).ok, 'it cannot be switched on twice');
S.setRelation(st, 'crown', 'broken_banner', 0.9, { both: true }); days(st, 1);
ok(C.relAtWar(st, 'crown', 'broken_banner') && !C.relAllyOf(st, 'crown'), 'no peace and no new alliance, however warm they get');
ok(C.attackMargin(st, 'crown') === W.tune.margin, 'the smaller margin applies');
const early = { m: C.atkTune(st, 'margin'), e: C.atkTune(st, 'edge'), r: C.atkTune(st, 'reach') };
const later = JSON.parse(JSON.stringify(st)); later.world.day += 600;
ok(C.atkTune(later, 'margin') === W.ramp.marginMin && C.atkTune(later, 'edge') === W.ramp.edgeMax && C.atkTune(later, 'reach') === W.ramp.reachMax && early.m > W.ramp.marginMin && early.e < W.ramp.edgeMax && early.r < W.ramp.reachMax, 'the press grows with time, up to its limits');

// ---- it survives a save and load ----
const copy = JSON.parse(JSON.stringify(st)); S.repair(copy); ok(C.warToEnd(copy), 'the setting survives a load');

// ---- a lost capital finishes a faction ----
st = fresh(); C.startWarToEnd(st);
(st.world.nodes.voldun = st.world.nodes.voldun || {}).owner = 'crown'; C.warEndSweep(st);
ok(C.fallen(st, 'synod') && !Object.keys(C.NODES).some(id => C.ownerOf(st, id) === 'synod'), 'a faction without its capital is finished, and its places pass on');

// ---- the war finishes, from different starting days and with a sworn player ----
const lengths = [];
for (let i = 0; i < 10; i++) {
  const g = fresh(); if (i === 0) S.joinRank(g, 'crown', {});
  days(g, 1 + i * 90); C.startWarToEnd(g); let n = 0; while (!g.world.union && n < 1200) { S.advanceDay(g); n++; }
  C.unionSync(g); ok(!!g.world.union && g.world.union.how === 'war' && !C.warToEnd(g), 'game ' + i + ' unites by war (' + n + ' days)'); lengths.push(n);
}
lengths.sort((a, b) => a - b); ok(lengths[5] >= 150 && lengths[5] <= 600, 'the middle war lasts about a year (' + lengths[5] + ' days)');
ok(!C.startWarToEnd((() => { const g = fresh(); C.applyRealm(g, 'regency'); return g; })()).ok, 'not once the Moot has crowned someone');
console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
