// One-on-one talks in the halls (design/scene_polish.md, phase 4; data/hall_talks.js): ten people, three talks each, every one a scene with the
// leader's words as choices; offered in your own hall's room when the person is in, by rank (or the Watch's goodwill) and a few days apart,
// never twice; nothing for a rival's hall, nobody away, Marsh's talks before Dov Quill takes her room. Run: cd tests && node thall_talks.js | grep -v ^PASS
const w = require(process.env.LD || './real_ld.js')(); const C = w.GAME_CAMPAIGN, S = w.GAME_SAVE;
let fails = 0; const ok = (n, c, info) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c || !info ? '' : '  [' + info + ']')); if (!c) fails++; };
const fresh = () => { const st = C.newGame({ race: 'human' }); st.world.flags.guide_off = 1; return st; };
const HALL = { crown: 'crown_keep', syndicate: 'river_cities', synod: 'voldun', broken_banner: 'outlaws_rest', hearthwatch: 'hearthstone_priory' };
const P = C.HALL_TALKS.PLACE;
ok('ten people, three talks each', Object.keys(P).length === 10 && Object.keys(P).every(w => C.HALL_TALKS.count(w) === 3));
// every talk builds, gives the leader two choices, and every reply names someone on stage
for (const who of Object.keys(P)) for (let n = 1; n <= 3; n++) {
  const id = 'hall_' + who + '_' + n, s = C.sceneScript(fresh(), id); if (!s) { ok(id + ': builds', false); continue; }
  const ids = new Set(s.cast.map(c => c.id)), talks = s.steps.filter(x => x.talk), bad = [];
  talks.forEach(t => t.choose.forEach(o => (o.then || []).forEach(x => { const who2 = x.say || x.face || x.emote; if (who2 && !ids.has(who2)) bad.push(who2); })));
  ok(id + ': the leader gets two choices of three, each answered on stage', talks.length === 2 && talks.every(t => t.who === 'p0' && t.choose.length === 3 && t.choose.every(o => o.then && o.then.length)) && !bad.length, bad.join());
  ok(id + ': ' + who + ' speaks, and is named', s.steps.some(x => x.say === who) && s.cast.find(c => c.id === who).name !== who);
}
// standing in a hall on a day the person is in
const inOn = (st, place, room) => { for (let d = 0; d < 60; d++) { const r = C.lifeHall(st, place).find(x => x.id === room); if (r && r.open && !r.away) return true; st.world.day++; } return false; };
const sworn = (f, rank) => { const st = fresh(); S.joinRank(st, f, { force: true, leave: true }); for (let r = 1; r < rank; r++) S.promote(st, f, { force: true }); st.world.location = HALL[f]; return st; };
{ // the Crown's mentor: one talk per rank, a few days apart, never twice
  const st = sworn('crown', 2); ok('Harte is in on some day', inOn(st, 'crown_keep', 'mentor'));
  let t = C.hallTalkNext(st, 'crown_keep', 'mentor'); ok('rank 2: Harte\'s first talk is offered (' + (t && t.label) + ')', t && t.id === 'hall_harte_1' && /Sit down with/.test(t.label));
  ok('nothing in the inner room yet', !C.hallTalkNext(st, 'crown_keep', 'inner'));
  C.hallTalkDone(st, t.id); ok('heard: not offered again, and the second waits for rank 3', !C.hallTalkNext(st, 'crown_keep', 'mentor'));
  S.promote(st, 'crown', { force: true }); ok('rank 3, same day: still waits a few days', !C.hallTalkNext(st, 'crown_keep', 'mentor'));
  st.world.day += C.HALL_TALKS.GAP; inOn(st, 'crown_keep', 'mentor'); t = C.hallTalkNext(st, 'crown_keep', 'mentor');
  ok('rank 3, days later: the second talk', t && t.id === 'hall_harte_2');
  C.hallTalkDone(st, t.id); S.promote(st, 'crown', { force: true }); st.world.day += C.HALL_TALKS.GAP; inOn(st, 'crown_keep', 'mentor');
  ok('rank 4: the third', (C.hallTalkNext(st, 'crown_keep', 'mentor') || {}).id === 'hall_harte_3');
  inOn(st, 'crown_keep', 'inner'); ok('rank 4: Voss\'s first, in the inner room', (C.hallTalkNext(st, 'crown_keep', 'inner') || {}).id === 'hall_voss_1');
  const away = (() => { for (let d = 0; d < 60; d++) { const r = C.lifeHall(st, 'crown_keep').find(x => x.id === 'inner'); if (r.away) return true; st.world.day++; } return false; })();
  if (away) ok('nothing while Voss is away', !C.hallTalkNext(st, 'crown_keep', 'inner'));
  st.world.location = 'river_cities'; ok('nothing in a hall that is not yours', !C.hallTalkNext(st, 'river_cities', 'mentor') && !C.hallTalkNext(st, 'river_cities', 'inner'));
}
{ // Marsh: her three talks come by rank 3, before Dov Quill takes the room
  const st = sworn('syndicate', 3); inOn(st, 'river_cities', 'mentor'); let t = C.hallTalkNext(st, 'river_cities', 'mentor');
  ok('rank 3: Marsh\'s first', t && t.id === 'hall_marsh_1'); C.hallTalkDone(st, t.id); st.world.day += C.HALL_TALKS.GAP; inOn(st, 'river_cities', 'mentor');
  t = C.hallTalkNext(st, 'river_cities', 'mentor'); ok('rank 3: her second', t && t.id === 'hall_marsh_2'); C.hallTalkDone(st, t.id); st.world.day += C.HALL_TALKS.GAP; inOn(st, 'river_cities', 'mentor');
  ok('rank 3: her third, before she leaves the room', (C.hallTalkNext(st, 'river_cities', 'mentor') || {}).id === 'hall_marsh_3');
  S.promote(st, 'syndicate', { force: true }); const r = C.lifeHall(st, 'river_cities').find(x => x.id === 'mentor');
  ok('rank 4: Dov Quill has the room, and no talk of Marsh\'s is offered there', !/Marsh/.test(r.who || '') && !(C.hallTalkNext(st, 'river_cities', 'mentor') || { who: '' }).who.includes('marsh'));
}
{ // the Hearthwatch goes by goodwill
  const st = fresh(); st.world.location = 'hearthstone_priory'; st.world.flags.hw_tryout = 1;
  ok('no goodwill: no talk with Teodor', !C.hallTalkNext(st, 'hearthstone_priory', 'mentor'));
  S.changeGoodwill(st, 500, 'test'); inOn(st, 'hearthstone_priory', 'mentor'); const t = C.hallTalkNext(st, 'hearthstone_priory', 'mentor');
  ok('trusted: Teodor\'s first (' + (t && t.id) + ')', t && t.id === 'hall_teodor_1'); inOn(st, 'hearthstone_priory', 'inner');
  ok('trusted fully: Agathe\'s first', (C.hallTalkNext(st, 'hearthstone_priory', 'inner') || {}).id === 'hall_agathe_1');
}
{ // saves: heard talks are kept, and an old save has none
  const st = sworn('synod', 4); C.hallTalkDone(st, 'hall_vell_1'); const back = S.repair(JSON.parse(JSON.stringify(st))) || JSON.parse(JSON.stringify(st));
  ok('a heard talk survives a save and load', ((back.world || st.world).hallTalk || {}).hall_vell_1 !== undefined);
  const old = fresh(); delete old.world.hallTalk; ok('an old save has heard nothing, and nothing breaks', C.hallTalksHeard(old, 'vell') === 0);
  ok('only hall talks can be marked', !C.hallTalkDone(st, 'opening_human'));
}
console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
