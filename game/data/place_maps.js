/* Place maps (design/visual_pass.md, V2b): battle maps for fights at settlements, with buildings whose roofs are high ground.
   C.mapFor (campaign.js) sends a fight at a place of these types here: hamlet and village for now; town, market, road, castle, capital and
   points of interest follow in later phases. Every layout is cloned once per region pool with that region's colours (pl_<id>_<pool>).

   A layout is written as ground art plus building calls:
     ground: one string per row, one character per hex.
       '0'-'8' flat ground at that height; 'A'-'H' a slope at .5, 1.5 ... 7.5 (it tilts to meet the tiles around it);
       ':' a dirt track at height 0, ';' a dirt track at height 1; 'w' deep water (a gap); other lowercase letters are props that block
       (t tree, b boulder, c cart, r reeds, g gravestone, d dead tree, n banner pole, f brazier, e tent, x bones), on height 0.
     buildings: [kind, tiles, door] with tiles [[x, y, h], ...], h above the ground under it. A pitched roof's lowest tiles are its eaves.
       Helpers below draw the common shapes (hut, long, block). Solid kinds (well, palisade) block movement.
     P / E: the deployment tiles, 8 a side, each side on one level. */
(function () {
  const M = window.GAME_DATA.maps;
  const SOLID = { well: 1, palisade: 1 };
  const PROP = 'tbcrgdnfex';
  // a 7-tile hut around a centre: the centre row (3 tiles) is the ridge, the rows above and below are eaves
  function hut(kind, cx, cy, e, r, door) {
    const o = cy & 1, T = [[cx - 1, cy, r], [cx, cy, r], [cx + 1, cy, r]];
    for (const dy of [-1, 1]) for (const dx of o ? [0, 1] : [-1, 0]) T.push([cx + dx, cy + dy, e]);
    return [kind, T, door];
  }
  // a long hall: eaves rows y and y+2 (n tiles from x), the ridge row between them
  function long(kind, x, y, n, e, r, door) {
    const T = [];
    for (let i = 0; i < n; i++) { T.push([x + i, y, e]); T.push([x + i, y + 2, e]); }
    const s = (y + 1) & 1 ? 0 : 1; for (let i = 0; i < n - 1; i++) T.push([x + s + i, y + 1, r]);
    return [kind, T, door];
  }
  // a flat block (tower, steps, crates): w x h tiles at one height
  function block(kind, x, y, w, h, hgt, door) { const T = []; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) T.push([x + i, y + j, hgt]); return [kind, T, door]; }
  const rect = (x, y, w, h) => { const o = []; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) o.push([x + i, y + j]); return o; };

  function build(id, def) {
    const H = def.ground.length, W = def.ground[0].length;
    const heights = [], rocks = [], props = {}, slopes = [], paths = [];
    def.ground.forEach((row, y) => {
      if (row.length !== W) throw new Error(id + ': ground row ' + y + ' is ' + row.length + ' wide, not ' + W);
      const hr = [];
      [...row].forEach((c, x) => {
        if (c >= '0' && c <= '8') hr.push(+c);
        else if (c >= 'A' && c <= 'H') { const h = c.charCodeAt(0) - 65 + .5; hr.push(h); slopes.push([x, y, h]); }
        else if (c === ':' || c === ';') { hr.push(c === ':' ? 0 : 1); paths.push([x, y]); }
        else if (c === 'w') { hr.push(0); rocks.push([x, y]); props[x + ',' + y] = 'w'; }
        else if (PROP.includes(c)) { hr.push(0); rocks.push([x, y]); props[x + ',' + y] = c; }
        else throw new Error(id + ': unknown ground ' + c + ' at ' + x + ',' + y);
      });
      heights.push(hr);
    });
    const used = new Set(rocks.map(r => r + '')), buildings = [];
    for (const [kind, tiles, door] of def.buildings || []) {
      const b = { kind, tiles: [] };
      for (const [x, y, h] of tiles) {
        const k = x + ',' + y; if (x < 0 || y < 0 || x >= W || y >= H) throw new Error(id + ': ' + kind + ' off the map at ' + k);
        if (used.has(k)) throw new Error(id + ': ' + kind + ' overlaps at ' + k);
        used.add(k); heights[y][x] += h; b.tiles.push([x, y]);
        const si = slopes.findIndex(s => s[0] === x && s[1] === y); if (si >= 0) slopes.splice(si, 1);
        const pi = paths.findIndex(s => s[0] === x && s[1] === y); if (pi >= 0) paths.splice(pi, 1);
        if (SOLID[kind]) rocks.push([x, y]);
      }
      if (door) b.door = door;
      else if (!SOLID[kind] && kind !== 'steps' && kind !== 'crates') { // the door: the middle of the lowest row, on its lower-right face
        const lo = Math.min(...tiles.map(t => heights[t[1]][t[0]])), my = Math.max(...tiles.filter(t => heights[t[1]][t[0]] === lo).map(t => t[1]));
        const row = tiles.filter(t => t[1] === my).map(t => t[0]).sort((a, c) => a - c); b.door = [row[(row.length - 1) >> 1], my, 2];
      }
      buildings.push(b);
    }
    // every roof can be climbed with Jump 1: where nothing beside a building stands within a level of its eaves, a crate stack goes
    // on the free tile beside its eaves that is furthest from the spawns (never on a track, a spawn or another building's doorstep)
    const nb = (x, y) => (y & 1 ? [[x + 1, y - 1], [x + 1, y], [x + 1, y + 1], [x, y + 1], [x - 1, y], [x, y - 1]] : [[x, y - 1], [x + 1, y], [x, y + 1], [x - 1, y + 1], [x - 1, y], [x - 1, y - 1]]).filter(([a, c]) => a >= 0 && c >= 0 && a < W && c < H);
    const spawn = new Set([...def.P, ...def.E].map(s => s + '')), onPath = new Set(paths.map(s => s + ''));
    for (const b of buildings.slice()) {
      if (SOLID[b.kind] || b.kind === 'crates' || b.kind === 'steps') continue;
      const mine = new Set(b.tiles.map(t => t + '')), wall = Math.min(...b.tiles.map(([x, y]) => heights[y][x]));
      const eaves = b.tiles.filter(([x, y]) => heights[y][x] === wall), side = [];
      for (const [x, y] of eaves) for (const [a, c] of nb(x, y)) { const k = a + ',' + c; if (!mine.has(k) && !side.some(q => q + '' === k)) side.push([a, c]); }
      if (side.some(([a, c]) => !rocks.some(r => r[0] === a && r[1] === c) && heights[c][a] >= wall - 1)) continue;
      const free = side.filter(([a, c]) => { const k = a + ',' + c; return !used.has(k) && !spawn.has(k) && !onPath.has(k) && wall - 1 - heights[c][a] <= 1 && wall - 1 > heights[c][a] && !buildings.some(o => o.door && nb(o.door[0], o.door[1]).some(q => q[0] === a && q[1] === c)); });
      if (!free.length) throw new Error(id + ': no room for steps up to the ' + b.kind + ' at ' + b.tiles[0]);
      const far = ([a, c]) => Math.min(...[...def.P, ...def.E].map(([x, y]) => Math.abs(x - a) + Math.abs(y - c)));
      const [a, c] = free.sort((p, q) => far(q) - far(p) || p[1] - q[1] || p[0] - q[0])[0];
      heights[c][a] = wall - 1; used.add(a + ',' + c); buildings.push({ kind: 'crates', tiles: [[a, c]] });
      const si = slopes.findIndex(s => s[0] === a && s[1] === c); if (si >= 0) slopes.splice(si, 1);
    }
    for (const s of [...def.P, ...def.E]) if (used.has(s + '')) throw new Error(id + ': spawn on a blocked or built tile ' + s);
    M[id] = { name: def.name, theme: def.theme || 'plains', place: def.place, asym: true, heights, rocks, props, slopes, paths, buildings, spawns: { P: def.P, E: def.E } };
  }

  // ======================= Hamlets (14 x 14): a few houses; the defenders hold the yard =======================
  build('pl_hamlet_a', { name: 'Well Green', place: 'hamlet',
    ground: [
      'tt0000000000tt',
      't00000:000000t',
      '000000:0000000',
      '00000:00000000',
      '00000:00000000',
      '0000:000000000',
      '000::::::00000',
      '000:000000:000',
      '00:0000000:000',
      '00:00000000:0t',
      'w0:00000000:tt',
      'ww:000AA000:0t',
      'w0:00A11A00:00',
      'w0:000AA000:00'],
    buildings: [
      hut('cottage', 3, 3, 2, 2.5), hut('cottage', 9, 3, 2, 2.5),
      block('well', 7, 7, 1, 1, 1),
      block('crates', 5, 4, 1, 1, 1), block('crates', 11, 5, 1, 1, 1)],
    P: rect(3, 12, 2, 1).concat(rect(9, 12, 3, 1), rect(9, 13, 3, 1)),
    E: rect(4, 7, 3, 1).concat(rect(8, 7, 2, 1), rect(5, 8, 3, 1)) });

  build('pl_hamlet_b', { name: 'Hillside Crofts', place: 'hamlet',
    ground: [
      '22222222222tt2',
      '2222222222222t',
      '22222222222222',
      '11BBB111111111',
      '1111A111111111',
      '11111111111111',
      'BB111111111BBB',
      'AAA1111AA1AAAA',
      '000AAAA0000000',
      '00000000000000',
      '0t000000000000',
      'tt000000000000',
      '00000000000000',
      '00000000000t00'],
    buildings: [
      hut('cottage', 6, 1, 2, 2.5), hut('cottage', 9, 4, 2, 2.5), long('barn', 3, 9, 3, 2, 2.5),
      block('crates', 6, 10, 1, 1, 1), block('crates', 8, 1, 1, 1, 1), block('crates', 10, 5, 1, 1, 1)],
    P: rect(3, 12, 4, 1).concat(rect(8, 13, 3, 1), [[7, 12]]),
    E: rect(2, 5, 4, 1).concat(rect(5, 4, 3, 1), [[13, 5]]) });

  build('pl_hamlet_c', { name: 'Millstream', place: 'hamlet',
    ground: [
      't00000000000tt',
      '00000000000000',
      '00000000000000',
      '0000000000000t',
      '00000000000000',
      'wwwww:wwwwwwww',
      'wwwww:wwwwwwww',
      '00000:00000000',
      '00000:0000000t',
      '000000:0000000',
      '000000:0000000',
      't00000:0000000',
      'tt00000:000000',
      't000000:000000'],
    buildings: [
      hut('cottage', 3, 2, 2, 2.5), long('barn', 8, 1, 4, 2, 2.5),
      hut('cottage', 10, 9, 2, 2.5), block('crates', 7, 3, 1, 1, 1), block('well', 3, 8, 1, 1, 1)],
    P: rect(2, 12, 5, 1).concat(rect(8, 12, 3, 1)),
    E: rect(1, 4, 4, 1).concat(rect(6, 4, 4, 1)) });

  build('pl_hamlet_d', { name: 'Fenced Steading', place: 'hamlet',
    ground: [
      'tt0000000000tt',
      't000000000000t',
      '00000000000000',
      '00000000000000',
      '00000000000000',
      '00000000000000',
      '00000000000000',
      '00000000000000',
      '000000:0000000',
      '000000:0000000',
      '00000:00000000',
      '0t000:00000t00',
      'tt000:0000tt00',
      't0000:00000000'],
    buildings: [
      // the palisade: a ring with a gate at the bottom and a gap on the left
      ['palisade', [[2, 1], [3, 1], [4, 1], [5, 1], [6, 1], [7, 1], [8, 1], [9, 1], [10, 1], [11, 1], [11, 2], [12, 3], [11, 4], [12, 5], [11, 6], [12, 7], [11, 8],
        [10, 8], [9, 8], [8, 8], [4, 8], [3, 8], [2, 8], [1, 7], [1, 2]].map(([x, y]) => [x, y, 1.5])],
      long('barn', 3, 2, 4, 2, 2.5), hut('cottage', 9, 4, 2, 2.5), block('well', 5, 6, 1, 1, 1), block('crates', 10, 5, 1, 1, 1), block('crates', 7, 2, 1, 1, 1)],
    P: rect(3, 12, 2, 1).concat(rect(6, 12, 4, 1), rect(6, 13, 2, 1)),
    E: rect(2, 5, 3, 1).concat(rect(6, 6, 4, 1), [[7, 5]]) });

  // ======================= Villages (16 x 16): a green, a chapel or a lane; more cover and more roofs =======================
  build('pl_village_a', { name: 'Chapel Square', place: 'village',
    ground: [
      'tt00000000000ttt',
      't0000000000000tt',
      '0000000000000000',
      '0000000000000000',
      '0000000000000000',
      '0000000:00000000',
      '000::::::::::000',
      '000:00000000:000',
      '000:00000000:000',
      '000:00000000:000',
      '000::::::::::000',
      '0000000:00000000',
      '0000000:0000000t',
      't000000:000000tt',
      'tt00000:00000000',
      't000000:00000000'],
    buildings: [
      long('chapel', 5, 1, 4, 2, 3), block('tower', 9, 2, 1, 1, 4), block('steps', 10, 3, 1, 1, 1), block('steps', 10, 2, 1, 1, 2), block('steps', 9, 1, 1, 1, 3),
      hut('cottage', 1, 4, 2, 2.5), hut('cottage', 14, 5, 2, 2.5), hut('cottage', 3, 11, 2, 2.5), long('barn', 11, 11, 3, 2, 2.5),
      block('well', 7, 8, 1, 1, 1), block('crates', 2, 3, 1, 1, 1), block('crates', 13, 4, 1, 1, 1), block('crates', 5, 12, 1, 1, 1), block('crates', 11, 12, 1, 1, 1)],
    P: rect(4, 14, 3, 1).concat(rect(8, 14, 3, 1), rect(8, 15, 2, 1)),
    E: rect(4, 7, 3, 1).concat(rect(8, 7, 4, 1), [[5, 8]]) });

  build('pl_village_b', { name: 'Long Lane', place: 'village',
    ground: [
      '0000000:00000000',
      '0000000:00000000',
      '0000000:00000000',
      '0000000:00000000',
      '0000000:00000000',
      '0000000:00000000',
      '0000000:00000000',
      '0000000:00000000',
      '0000000:00000000',
      '0000000:00000000',
      '0000000:00000000',
      '0000000:00000000',
      't000000:0000000t',
      'tt00000:000000tt',
      't000000:0000000t',
      '0000000:00000000'],
    buildings: [
      hut('cottage', 4, 1, 2, 2.5), hut('cottage', 4, 5, 2, 2.5), hut('cottage', 4, 9, 2, 2.5), long('barn', 10, 1, 4, 2, 2.5),
      hut('cottage', 11, 6, 2, 2.5), hut('cottage', 11, 10, 2, 2.5), block('crates', 6, 3, 1, 1, 1), block('crates', 9, 8, 1, 1, 1),
      block('crates', 2, 7, 1, 1, 1), block('well', 7, 7, 1, 1, 1), ['crates', [[13, 4, 1], [14, 4, 1]]]],
    P: rect(5, 14, 2, 1).concat(rect(8, 14, 3, 1), rect(6, 15, 3, 1)),
    E: rect(7, 3, 3, 1).concat(rect(7, 4, 2, 1), rect(7, 5, 3, 1)) });

  build('pl_village_c', { name: 'Riverside', place: 'village',
    ground: [
      'tt00000000000000',
      't000000000000000',
      '0000000000000000',
      '0000000000000000',
      '0000000000000000',
      '00000000:0000000',
      'AAA0000:00000AAA',
      'wwwwwww;wwwwwwww',
      'wwwwwww;wwwwwwww',
      'AAAA000:0000AAAA',
      '0000000:00000000',
      '0000000:00000000',
      '00000000:0000000',
      't0000000:000000t',
      'tt000000:00000tt',
      't0000000:0000000'],
    buildings: [
      hut('cottage', 3, 2, 2, 2.5), long('barn', 10, 1, 4, 2, 2.5), hut('cottage', 3, 11, 2, 2.5), hut('cottage', 12, 11, 2, 2.5),
      block('crates', 6, 3, 1, 1, 1), block('crates', 11, 12, 1, 1, 1), block('well', 10, 4, 1, 1, 1)],
    P: rect(4, 14, 3, 1).concat(rect(9, 14, 3, 1), rect(5, 15, 2, 1)),
    E: rect(5, 4, 4, 1).concat(rect(11, 5, 4, 1)) });

  build('pl_village_d', { name: 'Watch Hill', place: 'village',
    ground: [
      '2222220000000ttt',
      '22222BA00000000t',
      '2222BA0000000000',
      '222BA00000000000',
      'BBBA000000000000',
      'AAA0000000000000',
      '0000000000000000',
      '0000000:::::0000',
      '0000000:000:0000',
      '000000:0000:0000',
      '000000:00000:000',
      '000000:00000:000',
      't00000:000000:00',
      'tt0000:000000:0t',
      't00000:000000:tt',
      '000000:000000:00'],
    buildings: [
      block('tower', 1, 1, 2, 2, 3), block('steps', 3, 1, 1, 1, 1), block('steps', 3, 0, 1, 1, 2),
      ['palisade', [[8, 1], [8, 2], [8, 3], [9, 4], [10, 4], [11, 4], [12, 4], [13, 4], [14, 4], [15, 4]].map(([x, y]) => [x, y, 1.5])],
      hut('cottage', 11, 2, 2, 2.5), long('barracks', 1, 8, 4, 2, 2.5), hut('cottage', 9, 10, 2, 2.5), hut('cottage', 14, 7, 2, 2.5),
      block('crates', 5, 8, 1, 1, 1), block('crates', 12, 9, 1, 1, 1), block('well', 8, 6, 1, 1, 1)],
    P: rect(2, 14, 3, 1).concat(rect(8, 14, 4, 1), [[9, 15]]),
    E: rect(4, 6, 3, 1).concat(rect(9, 6, 4, 1), [[6, 7]]) });

  // ---- one copy of every layout per region pool, in that region's colours ----
  const POOL_THEME = { plains: 'plains', riverbank: 'meadow', ruins: 'salt', forest: 'forest', highland: 'highland', snow: 'snow', volcanic: 'ash', marsh: 'fen' };
  const copy = v => JSON.parse(JSON.stringify(v));
  Object.keys(M).filter(k => M[k].place && !M[k].placeOf).forEach(id => {
    const m = M[id];
    for (const [pool, theme] of Object.entries(POOL_THEME)) M[id + '_' + pool] = Object.assign(copy(m), { theme, placeOf: id, placePool: pool });
  });
})();
