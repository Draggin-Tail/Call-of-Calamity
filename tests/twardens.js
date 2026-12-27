// Joining the Canopy Wardens, step 1 (design/warden_quests.md): the Seven Fires, the try-out, the swearing-in. Run: cd tests && node twardens.js | grep -v ^PASS
let fails = 0; const ok = (n, c, info) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c || !info ? '' : '  [' + info + ']')); if (!c) fails++; };
const w = require('./real_ld.js')(); const C = w.GAME_CAMPAIGN, S = w.GAME_SAVE, F = 'canopy';
const elf = done => { const s = C.newGame({ race: 'wood_elf', name: 'T' }); s.world.rbNext = 1e9; s.world.flags.guide_off = 1; if (done) { s.world.flags.g_grove = s.world.flags.gd_watch = s.world.flags.guide_done = 1; delete s.world.flags.guide_off; } return s; };
const at = (s, id) => { s.world.wander = null; s.world.location = id; const n = s.world.nodes[id] = s.world.nodes[id] || {}; n.visited = n.discovered = true; };
const pend = s => (s.world.moves || {}).pending;
ok('data checks pass', ![C.validate(), C.validateQuests(), C.validateFires(), C.validateCast(), C.validateWork()].flat().length, [C.validate(), C.validateQuests(), C.validateFires(), C.validateCast(), C.validateWork()].flat().slice(0, 4).join('; '));
{ const s = elf(1), L = C.fires(s), g = id => C.fireOf(s, id).word; ok('seven fires, starting as agreed', L.length === 7 && g('fernwake') === 'Kin' && g('ashbark') === 'Blames you' && g('reedwater') === 'Listening' && ['highcrown', 'stonecress', 'longshade', 'saltreach'].every(x => g(x) === 'Wary'));
  ok('words and reasons, no numbers or labels', L.every(x => x.word && x.why && !/\d|\b(light|gray|dark)\b/i.test(x.word + x.why)));
  C.fireShift(s, 'ashbark', -3, 'x'); ok('a clan cannot fall off the scale', C.fireOf(s, 'ashbark').v === 0); C.fireShift(s, 'fernwake', 9); ok('...or climb off it', C.fireOf(s, 'fernwake').v === 4);
  s.world.fires = 7; const r = S.repair(JSON.parse(JSON.stringify(s))).state; ok('a bad or missing record reads as the start', C.fires(r).length === 7 && C.fireOf(r, 'saltreach').word === 'Wary');
  const h = C.newGame({ race: 'human', name: 'H' }); ok('nobody else has them', !C.fires(h).length && !C.fireShift(h, 'ashbark', 1)); ok('not before Rhosyn has explained the clans', !C.fires((() => { const x = elf(); delete x.world.flags.guide_off; return x; })()).length); }
{ const e = elf(); at(e, 'sylvan_watch'); delete e.world.flags.guide_off; ok('no try-out before the grove falls', !C.jobOffers(e, 'sylvan_watch').some(j => j.id === 'canopy_tryout') && !C.tryoutHint(e, F));
  const h = C.newGame({ race: 'human', name: 'H' }); at(h, 'sylvan_watch'); S.markMet(h, F); S.changeStanding(h, F, 900, { ripple: false }); h.world.flags.guide_done = 1;
  ok('a human is not asked, invited or let in', !C.jobOffers(h, 'sylvan_watch').some(j => j.id === 'canopy_tryout') && !C.tryoutHint(h, F) && !S.invitations(h).some(o => o.faction === F) && !S.joinRank(h, F, { leave: true, force: true }).ok && !C.factionNext(h).some(x => x.faction === F)); }
for (const oath of ['people', 'forest', 'grove']) {
  const s = elf(1); S.markMet(s, F); ok('the Factions tab points at Sylvan Watch', C.factionNext(s).some(x => x.faction === F && x.at === 'sylvan_watch' && /Ringing Trees/.test(x.text)));
  at(s, 'sylvan_watch'); C.checkMoves(s); ok('Rhosyn asks in person', pend(s) === 'offer_canopy', pend(s)); C.chooseMove(s, 'take'); ok('the job starts and the Spires are on the map', C.jobActive(s, 'canopy_tryout') && C.isDiscovered(s, 'glasswood_spires'));
  at(s, 'glasswood_spires'); C.checkMoves(s); ok('the quiet stand waits there', pend(s) === 'fq_canopy_tryout', pend(s)); C.chooseMove(s, 'fight');
  const E = C.ENCOUNTERS.wander; ok('a night to hold against greyed beasts', E.monster && E.objective.type === 'survive' && E.enemies.every(x => /^Greyed /.test(x.name)) && C.encounterBuilds('wander').builds.length === 3);
  C.applyEncounterResult(s, 'wander', null, { won: true, kills: [], turns: 4 }); s.world.wander = null; at(s, 'sylvan_watch');
  const r = C.reportJob(s, 'canopy_tryout'); ok('the report asks about the roots, and Saltreach hears of it', r.ok && /roots/.test(r.text) && C.fireOf(s, 'saltreach').word === 'Listening', JSON.stringify(r).slice(0, 200));
  const o = C.offersHere(s)[0]; ok('she offers a place as a Watcher', o && o.faction === F && o.title === 'Watcher' && o.who === 'Captain Rhosyn', JSON.stringify(o));
  const j = C.acceptOffer(s, F); ok('taking it lights the beacon', j.ok && S.sworn(s) === F && pend(s) === 'fq_induct_canopy', pend(s)); const q = C.chooseMove(s, oath);
  ok('the oath gives the knot and is remembered', s.inventory.items.watchers_knot === 1 && s.world.flags.oath_canopy === oath && s.world.flags.inducted_canopy && /green cord/.test(q.text || JSON.stringify(q)));
  ok('it happens once', (C.checkMoves(s), pend(s) !== 'fq_induct_canopy')); ok('and says what comes next', /Rhosyn/.test(C.rankHint(s, F)));
  // a sworn Warden's world keeps turning: none of the human powers' systems trip over it
  let err = ''; try { for (let d = 0; d < 120; d++) { S.advanceDay(s, 1); if (d % 10 === 0) { C.lifeGreeting(s, 'sylvan_watch'); C.lifeHall(s, 'sylvan_watch'); C.factionNext(s); C.offers(s); C.relReport(s); C.summonsOpen(s); C.leadOptions(s); C.contracts && C.contracts(s, 'sylvan_watch'); C.nodeServices(s, 'sylvan_watch'); C.tavernVisit(s, 'sylvan_watch'); } } } catch (e) { err = e.stack.split('\n').slice(0, 3).join(' '); }
  ok('120 days as a Warden without a fault', !err, err); ok('no human summons came', !C.summonsOpen(s));
  const back = S.repair(JSON.parse(JSON.stringify(s))).state; ok('the rank and the fires survive a save', S.getRank(back, F).title === 'Watcher' && C.fireOf(back, 'saltreach').word === 'Listening'); }
{ const s = elf(1); at(s, 'felled_grove'); C.applyEncounterResult(s, 'grey_grove', null, { won: true, kills: [], turns: 3 }); ok('clearing Felled Grove moves Highcrown', C.fireOf(s, 'highcrown').word === 'Listening'); }
{ const mv = C.MOVES.filter(m => ['offer_canopy', 'fq_induct_canopy', 'fq_canopy_tryout'].includes(m.id)); ok('no numbers or labels in the words', mv.length === 3 && !/\d|\b(gray|dark|light path|moot|colour)\b/i.test(mv.map(m => m.setup + m.lines.map(l => l.text || l).join(' ') + m.options.map(o => o.label).join(' ')).join(' '))); }
console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
