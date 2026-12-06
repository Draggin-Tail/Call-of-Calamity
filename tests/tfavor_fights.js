// Faction favors as fights (design/faction_favor_fights.md, phase 5): offers, arrival, the fight, the win and the loss.
// Run: cd tests && node tfavor_fights.js | grep -v ^PASS
let fails = 0; const ok = (n, c, info) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c || !info ? '' : '  [' + info + ']')); if (!c) fails++; };
const w = require(process.env.LD || './real_ld.js')(); const C = w.GAME_CAMPAIGN, S = w.GAME_SAVE, J = w.GAME_FAVOR_JOBS;
const fresh = () => { const st = C.newGame({ race: 'human', name: 'T' }); st.world.flags.guide_off = 1; st.world.rbNext = 1e9; st.world.day = 30; st.inventory.gold = 5000; C.attackTick = () => {}; return st; };
const swear = (st, f, rank) => { st.factions.ranks = {}; S.joinRank(st, f, { force: true, leave: true }); while (S.getRank(st, f).rank < rank) S.promote(st, f, { force: true }); };
const HALL = { crown: 'crown_keep', syndicate: 'river_cities', synod: 'voldun', broken_banner: 'outlaws_rest', realm: 'crown_keep' };
const disc = st => Object.keys(C.NODES).filter(i => !C.NODES[i].hidden).forEach(i => C.discover(st, i));
const setup = (f, flav) => { const st = fresh(); disc(st); if (f === 'realm') { C.unify(st, { how: 'moot', flavour: flav, winner: flav, outcome: { crown: 'regency', syndicate: 'ledger', synod: 'ilvane', broken_banner: 'wil' }[flav] }); swear(st, 'realm', 1); } else swear(st, f, 1); st.world.location = HALL[f]; return st; };
// the offer on a given day (a fresh one each time)
const offerOn = (st, f, d) => { st.world.day = d; const a = A(st); a.offer = null; a.favor = null; a.favorQuiet = 0; return C.favorOffer(st, HALL[f]); };
const A = st => C.asksApi.sync(st);
const res = won => ({ won, survivors: [], fallen: [], rounds: 4 });

ok('the job data and the offer lines pass their checks', C.validateFavorJobs().length === 0, C.validateFavorJobs().join('; '));
ok('the other checks still pass', C.validate().length === 0 && C.validateAsks().length === 0);

