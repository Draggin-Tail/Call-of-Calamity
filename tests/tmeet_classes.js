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
  const kinds = await p.evaluate(() => { const D = GAME_DATA, out = [];
    for (const id in D.meet) { const k = D.meetKind[id]; if (!k || !k[1]) { out.push(id + ' has none'); continue; } if (/\d|\b(one|two|three|once|twice|half|double|he|she|his|her)\b/i.test(k.join(' '))) out.push(id + ' uses a number or he/she');
      const tags = D.classes[id].ab.map(a => D.abilities[a].tags || []), n = t => tags.filter(x => x.includes(t)).length, phys = n('physical'), mag = n('magic'), want = !phys ? 'Magic' : mag < 4 ? 'Physical' : 'Hybrid';
      if (!k[0].startsWith(want)) out.push(id + ': "' + k[0] + '" but its skills say ' + want + ' (' + phys + ' physical, ' + mag + ' magic)'); } return out; });
  ok(!kinds.length, 'every class says what it fights with, as its skills do' + (kinds.length ? ': ' + kinds.join('; ') : ''));
  await press(/^Meet the classes$/);
  await p.waitForTimeout(800); await p.screenshot({ path: path.join(os.tmpdir(), 'tmeet_list.png') });
  const list = await p.evaluate(async () => { const c = [...document.querySelectorAll('.mt-d')], im = [...document.querySelectorAll('.mt-d img')]; await Promise.all(im.map(i => i.decode().catch(() => 0)));
    return { n: c.length, want: Object.keys(GAME_DATA.meet).length, open: c.filter(x => x.open).length, broken: im.filter(i => !i.naturalWidth).map(i => i.alt), same: c.filter(x => { const [a, z] = x.querySelectorAll('.mt-big img'); return !z || a.src === z.src; }).map(x => x.dataset.class) }; });
  ok(list.n === list.want && list.open === 0, 'every class has its own drop-down, all closed at first'); ok(!list.broken.length && !list.same.length, 'each has two different portraits that load ' + list.broken.concat(list.same).join());
  const row = id => p.locator('.mt-d[data-class=' + id + ']'), shown = id => row(id).locator('.mt-body').isVisible();
  ok(!await shown('alchemist'), 'a closed class hides its text');
  await row('alchemist').locator('summary').click(); await p.waitForTimeout(300);
  ok(await shown('alchemist') && !await shown('bard') && await row('alchemist').locator('.mt-big img').count() === 2, 'a tap opens that class only, with both portraits');
  ok(/Magic powers your flasks/.test(await row('alchemist').locator('.mt-body').innerText()), 'the open class shows its line');
  await p.screenshot({ path: path.join(os.tmpdir(), 'tmeet_class.png') });
  await row('alchemist').locator('summary').click(); await p.waitForTimeout(200); ok(!await shown('alchemist'), 'another tap closes it');
  await press(/^Back$/); ok(await p.locator('#sh-col button', { hasText: /^New campaign$/ }).count() === 1, 'Back returns to the title menu');
  ok(!errs.length, 'no page errors ' + errs.join(' | '));
  await b.close(); srv.close(); process.exit(fails ? 1 : 0);
})();
