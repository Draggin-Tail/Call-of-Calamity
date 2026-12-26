/* Settlements as leaning city boards (user, 2026-12-24; design/city_maps.md): the maps for fights at hamlets, villages, towns, markets and road
   stops. C.mapFor (campaign.js) sends a fight there to one of them, in the colours of its region (pl_<id>_<pool>).
   Written with GAME_CITY (city_maps.js). q counts along the leaning row, y from the back (0) to the front, where the party starts.
   On most maps a house stands against the terrace behind it, so its roof is a step from the upper street and a storey or two above the lower one. */
(function () {
  'use strict';
  const { city } = window.GAME_CITY, M = window.GAME_DATA.maps;
  // looks: walls, roof, windows and doors (game/city.js)
  const L = {
    cot: { low: 'plas', m: 'rthat', beam: 1, win: 'window', door: 'door', at: .5 },
    croft: { low: 'ash', m: 'rthat', win: 'window', door: 'door', at: .4 },
    barn: { low: 'siding', m: 'rshin', beam: 1, door: 'arch_door', at: .5 },
    house: { low: 'ash', up: 'plas', m: 'rtile', beam: 1, win: 'shutters', door: 'arch_door', at: .4 },
    brick: { low: 'brick', up: 'plas', m: 'rtile', beam: 1, win: 'window', door: 'arch_door', at: .6, awn: '#8e2a26' },
    slate: { low: 'ash', m: 'rslate', win: 'arch_window', door: 'arch_door', at: .5 },
    shop: { low: 'brick', up: 'plas', m: 'rshin', beam: 1, win: 'window', door: 'door', at: .5, awn: '#2f5d8a', sign: 1 },
    inn: { low: 'ash', up: 'plas', m: 'rshin', beam: 1, win: 'shutters', door: 'arch_door', at: .45, sign: 1 },
    store: { low: 'siding', m: 'rslate', beam: 1, win: 'window', door: 'arch_door', at: .5 },
    hall: { low: 'ash', up: 'plas', m: 'rtile', beam: 1, win: 'arch_window', door: 'arch_door', at: .5, cloth: '#7d2b2b' },
    chapel: { low: 'ash', m: 'rslate', win: 'arch_window', door: 'arch_door', at: .5 },
    tower: { low: 'ash', m: 'ash', win: 'arch_window', crenel: 1 },
    wall: { low: 'ash', m: 'ash', crenel: 1 },
    logs: { low: 'logs', m: 'deck' },
    shed: { low: 'siding', m: 'rshin' },
  };
  // one hex to climb on: levels of stone, logs and boards with crates and barrels on top (heap in game/city.js)
  L.heap = { heap: 1, low: 'siding', m: 'deck' };
  const B = (look, q0, q1, y0, y1, kind, h, more) => Object.assign({ x: [q0, q1], y: [y0, y1], roof: [kind, h] }, L[look], more);
  // heaps going up the board, a level each: the way onto a roof beside them. base: the ground they stand on
  const up = (q, y, base, n = 2) => Array.from({ length: n }, (_, i) => B('heap', q, q, y - i, y - i, 'flat', base + 1 + i));
  const row = (y, ...qs) => qs.map(q => [q, y]), span = (y, a, b) => { const o = []; for (let q = a; q <= b; q++) o.push([q, y]); return o; };
  const two = (a, b, y) => span(y, a, b).concat(span(y + 1, a, b));

  const LOOKS = ['low', 'up', 'm'], recloth = (blocks, swap) => blocks.map(b => Object.assign({}, b, Object.fromEntries(LOOKS.filter(k => swap[b[k]]).map(k => [k, swap[b[k]]]))));
  Object.assign(window.GAME_CITY, { looks: L, B, up, row, span, two, recloth }); // battle_cities.js builds with these

  // ---------------- hamlets
  city('pl_hamlet_a', { name: 'Well Green', place: 'hamlet', size: [12, 16], // the green with its well, a farm above it, open ground below
    ground: g => { g.fill(0, 11, 0, 4, 3); g.fill(0, 11, 5, 9, 1); g.path(5, 6, 0, 15); g.ramp(5, 10, .5, 'n', 1); g.ramp(6, 10, .5, 'n', 1); g.ramp(5, 7, 1.5, 'n', 3); g.ramp(6, 7, 1.5, 'n', 3); },
    blocks: [B('cot', 0, 3, 0, 2, 's', 5.5), ...up(4, 2, 3), B('barn', 8, 11, 0, 2, 's', 5.5), ...up(7, 2, 3),
      B('cot', 0, 2, 5, 7, 'n', 3.5, { low: 'ash' }), B('croft', 9, 11, 5, 7, 'n', 3.5), B('barn', 9, 11, 11, 13, 's', 2.5, { m: 'rthat' }), ...up(8, 13, 0)],
    props: [[4, 8, '1'], [0, 11, 't'], [2, 12, 't'], [0, 14, 'b'], [8, 9, 'c'], [11, 9, 'H'], [11, 4, 't'], [0, 4, 'H'], [1, 0, '#'], [10, 6, '#']],
    P: two(3, 6, 14), E: row(3, 1, 2, 3, 4, 7, 8, 9, 10) });

  city('pl_hamlet_b', { name: 'Hillside Crofts', place: 'hamlet', size: [12, 16], // four field terraces with a path winding up them
    ground: g => { g.fill(0, 11, 0, 3, 5); g.fill(0, 11, 4, 7, 3); g.fill(0, 11, 8, 11, 1);
      g.path(8, 8, 11, 15); g.path(1, 8, 11, 11); g.path(1, 1, 7, 11); g.path(1, 11, 7, 7); g.path(11, 11, 3, 7); g.path(2, 11, 3, 3);
      g.ramp(8, 12, .5, 'n', 1); g.ramp(1, 10, 1.5, 'n', 3); g.ramp(11, 6, 3.5, 'n', 3); },
    blocks: [B('barn', 6, 10, 0, 2, 's', 7.5), ...up(5, 2, 5), B('croft', 2, 4, 4, 6, 'n', 5.5), ...up(5, 6, 3), B('cot', 5, 8, 8, 10, 'n', 3.5), ...up(9, 10, 1), B('croft', 0, 2, 13, 15, 's', 2.5, { win: 0 }), ...up(3, 15, 0)],
    props: [[1, 1, 't'], [3, 0, 't'], [8, 5, 't'], [9, 4, 'H'], [0, 4, 'b'], [3, 9, 'H'], [11, 9, 't'], [11, 13, 't'], [11, 14, 'b'], [6, 8, '#'], [3, 5, '#'], [0, 0, 'b']],
    P: span(15, 4, 11), E: row(3, 1, 2, 3, 4, 5, 6, 7, 8) });

  city('pl_hamlet_c', { name: 'Millstream', place: 'hamlet', size: [13, 14], depth: 1, // the stream runs down the board; the mill stands on the far bank
    ground: g => { g.fill(0, 12, 0, 13, 1); g.fill(8, 12, 0, 4, 3); g.fill(5, 6, 0, 13, 'w'); g.path(0, 12, 10, 10); g.path(12, 12, 4, 10); g.path(7, 12, 4, 4); g.ramp(12, 7, 1.5, 'n', 3); },
    bridges: [[5, 10, 1.25], [6, 10, 1.25], [5, 4, 1.25], [6, 4, 1.25]],
    blocks: [B('barn', 7, 9, 6, 8, 's', 3.5, { low: 'ash', m: 'rshin', win: 'window' }), ...up(10, 8, 1), B('cot', 0, 2, 1, 3, 'gable', 3.5), ...up(3, 3, 1), B('croft', 9, 12, 0, 2, 's', 5.5), ...up(8, 2, 3),
      B('heap', 8, 8, 5, 5, 'flat', 2), B('cot', 9, 11, 11, 13, 'gable', 3.5, { low: 'ash' }), ...up(8, 13, 1), B('croft', 1, 3, 6, 8, 's', 3.5, { win: 0 }), ...up(0, 8, 1)],
    props: [[8, 0, 't'], [0, 6, 'H'], [7, 12, 'r'], [4, 6, 'r'], [7, 1, 't'], [0, 5, 't'], [4, 0, 't'], [12, 13, 't'], [10, 1, '#'], [1, 2, '#'], [12, 9, 'H'], [11, 5, 'c']],
    P: two(0, 3, 12), E: row(3, 8, 9, 10, 11, 12).concat(row(4, 8, 9, 10)) });

  city('pl_hamlet_d', { name: 'Fenced Steading', place: 'hamlet', size: [12, 16], // a walled farm on its mound: log walls to walk on, a gate, a longhouse
    ground: g => { g.fill(0, 11, 0, 9, 1); g.path(5, 6, 3, 15); g.ramp(5, 9, .5, 'n', 1); g.ramp(6, 9, .5, 'n', 1); g.stairs(3, 8, 1.5, 'w', 2, 3); g.stairs(9, 8, 1.5, 'e', 2, 3); },
    blocks: [B('logs', 0, 4, 9, 9, 'flat', 3), B('logs', 7, 11, 9, 9, 'flat', 3), B('logs', 0, 0, 1, 8, 'flat', 3), B('logs', 11, 11, 1, 8, 'flat', 3),
      B('inn', 3, 8, 0, 2, 's', 3.5, { sign: 0, up: 0, low: 'siding', m: 'rthat' }), ...up(9, 2, 1), B('cot', 7, 9, 4, 6, 'gable', 3.5), ...up(6, 6, 1),
      B('barn', 1, 3, 4, 6, 's', 3), B('heap', 9, 9, 11, 11, 'flat', 1), B('heap', 9, 9, 10, 10, 'flat', 2)],
    props: [[9, 0, 't'], [10, 0, 'b'], [11, 0, 't'], [2, 1, 't'], [4, 5, '1'], [10, 1, 'H'], [1, 11, 't'], [0, 13, 'b'], [2, 12, 't'], [11, 12, 't'], [10, 14, 't'], [4, 0, '#'], [8, 5, '#'], [4, 11, 'c']],
    P: two(3, 6, 14), E: row(3, 4, 5, 6, 7, 8, 9).concat(row(4, 5, 6)) });

  // ---------------- villages
  city('pl_village_a', { name: 'Chapel Square', place: 'village', size: [12, 16], // chapel and belfry above, the square, a lane of houses below
    ground: g => { g.fill(0, 11, 0, 4, 4); g.fill(0, 11, 5, 10, 2); g.pave(0, 11, 8, 10); g.pave(3, 7, 3, 7); g.pave(0, 11, 14, 15); g.pave(2, 3, 11, 13); g.pave(10, 11, 11, 13); g.pave(0, 11, 3, 3);
      for (const q of [5, 6]) g.stairs(q, 7, 2.5, 'n', 3); g.stairs(2, 13, .5, 'n', 3); g.stairs(3, 13, .5, 'n', 3); g.stairs(11, 13, .5, 'n', 3); },
    blocks: [B('chapel', 6, 10, 0, 2, 's', 7), B('tower', 4, 5, 0, 1, 'flat', 9), ...up(11, 2, 4, 3), B('cot', 0, 2, 5, 7, 'n', 4.5), B('house', 8, 11, 5, 7, 'n', 4.5), B('brick', 4, 6, 11, 13, 'n', 2.5, { up: 0 }), B('croft', 7, 9, 11, 13, 'n', 2.5)],
    props: [[3, 0, 't'], [4, 9, '1'], [0, 1, 'g'], [2, 0, 'g'], [2, 2, 'g'], [0, 0, 't'], [3, 1, 't'], [0, 12, 't'], [9, 9, 'c'], [7, 8, 'L'], [1, 6, '#'], [10, 6, '#'], [5, 12, '#'], [8, 13, '#'], [0, 10, 'V'], [4, 3, 'L']],
    P: two(3, 6, 14), E: row(3, 0, 1, 2, 5, 6, 7, 8, 9) });

  city('pl_village_b', { name: 'Long Lane', place: 'village', size: [9, 20], // long and narrow: one steep lane between two rows of houses that climb with it
    ground: g => { g.fill(0, 8, 0, 3, 6); g.fill(0, 8, 4, 9, 4); g.fill(0, 8, 10, 14, 2); g.pave(4, 5, 0, 19); g.pave(0, 8, 3, 3); g.pave(0, 8, 8, 8); g.pave(0, 8, 13, 13);
      for (const q of [4, 5]) { g.stairs(q, 17, .5, 'n', 3); g.stairs(q, 12, 2.5, 'n', 3); g.stairs(q, 6, 4.5, 'n', 3); } },
    blocks: [B('croft', 0, 3, 15, 17, 'n', 2.5), B('brick', 6, 8, 15, 17, 'n', 2.5, { up: 0 }), B('cot', 0, 3, 10, 12, 'n', 4.5), B('house', 6, 8, 10, 12, 'n', 4.5), B('barn', 0, 3, 4, 6, 'n', 6.5, { m: 'rthat' }), B('shop', 6, 8, 4, 6, 'n', 6.5),
      B('inn', 5, 8, 0, 2, 's', 8.5, { up: 0 }), ...up(4, 2, 6), B('cot', 0, 2, 0, 2, 'gable', 8.5), ...up(3, 2, 6)],
    props: [[3, 0, 'V'], [4, 0, 't'], [1, 16, '#'], [7, 16, '#'], [1, 11, '#'], [7, 11, '#'], [7, 5, '#'], [7, 0, '#'], [1, 1, '#'], [0, 14, 't'], [8, 14, 'V'], [2, 14, 'c'], [0, 9, '1'], [8, 9, 't'], [3, 9, 'L'], [6, 14, 'L'], [0, 18, 't'], [8, 19, 'c']],
    P: two(3, 6, 18), E: span(7, 0, 7) });

  city('pl_village_c', { name: 'Riverside', place: 'village', size: [12, 16], depth: 2, // quays either side of the river; a bridge in the middle, a wade on the right
    ground: g => { g.fill(0, 11, 0, 3, 4); g.fill(0, 11, 4, 7, 2); g.fill(0, 11, 8, 9, 'w'); g.fill(0, 11, 10, 15, 1); g.pave(0, 10, 7, 7); g.pave(0, 11, 10, 10); g.pave(5, 6, 10, 15); g.pave(5, 6, 3, 7); g.pave(0, 11, 3, 3);
      for (const q of [5, 6]) g.stairs(q, 6, 2.5, 'n', 3); g.fill(11, 11, 7, 7, 1); g.ramp(11, 6, 1.5, 'n', 1); },
    bridges: [[5, 9, 1.5], [6, 9, 1.5], [5, 8, 1.75], [6, 8, 1.75]],
    blocks: [B('house', 0, 4, 4, 6, 'n', 4.5), B('store', 7, 10, 4, 6, 'n', 4.5), B('inn', 3, 7, 0, 2, 's', 6.5), ...up(8, 2, 4), B('cot', 0, 1, 0, 2, 's', 6.5), ...up(2, 2, 4),
      B('cot', 0, 2, 11, 13, 's', 3.5), ...up(3, 13, 1), B('brick', 8, 10, 11, 13, 'gable', 3.5, { up: 0 }), ...up(7, 13, 1)],
    props: [[10, 1, 't'], [11, 0, 't'], [3, 5, '#'], [8, 5, '#'], [4, 0, '#'], [1, 12, '#'], [9, 12, '#'], [0, 7, 'V'], [10, 7, 'c'], [2, 0, 't'], [4, 10, 'L'], [7, 11, 'L'], [11, 15, 't'], [0, 15, 't'], [11, 12, 'r'], [9, 3, '1']],
    P: two(3, 6, 14), E: row(3, 0, 1, 2, 3, 4, 5, 6, 7) });

  city('pl_village_d', { name: 'Watch Hill', place: 'village', size: [12, 16], // a watchtower on its hill, the village at its foot
    ground: g => { g.fill(0, 11, 0, 5, 2); g.fill(5, 11, 0, 5, 5); g.fill(0, 4, 6, 10, 1); g.fill(5, 11, 6, 10, 2); g.path(3, 4, 4, 15); g.path(7, 7, 6, 11); g.path(3, 11, 11, 11);
      g.ramp(7, 10, 2.5, 'n', 5); g.ramp(3, 11, .5, 'n', 1); g.ramp(4, 11, .5, 'n', 1); g.stairs(11, 13, .5, 'n', 3); g.ramp(3, 6, 1.5, 'n', 1); g.ramp(4, 6, 1.5, 'n', 1); },
    blocks: [B('tower', 9, 11, 0, 2, 'flat', 8), ...up(8, 2, 5), B('cot', 1, 3, 0, 2, 's', 4.5), ...up(4, 2, 2), B('croft', 0, 1, 6, 8, 's', 3.5), ...up(2, 8, 1), B('inn', 9, 11, 6, 8, 's', 4.5, { up: 0, sign: 0 }), ...up(8, 8, 2), B('barn', 5, 8, 11, 13, 'n', 2.5)],
    props: [[4, 0, 'b'], [8, 6, 'b'], [6, 0, 't'], [0, 0, 't'], [5, 3, 'b'], [0, 4, 'H'], [2, 10, '1'], [0, 13, 't'], [2, 12, 't'], [5, 8, 't'], [10, 1, 'f'], [2, 1, '#'], [10, 7, '#'], [9, 15, 'c'], [10, 13, 'b']],
    P: two(2, 5, 14), E: span(4, 5, 6).concat(row(4, 8, 9, 10, 11), row(3, 7, 8)) });

  // ---------------- towns
  city('pl_town_a', { name: 'Old Town', place: 'town', size: [13, 16], // a stair up from the plaza to the old street under the towers
    ground: g => { g.fill(0, 12, 0, 4, 5); g.fill(0, 12, 5, 10, 2); g.pave(0, 12, 0, 15); for (const q of [5, 6]) { g.stairs(q, 9, 2.5, 'n', 5); g.stairs(q, 13, .5, 'n', 3); } g.stairs(12, 13, .5, 'n', 3); g.stairs(12, 9, 2.5, 'n', 5); },
    blocks: [B('hall', 0, 2, 0, 2, 's', 8), B('slate', 3, 4, 0, 2, 'flat', 9, { m: 'ash', win: 'arch_window' }), ...up(5, 2, 5, 3), ...up(6, 2, 5, 3), B('house', 7, 10, 0, 2, 's', 8), B('tower', 11, 12, 0, 1, 'flat', 10),
      B('brick', 0, 2, 5, 7, 'n', 5.5), B('house', 3, 4, 5, 7, 'n', 5.5, { m: 'rslate' }), B('shop', 7, 9, 5, 7, 'n', 5.5), B('inn', 10, 11, 5, 7, 'gable', 6),
      B('cot', 0, 3, 11, 13, 'n', 2.5, { m: 'rtile' }), B('store', 8, 11, 11, 13, 'n', 2.5)],
    props: [[3, 9, '2'], [8, 9, '3'], [10, 9, '4'], [7, 3, 'L'], [4, 10, 'L'], [1, 6, '#'], [9, 6, '#'], [1, 0, '#'], [9, 1, '#'], [2, 12, '#'], [10, 12, '#'], [4, 11, 'V'], [0, 9, 'V'], [12, 4, 'c'], [0, 15, 'c']],
    P: span(15, 3, 10), E: row(3, 0, 1, 2, 3, 4, 5, 6, 8) });

  city('pl_town_b', { name: 'Walled Quarter', place: 'town', size: [13, 16], // the town wall and its gate; stairs up the inside, rooftops up the outside
    ground: g => { g.fill(0, 12, 0, 6, 2); g.pave(0, 12, 3, 8); g.pave(5, 6, 9, 15); g.pave(0, 12, 12, 12); for (const q of [5, 6]) g.stairs(q, 9, .5, 'n', 3); g.stairs(3, 6, 2.5, 'w', 4); g.stairs(8, 6, 2.5, 'e', 4); },
    blocks: [B('wall', 0, 3, 7, 8, 'flat', 4.5), B('tower', 4, 4, 7, 8, 'flat', 5.5, { win: 0 }), B('tower', 7, 7, 7, 8, 'flat', 5.5, { win: 0 }), B('wall', 8, 12, 7, 8, 'flat', 4.5),
      B('house', 0, 3, 0, 2, 's', 5), ...up(4, 2, 2, 3), B('inn', 5, 8, 0, 2, 's', 5), B('chapel', 9, 11, 0, 2, 's', 5), ...up(12, 2, 2, 3),
      B('cot', 9, 11, 9, 11, 's', 2.5), ...up(8, 11, 0), B('store', 0, 2, 9, 11, 's', 2.5), ...up(3, 11, 0)],
    props: [[7, 4, '1'], [2, 4, 'c'], [11, 4, 'V'], [4, 10, 'L'], [7, 10, 'L'], [1, 13, 't'], [10, 14, 't'], [12, 13, 't'], [8, 13, '{'], [1, 1, '#'], [6, 1, '#'], [10, 10, '#'], [0, 15, 'b']],
    P: two(3, 6, 14), E: row(3, 1, 2, 3, 5, 6, 7, 8, 9) });

  city('pl_town_c', { name: 'Canal Town', place: 'town', size: [14, 15], depth: 3, // the canal runs down the board; the rich bank is the high one
    ground: g => { g.fill(0, 5, 0, 14, 2); g.fill(6, 7, 0, 14, 'w'); for (const y of [1, 8, 13]) g.fill(6, 6, y, y, 1); g.fill(8, 13, 0, 6, 5); g.fill(8, 13, 7, 14, 3); g.pave(0, 13, 0, 14); g.stairs(8, 4, 3.5, 'e', 3); g.stairs(13, 9, 3.5, 'n', 3); },
    bridges: [[6, 4, 2.5], [7, 4, 3], [6, 11, 2.25], [7, 11, 2.75]],
    blocks: [B('house', 0, 3, 0, 2, 's', 5), ...up(4, 2, 2, 3), B('brick', 0, 3, 6, 8, 'gable', 4.5, { up: 0 }), ...up(4, 8, 2),
      B('hall', 9, 13, 0, 2, 's', 8), ...up(8, 2, 5, 3), B('shop', 8, 10, 7, 9, 'n', 5.5), B('slate', 11, 12, 7, 9, 'n', 5.5), B('store', 10, 13, 12, 14, 's', 5.5), ...up(9, 14, 3)],
    props: [[5, 0, 'V'], [5, 7, 'L'], [5, 13, 'L'], [8, 10, 'L'], [2, 4, '1'], [1, 10, '3'], [3, 10, '4'], [1, 1, '#'], [2, 7, '#'], [11, 1, '#'], [9, 8, '#'], [12, 13, '#'], [13, 5, 'c'], [0, 11, 'c'], [12, 10, 'V']],
    P: two(1, 4, 13), E: row(5, 8, 9, 10, 11, 12).concat(row(6, 9, 10, 11)) });

  city('pl_town_d', { name: 'Hill Town', place: 'town', size: [13, 16], // three streets cut into the hill, the stairs at opposite ends
    ground: g => { g.fill(0, 12, 0, 3, 6); g.fill(0, 12, 4, 7, 4); g.fill(0, 12, 8, 11, 2); g.pave(0, 12, 0, 15); g.stairs(9, 14, .5, 'n', 3); g.stairs(10, 14, .5, 'n', 3); g.stairs(1, 10, 2.5, 'n', 3); g.stairs(0, 10, 2.5, 'n', 3); g.stairs(11, 6, 4.5, 'n', 3); g.stairs(12, 6, 4.5, 'n', 3); },
    blocks: [B('chapel', 5, 10, 0, 2, 's', 9), ...up(4, 2, 6, 3), B('tower', 2, 3, 0, 1, 'flat', 10, { win: 'arch_window' }),
      B('house', 0, 3, 4, 6, 'n', 6.5), ...up(4, 6, 4), B('brick', 6, 10, 4, 6, 'n', 6.5), B('shop', 2, 5, 8, 10, 'n', 4.5), ...up(6, 10, 2), B('cot', 8, 11, 8, 10, 'n', 4.5, { m: 'rtile' }), B('croft', 0, 3, 12, 14, 'n', 2.5), B('store', 4, 7, 12, 13, 'n', 2.5)],
    props: [[12, 1, 't'], [11, 0, 't'], [0, 0, 't'], [6, 1, '#'], [2, 5, '#'], [8, 5, '#'], [4, 9, '#'], [10, 9, '#'], [2, 13, '#'], [7, 8, '1'], [4, 4, 'V'], [5, 4, 'V'], [12, 0, 't'], [12, 8, 'V'], [12, 9, 'c'], [12, 13, 'c'], [5, 7, 'L'], [7, 11, 'L']],
    P: span(15, 4, 11), E: row(3, 1, 2, 3, 4, 5, 6, 7, 8) });

  // ---------------- markets
  city('pl_market_a', { name: 'Stall Rows', place: 'market', size: [13, 16], // a sunken square full of stalls, with an arcade down each side to walk on
    ground: g => { g.fill(0, 12, 0, 4, 3); g.fill(0, 12, 5, 11, 1); g.pave(0, 12, 0, 15); for (const q of [5, 6, 7]) { g.stairs(q, 7, 1.5, 'n', 3); g.stairs(q, 12, .5, 'n', 1); } },
    blocks: [B('hall', 3, 9, 0, 2, 's', 6), ...up(2, 2, 3, 3), B('tower', 10, 11, 0, 1, 'flat', 8), B('cot', 0, 1, 0, 2, 'gable', 5.5, { m: 'rtile' }),
      B('slate', 0, 1, 5, 10, 'flat', 3.5, { m: 'ash', door: 0, low: 'brick' }), B('heap', 1, 1, 11, 11, 'flat', 2), B('heap', 0, 0, 11, 11, 'flat', 3),
      B('slate', 11, 12, 5, 10, 'flat', 3.5, { m: 'ash', door: 0, low: 'brick' }), B('heap', 11, 11, 11, 11, 'flat', 2), B('heap', 12, 12, 11, 11, 'flat', 3)],
    props: [[3, 6, '3'], [9, 6, '4'], [3, 9, '4'], [9, 9, '3'], [6, 10, '2'], [4, 11, 'c'], [8, 11, 'V'], [5, 0, '#'], [8, 0, '#'], [3, 4, 'L'], [9, 4, 'L'], [0, 13, '{'], [12, 13, 'c'], [2, 8, 'V'], [12, 8, 'V']],
    P: two(4, 7, 14), E: row(3, 1, 2, 3, 4, 5, 6, 7, 8) });

  city('pl_market_b', { name: 'Harbour Market', place: 'market', size: [13, 16], depth: 3, // the party holds the mole; stalls on the quay, warehouses behind it
    ground: g => { g.fill(0, 12, 0, 3, 3); g.fill(0, 12, 4, 10, 1); g.fill(0, 12, 11, 15, 'w'); g.fill(3, 6, 11, 15, 1); g.pave(0, 12, 0, 15); g.stairs(6, 6, 1.5, 'n', 3); g.stairs(12, 6, 1.5, 'n', 3); },
    bridges: [[9, 11, 1], [10, 11, 1], [9, 12, 1], [10, 12, 1], [9, 13, 1], [10, 13, 1]],
    blocks: [B('store', 0, 2, 4, 6, 'n', 3.5), B('brick', 3, 5, 4, 6, 'n', 3.5, { up: 0, m: 'rshin' }), B('store', 7, 11, 4, 6, 'n', 3.5, { m: 'rtile' }),
      B('inn', 1, 5, 0, 2, 's', 6), ...up(6, 2, 3, 3), B('house', 7, 9, 0, 2, 'gable', 5.5), B('slate', 10, 12, 0, 2, 's', 5.5)],
    props: [[1, 8, '3'], [4, 9, '4'], [8, 8, '3'], [10, 9, '4'], [12, 8, 'c'], [0, 10, 'V'], [6, 9, 'V'], [3, 11, 'L'], [6, 15, 'c'], [0, 8, 'L'], [11, 10, 'L'], [2, 1, '#'], [8, 1, '#'], [11, 1, '#'], [1, 5, '#'], [9, 5, '#'], [0, 0, 't']],
    P: row(13, 3, 4, 5, 6).concat(row(14, 3, 4, 5, 6)), E: row(3, 1, 2, 3, 4, 5, 7, 8, 9) });

  city('pl_market_c', { name: 'Fair Green', place: 'market', size: [13, 16], // the fair: tents, wagons and a stage on the green, the inn above
    ground: g => { g.fill(0, 12, 0, 4, 3); g.fill(0, 12, 5, 10, 1); g.path(4, 4, 3, 15); g.path(9, 9, 3, 10); g.path(0, 12, 9, 9); for (const q of [4, 9]) g.ramp(q, 7, 1.5, 'n', 3); g.ramp(4, 11, .5, 'n', 1); g.ramp(3, 11, .5, 'n', 1); },
    blocks: [B('inn', 1, 6, 0, 2, 's', 6), ...up(7, 2, 3, 3), B('barn', 9, 12, 0, 2, 's', 5.5), ...up(8, 2, 3), B('shed', 6, 7, 6, 7, 'flat', 2, { cloth: '#7d2b2b' }), B('barn', 0, 2, 5, 7, 'n', 3.5, { m: 'rthat' })],
    props: [[8, 0, 't'], [11, 6, 'e'], [1, 11, 'e'], [8, 12, 'e'], [11, 13, 'e'], [6, 10, '3'], [7, 11, '4'], [11, 9, '{'], [2, 8, '4'], [10, 11, '3'], [0, 13, 't'], [2, 13, 't'], [12, 11, 't'], [0, 4, 'H'], [12, 4, 't'], [3, 1, '#'], [10, 1, '#'], [8, 9, 'n'], [5, 9, 'n']],
    P: two(3, 6, 14), E: row(3, 1, 2, 3, 5, 6, 7, 8, 10) });

  city('pl_market_d', { name: 'Covered Hall', place: 'market', size: [13, 16], // the great market hall fills the square; the fight goes round it, or over it
    ground: g => { g.fill(0, 12, 0, 5, 3); g.fill(0, 12, 6, 12, 1); g.pave(0, 12, 0, 15); for (const q of [2, 10]) g.stairs(q, 8, 1.5, 'n', 3); for (const q of [5, 6, 7]) g.stairs(q, 13, .5, 'n', 1); },
    blocks: [B('slate', 4, 8, 6, 10, 'gable', 3.5, { door: 0 }), B('inn', 0, 4, 0, 2, 's', 6), ...up(5, 2, 3, 3), B('house', 7, 9, 0, 2, 's', 5.5), ...up(6, 2, 3), B('brick', 10, 12, 0, 2, 'gable', 5.5),
      B('cot', 0, 1, 6, 8, 'n', 3.5, { m: 'rtile' }), B('store', 11, 12, 6, 8, 'n', 3.5)],
    props: [[6, 0, 'V'], [2, 10, '3'], [0, 11, '4'], [10, 10, '4'], [12, 11, '3'], [4, 12, 'c'], [9, 12, 'V'], [1, 1, '#'], [8, 1, '#'], [11, 1, '#'], [0, 14, 'c'], [12, 14, '{'], [1, 4, 'L'], [11, 4, 'L'], [3, 11, 'L']],
    P: two(4, 7, 14), E: row(3, 1, 2, 3, 4, 6, 7, 8, 9) });

  // ---------------- road stops
  city('pl_road_a', { name: 'Toll Gate', place: 'road', size: [12, 16], // a wall across the road, its gate between two towers
    ground: g => { g.fill(0, 11, 0, 6, 1); g.path(5, 6, 0, 15); g.pave(5, 6, 5, 8); g.stairs(5, 7, .5, 'n', 1); g.stairs(6, 7, .5, 'n', 1); g.stairs(3, 6, 1.5, 'w', 4); g.stairs(8, 6, 1.5, 'e', 4); },
    blocks: [B('wall', 0, 3, 7, 7, 'flat', 3.5), B('tower', 4, 4, 7, 7, 'flat', 4.5, { win: 0 }), B('tower', 7, 7, 7, 7, 'flat', 4.5, { win: 0 }), B('wall', 8, 11, 7, 7, 'flat', 3.5),
      B('inn', 0, 3, 0, 2, 's', 3.5, { up: 0, sign: 0 }), ...up(4, 2, 1), B('house', 8, 10, 0, 2, 's', 3.5, { up: 0 }), ...up(7, 2, 1), ...up(10, 10, 0, 3)],
    props: [[11, 0, 't'], [8, 10, '{'], [4, 9, 'L'], [7, 9, 'L'], [0, 10, 't'], [2, 12, 't'], [1, 14, 'b'], [10, 13, 't'], [11, 11, 't'], [11, 1, 't'], [1, 1, '#'], [9, 1, '#'], [9, 4, 'c'], [2, 4, '1']],
    P: two(3, 6, 14), E: row(4, 3, 4, 5, 6, 7, 8).concat(row(3, 5, 6)) });

  city('pl_road_b', { name: 'Waystation', place: 'road', size: [12, 16], // a coaching inn round three sides of its yard
    ground: g => { g.fill(0, 11, 0, 8, 2); g.fill(0, 11, 9, 11, 1); g.pave(2, 11, 3, 8); g.path(4, 5, 9, 15); g.path(0, 11, 10, 10); g.ramp(4, 9, 1.5, 'n', 1); g.ramp(5, 9, 1.5, 'n', 1); g.ramp(4, 12, .5, 'n', 1); g.ramp(5, 12, .5, 'n', 1); },
    blocks: [B('inn', 2, 8, 0, 2, 's', 5), ...up(9, 2, 2, 3), B('barn', 0, 1, 0, 6, 'gable', 4.5, { door: 0 }), B('barn', 9, 11, 4, 6, 's', 4.5, { m: 'rthat' }), ...up(8, 6, 2), B('store', 8, 10, 12, 14, 'n', 2.5, { m: 'rthat' }), B('heap', 9, 9, 11, 11, 'flat', 2)],
    props: [[11, 0, 't'], [6, 6, '1'], [3, 4, 'V'], [7, 10, '{'], [11, 1, 't'], [10, 0, 't'], [0, 8, 'H'], [1, 9, 'H'], [0, 12, 't'], [1, 14, 't'], [11, 11, 't'], [4, 1, '#'], [7, 0, '#'], [2, 8, 'L'], [7, 8, 'L'], [0, 3, '#'], [11, 15, 'b']],
    P: two(3, 6, 14), E: two(3, 6, 3).filter(([q, y]) => !(q === 3 && y === 4)).concat([[7, 3]]) });

  city('pl_road_c', { name: 'River Bridge', place: 'road', size: [12, 16], cut: [2, 6], depth: 1, // a high bridge with its towers, or down the bank and through the ford
    ground: g => { g.fill(0, 11, 0, 6, 4); g.fill(0, 11, 7, 8, 'w'); g.fill(0, 11, 9, 15, 2); g.path(5, 6, 0, 15); g.pave(5, 6, 5, 9); g.stairs(5, 6, 3.5, 'n', 1); g.stairs(6, 6, 3.5, 'n', 1);
      g.ramp(11, 9, .5, 's', 3); g.fill(3, 3, 9, 9, 1); g.fill(11, 11, 6, 6, 1); g.fill(11, 11, 5, 5, 2); g.fill(11, 11, 4, 4, 3); },
    bridges: [[5, 8, 2.5], [6, 8, 2.5], [5, 7, 3], [6, 7, 3]],
    blocks: [B('tower', 4, 4, 5, 6, 'flat', 7, { win: 0 }), ...up(3, 6, 4), B('tower', 7, 7, 5, 6, 'flat', 7, { win: 0 }), ...up(8, 6, 4), B('house', 0, 3, 0, 2, 's', 6.5), ...up(4, 2, 4),
      B('inn', 7, 9, 11, 13, 's', 4.5, { up: 0 }), ...up(10, 13, 2), B('cot', 0, 2, 11, 13, 'gable', 4.5), ...up(3, 13, 2)],
    props: [[8, 0, 't'], [10, 1, 't'], [9, 2, 'b'], [0, 6, 'b'], [1, 7, 'r'], [9, 8, 'r'], [2, 9, 't'], [4, 9, 'L'], [7, 9, 'L'], [11, 14, 't'], [1, 1, '#'], [8, 12, '#'], [1, 12, '#'], [0, 15, 'b'], [9, 5, 'c']],
    P: two(3, 6, 14), E: row(3, 1, 2, 3, 4, 5, 6, 7, 8) });

  city('pl_road_d', { name: 'Crossroads Shrine', place: 'road', size: [12, 16], // two roads meet below a chapel; an old stone on its mound beside them
    ground: g => { g.fill(0, 11, 0, 4, 3); g.fill(0, 11, 5, 10, 1); g.fill(7, 9, 6, 7, 2); g.path(5, 5, 3, 15); g.path(0, 11, 9, 9); g.path(4, 11, 3, 3); g.ramp(5, 7, 1.5, 'n', 3); g.ramp(5, 11, .5, 'n', 1); },
    blocks: [B('chapel', 6, 9, 0, 2, 's', 5.5), ...up(10, 2, 3), B('cot', 0, 2, 0, 2, 'gable', 5.5), ...up(3, 2, 3), B('tower', 0, 1, 6, 7, 'flat', 4, { win: 0 }), ...up(2, 7, 1), B('barn', 8, 10, 11, 13, 'n', 2)],
    props: [[10, 0, 't'], [11, 1, 'g'], [8, 6, 'S'], [11, 0, 'g'], [11, 2, 'g'], [4, 0, 't'], [6, 10, '('], [11, 6, 't'], [10, 8, 'g'], [0, 10, 't'], [1, 12, 't'], [2, 14, 'b'], [11, 13, 't'], [3, 10, 'c'], [7, 1, '#'], [1, 1, '#']],
    P: two(3, 6, 14), E: row(4, 1, 2, 3, 4, 6, 7, 8, 9) });

  // ---- one copy of every layout per region pool, in that region's ground and building materials ----
  const POOL = { plains: ['plains', {}], riverbank: ['meadow', { rthat: 'rtile' }], ruins: ['salt', { rthat: 'rtile', siding: 'ash' }], forest: ['forest', { rtile: 'rshin', brick: 'siding' }],
    highland: ['highland', { plas: 'ash', rthat: 'rslate', brick: 'ash' }], snow: ['snow', { rthat: 'rsnow', rshin: 'rsnow', rtile: 'rslate' }], volcanic: ['ash', { ash: 'dash', rtile: 'rshin', rthat: 'rslate' }], marsh: ['fen', { brick: 'siding', rslate: 'rthat', rtile: 'rthat' }] };
  Object.keys(M).filter(k => M[k].city && M[k].place && !M[k].placeOf).forEach(id => { const m = M[id]; m.theme = 'plains';
    for (const [pool, [theme, swap]] of Object.entries(POOL)) {
      const blocks = recloth(m.city.blocks, swap);
      M[id + '_' + pool] = Object.assign({}, m, { heights: m.heights.map(r => r.slice()), props: Object.assign({}, m.props), water: Object.assign({}, m.water), city: Object.assign({}, m.city, { blocks }), theme, placeOf: id, placePool: pool });
    } });
})();
