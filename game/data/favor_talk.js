/* What is said when a favor fight opens, and who the foes are when a favor comes round again (design/first_visit_scenes.md, phase 5).
   - The first time a favor is taken, its foes are the written ones (favor_jobs_*.js) and say their own lines (TALK). After that C.favorCast rolls every foe anew
     (class, people, sex, name; close for close, ranged for ranged; the number, level, map, objective and reward stay) and one line is drawn from LINES,
     by the kind of foe (bandOf) or the kind of fight (SPOT), none coming back until its list is used up. Guests stay the same people and may say their own repeat line.
   - TALK['faction/job'] = [ first lines [[who, text]...], the repeat line of a guest or of the narration ]; who '' is narration.
   - C.favorOpening(st) gives the lines for the fight about to start: [{ who, text }], who a name, '' or a number (that foe). Shown over the field by favorTalk (shell.js).
   State (in the favors' own store): done { 'faction/job': times settled }, said { list: [lines used] }. The roll is the same however often the sheet is opened. */
(function () {
  const TALK = {
    'crown/toll_wagon': [[["Road Brigand Chief", "That box is heavy, clerk. Let us carry it a while."], ["Toll-Clerk Marren", "You would have to sign for it. In two places."]], ["Toll-Clerk Marren", "Same road, same box. I have brought a spare pen."]],
    'crown/hold_gate': [[["Mutineer Sergeant", "I hung that gate meself. I know which hinge is bad."], ["Mutineer", "You told us they was both good!"]]],
    'crown/road_ambush': [[["Toll-Dodger", "Quiet, ain't it?"], ["Toll-Dodger Captain", "It's a road. What d'you want it to do, sing?"]]],
    'crown/trapped_on_road': [[["Mutineer Sergeant", "Evenin'. Your courier's very well. He's havin' his supper with us."], ["Mutineer Bowman", "He does a lovely impression of you lot walkin' into this."]]],
    'crown/free_patrol': [[["Sergeant Orwin", "About bloody time. I've heard every joke these men know."], ["Prison-Keeper", "There's one more, Sergeant."]], ["Sergeant Orwin", "Aye, all right. I'm in the cage again. Don't say anything."]],
    'crown/surveyor': [[["Boundary-Breaker", "You drive one more stake, love, and we'll find a place to put it."], ["Surveyor Thaw", "Could you stand a little to the left? You are on the road."]], ["Surveyor Thaw", "Do carry on. I am only counting."]],
    'crown/relieve_garrison': [[["Ford Raider Chief", "They've sent fresh ones! Good! The last lot was gettin' stale!"], ["Ford Raider Bowman", "My boots is full, Chief."]]],
    'crown/two_bridgeheads': [[["Rebel Captain", "Two crossings, and one of them. Do the sum, lads."], ["Rebel Scout", "Is it… two?"]]],
    'crown/false_toll_bars': [[["Toll-Racket Boss", "Penny to pass. Penny to look. Askin's tuppence."], ["Racketeer", "They've got axes, boss. What's axes?"]]],
    'crown/levy_chest': [[["Mutineer Quartermaster", "It's our wages. We only took it early."], ["Mutineer", "And everybody else's. We took theirs early and all."]]],
    'crown/deserter_alive': [[["Captain Vane", "I have read those rolls. Half of the men on them are dead, and somebody is still drawing their pay."], ["Deserter", "Tell 'em who, Captain!"], ["Captain Vane", "I should like to live long enough to be asked."]]],
    'crown/ledger_behind_lines': [[["Smuggler", "Did you hear somethin'?"], ["Smuggler Boss", "I heard you wakin' me up."]]],
    'crown/wayside_shrine': [[["", "The dead are standing along the verge, all facing the same way, as if they were waiting for a cart."]], ["", "They are waiting for the cart again. One of them has brought a bag."]],
    'crown/beacon': [[["Raider Chief", "Nobody lights nothin'! First one with a spark goes in the pond!"], ["Raider", "I'm only doin' me pipe!"]]],
    'synod/pilgrim_road': [[["Zealot Hermit", "That's silver, that plate. Silver's a burden, father."], ["Pilgrim-Elder Ansel", "It is pewter, my son. But I was very pleased with it, too."]], ["Pilgrim-Elder Ansel", "One more mile. I said that yesterday, but this time I have brought better shoes."]],
    'synod/ward_stone': [[["Heretic Breaker", "Forty years it's hummed at me! Forty years! You try sleepin'!"], ["Heretic Zealot", "It hums flat!"]]],
    'synod/evacuate_village': [[["Old Maret", "I'm not goin' without me chair."], ["Ned the Cooper", "She's ninety-one. I've got the chair. Just walk."]], ["Old Maret", "Ned! You've forgot the cushion!"]],
    'synod/recover_relic': [[["Relic-Thief Captain", "Four hundred years they've had it shut. Ain't you ever wondered?"], ["Relic-Thief", "We looked. It's a toe."]]],
    'synod/beacon': [[["Heretic Chief", "If that fire catches, we'll have every bell on the ridge down on us."], ["Heretic Zealot", "I brought a bucket!"], ["Heretic Chief", "Is there anythin' in it?"]]],
    'synod/desecrated_shrine': [[["", "Every grave in the parish is open. The dead are standing in rows, very straight, as though for a service that has started late."]], ["", "They have found their places again. Somebody is in the wrong row, and the others are looking at him."]],
    'synod/hold_chantry': [[["Heretic Preacher", "They have shut you out of it as well, have they not? Ask them why."], ["Hedge Priest", "I did ask. They said I had to be quiet."]]],
    'synod/pilgrim_ambush': [[["Plunderer Chief", "Remember, be polite. They're pilgrims. They hand it you."], ["Plunderer", "What if they pray at us?"]]],
    'synod/heretic_alive': [[["Preacher Odelle", "They did not send you to silence me. They sent you to fetch me, so that they can do it indoors."], ["Zealot Guard", "Get behind us, Mother."]]],
    'synod/heretic_idols': [[["Idol-Keeper", "They only brought it bread! Where's the harm in a bit of bread?"], ["Cultist", "It's the best-fed log in the parish!"]]],
    'synod/break_the_cordon': [[["Zealot Captain", "A quiet visit, was it? You've woken the whole street."], ["Zealot", "We've put the kettle on and everythin'."]]],
    'synod/two_wards': [[["Heretic Chief", "They've two to mind and we've only the one to break. Pick one."], ["Hedge Mage", "I picked. I picked the other one."]]],
    'synod/rescue_acolyte': [[["Cult Gaoler", "He's blessed, he is. He just don't know it."], ["Acolyte Perrin", "I have been telling them that I am twenty-three and I have a cold!"]], ["Acolyte Perrin", "I only went out for candles!"]],
    'synod/relic_behind_lines': [[["Cultist", "I dreamt somebody took it."], ["Cult Boss", "You dream that every night. Go back to sleep."]]],
    'syndicate/sealed_ledger': [[["Rival Enforcer", "We know the road, we know the hour, and we know it's under your coat."], ["Rival Cutpurse", "We paid extra for the coat."]]],
    'syndicate/rival_ledger': [[["House Bruiser", "The house is shut. Come back tomorrow, when it'll be shut."], ["House Knife", "Is it about the back room?"], ["House Bruiser", "There is no back room."]]],
    'syndicate/rival_scales': [[["Warehouse Boss", "That's good flour, that is. That's people's bread."], ["Warehouse Hand", "You said it was chalk."]]],
    'syndicate/defaulter_alive': [[["Defaulter Marsh", "I can pay! I can pay all of it! I only need a little more, first!"], ["Hired Knife", "Is he payin' us?"]]],
    'syndicate/contraband_run': [[["Excise Captain", "Good evening. I do hope that those are turnips."], ["Excise Rider", "One of them is ticking, sir."]]],
    'syndicate/counting_house': [[["House Knife", "Thought I heard the strongbox."], ["Counting-House Boss", "What does a strongbox sound like?"], ["House Knife", "Farther away."]]],
    'syndicate/debtors_shrine': [[["", "The dead have formed a queue. Each one is holding out an empty hand, and the one at the front has begun to count on its fingers."]], ["", "The queue is longer. It has worked out the interest."]],
    'syndicate/hold_the_house': [[["Debt-Breaker Chief", "There's my name in that book, and my father's, and his! Burn the page!"], ["Debt-Breaker", "Burn all the pages! I can't remember which is mine!"]]],
    'syndicate/market_ambush': [[["Racketeer", "No carts. It's market day, and no carts."], ["Racket Captain", "So they're late. We'll fine 'em for it."]]],
    'syndicate/caravan_escort': [[["Highwayman Chief", "Stand and deliver!"], ["Factor Imre", "To whom? I shall need a name, and a place of business."]], ["Factor Imre", "If anybody asks, these papers are worthless. They are worth a great deal. Shall we?"]],
    'syndicate/bailiff_trap': [[["Bailiff Captain", "You are hereby served. Would you like it read out?"], ["Bailiff", "It's nine pages, sir."]]],
    'syndicate/two_vaults': [[["Vault-Breaker Chief", "How long for the left one?"], ["Locksmith", "How long's the right one got?"]]],
    'syndicate/rescue_debtor': [[["Collector Boss", "Have a good look, everybody! That's what a late payment looks like!"], ["Clerk Odlin", "I was four hours late. There was a flood."]], ["Clerk Odlin", "I should like it written down that this is the second time."]],
    'syndicate/wharf_waves': [[["Wrecker Chief", "Whatever's in them barges, it's comin' off on our side!"], ["Wrecker Rifle", "What is in them, Chief?"], ["Wrecker Chief", "How should I know? It's guarded!"]]],
    'syndicate/auditor': [[["Cooked-Books Bully", "Shut the book, missus. It don't end well."], ["Auditor Pell", "I can see that. It goes wrong in March."]], ["Auditor Pell", "A moment, please. I have only just found your other set."]],
    'broken_banner/supply_raid': [[["Camp Guard", "Somebody's in with the pay, Sarge."], ["Quartermaster Sergeant", "Course they are. It's pay day tomorrow. Tell 'em to queue."]]],
    'broken_banner/snatch_standard': [[["Standard-Bearer Captain", "You have come for the rag. I will say this for it: it took four of us to get it down."], ["Guard", "It's only a tablecloth now, sir."]]],
    'broken_banner/burn_engines': [[["Engineer Sergeant", "You keep that torch away from Gertrude!"], ["Engine Guard", "He's named 'em. All three."]]],
    'broken_banner/hold_ford': [[["Garrison Sergeant", "In you go, lads! It's only water!"], ["Footman", "You said that about the moat!"]]],
    'broken_banner/free_prisoners': [[["Gaol Sergeant", "We ain't finished our dinner!"], ["Rider Harker", "I have. They gave me the crusts. I'd start with that one."]], ["Rider Harker", "I want it known that I nearly had the lock."]],
    'broken_banner/cut_through': [[["Garrison Captain", "I learned this from your people. High ground, both sides, and wait for the last man. Did I do it right?"], ["Garrison Bowman", "They're not clappin', sir."]]],
    'broken_banner/supply_ambush': [[["Teamster Guard", "Why's it always graveyards? Why don't they ever send us past an inn?"], ["Train Sergeant", "Eyes front. It's only stones."]]],
    'broken_banner/fallen_shrine': [[["", "They are still in their coats. One of them lifts a hand to you, the way a rider does when he knows you, and then he draws his sword."]], ["", "They form a line when they see you. They have left a gap in it, about your size."]],
    'broken_banner/two_roads': [[["Garrison Captain", "They are going by two roads. That means they are weak on both."], ["Scout", "Or strong on both, sir."], ["Garrison Captain", "Thank you, Scout."]]],
    'broken_banner/tax_collector': [[["Collector Edwin", "It is all in order! Every farthing! There is a receipt!"], ["Escort Sergeant", "Stop wavin' the book at 'em, sir. They want the book."]]],
    'broken_banner/message_run': [[["Picket", "Who goes there?"], ["Picket Sergeant", "You don't ask 'em, you daft sod! They'll only go somewhere else!"]]],
    'broken_banner/guide_escort': [[["Patrol Sergeant", "There's the one with the limp. Take your time, lads. She has to."], ["Scout Kell", "I've been slow since I was ten. I've never once been caught."]], ["Scout Kell", "Keep up."]],
    'broken_banner/wounded_captain': [[["Pursuit Sergeant", "Give her up. She's half dead already."], ["Captain Ravel", "Then you have only got half a job. Come and do it."]], ["Captain Ravel", "Prop me up a bit higher. I want them to see me being rude."]],
    'broken_banner/hold_the_pass': [[["Garrison Captain", "One hour. That is all they want, so that is all we need to take from them."], ["Shock Trooper", "I can do it in half."]]],
    'broken_banner/signal_fire': [[["Picket", "What if they only want to get warm?"], ["Picket Sergeant", "Then they can be warm somewhere flat!"]]],
    'broken_banner/camp_followers': [[["Cook Hob", "I ain't leavin' the pot. That pot's been in more battles than you have."], ["Marta the Laundress", "Then put it on your head and walk."]], ["Marta the Laundress", "He's brought the pot again."]],
    'realm/champion_duel': [[["The Pretender's Champion", "I do not know if his claim is good. I have only said that I would stand here."], ["The Pretender's Champion", "I expect that you were asked the same way."]]],
    'realm/signing': [[["Hired Blade", "It's only ink, Envoy. Put the pen down, and go home with all your fingers."], ["Envoy Halloran", "I have waited eleven years for that man to agree to a comma. I am not putting it down."]], ["Envoy Halloran", "There is an amendment. Forgive me. This may take a little time."]],
    'realm/two_crossings': [[["Rebel Captain", "They've a whole realm now, and they still only sent the one company."], ["Rebel Scout", "Maybe it's the good one."]]],
    'realm/relieve_fort': [[["Rebel Captain", "Seven days! What are you eating in there?"], ["Rebel", "I can smell onions, Captain. They've got onions."]]],
    'realm/clerks_out': [[["Clerk Aldwin", "We cannot possibly leave. Nothing has been stamped."], ["Herald Osbert", "Then bring the stamp!"]], ["Clerk Mirren", "I have the deeds, I have the rolls, and I have Aldwin. Go."]],
    'realm/pretender_alive': [[["Pretender Radulf", "I have the nose! Look at it! It is on the coins!"], ["Sworn Guard", "It is a bit like, to be fair."]]],
    'realm/rebel_camp': [[["Rebel Guard", "Where's the list with all the lords on it?"], ["Rebel Quartermaster", "In the tent. Where everybody knows it is. Shut up."]]],
    'realm/hostage': [[["Kidnapper Chief", "Stop there, or the lady has a worse evenin' than she's had already!"], ["Lady Verrin", "I do not see how you would manage it."]], ["Lady Verrin", "They have let me keep the book this time. Do not hurry on my account. Well, hurry a little."]],
    'realm/beacon_line': [[["Rebel Chief", "One fire, and there's four thousand men out of bed. So no fire."], ["Rebel Bowman", "It's startin' to rain, Chief!"], ["Rebel Chief", "Then the gods are with us! Put your hood up!"]]],
    'realm/river_writ': [[["Smuggler Chief", "Just drop it in the water, friend. Writs get wet. It happens all the time."], ["Smuggler", "I can't feel me legs, Chief. How long have we been in these reeds?"]]],
    'realm/bridge_waves': [[["Rebel Chief", "That's their beds on them wagons! No beds, no army!"], ["Rebel Bowman", "Can we keep the beds?"]]],
    'realm/realm_shrine': [[["", "Something has been at the old altar. The dead stand round it with their hands over their ears."]], ["", "They are standing round it again. One of them has taken its hands down, and seems to be listening."]],
    'realm/frostpeak_envoy': [[["Mountain Bandit Chief", "The dwarves said they'd talk to an envoy. They never said how much of one."], ["Envoy Thessaly", "I have climbed for three days in these shoes. Please get out of the way."]], ["Envoy Thessaly", "I have better shoes. Lead on."]],
    'realm/silvan_parley': [[["Poacher Chief", "Elves are always late. We'll be done by the time they turn up."], ["Envoy Corin", "They are not late. They are watching to see what we do."]], ["Envoy Corin", "They sent word that they would come \"when the light is right.\" I did not ask which day."]],
    'realm/wastes_breakout': [[["Raider Warlord", "You walked in with your flag up. I respect that. I will put it somewhere good."], ["Raider Bowman", "Over the door, Warlord!"], ["Raider Warlord", "Over the door."]]],
    'realm/spine_ambush': [[["Brigand", "It's too cold for caravans, Chief."], ["Frostmarch Brigand Chief", "It's too cold for us. That's why we want their blankets."]]],
    'realm/mire_pens': [[["Slaver Chief", "I've papers for every one of them!"], ["Slaver", "They can't read, Chief. That was the whole point of the papers."]]],
    'realm/survey': [[["Boundary-Breaker", "One road, is it? One law? It goes through my mother's kitchen!"], ["Surveyor Thaw", "I did write to her. She sent me a very good cake."]], ["Surveyor Thaw", "I have moved it. It misses the kitchen now. It is still a road."]],
    'realm/audit': [[["Cooked-Books Boss", "There's two ledgers in any honest business. One's for them, and one's true."], ["House Knife", "Which one's this?"]]],
    'realm/ward_stone': [[["Heretic Breaker", "One in every province, all humming the same note! Does that not frighten you?"], ["Heretic Zealot", "It frightens me. I dream in it."]]],
    'realm/standard': [[["Standard-Bearer Captain", "My lord says he rode under it."], ["Guard", "He never, sir. He bought it off a man at a fair."]]],
    'realm/shelter': [[["Rebel Preacher", "You do not even ask their names at that door! You do not know who is in there!"], ["Hedge Mage", "My sister was, last winter. I never told them that."]]]
  };
  const LINES = {
    deserters: [
      "I ain't goin' back. You can tell them that. You can tell them loud.",
      "Did they send you? Or did they just stop payin' you as well?",
      "I had a coat like yours. It weren't warm neither.",
      "Anybody want to surrender? No? I only thought I'd ask.",
      "We voted on this. I lost.",
      "I can still do the drill. Watch. Oh, never mind.",
      "That's an officer's walk, that is. Aim for that one.",
      "Me mum thinks I'm a corporal."],
    brigands: [
      "Nobody has to get hurt. But it does save time.",
      "Nice boots. What size are they?",
      "We drew straws for who goes first. I want to see them straws again.",
      "I was told this'd be a cart.",
      "If you've got any cheese, now's the time to say.",
      "I used to have a farm. It had rocks in it. Just rocks.",
      "Don't hit the big one in the bag! That's our bag now!",
      "It's nothin' personal. I rob everybody.",
      "Look fierce, lads. No, fiercer. That's just sad.",
      "You've done this before, ain't you? Damn."],
    garrison: [
      "Halt! Or don't. I get paid the same.",
      "I was off in an hour. One bloody hour.",
      "Is that them? They look shorter on the poster.",
      "Hold the line! Where's the rest of the line?",
      "I want it noted that I asked for more men.",
      "Nobody said there'd be fightin'. They said there'd be standin'.",
      "I've got a stone in me boot, and now this.",
      "Shields up. Other way up, Tam.",
      "You could come quietly. It'd be a lovely change.",
      "Somebody write down what time they turned up!"],
    heretics: [
      "They told us that you would come. They were vague about the day.",
      "I have seen the truth. It was behind the barn.",
      "Do you know what they do with the candle money?",
      "We are not a cult. We are a supper club. With views.",
      "I used to sing for them. I had a solo.",
      "Somebody has to ask! Why is it never allowed to be me?",
      "He said that the chosen ones cannot be hurt. Can I go behind a chosen one?",
      "It all came to me in a dream. Most of it. There was also a goose."],
    hired: [
      "I'll be honest with you, I don't even know what's in the box.",
      "Half up front, half after. So if you could fall over quickly, please.",
      "It is a good job. There's soup.",
      "We're told you're very good. We're told we're cheaper.",
      "Don't bleed on the stock!",
      "I've a family to feed. They eat ever so much.",
      "Would you lot be hirin', at all? After?",
      "Last man who let somebody through is workin' in the fish shed.",
      "This is private property. I can't say whose. That's why it's private.",
      "Mind the vase!"],
    bailiffs: [
      "This will go in the report. Could you spell your name?",
      "I must ask you to put that down. I must ask you twice, and then there is a form.",
      "We can do this the long way, or there is a longer way.",
      "You have the right to a receipt.",
      "Nobody is ever pleased to see us. We do notice.",
      "I shall have to confiscate that sword. Not that end first, please."],
    rebels: [
      "We had a song ready! You've come before the song!",
      "Me grandfather rebelled against the last lot. It's a family business.",
      "You've nicer tents than us. That's what it's about, really.",
      "We ain't lost yet. We've just not won for a bit.",
      "Which ones are we, again? The red ones?",
      "I came for the speech, and then they gave me an axe.",
      "They took the bridge, and the mill, and me uncle's good pig. I want the pig back.",
      "Nobody asked us. That's all. Nobody ever asked."],
    smugglers: [
      "You never saw us. Say it. Say \"I never saw you.\"",
      "We ain't stealin' it. We're movin' it.",
      "Who left the lantern on? Who left the lantern on?",
      "Every time! We can't have one quiet night!",
      "I told you we should've paid the boy to whistle.",
      "It fell off a cart. So did the cart.",
      "If you put it back where you found it, we'll say no more.",
      "There's a fee for lookin'."],
    lying: [
      "Did that bush have feet before?",
      "I've got that feelin' in me neck again.",
      "Keep talkin'. If it goes quiet, I'll get nervous."],
    trap: [
      "Surprise! …Nobody ever says it back.",
      "I've been in this ditch since breakfast.",
      "Now! Now! I said now about a minute ago!"],
    camp: [
      "I was asleep! I've got no trousers on!",
      "Is it mornin'? It had better be mornin'.",
      "That's not the cook."],
    waves: [
      "There's plenty more of us! I've counted!",
      "Is it our turn? It's our turn!",
      "You lot go first. We'll be right behind you."],
    alive: [
      "Alive? Who said alive? Is that better, or worse?",
      "I will come quietly if they will. They won't, will they?",
      "You have the wrong one. Everybody says that, do they?",
      "I can pay you more. I cannot, but I can say so.",
      "Mind the hands. I play the fiddle."],
    duel: [
      "They asked for the best, and he was ill.",
      "My side says that yours is a fraud. I expect yours says the same.",
      "No hard feelings. Well. We shall see how hard.",
      "I have a wedding on Thursday. I should like to go to it."]
  };
  // who says what: the first match on the job's foes, in this order
  const BANDS = [['heretics', /Heretic|Zealot|Cult|Idol|Hedge/], ['rebels', /Rebel|Sworn Guard|Pretender/], ['deserters', /Mutineer|Deserter/], ['bailiffs', /Bailiff|Excise/],
    ['smugglers', /Smuggler|Thief|Slaver|Racket/], ['brigands', /Brigand|Raider|Highway|Plunder|Bandit|Poacher|Toll-Dodger|Kidnapper|Wrecker/],
    ['garrison', /Garrison|Gaol|Guard(?! Rifle)|Engineer|Patrol|Pursuit|Pursuer|Picket|Train|Escort|Footman/]];
  const SPOT = { ambush: 'lying', 'break out': 'trap', 'behind lines': 'camp', waves: 'waves', 'ford waves': 'waves', 'hold ford': 'waves', 'take alive': 'alive', duel: 'duel' };
  const POOL = { warrior: 'close', rogue: 'close', berserker: 'close', monk: 'close', archer: 'far', marksman: 'far', tracker: 'far', wizard: 'caster', shaman: 'caster', enchanter: 'caster' };
  const ROLL = { close: ['warrior', 'rogue', 'berserker', 'monk'], far: ['archer', 'marksman', 'tracker'], caster: ['shaman', 'wizard', 'enchanter'], squire: ['squire', 'squire', 'rogue'], skeleton: ['skeleton', 'skeleton_archer', 'bone_archer'], skeleton_archer: ['skeleton_archer', 'skeleton'], ghoul: ['ghoul', 'skeleton', 'ghoul'] };
  const poolOf = id => ROLL[POOL[id]] || ROLL[id] || [id], DEAD = /^(skeleton|ghoul|bone_)/;
  // a target the job names is somebody else the next time, in its words as well
  const PREY = { deserter_alive: ['Captain', 'Vane', 'm', ['Fernsby', 'Gresham', 'Ruddock', 'Ludlow', 'Stroud', 'Cobbold']], heretic_alive: ['Preacher', 'Odelle', 'f', ['Eluned', 'Petronel', 'Hesper', 'Mildrith', 'Avice', 'Thomasin']],
    defaulter_alive: ['Defaulter', 'Marsh', 'm', ['Purkiss', 'Dabney', 'Tapscott', 'Whitlock', 'Gotobed', 'Nettles']], tax_collector: ['Collector', 'Edwin', 'm', ['Crispin', 'Humphrey', 'Clement', 'Fabian', 'Giles', 'Ignatius']],
    pretender_alive: ['Pretender', 'Radulf', 'm', ['Athelstan', 'Alaric', 'Aylmer', 'Baldric', 'Ranulf', 'Osbern']] };
  // names for passing foes, beside the recruits' own lists (races.js); none belongs to anyone else in the game
  const NAMES = {
    human: { m: 'Perkin Diggory Jankin Noll Col Simkin Dickon', f: 'Tibb Sukey Joan Hetty Dorcas Maudlin Parnell Jennet' },
    high_elf: { m: 'Caelion Aurelis Vaelin Serrandil Ithrel Lorindas Maelor Ondrith', f: 'Elanneth Saelith Viriel Aurenne Calisse Ilmareth Nessira Thessalin' },
    dark_elf: { m: 'Drazh Velkyn Zareth Morvane Ilzir Nyrath Sorvek Xalen', f: 'Vesryn Sszira Nyxara Malith Ilvara Zhaeris Quessa Veldrin' },
    orc: { m: 'Gruk Urzog Borgat Drokk Muzgar Krull Ragmar Thog', f: 'Ugra Shelka Bolga Yazga Morgha Ruzha Dagga Hurza' },
    goblin: { m: 'Snik Nobbin Grint Skab Wizzle Pokk Fidget', f: 'Nix Squib Pinch Skreet Mopsa Jilt Burr' } };
  const LEAD = /(?:^|[ -])(Captain|Chief|Boss|Sergeant|Quartermaster|Warlord|Leader)$/, BOW = / (?:Bowman|Rifle|Archer)$/;

  function go() {
    const C = window.GAME_CAMPAIGN, S = window.GAME_SAVE, J = window.GAME_FAVOR_JOBS, D = window.GAME_DATA; if (!C || !C.asksApi || !J || !S || !S.namesFor || C.favorCast) return false;
    const A = C.asksApi, keyOf = v => v.f + '/' + v.job, times = (st, v) => ((A.sync(st).done || {})[keyOf(v)] || 0);
    const bandOf = C.favorBand = job => { const n = job.foes.map(e => e.name).join(' '), b = BANDS.find(([, re]) => re.test(n)); return b ? b[0] : 'hired'; };

    // the favor's fight as it will be played: spec is J.build's, changed in place from the second time on
    C.favorCast = function (st, v, spec) {
      const n = times(st, v), job = J.get(v.f, v.job); if (!n || !job) return spec;
      const roll = (what, len) => A.hsh([keyOf(v), n, st.world.rng || 0, what].join('|')) % len, pick = (what, list) => list[roll(what, list.length)], dead = job.foes.every(e => DEAD.test(e.primary));
      const home = C.LAND_RACES[(C.NODES[v.at] || {}).region] || ['human'], races = Object.keys(D.races), used = new Set(), prey = PREY[v.job];
      const plain = (job.foes.find((e, i) => i && !BOW.test(e.name) && !LEAD.test(e.name)) || {}).name;
      spec.enemyBuilds.forEach((e, i) => {
        e.primary = pick('c' + i, poolOf(e.primary)); if (dead) return;
        const last = (LEAD.exec(e.name) || [])[1], word = last || (job.kind === 'duel' ? 'Champion' : BOW.test(e.name) && plain || e.name);
        e.race = roll('r' + i, 100) < 65 ? pick('h' + i, home) : pick('o' + i, races); e.sex = roll('s' + i, 100) < 35 && !/man$/.test(word) ? 'f' : 'm';
        if (i === 0 && prey) { e.race = 'human'; e.sex = prey[2]; e.name = prey[0] + ' ' + pick('p', prey[3]); return; }
        const names = S.namesFor(e.race, e.sex).concat((NAMES[e.race] || { m: '', f: '' })[e.sex].split(' ')).filter(x => x && !(prey && x === prey[1]) && !st.roster.some(u => u.name === x)); let k = roll('n' + i, names.length); while (used.has(names[k]) && used.size < names.length) k = (k + 1) % names.length; used.add(names[k]);
        e.name = word + ' ' + names[k]; });
      ((spec.extras || {}).spawns || []).forEach((sp, s) => { if (sp.kinds.every(x => typeof x === 'string')) sp.kinds = sp.kinds.concat(sp.kinds).map((x, i) => pick('w' + s + i, poolOf(x))); });
      if (prey) { const to = spec.enemyBuilds[0].name.slice(prey[0].length + 1), put = t => t.split(prey[1]).join(to); ['name', 'text', 'win', 'lose'].forEach(k => { spec[k] = put(spec[k]); }); if (spec.objective && spec.objective.label) spec.objective.label = put(spec.objective.label); }
      return spec;
    };
    C.favorSettled = (st, v) => { const a = A.sync(st), d = a.done || (a.done = {}); d[keyOf(v)] = (d[keyOf(v)] || 0) + 1; };

    // one line of a list, none twice until all have been said
    const draw = (st, list) => { const a = A.sync(st), B = a.said || (a.said = {}), all = LINES[list]; let used = B[list] || []; if (used.length >= all.length) used = [used[used.length - 1]];
      const left = all.map((x, i) => i).filter(i => !used.includes(i)), i = left[Math.floor(Math.random() * left.length)]; B[list] = used.concat(i); return all[i]; };
    C.favorOpening = function (st) {
      const v = A.sync(st).favor, T = v && v.job && TALK[keyOf(v)], job = T && J.get(v.f, v.job); if (!job) return null;
      if (!times(st, v)) return T[0].map(([who, text]) => ({ who, text }));
      const own = T[1], spot = SPOT[job.kind];
      if (own && (!own[0] || Math.random() < 1 / 3)) return [{ who: own[0], text: own[1] }];
      if (spot === 'duel' || (spot && Math.random() < 1 / 3)) return [{ who: spot === 'duel' || spot === 'alive' ? 0 : -1, text: draw(st, spot) }];
      return [{ who: -1, text: draw(st, bandOf(job)) }];   // -1: any foe on the field
    };
    C.FAVOR_TALK = TALK; C.FAVOR_LINES = LINES;
    C.validateFavorTalk = function () {
      const p = [];
      Object.keys(J.jobs).forEach(f => J.jobs[f].forEach(j => { const k = f + '/' + j.id, T = TALK[k]; if (!T) { p.push(k + ': no lines'); return; }
        const foes = j.foes.map(e => e.name), guests = ((j.extras || {}).guests || []).map(g => g.name);
        T[0].forEach(([who]) => { if (who && !foes.includes(who) && !guests.includes(who)) p.push(k + ': ' + who + ' is not there'); });
        if (T[1] && T[1][0] && !guests.includes(T[1][0])) p.push(k + ': ' + T[1][0] + ' is not a guest'); }));
      Object.keys(TALK).forEach(k => { const [f, id] = k.split('/'); if (!J.get(f, id)) p.push(k + ': no such favor'); });
      Object.values(TALK).forEach(T => T[0].concat(T[1] ? [T[1]] : []).forEach(([, t]) => { if (t.length > 235) p.push('too long: ' + t.slice(0, 40)); }));
      return p;
    };
    return true;
  }
  if (!go()) { let n = 0; (function wait() { if (go()) return; if (++n < 600 && typeof setTimeout === 'function') setTimeout(wait, 25); })(); }
})();
