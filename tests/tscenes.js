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

for (const id of Object.keys(C.SCENES)) {
  const sc = C.SCENES[id], st = fresh(), m = D.maps[sc.map];
  ok(id + ': its map exists', !!m);
  if (sc.map.startsWith('scn_')) ok(id + ': its map is a scene map, kept out of fights and skirmishes', !!m.scene && !m.place && !m.placeOf && !m.pool);
  const s = C.sceneScript(st, id); ok(id + ': builds a script', !!s && s.steps.length > 3);
  if (!s) continue;
  const ids = new Set(s.cast.map(c => c.id)), bad = s.steps.filter(x => { const who = x.say || x.walk || x.face || x.enter || x.exit || x.emote || x.focus; return who && !ids.has(who); });
  ok(id + ': every step names someone on stage', !bad.length, JSON.stringify(bad.slice(0, 2)));
  ok(id + ': nobody stands on a blocked tile or on top of anyone', (() => { const R = new Set((m.rocks || []).map(r => r + '')), P = m.props || {}, seen = new Set(); return s.cast.every(c => { const k = c.at + ''; const free = !R.has(k) && P[k] !== 'h' && !seen.has(k); if (!c.off) seen.add(k); return free; }); })());
  if (!sc.move) continue;
  const mv = C.MOVES.find(x => x.id === id); ok(id + ': is a beat', !!mv);
  const lines = mv.view ? mv.view(st) : mv.lines;   // a beat may build its lines from the save
  const raw = sc.steps, refs = raw.filter(x => x.line !== undefined || x.ask !== undefined).map(x => x.line !== undefined ? x.line : x.ask);
  ok(id + ': every line and the question resolve to the beat\'s lines', refs.every(n => lines[n] !== undefined), refs.join());
  ok(id + ': every line of the beat is used once', lines.every((l, n) => refs.filter(r => r === n).length === 1));
  const sp = lines.filter(l => l && typeof l === 'object');
  ok(id + ': every speaker is known and on stage', sp.every(l => C.SPEAKERS[l.who] && ids.has(l.who)), sp.map(l => l.who).join());
  const ch = s.steps.find(x => x.choose);
  if (sc.watch) ok(id + ': a watch scene asks nothing, and its beat has the one quiet option', !ch && s.watch && mv.watch && mv.options.length === 1 && mv.options[0].id === 'on');
  else ok(id + ': the choice is the beat\'s own, asked by its speaker', ch && ch.choose.map(o => o.id).join() === mv.options.filter(o => !o.if || o.if(st)).map(o => o.id).join() && ids.has(ch.who));
  ok(id + ': the sheet shows speech as Name: "text", full name first', (() => { const t = C.lineStrings(lines), first = sp[0]; const i = lines.indexOf(first); return t[i] === C.SPEAKERS[first.who].full + ': "' + first.text + '"' && t.every(x => typeof x === 'string'); })());
  const words = [mv.setup].concat(lines.map(l => l.text || l)).join(' ');
  ok(id + ': no numbers or lean labels in the words', !/\d|\b(gray|light path|dark path|lean)\b/i.test(words), words.match(/\d+|\b(gray|light path|dark path|lean)\b/i));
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
console.log(fails ? fails + ' FAILED' : 'ALL PASS');
