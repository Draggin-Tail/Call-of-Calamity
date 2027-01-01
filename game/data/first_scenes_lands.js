/* First-visit scenes of the other lands' wild zones (design/first_visit_scenes.md, phase 3): the elven realms, the dwarven holds and the Iceflow.
   Written like the human land's (first_scenes_human.js: zone, dress, come); tiles are the map's stored ones. Elves, dwarves and the rest speak in their own voices.
   No foe here is the creature of that zone's own job. A creature the zone's road fights did not have is in them now, less often (`less`, encounters.js). */
(function () {
  function go() {
    const C = window.GAME_CAMPAIGN, K = C && C.FIRST_KIT; if (!K || !K.zone || C.FIRST.dewfall_glade) return false;
    const { say, nar, face, T, classLine, partyOf, dress, one, opt, come, look, SEAM, zone, roadTo, beast } = K;
    const elf = { race: 'wood_elf' }, dwarf = { race: 'dwarf' }, human = { race: 'human' };

    // ===================================================== The elven realms =====================================================
    zone('dewfall_glade', {}, { from: [7, 9], party: [[5, 8], [6, 8], [4, 9], [5, 9], [6, 9], [3, 9]],
      cast: [one('elder', 'An old elf', 'druid', 'm', [4, 7], 'left', elf)],
      steps: (st, walk) => { const r = roadTo(st); return [nar('The grass is wet, though it has not rained. On a flat stone by the spring, an old elf is setting out bread, a cup of milk and half an onion.'),
        ...walk, ...look('elder'), face('elder', 'p0'), say('elder', 'Please do not step there. That is his place.'),
        T(opt('Who is it for?', say('elder', 'A woodcutter. I never learned his name. I had only just killed him.')), opt('Onion is a strange offering.', say('elder', 'It is what was in his pocket. I have had to guess at the rest.')),
          opt('The birds will have it by noon.', say('elder', 'They always do. It has still been brought.'))),
        say('elder', 'He had crossed the stones with an axe, and I was young, and quick, and certain. When I reached him, I saw the axe had no edge. He had come for the water. So I bring him his breakfast.'),
        say('elder', 'His wife used to come and watch me do it. Then it was his daughter. Now there is no one left to be angry with me, and I find I miss it.'),
        T(opt('I think he has been fed enough.', say('elder', 'That is kind. You are not the one who was hungry.')), opt('It does not bring him back.', say('elder', 'No. It brings me back. Every morning, to the same spot.')),
          opt('Good. Keep bringing it.', say('elder', 'Ah. Thank you. Nobody has said that in years.'))),
        say('elder', r ? 'If you are going on, ' + r + ' is that way. Carry your axes where they can be seen to be axes.' : 'If you are going on, carry your axes where they can be seen to be axes.'),
        face('elder', 'left'), nar('He moves the cup a little to the left, where a right-handed man would want it.')]; } });

    zone('elderwood', {}, { from: [5, 13], party: [[8, 6], [9, 6], [7, 5], [8, 7], [9, 7], [7, 7]],
      cast: [one('teller', 'An elf woman', 'ranger', 'f', [9, 5], 'right', elf)],
      steps: (st, walk) => { const r = roadTo(st); return [nar('The trees here are as wide as houses. An elf woman stands with her forehead against one of them, whispering. She holds up one hand for you to wait.'),
        ...walk, ...look('teller'), say('teller', 'Softly, please. We had just come to the births.'), face('teller', 'p0'),
        T(opt('What are you telling it?', say('teller', 'The news. Two girls at the spring, and a boy who will not stop shouting.')), opt('You are talking to a tree.', say('teller', 'I am. You would be surprised how seldom it interrupts.')),
          opt('Does it ever answer?', say('teller', 'It is still thinking about something my grandmother said.'))),
        say('teller', 'It likes the births best. We do not tell it about the wars any more. We did once. It did not understand. It only asked why the water had started to taste of iron, and nobody knew how to say it.'),
        ...classLine(st, 'druid', 'It knows. It has known for a long time. It was waiting for one of you to say so.', [say('teller', 'Then it has been very polite.')]),
        T(opt('Tell it we came through quietly.', say('teller', 'I will. It will be pleased. It hears so much running.')), opt('You should tell it the truth.', say('teller', 'Yes. I have been saying so for a hundred years. I shall do it on a better day.')),
          opt('Do not tell it about us.', say('teller', 'It felt you come in. You walk on its feet.'))),
        say('teller', r ? 'Take the left path to ' + r + '. The right one is older, and has stopped going anywhere.' : 'Take the left path. The right one is older, and has stopped going anywhere.'),
        face('teller', 'right'), nar('Behind you, the whispering begins again. You hear her say how many of you there were, and that you were tired.')]; } });

    const peddler = more => one('peddler', 'A peddler', 'rogue', 'm', [6, 6], 'up', Object.assign({ portrait: 'scout' }, human, more || {}));
    zone('glass_hollow', { fight: true, beasts: true, name: 'The light in Glass Hollow', faction: 'wild', text: 'The light comes down out of a clear sky, and stands up.',
      foes: [beast('storm_elemental', 'The Owner'), beast('storm_imp', 'Storm Imp'), beast('storm_imp', 'Storm Imp')],
      P: [[6, 8], [5, 8], [7, 8], [5, 9], [6, 9], [4, 9], [7, 9], [4, 8]], E: [[6, 4], [4, 3], [8, 3], [5, 3], [7, 2], [4, 2], [6, 2], [5, 2]] }, {
      from: [6, 11], cast: [peddler()],
      steps: (st, walk) => [nar('Lightning struck here once, and the sand turned to green glass. A peddler kneels in the middle of the crater, filling a sack with it. There is not a cloud in the sky.'),
        ...walk, ...look('peddler'), face('peddler', 'p0'), say('peddler', 'Plenty for all! Mind you, I was here first.'),
        T(opt('Be careful. Your hands are bleeding.', say('peddler', 'That\'s how you know it\'s quality.')), opt('Who buys it?', say('peddler', 'Ladies. I tell \'em it\'s a bit of the sky. It ain\'t even a lie, hardly.')),
          opt('This does not look like yours.', say('peddler', 'Whose is it, then? The lightnin\'s? It can come and ask.'))),
        nar('The glass has begun to hum.'), { emote: 'peddler', mark: '!' }, say('peddler', 'Here. Is your hair standin\' up? Only, mine is. And I ain\'t got much.'),
        T(opt('Put the glass down and get behind us.', say('peddler', 'All of it? There\'s a good week\'s money in... all right! All of it!')), opt('Empty the sack.', say('peddler', 'I\'m emptyin\'! Look at me! I\'m ever so sorry!')),
          opt('You did say it could ask.', say('peddler', 'I say a lot of things! I\'m in sales!'))),
        { exit: 'peddler', to: [10, 9], wait: false }, ...come()(st, 'glass_hollow'), ...look('f0'), { focus: 'f0', ms: 500 }, nar('The light comes down out of a clear sky, and stands up.'), SEAM],
      again: [nar('The peddler has gone, and has left his sack. The glass is humming again.')],
      wonCast: [peddler({ off: true })], won: [{ enter: 'peddler', from: [10, 9], at: [6, 6] }, face('peddler', 'p0'), ...look('peddler'), say('peddler', 'I put it all back. Near enough all. I kept the one. It\'s a very small one.'),
        { wait: 500 }, nar('Far off, in a blue sky, something rumbles.'), face('peddler', 'up'), say('peddler', 'I\'ve put it back!')] });

    const lost = more => one('lost', 'A lost man', 'ranger', 'm', [4, 13], 'down', Object.assign({ portrait: 'warden' }, human, more || {}));
    zone('greatwood', { fight: true, beasts: true, name: 'The voice in the Greatwood', faction: 'wild', text: 'She has made herself a face, and it is very nearly right.',
      foes: [beast('mourning_dryad', 'The Voice'), beast('vine_scorpion', 'Creeping Bramble'), beast('nightshade', 'Nightshade')],
      P: [[6, 13], [5, 14], [6, 14], [7, 14], [4, 14], [5, 15], [6, 15], [4, 15]], E: [[6, 9], [10, 9], [5, 10], [11, 9], [7, 9], [12, 9], [11, 10], [5, 9]] }, {
      from: [3, 15], cast: [lost()],
      steps: (st, walk) => { const you = (partyOf(st)[0] || {}).name || 'you'; return [nar('The path behind you is not where you left it. A man sits by a tree with his hands pressed over his ears. His beard has leaves growing in it.'),
        ...walk, ...look('lost'), face('lost', 'p0'), say('lost', 'Don\'t answer her. I answered.'),
        T(opt('How long have you been here?', say('lost', 'Since the harvest. What\'s the king\'s name? No. No, that\'s not him.')), opt('Who are you hiding from?', say('lost', 'Me wife. Only she\'s at home. She\'s been at home this whole time.')),
          opt('There is nobody there.', say('lost', 'That\'s right. You keep sayin\' that.'))),
        face('p0', 'up'), nar('Among the trees, a woman\'s voice calls a name. It is your name, ' + you + '. She says it the way somebody says it who has waited up for you.'), face('p0', 'lost'),
        say('lost', 'She don\'t mean nothin\' by it. I think she\'s lonely. I think she had somebody, and they went home.'),
        T(opt('Come with us. We will walk you out.', say('lost', 'You\'ll have to get past her. She don\'t like goodbyes.')), opt('Show yourself.', say('lost', 'Oh, you didn\'t ought to have said that. That\'s answerin\'.')),
          opt('[Say nothing.]', say('lost', 'That\'s it. That\'s good. She\'s comin\' to look at you, now.'))),
        ...come()(st, 'greatwood'), ...look('f0'), { focus: 'f0', ms: 500 }, nar('The trees lean apart. She has made herself a face, and it is very nearly right.'), { exit: 'lost', to: [2, 15] }, SEAM]; },
      again: [nar('She calls all of your names this time. She has been practicing.')],
      wonCast: [lost({ off: true })], won: [{ enter: 'lost', from: [2, 15], at: [4, 13] }, face('lost', 'p0'), ...look('lost'), nar('The path is back where it was. The man stands on it and will not take his hand off the last tree.'),
        say('lost', 'It\'s gone ever so quiet. Is it always this quiet?')] });

    // ===================================================== The dwarven holds =====================================================
    zone('ember_gallery', {}, { from: [0, 6], party: [[3, 5], [3, 6], [2, 5], [2, 6], [3, 7], [2, 7]],
      cast: [one('watch', 'A watchman', 'ranger', 'm', [5, 4], 'left', Object.assign({ portrait: 'warden' }, dwarf))],
      steps: (st, walk) => { const r = roadTo(st); return [nar('A seam of red runs through the rock, glowing like the last of a fire. An old dwarf sits with his back to it. He is knitting.'),
        ...walk, ...look('watch'), face('watch', 'p0'), say('watch', 'You may touch it. Everybody does. Nobody does it twice.'),
        T(opt('Are you warm enough?', say('watch', 'Forty years I have sat here, and you are the first to ask. Yes. That is the trouble with it.')), opt('What is it?', say('watch', 'Ask the Guild, and it is a mineral. Ask the Ironbound, and they ask why you want to know.')),
          opt('You are guarding a wall.', say('watch', 'I am. And in all my time, nobody has stolen it.'))),
        say('watch', 'My grandfather swore that our family would watch it. He did not say what for. My father asked him, at the end, and the old man only looked frightened.'), say('watch', 'So that is the oath. We watch, and we do not know what we would see.'),
        T(opt('You could ask to be released from it.', say('watch', 'By whom? You would have to know who was holding the other end.')), opt('What will you do if it changes?', say('watch', 'Get up off this stool, I should think. After that, I have no plan.')),
          opt('Then it may all be for nothing.', say('watch', 'It may. I hope so, every day. That is the whole job.'))),
        say('watch', r ? 'The passage on the right brings you out by ' + r + '. Do not lean on anything that is warm.' : 'Go on, if you are going. Do not lean on anything that is warm.'),
        nar('He holds up the knitting to see how long it is. It is a very small sock. "For my grandson," he says. "He starts when I stop."')]; } });

    const tender = more => one('tender', 'The beacon-tender', 'beastlord', 'm', [5, 7], 'right', Object.assign({}, dwarf, more || {}));
    zone('brazier_peak', { fight: true, beasts: true, map: dress('first_brazier_peak', 'brazier_peak', { '4,6': null, '7,6': null, '5,6': 'brazier_cold' }), name: 'The fire that went for a walk', faction: 'wild', text: 'Something bright comes back over the ridge.',
      foes: [beast('fire_elemental', 'The Old Fire'), beast('fire_elemental', 'Stray Flame'), beast('fire_elemental', 'Stray Flame')],
      P: [[3, 7], [2, 7], [2, 6], [1, 7], [1, 6], [3, 6], [0, 7], [2, 8]], E: [[8, 7], [9, 6], [10, 7], [9, 7], [10, 6], [8, 6], [11, 6], [8, 8]] }, {
      from: [0, 8], cast: [tender()],
      steps: (st, walk) => [nar('The great brazier stands at the top of the peak. It is cold. Black footprints lead out of it and down through the snow. A dwarf with a bucket is looking at them.'),
        ...walk, ...look('tender'), face('tender', 'p0'), say('tender', 'I turned my back for as long as it takes to eat an egg.'),
        T(opt('Are you hurt?', say('tender', 'Only in my record. Two hundred years without going out. It did not go out. It went off.')), opt('Fires do not walk.', say('tender', 'I have said that to it. I have said it very firmly.')),
          opt('What was in the wood?', say('tender', 'Wood! The wood was in the wood!'))),
        say('tender', 'We feed it, and we talk to it, and we never let it sleep. I thought it was happy. And there it goes, down to the villages, where everything is made of roof.'),
        T(opt('We will help you bring it home.', say('tender', 'Do not shout at it. It is only young. It is two hundred.')), opt('We will put it out.', say('tender', 'Save me one coal. One! I can bring it up again from a coal.')),
          opt('You should have skipped the egg.', say('tender', 'I know it. I will taste that egg until I die.'))),
        ...come([[11, 8], [11, 6], [11, 7]])(st, 'brazier_peak'), ...look('f0'), face('tender', 'f0'), { focus: 'f0', ms: 500 }, nar('Something bright comes back over the ridge. It has seen the bucket.'), { exit: 'tender', to: [1, 8] }, SEAM],
      againCast: [tender({ at: [1, 8] })], again: [say('tender', 'It has been up and down all night. I think it is enjoying itself.')],
      wonCast: [tender({ off: true })], won: [{ enter: 'tender', from: [1, 8], at: [5, 7] }, ...look('tender'), face('tender', 'down'), nar('The dwarf finds one coal in the slush and blows on it, with his hands cupped round it.'), say('tender', 'There. There, now. Nobody is angry.')] });

    zone('giants_tooth', { fight: true, map: dress('first_giants_tooth', 'giants_tooth', { '7,3': '(' }), name: 'The men who move the signs', faction: 'outlaws', text: 'Pick up the other things.',
      foes: [{ primary: 'warrior', name: 'Foreman', race: 'dwarf', sex: 'm' }, { primary: 'rogue', name: 'Ladder Hand', race: 'dwarf', sex: 'm' }, { primary: 'scout', name: 'Ladder Hand', race: 'dwarf', sex: 'f' }],
      P: [[3, 4], [2, 4], [3, 3], [1, 4], [1, 3], [4, 3], [0, 4], [0, 3]], E: [[7, 4], [8, 3], [8, 4], [9, 4], [10, 3], [10, 4], [11, 4], [12, 4]] }, {
      from: [0, 5], foes: { face: 'down' },
      steps: (st, walk) => [nar('The pass splits between the rocks, and the wind screams down both ways. A dwarf is up a ladder at the fork, turning the signpost round. Two others are holding the ladder.'),
        ...walk, ...look('f0'), face('f0', 'p0'), say('f0', 'Good day! Road works. We will not be a moment.'),
        T(opt('Which way is the safe one?', say('f0', 'Ah. Now, which way were you hoping?')), opt('You are pointing people at a cliff.', say('f0', 'We are pointing them at a view.')), opt('How many have you killed?', say('f0', 'None! Not one! On my beard. The mountain does all of that.'))),
        say('f0', 'We have never laid a hand on a living soul. We do the signs. Then in the spring we go round the bottom and we tidy up. It is a clean business. You would be amazed what people carry up a mountain.'),
        T(opt('Put the sign right, and go home.', say('f0', 'And do what? I have a family. I have a ladder.')), opt('Turn it back. Now.', say('f0', 'You see, this is why we prefer not to meet the customers.')),
          opt('It is a long way down for you, too.', say('f0', 'Hold the ladder, boys. No. Let go of the ladder. Pick up the other things.'))), SEAM],
      again: [say('f0', 'You found your way back! Nobody finds their way back. We shall have to look at that sign.')],
      won: [nar('You turn the sign round. Then you stand in the wind and wonder which way it was to begin with. In the end, you follow the pass with the fewest boots at the bottom.')] });

    // ===================================================== The Iceflow =====================================================
    zone('snowmelt_tarn', {}, { from: [7, 11], party: [[5, 10], [4, 10], [6, 10], [4, 11], [5, 11], [6, 11]],
      cast: [one('widow', 'A widow', 'cleric', 'f', [4, 9], 'up', Object.assign({ portrait: 'ranger' }, human))],
      steps: (st, walk) => { const r = roadTo(st); return [nar('The water is black and perfectly still. A woman sits on the bank, letting a rope down into the tarn hand over hand. There is a knot in it every yard.'),
        ...walk, ...look('widow'), say('widow', 'Don\'t talk to me for a minute. I\'m on nine hundred and six.'),
        T(opt('We can wait.', say('widow', 'Nine hundred and seven. Folk don\'t, as a rule.')), opt('What are you fishing for?', say('widow', 'The bottom.')), opt('They say it has no bottom.', say('widow', 'They do say that. It\'s what started all this.'))),
        face('widow', 'p0'), say('widow', 'I said it had none. My husband said everything\'s got a bottom, and he\'d show me. Ten silver on it. He took a good big breath, I\'ll give him that.'),
        say('widow', 'That were eleven years ago. I\'ve no wish to be right, you understand. I\'d just like to know how far he\'d got to go.'),
        T(opt('He sounds like a man worth arguing with.', say('widow', 'Oh, he was. I\'ve had nobody to beat since.')), opt('And if you find it?', say('widow', 'Then he\'s won, the daft sod, and I owe him ten silver. I\'ve got it here. I bring it every time.')),
          opt('You will run out of rope.', say('widow', 'I have done. Twice. You can buy more rope.'))),
        say('widow', r ? 'You\'ll find ' + r + ' if you go round by the north side. Keep off the edge. It\'s further down than it looks.' : 'Keep off the edge. It\'s further down than it looks.'),
        face('widow', 'up'), nar('You have gone some way before you hear her start again. "Nine hundred and eight."')]; } });

    const carter = more => one('carter', 'A carter', 'squire', 'm', [6, 7], 'down', Object.assign({ portrait: 'marksman' }, human, more || {}));
    zone('frostmarch', { fight: true, beasts: true, map: dress('first_frostmarch', 'frostmarch', { '8,6': 'Q', '7,6': 'frozen', '9,6': 'frozen', '8,5': 'frozen', '7,5': 'frozen', '9,7': 'frozen' }), name: 'The patient pack', faction: 'wild', text: 'The carter sits down. Every wolf stands up.',
      foes: [beast('snow_wolf', 'Patient Wolf'), beast('snow_wolf', 'Patient Wolf'), beast('snow_wolf', 'Patient Wolf')],
      P: [[6, 9], [7, 9], [5, 9], [6, 10], [7, 10], [5, 10], [8, 9], [7, 11]], E: [[6, 4], [10, 7], [3, 6], [10, 4], [2, 6], [11, 6], [9, 4], [1, 6]] }, {
      from: [7, 11], cast: [carter()], foes: { off: true },
      steps: (st, walk) => [nar('Six people sit in a ring in the snow, round a fire that has been out for days. They look comfortable. One of them, a carter, is still on his feet. He is walking round and round the others.'),
        ...walk, { walk: 'carter', to: [8, 8] }, { walk: 'carter', to: [6, 7] }, ...look('carter'), face('carter', 'p0'), say('carter', 'Don\'t sit down. Whatever you do. They said five minutes.'),
        T(opt('How long have you been walking?', say('carter', 'What\'s today? No, don\'t tell me. I\'ll want to sit down.')), opt('They are dead.', say('carter', 'I know they\'re dead. I\'m keepin\' \'em company.')), opt('Why have you not gone for help?', say('carter', 'Look behind you. Not quick.'))),
        ...come()(st, 'frostmarch'), ...look('f0'), nar('There are wolves in the snow, all facing the same way. They are not hiding. They look like dogs waiting for a door to open.'), ...look('carter'),
        say('carter', 'They never chased us. Never so much as growled. They just come along with us, nice and steady, and every time somebody got tired, they stopped and waited.'), say('carter', 'They\'re ever so patient. I\'ve never hated nothin\' so much.'),
        T(opt('You can stop now. We will stand for you.', say('carter', 'Will you? Oh, that\'s good of you. That\'s ever so good.')), opt('Get up, all of you. Weapons.', say('carter', 'They won\'t like that. Nobody\'s ever gone to them before.')), opt('They have waited long enough.', say('carter', 'So\'ve I, mate. So\'ve I.'))),
        { exit: 'carter', to: [6, 11] }, ...look('f0'), { focus: 'f0', ms: 500 }, nar('The carter sits down. Every wolf stands up.'), SEAM],
      againCast: [carter({ at: [8, 8] })], again: [nar('The ring of people is the same. So is the ring of wolves. The carter is still walking.')],
      wonCast: [carter({ off: true })], won: [{ enter: 'carter', from: [6, 11], at: [6, 8] }, face('carter', 'p0'), ...look('carter'), nar('You get him on his feet, and you get him walking.'), say('carter', 'Talk to me. Anythin\' you like. What\'s your mam\'s name?')] });

    const groom = more => one('groom', 'A bridegroom', 'scout', 'm', [4, 6], 'down', Object.assign({ portrait: 'squire' }, human, more || {}));
    zone('last_cairn', { fight: true, beasts: true, name: 'What the cairn was holding down', faction: 'wild', text: 'The cairn breathes in.',
      foes: [beast('stone_golem', 'The Cairn'), beast('giant_bat', 'Cairn Bat'), beast('giant_bat', 'Cairn Bat')],
      P: [[3, 9], [4, 9], [2, 9], [3, 10], [4, 10], [5, 10], [5, 9], [2, 10]], E: [[4, 4], [6, 5], [5, 4], [5, 3], [3, 3], [6, 3], [4, 2], [5, 2]] }, {
      from: [3, 11], cast: [groom()],
      steps: (st, walk) => [nar('Every traveler who comes this far adds a stone. A man is halfway up the cairn, throwing the stones down one by one.'),
        ...walk, ...look('groom'), face('groom', 'p0'), say('groom', 'Mind your heads! It\'s only till I find it!'),
        T(opt('What have you lost?', say('groom', 'A stone. About so big. Grey.')), opt('Those are not yours.', say('groom', 'One of \'em is! I put it here meself!')), opt('You are taking it apart.', say('groom', 'I\'ll put it back. I\'m nearly sure I\'ll put it back.'))),
        say('groom', 'I come through here at nineteen, all in love, and I carved her name on a stone and said it\'d stand as long as we did. Well. It\'s stood a sight longer.'), say('groom', 'I\'m gettin\' married Thursday, to her sister, and she wants to come and see the cairn.'),
        T(opt('Tell her the truth. She may laugh.', say('groom', 'You ain\'t met her. You ain\'t met either of \'em.')), opt('Come down before it falls.', say('groom', 'It ain\'t goin\' to fall. It\'s been here hundreds of... did it just move?')),
          opt('Perhaps something is under there for a reason.', say('groom', 'It\'s a pile of rocks! What\'d be under it? More rocks!'))),
        { emote: 'groom', mark: '!' }, { exit: 'groom', to: [0, 8], wait: false }, ...come()(st, 'last_cairn'), ...look('f0'), { focus: 'f0', ms: 500 }, nar('The cairn breathes in. Bats pour out of the gaps, and the stones that are left begin to fit themselves together.'), SEAM],
      againCast: [groom({ at: [1, 9] })], again: [say('groom', 'It\'s sat back down. I think if we\'re very quiet... no. No, it\'s heard us.')],
      wonCast: [groom({ off: true })], won: [{ enter: 'groom', from: [0, 8], at: [3, 7] }, face('groom', 'p0'), ...look('groom'), say('groom', 'Found it! Look! That\'s her name. I spelled it wrong. All these years, and I spelled it wrong.'),
        nar('He helps you stack the stones again. You each put one on top, and you press it down hard.')] });
    return true;
  }
  if (!go()) { let n = 0; (function wait() { if (go()) return; if (++n < 800 && typeof setTimeout === 'function') setTimeout(wait, 25); })(); }
})();
