/* The peace chain, the other three seats (design/peace_chain.md; build plan phase 3): the Synod (The Loose Grimoire, with Vell),
   the Hearthwatch (The Long Walk Home, with Teodor) and the Broken Banner (First Through the Gate, with Rook).
   Builds on peace_chain.js (C.PEACE.kit); the engine and the seats' data are there. Steps are flags: pc_y*, pc_h*, pc_b*. */
(function () {
  function go() {
    const C = window.GAME_CAMPAIGN, S = window.GAME_SAVE;
    if (!C || !S || !C.PEACE || !C.PEACE.kit || C.PEACE_SEATS) return false; C.PEACE_SEATS = true;
    const { S_, said, B, later, beat, atStep, rec, regard, fighting, price, add, FIGHTS, WON, LOST, gw, stand, cost, fl, day, trusted } = C.PEACE.kit;

    Object.assign(FIGHTS, {
      grimoire: { name: 'What was read aloud', faction: 'wild', enemies: [{ primary: 'banshee', name: 'The Reading Voice' }, { primary: 'ghoul', name: 'Vent Ghoul' }, { primary: 'ghoul', name: 'Vent Ghoul' }], text: 'The last page is still being read, and nobody living is reading it.' },
      cells_crown: { name: 'Breaking the Crown\'s cells', faction: 'crown', enemies: [{ primary: 'warrior', name: 'Cell Sergeant' }, { primary: 'bulwark', name: 'Gate Shield' }, { primary: 'archer', name: 'Wall Bowman' }], text: 'The sergeant sees the open lock before he sees you.' },
      cells_synod: { name: 'Breaking the Synod\'s cells', faction: 'synod', enemies: [{ primary: 'wizard', name: 'Cell Adept' }, { primary: 'cleric', name: 'Cell Confessor' }, { primary: 'warrior', name: 'Chapel Guard' }], text: 'A lamp flares on the stair. Somebody down here does not sleep.' },
      walk: { name: 'Hunters on the walk', faction: 'outlaws', enemies: [{ primary: 'rogue', name: 'Bounty Hunter' }, { primary: 'archer', name: 'Hunter\'s Bowman' }, { primary: 'warrior', name: 'Thief-Taker' }], text: 'The hunters name one man in your column and say the rest can go on walking.' },
      gate: { name: 'The gate at Greywatch', faction: 'crown', enemies: [{ primary: 'warrior', name: 'Post Captain' }, { primary: 'marksman', name: 'Wall Marksman' }, { primary: 'archer', name: 'Post Bowman' }], objective: { type: 'leader', leader: 0 }, text: 'The gate opens, politely, and the first shot comes from over it.' }
    });
    Object.assign(WON, {
      grimoire: st => { fl(st).pc_y3_won = day(st); },
      cells_crown: st => { fl(st).pc_h2c = 'broke'; regard(st, 'hearthwatch', -1); stand(st, 'crown', -20, 'broke open their cells'); },
      cells_synod: st => { fl(st).pc_h2s = 'broke'; regard(st, 'hearthwatch', -1); stand(st, 'synod', -20, 'broke open their cells'); },
      walk: st => { fl(st).pc_h3_won = day(st); },
      gate: st => { fl(st).pc_b3_won = day(st); }
    });
    // a lost gate costs whoever stood surety for the envoy
    LOST.gate = st => { if (fl(st).pc_b1 === 'watch') gw(st, -10, 'stood surety at Greywatch'); else stand(st, 'broken_banner', -30, 'your name did not hold the gate'); };

    // ----- the Synod: The Loose Grimoire -----
    const synod = [
      beat('peace_synod_1', 'ilvane', 'voldun', atStep('synod', 0),
        'The Archon is standing at a shelf with a gap in it the width of a hand. She speaks about the dry spell first.',
        [S_('ilvane', 'A grimoire is missing. It is warm for the season, isn\'t it? I would like to believe the Banner took it.'),
          S_('vell', 'We don\'t know that. Let me look before anyone gets named.')],
        [B('quiet', 'Search quietly', 'Slower, and nobody is accused. The Archon notes your tact.', st => { fl(st).pc_y1 = 'quiet'; regard(st, 'synod', 1); C.deed(st, 'synod', 'light', 1);
            return said([S_('vell', 'Good. I found chalk on the back stair. Someone went toward Pilgrim\'s Stair.')]); }),
          B('accuse', 'Let her accuse the Banner', 'She likes being agreed with. The Banner will not forget it.', st => { fl(st).pc_y1 = 'accuse'; regard(st, 'synod', 1); if (C.PEACE.seats.banner) regard(st, 'banner', -1);
            S.setRelation(st, 'synod', 'broken_banner', C.relValue(st, 'synod', 'broken_banner') - 0.15, { both: true }); C.deed(st, 'synod', 'dark', 1, { public: true });
            return said([S_('ilvane', 'Then I shall write to them. Sharply.'), S_('vell', 'I\'ll still look. Pilgrim\'s Stair, if you want the truth of it.')]); }),
          later('The gap in the shelf stays.')]),
      beat('peace_synod_2', 'vell', 'pilgrims_stair', atStep('synod', 1),
        'A hedge-mage in Pilgrim\'s Stair has the grimoire open on a kitchen table, beside a child who will not stop shivering.',
        [S_('vell', 'She took it to break a fever. It might even work. It might do something else first.')],
        [B('now', 'Take the book now', 'Safe, and the Archon will be pleased. The child keeps the fever.', st => { fl(st).pc_y2 = 'now'; regard(st, 'synod', 1); C.deed(st, 'synod', 'dark', 1);
            return said(['She does not fight you for it. She reads you the last line she needed, from memory, wrongly, as you leave.', S_('vell', 'Hear that? Vent Hollow. Something\'s answering.')]); }),
          B('night', 'Give her one night', 'The child may live. The Archon will hear that you waited.', st => { fl(st).pc_y2 = 'night'; regard(st, 'synod', -1); gw(st, 3, 'gave a hedge-mage her night'); C.deed(st, 'synod', 'light', 2);
            return said(['By morning the fever has broken, and the last page is gone from the book.', S_('vell', 'Somebody carried it off to finish. Vent Hollow. Come on.')]); }),
          later('Vell sits down by the door to wait.')]),
      beat('peace_synod_3', 'vell', 'vent_hollow', st => atStep('synod', 2)(st) && !fl(st).pc_y3_won,
        'Steam comes out of Vent Hollow in long breaths, and each breath has words in it.',
        [S_('vell', 'Whatever\'s in there heard the page. If it learns the rest of the book, villages go first.')],
        [B('go', 'Go in', 'A fight against what answered.', st => fighting(st, 'grimoire', ['Vell chalks a line across the mouth of the hollow and steps over it.'])),
          later('The breathing goes on.')]),
      beat('peace_synod_3b', 'vell', 'vent_hollow', st => atStep('synod', 2)(st) && !!fl(st).pc_y3_won,
        'The hedge-mage is sitting on a rock with the torn page in her lap, waiting to hear what happens to her.',
        [S_('vell', 'The Archon will want her. I\'d like to say something else happens. It\'s your word she\'ll take.')],
        [B('hand', 'Hand her to the Synod', 'The Archon is satisfied. Nobody sees the woman again soon.', st => { fl(st).pc_y3 = 'hand'; regard(st, 'synod', 1); gw(st, -5, 'handed over a hedge-mage'); C.deed(st, 'synod', 'dark', 2, { public: true });
            return said(['She gets up before anyone touches her.']); }),
          B('hide', 'Hide her', 'She goes free. The Archon will suspect you.', st => { fl(st).pc_y3 = 'hide'; regard(st, 'synod', -1); gw(st, 5, 'hid a hedge-mage'); C.deed(st, 'synod', 'light', 2);
            return said([S_('vell', 'I saw nothing. I\'m very tired. It happens.')]); }),
          B('vell', 'Ask Vell to take her on', 'The woman is watched and taught. Vell answers for her.', st => { fl(st).pc_y3 = 'vell'; C.deed(st, 'synod', 'light', 1, { public: true });
            return said([S_('vell', 'All right. She can start by learning to read to the end of a line.')]); })]),
      price('synod', 'The Archon has the paper beside a window she keeps looking out of.',
        [S_('ilvane', 'Rain by evening, I should think. One small matter. A weak crown lets magic run. Whoever sits there, Synod law holds over every hedge-mage.')],
        'Agree: Synod law holds', 'Hedge-mages answer to the Synod under the next ruler. The Synod swears the peace.')
    ];

    // ----- the Hearthwatch: The Long Walk Home -----
    const CAMP = { crown: { flag: 'pc_h2c', other: 'pc_h2s', at: 'marchwardens_post', fight: 'cells_crown', faction: 'crown', name: 'the Crown' },
      synod: { flag: 'pc_h2s', other: 'pc_h2c', at: 'sunwheel_chapel', fight: 'cells_synod', faction: 'synod', name: 'the Synod' } };
    const first = (st, k) => fl(st).pc_h1 === k;
    const campPrice = (st, k) => cost(st, first(st, k) ? 150 : 225);
    const camp = k => { const c = CAMP[k]; return beat('peace_hearth_2_' + k, 'teodor', c.at, st => atStep('hearthwatch', 1)(st) && !fl(st)[c.flag] && (first(st, k) || !!fl(st)[c.other]),
      'A war camp held by ' + c.name + ', and behind it a row of men and women roped to a wagon wheel. Teodor counts them without moving his lips.',
      [S_('teodor', 'Those are ours. Their names are, anyway.'), S_('teodor', 'Three ways in. You pick.')],
      [B('buy', 'Buy them out', 'It comes out of your own purse, and more of it if word has got round.', st => { fl(st)[c.flag] = 'bought'; st.inventory.gold -= campPrice(st, k); C.deed(st, c.faction, 'light', 1);
          return said(['The quartermaster counts the coin and unties the rope himself.']); }, st => st.inventory.gold >= campPrice(st, k)),
        B('bargain', 'Bargain with your name', 'They go free, and ' + c.name + ' think they have done you a favor.', st => { fl(st)[c.flag] = 'bargained'; stand(st, c.faction, -15, 'asked for their prisoners'); C.deed(st, c.faction, 'gray', 1);
          return said(['It takes the whole afternoon and most of your credit.']); }),
        B('break', 'Break them out', 'A fight. ' + (c.name === 'the Crown' ? 'The Crown' : 'The Synod') + ' will hold it against you, and Agathe will not like it.', st => fighting(st, c.fight, ['Teodor takes his old sword out of the blanket, and looks sorry to.'])),
        later('The rope stays tied.')]); };
    const hearth = [
      beat('peace_hearth_1', 'agathe', 'whitestone_abbey', atStep('hearthwatch', 0),
        'Agathe pushes a page across the table without looking up. It is two columns of names.',
        [S_('agathe', 'Held by the Crown. Held by the Synod. They are alive, for now. Teodor will go. Which column first?')],
        [B('crown', 'The Crown\'s prisoners first', 'Marchwarden\'s Post, then Sunwheel Chapel.', st => { fl(st).pc_h1 = 'crown'; return said([S_('agathe', 'Marchwarden\'s. Take bread.')]); }),
          B('synod', 'The Synod\'s prisoners first', 'Sunwheel Chapel, then Marchwarden\'s Post.', st => { fl(st).pc_h1 = 'synod'; return said([S_('agathe', 'Sunwheel. Take water.')]); }),
          later('The page stays on the table.')]),
      camp('crown'), camp('synod'),
      beat('peace_hearth_3', 'teodor', 'millstream', st => atStep('hearthwatch', 2)(st) && !fl(st).pc_h3_won,
        'The column is a day from home when riders draw up across the Millstream road.',
        [S_('teodor', 'They want one of ours. They\'ll take him over the rest of us.')],
        [B('stand', 'Stand across the road', 'A fight.', st => fighting(st, 'walk', ['Teodor puts the column behind him and rolls his shoulders.'])),
          later('The column sits down in the ditch.')]),
      beat('peace_hearth_3b', 'teodor', 'millstream', st => atStep('hearthwatch', 2)(st) && !!fl(st).pc_h3_won,
        'The man the hunters came for tells you himself what he did. It was not small, and the Hearthwatch had not known.',
        [S_('teodor', 'We opened the door. Now we know who came through it.')],
        [B('keep', 'Keep the whole column together', 'He walks home with the rest. Somebody he wronged will hear of it.', st => { fl(st).pc_h3 = 'keep'; regard(st, 'hearthwatch', 1); gw(st, 5, 'kept the column together'); C.deed(st, 'hearthwatch', 'light', 1, { public: true });
            return said([S_('teodor', 'All right. All of us.')]); }),
          B('give', 'Give him up to a court', 'The law gets him. The Hearthwatch gave its word to everyone it untied.', st => { fl(st).pc_h3 = 'give'; regard(st, 'hearthwatch', -1); regard(st, 'lords', 1); gw(st, -5, 'gave up one of the column'); C.deed(st, 'crown', 'gray', 1, { public: true });
            return said(['He goes without a word. The rest walk a little further apart.']); })]),
      price('hearthwatch', 'Agathe dips her pen, and speaks to the page.', [],
        'Agree to her terms', 'Her terms bind whoever you bring to the hall. The Hearthwatch swear the peace.',
        st => { const asks = C.peaceAsks(st, 'hearthwatch');
          return [S_('agathe', 'The common folk pay for every peace made over their heads. So. ' + (asks.length ? asks.map(x => C.PEACE.claims[x]).join('; ').replace(/^./, c => c.toUpperCase()) + '.' : 'Nothing more.'))]; })
    ];

    // ----- the Broken Banner: First Through the Gate -----
    const banner = [
      beat('peace_banner_1', 'old_standard', 'outlaws_rest', atStep('banner', 0),
        'Old Standard pulls a stump to the fire for you and takes his time sitting on the other one.',
        [S_('old_standard', 'Last safe-conduct I saw had a fine seal on it. Handsome thing. We buried nine men under it.'),
          S_('old_standard', 'So who stands behind this one, eh? Who do I come looking for?')],
        [B('own', 'Swear on your own name', 'If the envoy cannot get through, your standing with the Banner pays for it.', st => { fl(st).pc_b1 = 'own'; regard(st, 'banner', 1); C.deed(st, 'broken_banner', 'light', 1);
            return said([S_('old_standard', 'Your own. Well. That\'s a seal I can find in the dark.')]); }),
          B('watch', 'Ask the Hearthwatch to stand surety', 'They lend their name, at some cost to your goodwill, and more if it goes wrong.', st => { fl(st).pc_b1 = 'watch'; gw(st, -5, 'stood surety for your envoy'); C.deed(st, 'broken_banner', 'gray', 1);
            return said([S_('old_standard', 'The lamp folk. They\'ve fed me when they shouldn\'t. That\'ll serve.')]); }),
          later('The fire gets another log.')]),
      beat('peace_banner_2', 'old_standard', 'outlaws_rest', atStep('banner', 1),
        'Before Old Standard can name an envoy, Wil Fenn has named himself.',
        [S_('wil', 'Send me. I\'m polite, I\'m quick, and nobody there knows how bad I am with horses.'), S_('old_standard', 'Not him. Tell him not him.')],
        [B('wil', 'Let him go', 'He wants this. Old Standard will not sleep until the lad is back.', st => { fl(st).pc_b2 = 'wil'; regard(st, 'banner', 1); C.deed(st, 'broken_banner', 'gray', 1);
            return said([S_('wil', 'Greywatch, then. I\'ll wash.')]); }),
          B('other', 'Insist on someone else', 'Old Standard is relieved. The riders see a lad told to sit down.', st => { fl(st).pc_b2 = 'other'; C.deed(st, 'broken_banner', 'gray', 1);
            return said([S_('old_standard', 'There. We send somebody with a duller face. Nobody shoots a dull face.')]); }),
          later('Wil starts washing anyway.')]),
      beat('peace_banner_3', 'rook', 'greywatch_post', st => atStep('banner', 2)(st) && !fl(st).pc_b3_won,
        'Greywatch Post. The envoy has to walk under the wall to reach the gate, and Rook has counted the windows twice.',
        [S_('rook', 'Five windows. One\'s got a shutter that wasn\'t open an hour ago.')],
        [B('walk', 'Walk the envoy in', 'A fight at the gate. If it is lost, whoever stood surety pays.', st => fighting(st, 'gate', ['You walk on the side the shutter is on.'])),
          later('Rook goes on counting.')]),
      beat('peace_banner_3b', 'rook', 'greywatch_post', st => atStep('banner', 2)(st) && !!fl(st).pc_b3_won,
        'The post\'s captain is on his knees by his own gate. He ordered the shot, and does not say he didn\'t.',
        [S_('rook', 'Camp\'ll ask me what happened to him. I want to know what to tell them.')],
        [B('spare', 'Spare him', 'The Lords will notice. Some riders will call it soft.', st => { fl(st).pc_b3 = 'spare'; regard(st, 'lords', 1); C.deed(st, 'crown', 'light', 2, { public: true });
            return said([S_('rook', 'I\'ll tell them. Slowly, with food in front of them.')]); }),
          B('head', 'Demand his head', 'The riders will cheer. The Lords will not forget it.', st => { fl(st).pc_b3 = 'head'; regard(st, 'banner', 1); regard(st, 'lords', -1); C.deed(st, 'crown', 'dark', 2, { public: true });
            return said(['Rook does not watch. She is counting the windows again.']); })]),
      price('banner', 'Old Standard has the paper upside down. He turns it round, and does not read it.',
        [S_('old_standard', 'You know what we want. Every rider on the roll, pardoned. The good ones and the other sort.')],
        'Agree: a pardon for the riders', 'Every rider is to be pardoned under the next ruler. The Banner swears the peace.')
    ];
    add(synod); add(hearth); add(banner);
    return true;
  }
  if (!go()) { const t = setInterval(() => { if (go()) clearInterval(t); }, 20); }
})();
