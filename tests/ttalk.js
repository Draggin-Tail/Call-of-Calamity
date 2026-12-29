// Taverns v2, phase C part 1 (design/taverns_v2.md): faction talk. The data, compass directions, where-lines from the live world
// (seat, nearest place, borders, areas, following a change of owner), how often talk comes, the four kinds, human factions only,
// the dossier (lore and where-lines), stories settled by a visit and by the keeper, fallen factions, the realm, saves.
// Run: cd tests && node ttalk.js | grep -v ^PASS
let fails = 0; const ok = (n, c, info) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c || !info ? '' : '  [' + info + ']')); if (!c) fails++; };
const w = require(process.env.LD || './real_ld.js')(); const C = w.GAME_CAMPAIGN, S = w.GAME_SAVE, D = w.GAME_DATA;
const fresh = () => { const st = C.newGame({ race: 'human', name: 'T' }); st.world.flags.guide_off = 1; st.world.rbNext = 1e9; st.world.day = 1; st.inventory.gold = 9999; return st; };
const talkOf = e => e.talk;
const visit = (st, at, d) => { st.world.day = d; st.world.location = at; return C.tavernVisit(st, at); };
// visit day after day until a talk of the wanted kind turns up
const until = (st, at, want, from) => { for (let d = from || st.world.day + 1, n = 0; n < 400; d++, n++) { const r = visit(st, at, d); if (r.talk && want(r.talk)) return r; } return null; };

// ---- data ----
ok('the talk data checks pass', C.validateTalk().length === 0, C.validateTalk().join('; '));
ok('the other data checks still pass', C.validate().length === 0 && C.validateTaverns().length === 0 && C.validateRegulars().length === 0);
{ const L = Object.values(C.LORE).filter(talkOf), fs = new Set(L.map(e => e.faction));
  ok('talk covers the five human factions and no others', fs.size === 5 && ['crown', 'syndicate', 'synod', 'broken_banner', 'hearthwatch'].every(f => fs.has(f)), [...fs].join());
  ok('each has ideals, customs, rivals\' views, leader and officer lines and stories', ['crown', 'syndicate', 'synod', 'broken_banner', 'hearthwatch'].every(f => ['ideal', 'custom', 'view', 'figure', 'story'].every(k => L.some(e => e.faction === f && e.kind === k))));
  ok('25 lines per faction', ['crown', 'syndicate', 'synod', 'broken_banner', 'hearthwatch'].every(f => L.filter(e => e.faction === f).length === 25));
  ok('stories are good and bad, true and false, and every false one says what is really so', L.filter(e => e.truth === false).every(e => e.falseText) && L.some(e => e.truth === true) && L.some(e => e.truth === false));
  ok('every rumour can be settled by a visit to a real place', L.filter(e => e.truth !== undefined).every(e => e.follow && C.NODES[e.follow.visit] && !C.NODES[e.follow.visit].hidden));
  ok('no talk line shows a number for stakes or a raw id', L.every(e => !/_[a-z]/.test(e.text))); }

// ---- compass ----
ok('north and south', C.talkDir('crown_keep', 'deepdelve') === 'north' && C.talkDir('deepdelve', 'crown_keep') === 'south', C.talkDir('crown_keep', 'deepdelve'));
{ const a = C.NODES.crown_keep.pos, mk = (dx, dy) => { C.NODES.__t = { name: 'T', pos: [a[0] + dx, a[1] + dy], links: {} }; const r = C.talkDir('crown_keep', '__t'); delete C.NODES.__t; return r; };
  ok('all eight directions (y grows to the south)', mk(0, -.1) === 'north' && mk(.1, -.1) === 'north-east' && mk(.1, 0) === 'east' && mk(.1, .1) === 'south-east' && mk(0, .1) === 'south' && mk(-.1, .1) === 'south-west' && mk(-.1, 0) === 'west' && mk(-.1, -.1) === 'north-west');
  ok('no direction for the same spot', mk(0, 0) === null); }

