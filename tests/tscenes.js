// Scenes as data (design/cinematics.md, phase 5b): every scene builds a script; a scene tied to a beat (`move`) takes its words from the beat:
// every {line}/{ask} resolves, every speaker is known and on stage, the map exists and is marked as a scene map, the choice carries the beat's
// options, and each option's result comes back as spoken lines with a plain-text version for the sheet. Run: cd tests && node tscenes.js | grep -v ^PASS
const w = require(process.env.LD || './real_ld.js')(); const C = w.GAME_CAMPAIGN, S = w.GAME_SAVE, D = w.GAME_DATA;
let fails = 0; const ok = (n, c, info) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c || !info ? '' : '  [' + info + ']')); if (!c) fails++; };
const fresh = () => { const st = C.newGame({ race: 'human' }); st.world.flags.guide_off = 1; return st; };
const INDUCT = { crown: 'fq_induct_crown', syndicate: 'fq_induct_syndicate', synod: 'fq_induct_synod', broken_banner: 'fq_induct_broken_banner', hearthwatch: 'fq_induct_hearthwatch' };
// mark every first meeting seen (for tests about later beats at the same places)
const seen = (st, d) => { const M = st.world.moves || (st.world.moves = { crossed: {}, fired: {}, cancelled: {}, pending: null }); C.MEETINGS.meet.forEach(id => { M.fired[id] = d === undefined ? -1 : d; }); };
const HALL = { crown: 'crown_keep', syndicate: 'river_cities', synod: 'voldun', broken_banner: 'outlaws_rest', hearthwatch: 'hearthstone_priory' };

// 5c scenes need a save that has a realm, a plot or a war on the Hearthwatch; each variant is checked (one per realm flavour, plotter or place)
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
PREP.ilvane_ward = [null, st => { C.moot(st).called = 0; }];
const variants = []; for (const id of Object.keys(C.SCENES)) (PREP[id] || [null]).forEach((p, i) => variants.push([id, p, i]));
for (const [id0, prep, vi] of variants) {
  const sc = C.SCENES[id0], st = fresh(); if (prep) prep(st);
  const id = id0, mapId = typeof sc.map === 'function' ? sc.map(st) : sc.map, m = D.maps[mapId], tag = vi ? id + '#' + vi : id;
  ok(tag + ': its map exists', !!m);
  if (mapId.startsWith('scn_')) ok(tag + ': its map is a scene map, kept out of fights and skirmishes', !!m.scene && !m.place && !m.placeOf && !m.pool);
  const s = C.sceneScript(st, id); ok(tag + ': builds a script', !!s && s.steps.length > (/^(first|quest)_\w+_(won|again)$/.test(id) ? 0 : 3));
  if (!s) continue;
  const ids = new Set(s.cast.map(c => c.id)), bad = s.steps.filter(x => { const who = x.say || x.walk || x.face || x.enter || x.exit || x.emote || x.focus; return who && !ids.has(who); });
  ok(tag + ': every step names someone on stage', !bad.length, JSON.stringify(bad.slice(0, 2)));
  ok(tag + ': nobody stands on a blocked tile or on top of anyone', (() => { const R = new Set((m.rocks || []).map(r => r + '')), P = m.props || {}, seen = new Set(); return s.cast.every(c => { const k = c.at + ''; const free = !R.has(k) && P[k] !== 'h' && !seen.has(k); if (!c.off) seen.add(k); return free; }); })());
  ok(tag + ': every walk, entrance and exit ends on an open tile', (() => { const R = new Set((m.rocks || []).map(r => r + '')), P = m.props || {}, H = m.heights.length, W = m.heights[0].length;
    const free = xy => !xy || (xy[0] >= 0 && xy[1] >= 0 && xy[0] < W && xy[1] < H && !R.has(xy + '') && P[xy + ''] !== 'h');
    return s.steps.every(x => (!x.walk || free(x.to)) && (!x.enter || (free(x.at) && free(x.from))) && (!x.exit || free(x.to))); })());
  if (!sc.move) continue;
  const mv = C.MOVES.find(x => x.id === id); ok(tag + ': is a beat', !!mv);
  const lines = mv.view ? mv.view(st) : mv.lines;   // a beat may build its lines from the save
  const raw = typeof sc.steps === 'function' ? sc.steps(st, { lines, setup: mv.setup, options: mv.options }) : sc.steps, refs = raw.filter(x => x.line !== undefined || x.ask !== undefined).map(x => x.line !== undefined ? x.line : x.ask);
  ok(tag + ': every line and the question resolve to the beat\'s lines', refs.every(n => lines[n] !== undefined), refs.join());
  ok(tag + ': every line of the beat is used once', lines.every((l, n) => refs.filter(r => r === n).length === 1));
  const sp = lines.filter(l => l && typeof l === 'object');
  ok(tag + ': every speaker is known and on stage', sp.every(l => C.SPEAKERS[l.who] && ids.has(l.who)), sp.map(l => l.who).join());
  const ch = s.steps.find(x => x.choose && !x.talk);   // the leader's talk choices (data/scene_talk.js) are not the beat's question
  if (sc.watch) ok(tag + ': a watch scene asks nothing, and its beat has the one quiet option', !ch && s.watch && mv.watch && mv.options.length === 1 && mv.options[0].id === 'on');
  else ok(tag + ': the choice is the beat\'s own, asked by its speaker', ch && ch.choose.map(o => o.id).join() === mv.options.filter(o => !o.if || o.if(st)).map(o => o.id).join() && (ch.who ? ids.has(ch.who) : typeof lines[lines.length - 1] === 'string'));   // a question after narration is asked by nobody
  ok(tag + ': the sheet shows speech as Name: "text", full name first', (() => { const t = C.lineStrings(lines), first = sp[0]; if (!first) return t.every(x => typeof x === 'string'); const i = lines.indexOf(first); return t[i] === C.SPEAKERS[first.who].full + ': "' + first.text + '"' && t.every(x => typeof x === 'string'); })());
  const words = [mv.setup].concat(lines.map(l => l.text || l)).join(' ');
  ok(tag + ': no numbers or lean labels in the words', !/\d|\b(gray|light path|dark path|lean)\b/i.test(words), words.match(/\d+|\b(gray|light path|dark path|lean)\b/i));
}

