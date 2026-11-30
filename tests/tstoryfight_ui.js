// Browser test (2026-11-30): a story fight from the "Something needs you" sheet lets you deploy anyone at home, not only the saved party.
// Run: node serve.js &, then NODE_PATH=$(npm root -g) node tstoryfight_ui.js
const { chromium } = require('playwright');
let fails = 0; const ok = (n, c) => { console.log((c ? 'PASS ' : 'FAIL ') + n); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 390, height: 844 } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/index.html'); await p.waitForTimeout(2500);
  await p.evaluate(() => {
    const C = GAME_CAMPAIGN, S = GAME_SAVE, st = C.newGame({ race: 'human', name: 'T' }); st.world.flags.opening = 1; st.gold = 5000;
    st.roster[0].level = 12; while (st.roster.length < 6) { const c = JSON.parse(JSON.stringify(st.roster[1])); c.id = 'tx' + st.roster.length; c.name = 'Extra ' + st.roster.length; st.roster.push(c); }
    st.party = [st.roster[0].id];                                           // the saved party is the leader alone, as in the bug report
    st.dispatch = { out: [{ unit: st.roster[5].id, kind: 'x', start: 0, end: 99, reward: {} }] };
    const at = 'widows_barrow'; st.world.location = at;
    const enc = { name: 'The Ragged Riders', map: C.mapFor(st, C.NODES[at].region, at), rec: 13, enemyFaction: 'outlaws', enemies: [{ primary: 'warrior', name: 'Ragged Captain' }, { primary: 'rogue', name: 'Ragged Rider' }, { primary: 'archer', name: 'Ragged Bowman' }], once: false, wander: true, reward: { xp: 10, gold: 5 } };
    st.world.wander = { kind: 'fight', region: C.NODES[at].region, from: at, to: at, day: st.world.day, enc, text: 'test' }; C.ENCOUNTERS.wander = enc;
    GAME_SHELL._set(st); GAME_SHELL.render(); GAME_STORY_SCREENS.open();
    window.__t = { home: st.roster.filter(u => !S.isAway(st, u.id)).length, lim: C.partyLimit(st, enc.map), away: st.roster.length - st.roster.filter(u => !S.isAway(st, u.id)).length };
  });
  await p.waitForTimeout(500);
  const t = await p.evaluate(() => window.__t), card = await p.textContent('#ss-sheet');
  const named = (card.match(/Your party: ([^\n]*?)(Objective|Reward|Fight)/) || [])[1] || '';
  ok('the setup has more units at home than the saved party (' + t.home + ' home, ' + t.away + ' away, limit ' + t.lim + ')', t.home >= 4 && t.lim >= 4);
  ok('the card names the deployable party, not the leader alone: ' + named, named.split(',').length === Math.min(t.lim, t.home));
  await p.evaluate(() => [...document.querySelectorAll('#ss-sheet button')].find(x => x.textContent.trim() === 'Fight').click()); await p.waitForTimeout(1200);
  const dep = await p.evaluate(() => { const m = document.querySelector('#deploy .hd'); return { hd: m ? m.textContent : '', cards: document.querySelectorAll('#deploy .strip > *').length }; });
  ok('the deploy screen offers everyone at home (' + dep.cards + ' cards)', dep.cards === t.home);
  ok('and allows the full limit (' + dep.hd.trim() + ')', new RegExp('/' + t.lim + '$').test(dep.hd.replace(/\s/g, '')));
  ok('no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''), !errs.length);
  console.log(fails ? fails + ' FAILED' : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0);
})();
