/* The relic chapter: the Sleeping Seed, the Vigil's third quest (design/sleeping_seed_quest.md), part A: the lead, the green valley, supper, the gate, the edge, and what Bess knows.
   It opens some days after Captain Haldane's handshake (st.world.hollow.step 11). Everything after the lead happens in the Hollow Vale itself, one thing straight after another.
   The valley is fed by everywhere else: the seed in Bess's locket draws it in, and the dead land round it grows. Thatchley, where Averil comes from, is next.
   The choice at the end (plan) has no kind answer, and nobody in it may say that one is right. Averil is the one who will turn: give her reasons, never point at them.
   Nothing bad happens to a child: the cost is told in farms, in empty houses and in old people.
   State: st.world.vale = { step: 1 lead heard, 2 arrived, 3 the gate held, 4 the edge seen, 5 Bess answered (part B: the threshing yard), soldiers: 'in' | 'fed' | 'left', plan: 'now' | 'spring' | 'share', lost, last, did } */
(function () {
  function go() {
    const C = window.GAME_CAMPAIGN, S = window.GAME_SAVE, D = window.GAME_DATA;
    if (!C || !S || !D || !C.HOLLOW || !C.MOTH || !C.STRANGER_KIT || !C.reveal || !C.NODES.pilgrims_stair || !C.EDGES || !D.maps.scn_long_table || !D.maps.scn_cellar) return false;
    if (C.VALE) return true;
    const { person, regard, said, otherDue, town } = C.STRANGER_KIT, { call, then, fight } = C.MOTH.kit, AT = 'hollow_vale';
    const K = C.VALE = { at: AT, gap: 3 };   // days between the handshake and the lead
    const day = st => st.world.day, V = st => st.world.vale || { step: 0, did: {} }, mine = st => st.world.vale || (st.world.vale = { step: 0, did: {} });
    const sworn = st => !!C.secret(st) && C.secret(st).side === 'vigil';

    // ===== the place: hidden until the lead, no one's, up beyond the Hungry Mile =====
    { const par = C.NODES.pilgrims_stair; C.NODES[AT] = { name: 'The Hollow Vale', region: 'human', area: par.area, type: 'poi', pos: [0.5745, 0.3175], desc: 'A farming valley with a wall across its mouth. They say that its granary has never been empty.', hidden: true, owner: 'neutral', links: { pilgrims_stair: 1 } };
      par.links[AT] = 1; C.EDGES.push(['pilgrims_stair', AT, 1]); const rs0 = C.rumourSkip; C.rumourSkip = function (st, id) { return id === AT || rs0.apply(this, arguments); }; }

    person('hv_rhys', 'Captain Rhys Haldane'); person('hv_averil', 'Averil Linden');
    person('hv_bess', 'Elder Bess Pennick', { primary: 'acolyte', sex: 'f', race: 'human' }); person('hv_tolly', 'Tolly Sill', { primary: 'squire', sex: 'm', race: 'human' }); person('hv_orla', 'Orla Morrow', { primary: 'warrior', sex: 'f', race: 'human' });
    const P = (who, text) => ({ who: 'hv_' + who, text }), A = (id, label, by, lines, more, hint) => ({ id, label, by, lines, more, hint });
    function beat(id, who, X) {
      C.MOVES.push({ id, who: 'hv_' + who, at: X.at === undefined ? AT : X.at, stranger: true, urgent: true, small: !!X.small, trip: X.trip, setup: X.setup, lines: X.lines, view: X.view, options: X.answers.map(a => ({ id: a.id, label: a.label, hint: a.hint || null,
        go: st => { const r = a.more ? a.more(st) : null; mine(st).did[id] = a.id; regard(st, a.by); return said(a.lines, r); } })) });
    }
    const due = (step, lost) => st => sworn(st) && V(st).step === step && (lost ? V(st).lost === lost : !V(st).lost) && !st.world.wander, after = (step, id) => st => due(step)(st) && !!V(st).did[id];
    const on = (step, id) => st => { const v = mine(st); v.step = step; v.last = day(st); if (id) then(st, id); return null; }, next = id => st => { then(st, id); return null; };

    // ===== the two grounds =====
    (function () {
      const H = 14, W = 13, flat = f => Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => f(x, y))), keys = p => Object.keys(p).map(k => k.split(',').map(Number));
      const gate = {}, put = (o, k, ...at) => at.forEach(([x, y]) => { o[x + ',' + y] = k; }), wall = []; for (let x = 0; x < W; x++) if (x !== 6 && x !== 7) wall.push([x, 2]);
      put(gate, 'H', [2, 0], [10, 0], [12, 1]); put(gate, 't', [0, 0], [12, 0], [0, 1]); put(gate, 'c', [1, 5], [10, 6], [3, 9]); put(gate, 'd', [0, 8], [12, 9], [1, 12]); put(gate, 'b', [11, 4], [9, 11]); put(gate, 'f', [5, 3], [8, 3]);
      D.maps.hv_gate = { name: 'The gate of the Vale', theme: 'wheat', asym: true, staged: true, heights: flat((x, y) => y === 2 && x !== 6 && x !== 7 ? 4 : 0), voids: [[0, 13], [12, 13]], props: gate, rocks: keys(gate).concat(wall),
        paths: [[6, 0], [6, 1], [6, 2], [7, 2], [6, 3], [7, 3], [6, 4], [6, 5], [6, 6], [5, 7], [6, 8], [5, 9], [6, 10], [6, 11], [6, 12], [6, 13]], mood: 'rgba(12,18,62,.38)', backdrop: { top: [10, 12, 34], low: [44, 46, 74], stars: .8 },
        glow: [[5, 3, 1.6, 2.6, '255,176,90', .4], [8, 3, 1.6, 2.6, '255,176,90', .4]], spawns: { P: [[6, 5], [7, 5], [5, 5], [8, 5], [6, 4], [7, 4], [4, 6], [8, 6]], E: [[5, 12], [7, 12], [4, 12], [8, 12], [3, 12], [9, 12], [6, 13], [5, 13]] } };
      D.maps.hv_gate_day = Object.assign({}, D.maps.hv_gate, { mood: null, backdrop: { top: [150, 176, 206], low: [226, 222, 206], stars: 0 }, glow: [] });
      const ash = {}; put(ash, 'd', [4, 1], [8, 0], [3, 10], [7, 12], [10, 9], [6, 3]); put(ash, 'b', [5, 6], [9, 4], [8, 10]); put(ash, 'g', [11, 5]); put(ash, 't', [2, 1], [3, 4], [2, 11]); put(ash, 'H', [0, 10]);
      const green = (ok, o = {}) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (ok(x, y)) o[x + ',' + y] = ['grass', 'hsla(104 46% 42% / .2)']; return o; };   // where the green stops
      D.maps.hv_gate.turf = D.maps.hv_gate_day.turf = green((x, y) => y < 2);
      D.maps.hv_edge = { name: 'The edge', theme: 'ash', turf: green(x => x < 2), asym: true, staged: true, heights: flat((x, y) => x > 9 && y < 3 ? 1 : 0), voids: [[12, 0], [12, 13]], props: ash, rocks: keys(ash), paths: [[1, 6], [2, 6], [3, 7], [4, 7], [5, 7], [6, 7], [7, 7], [8, 7], [9, 6], [10, 6]],
        backdrop: { top: [168, 176, 184], low: [206, 204, 198], stars: 0 }, spawns: { P: [[9, 6], [10, 6], [9, 7], [10, 7], [8, 6], [8, 7], [10, 5], [9, 8]], E: [[12, 3], [12, 4], [12, 8], [12, 9], [11, 10], [7, 1], [11, 2], [10, 11]] } };
    })();

    // ===== the two fights =====
    const men = (primary, n, name, more) => Array.from({ length: n }, () => Object.assign({ primary, name, sex: 'm' }, more || {})), copy = o => JSON.parse(JSON.stringify(o)), WAY = [[6, 2], [7, 2], [6, 1], [7, 1], [5, 1], [8, 1]];
    const folk = (i, name, cls, sex, at) => ({ id: 'f' + i, name, class: cls, sex, at, goal: [i % 2 ? 6 : 7, 1], mode: 'walk', mv: 2, hp: 1.1 });
    const FIGHTS = {
      gate: { step: 2, to: 3, won: 'hv_morning', again: 'hv_gate_again', text: 'There are people between the soldiers and the wall, and the gate will not stay open by itself. Get five of them through it, at the least.',
        enc: st => ({ name: 'The Gate of the Vale', map: 'hv_gate', enemyFaction: 'outlaws', objective: { type: 'evacuate', need: 5, tiles: WAY, limit: 12, label: 'Get them in through the gate' },
          extras: { guests: [folk(1, 'Old man', 'acolyte', 'm', [3, 8]), folk(2, 'Widow', 'acolyte', 'f', [9, 9]), folk(3, 'Carter', 'squire', 'm', [2, 9]), folk(4, 'Weaver', 'scout', 'f', [8, 10]), folk(5, 'Shepherd', 'scout', 'm', [4, 10]), folk(6, 'Grandmother', 'acolyte', 'f', [6, 9]), folk(7, 'Drover', 'squire', 'm', [9, 10])],
            spawns: [{ from: 3, every: 3, count: 1, side: 'bottom', kinds: ['warrior', 'archer'], name: 'Starving soldier', say: 'More soldiers come up out of the dark.' }] },
          enemies: men('warrior', V(st).truce ? 1 : 2, 'Starving soldier').concat(men('archer', 1, 'Starving soldier'), men('rogue', 1, 'Starving soldier'), men('squire', 1, 'Starving soldier')) }) },
      edge: { step: 3, to: 4, won: 'hv_knows', again: 'hv_walk_again', text: 'Whatever still lives out here has not eaten since autumn. It will not set foot on the green. Get Tolly back there.',
        enc: () => ({ name: 'The Edge', map: 'hv_edge', enemyFaction: 'wild', objective: { type: 'escort', tiles: [[0, 5], [0, 6], [0, 7], [1, 5], [1, 6], [1, 7], [0, 8]], limit: 12, label: 'Get Tolly back to the green' },
          extras: { guests: [{ id: 'tolly', name: 'Tolly Sill', class: 'squire', sex: 'm', at: [10, 8], goal: [0, 6], mode: 'walk', mv: 2, hp: 1.3 }], spawns: [{ from: 2, every: 3, count: 1, side: 'top', kinds: ['dire_wolf'], name: 'Starved wolf', say: 'Another one gets up out of the dead grass.' }] },
          enemies: men('dire_wolf', 3, 'Starved wolf', { sex: undefined }).concat(men('cave_bear', 1, 'Starved bear', { sex: undefined })) }) }
    };
    const begin = id => st => { const F = FIGHTS[id], e = F.enc(st); fight(st, Object.assign({ vale: id, small: true }, copy(e)), F.text); return { fight: e.name, repeat: true }; };
    { const ae0 = C.applyEncounterResult; C.applyEncounterResult = function (st, encId, opt, res) {
        const E = C.ENCOUNTERS[encId], id = E && E.vale, out = ae0.apply(this, arguments); if (!id || !res) return out;
        const F = FIGHTS[id], v = mine(st); if (st.world.wander && st.world.wander.enc && st.world.wander.enc.vale) st.world.wander = null;
        if (v.step !== F.step) return out; v.last = day(st);
        if (res.won) { v.step = F.to; delete v.lost; regard(st, { vigil: 8 }); call(st, F.won); } else { v.lost = id; call(st, F.again); }
        return out; }; }

    // ===== 0. the lead, in any town or village of the human land =====
    beat('hv_lead', 'rhys', { small: true, at: null, trip: st => sworn(st) && !st.world.vale && !!st.world.hollow && st.world.hollow.step >= 11 && day(st) - (st.world.hollow.last || 0) >= K.gap && town(st) && C.NODES[st.world.location].region === 'human' && !st.world.wander && !otherDue(st),
      setup: 'Captain Haldane is doing the procession\'s accounts on an upturned bucket. He does not look like a man who cares for what they say.',
      lines: [P('rhys', 'Bread costs eight times what it did at harvest, in every town but one. There is a place up beyond the Hungry Mile called the Hollow Vale. It still sells at last year\'s price, and nobody has ever known it to run short.'),
        P('rhys', 'She thinks that one of the relics is there. So do I. This has been a bad winter for everybody else.'),
        P('averil', 'I have had a letter from home, from Thatchley. The winter wheat has come up the color of ash, and there is nothing in the ear. My mother says that I am not to worry. She has drawn a little sun at the bottom.')],
      answers: [A('home', 'We will go by way of Thatchley.', { vigil: 4 }, [P('averil', 'No. It is kind of you, but what would we take them? Let us go where the bread is.')], lead), A('eat', 'What does the Vale do with what it does not sell?', { vigil: 2, keepers: 2 }, [P('rhys', 'Eats it, so I am told.')], lead)] });
    function lead(st) { on(1)(st); C.reveal(st, AT); C.discoverRoute(st, st.world.location, AT); return null; }

    // ===== 1. the green valley =====
    beat('hv_arrive', 'bess', { trip: due(1),
      setup: 'For two days there is nothing alive on either side of the road. Then you come over a ridge, and it is green. It is the middle of winter, and there is barley standing in the fields, and somebody has hung out their washing.',
      lines: ['There is a wall across the mouth of the valley. In front of it there are people, two or three hundred of them, under carts and blankets. They have no fires. They are all looking at the same thing, which is the smoke from the chimneys.',
        P('tolly', 'You\'ll be the Lantern lot. I\'m Tolly Sill. Come on in quick, and don\'t look at anybody. I never do.'),
        'He looks at every single one of them.',
        P('bess', 'Now then! You must be perished. Bess Pennick, I keep the granary, for me sins. There\'s a ham, and then there\'s the other ham. Tolly, love, shut that gate, you\'re letting the warm out.')],
      answers: [A('them', 'What about the people outside?', { vigil: 4 }, [P('bess', 'They\'ve been told, love. I send a cart out of a Sunday. If I let one in, I let them all in, and then there\'s nobody fed, is there? I can count.'), 'She says it kindly. She has plainly had to say it a good many times.'], on(2, 'hv_supper')),
        A('bread', 'Give your own bread to the nearest of them.', { vigil: 6 }, ['It has gone before you can let go of it. Somebody is thanking you, over and over, and Tolly has got you by the sleeve. "Don\'t," he says. "It makes them hope."'], on(2, 'hv_supper')),
        A('in', 'Go in.', { heralds: 1 }, ['The gate has been very well oiled. It shuts behind you without making a sound.'], on(2, 'hv_supper'))] });
    beat('hv_supper', 'bess', { trip: st => due(2)(st) && !V(st).did.hv_supper,
      setup: 'There are sixty people at the table, and they have all had their supper once already. Full dishes come in at one end and go out empty at the other. It is a little while before you notice that nobody is talking.',
      lines: [P('bess', 'Eat, eat! You\'ve never touched your goose. Nobody gets down hungry from my table.'),
        'The man beside you has finished. He looks at his plate the way that you might look down a well, and then he holds it out again. He is not fat. None of them are.',
        P('averil', 'It is very good. I keep on thinking that I have only just started.'),
        'Bess Pennick has a wooden locket round her neck, in the shape of an acorn. When somebody takes the last of a dish, she puts her hand over it.'],
      answers: [A('eat', 'Eat what you are given.', { heralds: 1 }, ['It is the best meal that you have had in a year. An hour later you are lying awake in a feather bed, thinking about the crusts.'], next('hv_bell')),
        A('half', 'Eat half, and put the rest in your coat.', { vigil: 5 }, ['Tolly has seen you. He waits until the next dish comes in, and then he shows you a drain behind the kitchens, and what he has got under his own coat. "Every night," he says. "Don\'t tell her. She\'d only cry."'], next('hv_bell')),
        A('ask', 'Ask Bess about the locket.', { keepers: 4 }, [P('bess', 'This? It were me gran\'s. There\'s a seed in it, and it\'s never come up, not in all that time. I always think, well, it\'s waiting for something.'), 'She tucks it away inside her dress. You had not asked to hold it.'], next('hv_bell'))] });

    // ===== 2. the gate =====
    beat('hv_bell', 'orla', { trip: st => due(2)(st) && !!V(st).did.hv_supper,
      setup: 'A handbell wakes you. There is a line of torches across the bottom of the field, a long one, and the people in the camp have begun to stand up.',
      lines: [P('orla', 'Orla Morrow, quartermaster. I have two hundred soldiers, and they have been boiling their belts. I do not want your houses. I want forty wagons of grain, and I will pay you for it on the day that somebody pays me.'),
        P('bess', 'Shut the gate.'), P('tolly', 'They\'re all still out there, Bess! They\'re stood right in between!'), P('bess', 'I know where they are, love. Shut it.'),
        P('orla', 'My people are no longer altogether in hand, madam. I tell you that plainly. If there is anybody in front of that wall when we come up to it, I cannot answer for what happens.')],
      answers: [A('hold', 'Hold the gate open.', { vigil: 6 }, ['You put a cart pole through the hinges. Bess looks at you as though you had hit her.', 'Then you go out.'], begin('gate'), 'A fight. Five of them must get inside.'),
        A('time', 'Ask the quartermaster for time.', { vigil: 4, keepers: 2 }, [P('orla', 'You may have until my front rank smells the bread.'), 'It is not long. But she does turn round, and she does shout at them, and some of them stop.'], st => { mine(st).truce = true; return begin('gate')(st); }, 'A fight, with one fewer of them. Five must get inside.')] });
    beat('hv_gate_again', 'tolly', { small: true, trip: due(2, 'gate'), setup: 'They got the gate shut in the end. You were on the right side of it. A good many people were not.',
      lines: [P('tolly', 'They\'ve drawn off to the bottom field. She\'ll not hold them past tonight, you can hear it. And there\'s all them folk still sat there.'), P('tolly', 'I\'ve took the pins out of the hinges. It won\'t shut now, whatever anybody says.')],
      answers: [A('go', 'Go out again.', { vigil: 3 }, [P('tolly', 'I\'ll hold the lantern. I can do that much.')], begin('gate'), 'A fight. Five of them must get inside.')] });
    beat('hv_morning', 'tolly', { small: true, trip: st => due(3)(st) && !V(st).did.hv_morning, setup: 'By morning the whole camp is inside. They are sitting in a row along the granary wall, in the sun, eating. Nobody has told them that they may stop.',
      lines: [P('bess', 'Well. That\'s done, then. Two hundred and eleven more to table. I\'ve put it in the book.'), P('tolly', 'There\'s soldiers hurt, down by the ditch. The rest went off and left them. What d\'you want doing about it?')],
      answers: [A('in', 'Bring them in.', { vigil: 6 }, ['One of them is a boy of twenty with a bad leg. He asks Bess whether he should take his boots off. She tells him not to be so daft, and then she has to go and stand outside for a minute.'], st => { mine(st).soldiers = 'in'; then(st, 'hv_walk'); return null; }),
        A('fed', 'Feed them where they are.', { vigil: 3, keepers: 2 }, ['Tolly goes down with a barrow. He is gone a good while. "They said thank you," he tells you, as if that had been the worst of it.'], st => { mine(st).soldiers = 'fed'; then(st, 'hv_walk'); return null; }),
        A('left', 'They came here to rob you.', { heralds: 3 }, [P('tolly', 'Yeah. I suppose they did.'), 'He looks at the ditch for some time. By the afternoon there is nobody in it, and nobody says where they went.'], st => { mine(st).soldiers = 'left'; then(st, 'hv_walk'); return null; })] });

    // ===== 3. the edge =====
    beat('hv_walk', 'tolly', { trip: after(3, 'hv_morning'),
      setup: 'Tolly has something that he wants you to see. He has told Bess that it is about a cow. He takes you up through the top fields and over the last stile, and then he stops.',
      lines: ['The green comes to an end. It does not fade out. There is a line, as straight as a hem. On the other side of it the grass is the color of ash, and when you put your foot on it there is nothing there.',
        P('tolly', 'It goes right the way round us, like a ring. This side never shifts. It\'s the far side. That were at the oak, come harvest, I put a stick in. I walked it once, when I were little, and it took me a day. It takes two now.'),
        'He has brought you a long way out across it. On the far side there is a parish stone. Averil gets down on her knees and rubs the frost off it with her glove. It says THATCHLEY.',
        P('averil', 'This is our top field. They used to send me up here to scare the crows.'),
        P('tolly', 'Miss? Only, there\'s things still living out here, and they\'re that hungry. They won\'t come over on the green. I don\'t know why. I think we want to be back on the green.')],
      answers: [A('back', 'Everybody back. Now.', { vigil: 3 }, ['Averil is the last to turn round. Something has got up out of the grass behind the stone.'], begin('edge'), 'A fight. Get Tolly back across.'),
        A('behind', 'Stay behind me, Tolly.', { vigil: 5 }, [P('tolly', 'I weren\'t going to stand in front of you.')], begin('edge'), 'A fight. Get Tolly back across.')] });
    beat('hv_walk_again', 'tolly', { small: true, trip: due(3, 'edge'), setup: 'You are in Bess\'s kitchen with your boots off. Somebody has put a pie in front of you. You do not remember the stile.',
      lines: [P('tolly', 'They come right up to the line, and sat down. They was just looking at us. I never seen anything look like that, bar people.'), P('tolly', 'She left her glove on the stone. She wants to go back for it. I don\'t think it\'s about the glove.')],
      answers: [A('go', 'Go back with her.', { vigil: 3 }, [P('tolly', 'I thought you\'d say that. I\'ve brought a bigger stick.')], begin('edge'), 'A fight. Get Tolly back across.')] });

    // ===== 4. what Bess knows =====
    const KEEP = 'Bess says yes. She says it three times. The hand with the locket in it has not opened.';
    const plan = p => st => { mine(st).plan = p; return on(5)(st); };
    beat('hv_knows', 'bess', { trip: due(4),
      setup: 'Bess is in the granary, sweeping the floor. It does not need it. The grain goes up into the dark on every side of her, and there is not a speck of dust on any of it.',
      lines: [P('bess', 'It weren\'t about a cow, then.'),
        P('bess', 'I walk it every spring, the edge. I know every farm. There was nineteen when I started, and there\'s four now. Did you think I didn\'t know? I\'m the only one that counts them.'),
        P('averil', 'My mother lives on one of the four.'),
        P('bess', 'It comes from somewhere, love. It always does. That\'s all it is, in here: somebody else\'s.'),
        'She has the locket in her hand. "It only ever used to pull a little," she says to it. "Then I shut the gate, and it pulled harder."',
        P('bess', 'You take it away, and all this goes along with it. Dust, by the morning. There\'s six hundred of us now, with them you let in, and it\'s ten weeks till anything grows. So you tell me. Go on. I\'d like for somebody else to say it.')],
      answers: [A('now', 'We take it now.', { vigil: 4 }, ['Nobody says anything for a while. Averil says, "Thank you." She does not say it loudly, and she does not look at Bess.', KEEP], plan('now'), 'The ring stops. The Vale will have nothing.'),
        A('spring', 'It stays until the spring sowing.', { keepers: 2, vigil: 1 }, ['Averil does not argue. She folds up her mother\'s letter, very small. "She has a good cellar," she says.', KEEP], plan('spring'), 'The Vale lives. The farms round it will not last.'),
        A('share', 'First we share it out. All of it.', { vigil: 3, keepers: 3 }, [P('bess', 'What, to them soldiers? To Thatchley?'), P('averil', 'To everybody.'), P('bess', 'But then nobody\'s full.'), KEEP], plan('share'), 'Everybody will have some. Nobody will have enough.')] });

    { const sn0 = C.secretNext; C.secretNext = function (st) { const s = V(st).step; if (!sworn(st) || !s) return sn0.apply(this, arguments);
        return s === 1 ? 'The Hollow Vale has never gone hungry, in a winter when everybody else has. It is up beyond the Hungry Mile, and it is on your map.' : s < 4 ? 'They are waiting for you in the Hollow Vale. There is something wrong with the land round it.'
          : s === 4 ? 'The Vale is fed by everything that is dying round it. Bess Pennick is in her granary, and you had better talk to her.' : 'You have told Bess Pennick what is going to happen to the seed. She has said yes. She has not let go of it.'; }; }

    // ===== the staging =====
    const party = (a, b, c) => [a, b, c].map((at, i) => ({ party: i, at })), look = (to, ...ids) => (ids.length ? ids : ['p0', 'p1', 'p2']).map(f => ({ face: f, to }));
    const cast = (id, name, primary, at, face, more) => Object.assign({ id, name, primary, sex: 'm', race: 'human', team: 'E', at, face }, more || {}), OFF = { off: true }, F = { sex: 'f' };
    const bess = (at, face, more) => cast('hv_bess', 'Elder Bess Pennick', 'acolyte', at, face, Object.assign({ sex: 'f' }, more)), tolly = (at, face, more) => cast('hv_tolly', 'Tolly Sill', 'squire', at, face, more), averil = (at, face, more) => cast('hv_averil', 'Averil Linden', 'archer', at, face, Object.assign({ sex: 'f' }, more)), orla = (at, face, more) => cast('hv_orla', 'Orla Morrow', 'warrior', at, face, Object.assign({ sex: 'f' }, more));
    const camp = ats => ats.map((at, i) => cast('c' + i, ['Old man', 'Widow', 'Carter', 'Weaver', 'Shepherd', 'Grandmother'][i], ['acolyte', 'acolyte', 'squire', 'scout', 'scout', 'acolyte'][i], at, 'up', { sex: i % 2 ? 'f' : 'm' }));
    Object.entries({
      hv_arrive: { map: 'hv_gate_day', place: 'The Hollow Vale', time: 'Afternoon', zoom: 2, talkZoom: 3, cast: party([6, 8], [5, 9], [7, 9]).concat([averil([6, 10], 'up'), tolly([6, 2], 'down', OFF), bess([7, 1], 'down', OFF)], camp([[3, 6], [4, 8], [9, 6], [9, 9], [2, 7], [3, 11]])),
        steps: () => [{ setup: true }, ...look('c0', 'p0'), ...look('c3', 'p2'), { line: 0 }, { enter: 'hv_tolly', from: [6, 2], at: [6, 6] }, ...look('hv_tolly'), { face: 'hv_tolly', to: 'p0' }, { line: 1 }, { face: 'hv_tolly', to: 'c0' }, { line: 2 }, { enter: 'hv_bess', from: [7, 1], at: [7, 4] }, { face: 'hv_bess', to: 'p0' }, ...look('hv_bess'), { ask: 3 }] },
      hv_supper: { map: 'scn_long_table', raw: true, place: 'Bess\'s table', time: 'Evening', zoom: 2.2, talkZoom: 3, cast: party([4, 5], [3, 5], [6, 5]).concat([averil([7, 5], 'up'), bess([5, 3], 'down'), tolly([9, 5], 'left'), cast('e1', 'Farmer', 'squire', [5, 5], 'up'), cast('e2', 'Farmer\'s wife', 'acolyte', [3, 3], 'down', F), cast('e3', 'Miller', 'warrior', [7, 3], 'down'), cast('e4', 'Dairywoman', 'scout', [8, 3], 'down', F), cast('e5', 'Ploughman', 'squire', [8, 5], 'up')]),
        steps: () => [...look('up', 'p0', 'p1', 'p2'), { setup: true }, { face: 'hv_bess', to: 'p0' }, { line: 0 }, { focus: 'e1', ms: 800 }, { line: 1 }, { face: 'hv_averil', to: 'p2' }, { line: 2 }, { focus: 'hv_bess', ms: 600 }, { ask: 3 }] },
      hv_bell: { map: 'hv_gate', place: 'The gate', time: 'Night', zoom: 2, talkZoom: 3, cast: party([6, 4], [7, 4], [5, 4]).concat([bess([7, 1], 'down'), tolly([6, 2], 'down'), averil([8, 4], 'down'), orla([6, 12], 'up', OFF), cast('s1', 'Starving soldier', 'warrior', [4, 12], 'up', OFF), cast('s2', 'Starving soldier', 'archer', [8, 12], 'up', OFF)], camp([[3, 7], [4, 8], [9, 7], [8, 9], [2, 8], [5, 7]])),
        steps: () => [...look('down'), { setup: true }, { enter: 's1', from: [4, 12], at: [4, 11], wait: false }, { enter: 's2', from: [8, 12], at: [8, 11], wait: false }, { enter: 'hv_orla', from: [6, 12], at: [6, 10] }, { line: 0 }, { line: 1 }, { face: 'hv_tolly', to: 'hv_bess' }, { emote: 'hv_tolly', mark: '!' }, { line: 2 }, { line: 3 }, ...look('hv_orla', 'p0', 'p1', 'p2', 'hv_tolly', 'hv_averil'), { ask: 4 }] },
      hv_walk: { map: 'hv_edge', weather: 'overcast', place: 'The edge', time: 'Midday', zoom: 2, talkZoom: 3, cast: party([8, 7], [7, 8], [7, 6]).concat([tolly([9, 7], 'right'), averil([8, 6], 'right')]),
        steps: () => [...look('hv_tolly'), { setup: true }, { line: 0 }, { face: 'hv_tolly', to: 'p0' }, { line: 1 }, { walk: 'hv_averil', to: [10, 5] }, { face: 'hv_averil', to: 'right' }, ...look('hv_averil', 'p0', 'p1', 'p2', 'hv_tolly'), { line: 2 }, { line: 3 }, { face: 'hv_tolly', to: 'up' }, { emote: 'hv_tolly', mark: '!' }, { ask: 4 }] },
      hv_knows: { map: 'scn_cellar', raw: true, place: 'The granary', time: 'Evening', zoom: 2.4, talkZoom: 3.2, cast: party([4, 7], [3, 8], [5, 8]).concat([bess([5, 4], 'down'), averil([6, 7], 'up'), tolly([2, 7], 'right')]),
        steps: () => [...look('hv_bess'), { setup: true }, { face: 'hv_bess', to: 'hv_tolly' }, { line: 0 }, { face: 'hv_bess', to: 'p0' }, { line: 1 }, { face: 'hv_averil', to: 'hv_bess' }, { line: 2 }, { face: 'hv_bess', to: 'hv_averil' }, { line: 3 }, { line: 4 }, { face: 'hv_bess', to: 'p0' }, { ask: 5 }] }
    }).forEach(([id, sc]) => { C.SCENES[id] = Object.assign({ move: true }, sc); });

    C.validateVale = function () {
      const p = []; C.MOVES.filter(m => /^hv_/.test(m.id)).forEach(m => { if (!!m.small === !!C.SCENES[m.id]) p.push(m.id + ': small talk or acted scene, one of the two'); m.lines.forEach(l => { if (l.who && !C.SPEAKERS[l.who]) p.push(m.id + ': who is ' + l.who); });
        const t = [m.setup].concat(m.lines.map(l => l.text || l), m.options.map(o => o.label + ' ' + (o.hint || ''))).join(' '); if (/\b(angels?|demons?|calamity|possess\w*|ancients?|gr[ae]y|colour)\b/i.test(t)) p.push(m.id + ': says too much'); });
      for (const id in FIGHTS) { const e = FIGHTS[id].enc({ world: {} }), m = D.maps[e.map], shut = new Set(m.rocks.concat(m.voids).map(String)); (e.extras.guests || []).flatMap(o => [o.at, o.goal]).concat(e.objective.tiles || [], m.spawns.P, m.spawns.E).forEach(t => { if (shut.has(String(t)) || m.heights[t[1]][t[0]] === undefined) p.push(id + ': nothing can stand at ' + t); }); }
      return p;
    };
    return true;
  }
  if (!go()) { let n = 0; (function wait() { if (go()) return; if (++n < 600 && typeof setTimeout === 'function') setTimeout(wait, 25); })(); }
})();
