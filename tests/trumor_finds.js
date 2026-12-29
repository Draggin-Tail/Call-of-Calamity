// Rumor finds, phase 1 (design/rumor_finds.md): the Named Beast and the Battlefield Dead. When each is talked of, where it is, the choices, the pay, lapsing, saves.
// Run: cd tests && node trumor_finds.js | grep -v ^PASS
let fails = 0; const ok = (n, c, info) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c || info === undefined ? '' : '  [' + JSON.stringify(info) + ']')); if (!c) fails++; };
const w = require(process.env.LD || './real_ld.js')(), C = w.GAME_CAMPAIGN, S = w.GAME_SAVE, D = w.GAME_DATA;
const fresh = lv => { const st = C.newGame({ race: 'human', name: 'T' }); st.world.flags.guide_off = 1; st.world.rbNext = 1e9; st.world.day = 30; st.inventory.gold = 9999; st.roster.forEach(u => u.level = lv);
  Object.keys(C.NODES).forEach(id => C.discover(st, id)); return st; };
const zero = () => 0, win = { won: true, kills: [], unitStats: {}, factionKills: {}, turns: 3 }, loss = Object.assign({}, win, { won: false });
ok('the data checks pass', C.validateFinds().length === 0 && C.validate().length === 0, C.validateFinds());
const inns = Object.keys(C.NODES).filter(id => C.hasTavern(id) && !C.NODES[id].hidden && C.NODES[id].region === 'human');
C.HUNT_ODDS = 0;
// ---- the beast ----
{ const low = fresh(3), hit = []; for (const at of inns) { low.world.location = at; if (C.huntRumour(low, zero)) hit.push(at); } ok('no beast below level 4', !hit.length, hit); }
let told = 0; const bad = [];
for (const lv of [4, 8, 14, 25]) for (const at of inns) for (const x of [0, .031, .07]) { const st = fresh(lv); st.world.location = at; const r = C.huntRumour(st, () => x); if (!r) continue; told++;
  const f = C.findList(st)[0], raw = st.world.finds.list[0]; st.world.location = f.at; const a = C.findAct(st, f.id, 'fight'), i = a.ok && C.encounterBuilds(a.enc);
  if (/[{}]/.test(r.lines[0].text) || !r.lines[0].text.includes(C.NODES[f.at].name) || C.NODES[f.at].region !== 'human' || !i || i.builds[0].name !== raw.name || !i.builds[0].dread || i.builds[0].level !== lv + 2 || i.builds.length !== C.fightParty(st, i.map) && i.builds.length !== 2) bad.push([lv, at, r.lines[0].text, i && i.builds.map(b => b.name + b.level)]); }
ok('told across the human taverns, always about a real place, with a fight led by the named Dread creature (' + told + ')', told > 60 && !bad.length, bad.slice(0, 3));
const beast = lv => { const st = fresh(lv); for (const at of inns) { st.world.location = at; if (C.huntRumour(st, zero)) return st; } };
{ const st = beast(8), f = C.findList(st)[0]; ok('one at a time', C.huntRumour(st, zero) === null);
  ok('only where it is', !C.findAct(st, f.id, 'fight').ok && C.findsAt(st, f.at).length === 1);
  st.world.location = f.at; let a = C.findAct(st, f.id, 'fight'); C.applyEncounterResult(st, a.enc, null, loss); ok('a lost fight leaves it there', C.findList(st).length === 1);
  a = C.findAct(st, f.id, 'fight'); const g0 = st.inventory.gold, out = C.applyEncounterResult(st, a.enc, null, win), id = (out.drops || [])[0];
  ok('a win ends it, pays, and gives an accessory', !C.findList(st).length && st.inventory.gold > g0 && id && D.gear[id].slot === 'Accessory' && st.inventory.items[id] >= 1, [id, st.inventory.gold - g0]);
  st.world.location = inns[0]; ok('then a quiet spell', C.huntRumour(st, zero) === null); }
{ const st = beast(8), f = st.world.finds.list[0]; f.until = st.world.day; st.world.location = f.at; const a = C.findAct(st, f.id, 'fight'); const out = C.applyEncounterResult(st, a.enc, null, win); ok('a win on its last day still counts', (out.drops || []).length > 0 && !C.findList(st).length); }
{ const st = beast(8); C.attackTick = () => {}; S.advanceDay(st, 30); ok('it moves on in the end', !C.findList(st).length); }
// ---- the dead ----
const near = inns.find(id => Object.keys(C.NODES[id].links).some(y => inns.includes(y))), field = Object.keys(C.NODES[near].links).find(y => inns.includes(y));
const dead = (age, lv) => { const st = fresh(lv || 8); C.FINDS.beast.odds = 0; C.onBattlefield(st, field, 'crown', 'syndicate'); st.world.day += age; st.world.location = near; return st; };
{ const st = fresh(8); C.FINDS.beast.odds = 0; st.world.location = near; ok('no fighting, no talk of the dead', C.huntRumour(st, zero) === null);
  ok('not at once, and not long after', C.huntRumour(dead(1), zero) === null && C.huntRumour(dead(61), zero) === null); }
{ const st = dead(10), r = C.huntRumour(st, zero), f = C.findList(st)[0]; ok('told after a battle nearby, once', r && r.lines[0].text.includes(C.NODES[field].name) && f.at === field && C.huntRumour(st, zero) === null, r);
  st.world.location = field; const a = C.findAct(st, f.id, 'rest'), i = C.encounterBuilds(a.enc), s0 = S.getStanding(st, 'crown'), y0 = S.getStanding(st, 'syndicate'); ok('the dead rise at your level', i.builds.every(b => b.level === 8 && D.classes[b.primary].family === 'undead'), i.builds.map(b => b.primary));
  C.applyEncounterResult(st, a.enc, null, win); ok('laid to rest: both sides think better of you', S.getStanding(st, 'crown') > s0 && S.getStanding(st, 'syndicate') > y0 && !C.findList(st).length, [s0, S.getStanding(st, 'crown')]); }
{ const st = dead(10); C.huntRumour(st, zero); st.world.location = field; const f = C.findList(st)[0], g0 = st.inventory.gold, s0 = S.getStanding(st, 'crown'), r = C.findAct(st, f.id, 'strip');
  ok('stripped: gold, and both sides think worse', r.ok && st.inventory.gold === g0 + r.gold && r.gold > 0 && S.getStanding(st, 'crown') < s0 && !C.findList(st).length && !C.findAct(st, f.id, 'strip').ok, r); }
{ const st = fresh(8), a = { by: 'crown', on: 'syndicate', from: near, target: field, day: 30, lands: 30 }; C.relReport && C.relReport(st); st.world.atk = st.world.atk || { list: [], last: {}, fails: {}, seq: 0 }; C.attackSettle(st, a, 'hold');
  ok('a settled attack leaves a battlefield', ((st.world.finds || {}).fields || []).some(x => x.at === field), st.world.finds); }
// ---- saves ----
{ const st = dead(10); C.huntRumour(st, zero); st.world.finds.list.push({ id: 'zz', kind: 'beast', at: 'nowhere' }); const r = S.repair(JSON.parse(JSON.stringify(st))).state; ok('a save keeps a good find and drops a bad one', r.world.finds.list.length === 1);
  const old = fresh(5); delete old.world.finds; ok('an old save loads', !!S.repair(JSON.parse(JSON.stringify(old))).state && C.findList(old).length === 0); }
console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
