/* The first time the party walks into a capital (design/first_visit_scenes.md, phase 6b): a quiet scene in the city, never a fight. The four human ones play on their siege maps
   and lead straight into that faction's own first meeting (meetings.js), which C.firstPlayed sets off on the same visit when it is due.
   - capital(id, X, words): an entry in C.FIRST, so the map's star, the warning, the end of the journey and the record are those of the wild zones.
     X: map, props (added to it; noProps those when `no` plays), holder (whose city it is when `yes` plays; otherwise `no`), only (played only while this faction holds it), time, zoom, P (where the party stands),
     from (where it walks in), cast, off [ids not there when `no` plays], no { P, from, at: { id: place } } (what is different then). Places are [column, row] as the map was written, not stored tiles.
     words: yes / no (the start), both (the middle), yes2 / no2 (the end), in the plain-text form of quest_scenes.js, with three more orders:
     "! zoom n x,y|who ms" (glide there), "! march x,y x,y ..." (the party walks to those places), "! lift x,y ..." (it is simply there next).
   Nobody here assumes the leader's race, home or faction. */
(function () {
  function go() {
    const C = window.GAME_CAMPAIGN, D = window.GAME_DATA, CITY = window.GAME_CITY, K = C && C.FIRST_KIT; if (!K || !K.read || !CITY || !D.maps.sg_crown_keep_3 || !D.maps.scn_ironforge_gate || !D.maps.scn_deepdelve_hall || !C.checkMoves || C.FIRST.crown_keep) return false;
    const { one, company, dress, read } = K;
    function capital(id, X, words) {
      const at = v => CITY.leanAll(X.map, v), key = 'first_' + id, lines = (...k) => k.flatMap(x => words[x] ? words[x].trim().split('\n') : []), holds = st => !X.holder || C.ownerOf(st, id) === X.holder, side = st => holds(st) ? X : Object.assign({}, X, X.no);
      const put = (name, props) => dress(name, X.map, Object.fromEntries(Object.entries(props).map(([t, c]) => [at(t.split(',').map(Number)) + '', c]))), map = X.props ? put(key, X.props) : X.map, noMap = X.noProps ? put(key + '_no', X.noProps) : map;
      C.FIRST[id] = { scene: key, map, capital: true, only: X.only || null };
      C.SCENES[key] = { map: st => holds(st) ? map : noMap, place: C.NODES[id].name, time: X.time || 'Morning', zoom: X.zoom, talkZoom: X.talkZoom, raw: true,
        cast: st => { const N = side(st); return company(at(N.P), { off: true }).concat(at(X.cast.filter(c => holds(st) || !(X.off || []).includes(c.id)).map(c => N.at && N.at[c.id] ? Object.assign({}, c, { at: N.at[c.id] }) : c))); },
        steps: st => read(st, { tiles: { P: at(side(st).P), E: [] }, from: at(side(st).from), lean: at }, holds(st) ? lines('yes', 'both', 'yes2') : lines('no', 'both', 'no2')) };
    }

    capital('crown_keep', { map: 'sg_crown_keep_3', holder: 'crown', zoom: 1.6, talkZoom: 4.6, P: [[8, 22], [7, 22], [9, 22], [7, 21], [9, 21], [10, 22]], from: [8, 30],
      cast: [one('woman', 'Woman with a goose', 'squire', 'f', [8, 20], 'down', { race: 'human' }), { id: 'goose', name: 'Goose', primary: 'squire', team: 'P', at: [6, 21], face: 'left', art: 'goose' }, one('old', 'An old man', 'marksman', 'm', [9, 20], 'up', { race: 'human' }), one('crier', 'The crier', 'bard', 'm', [7, 9], 'down', { race: 'human' }), one('q0', 'Petitioner', 'squire', 'm', [7, 18], 'up', { race: 'human' }), one('q1', 'Petitioner', 'acolyte', 'f', [8, 18], 'up', { race: 'human' }), one('q2', 'Petitioner', 'scout', 'm', [7, 16], 'up', { race: 'human' }), one('q3', 'Petitioner', 'cleric', 'f', [8, 15], 'up', { race: 'human' }), one('q4', 'Petitioner', 'squire', 'f', [8, 14], 'up', { race: 'human' }), one('q5', 'Petitioner', 'warrior', 'm', [8, 13], 'up', { race: 'human' }), one('q6', 'Petitioner', 'acolyte', 'm', [7, 13], 'up', { race: 'human' }), one('q7', 'Petitioner', 'scout', 'f', [7, 12], 'up', { race: 'human' }), one('q8', 'Petitioner', 'bard', 'm', [6, 11], 'up', { race: 'human' }), one('q9', 'Petitioner', 'squire', 'm', [6, 10], 'up', { race: 'human' }), one('g0', 'Keep guard', 'sentinel', 'm', [7, 5], 'down', { race: 'human' }), one('g1', 'Keep guard', 'sentinel', 'm', [9, 5], 'down', { race: 'human' }), one('w0', 'Traveler', 'acolyte', 'f', [6, 26], 'up', { race: 'human' }), one('w1', 'Traveler', 'scout', 'm', [10, 25], 'up', { race: 'human' })],
      off: ['woman', 'goose', 'crier', 'w0', 'w1', 'q0', 'q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7', 'q8', 'q9'], no: { P: [[8, 12], [7, 12], [9, 12], [7, 13], [8, 13], [9, 13]], from: [8, 15], at: { old: [10, 10] } } }, {
      yes: `
* The bridge is wide enough for four carts, and today it is full of feet. You cross with the crowd, past the lily ponds and up the steps.
! stroll w0 5,21
! stroll w1 11,21
! zoom 4.4 8,27 2000
! party
! zoom 2.8 8,13 2400
! zoom 2.6 8,5 2400
! zoom 4.6 woman 2400
woman: Back of the line's behind me. Mind the goose. He's evidence.
? Evidence of what? | woman: He's my goose. My neighbor says he's his goose. Look at him. Does he look like he'd live with my neighbor?
? What is everyone waiting for? | woman: The Keep hears petitions. You walk three days, you stand for one, and somebody important says "Hm."
? Let us through. | woman: Oh, everybody's tried that, love. There's an earl, nine back. He's had to borrow a hat.
! focus old
* An old man in his best coat is standing just ahead. He has a scrap of paper in his hand. When the line moves, he steps out of it, and waves you past him.
old: You go on. I ain't quite ready.
woman: He does that. He gets right up to the front, and then he goes round to the back again. He's done it eleven years.
? What did you come to ask for? | old: Nothin'. Just for him to say it. My lad's name, out loud. He was at Marrow Ford, and it ain't on any wall.
? We could go up with you. | old: That's good of you. Next month. I'll have the words right, next month.
? You are holding up the line. | old: Aye. I am, ain't I? I expect it's the only line I ever held.
! emote goose !
* The goose bites the earl. In the noise, the old man folds his paper very small, and goes round to the back.
! stroll old 9,23
! zoom 3.4 crier 1400
crier: Next! Move up! Move up!`,
      no: `
* The plaza is empty. The rope for the queue is still up, and one old man in his best coat is standing at the very front of it, holding a scrap of paper.
! zoom 2.8 8,6 2400
! zoom 4.4 8,12 1800
! party
! look old
! zoom 4.6 old 1400
old: They ain't hearin' petitions no more. So there's nobody in front of me. I thought, well, now I can't go round to the back.
? Then tell us. | old: …Robin. He was called Robin. There. That weren't so bad.
? Nobody is coming. | old: No. But I'm first.
? Go home. | old: I will, in a bit. I've never seen it from up here.` });

    capital('river_cities', { map: 'sg_river_cities_2', holder: 'syndicate', zoom: 1.6, talkZoom: 4.6, time: 'Midday', P: [[4, 18], [3, 18], [5, 18], [3, 19], [4, 19], [5, 19]], from: [0, 19],
      cast: [one('guide', 'Street guide', 'rogue', 'm', [2, 16], 'down', { race: 'human' }), one('keys', 'Key-minder', 'cleric', 'f', [4, 16], 'down', { race: 'human' }), one('man', 'A man', 'squire', 'm', [7, 11], 'left', { race: 'human' }), one('clerk', 'Clerk', 'acolyte', 'm', [6, 4], 'down', { race: 'human' }),
        one('b0', 'Porter', 'squire', 'f', [1, 11], 'right', { race: 'human' }), one('b1', 'Merchant', 'bard', 'm', [3, 9], 'down', { race: 'human' }), one('b2', 'Porter', 'scout', 'm', [7, 12], 'up', { race: 'human' })], off: ['clerk'] }, {
      both: `
* The street goes over water, and under houses, and over water again. Everybody is carrying something and nobody is looking at it. A man steps out in front of you with his hand open.
! stroll b0 6,12
! zoom 4.4 4,18 2000
! party
! walk guide 3,17
guide: Penny to know the way. Tuppence to know the short way. For three, I never saw you.
? The short way, please. | guide: You're on it! That's tuppence.
? We can find it ourselves. | guide: Everyone does, in the end. It's the wet bit they want to avoid.
? Move, or swim. | guide: That one's free. I like a customer who knows what he wants.
! stroll guide 0,18
! focus keys
* On the bridge sits a woman with a tray in her lap. It is full of keys. She is oiling one of them with a feather.
keys: They're not for sale. People always ask. It's the town for it.
? Whose are they? | keys: When you can't pay on your house, you hand in your key. Well, they have to put them somewhere.
? Why do you oil them? | keys: So they'll turn. You'd not want to get it back and have it stick.
? Does anyone ever get one back? | keys: …I've only been doing it twenty-six years.
keys: They come by to look, of an evening. They don't say that's what it is. They say, "Nice night." And I turn the tray a bit, so theirs is on top. I'm meant to charge a penny for a look. I keep forgetting.
! walk man 5,16
! face man down
* A man has stopped at the rail, with his hat in his hands. He looks at the water. "Nice night," he says. It is the middle of the day. She turns the tray.`,
      yes2: `
! zoom 3.2 clerk 2000
clerk: In, in, if you're coming in! The door's open! She likes it open!`,
      no2: `
! zoom 3 6,3 2200
* Across the water, a great green door has been nailed up. Somebody has already hung a price on the nails.
! zoom 4.6 keys 1800
keys: They've all gone, them that took the keys. Nobody's come for the tray. I don't know who I'd give it to. I don't know which doors.
? Give them back. All of them. | keys: I have thought of that. I've thought of just walking down the street and seeing who cries.
? Keep oiling them. | keys: Oh, yes. They'd only stick.
? Then they are yours now. | keys: What would I want with four hundred houses? I've only the one chair.` });

    capital('voldun', { map: 'sg_voldun_2', holder: 'synod', zoom: 1.6, talkZoom: 4.6, props: { '6,18': 'O' }, P: [[5, 19], [4, 19], [6, 19], [3, 19], [7, 19], [2, 19]], from: [1, 19],
      cast: [one('taker', 'The name-taker', 'apprentice', 'm', [5, 18], 'down', { race: 'human' }), one('woman', 'An old woman', 'cleric', 'f', [3, 15], 'up', { race: 'human' }), one('b0', 'Neighbor', 'squire', 'm', [2, 11], 'right', { race: 'human' }), one('b1', 'Pilgrim', 'acolyte', 'f', [6, 7], 'left', { race: 'human' })] }, {
      yes: `
* The lanes go up the hill like a folded ribbon. At the first bend there is a desk, and at the desk there is a man with a very large book. He does not look up. He dips his pen.
! zoom 4.4 5,18 2000
! party
taker: Name?
? [Give your name.] | taker: Thank you. Is that with one of those, or two? I do like to get it right. You'll be in here a long time.
? What is it for? | taker: So that somebody knows you were here. Most people find that a comfort. Some go quite pale.
? We would rather not. | taker: "Would… rather… not." There. It is surprising how many of you there are.`,
      no: `
* The lanes go up the hill like a folded ribbon. At the first bend there is a desk, and at the desk there is a man with a very large book. He does not look up. He dips his pen.
! zoom 4.4 5,18 2000
! party
* The man at the desk is still writing, although nobody has collected the book.
taker: They told me to stop. I said, "And who told you? What was the name?" And they would not say. So I have put them down as "they".
? You can go home. | taker: I have written down everybody who ever came up this hill. I find that I should like to be told by somebody who is not in it.
? Are we in there? | taker: You are now. It was a good page. I am glad that it was you.
? Burn the book. | taker: Some days I think so. And then somebody climbs all this way to ask me, "Did my brother come through?"`,
      both: `
! zoom 3 4,13 1800
* Every door up the lane has a circle chalked on it, with a line through. An old woman is going over hers with great care. She has chalk on her nose.
! march 5,15 6,15 7,15 8,15 2,15 1,15
! look woman
woman: It keeps the bad out. I do mine every mornin'. I can't read it. I just go where the old one went.
? It is very neat. | woman: It's the neatest on the hill. Her at number nine does hers with a plate.
? Does it work? | woman: Well, I've never been et.
? It is only chalk. | woman: And that's only a door. You'd still knock.
! stroll b0 6,11
! zoom 4.2 6,15 1400
* Next to hers is a door with no circle. It has been rubbed off, and not by rain. People cross to the other side of the lane to pass it. On the step there is a bowl of soup, with a plate on top to keep it hot.
? Who lives there? | woman: Nobody. They come for him in the spring. He only ever mended clocks.
? Whose soup is that? | woman: I don't know nothin' about any soup.
? You should be careful. | woman: I am careful. I do it before it's light. …Somebody takes it in. I don't ask who. I just go where the old one went.
! zoom 2.6 5,3 2600
* Somewhere above you, at the top of the hill, children are laughing.` });

    capital('outlaws_rest', { map: 'sg_outlaws_rest_2', holder: 'broken_banner', zoom: 1.6, talkZoom: 4.6, time: 'Afternoon', props: { '10,11': 'sprout' }, noProps: { '10,11': 'sprout', '11,11': 'F', '10,12': 'F' }, P: [[6, 12], [5, 12], [7, 12], [8, 12], [5, 13], [7, 13]], from: [8, 13],
      cast: [one('cook', 'Camp cook', 'squire', 'm', [6, 8], 'down', { race: 'human' }), one('rider', 'An old rider', 'warrior', 'f', [9, 11], 'right', { race: 'human', portrait: 'cleric' }), one('shadow', 'Picket', 'scout', 'm', [9, 13], 'left', { race: 'human' }),
        one('d0', 'Rider', 'warrior', 'm', [4, 7], 'down', { race: 'human' }), one('d1', 'Rider', 'archer', 'f', [8, 7], 'down', { race: 'human' }), one('d2', 'Rider', 'rogue', 'm', [3, 4], 'right', { race: 'human' }), one('d3', 'Rider', 'warrior', 'm', [7, 4], 'down', { race: 'human' })], off: ['shadow', 'd1', 'd2', 'd3'] }, {
      both: `
* Somebody has been following you through the trees for an hour, and has now given up and is walking beside you. The camp opens out round a great oak. Everyone in it looks at you, and everyone keeps one hand out of sight.
! zoom 4.4 6,12 2000
! stroll shadow 4,11
! party
! look cook
cook: Right. Three questions. Who sent you, what did you do, and can any of you cook?
? One of us can, a little. | cook: Gods. Forget the first two. Sit down. Don't move.
? Nobody sent us. | cook: That's what I said, when I come. I was only after a bucket.
? That is our business. | cook: Fair enough. I stole a bell. Don't ask me what I wanted it for. I've had nine years to think, and I still don't know.
cook: There's two hundred killers in this camp, and not one that can boil an egg. I got the job 'cause I owned a spoon.
! zoom 4.2 rider 1800
* Behind the last wagon, out of sight of the oak, a grey-haired rider is on her knees in the dirt. She sees you, and sits down very fast in front of something.
! march 7,11 8,12 7,12 7,13 6,12 6,13
! emote rider !
! face rider p0
rider: There's nothin' here.
? Is that a tree? | rider: It's an apple. Keep your voice down! It's only little!
? We saw nothing. | rider: Good. …It's got three leaves. D'you want to see?
? Is it worth hiding? | rider: You look round this camp. Eighteen years, and there ain't one tent with a floor in it. What's that tell you?
rider: We're goin' home, see. Next spring. It's always been next spring. And you don't plant a tree if you're goin' home. It'll be five years before there's an apple on that. If the lads seen it, they'd know that I'd counted.
? They might be glad of it. | rider: They might. That's what frightens me.
? Does the Captain know? | rider: Him? No. …Funny thing, though. I was laid up all last week, and somebody's been waterin' it.
? It will die here. | rider: So will I, love. I thought we'd keep each other company.`,
      yes2: `
! zoom 3.2 7,5 1600
* There is a great shout from under the oak, and the sound of canvas being cut.
cook: Wagon's in! Tell me it's onions!`,
      no2: `
! zoom 3.2 7,5 1600
* The shout does not come. The camp is half empty, and the fires are small. Somebody has put a fence round the apple tree. It is a good one, with a gate.
! zoom 4.4 rider 1600
rider: They all found out. And nobody laughed. They come over, one by one, and stood about, and went off. And next mornin' there was the fence.
? Then some of you are staying. | rider: I heard hammerin', last night. I think somebody's puttin' down a floor.
? It has grown. | rider: Eleven leaves! I've give up countin'. No, I ain't.
? A fence will not stop anyone. | rider: It ain't for stoppin'. It's so you know there's somethin' in it.` });

    capital('ironforge', { map: 'scn_ironforge_gate', zoom: 1.6, talkZoom: 4.6, P: [[6, 8], [5, 8], [7, 8], [5, 9], [7, 9], [6, 9]], from: [6, 12],
      cast: [one('clerk', 'Gate clerk', 'acolyte', 'f', [4, 7], 'right', { race: 'dwarf' }), one('lad', 'A young dwarf', 'scout', 'm', [6, 3], 'down', { race: 'dwarf' }), one('b0', 'Founder', 'warrior', 'm', [10, 6], 'left', { race: 'dwarf' }), one('b1', 'Founder', 'sentinel', 'm', [5, 0], 'right', { race: 'dwarf' }), one('b2', 'Carter', 'squire', 'f', [9, 9], 'up', { race: 'dwarf' })] }, {
      yes: `
* You can feel the hammers in your teeth a mile off. At the gate stands a Guild clerk with a stack of paper as thick as a step. Sparks are coming over the wall behind her, and she is putting them out with her sleeve.
! zoom 4.4 6,8 2000
! party
! stroll b2 9,6
! emote clerk !
clerk: Welcome to Ironforge. Initial here for noise. Here for heat. Here to say that you have read the part about the cranes.
? What is the part about the cranes? | clerk: It says, "Look up." It used to be much longer. Nobody finished it in time.
? [Sign it all.] | clerk: You did not read a word. You will do very well here. Do not do it again.
? We sign nothing. | clerk: Then initial here, to say so.
! stroll b0 7,0
! zoom 4.2 lad 1600
* Just inside, out of the way of the carts, a young dwarf is standing quite still. His boots are new. He is holding a sheet of paper by the edges, as though it were hot.
! march 6,5 5,5 7,5 5,6 7,6 6,6
! look lad
lad: Good day. I beg your pardon. Am I standing in the right place?
? For what? | lad: I do not know. That is just it. It is my first day. I am not for anything.
? What is the paper? | lad: It is my oath. That is, it is where my oath was. The Guild has bought it out. Nine generations, and it came to one page.
? You are in the way. | lad: I am? Oh, good. I was beginning to think that I was not in anyone's.
lad: My mother minds a door, at Deepdelve. Her mother minded it, and hers. I was to have it next. I used to lie awake and hate that door.
lad: And this morning I woke up, and nobody was owed anything, and I lay there, and it was so quiet.
? Give it a week. | lad: A week. Yes. May I do anything I like, in the week? …Is there a list?
? You could write to her. | lad: I have begun it several times. I get as far as, "Is there a draft?"
? The Guild owns you now, instead. | lad: I did read that part. But it ends. Nobody in my family has ever had one that ends.
! walk lad 5,3
! face lad right
* A whistle goes. All along the wall the hammers stop, and there is a great sigh of steam. In the silence, without noticing that he does it, the young dwarf steps back and holds the gate open for you.` });

    capital('deepdelve', { map: 'scn_deepdelve_hall', zoom: 2, talkZoom: 4.6, time: 'Evening', P: [[4, 2], [3, 2], [5, 2], [3, 3], [5, 3], [4, 3]], from: [4, 0],
      cast: [one('minder', 'The door-minder', 'cleric', 'f', [7, 1], 'left', { race: 'dwarf' }), one('b0', 'Dwarf', 'warrior', 'm', [3, 10], 'up', { race: 'dwarf' }), one('b1', 'Dwarf', 'acolyte', 'f', [9, 9], 'left', { race: 'dwarf' })] }, {
      yes: `
* The hall goes back into the mountain farther than your lamp does. Every pillar is carved with names, from the floor to where you cannot see.
* In the nearest wall there is one small, plain door. As you come in by it, somebody drops a cup.
! zoom 4.4 4,1 1800
! party
! emote minder !
minder: You came in by the door!
? Should we not have? | minder: No! Yes! It is the door! It is only that everyone comes by the gate. It is bigger. It has a sign.
? Who are you? | minder: I mind it. My great-great-grandmother swore that one of us would always be here, if anybody came. And here you are. You have come.
? It was not locked. | minder: Certainly it was not locked. Then how would you have got in?
minder: Two hundred and eleven years. I have a thing to say. It was handed down. I have practiced it every morning. Oh, now I have lost it. It was very fine. It had "hallowed" in it. …Mind the step.
? Thank you. That was well said. | minder: Was it? It was not that. But it is a bad step. I have often thought that somebody should say so.
? Take your time. | minder: You are very kind. I have taken two hundred and eleven years. I think that is the most I may have.
? Is that all? | minder: Yes. I believe that it is. I expected to feel more finished.
! walk minder 7,4
! march 6,5 5,5 6,6 5,6 7,6 4,5
! look minder
* She shows you her pillar. There are nine names on it, one below another, each in a different hand. Under the last of them the stone has been smoothed, ready. There is no name there.
! face minder p0
minder: That was for my son. He has gone to the Guild, and they have bought him out of it. He was quite right. It is a cold door. I told him so myself. I only thought that he would tell me that I was wrong.
? The door was worth minding. We came in by it. | minder: You did. I shall put that in the letter. I shall put it first.
? What happens to the door, after you? | minder: It is not written. I have been up the ladder and looked. I suppose that it will just be open.
? Then you are free as well. | minder: Goodness. What an unpleasant idea. Who would mind the step?
! walk minder 7,1
! face minder left
* She picks up the pieces of the cup, and sits down again, and looks at the door. She is sitting up very straight. Somebody might come.` });

    capital('sylvan_watch', { map: 'scn_sylvan_watch', zoom: 1.6, talkZoom: 4.6, P: [[5, 13], [6, 13], [4, 13], [7, 13], [5, 14], [6, 14]], from: [8, 14],
      cast: [one('rope', 'Warden on the rope', 'archer', 'f', [5, 12], 'down', { race: 'wood_elf' }), one('old', 'An old Warden', 'druid', 'f', [3, 9], 'left', { race: 'wood_elf', portrait: 'cleric' }), one('b0', 'Warden', 'scout', 'm', [10, 8], 'right', { race: 'wood_elf' }), one('b1', 'Warden', 'tracker', 'f', [6, 4], 'up', { race: 'wood_elf' })] }, {
      yes: `
! zoom 4.2 5,13 2000
! party
* There is no road. There is a rope, with a basket on it. High above you, among the leaves, a voice says something that is probably "Get in."
! look rope
rope: One at a time! I said one! …Spirits. What have you been eating?
? Is it safe? | rope: It is a very old rope. It would have broken by now.
? Is there a stair? | rope: There was. People used it.
? Pull. | rope: I had thought of that.
! lift 5,10 6,10 5,11 6,11 7,10 7,11
! zoom 2.4 5,7 2200
* You come up through the leaves, and the whole forest is below you, as wide as a sea. At the rail stands a very old elf with a knife. The rail is covered with small, neat cuts, hundreds of them, all along its length.
! zoom 4.6 old 1800
old: Good morning. Tell me, what do you see? Out there, where the green stops.
? Fields. Smoke. | old: Yes. That is what I see. I ask everyone, in case it is only my eyes.
? It is beautiful. | old: It is. I am glad that somebody has said so. We mostly say "still there".
? The edge of the trees. | old: Just so. When I first stood here, you could not see it. I was told that there was one, and I was very excited.
old: I make a cut each spring, in line with the last tree. This end is where I began. I was a girl, and it was off beyond those hills.
old: I have not moved. People say, "The Watch has never given a step." And it is so. It has come to me.
! face old left
? How long until it reaches you? | old: I have worked it out. I shall be nine hundred and four. …I had been hoping to see what came after that.
? Can it be stopped? | old: Twice it has gone back the other way. Look, here, and here. That was a good king. That was a plague. I have never told anybody which was the longer.
? Then why keep count? | old: Because if I did not, there would only be this morning. And this morning it looks very well.
* She wets her thumb, and holds it up, and looks along it for a long time at the last tree. Then she folds the knife without making a cut. "Still there," she says.` });

    capital('hearthstone_priory', { map: 'scn_priory', only: 'hearthwatch', zoom: 2, talkZoom: 4.6, time: 'Evening', P: [[4, 8], [3, 8], [5, 8], [3, 9], [5, 9], [4, 9]], from: [0, 9],
      cast: [one('brother', 'The gate brother', 'monk', 'm', [6, 7], 'left', { race: 'human' }), one('man', 'Man with a bag', 'warrior', 'm', [6, 1], 'left', { race: 'human' }), one('b0', 'Traveler', 'scout', 'f', [1, 5], 'right', { race: 'human' })] }, {
      yes: `
* The gate is open, and there is no one on it. Inside the door stands a barrel with a great many weapons in it: a Crown halberd, a goblin's knives, something from the Synod that is smoking a little.
* There is a card on the barrel. It says "THANK YOU".
! zoom 4.4 4,8 1800
! party
! look brother
brother: Come in, come in. There's one rule. Wipe your feet.
? That is the only rule? | brother: We had eleven. Folk argued. Nobody's ever argued with that one.
? [Put your weapons in the barrel.] | brother: Point down, if you would. We had a fellow reach in for his umbrella.
? We will keep ours. | brother: That's all right. You'd be surprised how heavy they get, when you're holding soup.
! zoom 4.2 5,1 1600
* The fire is as wide as a cart. They say that it has never gone out. Anyone who comes puts a log on it. Beside it is a chair with a folded blanket on it. A man stands in front of it, with his boots on and a packed bag at his feet.
! march 5,2 4,2 6,3 5,3 4,3 3,2
! stroll brother 7,3
! look man
man: Don't mind me. I'm off in the morning.
brother: He's off in the morning. We'll be sorry to see him go.
? How long have you been here? | man: Just the one night. …It'll be nine years in the spring.
? Where are you going? | man: Well, I did have somewhere. I expect they've let the room by now.
? Then go. | man: That's what I say, every night. I say, "Right, then." And somebody hands me a bowl.
man: They don't ask what you did, here. That's the beauty of it. It's a grand thing, not to be asked. I used to sit there and thank them for it. …It does go on, though.
? What did you do? | man: …Oh. Nobody's ever… Could you give me a minute? I had it all worked out, once. I'd like to put it properly.
? You do not have to tell anyone. | man: No. I know. That's what it says on the door. It's a very kind door.
? Perhaps it was as bad as you think. | man: It was. Thank you. They all keep sayin' that it can't have been.
* You put a log on. So does he. Then, for the first time that anyone can remember, he takes off his boots.
brother: Good night, then. Safe journey.
man: Good night. I'll be off in the morning.` });

    return true;
  }
  if (!go()) { let n = 0; (function wait() { if (go()) return; if (++n < 600 && typeof setTimeout === 'function') setTimeout(wait, 25); })(); }
})();
