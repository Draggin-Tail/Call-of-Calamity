// Beyond the halls, phase 1 (design/faction_life_dialogue.md): the written tavern keepers' topics and memory.
// Run: cd tests && node tfolk_talk.js | grep -v ^PASS
let fails = 0; const ok = (n, c, info) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c || !info ? '' : '  [' + info + ']')); if (!c) fails++; };
const w = require(process.env.LD || './real_ld.js')(); const C = w.GAME_CAMPAIGN, S = w.GAME_SAVE;
const fresh = () => { const st = C.newGame({ race: 'human', name: 'T' }); st.world.flags.guide_off = 1; st.world.rbNext = 1e9; st.world.day = 10; C.attackTick = () => {}; return st; };
const at = (st, id, fam) => { st.world.location = id; st.world.tvKnown = st.world.tvKnown || {}; st.world.tvKnown[id] = fam; return st; };
const ID = 'wayfarers_rest', KEY = 'keeper:' + ID;

ok('the folk data checks pass', C.validateFolk().length === 0, C.validateFolk().join('; '));
ok('the other data checks still pass', C.validate().length === 0 && C.validateTalk().length === 0 && C.validateLife().length === 0);
ok('all fifteen keepers are written', Object.keys(C.KEEPERS).length === 15 && Object.keys(C.FOLK).length === 15);
ok('every written topic is in the dossier lore', Object.values(C.FOLK).every(P => ['past', 'belief', 'reason', 'people', 'war', 'peace'].every(k => Object.values(C.LORE).some(l => l.text.indexOf(P.name + ',') === 0 && l.text.indexOf(P.text[k]) > 0))));

{ const st = fresh(); at(st, ID, 0); const f = C.folkAt(st, ID); ok('the keeper is there to talk to', f && f.key === KEY && f.name === C.KEEPERS[ID].name, JSON.stringify(f));
  ok('not when you are elsewhere', !C.folkAt(at(fresh(), 'crown_keep', 0), ID));
  const t = C.folkTalk(st, KEY), o = id => t.topics.find(x => x.id === id);
  ok('a stranger can ask who and what', o('past').open && o('belief').open && !o('reason').open && !o('people').open && !o('war').open, JSON.stringify(t.topics.map(x => x.open)));
  ok('closed topics say what is needed', o('reason').need && o('war').need && o('war').need !== o('reason').need);
  const r = C.folkAsk(st, KEY, 'past'); ok('asking gives the keeper\'s own words', r && r.text === C.FOLK[KEY].text.past && r.first, JSON.stringify(r));
  ok('and it goes in the dossier', r.learned && Object.keys(C.dossier(st, C.FOLK[KEY].faction).entries || {}).length >= 0 && JSON.stringify(st.world.dossier || {}).indexOf('folk_') > 0);
  ok('asking again is not first', C.folkAsk(st, KEY, 'past').first === false);
  ok('a closed topic gives nothing', C.folkAsk(st, KEY, 'war') === null);
  ok('no memory for a stranger', C.folkTalk(st, KEY).memory === null); }

{ const st = fresh(); at(st, ID, 3); const t = C.folkTalk(st, KEY);
  ok('a known face opens the reasons and the people', t.topics.find(x => x.id === 'reason').open && t.topics.find(x => x.id === 'people').open && !t.topics.find(x => x.id === 'war').open); }

{ const st = fresh(); at(st, ID, 7); const own = C.factionOwner(st, ID);
  const t = C.folkTalk(st, KEY), wr = t.topics.find(x => x.id === 'war');
  ok('a regular opens the last topic', wr.open);
  ok('quiet times ask about the quiet', /quiet/i.test(wr.label), wr.label);
  C.relAtWar = (s, a, b) => a === own || b === own; const t2 = C.folkTopics(st, KEY).find(x => x.id === 'war');
  ok('war times ask about the war', /war/i.test(t2.label) && !/quiet/i.test(t2.label), t2.label);
  const r = C.folkAsk(st, KEY, 'war'); ok('and the war voice answers', r.text === C.FOLK[KEY].text.war, r.text);
  C.relAtWar = () => false; const r2 = C.folkAsk(st, KEY, 'war'); ok('the quiet voice answers in peace', r2.text === C.FOLK[KEY].text.peace); }

{ const st = fresh(); at(st, ID, 7); ok('a regular with no deeds hears no summing up', C.folkTalk(st, KEY).memory === null);
  C.deed(st, 'crown', 'light', 4); C.deed(st, 'synod', 'light', 2); st.world.day = 11; const t = C.folkTalk(st, KEY);
  ok('kind deeds earn the kind line', t.memory === C.FOLK[KEY].text.light, t.memory);
  ok('the same day says the same', C.folkTalk(st, KEY).memory === t.memory);
  st.world.day = 12; ok('it is not repeated the next day', C.folkTalk(st, KEY).memory === null);
  C.deed(st, 'syndicate', 'dark', 12); st.world.day = 13; ok('a changed picture is told again', C.folkTalk(st, KEY).memory === C.FOLK[KEY].text.dark, String(C.folkTalk(st, KEY).memory));
  st.world.day = 50; ok('and again after a month', C.folkTalk(st, KEY).memory === C.FOLK[KEY].text.dark); }

{ const st = fresh(); at(st, ID, 7); st.world.tvKeep = { [ID]: { owner: null, gen: 1, last: null } };
  ok('a keeper who has been replaced has no topics', C.folkAt(st, ID) === null); }

{ const st = fresh(); at(st, ID, 7); C.folkAsk(st, KEY, 'past'); const j = JSON.parse(JSON.stringify(st)); const r = S.repair(j);
  ok('a saved game comes back with what you heard', ((r && r.state) || j).world.folk.know[KEY].topics.past > 0); }
{ const st = fresh(); st.world.folk = []; S.repair(st); at(st, ID, 0); ok('a broken folk record is mended', C.folkTalk(st, KEY) && !Array.isArray(st.world.folk)); }

console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
