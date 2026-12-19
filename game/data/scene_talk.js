/* The leader's words in story scenes (design/scene_polish.md, phase 3). Every line the player's leader says is the player's choice:
   2 or 3 options in different tones (kind, blunt, cold; "[Say nothing.]" counts), and whoever is answered reacts to the pick.
   Flavour only: a talk choice never changes standing, lean or flags, and never stands in for a beat's own story choice (its `ask`).
   No backstory: the leader talks about what is in front of them. "{name}" is the leader's name.

   C.SCENE_TALK[sceneId] is a list of { at, talk } where `talk` is made by T(...options) and `at` says where it goes:
     'line:N'    after the beat's line N        'ask'   just before the beat's story choice
     'say:ID:K'  after the K-th line spoken by ID (0-based; for scenes written as steps)      'start' / 'end'
   An option is { label, line?, silent?, then: [steps] } (see the talk choice in index.html's sceneRun). `talk` may be a function of the save
   (st => T(...)), for scenes whose cast changes with it (the realm's officer, the plotter); returning null leaves that talk out.
   Loaded after data/scenes.js; C.sceneScript calls C.withTalk. */
(function () {
  'use strict';
  const C = window.GAME_CAMPAIGN || (window.__CAMPAIGN_PARTS && window.__CAMPAIGN_PARTS.C); if (!C) return;
  const T = (...opts) => ({ choose: opts.map((o, i) => Object.assign({ id: 't' + i }, o)), talk: true, who: 'p0' });
  const say = (who, text) => ({ say: who, text }), nar = text => ({ narrate: text }), face = (who, to) => ({ face: who, to }), mark = (who, m) => ({ emote: who, mark: m || '…' });
  const hush = (label, then) => ({ label: label || '[Say nothing.]', silent: true, then });

  const SHARED = {
    // a captured plotter, before they say who they follow
    reveal: T({ label: 'You\'re frightened. Tell me, and this goes easier.', then: [say('prisoner', 'Easier for who?')] },
      { label: 'Who sent you?', then: [say('prisoner', 'You will hear it. I want you to hear it.')] },
      { label: 'Talk or don\'t. I\'ll find the rest either way.', then: [say('prisoner', 'No. You will want to hear it from me.')] })
  };
  C.SCENE_TALK = {
    // ===== Inductions (data/faction_quests.js). The oath stays the beat's own choice. =====
    fq_induct_crown: [
      { at: 'line:0', talk: T(
        { label: 'There was a farmer at that rope. He\'s the one who should be thanked.', then: [face('harte', 'p0'), say('harte', 'He went home with his cart and his coin, and he will tell the story at every harvest until he dies. That is the only thanks a Sword ever gets. Eyes front.')] },
        { label: 'They\'d have done it again. Somebody had to stop them.', then: [face('harte', 'p0'), say('harte', 'Somebody did. Write that on your heart, if you write nothing else there. It is the whole of the job, in one line.')] },
        hush(null, [face('harte', 'p0'), say('harte', 'And no boasting, either. Eleven of you could learn something from that.')])) },
      { at: 'line:6', talk: T(
        { label: 'The Marshal must have a great deal on his mind.', then: [say('harte', 'He does. Most of it is old, and very little of it is us.')] },
        { label: 'He left before the oath. Doesn\'t he care who swears?', then: [say('harte', 'He cares who is useful, and he remembers who is not. Swear well, serve well, and he will notice. He notices everything, in the end.')] },
        { label: 'Let him watch. I\'m not here for him.', then: [mark('harte', '!'), say('harte', 'Careful. At Crown Keep, everyone is here for him, sooner or later. Some only learn it later than others.')] }) }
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
        { label: 'I\'m sorry. That should never have happened to any of you.', then: [face('old_standard', 'p0'), say('old_standard', 'Sorry never buried anybody. But I\'ll take it.')] },
        { label: 'Who sent the Crown home and left you there?', then: [face('old_standard', 'p0'), say('old_standard', 'Men who were never in that field. That\'s all the answer there\'s ever been, and all there\'ll ever be.')] },
        { label: 'A story doesn\'t keep anyone warm.', then: [nar('A few riders turn to look at you.'), face('old_standard', 'p0'), say('old_standard', 'This one does. You\'ll see, first cold night out.')] }) },
      { at: 'line:3', talk: T(
        { label: 'She counted me. I hope I added up.', then: [say('rook', 'You did. One more mouth, one more sword. We\'ll see which one you turn out to be.')] },
        { label: 'Why count me? I haven\'t said yes yet.', then: [say('rook', 'You came to the fire. Nobody comes to the bloody fire to say no.')] },
        hush(null, [say('rook', 'Quiet one. Good. The loud ones eat more and fight worse.')])) }
    ],
    fq_induct_hearthwatch: [
      { at: 'line:1', talk: T(
        { label: 'That\'s a good rule. The world could use more doors like this one.', then: [say('teodor', 'It could. It mostly has walls.')] },
        { label: 'No questions? Even for someone with blood on their hands?', then: [say('teodor', 'Even then. They are the ones who need the fire most.')] },
        { label: 'Open doors get robbed.', then: [say('teodor', 'They do. We count the candles afterwards, not the thieves.')] }) },
      { at: 'line:3', talk: T(
        { label: 'Fair question. I\'d want to know too.', then: [say('agathe', 'Then you\'ve more sense than most who come through that door.')] },
        { label: 'Is that one of your rules, or one of hers?', then: [face('teodor', 'p0'), say('teodor', 'Hers. She was keeping the door when I was still a boy who knocked on it.')] },
        { label: 'What I do inside is my own business.', then: [say('agathe', 'Not under my roof it isn\'t.')] }) }
    ],

    // ===== First meetings (data/meetings.js): you watch someone else's moment; at the end of it, a word from the leader =====
    meet_crown_keep: [
      { at: 'end', talk: T(
        { label: 'Go and get your ox. And tell your da he was right.', then: [face('farm_boy', 'p0'), say('farm_boy', 'I will! He won\'t never believe the Marshal paid, though.')] },
        { label: 'So a dead king\'s seal outranks the King\'s law.', then: [face('harrow', 'p0'), say('harrow', 'At present, it outranks everything. That is rather the difficulty.')] },
        hush(null, [face('voss', 'p0'), say('voss', 'You, there. Have you a petition, or did you come to watch?'), nar('You step out of the queue.')])) }
    ],
    meet_gildhaven: [
      { at: 'end', talk: T(
        { label: 'Every cargo. I\'m sorry, Master Ebb.', then: [face('ship_owner', 'p0'), say('ship_owner', 'So\'m I. Sorry don\'t sail.')] },
        { label: 'What was in the note?', then: [say('crane', 'Terms.'), nar('She does not look up.'), say('crane', 'Everything here is terms.')] },
        { label: 'He signed. That\'s on him.', then: [face('crane', 'p0'), say('crane', 'Exactly so.')] }) }
    ],
    meet_voldun: [
      { at: 'line:11', talk: T(
        { label: 'Will she be all right, down there?', then: [face('ilvane', 'p0'), say('ilvane', 'She is written down. That is the beginning of all right.')] },
        { label: '"Somewhere warm" isn\'t an answer.', then: [face('ilvane', 'p0'), say('ilvane', 'No. It was a kindness. The answers are kept below, as well.')] },
        { label: 'She broke your law. You owe her nothing.', then: [face('ilvane', 'p0'), say('ilvane', 'We owe everyone their own name, spelled right. The rest is weather.')] }) }
    ],
    meet_outlaws_rest: [
      { at: 'end', talk: T(
        { label: 'There\'s bread here, and room. It\'s not the worst trade.', then: [face('driver', 'p0'), say('driver', 'It\'s the only one anybody\'s offered me all day.')] },
        { label: 'Crown tax, back to a Crown village. Does the Crown know?', then: [face('old_standard', 'p0'), say('old_standard', 'It will, if he goes home and tells \'em. If he don\'t, the money\'s home anyway.')] },
        { label: 'You robbed a wagon and called it charity.', then: [face('old_standard', 'p0'), say('old_standard', 'I robbed a wagon and gave the coin back to the folk it was took from. Call it what you bloody like.')] }) }
    ],
    meet_whitestone: [
      { at: 'line:10', talk: T(
        { label: 'You\'re safe here. Eat something.', then: [face('deserter', 'p0'), say('deserter', 'Safe. I\'d near forgot the word.')] },
        { label: 'And when he leaves, they\'ll have him anyway.', then: [say('agathe', 'Then he will not leave yet. Most don\'t, once they have eaten.')] },
        { label: 'Silver is silver. I\'d wait too.', then: [face('bounty_man', 'p0'), say('bounty_man', 'Now there\'s somebody with sense.'), say('agathe', 'Eat. Both of you.')] }) }
    ],
    meet_millstream: [
      { at: 'end', talk: T(
        { label: 'Can I help serve?', then: [face('corisande', 'p0'), say('corisande', 'Take the ladle. Mind, it is hot.')] },
        { label: 'You know where your sister is.', then: [face('corisande', 'p0'), say('corisande', 'I know where the soup is. Have some.')] },
        { label: 'Soup won\'t keep the Synod off her doorstep.', then: [face('corisande', 'p0'), say('corisande', 'No. But it keeps a long queue of people between them and the door.')] }) }
    ],
    meet_aldermere: [
      { at: 'line:9', talk: T(
        { label: 'I\'m sorry. I hope they come home to you.', then: [face('headman', 'p0'), say('headman', 'From your mouth to the gods\' ears, traveller.')] },
        { label: 'He asked for his sons, not your coin.', then: [face('osric', 'p0'), say('osric', 'He asked for what he cannot have, and I gave him what he can. That, my friend, is the whole art of being a lord.')] },
        { label: 'Coin for sons. A fair price, in a war.', then: [face('osric', 'p0'), say('osric', 'You understand. Most people don\'t, until they have paid it.')] }) }
    ],
    meet_hask: [
      { at: 'end', talk: T(
        { label: 'Sit by the fire a while. There\'s room.', then: [face('hask', 'p0'), say('hask', 'Always room. That\'s the trouble with fires.')] },
        { label: 'So there was a Ninth of foot. What happened to it?', then: [face('hask', 'p0'), say('hask', 'Stayed in the field. Most of it.'), mark('hask'), say('hask', 'Ask me some other year.')] },
        { label: 'Cutting off buttons won\'t make you someone else.', then: [face('hask', 'p0'), say('hask', 'No. Makes me nobody in particular. That\'s cheaper.')] }) }
    ],

    // ===== Try-out offers (data/meetings.js): the offer stays the beat's own choice =====
    offer_crown: [
      { at: 'line:1', talk: T(
        { label: 'Fair\'s fair. The sheep were here first.', then: [say('rivermeet_sergeant', 'They usually are.')] },
        { label: 'Does that go for lords too?', then: [say('rivermeet_sergeant', 'Goes for anybody on my road. Lords just take it worse.')] },
        { label: 'He\'ll remember that, sergeant.', then: [say('rivermeet_sergeant', 'Good. So will I.')] }) },
      { at: 'line:3', talk: T(
        { label: 'I\'d be glad to help.', then: [say('rivermeet_sergeant', 'Glad\'s fine. Steady\'s better.')] },
        { label: 'Why me?', then: [say('rivermeet_sergeant', '\'Cause you stopped to let the sheep through. Most folk push.')] },
        { label: 'What\'s in it for me?', then: [say('rivermeet_sergeant', 'A name at the Keep. That\'s worth more\'n you know yet.')] }) }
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
        { label: 'I\'ve heard you look after your own.', then: [say('rook', 'And other folk\'s, when there\'s enough to go round.')] },
        { label: 'Maybe I only want to see what you are.', then: [say('rook', 'Then you\'ll see us at work. Same bloody thing.')] },
        { label: 'Maybe I want to ride. Maybe I want the loot.', then: [say('rook', 'Everybody wants the loot. Only some of \'em live to keep riding.')] }) }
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
        { label: 'There are children in there, Captain. Give them time to get out.', then: [face('osric_captain', 'p0'), say('osric_captain', 'They have had time enough. They chose the Banner.')] },
        { label: 'On whose authority does a lord burn a Crown village?', then: [face('osric_captain', 'p0'), say('osric_captain', 'His own. These days, I\'m afraid, that is the only kind there is.')] },
        { label: 'Outlaws harboured here, you said. Prove it.', then: [face('osric_captain', 'p0'), say('osric_captain', 'The smoke is the proof. Nobody burns an innocent village.')] }) }
    ],
    crown_marches: [
      { at: 'line:2', talk: T(
        { label: 'Then we find a way to save both. Show me the walls.', then: [say('garrison_captain', 'Walked \'em a hundred times. There\'s no way. But gods, I\'d like to be wrong.')] },
        { label: 'Do the Marshal\'s orders know your mother\'s name?', then: [say('garrison_captain', 'No. That\'s why they\'re so bloody easy to write.')] },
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
        { label: 'There\'s still time to walk away. I won\'t follow.', then: [say('collector', 'Kind of you. Don\'t change the wrapper, though.')] },
        { label: 'Who signed it?', then: [say('collector', 'Oh, you\'ll like this part.')] },
        { label: 'Then it\'s nothing personal when I kill you.', then: [say('collector', 'That\'s the spirit. Come on, then.')] }) }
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
        { label: 'How long has she been like this?', then: [face('mother', 'p0'), say('mother', 'Since she could walk. It was only sparks, before. Only ever sparks.')] },
        { label: 'Step aside. This isn\'t your decision.', then: [face('mother', 'p0'), nar('She does not move.'), say('mother', 'She\'s my decision. She always will be.')] }) }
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
        { label: 'Proud of it, are you? Let\'s see how long that lasts.', then: [face('bandit_leader', 'p0'), say('bandit_leader', 'Longer\'n you\'d think.')] }) }
    ],
    banner_raid: [
      { at: 'line:1', talk: T(
        { label: 'Then we\'ll fetch them together, Wil.', then: [face('wil', 'p0'), say('wil', 'Good. I\'m bloody awful at locks.')] },
        { label: 'What do we know about the post?', then: [say('old_standard', 'One gate worth worryin\' about, and a commander who\'d rather not hang anybody if he can help it. That\'s the lot.')] },
        { label: 'Some were at Marrow Ford. And the rest?', then: [say('old_standard', 'The rest are ours too. That\'s the whole bloody oath, Captain.')] }) }
    ],
    banner_bearer: [
      { at: 'line:1', talk: T(
        { label: 'You carried it well, old man.', then: [say('old_standard', 'I carried it long. That ain\'t the same thing.')] },
        { label: 'Why me, and not Wil?', then: [say('old_standard', 'Wil\'s got the ring. Nobody ought to carry everything.')] },
        { label: 'It\'s only cloth.', then: [say('old_standard', 'So is a shroud. Take it.')] }) }
    ],
    hw_graves: [
      { at: 'line:1', talk: T(
        { label: 'You hid them all this time. You did right.', then: [say('agathe', 'I did what was in front of me. Right comes after, if it comes at all.')] },
        { label: 'How many are there?', then: [say('agathe', 'Enough that Thorne will want a cart. He will not get one from me.')] },
        { label: 'You put the abbey in danger, for strangers.', then: [say('agathe', 'Everyone is a stranger at the door. That is the point of the door.')] }) }
    ],

    // ===== The united realm (data/unification.js): the officer and the ruler change with the realm, so these are built from the save =====
    union_opening: [
      { at: 'ask', talk: T(
        { label: 'One road, one law. Maybe this time it holds.', then: [face('c1', 'p0'), say('c1', 'Maybe. My grandfather said that about the old king.')] },
        { label: 'Who paints the motto, and who pays for the paint?', then: [face('c2', 'p0'), say('c2', 'The towns. Who else pays for anything?')] },
        { label: 'New banner. Same pole.', then: [face('c1', 'p0'), say('c1', 'Same people under it, too.')] }) }
    ],
    realm_core_1: [{ at: 'ask', talk: st => { const o = C.realmOfficer(st); return T(
        { label: 'I\'m glad of the peace too. I\'d like to keep it.', then: [say(o, 'Good. Keeping it is harder than winning it.')] },
        { label: 'And the houses that never swear? What happens to them?', then: [say(o, 'The court is deciding. Slowly. You will hear before they do.')] },
        { label: 'Give me the names. I\'ll start with the loudest.', then: [say(o, 'You will get names. Start with the quiet ones. They are the ones who plan.')] }); } }],
    realm_core_2: [
      { at: 'ask', talk: T(
        { label: 'Your brother earned it. Keep it close.', then: [say('old_friend', 'I knew you would understand.')] },
        { label: 'What else is under that banner, besides your brother?', then: [say('old_friend', 'Everything I was, before the new seal. That is all.')] },
        { label: 'The law is the law. Hand it over.', then: [nar('They hold it tighter.'), say('old_friend', 'You used to know me.')] }) }
    ],
    realm_core_3: [{ at: 'ask', talk: st => { const o = C.realmOfficer(st); return T(
        { label: 'I\'ll do my best to make them friends.', then: [say(o, 'Make them trust us. Friends come later, if at all.')] },
        { label: 'Will they read the parts we hope they skip?', then: [say(o, 'They read everything twice. Assume they will.')] },
        { label: 'They\'ll sign if the realm looks strong enough.', then: [say(o, 'Strong gets a signature. Honest gets a second one.')] }); } }],
    realm_core_4: [{ at: 'ask', talk: st => { const r = C.rulerSpeaker(st); return T(
        { label: 'Then we hold. I\'ll be wherever you need me.', then: [say(r, 'Everywhere, then. Sleep first.')] },
        { label: 'How long before it reaches us?', then: [say(r, 'Long enough to choose badly, if we hurry.')] },
        { label: 'Every land will feel it. Let them.', then: [say(r, 'They will. And then they will come to our gates.')] }); } }],

    // ===== The plotters (data/plots.js): the captured cell, the end on the stronghold's last floor =====
    plot_reveal_crown: [{ at: 'line:0', talk: 'reveal' }], plot_reveal_syndicate: [{ at: 'line:0', talk: 'reveal' }], plot_reveal_synod: [{ at: 'line:0', talk: 'reveal' }],
    plot_reveal_broken_banner: [{ at: 'line:0', talk: 'reveal' }], plot_reveal_aldermere: [{ at: 'line:0', talk: 'reveal' }],
    plot_end_crown: [
      { at: 'end', talk: T(
        { label: 'You kept it, Marshal. I\'ll tell them.', then: [say('voss', 'Tell them it was heavy. They never believe that part.')] },
        { label: 'An oath to a king who doesn\'t exist.', then: [say('voss', 'He existed in me. That was enough to ruin us both.')] },
        { label: 'Oaths don\'t stop arrows.', then: [say('voss', 'No. They only tell you where to stand.')] }) }
    ],
    plot_end_syndicate: [
      { at: 'end', talk: T(
        { label: 'Maybe some of those debts can be forgiven.', then: [say('crane', 'Forgive a debt and you have only made a gift. Gifts are harder to collect.')] },
        { label: 'Who do they owe now, then?', then: [say('crane', 'Whoever holds the pen. Look at your hand.')] },
        { label: 'Then I\'ll pick them up.', then: [say('crane', 'Of course you will. Everyone does, in the end.')] }) }
    ],
    plot_end_synod: [
      { at: 'end', talk: T(
        { label: 'I believe you. I think you meant it.', then: [say('ilvane', 'Meaning it is cheap. I should have kept the key in someone else\'s pocket.')] },
        { label: 'Who feeds the Ward now?', then: [say('ilvane', 'Ask the jailers. Ask them soon.')] },
        { label: 'Everyone always means to give it back.', then: [say('ilvane', 'Yes. That is how you know it never is.')] }) }
    ],
    plot_end_broken_banner: [
      { at: 'end', talk: T(
        { label: 'The young ones will live. I\'ll see to it.', then: [say('old_standard', 'Then I can stop counting them.')] },
        { label: 'Why, old man? You swore never again.', then: [say('old_standard', 'I lied. The second time, it was easier.')] },
        { label: 'They chose to follow. They can choose the rope.', then: [say('old_standard', 'Then hang me twice, and spare them once.')] }) }
    ],

    // ===== The war on the Hearthwatch (data/conquest.js): the council vote; the fall is a cutaway, with no word from you =====
    hearth_vote: [
      { at: 'end', talk: T(
        { label: 'You were right to keep your hand down.', then: [face('councillor', 'p0'), say('councillor', 'Right, and outvoted. That is most of politics.')] },
        { label: 'Did anyone ask the Hearthwatch?', then: [face('councillor', 'p0'), say('councillor', 'Nobody ever asks the Hearthwatch. That is why they are easy to vote against.')] },
        { label: 'Charity that feeds our enemies still feeds our enemies.', then: [face('councillor', 'p0'), say('councillor', 'My mother was not an enemy. She was hungry.')] }) }
    ],

    // ===== The Steward and the Long Ledger (data/story_world.js) =====
    harrow_supper: [
      { at: 'line:1', talk: T(
        { label: 'Thank you for supper. You\'re not eating.', then: [say('harrow', 'I never eat at work. And this is work.')] },
        { label: 'Receipts for what?', then: [say('harrow', 'Bread, lodging, a horse, a bribe you did not pay. A person is mostly what they buy.')] },
        hush(null, [say('harrow', 'Good. Most people talk to fill a silence. Silence is cheaper.')])) }
    ],
    harrow_price: [
      { at: 'line:0', talk: T(
        { label: '"Fair" is a kind word for it.', then: [say('grey_clerk', 'The Steward is a kind man. In his way.')] },
        { label: 'How does he know what I carry?', then: [say('grey_clerk', 'He knows what everyone carries. It is the job.')] },
        { label: 'Tell him to come and ask himself.', then: [say('grey_clerk', 'He may. You will not like the difference.')] }) }
    ],
    harrow_in_person: [
      { at: 'line:1', talk: T(
        { label: 'I\'d rather we didn\'t make enemies of each other.', then: [say('harrow', 'So would I. It is very expensive.')] },
        { label: 'Is that a seal or a threat?', then: [say('harrow', 'In my experience, there is no difference.')] },
        { label: 'Clerks are easy. You won\'t be much harder.', then: [say('harrow', 'Oh, I will. I have had a great deal of practice.')] }) }
    ],
    harrow_office: [
      { at: 'line:1', talk: T(
        { label: 'Thank you for carrying it. It must have been a long ride.', then: [say('courier', 'They are all long. This one paid well.')] },
        { label: 'Does he write this letter to everyone?', then: [say('courier', 'Only to the ones he thinks might say yes.')] },
        { label: 'He\'s buying me. He could at least come himself.', then: [say('courier', 'He said you would say that. He said to tell you he is busy being bought too.')] }) }
    ],
    stewards_offer: [
      { at: 'line:0', talk: T(
        { label: 'I\'d like to believe you, Steward.', then: [say('harrow', 'Then do. It costs you nothing, and it costs me everything.')] },
        { label: 'Stop pretending what, exactly?', then: [say('harrow', 'That anyone rules this realm but its debts. Let me show you.')] },
        { label: 'Finishing you would be simpler.', then: [say('harrow', 'Simpler, yes. Nothing in the realm is simple afterwards.')] }) }
    ],
    banner_pardon: [
      { at: 'line:0', talk: T(
        { label: 'Every name here is a life. Please read them carefully.', then: [say('clerk', 'I read everything carefully. That is why I am still a clerk.')] },
        { label: 'Whose seal would hold on this?', then: [say('clerk', 'Three people\'s. And one forger\'s, if you are in a hurry.')] },
        { label: 'Just tell me what it costs.', then: [say('clerk', 'Everything costs. A seal costs whoever it belongs to.')] }) }
    ],

    // ===== Osric of Aldermere =====
    osric_purse: [
      { at: 'line:1', talk: T(
        { label: 'I\'m only telling people what I\'ve heard.', then: [say('aldermere_knight', 'That is the trouble. People listen.')] },
        { label: 'Why does Lord Osric care who I talk to?', then: [say('aldermere_knight', 'My lord cares about everything that is said about crowns.')] },
        { label: 'That\'s a heavy purse for a small trouble.', then: [say('aldermere_knight', 'My lord is generous. Once.')] }) }
    ],
    osric_steel: [
      { at: 'line:0', talk: T(
        { label: 'Get inside. Bar the door.', then: [face('w', 'p0'), say('w', 'Gods keep you!'), nar('She runs.')] },
        { label: 'Looking for someone?', then: [face('raider', 'p0')] },
        hush(null, [nar('You keep your hand on your sword.')])) }
    ],

    // ===== Lady Corisande Hale and her sister =====
    corisande_chapel: [
      { at: 'line:1', talk: T(
        { label: 'That\'s good advice, my lady.', then: [face('corisande', 'p0'), say('corisande', 'It is the only advice I have. I give it with bread, so people take it.')] },
        { label: 'Do you plan for later, my lady?', then: [face('corisande', 'p0'), say('corisande', 'Every day. It is why I am out here, and not at court.')] },
        { label: 'Two loaves today. And tomorrow?', then: [face('corisande', 'p0'), say('corisande', 'Tomorrow, two more. That is what "every market day" means.')] }) }
    ],
    sisters_road: [
      { at: 'line:1', talk: T(
        { label: 'I\'m sorry. That\'s a hard thing to carry.', then: [say('corisande', 'It is harder for her. She hears it all night.')] },
        { label: 'Does the Synod know about her?', then: [say('corisande', 'They suspect. Suspicion is how they start.')] },
        { label: 'So I hide your sister, and you get to be queen.', then: [say('corisande', 'So you hide her, and I can stop lying. If I am queen afterwards, so be it.')] }) }
    ],
    brielle_meet: [
      { at: 'line:0', talk: T(
        { label: 'She\'s worried about you.', then: [say('brielle', 'She worries about everyone. It is how she says she loves them.')] },
        { label: 'Who reads your letters?', then: [say('brielle', 'Everyone, in the end. The Synod first.')] },
        { label: 'A stranger is cheaper to lose.', then: [say('brielle', 'Yes. That is why she chose you. Don\'t take it hard.')] }) }
    ],
    brielle_priory: [
      { at: 'line:1', talk: T(
        { label: 'I\'ll tell her. Word for word.', then: [nar('She smiles, a little.')] },
        { label: 'Did it really say that?', then: [nar('She looks at her feet.')] },
        { label: 'Fires don\'t talk.', then: [say('brielle', 'Mine does.')] }) }
    ],

    // ===== Lord Marshal Voss =====
    voss_rearguard: [
      { at: 'line:1', talk: T(
        { label: 'They don\'t want you shamed. They want to be heard.', then: [say('voss', 'In that hall, those are the same thing.')] },
        { label: 'Then keep the promise now. It isn\'t too late.', then: [say('voss', 'It was too late the day I rode home.')] },
        { label: 'Your shame isn\'t their problem.', then: [say('voss', 'No. It is mine. I am asking you to let me keep it.')] }) }
    ],
    crown_knighting: [
      { at: 'line:0', talk: T(
        { label: 'I\'m honoured, my lord.', then: [say('voss', 'Don\'t be honoured. Be careful.')] },
        { label: 'What came first, for you?', then: [say('voss', 'The king. And then there was not one.')] },
        hush(null, [say('voss', 'Good. Save the words for the oath.')])) }
    ],
    realm_court: [
      { at: 'ask', talk: T(
        { label: 'You look almost at rest, Marshal.', then: [face('voss', 'p0'), say('voss', 'Almost. It is a strange feeling. I do not recommend it.')] },
        { label: 'So what happens to you now?', then: [face('voss', 'p0'), say('voss', 'I keep the roads. Whoever sits in the chair, the roads need keeping.')] },
        { label: 'No orders today?', then: [face('voss', 'p0'), say('voss', 'None. Enjoy it. It will not last.')] }) }
    ],

    // ===== Archon Ilvane, the Ward and the Ledger =====
    ilvane_ward: [
      { at: 'line:2', talk: T(
        { label: 'It\'s a beautiful idea. I\'d like it to be true.', then: [say('ilvane', 'So would I. That is why I work so hard at it.')] },
        { label: 'The lamps just bowed to you.', then: [say('ilvane', 'They do that. Don\'t read anything into it.')] },
        { label: 'One key. Held by you.', then: [say('ilvane', 'Held by whoever is willing. I happen to be.')] }) }
    ],
    archons_ward: [
      { at: 'line:1', talk: T(
        { label: 'Does it frighten you, living above it?', then: [say('ilvane', 'Every day. Fear is how you know you are still paying attention.')] },
        { label: 'What is it, down there?', then: [say('ilvane', 'Something that should stay asleep. That is all the name it needs.')] },
        { label: 'Everyone wants it fed by someone else.', then: [say('ilvane', 'Yes. And I am the someone else. That is my claim.')] }) }
    ],
    ilvane_return: [
      { at: 'line:1', talk: T(
        { label: 'You can lower your hands. I won\'t hurt you.', then: [say('inquisitor', 'I know. I am showing you I will not hurt you, either.')] },
        { label: 'And if I keep it, who comes?', then: [say('inquisitor', 'People who think the Archon is too gentle.')] },
        { label: 'She could have come herself.', then: [say('inquisitor', 'She sends me so that you can say no to someone.')] }) }
    ],
    synod_warden: [
      { at: 'line:0', talk: T(
        { label: 'Thank you, Archon.', then: [say('ilvane', 'Don\'t thank me yet. Thank me in ten years.')] },
        { label: 'Held to it by whom?', then: [say('ilvane', 'By the book. And by me, while I am here to read it.')] },
        hush(null, [say('ilvane', 'Good. Quiet hands make the best Wardens.')])) }
    ],
    thorne_parley: [
      { at: 'line:1', talk: T(
        { label: 'I\'d rather not fight you again either.', then: [say('thorne', 'Then we already agree on something.')] },
        { label: 'Why are you really here, Captain?', then: [say('thorne', 'I like to understand a thing before I hang someone for it. It is a habit.')] },
        { label: 'Then stop losing.', then: [nar('He almost smiles.'), say('thorne', 'I am working on it.')] }) }
    ],

    // ===== Factor Crane and the cipher =====
    crane_cipher: [
      { at: 'line:1', talk: T(
        { label: 'That sounds lonely.', then: [say('crane', 'It is efficient. Loneliness is a side effect.')] },
        { label: 'Nine years, and you never found out?', then: [say('crane', 'Nine years, and I never stopped looking. That is not the same thing.')] },
        { label: 'So you\'re a puppet who keeps the books.', then: [say('crane', 'A well-paid one. Most puppets are not.')] }) }
    ],
    crane_buyer: [
      { at: 'line:1', talk: T(
        { label: 'It\'s been heavy. You\'re right about that.', then: [say('crane', 'Then put it down. On my table.')] },
        { label: 'And what would you do with the Syndicate?', then: [say('crane', 'Run it honestly, for once. Or at least run it myself.')] },
        { label: 'That gold looks small next to a whole Syndicate.', then: [say('crane', 'Name a better number. I am listening.')] }) }
    ],
    synd_agent: [
      { at: 'line:1', talk: T(
        { label: 'Thank you, Agent Marsh. For all of it.', then: [say('marsh', 'Don\'t thank me in front of the Factor. She will think I have gone soft.')] },
        { label: 'Is this another interview?', then: [say('crane', 'Everything is an interview.')] },
        hush(null, [say('crane', 'You learned that from Marsh.')])) }
    ],

    // ===== The Hearthwatch: Agathe, the page, the refugees =====
    agathe_page: [
      { at: 'line:1', talk: T(
        { label: 'I didn\'t mean to disturb your work.', then: [say('agathe', 'You did. Sit anyway.')] },
        { label: 'What page? Everyone tells me something different.', then: [say('agathe', 'Then sit, and I will tell you the true thing.')] },
        { label: 'I\'m told you know where it is.', then: [say('agathe', 'I am told a great many things.')] }) }
    ],
    fq_hw_q3: [
      { at: 'line:0', talk: T(
        { label: 'That\'s a heavy price to set on a friend.', then: [say('agathe', 'It is the only price I have.')] },
        { label: 'Why won\'t you read it to her yourself?', then: [say('agathe', 'Because I promised her mother. Promises outlive people.')] },
        { label: 'Then I\'ll decide. Show me.', then: [say('agathe', 'Read it first. Then decide.')] }) }
    ],
    hw_refugees: [
      { at: 'line:1', talk: T(
        { label: 'Let him sleep. Nobody move that sack.', then: [say('chapel_warden', 'Nobody would dare.')] },
        { label: 'Where are they all coming from?', then: [say('chapel_warden', 'Everywhere the war has been. Which is everywhere.')] },
        { label: 'Two days. And then?', then: [say('chapel_warden', 'Then we find another day. We always have.')] }) }
    ],
    hw_fever_priory: [
      { at: 'line:0', talk: T(
        { label: 'Let me help with the cloths.', then: [say('agathe', 'Wash your hands first. Then yes.')] },
        { label: 'How many will die if we wait?', then: [say('agathe', 'Fewer than you think. More than I would like.')] },
        { label: 'A day\'s cure for a list of names. Sounds cheap.', then: [say('agathe', 'Everything the Synod sells sounds cheap.')] }) }
    ],

    // ===== Old Standard, the riders and Wil =====
    old_standard: [
      { at: 'line:1', talk: T(
        { label: 'It was good stew.', then: [say('old_standard', 'It was yours. Don\'t change the subject.')] },
        { label: 'Decide, then. I\'m not going anywhere.', then: [say('old_standard', 'Good. Neither is the stew.')] },
        { label: 'I read what I liked. Pages don\'t belong to anyone.', then: [say('old_standard', 'This one belongs to a boy who doesn\'t know he\'s on it.')] }) }
    ],
    banner_rider: [
      { at: 'line:0', talk: T(
        { label: 'Thank you, Captain. I\'ll wear it well.', then: [say('old_standard', 'Wear it long. Well is for parades.')] },
        { label: 'What do the others say, when you ask?', then: [say('old_standard', 'Every one says something different. That is how I know they mean it.')] },
        hush(null, [say('old_standard', 'Good. Nobody likes a rider who talks before he rides.')])) }
    ],
    wil_crown: [
      { at: 'ask', talk: T(
        { label: 'You\'d be a kind king. That\'s rarer than you think.', then: [say('wil', 'Kind? I can\'t even shoe a horse.')] },
        { label: 'It\'s true, Wil, whether you laugh or not.', then: [say('wil', 'Then I had better laugh now, while I still can.')] },
        { label: 'A crown is a crown. Even yours.', then: [say('wil', 'Even mine. Gods help us all.')] }) }
    ],

    // ===== The realm's flavoured beats: ranks two and four =====
    realm_crown_r2: [
      { at: 'line:1', talk: T(
        { label: 'Everyone runs once. What matters is coming back.', then: [say('voss', 'Some of us never came back. I would like to think that is different.')] },
        { label: 'Did you ever run, Marshal?', then: [say('voss', 'Once. From a field. You know the one.')] },
        { label: 'A man who ran once will run again.', then: [say('voss', 'Perhaps. So might you. So might I.')] }) }
    ],
    realm_crown_r4: [
      { at: 'line:0', talk: T(
        { label: 'It\'s a fine blade, my lord.', then: [say('voss', 'It was a king\'s. It still thinks it is.')] },
        { label: 'Why not carry it yourself, Marshal?', then: [say('voss', 'Listen, and I will tell you.')] },
        hush(null, [say('voss', 'You look at it like a tool. Good.')])) }
    ],
    realm_syndicate_r2: [
      { at: 'line:1', talk: T(
        { label: 'Those are people, Factor, not a figure.', then: [say('crane', 'Both. That is the whole difficulty.')] },
        { label: 'Who lent them more than they could pay?', then: [say('crane', 'We did. In a war, everybody lends too much.')] },
        { label: 'Underlined twice. Someone wants it collected.', then: [say('crane', 'Someone always does.')] }) }
    ],
    realm_syndicate_r4: [
      { at: 'line:0', talk: T(
        { label: 'It\'s a great deal to put one name to.', then: [say('crane', 'It is the only thing worth putting a name to.')] },
        { label: 'Whose chair is that?', then: [say('crane', 'No one\'s, until someone signs.')] },
        { label: 'Everyone\'s thinking about the chair. I\'m thinking about the price.', then: [say('crane', 'Then you are the only one at this table thinking straight.')] }) }
    ],
    realm_synod_r2: [
      { at: 'line:1', talk: T(
        { label: 'Don\'t be afraid. I\'m listening.', then: [say('ilvane', 'Listening is kind. It does not make the choice easier.')] },
        { label: 'Who decided which is which?', then: [say('ilvane', 'I did. You may disagree. That is why you are the one choosing.')] },
        { label: 'The Ward is hungry and they\'re food. Say it plainly.', then: [say('ilvane', 'Plainly, then. Yes.')] }) }
    ],
    realm_synod_r4: [
      { at: 'line:0', talk: T(
        { label: 'I\'m honoured you\'d ask, Archon.', then: [say('ilvane', 'Wait until you have seen it.')] },
        { label: 'What is behind it?', then: [say('ilvane', 'I will tell you as much as I can. It is not much.')] },
        hush(null, [say('ilvane', 'Good. People who chatter at this door regret it.')])) }
    ],
    realm_broken_banner_r2: [
      { at: 'line:1', talk: T(
        { label: 'Look at me, lad, not the stick. Nobody\'s hurting you yet.', then: [face('yr', 'p0'), say('yr', 'Yet.')] },
        { label: 'Did you really forget the war was over?', then: [face('yr', 'p0'), say('yr', 'Nobody came to tell us. We were still up in the hills.')] },
        { label: 'Forgetting isn\'t an excuse.', then: [say('old_standard', 'No. But it\'s a reason. They\'re different.')] }) }
    ],
    realm_broken_banner_r4: [
      { at: 'line:0', talk: T(
        { label: 'It\'s beautiful, old man.', then: [say('old_standard', 'It\'s patched. Same thing, in the Banner.')] },
        { label: 'Do the other races know what we are?', then: [say('old_standard', 'They know what we were. Show them the rest.')] },
        { label: 'It\'s only cloth on a pole.', then: [say('old_standard', 'So is every flag. Men die for them anyway.')] }) }
    ],
    realm_hearthwatch_r2: [
      { at: 'line:1', talk: T(
        { label: 'It\'s all right. I don\'t bite.', then: [face('ch', 'p0'), nar('The child ducks behind the bench, and peeks out again, smiling.')] },
        { label: 'Which of them are the plotters\' kin?', then: [say('agathe', 'Does it matter, at the door?')] },
        { label: 'Some of them will be trouble.', then: [say('agathe', 'Some of everyone is trouble.')] }) }
    ],
    realm_hearthwatch_r4: [
      { at: 'line:0', talk: T(
        { label: 'Someone went to a lot of trouble with the lanterns.', then: [say('agathe', 'The villages did. They wanted you to see their faces.')] },
        { label: 'Who is here tonight?', then: [say('agathe', 'Every village the court forgot. Look around.')] },
        { label: 'Lanterns don\'t change votes.', then: [say('agathe', 'No. But they make it harder to pretend you did not see.')] }) }
    ],

    // ===== The Sandring (data/arena_scenes.js, loaded with the arena): a word to each rank champion before and after the bout =====
    // Tamsin's gate talk is already the player's questions, so it has none here. `optional`: the anchor is only there in some versions.
    sandring_walk_pit: [
      { at: 'say:ness:0', talk: T(
        { label: 'Good luck, Bram. Twelve years is a long time.', then: [say('bram', 'Long enough to stop needing luck.')] },
        { label: 'Twelve years. Why are you still in the Pit?', then: [say('bram', 'Nobody\'s carried me off it yet. That\'s the whole answer.')] },
        { label: 'Your twelve years end today.', then: [say('bram', 'They all say that. I\'m still here.')] }) }
    ],
    sandring_walk_sand: [
      { at: 'say:orsolya:1', talk: T(
        { label: 'A good fight to you, Orsolya.', then: [say('orsolya', 'It will be. I\'ve decided.')] },
        { label: 'Straight through both? Then we\'ll stand to one side.', then: [say('orsolya', 'Ha! Hal, they\'re clever. I like clever. It breaks louder.')] },
        { label: 'You talk a lot for someone about to lose.', then: [say('orsolya', 'And you talk very little for someone about to.')] }) }
    ],
    sandring_walk_gold: [
      { at: 'say:isaura:1', talk: T(
        { label: 'We\'ll give them a good fight. You have my word.', then: [say('isaura', 'Then they\'ll get their forty\'s worth. Thank you.')] },
        { label: 'Have you ever fought on a dark night?', then: [say('isaura', 'Never. They don\'t sell seats for those.')] },
        { label: 'Remember mine. You\'ll need something to tell people.', then: [say('isaura', 'Oh, I like you. That\'s a pity.')] }) }
    ],
    sandring_walk_gate: [
      { at: 'say:mortimer:0', talk: T(
        { label: 'It\'s an honour to fight you, Casimir.', then: [say('casimir', 'Honour is for after. If there is an after.')] },
        { label: 'Why does this ring have a bell?', then: [say('casimir', 'You will hear it. Then you will know.')] },
        { label: 'Fire doesn\'t frighten me.', then: [say('casimir', 'It will. Fire is patient.')] }) }
    ],
    sandring_won_pit: [
      { at: 'end', talk: T(
        { label: 'You fought well, Bram. Twelve years well.', then: [face('bram', 'p0'), say('bram', 'Thirteen, nearly. Close enough.')] },
        { label: 'What will you do now?', then: [face('bram', 'p0'), say('bram', 'Sit in the stands and shout at you. I\'ve earned it.')] },
        hush(null, [face('bram', 'p0'), say('bram', 'Not one for speeches. Me neither.')])) }
    ],
    sandring_won_sand: [
      { at: 'end', talk: T(
        { label: 'You made us earn it.', then: [face('orsolya', 'p0'), say('orsolya', 'Course I did. Next time I\'ll make you pay for it.')] },
        { label: 'Who did you take it off?', then: [face('orsolya', 'p0'), say('orsolya', 'Someone who went straight through me. That\'s the tradition.')] },
        { label: 'Straight through. Just like you said.', then: [face('orsolya', 'p0'), say('orsolya', 'Ha! Cheek. Keep it. You\'ll need it.')] }) }
    ],
    sandring_won_gold: [
      { at: 'end', talk: T(
        { label: 'They\'ll cheer for you again. Crowds come back to a favourite.', then: [face('isaura', 'p0'), say('isaura', 'That\'s kind. And probably true. Go on, enjoy it.')] },
        { label: 'Does it hurt, hearing them cheer for someone else?', then: [face('isaura', 'p0'), say('isaura', 'Every time. That\'s how you know you were good.')] },
        { label: 'Your hour\'s over. Mine has started.', then: [face('isaura', 'p0'), say('isaura', 'Enjoy it. It\'s shorter than they tell you.')] }) }
    ],
    sandring_won_gate: [
      { at: 'end', talk: T(
        { label: 'It was an honour, Casimir.', then: [face('casimir', 'p0'), say('casimir', 'Now it is. Before, it was work.')] },
        { label: 'How long since the bell last stopped for you?', then: [face('casimir', 'p0'), say('casimir', 'Long enough that Yselle was young.')] },
        hush(null, [face('casimir', 'p0'), say('casimir', 'Quiet. Good. The gate likes quiet.')])) }
    ],
    sandring_final: [
      { at: 'say:jory:1', optional: true, talk: T(   // only when the House Champion is the final's foe
        { label: 'Write it neatly, then.', then: [say('jory', 'I always do. It\'s a long book.')] },
        { label: 'How many names?', then: [say('jory', 'Enough that I\'ve started a second coat.')] },
        { label: 'Ink is cheap. I\'m not.', then: [say('jory', 'Ha. Ivy, write that down.')] }) }
    ],
    sandring_crown: [
      { at: 'end', talk: T(
        { label: 'Thank you, Tamsin. For the sand, and the chalk.', then: [say('tamsin', 'Thank the crowd. They paid for both.')] },
        { label: 'Do you ever wish you\'d fought?', then: [say('tamsin', 'Every night. Then I count the takings, and feel better.')] },
        { label: 'Keep the laurel. I\'ll take the purse.', then: [say('tamsin', 'You get both. The Sandring is fair, if nothing else.')] }) }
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
    list.map(e => ({ i: anchor(steps, e.at), t: typeof e.talk === 'function' ? e.talk(st) : typeof e.talk === 'string' ? SHARED[e.talk] : e.talk })).filter(x => x.i >= 0 && x.t).sort((a, b) => b.i - a.i).forEach(({ i, t }) => out.splice(i, 0, fill(t, name)));
    return out;
  };
  // every talk's scene exists, every anchor is found, every option has words and a reply
  C.validateSceneTalk = function () {
    const out = [];
    Object.entries(C.SCENE_TALK).forEach(([id, list]) => {
      const sc = C.SCENES && C.SCENES[id]; if (!sc) { if (!/^sandring_/.test(id)) out.push(id + ': no such scene'); return; }   // the Sandring's scenes come with the arena
      const steps = typeof sc.steps === 'function' ? null : sc.steps;
      list.forEach((e, n) => {
        if (steps && anchor(steps, e.at) < 0) out.push(id + ' #' + n + ': anchor ' + e.at + ' not found');
        if (typeof e.talk === 'string' && !SHARED[e.talk]) { out.push(id + ' #' + n + ': no shared talk ' + e.talk); return; }
        if (typeof e.talk === 'function') return;   // built from the save: checked per save by tests/tscene_talk.js
        const tk = typeof e.talk === 'string' ? SHARED[e.talk] : e.talk, o = tk && tk.choose; if (!o || o.length < 2 || o.length > 3) out.push(id + ' #' + n + ': needs 2 or 3 options');
        (o || []).forEach(x => { if (!x.label) out.push(id + ' #' + n + ': an option with no words'); if (!x.then || !x.then.length) out.push(id + ' #' + n + ': "' + x.label + '" gets no reply'); });
      });
    });
    return out;
  };
})();
