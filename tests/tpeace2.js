// The rest of the peace chain (design/peace_chain.md; build plan phase 3): the Synod, Hearthwatch and Banner seats, clashing prices,
// the spoiler and its repair, and the bell.
let seed = 77; Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const w = require(process.env.LD || './real_ld.js')(); const C = w.GAME_CAMPAIGN, S = w.GAME_SAVE; C.ROAD.on = false;   // these checks are about the old calls (the switch has its own test, tswitch.js)
let fails = 0; const ok = (c, m, info) => { console.log((c ? 'PASS ' : 'FAIL ') + m + (c || info === undefined ? '' : '  [' + info + ']')); if (!c) fails++; };
const fresh = () => { const st = C.newGame({ race: 'human', name: 'T' }); st.world.rbNext = 1e9; st.world.day = 5; C.relState(st).day = 5; C.relState(st).next = 1e9; st.inventory.gold = 5000; const r = C.relState(st); r.wars = {}; r.pending = null; return st; };
const rankUp = (st, f, n) => { S.joinRank(st, f, { force: true }); while (S.getRank(st, f).rank < n) S.promote(st, f, { force: true }); };
const goodwill = (st, tier) => { for (let i = 0; i < 40 && S.goodwillTier(st).id !== tier; i++) S.changeGoodwill(st, 10, 't'); };
const at = (st, id) => { st.world.location = id; };
const offers = (st, id) => { const m = C.MOVES.find(x => x.id === id); if (!m) return false; at(st, m.at); if (st.world.moves) st.world.moves.pending = null; return C.movesHere(st, m.at).some(x => x.id === id); };
const pick = (st, id, opt) => { const m = C.MOVES.find(x => x.id === id); at(st, m.at); if (st.world.moves) st.world.moves.pending = null; const b = C.startMove(st, id); if (!b) return { missing: true }; return C.chooseMove(st, opt); };
const win = (st, won) => { C.applyEncounterResult(st, 'wander', null, { won, kills: [], survivors: st.party.slice() }); st.world.wander = null; };
const fightIt = (st, id, opt, won) => { const r = pick(st, id, opt); if (r.fight) win(st, won !== false); return r; };
const war = (st, a, b) => { const r = C.relState(st); r.wars[[a, b].sort().join('|')] = { since: st.world.day, by: a }; S.setRelation(st, a, b, -0.9, { both: true }); };
const begun = (f) => { const st = fresh(); rankUp(st, f || 'broken_banner', 3); pick(st, 'peace_start', 'begin'); return st; };
const swearNow = (st, k, how) => C.peaceSwear(st, k, how);
const lead = (st, id) => C.leadList(st).find(l => l.id === id);

ok(C.validatePeace().length === 0, 'data', C.validatePeace().join('; '));
ok(C.validate().length === 0 && C.validateQuests().length === 0, 'the other data checks pass');

// ---- the Synod ----
let st = begun();
ok(offers(st, 'peace_synod_1'), 'the Archon will talk');
pick(st, 'peace_synod_1', 'quiet'); pick(st, 'peace_synod_2', 'night'); ok(C.peaceStep(st, 'synod') === 2, 'two steps');
fightIt(st, 'peace_synod_3', 'go', false); ok(offers(st, 'peace_synod_3'), 'a lost fight can be retried');
fightIt(st, 'peace_synod_3', 'go'); ok(offers(st, 'peace_synod_3b'), 'then what to do with her');
pick(st, 'peace_synod_3b', 'vell'); ok(C.peaceStep(st, 'synod') === 3 && offers(st, 'peace_synod_price'), 'then the price');
pick(st, 'peace_synod_price', 'agree'); ok(C.peaceSworn(st, 'synod') && st.world.peace.seats.synod.promise.join() === 'law', 'the Synod swears');

