/* The relic chapter, phase 3: the Lamplighter's Road, the Vigil's first quest (design/relic_questlines.md, quest 3, "The Vigil's opener"; heralds_and_vigil.md, Round 12).
   Only for a player who has given the Vigil their word. Five meetings, some days apart, in any town or village of the human land, where the procession walks:
   received by Seraphine; an evening with the pilgrims; the lighting (a fight: keep the pillar standing); the plague village (a fight: get the lamp-bearers out);
   the voice in the night. Then the pass (phase 3b): the ambush, Vesk and what comes through him (the fight and its two scenes are relic_uhl.js), Jem's death, and the morning after.
   Averil's line about her mother at the grave is her first small sign: she is the one who will turn. Never point at it.
   How it should read: these are good people doing good, and the player ought to feel like a hero among them. What is wrong is only ever a small thing in passing
   (Maelle has not cried since; nobody is frightened near the lamp; "did we wake you"). Notes the player must never be told: who answers her, and that the light takes the grief with the hurt.
   Maelle's son is a grown man of nineteen: nothing bad may happen to a child in this game (user, 2026-12-31), and he dies at the pass.
   A lost fight is not the end of the road: the same fight is offered again in the next town (a lost pass has not happened yet: Jem is alive until it is won).
   State: st.world.vroad = { step: 0..6, last: day, lost: 'lighting' | 'bearers' | 'pass' | undefined, did: { meeting: answer }, pass: { woken, sunk } (who got up and who did not) }. */
