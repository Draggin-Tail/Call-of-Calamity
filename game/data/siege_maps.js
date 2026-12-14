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
  const drum = (k, x, y, dx) => ({ k, x, y, dx, under: [[x, y], [x + 1, y], [x, y - 1], [x + 1, y - 1]] });

  // ======================= Crown Keep =======================
  // 1. The Crown Gate (look draft, as the user marked it up): a straight wall two hexes wide, a two-hex gate and bridge over the
  // gorge, a tower two levels above the wall on each side of the bridge with a stair step down to the wall, stairs behind the wall
  // ends into a shallow courtyard, the winch on the left wall, and rocks climbing to the left wall's end (every gap needs Jump 2).
  { const W = 16, H = 13, row = (y, x0, x1) => line(y, x0, x1), flip = list => list.map(([x, y, h]) => [15 - x, y, h]);
    const grade = [[4, 4, 4.5], [5, 4, 5], [5, 5, 5.5]], stair = [...grade, ...flip(grade)]; // half-level steps up to each tower
    const walls = [...row(3, 0, 6), ...row(3, 9, 15), ...row(4, 0, 3), ...row(4, 6, 6), ...row(4, 9, 9), ...row(4, 12, 15), [6, 5], [9, 5]];
    const towers = [[5, 6], [6, 6], [9, 6], [10, 6], [5, 7], [6, 7], [9, 7], [10, 7]];
    // the cliff shelf, a jump from the bridge: 3 under the wall, its last two hexes sloping up to 2 under; the right one is for show
    const ledge = [[5, 8, 1], [4, 7, 1], [4, 6, 1], [4, 5, 1], [3, 5, 1], [2, 5, 1], [1, 5, 1.5], [0, 5, 2]], show = flip(ledge);
    const deck = []; for (let y = 3; y <= 10; y++) deck.push([7, y], [8, y]);
    deck.push(...row(11, 6, 9), ...row(12, 6, 9));
    const back = [[0, 2, 1.5], [1, 2, 1], [2, 2, .5], [15, 2, 1.5], [14, 2, 1], [13, 2, .5]];
    const built = new Set([...walls, ...stair, ...towers, ...deck, ...ledge, ...show].map(([x, y]) => x + ',' + y));
    field('crown_keep', { name: 'Crown Keep: the Crown Gate', theme: 'stone', size: [W, H],
      ground: g => {
        g.fill(0, 0, W, 3, '2');
        // below the walls: green banks and the river that guards the king's door
        for (let y = 3; y < H; y++) for (let x = 0; x < W; x++)
          g.list([[x, y]], built.has(x + ',' + y) ? '0' : (y === 8 && (x === 6 || x === 9)) || y === 9 || y === 10 || (y === 11 && (x < 3 || x > 12)) ? 'w' : (x * 7 + y * 5) % 11 === 0 ? 'b' : (x + y * 2) % 7 === 0 ? 'r' : 't');
        g.list([[0, 0], [1, 0], [3, 0], [12, 0], [14, 0], [15, 0], [0, 1], [3, 1], [12, 1], [15, 1]], 't'); g.list([[6, 2], [9, 2]], 'f'); g.list([[5, 1], [10, 1]], 'n');
      },
      buildings: [
        ['royal', at(deck.filter(([x, y]) => y > 3), 1), [-1, -1, -1]], ['royal', [[7, 3, 1.5], [8, 3, 1.5]], [-1, -1, -1]], // the way in slopes up behind the gate
        ['royalpar', [...at(walls, 4), ...stair]], // one wall top, stairs and all: battlements only round its outline
        ['royalpar', at(towers, 6), [-1, -1, -1]],
        ['scaffold', back],
        ['crag', [...ledge, ...show], [-1, -1, -1]]],
      props: [[10, 8, 'b'], [11, 6, 'b']],
      shut: show.map(([x, y]) => [x, y]),
      landmarks: [{ k: 'winch', x: 2, y: 3, under: [] }, { k: 'causeway', x: 7, y: 10, dx: 1.3, under: [] }, { k: 'tower_banner', x: 5, y: 7, dx: .87, under: [] }, { k: 'tower_banner', x: 9, y: 7, dx: .87, under: [] }]
        .concat([1, 3, 12, 14].map(x => ({ k: 'wall_banner', x, y: 4, under: [] }))),
      P: [...row(11, 6, 9), ...row(12, 6, 9)],
      E: [[0, 3], [1, 3], [3, 3], [5, 3], [10, 3], [12, 3], [13, 3], [14, 3]] });
    const m = M.sg_crown_keep_1;
    m.gate = { name: 'Crown Gate', tiles: [[7, 3], [8, 3]], winch: [2, 3], hp: 6 };
    m.edgeWalls = [[7, 3, 7, 4, 'g'], [7, 3, 8, 4, 'g'], [8, 3, 8, 4, 'g']]; m.edgeH = 3; // the doors stand on the edges south of the gate hexes
    m.mood = 'rgba(255,176,90,.08)';
    m.stairs = [[4, 4, 1, 0], [5, 4, 1, 0], [5, 5, .5, .87], [11, 4, -1, 0], [10, 4, -1, 0], [10, 5, -.5, .87]];
    for (let y = 0; y < 3; y++) for (let x = 0; x < W; x++) if (!m.rocks.some(r => r[0] === x && r[1] === y) && !back.some(t => t[0] === x && t[1] === y)) m.paved.push([x, y]);
    // the royal road: a red runner from the head of the causeway through the gate into the courtyard
    m.rug = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].flatMap(y => [[7, y], [8, y]]); m.rugColor = ['rgba(122,24,36,.74)', '#d9ae4e'];
    m.glow = [[6, 2], [9, 2]].map(([x, y]) => [x, y, 3, 3, '255,160,70', .35]); }

  // 2. City streets: a plain battle in a back quarter of the city (no objective of its own). Low pitched roofs with pale stone edges
  // and ridges, narrow paved lanes, a small yard with a fountain, porches and crate stacks as the ways up, and timber lying about.
  { const W = 15, H = 17, row = (y, x0, x1) => line(y, x0, x1);
    // the L-shaped house: its ridge turns the corner with it
    const ell = [...row(7, 1, 5), ...row(8, 1, 5), ...row(9, 1, 5), ...row(10, 2, 4), ...row(11, 2, 9), ...row(12, 2, 9), ...row(13, 2, 9)];
    const ridge = new Set([...row(8, 2, 3), [3, 9], [3, 10], [3, 11], ...row(12, 4, 8)].map(t => t + ''));
    const roofs = [
      long('cityroof', 3, 1, 8, 2, 2.5),
      long('cityroofd', 12, 1, 3, 2, 2.5), long('cityroofd', 12, 6, 3, 3, 3.5), long('cityroofr', 12, 9, 3, 2, 2.5),
      ['cityroof', ell.map(t => [...t, ridge.has(t + '') ? 2.5 : 2])],
      ['cityroofr', [...at(row(15, 4, 9), 2), ...at(row(16, 4, 9), 2.5)]],
      ['terrace', at([...rect(0, 0, 1, 3), ...rect(0, 14, 2, 2)], 1), [-1, -1, -1]], // raised gardens
      ['steps', at([[7, 4], [8, 4], [11, 9], [11, 10]], 1), [-1, -1, -1]], // stone porches
      ['crates', at([[0, 9], [10, 12], [11, 1], [3, 15]], 1), [-1, -1, -1]],
      ['fountain', [[8, 8, 0]], [-1, -1, -1]]];
    const built = new Set(roofs.flatMap(r => r[1].map(([x, y]) => x + ',' + y)));
    const street = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!built.has(x + ',' + y)) street.push([x, y]);
    field('crown_keep', { name: 'Crown Keep: the city streets', theme: 'stone', size: [W, H],
      ground: g => {},
      buildings: [...roofs, ['street', at(street, 0), [-1, -1, -1]]],
      props: [[1, 0, 'c'], [11, 0, 'c'], [2, 5, 'c'], [6, 10, 'c'], [10, 7, 'c'], [14, 12, 'c'], [2, 15, 't'], [11, 12, 't'], [0, 11, 't'], [14, 5, 't'], [0, 6, 't'], [14, 7, 'c'], [5, 10, 'c']],
      landmarks: [[4, 1], [9, 3], [13, 1], [13, 6], [1, 7], [14, 10], [5, 13], [8, 16]].map(([x, y]) => ({ k: 'chimney', x, y, under: [] }))
        .concat([[6, 5], [9, 5], [6, 9], [10, 10], [2, 4], [13, 12], [7, 14], [1, 12]].map(([x, y]) => ({ k: 'planter', x, y, under: [] })),
          [[5, 6], [11, 7], [11, 12], [2, 14]].filter(([x, y]) => !(x === 11 && y === 12)).map(([x, y]) => ({ k: 'lamp', x, y, under: [] })),
          [{ k: 'city_fountain', x: 8, y: 8, under: [] }, { k: 'pennants', x: 8, y: 6, under: [] }],
          [[0, 1], [0, 15], [1, 14]].map(([x, y]) => ({ k: 'planter', x, y, under: [] }))),
      P: [...row(14, 11, 14), ...row(15, 11, 14)],
      E: [[1, 4], [2, 4], [1, 5], [3, 5], [11, 2], [11, 3], [11, 4], [10, 5]] });
    const m = M['sg_crown_keep_2'];
    m.mood = 'rgba(255,206,130,.08)';
    m.glow = [[7, 8, 2, 5, '255,222,150', .3], [8, 5, 2, 3, '255,222,150', .18]];
    // a warm inlaid circle of paving round the fountain
    const hexd = (a, b, c, d) => { const q = (x, y) => x - (y - (y & 1)) / 2, dq = q(a, b) - q(c, d), dr = b - d; return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2; };
    m.rug = street.filter(([x, y]) => hexd(x, y, 8, 8) <= 2); m.rugColor = ['rgba(176,92,60,.26)', 'rgba(240,222,170,.75)']; }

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
          L('river_banner', both([[0, 20], [2, 20]])), L('swans', [[13, 24], [2, 25]])),
      P: down([[7, 23], [8, 23], [7, 24], [8, 24], [9, 24], [6, 23], [9, 23], [8, 22]]),
      E: down([[4, 6], [12, 6], [6, 6], [10, 6], [6, 8], [10, 8], [7, 8], [9, 8]]) });
    const m = M.sg_crown_keep_3;
    // the river round the bridge is the ward's moat: landing steps up through the bridge rail on each side, halfway and at the very bottom, and a gap in the
    // promenade balustrade for a defender with Jump 2
    flood(m, m.buildings.filter(b => b.kind === 'river').flatMap(b => b.tiles), () => 4);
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
    m.mood = 'rgba(255,206,110,.12)';
    m.glow = [[8, 6, 5, 7, '255,226,160', .22], [8, 23, 2, 8, '255,226,160', .14]]; }

  // 4. The throne hall, after the user's reference: an apse of tall gold lattice windows, the chair between two great winged
  // statues on the high dais, chevron stairs down to a pointed landing, one stair on to the nave, a railed balcony down each
  // side with its own stair, griffins by the entrance steps and great columns in the walls. Mirrored; odd rows drop a tile.
  // Levels: entrance 1, nave 2, landing and balconies 4, dais 5.
  { const W = 15, H = 20, voids = [], rows = [], kinds = {}, rug = [], stairs = [];
    const midOf = (x, y) => x + (y & 1 ? .5 : 0) - 7;
    const cell = (d, r) => { // [level, stair?]
      if ((r === 0 && d > 4.5) || (r === 1 && d > 5.5)) return null;
      if (r === 4 && d <= 3.5) return [4.5, 1];
      if (r <= 3 || (r === 4 && d <= 4.5)) return [d <= 4.5 ? 5 : 4];
      if (d <= 1.5 && (r === 10 || r === 11)) return [r === 10 ? 3.5 : 2.5, 1];
      if (r <= 6 || (r === 7 && d <= 5) || (r === 8 && d <= 4) || (r === 9 && d <= 2.5)) return [4];
      if (d >= 4.5 && r >= 11 && r <= 13) return [4];
      if (d >= 4.5 && (r === 14 || r === 15)) return [r === 14 ? 3.5 : 2.5, 1];
      if (r === 17 && d <= 3.5) return [1.5, 1];
      return [r >= 17 ? 1 : 2]; };
    for (let y = 0; y < H; y++) { let line = '';
      for (let x = 0; x < W; x++) { if (x === W - 1 && y & 1) { voids.push([x, y]); line += '0'; continue; }
        const mid = midOf(x, y), d = Math.abs(mid), c = cell(d, y);
        if (!c) { voids.push([x, y]); line += '0'; continue; }
        const [h, stair] = c; line += stair ? 'ABCDE'[h - .5] : h;
        if (stair) stairs.push([x, y, 0, -1]);
        const runner = (d <= 1 && (y <= 11 || y >= 16)) || (d >= 5.5 && d <= 6 && y >= 11 && y <= 15);
        if (runner && !(y === 0)) rug.push([x, y]);
        const tiled = (y <= 9 && d <= 6) || (y > 9 && y < 17 && d <= 2.5), q = x - (y >> 1), grey = ((q - y) % 3 + 3) % 3 === 0;
        const k = stair ? 'octw' : tiled ? (grey ? 'octg' : 'octw') : 'veined'; (kinds[k] || (kinds[k] = [])).push([x, y]); }
      rows.push(line); }
    const sym = (d, y) => { const o = []; for (let x = 0; x < W - (y & 1); x++) if (Math.abs(Math.abs(midOf(x, y)) - d) < .26) o.push([x, y]); return o; };
    const back = ds => ds.flatMap(d => sym(d, 0)), front = ds => ds.flatMap(d => sym(d, H - 1));
    room('sg_crown_keep_4', { name: 'Crown Keep: the throne hall', theme: 'hall', rows,
      shell: { top: 13, base: 0, pale: true, tall: 4.2, glass: 'gold', sun: true, cloth: '#c25a30', tint: 'rgba(232,222,206,.5)',
        windows: back([0, 1, 3, 4]).concat(front([4.5, 5.5]), [[0, 8], [14, 8], [0, 16], [14, 16]]),
        banners: back([2]).concat(front([3.5]), [[0, 12], [14, 12]]) },
      rugColor: ['rgba(196,88,46,.93)', '#e3b455'], mood: 'rgba(255,196,110,.1)',
      P: [[7, 18], [6, 18], [8, 18], [5, 18], [9, 18], [6, 19], [7, 19], [4, 18]],
      E: [[7, 2], [6, 2], [8, 2], [5, 2], [9, 2], [4, 2], [10, 2], [7, 3]] }); // the leader first, before the chair
    const m = M.sg_crown_keep_4, gone = new Set(voids.map(String));
    m.voids = voids; m.rocks = m.rocks.filter(t => !gone.has(String(t)));
    m.heights[0][7] = 5; m.props['7,0'] = 'j'; m.rocks.push([7, 0]); // the chair itself, at the head of the apse
    m.buildings = Object.entries(kinds).map(([kind, tiles]) => ({ kind, tiles }));
    m.rug = rug; m.stairs = stairs; m.rails = true; m.head = 2;
    const on = (rs, lo, hi) => stairs.filter(([x, y]) => rs.includes(y) && Math.abs(midOf(x, y)) >= lo && Math.abs(midOf(x, y)) <= hi).map(s => [s[0], s[1]]);
    const arm = (c, y0, z0, y1, z1, w, y, tiles) => ({ from: [c, y0, z0], to: [c, y1, z1], w, y, tiles, base: Math.min(z0, z1) });
    const left = t => t.filter(([x, y]) => midOf(x, y) < 0), right = t => t.filter(([x, y]) => midOf(x, y) > 0);
    m.flights = [arm(7, 4.55, 4, 3.55, 5, 7.2, 4, on([4], 0, 3.5)),
      arm(7, 11.55, 2, 9.55, 4, 4, 11, on([10, 11], 0, 1.5)),
      arm(1.3, 15.55, 2, 13.55, 4, 3, 15, left(on([14, 15], 4.5, 8))), arm(12.7, 15.55, 2, 13.55, 4, 3, 15, right(on([14, 15], 4.5, 8))),
      arm(7, 17.55, 1, 16.55, 2, 8, 17, on([17], 0, 3.5))];
    m.glow.push([7, 1, 7, 7, '255,230,170', .26], [7, 11, 2, 7, '255,226,160', .12], [7, 18, 2, 6, '255,226,160', .12]);
    delete m.scene;
    const mirror = (k, d, y) => sym(d, y).map(([x]) => ({ k, x, y, dx: 0, under: [[x, y]] }));
    const [aL, aR] = sym(4, 4), [gL, gR] = sym(4.5, 17), mark = (k, [x, y]) => ({ k, x, y, dx: 0, under: [[x, y]] });
    add('crown_keep', { landmarks: [mark('angel_great_l', aL), mark('angel_great_r', aR), mark('griffin_l', gL), mark('griffin_r', gR),
      ...mirror('green_chair', 2.5, 1), ...mirror('green_chair', 3.5, 1),
      ...mirror('palm', 5.5, 5), ...mirror('palm', 5.5, 11),
      ...mirror('iron_lamp', 2, 8),
      ...mirror('great_column', 6.5, 3), ...mirror('great_column', 7, 8), ...mirror('great_column', 7, 18),
      { k: 'hall_doors', x: 7, y: H - 1, dx: -.87, under: [] }] }, 'sg_crown_keep_4'); }

  // ======================= Gildhaven (draft) =======================
  // 1. The water gate: a stone wall across the town built of tiles, a two-hex gap closed by doors that stand on the hex edges (a thin screen, solid from
  // every side), a stone bridge over the moat, a tower beside the gate, stairs up the wall inside, and a thatched lean-to outside the west end
  // that climbs to within a jump of the wall top (the sneaky way up).
  { const W = 10, H = 14, R = (x, y, w, h) => rect(x, y, w, h), sub = (l, o) => l.filter(([x, y]) => !o.some(([a, c]) => a === x && c === y));
    const gateT = [[4, 3], [5, 3]], gateE = [[4, 3, 4, 4], [4, 3, 5, 4], [5, 3, 5, 4]], tower = R(6, 3, 2, 2), wallT = [...R(0, 3, 4, 2), ...R(8, 3, 2, 2)];
    const water = R(0, 8, 10, 2), bridge = R(4, 8, 2, 2);
    const stairsW = [[3, 2, 2], [2, 2, 3], [1, 2, 4], [0, 2, 5]], stairsE = [[6, 2, 2], [7, 2, 3], [8, 2, 4], [9, 2, 5]];
    const chapel = R(0, 0, 3, 2), chapelRidge = R(0, 0, 3, 1), store = R(7, 0, 3, 2), storeRidge = R(7, 0, 3, 1);
    const lean = R(0, 5, 2, 2), leanRidge = R(0, 5, 2, 1);
    const crates = [[7, 6], [2, 11], [8, 12]], grass = sub(R(0, 10, 10, 4), [[4, 10], [5, 10], ...crates]);
    const roofs = [['chapel', [...at(sub(chapel, chapelRidge), 4), ...at(chapelRidge, 5)]], ['barn', [...at(sub(store, storeRidge), 3), ...at(storeRidge, 4)]],
      ['cottage', [...at(sub(lean, leanRidge), 2), ...at(leanRidge, 3)]]];
    const taken = new Set([...water, ...wallT, ...tower, ...gateT, ...stairsW, ...stairsE, ...roofs.flatMap(r => r[1]), ...grass, ...crates].map(t => t[0] + ',' + t[1])), floor = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!taken.has(x + ',' + y)) floor.push([x, y]);
    field('river_cities', { name: 'Gildhaven: the water gate', theme: 'stone', size: [W, H], ground: g => {},
      buildings: [...roofs, ['royalpar', at(wallT, 5)], ['royalpar', at(tower, 7), [-1, -1, -1]], ['steps', [...stairsW, ...stairsE], [-1, -1, -1]],
        ['river', at(sub(water, bridge), 0), [-1, -1, -1]], ['bridge', at(bridge, 1), [-1, -1, -1]], ['lawn', at(grass, 1), [-1, -1, -1]],
        ['street', at([...floor, ...gateT], 1), [-1, -1, -1]], ['crates', at(crates, 2), [-1, -1, -1]]],
      shut: [...sub(water, bridge), ...chapel, ...store, ...tower, ...crates], props: [],
      landmarks: [{ k: 'winch', x: 1, y: 3, under: [] }, { k: 'chimney', x: 1, y: 0, under: [] },
        ...[[3, 6], [6, 6], [3, 1], [6, 1]].map(([x, y]) => ({ k: 'lamp', x, y, under: [] })), { k: 'pennants', x: 5, y: 5, under: [] }],
      P: [...line(12, 1, 4), ...line(13, 1, 4)].map(([x, y]) => [x + 2, y]), E: [...line(0, 3, 6), ...line(1, 3, 6)] });
    const m = M[NODES.river_cities[NODES.river_cities.length - 1]]; m.gate = { name: 'Water Gate', tiles: gateT, winch: [1, 3], hp: 6 }; m.edgeWalls = gateE.map(e => [...e, 'g']); m.edgeH = 4; m.mood = 'rgba(255,214,150,.08)';
    // the moat, its inner bank two up except at the bridge head
    flood(m, sub(water, bridge), () => 4); for (let x = 0; x < W; x++) if (x !== 4 && x !== 5) m.heights[7][x] = 2;
    for (let y = 10; y < H; y++) for (let x = 0; x < W; x++) m.heights[y][x] -= 1; } // the attackers' bank is low, so it doesn't hide the moat

  // 2. Canal streets, FFT style (studied from design/map_inspiration.md): chunky blocks, one sloped roof each, a climb up the west bank
  // (thatched lean-to, then a tile-roofed house, with a stone chapel block behind), a solid timber store and a wharf on the east, a canal with one ford.
  { const W = 10, H = 14, R = (x, y, w, h) => rect(x, y, w, h), sub = (l, o) => l.filter(([x, y]) => !o.some(([a, c]) => a === x && c === y));
    const water = R(4, 2, 2, 10), ford = R(4, 7, 2, 2);
    const chapel = R(0, 0, 3, 3), chapelRidge = R(0, 0, 3, 1);
    const house = R(0, 3, 3, 2), houseRidge = R(0, 3, 3, 1);
    const lean = R(0, 5, 3, 2), leanRidge = R(0, 5, 3, 1);
    const store = R(7, 2, 3, 3), storeRidge = R(7, 2, 3, 1);
    const wharf = R(7, 5, 3, 2), dock = R(8, 5, 2, 1);
    const roofs = [['chapel', [...at(sub(chapel, chapelRidge), 5), ...at(chapelRidge, 6)]], ['house', [...at(sub(house, houseRidge), 3), ...at(houseRidge, 4)]],
      ['cottage', [...at(sub(lean, leanRidge), 2), ...at(leanRidge, 3)]], ['barn', [...at(sub(store, storeRidge), 4), ...at(storeRidge, 5)]],
      ['barge', at(sub(wharf, dock), 2)], ['cityflat', at(dock, 3)]];
    const mound = [['lawn', at([...R(6, 9, 4, 1), ...R(6, 10, 2, 1)], 2)], ['lawn', at(R(8, 10, 2, 1), 3)]];
    const crates = [[1, 9], [3, 10], [7, 12]];
    const taken = new Set([...water, ...roofs.flatMap(r => r[1]), ...mound.flatMap(r => r[1]), ...crates].map(t => t[0] + ',' + t[1])), floor = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!taken.has(x + ',' + y)) floor.push([x, y]);
    field('river_cities', { name: 'Gildhaven: the canal streets', theme: 'stone', size: [W, H], ground: g => {},
      buildings: [...roofs, ...mound, ['river', at(water, 0), [-1, -1, -1]], ['street', at(floor, 1), [-1, -1, -1]], ['crates', at(crates, 2), [-1, -1, -1]]],
      shut: [...sub(water, ford), ...chapel, ...store, ...crates], props: [],
      landmarks: [[1, 0], [8, 3]].map(([x, y]) => ({ k: 'chimney', x, y, under: [] }))
        .concat([[3, 7], [6, 7], [3, 11], [6, 1]].map(([x, y]) => ({ k: 'lamp', x, y, under: [] })), [{ k: 'pennants', x: 5, y: 7, under: [] }],
          [[0, 7], [6, 12], [3, 0]].map(([x, y]) => ({ k: 'planter', x, y, under: [] }))),
      P: [...line(13, 1, 8)], E: [...line(0, 3, 6), ...line(1, 3, 6)] });
    const m = M[NODES.river_cities[NODES.river_cities.length - 1]]; m.mood = 'rgba(255,214,150,.08)';
    flood(m, water, (x, y) => ford.some(([a, c]) => a === x && c === y) ? 1 : 4); } // a canal, not a moat: a shin-deep ford, deep elsewhere

  // 3. The merchants' ward: a wide stone guildhall at the back on a raised terrace with a flight of steps up to it, a basin with a footbridge on
  // the east, a thatched-roof lean-to on the west to climb by, a lawn mound at the front. Terrace edges are drops you can jump.
  { const W = 10, H = 14, R = (x, y, w, h) => rect(x, y, w, h), sub = (l, o) => l.filter(([x, y]) => !o.some(([a, c]) => a === x && c === y));
    const hall = R(1, 0, 8, 3), hallRidge = R(1, 1, 8, 1);
    const terrace = R(1, 3, 8, 1), flight = R(3, 4, 4, 1), wings = [...R(1, 4, 2, 1), ...R(7, 4, 2, 1)];
    const lean = R(0, 6, 3, 3), leanRidge = R(0, 6, 3, 1), basin = R(5, 6, 5, 3), bridge = R(7, 6, 2, 3), stall = R(7, 10, 2, 1), stallb = R(1, 13, 2, 1);
    const mound = [['lawn', at([...R(2, 10, 1, 1), ...R(0, 11, 4, 1)], 2)], ['lawn', at(R(0, 10, 2, 1), 3)]];
    const crates = [[5, 10], [8, 11], [4, 7]];
    const roofs = [['hall', [...at(sub(hall, hallRidge), 5), ...at(hallRidge, 6)]], ['cottage', [...at(sub(lean, leanRidge), 2), ...at(leanRidge, 3)]],
      ['stall', at(stall, 2)], ['stallb', at(stallb, 2)]];
    const taken = new Set([...roofs.flatMap(r => r[1]), ...terrace, ...flight, ...wings, ...basin, ...mound.flatMap(r => r[1]), ...crates].map(t => t[0] + ',' + t[1])), floor = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!taken.has(x + ',' + y)) floor.push([x, y]);
    field('river_cities', { name: "Gildhaven: the merchants' ward", theme: 'stone', size: [W, H], ground: g => {},
      buildings: [...roofs, ...mound, ['street', at(terrace, 3), [-1, -1, -1]], ['quay', at(wings, 3), [-1, -1, -1]], ['steps', at(flight, 2), [-1, -1, -1]],
        ['river', at(sub(basin, bridge), 0), [-1, -1, -1]], ['bridge', at(bridge, 1), [-1, -1, -1]],
        ['street', at(floor, 1), [-1, -1, -1]], ['crates', at(crates, 2), [-1, -1, -1]]],
      shut: [...hall, ...sub(basin, bridge), ...crates], props: [],
      landmarks: [{ k: 'chimney', x: 2, y: 0, under: [] }, { k: 'chimney', x: 7, y: 1, under: [] },
        ...[2, 4, 6, 8].map(x => ({ k: 'wall_banner_blue', x, y: 2, under: [] })), { k: 'city_fountain', x: 4, y: 9, under: [] },
        ...[[3, 5], [6, 5], [3, 13], [6, 13]].map(([x, y]) => ({ k: 'lamp', x, y, under: [] })), { k: 'pennants', x: 5, y: 5, under: [] },
        ...[[1, 3], [8, 3], [0, 9]].map(([x, y]) => ({ k: 'planter', x, y, under: [] }))],
      P: [...line(12, 1, 4), ...line(13, 1, 4)].map(([x, y]) => [x + 2, y]), E: [...line(3, 1, 8)] });
    const m = M[NODES.river_cities[NODES.river_cities.length - 1]]; m.mood = 'rgba(255,214,150,.08)';
    flood(m, sub(basin, bridge), () => 3); }

  // 4. The counting hall: a chequered hall with two long counting tables, a wooden gallery down each side (stairs at the front end), and a marble
  // dais at the back where the guildmaster keeps the ledger lectern. Levels: floor 1, galleries 2, dais 3.
  { const rows = ['1133?33311', '1133333311', '1111CC1111', '111BBB1111', '2211111122', '22!===!122', '2211111122', '2211111122', '221!===!22', '2211111122',
      'BB111111BB', '1111111111', '1%111111%1', '1111111111'], H = rows.length, W = rows[0].length, kinds = {}, stairs = [], rug = [];
    const stairAt = new Set(['4,2', '5,2', '3,3', '4,3', '5,3', '0,10', '1,10', '8,10', '9,10']), lvl = { '=': 1, '!': 1, '%': 1, '?': 3 };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = rows[y][x];
      const h = lvl[c] || (c >= 'A' ? 0 : +c), q = x - (y >> 1), grey = ((q - y) % 3 + 3) % 3 === 0;
      const k = stairAt.has(x + ',' + y) ? 'octw' : h === 3 ? 'veined' : h === 2 ? 'bridge' : grey ? 'octg' : 'octw'; (kinds[k] || (kinds[k] = [])).push([x, y]);
      if (stairAt.has(x + ',' + y)) stairs.push([x, y, 0, -1]);
      if ((x === 4 || x === 5) && y >= 3 && !stairAt.has(x + ',' + y)) rug.push([x, y]); }
    room('sg_river_cities_4', { name: 'Gildhaven: the counting hall', theme: 'hall', rows,
      shell: { top: 9, base: 0, tall: 3, cloth: '#2c5f8a', tint: 'rgba(214,226,238,.42)', windows: [[2, 0], [5, 0], [7, 0], [0, 5], [9, 5], [0, 8], [9, 8]], banners: [[3, 0], [6, 0], [0, 12], [9, 12]] },
      rugColor: ['rgba(44,95,138,.92)', '#e3b455'], mood: 'rgba(255,214,150,.09)', stairs, rug,
      P: [1, 2, 3, 4, 5, 6, 7, 8].map(x => [x, 13]), E: [[5, 1], [4, 1], [6, 1], [3, 1], [7, 1], [3, 0], [5, 0], [6, 0]] });
    const m = M.sg_river_cities_4; delete m.scene; m.rug = rug; m.stairs = stairs;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (lvl[rows[y][x]]) m.heights[y][x] = lvl[rows[y][x]]; // furniture stands on its floor, not in a pit
    const arm = (c, y0, z0, y1, z1, w, y, tiles) => ({ from: [c, y0, z0], to: [c, y1, z1], w, y, tiles, base: Math.min(z0, z1) }), on = (ys, xs) => stairs.filter(([x, y]) => ys.includes(y) && xs.includes(x)).map(t => [t[0], t[1]]);
    m.flights = [arm(4.5, 3.55, 1, 1.55, 3, 2.2, 3, on([2, 3], [3, 4, 5])), arm(.5, 10.55, 1, 9.55, 2, 2.2, 10, on([10], [0, 1])), arm(8.5, 10.55, 1, 9.55, 2, 2.2, 10, on([10], [8, 9]))];
    m.buildings = Object.entries(kinds).map(([kind, tiles]) => ({ kind, tiles }));
    add('river_cities', { landmarks: [{ k: 'hall_doors', x: 4, y: 13, dx: 0, under: [] }, { k: 'iron_lamp', x: 3, y: 4, under: [] }, { k: 'iron_lamp', x: 6, y: 4, under: [] },
      { k: 'planter', x: 2, y: 12, under: [] }, { k: 'planter', x: 7, y: 12, under: [] }, { k: 'great_column', x: 2, y: 2, under: [] }, { k: 'great_column', x: 7, y: 2, under: [] }] }, 'sg_river_cities_4'); }


  // ---- Vol'Dun, capital of the Ascendant Synod: a pale hill city of towers, brass and herb terraces (not volcanic: plains and hills) ----
  // 1. The pilgrims' gate: the city stands on a raised platform; the approach climbs two garden terraces to a forecourt under the wall. Stairs inside
  // climb to the wall top (winch for the gate there); outside, a thatched lean-to on the west and a timber barn on the east climb to within a jump of it.
  { const W = 12, H = 14, R = (x, y, w, h) => rect(x, y, w, h), sub = (l, o) => l.filter(([x, y]) => !o.some(([a, c]) => a === x && c === y));
    const gateT = [[5, 3], [6, 3]], gateE = [[5, 3, 5, 4], [5, 3, 6, 4], [6, 3, 6, 4]];
    const towerW = R(3, 3, 2, 2), towerE = R(7, 3, 2, 2), wallT = [...R(0, 3, 3, 2), ...R(9, 3, 3, 2)];
    const stairs = [[0, 0, 4], [1, 0, 4], [0, 1, 5], [1, 1, 5], [0, 2, 6], [1, 2, 6], [10, 0, 4], [11, 0, 4], [10, 1, 5], [11, 1, 5], [10, 2, 6], [11, 2, 6]];
    const hostel = R(3, 0, 3, 2), hostelRidge = R(3, 0, 3, 1), belfry = R(7, 0, 3, 2);
    const leanW = R(0, 5, 2, 2), leanWr = R(0, 5, 2, 1), leanE = R(10, 5, 2, 2), leanEr = R(10, 5, 2, 1);
    const stall = R(8, 6, 2, 1), stallb = R(2, 6, 2, 1);
    const lawnHi = [...R(0, 8, 4, 2), ...R(8, 8, 4, 2)], lawnLo = [...R(0, 10, 2, 2), ...R(10, 10, 2, 2)];
    const crates = [[6, 8], [2, 12], [9, 12]];
    const roofs = [['cityroofd', [...at(sub(hostel, hostelRidge), 5), ...at(hostelRidge, 6)]], ['tower', at(belfry, 8)],
      ['cottage', [...at(sub(leanW, leanWr), 4), ...at(leanWr, 5)]], ['barn', [...at(sub(leanE, leanEr), 4), ...at(leanEr, 5)]]];
    const taken = new Set([...roofs.flatMap(r => r[1]), ...wallT, ...towerW, ...towerE, ...gateT, ...stairs, ...stall, ...stallb, ...lawnHi, ...lawnLo, ...crates].map(t => t[0] + ',' + t[1])), inner = [], fore = [], mid = [], low = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!taken.has(x + ',' + y)) (y < 3 ? inner : y < 8 ? fore : y < 10 ? mid : low).push([x, y]);
    field('voldun', { name: "Vol'Dun: the pilgrims' gate", theme: 'stone', size: [W, H], ground: g => {},
      buildings: [...roofs, ['cityflat', at(wallT, 6)], ['cityflat', at([...towerW, ...towerE], 8), [-1, -1, -1]], ['steps', stairs, [-1, -1, -1]],
        ['stall', at(stall, 4)], ['stallb', at(stallb, 4)], ['lawn', at(lawnHi, 2), [-1, -1, -1]], ['lawn', at(lawnLo, 1), [-1, -1, -1]],
        ['street', at([...inner, ...fore, ...gateT], 3), [-1, -1, -1]], ['street', at(mid, 2), [-1, -1, -1]], ['street', at(low, 1), [-1, -1, -1]], ['crates', [[6, 8, 3], [2, 12, 2], [9, 12, 2]], [-1, -1, -1]]],
      shut: [...hostel, ...belfry, ...towerW, ...towerE, ...stall, ...stallb, ...crates], props: [],
      landmarks: [{ k: 'winch', x: 2, y: 3, under: [] }, { k: 'chimney', x: 4, y: 0, under: [] },
        ...[[4, 6], [7, 6], [4, 9], [7, 9], [2, 2], [9, 2]].map(([x, y]) => ({ k: 'lamp', x, y, under: [] })), { k: 'pennants', x: 6, y: 7, under: [] }],
      P: [...line(12, 1, 4), ...line(13, 1, 4)].map(([x, y]) => [x + 4, y]), E: line(2, 2, 9) });
    const m = M[NODES.voldun[NODES.voldun.length - 1]]; m.gate = { name: "Pilgrims' Gate", tiles: gateT, winch: [2, 3], hp: 6 }; m.edgeWalls = gateE.map(e => [...e, 'g']); m.edgeH = 3; m.mood = 'rgba(214,210,255,.08)'; }

  // 2. The switchback lanes: a hillside street climbing five tiers; each tier has a block of houses with a gap at alternating ends, so the way up zigzags.
  { const W = 10, H = 14, R = (x, y, w, h) => rect(x, y, w, h), sub = (l, o) => l.filter(([x, y]) => !o.some(([a, c]) => a === x && c === y));
    const A = R(0, 9, 7, 2), Ar = R(0, 9, 7, 1), B = R(3, 6, 7, 2), Br = R(3, 6, 7, 1), C = R(0, 3, 7, 2), Cr = R(0, 3, 7, 1);
    const roofs = [['cityroofr', [...at(sub(A, Ar), 4), ...at(Ar, 5)]], ['cityroofd', [...at(sub(B, Br), 5), ...at(Br, 6)]], ['chapel', [...at(sub(C, Cr), 6), ...at(Cr, 7)]]];
    const tier = y => y >= 11 ? 1 : y >= 8 ? 2 : y >= 5 ? 3 : y >= 2 ? 4 : 5, crates = [[8, 12], [1, 7], [8, 2]], well = [[9, 9]];
    const taken = new Set([...roofs.flatMap(r => r[1]), ...crates, ...well].map(t => t[0] + ',' + t[1])), by = {};
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!taken.has(x + ',' + y)) (by[tier(y)] || (by[tier(y)] = [])).push([x, y]);
    field('voldun', { name: "Vol'Dun: the switchback lanes", theme: 'stone', size: [W, H], ground: g => {},
      buildings: [...roofs, ...Object.entries(by).map(([h, l]) => ['street', at(l, +h), [-1, -1, -1]]), ['crates', [[8, 12, 2], [1, 7, 4], [8, 2, 5]], [-1, -1, -1]], ['well', at(well, 2), [-1, -1, -1]]],
      shut: [...A, ...B, ...C, ...crates, ...well], props: [],
      landmarks: [[2, 9], [5, 6], [2, 3]].map(([x, y]) => ({ k: 'chimney', x, y, under: [] }))
        .concat([[8, 11], [1, 8], [8, 5], [1, 2], [5, 12]].map(([x, y]) => ({ k: 'lamp', x, y, under: [] })), [{ k: 'pennants', x: 5, y: 0, under: [] }],
          [[9, 13], [0, 5], [9, 3]].map(([x, y]) => ({ k: 'planter', x, y, under: [] }))),
      P: [...line(12, 1, 4), ...line(13, 1, 4)].map(([x, y]) => [x + 2, y]), E: [...line(0, 2, 6), ...line(1, 2, 6)] });
    const m = M[NODES.voldun[NODES.voldun.length - 1]]; m.mood = 'rgba(214,210,255,.08)'; }

  // 3. The Sunwheel cloister: an arcade ring round a garden courtyard (open north and south, stairs up to its flat roof), the Sunwheel chapel behind,
  // a bell tower beside it and pilgrims' lodgings across the way.
  { const W = 10, H = 14, R = (x, y, w, h) => rect(x, y, w, h), sub = (l, o) => l.filter(([x, y]) => !o.some(([a, c]) => a === x && c === y));
    const ring = sub(sub(R(2, 4, 6, 6), R(3, 5, 4, 4)), [[4, 4], [5, 4], [4, 9], [5, 9]]), yard = R(3, 5, 4, 4), steps = [[2, 10], [1, 4], [8, 7]];
    const chapel = R(2, 0, 6, 3), chapelRidge = R(2, 1, 6, 1), belfry = R(0, 0, 2, 3), lodge = R(8, 0, 2, 3), lodgeRidge = R(8, 1, 2, 1), stall = R(8, 11, 2, 1);
    const fountain = [[4, 6], [5, 7]];
    const roofs = [['chapel', [...at(sub(chapel, chapelRidge), 5), ...at(chapelRidge, 6)]], ['tower', at(belfry, 7)], ['cityroofr', [...at(sub(lodge, lodgeRidge), 3), ...at(lodgeRidge, 4)]], ['stallb', at(stall, 2)]];
    const crates = [[0, 8], [9, 7], [1, 12]];
    const taken = new Set([...roofs.flatMap(r => r[1]), ...ring, ...yard, ...steps, ...crates].map(t => t[0] + ',' + t[1])), floor = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!taken.has(x + ',' + y)) floor.push([x, y]);
    field('voldun', { name: "Vol'Dun: the Sunwheel cloister", theme: 'stone', size: [W, H], ground: g => {},
      buildings: [...roofs, ['cityflat', at(ring, 3)], ['steps', at(steps, 2), [-1, -1, -1]], ['lawn', at(sub(yard, fountain), 1), [-1, -1, -1]], ['fountain', at(fountain, 1), [-1, -1, -1]],
        ['street', at(floor, 1), [-1, -1, -1]], ['crates', at(crates, 2), [-1, -1, -1]]],
      shut: [...chapel, ...belfry, ...lodge, ...stall, ...fountain, ...crates], props: [],
      landmarks: [{ k: 'chimney', x: 9, y: 0, under: [] }, ...[3, 6].map(x => ({ k: 'wall_banner_blue', x, y: 2, under: [] })),
        ...[[0, 4], [8, 9], [1, 13], [8, 13], [4, 10], [5, 3]].map(([x, y]) => ({ k: 'lamp', x, y, under: [] })), { k: 'pennants', x: 5, y: 11, under: [] },
        ...[[0, 6], [9, 5], [6, 12]].map(([x, y]) => ({ k: 'planter', x, y, under: [] }))],
      P: [...line(12, 1, 4), ...line(13, 1, 4)].map(([x, y]) => [x + 2, y]), E: [...line(3, 1, 8)] });
    const m = M[NODES.voldun[NODES.voldun.length - 1]]; m.mood = 'rgba(214,210,255,.08)'; }

  // 4. The Synod Tower's orrery chamber, dressed like the Synod's scene rooms (night windows, purple cloth and banners, sconces): two tiers
  // (a ward-stone ring, a runed dais with the lectern) over the dark floor, scribes' desks for cover.
  { const rows = ['0000000000', '0011111100', '0111111110', '0112222110', '0122222210', '0122?22210', '0122222210', '0112222110', '0111111110', '0011111100', '0000000000', '0=0000000=', '0000000000', '0000000000'], H = rows.length, W = rows[0].length, kinds = {};
    const lvl = { '=': 0, '?': 2 };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = rows[y][x], h = c in lvl ? lvl[c] : +c; if (h) (kinds[h === 2 ? 'synodrune' : 'synodstone'] || (kinds[h === 2 ? 'synodrune' : 'synodstone'] = [])).push([x, y]); }
    room('sg_voldun_4', { name: "Vol'Dun: the orrery chamber", theme: 'wardhall', rows,
      shell: { top: 9, base: 0, glass: 'night', cloth: '#4a2a72', tint: 'rgba(60,50,120,.18)', windows: [[1, 0], [2, 0], [4, 0], [5, 0], [7, 0], [8, 0]], banners: [[3, 0], [6, 0], [0, 4], [9, 4], [0, 9], [9, 9]], sconces: [2, 6, 10].flatMap(y => [[0, y], [9, y]]) },
      rug: [10, 11, 12, 13].flatMap(y => [[4, y], [5, y]]), rugColor: ['rgba(66,40,108,.9)', '#b9c4dc'], mood: 'rgba(16,14,52,.34)',
      beams: [[4, 5, '150,130,255', 3.5, .2], [2, 1, '140,170,255', 2.4, .14], [7, 1, '140,170,255', 2.4, .14]],
      P: [1, 2, 3, 4, 5, 6, 7, 8].map(x => [x, 13]), E: [[2, 1], [3, 1], [4, 1], [5, 1], [6, 1], [7, 1], [3, 2], [6, 2]] });
    const m = M.sg_voldun_4; delete m.scene;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (rows[y][x] === '?') m.heights[y][x] = 2;
    m.buildings = Object.entries(kinds).map(([kind, tiles]) => ({ kind, tiles }));
    add('voldun', { landmarks: [{ k: 'hall_doors', x: 4, y: 13, dx: 0, under: [] }, { k: 'iron_lamp', x: 3, y: 11, under: [] }, { k: 'iron_lamp', x: 6, y: 11, under: [] },
      { k: 'planter', x: 2, y: 12, under: [] }, { k: 'planter', x: 7, y: 12, under: [] }, { k: 'great_column', x: 1, y: 2, under: [] }, { k: 'great_column', x: 8, y: 2, under: [] }] }, 'sg_voldun_4'); }


  // ======================= Outlaw's Rest (the Broken Banner's capital) =======================
  // A hidden forest camp round a hollow oak: log and canvas, torn red cloth, no stone anywhere. Real terrain (dirt and roots), not paving.
  // 1. The stockade: a plain one-hex log wall, 3 high, with the gate near the east end, a stream and ford below, timber stairs up the inside, and a rocky
  // bluff on the east (jump onto it, climb, cross the fallen log) that leads onto the wall top beside the winch (the sneaky way in).
  { const W = 12, H = 14, R = (x, y, w, h) => rect(x, y, w, h), sub = (l, o) => l.filter(([x, y]) => !o.some(([a, c]) => a === x && c === y));
    const gateT = [[6, 3], [7, 3]], gateE = [[6, 3, 6, 4], [6, 3, 7, 4], [7, 3, 7, 4]];
    const wallT = [...R(0, 3, 6, 1), ...R(8, 3, 2, 1)], log = [[10, 3, 3]];
    const stairs = [[0, 0, 1], [1, 0, 1], [0, 1, 2], [1, 1, 2], [0, 2, 3], [1, 2, 3], [8, 0, 1], [9, 0, 1], [8, 1, 2], [9, 1, 2], [8, 2, 3], [9, 2, 3]];
    const water = R(0, 10, 12, 2), ford = R(0, 10, 2, 2);
    const rows = [...Array(10).fill('111111111111'), '000000000000', '000000000000', '111111111111', '111111111111'].map(r => r.split(''));
    for (const [x, y, h] of [[10, 5, 3], [11, 5, 3], [10, 4, 4], [11, 4, 4], [11, 3, 3]]) rows[y][x] = '' + h;
    const bluff = [[10, 5], [11, 5], [10, 4], [11, 4], [10, 3], [11, 3]];
    field('outlaws_rest', { name: "Outlaw's Rest: the gauntlet", theme: 'forest', size: [W, H], ground: rows.map(r => r.join('')),
      buildings: [['scaffold', at(wallT, 3)], ['scaffold', stairs, [-1, -1, -1]],
        ['bridge', log, [-1, -1, -1]], ['river', at(sub(water, ford), 0), [-1, -1, -1]], ['bridge', at(ford, 1), [-1, -1, -1]]],
      shut: [...sub(water, ford)],
      props: [[11, 9, 'T'], [0, 8, 'T'], [0, 13, 't'], [11, 13, 't'], [4, 6, 'Q'], [7, 6, 'Q'], [3, 12, 'd'], [2, 12, 'x'], [10, 12, 'V'], [3, 1, 'Q'], [9, 1, 'V'], [10, 0, 'T'], [4, 0, 't']],
      roads: [[0, 13], [0, 12], [0, 9], [1, 8], [2, 7], [3, 6], [5, 6], [6, 5], [6, 4]], landmarks: [{ k: 'winch', x: 8, y: 3, under: [] }, { k: 'pennants', x: 6, y: 6, under: [] }],
      P: [...line(12, 1, 4), ...line(13, 1, 4)].map(([x, y]) => [x + 4, y]), E: [...line(2, 2, 7), ...line(2, 10, 11)] });
    const m = M[NODES.outlaws_rest[NODES.outlaws_rest.length - 1]]; m.gate = { name: 'Stockade Gate', tiles: gateT, winch: [8, 3], hp: 6 }; m.edgeWalls = gateE.map(e => [...e, 'g']); m.edgeH = 3; m.mood = 'rgba(255,170,90,.07)';
    // the stream before the stockade is its moat
    flood(m, sub(water, ford), () => 4); for (let x = 2; x < W; x++) m.heights[9][x] = 2;
    for (let y = 12; y < H; y++) for (let x = 0; x < W; x++) m.heights[y][x] -= .5; }

  // 2. The camp: a bowl in the forest with a fire at the bottom, a broken ring of wagons, tents, a thatched hut to climb, a longhouse on the west rim and
  // a dark-red cook deck; no streets, just trodden earth.
  { const W = 12, H = 14, R = (x, y, w, h) => rect(x, y, w, h), sub = (l, o) => l.filter(([x, y]) => !o.some(([a, c]) => a === x && c === y));
    const longh = R(0, 2, 4, 2), longhRidge = R(0, 2, 4, 1), stall = R(8, 3, 2, 1), stallb = R(5, 3, 2, 1), hut = R(10, 6, 2, 2), hutRidge = R(10, 6, 2, 1), deck = R(0, 6, 3, 2);
    const hs = [2, 2, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1];
    const rows = hs.map(h => ('' + h).repeat(W));
    field('outlaws_rest', { name: "Outlaw's Rest: the camp", theme: 'forest', size: [W, H], ground: rows,
      buildings: [['barn', [...at(sub(longh, longhRidge), 2), ...at(longhRidge, 3)]], ['stall', at(stall, 1)], ['stallb', at(stallb, 1)],
        ['cottage', [...at(sub(hut, hutRidge), 1), ...at(hutRidge, 2)]], ['barge', at(deck, 1), [-1, -1, -1]]],
      shut: [...longh, ...stall, ...stallb, ...hut],
      props: [[4, 5, '{'], [7, 5, '{'], [3, 9, '{'], [8, 9, '{'], [5, 7, 'c'], [4, 7, 'Q'], [7, 7, 'Q'], [2, 5, 'V'], [9, 7, 'V'], [0, 0, 'T'], [11, 0, 'T'], [0, 12, 'T'], [11, 12, 'T'], [10, 0, 't'], [1, 0, 't'], [10, 4, 't'], [1, 11, 't'], [6, 10, 'U'], [10, 9, 'x']],
      landmarks: [{ k: 'pennants', x: 6, y: 2, under: [] }],
      P: [...line(12, 1, 4), ...line(13, 1, 4)].map(([x, y]) => [x + 4, y]), E: line(1, 2, 9) });
    const m = M[NODES.outlaws_rest[NODES.outlaws_rest.length - 1]]; m.mood = 'rgba(255,170,90,.07)'; }

  // hex helpers (odd-r offset): the oak is a hexagon, outside and in.
  const hexTiles = (cx, cz, r, W, H) => { const cube = (c, z) => c - (z - (z & 1)) / 2, out = [];
    for (let z = 0; z < H; z++) for (let c = 0; c < W; c++) { const dx = cube(c, z) - cube(cx, cz), dz = z - cz; if (Math.max(Math.abs(dx), Math.abs(dz), Math.abs(-dx - dz)) <= r) out.push([c, z]); } return out; };

  // 3. The hollow oak: a hexagonal trunk with a hexagonal timber deck round it, reached by plank stairs west and east; huts and tents on the ground below.
  { const W = 12, H = 14, R = (x, y, w, h) => rect(x, y, w, h), sub = (l, o) => l.filter(([x, y]) => !o.some(([a, c]) => a === x && c === y));
    const trunk = hexTiles(6, 6, 1, W, H), deckAll = hexTiles(6, 6, 3, W, H), deck = sub(deckAll, trunk), stairsW = [[1, 6, 1], [2, 6, 2]], stairsE = [[10, 6, 2], [11, 6, 1]];
    const hut = R(0, 10, 3, 2), hutRidge = R(0, 10, 3, 1), tent = R(9, 10, 2, 1), onDeck = new Set(deckAll.map(t => t + ''));
    const props = [[0, 0, 'T'], [11, 0, 'T'], [0, 13, 'T'], [11, 13, 'T'], [2, 9, 'Q'], [10, 9, 'Q'], [5, 11, 'c'], [3, 13, 'U'], [9, 12, 'x'], [11, 4, 'd'], [0, 3, 't'], [11, 8, 't'], [1, 4, 'V']].filter(([x, y]) => !onDeck.has(x + ',' + y));
    const eSpawn = [...deck.filter(([x, y]) => y === 3), ...deck.filter(([x, y]) => y === 4)].slice(0, 8);
    field('outlaws_rest', { name: "Outlaw's Rest: the hollow oak", theme: 'forest', size: [W, H], ground: Array(H).fill('1'.repeat(W)),
      buildings: [['palisade', at(trunk, 6)], ['scaffold', at(deck, 3), [-1, -1, -1]], ['scaffold', [...stairsW, ...stairsE], [-1, -1, -1]],
        ['cottage', [...at(sub(hut, hutRidge), 1), ...at(hutRidge, 2)]], ['stallb', at(tent, 1)]],
      shut: [...trunk, ...hut, ...tent], props, landmarks: [{ k: 'pennants', x: 6, y: 10, under: [] }],
      P: [...line(12, 1, 4), ...line(13, 1, 4)].map(([x, y]) => [x + 4, y]), E: eSpawn });
    const m = M[NODES.outlaws_rest[NODES.outlaws_rest.length - 1]]; m.mood = 'rgba(255,170,90,.07)'; }

  // 4. Inside the oak: a hexagonal hollow, as if inside the trunk. The floor is a hexagon of plank; the corners are left open (voids) so only the room's ordinary walls show. A root dais at the back
  // with the chairs, a council table and casks, torn red banners, firelight.
  { const W = 13, H = 13, floor = hexTiles(6, 6, 6, W, H), isFloor = new Set(floor.map(t => t + '')), rows = [];
    for (let y = 0; y < H; y++) { let r = ''; for (let x = 0; x < W; x++) r += !isFloor.has(x + ',' + y) ? 'H' : y <= 3 ? '1' : '0'; rows.push(r); }
    const put = (x, y, c) => { rows[y] = rows[y].slice(0, x) + c + rows[y].slice(x + 1); };
    put(6, 0, '!'); put(7, 0, '!'); for (const x of [4, 5, 6, 7, 8]) put(x, 6, '='); for (const [x, y] of [[3, 4], [9, 4], [3, 9], [9, 9]]) put(x, y, '%');
    room('sg_outlaws_rest_4', { name: "Outlaw's Rest: the hollow", theme: 'counting', rows,
      shell: { top: 9, base: 0, cloth: '#8a1f2a', tint: 'rgba(120,60,20,.22)', windows: [], banners: [[5, 0], [8, 0], [0, 4], [12, 4], [0, 9], [12, 9]], sconces: [2, 6, 10].flatMap(y => [[0, y], [12, y]]) },
      rug: [], mood: 'rgba(40,16,6,.30)', stairs: [], beams: [[6, 6, '255,140,50', 4.5, .3], [6, 1, '255,160,80', 2.6, .16]],
      P: floor.filter(([x, y]) => y === 11).slice(0, 8), E: floor.filter(([x, y]) => y === 1).slice(0, 8) });
    const m = M.sg_outlaws_rest_4; delete m.scene;
    const all = [], voids = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = rows[y][x]; if (c === 'H') { m.heights[y][x] = 0; voids.push([x, y]); } else if (!'=%'.includes(c)) { if (c === '!') m.heights[y][x] = 1; all.push([x, y, c === '1' || c === '!' ? 1 : 0]); } }
    m.buildings = [{ kind: 'scaffold', tiles: all }]; m.voids = voids; // the corners outside the hexagon are open, so the room shows only its ordinary walls
    add('outlaws_rest', { landmarks: [{ k: 'pennants', x: 6, y: 5, under: [] }] }, 'sg_outlaws_rest_4'); }

  window.GAME_SIEGE_MAPS = NODES;
})();
