/* Taverns v2, Phase A: keepers and familiarity (design/taverns_v2.md). Wraps the v1 taverns in campaign.js.
   - Every tavern has a keeper. Fifteen are hand-written (C.KEEPERS); the rest are built from area pools (C.KEEPER_POOL), picked by place id
     so they never change. A keeper who is replaced (see below) is rebuilt from the pool with the next generation number.
   - Familiarity per tavern grows by one with each visit, shown only in words: a stranger, a known face (3), a regular (7), a friend of the
     house (12). Buying a round warms the house; backing the local owner in a squabble warms it, backing the other side cools it. Turning
     Hostile with a faction cools every tavern it holds by one step.
     - A known face: the keeper remembers the last visit, and news from the keeper is cheaper (10 gold, not 15).
     - A regular: the keeper settles one unverified whisper about the local owner per visit, and rumours there favour places and jobs.
     - A friend of the house: the keeper's own job (C.JOBS 'kp_<place>', hidden until then through C.jobHidden), and the keeper's talk.
   - When a place changes hands, the keeper stays, flees or is replaced (by place, owner and generation). A new keeper starts as a stranger
     to you. A hand-written keeper's job goes with them.
   State: st.world.tvKnown { place: visits }, st.world.tvKeep { place: { owner, gen, last, how } }. Both are made on first use. */
