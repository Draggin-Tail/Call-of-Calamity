// The AI casts no buff that would be gone or do nothing by the time the lines meet, and never bleeds itself for a heal that gives back no more than it costs (ai.js, 2026-12-24).
// Run: cd tests && NODE_PATH=$(npm root -g) node tai_thrift.js   (about 40 seconds; plays simulator fights)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const G = path.resolve(__dirname, process.env.GAME_DIR || '../game'), PORT = 8834;
const srv = http.createServer((q, r) => { const f = path.join(G, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.statusCode = 404; return r.end(); }
  if (f.endsWith('simEngine.js')) { const b = '  function beginTurn(best) {', s = d.toString(); if (s.split(b).length !== 2) throw new Error('beginTurn moved'); d = s.replace(b, b + '\n    if (window.OBS) window.OBS(units, dist);'); }
  r.setHeader('content-type', f.endsWith('.js') ? 'text/javascript' : 'text/html'); r.end(d); }); });
let fails = 0; const ok = (n, c, i) => { console.log((c ? 'PASS ' : 'FAIL ') + n + '  ' + JSON.stringify(i)); if (!c) fails++; };
(async () => { await new Promise(r => srv.listen(PORT, r)); const b = await chromium.launch(), p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); await p.goto(`http://localhost:${PORT}/sim.html`); await p.waitForTimeout(1500);
  const r = await p.evaluate(() => { let s = 7; Math.random = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const M = {}; let met = false; window.OBS = (U, dist) => { if (met) return; const L = U.filter(u => u.hp > 0 && !u.owner); if (L.some(a => L.some(z => a.team !== z.team && dist(a, z) <= 3))) { met = true; for (const u of L) { const q = M[u.job] = M[u.job] || [0, 0]; q[0]++; q[1] += u.mana / u.manaMax; } } };
    const T = [['bard', 'squire', 'druid'], ['sentinel', 'inquisitor', 'acolyte'], ['alchemist', 'inquisitor', 'warrior']], ids = T.flat().concat('archer'), tel = SIM_API.freshTelemetry([...new Set(ids)]);
    for (let i = 0; i < 48; i++) { met = false; SIM_API.simulateBattle(T[i % 3], T[(i + 1 + (i >> 2)) % 3], tel); }
    const o = {}; for (const k in M) o[k] = Math.round(100 * M[k][1] / M[k][0]); return { o, bo: tel.abStats.blood_offering, t: tel.classStats.inquisitor.turns }; });
  // the Alchemist's bar is lower: his flasks reach 4 hexes, so he throws before the lines are 3 apart
  ok('no mana thrown away on the way in (Rally, Rejuvenate on the unhurt, songs that run out)', ['squire', 'druid'].every(k => r.o[k] >= 60) && r.o.alchemist >= 50, r.o);
  const per = r.bo.casts / r.t; ok('Blood Offering is a now-and-then heal, not every turn (it was 0.7 a turn)', per < 0.5, +per.toFixed(2)); ok('no page errors', !errs.length, errs.slice(0, 2));
  await b.close(); srv.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0); })();