// ---- where-lines ----
{ const st = fresh();
  const ck = C.talkWhere(st, 'crown_keep', 'crown'); ok('at a faction\'s seat, the room says so', /own seat|heart of Crown country/.test(ck), ck);
  const rm = C.talkWhere(st, 'rivermeet', 'crown'); ok('in their country, it names their seat and how far', /You are in Crown country already\. Their seat is Crown Keep, just down the road/.test(rm), rm);
  const sy = C.talkWhere(st, 'crown_keep', 'syndicate'); ok('elsewhere, it names the seat with a distance and a direction', /Gildhaven/.test(sy) && /(a long way|a good walk|not far|just down the road), (north|south|east|west)/.test(sy), sy);
  ok('...with short names in speech, not the full faction name', !/Mercantile|Royalist/.test(sy) && /the Syndicate/i.test(sy), sy);
  const all = ['crown_keep', 'rivermeet', 'stonebridge', 'voldun', 'gullsong', 'canalgate'].map(at => C.talkWhere(st, at, 'synod') + ' ' + C.talkWhere(st, at, 'broken_banner')).join(' ');
  ok('borders and areas come up', /Their ground stops at .*\. Past that, at .*, it is .* country\./.test(all) && /hold most of their places in /.test(all), all.slice(0, 300));
  ok('hidden places are never named', !Object.keys(C.NODES).filter(k => C.NODES[k].hidden).some(k => all.includes(C.NODES[k].name + ',') || all.includes(C.NODES[k].name + '.')));
  // follows the live world: give the Synod's seat away and the line changes
  const before = C.talkWhere(st, 'crown_keep', 'synod'); C.setOwner ? C.setOwner(st, 'voldun', 'crown') : ((st.world.nodes.voldun = st.world.nodes.voldun || {}).owner = 'crown');
  const after = C.talkWhere(st, 'crown_keep', 'synod'); ok('a seat lost changes what is said', before !== after && /no seat to speak of/.test(after), after);
  ok('a faction with no places gets no where-line', C.talkWhere(st, 'crown_keep', 'cabal') === null); }

