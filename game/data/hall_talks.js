/* One-on-one talks in the halls (design/scene_polish.md, phase 4). In your own faction's hall, the mentor and the head of the inner room
   each have three talks: short scenes where they say who they are, what they want and why, and the leader's lines are the player's choice
   (kind, blunt, cold; flavour only, as in data/scene_talk.js). The first opens with the room; each later one needs the next rank (the
   Hearthwatch: its goodwill, as the hall reads it) and a few days since the last. Heard talks: st.world.hallTalk = { sceneId: day }.
   Each talk is a scene in C.SCENES ('hall_<who>_<n>'), played from the room's sheet in shell.js. Loaded after data/scene_talk.js. */
(function () {
  'use strict';
  const C = window.GAME_CAMPAIGN || (window.__CAMPAIGN_PARTS && window.__CAMPAIGN_PARTS.C); if (!C || !C.SCENES) return;
  const T = (...opts) => ({ choose: opts.map((o, i) => Object.assign({ id: 't' + i }, o)), talk: true, who: 'p0' });
  const say = (who, text) => ({ say: who, text }), nar = text => ({ narrate: text });
  const hush = (then) => ({ label: '[Say nothing.]', silent: true, then });
  const GAP = 3; // days between one talk and the next with the same person

  // where each person is seen, and how: the hall's scene map, the party's marks, their own mark (all used by the hall's induction or a later scene)
  const PLACE = {
    harte: { f: 'crown', room: 'mentor', match: 'Harte', cls: 'warrior', map: 'scn_keep_yard', place: 'Crown Keep', time: 'Evening', party: [[9, 7], [8, 7], [7, 7]], at: [9, 6] },
    voss: { f: 'crown', room: 'inner', match: 'Voss', cls: 'paladin', map: 'scn_steward_room', place: 'Crown Keep', time: 'Night', party: [[4, 5], [3, 6], [5, 6]], at: [4, 2] },
    marsh: { f: 'syndicate', room: 'mentor', match: 'Marsh', cls: 'rogue', map: 'scn_counting_floor', place: 'Gildhaven', time: 'Evening', party: [[5, 10], [4, 11], [6, 11]], at: [5, 8], ranks: [2, 3, 3] }, // Dov Quill takes the room at rank 4
    crane: { f: 'syndicate', room: 'inner', match: 'Crane', cls: 'enchanter', map: 'scn_counting_floor', place: 'Gildhaven', time: 'Night', party: [[5, 10], [4, 11], [6, 11]], at: [5, 8] },
    vell: { f: 'synod', room: 'mentor', match: 'Vell', cls: 'cleric', map: 'scn_ward_hall', place: 'Vol\'Dun', time: 'Evening', party: [[6, 7], [5, 10], [7, 10]], at: [7, 6] },
    ilvane: { f: 'synod', room: 'inner', match: 'Ilvane', cls: 'wizard', map: 'scn_ward_hall', place: 'Vol\'Dun', time: 'Night', party: [[6, 7], [5, 10], [7, 10]], at: [7, 6] },
    rook: { f: 'broken_banner', room: 'mentor', match: 'Rook', cls: 'archer', map: 'scn_rest_fire', place: 'Outlaw\'s Rest', time: 'Night', party: [[5, 7], [4, 8], [4, 6]], at: [6, 8] },
    old_standard: { f: 'broken_banner', room: 'inner', match: 'Old Standard', cls: 'warlord', map: 'scn_rest_fire', place: 'Outlaw\'s Rest', time: 'Night', party: [[5, 7], [4, 8], [4, 6]], at: [6, 5] },
    teodor: { f: 'hearthwatch', room: 'mentor', match: 'Teodor', cls: 'monk', map: 'scn_priory', place: 'Hearthstone Priory', time: 'Dusk', party: [[4, 6], [3, 7], [5, 7]], at: [4, 3] },
    agathe: { f: 'hearthwatch', room: 'inner', match: 'Agathe', cls: 'cleric', map: 'scn_priory', place: 'Hearthstone Priory', time: 'Night', party: [[4, 6], [3, 7], [5, 7]], at: [4, 3] }
  };

  // ---- the talks: three each. Lines keep to what the halls' own talk (data/faction_life.js) already says of them. ----
  const TALKS = {
    harte: [
      [nar('Captain Harte is alone in the yard, oiling a practice sword nobody uses any more.'),
        say('harte', 'Knight. Sit, if you like. Bench is wet, but so\'s everything in this damned yard.'),
        say('harte', 'Thirty years I have trained Swords. You want the secret? There isn\'t one. You make them do it right until they cannot do it wrong.'),
        T({ label: 'You must be proud of them.', then: [say('harte', 'Of some. Proud is for the ones who come back.')] },
          { label: 'And when a lord tells them to do it wrong?', then: [say('harte', 'Then I hope I trained them well enough to notice.')] },
          { label: 'Sounds like training dogs.', then: [say('harte', 'Dogs are loyal and they don\'t lie. I\'ve had worse recruits. I\'ve had worse sergeants.')] }),
        say('harte', 'I started with a spear for a lord who no longer holds his land. I learned one thing from him. A man who breaks his word to you will break it again.'),
        T({ label: 'Then I\'ll keep mine, Captain.', then: [say('harte', 'See that you do. I will be watching. I always am.')] },
          { label: 'Is that why you stay? To keep your own word?', then: [say('harte', 'I stay because the Swords are the only part of the Crown that still does what it says.')] },
          hush([say('harte', 'Good. You listen. Half of them never learn that.')]))],
      [nar('Harte is reading a list of names by lamplight. He folds it when he sees you, but not quickly.'),
        say('harte', 'Sergeants lost this year. I read it once a month, so I don\'t get comfortable.'),
        T({ label: 'That\'s a heavy thing to carry alone.', then: [say('harte', 'It is lighter than carrying them.')] },
          { label: 'Were any of them lost for nothing?', then: [say('harte', 'Two. A lord wanted a bridge held that nobody was crossing. I will remember his name longer than he will.')] },
          { label: 'Soldiers die. That\'s what they\'re for.', then: [say('harte', 'Say that in my yard again and you\'ll dig the next latrine yourself. A soldier is for coming home.')] }),
        say('harte', 'Marrow Ford taught the Swords what the Crown\'s word is worth. I have spent thirty years trying to make it worth more.'),
        T({ label: 'I think you\'ve made it worth something.', then: [say('harte', 'Something. Not enough. Not yet.')] },
          { label: 'Has it worked?', then: [say('harte', 'Ask me after the next war.')] },
          { label: 'Words are cheap, Captain.', then: [say('harte', 'Then make yours expensive. That is all I teach.')] }),
        say('harte', 'Go on. And if a lord ever gives you an order that spends a sergeant on his pride, come and tell me first.')],
      [nar('The yard is empty. Harte stands at the gate, watching the road.'),
        say('harte', 'You outrank me now. I will get used to it. Eventually.'),
        T({ label: 'I\'ll never stop listening to you, Captain.', then: [say('harte', 'Then you will be the first. Thank you.')] },
          { label: 'What do you want from me, now that I can give it?', then: [say('harte', 'A short war, won, and the Swords home by harvest. Same as I have always wanted.')] },
          { label: 'Then salute.', then: [nar('He does, slowly, and exactly right.'), say('harte', 'Happy?')] }),
        say('harte', 'When this is over, whatever over means, I would like to see a boy walk the King\'s road at night without a knife in his boot. That is all. That is the whole of my politics.'),
        T({ label: 'We\'ll see it, Harte. Both of us.', then: [say('harte', 'I will hold you to that.')] },
          { label: 'And if the Crown won\'t give you that road?', then: [say('harte', 'Then I will find someone who will. Don\'t tell the Marshal I said so.')] },
          { label: 'A road is a road.', then: [say('harte', 'So it is. And a law is a law. Keep both, and I will stop worrying about you.')] })]
    ],
    voss: [
      [nar('Lord Marshal Voss sits by a dead fire with a cup he has not drunk from.'),
        say('voss', 'Sit. You have earned the chair, whatever the Lords may say of it.'),
        say('voss', 'They ask me why I still serve a Crown with no king. I tell them it is duty. It is the answer they wish to hear, and it costs me nothing to give.'),
        T({ label: 'It sounds lonely, Marshal.', then: [say('voss', 'It is. Loneliness keeps a man honest. Mostly.')] },
          { label: 'And the true answer?', then: [say('voss', 'Marrow Ford. The men I left there cannot serve. So I serve for them.')] },
          { label: 'Duty is a good enough answer.', then: [say('voss', 'For a sergeant. Not for a Marshal. Not for me.')] }),
        say('voss', 'I do not pretend the Crown is just. I pretend it can be. Some days the pretending is all that holds the roof up.'),
        T({ label: 'Then keep pretending. I\'ll help.', then: [say('voss', 'Careful. That is how I started.')] },
          { label: 'Why not make it just, instead of pretending?', then: [say('voss', 'I have tried. A Marshal can make an army do anything except change its masters.')] },
          { label: 'Pretending is lying.', then: [say('voss', 'Yes. To myself, mostly. It has kept me alive.')] }),
        say('voss', 'Go. Sleep. One of us ought to.')],
      [nar('Voss has the lists of the dead spread on the table. He reads them slowly, one name at a time.'),
        say('voss', 'I read these the way they should be read. Slowly. Nobody else will.'),
        T({ label: 'May I read them with you?', then: [say('voss', 'Yes. Start at the bottom. Those are the ones nobody remembers.')] },
          { label: 'Does it help?', then: [say('voss', 'No. It is not supposed to.')] },
          { label: 'You can\'t bring them back.', then: [say('voss', 'No. But I can stop them being numbers.')] }),
        say('voss', 'I want one thing before I die. I want to see a lord pay what he promised. Once. In full.'),
        T({ label: 'Then we\'ll make one pay.', then: [say('voss', 'You make it sound easy. It is the hardest thing in this realm.')] },
          { label: 'Which lord?', then: [say('voss', 'Any of them. Dunmere would do. Osric would do better.')] },
          { label: 'Lords don\'t pay. Everyone knows that.', then: [say('voss', 'Everyone knows it. That is the problem.')] }),
        say('voss', 'Leave the lamp. I am not finished.')],
      [nar('Voss stands at the window in his armour, though nobody has called for it.'),
        say('voss', 'I wear it when I think. It reminds me what thinking costs.'),
        say('voss', 'If I fall, the Lords will choose a Marshal who agrees with them. Do not let them choose one who never stood in a field.'),
        T({ label: 'You won\'t fall, my lord.', then: [say('voss', 'Everyone falls. The trick is to fall facing the right way.')] },
          { label: 'Are you asking me to be that Marshal?', then: [say('voss', 'I am asking you to be ready. Asking you to want it would be cruel.')] },
          { label: 'Then name a successor yourself.', then: [say('voss', 'A Marshal who names his successor is a king who forgot to be crowned. No.')] }),
        say('voss', 'Honour is what is left when the oath costs you. By that measure I have very little left. Spend yours carefully.'),
        T({ label: 'You have more than you think.', then: [say('voss', 'Kind. Wrong, but kind.')] },
          { label: 'What did yours cost you?', then: [say('voss', 'A field full of men, and every night\'s sleep since. You know the field.')] },
          { label: 'Honour doesn\'t feed anyone.', then: [say('voss', 'No. But it tells you who to feed first.')] })]
    ],
    marsh: [
      [nar('The counting floor is empty except for Agent Marsh, who is still writing.'),
        say('marsh', 'Sit. I am almost finished. I am always almost finished.'),
        say('marsh', 'Runners think I write everything down because I don\'t trust them. I write it down because I don\'t trust me. Memory is a liar with good manners.'),
        T({ label: 'Then I\'m glad someone keeps the record.', then: [say('marsh', 'So am I. It is the only thing I am vain about.')] },
          { label: 'What do you write about me?', then: [say('marsh', 'Dates. Sums. Once, a word. I will not tell you which.')] },
          { label: 'Sounds tiring, not trusting yourself.', then: [say('marsh', 'It is. It is also why I have never been cheated.')] }),
        say('marsh', 'A word given is a debt owed. Most people hear a threat. It is a kindness. It means you can be believed.'),
        T({ label: 'I\'d like to be believed.', then: [say('marsh', 'Then never promise what you cannot pay. It is that simple, and that hard.')] },
          { label: 'And people who can\'t pay their word?', then: [say('marsh', 'They pay in something else. Time. Work. The truth. There is always a currency.')] },
          { label: 'Or it means you can be collected.', then: [say('marsh', 'That too. Kindness has a ledger, here.')] }),
        say('marsh', 'Go home. Ink dries faster when nobody watches it.')],
      [nar('Marsh is packing old ledgers into crates. Some crates are labelled with names, not years.'),
        say('marsh', 'Debts of the dead. Somebody inherits them. Usually somebody who did not know.'),
        T({ label: 'That seems cruel to the heirs.', then: [say('marsh', 'It is. I forgive what I am allowed to. It is not much.')] },
          { label: 'Who decides what\'s forgiven?', then: [say('marsh', 'The Factors. And whoever the Factors answer to. That second part keeps me up at night.')] },
          { label: 'A debt is a debt.', then: [say('marsh', 'Yes. Even to the dead. They never argue.')] }),
        say('marsh', 'Most of my runners are Agents now. One stole from us, and I never found him. He is the one I think about.'),
        T({ label: 'Maybe he needed it more than you did.', then: [say('marsh', 'Maybe. That would be the worst answer. I would have given it to him.')] },
          { label: 'Why him, and not the ones who did well?', then: [say('marsh', 'Because the ones who did well, I understand.')] },
          { label: 'Thieves get caught in the end.', then: [say('marsh', 'Not by me. I keep the page open, all the same.')] }),
        say('marsh', 'Go. And don\'t steal anything on the way out. I would hate to think about you.')],
      [nar('Marsh closes a ledger and, for once, does not open another.'),
        say('marsh', 'You will go up soon. When you do, I will not be your mentor any more. Someone with a bigger desk will.'),
        T({ label: 'You\'ll always be my mentor.', then: [say('marsh', 'That is sentimental. I am writing it down.')] },
          { label: 'Will you miss it?', then: [say('marsh', 'I will miss being right about you.')] },
          { label: 'Then this is goodbye.', then: [say('marsh', 'Nothing in this building is goodbye. It is "see you on the ledger".')] }),
        say('marsh', 'One thing before you go. Up there, every kindness has a sum on it. Write your own sums down. Nobody else will do it honestly.'),
        T({ label: 'I\'ll remember what you taught me.', then: [say('marsh', 'Remembering is a liar. Write it.')] },
          { label: 'Is the Factor honest?', then: [say('marsh', 'Crane is exact. That is not the same thing, but it is rarer.')] },
          { label: 'I\'ll keep my own books.', then: [say('marsh', 'Good. Then I have done my job.')] })]
    ],
    crane: [
      [nar('The counting floor at night. One lamp, one desk, and the Factor who signs for the Syndicate.'),
        say('crane', 'You wished to see me. Everyone does, eventually. It is usually about money.'),
        T({ label: 'Not money. I wanted to know who you are.', then: [say('crane', 'How unusual. And how expensive.')] },
          { label: 'Who do you answer to?', then: [say('crane', 'Someone more powerful than me. Then someone more powerful than that. The line ends somewhere. I am not sure where.')] },
          { label: 'It\'s always about money.', then: [say('crane', 'Good. Then we understand each other.')] }),
        say('crane', 'I was useful, early, to someone powerful. Then to someone more powerful. Then the line ended with me, and I am still deciding whether that was a promotion.'),
        T({ label: 'It sounds like it cost you.', then: [say('crane', 'Everything costs. I paid on time.')] },
          { label: 'Do you enjoy it?', then: [say('crane', 'I enjoy being right. The rest is administration.')] },
          { label: 'It was a promotion.', then: [say('crane', 'Spoken like someone who has not had one yet.')] }),
        say('crane', 'Trade first. Everything else is weather. Remember that, and you will rarely be surprised.')],
      [nar('Crane is reading a letter. She holds it a long time, then burns it in the lamp.'),
        say('crane', 'A lord\'s apology. The most expensive letters in the realm, and the least sincere.'),
        T({ label: 'Maybe he meant it.', then: [say('crane', 'He did. That is what made it expensive.')] },
          { label: 'What was he apologising for?', then: [say('crane', 'Being late. With a town\'s winter grain.')] },
          { label: 'Burning it was the right answer.', then: [say('crane', 'It was the only answer. Paper is evidence.')] }),
        say('crane', 'Kings die and ledgers continue. I chose to be the thing that continues. Some days I wonder whether I chose, or was only the last one standing.'),
        T({ label: 'Either way, you\'re still standing.', then: [say('crane', 'Yes. It is the only thing anyone pays me for.')] },
          { label: 'Would you leave, if you could?', then: [say('crane', 'Leave for where? Everywhere owes us.')] },
          { label: 'The last one standing is the only one who counts.', then: [say('crane', 'You will do well here. That is not a compliment.')] })],
      [nar('Crane meets you in the gallery above the empty floor, where she signs things without reading them.'),
        say('crane', 'Someone who understands the whole must hold it. I am not sure I am the right person. I am only the one who has not refused.'),
        T({ label: 'You could share it.', then: [say('crane', 'Share a ledger? Then it is two ledgers, and they disagree.')] },
          { label: 'Would you refuse, if you could?', then: [say('crane', 'Every morning. I come in anyway.')] },
          { label: 'Then I\'ll hold it, if you won\'t.', then: [say('crane', 'You may get the chance. Try not to want it too much.')] }),
        say('crane', 'A war is a long argument about who is owed. I would like it settled. I will lend to whichever side settles it. That is not loyalty. It is arithmetic.'),
        T({ label: 'There\'s more to you than arithmetic.', then: [say('crane', 'Don\'t tell anyone. It would ruin my credit.')] },
          { label: 'Then who are you loyal to?', then: [say('crane', 'The sum. It is the only thing that has never lied to me.')] },
          { label: 'Arithmetic is loyalty, here.', then: [say('crane', 'Yes. You have been listening.')] })]
    ],
    vell: [
      [nar('Warden Vell is on her knees in the Ward-Hall, redrawing a chalk line that looked perfectly fine.'),
        say('vell', 'It wasn\'t fine. It was nearly fine. Nearly is how villages burn.'),
        T({ label: 'Can I help?', then: [say('vell', 'Hold the lamp. Lower. There.')] },
          { label: 'How do you tell nearly from fine?', then: [say('vell', 'Practice. And one village. I don\'t recommend the method.')] },
          { label: 'It\'s chalk. It washes off.', then: [say('vell', 'So do people, if a ward fails. Hold the lamp.')] }),
        say('vell', 'People first, rules second. That isn\'t how the book puts it. But the Synod exists so no village has to bury what a hedge-mage couldn\'t hold. If I forget that, I\'m a clerk with chalk.'),
        T({ label: 'You won\'t forget.', then: [say('vell', 'I might. That\'s why I tell the novices. So someone will remind me.')] },
          { label: 'Does the Archon agree?', then: [say('vell', 'The Archon agrees with the weather. I\'ve stopped asking.')] },
          { label: 'Rules keep people alive too.', then: [say('vell', 'Some of them. I keep the ones that do.')] }),
        say('vell', 'There. Fine now. Go and eat something.')],
      [nar('Vell sits on the steps outside the Ward-Hall, chalk to her elbows, watching the novices go home.'),
        say('vell', 'I walked into a village once, after a wild spell. I don\'t describe it. I draw circles instead.'),
        T({ label: 'You don\'t have to describe it.', then: [say('vell', 'Thank you. Most people ask.')] },
          { label: 'Was it a hedge-mage?', then: [say('vell', 'A boy. He didn\'t know. Nobody had written him down.')] },
          { label: 'Then you understand why we take them.', then: [say('vell', 'I understand why we find them. Taking them is something else.')] }),
        say('vell', 'Some of the ones we register go below, and I never see them again. I tell myself they are warded somewhere quiet. I have stopped checking whether that is true.'),
        T({ label: 'It isn\'t your fault, Warden.', then: [say('vell', 'No. But it\'s my chalk.')] },
          { label: 'Why stop checking?', then: [say('vell', 'Because once you know, you have to do something. I\'m not brave enough yet.')] },
          { label: 'Some of them are dangerous.', then: [say('vell', 'Some. Not the boy. Not most.')] }),
        say('vell', 'Forget I said that. Or don\'t. I\'ll know which, from your face.')],
      [nar('Vell hands you a stick of chalk, new, wrapped in paper.'),
        say('vell', 'You\'re past needing me. Take it anyway. Everyone should carry one.'),
        T({ label: 'I\'ll keep it close.', then: [say('vell', 'Use it. Chalk is for using.')] },
          { label: 'What will you do, when the war comes here?', then: [say('vell', 'Send every warden to the villages and hold the Keep with novices. They won\'t let me.')] },
          { label: 'I\'m past chalk, I think.', then: [say('vell', 'Nobody is past chalk. Only past caring about it.')] }),
        say('vell', 'Whatever the Synod asks of you up there, remember the village. Not mine. Any of them. That\'s the whole job.'),
        T({ label: 'I\'ll remember, Cassia.', then: [say('vell', 'Nobody\'s called me that in years. Go on.')] },
          { label: 'And if the Synod asks me to forget?', then: [say('vell', 'Then you\'ll know you\'re high enough to matter. Say no.')] },
          { label: 'Villages are small. The Synod is the realm.', then: [say('vell', 'The realm is villages. Look at a map.')] })]
    ],
    ilvane: [
      [nar('Archon Ilvane stands in the middle of the Ward-Hall, looking up at nothing.'),
        say('ilvane', 'Do you hear it? No. Good. Most people never do.'),
        T({ label: 'Are you all right, Archon?', then: [say('ilvane', 'Quite. Thank you for asking. People rarely ask Archons.')] },
          { label: 'Hear what?', then: [say('ilvane', 'The weather. It is very loud tonight.')] },
          hush([say('ilvane', 'You listen well. That will help, later.')])),
        say('ilvane', 'I was a novice who could not stop asking where the ward stones came from. Then I stopped asking. I find the weather easier to talk about.'),
        T({ label: 'You can ask me anything. I won\'t stop you.', then: [say('ilvane', 'Generous. Also dangerous. Both at once is rare.')] },
          { label: 'Why did you stop asking?', then: [say('ilvane', 'Someone told me. Once you know, the question is not interesting any more. Only the answer.')] },
          { label: 'Questions are dangerous here.', then: [say('ilvane', 'Answers are worse. Questions only keep you awake.')] }),
        say('ilvane', 'Goodnight. Bring a cloak next time. It looks like rain.')],
      [nar('Ilvane sits with a pot of tea and two cups. She pours yours before you sit down.'),
        say('ilvane', 'Stewardship. That is my word for it. If dangerous knowledge has to be held, better it is held by those who understand it.'),
        say('ilvane', 'I don\'t think it is right. I think it is the least wrong. I have built my life on the least wrong. It is not a comfortable chair.'),
        T({ label: 'It\'s an honest thing to admit.', then: [say('ilvane', 'Honesty is cheap at this hour. Ask me at noon.')] },
          { label: 'Who decides what\'s dangerous?', then: [say('ilvane', 'Whoever is holding it. That is the flaw. I know it is the flaw.')] },
          { label: 'The least wrong is still wrong.', then: [say('ilvane', 'Yes. Name me a right I could choose instead. I will wait.')] }),
        say('ilvane', 'Do you know why I talk about the weather?'),
        T({ label: 'Because it\'s safe?', then: [say('ilvane', 'Because everyone can agree on it. They agree on nothing else in this realm.')] },
          { label: 'Is it a code?', then: [say('ilvane', 'Sometimes. Not tonight.')] },
          { label: 'Because you\'re hiding something.', then: [say('ilvane', 'Everyone in this building is hiding something. I talk about the weather so they don\'t have to.')] })],
      [nar('Ilvane meets you on the stair that goes down, where the cathedral floor is always warm.'),
        say('ilvane', 'Someone must be able to say it is kept, and mean it. I have decided I can bear to be that person. I have not decided whether I should.'),
        T({ label: 'You don\'t have to carry it alone.', then: [say('ilvane', 'Everyone says that, until it is their turn.')] },
          { label: 'And if you decide you shouldn\'t?', then: [say('ilvane', 'Then someone else carries it. I would like to choose who. I may not get to.')] },
          { label: 'Then let someone else bear it.', then: [say('ilvane', 'Who? Name them.'), nar('She waits. You see the difficulty.')] }),
        say('ilvane', 'A war is a long hard rain. I plan for the day after. Plan with me, if you like. It is lonelier than it looks.'),
        T({ label: 'I\'d like that.', then: [say('ilvane', 'Good. Bring a cloak.')] },
          { label: 'What does the day after look like?', then: [say('ilvane', 'Dry, I hope. And quiet, below.')] },
          { label: 'I plan for myself.', then: [say('ilvane', 'So did I, once. It did not last.')] })]
    ],
    rook: [
      [nar('Sergeant Rook is counting arrows by the fire, under her breath.'),
        say('rook', 'Ninety-one. Sit. You\'ll throw my bloody count. Ninety-two.'),
        T({ label: 'Can I count with you?', then: [say('rook', 'You can count the loaves. Nobody ever wants the damn loaves.')] },
          { label: 'Why do you count everything?', then: [say('rook', 'Counted spears at Marrow Ford, before and after. The after was a lot shorter. Been counting everything since.')] },
          { label: 'Counting won\'t stop anyone dying.', then: [say('rook', 'No. But it tells you who to go back for, and that\'s worth somethin\'.')] }),
        say('rook', 'No one left in the field. That\'s the Banner. Not a rider, not a village. We was left once. Never again.'),
        T({ label: 'Then I\'ll never leave anyone.', then: [say('rook', 'Don\'t promise. Do it. Promises is what got us left.')] },
          { label: 'Even when it costs the whole Banner?', then: [say('rook', 'Especially then. Otherwise it\'s just a nice bloody saying.')] },
          { label: 'Sometimes you have to leave people.', then: [say('rook', 'Sometimes. Then you go back for \'em. That part ain\'t optional.')] }),
        say('rook', 'Ninety-three. Go and eat somethin\'. You\'re thin. I\'ve counted.')],
      [nar('Rook is mending a saddle by lantern-light, badly. She doesn\'t stop.'),
        say('rook', 'A promise was made at Marrow Ford, by men who ain\'t here to keep it. I\'m keeping it for \'em. If I go, it dies with me.'),
        T({ label: 'It won\'t die. Not while I\'m here.', then: [say('rook', 'That\'s what they said too. Then it was just me.')] },
          { label: 'Who made the promise?', then: [say('rook', 'The Crown. And then the Crown went home to its supper.')] },
          { label: 'Dead men\'s promises aren\'t worth much.', then: [say('rook', 'They\'re worth exactly what we pay for \'em. We pay a hell of a lot.')] }),
        say('rook', 'I want the villages behind the Banner, not in front of it. A war that costs a village is a war we\'ve already bloody lost.'),
        T({ label: 'Then we keep them behind us.', then: [say('rook', 'Good. Mind the ones that don\'t want to be.')] },
          { label: 'And if a village sides with the Crown?', then: [say('rook', 'Then it\'s still a village. We don\'t burn villages. We ain\'t Osric.')] },
          { label: 'Villages are cover. Use them.', then: [say('rook', 'Say that again and you\'ll be counting loaves till spring.')] })],
      [nar('Rook has stopped counting. She is watching Old Standard across the fire.'),
        say('rook', 'He\'s tired. Won\'t say so, stubborn old goat. I\'ve counted the times he told the story this month. It\'s gone down.'),
        T({ label: 'He has you. That counts for a lot.', then: [say('rook', 'Counts for one. I\'d like more.')] },
          { label: 'What happens to the Banner when he\'s gone?', then: [say('rook', 'We find out if the story was his or ours.')] },
          { label: 'Everyone gets old.', then: [say('rook', 'Not everyone. Most of Marrow Ford never got the chance.')] }),
        say('rook', 'If it comes to it, I\'ll need somebody who can count. And who won\'t leave.'),
        T({ label: 'You have me, Rook.', then: [say('rook', 'I know. I counted.')] },
          { label: 'Are you asking me to lead?', then: [say('rook', 'I\'m asking you to be there. Leading\'s his problem, till it\'s ours.')] },
          { label: 'I\'ll think about it.', then: [say('rook', 'Think quick. Fires go out.')] })]
    ],
    old_standard: [
      [nar('Old Standard sits alone on his stump after the others have gone to sleep. The fire is low.'),
        say('old_standard', 'Sit. You\'ve heard the story. Everybody has. Want to hear the bits I leave out?'),
        T({ label: 'Only if you want to tell them.', then: [say('old_standard', 'I don\'t. That\'s why I ought to.')] },
          { label: 'Yes. All of it.', then: [say('old_standard', 'All of it? Nobody remembers all of it. Not even me, gods help me.')] },
          { label: 'Stories are for children.', then: [say('old_standard', 'Then the Banner\'s a camp of children with swords. Sit down anyway.')] }),
        say('old_standard', 'I\'ve been the storyteller since before the Banner had a name. I tell it and they borrow it, and somewhere along the road I went and forgot what\'s in the middle.'),
        T({ label: 'Maybe the middle doesn\'t matter.', then: [say('old_standard', 'It matters to the ones who were in it.')] },
          { label: 'Is the story true?', then: [say('old_standard', 'True enough to march on. The officers know it\'s harder than that. I let \'em.')] },
          { label: 'Then you\'ve been lying to them.', then: [say('old_standard', 'I\'ve been carrying them. Sometimes that looks the same.')] }),
        say('old_standard', 'Get some sleep. I\'ll keep the fire.')],
      [nar('Old Standard is whittling something that is not going to be anything.'),
        say('old_standard', 'Know why I tell it quiet? A war\'s the loudest part of any story. The riders don\'t need it louder.'),
        T({ label: 'They listen better when it\'s quiet.', then: [say('old_standard', 'Aye. So do I.')] },
          { label: 'What would happen if you told it loud?', then: [say('old_standard', 'They\'d ride off and get themselves killed being heroes. I\'ve seen it. Once was bloody plenty.')] },
          { label: 'Loud stories win wars.', then: [say('old_standard', 'And lose sons. Ask any mother at the Rest.')] }),
        say('old_standard', 'If I stop telling it, it turns into a thing nobody can put right. That scares me worse than any Crown army ever did.'),
        T({ label: 'Then tell it to me. I\'ll remember.', then: [say('old_standard', 'Aye. Maybe I will. Not tonight.')] },
          { label: 'Who will tell it after you?', then: [say('old_standard', 'Someone who wasn\'t there. That\'s what worries me.')] },
          { label: 'Let it change. Stories do.', then: [say('old_standard', 'Stories do. Promises shouldn\'t.')] })],
      [nar('Old Standard is looking at the old banner on its branch, the way you look at a sleeping dog.'),
        say('old_standard', 'Eighteen years. I kept \'em out of the field eighteen years, with nothing but a story and a stew-pot.'),
        T({ label: 'You kept them alive, old man.', then: [say('old_standard', 'I kept them together. Alive was luck.')] },
          { label: 'And what do you want, at the end of it?', then: [say('old_standard', 'A field where nobody\'s left. Just once. Then I\'ll stop talking.')] },
          { label: 'Eighteen years of stew isn\'t a kingdom.', then: [say('old_standard', 'No. It\'s better. Nobody\'s ever starved at my fire.')] }),
        say('old_standard', 'When I\'m done, somebody\'s got to carry that cloth. I\'ve been watching who looks at it.'),
        T({ label: 'I\'d be honoured.', then: [say('old_standard', 'Don\'t be honoured. Be stubborn. It\'s heavier than it looks.')] },
          { label: 'Have you chosen?', then: [say('old_standard', 'I\'ve chosen who I\'m watching. Choosing comes later.')] },
          { label: 'It\'s only cloth.', then: [say('old_standard', 'To you. Not to them. Watch their faces when the wind takes it.')] })]
    ],
    teodor: [
      [nar('Brother Teodor is oiling the hinges of the Priory door. They do not need it.'),
        say('teodor', 'A door that squeaks makes people hesitate. Nobody should hesitate here.'),
        T({ label: 'That\'s a kind thing to think of.', then: [say('teodor', 'It is a small thing. Small things are most of it.')] },
          { label: 'Were you always this careful?', then: [say('teodor', 'No. I was a soldier once. Careless with doors, and with everything else.')] },
          { label: 'It\'s just a door.', then: [say('teodor', 'So is a gate. Ask anyone who has been shut out of one.')] }),
        say('teodor', 'I did harm for a lord once, because it was an order. Here, nobody orders me. I open the door because it has to be opened by someone who won\'t ever close it.'),
        T({ label: 'You\'ve more than made up for it.', then: [say('teodor', 'There is no making up. There is only the next door.')] },
          { label: 'What was the order?', then: [say('teodor', 'Ask me when you are older. Or when I am.')] },
          { label: 'Orders are orders.', then: [say('teodor', 'That is what I said, then. I don\'t say it now.')] }),
        say('teodor', 'Supper is at sundown. Nobody asks where you have been.')],
      [nar('Teodor is carrying blankets to the barn, where the newest arrivals sleep.'),
        say('teodor', 'A war brings the frightened. I take them in. I don\'t pick.'),
        T({ label: 'Let me carry some.', then: [nar('He hands you half.'), say('teodor', 'Mind the step. Everyone trips on it.')] },
          { label: 'Even the ones who did harm?', then: [say('teodor', 'Especially them. They need a door most. I should know.')] },
          { label: 'Not picking is how you get robbed.', then: [say('teodor', 'Then we are robbed. Blankets are cheaper than walls.')] }),
        say('teodor', 'If the Watch is ever told to pick a side, I will refuse. I want you to know that now, so it does not surprise you later.'),
        T({ label: 'It won\'t surprise me.', then: [say('teodor', 'Good. Surprises are hard on a man my age.')] },
          { label: 'And if Mother Agathe picks one?', then: [say('teodor', 'Then I will argue. Then I will do what she says. Then I will argue again.')] },
          { label: 'Refusing is a side too.', then: [say('teodor', 'Aye. It is the only one I will take.')] })],
      [nar('Teodor sits on the Priory step at dusk, the door open behind him, as it always is.'),
        say('teodor', 'You are trusted here now. Fully. Do you know what that means?'),
        T({ label: 'That I can help more.', then: [say('teodor', 'That you can be asked more. It is not always kinder.')] },
          { label: 'Tell me.', then: [say('teodor', 'It means that if the door fails, you are one of the ones we hope will stand in it.')] },
          { label: 'That I can come and go as I like.', then: [say('teodor', 'You always could. That is the point of the door.')] }),
        say('teodor', 'People come here to be safe, not to be right. If we ever ask whose side they are on, we are a garrison. Don\'t let us become a garrison.'),
        T({ label: 'I won\'t, Brother.', then: [say('teodor', 'Thank you. I will hold you to it, gently.')] },
          { label: 'Even if a garrison would save the Priory?', then: [say('teodor', 'Then the Priory is not worth saving. The door is.')] },
          { label: 'I can\'t promise that.', then: [say('teodor', 'Honest. I will take honest over a promise.')] })]
    ],
    agathe: [
      [nar('Mother Agathe is mending, as she always is. She does not look up.'),
        say('agathe', 'Sit. Don\'t speak until I finish.'), nar('She finishes the seam. It takes a long time.'),
        say('agathe', 'I\'ve buried more people than the plague. I don\'t speak of the graves. I\'m telling you so you won\'t ask.'),
        T({ label: 'I won\'t ask, Mother.', then: [say('agathe', 'Good. Then I may tell you one day.')] },
          { label: 'Why tell me at all?', then: [say('agathe', 'Because you would have asked. Everyone does, in the end.')] },
          hush([say('agathe', 'Good. You learn fast.')])),
        say('agathe', 'Someone has to know what\'s under the floor. I do. I stay so nobody finds it by accident.'),
        T({ label: 'That\'s a lot to carry alone.', then: [say('agathe', 'I don\'t carry it. I sit on it. A different thing.')] },
          { label: 'What is under the floor?', then: [say('agathe', 'Floor. Then more floor. Then things that are mine to know.')] },
          { label: 'Secrets get found eventually.', then: [say('agathe', 'Not by accident. That is all I promise.')] })],
      [nar('Agathe is writing in a ledger with no title on its spine.'),
        say('agathe', 'A war brings more graves. I keep the ledger. I always have.'),
        T({ label: 'May I help you write?', then: [say('agathe', 'No. But you may sit while I do. That helps, oddly.')] },
          { label: 'Whose names are in it?', then: [say('agathe', 'People the world forgot. Somebody has to remember them on purpose.')] },
          { label: 'Ledgers can be stolen.', then: [say('agathe', 'Not this one. Nobody knows it is a ledger.')] }),
        say('agathe', 'The Synod writes names down so it can find people. I write them down so nobody can. Same ink. Different reason.'),
        T({ label: 'Yours is the better reason.', then: [say('agathe', 'Mine is the older one.')] },
          { label: 'Does the Synod know you do this?', then: [say('agathe', 'They suspect. Suspecting is all they will get.')] },
          { label: 'Both of you are keeping lists.', then: [say('agathe', 'Yes. The difference is who reads them.')] })],
      [nar('For the first time, Agathe looks up when you come in.'),
        say('agathe', 'You\'re still here. Most who hear what I\'ve told you find somewhere else to be.'),
        T({ label: 'This is where I want to be.', then: [say('agathe', 'Then you are a fool. The good kind. Sit.')] },
          { label: 'Is there more you haven\'t told me?', then: [say('agathe', 'Always. Ask me again when I am dying.')] },
          { label: 'I haven\'t decided yet.', then: [say('agathe', 'Honest. Decide slowly. Doors close fast.')] }),
        say('agathe', 'The graves are shut. Sanctuary is safe as long as nobody knows what it hides. When I\'m gone, someone has to keep it shut.'),
        T({ label: 'I\'ll keep it shut, Mother.', then: [say('agathe', 'Don\'t promise. Just do it, when the time comes.')] },
          { label: 'Why me?', then: [say('agathe', 'Because you never asked what is in them. That is all it takes.')] },
          { label: 'Someone else would do it better.', then: [say('agathe', 'Perhaps. They are not sitting there. You are.')] })]
    ]
  };

  // ---- the scenes ----
  const SPEAK = id => (C.SPEAKERS[id] || {}), title = id => SPEAK(id).title || SPEAK(id).full || id;
  Object.entries(TALKS).forEach(([who, list]) => { const P = PLACE[who];
    list.forEach((body, i) => {
      C.SCENES['hall_' + who + '_' + (i + 1)] = { map: P.map, place: P.place, time: P.time, hall: who,
        cast: () => [{ party: 0, at: P.party[0] }, { party: 1, at: P.party[1] }, { party: 2, at: P.party[2] }, { id: who, name: title(who), primary: P.cls, team: 'E', at: P.at, face: 'down' }],   // read when played: the speakers load after this file
        steps: [{ face: 'p0', to: who }, { face: 'p1', to: who }, { face: 'p2', to: who }, { face: who, to: 'p0' }].concat(body) };
    });
  });

  // ---- when a talk is offered ----
  const S = () => window.GAME_SAVE;
  function standing(st, f) { // as the hall reads it (faction_life.js): a sworn rank, or the Hearthwatch's goodwill
    const s = S(); if (!s) return 0;
    if (f === 'hearthwatch') { const t = s.goodwillTier(st).id, v = s.getGoodwill ? s.getGoodwill(st) : 0; return t === 'trusted' ? (v >= 80 ? 4 : 3) : t === 'kindly' ? 2 : 1; }
    if (s.sworn(st) !== f) return 0; const r = s.getRank(st, f); return r && !r.dormant ? r.rank : 0;
  }
  const heard = st => st.world.hallTalk || {};
  const baseRank = room => ((C.LIFE && C.LIFE.ROOMS.find(r => r.id === room)) || { rank: 1 }).rank;
  C.HALL_TALKS = { PLACE, GAP, count: who => (TALKS[who] || []).length };
  // the next talk with whoever is in this room of this hall today, or null: { id, who, n, label }
  C.hallTalkNext = function (st, placeId, room) {
    if (!st || !st.world || !C.lifeHall) return null;
    const hall = C.lifeHall(st, placeId), r = hall && hall.find(x => x.id === room); if (!r || !r.open || r.away || !r.who) return null;
    const f = C.ownerOf(st, placeId), day = st.world.day || 0, H = heard(st);
    for (const [who, P] of Object.entries(PLACE)) {
      if (P.f !== f || P.room !== room || !r.who.includes(P.match)) continue;
      const ranks = P.ranks || [0, 1, 2].map(k => Math.min(4, baseRank(room) + k)), have = standing(st, f);
      for (let n = 1; n <= TALKS[who].length; n++) {
        const id = 'hall_' + who + '_' + n; if (H[id] !== undefined) continue;
        const prev = H['hall_' + who + '_' + (n - 1)];
        if (have < ranks[n - 1] || (n > 1 && (prev === undefined || day - prev < GAP))) return null;
        return { id, who, n, label: 'Sit down with ' + (SPEAK(who).short || title(who)) };
      }
    }
    return null;
  };
  C.hallTalkDone = function (st, id) { if (!C.SCENES[id] || !C.SCENES[id].hall) return false; (st.world.hallTalk || (st.world.hallTalk = {}))[id] = st.world.day || 0; return true; };   // day 0 is a real day here: read with !== undefined
  // the title card names the faction whose hall it is
  const sf = C.sceneFaction; if (sf) C.sceneFaction = function (st, id) { const sc = C.SCENES[id], P = sc && sc.hall && PLACE[sc.hall], F = P && window.GAME_DATA && window.GAME_DATA.factions[P.f]; return F ? { text: F.name, color: F.color } : sf.apply(this, arguments); };
  C.hallTalksHeard = (st, who) => Object.keys(heard(st)).filter(k => k.startsWith('hall_' + who + '_')).length;
})();
