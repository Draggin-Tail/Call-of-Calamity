/* Cities as terrain (user, 2026-12-24; design/city_maps.md): a map is a slice cut out of a town. Its buildings are blocks of hexes whose
   walls run straight along the rows, share sides with the next block and step up and down; every roof is ground to walk and fight on.
   A block: { x: [x0, x1], y: [y0, y1], roof: [kind, low, rows' rise], slant, ... looks (game/city.js) }.
     x is counted on the front row y1. slant 1 or -1 leans the block's sides along the hex rows at 60 degrees (its front row stays put);
       slant: [left, right] leans each side on its own (0 stays upright). A leaning side cuts only the tips of its hexes.
     roof: ['flat', h] | ['s', h] rises from the front row (h) by half a level a row to the back | ['n', h] the other way |
           ['gable', h] rises from both long sides to a ridge along the middle. h is the height of the roof at its lowest row of hexes.
   Every hex belongs to a block or to the ground, never to both: a wall only cuts the corners of the hexes beside it in the picture. */
(function () {
  'use strict';
  const M = window.GAME_DATA.maps, S3 = Math.sqrt(3), SLOPE = .5; // levels a row of roof
  const at = (x, y) => [(x + .5 * (y & 1)) * S3, y * 1.5];
  function shape(d, i) {
    const [x0, x1] = d.x, [y0, y1] = d.y, [sl, sr] = Array.isArray(d.slant) ? d.slant : [d.slant || 0, d.slant || 0], b = Object.assign({ i }, d);
    b.v0 = y0 * 1.5 - .75; b.v1 = y1 * 1.5 + .75; b.vm = (b.v0 + b.v1) / 2;
    const c0 = sl ? at(x0, y1)[0] : (x0 + .25) * S3, c1 = sr ? at(x1, y1)[0] : (x1 + .25) * S3, lean = (s, v) => s * (y1 * 1.5 - v) * S3 / 3;
    b.left = v => c0 - S3 / 2 + lean(sl, v); b.right = v => c1 + S3 / 2 + lean(sr, v);
    b.poly = [[b.left(b.v0), b.v0], [b.right(b.v0), b.v0], [b.right(b.v1), b.v1], [b.left(b.v1), b.v1]];
    const [kind, h] = d.roof, k = SLOPE / 1.5, lo = h - SLOPE / 2; b.kind = kind; b.lo = kind === 'flat' ? h : lo;
    b.hi = kind === 'flat' ? h : kind === 'gable' ? lo + k * (b.v1 - b.v0) / 2 : lo + k * (b.v1 - b.v0);
    b.z = v => kind === 'flat' ? h : kind === 's' ? lo + k * (b.v1 - v) : kind === 'n' ? lo + k * (v - b.v0) : lo + k * ((b.v1 - b.v0) / 2 - Math.abs(v - b.vm));
    b.has = (u, v) => v > b.v0 && v < b.v1 && u > b.left(v) && u < b.right(v);
    return b;
  }
  function city(id, def) {
    const H = def.ground.length, W = def.ground[0].length, heights = [], slopes = [], water = {}, stairs = [], rocks = [], props = {}, under = {}, tileOf = {};
    def.ground.forEach((row, y) => { if (row.length !== W) throw new Error(id + ': row ' + y);
      heights.push([...row].map((c, x) => { if (c === 'w') { water[x + ',' + y] = def.depth || 2; return 0; }
        if (c >= '0' && c <= '9') return +c; const h = c.charCodeAt(0) - 65 + .5; if (h < 0 || h > 9.5) throw new Error(id + ': ground ' + c); return h; })); });
    for (const [x, y, h, ux, uy] of def.stairs || []) { heights[y][x] = h; slopes.push([x, y, h]); stairs.push([x, y, ux, uy]); }
    const blocks = def.blocks.map(shape);
    blocks.forEach(b => { b.tiles = []; for (let y = b.y[0]; y <= b.y[1]; y++) for (let x = 0; x < W; x++) { const [u, v] = at(x, y); if (!b.has(u, v)) continue;
      const k = x + ',' + y; if (tileOf[k] !== undefined) throw new Error(id + ': blocks ' + tileOf[k] + ' and ' + b.i + ' share ' + k);
      tileOf[k] = b.i; under[k] = heights[y][x]; heights[y][x] = Math.round(b.z(v) * 4) / 4; b.tiles.push([x, y]); } });
    for (const [x, y, c] of def.props || []) { rocks.push([x, y]); props[x + ',' + y] = c; }
    const bridges = (def.bridges || []).map(([x, y, h]) => { heights[y][x] = h; delete water[x + ',' + y]; return [x, y]; });
    M[id] = { name: def.name, theme: 'city', place: def.place, asym: true, tall: true, heights, rocks, props, slopes, stairs, water, paths: [], paved: [],
      buildings: bridges.length ? [{ kind: 'bridge', tiles: bridges }] : [], city: { blocks, under, tileOf }, spawns: { P: def.P, E: def.E }, zones: def.zones || {} };
  }
  window.GAME_CITY = { city, at };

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
    stairs: [[6, 8, 2.5, .5, -.87], [6, 7, 3, .5, -.87], [7, 6, 3.5, .5, -.87], [7, 5, 4, .5, -.87], [8, 4, 4.5, .5, -.87],
      [11, 4, 5.5, 1, 0], [12, 4, 6, 1, 0], [13, 4, 6.5, .5, -.87], [13, 3, 7, 0, -1], [13, 2, 7.5, 0, -1], [13, 1, 8, 0, -1], [13, 0, 8.5, 0, -1]],
    bridges: [[3, 10, 2], [3, 11, 1.5], [9, 11, 1]],
    blocks: [
      { x: [0, 4], y: [0, 2], roof: ['s', 8], low: 'ash', up: 'plas', m: 'rtile', beam: 1, win: 'shutters', door: 'arch_door', at: .3 },
      { x: [5, 5], y: [0, 2], roof: ['flat', 9], low: 'ash', m: 'ash', gate: 1 },
      { x: [6, 7], y: [0, 1], roof: ['flat', 10], low: 'ash', m: 'ash', win: 'arch_window', crenel: 1 },
      { x: [8, 12], y: [0, 2], roof: ['s', 8], low: 'brick', up: 'plas', m: 'rshin', beam: 1, win: 'window', door: 'door', at: .62, sign: 1 },
      { x: [0, 2], y: [5, 8], slant: [0, 1], roof: ['gable', 4.5], low: 'plas', m: 'rthat', beam: 1, win: 'window', door: 'door', at: .5 },
      { x: [3, 5], y: [5, 7], slant: 1, roof: ['flat', 6], low: 'ash', up: 'plas', m: 'deck', beam: 1, win: 'shutters', door: 'arch_door', at: .5, cloth: '#7d2b2b' },
      { x: [7, 9], y: [5, 8], slant: [1, 0], roof: ['gable', 5.5], low: 'brick', up: 'plas', m: 'rtile', beam: 1, win: 'window', door: 'arch_door', at: .5, awn: '#8e2a26' },
      { x: [10, 13], y: [5, 7], roof: ['s', 4], low: 'ash', m: 'rslate', win: 'arch_window', door: 'arch_door', at: .1 },
      { x: [11, 13], y: [8, 8], roof: ['flat', 3], low: 'siding', m: 'deck' },
      { x: [0, 2], y: [14, 15], slant: [0, -1], roof: ['flat', 2], low: 'ash', m: 'deck' },
      { x: [10, 13], y: [13, 15], slant: -1, roof: ['s', 2], low: 'siding', m: 'rthat', beam: 1 }],
    props: [[1, 0, '#'], [10, 0, '#'], [1, 6, '#'], [3, 1, '#'], [12, 2, '#'], [6, 5, 'V'], [9, 7, '#'], [12, 5, '#'], [5, 7, 'c'], [0, 9, 'c'], [5, 9, 'L'], [10, 9, 'V'], [13, 13, 'c'], [0, 12, 'V'], [0, 15, 'c'], [3, 3, 'L'], [9, 3, 'c'], [2, 12, 'L']],
    P: [[5, 14], [6, 14], [7, 14], [8, 14], [5, 15], [6, 15], [7, 15], [8, 15]],
    E: [[7, 3], [5, 3], [4, 3], [6, 3], [8, 3], [2, 3], [1, 3], [6, 2]] });
})();
