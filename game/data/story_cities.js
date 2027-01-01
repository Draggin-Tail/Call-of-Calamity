/* Outdoor story maps, and the grounds of the favor errands, as leaning boards (user, 2026-12-24; design/city_maps.md). Written with GAME_CITY
   (city_maps.js). Loaded after scenes.js. Scenes and errands keep the columns and rows they were written with: GAME_CITY.lean moves them onto the
   board, so a place [column, row] in scenes.js is [q, y] here. Keep those tiles open (tests/tscenes.js, tests/tfavor_jobs.js). Boards vary in shape. */
(function () {
  'use strict';
  const { city, looks: L, B, up, row, span, two } = window.GAME_CITY, M = window.GAME_DATA.maps;
  // what gives light after dark: [height, reach, colour, strength]
  const LAMP = { f: [1, 3, '255,150,60', .34], '!': [1, 3.4, '255,120,40', .4], L: [1.7, 2.6, '255,190,100', .32], S: [.9, 1.4, '110,225,255', .18] };
  const COAL = { low: 'dash', m: 'dash' }; // burnt out
  // a story map: lit by the scene's time of day, kept out of fights and skirmishes. light: [q, y, level above the ground, reach, colour, strength]
  function story(id, def) {
    const glow = (def.light || []).map(([q, y, r, c, a]) => [q, y, .6, r || 2.4, c || '255,190,110', a || .24]).concat(def.props.filter(p => LAMP[p[2]]).map(([q, y, c]) => [q, y, ...LAMP[c]]));
    const F = def.size[1] - 1; // nobody fights here, but every map has its eight starts a side
    city(id, Object.assign({ P: def.P || two(3, 6, F - 1), E: def.E || two(3, 6, F - 3) }, def, { glow }));
    Object.assign(M[id], { scene: true, sky: true }); if (def.haze) M[id].haze = def.haze;
  }

  // Crown Keep: the drill yard under the Marshal's gallery, the keep behind it
  story('scn_keep_yard', { name: 'The drill yard', size: [12, 12], cut: [2, 0],
    ground: g => { g.fill(0, 10, 1, 1, 3); g.pave(0, 11, 0, 11); g.stairs(11, 6, .5, 'n', 6); },
    blocks: [B('hall', 2, 9, 0, 0, 'flat', 7, { m: 'ash', crenel: 1, up: 0 }), B('tower', 0, 1, 0, 0, 'flat', 9), B('tower', 10, 11, 0, 0, 'flat', 9), B('wall', 0, 0, 2, 4, 'flat', 3)],
    props: [[11, 9, 'V'], [10, 10, 'c'], [5, 2, 'j'], [7, 3, 'E'], [8, 3, 'E'], [2, 3, 'n'], [9, 3, 'n'], [1, 5, 'f'], [10, 5, 'f'], [1, 8, 'V'], [9, 10, 'c'], [7, 10, 'H'], [11, 7, 'V']],
    light: [[3, 1], [8, 1]], P: two(2, 5, 8), E: two(4, 7, 5) });

  // Outlaw's Rest: the fire in its clearing, tents and a longhouse, great trees all round
  story('scn_rest_fire', { name: 'The fire at Outlaw\'s Rest', theme: 'camp', size: [12, 12], cut: [3, 4],
    ground: g => { g.path(4, 8, 5, 8); g.path(5, 5, 1, 5); },
    blocks: [B('logs', 0, 3, 0, 1, 's', 2.5, { m: 'rthat', win: 'window', door: 'door', at: .6 }), B('heap', 11, 11, 7, 7, 'flat', 1), B('heap', 11, 11, 6, 6, 'flat', 2)],
    props: [[6, 6, 'f'], [7, 1, 'e'], [9, 2, 'e'], [1, 4, 'e'], [0, 6, 'L'], [4, 2, 'n'], [0, 8, 'T'], [11, 4, 'T'], [11, 9, 'e'], [10, 10, 't'], [9, 11, 't'], [2, 9, 't'], [4, 0, 't'], [6, 0, 'T'], [11, 5, 't'], [0, 3, 'Q'], [2, 5, 'U'], [10, 9, 'c'], [0, 2, 't'], [10, 11, 't'], [1, 11, 't'], [11, 11, 'Q']],
    light: [[6, 6, 4.5, '255,140,50', .3], [2, 2, 2]], P: two(3, 6, 9), E: span(4, 2, 5).concat(span(5, 3, 6)) });

  // Vol'Dun: the cathedral front at the head of its steps, taller than anything near it, the square at the foot
  story('scn_cathedral_steps', { name: 'The cathedral steps', size: [12, 15],
    ground: g => { g.fill(0, 11, 0, 2, 3); g.pave(0, 11, 0, 14); for (let q = 0; q < 12; q++) g.stairs(q, 7, .5, 'n', 5); },
    blocks: [B('chapel', 2, 9, 0, 1, 'flat', 9, { m: 'rslate', cloth: '#4c2f6e' }), B('tower', 0, 1, 0, 1, 'flat', 12), B('tower', 10, 11, 0, 1, 'flat', 12), B('slate', 10, 11, 11, 13, 's', 2.5), B('shed', 0, 1, 11, 12, 'flat', 1)],
    props: [[1, 2, 'f'], [10, 2, 'f'], [4, 9, '2'], [0, 9, 'L'], [11, 8, 'L'], [8, 13, 'V'], [0, 14, 't'], [3, 2, 'n'], [8, 2, 'n'], [2, 12, '3']],
    light: [[5, 2, 3, '255,205,130', .3]], P: two(3, 6, 12), E: two(5, 8, 9) });

  // Aldermere: the hold's yard, the hall on its terrace, stable and smithy
  story('scn_hold_yard', { name: 'The hold yard', theme: 'highland', size: [13, 12], cut: [0, 0],
    ground: g => { g.fill(0, 12, 0, 2, 1); g.pave(0, 12, 2, 11); for (const q of [4, 5, 6]) g.stairs(q, 3, .5, 'n', 1); },
    blocks: [B('hall', 2, 8, 0, 1, 's', 4.5), B('tower', 9, 10, 0, 1, 'flat', 8), B('wall', 11, 12, 0, 1, 'flat', 4), B('barn', 10, 12, 4, 6, 's', 2.5), B('wall', 12, 12, 7, 9, 'flat', 2)],
    props: [[0, 1, 't'], [1, 0, 't'], [3, 3, 'f'], [8, 3, 'f'], [8, 9, '1'], [9, 6, 'H'], [10, 8, 'c'], [11, 8, 'V'], [0, 4, 'n'], [1, 2, 'n'], [0, 7, 'V'], [9, 11, 'Q'], [12, 11, 'b']],
    light: [[5, 2, 3, '255,205,130', .3]], P: two(2, 5, 10), E: two(6, 9, 10).filter(([q, y]) => !(q === 9 && y === 11)).concat([[10, 11]]) });

  // The north road: long and narrow, the village burning on its far side, woods on the near one
  story('scn_burning_road', { name: 'The north road', theme: 'plains', size: [12, 14], cut: [3, 0],
    ground: g => { g.path(4, 5, 0, 13); g.path(6, 8, 6, 6); },
    blocks: [B('cot', 9, 11, 0, 2, 's', 2.5, { m: 'rshin' }), B('barn', 9, 11, 8, 10, 'flat', 1, Object.assign({ door: 0, win: 0, beam: 0 }, COAL)), B('cot', 11, 11, 4, 5, 'flat', 1.5, Object.assign({ door: 0, win: 0, beam: 0 }, COAL)), B('barn', 7, 8, 12, 13, 'flat', 1, Object.assign({ door: 0, beam: 0 }, COAL))],
    props: [[10, 1, '!'], [11, 9, '!'], [9, 10, '!'], [11, 5, '!'], [8, 12, 'v'], [11, 3, 'v'], [8, 0, 'v'], [7, 1, 'Q'], [8, 9, 'c'], [7, 4, 'b'], [0, 0, 't'], [2, 0, 't'], [1, 2, 't'], [3, 1, 't'], [0, 4, 't'], [2, 5, 't'], [1, 7, 't'], [0, 9, 't'], [2, 12, 't'], [1, 11, 't'], [11, 12, 'd'], [10, 13, 't']],
    light: [[8, 8, 4.5, '255,110,40', .4], [9, 3, 4.5, '255,110,40', .4], [8, 4, 3.5, '255,110,40', .22]], P: two(3, 6, 10), E: span(4, 1, 4).concat(span(5, 3, 6)) });

  // A Marches garrison: the wall and its gate towers, farms beyond it, the yard inside
  story('scn_marches_gate', { name: 'The Marches gate', theme: 'plains', size: [12, 13],
    ground: g => { g.path(5, 6, 0, 12); g.pave(0, 11, 5, 9); g.stairs(10, 5, .5, 'e', 2); },
    blocks: [B('wall', 0, 3, 4, 4, 'flat', 3), B('tower', 4, 4, 4, 4, 'flat', 5, { win: 0 }), B('tower', 8, 8, 4, 4, 'flat', 5, { win: 0 }), B('wall', 9, 11, 4, 4, 'flat', 3),
      B('cot', 0, 2, 0, 2, 'gable', 2.5), B('barn', 8, 10, 0, 2, 's', 2.5, { m: 'rthat' })],
    props: [[3, 1, 't'], [11, 1, 't'], [11, 3, 'H'], [0, 3, 'H'], [8, 3, 'c'], [4, 4, 'n'], [8, 4, 'n'], [3, 6, 'f'], [8, 6, 'f'], [11, 8, 'c'], [11, 9, 'H'], [1, 8, '1'], [0, 6, 'V'], [9, 9, 'V'], [0, 12, 't'], [11, 12, 't'], [9, 11, 'c'], [2, 11, 'Q']],
    light: [[4, 5], [8, 5]], P: two(3, 6, 10), E: two(3, 6, 7) });

  // The Old King's barrow: a hexagon of moor, the green mound at the back, the cut passage and its stone mouth
  story('scn_barrow_stair', { name: 'The barrow', theme: 'highland', size: [13, 13], cut: [4, 3],
    ground: g => { g.fill(0, 12, 0, 3, 3); g.fill(0, 12, 4, 4, 1.5); g.fill(5, 6, 2, 12, 0); g.pave(5, 6, 3, 4); g.path(5, 6, 5, 12); },
    blocks: [B('chapel', 4, 7, 1, 2, 'flat', 4, { win: 0, m: 'ash', at: .5 }), B('wall', 4, 4, 3, 3, 'flat', 3.5, { crenel: 0 }), B('wall', 7, 7, 3, 3, 'flat', 3.5, { crenel: 0 })],
    props: [[1, 1, 'S'], [3, 0, 'S'], [8, 0, 'S'], [9, 2, 'S'], [2, 3, 'g'], [10, 3, 'S'], [4, 5, 'f'], [8, 4, 'f'], [2, 6, 'S'], [10, 6, 'S'], [3, 8, 'N'], [8, 9, 'g'], [9, 8, 'S'], [1, 7, 'g'], [11, 9, 't'], [3, 11, 'b'], [10, 11, 't'], [12, 5, 'd']],
    light: [[5, 3, 2.6, '110,225,255', .2]], P: two(4, 7, 11), E: two(4, 7, 7) });

  // Gildhaven: a back street, long and narrow, with one lane off it. The near side is cut away, as a stage set is
  story('scn_alley', { name: 'A back street', size: [12, 14], gone: [[11, 11, 0, 3], [8, 11, 7, 13]],
    ground: g => { g.pave(0, 11, 0, 13); },
    blocks: [B('inn', 7, 10, 1, 3, 's', 3.5), B('brick', 3, 3, 0, 1, 'flat', 3, { door: 0, awn: 0, m: 'ash', up: 0 }), B('house', 6, 8, 0, 0, 'flat', 4.5, { m: 'rslate', door: 0 }), B('house', 0, 2, 2, 4, 's', 4), B('brick', 0, 2, 5, 7, 's', 3, { up: 0 }), B('slate', 0, 2, 8, 10, 's', 3.5), B('shop', 0, 2, 11, 13, 's', 2.5, { up: 0 })],
    props: [[3, 3, 'V'], [3, 5, 'c'], [6, 4, 'L'], [3, 8, 'L'], [9, 4, 'V'], [6, 8, 'c'], [3, 10, 'V'], [6, 12, 'L'], [3, 13, 'c'], [11, 4, 'c'], [4, 0, 'V'], [6, 1, '1']],
    light: [[8, 4], [8, 5], [6, 9], [6, 11]], P: two(4, 6, 9).concat([[4, 11], [6, 11]]), E: row(4, 4, 5, 7, 8).concat(row(5, 4, 5, 6, 7)) });

  // A farmyard: the thatched house, the burnt barn still smoking across the yard, hay, a fence
  story('scn_farmyard', { name: 'A farmyard', theme: 'plains', size: [12, 12], cut: [4, 0],
    ground: g => { g.path(3, 3, 3, 5); g.path(3, 8, 5, 5); g.path(4, 5, 6, 11); },
    blocks: [B('cot', 1, 4, 0, 2, 'gable', 2.5), B('barn', 8, 10, 1, 3, 'flat', 1.5, Object.assign({ door: 0, beam: 0 }, COAL)), B('heap', 5, 5, 1, 1, 'flat', 1)],
    props: [[9, 2, '!'], [10, 1, 'v'], [8, 3, 'v'], [11, 2, 'd'], [6, 2, 'H'], [6, 1, 'H'], [0, 3, 'V'], [9, 6, '1'], [2, 5, 'c'], [8, 8, 'B'], [9, 8, 'B'], [10, 8, 'B'], [11, 9, 'F'], [0, 1, 't'], [11, 0, 't'], [0, 7, 't'], [11, 5, 't'], [10, 10, 'H'], [2, 9, 't'], [8, 11, 't']],
    light: [[3, 3, 2.2, '255,180,90'], [9, 4, 3.4, '255,110,40', .26]], P: two(5, 8, 9), E: span(6, 3, 6).concat(span(7, 3, 6)) });

  // Hearthstone Priory: the burial ground, a hexagon of rows with the chapel behind it
  story('scn_abbey_graves', { name: 'The burial ground', theme: 'fen', size: [12, 12], cut: [4, 4],
    ground: g => { g.path(5, 5, 2, 11); },
    blocks: [B('chapel', 2, 7, 0, 1, 's', 4), B('wall', 0, 1, 1, 1, 'flat', 2, { crenel: 0 }), B('wall', 0, 0, 2, 5, 'flat', 1.5, { crenel: 0 })],
    props: [[2, 3, 'g'], [3, 3, 'g'], [7, 3, 'g'], [8, 3, 'g'], [1, 5, 'g'], [3, 5, 'g'], [8, 5, 'g'], [9, 5, 'g'], [2, 7, 'g'], [8, 7, 'g'], [9, 7, 'g'], [2, 9, 'g'], [8, 9, 'g'], [3, 2, 'L'], [7, 2, 'L'], [10, 4, 'T'], [0, 7, 'd'], [11, 6, 'S'], [11, 9, 't'], [10, 11, 't'], [2, 11, 't'], [10, 9, 'N'], [1, 0, 't']],
    light: [[4, 2, 2.6, '255,195,110', .3]], P: two(4, 7, 10), E: two(4, 7, 4).filter(([q, y]) => q !== 8) });

  // A town square for the offers and partings that happen in the open: houses round two sides, the lane out at the back
  story('scn_old_town', { name: 'Old Town', size: [14, 14], cut: [4, 0],
    ground: g => { g.pave(0, 13, 0, 13); g.fill(0, 7, 0, 1, 2); g.stairs(8, 2, .5, 'n', 1); g.stairs(8, 1, 1, 'n', 1); g.fill(8, 8, 0, 0, 1.5); },
    blocks: [B('hall', 4, 7, 0, 2, 's', 4), B('brick', 1, 3, 0, 2, 's', 3.5, { awn: '#8e2a26' }), B('inn', 10, 13, 0, 2, 's', 3.5), B('shop', 11, 13, 4, 6, 's', 3, { up: 0 }), B('slate', 12, 13, 7, 9, 'flat', 5)],
    props: [[5, 6, '2'], [3, 5, '3'], [2, 7, '4'], [9, 4, 'L'], [4, 10, 'L'], [10, 6, 'V'], [11, 10, 'c'], [13, 11, 't'], [12, 13, 't'], [12, 11, 'V'], [0, 2, 't'], [0, 0, 't'], [0, 4, 'V'], [2, 11, 't'], [9, 12, 'L'], [8, 0, 'L'], [5, 2, '#'], [12, 1, '#'], [12, 5, '#']],
    light: [[6, 3], [11, 3], [10, 5]], P: two(5, 8, 12).filter(([q, y]) => q !== 9), E: two(5, 8, 10).filter(([q, y]) => y === 10 || q > 5).concat([[5, 11]]).slice(0, 8) });

  // Orchard Row: a lane of cottages under the old town wall. Wide and shallow
  story('scn_walled_quarter', { name: 'Walled Quarter', theme: 'plains', size: [17, 18], gone: [[0, 16, 0, 5], [0, 3, 6, 17], [16, 16, 13, 17]],
    ground: g => { g.path(4, 16, 12, 12); g.path(9, 9, 6, 17); g.pave(8, 10, 6, 8); },
    blocks: [B('wall', 4, 7, 6, 7, 'flat', 4.5), B('tower', 8, 8, 6, 7, 'flat', 6, { win: 0 }), B('tower', 10, 10, 6, 7, 'flat', 6, { win: 0 }), B('wall', 11, 16, 6, 7, 'flat', 4.5),
      B('cot', 5, 7, 8, 10, 's', 2.5), B('house', 11, 13, 8, 10, 's', 3, { up: 0 }), B('cot', 14, 16, 8, 10, 'gable', 2.5)],
    props: [[8, 10, 'L'], [10, 11, '1'], [5, 14, 't'], [7, 15, 't'], [5, 16, 't'], [11, 15, 't'], [13, 15, 't'], [12, 17, 't'], [15, 14, 't'], [14, 16, 't'], [15, 11, 'c'], [4, 11, 'V'], [7, 13, '('], [6, 9, '#'], [12, 9, '#'], [15, 9, '#']],
    light: [[9, 9], [12, 11]], P: two(6, 9, 16).filter(([q]) => q > 0), E: span(12, 5, 12) });

  // The crossroads: where Hask waits, and Thorne talks
  story('scn_crossroads', { name: 'Crossroads Field', theme: 'plains', size: [12, 10], cut: [0, 4],
    ground: g => { g.path(5, 6, 0, 9); g.path(0, 11, 5, 5); },
    blocks: [B('cot', 0, 2, 1, 3, 's', 2.5), B('barn', 9, 11, 6, 8, 'gable', 2.5, { m: 'rthat' }), B('wall', 7, 9, 3, 3, 'flat', 1, { crenel: 0 })],
    props: [[7, 6, '('], [8, 2, 'z'], [9, 4, 'f'], [3, 0, 't'], [1, 0, 't'], [3, 4, 'c'], [1, 7, 'H'], [8, 9, 't'], [7, 8, 'b'], [10, 4, 't'], [11, 9, 't'], [4, 2, 'V']],
    light: [[2, 4]], P: span(8, 0, 6).filter(([q]) => q !== 1).concat([[2, 9], [3, 9]]), E: span(0, 4, 6).concat(span(1, 4, 7), [[7, 0]]) });

  // Seedwatch at dusk, the first thing a wood elf player sees (design/wood_elf_start.md): the clan's fire in a ring of young trees, each with its
  // name-board; the unlit beacon, a stack of logs on the rise; the crooked tree by the pool; and at the back the north grove, already grey.
  story('scn_seedwatch', { name: 'Seedwatch', theme: 'forest', size: [15, 19], cut: [3, 3], depth: 1, haze: 6,
    ground: g => { g.fill(0, 3, 4, 7, 2); g.ramp(4, 6, 1.5, 'e', 1); g.ramp(5, 6, .5, 'e', 1); g.ramp(4, 5, 1.5, 'e', 1); g.ramp(5, 5, .5, 'e', 1); g.path(6, 7, 0, 18); g.path(4, 10, 9, 10); g.fill(11, 13, 13, 14, 'w'); },
    blocks: [B('croft', 10, 13, 5, 7, 'gable', 2.5), B('croft', 1, 3, 11, 13, 's', 2.5), B('heap', 9, 9, 6, 6, 'flat', 1)],
    props: [[1, 5, 'Q'], [2, 5, 'Q'], [1, 6, 'Q'], [0, 4, 't'], [6, 10, 'f'],
      [2, 9, 't'], [3, 9, '('], [9, 8, 't'], [10, 8, '('], [12, 9, 't'], [11, 10, '('], [11, 12, 'd'], [10, 13, '('],
      [9, 10, 'V'], [9, 11, 'V'], [8, 13, 'c'], [4, 10, 'V'],
      [3, 0, 'd'], [4, 1, 'd'], [5, 0, 'd'], [8, 1, 'd'], [9, 0, 'd'], [10, 1, 'd'], [11, 0, 'd'], [2, 1, 'd'], [9, 2, 'd'], [12, 2, 'd'], [3, 2, 'd'], [1, 2, 'T'], [0, 1, 'd'], [11, 3, 'T'], [13, 3, 't'], [8, 3, 'M'], [0, 9, 'T'], [14, 5, 'T'], [14, 9, 't'], [13, 11, 'T'], [0, 14, 't'], [1, 16, 'T'], [3, 17, 't'], [14, 14, 't'], [12, 3, 'R'], [9, 16, 'M']],
    light: [[6, 10, 4.5, '255,140,50', .3], [11, 8, 2, '255,190,100', .2], [2, 14, 2, '255,190,100', .2]], P: two(5, 8, 15), E: two(5, 8, 4) });

  // Ironforge Bastion: the foundry gate, its yard of furnaces behind the wall, a crane outside (the capital's first scene)
  story('scn_ironforge_gate', { name: 'The foundry gate', theme: 'stone', size: [13, 13], cut: [0, 0],
    ground: g => { g.pave(0, 12, 0, 12); },
    blocks: [B('tower', 3, 4, 2, 3, 'flat', 7.5), B('tower', 8, 9, 2, 3, 'flat', 7.5), B('wall', 0, 2, 2, 3, 'flat', 4.5, { crenel: 1 }), B('wall', 10, 12, 2, 3, 'flat', 4.5, { crenel: 1 }), B('brick', 9, 12, 0, 0, 'flat', 6, { m: 'dkash' }), B('brick', 1, 3, 0, 0, 'flat', 6, { m: 'dkash' })],
    props: [[2, 0, '#'], [10, 0, '#'], [11, 0, '#'], [4, 1, '!'], [8, 1, '!'], [4, 0, 'V'], [8, 0, 'c'], [5, 7, 'O'], [10, 7, 'winch'], [11, 8, 'c'], [11, 6, 'V'], [1, 5, 'c'], [2, 6, 'V'], [3, 4, 'f'], [9, 4, 'f'], [2, 9, 'hay_cart'], [10, 11, 'V']],
    light: [[6, 1, 5, '255,120,40', .4]], P: two(5, 8, 9), E: two(5, 8, 5), mood: 'rgba(255,130,50,.12)' });

  // Sylvan Watch: a wide deck built among the great trees, the captain's map table, and a higher deck behind it for the beacon. Two states: before the
  // Council's vote, and the night the beacon burns.
  for (const lit of [0, 1]) story(lit ? 'scn_sylvan_beacon' : 'scn_sylvan_watch', { name: 'Sylvan Watch', theme: 'forest', size: [13, 15], cut: [2, 2], haze: 8,
    ground: g => { g.path(5, 6, 13, 14); },
    blocks: [B('logs', 2, 10, 5, 12, 'flat', 4, { low: 'bark' }), B('logs', 4, 8, 2, 4, 'flat', 6, { low: 'bark' })],
    props: [[6, 3, lit ? '!' : 'Q'], [1, 4, 'T'], [11, 3, 'T'], [0, 8, 'T'], [12, 7, 'T'], [1, 1, 'T'], [10, 1, 'T'], [3, 0, 't'], [7, 0, 'T'], [12, 10, 't'], [0, 12, 't'], [11, 13, 't'], [2, 14, 'M'], [9, 14, 'M'],
      [3, 6, 'L'], [9, 6, 'L'], [2, 12, 'L'], [10, 12, 'V'], [9, 12, 'V']].concat(lit ? [] : [[6, 6, 'E']]),
    light: [[6, 6, 3, '255,190,100', .2]].concat(lit ? [[6, 4, 6, '255,130,50', .36]] : []), P: two(4, 7, 11), E: two(4, 7, 7) });

  // ---------------- the favor errands' grounds
  const ground = (id, def) => city(id, Object.assign({ near: true }, def)); // an errand sets its own starts

  // the border post: a low wall either side of an open gate, the yard behind it, the road through both
  ground('job_marches', { name: 'The Marches gate', theme: 'plains', size: [12, 12],
    ground: g => { g.fill(0, 11, 0, 11, 1); g.path(5, 6, 0, 11); g.pave(4, 7, 5, 7); },
    blocks: [B('wall', 0, 3, 5, 5, 'flat', 3), B('wall', 8, 11, 5, 5, 'flat', 3), B('heap', 3, 3, 4, 4, 'flat', 2), B('heap', 8, 8, 4, 4, 'flat', 2), B('house', 1, 2, 8, 9, 's', 3.5, { up: 0 }), ...up(3, 9, 1), B('barn', 9, 11, 8, 10, 's', 3.5), ...up(8, 10, 1),
      B('cot', 0, 2, 0, 2, 's', 3.5), ...up(3, 2, 1)],
    props: [[4, 4, 'n'], [7, 4, 'n'], [10, 1, 't'], [9, 2, 'e'], [11, 3, 't'], [4, 8, 'f'], [7, 8, 'f'], [2, 9, '#'], [1, 1, '#'], [11, 11, 't'], [8, 0, 'b']],
    P: two(3, 6, 10), E: two(4, 7, 0), zones: { centre: [[5, 5], [6, 5], [5, 6], [6, 6]] } });

  // the ford: shallows on the left, a plank bridge on the right, the far bank rising to an old tower
  ground('job_ford', { name: 'Bandit Ford', theme: 'plains', size: [12, 13], depth: (q, y) => q >= 2 && q <= 4 ? 1 : 2,
    ground: g => { g.fill(0, 11, 0, 2, 2); g.fill(0, 11, 3, 12, 1); g.fill(0, 11, 5, 6, 'w'); g.path(3, 3, 3, 12); g.path(10, 10, 3, 9); g.path(3, 10, 9, 9); g.ramp(3, 3, 1.5, 'n', 1); g.ramp(10, 3, 1.5, 'n', 1); },
    bridges: [[10, 5, 1], [10, 6, 1]],
    blocks: [B('tower', 9, 11, 0, 1, 'flat', 5), ...up(8, 1, 2), B('cot', 0, 2, 8, 10, 's', 3.5), ...up(3, 10, 1), B('barn', 7, 9, 7, 8, 'flat', 3, { m: 'rshin', door: 0 }), B('heap', 6, 6, 8, 8, 'flat', 2)],
    props: [[0, 0, 't'], [1, 1, 'e'], [2, 1, 'f'], [0, 4, 'r'], [6, 4, 'r'], [5, 7, 'r'], [8, 4, 'b'], [11, 8, 't'], [1, 9, '#'], [11, 11, 't'], [0, 12, 't']],
    P: span(11, 3, 10), E: row(1, 4, 5, 6, 7).concat(row(2, 4, 5, 6, 7)) });

  // the mill: its pond, the race along the front of it, and the water-meadow the writ is carried over
  ground('job_mill', { name: 'Mill Race', theme: 'plains', size: [12, 11], cut: [0, 1], depth: (q, y) => y === 6 || q === 3 ? 2 : 3,
    ground: g => { g.fill(0, 11, 0, 10, 1); g.fill(0, 3, 2, 5, 'w'); g.fill(0, 11, 6, 6, 'w'); g.path(4, 4, 0, 10); g.path(10, 10, 4, 8); g.path(4, 11, 8, 8); },
    bridges: [[4, 6, 1], [10, 6, 1]],
    blocks: [B('store', 5, 7, 3, 5, 's', 3.5, { low: 'ash', up: 0 }), ...up(8, 5, 1), B('cot', 9, 11, 1, 3, 's', 3.5), ...up(8, 3, 1)],
    props: [[9, 5, 'q'], [0, 0, 't'], [2, 0, 't'], [0, 1, 'r'], [10, 2, '#'], [6, 4, '#'], [0, 9, 'c'], [11, 9, 't'], [2, 10, 't'], [8, 10, 't'], [9, 9, 'H'], [3, 7, 'r']],
    P: two(4, 7, 8), E: two(4, 7, 0) });

  // ---------------- Kingsway Cross, the first thing a player sees: a whole valley. The Banner's low ridge far off, slopes with a windmill, the river and
  // its stone bridge, farms, the chapel of the Hearth, the coaching inn and toll-house on the king's road, wheat in front. Nothing tall stands
  // between the camera and anyone who speaks.
  { const W = 20, H = 28, props = [], used = new Set(), key = (q, y) => q + ',' + y, put = (q, y, c) => { if (q < 0 || q >= W || used.has(key(q, y))) return; used.add(key(q, y)); props.push([q, y, c]); };
    const blocks = [B('inn', 1, 6, 16, 18, 's', 3.5), B('brick', 7, 7, 17, 19, 's', 2.5, { up: 0, awn: 0 }), B('chapel', 13, 16, 15, 17, 's', 4), B('tower', 12, 12, 15, 16, 'flat', 7), B('cot', 16, 18, 8, 10, 'gable', 2.5), B('barn', 12, 14, 8, 10, 's', 2.5, { m: 'rthat' }), B('croft', 2, 5, 8, 10, 's', 2.5),
      B('cot', 17, 19, 13, 15, 's', 2.5, { low: 'ash' })];
    blocks.forEach(b => { for (let y = b.y[0]; y <= b.y[1]; y++) for (let q = b.x[0]; q <= b.x[1]; q++) used.add(key(q, y)); });
    for (const [q, y] of [[3, 5], [4, 5], [5, 5], [3, 6], [4, 6], [5, 6]]) used.add(key(q, y)); // the windmill
    // kept bare: where people stand and walk, the road and the river
    const clear = (a, b, y) => { for (let q = a; q <= b; q++) used.add(key(q, y)); };
    for (const y of [11, 12, 20, 21]) clear(0, 19, y); clear(8, 19, 19); clear(8, 15, 18); clear(8, 11, 22); clear(15, 15, 22); clear(4, 4, 23); clear(8, 11, 23); clear(8, 11, 24); clear(8, 11, 25); clear(4, 12, 1); clear(8, 10, 0); clear(4, 12, 2); for (let y = 0; y < H; y++) clear(9, 10, y); clear(8, 11, 26); clear(8, 11, 27);
    const set = (q, y, c) => { used.delete(key(q, y)); put(q, y, c); };
    for (const [q, y, c] of [[6, 1, '<'], [2, 1, 'N'], [3, 0, 'S'], [12, 18, 'L'], [16, 19, '1'], [8, 18, '('], [11, 19, '+'], [8, 22, '+'], [12, 17, 'n'], [0, 19, 'V'], [1, 19, 'Q'], [18, 18, '3'], [19, 18, '4'], [14, 13, 'g'], [15, 13, 'g'], [3, 23, 'c'], [6, 24, 'H'], [2, 27, 'H'], [17, 27, 'H'], [6, 19, 'L'], [3, 17, '#'], [14, 16, '#'], [17, 9, '#'], [4, 9, '#']]) set(q, y, c);
    for (let q = 12; q <= 18; q++) for (const y of [24, 25]) put(q, y, '|'); for (let q = 1; q <= 6; q++) for (const y of [25, 26]) put(q, y, '|');
    for (let q = 0; q < W; q++) { if (q < 8 || q > 11) put(q, 13, q % 4 === 1 ? 'b' : '"'); if (q % 7 !== 3 && (q < 8 || q > 11)) put(q, 22, 'B'); }
    for (let y = 0; y < H; y++) for (let q = 0; q < W; q++) { const n = ((q * 73856093) ^ (y * 19349663)) >>> 0, r = (n % 100) / 100, edge = q < 2 || q > W - 3, wood = y < 3 ? .5 : y < 8 ? (edge ? .8 : .12) : edge ? .4 : .04;
      if (r < wood && !(y > 21 && q < 8)) put(q, y, n % 7 === 0 ? 'T' : 't'); else if (r > .92 && y < 24) put(q, y, n % 2 ? '"' : 'b'); }
    story('scn_kingsway_cross', { name: 'Kingsway Cross', theme: 'plains', size: [W, H], cut: [0, 0], depth: 2, haze: 9,
      ground: g => { g.fill(0, 19, 0, 2, 3); for (let y = 3; y <= 7; y++) for (let q = 0; q < W; q++) if (q < 3 || q > 5 || y < 5 || y > 6) g.ramp(q, y, 3 - (y - 2) / 2, 'n', 1); g.fill(0, 19, 11, 12, 'w'); g.path(9, 10, 0, 27); g.pave(0, 19, 20, 21); g.pave(8, 15, 18, 19); g.pave(9, 10, 10, 13); g.fill(3, 5, 5, 6, 2); },
      bridges: [[9, 11, .5], [10, 11, .5], [9, 12, .5], [10, 12, .5]], blocks, props, landmarks: [{ k: 'windmill', x: 4, y: 6 }],
      light: [[3, 19, 2.6, '255,200,110', .3], [7, 20, 2.2, '255,200,110', .28], [14, 18, 2.4, '255,210,130', .25], [17, 16, 1.8], [4, 11, 1.8]], P: two(8, 11, 26), E: span(21, 12, 19) });
    const m = M.scn_kingsway_cross; for (const t of [[3, 5], [4, 5], [5, 5], [3, 6], [4, 6], [5, 6]]) m.rocks.push(window.GAME_CITY.lean('scn_kingsway_cross', t)); }
})();
