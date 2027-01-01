/* Scenes for the one-time fights with beasts: eleven jobs and the seven great beasts (design/first_visit_scenes.md, phase 4). Written with quest(), quest_scenes.js.
   Many of the people were met in a wild zone's first scene; their words make sense to a party that never met them. */
(function () {
  function go() {
    const C = window.GAME_CAMPAIGN, K = C && C.FIRST_KIT; if (!K || !K.quest || C.QUEST_SCENES.quest_gq_bear) return false;
    const { quest, one } = K;

    quest('gq_bear', { map: 'snowmelt_tarn', from: [2, 11], stand: [[6, 9], [7, 10]], on: true, cast: [one('widow', 'A widow', 'cleric', 'f', [5, 9], 'up', { race: 'human', portrait: 'ranger' })], out: { widow: [1, 9] }, won: [one('widow', 'A widow', 'cleric', 'f', [6, 9], 'up', { race: 'human', portrait: 'ranger' })] }, `
* The widow is where she always is, letting her rope down into the black water. A very large bear is sitting beside her. A thin wolf is sitting beside the bear.
! party
widow: Nine hundred and sixty. Don't shout. They're no trouble, if you don't shout.
? Come away from it. Slowly. | widow: He's only lookin' in. I think he's lost somebody and all.
? That bear took a ewe. | widow: I expect he was hungry. Folk do all sorts when they're hungry.
? There is a bear beside you. | widow: I'd noticed, love. He smells of wet rug.
widow: They come down together every night. The wolf's lame, see. I've seen the bear leave him the best bit. It'll be the children next, though, won't it? Up at the meadow. I know it. I just liked the company.
! emote f0 !
! face f0 p0
* The wind changes. The bear lifts its head, and smells the iron on you.
widow: Oh, well. There it is. I'll lose count, now.
won
* The widow has sat down again. She has moved up a little, to where the snow is flattened, as if to keep the place warm. "One," she says. "Two."
again
widow: You've put him right off his fish.`);

    quest('gq_ghouls', { time: 'Evening', from: [4, 11], come: [[8, 3], [9, 3], [10, 3]], props: { '4,8': 'c' }, cast: [one('digger', 'Gravedigger', 'squire', 'm', [5, 8], 'down', { portrait: 'marksman' })], out: { digger: [1, 9] }, won: [one('digger', 'Gravedigger', 'squire', 'm', [6, 8], 'up', { portrait: 'marksman' })] }, `
* The graves are open, and the earth is heaped up on the outside. A gravedigger sits on his barrow with a handbell. There is a string tied to it, and the string goes down into the ground.
! party
digger: It's so they can ring if there's been a mistake.
? Has it ever rung? | digger: Not in thirty year. Then Tuesday it never stopped.
? What came out? | digger: Well, I buried a baker, a thief, and a man who was rude to a judge. I couldn't tell you which is which, now.
? You should dig deeper. | digger: I dig 'em the same as me father did. It ain't the depth.
@ necro They were hanged, and then nobody said anything over them. It is like leaving a door open.
> digger: I did say somethin'. I said, "There you go." I thought that'd do.
digger: They don't go nowhere, that's what gets me. All night they just walk up to the gallows, and stand under it, and walk back. Only, now they're hungry.
* The string goes tight. The bell rings once, very politely.
won
* The gravedigger fills them in again. At each one, he takes his hat off and thinks hard. "You made good bread," he says to the first. Then he says it to the others too, in case.
again
digger: They've learned to ring it on purpose. I think they like it when I come.`);

    quest('gq_bats', { from: [4, 15], cast: [one('w0', 'Watchman', 'sentinel', 'm', [8, 12], 'down'), one('w1', 'Watchman', 'squire', 'm', [9, 12], 'down'), one('w2', 'Watchman', 'squire', 'f', [9, 11], 'down'), one('w3', 'Dobb', 'scout', 'm', [10, 12], 'down')], out: { w0: [3, 12], w1: [5, 12], w2: [6, 11], w3: [6, 12] }, won: [one('w0', 'Watchman', 'sentinel', 'm', [8, 12], 'down'), one('w1', 'Watchman', 'squire', 'm', [9, 12], 'down'), one('w2', 'Watchman', 'squire', 'f', [9, 11], 'down'), one('w3', 'Dobb', 'scout', 'm', [10, 12], 'down')] }, `
* Four men of the watch are standing at the bottom of the Signal Tower with their helmets on. There are droppings on all the helmets. None of them has gone in.
! party
w0: We're watchin' it.
? What happened to you? | w0: There's one that screams. You hear it in your teeth. Dobb went up, and he come down and he's been smilin' ever since.
? There are four of you. | w0: There's about sixty of them! It's only three that matter, but there's about sixty!
? They are bats. | w0: You go up and tell 'em that.
w0: You know what I can't stand? They hang there, all wrapped up, rows and rows. And when you come up the stair with a light, they don't move. They just all open their eyes. In order.
? Stay here. We will bring your tower back. | w0: We'll be right behind you. We'll be right here, behind you.
? Lend us the lantern. | w0: Take it. Take the hat and all. You'll want the hat.
? The lambs are braver than this. | w0: The lambs ain't been up the stair.
won
* The watch climbs the tower in single file. At the top, somebody has swept a little place clean and put down a lantern. "That's my spot," says Dobb, who has stopped smiling.
again
w0: You've got the smile.`);

    quest('gq_scorpions', { from: [4, 11], come: [[3, 3], [6, 3], [4, 4]], props: { '6,8': 'left_behind' }, cast: [one('clerk', 'A young clerk', 'acolyte', 'm', [5, 8], 'down')], out: { clerk: [0, 9] }, won: [one('clerk', 'A young clerk', 'acolyte', 'm', [5, 8], 'down')] }, `
* The young clerk is standing on a pile of half-burnt books in the middle of the ash. He is holding a list in one hand and both of his shoes in the other.
! party
clerk: Good evening. Please do not get off anything.
? How long have you been up there? | clerk: Since the letter F. It is now S. They are under S as well.
? Where is the nest? | clerk: I believe that we are on it. I have been asked to call it "an area".
? You could have jumped. | clerk: I have measured it. I am not a jumper.
clerk: They like the warmth, you see. It stays warm here for months, under the top. The lamp crews lie down on it because it is the only warm ground on the road.
clerk: And so do the scorpions, for the same reason. I thought that was rather sad, until one went up my sleeve.
* The ash stirs, over there, and then over here, and then under S.
won
clerk: Would you say that they were "removed"? I am told that we do not say "stamped on".
again
clerk: I have reached T.`);

    quest('gq_imps', { from: [0, 6], on: [0], stand: [[6, 4]], props: { '5,5': '{', '10,8': 'ruin_door' }, cast: [one('carter', 'A carter', 'warrior', 'f', [4, 5], 'right', { race: 'orc' })], out: { carter: [1, 9] }, won: [one('carter', 'A carter', 'warrior', 'f', [8, 7], 'right', { race: 'orc' })] }, `
* The orc carter is standing in the red track, holding her cart by the handles. Something inside it is pulling the other way.
! party
carter: They took my other boot!
? Let go. We will help you. | carter: If I let go, they will have a cart. Think what they would do with a cart!
? How many are there? | carter: There is one, when you look. When you do not look, there are all of them.
? You have terrible luck. | carter: I have wonderful luck. It is only that it is all the same kind.
! focus f0
* A small red face looks over the side of the cart. It is wearing a baby's bonnet, and it has a needle in each hand.
carter: They do not even want any of it! I watched them. They stole a door. They put it up by itself on the sand, and they go in and out of it, all day, and they laugh.
won
* The door is still there, standing by itself in the red sand. The carter looks at it. Then she looks up and down the canyon, and goes through it, and comes back. "Hm," she says.
! walk carter 9,8
again
carter: They have voted one of them king. It is the one with the bonnet.`);

    quest('gq_bloom', { from: [2, 9], on: true, cast: [one('elder', 'An old elf', 'druid', 'm', [5, 7], 'up', { race: 'wood_elf' })], out: { elder: [9, 7] }, won: [one('elder', 'An old elf', 'druid', 'm', [5, 7], 'up', { race: 'wood_elf' })] }, `
* You smell it before you see it: honey, and warm bread, and somebody's hair. The glade is full of flowers as tall as doors. The old elf is standing at the edge, with a cup of milk that he has not put down.
! party
elder: They were not here on Monday. I am quite sure of it. I would have remembered being so happy.
? Have you seen a woman come this way? | elder: She is in there. She is asleep, and smiling. So I thought that perhaps I might lie down as well.
? Cover your mouth and step back. | elder: Yes. Yes, you are right. I have been meaning to for about an hour.
? It is eating her. | elder: …Is that what it is? And I was going to let it.
elder: It smells of the thing you would most like to be forgiven for. Did you know that? It smells of his kitchen. I never saw his kitchen. Please, cut it down. Do it quickly, before I ask you not to.
won
* Under the last of the petals you find the flat stone, and the crust from this morning. The old elf pours out the milk. His hands are nearly steady.
again
elder: I have tied myself to this tree. It was easier than being sensible.`);

    quest('gq_crabs', { from: [4, 15], cast: [one('rob', 'Robber', 'rogue', 'm', [10, 10], 'down', { race: 'goblin' }), one('r1', 'Robber', 'scout', 'm', [11, 10], 'down', { race: 'goblin' }), one('r2', 'Robber', 'squire', 'm', [10, 9], 'down', { race: 'goblin' })], out: { rob: null, r1: null, r2: null }, won: [one('rob', 'Robber', 'rogue', 'm', [10, 10], 'down', { race: 'goblin' }), one('r1', 'Robber', 'scout', 'm', [11, 10], 'down', { race: 'goblin' }), one('r2', 'Robber', 'squire', 'm', [10, 9], 'down', { race: 'goblin' })] }, `
* The polite robber is on the roof of a hut in the middle of the salt pans. So are all his friends. It is not a large roof.
! party
rob: Hello! We've been robbed!
? By whom? | rob: By a rock! I said, "That's you robbed, then," and it stood up!
? How does it feel? | rob: It's awful! Nobody said anythin' to us first!
? This is the best day we have had. | rob: Yeah, well. You ain't got his elbow in your ear.
rob: They look just like the rest of 'em. That's the trouble. You're rakin' away, and you lean on one. My cousin had his lunch on one. He was halfway through the pickle.
! come
* Out on the white pans, one of the rocks turns round to face you. Then the one that you are standing next to does.
won
rob: We owe you one! We'll only rob you a bit, next time!
again
rob: There's room up here, if you breathe in!`);

    quest('gq_ooze', { from: [10, 11], props: { '4,8': 'V', '3,9': 'V' }, cast: [one('book', 'A bookkeeper', 'apprentice', 'm', [5, 8], 'left', { race: 'goblin', portrait: 'acolyte' })], out: { book: [2, 8] }, won: [one('book', 'A bookkeeper', 'apprentice', 'm', [5, 8], 'left', { race: 'goblin', portrait: 'acolyte' })] }, `
* The pits are smoking. The bookkeeper is walking along the edge of them with a slate, counting barrels. He has a cloth over his nose.
! party
book: It doesn't add up! There's eleven barrels on the slate, and there's twelve lids!
? You came back here? | book: I know! I lay there in bed, and I thought, who's doin' the count?
? What was in the twelfth? | book: That's what's botherin' me. It says "misc."
? Somebody will put you in a sack again. | book: They might. But it'd be right.
book: See, they just tip it. All of it, in together, and nobody writes down what touched what. You can't do that. Things add up. You put a bit of this in with a bit of that, every week, for years, and one day it comes to somethin'.
! come 0
* The nearest pit rises, as slowly as bread. It puts a hand on the edge. It has not quite decided how many fingers.
book: Twelve. There we are. Twelve.
won
* The bookkeeper rubs out "misc." and writes something else, in very small letters. He shows you. It says, "SORRY."
again
book: There's thirteen, now. I think it's carried one.`);

    quest('gq_mimic', { from: [4, 11], on: [0], stand: [[6, 8]], cast: [one('wife', 'A bargewoman', 'ranger', 'f', [3, 9], 'up', { portrait: 'cleric' })], out: { wife: [0, 9] }, won: [one('wife', 'A bargewoman', 'ranger', 'f', [3, 9], 'up', { portrait: 'cleric' })] }, `
* The cairn has a new stone on it, a flat one. The bargewoman is sitting a good way off with her back very straight. She is looking at a chest.
! party
wife: That's not one of ours. I know every stone on this hill, and I know what's been left. Nobody left that.
? Whose is the new stone? | wife: The mate's. The fellow who opened it. He'd a laugh like a goose. I picked him a good one.
? Has it moved? | wife: When I blink. It's a yard nearer than it was at noon.
? You should have run. | wife: I've sat here through worse, waitin' on worse news.
wife: It knows what folk come up here for. That's what I can't forgive. They come up heavy. They come up wantin' somethin' back off the river. And there it sits, lookin' like the river's said yes.
! focus f0
* The lid lifts, about an inch. Inside it, very softly, something laughs like a goose.
won
* She rolls what is left of it down the hill and into the water, and washes her hands. Then she moves the flat stone up a little, to where it will get the sun.
! walk wife 1,2
again
wife: It's started on my husband's voice. It can't do it right. He'd never call me "dear".`);

    quest('gq_worms', { from: [3, 11], cast: [one('eater', 'An eel-eater', 'rogue', 'm', [6, 9], 'left', { race: 'goblin' })], out: { eater: [8, 11] }, won: [one('eater', 'An eel-eater', 'rogue', 'm', [6, 9], 'up', { race: 'goblin' })] }, `
* The goblin is sitting at the edge of the Sump with half an eel. He is watching a puddle. There are rings in the puddle, one inside another, and there is no rain.
! party
eater: Hear that? No. 'Cause it's not a noise. It's a feelin'. It's in the eel.
? You should not be sitting here. | eater: I know. But it's where I have me lunch.
? How deep are they? | eater: They was deep on Monday.
? It is only a puddle. | eater: It was a small puddle.
eater: Me sister's on the east side of Marshlight. Six kids, and the house has got a lean on. They think it's funny. They roll an onion down the floor. And every night the onion goes a bit quicker.
? Then we had better be quick. | eater: They come up if you stamp. I never told nobody that. I thought it was just me.
? How do we bring them up? | eater: Drop somethin' heavy. I'd drop the chest, only I ain't touchin' the chest.
? Finish your eel. | eater: It don't taste right now. You've put me off.
* He holds the eel out over the pit, sighs, and lets it go. It is a long time before anything lands. Nothing lands.
won
* The puddle is still. The goblin puts his ear to the ground and listens, and then pats it. "That's an onion stayin' put," he says.
again
eater: I brought two eels, this time.`);

    quest('gq_eyes', { from: [4, 11], on: [0], stand: [[5, 3]], cast: [one('peddler', 'A peddler', 'rogue', 'm', [8, 9], 'left', { race: 'human', portrait: 'scout' }), one('gatherer', 'A gatherer', 'ranger', 'f', [5, 6], 'up', { race: 'human' })], out: { peddler: [11, 9], gatherer: [1, 6] }, won: [one('peddler', 'A peddler', 'rogue', 'm', [8, 9], 'left', { race: 'human', portrait: 'scout' }), one('gatherer', 'A gatherer', 'ranger', 'f', [5, 7], 'down', { race: 'human' })] }, `
* A woman is standing in the middle of the glass, with her gathering basket on her arm and her face turned up. She is smiling.
* Above her hangs an eye as big as a cartwheel. The peddler is behind a rock, holding a very small piece of glass.
! party
peddler: I think it wants this back.
? How long has she been standing there? | peddler: Since yesterday. She waved at me. It weren't her that waved.
? Then give it back. | peddler: I tried! I threw it! It looked at where it landed, and then it looked at me!
? You kept one. | peddler: It's a very small one!
peddler: Somebody put it here to mind the place. That's what they say. "Don't let nobody take nothin'." And then they died, I suppose, or they forgot. Nobody ever told it that it could stop. I had a job like that.
? We will get her out. Stay down. | peddler: Don't look straight at it. It gets a sort of grip.
? How do we stop it? | peddler: You can't outstare it. I've been tryin' since breakfast.
? Go out there and wave it. | peddler: Me? I'm in sales!
! focus f0
* The woman turns her head and looks straight at you. So does the eye. They do it in exactly the same way.
won
! focus gatherer
* The woman blinks. She goes on blinking, over and over, as if it were the best thing she had ever tasted. The peddler gives her the piece of glass. He does not charge her for it.
! walk peddler 6,8
again
peddler: It followed me to the privy.`);

    quest('gq_ember_crown', { from: [0, 11], stand: [[6, 7]], cast: [one('taster', 'An old alchemist', 'alchemist', 'm', [3, 9], 'right', { race: 'goblin' })], out: { taster: [5, 11] }, won: [one('taster', 'An old alchemist', 'alchemist', 'm', [3, 9], 'right', { race: 'goblin' })] }, `
* The biggest pool has gone red, and it is boiling. The old alchemist is sitting beside it with his spoon across his knees and both eyebrows burnt off. He looks wonderful.
! party
taster: Number twelve! It sat up!
? Are you burned? | taster: All over! Listen! It took me spoon, and it gave it back!
? What did you put in it? | taster: Nothin'! A bit of everythin'! I was just rinsin' out!
? This is your fault. | taster: D'you think so? D'you really think so? All of it?
! come 0
* The pool heaves. Something rises in the middle of it, round and glowing, as big as a house. There is a ring of fire standing up on its head.
taster: It made the crown itself. I never showed it a crown. Twenty-nine years old, and I've gone and made a king.
* It leans down over the edge. The reeds catch fire. Along the road, one after another, so do the salt carts.
taster: …Oh. Oh, no. There's people on them carts.
? You did not mean this. | taster: That's what'll be in the song, though, ain't it?
? How do we kill it? | taster: It don't like the cold. Nobody does. I'm sorry. I'm talkin' to it.
? They will remember your name now. | taster: Not like that. Please. Not for that one.
won
* The pool goes dark. The old alchemist crosses out number twelve, and underneath it he writes, "DON'T." He thinks for a moment. "Well," he says, "that's some use to somebody."
again
taster: It's got a little court now. It's two frogs.`);

    quest('gq_molten_horns', { from: [0, 9], stand: [[11, 3]], cast: [one('smelter', 'Smelter', 'squire', 'f', [4, 7], 'right', { race: 'orc', portrait: 'warrior' })], out: { smelter: [2, 9] }, won: [one('smelter', 'Smelter', 'squire', 'f', [3, 7], 'right', { race: 'orc', portrait: 'warrior' })] }, `
* Hot wind blows down the dry riverbed. An orc smelter is walking backward up the Run, banging two pans together. She is leading something.
! party
smelter: Do not stop me! If I stop, it will go back!
? Back to where? | smelter: To the gallery! I left three people holding a door!
? You brought it here? | smelter: Here there is nobody! There was nobody! Why are you here?
? You woke it. You can have it. | smelter: Yes! That is what I am doing!
smelter: We dug where the old ones had stopped digging. They had left their tools in a row, very neat. I said, look, free tools.
smelter: I did not ask why a person would put down their hammer, and walk away, and not run. They did not want to wake it.
! come
* Round the bend comes a bull as tall as a gate. The red grit turns to glass where it steps. Two pieces of it fall off, and get up, and follow.
smelter: My arms are finished. I have been hitting these pans since dawn. Somebody else must be loud.
? Rest. We will be loud. | smelter: Good. Good. I will sit here and be quiet. I have forgotten how.
? Give me the pans. | smelter: Hit the big one. It hates the big one.
? It can hear us breathing. | smelter: Then breathe at it. Breathe like you mean it!
won
* The smelter puts the pans down in the red sand, side by side, very neat. She looks at them. Then she picks them up again, and runs for the gallery.
! exit smelter 6,9
again
* You can hear the pans from a mile away. She has not stopped.`);

    quest('gq_thunder_bull', { time: 'Night', from: [4, 11], stand: [[5, 3]], props: { '5,4': 'brazier_cold' }, cast: [one('keeper', 'The keeper', 'squire', 'm', [5, 8], 'down', { portrait: 'marksman', pose: 'lie' }), one('fire', 'Fire', 'squire', 'm', [4, 8], 'down', { art: 'f' })], out: { keeper: null, fire: null }, won: [one('keeper', 'The keeper', 'squire', 'm', [5, 6], 'up', { portrait: 'marksman' }), one('fire', 'Fire', 'squire', 'm', [6, 5], 'down', { art: 'f' })] }, `
* The beacon is dark and the sky is black. The keeper is lying on his stomach in the wet grass, curled round something. It is the little flame, in its iron cage.
! party
keeper: Keep low. It don't like anythin' that's taller than it is.
? You stayed up here? | keeper: The new keeper ran. Good. I told her to. Somebody's got to know how to light it, after.
? Is the fire out? | keeper: The big one is. This one ain't. It went out on me the once. It ain't goin' to do it twice.
? Leave it. It is only a candle. | keeper: So's the sun, if you're far enough off.
keeper: I always said, what counts as trouble? Three farms weren't enough. I sat there and asked myself, would they thank me for it?
keeper: Well, this is trouble. This is the real thing, as big as you like. And I couldn't light it. It was stood on the wood.
! come 0
* The lightning shows it to you: a bull on its hind legs at the top of the hill, with its arms out wide. Every time it bellows, the sky does what it is told.
? Keep that flame alive. We will clear the hill. | keeper: Forty years I've wanted somebody to come when it was lit. You came when it weren't.
? Stay down until it stops. | keeper: I can stay down. I've had years of sittin'.
? Nobody would have come anyway. | keeper: No. But they'd have known.
won
* The keeper opens the cage and lights the beacon himself. Far off, on another hill, somebody answers it. He watches the two fires for a long time. "There," he says. "It works."
again
keeper: Still lit. Look. Still lit.`);

    quest('gq_shrine_pool', { time: 'Night', from: [4, 13], stand: [[5, 4]], cast: [one('teller', 'An elf woman', 'ranger', 'f', [5, 8], 'down', { race: 'wood_elf' }), one('p_a', 'A pilgrim', 'acolyte', 'f', [3, 10], 'up', { race: 'wood_elf' }), one('p_b', 'A pilgrim', 'squire', 'm', [7, 10], 'up', { race: 'human' }), one('p_c', 'A pilgrim', 'scout', 'f', [8, 11], 'up', { race: 'wood_elf' })], out: { teller: [0, 10], p_a: null, p_b: null, p_c: null }, won: [one('teller', 'An elf woman', 'ranger', 'f', [5, 8], 'up', { race: 'wood_elf' })] }, `
* There is light between the trees, where there should not be any. People with bare feet are walking toward it, smiling, in a line. The elf woman stands across the path with her arms stretched out, and they walk round her.
! party
teller: Please. Please, sit down. I will tell you anything. I have four hundred years of news.
! stroll p_a 3,8
! stroll p_b 6,8
! stroll p_c 8,8
? What has happened to them? | teller: They looked at it. It is very beautiful. Do not look at it.
? How many have gone in? | teller: I have been telling the tree. I have had to tell it so many names today.
? They seem happy enough. | teller: They are. I never knew that a thing could be so cruel.
teller: It was a small pool. You could cover it with a cloak. People came and asked it for things: a child, a good harvest, one more year.
teller: And it only ever lay there, and listened. I think it has been listening for so long that it has decided to answer.
! come 0
* The light stands up. It is as tall as the trees, and it has a crown, and there are shapes inside it with their hands folded. It holds out its arms.
@ paladin That is not holy. I know what it feels like, to be looked at by something holy. It does not want you.
> teller: Then tell them so. They would believe it, from you.
? Keep talking to them. Say anything. | teller: Two girls were born in the spring. And a boy. A boy who will not stop shouting…
? Lie them down, if you have to. | teller: I have tripped nine of them. I said that I was sorry each time.
? They made it. They asked and asked. | teller: Yes. Nobody ever came to ask it how it was.
won
* It is a small pool again. The elf woman kneels beside it. She does not ask it for anything. She tells it about the boy who will not stop shouting.
again
teller: I have sung to them until my voice went. They like the one about the goat.`);

    quest('gq_old_creditor', { from: [0, 2], on: [0], cast: [one('tender', 'The beacon-tender', 'beastlord', 'm', [5, 2], 'right', { race: 'dwarf' })], out: { tender: [2, 4] }, won: [one('tender', 'The beacon-tender', 'beastlord', 'm', [5, 2], 'right', { race: 'dwarf' })] }, `
* The great brazier is burning again. Something is lying in it, wound round and round the fire, as grey as the mountain. The beacon-tender sits on his upturned bucket, a polite distance away. He is whispering.
! party
! focus f0
tender: It is asleep. It came in the night, and it got in with the fire, and it went to sleep.
? Is your fire all right? | tender: I think that it is pleased. They are about the same age. Well, no. But they have both waited a long time.
? What does it want? | tender: What it is owed. That is how the song goes. The song does not say what.
? It is in your way. | tender: I have said, "Excuse me."
tender: We took the mountain, you see. That is what my grandmother sang. We came with our lamps, and we took the iron and the gold and the good dry halls, and we said, whose is this?
tender: And nobody answered. So we said, then it is ours. And it had answered. It is only that it speaks slowly.
! focus f0
* One eye opens. It is the color of a coin. It looks at you, and at the dwarf, and at all the small lit windows down the mountain. It is counting.
? Is there nothing we could give it? | tender: Everything. I think that it would be about everything.
? The debt ends here. | tender: You are not supposed to say that. Nobody has ever said that. Do you think it will work?
? Then it should have charged interest. | tender: I think that this is the interest.
won
* The beacon-tender lays one gold coin on the cold stone of the peak. "It is not enough," he says. "But somebody should have started."
! walk tender 7,2
again
tender: It has gone back to sleep. It is not worried about you. I would be a little offended.`);

    quest('gq_dawn_drake', { time: 'Night', from: [0, 13], cast: [one('smuggler', 'A smuggler', 'rogue', 'm', [4, 11], 'down', { portrait: 'scout', pose: 'lie' })], out: { smuggler: [0, 10] }, won: [one('smuggler', 'A smuggler', 'rogue', 'm', [4, 11], 'down', { portrait: 'scout' })] }, `
* It is still dark on the peak. A man is lying flat on the stones, in his socks. Somebody has glued a honey pot back together, and he is holding it.
! party
smuggler: I only come back for me pot!
? You came up here for that? | smuggler: It was me mum's! I'd got it all stuck, and I looked up, and it was mornin'! And it ain't time for mornin'!
? Where is it now? | smuggler: It goes round the back. It comes up when the sun does. It likes to be first.
? It can have you. | smuggler: It had a good look! I don't think I was shiny enough!
smuggler: I'll tell you what's wrong with it. I work nights. I know what dark's for. It's for sheep to lie down in, and for folk to get some peace.
smuggler: That thing don't hold with it. It went over that flock, and they lifted their heads up. Every one. Like they was bein' called in.
! come 0
* The edge of the sky turns gold. Then, a little to the left of it, so does something else.
? Stay flat. Keep your eyes shut. | smuggler: I can see it through 'em!
? Fight with your back to the light. | smuggler: Which one?
? Then we will put it out. | smuggler: I ain't never heard nobody say that about a mornin'.
won
* The sun comes up by itself, rather late, and not very bright. The smuggler takes off his hat to it. Then he goes home to bed, with his pot.
! exit smuggler 0,11
again
smuggler: It's had three mornin's already, and it's only Tuesday!`);

    quest('gq_deep_drake', { time: 'Evening', from: [3, 15], cast: [one('toll', 'The toll-keeper', 'cleric', 'f', [8, 10], 'down', { race: 'goblin', pose: 'lie' })], out: { toll: null }, won: [one('toll', 'The toll-keeper', 'cleric', 'f', [8, 9], 'down', { race: 'goblin' })] }, `
* The bridge is making a noise. The toll-keeper is lying on it, face down, with her arms and legs spread out. Her jar stands beside her, and all the teeth in it are chattering.
! party
toll: Don't stop walkin'! If you're on, be on! It helps!
? What are you doing? | toll: Holdin'! Same as they are! There's somethin' pushin' up!
? The bridge is going to break. | toll: It ain't a bridge. It never was. It's a lid.
? Get off it, then. | toll: And leave me mum to do it on her own?
* You look down through the ribs. The water is gone. There is only dark there, and the dark has wings folded in it.
toll: I thought it was so we'd not get our feet wet. That's what she always told me. "So folk can get across." All them years, and all them teeth.
toll: They knew. Every one of 'em that went in, they knew, and they never said, 'cause they didn't want us lyin' awake.
* The third rib on the left cracks, from end to end. It does not break.
? They have held it long enough. Let them rest. | toll: D'you hear that, Mum? You can put it down. These ones'll take it.
? When it comes up, run for the bank. | toll: I'll be right here. I'm third rib on the right.
? Then let it out, and we will kill it. | toll: All of you! Hear that? After three! One—
! pose toll
! exit toll 8,12
! come
* The bridge lets go, all together, like a breath. What comes up between the bones has no shadow. Yours is leaning toward it.
won
* By morning, the bridge is back. Nobody saw it done. The toll-keeper walks across, slowly, feeling with her feet. On the far side she stops. "There's one more rib than there was," she says. "I don't know whose that is."
! walk toll 8,11
again
toll: They got the lid back on! Took all of 'em! They can't do it again!`);

    return true;
  }
  if (!go()) { let n = 0; (function wait() { if (go()) return; if (++n < 600 && typeof setTimeout === 'function') setTimeout(wait, 25); })(); }
})();
