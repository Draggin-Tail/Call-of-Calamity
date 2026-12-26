/* Cities as terrain (user, 2026-12-24; design/city_maps.md): a map is a slice cut out of a town. Its buildings are blocks of hexes whose
   walls run straight along the rows, share sides with the next block and step up and down; every roof is ground to walk and fight on.
   A block: { x: [x0, x1], y: [y0, y1], roof: [kind, low], ... looks (game/city.js) }.
   The whole board leans (user, 2026-12-24): every row starts half a hex further right than the row in front of it, so the board and every
   block on it are parallelograms with sides at 60 degrees, and no edge cuts more than the tips of its hexes. All x here count along
   the leaning row; (x, y) and (x, y - 1) are always neighbours. The corners of the stored grid outside the board are voids.
     roof: ['flat', h] | ['s', h] rises from the front row (h) by half a level a row to the back | ['n', h] the other way |
           ['gable', h] rises from both long sides to a ridge along the middle. h is the height of the roof at its lowest row of hexes.
   Every hex belongs to a block or to the ground, never to both: a wall only cuts the corners of the hexes beside it in the picture. */
(function () {
  'use strict';
  const M = window.GAME_DATA.maps, S3 = Math.sqrt(3), SLOPE = .5; // levels a row of roof
  const at = (x, y) => [(x + .5 * (y & 1)) * S3, y * 1.5];
  function shape(d, i) {
    const [x0, x1] = d.x, [y0, y1] = d.y, b = Object.assign({ i }, d);
    b.v0 = y0 * 1.5 - .75; b.v1 = y1 * 1.5 + .75; b.vm = (b.v0 + b.v1) / 2;
    const c0 = at(x0 + d.o, y1)[0], c1 = at(x1 + d.o, y1)[0], lean = d.up0 ? () => S3 / 4 : v => (y1 * 1.5 - v) * S3 / 3; // up0: an upright board (the story rooms), its sides straight up and down
    b.left = v => c0 - S3 / 2 + lean(v); b.right = v => c1 + S3 / 2 + lean(v);
    b.poly = [[b.left(b.v0), b.v0], [b.right(b.v0), b.v0], [b.right(b.v1), b.v1], [b.left(b.v1), b.v1]];
    const [kind, h] = d.roof, k = SLOPE / 1.5, lo = h - SLOPE / 2; b.kind = kind; b.lo = kind === 'flat' ? h : lo;
    b.hi = kind === 'flat' ? h : kind === 'gable' ? lo + k * (b.v1 - b.v0) / 2 : lo + k * (b.v1 - b.v0);
    b.z = v => kind === 'flat' ? h : kind === 's' ? lo + k * (b.v1 - v) : kind === 'n' ? lo + k * (v - b.v0) : lo + k * ((b.v1 - b.v0) / 2 - Math.abs(v - b.vm));
    b.has = (u, v) => v > b.v0 && v < b.v1 && u > b.left(v) && u < b.right(v);
    return b;
  }
  // ground painted in code: g.fill(q0, q1, y0, y1, c) sets heights (or 'w'); g.pave and g.path (same corners) lay cobbles or a dirt track; g.stairs(q, y, h, way, n)
  // is a flight of n free half steps starting at height h and climbing 'n' (up the board), 's', 'e' or 'w'; a last number `to` makes it steeper, so that its
  // last step is free too (user, 2026-12-25: stairs and slopes never cost extra, only ledges); g.ramp is the same as bare sloping ground
  function paint(d) {
    const [W, H] = d.size, G = Array.from({ length: H }, () => Array(W).fill('0')), stairs = [], ramps = [], pave = [], paths = [];
    const box = (q0, q1, y0, y1, f) => { for (let y = y0; y <= y1; y++) for (let x = q0; x <= q1; x++) f(x, y); }, code = c => typeof c === 'string' ? c : Number.isInteger(c) ? '' + c : String.fromCharCode(65 + Math.floor(c));
    const WAY = { n: [0, -1, .5, -.87], s: [0, 1, -.5, .87], e: [1, 0, 1, 0], w: [-1, 0, -1, 0] };
    const run = L => (q, y, h, way, n, to) => { const v = WAY[way], up = to && n > 1 ? (to - .5 - h) / (n - 1) : .5; for (let i = 0; i < n; i++) L.push([q + v[0] * i, y + v[1] * i, Math.round((h + i * up) * 4) / 4, v[2], v[3]]); };
    d.ground({ fill: (a, b, c, e, h) => box(a, b, c, e, (x, y) => { G[y][x] = code(h); }), pave: (...r) => box(...r, (x, y) => pave.push([x, y])), path: (...r) => box(...r, (x, y) => paths.push([x, y])), stairs: run(stairs), ramp: run(ramps) });
    return Object.assign({}, d, { ground: G.map(r => r.join('')), stairs, ramps, pave, paths });
  }
  // shape (user, 2026-12-24: boards need not all be the same shape): cut [front, back] takes a corner off the front left and the back right, that many
  // hexes along each side (both: a hexagon; one: five sides); gone [[q0, q1, y0, y1], ...] takes whole pieces out (an L, a notch). All edges follow the hexes.
  function trim(d) {
    const H = d.ground.length, W = d.ground[0].length, [a, b] = d.cut || [0, 0], R = d.gone || [];
    const off = (q, y) => q + H - 1 - y < a || W - 1 - q + y < b || R.some(([q0, q1, y0, y1]) => q >= q0 && q <= q1 && y >= y0 && y <= y1), on = L => (L || []).filter(([q, y]) => !off(q, y));
    return Object.assign({}, d, { ground: d.ground.map((r, y) => [...r].map((c, q) => off(q, y) ? '.' : c).join('')) }, Object.fromEntries(['stairs', 'ramps', 'pave', 'paths', 'props', 'bridges', 'bone'].map(k => [k, on(d[k])])));
  }
  function city(id, d0) {
    if (typeof d0.ground === 'function') d0 = paint(d0);
    if (d0.cut || d0.gone) d0 = trim(d0);
    const H = d0.ground.length, W0 = d0.ground[0].length, off = d0.upright ? () => 0 : y => (H - 1 - y + ((H - 1) & 1) - (y & 1)) / 2, W = W0 + off(0), mv = L => (L || []).map(([x, y, ...r]) => [x + off(y), y, ...r]), voids = [];
    const def = Object.assign({}, d0, { stairs: mv(d0.stairs).map(([x, y, h, a, b]) => d0.upright && b ? [x, y, h, 0, Math.sign(b)] : [x, y, h, a, b]), bridges: mv(d0.bridges), props: mv(d0.props), ramps: mv(d0.ramps), pave: mv(d0.pave), paths: mv(d0.paths), P: mv(d0.P), E: mv(d0.E), blocks: d0.blocks.map(b => Object.assign({}, b, { o: off(b.y[1]), up0: d0.upright })) });
    const ground = d0.ground.map((row, y) => { if (row.length !== W0) throw new Error(id + ': row ' + y); return '.'.repeat(off(y)) + row + '.'.repeat(W - W0 - off(y)); });
    const heights = [], slopes = [], water = {}, stairs = [], rocks = [], props = {}, under = {}, tileOf = {};
    ground.forEach((row, y) => {
      heights.push([...row].map((c, x) => { if (c === '.') { voids.push([x, y]); return 0; } if (c === 'w') { const d = def.depth || 2; water[x + ',' + y] = typeof d === 'function' ? d(x - off(y), y) : d; return 0; } if (c === 'l') { rocks.push([x, y]); props[x + ',' + y] = 'l'; return 0; }
        if (c >= '0' && c <= '9') return +c; const h = c.charCodeAt(0) - 65 + .5; if (h < 0 || h > 9.5) throw new Error(id + ': ground ' + c); return h; })); });
    for (const [x, y, h, ux, uy] of def.stairs || []) { heights[y][x] = h; slopes.push([x, y, h]); stairs.push([x, y, ux, uy]); }
    for (const [x, y, h] of def.ramps) { heights[y][x] = h; slopes.push([x, y, h]); }
    const blocks = def.blocks.map(shape);
    blocks.forEach(b => { b.tiles = []; for (let y = b.y[0]; y <= b.y[1]; y++) for (let x = 0; x < W; x++) { const [u, v] = at(x, y); if (!b.has(u, v)) continue;
      const k = x + ',' + y; if (ground[y][x] === '.') throw new Error(id + ': block ' + b.i + ' leaves the board at ' + k); if (tileOf[k] !== undefined) throw new Error(id + ': blocks ' + tileOf[k] + ' and ' + b.i + ' share ' + k);
      tileOf[k] = b.i; delete water[k]; under[k] = heights[y][x]; heights[y][x] = Math.round(b.z(v) * 4) / 4; b.tiles.push([x, y]); } });
    for (const [x, y, c] of def.props || []) { rocks.push([x, y]); props[x + ',' + y] = c; }
    const deck = L => (L || []).map(([x, y, h]) => { heights[y][x] = h; delete water[x + ',' + y]; return [x, y]; }), bridges = deck(def.bridges), bone = deck(mv(d0.bone));
    const open = ([x, y]) => tileOf[x + ',' + y] === undefined && !water[x + ',' + y], dry = ([x, y]) => !water[x + ',' + y]; // paving runs on under the buildings, so a street's edge is masonry all along
    M[id] = { name: def.name, theme: def.theme || 'city', place: def.place, asym: true, tall: true, heights, rocks, props, voids, slopes, stairs, water, paths: def.paths.filter(open), paved: def.pave.filter(dry),
      buildings: [['bridge', bridges], ['bone', bone]].filter(([, t]) => t.length).map(([kind, tiles]) => ({ kind, tiles })), city: { blocks, under, tileOf }, spawns: { P: def.P, E: def.E }, zones: Object.fromEntries(Object.entries(def.zones || {}).map(([k, t]) => [k, mv(t)])) };
    const m = M[id], up = ([x, y, dz, ...r]) => [x, y, heights[y][x] + dz, ...r];
    if (def.landmarks) m.landmarks = def.landmarks.map(l => Object.assign({ under: [] }, l, { x: l.x + off(l.y) }));
    if (def.gate) { // a siege gate (design/siege_maps.md): two hexes of ground between two wall blocks; its doors stand on the edges in front of them
      const g = def.gate, T = mv(g.tiles); m.gate = { name: g.name, tiles: T, winch: mv([g.winch])[0], hp: g.hp || 6, look: g.look, step: .5 }; { const [wx, wy] = m.gate.winch; heights[wy][wx] += m.gate.step; } // the winch is a low thing to step on to, worked from the hexes beside it (user, 2026-12-25) m.edgeH = g.h || 3;
      m.edgeWalls = g.tiles.flatMap(([q, y]) => [[q, y + 1], [q + 1, y + 1]].map(t => [...mv([[q, y]])[0], ...mv([t])[0], 'g'])); }
    if (def.shut) m.rocks.push(...mv(def.shut).filter(t => !m.rocks.some(r => r + '' === t + ''))); // roofs nobody can stand on
    for (const k of ['org', 'rugs', 'furn', 'upright']) if (def[k]) m[k] = def[k]; // rooms (room_maps.js)
    if (def.mood) m.mood = def.mood; if (def.glow) m.glow = mv(def.glow).map(up);
    if (def.pool) M[id].pool = def.pool; if (def.near) M[id].near = true; // near: the sides start in bowshot on purpose
    if (def.swap) M[id].city.blocks = window.GAME_CITY.recloth(blocks, def.swap);
  }
  // places written for the old upright boards (story scenes, favor errands): [column, row] counts along the leaning row here, so nobody moves in the scene
  const lean = (id, [q, y]) => { const m = M[id]; if (!m || !m.city) return [q, y]; const H = m.heights.length; y += m.org || 0; if (m.upright) return [q, y]; return [q + (H - 1 - y + ((H - 1) & 1) - (y & 1)) / 2, y]; };
  const isAt = v => Array.isArray(v) && v.length === 2 && v.every(n => typeof n === 'number');
  // a copy of a script, spec or list with every [x, y] in it moved onto the leaning board
  const leanAll = (id, v) => isAt(v) ? lean(id, v) : Array.isArray(v) ? v.map(t => leanAll(id, t)) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, t]) => [k, typeof t === 'function' ? t : leanAll(id, t)])) : v;
  window.GAME_CITY = { city, at, lean, leanAll };

  // ======================= Canal Steps: the party lands on the quay; the enemy holds the upper street =======================
  // Two ways up: the stair alley, one hex wide between leaning walls, or the lean-to and the slate roof on the right. The sides start too far apart to shoot on turn 1.
  city('showcase_city', { name: 'Canal Steps (showcase)', depth: 2,
    ground: [
      '55555555555555',
      '55555555555555',
      '55555555555555',
      '55555555555555',
      '55555555555555',
      '22222222222222',
      '22222222222222',
      '22222222222222',
      '22222222222222',
      '22222222222222',
      'wwwwwwwwwwwwww',
      'wwwwwwwwwwwwww',
      '11111111111111',
      '11111111111111',
      '11111111111111',
      '11111111111111'],
    // the alley, one hex wide, and the stair that winds up past the brick house to the roofs
    stairs: [[6, 8, 2.5, .5, -.87], [6, 7, 3, .5, -.87], [6, 6, 3.5, .5, -.87], [6, 5, 4, .5, -.87], [6, 4, 4.5, .5, -.87],
      [11, 4, 5.5, 1, 0], [12, 4, 6, 1, 0], [13, 4, 6.5, 1, 0], [13, 3, 7, .5, -.87], [13, 2, 7.5, .5, -.87], [13, 1, 8, .5, -.87], [13, 0, 8.5, .5, -.87]],
    bridges: [[3, 10, 2], [3, 11, 1.5], [9, 11, 1]],
    blocks: [
      { x: [0, 4], y: [0, 2], roof: ['s', 8], low: 'ash', up: 'plas', m: 'rtile', beam: 1, win: 'shutters', door: 'arch_door', at: .3 },
      { x: [5, 5], y: [0, 2], roof: ['flat', 9], low: 'ash', m: 'ash', gate: 1 },
      { x: [6, 7], y: [0, 1], roof: ['flat', 10], low: 'ash', m: 'ash', win: 'arch_window', crenel: 1 },
      { x: [8, 12], y: [0, 2], roof: ['s', 8], low: 'brick', up: 'plas', m: 'rshin', beam: 1, win: 'window', door: 'door', at: .62, sign: 1 },
      { x: [0, 2], y: [5, 8], roof: ['gable', 4.5], low: 'plas', m: 'rthat', beam: 1, win: 'window', door: 'door', at: .5 },
      { x: [3, 5], y: [5, 7], roof: ['flat', 6], low: 'ash', up: 'plas', m: 'deck', beam: 1, win: 'shutters', door: 'arch_door', at: .5, cloth: '#7d2b2b' },
      { x: [7, 9], y: [5, 8], roof: ['gable', 5.5], low: 'brick', up: 'plas', m: 'rtile', beam: 1, win: 'window', door: 'arch_door', at: .5, awn: '#8e2a26' },
      { x: [10, 13], y: [5, 7], roof: ['s', 4], low: 'ash', m: 'rslate', win: 'arch_window', door: 'arch_door', at: .1 },
      { x: [11, 13], y: [8, 8], roof: ['flat', 3], low: 'siding', m: 'deck' },
      { x: [0, 2], y: [14, 15], roof: ['flat', 2], low: 'ash', m: 'deck' },
      { x: [10, 13], y: [13, 15], roof: ['s', 2], low: 'siding', m: 'rthat', beam: 1 }],
    props: [[1, 0, '#'], [10, 0, '#'], [1, 6, '#'], [3, 1, '#'], [11, 2, '#'], [5, 5, 'V'], [9, 7, '#'], [12, 5, '#'], [5, 7, 'c'], [0, 9, 'c'], [5, 9, 'L'], [10, 9, 'V'], [13, 12, 'V'], [0, 12, 'V'], [0, 15, 'c'], [3, 3, 'L'], [9, 3, 'c'], [2, 12, 'L']],
    P: [[5, 14], [6, 14], [7, 14], [8, 14], [5, 15], [6, 15], [7, 15], [8, 15]],
    E: [[7, 3], [5, 3], [4, 3], [6, 3], [8, 3], [2, 3], [1, 3], [6, 2]] });
})();
