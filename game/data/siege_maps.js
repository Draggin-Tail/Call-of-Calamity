/* Siege maps (design/siege_maps.md): every castle and capital fought stage by stage on ground of its own.
   A capital: the walls, the gate, the inner ward, the last stand indoors. A castle: the walls (with the gate), the inner ward, the keep.
   C.siegeMap(node, stage) hands a stage's map to the siege (data/attacks.js, data/conquest.js). A place without maps yet uses its region's.
   P stands outside (the attacker), E inside; a player who is holding the place gets E's tiles. Pictures: scenery.js landmarks. */
(function () {
  const { build, hut, long, block, rect } = window.GAME_MAPKIT, room = window.GAME_ROOM, M = window.GAME_DATA.maps;
  const NODES = {}; // node -> its stage maps in order
  const line = (y, x0, x1) => { const o = []; for (let x = x0; x <= x1; x++) o.push([x, y]); return o; };
  const at = (list, h) => list.map(([x, y]) => [x, y, h]);
  const span = (kind, y, x0, x1, h) => [kind, at(line(y, x0, x1), h)];
  const tile = (kind, x, y, h) => [kind, [[x, y, h]]];
  function add(node, def, id) {
    const L = NODES[node] || (NODES[node] = []); id = id || 'sg_' + node + '_' + (L.length + 1);
    L.push(id); Object.assign(M[id], { siege: node }, def);
    const m = M[id];
    for (const l of m.landmarks || []) for (const t of l.under) if (!m.rocks.some(r => r + '' === t + '')) m.rocks.push(t);
  }
  // an open-air map. `shut`: scenery tiles nobody stands on (a tower under a drum, a roof edge)
  function field(node, def) {
    const id = 'sg_' + node + '_' + ((NODES[node] || []).length + 1);
    build(id, Object.assign({ noStairs: true }, def));
    const m = M[id];
    for (const t of def.shut || []) if (!m.rocks.some(r => r + '' === t + '')) m.rocks.push(t);
    m.paths.push(...def.roads || []);
    add(node, def.landmarks ? { landmarks: def.landmarks, haze: def.haze || 0 } : {}, id);
  }
  // Real water where a siege map had a drawn river (design/water.md). A moat is climbed out of with Jump 1 on the attackers' side;
  // the defenders' side may ask for Jump 2 (user, 2026-12-13).
  function flood(m, tiles, depth) {
    const K = new Set(tiles.map(String));
    m.buildings = m.buildings.filter(b => b.kind !== 'river');
    m.rocks = m.rocks.filter(r => !K.has(r + ''));
    m.water = m.water || {}; for (const [x, y] of tiles) m.water[x + ',' + y] = depth(x, y);
  }
  // a stage built as a leaning board (siege_cities.js), taken into its place in the order
  const board = (node, n) => add(node, {}, 'sg_' + node + '_' + n);
  const drum = (k, x, y, dx) => ({ k, x, y, dx, under: [[x, y], [x + 1, y], [x, y - 1], [x + 1, y - 1]] });

  // ======================= Crown Keep =======================
  // 1. The Crown Gate (look draft, as the user marked it up): a straight wall two hexes wide, a two-hex gate and bridge over the
  // gorge, a tower two levels above the wall on each side of the bridge with a stair step down to the wall, stairs behind the wall
  // ends into a shallow courtyard, the winch on the left wall, and rocks climbing to the left wall's end (every gap needs Jump 2).
  board('crown_keep', 1);

  // 2. City streets: a plain battle in a back quarter of the city (no objective of its own). Low pitched roofs with pale stone edges
  // and ridges, narrow paved lanes, a small yard with a fountain, porches and crate stacks as the ways up, and timber lying about.
  board('crown_keep', 2);

  // 3. The inner ward, to the user's colour plan over their reference: bridge and sunken garden 1, promenade 2, side walks 3,
  // plaza 4, terraces 6, with stairs only where painted. Each row below is its left half (and the middle tile on even rows);
  // the map is mirrored, so odd rows leave their last tile out.
  // g garden, d bridge deck, G promenade, T side walk, B plaza, P terrace, r#.# stair, h# hedge or balustrade, x palace, w river, l bridge rail
  { const W = 17, plan = [
      'P P P P m9 n11 n11 n11 n11',          'P P P m10 m10 n11 n12 n13',
      'P q15 q15 m10 m10 n11 n11 n12.5 n13', 'P q15 q15 m10 m10 n11 n12 n13',
      'P P P m10 m10 m13 m11 m12 m13',        'P P P P h5 h5 r5 r5',          'P P P P h5 h5 r4.5 r4.5 r4.5', 'P P P P h4 B B B',
      'P P P P r5.5 r5.5 B B B',  'h4 h4 h4 h4 r4.5 r4.5 B B',    'B B B B B B B B B',            'h4 h4 h4 h4 B B B B',
      'h3 r3.5 r3.5 B B B B B B', 'r3.5 r3.5 h3 B B B B B',       'T g g B r3.5 r3 r2.5 L L',     'T g g g g g g r1.5',
      'T h1 g g g g g g g',       'T g g g g g g g',              'h2 r2.5 r2.5 g g g g g g',     'h2 r2.5 r2.5 g r1.5 r1.5 h1 r1.5',
      'G G G G G G G G G',        'G G G G G G G G',              'G G G G G G G G G',            'h2 h2 h2 h2 h2 l r1.5 r1.5',
      'w w w w w l r1.5 r1.5 r1.5', 'w w w w w l d d',            'w w w w w l d d d',            'w w w w w l d d',
      'w w w w w l d d d',        'w w w w w l d d',              'w w w w w l d d d',            'w w w w w l d d' ];
    const H = plan.length, D = 4, kinds = { g: ['lawn', 1], d: ['street', 1], G: ['street', 2], T: ['court', 3], B: ['court', 4], P: ['court', 6], x: ['court', 6], L: ['court', 2], w: ['river', 0], l: ['paving', 2] };
    const groups = new Map(), shut = [], stairs = [], voids = [];
    const tree = [[8, 6], [7, 5], [8, 5]], pool = [[8, 12], [7, 13], [8, 13], [8, 14]], house = [[2, 11], [13, 11]].slice(0, 1);
    const solid = new Set(tree.concat(pool, house).map(String));
    plan.forEach((line, y) => { const half = line.split(' '), odd = y & 1, full = half.concat((odd ? half.slice() : half.slice(0, -1)).reverse());
      full.forEach((c, x) => { const stair = c[0] === 'r', hedge = c[0] === 'h', pal = c[0] === 'm' ? 'palace' : c[0] === 'n' ? 'palroof' : c[0] === 'q' ? 'paltower' : null;
        const [kind, h] = pal ? [pal, +c.slice(1)] : stair ? ['steps', +c.slice(1)] : hedge ? ['lawn', +c.slice(1)] : kinds[c], k = kind + ' ' + h;
        if (!groups.has(k)) groups.set(k, [kind, h, []]); groups.get(k)[2].push([x, y]);
        if (pal || hedge || c === 'x' || c === 'w' || c === 'l' || solid.has(x + ',' + (y - D))) shut.push([x, y]);
        if (stair) { const q = x < 8 ? -1 : 1, edge = x < 3 || x > 13; // which way each flight climbs, so its treads lie square to it
          const way = y === 10 + D && !edge ? [q, 0] : [0, -1];
          stairs.push([x, y, way[0], way[1]]); } });
      if (odd) voids.push([W - 1, y]); });
    const parts = [...groups.values()].map(([kind, h, t]) => [kind, at(t, h), [-1, -1, -1]]);
    const L = (k, list, dxw) => list.map(([x, y]) => ({ k, x, y: y + D, dx: dxw || 0, under: [] }));
    const both = list => list.flatMap(([x, y]) => { const m = (y & 1 ? 15 : 16) - x; return m === x ? [[x, y]] : [[x, y], [m, y]]; });
    const down = l => l.map(([x, y]) => [x, y + D]);
    field('crown_keep', { name: 'Crown Keep: the inner ward', theme: 'stone', size: [W, H],
      ground: g => g.list(voids, '.'), buildings: parts, props: [], shut,
      landmarks: [{ k: 'bare_tree', x: 7, y: 7, dx: .87, under: [] },
        { k: 'garden_pool', x: 8, y: 14, dx: 0, under: [] }, { k: 'gazebo', x: 2, y: 11, dx: 0, under: [] },
        { k: 'moon_ponds', x: 12, y: 13, dx: .87, under: [] }]
        .map(l => ({ ...l, y: l.y + D })).concat([[1, 2], [14, 2], [1, 3], [14, 3]].slice(0, 2).map(([x, y]) => ({ k: 'tower_spire', x, y: y + 1, dx: x < 8 ? .87 : -.87, under: [] })))
        .concat(L('angel', both([[2, 1]])), L('iron_lamp', both([[6, 3], [0, 4], [4, 9], [0, 16], [5, 18]])),
          L('hedge', both([[4, 1], [5, 1], [4, 2], [5, 2], [4, 3], [0, 5], [0, 7], [2, 9], [3, 11], [1, 12], [4, 13], [5, 14], [0, 14], [0, 15], [6, 15], [1, 19], [3, 19]])),
          L('bench', both([[5, 12]])), L('bridge_pier', both([[5, 22], [5, 26]])),
          L('river_banner', both([[0, 20], [2, 20]])).map(l => ({ ...l, dx: l.x < 8 ? .87 : -.87 })), L('swans', [[13, 24], [2, 25]])),
      P: down([[7, 23], [8, 23], [7, 24], [8, 24], [9, 24], [6, 23], [9, 23], [8, 22]]),
      E: down([[4, 6], [12, 6], [6, 6], [10, 6], [6, 8], [10, 8], [7, 8], [9, 8]]) });
    const m = M.sg_crown_keep_3;
    // the river round the bridge is the ward's moat: landing steps up through the bridge rail on each side, halfway and at the very bottom, and a gap in the
    // promenade balustrade for a defender with Jump 2
    flood(m, m.buildings.filter(b => b.kind === 'river').flatMap(b => b.tiles), () => 3);
    for (const [x, y, h] of [[5, 28, 1], [11, 28, 1], [5, 31, 1], [10, 31, 1], [2, 23, 2], [13, 23, 2]]) { m.heights[y][x] = h; m.rocks = m.rocks.filter(r => r[0] !== x || r[1] !== y); }
    m.head = 3; m.face = { '8,4,2': 'doorR', '8,4,3': 'doorL', '1,3,2': 'banner', '14,3,3': 'banner' }; m.stairs = stairs; m.rails = true;
    m.slopes = stairs.map(([x, y]) => [x, y, m.heights[y][x]]);   // the flights are ramps: stepped to look at, free to walk
    // each flight as one piece: from the foot to the head [col, row, level], its width, and the tiles under it
    const mir = f => ({ ...f, from: [16 - f.from[0], f.from[1], f.from[2]], to: [16 - f.to[0], f.to[1], f.to[2]], tiles: f.tiles.map(([x, y]) => [(y & 1 ? 15 : 16) - x, y]) });
    const side = [
      { from: [5.25, 5.45, 4], to: [3.55, 3.75, 6], w: 2.5, y: 5, tiles: [[4, 4], [5, 4], [4, 5], [5, 5]] },          // plaza to the terrace
      { from: [.35, 9.9, 3], to: [2.3, 7.9, 4], w: 2.1, y: 9, tiles: [[1, 8], [2, 8], [0, 9], [1, 9]] },              // side walk to the plaza
      { from: [6.55, 10, 2], to: [3.45, 10, 4], w: 1.5, y: 10, tiles: [[4, 10], [5, 10], [6, 10]] },                  // the split stair, one arm
      { from: [2.65, 15.55, 2], to: [.9, 13.6, 3], w: 2.1, y: 15, tiles: [[1, 14], [2, 14], [1, 15], [2, 15]] },      // promenade to the side walk
      { from: [5, 14.55, 1], to: [5, 15.55, 2], w: 3, y: 15, tiles: [[4, 15], [5, 15]] }];                            // garden steps
    const mid = [
      { from: [8, 2.55, 4], to: [8, .55, 6], w: 6.6, y: 2, tiles: [[6, 1], [7, 1], [8, 1], [9, 1], [6, 2], [7, 2], [8, 2], [9, 2], [10, 2], [6, 2]] },
      { from: [8, 11.55, 1], to: [8, 10.5, 2], w: 2.9, y: 11, tiles: [[7, 11], [8, 11]] },
      { from: [8, 14.55, 1], to: [8, 15.55, 2], w: 3, y: 15, tiles: [[7, 15], [8, 15]] },
      { from: [8, 20.5, 1], to: [8, 18.55, 2], w: 6, y: 20, tiles: [[6, 19], [7, 19], [8, 19], [9, 19], [6, 20], [7, 20], [8, 20], [9, 20], [10, 20]] }];
    m.flights = side.concat(side.map(mir), mid).map(f => ({ ...f, y: f.y + D, from: [f.from[0], f.from[1] + D, f.from[2]], to: [f.to[0], f.to[1] + D, f.to[2]], tiles: down(f.tiles) })).map(f => ({ ...f, base: Math.min(f.from[2], f.to[2]), tiles: f.tiles.filter(([x, y]) => stairs.some(s => s[0] === x && s[1] === y)) }));
    // each flight is cut to its own hexes (user, 2026-12-25: "stairs that don't fit"; drawn by stairs.js): a: the way it climbs, on one of the twelve directions of the
    // hexes; s0, s1: where its first and last steps lie along a. A hex stands at the height its middle has on the flight, so nobody floats or sinks
    for (const f of m.flights) { const dx = (f.to[0] - f.from[0]) * Math.sqrt(3), dy = (f.to[1] - f.from[1]) * 1.5, n = Math.round(Math.atan2(dy, dx) / (Math.PI / 6)), an = n * Math.PI / 6, a = [Math.cos(an), Math.sin(an)];
      const S = f.tiles.map(([x, y]) => (x + .5 * (y & 1)) * Math.sqrt(3) * a[0] + y * 1.5 * a[1]), e = n % 2 ? .5 : Math.sqrt(3) / 2; Object.assign(f, { a, s0: Math.min(...S) - e, s1: Math.max(...S) + e });
      f.tiles.forEach(([x, y], i) => { m.heights[y][x] = Math.round((f.from[2] + (f.to[2] - f.from[2]) * (S[i] - f.s0) / (f.s1 - f.s0)) * 4) / 4; }); }
    m.slopes = m.slopes.map(([x, y]) => [x, y, m.heights[y][x]]);
    m.mood = 'rgba(255,206,110,.12)';
    m.glow = [[8, 6, 5, 7, '255,226,160', .22], [8, 23, 2, 8, '255,226,160', .14]]; }

  // 4. The throne hall (data/hall_maps.js)
  board('crown_keep', 4);

  // ======================= Gildhaven (draft) =======================
  // 1. The water gate: a stone wall across the town built of tiles, a two-hex gap closed by doors that stand on the hex edges (a thin screen, solid from
  // every side), a stone bridge over the moat, a tower beside the gate, stairs up the wall inside, and a thatched lean-to outside the west end
  // that climbs to within a jump of the wall top (the sneaky way up).
  board('river_cities', 1); // the attackers' bank is low, so it doesn't hide the moat

  // 2. Canal streets, FFT style (studied from design/map_inspiration.md): chunky blocks, one sloped roof each, a climb up the west bank
  // (thatched lean-to, then a tile-roofed house, with a stone chapel block behind), a solid timber store and a wharf on the east, a canal with one ford.
  board('river_cities', 2); // a canal, not a moat: a knee-deep ford, deep elsewhere

  // 3. The merchants' ward: a wide stone guildhall at the back on a raised terrace with a flight of steps up to it, a basin with a footbridge on
  // the east, a thatched-roof lean-to on the west to climb by, a lawn mound at the front. Terrace edges are drops you can jump.
  board('river_cities', 3);

  // 4. The counting hall (data/hall_maps.js)
  board('river_cities', 4);


  // ---- Vol'Dun, capital of the Ascendant Synod: a pale hill city of towers, brass and herb terraces (not volcanic: plains and hills) ----
  // 1. The pilgrims' gate: the city stands on a raised platform; the approach climbs two garden terraces to a forecourt under the wall. Stairs inside
  // climb to the wall top (winch for the gate there); outside, a thatched lean-to on the west and a timber barn on the east climb to within a jump of it.
  board('voldun', 1);

  // 2. The switchback lanes: a hillside street climbing five tiers; each tier has a block of houses with a gap at alternating ends, so the way up zigzags.
  board('voldun', 2);

  // 3. The Sunwheel cloister: an arcade ring round a garden courtyard (open north and south, stairs up to its flat roof), the Sunwheel chapel behind,
  // a bell tower beside it and pilgrims' lodgings across the way.
  board('voldun', 3);

  // 4. The orrery chamber (data/hall_maps.js)
  board('voldun', 4);


  // ======================= Outlaw's Rest (the Broken Banner's capital) =======================
  // A hidden forest camp round a hollow oak: log and canvas, torn red cloth, no stone anywhere. Real terrain (dirt and roots), not paving.
  // 1. The stockade: a plain one-hex log wall, 3 high, with the gate near the east end, a stream and ford below, timber stairs up the inside, and a rocky
  // bluff on the east (jump onto it, climb, cross the fallen log) that leads onto the wall top beside the winch (the sneaky way in).
  board('outlaws_rest', 1);

  // 2. The camp: a bowl in the forest with a fire at the bottom, a broken ring of wagons, tents, a thatched hut to climb, a longhouse on the west rim and
  // a dark-red cook deck; no streets, just trodden earth.
  board('outlaws_rest', 2);

  // 3. The hollow oak: a hexagonal trunk with a hexagonal timber deck round it, reached by plank stairs west and east; huts and tents on the ground below.
  board('outlaws_rest', 3);

  // 4. Inside the oak (data/hall_maps.js)
  board('outlaws_rest', 4);

  window.GAME_SIEGE_MAPS = NODES;
})();
