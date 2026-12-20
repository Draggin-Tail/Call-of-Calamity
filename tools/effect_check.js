// The effect-value check (design/effect_values.md, step 3): what is an extra effect worth in play?
// Every unit on both sides gets the same class (mirrored teams) and only two skills: a plain 2-AP weapon strike, and the probe, the
// same strike on a 3-turn cooldown (so an effect lands now and then, as on real skills, and can't lock a foe down).
// One side's probe carries the effect; the other's carries none but hits harder by x (as a share of the strike).
// The x where both sides win equally often is the effect's measured worth; it is set beside the formula's price
// (GAME_EFFECTS.price at the probe fights' own reference, so the check tests the formula's shape, not the reference).
// Pairs of fights share a seed with the sides swapped, so the side bias cancels.
// Run: cd tests && NODE_PATH=$(npm root -g) node ../tools/effect_check.js [effect ...]   Env N (fights a point, 400), SIZE (3).
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const G = path.resolve(__dirname, '../game'), PORT = 8796, N = +process.env.N || 400, SIZE = +process.env.SIZE || 3;
const EFFECTS = {
  stagger: { stagger: 15 }, shove: { triggers: [{ on: 'onHit', effects: [{ type: 'push', target: 'victim', hexes: 1 }] }] },
  slow1: { fx: { slow: 1 } }, slow2: { fx: { slow: 2 } }, bleed: { fx: { bleed: [3, { x: 0.3 }] } }, burn: { fx: { burn: [2, { x: 0.3 }] } },
  poison: { fx: { poison: [3, { x: 0.3 }] } }, exposed: { fx: { exposed: 3 } }, stun: { fx: { stun: 1 } }, root: { fx: { root: 1 } },
  armor: { statuses: { probe_armor: { label: 'Probe', armorBonus: 20, resBonus: 20, decrement: 'ownTurnEnd' } }, selfFx: { probe_armor: 3 } }, dmgup: { statuses: { probe_dmg: { label: 'Probe', damageDealtMultiplier: 1.2, decrement: 'ownTurnEnd' } }, selfFx: { probe_dmg: 3 } }, dmgup1: { statuses: { probe_dmg1: { label: 'Probe', damageDealtMultiplier: 1.2, decrement: 'ownTurnEnd' } }, selfFx: { probe_dmg1: 1 } }, dmgup9: { statuses: { probe_dmg9: { label: 'Probe', damageDealtMultiplier: 1.2, decrement: 'ownTurnEnd' } }, selfFx: { probe_dmg9: 99 } }, dmgupB: { statuses: { probe_dmgB: { label: 'Probe', damageDealtMultiplier: 2, decrement: 'ownTurnEnd' } }, selfFx: { probe_dmgB: 3 } },   // set-up prices (2026-12-20): +20 armor and Resist, +20% damage, on the user
  wither: { fx: { wither: 1 } }, blind: { fx: { blind: 2 } }, chill: { fx: { chill: 2 } }, fatigue: { fx: { fatigue: 1 } }, charm: { fx: { charm: 1 } },
  // the same on a ranged spell probe: what the melee probe can't show (a rooted or blinded foe beside you loses little)
  root_r: { ranged: 1, fx: { root: 1 } }, blind_r: { ranged: 1, fx: { blind: 2 } }, shove_r: { ranged: 1, triggers: [{ on: 'onHit', effects: [{ type: 'push', target: 'victim', hexes: 1 }] }] }, slow_r: { ranged: 1, fx: { slow: 1 } }
};
const want = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(EFFECTS);
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(G, u); fs.readFile(f, (e, d) => { if (e) { r.statusCode = 404; return r.end(); }
  r.setHeader('content-type', f.endsWith('.js') ? 'text/javascript' : f.endsWith('.html') ? 'text/html' : 'application/octet-stream'); r.end(d); }); });
