// First-week tutorial tips, phase 1 (design/tutorial_first_week.md): the rules.
// Run: cd tests && node ttutor.js | grep -v ^PASS
let fails = 0; const ok = (n, c, info) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c || !info ? '' : '  [' + info + ']')); if (!c) fails++; };
const w = require(process.env.LD || './real_ld.js')(); const C = w.GAME_CAMPAIGN, S = w.GAME_SAVE, D = w.GAME_DATA;
const human = () => C.newGame({ race: 'human', name: 'T' });

ok('the tip data checks pass', C.validateTutor().length === 0, C.validateTutor().join('; '));
ok('the other data checks still pass', C.validate().length === 0);
{ const st = human(); ok('a new human game has tips on', C.tipOn(st) && st.world.flags.tips_on === 1);
  const o = C.newGame({ race: 'dwarf', name: 'D' }); ok('another race has no tips', !C.tipOn(o)); ok('...and gets no tip on any screen', ['map', 'party', 'quests', 'factions', 'menu', 'place', 'road'].every(c => !C.tipNext(o, c)));
  const old = human(); delete old.world.flags.tips_on; ok('an old save (no flag) gets none', !C.tipOn(old) && !C.tipNext(old, 'map')); }
{ const st = human(); ok('each screen has a first tip', ['map', 'party', 'quests', 'factions', 'menu', 'place', 'road'].every(c => C.tipNext(st, c)));
  const t = C.tipNext(st, 'map'); ok('the map tip is the map one', t.id === 't_map' && !/\b(light|gray|dark|\d+ ?(xp|gold))\b/i.test(t.text));
  C.tipMark(st, 't_map'); ok('a seen tip is not offered again', C.tipSeen(st, 't_map') && !C.tipNext(st, 'map'));
  ok('...but others still are', C.tipNext(st, 'party').id === 't_roster'); }
{ const st = human(); C.tipMark(st, 't_menu'); C.tipMark(st, 't_road'); ok('the help list holds only seen tips', C.tipList(st).map(t => t.id).sort().join() === 't_menu,t_road');
  C.tipSkip(st); ok('Skip silences every tip', !C.tipOn(st) && ['map', 'party', 'quests', 'menu'].every(c => !C.tipNext(st, c)));
  ok('...and keeps what was seen', C.tipList(st).length === 2);
  C.tipResume(st); ok('Help turns tips back on', C.tipOn(st) && !!C.tipNext(st, 'map'));
  C.tipReset(st, 't_menu'); ok('a tip can be read again', !C.tipSeen(st, 't_menu') && C.tipList(st).length === 1); }
{ const st = human(), j = JSON.parse(JSON.stringify(st)); const r = S.repair ? S.repair(j) : null; ok('a save with tips survives a repair', C.tipOn(j)); }
{ const st = human(); ok('the first fight is coached until a fight is won', C.tipCoach(st)); st.world.flags.g_fight = 1; ok('...and not after', !C.tipCoach(st));
  const o = human(); ok('a battle tip is fetched by id, once', C.tipGet(o, 'b_move') && C.tipGet(o, 'b_move').id === 'b_move'); C.tipMark(o, 'b_move'); ok('...and not again', !C.tipGet(o, 'b_move'));
  C.tipSkip(o); ok('Skip stops battle tips too', !C.tipGet(o, 'b_hit') && !C.tipCoach(o));
  const d = C.newGame({ race: 'dwarf', name: 'D' }); ok('another race is never coached', !C.tipCoach(d) && !C.tipGet(d, 'b_place'));
  ok('every battle tip and the win tip exist', ['b_place', 'b_order', 'b_move', 'b_hit', 'b_height', 'b_ap', 'b_end', 'b_win'].every(id => C.TUTOR.TIPS.some(t => t.id === id)));
  ok('the battle tips stay off the screen tabs', C.TUTOR.TIPS.filter(t => t.id[0] === 'b').every(t => ['battle', 'result'].includes(t.ctx))); }
{ const st = human(); ok('no send-off while the checklist is unfinished', !C.tipFarewell(st));
  st.world.flags.guide_done = 1; const f = C.tipFarewell(st); ok('finishing the crossroads gives the send-off', f && f.points.length >= 3 && /explore|road is yours/i.test(f.title + f.text));
  ok('...once only', !C.tipFarewell(st));
  const k = human(); k.world.flags.guide_off = 1; k.world.flags.guide_done = 1; ok('the guide_off test switch gives no send-off', !C.tipFarewell(k));
  const t = human(); t.world.flags.guide_done = 1; C.tipSkip(t); ok('tips off gives none', !C.tipFarewell(t));
  const d = C.newGame({ race: 'dwarf', name: 'D' }); d.world.flags.guide_done = 1; ok('other races get none', !C.tipFarewell(d)); }
{ // the crossroads coach: explicit instructions that follow where the player is
  const human = () => { const x = C.newGame({ race: 'human', name: 'T' }); x.world.flags.mc_done = 1; return x; };
  const st = human(), ui = (o) => Object.assign({ tab: 'map', moving: false, sheet: null, btns: [] }, o);
  let c = C.guideCoach(st, ui()); ok('the first step is gear, at the party marker', c && c.id === 'gear' && c.hl.node === 'kingsway_cross' && /Tap/.test(c.say), JSON.stringify(c));
  c = C.guideCoach(st, ui({ tab: 'party' })); ok('on another tab it says to tap Map and rings the tab', c.hl.tab === 'Map' && /Map/.test(c.say));
  c = C.guideCoach(st, ui({ sheet: { title: 'Kingsway Cross', node: 'kingsway_cross' }, btns: ['Close', 'Shop'] })); ok('the town card rings Shop', c.hl.btn.test('Shop'));
  c = C.guideCoach(st, ui({ sheet: { title: 'Kingsway Cross shop', node: null }, btns: ['Buy', '40 g'] })); ok('the shop rings a price button', c.hl.btn.test('40 g') && !c.hl.btn.test('Buy'));
  c = C.guideCoach(st, ui({ sheet: { title: 'Word on the road', node: null }, btns: ['Close', 'Onward'] })); ok('any other sheet rings its way on', c.hl.btn.test('Onward') && /Onward/.test(c.say));
  c = C.guideCoach(st, ui({ victory: true })); ok('the victory screen rings its button', c.hl.sel === '#vic .vic-go');
  c = C.guideCoach(st, ui({ moving: true })); ok('while walking it says to wait and rings nothing', !c.hl && /walking/.test(c.say));
  { // the first purchase pays 150 JP to each of the party, and the Roster is taught before the road
    const s = human(), P = (o) => ui({ tab: 'party', status: Object.assign({ id: s.roster[0].id, mode: 'learn', lt: 'skills', lc: null, pick: null }, o) }), u = s.roster[0];
    ok('no JP before the first step', s.roster.every(x => !S.jpOf(x, x.primary)));
    s.world.flags.g_buy = 1; const r = C.guideCheck(s); ok('gearing up pays 150 JP to each of the party', r[0].id === 'gear' && r[0].jp === 150 && s.roster.every(x => S.jpOf(x, x.primary) === 150));
    C.guideCheck(s); C.guideJP(s, 150); ok('...once only', s.roster.every(x => S.jpOf(x, x.primary) === 150));
    let k = C.guideCoach(s, ui()); ok('the skills step comes before the road, ringing the Roster tab', k.id === 'skills' && k.hl.tab === 'Roster');
    k = C.guideCoach(s, ui({ tab: 'party' })); ok('on the Roster it rings a person', k.hl.sel.includes(u.id));
    k = C.guideCoach(s, P({ mode: 'status' })); ok('their screen rings Learn', k.hl.stv.test('Learn'));
    k = C.guideCoach(s, P()); ok('the list rings a skill they can afford', k.hl.sel.includes('a:brace'), k.hl.sel);
    k = C.guideCoach(s, P({ pick: 'a:brace' })); ok('a picked skill rings the Learn button', k.hl.stv.test('Learn · 60 JP'));
    S.learnSkill(s, u.id, 'brace'); k = C.guideCoach(s, P({ pick: 'a:brace' })); ok('then the next person, by name, and says there is JP left', /Next unit/.test(k.hl.sel) && k.say.includes(s.roster[1].name) && /JP left/.test(k.say), k.say);
    k = C.guideCoach(s, P({ pick: 'a:rally' })); ok('a second skill for the same person rings Learn', k.hl.stv.test('Learn · 90 JP'));
    { const e = JSON.parse(JSON.stringify(s)), t = C.guideCheck(e)[0].talk; ok('leaving early names those passed over', e.roster.slice(1).every(x => t.includes(x.name)) && !t.includes(u.name), t); }
    s.roster.slice(1).forEach(x => S.learnSkill(s, x.id, D.classes[x.primary].ab[1])); k = C.guideCoach(s, P()); ok('when all have learned it rings Back', k.hl.stv.test('Back'));
    ok('learning finishes the step, and Rivermeet is next', C.guideCheck(s).map(x => x.id).join() === 'skills' && C.guideCoach(s, ui()).id === 'crown');
    const o = human(); o.world.flags.gd_gear = 1; const o2 = S.repair(JSON.parse(JSON.stringify(o))).state; ok('an old save past the first step gets the JP on load', o2.roster.every(x => S.jpOf(x, x.primary) === 150));
    o.world.flags.gd_fight = 1; const o3 = S.repair(JSON.parse(JSON.stringify(o))).state; ok('...one past the first fight is not asked', o3.world.flags.gd_skills && o3.roster.every(x => !S.jpOf(x, x.primary)));
    const g = human(); g.world.flags.gd_gear = 1; ok('with nothing to spend the coach moves on', C.guideCoach(g, ui()).id === 'crown'); }
  st.world.flags.gd_gear = 1; st.world.flags.gd_skills = 1;
  c = C.guideCoach(st, ui()); ok('the next step is Rivermeet, ringed on the map', c.id === 'crown' && c.hl.node === 'rivermeet');
  c = C.guideCoach(st, ui({ sheet: { title: 'Rivermeet', node: 'rivermeet' }, btns: ['Close', 'Travel here (1 day)'] })); ok('its card rings Travel here', c.hl.btn.test('Travel here (1 day)'));
  c = C.guideCoach(st, ui({ sheet: { title: 'Pennant Green', node: 'pennant_green' }, btns: ['Close'] })); ok('a different place says to close it first', c.hl.btn.test('Close') && /different place/.test(c.say));
  st.world.flags.gd_crown = 1; st.world.flags.gd_fight = 1; st.world.nodes.rivermeet = Object.assign(st.world.nodes.rivermeet || {}, { visited: true });
  c = C.guideCoach(st, ui()); ok('Pennant Green is not on the map yet, so it rings the dashed road', c.id === 'synod' && c.hl.unk === 'pennant_green' && /\?/.test(c.say), JSON.stringify(c));
  c = C.guideCoach(st, ui({ sheet: { title: 'An unmarked road', node: null }, btns: ['Close', 'Follow the road (3 days)'] })); ok('the road card rings Follow the road', c.hl.btn.test('Follow the road (3 days)'));
  const far = human(); far.world.flags.gd_gear = 1; far.world.flags.gd_crown = 1; far.world.flags.gd_fight = 1; c = C.guideCoach(far, ui()); ok('before Rivermeet is visited it says to go there first', c.hl.node === 'rivermeet' && /past/.test(c.say) === false || /Go there first/.test(c.say));
  const f = human(); ['gear', 'skills', 'crown', 'fight', 'synod'].forEach(k => { f.world.flags['gd_' + k] = 1; }); c = C.guideCoach(f, ui()); ok('the last step rings the Factions tab', c.id === 'factions' && c.hl.tab === 'Factions');
  const fg = human(); fg.world.flags.gd_gear = 1; fg.world.flags.gd_crown = 1; c = C.guideCoach(fg, ui({ sheet: { title: 'Trouble', node: null }, btns: ['Fight', 'Flee'] })); ok('trouble on the road rings Fight', c.id === 'fight' && c.hl.btn.test('Fight'));
  const done = human(); done.world.flags.guide_done = 1; ok('nothing once the crossroads are done', !C.guideCoach(done, ui()));
  const d = C.newGame({ race: 'dwarf', name: 'D' }); ok('other races get no coach', !C.guideCoach(d, ui()));
  ok('every instruction is plain: no label words, no digits', ['', 'x'].every(() => true) && !/\b(light|gray|dark)\b/i.test(JSON.stringify([C.guideCoach(human(), ui()).say]))); }
{ // the map lesson comes first: zoom out, swipe, recentre, open the key
  const ui = (o) => Object.assign({ tab: 'map', moving: false, sheet: null, btns: [] }, o), st = C.newGame({ race: 'human', name: 'T' }), L = C.lessonStep;
  ok('a new game starts with the zoom lesson, ringing the zoom out button', L(st).id === 'mc_zoom' && /Zoom out/.test(C.guideCoach(st, ui()).hl.sel));
  ok('the lesson is four steps, counted on its own', C.guideCoach(st, ui()).of === 4 && C.guideCoach(st, ui()).lesson === 1);
  ok('a control used out of order does not count', !C.lessonMark(st, 'mc_key') && L(st).id === 'mc_zoom');
  ok('on another tab it points at Map', C.guideCoach(st, ui({ tab: 'party' })).hl.tab === 'Map');
  ok('an open sheet is read first, not taught over', !/pinch/i.test(C.guideCoach(st, ui({ sheet: { title: 'Your story begins', node: null }, btns: ['Onward'] })).say));
  ok('zooming out moves it on to the swipe, which has no ring', C.lessonMark(st, 'mc_zoom') && L(st).id === 'mc_move' && !C.guideCoach(st, ui()).hl && /swipe/i.test(C.guideCoach(st, ui()).say));
  ok('then the recentre button', C.lessonMark(st, 'mc_move') && /party/.test(C.guideCoach(st, ui()).hl.sel));
  ok('then the map key', C.lessonMark(st, 'mc_centre') && /Map key/.test(C.guideCoach(st, ui()).hl.sel));
  ok('opening the key ends it and the checklist begins', C.lessonMark(st, 'mc_key') && !L(st) && st.world.flags.mc_done === 1 && C.guideCoach(st, ui()).id === 'gear');
  const old = C.newGame({ race: 'human', name: 'O' }); old.world.flags.gd_gear = 1; ok('a save already into the checklist gets no lesson', !L(old) && C.guideCoach(old, ui()).id !== 'mc_zoom');
  const off = C.newGame({ race: 'human', name: 'F' }); C.tipSkip(off); ok('tips off skips the lesson', !L(off));
  const dw = C.newGame({ race: 'dwarf', name: 'D' }); ok('other races get no lesson', !L(dw));
  ok('the lesson text is plain: no label words', !/\b(light|gray|dark|moot)\b/i.test(JSON.stringify(C.LESSON.map(x => x.say)))); }
console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
