/* The relic chapter: the raid on Wick House (design/unbroken_ring_quest.md, "The raid"), between the Vigil's third quest and its fourth.
   The Vigil's own house: a good supper, then the Heralds are inside it, and no door was broken. The Ash Token is taken. The seed is left on the table, in its box, with the lid shut.
   Averil let them in. NOTHING HERE MAY SAY SO: the player learns only that it was somebody with a key. She was promised that nobody would be hurt, and Lambert dies. She made them leave the seed,
   because it nearly starved her village; nobody in the scenes can explain that, and nobody tries for long. Three people had keys: Seraphine, Haldane, Averil.
   It opens some days after the letter from the Vale (st.world.vale.step 8). unbroken_ring.js goes on from step 5.
   State: st.world.wick = { step: 1 asked home, 2 the raid, 3 the door, 4 Lambert is dying, 5 over, suspect: 'rhys' | 'averil' | 'seraphine' | 'none', wrote: 'you' | 'averil' | 'none', lost, last, did } */
(function () {
  function go() {
    const C = window.GAME_CAMPAIGN, S = window.GAME_SAVE, D = window.GAME_DATA;
    if (!C || !S || !D || !C.VALE || !C.MOTH || !C.STRANGER_KIT || !C.reveal || !C.NODES.ploughmans_ford || !C.EDGES || !D.maps.scn_long_table || !D.maps.scn_steward_room) return false;
    if (C.WICK) return true;
    const { person, regard, said, otherDue, town } = C.STRANGER_KIT, { call, then, fight } = C.MOTH.kit, AT = 'wick_house';
    const K = C.WICK = { at: AT, gap: 3 };   // days between the letter and the asking
    const day = st => st.world.day, W = st => st.world.wick || { step: 0, did: {} }, mine = st => st.world.wick || (st.world.wick = { step: 0, did: {} });
    const sworn = st => !!C.secret(st) && C.secret(st).side === 'vigil';

    // ===== the place: hidden until somebody asks you home, no one's, off the road to the ford =====
    { const par = C.NODES.ploughmans_ford; C.NODES[AT] = { name: 'Wick House', region: 'human', area: par.area, type: 'poi', pos: [0.4885, 0.4245], desc: 'A long low house at the end of a lane, with a candle in every window.', hidden: true, owner: 'neutral', links: { ploughmans_ford: 1 } };
      par.links[AT] = 1; C.EDGES.push(['ploughmans_ford', AT, 1]); const rs0 = C.rumourSkip; C.rumourSkip = function (st, id) { return id === AT || rs0.apply(this, arguments); }; }

    person('wk_rhys', 'Captain Rhys Haldane'); person('wk_averil', 'Averil Linden'); person('wk_sera', 'Seraphine Dawnmere'); person('wk_ancel', 'Sister Ancel Varr'); person('wk_maelle', 'Maelle Orrin');
    person('wk_lambert', 'Brother Lambert Quarrie', { primary: 'acolyte', sex: 'm', race: 'human' }); person('wk_dunmore', 'Dunmore the Hand');
    const P = (who, text) => ({ who: 'wk_' + who, text }), A = (id, label, by, lines, more, hint) => ({ id, label, by, lines, more, hint });
    function beat(id, who, X) {
      C.MOVES.push({ id, who: 'wk_' + who, at: X.at === undefined ? AT : X.at, stranger: true, urgent: true, small: !!X.small, trip: X.trip, setup: X.setup, lines: X.lines, view: X.view, options: X.answers.map(a => ({ id: a.id, label: a.label, hint: a.hint || null,
        go: st => { const r = a.more ? a.more(st) : null; mine(st).did[id] = a.id; regard(st, a.by); return said(a.lines, r); } })) });
    }
    const due = (step, lost) => st => sworn(st) && W(st).step === step && (lost ? W(st).lost === lost : !W(st).lost) && !st.world.wander;
    const on = (step, id) => st => { const v = mine(st); v.step = step; v.last = day(st); if (id) then(st, id); return null; };

    // ===== the ground: the hall of the house, at night =====
    (function () {
      const H = 13, X = 13, wall = (x, y) => y < 2 || (x === 0 || x === X - 1) && y < 11, props = {}, put = (k, ...at) => at.forEach(([x, y]) => { props[x + ',' + y] = k; });
      const heights = Array.from({ length: H }, (_, y) => Array.from({ length: X }, (_, x) => wall(x, y) ? 3 : y < 4 ? 1 : 0));
      for (let y = 0; y < H; y++) for (let x = 0; x < X; x++) if (wall(x, y)) put('h', [x, y]);
      put('f', [3, 2], [9, 2]); put('c', [1, 6], [11, 9]); put('b', [1, 10], [11, 5]); put('E', [4, 7], [5, 7], [8, 7], [9, 7]);
      D.maps.wk_hall = { name: 'The hall of Wick House', theme: 'parlor', asym: true, staged: true, heights, voids: [[0, 12], [12, 12]], props, rocks: Object.keys(props).map(k => k.split(',').map(Number)),
        mood: 'rgba(24,18,44,.36)', backdrop: { top: [12, 10, 24], low: [38, 28, 40], stars: 0 }, glow: [[3, 2, 1.8, 2.8, '255,176,90', .45], [9, 2, 1.8, 2.8, '255,176,90', .45]],
        spawns: { P: [[6, 11], [5, 11], [7, 11], [4, 11], [8, 11], [6, 10], [5, 10], [7, 10]], E: [[6, 3], [4, 4], [8, 4], [5, 5], [7, 5], [3, 5], [9, 5], [6, 5]] } };
      // the locked room under the back stairs, for a scene only
      const h2 = 12, w2 = 10, wall2 = (x, y) => y < 2 || (x === 0 || x === w2 - 1) && y < 9, p2 = {}; for (let y = 0; y < h2; y++) for (let x = 0; x < w2; x++) if (wall2(x, y)) p2[x + ',' + y] = 'h';
      Object.assign(p2, { '2,2': 'f', '7,2': 'f', '4,2': 'E', '5,2': 'E', '1,2': 'b', '8,4': 'c', '1,6': 'c' });
      D.maps.wk_store = { name: 'Under the back stairs', theme: 'parlor', furn: { '4,2': { way: 'q', a: false, z: true, set: 'ledger' }, '5,2': { way: 'q', a: true, z: false, set: 'ledger' } }, asym: true, staged: true, scene: true, heights: Array.from({ length: h2 }, (_, y) => Array.from({ length: w2 }, (_, x) => wall2(x, y) ? 3 : 0)), voids: [[0, 11], [9, 11]], props: p2, rocks: Object.keys(p2).map(k => k.split(',').map(Number)),
        mood: 'rgba(24,18,44,.36)', backdrop: { top: [12, 10, 24], low: [38, 28, 40], stars: 0 }, glow: [[2, 2, 1.8, 2.8, '255,176,90', .45], [7, 2, 1.8, 2.8, '255,176,90', .45]],
        spawns: { P: [[4, 10], [5, 10], [3, 10], [6, 10], [4, 11], [5, 11], [3, 11], [6, 11]], E: [[4, 5], [5, 5], [3, 5], [6, 5], [4, 4], [5, 4], [3, 4], [6, 4]] } };
    })();

    // ===== the fight =====
    const copy = o => JSON.parse(JSON.stringify(o)), hood = (primary, sex) => ({ primary, name: 'Ash Hood', sex });
    const FIGHTS = {
      hall: { step: 2, to: 3, won: 'wk_door', again: 'wk_night_again', pay: 1.5, text: 'Dunmore the Hand is standing at the top of the hall, between you and the back stairs, and he does not seem to be in a hurry. Put him down.',
        enc: () => ({ name: 'The Raid on Wick House', map: 'wk_hall', enemyFaction: 'outlaws', ease: { hp: 1.2, power: 1.25 }, objective: { type: 'leader', leader: 0, label: 'Beat Dunmore the Hand' },
          extras: { chief: { hp: 3, power: 1.5, firm: true }, spawns: [{ from: 2, every: 3, count: 1, side: 'top', kinds: ['rogue', 'archer'], name: 'Ash Hood', say: 'Another one comes down the back stairs, with soot on her hands.' }] },
          enemies: [{ primary: 'warlord', name: 'Dunmore the Hand', sex: 'm', race: 'human' }, hood('warrior', 'm'), hood('rogue', 'f'), hood('necro', 'm'), hood('archer', 'f')] }) }
    };
    const begin = id => st => { const F = FIGHTS[id], e = F.enc(st); fight(st, Object.assign({ wick: id, small: true }, copy(e)), F.text); if (F.pay) { const r = C.ENCOUNTERS.wander.reward; r.xp = Math.round(r.xp * F.pay); r.gold = Math.round(r.gold * F.pay); } return { fight: e.name, repeat: true }; };
    { const ae0 = C.applyEncounterResult; C.applyEncounterResult = function (st, encId, opt, res) {
        const E = C.ENCOUNTERS[encId], id = E && E.wick, out = ae0.apply(this, arguments); if (!id || !res) return out;
        const F = FIGHTS[id], v = mine(st); if (st.world.wander && st.world.wander.enc && st.world.wander.enc.wick) st.world.wander = null;
        if (v.step !== F.step) return out; v.last = day(st);
        if (res.won) { v.step = F.to; delete v.lost; regard(st, { vigil: 8, heralds: -6 }); call(st, F.won); } else { v.lost = id; call(st, F.again); }
        return out; }; }

    // ===== 0. asked home, in any town or village of the human land =====
    beat('wk_ask', 'rhys', { small: true, at: null, trip: st => sworn(st) && !st.world.wick && !!st.world.vale && st.world.vale.step >= 8 && day(st) - (st.world.vale.last || 0) >= K.gap && town(st) && C.NODES[st.world.location].region === 'human' && !st.world.wander && !otherDue(st),
      setup: 'Captain Haldane is standing in the road with his hat in his hands. He looks like a man who has been told to ask you something, and has been putting it off.',
      lines: [P('rhys', 'You have brought us two of them now. It has been pointed out to me that you have never once been asked home.'),
        P('rhys', 'We have a house. It is at the end of a lane past the Ploughman\'s Ford, and there is always somebody up. I ought not to tell you even that much. She says that I am to tell you there will be a pie.'),
        P('averil', 'It is a very good pie.')],
      answers: [A('yes', 'Then we had better come.', { vigil: 4 }, [P('rhys', 'Good. Do not bring anything. Maelle counts the spoons as it is.')], lead), A('pie', 'What sort of pie?', { vigil: 3 }, [P('rhys', 'I am a captain of the watch. I do not discuss the pie.'), 'You have never seen him so nearly smile.'], lead)] });
    function lead(st) { on(1)(st); C.reveal(st, AT); C.discoverRoute(st, st.world.location, AT); return null; }

    // ===== 1. supper =====
    beat('wk_supper', 'lambert', { trip: due(1),
      setup: 'There is a candle in every window. Inside there are boots by the door and somebody singing in the kitchen, and the whole house smells of onions. It is the first place in a long while where nobody has wanted anything from you.',
      lines: [P('maelle', 'You are late! No, you are not. Sit down. That was Jem\'s chair, and it wants sitting in.'),
        'She laughs when she says it. She laughs at most things now. Nobody else does, just for a moment, and then Seraphine passes the bread.',
        P('ancel', 'I have been reading about the Vale. I had written a sermon on it. I have thrown it away.'),
        P('lambert', 'Ah. You were there, then. Good. How do you spell Pennick? I am Lambert, I do the book. Everybody we were too late for. Names, and where, and when. I do not hold with saying "many".'),
        P('rhys', 'He has four thousand, one hundred and six. He will tell you about any of them. Do not ask him about any of them, or the pie will get cold.'),
        P('sera', 'And do you know what I think, when I see him at it? I think, one day that book will be finished. He will close it, and he will not have to open it again.'),
        P('lambert', 'I should like that. I should have to learn to fish.')],
      answers: [A('name', 'Ask him to read you one.', { vigil: 4, keepers: 2 }, ['He does not need to look. "Ada Corbel, Fernhill, the second of March. She was eighty-one, and she kept geese, and we came on the third." He butters his bread. "There. Now there is one more person who knows about the geese."'], night),
        A('keys', 'Where do you keep the relics?', { vigil: 1, heralds: 1 }, [P('rhys', 'Under the back stairs, behind three locks. She has one key, I have another, and Averil has the third.'), P('averil', 'I keep mine in my boot. It is extremely uncomfortable.'), 'Everybody laughs. It is a good evening. You will go on remembering that it was.'], night),
        A('toast', 'To the end of the book.', { vigil: 5 }, ['They all get up for that. Maelle has to be told what it was for. Averil drinks hers quickly, and goes out to see to the dog.'], night)] });
    function night(st) { return on(2, 'wk_night')(st); }

    // ===== 2. the raid =====
    beat('wk_night', 'dunmore', { trip: due(2),
      setup: 'You wake up because it is quiet. The dog is not barking. Somebody has put out the candles in the windows, one after another, all the way along the front of the house.',
      lines: ['There are men in the hall, in grey. They have wiped their boots. The front door is standing open behind them, and there is not a mark on it.',
        P('dunmore', 'There you are. I told them you\'d be a light sleeper. Nobody\'s to shout, now. There\'s people trying to get some rest.'),
        P('rhys', 'How did you get into this house?'),
        P('dunmore', 'Same as you did, Captain. Somebody was good enough to leave it on the latch.'),
        'Somewhere at the back of the house, something heavy falls over. He does not turn his head.',
        P('dunmore', 'I\'ve only to stand here a while. I don\'t mind what we do with it. We could talk.')],
      answers: [A('fight', 'Go through him.', { vigil: 4 }, [P('dunmore', 'Ah, well. I did offer.')], begin('hall'), 'A fight. Beat Dunmore.'),
        A('who', 'Who left it on the latch?', { vigil: 2 }, [P('dunmore', 'Now, that would be telling. They were ever so upset about it, if that\'s a help to you.'), 'He puts down his lantern, quite gently, where nobody will kick it over.'], begin('hall'), 'A fight. Beat Dunmore.')] });
    beat('wk_night_again', 'rhys', { small: true, trip: due(2, 'hall'), setup: 'You are in the kitchen, with the big table against the door. Maelle is holding a pan. Somebody has tied up your head with a tea towel.',
      lines: [P('rhys', 'They are still in the hall. He has sat down. I can hear him telling somebody a story.'), P('rhys', 'I have not seen Lambert. I have not seen Lambert since supper.')],
      answers: [A('go', 'Move the table.', { vigil: 3 }, [P('rhys', 'Yes. I was hoping that somebody would say so.')], begin('hall'), 'A fight. Beat Dunmore.')] });

    // ===== 3. the open door =====
    beat('wk_door', 'rhys', { trip: due(3),
      setup: 'Dunmore goes down, and then he gets up again, which he should not be able to do. He picks up his lantern. "That\'s long enough," he says to the others, and they go out by the front, and he shuts the door after them so that it does not bang.',
      lines: ['The room under the back stairs is open. There are three locks on it. All three have been turned, with keys, by somebody who knew which way they went.',
        P('ancel', 'It is gone. The token is gone. But look. Look at this!'),
        'The acorn locket is on the table, in its box. The box has been opened, and somebody has shut it again. They have even done up the little hook.',
        P('sera', 'They had it in their hands. They had it in their hands, and they left it for us. Why would they do that?'),
        'Nobody can think of a reason. Then Averil says, "Lambert," and gets down on the floor. He is behind the door, with the book under him. He has been hit once, by somebody who did not much care how hard.',
        P('lambert', 'I had the book open. I heard the step, and I thought, oh, that is one of ours. So I said, mind the stair, it is worn.'),
        P('rhys', 'Who was it, Lambert? Did you see who it was?'),
        'But he has closed his eyes. Averil has his head in her lap. She is holding on to his sleeve with both hands.'],
      answers: [A('carry', 'Get him upstairs.', { vigil: 5 }, ['He weighs hardly anything. Averil walks beside him all the way up and holds the lamp, and it shakes so much that Haldane takes it from her.'], on(4, 'wk_keys')),
        A('seed', 'Somebody told them to leave the seed.', { vigil: 1, keepers: 4 }, [P('sera', 'But who would ask for such a thing? And why would they listen?'), 'It is a good question. It stays in the room after everyone has gone up.'], on(4, 'wk_keys'))] });

    // ===== 4. the keys =====
    beat('wk_keys', 'rhys', { small: true, trip: st => due(4)(st) && !W(st).did.wk_keys, setup: 'It is four in the morning. Haldane has put his key on the kitchen table, and he is looking at it as though it might say something.',
      lines: [P('rhys', 'That is mine. It was on my belt, and my belt was on me. I have been over it, and I cannot see how. So I have to ask, and I am sorry for it.'),
        P('sera', 'Mine is round my neck, Rhys. It has not been off since harvest. I gave my word that it would not.'),
        P('averil', 'Mine was in my boot. It is there now. I have looked four times.'),
        P('rhys', 'Three keys, and every one where it should be. Then one of them went for a walk last night, and came home again.'),
        'They all look at you. You are the only one in the room who has never had a key.'],
      answers: [A('rhys', 'You were the first one dressed, Captain.', { vigil: -2 }, [P('rhys', 'Yes. I was. I had thought of that.'), 'He pushes the key across the table to you, and he does not ask for it back.'], suspect('rhys')),
        A('averil', 'Averil went out to the dog.', { vigil: -1, keepers: 1 }, [P('averil', 'I did. He was asleep. I gave him some of the crust.'), 'She does not seem to be angry. She says it as though she were reading it off a card. Then somebody calls down that Lambert is asking for water, and she goes.'], suspect('averil')),
        A('sera', 'Whose idea was it to ask me here?', { vigil: -2, keepers: 3 }, [P('sera', 'Mine. You are quite right to say so.'), 'She is not offended. She takes your hand. Hers is very warm.'], suspect('seraphine')),
        A('none', 'I am not going to guess.', { vigil: 3 }, [P('rhys', 'No. I suppose that is what he would like us all to be doing.'), 'He puts the key away. After that, nobody in the kitchen sits quite as close together as they did.'], suspect('none'))] });
    function suspect(who) { return st => { mine(st).suspect = who; then(st, 'wk_morning'); return null; }; }

    // ===== 5. the book =====
    beat('wk_morning', 'averil', { trip: st => due(4)(st) && !!W(st).did.wk_keys,
      setup: 'They have made him up a bed on the floor of the book-room, because he wanted to be near the book. Brother Lambert dies a little before it gets light. He does not say anything else about the stairs. He asks whether anybody fed the dog. Averil has sat with him all night, and when it is over she goes on sitting there.',
      lines: [P('maelle', 'He did not hurt at the end. Look at him! I think that he looks very well.'),
        P('ancel', 'Maelle. Please. Not now.'),
        P('rhys', 'His book wants doing. Somebody will have to. I do not know where he kept the pens.'),
        P('averil', 'He let me hold the blotter, when I first came here. I was no use. I kept on crying on it. He said that it was what it was for.'),
        P('averil', 'He said that it was one of ours. He was not even frightened. He told them to mind the stair.'),
        'The book is open at a clean line. Four thousand, one hundred and seven.'],
      answers: [A('you', 'Write his name yourself.', { vigil: 4 }, ['You put his name, and the house, and the day. It looks like very little. After a moment you put, "He kept the book." Haldane reads it, and nods, and goes to see about a spade.'], wrote('you')),
        A('averil', 'Give Averil the pen.', { vigil: 3, keepers: 1 }, ['She looks at it for so long that the ink dries, and has to be told to dip it again. She writes his name very carefully. Then she starts another line under it, and stops, and blots it out.', P('averil', 'I spelled something wrong.')], wrote('averil')),
        A('none', 'Leave the line empty for now.', { keepers: 3, vigil: 1 }, [P('ancel', 'He would have hated that.'), 'But nobody picks up the pen. Before you go, you see that somebody has put his spectacles on the page, to keep the place.'], wrote('none'))] });
    function wrote(who) { return st => { mine(st).wrote = who; return on(5)(st); }; }

    { const sn0 = C.secretNext; C.secretNext = function (st) { const s = W(st).step; if (!sworn(st) || !s) return sn0.apply(this, arguments);
        return s === 1 ? 'You have been asked home. Wick House is at the end of a lane past the Ploughman\'s Ford, and it is on your map. There will be a pie.' : s === 2 ? 'There are men in grey in the hall of Wick House.'
          : s < 5 ? 'Somebody opened the door of Wick House from the inside, and Brother Lambert is hurt.' : 'The Ash Token is gone, and Brother Lambert is dead. Somebody with a key let them in. Captain Haldane will send word when there is work for you.'; }; }

    // ===== the staging =====
    const party = (a, b, c) => [a, b, c].map((at, i) => ({ party: i, at })), look = (to, ...ids) => (ids.length ? ids : ['p0', 'p1', 'p2']).map(f => ({ face: f, to })), OFF = { off: true };
    const cast = (id, name, primary, at, face, more) => Object.assign({ id, name, primary, sex: 'm', race: 'human', team: 'E', at, face }, more || {}), she = more => Object.assign({ sex: 'f' }, more);
    const rhys = (at, face, more) => cast('wk_rhys', 'Captain Rhys Haldane', 'warrior', at, face, more), averil = (at, face, more) => cast('wk_averil', 'Averil Linden', 'archer', at, face, she(more)), sera = (at, face, more) => cast('wk_sera', 'Seraphine Dawnmere', 'cleric', at, face, she(more)),
      ancel = (at, face, more) => cast('wk_ancel', 'Sister Ancel Varr', 'inquisitor', at, face, she(more)), maelle = (at, face, more) => cast('wk_maelle', 'Maelle Orrin', 'acolyte', at, face, she(more)), lambert = (at, face, more) => cast('wk_lambert', 'Brother Lambert Quarrie', 'acolyte', at, face, more);
    Object.entries({
      wk_supper: { map: 'scn_long_table', raw: true, place: 'Wick House', time: 'Evening', zoom: 2.2, talkZoom: 3, cast: party([5, 5], [4, 5], [7, 5]).concat([averil([8, 5], 'up'), lambert([5, 3], 'down'), sera([6, 3], 'down'), rhys([7, 3], 'down'), ancel([3, 3], 'down'), maelle([2, 5], 'right')]),
        steps: () => [...look('up', 'p0', 'p1', 'p2'), { setup: true }, { face: 'wk_maelle', to: 'p0' }, { face: 'p0', to: 'wk_maelle' }, { line: 0 }, { line: 1 }, { face: 'p0', to: 'up' }, { line: 2 }, { face: 'wk_lambert', to: 'p0' }, { line: 3 }, { line: 4 }, { face: 'wk_sera', to: 'wk_lambert' }, { line: 5 }, { ask: 6 }] },
      wk_night: { map: 'wk_hall', place: 'Wick House', time: 'Night', zoom: 2, talkZoom: 3, cast: party([6, 9], [5, 10], [7, 10]).concat([rhys([8, 9], 'up'), cast('wk_dunmore', 'Dunmore the Hand', 'warlord', [6, 4], 'down'), cast('h1', 'Ash Hood', 'warrior', [4, 4], 'down'), cast('h2', 'Ash Hood', 'rogue', [8, 4], 'down', she()), cast('h3', 'Ash Hood', 'archer', [5, 3], 'down')]),
        steps: () => [...look('wk_dunmore'), { setup: true }, { line: 0 }, { face: 'wk_dunmore', to: 'p0' }, { line: 1 }, { walk: 'wk_rhys', to: [7, 8] }, { face: 'wk_rhys', to: 'wk_dunmore' }, { line: 2 }, { face: 'wk_dunmore', to: 'wk_rhys' }, { line: 3 }, { emote: 'wk_rhys', mark: '!' }, { line: 4 }, { face: 'wk_dunmore', to: 'p0' }, { ask: 5 }] },
      wk_door: { map: 'wk_store', place: 'Under the back stairs', time: 'Night', zoom: 2.2, talkZoom: 3, cast: party([5, 9], [4, 10], [6, 10]).concat([rhys([7, 8], 'up'), ancel([4, 5], 'up'), sera([3, 6], 'up'), averil([6, 8], 'up'), lambert([7, 5], 'down', { pose: 'lie' })]),
        steps: () => [...look('up', 'p0', 'p1', 'p2'), { setup: true }, { line: 0 }, { face: 'wk_ancel', to: 'p0' }, { line: 1 }, { face: 'wk_ancel', to: 'wk_sera' }, { line: 2 }, { face: 'wk_sera', to: 'wk_ancel' }, { line: 3 }, { walk: 'wk_averil', to: [6, 6] }, { face: 'wk_averil', to: 'wk_lambert' }, { line: 4 }, ...look('wk_lambert', 'p0', 'p1', 'p2', 'wk_rhys', 'wk_sera', 'wk_ancel'), { line: 5 }, { line: 6 }, { ask: 7 }] },
      wk_morning: { map: 'scn_steward_room', raw: true, place: 'The book-room', time: 'Before dawn', zoom: 2.4, talkZoom: 3.2, cast: party([4, 7], [3, 8], [5, 8]).concat([lambert([6, 6], 'down', { pose: 'lie' }), averil([5, 6], 'right'), maelle([7, 7], 'left'), ancel([2, 6], 'right'), rhys([3, 5], 'down')]),
        steps: () => [...look('wk_averil'), { setup: true }, { face: 'wk_maelle', to: 'wk_lambert' }, { line: 0 }, { face: 'wk_ancel', to: 'wk_maelle' }, { line: 1 }, { face: 'wk_rhys', to: 'up' }, { line: 2 }, { line: 3 }, { line: 4 }, { face: 'p0', to: 'up' }, { ask: 5 }] }
    }).forEach(([id, sc]) => { C.SCENES[id] = Object.assign({ move: true }, sc); });

    C.validateWick = function () {
      const p = []; C.MOVES.filter(m => /^wk_/.test(m.id)).forEach(m => { if (!!m.small === !!C.SCENES[m.id]) p.push(m.id + ': small talk or acted scene, one of the two'); m.lines.forEach(l => { if (l.who && !C.SPEAKERS[l.who]) p.push(m.id + ': who is ' + l.who); });
        const t = [m.setup].concat(m.lines.map(l => l.text || l), m.options.map(o => o.label + ' ' + (o.hint || ''))).join(' '); if (/\b(angels?|demons?|calamity|possess\w*|ancients?|heralds?|traitor\w*|betray\w*|colour)\b/i.test(t)) p.push(m.id + ': says too much'); });
      for (const id in FIGHTS) { const e = FIGHTS[id].enc({ world: {} }), m = D.maps[e.map], shut = new Set(m.rocks.concat(m.voids).map(String)); e.enemies.forEach(q => { if (!D.classes[q.primary]) p.push(id + ': no class ' + q.primary); }); m.spawns.P.concat(m.spawns.E).forEach(t => { if (shut.has(String(t))) p.push(id + ': nothing can stand at ' + t); }); }
      return p;
    };
    return true;
  }
  if (!go()) { let n = 0; (function wait() { if (go()) return; if (++n < 600 && typeof setTimeout === 'function') setTimeout(wait, 25); })(); }
})();