(async () => {
  await new Promise(r => srv.listen(PORT, r)); const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', e => console.log('PAGEERR', e.message));
  await p.goto(`http://localhost:${PORT}/sim.html`); await p.waitForTimeout(2000); await p.addScriptTag({ path: path.join(G, 'data/effect_values.js') });
  await p.evaluate(SIZE => {
    const D = GAME_DATA, LO = GAME_LOADOUT, ranged = { n: 'Probe', c: 2, m: 0, r: 4, k: 'dmg', ct: 0, shot: 'bolt', parts: [{ stat: 'magic', k: 1 }], tags: ['damage', 'ranged', 'magic', 'spell'], desc: 'probe' }, base = { n: 'Probe', c: 2, m: 0, r: 1, wr: 1, k: 'dmg', ct: 0, parts: [{ stat: 'physical', k: 1, weapon: 1 }], tags: ['damage', 'physical', 'weapon', 'melee'], desc: 'probe' };
    const pool = Object.keys(D.classes).filter(c => D.classes[c].selectable !== false && !D.classes[c].comrade);
    for (const c of pool) for (const s of ['x', 'y']) D.classes[c + '__' + s] = Object.assign({}, D.classes[c], { ab: ['probe_plain', 'probe_' + s], selectable: false });
    D.abilities.probe_plain = JSON.parse(JSON.stringify(base));
    let a = 1; const rnd = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    window.PROBE = {
      // set the effect on side x's probe
      set(spec) { const b0 = spec.ranged ? ranged : base, sp = Object.assign({}, spec); delete sp.ranged; if (sp.statuses) { Object.assign(D.combatRules.statuses, sp.statuses); delete sp.statuses; } for (const k of ['probe_plain', 'probe_x', 'probe_y']) D.abilities[k] = JSON.parse(JSON.stringify(b0));
        Object.assign(D.abilities.probe_x, { cd: 3 }, JSON.parse(JSON.stringify(sp))); D.abilities.probe_y.cd = 3; },
      // side y's win rate over n fights (pairs share a seed, sides swapped), with its probe x stronger
      run(x, n, seed0) { D.abilities.probe_y.parts[0].k = 1 + x; const tel = SIM_API.freshTelemetry(pool.flatMap(c => [c + '__x', c + '__y'])); let yw = 0;
        for (let i = 0; i < n; i++) { a = (seed0 + (i >> 1)) * 7919; const cls = Array.from({ length: SIZE }, () => pool[Math.floor(rnd() * pool.length)]);
          const X = cls.map(c => c + '__x'), Y = cls.map(c => c + '__y'), yOnP = i % 2 === 1; a = (seed0 + (i >> 1)) * 104729; Math.random = rnd;
          const r = SIM_API.simulateBattle(yOnP ? Y : X, yOnP ? X : Y, tel); const w = r && (r.winner || r.w); yw += w === 'Draw' || !w ? 0.5 : (w === 'P') === yOnP ? 1 : 0; }
        const sum = sfx => Object.entries(tel.classStats || {}).filter(([k]) => k.endsWith(sfx)).reduce((t, [, o]) => [t[0] + (o.dmg || 0), t[1] + (o.turns || o.acts || 0)], [0, 0]); return { rate: yw / n, ref: SIM_API.refOf(tel), probe: tel.abStats.probe_x || null, dx: sum('__x'), dy: sum('__y'), px: tel.abStats.probe_x, py: tel.abStats.probe_y }; },
      // the formula's price of the effect and the plain strike's damage, averaged over the pool's units, at a given reference
      price(ref) { const E = GAME_EFFECTS, S = D.combatRules.statuses; let pr = 0, dm = 0;
        for (const c of pool) { const u = LO.derive(c, D.classes[c].gear || {}, []); u.mods = { power: u.power, coefs: u.coefs }; const sc = LO.skillCalc(u, D.abilities.probe_y, 'probe_y'), d = sc ? sc.total : 0;
          dm += d; pr += E.price(LO.resolve(u, D.abilities.probe_x), S, ref, d).total; }
        return { price: pr / pool.length, strike: dm / pool.length }; }
    };
  }, SIZE);
  console.log(`effect | measured (damage dealt a cast) | formula | ratio | strike | notes   (${N} fights a point, ${SIZE}v${SIZE})`);
  for (const name of want) {
    await p.evaluate(spec => PROBE.set(spec), EFFECTS[name]);
    const pts = [], at = async x => { const r = await p.evaluate(([x, n]) => PROBE.run(x, n, 1000), [x, N]); pts.push([x, r.rate]); return r; };
    const r0 = await at(0), ref = Object.assign({}, r0.ref, { ap: 4, critBonus: 0.5, pBreak: 0.5, pCash: 0.8 }), pf = await p.evaluate(ref => PROBE.price(ref), ref); if (process.env.DBG) console.log('DBG', JSON.stringify({ dx: r0.dx, dy: r0.dy, px: r0.px, py: r0.py }));
    // search for the x where side y wins half: start from the formula's guess, then step by straight lines through the two nearest points
    let x1 = Math.max(0.05, Math.min(1.5, 2 * Math.abs(pf.price) / Math.max(1, pf.strike))); if (r0.rate > 0.5) x1 = -Math.min(0.5, x1);
    await at(x1);
    for (let k = 0; k < 2; k++) { pts.sort((a, b) => Math.abs(a[1] - 0.5) - Math.abs(b[1] - 0.5)); const [[xa, ya], [xb, yb]] = pts; if (ya === yb) break;
      const xn = Math.max(-0.9, Math.min(3, xa + (0.5 - ya) * (xb - xa) / (yb - ya))); if (pts.some(q => Math.abs(q[0] - xn) < 0.01)) break; await at(xn); }
    pts.sort((a, b) => a[0] - b[0]); let xs = null; for (let i = 0; i + 1 < pts.length; i++) { const [xa, ya] = pts[i], [xb, yb] = pts[i + 1]; if ((ya - 0.5) * (yb - 0.5) <= 0 && ya !== yb) { xs = xa + (0.5 - ya) * (xb - xa) / (yb - ya); break; } }
    const dr = r0.probe && r0.probe.hits ? r0.probe.dmg / r0.probe.hits / pf.strike : 1, meas = xs === null ? null : xs * pf.strike * dr;   // in damage dealt, after armour, like the formula's HP
    console.log([name, meas === null ? 'beyond the range' : meas.toFixed(1), pf.price.toFixed(1), meas ? (pf.price / meas).toFixed(2) : '-', pf.strike.toFixed(1),
      'ref out ' + ref.out.toFixed(1) + ' (any turn ' + ref.outAll.toFixed(1) + ')' + ' inc ' + ref.inc.toFixed(1) + ' left ' + ref.turnsLeft.toFixed(1) + ' dealt/raw ' + (r0.probe && r0.probe.hits ? (r0.probe.dmg / r0.probe.hits / pf.strike).toFixed(2) : '-'),
      'points ' + pts.map(([x, y]) => x.toFixed(2) + ':' + (y * 100).toFixed(0) + '%').join(' ')].join(' | '));
  }
  await b.close(); srv.close();
})();
