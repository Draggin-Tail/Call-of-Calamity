/* The relic chapter, phase 2: the silver moth (design/heralds_and_vigil.md, "Round 11").
   The chapter starts by itself. From leader level 40 the road gives way under the party, whoever they serve and wherever they are; win or lose, they come out
   with a small silver moth. The next time they sleep, or sit down for a cup, they black out and wake inside a dream. That is what the three secret powers feel:
   each comes in turn, in private, gives its name at last, and asks. What each one leaves out, the moth shows in a dream the same night.
   Then the player answers: one of the three, or nobody, and then their people come for the moth on the road until there is an answer.
   Notes that the player must never be told: who leans on the relics, and that each of the three is only telling half of it.
   State: st.world.moth = { state: 'fell' | 'held' | 'woke', day, lost, sleep, last, seen: { side: answer }, none: day, hunt: day, n, by, kept | given }
          st.world.secret = { side, rank, day }: the secret rank, beside the land rank and apart from it. */
(function () {
  function go() {
    const C = window.GAME_CAMPAIGN, S = window.GAME_SAVE, D = window.GAME_DATA;
    if (!C || !S || !D || !C.STRANGER_KIT || !D.maps.dgm_muster_below_3 || !D.maps.scn_cellar || !D.maps.scn_chapel || !D.maps.scn_crossroads) return false;
    if (C.MOTH) return true;
    const { person, regard, said, otherDue, town } = C.STRANGER_KIT;
    const K = C.MOTH = { level: 40, sleepBy: 3, gap: 2, hunt: 8, ask: 10 };   // sleepBy: days until they fall asleep on the road if they never stop; gap: days between two visits; hunt: days between two tries for the moth; ask: days until the question comes again after "nobody"
    const day = st => st.world.day, M = st => st.world.moth || null, mv = st => st.world.moves || (st.world.moves = { crossed: {}, fired: {}, cancelled: {}, pending: null });
    const SIDES = ['keepers', 'vigil', 'heralds'], seen = st => Object.keys(M(st).seen || {}), woke = st => !!M(st) && M(st).state === 'woke';
    const next = st => SIDES.filter(f => !(M(st).seen || {})[f]).sort((a, b) => C.regard(st, b) - C.regard(st, a))[0];   // who thinks best of you comes first
    const call = (st, id) => { const m = mv(st); delete m.fired[id]; m.crossed[id] = day(st); if (!m.pending) m.pending = id; };   // straight on to the next beat
    const then = (st, id) => { M(st).then = id; };   // the same, from inside an answer: chooseMove clears what is pending when the answer is done
    { const ch0 = C.chooseMove; C.chooseMove = function (st) { const r = ch0.apply(this, arguments), m = M(st); if (m && m.then) { const id = m.then; delete m.then; if (r && r.ok) call(st, id); } return r; }; }

    person('rm_party', 'Your party', { primary: 'squire', sex: 'm', race: 'human' }); person('rm_sitter', 'The Night-Sitter', { primary: 'banshee' });
    person('rm_teague', 'Teague Rowe'); person('rm_averil', 'Averil Linden'); person('rm_aldous', 'Brother Aldous Wray'); person('rm_dunmore', 'Dunmore the Hand');
    person('rm_plum', 'Plum Coat', { primary: 'rogue', sex: 'm', race: 'human' }); person('rm_bearer', 'Lantern-Bearer'); person('rm_hood', 'Ash Hood'); person('rm_moth', 'The silver moth', { primary: 'apprentice', sex: 'm', race: 'human' });
    const P = (who, text) => ({ who: 'rm_' + who, text });
    const A = (id, label, by, lines, more, hint) => ({ id, label, by, lines, more, hint });
    function beat(id, who, X) {
      C.MOVES.push({ id, who: 'rm_' + who, at: null, stranger: true, urgent: true, small: !!X.small, trip: X.trip, setup: X.setup, lines: X.lines, view: X.view, options: X.answers.map(a => ({ id: a.id, label: a.label, hint: a.hint || null, if: a.if,
        go: st => { const r = a.more ? a.more(st) : null; regard(st, a.by); return said(typeof a.lines === 'function' ? a.lines(st) : a.lines, r); } })) });
    }
    const pay = (st, share) => { const g = Math.round(C.goldFor(S.leaderLevel(st)) * share / 5) * 5; st.inventory.gold += g; return { gold: g }; };
    function fight(st, enc, text) {
      const at = st.world.location, lv = S.leaderLevel(st); Object.assign(enc, { rec: lv, objective: enc.objective || null, once: false, wander: true, reward: { xp: 70 + 14 * lv, gold: 15 + 5 * lv } });
      st.world.wander = { kind: 'fight', region: C.NODES[at].region, from: at, to: at, day: day(st), enc, text }; C.ENCOUNTERS.wander = enc;
    }

    K.kit = { call, then, fight };   // for the quests that follow (vigil_road.js)

    // ===== 1. the road gives way =====
    beat('rm_fall', 'sitter', { trip: st => S.leaderLevel(st) >= K.level && (!M(st) || (M(st).state === 'fell' && !st.world.wander)) && !otherDue(st),
      setup: 'There is no warning. The road is a road, and then it is a hole with the sky at the top of it. You land on swept stone. Nobody has swept it in a thousand years, and it is clean.',
      lines: ['It is a long hall, with graves set into the floor in rows. Somebody was very careful about the spacing. At the far end something small and silver is lying on the altar.',
        P('sitter', 'Hush. Hush, now. They are nearly through it.'),
        'The thing by the altar has been sitting up with them for a very long time. She looks at the daylight coming down behind you, and then at what it is falling on. In the rows, one after another, they begin to turn over.',
        P('sitter', 'Oh, what have you done? You have let the morning in.')],
      answers: [A('up', 'Get up.', null, ['There is no climbing back the way you came.'], st => { st.world.moth = { state: 'fell', day: day(st), seen: {} };
        fight(st, { name: 'The Hall Below', map: 'rm_hall', enemyFaction: 'monsters', moth: 'fall', enemies: [{ primary: 'banshee', name: 'The Night-Sitter', sex: 'f' }, { primary: 'ghoul', name: 'One Laid Down' }, { primary: 'ghoul', name: 'One Laid Down' }] }, 'The hall under the road is awake, and the only way out is past it.');
        return { fight: 'The Hall Below', repeat: true }; }, 'A fight.')] });
    { const ae0 = C.applyEncounterResult; C.applyEncounterResult = function (st, encId, opt, res) { const E = C.ENCOUNTERS[encId], how = E && E.moth, out = ae0.apply(this, arguments);
        if (how && M(st) && res) {
          if (st.world.wander && st.world.wander.enc && st.world.wander.enc.moth) st.world.wander = null;   // it is over either way: the moth comes with them
          if (how === 'fall' && M(st).state === 'fell') { Object.assign(M(st), { state: 'held', day: day(st), lost: !res.won }); mv(st).fired.rm_fall = day(st); call(st, 'rm_moth'); }
          if (how === 'hunt' && !res.won) { M(st).taken = 1; call(st, 'rm_back'); }
        } return out; }; }
    beat('rm_moth', 'moth', { small: true, trip: st => !!M(st) && M(st).state === 'held' && !M(st).looked, setup: 'You are out on the road again, in the daylight, with dust in your teeth.',
      view: st => [M(st).lost ? 'You do not remember climbing out. You remember cold hands, and somebody tucking a blanket round you, and being told to lie still. You were not meant to get up again. Something in your fist would not let you sleep.' : 'When the last of them lay down again the hall was only a hall. The steps were behind the altar all along.',
        'You open your hand. It is a moth, made of silver, no longer than the top joint of your thumb. The wings are folded. It is as warm as a coin somebody else has been holding.'],
      lines: ['You open your hand. It is a moth, made of silver. The wings are folded.'],
      answers: [A('keep', 'Put it somewhere safe.', null, ['It goes into the pack, wrapped twice. When you look back, the hole in the road is full of earth, and there is grass on it.'], st => { M(st).looked = 1; return null; })] });

    // ===== 2. the dream: the next sleep, the next cup, or the third night on the road =====
    C.mothSleep = function (st) { const m = M(st); if (!m || m.state !== 'held' || mv(st).pending) return false; m.sleep = 1; m.looked = 1; call(st, 'rm_dream'); return mv(st).pending === 'rm_dream'; };
    beat('rm_dream', 'moth', { trip: st => !!M(st) && M(st).state === 'held' && !!M(st).looked && (!!M(st).sleep || day(st) - M(st).day >= K.sleepBy),
      setup: 'It comes between one breath and the next. The cup, or the blanket, or the road, is there. Then it is not.',
      lines: ['You know this square. You have never been here. There is no wind, and nothing in it makes a sound, and the sky has been left out.',
        'A barefoot man is walking along the edge of it. The people behind him walk in step. Something a good deal taller than he is walks where his shadow ought to be.',
        'A woman holds up a brass lantern. It is the only light here, and it is warm, and you would like to go and stand in it. Nothing it shines on has a shadow.',
        'A man with ink on his cuffs has his back against a door, holding it shut with his whole weight. Somebody on the other side is knocking. They are being very polite about it.',
        'All of them stop. All of them turn round, and look at what is in your hand.'],
      answers: [A('open', 'Open your hand.', { heralds: 2, vigil: 2 }, ['The moth opens its wings. It is only for a moment, and it is like being looked at by a window.', 'You see a cup go over the edge of a table. You see whose hand is under it. Then the square folds up, quite gently, with you inside.']),
        A('shut', 'Close your hand.', { keepers: 4 }, ['You close your hand. You can feel it beating in there like a second pulse.', 'The knocking stops. Whoever it is has heard you. You see a cup go over the edge of a table, and then the dark comes up like water.']),
        A('ask', 'Ask them what they want.', null, ['All three of them answer. They are all saying your name.', 'You see a cup go over the edge of a table. It falls for a very long time, and you go with it.'])].map(a => Object.assign(a, { more: st => { Object.assign(M(st), { state: 'woke', last: day(st) }); then(st, 'rm_wake'); return null; } })) });
    beat('rm_wake', 'party', { small: true, trip: st => woke(st) && !seen(st).length && !M(st).up,
      setup: 'You are on your back. There is a ring of faces over you, and some of them are your own people\'s.',
      lines: [P('party', 'You were gone the whole night. We couldn\'t wake you. We tried water.'),
        'Somebody\'s elbow catches the table. The cup goes over the edge. Your hand is already under it.',
        'Nobody says anything for a moment. Every dog in the place is barking, and the outside of the window is covered in moths.'],
      answers: [A('fine', 'Say you are fine.', null, ['They let you say it. Nobody goes back to bed.', 'By the next day people on the road are talking about it. Nobody knows what it was. Half of them had the same dream.']),
        A('tell', 'Show them the moth.', null, ['They pass it round. It is cold for everyone but you.', 'By the next day people on the road are talking about it. Nobody knows what it was. Half of them had the same dream.'])].map(a => Object.assign(a, { more: st => { M(st).up = 1; M(st).last = day(st); return null; } })) });

    // ===== 3. three visits, the one who thinks best of you first =====
    const WHO = { keepers: 'teague', vigil: 'averil', heralds: 'aldous' };
    function visit(f, X) {
      beat('rm_' + f, WHO[f], { trip: st => woke(st) && !!M(st).up && town(st) && !st.world.secret && next(st) === f && day(st) - (M(st).last || 0) >= K.gap && !otherDue(st), setup: X.setup, lines: X.lines,
        answers: X.answers.map(a => Object.assign(a, { lines: a.lines.concat(X.night), more: st => { M(st).seen[f] = a.id; M(st).last = day(st); return null; } })) });
    }
    visit('keepers', { setup: 'There was a note under your cup: the cellar stair, once the house is asleep. The man at the bottom of it has ink on his cuffs and one candle, and he has not touched the chair he put out for himself.',
      lines: [P('teague', 'My name is Teague Rowe. I have not told that to a stranger in eleven years, so you may judge how I have slept since you fell down that hole.'),
        P('teague', 'What you are carrying is a hinge. There is a door in the world, and something leans on the far side of it. There are others like yours: a bowl, a lamp. Nobody knows how many.'),
        P('teague', 'Each of them can do one thing that nothing ought to be able to do. Yours opens sleep. Somebody could walk a whole city into the same dream with it, and leave them there.'),
        P('teague', 'We are called the Keepers. We find them, and quiet them, and put them where no one will use them again. Not for good ends, either. Particularly not for good ends.')],
      answers: [A('why', 'Why not for good ends?', { keepers: 4 }, [P('teague', 'Because they work. That is the whole trouble with them. You would mend one child with it, and then how would you ever stop?')]),
        A('cost', 'And who pays for that?', { keepers: 2 }, [P('teague', 'People who might have had a miracle, and do not get one. People who ought to be told, and are not. I do not say that we are kind.')]),
        A('want', 'You want me to hand it over.', { keepers: -2 }, [P('teague', 'I want you to want to. I have seen it done the other way.')])],
      night: ['You dream that night of a long shelf with boxes on it. Each one has had a name on it, and each name has been scratched out. One of the boxes is knocking.'] });
    visit('vigil', { setup: 'A brass lantern is burning in the chapel at noon. The woman in cream wool bars the door behind you, gently, and asks whether you have eaten.',
      lines: [P('averil', 'I am Averil Linden. I do not often give it. We are taught to wait until it matters, and now it does.'),
        P('averil', 'There are people who want the dark to have this world, and they are not few. We are the Vigil. We stand in front of them, and we look after whoever is behind us. That is all it is.'),
        P('averil', 'What you found is a holy thing, and it is only asleep. Woken rightly, such things give light. I saw one lamp heal a village in a night. It was my village. My mother had been given up, and she got out of bed and put the kettle on.'),
        P('averil', 'Think what yours could do. No soldier back in the same ditch every time he shuts his eyes. No one afraid of the night. You could give people rest.')],
      answers: [A('use', 'It ought to be used.', { vigil: 6 }, [P('averil', 'Yes. Oh, I did hope that you would say so.')]),
        A('who', 'Who leads you?', { vigil: 3 }, [P('averil', 'The one who carries the lamp. She lost her whole town when she was a girl, in one night, and she has not let another burn since. I would walk into the sea for her.')]),
        A('healed', 'How is your mother now?', { vigil: 3, keepers: 1 }, [P('averil', 'Happy. She sings in the mornings. She never used to sing.'), 'She laughs, and wipes her eyes, and cuts you some more bread.'])],
      night: ['You dream that night of a town in full sun, with every door open. Somebody you lost is standing in one of them, and waves. You wake up happier than you have been in years.', 'It is noon before you think to wonder why it was never evening there.'] });
    visit('heralds', { setup: 'He is waiting where the road leaves town, sitting with his bare feet in the grass and a wooden bowl beside him, as though somebody had told him when you would pass.',
      lines: [P('aldous', 'They call me Brother Aldous. I was only ever a man who could not walk past anybody. Sit, if you like. I am not going to ask you for it.'),
        P('aldous', 'The end is coming. I do not say so to frighten you. Nobody need be frightened. This bowl takes that away, and whatever else hurts, and people are so much easier afterward.'),
        'Somebody has been leaning on the barrels by the road the whole time. He straightens up now: a big man, with a hand that has been broken and set badly.',
        P('dunmore', 'He\'ll go on like that till morning. I\'m Dunmore. I\'ll say it plain, because he won\'t. It\'s all coming down. Crowns, temples, the whole bloody lot. We\'re the Heralds, and we\'re the ones holding the door for it.'),
        P('dunmore', 'After, there\'s them that kneel and them that get knelt to. That moth could put a king to sleep, and you\'d say when he wakes. Bring it in with us and you\'ll never bend your neck to a living soul again.')],
      answers: [A('power', 'Go on.', { heralds: 6 }, [P('dunmore', 'Knew it. I can always tell. There\'s a look people get when somebody finally makes \'em an honest offer.')]),
        A('rest', 'And everybody else?', { heralds: -1, keepers: 2 }, [P('dunmore', 'What about \'em? They won\'t feel it. That\'s what he\'s for.'), 'Brother Aldous nods, kindly, as if somebody had praised his cooking.']),
        A('aldous', 'Ask Brother Aldous if this is what he wants.', { heralds: 1, vigil: 1 }, ['All the gentleness goes out of his face at once. What is left is an old man, and he is terrified.', P('aldous', 'Run.'), 'Dunmore puts the broken hand on his shoulder. The smile comes back.', P('aldous', 'Of course it is. Sit a little longer. You must be so tired.')])],
      night: ['You dream that night that you are sitting in a high place. Everyone you have ever known is on their knees below you, in rows. None of them is afraid. None of them is anything.', 'Behind your chair, something is breathing.'] });

    // ===== 4. the answer =====
    const RANK = { keepers: 'Tender', vigil: 'Watcher', heralds: 'Listener' }, RANK2 = { vigil: 'Sentinel' };   // the second rank, where its story is written (hollowcrest.js)
    C.SECRET_RANKS = { keepers: ['Tender', 'Steward', 'Keeper', 'Elder Keeper'], vigil: ['Watcher', 'Sentinel', 'Sealbearer', 'Lightbearer'], heralds: ['Listener', 'Crier', 'Herald', 'Hand of the Saint'] };
    C.secret = st => st.world.secret || null;
    const join = f => st => { st.world.secret = { side: f, rank: 1, day: Math.max(1, day(st)) }; M(st).last = day(st); then(st, 'rm_give'); return null; };
    beat('rm_answer', 'moth', { small: true, trip: st => woke(st) && !st.world.secret && seen(st).length === 3 && (M(st).none ? day(st) - M(st).none >= K.ask : day(st) - (M(st).last || 0) >= K.gap) && !otherDue(st),
      setup: 'The moth has got out of your pack by itself. It is sitting on the back of your hand. One wing is a little further open than it was.',
      view: st => [M(st).none ? 'They are still waiting to hear from you, all three of them. It is getting harder to sleep.' : 'Three people are waiting to hear from you. Each of them told you something true. Each time, in the night, the moth showed you something they had not said.'],
      lines: ['Three people are waiting to hear from you.'],
      answers: [A('keepers', 'Send word to Teague Rowe.', { keepers: 15, vigil: -5, heralds: -5 }, ['He sits down on the cellar stair when he sees you.', P('teague', 'I had a speech ready. It was not very good.'), 'There is no oath. He pins a plain pewter ring on the inside of your collar, where it will not show.', P('teague', 'Tender. It is what we call the new ones. You will tell nobody: not your lord, and not your mother.')], join('keepers'), 'The Keepers hide the relics so that nobody can use them. The other two will know you chose.'),
        A('vigil', 'Send word to Averil Linden.', { vigil: 15, keepers: -5, heralds: -5 }, ['She lights a second lantern from the first, and puts it into your hands, and keeps her own hands round yours for a moment.', P('averil', 'Watcher. That is the whole of the oath. You watch.'), P('averil', 'Say nothing of it out there. It is not for shame. There are men who would burn down a house to get at one of us.')], join('vigil'), 'The Vigil wakes the relics, to heal people and to stand against the dark. The other two will know you chose.'),
        A('heralds', 'Send word to Brother Aldous.', { heralds: 15, keepers: -5, vigil: -5 }, ['Brother Aldous washes your feet. It is Dunmore who takes hold of your wrist, and presses a thumb of wet ash to the inside of it.', P('dunmore', 'Listener. You do as you\'re told and you keep your mouth shut. Do it well, and one day there\'ll be a whole city doing the same for you.'), 'The ash will not wash off. You can only see it when you look for it.'], join('heralds'), 'The Heralds serve the end, and mean to rule what it leaves. The other two will know you chose.'),
        A('none', 'Send word to nobody.', { keepers: -2, vigil: -2, heralds: -2 }, ['You write nothing and you send nothing. The moth folds its wings.', 'You have the feeling that something has just been decided, in three different rooms.'], st => { M(st).none = Math.max(1, day(st)); return { repeat: true }; }, 'You keep the moth. They will come for it, and you can still answer later.')] });
    beat('rm_give', 'moth', { small: true, trip: st => !!st.world.secret && !M(st).kept && !M(st).given, setup: 'There is the matter of the moth.',
      view: st => ({ keepers: [P('teague', 'I should like to take it tonight, before either of us grows fond of it. I will not reach for it. If you would rather carry it a while, then carry it, and sleep as little as you can.')],
        vigil: [P('averil', 'She will want to see it. I could carry it to her tonight, if you would trust me with it. If you cannot put it down yet, I do understand. I have seen people hold the lamp.')],
        heralds: [P('dunmore', 'I could take it off you. I\'m asking, which ought to tell you how well he thinks of you. Hand it in and it\'s remembered. Hang on to it, if you like the weight. But if you lose it, I\'ll want to know which hand you lost it with.')] })[st.world.secret.side],
      lines: ['There is the matter of the moth.'],
      answers: [A('give', 'Hand it over.', null, st => ['It does not want to leave your hand. You have to lift the feet one at a time.', 'You sleep that night, and there is nothing in it at all. In the morning there is a purse on the sill, and word that you will be sent for.'], st => { M(st).given = st.world.secret.side; regard(st, { [st.world.secret.side]: 10 }); return pay(st, 4); }, 'It counts for your side.'),
        A('keep', 'Keep it for now.', null, ['Nobody argues. Nobody looks surprised, either.', 'You will be sent for. Until then the other two know what you are carrying.'], st => { M(st).kept = Math.max(1, day(st)); return null; }, 'The other two will go on trying for it.')] });

    // ===== 5. whoever holds the moth is hunted for it =====
    const HUNT = { keepers: { who: 'plum', name: 'Plum Coat', foes: ['rogue', 'sentinel', 'enchanter'], lines: ['Three men in plum coats are standing across the road. They have moved a fallen branch out of the way first, so that nobody will trip.', P('plum', 'You will have a good night\'s sleep again. I can promise you that much. Please put it down.')] },
      vigil: { who: 'bearer', name: 'Lantern-Bearer', foes: ['warrior', 'cleric', 'archer'], lines: ['There are lanterns on the road ahead, in broad day.', P('bearer', 'People are dying in the dark, and you are keeping a light in a sack. We cannot let you. I am truly sorry.')] },
      heralds: { who: 'hood', name: 'Ash Hood', foes: ['warrior', 'rogue', 'apprentice'], lines: ['Men in ash-colored hoods get up out of the ditch on both sides of you. One of them was asleep.', P('hood', 'Dunmore says bring the moth. He never said nothing about bringing you.')] } };
    const after = st => { const m = M(st); return m.kept || (!st.world.secret && m.none) || 0; };
    const hunter = st => SIDES.filter(f => !st.world.secret || st.world.secret.side !== f)[(M(st).n || 0) % (st.world.secret ? 2 : 3)];
    beat('rm_hunt', 'moth', { small: true, trip: st => woke(st) && !!after(st) && !M(st).given && day(st) - Math.max(after(st), M(st).hunt || 0) >= K.hunt && !st.world.wander && !otherDue(st),
      setup: 'They let you get almost as far as the first houses.', view: st => HUNT[hunter(st)].lines, lines: ['They want the moth.'],
      answers: [A('stand', 'Stand your ground.', null, ['It is very warm in your pack.'], st => { const m = M(st), f = hunter(st), H = HUNT[f], at = st.world.location; m.by = f; m.n = (m.n || 0) + 1; m.hunt = Math.max(1, day(st)); regard(st, { [f]: -3 });
        fight(st, { name: 'They want the moth', map: C.mapFor(st, C.areaOf(at), at, 'road'), enemyFaction: 'outlaws', moth: 'hunt', enemies: H.foes.map(primary => ({ primary, name: H.name, sex: 'm' })) }, 'They have come for what is in your pack, and they are not going home without it.');
        return { fight: 'They want the moth', repeat: true }; }, 'A fight.'),
        Object.assign(A('talk', 'Ask them to let you pass, this once.', null, ['They look at one another. Somebody has told them about you, and it was not all bad.', 'They stand aside. They do not say that they will do it twice.'], st => { const m = M(st); m.by = hunter(st); m.n = (m.n || 0) + 1; m.hunt = Math.max(1, day(st)); regard(st, { [m.by]: -6 }); return { repeat: true }; }), { if: st => C.regard(st, hunter(st)) >= 15 })] });
    beat('rm_back', 'moth', { small: true, trip: st => woke(st) && !!M(st).taken, setup: 'They took it. You watched them go, and you could not get up.',
      lines: ['In the morning it is on your blanket. Its feet are wet, as if it had walked.'], answers: [A('on', 'Pick it up.', null, ['It is warm.'], st => { delete M(st).taken; return { repeat: true }; })] });

    // ===== the Journal: what the player knows, and no more =====
    C.mothCard = function (st) {
      const m = M(st), s = st.world.secret; if (!m || m.state === 'fell') return null;
      const names = { keepers: 'Teague Rowe and the Keepers', vigil: 'Averil Linden and the Vigil', heralds: 'Brother Aldous and the Heralds' };
      if (s) return { title: ((s.rank || 1) > 1 && RANK2[s.side] || RANK[s.side]) + ', in secret', text: 'You have given your word to ' + names[s.side] + '. ' + (m.given ? 'They have the silver moth. ' : 'You still carry the silver moth, and the other two want it. ') + ((C.secretNext && C.secretNext(st)) || 'You will be sent for.') };
      const v = SIDES.filter(f => m.seen[f]).map(f => names[f]);
      return { title: 'The silver moth', text: m.state === 'held' ? 'It came out of the hall under the road with you. It is always warm. You have not slept since.' : !v.length ? 'You dreamed, and it came true. People are talking about it on the road, and somebody will have heard.' : v.length < 3 ? 'They know you have it. You have heard from ' + v.join(', and from ') + '. They will not be the last.' : 'You have heard from ' + v.join(', from ') + '. ' + (m.none ? 'You have not answered, and they are done waiting politely.' : 'They are waiting for your answer.') };
    };

    // ===== the staging =====
    D.maps.rm_hall = Object.assign({}, D.maps.dgm_muster_below_3, { name: 'The Hall Below', staged: true }); delete D.maps.rm_hall.dungeon; delete D.maps.rm_hall.pool;
    const all = ['p0', 'p1', 'p2'], look = (to, ids) => (ids || all).map(f => ({ face: f, to })), party = (a, b, c, off) => [[0, a], [1, b], [2, c]].map(([i, at]) => Object.assign({ party: i, at }, off ? { off: true } : {}));
    const cast = (id, name, primary, at, face, more) => Object.assign({ id, name, primary, sex: 'm', race: 'human', team: 'E', at, face }, more || {});
    const talk = who => [{ setup: true }, ...look(who), { face: who, to: 'p0' }, { line: 0 }, { line: 1 }, { line: 2 }, { ask: 3 }];
    Object.entries({
      rm_fall: { map: 'rm_hall', place: 'Under the road', time: 'Midday', cast: party([6, 9], [5, 10], [7, 10]).concat([cast('rm_sitter', 'The Night-Sitter', 'banshee', [6, 2], 'down', { sex: 'f' }), cast('g1', 'One Laid Down', 'ghoul', [4, 4], 'down', { off: true }), cast('g2', 'One Laid Down', 'ghoul', [8, 4], 'down', { off: true })]),
        steps: () => [...look('rm_sitter'), { setup: true }, { line: 0 }, { line: 1 }, { line: 2 }, { enter: 'g1', from: [4, 4], at: [5, 6] }, { enter: 'g2', from: [8, 4], at: [7, 6] }, { emote: 'p0', mark: '!' }, { ask: 3 }] },
      rm_dream: { map: 'scn_old_town', place: 'A square', time: 'Night', zoom: 2.4, talkZoom: 3, cast: [{ party: 0, at: [6, 9] }, cast('bare', 'The barefoot man', 'cleric', [7, 11], 'right'), cast('w1', 'Somebody', 'squire', [6, 11], 'right'), cast('w2', 'Somebody', 'acolyte', [5, 11], 'right', { sex: 'f' }), cast('lamp', 'The lantern woman', 'archer', [9, 7], 'down', { sex: 'f' }), cast('ink', 'The quiet scholar', 'enchanter', [6, 4], 'down')],
        steps: () => [{ setup: true }, { line: 0 }, { face: 'p0', to: 'bare' }, { walk: 'bare', to: [9, 11], wait: false }, { walk: 'w1', to: [8, 11], wait: false }, { walk: 'w2', to: [7, 11] }, { line: 1 }, { face: 'p0', to: 'lamp' }, { line: 2 }, { face: 'p0', to: 'ink' }, { line: 3 }, ...['bare', 'w1', 'w2', 'lamp', 'ink'].map(f => ({ face: f, to: 'p0' })), { wait: 600 }, { ask: 4 }] },
      rm_keepers: { map: 'scn_cellar', place: 'A cellar', time: 'Night', cast: party([4, 7], [3, 8], [5, 8]).concat([cast('rm_teague', 'Teague Rowe', 'enchanter', [4, 4], 'down')]), steps: () => talk('rm_teague') },
      rm_vigil: { map: 'scn_chapel', place: 'A chapel', time: 'Midday', cast: party([5, 9], [4, 11], [6, 11]).concat([cast('rm_averil', 'Averil Linden', 'archer', [5, 6], 'down', { sex: 'f' })]), steps: () => talk('rm_averil') },
      rm_heralds: { map: 'scn_crossroads', place: 'The edge of town', time: 'Dusk', zoom: 2.4, talkZoom: 3.4, cast: party([2, 6], [1, 6], [1, 5]).concat([cast('rm_aldous', 'Brother Aldous Wray', 'cleric', [4, 5], 'left'), cast('rm_dunmore', 'Dunmore the Hand', 'blood_knight', [5, 2], 'down', { off: true })]),
        steps: () => [{ setup: true }, ...look('rm_aldous'), { face: 'rm_aldous', to: 'p0' }, { line: 0 }, { line: 1 }, { enter: 'rm_dunmore', from: [5, 2], at: [5, 4] }, ...look('rm_dunmore'), { face: 'rm_dunmore', to: 'p0' }, { line: 2 }, { line: 3 }, { ask: 4 }] }
    }).forEach(([id, sc]) => { C.SCENES[id] = Object.assign({ move: true }, sc); });

    C.validateMoth = function () {
      const p = [], L = C.MOVES.filter(m => /^rm_/.test(m.id)), early = ['rm_fall', 'rm_moth', 'rm_dream', 'rm_wake'];
      L.forEach(m => { if (!!m.small === !!C.SCENES[m.id]) p.push(m.id + ': small talk or acted scene, one of the two'); m.lines.forEach(l => { if (l.who && !C.SPEAKERS[l.who]) p.push(m.id + ': who is ' + l.who); });
        const t = [m.setup].concat(m.lines.map(l => l.text || l), m.options.map(o => o.label + ' ' + (o.hint || ''))).join(' ');
        if (/\b(angels?|demons?|calamity|possess\w*|ancients?)\b/i.test(t) || (early.includes(m.id) && /\b(heralds?|vigil|keepers?|aldous|teague|averil|dunmore)\b/i.test(t))) p.push(m.id + ': says too much'); });
      return p;
    };
    return true;
  }
  if (!go()) { let n = 0; (function wait() { if (go()) return; if (++n < 600 && typeof setTimeout === 'function') setTimeout(wait, 25); })(); }
})();
