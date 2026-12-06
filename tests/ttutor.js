// First-week tutorial tips, phase 1 (design/tutorial_first_week.md): the rules.
// Run: cd tests && node ttutor.js | grep -v ^PASS
let fails = 0; const ok = (n, c, info) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c || !info ? '' : '  [' + info + ']')); if (!c) fails++; };
const w = require(process.env.LD || './real_ld.js')(); const C = w.GAME_CAMPAIGN, S = w.GAME_SAVE;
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
console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
