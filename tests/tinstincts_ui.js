// Monster instincts and stealth in the real battle (data/instincts.js, ai.js, index.html).
// Run: node serve.js &  then  NODE_PATH=$(npm root -g) node tinstincts_ui.js
const { chromium } = require('playwright'); let fails = 0; const ok = (n, c, i) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c || i === undefined ? '' : '  ' + JSON.stringify(i))); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(), p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto(process.env.GAME_URL || 'http://localhost:8766/index.html'); await p.waitForTimeout(2500);
  const r = await p.evaluate(async () => {
    const I = GAME_INSTINCTS, wait = ms => new Promise(r => setTimeout(r, ms)), out = {}; GAME_DATA.combatRules.ai.thinkDelayMs = 0; GAME_DATA.combatRules.ai.moveStepMs = 0;
    const ai0 = window.ai; window.ai = async () => {};   // nobody acts unless the test says so
    const go = async (foes, o) => { Battle.start(Object.assign({ playerBuilds: [{ primary: 'warrior', level: 5 }, { primary: 'archer', level: 5 }], enemyBuilds: foes.map(f => ({ primary: f, level: 5 })), map: 'classic_ridge', hideOverlay: true }, o)); await wait(250); HT.forEach(r => r.fill(0)); ROCKS.length = 0; };
    const put = (u, x, y) => { u.x = x; u.y = y; };
    const c0 = I.stealthChance, k0 = I.chance; I.chance = 1; I.stealthChance = 1;
    await go(['giant_spider', 'dire_wolf']); let [w, a, s, d] = units;
    out.start = [!!s.lurk && s.st.vanish > 0, !!d.lurk]; out.queue = queue().some(q => q.u === s);
    put(w, 1, 1); put(a, 0, 1); put(s, 5, 5); put(d, 7, 7); unlurk(); out.far = !!s.lurk; put(w, 5, 4); unlurk(); out.near = [!!s.lurk, s.st.vanish || 0];
    await go(['giant_spider']); [w, a, s] = units; put(w, 1, 1); put(a, 0, 1); put(s, 6, 6); PT = NP * I.stealthRounds; unlurk(); out.r2 = !!s.lurk; PT = NP * I.stealthRounds + 1; unlurk(); out.r3 = !!s.lurk;
    await go(['giant_spider', 'giant_spider'], { objective: { type: 'leader', leader: 0 } }); out.leader = !!units[2].lurk && !!units[3].lurk;
    // the last foe in the open falls: the hidden ones come out at once, and not before
    await go(['giant_spider', 'dire_wolf', 'dire_wolf'], { objective: { type: 'leader', leader: 0 } }); { const [w, a, s, d1, d2] = units; put(w, 1, 1); put(a, 0, 1); put(s, 6, 6); put(d1, 2, 1); put(d2, 1, 2); active = w;
      directLoss(d1, 9999, w); const one = !!s.lurk; directLoss(d2, 9999, w); out.last = [one, !!s.lurk, s.st.vanish || 0, s.hp > 0]; }
    // a hit from hiding against the same hit in the open
    const hit = async sneak => { I.stealthChance = sneak ? 1 : 0; await go(['giant_spider']); const [w, a, s] = units, R = Math.random; Math.random = () => 0.5; put(a, 0, 0); put(w, 3, 3); put(s, 4, 3); w.hp = w.max = 900; active = s; spent = 0; bonus = 20; s.mana = 99; await act(s, 'm_fang', w, { x: 3, y: 3 }); Math.random = R; return [900 - w.hp, !!s.lurk]; };
    out.sneak = await hit(true); out.open = await hit(false);
    // hit and run: an archer with a foe beside it steps away after its shot, once
    I.stealthChance = 0; await go(['bone_archer']); [w, a, s] = units; put(a, 0, 0); put(w, 4, 4); put(s, 5, 4); w.hp = w.max = 900; active = s; spent = 0; bonus = 0; s.mana = 99; s.usedAb = new Set([s.ab.find(x => AB[x].k === 'dmg')]);
    const at0 = dist(s, w), sp = spent; await aiStep(s); out.run = [at0, dist(s, w), spent - sp, s.hitRunTurn === TURN];
    // an unhurt guardian keeps by its post; hurt, it comes on
    const guard = async hurt => { await go(['cave_bear']); const [w, a, s] = units; put(a, 0, 0); put(w, 0, 1); put(s, 9 < W ? 9 : W - 1, H - 1); s.insHome = null; if (hurt) s.hp = Math.ceil(s.max / 2); const home = { x: s.x, y: s.y }; active = s; for (let t = 0; t < 2; t++) { TURN++; spent = 0; s.hasMovedThisTurn = s.movedAny = false; for (let i = 0; i < 4; i++) if (!await aiStep(s)) break; } return dist(s, home); };
    out.guard = [await guard(false), await guard(true)];
    out.edge = 'edge' in I; I.stealthChance = c0; I.chance = k0; window.ai = ai0; return out;
  });
  if (process.env.SHOW) console.log(JSON.stringify(r));
  ok('a spider can start unseen, a wolf does not', r.start[0] && !r.start[1], r.start); ok('an unseen creature is not in the turn order', !r.queue);
  ok('it stays hidden while no one is near, and shows when a foe is beside it', r.far && !r.near[0] && !r.near[1], [r.far, r.near]);
  ok('it stays hidden through round 2 and shows in round 3', r.r2 && !r.r3, [r.r2, r.r3]); ok('the leader you must fell can hide too', r.leader);
  ok('hidden foes come out when the last one in the open falls, not before', r.last[0] && !r.last[1] && !r.last[2] && r.last[3], r.last);
  ok('a hit from hiding is about half as strong again, and ends the hiding', r.sneak[0] > r.open[0] * 1.3 && r.sneak[0] < r.open[0] * 1.7 && !r.sneak[1], [r.sneak, r.open]);
  ok('a hit-and-run archer steps away free after its shot', r.run[1] > r.run[0] && r.run[2] === 0 && r.run[3], r.run);
  ok('an unhurt guardian stays by its post, a hurt one comes on', r.guard[0] <= 3 && r.guard[1] > 3, r.guard); ok('creatures get no damage bonus', !r.edge); ok('no page errors', !errs.length, errs.slice(0, 3));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
