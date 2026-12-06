// The switch (build plan phase 4): old calls are grounds, war acts tip into war, and an idle world ends in a Moot or a union.
let seed = 7; Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const w = require(process.env.LD || './real_ld.js')(); const C = w.GAME_CAMPAIGN, S = w.GAME_SAVE;
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const fresh = () => { const st = C.newGame({ race: 'human', name: 'T' }); st.world.rng = (Math.random() * 4294967295) >>> 0; st.world.rbNext = 1e9; return st; };
const days = (st, n) => { for (let i = 0; i < n; i++) S.advanceDay(st); };
const pick = (st, id, opt) => { const m = C.MOVES.find(x => x.id === id); if (m.at) st.world.location = m.at; C.checkMoves(st); st.world.moves.pending = null; delete st.world.moves.fired[id]; if (!C.startMove(st, id)) return { ok: false }; return C.chooseMove(st, opt); };

// ---- the old calls are grounds ----
let st = fresh(); st.world.flags.exposed_succession = 1; st.world.flags.wil_proclaimed = 1;
ok(!C.mootCallReasons(st).length && !C.mootCheck(st) && !C.mootCall(st, 'writ').ok, 'the old calls no longer call the Moot');
ok(C.mootGrounds(st).includes('writ') && C.peaceEligible(st), 'they are grounds, and let the peace chain start');
ok(C.peaceBegin(st).ok && st.world.flags.pc_l1 === 'grounds' && !st.world.flags.pc_s1, 'a ground opens its own seat\'s first step');

// ---- driving the war ----
st = fresh(); C.warAct(st, 1); C.warAct(st, 1); C.warAct(st, 1);
ok(!C.warToEnd(st), 'three war acts: not yet past stopping');
ok(pick(st, 'road_advisor_none', 'bury').ok && st.world.road.acts === 2, 'an advisor comes to talk, and burying grudges pulls back');
C.warAct(st, 2); ok(!C.warToEnd(st), 'still short of the tipping point'); C.warAct(st, 1);
ok(C.warToEnd(st), 'five war acts: the war runs to its end');
st = fresh(); st.world.road = null; C.moot(st).called = 1; C.warAct(st, 9); ok(!C.warToEnd(st), 'once the Moot is called, nothing tips it');
ok(C.MOVES.filter(m => m.id.startsWith('road_')).every(m => (!m.at || C.NODES[m.at]) && m.options.every(o => o.hint)), 'every scene has a place and stakes lines');

// ---- late, uninvolved: the world decides, by your name ----
const runWorld = (mercy) => { const g = fresh(); g.world.day = 1000; if (mercy) C.deed(g, null, 'light', mercy, { public: true });
  let n = 0; while (!g.world.warEnd && C.moot(g).called === null && !g.world.union && n < 120) { S.advanceDay(g); n++; } return g; };
ok(!!runWorld(0).world.road, 'the world turns late');
const kind = runWorld(30); ok(C.moot(kind).by === 'world', 'a merciful name leans to a Moot');
days(kind, C.ROAD.sits + 2); ok(!!kind.world.realm, 'and it sits without you');
const cruel = fresh(); cruel.world.day = 1000; C.deed(cruel, null, 'dark', 30, { public: true }); days(cruel, 70); ok(!!cruel.world.warEnd || !!cruel.world.union, 'a harsh name leans to war');

// ---- every idle game ends ----
const how = { moot: 0, war: 0, none: 0 };
for (let i = 0; i < 12; i++) { const g = fresh(); let n = 0; while (!g.world.realm && !g.world.union && n < 3000) { S.advanceDay(g); n++; } C.unionSync(g); how[g.world.union && g.world.union.how === 'war' ? 'war' : g.world.realm ? 'moot' : 'none']++; }
ok(!how.none, 'twelve idle games all end (' + JSON.stringify(how) + ')');

// ---- old saves ----
st = fresh(); delete st.world.road; const copy = S.repair(st).state; days(copy, 3); ok(!copy.world.warEnd, 'an old save moves to the new rules');
console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
