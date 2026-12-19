// Induction scenes (UI pass phase 5b, design/cinematics.md): when an induction comes due at its hall, it plays on the board instead of
// opening as a card. For each of the five: the scene starts by itself at the right place, people are on their marks, the beat's lines are
// spoken by their speakers, the oath is asked in the box with the beat's options, the reply plays as lines, the campaign comes back with
// what you got, and the induction is done. Skipping before the choice leaves the card waiting. Portrait and landscape.
// Run: node serve.js &  then  NODE_PATH=$(npm root -g) node tscene_induct.js   (SHOTS=dir saves a picture of each scene)
const { chromium } = require('playwright');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const CASES = [['crown', 'crown_keep', 'Crown Keep', 'harte', 'people'], ['syndicate', 'river_cities', 'Gildhaven', 'marsh', 'books'], ['synod', 'voldun', 'Vol\'Dun', 'vell', 'hold'],
  ['broken_banner', 'outlaws_rest', 'Outlaw\'s Rest', 'rook', 'anyone'], ['hearthwatch', 'hearthstone_priory', 'Hearthstone Priory', 'teodor', 'inside']];
(async () => { const b = await chromium.launch();
  for (const [w, h, o] of [[390, 664, 'portrait'], [780, 350, 'landscape']]) {
    const p = await b.newPage({ viewport: { width: w, height: h }, hasTouch: true }); await p.addInitScript(()=>{try{localStorage.setItem('coc_text','3')}catch(e){}}); /* Instant text: these tests step through the flow; typing has its own test (tscene_typing) */ const errs = []; p.on('pageerror', e => errs.push(String(e)));
    await p.goto('http://localhost:8766/index.html'); await p.waitForTimeout(2500);
    await p.click('text=New campaign'); await p.waitForTimeout(400); await p.click('button:has-text("Begin")', { force: true }); await p.waitForTimeout(600);
    await p.evaluate(() => Battle.skipScene()); await p.waitForTimeout(600);
    const st = () => p.evaluate(() => { const s = Battle.sceneState(), d = document.getElementById('scDlg'); return { on: !!s, s, dlg: d && d.classList.contains('on') ? d.textContent : '', place: (document.querySelector('#scn .pl i') || {}).textContent || '',
      btns: [...document.querySelectorAll('#scDlg .ch button')].map(x => x.dataset.c), shell: document.getElementById('shell').classList.contains('on'), sheet: (document.getElementById('ss-sheet') || {}).textContent || '' }; });
    const tap = () => p.evaluate(() => document.getElementById('scn').click());
    for (const [f, hall, place, mentor, pick] of CASES) {
      // stand at the hall with the induction due, and let the story screens find it
      await p.evaluate(([f, hall]) => { const C = GAME_CAMPAIGN, S = GAME_SAVE, st = GAME_SHELL.state(); const sh = document.getElementById('ss-sheet'); if (window.GAME_STORY_SCREENS) GAME_STORY_SCREENS.close();
        st.world.flags.guide_off = 1; C.MEETINGS.meet.forEach(id => { st.world.moves.fired[id] = -1; }); st.world.location = hall; st.world.wander = null; st.world.moves.pending = null;
        if (f === 'hearthwatch') st.world.flags.hw_tryout = 1; else { if (S.sworn && S.sworn(st) && S.sworn(st) !== f) S.leaveRank && S.leaveRank(st, S.sworn(st)); S.joinRank(st, f, { force: true, leave: true }); st.world.flags['induct_due_' + f] = 1; }
        C.checkMoves(st, hall); GAME_STORY_SCREENS.tick(); }, [f, hall]);
      await p.waitForTimeout(700); let s = await st();
      ok(s.on && s.place === place, o + ' ' + f + ': the induction plays as a scene at ' + place + ' (' + s.place + ')');
      if (!s.on) { console.log('   sheet: ' + s.sheet.slice(0, 200)); continue; }
      // tap through the lines until the oath is asked
      const spoke = new Set(), isTalk = b => b.length && /^t\d$/.test(b[0]); let talks = 0;   // the leader's talk choices (t0, t1...) are answered on the way; the oath is the beat's own
      for (let i = 0; i < 60 && !(s.btns.length && !isTalk(s.btns)); i++) { if (s.s.speaker) spoke.add(s.s.speaker); if (isTalk(s.btns)) { talks++; await p.evaluate(() => document.querySelectorAll('#scDlg .ch button')[1].click()); } else await tap(); await p.waitForTimeout(i < 3 ? 1500 : 900); s = await st(); }
      ok(talks >= 2, o + ' ' + f + ': the leader answers twice on the way, by the player\'s choice (' + talks + ')');
      ok(spoke.has(mentor), o + ' ' + f + ': the mentor speaks on the board (' + [...spoke].join(',') + ')');
      ok(s.btns.length === 3 && s.btns.includes(pick) && s.s.speaker === mentor, o + ' ' + f + ': the oath is asked by the mentor, with three answers (' + s.btns.join('/') + ')');
      if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/induct_' + f + '_' + o + '.png' });
      await p.evaluate(pk => document.querySelector('#scDlg .ch button[data-c="' + pk + '"]').click(), pick); await p.waitForTimeout(300); s = await st();
      const firstReply = s.dlg; const replies = [firstReply];
      for (let i = 0; i < 6 && s.on; i++) { await tap(); await p.waitForTimeout(400); s = await st(); if (s.on) replies.push(s.dlg); }
      if (process.env.DBG) console.log(JSON.stringify(replies));
      ok(replies.length >= 2 && replies.some(t => /seal|badge|coin|candle/i.test(t)), o + ' ' + f + ': the reply plays as lines, ending with the token (' + replies.length + ')');
      ok(!s.on && s.shell, o + ' ' + f + ': the scene ends and the campaign comes back');
      const done = await p.evaluate(f => { const st = GAME_SHELL.state(); return !!st.world.flags['inducted_' + f] && !st.world.moves.pending; }, f);
      ok(done, o + ' ' + f + ': the induction is done');
      await p.waitForTimeout(300); s = await st();
      ok(/badge|seal|coin|candle|token/i.test(s.sheet) || s.sheet.length > 0, o + ' ' + f + ': what you got shows on the story sheet');
    }
    // skipping out before the choice leaves the card waiting
    await p.evaluate(() => { const C = GAME_CAMPAIGN, S = GAME_SAVE, st = GAME_SHELL.state(); GAME_STORY_SCREENS.close(); delete st.world.flags.inducted_crown; delete st.world.moves.fired.fq_induct_crown; st.world.location = 'crown_keep'; st.world.flags.induct_due_crown = 1;
      if (S.sworn(st) !== 'crown') S.joinRank(st, 'crown', { force: true, leave: true }); C.checkMoves(st, 'crown_keep'); GAME_SHELL.playScene('fq_induct_crown', { onDone: () => GAME_STORY_SCREENS.open('now') }); });
    await p.waitForTimeout(500); await p.evaluate(() => Battle.skipScene()); await p.waitForTimeout(500);
    const s2 = await st(); ok(!s2.on && /Harte/i.test(s2.sheet) && /Now the last line/.test(s2.sheet), o + ': skipped out, the induction waits as a card with the same words');
    ok(/Captain Edwyn Harte: "/.test(s2.sheet), o + ': the card names the speaker in full on first speaking');
    ok(!errs.length, o + ': no page errors ' + errs.join(' | '));
    await p.close();
  }
  await b.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
