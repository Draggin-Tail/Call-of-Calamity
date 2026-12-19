// The Sandring's scenes (design/cinematics.md, "The Sandring"): Tamsin's gate talk (every question, then the fee), the four champions' walk-outs
// and handovers, the Tourney final and the crowning. Checks the scripts as data and the hooks the shell calls. Run: cd tests && node tarena_scenes.js | grep -v ^PASS
process.env.ARENA = '1';
const fs = require('fs'), path = require('path');
const w = require('./real_ld.js')(), G = path.join(__dirname, '..', 'game', 'data');
['arena_maps', 'arena_uniques', 'arena_scenes'].forEach(f => new Function('window', 'localStorage', 'document', fs.readFileSync(path.join(G, f + '.js'), 'utf8'))(w, w.localStorage, undefined));
const C = w.GAME_CAMPAIGN, S = w.GAME_SAVE, D = w.GAME_DATA;
let fails = 0; const ok = (n, c, info) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c || !info ? '' : '  [' + info + ']')); if (!c) fails++; };
// since the scene polish (#224 to #227) a scene may end with the leader's talk choice (`talk: true`, ids t0 to t2, scene_talk.js `at: 'end'`);
// the last line is the last step outside it
const lastLine = sc => sc.steps.filter(x => !(x.choose && x.talk)).slice(-1)[0] || {};
const fresh = () => { const st = C.newGame({ race: 'human' }); st.world.flags.guide_off = 1; st.world.location = 'the_sandring'; return st; };
ok('the scenes are loaded', !!C.ARENA_SCENES);

// every script: map, cast on open tiles, steps name someone on stage, walks end on open tiles, speakers known
function check(tag, s) {
  ok(tag + ': builds a script', !!s && s.steps.length > 3); if (!s) return;
  const m = D.maps[s.map]; ok(tag + ': its map exists', !!m); if (!m) return;
  const ids = new Set(s.cast.map(c => c.id)), bad = s.steps.filter(x => { const who = x.say || x.walk || x.face || x.enter || x.exit || x.emote || x.focus; return who && !ids.has(who); });
  ok(tag + ': every step names someone on stage', !bad.length, JSON.stringify(bad.slice(0, 2)));
  const R = new Set((m.rocks || []).map(r => r + '')), V = new Set((m.voids || []).map(r => r + '')), H = m.heights.length, W = m.heights[0].length;
  const free = xy => !xy || (xy[0] >= 0 && xy[1] >= 0 && xy[0] < W && xy[1] < H && !R.has(xy + '') && !V.has(xy + ''));
  const seen = new Set(); ok(tag + ': nobody stands on a blocked tile or on top of anyone', s.cast.every(c => { const k = c.at + '', f = free(c.at) && !seen.has(k); if (!c.off) seen.add(k); return f; }), s.cast.map(c => c.id + '@' + c.at).join(' '));
  ok(tag + ': every walk, entrance and exit ends on an open tile', s.steps.every(x => (!x.walk || free(x.to)) && (!x.enter || (free(x.at) && free(x.from))) && (!x.exit || free(x.to))));
  // where everyone ends up: no two on one tile
  const pos = {}; s.cast.filter(c => !c.off).forEach(c => { pos[c.id] = c.at + ''; }); s.steps.forEach(x => { if (x.walk) pos[x.walk] = x.to + ''; if (x.enter) pos[x.enter] = x.at + ''; if (x.exit) delete pos[x.exit]; });
  const v = Object.values(pos); ok(tag + ': nobody ends on top of anyone', new Set(v).size === v.length, JSON.stringify(pos));
  ok(tag + ': every speaker is a known speaker', s.steps.filter(x => x.say).every(x => C.SPEAKERS[x.say] || /^t\d$/.test(x.say)));
  return s;
}