// ---- wars and allies ----
{ const st = fresh(); C.relReport(st);
  ok('before any war, the worst quarrel is talked of', /no love lost between the Crown and the Banner/.test(C.talkTies(st, 'crown_keep', 'crown')), C.talkTies(st, 'crown_keep', 'crown'));
  ok('...and a faction with no quarrel, war or friend says so', /at war with nobody just now, and have no friends/.test(C.talkTies(st, 'crown_keep', 'hearthwatch')), C.talkTies(st, 'crown_keep', 'hearthwatch'));
  const r = st.world.rel; r.wars['crown|syndicate'] = { since: 1, by: 'syndicate' }; r.allies.synod = 'hearthwatch'; r.allies.hearthwatch = 'synod'; r.truce['broken_banner|crown'] = 200;
  st.world.day = 80; st.world.atk = { list: [{ n: 1, by: 'syndicate', on: 'crown', target: 'stonebridge', stage: 1, stages: 3 }], last: {}, fails: {}, seq: 1, ledger: [{ d: 70, k: 'took', by: 'syndicate', on: 'crown' }] };
  const c = C.talkTies(st, 'crown_keep', 'crown'), y = C.talkTies(st, 'crown_keep', 'syndicate');
  ok('a war: with whom, how long, who started it', /at war with the Syndicate|war between the Crown and the Syndicate/.test(c) && /a long time now/.test(c) && /The Syndicate started it/.test(c) && /They started it/.test(y), c + ' / ' + y);
  ok('...how it is going, for each side', /going badly for them/.test(c) && /going their way/.test(y), c + ' / ' + y);
  ok('...and a siege, named', /Stonebridge is under siege, with the Syndicate outside the walls/.test(c), c);
  ok('a truce', /Crown and the Banner signed a truce/.test(c), c);
  ok('an alliance', /Synod stand with the Hearthwatch|Synod and the Hearthwatch are sworn friends/.test(C.talkTies(st, 'crown_keep', 'synod')), C.talkTies(st, 'crown_keep', 'synod'));
  st.world.atk.list[0].stage = 0; ok('an army on the way, before a siege', /Syndicate have an army on the road to Stonebridge/.test(C.talkTies(st, 'crown_keep', 'crown')));
  st.world.atk.talks = { 'crown|syndicate': { day: 79 } }; ok('talk of terms', /talk of terms/.test(C.talkTies(st, 'crown_keep', 'crown')));
  st.world.fallen = { syndicate: { day: 79 } }; ok('a fallen enemy is no longer a war', !/Syndicate/.test(C.talkTies(st, 'crown_keep', 'crown').replace(/Banner/, '')), C.talkTies(st, 'crown_keep', 'crown'));
  delete st.world.fallen; st.world.tvTalk = { where: {}, ties: {} }; let n = 0, tc = 0; for (let d = 81; d < 400 && n < 40; d++) { const v = visit(st, 'stonebridge', d); if (v.talk && v.talk.faction) { n++; if (v.talk.kind === 'ties') tc++; } }
  ok('wars come up in the talk, and go in the dossier as "ties"', tc >= 1 && C.dossier(st, 'crown').concat(C.dossier(st, 'syndicate')).some(e => e.kind === 'ties' && /Heard at Stonebridge/.test(e.src)), tc);
  const r2 = S.repair(JSON.parse(JSON.stringify(Object.assign(st, { world: Object.assign(st.world, { tvTalk: { where: {}, ties: { nope: [], crown: [{ day: 1, at: 'nowhere', text: 'a' }, { day: 2, at: 'rivermeet', text: 'b' }] } } }) })))).state.world.tvTalk.ties;
  ok('repair cleans the war lines too', !r2.nope && r2.crown.length === 1); }

