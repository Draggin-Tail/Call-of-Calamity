/* Act III (design/faction_climax.md): rank-3 beats, each faction's climax, rank-4 beats, the new ways to call the Moot.
   Pure rules, no screens. Needs faction_work.js. Climaxes need rank 3 (the Hearthwatch: Trusted); outsiders can still take the proof
   (the dungeons stay open) and get the shorter outsider versions already in the cast (Harrow's price, Crane's purse, proof actions). */
(function () {
  function go() {
  const C = window.GAME_CAMPAIGN, S = window.GAME_SAVE, D = window.GAME_DATA;
  if (C.ACT3) return; C.ACT3 = true;
  const fl = st => st.world.flags, day = st => st.world.day;
  const rankOf = (st, f) => { const r = S.getRank(st, f); return r ? r.rank : 0; };
  const gwTier = st => (S.goodwillTier ? S.goodwillTier(st).id : 'wary');
  const gw = (st, d, why) => { if (S.changeGoodwill && d) S.changeGoodwill(st, d, why); };
  const proofHeld = (st, sid) => { const p = st.world.dossier && st.world.dossier.proof && st.world.dossier.proof[sid]; return !!(p && p.held); };
  const spendProof = (st, sid, how) => { const p = st.world.dossier.proof[sid]; p.held = false; p.used = how; };
  const cleared = (st, id) => !!((st.world.dungeons || {})[id] && st.world.dungeons[id].cleared);
  const lvl = st => { const l = (st.party || []).map(id => ((st.roster || []).find(u => u.id === id) || {}).level || 1); return Math.max(1, Math.round(l.reduce((a, b) => a + b, 0) / Math.max(1, l.length))) || 1; };
  const promoteTo = (st, f, n) => { const r = S.getRank(st, f); if (!r) return false; while (S.getRank(st, f).rank < n && S.promote(st, f, { force: true }).ok); return true; };
  const L = (id, f, kind, text) => { C.LORE[id] = { id, faction: f, kind, depth: 0, text }; };

  // ---- fights started by Act III beats (road-fight slot, reported through C.applyEncounterResult) ----
  const FIGHTS = {
    banner_raid: { name: 'The homecoming raid', faction: 'crown', enemies: [{ primary: 'warrior', name: 'Post Sergeant' }, { primary: 'archer', name: 'Wall Bowman' }, { primary: 'bulwark', name: 'Gate Shield' }], objective: { type: 'leader', leader: 0 }, text: 'Greywatch Post, an hour before dawn. The cells are under the gatehouse, and forty men are listening for your ladders.' },
    abbey_siege: { name: 'The siege of Whitestone', faction: 'synod', enemies: [{ primary: 'warlord', name: 'Inquisitor-Captain' }, { primary: 'wizard', name: 'Inquisitor' }, { primary: 'cleric', name: 'Confessor' }], objective: { type: 'survive', turns: 5 }, text: 'Synod lanterns all round the abbey wall. Agathe bars the door and hands you the key. "Hold them till the bell," she says. "Not even Thorne wants witnesses."' },
    ledger_knives: { name: 'Knives from the Long Ledger', faction: 'syndicate', enemies: [{ primary: 'assassin', name: 'Silent Auditor' }, { primary: 'rogue', name: 'Collector' }, { primary: 'marksman', name: 'Hired Rifle' }], objective: null, text: 'Three streets from Ledgerhall, with three contracts that have your name on the wrapper. Harrow has decided an equal is one too many.' }
  };
  function fightHere(st, key) {
    const F = FIGHTS[key], at = st.world.location, region = C.NODES[at].region, lv = lvl(st);
    const enc = { name: F.name, map: C.mapFor(st, region, at), rec: lv + 1, enemyFaction: F.faction, enemies: F.enemies.map(e => Object.assign({}, e)), objective: F.objective, once: false, wander: true, act3: key, reward: { xp: 90 + 16 * lv, gold: 20 + 6 * lv } };
    st.world.wander = { kind: 'fight', region, from: at, to: at, day: day(st), enc, text: F.text }; C.ENCOUNTERS.wander = enc; return { fight: key };
  }
  const RESULT = {
    banner_raid: (st, won) => { if (won) { fl(st).banner_homecoming = day(st); C.harm(st, 'crown', 40); S.changeStanding(st, 'broken_banner', 80, { reason: 'brought the prisoners home', ripple: false }); } },
    abbey_siege: (st, won) => { if (won) { fl(st).abbey_held = day(st); C.harm(st, 'synod', 40); gw(st, 20, 'held Whitestone'); C.deed(st, 'hearthwatch', 'light', 3, { public: true }); } else { fl(st).abbey_fallen = day(st); gw(st, -10, 'Whitestone fell'); } },
    ledger_knives: (st, won) => { if (won) fl(st).harrow_knives_beaten = day(st); }
  };
  { const ae0 = C.applyEncounterResult; C.applyEncounterResult = function (st, encId, opt, res) { const E = C.ENCOUNTERS[encId], out = ae0.apply(this, arguments); if (E && E.act3 && RESULT[E.act3]) RESULT[E.act3](st, !!(res && res.won)); return out; }; }

  // ---- the Vol'Dun undercity: the Synod's climax dungeon (the Sleeper stays sealed) ----
  const U = s => { const [primary, name] = s.split(':'); return { primary, name }; };
  C.DUNGEONS.voldun_undercity = { name: 'The Undercity', parent: 'voldun', tier: 3, rec: 9, respawn: null, hidden: true, reveal: { auto: false },
    desc: 'Stairs under the Synod\'s tower, worn smooth by people carrying books down.', why: 'What is below is sealed again when you leave. It stays that way.',
    first: { gold: 320, items: { staff_arcane: 1 } },
    floors: [{ name: 'The book stair', enemies: ['enchanter:Stair Warden', 'wizard:Jailer', 'cleric:Jailer-Confessor'].map(U) },
      { name: 'The reading-room of the dead', enemies: ['necro:Name-Keeper', 'shadowmage:Hollow Reader', 'wizard:Jailer'].map(U) },
      { name: 'The tithe door', enemies: ['wizard:The First Jailer', 'stone_golem:Door Warden', 'enchanter:Stair Warden'].map(U), boss: true }] };
  { const id = 'voldun_undercity', d = C.DUNGEONS[id], par = C.NODES[d.parent];
    if (par && !C.NODES[id]) {
      C.NODES[id] = { name: d.name, region: par.region, area: par.area, type: 'dungeon', pos: [+(par.pos[0] + 0.014).toFixed(3), +(par.pos[1] + 0.016).toFixed(3)], desc: d.desc, dungeon: id, hidden: true, links: { [d.parent]: 1 } };
      par.links[id] = 1; if (C.EDGES) C.EDGES.push([d.parent, id, 1]);
      const MAPS = ['classic_ridge', 'corner_ambush', 'twin_cliffs', 'king_spire', 'sunken_causeway'];
      d.floors.forEach((f, i) => { const rec = d.rec + (f.boss ? 1 : 0); C.ENCOUNTERS['dg_' + id + '_' + (i + 1)] = { name: d.name + ': ' + f.name, map: 'dgm_' + id + '_' + (i + 1), rec, enemyFaction: 'synod', enemies: f.enemies.map(e => Object.assign({}, e)),
        objective: f.boss ? { type: 'leader', leader: 0 } : null, once: false, dungeon: id, floor: i + 1, baseReward: { xp: Math.round((30 + 12 * rec) * (f.boss ? 1.8 : 1)), gold: Math.round((10 + 5 * rec) * (f.boss ? 2 : 1)) }, reward: { xp: 0, gold: 0 } }; });
    } }
  L('s_hoard_deep', 'synod', 'secret', 'It went down, not out. Something below eats what the Synod cannot burn, and sleeps while it is fed. The Inner Circle are its jailers.');
  if (C.LORE_ON) C.LORE_ON['dungeon:voldun_undercity'] = ['s_hoard_deep'];
  { const lo0 = C.lore; C.lore = function (st, ev) { const r = lo0.apply(this, arguments);   // outsiders with the Sealed Ledger find the way in among the banned books
      if (ev === 'visit:blackstone_archive' && proofHeld(st, 'forbidden_hoard') && rankOf(st, 'synod') < 3 && C.reveal) { const x = C.reveal(st, 'voldun_undercity'); if (x && x.ok) fl(st).undercity_broken_in = day(st); }
      if (ev === 'dungeon:voldun_undercity') C.learn(st, 's_hoard_deep', 'Seen in the Undercity');
      return r; }; }

  // ---- lore for the climaxes ----
  L('writ_read', 'crown', 'secret', 'You read the Heir\'s Writ to the Lords of the realm. They knew. Every one of them knew.');
  L('long_ledger_seat', 'syndicate', 'secret', 'You sit across from Harrow at the Long Ledger. Two ciphers now, and he hates it.');
  L('agathe_graves', 'hearthwatch', 'secret', 'The "missing" mages were not all fed to the dark. Mother Agathe faked their deaths and buried empty coffins under their names.');

  const B = (id, label, go, cond) => ({ id, label, go, if: cond });
  // lines that address the hero ({sir}) are shown through view, fitted to the hero's sex (C.fitLines in campaign.js)
  const TOKEN = /\{[Ss]ir\}/, hasToken = ls => (ls || []).some(l => TOKEN.test(typeof l === 'string' ? l : (l && l.text) || ''));
  const beat = (id, who, at, trip, setup, lines, options, extra) => Object.assign({ id, who, at, trip, setup, lines, options }, hasToken(lines) ? { view: st => C.fitLines(st, lines) } : {}, extra || {});
  const mootTryCall = (st, by) => { const r = C.mootCall(st, by); return r.ok ? r : null; };
  // Spoken lines (design/cinematics.md, 5b part 3): a line is { who, text } (who a key of C.SPEAKERS) or a plain string for narration.
  // A result's `lines` play in the scene; `text` is the same words for the story sheet.
  const S_ = (who, text) => ({ who, text });
  const talk = lines => C.lineStrings ? C.lineStrings(lines, true).join(' ') : lines.map(l => l.text || l).join(' ');
  const said = (lines, more) => Object.assign({ lines, text: talk(lines) }, more || {});
  const saidTo = (st, lines, more) => said(C.fitLines(st, lines), more);   // said, with {sir} fitted to the hero
  const NEW = [
    // ===== Crown =====
    beat('crown_banneret', 'voss', null, st => rankOf(st, 'crown') >= 3 && !fl(st).crown_banneret,
      'Twenty lances and a banner with your name on it: the Lord Marshal\'s first gift to you, and his only order with it. "Keep the road." Three days north, the road runs past a Banner village, and the village is on fire.',
      ['Lord Osric\'s men are going house to house with torches. They are not hurrying. Someone has told them there is no need to hurry, and they have believed it.',
        'Their captain sees your banner, rides over, and salutes as smartly as if this were a parade.',
        S_('osric_captain', 'Orders from Lord Osric of Aldermere, {sir}. Outlaws harboured here. These people feed the Banner and hide it in their lofts, so the village goes. All of it.'),
        S_('lance_sergeant', '{Sir}. Gods\' teeth, {sir}, there\'s still folk in them houses.'),
        S_('osric_captain', 'Lord Osric outranks you, {sir}, with the very greatest respect. I should think you will want to ride on.')],
      [B('stop', 'Stop them', st => { fl(st).crown_banneret = day(st); C.harm(st, 'crown', 20); S.changeStanding(st, 'broken_banner', 25, { reason: 'stopped a burning', ripple: false }); C.deed(st, 'crown', 'light', 2, { public: true });
          return saidTo(st, ['Your lances form up across the road, twenty points level, and the torches stop where they are.', S_('osric_captain', 'Lord Osric will hear of this, {sir}. Every word.'), 'He thinks about it a moment longer. Then he turns his men round.']); }),
       B('ride', 'Ride on', st => { fl(st).crown_banneret = day(st); C.deed(st, 'crown', 'gray', 1);
          return said(['You give the order to ride on.', 'The smoke follows you for a mile, and the smell of it for longer. Your lances do not look at you, and the sergeant does not say anything at all.']); }),
       B('join', 'Lend him your lances', st => { fl(st).crown_banneret = day(st); S.serve(st, 'crown', 40, { reason: 'helped clear the outlaws' }); C.harm(st, 'broken_banner', 30); C.deed(st, 'crown', 'dark', 2, { public: true });
          return saidTo(st, [S_('osric_captain', 'Very good, {sir}. The east side first, if you would be so kind. They always run for the trees.'), 'It is over by noon. Lord Osric sends his thanks, and a cask of wine.']); })]),
    beat('crown_marches', 'voss', null, st => !!fl(st).knighted && !!fl(st).marches_warned && !fl(st).marches_defended && !fl(st).crown_marches && C.NODES[st.world.location] && C.areaOf(st.world.location) === 'free_marches',
      'The Free Marches: farms, hedgerows, and smoke on the horizon. The raiders will be here by nightfall.',
      ['The garrison captain meets you at the gate. He is glad to see a knight, and gladder still to hand the knight the decision.',
        S_('garrison_captain', 'Forty men, {sir}. That\'s the lot. The Lord Marshal\'s orders say hold the gate.'),
        S_('garrison_captain', 'My mother lives out on the farms. So do most of the lads\' mothers.'),
        'Out past the wall, a cart is coming in with a whole family on it. Behind it, the smoke is closer than it was.',
        S_('garrison_captain', 'We can\'t hold the farms and the gate both, not with forty. Tell me which, and I\'ll see it done.')],
      [B('evacuate', 'Get the farm folk out first', st => { fl(st).crown_marches = 'evacuate'; gw(st, 5, 'evacuated the Marches'); C.deed(st, 'crown', 'light', 2, { public: true });
          return said([S_('garrison_captain', 'Carts, then. Everything with wheels, and anything that\'ll pull one.'), 'The carts go south toward Millstream, loaded with children and chickens and whatever else would fit. The gate will be harder to hold now.']); }),
       B('gate', 'Hold the gate', st => { fl(st).crown_marches = 'gate'; C.deed(st, 'crown', 'gray', 1);
          return saidTo(st, [S_('garrison_captain', 'Yes, {sir}.'), 'You take the gate and close it. Whatever is outside it is outside it.', 'The captain stays on the wall a long while, looking toward the farms.']); }),
       B('burn', 'Burn the fields so the raiders starve', st => { fl(st).crown_marches = 'burn'; gw(st, -5, 'burned the Marches\' harvest'); C.deed(st, 'crown', 'dark', 2, { public: true });
          return saidTo(st, [S_('garrison_captain', 'Burn them? {Sir}, that\'s next year\'s bread. That\'s every belly in the Marches come spring.'), 'It is. By dark the fields are burning from the hedges to the river. The raiders will go hungry. So will everyone else in the Marches this winter.']); })]),
    beat('crown_barrow_writ', 'voss', null, st => proofHeld(st, 'succession') && rankOf(st, 'crown') >= 3 && !fl(st).crown_writ,
      'The Old King lies still at last. In his hand, under the dust, is a writ with his seal on it, naming no one. If it is read aloud, the Lords can no longer pretend the throne is a mystery.',
      [],
      [B('lords', 'Read it to the Lords at Crown Keep', st => { fl(st).crown_writ = 'read'; spendProof(st, 'succession', 'read'); fl(st).exposed_succession = day(st); S.changeStanding(st, 'crown', -40, { reason: 'shamed the Lords', ripple: false }); C.learn(st, 'writ_read', 'The Hall of Oaths'); C.deed(st, 'crown', 'light', 3, { public: true }); const m = C.mootCheck(st);
          return said(['In the Hall of Oaths you read it aloud, every word, to every Lord in the realm.', 'The hall goes silent. Then very loud.', S_('voss', 'Well. So ends the Interval. I had thought I would feel more.')], { moot: m }); }),
       B('keep', 'Keep it, for now', st => { fl(st).crown_writ = 'kept'; C.deed(st, 'crown', 'gray', 1);
          return said(['You fold the writ and put it inside your coat.', S_('voss', 'Wise. Or cowardly. In all my years I have never once been able to tell the difference.')]); }),
       B('harrow', 'Give it to the Steward', st => { fl(st).crown_writ = 'buried'; spendProof(st, 'succession', 'harrow'); st.inventory.gold += 300; S.serve(st, 'crown', 60, { reason: 'kept the Interval' }); C.deed(st, 'crown', 'dark', 2);
          return said(['Voss watches you ride for Crown Keep, and does not follow.', 'Harrow reads the writ once and puts it in the fire. "The realm thanks you," he says, and the purse is heavy.']); })],
      { view: st => { const lean = C.lean(st, 'crown').lean;
          return ['You carry it up into daylight. Lord Marshal Voss is waiting at the top of the stair, alone, with his horse\'s reins over one arm.',
            S_('voss', 'I knew. Most of us knew. Knowing was never the hard part. Saying it aloud was, and none of us had the stomach.'),
            lean === 'light' ? S_('voss', 'You are going to do the right thing with that, and it is going to cost every one of us dearly. Go on. Do it before I think better of letting you.')
              : lean === 'dark' ? S_('voss', 'I know what you will do with it. I had hoped I was wrong about you. I so rarely am.')
              : S_('voss', 'So now you know what the rest of us have known for years. What will you do with it?')]; } }),
    beat('crown_lords_hand', 'harrow', 'crown_keep', st => rankOf(st, 'crown') >= 4 && !fl(st).crown_hand,
      'Crown Keep, late. The Steward\'s room is all paper: ledgers to the ceiling, and one candle.',
      ['Harrow takes the seal of the Lord\'s Hand down from the nail where it has hung since the last Hand died, and holds it out to you. It is heavier than it looks. Most things in this room are.',
        S_('harrow', 'The Hand speaks for the throne while there is no one upon it. You will find, I think, that this is most of the time.'),
        S_('harrow', 'So. What will you do with it? Do take your time. I have all night, and so, alas, does the realm.')],
      [B('moot', 'Take it, and use it to end the Interval', st => { fl(st).crown_hand = 'moot'; C.deed(st, 'crown', 'light', 2, { public: true }); const m = mootTryCall(st, 'petition');
          return said([S_('harrow', 'As you wish, of course.'), 'His face does not change. The notices go up that night.'], { moot: m }); }),
       B('keep', 'Take it, and keep the peace', st => { fl(st).crown_hand = 'peace'; C.deed(st, 'crown', 'gray', 1); C.learn(st, 'harrow_ledger', 'Harrow, handing over the seal');
          return said([S_('harrow', 'Good. Peace is greatly underrated by those who have never had the misfortune to run out of it.'), 'He takes down a ledger you have not seen before and opens it for you at the first page. Only the first page.']); }),
       B('purse', 'Take it, and the stipend that comes with not asking questions', st => { fl(st).crown_hand = 'purse'; fl(st).pledged_regency = fl(st).pledged_regency || day(st); st.inventory.gold += 250; C.deed(st, 'crown', 'dark', 2);
          return said(['The purse comes with the seal. So does the understanding.', S_('harrow', 'We need never speak of it again. How restful.')]); })]),
    // ===== Syndicate =====
    beat('synd_factor', 'crane', null, st => rankOf(st, 'syndicate') >= 3 && !fl(st).synd_factor,
      'A bad harvest across the Crownlands. The Syndicate holds most of the grain, and the Factors meet in Gildhaven to set the price. The vote is tied. Yours is the deciding voice.',
      [S_('factor', 'Double. They will pay double, because they will have no choice in the matter.'),
        S_('factor_b', 'Half of them cannot pay double, and you know it. People who cannot pay are people who riot, and riots are terribly bad for trade.'),
        'Every Factor at the table turns to see which way you will go. Crane bends to your ear.',
        S_('crane', 'Every Factor is given one of these moments. It tells us who they are. Choose well; we shall all be remembering.')],
      [B('corner', 'Corner the market', st => { fl(st).synd_factor = 'corner'; st.inventory.gold += 150; S.serve(st, 'syndicate', 60, { reason: 'cornered the grain' }); gw(st, -5, 'hunger in the Crownlands'); C.deed(st, 'syndicate', 'dark', 3, { public: true });
          return said([S_('factor', 'Double it is, then.'), 'The price doubles. The ledgers sing. In the villages, nobody is singing.']); }),
       B('dear', 'Sell dear, not ruinous', st => { fl(st).synd_factor = 'dear'; S.serve(st, 'syndicate', 30, { reason: 'a good price' }); C.deed(st, 'syndicate', 'gray', 1);
          return said(['You name a price: dear, not ruinous. Nobody at the table loves it, and nobody votes against it.', 'A good year for the Syndicate, and a hard one for everyone else. Nobody starves.']); }),
       B('cost', 'Sell at cost through the winter', st => { fl(st).synd_factor = 'cost'; S.changeStanding(st, 'syndicate', -30, { reason: 'gave away the margin', ripple: false }); gw(st, 6, 'cheap bread in a bad year'); C.deed(st, 'syndicate', 'light', 3, { public: true });
          return said([S_('factor', 'How very sentimental.'), 'The villages will call it a miracle.', S_('crane', 'Noted.')]); })]),
    beat('synd_hand', 'harrow', 'ledgerhall', st => proofHeld(st, 'hidden_hand') && rankOf(st, 'syndicate') >= 3 && !fl(st).synd_hand,
      'Ledgerhall after midnight. You lay the Second Book on the table, open at the page with the Steward\'s private seal next to the cipher.',
      ['Harrow arrives alone, as you asked. He hangs up his coat, sits down across from you, and reads the page upside down without touching it.',
        S_('harrow', 'I did wonder who it would be. I kept a list, you know. You were not at the top of it, if that is any comfort to you.'),
        S_('harrow', 'So. Now you know what the Syndicate truly is, and who. What, I wonder, will you do with it?')],
      [B('give', 'Give it back, for a Partner\'s seat', st => { fl(st).synd_hand = 'harrow'; spendProof(st, 'hidden_hand', 'harrow'); promoteTo(st, 'syndicate', 4); C.deed(st, 'syndicate', 'gray', 1);
          return said(['You close the Book and push it across the table. He takes it, and then your hand.', S_('harrow', 'Welcome to the Long Ledger. Under it, anyway. One must begin somewhere.')]); }),
       B('ledger', 'Keep it, and take a seat beside him', st => { fl(st).synd_hand = 'ledger'; fl(st).long_ledger = day(st); promoteTo(st, 'syndicate', 4); st.inventory.gold += 200; C.learn(st, 'long_ledger_seat', 'Ledgerhall, after midnight'); C.deed(st, 'syndicate', 'dark', 2);
          return said(['You keep your hand on the Book. He looks at you for a long time. Then he takes a clean sheet and writes out the cipher a second time, for you.', S_('harrow', 'Partners, then.'), 'He does not mean it.']); }),
       B('crane', 'Sell it to Crane', st => { fl(st).synd_hand = 'crane'; spendProof(st, 'hidden_hand', 'sold'); fl(st).crane_hand = day(st); st.inventory.gold += 450; C.deed(st, 'syndicate', 'gray', 1);
          return said(['You pick up the Book and walk out. Crane is waiting outside, as you arranged.', 'Harrow watches you hand it to her through the window, and says nothing at all.']); }),
       B('expose', 'Read it to the Factors in the morning', st => { fl(st).synd_hand = 'exposed'; spendProof(st, 'hidden_hand', 'read'); fl(st).exposed_hidden_hand = day(st); S.changeStanding(st, 'syndicate', -80, { reason: 'exposed the Hand', ripple: false }); C.deed(st, 'syndicate', 'light', 3, { public: true }); const m = C.mootCheck(st);
          return said([S_('harrow', 'Ah.'), 'In the morning you read it to the Factors, page by page. By noon the whole realm knows who has been holding its debts. Harrow is gone from Ledgerhall before the Factors finish reading.'], { moot: m }); })]),
    beat('synd_knives', 'harrow', null, st => !!fl(st).long_ledger && !fl(st).harrow_knives && day(st) > fl(st).long_ledger,
      'You notice the man following you three streets too late.',
      ['He stops when you stop. So do the two coming the other way.',
        S_('collector', 'Nothin\' personal, friend. A contract\'s a contract, and this one\'s got your name on the wrapper.'),
        S_('collector', 'The Steward sends his regards. Very warm, they were.')],
      [B('fight', 'Turn and face them', st => { fl(st).harrow_knives = day(st); return Object.assign(said(['Three of them, and a contract, and every intention of finishing it.']), fightHere(st, 'ledger_knives')); })], { urgent: true }),
    beat('synd_partner', 'crane', 'river_cities', st => rankOf(st, 'syndicate') >= 4 && !fl(st).synd_partner,
      'A Partner\'s seat at the long table in Gildhaven. There are nine Partners, and Crane is not one of them. She stands behind your chair, to make sure you notice.',
      [S_('eldest', 'To our newest Partner. May the ink never dry.'),
        'They drink. Then the eldest sets down her cup.',
        S_('eldest', 'A Partner\'s money can buy very nearly anything. And so, on the first night, every Partner tells this table what they mean to buy with it. We do like to know.')],
      [B('bread', '"Bread. For everyone."', st => { fl(st).synd_partner = 'bread'; C.deed(st, 'syndicate', 'light', 2, { public: true });
          return said(['Someone laughs. Crane does not.']); }),
       B('peace', '"Peace. It is good for business."', st => { fl(st).synd_partner = 'peace'; C.deed(st, 'syndicate', 'gray', 1);
          return said([S_('eldest', 'To peace, then. It has always been excellent for business.'), 'They drink to that.']); }),
       B('all', '"Everything."', st => { fl(st).synd_partner = 'all'; C.deed(st, 'syndicate', 'dark', 2);
          return said(['They drink to that too, more slowly.']); })]),
    // ===== Synod =====
    beat('synod_inquisitor', 'thorne', null, st => rankOf(st, 'synod') >= 3 && !fl(st).synod_inquisitor,
      'Your first hunt as Inquisitor, on a Synod warrant with your name at the top. The barn behind the house is still smoking.',
      ['The hedge-mage is nine years old. She set the barn on fire by being frightened, and she is still frightened: the air around her shimmers like a road in summer.',
        'Her mother stands in the doorway with a carving knife. She is not going to use it, and she knows it.',
        S_('mother', 'She didn\'t mean it. She never means it. Please. Please, she\'s only little.'),
        S_('child', 'Are you gonna take me away?')],
      [B('voldun', 'Take her to Vol\'Dun', st => { fl(st).synod_inquisitor = 'voldun'; S.serve(st, 'synod', 50, { reason: 'brought in a wild talent' }); C.deed(st, 'synod', 'dark', 2, { public: true });
          return said(['Transfer orders, stamped with a closed eye. The girl goes north in a closed cart.', 'You do not ask where they go.']); }),
       B('school', 'Enrol her at the chantry school, openly, with her mother\'s leave', st => { fl(st).synod_inquisitor = 'school'; S.serve(st, 'synod', 25, { reason: 'enrolled a wild talent' }); C.deed(st, 'synod', 'gray', 1);
          return said([S_('mother', 'I can see her? I can go and see her? You swear it?'), 'You promise. Her name goes on a list, and she is taught. She is also watched, for the rest of her life.']); }),
       B('hide', 'Take her to Mother Agathe', st => { fl(st).synod_inquisitor = 'agathe'; S.changeStanding(st, 'synod', -20, { reason: 'lost a wild talent', ripple: false }); gw(st, 5, 'brought a child to sanctuary'); C.deed(st, 'synod', 'light', 2);
          return said(['You take her to Whitestone yourself, by the back roads.', 'Agathe takes the girl\'s hand and does not ask you anything at all.']); })]),
    beat('synod_initiation', 'ilvane', 'voldun', st => rankOf(st, 'synod') >= 3 && !fl(st).synod_initiated,
      'Vol\'Dun, after dark. The Archon meets you at the foot of the black stair with a lamp in each hand.',
      ['She gives you one. Whatever the Synod has been guarding, you are about to be asked to guard it too.',
        S_('ilvane', 'Everything you have been told about the books is true. It is simply not all of it. It never is, down here.'),
        S_('ilvane', 'Come down. Mind the ninth step. It is not where you will think it is.')],
      [B('down', 'Follow her down', st => { fl(st).synod_initiated = day(st); if (C.reveal) C.reveal(st, 'voldun_undercity');
          return said(['You follow her down. The stair goes down further than the tower goes up.']); }),
       B('later', 'Not yet', () => said([S_('ilvane', 'It will still be there. It always is. That, rather, is the trouble.')], { repeat: true }))]),
    beat('synod_tithe', 'ilvane', 'voldun_undercity', st => cleared(st, 'voldun_undercity') && !fl(st).synod_tithe,
      'The tithe door. On the other side, something breathes, slow as a tide.',
      ['The jailers stand aside to let you see the slot where the books go in. Its edges are worn smooth, like the stair.',
        S_('first_jailer', 'One a week keeps it dreaming. Miss a week, and it turns over in its sleep.'),
        S_('first_jailer', 'Nobody asked us. Nobody thanked us. Nobody up there even knows our names. Now you know, and that makes you one of us, or one of them.')],
      [B('join', 'Take up the jailers\' work', st => { fl(st).synod_tithe = 'kept'; if (!promoteTo(st, 'synod', 4)) S.changeStanding(st, 'synod', 300, { reason: 'kept the tithe', ripple: false }); C.deed(st, 'synod', 'gray', 2);
          return said(['You feed it the first book yourself. It is lighter than you expected.']); }, st => rankOf(st, 'synod') >= 3),
       B('truth', 'Carry the truth to the Moot', st => { fl(st).synod_tithe = 'truth'; fl(st).sleeper_truth = day(st); S.changeStanding(st, 'synod', -100, { reason: 'betrayed the Undercity', ripple: false }); C.deed(st, 'synod', 'light', 3, { public: true });
          return said(['You turn and start back up the stair.', S_('first_jailer', 'Tell them, then. Go on. Nobody will believe you. Nobody ever has.'), 'The jailers do not stop you leaving.']); }),
       B('power', 'Take a book of your own from the hoard', st => { fl(st).synod_tithe = 'taken'; fl(st).hoard_taken = day(st); st.inventory.items.tome_focus = (st.inventory.items.tome_focus || 0) + 1; fl(st).bounty_synod = day(st); C.deed(st, 'synod', 'dark', 3);
          return said(['The hoard is a library of everything forbidden. You take what you want.', 'On the other side of the door, the breathing changes, very slightly.']); })]),
    beat('synod_adept', 'ilvane', 'voldun', st => rankOf(st, 'synod') >= 4 && !fl(st).synod_adept,
      'The Inner Circle meets in a room with no windows and a great many lamps. There is a chair for you, and eleven faces that have been deciding this for forty years.',
      ['The Archon is the youngest person in the room by thirty years. She waits until you sit.',
        S_('ilvane', 'The Ward needs a king\'s seal. The realm, I am told, needs a king. You are in the rare and uncomfortable position of being able to give it both.')],
      [B('ward', 'Raise the Ward (and call for a king)', st => { fl(st).synod_adept = 'ward'; C.deed(st, 'synod', 'gray', 1); const m = mootTryCall(st, 'ward');
          return said([S_('ilvane', 'Then I shall write tonight. Bring a cloak when you take it to the Keep. It looks like rain.'), 'Her letter goes to Crown Keep before morning: the Synod will anoint no one until a king is chosen.'], { moot: m }); }),
       B('starve', 'Starve the tithe, slowly, and say nothing', st => { fl(st).synod_adept = 'starve'; C.deed(st, 'synod', 'light', 2);
          return said(['You say nothing in the room. Afterwards, you go below.', 'Fewer books go down each week. Nobody notices but you, and whatever is below.']); }),
       B('rule', 'Take the Archon\'s chair', st => { fl(st).synod_adept = 'rule'; C.deed(st, 'synod', 'dark', 3); S.changeStanding(st, 'synod', -40, { reason: 'took the chair', ripple: false });
          return said(['You stand, and walk to the head of the table.', 'Ilvane steps aside without a word. She looks almost relieved.']); }, st => fl(st).synod_tithe === 'taken' || C.lean(st, 'synod').lean === 'dark')]),
    // ===== Broken Banner =====
    beat('banner_captain', 'old_standard', null, st => rankOf(st, 'broken_banner') >= 3 && !fl(st).banner_captain,
      'A Banner band has turned to plain banditry, robbing the villages the Banner swore to protect. They wear the old colours, so every village they rob blames the whole Banner.',
      ['Old Standard\'s riders bring them in: thirty men in faded colours, and one at the front who still looks proud of it.',
        S_('bandit_leader', 'We rode at Marrow Ford, same as you, old man. We just stopped waitin\' for some bastard to pay us for it.'),
        S_('old_standard', 'Nobody\'s ever gonna pay any of us for it. That was never the bloody point.'),
        'He turns his back on them, and looks at you.',
        S_('old_standard', 'They\'re yours now, Captain. Do what you reckon\'s right. I\'ll tell you after if it was.')],
      [B('punish', 'Hang the leaders, take back what they stole', st => { fl(st).banner_captain = 'punish'; gw(st, 4, 'the Banner kept its word'); C.deed(st, 'broken_banner', 'light', 2, { public: true });
          return said(['You hang the leaders at the crossroads, where the villages can see, and send back every cart and coin.', 'The villages get their goods back, and their faith in the Banner, nearly.']); }),
       B('absorb', 'Take them back into the Banner under your eye', st => { fl(st).banner_captain = 'absorb'; S.serve(st, 'broken_banner', 30, { reason: 'more riders' }); C.deed(st, 'broken_banner', 'gray', 1);
          return said(['You cut them loose and put them under your own eye.', 'Thirty more riders. Some of them will even stay honest.']); }),
       B('lead', 'Lead them yourself', st => { fl(st).banner_captain = 'lead'; st.inventory.gold += 120; gw(st, -5, 'Banner banditry'); C.deed(st, 'broken_banner', 'dark', 2, { public: true });
          return said([S_('bandit_leader', 'Now that\'s a captain.'), 'The villages learn to fear the old colours. Old Standard does not speak to you for a week.']); })]),
    beat('banner_raid', 'old_standard', null, st => rankOf(st, 'broken_banner') >= 3 && !!fl(st).wil_consents && !fl(st).banner_raid,
      'Wil has a name now, and the Banner has a reason. Old Standard spreads a map across a wagon bed and weighs the corners down with stones.',
      [S_('old_standard', 'Greywatch Post. Forty of our riders in the cells under the gatehouse, waitin\' on the rope. Some of \'em were at Marrow Ford with me.'),
        S_('wil', 'I\'m wearing the ring now. Suppose that makes \'em mine to go and fetch.'),
        S_('old_standard', 'Bring \'em home and we\'ve an army. Leave \'em and all we\'ve got is another story.')],
      [B('storm', 'Storm the post', st => { fl(st).banner_raid = 'storm'; C.deed(st, 'broken_banner', 'gray', 1, { public: true });
          return Object.assign(said(['Ropes, ladders, and forty riders in a cellar who have nothing left to lose.']), fightHere(st, 'banner_raid')); }),
       B('parley', 'Talk the commander into opening the cells', st => { fl(st).banner_raid = 'parley'; fl(st).banner_homecoming = day(st); S.changeStanding(st, 'crown', -20, { reason: 'a commander shamed', ripple: false }); C.deed(st, 'broken_banner', 'light', 2, { public: true });
          return said(['It takes a night, and your Crown rank, and every favour you have.', 'The gate opens at dawn.']); }, st => rankOf(st, 'crown') >= 2),
       B('wait', 'Not yet', () => said([S_('old_standard', 'They\'ve waited this long. They\'ll wait a bit longer. They\'ll have to.')], { repeat: true }))]),
    beat('banner_bearer', 'old_standard', 'outlaws_rest', st => rankOf(st, 'broken_banner') >= 4 && !fl(st).banner_bearer,
      'Outlaw\'s Rest, at sundown. Old Standard takes the banner down from the oak: the real one, the old king\'s colours, rotten at the edges.',
      ['The camp goes quiet. Nobody has seen it off the branch in years.',
        S_('old_standard', 'Eighteen years I\'ve carried this. Through two wars and a hundred winters that felt like twenty. My arms are tired.'),
        S_('old_standard', 'Your turn. So tell me, and tell \'em all: where are you gonna carry it?')],
      [B('home', '"Home."', st => { fl(st).banner_bearer = 'home'; C.deed(st, 'broken_banner', 'light', 2, { public: true });
          return said(['He nods, as if that is the only answer. It might be.']); }),
       B('king', '"To the Moot, behind Wil."', st => { fl(st).banner_bearer = 'king'; C.deed(st, 'broken_banner', 'gray', 1);
          return said([S_('old_standard', 'Then we\'d best go and make him a king.')]); }),
       B('us', '"Wherever the Banner can take what it is owed."', st => { fl(st).banner_bearer = 'us'; C.deed(st, 'broken_banner', 'dark', 2);
          return said(['He hands it over anyway.', S_('old_standard', 'It\'s been carried to worse places. By worse hands, too. Not many.')]); })]),
    // ===== Hearthwatch (Trusted) =====
    beat('hw_graves', 'agathe', 'whitestone_abbey', st => gwTier(st) === 'trusted' && !!fl(st).hw_ch2 && !fl(st).hw_graves,
      'Whitestone, at night. Agathe takes you down to the abbey\'s burial ground with a lantern, and stops at a row of new graves with old names on them.',
      ['She has never asked you for anything before.',
        S_('agathe', 'They\'re empty. The Synod\'s missing mages. Not all of them went down the stair. Some came here instead, and I buried their names so the Synod would stop looking.'),
        S_('agathe', 'Thorne has found out. He\'ll be here tomorrow.')],
      [B('defend', 'Defend the abbey', st => { fl(st).hw_graves = 'defend'; C.learn(st, 'agathe_graves', 'Whitestone, at night');
          return Object.assign(said(['You bar the gate and count the people inside: twelve mages, three wardens, one Abbess.']), fightHere(st, 'abbey_siege')); }),
       B('smuggle', 'Get them out tonight, to the Banner', st => { fl(st).hw_graves = 'smuggle'; fl(st).abbey_held = day(st); C.learn(st, 'agathe_graves', 'Whitestone, at night'); C.harm(st, 'synod', 30); S.changeStanding(st, 'broken_banner', 30, { reason: 'twelve hedge-mages', ripple: false }); gw(st, 15, 'saved the hidden mages'); C.deed(st, 'hearthwatch', 'light', 2);
          return said(['Twelve figures in borrowed cloaks go across the fields before dawn, toward the Banner.', 'Thorne finds an empty abbey and an old woman making tea.']); }),
       B('hand', 'Hand them over before Thorne arrives', st => { fl(st).hw_graves = 'betrayed'; C.learn(st, 'agathe_graves', 'Whitestone, at night'); S.changeStanding(st, 'synod', 80, { reason: 'gave up the hidden mages', ripple: false }); gw(st, -40, 'betrayed Whitestone'); C.deed(st, 'hearthwatch', 'dark', 3, { public: true });
          return said(['You send word to Thorne before he comes.', 'Agathe watches them taken. She does not curse you. She does not say anything at all. That is worse.']); })])
  ];

  // stakes, in words, under each choice (writing pass 3): what it buys, what it costs, no numbers
  C.MOVE_HINTS = Object.assign(C.MOVE_HINTS || {}, {
    'crown_banneret.stop': 'The village lives. Lord Osric will remember who stopped him.',
    'crown_banneret.ride': 'No quarrel with a lord. Your lances will remember.',
    'crown_banneret.join': 'Osric is grateful. The Banner will not forgive it.',
    'crown_marches.evacuate': 'The farms are saved. The gate may not hold.',
    'crown_marches.gate': 'The gate holds. The farms are on their own.',
    'crown_marches.burn': 'The raiders go hungry. So does everyone else.',
    'crown_barrow_writ.lords': 'The truth is out, and the Lords will not forgive who said it.',
    'crown_barrow_writ.keep': 'Nothing changes yet. The writ stays with you.',
    'crown_barrow_writ.harrow': 'Gold and the Crown\'s thanks. The Interval goes on.',
    'crown_lords_hand.moot': 'The Interval ends. Harrow will not thank you.',
    'crown_lords_hand.keep': 'The peace holds. Harrow shows you a little of what he keeps.',
    'crown_lords_hand.purse': 'Gold, and your silence bought.',
    'synd_factor.corner': 'Gold and the Factors\' praise. The villages go hungry.',
    'synd_factor.dear': 'A fair profit and a hard winter. Nobody starves.',
    'synd_factor.cost': 'The villages eat. The Factors think you soft.',
    'synd_hand.give': 'A Partner\'s seat, and Harrow\'s thanks. The Book goes back.',
    'synd_hand.ledger': 'A seat beside Harrow, and his knives to follow.',
    'synd_hand.crane': 'A great deal of gold. Harrow will know who sold him.',
    'synd_hand.expose': 'The realm learns the truth. The Syndicate will not take you back.',
    'synd_partner.bread': 'An odd promise. The Partners will hold you to it.',
    'synd_partner.peace': 'A safe answer. They drink to it.',
    'synd_partner.all': 'A hungry answer. They will watch your hands.',
    'synod_inquisitor.voldun': 'The Synod is pleased. The girl is gone.',
    'synod_inquisitor.school': 'She is taught, and watched. The Synod is content.',
    'synod_inquisitor.hide': 'The girl is safe. The Synod will ask where she went.',
    'synod_initiation.down': 'You will learn what the Synod hides.',
    'synod_initiation.later': 'It will wait for you.',
    'synod_tithe.join': 'The jailers\' trust, and the jailers\' work.',
    'synod_tithe.truth': 'The realm hears it. The Synod will never forgive you.',
    'synod_tithe.truth_crown': 'The king hears it. The Synod will never forgive you.',
    'synod_tithe.power': 'Forbidden power. The Synod will hunt you for it.',
    'synod_adept.ward': 'The Synod waits for a king. Crown Keep will take notice.',
    'synod_adept.ward_crown': 'The Synod kneels to the new crown. Crown Keep will take notice.',
    'synod_adept.starve': 'A quiet mercy, and a secret kept from your own.',
    'synod_adept.rule': 'The chair is yours. So is the resentment in this room.',
    'banner_captain.punish': 'The villages trust the Banner again. Some riders will not.',
    'banner_captain.absorb': 'More riders. Some of them will cheat you.',
    'banner_captain.lead': 'Gold, and a banner the villages fear.',
    'banner_raid.storm': 'A hard fight. If you win, forty men come home.',
    'banner_raid.parley': 'No blood. It costs you with the Crown.',
    'banner_raid.wait': 'The men in the cells keep waiting.',
    'banner_bearer.home': 'The Banner goes home, whoever sits the throne.',
    'banner_bearer.king': 'The Banner rides for Wil.',
    'banner_bearer.king_made': 'The Banner rides for the king it helped make.',
    'banner_bearer.us': 'The Banner takes what it is owed. Old Standard will not like it.',
    'hw_graves.defend': 'A hard night. If the walls hold, the abbey stands.',
    'hw_graves.smuggle': 'The mages get away. The Synod will be furious.',
    'hw_graves.hand': 'The Synod is grateful. Agathe will never forgive you.'
  });
  NEW.forEach(m => { if (!C.MOVES.some(x => x.id === m.id)) C.MOVES.push(m); });

  // ---- the Moot: three new ways to call it, and what the climaxes change at the vote ----
  C.MOOT.manualCalls = ['petition', 'debts', 'ward', 'people'];
  Object.assign(C.MOOT.calls, { debts: 'As a Partner you have called in the Crown\'s debts. The lords cannot pay without a king to borrow against.', ward: 'The Archon will seal no Ward and anoint no one until a king is chosen.', people: 'The people\'s petition: ten thousand marks and names, carried to Crown Keep by the Hearthwatch.' });
  { const cr0 = C.mootCallReasons; C.mootCallReasons = function (st) { const r = cr0.apply(this, arguments); if (st.world.realm) return r;
      const s = S.getRank(st, 'syndicate'), y = S.getRank(st, 'synod');
      if (s && s.rank >= 4) r.push('debts'); if (y && y.rank >= 4 && fl(st).synod_tithe !== 'truth') r.push('ward'); if (gwTier(st) === 'trusted' && fl(st).abbey_held) r.push('people'); return r; }; }
  { const mc0 = C.mootCall; C.mootCall = function (st, by) { if (['debts', 'people'].includes(by) && st.world.location !== 'crown_keep') return { ok: false, reason: 'Bring it to Crown Keep' }; return mc0.apply(this, arguments); }; }
  // The Long Ledger's seat votes as you do; the Sleeper's truth leaves the Synod with nothing to say.
  { const sv0 = C.mootSeatVotes; C.mootSeatVotes = function (st) {
      const seats = sv0.apply(this, arguments), m = C.moot(st), f = fl(st), stand = C.mootStanding(st);
      for (const s of seats) {
        if (s.seat === 'syndicate' && f.long_ledger && !f.exposed_hidden_hand && s.how !== 'pressured') { const v = m.declared || m.backing; if (v && stand.includes(v)) { s.list = [v].concat(s.list.filter(c => c !== v)); s.how = 'ledger'; } }
        if (s.seat === 'synod' && f.sleeper_truth && s.how !== 'pressured') { s.list = []; s.how = 'abstain'; }
      }
      return seats; }; }

  C.validateClimax = function () {
    const p = [], cls = D.classes;
    Object.entries(FIGHTS).forEach(([k, F]) => { if (!D.factions[F.faction]) p.push('fight ' + k + ': unknown faction'); if (cls) F.enemies.forEach(e => { if (!cls[e.primary] || cls[e.primary].selectable === false) p.push('fight ' + k + ': illegal class ' + e.primary); }); });
    NEW.forEach(m => { if (m.at && !C.NODES[m.at]) p.push('move ' + m.id + ': unknown place ' + m.at); });
    const d = C.DUNGEONS.voldun_undercity, n = C.NODES.voldun_undercity; if (!n || !n.links.voldun || Object.keys(n.links).length !== 1) p.push('undercity: not a leaf off Vol\'Dun');
    if (!d.floors[d.floors.length - 1].boss) p.push('undercity: last floor must be a boss');
    if (cls) d.floors.forEach(f => f.enemies.forEach(e => { if (!cls[e.primary]) p.push('undercity: unknown class ' + e.primary); }));
    return p;
  };
  (window.GAME_CLIMAX_HOOKS || []).forEach(f => f()); window.GAME_CLIMAX_HOOKS = { push: f => f() };   // story_world.js builds on this
  }
  if (window.GAME_CAMPAIGN && window.GAME_CAMPAIGN.CONTRACT_KINDS) go(); else (window.GAME_WORK_HOOKS = window.GAME_WORK_HOOKS || []).push(go);
})();