// choosing an oath: the beat's options give spoken lines back, and the induction still does its work
for (const f of Object.keys(INDUCT)) {
  for (const o of C.MOVES.find(x => x.id === INDUCT[f]).options) {
    const st = fresh(); st.world.location = HALL[f]; seen(st);
    if (f !== 'hearthwatch') { S.joinRank(st, f, { force: true }); st.world.flags['induct_due_' + f] = 1; } else st.world.flags.hw_tryout = 1;
    const beat = C.checkMoves(st, HALL[f]) || C.startMove(st, INDUCT[f]);
    const okBeat = beat && beat.id === INDUCT[f]; if (!okBeat) { ok(f + '.' + o.id + ': the induction comes due at the hall', false, beat && beat.id); continue; }
    const s = C.sceneScript(st, INDUCT[f]); const r = C.chooseMove(st, o.id);
    ok(f + '.' + o.id + ': the scene is ready and the choice works', !!s && r.ok);
    ok(f + '.' + o.id + ': the result is spoken lines, by known speakers who are on stage', Array.isArray(r.lines) && r.lines.length >= 2 && r.lines.every(l => typeof l === 'string' || (C.SPEAKERS[l.who] && s.cast.some(c => c.id === l.who))));
    ok(f + '.' + o.id + ': the sheet gets the same words as text', r.text && r.lines.every(l => r.text.includes(l.text || l)));
    ok(f + '.' + o.id + ': inducted, oath recorded, token given', !!st.world.flags['inducted_' + f] && (f === 'hearthwatch' ? !!st.world.flags.hw_sworn : st.world.flags['oath_' + f] === o.id) && !!r.item);
  }
}
// first meetings: due on the first arrival at the character's home, before anything else there, once; they teach the figures they show
const MEET_AT = {}; C.MOVES.filter(m => C.MEETINGS.meet.includes(m.id) && m.at).forEach(m => { MEET_AT[m.id] = m.at; });
ok('eight first meetings and five try-out offers', C.MEETINGS.meet.length === 8 && C.MEETINGS.offers.length === 5);
for (const id of Object.keys(MEET_AT)) {
  const st = fresh(), at = MEET_AT[id]; st.world.location = at; const mv = C.MOVES.find(m => m.id === id);
  const beat = C.checkMoves(st, at); ok(id + ': comes due on the first arrival, before any other beat there', beat && beat.id === id, beat && beat.id);
  if (!beat || beat.id !== id) continue;
  const r = C.chooseMove(st, 'on'); ok(id + ': watching it marks it seen and learns its figure', r && r.ok !== false && (!mv.meet || !!(st.world.dossier && st.world.dossier.got[mv.meet])));
  const again = C.checkMoves(st, at); ok(id + ': plays once', !again || again.id !== id);
}
{ const st = fresh(); seen(st); st.world.location = 'voldun'; const b = C.checkMoves(st, 'voldun'); ok('meet_voldun: not shown once met', !b || b.id !== 'meet_voldun'); }
{ const st = fresh(); st.world.realm = { outcome: 'regency' }; st.world.location = 'crown_keep'; const b = C.checkMoves(st, 'crown_keep'); ok('meet_crown_keep: not shown once the realm is made', !b || b.id !== 'meet_crown_keep', b && b.id); }
// Corisande's and Osric's older scenes wait for a later visit, after the meeting
for (const [old, first, at] of [['corisande_chapel', 'meet_millstream', 'millstream'], ['osric_aldermere', 'meet_aldermere', 'aldermere_hold']]) {
  const st = fresh(); st.world.location = at; C.checkMoves(st, at); C.chooseMove(st, 'on');
  const same = C.checkMoves(st, at); ok(old + ': not on the same day as ' + first, !same || same.id !== old, same && same.id);
  const m = C.MOVES.find(x => x.id === old); const st2 = fresh(); ok(old + ': its trigger waits for ' + first, !m.trip(st2));
}
// try-out offers: the recruiter asks in person; take it starts the job, not yet leaves it on the board
for (const id of C.MEETINGS.offers) {
  const mv = C.MOVES.find(m => m.id === id);
  for (const o of mv.options) {
    const st = fresh(); seen(st, -1); st.world.moves.fired.corisande_chapel = -1; st.world.day = Math.max(1, st.world.day || 0); st.world.location = mv.at; S.changeStanding(st, mv.offer, 300);
    const beat = C.checkMoves(st, mv.at); if (!beat || beat.id !== id) { ok(id + '.' + o.id + ': comes due where the try-out is offered', false, beat && beat.id); continue; }
    const r = C.chooseMove(st, o.id); ok(id + '.' + o.id + ': spoken result lines and sheet text', r && r.ok !== false && Array.isArray(r.lines) && r.lines.length && r.text);
    const has = !!C.jobsOf(st)[C.FQ[mv.offer].tryout];
    ok(id + '.' + o.id + ': ' + (o.id === 'take' ? 'the try-out starts' : 'the try-out stays on the board'), o.id === 'take' ? has && !!r.job : C.jobOffers(st, mv.at).some(x => x.id === C.FQ[mv.offer].tryout));
  }
}
{ const st = fresh(); const mv = C.MOVES.find(m => m.id === 'offer_broken_banner'); st.world.location = mv.at; const b = C.checkMoves(st, mv.at); ok('offer_broken_banner: waits until the Shares have been seen on an earlier day', !b || b.id !== 'offer_broken_banner', b && b.id); }
// the climax beats (faction_climax.js): every choice replies in spoken lines by people on stage, with the same words for the sheet
const CLIMAX = ['crown_banneret', 'crown_marches', 'crown_barrow_writ', 'crown_lords_hand', 'synd_factor', 'synd_hand', 'synd_knives', 'synd_partner', 'synod_inquisitor', 'synod_initiation', 'synod_tithe', 'synod_adept', 'banner_captain', 'banner_raid', 'banner_bearer', 'hw_graves'];
const FAC = { crown: 'crown', synd: 'syndicate', synod: 'synod', banner: 'broken_banner', hw: 'hearthwatch' };
ok('every climax beat has a scene', CLIMAX.every(id => C.SCENES[id] && C.SCENES[id].move));
for (const id of CLIMAX) {
  const m = C.MOVES.find(x => x.id === id);
  for (const o of m.options) {
    const st = fresh(), f = FAC[id.split('_')[0]]; if (f !== 'hearthwatch') S.joinRank(st, f, { force: true });
    const d = st.world.dossier || (st.world.dossier = { got: {}, secrets: {}, resolved: {}, proof: {}, inf: {}, news: [] }); d.proof.succession = { held: true }; d.proof.hidden_hand = { held: true };
    st.world.location = m.at || 'crown_keep'; if (['ward_crown', 'king_made', 'truth_crown'].includes(o.id)) st.world.realm = { outcome: 'wil' };
    const cast = new Set(C.sceneScript(st, id) ? C.sceneScript(st, id).cast.map(c => c.id) : C.SCENES[id].cast.map(c => c.id));
    let r = null; try { r = o.go(st); } catch (e) { ok(id + '.' + o.id + ': runs', false, e.message); continue; }
    ok(id + '.' + o.id + ': replies in lines, by people on stage', Array.isArray(r.lines) && r.lines.length >= 1 && r.lines.every(l => typeof l === 'string' || (C.SPEAKERS[l.who] && cast.has(l.who))), JSON.stringify(r.lines));
    ok(id + '.' + o.id + ': the sheet gets the same words', !!r.text && r.lines.every(l => r.text.includes(l.text || l)));
    ok(id + '.' + o.id + ': no numbers or lean labels', !/\d|\b(gray|light path|dark path|lean)\b/i.test(r.text), r.text);
  }
}
// the 5d beats (design/cinematics.md): every choice replies in lines, by people on stage, with the same words for the sheet
const D5 = ['harrow_supper', 'harrow_price', 'harrow_in_person', 'harrow_office', 'stewards_offer', 'banner_pardon', 'osric_purse', 'osric_steel', 'rookwood_choice', 'osric_aldermere', 'corisande_chapel', 'sisters_road', 'brielle_meet', 'brielle_priory', 'corisande_withdraw',
  'voss_rearguard', 'crown_knighting', 'realm_court', 'ilvane_ward', 'archons_ward', 'ilvane_return', 'synod_warden', 'thorne_parley', 'crane_cipher', 'crane_buyer', 'synd_agent', 'agathe_page', 'agathe_return', 'fq_hw_q3', 'hw_refugees', 'hw_fever_priory',
  'old_standard', 'banner_rider', 'wil_crown'].concat(FLAV.flatMap(f => ['realm_' + f + '_r2', 'realm_' + f + '_r4']));
