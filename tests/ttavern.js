// Taverns v2, phase A (design/taverns_v2.md): keepers, familiarity in words, the known-face price, a regular's settled whispers and
// rumours, a friend's job and talk, cooling (siding against the owner, turning Hostile), a change of owner, saves.
// Run: cd tests && node ttavern.js | grep -v ^PASS
let fails = 0; const ok = (n, c, info) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c || !info ? '' : '  [' + info + ']')); if (!c) fails++; };
const w = require(process.env.LD || './real_ld.js')(); const C = w.GAME_CAMPAIGN, S = w.GAME_SAVE;
const fresh = (at, day) => { const st = C.newGame({ race: 'human', name: 'T' }); st.world.flags.guide_off = 1; st.world.rbNext = 1e9; st.world.location = at || 'crown_keep'; st.world.day = day || 1; st.inventory.gold = 5000; st.world.tvCount = 5; return st; };
const own = (st, id, f) => { (st.world.nodes[id] = st.world.nodes[id] || {}).owner = f; };
const visit = (st, id) => { st.world.day++; st.world.location = id; return C.tavernVisit(st, id); };
const ids = Object.keys(C.NODES).filter(C.hasTavern);

// ---- data ----
ok('the tavern data checks pass', C.validateTaverns().length === 0, C.validateTaverns().join('; '));
ok('the other data checks still pass', C.validate().length === 0 && C.validateQuests().length === 0 && C.validatePlot().length === 0);
ok('fifteen hand-written keepers, each at a tavern', Object.keys(C.KEEPERS).length === 15 && Object.keys(C.KEEPERS).every(C.hasTavern));
ok('every tavern has a keeper and a keeper job', ids.every(id => C.keeperOf(fresh(), id) && C.JOBS['kp_' + id] && C.JOBS['kp_' + id].keeper));
{ const a = fresh(), b = fresh(); ok('a built keeper is the same in every save', ids.every(id => C.keeperOf(a, id).name === C.keeperOf(b, id).name)); }
{ const names = ids.map(id => C.keeperOf(fresh(), id).name); ok('keepers have different names in most places', new Set(names).size >= ids.length * 0.85, new Set(names).size + '/' + ids.length); }
ok('a keeper job is paid on the scaled gold rule', C.JOBS.kp_crown_keep.reward.gold === Math.round(35 * C.GOLD.flat), C.JOBS.kp_crown_keep.reward.gold);

