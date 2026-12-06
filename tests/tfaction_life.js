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

// ---- saves ----
{ const st = fresh(); swear(st, 'crown', 2); at(st, 'crown_keep'); C.lifeGreeting(st, 'crown_keep'); C.lifeTalk(st, 'crown_keep', 'common'); const copy = JSON.parse(JSON.stringify(st));
  ok('the life state saves and reloads', copy.world.life && copy.world.life.said && copy.world.life.rooms, JSON.stringify(Object.keys(copy.world.life || {})));
  copy.world.life = 'junk'; const r = S.repair(copy); ok('a broken life state is repaired', r && r.state.world.life && typeof r.state.world.life === 'object'); 
  const old = fresh(); delete old.world.life; ok('an old save with no life state loads', !!S.repair(old)); }
console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
