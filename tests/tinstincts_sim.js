// What the monster instincts (data/instincts.js) do to the fights: three of one creature against three random party classes in the simulator,
// the same seeded fights with instincts on and off. Prints each kind's win rate. A measure, not a balance target; stealth is game-only and not counted.
// Run: cd tests && NODE_PATH=$(npm root -g) node tinstincts_sim.js    Env: N fights a creature and level (12), LEVELS (3,10,25), VERBOSE=1 each creature
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), E = process.env;
const G = path.resolve(__dirname, E.GAME_DIR || '../game'), PORT = 8796, N = +E.N || 12, LEVELS = (E.LEVELS || '3,10,25').split(',').map(Number);
let fails = 0; const ok = (n, c, info) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c || info === undefined ? '' : '  ' + JSON.stringify(info))); if (!c) fails++; };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(G, u); fs.readFile(f, (e, d) => { if (e) { r.statusCode = 404; return r.end(); }
  if (u === '/sim.html') d = d.toString().replace('id="matchCount" value="500"', 'id="matchCount" value="1"');
  r.setHeader('content-type', f.endsWith('.js') ? 'text/javascript' : f.endsWith('.html') ? 'text/html' : 'application/octet-stream'); r.end(d); }); });
(async () => {
  await new Promise(r => srv.listen(PORT, r)); const b = await chromium.launch(), p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto(`http://localhost:${PORT}/sim.html`); await p.waitForTimeout(2000);
  const rows = [];
  for (const level of LEVELS) rows.push(...await p.evaluate(([level, N]) => {
    const D = GAME_DATA, I = GAME_INSTINCTS, was = I.chance, tier = D.gearTiers.tierForLevel(level), set = (k, v) => { document.getElementById(k).value = v; }; set('unitLevel', level); set('gearTier', tier);
    const top = level < 8 ? 1 : level < 20 ? 2 : 3, pool = Object.keys(D.classes).filter(c => D.classes[c].selectable !== false && c !== 'carter' && (D.classes[c].tier || 0) === top);
    let a = 1; const rnd = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    Math.random = rnd; const out = [];
    for (const job of Object.keys(I.OF)) { const o = { job, kind: I.OF[job].kind || 'hit and run', level, n: 0, on: 0, off: 0, draws: 0, pool: pool.length };
      for (let i = 0; i < N; i++) for (const mode of ['on', 'off']) { I.chance = mode === 'on' ? was : 0; a = (i + 1) * 7919 + level;
        const mine = Array.from({ length: 3 }, () => pool[Math.floor(rnd() * pool.length)]), r = SIM_API.simulateBattle(mine, [job, job, job], null);
        if (mode === 'on') o.n++; o[mode] += r.winner === 'E' ? 1 : r.winner === 'P' ? 0 : 0.5; if (r.winner !== 'E' && r.winner !== 'P' && mode === 'on') o.draws++; }
      out.push(o); }
    I.chance = was; return out; }, [level, N]));
  const sum = (l, k) => l.reduce((s, o) => s + o[k], 0), pc = (l, k) => (100 * sum(l, k) / sum(l, 'n')).toFixed(0) + '%', line = (n, l) => console.log(`INFO ${n}: on ${pc(l, 'on')}, off ${pc(l, 'off')} (${sum(l, 'n')} fights, ${sum(l, 'draws')} draws)`);
  line('all', rows); for (const L of LEVELS) line('level ' + L, rows.filter(o => o.level === L)); for (const k of new Set(rows.map(o => o.kind))) line(k, rows.filter(o => o.kind === k));
  if (E.VERBOSE) for (const j of new Set(rows.map(o => o.job))) line('  ' + j, rows.filter(o => o.job === j));
  ok('every creature fights to an end with instincts on', sum(rows, 'draws') / sum(rows, 'n') < 0.05, sum(rows, 'draws')); ok('no page errors', !errs.length, errs.slice(0, 3));
  await b.close(); srv.close(); process.exit(fails ? 1 : 0);
})();
