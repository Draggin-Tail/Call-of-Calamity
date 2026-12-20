// The skill diagnostic (design/ai_tactics.md, phase 6): for every skill, how often the AI could use it, how often it saw any value in it,
// how it ranked, and how often it took it. Runs sim fights headless with a trace hook on the AI.
// Run: cd tests && NODE_PATH=$(npm root -g) node ../tools/ai_skill_trace.js [size x matches] [skill ...]   (default 3x300; no skills = the 40 least taken)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const G = path.resolve(__dirname, '../game'), PORT = 8793, args = process.argv.slice(2), run = (args.find(a => /^\d+x\d+$/.test(a)) || '3x300').split('x').map(Number), only = args.filter(a => !/^\d+x\d+$/.test(a));
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(G, u); fs.readFile(f, (e, d) => { if (e) { r.statusCode = 404; return r.end(); }
  r.setHeader('content-type', f.endsWith('.js') ? 'text/javascript' : f.endsWith('.html') ? 'text/html' : 'application/octet-stream'); r.end(d); }); });
(async () => { await new Promise(r => srv.listen(PORT, r)); const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', e => console.log('PAGEERR', e.message));
  await p.goto(`http://localhost:${PORT}/sim.html`); await p.waitForTimeout(2000);
  const T = await p.evaluate(([size, n]) => { const AB = GAME_DATA.abilities, S = {};
    window.AI_TRACE = (u, ok, C, here, whyNot) => { const best = new Map(); for (const [v, , a] of C) if (!best.has(a) || best.get(a) < v) best.set(a, v);
      const order = [...best.entries()].sort((x, y) => y[1] - x[1]).map(x => x[0]), took = here && here.first ? here.first[2] : null;
      for (const a of u.ab) { if (a === u.attackId || !AB[a]) continue; const o = S[a] = S[a] || { kit: 0, usable: 0, valued: 0, top: 0, taken: 0, val: 0, rival: 0, rivalN: 0, why: {} };
        o.kit++; if (!ok.includes(a)) { const w = u.cd[a] > 0 ? 'cooldown' : (whyNot ? whyNot(a) : 'other'); o.why[w] = (o.why[w] || 0) + 1; continue; } o.usable++;
        if (best.has(a)) { o.valued++; o.val += best.get(a); if (order[0] === a) o.top++; } if (took === a) o.taken++; else if (took && best.has(a)) { o.rival += best.get(took) || 0; o.rivalN++; } } };
    const D = GAME_DATA, pool = Object.keys(D.classes).filter(c => D.classes[c].selectable !== false && c !== 'carter');
    for (let k = 0; k < n; k++) { const pick = () => Array.from({ length: size }, () => pool[Math.floor(Math.random() * pool.length)]); SIM_API.simulateBattle(pick(), pick(), null); }
    return S; }, run);
  let rows = Object.entries(T).map(([a, o]) => ({ a, ...o, usableP: o.usable / o.kit, valuedP: o.usable ? o.valued / o.usable : 0, takenP: o.usable ? o.taken / o.usable : 0, avgV: o.valued ? o.val / o.valued : 0, topP: o.valued ? o.top / o.valued : 0, rivalV: o.rivalN ? o.rival / o.rivalN : 0 }));
  rows = only.length ? rows.filter(r => only.includes(r.a)) : rows.filter(r => r.kit > 200).sort((x, y) => x.takenP - y.takenP).slice(0, 40);
  console.log('skill | in kit (steps) | usable | valued when usable | avg value | highest-valued | taken when usable | value of what was taken instead | not usable because');
  for (const r of rows) console.log([r.a, r.kit, (r.usableP * 100).toFixed(0) + '%', (r.valuedP * 100).toFixed(0) + '%', r.avgV.toFixed(1), (r.topP * 100).toFixed(0) + '%', (r.takenP * 100).toFixed(1) + '%', r.rivalV.toFixed(1), JSON.stringify(r.why)].join(' | '));
  await b.close(); srv.close(); })();
