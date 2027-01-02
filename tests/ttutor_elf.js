// The wood elf start (design/wood_elf_start.md, phase 1): the rules. Run: cd tests && node ttutor_elf.js | grep -v ^PASS
let fails = 0; const ok = (n, c, info) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c || !info ? '' : '  [' + info + ']')); if (!c) fails++; };
const w = require('./real_ld.js')(); const C = w.GAME_CAMPAIGN, S = w.GAME_SAVE;
const elf = () => { const s = C.newGame({ race: 'wood_elf', name: 'T' }); s.world.rbNext = 1e9; return s; }, ui = o => Object.assign({ tab: 'map', moving: false, sheet: null, btns: [] }, o);
const goTo = (st, id) => { st.world.wander = null; st.world.location = id; (st.world.nodes[id] = st.world.nodes[id] || {}).visited = true; };
ok('data checks pass', !C.validateTutor().length && !C.validate().length, C.validateTutor().concat(C.validate()).join('; '));
{ const st = elf(); ok('starts at Seedwatch with a scout, a squire and an acolyte, and no ties', st.world.location === 'seedwatch' && st.roster.map(u => u.primary).join() === 'scout,squire,acolyte' && ['canopy', 'crown', 'syndicate'].every(f => !S.getStanding || !S.getStanding(st, f)));
  ok('has tips and the map lesson, like a human', C.tipOn(st) && !!C.lessonStep(st) && !st.world.flags.guide_none);
  ok('no loggers in the opening', !/logger|axe/i.test(st.world.flags.opening));
  ok('Seedwatch has a shop', C.NODES.seedwatch.shop.length >= 4 && C.nodeServices(st, 'seedwatch').shop, String(C.NODES.seedwatch.shop.length));
  st.world.flags.mc_done = 1; let c = C.guideCoach(st, ui()); ok('the coach starts at Seedwatch', c.id === 'gear' && c.hl.node === 'seedwatch' && c.title === 'The fallen grove', JSON.stringify(c));
  st.world.flags.g_buy = 1; let r = C.guideCheck(st); ok('gearing up pays the same JP', r[0].jp === 150);
  st.world.flags.gd_skills = 1; c = C.guideCoach(st, ui()); ok('then the grove, already on the map', c.id === 'fight' && c.hl.node === 'greatwood', JSON.stringify(c));
  // early walks do not tick anything: the story has not happened yet
  const e = elf(); goTo(e, 'sylvan_watch'); ok('Sylvan Watch before the grove falls says nothing', !C.guideCheck(e).length);
  // another won fight does not use up the guided one
  st.world.flags.g_fight = 1; const wd = C.rollWander(st, 'seedwatch', 'greatwood', 1), E = wd.enc;
  ok('the Greatwood brings three greyed wolves, softened, you first', E.enemies.length === 3 && E.enemies.every(x => x.primary === 'dire_wolf' && /^Greyed /.test(x.name)) && E.ease.hp === 0.5 && !E.firstStrike && E.enemyFaction === 'wild');
  const b = C.encounterBuilds('wander', null, st); if (b) ok('each has one skill', b.builds.every(x => x.skills.length === 1), JSON.stringify(b.builds.map(x => [x.primary, x.skills])));
  goTo(st, 'greatwood'); C.ENCOUNTERS._t = E; C.applyEncounterResult(st, '_t', null, { won: true, kills: [], turns: 3 });
  ok('the win marks the grove, not the debt-collectors', st.world.flags.g_grove && !st.world.flags.g_collectors);
  r = C.guideCheck(st); ok('...and tells of it', r.map(x => x.id).join() === 'fight' && /Caedran/.test(r[0].talk));
  const n = C.rollWander(st, 'seedwatch', 'greatwood', 1); ok('the guided fight comes once', !n || n.text !== C.GUIDES.wood_elf.foes.text);
  ok('next is Sylvan Watch', C.guideCoach(st, ui()).hl.node === 'sylvan_watch');
  goTo(st, 'sylvan_watch'); r = C.guideCheck(st); ok('the Wardens speak there', r.map(x => x.id).join() === 'watch' && C.isDiscovered(st, 'thornwarden_keep'));
  c = C.guideCoach(st, ui()); ok('next is Tanglewick', c.id === 'ashbark' && JSON.stringify(c.hl).includes('tanglewick'), JSON.stringify(c));
  goTo(st, 'tanglewick'); r = C.guideCheck(st); ok('Caedran speaks there', r.map(x => x.id).join() === 'ashbark' && C.isDiscovered(st, 'thistledown'));
  st.world.flags.g_factions = 1; const g = st.inventory.gold; r = C.guideCheck(st); ok('the last step pays the purse and ends it', st.inventory.gold === g + 50 && st.world.flags.guide_done === 1);
  const f = C.tipFarewell(st); ok('the send-off is the forest one', /forest/.test(f.title)); }
