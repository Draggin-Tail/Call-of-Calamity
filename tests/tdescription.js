// Browser check: the title menu has a Description button that opens the store text, and Back returns to the title.
// Serves the game folder itself on 8766 (GAME_DIR to override). Run: cd tests && NODE_PATH=$(npm root -g) node tdescription.js
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const root = process.env.GAME_DIR || path.join(__dirname, '..', 'game'), T = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(8766);
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 390, height: 780 } }), errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/404|Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()); });
  await p.goto('http://localhost:8766/index.html'); await p.waitForTimeout(3000);
  const btn = p.locator('#sh-col button', { hasText: /^Description$/ });
  ok(await btn.count() === 1, 'the title menu has one Description button');
  await btn.click(); await p.waitForTimeout(300);
  const txt = await p.evaluate(() => document.getElementById('sh-col').innerText);
  ok(/Raise a company/.test(txt) && /placeholders/.test(txt) && /How will you answer the call\?/.test(txt), 'the screen shows the store text');
  ok(!/Synod|Syndicate|Broken Banner|Hearthwatch/.test(txt), 'no faction names are listed');
  ok(!/peoples/.test(txt), 'it says races, not peoples');
  ok(/sandbox tactical RPG/.test(txt) && /dungeons/i.test(txt) && /secrets/i.test(txt) && /bosses/i.test(txt), 'it says sandbox and names dungeons, secrets and bosses');
  ok(!/high ground|sky breaks|Calamity/i.test(txt.replace(/Call of Calamity/g, '')), 'no high-ground line and no open hint of the Calamity');
  await p.screenshot({ path: path.join(os.tmpdir(), 'tdescription.png') });
  await p.locator('#sh-col button', { hasText: /^Back$/ }).click(); await p.waitForTimeout(300);
  ok(await p.locator('#sh-col button', { hasText: /^New campaign$/ }).count() === 1, 'Back returns to the title menu');
  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close(); srv.close(); process.exit(fails ? 1 : 0);
})();
