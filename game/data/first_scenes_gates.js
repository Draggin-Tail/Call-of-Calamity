/* The border gates' scene (design/first_visit_scenes.md, phase 3). One scene, first_gate, for every border road: the first line comes from the road stop (C.FIRST_GATES), the guards' words
   from whoever holds the land being entered (C.GATE_VOICES), so a change of holder changes the guards. King's Mile keeps its own scene while the Canopy Wardens hold it and the party
   comes from the human side (first_scenes.js). The choices and what they cost are roads.js's.
   C.gateEntry(w) is the gate as first_scenes.js's rules want it: { scene, map, foes, P, E, ... }. Squads: C.PATROLS and C.ATTACK.squads where there is one, else SQUADS here
   (not added to C.PATROLS: that would put patrols on those lands' roads). */
(function () {
  function go() {
    const C = window.GAME_CAMPAIGN, D = window.GAME_DATA, K = C && C.FIRST_KIT; if (!K || !K.dress || !C.ATTACK || !C.ATTACK.squads || C.FIRST_GATES) return false;
    const { say, nar, face, T, company, enter, foesOf, look, ways, SEAM, dress } = K;
    // where each plays: the map (a copy, with its props), both sides' tiles (the leader first), where the party walks in, where it walks on, where the guard steps aside
    const rowsA = { P: [[4, 7], [5, 7], [3, 8], [5, 8], [4, 8], [6, 8], [4, 9], [5, 9]], E: [[4, 3], [2, 4], [7, 4], [5, 2], [3, 2], [6, 2], [4, 1], [5, 1]], from: [3, 9], out: [5, 0], aside: [6, 3] };
    const flats = { P: [[1, 4], [1, 5], [1, 3], [0, 4], [0, 5], [0, 3], [1, 6], [0, 6]], E: [[6, 4], [7, 3], [7, 5], [8, 4], [8, 3], [8, 5], [9, 4], [9, 5]], from: [0, 7], out: [11, 4], aside: [6, 3] };
    const gate = (stop, base, props, at, line) => { const map = dress('first_gate_' + stop, base, props); if (at.theme) D.maps[map].theme = at.theme; return [stop, Object.assign({ map, line }, at)]; };
    C.FIRST_GATES = Object.fromEntries([
      gate('lamp_stairs', 'road_highland_a', { '4,5': 'L' }, { P: [[5, 9], [4, 9], [6, 9], [4, 10], [5, 10], [6, 10], [3, 9], [7, 9]], E: [[5, 5], [3, 5], [7, 5], [5, 4], [7, 4], [4, 4], [6, 4], [2, 5]], from: [5, 11], out: [5, 0], aside: [6, 5] },
        'The stair goes back and forth up the cliff, with a lamp at every turn. At the last lamp, somebody is standing in the light on purpose.'),
      gate('slag_track', 'road_highland_b', {}, { P: [[4, 8], [3, 8], [5, 8], [4, 9], [3, 9], [5, 9], [6, 8], [6, 9]], E: [[4, 4], [2, 4], [6, 4], [3, 3], [5, 3], [6, 3], [1, 4], [7, 4]], from: [4, 11], out: [5, 0], aside: [5, 4] },
        'The track is black slag, and it crunches. Whoever keeps this border has never needed a bell.'),
      gate('root_stair', 'road_forest_b', {}, { P: [[2, 7], [1, 7], [2, 8], [4, 7], [3, 8], [1, 8], [4, 8], [5, 8]], E: [[4, 3], [2, 3], [6, 3], [4, 2], [6, 2], [3, 2], [7, 2], [7, 3]], from: [0, 9], out: [8, 0], aside: [5, 4] },
        'Pine roots make the steps here. The dwarves have numbered them in chalk. Somebody else has washed off every second number.'),
      gate('boundary_elm', 'road_plains_b', { '8,9': 'T' }, { P: [[7, 14], [6, 14], [8, 14], [7, 15], [8, 15], [6, 15], [5, 14], [5, 15]], E: [[7, 10], [5, 10], [10, 10], [6, 9], [9, 9], [11, 10], [10, 9], [5, 9]], from: [9, 15], out: [9, 7], aside: [6, 10] },
        'A great elm marks the border. There are so many writs nailed to it that the trunk looks feathered.'),
      gate('scribes_post', 'road_snow_a', { '6,3': 'E' }, { P: [[5, 7], [4, 7], [6, 7], [5, 8], [4, 8], [6, 8], [7, 8], [7, 7]], E: [[5, 3], [3, 3], [7, 3], [5, 2], [6, 2], [4, 2], [9, 3], [8, 3]], from: [5, 9], out: [5, 0], aside: [7, 2] },
        'There is a desk in the middle of the road, and it has been there long enough to have moss.'),
      gate('ash_verge', 'road_volcanic_a', {}, flats, 'The snow stops and the red dust starts, in a line as straight as a ruler. Both sides have been sweeping.'),
      gate('saltpan_row', 'road_highland_b', {}, { P: [[4, 8], [3, 8], [5, 8], [4, 9], [3, 9], [5, 9], [6, 8], [6, 9]], E: [[4, 4], [2, 4], [6, 4], [3, 3], [5, 3], [6, 3], [1, 4], [7, 4]], from: [4, 11], out: [5, 0], aside: [5, 4], theme: 'salt' },
        'White salt lies in heaps on both sides of the road. The workers raking it do not look up. The guards do.'),
      gate('greenway_ford', 'road_forest_a', { '1,5': 'T' }, rowsA, 'The last field ends at the ford, and the first tree stands in it, up to its ankles, as if it had been about to cross.'),
      gate('herb_terrace', 'road_marsh_b', {}, { P: [[5, 7], [4, 8], [6, 7], [4, 9], [6, 8], [5, 9], [7, 8], [7, 7]], E: [[4, 3], [2, 3], [6, 3], [4, 2], [5, 2], [3, 2], [6, 2], [5, 3]], from: [6, 9], out: [4, 0], aside: [3, 3] },
        'Thyme, then mint, then something that hisses. At the bottom terrace, the dry ground gives up.'),
      gate('burnt_ford', 'road_marsh_a', { '4,3': 'd' }, { P: [[2, 6], [1, 6], [3, 6], [1, 7], [2, 8], [1, 8], [1, 5], [4, 6]], E: [[2, 2], [1, 1], [3, 1], [2, 1], [4, 1], [2, 0], [3, 0], [1, 0]], from: [1, 9], out: [5, 0], aside: [1, 2] },
        'Nobody agrees who burned the ford. Everybody agrees they would do it again.'),
      gate('brackenway', 'road_river_a', {}, { P: [[4, 7], [3, 7], [5, 7], [4, 8], [3, 8], [5, 8], [4, 9], [3, 9]], E: [[4, 3], [3, 2], [5, 2], [4, 1], [3, 1], [5, 1], [3, 3], [5, 3]], from: [5, 9], out: [4, 0], aside: [5, 4] },
        'The bracken is taller than you are, and it moves when there is no wind. Then it stops, and somebody coughs.'),
      gate('kings_mile', 'road_forest_a', {}, rowsA, 'The Crown paved this road for one mile. Where the paving stops, the forest starts. The last stone has a root through it.')
    ]);

    const S3 = (...l) => l.map(([primary, name]) => ({ primary, name }));
    const SQUADS = {
      ivory: S3(['bulwark', 'Spire Sentinel'], ['wizard', 'Spire Magus'], ['archer', 'Spire Bowman']), blood_iron: S3(['warrior', 'Legion Sergeant'], ['berserker', 'Legion Axe'], ['bulwark', 'Legion Shield']),
      ash_speakers: S3(['warrior', 'Clan Axe'], ['shaman', 'Ash Shaman'], ['archer', 'Clan Bow']), mire_born: S3(['scout', 'Mire Lookout'], ['shaman', 'Bog Shaman'], ['rogue', 'Reed Knife']),
      bilge_rats: S3(['rogue', 'Cartel Knife'], ['marksman', 'Cartel Gun'], ['rogue', 'Cartel Knife']), outlaws: S3(['rogue', 'Raider'], ['archer', 'Raider Bowman'], ['warrior', 'The Big Stick'])
    };
    const squad = f => (SQUADS[f] || (C.PATROLS[f] || C.ATTACK.squads[f] || {}).enemies || SQUADS.outlaws).map(e => Object.assign({}, e, { race: (D.factions[f] || {}).race || 'human' }));

    // what the guards say: hail, the three replies, known, pay, fight, turn, again. A people's second power speaks like its first.
    const V = (who, hail, three, known, pay, fight, turn, again) => ({ who, hail, three, known, pay, fight, turn, again });
    const W = C.GATE_VOICES = {
      ironbound: V('Guard', 'Halt. State your name, and your father\'s name, and whether you owe anybody.', ['Nobody is only passing through. You will eat something. You will break something.', 'Your word, or your coin. We prefer the word. It weighs more.', 'Yes. That is what a gate is.'],
        'Your name is cut here already. Well cut, too. Pass.', 'Counted. Counted again. It is right both times. Pass.', 'Then it is written that you chose this. Shields!', 'That is no shame. The stone will be here.', 'You again. The question has not changed.'),
      anvil: V('Guard', 'Welcome, welcome! There is a fee for the gate, and a smaller fee for the welcome.', ['Then you need the passing-through rate. You are in luck. It is the only one.', 'A signature is best. Coin is also best.', 'And you are in our ledger. So we all have something.'],
        'Ah, you have an account! Why did you not say? Go through. Mind the step. The step is free.', 'A pleasure. Here is your receipt. Here is the receipt for the receipt.', 'That voids the welcome. Lads, the customer is unhappy.', 'Of course. Prices may rise.', 'A returning customer!'),
      canopy: V('Warden', 'That is far enough. We heard you an hour ago. So did everything else.', ['Then you will not need to light fires, or cut wood, or stay.', 'Mostly, for you to be quieter.', 'We have been in the way for nine hundred years. We are good at it.'],
        'You have walked with us before. Go on. The path will hold still for you.', 'We do not want it. The ones who mend what travelers break will find a use for it.', 'As you wish. The trees will remember which of us drew first.', 'Good. Walk where you walked before. Those ferns have suffered enough.', 'You are no quieter.'),
      ivory: V('Officer', 'One moment, if you would be so good. There is a form.', ['How pleasant. That will be the second page.', 'Your name, your purpose, and, if it can be managed, your boots off the line.', 'I am told that happens to people. Do stand a little straighter while you say it.'],
        'But of course. Forgive me. One sees so many faces, and so few that matter.', 'Thank you. Put it in the dish, please. Not in my hand.', 'How very direct. Gentlemen, do try to keep it off the desk.', 'A graceful decision. I shall note that you were never here.', 'I kept your form. It seemed optimistic at the time.'),
      blood_iron: V('Sergeant', 'Stand where I can see you. All of you. Now say why you are here, and say it to my face.', ['I have heard that before. It was true once.', 'Coin for the road, or a name I know. I do not take stories.', 'Ha! I am. You have good eyes.'],
        'I have heard what you did. People saw it. Let them through!', 'Good. You paid, and they all saw you pay. Nobody here will say you did not.', 'At last. I have stood here since spring! Form up!', 'You looked, and you chose. That is not running. Running is faster.', 'Good. I told them you would come back.'),
      mire_born: V('Lookout', 'Oi! That\'s the edge, that is! One more step and you\'re in the fen, and then you\'re our problem!', ['That\'s what the fen says about dinner.', 'Shiny, or somebody we know. Somebody we know\'s cheaper.', 'I\'m tiny! Go round me! Only, don\'t. It\'s deep.'],
        'It\'s them! It\'s the ones! Get me gran! No, she\'s dead, get the other one!', 'Ta. I\'ll tell \'em you was generous. I\'ll tell \'em you was taller.', 'Right! You\'ll be sorry! Or I will! One of us will!', 'Smart. Nobody sings about smart, but smart gets old.', 'They\'re back! I said they\'d be back! You owe me an eel!'),
      crown: V('Sergeant', 'Hold there. Papers, or a good reason, or a very good lie.', ['So was the last lot. I\'m still missin\' a horse.', 'The toll\'d do it. It goes on the road. Some of it\'s even this road.', 'I am, yeah. Twelve hours a bloody day.'],
        'Gods\' teeth, why didn\'t you say? Lift the bar! Lift it properly!', 'Much obliged. Go on, before I have to write somethin\' down.', 'I had a feelin\' about you. Lads! Off your arses!', 'Wish they was all as easy. Mind how you go.', 'Forget somethin\'?'),
      syndicate: V('Gate clerk', 'Good day. Anything to declare? Goods, debts, intentions?', ['Through is the most expensive direction.', 'The toll. Or a name that one of our partners would be sorry to lose.', 'I am on our side of the line. You will find it is surveyed.'],
        'Ah. You are an asset. Do go through.', 'Thank you. That is entered. You now exist.', 'I see. I will put it down as a loss. We have not settled whose.', 'No charge. This time.', 'Shall we start again from "Good day"?'),
      synod: V('Warden', 'Hands where I can see them, please. Palms up. It will not hurt, unless it ought to.', ['I hope so. I write down the ones who were not.', 'To look at you, and for you to hold still. And the toll, I\'m afraid.', 'We stand between people and things. Today you are one or the other.'],
        'You are in the book, and on a good page. Go in peace.', 'Received. The lamp burned quite steadily while you paid. That is a good sign.', 'Then I was right to look twice. Wards up!', 'That is your right. I will write that you were sensible.', 'Palms, please.'),
      hearthwatch: V('Volunteer', 'Evening. You\'ll be cold. There\'s soup, and there\'s a toll, and only the one\'s my idea.', null,
        'It\'s you! Go on through, and take a bowl with you.', 'Bless you. That\'s somebody\'s roof, that is.', 'Oh, don\'t. We\'d only have to patch you up after.', 'Have the soup first, at least.', 'Soup\'s still warm.'),
      broken_banner: V('Banner rider', 'That\'s close enough. Who\'s askin\', and who d\'you bow to?', null,
        'Hells, it\'s one of ours! Shift over and let \'em by.', 'For the cause. And a bit for the cause\'s dinner.', 'Now that\'s an opinion! Mount up!', 'Best thing you could do. We never saw you, if you never saw us.', 'Still here. Still got opinions?'),
      outlaws: V('Raider', 'Border\'s closed! Well, it\'s open. Well, it\'s ours. Give us some money.', ['That\'s right, past us, and we charge for that.', 'I just said. Money. Is it me?', 'Yeah! That\'s the business!'],
        null, 'See? Easy. Civilized, that was.', 'They always want to do it the hard way. Get the stick. The big stick.', 'Tell your friends! We\'re here all week!', 'Still closed! Still open!')
    };
    const SAME = { ash_speakers: 'blood_iron', bilge_rats: 'mire_born', realm: 'crown' }, voice = h => W[h] || W[SAME[h]] || ((D.factions[h] || {}).race === 'human' ? W.crown : W.outlaws);
    const ASK = ['Good day. We are only passing through.', 'What do you need from us?', 'You are in our way.'];

    C.gateEntry = w => { const G = C.FIRST_GATES[w.gate]; if (!G) return null;
      return { scene: 'first_gate', gen: true, gate: true, map: G.map, name: 'The border gate', faction: w.holder, text: 'You force the gate.', up: w.human ? 0 : 1, foes: () => squad(w.holder), P: G.P, E: G.E }; };
    // the gate the party stands at; with none (the data checks ask), the first
    const here = st => { const w = st.world.wander; return w && w.gate && C.FIRST_GATES[w.gate] ? w : { gate: 'lamp_stairs', holder: 'anvil' }; }, at = st => C.FIRST_GATES[here(st).gate];
    const guards = (st, shown) => foesOf(st, here(st).gate, shown, C.gateEntry(here(st))).map((c, i) => i ? c : Object.assign(c, { name: voice(here(st).holder).who }));
    const place = st => C.NODES[here(st).gate].name, others = st => guards(st).map(c => face(c.id, 'p0'));
    const asks = st => { const o = ways(st); return o.length ? [{ choose: o }] : []; };
    C.SCENES.first_gate = { map: st => at(st).map, place, time: 'Morning', raw: true, cast: st => company(at(st).P, { off: true }).concat(guards(st)),
      steps: st => { const G = at(st), v = voice(here(st).holder); return [nar(G.line), ...enter(G.from, G.P), ...look('f0'), ...others(st), say('f0', v.hail),
        ...v.three ? [T(...ASK.map((label, i) => ({ label, then: [say('f0', v.three[i])] })))] : [], ...asks(st)]; } };
    C.SCENES.first_gate_again = { map: st => at(st).map, place, time: 'Morning', raw: true, cast: st => company(at(st).P).concat(guards(st)),
      steps: st => { const o = ways(st), t = voice(here(st).holder).again; return [...look('f0'), ...others(st), o.length ? { choose: o, who: 'f0', text: t } : say('f0', t)]; } };
    C.gateReply = (st, oid) => {
      const w = here(st), G = at(st), v = voice(w.holder), L = text => ({ who: 'f0', text });
      const pass = [{ walk: 'f0', to: G.aside }, ...[0, 1, 2, 3, 4, 5].map(i => ({ exit: 'p' + i, to: G.out, wait: false })), { wait: 900 }];
      if (oid === 'known') { const hask = w.gate === 'kings_mile' && st.world.flags.banner_contact; return v.known && !(hask && w.holder === 'outlaws') ? { lines: [L(v.known)], next: pass } : { lines: ['Hask\'s name opens the way. A Banner scout leads you round by a deer path.'], next: [] }; }
      if (oid === 'pay') return { lines: [L(v.pay)], next: pass };
      if (oid === 'fight') return { lines: [L(v.fight)], next: [SEAM] };
      return { lines: [L(v.turn)], next: [] };
    };
    // stopped at a border, by turning back or by losing there, the party was never in the place beyond it (travel marks it visited on setting out, and one visit to a land opens its borders)
    { const tb0 = C.turnBack; C.turnBack = function (st, from) { const w = st.world.wander, g = w && (w.gate || (w.enc && w.enc.gate)), n = w && st.world.nodes[w.to];
        if (g && n && !st.world.flags['gate_' + g] && C.NODES[w.to].type !== 'road') n.visited = false; return tb0.apply(this, arguments); }; }
    { const sf0 = C.sceneFaction; C.sceneFaction = function (st, id) { if (!/^first_gate(_again)?$/.test(id || '')) return sf0.apply(this, arguments); const w = st.world.wander, F = w && w.gate && w.holder !== 'outlaws' && D.factions[w.holder]; return F ? { text: F.name, color: F.color } : null; }; }
    return true;
  }
  if (!go()) { let n = 0; (function wait() { if (go()) return; if (++n < 800 && typeof setTimeout === 'function') setTimeout(wait, 25); })(); }
})();
