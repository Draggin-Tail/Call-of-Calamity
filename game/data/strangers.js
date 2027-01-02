/* The relic chapter, phase 1: the strangers (design/heralds_and_vigil.md, "Built: the strangers").
   Three secret powers stand behind the story. Before any of them is named, the party keeps meeting their people on the roads and in the towns.
   - They are secret. Nobody out in the world says what they are or who they serve, and neither does the screen: no faction on the title card, no standing
     shown, a plain description for a name. Notes about who is who belong in this comment and nowhere the player can read:
     the man on the stone, the man with the chalk, the barefoot man and the soldier are the Heralds'; the lantern people are the Vigil's;
     the quiet scholar (Teague Rowe, who once walked with the barefoot man as his friend) and the men in plum coats are the Keepers'; the Ash Hoods are the Heralds' inner circle.
   - It is opened by the leader's level, never by a land faction's rank (user, 2027-01-01), and no meeting belongs to a land faction.
   - Each meeting is a Move (intrigue_cast.js): the key ones are acted scenes, the small ones (`small`) a talk over the map (talkScene, shell.js).
     Only one at a time, with some days between, and never while another story scene is due at the same place.
   - What the player does moves how each of the three thinks of them (C.regard): the ordinary standing, under ids no screen lists yet. It decides who comes
     asking when the chapter opens.
   State: st.world.strangers = { last: day of the last meeting, box: 'held' | 'opened' | 'done', boxDay, boxAt, did: { meeting: choice }, ready: day }. */
