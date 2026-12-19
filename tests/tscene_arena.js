// The Sandring's scenes in the page (design/cinematics.md, "The Sandring"). Portrait and landscape: Tamsin's gate talk (each question in turn, then
// the fee), the Pit champion's walk-out before the rank match and his handover after it (the battle itself is stubbed as a quick win), and
// the Tourney final against the House Champion, then the crowning. Run: node serve.js &  then  NODE_PATH=$(npm root -g) node tscene_arena.js  (SHOTS=dir for pictures)
const { chromium } = require('playwright');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => { const b = await chromium.launch();
  for (const [w, h, o] of [[390, 664, 'portrait'], [780, 350, 'landscape']]) {
    const p = await b.newPage({ viewport: { width: w, height: h }, hasTouch: true }); await p.addInitScript(()=>{try{localStorage.setItem('coc_text','3')}catch(e){}}); /* Instant text: these tests step through the flow; typing has its own test (tscene_typing) */ const errs = []; p.on('pageerror', e => errs.push(String(e)));
    await p.goto('http://localhost:8766/index.html'); await p.waitForTimeout(2500);
    await p.click('text=New campaign'); await p.waitForTimeout(400); await p.click('button:has-text("Begin")', { force: true }); await p.waitForTimeout(600);
    await p.evaluate(() => Battle.skipScene()); await p.waitForTimeout(600);
    const st = () => p.evaluate(() => { const s = Battle.sceneState(); return { on: !!s, s, place: (document.querySelector('#scn .pl i') || {}).textContent || '', btns: [...document.querySelectorAll('#scDlg .ch button')].map(x => x.dataset.c) }; });
    const tap = () => p.evaluate(() => { const e = document.getElementById('scn'); if (e) e.click(); });
    const shot = async n => { if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/' + n + '_' + o + '.png' }); };
    // tap through to the next choice (or the end); returns what was said on the way
    const talks = [];   // the leader's talk choices (t0...) are answered on the way; Tamsin's gate questions are the scene's own
    const until = async () => { let s = await st(); const id = s.on && s.s.id, said = []; for (let i = 0; i < 50 && s.on && s.s.id === id && !(s.btns.length && !/^t\d$/.test(s.btns[0])); i++) { if (s.s && s.s.speaker) said.push(s.s.speaker); if (s.btns.length) { talks.push(id); await p.evaluate(() => document.querySelectorAll('#scDlg .ch button')[0].click()); } else await tap(); await p.waitForTimeout(i < 3 ? 1300 : 700); s = await st(); } if (s.on && s.s.id !== id) s = Object.assign({}, s, { on: false, next: s.s.id }); return { s, said }; };
    const pick = id => p.evaluate(id => document.querySelector('#scDlg .ch button[data-c="' + id + '"]').click(), id);
    await p.evaluate(() => { const C = GAME_CAMPAIGN, st = GAME_SHELL.state(), M = st.world.moves; if (window.GAME_STORY_SCREENS) GAME_STORY_SCREENS.close();
      st.world.flags.guide_off = 1; C.MEETINGS.meet.forEach(x => { M.fired[x] = -1; }); M.pending = null; st.world.wander = null; st.world.location = 'the_sandring'; st.inventory.gold = 5000;
      (st.world.nodes.the_sandring = st.world.nodes.the_sandring || {}).visited = 1; });

    // ---- the gate ----
    await p.evaluate(() => GAME_SHELL.nodeSheet('the_sandring')); await p.waitForTimeout(700);
    let r = await until(); ok(r.s.on && r.s.place === 'The Sandring', o + ' gate: plays at the Sandring (' + r.s.place + ')');
    ok(r.s.btns.join() === 'rules,floor,bets' && r.s.s.speaker === 'tamsin', o + ' gate: Tamsin asks, three questions (' + r.s.btns.join('/') + ')'); await shot('sandring_gate');
    for (const [q, left] of [['floor', 'rules,bets'], ['rules', 'bets'], ['bets', 'pay']]) {
      await pick(q); await p.waitForTimeout(300); r = await until();
      ok(r.s.on && r.s.btns.join() === left, o + ' gate: after "' + q + '" she answers and asks again (' + r.s.btns.join('/') + ')');
    }
    await pick('pay'); await p.waitForTimeout(300); r = await until();
    ok(!r.s.on, o + ' gate: paying ends the scene');
    const g = await p.evaluate(() => { const st = GAME_SHELL.state(); return { done: st.world.flags.choice_sandring_gate, f: ['rules', 'floor', 'bets', 'pay'].every(k => st.world.flags['sandring_' + k]), sheet: !!document.querySelector('#sh-sheet .card') }; });
    ok(g.done === 'pay' && g.f, o + ' gate: every flag set and the choice decided');

    // ---- the Pit's rank match: walk-out, a (stubbed) win, the handover, then the results ----
    await p.evaluate(() => { const st = GAME_SHELL.state(); st.campaign.completed.push('arena_pit_1', 'arena_pit_2');
      window.__realStart = window.__realStart || Battle.start; Battle.start = o => setTimeout(() => o.onEnd({ won: true, survivors: [], fallen: [], rounds: 3, unitStats: {} }), 100); });
    await p.evaluate(() => GAME_SHELL.nodeSheet('the_sandring')); await p.waitForTimeout(500);
    await p.evaluate(() => [...document.querySelectorAll('#sh-sheet button')].filter(x => x.textContent === 'Fight')[2].click()); await p.waitForTimeout(400);
    await p.evaluate(() => [...document.querySelectorAll('#sh-sheet button')].find(x => /Pay the gate/.test(x.textContent)).click()); await p.waitForTimeout(800);
    r = await st(); ok(r.on && r.place === 'The Pit', o + ' pit: the walk-out plays before the rank match (' + r.place + ')');
    await p.waitForTimeout(2500); await shot('sandring_walk_pit');
    r = await until(); ok(r.said.includes('bram') && r.said.includes('ness'), o + ' pit: Bram and Ness speak (' + [...new Set(r.said)].join(',') + ')');
    await p.waitForTimeout(1500); r = await st();
    ok(r.on && r.s.id === 'sandring_won_pit', o + ' pit: after the win, the handover scene plays');
    await p.waitForTimeout(1500); await shot('sandring_won_pit');
    r = await until(); ok(!r.s.on && r.said.includes('bram') && r.said.includes('tamsin'), o + ' pit: Bram hands over, Tamsin opens the Sand');
    await p.waitForTimeout(500);
    const v = await p.evaluate(() => ({ vic: !!document.getElementById('vic'), wraps: /Pitfighter/.test((document.getElementById('vic') || {}).textContent || '') }));
    ok(v.vic && v.wraps, o + ' pit: then the results, with the wraps in them');
    await p.evaluate(() => { const v = document.getElementById('vic'); if (v) v.remove(); });

    // ---- a rematch: no scenes ----
    await p.evaluate(() => GAME_SHELL.nodeSheet('the_sandring')); await p.waitForTimeout(500);
    await p.evaluate(() => [...document.querySelectorAll('#sh-sheet button')].filter(x => x.textContent === 'Fight')[2].click()); await p.waitForTimeout(400);
    await p.evaluate(() => [...document.querySelectorAll('#sh-sheet button')].find(x => /Pay the gate/.test(x.textContent)).click()); await p.waitForTimeout(800);
    r = await st(); ok(!r.on, o + ' pit rematch: no walk-out');
    await p.waitForTimeout(800); r = await st(); ok(!r.on && await p.evaluate(() => !!document.getElementById('vic')), o + ' pit rematch: straight to the results');
    await p.evaluate(() => { const v = document.getElementById('vic'); if (v) v.remove(); });

    // ---- the Tourney final against the House Champion, and the crowning ----
    await p.evaluate(() => { const C = GAME_CAMPAIGN, st = GAME_SHELL.state(), ts = C.arenaTourneyStatus(st);
      C.arenaState(st).t = { win: ts.window.idx, round: 3, wins: 2, stake: 0, status: 'active', bracket: { opp: ['free_company', 'lamp_wardens', 'house_champion'] }, log: ['free_company', 'lamp_wardens'] }; });
    await p.evaluate(() => GAME_SHELL.nodeSheet('the_sandring')); await p.waitForTimeout(500);
    await p.evaluate(() => [...document.querySelectorAll('#sh-sheet button')].find(x => /Fight round 3/.test(x.textContent)).click()); await p.waitForTimeout(800);
    r = await st(); ok(r.on && r.place === 'The Grand Tourney', o + ' final: the walk-out plays (' + r.place + ')');
    await p.waitForTimeout(2500); await shot('sandring_final');
    r = await until(); ok(r.said.includes('jory'), o + ' final: Jory speaks');
    await p.waitForTimeout(1500); r = await st(); ok(r.on && r.s.id === 'sandring_crown', o + ' final: the crowning plays after the win');
    await p.waitForTimeout(1500); await shot('sandring_crown');
    r = await until(); ok(!r.s.on && r.said.includes('jory') && r.said.includes('tamsin'), o + ' crown: Tamsin crowns you, Jory hands over his book (' + [...new Set(r.said)] + ')');
    await p.waitForTimeout(500);
    const c = await p.evaluate(() => { const t = (document.getElementById('vic') || {}).textContent || ''; return { laurel: /Laurel/.test(t), ledger: /Ledger/.test(t) }; });
    ok(c.laurel && c.ledger, o + ' crown: the results list the Laurel and the Ledger');
    await p.evaluate(() => { Battle.start = window.__realStart; });
    ok(['sandring_walk_pit', 'sandring_won_pit'].every(x => talks.includes(x)), o + ': the leader has a word with Bram, before and after the bout (' + [...new Set(talks)].join(',') + ')');
    ok(!errs.length, o + ': no page errors ' + errs.join(' | '));
    await p.close();
  }
  await b.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
