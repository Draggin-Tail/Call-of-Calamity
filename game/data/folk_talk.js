/* Beyond the halls: topics and memory for the people of the road and the taverns (design/faction_life_dialogue.md). Needs taverns.js
   (C.keeperOf, C.familiarTier), campaign.js (C.LORE, C.learn, C.lean) and relations.js (C.relAtWar).
   - Phases 1 and 2 (this file): the 15 written tavern keepers, the wanderers (not Dov, who has hall talk) and the three informants. A wanderer opens with how often you have spoken; an informant opens once you have heard them out. Five topics, opened by how well the house knows you: who they are and what they
     believe (a stranger), why they stay and the people around them (a known face), what they want from a war, or of the quiet years when
     none is running (a regular). A regular or friend of the house also hears a line about how your deeds add up, said once and again only
     when the picture changes or a month passes. What you hear goes into the dossier of the faction that holds the place.
   - Later phases add the wanderers, informants and regulars to the same registry (C.FOLK).
   Keepers who changed hands (a built keeper) have no topics. State: st.world.folk { know: { key: { topics, memo } }, said: { key: { day, memory } } }. */
(function () {
  function go() {
    const C = window.GAME_CAMPAIGN, S = window.GAME_SAVE, D = window.GAME_DATA;
    if (!C || !S || !D || !C.keeperOf || !C.familiarTier || !C.KEEPERS || !C.TAVERN2 || !C.learn || !C.lean || !C.relAtWar || !C.LORE || !S.repair) return false;
    if (C.FOLK) return true;
    // ---- the written keepers: past, belief, reason, people, war, peace, and a memory line for each way you can be remembered ----
    const KEEP = {
      crown_keep: { past: `My husband made helms. I pour for the men who wear them. I know a knight by how he sets down a cup before I know his name.`,
        belief: `That small beer and a clean table do more for a keep than a banner. Men fight for the place they eat. I make sure they eat.`,
        reason: `Ferrant's tools are upstairs, and his stories are down here, and I am the only one who tells them. If I leave, they go quiet. I will not do that to him.`,
        people: `The lords argue upstairs and come down to argue about the bill. The squires kick the benches and break nothing on purpose. Captain Harte drinks water and tips like it was wine.`,
        war: `A war fills the left side of the room with knights and the right with squires who will not see spring. I water the beer less. It is the only thing I can do.`, peace: `In a quiet year the knights tell me the same four stories and I laugh at all of them. It is my favourite season. Do not tell the squires.`,
        light: `Squires say you stood a round and did not make them thank you. Sit nearer the fire.`, gray: `Word is you pay your tab and say little. Knights like that in a stranger. Squires do not.`, dark: `A squire told me what you did on the road. I poured him a second cup. I will pour you one, too, and watch your hands.` },
      rivermeet: { past: `A ferryman's son, and the tap is where the ferry ends. I have poured for everyone who ever crossed in a hurry. They all drink faster than they row.`,
        belief: `That the river is the only honest thing in the Crownlands. It goes where the land lets it and takes nobody's side. I try to run the tap the same way.`,
        reason: `My father taught me the crossing. When he died, nobody took the tap but me. A ferryman's son who leaves the water is just a man who drinks.`,
        people: `My sister says everything is fine, and my nephew is working the fields and writes none of it. The tax-men count carts. Nobody counts the fish, and the fishers like it so.`,
        war: `War closes the far bank, and then the river is just a wall. I keep the tap open for whoever can still get across.`, peace: `Quiet years, the ferry runs full and nobody hurries. I get to listen to the whole of a story.`,
        light: `The ferrymen say you tipped them and talked about the weather. My father would have liked you.`, gray: `You cross and pay and go. A good passenger. I do not know you, which is how a ferry works.`, dark: `A ferryman told me what you left on the far bank. He did not say it twice. Neither will I.` },
      crownwatch_inn: { past: `I came up serving lords' men, and learned which ones watched the room and which watched each other. After that I could not stop noticing, and it became a living.`,
        belief: `That a room is safest when everyone in it thinks someone else is the spy. I keep it that way. A calm inn is a well-managed fear.`,
        reason: `The lords are afraid of each other, and the inn is where they are afraid together. Every night is a lesson. I would hate to stop learning.`,
        people: `The spies drink least and pay best. Three lords have asked me who I really work for, and I told each the truth. I am fond of the Crown's captains. They never ask.`,
        war: `War is wonderful for the inn and terrible for the town. Every spy in the Crownlands wants a table. I keep a list. Please do not ask who is on it.`, peace: `In quiet years the spies grow bored and start to talk. It is the only time I learn anything I did not already know.`,
        light: `You were kind to a stranger and did not ask for it back. A spy remarked on it, and he does not remark.`, gray: `You are the sort I cannot read. I have decided that is a compliment.`, dark: `They say your name in the corner where the lords' men sit. I would rather they did not. A guest should be forgotten.` },
      heralds_cross: { past: `I chalk the law on a slate behind the bar. I began as the herald's boy and ended up the one who remembers what was said. It is a better trade than shouting.`,
        belief: `A proclamation is a promise the Crown makes to itself. Someone must hold it to it. I do, with chalk.`,
        reason: `If I stop writing, the next proclamation will be the first that nobody can check. It is a small thing and I am very stubborn about it.`,
        people: `The herald reads at noon and by one they are arguing in here. Young Wat Corley practises on the empty bench. A pedlar bought my spare chalk and has not been seen since.`,
        war: `A war has more proclamations and fewer people to read them. I write them smaller. The slate is full by noon.`, peace: `Quiet years, the slate is clean by evening and I wipe it with something close to joy.`,
        light: `The herald says you listened to a proclamation to the end. It was a long one. I will take your word you meant it.`, gray: `You come, you read the slate, you go. A very good customer, and a very dull one.`, dark: `I have a line about you on the slate. I have not decided whether to wipe it.` },
      pilgrims_well: { past: `I came here for the water, and stayed because the ale was better. The well has never held a grudge. I try to follow it.`,
        belief: `That a well belongs to whoever is thirsty. The Crown can have a tax on the water when it can draw it with its own hands.`,
        reason: `On Longnight I fish the coins out and buy bread for the ones who never get any. If I leave, nobody will. Pilgrims do not think of that.`,
        people: `The shepherds at Sheepfold are too proud to come down and too poor to stay. I take them bread and say it is spare. The Barrow is up the hill, and I do not like its locks.`,
        war: `More pilgrims come in a war. They are afraid, and they pray, and I find them water. It is the least I can do, and the most I know.`, peace: `In a quiet season the well is full of laughter and I hardly know what to do with myself.`,
        light: `Sheepfold's shepherds say the bread came with a stranger who did not say where from. I did not ask. I thank you.`, gray: `You drink, you leave a coin, you go. The well takes that, too.`, dark: `Pilgrims tell me things. Yours is not a name I would put in the well.` },
      wheatvale: { past: `The reeve's sister, and the one who can add. I keep the tavern because it is the only place in Wheatvale where the numbers say what they are.`,
        belief: `That a village is honest when its rolls are. Forty households on paper and thirty-one under roof is not a village. It is a theft with a lamp.`,
        reason: `My brother signs what he is given. Somebody must read it first. That is me, and the rest is soup.`,
        people: `My brother means well and signs without looking. The reeve at Millstream has not answered my letter. The grain has legs, and I know whose.`,
        war: `A war makes everything count twice. The levy comes, the rolls swell, and nobody checks. It is the most profitable season for theft.`, peace: `Quiet years I can audit the village in a week. I do. Nobody thanks me, and the rolls are cleaner.`,
        light: `Someone told me you looked at the real roll before you signed. That is the first sensible thing I have heard this year.`, gray: `You ask few questions, and the ones you ask are right. I would hire you to read for me.`, dark: `A man at the market said you signed without looking. I hope he was lying about the rest.` },
      wayfarers_rest: { past: `Thirty years of other people's contracts and my own knees. I took the last one that paid and ended up hiring out the young. They think I am generous. I am only sitting down.`,
        belief: `That a contract is a promise with a price, and you honour both. I have been paid late, and never reneged.`,
        reason: `I like to see a boy come back from his first job with the same number of fingers. It is worth the work.`,
        people: `The Banner's lads drink here under other colours, and I do not ask. I keep count of who leaves together. I left something in the wall at Carrow's Tower, and I would like to know it is still there.`,
        war: `A war is good for hiring and bad for memory. I send boys who will not come back and pretend each one is the exception.`, peace: `Peacetime I can sit. I tell the old contracts to anyone who will listen. It is the closest I come to a pension.`,
        light: `A young sellsword says you shared a watch with him and did not take the better half. Tell me if you need work.`, gray: `You do the job and take the pay. I respect that, and I have hired worse.`, dark: `A boy came back from a job where you were. He did not say much. I took note.` },
      outlaws_rest: { past: `I lost a hand holding a line the Crown swore to relieve by noon. It came the next morning. I cook now. A hand is a small price for being right about the Crown.`,
        belief: `That nobody is left in the field. It is the only creed in the Banner worth a pot. I ladle it twice a day.`,
        reason: `Two cups, because one is for whoever is not here any more. As long as I carry two, they are not quite gone.`,
        people: `Rook counts the sacks and thinks I do not see. Greaves takes an extra loaf and smiles, and I let him. The young ones forget to eat, so I stand over them.`,
        war: `A war fills the camp, and the pot is never deep enough. I carry both cups to the line and back. I am too stubborn to stop.`, peace: `In quiet winters I tell the new ones about the line. They listen better when they are not hungry.`,
        light: `The riders say you carried a sack that was not yours. Take a cup. Take both, if you like.`, gray: `You eat what you are given and ask for no more. That is a decent kind of guest.`, dark: `A rider told me what you did at a gate. I serve everyone. I do not forget the faces.` },
      river_cities: { past: `I started in a counting-house and priced candles by the minute. I decided I would like to price something people enjoyed. Ale is priced by the hour here, because the hour is the thing they cannot get back.`,
        belief: `That a price is an honest sentence. A man who lies about a price is lying to the market, and the market is the only judge that does not take bribes.`,
        reason: `I like the arithmetic of a full room. Every cup is a small equation with a happy answer. I have never found a better job.`,
        people: `A magistrate paid me with a receipt, and I took it. Receipts are the only coin in Gildhaven that keeps its value. My clerks are good, and I tell them nothing.`,
        war: `War moves prices faster than a man can follow. The Exchange sells hope by the sack and I mark it up the same.`, peace: `Quiet years, the prices hold still long enough to read. It is almost beautiful.`,
        light: `A clerk said you paid more than you owed, and did not wait for change. I wrote it down. Not as a debt.`, gray: `You pay what is asked and no more. In my trade that is love.`, dark: `The Exchange is talking about you. A price is only as good as the man behind it. Mine is firm.` },
      canalgate: { past: `My husband kept the third lock for twenty years and never took a coin. They gave the lock to a man who takes three. I took over the queue.`,
        belief: `That a lock should be free, and a queue should be short, and neither will be as long as someone profits from them. I feed the carters while they wait. It is the only fair part.`,
        reason: `I stay at the lock where he stood. I like to look at the water and know he would have approved. The carters are a good audience.`,
        people: `The new lock-keeper is not a bad man. He is only a patient one, and patience has a price. The bargeman who left a cask never came back for it, and I am curious why.`,
        war: `A war stops the barges, and the queue grows until it has its own weather. I feed all of them. It does not make me popular with the Syndicate.`, peace: `In a quiet year the queue is short and the carters talk. I learn the whole river from the back of a cask.`,
        light: `A carter said you paid for a stranger's bowl. The queue remembers that kind of thing.`, gray: `You wait your turn and pay your toll. The lock approves.`, dark: `A carter talked about a fight at the lock. He did not name you. The way he looked at you was a name.` },
      low_docks: { past: `Crane-hand for twenty years, then my shoulder gave out and I kept a bar. A bar is a crane that lifts nobody.`,
        belief: `Nobody asks questions and nobody gives names. It is the only rule on the docks, and the only reason the bar is still standing.`,
        reason: `I like the quiet of a room where nobody expects to be known. Some of them are the best company I have had.`,
        people: `The dockers weigh every crate twice, once for the tax and once for what is in it. A man came in asking for names, and he left with a wet coat. The river is close to the door.`,
        war: `A war makes everyone on the docks more careful about what they carry. I make them more careful about what they say.`, peace: `In a quiet year the crates arrive on time and no one is sorry. I get so bored I almost read.`,
        light: `Nobody says your name, but someone left a coin on the bar and said it was from a friend. I think I know the friend.`, gray: `You come in, you drink, you leave. That is the whole of manners on the docks.`, dark: `A man left a coat here, wet, and said it was yours. I have not let anyone claim it.` },
      voldun: { past: `I write down every order before I pour it. It began as a trick to keep the watchers dull. Now it is how I think.`,
        belief: `That a list is a prayer you can read back to yourself. I keep two books. The dull one is for the watchers. The other is for the people on it.`,
        reason: `My mother kept a room at Pale Vigil and would not come back. I keep a book because one of us has to remember, and she will not.`,
        people: `The watchers read my dull book weekly and thank me for it. Warden Vell leaves chalk in her cup and thinks I do not see. My mother says I am safer with a pen than a face.`,
        war: `A war makes the lists longer. I write them smaller, and I do not read them to anyone.`, peace: `A quiet year is when the book can rest. I read my mother's letters. I cry a little, and then I pour.`,
        light: `Somebody's name was crossed from a list, and I heard it was you. I did not write that. I will not tell you where I heard it.`, gray: `I have you in the dull book. I think that is the best place to be.`, dark: `Your name is in the other book. I will not say which one. The first is only for show.` },
      orchard_row: { past: `A lamplighter for thirty years, and I never lost a lamp. A man who trims a wick every night knows more about the town than the watch does.`,
        belief: `That a good lamp shows you the road, and a bad one shows the road to everyone watching you. I try to keep the good kind.`,
        reason: `I trim every wick in the room, even though I am retired. An unlit lamp in my sight would spoil my whole day.`,
        people: `The apothecaries buy their herbs from the Synod and sell them back, and nobody asks why the Synod needs so many sleeping draughts. The shrine keeper at Pilgrim's Stair swears nobody touches the lamps.`,
        war: `A war makes the lamps burn longer. I fill them myself. There are people in this town who should not be walking in the night.`, peace: `In a quiet year the lamps go out at midnight and I sleep. I forget I was ever worried.`,
        light: `A lamp that was out is lit again. They say you did it. I do not know. I like the story.`, gray: `You do not draw attention. A good guest is like a good wick: steady, and not much noticed.`, dark: `A lamp went out when you passed. I know it was only the wind. I trimmed it twice.` },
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
        past: `I was a corporal in the Banner. I held a line at Marrow Ford because I was told to, and I am still standing in it, near enough. The coat is what is left of the uniform. I keep it so I do not forget who gave the order.`,
        belief: `I believe in the man beside you. That is all, and it is more than the Crown ever gave us. Orders can lie. A man who stays in the line when it is lost cannot.`,
        reason: `I wander because a deserter sits still at his peril. They look for men like me, in the Marches mostly. The road is slow to catch you if you are slow to be caught. And I like Wayfarer's Rest. Nobody there asks which side I was on.`,
        people: `Tobb keeps my secrets because he does not think they are worth anything, and I do not correct him. Wen takes my coin without looking up. I do not know what Maren thinks of me, which is why I like her. There are men at Outlaw's Rest I would die for. I try not to say so.`,
        war: `A war is a place where somebody else spends you. I have been spent. Whoever calls you to the line, ask what they will do for the men who do not come back from it. Then watch what they do.`,
        peace: `Peace is hard on soldiers. The noise stops and the thinking starts. I am told it is better. I sit with my back to the wall, to be safe, and I go on being a soldier in everything but name.`,
        light: `Men talk at Wayfarer's Rest. They say you stood up for people who had nobody. I will not say it moved me. I will say I bought the next round, and I do not buy rounds.`,
        gray: `I hear you have done a bit of this and a bit of that. So did every sergeant I trusted. Do not apologise for the muddle. Only for the things you would not do again.`,
        dark: `They say things about you at Wayfarer's Rest. I have heard worse said of better men and better said of worse. But you wear it. I know the walk. Watch yourself, friend. I would hate to be a story you tell.` },
      wen: { faction: 'syndicate',
        past: `Fifty years on this water. I took the oar from my father and I will leave it to nobody, because nobody wants it. I know every bank, every snag and every man who owes me a fare.`,
        belief: `I believe in the river. It does what it does and does not pretend otherwise. I do not much believe in anything that claims to be fair, because the river has taught me what fair is. It is a thing you pay for.`,
        reason: `I stay because someone must. The cities eat grain and the grain comes down on my boat, or on a boat like it. Without the ferries a good deal of the realm goes hungry. I am small. The river does not care. It is still mine.`,
        people: `The counting-houses tell me their business without meaning to. Men talk in boats. Dov Quill keeps a very careful face when he rides with me, which is how I know he is worried. Tobb is the only man I have met who tips with something other than advice.`,
        war: `A war means more soldiers on the water and fewer who pay. I take their coin when they have it, and their word when they do not, and the word is worth what it is worth. The river takes the dead the same as everyone.`,
        peace: `A quiet year is a thin year for a ferrywoman and a fat one for the cities. I take it as it comes. When nothing is happening the river is the only one still telling the truth, and I enjoy that.`,
        light: `Word comes along the water. They say you did right by people with no coin to pay you. That is not a thing a river has a price for, so I will say it plain: well done.`,
        gray: `You are a river yourself, it seems. You go where you must and you do not claim to be clean. I have no quarrel. A ferryman who judged her passengers would drown.`,
        dark: `I carry what I am paid to carry, and I do not ask. But the water carries talk too, and the talk says things about you. Pay first, friend. Always pay first.` },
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
        past: `I am a quartermaster, a Crown one. I count stores. Grain, nails, candles, and the rest. Twelve years I have counted for a king nobody has seen, and I do it carefully, because someone ought to.`,
        belief: `I believe in the count. A number does not care who is on the throne. I also believe that if a thing is written down, someone has a duty to read it. I have grown tired of being the only one who does.`,
        reason: `I stay because the stores still need a hand. If I leave, a clerk of no skill takes over, and the wrong thing is counted. And I stay because I want to know how it ends, which is not a good reason, but it is the true one.`,
        people: `The stewards do not look at me, which suits me. The soldiers at the inn are kind to me and have no idea why I cough. There is a clerk at the keep who has been counting longer than I have and says nothing at all. I find that frightening.`,
        war: `In a war the stores go faster than the men. I know exactly how many days the Crown can march before it must borrow, and I would give a great deal not to know it.`,
        peace: `Quiet times are when I get to think. That is the danger. In a war I count and sleep. In peace I count, and I remember what I counted.`,
        light: `I hear what people say of you. I hope it is true. I have been very afraid for a very long time and it is a comfort to hear of someone who is not.`,
        gray: `I hear you have done good and done harm. I am a quartermaster; I know things come out to a balance. I only hope the balance in your case ends where I need it to.`,
        dark: `I hear things of you. I will not stop talking, but I will be careful what I say. Please understand. I have been careful for twelve years. It has kept me alive.` },
      iris: {
        past: `I am a junior clerk. I copy drafts, I carry ledgers, I am invisible. Six years of ink, and I know every hand in the building better than my own. That is what happens when you are never asked a question.`,
        belief: `I believe the Syndicate runs on trust and that someone is spending it. I believe in books that balance and in knowing who signs them. I did not expect the second belief to be the dangerous one.`,
        reason: `I stay because the desk they gave me is a long way from the books and the books are where the truth is. I am learning to read a ledger from across a room. It is slow work, and it is mine.`,
        people: `Dov Quill is kind to me in the way of a man who has counted my wages. The senior clerks are polite. The porters know everything and are never asked. One of them brought me tea the day after I asked about the mark. I have not forgotten it.`,
        war: `A war is wonderful for the books. Everything is bought, nothing is checked, and the figure in the corner of the page grows. I do not say this loudly.`,
        peace: `Quiet is worse. Quiet is when the clerks are asked to be thorough. I have to be so very careful when they are being thorough.`,
        light: `They say you are a good person. It is the first time I have heard that said of someone who also knows how things work. I would like to believe both are true.`,
        gray: `I hear all kinds of things about you. That is a relief. The only people the Syndicate trusts are those with a mixed account, and the only people I trust are the same.`,
        dark: `I hear you are dangerous. I will tell you something. So am I, and I did not know it until I started reading the corners of pages. Do not frighten me, please. I frighten easily.` },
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
    const TOPICS = [{ id: 'past', label: 'Ask who they are', kind: 'figure', need: 0, tag: 'on who they are' }, { id: 'belief', label: 'Ask what they believe', kind: 'ideal', need: 0, tag: 'on what they hold to' },
      { id: 'reason', label: 'Ask why they stay', kind: 'figure', need: 1, tag: 'on why they stay' }, { id: 'people', label: 'Ask about the people around here', kind: 'view', need: 1, tag: 'on the people around them' },
      { id: 'war', label: 'Ask what they want from the war', kind: 'ideal', need: 2, tag: 'on what they want from the war', alt: 'peace', altLabel: 'Ask what they want of these quiet times', altTag: 'on what they want of the quiet years' }];
    const slug = n => n.toLowerCase().replace(/[^a-z]+/g, '_').replace(/^_|_$/g, ''), loreId = (name, t) => 'folk_' + slug(name) + '_' + t;
    const FOLK = {}; // key -> { key, name, desc, faction, text, kind }
    Object.keys(KEEP).forEach(id => { const K = C.KEEPERS[id]; if (!K) return; const f = C.defaultOwner(id);
      FOLK['keeper:' + id] = { key: 'keeper:' + id, kind: 'keeper', at: id, name: K.name, desc: K.desc, faction: D.factions[f] ? f : null, text: KEEP[id] }; });
    Object.keys(ROAD).forEach(id => { const N = C.NPCS[id]; if (!N) return; FOLK['npc:' + id] = { key: 'npc:' + id, kind: 'wanderer', id, name: N.name, desc: N.desc, faction: ROAD[id].faction, text: ROAD[id] }; });
    Object.keys(INFO).forEach(id => { const I = C.INFORMANTS[id]; if (!I) return; FOLK['inf:' + id] = { key: 'inf:' + id, kind: 'informant', id, name: I.name, desc: I.desc, faction: I.faction, text: INFO[id] }; });
    Object.values(FOLK).forEach(P => TOPICS.forEach(t => [[t.id, t.tag], t.alt ? [t.alt, t.altTag] : null].filter(Boolean).forEach(([k, tag]) => {
      if (P.faction) C.LORE[loreId(P.name, k)] = { id: loreId(P.name, k), faction: P.faction, kind: t.kind, depth: 0, text: P.name + ', ' + tag + ': "' + P.text[k] + '"' }; })));
    const store = st => { const w = st.world; if (!w.folk || typeof w.folk !== 'object' || Array.isArray(w.folk)) w.folk = {}; ['know', 'said'].forEach(k => { if (!w.folk[k] || typeof w.folk[k] !== 'object' || Array.isArray(w.folk[k])) w.folk[k] = {}; }); return w.folk; };
    const know = (st, key) => { const f = store(st); if (!f.know[key] || typeof f.know[key] !== 'object') f.know[key] = {}; const k = f.know[key]; if (!k.topics || typeof k.topics !== 'object') k.topics = {}; return k; };
    const day = st => Math.max(1, st.world.day | 0), TIERS = C.TAVERN2.tiers.map(t => t.id);
    const warOn = (st, f) => !!f && Object.keys(D.factions).some(x => { try { return x !== f && !(C.fallen && C.fallen(st, x)) && C.relAtWar(st, f, x); } catch (e) { return false; } });
    const here = (st, P) => { const loc = st.world.location; return P.kind === 'keeper' ? !!C.folkAt(st, loc) && P.at === loc : P.kind === 'wanderer' ? C.npcAt(st, loc).some(n => n.id === P.id) : C.informantAt(st, loc).some(n => n.id === P.id); };
    const trustOf = (st, P) => P.kind === 'keeper' ? Math.max(0, TIERS.indexOf(C.familiarTier(st, P.at).id)) : P.kind === 'wanderer' ? (m => m >= 3 ? 2 : m >= 1 ? 1 : 0)((st.world.npcMet || {})[P.id] || 0)
      : (a => a && a.stage >= 1 ? 2 : 0)(C.informantAt(st, st.world.location).find(x => x.id === P.id));
    const whereOf = (st, P) => P.kind === 'keeper' ? P.at : st.world.location;
    const word = (st, P) => P.kind === 'keeper' ? C.familiarTier(st, P.at).word : P.kind === 'wanderer' ? ['a stranger to them', 'a face they know', 'a friend of the road'][trustOf(st, P)] : trustOf(st, P) ? 'someone they have chosen to trust' : 'a stranger to them';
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
      return TOPICS.map(x => { const open = tr >= x.need; return { id: x.id, label: x.alt && !war ? x.altLabel : x.label, done: !!k.topics[x.id], open, need: open ? null : P.kind === 'informant' ? 'They will say more once you have heard them out' : P.kind === 'wanderer' ? (x.need === 1 ? 'They do not know you yet' : 'They will say more when they know you well') : x.need === 1 ? 'They do not know you well enough yet' : 'They will say more when you are a regular here' }; });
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