// ---- familiarity ----
{ const st = fresh(); const words = []; let r;
  for (let i = 0; i < 12; i++) { r = visit(st, 'crown_keep'); words.push(r.keeper.word); }
  ok('the first visit is from a stranger', words[0] === 'a stranger');
  ok('three visits make a known face, seven a regular, twelve a friend of the house', words[2] === 'a known face' && words[6] === 'a regular' && words[11] === 'a friend of the house', words.join(','));
  ok('the step up is announced once', r.keeper.up === 'a friend of the house' && visit(st, 'crown_keep').keeper.up === null);
  ok('the keeper is named and speaks', r.keeper.name === 'Odda Ferrant' && /^"/.test(r.keeper.line));
  ok('no numbers in what the keeper card says about you', !/\d/.test(r.keeper.word + r.keeper.line + (r.keeper.talk || '')));
  ok('a friend hears the keeper\'s own talk', !!r.keeper.talk);
  ok('the place sheet line names the keeper and the tier', C.keeperAt(st, 'crown_keep').word === 'a friend of the house'); }
{ const st = fresh(); visit(st, 'crown_keep'); const r = C.tavernVisit(st, 'crown_keep'); ok('still one visit a day', !r.ok && C.familiarity(st, 'crown_keep') === 1); }

// ---- a known face: cheaper news ----
{ let hit = null;
  for (let d = 2; d < 400 && !hit; d++) { const st = fresh('rivermeet', d); st.world.tvKnown = { rivermeet: 5 }; const r = C.tavernVisit(st, 'rivermeet'); if (r.ok && st.world.tvPending && st.world.tvPending.id === 'news') hit = { st, r }; }
  ok('a known face is offered news', !!hit);
  if (hit) { const o = hit.st.world.tvPending.options.find(x => x.id === 'pay'), g = hit.st.inventory.gold;
    ok('...for ten gold, in the label and the charge', o.gold === -10 && /10 gold/.test(o.label) && hit.r.scene.choice.options.some(x => /10 gold/.test(x.label)));
    C.tavernChoose(hit.st, 'pay'); ok('...and ten gold is what it costs', hit.st.inventory.gold === g - 10); } }
{ let price = null; for (let d = 2; d < 400 && price === null; d++) { const st = fresh('rivermeet', d); const r = C.tavernVisit(st, 'rivermeet'); if (r.ok && st.world.tvPending && st.world.tvPending.id === 'news') price = st.world.tvPending.options.find(x => x.id === 'pay').gold; }
  ok('a stranger still pays fifteen', price === -15, price); }

// ---- a regular: settled whispers, more rumours ----
{ const st = fresh('crown_keep', 5); C.learn(st, 's_succ_r2', 'test'); st.world.day = 6; st.world.tvKnown = { crown_keep: 7 };
  const r = C.tavernVisit(st, 'crown_keep');
  ok('a regular has a false whisper about the owner settled', r.keeper.settled && r.keeper.settled.truth === false && C.rumourState(st, 's_succ_r2') === 'false', JSON.stringify(r.keeper.settled));
  C.learn(st, 's_succ_r1', 'test'); const r2 = visit(st, 'crown_keep');
  ok('...and a true one confirmed', r2.keeper.settled && r2.keeper.settled.truth === true && C.rumourState(st, 's_succ_r1') === 'confirmed');
  const r3 = visit(st, 'crown_keep'); ok('...one at a time, and only while there is one to settle', !r3.keeper.settled || (C.LORE[r3.keeper.settled.id] || {}).talk, JSON.stringify(r3.keeper.settled)); } // since phase C the keeper also settles tavern talk heard on these visits
{ const st = fresh('crown_keep', 5); C.learn(st, 's_succ_r2', 'test'); st.world.day = 6; st.world.tvKnown = { crown_keep: 6 };
  ok('a known face gets no whisper settled', !C.tavernVisit(st, 'crown_keep').keeper.settled); }
{ const st = fresh('rivermeet', 5); C.learn(st, 's_hand_r2', 'test'); st.world.day = 6; st.world.tvKnown = { rivermeet: 9 };
  ok('a whisper about another faction is not the keeper\'s to settle', !C.tavernVisit(st, 'rivermeet').keeper.settled && C.rumourState(st, 's_hand_r2') === 'unverified'); }
{ const count = n => { let k = 0; for (let i = 0; i < 300; i++) { const id = ids[i % ids.length], st = fresh(id, 3 + i); st.world.tvKnown = { [id]: n }; const r = C.tavernVisit(st, id); if (r.ok && r.scene.kind === 'rumour') k++; } return k; };
  const a = count(0), b = count(8); ok('rumours come more often to a regular', b > a, a + ' vs ' + b);
  ok('the weights are put back after the visit', C.TAVERN.weights.rumour === 30 && C.TAVERN.weights.hint === 16); }

// ---- a friend of the house: the keeper's job ----
{ const st = fresh(); const has = () => C.jobOffers(st, 'crown_keep').some(j => j.id === 'kp_crown_keep');
  ok('the keeper job is hidden before you are a friend', !has() && (C.noticeBoard(st, 'crown_keep') || []).every(l => !/Squires/.test(l)));
  for (let i = 0; i < 60; i++) { const id = ids[i % ids.length]; st.world.tvKnown = {}; visit(st, id); }
  ok('rumours never point at a hidden keeper job', !Object.keys(st.world.tvSeen || {}).some(k => /^job_kp_/.test(k)));
  st.world.tvKnown = { crown_keep: 11 }; const r = visit(st, 'crown_keep');
  ok('becoming a friend shows the job, and the scene says so', has() && r.keeper.job === "The Squires' Tab");
  ok('taking it works', C.acceptJob(st, 'kp_crown_keep').ok);
  visit(st, 'harrow_farms'); st.world.location = 'crown_keep'; const g = st.inventory.gold, rep = C.reportJob(st, 'kp_crown_keep');
  ok('a cup at Harrow Farms finishes it, and the keeper pays', rep.ok && st.inventory.gold === g + C.JOBS.kp_crown_keep.reward.gold); }
{ const st = fresh(), id = ids.find(i => !C.KEEPERS[i]); st.world.tvKnown = { [id]: 12 }; st.world.location = id;
  ok('a built keeper\'s job is offered to a friend too', C.jobOffers(st, id).some(j => j.id === 'kp_' + id)); }

// ---- cooling and warming ----
{ const st = fresh('rivermeet'); st.world.tvKnown = { rivermeet: 5 };
  st.world.tvPending = { id: 'side', at: 'rivermeet', options: [{ id: 'a', standing: { crown: 15, syndicate: -10 } }, { id: 'b', standing: { syndicate: 15, crown: -10 } }, { id: 'out' }] };
  C.tavernChoose(st, 'b'); ok('backing the other side against the owner cools the keeper', C.familiarity(st, 'rivermeet') === 3);
  st.world.tvPending = { id: 'side', at: 'rivermeet', options: [{ id: 'a', standing: { crown: 15, syndicate: -10 } }, { id: 'out' }] };
  C.tavernChoose(st, 'a'); ok('backing the owner warms them', C.familiarity(st, 'rivermeet') === 4);
  st.world.tvPending = { id: 'round', at: 'rivermeet', options: [{ id: 'buy', gold: -20, standing: {} }, { id: 'no' }] };
  C.tavernChoose(st, 'buy'); ok('buying a round warms the house', C.familiarity(st, 'rivermeet') === 5);
  st.world.tvPending = { id: 'round', at: 'rivermeet', options: [{ id: 'buy', gold: -20, standing: {} }, { id: 'no' }] };
  C.tavernChoose(st, 'no'); ok('keeping your coin changes nothing', C.familiarity(st, 'rivermeet') === 5); }
{ const st = fresh(); st.world.tvKnown = { crown_keep: 13, rivermeet: 8, canalgate: 13 };
  S.changeStanding(st, 'crown', -3000); ok('turning Hostile cools every tavern the faction holds by one step', C.familiarity(st, 'crown_keep') === 7 && C.familiarity(st, 'rivermeet') === 3 && C.familiarity(st, 'canalgate') === 13, JSON.stringify(st.world.tvKnown)); }

// ---- a change of owner ----
{ const seen = {}; let handGone = null;
  for (const id of ids) { for (const f of ['syndicate', 'synod', 'broken_banner']) { if (C.defaultOwner(id) === f) continue;
      const st = fresh(id); st.world.tvKnown = { [id]: 12 }; const name0 = C.keeperOf(st, id).name; visit(st, id); own(st, id, f); const r = visit(st, id); if (!r.ok) continue;
      const how = st.world.tvKeep[id].how; seen[how] = (seen[how] || 0) + 1;
      if (how === 'stay' && (C.keeperOf(st, id).name !== name0 || C.familiarity(st, id) !== 14 || !/still keeps/.test(r.keeper.note))) seen.badStay = 1;
      if (how !== 'stay' && (C.familiarity(st, id) !== 1 || !/keeps the house now/.test(r.keeper.note))) seen.badGo = 1;
      if (how !== 'stay' && C.KEEPERS[id] && !handGone) handGone = { st, id };
      const r2 = visit(st, id); if (r2.keeper.note) seen.noteTwice = 1; } }
  ok('a keeper stays, flees or is replaced', seen.stay > 0 && seen.flee > 0 && seen.replaced > 0, JSON.stringify(seen));
  ok('one who stays keeps you as a friend', !seen.badStay);
  ok('a new keeper starts as a stranger to you, and says what happened', !seen.badGo);
  ok('the news is told once', !seen.noteTwice);
  if (handGone) { const { st, id } = handGone; st.world.tvKnown[id] = 20;
    ok('a hand-written keeper\'s job goes with them', C.keeperOf(st, id).name !== C.KEEPERS[id].name && !C.jobOffers(st, id).some(j => j.id === 'kp_' + id)); } }

// ---- saves ----
{ const st = fresh(); st.world.tvKnown = { crown_keep: 'x', rivermeet: 999, nowhere: 4, canalgate: 5 }; st.world.tvKeep = { crown_keep: { gen: -3 }, nowhere: { gen: 1 }, rivermeet: 7 };
  const r = S.repair(st), w2 = r.state.world;
  ok('repair drops bad familiarity and caps it', !('crown_keep' in w2.tvKnown) && w2.tvKnown.rivermeet === C.TAVERN2.cap && !('nowhere' in w2.tvKnown) && w2.tvKnown.canalgate === 5, JSON.stringify(w2.tvKnown));
  ok('repair tidies the keeper records', w2.tvKeep.crown_keep.gen === 0 && !('nowhere' in w2.tvKeep) && !('rivermeet' in w2.tvKeep)); }
{ const st = fresh(); delete st.world.tvKnown; delete st.world.tvKeep; const r = S.repair(st);
  ok('an old save without the new fields loads and visits', !r.state.world.tvKnown && (r.state.world.location = 'crown_keep', r.state.world.day = 9, C.tavernVisit(r.state, 'crown_keep').ok)); }

console.log(fails ? fails + ' FAILED' : 'ALL PASS');
