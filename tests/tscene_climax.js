// Climax beats as scenes (design/cinematics.md, 5b part 3). Two cases, portrait and landscape: Harrow hands over the seal of the Lord's
// Hand at Crown Keep (a plain choice: the question is his, the reply plays as lines, the beat is done), and the Long Ledger's knives in
// a back street (a choice that starts a fight: after the scene the fight is set up as before).
// Run: node serve.js &  then  NODE_PATH=$(npm root -g) node tscene_climax.js   (SHOTS=dir saves a picture of each)
const { chromium } = require('playwright');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => { const b = await chromium.launch();
  for (const [w, h, o] of [[390, 664, 'portrait'], [780, 350, 'landscape']]) {
    const p = await b.newPage({ viewport: { width: w, height: h }, hasTouch: true }); await p.addInitScript(()=>{try{localStorage.setItem('coc_text','3')}catch(e){}}); /* Instant text: these tests step through the flow; typing has its own test (tscene_typing) */ const errs = []; p.on('pageerror', e => errs.push(String(e)));
    await p.goto('http://localhost:8766/index.html'); await p.waitForTimeout(2500);
    await p.click('text=New campaign'); await p.waitForTimeout(400); await p.click('button:has-text("Begin")', { force: true }); await p.waitForTimeout(600);
    await p.evaluate(() => Battle.skipScene()); await p.waitForTimeout(600);
    const st = () => p.evaluate(() => { const s = Battle.sceneState(); return { on: !!s, s, place: (document.querySelector('#scn .pl i') || {}).textContent || '', btns: [...document.querySelectorAll('#scDlg .ch button')].map(x => x.dataset.c) }; });
    const tap = () => p.evaluate(() => document.getElementById('scn').click());
    const run = async (id, setup, pick, place, asker) => {
      await p.evaluate(([id, setup]) => { const C = GAME_CAMPAIGN, S = GAME_SAVE, st = GAME_SHELL.state(), M = st.world.moves; if (window.GAME_STORY_SCREENS) GAME_STORY_SCREENS.close();
        st.world.flags.guide_off = 1; C.MEETINGS.meet.forEach(x => { M.fired[x] = -1; }); M.pending = null; delete M.fired[id]; st.world.wander = null;
        (new Function('C', 'S', 'st', setup))(C, S, st); M.pending = id; GAME_STORY_SCREENS.tick(); }, [id, setup]);
      await p.waitForTimeout(700); let s = await st();
      ok(s.on && s.place === place, o + ' ' + id + ': plays as a scene at ' + place + ' (' + s.place + ')'); if (!s.on) return;
      let talks = 0; for (let i = 0; i < 40 && s.on && !(s.btns.length && !/^t\d$/.test(s.btns[0])); i++) { if (s.btns.length) { talks++; await p.evaluate(() => document.querySelectorAll('#scDlg .ch button')[0].click()); } else await tap(); await p.waitForTimeout(i < 3 ? 1400 : 800); s = await st(); }   // the leader's talk choices are answered on the way
      ok(talks >= 1, o + ' ' + id + ': the leader has a word first, by the player\'s choice (' + talks + ')');
      ok(s.btns.includes(pick) && s.s.speaker === asker, o + ' ' + id + ': ' + asker + ' asks (' + s.btns.join('/') + ', ' + (s.s && s.s.speaker) + ')');
      if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/' + id + '_' + o + '.png' });
      await p.evaluate(pk => document.querySelector('#scDlg .ch button[data-c="' + pk + '"]').click(), pick); await p.waitForTimeout(300); s = await st();
      let n = 0; for (let i = 0; i < 8 && s.on; i++) { n++; await tap(); await p.waitForTimeout(400); s = await st(); }
      ok(!s.on && n >= 1, o + ' ' + id + ': the reply plays, and the scene ends');
    };
    await run('crown_lords_hand', "S.joinRank(st, 'crown', { force: true }); st.world.location = 'crown_keep';", 'keep', 'Crown Keep', 'harrow');
    ok(await p.evaluate(() => GAME_SHELL.state().world.flags.crown_hand === 'peace'), o + ' crown_lords_hand: the choice took effect');
    await p.evaluate(() => { if (window.GAME_STORY_SCREENS) GAME_STORY_SCREENS.close(); });
    await run('synd_knives', "st.world.location = 'crown_keep'; st.world.flags.long_ledger = 0; st.world.day = Math.max(1, st.world.day || 0);", 'fight', 'Crown Keep', 'collector');
    await p.waitForTimeout(800);
    const f = await p.evaluate(() => { const st = GAME_SHELL.state(); return { flag: !!st.world.flags.harrow_knives, wander: st.world.wander && st.world.wander.kind, battle: !!window.__campaignBattle }; });
    ok(f.flag && (f.wander === 'fight' || f.battle), o + ' synd_knives: the fight is set up after the scene (' + JSON.stringify(f) + ')');
    ok(!errs.length, o + ': no page errors ' + errs.join(' | '));
    await p.close();
  }
  await b.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
