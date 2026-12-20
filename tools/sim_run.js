// Runs the in-game balance simulator (sim.html) headless: N matches at each team size, with its own default settings, and prints class win rates.
// Run: cd tests && NODE_PATH=$(npm root -g) node ../tools/sim_run.js [matches] [sizes, e.g. 1,2,3]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const G = path.resolve(__dirname, '../game'), N = +(process.argv[2] || 1000), SIZES = (process.argv[3] || '1,2,3,4,5,6').split(',').map(Number), PORT = 8799;
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(G, u); fs.readFile(f, (e, d) => { if (e) { r.statusCode = 404; return r.end(); }
  r.setHeader('content-type', f.endsWith('.js') ? 'text/javascript' : f.endsWith('.html') ? 'text/html' : 'application/octet-stream'); r.end(d); }); });
(async () => { await new Promise(r => srv.listen(PORT, r)); const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', e => console.log('PAGEERR', e.message));
  await p.goto(`http://localhost:${PORT}/sim.html`); await p.waitForTimeout(2000); const all = {};
  for (const size of SIZES) { const t0 = Date.now();
    await p.evaluate(([s, n]) => { window.SIM_LAST = null; document.getElementById('teamSize').value = String(s); document.getElementById('matchCount').value = String(n); document.getElementById('runBtn').click(); }, [size, N]);
    await p.waitForFunction(s => window.SIM_LAST && window.SIM_LAST.teamSize == s, size, { timeout: 0, polling: 2000 });
    const L = await p.evaluate(() => ({ side: SIM_LAST.side, rows: SIM_LAST.classes.map(r => [r.name, r.picks, r.winRate !== undefined ? r.winRate : r.rate]), ab: SIM_LAST.abilities }));
    if (process.env.SKILLS) { const want = process.env.SKILLS.split(','); for (const c of want) { console.log('-- ' + c); for (const a of L.ab.filter(a => a.owners.split(', ').includes(c) && a.casts > 0).sort((x, y) => y.casts - x.casts)) console.log(`${a.name} | ${a.cost} AP | used ${(a.useRate * 100).toFixed(0)}% | ${a.perMatch.toFixed(2)}/match | dmg ${a.avgDmg.toFixed(1)} (${a.dmgPerAp.toFixed(1)}/AP) | heal ${a.avgHeal.toFixed(1)}`); } }
    const dec = L.side.P + L.side.E; console.log(`${size}v${size}: ${N} matches, side P ${(L.side.P / dec * 100).toFixed(0)}%, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
    for (const [n, pk, w] of L.rows) (all[n] = all[n] || {})[size] = w; }
  const names = Object.keys(all).sort((a, b) => { const m = x => SIZES.reduce((s, k) => s + (+all[x][k] || 0), 0); return m(b) - m(a); });
  console.log('class | ' + SIZES.map(s => s + 'v' + s).join(' | ') + ' | avg');
  for (const n of names) { const v = SIZES.map(s => +all[n][s] || 0); console.log(n + ' | ' + v.map(x => x.toFixed(0)).join(' | ') + ' | ' + (v.reduce((a, b) => a + b, 0) / v.length).toFixed(0)); }
  await b.close(); srv.close(); })();
