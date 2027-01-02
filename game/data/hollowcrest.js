/* The relic chapter: the Ash Token, the siege of Hollowcrest (design/ash_token_quest.md): the letter, the arrival, the first night, the day, the second night (part A);
   the steps under the wall, the last night (the fight and its two scenes are relic_karnagh.js), the morning, the road home and a handshake (part B).
   The Vigil's second quest. It opens once the pass is behind them (st.world.vroad.step 6).
   Everything after the letter happens at Hollowcrest itself, one thing straight after another; a player who leaves finds it waiting where they left it.
   The day between the nights has time for two jobs of four, and each takes one danger out of the second night:
     gate (nobody cuts them off: no one comes in behind), drill (the fort's people draw some of the camp away), tend (the party goes out unhurt), scout (they strike first).
   The third night honors the gate too (without it the party comes to the little door already hurt). If nobody has told the fort why its defenders never ran, two of them stand with Haldis
   when she is taken; if you put it to her that she ran and lived, one of her old hands stands aside.
   Notes the player must never be told: what standing firm under Karnagh's arm is worth, and why Averil asks about the locks (she is the one who will turn).
   State: st.world.hollow = { step: 1 letter read, 2 arrived, 3 first night won, 4 one job done, 5 both, 6 Nolan answered, 7 rams broken, 8 the steps seen, 9 the last night won, 10 on the road home, 11 sworn a Sentinel; told: whether the fort knows; aside: an old hand stood aside;
     haldis: whether she lived; nolan2: 'come' | 'gate'; jobs: [], nolan: 'go' | 'stay' | 'stand', lost, last, did } */
