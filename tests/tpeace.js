// The peace chain (design/peace_chain.md; build plan phase 2): the engine and the Lords' and Syndicate's seats.
let seed = 41; Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const w = require(process.env.LD || './real_ld.js')(); const C = w.GAME_CAMPAIGN, S = w.GAME_SAVE; C.ROAD.on = false;   // these checks are about the old calls (the switch has its own test, tswitch.js)
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const fresh = () => { const st = C.newGame({ race: 'human', name: 'T' }); st.world.rbNext = 1e9; st.world.day = 5; C.relState(st).day = 5; C.relState(st).next = 1e9; st.inventory.gold = 5000; return st; };
const rankUp = (st, f, n) => { S.joinRank(st, f, { force: true }); while (S.getRank(st, f).rank < n) S.promote(st, f, { force: true }); };
const at = (st, id) => { st.world.location = id; };
// open a scene at a place and choose
const pick = (st, id, opt) => { const m = C.MOVES.find(x => x.id === id); at(st, m.at); st.world.moves && (st.world.moves.pending = null); const b = C.startMove(st, id); if (!b) return null; return C.chooseMove(st, opt); };
const win = (st, won) => C.applyEncounterResult(st, 'wander', null, { won, kills: [], survivors: st.party.slice() });
const offers = (st, id) => { const m = C.MOVES.find(x => x.id === id); at(st, m.at); if (st.world.moves) st.world.moves.pending = null; return C.movesHere(st, m.at).some(x => x.id === id); };
const war = (st, a, b) => { const r = C.relState(st); r.wars[[a, b].sort().join('|')] = { since: st.world.day, by: a }; S.setRelation(st, a, b, -0.9, { both: true }); };
const goodwill = (st, tier) => { for (let i = 0; i < 40 && S.goodwillTier(st).id !== tier; i++) S.changeGoodwill(st, 10, 't'); };

ok(C.validatePeace().length === 0, 'data: ' + C.validatePeace().join('; '));
ok(C.validateQuests().length === 0 && C.validate().length === 0, 'the other data checks still pass');

// ---- starting ----
let st = fresh();
ok(!C.peaceEligible(st) && !offers(st, 'peace_start'), 'a newcomer is not asked');
rankUp(st, 'broken_banner', 3);
ok(C.peaceEligible(st) && offers(st, 'peace_start'), 'rank 3 anywhere: Agathe asks');
let h = fresh(); goodwill(h, 'trusted'); ok(C.peaceEligible(h), 'so does Trusted with the Hearthwatch');
pick(st, 'peace_start', 'later'); ok(!C.peaceState(st) && offers(st, 'peace_start'), '"Not yet" keeps the offer');
pick(st, 'peace_start', 'begin'); ok(C.peaceOpen(st) && C.leadList(st).filter(l => l.id.startsWith('peace_')).length === 5, 'beginning opens a lead for every seat');
ok(C.leadList(st).find(l => l.id === 'peace_lords').text.includes('Crown Keep'), 'the lead says where to go');

// ---- the Lords ----
war(st, 'crown', 'syndicate');
ok(offers(st, 'peace_lords_1') && !offers(st, 'peace_lords_price'), 'step one is offered, the price is not');
pick(st, 'peace_lords_1', 'escort'); ok(C.peaceStep(st, 'lords') === 1 && C.peaceRegard(st, 'lords') === 1, 'an escort: step two, and well thought of');
let g = st.inventory.gold; pick(st, 'peace_lords_2', 'pay'); ok(C.peaceStep(st, 'lords') === 2 && st.inventory.gold < g, 'paying the soldiers costs gold');
let r = pick(st, 'peace_lords_3', 'ride'); ok(r.fight === 'ambush' && st.world.wander && C.ENCOUNTERS.wander.peace === 'ambush', 'the last lord means a fight');
win(st, false); st.world.wander = null; ok(offers(st, 'peace_lords_3') && !offers(st, 'peace_lords_3b'), 'losing: it can be tried again');
pick(st, 'peace_lords_3', 'ride'); win(st, true); st.world.wander = null;
ok(offers(st, 'peace_lords_3b') && !offers(st, 'peace_lords_3'), 'winning brings the choice about the ambushers');
pick(st, 'peace_lords_3b', 'trial'); ok(C.peaceStep(st, 'lords') === 3 && C.peaceRegard(st, 'lords') === 4 - 1, 'then the price');
pick(st, 'peace_lords_price', 'agree'); ok(C.peaceSworn(st, 'lords') && C.peaceState(st).seats.lords.promise.join() === 'guard,justice', 'the Lords swear');
ok(C.relAtWar(st, 'crown', 'syndicate'), 'one side swearing does not end the war');