ok('no label words or colour in the texts', !/\b(gray|dark|colour|moot)\b/i.test(JSON.stringify([C.STARTS.wood_elf.opening, C.GUIDES.wood_elf, C.GUIDE_FOES_ELF.text]) + C.GUIDE_ELF.map(x => typeof x.talk === 'string' ? x.talk : '').join()));
{ const o = elf(); ['tips_on'].forEach(k => delete o.world.flags[k]); o.world.flags.guide_none = 1; o.world.location = 'sylvan_watch'; const r = S.repair(JSON.parse(JSON.stringify(o))).state;
  ok('an old wood elf save sees no checklist', C.guideState(r).off && !C.guideCoach(r, ui()) && !C.guideCheck(r).length && r.world.location === 'sylvan_watch'); }
{ // Felled Grove: the blight for wood elves, the loggers for everyone else (user, 2026-12-27)
  const s = elf(), h = C.newGame({ race: 'human', name: 'H' }); goTo(s, 'felled_grove'); goTo(h, 'felled_grove');
  ok('wood elves meet greyed beasts at Felled Grove', C.nodeServices(s, 'felled_grove').encounter === 'grey_grove' && /grey/.test(C.placeDesc(s, 'felled_grove')));
  ok('...others still meet the loggers', C.nodeServices(h, 'felled_grove').encounter === 'felled_grove' && /loggers/.test(C.placeDesc(h, 'felled_grove')));
  const b = C.encounterBuilds('grey_grove'); ok('...a bear and two wolves, all greyed', b.builds.map(x => x.primary).join() === 'cave_bear,dire_wolf,dire_wolf' && b.builds.every(x => /^Greyed /.test(x.name)) && b.map === 'felled_grove');
  const c0 = (s.factions.standing || {}).canopy || 0; C.applyEncounterResult(s, 'grey_grove', null, { won: true, kills: [], turns: 3 });
  ok('...won once, and the Wardens notice', !C.nodeServices(s, 'felled_grove').encounter && ((s.factions.standing || {}).canopy || 0) > c0, JSON.stringify(s.factions.standing)); }
{ // the Greatwood has a first-visit scene of its own (first_scenes_lands.js): it must not play over the fall of the grove, and comes on a later visit
  const s = elf(), f = s.world.flags; s.world.location = 'seedwatch'; ok('the Greatwood\'s own scene waits while the grove stands', !C.firstWaiting(s, 'greatwood') && !C.firstWarning(s, ['greatwood']));
  const w1 = C.rollWander(s, 'seedwatch', 'greatwood', 1); ok('the first walk there is the grove\'s fight, with no other scene', w1 && w1.kind === 'fight' && !C.firstScene(w1) && w1.enc.guideFoes === 'g_grove' && w1.enc.enemies.every(e => /^Greyed /.test(e.name)) && !C.firstAfterScene('wander', { won: true }), JSON.stringify(w1 && [w1.kind, w1.first, w1.enc && w1.enc.guideFoes]));
  s.world.wander = null; f.g_grove = 1; (s.world.nodes.greatwood = s.world.nodes.greatwood || {}).visited = true; ok('...nor right after it', !C.firstWaiting(s, 'greatwood'));
  f.guide_done = 1; ok('once the guide is done the scene waits there, though the place is known', C.firstWaiting(s, 'greatwood'));
  const w2 = C.rollWander(s, 'seedwatch', 'greatwood', 1); ok('...and plays on the next visit', w2 && w2.kind === 'first' && C.firstScene(w2) === 'first_greatwood', JSON.stringify(w2 && w2.kind));
  const h = C.newGame({ race: 'human', name: 'H' }); h.world.rbNext = 1e9; const w3 = C.rollWander(h, 'kingsway_cross', 'golden_reach', 1); ok('the human guided fight keeps the scene written for it', w3 && w3.kind === 'first' && C.firstScene(w3) === 'first_golden_reach' && !!w3.enc.guideFoes, JSON.stringify(w3 && [w3.kind, w3.enc && w3.enc.guideFoes])); }
{ const d = C.newGame({ race: 'dwarf', name: 'D' }); ok('a dwarf has none', C.guideState(d).off && !C.tipOn(d)); }
console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
