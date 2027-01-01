/* Indoor story rooms (user, 2026-12-24; design/city_maps.md): an upright floor before one long wall, seen straight on (angle 0) like every story scene.
   Drawn by game/rooms.js with the painted furniture. Loaded after story_cities.js. Scenes keep the columns and rows they were written with
   ([column, row] is [q, y] of the rows below; the back wall is one row further back: `org`). Keep the tiles the scenes use open (tests/tscenes.js).
   rows: '.' floor, a prop letter, '=' a table along the row, '|' one up the board, 'm' a pew, 'A' an altar, 'P' a chair facing down the board, 'q' one facing left.
   back: the wall, one letter a hex, read from the left: S bookcase, W window, G stained glass, B hanging, c candles, D door,
   HH hearth, TT the tithe door, '.' bare. rugs: [picture, q, y, way, length, width] (its middle, in hexes; way 'q' along the row, 'y' up the board). */
(function () {
  'use strict';
  const { city } = window.GAME_CITY, M = window.GAME_DATA.maps, S3 = Math.sqrt(3);
  const LIGHT = { f: [1, 3.2, '255,150,60', .32], s: [1.4, 2.4, '255,190,100', .24], k: [1, 4.2, '90,240,215', .34], A: [1.2, 2.4, '255,215,150', .24], O: [1.2, 1.5, '255,185,95', .16], '=': [1, 1.7, '255,185,95', .15], '|': [1, 1.7, '255,185,95', .15] };
  const WALL = { c: [2.2, 2.6, '255,180,90', .26], H: [.7, 3, '255,130,50', .26], T: [1.7, 2.8, '90,235,200', .28] };
  const AS = { '=': 'E', '|': 'E', A: 'a', q: 'P' };
  function room(id, d) {
    const W = d.rows[0].length, H = d.rows.length, props = [], furn = {}, glow = [], N = H + 1, st = q => q;
    const ch = (q, y) => (d.rows[y] || '')[q];
    d.rows.forEach((r, y) => { if (r.length !== W) throw new Error(id + ': row ' + y); [...r].forEach((c, q) => { if (c === '.' || c === '~') return; props.push([q, y + 1, AS[c] || c]);
      const same = (a, b) => ch(a, b) === c, k = st(q, y + 1) + ',' + (y + 1);
      if ('=mA'.includes(c)) furn[k] = { way: 'q', a: same(q - 1, y), z: same(q + 1, y), set: d.set, pic: d.top }; else if (c === '|') furn[k] = { way: 'y', a: same(q, y + 1), z: same(q, y - 1), set: d.set, pic: d.top };
      else if (c === 'P' || c === 'q') furn[k] = { flip: c === 'q' };
      if (LIGHT[c]) glow.push([q, y + 1, ...LIGHT[c]]); }); });
    const plan = (s, n) => { if (s.length !== n) throw new Error(id + ': a wall of ' + s.length + ', not ' + n); return s; }, floor = d.floor || (() => 0);
    [...plan(d.back, W)].forEach((c, q) => { if (WALL[c]) glow.push([q, 1, ...WALL[c]]); }); 
    for (const [q, y, c, r, a] of d.beams || []) glow.push([q, y + 1, 0, r || 2.4, c, a || .18]); // light falling on the floor
    const open = []; // nobody fights here, but every map has its eight starts a side: the open floor nearest the front
    for (let y = H - 1; y >= 0; y--) for (let q = 0; q < W; q++) if (ch(q, y) === '.' && !floor(q, y) && !(d.stairs && q === W - 1)) open.push([q, y + 1]);
    const wall = (side, x, y, pl, z) => ({ x, y, roof: ['flat', d.h], low: 'ash', m: 'ash', room: { side, look: d.look, plan: pl, z } });
    city(id, { name: d.name, theme: d.theme, size: [W, N], upright: true, depth: 1, org: 1, mood: d.mood, glow, furn, props,
      rugs: (d.rugs || []).map(([pic, q, y, way, l, w]) => ({ pic, way, l: l * S3, w: w * S3, u: (q + .25) * S3, v: (y + 1) * 1.5 })),
      ground: g => { for (let y = 0; y < H; y++) for (let q = 0; q < W; q++) { if (ch(q, y) === '~') g.fill(q, q, y + 1, y + 1, 'w'); else if (floor(q, y)) g.fill(q, q, y + 1, y + 1, floor(q, y)); } if (d.stairs) d.stairs((q, y, ...r) => g.stairs(q, y + 1, ...r)); },
      blocks: [wall('back', [0, W - 1], [0, 0], d.back, [...d.back].map((_, q) => floor(q, 0)))],
      P: open.slice(0, 8), E: open.slice(8, 16) });
    Object.assign(M[id], { scene: true });
  }
  const HALL = { m: 'dkash', pier: 3 }, HOME = { m: 'bplas', beam: 1, wain: 'wood', hearth: 0 };
  const MOON = '130,170,255', WARM = '255,200,120';

  // Gildhaven: the counting floor, rows of clerks' desks under the Factor's gallery, Marsh's own desk at the front
  room('scn_counting_floor', { name: 'The counting floor', theme: 'counting', h: 6.2, set: 'ledger', look: { m: 'bplas', beam: 1, wain: 'wood', cloth: '#1f3f6e' }, floor: (q, y) => y < 2 ? 2 : 0, stairs: s => s(11, 5, .5, 'n', 4),
    rows: ['c.==....V..c',
           '............',
           '..z.....z...',
           '.P......P...',
           '.==.==.==...',
           '....P.......',
           '.==.==.==..c',
           '............',
           '...........V',
           '.....==.....',
           '...........c',
           '............'],
    back: 'SSWSSBBSSWSS', rugs: [['rug_1', 5.5, 7.4, 'q', 6, 3.6]], mood: 'rgba(30,22,48,.20)',
    beams: [[3, 5, WARM, 3, .13], [8, 5, WARM, 3, .13], [10, 7, MOON, 2.2, .15]] });

  // Vol'Dun: the Ward-Hall, a ring of grey stones round the one that glows, the Archon's gallery behind
  room('scn_ward_hall', { name: 'The Ward-Hall', theme: 'wardhall', h: 6.6, look: { m: 'viash', pier: 3, cloth: '#4a2a72' }, floor: (q, y) => y < 2 ? 2 : 0, stairs: s => s(11, 5, .5, 'n', 4),
    rows: ['o..........o',
           '............',
           '............',
           '..f......f..',
           '.....S.S....',
           '............',
           '....S.k.S...',
           '............',
           '.....S.S....',
           'z..........z',
           '............',
           '............'],
    back: 'BWWBWWBWWBWW', rugs: [['rug_round_0', 6, 6, 'q', 6.4, 6.4], ['rug_1', 5.2, 10.2, 'y', 3, 2.2]], mood: 'rgba(16,14,52,.28)',
    beams: [[6, 6, '120,255,215', 4.5, .2], [3, 1, MOON, 2.4, .14], [8, 1, MOON, 2.4, .14]] });

  // Deepdelve: the hall of pillars, a small plain door in its near wall, and a chair beside the door (the capital's first scene)
  room('scn_deepdelve_hall', { name: 'The hall of pillars', theme: 'wardhall', h: 6.6, look: { m: 'dkash', pier: 3 },
    rows: ['............',
           '........P...',
           'z..........z',
           '............',
           '..z.....z...',
           '............',
           'f..........f',
           '..z..z..z...',
           '............',
           '............',
           '..z..z..z..z',
           '............'],
    back: '.c..D..c..c.', mood: 'rgba(40,26,14,.24)', beams: [[4, 1, WARM, 2.6, .2], [8, 4, WARM, 2.2, .14]] });

  // Hearthstone Priory: a plain warm room, a table, the hearth, one candle in the window
  room('scn_priory', { name: 'Hearthstone Priory', theme: 'parlor', h: 3.9, top: 'table_1', set: 'food', look: HOME,
    rows: ['Zs....QPs.',
           '..........',
           '..........',
           '.........O',
           '...==.....',
           '.........V',
           '.........V',
           '..........',
           '.........c',
           '..........'],
    back: '.WSSHH.WSc', rugs: [['rug_3', 4.4, 2.4, 'q', 5, 2.6], ['rug_round_1', 4.6, 7, 'q', 3.6, 3.6]], mood: 'rgba(36,22,52,.24)',
    beams: [[1, 2, MOON, 1.8, .14], [7, 2, MOON, 1.8, .14]] });

  // Gildhaven: the green room, a long table with the Factor behind it
  room('scn_green_room', { name: 'The green room', theme: 'greenroom', h: 4.4, set: 'food', look: { m: 'gplas', beam: 0, wain: 'wood', cloth: '#1d5a3c', hearth: 2 },
    rows: ['O........Z',
           '.s......s.',
           '..........',
           '...====...',
           '..........',
           '..........',
           '.........q',
           '.........E',
           '.........q',
           '..........'],
    back: 'SWSBHHBSWS', rugs: [['rug_1', 4.5, 3.6, 'q', 6.6, 3.8]], mood: 'rgba(14,30,34,.2)',
    beams: [[1, 2, MOON, 1.8, .12], [4, 4, WARM, 3, .12]] });

  // Millstream: the chapel, coloured glass on both sides, pews either side of the aisle, a soup table before the altar
  room('scn_chapel', { name: 'The chapel', theme: 'chapel', h: 6, top: 'table_rough_0', set: 'soup', look: { m: 'ash', pier: 3, cloth: '#7d2b2b' },
    rows: ['...s....s...',
           '.....A......',
           '..f......f..',
           '...==.......',
           '..mmm..mmm..',
           '............',
           '..mmm...mm..',
           '............',
           '........mmm.',
           '............',
           '........mmm.',
           '............'],
    back: 'cGBGGGGGGBGc', rugs: [['rug_0', 5.5, 3.8, 'y', 3.6, 1.9], ['rug_0', 5.5, 7.4, 'y', 3.6, 1.9], ['rug_0', 5.5, 11, 'y', 3.6, 1.9]], mood: 'rgba(30,24,60,.18)',
    beams: [[8, 3, '90,140,255', 2.2], [9, 5, '240,180,70', 2.2], [8, 7, '235,80,90', 2.2], [9, 9, '90,200,140', 2.2], [5, 1, '255,225,160', 3, .2]] });

  // Crown Keep: the Steward's room, books to the ceiling, the desk below the step
  room('scn_steward_room', { name: 'The Steward\'s room', theme: 'library', h: 5.2, set: 'ledger', look: { m: 'dkash', wain: 'wood', cloth: '#7d2b2b' }, floor: (q, y) => y < 1 ? 1 : 0, stairs: s => { for (let q = 0; q < 10; q++) s(q, 1, .5, 'n', 1); },
    rows: ['c........s',
           '..........',
           '...P.....O',
           '...===....',
           '..........',
           '..........',
           '.........P',
           '.........f',
           '..........',
           '..........'],
    back: 'SSSWWSBSSS', rugs: [['rug_0', 4.5, 4, 'q', 6, 4]], mood: 'rgba(26,18,48,.24)', beams: [[4, 2, MOON, 2.6, .2], [8, 5, MOON, 2, .16]] });

  // Gildhaven: the Partners' long table before the fire
  room('scn_long_table', { name: 'The long table', theme: 'hall', h: 5.6, set: 'food', look: { m: 'dkash', pier: 0, beam: 1, wain: 'wood', cloth: '#1f3f6e', hearth: 3 },
    rows: ['Z.s......s.Z',
           '............',
           '............',
           '..========..',
           '............',
           '...........P',
           '............',
           '...........f',
           '............',
           '............',
           '...........V',
           '............'],
    back: 'WBSW.HH.WSBW', rugs: [['rug_0', 3.6, 3.2, 'q', 4.4, 3.2], ['rug_0', 8, 3.2, 'q', 4.4, 3.2], ['rug_0', 5.4, 8, 'y', 5, 2.4]], mood: 'rgba(24,20,52,.2)',
    beams: [[8, 4, MOON, 2, .13], [9, 9, MOON, 2, .13]] });

  // Under Vol'Dun: the tithe door, the slot where the books go in
  room('scn_tithe_door', { name: 'The tithe door', theme: 'undercroft', h: 4.8, look: { m: 'dkbrick', cloth: '#4a2a72' },
    rows: ['cV.z..z.Vc',
           '.z...O..z.',
           '..........',
           '.f......f.',
           '..........',
           '.z......z.',
           '..........',
           '.........x',
           '..........',
           '.........c'],
    back: '.cB.TT.Bc.', rugs: [['rug_1', 4.6, 3.4, 'y', 3.4, 2.1], ['rug_1', 4.6, 7, 'y', 3.4, 2.1]], mood: 'rgba(10,12,44,.32)',
    beams: [[4, 6, '255,180,100', 3, .12]] });

  // Vol'Dun: the Inner Circle, a ring of tables, fires all round, no windows.
  room('scn_inner_circle', { name: 'The Inner Circle', theme: 'circle', h: 5.6, set: 'arcane', look: { m: 'pplas', wain: 'wood', pier: 0, beam: 1, cloth: '#4a2a72' },
    rows: ['c...........',
           '.f..f..f..f.',
           '............',
           '...======...',
           '...|....|...',
           '.f.|....|.f.',
           '...|....|...',
           '...==..==...',
           '............',
           '..........f.',
           '............',
           '............'],
    back: 'SSScBBBBcSSS', rugs: [['rug_round_0', 5.5, 5, 'q', 3.8, 3.8]], mood: 'rgba(22,8,40,.24)',
    beams: [[5, 5, '200,140,255', 3.2, .18]] });

  // A cellar where a plotters' cell met: casks, straw, one lamp, water standing down both sides
  room('scn_cellar', { name: 'A cellar', theme: 'undercroft', h: 3.6, look: { m: 'dkbrick' },
    rows: ['~VV....Vc~',
           '~........~',
           '~c..E..Vz~',
           '~........~',
           '~........~',
           '~.......V~',
           '~........~',
           '~f......H~',
           '~........~',
           '~........~'],
    back: '..c.D..c..', mood: 'rgba(12,16,46,.26)', beams: [[4, 3, '255,190,110', 3.2, .24], [9, 5, '80,190,220', 1.8, .2], [4, 7, '255,175,100', 3, .13]] });
})();
