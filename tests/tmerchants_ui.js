// Traveling merchants in the browser: the place card before and after a caravan comes, the Journal, the goods, buying a unique, a wagon on the road, and two of the uniques in a real battle.
// Run: node serve.js &  then  NODE_PATH=$(npm root -g) node tmerchants_ui.js | grep -v ^PASS      (SHOTS=dir for screenshots)
const { chromium } = require('playwright');
let fails = 0; const ok = (n, c, info) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c || info === undefined ? '' : '  [' + JSON.stringify(info) + ']')); if (!c) fails++; };
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true }), errs = []; p.on('pageerror', e => errs.push(String(e)));
  const shot = n => process.env.SHOTS ? p.screenshot({ path: process.env.SHOTS + '/' + n + '.png' }) : null;
  await p.goto('http://localhost:8766/index.html'); await p.waitForFunction(() => window.GAME_CAMPAIGN && GAME_CAMPAIGN.MERCHANTS, null, { timeout: 20000 }); await p.waitForTimeout(800);
  await p.click('text=New campaign'); await p.waitForTimeout(400); await p.click('button:has-text("Begin")', { force: true }); await p.evaluate(() => window.Battle && Battle.skipScene && Battle.skipScene()); await p.waitForTimeout(1200);
  const click = async (sel, t) => { const hit = await p.evaluate(([sel, t]) => { const x = [...document.querySelectorAll(sel)].find(x => x.innerText.trim().startsWith(t) && x.offsetParent); if (x) x.click(); return !!x; }, [sel, t]); await p.waitForTimeout(500); return hit; };
  const text = s => p.evaluate(s => (document.querySelector(s) || {}).innerText || '', s);
  await click('#sh-sheet button', 'Close'); await click('#ss-sheet button', 'Onward');
  const set = (day, at) => p.evaluate(([day, at]) => { const C = GAME_CAMPAIGN, st = GAME_SHELL.state(); st.world.flags.guide_off = 1; st.world.flags.tips_off = 1; st.world.rbNext = 1e9; st.world.day = day; st.inventory.gold = 5000; st.roster.forEach(u => u.level = 20); ['harrow_farms', 'pennant_green'].forEach(k => C.discover(st, k)); st.world.location = at;
    if (!st.world.merch) st.world.merch = { seq: 1, next: 40, last: 'arcanum', sold: {}, cur: { id: 'c1', at: 'harrow_farms', style: 'arcanum', told: 26, from: 32, until: 35, uq: 'fortune_tellers_veil' } }; GAME_SHELL.render(); }, [day, at]);
  const open = async n => { await click('#sh-sheet button', 'Close'); await click('#sh-col button', 'Map'); await p.evaluate(n => document.querySelector('button.n[aria-label="' + n + '"]').click(), n); await p.waitForTimeout(500); };
  await set(28, 'pennant_green'); await click('#sh-col button', 'Journal') || await click('#sh-col button', 'Quests'); let t = await text('#sh-col'); ok('the Journal keeps the caravan and when it comes', /Lodovic's wagons/.test(t) && /in four days/.test(t), t.slice(0, 400)); await shot('merch_journal');
  await open('Harrow Farms'); t = await text('#sh-sheet'); ok('from afar, the place says who is due', /Ismay Lodovic is due here in four days/.test(t) && !/See the goods/.test(t), t.slice(0, 500));
  await set(32, 'harrow_farms'); await open('Harrow Farms'); t = await text('#sh-sheet'); ok('there, on the day, it is open', /is trading here/.test(t), t.slice(0, 500)); await shot('merch_place');
  ok('See the goods opens them', await click('#sh-sheet button', 'See the goods')); t = await text('#sh-sheet'); ok('six pieces, one kept off the table', /eyebrows/.test(t) && /Kept off the table/.test(t) && (t.match(/\d+ g\b/g) || []).length === 7, t); await shot('merch_goods');
  await p.evaluate(() => { const c = [...document.querySelectorAll('#sh-sheet .card')].find(x => /Kept off/.test(x.innerText)); c.scrollIntoView(); }); await shot('merch_unique');
  await p.evaluate(() => [...document.querySelectorAll('#sh-sheet .card')].find(x => /Kept off/.test(x.innerText)).querySelector('button').click()); await p.waitForTimeout(900); t = await text('#rare'); ok('buying the unique opens the rare find', /Fortune-Teller's Veil/.test(t), t.slice(0, 200)); await shot('merch_rare');
  await p.click('#rare button'); await p.waitForTimeout(400); t = await text('#sh-sheet'); ok('and it is off the wagon', !/Kept off/.test(t) && await p.evaluate(() => GAME_SHELL.state().inventory.items.fortune_tellers_veil_m6 === 1), t.slice(0, 200));
  await click('#sh-sheet button', 'Back'); t = await text('#sh-sheet'); ok('Back returns to the place', /Harrow Farms/.test(t), t.slice(0, 100));
  // a wagon on the road
  await p.evaluate(() => { const C = GAME_CAMPAIGN, st = GAME_SHELL.state(), rw = C.rollWander; Object.keys(C.NODES).forEach(k => C.NODES[k].region === 'human' && C.discover(st, k)); GAME_SHELL.render(); C.rollWander = (s, from, to) => { C.rollWander = rw; return s.world.wander = { kind: 'trader', region: 'crownlands', from, to, day: s.world.day, trader: C.makeTrader(s) }; }; });
  await open('Pennant Green'); await click('#sh-sheet button', 'Travel here'); await p.waitForTimeout(2500); t = await text('#sh-sheet'); ok('a wagon met on the road shows its goods', /will not be here tomorrow/.test(t) && /Move on/.test(t), t.slice(0, 400)); await shot('merch_road');
  await p.evaluate(() => { const x = [...document.querySelectorAll('#sh-sheet .card button')].find(b => /^\d+ g$/.test(b.innerText)); x && x.click(); }); await p.waitForTimeout(500); ok('...and sells them', await p.evaluate(() => GAME_SHELL.state().world.wander.trader.stock.length < 4 && GAME_SHELL.state().inventory.gold < 5000));
  await click('#sh-sheet button', 'Move on'); await p.waitForTimeout(600); ok('Move on ends it', await p.evaluate(() => !GAME_SHELL.state().world.wander && GAME_SHELL.state().world.location === 'pennant_green'));
  // two of them in a real battle
  const r = await p.evaluate(async () => { const st = GAME_SHELL.state(), S = GAME_SAVE, B = (c, gear) => ({ primary: c, name: c, level: 20, gear }), LOx = GAME_LOADOUT;
    const start = P => { window.ai = async () => {}; Battle.start({ playerBuilds: P, enemyBuilds: [B('warrior'), B('warrior')], map: 'classic_ridge', hideOverlay: true }); return units.filter(u => u.baseTeam === 'P'); };
    const u = start([B('acolyte', { Head: 'fortune_tellers_veil_m6' })])[0], out = { head: u.gear && u.gear.Head };
    applyFx(u, { haste: 2 }); applyFx(u, { slow: 2 }); out.first = u.st.slow || 0; out.haste = u.st.haste || 0; applyFx(u, { slow: 2 }); out.second = u.st.slow || 0;
    const v = start([B('scout', { Body: 'smugglers_coat_m6' })])[0], prev = v.hp; v.hp = Math.floor(v.max * 0.4); checkBloodied(v, prev); out.vanish = v.st.vanish || 0; return out; });
  ok('the Veil clears the first bad status only, and leaves the good one', r.first === 0 && r.haste > 0 && r.second > 0, r); ok('the Coat hides its wearer at half health', r.vanish > 0, r);
  ok('no page errors', !errs.length, errs.slice(0, 3)); await b.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0); })();