// ---- the Hearthwatch ----
st = begun();
pick(st, 'peace_hearth_1', 'synod'); ok(offers(st, 'peace_hearth_2_synod') && !offers(st, 'peace_hearth_2_crown'), 'the chosen camp comes first');
let g = st.inventory.gold; pick(st, 'peace_hearth_2_synod', 'buy'); const c1 = g - st.inventory.gold;
g = st.inventory.gold; pick(st, 'peace_hearth_2_crown', 'buy'); ok(g - st.inventory.gold > c1 && C.peaceStep(st, 'hearthwatch') === 2, 'the second camp costs more');
fightIt(st, 'peace_hearth_3', 'stand'); pick(st, 'peace_hearth_3b', 'keep'); ok(C.peaceStep(st, 'hearthwatch') === 3, 'walked home');
pick(st, 'peace_hearthwatch_price', 'agree'); ok(C.peaceSworn(st, 'hearthwatch') && st.world.peace.seats.hearthwatch.promise.join() === 'nosteel,forgive,sanctuary', 'the Hearthwatch swear');
st = begun(); pick(st, 'peace_hearth_1', 'crown'); fightIt(st, 'peace_hearth_2_crown', 'break'); ok(st.world.flags.pc_h2c === 'broke' && offers(st, 'peace_hearth_2_synod'), 'or break them out');
let hw = fresh(); goodwill(hw, 'trusted'); pick(hw, 'peace_start', 'begin'); ok(C.peaceStep(hw, 'hearthwatch') === 3 && C.peaceStep(hw, 'lords') === 0, 'one who is theirs goes straight to the Hearthwatch price');

// ---- the Banner ----
st = begun('crown');
pick(st, 'peace_banner_1', 'watch'); pick(st, 'peace_banner_2', 'wil');
S.changeGoodwill(st, 30, 't'); let gw0 = S.getGoodwill(st); fightIt(st, 'peace_banner_3', 'walk', false); ok(S.getGoodwill(st) < gw0, 'a lost gate costs the surety');
fightIt(st, 'peace_banner_3', 'walk'); pick(st, 'peace_banner_3b', 'spare'); pick(st, 'peace_banner_price', 'agree'); ok(C.peaceSworn(st, 'banner'), 'the Banner swears');

// ---- clashes ----
const two = () => { const s = begun('crown'); s.world.peace.seats.syndicate = { regard: 0, sworn: null }; swearNow(s, 'syndicate', 'price'); ['pc_h1', 'pc_h2c', 'pc_h2s', 'pc_h3'].forEach(k => s.world.flags[k] = 'x'); return s; };
st = two();
ok(C.peaceClash(st, 'hearthwatch') === 'debts' && offers(st, 'peace_clash_debts_hearthwatch') && !offers(st, 'peace_hearthwatch_price'), 'a clash comes before the price');
ok(/clash/i.test(lead(st, 'peace_hearthwatch').text), 'and the lead says so');
pick(st, 'peace_clash_debts_hearthwatch', 'side');
ok(C.peaceRegard(st, 'syndicate') === -2 && C.peaceSworn(st, 'syndicate') && !st.world.peace.seats.syndicate.promise.includes('debts') && offers(st, 'peace_hearthwatch_price'), 'siding: the other stays sworn, without it, and resents it');
pick(st, 'peace_hearthwatch_price', 'agree'); ok(st.world.peace.seats.hearthwatch.promise.includes('forgive'), 'and the price follows');
st = two(); pick(st, 'peace_clash_debts_hearthwatch', 'keep'); pick(st, 'peace_hearthwatch_price', 'agree');
ok(C.peaceRegard(st, 'hearthwatch') === -2 && !st.world.peace.seats.hearthwatch.promise.includes('forgive') && st.world.peace.seats.hearthwatch.promise.includes('nosteel'), 'keeping faith: the new seat goes without that one demand');
st = begun('crown'); swearNow(st, 'hearthwatch', 'price'); ['pc_s1', 'pc_s2', 'pc_s3_won'].forEach(k => st.world.flags[k] = 5);
let r = pick(st, "peace_clash_debts_syndicate", "keep");
ok(C.peaceSworn(st, 'syndicate') && st.world.peace.seats.syndicate.how === 'sided' && /anyway/.test(r.text), 'a seat with nothing left to ask swears anyway, resentful');
st = two(); pick(st, 'peace_clash_debts_hearthwatch', 'third');
ok(offers(st, 'peace_third_debts') && !offers(st, 'peace_hearthwatch_price') && /third way/i.test(lead(st, 'peace_hearthwatch').text), 'the third way is a quest of its own');
g = st.inventory.gold; fightIt(st, 'peace_third_debts', 'do', false); const paid = g - st.inventory.gold; fightIt(st, 'peace_third_debts', 'do'); ok(paid > 0 && g - st.inventory.gold <= paid, 'paid once, even after a lost fight');
ok(st.world.peace.clash.debts.how === 'third' && C.peaceRegard(st, 'syndicate') === 1 && offers(st, 'peace_hearthwatch_price'), 'both promises can be kept');
ok(C.peaceClash(st, 'hearthwatch') === null, 'and it is settled');
st = begun('crown'); swearNow(st, 'syndicate', 'leverage'); ['pc_h1', 'pc_h2c', 'pc_h2s', 'pc_h3'].forEach(k => st.world.flags[k] = 'x'); ok(!C.peaceClash(st, 'hearthwatch'), 'a seat forced to swear was promised nothing, so nothing clashes');
for (const [id, c] of Object.entries(C.PEACE.clashes)) {
  const [j, k] = Object.keys(c); const s = begun(); s.world.peace.hwMember = false; swearNow(s, j, 'price');
  ['pc_l1', 'pc_l2', 'pc_l3', 'pc_s1', 'pc_s2', 'pc_s3_won', 'pc_y1', 'pc_y2', 'pc_y3', 'pc_h1', 'pc_h2c', 'pc_h2s', 'pc_h3', 'pc_b1', 'pc_b2', 'pc_b3'].forEach(f => s.world.flags[f] = 'x');
  ok(C.peaceClash(s, k) === id && offers(s, 'peace_clash_' + id + '_' + k), id + ' clash appears');
  pick(s, 'peace_clash_' + id + '_' + k, 'third'); const t = pick(s, 'peace_third_' + id, 'do'); ok(t.fight === 'third_' + id, id + ' third way is a fight');
  win(s, true); ok(s.world.peace.clash[id].how === 'third', id + ' resolved');
}