// ---- the Syndicate ----
const L = C.attackState(st); L.list.push({ n: 900, by: 'crown', on: 'syndicate', target: 'canalgate', from: 'crown_keep', day: 5, lands: 12, stage: 0, stages: 2 }); L.talks = { 'crown|syndicate': { by: 'crown', to: 'syndicate', day: 5 } };
const owners = JSON.stringify(Object.keys(C.NODES).map(id => C.ownerOf(st, id)));
pick(st, 'peace_syndicate_1', 'gain'); const reg = C.peaceRegard(st, 'syndicate'); r = pick(st, 'peace_syndicate_2', 'expose'); win(st, false); st.world.wander = null; ok(C.peaceRegard(st, 'syndicate') === reg && offers(st, 'peace_syndicate_2'), 'a lost fight earns nothing and can be retried'); r = pick(st, 'peace_syndicate_2', 'expose'); ok(r.fight === 'factor' && C.peaceStep(st, 'syndicate') === 1, 'exposing the factor is a fight');
win(st, true); st.world.wander = null; ok(C.peaceStep(st, 'syndicate') === 2 && C.peaceRegard(st, 'syndicate') === reg + 1, 'winning it moves on, and is remembered once');
r = pick(st, 'peace_syndicate_3', 'feed'); ok(r.fight === 'train' && !offers(st, 'peace_syndicate_3'), 'the village choice, then the last front line');
win(st, false); st.world.wander = null; ok(offers(st, 'peace_syndicate_3b'), 'losing: break through again, without choosing twice');
pick(st, 'peace_syndicate_3b', 'again'); win(st, true); st.world.wander = null; ok(C.peaceStep(st, 'syndicate') === 3, 'through: the price');
r = pick(st, 'peace_syndicate_price', 'agree');
ok(C.peaceSworn(st, 'syndicate') && !C.relAtWar(st, 'crown', 'syndicate') && /war is over/.test(r.text), 'both sworn: the war ends');
ok(!C.attackState(st).list.length && !C.attackState(st).talks['crown|syndicate'], 'the armies go home and the talks close');
ok(JSON.stringify(Object.keys(C.NODES).map(id => C.ownerOf(st, id))) === owners, 'each side keeps what it holds');
ok(C.leadList(st).filter(l => ['peace_lords', 'peace_syndicate'].includes(l.id)).every(l => l.done), 'both leads are done');

// ---- the held peace ----
st.world.peace.spoil = { stage: 'done' };   // the spoiler (phase 3) is dealt with; left alone it would break this very peace
for (let i = 0; i < 200; i++) { S.setRelation(st, 'crown', 'syndicate', -0.95, { both: true }); S.advanceDay(st); }
ok(!C.relAtWar(st, 'crown', 'syndicate') && !(C.relState(st).pending && C.relState(st).pending.with === 'syndicate' && C.relState(st).pending.faction === 'crown'), 'sworn factions do not slide back into war, long after the truce');
ok(!C.grabOptions(st).some(o => o.on === 'crown'), 'no trade grab against a sworn side');
let a = fresh(); rankUp(a, 'crown', 3); pick(a, 'peace_start', 'begin'); a.world.peace.seats = { lords: { regard: 0, sworn: 5 }, syndicate: { regard: 0, sworn: 5 } };
const t = Object.keys(C.NODES).find(id => { at(a, id); return C.ownerOf(a, id) === 'syndicate' && C.assaultOk(a, id).show; });
if (t) { at(a, t); const v = C.assaultOk(a, t); ok(!v.ok && /swear a peace/.test(v.reason), 'and the player cannot break it with an attack (' + t + ')'); }
else { const nb = Object.keys(C.NODES).find(id => C.ownerOf(a, id) === 'syndicate' && !C.NODES[id].hidden && C.supplyNeighbours(id).length); (a.world.nodes[C.supplyNeighbours(nb)[0]] = a.world.nodes[C.supplyNeighbours(nb)[0]] || {}).owner = 'crown'; at(a, nb); const v = C.assaultOk(a, nb); ok(!v.ok && /swear a peace/.test(v.reason), 'and the player cannot break it with an attack (' + nb + ')'); }

