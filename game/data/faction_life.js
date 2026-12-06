/* Faction life, Phase A: greetings by rank and the living hall (design/faction_life.md). Needs relations.js (C.relAtWar), attacks.js
   (C.attackOn, C.newlyTaken), unification.js (C.union) and gamestate.js (S.sworn, S.getRank, S.goodwillTier).
   - Greetings: arriving at a place your faction holds shows one line on the place sheet. Chosen by rank (low 1-2, high 3-4) and place
     class (hall, town, village, camp); special lines come first (a siege, just retaken, just promoted, a war on). Rival ground gets a cold
     line. The Hearthwatch uses goodwill tiers. The realm has its own set. Lines never repeat until a set is used up. One line a day per place.
   - The hall: at a faction's capital (and the Priory) the sheet lists rooms with people: common room and stores (rank 1), mentor's room
     (2), war table (3), inner room (4). The Hearthwatch opens its rooms by goodwill. A person can be away. Their lines follow the world:
     a war, a place lost. After the union the realm's hall uses the winning flavour's people.
   Not in this phase: the stores' rank issue, absorbed factions' people in the realm's hall, the faction asking you (phase B).
   State: st.world.life { said: { set: [used] }, last: { id, day, text, kind }, rank: { f, rank }, rooms: { 'id|room': { day, text } } }, made on first use. */
