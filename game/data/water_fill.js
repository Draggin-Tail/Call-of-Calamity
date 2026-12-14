// Water replacement pass, last batch (design/water.md): the blocked 'w' prop on every remaining map becomes real water.
// Load after every map file. A row is [shallowest, deepest, shore style, frozen]; water gets a level deeper each hex from the bank.
(function () {
  'use strict';
  const D = window.GAME_DATA; if (!D || !D.maps) return;
  const ROWS = {
    // marshes, fens and swamps
    sunken_causeway: [1, 3], lowmeadows: [1, 1, 'gentle'], mirefen: [1, 2], fogwater: [1, 3, 'beach'], bargemans_cairn: [1, 3], reed_marsh: [1, 2, 'gentle'],
    rotwood: [1, 2, 'beach'], bone_bridge: [2, 3], mist_trail: [1, 1], road_marsh_a: [1, 2], road_marsh_b: [1, 1, 'gentle'],
    // pools, brooks and coast
    dewfall_glade: [1, 1, 'steps'], heartwood_poachers: [1, 1, 'steps'], road_forest_a: [1, 1], saltmere: [1, 1], quicklime_pits: [2, 3],
    vane_smugglers: [2, 3], pl_hamlet_a: [1, 1], scn_kingsway_cross: [1, 1],
    // caves, cellars and dungeons
    hollow_deep: [2, 3], the_sump: [2, 3], scn_cellar: [1, 1], dgm_rat_run_warren_3: [1, 1], dgm_thistledown_well_2: [1, 2], dgm_thistledown_well_3: [3, 3],
    dgm_frozen_falls_cave_1: [2, 2, null, true], dgm_frozen_falls_cave_2: [2, 2, null, true], dgm_frozen_falls_cave_3: [2, 2, null, true],
    dgm_drowned_idol_depths_1: [1, 1], dgm_drowned_idol_depths_2: [1, 2, 'beach'], dgm_drowned_idol_depths_3: [1, 3],
    dgm_silt_wharf_undercroft_1: [3, 3], dgm_silt_wharf_undercroft_2: [1, 2], dgm_silt_wharf_undercroft_3: [1, 2],
    dgm_second_counting_house_1: [3, 3], dgm_second_counting_house_2: [1, 2], dgm_second_counting_house_3: [1, 2],
    // the moat
    sg_crown_keep_1: [3, 3],
  };
  const nb = (x, y) => y & 1 ? [[x + 1, y - 1], [x + 1, y], [x + 1, y + 1], [x, y + 1], [x - 1, y], [x, y - 1]] : [[x, y - 1], [x + 1, y], [x, y + 1], [x - 1, y + 1], [x - 1, y], [x - 1, y - 1]];
  for (const [id, m] of Object.entries(D.maps)) {
    const row = ROWS[id] || ROWS[id.replace(/_(riverbank|ruins|highland|volcanic|marsh|forest|hill|snow|desert|swamp|coast|mountain|plains)$/, '')];
    if (!row || !m.props) continue;
    const [lo, hi, shore, frozen] = row;
    const built = new Set((m.buildings || []).flatMap(b => b.tiles.map(String))), voids = new Set((m.voids || []).map(String));
    const keys = Object.keys(m.props).filter(k => m.props[k] === 'w' && !built.has(k) && !voids.has(k));
    if (!keys.length) continue;
    m.props = Object.assign({}, m.props); keys.forEach(k => delete m.props[k]);
    m.heights = m.heights.map(r => r.slice());
    const wet = new Set(keys), H = m.heights.length, W = m.heights[0].length, at = k => k.split(',').map(Number);
    const on = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
    m.rocks = m.rocks.filter(r => !wet.has(r + ''));
    m.slopes = (m.slopes || []).filter(s => !wet.has(s[0] + ',' + s[1]));
    const rock = new Set(m.rocks.map(String)), dry = (x, y) => { const k = x + ',' + y; return on(x, y) && !wet.has(k) && !voids.has(k) && !rock.has(k); };
    // each body of water lies flat at its lowest hex, and always has a way out: a bank no more than a level above it
    const seen = new Set();
    for (const first of keys) {
      if (seen.has(first)) continue; seen.add(first);
      const body = [first];
      for (let i = 0; i < body.length; i++) for (const n of nb(...at(body[i]))) { const k = n + ''; if (wet.has(k) && !seen.has(k)) { seen.add(k); body.push(k); } }
      const level = Math.min(...body.map(k => { const [x, y] = at(k); return m.heights[y][x]; }));
      body.forEach(k => { const [x, y] = at(k); m.heights[y][x] = level; });
      const banks = body.flatMap(k => nb(...at(k))).filter(([x, y]) => dry(x, y) && !built.has(x + ',' + y));
      if (banks.length && !banks.some(([x, y]) => m.heights[y][x] - level <= 1)) {
        const [x, y] = banks.sort((a, b) => m.heights[a[1]][a[0]] - m.heights[b[1]][b[0]])[0];
        m.heights[y][x] = level + 1; m.slopes = m.slopes.filter(s => s[0] !== x || s[1] !== y);
      }
    }
    // depth: a level deeper each hex out from anything that isn't water
    const far = new Map(); let edge = keys.filter(k => nb(...at(k)).some(n => on(...n) && !wet.has(n + '')));
    for (let d = 0; edge.length; d++) { edge.forEach(k => far.set(k, d)); edge = [...new Set(edge.flatMap(k => nb(...at(k)).map(String)))].filter(k => wet.has(k) && !far.has(k)); }
    m.water = Object.assign({}, m.water);
    keys.forEach(k => { m.water[k] = Math.min(hi, lo + (far.get(k) || 0)); });
    if (frozen) m.frozen = keys.slice();
    if (shore && window.GAME_SHORE) window.GAME_SHORE(id, m, shore);
  }
})();
