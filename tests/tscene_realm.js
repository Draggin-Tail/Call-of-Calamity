// The united realm's scenes (design/cinematics.md, 5c). Portrait and landscape: the ruler's last core charge in the Steward's room, with
// the speaker set by the realm (here the Archon, for the Ascendancy); the end of a crushed plot, where the realm's soldiers walk in; and the
// last lamp at Hearthstone Priory, a cutaway where Teodor walks out. The two watch scenes ask nothing and are marked seen when they end.
// Run: node serve.js &  then  NODE_PATH=$(npm root -g) node tscene_realm.js   (SHOTS=dir saves a picture of each)
const { chromium } = require('playwright');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => { const b = await chromium.launch();
  for (const [w, h, o] of [[390, 664, 'portrait'], [780, 350, 'landscape']]) {
    const p = await b.newPage({ viewport: { width: w, height: h }, hasTouch: true }); await p.addInitScript(()=>{try{localStorage.setItem('coc_text','3')}catch(e){}}); /* Instant text: these tests step through the flow; typing has its own test (tscene_typing) */ const errs = []; p.on('pageerror', e => errs.push(String(e)));
    await p.goto('http://localhost:8766/index.html'); await p.waitForTimeout(2500);
    await p.click('text=New campaign'); await p.waitForTimeout(400); await p.click('button:has-text("Begin")', { force: true }); await p.waitForTimeout(600);
    await p.evaluate(() => Battle.skipScene()); await p.waitForTimeout(600);
    const st = () => p.evaluate(() => { const s = Battle.sceneState(); return { on: !!s, s, place: (document.querySelector('#scn .pl i') || {}).textContent || '', btns: [...document.querySelectorAll('#scDlg .ch button')].map(x => x.dataset.c), cast: s ? Object.keys(s.cast || {}) : [] }; });
    const tap = () => p.evaluate(() => document.getElementById('scn').click());
    const start = async (id, setup) => {
      await p.evaluate(([id, setup]) => { const C = GAME_CAMPAIGN, S = GAME_SAVE, st = GAME_SHELL.state(), M = st.world.moves; if (window.GAME_STORY_SCREENS) GAME_STORY_SCREENS.close();
        st.world.flags.guide_off = 1; C.MEETINGS.meet.forEach(x => { M.fired[x] = -1; }); M.pending = null; delete M.fired[id]; st.world.wander = null;
        (new Function('C', 'S', 'st', setup))(C, S, st); M.pending = id; GAME_STORY_SCREENS.tick(); }, [id, setup]);
      await p.waitForTimeout(700); return st();
    };
    // the ruler's charge: asked by the Archon in an Ascendancy realm
    let s = await start('realm_core_4', "if (!C.union(st)) C.unify(st, { how: 'war', winner: 'synod', flavour: 'synod' }); st.world.location = 'crown_keep';");
    ok(s.on && s.place === 'Crown Keep', o + ' realm_core_4: plays as a scene at Crown Keep (' + s.place + ')');
    for (let i = 0; i < 50 && s.on && !(s.btns.length && !/^t\d$/.test(s.btns[0])); i++) { if (s.btns.length) await p.evaluate(() => { const b = document.querySelector('#scDlg .ch button'); if (b) b.click(); else document.getElementById('scn').click(); }); else await tap(); await p.waitForTimeout(i < 3 ? 1400 : 800); s = await st(); }
    ok(s.btns.length && s.s.speaker === 'ilvane', o + ' realm_core_4: the realm\'s ruler asks (' + s.btns.join('/') + ', ' + (s.s && s.s.speaker) + ')');
    if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/realm_core_4_' + o + '.png' });
    if (s.btns.length) { await p.evaluate(pk => document.querySelector('#scDlg .ch button[data-c="' + pk + '"]').click(), s.btns[0]); await p.waitForTimeout(300); }
    for (let i = 0; i < 14 && s.on; i++) { if (s.btns.length) await p.evaluate(() => { const b = document.querySelector('#scDlg .ch button'); if (b) b.click(); else document.getElementById('scn').click(); }); else await tap(); await p.waitForTimeout(400); s = await st(); }
    ok(!s.on, o + ' realm_core_4: the reply plays, and the scene ends');
    // two watch scenes: they play through and are marked seen
    for (const [id, setup, place, shotAt] of [
      ['plot_end_crown', "st.world.plot = Object.assign(st.world.plot || {}, { main: 'crown', cells: (st.world.plot || {}).cells || [], risen: 1, ended: 2, how: 'crushed' });", 'The Oath Vault', 5],
      ['hearth_fall', "st.world.conquest = { hearth: { day: 0, by: 'synod', faction: 'synod' }, fell: { day: st.world.day || 0, by: 'synod' } };", 'Hearthstone Priory', 6]]) {
      s = await start(id, setup);
      ok(s.on && s.place === place, o + ' ' + id + ': plays as a scene at ' + place + ' (' + s.place + ')');
      let asked = false; for (let i = 0; i < 40 && s.on; i++) { if (s.btns.length && !/^t\d$/.test(s.btns[0])) asked = true; if (i === shotAt && process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/' + id + '_' + o + '.png' }); if (s.btns.length) await p.evaluate(() => { const b = document.querySelector('#scDlg .ch button'); if (b) b.click(); else document.getElementById('scn').click(); }); else await tap(); await p.waitForTimeout(i < 3 ? 1400 : 800); s = await st(); }
      const seen = await p.evaluate(id => GAME_SHELL.state().world.moves.fired[id] !== undefined, id);
      ok(!s.on && !asked && seen, o + ' ' + id + ': asks nothing, ends, and is marked seen');
      await p.evaluate(() => { if (window.GAME_STORY_SCREENS) GAME_STORY_SCREENS.close(); });
    }
    ok(!errs.length, o + ': no page errors ' + errs.join(' | '));
    await p.close();
  }
  await b.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
