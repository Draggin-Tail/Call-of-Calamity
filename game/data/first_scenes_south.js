/* First-visit scenes of the orc lands and the goblin fens (design/first_visit_scenes.md, phase 3b), written like the others (first_scenes_human.js: zone, dress, come).
   Orcs speak plainly, in whole words: a deed nobody saw did not happen, and a lie to the face is the worst insult. Goblins talk fast and live fast, and know it.
   Creatures the zone's road fights did not have are in them now, less often (`less`, encounters.js). */
(function () {
  function go() {
    const C = window.GAME_CAMPAIGN, D = window.GAME_DATA, K = C && C.FIRST_KIT; if (!K || !K.zone || C.FIRST.reed_marsh) return false;
    const { say, nar, face, T, classLine, partyOf, dress, one, opt, come, look, SEAM, zone, roadTo, beast } = K;
    const orc = { race: 'orc' }, goblin = { race: 'goblin' }, foe = (race, primary, name, sex) => ({ primary, name, race, sex: sex || 'm' });
    const at = (c, where) => Object.assign({}, c, where), gone = { off: true };
    const ground = (map, theme, heights) => { const M = D.maps[map]; if (theme) M.theme = theme; if (heights) { M.heights = M.heights.map(r => r.slice()); Object.entries(heights).forEach(([k, h]) => { const [x, y] = k.split(','); M.heights[y][x] = h; }); } return map; };

    // ===================================================== The orc lands =====================================================
    const carter = one('carter', 'A carter', 'warrior', 'f', [7, 3], 'left', orc);
    zone('reed_marsh', { fight: true, beasts: true, map: ground(dress('first_reed_marsh', 'giants_tooth', { '8,4': '{' }), 'redrock', { '7,3': 2 }), name: 'What feels feet', faction: 'wild', text: 'The sand dimples in a line, and the line is coming closer.',
      foes: [beast('scorpion', 'Red Scorpion'), beast('scorpion', 'Red Scorpion'), beast('scorpion', 'Red Scorpion')],
      P: [[3, 4], [2, 4], [3, 3], [1, 4], [1, 3], [4, 3], [0, 4], [0, 3]], E: [[6, 4], [8, 3], [9, 4], [10, 3], [10, 4], [11, 4], [11, 3], [12, 4]] }, {
      from: [0, 5], cast: [carter],
      steps: (st, walk) => [nar('The track runs between high red walls. A cart stands in the middle of it with no ox. An orc woman is sitting on a rock beside it with her feet pulled up.'),
        ...walk, ...look('carter'), face('carter', 'p0'), say('carter', 'Stop walking.'),
        T(opt('What is wrong?', say('carter', 'They feel feet. You have a great many feet.')), opt('Where is your ox?', say('carter', 'Under.')), opt('Why should we?', say('carter', 'Do not, then. I will have company for a short while.'))),
        say('carter', 'I have sat here two days. I have sung every song I know, and they do not mind singing. This morning I put one boot down. I liked that boot.'),
        T(opt('Can you jump to us?', say('carter', 'I can. Then there will be more feet where you are. Is that what you want?')), opt('How many are there?', say('carter', 'I thought three. Then you came, and the sand moved in more places.')),
          opt('We will stamp, and see what comes.', say('carter', 'Ha! Good. I will watch. I will tell everyone.'))),
        nar('The sand between you and the cart dimples, in a line, and the line is coming closer.'), ...come()(st, 'reed_marsh'), ...look('f0'), { focus: 'f0', ms: 400 }, { exit: 'carter' }, SEAM],
      againCast: [carter], again: [say('carter', 'You again. I have run out of songs. Do you know any?')],
      wonCast: [carter], won: [{ walk: 'carter', to: [6, 4] }, face('carter', 'p0'), ...look('carter'), nar('The orc climbs down, and stands on the ground with both feet, and sighs.'), say('carter', 'I saw it all. I will tell it better than it was.')] });

    zone('ashfall_reach', { map: dress('first_ashfall_reach', 'ashfall_reach', { '7,10': 'ruin_door' }) }, { from: [1, 9], party: [[5, 11], [5, 10], [4, 10], [4, 11], [3, 11], [3, 10]],
      cast: [one('sweeper', 'A sweeper', 'cleric', 'f', [7, 11], 'down', Object.assign({ portrait: 'shaman' }, orc))],
      steps: (st, walk) => { const r = roadTo(st); return [nar('Red dust comes down as softly as snow. In the middle of nothing stands one doorway, with a clean step. An old orc woman is sweeping it.'),
        ...walk, ...look('sweeper'), face('sweeper', 'p0'), say('sweeper', 'Wipe your feet.'),
        T(opt('You have a beautiful step.', say('sweeper', 'I have. It is the only one left.')), opt('There is no house.', say('sweeper', 'There is a house. You are standing on the roof.')), opt('The dust will win.', say('sweeper', 'Yes. But it will have to work for it.'))),
        say('sweeper', 'There is a whole street under you. A smith, and a well, and a man who sold bad beer. The wind turned, and it fell for a year, and they all went.'),
        say('sweeper', 'My sons were away fighting. I said, if the door goes under as well, how will they know which house?'),
        T(opt('We could help you dig.', say('sweeper', 'You are kind. Where would you put it?')), opt('How long have they been gone?', say('sweeper', 'I do not count it. If I count it, I will know.')),
          opt('They are not coming back.', say('sweeper', 'You have said it to my face. Good. Nobody else has dared. Now move. You are on the clean part.'))),
        say('sweeper', (r ? r + ' is that way. ' : '') + 'Walk where it is hard. Where it is soft, there is a chimney.'), face('sweeper', 'down'), nar('When you look back, you cannot see the woman for the dust. You can hear the broom.')]; } });

    const spires = Object.fromEntries(Object.entries(D.maps.obsidian_terraces.props).map(([k, v], i) => [k, v === 'b' ? 'b' : i % 3 ? null : 'S']));   // the same steps, as red rock
    const hunter = one('hunter', 'A hunter', 'berserker', 'f', [5, 6], 'left', orc);
    zone('obsidian_terraces', { fight: true, beasts: true, map: ground(dress('first_obsidian_terraces', 'obsidian_terraces', spires), 'redrock'), name: 'It had a mate', faction: 'wild', text: 'Something heavy is coming down the steps. It is looking for whoever did that.',
      foes: [beast('basilisk', 'The Mate'), beast('sun_scorpion', 'Sun Scorpion'), beast('sun_scorpion', 'Sun Scorpion')],
      P: [[3, 6], [2, 5], [3, 5], [2, 6], [2, 4], [1, 6], [1, 5], [3, 4]], E: [[8, 6], [7, 4], [7, 8], [8, 5], [8, 8], [9, 6], [9, 5], [9, 7]] }, {
      from: [0, 7], cast: [at(hunter, { at: [6, 6], off: true })],
      steps: (st, walk) => [...walk, { enter: 'hunter', from: [6, 6], at: [5, 6] }, ...look('hunter'), face('hunter', 'p0'), nar('An orc woman limps down the red steps toward you, covered in blood. Most of it is green. She is furious.'), say('hunter', 'You! Were you looking up? Just now? Did you see it?'),
        T(opt('No. Are you badly hurt?', say('hunter', 'What does that matter? You did not see!')), opt('See what?', say('hunter', 'Nothing, now! Nothing at all, if you did not see it!')), opt('We saw you limping.', say('hunter', 'Wonderful. They will sing of that.'))),
        say('hunter', 'I killed the great basilisk of the Terraces. Alone. With a knife. It took all morning. And nobody saw it, so it did not happen. So now I must go back up and kill another one, and my leg is broken.'),
        T(opt('We believe you.', say('hunter', 'Believe! What can I do with believe?')), opt('Sit down. You cannot fight on that.', say('hunter', 'I can. I will only be very slow.')), opt('It sounds as if you lost a witness.', say('hunter', 'I lost a whole morning!'))),
        ...come([[11, 6], [10, 4], [10, 8]])(st, 'obsidian_terraces'), ...look('f0'), face('hunter', 'f0'), nar('Something heavy is coming down the steps behind her. It is looking for whoever did that. Scorpions scatter ahead of it.'),
        say('hunter', 'Ah. It had a mate. Well, then. You fight, and I will sit here and see it. One of us will get a story out of today.'), { exit: 'hunter', to: [1, 7] }, { focus: 'f0', ms: 400 }, SEAM],
      again: [nar('The hunter is sitting where she can see everything. "I saw that, too," she says. "I will tell people it was dark."')],
      wonCast: [at(hunter, gone)], won: [{ enter: 'hunter', from: [1, 7], at: [4, 7] }, face('hunter', 'p0'), ...look('hunter'), say('hunter', 'I saw it. Every blow. You were slow on the left, but I will not put that in.'),
        T(opt('Show us where yours fell. We will say we saw it.', say('hunter', 'You would lie for me? That is a terrible thing to offer. Thank you. No.')), opt('Show us the body.', say('hunter', 'The body. The body! It is still up there! Help me up! Help me up the steps!')),
          opt('We had help. It was tired.', say('hunter', 'Ha! It was tired. Yes. I will take that.')))] });

    const dry = Object.fromEntries(Object.entries(D.maps.molten_run.props).filter(([, v]) => v === 'l' || v === 'v').map(([k]) => [k, null]));   // a riverbed with nothing in it
    const crowd = [[5, 5], [7, 4], [5, 9], [8, 9]].map((xy, i) => one('crowd' + i, 'A young orc', ['squire', 'scout', 'warrior', 'rogue'][i], i % 2 ? 'f' : 'm', xy, i < 2 ? 'down' : 'up', orc));
    zone('molten_run', { fight: true, map: ground(dress('first_molten_run', 'molten_run', dry), 'redrock'), name: 'Nobody walks the Run', faction: 'outlaws', text: 'They said fine! Everybody heard it!',
      foes: [foe('orc', 'berserker', 'Dare-leader'), foe('orc', 'squire', 'His Cousin'), foe('orc', 'rogue', 'Loudest Friend', 'f')],
      P: [[3, 7], [2, 7], [3, 6], [2, 6], [2, 8], [3, 8], [1, 7], [1, 6]], E: [[7, 7], [8, 6], [7, 8], [8, 7], [9, 6], [9, 7], [10, 7], [9, 8]] }, {
      from: [0, 8], foes: gone, lead: 'Dare-leader', cast: crowd,
      steps: (st, walk) => [nar('A dry riverbed runs down between red banks, as straight as a street. Orcs line both sides, very young and very loud.'),
        ...walk, ...come([[10, 5]])(st, 'molten_run'), ...look('f0'), face('f0', 'p0'), nar('Three of them jump down into your way.'), say('f0', 'You are walking. Nobody walks the Run!'),
        T(opt('We do not want any trouble.', say('f0', 'Then you have come to the wrong river!')), opt('What do they do, then?', say('f0', 'They ride it, or they fight for it. Where are your wolves?')), opt('Get out of the road.', say('f0', 'Yes! You see? This one understands!'))),
        say('f0', 'My brother fell here, and broke both arms, and he is the happiest man I know. So. No wolves. You fight us to the far stone, and if you win, you may walk as slowly as you like.'),
        T(opt('Nobody gets killed. Agreed?', say('f0', 'Killed? My mother is watching! She is over there!')), opt('Fine.', say('f0', 'They said fine! Everybody heard it!')), opt('Your mother will be carrying you home.', say('f0', 'She says it is about time somebody did!'))),
        ...crowd.map((c, i) => ({ exit: c.id, to: [[6, 1], [8, 2], [5, 9], [8, 9]][i], wait: i === 3 ? undefined : false })), SEAM],
      again: [say('f0', 'You came back! Nobody comes back! Mother! They came back!')],
      wonCast: [one('leader', 'Dare-leader', 'berserker', 'm', [6, 7], 'left', orc)], won: [nar('They get up one at a time, spitting out red grit and grinning.'), ...look('leader'), say('leader', 'Again! No? Tomorrow! No? I have a tooth loose! Look! Look!')] });

    zone('warbanner_hill', { map: dress('first_warbanner_hill', 'warbanner_hill', { '5,12': 'n', '12,13': 'n', '9,12': 'n' }) }, { from: [7, 15], party: [[8, 13], [7, 13], [7, 14], [8, 14], [6, 14], [6, 13]],
      cast: [one('old', 'An old soldier', 'warlord', 'm', [9, 13], 'right', Object.assign({ portrait: 'marksman' }, orc))],
      steps: (st, walk) => { const r = roadTo(st); return [nar('The hill bristles with the flags of everyone who ever lost to the orcs. An old soldier stands among them with a needle and thread. He is mending one.'),
        ...walk, ...look('old'), face('old', 'p0'), say('old', 'Hold this corner. Not like that. It is silk.'),
        T(opt('[Hold the corner.]', say('old', 'Good. You have mended things.')), opt('That is not your flag.', say('old', 'No. It belonged to the men who killed my captain.')), opt('Why not let it rot?', say('old', 'If it rots, who did we beat?'))),
        say('old', 'The young ones come up here and spit. They think these were weak men. I was there. This one, they held a ford for four days, and there were thirty of them, and at the end there was a boy standing on the others to keep this out of the water.'),
        say('old', 'I took it from him. It was the hardest thing I ever lifted.'),
        T(opt('What happened to the boy?', say('old', 'He is a fishmonger. He writes to me. His spelling is very bad.')), opt('You sound as if you admire them.', say('old', 'I beat them. Who else should I admire?')), opt('One day someone will mend yours.', say('old', 'I hope so. I hope they use small stitches.'))),
        say('old', (r ? r + ' is down the far side. ' : '') + 'Have you a banner of your own? No? Good. There is a pole free, and I would not like to look at it and think of you.'), face('old', 'right'),
        nar('He bites off the thread and smooths the silk flat with the side of his hand.')]; } });

    const shaman = one('pupil', 'A young shaman', 'shaman', 'm', [6, 9], 'up', orc);
    zone('ash_stair', { fight: true, beasts: true, name: 'So many grandmothers', faction: 'wild', text: 'There are faces in the ash. They look very disappointed.',
      foes: [beast('banshee', 'Somebody\'s Grandmother'), beast('mad_wisp', 'Great-Aunt'), beast('mad_wisp', 'Great-Aunt')],
      P: [[5, 12], [6, 12], [4, 12], [7, 12], [5, 13], [6, 13], [4, 13], [7, 13]], E: [[6, 8], [8, 8], [4, 9], [7, 8], [5, 8], [7, 9], [9, 9], [3, 9]] }, {
      from: [5, 13], cast: [shaman],
      steps: (st, walk) => [nar('Grey steps go up the hill to nowhere. A young orc shaman is coming down them backward, very fast, saying sorry.'),
        ...walk, { walk: 'pupil', to: [6, 11] }, ...look('pupil'), face('pupil', 'p0'), say('pupil', 'I asked for my grandmother! I did not say whose!'),
        T(opt('Slow down. What did you do?', say('pupil', 'I burned the herbs, and I said, come, grandmother. And they came. All of them. So many grandmothers!')), opt('Send them back.', say('pupil', 'They do not want to go back! They want to know why nobody visits!')),
          opt('You are not very good at this.', say('pupil', 'It is my first day!'))),
        ...classLine(st, 'shaman', 'Did you thank them for coming?', [{ wait: 600 }, say('pupil', '...Oh. Oh, no.')]),
        say('pupil', 'The old one said, climb the stair, and be polite, and ask for one thing. She said the dead are like anybody. They are not wicked. They have only been waiting a long time, and they have all got up at once.'),
        T(opt('Stay behind us, and keep saying sorry.', say('pupil', 'I am! I have been! I do not think they can hear it over themselves!')), opt('Can they be fought?', say('pupil', 'They can be tired. That is what my teacher does. She tires them out.')),
          opt('Then they can wait a little longer.', say('pupil', 'Do not say that so loud! They hate that!'))),
        ...come()(st, 'ash_stair'), ...look('f0'), { focus: 'f0', ms: 400 }, nar('The ash on the steps lifts and turns, and there are faces in it. They look very disappointed.'), { exit: 'pupil', to: [9, 11] }, SEAM],
      againCast: [at(shaman, { at: [8, 11] })], again: [say('pupil', 'They have calmed down a little. They only want to know if you have eaten.')],
      wonCast: [at(shaman, gone)], won: [{ enter: 'pupil', from: [9, 11], at: [6, 11] }, ...look('pupil'), nar('The ash settles. One small drift of it stays a moment longer than the rest, close to the boy\'s hand.'), say('pupil', 'That one was mine.')] });

    zone('vent_of_the_dead', {}, { from: [6, 11], party: [[5, 9], [4, 9], [7, 9], [5, 10], [4, 10], [6, 10]],
      cast: [one('keeper', 'The name-keeper', 'wizard', 'm', [5, 8], 'up', orc)],
      steps: (st, walk) => { const r = roadTo(st), you = (partyOf(st)[0] || {}).name || 'You'; return [nar('Warm air sighs out of a crack in the ground, and there are words in it. An old orc stands over it with a pen and a thick book, writing them down.'),
        ...walk, ...look('keeper'), say('keeper', 'Quiet. It has a stammer today.'),
        T(opt('[Listen with him.]', say('keeper', 'There. Did you hear? A baker, I think. They come out warm.')), opt('What is it saying?', say('keeper', 'Names. Only ever names. I write them down, so that somebody has.')), opt('It is only the wind.', say('keeper', 'Yes? Then the wind knew my wife.'))),
        nar('The vent sighs again. This time, quite clearly, it says: "' + you + '."'), face('keeper', 'p0'), say('keeper', 'Ah. Is that one of you?'),
        T(opt('Does that mean I am going to die?', say('keeper', 'Yes. Not soon, I think. It does not say when. It says everybody, sooner or later.')),
          opt('You write down the dead. I am not dead.', say('keeper', 'We used to think it was only the dead. Then it said mine. That was thirty years ago. I have been very careful on stairs.')), opt('Cross it out.', say('keeper', 'I do not cross out. But I will write it small.'))),
        ...classLine(st, 'necro', 'It is not a warning. It is practicing, so that it says you properly.', [{ wait: 600 }, say('keeper', '...That is the kindest thing I ever heard about it.')]),
        say('keeper', (r ? 'Go on to ' + r + '. ' : 'Go on. ') + 'Do a few things. It is a dull book if they have not done anything.'), face('keeper', 'up'), nar('He blots the page. It has dried a little crooked. He looks at it for a while before he turns it over.')]; } });

    const farmer = one('farmer', 'A farmer', 'siegebreaker', 'm', [6, 6], 'down', Object.assign({ portrait: 'squire' }, orc));
    zone('cooling_fields', { fight: true, beasts: true, map: dress('first_cooling_fields', 'road_volcanic_b', { '7,6': 'sprout', '8,2': null, '3,3': null }), name: 'Worms in the field', faction: 'wild', text: 'The leaf trembles. Then the ground around it does.',
      foes: [beast('cave_worm', 'Field Worm'), beast('cave_worm', 'Field Worm'), beast('cave_worm', 'Field Worm')],
      P: [[4, 7], [3, 7], [5, 7], [3, 6], [3, 8], [2, 7], [2, 8], [4, 6]], E: [[9, 6], [6, 3], [10, 6], [8, 3], [5, 3], [9, 3], [7, 3], [10, 3]] }, {
      from: [1, 9], cast: [farmer],
      steps: (st, walk) => [nar('Everything here is black, from one side of the sky to the other, except for one green leaf. An orc farmer is standing beside it with a club.'),
        ...walk, ...look('farmer'), face('farmer', 'p0'), say('farmer', 'That is close enough.'),
        T(opt('It is a fine turnip.', say('farmer', 'It is. You have a good eye. It is very fine.')), opt('Is that all there is?', say('farmer', 'That is all there is so far.')), opt('You are guarding a turnip.', say('farmer', 'I am guarding next year.'))),
        say('farmer', 'Three years I have carried water here. My neighbors said, the ground is dead, and they went to be soldiers. In the first year, nothing. In the second year, nothing, but it was a better nothing.'), say('farmer', 'And now look. I have not slept since it came up. I have told it about my whole family.'),
        T(opt('What are you afraid of?', say('farmer', 'If one thing can live here, then so can another. And I am not the only one who has been waiting for a turnip.')), opt('Pull it up and eat it.', say('farmer', 'Eat him? He is the father! He is for seed!')), opt('All that for one meal.', say('farmer', 'You have never been hungry properly. It gives you plans.'))),
        nar('The leaf trembles. Then the ground around it does.'), ...come()(st, 'cooling_fields'), ...look('f0'), face('farmer', 'f0'), say('farmer', 'Not him! Take me! Take them!'), { exit: 'farmer', to: [1, 8] }, { focus: 'f0', ms: 400 }, SEAM],
      againCast: [at(farmer, { at: [5, 6] })], again: [say('farmer', 'He is still here! He lost a leaf. He is being very brave.')],
      wonCast: [at(farmer, gone)], won: [{ enter: 'farmer', from: [1, 8], at: [6, 6] }, ...look('farmer'), nar('The farmer digs in the broken earth with his hands. He stops. Then he laughs out loud.'), face('farmer', 'p0'),
        say('farmer', 'They have turned the whole field over! Do you see? I could not have plowed it better! Worms! Who would have thought of worms?')] });

    // ===================================================== The goblin fens =====================================================
    zone('saltmere', { fight: true, name: 'The polite robbers', faction: 'outlaws', text: 'Right, lads. They want the other sort.',
      foes: [foe('goblin', 'rogue', 'Polite Robber'), foe('goblin', 'scout', 'Reed Bed'), foe('goblin', 'rogue', 'Other Reed Bed', 'f')],
      P: [[8, 13], [7, 13], [9, 13], [7, 14], [8, 14], [6, 13], [6, 14], [9, 14]], E: [[9, 10], [4, 11], [13, 11], [8, 9], [13, 10], [10, 8], [8, 8], [11, 8]] }, {
      from: [7, 15], foes: { face: 'down' }, lead: 'Robber',
      cast: [], steps: (st, walk) => [nar('The reeds all look the same, and so do the channels. A goblin is standing at the water\'s edge, looking delighted to see you.'),
        ...walk, ...look('f0'), face('f0', 'p0'), say('f0', 'Hello! That\'s you robbed, then.'),
        T(opt('I beg your pardon?', say('f0', 'Oh, lovely manners! It\'s a pleasure to rob you.')), opt('We still have everything.', say('f0', 'For now. I like to say it first. Saves shoutin\'.')), opt('There is one of you.', say('f0', 'There is! On this side!'))),
        { focus: 'f1', ms: 600 }, { emote: 'f1', mark: '!' }, { emote: 'f2', mark: '!' }, nar('Two reed beds stand up. They were not reed beds.'), { focus: 'f0', ms: 300 },
        say('f0', 'See, folk get all upset when it comes as a surprise. So we do it polite. You put your things in the boat, we show you the way out. People have thanked us. We had a letter.'),
        T(opt('We could pay you to guide us.', say('f0', 'That\'s the same thing with more steps!')), opt('No.', say('f0', 'Aw. You was doin\' so well.')), opt('You should have brought more friends.', say('f0', 'That\'s what me mum says. Right, lads. They want the other sort.'))), SEAM],
      again: [say('f0', 'Repeat custom! I told you, lads! It\'s the manners!')],
      won: [nar('There is a boat in the reeds. There is a letter in it, folded small and much handled. It says: "Thank you for not hurting my husband. He talks about it all the time."')] });

    const sack = { id: 'sack', name: 'Sack', primary: 'apprentice', race: 'goblin', sex: 'm', team: 'P', at: [6, 6], face: 'down', art: 'sack', noFace: true };
    zone('quicklime_pits', { fight: true, name: 'The overflow men', faction: 'outlaws', text: 'I know. I dug it. It\'s good work, that pit.',
      foes: [foe('goblin', 'warrior', 'Pit Boss'), foe('goblin', 'rogue', 'Sack Man'), foe('goblin', 'scout', 'Other Sack Man')],
      P: [[5, 9], [4, 9], [6, 9], [3, 9], [4, 8], [3, 8], [2, 9], [7, 9]], E: [[5, 5], [4, 6], [7, 5], [3, 5], [4, 5], [3, 6], [2, 5], [7, 4]] }, {
      from: [1, 8], foes: { face: 'down' }, cast: [sack],
      steps: (st, walk) => [nar('White pits, white ground and a white sky. Three goblins are swinging a large sack. "One," they say. "Two."'),
        ...walk, ...look('f0'), { emote: 'sack', mark: '!' }, say('sack', 'I can hear somebody! Hello? Hello!'), face('f0', 'p0'), say('f0', 'Laundry.'),
        T(opt('Your laundry is frightened.', say('f0', 'It\'s delicates.')), opt('Open the sack.', say('f0', 'Can\'t. It\'s wet.')), opt('Is he anyone important?', say('f0', 'He was on Tuesday.'))),
        say('sack', 'I am not laundry! I\'m a bookkeeper!'), say('f0', 'We ain\'t with nobody, if you\'re wonderin\'. We just do the overflow. Somebody\'s in the way, they come down the channel, we do the pits.'),
        say('f0', 'We don\'t ask. I asked once. It was ever such a sad story, and I still had to do it, so what\'s the good of that?'),
        T(opt('Put him down. You did not see us, and we did not see you.', say('f0', 'But he\'d see me. He\'s got an eyehole.')), opt('Put him down.', say('f0', 'We get paid by the sack, see. There\'s more sacks in the boat.')), opt('There is room in that pit for three.', say('f0', 'I know. I dug it. It\'s good work, that pit.'))), { exit: 'sack' }, SEAM],
      againCast: [sack], again: [say('sack', 'Oh, thank goodness! Is it you again? They\'ve stopped for lunch!')],
      wonCast: [one('book', 'A bookkeeper', 'apprentice', 'm', [5, 7], 'down', Object.assign({ portrait: 'acolyte' }, goblin))], won: [face('book', 'p0'), ...look('book'), say('book', 'I only added it up right. That\'s all I did! They asked me to add it up, and I added it up right!'),
        nar('He shakes your hand for a long time. Then he corrects the count on the pit boss\'s slate, and goes home.')] });

    const girl = one('girl', 'A goblin girl', 'scout', 'f', [4, 2], 'right', Object.assign({ wee: .78 }, goblin));
    zone('rotwood', { fight: true, beasts: true, name: 'The forty-eighth owl', faction: 'wild', text: 'It has the feathers, and it has the shape. It has only one eye.',
      foes: [beast('watching_eye', 'The Forty-Eighth'), beast('giant_spider', 'Rotwood Spider'), beast('giant_spider', 'Rotwood Spider')],
      P: [[3, 2], [2, 2], [2, 3], [1, 2], [1, 3], [2, 1], [1, 1], [0, 2]], E: [[8, 2], [7, 3], [9, 1], [9, 2], [7, 2], [9, 3], [10, 1], [9, 5]] }, {
      time: 'Night', from: [0, 4], cast: [girl],
      steps: (st, walk) => [nar('The trees are dead and up to their knees in water. Every branch has an owl on it. A goblin girl stands on a hummock, pointing at them one by one.'),
        ...walk, ...look('girl'), say('girl', 'Forty-six, forty-seven. Shh. You\'ve to do it every night.'), face('girl', 'p0'),
        T(opt('What are you counting for?', say('girl', '\'Cause there\'s forty-seven owls. I know all of \'em. That\'s Gran. She ain\'t really me gran. She\'s just cross.')), opt('They are only owls.', say('girl', 'They\'re all only owls. That\'s what you\'re checkin\'.')), opt('It is late. Go home.', say('girl', 'Can\'t. I ain\'t finished.'))),
        say('girl', 'Me brother used to do it. He done it right, every night, and then one night he come in and says, forty-eight, mam! Ever so pleased. And he went back out to have a look at the new one.'),
        T(opt('I am sorry.', say('girl', 'S\'all right. He\'d have been old by now, anyway. He\'d have been fifteen.')), opt('How many are there tonight?', say('girl', 'I dunno. You lot made me lose me place. Forty-six. Forty-seven.')), opt('[Look at the trees.]', say('girl', 'You see it? Don\'t look at it. Count past it.'))),
        face('girl', 'right'), { wait: 500 }, say('girl', 'Forty-eight.'), ...come()(st, 'rotwood'), ...look('f0'), { focus: 'f0', ms: 600 },
        nar('All the owls turn to look at one branch. What is sitting there has done its best. It has the feathers, and it has the shape. It has only one eye.'), nar('Below it, the webs begin to move.'), { exit: 'girl', to: [0, 4] }, SEAM],
      againCast: [at(girl, { at: [0, 3] })], again: [say('girl', 'It\'s still here. I think it wants to be one.')],
      wonCast: [at(girl, gone)], won: [{ enter: 'girl', from: [0, 4], at: [4, 2] }, face('girl', 'right'), ...look('girl'), say('girl', 'Forty-seven.'), nar('She counts them once more, to be certain. Then she says good night to each of them, by name.')] });

    const eater = one('eater', 'An eel-eater', 'rogue', 'm', [7, 9], 'left', goblin), chest = { id: 'chest', name: 'A chest', primary: 'squire', team: 'E', at: [5, 6], art: 'chest' };
    zone('the_sump', { fight: true, beasts: true, name: 'A chest nobody stole', faction: 'wild', text: 'The chest opens, slowly, all by itself.',
      foes: [beast('mimic', 'The Chest'), beast('mimic', 'Another Chest'), beast('mimic', 'Another Chest')],
      P: [[5, 9], [4, 9], [6, 9], [4, 10], [5, 10], [6, 10], [5, 11], [6, 11]], E: [[5, 6], [2, 10], [8, 10], [6, 6], [4, 6], [8, 9], [7, 6], [3, 7]] }, {
      from: [5, 11], cast: [eater, chest],
      steps: (st, walk) => [nar('All the water in the fen ends up here, in the dark. On the edge of the pit stands a fine oak chest with iron corners. A goblin stands a long way back from it, eating an eel.'),
        ...walk, ...look('eater'), face('eater', 'p0'), say('eater', 'Go on, then. Have a look. I\'ll wait here.'),
        T(opt('Is it yours?', say('eater', 'No! No, no. Nobody\'s. It\'s been there since me dad was little.')), opt('What is in it?', say('eater', 'Couldn\'t tell you. Nobody\'s ever told me. They go and look, and then they don\'t tell me.')), opt('It looks valuable.', say('eater', 'Don\'t it just. Lovely iron. It was copper when I was a kid.'))),
        say('eater', 'You ain\'t from here, so I\'ll say it slow. This is the fens. Folk here\'d steal the smell off your dinner. And that\'s a big old chest, no lock, all by itself, by a main road, thirty years. And there it sits.'),
        ...classLine(st, 'rogue', 'I have been trying to work out why I did not want to touch it. I have never felt that before.', [say('eater', 'That\'s your gran talkin\', that is. You listen to her.')]),
        T(opt('Thank you for the warning.', say('eater', 'Don\'t thank me. I had money on you.')), opt('[Throw a stone at it.]', say('eater', 'Oh, I wouldn\'t. It don\'t like to be thought of as furniture.')), opt('You let people walk up to it.', say('eater', 'I let strangers. I ain\'t a monster. That\'s the monster.'))),
        ...look('chest'), { focus: 'chest', ms: 700 }, { exit: 'chest' }, ...come(null, [0])(st, 'the_sump'), { focus: 'f0', ms: 500 }, { exit: 'eater', to: [9, 8], wait: false }, ...come(null, [1, 2, 3, 4, 5])(st, 'the_sump'),
        nar('The chest opens, slowly, all by itself. There is a tongue in it. Behind you, where there was nothing a moment ago, stand more chests.'), SEAM],
      againCast: [at(eater, { at: [7, 11] })], again: [say('eater', 'They\'ve put a bow on it. They must\'ve liked you.')],
      won: [nar('There is treasure inside after all: one boot, a great many buckles, and a small brass plate that says "Please return to owner."')] });

    zone('sulphur_springs', {}, { from: [0, 11], party: [[3, 9], [2, 9], [3, 10], [2, 10], [4, 10], [4, 11]],
      cast: [one('taster', 'An old alchemist', 'alchemist', 'm', [3, 8], 'left', goblin)],
      steps: (st, walk) => { const r = roadTo(st); return [nar('Yellow pools steam in the sun and smell of bad eggs. A very old goblin is going from one to the next with a spoon. He sips, waits, and makes a note.'),
        ...walk, ...look('taster'), say('taster', 'Number eleven. Tongue\'s gone numb. That\'s new.'), face('taster', 'p0'),
        T(opt('Should you be drinking that?', say('taster', 'Somebody\'s got to. I did use to have an assistant.')), opt('What are you looking for?', say('taster', 'Dunno yet! Could be soap. I found soap once. I was very ill.')), opt('You will kill yourself.', say('taster', 'At my age? It\'d have to hurry.'))),
        say('taster', 'I\'m twenty-nine. Go on, look shocked, I like it. Everybody I was young with is under the Mire. And d\'you know what we left \'em, our whole lot? A song about a duck.'), say('taster', 'So I thought, right. I\'ll find one thing. One thing that\'s some use. And they\'ll have to say me name when they ask for it.'),
        ...classLine(st, 'alchemist', 'Number eleven. Did your fingers tingle before the tongue, or after?', [say('taster', 'Before! Oh, you lovely thing. Nobody ever asks that. Write that down. Write down that they asked!')]),
        T(opt('What would you want it to be?', say('taster', 'Somethin\' for a baby\'s cough. There\'s ever such a lot of babies.')), opt('What if you find nothing?', say('taster', 'Then whoever\'s next can skip the first eleven. That\'s somethin\'.')), opt('At least it was a good song.', say('taster', 'It wasn\'t! It doesn\'t even rhyme!'))),
        say('taster', (r ? r + ' is past the green one. ' : 'If you\'re goin\', go past the green one. ') + 'Don\'t breathe in by the green one.'), face('taster', 'right'), nar('He wipes the spoon on his sleeve and looks at number twelve. He takes off his hat to it first.')]; } });

    zone('bone_bridge', {}, { from: [7, 15], party: [[8, 12], [7, 12], [9, 12], [7, 13], [6, 13], [7, 14]],
      cast: [one('toll', 'The toll-keeper', 'cleric', 'f', [8, 11], 'down', goblin)],
      steps: (st, walk) => { const r = roadTo(st); return [nar('The bridge is white, and it is not made of wood. At this end stands a goblin woman with a jar. The jar is full of teeth.'),
        ...walk, ...look('toll'), face('toll', 'p0'), say('toll', 'One each. Don\'t have to be your own.'),
        T(opt('We did not bring any spare.', say('toll', 'Nobody does. That\'s all right. I don\'t pull \'em. I\'m not a dentist.')), opt('What do you want with teeth?', say('toll', 'They go in the bridge. What d\'you think you\'re standin\' on?')), opt('And if we walk past you?', say('toll', 'Then you walk past me. It\'s the bridge you want to worry about.'))),
        say('toll', 'It\'s all folk, this. Folk who wanted to be some use, after. My mum\'s just there, third rib on the left. She couldn\'t abide gettin\' her feet wet.'), say('toll', 'So you pay a bit in, and it holds you up, and one day you\'re the bit that\'s paid. It\'s fair. It\'s about the only thing that is.'),
        T(opt('May we step over her?', say('toll', 'Oh, no. Step on her. She\'d be livid if you didn\'t.')), opt('We still have no teeth.', say('toll', 'Hold your horses. I\'m lookin\' you up.')), opt('That is horrible.', say('toll', 'Is it? Where d\'you put yours? In a box? In the dark?'))),
        face('toll', 'right'), nar('She runs a finger down a long list scratched into the rail.'), face('toll', 'p0'),
        say('toll', 'Here we are. You\'re paid. Woman come through in the spring, and she gave me a whole handful. Said there\'d be some lot along one day that hadn\'t thought to bring any. Didn\'t leave a name. They don\'t, that sort.'),
        say('toll', r ? 'Off you go. ' + r + ', if you\'re goin\' that way, and tell \'em the bridge is sound.' : 'Off you go. And tell \'em the bridge is sound.'), nar('It does not creak. As you cross, it feels a little like being carried.')]; } });

    const seller = one('seller', 'A salt-seller', 'scout', 'm', [6, 10], 'down', goblin), brother = one('brother', 'His brother', 'rogue', 'm', [6, 2], 'down', goblin);
    zone('leech_ford', { fight: true, beasts: true, map: dress('first_leech_ford', 'leech_ford', { '5,10': '3', '7,2': '4' }), name: 'What is in the water', faction: 'wild', text: 'SALE\'S OFF! SALE\'S OFF, BRUV!',
      foes: [beast('cave_worm', 'Ford Leech'), beast('cave_worm', 'Ford Leech'), beast('cave_worm', 'Ford Leech')],
      P: [[7, 9], [8, 9], [7, 10], [8, 10], [5, 9], [4, 9], [9, 9], [9, 10]], E: [[7, 6], [5, 6], [9, 6], [6, 5], [8, 5], [4, 6], [10, 6], [7, 5]] }, {
      from: [8, 11], cast: [seller, brother],
      steps: (st, walk) => [nar('The ford is shallow, brown and quite still. A goblin has a stall on the near bank. His brother has one on the far bank. They are both selling salt.'),
        ...walk, ...look('seller'), face('seller', 'p0'), say('seller', 'Salt! Get your salt! Cheap this side, dear that side!'),
        T(opt('Why is it dearer over there?', say('seller', 'You\'ll want it more over there.')), opt('What is in the water?', say('seller', 'Water! Mostly! Some of it\'s water!')), opt('We do not need salt.', say('seller', 'Ooh, he\'ll be pleased. BRUV! GOT SOME BRAVE ONES!'))),
        say('seller', 'Trick is, you run. You run like your mum\'s callin\'. They\'re only slow when they\'ve eaten, and they ain\'t eaten since the priest. Big fella. Very calm. He waded.'),
        T(opt('How big are they?', say('seller', 'How big\'s your leg?')), opt('A handful of salt, then.', say('seller', 'There you go, and good luck to... oh. Oh, they\'re up early.')), opt('You could put up a sign.', say('seller', 'We did. They ate it.'))),
        ...come()(st, 'leech_ford'), ...look('f0'), { focus: 'f0', ms: 500 }, nar('The water in the ford humps up, all in one piece. Then it comes apart into several pieces.'), say('seller', 'SALE\'S OFF! SALE\'S OFF, BRUV!'),
        { exit: 'seller', to: [2, 11], wait: false }, { exit: 'brother', to: [6, 0] }, SEAM],
      againCast: [at(seller, { at: [6, 11] })], again: [say('seller', 'You\'ve gone ever so pale. It suits you. Salt?')],
      wonCast: [seller, brother], won: [face('seller', 'p0'), ...look('seller'), say('seller', 'You\'ve ruined us! What are we meant to sell now?'), { focus: 'brother', ms: 700 }, say('brother', 'TOWELS!')] });

    zone('mist_trail', {}, { time: 'Evening', from: [9, 11], party: [[6, 10], [7, 10], [6, 11], [7, 11], [8, 10], [8, 11]],
      cast: [one('widow', 'A goblin widow', 'acolyte', 'f', [5, 10], 'left', goblin)],
      steps: (st, walk) => { const r = roadTo(st); return [nar('The mist is so thick that your lantern only lights the lantern. Somebody is waiting beside the path. She is a goblin, grey at the ears, with a blanket and a flask.'),
        ...walk, ...look('widow'), face('widow', 'p0'), say('widow', 'Stop if you\'re stoppin\'. He\'s nearly on.'),
        T(opt('Who is?', say('widow', 'Shh. You\'ll like him.')), opt('There is nobody here.', say('widow', 'No. There ain\'t. Shh.')), opt('We have no time for this.', say('widow', 'You\'ve time. It\'s ever so short.'))),
        face('widow', 'left'), { wait: 700 }, nar('The mist stirs. Out of it, close by, comes a man\'s voice, cheerful and a little out of breath. "Mind the puddle, love," it says.'), nar('That is all.'), face('widow', 'p0'),
        say('widow', 'There. Eight years. It keeps things, this mist. Not the big things. I come here the whole first winter to see if it\'d got him sayin\' somethin\' lovely.'), say('widow', 'It\'d got that. We was out for eels. I stepped in the puddle and all.'),
        T(opt('It is rather lovely.', say('widow', 'It is, ain\'t it? I didn\'t think so at the time. I called him a name.')), opt('Why do you still come?', say('widow', '\'Cause he says it every night. Rude not to be here.')), opt('It is only an echo.', say('widow', 'So\'s everybody, love. Give it time.'))),
        say('widow', (r ? 'You\'ll be wantin\' ' + r + '. ' : '') + 'Keep the wet on your left. And say somethin\' nice while you\'re in there. You never know which bit it\'ll keep.'),
        nar('Nobody can think of anything to say. A little way on, there is a puddle in the path. You all go round it.')]; } });
    return true;
  }
  if (!go()) { let n = 0; (function wait() { if (go()) return; if (++n < 800 && typeof setTimeout === 'function') setTimeout(wait, 25); })(); }
})();
