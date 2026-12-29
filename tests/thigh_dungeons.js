// High-level dungeons (design/high_level_dungeons.md): fixed levels, foes written in full, found on arrival near their level, or by rumor from 15 levels below, one unique each; most clear for good.
const w = require('./real_ld.js')(); const C = w.GAME_CAMPAIGN, D = w.GAME_DATA, TR = w.GAME_TRIGGERS; let fails = 0;
const ok = (n, c) => { console.log((c ? 'PASS ' : 'FAIL ') + n); if (!c) fails++; };
const LIST = { carrow_dig: [15, [4, 4, 4, 2], 13, 'paymasters_hand', 985], lowest_gallery: [20, [4, 4, 4, 2], 18, 'echo_plate', 1225, 10], rootdark: [30, [5, 5, 4, 2], 28, 'heartthorn', 1730], unburnt_library: [38, [5, 5, 5, 4], 36, 'marginalia', 2300], drake_stair: [45, [5, 5, 5, 4], 43, 'wintersires_fang', 2700, 14], muster_below: [25, [4, 4, 5, 4], 23, 'colors_of_the_fallen', 1480] };
ok('data validates', C.validate().length === 0);
const at = (id, lv) => { const st = C.newGame({ race: 'human' }); st.roster.forEach(u => u.level = lv); return st; };
for (const [id, [rec, n, min, uni, purse, again]] of Object.entries(LIST)) {
  const d = C.DUNGEONS[id], par = d.parent, E = i => C.ENCOUNTERS['dg_' + id + '_' + i];
  ok(d.name + ': level ' + rec + ', four floors, the boss last and one level higher', d.rec === rec && d.floors.length === 4 && E(1).rec === rec && E(4).rec === rec + 1 && E(4).objective.type === 'leader');
  ok(d.name + ': the floors are written with ' + n.join(', ') + ' foes of a known class, on its own map', [1, 2, 3, 4].every(i => E(i).enemies.length === n[i - 1] && E(i).enemies.every(e => D.classes[e.primary]) && E(i).map === 'dgm_' + id + '_' + i && C.mapCap(E(i).map) >= 6));
  const levels = lv => { const st = at(id, lv); C.dungeonFight(st, id); return C.encounterBuilds('dg_' + id + '_1').builds.map(b => b.level).join(); };
  ok(d.name + ': its level does not follow the party', levels(5) === levels(50) && levels(5).split(',').every(l => +l === rec));
  let told = null;
  const near = Object.keys(C.NODES[par].links).find(k => !C.NODES[k].dungeon);
  const arrive = lv => { const st = at(id, lv); st.world.flags.guide_off = 1; st.world.rbNext = 9999; st.world.calm = 99; st.world.location = near; C.discover(st, par); C.travel(st, par); return !!st.world.flags['reveal_' + id]; };
  ok(d.name + ': arriving finds it only from level ' + min, C.NODES[id].hidden && !arrive(min - 1) && arrive(min));
  const rumour = lv => { const st = at(id, lv); for (const k in C.NODES) if (C.NODES[k].hidden && k !== id) st.world.flags['reveal_' + k] = true; const town = lv === rec ? lodging(par) : FAR(par); st.world.location = town; C.discover(st, town);
    for (let i = 0; i < 200; i++) { st.world.day++; st.inventory.gold = 999; const v = C.tavernVisit(st, town); if (st.world.flags['reveal_' + id]) { told = { text: JSON.stringify(v), map: C.isDiscovered(st, id) && C.isDiscovered(st, par) }; return true; } } return false; };
  const first = Math.max(1, rec - C.RUMOR_AHEAD);
  ok(d.name + ': any tavern, near or at the far end of the world, tells of it from level ' + first + ', 15 levels below it, and not before', rumour(rec) && rumour(first) && (first === 1 || !rumour(first - 1)));
  ok(d.name + ': the talk names where it is, says no level, and puts both places on the map', told && told.text.includes(C.NODES[par].name.replace(/^The /, 'the ')) && told.text.includes(C.dangerWords(at(id, rec), rec)) === false && !/level/i.test(told.text) && told.map);
  { const e = at(id, first); C.reveal(e, id); ok(d.name + ': a party that hears of it early may go in', C.dungeonFight(e, id) === 'dg_' + id + '_1'); }
  const st = at(id, rec); let last; const res = { won: true, turns: 6, kills: [], unitStats: {}, factionKills: {} }; let gold = 0;
  for (let i = 1; i <= 4; i++) { const e = C.dungeonFight(st, id); if (i === 4) gold = E(4).reward.gold; last = C.applyEncounterResult(st, e, null, res); }
  ok(d.name + ': the first clear gives its unique and a purse of about ' + purse + ' (' + gold + ' with the floor\'s pay)', last.uniques && last.uniques.join() === uni && gold > purse && gold < purse + 750);
  if (!again) { st.world.day += 400; ok(d.name + ': it clears for good', C.dungeonFight(st, id) === null && C.dungeonStatus(st, id).cleared); }
  else { const shut = C.dungeonFight(st, id) === null; st.world.day += again; for (let i = 1; i <= 4; i++) last = C.applyEncounterResult(st, C.dungeonFight(st, id), null, res);
    ok(d.name + ': it opens again after ' + again + ' days, at the same level and with no second unique', shut && E(1).rec === rec && st.inventory.items[uni] === 1 && C.dungeonStatus(st, id).clears === 2); }
}
function FAR(from) { const seen = { [from]: 0 }, q = [from]; let far = from; while (q.length) { const x = q.shift(); if (C.hasTavern(x)) far = x; for (const y of Object.keys(C.NODES[x].links)) if (!(y in seen)) { seen[y] = seen[x] + 1; q.push(y); } } return far; }
function lodging(from) { let q = [from]; const seen = new Set(q); while (q.length) { const x = q.shift(); if (C.hasTavern(x)) return x; for (const y of Object.keys(C.NODES[x].links)) if (!seen.has(y)) { seen.add(y); q.push(y); } } }
{ let cups = 0, told = 0, first = 0; for (let g = 0; g < 300; g++) { const st = at('', 1); st.world.location = 'kingsway_cross'; C.discover(st, 'kingsway_cross');
    for (let i = 1; i <= 40; i++) { st.world.day++; st.inventory.gold = 999; C.tavernVisit(st, 'kingsway_cross'); cups++; if (st.world.flags.reveal_carrow_dig) { told++; if (i === 1) first++; break; } } }
  ok('it is a chance on each cup, not a certainty: about ' + C.RUMOR_ODDS * 100 + '% (' + Math.round(1000 * told / cups) / 10 + '%), the first cup of a game too (' + first + ' of 300)', Math.abs(told / cups - C.RUMOR_ODDS) < 0.025 && first < 60); }
ok('no unknown trigger words in the new uniques', TR.validate(D).filter(p => /paymasters_hand|colors_of_the_fallen/.test(JSON.stringify(p))).length === 0);
console.log(fails ? fails + ' FAILED' : 'ALL OK'); process.exit(fails ? 1 : 0);
