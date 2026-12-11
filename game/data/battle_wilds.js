/* Battle maps redesigned with a flavour of their own (map pass 4, batch 6 on). Built with the place builder (GAME_MAPKIT); loaded
   after battle_places.js. Each build() replaces the maps.js entry of the same id. Natural ground slopes; built things stay crisp. */
(function () {
  const { build, hut, block, line, rect } = window.GAME_MAPKIT;
  const row = (y, x0, x1) => rect(x0, y, x1 - x0 + 1, 1);
  const rows = (x0, x1, ...ys) => [].concat(...ys.map(y => row(y, x0, x1)));
  // every tile of these ground rows that matches a test
  const where = (ground, test) => { const o = []; ground.forEach((r, y) => [...r].forEach((c, x) => { if (test(c, x, y)) o.push([x, y]); })); return o; };

  // ---------------- Fallen Cloister: a stone walk and its columns round a sunken lawn, a well at its heart, the bell tower broken
  const garth = rows(2, 7, 3, 4, 5, 6), cloister = ['2222222222', '2222222222', '2222BB2222', '2211111122', '2211111122', '2211111122', '2211111122', '2222BB2222', '2222222222', '2222222222'];
  build('road_ruins_a', { name: 'Fallen Cloister', theme: 'ruins', ground: cloister,
    buildings: [
      line('terrace', garth.filter(([x, y]) => !(x === 4 && y === 4)), 0), block('well', 4, 4, 1, 1, 0),
      line('paving', where(cloister, (c, x, y) => c === '2' && !((y < 2 && x >= 6) || (x === 4 && y === 4))), 0),
      line('steps', [[6, 0]], 1), line('steps', [[7, 0]], 2), line('tower', [[8, 0], [9, 0], [9, 1]], 3)],
    props: [[2, 2, 'z'], [7, 2, 'z'], [2, 7, 'z'], [7, 7, 'z'], [1, 4, 'z'], [8, 4, 'z'], [3, 4, 'd'], [6, 5, 'g'], [0, 0, 'p'], [0, 9, 'p'], [9, 9, 'N']],
    P: rows(2, 5, 8, 9), E: rows(2, 5, 0, 1),
    extra: { pool: 'ruins', stairs: [[4, 2, 0, -1], [5, 2, 0, -1], [4, 7, 0, 1], [5, 7, 0, 1]] } });

  // ---------------- Chapel Yard: a roofless chapel on its plinth, broken walls and pews, a graveyard under the door
  const nave = rows(2, 7, 1, 2, 3, 4);
  build('road_ruins_b', { name: 'Chapel Yard', theme: 'ruins',
    ground: ['1111111111', '1122222211', '1122222211', '1122222211', '1122222211', '1111BB1111', '1111;;1111', '1111;;1111', '1111;;1111', '1111;;1111'],
    buildings: [
      line('paving', nave, 0),
      line('tower', [[8, 0]], 3), line('steps', [[9, 0]], 2), line('steps', [[9, 1]], 1)],
    props: [[4, 0, 'N'], [2, 1, 'a'], [7, 1, 's'], [2, 3, 'm'], [7, 3, 'm'], [2, 4, 'z'], [7, 4, 'z'], [0, 6, 'g'], [2, 6, 'g'], [7, 6, 'g'], [9, 6, 'g'], [1, 7, 'g'], [8, 7, 'g'], [0, 9, 'd'], [9, 9, 't']],
    P: row(9, 2, 7).concat([[2, 8], [7, 8]]), E: rows(3, 6, 1, 2),
    extra: { pool: 'ruins', stairs: [[4, 5, 0, -1], [5, 5, 0, -1]] } });

  { const m = window.GAME_DATA.maps.road_ruins_b; // the broken chapel walls: true walls (props 'h'), with the window gaps left open
    for (const [x, y] of [[2, 0], [3, 0], [6, 0], [7, 0], [1, 1], [1, 2], [1, 4], [8, 1], [8, 3], [8, 4]]) { m.heights[y][x] = y ? 4 : 3 + (x % 5 ? 1 : 0); m.props[x + ',' + y] = 'h'; } }

  // ---------------- Bargeman's Cairn: a canal between cobbled towpaths; two lock gates and a red barge to cross by, the cairn above
  build('bargemans_cairn', { name: "Bargeman's Cairn", theme: 'marsh',
    ground: ['111111111111', '111111111111', 'BBBBBBBBBBBB', '222222222222', 'wwwwwwwwwwww', 'wwwwwwwwwwww', 'wwwwwwwwwwww', 'wwwwwwwwwwww', '222222222222', 'BBBBBBBBBBBB', '111111111111', '111111111111'],
    buildings: [line('bridge', [[1, 4], [1, 5], [1, 6], [1, 7]], 2), line('bridge', [[10, 4], [10, 5], [10, 6], [10, 7]], 2), line('barge', rows(5, 6, 4, 5, 6, 7), 1)],
    props: [[2, 1, 'C'], [0, 0, 't'], [11, 0, 't'], [9, 1, 'c'], [3, 10, 'c'], [9, 10, 'H'], [0, 11, 'r'], [11, 11, 't'], [0, 3, 'L'], [11, 8, 'L'], [5, 5, 'c'], [6, 6, 'n']],
    P: rows(4, 7, 10, 11), E: rows(4, 7, 0, 1),
    extra: { paved: rows(0, 11, 3, 8) } });

  // ---------------- Beacon Hill: a round hill with a sheer north face, a trodden path up the south side, the great beacon among stones
  build('beacon_hill', { name: 'Beacon Hill', theme: 'highland',
    ground: ['111111111111', '111111111111', '111133331111', '11BC4444CB11', '1BCD4444DCB1', '1BCD4444DCB1', '11BCDDDDCB11', '111BCCCCB111', '1111BBBB1111', '111111111111', '111111111111', '111111111111'],
    buildings: [],
    props: [[5, 4, 'I'], [4, 3, 'S'], [7, 3, 'S'], [4, 5, 'S'], [7, 5, 'S'], [0, 2, 'b'], [10, 1, 'C'], [1, 9, 't'], [10, 8, 'b'], [11, 10, 't'], [0, 11, 'b']],
    P: rows(4, 7, 10, 11), E: rows(4, 7, 0, 1),
    extra: { paths: [[6, 11], [5, 10], [5, 9], [5, 8], [5, 7], [5, 6], [5, 5], [3, 9], [3, 8], [3, 7], [3, 6]] } });

  // ---------------- The Lowmeadows: a stream with a gravel ford and a plank footbridge, haystacks, a sheepfold, hedge trees
  build('lowmeadows', { name: 'The Lowmeadows', theme: 'meadow',
    ground: ['11111111111111', '11111111111111', '11111111111111', '11111111111111', '11AA11www11111', 'ww00wwwwwwwwww', 'ww00wwwwwwwwww', 'wwAAwww1111www', '11111111111111', '11111111111111', '11111111111111', '11111111111111'],
    buildings: [line('bridge', [[9, 5], [10, 5], [9, 6], [10, 6]], 1.5)],
    props: [[2, 1, 'H'], [3, 2, 'H'], [11, 2, 'H'], [1, 9, 'H'], [11, 9, 'c'], [9, 8, 'F'], [10, 8, 'F'], [11, 8, 'F'], [12, 8, 'F'], [12, 9, 'F'], [12, 10, 'F'], [9, 9, 'F'], [0, 0, 't'], [1, 3, 't'], [4, 3, 't'], [5, 3, 't'], [12, 3, 't'], [13, 0, 't'], [0, 11, 't'], [2, 8, 't'], [6, 8, 't']],
    P: rows(4, 7, 10, 11), E: rows(6, 9, 0, 1),
    extra: { paths: [[5, 9], [4, 9], [3, 8], [2, 7], [2, 4], [3, 3], [8, 8], [9, 7], [10, 4], [9, 3], [8, 2]] } });

  // ---------------- The Fogwater: a drowned shrine on its island, reached by a plank jetty, stepping stones or the reed shallows
  build('fogwater', { name: 'The Fogwater', theme: 'fen',
    ground: ['111111111111', '111111111111', '111111111111', 'w0wwww1wwwww', 'w0wBBBBBBwww', 'w0wB2222Bwww', 'w0wB2222Bw0w', 'w0wBBBBBBw0w', 'w0wwwwwwww0w', '111111111111', '111111111111', '111111111111'],
    buildings: [line('bridge', [[5, 8]], 1), line('paving', rows(4, 7, 5, 6), 0)],
    props: [[4, 5, 'z'], [7, 5, 'N'], [4, 6, 'L'], [7, 6, 'z'], [0, 2, 'r'], [11, 2, 'd'], [2, 1, 'M'], [9, 1, 'r'], [3, 9, 'd'], [8, 10, 'M'], [0, 11, 'r'], [11, 9, 'L']],
    P: rows(4, 7, 10, 11), E: rows(4, 7, 0, 1) });

  // ---------------- The Elderwood: giant trees and arching roots, a root shelf stepping down to a hollow ringed with old stones
  const elder = ['444444444444', '444444444444', 'DDDDDDDDDDDD', 'CCCCCCCCCCCC', 'BBBBBBBBBBBB', '111111111111', '1111AAAA1111', '1111AAAA1111', '111111111111', '111111111111', 'BBBBBBBBBBBB', '222222222222', '222222222222', '222222222222'];
  build('elderwood', { name: 'The Elderwood', theme: 'deepwood', ground: elder,
    buildings: [line('rootshelf', rows(0, 2, 0, 1).concat(rows(9, 11, 0, 1)), 0)],
    props: [[1, 1, 'T'], [10, 0, 'T'], [2, 4, 'T'], [10, 5, 'T'], [1, 9, 'T'], [9, 11, 'T'], [5, 3, 'R'], [8, 9, 'R'], [4, 6, 'S'], [7, 6, 'S'], [4, 8, 'S'], [7, 8, 'S'], [1, 7, 'M'], [10, 8, 'M'], [0, 13, 'T'], [11, 13, 't']],
    P: rows(4, 7, 12, 13), E: rows(4, 7, 0, 1) });

  // ---------------- Glass Hollow: a crater of fused glass, a ramped rim round a glittering floor, the lightning spire in its middle
  const crater = ['111111111111', '111111111111', '111BBBBBB111', '11B222222B11', '11B2BBBB2B11', '11B2B11B2B11', '11B2B11B2B11', '11B2BBBB2B11', '11B222222B11', '111BBBBBB111', '111111111111', '111111111111'];
  build('glass_hollow', { name: 'Glass Hollow', theme: 'glass', ground: crater,
    buildings: [line('glass', where(crater, (c, x, y) => (c === '2' || c === '1') && x >= 3 && x <= 8 && y >= 3 && y <= 8 && !(x === 5 && y === 5)), 0)],
    props: [[5, 5, 'G'], [3, 3, 'G'], [8, 8, 'G'], [0, 3, 'k'], [11, 8, 'k'], [1, 10, 'G'], [10, 1, 'G'], [0, 8, 'b'], [11, 3, 'b']],
    P: rows(4, 7, 10, 11), E: rows(4, 7, 0, 1) });

  // ---------------- The Greatwood: ancient trunks, a gully crossed by two fallen logs, the hunting lodge on its rise
  build('greatwood', { name: 'The Greatwood', theme: 'forest',
    ground: ['11111111111111', '11111111111111', '11111111111111', '11111111111111', '11111111111111', 'AAAAAAAAAAAAAA', '00000000000000', '00000000000000', 'AAAAAAAAAAAAAA', '11111111BB1111', '11111112222221', '11111112222221', '11111112222221', '11111111111111'],
    buildings: [line('bridge', [[3, 5], [3, 6], [3, 7], [3, 8]], .5), line('bridge', [[10, 5], [10, 6], [10, 7], [10, 8]], .5), hut('inn', 10, 11, 2, 2.5)],
    props: [[1, 2, 'T'], [5, 3, 'T'], [11, 1, 'T'], [8, 4, 'T'], [1, 10, 'T'], [4, 11, 'T'], [13, 8, 'T'], [0, 6, 'R'], [6, 7, 'M'], [12, 6, 'M'], [3, 0, 't'], [12, 3, 't'], [0, 13, 't'], [13, 13, 't']],
    P: rows(4, 7, 12, 13).filter(([x]) => x < 7).concat([[3, 12], [3, 13]]), E: rows(5, 8, 0, 1) });

  // ---------------- Dewfall Glade: a spring, a fairy mound crowned with stones, a ring of mushrooms among the trees
  build('dewfall_glade', { name: 'Dewfall Glade', theme: 'meadow',
    ground: ['1111111111', '1111111111', '1111111111', '1111BBBB11', '1ww1B22B11', 'www1B22B11', '1ww1BBBB11', '1111111111', '1111111111', '1111111111'],
    buildings: [],
    props: [[4, 4, 'S'], [6, 4, 'S'], [5, 6, 'S'], [3, 3, 'M'], [8, 3, 'M'], [8, 6, 'M'], [3, 7, 'M'], [0, 0, 'T'], [9, 0, 't'], [0, 2, 't'], [9, 4, 't'], [0, 8, 't'], [9, 9, 'T'], [1, 7, 't'], [8, 2, 't']],
    P: rows(2, 5, 8, 9), E: rows(3, 6, 0, 1) });

  // ---------------- Brazier Peak: a fire temple on a split summit, one narrow bridge over the drop, the long way round below
  build('brazier_peak', { name: 'Brazier Peak', theme: 'stone',
    ground: ['............', '6666....6666', '6666....6666', '6666....6666', 'FFFF....FFFF', 'EEEE....EEEE', '444444444444', '444444444444', 'DDDD4444DDDD', 'CCCC4444CCCC', '222222222222', '222222222222'],
    buildings: [line('bridge', row(2, 4, 7), 6), line('paving', rows(0, 3, 1, 2, 3).concat(rows(8, 11, 1, 2, 3)), 0)],
    props: [[0, 3, 'f'], [11, 3, 'f'], [3, 3, 'z'], [8, 3, 'z'], [4, 6, 'f'], [7, 6, 'f'], [0, 6, 'b'], [11, 7, 'b'], [5, 10, 'N']],
    P: rows(0, 3, 1, 2), E: rows(8, 11, 1, 2),
    extra: { stairs: rows(0, 3, 4, 5).concat(rows(8, 11, 4, 5)).map(([x, y]) => [x, y, 0, -1]) } });

  // ---------------- Giant's Tooth: a road through a cleft strewn with a giant's bones, the tooth itself on the north crag
  build('giants_tooth', { name: "Giant's Tooth", theme: 'stone',
    ground: ['66666666FEDCB1', '66666666FEDCB1', '66666666FEDCB1', '11111111111111', '11111111111111', '11::::::::::11', '11::::::::::11', '11111111111111', '11111111111111', '1BCDE555555555', '1BCDE555555555', '1BCDE555555555'],
    buildings: [],
    props: [[3, 1, 'J'], [2, 3, 'W'], [9, 3, 'b'], [5, 8, 'W'], [11, 8, 'b'], [0, 0, 'b'], [7, 0, 'C'], [13, 11, 'd'], [8, 10, 'W']],
    P: rows(0, 1, 4, 5, 6, 7), E: rows(12, 13, 4, 5, 6, 7) });
})();
