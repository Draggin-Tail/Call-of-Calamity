// Browser check: the title menu's "Meet the classes" screen. Every class a player can take has a text and a man's and a woman's portrait; no text uses a number.
// Serves the game folder itself on 8766 (GAME_DIR to override). Run: cd tests && NODE_PATH=$(npm root -g) node tmeet_classes.js
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const root = process.env.GAME_DIR || path.join(__dirname, '..', 'game'), T = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(8766);
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 390, height: 780 } }), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/index.html'); await p.waitForTimeout(3000);
  const press = async t => { await p.locator('#sh-col button', { hasText: t }).first().click(); await p.waitForTimeout(250); };
  const bad = await p.evaluate(() => { const D = GAME_DATA, want = Object.keys(D.classes).filter(id => D.classes[id].selectable && !D.classes[id].comrade), out = [];
    want.forEach(id => { if (!D.meet[id]) out.push(id + ' has no text'); }); Object.keys(D.meet).forEach(id => { if (!want.includes(id)) out.push(id + ' is not a player class'); });
    for (const id in D.meet) { const t = D.meet[id].join(' '), m = t.match(/\d|\b(one|two|three|four|five|six|seven|eight|nine|ten|twice|thrice|double|half|hundred|thousand|second|third|he|she|his|her)\b/i); if (m) out.push(id + ': "' + m[0] + '"'); if (!t.includes('the ' + D.classes[id].name) && !t.includes('The ' + D.classes[id].name)) out.push(id + ' never says its name'); } return out; });
  ok(!bad.length, 'every player class has a text without numbers' + (bad.length ? ': ' + bad.join('; ') : ''));
  await press(/^Meet the classes$/);
  await p.waitForTimeout(800); await p.screenshot({ path: path.join(os.tmpdir(), 'tmeet_list.png') });
  const list = await p.evaluate(async () => { const c = [...document.querySelectorAll('.mt-c')]; const im = [...document.querySelectorAll('.mt-c img')]; await Promise.all(im.map(i => i.decode().catch(() => 0)));
    return { n: c.length, want: Object.keys(GAME_DATA.meet).length, broken: im.filter(i => !i.naturalWidth).map(i => i.alt), same: c.filter(x => { const [a, z] = x.querySelectorAll('img'); return !z || a.src === z.src; }).map(x => x.dataset.class) }; });
  ok(list.n === list.want, 'the list shows every class'); ok(!list.broken.length && !list.same.length, 'each has two different portraits that load ' + list.broken.concat(list.same).join());
  await p.evaluate(() => { document.querySelector('#sh-col .sh-main').scrollTop = 500; }); await p.locator('.mt-c[data-class=alchemist]').click(); await p.waitForTimeout(400);
  ok(await p.evaluate(() => /Meet the Alchemist/.test(document.getElementById('sh-col').innerText) && document.querySelectorAll('.mt-big img').length === 2), 'a class opens with its title and both portraits');
  await p.screenshot({ path: path.join(os.tmpdir(), 'tmeet_class.png') });
  await p.locator('.mt-nav button').last().click(); await p.waitForTimeout(200);
  ok(await p.evaluate(() => document.querySelector('[data-meet]').dataset.meet !== 'alchemist'), 'Next opens another class');
  await press(/^Back$/); ok(await p.evaluate(() => document.querySelector('#sh-col .sh-main').scrollTop > 100), 'Back keeps the place in the list');
  await press(/^Back$/); ok(await p.locator('#sh-col button', { hasText: /^New campaign$/ }).count() === 1, 'Back again returns to the title menu');
  ok(!errs.length, 'no page errors ' + errs.join(' | '));
  await b.close(); srv.close(); process.exit(fails ? 1 : 0);
})();
