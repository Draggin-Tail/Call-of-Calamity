// Faction life, phase B part 2b: calling in favors owed.
// Run: cd tests && node tfaction_favors.js | grep -v ^PASS
let fails = 0; const ok = (n, c, info) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c || !info ? '' : '  [' + info + ']')); if (!c) fails++; };
const w = require(process.env.LD || './real_ld.js')(); const C = w.GAME_CAMPAIGN, S = w.GAME_SAVE, D = w.GAME_DATA;
const fresh = () => { const st = C.newGame({ race: 'human', name: 'T' }); st.world.flags.guide_off = 1; st.world.rbNext = 1e9; st.world.day = 30; C.attackTick = () => {}; return st; };
const swear = (st, f, rank) => { st.factions.ranks = {}; S.joinRank(st, f, { force: true, leave: true }); while (S.getRank(st, f).rank < rank) S.promote(st, f, { force: true }); };
const HALL = { crown: 'crown_keep', syndicate: 'river_cities', synod: 'voldun', broken_banner: 'outlaws_rest' };
const setup = (f, owed) => { const st = fresh(); swear(st, f, 1); st.world.location = HALL[f]; C.asksAt(st, HALL[f]); st.world.asks.owed[f] = owed; return st; };

ok('the data checks pass', C.validateFavors().length === 0, C.validateFavors().join('; '));
ok('the other checks still pass', C.validate().length === 0 && C.validateAsks().length === 0 && C.validateDilemmas().length === 0);
ok('105 faction pieces were made (5 groups x 3 pieces, acc at 3 grades)', Object.keys(D.gear).filter(k => k.startsWith('fp_')).length === 105);
ok('they are hidden uniques with a lore line and an effect', (() => { const it = D.gear.fp_crown_bulwark_t5; return it && it.unique === 1 && it.equiv === 5 && it.lore && it.effect && !it.base && !it.tier; })());
ok('a piece is better than its ordinary tier piece', (() => { const a = D.gear.fp_crown_cuirass_t5, b = D.gearTiers.pureAt('plate_armor', 5); return a.armor > b.armor && a.res > b.res; })());
ok('a faction piece is not on any shop list', Object.keys(C.NODES).every(i => !(C.NODES[i].shop || []).some(x => String(x.id || x).startsWith('fp_'))));

