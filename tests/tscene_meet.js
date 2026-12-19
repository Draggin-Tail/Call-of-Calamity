// First meetings and try-out offers (design/cinematics.md, phase 5b). A first meeting plays by itself the first time you arrive where a major
// character lives: lines spoken on the board by the right people, no question asked, and when it ends the beat is marked seen and the figure
// learned. A try-out offer plays where the try-out is open, asks "take it / not yet", and taking it starts the try-out. Portrait and landscape.
// Run: node serve.js &  then  NODE_PATH=$(npm root -g) node tscene_meet.js   (SHOTS=dir saves a picture of each scene)
const { chromium } = require('playwright');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const MEET = [['meet_crown_keep', 'crown_keep', 'Crown Keep', ['voss', 'harrow']], ['meet_gildhaven', 'river_cities', 'Gildhaven', ['crane']],
  ['meet_voldun', 'voldun', 'Vol\'Dun', ['ilvane', 'thorne', 'hedda']], ['meet_outlaws_rest', 'outlaws_rest', 'Outlaw\'s Rest', ['old_standard', 'wil']],
  ['meet_whitestone', 'whitestone_abbey', 'Whitestone Abbey', ['agathe']], ['meet_millstream', 'millstream', 'Millstream', ['corisande']],
  ['meet_aldermere', 'aldermere_hold', 'Aldermere Hold', ['osric']], ['meet_hask', 'crown_keep', 'Crown Keep', ['hask']]];
(async () => { const b = await chromium.launch();
  for (const [w, h, o] of [[390, 664, 'portrait'], [780, 350, 'landscape']]) {
    const p = await b.newPage({ viewport: { width: w, height: h }, hasTouch: true }); await p.addInitScript(()=>{try{localStorage.setItem('coc_text','3')}catch(e){}}); /* Instant text: these tests step through the flow; typing has its own test (tscene_typing) */ const errs = []; p.on('pageerror', e => errs.push(String(e)));
    await p.goto('http://localhost:8766/index.html'); await p.waitForTimeout(2500);
    await p.click('text=New campaign'); await p.waitForTimeout(400); await p.click('button:has-text("Begin")', { force: true }); await p.waitForTimeout(600);
    await p.evaluate(() => Battle.skipScene()); await p.waitForTimeout(600);
    const st = () => p.evaluate(() => { const s = Battle.sceneState(), d = document.getElementById('scDlg'); return { on: !!s, s, dlg: d && d.classList.contains('on') ? d.textContent : '', place: (document.querySelector('#scn .pl i') || {}).textContent || '',
      btns: [...document.querySelectorAll('#scDlg .ch button')].map(x => x.dataset.c), shell: document.getElementById('shell').classList.contains('on'), toast: ((document.getElementById('sh-toast') || document.getElementById('ss-toast')) || {}).textContent || '' }; });
    const tap = () => p.evaluate(() => document.getElementById('scn').click());
    const quiet = () => p.evaluate(() => { if (Battle.sceneState()) Battle.skipScene(); if (window.GAME_STORY_SCREENS) GAME_STORY_SCREENS.close(); });
    for (const [id, at, place, speakers] of MEET) {
      await quiet(); await p.waitForTimeout(400);
      await p.evaluate(([id, at]) => { const C = GAME_CAMPAIGN, st = GAME_SHELL.state(), M = st.world.moves; st.world.flags.guide_off = 1; st.world.location = at; st.world.wander = null;
        M.pending = null; delete M.fired[id]; delete M.crossed[id];
        if (id === 'meet_hask') { M.pending = id; } else C.checkMoves(st, at); GAME_STORY_SCREENS.tick(); }, [id, at]);
      await p.waitForTimeout(700); let s = await st();
      ok(s.on && s.place === place, o + ' ' + id + ': plays as a scene at ' + place + ' (' + s.place + ')');
      if (!s.on) continue;
      const spoke = new Set(), isTalk = b => b.length && /^t\d$/.test(b[0]); let asked = false, shot = false, talks = 0;   // the leader's talk choices (t0...) are answered; they are not the beat asking
      for (let i = 0; i < 60 && s.on; i++) { if (s.s && s.s.speaker) spoke.add(s.s.speaker); if (s.btns.length && !isTalk(s.btns)) asked = true;
        if (i === 6 && process.env.SHOTS && !shot) { shot = true; await p.screenshot({ path: process.env.SHOTS + '/' + id + '_' + o + '.png' }); }
        if (isTalk(s.btns)) { talks++; await p.evaluate(() => document.querySelectorAll('#scDlg .ch button')[2].click()); } else await tap(); await p.waitForTimeout(i < 3 ? 1400 : 800); s = await st(); }
      ok(talks >= 1, o + ' ' + id + ': the leader gets a word, by the player\'s choice (' + talks + ')');
      ok(speakers.every(x => spoke.has(x)), o + ' ' + id + ': ' + speakers.join(', ') + ' speak on the board (' + [...spoke].join(',') + ')');
      ok(!asked && !s.on, o + ' ' + id + ': nothing is asked, and the scene ends');
      const seen = await p.evaluate(id => GAME_SHELL.state().world.moves.fired[id] !== undefined, id);
      ok(seen, o + ' ' + id + ': marked seen when it ends');
    }
    // the Crown try-out: Rivermeet's sergeant asks, take it starts the job
    await quiet(); await p.waitForTimeout(400);
    await p.evaluate(() => { const C = GAME_CAMPAIGN, S = GAME_SAVE, st = GAME_SHELL.state(), M = st.world.moves; M.pending = null; C.MEETINGS.meet.forEach(id => { M.fired[id] = -1; });
      st.world.day = Math.max(1, st.world.day || 0); S.changeStanding(st, 'crown', 300); st.world.location = 'rivermeet'; C.checkMoves(st, 'rivermeet'); GAME_STORY_SCREENS.tick(); });
    await p.waitForTimeout(700); let s = await st();
    ok(s.on && s.place === 'Rivermeet', o + ' offer_crown: plays at Rivermeet (' + s.place + ')');
    for (let i = 0; i < 40 && s.on && !(s.btns.length && !/^t\d$/.test(s.btns[0])); i++) { if (s.btns.length) await p.evaluate(() => document.querySelectorAll('#scDlg .ch button')[0].click()); else await tap(); await p.waitForTimeout(i < 3 ? 1400 : 800); s = await st(); }
    ok(s.btns.join() === 'take,later' && s.s.speaker === 'rivermeet_sergeant', o + ' offer_crown: the sergeant asks, take it or not yet (' + s.btns.join('/') + ')');
    if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/offer_crown_' + o + '.png' });
    if (s.btns.length) { await p.evaluate(() => document.querySelector('#scDlg .ch button[data-c="take"]').click()); await p.waitForTimeout(300); s = await st();
      for (let i = 0; i < 8 && s.on; i++) { await tap(); await p.waitForTimeout(400); s = await st(); } }
    const job = await p.evaluate(() => !!GAME_CAMPAIGN.jobsOf(GAME_SHELL.state()).crown_tryout);
    ok(!s.on && job, o + ' offer_crown: taking it starts the try-out');
    ok(!errs.length, o + ': no page errors ' + errs.join(' | '));
    await p.close();
  }
  await b.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
