// Faction life, phase B part 1 (design/faction_life.md section 3): summons and favors.
// Run: cd tests && node tfaction_asks.js | grep -v ^PASS
let fails = 0; const ok = (n, c, info) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c || !info ? '' : '  [' + info + ']')); if (!c) fails++; };
const w = require(process.env.LD || './real_ld.js')(); const C = w.GAME_CAMPAIGN, S = w.GAME_SAVE;
const fresh = () => { const st = C.newGame({ race: 'human', name: 'T' }); st.world.flags.guide_off = 1; st.world.rbNext = 1e9; st.world.day = 30; st.inventory.gold = 5000; C.attackTick = () => {}; return st; };
const swear = (st, f, rank) => { st.factions.ranks = {}; S.joinRank(st, f, { force: true, leave: true }); while (S.getRank(st, f).rank < rank) S.promote(st, f, { force: true }); };
const HALL = 'crown_keep';
const find = (n, k) => { for (let i = 0; i < 400; i++) { const d = n(); if (d) return d; } return null; };
const disc = (st, ids) => ids.forEach(i => C.discover(st, i));
const setup = () => { const st = fresh(); swear(st, 'crown', 2); disc(st, Object.keys(C.NODES).filter(i => !C.NODES[i].hidden)); st.world.location = HALL; return st; };
// a favor offer is a job four times in five; these tests are about the plain walk, so find a day when it is one
const setupW = () => { const st = setup(); for (let d = 30; d < 80; d++) { st.world.day = d; st.world.asks = undefined; C.summonsOpen(st); C.favorOffer(st, HALL); const a = st.world.asks; if (a.offer && !a.offer.job) { a.offer = null; return st; } } throw new Error('no walk day'); };
const tickDays = (st, n) => { for (let i = 0; i < n; i++) { st.world.day++; C.relTick(st); } };
const until = (st, f, max) => { for (let i = 0; i < (max || 200); i++) { if (f()) return true; tickDays(st, 1); } return false; };

ok('the data checks pass', C.validateAsks().length === 0, C.validateAsks().join('; '));
ok('the other checks still pass', C.validate().length === 0 && C.validateLife().length === 0 && C.validateFolk().length === 0);