{ const st = setup('crown', 0); const m = C.favorMenu(st); ok('with nothing owed every use is closed and says why', m && m.options.every(o => !o.ok && /too little|nothing more/.test(o.why)), JSON.stringify(m && m.options.map(o => o.why)));
  ok('the owed card offers to call one in only when there is something', !C.asksAt(st, 'crown_keep').some(c => c.action === 'Call in a favor')); }
{ const st = setup('crown', 1); ok('with one owed the hall card offers it', C.asksAt(st, 'crown_keep').some(c => c.kind === 'owed' && c.action === 'Call in a favor'));
  ok('menu names the Crown\'s quartermaster', C.favorMenu(st).quartermaster === 'Odo Brandle');
  ok('only the cheap uses are open at one favor', (() => { const o = C.favorMenu(st).options; return o.find(x => x.kind === 'gear').ok && o.find(x => x.kind === 'train').ok && !o.find(x => x.kind === 'piece').ok; })());
  const g = C.favorGear(st); ok('a gear order shows three pieces, all different', g.length === 3 && new Set(g.map(x => x.id)).size === 3, JSON.stringify(g.map(x => x.id)));
  ok('a tier above your band', g.every(x => D.gearTiers.tierOfItem(x.id) === 2 || D.gearTiers.tierOfItem(x.id) === Math.min(10, D.gearTiers.tierForLevel(1) + 1)));
  ok('the same day shows the same three', JSON.stringify(C.favorGear(st)) === JSON.stringify(g));
  ok('a piece not on offer is refused', C.favorSpend(st, 'gear', 'iron_sword').ok === false && C.favorsOwed(st, 'crown') === 1);
  const r = C.favorSpend(st, 'gear', g[1].id); ok('choosing one adds it and costs a favor', r.ok && st.inventory.items[g[1].id] === 1 && C.favorsOwed(st, 'crown') === 0, JSON.stringify(r));
  ok('and then nothing more is open', C.favorMenu(st).options.every(o => !o.ok));
  ok('spending twice is refused', C.favorSpend(st, 'gear', g[0].id).ok === false); }
{ const st = setup('crown', 3); const p = C.favorPieces(st); ok('three faction pieces, at your band plus one', p.length === 3 && p.every(x => /^fp_crown_/.test(x.id)), JSON.stringify(p.map(x => x.id)));
  const r = C.favorSpend(st, 'piece', p[0].id); ok('a piece costs three favors', r.ok && st.inventory.items[p[0].id] === 1 && C.favorsOwed(st, 'crown') === 0);
  const st2 = setup('crown', 2); ok('two is not enough for a piece', C.favorSpend(st2, 'piece', C.favorPieces(st2)[0].id).ok === false && C.favorsOwed(st2, 'crown') === 2); }
{ const st = setup('synod', 2); const u = st.roster[0], before = (u.jp || {})[u.primary] || 0; const r = C.favorSpend(st, 'train', u.id);
  ok('training gives 150 JP to the primary class and costs a favor', r.ok && u.jp[u.primary] === before + 150 && C.favorsOwed(st, 'synod') === 1);
  ok('a stranger is refused', C.favorSpend(st, 'train', 'nobody').ok === false && C.favorsOwed(st, 'synod') === 1); }
{ const st = setup('crown', 2); const r = C.favorSpend(st, 'secret'); ok('a quiet word gives a secret, in the quartermaster\'s voice', r.ok && r.learned && /Odo Brandle/.test(r.text) && C.favorsOwed(st, 'crown') === 1, JSON.stringify(r));
  const id = r.lore; ok('and it is in the dossier', !!(st.world.dossier && st.world.dossier.got[id]));
  let n = 0; while (C.favorSpend(st, 'secret').ok && n < 20) { n++; st.world.asks.owed.crown = 1; } ok('they run out of secrets in time', C.favorSpend(st, 'secret').ok === false && /nothing more/.test(C.favorMenu(st).options.find(o => o.kind === 'secret').why)); }
for (const f of ['syndicate', 'broken_banner']) { const st = setup(f, 4); ok(f + ' has pieces, a stash and a menu', C.favorPieces(st).length === 3 && C.favorGear(st).length === 3 && C.favorMenu(st).options.length === 4); }
{ const st = fresh(); swear(st, 'crown', 1); st.world.location = 'wayfarers_rest'; C.asksAt(st, 'wayfarers_rest'); st.world.asks.owed.crown = 3; ok('away from the hall nothing can be called in', C.favorMenu(st) === null && C.favorSpend(st, 'secret').ok === false); }
{ const st = setup('crown', 3); swear(st, 'synod', 1); st.world.location = 'voldun'; C.asksAt(st, 'voldun'); ok('favors owed to a faction you left stay with it', C.favorsOwed(st, 'crown') === 3 && C.favorMenu(st).f === 'synod' && C.favorMenu(st).owed === 0); }
{ const st = setup('crown', 3); const p = C.favorPieces(st); C.favorSpend(st, 'piece', p[1].id); const j = JSON.parse(JSON.stringify(st)); const r = S.repair(j); const s2 = (r && r.state) || j; ok('a saved game keeps the piece and what is owed', s2.inventory.items[p[1].id] === 1 && s2.world.asks.owed.crown === 0 && D.gear[p[1].id]); }
{ const st = setup('crown', 1); st.world.level = 1; st.roster[0].level = 25; const T = Math.min(10, D.gearTiers.tierForLevel(25) + 1); const g = C.favorGear(st); ok('at higher levels the order moves up a tier too', g.every(x => D.gearTiers.tierOfItem(x.id) >= T - 1), JSON.stringify(g.map(x => x.id))); }

console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
