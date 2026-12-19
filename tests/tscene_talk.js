// Run with ARENA=1 too, for the Sandring's scenes. The leader's words as choices (design/scene_polish.md, phase 3; data/scene_talk.js): the data checks pass; in each scene with talk, every talk
// choice lands where it says (after its line, before the story choice), has 2 or 3 options in the leader's box, every reply names someone on
// stage, "{name}" becomes the leader's name, and the beat's own story choice is still there, last. Run: cd tests && node tscene_talk.js | grep -v ^PASS
const w = require(process.env.LD || './real_ld.js')(); const C = w.GAME_CAMPAIGN;
let fails = 0; const ok = (n, c, info) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c || !info ? '' : '  [' + info + ']')); if (!c) fails++; };
const fresh = () => { const st = C.newGame({ race: 'human' }); st.world.flags.guide_off = 1; return st; };
const PREP = require('./scene_prep.js')(C, w.GAME_SAVE); // the saves later scenes need (realms, plots); every variant is checked
ok('the talk data checks pass', !C.validateSceneTalk().length, C.validateSceneTalk().slice(0, 3).join(' | '));
for (const id0 of Object.keys(C.SCENE_TALK)) for (const [vi, prep] of (PREP[id0] || [null]).entries()) {
  if (!C.SCENES[id0]) { if (!/^sandring_/.test(id0)) ok(id0 + ': its scene exists', false); continue; }   // the Sandring's scenes need ARENA=1
  const st = fresh(); if (prep) prep(st); const id = id0 + (vi ? '#' + vi : '');
  const s = C.sceneScript(st, id0); ok(id + ': builds a script', !!s); if (!s) continue;
  const talks = s.steps.filter(x => x.talk), want = C.SCENE_TALK[id0].filter(e => !e.optional && (typeof e.talk !== 'function' || e.talk(st))).length, ids = new Set(s.cast.map(c => c.id));
  ok(id + ': every talk choice is placed (' + talks.length + '/' + want + ')', talks.length >= want && talks.length <= C.SCENE_TALK[id0].length);
  ok(id + ': each is the leader\'s, with 2 or 3 options', talks.every(t => t.who === 'p0' && t.choose.length >= 2 && t.choose.length <= 3));
  const bad = []; talks.forEach(t => t.choose.forEach(o => (o.then || []).forEach(x => { const who = x.say || x.walk || x.face || x.enter || x.exit || x.emote || x.focus; if (who && !ids.has(who)) bad.push(who); if (x.face && typeof x.to === 'string' && /^[a-z_]+$/.test(x.to) && !['up', 'down', 'left', 'right'].includes(x.to) && !ids.has(x.to)) bad.push('to ' + x.to); })));
  ok(id + ': every reply names someone on stage', !bad.length, bad.join(','));
  ok(id + ': no "{name}" left unfilled', !JSON.stringify(talks).includes('{name}'));
  const story = s.steps.findIndex(x => x.choose && !x.talk), lastTalk = s.steps.map(x => !!x.talk).lastIndexOf(true);
  if (C.SCENES[id0].move && !C.SCENES[id0].watch) ok(id + ': the beat\'s own story choice is still there, after the talk', story >= 0 && story > lastTalk);
}
// "{name}" is filled with the leader's name
{ const st = fresh(); const sc = { x: [{ at: 'end', talk: { choose: [{ id: 'a', label: '{name}.', then: [{ narrate: 'Hi, {name}.' }] }, { id: 'b', label: 'b', then: [{ narrate: 'x' }] }], talk: true, who: 'p0' } }] };
  const keep = C.SCENE_TALK; C.SCENE_TALK = sc; const out = C.withTalk(st, 'x', [{ narrate: 'start' }]); C.SCENE_TALK = keep;
  const nm = st.roster[0].name; ok('{name} becomes the leader\'s name (' + nm + ')', out[1].choose[0].label === nm + '.' && out[1].choose[0].then[0].narrate === 'Hi, ' + nm + '.'); }
console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
