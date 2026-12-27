// The AI casts a set-up (metamagic, Quick Cast, an Alchemist's modifier) only with the skill it serves right after it, and a Cleric doesn't heal
// the same ally twice while Heal is on its way (ai.js, 2026-12-26). Before: Widen wasted on 96% of casts, Mend on Heal's target after 91% of Heals.
// Run: cd tests && NODE_PATH=$(npm root -g) node tai_setups.js   (about a minute; plays seeded simulator fights)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const G = path.resolve(__dirname, process.env.GAME_DIR || '../game'), PORT = 8836;
const must = (s, a, b) => { if (s.split(a).length !== 2) throw new Error('tai_setups: cannot patch ' + a); return s.replace(a, b); };
const srv = http.createServer((q, r) => { const f = path.join(G, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.statusCode = 404; return r.end(); }
  if (f.endsWith('simEngine.js')) d = must(must(d.toString(), '  function noteAbility(u, a, t) {', '  function noteAbility(u, a, t) { if (window.CAST) window.CAST(u, a, t);'), '  function beginTurn(best) {', '  function beginTurn(best) { if (window.TURNS) window.TURNS();');
  r.setHeader('content-type', f.endsWith('.js') ? 'text/javascript' : 'text/html'); r.end(d); }); });
let fails = 0; const ok = (n, c, i) => { console.log((c ? 'PASS ' : 'FAIL ') + n + '  ' + JSON.stringify(i)); if (!c) fails++; };
(async () => { await new Promise(r => srv.listen(PORT, r)); const b = await chromium.launch(), p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); await p.goto(`http://localhost:${PORT}/sim.html`); await p.waitForTimeout(2000);
  const r = await p.evaluate(() => { let s = 11; Math.random = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const AB = GAME_DATA.abilities, SET = ['widen', 'reach', 'twin', 'linger', 'skyfall', 'quick_cast', 'concentrate', 'double_batch', 'lingering_fumes'], M = {}, H = { heal: 0, twice: 0 }; let turn = [];
    window.TURNS = () => { turn.forEach((a, i) => { if (!SET.includes(a)) return; const m = M[a] = M[a] || [0, 0]; m[0]++; if (!turn.slice(i + 1).some(x => !SET.includes(x) && ['dmg', 'heal', 'buff', 'debuff'].includes((AB[x] || {}).k))) m[1]++; }); turn = []; };
    window.CAST = (u, a, t) => { turn.push(a); if (a === 'heal') H.heal++; if (a === 'mend' && u.cast && u.cast.a === 'heal' && u.cast.t === t) H.twice++; };
    const T = [['wizard', 'cleric', 'warrior'], ['alchemist', 'apprentice', 'squire'], ['wizard', 'alchemist', 'archer']], tel = SIM_API.freshTelemetry([...new Set(T.flat())]);
    for (let i = 0; i < 45; i++) SIM_API.simulateBattle(T[i % 3], T[(i + 1 + (i >> 2)) % 3], tel); TURNS(); return { M, H }; });
  const all = Object.values(r.M).reduce((a, m) => [a[0] + m[0], a[1] + m[1]], [0, 0]);
  ok('a set-up is followed by the skill it serves (over 90%)', all[0] >= 40 && all[1] / all[0] < 0.1, r.M);
  ok('the Wizard and the Alchemist use their set-ups', ['widen', 'reach', 'twin', 'linger', 'concentrate', 'double_batch'].every(k => r.M[k] && r.M[k][0] > 0), Object.keys(r.M));
  ok('no Mend on top of a Heal on its way, but now and then (it was 9 in 10)', r.H.heal >= 5 && r.H.twice / r.H.heal < 0.5, r.H); ok('no page errors', !errs.length, errs.slice(0, 2));
  await b.close(); srv.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0); })();
