// Rumor finds in the browser: the Journal card, the place card, the briefing, a won beast fight with its drop, and stripping the dead.
// Run: node serve.js &  then  NODE_PATH=$(npm root -g) node trumor_finds_ui.js | grep -v ^PASS      (SHOTS=dir for screenshots)
const { chromium } = require('playwright');
let fails = 0; const ok = (n, c, info) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c || info === undefined ? '' : '  [' + JSON.stringify(info) + ']')); if (!c) fails++; };
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true }), errs = []; p.on('pageerror', e => errs.push(String(e)));
  const shot = n => process.env.SHOTS ? p.screenshot({ path: process.env.SHOTS + '/' + n + '.png' }) : null;
  await p.goto('http://localhost:8766/index.html'); await p.waitForFunction(() => window.GAME_CAMPAIGN && GAME_CAMPAIGN.FINDS, null, { timeout: 20000 }); await p.waitForTimeout(800);
  await p.click('text=New campaign'); await p.waitForTimeout(400); await p.click('button:has-text("Begin")', { force: true }); await p.evaluate(() => window.Battle && Battle.skipScene && Battle.skipScene()); await p.waitForTimeout(1200);
  const click = async (sel, t) => { const hit = await p.evaluate(([sel, t]) => { const x = [...document.querySelectorAll(sel)].find(x => x.innerText.trim().startsWith(t) && x.offsetParent); if (x) x.click(); return !!x; }, [sel, t]); await p.waitForTimeout(500); return hit; };
  const text = s => p.evaluate(s => (document.querySelector(s) || {}).innerText || '', s);
  await click('#sh-sheet button', 'Close'); await click('#ss-sheet button', 'Onward');
  await p.evaluate(() => { const C = GAME_CAMPAIGN, st = GAME_SHELL.state(); st.world.flags.guide_off = 1; st.world.rbNext = 1e9; st.world.day = 30; st.roster.forEach(u => u.level = 8); C.discover(st, 'gallows_hill'); C.discover(st, 'thornfield');
    st.world.finds = { seq: 2, next: {}, names: [], fields: [], list: [{ id: 'f1', kind: 'beast', at: 'gallows_hill', day: 30, until: 54, map: 'gallows_hill', set: 'm_ghouls', cls: 'ghoul', name: 'The Sexton' },
      { id: 'f2', kind: 'dead', at: 'thornfield', day: 30, until: 60, map: 'muster_field', by: 'crown', on: 'syndicate' }] }; st.world.location = 'gallows_hill'; GAME_SHELL.render(); });
  await click('#sh-col button', 'Journal') || await click('#sh-col button', 'Quests'); let t = await text('#sh-col');
  ok('the Journal keeps what was heard', /The Sexton/.test(t) && /dead at Thornfield/i.test(t), t.slice(0, 300)); await shot('find_journal');
  const open = async n => { await click('#sh-col button', 'Map'); await p.evaluate(n => document.querySelector('button.n[aria-label="' + n + '"]').click(), n); await p.waitForTimeout(500); };
  await open(await p.evaluate(() => GAME_CAMPAIGN.NODES.gallows_hill.name)); t = await text('#sh-sheet'); ok('the beast has its card at the place', /The Sexton is close/.test(t) && /Hunt it/.test(t), t.slice(0, 400)); await shot('find_beast');
  await click('#sh-sheet button', 'Hunt it'); t = await text('#sh-sheet'); ok('the briefing names the target', /Defeat The Sexton/.test(t), t.slice(0, 300)); await shot('find_brief');
  await p.evaluate(() => { window.ai = async () => {}; }); await click('#sh-sheet button', 'Start battle'); await click('#acts button', 'Begin battle'); await p.waitForTimeout(3000);
  const foe = await p.evaluate(() => { const u = units.filter(u => u.baseTeam === 'E' && !u.obj); const r = u.map(x => x.n); u.forEach(x => { x.hp = 0; }); checkEnd(); return r; }); ok('The Sexton leads the pack in battle', foe[0] === 'The Sexton' && foe.length >= 2, foe);
  await p.waitForTimeout(3600); await shot('find_won'); await click('#vic button', 'Continue'); await p.waitForTimeout(600);
  let s = await p.evaluate(() => { const st = GAME_SHELL.state(); return { left: st.world.finds.list.map(f => f.id), next: st.world.finds.next.beast }; }); ok('a win ends the hunt', s.left.join() === 'f2' && s.next > 30, s);
  await p.evaluate(() => { const st = GAME_SHELL.state(); st.world.wander = null; st.world.location = 'thornfield'; GAME_SHELL.render(); }); await click('#sh-sheet button', 'Close'); await open('Thornfield');
  t = await text('#sh-sheet'); ok('the field offers both choices', /Lay them to rest/.test(t) && /Strip the dead/.test(t), t.slice(0, 400)); await shot('find_dead');
  await click('#sh-sheet button', 'Strip the dead'); t = await text('#sh-sheet'); ok('stripping them shows the gold', /\+\d+ gold/.test(t), t.slice(0, 300));
  await click('#sh-sheet button', 'Continue');
  await p.evaluate(() => { const C = GAME_CAMPAIGN, st = GAME_SHELL.state(), inn = Object.keys(C.NODES).find(k => C.hasTavern(k) && C.NODES[k].region === 'human' && C.NODES[k].type === 'town'), inn2 = Object.keys(C.NODES[inn].links).find(k => !C.NODES[k].hidden);
    window.__inn = C.NODES[inn].name; C.discover(st, inn); st.inventory.gold = 500; st.world.location = inn; const base = { at: inn, day: 30, until: st.world.day + 60, map: 'muster_field', set: 'bandits' };
    st.world.finds.list = [Object.assign({ id: 'f8', kind: 'cart', by: 'crown', bait: 0 }, base), Object.assign({ id: 'f9', kind: 'map', stops: [inn, inn2, 'gallows_hill'], step: 0, rivals: 1 }, base)]; GAME_SHELL.render(); });
  const inn = await p.evaluate(() => window.__inn); await open(inn); t = await text('#sh-sheet'); ok('the cart has three choices and the map points at the tavern', /Rob the cart/.test(t) && /Offer to guard it/.test(t) && /Warn the captain/.test(t) && /Sit down for a cup/.test(t), t.slice(0, 500));
  await p.evaluate(() => { const c = [...document.querySelectorAll('#sh-sheet .card')].find(x => /Rob the cart/.test(x.innerText)); if (c) c.scrollIntoView(); }); await shot('find_cart');
  await click('#sh-sheet button', 'Rob the cart'); t = await text('#sh-sheet'); ok('robbing opens the briefing, with one guard fewer than the party', /Enemies: [A-Z]\w+ Lv 5, [A-Z]\w+ Lv 5\n/.test(t) && /Start battle/.test(t), t.slice(180)); await click('#sh-sheet button', 'Close');
  await p.evaluate(() => { localStorage.setItem('coc_text', '3'); }); await open(inn); await click('#sh-sheet button', 'Sit down for a cup'); const cup = await p.evaluate(() => (document.querySelector('#tk') || {}).dataset ? document.querySelector('#tk').dataset.all || document.querySelector('#tk').innerText : ''); ok('a cup there gives the next piece', /scrap in your hand/.test(cup) && /two pieces/.test(cup), cup.slice(0, 500));
  ok('no page errors', !errs.length, errs); await b.close(); console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0); })();
