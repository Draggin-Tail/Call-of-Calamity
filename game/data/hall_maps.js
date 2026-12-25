/* The four indoor siege finals (user, 2026-12-25: "rebuild the other maps"; design/city_maps.md): leaning boards like every battle map, in a corner of two
   straight walls, drawn by game/rooms.js with the painted furniture. The back wall is row 0; the right wall is the column after the floor's last.
   rows: the floor from row 1 on, letters as in room_maps.js ('=' a table along the row, '|' one up the lean); at(q, y): its height; steps: g.stairs.
   back and right: the walls, one letter a hex, read from the left and from the back. Both show from the battle camera; turned, a wall is cut away. */
(function () {
  'use strict';
  const { city } = window.GAME_CITY, M = window.GAME_DATA.maps, S3 = Math.sqrt(3), AS = { '=': 'E', '|': 'E' }, WARM = '255,200,120', MOON = '130,170,255';
  const LIGHT = { f: [1, 3.2, '255,150,60', .32], s: [1.4, 2.4, '255,190,100', .24], k: [1, 4.2, '150,130,255', .34], '=': [1, 1.7, '255,185,95', .15], '|': [1, 1.7, '255,185,95', .15] };
  const WALL = { c: [2.2, 2.6, '255,180,90', .26], H: [.7, 3, '255,130,50', .26] };
  function hall(id, d) {
    const W = d.rows[0].length, H = d.rows.length, N = H + 1, T = N + (d.front ? 1 : 0), odd = (T - 1) & 1, off = y => (T - 1 - y + odd - (y & 1)) / 2, props = [], furn = {}, glow = [], ch = (q, y) => (d.rows[y - 1] || '')[q];
    d.rows.forEach((r, i) => { const y = i + 1; if (r.length !== W) throw new Error(id + ': row ' + y); [...r].forEach((c, q) => { if (c === '.') return; props.push([q, y, AS[c] || c]); const same = (a, b) => ch(a, b) === c, k = (q + off(y)) + ',' + y;
      if (c === '=') furn[k] = { way: 'q', a: same(q - 1, y), z: same(q + 1, y), set: d.set, pic: d.top }; else if (c === '|') furn[k] = { way: 'y', a: same(q, y + 1), z: same(q, y - 1), set: d.set, pic: d.top };
      else if (c === 'Z' || c === 'j') furn[k] = { wall: q === W - 1 && y > 1 ? 'right' : 'back', v: c === 'j' ? 1 : q < W / 2 ? 1 : 3 }; // its back to the wall
      if (LIGHT[c]) glow.push([q, y, ...LIGHT[c]]); }); });
    if (d.back.length !== W || d.right.length !== H || d.front && d.front.length !== W) throw new Error(id + ': walls ' + d.back.length + ', ' + d.right.length);
    [...d.back].forEach((c, q) => { if (WALL[c]) glow.push([q, 1, ...WALL[c]]); }); [...d.right].forEach((c, y) => { if (WALL[c]) glow.push([W - 1, y + 1, ...WALL[c]]); });
    for (const [q, y, c, r, a] of d.beams || []) glow.push([q, y, 0, r, c, a]);
    const wall = (side, x, y, plan, z) => ({ x, y, roof: ['flat', d.h], low: 'ash', m: 'ash', room: { side, look: d.look, plan, z } }), shut = [];
    for (let q = 0; q < W; q++) shut.push([q, 0]); for (let y = 1; y < N; y++) shut.push([W, y]); if (d.front) for (let q = 0; q < W; q++) shut.push([q, N]);
    city(id, { name: d.name, theme: d.theme, size: [W + 1, T], depth: 1, cut: d.cut, gone: [[W, W, 0, 0], ...d.front ? [[W, W, N, N]] : [], ...d.gone || []], mood: d.mood, glow, furn, props, shut,
      landmarks: (d.marks || []).map(([k, q, y]) => ({ k, x: q, y, dx: 0, under: [[q + off(y), y]] })),
      rugs: (d.runner ? [d.runner].map(([q, y0, y1, w]) => ({ runner: true, u: (q + (T - 1 + odd) / 2) * S3, v0: y0 * 1.5 - .6, v1: y1 * 1.5 + .75, w: w * S3 })) : []).concat((d.rugs || []).map(([pic, q, y, way, l, w]) => ({ pic, way, l: l * S3, w: w * S3, u: (q + (T - 1 - y + odd) / 2) * S3, v: y * 1.5 }))),
      ground: g => { for (let q = 0; q <= W; q++) g.fill(q, q, 0, 0, d.at(Math.min(q, W - 1), 1)); for (let y = 1; y < N; y++) g.fill(W, W, y, y, d.at(W - 1, y)); if (d.front) for (let q = 0; q < W; q++) g.fill(q, q, N, N, d.at(q, N - 1)); // the walls stand on the floor beside them
        for (let y = 1; y < N; y++) for (let q = 0; q < W; q++) g.fill(q, q, y, y, d.at(q, y)); if (d.steps) d.steps(g); },
      blocks: [wall('back', [0, W - 1], [0, 0], d.back, [...d.back].map((_, q) => d.at(q, 1))), wall('right', [W, W], [1, N - 1], d.right, [...d.right].map((_, y) => d.at(W - 1, y + 1))), ...d.front ? [wall('front', [0, W - 1], [N, N], d.front, [...d.front].map((_, i) => d.at(W - 1 - i, N - 1)))] : []],
      P: d.P, E: d.E });
    if (d.runner) M[id].rugColor = ['rgb(190,84,40)', '#e3b455'];
    if (d.kind) { const by = {}; for (let y = 1; y < N; y++) for (let q = 0; q < W; q++) { const k = !M[id].slopes.some(t => t[0] === q + off(y) && t[1] === y) && d.kind(q, y); if (k) (by[k] || (by[k] = [])).push([q + off(y), y]); } M[id].buildings.push(...Object.entries(by).map(([kind, tiles]) => ({ kind, tiles }))); }
  }
  const row = (y, ...q) => q.map(x => [x, y]), span = (y, a, b) => Array.from({ length: b - a + 1 }, (_, i) => [a + i, y]);

  // Crown Keep: the throne hall (user, 2026-12-11 and 2026-12-25). One orange runner climbs from the great doors to the throne under tall windows of
  // gold lattice and sun banners; a gallery down each side looks on to it. The two winged statues (4, 1; 8, 1) and the griffins (3, 17; 9, 17) wait for painted art: `marks`
  hall('sg_crown_keep_4', { name: 'Crown Keep: the throne hall', theme: 'hall', h: 9.6, look: { m: 'pale', cloth: '#7d2b2b' },
    at: (q, y) => y <= 3 ? (q >= 3 && q <= 9 ? 5 : 4) : y <= 8 ? 4 : y <= 12 && (q <= 1 || q >= 11) ? 4 : y <= 16 ? 2 : 1,
    kind: (q, y) => (q >= 2 && q <= 10) || y <= 8 ? ((q - y) % 3 + 3) % 3 ? 'octw' : 'octg' : 'veined', // the pale chequered floor
    steps: g => { for (let q = 4; q <= 8; q++) { g.stairs(q, 4, 4.5, 'n', 1); g.stairs(q, 17, 1.5, 'n', 1); } for (let q = 5; q <= 7; q++) g.stairs(q, 11, 2.5, 'n', 3); for (const q of [0, 1, 11, 12]) g.stairs(q, 15, 2.5, 'n', 3); },
    rows: ['......j......', '.............', '...s.....s...', '.............', '..z.......z..', '.............', '.............', '...f.....f...', '.............', '.............', '.............',
      '...z.....z...', '.............', '.............', '...z.....z...', '.............', '.............', '.............'],
    back: '.LULLULULLUL.', right: '.LUL.LUL.LUL.LUL.L', front: '.LUL..NN.LUL.', runner: [6, 2, 18, 1.7],
    beams: [[6, 2, WARM, 4, .2], [9, 7, WARM, 3, .12], [6, 13, WARM, 4, .1]], mood: 'rgba(255,214,150,.07)', P: span(18, 2, 9), E: [...span(2, 3, 9), [6, 3]] });

  // Gildhaven: the counting hall. Clerks' long tables on the floor, the partners' gallery over them, a lower one down the side
  hall('sg_river_cities_4', { name: 'Gildhaven: the counting hall', theme: 'counting', h: 7.6, set: 'ledger', look: { m: 'bplas', beam: 1, wain: 'wood', cloth: '#1f3f6e', hearth: 3 },
    at: (q, y) => y <= 2 ? 3 : q <= 1 && y <= 9 ? 2 : 1, steps: g => { for (const q of [9, 10]) g.stairs(q, 5, 1.5, 'n', 3); for (const q of [0, 1]) g.stairs(q, 10, 1.5, 'n', 1); },
    rows: ['...Z....Z..', '...........', '...........', '....|......', '.s..|..|...', '....|..|...', '....|..|...', '.......|...', '...........', '...........', '...........', '...........', '..........V', '...........'],
    back: 'SSWB.SS.BWS', right: '..B.SS.HH.WSB.', rugs: [['rug_1', 5.6, 10.8, 'q', 5, 3]], beams: [[5, 6, WARM, 4, .16]], mood: 'rgba(30,22,48,.14)', P: span(14, 1, 8), E: span(1, 4, 7).concat(span(2, 2, 5)) });

  // Vol'Dun: the orrery chamber. Two round steps up to the light in the middle, the way round it open
  const far = (q, y, a, b) => Math.max(Math.abs(q - a), Math.abs(y - b), Math.abs(q - a - y + b));
  hall('sg_voldun_4', { name: "Vol'Dun: the orrery chamber", theme: 'wardhall', h: 7, look: { m: 'viash', pier: 3, cloth: '#4a2a72' }, at: (q, y) => { const r = far(q, y, 5, 7); return r <= 2 ? 2 : r <= 4 ? 1 : 0; },
    rows: ['...........', '...........', '...........', '...o.......', '...........', '...........', '.....k.....', '...........', '...........', '.......o...', '...........', '...........', 'z.........z', '...........'],
    back: 'BWWcWWBWWcB', right: 'BWWcWWBWWcWWB.', rugs: [['rug_round_0', 5, 7, 'q', 3.7, 3.7], ['rug_1', 5.4, 13, 'y', 2.6, 2]], beams: [[5, 7, '150,130,255', 5, .26], [2, 2, MOON, 2.4, .14], [9, 4, MOON, 2.4, .14]], mood: 'rgba(16,14,52,.24)', P: span(14, 1, 8), E: span(1, 1, 8) });

  // Outlaw's Rest: the hollow. A plank floor inside the great oak, the chiefs' step at the back, one long board before the fire
  hall('sg_outlaws_rest_4', { name: "Outlaw's Rest: the hollow", theme: 'counting', h: 5.8, set: 'food', top: 'table_rough_0', cut: [4, 0], look: { m: 'bark', pier: 0, cloth: '#7d2b2b', hearth: 0 }, at: (q, y) => y <= 4 ? 1 : 0,
    rows: ['............', '............', '..........V.', '............', '............', '............', '............', '...======...', '............', '.V..........', '...........c', '............', '............'],
    back: '.BcSB..BSc.B', right: '.c...BHH.B.c.', rugs: [['rug_3', 5, 2.5, 'q', 5, 2.4], ['rug_round_1', 5.6, 11, 'q', 3.4, 3.4]], beams: [[6, 8, '255,150,70', 4.5, .24], [5, 2, '255,170,90', 3, .14]], mood: 'rgba(40,16,6,.24)', P: span(13, 4, 11), E: span(2, 2, 9) });
})();
