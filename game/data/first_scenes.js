/* First-visit scenes (design/first_visit_scenes.md): the first time the party goes through a place, a short acted scene, and most of them end in a fight.
   - C.FIRST[place] = { scene, fight?, gate?, foes?, map, P, E }: a wild zone's scene takes the place of the road roll on the way in; a gate's plays out the border stop.
     The foes of the scene are the very units of the fight (the cast is made from its builds), on the same map, on the same tiles: a { seam } step cuts straight to deployment.
   - A place's scene waits until it is cleared: a quiet one seen, a fight won, a gate passed. Losing or turning back leaves it, and the next try plays the short '<scene>_again'.
     The human land's other zones are in first_scenes_human.js, the other lands' in first_scenes_lands.js, written with C.FIRST_KIT; the borders' one scene is in first_scenes_gates.js.
     '<scene>_won' plays before the results. Once cleared it never stops the party again. Places an older save has already walked through have none.
   - C.firstWaiting(st, id) is what the map marks with the gold star; C.firstWarning(st, path) says so before setting out.
   - Only the leader speaks for the party, as choices. A class has a line only where it truly fits the scene (classLine): spoken by that member, or an extra choice when it is the leader.
   State: st.world.first = { place: { met: day, done: day } }, made on first use.
   Zones and gates only: neutral foes in zones (outlaws or creatures), and no line may assume the leader's race, home or faction. */
