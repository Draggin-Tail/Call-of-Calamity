// Faction life, phase A (design/faction_life.md): greetings by rank and place, the living hall.
// Run: cd tests && node tfaction_life.js | grep -v ^PASS
let fails = 0; const ok = (n, c, info) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c || !info ? '' : '  [' + info + ']')); if (!c) fails++; };
const w = require(process.env.LD || './real_ld.js')(); const C = w.GAME_CAMPAIGN, S = w.GAME_SAVE, L = C.LIFE;
const fresh = () => { const st = C.newGame({ race: 'human', name: 'T' }); st.world.flags.guide_off = 1; st.world.rbNext = 1e9; st.world.day = 10; st.inventory.gold = 5000; C.attackTick = () => {}; return st; };
const swear = (st, f, rank) => { st.factions.ranks = {}; S.joinRank(st, f, { force: true, leave: true }); while (S.getRank(st, f).rank < rank) S.promote(st, f, { force: true }); };
const at = (st, id) => { st.world.location = id; return st; };
const own = (st, id, o) => { st.world.nodes[id] = st.world.nodes[id] || {}; st.world.nodes[id].owner = o; };
const town = f => Object.keys(C.NODES).find(id => C.defaultOwner(id) === f && ['town', 'market'].includes(C.NODES[id].type) && !C.NODES[id].hidden);

// ---- data ----
ok('the life data checks pass', C.validateLife().length === 0, C.validateLife().join('; '));
ok('the other data checks still pass', C.validate().length === 0 && C.validateQuests().length === 0 && C.validateTalk().length === 0);
ok('five factions have all five rooms', ['crown', 'syndicate', 'synod', 'broken_banner', 'hearthwatch'].every(f => L.ROOMS.every(r => L.P[f][r.id])));
{ let n = 0; ['crown', 'syndicate', 'synod', 'broken_banner'].forEach(f => JSON.stringify(L.G[f]).split('"').forEach(t => { if (t.length > 40) n++; })); ok('about eighteen greetings a faction', n >= 72, n); }

// ---- greetings ----
{ const st = fresh(); swear(st, 'crown', 1); const t = town('crown'); at(st, t);
  const g = C.lifeGreeting(st, t); ok('your own town greets you', g && g.text && g.kind === 'rank', JSON.stringify(g));
  ok('the same day gives the same line', C.lifeGreeting(st, t).text === g.text);
  st.world.day = 11; const g2 = C.lifeGreeting(st, t); ok('no line repeats until the set is used up', g2 && g2.kind === 'rank' && g2.text !== g.text, JSON.stringify(g2));
  st.world.day = 12; const g3 = C.lifeGreeting(st, t); ok('then the set starts again', g3 && g3.kind === 'rank' && L.G.crown.town.low.includes(g3.text), JSON.stringify(g3));
  swear(st, 'crown', 3); st.world.day = 30; st.world.location = t; const hi = C.lifeGreeting(st, t);
  ok('rank 3 is greeted as a promotion first', hi && hi.kind === 'promoted'); st.world.day = 31; const hi2 = C.lifeGreeting(st, t); ok('then draws on the high set', hi2 && L.G.crown.town.high.includes(hi2.text), JSON.stringify(hi2)); }
{ const st = fresh(); swear(st, 'crown', 1); const t = town('crown'); at(st, t); C.lifeGreeting(st, t); st.world.day = 20; S.promote(st, 'crown', { force: true }); const g = C.lifeGreeting(st, t);
  ok('a promotion gets its own line the first time', g && g.kind === 'promoted', JSON.stringify(g)); st.world.day = 21; ok('and only once', C.lifeGreeting(st, t).kind !== 'promoted'); }
{ const st = fresh(); swear(st, 'crown', 1); const t = town('crown'); at(st, t); C.lifeGreeting(st, t); st.world.day = 15;
  C.attackOn = (s, id) => id === t ? { by: 'synod' } : null; const g = C.lifeGreeting(st, t); ok('a place under attack says so', g && g.kind === 'siege', JSON.stringify(g)); }
{ const st = fresh(); swear(st, 'syndicate', 1); const t = town('crown'); at(st, t); const g = C.lifeGreeting(st, t);
  ok('rival ground gets a cold line', g && g.kind === 'cold' && L.COLD.crown.includes(g.text), JSON.stringify(g)); }
{ const st = fresh(); swear(st, 'crown', 1); const t = town('syndicate'); at(st, t); const g = C.lifeGreeting(st, t); const r = S.rivalry('crown', 'syndicate', st);
  ok('an open rivalry gets nothing', r === 'uneasy' ? g && g.kind === 'cold' : !g, r + JSON.stringify(g)); }
{ const st = fresh(); st.factions.ranks = {}; const hw = 'hearthstone_priory'; at(st, hw); const g = C.lifeGreeting(st, hw);
  ok('the Hearthwatch greets by goodwill, rank or no rank', g && g.kind === 'hearth' && /sister|Sister/.test(g.text) || (g && g.kind === 'hearth'), JSON.stringify(g)); }
{ const st = fresh(); swear(st, 'crown', 1); at(st, 'crossing_nowhere'); const z = Object.keys(C.NODES).find(id => ['zone', 'road'].includes(C.NODES[id].type)); at(st, z); ok('roads and zones have no greeting', C.lifeGreeting(st, z) === null); }

