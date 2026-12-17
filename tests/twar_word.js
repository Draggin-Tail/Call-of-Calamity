// War news only pops up for your sworn faction (user, 2026-12-17); the rest is posted on notice boards and told as tavern rumours.
// Run: cd tests && node twar_word.js | grep -v ^PASS
let fails = 0; const ok = (n, c, info) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c || !info ? '' : '  [' + info + ']')); if (!c) fails++; };
const w = require(process.env.LD || './real_ld.js')(); const C = w.GAME_CAMPAIGN, S = w.GAME_SAVE;
const fresh = () => { const st = C.newGame({ race: 'human', name: 'T' }); st.world.rbNext = 1e9; st.world.day = 5; const r = C.relState(st); r.day = 5; r.next = 1e9; C.clearAlerts(st); return st; };
const sw = (st, f) => S.joinRank(st, f, { force: true, leave: true });
const N = f => w.GAME_DATA.factions[f].name;

ok('data check', C.validateWarWord().length === 0);
{ const st = fresh(); sw(st, 'crown'); C.clearAlerts(st);
  C.relNews(st, 'The ' + N('synod') + ' has declared war on the ' + N('syndicate') + '.', 'war');
  ok('a war between two other factions does not pop up', C.alerts(st).length === 0);
  C.relNews(st, 'The ' + N('synod') + ' has declared war on the ' + N('crown') + '.', 'war');
  ok('a war that names your faction pops up', C.alerts(st).length === 1);
  C.clearAlerts(st);
  C.relNews(st, 'Stonebridge has fallen to the ' + N('synod') + '.', 'attack', { at: 'stonebridge', who: ['synod', 'crown'] });
  ok('an attack with your faction as defender pops up (opts.who)', C.alerts(st).length === 1);
  C.clearAlerts(st);
  C.relNews(st, 'Stonebridge has fallen to the ' + N('synod') + '.', 'attack', { at: 'stonebridge', who: ['synod', 'syndicate'] });
  ok('the same attack between others does not', C.alerts(st).length === 0);
  C.relNews(st, 'The ' + N('crown') + ' has called its council and wants you at one of its halls.', 'summons');
  ok('your own council still pops up', C.alerts(st).length === 1);
  C.clearAlerts(st);
  C.relNews(st, 'The human lands are one realm now.', 'union');
  ok('the union pops up for a human faction', C.alerts(st).length === 1); }
{ const st = fresh(); // nobody sworn
  C.relNews(st, 'The ' + N('synod') + ' has declared war on the ' + N('crown') + '.', 'war');
  ok('no faction sworn: war news does not pop up', C.alerts(st).length === 0);
  ok('...but it is in the list of word on the roads', st.world.rel.news.some(n => n.kind === 'war' && !n.pop)); }
{ const st = fresh(); sw(st, 'crown'); C.clearAlerts(st);
  C.relNews(st, 'The ' + N('synod') + ' has declared war on the ' + N('syndicate') + '.', 'war');
  C.relNews(st, 'The ' + N('synod') + ' has declared war on the ' + N('crown') + '.', 'war');
  const items = C.warWordItems(st, 20);
  ok('only the news that did not pop up is for the boards', items.length === 1 && items[0].text.includes(N('syndicate')));
  const town = Object.keys(C.NODES).find(id => ['town', 'market', 'capital', 'castle'].includes(C.NODES[id].type));
  const board = C.noticeBoard(st, town);
  ok('a notice board posts it', board.some(l => l.includes(N('syndicate')) && l.startsWith('Posted')), board.join(' | '));
  ok('and not the one that popped up', !board.some(l => l.includes(N('crown')) && l.includes('declared war')));
  ok('the board stays at five lines or fewer', board.length <= 5);
  st.world.day += 21;
  ok('old news comes down from the board', !C.noticeBoard(st, town).some(l => l.includes('declared war')));
  st.world.day -= 21;
  // rumours: told once each
  ok('what a board posted is not told again as a rumour', (() => { for (let d = 0; d < 30; d++) { st.world.day = 6 + d; st.world.tvCount = 500 + d; const t = C.talkAt(st, Object.keys(C.NODES)[d % 5]); if (t && t.sub === 'war' && t.text.includes(N('syndicate'))) return false; } return true; })());
  st.world.warHeard = {};   // as if the board had not been read
  const told = []; const cities = Object.keys(C.NODES).slice(0, 5);
  for (let d = 0; d < 30; d++) { st.world.day = 6 + d; st.world.tvCount = d; const t = C.talkAt(st, cities[d % cities.length]); if (t && t.sub === 'war') told.push(t.text); }
  ok('a tavern tells it as a rumour, and not the one that popped up', told.some(t => t.includes(N('syndicate'))) && !told.some(t => t.includes(N('crown')) && t.includes('declared war')), 'told: ' + JSON.stringify(told));
  ok('each told once', new Set(told).size === told.length, told.join(' | '));
  let again = 0; for (let d = 0; d < 30; d++) { st.world.day = 6 + d; st.world.tvCount = 100 + d; const t = C.talkAt(st, cities[d % cities.length]); if (t && t.sub === 'war') again++; }
  ok('and only once', again === 0, 'again ' + again); }
// the Factions tab's word on the roads shows only what you know
{ const st = fresh(); sw(st, 'crown'); C.clearAlerts(st); st.world.rel.news.length = 0;
  C.relNews(st, 'The ' + N('synod') + ' has declared war on the ' + N('syndicate') + '.', 'war');
  C.relNews(st, 'The ' + N('synod') + ' has declared war on the ' + N('crown') + '.', 'war');
  C.relNews(st, 'You did this yourself.', 'attack', { quiet: true });
  C.relNews(st, 'A word on your own road.', 'news');
  const known = () => st.world.rel.news.filter(n => C.warKnown(st, n)).map(n => n.text);
  ok('unheard news of others is not known; what popped up, your own doing and your own story are', known().length === 3 && !known().some(t => t.includes(N('syndicate'))), known().join(' | '));
  const town = Object.keys(C.NODES).find(id => ['town', 'market', 'capital', 'castle'].includes(C.NODES[id].type));
  C.noticeBoard(st, town);
  ok('reading it on a notice board makes it known', known().some(t => t.includes(N('syndicate'))), known().join(' | ')); }
console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
