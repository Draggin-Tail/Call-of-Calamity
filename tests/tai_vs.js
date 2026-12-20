// New AI against old (design/ai_tactics.md): does a change make the AI play better?
// The same seeded fights in the simulator, mirrored teams (the same classes on both sides), one side played by the AI in this checkout
// (game/data/ai.js) and the other by the AI at a git ref (default origin/main); each pair of fights shares a seed with the sides swapped,
// so the side bias cancels. Prints the new AI's win rate (draws count half) with a 95% range. SAME=1 plays the new AI on both sides (about 50%).
// Run: cd tests && NODE_PATH=$(npm root -g) node tai_vs.js    Env: POOL=monk,enchanter (classes to draw from), REF (origin/main), N fights (400), SIZE (3), LEVEL (1), TIER (1), SAME=1, MIN (pass mark, 0.5)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const G = path.resolve(__dirname, process.env.GAME_DIR || '../game'), PORT = 8795, E = process.env;
const N = +E.N || 400, SIZE = +E.SIZE || 3, LEVEL = +E.LEVEL || 1, TIER = +E.TIER || 1, REF = E.REF || 'origin/main', SAME = !!E.SAME, MIN = E.MIN !== undefined ? +E.MIN : 0.5;
let fails = 0; const ok = (n, c, info) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c || info === undefined ? '' : '  ' + JSON.stringify(info))); if (!c) fails++; };
const must = (s, a, b) => { if (!s.includes(a)) throw new Error('tai_vs: cannot patch ' + a); return s.replace(a, b); };
const old = SAME ? fs.readFileSync(path.join(G, 'data/ai.js'), 'utf8') : execSync('git show ' + REF + ':game/data/ai.js', { cwd: path.join(__dirname, '..') }).toString();
const oldFx = SAME ? fs.readFileSync(path.join(G, 'data/effect_values.js'), 'utf8') : execSync('git show ' + REF + ':game/data/effect_values.js', { cwd: path.join(__dirname, '..') }).toString();
const OLDFX = oldFx.replace(/window\.GAME_EFFECTS\s*=/g, 'window.GAME_EFFECTS_OLD=').replace(/self\.GAME_EFFECTS\s*=/g, 'self.GAME_EFFECTS_OLD=').replace(/module\.exports\s*=\s*api;?/g, ';');   // the old side also prices with the old effect table
const OLD = old.replace(/window\.GAME_AI\s*=/g, 'window.GAME_AI_OLD=').replace(/self\.GAME_AI\s*=/g, 'self.GAME_AI_OLD=').replace(/module\.exports\s*=\s*api;?/g, ';');
const PATCH = {
  '/sim.html': s => must(must(s, 'id="matchCount" value="500"', 'id="matchCount" value="1"'), '<script src="data/ai.js"></script>', '<script src="data/ai.js"></script>\n  <script src="data/effect_values_old.js"></script>\n  <script src="data/ai_old.js"></script>'),
  '/data/simEngine.js': s => must(s, 'function aiStep(u) { return window.GAME_AI.step(aiEnv(), u); }', 'function aiStep(u) { if (u.baseTeam === window.AI_NEW) return window.GAME_AI.step(aiEnv(), u); const e = aiEnv(); e.EFX = window.GAME_EFFECTS_OLD || e.EFX; return window.GAME_AI_OLD.step(e, u); }')
};
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]);
  if (u === '/data/effect_values_old.js') { r.setHeader('content-type', 'text/javascript'); return r.end(OLDFX); }
  if (u === '/data/ai_old.js') { r.setHeader('content-type', 'text/javascript'); return r.end(OLD); }
  const f = path.join(G, u); fs.readFile(f, (e, d) => { if (e) { r.statusCode = 404; return r.end(); } if (PATCH[u]) d = PATCH[u](d.toString());
    r.setHeader('content-type', f.endsWith('.js') ? 'text/javascript' : f.endsWith('.html') ? 'text/html' : 'application/octet-stream'); r.end(d); }); });
(async () => {
  await new Promise(r => srv.listen(PORT, r)); const b = await chromium.launch(), p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto(`http://localhost:${PORT}/sim.html`); await p.waitForTimeout(2000);
  if (E.INIT) await p.evaluate(E.INIT);   // a test switch, e.g. INIT='window.X=1'
  const r = await p.evaluate(([N, SIZE, LEVEL, TIER, POOL]) => {
    document.getElementById('unitLevel').value = LEVEL; document.getElementById('gearTier').value = TIER;
    const D = GAME_DATA, T = D.gearTiers, pool = POOL ? POOL.split(',') : Object.keys(D.classes).filter(c => D.classes[c].selectable !== false && c !== 'carter');
    let a = 1; const rnd = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    let win = 0, draws = 0, turns = 0; const byCls = {};
    for (let i = 0; i < N; i++) { a = (1 + (i >> 1)) * 7919; const team = Array.from({ length: SIZE }, () => pool[Math.floor(rnd() * pool.length)]);
      window.AI_NEW = i % 2 ? 'E' : 'P'; a = (1 + (i >> 1)) * 104729; Math.random = rnd;
      const res = SIM_API.simulateBattle(team.slice(), team.slice(), null), w = res && (res.winner || res.w), s = w === 'Draw' || !w ? 0.5 : w === window.AI_NEW ? 1 : 0;
      win += s; if (s === 0.5) draws++; turns += (res && res.turns) || 0; for (const c of new Set(team)) { const o = byCls[c] = byCls[c] || [0, 0]; o[0] += s; o[1]++; } }
    return { rate: win / N, draws, byCls };
  }, [N, SIZE, LEVEL, TIER, E.POOL || '']);
  const ci = 1.96 * Math.sqrt(r.rate * (1 - r.rate) / N);
  console.log(`INFO new AI (${SAME ? 'this checkout' : 'this checkout'}) against ${SAME ? 'itself' : REF}: ${(r.rate * 100).toFixed(1)}% ± ${(ci * 100).toFixed(1)} over ${N} fights, ${SIZE}v${SIZE}, level ${LEVEL}, tier ${TIER}; ${r.draws} draws`);
  if (E.VERBOSE) console.log('INFO by class (new AI win rate in fights with the class): ' + Object.entries(r.byCls).sort((x, y) => y[1][0] / y[1][1] - x[1][0] / x[1][1]).map(([c, [w, n]]) => c + ' ' + (100 * w / n).toFixed(0) + '%').join(', '));
  if (SAME) ok('the same AI on both sides wins about half (sides and seeds are fair)', Math.abs(r.rate - 0.5) <= ci + 0.01, r.rate);
  else ok(`the new AI wins at least ${(MIN * 100).toFixed(0)}% against ${REF}`, r.rate >= MIN, r.rate);
  ok('no page errors', !errs.length, errs.slice(0, 3));
  await b.close(); srv.close(); process.exit(fails ? 1 : 0);
})();
