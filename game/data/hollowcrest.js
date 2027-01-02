/* The relic chapter: the Ash Token, the siege of Hollowcrest (design/ash_token_quest.md), part A: the letter, the arrival, the first night, the day, the second night.
   The Vigil's second quest. It opens once the pass is behind them (st.world.vroad.step 6, phase 3b, not built yet): until then nobody can reach it.
   Everything after the letter happens at Hollowcrest itself, one thing straight after another; a player who leaves finds it waiting where they left it.
   The day between the nights has time for two jobs of four, and each takes one danger out of the second night:
     gate (nobody cuts them off: no one comes in behind), drill (the fort's people draw some of the camp away), tend (the party goes out unhurt), scout (they strike first).
   Notes the player must never be told yet: no defender ever ran because the back door was barred from inside, and Haldis knows it (part B). The token takes the fear, and some care with it.
   State: st.world.hollow = { step: 1 letter read, 2 arrived, 3 first night won, 4 one job done, 5 both, 6 Nolan answered, 7 rams broken; jobs: [], nolan: 'go' | 'stay' | 'stand', lost, last, did } */
(function () {
  function go() {
    const C = window.GAME_CAMPAIGN, S = window.GAME_SAVE, D = window.GAME_DATA;
    if (!C || !S || !D || !C.VROAD || !C.MOTH || !C.STRANGER_KIT || !C.reveal || !C.NODES.ash_verge || !C.EDGES || !D.maps.warbanner_hill || !D.maps.thornfield_camp || !D.maps.scn_hold_yard) return false;
    if (C.HOLLOW) return true;
    const { person, regard, said, otherDue, town } = C.STRANGER_KIT, { call, then, fight } = C.MOTH.kit, AT = 'hollowcrest';
    const K = C.HOLLOW = { at: AT, gap: 3, jobs: ['gate', 'drill', 'tend', 'scout'] };   // days between the pass and the letter
    const day = st => st.world.day, H = st => st.world.hollow || { step: 0, jobs: [], did: {} }, mine = st => st.world.hollow || (st.world.hollow = { step: 0, jobs: [], did: {} });
    const sworn = st => !!C.secret(st) && C.secret(st).side === 'vigil';

    // ===== the place: hidden until the letter, no one's, at the edge of the orc land =====
    { const par = C.NODES.ash_verge; C.NODES[AT] = { name: 'Hollowcrest', region: par.region, type: 'poi', pos: [+(par.pos[0] - 0.02).toFixed(4), +(par.pos[1] + 0.02).toFixed(4)], desc: 'A ring of broken wall on a black hill. They say that nobody who defended it ever ran.', hidden: true, owner: 'neutral', links: { ash_verge: 1 } };
      par.links[AT] = 1; C.EDGES.push(['ash_verge', AT, 1]); const rs0 = C.rumourSkip; C.rumourSkip = function (st, id) { return id === AT || rs0.apply(this, arguments); }; }

    person('hc_rhys', 'Captain Rhys Haldane'); person('hc_averil', 'Averil Linden'); person('hc_ancel', 'Sister Ancel Varr');
    person('hc_haldis', 'Haldis Brenn', { primary: 'warlord', sex: 'f', race: 'orc' }); person('hc_nolan', 'Nolan Arden', { primary: 'scout', sex: 'm', race: 'human' }); person('hc_urzok', 'Urzok', { primary: 'berserker', sex: 'm', race: 'orc' });
    const P = (who, text) => ({ who: 'hc_' + who, text }), A = (id, label, by, lines, more, hint, cond) => ({ id, label, by, lines, more, hint, if: cond });
    function beat(id, who, X) {
      C.MOVES.push({ id, who: 'hc_' + who, at: X.at === undefined ? AT : X.at, stranger: true, urgent: true, small: !!X.small, trip: X.trip, setup: X.setup, lines: X.lines, view: X.view, options: X.answers.map(a => ({ id: a.id, label: a.label, hint: a.hint || null, if: a.if,
        go: st => { const r = a.more ? a.more(st) : null; mine(st).did[id] = a.id; regard(st, a.by); return said(typeof a.lines === 'function' ? a.lines(st) : a.lines, r); } })) });
    }
    const due = (step, lost) => st => sworn(st) && H(st).step === step && (lost ? H(st).lost === lost : !H(st).lost) && !st.world.wander;
    const on = (step, id) => st => { const h = mine(st); h.step = step; h.last = day(st); if (id) then(st, id); return null; };

    // ===== the two nights =====
    { const base = D.maps.warbanner_hill, flag = Object.keys(base.props).filter(k => base.props[k] === 'n');   // the Legion's hill without its banners: a fort that belongs to nobody
      const props = Object.assign({}, base.props); flag.forEach(k => delete props[k]);
      D.maps.hc_fort = Object.assign({}, base, { name: 'Hollowcrest', staged: true, props, rocks: base.rocks.filter(r => !flag.includes(r.join())), mood: 'rgba(40,22,70,.34)' });
      D.maps.hc_camp = Object.assign({}, D.maps.thornfield_camp, { name: 'The Legion\'s camp', staged: true, mood: 'rgba(8,16,62,.40)' }); delete D.maps.hc_fort.place; delete D.maps.hc_camp.place; }   // not one of the lands' own battlefields
    const men = (primary, n, name) => Array.from({ length: n }, () => ({ primary, name: name || 'Legionary', sex: 'm', race: 'orc' })), copy = o => JSON.parse(JSON.stringify(o)), has = (st, j) => H(st).jobs.includes(j);
    const ram = (id, at) => ({ id, name: 'Siege ram', kind: 'engine', team: 'E', at, hp: 2, tag: 'target' });
    const FIGHTS = {
      gate: { step: 2, to: 3, won: 'hc_dawn', again: 'hc_gate_again', text: 'The gate is mostly rope. What will hold the gateway is whoever stands in it. Keep somebody on the marked ground, and the Legion off it, until it gets light.',
        enc: () => ({ name: 'The First Night', map: 'hc_fort', swap: true, positions: { P: [[9, 6], [10, 6], [11, 6], [12, 6], [8, 5], [9, 5], [10, 5], [12, 5]] },
          objective: { type: 'hold', turns: 4, tiles: [[9, 7], [10, 7], [11, 7], [9, 8], [10, 8], [11, 8]], label: 'Hold the gateway until dawn' }, extras: { spawns: [{ from: 2, every: 2, count: 1, side: 'bottom', kinds: ['rogue', 'archer'], name: 'Legionary', say: 'More of the Legion come up the hill.' }] },
          enemies: men('warrior', 2).concat(men('berserker', 2), men('archer', 1), men('shaman', 1, 'Legion drummer')) }) },
      rams: { step: 6, to: 7, won: 'hc_rams', again: 'hc_sally_again', text: 'Three rams, somewhere among the tents. Break all three before the whole camp is awake. Nobody has to be beaten but the rams.',
        enc: st => ({ name: 'The Second Night', map: 'hc_camp', wounded: has(st, 'tend') ? 0 : 0.75, firstStrike: has(st, 'scout') ? 'P' : null,
          objective: { type: 'destroy', limit: 9, label: 'Break the rams' }, extras: { objects: [ram('ram1', [6, 3]), ram('ram2', [11, 3]), ram('ram3', [14, 4])], spawns: has(st, 'gate') ? [] : [{ from: 2, every: 3, count: 1, side: 'bottom', kinds: ['rogue', 'warrior'], name: 'Legionary', say: 'Somebody has come round behind you.' }] },
          enemies: men('warrior', has(st, 'drill') ? 1 : 2).concat(men('berserker', has(st, 'drill') ? 1 : 2), men('archer', 2), men('shaman', 1, 'Legion drummer')) }) }
    };
    const begin = id => st => { const F = FIGHTS[id], e = F.enc(st); fight(st, Object.assign({ enemyFaction: 'outlaws', hollow: id, small: true }, e), F.text); return { fight: e.name, repeat: true }; };
    { const ae0 = C.applyEncounterResult; C.applyEncounterResult = function (st, encId, opt, res) {
        const E = C.ENCOUNTERS[encId], id = E && E.hollow, out = ae0.apply(this, arguments); if (!id || !res) return out;
        const F = FIGHTS[id], h = mine(st); if (st.world.wander && st.world.wander.enc && st.world.wander.enc.hollow) st.world.wander = null;
        if (h.step !== F.step) return out; h.last = day(st);
        if (res.won) { h.step = F.to; delete h.lost; regard(st, { vigil: 8, heralds: -5 }); call(st, F.won); } else { h.lost = id; call(st, F.again); }
        return out; }; }

    // ===== 0. the letter, in any town or village of the human land =====
    beat('hc_letter', 'rhys', { small: true, at: null, trip: st => sworn(st) && !st.world.hollow && !!st.world.vroad && st.world.vroad.step >= 6 && day(st) - (st.world.vroad.last || 0) >= K.gap && town(st) && C.NODES[st.world.location].region === 'human' && !st.world.wander && !otherDue(st),
      setup: 'Captain Haldane has a letter on his knee. He has read it more than once.',
      lines: [P('rhys', 'This is from a fort called Hollowcrest, at the edge of the Rusted Wastes. They do not ask for help. They only want somebody to know that they were there.'),
        P('rhys', 'It is held by people who ran: deserters, nearly all of them. The Blood-Iron Legion is coming to fetch them back. There is a clay token on the gate, and they say that nobody who touched it has ever run again. You will see why she wants you to go.'),
        P('averil', 'I am coming with you. I was packed before he had finished reading it out.')],
      answers: [A('go', 'We leave in the morning.', { vigil: 4 }, [P('rhys', 'Good. Bring back whoever you can. Bring back the token if you can do that as well.')], st => { set(st); return null; }),
        A('why', 'Why would deserters hold a fort?', { vigil: 2 }, [P('rhys', 'I asked her that. She said, because it is the first thing anybody ever trusted them to keep.'), 'He folds the letter along its old creases, and gives it to you.'], st => { set(st); return null; })] });
    function set(st) { const h = mine(st); h.step = 1; h.last = day(st); C.reveal(st, AT); C.discoverRoute(st, st.world.location, AT); }

    // ===== 1. the arrival =====
    beat('hc_arrive', 'haldis', { trip: due(1),
      setup: 'The fort is a ring of broken wall on a black hill. It has one gate, and the gate is mostly rope. A young man is standing behind it with a spear. He takes a long look at you, and then he looks past you, to see who is chasing you.',
      lines: [P('nolan', 'You ain\'t Legion. Right. Sorry. Nolan Arden. You\'ll want the commander. Mind the third step, there ain\'t one.'),
        P('haldis', 'Haldis Brenn. So you came in. Most have the sense to go round. The Legion\'s fires are a day off, and I\'ve more people here than spears.'),
        P('haldis', 'I\'ll tell you what we are, so nobody has to whisper it. We ran. Every one of us, out of some war or other. Me, I ran from the Legion, forty years back. Then we came up here. As long as there\'s been a wall on this hill, nobody who stood on it ever ran.'),
        P('ancel', 'Sister Ancel Varr. I came on ahead of you. Is it not beautiful? They touch the token, and the fear goes out of them. I have never seen courage so clean.'),
        'The token hangs in a niche beside the gate, a piece of fired clay with old ash pressed into it. Thumbs have worn the edge smooth. Everybody who goes by touches it, and nobody looks at it.'],
      answers: [A('touch', 'Touch the token.', { vigil: 4 }, ['It is warm. For a moment you could walk into anything at all. It takes you a little longer to notice that you have stopped thinking about the people you came in with.', P('haldis', 'There. Now you\'re one of us.')], on(2, 'hc_parley')),
        A('leave', 'Leave it where it is.', { keepers: 3 }, [P('haldis', 'Suit yourself. You\'ll want it tonight.'), 'Nolan had his thumb halfway to it. He puts the hand in his pocket.'], on(2, 'hc_parley')),
        A('kin', 'Ask how many of them have families here.', { vigil: 3, keepers: 1 }, [P('haldis', 'Some. They\'re in the keep. Safest place there is.'), 'She does not look at you when she says it. Averil is looking at her.'], on(2, 'hc_parley'))] });

    // ===== 2. the first night =====
    beat('hc_parley', 'urzok', { trip: due(2),
      setup: 'They come up the hill at dusk, in step, with drums. One of them walks out ahead of the rest, swinging his helmet by the strap as though he had come to visit.',
      lines: [P('urzok', 'Brenn! Gods\' teeth, you got old! I was carrying water for the line the day you ran. They still tell it. They use your name for it.'),
        P('urzok', 'I want my runaways, on a rope. I want that bit of clay off your gate, because there\'s a man with a broken hand paying me damn well for it. The rest can walk. I don\'t care where.'),
        P('haldis', 'Nobody here walks anywhere.'),
        'He waits, in case she has anything to add. Then he puts the helmet on.'],
      answers: [A('gate', 'Take your places in the gateway.', { vigil: 3 }, ['Nolan is beside you. You can hear his teeth. He does not go.'], begin('gate'), 'A fight. The gateway has to be held until dawn.'),
        A('tell', 'Tell him who is standing with them now.', { vigil: 4, heralds: -2 }, [P('urzok', 'Lantern folk? He said you might turn up. He\'s paying extra for you.')], begin('gate'), 'A fight. The gateway has to be held until dawn.')] });
    beat('hc_gate_again', 'haldis', { small: true, trip: due(2, 'gate'), setup: 'You come round in the keep, with a blanket over you and somebody\'s goat asleep on your feet.',
      lines: [P('haldis', 'They had the gateway, and then it got light, and they don\'t like the light. That\'s all that saved us.'), P('haldis', 'They\'ll be back at dusk. Can you stand?')],
      answers: [A('gate', 'Take the gateway again.', { vigil: 2 }, [P('haldis', 'Then get up. The goat wants the blanket.')], begin('gate'), 'A fight. The gateway has to be held until dawn.')] });

    // ===== 3. the day: two jobs of four =====
    const JOBS = [A('gate', 'Mend the gate.', { vigil: 2 }, ['You hang it on chain this time, with half a wagon bolted behind it. It will open for you, and for nobody else.', P('nolan', 'First time I ever mended anything so I could stop behind it.')], null, 'Nobody will be able to come in behind you tonight.'),
      A('drill', 'Teach them to stand together.', { vigil: 2 }, ['You show them how to stand so that each one covers the next. By the end of it some of them are laughing. Tonight they will go out on the north side, and make all the noise they can.'], null, 'The fort\'s people will draw some of the camp away.'),
      A('tend', 'See to the wounded.', { vigil: 3 }, [P('averil', 'Hold the lamp for me. No, closer. Nobody ever tells you how much of this is only washing.'), 'Afterward she makes your own people lie down as well, and stands over them until they sleep.'], null, 'Your party will go out tonight unhurt.'),
      A('scout', 'Go and look at their camp.', { vigil: 2 }, ['You lie in the black grass until your elbows bleed. There are three rams, and a sentry who goes behind the same rock to eat every time the drum stops.'], null, 'You will strike first tonight.')];
    const jobs = step => JOBS.map(j => Object.assign({}, j, { if: st => !has(st, j.id), more: st => { const h = mine(st); h.jobs.push(j.id); return on(step, step === 4 ? 'hc_noon' : 'hc_nolan')(st); } }));
    beat('hc_dawn', 'haldis', { small: true, trip: due(3), setup: 'It gets light. The Legion goes back down the hill, and does not hurry.',
      lines: [P('haldis', 'That was only them knocking. Tonight they\'ll bring the rams up. I don\'t mean to sit here and listen to it, so we\'re going down there first.'), P('haldis', 'There\'s four days\' work to do before dark. You\'ll get through two bits of it, if nobody stops to eat.')], answers: jobs(4) });
    beat('hc_noon', 'haldis', { small: true, trip: due(4), setup: 'It is past noon. The shadow of the wall has started to come back across the yard.', lines: [P('haldis', 'That\'s one. There\'s time for one more.')], answers: jobs(5) });
    beat('hc_nolan', 'nolan', { trip: due(5),
      setup: 'Nolan Arden finds you an hour before dark. He has his pack on. His blanket is folded on the wall behind him, very neatly, the way you leave a thing for somebody else to have.',
      lines: [P('nolan', 'I can\'t do it again. I done last night and I ain\'t stopped shaking. Look at that. I touched the bloody thing and all. It don\'t work on me.'),
        P('nolan', 'First battle I was ever in, I run. I never decided to. I looked down and me legs was going. Me mate was shouting after me. I heard him stop.'),
        P('nolan', 'I ain\'t asking you to tell me it\'s all right. I\'m asking you to look the other way while I go over that wall.')],
      answers: [A('go', 'Go. I never saw you.', { keepers: 3 }, ['He goes over the wall like a man getting into cold water. At the bottom he stops, and looks back up, for longer than is safe. Then you can\'t see him any more.'], st => { mine(st).nolan = 'go'; return on(6, 'hc_sally')(st); }),
        A('stay', 'You have a post. Stand at it.', { heralds: 1 }, [P('nolan', 'Right. Yes. Right.'), 'He takes the pack off. He goes back to the gate and stands exactly where he was put, and after that he does not speak to anybody.'], st => { mine(st).nolan = 'stay'; return on(6, 'hc_sally')(st); }),
        A('stand', 'I will stand the watch with you.', { vigil: 6 }, ['You stand it together. He tells you about his mother\'s goats until the light goes. Some time after that you notice that neither of you has touched the token.'], st => { mine(st).nolan = 'stand'; return on(6, 'hc_sally')(st); })] });

    // ===== 4. the second night =====
    beat('hc_sally', 'haldis', { small: true, trip: due(6), setup: 'Full dark. The drums have started up again at the bottom of the hill.',
      lines: [P('haldis', 'Three rams. Break them, and they\'ve got to come at us with their hands. Don\'t stop for anybody you can walk past.'), P('averil', 'There will be a lamp in the north window all night. If you lose the hill, look for that.')],
      answers: [A('go', 'Go down.', { vigil: 3 }, ['The gate shuts behind you. You had not expected it to be so quiet on this side.'], begin('rams'), 'A fight. Break all three rams in time.')] });
    beat('hc_sally_again', 'haldis', { small: true, trip: due(6, 'rams'), setup: 'You followed the lamp in the north window. You do not remember the hill.',
      lines: [P('haldis', 'They threw you back up here. Well. The rams are still down there, and they were up all night the same as you.'), P('haldis', 'We go again when it\'s dark.')],
      answers: [A('go', 'Go down again.', { vigil: 2 }, [P('averil', 'I have not put the lamp out.')], begin('rams'), 'A fight. Break all three rams in time.')] });
    beat('hc_rams', 'haldis', { small: true, trip: due(7), setup: 'You come back up the hill with the camp burning behind you.',
      view: st => [P('haldis', 'I counted you out, and I\'ve counted you back in. There\'s not many have made me glad of both.'),
        H(st).nolan === 'go' ? P('haldis', 'The Arden lad\'s gone over the wall. Nobody\'s to say his name up here.') : H(st).nolan === 'stand' ? 'Nolan is on the gate. He holds up his hand to show you. It is nearly steady.' : 'Nolan is on the gate, exactly where you left him. He does not look round.',
        'One of the rams got as far as the wall before it broke, and the ground under it has fallen in. Cold air is coming up out of the hole. There are steps going down.', P('averil', 'These are very old. And somebody has bricked them up. From up here.')],
      lines: ['There are steps going down.'],
      answers: [A('ask', 'Ask Haldis what is down there.', { keepers: 3 }, [P('haldis', 'Stone. Leave it be!'), 'It is the first time you have heard her raise her voice. She did not do it for the Legion.'], done), A('morning', 'We will look when it is light.', { vigil: 2 }, ['Nobody sleeps near the hole. Haldis sits beside it until morning, with her back to it, like somebody keeping a door.'], done)] });
    function done(st) { mine(st).last = day(st); return null; }

    { const sn0 = C.secretNext; C.secretNext = function (st) { const s = H(st).step; if (!sworn(st) || !s) return sn0.apply(this, arguments);
        return s === 1 ? 'There is a fort called Hollowcrest at the edge of the Rusted Wastes, full of people who ran from other wars. The Legion is coming for them, and for the token on their gate. It is on your map.'
          : s < 7 ? 'The siege of Hollowcrest is not over. They are counting on you there.' : 'The rams are broken. There are steps under the wall at Hollowcrest that somebody bricked up, and Haldis Brenn does not want them opened.'; }; }

    // ===== the staging: the yard of an old hold =====
    const party = (a, b, c, off) => [a, b, c].map((at, i) => Object.assign({ party: i, at }, off ? { off: true } : {})), look = (to, ...ids) => (ids.length ? ids : ['p0', 'p1', 'p2']).map(f => ({ face: f, to }));
    const cast = (id, name, primary, at, face, more) => Object.assign({ id, name, primary, sex: 'm', race: 'human', team: 'E', at, face }, more || {}), OFF = { off: true }, F = { sex: 'f' };
    const haldis = (at, face, more) => cast('hc_haldis', 'Haldis Brenn', 'warlord', at, face, Object.assign({ sex: 'f', race: 'orc' }, more)), nolan = (at, face, more) => cast('hc_nolan', 'Nolan Arden', 'scout', at, face, more), averil = (at, face, more) => cast('hc_averil', 'Averil Linden', 'archer', at, face, Object.assign({ sex: 'f' }, more));
    const folk = [cast('x1', 'Runaway', 'squire', [5, 5], 'right'), cast('x2', 'Runaway', 'archer', [9, 5], 'left', F), cast('x3', 'Runaway', 'warrior', [3, 7], 'right')];
    Object.entries({
      hc_arrive: { map: 'scn_hold_yard', place: 'Hollowcrest', time: 'Afternoon', zoom: 2.4, talkZoom: 3.2, cast: party([5, 9], [4, 10], [6, 10]).concat([averil([4, 9], 'up'), nolan([6, 8], 'down'), haldis([6, 4], 'down', OFF), cast('hc_ancel', 'Sister Ancel Varr', 'inquisitor', [8, 7], 'left', F)], folk),
        steps: () => [...look('hc_nolan'), { setup: true }, { line: 0 }, { enter: 'hc_haldis', from: [6, 4], at: [5, 7] }, { face: 'hc_haldis', to: 'p0' }, ...look('hc_haldis', 'p0', 'p1', 'p2', 'hc_averil', 'hc_nolan', 'x1', 'x2', 'x3'), { line: 1 }, { line: 2 }, { walk: 'hc_ancel', to: [7, 7] }, { face: 'hc_ancel', to: 'p0' }, { face: 'p0', to: 'hc_ancel' }, { line: 3 }, { face: 'p0', to: 'up' }, { ask: 4 }] },
      hc_parley: { map: 'scn_hold_yard', place: 'The gate', time: 'Dusk', zoom: 2.4, talkZoom: 3.2, cast: party([5, 6], [4, 6], [6, 6]).concat([haldis([5, 7], 'down'), nolan([7, 6], 'down'), averil([3, 6], 'down'), cast('hc_urzok', 'Urzok', 'berserker', [5, 11], 'up', Object.assign({ race: 'orc' }, OFF)), cast('l1', 'Legionary', 'warrior', [3, 11], 'up', Object.assign({ race: 'orc' }, OFF)), cast('l2', 'Legionary', 'warrior', [6, 11], 'up', Object.assign({ race: 'orc' }, OFF))]),
        steps: () => [...look('down', 'p0', 'p1', 'p2'), { setup: true }, { enter: 'l1', from: [3, 11], at: [4, 10], wait: false }, { enter: 'l2', from: [6, 11], at: [6, 10], wait: false }, { enter: 'hc_urzok', from: [5, 11], at: [5, 9] }, { face: 'hc_urzok', to: 'hc_haldis' }, { line: 0 }, { line: 1 }, { line: 2 }, { emote: 'hc_nolan', mark: '!' }, { ask: 3 }] },
      hc_nolan: { map: 'scn_hold_yard', place: 'Hollowcrest', time: 'Evening', zoom: 2.6, talkZoom: 3.4, cast: [{ party: 0, at: [5, 8] }, nolan([8, 7], 'left', OFF), cast('x1', 'Runaway', 'squire', [3, 6], 'up'), cast('x2', 'Runaway', 'archer', [9, 5], 'up', F)],
        steps: () => [{ enter: 'hc_nolan', from: [8, 7], at: [6, 8] }, { face: 'hc_nolan', to: 'p0' }, ...look('hc_nolan', 'p0'), { setup: true }, { line: 0 }, { line: 1 }, { ask: 2 }] }
    }).forEach(([id, sc]) => { C.SCENES[id] = Object.assign({ move: true }, sc); });

    C.validateHollow = function () {
      const p = []; C.MOVES.filter(m => /^hc_/.test(m.id)).forEach(m => { if (!!m.small === !!C.SCENES[m.id]) p.push(m.id + ': small talk or acted scene, one of the two'); m.lines.forEach(l => { if (l.who && !C.SPEAKERS[l.who]) p.push(m.id + ': who is ' + l.who); });
        const t = [m.setup].concat(m.lines.map(l => l.text || l), m.options.map(o => o.label + ' ' + (o.hint || ''))).join(' '); if (/\b(angels?|demons?|calamity|possess\w*|ancients?|gr[ae]y|colour)\b/i.test(t)) p.push(m.id + ': says too much'); });
      for (const id in FIGHTS) { const e = FIGHTS[id].enc({ world: {} }), m = D.maps[e.map], shut = new Set(m.rocks.concat(m.voids).map(String)); ((e.extras.objects || []).map(o => o.at)).concat(e.objective.tiles || [], (e.positions || {}).P || []).forEach(t => { if (shut.has(String(t)) || m.heights[t[1]][t[0]] === undefined) p.push(id + ': nothing can stand at ' + t); }); }
      return p;
    };
    return true;
  }
  if (!go()) { let n = 0; (function wait() { if (go()) return; if (++n < 600 && typeof setTimeout === 'function') setTimeout(wait, 25); })(); }
})();
