// Taverns v2, phase B (design/taverns_v2.md): the twelve regulars, their nights in, their stories step by step, what each waits for, the
// five kinds of reward, faction regulars and the world (war, the union, a fall), the wanderers dropping in, saves.
// Run: cd tests && node tregulars.js | grep -v ^PASS
let fails = 0; const ok = (n, c, info) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c || !info ? '' : '  [' + info + ']')); if (!c) fails++; };
const w = require(process.env.LD || './real_ld.js')(); const C = w.GAME_CAMPAIGN, S = w.GAME_SAVE, R = C.REGULARS;
const fresh = () => { const st = C.newGame({ race: 'human', name: 'T' }); st.world.flags.guide_off = 1; st.world.rbNext = 1e9; st.world.day = 1; st.inventory.gold = 5000; return st; };
const inDays = (id, from, n) => { const out = []; const st = fresh(); for (let d = from; out.length < n && d < from + 500; d++) { st.world.day = d; if (C.regularIn(st, id)) out.push(d); } return out; };
const visited = (st, id) => { (st.world.nodes[id] = st.world.nodes[id] || {}).visited = 1; };
// run a regular's story to the end: every need met, a visit on each night they are in
const finish = (st, id) => { const G = R[id]; (G.steps || []).forEach(s => { if (s.need && s.need.visit) visited(st, s.need.visit); }); st.world.tvKnown = Object.assign(st.world.tvKnown || {}, { [G.at]: 7 });
  let last = null; for (const d of inDays(id, st.world.day + 1, 8)) { st.world.day = d; st.world.location = G.at; const r = C.tavernVisit(st, G.at); if (r.regular) last = r.regular; if (r.regular && r.regular.done) return r.regular; } return last; };

// ---- data ----
ok('the regulars\' data checks pass', C.validateRegulars().length === 0, C.validateRegulars().join('; '));
ok('the tavern and other data checks still pass', C.validateTaverns().length === 0 && C.validate().length === 0 && C.validateQuests().length === 0);
ok('twelve regulars, each in a different tavern', Object.keys(R).length === 12 && new Set(Object.values(R).map(g => g.at)).size === 12);
{ const kinds = {}; Object.values(R).forEach(g => Object.keys(g.reward).forEach(k => kinds[k] = (kinds[k] || 0) + 1));
  ok('all five kinds of reward are given', ['reveal', 'lead', 'recruit', 'friend', 'job'].every(k => kinds[k] > 0), JSON.stringify(kinds)); }

// ---- nights in ----
{ const st = fresh(); let n = 0; for (let d = 1; d <= 400; d++) { st.world.day = d; if (C.regularIn(st, 'penner')) n++; }
  ok('a regular is in on most nights, not all', n > 180 && n < 300, n);
  const out = inDays('penner', 1, 400).length < 400 ? (() => { for (let d = 1; d < 50; d++) { st.world.day = d; if (!C.regularIn(st, 'penner')) return d; } })() : null;
  st.world.day = out; st.world.location = 'harrow_farms'; const r = C.tavernVisit(st, 'harrow_farms');
  ok('on a night out there is no regular in the scene, and the story waits', r.ok && !r.regular && !(st.world.tvRegs || {}).penner); }

// ---- a story, step by step ----
{ const st = fresh(), days = inDays('penner', 2, 6), lines = [];
  for (const d of days.slice(0, 3)) { st.world.day = d; st.world.location = 'harrow_farms'; lines.push(C.tavernVisit(st, 'harrow_farms').regular); }
  ok('the first three nights in tell the first three steps', lines.every((g, i) => g && g.line === R.penner.steps[i].line) && st.world.tvRegs.penner.step === 3);
  ok('the regular is named, and no numbers are shown', lines[0].name === 'Hamon Penner' && !/\d/.test(lines.map(g => g.line).join(' ')));
  st.world.day = days[3]; st.world.location = 'harrow_farms'; const wt = C.tavernVisit(st, 'harrow_farms').regular;
  ok('a step that needs a visit waits, and says what for', wt.waiting && wt.line === R.penner.steps[3].wait && st.world.tvRegs.penner.step === 3);
  ok('...and the place sheet line says they are in', !!C.regularAt(st, 'harrow_farms') && C.regularAt(st, 'harrow_farms').met);
  visited(st, 'tithe_barn'); st.world.day = days[4]; const go = C.tavernVisit(st, 'harrow_farms').regular;
  ok('once you have been there, the story moves on', !go.waiting && go.line === R.penner.steps[3].line && st.world.tvRegs.penner.step === 4);
  ok('one step a night: a second cup the same day is refused, and the story stays put', !C.tavernVisit(st, 'harrow_farms').ok && st.world.tvRegs.penner.step === 4);
  st.world.day = days[5]; const end = C.tavernVisit(st, 'harrow_farms').regular;
  ok('the last step reveals the hidden place', end.done && st.world.flags.reveal_rookwood_barn && C.isDiscovered(st, 'rookwood_barn') && end.found[0] === 'Rookwood Barn');
  const after = finish(st, 'penner');
  ok('afterwards the regular has other things to say', after && R.penner.after.includes(after.line) && !after.done); }
{ const st = fresh(), d = inDays('gadd', 2, 4); st.world.location = 'kingsway_cross';
  d.slice(0, 3).forEach(x => { st.world.day = x; st.world.tvKnown = { kingsway_cross: 0 }; C.tavernVisit(st, 'kingsway_cross'); });
  ok('a step that needs a known face waits for one', st.world.tvRegs.gadd.step === 2, st.world.tvRegs.gadd.step); }

