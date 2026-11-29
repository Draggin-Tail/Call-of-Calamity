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
    agathe: { full: 'Mother Agathe', short: 'Agathe', title: 'Mother Agathe' }
  };
  // a beat's lines as the sheet shows them: narration as it is, speech as Name: "text" (short names only when `short`)
  C.lineStrings = function (lines, short) {
    const seen = {};
    return (lines || []).map(l => { if (!l || typeof l === 'string') return l; const n = C.SPEAKERS[l.who], name = !n ? l.who : short || seen[l.who] ? n.short : n.full; seen[l.who] = 1; return name + ': "' + l.text + '"'; });
  };

  // ---- scene maps: small rooms and yards for indoor scenes, in the battle-map format (they pass tests/tmaps.js) ----
  // Rows of characters: '0'-'8' ground at that height, 'H' a stone wall (def.wall high), 'K' a desk or counter (a crate a level high),
  // and prop letters (t tree, b boulder, c cart, f brazier, n banner pole, e tent, p pillar, a altar, o obelisk, j throne, g gravestone)
  // standing on ground 0. Open ground at 0 is cobbled when def.pave is set. Scene maps are marked `scene` and kept out of the skirmish list.
  const PROPS = 'tbcrgdnfexpjauo';
  function room(id, def) {
    const rows = def.rows, H = rows.length, W = rows[0].length, heights = [], rocks = [], props = {}, paved = [], desks = [];
    rows.forEach((row, y) => { if (row.length !== W) throw new Error(id + ': row ' + y + ' is ' + row.length + ' wide');
      heights.push([...row].map((c, x) => {
        if (c >= '0' && c <= '8') { if (c === '0' && def.pave) paved.push([x, y]); return +c; }
        if (c === 'H') { props[x + ',' + y] = 'h'; return def.wall || 6; }
        if (c === 'K') { desks.push([x, y]); return 1; }
        if (PROPS.includes(c)) { props[x + ',' + y] = c; rocks.push([x, y]); return 0; }
        throw new Error(id + ': unknown ' + c + ' at ' + x + ',' + y); })); });
    window.GAME_DATA.maps[id] = { name: def.name, theme: def.theme, asym: true, scene: true, heights, voids: [], rocks, props, paved, paths: [],
      buildings: desks.map(t => ({ kind: 'crates', tiles: [t] })), spawns: { P: def.P, E: def.E } };
  }
  const line = (y, x0, x1) => { const o = []; for (let x = x0; x <= x1; x++) o.push([x, y]); return o; };
  // Crown Keep: the drill yard under the Marshal's gallery (a walkway three levels up, with steps at the east end)
  room('scn_keep_yard', { name: 'The drill yard', theme: 'stone', pave: true, wall: 6,
    rows: ['HHHHHHHHHHHH',
           'H3333333333H',
           'H0000000002H',
           'H0f000000f1H',
           'n0000000000n',
           '000000000000',
           '000000000000',
           '000000000000',
           'f0000000000f',
           '000000000000',
           '0000000000c0',
           '000000000000'],
    P: line(10, 3, 6).concat(line(11, 3, 6)), E: line(5, 4, 7).concat(line(6, 4, 7)) });
  // Gildhaven: the counting floor, rows of clerks' desks, the Factor's gallery above, Marsh's own desk at the front
  room('scn_counting_floor', { name: 'The counting floor', theme: 'stone', pave: true, wall: 6,
    rows: ['HHHHHHHHHHHH',
           'H3333333333H',
           'H0p00000p02H',
           'H0000000001H',
           '0KK0KK0KK000',
           '000000000000',
           '0KK0KK0KK000',
           '000000000000',
           '000000000000',
           'p0000KK0000p',
           '000000000000',
           '000000000000'],
    P: line(10, 0, 3).concat(line(11, 0, 3)), E: line(7, 2, 9) });
  // Vol'Dun: the Ward-Hall, a ring of grey stones round the one that glows, and the Archon's gallery
  room('scn_ward_hall', { name: 'The Ward-Hall', theme: 'ruins', wall: 6,
    rows: ['HHHHHHHHHHHH',
           'H3333333333H',
           'H0000000002H',
           'H0f000000f1H',
           '00000o0o0000',
           '000000000000',
           '0000o0a0o000',
           '000000000000',
           '00000o0o0000',
           '000000000000',
           '000000000000',
           '000000000000'],
    P: line(10, 8, 11).concat(line(11, 8, 11)), E: line(10, 0, 3).concat(line(11, 0, 3)) });
  // Outlaw's Rest at night: the riders' fire in a clearing ringed with tents and trees
  room('scn_rest_fire', { name: 'The fire at Outlaw\'s Rest', theme: 'camp',
    rows: ['tt00tt00tt0t',
           't00e000e000t',
           '000000000e00',
           't0000000000t',
           '000000000000',
           'e00000000000',
           '000000f00000',
           '000000000000',
           '00000000000e',
           't0e000000000',
           '000000000t00',
           'tt0000000ttt'],
    P: line(10, 3, 6).concat(line(11, 3, 6)), E: line(3, 2, 9).slice(0, 8) });
  // Hearthstone Priory: a plain room with a table, one candle in the window, the door on the near side
  room('scn_priory', { name: 'Hearthstone Priory', theme: 'crypt', pave: true, wall: 4,
    rows: ['HHHHHHHHHH',
           'H000f0000H',
           'H00000000H',
           'H00000000H',
           'H00KK0000H',
           'H00000000H',
           'H00000000H',
           'H00000000H',
           'H00000000H',
           'H00000000H'],
    P: line(8, 2, 5).concat(line(9, 2, 5)), E: line(6, 2, 5).concat(line(7, 2, 5)) });

  // ---- the scenes ----
  const party3 = (a, b, c) => [{ party: 0, at: a }, { party: 1, at: b }, { party: 2, at: c }];
  const who = (id, primary, at, face, extra) => Object.assign({ id, name: (C.SPEAKERS[id] || {}).title || id, primary, team: 'E', at, face }, extra || {});
  const extra = (id, name, primary, at, face) => ({ id, name, primary, team: 'E', at, face });
  C.SCENES = {
    // The human opening at Kingsway Cross: the party walks up the road and the Crown's toll-clerk steps out to count them.
    opening_human: { map: 'road_plains_b', place: 'Kingsway Cross', time: 'Morning', story: st => st.world.flags.opening,
      cast: [{ party: 0, at: [2, 11], off: true }, { party: 1, at: [3, 11], off: true }, { party: 2, at: [4, 11], off: true },
        { id: 'clerk', name: 'Toll-clerk', primary: 'acolyte', team: 'E', at: [9, 6], face: 'left' }],
      steps: st => { const [first, ...rest] = chunks(st.world.flags.opening); return [
        { narrate: first },
        { enter: 'p0', from: [2, 11], at: [4, 8], wait: false }, { wait: 250 }, { enter: 'p1', from: [3, 11], at: [3, 9], wait: false }, { wait: 250 }, { enter: 'p2', from: [4, 11], at: [5, 9] },
        { emote: 'clerk', mark: '!' }, { walk: 'clerk', to: [5, 7] }, { face: 'clerk', to: 'p0' }, { face: 'p0', to: 'clerk' }, { face: 'p1', to: 'clerk' }, { face: 'p2', to: 'clerk' },
        { say: 'clerk', text: 'A halfpenny a head for the Crown\'s road. Three of you, and six boots. I count the boots.' },
        ...rest.map(t => ({ narrate: t })),
        { walk: 'clerk', to: [7, 6] }, { face: 'clerk', to: 'p0' }, { face: 'p0', to: 'up' }
      ]; } },

    // ===== Inductions: the first real meeting with each power (data/faction_quests.js) =====
    // Crown Keep: Harte walks the line of new Swords; Voss watches from the gallery and leaves before the end.
    fq_induct_crown: { move: true, map: 'scn_keep_yard', place: 'Crown Keep', time: 'Dawn',
      cast: party3([9, 7], [8, 7], [7, 7]).concat([extra('r1', 'Recruit', 'squire', [2, 7], 'up'), extra('r2', 'Recruit', 'squire', [3, 7], 'up'), extra('r3', 'Recruit', 'squire', [4, 7], 'up'),
        extra('r4', 'Recruit', 'squire', [5, 7], 'up'), extra('r5', 'Recruit', 'squire', [6, 7], 'up'),
        who('harte', 'warrior', [1, 6], 'right'), who('voss', 'paladin', [5, 1], 'down')]),
      steps: [{ face: 'p0', to: 'up' }, { face: 'p1', to: 'up' }, { face: 'p2', to: 'up' }, { setup: true },
        { walk: 'harte', to: [9, 6] }, { face: 'harte', to: 'p0' },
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
        { ask: 4 }] }
  };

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

  // The script for a scene id, with the party filled in, or null (then the caller shows the old sheet).
  C.sceneScript = function (st, id) {
    const sc = C.SCENES[id]; if (!sc || !window.GAME_DATA.maps[sc.map]) return null;
    const beat = sc.move ? beatFor(st, id) : null; if (sc.move && (!beat || !beat.options.length)) return null;
    const party = (st.party && st.party.length ? st.party : st.roster.map(u => u.id)).map(pid => st.roster.find(u => u.id === pid)).filter(Boolean);
    const cast = []; sc.cast.forEach(c => { if (c.party === undefined) { cast.push(Object.assign({}, c)); return; } const u = party[c.party]; if (u) cast.push(Object.assign({ id: 'p' + c.party, name: u.name, race: u.race, primary: u.primary, team: 'P' }, c)); });
    const ids = new Set(cast.map(c => c.id)), stepsIn0 = typeof sc.steps === 'function' ? sc.steps(st, beat) : sc.steps, stepsIn = beat ? fromBeat(stepsIn0, beat, ids) : stepsIn0;
    const steps = stepsIn.filter(s => { const who = s.say || s.walk || s.face || s.enter || s.exit || s.emote || s.focus; return !who || typeof who !== 'string' || ids.has(who) || s.narrate !== undefined; });   // a missing party member just isn't in the scene
    const st0 = steps.map(s => s.face && typeof s.to === 'string' && /^p\d$/.test(s.to) && !ids.has(s.to) ? Object.assign({}, s, { to: 'down' }) : s);   // facing a missing party member: face the near side instead
    return { id, map: sc.map, place: sc.place, time: sc.time, zoom: sc.zoom, cast, steps: st0 };
  };
})();
