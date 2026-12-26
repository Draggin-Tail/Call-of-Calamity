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
  // Real water where a siege map had a drawn river (design/water.md). A moat is climbed out of with Jump 1 on the attackers' side;
  // the defenders' side may ask for Jump 2 (user, 2026-12-13).
  function flood(m, tiles, depth) {
    const K = new Set(tiles.map(String));
    m.buildings = m.buildings.filter(b => b.kind !== 'river');
    m.rocks = m.rocks.filter(r => !K.has(r + ''));
    m.water = m.water || {}; for (const [x, y] of tiles) m.water[x + ',' + y] = depth(x, y);
  }
  // a stage built as a leaning board (siege_cities.js), taken into its place in the order
  const board = (node, n) => add(node, {}, 'sg_' + node + '_' + n);
  const drum = (k, x, y, dx) => ({ k, x, y, dx, under: [[x, y], [x + 1, y], [x, y - 1], [x + 1, y - 1]] });

  // ======================= Crown Keep =======================
  // 1. The Crown Gate (look draft, as the user marked it up): a straight wall two hexes wide, a two-hex gate and bridge over the
  // gorge, a tower two levels above the wall on each side of the bridge with a stair step down to the wall, stairs behind the wall
  // ends into a shallow courtyard, the winch on the left wall, and rocks climbing to the left wall's end (every gap needs Jump 2).
  board('crown_keep', 1);

  // 2. City streets: a plain battle in a back quarter of the city (no objective of its own). Low pitched roofs with pale stone edges
  // and ridges, narrow paved lanes, a small yard with a fountain, porches and crate stacks as the ways up, and timber lying about.
  board('crown_keep', 2);

  // 3. The inner ward, to the user's colour plan over their reference (siege_cities.js)
  board('crown_keep', 3);

  // 4. The throne hall (data/hall_maps.js)
  board('crown_keep', 4);

  // ======================= Gildhaven (draft) =======================
  // 1. The water gate: a stone wall across the town built of tiles, a two-hex gap closed by doors that stand on the hex edges (a thin screen, solid from
  // every side), a stone bridge over the moat, a tower beside the gate, stairs up the wall inside, and a thatched lean-to outside the west end
  // that climbs to within a jump of the wall top (the sneaky way up).
  board('river_cities', 1); // the attackers' bank is low, so it doesn't hide the moat

  // 2. Canal streets, FFT style (studied from design/map_inspiration.md): chunky blocks, one sloped roof each, a climb up the west bank
  // (thatched lean-to, then a tile-roofed house, with a stone chapel block behind), a solid timber store and a wharf on the east, a canal with one ford.
  board('river_cities', 2); // a canal, not a moat: a knee-deep ford, deep elsewhere

  // 3. The merchants' ward: a wide stone guildhall at the back on a raised terrace with a flight of steps up to it, a basin with a footbridge on
  // the east, a thatched-roof lean-to on the west to climb by, a lawn mound at the front. Terrace edges are drops you can jump.
  board('river_cities', 3);

  // 4. The counting hall (data/hall_maps.js)
  board('river_cities', 4);


  // ---- Vol'Dun, capital of the Ascendant Synod: a pale hill city of towers, brass and herb terraces (not volcanic: plains and hills) ----
  // 1. The pilgrims' gate: the city stands on a raised platform; the approach climbs two garden terraces to a forecourt under the wall. Stairs inside
  // climb to the wall top (winch for the gate there); outside, a thatched lean-to on the west and a timber barn on the east climb to within a jump of it.
  board('voldun', 1);

  // 2. The switchback lanes: a hillside street climbing five tiers; each tier has a block of houses with a gap at alternating ends, so the way up zigzags.
  board('voldun', 2);

  // 3. The Sunwheel cloister: an arcade ring round a garden courtyard (open north and south, stairs up to its flat roof), the Sunwheel chapel behind,
  // a bell tower beside it and pilgrims' lodgings across the way.
  board('voldun', 3);

  // 4. The orrery chamber (data/hall_maps.js)
  board('voldun', 4);


  // ======================= Outlaw's Rest (the Broken Banner's capital) =======================
  // A hidden forest camp round a hollow oak: log and canvas, torn red cloth, no stone anywhere. Real terrain (dirt and roots), not paving.
  // 1. The stockade: a plain one-hex log wall, 3 high, with the gate near the east end, a stream and ford below, timber stairs up the inside, and a rocky
  // bluff on the east (jump onto it, climb, cross the fallen log) that leads onto the wall top beside the winch (the sneaky way in).
  board('outlaws_rest', 1);

  // 2. The camp: a bowl in the forest with a fire at the bottom, a broken ring of wagons, tents, a thatched hut to climb, a longhouse on the west rim and
  // a dark-red cook deck; no streets, just trodden earth.
  board('outlaws_rest', 2);

  // 3. The hollow oak: a hexagonal trunk with a hexagonal timber deck round it, reached by plank stairs west and east; huts and tents on the ground below.
  board('outlaws_rest', 3);

  // 4. Inside the oak (data/hall_maps.js)
  board('outlaws_rest', 4);

  window.GAME_SIEGE_MAPS = NODES;
})();