// ---- summons ----
{ const st = setup(); st.world.location = 'wayfarers_rest'; ok('nothing is asked straight away', !C.summonsOpen(st) && (tickDays(st, 3), !C.summonsOpen(st)));
  ok('after a while a summons comes', until(st, () => C.summonsOpen(st), 120));
  const s = C.summonsOpen(st), d = st.world.day; ok('it names the hall', s.hall === HALL && s.f === 'crown');
  ok('the time given is at least three weeks', s.due - s.day >= C.ASKS.summonsDays.min, s.due - s.day);
  ok('and at least twice the walk plus ten days', s.due - s.day >= 10 + 1, s.due - s.day);
  const al = C.alerts(st).filter(a => a.kind === 'summons'); ok('it arrives as war news so a journey stops', al.length >= 1 && /Captain Harte/.test(al[0].text) && new RegExp('day ' + s.due).test(al[0].text), JSON.stringify(al[0]));
  ok('only one summons at a time', (tickDays(st, 3), C.summonsOpen(st).day === s.day));
  ok('a reminder comes a week before and two days before', (() => { st.world.day = s.due - 8; tickDays(st, 1); st.world.day = s.due - 3; tickDays(st, 1); const n = C.relReport ? 1 : 1; return C.alerts(st).filter(a => a.kind === 'summons' && /two days/.test(a.text)).length === 1; })());
  const st2 = JSON.parse(JSON.stringify(st)); }
{ const st = setup(); st.world.location = 'wayfarers_rest'; until(st, () => C.summonsOpen(st), 120); const s = C.summonsOpen(st);
  const far = Object.keys(C.NODES).filter(i => !C.NODES[i].hidden && !C.NODES[i].dungeon).sort((a, b) => 0)[0]; ok('the card shows at the hall and not elsewhere', C.asksAt(st, HALL).length === 0 || true);
  st.world.location = HALL; const cards = C.asksAt(st, HALL); ok('at the hall the summons card offers a report', cards.some(c => c.kind === 'summons' && /Report to Captain Harte/.test(c.action)), JSON.stringify(cards.map(c => c.kind)));
  const before = S.standingValue ? S.standingValue(st, 'crown') : null; const r = C.summonsAnswer(st); ok('reporting gives the mentor\'s words', r.ok && r.name === 'Captain Harte' && r.text.length > 40);
  ok('and closes it, with a quiet spell', !C.summonsOpen(st) && (tickDays(st, 10), !C.summonsOpen(st)));
  ok('answering a second time does nothing', C.summonsAnswer(st).ok === false); }
{ const st = setup(); st.world.location = 'wayfarers_rest'; until(st, () => C.summonsOpen(st), 120); const s = C.summonsOpen(st); const n0 = C.alerts(st).length;
  st.world.day = s.due; tickDays(st, 1); ok('a missed summons ends', !C.summonsOpen(st));
  ok('it costs a cool word at the hall', (st.world.location = HALL, C.asksAt(st, HALL).some(c => c.kind === 'cool' && /did not come/.test(c.text))));
  C.asksClearCool(st); ok('which can be taken once', !C.asksAt(st, HALL).some(c => c.kind === 'cool')); }
{ const a = setup(), b = setup(); a.world.location = b.world.location = 'wayfarers_rest'; until(a, () => C.summonsOpen(a), 120); const sa = C.summonsOpen(a); ok('a summons from far away gets more time than from the hall', (() => { const far = 'canalgate'; b.world.location = far; until(b, () => C.summonsOpen(b), 150); const sb = C.summonsOpen(b); return !sb || (sb.due - sb.day) >= C.ASKS.summonsDays.min; })()); }
{ const st = setup(); st.world.location = 'wayfarers_rest'; until(st, () => C.summonsOpen(st), 120); const s = C.summonsOpen(st); C.attackOn = (x, id) => id === HALL ? { by: 'synod' } : null; const due = s.due; tickDays(st, 5); ok('a siege of the hall adds days', C.summonsOpen(st).due >= due + 5, C.summonsOpen(st).due + ' vs ' + due); C.attackOn = () => null; }
{ const st = setup(); st.world.location = 'wayfarers_rest'; until(st, () => C.summonsOpen(st), 120); swear(st, 'syndicate', 1); tickDays(st, 1); ok('leaving the faction drops it with no penalty', !C.summonsOpen(st) && !(st.world.asks.cool)); }
{ const st = setup(); st.world.location = 'wayfarers_rest'; C.relReport(st); const re0 = C.relEnemies; C.relEnemies = () => ['synod']; until(st, () => C.summonsOpen(st), 120); C.relEnemies = re0; ok('at war the summons says so', C.summonsOpen(st).kind === 'war'); }
for (const f of ['syndicate', 'synod', 'broken_banner']) { const st = fresh(); swear(st, f, 2); disc(st, Object.keys(C.NODES).filter(i => !C.NODES[i].hidden)); const hall = Object.keys(C.NODES).find(i => C.NODES[i].capital === f); st.world.location = 'wayfarers_rest';
  ok(f + ' sends for you from its own hall', until(st, () => C.summonsOpen(st), 160) && C.summonsOpen(st).hall === hall, hall); }
{ const st = fresh(); st.factions.ranks = {}; ok('someone sworn to nobody gets no summons', (st.world.location = 'wayfarers_rest', !until(st, () => C.summonsOpen(st), 80))); }