// ---- rewards ----
{ const st = fresh(), n0 = st.roster.length, g = finish(st, 'gadd'), u = st.roster[st.roster.length - 1];
  ok('a recruit regular joins your company, by name and trained', g.done && st.roster.length === n0 + 1 && u.name === 'Rowan Gadd' && u.primary === 'squire' && u.level >= 3);
  st.world.day += 1; ok('...and is no longer at the tavern', !C.regularAt(st, 'kingsway_cross') && !C.regularMeet(st, 'kingsway_cross')); }
{ const st = fresh(); finish(st, 'larkspur'); ok('the wood elf joins as a wood elf', st.roster.some(u => u.name === 'Tavi Larkspur' && u.race === 'wood_elf' && u.primary === 'scout')); }
{ const st = fresh(); while (st.roster.length < S.RULES.rosterCap) st.roster.push(S.makeUnit(st, { primary: 'squire', name: 'Filler ' + st.roster.length }));
  const g = finish(st, 'gadd'); ok('with a full roster the recruit waits for room', g && g.waiting && !st.world.tvRegs.gadd.done && st.roster.length === S.RULES.rosterCap); }
{ const st = fresh(), before = S.getStanding ? S.getStanding(st, 'syndicate') : st.factions.standing.syndicate, g = finish(st, 'hesk');
  const now = S.getStanding ? S.getStanding(st, 'syndicate') : st.factions.standing.syndicate;
  ok('a friend regular raises standing with their faction', g.done && now - before >= 40 && (g.changes || []).length > 0, before + ' -> ' + now); }
{ const st = fresh(), g = finish(st, 'tace'); ok('a lead puts the unique\'s place on the map', g.done && C.isDiscovered(st, 'reliquary_hill')); }
{ const st = fresh(); st.world.location = 'driftmoor_farm';
  ok('a regular\'s job is hidden before the story ends', !C.jobOffers(st, 'driftmoor_farm').some(j => j.id === 'rg_nebb'));
  const g = finish(st, 'nebb'); st.world.location = 'driftmoor_farm';
  ok('...and offered with the place\'s work after', g.done && /Grey Hart/.test(g.text) && C.jobOffers(st, 'driftmoor_farm').some(j => j.id === 'rg_nebb'));
  ok('...it can be taken and done', C.acceptJob(st, 'rg_nebb').ok && (visited(st, 'gullsong'), st.world.location = 'gullsong', C.jobCheck(st), st.world.location = 'greywatch_post', C.jobCheck(st), st.world.location = 'driftmoor_farm', C.reportJob(st, 'rg_nebb').ok)); }
{ let all = true; const st = fresh(); Object.keys(R).forEach(id => { const g = finish(st, id); if (!g || !g.done) all = false; }); ok('every regular\'s story can be finished', all); }

// ---- faction regulars and the world ----
{ const st = fresh(); C.relState(st).wars[['crown', 'syndicate'].sort().join('|')] = { since: 1, by: 'syndicate' }; let aside = false;
  for (const d of inDays('penner', 2, 12)) { st.world.day = d; st.world.location = 'harrow_farms'; const r = C.tavernVisit(st, 'harrow_farms'); if (r.regular && r.regular.aside === R.penner.war) aside = true; }
  ok('a faction regular talks about the war', aside); }
{ const st = fresh(); st.world.day = 5; st.world.location = 'harrow_farms'; (st.world.fallen = st.world.fallen || {}).crown = { day: 3, by: 'syndicate' };
  const r = C.tavernVisit(st, 'harrow_farms');
  ok('when their faction is wiped out, they say a last line and leave', r.regular && r.regular.gone && r.regular.line === R.penner.gone && st.world.tvRegs.penner.gone);
  st.world.day = 9; const r2 = C.tavernVisit(st, 'harrow_farms'); ok('...and are not seen again', !r2.regular && !C.regularAt(st, 'harrow_farms')); }

// ---- the wanderers drop in ----
{ let hit = null; const st = fresh();
  for (let d = 2; d < 200 && !hit; d++) { st.world.day = d; for (const [id, p] of Object.entries(C.NPCS)) { const at = p.route.find(x => C.hasTavern(x) && C.npcAt(st, x).some(n => n.id === id)); if (at) { st.world.location = at; const r = C.tavernVisit(st, at); if (r.ok) hit = { r, id }; break; } } }
  ok('a wanderer in town turns up in the tavern scene', hit && hit.r.wanderer && hit.r.wanderer.name === C.NPCS[hit.id].name && hit.r.wanderer.text.length > 20); }

// ---- saves ----
{ const st = fresh(); st.world.tvRegs = { penner: { step: 99 }, nobody: { step: 1 }, hesk: 'x', tace: { step: 2, done: 3 } };
  const w2 = S.repair(st).state.world;
  ok('repair caps steps, drops unknown regulars and bad records', w2.tvRegs.penner.step === R.penner.steps.length && !('nobody' in w2.tvRegs) && !('hesk' in w2.tvRegs) && w2.tvRegs.tace.step === R.tace.steps.length, JSON.stringify(w2.tvRegs)); }
{ const st = fresh(); delete st.world.tvRegs; const r = S.repair(st); ok('an old save without regulars loads and meets them', !r.state.world.tvRegs && !!finish(r.state, 'anwin')); }

console.log(fails ? fails + ' FAILED' : 'ALL PASS');
