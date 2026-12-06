// Faction life, phase B part 2a (design/faction_life.md section 3): dilemmas at the hall.
// Run: cd tests && node tfaction_dilemmas.js | grep -v ^PASS
let fails = 0; const ok = (n, c, info) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c || !info ? '' : '  [' + info + ']')); if (!c) fails++; };
const w = require(process.env.LD || './real_ld.js')(); const C = w.GAME_CAMPAIGN, S = w.GAME_SAVE;
const fresh = () => { const st = C.newGame({ race: 'human', name: 'T' }); st.world.flags.guide_off = 1; st.world.rbNext = 1e9; st.world.day = 30; st.inventory.gold = 5000; C.attackTick = () => {}; return st; };
const swear = (st, f, rank) => { st.factions.ranks = {}; S.joinRank(st, f, { force: true, leave: true }); while (S.getRank(st, f).rank < rank) S.promote(st, f, { force: true }); };
const HALL = { crown: 'crown_keep', syndicate: 'river_cities', synod: 'voldun', broken_banner: 'outlaws_rest' };
const setup = (f, rank) => { const st = fresh(); swear(st, f, rank); st.world.location = HALL[f]; return st; };
const pick = (st, side) => { const d = C.dilemmaAt(st, st.world.location); const r = C.dilemmaChoose(st, d.f, d.i, side); st.world.day += 31; return r; };

ok('the data checks pass', C.validateDilemmas().length === 0, C.validateDilemmas().join('; '));
ok('the other checks still pass', C.validate().length === 0 && C.validateAsks().length === 0 && C.validateLife().length === 0);
ok('thirty-six dilemmas, six for each of six groups', Object.keys(C.DILEMMAS).length === 6 && Object.values(C.DILEMMAS).every(l => l.length === 6));

