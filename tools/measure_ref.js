// Measures the balance reference for the effect values (game/data/effect_values.js REF; design/effect_values.md, step 2).
// Runs the simulator page headless and prints SIM_LAST.ref. Copy the numbers into REF when balance changes.
// Run: cd tests && NODE_PATH=$(npm root -g) node ../tools/measure_ref.js [size x matches ...]   (default 3x2000)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const G = path.resolve(__dirname, '../game'), PORT = 8797;
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(G, u); fs.readFile(f, (e, d) => { if (e) { r.statusCode = 404; return r.end(); }
  r.setHeader('content-type', f.endsWith('.js') ? 'text/javascript' : f.endsWith('.html') ? 'text/html' : 'application/octet-stream'); r.end(d); }); });
(async () => { await new Promise(r => srv.listen(PORT, r)); const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', e => console.log('PAGEERR', e.message));
  await p.goto(`http://localhost:${PORT}/sim.html`); await p.waitForTimeout(2000);
  const runs = process.argv.slice(2).length ? process.argv.slice(2) : ['3x2000'];
  for (const [size, n] of runs.map(x => x.split('x').map(Number))) {
    await p.evaluate(([s, n]) => { window.SIM_LAST = null; document.getElementById('matchCount').value = n; document.getElementById('teamSize').value = s; }, [size, n]); await p.click('#runBtn');
    await p.waitForFunction(n => window.SIM_LAST && SIM_LAST.count >= n, n, { timeout: 0, polling: 2000 });
    const r = await p.evaluate(() => SIM_LAST.ref); console.log(size + 'v' + size, JSON.stringify(r, (k, v) => typeof v === 'number' ? Math.round(v * 1000) / 1000 : v, 1)); }
  await b.close(); srv.close(); })();
