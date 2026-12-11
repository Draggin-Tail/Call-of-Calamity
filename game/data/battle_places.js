/* Battle maps built as places (design/map_pass_4.md, design/map_inspiration.md): flat terraces with crisp edges, buildings whose
   roofs are ground, water and drops that make crossings. Each replaces the map of the same id from maps.js (which keeps its place in
   the list), using the builder in place_maps.js. Ground 1 is the usual floor here, so water ('w', at 0) reads as a channel. */
(function () {
  const { build, hut, long, block, line, rect } = window.GAME_MAPKIT;
  const row = (y, x0, x1) => rect(x0, y, x1 - x0 + 1, 1);

  // ---------------- a ford under a ruined toll tower: the bandits hold the terrace on the north bank
  build('bandit_ford', { name: 'Bandit Ford', theme: 'plains',
    ground: [
      '333332221111',
      '333332221111',
      '222222221111',
      '111111111111',
      '111111111111',
      'www==wwwww1w',
      'ww==wwwwwwww',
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
      '222211111111',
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
      line('steps', [[9, 3]], 1), line('steps', [[8, 3]], 2), line('steps', [[7, 3]], 3), line('steps', [[6, 3]], 4), line('steps', [[5, 3]], 5),
      line('wall', row(6, 0, 2), 1), line('wall', row(6, 9, 11), 1)],
    props: [[7, 1, 'f'], [0, 0, 'b'], [11, 0, 'd'], [10, 4, 'b'], [3, 5, 'c'], [2, 8, 'b'], [9, 9, 'b'], [0, 11, 'd']],
    P: row(11, 2, 9),
    E: [[2, 0], [1, 0], [3, 0], [0, 1], [1, 1], [2, 1], [3, 1], [1, 2]],
    extra: { tall: true } });

  // ---------------- a humped bone bridge between walled bridge-heads, with a one-file reed ford far to the west
  build('bone_bridge', { name: 'Bone Bridge', theme: 'fen',
    ground: [
      '111111111111',
      '111111111111',
      '111111111111',
      '111111111111',
      'w=wwwwwwwwww',
      'w=wwwwwwwwww',
      'w=wwwwwwwwww',
      'w=wwwwwwwwww',
      '111111111111',
      '111111111111',
      '111111111111',
      '111111111111'],
    buildings: [
      line('bone', [[5, 4], [5, 7]], 2), line('bone', [[5, 5], [5, 6]], 3),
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
  build('road_river_b', { name: 'Mill Race', theme: 'plains',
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
})();
