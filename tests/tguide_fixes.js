// Crossroads week and Squire fixes (2026-11-29): Stone Toss needs no ranged weapon; the guided first fight is debt-collectors, and the Syndicate's word matches what was fought.
// Run: cd tests && node tguide_fixes.js | grep -v ^PASS
let fails = 0; const ok = (n, c) => { console.log((c ? 'PASS ' : 'FAIL ') + n); if (!c) fails++; };
const w = require('./real_ld.js')(); const C = w.GAME_CAMPAIGN, D = w.GAME_DATA, LO = w.GAME_LOADOUT;

// ---- Stone Toss ----
const A = D.abilities.stone_toss;
ok('Stone Toss is marked as needing no particular weapon', A.wn === 1);
ok('a Squire with a sword is not blocked from Stone Toss', !LO.weaponBlocked({ wpn: { ranged: 0 } }, A));
ok('a skill without the mark is still blocked with a melee weapon', LO.weaponBlocked({ wpn: { ranged: 0 } }, Object.assign({}, A, { wn: undefined, parts: [{ stat: 'physical', k: 1, weapon: 1 }] })));

// ---- the guided first fight ----
const fresh = () => { const st = C.newGame({ race: 'human', name: 'T' }); st.world.rbNext = 1e9; st.world.flags.opening = 1; return st; };
const enc = C.GUIDE_FOES.enc(fresh());
ok('the guided fight is debt-collectors', /Debt-collectors/.test(enc.name) && enc.enemies.some(e => /Debt-Collector/.test(e.name)) && enc.guideFoes);
{ const st = fresh(); st.world.location = 'kingsway_cross'; st.world.nodes.kingsway_cross = Object.assign(st.world.nodes.kingsway_cross || {}, { visited: true });
  let wv = null; for (let i = 0; i < 20 && !(wv && wv.kind === 'first'); i++) { const s2 = JSON.parse(JSON.stringify(st)); const r = C.travel(s2, 'golden_reach'); wv = (r && r.wander) || s2.world.wander; }
  ok('walking into the Golden Reach in crossroads week turns up the collectors', wv && wv.kind === 'first' && wv.enc && wv.enc.guideFoes && C.firstScene(wv) === 'first_golden_reach'); }

{ // only the Golden Reach forces the guided fight; other zones roll as usual, even before the first win
  const zones = Object.keys(C.NODES).filter(id => C.NODES[id].type === 'zone' && C.NODES[id].danger > 0 && id !== 'golden_reach');
  let n = 0, fights = 0;
  for (let rep = 0; rep < 20; rep++) for (const z of zones) { const nb = Object.keys(C.NODES[z].links || {}).filter(x => C.NODES[x] && C.NODES[x].type !== 'zone'); if (!nb.length) continue;
    const st = fresh(); Object.keys(C.NODES).forEach(id => { st.world.flags['gate_' + id] = 1; }); st.world.first = {}; Object.keys(C.FIRST).forEach(id => { st.world.first[id] = { done: 1 }; }); st.world.location = nb[0]; st.world.calm = 5;
    C.travel(st, z); n++; const wv = st.world.wander; if (wv && wv.kind === 'fight') fights++; if (wv && wv.enc && wv.enc.guideFoes) fights += 1000; }
  ok(`before the first win, other zones roll as usual (${fights} fights in ${n} entries, none of them the collectors)`, n > 200 && fights > 0 && fights < n * 0.5); }
{ const st = fresh(); st.world.location = 'kingsway_cross'; let all = true;
  for (let i = 0; i < 10; i++) { const s2 = JSON.parse(JSON.stringify(st)); C.travel(s2, 'golden_reach'); const wv = s2.world.wander; if (!(wv && wv.kind === 'first' && wv.enc && wv.enc.guideFoes)) all = false; }
  ok('the Golden Reach turns up the collectors every time before the first win', all); }
{ const st = fresh(); st.world.flags.g_fight = 1; st.world.location = 'kingsway_cross'; let g = 0;
  for (let i = 0; i < 20; i++) { const s2 = JSON.parse(JSON.stringify(st)); C.travel(s2, 'golden_reach'); const wv = s2.world.wander; if (wv && wv.enc && wv.enc.guideFoes) g++; }
  ok('after a win, the Golden Reach rolls as usual (no collectors)', g === 0); }

const win = (st, e) => { C.ENCOUNTERS.wander = e; const info = C.encounterBuilds('wander'); return C.applyEncounterResult(st, 'wander', null, { won: true, kills: [], survivors: st.roster.map(u => u.id), units: [] }); };
{ const st = fresh(); const e = Object.assign({ map: C.mapFor ? C.mapFor(st, 'human', 'golden_reach') : 'hollow_fields', rec: 1, once: false, wander: true, reward: { xp: 10, gold: 5 } }, C.GUIDE_FOES.enc(st));
  win(st, e); const r = C.guideCheck(st).find(x => x.id === 'fight');
  ok('beating the collectors sets the collectors flag', !!st.world.flags.g_collectors);
  ok('the Syndicate word then talks of debt-collectors', r && /debt-collectors/.test(r.talk) && /Canalgate/.test(r.talk)); }
{ const st = fresh(); const e = { name: 'Ambush: Dire wolf pack', map: 'hollow_fields', rec: 1, enemyFaction: 'wild', enemies: [{ primary: 'dire_wolf', name: 'Dire Wolf' }], once: false, wander: true, reward: { xp: 10, gold: 5 } };
  win(st, e); const r = C.guideCheck(st).find(x => x.id === 'fight');
  ok('beating wolves first does not set the collectors flag', !st.world.flags.g_collectors);
  ok('the Syndicate word after wolves does not call them debt-collectors', r && !/debt-collectors/i.test(r.talk) && /Canalgate/.test(r.talk)); }

console.log(fails ? fails + ' FAILED' : 'ALL PASS');