(function () {
  function go() {
    const C = window.GAME_CAMPAIGN, S = window.GAME_SAVE, D = window.GAME_DATA;
    if (!C || !S || !D || !C.VROAD || !C.MOTH || !C.STRANGER_KIT || !C.reveal || !C.NODES.ash_verge || !C.EDGES || !D.maps.warbanner_hill || !D.maps.thornfield_camp || !D.maps.scn_hold_yard || !D.maps.scn_cellar || !D.maps.boss_postern) return false;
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
          enemies: men('warrior', has(st, 'drill') ? 1 : 2).concat(men('berserker', has(st, 'drill') ? 1 : 2), men('archer', 2), men('shaman', 1, 'Legion drummer')) }) },
      last: { step: 8, to: 9, won: 'hc_after', again: 'hc_breach_again', pay: 2.5, text: 'The Legion are in the yard behind you, and the families are in the keep. The only way out is the little door, and Haldis Brenn is standing in front of it.',
        enc: st => ({ name: 'The Last Night', map: 'boss_postern', wounded: has(st, 'gate') ? 0 : 0.85, objective: { type: 'leader', leader: 0 }, extras: { boss: { id: 'karnagh', without: (H(st).told ? ['r1', 'r2'] : []).concat(H(st).aside ? ['v2'] : []) }, objects: [] },
          enemies: [{ primary: 'warlord', name: 'Haldis Brenn', sex: 'f', race: 'orc' }] }) }
    };
    const begin = id => st => { const F = FIGHTS[id], e = F.enc(st); fight(st, Object.assign({ enemyFaction: 'outlaws', hollow: id, small: true }, e), F.text); if (F.pay) { const r = C.ENCOUNTERS.wander.reward; r.xp = Math.round(r.xp * F.pay); r.gold = Math.round(r.gold * F.pay); } return { fight: e.name, repeat: true }; };
    { const ae0 = C.applyEncounterResult; C.applyEncounterResult = function (st, encId, opt, res) {
        const E = C.ENCOUNTERS[encId], id = E && E.hollow, out = ae0.apply(this, arguments); if (!id || !res) return out;
        const F = FIGHTS[id], h = mine(st); if (st.world.wander && st.world.wander.enc && st.world.wander.enc.hollow) st.world.wander = null;
        if (h.step !== F.step) return out; h.last = day(st);
        if (res.won) { h.step = F.to; delete h.lost; if (id === 'last') { const b = window.BOSS && window.BOSS.state(); h.haldis = !(b && b.spared && b.spared.hp <= 0); } regard(st, { vigil: 8, heralds: -5 }); call(st, F.won); } else { h.lost = id; call(st, F.again); }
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
    function done(st) { mine(st).last = day(st); then(st, 'hc_steps'); return null; }

    // ===== 5. the steps =====
    beat('hc_steps', 'averil', { trip: st => due(7)(st) && !!H(st).did.hc_rams,
      setup: 'You count forty-one steps. At the bottom there is a long low room with people in it. They have been dead for two hundred years, and most of them still have their helmets on. None of them is anywhere near the wall.',
      lines: ['They are all at the far end, in front of a little door, as close to it as they could get. The door has been bricked up from this side. One patch of the mortar is new.',
        P('averil', 'They did not die on the wall. Not one of them. They all came down here, and somebody had been here first.'),
        P('ancel', 'But then it is true! They never ran. They were kept from it. Do you not see what a gift that was?'),
        P('averil', 'I wonder who told their families.'),
        P('haldis', 'Nobody did. The new bit\'s mine. I found it the first winter, and I did it up again, and I\'ve sat on that hole ever since.'),
        P('haldis', 'You\'ve seen them up there. Shaking like leaves, and they stand, because that lot stood. Take it off them, and what have they got? Their legs. I know what legs do.')],
      answers: [A('tell', 'They have a right to know.', { vigil: 3, keepers: 4 }, ['You tell them in the yard, all together, with Haldis standing there. Nobody shouts. By noon a third of them have gone over the wall, and nobody calls them anything.',
          'The rest stay. One of them goes up to the token, and has a look at it, and leaves it alone. Then he goes back to his place on the wall.'], st => { mine(st).told = true; return on(8, 'hc_breach')(st); }),
        A('keep', 'Say nothing until it is over.', { vigil: 1, heralds: 1 }, [P('haldis', 'Good. That\'s good. You\'re a soldier.'), 'She puts a hand on your shoulder, and it is shaking. Averil has gone up already. You can hear them singing on the wall, something about never turning round.'], st => { mine(st).told = false; return on(8, 'hc_breach')(st); })] });

    // ===== 6. the last night =====
    beat('hc_breach', 'haldis', { trip: due(8),
      setup: 'The wall goes a little after midnight. It does not fall down so much as sit down. Then the Legion are in the yard, and there are families in the keep, and there is only the little door.',
      view: st => [H(st).nolan === 'go' ? 'Somebody is hitting the bricks from the other side. "It\'s Arden!" says a voice in the wall. "I come back! Mind yourselves, I\'ve got a pick!"'
          : H(st).nolan === 'stand' ? 'Nolan is at your shoulder. He has had a pick through his belt since noon. "I thought we might end up wanting it," he says.' : 'Nolan Arden has left his post, for the first time in two days. He has a pick in his hands, and he does not look at anybody.',
        P('haldis', 'No.'), 'She is standing in front of the little door with her axe. The token is on a cord round her neck. You do not think she has touched it. You think it has touched her.',
        P('haldis', 'Nobody goes out of there. Forty years I\'ve heard my name used for it. They\'ll not use theirs. They\'ll stand, and they\'ll die, and it\'ll be clean.'),
        P('averil', 'Haldis, those are not soldiers in there! They never said that they would stand!'), P('haldis', 'Then I\'m saying it for them.')],
      lines: ['Nolan has a pick.', P('haldis', 'No.'), 'She is standing in front of the little door with her axe.', P('haldis', 'Nobody goes out of there.'), P('averil', 'Haldis, those are not soldiers in there!'), P('haldis', 'Then I\'m saying it for them.')],
      answers: [A('door', 'Get away from the door.', { vigil: 4 }, [P('haldis', 'You\'ll have to shift me.'), 'Two of her oldest hands come and stand on either side of her. Neither of them looks at you.'], st => begin('last')(st), 'A fight, and a long one.'),
        A('legs', 'You ran once, and you lived.', { vigil: 2, keepers: 3 }, [P('haldis', 'Aye. And look what at.'), 'Her two oldest hands have come to stand beside her. One of them, a dwarf, thinks about it. Then he puts his axe down on the stones, and sits beside it.'], st => { mine(st).aside = true; return begin('last')(st); }, 'A fight, and a long one.')] });
    beat('hc_breach_again', 'averil', { small: true, trip: due(8, 'last'), setup: 'Somebody has dragged you back as far as the keep. The yard is very quiet.',
      lines: [P('averil', 'She is still in front of that door. The Legion have drawn off to the wall. I think that they are afraid of her.'), P('averil', 'So am I. But there is nobody else, is there?')],
      answers: [A('go', 'Go back out to her.', { vigil: 2 }, [P('averil', 'No. I did not think that there was.')], begin('last'), 'A fight, and a long one.')] });

    // ===== 7. the morning =====
    beat('hc_after', 'nolan', { trip: due(9),
      setup: 'Karnagh comes apart the way armor does when somebody cuts the straps: one plate, and then all of them. There is nobody inside. Under your feet the hill moves, once, like something turning over in its sleep.',
      view: st => [H(st).haldis !== false ? P('haldis', 'Did they get out?') : 'Haldis Brenn is lying three steps from the little door, with her face toward it. "She were nearly there," says Nolan. He says it several times.',
        P('nolan', 'Sixty-two. I counted \'em through. Some of \'em have come back in since. They said it was wet.'),
        H(st).haldis !== false ? P('haldis', 'Two hundred years, and then me, and it was only ever bricks. Leave that door open. I\'ll sit by it. Somebody ought to.') : 'They bury her on the far side of the door, on the slope, where she could go anywhere she liked.',
        H(st).told ? 'The ones who stayed are standing about in the yard, looking at the way out. Nobody has told them that they can\'t. After a while, somebody puts a pot on.' : 'You tell them now, by the open door, and it is very quiet when you have finished. "So they wanted to," somebody says at last. "Same as us." He sounds almost glad.',
        P('ancel', 'I said that it was beautiful. I said so to her face. I shall have to think about what else I have said.'),
        P('nolan', 'I never run. I want that wrote down somewhere. I looked, and me legs was just stood there.')],
      lines: [P('haldis', 'Did they get out?'), P('nolan', 'Sixty-two.'), P('haldis', 'Leave that door open.'), 'Somebody puts a pot on.', P('ancel', 'I said that it was beautiful.'), P('nolan', 'I never run.')],
      answers: [A('come', 'There is a place for you with us.', { vigil: 5 }, [P('nolan', 'What, me? In yellow?'), 'He has his pack on before you have finished asking. He cuts the cord that the token hung from, and ties it round your wrist. "It don\'t do nothing," he says. "I only thought that you ought to have it."'], st => { mine(st).nolan2 = 'come'; then(st, 'hc_road'); return null; }),
        A('gate', 'They will need somebody on the gate.', { vigil: 2, keepers: 2 }, [P('nolan', 'Yeah. I thought that. It\'s a rotten gate. I\'ve got used to it.'), 'He cuts the cord that the token hung from, and ties it round your wrist. "It don\'t do nothing," he says. "I only thought that you ought to have it."'], st => { mine(st).nolan2 = 'gate'; then(st, 'hc_road'); return null; })] });
    beat('hc_road', 'averil', { small: true, trip: st => due(9)(st) && !!H(st).did.hc_after, setup: 'Averil is carrying the token, wrapped in her own scarf. It has cracked right across, and it has not come apart. From the bottom of the hill you can see that they have lit a lamp in the little door.',
      lines: [P('averil', 'It is quite cold now. You would think it was only clay.'), P('averil', 'Where will they keep it, do you suppose? Will there be somebody watching it?')],
      answers: [A('safe', 'It will be safe with the Vigil.', { vigil: 4 }, [P('averil', 'Yes. Of course it will.'), 'She does not say anything else until it is dark.'], home), A('why', 'Why do you ask?', { vigil: 2, keepers: 2 }, [P('averil', 'Because I have just seen what it does to frightened people. And I am frightened a good deal of the time.'), 'She laughs, and wraps the scarf round it once more.'], home)] });
    function home(st) { if (C.checkUniques) C.checkUniques(st); return on(10)(st); }   // the cord is shown once the talking is over

    // ===== 8. a handshake, some days later =====
    beat('hc_rank', 'rhys', { small: true, at: null, trip: st => sworn(st) && H(st).step === 10 && day(st) - (H(st).last || 0) >= K.gap && town(st) && C.NODES[st.world.location].region === 'human' && !st.world.wander && !otherDue(st),
      setup: 'Captain Haldane has another letter on his knee. This one is very short.',
      lines: [P('rhys', 'It is from Hollowcrest. It says, "Sixty-two," and then there is a name. I take it that is good news.'),
        P('rhys', 'The token is in our own house, in a room with three locks on it. I have one of the keys, and I do not enjoy having it.'),
        P('rhys', 'There is a word for people who stand where we put them, and then bring everybody home. We say Sentinel. There is no ceremony. I shake your hand, and after that you are one.')],
      answers: [A('hand', 'Shake his hand.', { vigil: 6 }, [P('rhys', 'Good. Now go and sleep. You look like something that we dug up.')], rank), A('keys', 'Who has the other two keys?', { vigil: 3, keepers: 2 }, [P('rhys', 'She keeps one. Averil asked if she might look after the third, and I could not think of anybody better.'), 'He shakes your hand, all the same.'], rank)] });
    function rank(st) { const s = C.secret(st); s.rank = Math.max(2, s.rank || 1); return on(11)(st); }

    { const sn0 = C.secretNext; C.secretNext = function (st) { const s = H(st).step; if (!sworn(st) || !s) return sn0.apply(this, arguments);
        return s === 1 ? 'There is a fort called Hollowcrest at the edge of the Rusted Wastes, full of people who ran from other wars. The Legion is coming for them, and for the token on their gate. It is on your map.'
          : s < 7 ? 'The siege of Hollowcrest is not over. They are counting on you there.' : s === 7 ? 'The rams are broken. There are steps under the wall at Hollowcrest that somebody bricked up, and Haldis Brenn does not want them opened.'
          : s === 8 ? 'The Legion are coming over the wall at Hollowcrest, and Haldis Brenn will not let anybody out by the little door.' : s === 9 ? 'The siege of Hollowcrest is over. They are waiting to see you off.'
          : s === 10 ? 'You have brought the token home. Captain Haldane will want a word, in any town or village of the ' + C.landName('human') + '.' : 'You are a Sentinel now. Captain Haldane will send word when there is work for you.'; }; }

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
        steps: () => [{ enter: 'hc_nolan', from: [8, 7], at: [6, 8] }, { face: 'hc_nolan', to: 'p0' }, ...look('hc_nolan', 'p0'), { setup: true }, { line: 0 }, { line: 1 }, { ask: 2 }] },
      hc_steps: { map: 'scn_cellar', raw: true, place: 'Under the wall', time: 'Morning', zoom: 2.4, talkZoom: 3.2, cast: party([5, 8], [4, 9], [6, 9]).concat([averil([4, 5], 'up'), cast('hc_ancel', 'Sister Ancel Varr', 'inquisitor', [7, 6], 'up', F), haldis([5, 10], 'up', OFF)],
          [[3, 2], [4, 1], [5, 1], [6, 1], [5, 2], [7, 2]].map((at, i) => cast('d' + i, 'Old defender', ['warrior', 'archer', 'squire', 'warrior', 'scout', 'warrior'][i], at, 'up', { pose: 'lie', sex: i % 2 ? 'f' : 'm' }))),
        steps: () => [...look('up', 'p0', 'p1', 'p2'), { setup: true }, { focus: 'd4', ms: 900 }, { line: 0 }, { face: 'hc_averil', to: 'p0' }, { line: 1 }, { face: 'hc_ancel', to: 'hc_averil' }, { line: 2 }, { face: 'hc_averil', to: 'd4' }, { line: 3 }, { enter: 'hc_haldis', from: [5, 10], at: [6, 7] }, ...look('hc_haldis', 'p0', 'p1', 'p2', 'hc_averil', 'hc_ancel'), { face: 'hc_haldis', to: 'p0' }, { line: 4 }, { ask: 5 }] },
      hc_breach: { map: 'boss_postern', place: 'The little door', time: 'Night', zoom: 2.2, talkZoom: 3.2, cast: st => party([5, 7], [4, 8], [6, 8]).concat([averil([7, 6], 'up'), haldis([6, 3], 'down')], H(st).nolan === 'go' ? [] : [nolan(H(st).nolan === 'stand' ? [6, 7] : [3, 6], 'up')],
          [cast('v1', 'Old hand', 'warrior', [3, 3], 'right', Object.assign({ race: 'orc' }, OFF)), cast('v2', 'Old hand', 'berserker', [9, 3], 'left', Object.assign({ race: 'dwarf' }, OFF))]),
        steps: () => [...look('hc_haldis'), { setup: true }, { line: 0 }, { face: 'hc_haldis', to: 'p0' }, { line: 1 }, { line: 2 }, { line: 3 }, { face: 'hc_averil', to: 'hc_haldis' }, { line: 4 }, { enter: 'v1', from: [3, 3], at: [5, 4], wait: false }, { enter: 'v2', from: [9, 3], at: [7, 4] }, { ask: 5 }] },
      hc_after: { map: 'boss_postern_dawn', place: 'Hollowcrest', time: 'Dawn', zoom: 2.2, talkZoom: 3.2, cast: st => party([5, 6], [4, 7], [6, 7]).concat([averil([8, 5], 'left'), nolan([6, 3], 'down'), haldis(H(st).haldis === false ? [6, 4] : [5, 4], 'down', H(st).haldis === false ? { pose: 'lie' } : null), cast('hc_ancel', 'Sister Ancel Varr', 'inquisitor', [3, 6], 'right', F), cast('x1', 'Runaway', 'squire', [8, 9], 'up'), cast('x2', 'Runaway', 'archer', [3, 9], 'up', F)]),
        steps: () => [{ setup: true }, ...look('hc_haldis'), { line: 0 }, { face: 'hc_nolan', to: 'p0' }, ...look('hc_nolan'), { line: 1 }, ...look('hc_haldis'), { line: 2 }, ...look('down'), { focus: 'x1', ms: 700 }, { line: 3 }, { face: 'hc_ancel', to: 'p0' }, { face: 'p0', to: 'hc_ancel' }, { line: 4 }, { face: 'p0', to: 'hc_nolan' }, { ask: 5 }] }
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
