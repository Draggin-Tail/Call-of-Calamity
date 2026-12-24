/* The map builder (design/visual_pass.md, V2b): battle maps with buildings whose roofs are high ground, the two town squares story scenes use, and the two showcases.
   Settlements (hamlet, village, town, market, road stop) are leaning city boards now: city_places.js.

   A layout is written as ground art plus building calls:
     ground: one string per row, one character per hex.
       '0'-'8' flat ground at that height; 'A'-'H' a slope at .5, 1.5 ... 7.5 (it tilts to meet the tiles around it);
       ':' a dirt track at height 0, ';' a dirt track at height 1, '=' cobbles at 0, '#' cobbles at 1; 'w' deep water (a gap); other lowercase letters are props that block
       (t tree, b boulder, c cart, r reeds, g gravestone, d dead tree, n banner pole, f brazier, e tent, x bones), on height 0.
     buildings: [kind, tiles, door] with tiles [[x, y, h], ...], h above the ground under it. A pitched roof's lowest tiles are its eaves.
       Helpers below draw the common shapes (hut, long, block). Solid kinds (well, palisade) block movement.
     P / E: the deployment tiles, 8 a side, each side on one level. */
(function () {
  const M = window.GAME_DATA.maps;
  const SOLID = { well: 1, palisade: 1, fountain: 1 };
  const FLAT = { cityflat: 1, synodstone: 1, synodrune: 1, octw: 1, octg: 1, veined: 1, palace: 1, paltower: 1, river: 1, court: 1, lawn: 1, street: 1, steps: 1, crates: 1, bridge: 1, quay: 1, terrace: 1, wall: 1, scaffold: 1, bone: 1, paving: 1, glass: 1, barge: 1, rootshelf: 1, ice: 1, shallow: 1 }; // kinds that need no way up of their own
  const PROP = 'tbcrgdnfexlvk';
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

  // ground drawn in code: art(W, H, fn) starts all '0' and fn paints it with g.at(x, y, c), g.fill(x, y, w, h, c), g.row(y, c, x0, x1),
  // g.col(x, c, y0, y1) and g.list([[x, y], ...], c); it returns the rows
  function art(W, H, fn) {
    const G = Array.from({ length: H }, () => Array(W).fill('0'));
    const g = { at: (x, y, c) => { if (x >= 0 && y >= 0 && x < W && y < H) G[y][x] = c; } };
    g.fill = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) g.at(x + i, y + j, c); };
    g.row = (y, c, x0 = 0, x1 = W - 1) => { for (let x = x0; x <= x1; x++) g.at(x, y, c); };
    g.col = (x, c, y0 = 0, y1 = H - 1) => { for (let y = y0; y <= y1; y++) g.at(x, y, c); };
    g.list = (L, c) => L.forEach(([x, y]) => g.at(x, y, c));
    fn(g); return G.map(r => r.join(''));
  }
  // shore: how a map's banks meet the water, so maps don't all look alike (user, 2026-12-13; design/water.md). Most keep a clean cut bank.
  // 'beach' slopes some banks down into the water; 'gentle' runs a long half-block ramp two tiles back; 'steps' raises a few low hummocks
  // on a flat bank. Paving, paths, roofs, the ground beside a deck and spawns are never touched.
  function shoreUp(id, m, style) {
    const { heights, slopes } = m, water = m.water || {}, H = heights.length, W = heights[0].length;
    const nb = (x, y) => (y & 1 ? [[x + 1, y - 1], [x + 1, y], [x + 1, y + 1], [x, y + 1], [x - 1, y], [x, y - 1]] : [[x, y - 1], [x + 1, y], [x, y + 1], [x - 1, y + 1], [x - 1, y], [x - 1, y - 1]]).filter(([a, c]) => a >= 0 && c >= 0 && a < W && c < H);
    const keep = new Set([...m.rocks, ...m.spawns.P, ...m.spawns.E, ...(m.paths || []), ...(m.paved || []), ...(m.voids || [])].map(t => t + ''));
    for (const b of m.buildings || []) for (const [x, y] of b.tiles) { keep.add(x + ',' + y); for (const n of nb(x, y)) keep.add(n + ''); }
    const was = heights.map(r => r.slice()), sloped = new Set(slopes.map(t => t[0] + ',' + t[1]));
    const roll = (x, y) => [...id + ':' + (x >> 1) + ':' + y].reduce((t, c) => (t * 31 + c.charCodeAt(0)) >>> 0, 7) % 5; // runs of two
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const k = x + ',' + y, pool = nb(x, y).filter(n => water[n + '']); if (!pool.length || water[k] || keep.has(k) || sloped.has(k)) continue;
      const h = was[y][x], rise = h - Math.min(...pool.map(([a, c]) => was[c][a])), r = roll(x, y);
      if (style === 'beach' && rise >= 1 && r < 3 && Number.isInteger(h)) { heights[y][x] = h - .5; slopes.push([x, y, h - .5]); }
      else if (style === 'gentle' && rise === 1 && r < 3 && Number.isInteger(h)) { // a quarter at the water, three quarters behind
        heights[y][x] = h - .75; slopes.push([x, y, h - .75]);
        for (const [a, c] of nb(x, y)) { const q = a + ',' + c; if (!water[q] && !keep.has(q) && !sloped.has(q) && was[c][a] === h && heights[c][a] === h && !nb(a, c).some(n => water[n + ''])) { heights[c][a] = h - .25; slopes.push([a, c, h - .25]); } }
      }
      else if (style === 'steps' && rise === 0 && r < 2) heights[y][x] = h + .5;
    }
  }
  window.GAME_SHORE = shoreUp;
  function build(id, def) {
    if (typeof def.ground === 'function') def.ground = art(def.size[0], def.size[1], def.ground);
    // frozen: [[x, y], ...] is water under a sheet of ice at the start, level with the water round it; fire thaws it (design/water.md)
    for (const [x, y] of def.frozen || []) def.ground[y] = def.ground[y].slice(0, x) + 'w' + def.ground[y].slice(x + 1);
    const H = def.ground.length, W = def.ground[0].length;
    const heights = [], rocks = [], props = {}, slopes = [], paths = [], paved = [], voids = [];
    def.ground.forEach((row, y) => {
      if (row.length !== W) throw new Error(id + ': ground row ' + y + ' is ' + row.length + ' wide, not ' + W);
      const hr = [];
      [...row].forEach((c, x) => {
        if (c === '.') { hr.push(0); voids.push([x, y]); } // a hole in the map
        else if (c >= '0' && c <= '8') hr.push(+c);
        else if (c >= 'A' && c <= 'H') { const h = c.charCodeAt(0) - 65 + .5; hr.push(h); slopes.push([x, y, h]); }
        else if (c === ':' || c === ';') { hr.push(c === ':' ? 0 : 1); paths.push([x, y]); }
        else if (c === '=' || c === '#') { hr.push(c === '=' ? 0 : 1); paved.push([x, y]); }
        else if (c === 'w') { hr.push(0); rocks.push([x, y]); props[x + ',' + y] = 'w'; }
        else if (PROP.includes(c)) { hr.push(0); rocks.push([x, y]); props[x + ',' + y] = c; }
        else throw new Error(id + ': unknown ground ' + c + ' at ' + x + ',' + y);
      });
      heights.push(hr);
    });
    // water: (x, y) => depth 1..3 turns the 'w' tiles into real water a unit can go into (design/water.md); decks built over it stay dry
    const water = {};
    if (def.water) for (const k of Object.keys(props)) if (props[k] === 'w') {
      const [x, y] = k.split(',').map(Number), d = def.water(x, y); if (!d) continue;
      water[k] = d; delete props[k]; rocks.splice(rocks.findIndex(r => r + '' === k), 1);
    }
    const used = new Set(rocks.map(r => r + '')), buildings = [];
    for (const [kind, tiles, door] of def.buildings || []) {
      const b = { kind, tiles: [] };
      for (const [x, y, h] of tiles) {
        const k = x + ',' + y; if (x < 0 || y < 0 || x >= W || y >= H) throw new Error(id + ': ' + kind + ' off the map at ' + k);
        if ((kind === 'bridge' || kind === 'bone' || kind === 'barge' || kind === 'ice' || kind === 'shallow') && (props[k] === 'w' || props[k] === 'l')) { delete props[k]; used.delete(k); const ri = rocks.findIndex(r => r + '' === k); if (ri >= 0) rocks.splice(ri, 1); } // a bridge spans water
        if (used.has(k)) throw new Error(id + ': ' + kind + ' overlaps at ' + k);
        delete water[k];
        if (kind === 'bridge') { const vi2 = voids.findIndex(v => v + '' === k); if (vi2 >= 0) voids.splice(vi2, 1); } // or a drop
        used.add(k); heights[y][x] += h; b.tiles.push([x, y]);
        const si = slopes.findIndex(s => s[0] === x && s[1] === y); if (si >= 0) slopes.splice(si, 1);
        const pi = paths.findIndex(s => s[0] === x && s[1] === y); if (pi >= 0) paths.splice(pi, 1);
        const vi = paved.findIndex(s => s[0] === x && s[1] === y); if (vi >= 0) paved.splice(vi, 1);
        if (SOLID[kind]) rocks.push([x, y]);
      }
      if (door) b.door = door;
      else if (!SOLID[kind] && !FLAT[kind] && !['tower', 'stall', 'stallb'].includes(kind)) { // the door: the middle of the lowest row, on its lower-right face
        const lo = Math.min(...tiles.map(t => heights[t[1]][t[0]])), my = Math.max(...tiles.filter(t => heights[t[1]][t[0]] === lo).map(t => t[1]));
        const row = tiles.filter(t => t[1] === my).map(t => t[0]).sort((a, c) => a - c); b.door = [row[(row.length - 1) >> 1], my, 2];
      }
      buildings.push(b);
    }
    // props: [[x, y, letter]] stands a prop on the ground as drawn there (a prop letter in `ground` is always at height 0)
    for (const [x, y, c] of def.props || []) { const k = x + ',' + y; if (rocks.some(r => r + '' === k)) throw new Error(id + ': prop overlaps at ' + k); used.add(k) /* a prop may stand on a roof or tower */; rocks.push([x, y]); props[k] = c; }
    // every roof can be climbed with Jump 1: where nothing beside a building stands within a level of its eaves, a crate stack goes
    // (a level a crate, as many as it takes) on the free tile beside its eaves furthest from the spawns (never on a track, a spawn or a doorstep)
    const nb = (x, y) => (y & 1 ? [[x + 1, y - 1], [x + 1, y], [x + 1, y + 1], [x, y + 1], [x - 1, y], [x, y - 1]] : [[x, y - 1], [x + 1, y], [x, y + 1], [x - 1, y + 1], [x - 1, y], [x - 1, y - 1]]).filter(([a, c]) => a >= 0 && c >= 0 && a < W && c < H);
    const spawn = new Set([...def.P, ...def.E].map(s => s + '')), onPath = new Set(paths.concat(paved).map(s => s + ''));
    const roofed = new Set(buildings.filter(o => !FLAT[o.kind]).flatMap(o => o.tiles.map(t => t + '')));
    for (const b of def.noStairs ? [] : buildings.slice()) {
      if (SOLID[b.kind] || FLAT[b.kind] || b.kind === 'tower' || b.kind === 'gatehouse') continue; // towers and gates are reached by drawn stairs or ramparts
      const mine = new Set(b.tiles.map(t => t + '')), wall = Math.min(...b.tiles.map(([x, y]) => heights[y][x]));
      const eaves = b.tiles.filter(([x, y]) => heights[y][x] === wall), side = [];
      for (const [x, y] of eaves) for (const [a, c] of nb(x, y)) { const k = a + ',' + c; if (!mine.has(k) && !side.some(q => q + '' === k)) side.push([a, c]); }
      if (side.some(([a, c]) => !rocks.some(r => r[0] === a && r[1] === c) && !roofed.has(a + ',' + c) && heights[c][a] >= wall - 1)) continue; // another roof doesn't count: it may need this one
      const ok = ([a, c]) => { const k = a + ',' + c; return !used.has(k) && !spawn.has(k) && !onPath.has(k) && !rocks.some(r => r[0] === a && r[1] === c) && !buildings.some(o => o.door && nb(o.door[0], o.door[1]).some(q => q[0] === a && q[1] === c)); };
      const far = ([a, c]) => Math.min(...[...def.P, ...def.E].map(([x, y]) => Math.abs(x - a) + Math.abs(y - c)));
      // a stack of crates stepping down a level at a time from just under the eaves to the ground beside it
      let chain = null;
      for (const c1 of side.filter(t => ok(t) && heights[t[1]][t[0]] < wall - 1).sort((p, q) => far(q) - far(p) || p[1] - q[1] || p[0] - q[0])) {
        const L = [c1]; let h = wall - 1;
        while (h - heights[L[L.length - 1][1]][L[L.length - 1][0]] > 1) { const last = L[L.length - 1], n = nb(...last).find(t => ok(t) && !L.some(q => q + '' === t + '') && !mine.has(t + '') && !side.some(q => q + '' === t + '')); if (!n) break; L.push(n); h--; }
        if (h - heights[L[L.length - 1][1]][L[L.length - 1][0]] <= 1) { chain = L; break; }
      }
      if (!chain) throw new Error(id + ': no room for steps up to the ' + b.kind + ' at ' + b.tiles[0]);
      chain.forEach(([a, c], n) => { heights[c][a] = wall - 1 - n; used.add(a + ',' + c); buildings.push({ kind: 'crates', tiles: [[a, c]] });
        const si = slopes.findIndex(s => s[0] === a && s[1] === c); if (si >= 0) slopes.splice(si, 1); });
    }
    for (const s of [...def.P, ...def.E]) if (used.has(s + '') && !buildings.some(o => (o.kind === 'paving' || o.kind === 'scaffold' || o.kind === 'wall' || o.kind === 'royal' || o.kind === 'royalpar' || o.kind === 'street' || o.kind === 'court' || o.kind === 'lawn') && o.tiles.some(t => t + '' === s + ''))) throw new Error(id + ': spawn on a blocked or built tile ' + s);
    M[id] = { name: def.name, theme: def.theme || 'plains', place: def.place, asym: true, heights, rocks, props, slopes, paths, paved, buildings, spawns: { P: def.P, E: def.E } };
    if (voids.length) M[id].voids = voids;
    if (Object.keys(water).length) M[id].water = water;
    if (def.frozen) { // ice always has water of a set depth under it, so fire can thaw it
      M[id].frozen = def.frozen.map(t => t + '');
      const bare = M[id].frozen.find(k => !water[k]); if (bare) throw new Error(id + ': frozen hex ' + bare + ' has no water depth under it');
    }
    if (def.shore) shoreUp(id, M[id], def.shore);
    Object.assign(M[id], def.extra); // interiors: shell, rug, light, stairs
  }

  // the builder, for the battle maps built as places (battle_places.js)
  window.GAME_MAPKIT = { build, hut, long, block, rect, line: (kind, tiles, h) => [kind, tiles.map(([x, y]) => [x, y, h])] };

  // ======================= Two town squares that story scenes are staged on (scenes.js); fights in towns use city_places.js =======================
  const stall = (kind, x, y) => [kind, [[x, y, 1], [x + 1, y, 1]]];
  const run = (kind, L, h) => [kind, L.map(([x, y]) => [x, y, h])];
  const xs = (y, x0, x1) => { const o = []; for (let x = x0; x <= x1; x++) o.push([x, y]); return o; };
  build('scn_old_town', { name: 'Old Town', size: [18, 18], extra: { scene: true },
    ground: g => { g.row(8, '='); g.row(9, '='); g.col(8, '='); g.col(9, '='); g.fill(6, 6, 6, 6, '='); g.list([[0, 0], [1, 0], [17, 0], [0, 17], [17, 17], [16, 17]], 't'); },
    buildings: [
      long('house', 1, 1, 3, 2, 2.5), hut('house', 5, 2, 2, 2.5), long('house', 1, 5, 3, 2, 2.5),
      long('chapel', 11, 1, 4, 2, 3), block('tower', 16, 2, 1, 1, 4), block('steps', 16, 4, 1, 1, 1), block('steps', 16, 3, 1, 1, 2), block('steps', 17, 2, 1, 1, 3),
      hut('house', 14, 6, 2, 2.5), long('house', 1, 11, 4, 2, 2.5), hut('house', 4, 15, 2, 2.5), long('inn', 11, 12, 5, 3, 3.5), hut('house', 14, 16, 2, 2.5),
      block('fountain', 8, 8, 1, 1, .5), stall('stall', 10, 6), stall('stallb', 6, 11)],
    P: rect(7, 16, 4, 1).concat(rect(7, 17, 4, 1)),
    E: rect(6, 7, 2, 1).concat(rect(10, 7, 2, 1), rect(6, 10, 2, 1), rect(10, 10, 2, 1)) });

  build('scn_walled_quarter', { name: 'Walled Quarter', size: [18, 18], extra: { scene: true },
    ground: g => { g.col(8, '='); g.col(9, '='); g.row(11, '='); g.list([[0, 17], [1, 17], [17, 16], [17, 17], [0, 9], [17, 9]], 't'); },
    buildings: [
      // the town wall: a walkable rampart at 3 with a gate between two gatehouse towers, stairs inside and a crate stack outside
      run('tower', xs(6, 0, 6).concat(xs(6, 11, 17)).filter(([x]) => x !== 7 && x !== 10), 3), block('gatehouse', 7, 6, 1, 1, 4, [7, 6, 2]), block('gatehouse', 10, 6, 1, 1, 4, [10, 6, 3]),
      block('steps', 4, 4, 1, 1, 1), block('steps', 4, 5, 1, 1, 2), block('steps', 14, 4, 1, 1, 1), block('steps', 14, 5, 1, 1, 2),
      block('crates', 13, 8, 1, 1, 1), block('crates', 13, 7, 1, 1, 2), block('crates', 3, 8, 1, 1, 1), block('crates', 3, 7, 1, 1, 2),
      long('house', 1, 1, 4, 2, 2.5), hut('house', 13, 2, 2, 2.5),
      hut('house', 5, 9, 2, 2.5), hut('house', 13, 10, 2, 2.5), long('barn', 2, 13, 3, 2, 2.5), hut('house', 14, 15, 2, 2.5)],
    P: rect(7, 16, 4, 1).concat(rect(7, 17, 4, 1)),
    E: rect(5, 3, 3, 1).concat(rect(10, 3, 2, 1), [[8, 4], [9, 4], [10, 4]]) });

  // ======================= Showcase (design/map_pass_4.md): one place built as terraces, roofs and crossings =======================
  // the quay lines the river a level above the water; the chapel yard is a walled terrace two levels above the bank
  const line = (kind, tiles, h) => [kind, tiles.map(([x, y]) => [x, y, h])];
  build('showcase_millford', { name: 'Millford (showcase)', water: x => x === 10 ? 1 : 3, // deep under the quays, a shallow crossing on the east side
   
    ground: [
      't33333311111',
      '33333311111t',
      '333333111111',
      '331111111111',
      '000000000000',
      'wwwwwwwwwwww',
      'wwwwwwwwwwww',
      '000000000000',
      '111111111111',
      '111111111111',
      '111111111111',
      't1111111111t'],
    buildings: [
      long('chapel', 1, 0, 3, 1, 2), block('tower', 4, 0, 1, 1, 2),
      line('terrace', [[0, 3], [1, 3], [4, 2], [5, 2], [5, 1]], 0),
      block('steps', 2, 3, 2, 1, 1),
      hut('cottage', 7, 2, 2, 2.5),
      line('quay', [[0, 4], [1, 4], [2, 4], [3, 4], [4, 4], [5, 4], [6, 4], [7, 4], [8, 4], [9, 4], [10, 4], [11, 4]], 1),
      line('bridge', [[6, 5], [6, 6]], 1),
      line('quay', [[0, 7], [1, 7], [2, 7], [3, 7], [4, 7], [5, 7], [6, 7], [7, 7], [8, 7], [9, 7], [10, 7], [11, 7]], 1),
      hut('house', 2, 9, 2, 2.5), block('crates', 4, 9, 1, 1, 1),
      ['stall', [[8, 9, 1], [9, 9, 1]]]],
    props: [[11, 8, 'c'], [5, 8, 'b'], [4, 3, 't'], [11, 3, 'r'], [0, 8, 't'], [7, 0, 't']],
    P: rect(1, 11, 8, 1),
    E: [[10, 1], [8, 0], [9, 0], [9, 1], [10, 0], [11, 2], [10, 2], [10, 3]] });

  // an interior: the nave floor (1), a dais across the far end and a gallery down each side (3), stairs up the middle and into each gallery
  const stairTiles = [].concat(rect(4, 3, 4, 2), rect(0, 9, 2, 2), rect(10, 9, 2, 2));
  build('showcase_chapel', { name: 'Chapel Nave (showcase)', theme: 'chapel',
    ground: [
      '333333333333',
      '333333333333',
      '333333333333',
      '3311CCCC1133',
      '3311BBBB1133',
      '331111111133',
      '331111111133',
      '331111111133',
      '331111111133',
      'CC11111111CC',
      'BB11111111BB',
      '111111111111',
      '111111111111'],
    props: [[5, 0, 'a'], [3, 0, 's'], [8, 0, 's'], [2, 5, 'z'], [9, 5, 'z'], [2, 8, 'z'], [9, 8, 'z']]
      .concat([6, 8].flatMap(y => [3, 4, 7, 8].map(x => [x, y, 'm']))),
    P: rect(2, 12, 8, 1),
    E: [[6, 2], [2, 1], [3, 1], [8, 1], [9, 1], [4, 2], [5, 2], [7, 2]],
    extra: {
      shell: { top: 8, base: 1, windows: [[1, 0], [3, 0], [5, 0], [6, 0], [8, 0], [10, 0], [0, 2], [0, 4], [0, 6], [0, 8], [11, 2], [11, 4], [11, 6], [11, 8]],
        banners: [[2, 0], [9, 0], [0, 11], [11, 11]] },
      rug: [].concat(...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(y => (y & 1 ? [[5, y]] : [[5, y], [6, y]]))),
      light: [[3, 5, '90,130,230'], [3, 7, '224,70,80'], [8, 5, '224,170,60'], [8, 7, '90,130,230'], [4, 1], [6, 1], [5, 1]],
      stairs: stairTiles.map(([x, y]) => [x, y, 0, -1]) } });
})();
