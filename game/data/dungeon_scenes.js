/* Scenes at the mouth of every dungeon (design/first_visit_scenes.md, phase 6a). Written with quest(), quest_scenes.js, which explains the words and the staging.
   The first floor's scene plays the first time its fight is started, and its short line after a loss, until that floor is beaten once. What follows `won` plays when the whole
   dungeon is cleared for the first time, back at the mouth. Later runs, and a save that has cleared it before, play nothing (C.questScene).
   The four plotters' strongholds have a second scene before the last fight, where the leader speaks; their last words are the plot's own (plot_end_*, plots.js). */
(function () {
  function go() {
    const C = window.GAME_CAMPAIGN, K = C && C.FIRST_KIT; if (!K || !K.quest || !C.PLOT || !C.DUNGEONS.drake_stair || !C.DUNGEONS.last_camp || C.DUNGEON_SCENES) return false;
    const { quest, one } = K; C.DUNGEON_SCENES = {};
    const dungeon = (id, floor, X, words) => { (C.DUNGEON_SCENES[id] = C.DUNGEON_SCENES[id] || []).push(floor); quest('dg_' + id + '_' + floor, X, words); };

    dungeon('rat_run_warren', 1, { from: [3, 10], cast: [one('digger', 'A digger', 'squire', 'm', [5, 7], 'down', { race: 'goblin' })], out: { digger: [0, 5] }, won: [one('digger', 'A digger', 'squire', 'm', [4, 5], 'up', { race: 'goblin' })] }, `
* There is a hole under the reeds, propped up with somebody's table legs. A goblin is sitting beside it on an upturned bucket. He has a spade, and he is not using it.
! party
digger: I'm sacked. I dug left.
? Was left wrong? | digger: There's a river on the left. There was. It's in the sorting room now.
? How many are down there? | digger: Depends how good they swim.
? Get out of the way. | digger: See, that's how he talks. He's only the Rat King 'cause he found a hat.
digger: Nine years I've been diggin' that. You could walk to the coast in it. I don't even know what's in the boxes. I asked once, and they gave me a box to sit on.
* A dart sticks in the bucket, between his knees. Someone down the hole says, "Sorry, Mott! Thought you was customs!"
digger: They are customs! They're worse! Go on, have 'em!
won
* The digger has gone down for a look. "It's ever so nice, with nobody in it," he calls up. After a while, you hear him start to dig. He is going right.
again
digger: Mind the left.`);

    dungeon('old_toll_cellars', 1, { from: [0, 1], props: { '9,1': 'ruin_door' }, cast: [one('widow', 'An old woman', 'cleric', 'f', [8, 1], 'left')], out: { widow: [11, 0] }, won: [one('widow', 'An old woman', 'cleric', 'f', [8, 1], 'left')] }, `
* The toll house fell in years ago. An old woman is sitting in the doorway all the same, with the wall gone on both sides of her. She holds out her hand.
! party
widow: Penny to go down.
? [Give her a penny.] | widow: You're the first that ever did. Now I don't know where to put it.
? There is no toll here now. | widow: There's no house. There's a toll.
? We will go round. | widow: Everybody does. I've sat here eleven years, watchin' folk go round.
widow: My husband kept this bar. They all want his strongbox. They break each other's heads over it. I could've told 'em what's in it. Nobody's asked me. They think I'm a step.
? What is in it? | widow: His good teeth, and the money. In that order, he'd say.
? We will bring it up to you. | widow: Just the teeth, love. You've to eat, as well.
? It belongs to whoever gets it. | widow: That's what the last ones said. They're still down there, sayin' it.
* Boots on the cellar stair. Somebody below has stopped talking, and somebody else has picked up something heavy.
won
* You put the little box in her lap. She opens it, looks, and shuts it again. "There you are, you daft old man," she says. Then she holds out her hand to the next person on the road.
again
widow: That penny was for both goes.`);

    dungeon('thistledown_well', 1, { from: [0, 1], cast: [one('burner', 'A charcoal burner', 'squire', 'm', [5, 2], 'down', { portrait: 'marksman' })], out: { burner: [11, 1] }, won: [one('burner', 'A charcoal burner', 'squire', 'm', [5, 2], 'down', { portrait: 'marksman' })] }, `
* A charcoal burner is lowering a bucket into the well. He has been lowering it for some time. There is a great deal of rope on the ground, and it is all going down.
! party
burner: It don't splash.
? How deep is it? | burner: Me granddad's rope reached. Me da's didn't. Same rope.
? Then it is dry. | burner: I never said dry. I said it don't splash.
? Use another well. | burner: I do. I only come here to check. Somebody has to check.
burner: We come every month and smoke it, and it goes quiet. Then it has more little ones. I don't hate her for it. We've five of our own. But hers come up over the edge.
* The rope stops. Then, quite gently, something down there gives it back. It comes up hand over hand, and the bucket is on the end of it, and the bucket is full of eyes.
won
! face burner down
* The charcoal burner lets the bucket down. He waits. A long way below, there is a small, clean splash. He takes off his hat.
again
burner: I kept hold of the rope. I didn't know which of you'd be on it.`);

    dungeon('frozen_falls_cave', 1, { from: [0, 10], cast: [one('painter', 'A painter', 'enchanter', 'f', [5, 8], 'up', { race: 'human' })], out: { painter: [0, 8] }, won: [one('painter', 'A painter', 'enchanter', 'f', [5, 8], 'up', { race: 'human' })] }, `
* The waterfall has stopped in the middle of falling. In front of it, a woman in six coats is painting on a board. She has painted the same blue forty times, and crossed it out forty times.
! party
painter: It's moved! It was there! I'd just got it, and it's moved!
? What has? | painter: The blue. In behind the ice. It goes from left to right, when it thinks I'm mixing.
? You will freeze out here. | painter: I did, on Tuesday. It wore off.
? It is only ice. | painter: Oh, you poor thing. Who told you that?
painter: My teacher said there's a color you see once and then you're no good for anything else. He stopped painting. He sells rope, now. I thought, well, I'd like to have a look at that.
* Behind the ice, something blue comes up close to the other side, and stops. It is a good deal taller than she is. It puts out a paw, and the whole waterfall cracks.
painter: Stay there! Stay exactly there! No, not you! You lot had better do something!
won
* She has one board left. The blue on it is so bright that it is hard to look at. "It isn't right," she says, and she is crying, and she looks wonderfully happy.
again
painter: Could you go in from the other side this time? You were in my light.`);

    dungeon('drowned_idol_depths', 1, { from: [0, 10], cast: [one('gob', 'A goblin', 'rogue', 'm', [5, 8], 'up', { race: 'goblin', pose: 'lie' })], out: { gob: [11, 9] }, won: [one('gob', 'A goblin', 'rogue', 'm', [5, 8], 'up', { race: 'goblin' })] }, `
* The statue has sunk until only its mouth is left, as wide as a pond. The water runs in and does not come out. A goblin is lying on the lower lip, with one arm down the throat as far as it goes.
! party
! pose gob
gob: I want it back.
? What did you drop? | gob: I never dropped it! I offered it! Me best pan! I wanted a wife!
? Did you get one? | gob: Yeah! And she says, where's your pan?
? You cannot take back an offering. | gob: Who says? Him? He's got his mouth full!
gob: Everybody chucks somethin' in. Pans, teeth, a good pig once. And it goes down, and somethin' comes up. It used to be luck. Lately it's been comin' up with legs.
* The fen stops running. Deep in the stone there is a long, wet swallow, and then the sound of something changing its mind.
gob: It's sendin' somethin' up! Is it a pan? That ain't a pan!
won
* The idol's throat is clear. A great heap of things lies round the edge: pots, rings, a pig's bell, one pan. The goblin picks up the pan, looks at the great wet mouth, and puts a smaller pan in.
again
gob: You ain't seen a handle, have you?`);

    dungeon('sunken_cloister_crypt', 1, { from: [11, 11], time: 'Evening', cast: [one('monk', 'An old monk', 'monk', 'm', [6, 9], 'up')], out: { monk: [11, 9] }, won: [one('monk', 'An old monk', 'monk', 'm', [6, 9], 'up')] }, `
* The cloister has slid halfway into the marsh. Under the floor, very faintly, people are singing. An old monk is kneeling with his ear to the stones. He is moving his lips.
! party
monk: Shh. It is nearly my part.
? You know them? | monk: I am the third bass. I was late for evensong. I had a blister.
? The floor fell in on them. | monk: Yes. On the second verse. They have been waiting on the third for thirty-one years.
? They are dead. | monk: They are flat, too. It is the damp.
monk: They stop in the same place every night, and there is a gap where I should be, and then they start again from the top. They were never cruel men. But it gets angrier. I think they believe that I am doing it on purpose.
? Then sing it. We are with you. | monk: I have tried. I open my mouth, and I am nineteen, and I am running down that corridor.
? We will make it stop. | monk: Kindly, if you can. Brother Aldhelm has a bad hip.
? Stay up here, and keep quiet. | monk: That is what I have been doing. It has not helped.
* Below, the hymn comes to the gap. This time, they do not go back to the top. They turn round.
won
* It is quiet. Then, by himself, in a cracked old voice, the monk sings the third verse, all the way through, and the Amen. He waits a moment, and nods, as if somebody had said, "There. That was not so hard."
again
monk: They are on the second verse. You have a little time.`);

    dungeon('silt_wharf_undercroft', 1, { from: [0, 12], props: { '4,10': 'N' }, time: 'Evening', cast: [one('clerk', 'A young clerk', 'acolyte', 'm', [4, 11], 'down')], out: { clerk: [0, 11] }, won: [one('clerk', 'A young clerk', 'acolyte', 'm', [4, 11], 'down')] }, `
* Behind the last stack of crates there is a door, and in front of the door there is a young clerk. He has a lamp, a ledger, and the face of someone who wishes that he had gone home at five.
! party
clerk: There isn't a door here.
? It is behind you. | clerk: I know it is. I've been all through the ledger, and there isn't one.
? Have you told anyone? | clerk: I told the Wharf Master. He said, "What door?", and then he went in through it.
? Then you did not see it. | clerk: That's what he said! That's exactly what he said!
clerk: There's forty crates a week come in, and thirty go out. I thought I'd added wrong. I was so pleased when I found the door, because it meant I hadn't. And then I heard them load the crossbow.
? Go home. You were never here. | clerk: Thank you. Yes. Only, if you see ten crates a week, would you count them for me?
? What is in the crates? | clerk: One of them growled. I put it under "misc."
? Hold the lamp. | clerk: I'd rather hold the door. From this side.
* The door opens from inside. "It's that clerk from the office," says a voice. "He's brought friends."
won
* The clerk rules a neat line under the week. "Forty in," he says. "Forty out." He looks as though he might faint with joy.
again
clerk: I've found where it says "door". Somebody has written "window" over it.`);

    dungeon('applecourt_cellars', 1, { from: [0, 10], time: 'Evening', cast: [one('cook', 'The cook', 'cleric', 'f', [5, 9], 'up')], out: { cook: [0, 8] }, won: [one('cook', 'The cook', 'cleric', 'f', [5, 9], 'up')] }, `
* The orchard above has not been picked. At the foot of the cellar steps stands a stout woman in an apron, with a covered tray. She has been crying, and she has done her hair.
! party
cook: It's his lordship's dinner. He don't come up for it, so I take it down. I leave it on the third step.
? Does he eat it? | cook: The plate comes back clean. He never used to like liver. Now it's all he'll have.
? When did you last see him? | cook: At blossom. He said the light hurt. He said I smelled lovely.
? That is not your lord any more. | cook: I've cooked for him since he was weaned. I think I'd know.
cook: The footmen went down to fetch him, one after the other. They were good lads, grown men with mothers. And every night now there's another plate wants doin'. I've told myself it's guests.
? Give me the tray. I will take it. | cook: Would you? Tell him it's his favorite. Tell him I did the crackling.
? Do not go down there again. | cook: Who'll do his dinner, then?
? Nobody is coming back up. | cook: No. I've known it since the soup.
* A voice comes up from the dark, very soft, and very well brought up. "Is that dinner?" it says. "How kind. I can smell that there is plenty."
won
* The cook has lit all the lamps in the house and opened every shutter. She has laid one place at the long table. She looks at it, and then she lays enough for you as well.
again
cook: He sent the tray back. He says you were very fresh.`);

    dungeon('skull_quarry_pits', 1, { from: [11, 11], props: { '7,10': 'x', '8,9': 'x', '1,9': 'x' }, cast: [one('boss', 'Quarry boss', 'warrior', 'f', [5, 9], 'up', { race: 'orc' })], out: { boss: [11, 9] }, won: [one('boss', 'Quarry boss', 'warrior', 'f', [5, 9], 'up', { race: 'orc' })] }, `
* The quarry is cut in steps, and every step is bones. An orc stands among them with a tally stick. Around her are six neat heaps of skulls and one very untidy one.
! party
boss: Ours. Theirs. Ours. Dog. This one I do not know. It has two rows of teeth.
? What are you digging for? | boss: My grandmother's axe. It is down there, in my grandmother.
? What is the untidy heap? | boss: Those are the ones that come back.
? You should leave them buried. | boss: They were not buried. They were stood on. By the next ones.
boss: Two armies fought here, and nobody won, so they fought again. Ten times. We dig, and we say the names that we know. Nine days ago I lifted a stone, and a hand took the stone from me, and put it back.
? How many diggers are still below? | boss: None. I counted them out. I counted one too many out.
? We will go down first. | boss: Good. If you see an axe with a red cord, do not step on it. Do not step on her.
? One more heap will not matter. | boss: What shall I put you under?
* A skull rolls off the untidy heap. It rolls downhill, and then along, and then, without hurrying, back up.
won
* The quarry boss has an axe with a red cord across her knees. She is telling it about her children, in order of height.
again
boss: I had started a heap for you. I am glad to stop.`);

    dungeon('oathstone_crypt', 1, { from: [0, 10], props: { '5,8': 'S' }, cast: [one('keeper', 'Keeper of the chisel', 'acolyte', 'm', [5, 9], 'up', { race: 'dwarf', portrait: 'marksman' })], out: { keeper: [11, 8] }, won: [one('keeper', 'Keeper of the chisel', 'acolyte', 'm', [5, 9], 'up', { race: 'dwarf', portrait: 'marksman' })] }, `
* The Oathstone is covered with names. Here and there is a smooth place, where a name has been cut away. An old dwarf sits beneath it with a chisel in his lap. He has not sharpened it for a long time.
! party
keeper: When I take a name from the stone, I carry the dust downstairs. It seemed wrong to sweep it.
? How many have you taken? | keeper: One hundred and twelve. I remember what each of them promised.
? They broke their word. | keeper: They did. One had sworn to come home by winter. He came home in spring.
? It is only a name. | keeper: Then give me yours, and I shall show you.
keeper: They have begun to come up at night. They do not harm me. They stand and look at the smooth places, and feel them with their fingers.
keeper: Last night one of them took the chisel out of my hand, and tried to put himself back. He could not recall the spelling.
? Can they be forgiven? | keeper: It is not written that they can. It is not written that they cannot. I have looked.
? What holds them here? | keeper: The first of them. He was a king, and he will not let anyone leave before he does.
? Then we shall finish it. | keeper: Yes. I ought to have said that forty years ago. I had sworn only to cut.
* The door to the stair is open. He is quite certain that he shut it.
won
* You hear tapping as you come up. The keeper is on his ladder, at the first of the smooth places. He is cutting a name back in. He has one hundred and eleven to go.
again
keeper: They asked me who you were. I said that you had promised to come back. They were most impressed.`);

    dungeon('kings_barrow_depths', 1, { from: [2, 10], foes: { 0: { race: 'human', sex: 'm' }, 1: { race: 'human' } }, stand: [[6, 4], [4, 4], [8, 4]], time: 'Evening' }, `
* Behind the wall, the barrow door is as high as a house, and sealed with lead. Three guards stand before it. They are in good mail, without any badge. They look as if they have been told not to talk, and as if it is killing them.
! party
f0: Nobody goes in.
? Who gave that order? | f0: I can't say. …I mean I can't. Nobody'll tell us.
? What is in there? | f0: The old king, rest him. That's all. That's what we've been told to say.
? Stand aside. | f0: I'd like to. I'd like to go and stand in a pub.
f0: It's good pay. It's far too good. You don't pay a man like that to guard a dead one. And there's a thing I've wanted to tell somebody since harvest. They've got us all facin' out. But the lead's scratched on the inside edge.
f1: Gods' teeth, Hodge! You've told 'em!
? Then come away from it. All of you. | f0: They know where me mam lives.
? Let us look, and you saw nothing. | f0: I'd know I'd seen nothin'. I'd go about knowin' it.
? Last chance. | f0: Aye. I had a feelin' it might be.
won
* You put the door back as well as you can. Somebody has laid a handful of barley on the step, the way country people do for their own dead. It was not there when you went in.
again
f0: You could've had a nice life, you know. Anywhere else.`);

    dungeon('bubbling_vats_undercellar', 1, { from: [0, 11], props: { '4,9': '(' }, time: 'Night', cast: [one('bibb', 'A goblin in an apron', 'alchemist', 'm', [5, 9], 'down', { race: 'goblin' })], out: { bibb: [0, 9] }, won: [one('bibb', 'A goblin in an apron', 'alchemist', 'm', [5, 9], 'down', { race: 'goblin' })] }, `
* There is a sign at the bottom of the stair. It says "NO". A goblin in a long rubber apron is sitting under it, eating a sandwich in thick gloves.
! party
bibb: Late shift. You the feed?
? The feed for what? | bibb: Nobody's said. I chuck the bucket down, and the bucket goes quiet.
? What is kept down there? | bibb: Mistakes. They're all labeled. Some of 'em have learned to swap the labels.
? No. We are here to clear it out. | bibb: Oh! Oh, that's good. Can I go home, then?
bibb: They won't pour it away. Costs money, a batch. So the chief says, put it downstairs, it might come good. It don't come good!
bibb: It comes up! One of 'em knows me name. It don't say it nasty. It says it like me mum did. "Bibb. Biiibb."
* There is a wet slap behind the tanks, and then another, nearer. "Bibb?" says something, hopefully.
! come 2
bibb: That's him! That's Tuesday's!
won
* Bibb takes down the sign. He turns it over and thinks for a while, and then he writes "YES" on the back, and then he crosses it out. "Don't want to encourage nobody," he says.
again
bibb: He asked after you. He's learned your name, and all.`);

    dungeon('bonehall_pit', 1, { from: [0, 10], props: { '7,8': 'O' }, cast: [one('scribe', 'An old orc', 'warrior', 'm', [6, 8], 'down', { race: 'orc', portrait: 'marksman' })], out: { scribe: [11, 8] }, won: [one('scribe', 'An old orc', 'warrior', 'm', [6, 8], 'down', { race: 'orc', portrait: 'marksman' })] }, `
* You can hear the shouting from the top of the steps. At the bottom is an iron gate, and beside it sits a very old orc with one arm and a book. The book is mostly crossings-out.
! party
scribe: Name. And what shall I shout if you die?
? [Give your name.] | scribe: That is a good name. It will echo. Some do not.
? We do not plan to die. | scribe: I will write, "Did not plan to."
? Shout whatever you like. | scribe: I had a goat once that I was fond of. I will shout that.
scribe: I have fought in there. I was champion for a day. It was a long day. I will tell you what I learned. When they shout for you, it is the best thing in the world. And they are already looking past you, at the gate.
? Is that why you sit here? | scribe: I sit here so that somebody has looked at each of them, on the way in.
? Who leads the Pit now? | scribe: The Warlord. Nobody has beaten him. He has begun to look tired.
? Open the gate. | scribe: They all say it like that. I like how you said it.
* He writes you in the book, very slowly and very clearly, and blows on the ink. Then he shouts your name, and the whole hall shouts it back.
won
* The old orc turns to a clean page. He writes one name at the top, and draws a line under it. "Now," he says. "Go home. While it is still echoing."
again
scribe: I have not crossed you out. I only put a small dot.`);

    dungeon('fading_wards_vault', 1, { from: [0, 10], props: { '0,0': null, '11,0': null, '11,11': null }, time: 'Evening', cast: [one('lamp', 'The lamp-keeper', 'acolyte', 'm', [5, 8], 'up', { race: 'dwarf', portrait: 'marksman' })], out: { lamp: [11, 9] }, won: [one('lamp', 'The lamp-keeper', 'acolyte', 'm', [5, 8], 'up', { race: 'dwarf', portrait: 'marksman' })] }, `
* Under the snow there is a ring of tall pillars. Each of them should have a light in it, and only one has. A dwarf is going from pillar to pillar with a taper, and a list, and no hurry at all.
! party
lamp: Good evening. I am sorry about the dark. I am one person, and there are thirty-six.
? Where are the others? | lamp: There was a rota. I have the rota. I am all of the names on it, now.
? What happens if they all go out? | lamp: I do not know. It is the first line of the book. It says, "Do not find out."
? You are losing. | lamp: I lose two a night, and I light one. I have always been good at sums.
lamp: When I was young I asked what was underneath, and I was told to trim the wick. So I trimmed it. Sixty years. I have never once been thanked, and I have never once been needed, as far as I could tell.
lamp: And then last week something down there blew one of them out.
? Thank you. | lamp: …Oh. It is a small thing, is it not? I thought that it would be a bigger thing.
? What blew it out? | lamp: Something with breath. It had waited until I was looking.
? Then we had better go and ask it. | lamp: I shall keep this last one lit. You will see it from the stair. If you do not see it, please run.
* The last light in the ring leans over sideways. There is no wind.
won
* All thirty-six are burning. The lamp-keeper stands in the middle with the taper in his hand and nothing to do. "Well," he says. He sits down. "Well, now."
again
lamp: It is still lit. I did not sit down.`);

    dungeon('voldun_undercity', 1, { from: [0, 1], foes: { 0: { race: 'human', sex: 'f' } }, stand: [[8, 0], [10, 1], [10, 0]], time: 'Night' }, `
* The stair goes down under the tower. Each step is worn hollow in the middle. At the first landing stands a warden in grey with a lamp and a list, and two more stand behind her in the dark.
! party
f0: People carry books down. Nobody carries one up. You have your hands empty. That is the wrong way to come.
? We only want to see what is there. | f0: That is how each of us came to be standing here.
? What are you guarding? | f0: I have been asked not to wonder. I am quite good at it, except at night.
? You are not going to stop us. | f0: I have stopped forty-one. I have their names here. I say them, so as not to become fond of it.
f0: I shall tell you what I tell everyone, because it is fair. Below this landing, things are kept, and they are kept from you. Not by cruel people.
f0: We drew lots. I had a little house with a pear tree. Somebody has to stand between the pear trees and that.
? Then let us help you. | f0: You cannot help with a secret. You can only be let into it, and then there is one more of us.
? People have a right to know. | f0: Yes. I think so too. It makes this a good deal harder.
? Go home to your tree. | f0: It will be very tall by now. Please do not say any more about it.
* She turns the page, and writes the date, and waits, with the pen ready, for you to spell it.
won
* You shut the door behind you, and it seals itself. On the landing lies the list. The last line on it is not a name. It says, in small neat writing: "Water the tree."
again
f0: I had not blotted your name. I hoped that I should not have to.`);

    dungeon('carrow_dig', 1, { from: [0, 1], props: { '9,2': 'winch' }, on: true, cast: [one('winch', 'The winch-woman', 'squire', 'f', [8, 2], 'up', { portrait: 'warrior' })], out: { winch: [11, 1] }, won: [one('winch', 'The winch-woman', 'squire', 'f', [8, 2], 'left', { portrait: 'warrior' }), one('bro', 'A man in a blue scarf', 'scout', 'm', [7, 2], 'down')] }, `
* There is a hole in the floor of the tower, and a winch over it. A woman sits at the winch with a slate. She has made two columns. One says "DOWN" and the other says "UP", and they are not the same length.
! party
winch: Twelve down this mornin'. Nine up. They all say the same. "Oh, he's just behind me."
? How long has it been going on? | winch: Since the first coin. I've got it here. It's warm. Go on, feel. It's always warm.
? And you keep lowering them? | winch: They'd jump, if I didn't. I go slow. It's all I can think of to do.
? That is three more shares for you. | winch: That's what the foreman said. He laughed. He never used to laugh.
winch: My brother come up last night with both pockets full. He sat on his bed and he counted it, and he counted it, and I said, eat somethin'. He said, "I've to go back.
winch: I left a chest open." Who leaves a chest open? He'd never owned a chest. I said, what was it like? And he said, "It was pleased to see me."
* The rope jerks. Somebody is calling up the shaft. "Send more down! There's plenty! There's plenty for everyone!"
winch: That's his voice. He's on the up side. I saw him go to bed.
! focus f0
? We will find him. | winch: He's got a blue scarf. If it's him, he'll ask what's for tea. Ask him what's for tea.
? Give me your coin. | winch: I can't. I've tried to throw it in the river four times. I get as far as the river.
? Stop the winch when we are down. | winch: And who'd bring you up? No. I'm stoppin' here. I'm not havin' the columns any worse.
* The bottom of the shaft is lit with good lamps. The diggers turn round. All of them are smiling, and all of them have moved to stand in front of something.
won
* A man in a blue scarf is sitting by the winch with a blanket round him. "What's for tea?" he says. The winch-woman hits him with the slate, and then she holds on to him, and the coin in her pocket has gone cold.
again
winch: I'd put you in chalk. I hadn't pressed hard.`);

    dungeon('lowest_gallery', 1, { from: [0, 1], props: { '8,2': 'c' }, cast: [one('miner', 'A miner', 'squire', 'f', [6, 2], 'up', { race: 'dwarf' })], out: { miner: [11, 1] }, won: [one('miner', 'A miner', 'squire', 'f', [6, 2], 'up', { race: 'dwarf' })] }, `
* The old delve goes down and down. On the last landing that anyone made, a miner is guarding a trapdoor. She has put her pack on it, and a cart, and then herself.
! party
miner: We do not say what it is. If you say what it is, it knows that you have noticed.
? Then what do you call it? | miner: "The draft." Mind the draft. The draft took Dorrin's cart.
? Is it a worm? | miner: Well, now you have done it.
? Doors do not stop worms. | miner: It is not for the worm. It is for me. I like there to be a door.
miner: I will tell you how we knew. It was the walls. We cut a gallery square; it is how we are taught. And my lamp went through into one that was round. Smooth.
miner: Warm, like the inside of a cup. My father is a mason, and I thought, he would love this. And then I thought, it is exactly as wide as it needs to be.
? How far does it go? | miner: We rolled a lamp down it. I am still listening for the lamp.
? How many of them are there? | miner: There are the small ones. They are as long as this landing. They are running from something.
? You can go home now. | miner: I have said that to everyone else. I was the last to come up. I find that I would like to see someone go down.
* The cart on the trapdoor begins to rattle. So do the nails, and then your teeth. Then it stops, and it is much worse.
miner: There. That is the draft.
won
* The miner holds up her hand for quiet. Very far below, very small, there is a clink. "The lamp," she says. She waits for it to say anything else, and it does not.
again
miner: I said it was you, knocking. I said it to myself several times, and then it was.`);

    dungeon('muster_below', 1, { from: [0, 10], foes: { 0: { sex: 'm' }, 2: { sex: 'm' } }, stand: [[6, 7], null, [7, 7]], on: true, time: 'Night' }, `
* The earth has sunk, in the middle of the Hollow Fields, and there is a ramp going down. It is well made. At the bottom two dead men stand with crossed spears. They are in very old coats, and someone has polished the buttons.
! party
f0: Halt. Who comes there?
? Friends. | f0: That is not the word. But it was nicely said.
? The war is over. | f0: We have had no order to that effect.
? You are dead. | f0: Yes, captain. Since the Tuesday. We did report it.
* Behind them, as far as your lamp can reach, they are standing in rows. There must be thousands. A bugle is playing, somewhere. It has no breath in it. It is only the shape of the tune.
f0: They said, "Hold until relieved." So we hold. It is not so bad. It is dry, mostly. We dress the line at dawn, when we can tell when it is dawn. Then the fellow on my left says, "What was her name, your girl?"
f0: And I say, "I'll tell you tomorrow." I have been putting him off for some time. I do not have it any more, captain. I do not like to let on.
@ necro It is not a spell. I have looked for one. They are only doing as they were told.
> f0: Somebody has to.
? Then I relieve you. Go to sleep. | f0: I would give a great deal for that to be the word, captain. It has to be the Marshal.
? Who can give the order? | f0: The Marshal. He is at the back. He will not come out of his tent. I think that he knows.
? We will go through you, if we must. | f0: That is all right, captain. That is what we are for.
* He brings the spear down. He does it beautifully. All along the rows, thousands of buttons turn toward you at the same time.
won
* The bugle stops in the middle of a note. Up above, the grass lies down all across the Hollow Fields, in long straight rows, and then it stands up again, anyhow, like grass.
* Somebody close behind you says, in a very surprised voice, "Rose."
again
f0: Halt, who comes there? …I do know you, captain. I still have to ask.`);

    dungeon('rootdark', 1, { from: [0, 10], time: 'Evening', cast: [one('warden', 'A Warden', 'warden', 'f', [5, 9], 'up', { race: 'wood_elf' })], out: { warden: [11, 8] }, won: [one('warden', 'A Warden', 'warden', 'f', [5, 9], 'up', { race: 'wood_elf' })] }, `
* A Warden is standing in the path. That is to say, she is standing where the path was this morning. It now goes round behind her, and down, between two roots as thick as houses.
! party
warden: I have walked this trail for two hundred years. This morning it brought me here. I said, "No, thank you," and I went back. It brought me here again.
? What does it want? | warden: To show me something. Or to show something me. I have been trying to decide which.
? Trees do not move. | warden: They turn over. You do it too, when your sleep is bad.
? Then do not follow it. | warden: I have not. I have stood here since dawn, and the path has come closer.
warden: When I was small, my grandmother would put her hand on the ground at night and say, "Hush. She is dreaming." I thought that it was a thing that one says to children.
warden: I have just put my hand on the ground. I do not think that she was speaking to me.
? Who is she? | warden: Something that loved this wood before there was anyone to walk in it. I do not think that it has noticed that we are not roots.
? Is it a good dream? | warden: The wolves went down a month ago. They were grey and brown. What comes up is black, and has thorns in it.
? Then it is time that she woke up. | warden: Please, no. It is time that she slept.
* The leaves close over the sky, one at a time, like somebody drawing a curtain in a sickroom. There is no path behind you now. Down between the roots, pairs of eyes open. They are all the same green.
won
* The Warden lays her palm on the moss and waits. "She has stopped," she says. "She is only breathing."
* The trail runs off straight and ordinary through the trees, as if it had never done anything else, and was hurt that you should ask.
again
warden: It let you out. It has never let anything out. I think that it liked you, which is not good.`);

    dungeon('unburnt_library', 1, { from: [1, 1], props: { '10,1': 'O' }, stand: [[6, 3]], cast: [one('lib', 'An old librarian', 'cleric', 'f', [9, 1], 'left', { race: 'human' })], out: { lib: [13, 1] }, won: [one('lib', 'An old librarian', 'cleric', 'f', [9, 1], 'left', { race: 'human' })] }, `
* Under the ash there is a stair, and at the head of the stair there is a desk, and at the desk there is a very small old woman with a very large pair of spectacles. She has a book under one arm. It is straining.
! party
lib: I have only come to return this. It is ninety years overdue. I was a student. I was ashamed.
? You could just leave it here. | lib: I have tried that. It was on my pillow when I got home.
? What does it say? | lib: It used to be about bees. It has been listening to the others. It is about me, now.
? Burn it. | lib: They did, dear. Three times. That is what this place is.
lib: People think that a book sits there. A book waits. And they put nine thousand of them down here in the dark, with nobody to read them, so they have read one another.
lib: You cannot imagine what that does. Every one of them knows how all the others end. They are so bored. They would do anything, for a reader.
! come 0
* A page drifts up the stair, all by itself. It stops in front of your face, and turns over, politely, so that you can see the other side. It has your name on it. It has only got as far as today.
? [Look away.] | lib: Very wise. I peeked at mine. I am quite good in the middle.
? What is at the bottom? | lib: The one that finished first. It has read everything, and now it does nothing but look up.
? I do not care for reading. | lib: Oh, don't say that! They can hear you!
* Far down in the dark, nine thousand books open at once. It sounds like a very large bird, getting up.
won
* The librarian puts the book on a shelf, and pats it. It stays. She reads the spine, and then she laughs until she has to take off her spectacles. "It's about bees," she says.
again
lib: They are all talking about you. You have been taken out eleven times.`);

    dungeon('drake_stair', 1, { from: [0, 11], cast: [one('climber', 'An old climber', 'marksman', 'm', [6, 5], 'down', { race: 'human' })], out: { climber: [13, 5] }, won: [one('climber', 'An old climber', 'marksman', 'm', [6, 3], 'up', { race: 'human' })] }, `
* The stair goes up into the white until you cannot see it. Every step is as high as your chest. On the second one sits an old man with ice in his beard and his boots hanging over the edge. He is eating an onion.
! party
climber: Two! Don't tell me it's not good. It took me all mornin', and I'm seventy-eight.
? Are you going to the top? | climber: I was. In my head I was up there by noon. My knees had a meetin' about it.
? Who would build a stair like this? | climber: Somebody with long legs, who wanted to be visited. That's what keeps me awake.
? You will die up here. | climber: I might do! But not in a bed. My wife died in a bed. She was furious.
climber: We were goin' to do it together, me and her. We saw it on our honeymoon, from the caravan. She says, "Next year." Then there was the shop, and the roof, and her mother.
climber: It was always there, mind. You could see it from the yard on a clear day. Fifty-one years. We used to wave.
? Come with us. We will lift you. | climber: No, no. You'd only be lookin' after me. I want you lookin' up.
? What is at the top? | climber: It breathes out at dusk, and it snows in three countries. That's all anybody knows.
? Wait here for us. | climber: I've an onion, and a view. I'll wait till I'm told.
* He lets a ribbon fall to you, very faded, that was once red. "Tie it on somethin'," he says. "High as you get." Up in the white there is a long, slow sound. It might be wind, if wind had a chest.
won
* It is a clear evening. He is on the third step now. He has his hand up against the light, and he is looking at a speck of red, so high that it ought to be a star. He waves.
again
climber: How far'd you get? No, don't tell me. Tell me how it smelled.`);

    dungeon('oath_vault', 1, { from: [2, 10], foes: { 0: { race: 'human', sex: 'm' }, 1: { race: 'human' } }, stand: [[6, 4], [4, 4], [8, 4]], on: true, time: 'Night' }, `
* The stair under the oath-stones is lit with candles. Knights stand on both sides of it, old men most of them, each with one hand on the wall. They are saying the oath. They get to the end, and they begin again.
! party
f0: I swore it when I was seventeen. I did not put a date on it.
? The realm is at peace. Come up. | f0: So I hear. Is it a good peace? I hope that it is. It is not the one I swore to.
? Your side lost. | f0: An oath is not a side. If it stops when you lose, it was only a bet.
? You are traitors now. | f0: Yes. I looked at the word for a long time. It is odd how little it weighs, from underneath.
f0: I do not say that we are right. I am old, and I have been wrong in better company than this. But I stood beside a man on this stair, and we said the words together, and he is dead, and I am the only one left who heard him.
* He takes his hand from the wall. It has left a mark there. All the way down the stair there are marks, worn into the stone, one above another.
again
f0: You came back. I would have been disappointed, in your place, if you had not.`);

    dungeon('oath_vault', 3, { from: [0, 11], foes: { 0: { face: 'up' } }, stand: [[6, 3]], on: true, time: 'Night' }, `
* Lord Marshal Voss is on his knees in front of an empty chair. It takes him some time to get up. He does not ask for help, and the knight beside him knows better than to offer it.
! party
f0: Forgive me. One starts a prayer, at my age, and one cannot always find the end of it.
? There is no king, my lord. | f0: No. I have knelt to that chair every night for a great many years. You would think that I might have noticed.
? These men would go home if you told them to. | f0: They would. I have been trying, since you reached the stair, to want to tell them.
? Put down your sword. | f0: I was asked that once before, by a better army. But you did say it civilly.
= crown f0: You stood in my hall, and swore, and I thought, "That one will do." I want you to know that I have not changed my mind.
* He draws his sword, and salutes you with it, slowly and correctly, as he would have saluted a king.`);

    dungeon('second_counting_house', 1, { from: [0, 12], foes: { 0: { race: 'human', sex: 'm' } }, stand: [[4, 10]], on: [0], props: { '4,11': 'E' }, time: 'Night' }, `
* Under the debtors' tower there is a cellar, and in the cellar there is a counter. The man behind it looks at you, and then at a piece of paper, and then at you.
! party
f0: You are not due until the spring.
? What happens in the spring? | f0: We buy you. It is all arranged. You were quite reasonable.
? The Syndicate is finished. | f0: The sign came down. Did anyone stop owing?
? Let us through. | f0: I could quote you a figure.
f0: You won a war, and I congratulate you. And who lent you the carts? Who holds the paper on the mill that bakes the army's bread?
f0: You took the house, and you left the cellar. People always do. They never ask what it is that they are standing on.
* He folds the paper. There is a pause. From behind him comes the click of a great many crossbows, and a polite cough, and somebody saying, "Write them off."
again
f0: There is now a small charge for coming in.`);

    dungeon('second_counting_house', 3, { from: [0, 11], on: true, props: { '6,2': 'E' }, time: 'Night' }, `
* Factor Crane is at her desk. She lifts one finger, finishes the column, rules a line under it, and only then looks up.
! party
f0: You are earlier than I had allowed for. By about a quarter of an hour. I do so dislike being out.
? It is over, Factor. | f0: Nothing is over until somebody has paid for it. That is very nearly the whole of what I know.
? You could have lived well in this realm. | f0: I priced it. It came to a pension, and a garden, and being asked to dinner by people who used to be afraid of me.
? Close the book. | f0: In a moment. I am deciding which column to put you in.
= syndicate f0: I signed for you, you know. I wrote, "Sound. Will appreciate." It is the only entry I have ever been sorry to be right about.
* She blots the page, caps the ink, and moves it well away from the edge. Then she nods to somebody behind you.`);

    dungeon('sealed_scriptorium', 1, { from: [11, 11], foes: { 2: { race: 'human', sex: 'm' } }, stand: [null, null, [6, 8]], on: true, props: { '7,8': 'O' }, time: 'Night' }, `
* The door was sealed from the outside, with nine seals. There is light under it. When you break the last one, you find a man at a desk, writing. He holds up one finger for you to wait.
! party
f2: …"and were forgotten." There. Now I can hate you properly. Good evening.
? How long have you been shut in here? | f2: Since they told us that it was over. I asked them, "What was the last word?", and nobody had written it down.
? What are you writing? | f2: All of it. Every spell that your new realm has decided to be comfortable without.
? Put down the pen. | f2: People have said that to me all my life. They have always been holding something heavier.
f2: You think that we want to rule. We want to be read. Six hundred years of knowing things, and you have hung a tapestry over the door.
f2: Do you know what the Archon said, when they came with the seals? She said, "Mind your fingers." To them.
* All down the long room, pens stop. The silence is the first that the place has had in months. Then the chairs go back.
again
f2: I have written you a very good death. Do stop spoiling it.`);

    dungeon('sealed_scriptorium', 3, { from: [0, 12], on: true, props: { '5,0': 's' }, time: 'Night' }, `
* Archon Ilvane is standing under a painted window. There is a lamp behind the glass. It has been painted to look like an afternoon.
! party
f0: I am told that it has been a wet spring. One misses weather. I had them do me a window, but it is always the same Thursday.
? Come up and see it, then. | f0: What a kind thing to say. And who would mind things down here, while I stood about in the rain?
? What is it that you are so afraid of? | f0: I? I am only an old woman who sleeps badly. Ask me what sleeps well.
? Your people are finished. | f0: Yes. They have been very good about it. Some of them have even stopped looking at the door.
= synod f0: You used to borrow books, and bring them back. You have no idea how rare that is. I had such hopes of you.
* She turns down the lamp behind the window, carefully, and the afternoon goes out. "There," she says. "Now we are all in the same weather."`);

    dungeon('last_camp', 1, { from: [0, 10], foes: { 2: { race: 'human', sex: 'f' } }, stand: [[4, 6], [5, 5], [7, 6]], on: true, props: { '6,7': 'f', '8,6': 'Q' }, time: 'Night' }, `
* There is one fire in the barrow-cut, with a few riders round it. One of them sees you. She does not get up. She shifts along the log, and pats the place beside her.
! party
f2: Saved you a seat. We've a pot on. It's mostly nettles, but it's hot.
? [Sit down.] | f2: Ha! Gods' teeth, you've got some nerve. Here. Mind, it's the good bowl.
? You know why we are here. | f2: Course I do. That's no reason to do it hungry.
? This is the last of you? | f2: It's always the last of us. We were the last of us when I joined.
f2: They offered us land, did you hear? Twelve acres each and a pardon. I rode out and looked at mine. It was lovely. It had a stream. I stood in it about an hour, and I thought, what do you do?
f2: Who d'you do it with? So I came back here, and there was the old man, sittin' on that same bloody log. He'd looked at his and all.
? It is not too late to go back to it. | f2: No. I think about that stream, though. You could do worse, if it's goin'.
? We could have been on the same side. | f2: We were, love, for a bit. That's what makes it rotten.
? Finish your soup. | f2: Aye. Fair's fair. Give us a minute.
* They eat, and nobody hurries. Then she wipes out the bowl, and sets it down where it will not get kicked, and the whole camp stands up.
again
f2: Back for seconds? Sit, sit. You'll have to do your own nettles.`);

    dungeon('last_camp', 3, { from: [1, 11], on: true, props: { '5,2': 'Q' }, time: 'Night' }, `
* Old Standard is sitting on a log by the last fire, mending a bridle. He does not look up. He holds out the other end of the strap, and waits until somebody takes it.
! party
f0: Pull that tight. Tighter. There. I knew a lad once who rode forty miles on a bad strap, and d'you know what happened to him? Not a damn thing. Ruins the story, that.
? They would follow you home, if you went. | f0: Aye, they would. And I'd have to look at 'em all, sat in rows, bein' grateful.
? How many winters is it now? | f0: I stopped countin' winters. I count fires. This one's a good 'un.
? Get up, old man. | f0: I'm gettin', I'm gettin'. You try it on these knees.
= broken_banner f0: I told 'em it'd be you. Rotten luck, I said, but at least it'll be somebody who knows the songs.
* He hangs the bridle on its peg, where the next rider will find it. Then he picks up the old colors, and the whole cut goes quiet.`);

    return true;
  }
  if (!go()) { let n = 0; (function wait() { if (go()) return; if (++n < 600 && typeof setTimeout === 'function') setTimeout(wait, 25); })(); }
})();
