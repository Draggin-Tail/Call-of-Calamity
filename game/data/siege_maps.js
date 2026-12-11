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
  // 1. The Crown Wall: the long curtain at 3 with a tower at each shoulder. Three ways up: the breach the rams made (slopes), the siege
  // tower and the ladder stage. A ditch cuts the field, crossed at three places.
  field('crown_keep', { name: 'Crown Keep: the walls', theme: 'plains', size: [18, 20],
    ground: g => {
      g.fill(0, 0, 18, 7, '=');
      g.row(12, 'w', 0, 1); g.row(12, 'w', 5, 7); g.row(12, 'w', 10, 12); g.row(12, 'w', 16, 17);
      g.list([[0, 15], [17, 14]], 't'); g.list([[6, 15], [11, 15]], 'b'); g.list([[1, 18], [16, 18]], 'e'); g.list([[0, 19], [17, 19]], 'n'); g.list([[8, 19], [9, 19]], 'c');
      g.list([[1, 10], [10, 10]], 'x'); g.list([[2, 8], [6, 9], [2, 10], [2, 9]], 'b'); g.list([[3, 2], [14, 2]], 'f');
      g.col(8, ':', 13, 18); g.col(9, ':', 13, 18);
      g.list([[3, 10], [4, 10], [5, 10]], 'A'); g.list([[3, 9], [4, 9], [5, 9]], 'B'); g.list([[3, 8], [4, 8]], 'C'); // the breach
    },
    buildings: [
      ['wall', at(line(6, 0, 17).filter(([x]) => x !== 6 && x !== 11), 3)], ['wall', at(line(7, 2, 15).filter(([x]) => x !== 6 && x !== 11), 3)],
      ['tower', at([[6, 6], [11, 6], [6, 7], [11, 7]], 4)], // the two wall towers, a step above the walk
      // the siege tower and the ladder stage, one level a step
      ['scaffold', [[9, 10, 1], [10, 9, 1], [8, 10, 1]]], ['scaffold', [[9, 9, 2], [9, 8, 2], [8, 9, 2]]],
      ['scaffold', [[14, 9, 1], [14, 8, 2]]],
      // the defenders' stairs behind the wall
      ['steps', [[1, 4, 1], [1, 5, 2], [16, 4, 1], [16, 5, 2]]], ['steps', [[8, 4, 1], [8, 5, 2], [9, 4, 1], [9, 5, 2]]]],
    props: [[6, 6, 'n'], [11, 6, 'n'], [2, 6, 'f'], [15, 6, 'f']],
    shut: [[0, 7], [1, 7], [16, 7], [17, 7], [0, 6], [17, 6], [0, 8], [1, 8], [16, 8], [17, 8]],
    landmarks: [keep('keep_crown', 9, 2), drum('drum_crown', 0, 7, .4), drum('drum_crown', 16, 7, .4)],
    roads: [[3, 10], [4, 10], [5, 10], [3, 9], [4, 9], [5, 9], [3, 8], [4, 8]], // the breach is churned earth
    P: rect(3, 17, 4, 1).concat(rect(11, 17, 4, 1)),
    E: line(7, 2, 5).concat(line(7, 12, 15)) });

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
