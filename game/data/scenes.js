/* Scenes (design/cinematics.md): key story beats played out on a map, with scripted movement and in-scene choices.
   Part of the campaign data. Load order: regions, places, roads_gen, encounters, scenes, campaign.
   A script only adds staging: who stands where, who walks, who speaks. The words come from the story data where they already live:
   a scene with `move` takes its setup, lines and options from that Move (C.MOVES), through the steps {setup}, {line: n} and {ask: n}.
   Cast slots {party: n} are filled from the player's party; the runner is Battle.scene in index.html. */
(function () {
  const P = window.__CAMPAIGN_PARTS, C = P.C;
  // split long story text into lines that fit the dialogue box: paragraphs, then sentences, about 230 characters at most
  const chunks = (text, max) => { const out = []; String(text || '').split(/\n\s*\n/).forEach(par => { let cur = ''; (par.match(/[^.!?]+[.!?]+["”']?\s*|[^.!?]+$/g) || [par]).forEach(s => { if (cur && (cur + s).length > (max || 230)) { out.push(cur.trim()); cur = ''; } cur += s; }); if (cur.trim()) out.push(cur.trim()); }); return out; };
  C.sceneChunks = chunks;

  // ---- speakers: a beat's spoken lines are { who, text }, who a key here. The sheet names a speaker in full the first time, then short. ----
  C.SPEAKERS = {
    harte: { full: 'Captain Edwyn Harte', short: 'Harte', title: 'Captain Harte' },
    voss: { full: 'Lord Marshal Voss', short: 'Voss', title: 'Lord Marshal Voss' },
    marsh: { full: 'Agent Hester Marsh', short: 'Marsh', title: 'Agent Marsh' },
    crane: { full: 'Factor Crane', short: 'Crane', title: 'Factor Crane' },
    vell: { full: 'Warden Cassia Vell', short: 'Vell', title: 'Warden Vell' },
    ilvane: { full: 'Archon Ilvane', short: 'Ilvane', title: 'Archon Ilvane' },
    rook: { full: 'Sergeant Mags Rook', short: 'Rook', title: 'Sergeant Rook' },
    old_standard: { full: 'Old Standard', short: 'Old Standard', title: 'Old Standard' },
    teodor: { full: 'Brother Teodor', short: 'Teodor', title: 'Brother Teodor' },
    agathe: { full: 'Mother Agathe', short: 'Agathe', title: 'Mother Agathe' },
    harrow: { full: 'Steward Edric Harrow', short: 'Harrow', title: 'Steward Harrow' },
    thorne: { full: 'Inquisitor-Captain Brannoc Thorne', short: 'Thorne', title: 'Inquisitor-Captain Thorne' },
    corley: { full: 'Wat Corley', short: 'Wat', title: 'Wat Corley' },
    kit: { full: 'Kit Ashby', short: 'Kit', title: 'Kit Ashby' },
    nell: { full: 'Nell', short: 'Nell', title: 'Nell' },
    brask: { full: 'Factor Lucan Brask', short: 'Brask', title: 'Factor Brask' },
    hesketh: { full: 'Examiner Hesketh', short: 'Hesketh', title: 'Examiner Hesketh' },
    aldric: { full: 'Novice Aldric', short: 'Aldric', title: 'Novice Aldric' },
    corisande: { full: 'Lady Corisande Hale', short: 'Corisande', title: 'Lady Corisande' },
    osric: { full: 'Lord Osric of Aldermere', short: 'Osric', title: 'Lord Osric' },
    hask: { full: 'The man in the old coat', short: 'The man', title: 'A man in an old coat' },
    wil: { full: 'Wil Fenn', short: 'Wil', title: 'Wil Fenn' },
    // people met in passing
    farm_boy: { full: 'The farmer\'s boy', short: 'The boy', title: 'Farmer\'s boy' },
    dunmere_steward: { full: 'Dunmere\'s steward', short: 'The steward', title: 'Dunmere\'s steward' },
    ship_owner: { full: 'Master Ebb', short: 'Ebb', title: 'Master Ebb' },
    child: { full: 'A girl', short: 'The girl', title: 'A girl' },
    hedda: { full: 'Hedda', short: 'Hedda', title: 'Hedda' },
    young_rider: { full: 'A young rider', short: 'The rider', title: 'A young rider' },
    driver: { full: 'The driver', short: 'The driver', title: 'The driver' },
    deserter: { full: 'The wounded man', short: 'The man', title: 'A wounded man' },
    bounty_man: { full: 'The man with the warrant', short: 'The bounty man', title: 'Bounty man' },
    synod_clerk: { full: 'The Synod clerk', short: 'The clerk', title: 'Synod clerk' },
    headman: { full: 'The headman', short: 'The headman', title: 'Headman' },
    patrol: { full: 'The patrol corporal', short: 'The corporal', title: 'Patrol corporal' },
    rivermeet_sergeant: { full: 'The Rivermeet sergeant', short: 'The sergeant', title: 'The sergeant' },
    canalgate_clerk: { full: 'The counting-house clerk', short: 'The clerk', title: 'Counting-house clerk' },
    orchard_clerk: { full: 'The Orchard Row clerk', short: 'The clerk', title: 'Synod clerk' },
    chapel_warden: { full: 'The chapel warden', short: 'The warden', title: 'Chapel warden' },
    // the climax beats (faction_climax.js)
    osric_captain: { full: 'Lord Osric\'s captain', short: 'The captain', title: 'Osric\'s captain' },
    lance_sergeant: { full: 'Your lance sergeant', short: 'The sergeant', title: 'Lance sergeant' },
    garrison_captain: { full: 'The garrison captain', short: 'The captain', title: 'Garrison captain' },
    factor: { full: 'A grey-haired Factor', short: 'The Factor', title: 'A Factor' },
    factor_b: { full: 'A younger Factor', short: 'The younger Factor', title: 'A younger Factor' },
    collector: { full: 'The collector', short: 'The collector', title: 'Collector' },
    eldest: { full: 'The eldest Partner', short: 'The eldest', title: 'The eldest Partner' },
    mother: { full: 'The girl\'s mother', short: 'The mother', title: 'The mother' },
    first_jailer: { full: 'The First Jailer', short: 'The First Jailer', title: 'The First Jailer' },
    bandit_leader: { full: 'The band\'s leader', short: 'The leader', title: 'Band leader' },
    // the realm, its plotters and the Hearthwatch's end (5c)
    herald: { full: 'The herald', short: 'The herald', title: 'Herald' },
    ruler: { full: 'The ruler', short: 'The ruler', title: 'The ruler' },
    prisoner: { full: 'The prisoner', short: 'The prisoner', title: 'Prisoner' },
    old_friend: { full: 'Your old friend', short: 'Your friend', title: 'An old friend' },
    chaplain: { full: 'The chaplain', short: 'The chaplain', title: 'Chaplain of the Old Oath' },
    ledger_clerk: { full: 'The clerk', short: 'The clerk', title: 'Ledger clerk' },
    adept: { full: 'An adept', short: 'The adept', title: 'Inner Circle adept' },
    last_rider: { full: 'A rider', short: 'The rider', title: 'A rider' },
    councillor: { full: 'A councillor', short: 'The councillor', title: 'A councillor' },
    soldier: { full: 'A soldier', short: 'The soldier', title: 'A soldier' },
    osric_king: { full: 'King Osric', short: 'Osric', title: 'King Osric' },
    wil_king: { full: 'King Wil', short: 'Wil', title: 'King Wil' },
    queen: { full: 'Queen Corisande', short: 'Corisande', title: 'Queen Corisande' }
  };
  // a beat's lines as the sheet shows them: narration as it is, speech as Name: "text" (short names only when `short`)
  C.lineStrings = function (lines, short) {
    const seen = {};
    return (lines || []).map(l => { if (!l || typeof l === 'string') return l; const n = C.SPEAKERS[l.who], name = !n ? l.who : short || seen[l.who] ? n.short : n.full; seen[l.who] = 1; return name + ': "' + l.text + '"'; });
  };

  // who speaks for the united realm: its ruler (by name), and the officer who hands out its charges (by flavour)
  C.rulerSpeaker = function (st) {
    const u = C.union && C.union(st), r = (u && u.ruler) || '';
    return /Harrow|Steward/.test(r) ? 'harrow' : /Osric/.test(r) ? 'osric_king' : /Corisande/.test(r) ? 'queen' : /Wil/.test(r) ? 'wil_king' : /Archon/.test(r) ? 'ilvane'
      : /Old Standard/.test(r) ? 'old_standard' : /Partners/.test(r) ? 'eldest' : 'ruler';
  };
  C.realmOfficer = function (st) { const u = C.union && C.union(st); return ({ crown: 'harte', syndicate: 'marsh', synod: 'vell', broken_banner: 'rook', hearthwatch: 'teodor' })[u && u.flavour] || 'herald'; };
  const RCLASS = { harrow: 'enchanter', osric_king: 'warlord', queen: 'cleric', wil_king: 'squire', ilvane: 'wizard', old_standard: 'warlord', eldest: 'cleric', ruler: 'paladin',
    harte: 'warrior', marsh: 'rogue', vell: 'wizard', rook: 'archer', teodor: 'monk', herald: 'squire', voss: 'paladin', crane: 'enchanter' };
  // a beat's lines in order, the last one asked (for scenes whose line count depends on the save)
  const flow = (beat, ask) => [{ setup: true }].concat((beat ? beat.lines : []).map((l, i, a) => ask && i === a.length - 1 ? { ask: i } : { line: i }));
  C.sceneFlow = flow;

  // ---- scene maps: small rooms and yards for indoor scenes, in the battle-map format (they pass tests/tmaps.js) ----
  // Rows of characters: '0'-'8' ground at that height, 'H' a stone wall (def.wall high), 'K' a desk or counter (a crate a level high),
  // and prop letters (t tree, b boulder, c cart, f brazier, n banner pole, e tent, p pillar, a altar, o obelisk, j throne, g gravestone)
  // standing on ground 0, ':' a dirt road at 0 and ';' one at 1, 'W' a well, 'A'-'G' a slope at .5 ... 6.5. Open ground at 0 is cobbled when def.pave is set.
  // Scene maps are marked `scene` and kept out of the skirmish list.
  const PROPS = 'tbcrgdnfexpjauomsz';
  // furniture for the dressed rooms: '=' table, '?' lectern, '!' chair, '%' casks, '&' hearth; '~' water
  const FURN = { '=': 'E', '?': 'O', '!': 'P', '%': 'V', '&': '&', '$': '$', '*': 'S', '^': 'G' };
  // the lights a prop throws in a dressed room: [levels above its tile, radius, colour, strength]
  const LAMPS = { '&': [.8, 3.4, '255,140,60', .34], f: [1, 3, '255,150,60', .3], s: [1.5, 2.4, '255,190,100', .26], E: [1.2, 1.7, '255,185,95', .17], O: [1.4, 1.5, '255,185,95', .2], a: [1.4, 2, '255,215,150', .18], $: [1, 3, '90,235,200', .3], S: [.9, 1.5, '110,225,255', .2], G: [1.2, 3.4, '130,255,210', .34] };
  function room(id, def) {
    const rows = def.rows, H = rows.length, W = rows[0].length, heights = [], rocks = [], props = {}, paved = [], desks = [], paths = [], wells = [], slopes = [];
    rows.forEach((row, y) => { if (row.length !== W) throw new Error(id + ': row ' + y + ' is ' + row.length + ' wide');
      heights.push([...row].map((c, x) => {
        if (c >= '0' && c <= '8') { if (c === '0' && def.pave) paved.push([x, y]); return +c; }
        if (c === 'H') { props[x + ',' + y] = 'h'; return def.wall || 6; }
        if (c === 'K') { desks.push([x, y]); return 1; }
        if (c === ':' || c === ';') { paths.push([x, y]); return c === ':' ? 0 : 1; }
        if (c === 'W') { wells.push([x, y]); rocks.push([x, y]); return 1; }
        if (c >= 'A' && c <= 'G') { const h = c.charCodeAt(0) - 65 + .5; slopes.push([x, y, h]); return h; } // a slope at .5, 1.5 ... 6.5
        if (FURN[c]) { props[x + ',' + y] = FURN[c]; rocks.push([x, y]); return 0; }
        if (c === '~') { props[x + ',' + y] = 'w'; rocks.push([x, y]); return 0; }
        if (PROPS.includes(c)) { props[x + ',' + y] = c; rocks.push([x, y]); return 0; }
        throw new Error(id + ': unknown ' + c + ' at ' + x + ',' + y); })); });
    for (const t of def.roads || []) paths.push(t); // road tiles above height 1
    window.GAME_DATA.maps[id] = { name: def.name, theme: def.theme, asym: true, scene: true, heights, voids: [], rocks, props, paved, paths, slopes,
      buildings: desks.map(t => ({ kind: 'crates', tiles: [t] })).concat(wells.map(t => ({ kind: 'well', tiles: [t] }))), spawns: { P: def.P, E: def.E } };
    if (!def.shell) return;
    const glow = [];
    for (const k in props) { const L = LAMPS[props[k]], [x, y] = k.split(',').map(Number); if (L) glow.push([x, y, heights[y][x] + L[0], L[1], L[2], L[3]]); }
    for (const [x, y] of def.shell.sconces || []) glow.push([x, y, heights[y][x] + 2.4, 2.2, '255,180,90', .22]);
    for (const [x, y, c, r, a] of def.beams || []) glow.push([x, y, heights[y][x], r || 2, c, a || .16]); // light falling on the floor
    Object.assign(window.GAME_DATA.maps[id], { shell: def.shell, rug: def.rug || [], light: [], stairs: def.stairs || [], rugColor: def.rugColor, mood: def.mood, glow });
  }
  window.GAME_ROOM = room; // the castles' last fights are dressed rooms too (data/siege_maps.js)
  // helpers for the dressed rooms: a block of tiles, the same tiles down the two side walls, and a run along the back
  const area = (x0, x1, y0, y1) => { const o = []; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) o.push([x, y]); return o; };
  const sides = (W, ys) => ys.flatMap(y => [[0, y], [W - 1, y]]);
  const back = xs => xs.map(x => [x, 0]);
  const line = (y, x0, x1) => { const o = []; for (let x = x0; x <= x1; x++) o.push([x, y]); return o; };
  // ---- outdoor scene maps: built like the places (place_maps.js), lit for each scene's time of day (index.html, SKYLIT) ----
  const KIT = window.GAME_MAPKIT;
  // lights out of doors: [levels above its tile, radius, colour, strength at dusk]
  const OUT = { f: [1, 3, '255,150,60', .34], '!': [1, 3.4, '255,120,40', .4], s: [1.5, 2.6, '255,190,100', .32], E: [1.2, 1.8, '255,185,95', .22], S: [.9, 1.4, '110,225,255', .18], L: [1.3, 2.4, '150,255,215', .28] };
  // a big scattered map: close off any free tile the spawns cannot walk to
  function seal(m) {
    const HT = m.heights.map(r => r.slice()), sl = new Set(); for (const [x, y, h] of m.slopes || []) { HT[y][x] = h; sl.add(x + ',' + y); }
    const H = HT.length, W = HT[0].length, inb = (x, y) => x >= 0 && y >= 0 && x < W && y < H, rock = new Set(m.rocks.map(r => r + ''));
    const nb = (x, y) => (y & 1 ? [[x + 1, y - 1], [x + 1, y], [x + 1, y + 1], [x, y + 1], [x - 1, y], [x, y - 1]] : [[x, y - 1], [x + 1, y], [x, y + 1], [x - 1, y + 1], [x - 1, y], [x - 1, y - 1]]);
    const q = [m.spawns.E[0]], seen = new Set([q[0] + '']);
    while (q.length) { const [x, y] = q.pop(); for (const [a, b] of nb(x, y)) { const k = a + ',' + b; if (inb(a, b) && !rock.has(k) && !seen.has(k) && Math.abs(HT[b][a] - HT[y][x]) <= 1) { seen.add(k); q.push([a, b]); } } }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!rock.has(x + ',' + y) && !seen.has(x + ',' + y)) m.rocks.push([x, y]);
  }
  function outdoor(id, def) {
    KIT.build(id, Object.assign({ noStairs: true }, def));
    const m = window.GAME_DATA.maps[id], glow = [];
    m.paths.push(...def.roads || []);
    m.rocks.push(...def.block || []); // pockets and mound tops nobody can walk to
    // roofs, towers and walls are scenery: only stonework and steps can be walked on
    for (const b of m.buildings) if (b.kind !== 'paving' && b.kind !== 'steps' && b.kind !== 'bridge') m.rocks.push(...b.tiles.filter(t => !m.rocks.some(r => r + '' === t + '')));
    for (const k in m.props) { const L = OUT[m.props[k]], [x, y] = k.split(',').map(Number); if (L) glow.push([x, y, m.heights[y][x] + L[0], L[1], L[2], L[3]]); }
    for (const [x, y, c, r, a] of def.beams || []) glow.push([x, y, m.heights[y][x] + .5, r || 2, c || '255,190,110', a || .24]); // light from windows and doors
    Object.assign(m, { scene: true, sky: true, glow });
    for (const k of ['landmarks', 'haze']) if (def[k]) m[k] = def[k];
    if (def.seal) seal(m);
  }
  // building tiles: a row at one height, and a list at one height
  const tilesAt = (list, h) => list.map(([x, y]) => [x, y, h]);
  const span = (y, x0, x1, h) => tilesAt(line(y, x0, x1), h);
  const put = (c, list) => list.map(([x, y]) => [x, y, c]);

  // Crown Keep: the drill yard under the Marshal's gallery, towers at its corners, the Marshal's chair and the seal table below
  outdoor('scn_keep_yard', { name: 'The drill yard', theme: 'stone',
    ground: ['000000000000', '000000000000', '0=========00', '==f======f=0', 'n==========n', '============', '============', '============', 'f==========f', '============', '==========c=', '============'],
    buildings: [['tower', [[0, 0, 6], [1, 0, 6], [0, 1, 6]]], ['tower', [[10, 0, 6], [11, 0, 6], [11, 1, 6]]], ['wall', span(0, 2, 9, 5)], ['paving', span(1, 1, 10, 3)], ['steps', [[10, 2, 2], [10, 3, 1]]]],
    props: put('E', [[7, 3], [8, 3]]).concat(put('j', [[5, 2]]), put('V', [[0, 11], [0, 2]]), put('n', [[0, 0], [11, 0], [3, 0], [8, 0]]), put('H', [[11, 11]])),
    beams: [[1, 1], [10, 1]], P: line(10, 3, 6).concat(line(11, 3, 6)), E: line(5, 4, 7).concat(line(6, 4, 7)) });
  // Gildhaven: the counting floor, rows of clerks' desks, the Factor's gallery above, Marsh's own desk at the front
  room('scn_counting_floor', { name: 'The counting floor', theme: 'counting',
    rows: ['333333333333',
           '333333333333',
           '00z00000z022',
           '000000000011',
           '0==0==0==000',
           '000000000000',
           '0==0==0==000',
           '000000000000',
           '000000000000',
           'z0000==0000z',
           '000000000000',
           '000000000000'],
    shell: { top: 8, base: 0, glass: 'night', cloth: '#1f3f6e', windows: [[3, 0], [4, 0], [7, 0], [8, 0]], banners: [[5, 0], [6, 0]], shelves: back([0, 1, 2, 9, 10, 11]).concat(sides(12, [1, 2, 3, 4, 5, 6])), sconces: sides(12, [8, 10]) },
    rug: area(5, 6, 2, 8).concat([[5, 10], [5, 11], [6, 11]]), rugColor: ['rgba(30,54,104,.92)', '#e0b04a'], mood: 'rgba(30,22,48,.24)',
    beams: [[3, 5, '255,200,120', 3, .13], [8, 5, '255,200,120', 3, .13], [3, 1, '140,180,255', 2.2, .15], [8, 1, '140,180,255', 2.2, .15], [1, 2, '255,190,110', 2, .2], [5, 2, '255,190,110', 2, .2], [9, 2, '255,190,110', 2, .2]],
    P: line(10, 0, 3).concat(line(11, 0, 3)), E: line(7, 2, 9) });
  // Vol'Dun: the Ward-Hall, a ring of grey stones round the one that glows, and the Archon's gallery
  room('scn_ward_hall', { name: 'The Ward-Hall', theme: 'wardhall',
    rows: ['333333333333',
           '333333333333',
           '000000000022',
           '00f000000f11',
           '00000*0*0000',
           '000000000000',
           '0000*0^0*000',
           '000000000000',
           '00000*0*0000',
           'z0000000000z',
           '000000000000',
           '000000000000'],
    shell: { top: 9, base: 0, glass: 'night', cloth: '#4a2a72', tint: 'rgba(60,50,120,.18)', windows: [[2, 0], [3, 0], [5, 0], [6, 0], [8, 0], [9, 0]], banners: [[1, 0], [4, 0], [7, 0], [10, 0], [0, 4], [11, 4], [0, 8], [11, 8]], sconces: sides(12, [2, 6, 10]) },
    rug: area(5, 6, 9, 11), rugColor: ['rgba(66,40,108,.9)', '#b9c4dc'], mood: 'rgba(16,14,52,.34)',
    beams: [[6, 6, '120,255,215', 4.5, .22], [3, 1, '140,170,255', 2.4, .14], [8, 1, '140,170,255', 2.4, .14], [2, 2, '150,130,255', 2, .18], [9, 2, '150,130,255', 2, .18]],
    P: line(10, 8, 11).concat(line(11, 8, 11)), E: line(10, 0, 3).concat(line(11, 0, 3)) });
  // Outlaw's Rest: the riders' fire on trodden earth in a clearing ringed with tents and old trees, and a wagon by it
  outdoor('scn_rest_fire', { block: [[0, 4]], name: 'The fire at Outlaw\'s Rest', theme: 'camp',
    ground: ['tt00tt00tt0t', 't00e000e000t', '000000000e00', 't0000000000t', '00000::::000', 'e000::::::00', '0000::f::c00', '00000::::000', '00000000000e', 't0e000000000', '000000000t00', 'tt0000000ttt'],
    props: put('T', [[2, 0], [7, 0]]).concat(put('Q', [[11, 2]]), put('U', [[1, 4]]), put('V', [[10, 1]]), put('n', [[3, 0]]), put('c', [[11, 6]]), put('L', [[0, 7]])),
    beams: [[6, 6, '255,140,50', 4.5, .3], [3, 1], [7, 1], [9, 2]],
    P: line(10, 3, 6).concat(line(11, 3, 6)), E: line(3, 2, 9).slice(0, 8) });
  // Hearthstone Priory: a plain room with a table, one candle in the window, the door on the near side
  room('scn_priory', { name: 'Hearthstone Priory', theme: 'parlor',
    rows: ['0s%0&00!s0',
           '0000000000',
           '!000000000',
           '000000000?',
           '000==00000',
           'z00000000z',
           '000000000%',
           '0000000000',
           'z00000000z',
           '0000000000'],
    shell: { top: 6, base: 0, glass: 'night', windows: [[1, 0], [7, 0], [0, 4], [0, 7]], shelves: [[3, 0], [9, 0], [9, 1], [9, 2]], sconces: [[0, 2], [9, 5], [0, 8], [9, 8]] },
    rug: area(2, 6, 1, 3), mood: 'rgba(36,22,52,.30)', beams: [[1, 2, '130,170,255', 1.8, .14], [7, 2, '130,170,255', 1.8, .14]],
    P: line(8, 2, 5).concat(line(9, 2, 5)), E: line(6, 2, 5).concat(line(7, 2, 5)) });

  // Gildhaven: the green room, a long table with the Factor behind it, the door on the near side
  room('scn_green_room', { name: 'The green room', theme: 'greenroom',
    rows: ['0000&00000',
           '0s000000s0',
           '0000000000',
           '000====000',
           '0000000000',
           '0000000000',
           'z00000000z',
           '0000000000',
           '0000000000',
           'z00000000z'],
    shell: { top: 6, base: 0, glass: 'night', cloth: '#1d5a3c', tint: 'rgba(36,120,72,.34)', windows: [[2, 0], [7, 0]], banners: [[3, 0], [6, 0]], shelves: back([0, 1, 8, 9]).concat(sides(10, [1, 2, 3])), sconces: sides(10, [5, 8]) },
    rug: area(2, 7, 2, 5), rugColor: ['rgba(28,86,58,.92)', '#e0b04a'], mood: 'rgba(14,30,34,.26)',
    beams: [[2, 2, '140,180,255', 1.8, .12], [7, 2, '140,180,255', 1.8, .12], [4, 4, '255,205,130', 3, .12]],
    P: line(8, 2, 5).concat(line(9, 2, 5)), E: line(5, 2, 5).concat(line(6, 2, 5)) });
  // Vol'Dun: the cathedral porch three levels up, its great door between two towers, and the plaza below
  outdoor('scn_cathedral_steps', { block: [[0, 2], [11, 2]], name: 'The cathedral steps', theme: 'stone',
    ground: ['000000000000', '000000000000', '000000000000', 'CCCCCCCCCCCC', 'BBBBBBBBBBBB', 'AAAAAAAAAAAA', 'f==========f', 'n==========n', '============', '============', '============', '============'],
    extra: { stairs: area(0, 11, 3, 5).map(([x, y]) => [x, y, 0, -1]) },
    buildings: [['tower', [[0, 0, 7], [1, 0, 7], [0, 1, 7]]], ['tower', [[10, 0, 7], [11, 0, 7], [11, 1, 7]]], ['hall', span(0, 2, 3, 6).concat(span(0, 8, 9, 6))], ['gatehouse', span(0, 4, 7, 6), [5, 0, 2]],
      ['paving', span(1, 2, 9, 3).concat(span(2, 1, 10, 3))]],
    props: put('z', [[1, 1], [10, 1], [2, 1], [9, 1], [1, 2], [10, 2]]).concat(put('f', [[3, 1], [8, 1]]), put('n', [[0, 0], [11, 0]])),
    beams: [[5, 1, '255,205,130', 3, .3]], P: line(10, 0, 3).concat(line(11, 0, 3)), E: line(10, 8, 11).concat(line(11, 8, 11)) });

  // Millstream: the chapel, pews either side of the aisle, a soup table before the altar
  room('scn_chapel', { name: 'The chapel', theme: 'chapel',
    rows: ['000s0000s000',
           '00000a000000',
           '00f000000f00',
           '000==0000000',
           '00mmm00mmm00',
           'z0000000000z',
           '00mmm000mm00',
           '000000000000',
           '000000000000',
           'z0000000000z',
           '000000000000',
           '000000000000'],
    shell: { top: 8, base: 0, windows: [[1, 0], [4, 0], [5, 0], [6, 0], [7, 0], [10, 0], [0, 2], [0, 6], [11, 2], [11, 6], [0, 10], [11, 10]], banners: [[2, 0], [9, 0], [0, 4], [11, 4], [0, 8], [11, 8]], sconces: [[3, 0], [8, 0]] },
    rug: [].concat(...[2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(y => (y & 1 ? [[5, y]] : [[5, y], [6, y]]))), mood: 'rgba(30,24,60,.24)',
    beams: [[2, 5, '90,140,255', 2.2], [9, 5, '240,180,70', 2.2], [2, 8, '235,80,90', 2.2], [9, 8, '90,200,140', 2.2], [5, 1, '255,225,160', 3, .2]],
    P: line(10, 1, 4).concat(line(11, 1, 4)), E: line(10, 7, 10).concat(line(11, 7, 10)) });
  // Aldermere Hold: the great hall at the head of two steps, a drill yard of trodden earth with the stables' hay and carts
  outdoor('scn_hold_yard', { name: 'The hold yard', theme: 'highland',
    ground: ['000000000000', '000000000000', 'n0000000000n', '============', '==::::::::==', 'f=::::::::=f', '==::::::::==', '==::::::::==', '==::::::::==', '============', '============', '============'],
    buildings: [['tower', [[0, 0, 6], [1, 0, 6], [0, 1, 6]]], ['tower', [[10, 0, 6], [11, 0, 6], [11, 1, 6]]], ['hall', span(0, 2, 9, 5), [5, 0, 2]], ['paving', span(1, 1, 10, 2)], ['steps', span(2, 1, 10, 1)]],
    props: put('n', [[3, 0], [8, 0]]).concat(put('f', [[3, 1], [8, 1]]), put('H', [[0, 7], [0, 8]]), put('V', [[11, 7]]), put('c', [[11, 8]]), put('Q', [[0, 3]])),
    beams: [[5, 1, '255,205,130', 3, .3]], P: line(10, 0, 3).concat(line(11, 0, 3)), E: line(10, 8, 11).concat(line(11, 8, 11)) });

  // ---- maps for the climax beats (5b part 3) ----
  // The north road: the track down the middle, the village burning to the east, black timber and woods to the west
  outdoor('scn_burning_road', { block: [[11, 9]], name: 'The north road', theme: 'plains',
    ground: ['t00t::000000', '0t00::000000', 't000::e00000', '00t0::000000', 't000::000000', '0000::0000e0', 't0t0::000000', '0000::000000', 't000::000000', '0t00::000000', '0000::00000t', 't000::00000t'],
    buildings: [KIT.hut('cottage', 10, 1, 2, 2.5), KIT.hut('barn', 10, 8, 2, 2.5), ['wall', [[11, 3, 1.5], [11, 4, 1]]]],
    props: put('!', [[10, 1], [9, 8], [11, 8], [11, 5], [7, 1]]).concat(put('v', [[11, 0], [10, 7], [7, 6]]), put('Q', [[8, 7]]), put('c', [[7, 3]])),
    beams: [[8, 8, '255,110,40', 4.5, .4], [9, 2, '255,110,40', 4.5, .4], [8, 4, '255,110,40', 3.5, .22]],
    P: line(10, 1, 4).concat(line(11, 1, 4)), E: line(4, 1, 4).concat(line(5, 1, 4)) });
  // A Marches garrison: the wall and its two gate towers, the farms beyond, the yard inside
  outdoor('scn_marches_gate', { block: [[1, 0], [0, 1], [11, 1], [1, 2], [0, 3], [11, 3]], name: 'The Marches gate', theme: 'plains',
    ground: ['t0000:00000t', '00000:000000', '00000:000000', '00000::00000', '00000::00000', '=====::=====', 'f====::====f', '=====::=====', '=====::=====', '=====::=====', '============', '============'],
    buildings: [KIT.hut('cottage', 2, 1, 2, 2.5), KIT.hut('cottage', 9, 1, 2, 2.5), ['wall', span(4, 0, 3, 3).concat(span(4, 8, 11, 3))], ['tower', [[4, 4, 5]]], ['tower', [[7, 4, 5]]]],
    props: put('n', [[4, 4], [7, 4]]).concat(put('H', [[0, 2], [11, 2], [10, 3]]), put('c', [[8, 2]]), put('V', [[2, 8], [0, 5]]), put('Q', [[11, 8]]), put('F', [[1, 3], [2, 3], [3, 3]])),
    beams: [[4, 5, '255,170,90', 2.4], [7, 5, '255,170,90', 2.4], [2, 3], [9, 3]],
    P: line(10, 0, 3).concat(line(11, 0, 3)), E: line(10, 8, 11).concat(line(11, 8, 11)) });
  // The Old King's barrow: the green mound, its stone mouth and the passage cut down to it, old stones in the grass
  outdoor('scn_barrow_stair', { block: area(0, 11, 0, 4).filter(([x, y]) => y > 2 ? x !== 5 && x !== 6 : x < 4 || x > 7 || y < 2), name: 'The barrow', theme: 'highland',
    ground: ['333333333333', '333333333333', '333300003333', 'CCCCC==CCCCC', 'BBBBB==BBBBB', '00000==00000', 'g000g==00g00', '000000000000', '0g0000000g00', '000000000000', '0000000000t0', '00000000000t'],
    buildings: [['paving', [[4, 2, 4], [7, 2, 4]]], ['gatehouse', [[5, 2, 4], [6, 2, 4]], [5, 2, 2]]],
    props: put('S', [[1, 0], [4, 0], [7, 0], [10, 0], [1, 6], [10, 7]]).concat(put('N', [[3, 7]]), put('g', [[2, 1], [9, 1]]), put('f', [[4, 2], [7, 2]]), put('d', [[11, 5]])),
    beams: [[5, 3, '110,225,255', 2.6, .2]], P: line(10, 0, 3).concat(line(11, 0, 3)), E: line(10, 6, 9).concat(line(11, 6, 9)) });
  // Crown Keep: the Steward's room, a desk, the seal on its nail, a candle
  room('scn_steward_room', { name: 'The Steward\'s room', theme: 'library',
    rows: ['1111111111',
           'AAAAAAAAAA',
           '!00000000?',
           '000===0000',
           '0000000000',
           'z00000000z',
           '0000000000',
           'f00000000f',
           '0000000000',
           '0000000000'],
    stairs: area(0, 9, 1, 1).map(([x, y]) => [x, y, 0, -1]),
    shell: { top: 7, base: 0, glass: 'night', windows: [[4, 0], [5, 0]], shelves: [[0, 0], [1, 0], [2, 0], [3, 0], [6, 0], [7, 0], [8, 0], [9, 0], [0, 1], [9, 1], [0, 2], [9, 2], [0, 3], [9, 3], [0, 4], [9, 4]], sconces: [[0, 6], [9, 6], [0, 8], [9, 8]] },
    rug: area(2, 7, 2, 5), mood: 'rgba(26,18,48,.32)', beams: [[4, 2, '140,180,255', 2.6, .2]],
    P: line(8, 1, 4).concat(line(9, 1, 4)), E: line(8, 5, 8).concat(line(9, 5, 8)) });
  // A back street: tall houses leaning in on either side, lamps, casks, a cart, two ways out
  outdoor('scn_alley', { block: [[8, 1], [9, 1], [10, 1], [9, 2], [1, 4], [1, 6]], name: 'A back street', theme: 'stone',
    ground: ['============', '============', '============', '============', '============', '============', '============', '============', '============', '============', '============', '============'],
    buildings: [['inn', [[0, 0, 3.5], [1, 0, 4], [2, 0, 3.5], [0, 1, 3.5], [0, 2, 3.5]]], ['house', [[9, 0, 3.5], [10, 0, 4], [11, 0, 3.5], [11, 1, 3.5], [10, 2, 3.5], [11, 2, 3.5]]],
      ['house', [[0, 3, 3], [1, 3, 3.5], [0, 4, 3]]], ['inn', [[11, 3, 3], [11, 4, 3]]], ['barn', [[0, 7, 2.5], [1, 7, 3], [0, 8, 2.5], [0, 9, 2.5]]], ['house', [[9, 7, 2.5], [10, 7, 3], [11, 7, 2.5], [11, 8, 2.5], [11, 9, 2.5]]],
      ['house', [[3, 0, 3], [4, 0, 3.5]]], ['inn', [[6, 0, 3.5], [7, 0, 3], [8, 0, 3]]], ['inn', [[0, 5, 3], [0, 6, 3.5], [1, 5, 3]]], ['house', [[11, 6, 3], [10, 6, 3.5]]],
      ['stall', [[2, 6, 1.5]]], ['stallb', [[9, 3, 1.5]]]],
    props: put('s', [[2, 1], [9, 8], [8, 2], [2, 4], [8, 6]]).concat(put('c', [[5, 4]]), put('V', [[7, 1], [1, 8]]), put('Q', [[10, 3]]), put('V', [[2, 7]]), put('c', [[8, 3]])),
    beams: [[1, 6, '255,180,90', 2.4], [9, 6, '255,180,90', 2.2], [4, 1, '255,180,90', 2], [1, 1, '255,180,90', 2.4], [10, 2, '255,180,90', 2.4], [1, 4, '255,180,90', 2], [10, 7, '255,180,90', 2]],
    P: line(10, 0, 3).concat(line(11, 0, 3)), E: line(10, 8, 11).concat(line(11, 8, 11)) });
  // Gildhaven: the Partners' long table
  room('scn_long_table', { name: 'The long table', theme: 'hall',
    rows: ['00s00&000s00',
           '000000000000',
           '000000000000',
           '00========00',
           '000000000000',
           'z0000000000z',
           '000000000000',
           'f0000000000f',
           'z0000000000z',
           '000000000000',
           '000000000000',
           'z0000000000z'],
    shell: { top: 7, base: 0, glass: 'night', cloth: '#1f3f6e', windows: [[1, 0], [3, 0], [8, 0], [10, 0], [0, 3], [11, 3], [0, 6], [11, 6]], banners: [[4, 0], [7, 0], [0, 4], [11, 4], [0, 9], [11, 9]], sconces: [[0, 1], [11, 1], [0, 7], [11, 7], [0, 10], [11, 10]] },
    rug: area(1, 10, 2, 4).concat([5, 6, 7, 8, 9, 10, 11].flatMap(y => (y & 1 ? [[5, y]] : [[5, y], [6, y]]))), mood: 'rgba(24,20,52,.28)',
    beams: [[2, 6, '130,170,255', 2, .13], [9, 6, '130,170,255', 2, .13]],
    P: line(10, 1, 4).concat(line(11, 1, 4)), E: line(10, 7, 10).concat(line(11, 7, 10)) });
  // Kingsway Cross (the human opening), the first thing a player sees, so a whole valley: a low wooded ridge far off, gentle slopes with a windmill, a river and its stone bridge, farms, the chapel of the Hearth, the coaching inn and toll-house
  // on the king's road, and wheat fields in front. Nothing tall stands south of anyone who speaks.
  (() => {
    const W = 20, rows = ['3', '3', '3', 'C', 'C', 'B', 'B', 'A', 'A', '0', '0', 'w', 'w', '0', '0', '0', '0', '0', '0', '0', '=', '=', '0', '0', '0', '0', '0', '0'];
    const bridge = [9, 10], H = rows.length;
    // rolling hills either side of the road: [x, y, height added, reach]
    const knolls = [[4, 5, 1, 3.6], [18, 6, 1, 3.8], [0, 8, .5, 3]];
    const LEVEL = { F: 5.5, E: 4.5, D: 3.5, C: 2.5, B: 1.5, A: .5 };
    const ground = rows.map((c, y) => { if (y > 8) return c === 'w' ? 'w'.repeat(9) + '00' + 'w'.repeat(9) : c.repeat(W);
      let r = ''; for (let x = 0; x < W; x++) {
        const up = x === 9 || x === 10 ? 0 : Math.max(0, ...knolls.map(([a, b, h, d]) => h * (1 - Math.hypot(x - a, y - b) / d)));
        const h = Math.min(3.5, (LEVEL[c] !== undefined ? LEVEL[c] : +c) + Math.round(up * 2) / 2);
        r += h % 1 ? 'ABCDEFGH'[h - .5] : String(h); }
      return r; });
    const roads = []; for (let y = 0; y < H; y++) if (rows[y] !== 'w' && rows[y] !== '=') for (const x of bridge) roads.push([x, y]);
    // landmarks: where each stands (the middle of its front row), and the tiles under it
    const lands = [['windmill', 4, 5, 1, 2], ['cottage', 4, 10, 2, 2], ['barn', 16, 9, 2, 2], ['cottage', 16, 14, 2, 2], ['chapel', 15, 17, 3, 3], ['inn', 3, 18, 3, 3], ['tollhouse', 7, 19, 1, 2]];
    const under = []; for (const [, x, y, hw, deep] of lands) for (let j = 0; j < deep; j++) for (let i = -hw; i <= hw; i++) under.push([x + i, y - j]);
    const used = new Set(under.map(t => t + ''));
    // [x, y] kept bare: where people stand and walk, and the road to them
    const keep = new Set(); const clear = (x0, x1, y) => { for (let x = x0; x <= x1; x++) keep.add(x + ',' + y); };
    clear(0, 19, 20); clear(0, 19, 21); clear(8, 11, 19); clear(11, 15, 19); clear(11, 14, 18); clear(15, 19, 19); clear(8, 11, 22); clear(15, 15, 22); clear(4, 4, 23); clear(8, 11, 23); clear(4, 12, 1); clear(8, 10, 0); clear(2, 12, 5); clear(8, 11, 24);
    for (let y = 0; y < H; y++) clear(9, 10, y); clear(8, 11, 26); clear(8, 11, 27);
    const props = [], put1 = (x, y, c) => { const k = x + ',' + y; if (x < 0 || x >= W || used.has(k) || keep.has(k) || rows[y] === 'w') return; used.add(k); props.push([x, y, c]); };
    // set pieces first
    for (const [x, y, c] of [[6, 1, '<'], [2, 2, 'N'], [3, 1, 'S'], [13, 17, 'L'], [12, 19, ')'], [8, 19, '('], [11, 19, '+'], [8, 22, '+'], [12, 18, 'n'], [7, 22, 'n'], [18, 19, 'V'], [11, 22, 's'], [0, 19, 'V'], [1, 19, 'Q'], [13, 19, 's'], [5, 8, 'U'], [14, 7, 'g'], [3, 23, 'c'], [6, 24, 'H'], [2, 26, 'H'], [17, 24, 'H'], [12, 15, 'f']]) put1(x, y, c);
    for (let x = 0; x < W; x++) { if (x < 8 || x > 11) { put1(x, 10, x % 5 === 2 ? 'b' : '"'); put1(x, 13, x % 4 === 1 ? 'b' : '"'); } if (x % 7 !== 3) { put1(x, 22, x < 8 || x > 11 ? 'B' : '"'); } }
    for (let x = 12; x <= 18; x++) for (const y of [24, 25]) put1(x, y, '|'); for (let x = 1; x <= 6; x++) for (const y of [25, 26]) put1(x, y, '|');
    for (let x = 12; x <= 17; x++) for (const y of [7, 8]) put1(x, y, (x + y) % 5 ? '|' : 'H');
    // woods: thick along the edges and the ridge, thinning into the open
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const n = ((x * 73856093) ^ (y * 19349663)) >>> 0, edge = x < 2 || x > W - 3, h = (n % 100) / 100;
      const grove = Math.sin(x * 1.1 + y * .5) + Math.sin(x * .45 - y * .9); // clumps, not an even scatter
      const wood = y < 3 ? .5 : y < 10 ? (edge ? .85 : x < 8 || x > 11 ? (grove > .5 ? .7 : .07) : 0) : edge ? .55 : .05;
      if (h < wood && !(y > 22 && !edge)) put1(x, y, y < 6 ? (n % 3 ? 't' : 'T') : n % 11 === 0 ? 'T' : 't');
      else if (h > .9 && y < 24) put1(x, y, n % 2 ? '"' : 'b');
    }
    return outdoor('scn_kingsway_cross', { name: 'Kingsway Cross', theme: 'plains', ground, roads, props, block: under,
      buildings: [['paving', [[9, 11, .5], [10, 11, .5], [9, 12, .5], [10, 12, .5]]], ['well', [[16, 19, 1]]], ['stall', [[18, 18, 1.5]]], ['stallb', [[19, 19, 1.5]]]],
      beams: [[3, 19, '255,200,110', 2.6, .3], [7, 19, '255,200,110', 2.2, .28], [13, 17, '255,210,130', 2.4, .25], [15, 17, '255,190,110', 2.2, .2], [16, 14, '255,200,110', 1.8, .2], [4, 10, '255,200,110', 1.8, .2]],
      landmarks: lands.map(([k, x, y]) => ({ k, x, y })).concat([{ k: 'bridge', x: 9, y: 12, dx: .866 }]), haze: 9, seal: true,
      P: line(26, 8, 11).concat(line(27, 8, 11)), E: line(21, 12, 19) });
  })();

  // A farmyard: the thatched house with its door, the burned barn still smoking across the yard, hay, a fence and a cart
  outdoor('scn_farmyard', { name: 'A farmyard', theme: 'plains',
    ground: ['t000000000tt', '000000000000', '000000000000', '000:00000000', '000:::000000', '0c00::::::00', '0000::000000', 't000::00000t', '0000::000000', '0000::0000t0', '000000000000', 't0000000000t'],
    buildings: [['cottage', [[1, 1, 2], [2, 1, 2], [3, 1, 2], [4, 1, 2], [1, 2, 2.5], [2, 2, 2.5], [3, 2, 2.5], [4, 2, 2.5], [1, 3, 2], [2, 3, 2], [4, 3, 2]], [2, 3, 2]],
      ['barn', [[8, 1, 2], [9, 1, 2.5], [10, 1, 2], [8, 2, 1.5], [10, 3, 1]]]],
    props: put('!', [[9, 2]]).concat(put('v', [[9, 3], [8, 3], [10, 2]]), put('H', [[6, 1], [6, 2]]), put('V', [[0, 3]]), put('Q', [[5, 1]]), put('F', [[1, 8], [2, 8], [3, 8], [8, 8], [9, 8], [10, 8]])),
    beams: [[2, 4, '255,180,90', 2.2], [3, 3, '255,180,90', 1.8], [8, 2, '255,110,40', 3.4, .26]],
    P: line(10, 1, 4).concat(line(11, 1, 4)), E: line(10, 6, 9).concat(line(11, 6, 9)) });
  // Under Vol'Dun: the tithe door, the slot where the books go in
  room('scn_tithe_door', { name: 'The tithe door', theme: 'undercroft',
    rows: ['00%0z$z%00',
           '0z000?00z0',
           '0000000000',
           '0f000000f0',
           '0000000000',
           '00z0000z00',
           '0000000000',
           '0000000000',
           '0000000000',
           '0000000000'],
    shell: { top: 7, base: 0, rough: 1, cloth: '#4a2a72', banners: [[2, 0], [7, 0]], shelves: sides(10, [1, 2, 4]), sconces: back([1, 8]).concat(sides(10, [6, 8])) },
    rug: area(4, 5, 2, 9), rugColor: ['rgba(62,34,92,.9)', '#8fd8c2'], mood: 'rgba(10,12,44,.40)',
    beams: [[5, 1, '90,235,200', 3.2, .22], [4, 6, '255,180,100', 3, .12]],
    P: line(8, 1, 4).concat(line(9, 1, 4)), E: line(8, 5, 8).concat(line(9, 5, 8)) });
  // Vol'Dun: the Inner Circle, a ring of tables, lamps all round, no windows
  room('scn_inner_circle', { name: 'The Inner Circle', theme: 'circle',
    rows: ['000000000000',
           '0f00f00f00f0',
           '000000000000',
           '000======000',
           '000=0000=000',
           '0f0=0000=0f0',
           '000=0000=000',
           '000==00==000',
           '000000000000',
           '0f00000000f0',
           '000000000000',
           '000000000000'],
    shell: { top: 7, base: 0, cloth: '#4a2a72', tint: 'rgba(70,30,100,.2)', shelves: back([0, 1, 2, 3, 8, 9, 10, 11]).concat(sides(12, [1, 2, 3, 5, 6, 7])), banners: [[4, 0], [5, 0], [6, 0], [7, 0], [0, 4], [11, 4]], sconces: sides(12, [8, 10]) },
    rug: area(4, 7, 4, 6), rugColor: ['rgba(62,34,92,.92)', '#e0b04a'], mood: 'rgba(22,8,40,.34)',
    beams: [[5, 5, '200,140,255', 3.2, .18], [5, 1, '255,180,100', 3, .12]],
    P: line(10, 1, 4).concat(line(11, 1, 4)), E: line(10, 7, 10).concat(line(11, 7, 10)) });
  // Whitestone: the burial ground under the abbey, its chapel and lit windows at the back, yews at the corners
  outdoor('scn_abbey_graves', { name: 'The burial ground', theme: 'fen',
    ground: ['000000000000', '0000000000t0', '0g0g0g0g0g00', '00000:000000', '0g0g0g0g0g00', '00000:000000', '0g0g0:0g0g00', '00000:000000', 't0000:00000t', '00000:000000', '00000:000000', '0t000:0000t0'],
    buildings: [['wall', span(0, 0, 3, 3).concat(span(0, 8, 11, 3))], ['chapel', span(0, 4, 7, 5), [5, 0, 2]]],
    props: put('T', [[0, 1], [11, 1]]).concat(put('s', [[3, 1], [8, 1], [2, 5]]), put('N', [[11, 5]]), put('d', [[0, 7]]), put('S', [[11, 7]])),
    beams: [[4, 1, '255,195,110', 2.6, .3], [7, 1, '255,195,110', 2.6, .3]],
    P: line(10, 0, 3).concat(line(11, 2, 5)), E: line(10, 8, 11).concat(line(9, 8, 11)) });

  // A cellar where a plotters' cell met: straw, barrels, one lamp
  room('scn_cellar', { name: 'A cellar', theme: 'undercroft',
    rows: ['~%%0000%b~',
           '~00000000~',
           '~z00=00%z~',
           '~00000000~',
           '~00000000~',
           '~z000000z~',
           '~00000000~',
           '~f0000000~',
           '~00000000~',
           '~00000000~'],
    shell: { top: 5, base: 0, rough: 1, sconces: [[2, 0], [7, 0], [0, 4], [9, 4]] },
    mood: 'rgba(12,16,46,.32)', beams: [[4, 3, '255,190,110', 3.2, .24], [0, 3, '80,190,220', 1.8, .2], [0, 7, '80,190,220', 1.8, .2], [9, 3, '80,190,220', 1.8, .2], [4, 7, '255,175,100', 3, .13]],
    P: line(8, 1, 4).concat(line(9, 1, 4)), E: line(8, 5, 8).concat(line(9, 5, 8)) });

  // ---- the scenes ----
  const party3 = (a, b, c) => [{ party: 0, at: a }, { party: 1, at: b }, { party: 2, at: c }];
  const who = (id, primary, at, face, extra) => Object.assign({ id, name: (C.SPEAKERS[id] || {}).title || id, primary, team: 'E', at, face }, extra || {});
  // walk-ons in a class whose first art is a woman (enchanter, songweaver, druid) were drawn as women before both sexes had art; they stay women
  // (a Lord excepted), so crowds keep their mix (design/gender_art.md)
  const extra = (id, name, primary, at, face, more) => Object.assign({ id, name, primary, team: 'E', at, face }, ['enchanter', 'songweaver', 'druid'].includes(primary) && !/\bLord\b/.test(name) ? { fem: true } : {}, more || {});
  C.SCENES = {
    // The human opening at Kingsway Cross: the party walks up the road and the Crown's toll-clerk steps out to count them.
    // The opening at Kingsway Cross: the clerk counts boots, then the crossroads shows the realm instead of telling it (2026-11-29):
    // a Crown crier posts the Interval, a Syndicate wagon rolls through unstopped, a Synod registrar walks a chalk-handed girl to Vol'Dun
    // past a Hearthwatch sister with a cup, and Banner riders watch from the ridge. The opening's first and last paragraphs stay as narration.
    opening_human: { map: 'scn_kingsway_cross', place: 'Kingsway Cross', time: 'Morning', story: st => st.world.flags.opening,
      zoom: 1.6, talkZoom: 4.8, // starts on the whole valley, then goes in and stays close
      cast: [{ party: 0, at: [9, 27], off: true }, { party: 1, at: [10, 27], off: true }, { party: 2, at: [9, 27], off: true },
        { id: 'clerk', name: 'Toll-clerk', primary: 'acolyte', team: 'E', at: [7, 20], face: 'right' },
        { id: 'crier', name: 'Crown crier', primary: 'squire', team: 'E', at: [13, 18], face: 'up' },
        { id: 'carter', name: 'Carter', primary: 'squire', team: 'E', at: [15, 22], face: 'left' },
        { id: 'sister', name: 'Hearthwatch sister', primary: 'cleric', team: 'E', at: [15, 19], face: 'left' },
        { id: 'driver', name: 'Syndicate driver', primary: 'rogue', team: 'E', at: [19, 20], face: 'left', off: true, mount: 'wagon' },
        { id: 'registrar', name: 'Synod registrar', primary: 'wizard', team: 'E', at: [19, 21], face: 'left', off: true },
        { id: 'girl', name: 'Girl', primary: 'apprentice', team: 'E', at: [19, 20], face: 'left', off: true },
        { id: 'rider1', name: 'Banner rider', primary: 'warrior', team: 'E', at: [8, 0], face: 'down', off: true },
        { id: 'rider2', name: 'Banner rider', primary: 'ranger', team: 'E', at: [10, 0], face: 'left', off: true },
        // the crossroads' own people: they say nothing, they make it a place
        { id: 'guard1', name: 'Toll guard', primary: 'warrior', team: 'E', at: [11, 20], face: 'left' },
        { id: 'guard2', name: 'Toll guard', primary: 'sentinel', team: 'E', at: [8, 21], face: 'up' },
        { id: 'trader', name: 'Stallholder', primary: 'acolyte', team: 'E', at: [18, 19], face: 'down' },
        { id: 'buyer', name: 'Traveller', primary: 'scout', team: 'E', at: [17, 19], face: 'right' },
        { id: 'farmer', name: 'Farmer', primary: 'squire', team: 'E', at: [4, 23], face: 'right' }],
      steps: st => { const paras = String(st.world.flags.opening || '').split(/\n\s*\n/), first = paras[0] || '', last = paras.length > 1 ? paras[paras.length - 1] : '';
        const P = ['p0', 'p1', 'p2'], look = to => P.map(p => ({ face: p, to }));
        // The leader's words are the player's choice (design/scene_polish.md, phase 3): each point offers a kind, a blunt and a cold reply, and
        // whoever is answered reacts to the one picked. Flavour only. No backstory: the leader talks about what is in front of them; the name is the player's own.
        const lead = (st.party && st.party.length ? st.roster.find(u => u.id === st.party[0]) : st.roster[0]) || {}, name = lead.name || 'No name';
        const talk = (...opts) => ({ choose: opts.map((o, i) => Object.assign({ id: 't' + i }, o)), talk: true, who: 'p0' });
        return [
        { narrate: first },
        { zoom: 4.8, at: [9, 25], ms: 2400 }, // in on the south road where the party comes in; the camera then walks up with them
        { enter: 'p0', from: [9, 27], at: [9, 22], wait: false }, { wait: 250 }, { enter: 'p1', from: [10, 27], at: [8, 23], wait: false }, { wait: 250 }, { enter: 'p2', from: [9, 27], at: [10, 23] },
        { emote: 'clerk', mark: '!' }, { walk: 'clerk', to: [9, 21] }, { face: 'clerk', to: 'p0' }, ...look('clerk'),
        { say: 'clerk', text: 'A halfpenny a head for the Crown\'s road. Three of you, and six boots. I count the boots.' },
        talk({ label: 'Here. Three halfpence, and one for your trouble.', then: [{ say: 'clerk', text: 'Trouble\'s free. I\'ll take the halfpenny anyway.' }] },
          { label: 'Three halfpence. Count them as carefully as the boots.', then: [{ say: 'clerk', text: 'I always do.' }] },
          { label: '[Pay without a word.]', silent: true, then: [{ narrate: 'You set three coins on the post.' }, { say: 'clerk', text: 'Talkative. I like that in a traveller.' }] }),
        { say: 'clerk', text: 'And a name for the book.' },
        talk({ label: name + '. Glad to be in it.', then: [{ say: 'clerk', text: name + '. Don\'t be glad. The book is mostly debts.' }] },
          { label: name + '. That\'s all you need.', then: [{ say: 'clerk', text: name + '. No town after it? Suits me. The book only asks.' }] },
          { label: 'Write what you like.', then: [{ say: 'clerk', text: 'Then you\'re "three halfpence, six boots." I\'ve written worse.' }] }),
        // the Crown: the Interval, and nobody says how long
        { narrate: 'Behind him, a crier is nailing a notice to the post by the well.' },
        { focus: 'crier' }, { face: 'crier', to: 'down' }, ...look('crier'), { face: 'carter', to: 'crier' }, { face: 'sister', to: 'crier' },
        { say: 'crier', text: 'By the Steward\'s seal, in the name of the king who will be: the roads are the Crown\'s, the toll is the Crown\'s, and the Interval continues.' },
        { say: 'carter', text: 'Continues how long, then?' },
        { face: 'crier', to: 'carter' }, { say: 'crier', text: 'That isn\'t on the notice.' },
        talk({ label: 'Hard work, posting news nobody wants.', then: [{ face: 'crier', to: 'p0' }, { say: 'crier', text: 'Nobody wants it. Everybody reads it.' }, { face: 'crier', to: 'down' }] },
          { label: 'Then who decides when it ends?', then: [{ face: 'crier', to: 'p0' }, { say: 'crier', text: 'The lords. When they agree.' }, { say: 'carter', text: 'So never, then.' },
            { say: 'crier', text: 'Mind the notice, friend. It\'s the law.' }, { face: 'crier', to: 'down' }] },
          { label: '[Say nothing.]', silent: true, then: [{ say: 'carter', text: 'Nobody ever asks the next question.' }] }),
        // the Syndicate: paid in advance, for everything
        { enter: 'driver', from: [19, 20], at: [12, 20] }, { face: 'clerk', to: 'driver' },
        { narrate: 'A grain wagon with a Syndicate seal on its tailboard rolls through the toll without slowing. The clerk waves it on.' },
        { exit: 'driver', to: [0, 20], wait: false }, { wait: 1200 },
        { say: 'carter', text: 'He never paid!' }, { face: 'clerk', to: 'carter' },
        { say: 'clerk', text: 'Syndicate. Paid in advance.' }, { say: 'carter', text: 'For what?' }, { say: 'clerk', text: 'For everything.' },
        { face: 'clerk', to: 'p0' },
        talk({ label: 'It must make your day easier, at least.', then: [{ say: 'clerk', text: 'Easier. Not cheaper. Somebody always pays, later, with interest. You\'ll meet the men who collect it, if you stay on this road.' }] },
          { label: 'And someone who can\'t pay in advance?', then: [{ say: 'clerk', text: 'Pays later. With interest. You\'ll meet the men who collect it, if you stay on this road.' }] },
          { label: 'Then I know who really owns this road.', then: [{ say: 'clerk', text: 'Say that louder and see who comes to collect. They do collect, on this road.' }] }),
        // the Synod and the Hearthwatch: the registrar, the girl, the cup
        { enter: 'registrar', from: [19, 21], at: [13, 21], wait: false }, { wait: 300 }, { enter: 'girl', from: [19, 20], at: [12, 21] },
        ...look('girl'), { face: 'clerk', to: 'girl' },
        { narrate: 'A Synod registrar comes down the road with a girl beside him. Her hands are marked with chalk, palm and back.' },
        { walk: 'sister', to: [12, 20] }, { face: 'sister', to: 'girl' }, { face: 'girl', to: 'sister' },
        { narrate: 'The sister at the well holds out a cup of water.' },
        { face: 'registrar', to: 'girl' }, { say: 'registrar', text: 'Quickly. Vol\'Dun is a long walk.' },
        { face: 'sister', to: 'registrar' }, { say: 'sister', text: 'Then she\'ll need the water.' },
        { emote: 'girl', mark: '…' }, ...look('girl'),
        talk({ label: 'Drink it slowly. It\'s a long road, but you won\'t walk it alone.', then: [{ face: 'girl', to: 'p0' }, { wait: 500 }, { face: 'registrar', to: 'p0' },
            { say: 'registrar', text: 'She won\'t. She has me.' }, { face: 'registrar', to: 'left' }] },
          { label: 'Is she going because she wants to?', then: [{ face: 'registrar', to: 'p0' }, { say: 'registrar', text: 'She is going because she has the mark. Wanting doesn\'t come into it.' },
            { say: 'sister', text: 'It never does, with the Synod.' }, { face: 'registrar', to: 'sister' }, { say: 'registrar', text: 'Then take it up with them. They keep a list of people who do.' }, { face: 'girl', to: 'p0' }, { face: 'registrar', to: 'left' }] },
          { label: 'Not my road. Not my business.', then: [{ face: 'sister', to: 'p0' }, { say: 'sister', text: 'It\'s everyone\'s road.' }, { face: 'sister', to: 'girl' }] }), { exit: 'registrar', to: [0, 21], wait: false }, { wait: 300 }, { exit: 'girl', to: [0, 20] },
        { walk: 'sister', to: [15, 19] }, { face: 'sister', to: 'left' },
        // the Broken Banner: on the ridge, then gone
        { zoom: 3.2, at: [9, 2], ms: 2600 }, { enter: 'rider1', from: [8, 0], at: [8, 1], wait: false }, { enter: 'rider2', from: [10, 0], at: [10, 1] },
        { focus: 'rider1' }, { emote: 'carter', mark: '!' }, ...look('rider1'), { face: 'clerk', to: 'rider1' },
        { narrate: 'Up on the ridge, two riders under a torn banner sit their horses and watch the crossroads. Then they turn away.' },
        { exit: 'rider1', to: [8, 0], wait: false }, { exit: 'rider2', to: [10, 0] }, { zoom: 4.8, at: 'p0', ms: 2000 },
        { say: 'clerk', text: 'Broken Banner. Deserters or heroes, depends who you ask. Don\'t wave. They remember faces.' },
        talk({ label: 'Heroes to someone, then. Most people are.', then: [{ say: 'clerk', text: 'Debtors to someone, too. I\'d rather count them.' }] },
          { label: 'And what do you say they are?', then: [{ say: 'clerk', text: 'I say they don\'t pay the toll.' }] },
          { label: 'I wasn\'t going to wave.', then: [{ say: 'clerk', text: 'Good. A face kept to yourself is a cheap one.' }] }),
        // and you, with no colours
        { face: 'clerk', to: 'p0' }, ...look('clerk'),
        { say: 'clerk', text: 'No colours on you. Every one of that lot\'d like to sell you some.' },
        talk({ label: 'Maybe one of them is worth buying.', then: [{ say: 'clerk', text: 'Maybe. Read the price twice.' }] },
          { label: 'Then they can tell me what they\'re selling. All of it.', then: [{ say: 'clerk', text: 'Ha. Ask the crier how long the Interval lasts, and see how far that gets you.' }] },
          { label: 'I\'ll choose my own colours.', then: [{ emote: 'clerk', mark: '…' }, { say: 'clerk', text: 'Everyone says that. Then winter comes.' }] })
        ].concat(last ? [{ narrate: last }] : [], [{ walk: 'clerk', to: [7, 20] }, { face: 'clerk', to: 'p0' }, { face: 'p0', to: 'up' }]); } },

    // ===== Inductions: the first real meeting with each power (data/faction_quests.js) =====
    // Crown Keep: Harte walks the line of new Swords; Voss watches from the gallery and leaves before the end.
    fq_induct_crown: { move: true, map: 'scn_keep_yard', place: 'Crown Keep', time: 'Dawn',
      cast: party3([9, 7], [8, 7], [7, 7]).concat([extra('r1', 'Recruit', 'squire', [2, 7], 'up'), extra('r2', 'Recruit', 'squire', [3, 7], 'up'), extra('r3', 'Recruit', 'squire', [4, 7], 'up'),
        extra('r4', 'Recruit', 'squire', [5, 7], 'up'), extra('r5', 'Recruit', 'squire', [6, 7], 'up'),
        who('harte', 'warrior', [5, 5], 'down'), who('voss', 'paladin', [5, 1], 'down')]),
      // the line faces Harte, and keeps facing him as he walks it
      steps: [{ face: 'r1', to: 'harte' }, { face: 'r2', to: 'harte' }, { face: 'r3', to: 'harte' }, { face: 'r4', to: 'harte' }, { face: 'r5', to: 'harte' }, { face: 'p0', to: 'harte' }, { face: 'p1', to: 'harte' }, { face: 'p2', to: 'harte' }, { setup: true },
        { walk: 'harte', to: [9, 6] }, { face: 'harte', to: 'p0' }, { face: 'r1', to: 'harte' }, { face: 'r2', to: 'harte' }, { face: 'r3', to: 'harte' }, { face: 'r4', to: 'harte' }, { face: 'r5', to: 'harte' }, { face: 'p0', to: 'harte' },
        { line: 0 }, { line: 1 }, { line: 2 }, { face: 'harte', to: 'r3' }, { line: 3 },
        { focus: 'voss' }, { line: 4 }, { face: 'harte', to: 'p0' }, { line: 5 },
        { exit: 'voss', to: [1, 1] }, { line: 6 }, { ask: 7 }] },
    // Gildhaven: Marsh writes your name; Crane signs on the gallery and is gone.
    fq_induct_syndicate: { move: true, map: 'scn_counting_floor', place: 'Gildhaven', time: 'Morning',
      cast: party3([5, 11], [4, 11], [6, 11]).map(c => Object.assign(c, { off: true })).concat([
        extra('k1', 'Clerk', 'apprentice', [3, 4], 'down'), extra('k2', 'Clerk', 'apprentice', [6, 4], 'down'), extra('k3', 'Clerk', 'apprentice', [3, 6], 'down'), extra('k4', 'Clerk', 'apprentice', [9, 6], 'down'),
        who('marsh', 'rogue', [5, 8], 'down'), who('crane', 'enchanter', [6, 1], 'down'), extra('k5', 'Clerk', 'apprentice', [8, 1], 'left')]),
      steps: [{ setup: true },
        { enter: 'p0', from: [5, 11], at: [5, 10], wait: false }, { wait: 250 }, { enter: 'p1', from: [4, 11], at: [4, 11] }, { enter: 'p2', from: [6, 11], at: [6, 11] },
        { face: 'p0', to: 'marsh' }, { face: 'marsh', to: 'p0' },
        { line: 0 }, { line: 1 },
        { focus: 'crane' }, { line: 2 }, { walk: 'k5', to: [7, 1] }, { exit: 'crane', to: [1, 1] }, { walk: 'k5', to: [8, 1] },
        { line: 3 }, { ask: 4 }] },
    // Vol'Dun: hand on the warm stone; the Archon crosses the gallery and remarks on the weather.
    fq_induct_synod: { move: true, map: 'scn_ward_hall', place: 'Vol\'Dun', time: 'Evening',
      cast: party3([6, 11], [5, 11], [7, 11]).map(c => Object.assign(c, { off: true })).concat([who('vell', 'cleric', [7, 6], 'left'), who('ilvane', 'wizard', [2, 1], 'right', { off: true })]),
      steps: [{ setup: true },
        { enter: 'p0', from: [6, 11], at: [6, 7], wait: false }, { wait: 300 }, { enter: 'p1', from: [5, 11], at: [5, 10], wait: false }, { wait: 300 }, { enter: 'p2', from: [7, 11], at: [7, 10] },
        { face: 'p0', to: 'up' }, { face: 'vell', to: 'p0' },
        { line: 0 }, { line: 1 }, { emote: 'p0', mark: '✦' }, { line: 2 }, { line: 3 },
        { enter: 'ilvane', from: [1, 1], at: [6, 1] }, { face: 'ilvane', to: 'down' }, { line: 4 }, { line: 5 }, { exit: 'ilvane', to: [10, 1] },
        { face: 'vell', to: 'p0' }, { line: 6 }, { ask: 7 }] },
    // Outlaw's Rest: the end of Old Standard's story, and Rook stands you up by the fire.
    fq_induct_broken_banner: { move: true, map: 'scn_rest_fire', place: 'Outlaw\'s Rest', time: 'Night',
      cast: party3([5, 7], [4, 8], [4, 6]).concat([who('old_standard', 'warlord', [6, 5], 'down'), who('rook', 'archer', [8, 6], 'left'),
        extra('d1', 'Rider', 'warrior', [8, 4], 'left'), extra('d2', 'Rider', 'scout', [4, 4], 'right'), extra('d3', 'Rider', 'archer', [8, 8], 'left'), extra('d4', 'Rider', 'warrior', [6, 9], 'up'), extra('d5', 'Rider', 'rogue', [2, 7], 'right')]),
      steps: [{ face: 'p0', to: 'old_standard' }, { face: 'p1', to: 'old_standard' }, { face: 'p2', to: 'old_standard' }, { setup: true },
        { line: 0 }, { line: 1 }, { line: 2 }, { focus: 'rook' }, { line: 3 },
        { walk: 'rook', to: [6, 8] }, { face: 'rook', to: 'p0' }, { face: 'p0', to: 'rook' },
        { line: 4 }, { ask: 5 }] },
    // Hearthstone Priory: Teodor has the door open before you knock; Agathe mends in the corner.
    fq_induct_hearthwatch: { move: true, map: 'scn_priory', place: 'Hearthstone Priory', time: 'Dusk',
      cast: party3([4, 9], [3, 9], [5, 9]).map(c => Object.assign(c, { off: true })).concat([who('teodor', 'monk', [4, 8], 'down'), who('agathe', 'cleric', [1, 2], 'right')]),
      steps: [{ setup: true },
        { enter: 'p0', from: [4, 9], at: [4, 9] }, { face: 'teodor', to: 'p0' }, { wait: 300 },
        { walk: 'teodor', to: [4, 2], wait: false }, { wait: 500 }, { walk: 'p0', to: [4, 3], wait: false }, { enter: 'p1', from: [3, 9], at: [2, 4], wait: false }, { wait: 300 }, { enter: 'p2', from: [5, 9], at: [6, 4] },
        { face: 'teodor', to: 'up' }, { wait: 300 },
        { line: 0 }, { face: 'teodor', to: 'p0' }, { line: 1 },
        { focus: 'agathe' }, { line: 2 }, { line: 3 }, { face: 'p0', to: 'agathe' }, { face: 'p0', to: 'teodor' },
        { ask: 4 }] },

    // ===== First meetings: watch only (data/meetings.js). `watch` scenes end without a choice and mark the beat seen. =====
    // Crown Keep, petition morning: the ox, the writ, and the seal.
    meet_crown_keep: { move: true, watch: true, map: 'scn_keep_yard', place: 'Crown Keep', time: 'Morning',
      cast: party3([5, 10], [6, 11], [4, 11]).concat([who('voss', 'paladin', [5, 3], 'down'), who('harrow', 'enchanter', [7, 2], 'down'),
        who('farm_boy', 'squire', [5, 4], 'up'), extra('q1', 'Petitioner', 'acolyte', [5, 6], 'up'), who('dunmere_steward', 'bard', [6, 7], 'up'), extra('q2', 'Petitioner', 'scout', [5, 8], 'up'),
        extra('q3', 'Petitioner', 'acolyte', [6, 9], 'up'), extra('g1', 'Keep guard', 'sentinel', [3, 3], 'down'), extra('g2', 'Keep guard', 'sentinel', [9, 4], 'left')]),
      steps: [{ face: 'p0', to: 'up' }, { face: 'p1', to: 'up' }, { face: 'p2', to: 'up' }, { setup: true },
        { focus: 'farm_boy' }, { line: 0 }, { line: 1 }, { line: 2 }, { line: 3 },
        { focus: 'dunmere_steward' }, { line: 4 }, { walk: 'dunmere_steward', to: [6, 4] }, { face: 'dunmere_steward', to: 'voss' }, { face: 'voss', to: 'dunmere_steward' }, { line: 5 },
        { focus: 'harrow' }, { line: 6 }, { face: 'harrow', to: 'voss' }, { line: 7 }, { line: 8 },
        { face: 'voss', to: 'farm_boy' }, { line: 9 }, { line: 10 }, { line: 11 }, { face: 'voss', to: 'left' }, { line: 12 }, { face: 'voss', to: 'down' }, { line: 13 },
        { exit: 'farm_boy', to: [0, 6] }] },
    // Gildhaven, the green room: three cargoes, then every cargo.
    meet_gildhaven: { move: true, watch: true, map: 'scn_green_room', place: 'Gildhaven', time: 'Afternoon',
      cast: party3([4, 8], [3, 9], [5, 9]).concat([who('crane', 'enchanter', [4, 2], 'down'), who('ship_owner', 'scout', [4, 4], 'up'), extra('clerk', 'Clerk', 'apprentice', [8, 9], 'up', { off: true })]),
      steps: [{ face: 'p0', to: 'up' }, { face: 'p1', to: 'up' }, { face: 'p2', to: 'up' }, { setup: true },
        { line: 0 }, { line: 1 }, { line: 2 }, { line: 3 }, { line: 4 }, { line: 5 },
        { enter: 'clerk', from: [8, 9], at: [5, 2] }, { face: 'clerk', to: 'crane' }, { line: 6 }, { exit: 'clerk', to: [8, 9] },
        { line: 7 }, { line: 8 }, { line: 9 }, { line: 10 }, { line: 11 }] },
    // Vol'Dun, the cathedral steps: chalk, and a bone-setter taken below.
    meet_voldun: { move: true, watch: true, map: 'scn_cathedral_steps', place: 'Vol\'Dun', time: 'Morning',
      cast: party3([1, 8], [2, 9], [1, 9]).concat([who('ilvane', 'wizard', [4, 4], 'down'), extra('c1', 'Child', 'acolyte', [3, 5], 'up'), who('child', 'acolyte', [4, 5], 'up'), extra('c3', 'Child', 'squire', [5, 5], 'up'),
        who('thorne', 'inquisitor', [6, 11], 'up', { off: true }), who('hedda', 'druid', [7, 11], 'up', { off: true })]),
      steps: [{ face: 'p0', to: 'ilvane' }, { face: 'p1', to: 'ilvane' }, { face: 'p2', to: 'ilvane' }, { setup: true },
        { line: 0 }, { line: 1 }, { line: 2 }, { line: 3 },
        { line: 4 }, { enter: 'thorne', from: [6, 11], at: [6, 6], wait: false }, { wait: 250 }, { enter: 'hedda', from: [7, 11], at: [7, 6] },
        { face: 'c1', to: 'thorne' }, { face: 'child', to: 'thorne' }, { face: 'c3', to: 'thorne' }, { face: 'thorne', to: 'ilvane' },
        { line: 5 }, { line: 6 }, { walk: 'ilvane', to: [6, 5] }, { face: 'ilvane', to: 'hedda' }, { line: 7 }, { line: 8 }, { face: 'hedda', to: 'ilvane' }, { line: 9 }, { line: 10 },
        { exit: 'hedda', to: [11, 5], wait: false }, { wait: 300 }, { exit: 'thorne', to: [11, 4] },
        { face: 'ilvane', to: 'up' }, { line: 11 }, { line: 12 }, { walk: 'ilvane', to: [4, 4] }, { face: 'ilvane', to: 'down' }, { face: 'child', to: 'ilvane' }, { line: 13 }] },
    // Outlaw's Rest: a Crown wagon shared out, a third of it back where it came from.
    meet_outlaws_rest: { move: true, watch: true, map: 'scn_rest_fire', place: 'Outlaw\'s Rest', time: 'Afternoon',
      cast: party3([4, 8], [3, 7], [3, 9]).concat([who('old_standard', 'warlord', [6, 5], 'down'), who('young_rider', 'scout', [7, 7], 'up'), who('wil', 'squire', [10, 7], 'left'),
        who('driver', 'acolyte', [9, 7], 'left'), extra('d1', 'Rider', 'warrior', [8, 4], 'left'), extra('d2', 'Rider', 'archer', [4, 4], 'right'), extra('d3', 'Rider', 'rogue', [8, 8], 'up')]),
      steps: [{ face: 'p0', to: 'old_standard' }, { face: 'p1', to: 'old_standard' }, { face: 'p2', to: 'old_standard' }, { setup: true },
        { line: 0 }, { line: 1 }, { line: 2 }, { focus: 'young_rider' }, { line: 3 }, { face: 'old_standard', to: 'young_rider' }, { line: 4 }, { line: 5 }, { line: 6 },
        { focus: 'wil' }, { line: 7 }, { emote: 'wil', mark: '!' }, { line: 8 }, { face: 'old_standard', to: 'wil' }, { line: 9 },
        { walk: 'wil', to: [10, 6] }, { face: 'wil', to: 'driver' }, { line: 10 }, { face: 'driver', to: 'old_standard' }, { line: 11 }, { line: 12 }, { line: 13 }] },
    // Whitestone Abbey at night: a deserter and his hunters at the same fire.
    meet_whitestone: { move: true, watch: true, map: 'scn_priory', place: 'Whitestone Abbey', time: 'Night',
      cast: party3([8, 5], [8, 6], [7, 7]).concat([who('agathe', 'cleric', [3, 1], 'down'), extra('warden', 'Warden', 'monk', [5, 7], 'down'), extra('page', 'Page', 'squire', [1, 5], 'right'),
        who('deserter', 'warrior', [4, 9], 'up', { off: true }), who('bounty_man', 'tracker', [4, 9], 'up', { off: true }), extra('b2', 'Bounty man', 'rogue', [3, 9], 'up', { off: true }), extra('b3', 'Bounty man', 'archer', [5, 9], 'up', { off: true })]),
      steps: [{ face: 'p0', to: 'agathe' }, { face: 'p1', to: 'agathe' }, { face: 'p2', to: 'agathe' }, { setup: true },
        { enter: 'deserter', from: [4, 9], at: [4, 6] }, { face: 'warden', to: 'deserter' }, { line: 0 }, { line: 1 },
        { enter: 'bounty_man', from: [4, 9], at: [4, 9], wait: false }, { enter: 'b2', from: [3, 9], at: [3, 9], wait: false }, { enter: 'b3', from: [5, 9], at: [5, 9] }, { face: 'deserter', to: 'bounty_man' },
        { line: 2 }, { line: 3 }, { focus: 'agathe' }, { line: 4 }, { line: 5 }, { walk: 'deserter', to: [3, 2], wait: false }, { line: 6 }, { line: 7 },
        { walk: 'bounty_man', to: [6, 2], wait: false }, { wait: 200 }, { walk: 'b2', to: [6, 3], wait: false }, { wait: 200 }, { walk: 'b3', to: [7, 2] }, { face: 'bounty_man', to: 'agathe' }, { face: 'deserter', to: 'bounty_man' },
        { line: 8 }, { line: 9 }, { line: 10 }, { wait: 400 },
        { walk: 'page', to: [2, 2] }, { face: 'page', to: 'agathe' }, { line: 11 }, { exit: 'page', to: [8, 1] }] },
    // Millstream chapel, market day: soup for everyone, nothing for the Synod.
    meet_millstream: { move: true, watch: true, map: 'scn_chapel', place: 'Millstream', time: 'Midday',
      cast: party3([1, 8], [2, 10], [1, 10]).concat([who('corisande', 'cleric', [5, 2], 'down'), extra('w1', 'Warden', 'monk', [7, 2], 'down'),
        extra('v1', 'Villager', 'acolyte', [6, 4], 'up'), extra('v2', 'Villager', 'scout', [5, 5], 'up'), extra('v3', 'Villager', 'squire', [6, 6], 'up'), extra('v4', 'Villager', 'acolyte', [5, 7], 'up'),
        who('synod_clerk', 'apprentice', [6, 11], 'up', { off: true })]),
      steps: [{ face: 'p0', to: 'corisande' }, { face: 'p1', to: 'corisande' }, { face: 'p2', to: 'corisande' }, { setup: true },
        { line: 0 }, { line: 1 }, { walk: 'v1', to: [9, 5], wait: false }, { enter: 'synod_clerk', from: [6, 11], at: [6, 8] }, { line: 2 },
        { walk: 'synod_clerk', to: [6, 4] }, { face: 'synod_clerk', to: 'corisande' }, { face: 'corisande', to: 'synod_clerk' },
        { line: 3 }, { line: 4 }, { line: 5 }, { line: 6 }, { line: 7 }, { walk: 'synod_clerk', to: [9, 7] }, { face: 'corisande', to: 'v2' }, { line: 8 }] },
    // Aldermere Hold: a heavy purse for the barley, and the boys stay.
    meet_aldermere: { move: true, watch: true, map: 'scn_hold_yard', place: 'Aldermere Hold', time: 'Morning',
      cast: party3([1, 9], [0, 10], [1, 10]).concat([who('osric', 'warlord', [5, 4], 'down'), who('headman', 'acolyte', [11, 9], 'left'),
        extra('s1', 'Spearman', 'sentinel', [3, 6], 'up'), extra('s2', 'Spearman', 'sentinel', [5, 6], 'up'), extra('s3', 'Spearman', 'sentinel', [7, 6], 'up'),
        extra('s4', 'Spearman', 'sentinel', [2, 7], 'up'), extra('s5', 'Spearman', 'sentinel', [4, 7], 'up'), extra('s6', 'Spearman', 'sentinel', [6, 7], 'up')]),
      steps: [{ face: 'p0', to: 'osric' }, { face: 'p1', to: 'osric' }, { face: 'p2', to: 'osric' }, { setup: true },
        { line: 0 }, { focus: 'headman' }, { line: 1 }, { walk: 'headman', to: [6, 4] }, { face: 'osric', to: 'headman' }, { face: 'headman', to: 'osric' },
        { line: 2 }, { line: 3 }, { face: 'headman', to: 's2' }, { face: 'osric', to: 's2' }, { line: 4 }, { line: 5 }, { face: 'osric', to: 'headman' }, { face: 'headman', to: 'osric' },
        { line: 6 }, { line: 7 }, { line: 8 }, { line: 9 }, { face: 'osric', to: 'down' }, { line: 10 }, { exit: 'headman', to: [11, 9], wait: false }, { line: 11 }] },
    // On the road, the first time you share a place with Hask: a false name, and the last button.
    meet_hask: { move: true, watch: true, map: 'scn_crossroads', place: st => ((C.NODES || {})[st.world.location] || {}).name || 'The road', time: 'Evening',
      cast: party3([1, 9], [0, 8], [0, 9]).concat([who('hask', 'warrior', [3, 8], 'right'), who('patrol', 'squire', [5, 0], 'down', { off: true }),
        extra('sp1', 'Crown spear', 'sentinel', [6, 0], 'down', { off: true }), extra('sp2', 'Crown spear', 'sentinel', [6, 1], 'down', { off: true }), extra('sp3', 'Crown spear', 'sentinel', [5, 1], 'down', { off: true })]),
      steps: [{ face: 'p0', to: 'hask' }, { face: 'p1', to: 'hask' }, { face: 'p2', to: 'hask' }, { setup: true }, { line: 0 },
        { enter: 'patrol', from: [5, 0], at: [4, 8], wait: false }, { wait: 250 }, { enter: 'sp1', from: [6, 0], at: [4, 7], wait: false }, { wait: 250 }, { enter: 'sp2', from: [6, 1], at: [5, 8], wait: false }, { wait: 250 }, { enter: 'sp3', from: [5, 1], at: [5, 9] },
        { face: 'patrol', to: 'hask' }, { face: 'hask', to: 'patrol' },
        { line: 1 }, { line: 2 }, { line: 3 }, { line: 4 }, { line: 5 },
        { exit: 'sp3', to: [5, 1], wait: false }, { exit: 'sp2', to: [6, 1], wait: false }, { exit: 'sp1', to: [6, 0], wait: false }, { exit: 'patrol', to: [5, 0] },
        { face: 'hask', to: 'down' }, { emote: 'hask', mark: '…' }, { line: 6 }, { line: 7 }] },

    // ===== Try-out offers: the recruiter asks in person (data/meetings.js) =====
    offer_crown: { move: true, map: 'scn_old_town', place: 'Rivermeet', time: 'Morning',
      cast: party3([7, 9], [6, 10], [6, 8]).concat([who('rivermeet_sergeant', 'warrior', [10, 8], 'down'), extra('shepherd', 'Shepherd', 'acolyte', [10, 10], 'up'), extra('merchant', 'Merchant', 'bard', [10, 11], 'up')]),
      steps: [{ face: 'p0', to: 'rivermeet_sergeant' }, { face: 'p1', to: 'rivermeet_sergeant' }, { face: 'p2', to: 'rivermeet_sergeant' }, { setup: true },
        { focus: 'merchant' }, { line: 0 }, { line: 1 }, { exit: 'shepherd', to: [9, 0], wait: false }, { wait: 500 }, { exit: 'merchant', to: [9, 0], wait: false }, { line: 2 },
        { walk: 'rivermeet_sergeant', to: [8, 9] }, { face: 'rivermeet_sergeant', to: 'p0' }, { line: 3 }, { ask: 4 }] },
    offer_syndicate: { move: true, map: 'scn_counting_floor', place: 'Canalgate', time: 'Afternoon',
      cast: party3([7, 10], [7, 11], [8, 11]).concat([who('canalgate_clerk', 'apprentice', [5, 8], 'down'), extra('depositor', 'Depositor', 'acolyte', [5, 10], 'up'),
        extra('k1', 'Clerk', 'apprentice', [3, 4], 'down'), extra('k2', 'Clerk', 'apprentice', [6, 4], 'down'), extra('k3', 'Clerk', 'apprentice', [3, 6], 'down')]),
      steps: [{ face: 'p0', to: 'canalgate_clerk' }, { face: 'p1', to: 'canalgate_clerk' }, { face: 'p2', to: 'canalgate_clerk' }, { setup: true },
        { line: 0 }, { exit: 'depositor', to: [0, 11] }, { walk: 'p0', to: [5, 10] }, { face: 'p0', to: 'canalgate_clerk' }, { line: 1 }, { line: 2 }, { ask: 3 }] },
    offer_synod: { move: true, map: 'scn_walled_quarter', place: 'Orchard Row', time: 'Morning',
      cast: party3([12, 12], [13, 12], [12, 13]).concat([who('orchard_clerk', 'apprentice', [10, 12], 'down'), extra('buyer', 'Villager', 'acolyte', [10, 13], 'up')]),
      steps: [{ face: 'p0', to: 'orchard_clerk' }, { face: 'p1', to: 'orchard_clerk' }, { face: 'p2', to: 'orchard_clerk' }, { setup: true },
        { line: 0 }, { exit: 'buyer', to: [9, 17], wait: false }, { line: 1 }, { walk: 'p0', to: [11, 12] }, { face: 'orchard_clerk', to: 'p0' }, { line: 2 }, { ask: 3 }] },
    offer_broken_banner: { move: true, map: 'scn_rest_fire', place: 'Outlaw\'s Rest', time: 'Evening',
      cast: party3([6, 9], [5, 10], [7, 10]).concat([who('rook', 'archer', [6, 8], 'down'), extra('d1', 'Rider', 'warrior', [8, 4], 'left'), extra('d2', 'Rider', 'scout', [4, 4], 'right')]),
      steps: [{ face: 'p0', to: 'rook' }, { face: 'p1', to: 'rook' }, { face: 'p2', to: 'rook' }, { face: 'rook', to: 'down' }, { setup: true },
        { line: 0 }, { face: 'rook', to: 'p0' }, { line: 1 }, { line: 2 }, { ask: 3 }] },
    offer_hearthwatch: { move: true, map: 'scn_chapel', place: 'Millstream', time: 'Afternoon',
      cast: party3([6, 4], [5, 5], [7, 6]).concat([who('chapel_warden', 'monk', [5, 2], 'down')]),
      steps: [{ face: 'p0', to: 'chapel_warden' }, { face: 'p1', to: 'chapel_warden' }, { face: 'p2', to: 'chapel_warden' }, { setup: true },
        { line: 0 }, { line: 1 }, { ask: 2 }] },

    // ===== The climax beats (faction_climax.js): rank three and four, and each faction's climax =====
    crown_banneret: { move: true, map: 'scn_burning_road', place: 'The north road', time: 'Afternoon',
      cast: party3([4, 9], [3, 10], [5, 10]).concat([who('lance_sergeant', 'warrior', [3, 8], 'up'), extra('l1', 'Lance', 'warrior', [2, 9], 'up'), extra('l2', 'Lance', 'warrior', [6, 9], 'up'), extra('l3', 'Lance', 'archer', [1, 10], 'up'), extra('l4', 'Lance', 'warrior', [7, 10], 'up'),
        who('osric_captain', 'warrior', [8, 5], 'left'), extra('m1', 'Osric\'s man', 'rogue', [9, 4], 'up'), extra('m2', 'Osric\'s man', 'warrior', [8, 2], 'right'), extra('m3', 'Osric\'s man', 'rogue', [10, 6], 'up')]),
      steps: [{ face: 'p0', to: 'up' }, { face: 'p1', to: 'up' }, { face: 'p2', to: 'up' }, { setup: true },
        { focus: 'm2' }, { line: 0 }, { focus: 'osric_captain' }, { line: 1 }, { walk: 'osric_captain', to: [5, 8] }, { face: 'osric_captain', to: 'p0' }, { face: 'p0', to: 'osric_captain' },
        { line: 2 }, { face: 'lance_sergeant', to: 'p0' }, { line: 3 }, { face: 'lance_sergeant', to: 'osric_captain' }, { ask: 4 }] },
    crown_marches: { move: true, map: 'scn_marches_gate', place: st => ((C.NODES || {})[st.world.location] || {}).name || 'On the road', time: 'Evening',
      cast: party3([5, 8], [4, 9], [6, 9]).concat([who('garrison_captain', 'warrior', [5, 6], 'up'), extra('g1', 'Garrison', 'sentinel', [3, 5], 'up'), extra('g2', 'Garrison', 'sentinel', [8, 5], 'up'),
        extra('g3', 'Garrison', 'archer', [2, 7], 'up'), extra('g4', 'Garrison', 'archer', [9, 7], 'up'), extra('farmer', 'Farmer', 'acolyte', [6, 0], 'down', { off: true })]),
      steps: [{ face: 'p0', to: 'up' }, { face: 'p1', to: 'up' }, { face: 'p2', to: 'up' }, { setup: true },
        { line: 0 }, { face: 'garrison_captain', to: 'p0' }, { line: 1 }, { line: 2 },
        { enter: 'farmer', from: [6, 0], at: [6, 3], wait: false }, { face: 'garrison_captain', to: 'up' }, { line: 3 }, { face: 'garrison_captain', to: 'p0' }, { ask: 4 }] },
    crown_barrow_writ: { move: true, map: 'scn_barrow_stair', place: 'The Old King\'s barrow', time: 'Dusk',
      cast: party3([5, 3], [6, 3], [5, 4]).concat([who('voss', 'paladin', [8, 5], 'left')]),
      steps: [{ setup: true }, { walk: 'p0', to: [6, 5], wait: false }, { walk: 'p1', to: [6, 6], wait: false }, { walk: 'p2', to: [5, 6] },
        { face: 'p0', to: 'voss' }, { face: 'p1', to: 'voss' }, { face: 'p2', to: 'voss' }, { line: 0 }, { line: 1 }, { face: 'voss', to: 'p0' }, { ask: 2 }] },
    crown_lords_hand: { move: true, map: 'scn_steward_room', place: 'Crown Keep', time: 'Night',
      cast: party3([4, 5], [3, 6], [5, 6]).concat([who('harrow', 'enchanter', [4, 2], 'down')]),
      steps: [{ face: 'p0', to: 'up' }, { face: 'p1', to: 'up' }, { face: 'p2', to: 'up' }, { setup: true },
        { walk: 'harrow', to: [7, 2] }, { face: 'harrow', to: 'up' }, { line: 0 }, { walk: 'harrow', to: [5, 4] }, { face: 'harrow', to: 'p0' }, { face: 'p0', to: 'harrow' }, { line: 1 }, { ask: 2 }] },
    synd_factor: { move: true, map: 'scn_green_room', place: 'Gildhaven', time: 'Evening',
      cast: party3([6, 4], [5, 6], [6, 6]).concat([who('factor', 'enchanter', [3, 2], 'down'), extra('f2', 'Factor', 'apprentice', [4, 2], 'down'), extra('f3', 'Factor', 'bard', [5, 2], 'down'), who('factor_b', 'apprentice', [6, 2], 'down'),
        who('crane', 'enchanter', [7, 5], 'up')]),
      steps: [{ face: 'p0', to: 'up' }, { face: 'p1', to: 'up' }, { face: 'p2', to: 'up' }, { setup: true },
        { focus: 'factor' }, { line: 0 }, { face: 'factor_b', to: 'factor' }, { line: 1 },
        { face: 'factor', to: 'p0' }, { face: 'f2', to: 'p0' }, { face: 'f3', to: 'p0' }, { face: 'factor_b', to: 'p0' }, { line: 2 },
        { walk: 'crane', to: [7, 4] }, { face: 'crane', to: 'p0' }, { ask: 3 }] },
    synd_hand: { move: true, map: 'scn_counting_floor', place: 'Ledgerhall', time: 'Night',
      cast: party3([5, 7], [3, 8], [6, 8]).concat([who('harrow', 'enchanter', [11, 5], 'left', { off: true })]),
      steps: [{ face: 'p0', to: 'up' }, { face: 'p1', to: 'up' }, { face: 'p2', to: 'up' }, { setup: true },
        { enter: 'harrow', from: [11, 5], at: [5, 5] }, { face: 'harrow', to: 'p0' }, { line: 0 }, { line: 1 }, { ask: 2 }] },
    synd_knives: { move: true, map: 'scn_alley', place: st => ((C.NODES || {})[st.world.location] || {}).name || 'On the road', time: 'Night',
      cast: party3([5, 9], [4, 10], [6, 10]).concat([who('collector', 'rogue', [5, 11], 'up', { off: true }), extra('auditor', 'Silent Auditor', 'rogue', [5, 0], 'down', { off: true }), extra('rifle', 'Hired Rifle', 'archer', [11, 5], 'left', { off: true })]),
      steps: [{ face: 'p0', to: 'up' }, { face: 'p1', to: 'up' }, { face: 'p2', to: 'up' }, { setup: true },
        { walk: 'p0', to: [5, 6], wait: false }, { walk: 'p1', to: [4, 7], wait: false }, { walk: 'p2', to: [6, 7] }, { enter: 'collector', from: [5, 11], at: [5, 9] },
        { emote: 'p0', mark: '!' }, { face: 'p0', to: 'collector' }, { face: 'p1', to: 'collector' }, { face: 'p2', to: 'collector' },
        { enter: 'auditor', from: [5, 0], at: [5, 3], wait: false }, { enter: 'rifle', from: [11, 5], at: [8, 5] }, { line: 0 }, { line: 1 }, { ask: 2 }] },
    synd_partner: { move: true, map: 'scn_long_table', place: 'Gildhaven', time: 'Evening',
      cast: party3([10, 3], [8, 5], [9, 6]).concat([who('eldest', 'cleric', [1, 3], 'right'), who('crane', 'enchanter', [10, 2], 'left'),
        extra('q1', 'Partner', 'enchanter', [2, 2], 'down'), extra('q2', 'Partner', 'bard', [3, 2], 'down'), extra('q3', 'Partner', 'apprentice', [4, 2], 'down'), extra('q4', 'Partner', 'cleric', [5, 2], 'down'),
        extra('q5', 'Partner', 'enchanter', [6, 2], 'down'), extra('q6', 'Partner', 'bard', [7, 2], 'down'), extra('q7', 'Partner', 'apprentice', [8, 2], 'down'), extra('q8', 'Partner', 'paladin', [9, 2], 'down')]),
      steps: [{ face: 'p0', to: 'eldest' }, { face: 'p1', to: 'eldest' }, { face: 'p2', to: 'eldest' }, { setup: true }, { line: 0 }, { line: 1 }, { face: 'eldest', to: 'p0' }, { ask: 2 }] },
    synod_inquisitor: { move: true, map: 'scn_farmyard', place: st => ((C.NODES || {})[st.world.location] || {}).name || 'On the road', time: 'Morning',
      cast: party3([5, 8], [4, 9], [6, 9]).concat([who('mother', 'acolyte', [3, 3], 'down'), who('child', 'acolyte', [4, 5], 'down')]),
      steps: [{ face: 'p0', to: 'child' }, { face: 'p1', to: 'child' }, { face: 'p2', to: 'child' }, { setup: true },
        { focus: 'child' }, { line: 0 }, { emote: 'child', mark: '…' }, { focus: 'mother' }, { line: 1 }, { line: 2 }, { face: 'child', to: 'p0' }, { ask: 3 }] },
    synod_initiation: { move: true, map: 'scn_ward_hall', place: 'Vol\'Dun', time: 'Night',
      cast: party3([8, 7], [9, 8], [8, 8]).concat([who('ilvane', 'wizard', [10, 4], 'left')]),
      steps: [{ setup: true }, { walk: 'p0', to: [9, 5] }, { face: 'p0', to: 'ilvane' }, { face: 'ilvane', to: 'p0' }, { line: 0 }, { line: 1 }, { face: 'ilvane', to: 'up' }, { ask: 2 }] },
    synod_tithe: { move: true, map: 'scn_tithe_door', place: 'The Undercity', time: 'Below',
      cast: party3([4, 6], [3, 7], [5, 7]).concat([who('first_jailer', 'wizard', [4, 2], 'down'), extra('j2', 'Jailer', 'wizard', [3, 2], 'down'), extra('j3', 'Jailer', 'cleric', [6, 2], 'down')]),
      steps: [{ face: 'p0', to: 'up' }, { face: 'p1', to: 'up' }, { face: 'p2', to: 'up' }, { setup: true },
        { walk: 'j2', to: [2, 4], wait: false }, { walk: 'j3', to: [7, 4] }, { walk: 'p0', to: [5, 2] }, { face: 'p0', to: 'up' }, { line: 0 },
        { face: 'first_jailer', to: 'p0' }, { line: 1 }, { face: 'p0', to: 'first_jailer' }, { ask: 2 }] },
    synod_adept: { move: true, map: 'scn_inner_circle', place: 'Vol\'Dun', time: 'Night',
      cast: party3([5, 10], [4, 9], [6, 9]).concat([who('ilvane', 'wizard', [5, 2], 'down'), extra('e1', 'Elder', 'cleric', [3, 2], 'down'), extra('e2', 'Elder', 'wizard', [4, 2], 'down'), extra('e3', 'Elder', 'enchanter', [6, 2], 'down'),
        extra('e4', 'Elder', 'cleric', [7, 2], 'down'), extra('e5', 'Elder', 'wizard', [8, 2], 'down'), extra('e6', 'Elder', 'enchanter', [2, 4], 'right'), extra('e7', 'Elder', 'cleric', [2, 6], 'right'), extra('e8', 'Elder', 'wizard', [9, 5], 'left')]),
      steps: [{ face: 'p0', to: 'up' }, { face: 'p1', to: 'up' }, { face: 'p2', to: 'up' }, { setup: true }, { walk: 'p0', to: [5, 7] }, { face: 'p0', to: 'ilvane' }, { line: 0 }, { ask: 1 }] },
    banner_captain: { move: true, map: 'scn_rest_fire', place: st => ((C.NODES || {})[st.world.location] || {}).name || 'On the road', time: 'Afternoon',
      cast: party3([9, 7], [10, 8], [9, 8]).concat([who('old_standard', 'warlord', [6, 5], 'down'), extra('d1', 'Rider', 'warrior', [8, 4], 'down'), extra('d2', 'Rider', 'archer', [4, 4], 'down'),
        who('bandit_leader', 'warrior', [6, 8], 'up', { off: true }), extra('b2', 'Bandit', 'rogue', [5, 9], 'up', { off: true }), extra('b3', 'Bandit', 'rogue', [7, 9], 'up', { off: true }), extra('b4', 'Bandit', 'archer', [4, 8], 'up', { off: true })]),
      steps: [{ face: 'p0', to: 'old_standard' }, { face: 'p1', to: 'old_standard' }, { face: 'p2', to: 'old_standard' }, { setup: true },
        { enter: 'b2', from: [5, 11], at: [5, 9], wait: false }, { enter: 'b3', from: [7, 11], at: [7, 9], wait: false }, { enter: 'b4', from: [4, 11], at: [4, 8], wait: false }, { enter: 'bandit_leader', from: [6, 11], at: [6, 8] },
        { face: 'p0', to: 'bandit_leader' }, { line: 0 }, { line: 1 }, { line: 2 }, { face: 'old_standard', to: 'p0' }, { face: 'p0', to: 'old_standard' }, { line: 3 }, { ask: 4 }] },
    banner_raid: { move: true, map: 'scn_rest_fire', place: st => ((C.NODES || {})[st.world.location] || {}).name || 'On the road', time: 'Night',
      cast: party3([8, 7], [10, 7], [9, 8]).concat([who('old_standard', 'warlord', [9, 5], 'down'), who('wil', 'squire', [10, 6], 'left'), extra('d1', 'Rider', 'warrior', [7, 5], 'right')]),
      steps: [{ face: 'p0', to: 'old_standard' }, { face: 'p1', to: 'old_standard' }, { face: 'p2', to: 'old_standard' }, { setup: true },
        { line: 0 }, { focus: 'wil' }, { face: 'old_standard', to: 'wil' }, { line: 1 }, { face: 'old_standard', to: 'p0' }, { ask: 2 }] },
    banner_bearer: { move: true, map: 'scn_rest_fire', place: 'Outlaw\'s Rest', time: 'Dusk',
      cast: party3([5, 4], [4, 5], [6, 5]).concat([who('old_standard', 'warlord', [5, 1], 'up'), extra('d1', 'Rider', 'warrior', [2, 3], 'right'), extra('d2', 'Rider', 'archer', [8, 3], 'left'), extra('d3', 'Rider', 'rogue', [3, 6], 'up'), extra('d4', 'Rider', 'scout', [9, 4], 'left')]),
      steps: [{ face: 'p0', to: 'up' }, { face: 'p1', to: 'up' }, { face: 'p2', to: 'up' }, { setup: true }, { line: 0 },
        { walk: 'old_standard', to: [5, 3] }, { face: 'old_standard', to: 'p0' }, { line: 1 }, { ask: 2 }] },
    hw_graves: { move: true, map: 'scn_abbey_graves', place: 'Whitestone Abbey', time: 'Night',
      cast: party3([5, 10], [4, 11], [6, 11]).concat([who('agathe', 'cleric', [5, 9], 'up')]),
      steps: [{ setup: true }, { walk: 'agathe', to: [6, 5], wait: false }, { wait: 300 }, { walk: 'p0', to: [5, 6], wait: false }, { walk: 'p1', to: [4, 7], wait: false }, { walk: 'p2', to: [6, 7] },
        { face: 'agathe', to: 'up' }, { face: 'p0', to: 'agathe' }, { line: 0 }, { line: 1 }, { face: 'agathe', to: 'p0' }, { ask: 2 }] },

    // ===== The united realm, its plotters, and the Hearthwatch's end (5c) =====
    // The union opening: in the keep yard if you are at Crown Keep, else in a town square as the riders bring the news.
    union_opening: { move: true, map: st => st.world.location === 'crown_keep' ? 'scn_keep_yard' : 'scn_old_town', place: st => ((C.NODES || {})[st.world.location] || {}).name || 'On the road', time: 'Morning',
      cast: st => st.world.location === 'crown_keep'
        ? party3([2, 10], [3, 10], [2, 11]).concat([who('herald', 'squire', [5, 3], 'down'), extra('c1', 'Townsman', 'acolyte', [4, 6], 'up'), extra('c2', 'Townswoman', 'scout', [6, 6], 'up'), extra('c3', 'Soldier', 'sentinel', [5, 7], 'up'),
          extra('c4', 'Townsman', 'squire', [7, 7], 'up'), extra('c5', 'Townswoman', 'acolyte', [3, 7], 'up'), extra('c6', 'Soldier', 'sentinel', [4, 8], 'up')])
        : party3([7, 9], [6, 10], [6, 8]).concat([who('herald', 'squire', [9, 0], 'down', { off: true }), extra('c1', 'Townsman', 'acolyte', [10, 10], 'up'), extra('c2', 'Townswoman', 'scout', [10, 11], 'up')]),
      steps: (st, beat) => st.world.location === 'crown_keep'
        ? [{ face: 'p0', to: 'herald' }, { face: 'p1', to: 'herald' }, { face: 'p2', to: 'herald' }].concat(flow(beat, true))
        : [{ face: 'p0', to: 'up' }, { setup: true }, { enter: 'herald', from: [9, 0], at: [8, 9] }, { face: 'herald', to: 'p0' }, { face: 'p0', to: 'herald' }].concat(flow(beat, true).slice(1)) },
    // the realm's core scenes, ranks one to four: the officer of your realm's flavour speaks the charges; the ruler the last
    realm_core_1: { move: true, map: 'scn_keep_yard', place: 'Crown Keep', time: 'Morning',
      cast: st => party3([5, 6], [4, 7], [6, 7]).concat([who(C.realmOfficer(st), RCLASS[C.realmOfficer(st)] || 'squire', [5, 4], 'down'), extra('g1', 'Guard', 'sentinel', [3, 3], 'down'), extra('g2', 'Guard', 'sentinel', [9, 4], 'left')]),
      steps: (st, beat) => [{ face: 'p0', to: 'up' }, { face: 'p1', to: 'up' }, { face: 'p2', to: 'up' }].concat(flow(beat, true)) },
    realm_core_2: { move: true, map: 'scn_old_town', place: st => ((C.NODES || {})[st.world.location] || {}).name || 'On the road', time: 'Evening',
      cast: party3([7, 9], [6, 10], [6, 8]).concat([who('old_friend', 'scout', [10, 8], 'left')]),
      steps: (st, beat) => [{ setup: true }, { walk: 'old_friend', to: [8, 9] }, { face: 'old_friend', to: 'p0' }, { face: 'p0', to: 'old_friend' }].concat(flow(beat, true).slice(1)) },
    realm_core_3: { move: true, map: 'scn_keep_yard', place: 'Crown Keep', time: 'Dawn',
      cast: st => party3([5, 7], [4, 8], [6, 8]).concat([who(C.realmOfficer(st), RCLASS[C.realmOfficer(st)] || 'squire', [5, 5], 'down'), extra('e1', 'Envoy', 'bard', [7, 5], 'left'), extra('e2', 'Envoy\'s guard', 'sentinel', [8, 6], 'left'), extra('e3', 'Clerk', 'apprentice', [8, 5], 'left')]),
      steps: (st, beat) => [{ face: 'p0', to: 'up' }, { face: 'p1', to: 'up' }, { face: 'p2', to: 'up' }].concat(flow(beat, true)) },
    realm_core_4: { move: true, map: 'scn_steward_room', place: 'Crown Keep', time: 'Night',
      cast: st => party3([4, 5], [3, 6], [5, 6]).concat([who(C.rulerSpeaker(st), RCLASS[C.rulerSpeaker(st)] || 'paladin', [4, 2], 'down')]),
      steps: (st, beat) => [{ face: 'p0', to: 'up' }, { face: 'p1', to: 'up' }, { face: 'p2', to: 'up' }].concat(flow(beat, true)) },
    // the rising (a cutaway: you are not there) and the end of the plot (on the stronghold's last floor)
    plot_rising_crown: { move: true, watch: true, map: 'scn_tithe_door', place: 'The Oath Vault', time: 'Night',
      cast: [who('voss', 'paladin', [5, 2], 'down'), who('chaplain', 'cleric', [6, 3], 'left'), extra('k1', 'Oathsworn Knight', 'warrior', [3, 5], 'up'), extra('k2', 'Oathsworn Knight', 'warrior', [4, 6], 'up'), extra('k3', 'Oathsworn Knight', 'warrior', [5, 6], 'up'), extra('k4', 'Sworn Squire', 'squire', [6, 6], 'up'), extra('k5', 'Loyal Bowman', 'archer', [5, 7], 'up')],
      steps: (st, beat) => flow(beat, false) },
    plot_rising_syndicate: { move: true, watch: true, map: 'scn_counting_floor', place: 'The Second Counting-House', time: 'Night',
      cast: [who('crane', 'enchanter', [5, 5], 'down'), who('ledger_clerk', 'apprentice', [4, 7], 'up'), extra('k1', 'Clerk', 'apprentice', [1, 5], 'up'), extra('k2', 'Clerk', 'apprentice', [7, 5], 'up'), extra('k3', 'Ledger Knife', 'rogue', [10, 3], 'left')],
      steps: (st, beat) => flow(beat, false) },
    plot_rising_synod: { move: true, watch: true, map: 'scn_inner_circle', place: 'The Sealed Scriptorium', time: 'Night',
      cast: [who('ilvane', 'wizard', [3, 2], 'right'), who('adept', 'wizard', [6, 8], 'up'), extra('a2', 'Adept', 'enchanter', [5, 9], 'up'), extra('a3', 'Ward-Breaker', 'enchanter', [7, 9], 'up')],
      steps: (st, beat) => [{ setup: true }, { line: 0 }, { walk: 'ilvane', to: [8, 2] }, { face: 'ilvane', to: 'down' }].concat(flow(beat, false).slice(2)) },
    plot_rising_broken_banner: { move: true, watch: true, map: 'scn_rest_fire', place: 'The Last Camp', time: 'Night',
      cast: [who('old_standard', 'warlord', [6, 5], 'down'), who('last_rider', 'warrior', [6, 10], 'up', { off: true }), extra('r2', 'Rider', 'scout', [4, 10], 'up', { off: true }), extra('r3', 'Rider', 'archer', [8, 10], 'up', { off: true })],
      steps: (st, beat) => [{ setup: true }, { line: 0 }, { enter: 'r2', from: [4, 11], at: [4, 8], wait: false }, { enter: 'r3', from: [8, 11], at: [8, 8], wait: false }, { enter: 'last_rider', from: [6, 11], at: [6, 8] }, { line: 1 }, { face: 'old_standard', to: 'last_rider' }].concat(flow(beat, false).slice(3)) },
    plot_end_crown: { move: true, watch: true, map: 'scn_tithe_door', place: 'The Oath Vault', time: 'Night',
      cast: party3([4, 6], [3, 7], [5, 7]).concat([who('voss', 'paladin', [5, 3], 'down'), extra('k1', 'Oathsworn Knight', 'warrior', [3, 3], 'down'), extra('k2', 'Oathsworn Knight', 'warrior', [7, 3], 'down'),
        who('soldier', 'sentinel', [4, 9], 'up', { off: true }), extra('s2', 'Soldier', 'sentinel', [5, 9], 'up', { off: true })]),
      steps: (st, beat) => endSteps(st, beat, 'voss', [[4,9],[4,8],[5,9],[5,8]]) },
    plot_end_syndicate: { move: true, watch: true, map: 'scn_counting_floor', place: 'The Second Counting-House', time: 'Night',
      cast: party3([5, 7], [4, 8], [6, 8]).concat([who('crane', 'enchanter', [5, 5], 'down'), extra('k1', 'Clerk', 'apprentice', [7, 5], 'down'),
        who('soldier', 'sentinel', [0, 10], 'up', { off: true }), extra('s2', 'Soldier', 'sentinel', [1, 10], 'up', { off: true })]),
      steps: (st, beat) => endSteps(st, beat, 'crane', [[0,10],[2,9],[1,10],[3,9]]) },
    plot_end_synod: { move: true, watch: true, map: 'scn_inner_circle', place: 'The Sealed Scriptorium', time: 'Night',
      cast: party3([5, 7], [4, 9], [6, 9]).concat([who('ilvane', 'wizard', [5, 5], 'down'),
        who('soldier', 'sentinel', [5, 11], 'up', { off: true }), extra('s2', 'Soldier', 'sentinel', [4, 11], 'up', { off: true })]),
      steps: (st, beat) => endSteps(st, beat, 'ilvane', [[5,11],[5,10],[4,11],[4,10]]) },
    plot_end_broken_banner: { move: true, watch: true, map: 'scn_rest_fire', place: 'The Last Camp', time: 'Dawn',
      cast: party3([6, 8], [5, 9], [7, 9]).concat([who('old_standard', 'warlord', [6, 5], 'down'), extra('r1', 'Last Rider', 'warrior', [4, 4], 'down'),
        who('soldier', 'sentinel', [3, 10], 'up', { off: true }), extra('s2', 'Soldier', 'sentinel', [8, 10], 'up', { off: true })]),
      steps: (st, beat) => endSteps(st, beat, 'old_standard', [[3,10],[4,8],[8,10],[8,8]]) },
    // the plot reveals: the last of a cell, on their knees in a cellar
    // (one scene per plotter; see the loop after this table)
    // the vote against the Hearthwatch, in your council's hall
    hearth_vote: { move: true, watch: true, map: 'scn_long_table', place: st => ((C.NODES || {})[st.world.location] || {}).name || 'On the road', time: 'Night',
      cast: st => { const f = ((st.world.conquest || {}).hearth || {}).faction, L = ({ crown: 'voss', syndicate: 'crane', synod: 'ilvane', broken_banner: 'old_standard' })[f] || C.rulerSpeaker(st);
        return party3([10, 3], [8, 5], [9, 6]).concat([who(L, RCLASS[L] || 'paladin', [1, 3], 'right'), who('councillor', 'cleric', [5, 2], 'down'),
          extra('q1', 'Councillor', 'enchanter', [3, 2], 'down'), extra('q2', 'Councillor', 'paladin', [4, 2], 'down'), extra('q3', 'Councillor', 'bard', [6, 2], 'down'), extra('q4', 'Councillor', 'warrior', [7, 2], 'down'),
          extra('q5', 'Councillor', 'apprentice', [4, 4], 'up'), extra('q6', 'Councillor', 'acolyte', [6, 4], 'up'), extra('win', 'Clerk', 'apprentice', [10, 9], 'up')]); },
      steps: (st, beat) => [{ face: 'p0', to: 'left' }, { setup: true }, { line: 0 }, { line: 1 }, { line: 2 }, { line: 3 }, { emote: 'councillor', mark: '…' }, { line: 4 }, { face: 'win', to: 'down' }, { line: 5 }] },
    // the last lamp: a cutaway at the Priory the night it falls
    hearth_fall: { move: true, watch: true, map: 'scn_priory', place: 'Hearthstone Priory', time: 'Night',
      cast: [who('teodor', 'monk', [3, 3], 'down'), who('soldier', 'warrior', [4, 9], 'up', { off: true }), extra('s2', 'Soldier', 'sentinel', [3, 9], 'up', { off: true }), extra('s3', 'Soldier', 'archer', [5, 9], 'up', { off: true })],
      steps: [{ setup: true }, { enter: 'soldier', from: [4, 9], at: [4, 6], wait: false }, { wait: 200 }, { enter: 's2', from: [3, 9], at: [2, 6], wait: false }, { wait: 200 }, { enter: 's3', from: [5, 9], at: [6, 6] },
        { line: 0 }, { focus: 'teodor' }, { line: 1 }, { line: 2 }, { line: 3 }, { line: 4 }, { walk: 'teodor', to: [4, 2] }, { face: 'teodor', to: 'up' }, { line: 5 }, { exit: 'teodor', to: [4, 9] }, { line: 6 }] }
  };
  // the end of the plot: if it was crushed (three lines), the realm's soldiers come in first
  function endSteps(st, beat, leader, d) {
    const crushed = !!(beat && beat.lines.length === 3);
    return [{ face: 'p0', to: leader }, { face: 'p1', to: leader }, { face: 'p2', to: leader }, { setup: true }]
      .concat(crushed ? [{ enter: 'soldier', from: d[0], at: d[1], wait: false }, { wait: 250 }, { enter: 's2', from: d[2], at: d[3] }, { face: 'soldier', to: leader }, { face: 's2', to: leader }] : [])
      .concat(flow(beat, false).slice(1));
  }
  // the plot reveals: the last of a cell, on their knees in a cellar, with two of the realm's wardens behind them
  ['crown', 'syndicate', 'synod', 'broken_banner', 'aldermere'].forEach(f => {
    C.SCENES['plot_reveal_' + f] = { move: true, map: 'scn_cellar', place: st => ((C.NODES || {})[st.world.location] || {}).name || 'A cellar', time: 'Night',
      cast: party3([4, 5], [3, 6], [5, 6]).concat([who('prisoner', 'rogue', [4, 3], 'down'), extra('w1', 'Warden', 'sentinel', [3, 2], 'down'), extra('w2', 'Warden', 'sentinel', [5, 2], 'down')]),
      steps: [{ face: 'p0', to: 'prisoner' }, { face: 'p1', to: 'prisoner' }, { face: 'p2', to: 'prisoner' }, { setup: true }, { line: 0 }, { emote: 'prisoner', mark: '!' }, { ask: 1 }] };
  });

  // ===== Phase 5d: the scenes with a major character (design/cinematics.md) =====
  Object.assign(C.SPEAKERS, {
    grey_clerk: { full: 'The Steward\'s clerk', short: 'The clerk', title: 'The Steward\'s clerk' },
    courier: { full: 'The Steward\'s rider', short: 'The rider', title: 'The Steward\'s rider' },
    aldermere_knight: { full: 'An Aldermere knight', short: 'The knight', title: 'An Aldermere knight' },
    raider: { full: 'A cloaked man', short: 'The cloaked man', title: 'A cloaked man' },
    brielle: { full: 'Brielle Hale', short: 'Brielle', title: 'Brielle Hale' },
    inquisitor: { full: 'An inquisitor', short: 'The inquisitor', title: 'An inquisitor' },
    pilgrim: { full: 'A pilgrim', short: 'The pilgrim', title: 'A pilgrim' }
  });
  {
    const HERE = st => ((C.NODES || {})[st.world.location] || {}).name || 'On the road';
    const at3 = t => [{ face: 'p0', to: t }, { face: 'p1', to: t }, { face: 'p2', to: t }];
    const talk = (t, pre) => (st, beat) => at3(t).concat(pre || []).concat(flow(beat, true));          // the party faces the speaker; setup, the lines, the question
    const rideIn = (t, from, to) => (st, beat) => [{ face: 'p0', to: 'up' }, { setup: true }, { enter: t, from, at: to }, { face: t, to: 'p0' }].concat(at3(t)).concat(flow(beat, true).slice(1));   // someone comes to find you
    const town = t => party3([7, 9], [6, 10], [6, 8]).concat([who(t, 'squire', [9, 0], 'down', { off: true })]);
    const S5 = {
      // --- Harrow, the Steward ---
      harrow_supper: { map: 'scn_steward_room', place: 'Crown Keep', time: 'Evening', cast: party3([4, 5], [3, 6], [5, 6]).concat([who('harrow', 'enchanter', [4, 2], 'down')]), steps: talk('harrow') },
      harrow_price: { map: 'scn_green_room', place: HERE, time: 'Evening', cast: party3([4, 6], [3, 7], [5, 7]).concat([who('grey_clerk', 'apprentice', [4, 4], 'down')]), steps: talk('grey_clerk') },
      harrow_in_person: { map: 'scn_steward_room', place: 'Crown Keep', time: 'Morning', cast: party3([4, 5], [3, 6], [5, 6]).concat([who('harrow', 'enchanter', [4, 2], 'down')]), steps: talk('harrow') },
      harrow_office: { map: 'scn_old_town', place: HERE, time: 'Morning', cast: town('courier'), steps: rideIn('courier', [9, 0], [8, 9]) },
      stewards_offer: { map: 'scn_steward_room', place: 'Crown Keep', time: 'Evening', cast: party3([4, 5], [3, 6], [5, 6]).concat([who('harrow', 'enchanter', [4, 2], 'down')]), steps: talk('harrow') },
      banner_pardon: { map: 'scn_steward_room', place: 'Crown Keep', time: 'Morning', cast: party3([4, 5], [3, 6], [5, 6]).concat([extra('clerk', 'Seal clerk', 'apprentice', [4, 2], 'down')]), steps: talk('clerk') },
      // --- Osric ---
      osric_purse: { map: 'scn_old_town', place: HERE, time: 'Evening', cast: town('aldermere_knight'), steps: rideIn('aldermere_knight', [9, 0], [8, 9]) },
      osric_steel: { map: 'scn_burning_road', place: HERE, time: 'Night',
        cast: party3([4, 9], [3, 10], [5, 10]).concat([who('raider', 'rogue', [6, 4], 'left'), extra('r2', 'Cloaked man', 'warrior', [4, 3], 'down'), extra('r3', 'Cloaked man', 'archer', [8, 5], 'left'), extra('w', 'Townswoman', 'acolyte', [3, 7], 'up')]),
        steps: (st, beat) => [{ setup: true }, { face: 'w', to: 'p0' }, { emote: 'w', mark: '!' }, { line: 0 }, { face: 'raider', to: 'p0' }, { emote: 'raider', mark: '!' }, { walk: 'raider', to: [5, 7] }].concat(at3('raider')).concat([{ ask: 1 }]) },
      rookwood_choice: { map: 'scn_farmyard', place: 'Rookwood Barn', time: 'Night', cast: party3([5, 8], [4, 9], [6, 9]), steps: (st, beat) => [{ face: 'p0', to: 'up' }].concat(flow(beat, true)) },
      osric_aldermere: { map: 'scn_hold_yard', place: 'Aldermere Hold', time: 'Morning',
        cast: party3([1, 9], [0, 10], [1, 10]).concat([who('osric', 'warlord', [5, 2], 'down'), extra('sg', 'Sergeant', 'warrior', [3, 5], 'down'),
          extra('s1', 'Spearman', 'squire', [4, 7], 'up'), extra('s2', 'Spearman', 'squire', [5, 7], 'up'), extra('s3', 'Spearman', 'squire', [6, 7], 'up'), extra('s4', 'Spearman', 'squire', [4, 8], 'up'), extra('s5', 'Spearman', 'squire', [5, 8], 'up'), extra('s6', 'Spearman', 'squire', [6, 8], 'up')]),
        steps: (st, beat) => at3('osric').concat([{ setup: true }, { line: 0 }, { emote: 'sg', mark: '!' }, { line: 1 }, { ask: 2 }]) },
      // --- Corisande and her sister ---
      corisande_chapel: { map: 'scn_chapel', place: 'Millstream', time: 'Morning',
        cast: party3([4, 7], [3, 8], [5, 8]).concat([who('corisande', 'cleric', [5, 2], 'down'), extra('boy', 'Boy', 'squire', [5, 3], 'up'), extra('q1', 'Pilgrim', 'acolyte', [5, 4], 'up'), extra('q2', 'Pilgrim', 'scout', [5, 5], 'up'),
          who('pilgrim', 'acolyte', [6, 7], 'up')]),
        steps: (st, beat) => [{ face: 'p0', to: 'corisande' }, { setup: true }, { line: 0 }, { line: 1 }, { line: 2 }, { face: 'pilgrim', to: 'p0' }, { face: 'p0', to: 'pilgrim' }, { ask: 3 }] },
      sisters_road: { map: 'scn_chapel', place: HERE, time: 'Evening', cast: party3([5, 7], [4, 8], [6, 8]).concat([who('corisande', 'cleric', [5, 5], 'down')]), steps: talk('corisande') },
      brielle_meet: { map: 'scn_cellar', place: 'Sheepfold', time: 'Dusk', cast: party3([4, 6], [3, 7], [5, 7]).concat([who('brielle', 'acolyte', [4, 3], 'up')]),
        steps: (st, beat) => at3('brielle').concat([{ setup: true }, { face: 'brielle', to: 'p0' }, { line: 0 }, { line: 1 }, { emote: 'p0', mark: '?' }, { ask: 2 }]) },
      brielle_priory: { map: 'scn_priory', place: 'Hearthstone Priory', time: 'Night',
        cast: party3([4, 8], [3, 9], [5, 9]).concat([who('brielle', 'acolyte', [4, 7], 'up'), extra('wd', 'Warden', 'monk', [4, 3], 'down')]),
        steps: (st, beat) => [{ setup: true }, { walk: 'wd', to: [4, 5] }, { walk: 'brielle', to: [4, 6] }, { line: 0 }, { face: 'brielle', to: 'p0' }].concat(at3('brielle')).concat([{ line: 1 }, { ask: 2 }]) },
      corisande_withdraw: { map: 'scn_old_town', place: HERE, time: 'Morning', cast: party3([7, 9], [6, 10], [6, 8]).concat([extra('t1', 'Townsman', 'acolyte', [10, 10], 'left'), extra('t2', 'Townswoman', 'scout', [10, 11], 'left')]),
        steps: (st, beat) => [{ face: 'p0', to: 'up' }, { setup: true }, { walk: 't1', to: [8, 10] }, { face: 't1', to: 'up' }, { emote: 't1', mark: '…' }].concat(flow(beat, true).slice(1)) },
      // --- Voss ---
      voss_rearguard: { map: 'scn_marches_gate', place: 'Crown Keep', time: 'Evening', cast: party3([5, 7], [4, 8], [6, 8]).concat([who('voss', 'paladin', [5, 5], 'down')]), steps: talk('voss') },
      crown_knighting: { map: 'scn_chapel', place: 'Crown Keep', time: 'Dawn', cast: [{ party: 0, at: [5, 4], face: 'up' }, who('voss', 'paladin', [5, 11], 'up', { off: true })],
        steps: (st, beat) => [{ setup: true }, { enter: 'voss', from: [5, 11], at: [6, 5] }, { face: 'p0', to: 'voss' }, { face: 'voss', to: 'p0' }].concat(flow(beat, true).slice(1)) },
      realm_court: { map: 'scn_keep_yard', place: 'Crown Keep', time: 'Morning', cast: party3([5, 7], [4, 8], [6, 8]).concat([who('voss', 'paladin', [5, 5], 'down')]), steps: talk('voss') },
      // --- Ilvane and Thorne ---
      ilvane_ward: { map: 'scn_ward_hall', place: 'Vol\'Dun', time: 'Evening', cast: party3([5, 9], [4, 10], [6, 10]).concat([who('ilvane', 'wizard', [5, 7], 'down')]), steps: talk('ilvane') },
      archons_ward: { map: 'scn_ward_hall', place: 'Vol\'Dun', time: 'Night', cast: party3([5, 9], [4, 10], [6, 10]).concat([who('ilvane', 'wizard', [5, 7], 'down')]), steps: talk('ilvane') },
      ilvane_return: { map: 'scn_old_town', place: HERE, time: 'Morning', cast: town('inquisitor'), steps: rideIn('inquisitor', [9, 0], [8, 9]) },
      synod_warden: { map: 'scn_ward_hall', place: 'Vol\'Dun', time: 'Evening', cast: party3([5, 9], [4, 10], [6, 10]).concat([who('ilvane', 'wizard', [6, 7], 'down'), who('vell', 'cleric', [9, 7], 'left')]),
        steps: (st, beat) => at3('ilvane').concat([{ setup: true }, { walk: 'p0', to: [6, 8] }, { emote: 'vell', mark: '…' }, { line: 0 }, { ask: 1 }]) },
      thorne_parley: { map: 'scn_crossroads', place: HERE, time: 'Evening', cast: party3([1, 9], [0, 8], [0, 9]).concat([who('thorne', 'warlord', [3, 8], 'left')]), steps: talk('thorne') },
      // --- Crane ---
      crane_cipher: { map: 'scn_counting_floor', place: 'Gildhaven', time: 'Morning',
        cast: party3([5, 7], [4, 8], [6, 8]).concat([who('crane', 'enchanter', [5, 5], 'down'), extra('k1', 'Clerk', 'apprentice', [2, 5], 'right'), extra('k2', 'Clerk', 'apprentice', [8, 5], 'left')]),
        steps: (st, beat) => at3('crane').concat([{ setup: true }, { exit: 'k1', to: [0, 7] }, { exit: 'k2', to: [11, 7] }]).concat(flow(beat, true).slice(1)) },
      crane_buyer: { map: 'scn_counting_floor', place: 'Gildhaven', time: 'Night', cast: party3([5, 7], [4, 8], [6, 8]).concat([who('crane', 'enchanter', [5, 5], 'down')]), steps: talk('crane') },
      synd_agent: { map: 'scn_green_room', place: 'Gildhaven', time: 'Morning',
        cast: [{ party: 0, at: [4, 4], face: 'up' }, { party: 1, at: [3, 7], face: 'up' }, { party: 2, at: [5, 7], face: 'up' }, who('crane', 'enchanter', [4, 2], 'down'), who('marsh', 'rogue', [4, 5], 'up')],
        steps: (st, beat) => flow(beat, true) },
      // --- Agathe and the Hearthwatch ---
      agathe_page: { map: 'scn_priory', place: 'Whitestone Abbey', time: 'Afternoon', cast: party3([4, 6], [3, 7], [5, 7]).concat([who('agathe', 'cleric', [6, 3], 'left')]),
        steps: (st, beat) => at3('agathe').concat(flow(beat, true)) },
      agathe_return: { map: 'scn_cellar', place: 'Whitestone Abbey', time: 'Evening', cast: party3([4, 8], [3, 9], [5, 9]), steps: (st, beat) => [{ setup: true }, { walk: 'p0', to: [4, 5] }, { face: 'p0', to: 'up' }].concat(flow(beat, true).slice(1)) },
      fq_hw_q3: { map: 'scn_priory', place: 'Whitestone Abbey', time: 'Afternoon', cast: party3([4, 6], [3, 7], [5, 7]).concat([who('agathe', 'cleric', [4, 3], 'down')]), steps: talk('agathe') },
      hw_refugees: { map: 'scn_chapel', place: 'Millstream', time: 'Evening',
        cast: party3([5, 9], [4, 10], [6, 10]).concat([who('chapel_warden', 'monk', [5, 7], 'down'), extra('boy', 'Boy', 'squire', [6, 2], 'down'), extra('f1', 'Refugee', 'acolyte', [2, 5], 'down'), extra('f2', 'Refugee', 'scout', [9, 5], 'down'), extra('f3', 'Refugee', 'squire', [3, 7], 'right'), extra('f4', 'Refugee', 'acolyte', [8, 7], 'left')]),
        steps: talk('chapel_warden') },
      hw_fever_priory: { map: 'scn_priory', place: 'Hearthstone Priory', time: 'Night',
        cast: party3([5, 8], [4, 9], [6, 9]).concat([who('agathe', 'cleric', [2, 5], 'left'), extra('s1', 'The sick', 'acolyte', [1, 6], 'up'), extra('s2', 'The sick', 'squire', [1, 4], 'down'), extra('s3', 'The sick', 'scout', [7, 6], 'left')]),
        steps: (st, beat) => [{ setup: true }, { line: 0 }, { walk: 'agathe', to: [2, 7] }, { face: 'agathe', to: 'left' }, { line: 1 }, { face: 'agathe', to: 'p0' }].concat(at3('agathe')).concat([{ ask: 2 }]) },
      // --- Old Standard and Wil ---
      old_standard: { map: 'scn_rest_fire', place: HERE, time: 'Night', cast: party3([6, 11], [5, 11], [7, 11]).map(c => Object.assign(c, { off: true })).concat([who('old_standard', 'warlord', [6, 5], 'down')]),
        steps: (st, beat) => [{ enter: 'p0', from: [6, 11], at: [6, 8], wait: false }, { wait: 250 }, { enter: 'p1', from: [5, 11], at: [5, 9], wait: false }, { wait: 250 }, { enter: 'p2', from: [7, 11], at: [7, 9] }].concat(at3('old_standard')).concat(flow(beat, true)) },
      banner_rider: { map: 'scn_rest_fire', place: 'Outlaw\'s Rest', time: 'Night',
        cast: [{ party: 0, at: [5, 5], face: 'right' }, { party: 1, at: [5, 8], face: 'up' }, { party: 2, at: [7, 8], face: 'up' }, who('old_standard', 'warlord', [6, 5], 'left'), extra('r1', 'Rider', 'scout', [3, 5], 'right'), extra('r2', 'Rider', 'warrior', [8, 5], 'left'), extra('r3', 'Rider', 'archer', [4, 7], 'right'), extra('r4', 'Rider', 'squire', [8, 7], 'left')],
        steps: (st, beat) => [{ face: 'p1', to: 'old_standard' }, { face: 'p2', to: 'old_standard' }, { setup: true }, { line: 0 }, { face: 'r1', to: 'p0' }, { face: 'r2', to: 'p0' }, { ask: 1 }] },
      wil_crown: { map: 'scn_rest_fire', place: 'Outlaw\'s Rest', time: 'Afternoon', cast: party3([6, 8], [5, 9], [7, 9]).concat([who('wil', 'squire', [4, 6], 'left')]),
        steps: (st, beat) => at3('wil').concat([{ setup: true }, { emote: 'wil', mark: '!' }, { face: 'wil', to: 'p0' }]).concat(flow(beat, true).slice(1)) },
      // --- comrades join (data/comrades_join.js) ---
      comrade_corley: { map: 'scn_keep_yard', place: 'Crown Keep', time: 'Afternoon', cast: party3([5, 8], [4, 9], [6, 9]).concat([who('harte', 'warrior', [4, 5], 'down'), who('corley', 'squire', [6, 5], 'down')]), steps: talk('harte') },
      comrade_kit: { map: 'scn_rest_fire', place: 'Outlaw\'s Rest', time: 'Evening', cast: party3([6, 8], [5, 9], [7, 9]).concat([who('rook', 'archer', [6, 5], 'down', { fem: true }), who('kit', 'scout', [8, 5], 'left')]), steps: talk('rook') },
      comrade_nell: { map: 'scn_priory', place: 'Hearthstone Priory', time: 'Morning', cast: party3([4, 8], [3, 9], [5, 9]).concat([who('teodor', 'monk', [4, 5], 'down'), who('nell', 'acolyte', [6, 5], 'down', { fem: true })]), steps: talk('teodor') },
      comrade_marsh: { map: 'scn_counting_floor', place: 'Gildhaven', time: 'Afternoon', cast: party3([5, 7], [4, 8], [6, 8]).concat([who('marsh', 'rogue', [5, 5], 'down', { fem: true }), extra('dq', 'Dov Quill', 'rogue', [8, 5], 'left')]), steps: talk('marsh') },
      comrade_thorne: { map: 'scn_ward_hall', place: 'Vol\'Dun', time: 'Evening', cast: party3([6, 9], [5, 10], [7, 10]).concat([who('thorne', 'warlord', [6, 7], 'down')]), steps: talk('thorne') },
      // --- comrade stories (data/comrade_stories.js) ---
      cs_marsh_1: { map: 'scn_old_town', place: 'Debtors\' Tower', time: 'Morning', cast: party3([7, 9], [6, 10], [8, 10]).concat([who('marsh', 'rogue', [7, 7], 'up', { fem: true }), extra('c1', 'Collector', 'rogue', [6, 4], 'down'), extra('c2', 'Hired Fist', 'warrior', [8, 4], 'down')]), steps: talk('marsh') },
      cs_marsh_1b: { map: 'scn_cellar', place: 'Debtors\' Tower', time: 'Noon', cast: party3([4, 7], [3, 8], [5, 8]).concat([who('marsh', 'rogue', [4, 5], 'up', { fem: true }), extra('f1', 'Weaver', 'acolyte', [3, 3], 'down', { fem: true }), extra('f2', 'Her son', 'squire', [5, 3], 'down')]), steps: talk('marsh') },
      cs_marsh_2: { map: 'scn_counting_floor', place: 'Ledgerhall', time: 'Afternoon', cast: party3([5, 7], [4, 8], [6, 8]).concat([who('marsh', 'rogue', [5, 5], 'down', { fem: true })]), steps: talk('marsh') },
      cs_marsh_3: { map: 'scn_counting_floor', place: 'Ledgerhall', time: 'Morning', cast: party3([5, 7], [4, 8], [6, 8]).concat([who('marsh', 'rogue', [3, 4], 'up', { fem: true }), who('brask', 'enchanter', [5, 3], 'down'), extra('c1', 'Collector', 'rogue', [3, 3], 'down'), extra('c2', 'Collector', 'warrior', [7, 3], 'down')]), steps: talk('brask') },
      cs_marsh_3b: { map: 'scn_counting_floor', place: 'Ledgerhall', time: 'Noon', cast: party3([5, 7], [4, 8], [6, 8]).concat([who('marsh', 'rogue', [5, 5], 'down', { fem: true }), who('brask', 'enchanter', [8, 5], 'left'), extra('k1', 'Clerk', 'apprentice', [3, 3], 'down'), extra('k2', 'Clerk', 'scout', [4, 3], 'down')]), steps: talk('marsh') },
      cs_thorne_1: { map: 'scn_old_town', place: 'Orchard Row', time: 'Evening', cast: party3([7, 9], [6, 10], [8, 10]).concat([who('thorne', 'warlord', [7, 7], 'up'), who('aldric', 'acolyte', [7, 4], 'down')]), steps: talk('thorne') },
      cs_thorne_1b: { map: 'scn_cellar', place: 'Orchard Row', time: 'Night', cast: party3([4, 7], [3, 8], [5, 8]).concat([who('thorne', 'warlord', [5, 5], 'up'), who('aldric', 'acolyte', [4, 4], 'down')]), steps: talk('aldric') },
      cs_thorne_2: { map: 'scn_barrow_stair', place: 'Blackstone Archive', time: 'Night', cast: party3([5, 5], [7, 5], [6, 6]).concat([who('thorne', 'warlord', [6, 4], 'down')]), steps: talk('thorne') },
      cs_thorne_2b: { map: 'scn_barrow_stair', place: 'Below the Archive', time: 'Night', cast: party3([5, 5], [7, 5], [6, 6]).concat([who('thorne', 'warlord', [6, 3], 'up')]), steps: talk('thorne') },
      cs_thorne_3: { map: 'scn_marches_gate', place: HERE, time: 'Morning', cast: party3([5, 8], [4, 9], [6, 9]).concat([who('thorne', 'warlord', [5, 6], 'up'), who('hesketh', 'inquisitor', [5, 3], 'down'), extra('g1', 'Chantry Guard', 'warrior', [4, 2], 'down'), extra('g2', 'Chantry Guard', 'warrior', [6, 2], 'down')]), steps: talk('hesketh') },
      cs_thorne_3b: { map: 'scn_marches_gate', place: HERE, time: 'Morning', cast: party3([5, 8], [4, 9], [6, 9]).concat([who('thorne', 'warlord', [5, 6], 'down'), who('hesketh', 'inquisitor', [5, 3], 'down')]), steps: talk('thorne') },
      // --- the realm's rank 2 and rank 4 beats, by flavour ---
      realm_crown_r2: { map: 'scn_keep_yard', place: 'Crown Keep', time: 'Morning',
        cast: party3([5, 8], [4, 9], [6, 9]).concat([who('voss', 'paladin', [3, 5], 'right'), extra('rc1', 'Recruit', 'squire', [6, 5], 'left'), extra('rc2', 'Recruit', 'squire', [7, 6], 'left'), extra('rc3', 'Recruit', 'squire', [6, 7], 'left'), extra('dz', 'The deserter', 'warrior', [9, 5], 'left')]),
        steps: (st, beat) => [{ setup: true }, { walk: 'p0', to: [4, 6] }, { face: 'voss', to: 'p0' }, { line: 0 }, { face: 'voss', to: 'rc3' }, { emote: 'rc3', mark: '!' }, { line: 1 }, { face: 'voss', to: 'p0' }, { face: 'p0', to: 'voss' }, { ask: 2 }] },
      realm_crown_r4: { map: 'scn_long_table', place: 'Crown Keep', time: 'Morning',
        cast: party3([10, 3], [8, 5], [9, 6]).concat([who('voss', 'paladin', [2, 4], 'right'), extra('l1', 'Lord', 'paladin', [3, 2], 'down'), extra('l2', 'Lord', 'warrior', [6, 2], 'down'), extra('l3', 'Lady', 'cleric', [4, 4], 'up'), extra('l4', 'Lord', 'enchanter', [7, 4], 'up')]),
        steps: talk('voss') },
      realm_syndicate_r2: { map: 'scn_counting_floor', place: 'Gildhaven', time: 'Afternoon', cast: party3([5, 7], [4, 8], [6, 8]).concat([who('crane', 'enchanter', [5, 5], 'down')]), steps: talk('crane') },
      realm_syndicate_r4: { map: 'scn_green_room', place: 'Gildhaven', time: 'Evening',
        cast: party3([4, 6], [3, 7], [5, 7]).concat([who('crane', 'enchanter', [5, 4], 'down'), extra('pa', 'Partner', 'bard', [3, 2], 'down'), extra('pb', 'Partner', 'enchanter', [6, 2], 'down'), extra('pc', 'Partner', 'apprentice', [2, 3], 'right'), extra('pd', 'Partner', 'rogue', [7, 3], 'left')]),
        steps: talk('crane') },
      realm_synod_r2: { map: 'scn_ward_hall', place: 'Vol\'Dun', time: 'Evening',
        cast: party3([6, 9], [5, 10], [7, 10]).concat([who('ilvane', 'wizard', [6, 7], 'down'), extra('m1', 'Hedge-mage', 'acolyte', [9, 7], 'left'), extra('m2', 'Hedge-mage', 'apprentice', [10, 7], 'left'), extra('m3', 'Hedge-mage', 'scout', [11, 7], 'left')]),
        steps: (st, beat) => at3('ilvane').concat([{ setup: true }, { line: 0 }, { face: 'm1', to: 'ilvane' }, { line: 1 }, { ask: 2 }]) },
      realm_synod_r4: { map: 'scn_barrow_stair', place: 'Below Vol\'Dun', time: 'Night', cast: party3([5, 5], [7, 5], [6, 6]).concat([who('ilvane', 'wizard', [6, 3], 'up')]),
        steps: (st, beat) => [{ setup: true }, { line: 0 }, { face: 'ilvane', to: 'p0' }].concat(at3('ilvane')).concat([{ ask: 1 }]) },
      realm_broken_banner_r2: { map: 'scn_rest_fire', place: HERE, time: 'Night', cast: party3([6, 8], [5, 9], [7, 9]).concat([who('old_standard', 'warlord', [6, 5], 'down'), extra('yr', 'Young rider', 'scout', [7, 5], 'down')]), steps: talk('old_standard') },
      realm_broken_banner_r4: { map: 'scn_rest_fire', place: HERE, time: 'Dawn',
        cast: party3([6, 7], [5, 8], [7, 8]).concat([who('old_standard', 'warlord', [6, 5], 'down'), extra('r1', 'Rider', 'scout', [3, 6], 'right'), extra('r2', 'Rider', 'warrior', [10, 6], 'left'), extra('r3', 'Rider', 'archer', [4, 9], 'up'), extra('girl', 'Rider', 'squire', [8, 9], 'up', { fem: true })]),
        steps: talk('old_standard') },
      realm_hearthwatch_r2: { map: 'scn_chapel', place: HERE, time: 'Afternoon',
        cast: party3([5, 10], [4, 11], [6, 11]).concat([who('agathe', 'cleric', [5, 8], 'down'), extra('f1', 'Family', 'acolyte', [3, 5], 'down'), extra('f2', 'Family', 'squire', [8, 5], 'down'), extra('ch', 'Child', 'squire', [4, 7], 'right'), extra('f3', 'Family', 'scout', [7, 7], 'left')]),
        steps: talk('agathe') },
      realm_hearthwatch_r4: { map: 'scn_farmyard', place: HERE, time: 'Evening',
        cast: party3([5, 8], [4, 9], [6, 9]).concat([who('agathe', 'cleric', [5, 6], 'down'), extra('e1', 'Elder', 'acolyte', [3, 4], 'down'), extra('e2', 'Elder', 'monk', [7, 4], 'down'), extra('e3', 'Elder', 'squire', [2, 6], 'right'), extra('e4', 'Elder', 'scout', [8, 6], 'left')]),
        steps: talk('agathe') }
    };
    Object.entries(S5).forEach(([id, sc]) => { C.SCENES[id] = Object.assign({ move: true }, sc); });
  }

  // A scene's beat: the pending Move if it is this one (its options already filtered and hinted), else the Move as written.
  function beatFor(st, id) {
    const b = C.moveBeat && C.moveBeat(st); if (b && b.id === id) return b;
    const m = (C.MOVES || []).find(x => x.id === id); if (!m) return null;
    return { id, who: m.who, setup: m.setup, lines: m.view ? m.view(st) : m.lines, options: m.options.filter(o => !o.if || o.if(st)).map(o => ({ id: o.id, label: o.label, hint: o.hint || (C.MOVE_HINTS && C.MOVE_HINTS[id + '.' + o.id]) || null })) };
  }
  // {setup} {line: n} {ask: n} become narration, speech and the choice, from the beat's own text
  function fromBeat(steps, beat, ids) {
    const said = l => !l ? [] : typeof l === 'string' ? [{ narrate: l }] : ids.has(l.who) ? [{ say: l.who, text: l.text }] : [{ narrate: C.lineStrings([l], true)[0] }];
    return steps.flatMap(s => {
      if (s.setup) return chunks(beat.setup).map(t => ({ narrate: t }));
      if (s.line !== undefined) return said(beat.lines[s.line]);
      if (s.ask !== undefined) { const l = beat.lines[s.ask], sp = l && typeof l === 'object' && ids.has(l.who);
        return [{ choose: beat.options.map(o => ({ id: o.id, label: o.label, hint: o.hint || null })), who: sp ? l.who : null, text: !l ? 'What do you say?' : typeof l === 'string' ? l : sp ? l.text : C.lineStrings([l], true)[0] }]; }
      return [s];
    });
  }

  // ---- the faction a scene represents, for its title card (design/scene_openings.md): whose story it is, whoever holds the ground.
  // None for scenes about no one power (the opening, Hask, the Sandring) and for the plot reveals, whose card would give the answer away.
  const ABOUT = {
    crown: 'fq_induct_crown meet_crown_keep offer_crown crown_banneret crown_marches crown_barrow_writ crown_lords_hand harrow_supper harrow_price harrow_in_person harrow_office stewards_offer voss_rearguard crown_knighting realm_court comrade_corley',
    syndicate: 'fq_induct_syndicate meet_gildhaven offer_syndicate synd_factor synd_hand synd_knives synd_partner crane_cipher crane_buyer synd_agent comrade_marsh cs_marsh_1 cs_marsh_1b cs_marsh_2 cs_marsh_3 cs_marsh_3b',
    synod: 'fq_induct_synod meet_voldun offer_synod synod_inquisitor synod_initiation synod_tithe synod_adept ilvane_ward archons_ward ilvane_return synod_warden thorne_parley comrade_thorne cs_thorne_1 cs_thorne_1b cs_thorne_2 cs_thorne_2b cs_thorne_3 cs_thorne_3b',
    broken_banner: 'fq_induct_broken_banner meet_outlaws_rest offer_broken_banner banner_captain banner_raid banner_bearer banner_pardon old_standard banner_rider wil_crown comrade_kit',
    hearthwatch: 'fq_induct_hearthwatch meet_whitestone meet_millstream offer_hearthwatch hw_graves corisande_chapel sisters_road brielle_meet brielle_priory corisande_withdraw agathe_page agathe_return fq_hw_q3 hw_refugees hw_fever_priory hearth_fall comrade_nell',
    aldermere: 'meet_aldermere osric_purse osric_steel rookwood_choice osric_aldermere',
    realm: 'union_opening realm_core_1 realm_core_2 realm_core_3 realm_core_4 realm_crown_r2 realm_crown_r4 realm_syndicate_r2 realm_syndicate_r4 realm_synod_r2 realm_synod_r4 realm_broken_banner_r2 realm_broken_banner_r4 realm_hearthwatch_r2 realm_hearthwatch_r4'
  };
  const SCENE_OF = {}; Object.entries(ABOUT).forEach(([f, ids]) => ids.split(' ').forEach(id => { SCENE_OF[id] = f; }));
  C.sceneFaction = function (st, id) {
    const plot = /^plot_(?:rising|end)_(\w+)$/.exec(id || ''), P0 = plot && C.PLOT && C.PLOT.by[plot[1]];
    if (P0) return { text: P0.group, color: P0.color };
    const f = id === 'hearth_vote' ? ((st.world.conquest || {}).hearth || {}).faction || 'realm' : SCENE_OF[id], F = f && window.GAME_DATA.factions[f];
    if (!F) return null;
    return { text: f === 'aldermere' ? 'House Aldermere' : F.name, color: F.color };   // "Aldermere Crown" is only its name once it breaks away
  };

  // The script for a scene id, with the party filled in, or null (then the caller shows the old sheet).
  C.sceneScript = function (st, id) {
    const sc = C.SCENES[id], map = sc && (typeof sc.map === 'function' ? sc.map(st) : sc.map); if (!sc || !window.GAME_DATA.maps[map]) return null;
    const beat = sc.move ? beatFor(st, id) : null; if (sc.move && (!beat || !beat.options.length)) return null;
    const party = (st.party && st.party.length ? st.party : st.roster.map(u => u.id)).map(pid => st.roster.find(u => u.id === pid)).filter(Boolean);
    const cast = []; (typeof sc.cast === 'function' ? sc.cast(st) : sc.cast).forEach(c => { if (c.party === undefined) { cast.push(Object.assign({}, c)); return; } const u = party[c.party]; if (u) cast.push(Object.assign({ id: 'p' + c.party, name: u.name, race: u.race, primary: u.primary, sex: u.sex, team: 'P' }, c)); });
    const ids = new Set(cast.map(c => c.id)), stepsIn0 = (C.withTalk || ((s, i, x) => x))(st, id, typeof sc.steps === 'function' ? sc.steps(st, beat) : sc.steps), stepsIn = beat ? fromBeat(stepsIn0, beat, ids) : stepsIn0;
    const steps = stepsIn.filter(s => { const who = s.say || s.walk || s.face || s.enter || s.exit || s.emote || s.focus; return !who || typeof who !== 'string' || ids.has(who) || s.narrate !== undefined; });   // a missing party member just isn't in the scene
    const st0 = steps.map(s => s.face && typeof s.to === 'string' && /^p\d$/.test(s.to) && !ids.has(s.to) ? Object.assign({}, s, { to: 'down' }) : s);   // facing a missing party member: face the near side instead
    return { id, map, place: typeof sc.place === 'function' ? sc.place(st) : sc.place, time: sc.time, zoom: sc.zoom, talkZoom: sc.talkZoom, watch: !!sc.watch, cast, steps: st0 };
  };
})();
