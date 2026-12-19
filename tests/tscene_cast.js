// The major characters' scenes (design/cinematics.md, 5d). Portrait and landscape: Harrow's supper (a plain choice), the knighting (Voss walks in
// to the vigil), Aldermere steel (a choice that starts a fight, set up after the scene), Thorne's parley (he turns; he joins you later, at Synod rank 3), Kit Ashby joining (then parting ways and coming back),
// Wil and the ring, and Voss on the morning after a broken Moot.
// Run: node serve.js &  then  NODE_PATH=$(npm root -g) node tscene_cast.js   (SHOTS=dir saves a picture of each)
const { chromium } = require('playwright');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => { const b = await chromium.launch();
  for (const [w, h, o] of [[390, 664, 'portrait'], [780, 350, 'landscape']]) {
    const p = await b.newPage({ viewport: { width: w, height: h }, hasTouch: true }); await p.addInitScript(()=>{try{localStorage.setItem('coc_text','3')}catch(e){}}); /* Instant text: these tests step through the flow; typing has its own test (tscene_typing) */ const errs = []; p.on('pageerror', e => errs.push(String(e)));
    await p.goto('http://localhost:8766/index.html'); await p.waitForTimeout(2500);
    await p.click('text=New campaign'); await p.waitForTimeout(400); await p.click('button:has-text("Begin")', { force: true }); await p.waitForTimeout(600);
    await p.evaluate(() => Battle.skipScene()); await p.waitForTimeout(600);
    const st = () => p.evaluate(() => { const s = Battle.sceneState(); return { on: !!s, s, place: (document.querySelector('#scn .pl i') || {}).textContent || '', btns: [...document.querySelectorAll('#scDlg .ch button')].map(x => x.dataset.c), log: [...document.querySelectorAll('#scn .lg div, #scLog div')].map(x => x.textContent).join(' | ') }; });
    const tap = () => p.evaluate(() => document.getElementById('scn').click());
    const run = async (id, setup, pick, place, asker) => {
      await p.evaluate(([id, setup]) => { const C = GAME_CAMPAIGN, S = GAME_SAVE, st = GAME_SHELL.state(), M = st.world.moves; if (window.GAME_STORY_SCREENS) GAME_STORY_SCREENS.close();
        st.world.flags.guide_off = 1; C.MEETINGS.meet.forEach(x => { M.fired[x] = -1; }); M.pending = null; delete M.fired[id]; st.world.wander = null;
        (new Function('C', 'S', 'st', setup))(C, S, st); M.pending = id; GAME_STORY_SCREENS.tick(); }, [id, setup]);
      await p.waitForTimeout(700); let s = await st();
      ok(s.on && s.place === place, o + ' ' + id + ': plays as a scene at ' + place + ' (' + s.place + ')'); if (!s.on) return null;
      for (let i = 0; i < 50 && s.on && !(s.btns.length && !/^t\d$/.test(s.btns[0])); i++) { if (s.btns.length) await p.evaluate(() => { const b = document.querySelector('#scDlg .ch button'); if (b) b.click(); else document.getElementById('scn').click(); }); else await tap(); await p.waitForTimeout(i < 3 ? 1400 : 800); s = await st(); }
      ok(s.btns.includes(pick) && s.s.speaker === asker, o + ' ' + id + ': ' + asker + ' asks (' + s.btns.join('/') + ', ' + (s.s && s.s.speaker) + ')');
      if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/' + id + '_' + o + '.png' });
      await p.evaluate(pk => document.querySelector('#scDlg .ch button[data-c="' + pk + '"]').click(), pick); await p.waitForTimeout(300); s = await st();
      const said = []; let n = 0; for (let i = 0; i < 16 && s.on; i++) { n++; if (s.s && s.s.text) said.push(s.s.text); if (s.btns.length) await p.evaluate(() => { const b = document.querySelector('#scDlg .ch button'); if (b) b.click(); else document.getElementById('scn').click(); }); else await tap(); await p.waitForTimeout(450); s = await st(); }
      ok(!s.on && n >= 1, o + ' ' + id + ': the reply plays, and the scene ends');
      await p.evaluate(() => { if (window.GAME_STORY_SCREENS) GAME_STORY_SCREENS.close(); });
      return said.join(' ');
    };
    const D = "const d = st.world.dossier || (st.world.dossier = { got: {}, secrets: {}, resolved: {}, proof: {}, inf: {}, news: [] });";
    await run('harrow_supper', "st.world.location = 'crown_keep';", 'love', 'Crown Keep', 'harrow');
    await run('crown_knighting', "S.joinRank(st, 'crown', { force: true }); st.world.location = 'crown_keep';", 'weak', 'Crown Keep', 'voss');
    ok(await p.evaluate(() => GAME_SHELL.state().world.flags.crown_oath === 'light'), o + ' crown_knighting: the oath took effect');
    await run('osric_steel', "st.world.location = 'millstream'; st.world.flags.osric_refused = 1;", 'fight', 'Millstream', 'raider');
    await p.waitForTimeout(800);
    const f = await p.evaluate(() => { const st = GAME_SHELL.state(); return { wander: st.world.wander && st.world.wander.kind, battle: !!window.__campaignBattle }; });
    ok(f.wander === 'fight' || f.battle, o + ' osric_steel: the fight is set up after the scene (' + JSON.stringify(f) + ')');
    await p.evaluate(() => { const st = GAME_SHELL.state(); st.world.wander = null; if (window.Battle && Battle.abort) Battle.abort(); });
    await run('thorne_parley', D + " d.proof.forbidden_hoard = { held: true, defended: 0 }; st.world.flags.thorne_beaten = 1; st.world.location = 'millstream';", 'show', 'Millstream', 'thorne');
    ok(await p.evaluate(() => GAME_SHELL.state().world.flags.thorne_turned !== undefined), o + ' thorne_parley: Thorne turns');
    await run('wil_crown', D + " d.proof.lost_prince = { held: true }; st.world.location = 'outlaws_rest';", 'his_choice', 'Outlaw\'s Rest', 'wil');
    await run('comrade_kit', "S.joinRank(st, 'broken_banner', { force: true, leave: true }); S.promote(st, 'broken_banner', { force: true }); st.world.location = 'outlaws_rest';", 'take', 'Outlaw\'s Rest', 'rook');
    ok(await p.evaluate(() => GAME_SHELL.state().roster.some(u => u.comrade === 'kit')), o + ' comrade_kit: Kit joins your company');
    { const col = () => p.evaluate(() => document.querySelector('#sh-col').innerText.replace(/\n+/g, ' | ')), click = t => p.evaluate(t => [...document.querySelectorAll('#sh-col button, .sheet button, button')].filter(x => x.innerText.trim() === t).pop().click(), t);
      await p.evaluate(() => [...document.querySelectorAll('#sh-col button')].find(x => x.innerText.trim() === 'Roster').click()); await p.waitForTimeout(400);
      ok(/Part ways/.test(await col()), o + ' the roster offers Kit "Part ways"');
      await click('Part ways'); await p.waitForTimeout(300); await click('Part ways'); await p.waitForTimeout(400);
      ok(await p.evaluate(() => !GAME_SHELL.state().roster.some(u => u.comrade === 'kit') && GAME_SHELL.state().world.comrades.kit.state === 'parted'), o + ' Kit parts ways');
      await p.evaluate(() => GAME_SHELL.nodeSheet('outlaws_rest')); await p.waitForTimeout(400);
      const back = await p.evaluate(() => { const b = [...document.querySelectorAll('#sh-sheet.on button')].find(x => /^Take Kit into your company/.test(x.innerText.trim())); if (b) b.click(); return !!b; });
      await p.waitForTimeout(300); ok(back && await p.evaluate(() => GAME_SHELL.state().roster.some(u => u.comrade === 'kit')), o + ' Kit comes back from Outlaw\'s Rest\'s card');
      await p.evaluate(() => { const x = document.querySelector('#sh-sheet.on .ph button'); if (x) x.click(); [...document.querySelectorAll('#sh-col button')].find(x => x.innerText.trim() === 'Map').click(); }); await p.waitForTimeout(400); }
    await run('realm_court', "st.world.realm = { outcome: 'broken' }; st.world.location = 'crown_keep';", 'go', 'Crown Keep', 'voss');
    ok(!errs.length, o + ': no page errors ' + errs.join(' | '));
    await p.close();
  }
  await b.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
