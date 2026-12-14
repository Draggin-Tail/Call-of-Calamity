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

  // ================ batch 7: natural ground shaped by rule. shape() reads a height from the tile's place on the hex plane, then holds
  // the pinned tiles (spawns, job tiles) level and lets the ground fall away from them no faster than half a level a tile.
  const hexd = (ax, ay, bx, by) => { const q = (x, y) => x - ((y - (y & 1)) >> 1); const dq = q(ax, ay) - q(bx, by), dr = ay - by; return Math.max(Math.abs(dq), Math.abs(dr), Math.abs(dq + dr)); };
  const dist2 = (px, py, qx, qy) => Math.hypot(px - qx, py - qy);
  const seg = (px, py, [ax, ay], [bx, by]) => { const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1))); return dist2(px, py, ax + t * dx, ay + t * dy); };
  const W2 = (x, y) => [x + (y & 1) / 2, y * .866]; // a tile's place on the plane
  const lineD = (x, y, pts) => { const [px, py] = W2(x, y); let d = 99; for (let i = 1; i < pts.length; i++) d = Math.min(d, seg(px, py, W2(...pts[i - 1]), W2(...pts[i]))); return d; };
  const spot = (x, y, cx, cy) => dist2(...W2(x, y), ...W2(cx, cy));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // f returns a height (or a ground letter for water, lava and holes, which the shaping skips); the result has no ledge anywhere
  function shape(W, H, f, pins = []) {
    const cells = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let h = f(x, y);
      if (typeof h !== 'string') {
        let lo = -9, hi = 99;
        for (const [tiles, p] of pins) for (const [a, b] of tiles) { const d = hexd(x, y, a, b) * .5; lo = Math.max(lo, p - d); hi = Math.min(hi, p + d); }
        h = Math.round(clamp(Math.max(Math.min(h, hi), lo), 0, 8) * 2) / 2;
      }
      cells.push({ x, y, h });
    }
    const land = cells.filter(c => typeof c.h === 'number'), raw = new Map(land.map(c => [c, c.h]));
    for (const c of land) for (const o of land) c.h = Math.min(c.h, raw.get(o) + hexd(c.x, c.y, o.x, o.y) * .5);
    const ch = h => typeof h === 'string' ? h : h % 1 ? String.fromCharCode(65 + Math.floor(h)) : String(h);
    return Array.from({ length: H }, (_, y) => cells.slice(y * W, y * W + W).map(c => ch(c.h)).join(''));
  }
  const iced = g => { const ice = []; g.forEach((r, y) => [...r].forEach((c, x) => { if (c === 'A' || c === '0') ice.push([x, y]); })); return [g.map(r => r.replace(/A/g, '0')), ice]; };

  // ---------------- Classic Ridge: a long grass ridge running corner to corner with one saddle through it, a farm's haystacks under it
  { const P = rows(0, 3, 10, 11), E = rows(4, 7, 0, 1).concat([[8, 1]]).filter(([x, y]) => !(x === 4 && y === 1));
    build('classic_ridge', { name: 'Classic Ridge', theme: 'plains',
      ground: shape(10, 12, (x, y) => { const d = lineD(x, y, [[0, 2], [9, 9]]), saddle = spot(x, y, 4, 5.5); return Math.min(clamp(5 - d * 1.1, 1, 4), 2 + Math.max(0, saddle - 1.2) * .7); }, [[P, 1], [E, 1]]),
      buildings: [],
      props: [[0, 3, 'C'], [1, 2, 'A'], [8, 8, 'S'], [9, 9, 'A'], [7, 3, 'H'], [8, 4, 'H'], [9, 3, 't'], [1, 7, 'H'], [0, 8, 'F'], [1, 8, 'F'], [0, 0, 't'], [1, 0, 't'], [9, 11, 't'], [6, 10, 'b']],
      P, E, extra: { paths: [[5, 0], [4, 1], [4, 2], [3, 3], [4, 4], [3, 5], [4, 6], [3, 7], [3, 8], [2, 9], [2, 10]] } }); }

  // ---------------- Corner Ambush: a holloway through the wood, banked high on both sides, turning blind round a great fallen root
  { const lane = [[1, 11], [2, 8], [2, 5], [4, 3], [7, 2], [11, 0]], P = rows(0, 3, 10, 11), E = rows(8, 11, 0, 1);
    build('corner_ambush', { name: 'Corner Ambush', theme: 'forest',
      ground: Array.from({ length: 12 }, (_, y) => Array.from({ length: 12 }, (_, x) => { // the lane floor, then a sheer step of one up onto each bank
        const d = lineD(x, y, lane), spawn = P.concat(E).some(t => t[0] === x && t[1] === y), h = spawn || d <= 1.3 ? 1 : 2 + Math.round(clamp((d - 2.8) * .5, 0, 1) * 2) / 2;
        return h % 1 ? String.fromCharCode(65 + Math.floor(h)) : String(h); }).join('')),
      buildings: [],
      props: [[5, 5, 'R'], [4, 6, 'M'], [0, 1, 'T'], [3, 0, 't'], [1, 3, 't'], [6, 0, 't'], [7, 5, 'T'], [9, 4, 't'], [10, 7, 'T'], [6, 8, 't'], [5, 10, 't'], [8, 10, 't'], [11, 11, 'T'], [11, 5, 'd'], [0, 6, 't'], [8, 6, 'b'], [3, 7, 'd']],
      P, E, extra: { paths: [[1, 10], [1, 9], [2, 8], [1, 7], [2, 6], [2, 5], [3, 4], [4, 3], [5, 3], [6, 2], [7, 2], [8, 1], [9, 1]] } }); }

  // ---------------- Twin Clifftops: two high cliffs over a gorge, a plank bridge at each end and a rock stack in the middle
  build('twin_cliffs', { name: 'Twin Clifftops', theme: 'stone',
    ground: (() => { const g = shape(12, 12, (x, y) => 5 + Math.max(0, 2 - Math.min(spot(x, y, 11, 0), spot(x, y, 0, 11)) * .55), [[rows(2, 5, 0, 1), 5], [rows(6, 9, 10, 11), 5], [rows(0, 11, 3, 7), 5]]);
      return g.map((r, y) => y < 4 || y > 6 ? r : [...r].map((c, x) => y === 5 && (x === 5 || x === 6) ? '5' : '.').join('')); })(),
    buildings: [line('bridge', [[1, 4], [1, 5], [1, 6]], 5), line('bridge', [[10, 4], [10, 5], [10, 6]], 5), line('bridge', [[5, 4], [6, 4], [5, 6], [6, 6]], 5)],
    props: [[0, 3, 'N'], [2, 7, 'N'], [9, 3, 'n'], [11, 7, 'n'], [11, 0, 'C'], [0, 11, 'C'], [7, 2, 'b'], [4, 9, 'b'], [0, 1, 'd'], [11, 10, 'd'], [8, 1, 'A'], [3, 10, 'A']],
    P: rows(6, 9, 10, 11), E: rows(2, 5, 0, 1), extra: { tall: true } });

  // ---------------- The Hollow Fields: old barrows in sunken pasture, a cart track straight across, hedge fences and ricks
  { const P = rows(0, 3, 10, 11), E = rows(8, 11, 0, 1), flat = rows(4, 10, 4, 7);
    build('hollow_fields', { name: 'The Hollow Fields', theme: 'meadow',
      ground: shape(12, 12, (x, y) => 1 + Math.max(0, 2.6 - spot(x, y, 2, 2.5) * .8, 2.4 - spot(x, y, 9, 9) * .8, 1.2 - spot(x, y, 6, 1) * .7) - Math.max(0, .9 - spot(x, y, 2, 7) * .5), [[P, 1], [E, 1], [flat, 1]]),
      buildings: [],
      props: [[2, 2, 'S'], [9, 9, 'C'], [11, 4, 'F'], [11, 3, 'F'], [7, 2, 'F'], [8, 2, 'F'], [9, 2, 'F'], [2, 8, 'F'], [3, 8, 'F'], [8, 8, 'S'], [10, 10, 'S'], [5, 10, 'H'], [6, 9, 'H'], [0, 0, 't'], [5, 0, 't'], [0, 5, 't'], [11, 7, 't'], [11, 11, 't'], [1, 4, 'd'], [4, 2, 'S']],
      P, E, extra: { paths: row(5, 0, 11) } }); }

  // ---------------- Gallows Hill: a bare hill with the gibbet on its crown, graves round its foot, a worn track up from the low field
  { const P = rows(4, 7, 10, 11), E = rows(8, 11, 0, 1);
    build('gallows_hill', { name: 'Gallows Hill', theme: 'stone',
      ground: shape(12, 12, (x, y) => clamp(6 - spot(x, y, 3, 2) * 1.05, 1, 5), [[P, 1], [E, 2]]),
      buildings: [],
      props: [[3, 2, 'Y'], [1, 1, 'd'], [5, 1, 'S'], [0, 7, 'g'], [11, 8, 'g'], [0, 10, 'g'], [1, 11, 'g'], [2, 10, 'g'], [11, 11, 'g'], [8, 11, 'd'], [11, 2, 'd'], [6, 0, 'g'], [7, 1, 'g'], [0, 0, 'b']],
      P, E, extra: { paths: [[5, 9], [4, 8], [5, 7], [4, 6], [4, 5], [3, 4], [3, 3]] } }); }

  // ---------------- Greycrown Peak: a long climb to a summit ringed with a crown of crags
  { const P = rows(0, 3, 12, 13), E = rows(7, 10, 9, 9).concat(rows(8, 11, 10, 10));
    build('greycrown_peak', { name: 'Greycrown Peak', theme: 'stone',
      ground: shape(14, 14, (x, y) => clamp(9.2 - spot(x, y, 10, 3) * .75, 1, 8), [[E, 4], [P, 1]]),
      buildings: [],
      props: [[10, 3, 'I'], [8, 2, 'A'], [9, 1, 'A'], [11, 1, 'A'], [12, 3, 'A'], [11, 5, 'A'], [8, 4, 'A'], [13, 0, 'A'], [3, 4, 'b'], [4, 8, 'b'], [1, 8, 'd'], [12, 12, 'b'], [6, 12, 'C'], [0, 0, 'A'], [2, 2, 't']],
      P, E, extra: { tall: true, paths: [[2, 12], [3, 11], [3, 10], [4, 9], [5, 8], [5, 7], [6, 6], [7, 6], [8, 6], [9, 5], [9, 4]] } }); }

  // ---------------- Iceflow Ambush: a sledge train caught on a gravel bar in the middle of a frozen river, black leads open in the ice
  { const P = rows(5, 8, 6, 7), E = rows(5, 8, 0, 1), river = (x, y) => y >= 4 && y <= 9, bar = (x, y) => y >= 6 && y <= 7 && x >= 4 && x <= 9;
    const holes = [[2, 4], [3, 5], [10, 5], [11, 4], [2, 8], [3, 8], [10, 9], [11, 8], [6, 9]];
    const g = shape(14, 12, (x, y) => holes.some(h => h[0] === x && h[1] === y) ? 'w' : river(x, y) ? (bar(x, y) ? 1 : .5) : 1 + Math.min(2, Math.max(0, y < 4 ? 3 - y : y - 9) * 1) * (x < 3 || x > 10 || y < 1 ? 1 : .5), [[P, 1], [E, 2]]);
    const [ground, ice] = iced(g);
    build('iceflow_ambush', { name: 'Iceflow Ambush', theme: 'snow', ground, frozen: ice, water: () => 4, // a deep river, frozen, with open leads
   
      buildings: [],
      props: [[4, 6, 'D'], [9, 7, 'D'], [4, 7, 'c'], [0, 0, 't'], [2, 1, 't'], [11, 0, 't'], [13, 2, 'i'], [0, 3, 'b'], [10, 2, 't'], [0, 10, 'i'], [3, 11, 't'], [10, 11, 't'], [13, 10, 'b']],
      P, E }); }

  // ---------------- Felled Grove: the loggers' cut, stumps and log stacks and a skid trail below the last of the old trees
  { const P = rows(3, 6, 10, 11), E = rows(0, 3, 3, 4);
    build('felled_grove', { name: 'Felled Grove', theme: 'forest',
      ground: shape(10, 12, (x, y) => clamp(4 - y * .5 + (x > 5 ? .5 : -.5), 1, 3), [[P, 1], [E, 2]]),
      buildings: [],
      props: [[1, 1, 'T'], [4, 0, 'T'], [8, 1, 'T'], [6, 2, 't'], [2, 0, 't'], [9, 0, 't'], [5, 4, 'U'], [7, 5, 'Q'], [2, 6, 'U'], [4, 7, 'Q'], [8, 7, 'U'], [1, 8, 'U'], [6, 8, 'U'], [0, 9, 'Q'], [9, 10, 'c'], [8, 10, 'e'], [9, 4, 'U'], [0, 11, 'd']],
      P, E, extra: { paths: [[5, 2], [4, 3], [5, 5], [4, 6], [5, 7], [5, 8], [6, 9], [7, 10], [7, 11]] } }); }

  // ---------------- Mosswood Camp: poachers' tents in a hollow under a mossy rock shelf, half a stockade across the way in
  { const P = rows(0, 3, 10, 11), E = rows(4, 7, 2, 3);
    build('mosswood_camp', { name: 'Mosswood Camp', theme: 'forest',
      ground: shape(12, 12, (x, y) => 1 + clamp((spot(x, y, 5.5, 3) - 3) * .5, 0, 1.5), [[E, 1], [P, 2]]),
      buildings: [line('rootshelf', [[9, 0], [10, 0], [11, 0], [10, 1], [11, 1], [11, 2]], 1), line('palisade', [[1, 6], [2, 6], [3, 6]], 2), line('palisade', [[7, 6], [8, 6], [9, 6]], 2)],
      props: [[3, 1, 'e'], [5, 0, 'e'], [8, 3, 'e'], [5, 4, 'f'], [3, 4, 'c'], [8, 1, 'x'], [0, 0, 'T'], [1, 2, 't'], [0, 5, 't'], [11, 5, 'T'], [10, 8, 't'], [6, 9, 'R'], [4, 8, 't'], [11, 11, 'T'], [8, 11, 'M']],
      P, E, extra: { paths: [[2, 9], [3, 8], [4, 7], [5, 6], [4, 5], [5, 5]], light: [[5, 4, '255,150,60']] } }); }

  // ---------------- Ember Gallery: an old fire-mine split by a lava channel, two stone bridges and a high natural arch over it
  { const P = [[0, 4], [1, 4], [0, 7], [1, 7], [0, 8], [1, 8], [0, 9], [1, 9]], E = [[12, 4], [13, 4], [12, 7], [13, 7], [12, 8], [13, 8], [12, 9], [13, 9]];
    const chan = (x, y) => y >= 3 && (x === 6 || x === 7), arch = [3, 2.5, 2, 1.5];
    const g = shape(14, 12, (x, y) => y > 10 || (y === 0 && (x < 3 || x > 10)) ? '.' : chan(x, y) ? 'l' : y <= 2 ? clamp(3.5 - Math.max(0, Math.abs(x - 6.5) - 2) * .5, 1, 3) : 1 + Math.max(0, 5 - y) * .0, []);
    const rowsUp = g.map((r, y) => y !== 3 ? r : [...r].map((c, x) => c === 'l' ? c : x >= 3 && x <= 10 ? 'C' : c).join(''));
    build('ember_gallery', { name: 'Ember Gallery', theme: 'volcanic', ground: rowsUp,
      buildings: [line('bridge', [[6, 6], [7, 6]], 1), line('bridge', [[6, 9], [7, 9]], 1), line('paving', rows(6, 7, 0, 2), 0)],
      props: [[3, 1, 'X'], [10, 1, 'X'], [4, 5, 'z'], [9, 5, 'z'], [4, 8, 'z'], [9, 8, 'z'], [3, 4, 'c'], [10, 10, 'c'], [2, 10, 'v'], [11, 3, 'v'], [0, 2, 'k'], [13, 2, 'k'], [5, 10, 'b'], [8, 7, 'f'], [5, 7, 'f']],
      P, E, extra: { light: [[6, 4, '255,110,40'], [7, 8, '255,110,40'], [6, 10, '255,110,40']] } }); }

  // ---------------- Snowmelt Tarn: a mountain tarn half under ice, a frozen fall at the head of its cirque, the outflow below
  { const P = rows(2, 9, 11, 11), E = rows(3, 6, 0, 1);
    const water = [[3, 5], [4, 5], [5, 5], [2, 6], [3, 6], [4, 6], [5, 6], [6, 6], [3, 7], [4, 7], [5, 7], [8, 8], [9, 9], [9, 10], [10, 11]];
    const ice = [[6, 5], [7, 6], [6, 7], [7, 7], [2, 7], [2, 5], [6, 4], [5, 4]];
    const is = (L, x, y) => L.some(t => t[0] === x && t[1] === y);
    const [ground] = iced(shape(12, 12, (x, y) => is(water, x, y) ? 'w' : is(ice, x, y) ? .5 : clamp(3.5 - y * .6 + Math.max(0, 3 - spot(x, y, 0, 1)) * .8, y > 3 ? 1 : 2, 5), [[ice, .5], [P, 1], [E, 2]]));
    build('snowmelt_tarn', { name: 'Snowmelt Tarn', shore: 'gentle', theme: 'snow', ground,
      frozen: ice, water: (x, y) => y >= 8 ? 2 : y === 6 && x >= 3 && x <= 6 ? 4 : 3, // a tarn, deep in the middle, with a shallower outflow
      buildings: [],
      props: [[0, 0, 'i'], [1, 0, 'i'], [0, 1, 'i'], [2, 1, 'A'], [10, 1, 't'], [11, 3, 't'], [8, 2, 'b'], [0, 8, 't'], [1, 10, 'b'], [11, 8, 't'], [8, 10, 'C'], [7, 9, 'b'], [1, 4, 'A']],
      P, E }); }

  // ---------------- The Frostmarch: the old march road through a broken watch wall, a burnt waystation and the snow lying deep
  { const P = rows(8, 11, 10, 11), E = rows(5, 8, 0, 1), road = [[6, 1], [6, 2], [6, 3], [6, 4], [6, 5], [6, 6], [7, 7], [7, 8], [8, 9], [8, 10]];
    const wallT = [[0, 5], [1, 5], [2, 5], [3, 5], [4, 5], [8, 5], [9, 5], [11, 5], [12, 5], [13, 5]];
    build('frostmarch', { name: 'The Frostmarch', theme: 'snow',
      ground: shape(14, 12, (x, y) => 1 + Math.max(0, 1.8 - spot(x, y, 1.5, 9) * .55, 1.8 - spot(x, y, 12, 2) * .55), [[P, 1], [E, 1], [road, 1], [wallT.concat(rows(0, 13, 4, 6)), 1]]),
      buildings: [],
      props: [[3, 8, 'N'], [2, 7, 'p'], [4, 8, 'p'], [3, 7, 'c'], [11, 8, 'D'], [5, 6, 'n'], [8, 6, 'f'], [10, 3, 't'], [12, 1, 't'], [1, 1, 't'], [3, 2, 'b'], [0, 11, 't'], [1, 9, 'C'], [13, 8, 't'], [12, 10, 'i'], [5, 11, 'i']],
      P, E, extra: { paths: road.concat([[6, 0], [8, 11]]) } });
    const m = window.GAME_DATA.maps.frostmarch; // the watch wall: true walls, broken at the gate and in two places
    for (const [x, y] of wallT) { m.heights[y][x] = [4, 8, 9, 11].includes(x) ? 3 : 4; m.props[x + ',' + y] = 'h'; } }

  // ================ batch 8
  const pick = (g, ch) => where(g, c => c === ch);
  const chr = h => h % 1 ? String.fromCharCode(65 + Math.floor(h)) : String(h);
  const grid = (W, H, f) => Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => { const h = f(x, y); return typeof h === 'string' ? h : chr(h); }).join(''));
  const has = (L, x, y) => L.some(t => t[0] === x && t[1] === y);

  // ---------------- Elk Meadow: a herders' hamlet on a high pasture, paddock fences and hay between the two houses
  { const P = rows(0, 3, 10, 11), E = rows(5, 8, 0, 1);
    build('elk_meadow', { name: 'Elk Meadow', theme: 'highland',
      ground: shape(12, 12, (x, y) => 1 + clamp((8 - y) * .4, 0, 2), [[rows(0, 4, 3, 5).concat(rows(7, 11, 5, 7)), 2], [P, 1], [E, 3]]),
      buildings: [hut('cottage', 2, 4, 2, 2.5), hut('barn', 9, 6, 2, 2.5)],
      props: [[5, 8, 'B'], [6, 8, 'B'], [7, 8, 'B'], [8, 8, 'B'], [8, 9, 'F'], [8, 10, 'F'], [7, 3, 'B'], [8, 3, 'B'], [9, 3, 'B'], [10, 3, 'F'], [9, 2, 'H'], [10, 1, 'H'], [6, 10, 'H'], [0, 8, 'c'], [11, 9, 'H'], [0, 0, 't'], [3, 0, 't'], [11, 0, 't'], [0, 1, 'b'], [11, 11, 't'], [10, 11, 't']],
      P, E, extra: { paths: [[5, 2], [5, 3], [5, 4], [5, 5], [5, 6], [4, 7], [4, 8], [3, 9]] } }); }

  // ---------------- Last Cairn: the great cairn on a snow knoll where the highlands end in a drop
  { const P = rows(3, 6, 10, 11), E = rows(3, 6, 0, 1), edge = (x, y) => x === 9 || (x === 8 && y >= 3 && y <= 7) || (x === 7 && (y === 5 || y === 6));
    build('last_cairn', { name: 'Last Cairn', theme: 'snow',
      ground: shape(10, 12, (x, y) => edge(x, y) ? '.' : 1 + Math.max(0, 3 - spot(x, y, 5, 5) * .75, 1 - y * .2), [[P, 1], [E, 2]]),
      buildings: [],
      props: [[5, 5, 'I'], [4, 5, 'C'], [6, 4, 'C'], [5, 7, 'C'], [2, 3, 'C'], [7, 8, 'C'], [1, 7, 'C'], [4, 3, 'n'], [6, 6, 'n'], [0, 0, 't'], [1, 1, 't'], [0, 4, 't'], [0, 9, 'b'], [1, 11, 't'], [8, 10, 'i'], [8, 1, 'i'], [8, 8, 'b']],
      P, E, extra: { paths: [[4, 9], [4, 8], [3, 7], [3, 6], [3, 5], [3, 4], [4, 2]] } }); }

  // ---------------- Reedmarch: the cart causeway through reeds taller than a man, plank bridge over the cut, a stuck wagon
  { const P = rows(5, 8, 10, 11), E = rows(4, 7, 0, 1), bar = [[1, 5], [2, 5], [1, 6], [2, 6]];
    const water = rows(0, 11, 5, 6).filter(([x, y]) => !has(bar, x, y)).concat([[1, 3], [2, 3], [10, 3], [0, 4], [1, 4], [2, 4], [3, 4], [10, 4], [11, 4], [2, 7], [3, 7], [10, 7], [11, 7], [9, 3], [9, 4]]);
    build('reed_marsh', { name: 'Reedmarch', theme: 'marsh',
      ground: grid(12, 12, (x, y) => has(water, x, y) ? 'w' : 1),
      buildings: [line('bridge', [[6, 5], [7, 5], [6, 6], [7, 6]], 1)],
      props: [[0, 0, 'r'], [1, 1, 'r'], [3, 2, 'r'], [10, 0, 'r'], [11, 1, 'r'], [4, 3, 'r'], [9, 2, 'r'], [0, 8, 'r'], [1, 9, 'r'], [2, 9, 'r'], [10, 8, 'r'], [9, 9, 'r'], [10, 9, 'r'], [3, 11, 'r'], [11, 11, 'r'], [4, 4, 'r'], [9, 8, 'c'], [5, 4, 'L'], [8, 9, 'L'], [0, 10, 'd'], [3, 1, 'r'], [4, 8, 'r']],
      P, E, extra: { paths: rows(6, 7, 0, 1, 2, 3, 4, 7, 8, 9, 10, 11) } }); }

  // ---------------- Obsidian Terraces: black glass stepping up to a long crest, sheer risers with a ramp at either end
  { const P = rows(0, 1, 2, 3, 4, 5), E = rows(12, 13, 5, 6, 7, 8);
    const g = grid(14, 12, (x, y) => { const w = x + Math.round(Math.sin(y * .75) * .9), d = Math.abs(w - 6.5);
      if (x < 2 || x > 11) return 1;
      return (y === 1 || y === 10) ? 1 + Math.round(clamp((5.5 - d) * .5, 0, 2) * 2) / 2 : d < 1.6 ? 3 : d < 3.6 ? 2 : 1; });
    build('obsidian_terraces', { name: 'Obsidian Terraces', theme: 'obsidian', ground: g,
      buildings: [line('basalt', [[6, 2], [7, 7]], 1), line('glass', [[6, 5], [7, 5], [6, 6], [5, 3], [8, 8]], 0)],
      props: [[6, 4, 'G'], [7, 9, 'G'], [4, 2, 'k'], [9, 3, 'k'], [3, 7, 'k'], [10, 9, 'k'], [1, 8, 'G'], [12, 2, 'G'], [0, 0, 'b'], [13, 11, 'b'], [2, 10, 'k'], [11, 0, 'k']],
      P, E }); }

  // ---------------- Molten Run: a river of slow fire; the orcs' bone arch, and the stones they cross on dares
  { const P = rows(0, 1, 6, 7, 8, 9), E = rows(12, 13, 0, 1, 2, 3), river = (x, y) => lineD(x, y, [[4, 0], [6, 4], [11, 9]]) < 1.35;
    const stones = rows(0, 13, 8).filter(([x, y]) => river(x, y)), span = rows(0, 13, 3).filter(([x, y]) => river(x, y));
    build('molten_run', { name: 'Molten Run', theme: 'volcanic',
      ground: shape(14, 10, (x, y) => has(stones, x, y) ? 1 : river(x, y) ? 'l' : 1 + Math.max(0, 1.5 - Math.min(spot(x, y, 10, 3), spot(x, y, 2, 2)) * .5), [[P, 1], [E, 1], [span.map(([x, y]) => [x - 1, y]).slice(0, 1).concat([[span[span.length - 1][0] + 1, 3]]), 1]]),
      buildings: [line('bone', span.slice(0, 1).concat(span.slice(-1)), .5), line('bone', span.slice(1, -1), 1)].filter(b => b[1].length).map(([k, t]) => [k, t.map(([x, y, h]) => [x, y, h + 1])]),
      props: [[3, 2, 'W'], [10, 2, 'J'], [2, 4, 'x'], [13, 9, 'v'], [0, 0, 'b'], [1, 0, 'b'], [12, 5, 'x'], [3, 9, 'v'], [13, 6, 'b'], [0, 3, 'f'], [11, 4, 'f'], [8, 0, 'b']],
      P, E }); }

  // ---------------- The Cooling Fields: orc smallholdings on the new black ground, green plots between seams that still glow
  { const P = rows(4, 7, 10, 11), E = rows(4, 7, 0, 1);
    const seam = [[0, 4], [1, 4], [2, 4], [2, 5], [9, 7], [10, 7], [11, 7], [9, 6], [0, 8], [11, 3]];
    const plots = rows(2, 4, 7, 8).concat(rows(7, 9, 3, 4), rows(1, 3, 2));
    build('cooling_fields', { name: 'The Cooling Fields', theme: 'volcanic',
      ground: grid(12, 12, (x, y) => has(seam, x, y) ? 'l' : 1),
      buildings: [line('terrace', plots, 0), hut('barn', 9, 9, 2, 2.5)],
      props: [[1, 6, 'B'], [2, 6, 'B'], [3, 6, 'B'], [4, 6, 'B'], [7, 5, 'B'], [8, 5, 'B'], [9, 5, 'B'], [10, 5, 'B'], [1, 10, 'e'], [2, 11, 'e'], [10, 1, 'e'], [3, 9, 'f'], [5, 5, 'H'], [6, 6, 'H'], [8, 2, 'H'], [0, 0, 'b'], [0, 11, 'v'], [11, 0, 'v'], [5, 3, 'x'], [1, 1, 'n']],
      P, E, extra: { paths: [[5, 9], [5, 8], [6, 7], [5, 6], [6, 5], [5, 4], [6, 3], [5, 2]] } }); }

  // ---------------- Rotwood: a drowned wood of dead trees, boardwalks strung between the hummocks
  { const P = [[0, 2], [1, 2], [0, 3], [1, 3], [0, 4], [1, 4], [0, 6], [1, 6]], E = [[10, 6], [11, 6], [10, 7], [11, 7], [10, 8], [11, 8], [10, 10], [11, 10]];
    const walks = [[3, 2], [4, 2], [5, 2], [6, 2], [3, 9], [4, 9], [5, 9], [6, 9], [5, 5], [5, 6], [5, 3], [5, 8]];
    const wet = (x, y) => x >= 3 && x <= 8 && !((y >= 4 && y <= 4 && x >= 4 && x <= 6) || (y === 7 && x >= 4 && x <= 6) || (x >= 7 && y >= 1 && y <= 3) || (x >= 7 && y >= 8 && y <= 10) || (x === 3 && (y === 5 || y === 6)));
    build('rotwood', { name: 'Rotwood', theme: 'swamp',
      ground: grid(12, 12, (x, y) => wet(x, y) || y === 0 && x > 2 && x < 9 || (x === 11 && y < 3) || (x === 0 && y > 8) ? 'w' : 1),
      buildings: [line('bridge', walks, 1)],
      props: [[0, 0, 'd'], [2, 1, 'd'], [1, 8, 'd'], [2, 10, 'd'], [2, 4, 'd'], [4, 4, 'd'], [6, 7, 'd'], [8, 3, 'd'], [9, 0, 'd'], [10, 4, 'd'], [8, 8, 'd'], [9, 11, 'd'], [11, 5, 'd'], [7, 10, 'M'], [7, 8, 'M'], [1, 0, 'r'], [10, 2, 'r'], [2, 11, 'r'], [8, 1, 'x']],
      P, E }); }

  // ---------------- The Sump: the pit the fen drains into, shelving down to black water, one plank span across the middle
  { const P = rows(3, 6, 10, 11), E = rows(3, 6, 0, 1), c = (x, y) => spot(x, y, 5.5, 5.5);
    const span = rows(0, 11, 6).filter(([x, y]) => c(x, y) < 2.1);
    build('the_sump', { name: 'The Sump', theme: 'cave',
      ground: shape(12, 12, (x, y) => c(x, y) > 6.4 ? '.' : c(x, y) < 2.1 ? 'w' : 1 + clamp((c(x, y) - 2.4) * .7, 0, 2), [[P, 2.5], [E, 2.5]]),
      buildings: [line('bridge', span, 1)],
      props: [[3, 3, 'k'], [8, 4, 'k'], [3, 8, 'M'], [8, 8, 'k'], [2, 5, 'x'], [9, 6, 'x'], [6, 3, 'b'], [5, 8, 'b'], [1, 6, 'M'], [10, 5, 'M'], [2, 2, 'b'], [9, 9, 'b']],
      P, E, extra: { light: [[3, 3, '90,220,170'], [8, 4, '90,220,170'], [8, 8, '90,220,170']] } }); }

  // ---------------- Sulphur Springs: yellow pools shelving down the hillside, and the alchemists' harvesting rig at the head of them
  { const P = [[1, 9], [0, 10], [1, 10], [2, 10], [0, 11], [1, 11], [2, 11], [3, 11]], E = [[5, 0], [6, 0], [7, 0], [8, 0], [5, 1], [6, 1], [7, 1], [8, 1]];
    build('sulphur_springs', { name: 'Sulphur Springs', theme: 'fen',
      ground: shape(12, 12, (x, y) => 1 + clamp((x + (11 - y) - 5) * .35, 0, 3), [[P, 1], [E, 3]]),
      buildings: [],
      props: [[9, 2, 'y'], [10, 2, 'y'], [9, 3, 'y'], [8, 4, 'y'], [7, 4, 'y'], [6, 5, 'y'], [7, 5, 'y'], [6, 6, 'y'], [4, 7, 'y'], [3, 7, 'y'], [4, 8, 'y'], [2, 8, 'y'], [3, 3, 'y'], [2, 3, 'y'], [8, 8, 'y'], [9, 8, 'y'],
        [10, 0, 'X'], [11, 1, 'u'], [11, 2, 'u'], [3, 1, 'e'], [2, 1, 'c'], [11, 6, 'v'], [0, 4, 'v'], [10, 5, 'u'], [5, 10, 'c'], [0, 0, 'd'], [11, 11, 'd']],
      P, E }); }

  // ---------------- Leech Ford: a broad slow river with two lanes of shallows, and the bones of those who dawdled
  { const P = rows(2, 9, 11, 11), E = rows(4, 7, 0, 1), river = (x, y) => y >= 4 && y <= 7;
    const ford = [[2, 4], [3, 4], [2, 5], [3, 5], [2, 6], [3, 6], [2, 7], [3, 7], [8, 4], [9, 4], [8, 5], [8, 6], [7, 6], [7, 7], [8, 7]];
    build('leech_ford', { name: 'Leech Ford', shore: 'beach', theme: 'marsh',
      ground: grid(12, 12, (x, y) => river(x, y) ? 'w' : 1),
      water: (x, y) => has(ford, x, y) ? 1 : y === 4 || y === 7 ? 3 : 4, // two lanes of shallows; waist deep at the banks, deep between
      props: [[0, 3, 'r'], [1, 3, 'r'], [4, 3, 'r'], [10, 3, 'r'], [11, 3, 'r'], [0, 8, 'r'], [4, 8, 'r'], [5, 8, 'r'], [10, 8, 'r'], [6, 3, 'x'], [10, 9, 'x'], [1, 8, 'x'], [0, 0, 't'], [11, 0, 't'], [2, 1, 'd'], [9, 2, 'd'], [0, 11, 't'], [11, 11, 't'], [6, 9, 'L'], [5, 2, 'b']],
      P, E, extra: { paths: [[5, 10], [4, 9], [3, 9], [2, 8], [2, 3], [3, 2], [7, 9], [7, 8], [8, 3], [7, 2]] } }); }

  // ---------------- Mist Trail: one winding raised path through the bog, lanterns along it, broken by a cut with a plank across
  { const P = rows(6, 9, 10, 11), E = rows(2, 5, 0, 1), way = [[7, 11], [8, 9], [9, 7], [6, 6], [3, 5], [2, 3], [4, 0]];
    const cut = [[4, 5], [5, 5], [4, 6], [3, 7], [5, 4], [3, 8], [4, 4]], pools = [[1, 1], [0, 2], [8, 2], [9, 2], [9, 3], [8, 3], [1, 8], [2, 9], [1, 9], [10, 10], [11, 5], [11, 4], [5, 9], [4, 10], [6, 3]];
    build('mist_trail', { name: 'Mist Trail', theme: 'swamp',
      ground: shape(12, 12, (x, y) => has(cut, x, y) || has(pools, x, y) ? 'w' : 1 + clamp(2 - lineD(x, y, way), 0, 1), [[P, 2], [E, 2]]),
      buildings: [line('bridge', [[4, 5], [5, 5]], 2)],
      props: [[6, 10, 'L']].slice(1).concat([[10, 8, 'L'], [7, 5, 'L'], [1, 4, 'L'], [6, 1, 'L'], [7, 9, 'N'], [0, 0, 'd'], [7, 0, 'd'], [10, 1, 'd'], [11, 8, 'd'], [0, 6, 'd'], [3, 10, 'd'], [7, 3, 'M'], [2, 11, 'M'], [10, 6, 'r'], [0, 11, 'r'], [11, 11, 'd'], [7, 8, 'r'], [9, 5, 'd']]),
      P, E, extra: { paths: [[7, 11], [8, 10], [8, 9], [9, 8], [9, 7], [8, 6], [7, 6], [6, 6], [6, 5], [3, 5], [3, 4], [2, 3], [3, 2], [3, 1], [4, 0]] } }); }

  // ---------------- River Bank: the towpath under a wooded slope, a jetty into the river and a barge tied up
  { const P = rows(3, 4, 6, 7, 8, 9), E = rows(3, 4, 0, 1, 2, 3);
    build('road_river_a', { name: 'River Bank', theme: 'marsh', water: x => x === 7 ? 3 : 4, // waist deep by the towpath, then deep
   
      ground: grid(10, 10, (x, y) => x >= 7 ? 'w' : x <= 2 ? 1 + (3 - x) * .5 : 1),
      buildings: [line('bridge', [[7, 3], [8, 3]], 1), line('barge', [[7, 6], [8, 6], [7, 7], [8, 7]], 1)],
      props: [[0, 0, 't'], [1, 2, 't'], [0, 4, 't'], [2, 5, 't'], [0, 8, 't'], [6, 0, 'r'], [6, 5, 'r'], [6, 9, 'r'], [2, 0, 'H'], [6, 7, 'c'], [6, 2, 'L'], [1, 7, 'b']],
      P, E, extra: { pool: 'riverbank', paths: rows(5, 5, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9) } }); }

  // ================ batch 9: the road maps. Each has a road a cart can drive end to end; nothing stands in it.
  // an unbroken track through the waypoints, a neighbouring tile at a time
  const trail = pts => { const out = [pts[0]]; for (let i = 1; i < pts.length; i++) { let [x, y] = out[out.length - 1]; const [tx, ty] = pts[i];
    while (x !== tx || y !== ty) { [x, y] = (y & 1 ? [[x, y - 1], [x + 1, y - 1], [x + 1, y], [x + 1, y + 1], [x, y + 1], [x - 1, y]] : [[x - 1, y - 1], [x, y - 1], [x + 1, y], [x, y + 1], [x - 1, y + 1], [x - 1, y]])
      .filter(([a, b]) => a >= 0 && b >= 0).reduce((best, n) => spot(...n, tx, ty) < spot(...best, tx, ty) ? n : best, [99, 99]); out.push([x, y]); } } return out; };

  // ---------------- Forest Road: a sunken lane through old trees, a plank bridge over the stream at the bottom of the dip
  { const P = rows(3, 6, 8, 9), E = rows(3, 6, 0, 1), road = rows(4, 5, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9), stream = [[0, 5], [1, 5], [2, 5], [3, 5], [4, 5], [5, 5], [6, 5], [7, 5], [8, 5], [9, 5]];
    build('road_forest_a', { name: 'Forest Road', theme: 'forest',
      ground: shape(10, 10, (x, y) => has(stream, x, y) ? 'w' : 1 + clamp((Math.abs(x + (y & 1) / 2 - 4.7) - 1.4) * .6, 0, 1.5), [[road, 1]]),
      buildings: [line('bridge', [[4, 5], [5, 5]], 1)],
      props: [[0, 0, 'T'], [9, 0, 't'], [1, 2, 't'], [8, 2, 'T'], [0, 4, 't'], [9, 4, 't'], [1, 7, 'T'], [8, 7, 't'], [0, 9, 't'], [9, 9, 'T'], [2, 8, 'R'], [7, 3, 'M'], [2, 3, 'b'], [7, 6, 'b'], [3, 4, 'L']],
      P, E, extra: { pool: 'forest', paths: road } }); }

  // ---------------- Woodland Clearing: a ring of old stones in a round glade, the cart track skirting it
  { const P = rows(0, 3, 8, 9), E = rows(6, 9, 0, 1);
    build('road_forest_b', { name: 'Woodland Clearing', theme: 'forest',
      ground: shape(10, 10, (x, y) => 1 + clamp((spot(x, y, 4, 5) - 2.8) * .5, 0, 1), [[P, 1], [E, 1]]),
      buildings: [],
      props: [[2, 5, 'S'], [6, 5, 'S'], [3, 3, 'S'], [5, 3, 'S'], [3, 7, 'S'], [5, 7, 'S'], [0, 0, 'T'], [2, 1, 't'], [4, 0, 'T'], [0, 3, 't'], [1, 5, 'T'], [9, 5, 't'], [9, 9, 'T'], [7, 8, 'T'], [9, 3, 'R'], [2, 4, 'M'], [3, 6, 'M'], [0, 6, 'd']],
      P, E, extra: { pool: 'forest', paths: trail([[1, 9], [4, 9], [6, 8], [7, 6], [7, 1], [8, 0]]) } }); }

  // ---------------- Mountain Pass: the road climbing to a saddle between two crag-crowned shoulders
  { const P = rows(2, 9, 11, 11), E = rows(3, 6, 0, 1), way = [[5, 11], [4, 8], [5, 5], [6, 3], [5, 0]];
    const road = [[5, 11], [5, 10], [4, 9], [5, 8], [4, 7], [5, 6], [5, 5], [5, 4], [5, 3], [5, 2], [5, 1], [5, 0]];
    build('road_highland_a', { name: 'Mountain Pass', theme: 'stone',
      ground: shape(12, 12, (x, y) => 1 + clamp(2.4 - Math.abs(y - 5) * .5, 0, 2) + clamp((lineD(x, y, way) - 2) * .8, 0, 3), [[P, 1], [E, 1]]),
      buildings: [],
      props: [[0, 5, 'A'], [1, 3, 'A'], [0, 8, 'A'], [11, 5, 'A'], [10, 7, 'A'], [10, 2, 'A'], [2, 6, 'b'], [9, 4, 'b'], [3, 4, 'C'], [8, 6, 'C'], [3, 8, 'n'], [8, 3, 'n'], [0, 0, 't'], [11, 11, 't'], [1, 10, 'b'], [11, 0, 't']],
      P, E, extra: { pool: 'highland', tall: true, paths: road } }); }

  // ---------------- Switchback: the road to the hold, doubling back up three stone shelves
  { const P = rows(4, 7, 10, 11), E = rows(3, 6, 0, 1);
    build('road_highland_b', { name: 'Switchback', theme: 'stone',
      ground: ['4444444444', '4444444444', '4444444444', '3333333DD3', '3333333333', 'CC22222222', '2222222222', '11111111BB', '1111111111', '1111111111', '1111111111', '1111111111'],
      buildings: [],
      props: [[0, 0, 'A'], [9, 0, 'A'], [0, 3, 'b'], [4, 5, 'C'], [9, 5, 't'], [3, 7, 'b'], [0, 7, 't'], [0, 8, 'b'], [9, 9, 'N'], [1, 2, 'n'], [8, 1, 'n'], [9, 3, 't']],
      P, E, extra: { pool: 'highland', paths: trail([[9, 11], [8, 9], [8, 8], [8, 7], [8, 6], [2, 6], [1, 5], [1, 4], [7, 4], [7, 3], [7, 2], [6, 0]]) } }); }

  // ---------------- Snowfield: a crevasse across the open snow, the road carried over it on planks
  { const P = rows(4, 7, 8, 9), E = rows(4, 7, 0, 1), crack = rows(0, 9, 4, 5), road = rows(5, 6, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9);
    build('road_snow_a', { name: 'Snowfield', theme: 'snow',
      ground: shape(12, 10, (x, y) => has(crack, x, y) ? '.' : 1 + Math.max(0, 1.8 - spot(x, y, 1, 1) * .6, 1.8 - spot(x, y, 10, 7) * .6, 1.2 - spot(x, y, 10, 1) * .5), [[P, 1], [E, 1], [road.filter(([x, y]) => y < 4 || y > 5), 1]]),
      buildings: [line('bridge', [[5, 4], [6, 4], [5, 5], [6, 5]], 1)],
      props: [[3, 7, 'D'], [2, 8, 'c'], [0, 0, 't'], [3, 1, 't'], [9, 0, 't'], [11, 2, 'i'], [0, 3, 'i'], [8, 6, 'b'], [1, 6, 't'], [11, 9, 't'], [8, 2, 'C'], [4, 3, 'n'], [7, 6, 'n'], [0, 9, 'b']],
      P, E, extra: { pool: 'snow', paths: road.filter(([x, y]) => y < 4 || y > 5) } }); }

  // ---------------- Frozen Ford: the road crosses a river gone to ice, black water either side of the crossing
  { const P = rows(4, 7, 8, 9), E = rows(3, 6, 0, 1);
    const water = [[0, 4], [1, 4], [3, 4], [4, 4], [0, 5], [2, 5], [3, 5], [10, 4], [11, 4], [11, 5], [4, 5]];
    const river = rows(0, 11, 4, 5), ice = river.filter(([x, y]) => !has(water, x, y)), road = [[5, 9], [5, 8], [4, 7], [5, 6], [5, 5], [6, 4], [5, 3], [6, 2], [5, 1], [5, 0]];
    build('road_snow_b', { name: 'Frozen Ford', shore: 'steps', theme: 'snow', frozen: ice, water: () => 3, // a ford: waist deep under the ice and in the leads
   
      ground: grid(12, 10, (x, y) => has(water, x, y) ? 'w' : has(river, x, y) ? 0 : y < 4 ? [1, 1, .5, 0][y] : y < 8 ? 0 : .5), // low banks, so the near one doesn't hide the river
      buildings: [],
      props: [[0, 0, 't'], [1, 1, 't'], [10, 0, 't'], [11, 2, 't'], [2, 2, 'A'], [9, 2, 'C'], [0, 9, 't'], [11, 9, 't'], [2, 8, 'b'], [10, 7, 'b'], [4, 3, 'n'], [7, 3, 'n'], [3, 9, 'i']],
      P, E, extra: { pool: 'snow', paths: road.filter(([x, y]) => y < 4 || y > 5) } }); }

  // ---------------- Ash Road: the road along an ash bank above the lava, a stone span over the burning rill
  { const P = rows(0, 1, 3, 4, 5, 6), E = rows(10, 11, 3, 4, 5, 6), rill = [[6, 2], [5, 3], [6, 4], [5, 5], [6, 6], [5, 7], [6, 8]], road = [[0, 4], [1, 4], [2, 4], [3, 4], [4, 4], [5, 4], [6, 4], [7, 4], [8, 4], [9, 4], [10, 4], [11, 4]];
    build('road_volcanic_a', { name: 'Ash Road', theme: 'ash',
      ground: shape(12, 10, (x, y) => y >= 8 || has(rill, x, y) && x === 6 && y === 4 ? 'l' : has(rill, x, y) ? 'l' : 1 + Math.max(0, (3 - y) * .7) - (y >= 7 ? .5 : 0), [[P, 1], [E, 1], [road.filter(t => t[0] !== 6), 1]]),
      buildings: [line('bridge', [[6, 4]], 1)],
      props: [[2, 1, 'o'], [0, 0, 'b'], [4, 0, 'd'], [8, 1, 'd'], [11, 0, 'b'], [3, 6, 'd'], [8, 6, 'v'], [1, 7, 'b'], [10, 7, 'd'], [9, 2, 'N'], [4, 2, 'f'], [7, 2, 'f'], [2, 3, 'x']],
      P, E, extra: { pool: 'volcanic', paths: road.filter(t => t[0] !== 6), light: [[6, 6, '255,110,40']] } }); }

  // ---------------- Cinder Flats: black flats ringed by smoking cinder cones, a bad place to be caught
  { const P = rows(0, 2, 7, 8, 9), E = rows(8, 11, 0, 1), flat = rows(3, 10, 3, 6), cones = [[2, 2], [10, 8]];
    build('road_volcanic_b', { name: 'Cinder Flats', theme: 'volcanic',
      ground: shape(12, 10, (x, y) => 1 + Math.max(0, ...cones.map(c => 3 - spot(x, y, ...c) * .7), 1.4 - spot(x, y, 6, 9) * .6), [[P, 1], [E, 1], [flat, 1]]),
      buildings: [],
      props: [[2, 2, 'v'], [10, 8, 'v'], [4, 1, 'v'], [0, 4, 'v'], [11, 6, 'v'], [7, 8, 'v'], [4, 8, 'c'], [8, 2, 'n'], [3, 3, 'x'], [10, 5, 'J'], [0, 0, 'b'], [11, 3, 'b'], [5, 9, 'b'], [1, 5, 'd']],
      P, E, extra: { pool: 'volcanic', paths: trail([[1, 9], [3, 7], [5, 4], [7, 1], [9, 0]]) } }); }

  // ---------------- Reedbank: a slavers' landing on the river: pens, tents and a jetty behind the reeds
  { const P = rows(6, 9, 8, 9), E = rows(0, 3, 0, 1), water = [[7, 3], [8, 0], [9, 0], [7, 1], [8, 1], [9, 1], [7, 2], [8, 2], [9, 2], [8, 3], [9, 3], [8, 4], [9, 4], [9, 5], [9, 6]];
    const road = [[8, 9], [7, 8], [7, 7], [6, 6], [6, 5], [5, 4], [4, 3], [3, 2], [2, 1], [2, 0]];
    const track = trail(road);
    build('road_marsh_b', { name: 'Reedbank', theme: 'fen',
      ground: shape(10, 10, (x, y) => has(water, x, y) ? 'w' : x <= 2 && y >= 3 ? 1 + clamp((3 - x) * .5, 0, 1) : 1, [[P, 1], [E, 1]]),
      buildings: [line('bridge', [[7, 3], [8, 3]], 1)],
      props: [[3, 6, 'e'], [3, 8, 'e'], [4, 7, 'f'], [8, 6, 'c'], [0, 6, 'H'], [6, 1, 'r'], [7, 4, 'r'], [8, 5, 'r'], [5, 1, 'r'], [0, 2, 'd'], [0, 9, 't'], [2, 9, 'r'], [4, 5, 'x'], [5, 8, 'n'], [3, 4, 'r']],
      P, E, extra: { pool: 'marsh', paths: track } }); }
})();
