// Place maps (game/data/city_places.js; design/city_maps.md): settlement battle maps with buildings whose roofs are high ground.
// Checks every layout: 8 spawns a side on one level, nothing built on a spawn, every open tile (roofs too) reachable from both sides with Jump 1
// under the slope rules, buildings well formed, a copy per region pool, and C.mapFor sending fights at each place type to its layouts.
// Run: cd tests && node tplaces.js | grep -v ^PASS
global.window = global.window || {};
const w = require(process.env.LD || './real_ld.js')(); const D = w.GAME_DATA, C = w.GAME_CAMPAIGN;
require('../game/data/terrain.js'); const T = (w.GAME_TERRAIN || window.GAME_TERRAIN);
let fails = 0; const ok = (n, c, info) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c || !info ? '' : '  [' + info + ']')); if (!c) fails++; };
const M = D.maps, base = Object.keys(M).filter(k => M[k].place && !M[k].placeOf);
const KINDS = ['cottage', 'barn', 'chapel', 'barracks', 'tower', 'gatehouse', 'well', 'palisade', 'steps', 'crates', 'house', 'inn', 'hall', 'stall', 'stallb', 'bridge', 'fountain'];
const TYPES = ['hamlet', 'village', 'town', 'market', 'road'];
function reachFrom(m, starts, jump) {
  const HT = m.heights, H = HT.length, W = HT[0].length, S = new Set(m.slopes.map(s => s[0] + ',' + s[1])), R = new Set([...m.rocks, ...(m.voids || [])].map(r => r + ''));
  const inb = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  const tr = T.make({ ht: (x, y) => HT[y][x], inb, isSlope: k => S.has(k), noBlend: k => false, gapAt: k => (m.props || {})[k] === 'w' });
  const seen = new Set(starts.map(s => s + '')), q = starts.slice();
  while (q.length) { const [x, y] = q.pop(); for (const [a, b] of T.nb6(x, y)) { const k = a + ',' + b; if (!inb(a, b) || R.has(k) || seen.has(k) || !tr.canStep(x, y, a, b, jump)) continue; seen.add(k); q.push([a, b]); } }
  return { seen, R, W, H };
}
const types = {};
for (const id of base) {
  const m = M[id], bad = []; (types[m.place] = types[m.place] || []).push(id);
  const H = m.heights.length, W = m.heights[0].length;
  const wide = W * H / H - m.voids.length / H; if (wide < 12 || H < 14 || wide > 16 || H > 18) bad.push('size ' + wide + 'x' + H); if (!m.city) bad.push('not a city board');
  for (const s of ['P', 'E']) { const sp = m.spawns[s]; if (sp.length !== 8) bad.push(s + ' has ' + sp.length); if (new Set(sp.map(([x, y]) => m.heights[y][x])).size !== 1) bad.push(s + ' not one level'); if (new Set(sp.map(p => p + '')).size !== sp.length) bad.push(s + ' repeats'); }
  const built = new Set(Object.keys(m.city.tileOf)); for (const b of m.buildings) { if (!KINDS.includes(b.kind)) bad.push('kind ' + b.kind); for (const t of b.tiles) built.add(t + ''); }
  for (const s of [...m.spawns.P, ...m.spawns.E]) if (built.has(s + '')) bad.push('spawn on a building ' + s);
  const P = reachFrom(m, m.spawns.P, 1), E = reachFrom(m, m.spawns.E, 1);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = x + ',' + y; if (P.R.has(k)) continue; if (!P.seen.has(k)) bad.push('not reachable with Jump 1 ' + k + ' (h ' + m.heights[y][x] + ')'); }
  if (!m.spawns.E.every(s => P.seen.has(s + ''))) bad.push('sides not joined');
  // a bridge is walked on and off with no climb (user, 2026-11-28: bridges should not be cliffs): every deck tile has two dry, open neighbours within 1/2
  { const HT = m.heights, inb = (x, y) => x >= 0 && y >= 0 && x < W && y < H, tr = T.make({ ht: (x, y) => HT[y][x], inb, isSlope: () => false, noBlend: () => false, gapAt: () => false });
    for (const b of m.buildings.filter(b => b.kind === 'bridge')) for (const [x, y] of b.tiles) if (T.nb6(x, y).filter(([a, c]) => inb(a, c) && !P.R.has(a + ',' + c) && !(m.water || {})[a + ',' + c] && !tr.cliff(x, y, a, c)).length < 2) bad.push('bridge cliff ' + x + ',' + y); }
  const roofs = m.city.blocks;
  if (!roofs.length) bad.push('no roofs');
  ok(id + ' (' + m.name + ', ' + W + 'x' + H + ', ' + m.city.blocks.length + ' blocks)', !bad.length, bad.slice(0, 6).join('; '));
  const pools = Object.keys(M).filter(k => M[k].placeOf === id).map(k => M[k].placePool);
  ok(id + ' has a copy for each of the 8 region pools', pools.length === 8 && new Set(pools).size === 8);
}
ok('4 layouts each for ' + TYPES.join(', '), TYPES.every(t => (types[t] || []).length === 4), JSON.stringify(Object.fromEntries(Object.entries(types).map(([k, v]) => [k, v.length]))));
// fights at a place of a mapped type land on one of its layouts, in the colours of its region's pool
{
  const st = w.GAME_SAVE.newGame ? w.GAME_SAVE.newGame({}) : { world: { seed: 1 } };
  const bad = [];
  for (const [id, n] of Object.entries(C.NODES)) {
    if (!types[n.type]) continue;
    for (let i = 0; i < 4; i++) { const k = C.mapFor(st, n.region, id), m = M[k]; if (!m || !m.placeOf || M[m.placeOf].place !== n.type) bad.push(id + ' -> ' + k); }
  }
  ok('C.mapFor gives every ' + TYPES.join(', ') + ' place one of its layouts', !bad.length, bad.slice(0, 5).join(', '));
  const z = Object.keys(C.NODES).find(id => C.NODES[id].type === 'zone' && M[id]);
  ok('a wild zone still uses its own map', !z || C.mapFor(st, C.NODES[z].region, z) === z);
  const castle = Object.keys(C.NODES).find(id => C.NODES[id].type === 'castle');
  ok('a castle still draws from its region pool (until its phase)', !!M[C.mapFor(st, C.NODES[castle].region, castle)].pool);
  const vil = Object.keys(C.NODES).find(id => C.NODES[id].type === 'village'), rk = C.mapFor(st, C.NODES[vil].region, vil, 'road');
  ok('a fight on the road toward a village (roadblock, border gate) uses a road-stop layout', M[rk] && M[M[rk].placeOf].place === 'road', rk);
}
console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