// ---- the hall ----
{ const st = fresh(); swear(st, 'crown', 1); at(st, 'crown_keep'); const h = C.lifeHall(st, 'crown_keep');
  ok('the capital is a hall with five rooms', h && h.length === 5);
  ok('rank 1 opens two rooms', h.filter(r => r.open).length === 2 && h[0].who === 'Wat Corley' && h[1].who === 'Odo Brandle');
  ok('locked rooms say what opens them', /rank 2 \(Knight\)/.test(h[2].need) && !h[2].who, h[2].need);
  const t = C.lifeTalk(st, 'crown_keep', 'common'); ok('a room gives its person\'s line', t && t.name === 'Wat Corley' && t.text, JSON.stringify(t));
  ok('the same day gives the same line', C.lifeTalk(st, 'crown_keep', 'common').text === t.text);
  ok('a locked room gives nothing', C.lifeTalk(st, 'crown_keep', 'mentor') === null);
  swear(st, 'crown', 4); const h4 = C.lifeHall(st, 'crown_keep'); ok('rank 4 opens all five', h4.every(r => r.open) && h4[4].who === 'Lord Marshal Voss'); }
{ const st = fresh(); swear(st, 'syndicate', 3); at(st, 'river_cities'); let h = C.lifeHall(st, 'river_cities'); ok('the Syndicate mentor is Marsh until rank 4', h[2].who === 'Agent Hester Marsh', h[2].who);
  swear(st, 'syndicate', 4); h = C.lifeHall(st, 'river_cities'); ok('at rank 4 Dov Quill takes the mentor\'s room', h[2].who === 'Dov Quill', h[2].who); }
{ const st = fresh(); swear(st, 'crown', 2); at(st, 'crown_keep'); let away = 0, there = 0; for (let d = 1; d <= 60; d++) { st.world.day = d; const r = C.lifeHall(st, 'crown_keep')[2]; r.away ? away++ : there++; }
  ok('a mentor is sometimes away, mostly there', away > 0 && there > away * 3, away + '/' + there);
  let seen = false; for (let d = 1; d <= 60 && !seen; d++) { st.world.day = d; if (C.lifeHall(st, 'crown_keep')[2].away) { const t = C.lifeTalk(st, 'crown_keep', 'mentor'); seen = t.mood === 'away' && /Captain Harte/.test(t.text); } } ok('an away person says so', seen); }
{ const st = fresh(); swear(st, 'crown', 2); at(st, 'crown_keep'); st.world.day = 5; while (C.lifeHall(st, 'crown_keep')[2].away) st.world.day++;
  const base = C.lifeTalk(st, 'crown_keep', 'mentor'); ok('quiet times give a base line', base.mood === 'base', base.mood);
  st.world.day += 1; while (C.lifeHall(st, 'crown_keep')[2].away) st.world.day++; C.relDeclareWar(st, 'crown', 'syndicate'); const war = C.lifeTalk(st, 'crown_keep', 'mentor');
  ok('a war changes what they say', war.mood === 'war' || war.mood === 'loss', war.mood); }
{ const st = fresh(); swear(st, 'crown', 2); at(st, 'crown_keep'); st.world.day = 5; while (C.lifeHall(st, 'crown_keep')[2].away) st.world.day++; own(st, town('crown'), 'synod');
  ok('a lost place changes it too', C.lifeTalk(st, 'crown_keep', 'mentor').mood === 'loss'); }
{ const st = fresh(); swear(st, 'crown', 2); at(st, 'crown_keep'); own(st, 'crown_keep', 'synod'); ok('a hall in other hands has no rooms', C.lifeHall(st, 'crown_keep') === null); }
{ const st = fresh(); swear(st, 'crown', 4); at(st, 'river_cities'); ok('a rival\'s capital has no rooms for you', C.lifeHall(st, 'river_cities') === null); }
{ const st = fresh(); st.factions.ranks = {}; at(st, 'hearthstone_priory'); const h = C.lifeHall(st, 'hearthstone_priory'); ok('the Priory opens rooms by goodwill', h && h[0].open && h.some(r => !r.open), JSON.stringify(h && h.map(r => r.open)));
  st.factions.goodwill = 100; const h2 = C.lifeHall(st, 'hearthstone_priory'); ok('a trusted friend gets the war table and the inner room', h2.every(r => r.open), JSON.stringify(h2 && h2.map(r => r.open)));
  ok('the Priory\'s people are its own', h2[2].who === 'Brother Teodor' && h2[3].who === 'Sister Merrit Thale' && h2[4].who === 'Mother Agathe', JSON.stringify(h2.map(r => r.who))); }