// ---- the spoiler ----
const raided = () => { const s = begun(); war(s, 'crown', 'syndicate'); swearNow(s, 'lords', 'price'); swearNow(s, 'syndicate', 'price'); return s; };
st = raided(); let sp = st.world.peace.spoil;
ok(sp && sp.stage === 'raid' && sp.f !== sp.framed && sp.victim !== sp.framed, 'the second seat brings a spoiler', JSON.stringify(sp));
ok(C.alerts(st).some(a => /raided/.test(a.text)) && /day \d+/.test(lead(st, 'peace_spoil').text), 'news, and a lead with the day');
const sid = s => { const p = s.world.peace.spoil, o = { crown: 'calloway', syndicate: 'brask', synod: 'hesketh', broken_banner: 'greaves' }[p.f]; return 'peace_spoil_' + o + '_' + p.victim + '_' + p.n; };
ok(offers(st, sid(st)), 'it waits at the raided place');
fightIt(st, sid(st), 'prove'); ok(st.world.peace.spoil.stage === 'done' && !C.relAtWar(st, sp.victim, sp.framed), 'proved: the peace holds');
// lose, mend, lose again
st = raided(); sp = st.world.peace.spoil; fightIt(st, sid(st), 'prove', false);
ok(sp.stage === 'mend' && C.relAtWar(st, sp.victim, sp.framed), 'lost: that war restarts');
ok(sp.victim === sp.f && [sp.victim, sp.framed].sort().join() === 'crown,syndicate', 'it is the war the chain ended', JSON.stringify(sp));
const seatOf = f => Object.keys(C.PEACE.seats).find(k => C.PEACE.seats[k].faction === f);
const ks = [seatOf(sp.victim), seatOf(sp.framed)];
ok(ks.every(k => offers(st, 'peace_mend_' + k)) && /Mend/.test(lead(st, 'peace_spoil').text), 'both seats must be seen');
pick(st, 'peace_mend_' + ks[0], 'pay'); fightIt(st, 'peace_mend_' + ks[1], 'fight');
ok(sp.stage === 'wait' && !C.relAtWar(st, sp.victim, sp.framed), 'mended');
for (let i = 0; i < 15 && sp.stage === 'wait'; i++) { S.advanceDay(st); C.relTick(st); }
ok(sp.stage === 'raid' && sp.n === 2, 'the officer tries once more', JSON.stringify(sp));
st.world.day = sp.due + 1; C.relTick(st);
ok(sp.stage === 'lost' && st.world.peace.broken && C.warToEnd(st) && !C.peaceOpen(st) && C.relAtWar(st, sp.victim, sp.framed), 'come too late the second time: the war goes to its end');
st.world.flags.exposed_succession = 5; ok(!C.mootCallReasons(st).length && !C.mootCall(st, 'writ').ok, 'and no Moot can be called');
st = raided(); sp = st.world.peace.spoil; st.world.day = sp.due + 1; C.relTick(st); ok(sp.stage === 'mend', 'too late the first time can be mended');
let un = begun(); swearNow(un, 'lords', 'price'); swearNow(un, 'hearthwatch', 'price'); ok(!un.world.peace.spoil, 'no spoiler until two seats that can fight have sworn');