(function () {
  function go() {
    const C = window.GAME_CAMPAIGN, S = window.GAME_SAVE, D = window.GAME_DATA;
    if (!C || !S || !D || !C.ROADS || !C.gateAt || !C.QUEST_SCALE || !C.SCENES || !C.sceneScript || C.FIRST) return false;
    const today = st => Math.max(1, st.world.day), book = st => st.world.first || (st.world.first = {}), rec = (st, id) => (st.world.first || {})[id] || {};
    const partyOf = st => (st.party && st.party.length ? st.party : st.roster.map(u => u.id)).map(id => st.roster.find(u => u.id === id)).filter(Boolean);
    const level = st => { const l = partyOf(st).map(u => u.level || 1); return Math.max(1, Math.round(l.reduce((a, b) => a + b, 0) / Math.max(1, l.length))); };

    // ---- the places. P and E: where each side stands when the talking stops, the leader and the foes' leader first ----
    const F = C.FIRST = {
      gallows_hill: { scene: 'first_gallows_hill', fight: true, map: 'gallows_hill', name: 'The men on Gallows Hill', faction: 'outlaws', text: 'Men come down through the graves, carrying more rope.',
        foes: [{ primary: 'warrior', name: 'Brigand', race: 'human', sex: 'm' }, { primary: 'scout', name: 'Brigand Archer', race: 'human', sex: 'm' }, { primary: 'acolyte', name: 'Camp Healer', race: 'human', sex: 'm' }],
        P: [[4, 4], [5, 5], [3, 5], [4, 6], [5, 6], [3, 6], [5, 7], [4, 7]], E: [[9, 2], [10, 1], [8, 1], [10, 2], [9, 0], [11, 1], [10, 0], [11, 0]] },
      elk_meadow: { scene: 'first_elk_meadow', road: true },
      kings_mile: { scene: 'first_kings_mile', gate: true, holder: 'canopy', land: 'elven_realms', map: 'road_forest_a', name: 'The border gate', faction: 'canopy', text: 'You force the gate.', up: 1,
        foes: () => C.PATROLS.canopy.enemies.map(e => Object.assign({}, e, { race: 'wood_elf' })),
        P: [[4, 7], [5, 7], [3, 8], [5, 8], [4, 8], [6, 8], [4, 9], [5, 9]], E: [[4, 3], [2, 4], [7, 4], [5, 2], [3, 2], [6, 2], [4, 1], [5, 1]] }
    };

    // ---- what still waits ----
    const beenIn = (st, land) => Object.keys(st.world.nodes).some(id => st.world.nodes[id].visited && C.NODES[id] && C.NODES[id].region === land && C.NODES[id].type !== 'road');
    // a border plays out on the way into the land beyond it, so what waits is the first place on the far side: the road stop itself, or the place after it. C.FIRST_GATES: first_scenes_gates.js
    let over = null; const crossings = () => { if (!over && C.FIRST_GATES) { over = {}; Object.keys(C.FIRST_GATES).forEach(stop => Object.keys(C.NODES[stop].links).forEach(l => { if (C.NODES[l] && C.NODES[l].region !== C.NODES[stop].region) [stop, l].forEach(to => (over[to] = over[to] || []).push(stop)); })); } return over || {}; };
    const gateWaits = (st, id) => (crossings()[id] || []).find(stop => !st.world.flags['gate_' + stop] && !beenIn(st, C.NODES[id].region)) || null;
    // A race's guided start may fight on ground that has a scene of its own. Only a scene written for that fight (`guided`) plays before it; any other
    // is held back until the guide is done, and then waits for the next visit: the wood elves' grove falls in the Greatwood, and the voice there comes later.
    const held = (st, id) => { const f = st.world.flags, gd = C.guideOf && C.guideOf(st); return !!gd && gd.zone === id && !F[id].guided && !!f.opening && !f.guide_none && !f.guide_off && !f.guide_done; };
    const zoneWaits = (st, id) => { const X = F[id]; return !!X && !X.gate && !held(st, id) && !(X.only && C.ownerOf(st, id) !== X.only) && !rec(st, id).done && (!!rec(st, id).met || !!rec(st, id).held || !((st.world.nodes[id] || {}).visited)); };
    C.firstWaiting = (st, id) => zoneWaits(st, id) || !!gateWaits(st, id);
    C.firstClear = (st, id) => { const b = book(st); b[id] = Object.assign({}, b[id], { done: today(st) }); };
    // said before setting out: what on this route will stop the party, by name where the name is known
    C.firstWarning = (st, path) => {
      const all = [...new Set(path || [])].filter(id => C.firstWaiting(st, id)), city = all.find(id => (F[id] || {}).capital), L = all.filter(id => !(F[id] || {}).capital); if (!L.length) return city ? 'You have never seen ' + C.NODES[city].name + '. You will want to stop and look.' : null;
      const n = [...new Set(L.map(id => { const g = !zoneWaits(st, id) && gateWaits(st, id); return g ? C.isDiscovered(st, g) ? 'the border at ' + C.NODES[g].name : 'the border ahead' : C.isDiscovered(st, id) ? C.NODES[id].name : 'the wild ground ahead'; }))], list = n.length === 1 ? n[0] : n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1];
      return 'You have never been through ' + list + '. Something there will stop you.';
    };
    { const ra0 = C.routeAmbushes; C.routeAmbushes = (st, path) => ra0(st, (path || []).filter(id => !C.firstWaiting(st, id))); }   // named once, by the warning above

    // ---- the fight, made before the scene so its people can stand in it ----
    function encOf(st, id, X0) {
      const X = X0 || F[id], lv = level(st) + (X.up || 0), all = typeof X.foes === 'function' ? X.foes() : X.foes, foes = X.beasts && lv < 3 ? all.slice(0, 2) : all;   // creatures hit harder than men: a new party meets two
      return { name: X.name, map: X.map, rec: lv, enemyFaction: X.faction, enemies: foes.map(e => Object.assign({}, e)), objective: null, once: false, wander: true, noFlee: true, first: id, gen: !!X.gen, obstacle: X.gate ? 'gate' : null, gate: X.gate ? id : null,
        positions: { P: X.P, E: X.E }, reward: { xp: Math.round((40 + 14 * lv) * (X.gate ? 0.7 : 1)), gold: X.gate ? 12 + 5 * lv : 15 + 6 * lv } };
    }
    // the way in: the scene comes before anything the road would have rolled; a gate keeps its own event and gains its scene
    { const rw0 = C.rollWander; C.rollWander = function (st, from, to, days) {
        const X = F[to];
        if (zoneWaits(st, to)) {   // a wild place just over a border: its own scene comes before the gate's
          const again = !!rec(st, to).met, w = { kind: 'first', first: to, again, region: C.areaOf(to), from, to, day: st.world.day };
          book(st)[to] = { met: today(st) }; if (!X.capital) st.world.calm = 0;
          if (X.fight) {
            // the guided first fight waits here: its own soft foes, with the scene played before them (C.GUIDE_FOES, campaign.js)
            const f = st.world.flags, gd = C.guideOf(st), g = f.opening && !f.guide_none && !f.guide_off && !f.guide_done && !f[gd.won] && to === gd.zone ? rw0.apply(this, arguments) : null;
            w.enc = g && g.enc && g.enc.guideFoes ? Object.assign(g.enc, { map: X.map, positions: { P: X.P, E: X.E }, closeFoe: false, noFlee: true, first: to }) : encOf(st, to); C.ENCOUNTERS.wander = w.enc; }
          if (X.road) w.road = Object.keys(C.NODES[to].links).find(l => l !== from && !C.isDiscovered(st, l) && !C.NODES[l].hidden && !C.NODES[l].dungeon) || null;
          st.world.wander = w; return w;
        }
        if (X && !X.gate && held(st, to) && !rec(st, to).held) book(st)[to] = { held: today(st) };
        const w = rw0.apply(this, arguments), K = w && w.obstacle === 'gate' && F[w.gate], G = K && w.holder === K.holder && w.to === w.gate ? K : w && w.obstacle === 'gate' && C.gateEntry ? C.gateEntry(w) : null;   // King's Mile with its Wardens has its own scene; every other border shares one
        if (G) { w.gen = !!G.gen; w.first = w.gate; w.again = !!rec(st, w.gate).met; book(st)[w.gate] = { met: today(st) }; w.enc = encOf(st, w.gate, G); C.ENCOUNTERS.wander = w.enc; }
        return w; }; }
    { const ro0 = C.resolveObstacle; C.resolveObstacle = function (st, choice) {
        const w = st.world.wander, id = w && w.obstacle === 'gate' && w.first, enc = id && w.enc, r = ro0.apply(this, arguments);
        if (id && r.fight) { st.world.wander.enc = enc; C.ENCOUNTERS.wander = enc; } else if (id && r.passed) C.firstClear(st, id);
        return r; }; }
    // the scene over: its fight begins, or the place is cleared
    C.firstScene = w => w && w.gen ? 'first_gate' + (w.again ? '_again' : '') : w && w.first && F[w.first] ? F[w.first].scene + (w.again && C.SCENES[F[w.first].scene + '_again'] ? '_again' : '') : null;
    C.firstPlayed = st => {
      const w = st.world.wander; if (!w || w.kind !== 'first') return { ok: false };
      if (w.enc) { st.world.wander = Object.assign({}, w, { kind: 'fight', text: F[w.first].text }); return { ok: true, fight: true }; }
      C.firstClear(st, w.first); let found = null; if (w.road) { C.discover(st, w.road); found = w.road; } st.world.wander = null; if (F[w.first].capital && C.checkMoves) C.checkMoves(st, w.first); return { ok: true, found };   // a capital's own first meeting follows on the same visit
    };
    { const ae0 = C.applyEncounterResult; C.applyEncounterResult = function (st, encId, opt, res) { const E = C.ENCOUNTERS[encId], out = ae0.apply(this, arguments); if (E && E.first && res && res.won) C.firstClear(st, E.first); return out; }; }
    C.firstAfterScene = (encId, res) => { const E = C.ENCOUNTERS[encId], X = E && E.first && !E.gen && F[E.first]; return X && res && res.won && C.SCENES[X.scene + '_won'] ? X.scene + '_won' : null; };

    // ===== the scenes =====
    const say = (id, text) => ({ say: id, text }), nar = text => ({ narrate: text }), face = (id, to) => ({ face: id, to });
    const T = (...opts) => ({ choose: opts.map((o, i) => Object.assign({ id: 't' + i }, o)), talk: true, who: 'p0' });
    const six = [0, 1, 2, 3, 4, 5], all = (ids, to) => ids.map(i => face(i, to)), P6 = six.map(i => 'p' + i);
    const company = (tiles, more) => six.map(i => Object.assign({ party: i, at: tiles[i] }, more || {}));
    const enter = (from, tiles) => six.flatMap(i => [{ enter: 'p' + i, from, at: tiles[i], wait: i === 0 ? undefined : false }].concat(i ? [{ wait: 120 }] : []));
    // the fight's own units as cast: f0 is their leader
    const foesOf = (st, id, shown, X0) => { const X = X0 || F[id], w = st.world.wander, now = C.ENCOUNTERS.wander; C.ENCOUNTERS.wander = w && w.enc && w.enc.first === id ? w.enc : now && now.first === id ? now : encOf(st, id, X0);
      return C.encounterBuilds('wander', null).builds.map((b, i) => Object.assign({ id: 'f' + i, name: b.name, race: b.race, primary: b.primary, sex: b.sex, team: 'E', at: X.E[i] }, shown || {})); };
    // a line for one class: that member says it; when it is the leader, it is a choice like all the leader's words
    const classLine = (st, cls, line, then) => { const i = partyOf(st).slice(0, 6).findIndex(u => u.primary === cls); if (i < 0) return [];
      return i ? [say('p' + i, line)].concat(then) : [T({ label: line, then }, { label: '[Say nothing.]', silent: true, then: [] })]; };
    const FX = F.gallows_hill, KM = F.kings_mile;

    // ---- Gallows Hill ----
    const woman = more => Object.assign({ id: 'woman', name: 'A woman', primary: 'cleric', sex: 'f', team: 'P', at: [3, 3], face: 'up' }, more || {});
    C.SCENES.first_gallows_hill = { map: 'gallows_hill', place: 'Gallows Hill', time: 'Morning',
      cast: st => company(FX.P, { off: true }).concat([woman()], foesOf(st, 'gallows_hill', { off: true })),
      steps: st => { const n = foesOf(st, 'gallows_hill').length, from = [[11, 0], [11, 0], [10, 0], [11, 1], [10, 0], [11, 0]];
        return [
          nar('The Crown built the gallows on this hill and left them up as a warning. Some of the ropes are new.'),
          nar('A woman stands on a ladder under the beam, sawing at one of them with a bread knife.'),
          ...enter([4, 10], FX.P), ...all(P6, 'woman'), { emote: 'woman', mark: '!' }, face('woman', 'p0'),
          say('woman', 'If you\'re with them, you\'re early. If you ain\'t, hold this ladder.'),
          T({ label: 'Come down. One of us will do it.', then: [say('woman', 'No. I done up his buttons when he was four. I\'ll do this. Just hold it steady.')] },
            { label: 'Who hanged him?', then: [say('woman', 'Weren\'t the Crown. The Crown gives you a day\'s notice.')] },
            { label: 'Be quick about it.', then: [say('woman', 'I\'m bein\' quick. It\'s a bread knife.')] }),
          face('woman', 'up'), nar('The rope parts. You lower him between you.'), face('woman', 'p0'),
          say('woman', 'There\'s men camped up in the graves. They charge folk for the road. My boy told \'em it weren\'t theirs to sell. He never could leave a thing unsaid.'),
          ...classLine(st, 'necro', 'He is not angry. They usually are.', [say('woman', 'How\'d you know a thing like that?'), ...(partyOf(st)[0] || {}).primary === 'necro' ? [say('p0', 'I asked him.')] : [say('p' + partyOf(st).findIndex(u => u.primary === 'necro'), 'I asked him.')]]),
          ...FX.E.slice(0, n).map((at, i) => ({ enter: 'f' + i, from: from[i], at, wait: i === n - 1 ? undefined : false })),
          ...all(['woman'].concat(P6), 'f0'), nar('Men come down through the graves, carrying more rope.'),
          say('f0', 'Now that\'s a shame. We\'d only just got him hangin\' straight. You want him down, you pay for the rope. Or one of you takes his place. We ain\'t fussy.'),
          T({ label: 'Take him down the south path. Do not look back.', then: [face('p0', 'woman'), say('woman', 'I\'ll look back. Somebody ought to see it.'), face('p0', 'f0')] },
            { label: 'You should have let her finish.', then: [say('f0', 'Should\'ve done lots of things, me. Should\'ve been a baker.')] },
            { label: 'Good. You brought enough rope for yourselves.', then: [say('f0', 'Hear that, lads? Funny one. Hang that one last.')] }),
          { exit: 'woman', to: [1, 8] }, { focus: 'f0', ms: 500 }, { seam: 1 }]; } };
    C.SCENES.first_gallows_hill_again = { map: 'gallows_hill', place: 'Gallows Hill', time: 'Morning',
      cast: st => company(FX.P).concat(foesOf(st, 'gallows_hill', { face: 'left' })),
      steps: [...all(P6, 'f0'), face('f0', 'p0'), say('f0', 'Back again? We left the beam up for you.'), { seam: 1 }] };
    C.SCENES.first_gallows_hill_won = { map: 'gallows_hill', place: 'Gallows Hill', time: 'Morning', brief: true,
      cast: () => company(FX.P).concat([woman({ at: [2, 6], off: true })]),
      steps: [{ enter: 'woman', from: [1, 8], at: [3, 4] }, face('woman', 'p0'), ...all(P6, 'woman'),
        say('woman', 'There\'s a handcart at the bottom. I won\'t put him in this ground. It don\'t keep folk.'),
        { walk: 'woman', to: [3, 3] }, face('woman', 'up'), nar('Before she goes, she cuts down the other ropes. It takes a while. Nobody tells her to hurry.')] };

    // ---- Elk Meadow: quiet. The map is a leaning board, so these tiles are columns and rows along its lean ----
    const elk = (id, at, dir, v) => ({ id, name: 'Elk', primary: 'squire', team: 'E', at, face: dir, art: ['elk', 'elk_up', 'elk_bull'][v || 0] }), herd = [[6, 12], [5, 14], [7, 13], [6, 15], [4, 14], [5, 15]];
    C.SCENES.first_elk_meadow = { map: 'elk_meadow', place: 'Elk Meadow', time: 'Morning',
      cast: () => company(herd, { off: true }).concat([{ id: 'hunter', name: 'An old hunter', primary: 'archer', portrait: 'warden', sex: 'm', team: 'P', at: [5, 12], face: 'up' },
        elk('cow', [4, 10], 'left', 1), elk('e1', [6, 10], 'left'), elk('e2', [2, 10], 'right'), elk('e3', [9, 10], 'right'), elk('e4', [8, 12], 'left'), elk('e5', [10, 13], 'left', 2), elk('e6', [2, 12], 'left'), elk('e7', [7, 9], 'right', 1)]),
      steps: st => { const road = (st.world.wander || {}).road, name = road && C.NODES[road].name;
        return [
          nar('Elk cover the whole meadow, with steam coming off their backs.'),
          nar('An old man lies in the grass with an arrow on the string. He has been there long enough for the frost to melt around him.'),
          ...enter([5, 15], herd), ...all(P6, 'hunter'),
          say('hunter', 'Walk soft. She\'s the one by the rock, with the torn ear. I\'ve had her since sunup.'), { focus: 'cow', ms: 900 }, ...all(P6, 'cow'),
          T({ label: 'Is something wrong?', then: [say('hunter', 'With me? Plenty. With the shot? Not a thing.')] },
            { label: 'Then why is she still standing?', then: [say('hunter', 'Been askin\' meself that. Me arm\'s gone dead waitin\' on the answer.')] },
            { label: 'Shoot, or go home.', then: [say('hunter', 'That\'s what me wife says. She ain\'t had to look at her, though.')] }),
          say('hunter', 'There was a bad winter, years back. That one broke the trail down off the heights. The herd walked in her steps, and the village walked behind the herd. I was last, with me girl on me shoulders.'),
          say('hunter', 'Now she\'s lame, and there\'s wolves past the rocks. An arrow\'s kinder than wolves. I come up here to be kind.'),
          ...classLine(st, 'tracker', 'The wolves came last night. The herd stood round her until they left.', [say('hunter', 'Did they, now.')]),
          T({ label: 'They have kept her this long. Let them.', then: [say('hunter', 'Aye. They have, ain\'t they.')] },
            { label: 'If you mean to do it, do it before dark.', then: [say('hunter', 'That\'s good advice. I\'ll likely not take it.')] },
            { label: 'If you were kind, it would be done.', then: [say('hunter', 'Then I ain\'t kind. There\'s worse things to find out at my age.')] }),
          nar('He takes the string off his bow.'), face('hunter', 'p0'), face('p0', 'hunter'),
          say('hunter', name ? 'Tomorrow, maybe. You\'ll be wantin\' a road. Follow the herd track and you\'ll come to ' + name + '.' : 'Tomorrow, maybe. You know the roads up here good as me.'),
          { focus: 'cow', ms: 700 }, nar('The old elk lifts her head as you pass, looks you over, and goes back to the grass.')]; } };

    // ---- King's Mile: the Canopy Wardens' side of the border ----
    const WAIT = [{ label: 'We mean the forest no harm.', then: [say('f0', 'The ones with axes said so too. They may even have meant it.')] },
      { label: 'We need to pass.', then: [say('f0', 'Everyone who stands there needs to.')] }, { label: 'Lower the bows.', then: [say('f0', 'When we know you. Not before.')] }];
    const wardens = (st, shown) => foesOf(st, 'kings_mile', shown).map((c, i) => i ? c : Object.assign(c, { name: 'Warden' }));
    const ways = st => C.obstacleOptions(st, st.world.wander || {}).filter(o => o.ok).map(o => ({ id: o.id, label: o.label, hint: o.hint || null }));
    const ASK = 'We do not ask who you serve. We ask what you will do in there. Cut no living wood. Light no fire under the old trees.', TOLD = 'We have said these words to a great many people. Some of them listened. The others we had to go and find.';
    C.SCENES.first_kings_mile = { map: 'road_forest_a', place: 'King\'s Mile', time: 'Morning',
      cast: st => company(KM.P, { off: true }).concat(wardens(st, { off: true })),
      steps: st => { const n = foesOf(st, 'kings_mile').length, from = [[4, 0], [1, 2], [8, 2], [6, 1], [2, 1], [7, 1]];
        return [nar('The Crown paved this road for one mile. Where the paving stops, the forest starts. The last stone has a root through it.'),
          ...enter([4, 9], KM.P), ...KM.E.slice(0, n).map((at, i) => ({ enter: 'f' + i, from: from[i], at, wait: i === n - 1 ? undefined : false })), ...KM.E.slice(0, n).map((x, i) => face('f' + i, 'p0')), ...all(P6, 'f0'),
          nar('Canopy Wardens step out of the trees with bows half drawn.'),
          say('f0', 'Stop on the stone. The stone is yours. What is past it is ours.'), T(...WAIT), say('f0', ASK),
          { choose: ways(st), who: 'f0', text: TOLD }]; } };
    C.SCENES.first_kings_mile_again = { map: 'road_forest_a', place: 'King\'s Mile', time: 'Morning',
      cast: st => company(KM.P).concat(wardens(st)),
      steps: st => [...all(P6, 'f0'), ...KM.E.slice(0, 6).map((x, i) => face('f' + i, 'p0')), { choose: ways(st), who: 'f0', text: 'You again. The stone has not moved.' }] };
    C.SCENES.first_kings_mile_won = { map: 'road_forest_a', place: 'King\'s Mile', time: 'Morning', brief: true,
      cast: st => company(KM.P).concat(wardens(st).slice(0, 1).map(c => Object.assign(c, { at: [4, 4] }))),
      steps: [...all(P6, 'f0'), face('f0', 'p0'), say('f0', 'Go, then. The road is open. We will remember how.'), { exit: 'f0', to: [3, 1] }] };
    // what the answer brings, for the scene's onChoose
    C.firstGateReply = (st, oid) => {
      if ((st.world.wander || {}).gen) return C.gateReply(st, oid);
      const f = st.world.flags, friend = (S.getRank && S.getRank(st, 'canopy')) || S.getStanding(st, 'canopy') >= 100, W = text => ({ who: 'f0', text });
      const pass = [{ walk: 'f0', to: [6, 3] }, ...six.map(i => ({ exit: 'p' + i, to: [4, 1], wait: false })), { wait: 900 }];
      if (oid === 'known') return { lines: [!friend && f.banner_contact ? 'Hask\'s name opens the way. A Banner scout leads you round the Wardens by a deer path.' : W('We know that name. Walk on. Keep left of the stream. The right bank is newly planted.')], next: !friend && f.banner_contact ? [] : pass };
      if (oid === 'pay') return { lines: [W('This is not for passing. It is for what your boots will break. Somebody has to plant it again.')], next: pass };
      if (oid === 'fight') return { lines: [W('Then you have chosen for everyone who comes after you. Loose!')], next: [{ seam: 1 }] };
      return { lines: [W('The stone will still be here. So will we.')], next: [] };
    };

    C.FIRST_KIT = { ways, say, nar, face, T, all, P6, company, enter, foesOf, classLine, partyOf };

    C.validateFirst = function () {
      const p = [];
      Object.entries(F).concat(Object.keys(C.FIRST_GATES || {}).map(id => [id, C.gateEntry({ gate: id, holder: 'outlaws' })])).forEach(([id, X]) => {
        const n = C.NODES[id]; if (!n) { p.push(id + ': no such place'); return; } if (!C.SCENES[X.scene]) p.push(id + ': no scene');
        if (X.gate ? n.type !== 'road' : X.capital ? !n.capital && n.type !== 'castle' : n.type !== 'zone') p.push(id + ': not a ' + (X.gate ? 'road stop' : X.capital ? 'capital' : 'wild zone'));
        if (!X.foes) return; const M = D.maps[X.map]; if (!M) { p.push(id + ': no map'); return; } const rocks = new Set((M.rocks || []).map(String)), seen = new Set();
        ['P', 'E'].forEach(t => { if (X[t].length < 8) p.push(id + ': ' + t + ' needs 8 tiles'); X[t].forEach(xy => { const k = String(xy); if (rocks.has(k) || !(M.heights[xy[1]] && M.heights[xy[1]][xy[0]] !== undefined)) p.push(id + ': ' + t + ' tile ' + k + ' is blocked'); if (seen.has(k)) p.push(id + ': tile ' + k + ' twice'); seen.add(k); }); });
        (typeof X.foes === 'function' ? X.foes() : X.foes).forEach(e => { if (!D.classes[e.primary]) p.push(id + ': no class ' + e.primary); });
      });
      return p;
    };
    return true;
  }
  if (!go()) { let n = 0; (function wait() { if (go()) return; if (++n < 600 && typeof setTimeout === 'function') setTimeout(wait, 25); })(); }
})();