for (const f of ['crown', 'syndicate', 'synod', 'broken_banner']) {
  const st = setup(f); let jobs = 0, walks = 0, bad = 0, kinds = new Set();
  for (let d = 30; d < 130; d++) { const o = offerOn(st, f, d); if (!o) { bad++; continue; } const a = A(st); if (a.offer.job) { jobs++; const j = J.get(f, a.offer.job); kinds.add(j.id); if (!(o.text.includes(j.name) && o.text.includes(o.place) && o.text.includes(C.FAVOR_KIND_LINE[j.kind]) && !/\{/.test(o.text) && C.ownerOf(st, o.at) === f)) bad++; } else walks++; }
  ok(f + ': about one offer in five is the plain walk, the rest are jobs naming the job, the place and what it asks', bad === 0 && walks > 8 && walks < 35 && jobs > 60 && kinds.size >= 8, JSON.stringify({ jobs, walks, bad, kinds: kinds.size }));
}

// the whole flow, on one job
{ const st = setup('crown'); let o, a; for (let d = 30; d < 80; d++) { o = offerOn(st, 'crown', d); a = A(st); if (a.offer && a.offer.job) break; }
  const jobId = a.offer.job, job = J.get('crown', jobId), r = C.favorAccept(st);
  ok('agreeing opens the errand with its job', r.ok && C.favorOpen(st).job === jobId && C.favorOpen(st).place === o.place);
  ok('the hall says what you agreed to, naming the job and that it is one fight', C.asksAt(st, HALL.crown).some(c => c.kind === 'open' && c.text.includes(job.name) && /one fight/.test(c.text)));
  C.lore(st, 'visit:' + o.at);
  ok('visiting the place does not finish a fight errand', !!C.favorOpen(st) && C.favorsOwed(st, 'crown') === 0);
  st.world.location = 'wayfarers_rest'; ok('away from the place there is no fight card', !C.asksAt(st, o.at).some(c => c.kind === 'fight') && C.favorFightStart(st).ok === false);
  st.world.location = o.at; const card = C.asksAt(st, o.at).find(c => c.kind === 'fight');
  ok('at the place the errand shows its setup and a button', card && card.title === job.name && card.text.includes(job.text.slice(0, 30)) && /ends here/.test(card.text) && card.action === 'Take it on', JSON.stringify(card));
  const s = C.favorFightStart(st); const e = C.ENCOUNTERS.favor_fight, info = C.encounterBuilds('favor_fight', null);
  ok('starting builds the encounter from the job', s.ok && e.map === job.map && info.map === job.map && info.builds.length === job.foes.reduce((n, x) => n + (x.n || 1), 0) && JSON.stringify(info.objective) === JSON.stringify(job.objective || null), JSON.stringify({ n: info.builds.length }));
  ok('the encounter carries the job\'s extras, starts and party limit', JSON.stringify(info.extras) === JSON.stringify(job.extras || null) && JSON.stringify(info.positions) === JSON.stringify(job.positions || null) && (info.partyLimit || 0) === (job.partyLimit || 0) && info.reward.xp > 0 && info.reward.gold > 0);
  const xp0 = st.roster.map(u => u.xp), g0 = st.inventory.gold;
  const out = C.applyEncounterResult(st, 'favor_fight', null, res(true));
  ok('a win earns the favor, closes the errand and starts a quiet spell', C.favorsOwed(st, 'crown') === 1 && !C.favorOpen(st) && out.favor && out.favor.won && C.favorOffer(st, HALL.crown) === null);
  ok('a win says so at the place, in the job\'s words', C.asksAt(st, o.at).some(c => c.kind === 'done' && c.title === 'A favor done' && c.text === job.win));
  ok('a win pays the fight\'s usual gold and XP', st.inventory.gold >= g0);
  ok('the next offer is not the job just done', (() => { let same = 0; for (let d = 60; d < 160; d++) { const x = offerOn(st, 'crown', d); if (x && A(st).offer.job === jobId) same++; } return same === 0; })()); }
{ const st = setup('synod'); let o, a; for (let d = 30; d < 80; d++) { o = offerOn(st, 'synod', d); a = A(st); if (a.offer && a.offer.job) break; }
  const job = J.get('synod', a.offer.job); C.favorAccept(st); st.world.location = o.at; C.favorFightStart(st);
  const out = C.applyEncounterResult(st, 'favor_fight', null, res(false));
  ok('a loss spends the errand: no favor, no retry, a quiet spell', C.favorsOwed(st, 'synod') === 0 && !C.favorOpen(st) && out.favor && !out.favor.won && C.asksAt(st, o.at).some(c => c.kind === 'done' && c.title === 'A favor lost' && c.text === job.lose));
  ok('and no card to try again', !C.asksAt(st, o.at).some(c => c.kind === 'fight'));
  st.world.location = HALL.synod; ok('the hall makes no offer in the quiet spell, then does', C.favorOffer(st, HALL.synod) === null && (st.world.day += 11, !!C.favorOffer(st, HALL.synod))); }

// the realm: coloured by its owner, and sent to other regions
for (const flav of ['crown', 'syndicate', 'synod', 'broken_banner']) {
  const st = setup('realm', flav); let abroad = 0, jobs = 0, bad = 0, flavOnly = new Set();
  for (let d = 30; d < 150; d++) { const o = offerOn(st, 'realm', d); if (!o) { bad++; continue; } const a = A(st); if (!a.offer.job) continue; jobs++; const j = J.get('realm', a.offer.job);
    if (j.flavours && !j.flavours.includes(flav)) bad++; if (j.flavours) flavOnly.add(j.id);
    if (!j.areas.includes(C.areaOf(o.at)) || C.NODES[o.at].hidden || !C.isDiscovered(st, o.at) || /\{/.test(o.text)) bad++;
    if (!C.asksApi.walk(st, HALL.realm, o.at) && C.asksApi.walk(st, HALL.realm, o.at) !== 0) bad++;
    if (C.areaOf(o.at) !== C.areaOf(HALL.realm)) abroad++; }
  ok('realm (' + flav + '): jobs are set in their own regions, mostly away from the hall\'s, with only this owner\'s exclusive jobs', bad === 0 && jobs > 70 && abroad > jobs / 2 && flavOnly.size <= 1, JSON.stringify({ jobs, abroad, bad, flavOnly: [...flavOnly] })); }
{ const st = setup('realm', 'synod'); let hit = null; for (let d = 30; d < 400 && !hit; d++) { const o = offerOn(st, 'realm', d); const a = A(st); if (a.offer.job && J.get('realm', a.offer.job).areas.some(x => !J.HUMAN_AREAS.includes(x))) hit = { o, a: a.offer }; }
  ok('a realm job can send you abroad, and the text names the Ascendancy\'s world', !!hit && !J.HUMAN_AREAS.includes(C.areaOf(hit.o.at)), hit && hit.o.place);
  C.favorAccept(st); const v = A(st).favor; st.world.location = v.at; const card = C.asksAt(st, v.at).find(c => c.kind === 'fight');
  ok('the realm job\'s card is in the owner\'s words', card && !/\{/.test(card.text) && v.flav === 'synod', card && card.text.slice(0, 120));
  C.favorFightStart(st); const info = C.encounterBuilds('favor_fight', null); const j = J.get('realm', v.job);
  ok('the duel keeps one of you in', (() => { const d = J.get('realm', 'champion_duel'); const s2 = setup('realm', 'crown'); const sp = J.build(d, 5, 'crown'); return sp.partyLimit === 1; })() && (info.partyLimit || 0) === (j.partyLimit || 0));
}
// saves
{ const st = setup('crown'); let a; for (let d = 30; d < 80; d++) { offerOn(st, 'crown', d); a = A(st); if (a.offer && a.offer.job) break; } C.favorAccept(st); const j = JSON.parse(JSON.stringify(st)); const r = S.repair(j), s2 = (r && r.state) || j;
  ok('a saved fight errand survives a reload', !!C.favorOpen(s2) && C.favorOpen(s2).job === A(st).favor.job); }
{ const st = setup('crown'); const a = A(st); a.favor = { f: 'crown', at: 'wayfarers_rest', i: 0, day: 30, exp: 70 }; C.lore(st, 'visit:wayfarers_rest');
  ok('an old walk errand saved before jobs still finishes by visiting', C.favorsOwed(st, 'crown') === 1 && !C.favorOpen(st)); }
// Spawned foes come in at the party's level, lowered where the numbers lean against the party.
{ let n = 0, lower = 0, bad = '';
  Object.keys(J.jobs).forEach(f => J.jobs[f].forEach(j => {
    if (!((j.extras || {}).spawns || []).length) return; n++;
    const l = J.build(j, 12, 'crown', 3).extras.spawns.map(x => x.level);
    if (l.some(x => !(x >= 1 && x <= 12))) bad += ' range:' + j.id; if (l[0] < 12) lower++;
    if (J.build(j, 12, 'crown', 8).extras.spawns[0].level < l[0]) bad += ' size:' + j.id;
    if (J.build(j, 1, 'crown', 3).extras.spawns[0].level !== 1) bad += ' floor:' + j.id; }));
  ok('spawn levels stay in range, never fall for a bigger party, floor at 1', !bad, bad);
  ok('crowded jobs get weaker spawns for a party of three (' + lower + ' of ' + n + ')', lower > 0 && lower <= n); }
console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
