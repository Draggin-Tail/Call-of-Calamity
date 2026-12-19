/* First meetings and try-out offers (design/cinematics.md, phase 5b). Story data: Moves only, staged as scenes in data/scenes.js.
   - First meetings: watch only. The first time you arrive where a major character lives, you see them at work: what their power believes,
     and where it falls short. One option ('on', "Go on"); a scene of one marks it seen when it ends. Each fires once, early in the game
     (before the realm is made), only while the place is still theirs, and only if you have not already met that character in a scene.
   - Corisande's and Osric's older first-arrival scenes (story_world.js) now wait for a later visit, after their first meeting.
   - Try-out offers: the recruiter at a faction's contact place offers its try-out (faction_quests.js) in person, once, when the try-out
     is open there. Take it (the job starts) or not yet (it stays on the board, as before).
   Lines are spoken lines { who, text } (who is a key of C.SPEAKERS) or plain strings for narration. Needs C.MOVES (intrigue_cast.js),
   the two older scenes (story_world.js) and C.FQ (faction_quests.js); it waits for them. */
(function () {
  function go() {
    const C = window.GAME_CAMPAIGN;
    if (!C || !C.MOVES || !C.FQ || !C.JOBS || !C.acceptJob || !C.jobOffers || !C.MOVES.some(m => m.id === 'osric_aldermere') || C.MEETINGS) return false;
    const fl = st => st.world.flags, day = st => st.world.day || 0;
    const M = st => st.world.moves || { fired: {} };
    const S_ = (who, text) => ({ who, text });
    const talk = lines => C.lineStrings ? C.lineStrings(lines, true).join(' ') : lines.map(l => l.text || l).join(' ');
    const early = st => !st.world.realm && !(C.union && C.union(st));
    const holds = (st, at, f) => !C.ownerOf || C.ownerOf(st, at) === f;
    const alive = (st, f) => !(C.fallen && C.fallen(st, f));
    // met in a scene already: any fired Move led by this character (other than this one)
    const metIn = (st, who, except) => C.MOVES.some(m => m.who === who && m.id !== except && M(st).fired[m.id] !== undefined);
    const firedBefore = (st, id) => { const d = M(st).fired[id]; return d !== undefined && day(st) > d; };
    const watch = (id, who, at, meet, trip, setup, lines, after) => ({ id, who, at, meet, watch: true, trip, setup, lines,
      options: [{ id: 'on', label: 'Go on', go: st => { (after || []).forEach(x => C.learn(st, x, 'Met in person')); return {}; } }] });

    const MEET = [
      // ---- Crown Keep: the Crown's law, and the seal that binds it ----
      watch('meet_crown_keep', 'voss', 'crown_keep', 'fig_voss', st => early(st) && holds(st, 'crown_keep', 'crown') && !metIn(st, 'voss', 'meet_crown_keep') && !metIn(st, 'harrow', 'meet_crown_keep'),
        'Crown Keep, petition morning. Once a month the Lord Marshal sits in the yard and hears anyone who has walked far enough to be heard. Today the queue goes all the way back to the gate, muddy boots and patient faces, and you are near the end of it.',
        ['At the front, a farmer\'s boy stands with his cap in both hands.',
          S_('farm_boy', 'They took our ox, m\'lord. On the King\'s road, down by the bridge below Dunmere. Lord Dunmere\'s men, they was. Said it were the toll.'),
          S_('voss', 'There is no toll on the King\'s road. That, I believe, is rather the point of it.'),
          S_('voss', 'Write it down. The ox goes back to the boy, and Lord Dunmere\'s men will answer for it at the next assize.'),
          'A man in Dunmere green steps out of the queue as if he had been waiting for his cue. He holds up a folded writ.',
          S_('dunmere_steward', 'With the greatest respect, Lord Marshal. A grant of bridge-rights, under the old king\'s own seal.'),
          'Voss holds out his hand for it. Before he can take it, the man at the seal table clears his throat: Steward Edric Harrow, who keeps the seal, and who is always very polite.',
          S_('harrow', 'It is quite genuine, my lord. I filed the copy myself. A grant under the king\'s seal stands until a king revokes it.'),
          S_('harrow', 'Which, at present, no one is in a position to do.'),
          'For a moment nobody says anything. Then Voss unties his own purse and puts it in the boy\'s hands.',
          S_('voss', 'Buy him back. And if Dunmere will not sell, come and tell me, and I shall ride down and ask him why myself.'),
          S_('farm_boy', 'Thank you, m\'lord. Me da always said you was fair. He was at Marrow Ford, he was.'),
          'Voss looks at the boy, and then at nothing in particular.',
          S_('voss', 'Next.')], ['fig_harrow']),
      // ---- Gildhaven: a deal that keeps the peace, and the hand above the Factor's ----
      watch('meet_gildhaven', 'crane', 'river_cities', 'fig_crane', st => early(st) && holds(st, 'river_cities', 'syndicate') && !metIn(st, 'crane', 'meet_gildhaven'),
        'Gildhaven. The door to the green room stands open, as it always does: the Syndicate likes to be seen doing business. Inside, Factor Odile Crane sits at a long table with a ledger, and a ship-owner stands in front of her with his hat in his hands.',
        [S_('ship_owner', 'The Heron went down off Silt Wharf with everything in her. Everything. I can\'t pay at midsummer. I can\'t pay at all, if you take the other two boats off me.'),
          S_('crane', 'Nobody is taking anything, Master Ebb. Do sit down.'),
          'She turns the ledger round so he can read it, and writes while he watches.',
          S_('crane', 'Your debt stands. It does not grow. The Syndicate takes a fifth of your next three cargoes, and you keep both your boats and your house.'),
          S_('ship_owner', 'That\'s... that\'s fair. That\'s more than fair.'),
          S_('crane', 'It is not fairness, Master Ebb. It is business. A man who can still trade can still pay. A man with nothing left has nothing to lose, and those are the men who burn warehouses.'),
          'A clerk comes in without knocking and puts a folded note at her elbow. It has a plain green seal and no name on it.',
          'Crane reads it once. Then she crosses out a line in the contract and writes another above it.',
          S_('crane', 'Every cargo, Master Ebb. Not three.'),
          S_('ship_owner', 'You said—'),
          S_('crane', 'I did. Sign here, if you please.'),
          'She does not look at the note again. Neither does he, but his hand shakes when he signs.']),
      // ---- Vol'Dun: the Synod's care, and what it takes in ----
      watch('meet_voldun', 'ilvane', 'voldun', 'fig_ilvane', st => early(st) && holds(st, 'voldun', 'synod') && !metIn(st, 'ilvane', 'meet_voldun'),
        'Vol\'Dun, on the cathedral steps. A young woman in an Archon\'s mantle is kneeling on the stone with a box of chalk, and a dozen village children are kneeling round her, copying.',
        [S_('ilvane', 'Round, and then the line through it. Not too hard, or the chalk breaks. There.'),
          S_('child', 'Mine\'s gone all wobbly.'),
          S_('ilvane', 'Mine always do. It works all the same. A ward only needs you to mean it, and to remember how it goes.'),
          'This is Archon Ilvane, who leads the Synod. She is younger than her title, and she laughs when the girl smudges hers.',
          'Boots on the steps. A broad man in an inquisitor\'s coat comes up them with a woman in irons beside him, and the children stop drawing.',
          S_('thorne', 'Archon. Brannoc Thorne, Inquisitor-Captain. This is Hedda, a bone-setter. The charge is unwritten casting: she has been mending bones with a song that nobody here ever taught her.'),
          S_('thorne', 'I name her, the charge, and myself, so that no one may ever say it was done in the dark.'),
          'Ilvane stands, dusts the chalk from her knees, and takes a book from the inquisitor\'s satchel. She writes the woman\'s name in it herself, slowly, spelling it the way the woman says it.',
          S_('ilvane', 'There. Now you are remembered, Hedda. Nothing that is remembered is ever truly lost.'),
          S_('hedda', 'Where you takin\' me?'),
          S_('ilvane', 'Below, for now. Somewhere warm.'),
          'Thorne leads her down the side stair, where the cathedral goes underground. The Archon watches until they are out of sight, then looks up at a clear sky.',
          S_('ilvane', 'Looks like rain.'),
          S_('ilvane', 'Now. Who would like to try it again?')], ['fig_thorne']),
      // ---- Outlaw's Rest: fair shares of a stolen wagon ----
      watch('meet_outlaws_rest', 'old_standard', 'outlaws_rest', 'fig_old_standard', st => early(st) && holds(st, 'outlaws_rest', 'broken_banner') && alive(st, 'broken_banner') && !metIn(st, 'old_standard', 'meet_outlaws_rest'),
        'Outlaw\'s Rest, in the afternoon. A Crown wagon stands in the middle of the camp with its canvas cut open, and half the Banner has come to watch it emptied. The driver sits by the wheel with his hands tied.',
        ['Captain Old Standard has led the Broken Banner for eighteen years, and he runs the sharing from a stump, pointing.',
          S_('old_standard', 'Flour to the cookhouse. The salt pork to Gullsong; they had a bastard of a winter. The coin in three.'),
          S_('old_standard', 'A third for the Rest. A third for the Marrow Ford widows. And a third back to Hobb\'s Reach, where it came from.'),
          S_('young_rider', 'Hobb\'s Reach? They\'re Crown. They paid that tax.'),
          S_('old_standard', 'They paid it, and not a penny of it ever came back to them. Now it has.'),
          S_('young_rider', 'Crown never gave us nothin\' back.'),
          S_('old_standard', 'No. It left us in the field. I was there, lad. That\'s why we do it different.'),
          'Nobody argues after that. By the wagon a young rider is trying to shoe a horse, and the horse is winning. He laughs every time it kicks.',
          S_('wil', 'Somebody hold her head! No, the other end. That end\'s the head, gods help me.'),
          S_('old_standard', 'Wil. Untie the driver.'),
          'Wil Fenn cuts the rope, helps the driver up, and puts a heel of bread in his hand.',
          S_('old_standard', 'Take one of the horses. Tell \'em at the Keep where their tax went.'),
          S_('driver', 'They\'ll hang me for losin\' it.'),
          S_('old_standard', 'Then don\'t go back to the Keep. We\'ve room.')], ['fig_wil']),
      // ---- Whitestone Abbey: the door open to everyone, the guilty too ----
      watch('meet_whitestone', 'agathe', 'whitestone_abbey', 'fig_agathe', st => early(st) && alive(st, 'hearthwatch') && !metIn(st, 'agathe', 'meet_whitestone'),
        'Whitestone Abbey, late. On paper it is a house of the Synod. In fact the Hearthwatch keeps it, and the fire in the hall is never let go out. Mother Agathe sits beside it, mending a blanket.',
        ['Someone hammers on the door. A warden opens it, and a man half falls through: Crown colours, a bloody sleeve, no sword.',
          S_('deserter', 'Please. They\'re right behind me. Please.'),
          'They are. Three men with a warrant and a lantern stop on the step, and the one with the warrant puts his boot on the threshold.',
          S_('bounty_man', 'That man\'s a deserter, Mother. There\'s silver on his head. Send him out.'),
          'Agathe does not look up from her mending.',
          S_('agathe', 'Bring him to the fire.'),
          S_('bounty_man', 'Mother—'),
          S_('agathe', 'You too. All three of you. It\'s cold, and you\'ve run as far as he has.'),
          'For a moment no one moves. Then the bounty men come in and sit down on the other side of the same fire, and a warden brings bowls for all of them.',
          S_('bounty_man', 'We\'ll be waitin\' when he leaves.'),
          S_('agathe', 'Then you\'ll wait a long while. Eat.'),
          'Later, when the hall is quiet, Agathe folds a letter, seals it, and gives it to a page, who goes out by the back door without a lantern.']),
      // ---- Millstream: Corisande feeds the queue, and gives the Synod nothing ----
      watch('meet_millstream', 'corisande', 'millstream', 'fig_corisande', st => early(st) && !metIn(st, 'corisande', 'meet_millstream'),
        'Millstream, market day. There is a queue out of the chapel door, and at the front of it a woman in a plain grey dress is ladling soup beside the Hearthwatch wardens, her sleeves rolled to the elbow.',
        ['Half the queue knows her face: Lady Corisande Hale, of the royal blood, though thin. She comes every market day.',
          S_('corisande', 'Bowl. Thank you. Next. Mind, it is hot.'),
          'A Synod clerk works his way up the line, asking something of each person in it. When he reaches the front, he does not take a bowl.',
          S_('synod_clerk', 'My lady. The Synod is seeking your sister, Brielle. Her name is not in the book, and it ought to be.'),
          S_('corisande', 'You have come a long way. Do have some soup.'),
          S_('synod_clerk', 'My lady, if you know where she is—'),
          S_('corisande', 'I know where the bread is, and the blankets, and which of these people walked here on no breakfast. That is what I know today.'),
          'She fills a bowl, puts it in his hands, and turns him gently by the shoulder toward the benches. He goes, holding it.',
          S_('corisande', 'Next. Mind, it is hot.')]),
      // ---- Aldermere Hold: Osric pays well, and keeps what he pays for ----
      watch('meet_aldermere', 'osric', 'aldermere_hold', 'fig_osric', st => early(st) && !metIn(st, 'osric', 'meet_aldermere'),
        'Aldermere Hold. The yard is full of spearmen at drill, more than any border needs, and a big man in a plain coat is drilling them himself: Lord Osric of Aldermere, who keeps the biggest levy in the realm.',
        [S_('osric', 'Again! Shields up. Lower it to look at me and a Marches raider puts a spear through your eye, and I have paid good coin for that eye.'),
          'An old man waits at the edge of the yard with his hat off. When the drill breaks, he steps forward.',
          S_('headman', 'M\'lord. Two of these lads is mine, and the barley\'s standin\' in the field with nobody to cut it.'),
          S_('osric', 'Which two?'),
          'The headman points. Osric looks them over for a long moment, the way a man prices a horse.',
          S_('osric', 'Good lads. They will make sergeants.'),
          'He takes a purse from his belt and puts it in the old man\'s hands. It is heavy. It is more than the barley is worth.',
          S_('osric', 'Hire reapers. The best in the county. Keep whatever is left.'),
          S_('headman', 'M\'lord, it ain\'t the barley. It\'s me boys.'),
          S_('osric', 'I know. Next year, perhaps.'),
          'He has already turned back to the drill.',
          S_('osric', 'Shields up!')]),
      // ---- On the road: Hask, the first time you share a place with him ----
      watch('meet_hask', 'hask', null, null, st => early(st) && !((st.world.npcMet || {}).hask) && C.npcAt && C.npcAt(st, st.world.location).some(n => n.id === 'hask') && !metIn(st, 'hask', 'meet_hask'),
        'A fire by the road, and a man sitting at it in a coat that used to be a uniform. The red has gone brown, and most of the buttons are missing.',
        ['A Crown patrol comes down the road: three spears and a corporal. The corporal slows when he sees the coat.',
          S_('patrol', 'You. Name and company.'),
          S_('hask', 'Dunn. Ninth of foot.'),
          S_('patrol', 'There ain\'t no Ninth of foot.'),
          S_('hask', 'Not any more there ain\'t.'),
          'The corporal looks at him a while longer, then at the empty road, and decides it is not worth it. The patrol moves on.',
          'When they have gone, the man takes out a knife and cuts the last brass button off his coat. He turns it over once in the firelight, and drops it in the fire.',
          'His name is Hask. He was a corporal once. He does not say where.'])
    ];

    // ---- try-out offers: the recruiter asks in person ----
    const offer = (f, who, setup, lines, take, later) => { const F = C.FQ[f], job = F.tryout, at = C.JOBS[job].at, before = OFFER_AFTER[f];
      return { id: 'offer_' + f, who, at, offer: f, trip: st => C.jobOffers(st, at).some(o => o.id === job) && (!before || firedBefore(st, before)),
        setup, lines, options: [
          { id: 'take', label: take[0], go: st => { const r = C.acceptJob(st, job); if (!r || !r.ok) return { text: (r && r.reason) || 'Not now.' }; const lines = take[1]; return { lines, text: talk(lines), job }; } },
          { id: 'later', label: later[0], go: () => { const lines = later[1]; return { lines, text: talk(lines) }; } }] }; };
    // where a first meeting plays at the same place, the offer waits for a later visit
    const OFFER_AFTER = { broken_banner: 'meet_outlaws_rest', hearthwatch: 'meet_millstream' };
    const OFFERS = [
      offer('crown', 'rivermeet_sergeant',
        'Rivermeet, at the bridge post. The Crown sergeant here keeps one line for everybody: a merchant\'s cart with four horses is waiting behind a shepherd with six sheep, and the merchant is not pleased about it.',
        ['The merchant leans out and says something about who he is. The sergeant does not look round.',
          S_('rivermeet_sergeant', 'The road don\'t care who you are, sir. Neither do I. Wait your bloody turn.'),
          'He waves the sheep through, then the cart. Then he turns and looks you over, the way a farrier looks over a horse.',
          S_('rivermeet_sergeant', 'You. I\'ve seen you on the road. The Keep asks me for names, now and then. Before I send yours up, I want to see you hold a line.'),
          S_('rivermeet_sergeant', 'Thieves have strung a rope across the King\'s road at Kingsway Cross, and they\'re calling it a toll. Clear it.')],
        ['"I will clear it."', [S_('rivermeet_sergeant', 'Good. Come back and tell me when it is done. Not before.')]],
        ['"Not yet."', [S_('rivermeet_sergeant', 'The rope will still be there. So will I.')]]),
      offer('syndicate', 'canalgate_clerk',
        'Canalgate, the Syndicate counting-house. A clerk with ink to the wrists is taking deposits at the counter, and he gives every coin the same careful look, whoever hands it over.',
        [S_('canalgate_clerk', 'Short by a penny, mistress. I will mark it owed. No, no hurry. It is written down; that is all it needs to be.'),
          'Then he looks up at you, and slides a slip across the counter.',
          S_('canalgate_clerk', 'You have done business with us. We noticed. We notice everyone.'),
          S_('canalgate_clerk', 'A chandler at the Low Docks owes us sixty, and he has stopped answering his door. Collect it. How you do it is the interview.')],
        ['"I will collect it."', [S_('canalgate_clerk', 'Fairly, if you can. We will hear either way.')]],
        ['"Not yet."', [S_('canalgate_clerk', 'The debt will keep. Debts do.')]]),
      offer('synod', 'orchard_clerk',
        'Orchard Row, market morning. A Synod clerk has set up a table under the apple trees with a great book open on it, and he writes down everyone who comes to buy a charm.',
        [S_('orchard_clerk', 'Name? And the charm? For a cough. Good. Nothing wrong with a cough charm, so long as it is written down.'),
          'The woman takes her charm and goes. The clerk blows on the page, then notices you watching.',
          S_('orchard_clerk', 'You think it is foolish. It is not. A spell nobody wrote down is a spell nobody can answer for.'),
          S_('orchard_clerk', 'There is an old woman at Pale Vigil who charms warts. Charming is casting. Go and get her name, so it can go in the book. That is all the Synod asks. Mostly.')],
        ['"I will get her name."', [S_('orchard_clerk', 'Just the name. Be kind about it. She is old, and she is not in any trouble yet.')]],
        ['"Not yet."', [S_('orchard_clerk', 'The book is patient.')]]),
      offer('broken_banner', 'rook',
        'Outlaw\'s Rest. A grey-haired woman sits on an upturned bucket with a ledger on her knee, counting loaves into a sack, and she does not get up.',
        [S_('rook', 'Forty. Forty-one. One more\'n yesterday, and two short of what we bloody need.'),
          S_('rook', 'Sergeant Rook. You\'re the one who keeps turning up. People who keep turning up want something. Usually it\'s to ride with us.'),
          S_('rook', 'Everyone who rides with us brings the Rest something first. There\'s a Crown tax wagon going through Ragged Fence this week: three guards and a strongbox. Bring us what\'s in it.'),
          S_('rook', 'And nobody dies who don\'t have to. We ain\'t the Crown.')],
        ['"I will bring it."', [S_('rook', 'Good. I will count it when you do.')]],
        ['"Not yet."', [S_('rook', 'The wagon comes through every month. The Crown is very regular.')]]),
      offer('hearthwatch', 'chapel_warden',
        'The chapel at Millstream, after the market crowd has gone. A Hearthwatch warden is filling baskets with the bread that was left over.',
        [S_('chapel_warden', 'Market days, there is always too much bread and not enough of everything else.'),
          S_('chapel_warden', 'You are still here. Most people go when the soup does.'),
          S_('chapel_warden', 'We do not swear anyone in for asking. If you want to know what we are, carry the bread with us for a day. The sick-house at Applecourt first, then whoever needs it at Sheepfold.')],
        ['"I will carry it."', ['She hands you a basket. It is heavier than it looks.', S_('chapel_warden', 'They always are.')]],
        ['"Not today."', [S_('chapel_warden', 'Then come back hungry. Either way.')]])
    ];

    // Corisande's and Osric's older first-arrival scenes wait for a visit after their first meeting.
    [['corisande_chapel', 'meet_millstream'], ['osric_aldermere', 'meet_aldermere']].forEach(([id, first]) => { const m = C.MOVES.find(x => x.id === id); if (!m) return; const t0 = m.trip; m.trip = st => firedBefore(st, first) && t0(st); });
    // first meetings go ahead of other scenes due at the same arrival; offers come after
    MEET.slice().reverse().forEach(m => { if (!C.MOVES.some(x => x.id === m.id)) C.MOVES.unshift(m); });
    OFFERS.forEach(m => { if (!C.MOVES.some(x => x.id === m.id)) C.MOVES.push(m); });
    C.MEETINGS = { meet: MEET.map(m => m.id), offers: OFFERS.map(m => m.id) };
    return true;
  }
  if (!go()) { let n = 0; (function wait() { if (go()) return; if (++n < 400 && typeof setTimeout === 'function') setTimeout(wait, 25); })(); }
})();