(function () {
  function go() {
    const C = window.GAME_CAMPAIGN, S = window.GAME_SAVE, D = window.GAME_DATA;
    if (!C || !S || !D || !C.MOTH || !C.MOTH.kit || !C.STRANGER_KIT || !D.maps.pl_village_a_plains || !D.maps.pl_hamlet_a_plains || !D.maps.scn_farmyard || !D.maps.scn_chapel || !D.maps.boss_pass) return false;
    if (C.VROAD) return true;
    const { person, regard, said, otherDue, town } = C.STRANGER_KIT, { call, then, fight } = C.MOTH.kit;
    const K = C.VROAD = { gap: 2 };   // days between two meetings
    const day = st => st.world.day, R = st => st.world.vroad || { step: 0, did: {} }, mine = st => st.world.vroad || (st.world.vroad = { step: 0, did: {} });
    const sworn = st => !!C.secret(st) && C.secret(st).side === 'vigil' && !!st.world.moth && !!(st.world.moth.given || st.world.moth.kept);
    const here = st => town(st) && C.NODES[st.world.location].region === 'human' && !st.world.wander && !otherDue(st);
    const due = (step, lost) => st => sworn(st) && R(st).step === step && (lost ? R(st).lost === lost : !R(st).lost) && here(st) && day(st) - (R(st).last !== undefined ? R(st).last : C.secret(st).day) >= K.gap;
    const on = (st, step) => { const r = mine(st); r.step = step; r.last = day(st); delete r.lost; };

    person('vr_seraphine', 'Seraphine Dawnmere'); person('vr_rhys', 'Captain Rhys Haldane'); person('vr_averil', 'Averil Linden'); person('vr_maelle', 'Maelle Orrin');
    person('vr_jem', 'Jem Orrin', { primary: 'squire', sex: 'm', race: 'human' }); person('vr_hood', 'Ash Hood'); person('vr_vesk', 'The thin man');
    const P = (who, text) => ({ who: 'vr_' + who, text });
    const A = (id, label, by, lines, more, hint) => ({ id, label, by, lines, more, hint });
    function beat(id, who, X) {
      C.MOVES.push({ id, who: 'vr_' + who, at: null, stranger: true, urgent: true, small: !!X.small, trip: X.trip, setup: X.setup, lines: X.lines, options: X.answers.map(a => ({ id: a.id, label: a.label, hint: a.hint || null,
        go: st => { const r = a.more ? a.more(st) : null; mine(st).did[id] = a.id; regard(st, a.by); return said(typeof a.lines === 'function' ? a.lines(st) : a.lines, r); } })) });
    }
    const next = step => st => { on(st, step); return null; };

    // ===== the two fights =====
    D.maps.vr_square = Object.assign({}, D.maps.pl_village_a_plains, { name: 'The square', staged: true, mood: 'rgba(70,34,92,.28)' });
    D.maps.vr_lane = Object.assign({}, D.maps.pl_hamlet_a_plains, { name: 'The lane', staged: true, mood: 'rgba(8,16,62,.40)' });
    for (const k of ['vr_square', 'vr_lane']) { delete D.maps[k].place; delete D.maps[k].placeOf; delete D.maps[k].placePool; }   // not part of the towns' own draw
    const PILLAR = [9, 7], men = (primary, n) => Array.from({ length: n }, () => ({ primary, name: 'Ash Hood', sex: 'm' }));
    const bearer = (id, name, cls, at) => ({ id, name, class: cls, at, goal: [1, 15], mode: 'walk', mv: 3, hp: 1.2 });
    const FIGHTS = {
      lighting: { name: 'The Lighting', map: 'vr_square', step: 2, won: 'vr_lit', again: 'vr_square_again', enemies: () => men('warrior', 2).concat(men('rogue', 1), men('archer', 2), men('berserker', 1)),
        objective: { type: 'survive', turns: 5, label: 'Keep the lamp-pillar standing until it catches' },
        extras: { objects: [{ id: 'pillar', name: 'Lamp-pillar', kind: 'lamp', unlit: true, team: 'P', at: PILLAR, hp: 7, keep: true }], spawns: [{ from: 2, every: 2, count: 2, kinds: ['rogue', 'archer'], name: 'Ash Hood', say: 'More Ash Hoods come over the wall.' }] },
        positions: { P: [[8, 8], [9, 8], [10, 8], [7, 8], [8, 7], [10, 7], [8, 9], [10, 9]] },   // round the pillar, which the Ash Hoods make straight for
        text: 'The pillar needs time to catch. The Ash Hoods have come to see that it does not get it. If the pillar falls, the town goes without.' },
      bearers: { name: 'The Lamp-Bearers', map: 'vr_lane', step: 3, won: 'vr_bearers_in', again: 'vr_lane_again', enemies: fewer => men('warrior', fewer ? 1 : 2).concat(men('rogue', 2), men('archer', 1)),
        objective: { type: 'evacuate', need: 3, tiles: [[0, 15], [1, 15], [2, 15], [2, 14], [3, 14], [1, 13], [2, 13]], limit: 14, label: 'Bring the lamp-bearers down the lane' },
        extras: { guests: [bearer('b1', 'Lamp-bearer', 'acolyte', [9, 8]), bearer('b2', 'Lamp-bearer', 'squire', [10, 7]), bearer('b3', 'Lamp-bearer', 'acolyte', [8, 9]), bearer('b4', 'Lamp-bearer', 'squire', [11, 6])], spawns: [{ from: 3, every: 3, count: 1, kinds: ['rogue'], name: 'Ash Hood', say: 'Another Ash Hood steps out from between the houses.' }] },
        text: 'The lamp-bearers are strung out along the lane with the Ash Hoods behind them. Three of the four, at the least, must reach the chapel end of the village.' },
      pass: { name: 'The Pass', map: 'boss_pass', step: 5, won: 'vr_dusk_over', again: 'vr_pass_again', enemies: () => [{ primary: 'cleric', name: 'Vesk, the Dusk-Crier', sex: 'm', race: 'human' }], pay: 2.5,
        objective: { type: 'leader', leader: 0 }, extras: { boss: { id: 'uhl' }, objects: [] },
        text: 'Vesk has the road, and there is no other way over the mountains. The wagons are behind you, with everybody in them who cannot walk.' } };
    const copy = o => JSON.parse(JSON.stringify(o));
    const begin = (id, first, fewer) => st => { const F = FIGHTS[id]; fight(st, { name: F.name, map: F.map, enemyFaction: 'outlaws', vroad: id, small: true, objective: copy(F.objective), extras: copy(F.extras), positions: F.positions ? copy(F.positions) : null, firstStrike: first || null, enemies: F.enemies(fewer) }, F.text); if (F.pay) { const w = C.ENCOUNTERS.wander.reward; w.xp = Math.round(w.xp * F.pay); w.gold = Math.round(w.gold * F.pay); } return { fight: F.name, repeat: true }; };
    { const ae0 = C.applyEncounterResult; C.applyEncounterResult = function (st, encId, opt, res) {
        const E = C.ENCOUNTERS[encId], id = E && E.vroad, out = ae0.apply(this, arguments); if (!id || !res) return out;
        const F = FIGHTS[id], r = mine(st); if (st.world.wander && st.world.wander.enc && st.world.wander.enc.vroad) st.world.wander = null;
        if (r.step !== F.step) return out;
        if (res.won) { on(st, F.step + 1); if (id === 'pass') { const b = window.BOSS && window.BOSS.state(); r.pass = { woken: b && b.woken || 0, sunk: b && b.sunk || 0 }; } regard(st, { vigil: 10, heralds: -5 }); call(st, F.won); } else { r.lost = id; r.last = day(st); const m = st.world.moves; if (m) delete m.fired[F.again]; }
        return out; }; }

    // ===== 1. received =====
    beat('vr_received', 'seraphine', { trip: due(0),
      setup: 'Averil comes for you herself, in a clean collar, and takes you to a chapel that has been swept twice today. A woman is on her knees there scrubbing the last of the soot off the step. It takes you a moment to notice the old brass lamp on the floor beside her.',
      lines: [P('seraphine', 'You must forgive the state of my hands. I have never learned to sit still and be waited on. I am Seraphine Dawnmere. Averil tells me that you are someone who stops.'),
        P('seraphine', 'I was the lamplighter\'s daughter at Harrowmere. I was out on the last round with this lamp when the town burned. By morning there was no town, and nobody in it, and the lamp had not gone out. I was four days in the ash with it. I promised it that no other town would burn like mine while I could stand.'),
        P('seraphine', 'That is the whole of the Vigil. Everything else is only walking.'),
        P('rhys', 'Rhys Haldane. I keep the walking in order. There are relics lying about the world, yours was one, and the Heralds want every one of them. We mean to get there first. Until then we go from town to town, and wherever there is sickness she lights the lamp. I would be glad to have you in the guard.')],
      answers: [A('never', 'No town should burn like that again.', { vigil: 6 }, [P('seraphine', 'No. Thank you.'), 'She takes your hand in both of hers. They are rough, and very warm, and for a moment you cannot think of one thing in the world to be afraid of.'], next(1)),
        A('what', 'What was it that burned Harrowmere?', { vigil: 3 }, [P('seraphine', 'I do not know. I have been asking for thirty years. Something came up out of the ground in the night, and it was angry. The next time, I intend to be standing in its way.')], next(1)),
        A('where', 'Where do you want me?', { vigil: 5 }, [P('rhys', 'At the front, where people can see you. It does them good to know there is somebody between them and the road.'), 'There is a place laid for you at the table already. Somebody has found out what you like to eat.'], next(1))] });

    // ===== 2. the road of miracles =====
    beat('vr_miracles', 'maelle', { trip: due(1),
      setup: 'The procession has stopped for the night in a farmyard outside the town. People have brought their sick out to it on doors, and in barrows, and on one good feather bed.',
      lines: [P('maelle', 'You\'re the new one. Sit. Nobody walks for her on an empty belly, not while I\'ve a ladle. I\'m Maelle Orrin, and that long streak of nothin\' with the lantern is me son. He\'s nineteen and he thinks he\'s a soldier.'),
        P('jem', 'I carried the oil all the way from Stonebridge, Ma. Captain says another month and I can swear in.'),
        'Seraphine comes out with the lamp, and the talking stops. She does not say anything holy. She asks an old smith what his name is, and how long he has been blind. Then she holds the light up to his face, and waits.',
        'He looks at the lamp. Then he looks past it, at his wife, and tells her that she has got old. She hits him with her apron. They are both crying, and then the whole yard is cheering.'],
      answers: [A('carry', 'Help carry the next one in.', { vigil: 8 }, ['You carry people until the moon is over the barn. You lose count of them. Every one of them walks home.', P('jem', 'See? That\'s it, that\'s the whole thing. That\'s why I come.')], next(2)),
        A('jem', 'Ask Jem why he walks with her.', { vigil: 5 }, [P('jem', 'Me da. He had the lung-rot, winter before last. We buried him, and she come through with the lamp a week after. One week.'), P('jem', 'So I carry the oil. I reckon if I walk fast enough, we\'ll be in time for somebody else\'s.')], next(2)),
        A('maelle', 'Sit with Maelle and eat.', { vigil: 4, keepers: 1 }, [P('maelle', 'I cried a year for me husband. I were no use to nobody, least of all the lad. Then I stood in that light, and I slept right through. I ain\'t cried since.'), 'She says it the way another woman might tell you that the roof had been mended. Then she fills your bowl again.'], next(2))] });

    // ===== 3. the lighting =====
    beat('vr_lighting', 'seraphine', { trip: due(2),
      setup: 'The whole town has come out to see the lamp lit. They have raised a stone pillar for it in the square, and Jem Orrin has been polishing the brass on it since noon.',
      lines: [P('seraphine', 'It wants a little while to catch. Once it does, there will be no fever in this town all winter. Will you keep the square for me until then?'),
        P('rhys', 'Ash Hoods in the north lane, and hired men behind them. I can hold the lanes. Whatever gets past me is yours.'),
        P('hood', 'Go home, the lot of you! You\'re going to die anyway, same as everyone. Break it, lads. Then break her hands, so she can\'t light another.')],
      answers: [A('stand', 'Stand at the pillar.', { vigil: 3 }, ['The crowd goes back against the houses. Nobody leaves. Somebody begins to sing, not very well, and then a good many of them do.'], begin('lighting', 'P'), 'A fight. You will be ready for them.'),
        A('people', 'Get the townsfolk indoors first.', { vigil: 9 }, ['You get them in, all of them, down to the man who went back for his hat. By the time the last door shuts the Ash Hoods are in the square.'], begin('lighting', 'E'), 'A fight. They will be on you before you are ready.')] });
    beat('vr_square_again', 'rhys', { small: true, trip: due(2, 'lighting'), setup: 'There is a new pillar in the square. It has been put together out of two old ones, and the brass on it is dented.',
      lines: [P('rhys', 'They broke the last one, and they think that they have finished it. She was up before I was, looking for stone.'), P('rhys', 'They will come again. So will she. I have given up arguing about it. Are you fit to stand?')],
      answers: [A('stand', 'Stand at the pillar.', { vigil: 3 }, [P('rhys', 'Good. So am I, more or less.')], begin('lighting'), 'A fight.'), A('wait', 'Not today.', null, [P('rhys', 'Then rest. We will light it when you can stand beside it.')], st => { mine(st).last = day(st); return { repeat: true }; })] });
    beat('vr_lit', 'rhys', { small: true, trip: () => false, setup: 'The lamp catches.',
      lines: ['The light goes up the pillar and out over the roofs. People come out of their doors in their nightshirts to stand in it. An old woman who came on two sticks has put them both down somewhere, and cannot think where.',
        P('jem', 'Did you see? I held the ladder! They was all round me, and I never let go of the ladder!'), P('rhys', 'I have stood in a good many squares after a fight. I do not often see them dancing.')],
      answers: [A('jem', 'You did well, Jem.', { vigil: 4 }, ['He goes red to the ears. His mother has to be told all of it, twice, with the ladder in.']), A('hurt', 'Is anybody hurt?', { vigil: 4 }, [P('rhys', 'Ours? Bruises. Theirs are worse, and she is seeing to them now. I did ask her not to.'), 'She is kneeling in the road with an Ash Hood\'s head in her lap, holding the lamp over him. He looks about as old as Jem. He is asking her where he is.'])] });

    // ===== 4. the plague village =====
    beat('vr_plague', 'averil', { trip: due(3),
      setup: 'There was a plague in this village yesterday. Tonight there is not. People who had been laid out in the barn are sitting on their own doorsteps, eating, and the lamp-bearers are going from house to house among them.',
      lines: ['Long after dark you hear a voice in the lane. It is a pleasant voice, and in no hurry. A thin man is walking along the houses, stopping at every door, as if he had something to sell.',
        P('vesk', 'It comes back, you know. It always does. You had said your goodbyes, and now she has sent you round to do it all again. I only thought that somebody ought to be honest with you.'),
        'Behind him the doorsteps have gone quiet. A woman has put down her spoon. She is looking at her husband as if he were already in the ground. The thin man watches her do it, and he smiles.',
        P('averil', 'Do not listen to him! The lamp-bearers are all out there in the lane, and they have nothing in their hands but lamps. We must bring them in. Please!'),
        P('vesk', 'And there goes the hope of the world, carrying its little lights. Put them out. Slowly, if you can. People ought to see it.')],
      answers: [A('fetch', 'Go and get them.', { vigil: 5 }, ['You are already running.'], begin('bearers', 'P'), 'A fight. You will be there first.'),
        A('speak', 'Speak to the people on the doorsteps.', { vigil: 9 }, ['You tell them about a blind smith, and his wife, and the apron. Somebody laughs. It is not much of a laugh, but it is a good sound to hear in that lane.', 'A man gets up and takes his pitchfork down off the wall. Then his neighbor does.'], begin('bearers', 'E', true), 'A fight. The village will deal with one of them, and the rest will strike first.')] });
    beat('vr_lane_again', 'averil', { small: true, trip: due(3, 'bearers'), setup: 'Another village, and another fever gone out of it. Averil has not slept since the last one.',
      lines: [P('averil', 'We lost some of them, in that lane. The others have gone out again tonight with their lamps, every one. I did not ask it of them. I could not have stopped them.'), P('averil', 'He is here. I heard him. Will you come?')],
      answers: [A('fetch', 'Go and get them.', { vigil: 3 }, ['She has your coat ready.'], begin('bearers'), 'A fight.'), A('wait', 'Not tonight.', null, [P('averil', 'Then I shall ring the chapel bell, and call them in early. Rest. We will need you.')], st => { mine(st).last = day(st); return { repeat: true }; })] });
    beat('vr_bearers_in', 'averil', { small: true, trip: () => false, setup: 'The lamps come down the lane and in at the chapel door, one behind another.',
      lines: [P('averil', 'You brought them in. Oh, well done. Well done!'), P('rhys', 'That was Vesk. The Dusk-Crier, his own people call him. I have followed him through six towns, and he has never once raised his voice.'),
        P('rhys', 'There is nobody in the last two houses. They were not taken. They were well, they had their suppers in front of them, and they got up and walked off into the dark after him.')],
      answers: [A('find', 'We will find him.', { vigil: 5 }, [P('rhys', 'Yes. I should very much like to be there when he runs out of road.')]), A('why', 'Why would anybody go with him?', { vigil: 3 }, [P('rhys', 'Because he tells them they may stop trying. There are nights when I can see what they hear in it.'), P('rhys', 'Then some fool hands me a bowl of soup, and it passes. Go and get yours.')])] });

    // ===== 5. the voice =====
    const PASS = 'In the morning the Captain has a map out on the chapel step. The next lighting is on the far side of the mountains, and there is only the one road through.';
    beat('vr_voice', 'seraphine', { trip: due(4),
      setup: 'You wake before dawn, and there is a light under the chapel door. Seraphine is alone in there. She is talking, quite cheerfully, the way people do across a breakfast table.',
      lines: [P('seraphine', 'No, they are tired, poor things. I shall let them sleep a little longer. Yes. Yes, I know. I do know.'),
        'She stops, as you do when it is somebody else\'s turn. There is nobody else. The lamp burns up a little higher. You would not call it a voice. It is more like the sun on the back of your neck, and it seems to be pleased with you.',
        P('seraphine', 'Oh, there you are. Did we wake you?')],
      answers: [A('who', 'Who were you talking to?', { vigil: 2, keepers: 2 }, [P('seraphine', 'An old friend. It kept me company in the ash. I suppose I never lost the habit of answering.'), 'She says it so easily that you are back in your blankets before you notice that it was not a joke.', PASS], next(5)),
        A('water', 'I only came for some water.', { vigil: 4 }, ['She pours it out for you herself, and puts her own shawl round you. You sleep like a stone until somebody shakes you.', PASS], next(5)),
        A('me', 'What does it say about me?', { vigil: 5 }, [P('seraphine', 'That you carry a great deal. And that you need not.'), 'It is a kind thing to say. You think about it for the rest of the night, and you cannot find what it is that bothers you.', PASS], next(5))] });

    // ===== 6. the pass =====
    beat('vr_pass', 'vesk', { trip: due(5),
      setup: 'On the third day the road goes up between two walls of rock, and the wagons have to take it one at a time. The sun is behind the ridge already.',
      lines: [P('jem', 'Captain says I\'m to swear in, soon as we\'re down the other side. Tomorrow! Ma\'s made me a yellow scarf for it. I ain\'t meant to know.'),
        P('seraphine', 'You shall stand beside me for it, Jem. I would like to have somebody there who is not too solemn.'),
        'At the front, a man puts up his hand, and the wagons stop. There is somebody sitting in the middle of the road with his hat in his lap, as if he were waiting for a coach.',
        P('vesk', 'Good evening. I had rather hoped that you would be late. One does get tired, going up. And there is only ever another hill behind it.'),
        P('rhys', 'Ash Hoods on both walls. He has chosen his ground well, damn him. Averil, get the sick down behind the wagons. I have the rear.'),
        P('vesk', 'You might simply sit down, you know. All of you. Nobody would think any the less of you.')],
      answers: [A('clear', 'Get out of the road.', { vigil: 4 }, [P('vesk', 'No. I did not think that you would. It is always the ones with the best boots.'), 'Behind you Jem Orrin has armed himself with a tent pole. His mother takes hold of him by the collar, and puts him behind a wagon.'], begin('pass'), 'A fight, and a long one.'),
        A('jem', 'Stay by the wagons, Jem.', { vigil: 6 }, [P('jem', 'I ain\'t a baby.'), 'He goes, though. On the way he looks back at the lamp, twice, to see that it is all right.'], begin('pass'), 'A fight, and a long one.'),
        A('why', 'What do you get out of this?', { vigil: 3 }, [P('vesk', 'I? I like the moment when they stop. You can see it in the face. It is really very peaceful. I expect that I shall see it in yours.')], begin('pass'), 'A fight, and a long one.')] });
    beat('vr_pass_again', 'rhys', { small: true, trip: due(5, 'pass'), setup: 'The procession is camped where the road begins to climb. Nobody has felt like lighting a fire.',
      lines: [P('rhys', 'He has the pass, and he knows that we must come back to it. He wished us a good night when we carried you down. I could have borne it better if he had laughed.'), P('rhys', 'I mean to go up again at dusk. Are you fit?')],
      answers: [A('stand', 'We go at dusk.', { vigil: 3 }, [P('rhys', 'Good. Then let us spoil his evening.')], begin('pass'), 'A fight, and a long one.'), A('wait', 'Not yet.', null, [P('rhys', 'Then not yet. The mountain is not going anywhere, and nor, I am afraid, is he.')], st => { mine(st).last = day(st); return { repeat: true }; })] });
    const lostSome = st => (R(st).pass || {}).sunk ? ['There are some who do not sit up. Averil goes from one to the next with a blanket, until she has run out of blankets.'] : [];
    const grave = st => { then(st, 'vr_grave'); return null; };
    beat('vr_dusk_over', 'maelle', { trip: () => false,
      setup: 'It goes down the way the sun does. Nobody could say at what moment it was gone. Then there are stars over the pass, a great many of them.',
      lines: ['The road shakes. A long way down, something very large turns over in its sleep. It does not wake.',
        'A light comes up between the wagons. Seraphine has the lamp in her hands, and it is burning higher than you have ever seen it. All along the road people are sitting up, and asking each other what they are doing there.',
        P('seraphine', 'It came back. I thought that I had lost it, and it came back to me. Look! Is everybody here? Is everybody well?'),
        P('maelle', 'Jem? Jem, love. It\'s over. You can get up now.'),
        'Nobody says anything. Maelle sits down in the road and takes his head into her lap. She has the yellow scarf inside her coat. She puts it round his neck, and takes some time over the knot, to get it straight.',
        P('rhys', 'Vesk is alive. He is over there against the wall, and there is nobody at home behind his eyes. I have wanted this for six towns. Now I find that I do not know what to do with it. What do you say?')],
      answers: [A('bring', 'Take him down alive.', { vigil: 4, keepers: 2 }, st => [P('rhys', 'Then he walks in front, where I can see him.'), 'Somebody puts a blanket round Vesk. It is Averil. He does not seem to know what it is for.'].concat(lostSome(st)), grave),
        A('captain', 'He is yours, Captain.', { vigil: 4 }, st => ['Haldane goes over to the wall, and stands there for some time. When he comes back he has not drawn his sword.', P('rhys', 'It would be like hitting a coat. Somebody find me a rope.')].concat(lostSome(st)), grave),
        A('leave', 'Leave him to the mountain.', { heralds: -3 }, st => [P('rhys', 'Very well.'), 'In the morning there is nobody sitting against the wall. There is one set of footprints, and they go up.'].concat(lostSome(st)), grave)] });

    // ===== 7. the morning after =====
    beat('vr_grave', 'seraphine', { trip: () => false,
      setup: 'They bury Jem Orrin in the morning, where the road starts down, and you can see the whole of the plain from it.',
      lines: [P('rhys', 'Jem Orrin. Watcher of the Vigil. I swore him in an hour ago, and if anybody wishes to tell me that it does not count, they may come and do it now.'),
        P('seraphine', 'He carried the oil all the way from Stonebridge, and he never once let the lamp go dry. Maelle, my dear. Come here to me. Come and stand in it.'),
        'She lifts the lamp. You can feel it from where you are, warm on your face, like being told that it was all a mistake. Maelle stands in the middle of it and looks at the new earth.',
        'She makes a small sound. You take it for a sob. Then she makes it again, and it is not a sob. Maelle Orrin is laughing.',
        P('maelle', 'Oh, don\'t. Oh, I can\'t... He\'s got his good boots on! Down there! He\'ll be that cross!'),
        P('seraphine', 'There. There, you see? It does not hurt her at all.')],
      answers: [A('hold', 'Hold on to Maelle.', { vigil: 3, keepers: 3 }, ['She shakes against you with it, and it goes on for a long time. Her hands have got hold of your sleeves. They are not laughing.', P('maelle', 'I want to stop, love. How do I stop?'), 'By noon the procession is on the road again, and they are singing. The best voice in it is Maelle\'s.']),
        A('cry', 'She ought to be able to cry.', { keepers: 5, vigil: -2 }, [P('seraphine', 'Why?'), 'She is not angry. She would really like to know. You look round for somebody to answer her.', P('averil', 'My mother sings in the mornings.'), 'She says it to nobody, and goes to see to the horses. By noon the procession is on the road again, and the best voice in it is Maelle\'s.']),
        A('mercy', 'At least it does not hurt.', { vigil: 5 }, [P('seraphine', 'No. That is all that I have ever wanted, for anybody.'), 'Captain Haldane puts his hat back on. He watches Maelle for a little longer than he needs to. By noon the procession is on the road again, and the best voice in it is hers.'])] });

    // ===== where the player stands: a line for the Journal card (silver_moth.js, C.mothCard) =====
    C.secretNext = function (st) {
      if (!C.secret(st) || C.secret(st).side !== 'vigil') return null; const r = R(st), land = C.landName('human');
      return r.lost === 'pass' ? 'Vesk still holds the pass. The procession is camped below it, and the Captain means to try again. Look for it in any town or village of the ' + land + '.'
        : r.lost ? 'The Ash Hoods had the better of it. The procession has gone on, and means to try again. Look for it in any town or village of the ' + land + '.'
        : [ 'Averil will take you to the one who carries the lamp. Look for her in any town or village of the ' + land + '.', 'You have a place in the procession\'s guard. Look for it in any town or village of the ' + land + '.',
          'They mean to light the lamp in the next town. Look for the procession in the ' + land + '.', 'There is plague in the villages, and the lamp-bearers are out among it. Look for them in the ' + land + '.',
          'The sick are well, and Vesk is still out there. The procession is resting. Look for it in any town or village of the ' + land + '.', 'The procession is making for the mountains, and there is only the one road through. Look for it in any town or village of the ' + land + '.',
          'The procession is over the mountains. Jem Orrin is buried where the road starts down. Captain Haldane will send word when there is work for you.' ][Math.min(6, r.step)];
    };

    // ===== the staging =====
    const party = (a, b, c, off) => [a, b, c].map((at, i) => Object.assign({ party: i, at }, off ? { off: true } : {})), look = (to, ...ids) => (ids.length ? ids : ['p0', 'p1', 'p2']).map(f => ({ face: f, to }));
    const cast = (id, name, primary, at, face, more) => Object.assign({ id, name, primary, sex: 'm', race: 'human', team: 'E', at, face }, more || {}), F = { sex: 'f' }, OFF = { off: true };
    const sera = (at, face, more) => cast('vr_seraphine', 'Seraphine Dawnmere', 'cleric', at, face, Object.assign({ sex: 'f' }, more)), rhys = (at, face, more) => cast('vr_rhys', 'Captain Rhys Haldane', 'paladin', at, face, more);
    const averil = (at, face, more) => cast('vr_averil', 'Averil Linden', 'archer', at, face, Object.assign({ sex: 'f' }, more)), jem = (at, face, more) => cast('vr_jem', 'Jem Orrin', 'squire', at, face, more);
    const pillar = { id: 'pillar', name: 'Lamp-pillar', primary: 'prop_object', team: 'P', at: PILLAR, obj: 'lamp', unlit: true };
    Object.entries({
      vr_received: { map: 'scn_chapel', place: 'A chapel', time: 'Evening', cast: party([5, 9], [4, 11], [6, 11]).concat([sera([5, 6], 'up'), rhys([8, 5], 'left'), averil([3, 8], 'up')]),
        steps: () => [...look('vr_seraphine'), { setup: true }, { face: 'vr_seraphine', to: 'p0' }, { face: 'vr_averil', to: 'vr_seraphine' }, { line: 0 }, { line: 1 }, { line: 2 }, { walk: 'vr_rhys', to: [6, 6] }, { face: 'vr_rhys', to: 'p0' }, ...look('vr_rhys'), { ask: 3 }] },
      vr_miracles: { map: 'scn_farmyard', place: 'A farmyard', time: 'Dusk', zoom: 2.2, talkZoom: 3.2,
        cast: party([6, 9], [5, 9], [7, 9]).concat([cast('vr_maelle', 'Maelle Orrin', 'acolyte', [8, 7], 'down', F), jem([9, 7], 'left'), sera([12, 2], 'down', OFF), cast('smith', 'Old smith', 'warrior', [8, 4], 'right'), cast('wife', 'His wife', 'acolyte', [7, 4], 'right', F), cast('x1', 'Pilgrim', 'scout', [11, 4], 'left', F), cast('x2', 'Pilgrim', 'squire', [5, 6], 'right'), cast('x3', 'Vigil Watcher', 'archer', [11, 6], 'left')]),
        steps: () => [{ setup: true }, ...look('vr_maelle'), { face: 'vr_maelle', to: 'p0' }, { line: 0 }, { face: 'vr_jem', to: 'vr_maelle' }, { line: 1 }, { enter: 'vr_seraphine', from: [12, 2], at: [9, 4] }, { face: 'vr_seraphine', to: 'smith' }, ...look('vr_seraphine', 'p0', 'p1', 'p2', 'vr_maelle', 'vr_jem', 'x1', 'x2', 'x3'), { line: 2 }, { face: 'smith', to: 'wife' }, { emote: 'wife', mark: '!' }, { ask: 3 }] },
      vr_lighting: { map: 'scn_old_town', place: 'The square', time: 'Dusk', zoom: 2.4, talkZoom: 3.2,
        cast: party([6, 9], [5, 9], [6, 10]).concat([Object.assign({}, pillar, { at: [7, 8] }), sera([8, 8], 'left'), rhys([9, 6], 'up', OFF), jem([6, 8], 'right'), cast('vr_hood', 'Ash Hood', 'warrior', [13, 9], 'left', OFF), cast('h2', 'Ash Hood', 'rogue', [13, 8], 'left', OFF), cast('h3', 'Ash Hood', 'berserker', [13, 10], 'left', OFF), cast('x1', 'Townswoman', 'scout', [5, 7], 'right', F), cast('x2', 'Townsman', 'squire', [3, 9], 'right'), cast('x3', 'Townsman', 'acolyte', [6, 6], 'down')]),
        steps: () => [...look('vr_seraphine'), { setup: true }, { face: 'vr_seraphine', to: 'p0' }, { line: 0 }, { enter: 'vr_rhys', from: [9, 6], at: [8, 9] }, { face: 'vr_rhys', to: 'p0' }, ...look('vr_rhys'), { line: 1 }, { enter: 'h2', from: [13, 8], at: [11, 8], wait: false }, { enter: 'h3', from: [13, 10], at: [11, 10], wait: false }, { enter: 'vr_hood', from: [13, 9], at: [10, 9] }, { emote: 'vr_jem', mark: '!' }, ...look('vr_hood', 'p0', 'p1', 'p2', 'vr_rhys', 'vr_seraphine', 'vr_jem', 'x1', 'x2', 'x3'), { ask: 2 }] },
      vr_plague: { map: 'scn_crossroads', place: 'A village up the road', time: 'Night', zoom: 2.4, talkZoom: 3.2,
        cast: party([2, 6], [1, 6], [1, 5]).concat([averil([0, 6], 'right', OFF), cast('vr_vesk', 'The thin man', 'rogue', [10, 5], 'left', OFF), cast('b1', 'Vigil Watcher', 'archer', [3, 4], 'right', F), cast('b2', 'Vigil Watcher', 'archer', [4, 6], 'right'), cast('w', 'Village woman', 'acolyte', [5, 4], 'right', F), cast('h', 'Her husband', 'squire', [4, 4], 'right'), cast('h1', 'Ash Hood', 'warrior', [11, 5], 'left', OFF), cast('h2', 'Ash Hood', 'rogue', [11, 6], 'left', OFF)]),
        steps: () => [{ setup: true }, { enter: 'vr_vesk', from: [10, 5], at: [7, 4] }, ...look('vr_vesk'), { line: 0 }, { face: 'vr_vesk', to: 'w' }, { face: 'w', to: 'vr_vesk' }, { line: 1 }, { face: 'w', to: 'h' }, { focus: 'w', ms: 600 }, { line: 2 }, { enter: 'vr_averil', from: [0, 6], at: [3, 6] }, { face: 'vr_averil', to: 'p0' }, ...look('vr_averil'), { line: 3 }, { enter: 'h1', from: [11, 5], at: [8, 5], wait: false }, { enter: 'h2', from: [11, 6], at: [9, 5] }, ...look('vr_vesk', 'p0', 'p1', 'p2', 'vr_averil', 'b1', 'b2'), { face: 'vr_vesk', to: 'p0' }, { ask: 4 }] },
      vr_voice: { map: 'scn_chapel', place: 'A chapel', time: 'Before dawn', cast: [{ party: 0, at: [5, 11] }, sera([5, 4], 'up')],
        steps: () => [{ setup: true }, { walk: 'p0', to: [5, 8] }, { face: 'p0', to: 'vr_seraphine' }, { line: 0 }, { wait: 500 }, { line: 1 }, { face: 'vr_seraphine', to: 'p0' }, { ask: 2 }] },
      vr_pass: { map: 'boss_pass', place: 'The pass', time: 'Dusk', zoom: 2, talkZoom: 3,
        cast: party([6, 9], [5, 10], [7, 10]).concat([sera([7, 11], 'up'), jem([6, 11], 'up'), cast('vr_maelle', 'Maelle Orrin', 'acolyte', [8, 11], 'left', F), rhys([5, 8], 'up'), averil([4, 11], 'up'), cast('vr_vesk', 'The thin man', 'rogue', [6, 5], 'down'), cast('h1', 'Ash Hood', 'warrior', [4, 3], 'down', OFF), cast('h2', 'Ash Hood', 'rogue', [8, 3], 'down', OFF), cast('x1', 'Pilgrim', 'scout', [4, 13], 'up', F), cast('x2', 'Pilgrim', 'squire', [8, 13], 'up')]),
        steps: () => [{ setup: true }, { face: 'vr_jem', to: 'p0' }, ...look('vr_jem'), { line: 0 }, { face: 'vr_seraphine', to: 'vr_jem' }, { line: 1 }, ...look('vr_vesk', 'p0', 'p1', 'p2', 'vr_jem', 'vr_seraphine', 'vr_maelle'), { focus: 'vr_vesk', ms: 700 }, { line: 2 }, { line: 3 }, { enter: 'h1', from: [4, 2], at: [5, 4], wait: false }, { enter: 'h2', from: [8, 2], at: [8, 4] }, { face: 'vr_rhys', to: 'vr_averil' }, { line: 4 }, { face: 'vr_rhys', to: 'vr_vesk' }, { ask: 5 }] },
      vr_dusk_over: { map: 'boss_pass_night', place: 'The pass', time: 'Night', zoom: 2, talkZoom: 3,
        cast: party([6, 8], [5, 9], [7, 7]).concat([sera([6, 11], 'up', OFF), jem([8, 9], 'down', { pose: 'lie' }), cast('vr_maelle', 'Maelle Orrin', 'acolyte', [8, 12], 'up', F), rhys([4, 7], 'up'), averil([4, 10], 'right'), cast('vr_vesk', 'The thin man', 'rogue', [2, 5], 'right'), cast('x1', 'Pilgrim', 'scout', [3, 9], 'right', F), cast('x2', 'Pilgrim', 'squire', [10, 9], 'left')]),
        steps: () => [{ setup: true }, { line: 0 }, { enter: 'vr_seraphine', from: [6, 12], at: [6, 10] }, ...look('vr_seraphine', 'p0', 'p1', 'p2', 'vr_rhys', 'vr_averil', 'x1', 'x2'), { line: 1 }, { line: 2 }, { walk: 'vr_maelle', to: [8, 10] }, { face: 'vr_maelle', to: 'vr_jem' }, { line: 3 }, ...look('vr_jem', 'p0', 'p1', 'p2', 'vr_seraphine', 'vr_averil'), { focus: 'vr_jem', ms: 700 }, { line: 4 }, { walk: 'vr_rhys', to: [5, 7] }, { face: 'vr_rhys', to: 'p0' }, ...look('vr_rhys'), { ask: 5 }] },
      vr_grave: { map: 'boss_pass_day', place: 'The far side of the pass', time: 'Morning', zoom: 2.2, talkZoom: 3.2,
        cast: party([6, 8], [5, 9], [6, 9]).concat([rhys([7, 5], 'down'), sera([9, 6], 'left'), cast('vr_maelle', 'Maelle Orrin', 'acolyte', [9, 8], 'up', F), averil([4, 7], 'right'), cast('x1', 'Pilgrim', 'scout', [5, 5], 'right', F), cast('x2', 'Pilgrim', 'squire', [4, 5], 'right'), cast('x3', 'Vigil Watcher', 'archer', [10, 9], 'left')]),
        steps: () => [{ setup: true }, ...look('vr_rhys', 'p0', 'p1', 'p2', 'vr_averil', 'x1', 'x2'), { line: 0 }, { face: 'vr_seraphine', to: 'vr_maelle' }, ...look('vr_seraphine'), { line: 1 }, { walk: 'vr_maelle', to: [8, 7] }, { face: 'vr_maelle', to: 'vr_seraphine' }, { line: 2 }, ...look('vr_maelle', 'p0', 'p1', 'p2', 'vr_rhys', 'vr_averil'), { focus: 'vr_maelle', ms: 700 }, { line: 3 }, { emote: 'vr_maelle', mark: '!' }, { line: 4 }, { face: 'vr_seraphine', to: 'p0' }, { ask: 5 }] }
    }).forEach(([id, sc]) => { C.SCENES[id] = Object.assign({ move: true }, sc); });

    C.validateVroad = function () {
      const p = [];
      C.MOVES.filter(m => /^vr_/.test(m.id)).forEach(m => { if (!!m.small === !!C.SCENES[m.id]) p.push(m.id + ': small talk or acted scene, one of the two'); m.lines.forEach(l => { if (l.who && !C.SPEAKERS[l.who]) p.push(m.id + ': who is ' + l.who); });
        const t = [m.setup].concat(m.lines.map(l => l.text || l), m.options.map(o => o.label + ' ' + (o.hint || ''))).join(' '); if (/\b(angels?|demons?|calamity|possess\w*|ancients?|gr[ae]y|colour)\b/i.test(t)) p.push(m.id + ': says too much'); });
      Object.entries(FIGHTS).forEach(([id, f]) => { const m = D.maps[f.map], shut = new Set((m.rocks || []).concat(m.voids || []).map(String)); const at = (f.extras.objects || []).concat(f.extras.guests || []).map(o => o.at).concat(f.objective.tiles || [], (f.positions || {}).P || []);
        at.forEach(t => { if (shut.has(String(t)) || !m.heights[t[1]] || m.heights[t[1]][t[0]] === undefined) p.push(id + ': nothing can stand at ' + t); }); });
      return p;
    };
    return true;
  }
  if (!go()) { let n = 0; (function wait() { if (go()) return; if (++n < 600 && typeof setTimeout === 'function') setTimeout(wait, 25); })(); }
})();