(function () {
  function go() {
    const C = window.GAME_CAMPAIGN, S = window.GAME_SAVE;
    if (!C || !S || !C.tavernVisit || !C.tavernChoose || !C.JOBS || !C.NODES || !C.hasTavern || !S.changeStanding || !S.repair || C.KEEPERS) return false;
    const D = window.GAME_DATA;
    const hsh = s => { let x = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return x >>> 0; };
    const pick = (a, s) => a[hsh(s) % a.length];
    const nm = id => (C.NODES[id] || {}).name || id;
    const fn = f => C.tvName ? C.tvName(f) : f, Fn = f => { const s = fn(f); return s.charAt(0).toUpperCase() + s.slice(1); };

    // ---- familiarity ----
    const TIERS = [{ id: 'stranger', at: 0, word: 'a stranger' }, { id: 'known', at: 3, word: 'a known face' }, { id: 'regular', at: 7, word: 'a regular' }, { id: 'friend', at: 12, word: 'a friend of the house' }];
    C.TAVERN2 = { tiers: TIERS, newsCost: 10, cap: 60, owner: { stay: 50, flee: 25 } };
    const known = st => st.world.tvKnown || (st.world.tvKnown = {});
    const keepRec = (st, id) => { const k = st.world.tvKeep || (st.world.tvKeep = {}); return k[id] || (k[id] = { owner: null, gen: 0, last: null }); };
    C.familiarity = (st, id) => (st.world.tvKnown || {})[id] || 0;
    C.familiarTier = (st, id) => { const n = C.familiarity(st, id); let t = TIERS[0]; TIERS.forEach(x => { if (n >= x.at) t = x; }); return t; };
    const atLeast = (st, id, tier) => C.familiarity(st, id) >= TIERS.find(t => t.id === tier).at;
    const warm = (st, id, d) => { const k = known(st); k[id] = Math.max(0, Math.min(C.TAVERN2.cap, (k[id] || 0) + d)); };
    const stepDown = (st, id) => { const n = C.familiarity(st, id), i = TIERS.indexOf(C.familiarTier(st, id)); if (n > 0) known(st)[id] = i > 0 ? TIERS[i - 1].at : 0; };

    // ---- the fifteen hand-written keepers ----
    // lines: what they say to a stranger, a known face, a regular, a friend. talk: their own stories, for friends. job: their favour.
    C.KEEPERS = {
      crown_keep: { name: 'Odda Ferrant', desc: 'an armourer\'s widow who serves the knights their small beer',
        lines: ['"Knights drink on the left, squires on the right, strangers by the door. You are by the door."', '"Back again. Sit nearer the fire if you like. Mind the squires; they kick."', '"The usual? I keep a cup with no dent in it for the ones who come back."', '"Sit, sit. My husband made half the helmets upstairs. I tell his stories to people I like."'],
        talk: ['"Ferrant made a helm for the old king once. The king never wore it. It is still up in the armoury, polished every Thaw for a head that is not coming."', '"The lords argue upstairs all day. Then they come down here and argue about the bill."'],
        job: { name: 'The Squires\' Tab', offer: 'Odda slides a slate across the bar. "Three squires drank on the Keep\'s name and rode off to Harrow Farms for the harvest levy. The Keep will not pay their tab, and I will not ask a knight. Ask after them at the tavern there. A word is all it takes. They are good boys, mostly."',
          steps: [{ text: 'Ask after the squires at the tavern in Harrow Farms', tavern: 'harrow_farms' }], done: 'The squires paid up, red to the ears, and sent an apology in three different spellings. Odda pins it over the bar and gives you their coin and some of her own.', reward: { gold: 35, standing: { crown: 5 } } } },
      rivermeet: { name: 'Gil Rushford', desc: 'a ferryman\'s son who runs the tap where the two rivers meet',
        lines: ['"Two rivers, three taxes, one tap. Pay for the cup and nobody taxes the drinking."', '"You again. The river brought you back. It brings everybody back, one way or the other."', '"Here. The good jug, from the cold end of the cellar."', '"Sit with me a while. I like the ones who listen better than they talk."'],
        talk: ['"My father ferried the old king across once. He said the king tipped badly and talked about the weather. I think of that whenever the lords talk about him like a saint."', '"The tax-men count the carts. Nobody counts the fish. That is the one thing at Rivermeet that is still free."'],
        job: { name: 'Gil\'s Nephew', offer: 'Gil leans on the bar. "My nephew went to work the fields at Ploughman\'s Ford. My sister says he is fine, and my sister says that about everything. Go and look, will you? You have the look of someone who notices things."',
          steps: [{ text: 'Look in on Gil\'s nephew at Ploughman\'s Ford', visit: 'ploughmans_ford' }], done: 'The boy is thin and sunburned and happy, and he sends back a pouch of dried trout. Gil pretends not to be relieved and pays you twice.', reward: { gold: 30 } } },
      crownwatch_inn: { name: 'Lennart Brack', desc: 'a smiling innkeeper who knows which spy drinks what',
        lines: ['"Welcome to Crownwatch. Every lord in the land keeps a man at this bar. Do not worry, they are mostly asleep."', '"Ah. You. The man by the window had your face in his notes. I told him you tip well. Do."', '"I have moved you to the corner table. The spies cannot hear you there. I can."', '"Friend. Sit. I will tell you which of tonight\'s drinkers is lying. All of them, but one more than the others."'],
        talk: ['"I serve the spies first. They pay best, they drink least, and they never start a fight. Lords\' men are the ideal customer."', '"Three different lords have asked me who I really work for. I told each of them the truth: the inn."'],
        job: { name: 'A Note for Dunmere', offer: 'Lennart folds a note twice and seals it with candle wax and his thumb. "A guest left owing me at Dunmere Keep. The steward there is honest, unlike the guest. Take him this, in person. If you read it, it is very boring. That is on purpose."',
          steps: [{ text: 'Carry Lennart\'s note to Dunmere Keep', visit: 'dunmere_keep' }], done: 'The steward reads the note, laughs once, and pays the debt from his own purse. Lennart counts it twice and gives you a share, and a look that says he knows you did not read it.', reward: { gold: 40 } } },
      heralds_cross: { name: 'Cuthbert Nye', desc: 'a keeper who chalks every proclamation on a slate behind the bar',
        lines: ['"Today\'s proclamation is on the slate. Tomorrow\'s will say the opposite. Drink up before it changes."', '"Back for the news? I keep the old slates. Nobody reads them but me."', '"Sit. I will read you the proclamations that did not get read aloud."', '"I have kept every slate for twenty years. Some days I think I am the only one who remembers what was promised."'],
        talk: ['"The herald reads the law at noon. By one they are arguing about it in here. By two they have usually agreed it is wrong."', '"A proclamation is a promise the Crown makes to itself. I write them down so somebody holds it to them."'],
        job: { name: 'The Lost Slate', offer: 'Cuthbert taps an empty hook. "A slate went missing. The one from the day of the old king\'s funeral. A pedlar bought my spare chalk last month and went to Applecourt. If anyone took it, they took it there. Ask about at the tavern. It is only a slate. It is not only a slate."',
          steps: [{ text: 'Ask after the slate at the tavern in Applecourt', tavern: 'applecourt' }], done: 'A cider-maker had it, using it to tally barrels. The old words were still under the chalk. Cuthbert hangs it back on its hook and is quiet for a long time, then pays you.', reward: { gold: 30, standing: { crown: 5 } } } },
      pilgrims_well: { name: 'Bethan Coyle', desc: 'a broad, cheerful woman who draws water and ale from the same well',
        lines: ['"Water for the soul, ale for the feet. Which?"', '"Back from the road? Your boots say you went the long way."', '"Pilgrims come once. You keep coming. I like that better."', '"There is always a bed by my fire for a friend. Not to sleep in. Just to sit by."'],
        talk: ['"Folk drop coins in the well for luck. I fish them out on Longnight and buy bread for the ones who never get any. The well does not mind."', '"The Barrow is just up the hill. Pilgrims pray to it. I would not. Too many locks for a place with nothing to steal."'],
        job: { name: 'Bread for Sheepfold', offer: 'Bethan wraps three loaves in a cloth. "The shepherds at Sheepfold have had a hard season and too much pride to come down for alms. Take these up. Say they are left over. They are not left over."',
          steps: [{ text: 'Take Bethan\'s bread to Sheepfold', visit: 'sheepfold' }], done: 'The shepherds take the bread because it is left over, of course. They send back a cheese that is not left over either. Bethan laughs and pays you in coin and a slice of it.', reward: { gold: 25 } } },
      wheatvale: { name: 'Ruth Ambry', desc: 'the reeve\'s sister, who keeps the tavern and the reeve honest',
        lines: ['"The reeve is my brother. If you are a tax-man, he is out. If you are thirsty, sit."', '"You again. Not a tax-man, then. Good."', '"My brother asks about you. I tell him you are honest. Do not make me a liar."', '"Sit with me. My brother has stopped trusting the tax rolls, and he is right not to. I will tell you why."'],
        talk: ['"The rolls say Wheatvale has forty households. There are thirty-one. Somebody is collecting on nine houses that burned down years ago."', '"Every harvest the fields come in gold and the purses come in grey. Somewhere between the two, the grain grows legs."'],
        job: { name: 'Ruth\'s Errand', offer: 'Ruth lowers her voice. "My brother wrote to the reeve at Millstream about the rolls. No answer. Ask at the tavern there whether the letter came. If it did, somebody read it who should not have."',
          steps: [{ text: 'Ask after the reeve\'s letter at the tavern in Millstream', tavern: 'millstream' }], done: 'The letter came, and the reeve at Millstream has the same nine ghosts on his own rolls. Ruth takes the news grimly and pays you. "So it is not just us. That is worse."', reward: { gold: 35 } } },
      wayfarers_rest: { name: 'Garmond Stoll', desc: 'a grey sellsword who hires out others now that his knees have retired',
        lines: ['"Looking for work or looking to hire? Either way, you buy the first round."', '"Still alive. Good. I lose money on the dead ones."', '"You fight well, they tell me. I tell them I knew it first."', '"Sit. I will tell you which captains pay and which ones only promise to."'],
        talk: ['"Every sellsword says they will retire rich. I retired with knees that tell the weather. It is a kind of wealth."', '"The Banner\'s lads drink here too, under other colours. I do not ask. I just count who leaves together."'],
        job: { name: 'Stoll\'s Old Post', offer: 'Garmond rubs his knee. "There is a tower up the road, Carrow\'s. I kept watch there in my first contract. I left something in the wall. Nothing worth stealing. Go and see if the tower still stands, and tell me."',
          steps: [{ text: 'See whether Carrow Tower still stands', visit: 'carrow_tower' }], done: 'The tower stands, roofless, and in a loose stone you find a carved soldier no bigger than a thumb. Garmond turns it over for a long time. "My brother made it. Thought I lost it." He pays you more than the job was worth.', reward: { gold: 40 } } },
      outlaws_rest: { name: 'Dagny Two-Cups', desc: 'a one-handed Banner cook who pours with whichever hand is left',
        lines: ['"New face. Sit where I can see you and drink what I pour."', '"Back again. You did not rob anybody on the way. I would have heard."', '"Here. The Banner\'s own, from the barrel we stole fair and square."', '"You are one of ours now, near enough. Sit. I will tell you how I lost the hand. The true version."'],
        talk: ['"I lost the hand holding a line the Crown said it would relieve by noon. It came the next morning. Some of us were still there to see it."', '"Two-Cups because I carry two at once. One for me, one for whoever is not here any more."'],
        job: { name: 'The Widow\'s Toll', offer: 'Dagny jerks her chin at the dark. "There is a barrow out past the ford. Widows\' Barrow. Somebody has been leaving flowers there for a man of ours who never came home, and taking a toll from carts to pay for them. Go and see who. Do not hurt them. I think I know who."',
          steps: [{ text: 'See who tends Widow\'s Barrow', visit: 'widows_barrow' }], done: 'An old woman in a Banner cloak too big for her. Dagny listens, then pours two cups and leaves one on the bar all night. She pays you without a word.', reward: { gold: 35, standing: { broken_banner: 5 } } } },
      river_cities: { name: 'Ambrose Tull', desc: 'a neat little man who prices his ale by the hour',
        lines: ['"Ale is cheaper before noon and dearer after dark. Everything in Gildhaven is. Sit down quickly."', '"You came back at the cheap hour. You learn."', '"For you, the morning price, all day. Do not tell the magistrates. They pay the evening price."', '"Friend, sit. I have kept a book of every price in this city for thirty years. Let me show you the interesting pages."'],
        talk: ['"Bread has gone up nine times since the Interval began. Wages, twice. The difference went somewhere. I have a good idea where."', '"A magistrate drank here last night and paid with a receipt. I took it. Receipts are the only coin in Gildhaven that keeps its value."'],
        job: { name: 'Ambrose\'s Prices', offer: 'Ambrose opens his little book. "The grain price at the Exchange went up on Firstday and down on Thirdday, and nothing happened in between. Somebody is playing. Ask at the tavern at the Grain Exchange who drank there on Secondday. I want the name for my book."',
          steps: [{ text: 'Ask at the tavern at the Grain Exchange', tavern: 'grain_exchange' }], done: 'A factor\'s clerk drank there, spent more than his wage, and talked too much. Ambrose writes the name very small and pays you exactly what he promised, which in Gildhaven is a compliment.', reward: { gold: 40 } } },
      canalgate: { name: 'Mabry Lusk', desc: 'a lock-keeper\'s widow who serves the carters stuck in the queue',
        lines: ['"The queue will move when it moves. Sit. Drink. Complain. Everyone does."', '"Back in the queue? Nobody leaves Canalgate. They just come back angrier."', '"You get the stool by the window. You can see the locks from there and pretend you are about to leave."', '"Sit with me. I know every lock between here and the sea, and which keepers take bribes."'],
        talk: ['"My husband kept the third lock for twenty years. Never took a coin. They gave the lock to a man who takes three."', '"The queue is the Syndicate\'s best tax. Pay a little and you wait less. Pay nothing and you learn patience."'],
        job: { name: 'The Silt Wharf Cask', offer: 'Mabry taps a cask with no seal. "A barge left this here and went on to Silt Wharf without it. Ask after the bargeman at the tavern there. If he wants it, he can come back for it. If he does not, I want to know why."',
          steps: [{ text: 'Ask after the bargeman at the tavern in Silt Wharf', tavern: 'silt_wharf' }], done: 'The bargeman does not want it. It was never his; somebody slipped it aboard. Mabry opens it with a lock-key and finds it full of river water. "A test," she says, "to see who asks." She pays you for asking.', reward: { gold: 35 } } },
      low_docks: { name: 'Godric Coker', desc: 'a crane-hand who keeps a bar with no questions and no names',
        lines: ['"No names here. Just cups."', '"You again. I still do not know your name. Keep it that way."', '"Here. The good bottle, the one that did not fall off a crane."', '"Sit. I will tell you one thing about the docks, and you will forget I said it."'],
        talk: ['"Every crate on these docks gets weighed twice. Once for the tax. Once for what is really in it."', '"A man came in asking for names last month. He left with a wet coat and no names. The river is very close to the door."'],
        job: { name: 'Fog at the Cairn', offer: 'Godric does not look up. "Lights at Bargeman\'s Cairn, in the fog. Lamps that move like men carrying them. I do not want to know what. I want to know if it is still going on. Go and look."',
          steps: [{ text: 'Look at the lights near Bargeman\'s Cairn', visit: 'bargemans_cairn' }], done: 'Somebody has been landing boats at the cairn by night, and left in a hurry. Godric nods slowly. "Good. Then it has stopped." He pays you and does not ask anything else.', reward: { gold: 40 } } },
      voldun: { name: 'Ilse Penhallow', desc: 'a soft-spoken keeper who writes your order down before she pours it',
        lines: ['"Name and order, please. The watchers like a tidy book."', '"You came back. I have written that down too. They like that even more."', '"I stopped writing your name some weeks ago. Nobody has noticed. I would like it to stay that way."', '"Sit. Nobody listens to this table. I made sure of it."'],
        talk: ['"The watchers read my book every week. I keep two. The one they read is very dull."', '"The tower lights burn all night. My mother said they never used to. She said a lot of things that got her written down."'],
        job: { name: 'Ilse\'s Mother', offer: 'Ilse sets down her pen. "My mother keeps a room at Pale Vigil. She will not come into the city any more. Take her this tea, and tell her I am well. Do not tell her about my book. She would be proud, and pride gets people written down."',
          steps: [{ text: 'Take the tea to Ilse\'s mother at Pale Vigil', visit: 'pale_vigil' }], done: 'The old woman takes the tea, asks about her daughter, and then about the second book, which she should not know about. You tell Ilse. Ilse laughs until she cries, and pays you.', reward: { gold: 30 } } },
      orchard_row: { name: 'Old Fennick', desc: 'a retired lamplighter who still trims every wick in the room',
        lines: ['"Mind the lamps. Everything else in here you can break."', '"Back again. The lamps burn brighter for regulars. They do not, but I like to say it."', '"Sit by the good lamp. I trimmed it this morning."', '"Sit, friend. I lit these streets for forty years. I know what happens in every one of them after dark."'],
        talk: ['"The apothecaries buy their herbs from the Synod and sell them back to the Synod. Nobody in Orchard Row asks why the Synod needs so many sleeping draughts."', '"A good lamp shows you the road. A bad one shows the road to everyone watching you."'],
        job: { name: 'Oil for the Stair', offer: 'Fennick holds up a stoppered flask. "The shrine lamps at Pilgrim\'s Stair go out every week now, and the keeper there swears nobody touches them. Ask at the tavern there what they have seen. And give them this oil. It is the good kind."',
          steps: [{ text: 'Ask about the shrine lamps at the tavern in Pilgrim\'s Stair', tavern: 'pilgrims_stair' }], done: 'The lamps go out because somebody steals the oil and sells it on. With Fennick\'s good oil, there is nothing to steal: it burns clean and leaves no smell to sell. Fennick is pleased with himself and pays you.', reward: { gold: 30, standing: { synod: 5 } } } },
      deepdelve: { name: 'Brunna Oathcask', desc: 'a broad dwarf whose casks are each carved with an oath',
        lines: ['"Every cask in my cellar has an oath on it. Drink from the one you can keep."', '"Back again. The cask by the door says: I return. You are keeping it."', '"For you, the deep cask. It says: I hold. Few drink from it."', '"Sit, friend. I will carve you a cask. You will tell me what to write on it."'],
        talk: ['"The pillars say every oath ever sworn in this hold. Some are crossed out. Nobody will tell me whose."', '"My grandmother broke one oath in her life. She carved it on her own grave so nobody else would have to."'],
        job: { name: 'The Kettle Stair Cask', offer: 'Brunna pats a small cask. "This went to Kettle Stair. Came back full. The miners there did not drink it. Miners always drink it. Go up and see what is wrong. Take the cask; they will know who sent you."',
          steps: [{ text: 'Take Brunna\'s cask up to Kettle Stair', visit: 'kettle_stair' }], done: 'The miners had sworn off drink until a lost man was found. He was found yesterday. They drink the cask in one night. Brunna is satisfied and pays you in coin and a cup from the deep cask.', reward: { gold: 35, standing: { ironbound: 5 } } } },
      sylvan_watch: { name: 'Lethien Moss', desc: 'an elf who serves dew-wine on a platform above the trees',
        lines: ['"Climb up, sit down, look out. The wine is the least of what is served here."', '"You came back up. Most humans do not, after the ladder."', '"Sit at the edge. You can see the treeline from here, and anyone crossing it."', '"Sit, friend. I will tell you what the trees remember."'],
        talk: ['"An axe-man came to the edge of the wood last spring and turned back. The Wardens like to say they scared him off. He was afraid of the quiet."', '"I have watched one oak grow for three hundred years. It is not done."'],
        job: { name: 'The Seedwatch Cup', offer: 'Lethien hands you a wooden cup carved from one knot. "The watcher at Seedwatch carved this for me before I was born. Take it back to the post and leave it on the rail. It is time it went home."',
          steps: [{ text: 'Leave the cup on the rail at Seedwatch', visit: 'seedwatch' }], done: 'You leave the cup. When you come back down, Lethien already knows. She does not say how. She pays you in silver leaves that are, it turns out, real silver.', reward: { gold: 35, standing: { canopy: 5 } } } }
    };

    // ---- the pools for every other keeper ----
    const AREA_OF = id => (C.areaOf && C.areaOf(id)) || (C.NODES[id] || {}).region || 'crownlands';
    C.KEEPER_POOL = {
      crownlands: { first: ['Osgar', 'Hild', 'Osk', 'Maud', 'Piers', 'Gytha', 'Colm', 'Agnes'], last: ['Woolcombe', 'Haywood', 'Kemble', 'Cobb', 'Pennock', 'Rudd'], desc: ['a red-faced keeper with a laugh you hear from the road', 'a thin keeper who polishes the same cup all evening', 'a keeper with a tithe-roll pinned behind the bar, for laughing at', 'a keeper whose dog sleeps on the best bench'] },
      free_marches: { first: ['Doran', 'Sela', 'Tod', 'Wenna', 'Harl', 'Tilda'], last: ['Ashdown', 'Holloway', 'Fenwright', 'Stour', 'Coldharbour'], desc: ['a keeper with a crossbow under the bar and no shame about it', 'a keeper who counts heads at the door, out and in', 'a keeper in a patched soldier\'s coat', 'a wiry keeper who brews her own and warns you about it'] },
      river_cities: { first: ['Lucan', 'Brisa', 'Otto', 'Margery', 'Ferris', 'Juno'], last: ['Lockwood', 'Purslow', 'Pennyweather', 'Quayle', 'Crane-hand'], desc: ['a keeper with ink on one hand and beer on the other', 'a keeper who weighs every coin you give him', 'a keeper who knows the river prices better than the Exchange', 'a keeper who chalks your tab before you have ordered'] },
      voldun: { first: ['Lennartm', 'Prue', 'Dorran', 'Lysa', 'Caddoc', 'Wynn'], last: ['Greyward', 'Strand', 'Vance', 'Kettering', 'Sparrow'], desc: ['a quiet keeper who looks at the door each time it opens', 'a keeper with chalk marks on his sleeves', 'a keeper who lights a candle for every customer and snuffs it when they leave', 'a keeper who speaks only when spoken to, and then not much'] },
      elven_realms: { first: ['Aerin', 'Thalen', 'Ysmer', 'Caelis', 'Nimra'], last: ['of the Second Bough', 'Leafward', 'Silverbark', 'Dawnmoss'], desc: ['an elf who pours as if the wine were older than you', 'an elf who listens to the leaves between your sentences', 'an elf who serves you with great patience and no warmth, yet'] },
      dwarven_holds: { first: ['Bori', 'Hegga', 'Hroda', 'Dunna', 'Brogan', 'Ketta'], last: ['Flintbeard', 'Deepcask', 'Hammerhand', 'Coalbrow', 'Ironmug'], desc: ['a dwarf who taps every cask before she pours it', 'a dwarf with soot in his beard and a ledger in his apron', 'a dwarf who judges you by how you hold the mug'] },
      iceflow: { first: ['Ulla', 'Sten', 'Rik', 'Asta', 'Hallvard'], last: ['Rimehand', 'Floe', 'Seal-coat', 'Northwind'], desc: ['a keeper in furs who keeps the fire higher than the ale', 'a whaler\'s widow who pours hot spiced mead', 'a keeper who measures the winter by her stores'] },
      orc_lands: { first: ['Grukka', 'Morv', 'Shagra', 'Ruk', 'Vasha'], last: ['Tusk-and-Cup', 'of the Red Quarry', 'Brewfist', 'Ashmaw'], desc: ['an orc who serves drinks in cups as big as helmets', 'a scarred orc who settles fights by drinking the loser\'s ale', 'an orc who keeps a scoreboard of brawls on the wall'] },
      goblin_fens: { first: ['Snig', 'Pockle', 'Weezer', 'Mudge', 'Nettle'], last: ['Bilgebrew', 'Reedfoot', 'Swampjug', 'Toadwhistle'], desc: ['a goblin who stands on a crate to see over the bar', 'a goblin who sells you a cup and then tries to sell it back', 'a goblin with three aprons and four pockets in each'] }
    };
    const pool = id => C.KEEPER_POOL[AREA_OF(id)] || C.KEEPER_POOL.crownlands;
    const GEN_LINES = [['"New face. Sit anywhere that is not wet."', '"First time? The cup is the same price for everybody. The welcome is not."', '"Sit down. Strangers pay first, it is nothing personal."'],
      ['"Back again? I remember the face. Not the name yet."', '"You again. Same as last time?"', '"I know you. You came in before. Sit."'],
      ['"There you are. I kept your bench."', '"Regulars get the good jug. You are a regular, I have decided."', '"Sit. I will tell you what you missed."'],
      ['"Friend. Sit with me a while."', '"For a friend of the house, the cup from the back. Sit."', '"There is always a place for you here. Sit, and I will tell you how things are."']];
    const LAST = { rumour: 'Find that place I told you about?', overheard: 'Those two you heard last time are still at it.', hint: 'Did my advice keep you alive?', whisper: 'I saw who was talking in your ear last time. Careful with that one.', round: 'They still talk about the round you bought.', side: 'Folk remember which side you took.', calm: 'You kept the peace last time. Kindly done.', news: 'Was my news worth the coin?' };
    const GEN_TALK = {
      crownlands: ['"The tithe-men came twice this season. The second time they brought a sergeant. Nobody was surprised."', '"My grandfather saw the old king ride through once. Says he looked tired. I think he looked like a man who knew."'],
      free_marches: ['"Out here the Crown is a rumour and the Banner is a neighbour. You learn to be polite to both."', '"Every winter the raiders come, and every spring somebody new says they will stop them."'],
      river_cities: ['"Every barge pays three times: at the lock, at the wharf and at the Exchange. Then they wonder why bread costs what it costs."', '"The Syndicate built the bridge. The Syndicate owns the bridge. The Syndicate would like a word about the bridge."'],
      voldun: ['"Somebody from this street was taken to be registered last spring. Nobody has seen her since. We do not talk about it in here. We do not talk about it anywhere."', '"The wards on the well hum at night. My children think it is singing."'],
      elven_realms: ['"Humans count years. We count rings. It makes the news very slow, and much less frightening."', '"The Wardens watch the treeline. I watch the Wardens. Somebody must."'],
      dwarven_holds: ['"The Anvil would dig through a grave if the ore ran true. The clans would rather starve on top of it. I serve both, so I say nothing."', '"Every oath in the hold is cut in stone. Some of them are cut very shallow."'],
      iceflow: ['"The ice broke early last year. Three boats went under. The fourth came back with a whale. We drank for a week."', '"Winter is a debt, and the north always pays it."'],
      orc_lands: ['"The Legion takes the best fighters and the Ash-Speakers take the best stories. The rest of us keep the taverns."', '"A brawl clears the air. A war clears the village."'],
      goblin_fens: ['"The Cartel dug under my cellar last spring. I charged them rent. They paid. Fen business."', '"The fens swallow roads, carts and promises. Ale, they leave alone."']
    };

    // ---- who keeps the tavern now ----
    C.keeperOf = function (st, id) {
      if (!C.hasTavern(id)) return null;
      const rec = (st && st.world && st.world.tvKeep || {})[id] || { gen: 0 }, gen = rec.gen || 0, H = gen === 0 && C.KEEPERS[id];
      if (H) return { id, gen, hand: true, name: H.name, desc: H.desc, lines: H.lines, talk: H.talk };
      const P = pool(id), seed = id + '|' + gen;
      return { id, gen, hand: false, name: pick(P.first, seed + '|f') + ' ' + pick(P.last, seed + '|l'), desc: pick(P.desc, seed + '|d'), lines: GEN_LINES.map((a, i) => pick(a, seed + '|g' + i)), talk: GEN_TALK[AREA_OF(id)] || GEN_TALK.crownlands };
    };
    C.keeperAt = function (st, id) { // for the place sheet: who keeps it and how well they know you
      ensureJobs(); const k = C.keeperOf(st, id); if (!k) return null; const t = C.familiarTier(st, id);
      return { name: k.name, desc: k.desc, tier: t.id, word: t.word };
    };

    // ---- keeper jobs: one per tavern, kp_<place> ----
    function hops(from) { const d = { [from]: 0 }, q = [from]; while (q.length) { const x = q.shift(); Object.keys((C.NODES[x] || {}).links || {}).forEach(y => { if (d[y] === undefined && C.NODES[y]) { d[y] = d[x] + 1; q.push(y); } }); } return d; }
    const usable = k => C.NODES[k] && !C.NODES[k].hidden && !(C.RETIRED && C.RETIRED[k]) && !C.NODES[k].stronghold && !C.NODES[k].refuge;
    function genJob(id) {
      const d = hops(id), near = Object.keys(d).filter(k => k !== id && d[k] <= 3 && usable(k)).sort((a, b) => d[a] - d[b] || (a < b ? -1 : 1));
      const tav = near.filter(k => C.hasTavern(k)), vis = near.filter(k => ['village', 'hamlet', 'town', 'market'].includes(C.NODES[k].type));
      const useTav = tav.length && (hsh(id + '|job') % 2 === 0 || !vis.length);
      if (useTav) { const t = tav[hsh(id + '|jt') % Math.min(3, tav.length)];
        return { name: 'A Cask for ' + nm(t), offer: 'The keeper rolls a small cask to your feet. "The house at ' + nm(t) + ' lent me this when my own ran dry. Take it back, with my thanks, and have a cup there while you are at it. They will want to hear I paid my debts. A tavern lives on that."',
          steps: [{ text: 'Return the cask to the tavern at ' + nm(t), tavern: t }], done: 'The cask is back where it belongs, and both houses think better of each other. The keeper pays you, and pours you one on the house.', reward: { gold: 30 } }; }
      if (!vis.length) return null;
      const t = vis[hsh(id + '|jv') % Math.min(3, vis.length)];
      return { name: 'Word from ' + nm(t), offer: 'The keeper wipes the same cup three times. "My sister lives out at ' + nm(t) + '. No word since the last market. Go and look in on her, will you, and tell me what you find. I will not pretend I am not worried."',
        steps: [{ text: 'Look in on the keeper\'s sister at ' + nm(t), visit: t }], done: 'She is well, and cross that nobody wrote first. The keeper laughs for the first time in weeks and pays you more than you asked.', reward: { gold: 30 } };
    }
    // made at load, and again for any tavern a later file adds (the Sandring comes with arena.js)
    const ensureJobs = () => Object.keys(C.NODES).filter(C.hasTavern).forEach(id => {
      if (C.JOBS['kp_' + id]) return; const H = C.KEEPERS[id], j = H ? H.job : genJob(id); if (!j) return;
      C.JOBS['kp_' + id] = Object.assign({ giver: 'general', at: id, after: null, keeper: true, hand: !!H }, j);
      if (C.GOLD && j.reward && j.reward.gold) { j.reward.gold = Math.round(j.reward.gold * C.GOLD.flat); Object.defineProperty(j.reward, '_gold', { value: 1, enumerable: false }); }
    });
    ensureJobs(); C.keeperJobs = ensureJobs;
    // a keeper's job shows only to a friend of the house, and a hand-written keeper's job only while they keep the house
    C.jobHidden = function (st, jid) {
      if (((C.JOBS[jid] || {}).minLv || 0) > S.leaderLevel(st)) return true;   // a job for a stronger company is not spoken of yet
      const j = C.JOBS[jid]; if (!j || !j.keeper) return false;
      if (!atLeast(st, j.at, 'friend')) return true;
      return !!(j.hand && ((st.world.tvKeep || {})[j.at] || {}).gen);
    };

    // ---- whispers a regular can have settled ----
    function settle(st, id) {
      const own = C.ownerOf(st, id), d = st.world.dossier; if (!own || !d || !d.got) return null;
      const open = Object.keys(d.got).filter(x => { const e = (C.LORE || {})[x]; return e && e.faction === own && C.rumourState && C.rumourState(st, x) === 'unverified' && d.got[x].day !== st.world.day; }).sort();
      if (!open.length) return null;
      const x = open[0], e = C.LORE[x];
      if (e.truth) { d.resolved[x] = 'true'; return { id: x, truth: true, text: pick(['"That one about ' + fn(own) + '? It is true. I would not say it twice, and I would not say it to anyone else."', '"True. I have poured for the men who would know. They talk when they think nobody counts the cups."'], id + x) }; }
      d.resolved[x] = 'false'; (d.news = d.news || []).push({ id: x, kind: 'false' });
      return { id: x, truth: false, text: pick(['"That story about ' + fn(own) + '? Nonsense. Somebody told it for a free drink, and it worked."', '"No. I know the people it is about. Somebody is selling you a tale."'], id + x) };
    }
    // ---- the keeper's talk, for friends: the world first, then their own stories ----
    function talk(st, id, k) {
      const own = C.ownerOf(st, id), out = [];
      if (own && D.factions[own] && C.relAtWar) Object.keys(D.factions).forEach(f => { try { if (f !== own && C.relAtWar(st, own, f)) out.push('"' + Fn(own) + ' and ' + fn(f) + ' are at war, and my cellar is full of soldiers\' tabs. I will be paid when the war ends. Or I will not."'); } catch (e) { } });
      if (C.union && C.union(st)) out.push('"One realm, they say now. The taxes have not heard. They are still coming from three directions."');
      if (C.placeEvent) { const e = C.placeEvent(st, id); if (e && e.id === 'scare') out.push('"Riders on the ridge again. I have hidden the good casks. Do not tell anyone where. Not even me."'); if (e && e.id === 'mourning') out.push('"We buried a good man this week. He drank here thirty years and never once paid on time. I will miss chasing him."'); }
      const all = out.concat(k.talk || []); return all.length ? pick(all, id + '|talk|' + st.world.day) : null;
    }

    // ---- a change of owner: the keeper stays, flees or is replaced ----
    function ownerCheck(st, id) {
      const rec = keepRec(st, id), cur = C.ownerOf(st, id) || null; let note = null;
      if (rec.owner && cur && rec.owner !== cur) {
        const old = C.keeperOf(st, id), r = hsh(id + '|' + cur + '|' + (rec.gen || 0)) % 100, O = C.TAVERN2.owner;
        if (r < O.stay) { rec.how = 'stay'; note = old.name + ' still keeps the house. "' + Fn(cur) + ' holds the place now. Ale does not care who holds the place, and neither do I."'; }
        else { const how = r < O.stay + O.flee ? 'flee' : 'replaced'; rec.gen = (rec.gen || 0) + 1; rec.how = how; known(st)[id] = 0; const nk = C.keeperOf(st, id);
          note = how === 'flee' ? nk.name + ' keeps the house now. "' + old.name + '? Gone the night ' + fn(cur) + ' came. Left the keys in the door and the till empty."' : nk.name + ' keeps the house now. "' + Fn(cur) + ' gave me the licence. The last keeper did not care for the new owners, and the new owners did not care for the last keeper."'; }
      }
      rec.owner = cur; return note;
    }
    C.keeperCheck = ownerCheck;

    // ---- wrappers ----
    { const tv0 = C.tavernVisit; C.tavernVisit = function (st, id) {
        const can = st && st.world && st.world.location === id && C.tavernState(st, id); if (!can || can.doneToday) return tv0.apply(this, arguments);
        ensureJobs(); const note = ownerCheck(st, id), W = C.TAVERN.weights, reg = atLeast(st, id, 'regular');
        if (reg) C.TAVERN.weights = Object.assign({}, W, { rumour: W.rumour * 1.6, hint: W.hint * 0.4 });
        let r; try { r = tv0.apply(this, arguments); } finally { C.TAVERN.weights = W; }
        if (!r || !r.ok) return r;
        const rec = keepRec(st, id), before = C.familiarTier(st, id), last = rec.last;
        warm(st, id, 1); const now = C.familiarTier(st, id), k = C.keeperOf(st, id), i = TIERS.indexOf(before);
        let line = k.lines[TIERS.indexOf(now)] || k.lines[0];
        if (i >= 1 && last && LAST[last] && hsh(id + '|last|' + st.world.day) % 2 === 0) line = '"' + LAST[last] + '"';
        const kp = { name: k.name, desc: k.desc, line, word: now.word, tier: now.id, up: now !== before ? now.word : null, note };
        if (atLeast(st, id, 'known') && st.world.tvPending && st.world.tvPending.id === 'news' && r.scene.choice) {
          const opt = st.world.tvPending.options.find(o => o.id === 'pay'), c = C.TAVERN2.newsCost;
          if (opt) { opt.gold = -c; opt.label = 'Pay for news (' + c + ' gold)'; opt.hint = 'A friendlier price, for a face the keeper knows.'; r.scene.choice.text = 'The keeper wipes a cup and watches you. "I hear more than I say. For you, ten gold says more."';
            r.scene.choice.options = st.world.tvPending.options.map(o => ({ id: o.id, label: o.label, hint: o.hint || null })); } }
        if (reg) { const s = settle(st, id); if (s) kp.settled = s; }
        if (atLeast(st, id, 'friend')) { kp.talk = talk(st, id, k); const jid = 'kp_' + id; if (C.JOBS[jid] && !C.jobHidden(st, jid) && !C.jobsOf(st)[jid]) kp.job = C.JOBS[jid].name; }
        rec.last = r.scene.kind; r.keeper = kp; return r; }; }
    { const tc0 = C.tavernChoose; C.tavernChoose = function (st, optId) {
        const p = st.world.tvPending, at = p && p.at, pid = p && p.id, o = p && p.options.find(x => x.id === optId);
        const r = tc0.apply(this, arguments); if (!r || !r.ok || !at) return r;
        const rec = keepRec(st, at), own = C.ownerOf(st, at);
        if (pid === 'round' && optId === 'buy') warm(st, at, 1);
        if (pid === 'side' && o && o.standing && own) { const backed = Object.keys(o.standing).find(f => o.standing[f] > 0), other = Object.keys(o.standing).find(f => o.standing[f] < 0);
          if (backed === own) warm(st, at, 1); else if (other === own) warm(st, at, -2); }
        if (pid && optId !== 'no' && optId !== 'out') rec.last = pid === 'side' ? (optId === 'calm' ? 'calm' : 'side') : pid === 'round' ? 'round' : pid === 'news' ? 'news' : rec.last;
        return r; }; }
    // turning Hostile with a faction cools every tavern it holds by one step
    { const cs0 = S.changeStanding; S.changeStanding = function (st, f) {
        const was = st && S.standingTier ? S.standingTier(st, f).id : null, r = cs0.apply(this, arguments);
        if (was && was !== 'hostile' && S.standingTier(st, f).id === 'hostile' && st.world && st.world.tvKnown) Object.keys(st.world.tvKnown).forEach(id => { if (C.ownerOf(st, id) === f) stepDown(st, id); });
        return r; }; }
    // saves: keep the two maps tidy
    { const rp0 = S.repair; S.repair = function () {
        ensureJobs(); const r = rp0.apply(this, arguments), st = r && r.state; if (!st || !st.world) return r; const w = st.world;
        if (w.tvKnown !== undefined) { if (!w.tvKnown || typeof w.tvKnown !== 'object') w.tvKnown = {}; Object.keys(w.tvKnown).forEach(id => { const n = Math.floor(+w.tvKnown[id]); if (!C.NODES[id] || !(n >= 0)) delete w.tvKnown[id]; else w.tvKnown[id] = Math.min(C.TAVERN2.cap, n); }); }
        if (w.tvKeep !== undefined) { if (!w.tvKeep || typeof w.tvKeep !== 'object') w.tvKeep = {}; Object.keys(w.tvKeep).forEach(id => { const k = w.tvKeep[id]; if (!C.NODES[id] || !k || typeof k !== 'object') delete w.tvKeep[id]; else k.gen = Math.max(0, Math.floor(+k.gen) || 0); }); }
        return r; }; }

    C.validateTaverns = function () {
      ensureJobs(); const p = [];
      Object.entries(C.KEEPERS).forEach(([id, k]) => { if (!C.hasTavern(id)) p.push('keeper ' + id + ': no tavern there'); if (!k.lines || k.lines.length !== 4) p.push('keeper ' + id + ': needs four lines'); if (!k.job) p.push('keeper ' + id + ': no job'); });
      Object.keys(C.NODES).filter(C.hasTavern).forEach(id => { if (!C.JOBS['kp_' + id]) p.push('tavern ' + id + ': no keeper job'); if (!C.KEEPER_POOL[AREA_OF(id)] && !C.KEEPERS[id]) p.push('tavern ' + id + ': no keeper pool for ' + AREA_OF(id)); });
      Object.entries(C.JOBS).filter(([, j]) => j.keeper).forEach(([jid, j]) => j.steps.forEach(s => { const t = s.visit || s.tavern; if (!usable(t)) p.push(jid + ': step place ' + t + ' cannot be reached'); if (s.tavern && !C.hasTavern(s.tavern)) p.push(jid + ': no tavern at ' + s.tavern); }));
      return p;
    };
    return true;
  }
  if (!go()) { let n = 0; (function wait() { if (go()) return; if (++n < 400 && typeof setTimeout === 'function') setTimeout(wait, 25); })(); }
})();
