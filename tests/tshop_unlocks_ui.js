// The shopkeeper's job in the browser: the place card, the offer in the shop, the briefing, a won fight, the better goods, and every job's first turns on its board.
// Run: node serve.js &  then  NODE_PATH=$(npm root -g) node tshop_unlocks_ui.js | grep -v ^PASS      (SHOTS=dir for screenshots)
const { chromium } = require('playwright');
let fails = 0; const ok = (n, c, info) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c || info === undefined ? '' : '  [' + JSON.stringify(info) + ']')); if (!c) fails++; };
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true }), errs = []; p.on('pageerror', e => errs.push(String(e)));
  const shot = n => process.env.SHOTS ? p.screenshot({ path: process.env.SHOTS + '/' + n + '.png' }) : null;
  await p.goto('http://localhost:8766/index.html'); await p.waitForFunction(() => window.GAME_CAMPAIGN && GAME_CAMPAIGN.SHOPS, null, { timeout: 20000 }); await p.waitForTimeout(800);
  await p.click('text=New campaign'); await p.waitForTimeout(400); await p.click('button:has-text("Begin")', { force: true }); await p.evaluate(() => window.Battle && Battle.skipScene && Battle.skipScene()); await p.waitForTimeout(1200);
  const click = async (sel, t) => { const hit = await p.evaluate(([sel, t]) => { const x = [...document.querySelectorAll(sel)].find(x => x.innerText.trim().startsWith(t) && x.offsetParent); if (x) x.click(); return !!x; }, [sel, t]); await p.waitForTimeout(500); return hit; };
  const text = s => p.evaluate(s => (document.querySelector(s) || {}).innerText || '', s);
  await click('#sh-sheet button', 'Close'); await click('#ss-sheet button', 'Onward');
  await p.evaluate(() => { const C = GAME_CAMPAIGN, st = GAME_SHELL.state(); st.world.flags.guide_off = 1; st.world.rbNext = 1e9; st.world.day = 20; st.inventory.gold = 500; st.roster.forEach(u => { u.level = 15; u.xp = GAME_LOADOUT.xpForLevel(15); }); C.discover(st, 'harrow_farms'); st.world.location = 'harrow_farms'; GAME_SHELL.render(); });
  const place = async () => { await click('#sh-sheet button', 'Close'); await p.evaluate(() => document.querySelector('button.n[aria-label="Harrow Farms"]').click()); await p.waitForTimeout(500); };
  await place(); let t = await text('#sh-sheet'); ok('the place says there is work', /Shops here: wands and staves\. The shopkeeper has work for you\./.test(t), t.slice(0, 500));
  await click('#sh-sheet button', 'Shop'); t = await text('#sh-sheet'); ok('the shop offers the job and says what it opens', /Better goods:/.test(t) && /every arcanum, wand, robe and accessory shop of the Royalist Crown sells the next tier/.test(t), t.slice(0, 600)); await shot('job_offer');
  ok('only wands and staves on the shelf', await p.evaluate(() => GAME_CAMPAIGN.nodeServices(GAME_SHELL.state(), 'harrow_farms').shop.stock.every(i => ['wand', 'staff'].includes(GAME_DATA.gear[i].weapon.family))) && /Wands and staves\./.test(t));
  await click('#sh-sheet button', 'Take the job'); t = await text('#sh-sheet'); ok('it opens a briefing', /Start battle/.test(t), t.slice(0, 300)); await shot('job_brief');
  await p.evaluate(() => { window.ai = async () => {}; }); await click('#sh-sheet button', 'Start battle'); await click('#acts button', 'Begin battle'); await p.waitForTimeout(2500); await shot('job_battle');
  ok('three foes against three', await p.evaluate(() => units.filter(u => u.baseTeam === 'E' && !u.obj).length) === 3);
  // the rules' ending is covered in tshop_unlocks.js; here the result is handed in
  await p.evaluate(() => { const C = GAME_CAMPAIGN, st = GAME_SHELL.state(); window.__r = C.applyEncounterResult(st, 'shop_job', null, { won: true, kills: [], unitStats: {}, factionKills: {}, turns: 3 }); });
  ok('a win opens the next tier', await p.evaluate(() => GAME_CAMPAIGN.shopLevel(GAME_SHELL.state(), 'harrow_farms', 'arcanum')) === 3);
  // every job on its board, with the foes' AI at work for some turns
  const r = await p.evaluate(() => { const C = GAME_CAMPAIGN, J = GAME_FAVOR_JOBS, S = GAME_SAVE, st = GAME_SHELL.state(), out = []; window.ai = async () => {};
    for (const j of Object.values(C.SHOPS.jobs).flat()) { try { const b = J.build(Object.assign({}, j, { map: j.map || 'classic_ridge' }), 15, null, 3); Battle.start({ map: b.map, playerBuilds: st.roster.slice(0, 3).map(u => S.toBuild(u)), enemyBuilds: b.enemyBuilds.slice(0, 3), objective: b.objective, extras: b.extras, positions: b.positions, hideOverlay: true });
      const g = units.filter(u => u.baseTeam === 'E').length; if (!g || over) out.push([j.id, g, over]); } catch (e) { out.push([j.id, String(e)]); } } return out; });
  ok('all eighteen jobs start', !r.length, r); ok('no page errors', !errs.length, errs.slice(0, 3)); await b.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0); })();