ok('every 5d beat has a scene', D5.length === 44 && D5.every(id => C.SCENES[id] && C.SCENES[id].move), D5.filter(id => !C.SCENES[id]).join());
for (const id of D5) {
  const m = C.MOVES.find(x => x.id === id);
  for (const [vi, prep] of (PREP[id] || [null]).entries()) for (const o of m.options) {
    const st = fresh(); st.inventory.gold = 2000; if (prep) prep(st); if (o.if && !o.if(st)) continue;
    const d = dz(st); d.proof.hidden_hand = { held: true }; d.proof.forbidden_hoard = { held: true, defended: 0 };
    const sc = C.sceneScript(st, id); if (!sc) { ok(id + '.' + o.id + ': has a script in this save', false); continue; }
    const cast = new Set(sc.cast.map(c => c.id)); let r = null;
    try { r = o.go(st); } catch (e) { ok(id + '#' + vi + '.' + o.id + ': runs', false, e.message); continue; }
    ok(id + '#' + vi + '.' + o.id + ': replies in lines, by people on stage', Array.isArray(r.lines) && r.lines.length >= 1 && r.lines.every(l => typeof l === 'string' || (C.SPEAKERS[l.who] && cast.has(l.who))), JSON.stringify(r.lines));
    ok(id + '#' + vi + '.' + o.id + ': the sheet gets the same words', !!r.text && r.lines.every(l => r.text.includes(l.text || l)));
    ok(id + '#' + vi + '.' + o.id + ': no numbers or lean labels', !/\d|\b(gray|light path|dark path|lean)\b/i.test(r.text), r.text);
  }
}
{ // the title card's faction: every scene names the one it is about, unless it is about none or would give a secret away
  const st = fresh(), none = Object.keys(C.SCENES).filter(id => !C.sceneFaction(st, id));
  ok('faction: only the opening, Hask, the plot reveals, the wild zones, the quest fights, the strangers and the Sandring name none', none.every(id => /^(opening_human|opening_wood_elf|meet_hask|plot_reveal_\w+|sandring_\w+|first_(?!kings_mile)\w+|quest_\w+|(r[lm]|vr|hc|hv|wk)_\w+)$/.test(id)), none.join(' '));
  ok('faction: a Hearthwatch scene on Crown ground names the Hearthwatch', C.sceneFaction(st, 'meet_whitestone').text === 'Hearthwatch');
  ok('faction: Osric\'s early scenes name his house', C.sceneFaction(st, 'meet_aldermere').text === 'House Aldermere');
  ok('faction: a plot\'s rising names the plotters', C.sceneFaction(st, 'plot_rising_crown').text === C.PLOT.by.crown.group);
}
console.log(fails ? fails + ' FAILED' : 'ALL PASS');
