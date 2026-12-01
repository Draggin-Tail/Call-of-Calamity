// Browser test (2026-12-01): a quest fight won from the map is settled at once, so the "Something needs you" sheet does not offer it again behind the victory screen.
// Run: node serve.js &, then NODE_PATH=$(npm root -g) node tquestfight_once.js
const { chromium } = require('playwright');
let fails = 0; const ok = (n, c) => { console.log((c ? 'PASS ' : 'FAIL ') + n); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 390, height: 844 } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/index.html'); await p.waitForTimeout(2500);
  await p.evaluate(() => {
    const C = GAME_CAMPAIGN, st = C.newGame({ race: 'human', name: 'T' }); st.world.flags.opening = 1;
    const at = st.world.location, to = Object.keys(C.NODES[at].links)[0];
    const enc = { name: 'The Ragged Riders', map: C.mapFor(st, C.NODES[at].region, at), rec: 1, enemyFaction: 'outlaws', enemies: [{ primary: 'rogue', name: 'Ragged Rider' }], once: false, wander: true, reward: { xp: 10, gold: 5 } };
    C.travel = (s, dest) => { s.world.location = dest; s.world.wander = { kind: 'fight', region: C.NODES[dest].region, from: dest, to: dest, day: s.world.day, enc, text: 'test' }; C.ENCOUNTERS.wander = enc; return { ok: true, from: at, events: [], wander: s.world.wander }; };
    window.Battle.start = o => setTimeout(() => o.onEnd({ won: true, survivors: [], unitStats: {} }), 50);
    GAME_SHELL._set(st); GAME_SHELL.render(); GAME_SHELL.travelPath([to]);
  });
  await p.waitForTimeout(1500);
  await p.evaluate(() => [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Fight' && x.offsetParent).click()); await p.waitForTimeout(800);
  const r = await p.evaluate(() => ({ w: GAME_SHELL.state().world.wander, wait: GAME_STORY_SCREENS.waiting(GAME_SHELL.state()) }));
  ok('the fight is settled while the victory screen is up', !r.w);
  ok('the story sheet has no fight waiting: ' + JSON.stringify(r.wait), !r.wait.some(x => x.startsWith('fight:')));
  ok('no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''), !errs.length);
  console.log(fails ? fails + ' FAILED' : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0);
})();
