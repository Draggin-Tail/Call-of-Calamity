/* Battle maps built as places (design/map_pass_4.md, design/map_inspiration.md): flat terraces with crisp edges, buildings whose
   roofs are ground, water and drops that make crossings. Each replaces the map of the same id from maps.js (which keeps its place in
   the list), using the builder in place_maps.js. Ground 1 is the usual floor here, so water ('w', at 0) reads as a channel. */
(function () {
  const { build, hut, long, block, line, rect } = window.GAME_MAPKIT;
  const row = (y, x0, x1) => rect(x0, y, x1 - x0 + 1, 1);

  // ---------------- a ford under a ruined toll tower: the bandits hold the terrace on the north bank
  build('bandit_ford', { name: 'Bandit Ford', shore: 'beach', theme: 'plains', water: (x, y) => (y === 5 && (x === 3 || x === 4)) || (y === 6 && (x === 2 || x === 3)) ? 1 : 3, // shallows at the ford, waist deep elsewhere
   
    ground: [
      '333332221111',
      '333332221111',
      '222222221111',
      '111111111111',
      '111111111111',
      'wwwwwwwwww1w',
      'wwwwwwwwwwww',
      '111111111111',
      '111111111111',
      '111111111111',
      '111111111111',
      '111111111111'],
    buildings: [
      block('tower', 1, 0, 2, 2, 2), block('steps', 3, 1, 1, 1, 1),
      line('terrace', row(2, 0, 2), 0),
      line('bridge', [[10, 6]], 1),
      hut('cottage', 2, 8, 2, 2.5), block('crates', 4, 8, 1, 1, 1)],
    props: [[0, 0, 't'], [11, 0, 't'], [8, 1, 'e'], [8, 2, 'f'], [9, 3, 'b'], [2, 4, 'r'], [7, 4, 'r'], [0, 7, 'r'], [8, 7, 'r'], [8, 9, 'c'], [6, 9, 'b'], [11, 9, 't'], [0, 11, 't']],
    P: row(11, 3, 10),
    E: [[5, 1], [6, 1], [7, 1], [5, 2], [6, 2], [7, 2], [4, 2], [3, 2]] });

  // ---------------- a walled tithe yard: the barn loft overlooks the wall, a farmhouse stands outside it
  build('tithe_raiders', { name: 'The Tithe Barn', theme: 'wheat',
    ground: [
      '111111111111',
      '111111111111',
      '111111111111',
      '111111111111',
      '111111111111',
      '111111111111',
      '111111111111',
      '111111111111',
      '221111111111',
      '221111111111',
      '111111111111',
      '111111111111'],
    buildings: [
      long('barn', 3, 1, 4, 2, 2.5), block('crates', 7, 2, 1, 1, 1),
      block('tower', 10, 1, 1, 1, 2), block('steps', 9, 1, 1, 1, 1),
      line('wall', row(5, 0, 3).concat(row(5, 8, 11)), 1),
      hut('house', 9, 8, 2, 2.5), block('crates', 7, 8, 1, 1, 1)],
    props: [[0, 0, 't'], [11, 0, 'c'], [1, 2, 'c'], [10, 3, 'c'], [5, 4, 'f'], [4, 7, 'c'], [0, 9, 't'], [2, 7, 'b'], [11, 11, 't']],
    P: row(11, 1, 8),
    E: [[5, 0], [2, 0], [3, 0], [4, 0], [6, 0], [7, 0], [8, 0], [9, 0]] });

  // ---------------- the poachers' lodge under a rock shelf, a stream with a log bridge and stepping stones
  build('heartwood_poachers', { name: 'Heartwood Poachers', theme: 'deepwood',
    ground: [
      '333322222222',
      '333322222222',
      '333311111111',
      '111111111111',
      '111111111111',
      'wwww=wwwwwww',
      '111111111111',
      '111111111111',
      '111111111122',
      '111111111122',
      '111111111111',
      '111111111111'],
    buildings: [
      hut('cottage', 5, 3, 2, 2.5), block('steps', 2, 3, 1, 1, 1),
      line('bridge', [[8, 5]], 1)],
    props: [[0, 0, 't'], [1, 0, 't'], [11, 0, 't'], [5, 0, 't'], [1, 2, 't'], [9, 2, 't'], [11, 3, 't'], [0, 4, 't'], [8, 3, 'e'], [9, 4, 'f'],
      [2, 6, 'r'], [10, 6, 'r'], [3, 7, 't'], [8, 8, 'b'], [1, 8, 't'], [11, 10, 't'], [0, 11, 't'], [10, 9, 't']],
    P: row(11, 2, 9),
    E: [[8, 0], [6, 0], [7, 0], [9, 0], [10, 0], [7, 1], [8, 1], [9, 1]] });

  // ---------------- a palisaded camp on a rise, with a watch tower, a front gate and a side gate
  build('thornfield_camp', { name: 'Thornfield Raider Camp', theme: 'wheat',
    ground: [
      '112222222211',
      '112222222211',
      '112222222211',
      '112222222211',
      '112222222211',
      '1111BBBB1111',
      '111111111111',
      '111111111111',
      '111111111111',
      '111111111111',
      '111111111111',
      '111111111111'],
    buildings: [
      line('palisade', [[2, 4], [3, 4], [8, 4], [9, 4], [2, 3], [2, 2], [2, 1], [9, 3], [9, 1]], 1),
      block('tower', 8, 1, 1, 1, 2), block('steps', 7, 1, 1, 1, 1), block('crates', 4, 7, 1, 1, 1)],
    props: [[2, 0, 't'], [4, 1, 'e'], [3, 3, 'e'], [8, 3, 'c'], [5, 3, 'f'], [4, 5, 'n'], [7, 6, 'n'], [1, 7, 'c'], [8, 8, 'b'], [10, 8, 't'], [0, 9, 't'], [5, 9, 'c']],
    P: row(11, 2, 9),
    E: [[5, 0], [3, 0], [4, 0], [6, 0], [7, 0], [3, 1], [5, 1], [6, 1]],
    extra: { zones: { enemy_camp: [[4, 2], [5, 2], [6, 2], [7, 2], [4, 3], [6, 3]] } } });

  // ---------------- the border gate: a wall with a rampart walk and two towers, stairs behind, a breach at the east end
  build('marches_defence', { name: 'Raiders at the Marches', theme: 'plains',
    ground: [
      '11111;;11111',
      '11111;;11111',
      '11111;;11111',
      '11111;;11111',
      '11111;;11111',
      '11111##11111',
      '11111##11111',
      '11111;;11111',
      '11111;;11111',
      '11111;;11111',
      '11111;;11111',
      '11111;;11111'],
    buildings: [
      line('gatehouse', row(5, 0, 3).concat(row(5, 8, 9)), 2),
      line('tower', [[4, 5], [7, 5]], 3),
      block('steps', 2, 6, 1, 1, 1), block('steps', 9, 6, 1, 1, 1),
      hut('house', 1, 9, 2, 2.5)],
    props: [[0, 0, 't'], [10, 1, 't'], [2, 2, 'c'], [9, 3, 'b'], [3, 3, 'b'], [4, 7, 'f'], [9, 8, 'c'], [10, 9, 'e'], [11, 11, 't']],
    P: row(10, 3, 6).concat(row(11, 3, 6)),
    E: [[6, 0], [4, 0], [5, 0], [7, 0], [4, 1], [5, 1], [6, 1], [7, 1]],
    extra: { zones: { centre: [[5, 5], [6, 5], [5, 6], [6, 6]] } } });

  // ---------------- an old working: a high shelf, a flooded cut with one plank bridge, the long way round by the east wall
  build('hollow_deep', { name: 'Hollow Deep', theme: 'cave',
    ground: [
      '444433333333',
      '444433333333',
      '333333333333',
      '111111111111',
      '111111111111',
      'wwwwwwwww111',
      'wwwwwwwww111',
      '111111111111',
      '111111111111',
      '111111111111',
      '111111111111',
      '111111111111'],
    buildings: [
      line('scaffold', [[2, 3], [7, 3]], 1),
      line('bridge', [[4, 5], [4, 6]], 1),
      line('scaffold', [[1, 8], [2, 8]], 1)],
    props: [[0, 0, 'k'], [11, 0, 'k'], [4, 1, 'b'], [11, 2, 'k'], [0, 3, 'b'], [10, 3, 'f'], [5, 4, 'c'], [3, 7, 'f'], [8, 8, 'b'], [10, 9, 'k'], [0, 10, 'b'], [0, 11, 'k']],
    P: row(11, 2, 9),
    E: [[9, 0], [6, 0], [7, 0], [8, 0], [10, 0], [7, 1], [8, 1], [9, 1]],
    extra: { shell: { top: 7, base: 1, tex: 'cliff_stone', rough: true }, light: [[10, 4, '255,150,60'], [3, 8, '255,150,60'], [1, 0, '90,220,170'], [10, 0, '90,220,170']] } });
  // ---------------- the beacon: a stair climbing round to the tower top, above a walled yard
  build('signal_tower', { name: 'Signal Tower', theme: 'stone',
    ground: [
      '222211111111',
      '222211111111',
      '222211111111',
      '22221GFEDCB1',
      '222211111111',
      '111111111111',
      '111111111111',
      '111111111111',
      '111111111111',
      '111111111111',
      '111111111111',
      '111111111111'],
    buildings: [
      line('tower', row(1, 5, 7).concat(row(2, 5, 6)), 6),
      line('wall', row(6, 0, 2), 1), line('wall', row(6, 9, 11), 1)],
    props: [[7, 1, 'f'], [0, 0, 'b'], [11, 0, 'd'], [10, 4, 'b'], [3, 5, 'c'], [2, 8, 'b'], [9, 9, 'b'], [0, 11, 'd']],
    P: row(11, 2, 9),
    E: [[2, 0], [1, 0], [3, 0], [0, 1], [1, 1], [2, 1], [3, 1], [1, 2]],
    extra: { tall: true, stairs: row(3, 5, 10).map(([x, y]) => [x, y, -1, 0]) } });

  // ---------------- a humped bone bridge between walled bridge-heads, with a one-file reed ford far to the west
  build('bone_bridge', { name: 'Bone Bridge', theme: 'fen',
    ground: [
      '111111111111',
      '111111111111',
      '111111111111',
      '11111w111111',
      'w=wwwwwwwwww',
      'w=wwwwwwwwww',
      'w=wwwwwwwwww',
      'w=wwwwwwwwww',
      '11111w111111',
      '111111111111',
      '111111111111',
      '111111111111'],
    buildings: [
      line('bone', [[5, 3], [5, 8]], 1.5), line('bone', [[5, 4], [5, 7]], 2), line('bone', [[5, 5], [5, 6]], 2.5),
      line('wall', [[3, 3], [4, 3], [6, 3], [7, 3]], 1), line('wall', [[3, 8], [4, 8], [6, 8], [7, 8]], 1),
      block('tower', 8, 3, 1, 1, 2), block('steps', 9, 3, 1, 1, 1), block('tower', 8, 8, 1, 1, 2), block('steps', 9, 8, 1, 1, 1)],
    props: [[0, 0, 't'], [11, 0, 'd'], [9, 1, 'x'], [1, 2, 'x'], [10, 2, 'd'], [2, 3, 'r'], [11, 8, 'r'], [3, 9, 'x'], [0, 9, 'd'], [10, 10, 'x'], [0, 11, 'x'], [11, 11, 'd']],
    P: row(11, 2, 9),
    E: [[5, 0], [3, 0], [4, 0], [6, 0], [4, 1], [5, 1], [6, 1], [7, 1]] });

  // ---------------- the temple stair: two landings, the middle flight fallen, so the climb splits to the wings
  const flights = [].concat(rect(4, 8, 4, 2), rect(1, 3, 3, 2), rect(8, 3, 3, 2));
  build('long_stair', { name: 'The Long Stair', theme: 'ruins',
    ground: [
      '555555555555',
      '555555555555',
      '555555555555',
      '3EEE3333EEE3',
      '3DDD3333DDD3',
      '333333333333',
      '333333333333',
      '333333333333',
      '1111CCCC1111',
      '1111BBBB1111',
      '111111111111',
      '111111111111',
      '111111111111'],
    buildings: [line('wall', row(2, 0, 0).concat(row(2, 4, 7), row(2, 11, 11)), 0), line('wall', row(7, 0, 3).concat(row(7, 8, 11)), 0)],
    props: [[2, 0, 'z'], [9, 0, 'z'], [1, 2, 'z'], [10, 2, 'z'], [5, 3, 'b'], [6, 4, 'p'], [1, 6, 'z'], [10, 6, 'z'], [5, 5, 'f'], [2, 10, 'z'], [9, 10, 'z'], [0, 11, 'p'], [11, 11, 'b']],
    P: row(12, 2, 9),
    E: [[5, 0], [3, 0], [4, 0], [6, 0], [7, 0], [4, 1], [5, 1], [6, 1]],
    extra: { stairs: flights.map(([x, y]) => [x, y, 0, -1]) } });

  // ---------------- the war camp: a ring wall on a hilltop, a stair up to the south gate and a sally gap to the west
  build('warbanner_hill', { name: 'Warbanner Hill', theme: 'stone',
    ground: [
      '111111111111',
      '113333333311',
      '113333333311',
      '113333333311',
      '1BC333333311',
      '113333333311',
      '113333333311',
      '1111CCCC1111',
      '1111BBBB1111',
      '111111111111',
      '111111111111',
      '111111111111'],
    buildings: [
      line('wall', row(1, 2, 9), 1), line('wall', [[2, 2], [2, 3], [2, 5], [9, 2], [9, 3], [9, 4], [9, 5]], 1),
      line('wall', [[2, 6], [3, 6], [8, 6], [9, 6]], 1), line('tower', [[3, 5], [8, 5]], 2)],
    props: [[4, 2, 'e'], [7, 2, 'e'], [5, 3, 'f'], [4, 6, 'n'], [7, 6, 'n'], [8, 3, 'c'], [0, 0, 'd'], [11, 0, 'b'], [1, 9, 'n'], [9, 9, 'b'], [11, 7, 'd'], [0, 10, 'b']],
    P: row(11, 2, 9),
    E: [[5, 2], [3, 2], [6, 2], [3, 3], [4, 3], [6, 3], [7, 3], [5, 4]],
    extra: { stairs: rect(4, 7, 4, 2).map(([x, y]) => [x, y, 0, -1]).concat([[1, 4, 1, 0], [2, 4, 1, 0]]) } });

  // ---------------- the watermill: a pond held by a dam, the race running under two footbridges past the mill
  build('road_river_b', { name: 'Mill Race', shore: 'gentle', theme: 'plains', water: (x, y) => y === 6 || x === 3 ? 3 : 4, // a waist-deep race off a deep pond
   
    ground: [
      '111111111111',
      '111111111111',
      'wwww11111111',
      'wwww11111111',
      'wwww11111111',
      'wwww11111111',
      'wwww:wwwww:w',
      '111111111111',
      '111111111111',
      '111111111111'],
    buildings: [
      line('quay', [[4, 2], [4, 3], [4, 4], [4, 5]], 1),
      hut('cottage', 7, 3, 2, 2.5), block('crates', 9, 3, 1, 1, 1),
      line('bridge', [[4, 6], [10, 6]], 1)],
    props: [[0, 0, 't'], [11, 0, 't'], [10, 2, 'c'], [11, 4, 't'], [2, 7, 't'], [0, 8, 'c'], [10, 8, 't'], [9, 5, 'b'], [7, 5, 'q']],
    P: row(9, 4, 7).concat(row(8, 4, 7)),
    E: [[5, 0], [4, 0], [6, 0], [7, 0], [4, 1], [5, 1], [6, 1], [7, 1]],
    extra: { pool: 'riverbank' } });

  // ---------------- Port Vane: a walled warehouse between the street and the quay, two piers out into the harbour
  build('vane_smugglers', { name: 'Port Vane Smugglers', theme: 'salt',
    ground: [
      '11111111111111',
      '11111111111111',
      '11111111111111',
      '11111111111111',
      '11111111111111',
      '11111111111111',
      '11111111111111',
      '11111111111111',
      '11111111111111',
      'wwwwwwwwwwwwww',
      'wwwwwwwwwwwwww',
      'wwwwwwwwwwwwww'],
    buildings: [
      long('barn', 4, 2, 4, 2, 2.5), block('crates', 8, 3, 1, 1, 1),
      line('wall', row(5, 2, 4).concat(row(5, 8, 10)), 1),
      hut('house', 1, 3, 2, 2.5), hut('house', 11, 3, 2, 2.5),
      line('bridge', [[3, 9], [3, 10], [3, 11]], 1), line('bridge', [[10, 9], [10, 10], [10, 11]], 1)],
    props: [[0, 0, 'c'], [13, 0, 'c'], [9, 1, 'b'], [6, 6, 'c'], [0, 7, 'c'], [13, 7, 'c'], [7, 8, 'b']],
    P: row(0, 4, 7).concat(row(1, 4, 7)),
    E: [[8, 7], [5, 7], [6, 7], [7, 7], [4, 8], [5, 8], [6, 8], [8, 8]] });
  // The six below keep the heights and blocked tiles of the layouts they replace, so movement and the favor jobs on them are unchanged.
  const at = (kind, h, ...tiles) => line(kind, tiles, h);

  // ---------------- the muster ground: a timber reviewing stand and a half-built palisade of stone across the middle
  build('muster_field', { name: 'Muster Field', theme: 'plains',
    ground: [
      '111111111111',
      '111111111111',
      '111111111111',
      '111111111111',
      '000:00000:00',
      '000:00000:00',
      '000::0000:00',
      '0000::000:00',
      '00000::::000',
      '000000::0000'],
    buildings: [
      at('scaffold', 2, [1, 1], [2, 1], [3, 1], [1, 2], [2, 2]), at('steps', 1, [4, 1], [3, 2])],
    props: [[1, 0, 'n'], [11, 0, 't'], [4, 2, 'n'], [10, 2, 'c'], [4, 3, 'c'], [10, 3, 'c'], [1, 6, 'e'], [4, 6, 'e'], [7, 6, 'e'], [1, 8, 'e'], [8, 8, 'e'], [11, 8, 'f'], [9, 9, 'e']],
    P: row(8, 3, 6).concat(row(9, 3, 6)),
    E: row(0, 5, 8).concat(row(1, 5, 8)) });

  { const m = window.GAME_DATA.maps.muster_field; // the palisade stays a true wall (props 'h'), as it was
    for (const x of [1, 2, 3, 6, 7, 8, 11]) { m.heights[4][x] = 3; m.props[x + ',4'] = 'h'; } }

  // ---------------- the long raised road: stone paving over banked ditches, a causeway over the gully, a ruined waystation to the east
  const mileRoad = [].concat(row(0, 2, 6), row(1, 2, 6), row(2, 3, 5), row(3, 3, 5), row(4, 3, 5), row(5, 4, 6), row(6, 3, 5), row(7, 3, 5), row(8, 4, 6), row(9, 4, 6), row(10, 3, 5), row(11, 3, 5), row(12, 2, 6), row(13, 2, 6));
  build('hungry_mile', { name: 'The Hungry Mile', theme: 'ash',
    ground: [
      '1B11111B11',
      '1B11111B11',
      '1AB111B011',
      '1AB1111ABB',
      '1A11111012',
      '1001111123',
      '...111..11',
      '...111..11',
      'B1A1111B23',
      '2101111B12',
      '101111B01B',
      '101111BA11',
      '1111111B11',
      '1B11111B11'],
    buildings: [line('paving', mileRoad, 1), at('paving', 2, [8, 6], [8, 7]), at('paving', 3, [9, 6], [9, 7])],
    props: [[0, 0, 'd'], [9, 0, 'd'], [7, 2, 'd'], [0, 3, 'd'], [4, 4, 'c'], [1, 5, 'd'], [8, 6, 'p'], [4, 7, 'c'], [1, 8, 'd'], [0, 10, 'd'], [7, 10, 'd'], [4, 11, 'c'], [9, 12, 'd'], [0, 13, 'd']],
    P: row(12, 3, 6).concat(row(13, 3, 6)),
    E: row(0, 3, 6).concat(row(1, 3, 6)) });

  // ---------------- the watch islet: a plank bridge from each bank, a frozen shallow to the west, a little tower climbed by ledge steps
  build('river_watch', { name: 'River Watch Standoff', theme: 'snow', water: (x, y) => y === 3 || y === 7 ? 3 : 4, // waist deep along the banks, deep between
   
    ground: [
      '111111111111',
      '111111111111',
      '111111111111',
      'wwAwwwwwwwww',
      'wwwA2222wwww',
      'wwwAB222wwww',
      'wwww2222wwww',
      'wwwwwwwwwwww',
      '111111111111',
      '111111111111',
      '111111111111',
      '111111111111'],
    buildings: [
      at('bridge', 1.5, [5, 3], [6, 7]),
      at('steps', 1, [7, 4]), at('steps', 2, [7, 5]), at('tower', 3, [6, 5])],
    props: [[0, 0, 't'], [1, 0, 't'], [10, 0, 't'], [2, 1, 'b'], [10, 1, 'b'], [0, 2, 't'], [6, 2, 'd'], [0, 8, 't'], [3, 8, 'b'], [10, 8, 't'], [7, 9, 'b'], [0, 11, 't'], [2, 11, 't'], [10, 11, 't'], [11, 11, 't']],
    P: [[4, 4], [5, 4], [6, 4], [5, 5], [4, 6], [5, 6], [6, 6], [7, 6]],
    E: row(0, 4, 7).concat(row(10, 4, 7)) });

  // ---------------- the forge: a stone stack with the anvil on top, a winding stair on the west and ledges on the east, over lava
  const forgeStair = [[2, 2], [3, 2], [2, 3], [3, 3], [4, 3], [3, 4], [3, 5]];
  build('forge_trial', { name: 'Forge Trial', theme: 'volcanic',
    ground: [
      '334444444433',
      '344444444443',
      '23DE11114432',
      '22CFG1154322',
      '122B11143200',
      '011A33332100',
      'lll=lllll=ll',
      'lll=lllll=ll',
      '000000000000',
      '000000000000',
      '000000000000',
      '000000000000'],
    buildings: [
      at('paving', 4, [4, 2], [7, 2]), at('paving', 6, [5, 2], [6, 2]), at('paving', 6, [5, 3], [6, 3]),
      at('paving', 4, [4, 4], [5, 4], [6, 4])],
    props: [[2, 0, 'f'], [9, 0, 'f'], [4, 2, 'f'], [8, 2, 'f'], [1, 8, 'v'], [8, 8, 'b'], [6, 9, 'v']],
    P: row(10, 4, 7).concat(row(11, 4, 7)),
    E: row(0, 4, 7).concat(row(1, 4, 7)),
    extra: { zones: { centre: [[5, 2], [6, 2], [5, 3], [6, 3]] }, stairs: forgeStair.map(([x, y]) => [x, y, 0, -1]) } });

  // ---------------- the obelisk on its plinth: a processional stair in the south, half-block terraces on both flanks
  const obeliskStair = [[5, 4], [6, 4], [4, 5], [5, 5], [4, 6], [5, 6], [6, 6], [7, 6], [4, 7], [5, 7], [6, 7], [7, 7]].filter(([x, y]) => y !== 6 || x < 6);
  build('ashen_obelisk', { name: 'Ashen Obelisk', theme: 'obsidian',
    ground: [
      '111222222221',
      '112222222221',
      '112222222221',
      '122222222221',
      '12222DD22221',
      'l1122CC2221l',
      'll111BB111ll',
      'lll0AAAA00ll',
      '0ll000000000',
      '00ll00000000',
      '00000000l000',
      '000000000ll0'],
    buildings: [
      at('paving', .5, [3, 1], [10, 1], [3, 2], [10, 2], [3, 3], [10, 3]),
      at('paving', 2, [4, 1], [5, 1], [6, 1], [7, 1], [8, 1], [9, 1], [4, 2], [5, 2], [6, 2], [7, 2], [8, 2], [9, 2], [4, 3], [5, 3], [6, 3], [7, 3], [8, 3], [9, 3], [4, 4], [7, 4], [8, 4], [9, 4])],
    props: [[0, 0, 'k'], [6, 2, 'o'], [6, 3, 'f'], [4, 6, 'k'], [6, 8, 'k'], [9, 9, 'k'], [0, 11, 'k']],
    P: row(10, 3, 6).concat(row(11, 3, 6)),
    E: [[5, 1], [4, 1], [6, 1], [7, 1], [8, 1], [4, 2], [9, 2], [8, 3]],
    extra: { stairs: obeliskStair.map(([x, y]) => [x, y, 0, -1]) } });

  // ---------------- the rotten causeway: one stone road whole, one broken down to the mud, a stilt hut and plank walk between
  build('road_marsh_a', { name: 'Rotten Causeway', theme: 'swamp',
    ground: [
      '111111111111',
      '111111111111',
      '0##wwwwww##0',
      'w#wwwwwww#ww',
      'w##wwwwwww0w',
      'w#w110www0ww',
      'w#ww11wwww0w',
      'w#wwwwwww#ww',
      '0##wwwwww##0',
      '111111111111'],
    buildings: [
      at('scaffold', 1, [3, 5]), at('scaffold', 2, [4, 5]), at('scaffold', 1, [4, 6], [5, 6]),
      at('bridge', 1, [2, 6], [3, 6])],
    props: [[0, 0, 'd'], [10, 0, 'r'], [9, 1, 'r'], [5, 5, 'e'], [11, 9, 'd']],
    P: row(9, 2, 9),
    E: row(0, 3, 6).concat(row(1, 3, 6)),
    extra: { pool: 'marsh' } });
  // ---------------- restyled in place: stonework and paving drawn over the layout as it is. Heights, slopes and blocked tiles are not
  // touched, so these change nothing in play.
  // dress(id, {kind: (h, x, y) => bool}, paved(h, x, y)): the flat, open tiles each test picks
  function dress(id, kinds, paved) {
    const m = window.GAME_DATA.maps[id], skip = new Set((m.rocks || []).map(String).concat((m.slopes || []).map(([x, y]) => x + ',' + y)));
    const pick = test => { const out = []; m.heights.forEach((r, y) => r.forEach((h, x) => { const k = x + ',' + y; if (!skip.has(k) && m.props[k] !== 'h' && test(h, x, y)) { skip.add(k); out.push([x, y]); } })); return out; };
    m.buildings = (m.buildings || []).concat(Object.entries(kinds).map(([kind, test]) => ({ kind, tiles: pick(test) })).filter(b => b.tiles.length));
    if (paved) { const R = new Set((m.rocks || []).map(String)); m.paved = []; // paving follows slopes too
      m.heights.forEach((r, y) => r.forEach((h, x) => { if (!R.has(x + ',' + y) && paved(h, x, y)) m.paved.push([x, y]); })); }
  }
  const among = list => { const S = new Set(list.map(String)); return (h, x, y) => S.has(x + ',' + y); };

  dress('king_spire', { paving: h => h >= 1 });                                       // the spire as a stepped stone tower
  dress('ash_stair', { basalt: h => h >= 2 });                                        // the hillside of broken basalt columns
  dress('golden_reach', { field: h => h >= 2 });                                      // wheat terraces behind stone retaining walls
  dress('ashfall_reach', { paving: among([[3, 2], [5, 2], [6, 2], [3, 3], [4, 3], [5, 3], [8, 6], [7, 7], [8, 7], [6, 8], [7, 8], [8, 8]]) }); // the buried houses' floors
  dress('pyre_field', { paving: h => h >= 3, scaffold: h => h === 2 });               // timber pyre platforms round a stone mound
  // ---------------- the crossroads: two tracks, clear from edge to edge for carts; the shrine stands on a low mound in the corner
  // field beside the junction, with a stair up from the road. Low field walls and a farmhouse.
  build('road_plains_a', { name: 'Crossroads Field', theme: 'plains',
    ground: [
      '1111;;1111',
      '1111;;1111',
      '1111;;1111',
      '1111;;1111',
      ';;;;;;;;;;',
      ';;;;;;;;;;',
      '111111BB11',
      '1111;;1111',
      '1111;;1111',
      '1111;;1111'],
    buildings: [
      line('paving', [[6, 7], [7, 7], [8, 7], [6, 8], [7, 8]], 1),
      line('wall', [[6, 2], [6, 3], [8, 3], [9, 3], [0, 6], [1, 6], [3, 6], [3, 7]], .5),
      hut('cottage', 2, 2, 2, 2.5), block('crates', 7, 3, 1, 1, 1)],
    props: [[7, 8, 'z'], [8, 7, 'f'], [0, 0, 't'], [9, 9, 't'], [9, 6, 't'], [2, 7, 'c']],
    P: row(8, 0, 3).concat(row(9, 0, 3)),
    E: row(0, 7, 9).concat(row(1, 7, 9), [[7, 2], [8, 2]]),
    extra: { pool: 'plains', stairs: [[6, 6, 0, 1], [7, 6, 0, 1]] } });
  // ---------------- the farm: a barn on a rise behind a stair, the sunken track running clear between the fields, an orchard in rows
  build('road_plains_b', { name: 'Farm Track', theme: 'wheat',
    ground: [
      '111111111111',
      '122222211111',
      '122222211111',
      '122222211111',
      '122222211111',
      '111BB1111111',
      '::::::::::::',
      '::::::::::::',
      '111111111111',
      '111111111111',
      '111111111111',
      '111111111111'],
    buildings: [
      long('barn', 2, 2, 4, 2, 2.5),
      line('wall', [[0, 5], [1, 5], [2, 5], [5, 5], [6, 5]], .5),
      block('crates', 9, 9, 1, 1, 1)],
    props: [[0, 0, 't'], [0, 2, 't'], [8, 3, 't'], [10, 3, 't'], [8, 5, 't'], [10, 5, 't'], [11, 4, 'c'], [5, 8, 't'], [7, 8, 't'], [5, 10, 't'], [7, 10, 't'], [10, 10, 'c'], [11, 11, 't']],
    P: row(10, 0, 3).concat(row(11, 0, 3)),
    E: row(0, 8, 11).concat(row(1, 8, 11)),
    extra: { pool: 'plains', stairs: [[3, 5, 0, -1], [4, 5, 0, -1]] } });

  const MAPS = window.GAME_DATA.maps;

  // ---------------- the sunken causeway: a paved road that steps down to a drowned stretch and up again, broken arches at its kerbs,
  // a narrow reed ford along each side as the long way round
  const end = row(0, 3, 8).concat(row(1, 3, 8), row(2, 3, 8), row(9, 3, 8), row(10, 3, 8), row(11, 3, 8));
  build('sunken_causeway', { name: 'Sunken Causeway', theme: 'marsh',
    ground: [
      '111111111111',
      '111111111111',
      'w0w111111w0w',
      'w0wwBBBBww0w',
      'w0ww####ww0w',
      'w0ww####ww0w',
      'w0ww####ww0w',
      'w0ww####ww0w',
      'w0wwBBBBww0w',
      'w0w111111w0w',
      '111111111111',
      '111111111111'],
    buildings: [line('paving', end, 1)],
    props: [[0, 0, 'r'], [10, 0, 'r'], [3, 2, 'p'], [8, 2, 'p'], [3, 9, 'p'], [8, 9, 'p'], [0, 11, 'r'], [10, 11, 'r']],
    P: row(10, 3, 6).concat(row(11, 3, 6)),
    E: row(0, 3, 6).concat(row(1, 3, 6)),
    extra: { stairs: row(3, 4, 7).map(([x, y]) => [x, y, 0, -1]).concat(row(8, 4, 7).map(([x, y]) => [x, y, 0, 1])) } });

  // ---------------- peat cuttings: the cut trenches are trodden brown peat, the banks still turfed
  dress('mirefen', {});
  MAPS.mirefen.paths = []; MAPS.mirefen.heights.forEach((r, y) => r.forEach((h, x) => { if (h < 2 && !MAPS.mirefen.props[x + ',' + y]) MAPS.mirefen.paths.push([x, y]); }));

  // ---------------- salt pans: plank walkways on the rims between the pans, and the salt-works shed under a proper roof
  const shed = []; for (let y = 4; y <= 6; y++) for (let x = 9; x <= 11; x++) shed.push([x, y]);
  { const m = MAPS.saltmere; for (const [x, y] of shed) { m.heights[y][x] = y === 5 ? 3 : 2.5; delete m.props[x + ',' + y]; m.rocks = m.rocks.filter(r => r + '' !== x + ',' + y); m.slopes = (m.slopes || []).filter(([a, b]) => a !== x || b !== y); }
    m.heights[3][11] = 1.5; // a crate up to the eaves
    m.buildings = [{ kind: 'barn', tiles: shed, door: [10, 6, 2] }, { kind: 'crates', tiles: [[11, 3]] }]; }
  dress('saltmere', { scaffold: (h, x, y) => y !== 3 | x !== 11 && h === .5 && !shed.some(t => t + '' === x + ',' + y) });

  // ---------------- the quarry isle: lime kilns on the plateau, a cut stone stair and a timber jetty at the only landing
  for (const [k, p] of Object.entries(MAPS.quicklime_pits.props)) if (p === 'f') MAPS.quicklime_pits.props[k] = 'K';
  dress('quicklime_pits', { scaffold: (h, x, y) => y >= 10 && x >= 7, steps: (h, x, y) => (y === 8 || y === 9) && x >= 7 && x <= 10 && h <= 2 });
})();
