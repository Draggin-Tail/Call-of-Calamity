/* Beyond the halls: topics and memory for the people of the road and the taverns (design/faction_life_dialogue.md). Needs taverns.js
   (C.keeperOf, C.familiarTier), campaign.js (C.LORE, C.learn, C.lean) and relations.js (C.relAtWar).
   - Phases 1 and 2 (this file): the 15 written tavern keepers, the wanderers (not Dov, who has hall talk), the three informants and (phase 3) the twelve tavern regulars, who open as their own story moves (a regular's step: 1 known, 3 one of their own). A wanderer opens with how often you have spoken; an informant opens once you have heard them out. Five topics, opened by how well the house knows you: who they are and what they
     believe (a stranger), why they stay and the people around them (a known face), what they want from a war, or of the quiet years when
     none is running (a regular). A regular or friend of the house also hears a line about how your deeds add up, said once and again only
     when the picture changes or a month passes. What you hear goes into the dossier of the faction that holds the place.
   - Later phases add the wanderers, informants and regulars to the same registry (C.FOLK).
   Keepers who changed hands (a built keeper) have no topics. State: st.world.folk { know: { key: { topics, memo } }, said: { key: { day, memory } } }. */
(function () {
  function go() {
    const C = window.GAME_CAMPAIGN, S = window.GAME_SAVE, D = window.GAME_DATA;
    if (!C || !S || !D || !C.REGULARS || !C.regularAt || !C.npcAt || !C.informantAt || !C.keeperOf || !C.familiarTier || !C.KEEPERS || !C.TAVERN2 || !C.learn || !C.lean || !C.relAtWar || !C.LORE || !S.repair) return false;
    if (C.FOLK) return true;
    // ---- the written keepers: past, belief, reason, people, war, peace, and a memory line for each way you can be remembered ----
    const KEEP = {
      crown_keep: { past: `My husband made helms. I pour for the men who wear them. I know a knight by how he sets down a cup before I know his name.`,
        belief: `That small beer and a clean table do more for a keep than a banner. Men fight for the place they eat. I make sure they eat.`,
        reason: `Ferrant's tools are upstairs, and his stories are down here, and I'm the only one who tells them. If I leave, they go quiet. I won't do that to him.`,
        people: `The lords argue upstairs and come down to argue about the bill. The squires kick the benches and break nothing on purpose. Captain Harte drinks water and tips like it was wine.`,
        war: `A war fills the left side of the room with knights and the right with squires who won\'t see spring. I water the beer less. It\'s the only thing I can do.`, peace: `In a quiet year the knights tell me the same four stories and I laugh at all of them. It\'s my favourite season. Don\'t tell the squires.`,
        light: `Squires say you stood a round and didn\'t make them thank you. Sit nearer the fire.`, gray: `Word is you pay your tab and say little. Knights like that in a stranger. Squires do not.`, dark: `A squire told me what you did on the road. I poured him a second cup. I\'ll pour you one, too, and watch your hands.` },
      rivermeet: { past: `A ferryman's son, and the tap is where the ferry ends. I have poured for everyone who ever crossed in a hurry. They all drink faster than they row.`,
        belief: `That the river is the only honest thing in the Crownlands. It goes where the land lets it and takes nobody's side. I try to run the tap the same way.`,
        reason: `My father taught me the crossing. When he died, nobody took the tap but me. A ferryman's son who leaves the water is just a man who drinks.`,
        people: `My sister says everything is fine, and my nephew is working the fields and writes none of it. The tax-men count carts. Nobody counts the fish, and the fishers like it so.`,
        war: `War closes the far bank, and then the river is just a wall. I keep the tap open for whoever can still get across.`, peace: `Quiet years, the ferry runs full and nobody hurries. I get to listen to the whole of a story.`,
        light: `The ferrymen say you tipped them and talked about the weather. My father would have liked you.`, gray: `You cross and pay and go. A good passenger. I don\'t know you, which is how a ferry works.`, dark: `A ferryman told me what you left on the far bank. He didn\'t say it twice. Neither will I.` },
      crownwatch_inn: { past: `I came up serving lords' men, and learned which ones watched the room and which watched each other. After that I couldn't stop noticing, and it became a living.`,
        belief: `That a room is safest when everyone in it thinks someone else is the spy. I keep it that way. A calm inn is a well-managed fear.`,
        reason: `The lords are afraid of each other, and the inn is where they\'re afraid together. Every night is a lesson. I\'d hate to stop learning.`,
        people: `The spies drink least and pay best. Three lords have asked me who I really work for, and I told each the truth. I'm fond of the Crown's captains. They never ask.`,
        war: `War is wonderful for the inn and terrible for the town. Every spy in the Crownlands wants a table. I keep a list. Please don\'t ask who\'s on it.`, peace: `In quiet years the spies grow bored and start to talk. It\'s the only time I learn anything I didn\'t already know.`,
        light: `You were kind to a stranger and didn\'t ask for it back. A spy remarked on it, and he doesn\'t remark.`, gray: `You\'re the sort I can\'t read. I have decided that\'s a compliment.`, dark: `They say your name in the corner where the lords' men sit. I'd rather they did not. A guest should be forgotten.` },
      heralds_cross: { past: `I chalk the law on a slate behind the bar. I began as the herald's boy and ended up the one who remembers what was said. It's a better trade than shouting.`,
        belief: `A proclamation is a promise the Crown makes to itself. Someone must hold it to it. I do, with chalk.`,
        reason: `If I stop writing, the next proclamation will be the first that nobody can check. It\'s a small thing and I\'m very stubborn about it.`,
        people: `The herald reads at noon and by one they\'re arguing in here. Young Wat Corley practises on the empty bench. A pedlar bought my spare chalk and hasn\'t been seen since.`,
        war: `A war has more proclamations and fewer people to read them. I write them smaller. The slate is full by noon.`, peace: `Quiet years, the slate is clean by evening and I wipe it with something close to joy.`,
        light: `The herald says you listened to a proclamation to the end. It was a long one. I\'ll take your word you meant it.`, gray: `You come, you read the slate, you go. A very good customer, and a very dull one.`, dark: `I have a line about you on the slate. I haven\'t decided whether to wipe it.` },
      pilgrims_well: { past: `I came here for the water, and stayed because the ale was better. The well has never held a grudge. I try to follow it.`,
        belief: `That a well belongs to whoever is thirsty. The Crown can have a tax on the water when it can draw it with its own hands.`,
        reason: `On Longnight I fish the coins out and buy bread for the ones who never get any. If I leave, nobody will. Pilgrims don\'t think of that.`,
        people: `The shepherds at Sheepfold are too proud to come down and too poor to stay. I take them bread and say it\'s spare. The Barrow is up the hill, and I don\'t like its locks.`,
        war: `More pilgrims come in a war. They\'re afraid, and they pray, and I find them water. It\'s the least I can do, and the most I know.`, peace: `In a quiet season the well is full of laughter and I hardly know what to do with myself.`,
        light: `Sheepfold's shepherds say the bread came with a stranger who didn't say where from. I didn't ask. I thank you.`, gray: `You drink, you leave a coin, you go. The well takes that, too.`, dark: `Pilgrims tell me things. Yours isn\'t a name I\'d put in the well.` },
      wheatvale: { past: `The reeve's sister, and the one who can add. I keep the tavern because it's the only place in Wheatvale where the numbers say what they are.`,
        belief: `That a village is honest when its rolls are. Forty households on paper and thirty-one under roof isn\'t a village. It\'s a theft with a lamp.`,
        reason: `My brother signs what he\'s given. Somebody must read it first. That\'s me, and the rest is soup.`,
        people: `My brother means well and signs without looking. The reeve at Millstream hasn\'t answered my letter. The grain has legs, and I know whose.`,
        war: `A war makes everything count twice. The levy comes, the rolls swell, and nobody checks. It\'s the most profitable season for theft.`, peace: `Quiet years I can audit the village in a week. I do. Nobody thanks me, and the rolls are cleaner.`,
        light: `Someone told me you looked at the real roll before you signed. That\'s the first sensible thing I\'ve heard this year.`, gray: `You ask few questions, and the ones you ask are right. I\'d hire you to read for me.`, dark: `A man at the market said you signed without looking. I hope he was lying about the rest.` },
      wayfarers_rest: { past: `Thirty years of other people's contracts and my own knees. I took the last one that paid and ended up hiring out the young. They think I'm generous. I'm only sitting down.`,
        belief: `That a contract is a promise with a price, and you honour both. I\'ve been paid late, and never reneged.`,
        reason: `I like to see a boy come back from his first job with the same number of fingers. It\'s worth the work.`,
        people: `The Banner's lads drink here under other colours, and I don't ask. I keep count of who leaves together. I left something in the wall at Carrow's Tower, and I'd like to know it's still there.`,
        war: `A war is good for hiring and bad for memory. I send boys who won\'t come back and pretend each one is the exception.`, peace: `Peacetime I can sit. I tell the old contracts to anyone who will listen. It\'s the closest I come to a pension.`,
        light: `A young sellsword says you shared a watch with him and didn\'t take the better half. Tell me if you need work.`, gray: `You do the job and take the pay. I respect that, and I have hired worse.`, dark: `A boy came back from a job where you were. He didn\'t say much. I took note.` },
      outlaws_rest: { past: `Lost a hand holding a line the Crown swore blind it\'d relieve by noon. Relief turned up next morning. So I cook now. A hand\'s a small price for being right about the bloody Crown.`,
        belief: `That nobody\'s left in the field. Only creed in the Banner worth a pot. I ladle it out twice a day.`,
        reason: `Two cups, \'cause one\'s for whoever ain\'t here no more. Long as I carry two, they ain\'t quite gone.`,
        people: `Rook counts the sacks and thinks I don\'t see. Greaves takes an extra loaf and smiles, and I let him. The young ones forget to eat, so I stand over them.`,
        war: `A war fills the camp, and the pot\'s never deep enough. I carry both cups to the line and back. Too damn stubborn to stop.`, peace: `In quiet winters I tell the new ones about the line. They listen better when they aren\'t hungry.`,
        light: `Riders say you carried a sack that weren\'t yours. Take a cup. Take both, if you like.`, gray: `You eat what you\'re given and ask for no more. That\'s a decent kind of guest.`, dark: `A rider told me what you did at a gate. I serve everybody. I don\'t forget faces.` },
      river_cities: { past: `I started in a counting-house and priced candles by the minute. I decided I\'d like to price something people enjoyed. Ale is priced by the hour here, because the hour is the thing they can\'t get back.`,
        belief: `That a price is an honest sentence. A man who lies about a price is lying to the market, and the market is the only judge that doesn\'t take bribes.`,
        reason: `I like the arithmetic of a full room. Every cup is a small equation with a happy answer. I\'ve never found a better job.`,
        people: `A magistrate paid me with a receipt, and I took it. Receipts are the only coin in Gildhaven that keeps its value. My clerks are good, and I tell them nothing.`,
        war: `War moves prices faster than a man can follow. The Exchange sells hope by the sack and I mark it up the same.`, peace: `Quiet years, the prices hold still long enough to read. It\'s almost beautiful.`,
        light: `A clerk said you paid more than you owed, and didn\'t wait for change. I wrote it down. Not as a debt.`, gray: `You pay what\'s asked and no more. In my trade that\'s love.`, dark: `The Exchange is talking about you. A price is only as good as the man behind it. Mine is firm.` },
      canalgate: { past: `My husband kept the third lock for twenty years and never took a coin. They gave the lock to a man who takes three. I took over the queue.`,
        belief: `That a lock should be free, and a queue should be short, and neither will be as long as someone profits from them. I feed the carters while they wait. It\'s the only fair part.`,
        reason: `I stay at the lock where he stood. I like to look at the water and know he would have approved. The carters are a good audience.`,
        people: `The new lock-keeper isn\'t a bad man. He\'s only a patient one, and patience has a price. The bargeman who left a cask never came back for it, and I\'m curious why.`,
        war: `A war stops the barges, and the queue grows until it has its own weather. I feed all of them. It doesn\'t make me popular with the Syndicate.`, peace: `In a quiet year the queue is short and the carters talk. I learn the whole river from the back of a cask.`,
        light: `A carter said you paid for a stranger's bowl. The queue remembers that kind of thing.`, gray: `You wait your turn and pay your toll. The lock approves.`, dark: `A carter talked about a fight at the lock. He didn\'t name you. The way he looked at you was a name.` },
      low_docks: { past: `Crane-hand twenty years, then the shoulder went and I took a bar. A bar\'s just a crane that don\'t lift nobody.`,
        belief: `Nobody asks questions and nobody gives names. Only rule on the docks, and the only reason this bar\'s still standing.`,
        reason: `I like the quiet of a room where nobody expects to be known. Some of them are the best company I have had.`,
        people: `The dockers weigh every crate twice: once for the tax, once for what\'s in it. Fella came in asking for names once. Left with a wet coat. River\'s close to the door, see.`,
        war: `A war makes everyone on the docks more careful about what they carry. I make them more careful about what they say.`, peace: `Quiet year, the crates come in on time and nobody\'s sorry. Gets so dull I near enough take up reading.`,
        light: `Nobody says your name, but someone left a coin on the bar and said it was from a friend. I think I know the friend.`, gray: `You come in, you drink, you leave. That\'s the whole of manners on the docks.`, dark: `A man left a coat here, wet, and said it was yours. I haven\'t let anyone claim it.` },
      voldun: { past: `I write down every order before I pour it. It began as a trick to keep the watchers dull. Now it\'s how I think.`,
        belief: `That a list is a prayer you can read back to yourself. I keep two books. The dull one is for the watchers. The other is for the people on it.`,
        reason: `My mother kept a room at Pale Vigil and wouldn\'t come back. I keep a book because one of us has to remember, and she will not.`,
        people: `The watchers read my dull book weekly and thank me for it. Warden Vell leaves chalk in her cup and thinks I don\'t see. My mother says I\'m safer with a pen than a face.`,
        war: `A war makes the lists longer. I write them smaller, and I don\'t read them to anyone.`, peace: `A quiet year is when the book can rest. I read my mother's letters. I cry a little, and then I pour.`,
        light: `Somebody's name was crossed from a list, and I heard it was you. I didn't write that. I won't tell you where I heard it.`, gray: `I have you in the dull book. I think that\'s the best place to be.`, dark: `Your name is in the other book. I won\'t say which one. The first is only for show.` },
      orchard_row: { past: `Lamplighter thirty years, and never once lost a lamp. A man who trims a wick every night knows more about the town than the watch ever will.`,
        belief: `That a good lamp shows you the road, and a bad one shows the road to everyone watching you. I try to keep the good kind.`,
        reason: `I trim every wick in the room, retired or not. An unlit lamp where I can see it\'d spoil my whole day, that would.`,
        people: `The apothecaries buy their herbs from the Synod and sell them back, and nobody asks why the Synod needs so many sleeping draughts. The shrine keeper at Pilgrim's Stair swears nobody touches the lamps.`,
        war: `A war makes the lamps burn longer. I fill them myself. There are people in this town who shouldn\'t be walking in the night.`, peace: `In a quiet year the lamps go out at midnight and I sleep. I forget I was ever worried.`,
        light: `A lamp that was out is lit again. They say you did it. I don\'t know. I like the story.`, gray: `You don\'t draw attention. A good guest is like a good wick: steady, and not much noticed.`, dark: `A lamp went out when you passed. I know it was only the wind. I trimmed it twice.` },
      deepdelve: { past: `My casks are each carved with an oath. My grandmother carved the first. I have not broken one, and I do not mean to be the one who does.`,
        belief: `That an oath is heavier than iron and cheaper to carry. A dwarf who forgets one has forgotten the weight of his own name.`,
        reason: `The pillars hold every oath ever sworn in this hold. Some are crossed out, and nobody will tell me whose. I stay because I want to find out.`,
        people: `The miners at Kettle Stair did not drink my cask, which is a thing that does not happen. My grandmother broke one oath in her life and carved it on her own grave. I wish she had told me why.`,
        war: `A war is an oath with the cost written in blood. I carve more casks. Each one is a promise someone will have to keep.`, peace: `In a quiet year I carve slowly. There is a pleasure in an oath that has not yet been tested.`,
        light: `Miners say a stranger lifted a stuck cask for them and left before the beer. That is an oath of a kind.`, gray: `You keep your word without making a show of it. That is the dwarvish way.`, dark: `A cask I carved came back with a scratch on the oath. I know who it was. I will not name them to you.` },
      sylvan_watch: { past: `I have served dew-wine above these trees for longer than your kingdom has had a name. I am not in a hurry to tell you how long.`,
        belief: `That a thing which grows slowly grows truly. The Wardens like the quick answer. I prefer the one that has had time to root.`,
        reason: `One oak grows beyond the rail. It has taken three hundred years and is not done. I stay to see it finish. It will not be quick.`,
        people: `The watcher at Seedwatch carved my cup before I was born. The Wardens like to say they frightened the axe-man. He was afraid of the quiet, and I think the quiet is the better guard.`,
        war: `Men fight, and the wood notices. It does not change its answer. I serve the wine, and I wait for the quiet to return.`, peace: `In peace the platform is full of small sounds. I could listen to them for another three hundred years.`,
        light: `The trees do not speak of you. That is the highest praise they give.`, gray: `You walk lightly. The wood has not decided about you, and that is as it should be.`, dark: `An axe-man came to the edge of the wood this spring and turned back. Someone like you gave him the idea. I have not forgotten.` }
    };

    const ROAD = { // wanderers: key 'npc:<id>', faction = whose lands they mostly walk
      tobb: { faction: 'crown',
        past: `Tobb is a pedlar. Tobb was a pedlar before the road had its name and will be one after. The pack is taller than I am and heavier than it looks, and I carry it so that other people need not.`,
        belief: `Everyone is a customer and everyone is a story, and a story told twice is a sale. I believe in small prices, honest weights and leaving a place a little happier than it found me. Great folk believe in other things. Tobb sells them spoons.`,
        reason: `Why the road? A shop has one door and one set of faces. The road has every door there is. If a village does not like Tobb, there is another by supper. That is a kind of freedom, even with the strap biting.`,
        people: `I know the Crown towns for their tired faces, and the canal for the counting ones. Wen on the river keeps an honest scale, which is rare. Sister Maren buys needles and never haggles, which is rarer. Hask will not buy, but he will sit with the pack while I eat.`,
        war: `Wars are very good for tin and very bad for customers. The great folk buy everything, then nobody has the coin to buy the rest. Tobb walks round the fighting, because dead customers do not come back.`,
        peace: `Quiet years are for pedlars. The roads fill, the villages want ribbons, and a man can sell a very nearly silver spoon without anyone asking where the silver went. Tobb hopes it lasts, and keeps one eye on the great folk buying.`,
        light: `Tobb hears things on the road, friend. Tobb hears that you have been kind to people who could not pay you back. Tobb finds that very hard to price.`,
        gray: `Tobb hears many things about you and they do not agree. That is usually the sign of someone doing real work. Tobb will keep a spoon back for you, whichever story is true.`,
        dark: `Tobb hears things on the road, and what he hears of you makes him count the exits. Tobb is not judging. Tobb is a pedlar. But even pedlars like to know which way to run.` },
      maren: { faction: 'synod',
        past: `I am a sister of the Synod, and I walk. That is the simple of it. I have a mantle that wants patching, a bag of bread and a habit of asking questions of people who did not ask for any.`,
        belief: `I was taught that magic must be written down to be safe, and I believed it for twenty years. I still believe in care, and in order, and in the Synod's old promise to keep people from harm. I am less sure the order keeps its promise.`,
        reason: `Why do I walk, when I could sit in a chantry and be warm? Because on the road I see the people the writing is done to. A chantry does not show you that. A road does.`,
        people: `Tobb gives me needles and I give him bread, and neither of us admits it is a fair trade. Ysolde sings where I pray, and I think the singing reaches further. Old Wen has never once asked me for a blessing, and I like him for it.`,
        war: `I pray for both sides of any war, and I am told by my superiors that this is naive. Every army is made of someone's child. The sisters who pray only for our side have not spent enough time on the road.`,
        peace: `Peace is when people have time to ask what they believe. I am not certain that is only a blessing. The questions I ask in quiet years are harder than any I asked in loud ones.`,
        light: `They tell me, on the road, that you have been gentle with people who had no power over you. I wrote it in my prayers, where I keep the names I am glad of.`,
        gray: `I hear mixed things about you, and I find I am glad of it. People who are only ever praised have usually only ever been watched. I would sooner pray for someone who has had to choose.`,
        dark: `I will not say what I hear of you. I will say that I walk behind you in my prayers, as I do behind everyone who frightens me, and I hope you hear the footsteps.` },
      hask: { faction: 'broken_banner',
        past: `I was a corporal in the Banner. I held a line at Marrow Ford because I was told to, and I\'m still standing in it, near enough. The coat is what\'s left of the uniform. I keep it so I don\'t forget who gave the order.`,
        belief: `I believe in the man beside you. That\'s all, and it\'s more\'n the Crown ever gave us. Orders lie. A man who stays in the line when it\'s lost can\'t.`,
        reason: `I wander because a deserter sits still at his peril. They look for men like me, in the Marches mostly. The road is slow to catch you if you're slow to be caught. And I like Wayfarer's Rest. Nobody there asks which side I was on.`,
        people: `Tobb keeps my secrets because he doesn't think they're worth anything, and I don't correct him. Wen takes my coin without looking up. I don't know what Maren thinks of me, which is why I like her. There are men at Outlaw's Rest I'd die for. I try not to say so.`,
        war: `A war\'s a place where some other bastard spends you. I\'ve been spent. Whoever calls you to the line, ask what they\'ll do for the men who don\'t come back from it. Then watch what they do.`,
        peace: `Peace is hard on soldiers. The noise stops and the thinking starts. I\'m told it\'s better. I sit with my back to the wall, to be safe, and I go on being a soldier in everything but name.`,
        light: `Men talk at Wayfarer's Rest. Say you stood up for folk who had nobody. I won't say it moved me. I'll say I bought the next round, and I don't buy rounds.`,
        gray: `I hear you\'ve done a bit of this and a bit of that. So did every sergeant I trusted. Don\'t apologise for the muddle. Only for the things you wouldn\'t do again.`,
        dark: `They say things about you at Wayfarer's Rest. I've heard worse said of better men and better said of worse. But you wear it. I know the walk. Watch yourself, friend. I'd hate to be a story you tell.` },
      wen: { faction: 'syndicate',
        past: `Fifty years on this water. Took the oar off my da and I\'ll leave it to nobody, \'cause nobody wants it. I know every bank, every snag, and every man as owes me a fare.`,
        belief: `I believe in the river. It does what it does and don\'t pretend otherwise. I don\'t much hold with anything as claims to be fair, \'cause the river\'s taught me what fair is. It\'s a thing you pay for.`,
        reason: `I stay \'cause somebody must. The cities eat grain and the grain comes down on my boat, or one like it. No ferries, and a good deal of the realm goes hungry. I\'m small. River don\'t care. It\'s still mine.`,
        people: `The counting-houses tell me their business without meaning to. Men talk in boats. Dov Quill keeps a very careful face when he rides with me, which is how I know he\'s worried. Tobb is the only man I have met who tips with something other than advice.`,
        war: `A war means more soldiers on the water and fewer who pay. I take their coin when they have it, and their word when they do not, and the word is worth what it\'s worth. The river takes the dead the same as everyone.`,
        peace: `A quiet year is a thin year for a ferrywoman and a fat one for the cities. I take it as it comes. When nothing is happening the river is the only one still telling the truth, and I enjoy that.`,
        light: `Word comes along the water. Say you did right by folk with no coin to pay you. That ain\'t a thing a river puts a price on, so I\'ll say it plain: well done.`,
        gray: `You\'re a river yourself, it seems. You go where you must and you don\'t claim to be clean. I have no quarrel. A ferryman who judged her passengers would drown.`,
        dark: `I carry what I\'m paid to carry, and I don\'t ask. But the water carries talk too, and the talk says things about you. Pay first, friend. Always pay first.` },
      ysolde: { faction: 'crown',
        past: `I am a singer. I sing in doorways and kitchens and at the edges of wedding feasts. The lute has lost two strings and I have lost the habit of noticing. Songs are not made of strings.`,
        belief: `I believe a song is a way of telling the truth that people can bear. A thing sung is a thing remembered. A thing remembered cannot be quite buried. That is my whole creed, and it has got me thrown out of three taverns.`,
        reason: `I stay on the road because the best verses are in other people's mouths. A story that stays in one village gets polished smooth and wrong. A story that travels gets sharper. I like them sharp.`,
        people: `Sister Maren hums along when she thinks I will not hear. Tobb says he cannot stand singing and has memorised all my verses. Old Wen sings as he poles, badly, and has never admitted it. Everyone on the road is half a song.`,
        war: `Wars make the best songs and the worst singers. Everyone wants the glory verse. Nobody wants the verse about the cold, the hunger and who went home. I sing that one anyway, at the end, when the room is quiet.`,
        peace: `Peace is when people ask for love songs. It is a relief, truly. I only wonder what the grown ones are not singing, and what they are afraid they will remember if they do.`,
        light: `I have a verse about you now. It is not the sort that gets people thrown out of taverns. It is the sort that gets a child a second helping. I do not write many of those.`,
        gray: `I have two verses about you and they will not sit together. I think that is correct. You are a song with a good tune and a doubtful middle. The best sort.`,
        dark: `I tried writing a verse about you and the rhymes would not come. Everything that scanned was cruel. I will not sing it yet. I may, if I hear more.` } };
    const INFO = { // informants: key 'inf:<id>'; they open once you have heard them out
      pell: {
        past: `I\'m a quartermaster, a Crown one. I count stores. Grain, nails, candles, and the rest. Twelve years I\'ve counted for a king nobody has seen, and I do it carefully, because someone ought to.`,
        belief: `I believe in the count. A number doesn\'t care who\'s on the throne. I also believe that if a thing is written down, someone has a duty to read it. I have grown tired of being the only one who does.`,
        reason: `I stay because the stores still need a hand. If I leave, a clerk of no skill takes over, and the wrong thing is counted. And I stay because I want to know how it ends, which isn\'t a good reason, but it\'s the true one.`,
        people: `The stewards don\'t look at me, which suits me. The soldiers at the inn are kind to me and have no idea why I cough. There\'s a clerk at the keep who has been counting longer than I have and says nothing at all. I find that frightening.`,
        war: `In a war the stores go faster than the men. I know exactly how many days the Crown can march before it must borrow, and I\'d give a great deal not to know it.`,
        peace: `Quiet times are when I get to think. That\'s the danger. In a war I count and sleep. In peace I count, and I remember what I counted.`,
        light: `I hear what people say of you. I hope it\'s true. I\'ve been very afraid for a very long time and it\'s a comfort to hear of someone who\'s not.`,
        gray: `I hear you\'ve done good and done harm. I\'m a quartermaster; I know things come out to a balance. I only hope the balance in your case ends where I need it to.`,
        dark: `I hear things of you. I won\'t stop talking, but I\'ll be careful what I say. Please understand. I\'ve been careful for twelve years. It has kept me alive.` },
      iris: {
        past: `I\'m a junior clerk. I copy drafts, I carry ledgers, I\'m invisible. Six years of ink, and I know every hand in the building better than my own. That\'s what happens when you\'re never asked a question.`,
        belief: `I believe the Syndicate runs on trust and that someone is spending it. I believe in books that balance and in knowing who signs them. I didn\'t expect the second belief to be the dangerous one.`,
        reason: `I stay because the desk they gave me is a long way from the books and the books are where the truth is. I\'m learning to read a ledger from across a room. It\'s slow work, and it\'s mine.`,
        people: `Dov Quill is kind to me in the way of a man who has counted my wages. The senior clerks are polite. The porters know everything and are never asked. One of them brought me tea the day after I asked about the mark. I haven\'t forgotten it.`,
        war: `A war is wonderful for the books. Everything is bought, nothing is checked, and the figure in the corner of the page grows. I don\'t say this loudly.`,
        peace: `Quiet is worse. Quiet is when the clerks are asked to be thorough. I have to be so very careful when they\'re being thorough.`,
        light: `They say you\'re a good person. It\'s the first time I\'ve heard that said of someone who also knows how things work. I\'d like to believe both are true.`,
        gray: `I hear all kinds of things about you. That\'s a relief. The only people the Syndicate trusts are those with a mixed account, and the only people I trust are the same.`,
        dark: `I hear you\'re dangerous. I\'ll tell you something. So am I, and I didn\'t know it until I started reading the corners of pages. Don\'t frighten me, please. I frighten easily.` },
      aldric: {
        past: `I am a novice. I was given to the Synod young and taught to read, which is more than most. I fetch and carry for the senior sisters and brothers, and I do not talk, because nobody has asked me to.`,
        belief: `I was taught that magic is a debt owed to the people it might harm. I believe that. I believe we owe a great deal. I am just no longer certain we are paying it to the people we think.`,
        reason: `I stay because I made vows, and because I wish to know. If I leave I will never find out what I carried. If I stay I may find out, and then I may not be able to stop knowing.`,
        people: `The sisters are kind to me and the brothers are strict. There is an old brother who weeps at evening prayer and will not say why. I used to think that was devotion. I am less certain now.`,
        war: `In war the chantries fill with the hurt and the orders go out faster. I carry a great many papers in a war. I do not read them. I am learning I should.`,
        peace: `In quiet times the chantry is as it always was. I find that I am the one who has changed, and I do not know how to be changed in a place built not to.`,
        light: `They say you are kind. I wish to be kind and I do not know how, with what I carry. If you are kind and know things, then it is possible. Thank you for that.`,
        gray: `They say you are a mixture. I am a novice and not much good at mixtures, but I have noticed that the people who are certain are seldom the ones I trust.`,
        dark: `They say you have done terrible things. I wonder if I would know if someone had done terrible things to me, by writing it down. I wonder what the ledger would say about you.` } };
    const REG = { // the twelve tavern regulars: key 'reg:<id>'
      penner: {
        past: `Twenty years I counted tithes for the Crown. Every sack, every tally-stick, every farmer's face when I told him the number. Then I retired, and found out that dice are honest in a way tithes never were.`,
        belief: `A number is a promise someone is trying to break. Count it twice. Count it again when they tell you not to. I believe in sums that add, and in cups wagered and paid.`,
        reason: `I sit here because Harrow Farms is where the tithes came in and I can\'t stop listening for the carts. And because my wife thinks I\'m at the temple. Don\'t tell her. She thinks I\'m very devout.`,
        people: `The farmers still tip their caps to me, God help them, as if I might raise their tithe from this stool. The keeper never asks for the tab. I have a bet with her on how long that lasts, and I\'m losing.`,
        war: `A war is a tithe collected in sons. I know what the Crown can raise and I know what it\'ll promise, and the two numbers don\'t meet. Somebody will be asked for the difference.`,
        peace: `Quiet years are when the Crown counts its soldiers like tithes and finds the sums fine. They aren\'t fine. They\'re only quiet. I have a bet on how long.`,
        light: `They say at the barn road that you did right by folk with nothing to give you for it. I haven\'t won a bet on a person in years. I\'ll bet on you.`,
        gray: `Your account has entries on both sides. Good. An account with only one side is a lie someone is afraid of. I\'ll wager you know exactly what you owe.`,
        dark: `I counted for the Crown for twenty years and I never once saw a sum that came out as high as the one people mutter about you. I\'ll bet it\'s exaggerated. I won\'t bet much.` },
      gadd: {
        past: `I was nearly a knight. Third in my year at the Keep, and that was a fine place to be, third of three. I came home with a sword that doesn\'t fit and stories that do.`,
        belief: `A knight keeps faith. That\'s the whole of it, whatever they tell you in the yard. You keep it with the poor man and the lord, and you don\'t drop it, even if it\'s heavy.`,
        reason: `Kingsway Cross is where roads meet, and I thought a knight might find work where roads meet. So far I have found a bench and a very patient keeper. I\'m still hoping.`,
        people: `The carters are kind and call me Sir Rowan to be funny. I have started answering to it to be braver. The keeper says I should stop. I\'m considering her advice, slowly.`,
        war: `A war is where a knight is meant to be. I want to go, and I\'m terrified, and I have decided those two feelings can sit at the same table.`,
        peace: `Peace is hard on someone waiting to be needed. I practise at dawn where nobody can see. I don\'t drop the lance now. Not often.`,
        light: `They say you\'re what a knight is meant to be and doesn\'t require a horse. I\'ve been telling people that I know you. I do not, yet. I\'d like to.`,
        gray: `They say you do hard things for reasons you keep to yourself. At the Keep that would have been called wisdom or treachery depending on who was watching. I\'m learning to hold both.`,
        dark: `I\'ve heard what they say. I don\'t believe all of it, or I wouldn\'t still be sitting here. But I\'ll admit I check the door when you stand up.` },
      hesk: {
        past: `I\'m an under-clerk. I keep the books of people who could afford to keep their own. My own accounts, I confess, are a matter of slates and hope.`,
        belief: `I believe a ledger is a kind of honesty. It says what is, not what ought to be. The Syndicate understands that better than the Crown, which is why I\'m still here, and why I\'m still poor.`,
        reason: `I stay at Stonebridge because it\'s on every road and every debt passes over it. Sitting here, I can see who owes whom. It\'s the only education the Syndicate ever gave me.`,
        people: `The factors upstairs call me Hesk the Slate, which is unkind but accurate. There's a clerk at Mercers' Row who once lent me a pen and has never let me forget it. I'll repay it one day, with interest.`,
        war: `War is good for ledgers and bad for everything else. The factors smile, the clerks stay up late and nobody asks what the numbers are for. I\'m afraid of what I\'ll be asked to write.`,
        peace: `Quiet years are when the books are audited. Everyone in the building goes pale on the same afternoon. I have learned to be absent for it.`,
        light: `Your name is spoken kindly upstairs, which is rare. I made sure it got there. A good word costs nothing, but you have to be willing to spend it.`,
        gray: `You\'re in a great many books and not all of them agree. In the Syndicate that\'s considered a sign of a serious person. I put you down as serious.`,
        dark: `I keep your name in a book I don\'t show anyone. Not because I think ill of you. Because I have learned that what\'s written about a person isn\'t always what they did, and I\'d like to be certain.` },
      goodbarrow: {
        past: `Forty years running grain down the river, and some of it was grain. That\'s all I\'ll say before the third hand of cards.`,
        belief: `A barge is a small world. You trust the pole, the river and the man who loads it, in that order. I trust people who lose well.`,
        reason: `The landing is where everyone lies and everyone listens. I lose at cards on purpose so they feel clever, and a clever man talks. It\'s a gentler trade than the river, and it pays in news.`,
        people: `Old Wen at the ferry and I haven\'t spoken in years and understand each other perfectly. The loaders bring me whatever they shouldn\'t have seen. I\'m a grandmother to a great many thieves.`,
        war: `A war is the best season for the river and the worst for the people on it. Everyone wants grain, nobody wants to carry it, and the soldiers don\'t pay. I keep my cargo legal and my mouth closed.`,
        peace: `Peace is when the books get checked. Honest grain is slow and the other sort is quick. I\'ve been honest for most of forty years, and I\'d like the other sort to know that.`,
        light: `Word comes down the river faster than the barges. They say you kept faith with people who couldn\'t pay you for it. I\'ll lose at cards to you tonight, and you\'ll know I mean it.`,
        gray: `You and I are the same sort, I think. We carry what we\'re paid to carry and we look the other way as much as we have to. I don\'t hold it against you.`,
        dark: `I heard something about you from a loader. I don\'t repeat what I hear from loaders. But I did, for the first time, put my cargo under a cloth.` },
      tace: {
        past: `I read for a living. Eleven years copying books for the Synod, in a cold room with a candle that went out whenever I got interested. Then I read one that wasn\'t for copying.`,
        belief: `A page isn\'t dangerous. The wish to keep it from being read is. I believe in reading everything once and burning nothing, though I was taught the opposite with great sincerity.`,
        reason: `I sit with my back to the lamp because the Rest is where scholars wait for something to happen. My face is in a certain book and I\'d like to stay out of it. A tavern is a very good place to be forgotten.`,
        people: `The bookseller on Scriptorium Row sells me blank pages and asks nothing, and that\'s a friendship. The keeper brings my cup without a word. A woman I once knew uses green ink. I hope she still does.`,
        war: `A war burns libraries first, and the people who burn them are rarely sorry. I have a small bag of pages I carry, in case. It\'s heavier than you\'d think.`,
        peace: `In quiet times the Synod catalogues. It\'s the most frightening thing it does. A catalogue is a list of what may be known, and I\'ve seen the margins where it\'s crossed out.`,
        light: `I\'ve heard you\'re kind to people who can\'t repay you. I have started reading again because of someone like that. It\'s a small thing and it\'s the whole thing.`,
        gray: `I hear you\'ve made hard choices and haven\'t explained them to everyone. I don\'t need you to. A scholar learns that most of what matters is in the margin.`,
        dark: `I read something once that I shouldn\'t have, and I learned that a person can be dangerous without being wrong. I don\'t know which you are. I\'d sooner find out from a distance.` },
      anwin: {
        past: `I grow what the Synod tells me to, and a little honey it does not know about. I have been in the Gardens since I was a boy and I know every plant by the sound it makes when it is picked.`,
        belief: `A garden is the only kind of order I trust. You tend it, it grows, and it does not claim to know better than you do. I wish the rest of the Synod worked that way.`,
        reason: `Why stay? Because someone must hold the gate when the others forget what it is for. And because a bee that has found its hive does not look for another one.`,
        people: `The wardens do not look at the gardener, which is why I see so much. The old brothers talk when they think I am asleep. The novices send me their questions and I send back mint, which is not an answer but is always welcome.`,
        war: `In a war the infirmary wants twice the willow-bark and three times the sleep. I grow what they ask. I have started to wonder how much of the sleep is for the wounded.`,
        peace: `In the quiet the Gardens go on as they always did, and I would like to think that is a comfort. Some mornings I find that it is only a habit.`,
        light: `The bees tell me things. Lately they say you are a good person to work near. I do not argue with bees.`,
        gray: `A good gardener knows that the best soil is a mixture, and that nothing grows in a place with no rot. I would say the same of a person.`,
        dark: `I leave a jar of honey on the bar for most people. I have decided to leave one for you anyway. I think honey is a very good thing to do, if you are afraid of someone.` },
      hatch: {
        past: `I was a sword. Hobb's Reach hires them every spring and buries some every autumn. When my knees went, I stayed on as the one who sings at the buryings.`,
        belief: `The Banner is the men beside you. That\'s its whole creed, and it\'s enough, and it\'s more than any lord ever offered. A song is how you keep them.`,
        reason: `I stay because someone should be here when the Banner comes back from a bad season. I\'ll sing for the ones who do not. The tune matters. It\'s the last thing anyone does for them.`,
        people: `The young ones ask me for the filthy verses and I give them the true ones. The Reach keeper pours without being asked. There's a man at Outlaw's Rest who knows all the words I have changed, and I won't name him.`,
        war: `War again. The Banner marches to a tune I wrote, and I\'d rather it did not. Every soldier thinks the song is about the glory. It\'s about the ones who stay behind.`,
        peace: `Peace is when I get to sing the whole of the old song. The Crown's version has the better tune. Ours has the truth in it. I sing both and see who remembers which.`,
        light: `The lads say you counted the dead without being asked. I didn\'t think anyone still did. I\'ll put you in a verse, if you like. A short one.`,
        gray: `I have buried men who did good things for bad reasons and bad things for good ones. I put them in the same song. I\'ll put you there too, when the time comes, and I\'ll sing it fair.`,
        dark: `The lads tell me stories, and I don\'t like some of them. But a sword is a sword. I have sung over worse men and I\'d sing over you. I\'d rather not have to.` },
      nebb: {
        past: `I\'ve poached every wood in the Marches and been caught in half of \'em. Got a scar for each time, a story for each scar, and a wife as left, though that\'s a different story.`,
        belief: `A wood belongs to whoever treats it best. The lords say they own it. The deer say different, and I\'ve always listened to the deer.`,
        reason: `Driftmoor\'s the last good ground afore the Marches go sour. Me knees won\'t carry me further, and a poacher without his knees is just a man with a long tale and no way to prove it.`,
        people: `The farmhands reckon I\'m a drunk. The keeper knows I\'m a drunk with a compass. Lad from the next farm follows me about asking after the hart, and I\'m learning him which way to walk so as not to be seen.`,
        war: `A war ruins a wood. Soldiers eat what they find and burn what they cannot. I have hidden in more woods than they have marched through, and I\'ve seen a hart run from the fire.`,
        peace: `Peace is when the lords come back to hunt and the poacher has to be clever again. I find I enjoy it more than I should.`,
        light: `I hear you let a poor man pass with a hare in his coat and said nothing. That\'s the oldest courtesy in the Marches. I have a story I\'ll tell you, for it.`,
        gray: `I hear you\'ll do a thing for a price and a thing for nothing and not tell which is which. That\'s how a poacher has to live. You and I\'d get on in a wood.`,
        dark: `I don\'t tell the hart to a person who may shoot it. I think I\'ll keep it for another year. It\'s nothing against you. It\'s an old tale and an old hart and I\'m very fond of both.` },
      kettleborn: {
        past: `I carve runes. I used to carve oaths, until I carved one wrong. One cut too deep, and a hall fell on a clan that trusted me.`,
        belief: `A rune is a promise you can see. Once it is cut it is true, whatever you meant. That is the whole terrible beauty of it, and why I do not trust anyone who carves lightly.`,
        reason: `Stonehearth is where I can hear the work being done. If I go further I will have to explain myself to someone, and I have not got that far. I carve small things now. I am practising meaning what they say.`,
        people: `The clan sends me a cask, now and then. No note. I do not know whether it is forgiveness or a reminder. A young smith watches my hands when she thinks I cannot see, and I have decided to let her.`,
        war: `A war needs runes on every blade. I cut them and I do not sleep. If one says too much, a hundred men trust a thing it cannot do.`,
        peace: `Quiet years are for oaths. People come to be sworn, and wed, and bound, and I have to refuse most of them. I have learned to ask what they mean before I ask what they want.`,
        light: `Word comes down from the clanhold. They say you keep your word when it costs you. I would carve that for you, if I were still carving oaths. I may. Small.`,
        gray: `I hear you have broken a promise and kept one in the same week. I know the feeling. A rune does not forgive and neither does a stone. I find that people sometimes do.`,
        dark: `A broken oath is written under the Oathstone and kept. Remember that. I have been reading my own, and it is not shorter for the years.` },
      larkspur: {
        past: `I am a wood elf of Tanglewick. I can shoot, climb and be quiet, which the Wardens say is the only useful thing about me. I have never seen a city, though everyone I meet has.`,
        belief: `I believe the Wardens are right about most things and wrong about one. They say the world outside is loud and short-lived. I think that is exactly why you should go and see it.`,
        reason: `I stay because I have not yet been brave enough to go. I come to the tavern to talk to people who have. It is the nearest thing to travelling I can manage without leaving my chair.`,
        people: `The Wardens are kind to me in the way of people who have made up their minds. My cousin thinks I am a fool and brings me honey every spring. The keeper lets me count the buttons on strangers' coats, which is silly, which I enjoy.`,
        war: `I have heard of wars and they sound very large. Every account I get is different. I would like to see one, to know which was true. I would also like not to.`,
        peace: `The quiet is pleasant. I wonder if it is only quiet here. Do cities have quiet? I will have to ask someone who has been, and listen.`,
        light: `People say you are good. I have a button for people who are, and I do not part with them. I will give you one when I know you better. It is a very good button.`,
        gray: `People tell me you do things I would not like and things I would love, and they will not say which is which. I think that is what a person is, outside the trees. I would like to see that.`,
        dark: `I have started to hear things about you. I want to ask whether they are true. I think I want to know more than I want to be afraid. That surprises me.` },
      emberlip: {
        past: `I am Ghazra Emberlip and I keep the stories the Legion would rather burn. The Ash-Speakers count what the wins cost. Somebody has to keep the other ledger.`,
        belief: `A story is a debt. You owe it to the people in it. I believe in telling it whole, with the cost in the last verse, even when the room would prefer the first one.`,
        reason: `Stilt Market is where everyone stops and nobody stays. I sit still and the stories come to me, and I arm-wrestle them for the rest. A teller who is not strong is only a talker.`,
        people: `The Legion sends me a captain now and then to ask for a victory song, and I give it with the cost in. An old woman at Grainpit knows the end of a story I only know the start of. I have been sending travellers to her for years.`,
        war: `War. The Legion will win something and burn something, and I will write down both. I would write down a great deal more if anyone would stay to hear it.`,
        peace: `In the quiet times people do not want the cost. They want the song. I give them the song, and I leave the cost on the bar where they may pick it up later.`,
        light: `They tell stories of you at the market. Strange ones, with an ending a child would like. I have put one in my ledger and I will not tell you which.`,
        gray: `I have a great many stories of you. They do not agree. I have decided to keep them all. A person is not one story, and I am not a teller who needs a tidy ending.`,
        dark: `I have a story about you and the cost is in the last verse and it is a long one. I will not tell it yet. But I have it, and I keep what I have.` },
      sootwhistle: {
        past: `I am an inventor. I have singed eyebrows and a bag that ticks. The Cartel bought three of my inventions. Two worked. They bought the third one too, and that is the one that worries me.`,
        belief: `A thing works until it does not. I believe in testing it somewhere far from the people you like. I also believe that if you invent a thing, you owe the world the knowledge of what it does.`,
        reason: `I stay at Marshlight because the fen-gas is good and the neighbours have stopped complaining. Mostly. I have been told to keep the experiments to the east side, where there is more fen.`,
        people: `The hedge-witch at Reedwife sells me jars and does not ask what for, which is the best sort of friend. The Cartel sends a polite clerk who counts my inventions and goes pale. I like him a great deal.`,
        war: `A war loves a bright idea and does not ask whether it will go off. I turn down most of the big orders. The ones I take keep me awake. I am small and I am responsible for a great deal of noise.`,
        peace: `In a quiet year nobody buys, and I am free to invent for no reason at all. This is when the whistling things happen. I find them most satisfying.`,
        light: `They say you do the sensible thing even when it is dull. I would like to meet more of those. I have a new thing that whistles. I will show it to you, from a safe distance.`,
        gray: `They say you are not sure whether what you do is right. I find that very comforting. The people who are sure are the ones who put my third invention to use.`,
        dark: `I have heard of you, and I am sitting a little nearer the door. I am not saying anything. I am only saying that my bag ticks, and I have not yet worked out how to stop it.` } };
    const TOPICS = [{ id: 'past', label: 'Ask who they are', kind: 'figure', need: 0, tag: 'on who they are' }, { id: 'belief', label: 'Ask what they believe', kind: 'ideal', need: 0, tag: 'on what they hold to' },
      { id: 'reason', label: 'Ask why they stay', kind: 'figure', need: 1, tag: 'on why they stay' }, { id: 'people', label: 'Ask about the people around here', kind: 'view', need: 1, tag: 'on the people around them' },
      { id: 'war', label: 'Ask what they want from the war', kind: 'ideal', need: 2, tag: 'on what they want from the war', alt: 'peace', altLabel: 'Ask what they want of these quiet times', altTag: 'on what they want of the quiet years' }];
    const slug = n => n.toLowerCase().replace(/[^a-z]+/g, '_').replace(/^_|_$/g, ''), loreId = (name, t) => 'folk_' + slug(name) + '_' + t;
    const FOLK = {}; // key -> { key, name, desc, faction, text, kind }
    Object.keys(KEEP).forEach(id => { const K = C.KEEPERS[id]; if (!K) return; const f = C.defaultOwner(id);
      FOLK['keeper:' + id] = { key: 'keeper:' + id, kind: 'keeper', at: id, name: K.name, desc: K.desc, faction: D.factions[f] ? f : null, text: KEEP[id] }; });
    Object.keys(ROAD).forEach(id => { const N = C.NPCS[id]; if (!N) return; FOLK['npc:' + id] = { key: 'npc:' + id, kind: 'wanderer', id, name: N.name, desc: N.desc, faction: ROAD[id].faction, text: ROAD[id] }; });
    Object.keys(INFO).forEach(id => { const I = C.INFORMANTS[id]; if (!I) return; FOLK['inf:' + id] = { key: 'inf:' + id, kind: 'informant', id, name: I.name, desc: I.desc, faction: I.faction, text: INFO[id] }; });
    Object.keys(REG).forEach(id => { const R = C.REGULARS[id]; if (!R) return; const f = R.faction || C.defaultOwner(R.at); FOLK['reg:' + id] = { key: 'reg:' + id, kind: 'regular', id, at: R.at, name: R.name, desc: R.desc, faction: D.factions[f] ? f : null, text: REG[id] }; });
    Object.values(FOLK).forEach(P => TOPICS.forEach(t => [[t.id, t.tag], t.alt ? [t.alt, t.altTag] : null].filter(Boolean).forEach(([k, tag]) => {
      if (P.faction) C.LORE[loreId(P.name, k)] = { id: loreId(P.name, k), faction: P.faction, kind: t.kind, depth: 0, text: P.name + ', ' + tag + ': "' + P.text[k] + '"' }; })));
    const store = st => { const w = st.world; if (!w.folk || typeof w.folk !== 'object' || Array.isArray(w.folk)) w.folk = {}; ['know', 'said'].forEach(k => { if (!w.folk[k] || typeof w.folk[k] !== 'object' || Array.isArray(w.folk[k])) w.folk[k] = {}; }); return w.folk; };
    const know = (st, key) => { const f = store(st); if (!f.know[key] || typeof f.know[key] !== 'object') f.know[key] = {}; const k = f.know[key]; if (!k.topics || typeof k.topics !== 'object') k.topics = {}; return k; };
    const day = st => Math.max(1, st.world.day | 0), TIERS = C.TAVERN2.tiers.map(t => t.id);
    const warOn = (st, f) => !!f && Object.keys(D.factions).some(x => { try { return x !== f && !(C.fallen && C.fallen(st, x)) && C.relAtWar(st, f, x); } catch (e) { return false; } });
    const here = (st, P) => { const loc = st.world.location; return P.kind === 'keeper' ? !!C.folkAt(st, loc) && P.at === loc : P.kind === 'wanderer' ? C.npcAt(st, loc).some(n => n.id === P.id) : P.kind === 'regular' ? (a => !!a && a.id === P.id)(C.regularAt(st, loc)) : C.informantAt(st, loc).some(n => n.id === P.id); };
    const trustOf = (st, P) => P.kind === 'keeper' ? Math.max(0, TIERS.indexOf(C.familiarTier(st, P.at).id)) : P.kind === 'wanderer' ? (m => m >= 3 ? 2 : m >= 1 ? 1 : 0)((st.world.npcMet || {})[P.id] || 0) : P.kind === 'regular' ? (m => m >= 3 ? 2 : m >= 1 ? 1 : 0)(((st.world.tvRegs || {})[P.id] || {}).step || 0)
      : (a => a && a.stage >= 1 ? 2 : 0)(C.informantAt(st, st.world.location).find(x => x.id === P.id));
    const whereOf = (st, P) => P.kind === 'keeper' ? P.at : st.world.location;
    const word = (st, P) => P.kind === 'keeper' ? C.familiarTier(st, P.at).word : P.kind === 'wanderer' ? ['a stranger to them', 'a face they know', 'a friend of the road'][trustOf(st, P)] : P.kind === 'regular' ? ['a stranger to them', 'a face they know', 'one of their own'][trustOf(st, P)] : trustOf(st, P) ? 'someone they have chosen to trust' : 'a stranger to them';
    function memory(st, P) { // how your deeds add up, anywhere: a tavern hears of all of it
      let li = 0, gr = 0, da = 0; ['crown', 'syndicate', 'synod', 'broken_banner', 'hearthwatch', 'realm'].forEach(f => { const a = C.lean(st, f); li += a.light; gr += a.gray; da += a.dark; });
      if (li + gr + da < 3 || trustOf(st, P) < 2) return null; const key = li - da >= 3 ? 'light' : da - li >= 3 ? 'dark' : 'gray', k = know(st, P.key), d = day(st);
      if (k.memo && k.memo.key === key && d - k.memo.day < 30) return null; k.memo = { key, day: d }; return P.text[key];
    }

    // ---- the API ----
    C.folkAt = function (st, id) { // who at this place has topics (a written keeper, while they still keep it)
      if (!st || !st.world || st.world.location !== id) return null; const P = FOLK['keeper:' + id], K = P && C.keeperOf(st, id); if (!P || !K || !K.hand) return null;
      return { key: P.key, name: P.name, desc: P.desc, word: word(st, P) };
    };
    C.folkPeople = function (st, id) { // the wanderers and informants at this place today
      if (!st || !st.world || st.world.location !== id) return []; return Object.values(FOLK).filter(P => P.kind !== 'keeper' && here(st, P)).map(P => ({ key: P.key, name: P.name, kind: P.kind, word: word(st, P) }));
    };
    C.folkTalk = function (st, key) { const P = FOLK[key]; if (!P || !here(st, P)) return null; const f = store(st), d = day(st);
      if (!f.said[key] || f.said[key].day !== d) f.said[key] = { day: d, memory: memory(st, P) };
      return { name: P.name, desc: P.desc, word: word(st, P), memory: f.said[key].memory, topics: C.folkTopics(st, key) }; };
    C.folkTopics = function (st, key) {
      const P = FOLK[key]; if (!P || !here(st, P)) return []; const k = know(st, key), tr = trustOf(st, P), war = warOn(st, C.factionOwner(st, whereOf(st, P)) || P.faction);
      return TOPICS.map(x => { const open = tr >= x.need; return { id: x.id, label: x.alt && !war ? x.altLabel : x.label, done: !!k.topics[x.id], open, need: open ? null : P.kind === 'informant' ? 'They will say more once you have heard them out' : P.kind === 'wanderer' || P.kind === 'regular' ? (x.need === 1 ? 'They do not know you yet' : 'They will say more when they know you well') : x.need === 1 ? 'They do not know you well enough yet' : 'They will say more when you are a regular here' }; });
    };
    C.folkAsk = function (st, key, topic) {
      const P = FOLK[key], tp = P && C.folkTopics(st, key).find(x => x.id === topic); if (!tp || !tp.open) return null; const T = TOPICS.find(x => x.id === topic), k = know(st, key), first = !k.topics[topic];
      const war = warOn(st, C.factionOwner(st, whereOf(st, P)) || P.faction), id = T.alt && !war ? T.alt : topic; k.topics[topic] = day(st);
      const lr = P.faction ? C.learn(st, loreId(P.name, id), 'Told by ' + P.name) : null;
      return { name: P.name, label: id === T.alt ? T.altLabel : T.label, text: P.text[id], learned: !!(lr && lr.ok), first };
    };
    { const rp0 = S.repair; S.repair = function () { const r = rp0.apply(this, arguments), st = r && r.state; if (st && st.world && st.world.folk !== undefined) store(st); return r; }; }
    C.FOLK = FOLK; C.FOLK_TOPICS = TOPICS;
    C.validateFolk = function () {
      const p = [], bad = /\b(Moot|light|gray|grey|dark)\b/i;
      Object.keys(KEEP).forEach(id => { if (!C.KEEPERS[id]) p.push('keeper text for ' + id + ': no keeper'); });
      Object.keys(ROAD).forEach(id => { if (!C.NPCS[id]) p.push('wanderer text for ' + id + ': no wanderer'); });
      Object.keys(C.NPCS).forEach(id => { if (!ROAD[id] && id !== 'dov') p.push('wanderer ' + id + ': no dialogue'); });
      Object.keys(REG).forEach(id => { if (!C.REGULARS[id]) p.push('regular text for ' + id + ': no regular'); });
      Object.keys(C.REGULARS).forEach(id => { if (!REG[id]) p.push('regular ' + id + ': no dialogue'); });
      Object.keys(INFO).forEach(id => { if (!C.INFORMANTS[id]) p.push('informant text for ' + id + ': no informant'); });
      Object.keys(C.INFORMANTS).forEach(id => { if (!INFO[id]) p.push('informant ' + id + ': no dialogue'); });
      Object.keys(C.KEEPERS).forEach(id => { if (!KEEP[id]) p.push('keeper ' + id + ': no dialogue'); });
      Object.values(FOLK).forEach(P => { ['past', 'belief', 'reason', 'people', 'war', 'peace', 'light', 'gray', 'dark'].forEach(k => { const t = P.text[k]; if (typeof t !== 'string' || t.length < 30) p.push(P.name + ' ' + k + ': missing or short'); else if (bad.test(t.replace(/lightly|light-/gi, ''))) p.push(P.name + ' ' + k + ': reserved word'); });
        if (!P.faction) p.push(P.name + ': no faction for the dossier'); else TOPICS.forEach(t => [t.id, t.alt].filter(Boolean).forEach(k => { if (!C.LORE[loreId(P.name, k)]) p.push(P.name + ' ' + k + ': no lore'); })); });
      return p;
    };
    return true;
  }
  if (!go()) { let n = 0; (function wait() { if (go()) return; if (++n < 400 && typeof setTimeout === 'function') setTimeout(wait, 25); })(); }
})();