// ---- shortcuts ----
let o = fresh(); rankUp(o, 'crown', 3); pick(o, 'peace_start', 'begin');
ok(C.peaceStep(o, 'lords') === 3 && offers(o, 'peace_lords_price') && !offers(o, 'peace_lords_1'), 'your own faction goes straight to its price');
let lv = fresh(); rankUp(lv, 'broken_banner', 3); pick(lv, 'peace_start', 'begin');
['pc_s1', 'pc_s2', 'pc_s3_won'].forEach(k => lv.world.flags[k] = 5); C.gainLeverage(lv, 'lev_crane', 't'); const s0 = S.getStanding(lv, 'syndicate');
pick(lv, 'peace_syndicate_price', 'leverage'); ok(C.peaceSworn(lv, 'syndicate') && !C.leverageHeld(lv, 'lev_crane') && S.getStanding(lv, 'syndicate') < s0 && !C.peaceState(lv).seats.syndicate.promise.length, 'leverage: sworn with no price, and it costs you');

// ---- hostile seats ----
let e = fresh(); rankUp(e, 'broken_banner', 3); pick(e, 'peace_start', 'begin'); S.changeStanding(e, 'crown', -2000, { reason: 't', ripple: false });
ok(S.standingTier(e, 'crown').id === 'hostile' && !offers(e, 'peace_lords_1') && offers(e, 'peace_conduct'), 'a hostile seat needs a safe-conduct');
ok(/safe-conduct/.test(C.leadList(e).find(l => l.id === 'peace_lords').text), 'and the lead says so');
pick(e, 'peace_conduct', 'take'); ok(offers(e, 'peace_lords_1'), 'with the seal they receive you');

// ---- canvassing remembers ----
const moot = (n) => { const m = fresh(); rankUp(m, 'broken_banner', 3); pick(m, 'peace_start', 'begin'); m.world.peace.seats.lords = { regard: n, sworn: null }; m.world.flags.exposed_succession = 5; C.mootCall(m, 'writ'); return C.canvassOptions(m, 'lords').find(x => x.id === 'persuade'); };
ok(moot(3).ok && !moot(-3).ok && /remember/.test(moot(-3).why), 'a seat that thinks well of you can be persuaded; one that thinks ill cannot');

// ---- closing ----
let c = fresh(); rankUp(c, 'broken_banner', 3); pick(c, 'peace_start', 'begin'); c.world.flags.exposed_succession = 5; ok(C.mootCall(c, 'writ').ok && !C.peaceOpen(c) && !offers(c, 'peace_lords_1') && C.leadList(c).filter(l => l.id.startsWith('peace_')).every(l => l.done), 'a called Moot closes the chain');
let d = fresh(); rankUp(d, 'broken_banner', 3); pick(d, 'peace_start', 'begin'); d.world.peace.seats = { lords: { regard: 0, sworn: 5 }, syndicate: { regard: 0, sworn: 5 } }; C.startWarToEnd(d);
ok(!C.peaceOpen(d) && C.relAtWar(d, 'crown', 'syndicate'), 'a war past stopping closes it and breaks the held peace');

// ---- saves ----
const copy = S.repair(JSON.parse(JSON.stringify(st))).state; ok(C.peaceSworn(copy, 'lords') && C.peaceHeld(copy, 'crown', 'syndicate'), 'it survives a save and load');
const old = fresh(); delete old.world.peace; S.repair(old); for (let i = 0; i < 30; i++) S.advanceDay(old); ok(!old.world.peace, 'an old save has no chain until it is begun');
console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