(function () {
  function go() {
    const C = window.GAME_CAMPAIGN, S = window.GAME_SAVE, D = window.GAME_DATA;
    if (!C || !S || !D || !C.MOVES || !C.SCENES || !C.SPEAKERS || !C.sceneFlow || !C.chooseMove || !C.areaOf || !C.hasTavern || !C.goldFor || !D.maps.scn_kingsway_cross) return false;
    if (C.STRANGERS) return true;
    const K = C.STRANGERS = { sides: ['heralds', 'vigil', 'keepers'], gap: 3,   // days between two meetings
      level: { rl_stone: 10, rl_washing: 13, rl_forget: 16, rl_barefoot: 19, rl_box: 22, rl_box_night: 22, rl_box_given: 22, rl_hoods: 25, rl_hoods_won: 25, rl_gone: 28, rl_chalk: 31, rl_widow: 34, rl_candle: 36, rl_three: 38 } };   // a long lead-in: the chapter itself is late game and opens at 40 (user, 2027-01-01)
    const day = st => st.world.day, mine = st => st.world.strangers || (st.world.strangers = { did: {} }), did = (st, id) => ((st.world.strangers || {}).did || {})[id];
    C.regard = (st, side) => (st.factions.standing || {})[side] || 0;
    const regard = (st, by) => Object.entries(by || {}).forEach(([f, n]) => { st.factions.standing[f] = Math.max(S.RULES.standingMin, Math.min(S.RULES.standingMax, C.regard(st, f) + n)); });   // kept out of the history and off every screen on purpose

    // ---- who they seem to be. look: the class art for one who has none of his own yet ----
    const person = (id, name, look) => { C.SPEAKERS[id] = { full: name, short: name, title: name, look }; };
    person('rl_stone', 'The man on the stone'); person('rl_guard', 'Toll guard', { primary: 'warrior', sex: 'm', race: 'human' });
    person('rl_lamp', 'The lantern woman'); person('rl_lampman', 'The lantern man');
    person('rl_scholar', 'The quiet scholar');
    person('rl_bare', 'The barefoot man'); person('rl_carter', 'The carter', { primary: 'squire', sex: 'm', race: 'human' });
    person('rl_chalk', 'The man with the chalk', { primary: 'apprentice', sex: 'm', race: 'human' }); person('rl_plum', 'The man in the plum coat', { primary: 'rogue', sex: 'm', race: 'human' });
    person('rl_widow', 'The widow', { primary: 'acolyte', sex: 'f', race: 'human' }); person('rl_soldier', 'The soldier who does not flinch', { primary: 'warrior', sex: 'm', race: 'human' });
    person('rl_hood', 'Ash Hood'); person('rl_baker', 'The baker', { primary: 'acolyte', sex: 'f', race: 'human' });
    C.strangerName = id => /^(r[lm]|vr|hc|hv|wk)_/.test(id || '') && C.SPEAKERS[id] ? C.SPEAKERS[id].title : null;

    // ---- when one may come ----
    const TOWN = ['town', 'village', 'market', 'hamlet', 'capital'], here = st => C.NODES[st.world.location] || {};
    const town = st => TOWN.includes(here(st).type), inn = st => town(st) && C.hasTavern(st.world.location), human = st => town(st) && here(st).region === 'human';
    const otherDue = st => { const M = st.world.moves || { fired: {}, cancelled: {} }, at = st.world.location; return C.MOVES.some(m => !m.stranger && M.fired[m.id] === undefined && !M.cancelled[m.id] && (!m.at || m.at === at) && m.trip(st)); };
    const rested = st => { const l = (st.world.strangers || {}).last; return l === undefined || day(st) - l >= K.gap; };
    const due = (id, where, more, soon) => st => (soon || !st.world.moth) /* once the chapter has begun (silver_moth.js) no new stranger comes */ && S.leaderLevel(st) >= K.level[id] && did(st, id) === undefined && where(st) && (!more || more(st)) && (soon || rested(st)) && !otherDue(st);

    const P = (who, text) => ({ who: 'rl_' + who, text });
    const said = (lines, more) => Object.assign({ lines, text: C.lineStrings(lines, true).join(' ') }, more || {});
    // an answer: its id, its words, what each side thinks of it, and the reply
    const A = (id, label, by, lines, more) => ({ id, label, by, lines, more });
    function meet(id, who, X) {
      C.MOVES.push({ id, who: 'rl_' + who, at: X.at || null, stranger: true, urgent: !!X.at || undefined, /* one tied to a place comes before one that can happen anywhere */ small: !!X.small, trip: X.trip, setup: X.setup, lines: X.lines, options: X.answers.map(a => ({ id: a.id, label: a.label, hint: a.hint || null, if: a.if,
        go: st => { const s = mine(st), extra = a.more ? a.more(st) : null; (s.did = s.did || {})[id] = a.id; s.last = day(st); regard(st, a.by); return said(typeof a.lines === 'function' ? a.lines(st) : a.lines, extra); } })) });
    }

    C.STRANGER_KIT = { person, regard, said, otherDue, town, TOWN };   // silver_moth.js goes on from here

    // ===== the meetings, in the order the levels open them =====
    meet('rl_stone', 'stone', { at: 'kingsway_cross', trip: due('rl_stone', () => true),
      setup: 'A man in a patched coat has his ear pressed to the old waystone at the crossroads. People with somewhere to be walk round him.',
      lines: [P('guard', 'That\'s his third day at it. He ain\'t breaking no law. I did look.'),
        P('stone', 'It hums. Put your hand there. No, flat. It hums low, and then it stops, and then the sky breaks. I seen it at home. We\'d a stone on the hill just like it.'),
        P('stone', 'I told \'em. I went door to door and I told \'em. I were the only one stood outside.')],
      answers: [A('listen', 'Put your hand on the stone.', { heralds: 8 }, ['The stone is cold. For a moment there is something in it, lower than a sound, the way a mill can be felt through a floor. Then a cart goes by and it is only a stone.', P('stone', 'There. You went quiet. They all go quiet, and then they say it were the cart.')]),
        A('bread', 'Give him something to eat.', { heralds: 5, vigil: 3 }, ['He eats with one hand. The other stays on the stone.', P('stone', 'That\'s kind, that is. If you hear it stop, don\'t go indoors.')]),
        A('guard', 'Ask the guard to take him somewhere quieter.', { keepers: 6, heralds: -5 }, [P('guard', 'And put him where? He\'ll only walk back. Did it twice already.'), P('stone', 'He\'s right. I did.')])] });

    meet('rl_washing', 'lamp', { small: true, trip: due('rl_washing', town),
      setup: 'There is a fever in the lower houses. Strangers in clean cream wool have set up a wash-house in somebody\'s barn, and a brass lantern burns on the sill in the middle of the day.',
      lines: [P('lamp', 'You have two good arms. That bucket goes to the far bed, and the one beside it comes back empty.'), 'Nobody here asked them to come. Nobody seems to know who did.'],
      answers: [A('carry', 'Carry the water.', { vigil: 8 }, ['You carry water until dark. An old man in the far bed sits up and asks who won the harvest race. His daughter has to go outside.', P('lamp', 'You did not ask what we want for it. People generally do.')]),
        A('ask', 'Ask who sent you here.', { vigil: 1 }, [P('lamp', 'Someone wrote to say there was a fever.'), 'She wrings out a cloth and folds it in three. That seems to be the whole answer.']),
        A('leave', 'Leave them to it.', {}, ['By morning the barn is swept and empty, and the fever has gone with them. They took the lantern and left the buckets.'])] });

    meet('rl_forget', 'scholar', { small: true, trip: due('rl_forget', inn),
      setup: 'A man with ink on his cuffs has taken the other half of your table. He has let his supper go cold, and he has been careful not to look at you.',
      lines: [P('scholar', 'Forgive me. I collect old stones. Where they stand, what is cut on them, whether anyone has been foolish about them.'),
        P('scholar', 'If you should ever come on one that seems to make a sound, I would take it as a kindness if you forgot which one.')],
      answers: [A('agree', 'It is already forgotten.', { keepers: 8 }, [P('scholar', 'Thank you. You would be surprised how few people can do that on purpose.'), 'He pays for both suppers and leaves his own on the plate.']),
        A('why', 'Why would a stone make a sound?', { keepers: 2 }, [P('scholar', 'Damp, usually.'), 'He says it very well. You think he has had to say it often.']),
        A('refuse', 'I will remember what I like.', { keepers: -5, heralds: 3 }, [P('scholar', 'Of course you will.'), 'He writes one short line in a small book, and blots it.'])] });

    meet('rl_barefoot', 'bare', { trip: due('rl_barefoot', human),
      setup: 'A cart has come down on a carter\'s hand. Everyone in the square has an opinion about it, and nobody has a surgeon.',
      lines: [P('carter', 'Don\'t look at it. Don\'t none of you look at it. Is it bad?'),
        'A barefoot man comes through the crowd with a wooden bowl. He kneels in the mud as though it were a good floor, and pours a little water over the hand.',
        P('bare', 'There. Close it for me. Now open it. You will want to rest it a day, and you will not, so mind the left side.'),
        P('bare', 'You have walked further than any of them, I think. May I see to your feet?')],
      answers: [A('accept', 'Let him.', { heralds: 8, keepers: -2 }, ['He looks, and ties a strip of clean rag round one heel. He does not use the bowl.', P('bare', 'Only a blister. I am always glad when it is only a blister.'), 'Then the smile goes, all at once, like a lamp being carried out of a room. He holds on to your foot.', P('bare', 'Do not drink from it. Whatever I say to you, after this, do not drink.'), 'The smile comes back. He does not seem to know that it was gone.']),
        A('pay', 'Offer him a coin for the carter.', { heralds: 4, vigil: 2 }, [P('bare', 'Give it to him. He will lose the day\'s work.'), P('carter', 'I ain\'t losing nothing. Look at it! It don\'t even hurt. It don\'t feel like anything.'), 'His little girl has come running. He pats her head, politely, as you would a neighbor\'s.']),
        A('watch', 'Say no, and watch the bowl.', { keepers: 6 }, ['There was a cupful of water in the bowl when he knelt. There is a cupful of water in it now.', 'There is a small smear of ash on the carter\'s forehead. It was not there before.', P('bare', 'You have careful eyes. We could find a use for those.')])] });

    const pay = (st, share) => { const g = Math.max(5, Math.round(C.goldFor(S.leaderLevel(st)) * share / 5) * 5); st.inventory.gold += g; return { gold: g }; };
    meet('rl_box', 'scholar', { small: true, trip: due('rl_box', inn, st => did(st, 'rl_forget') !== undefined),
      setup: 'The quiet scholar again, in a different inn, in the same seat by the wall. This time he has a box with him, no longer than a hand, tied twice and sealed with black wax.',
      lines: [P('scholar', 'You travel, and you are not followed. I have checked. I need this carried to the next town you come to. Any town. Somebody will ask you for it.'),
        P('scholar', 'I would be obliged if you did not open it. I say so plainly because everyone I have hinted to has opened it.')],
      answers: [A('take', 'Take the box.', { keepers: 4 }, ['It weighs almost nothing. It is cold, and it stays cold in your pack, under two blankets.', P('scholar', 'You will be paid at the other end. Good night.')], st => { const s = mine(st); s.box = 'held'; s.boxDay = day(st); s.boxAt = st.world.location; return null; }),
        A('what', 'Not until I know what is in it.', { keepers: -2 }, [P('scholar', 'Then I shall ask somebody less sensible. It was the right answer, if that is any comfort.')]),
        A('no', 'Find another carrier.', {}, [P('scholar', 'I will. It is only that you would have done it well.')])] });

    const boxed = (...states) => st => states.includes((st.world.strangers || {}).box);
    meet('rl_box_night', 'scholar', { small: true, trip: due('rl_box_night', () => true, st => boxed('held')(st) && day(st) > st.world.strangers.boxDay && st.world.location !== st.world.strangers.boxAt && !inn(st), true),
      setup: 'You have stopped for the night. The box is out of your pack. You do not remember taking it out.',
      lines: ['The cord would only need a knife. The wax would be harder to put back. Nobody is awake but you.'],
      answers: [A('keep', 'Put it back in the pack.', { keepers: 4 }, ['You tie the pack shut, and put your boots on top of it. In the morning the boots are where you left them.']),
        A('open', 'Cut the cord.', { keepers: -8, heralds: 3 }, ['There is a bead inside, black and plain, on a bed of wool. There is a purse beside it, for whoever is waiting, and nothing in writing.', 'You pick up the bead. For as long as you hold it you can remember the name of everyone you ever buried. Then you find you have put it down, and the fire has gone out.', 'You keep the purse. You seal the box again as well as you can.'],
          st => { mine(st).box = 'opened'; return pay(st, 1.25); })] });

    meet('rl_box_given', 'plum', { small: true, trip: due('rl_box_given', inn, st => boxed('held', 'opened')(st) && st.world.location !== st.world.strangers.boxAt, true),
      setup: 'A man in a plum coat falls into step with you before you have found the inn. He has a pewter ring pinned at his collar, and he holds out both hands.',
      lines: [P('plum', 'You have something of ours. It will be cold.'), 'He turns the box to the light and looks at the wax for some time.'],
      answers: [Object.assign(A('whole', 'It has not been opened.', { keepers: 10 }, [P('plum', 'No. It has not.'), 'He looks at you properly for the first time.', P('plum', 'That is rarer than what is in it. This is for your trouble.')], st => { mine(st).box = 'done'; return pay(st, 0.75); }), { if: boxed('held') }),
        Object.assign(A('ask', 'Hand it over. What is it?', { keepers: 4 }, [P('plum', 'Heavy, for its size. We carry it a little way each, so nobody has to carry it far.'), 'He pays you, and walks off the way a man walks with a full cup.'], st => { mine(st).box = 'done'; return pay(st, 0.75); }), { if: boxed('held') }),
        Object.assign(A('admit', 'I opened it.', { keepers: 4 }, [P('plum', 'I know. Your thumb is in the wax.'), P('plum', 'You gave it back, though. Most of them try to keep it. Do you still have the names?'), 'You do. You think you always will.'], st => { mine(st).box = 'done'; return null; }), { if: boxed('opened') }),
        Object.assign(A('lie', 'It has not been opened.', { keepers: -10 }, [P('plum', 'I see.'), 'He does not argue. He takes the box, and wipes it with his sleeve where your hands have been.'], st => { mine(st).box = 'done'; return null; }), { if: boxed('opened') })] });

    // the road fight: it goes in the road-fight slot; a win brings the lantern woman's thanks at once, a loss lets you try again
    function hoods(st) {
      const at = st.world.location, lv = S.leaderLevel(st), area = C.areaOf(at);
      const enc = { name: 'The Ash Hoods', map: C.mapFor(st, area, at, 'road'), rec: lv, enemyFaction: 'outlaws', enemies: [{ primary: 'warrior', name: 'Ash Hood', sex: 'm' }, { primary: 'rogue', name: 'Ash Hood', sex: 'm' }, { primary: 'apprentice', name: 'Ash Hood', sex: 'm' }], objective: null, once: false, wander: true, stranger: 'rl_hoods',
        reward: { xp: 70 + 14 * lv, gold: 15 + 5 * lv } };
      st.world.wander = { kind: 'fight', region: C.NODES[at].region, from: at, to: at, day: day(st), enc, text: 'The lantern people hold the gate end of the road. The rest of the Ash Hoods are yours.' }; C.ENCOUNTERS.wander = enc;
    }
    { const ae0 = C.applyEncounterResult; C.applyEncounterResult = function (st, encId, opt, res) { const E = C.ENCOUNTERS[encId], out = ae0.apply(this, arguments);
        if (E && E.stranger === 'rl_hoods' && res && res.won) { const s = mine(st); s.did.rl_hoods = 'fight'; s.last = day(st); regard(st, { vigil: 8, heralds: -4 }); const M = st.world.moves; if (M) { M.fired.rl_hoods = day(st); if (!M.pending) { M.crossed.rl_hoods_won = day(st); M.pending = 'rl_hoods_won'; } } }
        return out; }; }
    meet('rl_hoods', 'lamp', { trip: due('rl_hoods', human),
      setup: 'Dusk, on the road outside the gate. Two lantern people have put their backs to a cart. Men in ash-colored hoods stand across the road from them, and none of the men is in a hurry.',
      lines: [P('hood', 'We only want the one in the cart. He drank, so he\'s ours. That\'s how it goes.'), P('lamp', 'He is not anybody\'s. He came to us on his hands and knees and asked us to hide him.'),
        'Something under the cart\'s canvas is trying very hard to breathe quietly.', P('hood', 'You there. Walk round. Or don\'t. We ain\'t had any fun since Tuesday.')],
      answers: [Object.assign(A('fight', 'Stand with the lantern people.', null, []), { hint: 'A fight. Lose, and you can come back to it.' }),
        A('round', 'Walk round.', { vigil: -6, heralds: 3 }, ['You walk round. Behind you somebody puts a lantern down on the road, carefully, so that it will not go out.', 'In the morning there is a broken cart outside the gate. People are already taking it for firewood.']),
        A('ask', 'Ask the man in the cart what he wants.', { vigil: 2, heralds: 2, keepers: 2 }, ['The canvas moves. A very ordinary face looks out.', 'He says he wants to go home. He says he can\'t remember which way it was. Both sides start talking at once, and while they do he climbs down on the far side and runs.', P('hood', 'Let him run. He\'ll be back by morning, and he\'ll bring his family. They all do.')])] });
    { const o = C.MOVES.find(m => m.id === 'rl_hoods').options[0]; o.go = st => { hoods(st); return said([P('lamp', 'Then mind the one at the back. He has not moved his hands.')], { fight: 'The Ash Hoods', repeat: true }); }; }
    meet('rl_hoods_won', 'lamp', { small: true, trip: st => did(st, 'rl_hoods') === 'fight' && did(st, 'rl_hoods_won') === undefined,
      setup: 'The road is quiet. The man has come out from under the canvas. He is asking, very politely, whether anyone has seen his shoes.',
      lines: [P('lamp', 'They wear nothing under the hoods that says who they are. We always look.'), P('lamp', 'You could have gone round. I would like to be able to say who it was that did not.')],
      answers: [A('name', 'Tell her your name.', { vigil: 6 }, ['She says it back to you once, as if she were putting it somewhere safe.', P('lamp', 'Go well. If you see a lantern lit in daylight, knock.')]),
        A('hers', 'You first.', { vigil: 2 }, [P('lamp', 'That is fair. Another time.'), 'She is smiling. She also does not tell you.']),
        A('man', 'What did they want with him?', { vigil: 3, keepers: 2 }, [P('lamp', 'He says he was ill, and somebody made him well. He cannot say why he ran.')])] });

    meet('rl_gone', 'baker', { at: 'kingsway_cross', trip: due('rl_gone', () => true, st => did(st, 'rl_stone') !== undefined),
      setup: 'Nobody is at the waystone. There is a clean patch on it at the height of a man\'s ear. Beside it on the ground are a heel of bread and one glove.',
      lines: [P('baker', 'Two fellows come for him in the night. Plum coats, nice manners. He went along like a lamb. I said to my husband, that\'ll be family.'),
        P('baker', 'Only he told me he ain\'t got none. And the stone\'s been scrubbed. Who scrubs a stone?')],
      answers: [A('which', 'Which way did they take him?', { heralds: 5, keepers: -2 }, [P('baker', 'North, and then I heard wheels, so I couldn\'t tell you. They never lit a lamp.'), 'You keep the glove. It is for a left hand, and it has been mended by somebody who loved him.']),
        A('stone', 'Put your ear to the stone.', { heralds: 3, keepers: 2 }, ['Nothing. You stay a little longer than you meant to. Nothing.', P('baker', 'You want to watch that. That\'s how he started.')]),
        A('let', 'Perhaps he is better where he is.', { keepers: 6 }, [P('baker', 'Maybe. He\'ll be warmer. I\'d got used to him, though.'), 'She picks up the bread, looks at the glove, and leaves it there.'])] });

    meet('rl_chalk', 'chalk', { small: true, trip: due('rl_chalk', town),
      setup: 'A man has you by the sleeve. There is chalk on his hands and down his coat. On the wall behind him somebody has written the same four words all the way to the corner: IT HEARS US DIGGING.',
      lines: [P('chalk', 'There\'s two men after me. They\'ll be ever so polite. They took a friend of mine off a crossroads and nobody said boo. Please. I only write it down.'),
        'Two men in plum coats turn into the street. They stop to read the wall, and one of them sighs and takes out a cloth.'],
      answers: [A('hide', 'Hide him.', { heralds: 8, keepers: -5 }, ['You put him behind you and talk loudly about the price of oats until the plum coats have gone by.', P('chalk', 'I\'ll put your name down, I will. There\'s to be a place for some of us, after. Up high. He promised. The rest can burn.'), 'He is round the corner before you can ask who.']),
        A('give', 'Call the men over.', { keepers: 8, heralds: -8 }, [P('plum', 'Thank you. He will be fed, and he will be warm. I am sorry about your sleeve.'), 'The man with the chalk does not struggle. He watches you all the way down the street.']),
        A('ask', 'Ask what it means.', { heralds: 3 }, [P('chalk', 'It means it\'s close. They said we\'d be let sit and watch.'), 'He is smiling. He has chalk on his teeth.', 'He sees the coats, and runs. Behind you the two men go on washing the wall, one word at a time.'])] });

    meet('rl_widow', 'widow', { small: true, trip: due('rl_widow', town),
      setup: 'They are burying a man on the edge of the village. The lantern people dug the grave, because there was nobody else to do it. Now they stand round it with their brass lights, and one of them has an arm about the widow.',
      lines: [P('widow', 'Three days I were on that floor. Nobody come. Then they come. They lit the stove and they washed him, and they sat up with me all night and let me talk.'),
        P('widow', 'I thought I\'d never get up again. And look at me. I\'m stood up.')],
      answers: [A('yes', 'I am glad they found you.', { vigil: 6 }, [P('widow', 'So am I. There\'s good people in the world. You forget.'), 'She goes along the line of them and kisses every one.']),
        A('him', 'Tell me about him.', { vigil: 2, keepers: 2 }, [P('widow', 'He sang. Dreadful, it was. He sang to the pigs.'), 'She laughs until she has to hold on to the gate. You wait for the rest of it, the part that usually comes after the laughing. It does not come.']),
        A('lamps', 'Help them fill in the grave.', { vigil: 8 }, [P('lamp', 'Thank you. There are always more graves than there are of us.'), 'She works until her hands bleed, and she does not mention it.'])] });

    meet('rl_candle', 'soldier', { small: true, trip: due('rl_candle', inn),
      setup: 'Soldiers are laying bets at the long table. One of them has his hand in the candle. He is talking to the man beside him about boots.',
      lines: [P('soldier', 'It\'s no trick. I took a spear through here in the spring, clean out the other side. Barefoot fellow came along the ditch and gave me a drink of water. Haven\'t felt a damn thing since.'),
        P('soldier', 'Good trade, if you ask me. I hear him, nights. He tells me things to do, and I get up and I\'ve done \'em. Funny, that.')],
      answers: [A('hand', 'Take his hand out of the flame.', { vigil: 3, keepers: 2 }, [P('soldier', 'Oh. Is it? So it is. Thanks.'), 'He wraps it in his scarf and goes on about the boots. He does not look at it again.']),
        A('where', 'What does he tell you to do?', { heralds: 5 }, [P('soldier', 'Couldn\'t say. There\'s generally mud on my boots.'), 'The others have stopped laying bets. One of them looks at the boots. It is not mud.']),
        A('leave', 'Win a coin on him and go to bed.', { heralds: 2 }, ['You win. It smells of burning all the way up the stairs.'])] });

    meet('rl_three', 'scholar', { trip: due('rl_three', human, st => ['rl_washing', 'rl_forget', 'rl_barefoot'].every(x => did(st, x) !== undefined) && (did(st, 'rl_stone') === undefined || did(st, 'rl_gone') !== undefined)),
      setup: 'Evening. The square is nearly empty. The quiet scholar is reading by the fountain. The lantern woman is trimming her wick by the lamp. The barefoot man is washing a beggar\'s feet. They are each pretending, quite well, that the other two are not there.',
      lines: [P('scholar', 'I had hoped to find you alone. It appears that we all had.'), P('lamp', 'You have been on the road for some time now, and you have seen what is on it. We notice who stops to help.'),
        P('bare', 'They are both going to tell you to be careful of me. They are quite right. It will not help, but they are quite right.'),
        'Nobody raises a hand. The scholar closes his book. Somewhere under the square, very low, something hums, and all three of them look down at the same moment.'],
      answers: [A('scholar', 'Look to the scholar.', { keepers: 10 }, [P('scholar', 'Not tonight, and not here. Go on as you are. When it matters, one of us will ask you for something, and you will not like it.')]),
        A('lamp', 'Look to the lantern woman.', { vigil: 10 }, [P('lamp', 'Do not be afraid of it. We will be between it and you. I promise you that, and I have not broken one yet.')]),
        A('bare', 'Look to the barefoot man.', { heralds: 10 }, [P('bare', 'You heard it too. Good.'), 'He is still smiling. His hands, in the water, are shaking.']),
        A('down', 'Look down.', { heralds: 2, vigil: 2, keepers: 2 }, ['The humming stops. When you look up, there is a wet place on the stones, a warm smell of lamp oil, and a page torn very neatly out of a small book. It is blank.'])] });
    { const m = C.MOVES.find(x => x.id === 'rl_three'); m.options.forEach(o => { const g0 = o.go; o.go = st => { const r = g0(st); mine(st).ready = Math.max(1, day(st)); return r; }; }); }   // the chapter's offers can come after this (phase 2)

    // ===== the staging of the acted ones =====
    // Kingsway Cross with its waystone: the signpost by the road becomes a standing stone
    { const base = D.maps.scn_kingsway_cross, at = window.GAME_CITY.lean('scn_kingsway_cross', [11, 19]).join(','); D.maps.scn_kingsway_stone = Object.assign({}, base, { props: Object.assign({}, base.props, { [at]: 'S' }) }); }
    const HERE = st => here(st).name || 'On the road', flow = C.sceneFlow;
    const party = (a, b, c) => [{ party: 0, at: a }, { party: 1, at: b }, { party: 2, at: c }], look = (to, ...ids) => (ids.length ? ids : ['p0', 'p1', 'p2']).map(f => ({ face: f, to }));
    const cast = (id, primary, at, face, more) => { const sp = C.SPEAKERS['rl_' + id] || {}; return Object.assign({ id: 'rl_' + id, name: sp.title, primary: (sp.look || {}).primary || primary, sex: (sp.look || {}).sex || 'm', race: 'human', team: 'E', at, face }, more || {}); };
    const extra = (id, name, primary, sex, at, face) => ({ id, name, primary, sex, race: 'human', team: 'E', at, face });
    const SC = {
      rl_stone: { map: 'scn_kingsway_stone', place: 'Kingsway Cross', time: 'Morning', zoom: 3.4, talkZoom: 4.8,
        cast: party([8, 20], [7, 21], [8, 21]).map(c => Object.assign(c, { off: true })).concat([cast('stone', 'squire', [11, 20], 'up'), cast('guard', 'warrior', [13, 19], 'left'), extra('x1', 'Traveler', 'scout', 'f', [14, 21], 'left'), extra('x2', 'Stallholder', 'acolyte', 'm', [17, 19], 'down')]),
        steps: (st, b) => [{ setup: true }, { enter: 'p0', from: [3, 20], at: [9, 20], wait: false }, { wait: 250 }, { enter: 'p1', from: [3, 21], at: [8, 21], wait: false }, { wait: 250 }, { enter: 'p2', from: [2, 20], at: [7, 20] },
          ...look('rl_stone'), { face: 'rl_guard', to: 'p0' }, { line: 0 }, { emote: 'rl_stone', mark: '!' }, { face: 'rl_stone', to: 'p0' }, { line: 1 }, { face: 'rl_stone', to: 'up' }, { wait: 400 }, { face: 'rl_stone', to: 'p0' }, { ask: 2 }] },
      rl_gone: { map: 'scn_kingsway_stone', place: 'Kingsway Cross', time: 'Morning', zoom: 3.4, talkZoom: 4.8,
        cast: party([10, 20], [9, 21], [10, 21]).concat([cast('baker', 'acolyte', [15, 21], 'left', { off: true }), extra('x1', 'Toll guard', 'warrior', 'm', [13, 19], 'down')]),
        steps: () => [...look([11, 19]).map(s => Object.assign(s, { to: 'up' })), { setup: true }, { enter: 'rl_baker', from: [15, 21], at: [12, 20] }, ...look('rl_baker'), { face: 'rl_baker', to: 'p0' }, { line: 0 }, { ask: 1 }] },
      rl_barefoot: { map: 'scn_old_town', place: HERE, zoom: 2.4, talkZoom: 3.4, time: 'Noon',
        cast: party([8, 9], [7, 10], [8, 10]).concat([cast('carter', 'squire', [7, 7], 'down'), cast('bare', 'cleric', [3, 9], 'right', { off: true }), extra('x1', 'Townswoman', 'scout', 'f', [5, 7], 'right'), extra('x2', 'Townsman', 'squire', 'm', [9, 7], 'left'), extra('x3', 'Townsman', 'acolyte', 'm', [6, 5], 'down')]),
        steps: () => [...look('rl_carter'), { setup: true }, { line: 0 }, { enter: 'rl_bare', from: [3, 9], at: [6, 8] }, { face: 'rl_bare', to: 'rl_carter' }, { face: 'rl_carter', to: 'rl_bare' }, ...look('rl_bare', 'x1', 'x2', 'x3'), { line: 1 }, { line: 2 }, { emote: 'rl_carter', mark: '!' }, { face: 'rl_bare', to: 'p0' }, ...look('rl_bare'), { ask: 3 }] },
      rl_hoods: { map: 'scn_crossroads', place: HERE, zoom: 2.4, talkZoom: 3.4, time: 'Dusk',
        cast: party([1, 6], [0, 6], [0, 5]).map(c => Object.assign(c, { off: true })).concat([cast('lamp', 'archer', [4, 5], 'right', { sex: 'f' }), cast('lampman', 'sentinel', [4, 4], 'right'), cast('hood', 'warrior', [8, 5], 'left'), extra('h2', 'Ash Hood', 'rogue', 'm', [9, 5], 'left'), extra('h3', 'Ash Hood', 'apprentice', 'm', [10, 5], 'left')]),
        steps: () => [{ setup: true }, { enter: 'p0', from: [0, 6], at: [2, 6], wait: false }, { wait: 250 }, { enter: 'p1', from: [0, 6], at: [1, 6], wait: false }, { wait: 250 }, { enter: 'p2', from: [0, 5], at: [1, 5] }, ...look('rl_hood'), { line: 0 }, { line: 1 }, { line: 2 }, { walk: 'rl_hood', to: [7, 5] }, { face: 'rl_hood', to: 'p0' }, ...look('p0', 'rl_lamp', 'rl_lampman'), { ask: 3 }] },
      rl_three: { map: 'scn_old_town', place: HERE, zoom: 2.4, talkZoom: 3.4, time: 'Evening',
        cast: party([6, 9], [5, 9], [6, 10]).concat([cast('scholar', 'enchanter', [6, 7], 'left'), cast('lamp', 'archer', [9, 5], 'down', { sex: 'f' }), cast('bare', 'cleric', [3, 9], 'left'), extra('x1', 'Beggar', 'squire', 'm', [2, 9], 'right')]),
        steps: () => [{ setup: true }, { face: 'rl_scholar', to: 'p0' }, ...look('rl_scholar'), { line: 0 }, { walk: 'rl_lamp', to: [8, 7] }, { face: 'rl_lamp', to: 'p0' }, { face: 'p0', to: 'rl_lamp' }, { line: 1 }, { face: 'rl_bare', to: 'p0' }, { face: 'p0', to: 'rl_bare' }, { line: 2 }, ...['rl_scholar', 'rl_lamp', 'rl_bare'].map(f => ({ face: f, to: 'down' })), { ask: 3 }] }
    };
    Object.entries(SC).forEach(([id, sc]) => { C.SCENES[id] = Object.assign({ move: true }, sc); });

    C.validateStrangers = function () {
      const p = [], L = C.MOVES.filter(m => /^rl_/.test(m.id));
      L.forEach(m => {
        if (!K.level[m.id]) p.push(m.id + ': no level'); if (m.at && !C.NODES[m.at]) p.push(m.id + ': no place'); if (!!m.small === !!C.SCENES[m.id]) p.push(m.id + ': small talk or acted scene, one of the two');
        const all = [m.setup].concat(m.lines.map(l => l.text || l), m.options.map(o => o.label));
        m.lines.forEach(l => { if (l.who && !C.SPEAKERS[l.who]) p.push(m.id + ': who is ' + l.who); });
        if (/\b(herald|vigil|keeper|watcher|angel|demon|relic|saint|aldous|calamity)/i.test(all.join(' '))) p.push(m.id + ': says too much');
      });
      Object.keys(C.SPEAKERS).filter(k => /^rl_/.test(k)).forEach(k => { if (/\b(herald|vigil|keeper|watcher|saint|aldous)/i.test(C.SPEAKERS[k].full)) p.push(k + ': the name says too much'); });
      return p;
    };
    return true;
  }
  if (!go()) { let n = 0; (function wait() { if (go()) return; if (++n < 600 && typeof setTimeout === 'function') setTimeout(wait, 25); })(); }
})();
