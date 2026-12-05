// Attacking a bordering place with your own party (design/war_news.md): who may, starting a war, siege stages, winning, losing, giving up.
// Run: cd tests && node tassault.js | grep -v ^PASS
let fails = 0; const ok = (n, c, info) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c || !info ? '' : '  [' + info + ']')); if (!c) fails++; };
const w = require(process.env.LD || './real_ld.js')(); const C = w.GAME_CAMPAIGN, S = w.GAME_SAVE, K = C.CONQUEST, G = w.GAME_DATA.gear;
const fresh = () => { const st = C.newGame({ race: 'human', name: 'T' }); st.world.rbNext = 1e9; st.world.day = 1; C.relState(st).day = 1; C.relState(st).next = 1e9; st.world.flags.guide_off = 1; return st; };
const rank = (st, f, n) => { S.joinRank(st, f, { force: true, leave: true }); while (S.getRank(st, f).rank < n) S.promote(st, f, { force: true }); };
const war = (st, a, b) => { C.relState(st).wars[[a, b].sort().join('|')] = { since: 1, by: a }; S.setRelation(st, a, b, -0.9, { both: true }); };
const own = (st, id, f) => { (st.world.nodes[id] = st.world.nodes[id] || {}).owner = f; };
const PR = 'hearthstone_priory', HWP = ['millstream', 'drowned_chapel'];
const borders = (st, f) => Object.keys(C.NODES).filter(id => !C.NODES[id].hidden && C.ownerOf(st, id) !== f && C.REL.factions.includes(C.ownerOf(st, id)) && C.supplyNeighbours(id).some(y => C.ownerOf(st, y) === f));
const won = { won: true, kills: [], survivors: [] }, lost = { won: false, kills: [], survivors: [] };
const news = st => C.relReport(st).news.map(n => n.text).join(' | ');
C.attackTick = () => {};
// a castle on the Crown's border, handed to the Banner: three stages
const CASTLE = (() => { const st = fresh(); return Object.keys(C.NODES).find(id => !C.NODES[id].hidden && C.siegeStages(id) === 3 && C.ownerOf(st, id) === 'crown' && C.supplyNeighbours(id).some(y => C.ownerOf(st, y) === 'crown')); })();
const set = (n = 3) => { const st = fresh(); rank(st, 'crown', n); own(st, CASTLE, 'broken_banner'); st.world.location = CASTLE; return [st, CASTLE]; };
const fight = (st) => { const k = C.assaultEncounter(st); const b = C.encounterBuilds(k, 'attack'); return [k, b]; };

