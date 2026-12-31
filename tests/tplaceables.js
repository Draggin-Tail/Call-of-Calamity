// What skills put on the board (game/placeables.js; Project doc design/art_prompts_skills.md): every picture loads, each shows its state,
// it stands where the rules put it, and nothing is left once it is gone.
// Browser test: node serve.js &, then NODE_PATH=$(npm root -g) node tplaceables.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 420, height: 860 } }), errs = [], o = [], ok = (n, v) => o.push((v ? 'PASS ' : 'FAIL ') + n);
  p.on('pageerror', e => errs.push(e.message)); await p.goto('http://localhost:8766/index.html'); await p.waitForTimeout(2500);
  await p.evaluate(() => PLACE.preload()); await p.waitForTimeout(800);
  const r = await p.evaluate(() => {
    const out = {}, G = Object.keys(PLACE.ART); out.none = G.filter(k => { const s = PROPART.strip('sk_' + k); return !s || s.width % 4; });
    out.traps = Object.keys(GAME_DATA.abilities).filter(k => GAME_DATA.abilities[k].k === 'trap' && !PLACE.ART[k]);
    start(); over = true; for (const row of HT) row.fill(0); ROCKS.length = 0; units.length = 0; const u = mk('warlord', 'P', 2, 3), e = mk('squire', 'E', 6, 3); units.push(u, e); active = u; busy = true;
    const t = (hp, kind) => ({ totem: kind || 'ward', hp, max: 10 }); out.totem = [PLACE.totem(t(10), u, () => false), PLACE.totem(t(10), u, () => true), PLACE.totem(t(4), u, () => true), PLACE.totem(t(1, 'keg'), u, () => true)].join();
    const S = o => PLACE.at(Object.assign({ viewer: 'P', banners: [], rods: [], storms: [], walls: [], rains: [] }, o)), one = o => [...S(o).values()][0][0];
    out.side = one({ banners: [{ x: 1, y: 1, team: 'P' }] }).i < 2 && one({ banners: [{ x: 1, y: 1, team: 'E' }] }).i > 1 && one({ walls: [{ x: 1, y: 1, team: 'P', turns: 2 }] }).i === 0 && one({ walls: [{ x: 1, y: 1, team: 'E', turns: 1 }] }).i === 3 && one({ walls: [{ x: 1, y: 1, team: 'P', turns: 2 }] }).front === true;
    const tiles = new Set(['3,3', ...NB6(3, 3).map(q => q.join())]), seed = { kind: 'seed', tiles, n: 2, turns: 99, team: 'P', owner: u }; out.seed = [...S({ rains: [seed] }).keys()].join('|'); try { out.bare = S({ rains: [Object.assign({}, seed, { tiles: new Set() })] }).size; } catch (e) { out.bare = String(e); }
    out.cart = [PLACE.cart({ st: {}, cartOf: u }), PLACE.cart({ st: { braced: 1 }, cartOf: u }), PLACE.cart({ st: {}, cartOf: { st: { lantern: 1 } } })].join();
    rains.push(seed); out.count = [...GMARK.patches(groundCells(), NB6).values()].flat().map(m => m.badge).filter(Boolean).join(); rains.length = 0;
    // on the board: seen while it is there, gone without a trace after
    const cv = document.getElementById('cv'), pic = () => { render(); return cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; }, differ = (a, c) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (a[i] !== c[i] || a[i + 1] !== c[i + 1]) n++; return n; };
    const realNow = performance.now.bind(performance), t0 = realNow(); performance.now = () => t0;
    traps.length = 0; const clean = pic(); rods.push({ x: 4, y: 4, team: 'P', owner: u, turns: 2 }); walls.push({ x: 3, y: 5, team: 'P', owner: u, turns: 3, live: 1 }); traps.push({ x: 4, y: 2, team: 'P', owner: u, a: 'bear_trap' }); const full = pic();
    rods.length = walls.length = traps.length = 0; const after = pic(); traps.push({ x: 4, y: 2, team: 'E', owner: e, a: 'bear_trap' }); const hid = pic(); performance.now = realNow;
    out.shown = differ(clean, full); out.left = differ(clean, after); out.hid = differ(clean, hid); return out;
  });
  ok('every placeable has its four pictures ' + r.none, !r.none.length); ok('every trap skill has a picture ' + r.traps, !r.traps.length);
  ok('a totem rests, wakes and cracks; a keg stays whole (' + r.totem + ')', r.totem === '0,1,2,0'); ok('banners and shields show their side, and shields stand in front', r.side);
  ok('a seed with no hexes left is not drawn, and breaks nothing (' + r.bare + ')', r.bare === 0);
  ok('a seedling stands in the middle of its hexes (' + r.seed + ') and shows its own count (' + r.count + ')', r.seed === '3,3' && r.count === '2'); ok('the cart: sound, braced, lantern lit (' + r.cart + ')', r.cart === '0,1,2');
  ok(`drawn while there (${r.shown} px), nothing left after (${r.left}), a foe's unseen trap not drawn (${r.hid})`, r.shown > 500 && !r.left && !r.hid); ok('no page errors ' + errs.join(' | '), !errs.length);
  console.log(o.join('\n')); await b.close(); process.exit(o.some(x => x.startsWith('FAIL')) ? 1 : 0);
})();
