// Saves that the later scenes need before they can build (realms, plots, the war on the Hearthwatch). Shared by the scene tests.
// The setup is the same as tscenes.js's; call it with the loaded game's C and S. Returns { id: [prep functions] }.
module.exports = function (C, S) {
  const FLAV = ['crown', 'syndicate', 'synod', 'broken_banner', 'hearthwatch'];
  const realm = (f, at) => st => { C.unify(st, f === 'hearthwatch' ? { how: 'moot', flavour: f } : { how: 'war', winner: f, flavour: f }); st.world.location = at || 'crown_keep'; };
  const plotted = (f, how) => st => { C.unify(st, { how: 'war', winner: 'crown', flavour: 'crown' }); st.world.plot = Object.assign(st.world.plot || {}, { main: f, cells: (st.world.plot || {}).cells || [], risen: 1, ended: how ? 2 : undefined, how }); };
  const PREP = { union_opening: FLAV.map(f => realm(f)).concat(FLAV.map(f => realm(f, 'millstream'))) };
  for (let r = 1; r <= 4; r++) PREP['realm_core_' + r] = FLAV.map(f => realm(f));
  ['crown', 'syndicate', 'synod', 'broken_banner', 'aldermere'].forEach(f => { PREP['plot_reveal_' + f] = [plotted(f), plotted('crown')]; });
  ['crown', 'syndicate', 'synod', 'broken_banner'].forEach(f => { PREP['plot_rising_' + f] = [plotted(f)]; PREP['plot_end_' + f] = [plotted(f, 'foiled'), plotted(f, 'crushed')]; });
  PREP.hearth_vote = ['crown', 'syndicate', 'synod', 'broken_banner'].map(f => st => { realm(f)(st); st.world.conquest = { hearth: { day: st.world.day || 0, by: f, faction: f } }; })
    .concat([st => { realm('hearthwatch')(st); st.world.conquest = { hearth: { day: 0, by: 'x', faction: 'x' } }; }]);
  PREP.hearth_fall = ['crown', 'synod'].map(f => st => { realm(f)(st); st.world.conquest = { hearth: { day: 0, by: f, faction: f }, fell: { day: 1, by: f } }; });
  // 5d: the realm's flavoured beats need that realm; the morning after the Moot needs its outcome; Wil's beat has three versions
  FLAV.forEach(f => { PREP['realm_' + f + '_r2'] = [realm(f)]; PREP['realm_' + f + '_r4'] = [realm(f)]; });
  PREP.realm_court = ['regency', 'osric', 'corisande', 'wil', 'ledger', 'ilvane', 'broken'].map(o => st => { st.world.realm = { outcome: o }; st.world.location = 'crown_keep'; });
  const dz = st => st.world.dossier || (st.world.dossier = { got: {}, secrets: {}, resolved: {}, proof: {}, inf: {}, news: [] });
  PREP.wil_crown = [null, st => { C.learn(st, 's_prince_e', 'test'); }, st => { dz(st).proof.lost_prince = { held: true }; }];
  PREP.agathe_page = [null, st => { if (S.changeGoodwill) S.changeGoodwill(st, 500, 'test'); }];
  return PREP;
};