// ---- Tamsin's welcome: every question once, then the fee ----
{ const st = fresh(), s = check('sandring_gate', C.sceneScript(st, 'sandring_gate')), ch = s.steps.find(x => x.choose);
  ok('gate: she asks with the three questions, the fee held back', ch && ch.who === 'tamsin' && ch.choose.map(o => o.id).join() === 'rules,floor,bets');
  ok('gate: her speech comes from the choice text', s.steps.filter(x => x.say === 'tamsin').map(x => x.text).join(' ').includes('Gate fee at the door') && ch.text.includes('Any of that you want explained?'));
  let x = C.gateSceneChoose(st, 'floor');
  ok('gate: a question gets her reply as her words', x.lines.length >= 1 && x.lines.every(l => l.who === 'tamsin') && x.lines[0].text.startsWith('Everything on the sand'));
  ok('gate: and the choice comes back with what is left', !x.end && x.next[0].choose.map(o => o.id).join() === 'rules,bets' && st.world.flags.sandring_floor && !st.world.flags.choice_sandring_gate);
  ok('gate: the fee cannot be paid yet', C.talkChoice(st, 'sandring_gate', 'pay').ok === false);
  ok('gate: asking the same thing twice is refused', C.talkChoice(st, 'sandring_gate', 'floor').ok === false);
  C.gateSceneChoose(st, 'rules'); x = C.gateSceneChoose(st, 'bets');
  ok('gate: once all three are asked, only the fee is left', x.next[0].choose.map(o => o.id).join() === 'pay');
  ok('gate: the place still waits on the choice', C.nodeServices(st, 'the_sandring').choice === 'sandring_gate');
  x = C.gateSceneChoose(st, 'pay');
  ok('gate: paying ends it, words and narration apart', x.r.done && x.lines[0].who === 'tamsin' && x.lines.some(l => typeof l === 'string' && l.includes('chalks a mark')));
  ok('gate: and decides the choice: all four flags set, the place has no choice left', ['rules', 'floor', 'bets', 'pay'].every(k => st.world.flags['sandring_' + k]) && st.world.flags.choice_sandring_gate === 'pay' && !C.nodeServices(st, 'the_sandring').choice); }
{ const st = fresh(); st.world.flags.sandring_rules = true; const s = C.sceneScript(st, 'sandring_gate'), ch = s.steps.find(x => x.choose);
  ok('gate: picked up again later, she skips the speech and asks what is left', ch.choose.map(o => o.id).join() === 'floor,bets' && !s.steps.some(x => x.say === 'tamsin')); }
{ const st = fresh(); st.world.flags.choice_sandring_gate = 'pay';
  ok('gate: an old save that paid already is not asked again', !C.nodeServices(st, 'the_sandring').choice); }

// ---- walk-outs and handovers ----
for (const R of C.ARENA_RINGS) {
  const st = fresh(), id = 'arena_' + R.id + '_3';
  const s = check('walk ' + R.id, C.arenaWalkScene(st, id));
  ok('walk ' + R.id + ': a watch scene, no choice but the leader\'s talk', s.watch && !s.steps.some(x => x.choose && !x.talk));
  ok('walk ' + R.id + ': the champion of this ring walks out', s.cast.some(c => c.name === R.bouts[2].enemies[0].name));
  ok('walk ' + R.id + ': the seconds are this ring\'s too', R.bouts[2].enemies.every(e => s.cast.some(c => c.name === e.name)));
  ok('walk ' + R.id + ': none before bouts one and two', !C.arenaWalkScene(st, 'arena_' + R.id + '_1') && !C.arenaWalkScene(st, 'arena_' + R.id + '_2'));
  st.campaign.completed.push(id); ok('walk ' + R.id + ': none once the rank match is won', !C.arenaWalkScene(st, id));
  const a = check('won ' + R.id, C.arenaAfterScene(st, id, { uniques: [] }, { won: true }, false));
  ok('won ' + R.id + ': the champion hands it over and Tamsin opens what is next', a && a.steps.some(x => x.narrate && /hands you/.test(x.narrate)) && lastLine(a).say === 'tamsin');
  ok('won ' + R.id + ': not on a repeat win, nor a loss, nor bout one', !C.arenaAfterScene(st, id, {}, { won: true }, true) && !C.arenaAfterScene(st, id, {}, { won: false }, false) && !C.arenaAfterScene(st, 'arena_' + R.id + '_1', {}, { won: true }, false));
}
{ const st = fresh(), a = C.arenaAfterScene(st, 'arena_pit_3', {}, { won: true }, false);
  ok('won pit: Tamsin names the Sand\'s fee in words', lastLine(a).text === 'The Sand is open to you. Twenty-five at the door.', lastLine(a).text);
  const g = C.arenaAfterScene(st, 'arena_gate_3', {}, { won: true }, false);
  ok('won gate: Tamsin sends you to the Tourney', /Grand Tourney will want you/.test(lastLine(g).text)); }

