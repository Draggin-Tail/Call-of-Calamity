// Crossroads week and Squire fixes (2026-11-29): Stone Toss needs no ranged weapon; the guided first fight is debt-collectors, and the Syndicate's word matches what was fought.
// Run: cd tests && node tguide_fixes.js | grep -v ^PASS
let fails = 0; const ok = (n, c) => { console.log((c ? 'PASS ' : 'FAIL ') + n); if (!c) fails++; };
const w = require('./real_ld.js')(); const C = w.GAME_CAMPAIGN, D = w.GAME_DATA, LO = w.GAME_LOADOUT;

// ---- Stone Toss ----
const A = D.abilities.stone_toss;
ok('Stone Toss is marked as needing no particular weapon', A.wn === 1);
ok('a Squire with a sword is not blocked from Stone Toss', !LO.weaponBlocked({ wpn: { ranged: 0 } }, A));
ok('a skill without the mark is still blocked with a melee weapon', LO.weaponBlocked({ wpn: { ranged: 0 } }, Object.assign({}, A, { wn: undefined })));

// ---- the guided first fight ----
const fresh = () => { const st = C.newGame({ race: 'human', name: 'T' }); st.world.rbNext = 1e9; st.world.flags.opening = 1; return st; };
const enc = C.GUIDE_FOES.enc(fresh());
ok('the guided fight is debt-collectors', /Debt-collectors/.test(enc.name) && enc.enemies.some(e => /Debt-Collector/.test(e.name)) && enc.guideFoes);
{ const st = fresh(); st.world.location = 'kingsway_cross'; st.world.nodes.kingsway_cross = Object.assign(st.world.nodes.kingsway_cross || {}, { visited: true });
  let wv = null; for (let i = 0; i < 20 && !(wv && wv.kind === 'fight'); i++) { const s2 = JSON.parse(JSON.stringify(st)); const r = C.travel(s2, 'golden_reach'); wv = (r && r.wander) || s2.world.wander; }
  ok('walking into the Golden Reach in crossroads week turns up the collectors', wv && wv.kind === 'fight' && wv.enc && wv.enc.guideFoes && /Road fee/.test(wv.text)); }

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