// ---- the bell ----
const all = (bannerWar) => { const s = begun(); if (bannerWar) war(s, 'broken_banner', 'synod'); ['lords', 'syndicate', 'synod', 'hearthwatch'].forEach(k => swearNow(s, k, 'price')); if (s.world.peace.spoil.stage === 'raid') fightIt(s, sid(s), 'prove'); return s; };
st = all(false); ok(C.peaceBellReady(st) && offers(st, 'peace_bell') && lead(st, 'peace_bell'), 'four seats and no war: the bell', JSON.stringify([C.peaceBellNeeds(st), st.world.peace.spoil, C.relState(st).wars]));
ok(!C.mootCheck(st), 'it never rings by itself');
r = pick(st, 'peace_bell', 'ring'); ok(C.moot(st).called !== null && C.moot(st).by === 'peace' && !C.moot(st).seated.banner, 'the player rings it');
ok(C.peaceHeld(st, 'crown', 'syndicate'), 'the peace holds while the Moot sits');
for (let i = 0; i < 100; i++) { S.setRelation(st, 'crown', 'syndicate', -0.95, { both: true }); S.advanceDay(st); C.relTick(st); } ok(!C.relAtWar(st, 'crown', 'syndicate'), 'really');
st = all(true); ok(!C.peaceBellReady(st) && C.peaceBellNeeds(st).join() === 'banner', 'a Banner at war must swear too');
swearNow(st, 'banner', 'price'); if (st.world.peace.spoil.stage === 'raid') fightIt(st, sid(st), 'prove');
ok(C.peaceBellReady(st), 'then it can ring'); pick(st, 'peace_bell', 'ring'); ok(C.moot(st).seated.banner, 'and the Banner sits');
st = all(false); war(st, 'broken_banner', 'synod'); ok(!C.peaceBellReady(st), 'no bell while anyone fights');

// ---- saves from phase 2 ----
const old = begun(); old.world.peace = { since: 5, seats: { lords: { regard: 1, sworn: 5, how: 'price', promise: 'guard' } } }; delete old.world.leads.peace_synod;
const cp = JSON.parse(JSON.stringify(old)); const fx = S.repair(cp).state;
ok(fx.world.peace.seats.lords.promise.join() === 'guard,justice' && fx.world.leads.peace_synod, 'a phase 2 save gets the new seats and keeps its promise');
const sv = raided(); const cp2 = JSON.parse(JSON.stringify(sv)); const fy = S.repair(cp2).state; ok(fy.world.peace.spoil.stage === 'raid', 'a raid survives a save');

// ---- the whole road, scene by scene, with every kind of choice ----
for (let run = 0; run < 24; run++) {
  const f = ['crown', 'syndicate', 'synod', 'broken_banner', null, null][run % 6];
  const s = fresh(); if (f) rankUp(s, f, 3); else goodwill(s, 'trusted');
  if (run % 3) war(s, 'crown', 'syndicate'); if (run % 4 === 1) war(s, 'broken_banner', 'synod');
  let n = run * 7 + 3; const rnd = k => (n = (n * 48271) % 2147483647) % k;
  pick(s, 'peace_start', 'begin'); let steps = 0, rang = false; const trail = [];
  while (steps++ < 250 && !rang && !C.warToEnd(s)) {
    if (s.inventory.gold < 2000) s.inventory.gold = 5000;
    const due = C.MOVES.filter(m => m.id.startsWith('peace_') && offers(s, m.id));
    if (!due.length) { s.world.day += 3; C.relTick(s); continue; }
    const m = due[rnd(due.length)]; at(s, m.at); s.world.moves.pending = null; const beat = C.startMove(s, m.id);
    const opts = beat.options.filter(o => o.id !== 'later'); if (!opts.length) continue;
    const o = opts[rnd(opts.length)], r = C.chooseMove(s, o.id); trail.push(m.id + ':' + o.id);
    if (r.fight) win(s, rnd(5) > 0);
    rang = C.moot(s).called !== null;
  }
  ok(rang || C.warToEnd(s), 'run ' + run + ' (' + (f || 'Hearthwatch friend') + ') ends: ' + (rang ? 'the bell' : 'war') + ' after ' + trail.length + ' choices', JSON.stringify([C.peaceBellNeeds(s), s.world.peace.spoil, Object.keys(C.relState(s).wars), trail.slice(-5)]));
}
console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
