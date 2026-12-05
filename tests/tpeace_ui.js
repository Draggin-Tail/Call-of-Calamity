// The peace chain on screen: Agathe, a seat's scene with its stakes lines, a fight from a scene, the journal.
// Serve the game folder on 8766 first (node serve.js &), then: NODE_PATH=$(npm root -g) node tpeace_ui.js
const { chromium } = require('playwright');
let fails = 0; const ok = (c, n, info) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c || !info ? '' : '  [' + info + ']')); if (!c) fails++; };
const shot = (p, n) => process.env.SHOTS ? p.screenshot({ path: process.env.SHOTS + '/' + n + '.png' }) : null;
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 390, height: 844 } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(process.env.GAME_URL || 'http://localhost:8766/index.html'); await p.waitForTimeout(3000);
  await p.evaluate(() => {
    const C = GAME_CAMPAIGN, S = GAME_SAVE, st = C.newGame({ race: 'human', name: 'T' });
    Object.assign(st.world.flags, { opening: 1, guide_off: 1, g_orders_broken_banner: 1 }); st.inventory.gold = 5000; st.world.day = 5; st.world.rbNext = 1e9; C.relState(st).next = 1e9;
    S.joinRank(st, 'broken_banner', { force: true }); while (S.getRank(st, 'broken_banner').rank < 3) S.promote(st, 'broken_banner', { force: true });
    C.rollWander = () => null; C.attackTick = () => {}; C.clearAlerts(st);
    // only the chain's scenes, so nothing else jumps in front
    C.MOVES.splice(0, C.MOVES.length, ...C.MOVES.filter(m => m.id.startsWith('peace_')));
    st.world.location = 'whitestone_abbey'; C.discover(st, 'whitestone_abbey'); GAME_SHELL._set(st); GAME_SHELL.render();
  });
  const text = () => p.evaluate(() => [...document.querySelectorAll('#ss-sheet, #sh-sheet.on, .scn, #scene')].map(e => e.innerText).join(' | ').replace(/\n+/g, ' | '));
  const press = re => p.evaluate(s => { const x = [...document.querySelectorAll('button')].filter(x => x.offsetParent && new RegExp(s).test(x.innerText)).pop(); if (x) x.click(); return !!x; }, re);
  // play a scene at a place, through any staged intro, until the wanted button shows
  const open = async (id, want) => {
    await p.evaluate(id => { const C = GAME_CAMPAIGN, st = GAME_SHELL.state(), m = C.MOVES.find(x => x.id === id); st.world.location = m.at; C.discover(st, m.at); if (st.world.moves) st.world.moves.pending = null; GAME_STORY_SCREENS.close(); C.startMove(st, id); GAME_STORY_SCREENS.open(); }, id);
    for (let i = 0; i < 30; i++) { await p.waitForTimeout(250); const t = await text(); if (new RegExp(want).test(t)) return t; await p.evaluate(() => window.Battle && Battle.skipScene && Battle.skipScene()); }
    return text();
  };
  let t = await open('peace_start', 'Tell me who');
  ok(/Tell me who/.test(t) && /Mother Agathe/i.test(t), 'Agathe asks', t.slice(0, 400)); await shot(p, '1_agathe');
  ok(/Every seat will want something/.test(t), 'with a stakes line');
  await press('Tell me who'); await p.waitForTimeout(700);
  ok(await p.evaluate(() => GAME_CAMPAIGN.peaceOpen(GAME_SHELL.state())), 'the chain begins');
  t = await open('peace_lords_1', 'Promise them an escort'); ok(/Shame them/.test(t) && /Marshal/i.test(t), 'Voss shows the empty chairs', t.slice(0, 400)); await shot(p, '2_voss');
  await press('Promise them an escort'); await p.waitForTimeout(600);
  await p.evaluate(() => { GAME_SHELL.state().world.flags.pc_s1 = 'gain'; });
  t = await open('peace_syndicate_2', 'Expose the factor'); ok(/Dov/i.test(t) && !/\bdov\b.*:/.test(t), 'Dov speaks by name', t.slice(0, 400)); await shot(p, '3_dov');
  ok(await p.evaluate(() => [...document.querySelectorAll('#ss-sheet .who.wp')].some(e => /Dov Quill/i.test(e.innerText))), 'with his portrait');
  await press('Expose the factor'); await p.waitForTimeout(1500);
  t = await text(); ok(await p.evaluate(() => (GAME_SHELL.state().world.wander || {}).enc && GAME_SHELL.state().world.wander.enc.peace === 'factor'), 'exposing the factor sets up its fight'); await shot(p, '4_after_expose');
  ok(/Fight/.test(t) || /spoilers on the quay/i.test(t), 'and the screen offers it', t.slice(0, 600));
  await p.evaluate(() => { GAME_STORY_SCREENS.close(); GAME_SHELL.state().world.wander = null; GAME_SHELL.render(); });
  await p.evaluate(() => { const st = GAME_SHELL.state(); if (st.world.moves) st.world.moves.pending = null; GAME_SHELL.openJournal('leads'); });
  await p.waitForTimeout(700);
  t = await p.evaluate(() => document.querySelector('#sh-col').innerText.replace(/\n+/g, ' | ')); ok(/The peace: The Lords/i.test(t), 'the journal lists the seats', t.slice(0, 900)); await shot(p, '5_journal');
  // ---- phase 3: a new seat, a clash, the spoiler, the bell ----
  await p.evaluate(() => { const C = GAME_CAMPAIGN, st = GAME_SHELL.state(); st.world.flags.pc_y1 = 'quiet'; st.world.day = 5; });
  t = await open('peace_synod_2', 'Give her one night'); ok(/Warden Vell/i.test(t) && /Take the book now/.test(t), 'Vell in the hedge-mage\'s kitchen', t.slice(0, 400)); await shot(p, '6_vell');
  await p.evaluate(() => { const C = GAME_CAMPAIGN, st = GAME_SHELL.state(); st.world.moves.pending = null; GAME_STORY_SCREENS.close(); C.peaceSwear(st, 'syndicate', 'price'); ['pc_h1', 'pc_h2c', 'pc_h2s', 'pc_h3'].forEach(k => st.world.flags[k] = 'x'); });
  t = await open('peace_clash_debts_hearthwatch', 'Look for a third way'); ok(/Keep faith with the Syndicate/.test(t) && /They will remember/.test(t), 'the clash and its stakes', t.slice(0, 500)); await shot(p, '7_clash');
  await press('Look for a third way'); await p.waitForTimeout(500);
  await p.evaluate(() => { const C = GAME_CAMPAIGN, st = GAME_SHELL.state(); st.world.moves.pending = null; GAME_STORY_SCREENS.close(); st.world.peace.clash.debts.how = 'third'; C.peaceSwear(st, 'lords', 'price'); });
  const sp = await p.evaluate(() => { const s = GAME_SHELL.state().world.peace.spoil, o = { crown: 'calloway', syndicate: 'brask', synod: 'hesketh', broken_banner: 'greaves' }[s.f]; return { id: 'peace_spoil_' + o + '_' + s.victim + '_' + s.n, o }; });
  t = await open(sp.id, 'Take them, and the proof'); ok(new RegExp(sp.o, 'i').test(t) && /there is war/.test(t), 'the spoiler stands there', t.slice(0, 500)); await shot(p, '8_spoiler');
  await p.evaluate(() => { const C = GAME_CAMPAIGN, st = GAME_SHELL.state(); st.world.moves.pending = null; GAME_STORY_SCREENS.close(); st.world.peace.spoil.stage = 'done'; C.peaceSwear(st, 'synod', 'price'); C.peaceSwear(st, 'hearthwatch', 'price'); const r = C.relState(st); r.wars = {}; r.pending = null; GAME_SHELL.openJournal('leads'); });
  await p.waitForTimeout(500); t = await p.evaluate(() => document.querySelector('#sh-col').innerText.replace(/\n+/g, ' | ')); ok(/The peace: the bell/i.test(t), 'the journal points to the bell', t.slice(0, 700)); await shot(p, '9_leads');
  t = await open('peace_bell', 'Ring the bell'); ok(/Mother Agathe/i.test(t), 'Agathe under the bell', t.slice(0, 400)); await shot(p, '10_bell');
  await press('Ring the bell'); await p.waitForTimeout(700);
  ok(await p.evaluate(() => GAME_CAMPAIGN.moot(GAME_SHELL.state()).by === 'peace'), 'the Moot is called');
  await p.evaluate(() => { GAME_STORY_SCREENS.close(); GAME_SHELL.openJournal('moot'); }); await p.waitForTimeout(600); await shot(p, '11_moot');
  ok(!errs.length, 'no page errors', errs.join(' | '));
  console.log(fails ? fails + ' FAILED' : 'ALL PASS'); await b.close(); process.exit(fails ? 1 : 0);
})();
