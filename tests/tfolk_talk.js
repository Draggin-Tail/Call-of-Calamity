// Beyond the halls, phase 1 (design/faction_life_dialogue.md): the written tavern keepers' topics and memory.
// Run: cd tests && node tfolk_talk.js | grep -v ^PASS
let fails = 0; const ok = (n, c, info) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c || !info ? '' : '  [' + info + ']')); if (!c) fails++; };
const w = require(process.env.LD || './real_ld.js')(); const C = w.GAME_CAMPAIGN, S = w.GAME_SAVE;
const fresh = () => { const st = C.newGame({ race: 'human', name: 'T' }); st.world.flags.guide_off = 1; st.world.rbNext = 1e9; st.world.day = 10; C.attackTick = () => {}; return st; };
const at = (st, id, fam) => { st.world.location = id; st.world.tvKnown = st.world.tvKnown || {}; st.world.tvKnown[id] = fam; return st; };
const ID = 'wayfarers_rest', KEY = 'keeper:' + ID;

ok('the folk data checks pass', C.validateFolk().length === 0, C.validateFolk().join('; '));
ok('the other data checks still pass', C.validate().length === 0 && C.validateTalk().length === 0 && C.validateLife().length === 0);
ok('all fifteen keepers, five wanderers, three informants and twelve regulars are written', Object.keys(C.KEEPERS).length === 15 && Object.keys(C.FOLK).length === 35);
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

// ---- phase 2: wanderers and informants ----
const wander = (st, id) => { const place = Object.keys(C.NODES).find(p => { st.world.location = p; return C.npcAt(st, p).some(n => n.id === id); }); if (!place) { for (let d = 11; d < 80; d++) { st.world.day = d; const q = C.NPCS[id].route.find(p => C.NODES[p] && C.npcAt(st, p).some(n => n.id === id)); if (q) { st.world.location = q; return q; } } } return place; };
{ const st = fresh(); const pl = wander(st, 'tobb'); ok('Tobb can be found on his route', !!pl);
  const k = 'npc:tobb', f = C.folkPeople(st, pl); ok('he is offered as someone to talk to', f.some(x => x.key === k && x.word === 'a stranger to them'), JSON.stringify(f));
  let t = C.folkTalk(st, k), o = id => t.topics.find(x => x.id === id);
  ok('a stranger only gets who and what', o('past').open && o('belief').open && !o('reason').open && !o('war').open);
  ok('and the need is worded for a pedlar, not a tavern', /do not know you yet/.test(o('reason').need) && !/regular/.test(o('war').need), o('war').need);
  const r = C.folkAsk(st, k, 'belief'); ok('he answers and it is told for the dossier', r && r.text === C.FOLK[k].text.belief && r.learned);
  st.world.npcMet = { tobb: 1 }; t = C.folkTalk(st, k); ok('one meeting opens reasons and people', t.topics.find(x => x.id === 'reason').open && !t.topics.find(x => x.id === 'war').open && t.word === 'a face they know');
  st.world.npcMet = { tobb: 3 }; t = C.folkTalk(st, k); ok('three opens the war topic and the summing up', t.topics.every(x => x.open) && t.word === 'a friend of the road');
  C.deed(st, 'crown', 'light', 6); st.world.day += 1; wander(st, 'tobb'); ok('and he sums up your deeds', C.folkTalk(st, k).memory === C.FOLK[k].text.light, String(C.folkTalk(st, k).memory));
  const far = Object.keys(C.NODES).find(p => !C.npcAt(st, p).some(n => n.id === 'tobb')); st.world.location = far; ok('away from him you cannot ask', C.folkTalk(st, k) === null && C.folkAsk(st, k, 'past') === null); }
{ const st = fresh(); const ids = Object.keys(C.NPCS).filter(x => x !== 'dov'); ok('every wanderer but Dov is findable and has all topics', ids.every(id => { const s2 = fresh(); const pl = wander(s2, id); return pl && C.folkTalk(s2, 'npc:' + id).topics.length === 5; })); ok('Dov has none here', !C.FOLK['npc:dov']); }
{ const st = fresh(); const I = C.INFORMANTS.pell; C.learn(st, C.FOLK['keeper:wayfarers_rest'] && 'folk_' + 'x', 'x'); C.learn(st, Object.keys(C.LORE).find(k => /^folk_/.test(k)), 'x');
  st.world.location = I.at; st.world.dossier.secrets[I.sid] = 1;
  const f = C.folkPeople(st, I.at); ok('an informant who has something for you is offered', f.some(x => x.key === 'inf:pell'), JSON.stringify(f) + JSON.stringify(C.informantAt(st, I.at)));
  let t = C.folkTalk(st, 'inf:pell'); ok('before you hear them out they only say who and what', t && t.topics.filter(x => x.open).length === 2 && t.word === 'a stranger to them');
  C.informantAct(st, I.at, 'pell', 'listen'); t = C.folkTalk(st, 'inf:pell'); ok('once heard out, they open up', t.topics.every(x => x.open) && /trust/.test(t.word), t.word);
  ok('their lines go in the dossier', C.folkAsk(st, 'inf:pell', 'reason').learned);
  C.informantAct(st, I.at, 'pell', 'report'); ok('a reported informant is gone', C.folkPeople(st, I.at).length === 0 && C.folkTalk(st, 'inf:pell') === null); }

// ---- phase 3: the regulars ----
const sitting = (st, id, from) => { const R = C.REGULARS[id]; for (let d = Math.max(11, from || 0); d < 200; d++) { st.world.day = d; st.world.location = R.at; if (C.regularAt(st, R.at)) return true; } return false; };
{ const st = fresh(); ok('every regular can be found at their table', Object.keys(C.REGULARS).every(id => sitting(fresh(), id)));
  ok('and has all five topics', Object.keys(C.REGULARS).every(id => { const s2 = fresh(); sitting(s2, id); const t = C.folkTalk(s2, 'reg:' + id); return t && t.topics.length === 5 && t.topics.filter(x => x.open).length === 2; }));
  sitting(st, 'penner'); const k = 'reg:penner'; ok('offered on the place', C.folkPeople(st, 'harrow_farms').some(x => x.key === k && x.word === 'a stranger to them'));
  const r = C.folkAsk(st, k, 'past'); ok('a stranger gets who they are', r && r.text === C.FOLK[k].text.past && r.learned);
  st.world.tvRegs = { penner: { step: 1, day: null, done: false, gone: false } }; ok('after one meeting they open up', C.folkTalk(st, k).topics.find(x => x.id === 'reason').open && !C.folkTalk(st, k).topics.find(x => x.id === 'war').open);
  st.world.tvRegs.penner.step = 3; ok('after three, all topics', C.folkTalk(st, k).topics.every(x => x.open) && C.folkTalk(st, k).word === 'one of their own');
  C.deed(st, 'crown', 'light', 5); sitting(st, 'penner', st.world.day + 1); ok('and they sum up your deeds', C.folkTalk(st, k).memory === C.FOLK[k].text.light);
  st.world.tvRegs.penner.gone = 5; ok('one who has gone cannot be asked', C.folkTalk(st, k) === null);
  const g = fresh(); sitting(g, 'gadd'); g.world.tvRegs = { gadd: { step: 5, done: true } }; ok('a regular who joined your company is not at the table', C.folkTalk(g, 'reg:gadd') === null); }

console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