{ const st = setup('crown', 2); ok('nothing at rank 2', C.dilemmaAt(st, HALL.crown) === null); }
{ const st = setup('crown', 3); const d = C.dilemmaAt(st, 'crown_keep'); ok('at rank 3 the first matter comes', d && d.f === 'crown' && d.i === 0 && d.m.who === 'Captain Harte' && d.o.who === 'Lady Idony Calloway' && !/\{/.test(d.setup), JSON.stringify(d));
  ok('not at other places', C.dilemmaAt(setup('crown', 3), 'wayfarers_rest') === null);
  ok('it shows on the hall sheet and replaces a favor offer', (() => { const c = C.asksAt(st, 'crown_keep'); return c.some(x => x.kind === 'dilemma') && !c.some(x => x.kind === 'favor'); })());
  const r = C.dilemmaChoose(st, 'crown', 0, 'm'); ok('backing a side gives its outcome', r.ok && r.text.length > 40 && r.who === 'Captain Harte');
  ok('then a quiet spell of a month', C.dilemmaAt(st, 'crown_keep') === null && (st.world.day += 20, C.dilemmaAt(st, 'crown_keep') === null) && (st.world.day += 11, !!C.dilemmaAt(st, 'crown_keep')));
  ok('the next is the next one, not the same', C.dilemmaAt(st, 'crown_keep').i === 1);
  ok('a wrong matter is refused', C.dilemmaChoose(st, 'crown', 4, 'm').ok === false && C.dilemmaChoose(st, 'crown', 1, 'x').ok === false); }
{ const st = setup('crown', 3); [0, 1, 2].forEach(() => pick(st, 'm')); ok('three at rank 3, then the rest wait for rank 4', C.dilemmaAt(st, 'crown_keep') === null);
  swear(st, 'crown', 4); st.world.location = 'crown_keep'; ok('rank 4 brings the fourth', C.dilemmaAt(st, 'crown_keep').i === 3); }
{ const st = setup('synod', 4); const s = C.dilemmaAt(st, 'voldun'); ok('the Synod has Warden Vell and Examiner Hesketh', s && s.m.who === 'Warden Vell' && s.o.who === 'Examiner Hesketh'); }
{ const st = setup('syndicate', 4); const s = C.dilemmaAt(st, 'river_cities'); ok('the Syndicate mentor is Dov Quill from rank 4', s && s.m.who === 'Dov Quill' && s.o.who === 'Factor Lucan Brask', JSON.stringify(s && [s.m.who, s.o.who])); }
{ const st = setup('broken_banner', 3); const s = C.dilemmaAt(st, 'outlaws_rest'); ok('the Banner has Sergeant Rook and Captain Corvin Greaves', s && s.m.who === 'Sergeant Rook' && s.o.who === 'Captain Corvin Greaves'); }
{ const st = fresh(); st.factions.ranks = {}; st.world.location = 'hearthstone_priory'; ok('the Hearthwatch needs trust', C.dilemmaAt(st, 'hearthstone_priory') === null);
  S.getGoodwill && (st.factions.goodwill = 60); const tier = S.goodwillTier(st).id; ok('(goodwill tier is ' + tier + ')', true); }

// ---- posture ----
{ const base = fresh(); C.relReport(base); const t0 = C.relTarget(base, 'crown', 'synod');
  const st = setup('crown', 4); C.relReport(st); const mid = C.relTarget(st, 'crown', 'synod'); ok('with no backing the relation is as before', Math.abs(mid - t0) < 1e-9, mid + ' vs ' + t0);
  for (let i = 0; i < 4; i++) pick(st, 'o'); const bold = C.relTarget(st, 'crown', 'synod'); ok('backing the bold officer lowers liking for neighbours', bold < mid - 0.15, mid + ' -> ' + bold);
  ok('both ways: the neighbour is unchanged by it, a pair counts the Crown\'s side only', Math.abs(C.relTarget(st, 'synod', 'syndicate') - C.relTarget(base, 'synod', 'syndicate')) < 1e-9);
  ok('sway is capped', C.dilemmaSway(st, 'crown') === 4);
  ok('and word of it reaches the news log', (() => { const nl = (st.world.rel && st.world.rel.news || []).map(n => n.text).join('|'); return /more boldly/.test(nl); })()); }
{ const st = setup('crown', 4); C.relReport(st); for (let i = 0; i < 4; i++) pick(st, 'm'); const base = fresh(); C.relReport(base);
  ok('backing the mentor raises it, and patience is reported', C.relTarget(st, 'crown', 'synod') > C.relTarget(base, 'crown', 'synod') + 0.15 && (st.world.rel.news || []).some(n => /more patient/.test(n.text))); }
{ const st = setup('crown', 4); C.relReport(st); const base = C.relTarget(st, 'crown', 'syndicate'); [0, 1, 2].forEach(() => pick(st, 'm')); st.world.location = 'crown_keep'; const a = C.relTarget(st, 'crown', 'syndicate');
  const d = C.dilemmaAt(st, 'crown_keep'); ok('the fourth crown matter courts or shuns the Syndicate', d.i === 3);
  pick(st, 'o'); const b = C.relTarget(st, 'crown', 'syndicate'); const c2 = setup('crown', 4); C.relReport(c2); [0, 1, 2].forEach(() => pick(c2, 'm')); c2.world.location = 'crown_keep'; pick(c2, 'm');
  ok('courting warms and refusing cools', st.world.dil.crown.court.syndicate === 1 && c2.world.dil.crown.court.syndicate === -1, JSON.stringify([st.world.dil.crown.court, c2.world.dil.crown.court])); }

// ---- the lasting ideal ----
{ const st = setup('crown', 4); const before = C.IDEALS.crown.mercy; for (let i = 0; i < 6; i++) pick(st, i < 4 ? 'm' : 'o');
  ok('four of six for the mentor moves the ideal', C.IDEALS.crown.mercy === before + 1 && st.world.dil.crown.ideal.axis === 'mercy', JSON.stringify(st.world.dil.crown.ideal));
  ok('and it is told at the hall in words', (st.world.rel.news || []).some(n => /Harte/.test(n.text) && /mercy/.test(n.text)));
  const j = JSON.parse(JSON.stringify(st)); C.IDEALS.crown.mercy = -2; S.repair(j); ok('a saved game puts the shift back when it loads', C.IDEALS.crown.mercy === before + 1);
  const n = C.newGame({ race: 'human', name: 'U' }); ok('a new game starts from the written ideals', C.IDEALS.crown.mercy === before); }
{ const st = setup('synod', 4); const before = C.IDEALS.synod.order; for (let i = 0; i < 6; i++) pick(st, i < 4 ? 'o' : 'm'); ok('four for the officer shifts the other ideal', C.IDEALS.synod.order === Math.min(2, before + 1) && st.world.dil.synod.ideal.side === 'o'); }
{ const st = setup('crown', 4); const before = JSON.stringify(C.IDEALS.crown); for (let i = 0; i < 6; i++) pick(st, i % 2 ? 'm' : 'o'); ok('a split of three and three changes no ideal', !st.world.dil.crown.ideal && JSON.stringify(C.IDEALS.crown) === before); }
{ const st = setup('broken_banner', 4); for (let i = 0; i < 6; i++) pick(st, 'o'); ok('an ideal is never pushed past its limit', Math.abs(C.IDEALS.broken_banner.mercy) <= 2); }
{ const st = setup('crown', 3); st.world.dil = []; C.dilemmaAt(st, 'crown_keep'); ok('a broken record is mended', !Array.isArray(st.world.dil)); }
{ const st = setup('crown', 4); pick(st, 'm'); const j = JSON.parse(JSON.stringify(st)); const r = S.repair(j); ok('what you backed is saved', (((r && r.state) || j).world.dil.crown.back.m) === 1); }
{ const st = setup('crown', 3); C.relReport(st); st.world.rel.news = []; ok('no summons and dilemma at once', (() => { const s = st.world.asks = { f: 'crown', since: 1, summons: { f: 'crown', hall: 'crown_keep', day: 30, due: 60 } }; return C.dilemmaAt(st, 'crown_keep') === null; })()); }

console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
