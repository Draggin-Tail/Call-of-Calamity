/* Siege stages under the open sky, as leaning boards (user, 2026-12-24; design/siege_maps.md, design/city_maps.md). Loaded before siege_maps.js,
   which puts them in order with the indoor finals and Crown Keep's inner ward. P attacks from the front, E holds the back.
   A walls stage: a wall two hexes deep with towers either side of an open lane; its doors hang in the lane (gate). Ways in: break the gate, work the
   winch on the wall top, or the side path, whose last step takes Jump 2 (tests/tsiege.js, tests/tgate.js). */
(function () {
  'use strict';
  const { city, B, up, row, span, two } = window.GAME_CITY;
  const planks = (q0, q1, y0, y1, h) => { const o = []; for (let y = y0; y <= y1; y++) for (let q = q0; q <= q1; q++) o.push([q, y, h]); return o; };
  const winch = (q, y) => ({ gate: undefined, landmarks: [{ k: 'winch', x: q, y }] });
  const RED = '#8e1f28', BLUE = '#2c5f8a', VIOLET = '#4c2f6e', GOLD = 'rgba(255,206,130,.08)';

  // ======================= Crown Keep =======================
  // the Crown Gate: towers over a bridge across the king's river; rocks in the water climb to the left wall
  city('sg_crown_keep_1', Object.assign(winch(2, 3), { name: 'Crown Keep: the Crown Gate', size: [14, 14], depth: 3,
    ground: g => { g.fill(0, 13, 0, 2, 2); g.fill(6, 7, 3, 4, 1.5); g.fill(0, 13, 5, 9, 'w'); g.fill(0, 13, 10, 13, 1); g.pave(0, 13, 0, 13); g.stairs(2, 2, 2.5, 'w', 3); g.stairs(11, 2, 2.5, 'e', 3);
      g.fill(2, 4, 7, 7, 1); g.fill(2, 2, 6, 6, 1); g.fill(1, 1, 6, 6, 1.5); g.fill(1, 1, 5, 5, 2); g.fill(9, 10, 7, 7, 1); g.fill(11, 11, 6, 6, 1); },
    bridges: planks(6, 7, 5, 9, 1),
    blocks: [B('wall', 0, 3, 3, 4, 'flat', 4, { cloth: RED }), B('wall', 4, 4, 3, 4, 'flat', 5), B('tower', 5, 5, 3, 4, 'flat', 6, { win: 0 }), B('tower', 8, 8, 3, 4, 'flat', 6, { win: 0 }), B('wall', 9, 9, 3, 4, 'flat', 5), B('wall', 10, 13, 3, 4, 'flat', 4, { cloth: RED })],
    props: [[5, 1, 'f'], [8, 1, 'f'], [0, 0, 't'], [1, 0, 't'], [12, 0, 't'], [13, 0, 't'], [4, 0, 'n'], [9, 0, 'n'], [9, 7, 'b'], [11, 6, 'b'], [5, 10, 'L'], [8, 10, 'L'], [0, 11, 't'], [1, 13, 't'], [11, 11, 'c'], [12, 13, 't'], [13, 11, 't'], [3, 0, 'V']],
    P: two(5, 8, 12), E: span(1, 2, 4).concat(span(1, 6, 7), span(1, 9, 11)),
    gate: { name: 'Crown Gate', look: 'royal', tiles: [[6, 4], [7, 4]], winch: [2, 3], hp: 6, h: 3 }, mood: 'rgba(255,176,90,.08)' }));

  // the city streets: a quiet quarter round a fountain, six sides to it, every roof a way through
  city('sg_crown_keep_2', { name: 'Crown Keep: the city streets', size: [14, 16], cut: [3, 3],
    ground: g => { g.fill(0, 13, 0, 5, 2); g.pave(0, 13, 0, 15); for (const q of [3, 4]) g.stairs(q, 8, .5, 'n', 3); g.stairs(12, 8, .5, 'n', 3); g.stairs(13, 8, .5, 'n', 3); },
    blocks: [B('house', 0, 3, 0, 2, 's', 5), ...up(4, 2, 2, 3), B('inn', 5, 9, 0, 2, 's', 5), B('brick', 0, 2, 6, 8, 'n', 2.5, { up: 0 }), B('slate', 5, 7, 6, 8, 'n', 2.5), B('house', 8, 11, 6, 8, 'n', 2.5, { up: 0 }), B('shop', 2, 4, 11, 13, 's', 2.5, { up: 0 }), ...up(5, 13, 0), B('house', 9, 12, 12, 14, 'gable', 2.5, { up: 0 }), ...up(8, 14, 0)],
    props: [[6, 10, '2'], [1, 1, '#'], [7, 1, '#'], [1, 7, '#'], [6, 7, '#'], [10, 7, '#'], [3, 12, '#'], [11, 13, '#'], [11, 3, 't'], [12, 5, 't'], [10, 10, '3'], [12, 10, 'c'], [3, 9, 'L'], [8, 10, 'L'], [5, 5, 'L'], [1, 10, 't'], [0, 4, 'V'], [10, 4, 'c']],
    P: row(15, 4, 5, 6, 7, 8).concat(row(14, 5, 6, 7)), E: row(3, 1, 2, 3, 4, 5, 6, 7, 8), mood: GOLD });

  // The inner ward, to the user's colour plan (design/siege_maps.md): bridge and sunken garden 1, promenade 2, side walks 3, plaza 4, palace terrace 6. On a leaning
  // board since 2026-12-25 (user: "Rebuild it in the same layout, but turn it if you need to match the right hex orientation, and use our new props instead of code
  // drawn ones"). One line a row, its left half and the middle hex; the map is mirrored. P terrace, B plaza, T side walk, G promenade, L landing, d bridge, g garden,
  // h# hedge bank, w river, l bridge rail, o pond, A lawn round the tree; n#, i# a stair climbing up the board or inward to outward.
  // Laid out after the user's reference picture (2026-12-25, "Follow this layout"): a narrow stair between two hedge gardens, a slanting stair down from each
  // terrace, a hedged walk under it, the tree, and a half-round garden (k its hedges) with the split stair above it and broad steps below. S the hedged walk
  { const plan = ['P P P P P P P P P', 'P P P P P P P P P', 'P P P P P P P P P', 'P P P P P P P P P', 'P P P P A A A P P',
      'P P P P h5 A A P P', 'P P P P h5 A A n5.5 n5.5', 'P P P P h5 h5 A n4.5 n4.5', 'P P P P i5.5 i4.5 B B B', 'P P P P i5.5 i4.5 B B B',
      'S S S i4.5 B B B B A', 'h5 h5 h5 B B B B A A', 'B B B B B B B A A', 'B B B B B B B B B', 'n3.5 n3.5 k B i3.5 i3 i2.5 L L', 'T T k g g k g n1.5 n1.5',
      'T T k g g g g g g', 'T T k g g g g g g', 'T T T k g g g g g', 'h3 n2.5 n2.5 k s1.5 s1.5 G s1.5 s1.5', 'h2 G G G G G G G G', 'G G G G G G G G G', 'G G G G G G G G G',
      'h2 h2 G h2 h2 l n1.5 n1.5 n1.5', ...Array(8).fill('w w w w w l d d d')].map(r => r.split(' '));
    const W = 17, KIND = { P: ['court', 6], S: ['court', 5], B: ['court', 4], T: ['court', 3], G: ['street', 2], L: ['court', 2], d: ['street', 1], g: ['lawn', 1], k: ['lawn', 1], A: ['lawn', 4], l: ['paving', 2] }, tiles = {}, G = [], stairs = [], shut = [], hedge = [];
    const pond = new Set(['13,15', '13,16', '13,17', '11,16', '11,17']), put = (k, q, y) => (tiles[k] = tiles[k] || []).push([q, y]);
    plan.forEach((half, y) => { G.push([]); for (let q = 0; q < W; q++) { const c = half[q > 8 ? 16 - q : q], n = +c.slice(1), k = KIND[c];
      if (c === 'w') G[y].push('w'); else if (c === 'l' && (y === 28 || y === 31)) { G[y].push(1); put('street', q, y); } /* a step down to the river */ else if (k) { G[y].push(k[1]); put(k[0], q, y); if (c === 'l') shut.push([q, y]); if (c === 'k') hedge.push([q, y, '*']); }
      else if (c[0] === 'h') { G[y].push(n); put('lawn', q, y); hedge.push([q, y, '*']); }
      else { G[y].push(Math.floor(n)); put('court', q, y); stairs.push([q, y, n, ...(c[0] === 'n' ? [.5, -.87] : c[0] === 's' ? [-.5, .87] : [q < 8 ? -1 : 1, 0])]); } } });
    const both = L => L.flatMap(([q, y, c]) => q === 8 ? [[q, y, c]] : [[q, y, c], [16 - q, y, c]]), wall = (q0, q1, y0, y1, kind, h, more) => B('chapel', q0, q1, y0, y1, kind, h, Object.assign({ low: 'cream', m: 'ctop', win: 'arch_window', door: 0, hang: 9 }, more)), pair = (q0, q1, ...r) => [wall(q0, q1, ...r), wall(16 - q1, 16 - q0, ...r)];
    const palace = [...pair(1, 3, 1, 3, 'flat', 15, { gothic: 'tower', hood: [4.6, 'rdeep'], drape: 4.6 }), ...pair(4, 5, 0, 4, 's', 9, { gothic: 'wing', m: 'rdeep', footed: 1 }), ...pair(6, 6, 0, 3, 's', 10.5, { gothic: 'wing', m: 'rdeep' }), ...pair(6, 6, 4, 4, 'flat', 12.5, { gothic: 'turret', footed: 1, hood: [2, 'rdeep'] }), wall(7, 9, 0, 4, 'flat', 12, { gothic: 'front', nave: [3, 'rdeep'] })]; // its stonework: game/palace.js
    city('sg_crown_keep_3', { name: 'Crown Keep: the inner ward', theme: 'stone', ground: G.map(r => r.join('')), stairs, ramps: [], pave: [], paths: [], depth: 3, shut: shut.concat(palace.flatMap(b => { const o = []; for (let y = b.y[0]; y <= b.y[1]; y++) for (let q = b.x[0]; q <= b.x[1]; q++) o.push([q, y]); return o; }), both([[5, 26], [5, 30], [5, 23]]), [[3, 15], [4, 15], [3, 16], [4, 16]]),
      blocks: palace.concat([26, 30].flatMap(y => pair(5, 5, y, y, 'flat', 4, { gothic: 'pier', pier: 1, hood: [1.6, 'rdeep'] })), pair(5, 5, 23, 23, 'flat', 3.4, { gothic: 'post', pier: 1 }), wall(3, 4, 15, 16, 'flat', 3.8, { hood: [1.7, 'rgreen'] })),
      props: hedge.concat(both([[1, 5, 'z'], [6, 5, '*'], [1, 8, 'L'], [6, 8, 'L'], [6, 13, 'L'], [1, 21, 'L'], [5, 22, 'L']]), [[4, 18, '*'], [5, 17, '*'], [8, 11, '^'], [8, 17, '2']]),
      P: [[7, 27], [8, 27], [7, 28], [8, 28], [9, 28], [6, 27], [9, 27], [8, 26]], E: [[3, 12], [13, 12], [4, 12], [12, 12], [6, 12], [10, 12], [5, 13], [11, 13]], mood: 'rgba(255,206,110,.12)' });
    const m = window.GAME_DATA.maps.sg_crown_keep_3, at = ([q, y]) => window.GAME_CITY.lean('sg_crown_keep_3', [q, y]);
    m.courts = Object.entries(tiles).map(([kind, t]) => ({ kind, tiles: t.filter(c => !pond.has(c + '')).map(at) })); m.rails = true; m.smallFountain = true; // on one hex (user, 2026-12-25: "Fountain is too big")
    m.drapes = [[1, 23], [3, 23], [13, 23], [15, 23]].map(c => at(c) + ''); // navy cloths on the river wall
    for (const c of pond) m.water[at(c.split(',').map(Number)) + ''] = 1; } // the lily ponds lie level with the lawn

  // ======================= Gildhaven =======================
  // the water gate: the moat, a thatched lean-to against the wall outside its west end
  city('sg_river_cities_1', Object.assign(winch(1, 5), { name: 'Gildhaven: the water gate', size: [12, 15], cut: [2, 0], depth: 3,
    ground: g => { g.fill(0, 11, 0, 14, 1); g.fill(0, 11, 7, 8, 'w'); g.pave(0, 11, 0, 6); g.pave(4, 7, 9, 14); g.stairs(3, 4, 1.5, 'w', 3); g.stairs(8, 4, 1.5, 'e', 3); g.fill(0, 0, 4, 4, 3); g.fill(11, 11, 4, 4, 3); },
    bridges: planks(5, 6, 7, 8, 1),
    blocks: [B('wall', 0, 3, 5, 6, 'flat', 4, { cloth: BLUE }), B('tower', 4, 4, 5, 6, 'flat', 5, { win: 0 }), B('tower', 7, 7, 5, 6, 'flat', 5, { win: 0 }), B('wall', 8, 11, 5, 6, 'flat', 4, { cloth: BLUE }),
      B('cot', 0, 1, 7, 8, 's', 2, { door: 0 }), B('chapel', 0, 3, 0, 2, 's', 4), ...up(4, 2, 1, 3), B('store', 8, 11, 0, 2, 's', 3.5), ...up(7, 2, 1), B('brick', 8, 10, 10, 12, 's', 3.5, { up: 0 }), ...up(7, 12, 1).slice(0, 2)],
    props: [[1, 1, '#'], [9, 1, '#'], [9, 11, '#'], [5, 3, 'L'], [6, 1, '1'], [4, 9, 'L'], [7, 9, 'L'], [1, 10, 't'], [0, 11, 't'], [2, 11, 't'], [11, 12, 't'], [11, 14, 't'], [2, 9, 'V'], [10, 9, 'c'], [6, 0, 'V'], [7, 0, 'V']],
    P: two(3, 6, 13), E: row(3, 1, 2, 3, 4, 6, 7, 8, 9),
    gate: { name: 'Water Gate', look: 'portcullis', tiles: [[5, 6], [6, 6]], winch: [1, 5], hp: 6, h: 3 }, mood: 'rgba(255,214,150,.08)' }));

  // the canal streets: long and narrow, houses down both banks, a knee-deep ford between two bridges
  city('sg_river_cities_2', { name: 'Gildhaven: the canal streets', size: [9, 20], depth: (q, y) => y === 9 || y === 10 ? 1 : 3,
    ground: g => { g.fill(0, 8, 0, 5, 3); g.fill(0, 8, 6, 19, 1); g.fill(4, 5, 6, 17, 'w'); g.pave(0, 8, 0, 19); g.stairs(3, 8, 1.5, 'n', 3); g.stairs(6, 8, 1.5, 'n', 3); },
    bridges: [...planks(4, 5, 12, 12, 1), ...planks(4, 5, 16, 16, 1)],
    blocks: [B('chapel', 0, 3, 0, 2, 's', 6), ...up(4, 2, 3, 3), B('hall', 5, 8, 0, 2, 's', 6, { cloth: BLUE }), B('brick', 0, 2, 6, 8, 'n', 3.5, { up: 0 }), B('house', 7, 8, 6, 8, 'n', 3.5, { up: 0 }), B('cot', 0, 2, 13, 15, 's', 3.5, { m: 'rtile' }), ...up(3, 15, 1), B('store', 7, 8, 13, 15, 's', 3.5), ...up(6, 15, 1)],
    props: [[1, 1, '#'], [7, 1, '#'], [1, 7, '#'], [8, 7, '#'], [1, 14, '#'], [3, 10, 'L'], [6, 11, 'L'], [0, 10, 'V'], [8, 10, '3'], [0, 12, 'c'], [8, 17, 'V'], [0, 17, '4'], [0, 5, 'L'], [8, 19, 'c'], [6, 18, 'L']],
    P: two(2, 5, 18), E: span(4, 0, 7), mood: 'rgba(255,214,150,.08)' });

  // the merchants' ward: a hexagon round the guildhall's steps and the basin
  city('sg_river_cities_3', { name: "Gildhaven: the merchants' ward", size: [13, 14], cut: [4, 3], depth: 1,
    ground: g => { g.fill(0, 12, 0, 4, 3); g.fill(0, 12, 5, 13, 1); g.fill(8, 11, 8, 10, 'w'); g.pave(0, 12, 0, 13); for (const q of [5, 6, 7]) g.stairs(q, 7, 1.5, 'n', 3); g.stairs(12, 7, 1.5, 'n', 3); },
    bridges: planks(8, 11, 9, 9, 1),
    blocks: [B('hall', 1, 7, 0, 2, 's', 6, { cloth: BLUE }), ...up(8, 2, 3, 3), B('store', 9, 11, 5, 6, 'n', 3.5), B('house', 1, 4, 5, 7, 'n', 3.5, { up: 0 })],
    props: [[3, 1, '#'], [6, 1, '#'], [2, 6, '#'], [10, 5, '#'], [0, 3, 'n'], [9, 3, 'n'], [4, 9, '3'], [6, 10, '4'], [3, 10, 'V'], [7, 8, 'L'], [4, 4, 'L'], [11, 12, 'c'], [12, 11, 't'], [12, 13, 't'], [1, 9, 't'], [11, 4, 't']],
    P: span(13, 4, 11), E: row(3, 1, 2, 3, 4, 5, 6, 7, 8), mood: 'rgba(255,214,150,.08)' });

  // ======================= Vol'Dun =======================
  // the pilgrims' gate: three garden terraces up to the wall of the pale city
  city('sg_voldun_1', Object.assign(winch(2, 7), { name: "Vol'Dun: the pilgrims' gate", theme: 'highland', size: [12, 18],
    ground: g => { g.fill(0, 11, 0, 8, 5); g.fill(0, 11, 9, 11, 4); g.fill(0, 11, 12, 14, 2); g.pave(0, 11, 0, 8); g.pave(5, 6, 9, 17); g.pave(0, 11, 17, 17); g.stairs(3, 6, 5.5, 'w', 4, 8); g.stairs(8, 6, 5.5, 'e', 4, 8);
      for (const q of [5, 6]) { g.stairs(q, 9, 4.5, 'n', 1); g.stairs(q, 14, 2.5, 'n', 3); g.stairs(q, 17, .5, 'n', 3); } },
    blocks: [B('wall', 0, 3, 7, 8, 'flat', 8, { cloth: VIOLET }), B('tower', 4, 4, 7, 8, 'flat', 9, { win: 0 }), B('tower', 7, 7, 7, 8, 'flat', 9, { win: 0 }), B('wall', 8, 11, 7, 8, 'flat', 8, { cloth: VIOLET }),
      B('croft', 0, 2, 9, 10, 's', 5.5, { door: 0 }), B('heap', 3, 3, 10, 10, 'flat', 5), B('chapel', 6, 10, 0, 2, 's', 8), ...up(5, 2, 5, 3), B('slate', 0, 3, 0, 2, 's', 7.5), ...up(4, 2, 5), B('barn', 9, 11, 9, 11, 's', 6), ...up(8, 11, 4)],
    props: [[2, 1, '#'], [8, 1, '#'], [0, 4, 't'], [10, 4, '2'], [5, 4, 'L'], [1, 13, 't'], [3, 13, 't'], [9, 13, 't'], [11, 14, 't'], [8, 12, '"'], [2, 14, '"'], [10, 16, 't'], [8, 15, 'b'], [0, 15, 't'], [4, 11, 'L'], [7, 11, 'L'], [11, 0, 't'], [4, 0, 't']],
    P: two(1, 4, 16), E: row(4, 1, 2, 3, 4, 6, 7, 8, 9),
    gate: { name: "Pilgrims' Gate", look: 'wrought', tiles: [[5, 8], [6, 8]], winch: [2, 7], hp: 6, h: 3 }, mood: 'rgba(214,210,255,.08)' }));

  // the switchback lanes: long and narrow, four streets one above the other, the stair at the other end each time
  city('sg_voldun_2', { name: "Vol'Dun: the switchback lanes", size: [9, 20],
    ground: g => { g.fill(0, 8, 0, 3, 8); g.fill(0, 8, 4, 7, 6); g.fill(0, 8, 8, 11, 4); g.fill(0, 8, 12, 15, 2); g.pave(0, 8, 0, 19); g.stairs(8, 18, .5, 'n', 3); g.stairs(0, 14, 2.5, 'n', 3); g.stairs(8, 10, 4.5, 'n', 3); g.stairs(0, 6, 6.5, 'n', 3); },
    blocks: [B('chapel', 3, 7, 0, 1, 'flat', 11, { cloth: VIOLET }), ...up(2, 1, 8), B('slate', 1, 4, 4, 6, 'n', 8.5), B('house', 5, 7, 4, 6, 'n', 8.5, { up: 0 }), ...up(8, 6, 6), ...up(0, 10, 4), B('brick', 1, 3, 8, 10, 'n', 6.5, { up: 0, m: 'rslate' }), B('slate', 4, 7, 8, 10, 'n', 6.5), B('house', 1, 4, 12, 14, 'n', 4.5, { up: 0 }), B('croft', 5, 7, 12, 14, 'n', 4.5, { m: 'rslate' }), ...up(8, 14, 2), B('slate', 0, 2, 16, 18, 'n', 2.5)],
    props: [[2, 5, '#'], [6, 5, '#'], [2, 9, '#'], [6, 9, '#'], [3, 13, '#'], [6, 13, '#'], [1, 17, '#'], [8, 0, 't'], [8, 4, 'V'], [0, 8, 'b'], [8, 12, 't'], [0, 1, 't'], [0, 2, 'L'], [8, 7, 'V'], [4, 11, 'L'], [4, 15, 'L'], [0, 11, 'V'], [0, 15, 'c'], [5, 16, '1'], [0, 19, 'c']],
    P: span(19, 1, 8), E: row(7, 0, 1, 2, 3, 4, 5, 6, 7), mood: 'rgba(214,210,255,.08)' });

  // the Sunwheel cloister: an arcade to walk on, all round a garden court
  const ARC = { win: 'arch_window', crenel: 0, door: 0 };
  city('sg_voldun_3', { name: "Vol'Dun: the Sunwheel cloister", theme: 'highland', size: [14, 14], cut: [3, 0],
    ground: g => { g.fill(0, 13, 0, 13, 1); g.pave(0, 13, 0, 3); g.pave(0, 13, 10, 13); g.pave(0, 2, 0, 13); g.pave(11, 13, 0, 13); g.pave(6, 7, 3, 10); },
    blocks: [B('chapel', 3, 9, 0, 1, 's', 3.5, { cloth: VIOLET }), ...up(10, 1, 1), B('tower', 12, 13, 0, 1, 'flat', 9), B('wall', 2, 5, 3, 3, 'flat', 3.5, ARC), B('wall', 8, 11, 3, 3, 'flat', 3.5, ARC), B('wall', 2, 2, 4, 9, 'flat', 3.5, ARC), B('wall', 11, 11, 4, 9, 'flat', 3.5, ARC), B('wall', 2, 5, 10, 10, 'flat', 3.5, ARC), B('wall', 8, 11, 10, 10, 'flat', 3.5, ARC),
      ...up(1, 8, 1), ...up(12, 8, 1)],
    shut: [[12, 0], [13, 0], [12, 1], [13, 1]],
    props: [[5, 6, '2'], [8, 6, '2'], [4, 5, 't'], [9, 8, 't'], [3, 8, '"'], [9, 5, '"'], [4, 8, 'b'], [6, 1, '#'], [0, 3, 't'], [0, 6, 'L'], [13, 5, 'L'], [13, 10, 't'], [3, 12, 't'], [10, 12, 'c'], [11, 2, 'V'], [0, 1, 't']],
    P: span(13, 3, 10), E: row(3, 2, 3, 4, 5, 8, 9, 10, 11), mood: 'rgba(214,210,255,.08)' });

  // ======================= Outlaw's Rest =======================
  // the gauntlet: a log wall in the forest, its gate off to one side, a stream below, a bluff to climb by the west end
  city('sg_outlaws_rest_1', Object.assign(winch(5, 6), { name: "Outlaw's Rest: the gauntlet", theme: 'forest', size: [13, 15], cut: [3, 0], depth: 1,
    ground: g => { g.fill(0, 12, 0, 14, 1); g.fill(0, 12, 10, 10, 'w'); g.fill(0, 1, 7, 8, 2); g.path(8, 9, 0, 14); g.stairs(6, 5, 1.5, 'w', 4, 4); },
    bridges: planks(8, 9, 10, 10, 1),
    blocks: [B('logs', 0, 6, 6, 6, 'flat', 4), B('logs', 7, 7, 6, 6, 'flat', 5), B('logs', 10, 10, 6, 6, 'flat', 5), B('logs', 11, 12, 6, 6, 'flat', 4), B('barn', 1, 5, 0, 1, 's', 3, { low: 'logs', m: 'rthat' }), ...up(6, 1, 1), B('heap', 11, 11, 5, 5, 'flat', 3), B('heap', 11, 11, 4, 4, 'flat', 2)],
    props: [[0, 0, 'T'], [11, 0, 'T'], [12, 2, 't'], [0, 3, 'e'], [2, 3, 'e'], [7, 3, 'f'], [7, 6, 'n'], [10, 6, 'n'], [10, 2, 'c'], [3, 8, 't'], [5, 9, 't'], [1, 9, 'b'], [6, 8, 'Q'], [12, 8, 'T'], [11, 9, 't'], [2, 11, 't'], [3, 13, 'T'], [11, 12, 't'], [12, 14, 'T'], [5, 11, 'r'], [12, 11, 'U']],
    P: two(6, 9, 13), E: row(2, 1, 2, 3, 4, 5, 6, 7, 9),
    gate: { name: 'Stockade Gate', look: 'chained', tiles: [[8, 6], [9, 6]], winch: [5, 6], hp: 6, h: 3 }, mood: 'rgba(255,170,90,.07)' }));

  // the camp: a hexagon of forest with the fire in its hollow and the wagons round it
  city('sg_outlaws_rest_2', { name: "Outlaw's Rest: the camp", theme: 'forest', size: [14, 14], cut: [4, 4],
    ground: g => { g.fill(0, 13, 0, 13, 2); g.fill(4, 9, 6, 9, 1); g.path(6, 7, 3, 13); g.ramp(6, 10, 1.5, 's', 1); g.ramp(7, 10, 1.5, 's', 1); g.ramp(6, 5, 1.5, 'n', 1); g.ramp(7, 5, 1.5, 'n', 1); },
    blocks: [B('barn', 0, 4, 0, 2, 's', 4.5, { low: 'logs', m: 'rthat' }), ...up(5, 2, 2), B('logs', 11, 12, 6, 7, 'flat', 5), ...up(10, 7, 2), B('cot', 1, 2, 7, 9, 's', 4.5), ...up(3, 9, 2)],
    props: [[6, 7, 'f'], [4, 6, '{'], [9, 6, '{'], [9, 9, '{'], [4, 9, 'c'], [5, 7, 'Q'], [8, 8, 'Q'], [7, 9, 'V'], [8, 1, 'e'], [9, 3, 'e'], [10, 4, 'e'], [12, 4, 'T'], [12, 7, 'n'], [0, 5, 'U'], [13, 9, 't'], [11, 10, 'T'], [12, 12, 't'], [4, 12, 't'], [3, 11, 'T'], [10, 12, 'U'], [2, 1, '#'], [6, 0, 't'], [7, 0, 'T'], [0, 8, 't']],
    P: two(5, 8, 12), E: row(3, 1, 2, 3, 4, 5, 6, 7, 8), mood: 'rgba(255,170,90,.07)' });

  // the hollow oak: a timber deck built round the greatest trunk in the forest
  const BARK = { low: 'bark', m: 'bark' };
  city('sg_outlaws_rest_3', { name: "Outlaw's Rest: the hollow oak", theme: 'forest', size: [14, 17], cut: [4, 3],
    ground: g => { g.fill(0, 13, 0, 13, 1); g.path(6, 7, 10, 16); },
    blocks: [B('logs', 6, 7, 6, 7, 'flat', 7, BARK), B('logs', 4, 9, 4, 5, 'flat', 4), B('logs', 4, 9, 8, 9, 'flat', 4), B('logs', 4, 5, 6, 7, 'flat', 4), B('logs', 8, 9, 6, 7, 'flat', 4), ...up(3, 8, 1), ...up(10, 6, 1), B('cot', 0, 2, 2, 4, 's', 3.5), ...up(3, 4, 1), B('barn', 10, 12, 9, 11, 's', 3.5, { low: 'logs', m: 'rthat' }), ...up(9, 11, 1)],
    shut: [[6, 6], [7, 6], [6, 7], [7, 7]],
    props: [[6, 7, 'T'], [7, 6, 'T'], [5, 8, 'n'], [9, 9, 'n'], [4, 1, 'T'], [8, 1, 'T'], [0, 0, 't'], [6, 2, 'e'], [11, 3, 't'], [12, 5, 'T'], [0, 6, 'T'], [1, 8, 't'], [2, 10, 'Q'], [4, 11, 't'], [3, 12, 'T'], [13, 8, 't'], [8, 11, 'c'], [12, 13, 't'], [11, 15, 'T'], [3, 14, 't'], [9, 13, 'b'], [12, 14, 'U'], [13, 11, 't'], [1, 3, '#'], [10, 2, 'V']],
    P: span(16, 4, 11), E: span(4, 4, 9).concat([[4, 5], [5, 5]]), mood: 'rgba(255,170,90,.07)' });
})();
