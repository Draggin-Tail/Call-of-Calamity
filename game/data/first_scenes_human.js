/* First-visit scenes of the human land's wild zones (design/first_visit_scenes.md, phase 2): nine that turn into fights and four quiet ones. The rules are in
   first_scenes.js. Here each zone() writes its entry in C.FIRST and its scenes: first_<place>, _again (the short one after a loss) and _won.
   Tiles are the map's stored ones, on leaning boards too. dress() copies a battle map with a few things added, so what the scene talks of is still there in the fight. */
(function () {
  function go() {
    const C = window.GAME_CAMPAIGN, D = window.GAME_DATA; if (!C || !D || !C.FIRST_KIT || C.FIRST.beacon_hill) return false;
    const { say, nar, face, T, all, P6, company, enter, foesOf, classLine } = C.FIRST_KIT, F = C.FIRST;
    // a null takes the thing that stood there away
    const dress = (id, base, props) => { const M = D.maps[base], all = Object.assign({}, M.props, props); Object.keys(all).forEach(k => { if (!all[k]) delete all[k]; });
      D.maps[id] = Object.assign({}, M, { staged: true, pool: undefined, props: all, rocks: (M.rocks || []).filter(r => !(String(r) in props)).concat(Object.keys(props).filter(k => props[k]).map(k => k.split(',').map(Number))) }); return id; };   // its starting tiles are set by zone()
    const one = (id, name, primary, sex, at, dir, more) => Object.assign({ id, name, primary, sex, team: 'P', at, face: dir || 'down' }, more || {});
    const opt = (label, ...then) => ({ label, silent: /^\[/.test(label) || undefined, then });
    const come = (from, who) => (st, id) => { const n = foesOf(st, id).length, at = F[id].E; return (who || at.map((x, i) => i)).filter(i => i < n).map((i, k, L) => ({ enter: 'f' + i, from: from ? from[i % from.length] : undefined, at: at[i], wait: k === L.length - 1 ? undefined : false })); };
    const look = to => all(P6, to), SEAM = { seam: 1 };
    // a zone: X is its C.FIRST entry; S its scenes { time, party (quiet: where they stand), from (where they walk in), cast, foes (how the fight's units stand at first), lead (what the talk calls their leader), steps(st), again, won }
    function zone(id, X, S) {
      F[id] = Object.assign({ scene: 'first_' + id, map: id }, X); if (!X.fight) F[id].road = true;
      if (X.map && X.fight) D.maps[X.map].spawns = { P: X.P, E: X.E };
      const base = { map: F[id].map, place: C.NODES[id].name, time: S.time || 'Morning', raw: true }, tiles = X.P || S.party;
      const cast = st => typeof S.cast === 'function' ? S.cast(st) : S.cast || [], foes = (st, how) => X.fight ? foesOf(st, id, how).map((c, i) => i || !S.lead ? c : Object.assign(c, { name: S.lead })) : [];
      C.SCENES['first_' + id] = Object.assign({}, base, { cast: st => company(tiles, { off: true }).concat(foes(st, S.foes || { off: true }), cast(st)), steps: st => S.steps(st, enter(S.from, tiles)) });
      if (!X.fight) return;
      C.SCENES['first_' + id + '_again'] = Object.assign({}, base, { cast: st => company(tiles).concat(S.againCast || [], foes(st)), steps: [...look('f0'), face('f0', 'p0'), ...S.again, SEAM] });
      C.SCENES['first_' + id + '_won'] = Object.assign({}, base, { brief: true, cast: () => company(tiles).concat(S.wonCast || []), steps: S.won });
    }
    const roadTo = st => { const r = (st.world.wander || {}).road; return r ? C.NODES[r].name : null; };
    const man = (primary, name, sex) => ({ primary, name, race: 'human', sex: sex || 'm' }), beast = (primary, name) => ({ primary, name });

    Object.assign(C.FIRST_KIT, { dress, one, opt, come, look, SEAM, zone, roadTo, beast });

    // ===================================================== The Crownlands =====================================================
    zone('golden_reach', { fight: true, guided: true, map: dress('first_golden_reach', 'golden_reach', { '5,7': 'hay_cart' }), name: 'Debt-collectors', faction: 'outlaws', text: 'Up you get, lads.',
      foes: [man('rogue', 'Debt-Collector'), man('squire', 'Hired Fist'), man('scout', 'Ledger Lookout')],
      P: [[3, 10], [2, 10], [3, 11], [2, 11], [1, 10], [1, 11], [0, 10], [0, 11]], E: [[5, 8], [4, 8], [6, 6], [6, 8], [4, 6], [7, 6], [3, 7], [7, 8]] }, {
      from: [0, 11], foes: { face: 'down' }, lead: 'Collector',
      steps: (st, walk) => [nar('Wheat to the horizon, and one road through the middle of it. A hay cart has been pulled across the road. Men are waiting beside it, and one of them has a ledger open.'),
        ...walk, ...look('f0'), face('f0', 'p0'), say('f0', 'Mornin\'. You\'ll be the ones who owe.'),
        T(opt('I think you have the wrong people.', say('f0', 'Everybody says that. One bloke said it with his hand still in the cashbox.')),
          opt('Owe who?', say('f0', 'Owe me. I bought the debt. That\'s how it\'s done now, gods help us all.')),
          opt('Read me the name.', say('f0', 'Can\'t read, me. The lad reads. Lad\'s off sick.'))),
        say('f0', 'Book says a party on this road, carryin\' swords, owes eleven gold. You\'re a party. This is the road. Them\'s swords.'),
        T(opt('Eleven gold is not worth anyone\'s blood.', say('f0', 'It ain\'t. But let one off, and they\'ll all want lettin\' off.')),
          opt('We are not paying.', say('f0', 'No. They never do. Up you get, lads.')),
          opt('Close the book and go home.', say('f0', 'Can\'t. Home\'s in the book.'))), SEAM],
      again: [say('f0', 'Twelve gold now. There\'s a fee.')],
      won: [nar('The wind turns the pages of the ledger. There are a great many names in it. Every one of them owes eleven gold.')] });

    zone('beacon_hill', {}, { from: [5, 11], party: [[5, 8], [4, 8], [6, 8], [5, 9], [4, 9], [6, 9]],
      cast: [one('keeper', 'The keeper', 'squire', 'm', [6, 6], 'down', { portrait: 'marksman' }), one('fire', 'Fire', 'squire', 'm', [7, 6], 'down', { art: 'f', team: 'E' })],
      steps: (st, walk) => { const r = roadTo(st); return [nar('The great beacon stands on the hilltop, stacked and dry. A small flame burns beside it in an iron cage. The keeper sits with his back to both, watching the road.'),
        ...walk, ...look('keeper'), face('keeper', 'p0'), say('keeper', 'If you\'ve come to tell me it went out, I know. It was the once.'),
        T(opt('Anyone can fall asleep.', say('keeper', 'Anyone can. I\'m the one who\'s not allowed.')),
          opt('What happened when it went out?', say('keeper', 'Nothing. That\'s the terrible part. Nobody came. Nobody noticed till the baker said.')),
          opt('Then stay awake.', say('keeper', 'Thirty years I\'ve been told that, by people on their way to bed.'))),
        say('keeper', 'You light it for trouble, and they know at Crown Keep within the hour. But who\'s to say what\'s trouble? I watched three farms burn from this stool. Not big enough, they told me after.'),
        T(opt('What would you light it for?', say('keeper', 'Ask me when I\'ve done it.')),
          opt('You should have lit it.', say('keeper', 'Aye. I\'ve had a good long view of that.')),
          opt('You had your orders.', say('keeper', 'I did. They don\'t half burn slow, though.'))),
        ...r ? [say('keeper', 'You can see ' + r + ' from up here, if you want somewhere to be. It\'s a road for daylight.')] : [], face('keeper', 'down'), nar('As you go down the hill, he is counting chimneys.')]; } });

    const stones = [[4, 7], [6, 7], [8, 7], [5, 9], [7, 9], [4, 5], [6, 5], [8, 5], [5, 3]].map((at, i) => ({ id: 'g' + i, name: 'Stone', primary: 'squire', team: 'E', at, art: 'g' }));
    zone('hollow_fields', {}, { from: [0, 11], party: [[4, 8], [3, 9], [5, 8], [3, 10], [4, 10], [2, 9]],
      cast: stones.concat([one('vet', 'A veteran', 'warrior', 'm', [6, 6], 'up', { portrait: 'cleric' })]),
      steps: (st, walk) => { const r = roadTo(st); return [nar('Low stones stand in rows across the pasture. A man with one arm is walking the rows. He stops at each stone and says a few words to it.'),
        ...walk, ...look('vet'), face('vet', 'p0'), say('vet', 'Mind where you\'re stood. That\'s Fourth Company. Never could abide bein\' stood on.'),
        T(opt('What are you telling them?', say('vet', 'That it\'s over. Somebody ought to. Nobody bloody did.')),
          opt('They cannot hear you.', say('vet', 'Couldn\'t hear me when they was alive. Never stopped me.')),
          opt('It is only a field.', say('vet', 'You try sleepin\' in it.'))),
        say('vet', 'I had the order to stand down. Me, on a good horse. Horse went lame at the ford, so I walked it. Got here by dark. They\'d gone in at noon.'),
        ...classLine(st, 'cleric', 'I could say the words for them.', [say('vet', 'Say \'em loud. The back rows is deaf.')]),
        T(opt('Let us take a row.', say('vet', 'Take the end one. They\'re the youngest. Talk slow.')),
          opt('It was not your fault.', say('vet', 'I know whose fault it was. He was a horse. I loved that horse.')),
          opt('Late is late.', say('vet', 'It is. Still got to be delivered.'))),
        say('vet', r ? 'If you\'re goin\' on, ' + r + ' is that way. Go round the stones, not through.' : 'If you\'re goin\' on, go round the stones, not through.'),
        { walk: 'vet', to: [7, 5] }, face('vet', 'up'), nar('You can hear him for a long way behind you. "Stand down, lads. Stand down."')]; } });

    const boys = [[9, 5], [10, 4], [9, 3]].map((at, i) => one('boy' + i, 'A farmhand', ['apprentice', 'squire', 'scout'][i], 'm', at, 'left'));
    zone('muster_field', { fight: true, map: dress('first_muster_field', 'muster_field', { '5,5': 'E' }), name: 'The recruiter\'s men', faction: 'outlaws', text: 'You untie them, then. Step right up.',
      foes: [man('warrior', 'Recruiter'), man('rogue', 'Rope Man'), man('scout', 'Recruiter\'s Bowman')],
      P: [[4, 8], [5, 8], [3, 8], [4, 9], [6, 8], [5, 9], [3, 9], [6, 9]], E: [[5, 4], [7, 5], [2, 5], [10, 5], [3, 5], [9, 5], [8, 5], [1, 5]] }, {
      from: [5, 9], foes: { face: 'down' }, cast: boys,
      steps: (st, walk) => [nar('A table stands by itself in the trampled grass, with a man behind it. Beside him, three farmhands are tied to one long rope.'),
        ...walk, ...look('f0'), face('f0', 'p0'), say('f0', 'Sign here, or make your mark! Bread, boots and silver every week!'),
        T(opt('[To the farmhands] Are you all right?', { focus: 'boy0' }, face('p0', 'boy0'), say('boy0', 'He said there\'d be boots.'), face('p0', 'f0')),
          opt('Whose army is this?', say('f0', 'Whoever\'s payin\' by the head. Ain\'t settled yet.')),
          opt('Those men are tied.', say('f0', 'That\'s drill, that is. Keeps \'em in step.'))),
        say('f0', 'You lot have good arms on you. I could get double for that. In fact, I\'ve already put you down. See? There you are. That\'s ink.'),
        T(opt('Let them go, and you can walk away.', say('f0', 'Walk where? I\'ve promised them boots to three different lords.')),
          opt('Untie them.', say('f0', 'You untie \'em. Step right up.')),
          opt('You wrote that in the wrong book.', say('f0', 'Only got the one book.'))),
        { exit: 'boy2', to: [11, 1], wait: false }, { exit: 'boy1', to: [11, 2], wait: false }, { exit: 'boy0', to: [10, 1] }, { focus: 'f0', ms: 400 }, SEAM],
      again: [say('f0', 'Back to enlist? Knew you would.')],
      wonCast: [Object.assign({}, boys[0], { at: [5, 6], off: true })],
      won: [{ enter: 'boy0', from: [9, 5], at: [5, 7] }, face('boy0', 'p0'), ...look('boy0'), say('boy0', 'Can we go home? Only he\'s got our names wrote down.'),
        nar('You tear out the page and give it to him. He can\'t read it. He folds it very small and keeps it.')] });

    zone('signal_tower', { fight: true, name: 'The false alarm', faction: 'outlaws', text: 'Short and sweet. Get them.',
      foes: [man('rogue', 'Raider', 'f'), man('archer', 'Lookout', 'f'), man('warrior', 'Wood-Carrier')],
      P: [[12, 8], [13, 8], [11, 9], [12, 9], [11, 10], [12, 10], [11, 11], [12, 11]], E: [[13, 5], [8, 10], [15, 4], [12, 4], [14, 4], [14, 3], [16, 4], [12, 3]] }, {
      time: 'Evening', from: [9, 14], foes: { face: 'down' },
      cast: [], steps: (st, walk) => [nar('Nobody has lit the beacon on this tower since the old king died. Somebody is carrying wood up to it now.'),
        ...walk, ...look('f0'), face('f0', 'p0'), say('f0', 'You don\'t want to be up here. In an hour, every soldier in the valley\'s goin\' to be marchin\' the wrong way.'),
        T(opt('People will think help is coming.', say('f0', 'That\'s the notion, yeah.')),
          opt('And while they march?', say('f0', 'While they march, there\'s a lot of barns with nobody stood in front of \'em.')),
          opt('You should have posted a lookout.', say('f0', 'We did. She\'s behind you. Say hello.'), { focus: 'f1', ms: 900 })),
        say('f0', 'There\'s a share in it if you turn round and walk back down. It\'s a big valley.'),
        T(opt('Put the torch down. Nobody has to know.', say('f0', 'I\'d know. I carried all this bloody wood.')),
          opt('No.', say('f0', 'Short and sweet. I like that. Get \'em.')),
          opt('Light it. They will find you underneath.', say('f0', 'Ooh. Turned cold up here, ain\'t it? Get \'em.'))), SEAM],
      again: [say('f0', 'Oh, good. You can help with the wood.')],
      won: [nar('The torch goes out in the grass. You leave the wood where it is, stacked and dry. It may be wanted yet.')] });

    // ===================================================== The Marches =====================================================
    const wolf = (id, name, at, more) => Object.assign({ id, name, primary: 'dire_wolf', team: 'E', at, off: true }, more || {});
    zone('lowmeadows', { fight: true, beasts: true, name: 'The pack in the long grass', faction: 'wild', text: 'The rest of the pack stays.',
      foes: [beast('dire_wolf', 'Meadow Wolf'), beast('dire_wolf', 'Meadow Wolf'), beast('dire_wolf', 'Meadow Wolf')],
      P: [[5, 10], [6, 10], [4, 10], [5, 11], [6, 11], [4, 11], [7, 11], [7, 10]], E: [[8, 7], [2, 8], [10, 7], [3, 7], [9, 7], [2, 7], [10, 6], [9, 6]] }, {
      from: [5, 11], cast: [one('girl', 'A girl', 'apprentice', 'f', [5, 9], 'up', { wee: .82 }), wolf('cub', 'Cub', [6, 9], { wee: .5 }), wolf('mam', 'Wolf', [8, 8])],
      steps: (st, walk) => [nar('The grass here is as high as your chest. A girl is standing in it with her coat buttoned up wrong. Something inside the coat is moving.'),
        ...walk, ...look('girl'), face('girl', 'p0'), say('girl', 'Don\'t talk loud. She\'s listenin\'.'),
        T(opt('Who is listening?', say('girl', 'His mam.')), opt('That is a wolf.', say('girl', 'He\'s only a small one.')), opt('Put it down and walk away.', say('girl', 'I tried that. He follows.'))),
        say('girl', 'I found him in the stream. I thought he hadn\'t nobody. Then last night there was howlin\', all round the house. It weren\'t angry. It was askin\'.'),
        ...classLine(st, 'beastlord', 'His mother will not hurt you. The others will not stop to ask.', [say('girl', 'Then you tell \'em.')]),
        T(opt('Set him down. We will stand with you.', say('girl', 'Go on, then. Go on, you daft thing.')),
          opt('Get behind us.', say('girl', 'Don\'t hurt the big one. She\'s only his mam.')),
          opt('Let go of it. Now.', say('girl', 'I am lettin\' go. It\'s him what ain\'t.'))),
        { enter: 'cub', at: [6, 9] }, { wait: 500 }, { enter: 'mam', at: [8, 8], wait: false }, ...come()(st, 'lowmeadows'), ...look('mam'), face('girl', 'mam'), nar('Wolves stand up out of the grass.'),
        { walk: 'cub', to: [7, 8] }, nar('The cub runs to the largest, and she turns and takes him away. The rest of the pack stays.'),
        { exit: 'cub', to: [13, 9], wait: false }, { exit: 'mam', to: [13, 10] }, { exit: 'girl', to: [1, 11] }, { focus: 'f0', ms: 400 }, SEAM],
      again: [nar('The girl has gone home. The grass is moving again, and there is no wind.')],
      wonCast: [one('girl', 'A girl', 'apprentice', 'f', [5, 9], 'right', { wee: .82, off: true })],
      won: [{ enter: 'girl', from: [1, 11], at: [5, 9] }, face('girl', 'right'), ...look('girl'), say('girl', 'He never looked back.'), { wait: 500 }, face('girl', 'p0'), say('girl', 'That\'s good, ain\'t it? That\'s how you know.')] });

    zone('hungry_mile', { fight: true, beasts: true, map: dress('first_hungry_mile', 'hungry_mile', { '4,1': 'E', '2,0': 'ruin_corner', '5,0': 'ruin_hearth', '6,1': 'ruin_door' }), name: 'Supper at the Hungry Mile', faction: 'wild', text: 'Behind you, chairs scrape on the floor.',
      foes: [beast('ghoul', 'The Host'), beast('ghoul', 'Hungry Son'), beast('bone_archer', 'Hungry Uncle')],
      P: [[4, 3], [3, 4], [5, 4], [3, 5], [4, 5], [5, 5], [3, 6], [5, 6]], E: [[4, 0], [3, 10], [5, 10], [3, 0], [4, 10], [5, 11], [3, 11], [3, 9]] }, {
      time: 'Evening', from: [4, 9], cast: [one('host', 'The Host', 'cleric', 'm', [4, 0], 'down', { team: 'E', portrait: 'warden' })],
      steps: (st, walk) => [nar('Nothing has grown here since the fire. One house still has three of its walls. Inside, the table is laid, and the food is hot.'),
        ...walk, ...look('host'), say('host', 'Sit, sit. You\'ll have walked a long way. Nobody ever comes.'),
        T(opt('That is generous. Is it only you here?', say('host', 'Only the family. They\'re just washin\' their hands.')),
          opt('Nothing grows here. Where is the meat from?', say('host', 'Oh, it walks in, mostly.')),
          opt('[Stay standing.]', say('host', 'The last ones was polite, too. At first.'))),
        say('host', 'We was hungry, the year it burned. So we made a rule. Nobody leaves this table hungry. And then nobody left the table.'),
        T(opt('You can stop now. It is over.', say('host', 'Oh, love. It can\'t be. I\'m still hungry.')),
          opt('Get up from the table.', say('host', 'Not till we\'ve et.')),
          opt('You will go hungry tonight.', say('host', 'What a thing to say in a person\'s own house.'))),
        { exit: 'host' }, { enter: 'f0', at: [4, 0] }, { wait: 700 }, ...come(null, [1, 2, 3, 4, 5])(st, 'hungry_mile'), { focus: 'f1', ms: 500 }, ...look('f1'), nar('Behind you, chairs scrape on the floor.'), SEAM],
      again: [say('f0', 'You didn\'t finish.')],
      won: [nar('The food is ash. It was always ash. Somebody had set a place for each of you.')] });

    // ===================================================== The River Cities =====================================================
    const smuggler = more => one('smuggler', 'A smuggler', 'rogue', 'm', [7, 5], 'down', Object.assign({ portrait: 'scout' }, more || {}));
    zone('greycrown_peak', { fight: true, beasts: true, name: 'The bear on the path', faction: 'wild', text: 'He drops the pot. It takes a long time to reach the bottom.',
      foes: [beast('cave_bear', 'Honey Bear'), beast('dire_wolf', 'Peak Wolf'), beast('dire_wolf', 'Peak Wolf')],
      P: [[3, 10], [2, 10], [3, 11], [2, 11], [2, 12], [3, 12], [1, 11], [1, 12]], E: [[5, 7], [3, 6], [8, 8], [6, 7], [4, 6], [7, 8], [2, 6], [8, 7]] }, {
      from: [0, 13], cast: st => [smuggler()].concat(foesOf(st, 'greycrown_peak', { face: 'right' }).slice(0, 1).map(c => Object.assign(c, { id: 'bear' }))),
      steps: (st, walk) => [nar('A man is standing on top of a tall rock in his socks, holding a honey pot. Something very large is asleep at the bottom.'),
        ...walk, ...look('smuggler'), face('smuggler', 'p0'), say('smuggler', 'Don\'t shout. Don\'t run. And whatever you\'ve got for dinner, don\'t get it out.'),
        T(opt('Are you hurt?', say('smuggler', 'Only me pride. And me boots. It ate me boots.')), opt('What have you got up there?', say('smuggler', 'Honey. I know. I know.')),
          opt('We could leave you there.', say('smuggler', 'You could. It\'s lyin\' on the path, mind.'))),
        say('smuggler', 'Whole hive in a split rock, and nobody watchin\' it. I thought I was bein\' clever. Turns out somebody was watchin\' it.'),
        ...classLine(st, 'druid', 'It is not angry. It is tired of people being clever.', [say('smuggler', 'Tell it I\'ve stopped.')]),
        T(opt('Throw it the honey.', say('smuggler', 'I did! That\'s how it knows there\'s more!')),
          opt('When it moves, climb down behind us.', say('smuggler', 'When it moves which way?')),
          opt('Stay there. You make good bait.', say('smuggler', 'I\'ve been called worse, and by me own mother.'))),
        nar('He drops the pot. It takes a long time to reach the bottom.'), { emote: 'bear', mark: '!' }, { exit: 'bear' }, { enter: 'f0', at: [5, 7] }, face('f0', 'p0'), ...come(null, [1, 2, 3, 4, 5])(st, 'greycrown_peak'), ...look('f0'), { wait: 400 }, SEAM],
      againCast: [smuggler()], again: [say('smuggler', 'Oh, thank the gods. I\'m down to one sock.')],
      wonCast: [smuggler()], won: [{ walk: 'smuggler', to: [4, 9] }, face('smuggler', 'p0'), ...look('smuggler'), say('smuggler', 'You never saw me, and I never saw you. But if you ever need anythin\' moved at night, quiet, ask for somebody else.')] });

    const driver = more => one('driver', 'The driver', 'scout', 'm', [5, 3], 'left', Object.assign({ portrait: 'enchanter' }, more || {}));
    zone('mirefen', { fight: true, beasts: true, map: dress('first_mirefen', 'mirefen', { '6,2': '{' }), name: 'The lantern cart', faction: 'wild', text: 'The web begins to shake. The lantern goes out.',
      foes: [beast('giant_spider', 'Fen Spider'), beast('giant_spider', 'Fen Spider'), beast('giant_spider', 'Fen Spider')],
      P: [[1, 4], [1, 3], [1, 5], [0, 4], [0, 3], [0, 5], [1, 2], [0, 2]], E: [[8, 4], [9, 7], [9, 2], [9, 4], [9, 5], [8, 7], [12, 4], [12, 5]] }, {
      time: 'Evening', from: [0, 7], cast: [driver()],
      steps: (st, walk) => [nar('A cart stands in the middle of the boardwalk with its lantern still lit. There is no driver. The harness is empty, and nobody unbuckled it.'), ...walk, ...look('driver'),
        T(opt('Is anyone there?', say('driver', 'Here. Up here. Don\'t touch the rope.')), opt('Whose cart is this?', say('driver', 'Mine. Don\'t touch the rope.')), opt('[Reach for the lantern.]', say('driver', 'Leave the light! And don\'t touch the rope.'))),
        nar('It isn\'t rope. It runs from the cart to the reeds, as thick as your thumb. The driver is wrapped in it up to his chin.'),
        say('driver', 'They come when it shakes. I ain\'t moved since dark. Me nose itches somethin\' awful.'),
        ...classLine(st, 'rogue', 'I could cut that in one.', [say('driver', 'And the other forty?')]),
        T(opt('We will get you down. Keep still.', say('driver', 'Keepin\' still\'s all I\'ve got left.')), opt('How many are there?', say('driver', 'I only ever see the legs.')), opt('Shake it. Let them come.', say('driver', 'You\'re mad. Right. Right. On three.'))),
        nar('The web begins to shake. The lantern goes out.'), ...come([[12, 3], [12, 8], [12, 2]])(st, 'mirefen'), ...look('f0'), SEAM],
      againCast: [driver()], again: [say('driver', 'You came back. Nobody comes back. Me nose still itches.')],
      wonCast: [driver()], won: [{ walk: 'driver', to: [4, 4] }, face('driver', 'p0'), ...look('driver'), say('driver', 'Did you see me horse go? Straight through the reeds, like she\'d been thinkin\' about it for years. Good for her.')] });

    zone('fogwater', { fight: true, beasts: true, name: 'The customs boat', faction: 'wild', text: 'The rest of the crew stands up out of the water.',
      foes: [beast('ghoul', 'Customs Man'), beast('ghoul', 'Drowned Oarsman'), beast('bone_archer', 'Drowned Guard')],
      P: [[5, 10], [4, 10], [6, 10], [5, 11], [4, 11], [6, 11], [7, 11], [7, 10]], E: [[4, 7], [2, 8], [8, 8], [7, 8], [3, 8], [9, 8], [2, 7], [9, 7]] }, {
      from: [6, 11], cast: st => foesOf(st, 'fogwater', { face: 'down' }).slice(0, 1).map(c => Object.assign(c, { id: 'customs', name: 'Customs man', at: [4, 8] })),
      steps: (st, walk) => [nar('A customs boat lies half sunk beside the jetty. A man in a long coat stands next to it, up to his waist in the water. He is holding a pen. The ink runs off the page as he writes.'),
        ...walk, ...look('customs'), face('customs', 'p0'), say('customs', 'State your goods, please. And do speak up. I have water in my ears.'),
        T(opt('Sir, how long have you been standing there?', say('customs', 'Since the tide before last, I believe. One loses track. Goods?')), opt('You are dead.', say('customs', 'That is not one of the categories.')),
          opt('We have nothing to declare.', say('customs', 'So said the man who held me under.'))),
        say('customs', 'We were a full boat, and very thorough. I have a note of the duty owed on every cargo since. Nobody has paid it.'),
        ...classLine(st, 'cleric', 'Put down the pen. Your watch is over.', [say('customs', 'I should need that in writing.')]),
        T(opt('What do we owe?', say('customs', 'Breath, chiefly.')), opt('We do not pay the dead.', say('customs', 'Then I am obliged to seize you. Gentlemen?')), opt('Your page is blank.', say('customs', 'So it is. So it is. We shall have to start again.'))),
        { exit: 'customs' }, { enter: 'f0', from: [4, 8], at: [4, 7] }, face('f0', 'p0'), ...come(null, [1, 2, 3, 4, 5])(st, 'fogwater'), nar('The water moves. The rest of the crew stands up out of it.'), SEAM],
      again: [say('f0', 'Ah. You wish to amend your statement.')],
      won: [nar('His board floats to the jetty. There is one word on it, in a neat hand, and it is quite dry. "Paid."')] });

    zone('bargemans_cairn', {}, { from: [10, 0], party: [[4, 1], [5, 1], [4, 0], [5, 0], [6, 1], [6, 0]], cast: [one('wife', 'A bargewoman', 'ranger', 'f', [3, 1], 'left', { portrait: 'cleric' })],
      steps: (st, walk) => { const r = roadTo(st); return [nar('The cairn has a stone for every bargeman the river has kept. A woman is sitting beside it with two more stones in her lap.'),
        ...walk, ...look('wife'), face('wife', 'p0'), say('wife', 'Which do you like? The flat one, or the one that looks like a loaf?'),
        T(opt('Who is it for?', say('wife', 'My husband. He\'s not dead. He\'s just late.')), opt('The flat one. It will stay put.', say('wife', 'That\'s what I said about him.')), opt('They are stones.', say('wife', 'They are. That\'s what\'s good about them.'))),
        say('wife', 'Two days, this time. When he\'s late, I walk up here with a stone and sit. If he comes round the bend, I carry it home again. I\'ve eleven at home. They make a nice little wall.'),
        T(opt('Then I hope you carry this one home.', say('wife', 'So do I, love. It\'s heavy.')), opt('And if he does not come?', say('wife', 'Then I\'ll want the flat one.')), opt('You should be out looking for him.', say('wife', 'The river\'s looking. It\'s better at it than me.'))),
        say('wife', r ? 'If you go by the towpath, you\'ll come to ' + r + '. Tell them you saw me, and I wasn\'t worrying.' : 'If anyone asks, you saw me, and I wasn\'t worrying.'),
        face('wife', 'down'), nar('A horn sounds from below the bend. She doesn\'t get up straight away. Then she picks up her stone.')]; } });

    // ===================================================== Vol'Dun =====================================================
    zone('long_stair', {}, { from: [4, 16], party: [[6, 13], [5, 13], [7, 13], [6, 14], [5, 14], [7, 14]],
      cast: [one('son', 'Her son', 'squire', 'm', [6, 11], 'down', { portrait: 'druid' }), one('mother', 'His mother', 'cleric', 'f', [7, 11], 'down')],
      steps: (st, walk) => { const r = roadTo(st); return [nar('Ten thousand steps go up to the Synod\'s high cloister. Part of the way up, a man is sitting down to rest. There is a chair strapped to his back, and his mother is in it.'),
        ...walk, ...look('son'), say('son', 'Don\'t mind us. We\'re havin\' a breather. She says she ain\'t heavy.'), say('mother', 'I ain\'t. He\'s weak.'),
        T(opt('Can we carry her for a while?', say('mother', 'You can\'t. He promised. I want to watch him do it.')), opt('What is at the top?', say('mother', 'Clerks. I\'m goin\' to tell \'em their stairs is too long.')),
          opt('She could pray at the bottom.', say('mother', 'The gods can hear me from the bottom. It\'s the clerks what can\'t.'))),
        say('son', 'She climbed it herself once, carryin\' me. I had a fever, and there weren\'t no healer lower down.'), say('mother', 'Four thousand and twelve steps before he stopped cryin\'. He ain\'t beat it yet.'),
        T(opt('Then he is nearly even with you.', say('mother', 'He\'s nearly at that lamp. Don\'t flatter him.')), opt('Did they heal you?', say('son', 'I\'m here, ain\'t I?'), say('mother', 'They sent a bill.')),
          opt('It is a long way to carry a debt.', say('son', 'It ain\'t a debt. Don\'t you listen to her, neither.'))),
        ...r ? [say('son', 'There\'s a way off to ' + r + ', if you\'ve had enough of steps.'), say('mother', 'He\'s had enough of steps.')] : [],
        { exit: 'son', to: [8, 8], wait: false }, { exit: 'mother', to: [9, 8] }, nar('He gets up. She starts counting again, out loud. You can hear her for a long time.')]; } });

    const clerk = more => one('clerk', 'A young clerk', 'acolyte', 'm', [5, 8], 'down', more);
    zone('pyre_field', { fight: true, beasts: true, name: 'The book that laughed', faction: 'wild', text: 'The ash gets up, and it is laughing.',
      foes: [beast('imp', 'Ash Imp'), beast('imp', 'Ash Imp'), beast('imp', 'Ash Imp')],
      P: [[5, 10], [6, 10], [4, 10], [5, 11], [6, 11], [4, 11], [7, 11], [7, 10]], E: [[5, 7], [2, 6], [9, 6], [8, 6], [3, 6], [6, 6], [9, 7], [2, 4]] }, {
      from: [5, 11], cast: [clerk()],
      steps: (st, walk) => [nar('The Synod burns its forbidden books here, and the ash comes up to your ankles. A young clerk is on his knees in it, sorting burnt pages into piles.'),
        ...walk, ...look('clerk'), face('clerk', 'p0'), say('clerk', 'Please don\'t step there. That is the letter M.'),
        T(opt('What are you looking for?', say('clerk', 'The one that did not burn. There is always one.')), opt('These were burned for a reason.', say('clerk', 'They were. I signed for them. I did not read them first, which I now regret.')), opt('It is only ash.', say('clerk', 'Most of it is.'))),
        say('clerk', 'Last night, one of the books laughed when it went on the fire. I have been asked to write that down as "crackled".'),
        ...classLine(st, 'wizard', 'Which book?', [say('clerk', 'The one beside your foot.')]),
        T(opt('Come away from there.', say('clerk', 'I should very much like to. It has hold of my sleeve.')), opt('Do not open it.', say('clerk', 'I have not opened it. It is opening.')), opt('Then burn it again.', say('clerk', 'We did. That is how there came to be more of them.'))),
        ...come()(st, 'pyre_field'), ...look('f0'), face('clerk', 'f0'), nar('The ash gets up, and it is laughing.'), { exit: 'clerk', to: [1, 10] }, { focus: 'f0', ms: 400 }, SEAM],
      againCast: [clerk({ at: [3, 9] })], again: [say('clerk', 'It has learned my name. Do be quick.')],
      wonCast: [clerk({ off: true })], won: [{ enter: 'clerk', from: [1, 10], at: [5, 8] }, face('clerk', 'p0'), ...look('clerk'), say('clerk', 'How would you describe that? For the record.'),
        T(opt('It laughed.', say('clerk', 'Yes. I shall write that, I think, and see what happens to me.')), opt('Crackled.', say('clerk', 'Crackled. Thank you.')), opt('[Say nothing.]', say('clerk', 'That is what I put last time.')))] });
    return true;
  }
  if (!go()) { let n = 0; (function wait() { if (go()) return; if (++n < 700 && typeof setTimeout === 'function') setTimeout(wait, 25); })(); }
})();