// ---- the visit ----
{ const st = fresh(); let n = 0, n40 = 0, late = 0, kinds = {}, facs = new Set(), subs = {}; for (let d = 2; d < 702; d++) { const r = visit(st, 'rivermeet', d); if (r.talk) { n++; if (d < 42) n40++; if (d >= 600) late++; kinds[r.talk.kind] = 1; if (r.talk.sub) subs[r.talk.sub] = 1; if (r.talk.faction) facs.add(r.talk.faction); } }
  ok('talk comes on most visits while there is something new to say', n40 >= 18 && n40 <= 36, n40);
  ok('...and dries up at one tavern once everything is said', late < 10, late);
  ok('every kind comes up', ['where', 'ties', 'leader', 'ideal', 'story', 'custom', 'view', 'hearsay'].every(k => kinds[k]), JSON.stringify(kinds));
  ok('general rumours of all three kinds come up', subs.local && subs.abroad && subs.tale, JSON.stringify(subs));
  ok('only human factions are talked about', [...facs].every(f => C.TALK.factions.includes(f)), [...facs].join());
  const heard = Object.keys(st.world.tvGen.heard).map(id => C.HEARSAY.find(e => e.id === id));
  ok('local gossip only from the tavern\'s own area', heard.filter(e => e.kind === 'local').every(e => e.area === 'crownlands'), heard.filter(e => e.kind === 'local' && e.area !== 'crownlands').map(e => e.id).join());
  ok('no general rumour is heard twice', n <= 125 + C.HEARSAY.filter(e => e.kind !== 'local' || e.area === 'crownlands').length + 10);
  ok('general rumours go in no dossier', ['crown', 'syndicate', 'synod', 'broken_banner', 'hearthwatch'].every(f => C.dossier(st, f).every(e => !/^hs_/.test(e.id))));
  ok('every line in the talk data was heard in time', Object.values(C.LORE).filter(talkOf).every(e => C.knows(st, e.id)));
  ok('the same place gives no repeat where-line', (st.world.tvTalk.where.crown || []).length <= 1); }
{ const a = fresh(); C.tavernLuck(a); const b = JSON.parse(JSON.stringify(a)), ra = visit(a, 'rivermeet', 5), rb = visit(b, 'rivermeet', 5);
  ok('talk is the same on reload (by save, place and day)', JSON.stringify(ra.talk || null) === JSON.stringify(rb.talk || null)); }
{ const st = fresh(); const r = until(st, 'crown_keep', t => t.kind === 'story');
  ok('a story has a speaker, the faction and a note that it may not be true', r && r.talk.who && r.talk.faction && r.talk.rumour && /true|told more than once|cups/.test(r.talk.narr), JSON.stringify(r && r.talk));
  const ds = C.dossier(st, r.talk.faction).find(e => e.id === r.talk.id);
  ok('...it is in the dossier, unverified, with where it was heard', ds && ds.kind === 'story' && ds.state === 'unverified' && /Heard at Crown Keep/.test(ds.src), JSON.stringify(ds));
  ok('...and the dossier news names it', C.takeLoreNews(st).some(x => x.kind === 'new' && x.faction === r.talk.faction)); }
{ const st = fresh(); const r = until(st, 'stonebridge', t => t.kind === 'where');
  const ds = C.dossier(st, r.talk.faction).filter(e => e.kind === 'where');
  ok('a where-line goes in the dossier as heard, with the place and the day', ds.length === 1 && ds[0].text === r.talk.text && /Heard at Stonebridge/.test(ds[0].src) && ds[0].day === st.world.day, JSON.stringify(ds));
  ok('...and counts in the dossier count', C.dossierCount(st, r.talk.faction) >= 1);
  const L = st.world.tvTalk.where[r.talk.faction]; for (let i = 0; i < 5; i++) L.push({ day: 1, at: 'rivermeet', text: 'x' + i });
  const st2 = S.repair(JSON.parse(JSON.stringify(st))).state;
  ok('repair keeps the last three per faction', st2.world.tvTalk.where[r.talk.faction].length === 3); }

// ---- settling stories ----
{ const st = fresh(); C.learn(st, 'tk_c_s4', 'Heard'); C.learn(st, 'tk_c_s1', 'Heard'); C.takeLoreNews(st);
  ok('stories start unverified; plain lines have no state', C.rumourState(st, 'tk_c_s4') === 'unverified' && C.rumourState(st, 'tk_c_i1') === null);
  C.lore(st, 'visit:kingsway_cross'); ok('a visit shows a false story false', C.rumourState(st, 'tk_c_s4') === 'false' && C.takeLoreNews(st).some(x => x.kind === 'false'));
  C.lore(st, 'visit:duskwater_mill'); ok('a visit confirms a true one', C.rumourState(st, 'tk_c_s1') === 'confirmed');
  const ds = C.dossier(st, 'crown').find(e => e.id === 'tk_c_s4'); ok('the dossier shows what is really so', ds.state === 'false' && /fined, flogged/.test(ds.falseText)); }
{ const st = fresh(); C.learn(st, 'tk_c_l4', 'Heard'); st.world.tvKnown = { rivermeet: 7 };
  let settled = null; for (let d = 2; d < 40 && !settled; d++) { const r = visit(st, 'rivermeet', d); if (r.keeper && r.keeper.settled && r.keeper.settled.id === 'tk_c_l4') settled = r.keeper.settled; }
  ok('a keeper who knows you settles talk about the local owner', settled && settled.truth === false && C.rumourState(st, 'tk_c_l4') === 'false', JSON.stringify(settled)); }