// ---- dialogue topics ----
ok('26 people have all their topics, and each is a lore entry', Object.keys(L.TALK).length === 26 && Object.values(L.TALK).every(t => ['past', 'belief', 'reason', 'others', 'people', 'war', 'peace', 'doubt'].every(k => t[k] && t[k].length > 30)));
ok('208 lore entries for the halls', Object.keys(C.LORE).filter(k => /^hall_/.test(k)).length === 208);
{ const st = fresh(); swear(st, 'crown', 2); at(st, 'crown_keep'); C.lifeTalk(st, 'crown_keep', 'mentor');
  let tp = C.lifeTopics(st, 'crown_keep', 'mentor'); ok('past and belief are open at once; the others are not', tp.length === 7 && tp[0].open && tp[1].open && tp.slice(2).every(x => !x.open), JSON.stringify(tp.map(x => x.open)));
  ok('a locked topic cannot be asked', C.lifeAsk(st, 'crown_keep', 'mentor', 'others') === null);
  const a = C.lifeAsk(st, 'crown_keep', 'mentor', 'belief'); ok('asking gives the person\'s words and saves them', a && a.name === 'Captain Harte' && a.text === L.TALK['Captain Harte'].belief && a.learned && a.first, JSON.stringify(a));
  ok('they go into the faction\'s dossier', C.dossier(st, 'crown').some(e => e.kind === 'ideal' && /Captain Harte/.test(e.text) && e.src === 'Told by Captain Harte in the hall'));
  const b = C.lifeAsk(st, 'crown_keep', 'mentor', 'belief'); ok('asking again does not save twice', b && !b.learned && !b.first);
  tp = C.lifeTopics(st, 'crown_keep', 'mentor'); ok('one answer opens why they stay', tp[2].open && !tp[3].open, JSON.stringify(tp.map(x => x.open)));
  const r0 = C.lifeAsk(st, 'crown_keep', 'mentor', 'reason'); ok('...in their words', r0 && r0.text === L.TALK['Captain Harte'].reason);
  C.lifeAsk(st, 'crown_keep', 'mentor', 'past'); tp = C.lifeTopics(st, 'crown_keep', 'mentor'); ok('knowing them opens the others, their people and the war', tp[3].open && tp[4].open && tp[5].open && !tp[6].open, JSON.stringify(tp.map(x => x.open)));
  const o = C.lifeAsk(st, 'crown_keep', 'mentor', 'others'); ok('...and its words come from them', o && o.text === L.TALK['Captain Harte'].others && o.trust === 'easy', JSON.stringify(o));
  const pp = C.lifeAsk(st, 'crown_keep', 'mentor', 'people'); ok('they speak of their own people by name', pp && /Calloway/.test(pp.text) && /Voss/.test(pp.text));
  ok('what troubles them needs another day', !C.lifeTopics(st, 'crown_keep', 'mentor')[6].open);
  st.world.day += 1; while (C.lifeHall(st, 'crown_keep')[2].away) st.world.day++; C.lifeTalk(st, 'crown_keep', 'mentor'); const t4 = C.lifeTopics(st, 'crown_keep', 'mentor');
  ok('a second visit opens it', t4[6].open, JSON.stringify(t4.map(x => x.open))); const d = C.lifeAsk(st, 'crown_keep', 'mentor', 'doubt');
  ok('...and by then they speak openly', d && d.learned && d.trust === 'open'); ok('four kinds in the dossier', new Set(C.dossier(st, 'crown').filter(e => /Captain Harte/.test(e.text)).map(e => e.kind)).size === 4);
  ok('trust is kept per person', C.lifeTalk(st, 'crown_keep', 'common').trust === 'reserved'); }
{ const st = fresh(); swear(st, 'crown', 2); at(st, 'crown_keep'); let n = 0; for (let d = 1; d < 80 && !n; d++) { st.world.day = d; if (C.lifeHall(st, 'crown_keep')[2].away) n = d; }
  st.world.day = n; ok('an away person has no topics', C.lifeTopics(st, 'crown_keep', 'mentor').length === 0); }
{ const st = fresh(); swear(st, 'crown', 2); at(st, 'crown_keep'); st.world.day = 5; while (C.lifeHall(st, 'crown_keep')[2].away) st.world.day++; C.lifeTalk(st, 'crown_keep', 'mentor'); ['past', 'belief', 'reason', 'others'].forEach(k => C.lifeAsk(st, 'crown_keep', 'mentor', k));
  const lq = C.lifeTopics(st, 'crown_keep', 'mentor')[5]; ok('in quiet times the war topic asks about the quiet', /quiet times/.test(lq.label), lq.label); const q = C.lifeAsk(st, 'crown_keep', 'mentor', 'war'); ok('...and he answers about peace', q.text === L.TALK['Captain Harte'].peace && /bridge/.test(q.text));
  C.relDeclareWar(st, 'crown', 'syndicate'); const lw = C.lifeTopics(st, 'crown_keep', 'mentor')[5]; ok('at war it asks about the war', /from the war/.test(lw.label), lw.label); const w2 = C.lifeAsk(st, 'crown_keep', 'mentor', 'war'); ok('...and he answers about the war, saved apart', w2.text === L.TALK['Captain Harte'].war && w2.learned && C.dossier(st, 'crown').filter(e => /Captain Harte, on what they want/.test(e.text)).length === 2); }
{ const st = fresh(); st.factions.goodwill = 100; at(st, 'hearthstone_priory'); C.lifeTalk(st, 'hearthstone_priory', 'common'); const a = C.lifeAsk(st, 'hearthstone_priory', 'common', 'past');
  ok('the Hearthwatch\'s people talk too, into its dossier', a && C.dossier(st, 'hearthwatch').some(e => /Ebba Hallam/.test(e.text))); }
{ const st = fresh(); swear(st, 'syndicate', 4); at(st, 'river_cities'); C.lifeTalk(st, 'river_cities', 'mentor'); const a = C.lifeAsk(st, 'river_cities', 'mentor', 'past'); ok('Dov Quill speaks for himself at rank 4', a && a.name === 'Dov Quill' && a.text === L.TALK['Dov Quill'].past); }
{ const st = fresh(); swear(st, 'crown', 2); at(st, 'crown_keep'); C.lifeTalk(st, 'crown_keep', 'mentor'); C.lifeAsk(st, 'crown_keep', 'mentor', 'past'); const copy = JSON.parse(JSON.stringify(st));
  ok('what they know of you saves', copy.world.life.know['Captain Harte'].topics.past > 0); copy.world.life.know = 'junk'; const r = S.repair(copy); ok('a broken knowledge record is repaired', r && typeof r.state.world.life.know === 'object' && !Array.isArray(r.state.world.life.know)); }