// ---- the Tourney final and the crowning ----
const tourneyAt3 = (st, team) => { C.arenaState(st).t = { win: 0, round: 3, wins: 2, stake: 0, status: 'active', bracket: { opp: ['free_company', 'lamp_wardens', team] }, log: [] }; };
for (const T of C.ARENA_TEAMS) {
  const st = fresh(); tourneyAt3(st, T.id);
  const s = check('final ' + T.id, C.arenaWalkScene(st, 'arena_t_3'));
  ok('final ' + T.id + ': the team that is in the final walks out', T.enemies.every(e => s.cast.some(c => c.name === e.name)));
  ok('final ' + T.id + ': ' + (T.id === 'house_champion' ? 'Jory speaks' : 'Tamsin names the team'), T.id === 'house_champion' ? s.steps.some(x => x.say === 'jory') : s.steps.some(x => x.say === 'tamsin' && x.text.includes(T.name)));
}
{ const st = fresh(); tourneyAt3(st, 'ninth_banner'); ok('no walk-out before Tourney rounds one and two', !C.arenaWalkScene(st, 'arena_t_1') && !C.arenaWalkScene(st, 'arena_t_2')); }
{ const st = fresh(); C.arenaState(st).titles = 1;
  const a = check('crown first', C.arenaAfterScene(st, 'arena_t_3', { tourney: { champion: true }, uniques: ['laurel_of_the_sandring'] }, { won: true }, false));
  ok('crown first: the Laurel, no Jory', a.steps.some(x => x.narrate && /Laurel/.test(x.narrate)) && !a.cast.some(c => c.id === 'jory'));
  C.arenaState(st).titles = 2;
  const b = check('crown again', C.arenaAfterScene(st, 'arena_t_3', { tourney: { champion: true }, uniques: [] }, { won: true }, false));
  ok('crown again: more chalk', b.steps.some(x => x.text && /more chalk/.test(x.text)) && !b.steps.some(x => x.narrate && /Laurel/.test(x.narrate)));
  const c = check('crown house', C.arenaAfterScene(st, 'arena_t_3', { tourney: { champion: true }, uniques: ['ledger_of_bouts'] }, { won: true }, false));
  ok('crown house: Jory hands over the Ledger and Tamsin has the last word', c.steps.some(x => x.say === 'jory') && c.steps.some(x => x.narrate && /Ledger of Bouts/.test(x.narrate)) && lastLine(c).say === 'tamsin');
  ok('no crowning for a round one or two win', !C.arenaAfterScene(st, 'arena_t_1', { tourney: { won: true, next: 2 } }, { won: true }, false)); }

// a full rank match through the real result: the handover follows the real result path, and the unique is given
{ const st = fresh(); st.campaign.completed.push('arena_pit_1', 'arena_pit_2'); const r = C.applyEncounterResult(st, 'arena_pit_3', null, { won: true, survivors: [], fallen: [], rounds: 4 });
  const a = C.arenaAfterScene(st, 'arena_pit_3', r, { won: true }, false); ok('a real rank-match win gives the wraps and the handover scene', (r.uniques || []).includes('pitfighters_wraps') && !!a, JSON.stringify(r.uniques)); }

{ const st = fresh(); tourneyAt3(st, 'house_champion'); C.arenaTourneyNext(st); const r = C.applyEncounterResult(st, 'arena_t_3', null, { won: true, survivors: [], fallen: [], rounds: 4 });
  ok('a real Tourney win against the House Champion gives the Laurel and the Ledger with that win', ['laurel_of_the_sandring', 'ledger_of_bouts'].every(i => (r.uniques || []).includes(i) && st.inventory.items[i] === 1), JSON.stringify(r.uniques));
  const a = C.arenaAfterScene(st, 'arena_t_3', r, { won: true }, false); ok('and the crowning has the Laurel and Jory', a.cast.some(c => c.id === 'jory') && a.steps.some(x => x.narrate && /Laurel/.test(x.narrate)));
  const r2 = C.applyEncounterResult(st, 'arena_pit_1', null, { won: true, survivors: [], fallen: [], rounds: 4 }); ok('and they are not given twice', !(r2.uniques || []).some(i => /laurel|ledger/.test(i))); }
// the arena is always 3v3 (user, 2026-12-19): even a leader at level 31 (fight size 6) fields 3, against 3, in every bout and Tourney round
{ const st = fresh(); st.roster[0].level = 31; for (let i = 0; i < 6; i++) st.roster.push(Object.assign(JSON.parse(JSON.stringify(st.roster[0])), { id: 'x' + i }));
  ok('a level-31 leader fields 6 in an ordinary fight', S.fightTier(st) === 6);
  const ids = Object.keys(C.ENCOUNTERS).filter(k => C.ENCOUNTERS[k].arena), bad = [];
  ids.forEach(id => { if (/^arena_t_/.test(id)) { st.world.arena = st.world.arena || {}; }
    const info = C.encounterBuilds(id, null), lim = info.partyLimit ? Math.min(info.partyLimit, C.partyLimit(st, info.map)) : C.partyLimit(st, info.map);
    if (lim !== 3 || info.builds.length !== 3) bad.push(id + ' ' + lim + 'v' + info.builds.length); });
  ok('every arena bout and Tourney round is 3v3 (' + ids.length + ')', ids.length >= 15 && !bad.length, bad.join(', ')); }
console.log(fails ? fails + ' FAILED' : 'all pass'); process.exitCode = fails ? 1 : 0;
