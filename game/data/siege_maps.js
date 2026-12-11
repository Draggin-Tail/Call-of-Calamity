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
  const keep = (k, x, y) => ({ k, x, y, under: [0, 1, 2].flatMap(j => [-3, -2, -1, 0, 1, 2, 3].map(i => [x + i, y - j])) });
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
      landmarks: [{ k: 'winch', x: 2, y: 3, under: [] }, { k: 'gate_crown', x: 7, y: 4, dx: 1.3, under: [] },
        { k: 'causeway', x: 7, y: 10, dx: 1.3, under: [] }, { k: 'tower_banner', x: 5, y: 7, dx: .87, under: [] }, { k: 'tower_banner', x: 9, y: 7, dx: .87, under: [] }]
        .concat([1, 3, 12, 14].map(x => ({ k: 'wall_banner', x, y: 4, under: [] }))),
      P: [...row(11, 6, 9), ...row(12, 6, 9)],
      E: [[0, 3], [1, 3], [3, 3], [5, 3], [10, 3], [12, 3], [13, 3], [14, 3]] });
    const m = M.sg_crown_keep_1;
    m.gate = { name: 'Crown Gate', tiles: [[7, 3], [8, 3]], winch: [2, 3], hp: 6 };
    m.mood = 'rgba(255,176,90,.08)';
    m.stairs = [[4, 4, 1, 0], [5, 4, 1, 0], [5, 5, .5, .87], [11, 4, -1, 0], [10, 4, -1, 0], [10, 5, -.5, .87]];
    for (let y = 0; y < 3; y++) for (let x = 0; x < W; x++) if (!m.rocks.some(r => r[0] === x && r[1] === y) && !back.some(t => t[0] === x && t[1] === y)) m.paved.push([x, y]);
    // the royal road: a red runner from the head of the causeway through the gate into the courtyard
    m.rug = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].flatMap(y => [[7, y], [8, y]]); m.rugColor = ['rgba(122,24,36,.74)', '#d9ae4e'];
    m.glow = [[6, 2], [9, 2]].map(([x, y]) => [x, y, 3, 3, '255,160,70', .35]); }

  // 2. The King's Gate: the moat, the drawbridge and the barbican posts, then the gate passage between the two great gate towers.
  field('crown_keep', { name: "Crown Keep: the King's Gate", theme: 'plains', size: [18, 20],
    ground: g => {
      g.fill(0, 0, 18, 8, '='); g.fill(0, 11, 18, 2, 'w');
      g.col(8, '=', 8, 10); g.col(9, '=', 8, 10); g.col(10, '=', 8, 10);
      g.col(7, ':', 14, 19); g.col(8, ':', 13, 19); g.col(9, ':', 13, 19); g.col(10, ':', 13, 19);
      g.list([[3, 15], [14, 15]], 'b'); g.list([[0, 17], [17, 16]], 't'); g.list([[1, 19], [16, 19]], 'e'); g.list([[2, 13], [15, 13]], 'n'); g.list([[5, 16], [12, 16]], 'c');
      g.list([[7, 2], [11, 2]], 'f'); g.list([[2, 1], [15, 1]], 'V'.replace('V', 'c'));
    },
    buildings: [
      // the drawbridge and, west and east, a plank stage the attackers have thrown over the moat
      ['bridge', [[8, 11, 0], [9, 11, 0], [10, 11, 0], [8, 12, 0], [9, 12, 0], [10, 12, 0]]], ['bridge', [[2, 11, 0], [2, 12, 0], [15, 11, 0], [15, 12, 0]]],
      ['gatehouse', [[5, 8, 4], [6, 8, 4], [7, 8, 4], [5, 9, 4], [6, 9, 4], [7, 9, 4]]], ['gatehouse', [[11, 8, 4], [12, 8, 4], [13, 8, 4], [11, 9, 4], [12, 9, 4], [13, 9, 4]]],
      span('wall', 8, 0, 4, 3), span('wall', 8, 14, 17, 3),
      // scaling stairs the attackers can reach, one to each wing
      ['scaffold', [[1, 10, 1], [1, 9, 2], [16, 10, 1], [16, 9, 2]]],
      ['steps', [[4, 6, 1], [4, 7, 2], [14, 6, 1], [14, 7, 2]]],
      ['paving', [[8, 6, 0], [9, 6, 0], [10, 6, 0]]]],
    props: [[5, 9, 'n'], [13, 9, 'n'], [2, 8, 'f'], [15, 8, 'f']],
    landmarks: [keep('keep_crown', 9, 2), drum('drum_crown', 0, 4, .4), drum('drum_crown', 16, 4, .4)],
    P: rect(3, 17, 4, 1).concat(rect(11, 17, 4, 1)),
    E: line(5, 5, 8).concat(line(5, 10, 13)) });

  // 3. The inner ward: the great hall across the back with the barracks, the chapel and the stables round the well yard. The roofs are the
  // high ground (crates beside them).
  field('crown_keep', { name: 'Crown Keep: the inner ward', theme: 'stone', size: [18, 18],
    ground: g => {
      g.fill(0, 0, 18, 18, '='); g.fill(6, 7, 6, 5, '0'); g.col(8, '=', 6, 17); g.col(9, '=', 6, 17);
      g.list([[0, 6], [17, 6], [0, 11], [17, 11]], 't'); g.list([[6, 6], [11, 6], [6, 12], [11, 12]], 'f');
      g.list([[5, 14], [12, 14]], 'c'); g.list([[2, 16], [15, 16]], 'b'); g.list([[7, 17], [10, 17]], 'n');
    },
    buildings: [
      long('hall', 5, 1, 8, 2, 2.5), hut('barracks', 2, 5, 2, 2.5), hut('chapel', 15, 5, 3, 3.5),
      long('barn', 1, 10, 4, 2, 2.5), hut('house', 14, 11, 2, 2.5),
      block('well', 8, 9, 1, 1, 1),
      // a crate stack beside every roof: the way up
      ['crates', [[4, 3, 1], [13, 3, 1], [3, 7, 1], [14, 7, 2], [15, 7, 1], [4, 11, 1], [13, 13, 1]]]],
    landmarks: [drum('drum_crown', 0, 1, .4), drum('drum_crown', 16, 1, .4)],
    P: rect(3, 16, 5, 1).concat(rect(10, 16, 4, 1)).slice(0, 9),
    E: line(5, 6, 11).concat(line(4, 8, 10)) });

  // 4. The throne hall: the dais and the Marshal's chair under the arched windows, two stone fountain runs, galleries along both walls.
  { const area = (x0, x1, y0, y1) => rect(x0, y0, x1 - x0 + 1, y1 - y0 + 1);
    room('sg_crown_keep_4', { name: 'Crown Keep: the throne hall', theme: 'hall',
      rows: ['2222f2j22f2222',
             '22222222222222',
             '22222222222222',
             '22BBBBBBBBBB22',
             '22AAAAAAAAAA22',
             '2100z0000z0012',
             '210~~0000~~012',
             '210~~0000~~012',
             '2100z0000z0012',
             '000000000000' + '00',
             '000~00000~' + '0000',
             '0000z0000z0000',
             '00000000000000',
             '00000000000000',
             '00000000000000',
             'f000000000000f'],
      shell: { top: 9, base: 0, cloth: '#8e1f28', windows: [[2, 0], [3, 0], [5, 0], [8, 0], [10, 0], [11, 0], [0, 6], [13, 6], [0, 11], [13, 11]], banners: [[1, 0], [4, 0], [9, 0], [12, 0], [0, 3], [13, 3], [0, 9], [13, 9]], sconces: sidesOf(14, [2, 8, 13]) },
      stairs: area(2, 11, 3, 4).map(([x, y]) => [x, y, 0, -1]),
      rug: area(6, 7, 1, 15), rugColor: ['rgba(142,31,40,.92)', '#e0b04a'], mood: 'rgba(40,20,30,.14)',
      beams: [[3, 1, '255,226,170', 3, .2], [10, 1, '255,226,170', 3, .2], [3, 9, '255,226,170', 3, .12], [10, 12, '255,226,170', 3, .12]],
      P: line(14, 3, 10), E: [6, 5, 7, 4, 8, 3, 9, 10].map(x => [x, 2]) }); // the leader first, before the chair
    for (const x of [4, 6, 9]) M.sg_crown_keep_4.heights[0][x] = 2; // the chair and its braziers stand on the dais
    M.sg_crown_keep_4.glow.forEach(g => { if (g[1] === 0 && g[0] >= 4 && g[0] <= 9) g[2] += 2; });
    delete M.sg_crown_keep_4.scene; add('crown_keep', {}, 'sg_crown_keep_4'); }
  function sidesOf(W, ys) { return ys.flatMap(y => [[0, y], [W - 1, y]]); }

  window.GAME_SIEGE_MAPS = NODES;
})();
