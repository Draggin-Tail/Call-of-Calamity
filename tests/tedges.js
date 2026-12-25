// Straight edges for what people built (game/edges.js): on every map, each hex keeps a sound shape (its corners in order, no corner far from its place, most of its ground left,
// its middle well inside) and hexes that share a corner agree on it; walls, decks, terraces and town boards are straightened, wild ground is not.
// Run: node serve.js &  then  NODE_PATH=$(npm root -g) node tedges.js
const { chromium } = require('playwright');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 390, height: 780 } }), errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto('http://localhost:8766/index.html'); await p.waitForTimeout(2500);
  await p.evaluate(() => [...document.querySelectorAll('button')].find(x => /Skirmish/.test(x.innerText)).click()); await p.waitForTimeout(300);
  const r = await p.evaluate(() => { const s = document.getElementById('mapSel'), bad = [], n = {}, S3 = Math.sqrt(3); render = () => {}; // the shapes only, no pictures
    for (const id of Object.keys(GAME_DATA.maps)) { if (GAME_DATA.maps[id].placeOf) continue; if (![...s.options].some(o => o.value === id)) s.add(new Option(id, id)); s.value = id; begin(); n[id] = EDGES.count();
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (VOID.has(x + ',' + y)) continue; const u = (x + .5 * (y & 1)) * S3, v = y * 1.5, C = [0, 1, 2, 3, 4, 5].map(i => { const a = (-90 + 60 * i) * Math.PI / 180; return [u + Math.cos(a), v + Math.sin(a)]; }), Q = C.map(c => EDGES.at(...c));
        let area = 0, near = 9; Q.forEach((q, i) => { const z = Q[(i + 1) % 6], l = Math.hypot(z[0] - q[0], z[1] - q[1]); area += (q[0] * z[1] - z[0] * q[1]) / 2; if (l > .02) near = Math.min(near, ((z[0] - q[0]) * (v - q[1]) - (z[1] - q[1]) * (u - q[0])) / l); });
        const far = Math.max(...Q.map((q, i) => Math.hypot(q[0] - C[i][0], q[1] - C[i][1]))); if (!(area > 1.6 && area < 4.2 && near > .4 && far < .81)) bad.push([id, x, y, area.toFixed(2), near.toFixed(2), far.toFixed(2)].join(' ')); } }
    return { bad, n }; });
  ok(!r.bad.length, 'every hex on ' + Object.keys(r.n).length + ' maps keeps a sound shape ' + r.bad.length + ' ' + r.bad.slice(0, 12).join(' | '));
  for (const id of ['muster_field', 'pl_market_a', 'dgm_oathstone_crypt_3', 'scn_ward_hall', 'sg_voldun_4', 'showcase_chapel']) ok(r.n[id] > 10, id + ' is straightened: ' + r.n[id]);
  for (const id of ['classic_ridge', 'dgm_frozen_falls_cave_1', 'elderwood', 'sg_crown_keep_3']) ok(!r.n[id], id + ' keeps its hexes: ' + r.n[id]);
  ok(!errs.length, 'no page errors ' + errs.slice(0, 3)); await b.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