// ---- memory ----
ok('every person has a memory line for each way you can be remembered', Object.keys(L.TALK).every(n => ['light', 'gray', 'dark'].every(k => L.MEMORY[n] && L.MEMORY[n][k] && L.MEMORY[n][k].length > 30)));
{ const st = fresh(); swear(st, 'crown', 2); at(st, 'crown_keep'); st.world.day = 5; while (C.lifeHall(st, 'crown_keep')[2].away) st.world.day++;
  C.deed(st, 'crown', 'light', 1); ok('a few deeds are not enough to be talked about', C.lifeTalk(st, 'crown_keep', 'mentor').memory == null);
  st.world.day++; while (C.lifeHall(st, 'crown_keep')[2].away) st.world.day++; C.deed(st, 'crown', 'light', 3); const t = C.lifeTalk(st, 'crown_keep', 'mentor');
  ok('good deeds are heard of, in his words', t.memory === L.MEMORY['Captain Harte'].light, t.memory); ok('the same day gives the same line', C.lifeTalk(st, 'crown_keep', 'mentor').memory === t.memory);
  st.world.day++; while (C.lifeHall(st, 'crown_keep')[2].away) st.world.day++; ok('and it is not repeated the next day', C.lifeTalk(st, 'crown_keep', 'mentor').memory == null);
  C.deed(st, 'crown', 'dark', 9); st.world.day++; while (C.lifeHall(st, 'crown_keep')[2].away) st.world.day++; ok('a change in what you have done is noticed', C.lifeTalk(st, 'crown_keep', 'mentor').memory === L.MEMORY['Captain Harte'].dark);
  st.world.day += 40; while (C.lifeHall(st, 'crown_keep')[2].away) st.world.day++; ok('after a month it can be said again', C.lifeTalk(st, 'crown_keep', 'mentor').memory === L.MEMORY['Captain Harte'].dark);
  const sy = fresh(); swear(sy, 'crown', 2); at(sy, 'crown_keep'); C.deed(sy, 'syndicate', 'dark', 9); sy.world.day = 5; while (C.lifeHall(sy, 'crown_keep')[2].away) sy.world.day++; ok('only deeds for their own faction count', C.lifeTalk(sy, 'crown_keep', 'mentor').memory == null); }
{ const st = fresh(); swear(st, 'crown', 2); S.joinRank(st, 'synod', { force: true, leave: true }); const t = town('crown'); at(st, t); const g = C.lifeGreeting(st, t);
  ok('ground of a faction you left remembers it', g && g.kind === 'left' && L.LEFT.crown.includes(g.text), JSON.stringify(g));
  const st2 = fresh(); swear(st2, 'crown', 1); S.leaveRank(st2, 'crown'); at(st2, t); const g2 = C.lifeGreeting(st2, t); ok('even when you serve no one now', g2 && g2.kind === 'left', JSON.stringify(g2));
  swear(st2, 'crown', 1); st2.world.day = 40; const g3 = C.lifeGreeting(st2, t); ok('and a rejoined faction welcomes you again', g3 && g3.kind !== 'left', JSON.stringify(g3)); }

// ---- saves ----
{ const st = fresh(); swear(st, 'crown', 2); at(st, 'crown_keep'); C.lifeGreeting(st, 'crown_keep'); C.lifeTalk(st, 'crown_keep', 'common'); const copy = JSON.parse(JSON.stringify(st));
  ok('the life state saves and reloads', copy.world.life && copy.world.life.said && copy.world.life.rooms, JSON.stringify(Object.keys(copy.world.life || {})));
  copy.world.life = 'junk'; const r = S.repair(copy); ok('a broken life state is repaired', r && r.state.world.life && typeof r.state.world.life === 'object'); 
  const old = fresh(); delete old.world.life; ok('an old save with no life state loads', !!S.repair(old)); }
console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
