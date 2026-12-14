/* Place maps (design/visual_pass.md, V2b): battle maps for fights at settlements, with buildings whose roofs are high ground.
   C.mapFor (campaign.js) sends a fight at a place of these types here: hamlet and village for now; town, market, road, castle, capital and
   points of interest follow in later phases. Every layout is cloned once per region pool with that region's colours (pl_<id>_<pool>).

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
    // water: (x, y) => depth 1..4 turns the 'w' tiles into real water a unit can go into (design/water.md); decks built over it stay dry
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

  build('pl_hamlet_c', { name: 'Millstream', shore: 'steps', place: 'hamlet', water: () => 2, // a mill stream, thighs deep
   
    ground: [
      't00000000000tt',
      '00000000000000',
      '00000000000000',
      '0000000000000t',
      '00000000000000',
      'wwwwwwwwwwwwww',
      'wwwwwwwwwwwwww',
      '00000:00000000',
      '00000:0000000t',
      '000000:0000000',
      '000000:0000000',
      't00000:0000000',
      'tt00000:000000',
      't000000:000000'],
    buildings: [
      ['bridge', [[5, 5, .25], [5, 6, .25]]],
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

  build('pl_village_c', { name: 'Riverside', place: 'village', water: () => 3, // a village river: wadeable, but the plank bridge is quicker
   
    ground: [
      'tt00000000000000',
      't000000000000000',
      '0000000000000000',
      '0000000000000000',
      '0000000000000000',
      '00000000:0000000',
      'AAA0000:00000AAA',
      'wwwwwwwwwwwwwwww',
      'wwwwwwwwwwwwwwww',
      'AAAA000:0000AAAA',
      '0000000:00000000',
      '0000000:00000000',
      '00000000:0000000',
      't0000000:000000t',
      'tt000000:00000tt',
      't0000000:0000000'],
    buildings: [['bridge', [[7, 7, .25], [7, 8, .25]]], 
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

  // ======================= Towns (18 x 18): cobbled streets, tiled townhouses, an inn, a chapel or a wall =======================
  const stall = (kind, x, y) => [kind, [[x, y, 1], [x + 1, y, 1]]];
  const run = (kind, L, h) => [kind, L.map(([x, y]) => [x, y, h])];
  const xs = (y, x0, x1) => { const o = []; for (let x = x0; x <= x1; x++) o.push([x, y]); return o; };
  build('pl_town_a', { name: 'Old Town', place: 'town', size: [18, 18],
    ground: g => { g.row(8, '='); g.row(9, '='); g.col(8, '='); g.col(9, '='); g.fill(6, 6, 6, 6, '='); g.list([[0, 0], [1, 0], [17, 0], [0, 17], [17, 17], [16, 17]], 't'); },
    buildings: [
      long('house', 1, 1, 3, 2, 2.5), hut('house', 5, 2, 2, 2.5), long('house', 1, 5, 3, 2, 2.5),
      long('chapel', 11, 1, 4, 2, 3), block('tower', 16, 2, 1, 1, 4), block('steps', 16, 4, 1, 1, 1), block('steps', 16, 3, 1, 1, 2), block('steps', 17, 2, 1, 1, 3),
      hut('house', 14, 6, 2, 2.5), long('house', 1, 11, 4, 2, 2.5), hut('house', 4, 15, 2, 2.5), long('inn', 11, 12, 5, 3, 3.5), hut('house', 14, 16, 2, 2.5),
      block('fountain', 8, 8, 1, 1, .5), stall('stall', 10, 6), stall('stallb', 6, 11)],
    P: rect(7, 16, 4, 1).concat(rect(7, 17, 4, 1)),
    E: rect(6, 7, 2, 1).concat(rect(10, 7, 2, 1), rect(6, 10, 2, 1), rect(10, 10, 2, 1)) });

  build('pl_town_b', { name: 'Walled Quarter', place: 'town', size: [18, 18],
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

  build('pl_town_c', { name: 'Canal Town', place: 'town', size: [18, 18], water: () => 4, // a deep canal
   
    ground: g => { g.row(8, 'w'); g.row(9, 'w'); g.row(7, '='); g.row(10, '='); g.col(8, '=', 0, 6); g.col(9, '=', 11, 17); g.list([[0, 17], [17, 0], [17, 17]], 't'); },
    buildings: [
      long('house', 1, 1, 4, 2, 2.5), hut('house', 8, 2, 2, 2.5), long('house', 12, 1, 4, 2, 2.5), hut('house', 3, 5, 2, 2.5), hut('house', 15, 5, 2, 2.5),
      ['bridge', [[4, 8, .25], [4, 9, .25]]], ['bridge', [[8, 8, .25], [9, 8, .25], [8, 9, .25], [9, 9, .25]]], ['bridge', [[13, 8, .25], [13, 9, .25]]],
      hut('house', 3, 12, 2, 2.5), long('inn', 10, 12, 5, 3, 3.5), hut('house', 6, 15, 2, 2.5), hut('house', 15, 16, 2, 2.5)],
    P: rect(9, 16, 4, 1).concat(rect(9, 17, 4, 1)),
    E: rect(5, 7, 4, 1).concat(rect(10, 7, 2, 1), rect(7, 6, 2, 1)) });

  build('pl_town_d', { name: 'Hill Town', place: 'town', size: [18, 18],
    ground: g => { g.fill(0, 0, 18, 5, '2'); g.fill(0, 5, 18, 1, '2'); g.fill(7, 5, 4, 1, 'B'); g.fill(0, 6, 18, 5, '1'); g.fill(0, 11, 18, 1, '1'); g.fill(7, 11, 4, 1, 'A');
      g.col(8, '#', 6, 10); g.col(9, '#', 6, 10); g.col(8, '=', 12, 17); g.col(9, '=', 12, 17); g.list([[0, 17], [17, 17], [0, 12]], 't'); },
    buildings: [
      long('chapel', 2, 1, 4, 2, 3), hut('house', 13, 2, 2, 2.5), hut('house', 3, 8, 2, 2.5), long('house', 11, 7, 4, 2, 2.5),
      hut('house', 3, 14, 2, 2.5), hut('house', 14, 14, 2, 2.5), block('fountain', 15, 11, 1, 1, .5)],
    P: rect(7, 16, 4, 1).concat(rect(7, 17, 4, 1)),
    E: rect(6, 7, 4, 1).concat(rect(6, 10, 4, 1)) });

  // ======================= Markets (18 x 18): stalls to fight between and climb on, a hall, a harbour or a fair =======================
  build('pl_market_a', { name: 'Stall Rows', place: 'market', size: [18, 18],
    ground: g => { g.fill(3, 3, 12, 12, '='); g.col(8, '=', 15, 17); g.col(9, '=', 15, 17); g.list([[0, 0], [17, 0], [0, 17], [17, 17]], 't'); },
    buildings: [
      long('hall', 5, 0, 8, 2, 3), block('fountain', 8, 4, 1, 1, .5), hut('house', 1, 8, 2, 2.5), hut('house', 16, 8, 2, 2.5),
      stall('stall', 4, 6), stall('stallb', 8, 6), stall('stall', 12, 6), stall('stallb', 6, 9), stall('stall', 10, 9),
      stall('stallb', 4, 12), stall('stall', 8, 12), stall('stallb', 12, 12), hut('house', 2, 15, 2, 2.5), hut('house', 15, 15, 2, 2.5)],
    P: rect(6, 16, 6, 1).concat([[8, 17], [9, 17]]),
    E: rect(4, 3, 4, 1).concat(rect(10, 3, 4, 1)) });

  build('pl_market_b', { name: 'Harbour Market', place: 'market', water: () => 4, // the harbour: deep off the quay
    size: [18, 18],
    ground: g => { g.fill(14, 0, 4, 18, 'w'); g.col(13, '='); g.fill(4, 5, 9, 8, '='); g.list([[0, 0], [0, 17]], 't'); },
    buildings: [
      long('barn', 8, 1, 4, 2, 2.5), ['bridge', [[14, 5, .25], [15, 5, .25], [16, 5, .25]]], ['bridge', [[14, 12, .25], [15, 12, .25], [16, 12, .25]]],
      stall('stall', 5, 6), stall('stallb', 9, 6), stall('stallb', 5, 10), stall('stall', 9, 10), block('crates', 12, 3, 1, 1, 1), block('crates', 12, 14, 1, 1, 1),
      hut('house', 2, 2, 2, 2.5), long('inn', 1, 13, 4, 3, 3.5), hut('house', 9, 15, 2, 2.5)],
    P: rect(3, 17, 6, 1).concat([[5, 16], [6, 16]]),
    E: rect(5, 8, 4, 1).concat(rect(10, 8, 4, 1)) });

  build('pl_market_c', { name: 'Fair Green', place: 'market', size: [18, 18],
    ground: g => { g.row(8, ':'); g.col(8, ':'); g.list([[2, 2], [15, 2], [2, 13], [15, 13]], 'e'); g.list([[4, 3], [13, 4], [3, 10], [14, 11]], 'c');
      g.list([[0, 0], [1, 0], [17, 0], [0, 16], [0, 17], [17, 17], [16, 17]], 't'); },
    buildings: [
      long('inn', 6, 0, 5, 3, 3.5), stall('stall', 6, 5), stall('stallb', 10, 5), stall('stallb', 4, 8), stall('stall', 12, 8), stall('stallb', 6, 11), stall('stall', 10, 11),
      block('steps', 8, 8, 2, 1, 1), long('barn', 12, 14, 3, 2, 2.5)],
    P: rect(6, 16, 6, 1).concat([[7, 17], [8, 17]]),
    E: rect(7, 4, 4, 1).concat(rect(7, 6, 4, 1)) });

  build('pl_market_d', { name: 'Covered Hall', place: 'market', size: [18, 18],
    ground: g => { g.fill(2, 3, 14, 10, '='); g.col(8, '=', 13, 17); g.col(9, '=', 13, 17); g.list([[0, 17], [17, 17], [17, 0]], 't'); },
    buildings: [
      long('hall', 6, 6, 6, 2, 3), block('crates', 5, 7, 1, 1, 1), block('crates', 12, 7, 1, 1, 1), long('inn', 2, 0, 4, 3, 3.5), hut('house', 14, 1, 2, 2.5),
      stall('stall', 4, 4), stall('stallb', 9, 4), stall('stall', 13, 4), stall('stallb', 4, 10), stall('stall', 9, 10), stall('stallb', 13, 10),
      hut('house', 2, 14, 2, 2.5), hut('house', 15, 14, 2, 2.5)],
    P: rect(6, 16, 6, 1).concat([[7, 17], [8, 17]]),
    E: rect(6, 5, 3, 1).concat([[11, 5], [12, 5]], rect(6, 3, 3, 1)) });

  // ======================= Road stops (16 x 16): a toll gate, a waystation, a bridge, a crossroads =======================
  build('pl_road_a', { name: 'Toll Gate', place: 'road', size: [16, 16],
    ground: g => { g.col(7, ':'); g.col(8, ':'); g.list([[0, 12], [1, 13], [14, 12], [15, 13], [0, 15], [15, 15], [2, 10]], 't'); g.at(12, 12, 'c'); },
    buildings: [
      run('palisade', xs(7, 0, 5).concat(xs(7, 10, 15)), 1.5), block('gatehouse', 6, 7, 1, 1, 3, [6, 7, 2]), block('gatehouse', 9, 7, 1, 1, 3, [9, 7, 3]),
      block('steps', 6, 5, 1, 1, 1), block('steps', 6, 6, 1, 1, 2), block('steps', 9, 5, 1, 1, 1), block('steps', 9, 6, 1, 1, 2),
      block('crates', 10, 9, 1, 1, 1), block('crates', 10, 8, 1, 1, 2),
      long('barracks', 10, 1, 4, 2, 2.5), hut('cottage', 3, 3, 2, 2.5)],
    P: rect(5, 14, 6, 1).concat([[7, 15], [8, 15]]),
    E: rect(7, 3, 2, 1).concat(rect(7, 4, 2, 1), rect(7, 5, 2, 1), rect(7, 6, 2, 1)) });

  build('pl_road_b', { name: 'Waystation', place: 'road', size: [16, 16],
    ground: g => { g.col(8, ':'); g.list([[0, 0], [15, 0], [0, 15], [15, 15], [14, 14], [1, 11], [14, 10]], 't'); },
    buildings: [long('inn', 1, 3, 5, 3, 3.5), long('barn', 10, 4, 4, 2, 2.5), block('well', 6, 10, 1, 1, 1), block('crates', 11, 10, 1, 1, 1),
      run('palisade', [[12, 11], [13, 11], [14, 11], [11, 12], [11, 13]], 1.5)],
    P: rect(5, 14, 6, 1).concat([[7, 15], [8, 15]]),
    E: rect(6, 7, 4, 1).concat(rect(6, 8, 4, 1)) });

  build('pl_road_c', { name: 'River Bridge', place: 'road', size: [16, 16], water: x => x === 13 ? 1 : 4, // a deep river: the bridge, or a shallow ford off to one side
   
    ground: g => { g.col(7, ':'); g.col(8, ':'); g.row(7, 'w'); g.row(8, 'w'); g.list([[1, 6], [11, 6], [4, 9], [15, 9]], 'r');
      g.list([[0, 0], [15, 0], [0, 15], [15, 15], [1, 15]], 't'); },
    buildings: [['bridge', [[7, 7, .25], [8, 7, .25], [7, 8, .25], [8, 8, .25]]], hut('cottage', 11, 3, 2, 2.5), block('tower', 3, 4, 1, 1, 3), block('steps', 3, 6, 1, 1, 1), block('steps', 3, 5, 1, 1, 2),
      hut('cottage', 4, 12, 2, 2.5)],
    P: rect(5, 14, 6, 1).concat([[7, 15], [8, 15]]),
    E: rect(6, 5, 4, 1).concat(rect(6, 6, 4, 1)) });

  build('pl_road_d', { name: 'Crossroads Shrine', place: 'road', size: [16, 16],
    ground: g => { g.row(8, ':'); g.col(8, ':'); g.at(9, 7, 'n'); g.list([[13, 6], [14, 6], [13, 7]], 'g'); g.list([[2, 9], [12, 11]], 'c'); g.list([[0, 0], [15, 0], [0, 15], [15, 15], [0, 14]], 't'); },
    buildings: [long('chapel', 10, 2, 3, 2, 3), hut('cottage', 4, 3, 2, 2.5), block('tower', 3, 11, 1, 1, 3), block('steps', 5, 11, 1, 1, 1), block('steps', 4, 11, 1, 1, 2)],
    P: rect(5, 14, 6, 1).concat([[7, 15], [8, 15]]),
    E: rect(5, 8, 6, 1).concat([[7, 7], [8, 7]]) });

  // ======================= Showcase (design/map_pass_4.md): one place built as terraces, roofs and crossings =======================
  // the quay lines the river a level above the water; the chapel yard is a walled terrace two levels above the bank
  const line = (kind, tiles, h) => [kind, tiles.map(([x, y]) => [x, y, h])];
  build('showcase_millford', { name: 'Millford (showcase)', water: x => x === 10 ? 1 : 4, // deep under the quays, a shallow crossing on the east side
   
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

  // ---- one copy of every layout per region pool, in that region's colours ----
  const POOL_THEME = { plains: 'plains', riverbank: 'meadow', ruins: 'salt', forest: 'forest', highland: 'highland', snow: 'snow', volcanic: 'ash', marsh: 'fen' };
  const copy = v => JSON.parse(JSON.stringify(v));
  Object.keys(M).filter(k => M[k].place && !M[k].placeOf).forEach(id => {
    const m = M[id];
    for (const [pool, theme] of Object.entries(POOL_THEME)) M[id + '_' + pool] = Object.assign(copy(m), { theme, placeOf: id, placePool: pool });
  });
})();