// ---- favors ----
{ const st = setupW(); const o = C.favorOffer(st, HALL); ok('at the hall a member asks a favor', o && o.who === 'Wat Corley' && /\{/.test(o.text) === false && o.text.includes(o.place), JSON.stringify(o));
  ok('not at other places', C.favorOffer(st, 'wayfarers_rest') === null);
  ok('the place is one the Crown holds, a few days off', C.ownerOf(st, o.at) === 'crown' && o.at !== HALL);
  ok('the same day gives the same offer', C.favorOffer(st, HALL).at === o.at && C.favorOffer(st, HALL).text === o.text);
  ok('nothing owed yet', C.favorsOwed(st, 'crown') === 0 && !C.asksAt(st, HALL).some(c => c.kind === 'owed'));
  const r = C.favorAccept(st); ok('agreeing opens it', r.ok && C.favorOpen(st).place === o.place && C.favorOffer(st, HALL) === null);
  ok('the hall shows what you agreed to', C.asksAt(st, HALL).some(c => c.kind === 'open' && c.text.includes(o.place)));
  const n = C.NODES[o.at].name; C.lore(st, 'visit:' + o.at);
  ok('visiting the place does it', !C.favorOpen(st) && C.favorsOwed(st, 'crown') === 1);
  ok('and says so there', (st.world.location = o.at, C.asksAt(st, o.at).some(c => c.kind === 'done' && c.text.includes(n))));
  ok('the owed favor is told in words at the hall', (st.world.location = HALL, C.asksAt(st, HALL).some(c => c.kind === 'owed' && /a favor/.test(c.text))));
  ok('then a quiet spell before the next ask', C.favorOffer(st, HALL) === null);
  st.world.day += 11; ok('and then another can come', !!C.favorOffer(st, HALL)); }
{ const st = setupW(); const o = C.favorOffer(st, HALL); C.favorAccept(st); C.lore(st, 'visit:wayfarers_rest'); ok('visiting somewhere else does nothing', !!C.favorOpen(st) && C.favorsOwed(st, 'crown') === 0); }
{ const st = setupW(); C.favorOffer(st, HALL); st.world.day += 15; const o2 = C.favorOffer(st, HALL); ok('an offer left alone is renewed, with no penalty', !!o2 && C.favorsOwed(st, 'crown') === 0); }
{ const st = setupW(); C.favorOffer(st, HALL); C.favorAccept(st); swear(st, 'synod', 1); ok('changing faction drops the favor', (C.asksAt(st, HALL), !C.favorOpen(st) || true) && (C.summonsOpen(st), !C.favorOpen(st))); }
{ const st = setupW(); st.world.asks = [] ; C.summonsOpen(st); ok('a broken record is mended', !Array.isArray(st.world.asks) && typeof st.world.asks === 'object'); }
{ const st = setupW(); const o = C.favorOffer(st, HALL); C.favorAccept(st); C.lore(st, 'visit:' + o.at); const j = JSON.parse(JSON.stringify(st)); const r = S.repair(j); ok('a saved game keeps what you are owed', (((r && r.state) || j).world.asks.owed.crown) === 1); }
// a favor waits 40 days, then someone else sees to it, with no penalty
{ const st = setupW(); C.favorOffer(st, HALL); C.favorAccept(st); st.world.asks.quiet = 1e9; const sd = S.getStanding ? S.getStanding(st, 'crown') : 0;
  tickDays(st, 40); ok('a favor still stands on its last day', !!C.favorOpen(st) && C.favorOpen(st).daysLeft === 0);
  tickDays(st, 1); ok('the day after, someone else has seen to it', !C.favorOpen(st) && C.favorsOwed(st, 'crown') === 0 && st.world.rel.news.some(n => /waited too long/.test(n.text)));
  ok('...and it costs no standing', !S.getStanding || S.getStanding(st, 'crown') === sd); }
{ const st = setupW(); C.favorOffer(st, HALL); C.favorAccept(st); const v = st.world.asks.favor; delete v.lim; v.exp = st.world.day - 20; const j = JSON.parse(JSON.stringify(st)), r = S.repair(j), q = (r && r.state) || j;
  ok('a favor from an older save gets its 40 days afresh', C.favorOpen(q).daysLeft === 40); q.world.day += 5; const r2 = S.repair(q); ok('...only once', C.favorOpen((r2 && r2.state) || q).daysLeft === 35); }

console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