(function () {
  function go() {
    const C = window.GAME_CAMPAIGN, S = window.GAME_SAVE, D = window.GAME_DATA;
    if (!C || !S || !D || !C.relAtWar || !C.attackOn || !C.newlyTaken || !C.union || !C.factionOwner || !S.goodwillTier || !C.NODES) return false;
    if (C.LIFE) return true;

    // ---- the people (name, desc, then lines: base, war, loss) ----
    const P = {
      crown: {
        common: { name: 'Wat Corley', desc: 'a herald\'s apprentice with a voice too big for the room',
          base: ['Wat is practising a proclamation to an empty bench. "Does it sound like the Crown means it? It should sound like that."', 'Wat reads you the Council\'s latest notice, twice, then asks if the second time was better.'],
          war: ['"They ask me to read the muster lists out loud now," Wat says. "I keep the names slow. Somebody should."'] },
        stores: { name: 'Odo Brandle', desc: 'the quartermaster, a stooped man with a tally-stick behind each ear',
          base: ['Odo counts spears without looking up. "Crown issue goes to Crown hands. Sign here, and bring it back dented, not lost."', '"Rank buys you the better shelf," Odo says. "Not the better excuse."'],
          war: ['"Everything on that wall is spoken for," Odo says. "If you need something, ask early and ask politely."'] },
        mentor: { name: 'Captain Harte', desc: 'drill-master of Crown Keep, thirty years a soldier',
          base: ['"The road and the law," Harte says. "Keep both open and the rest sorts itself. What do you need?"', 'Harte stands at the window. "A good sword holds the line. A better one knows which line."'],
          war: ['"We are at war and I did not choose it," Harte says. "Keep the roads open for the carts. Soldiers eat what carts carry."'],
          loss: ['"We lost ground," Harte says, flat. "Name the place, the date, and who stood there. Then we start getting it back."'] },
        table: { name: 'Lady Idony Calloway', desc: 'a lord\'s daughter who runs the Crown\'s purse and its patience',
          base: ['"The lords must be content," Calloway says, tapping a map. "A contented lord keeps his levy. It is not complicated."', '"Harte wants the road open for everyone," Calloway says. "I want it open for the people who pay for it. We both want a road."'],
          war: ['"A war costs more than it takes," Calloway says. "But a lord who is asked to bleed will ask what he is bleeding for."'],
          loss: ['"Do not tell the lords we lost it," Calloway says. "Tell them we are recovering it. Say it until it is true."'] },
        inner: { name: 'Lord Marshal Voss', desc: 'who speaks for the Lords, tired and upright',
          base: ['Voss does not rise, but his eyes follow you across the room. "Another year of oaths held," he says. "Be grateful for each."', '"I left good men at Marrow Ford," Voss says. "I have tried to make each year since worth them."'],
          war: ['"I have given the order before," Voss says quietly. "It does not get lighter."'],
          loss: ['"A lost place is a lost promise," Voss says. "We will keep our word to the people who still stand there."'] }
      },
      syndicate: {
        common: { name: 'Tobin Reed', desc: 'a runner with ink-stained cuffs and a father in Debtors\' Tower',
          base: ['Tobin hands you a note and takes it back. "Wrong one. Sorry. Everything here is a little bit someone\'s."', '"Don\'t sit on the left bench," Tobin whispers. "That\'s where the Factors argue. You\'ll be asked to testify."'],
          war: ['"Money moves faster in a war," Tobin says. "So do debts. I run both."'] },
        stores: { name: 'Peg Allard', desc: 'the stores clerk, who prices everything twice',
          base: ['Peg counts coins into three piles. "The Syndicate is generous to the people who know the rate. You\'ll learn it."', '"Rank is credit," Peg says. "Spend it on the right shelf."'],
          war: ['"Prices are up," Peg says. "Not our fault. We just decline to hide it."'] },
        mentor: { name: 'Agent Hester Marsh', desc: 'a quiet, exact woman who writes everything down',
          base: ['Marsh does not look up. "Sit. I am finishing a column." She finishes it, and writes your name beneath.', '"A debt that can be paid," Marsh says, "is a friendship. One that cannot is a prison. I prefer the first kind."'],
          war: ['"There are always losses in a war," Marsh says. "I write each one down. Someone should see all the columns."'],
          loss: ['"We lost an account," Marsh says. "Two, in fact. I am arranging terms."'],
          swap: { rank: 4, name: 'Dov Quill', desc: 'a thin clerk who remembers every face like a debt',
            base: ['Dov looks up from a small book. "Partner! Do sit. I have made a list. It is very short. It is only everyone."', '"Everyone owes," Dov says cheerfully. "The only question is who is allowed to know."'],
            war: ['"A war is a very large invoice," Dov says. "I am simply trying to find out who is billed."'],
            loss: ['"We have lost a branch," Dov says, still smiling. "I am preparing the paperwork. Several names will appear."'] } },
        table: { name: 'Factor Lucan Brask', desc: 'a smiling man who takes the long view of everyone else\'s mistakes',
          base: ['"Debts that cannot be paid never leave," Brask says, polishing a ring. "That is not cruelty. That is permanence."', '"Marsh will tell you to forgive," Brask says. "She is very good at it. Ask her what it earned."'],
          war: ['"A war is a market," Brask says. "The only fools are the ones who think they are buying."'],
          loss: ['"We lost a place," Brask says softly. "Someone will owe for that. It is only a question of who."'] },
        inner: { name: 'Crane', desc: 'who signs for the Syndicate, polished and patient',
          base: ['Crane does not offer you a chair. "You are useful," he says. "I mean that as the warmest thing I say to anyone."', '"Trade first," Crane says. "Everything else is weather."'],
          war: ['"I dislike wars," Crane says. "They make unreliable customers of everyone."'],
          loss: ['"I have been lost before," Crane says. "I find it is cheapest to be calm."'] }
      },
      synod: {
        common: { name: 'Brother Aldo', desc: 'a novice scribe with neat hands and a quick mind',
          base: ['Aldo is copying a list in a hand so even it looks printed. "Every name here is somebody. I try to remember that."', '"Ask me anything about the archive," Aldo says. "Except what is in the locked cases. I have not been told yet."'],
          war: ['"The war has doubled my copying," Aldo says. "Names, dates, who is owed a prayer. It does not stop."'] },
        stores: { name: 'Wystan Orrell', desc: 'the almoner, who weighs chalk and charity with the same hand',
          base: ['Wystan weighs a bag of chalk. "The Synod gives what it can spare. It spares more to those who ask less loudly."', '"Wards need chalk," Wystan says. "Chalk needs a hand to draw. Both are issued with rank."'],
          war: ['"Everything is going out," Wystan says. "Chalk, bandages, bread. I have never seen it come back so thin."'] },
        mentor: { name: 'Warden Vell', desc: 'tired, kind, practical, chalk in every pocket',
          base: ['Vell dusts chalk off her sleeve. "Sit, sit. Someone has to. Tell me which village has stopped sending word."', '"We protect people first," Vell says. "The rules come second. I\'m aware that isn\'t how it is written."'],
          war: ['"A war pulls wardens off their posts," Vell says. "Villages notice first. I would send you to the one that has not complained."'],
          loss: ['"We lost a ward," Vell says. "Not to wizards. To neglect. I would like that written down, even if it is only by me."'] },
        table: { name: 'Examiner Hesketh', desc: 'a precise man with a list for every kind of risk',
          base: ['"The list is longer than it was," Hesketh says. "It is long because the danger is long. That is not an accusation."', '"Warden Vell loves the village," Hesketh says. "I love what keeps the village alive. We argue about the order."'],
          war: ['"In wartime my lists are never questioned," Hesketh says. "I find that restful."'],
          loss: ['"We lost a chantry," Hesketh says. "I had it on the list. Nobody had read the list."'] },
        inner: { name: 'Archon Ilvane', desc: 'the Synod\'s head, calm and fond of talking about the weather',
          base: ['Ilvane looks at the window. "It will rain by evening. It always does when something needs to be buried." She smiles. "A figure of speech."', '"The Ward is kept," Ilvane says. "I say it to you so that you will know it is said."'],
          war: ['"There is a war," Ilvane says, "and it will make a great many lists. We will survive the lists."'],
          loss: ['"We have lost ground," Ilvane says. "The weather did not turn. That is how I know it was not an accident."'] }
      },
      broken_banner: {
        common: { name: 'Kit Ashby', desc: 'a young deserter who joined the Banner last spring, quick with a bow',
          base: ['Kit is sharpening an arrowhead. "Does the Crown still hang deserters? I like to know the answer before I sleep."', '"Rook says I\'m getting better," Kit says. "Rook says that about the weather too."'],
          war: ['"If there\'s fighting, I\'m in it," Kit says, a little too quickly. "I just want it to mean something."'] },
        stores: { name: 'Osla Rushe', desc: 'the camp\'s keeper of stores, who knows every man\'s boots',
          base: ['Tilda hands over a bundle. "Banner issue. Not pretty, not new, but it was somebody\'s and it held."', '"Rank means you eat first," Tilda says. "I say that quietly. Rook doesn\'t like it said."'],
          war: ['"We\'re stretched," Tilda says. "I\'ve seen worse. Not often. Not recently."'] },
        mentor: { name: 'Sergeant Rook', desc: 'a gruff man who counts everything and hides a soft centre',
          base: ['Rook counts the spears twice. "Eleven. Should be twelve. Don\'t tell me where the twelfth went. Tell me where you\'re going."', '"Feed the villages," Rook says. "They\'ll feed you back. It\'s the oldest arithmetic."'],
          war: ['"We fight when we have to," Rook says. "And I count the cost before the others do. Somebody should."'],
          loss: ['"We lost a camp," Rook says. "Eight people. I\'d like the names done properly."'] },
        table: { name: 'Captain Corvin Greaves', desc: 'a hard captain who feeds his riders first',
          base: ['"Peace feeds farmers," Greaves says. "War feeds riders. I know which of us is hungry."', '"Rook is a good man," Greaves says. "He thinks it matters that we are liked. I think it matters that we are fed."'],
          war: ['"Finally," Greaves says. "The riders have been waiting for this."'],
          loss: ['"We lost a place," Greaves says, quiet. "I will ride out. Someone will remember."'] },
        inner: { name: 'Old Standard', desc: 'the Banner\'s storyteller, whose lie holds the camp together',
          base: ['Old Standard is telling a story to no one in particular. "...and then they tore the banner, but the banner didn\'t care. You like that part, don\'t you?"', '"Sit," Old Standard says. "Everyone in the Banner has a story. Mine is just the one they all borrow."'],
          war: ['"A war is just a longer story," Old Standard says. "I\'d like to know how it ends."'],
          loss: ['"We lost a place," Old Standard says gently. "Put it in the story. The story forgives."'] }
      },
      hearthwatch: {
        common: { name: 'Ebba Hallam', desc: 'a lay sister who keeps the lamp trimmed and the bread warm',
          base: ['Ebba pushes a bowl toward you. "Eat first. Talk after. Nobody here has ever turned someone away for being hungry."', '"The lamp stays lit," Ebba says. "That\'s the whole rule, really. The rest is detail."'],
          war: ['"More come in every week," Ebba says. "We find them beds. We don\'t ask whose side they\'re on."'] },
        stores: { name: 'Brother Anselm Tuck', desc: 'the Priory\'s steward, mending a blanket',
          base: ['Anselm bites off a thread. "We do not give out arms. We give out blankets. People can fight on their own time."', '"Whatever you carry out of here is borrowed," Anselm says. "Bring it back, or pass it on."'],
          war: ['"The cupboard is bare," Anselm says. "We\'ll find something. We always do."'] },
        mentor: { name: 'Brother Teodor', desc: 'an ex-soldier of few words who opens the door himself',
          base: ['Teodor nods at the chair. "Open doors. No sides. That is all I ask."', '"People come here to be safe," Teodor says. "Not to be right."'],
          war: ['"They will ask us to choose," Teodor says. "Sit with me while I think about it."'],
          loss: ['"We lost a house," Teodor says. "The door was open when it fell. I still prefer that."'] },
        table: { name: 'Sister Merrit Thale', desc: 'a sharp-eyed sister who wants the Priory to pick a side',
          base: ['"Pick a side before one picks us," Merrit says. "Teodor thinks we can stand outside it all. I think there is no outside."', '"I\'ve seen what happens to the neutral," Merrit says. "They are fed to whoever is hungrier."'],
          war: ['"A war tests everything," Merrit says. "We should have decided by now."'],
          loss: ['"Another house gone," Merrit says. "We kept the door open, and they walked through it."'] },
        inner: { name: 'Mother Agathe', desc: 'the Priory\'s head, terse, who never looks up',
          base: ['Agathe does not look up from her ledger. "You are here. Good. Sit. Do not speak until I finish."', '"The graves are shut," Agathe says, writing. "That is all you need to know, and all you will."'],
          war: ['"Take those who come," Agathe says. "Ask nothing. I will answer for it."'],
          loss: ['"We lost a house," Agathe says. "I remember every person who slept in it."'] }
      }
    };
    // ---- greetings: each is a whole sentence of narration or speech ----
    const G = {
      crown: {
        hall: { low: ['A gate sergeant looks over your badge. "Sworn Sword. Mind the mud, wipe your boots, and the Captain will see you when he sees you."', 'The hall smells of wax and wet wool. A herald\'s apprentice nods you in without looking up from his scroll.'],
          high: ['The gate guards straighten as you pass. One mutters, "That\'s a banneret," to the other, loud enough to be heard.', 'A steward takes your cloak before you ask. "The Lord Steward has been told you are here," he says.'] },
        town: { low: ['A watchman at the town gate checks your badge and nods. "Crown road is clear to the next post. Don\'t make me wrong."', 'Children play at being knights in the square. One salutes you, badly.'],
          high: ['The reeve takes his cap off. "Whatever the Crown needs from us, ser, you only have to say."', 'Shopkeepers lower their voices as you pass. Someone whispers your name and rank.'] },
        village: ['A farmer leans on his fence. "Crown\'s people, are you? Good. Tell them the levy is in."', 'The village elder offers a stool by the well. "We keep the Crown\'s peace. Mostly because we have to."'],
        camp: ['A sentry on a low wall lifts a hand. "Crown post. We\'re short on everything but opinions."', 'A tired soldier looks up from a pot. "You\'re ours? Good. Sit. There\'s not much."'],
        promoted: ['The sergeant at the door has heard. "Congratulations," he says, and means it more than he wants to show.', 'Someone has already sewn your new rank onto your cloak. "A courtesy," the steward says.'],
        war: ['The garrison is working in silence. A sergeant says, "Whatever you came for, make it quick. We\'ve a war to keep."', 'Extra pickets have been posted. A guard says, "Official business only. You\'re official. Go in."'],
        siege: ['Everything is in motion. "They\'re coming," a runner shouts at no one. "They\'re coming, they\'re coming."'],
        retaken: ['The Crown banner is new and slightly crooked. "We got it back," a soldier says. "Don\'t ask how. Someone\'s mum is still crying."'] },
      syndicate: {
        hall: { low: ['A clerk behind a low counter says, "Name? Account? No? Then you\'re an opportunity. Sit."', 'The hall hums with muttering and pen-scratch. A runner points you to the third bench. "Fourth is for people who owe."'],
          high: ['Two clerks stop talking when you walk in. One slides a ledger away. "Factor. We weren\'t expecting you."', 'A doorman bows slightly. "Everything is arranged, whatever you require. Please do not ask how."'] },
        town: { low: ['A broker waves from a stall. "Ah, a Syndicate face! Fair prices, fair weights, and I remember who paid."', 'A runner pushes through the crowd with a satchel clutched tight. "Move! Money doesn\'t wait!"'],
          high: ['The market quiets slightly as you pass. A weigher deliberately gets your measure right.', 'A merchant presses a small gift into your hand. "For the Syndicate\'s goodwill," he says. "Remember it."'] },
        village: ['A village headman holds up a tally. "We pay when we can. Please tell them we pay."', 'A woman at the well says, "You\'re from the ledger folk. How much do we owe this time?"'],
        camp: ['A guard at a loading yard checks your name against a list. "On it. Go through. Don\'t touch the barrels."', 'A cart driver nods. "Syndicate? Good. The last lot paid in promises."'],
        promoted: ['A clerk consults a list and bows. "Congratulations on your elevation. Your account has been updated accordingly."', 'Someone has quietly moved your name higher on the ledger. Nobody mentions it.'],
        war: ['The counters are crowded. A clerk says, "War is very good for trade. Do not repeat that."', 'Guards check every parcel twice. "Sorry," one says. "Times are interesting."'],
        siege: ['Clerks are packing ledgers into crates. "If they take this," one says, "we lose the books. If we lose the books, we lose everything."'],
        retaken: ['A fresh ledger lies open on the counter. "Reopened this morning," a clerk says. "Old debts have been forgiven. New ones noted."'] },
      synod: {
        hall: { low: ['A novice bows slightly. "Peace to you. Mind the chalk circles on the floor; they are not decorative."', 'The hall smells of lamp oil and parchment. An old warden looks at you for a long moment and nods.'],
          high: ['A chantry door opens before you reach it. "The Inquisitor\'s chair is not occupied," says a voice from inside. "You are welcome."', 'Murmured prayers quiet as you walk by. Someone makes the Synod sign, quickly, and looks away.'] },
        town: { low: ['A lamplighter touches his cap. "Synod folk always walk the street after sundown. Good for the lamps."', 'A chalk-ward is drawn across a doorway. A child steps carefully around it.'],
          high: ['A priest crosses the square to meet you. "Examiner, we have been hoping for word. Is it good?"', 'People move out of your way without being asked, and do not quite meet your eye.'] },
        village: ['A village elder points to the chalk line around the green. "We keep it fresh. Please tell the Warden we keep it fresh."', 'A mother pulls her child closer, then relaxes when she sees the Synod badge.'],
        camp: ['A lone warden at a ward-stone looks up gratefully. "Another pair of hands. I haven\'t slept in two days."', 'A pilgrim tells you in a whisper, "The Synod\'s chalk is better than any soldier."'],
        promoted: ['A novice hurries over. "Warden Vell asked me to say well done," she says, and blushes. "In case you were wondering who sent me."', 'Someone has left a small bundle of chalk on your pack. No note.'],
        war: ['The wardens are moving in pairs. A tired voice says, "We\'re holding as many wards as we can. Some will have to wait."', 'A chantry has set up a bench for the wounded. The chalk lines go around it, not through.'],
        siege: ['The wardens have drawn every circle they know. "Pray," says one, "if you have the time."'],
        retaken: ['The wards have been redrawn in fresh chalk. A warden says, "We got in just in time. Somebody had started to unwrite them."'] },
      broken_banner: {
        hall: { low: ['A rider at the door spits, grins and waves you through. "New blood! Rook will want to count you."', 'The camp is loud, smoky and warm. Someone shoves a cup into your hand before you\'ve said a word.'],
          high: ['Riders make a path without being asked. A voice calls, "Captain on the ground!" and the noise drops a notch.', 'Greaves\' people nod at you. Rook\'s people nod at you. For once, they nod at the same time.'] },
        town: { low: ['A shopkeeper eyes your badge and doesn\'t say a word. He sets a loaf on the counter. "On the house."', 'A beggar whispers, "Banner? I\'ll remember you for that."'],
          high: ['A local leans in. "They say the Banner takes villages. You don\'t look like you take villages."', 'The innkeeper locks the till with a nervous smile. You pretend not to notice.'] },
        village: ['A villager sets a basket of bread in your hands before you can speak. "For the Banner," she says. "And for you."', 'An old man spits, then looks at you properly. "You don\'t look like the last lot. Sit."'],
        camp: ['A rider at the fire waves a spoon. "More stew than usual. Rook found a goat. Don\'t ask."', 'A sentry in the trees whistles low. "Friend," he says, to someone behind you.'],
        promoted: ['A rider lifts his cup. "To the new rank, and to whoever has to carry it," he says.', 'Someone has painted your rank on a scrap of cloth and tied it to your pack. It\'s crooked and it\'s yours.'],
        war: ['The camp is loud with preparation. Greaves\' riders are checking girths; Rook\'s are checking sacks.', '"No cheer tonight," says a rider. "Save it for after."'],
        siege: ['Riders run past with spears and sacks. "They\'re at the gate," someone yells. "Whatever you\'re doing, stop."'],
        retaken: ['Someone has strung the old banner over the door. "We took it back," a rider says. "Hold the thought. We\'ll hold the place."'] },
      realm: {
        hall: ['Courtiers stop talking when you enter. A steward bows, and the title he uses is the one the realm gave you.', 'The hall is full and loud and nobody quite meets your eye. They know what you did.'],
        town: ['A councillor shakes your hand. "It\'s quieter these days," he says. "Not better. Just quieter."', 'People call you by your rank here. Some say it like a prayer and some say it like a question.'],
        village: ['A villager says, "The realm\'s been kind to us. Mostly. Tell it we noticed."'],
        camp: ['A sentry in realm colours lifts a hand. "One flag now. Takes some getting used to."'],
        promoted: ['Someone has already put your new rank on the roll. "Quick work," says a clerk. "The realm needs people it can name."'] },
      hearthwatch: {
        wary: { hall: 'A sister at the door says, "Come in. We ask nothing, but we watch." She smiles when she says it.', other: 'A villager says, "Hearthwatch? They\'ll feed you. They\'ll also watch you."' },
        kindly: { hall: 'Sister Ebba pushes a bowl toward you. "Eat. You\'ve been to see Teodor, haven\'t you? He likes you."', other: 'A woman at the door says, "The Watch has been kind to us. You carry that."' },
        trusted: { hall: 'The door opens before you knock. Teodor says only, "Come in. Stay as long as you need."', other: 'A keeper lowers her lamp as you approach. "Friend of the Hearth," she says. "You are always welcome here."' }
      }
    };
    const COLD = {
      crown: ['A Crown sentry looks at your badge and then past you. "Different colours. Walk on the road, not off it."', 'The gate guard\'s hand rests on his hilt. "Say your business, outsider. Briefly."'],
      syndicate: ['A broker looks at your badge and the price on his stall goes up. "Rival colours. Rival rates."', 'A clerk says, "Welcome, welcome," and writes your name on a different list.'],
      synod: ['A warden steps in front of the chalk line. "Your colours aren\'t ours. Cross where I show you."', 'The chantry door stays shut. A face at the window watches you, and doesn\'t blink.'],
      broken_banner: ['A rider sizes up your badge and spits. "Wrong colours. Keep your hands in view."', '"Not ours," someone mutters, and a half-dozen eyes turn your way.']
    };

    // ---- dialogue: four topics a person, kept by name. past, belief, others, doubt. What is heard goes into the faction's dossier. ----
    const TALK = {
      'Wat Corley': {
        past: `My master has the voice for it and the knees do not, so I read. I was a baker's boy until a herald heard me shout at a pigeon.`,
        belief: `That words ought to mean what they say. If the Council proclaims a road open, it should be open. I would like to read one proclamation that was true on the day.`,
        others: `The Syndicate pays for the printing, so I am told not to say anything about the Syndicate. The Synod checks my spelling. When I read the Banner's name, people throw things. I think that is a kind of attention.`,
        doubt: `Do the proclamations mean anything? I read them in villages where nobody stops working. I keep waiting for someone to ask what they cost. Nobody does.` },
      'Odo Brandle': {
        past: `Thirty-one winters in the stores. I have issued kit to men who came back, and to men whose kit I issued again to someone else. I keep the count either way.`,
        belief: `That a thing counted is a thing kept. Lords argue over honour. I argue over boots. Boots win more wars, quietly.`,
        others: `The Syndicate sells us what we cannot make, at a fair price, which is the worst thing about them. The Banner steals our kit and wears it better. The Synod I try not to owe.`,
        doubt: `Some of what is on these shelves was meant for a garrison that no longer exists. The paperwork says they are fed. I have stopped asking who signs it.` },
      'Captain Harte': {
        past: `Thirty years. I started with a spear for a lord who no longer holds his land. Marrow Ford taught the Swords what the Crown's word is worth. I train them to be worth more.`,
        belief: `The road and the law, the same at both ends. A farmer in Harrow and a lord in the Keep answer to one rule, or nobody does.`,
        others: `The Syndicate owns half our debt and calls it friendship. The Synod keeps lists on people who did nothing yet. The Banner are our own, gone wrong, and I will not pretend otherwise. The Hearthwatch I leave alone. They bury what we cannot.`,
        doubt: `I am losing patience with the lords. They ask the Swords to hold roads they will not pay to mend. One day a sergeant will ask me whose law he is holding. I want to have an answer.` },
      'Lady Idony Calloway': {
        past: `My father kept the Lords' accounts, and I kept his. People assume a lord's daughter learned manners. I learned who owes what, to whom, and for how long.`,
        belief: `That the realm holds only while the lords are content. Harte calls that corruption. I call it arithmetic. A lord who is not content sits on his levy.`,
        others: `The Syndicate is a rival that behaves like a partner, which is useful. The Synod frightens my lords, which is useful too. The Banner reminds them what happens when the Crown's word is cheap.`,
        doubt: `I was wrong about one thing: that the lords can be bought for ever. Each price is higher than the last. One year there will be nothing left to pay with, and I will not know how to say so.` },
      'Lord Marshal Voss': {
        past: `I left good men at Marrow Ford. Every year since, I have tried to make the Crown worth what they paid for it. It has not been a good bargain.`,
        belief: `Honour is what is left when the oath costs you. I do not pretend the Crown is just. I pretend it can be.`,
        others: `The Syndicate lends, the Synod watches, the Banner remembers. I have more respect for the last than I say aloud.`,
        doubt: `How long I can keep the quiet. The Interval was only meant to last a season. Men my age should not be keeping a throne warm.` },
      'Tobin Reed': {
        past: `Runner for two years. My father is in Debtors' Tower for a debt he says he never took. Nobody will tell me what he signed. I run notes. I read the ones I am allowed.`,
        belief: `That a paper is stronger than a sword if the right people agree to believe it. I am told that is the whole trade.`,
        others: `The Crown's people look at us as if we stole the road. The Synod writes everything down, like us, but they call it duty. The Banner pay in coin, always late and always real.`,
        doubt: `If a debt can put my father in a tower, what keeps me out of one? I run the notes so I can see the names. Mine is not on one yet.` },
      'Peg Allard': {
        past: `I priced fish, then cloth, then people's patience. Stores is the same job. Everything has a rate. The trick is knowing who is allowed to know it.`,
        belief: `A fair rate is one both sides can live with, said out loud. A hidden rate is a trap. I say mine aloud, and people call that rude.`,
        others: `The Crown pays slow and complains. The Synod pays in blessings. The Banner pay in whatever they took yesterday. I take it, and weigh it twice.`,
        doubt: `The rates have all been going one way. The Factors say it is the war. I checked the old books. It was going that way before.` },
      'Agent Hester Marsh': {
        past: `I train the runners. I was one. I remember every rate I was ever quoted, and every favour I was told was free.`,
        belief: `That a debt which can be paid is a friendship, and the ledger is how you tell. I do not object to owing. I object to owing without end.`,
        others: `Brask will tell you I am soft. The Crown fears us, the Synod disapproves, and the Banner trust us more than they admit. The Hearthwatch never ask for anything, which I find alarming.`,
        doubt: `Every year more of our debts are the kind that cannot be paid. Nobody decided that. It simply accumulated. I write it all down. Someone will have to read it.` },
      'Dov Quill': {
        past: `I keep the small books. Small books are where the real accounts hide, because nobody thinks to look there. I started in a very small one.`,
        belief: `Everyone owes. The only question is who is allowed to know it. That is not cynicism. It is bookkeeping.`,
        others: `The Crown has a ledger of promises and has never opened it. The Synod's ledger is longer than ours and has fewer columns. The Banner's is a song. I am fond of it.`,
        doubt: `I have a list. It is short. It is everyone. Lately I wonder who keeps the list of the people who keep lists. Please do not tell Crane I asked.` },
      'Factor Lucan Brask': {
        past: `I came up through collections. Anyone can lend. The craft is making sure it comes back, one way or another. Marsh calls that cruelty. I call it permanence.`,
        belief: `That a debt which is never cleared binds people better than a law. The Crown binds by fear and the Synod by guilt. We bind by need, which is honest.`,
        others: `The Crown's lords owe us and think it a favour. The Synod would burn our books if it could. The Banner is a client that has not yet understood it is one.`,
        doubt: `Sometimes a debtor looks at me and I understand I have made someone who will never forgive. I record it as an asset. It is still there when I close the book.` },
      'Crane': {
        past: `I was useful, early, to someone more powerful. Then to someone more powerful than that. Eventually the sequence ended with me.`,
        belief: `Trade first. Everything else is weather. Kings die and ledgers continue. I chose to be the thing that continues.`,
        others: `The Crown is a customer. The Synod is a competitor for people's fear. The Banner is an inconvenience I am fond of.`,
        doubt: `A ledger that balances perfectly is a lie, and I know the sum that does not. I keep it somewhere dry, where nobody will look.` },
      'Brother Aldo': {
        past: `I copy names. It is what I am good at, so they kept me. There is family, somewhere south. I would rather talk about the archive.`,
        belief: `What is written is remembered, and what is remembered cannot hurt you. I was taught it before my letters. I am deciding whether I believe it or only know it.`,
        others: `The Crown writes laws and does not read them. The Syndicate's ledgers are beautiful. I would like to copy them, which Examiner Hesketh says is the problem. The Banner I have never met anyone who admits to.`,
        doubt: `My sister lives near the Sunken Cloister, and the Synod keeps a list of the people who live there. I have seen it. I have not looked for her name. I copy that list every week.` },
      'Wystan Orrell': {
        past: `Almoner for thirty years. I weigh chalk, bread and mercy with the same hands. The scales do not know the difference. People do.`,
        belief: `That the Synod gives what it can spare, and sparing is a duty. Every year the question is what we can spare. I answer it honestly. It bothers me that the answer shrinks.`,
        others: `The Crown wants chalk for its garrisons and never thanks us. The Syndicate sells bread at a price that is almost kindness. The Hearthwatch feed the people we cannot. I do not tell Hesketh that I send them what we can spare.`,
        doubt: `More goes out to the wards than comes in. Examiner Hesketh says that is the point of wards. I say a ward with nobody left to feed is only a drawing.` },
      'Warden Vell': {
        past: `Cassia Vell. I have kept the wards of Vol'Dun since before the war, with chalk in every pocket. I once walked into a village after a wild spell. I do not describe it. I draw circles instead.`,
        belief: `People first, rules second. I know that is not how it is written. The Synod exists so no village has to bury what a hedge-mage could not hold. If I forget that, I am a clerk with chalk.`,
        others: `The Crown mean well and arrive late. The Syndicate understand rates, not people. The Banner feed villages, which counts. The Hearthwatch shelter the ones we would list. I try not to be sorry about that.`,
        doubt: `Hesketh's lists get longer, and every name on them is a person who has done nothing yet. I sign them. I tell myself I only sign the ones I would have named. That has become a very small number.` },
      'Examiner Hesketh': {
        past: `Examiner since my third year as a novice. I was always the one who asked what would happen if a thing went wrong. The others called it pessimism. It was arithmetic.`,
        belief: `Danger is long, so the list is long. Vell loves the village. I love what keeps the village alive. We argue about the order.`,
        others: `The Crown has no ward at all and calls it freedom. The Syndicate hires hedge-mages and does not ask. The Banner keep no records, which is how I know what they are hiding.`,
        doubt: `I have never been wrong in the way that matters, because a name goes on the list only when someone is dangerous. But a list that is never wrong cannot be tested. I would like one name to come off it. I cannot think whose.` },
      'Archon Ilvane': {
        past: `Archon for some years. Before that a warden, and before that a novice who could not stop asking where the ward stones came from. I stopped asking. I find the weather easier.`,
        belief: `Stewardship. If dangerous knowledge must be held, better that it is held by those who understand it. I do not think it is right. I think it is the least wrong.`,
        others: `The Crown is a fire that thinks it is a hearth. The Syndicate keep ledgers the way we keep wards. The Banner remind me what the Ward is for. I would rather they did not.`,
        doubt: `There will be rain by evening. There always is, when something needs burying. The Ward is kept. I say it so that it is said. I have not said what it costs.` },
      'Kit Ashby': {
        past: `I deserted the Crown's levy last spring. They put me on a road I did not know to guard a place I would never see. I walked. Rook found me. Rook feeds people.`,
        belief: `That no one gets left. It is the Banner's rule. I used to think it was a slogan. I have started to think it is a promise someone will hold me to.`,
        others: `The Crown has me down as a deserter, which I am. The Syndicate look at us like we owe them. The Synod mostly do not look. I liked it better that way.`,
        doubt: `My mother is at Hobb's Reach. I have not written. If I write, someone can find her. If I do not, she thinks I am dead. I have not decided which is kinder.` },
      'Osla Rushe': {
        past: `Seventeen winters keeping stores for people who move. You learn what is worth carrying. Boots first, then bread, then each other.`,
        belief: `That sharing is not generosity, it is arithmetic. You have, you give, and next time you might need. Rook says the same with prettier words.`,
        others: `The Crown's kit comes with a number on it. The Syndicate's comes with a price. Ours comes with a face: whoever had it last. I like that better.`,
        doubt: `Greaves wants the riders fed first. Rook wants the villages. I have one bag of flour and two orders. Whoever is hungrier by morning, I suppose.` },
      'Sergeant Rook': {
        past: `Mags Rook. I counted spears at Marrow Ford, before and after. The after was shorter. I have counted everything since.`,
        belief: `No one left in the field. That is the Banner. We were left once. We do not leave anyone. Not a rider, not a village.`,
        others: `The Crown owes us and will not say so. The Syndicate lend to anyone who will listen. The Synod list us without meeting us. The Hearthwatch feed our wounded and ask nothing, and I have never found a way to repay it.`,
        doubt: `Greaves says feeding villages is how we lose. He may be right. Some winters I count the sacks and the riders and the villages, and the sums do not close. I count anyway.` },
      'Captain Corvin Greaves': {
        past: `I led a company before the Banner and I will lead one after it. Rook counts the dead. I try to give him fewer to count.`,
        belief: `Peace feeds farmers. War feeds riders. If the Banner does not feed its riders first, there is no Banner left to feed the farmers. It is not complicated.`,
        others: `The Crown wants us gone or grateful. The Syndicate wants us in debt. The Synod wants us listed. The Hearthwatch want us at peace, which is a luxury.`,
        doubt: `Some bands have started taking from the villages they guard. I know which. I have not stopped them, because the alternative is to watch them starve. Rook knows too. We have not spoken of it.` },
      'Old Standard': {
        past: `I have been the storyteller since before the Banner had a name. I tell the story and they borrow it. I think I have forgotten what is in the middle.`,
        belief: `That the Banner is what is left of an old king's people, and that the story of it is true enough to march on. The officers know it is harder than that. I let them.`,
        others: `The Crown is the story's villain, and I am sorry for it, because they are all men too. The Syndicate is a long chapter. The Synod does not read stories. The Hearthwatch are the part where the hero sleeps.`,
        doubt: `A story that holds a camp together is a kind of lie. Not wholly. Mostly. If I tell it wrong, riders go hungry. If I tell it right, someone asks for the end.` },
      'Ebba Hallam': {
        past: `I came for bread and stayed for the lamp. I trim it every night. That is my whole history, and I would tell it again.`,
        belief: `That the lamp stays lit. That is the rule. The rest is detail, and the detail is Teodor's, not mine.`,
        others: `The Crown's soldiers come to eat and say little. The Banner come to heal. The Synod come to count. The Syndicate come to bargain, and leave a coin in the bowl.`,
        doubt: `Some nights I wonder who the lamp is lit for. Then someone knocks, and I stop wondering.` },
      'Brother Anselm Tuck': {
        past: `I was a quartermaster for a lord, once. I am a steward now. It is the same job with fewer tallies and a kinder master. I miss the tallies.`,
        belief: `We give blankets, not arms. People can fight on their own time. A blanket never started a war.`,
        others: `Every side takes our blankets and gives nothing back. That is fine. The only real thief is the cold.`,
        doubt: `Merrit says the Watch cannot stay out of it. I mend blankets and think: if we choose, whose will go unmended?` },
      'Brother Teodor': {
        past: `A soldier, once. I put the sword down, and Hearthstone Priory took me in. I open the door myself now. It is what my hands know.`,
        belief: `Open doors. No sides. People come here to be safe, not to be right. If we ask whose side they are on, we are a garrison.`,
        others: `The Crown, the Syndicate, the Synod, the Banner. They have all slept here. I never learned which is which, on purpose.`,
        doubt: `Merrit says there is no outside. She may be right. If she is, my kindness is a choice in disguise. I am an old soldier. I know what it looks like when a position is held only because nobody has attacked it yet.` },
      'Sister Merrit Thale': {
        past: `I came from a chantry that stopped sending word. I decided not to stop asking why. Teodor tolerates that. Agathe tolerates nothing, which helps.`,
        belief: `Pick a side before one picks us. The neutral are fed to whoever is hungrier. I would rather choose with open eyes than be chosen.`,
        others: `The Crown would take our land and call it protection. The Synod would list our guests. The Syndicate would buy our silence. The Banner would simply ask, which I find the most honest.`,
        doubt: `I wonder if I want a side because it is right, or because standing in the middle is tiring. I do not say that to Teodor. He would understand it too well.` },
      'Mother Agathe': {
        past: `I have buried more people than the plague. I do not speak of the graves. Sit. Do not speak until I finish.`,
        belief: `The graves are shut. Sanctuary is safe as long as nobody knows what it hides. Anything else is a story told to the frightened.`,
        others: `All of them come, and all of them lie. I do not mind. A lie told at a door is a person asking to be let in.`,
        doubt: `Teodor believes in open doors. Merrit believes in sides. I believe someone has to keep the shut door shut, and that it will be me. Tell neither.` }
    };
    const TOPICS = [{ id: 'past', label: 'Ask who they are', kind: 'figure', need: 0, tag: 'on who they are' }, { id: 'belief', label: 'Ask what they believe', kind: 'ideal', need: 0, tag: 'on what they hold to' },
      { id: 'others', label: 'Ask what they think of the other powers', kind: 'view', need: 3, tag: 'on the other powers' }, { id: 'doubt', label: 'Ask what troubles them', kind: 'weakness', need: 5, tag: 'on what troubles them' }];
    const slug = n => n.toLowerCase().replace(/[^a-z]+/g, '_').replace(/^_|_$/g, '');
    const loreId = (name, t) => 'hall_' + slug(name) + '_' + t;
    Object.keys(P).forEach(f => ['common', 'stores', 'mentor', 'table', 'inner'].forEach(r => { const q = P[f][r]; [q].concat(q && q.swap ? [q.swap] : []).forEach(x => { if (!x || !TALK[x.name]) return;
      TOPICS.forEach(t => { C.LORE[loreId(x.name, t.id)] = { id: loreId(x.name, t.id), faction: f, kind: t.kind, depth: 0, text: x.name + ', ' + t.tag + ': "' + TALK[x.name][t.id] + '"' }; }); }); }));

    // ---- helpers ----
    const HUM = ['crown', 'syndicate', 'synod', 'broken_banner', 'hearthwatch', 'realm'];
    const life = st => { const w = st.world; if (!w.life || typeof w.life !== 'object') w.life = {}; const L = w.life; ['said', 'rooms', 'know'].forEach(k => { if (!L[k] || typeof L[k] !== 'object') L[k] = {}; }); return L; };
    const day = st => Math.max(1, st.world.day | 0);
    const hash = s => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); };
    const keyOf = (st, o) => o === 'realm' ? ((C.union(st) || {}).flavour || 'crown') : o;
    const cls = n => n.type === 'capital' || n.type === 'castle' ? 'hall' : n.type === 'town' || n.type === 'market' ? 'town' : n.type === 'village' || n.type === 'hamlet' ? 'village' : n.type === 'poi' ? 'camp' : null;
    const atWar = (st, f) => HUM.some(x => { try { return x !== f && !C.fallen(st, x) && C.relAtWar(st, f, x); } catch (e) { return false; } });
    const lost = (st, o) => Object.keys(C.NODES).some(id => { const n = C.NODES[id]; return n && n.type !== 'zone' && n.type !== 'road' && n.type !== 'dungeon' && C.defaultOwner(id) === o && C.ownerOf(st, id) !== o && !C.NODES[id].hidden; });
    // The next line of a set that has not been used yet; when all are used the set starts again. Picks by day so a set is not read in a fixed order.
    function take(st, set, arr) {
      const L = life(st); let used = Array.isArray(L.said[set]) ? L.said[set] : []; let free = arr.map((_, i) => i).filter(i => !used.includes(i));
      if (!free.length) { used = []; free = arr.map((_, i) => i); }
      const i = free[(day(st) + hash(set)) % free.length]; used.push(i); L.said[set] = used; return arr[i];
    }

    // ---- greetings ----
    C.lifeGreeting = function (st, id) {
      if (!st || !st.world || st.world.location !== id) return null; const n = C.NODES[id], c = n && cls(n); if (!c) return null;
      const L = life(st), d = day(st); if (L.last && L.last.id === id && L.last.day === d) return L.last.text ? L.last : null;
      const o = C.factionOwner(st, id), f = S.sworn(st); let text = null, kind = null;
      if (o === 'hearthwatch') {
        const t = S.goodwillTier(st).id, g = G.hearthwatch[t] || G.hearthwatch.wary; text = c === 'hall' ? g.hall : g.other; kind = 'hearth';
      } else if (f && o && o === f) {
        const g = f === 'realm' ? G.realm : G[f], r = S.getRank(st, f), hi = r && r.rank >= 3 ? 'high' : 'low';
        const promoted = L.rank && L.rank.f === f && r && r.rank > L.rank.rank;
        if (g) {
          if (C.attackOn(st, id) && g.siege) { text = take(st, f + '|siege', g.siege); kind = 'siege'; }
          else if (C.newlyTaken(st, id) && g.retaken) { text = take(st, f + '|retaken', g.retaken); kind = 'retaken'; }
          else if (promoted && g.promoted) { text = take(st, f + '|promoted', g.promoted); kind = 'promoted'; }
          else if (g.war && atWar(st, f) && (d + hash(id)) % 5 < 3) { text = take(st, f + '|war', g.war); kind = 'war'; }
          else { const pool = (c === 'hall' || c === 'town') && !Array.isArray(g[c]) ? g[c][hi] : g[c]; if (Array.isArray(pool)) { text = take(st, f + '|' + c + '|' + (Array.isArray(g[c]) ? '' : hi), pool); kind = 'rank'; } }
          if (r) L.rank = { f, rank: r.rank };
        }
      } else if (f && o && f !== 'realm' && o !== 'realm' && COLD[o] && ['uneasy', 'opposed'].includes(S.rivalry(f, o, st))) {
        text = take(st, 'cold|' + o, COLD[o]); kind = 'cold';
      }
      L.last = { id, day: d, text, kind }; return text ? L.last : null;
    };

    const know = (st, name) => { const L = life(st); if (!L.know[name] || typeof L.know[name] !== 'object') L.know[name] = {}; const k = L.know[name]; if (!k.topics || typeof k.topics !== 'object') k.topics = {}; if (!Array.isArray(k.days)) k.days = []; return k; };
    const trust = k => Object.keys(k.topics).length + Math.min(3, k.days.length), trustWord = n => n >= 5 ? 'open' : n >= 3 ? 'easy' : 'reserved';
    // ---- the hall ----
    const ROOMS = [{ id: 'common', name: 'The common room', rank: 1 }, { id: 'stores', name: 'The stores', rank: 1 }, { id: 'mentor', name: 'The mentor\'s room', rank: 2 },
      { id: 'table', name: 'The war table', rank: 3 }, { id: 'inner', name: 'The inner room', rank: 4 }];
    const AWAY = { mentor: 'is away on an errand for the faction. Someone says to come back in a few days.', table: 'is out at the front. The table\'s maps are held down with stones and a half-eaten loaf.', inner: 'is not receiving today. The door stays shut.' };
    const away = (st, pk, room) => room !== 'common' && room !== 'stores' && hash(pk + room + Math.floor(day(st) / 3)) % 7 === 0;
    function standing(st, o) { // the rank that opens rooms: a sworn rank, or the Hearthwatch's goodwill
      if (o === 'hearthwatch') { const t = S.goodwillTier(st).id, v = S.getGoodwill ? S.getGoodwill(st) : 0; return t === 'trusted' ? (v >= 80 ? 4 : 3) : t === 'kindly' ? 2 : 1; }
      const f = S.sworn(st); if (!f || f !== o) return 0; const r = S.getRank(st, f); return r && !r.dormant ? r.rank : 0;
    }
    function person(st, o, room, rank) {
      const pk = keyOf(st, o), pp = P[pk] && P[pk][room]; if (!pp) return null;
      return pp.swap && o !== 'realm' && rank >= pp.swap.rank ? Object.assign({ room }, pp.swap) : Object.assign({ room }, pp);
    }
    C.lifeHall = function (st, id) {
      if (!st || !st.world || st.world.location !== id) return null; const n = C.NODES[id]; if (!n || !n.capital) return null;
      const o = C.ownerOf(st, id); if (!o || o !== n.capital) return null; const rank = standing(st, o); if (!rank) return null;
      const f = o === 'hearthwatch' ? null : S.sworn(st), lad = f && S.RANK.ladders[f];
      return ROOMS.map(r => { const p = person(st, o, r.id, rank); if (!p) return null; const open = rank >= r.rank;
        return { id: r.id, name: r.name, open, away: open && away(st, keyOf(st, o), r.id), who: open ? p.name : null, need: open ? null : o === 'hearthwatch' ? (r.rank >= 3 ? 'Opens when the Watch trusts you fully' : 'Opens when the Watch warms to you') : 'Opens at rank ' + r.rank + (lad ? ' (' + lad[r.rank - 1] + ')' : '') };
      }).filter(Boolean);
    };
    C.lifeTalk = function (st, id, room) {
      const rooms = C.lifeHall(st, id), rm = rooms && rooms.find(r => r.id === room); if (!rm || !rm.open) return null;
      const o = C.ownerOf(st, id), rank = standing(st, o), p = person(st, o, room, rank), L = life(st), d = day(st), k = id + '|' + room, pk = keyOf(st, o);
      if (!rm.away) { const kn = know(st, p.name); if (!kn.days.includes(d)) kn.days.push(d); }
      if (L.rooms[k] && L.rooms[k].day === d) return Object.assign({ name: p.name, desc: p.desc, trust: trustWord(trust(know(st, p.name))) }, L.rooms[k]);
      let text, mood;
      if (rm.away) { text = p.name + ' ' + AWAY[room]; mood = 'away'; }
      else if (p.loss && lost(st, o === 'realm' ? 'realm' : o)) { text = take(st, 'hall|' + pk + '|' + room + '|' + p.name + '|loss', p.loss); mood = 'loss'; }
      else if (p.war && atWar(st, o)) { text = take(st, 'hall|' + pk + '|' + room + '|' + p.name + '|war', p.war); mood = 'war'; }
      else { text = take(st, 'hall|' + pk + '|' + room + '|' + p.name, p.base); mood = 'base'; }
      L.rooms[k] = { day: d, text, mood }; return { name: p.name, desc: p.desc, text, mood, trust: trustWord(trust(know(st, p.name))) };
    };

    // Topics: past and belief are always open; what they think of the others needs a little trust, what troubles them more (a second visit on another day).
    C.lifeTopics = function (st, id, room) {
      const t = C.lifeHall(st, id), rm = t && t.find(r => r.id === room); if (!rm || !rm.open || rm.away) return [];
      const o = C.ownerOf(st, id), p = person(st, o, room, standing(st, o)); if (!p || !TALK[p.name]) return []; const k = know(st, p.name), tr = trust(k);
      return TOPICS.map(x => ({ id: x.id, label: x.label, done: !!k.topics[x.id], open: tr >= x.need, need: tr >= x.need ? null : x.id === 'others' ? 'They do not know you well enough yet' : 'They will say more when they know you better. Come back another day' }));
    };
    C.lifeAsk = function (st, id, room, topic) {
      const tp = C.lifeTopics(st, id, room).find(x => x.id === topic); if (!tp || !tp.open) return null;
      const o = C.ownerOf(st, id), p = person(st, o, room, standing(st, o)), k = know(st, p.name), T = TOPICS.find(x => x.id === topic), first = !k.topics[topic];
      k.topics[topic] = day(st); const lr = C.learn(st, loreId(p.name, topic), 'Told by ' + p.name + ' in the hall');
      return { name: p.name, label: T.label, text: TALK[p.name][topic], learned: !!(lr && lr.ok), first, trust: trustWord(trust(k)) };
    };

    // ---- save repair: keep the state's shape ----
    { const rp0 = S.repair; S.repair = function () {
        const r = rp0.apply(this, arguments), st = r && r.state; if (!st || !st.world || st.world.life === undefined) return r; const L = st.world.life;
        if (!L || typeof L !== 'object' || Array.isArray(L)) st.world.life = {}; life(st);
        if (st.world.life.last && typeof st.world.life.last !== 'object') delete st.world.life.last; return r; }; }

    C.LIFE = { P, G, COLD, ROOMS, cls, TALK, TOPICS };
    C.validateLife = function () {
      const p = [], names = new Set(), bad = /\b(Moot|light|gray|grey|dark)\b/i, str = (t, w) => { if (typeof t !== 'string' || !t.trim()) p.push(w + ': empty line'); else if (bad.test(t.replace(/lightly|lighter|candle/gi, ''))) p.push(w + ': reserved word'); };
      Object.keys(P).forEach(f => { ROOMS.forEach(r => { const q = P[f][r.id]; if (!q) { p.push(f + ' has no ' + r.id); return; }
        [q].concat(q.swap ? [q.swap] : []).forEach(x => { if (names.has(x.name)) p.push('duplicate name ' + x.name); names.add(x.name); if (!x.desc) p.push(x.name + ': no desc'); if (!x.base || x.base.length < 2) p.push(x.name + ': needs two base lines');
          ['base', 'war', 'loss'].forEach(k => (x[k] || []).forEach(t => str(t, x.name))); if (r.rank >= 2 && (!x.war || !x.loss)) p.push(x.name + ': needs war and loss lines'); }); }); });
      ['crown', 'syndicate', 'synod', 'broken_banner'].forEach(f => { const g = G[f]; let n = 0;
        ['hall', 'town'].forEach(c => ['low', 'high'].forEach(h => { if (!g[c] || !g[c][h] || g[c][h].length < 2) p.push(f + ' ' + c + ' ' + h); else { n += g[c][h].length; g[c][h].forEach(t => str(t, f)); } }));
        ['village', 'camp', 'promoted', 'war', 'siege', 'retaken'].forEach(k => { if (!g[k] || !g[k].length) p.push(f + ' has no ' + k); else { n += g[k].length; g[k].forEach(t => str(t, f)); } });
        if (n < 16) p.push(f + ': too few greetings (' + n + ')'); if (!COLD[f] || COLD[f].length < 2) p.push('no cold lines for ' + f); (COLD[f] || []).forEach(t => str(t, 'cold ' + f)); });
      ['hall', 'town'].forEach(c => { if (!G.realm[c] || G.realm[c].length < 2) p.push('realm ' + c); }); ['village', 'camp', 'promoted'].forEach(k => { if (!G.realm[k] || !G.realm[k].length) p.push('realm ' + k); });
      ['wary', 'kindly', 'trusted'].forEach(t => { const g = G.hearthwatch[t]; if (!g || !g.hall || !g.other) p.push('hearthwatch ' + t); });
      names.forEach(n => { if (!TALK[n]) p.push(n + ': no dialogue'); else TOPICS.forEach(t => { str(TALK[n][t.id], n + ' ' + t.id); if (!C.LORE[loreId(n, t.id)]) p.push(n + ' ' + t.id + ': no lore entry'); }); });
      Object.keys(TALK).forEach(n => { if (!names.has(n)) p.push('dialogue for nobody: ' + n); });
      Object.keys(G).forEach(f => JSON.stringify(G[f]).split('"').forEach(t => { if (t.length > 20) str(t, 'greeting ' + f); }));
      return p;
    };
    return true;
  }
  if (!go()) { let n = 0; (function wait() { if (go()) return; if (++n < 400 && typeof setTimeout === 'function') setTimeout(wait, 25); })(); }
})();
