/* The leader's words in story scenes (design/scene_polish.md, phase 3). Every line the player's leader says is the player's choice:
   2 or 3 options in different tones (kind, blunt, cold; "[Say nothing.]" counts), and whoever is answered reacts to the pick.
   Flavour only: a talk choice never changes standing, lean or flags, and never stands in for a beat's own story choice (its `ask`).
   No backstory: the leader talks about what is in front of them. "{name}" is the leader's name.

   C.SCENE_TALK[sceneId] is a list of { at, talk } where `talk` is made by T(...options) and `at` says where it goes:
     'line:N'    after the beat's line N        'ask'   just before the beat's story choice
     'say:ID:K'  after the K-th line spoken by ID (0-based; for scenes written as steps)      'start' / 'end'
   An option is { label, line?, silent?, then: [steps] } (see the talk choice in index.html's sceneRun).
   Loaded after data/scenes.js; C.sceneScript calls C.withTalk. */
(function () {
  'use strict';
  const C = window.GAME_CAMPAIGN || (window.__CAMPAIGN_PARTS && window.__CAMPAIGN_PARTS.C); if (!C) return;
  const T = (...opts) => ({ choose: opts.map((o, i) => Object.assign({ id: 't' + i }, o)), talk: true, who: 'p0' });
  const say = (who, text) => ({ say: who, text }), nar = text => ({ narrate: text }), face = (who, to) => ({ face: who, to }), mark = (who, m) => ({ emote: who, mark: m || '…' });
  const hush = (label, then) => ({ label: label || '[Say nothing.]', silent: true, then });

  C.SCENE_TALK = {
    // ===== Inductions (data/faction_quests.js). The oath stays the beat's own choice. =====
    fq_induct_crown: [
      { at: 'line:0', talk: T(
        { label: 'There was a farmer at that rope. He\'s the one who should be thanked.', then: [face('harte', 'p0'), say('harte', 'He went home with his cart and his coin. That is the thanks. Eyes front.')] },
        { label: 'They\'d have done it again. Somebody had to stop them.', then: [face('harte', 'p0'), say('harte', 'Somebody did. That is the whole job, in one line.')] },
        hush(null, [face('harte', 'p0'), say('harte', 'Doesn\'t boast, either. Eleven of you could learn from that.')])) },
      { at: 'line:6', talk: T(
        { label: 'The Marshal must have a great deal on his mind.', then: [say('harte', 'He does. Most of it is not us.')] },
        { label: 'He left before the oath. Doesn\'t he care who swears?', then: [say('harte', 'He cares who is useful. Swear well, serve well, and he will notice. He notices everything, in the end.')] },
        { label: 'Let him watch. I\'m not here for him.', then: [mark('harte', '!'), say('harte', 'Careful. At Crown Keep, everyone is here for him, sooner or later.')] }) }
    ],
    fq_induct_syndicate: [
      { at: 'line:1', talk: T(
        { label: 'Then every paid debt is a small peace. I like that.', then: [nar('She writes something in the margin.'), say('marsh', 'Most runners like the commission. You may last.')] },
        { label: 'And when someone can\'t pay?', then: [say('marsh', 'Then we talk about terms. Talking is cheaper than war, and we are very good at it.')] },
        { label: 'Debts are leashes with numbers on them.', then: [nar('She writes it down.'), say('marsh', 'Noted. A leash is also how you walk a dog home.')] }) },
      { at: 'line:3', talk: T(
        { label: 'She looked busy. I hope I\'m worth one of her mornings.', then: [say('marsh', 'Be worth two. That is how people are promoted here.')] },
        { label: 'She signed that without reading it.', then: [say('marsh', 'She signs what I have already read. That is my job. Soon some of it will be yours.')] },
        hush(null, [say('marsh', 'Good. The gallery has excellent hearing.')])) }
    ],
    fq_induct_synod: [
      { at: 'line:0', talk: T(
        { label: 'It\'s warm. Like a hearth.', then: [say('vell', 'Some say that. They usually sleep well here.')] },
        { label: 'And if it gets hot, what happens to me?', then: [say('vell', 'Then we have a long talk, and you learn more than you wanted to. It almost never gets hot.')] },
        { label: 'I don\'t like being measured.', then: [say('vell', 'Nobody does. It measures anyway. Hand on the stone.')] }) },
      { at: 'line:6', talk: T(
        { label: 'Then I\'ll bring a cloak.', then: [say('vell', 'Bring two. One for whoever forgot.')] },
        { label: 'What did she really mean by it?', then: [say('vell', 'If I knew that, I would be an Archon. I am a Warden. I bring a cloak.')] },
        { label: 'People who talk in riddles usually have something to hide.', then: [mark('vell'), say('vell', 'Everyone in this building has something to hide. Most of it is chalk. Some of it is not.')] }) }
    ],
    fq_induct_broken_banner: [
      { at: 'line:1', talk: T(
        { label: 'I\'m sorry. That should never have happened to any of you.', then: [face('old_standard', 'p0'), say('old_standard', 'Sorry doesn\'t bury anyone. But I\'ll take it.')] },
        { label: 'Who sent the Crown home and left you there?', then: [face('old_standard', 'p0'), say('old_standard', 'Men who were never in that field. That\'s all the answer there\'s ever been.')] },
        { label: 'A story doesn\'t keep anyone warm.', then: [nar('A few riders turn to look at you.'), face('old_standard', 'p0'), say('old_standard', 'This one does. You\'ll see, the first cold night.')] }) },
      { at: 'line:3', talk: T(
        { label: 'She counted me. I hope I added up.', then: [say('rook', 'You did. One more mouth, one more sword. We\'ll see which matters more.')] },
        { label: 'Why count me? I haven\'t said yes yet.', then: [say('rook', 'You came to the fire. Nobody comes to the fire to say no.')] },
        hush(null, [say('rook', 'Quiet one. Good. The loud ones eat more.')])) }
    ],
    fq_induct_hearthwatch: [
      { at: 'line:1', talk: T(
        { label: 'That\'s a good rule. The world could use more doors like this one.', then: [say('teodor', 'It could. It mostly has walls.')] },
        { label: 'No questions? Even for someone with blood on their hands?', then: [say('teodor', 'Even then. They are the ones who need the fire most.')] },
        { label: 'Open doors get robbed.', then: [say('teodor', 'They do. We count the candles afterwards, not the thieves.')] }) },
      { at: 'line:3', talk: T(
        { label: 'Fair question. I\'d want to know too.', then: [say('agathe', 'Then you\'ve more sense than most who come through here.')] },
        { label: 'Is that one of your rules, or one of hers?', then: [face('teodor', 'p0'), say('teodor', 'Hers. She was keeping the door when I was still a boy who knocked on it.')] },
        { label: 'What I do inside is my own business.', then: [say('agathe', 'Not under my roof it isn\'t.')] }) }
    ],

    // ===== First meetings (data/meetings.js): you watch someone else's moment; at the end of it, a word from the leader =====
    meet_crown_keep: [
      { at: 'end', talk: T(
        { label: 'Go and get your ox. And tell your da he was right.', then: [face('farm_boy', 'p0'), say('farm_boy', 'I will. He won\'t believe the Marshal paid, though.')] },
        { label: 'So a dead king\'s seal outranks the King\'s law.', then: [face('harrow', 'p0'), say('harrow', 'At present it outranks everything. That is rather the difficulty.')] },
        hush(null, [face('voss', 'p0'), say('voss', 'You. Petition, or are you here to watch?'), nar('You step out of the queue.')])) }
    ],
    meet_gildhaven: [
      { at: 'end', talk: T(
        { label: 'Every cargo. I\'m sorry, Master Ebb.', then: [face('ship_owner', 'p0'), say('ship_owner', 'So am I. Sorry doesn\'t sail.')] },
        { label: 'What was in the note?', then: [say('crane', 'Terms.'), nar('She does not look up.'), say('crane', 'Everything here is terms.')] },
        { label: 'He signed. That\'s on him.', then: [face('crane', 'p0'), say('crane', 'Exactly so.')] }) }
    ],
    meet_voldun: [
      { at: 'line:11', talk: T(
        { label: 'Will she be all right, down there?', then: [face('ilvane', 'p0'), say('ilvane', 'She is written down. That is the beginning of all right.')] },
        { label: '"Somewhere warm" isn\'t an answer.', then: [face('ilvane', 'p0'), say('ilvane', 'No. It was a kindness. The answers are kept below as well.')] },
        { label: 'She broke your law. You owe her nothing.', then: [face('ilvane', 'p0'), say('ilvane', 'We owe everyone their own name, spelled right. The rest is weather.')] }) }
    ],
    meet_outlaws_rest: [
      { at: 'end', talk: T(
        { label: 'There\'s bread here, and room. It\'s not the worst trade.', then: [face('driver', 'p0'), say('driver', 'It\'s the only one anyone\'s offered me today.')] },
        { label: 'Crown tax, back to a Crown village. Does the Crown know?', then: [face('old_standard', 'p0'), say('old_standard', 'It will, if he goes home and tells them. If he doesn\'t, the money\'s home anyway.')] },
        { label: 'You robbed a wagon and called it charity.', then: [face('old_standard', 'p0'), say('old_standard', 'I robbed a wagon and gave the coin back to the people it was taken from. Call it what you like.')] }) }
    ],
    meet_whitestone: [
      { at: 'line:10', talk: T(
        { label: 'You\'re safe here. Eat something.', then: [face('deserter', 'p0'), say('deserter', 'Safe. I\'d forgotten the word.')] },
        { label: 'And when he leaves, they\'ll have him anyway.', then: [say('agathe', 'Then he will not leave yet. Most don\'t, once they have eaten.')] },
        { label: 'Silver is silver. I\'d wait too.', then: [face('bounty_man', 'p0'), say('bounty_man', 'There\'s someone with sense.'), say('agathe', 'Eat. Both of you.')] }) }
    ],
    meet_millstream: [
      { at: 'end', talk: T(
        { label: 'Can I help serve?', then: [face('corisande', 'p0'), say('corisande', 'Take the ladle. Mind, it is hot.')] },
        { label: 'You know where your sister is.', then: [face('corisande', 'p0'), say('corisande', 'I know where the soup is. Have some.')] },
        { label: 'Soup won\'t keep the Synod off her doorstep.', then: [face('corisande', 'p0'), say('corisande', 'No. But it keeps a long queue of people between them and the door.')] }) }
    ],
    meet_aldermere: [
      { at: 'line:9', talk: T(
        { label: 'I\'m sorry. I hope they come home to you.', then: [face('headman', 'p0'), say('headman', 'From your mouth, traveller.')] },
        { label: 'He asked for his sons, not your coin.', then: [face('osric', 'p0'), say('osric', 'He asked for what he cannot have, and I gave him what he can. That is the whole art of being a lord.')] },
        { label: 'Coin for sons. A fair price, in a war.', then: [face('osric', 'p0'), say('osric', 'You understand. Most people don\'t, until they have paid it.')] }) }
    ],
    meet_hask: [
      { at: 'end', talk: T(
        { label: 'Sit by the fire a while. There\'s room.', then: [face('hask', 'p0'), say('hask', 'There\'s always room. That\'s the trouble with fires.')] },
        { label: 'So there was a Ninth of foot. What happened to it?', then: [face('hask', 'p0'), say('hask', 'It went home. Most of it.'), mark('hask'), say('hask', 'Ask me some other year.')] },
        { label: 'Cutting off buttons won\'t make you someone else.', then: [face('hask', 'p0'), say('hask', 'No. It makes me no one in particular. That\'s cheaper.')] }) }
    ],

    // ===== Try-out offers (data/meetings.js): the offer stays the beat's own choice =====
    offer_crown: [
      { at: 'line:1', talk: T(
        { label: 'Fair\'s fair. The sheep were here first.', then: [say('rivermeet_sergeant', 'They usually are.')] },
        { label: 'Does that go for lords too?', then: [say('rivermeet_sergeant', 'It goes for anyone on my road. Lords take it worse.')] },
        { label: 'He\'ll remember that, sergeant.', then: [say('rivermeet_sergeant', 'Good. So will I.')] }) },
      { at: 'line:3', talk: T(
        { label: 'I\'d be glad to help.', then: [say('rivermeet_sergeant', 'Glad is fine. Steady is better.')] },
        { label: 'Why me?', then: [say('rivermeet_sergeant', 'Because you stopped to watch the sheep go through. Most people push.')] },
        { label: 'What\'s in it for me?', then: [say('rivermeet_sergeant', 'A name at the Keep. That is worth more than you know yet.')] }) }
    ],
    offer_syndicate: [
      { at: 'line:2', talk: T(
        { label: 'That\'s reassuring. I think.', then: [say('canalgate_clerk', 'It is meant to be. Mostly.')] },
        { label: '"Noticing" is a polite word for watching.', then: [say('canalgate_clerk', 'Watching costs nothing. Noticing goes in the book.')] },
        { label: 'Then you noticed I don\'t work for free.', then: [say('canalgate_clerk', 'Of course. Nobody here does.')] }) }
    ],
    offer_synod: [
      { at: 'line:2', talk: T(
        { label: 'There\'s a kind of care in that. Writing people down.', then: [say('orchard_clerk', 'Thank you. Hardly anyone sees it.')] },
        { label: 'And once it\'s written, who answers for it?', then: [say('orchard_clerk', 'The one who cast it. And the one who wrote it down. That is me.')] },
        { label: 'It sounds like a list of people to come for later.', then: [nar('His pen stops.'), say('orchard_clerk', 'It is a list. What other people do with lists is not up to me.')] }) }
    ],
    offer_broken_banner: [
      { at: 'line:1', talk: T(
        { label: 'I\'ve heard you look after your own.', then: [say('rook', 'And other people\'s, when there\'s enough.')] },
        { label: 'Maybe I only want to see what you are.', then: [say('rook', 'Then you\'ll see us at work. Same thing.')] },
        { label: 'Maybe I want to ride. Maybe I want the loot.', then: [say('rook', 'Everybody wants the loot. Only some of them get to keep riding.')] }) }
    ],
    offer_hearthwatch: [
      { at: 'line:1', talk: T(
        { label: 'It seemed rude to eat and leave.', then: [say('chapel_warden', 'It is. Almost everyone does it anyway.')] },
        { label: 'Who pays for all of this?', then: [say('chapel_warden', 'Whoever had a little extra this week. Some weeks, nobody. We manage.')] },
        { label: 'I was waiting to hear what you want for it.', then: [say('chapel_warden', 'Nothing. That is the part nobody believes.')] }) }
    ],

    // ===== Faction climaxes (data/faction_climax.js): a word before the big choice, which stays the beat's own =====
    crown_banneret: [
      { at: 'line:3', talk: T(
        { label: 'There are children in there, Captain. Give them time to get out.', then: [face('osric_captain', 'p0'), say('osric_captain', 'They have had time. They chose the Banner.')] },
        { label: 'On whose authority does a lord burn a Crown village?', then: [face('osric_captain', 'p0'), say('osric_captain', 'His own. These days, that is the only kind there is.')] },
        { label: 'Outlaws harboured here, you said. Prove it.', then: [face('osric_captain', 'p0'), say('osric_captain', 'The smoke is the proof. Nobody burns an innocent village.')] }) }
    ],
    crown_marches: [
      { at: 'line:2', talk: T(
        { label: 'Then we find a way to save both. Show me the walls.', then: [say('garrison_captain', 'I have walked them a hundred times. There is no way. But I would like to be wrong.')] },
        { label: 'Do the Marshal\'s orders know your mother\'s name?', then: [say('garrison_captain', 'No. That is why they are easy to write.')] },
        { label: 'Orders are orders, Captain.', then: [nar('He looks out at the smoke.'), say('garrison_captain', 'So my sergeant keeps telling me.')] }) }
    ],
    crown_barrow_writ: [
      { at: 'ask', talk: T(
        { label: 'He looks peaceful. Whatever he meant by it, he\'s done waiting.', then: [face('voss', 'p0'), say('voss', 'One of us is.')] },
        { label: 'Naming no one. Did he mean to, or did someone stop him?', then: [face('voss', 'p0'), say('voss', 'I have asked myself that for years. The dead make poor witnesses.')] },
        { label: 'A blank writ is worth more than a full one, to the right buyer.', then: [face('voss', 'p0'), mark('voss'), say('voss', 'Yes. That is exactly why it frightens me.')] }) }
    ],
    crown_lords_hand: [
      { at: 'line:1', talk: T(
        { label: 'I\'ll try to be worthy of it.', then: [say('harrow', 'Everyone tries. The seal does not notice.')] },
        { label: 'Why me, Steward?', then: [say('harrow', 'Because the Lords could not agree on anyone else, and you were in the room.')] },
        { label: 'Heavier than it looks. So is the stipend, I hope.', then: [say('harrow', 'Oh, considerably.')] }) }
    ],
    synd_factor: [
      { at: 'line:1', talk: T(
        { label: 'People who can\'t pay still have to eat.', then: [say('factor', 'Then let them eat what they can afford.'), say('factor_b', 'That is how warehouses burn.')] },
        { label: 'Double the price, and who is left to sell to next year?', then: [say('factor_b', 'Thank you.'), say('factor', 'Next year is next year\'s ledger.')] },
        { label: 'If they riot, we put the price up on the riot.', then: [say('factor', 'Now that is a Factor talking.'), nar('The other Factor says nothing.')] }) }
    ],
    synd_hand: [
      { at: 'line:1', talk: T(
        { label: 'It is a comfort. I wasn\'t trying to be on it.', then: [say('harrow', 'Nobody on my lists ever is.')] },
        { label: 'Who was at the top?', then: [say('harrow', 'Someone who is no longer in a position to read this. Shall we go on?')] },
        { label: 'You knew all along, and you did nothing.', then: [say('harrow', 'I knew all along and did a great deal. Just not to the page.')] }) }
    ],
    synd_knives: [
      { at: 'line:1', talk: T(
        { label: 'There\'s still time to walk away. I won\'t follow.', then: [say('collector', 'Kind of you. Doesn\'t change the wrapper.')] },
        { label: 'Who signed it?', then: [say('collector', 'You\'ll like this part.')] },
        { label: 'Then it\'s nothing personal when I kill you.', then: [say('collector', 'That\'s the spirit.')] }) }
    ],
    synd_partner: [
      { at: 'line:0', talk: T(
        { label: 'To everyone who isn\'t in this room.', then: [face('eldest', 'p0'), say('eldest', 'A generous toast. We shall see how long it lasts.')] },
        { label: 'Who did I replace?', then: [face('eldest', 'p0'), say('eldest', 'Someone whose cup is still on the shelf. Drink.')] },
        { label: 'To the ledger.', then: [face('eldest', 'p0'), say('eldest', 'To the ledger.'), nar('The table answers it.')] }) }
    ],
    synod_inquisitor: [
      { at: 'line:2', talk: T(
        { label: 'Put the knife down. Nobody is going to hurt her.', then: [face('mother', 'p0'), nar('She lowers it a little.'), say('mother', 'Nobody ever means to.')] },
        { label: 'How long has she been like this?', then: [face('mother', 'p0'), say('mother', 'Since she could walk. It was only sparks, before.')] },
        { label: 'Step aside. This isn\'t your decision.', then: [face('mother', 'p0'), nar('She does not move.'), say('mother', 'She is my decision. She always will be.')] }) }
    ],
    synod_initiation: [
      { at: 'line:1', talk: T(
        { label: 'I trust you. Show me the rest.', then: [say('ilvane', 'Don\'t trust me. Remember what you see. That is better.')] },
        { label: 'What is the part nobody tells?', then: [say('ilvane', 'The part underneath. Words won\'t do it. You have to look.')] },
        { label: 'People say that just before they ask for something.', then: [mark('ilvane', '♪'), say('ilvane', 'They do. And I am about to.')] }) }
    ],
    synod_tithe: [
      { at: 'line:1', talk: T(
        { label: 'That\'s a heavy thing to carry, and no one to share it.', then: [say('first_jailer', 'There are three of us. It is still heavy.')] },
        { label: 'What happens if you stop?', then: [say('first_jailer', 'It wakes.'), nar('Nobody says what "it" is.')] },
        { label: 'Books to feed a monster. Whose books?', then: [say('first_jailer', 'Anyone\'s. The Synod has a great many.')] }) }
    ],
    synod_adept: [
      { at: 'line:0', talk: T(
        { label: 'Thank you for waiting, Archon.', then: [say('ilvane', 'I always wait. It is the only thing old men respect.')] },
        { label: 'Is this a council, or a trial?', then: [say('ilvane', 'Today, a council. Ask me again after the vote.')] },
        hush(null, [say('ilvane', 'Good. The quiet ones get the best seats.')])) }
    ],
    banner_captain: [
      { at: 'line:2', talk: T(
        { label: 'You rode at Marrow Ford. It doesn\'t have to end like this.', then: [face('bandit_leader', 'p0'), say('bandit_leader', 'Like what? Fed?')] },
        { label: 'Who did you rob? And who did they belong to?', then: [face('bandit_leader', 'p0'), say('bandit_leader', 'Crown farms, mostly.'), mark('bandit_leader'), say('bandit_leader', 'Some weren\'t.')] },
        { label: 'Proud of it, are you? Let\'s see how long that lasts.', then: [face('bandit_leader', 'p0'), say('bandit_leader', 'Longer than you\'d think.')] }) }
    ],
    banner_raid: [
      { at: 'line:1', talk: T(
        { label: 'Then we\'ll fetch them together, Wil.', then: [face('wil', 'p0'), say('wil', 'Good. I\'m terrible at locks.')] },
        { label: 'What do we know about the post?', then: [say('old_standard', 'One gate worth worrying about, and a commander who would rather not hang anyone. That\'s all.')] },
        { label: 'Some were at Marrow Ford. And the rest?', then: [say('old_standard', 'The rest are ours too. That\'s the whole oath, Captain.')] }) }
    ],
    banner_bearer: [
      { at: 'line:1', talk: T(
        { label: 'You carried it well, old man.', then: [say('old_standard', 'I carried it long. That isn\'t the same thing.')] },
        { label: 'Why me, and not Wil?', then: [say('old_standard', 'Wil has the ring. Nobody should carry everything.')] },
        { label: 'It\'s only cloth.', then: [say('old_standard', 'So is a shroud. Take it.')] }) }
    ],
    hw_graves: [
      { at: 'line:1', talk: T(
        { label: 'You hid them all this time. You did right.', then: [say('agathe', 'I did what was in front of me. Right comes after, if it comes.')] },
        { label: 'How many are there?', then: [say('agathe', 'Enough that Thorne will want a cart. He will not get one from me.')] },
        { label: 'You put the abbey in danger, for strangers.', then: [say('agathe', 'Everyone is a stranger at the door. That is the point of the door.')] }) }
    ]
  };

  // ---- merging: the talk goes into a scene's steps before the beat is turned into speech ----
  const leaderName = st => { const u = (st.party && st.party.length ? st.roster.find(x => x.id === st.party[0]) : st.roster[0]) || {}; return u.name || 'No name'; };
  const fill = (v, name) => typeof v === 'string' ? v.split('{name}').join(name) : Array.isArray(v) ? v.map(x => fill(x, name)) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fill(x, name)])) : v;
  function anchor(steps, at) { // index to insert at, or -1
    if (at === 'start') { const i = steps.findIndex(s => s.setup); return i + 1; }
    if (at === 'end') return steps.length;
    if (at === 'ask') return steps.findIndex(s => s.ask !== undefined);
    let m = /^line:(\d+)$/.exec(at); if (m) { const i = steps.findIndex(s => s.line === +m[1]); return i < 0 ? -1 : i + 1; }
    m = /^say:(\w+):(\d+)$/.exec(at); if (m) { let k = -1; for (let i = 0; i < steps.length; i++) if (steps[i].say === m[1] && ++k === +m[2]) return i + 1; return -1; }
    return -1;
  }
  C.withTalk = function (st, id, steps) {
    const list = C.SCENE_TALK[id]; if (!list || !Array.isArray(steps)) return steps;
    const name = leaderName(st), out = steps.slice();
    // anchors are found in the original steps, then inserted from the last to the first so earlier indexes stay right
    list.map(e => ({ i: anchor(steps, e.at), e })).filter(x => x.i >= 0).sort((a, b) => b.i - a.i).forEach(({ i, e }) => out.splice(i, 0, fill(e.talk, name)));
    return out;
  };
  // every talk's scene exists, every anchor is found, every option has words and a reply
  C.validateSceneTalk = function () {
    const out = [];
    Object.entries(C.SCENE_TALK).forEach(([id, list]) => {
      const sc = C.SCENES && C.SCENES[id]; if (!sc) { out.push(id + ': no such scene'); return; }
      const steps = typeof sc.steps === 'function' ? null : sc.steps;
      list.forEach((e, n) => {
        if (steps && anchor(steps, e.at) < 0) out.push(id + ' #' + n + ': anchor ' + e.at + ' not found');
        const o = e.talk && e.talk.choose; if (!o || o.length < 2 || o.length > 3) out.push(id + ' #' + n + ': needs 2 or 3 options');
        (o || []).forEach(x => { if (!x.label) out.push(id + ' #' + n + ': an option with no words'); if (!x.then || !x.then.length) out.push(id + ' #' + n + ': "' + x.label + '" gets no reply'); });
      });
    });
    return out;
  };
})();
