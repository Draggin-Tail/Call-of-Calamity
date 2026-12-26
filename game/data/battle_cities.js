/* Battle maps with buildings as leaning city boards (user, 2026-12-24; design/city_maps.md). Written with GAME_CITY (city_maps.js), like the
   settlements in city_places.js; loaded after battle_places.js and battle_wilds.js, whose maps of the same id these replace.
   q counts along the leaning row, y from the back (0) to the front, where the party starts. */
(function () {
  'use strict';
  const { city, looks: L, B, up, row, span, two } = window.GAME_CITY;
  const f = (g, fn, ...qs) => qs.forEach(q => fn(q)); // the same flight on several columns
  // a region's own materials (as the settlements have)
  const SNOW = { rthat: 'rsnow', rshin: 'rsnow', rtile: 'rslate' }, DARK = { ash: 'dash', rtile: 'rshin', rthat: 'rslate' };

  city('bandit_ford', { name: 'Bandit Ford', theme: 'plains', size: [12, 16], depth: (q, y) => q === 3 || q === 4 ? 1 : 2, // the bandits hold the bluff and its old watchtower; the ford is on the left, a plank bridge on the right
    ground: g => { g.fill(0, 11, 0, 5, 2); g.fill(6, 11, 0, 3, 4); g.fill(0, 11, 6, 6, 1); g.fill(0, 11, 7, 8, 'w'); g.fill(0, 11, 9, 15, 1); g.path(4, 4, 6, 15); g.path(0, 4, 4, 4); g.path(9, 9, 6, 11); g.path(4, 9, 11, 11);
      g.ramp(3, 3, 2.5, 'e', 3); g.ramp(4, 6, 1.5, 'n', 1); },
    bridges: [[9, 7, 1], [9, 8, 1]],
    blocks: [B('tower', 9, 11, 0, 1, 'flat', 7), ...up(8, 1, 4), B('heap', 9, 9, 4, 4, 'flat', 3), B('croft', 0, 2, 0, 2, 's', 4.5), ...up(3, 2, 2),
      B('cot', 0, 2, 10, 12, 's', 3.5), ...up(3, 12, 1), B('barn', 7, 10, 12, 14, 'n', 3, { m: 'rthat' }), B('heap', 6, 6, 12, 12, 'flat', 2)],
    props: [[6, 1, 'e'], [7, 0, 't'], [6, 0, 't'], [10, 0, 'f'], [11, 5, 't'], [1, 5, 'b'], [6, 6, 'r'], [2, 9, 'r'], [7, 9, 'r'], [11, 10, 't'], [1, 1, '#'], [1, 11, '#'], [0, 15, 't'], [11, 9, 'c'], [7, 5, 'b']],
    P: two(3, 6, 14), E: row(3, 6, 7, 8, 9, 10, 11).concat(row(2, 6, 7)) });

  city('tithe_raiders', { name: 'The Tithe Barn', theme: 'wheat', size: [12, 16], // the great barn behind its yard wall; a farm outside
    ground: g => { g.fill(0, 11, 0, 7, 2); g.path(5, 6, 3, 15); for (const q of [5, 6]) g.ramp(q, 10, .5, 'n', 3); },
    blocks: [B('barn', 3, 8, 0, 3, 's', 5, { low: 'ash', up: 'siding', m: 'rthat' }), ...up(9, 3, 2, 3), B('tower', 10, 11, 0, 1, 'flat', 6, { win: 'window', crenel: 0, m: 'deck', low: 'siding', beam: 1 }),
      B('wall', 0, 4, 7, 7, 'flat', 3, { crenel: 0 }), B('wall', 7, 11, 7, 7, 'flat', 3, { crenel: 0 }), ...up(3, 9, 0),
      B('cot', 8, 10, 10, 12, 's', 2.5), ...up(7, 12, 0)],
    props: [[9, 0, 'H'], [0, 0, 't'], [1, 1, 'H'], [2, 0, 'H'], [1, 4, 'c'], [10, 4, 'c'], [9, 6, 'V'], [2, 6, 'H'], [7, 5, 'f'], [0, 10, 't'], [1, 12, 't'], [2, 14, 'b'], [11, 14, 't'], [9, 11, '#'], [4, 12, 'c'], [11, 9, 'H']],
    P: two(3, 6, 14), E: row(4, 2, 3, 4, 5, 6, 7, 8).concat([[2, 3]]) });

  city('heartwood_poachers', { name: 'Heartwood Poachers', theme: 'deepwood', size: [12, 16], depth: 1, // the lodge on its shelf, a hunting stand, a stream with a log across it
    ground: g => { g.fill(0, 11, 0, 4, 3); g.fill(0, 11, 5, 15, 1); g.fill(0, 11, 9, 9, 'w'); g.path(5, 5, 3, 15); g.path(2, 5, 3, 3); g.ramp(5, 7, 1.5, 'n', 3); g.ramp(6, 7, 1.5, 'n', 3); },
    bridges: [[5, 9, 1], [10, 9, 1]],
    blocks: [B('barn', 4, 8, 0, 2, 'gable', 5.5, { low: 'logs', m: 'rthat', win: 'window' }), ...up(3, 2, 3), B('logs', 9, 10, 5, 6, 'flat', 4, { low: 'bark' }), B('barn', 1, 3, 5, 7, 'n', 3.5)],
    props: [[11, 5, 't'], [11, 6, 'b'], [0, 0, 'T'], [1, 1, 't'], [10, 0, 'T'], [11, 2, 't'], [0, 4, 'b'], [10, 5, 'n'], [7, 6, 'e'], [8, 8, 'f'], [2, 8, 'r'], [7, 10, 'r'], [0, 11, 't'], [2, 12, 'T'], [8, 12, 't'], [10, 13, 'T'], [0, 14, 't'], [11, 11, 't'], [7, 1, '#'], [4, 8, 'x'], [11, 7, 'Q']],
    P: two(4, 7, 14), E: row(3, 1, 2, 3, 4, 5, 6, 7, 8) });

  city('thornfield_camp', { name: 'Thornfield Raider Camp', theme: 'wheat', size: [12, 14], // log walls on a rise: the gate, or the woodpile somebody left against the outside
    ground: g => { g.fill(0, 11, 0, 6, 2); g.path(4, 6, 3, 13); for (const q of [4, 5, 6]) g.ramp(q, 9, .5, 'n', 3); g.stairs(3, 5, 2.5, 'w', 3); g.stairs(8, 5, 2.5, 'e', 3); },
    blocks: [B('logs', 0, 3, 6, 6, 'flat', 4), B('logs', 7, 11, 6, 6, 'flat', 4), B('logs', 11, 11, 2, 5, 'flat', 4), B('logs', 10, 11, 0, 1, 'flat', 5), ...up(9, 1, 2),
      B('barn', 0, 3, 0, 2, 's', 4.5, { low: 'logs', m: 'rthat' }), ...up(4, 2, 2), ...up(9, 9, 0, 3)],
    props: [[1, 4, 'e'], [9, 3, 'e'], [6, 2, 'f'], [3, 4, 'n'], [7, 5, 'n'], [8, 0, 't'], [10, 4, 'c'], [11, 0, 'n'], [1, 9, 't'], [2, 11, 'c'], [0, 12, 't'], [10, 11, 't'], [11, 9, 'b'], [8, 11, 'H']],
    P: two(3, 6, 12), E: row(1, 5, 6, 7, 8).concat(row(2, 5, 7, 8), [[6, 0]]),
    zones: { enemy_camp: [[5, 3], [6, 3], [7, 3], [5, 4], [6, 4], [7, 4]] } });

  city('marches_defence', { name: 'Raiders at the Marches', theme: 'plains', size: [12, 14], // the border wall: both sides race for the open gate
    ground: g => { g.fill(0, 11, 0, 13, 1); g.path(5, 6, 0, 13); g.pave(5, 6, 5, 8); g.stairs(3, 8, 1.5, 'w', 4, 4); g.stairs(8, 8, 1.5, 'e', 4, 4); },
    blocks: [B('wall', 0, 3, 6, 7, 'flat', 4), B('tower', 4, 4, 6, 7, 'flat', 5, { win: 0 }), B('tower', 7, 7, 6, 7, 'flat', 5, { win: 0 }), B('wall', 8, 11, 6, 7, 'flat', 4),
      B('heap', 2, 2, 4, 4, 'flat', 2), B('heap', 2, 2, 5, 5, 'flat', 3), B('heap', 9, 9, 4, 4, 'flat', 2), B('heap', 9, 9, 5, 5, 'flat', 3),
      B('house', 0, 2, 10, 12, 's', 3.5, { up: 0 }), ...up(3, 12, 1), B('barn', 8, 10, 10, 12, 'gable', 3.5), ...up(11, 12, 1)],
    props: [[0, 0, 't'], [0, 3, 't'], [10, 1, 't'], [11, 3, 't'], [7, 3, 'b'], [3, 3, 'b'], [8, 0, 'e'], [3, 10, 'V'], [4, 9, 'f'], [7, 9, 'f'], [1, 11, '#'], [0, 5, 'b'], [11, 5, 't']],
    P: row(12, 5, 6, 7).concat(row(13, 4, 5, 6, 7, 8)), E: two(3, 6, 0),
    zones: { centre: [[5, 6], [6, 6], [5, 7], [6, 7]] } });

  city('greatwood', { name: 'The Greatwood', theme: 'forest', size: [13, 16], // a sunken old road under the great trees, two bridges over it; platforms round two trunks, an inn in the clearing
    ground: g => { g.fill(0, 12, 0, 15, 2); g.fill(0, 12, 7, 8, 0); g.path(0, 12, 7, 8); g.path(3, 3, 3, 13); g.path(9, 9, 3, 10); g.ramp(6, 6, .5, 'n', 3); g.ramp(6, 9, .5, 's', 3); g.ramp(1, 9, .5, 's', 3); g.ramp(11, 6, .5, 'n', 3); },
    bridges: [[3, 7, 2], [3, 8, 2], [9, 7, 2], [9, 8, 2]],
    blocks: [B('logs', 1, 2, 1, 2, 'flat', 5, { low: 'bark' }), ...up(3, 2, 2), B('logs', 9, 10, 0, 1, 'flat', 5, { low: 'bark' }), ...up(8, 1, 2),
      B('inn', 8, 11, 11, 13, 's', 5), ...up(7, 13, 2, 3)],
    props: [[1, 1, 'T'], [10, 0, 'T'], [5, 1, 't'], [6, 0, 'T'], [12, 2, 't'], [12, 5, 'T'], [0, 3, 'T'], [12, 6, 't'], [0, 8, 'R'], [11, 7, 'M'], [5, 8, 'M'], [0, 12, 'T'], [2, 13, 't'], [0, 14, 't'], [5, 10, 'M'], [9, 12, '#'], [12, 10, 't'], [11, 15, 'c'], [7, 4, 'b']],
    P: two(3, 6, 14), E: row(3, 3, 4, 5, 7, 8, 9, 10, 11) });

  city('elk_meadow', { name: 'Elk Meadow', theme: 'highland', size: [12, 16], // crofts above a long meadow, a stone fold and hay
    ground: g => { g.fill(0, 11, 0, 5, 3); g.fill(0, 11, 6, 15, 1); g.path(5, 5, 3, 15); g.path(1, 10, 4, 4); for (const q of [4, 5, 9, 10, 11]) g.ramp(q, 8, 1.5, 'n', 3); },
    blocks: [B('croft', 2, 4, 0, 2, 'gable', 5.5), ...up(5, 2, 3), B('barn', 8, 11, 0, 2, 's', 5.5, { low: 'ash' }), ...up(7, 2, 3), B('croft', 0, 2, 6, 8, 'n', 3.5), B('barn', 6, 8, 6, 8, 'n', 3.5, { m: 'rthat' })],
    props: [[1, 0, 't'], [7, 0, 'b'], [0, 0, 't'], [1, 1, 't'], [6, 0, 't'], [3, 1, '#'], [1, 7, '#'], [0, 5, 'H'], [11, 4, 'H'], [8, 11, 'B'], [9, 11, 'B'], [10, 11, 'B'], [11, 12, 'H'], [1, 11, 'H'], [2, 13, 't'], [0, 14, 'b'], [10, 14, 't'], [7, 10, 'c'], [3, 9, 'b']],
    P: two(4, 7, 14), E: row(3, 1, 2, 3, 4, 5, 6, 7, 8) });

  city('cooling_fields', { name: 'The Cooling Fields', theme: 'volcanic', size: [12, 16], swap: DARK, // farms on cooled rock; two necks of stone cross the lava
    ground: g => { g.fill(0, 11, 0, 4, 3); g.fill(0, 11, 5, 15, 1); g.fill(0, 11, 8, 9, 'l'); g.fill(3, 4, 8, 9, 1); g.fill(9, 9, 8, 9, 1); g.path(3, 3, 7, 15); g.path(3, 9, 7, 7); g.path(9, 9, 7, 11); g.ramp(6, 7, 1.5, 'n', 3); g.ramp(5, 7, 1.5, 'n', 3); },
    blocks: [B('barn', 7, 10, 0, 2, 's', 5.5), ...up(6, 2, 3), B('croft', 1, 3, 0, 2, 'gable', 5.5), ...up(4, 2, 3), B('barn', 9, 11, 5, 6, 'n', 3.5), B('croft', 0, 2, 11, 13, 's', 3.5), ...up(3, 13, 1), B('store', 8, 10, 12, 14, 's', 3.5), ...up(7, 14, 1)],
    props: [[6, 0, 'b'], [0, 7, 'b'], [0, 0, 'v'], [11, 0, 'b'], [2, 1, '#'], [1, 12, '#'], [0, 6, 'v'], [2, 5, 'H'], [1, 7, 'b'], [11, 10, 'v'], [6, 11, 'b'], [5, 0, 'x'], [0, 15, 'b'], [11, 15, 'H'], [7, 6, 'c'], [6, 13, 'e']],
    P: two(3, 6, 14), E: row(3, 1, 2, 3, 4, 5, 6, 7, 8) });

  const planks = (q0, q1, y0, y1, h) => { const o = []; for (let y = y0; y <= y1; y++) for (let q = q0; q <= q1; q++) o.push([q, y, h]); return o; };
  city('saltmere', { name: 'The Saltmere', theme: 'salt', size: [13, 16], depth: 1, // the salt works: sheds on piles and boardwalks over knee-deep brine
    ground: g => { g.fill(0, 12, 0, 3, 2); g.fill(0, 12, 4, 12, 'w'); g.fill(0, 12, 13, 15, 1); g.pave(0, 12, 3, 3); },
    bridges: [...planks(5, 6, 4, 4, 1.5), ...planks(5, 6, 5, 12, 1), ...planks(0, 4, 8, 8, 1), ...planks(7, 11, 8, 8, 1), ...planks(10, 11, 9, 12, 1), ...planks(10, 11, 5, 7, 1)],
    blocks: [B('store', 1, 4, 0, 2, 's', 4.5), ...up(5, 2, 2), B('barn', 8, 11, 0, 2, 's', 4.5), ...up(7, 2, 2), B('barn', 1, 3, 5, 7, 's', 2.5), ...up(4, 7, 0), B('store', 7, 9, 9, 11, 'gable', 2.5, { win: 0 }), B('heap', 9, 9, 12, 12, 'flat', 2), B('shed', 0, 1, 9, 9, 'flat', 2)],
    props: [[0, 0, 'b'], [7, 0, 'b'], [6, 0, 'd'], [12, 0, 'b'], [0, 1, 'b'], [2, 1, '#'], [11, 5, 'V'], [0, 8, 'V'], [11, 12, 'c'], [1, 13, 'b'], [0, 15, 'd'], [12, 14, 'c'], [6, 9, 'L'], [8, 5, 'r'], [3, 11, 'r'], [9, 14, 'V']],
    P: two(4, 7, 14), E: row(3, 1, 2, 3, 4, 5, 6, 7, 8) });

  city('vane_smugglers', { name: 'Port Vane Smugglers', theme: 'salt', size: [14, 16], cut: [5, 0], depth: 3, // the wharf down the left, warehouses behind it, the town street above on the right
    ground: g => { g.fill(0, 13, 0, 15, 1); g.fill(9, 13, 0, 9, 3); g.fill(0, 2, 0, 15, 'w'); g.pave(3, 13, 0, 15); g.stairs(13, 12, 1.5, 'n', 3); g.stairs(8, 3, 1.5, 'e', 3); },
    bridges: [...planks(0, 2, 3, 3, 1), ...planks(0, 2, 10, 10, 1), [0, 11, 1], [0, 9, 1]],
    blocks: [B('store', 5, 8, 4, 7, 's', 3.5, { low: 'brick', up: 0 }), B('barn', 5, 7, 0, 2, 's', 3.5), ...up(8, 2, 1), B('house', 11, 13, 0, 2, 's', 5.5, { up: 0 }), ...up(10, 2, 3), B('slate', 11, 13, 5, 7, 'gable', 5.5), ...up(10, 7, 3),
      B('inn', 10, 12, 11, 13, 's', 3.5, { up: 0 }), ...up(9, 13, 1)],
    props: [[8, 0, 'V'], [3, 0, 'V'], [4, 0, 'c'], [3, 7, 'c'], [4, 10, 'V'], [3, 12, 'L'], [7, 9, 'c'], [3, 5, 'L'], [6, 11, '4'], [12, 1, '#'], [12, 6, '#'], [6, 5, '#'], [11, 12, '#'], [0, 10, 'V'], [9, 9, 'L'], [13, 15, 'b'], [3, 15, 'V'], [12, 9, 'V'], [8, 10, '1']],
    P: two(5, 8, 14), E: [1, 2, 3, 4].flatMap(y => row(y, 3, 4)) });

  city('road_plains_a', { name: 'Crossroads Field', theme: 'plains', size: [12, 16], // two roads, a farm on each side and the walls of an old chapel
    ground: g => { g.fill(0, 11, 0, 5, 2); g.fill(0, 11, 6, 15, 1); g.path(5, 6, 0, 15); g.path(0, 11, 10, 10); for (const q of [5, 6]) g.ramp(q, 6, 1.5, 'n', 1); },
    blocks: [B('cot', 0, 3, 0, 2, 's', 4.5), ...up(4, 2, 2), B('barn', 8, 10, 1, 3, 'gable', 4.5), ...up(7, 3, 2), B('barn', 0, 2, 6, 8, 's', 3.5, { m: 'rthat' }), ...up(3, 8, 1),
      B('wall', 8, 11, 6, 6, 'flat', 3, { crenel: 0 }), B('wall', 11, 11, 7, 8, 'flat', 3, { crenel: 0 }), B('heap', 8, 8, 7, 7, 'flat', 2)],
    props: [[1, 1, '#'], [11, 0, 't'], [9, 8, 'S'], [10, 8, 'g'], [7, 11, '('], [1, 12, 't'], [0, 13, 't'], [10, 12, 't'], [9, 14, 'b'], [8, 11, 'c'], [2, 11, 'H'], [0, 4, 'H'], [11, 4, 't'], [11, 13, 't']],
    P: two(3, 6, 14), E: row(3, 0, 1, 2, 3, 4, 5, 6).concat([[6, 2]]), pool: 'plains' });

  city('road_plains_b', { name: 'Farm Track', theme: 'wheat', size: [12, 16], cut: [3, 5], // the big barn on its rise, the farm against the bank, an orchard in rows below
    ground: g => { g.fill(0, 11, 0, 5, 3); g.fill(0, 11, 6, 10, 1); g.path(0, 11, 9, 9); g.path(3, 4, 3, 9); g.path(5, 5, 9, 15); for (const q of [3, 4]) g.stairs(q, 8, 1.5, 'n', 3); g.ramp(5, 11, .5, 'n', 1); g.ramp(11, 8, 1.5, 'n', 3); },
    blocks: [B('barn', 1, 6, 0, 2, 's', 5.5, { low: 'ash', up: 'siding' }), ...up(7, 2, 3), B('cot', 6, 9, 6, 8, 'n', 3.5), B('barn', 0, 2, 6, 8, 'n', 3.5, { m: 'rthat' })],
    props: [[9, 0, 't'], [11, 1, 't'], [9, 3, 'c'], [0, 0, 'H'], [7, 7, '#'], [1, 12, 't'], [1, 14, 't'], [3, 12, 't'], [8, 12, 't'], [8, 14, 't'], [10, 12, 't'], [10, 14, 't'], [5, 10, '('], [10, 9, 'H'], [0, 10, 'H']],
    P: row(14, 3, 4, 5, 6).concat(row(15, 3, 4, 5, 6)), E: row(3, 1, 2, 3, 4, 5, 6, 7, 8), pool: 'plains' });

  city('road_river_b', { name: 'Mill Race', theme: 'plains', size: [13, 16], depth: (q, y) => q < 3 && y < 8 ? 3 : 2, // the pond, the race running out of it past the mill, and the miller's house on the hill
    ground: g => { g.fill(0, 12, 0, 15, 1); g.fill(7, 12, 0, 5, 3); g.fill(0, 3, 2, 7, 'w'); g.fill(3, 3, 8, 15, 'w'); g.path(5, 6, 9, 15); g.path(0, 12, 10, 10); g.path(7, 7, 3, 9); g.path(6, 12, 4, 4); g.ramp(12, 8, 1.5, 'n', 3); },
    bridges: [[3, 10, 1], [3, 14, 1]],
    blocks: [B('store', 4, 5, 5, 7, 's', 3.5, { low: 'ash', up: 0 }), ...up(6, 8, 1), B('house', 9, 12, 0, 2, 's', 5.5, { up: 0 }), ...up(8, 2, 3), B('barn', 8, 10, 6, 8, 'n', 3.5),
      B('cot', 9, 11, 11, 13, 'gable', 3.5), ...up(8, 13, 1), B('shed', 0, 1, 11, 12, 'flat', 2)],
    props: [[4, 9, 'q'], [0, 0, 't'], [2, 0, 't'], [5, 0, 't'], [4, 2, 'r'], [0, 9, 't'], [1, 14, 't'], [2, 12, 'r'], [10, 1, '#'], [10, 12, '#'], [12, 12, 't'], [11, 15, 'c'], [4, 6, '#'], [11, 9, 'V']],
    P: two(4, 7, 14), E: row(3, 7, 8, 9, 10, 11).concat(row(5, 8, 9, 10)), pool: 'riverbank' });

  city('warbanner_hill', { name: 'Warbanner Hill', theme: 'stone', size: [13, 16], // the war camp: a walled hilltop, its hall, the broad stair to the gate
    ground: g => { g.fill(0, 12, 0, 8, 3); g.fill(0, 12, 9, 15, 1); g.pave(4, 8, 3, 8); for (const q of [5, 6, 7]) g.stairs(q, 11, 1.5, 'n', 3); g.stairs(3, 7, 3.5, 'w', 3); g.stairs(9, 7, 3.5, 'e', 3); },
    blocks: [B('wall', 0, 3, 8, 8, 'flat', 5), B('tower', 4, 4, 8, 8, 'flat', 6, { win: 0 }), B('tower', 8, 8, 8, 8, 'flat', 6, { win: 0 }), B('wall', 9, 12, 8, 8, 'flat', 5), B('wall', 12, 12, 1, 7, 'flat', 5),
      B('hall', 3, 8, 0, 2, 's', 6), ...up(9, 2, 3, 3), ...up(2, 11, 1, 3)],
    props: [[1, 1, 'e'], [0, 3, 'e'], [10, 2, 'e'], [1, 5, 'c'], [6, 5, 'f'], [11, 4, 'c'], [4, 9, 'n'], [8, 9, 'n'], [4, 1, '#'], [7, 1, '#'], [0, 10, 'b'], [10, 11, 'b'], [11, 13, 'd'], [1, 13, 'd'], [9, 13, 'n'], [12, 10, 'b'], [2, 0, 'n']],
    P: two(4, 7, 14), E: row(3, 2, 3, 4, 5, 6, 7, 8, 9) });

  city('long_stair', { name: 'The Long Stair', theme: 'ruins', size: [8, 18], // long and narrow: the temple stair. The upper middle flight has fallen, so the climb splits to the wings
    ground: g => { g.fill(0, 7, 0, 4, 5); g.fill(0, 7, 5, 10, 3); g.fill(0, 7, 11, 17, 1); g.pave(0, 7, 0, 17); for (const q of [2, 3, 4, 5]) g.stairs(q, 13, 1.5, 'n', 3); for (const q of [1, 6]) g.stairs(q, 7, 3.5, 'n', 3); },
    blocks: [B('chapel', 2, 5, 0, 1, 'flat', 8, { m: 'ash', at: .4 }), B('wall', 1, 1, 1, 1, 'flat', 6, { crenel: 0 }), B('wall', 1, 1, 0, 0, 'flat', 7, { crenel: 0 }),
      B('wall', 0, 0, 5, 7, 'flat', 5), B('wall', 7, 7, 5, 7, 'flat', 5), B('wall', 0, 1, 11, 13, 'flat', 3), B('wall', 6, 7, 11, 13, 'flat', 3)],
    props: [[0, 0, 'p'], [7, 0, 'z'], [6, 1, 'p'], [2, 5, 'p'], [5, 5, 'z'], [3, 5, 'b'], [4, 6, 'p'], [3, 9, 'f'], [0, 9, 'z'], [7, 9, 'z'], [0, 12, 'z'], [7, 12, 'p'], [1, 14, 'z'], [6, 14, 'z'], [0, 16, 'b'], [7, 16, 'p']],
    P: two(2, 5, 15), E: span(3, 0, 7) });

  city('bone_bridge', { name: 'Bone Bridge', theme: 'fen', size: [12, 16], cut: [3, 4], depth: (q, y) => q === 0 || q === 1 ? 1 : 3, // the humped bone bridge between its two gate towers; the reed ford far to the left
    ground: g => { g.fill(0, 11, 0, 15, 1); g.fill(0, 11, 5, 10, 'w'); g.path(5, 5, 0, 4); g.path(5, 5, 11, 15); },
    bone: [[5, 4, 1.5], [5, 5, 2], [5, 6, 2.5], [5, 7, 2.75], [5, 8, 2.75], [5, 9, 2.5], [5, 10, 2], [5, 11, 1.5]],
    blocks: [B('tower', 6, 7, 3, 4, 'flat', 4, { win: 0 }), ...up(8, 4, 1), B('tower', 3, 4, 11, 12, 'flat', 4, { win: 0 }), ...up(2, 12, 1), B('croft', 8, 10, 12, 14, 's', 3.5, { win: 0 }), ...up(7, 14, 1), B('barn', 1, 3, 0, 2, 's', 3.5), ...up(4, 2, 1)],
    props: [[0, 0, 't'], [10, 0, 'd'], [11, 2, 'd'], [9, 1, 'x'], [0, 3, 'x'], [2, 4, 'r'], [10, 4, 'r'], [1, 11, 'r'], [8, 11, 'r'], [11, 13, 'd'], [11, 14, 'x'], [0, 14, 'x'], [1, 13, 'd'], [11, 15, 'x'], [7, 1, 'M']],
    P: two(3, 6, 14), E: row(3, 1, 2, 3, 4).concat(row(2, 5, 6, 7, 9)) });

  city('signal_tower', { name: 'Signal Tower', theme: 'stone', size: [12, 16], // the beacon tower on its crag, with one path up the front and one along the side
    ground: g => { g.fill(0, 11, 0, 15, 1); g.fill(5, 11, 0, 5, 4); g.ramp(9, 10, 1.5, 'n', 5); g.ramp(8, 10, 1.5, 'n', 5); g.ramp(0, 4, 1.5, 'e', 5); g.path(8, 9, 11, 12); g.path(5, 8, 12, 15); },
    blocks: [B('chapel', 6, 8, 0, 2, 's', 6.5, { door: 'arch_door' }), ...up(5, 2, 4), B('tower', 9, 11, 0, 2, 'flat', 8), B('wall', 0, 3, 9, 9, 'flat', 3), ...up(4, 10, 1, 1), B('croft', 0, 2, 11, 13, 's', 3.5, { win: 0 }), ...up(3, 13, 1)],
    props: [[5, 0, 'b'], [10, 1, 'I'], [7, 1, '#'], [0, 0, 'd'], [2, 2, 'b'], [4, 1, 'b'], [6, 7, 'b'], [2, 7, 'd'], [5, 9, 'b'], [11, 8, 'd'], [11, 12, 'b'], [10, 14, 'd'], [0, 15, 'b'], [11, 5, 'b'], [6, 5, 'c']],
    P: two(4, 7, 14), E: row(3, 5, 6, 7, 8, 9, 10, 11).concat([[10, 4]]) });

  city('river_watch', { name: 'River Watch Standoff', theme: 'snow', size: [12, 16], cut: [4, 5], swap: SNOW, near: true, depth: (q, y) => y === 4 || y === 11 ? 2 : 3, // the watch-house on its island: the party holds it, foes come from both banks
    ground: g => { g.fill(0, 11, 0, 3, 1); g.fill(0, 11, 4, 11, 'w'); g.fill(2, 9, 6, 9, 2); g.fill(0, 11, 12, 15, 1); g.pave(2, 9, 6, 9); g.path(7, 7, 0, 3); g.path(4, 4, 12, 15); },
    bridges: [[7, 4, 1.25], [7, 5, 1.75], [4, 10, 1.75], [4, 11, 1.25]],
    blocks: [B('tower', 2, 3, 6, 7, 'flat', 5), ...up(4, 7, 2), B('barn', 0, 2, 0, 2, 's', 3.5), ...up(3, 2, 1), B('croft', 8, 10, 12, 14, 'n', 3), B('heap', 7, 7, 12, 12, 'flat', 2)],
    props: [[11, 0, 't'], [2, 6, 'f'], [9, 6, 'V'], [2, 9, 'c'], [5, 0, 't'], [10, 0, 't'], [11, 1, 't'], [9, 2, 'b'], [0, 12, 't'], [1, 14, 't'], [6, 13, 'b'], [11, 12, 't'], [2, 15, 'd'], [9, 13, '#'], [1, 1, '#'], [11, 3, 'd'], [9, 9, 'L']],
    P: row(7, 6, 7, 8, 9).concat(row(8, 6, 7, 8, 9)), E: row(1, 4, 5, 6, 7).concat(row(14, 3, 4, 5, 6)) });

  // Millford, the showcase village: the chapel on its walled yard, cottages on the lower bank, two quays with a bridge between them and a ford by the mill
  city('showcase_millford', { name: 'Millford (showcase)', theme: 'plains', size: [14, 18], cut: [2, 3], depth: (q, y) => q >= 11 ? 1 : 3,
    ground: g => { g.fill(0, 7, 0, 4, 3); g.fill(8, 13, 0, 4, 2); g.fill(0, 13, 5, 7, 1); g.fill(0, 13, 8, 10, 'w'); g.fill(0, 13, 11, 17, 1); g.pave(0, 13, 7, 7); g.pave(0, 13, 11, 11); g.pave(3, 7, 3, 3); g.path(6, 7, 12, 17); g.path(11, 11, 3, 6);
      for (const q of [4, 5]) g.stairs(q, 6, 1.5, 'n', 3); g.stairs(11, 5, 1.5, 'n', 1); },
    bridges: [6, 7].flatMap(q => [8, 9, 10].map(y => [q, y, 1])),
    blocks: [B('chapel', 2, 5, 0, 2, 's', 6), ...up(6, 3, 3, 2), B('tower', 0, 1, 0, 1, 'flat', 9), B('cot', 8, 10, 0, 2, 's', 4), ...up(11, 2, 2, 1), B('house', 1, 4, 13, 15, 'n', 3.5), ...up(5, 15, 1), B('barn', 9, 12, 13, 15, 'n', 3.5, { low: 'ash', up: 'siding' }), ...up(8, 15, 1)],
    shut: [[0, 0], [1, 0], [0, 1], [1, 1]],
    props: [[3, 1, '#'], [9, 1, '#'], [2, 14, '#'], [0, 3, 't'], [0, 5, 't'], [2, 5, '3'], [9, 6, 'b'], [13, 4, 't'], [9, 7, 'L'], [3, 11, 'L'], [10, 11, 'c'], [1, 12, 't'], [13, 12, 't'], [0, 7, 'V'], [13, 7, 'r'], [13, 11, 'r']],
    P: two(5, 8, 16), E: row(3, 8, 9, 10, 11, 12).concat(row(4, 8, 9, 10)) });
})();