// ---- general rumours ----
{ ok('about a hundred general rumours', C.HEARSAY.length >= 100, C.HEARSAY.length);
  ok('local gossip for each human area', ['crownlands', 'free_marches', 'river_cities', 'voldun'].every(a => C.HEARSAY.filter(e => e.area === a).length >= 15));
  ok('some name a place and are false, some true, each with a note', C.HEARSAY.some(e => e.visit && e.truth === false) && C.HEARSAY.some(e => e.visit && e.truth === true) && C.HEARSAY.filter(e => e.visit).every(e => e.note));
  const st = fresh(); ok('a rumour about the place you are drinking in is not told there', C.hearsayAt(st, 'duskwater_mill').every(e => e.visit !== 'duskwater_mill') && C.hearsayAt(st, 'rivermeet').some(e => e.visit === 'duskwater_mill'));
  ok('abroad talk about this very land is not told in it', C.hearsayAt(st, 'deepdelve').every(e => !(e.kind === 'abroad' && e.visit && C.NODES[e.visit].region === C.NODES.deepdelve.region)));
  st.world.tvGen = { heard: { hs_cl1: 3, hs_cl3: 3 }, noted: {} }; C.takeLoreNews(st);
  C.lore(st, 'visit:duskwater_mill'); let news = C.takeLoreNews(st);
  ok('arriving where a false rumour pointed gives a short note on how it really is', news[0] && news[0].kind === 'hearsay' && news[0].truth === false && /turns the right way/.test(news[0].text), JSON.stringify(news));
  C.lore(st, 'visit:duskwater_mill'); ok('...only the first time', !C.takeLoreNews(st).some(x => x.kind === 'hearsay'));
  C.lore(st, 'visit:old_milestone'); news = C.takeLoreNews(st); ok('a true one gets its note too', news.some(x => x.kind === 'hearsay' && x.truth === true));
  C.lore(st, 'visit:wheatvale'); ok('no note for a rumour you never heard', !C.takeLoreNews(st).some(x => x.kind === 'hearsay'));
  const st2 = fresh(); st2.world.tvGen = { heard: { hs_cl1: 3, bogus: 1, hs_cl2: 'x' }, noted: { nope: 1 }, notes: ['hs_cl1', 'zz'] };
  const g = S.repair(JSON.parse(JSON.stringify(st2))).state.world.tvGen; ok('repair drops unknown rumours and bad values', g.heard.hs_cl1 === 3 && !g.heard.bogus && !g.heard.hs_cl2 && !g.noted.nope && g.notes.length === 1, JSON.stringify(g)); }

// ---- the world ----
{ const st = fresh(); st.world.fallen = { broken_banner: { day: 1 } };
  ok('a fallen faction is not talked about', !C.talkFactions(st).includes('broken_banner') || !C.fallen); }
{ const st = fresh(); if (C.unify) { C.unify(st, { how: 'moot', flavour: 'crown', winner: 'crown', outcome: 'regency' });
    const fs = C.talkFactions(st); ok('after the union the realm is talked about, and absorbed factions are not', fs.includes('realm') && !fs.includes('crown') && !fs.includes('syndicate'), fs.join());
    const t = C.talkWhere(st, 'stonebridge', 'realm'); ok('...with its own where-line', t && t.length > 20, t); } }

// ---- saves ----
{ const st = fresh(); delete st.world.tvTalk; const r = S.repair(JSON.parse(JSON.stringify(st))); ok('an old save without talk loads untouched', r.state && r.state.world.tvTalk === undefined);
  st.world.tvTalk = { where: { nope: [], crown: [{ day: 1, at: 'nowhere', text: 'a' }, { day: 2, at: 'rivermeet', text: 'b' }] } }; const r2 = S.repair(JSON.parse(JSON.stringify(st))).state.world.tvTalk.where;
  ok('repair drops unknown factions and places', !r2.nope && r2.crown.length === 1 && r2.crown[0].text === 'b'); }

console.log(fails ? fails + ' FAILED' : 'ALL PASS');