{ const [st, T] = set(2); const o = C.assaultOk(st, T);
  ok('rank 2: shown but not allowed', o.show && !o.ok && /rank of/.test(o.reason), o.reason); }
{ const st = fresh(); st.world.location = 'lowmeadows'; ok('unsworn: nothing', !C.assaultOk(st, 'lowmeadows').show); }
{ const [st] = set(); const far = Object.keys(C.NODES).find(id => C.ownerOf(st, id) === 'broken_banner' && !C.supplyNeighbours(id).some(y => C.ownerOf(st, y) === 'crown'));
  ok('a place that does not border your land: nothing', !!far && !C.assaultOk(st, far).show, far); }
{ const [st, T] = set(); st.world.location = 'crown_keep'; ok('you must stand there', !C.assaultOk(st, T).ok && /Stand here/.test(C.assaultOk(st, T).reason)); }
{ const [st, T] = set(); const o = C.assaultOk(st, T);
  ok('rank 3 at peace: allowed', o.ok && !o.war, o.reason);
  C.relState(st).truce['broken_banner|crown'] = 99; ok('not through a truce', !C.assaultOk(st, T).ok); delete C.relState(st).truce['broken_banner|crown'];
  C.relState(st).allies.crown = 'broken_banner'; C.relState(st).allies.broken_banner = 'crown'; ok('not against an ally', !C.assaultOk(st, T).ok); C.relState(st).allies = {};
  C.clearAlerts(st);
  const r = C.assaultStart(st, T);
  ok('attacking starts the war, with no pop-up for your own choice', r.ok && r.declared && C.relAtWar(st, 'crown', 'broken_banner') && C.alerts(st).length === 0, JSON.stringify(C.alerts(st)));
  const stages = C.siegeStages(T); ok('a castle: three stages', stages === 3, T + ' ' + stages); const lv = [], n = [];
  for (let i = 0; i < stages; i++) { const [k, b] = fight(st); lv.push(b.level); n.push(b.builds.length);
    const out = C.applyEncounterResult(st, k, 'attack', won); C.relState(st);
    if (i < stages - 1) ok('stage ' + (i + 1) + ' won: the siege goes on', out.attack && !out.attack.taken && !!C.assault(st), JSON.stringify(out.attack));
    else ok('the last stage takes the place', out.attack && out.attack.taken && C.ownerOf(st, T) === 'crown' && !st.world.assault, JSON.stringify(out.attack)); }
  ok('later stages are harder: a level higher, and more defenders', lv.every((l, i) => !i || l > lv[i - 1]) && n.every((l, i) => !i || l > n[i - 1]), lv + ' / ' + n);
  ok('the war survives the days it took', C.relAtWar(st, 'crown', 'broken_banner')); }
{ const [st, T] = set(); C.assaultStart(st, T); const [k] = fight(st); const out = C.applyEncounterResult(st, k, 'attack', lost);
  ok('a lost fight ends the attack', out.attack && !out.attack.won && !st.world.assault && C.ownerOf(st, T) === 'broken_banner', JSON.stringify(out.attack));
  ok('...and the news does not claim you helped them', !/beat off[^|]*with your help/.test(news(st)), news(st)); }
{ const [st, T] = set(); C.assaultStart(st, T); let [k] = fight(st); C.applyEncounterResult(st, k, 'attack', won); st.world.location = 'crown_keep';
  ok('leaving gives the ground up', C.assault(st) === null); }
{ const [st, T] = set(); C.assaultStart(st, T); let [k] = fight(st); C.applyEncounterResult(st, k, 'attack', won); const s2 = JSON.parse(JSON.stringify(st));
  S.repair(s2); ok('a siege under way survives a save', !!C.assault(s2)); S.advanceDay(st, 2); ok('letting time pass gives it up', C.assault(st) === null); }
{ const st = fresh(); rank(st, 'crown', 3); own(st, 'millstream', 'hearthwatch'); const T = borders(st, 'crown').find(id => C.ownerOf(st, id) === 'hearthwatch'); st.world.location = T;
  ok('the Hearthwatch only after the council vote', !!T && !C.assaultOk(st, T).ok && /council/.test(C.assaultOk(st, T).reason), T); }
const freeAt = st => Object.keys(C.NODES).find(id => !C.NODES[id].hidden && C.ownerOf(st, id) === 'neutral' && C.supplyNeighbours(id).some(y => C.ownerOf(st, y) === 'crown'));
{ const st = fresh(); rank(st, 'crown', 2); const T = freeAt(st); st.world.location = T; ok('unclaimed, rank 2: shown but not allowed', !!T && C.assaultOk(st, T).show && !C.assaultOk(st, T).ok, T);
  rank(st, 'crown', 3); const o = C.assaultOk(st, T); ok('rank 3: unclaimed ground can be claimed', o.ok && o.free, o.reason);
  const wars = JSON.stringify(C.relState(st).wars), r = C.assaultStart(st, T); ok('no war is started', r.ok && !r.declared && JSON.stringify(C.relState(st).wars) === wars);
  const [k, b] = fight(st); ok('free folk defend it', b.builds.length >= 3, String(b.builds.length));
  const out = C.applyEncounterResult(st, k, 'attack', won); ok('winning takes it, with men left to hold it', out.attack.taken && C.ownerOf(st, T) === 'crown' && C.garrison(st, T) >= 1 && !st.world.assault, JSON.stringify(out.attack)); }
{ const st = fresh(); rank(st, 'crown', 3); const T = freeAt(st); st.world.location = T; C.assaultStart(st, T); const [k] = fight(st); C.applyEncounterResult(st, k, 'attack', lost);
  ok('losing leaves it unclaimed', C.ownerOf(st, T) === 'neutral' && !st.world.assault);
  for (const f of ['syndicate', 'synod', 'broken_banner']) { const s = fresh(); rank(s, f, 3); const n = Object.keys(C.NODES).filter(id => { s.world.location = id; return C.assaultOk(s, id).ok && C.assaultOk(s, id).free; }); console.log('  unclaimed places ' + f + ' can claim at the start: ' + (n.join(', ') || 'none')); } }
console.log(fails ? fails + ' FAILED' : 'ALL PASS');
