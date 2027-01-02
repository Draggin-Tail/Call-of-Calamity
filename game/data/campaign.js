/* Campaign data and world helpers (slice). Needs GAME_DATA (classes, gear, maps, races, factions), GAME_LOADOUT and GAME_SAVE.
   Node map positions are fractions of the painted map (x, y in 0..1) so the art can be swapped without touching data.
   Everything here is data plus small pure helpers: the screens that show it come in the menu step.

   NODE:      { name, region, type: hall|market|battle|road|choice|contested|town, pos:[x,y], faction?, owner?, desc, (links come from EDGES: [a, b, days])
                encounter?, choice?, shop?: [gearIds], recruit?: true }
   ENCOUNTER: { name, map, rec: recommended level, enemyFaction, enemies: [{primary, secondary?, name?}] (max 3), reward: { xp, gold, items },
                once?: true, options?: [{ id, label, enemyFaction, enemies, standing: { faction: delta }, reward }] }
   CHOICE:    { text, options: [{ id, label, standing?, gold?, flag?, relations?: [[a, b, delta, both]] }] }
   EVENT:     { id, day, once, text, effect(st) } fired by dueEvents(st) when the day passes.
   The data parts load first: regions.js, places.js, roads_gen.js, encounters.js. This file holds the rules and publishes GAME_CAMPAIGN. */
(function () {
  const P = window.__CAMPAIGN_PARTS, C = P.C;
  const G = () => window.GAME_DATA, S = () => window.GAME_SAVE, LO = () => window.GAME_LOADOUT;
  // ---- state helpers ----
  const nodeState = P.nodeState;  // defined in regions.js, shared with encounters.js
  // ---- ownership (design/node_ownership_and_land.md): every place has an owner. C.ownerOf is the one way to read it. ----
  // The save holds what changed in play (Moot flips, sieges, the Kingmaker hold); otherwise C.defaultOwner gives who held it at the start.
  // Owners are faction ids, 'player' (the Kingmaker hold), or the two non-faction holders below. 'outlaws' is a faction: raiders hold
  // the place and its services are shut.
  C.OWNERLESS = { neutral: { name: 'Unclaimed', color: null }, monsters: { name: 'Monsters', color: '#6b5a48' } };
  const SETTLED = ['capital', 'castle', 'market', 'town', 'village', 'hamlet'];
  C.defaultOwner = id => {
    const n = C.NODES[id]; if (!n) return null;
    if (n.owner) return n.owner;
    if (n.dungeon) { const e = C.ENCOUNTERS['dg_' + n.dungeon + '_1'], f = e && e.enemyFaction; return !f || f === 'wild' ? 'monsters' : f; }   // whatever lives in it
    if (n.area) { const a = C.AREAS[n.area] || {}; return a.owner || (SETTLED.includes(n.type) ? 'crown' : 'neutral'); }   // the Marches: Crown towns, open country
    return (C.REGIONS[n.region] || {}).faction || 'neutral';
  };
  C.ownerOf = (st, id) => (st.world.nodes[id] && st.world.nodes[id].owner) || C.defaultOwner(id);
  // The owner when it is a faction (standing, patrols, boards, meeting people), else null: unclaimed land, monster dens, the player's hold.
  C.factionOwner = (st, id) => { const o = C.ownerOf(st, id); return o && G().factions[o] ? o : null; };
  C.isOwnerId = o => !!(o && (G().factions[o] || C.OWNERLESS[o] || o === 'player'));
  C.isDiscovered = (st, id) => !!(st.world.nodes[id] && st.world.nodes[id].discovered);
  C.discover = (st, id) => { const n = C.NODES[id]; if (!n) return; if (n.hidden && !st.world.flags['reveal_' + id]) return; nodeState(st, id).discovered = true; };

  C.startOptions = () => Object.keys(C.STARTS).filter(r => G().races[r] && G().races[r].active).map(r => ({ race: r, name: G().races[r].name, desc: G().races[r].desc, trait: G().races[r].trait, opening: C.STARTS[r].opening, location: C.STARTS[r].location }));

  // Plain-language lines for what a race gives (read from data/races.js, so the creator never drifts from the rules).
  // How the world addresses the hero (design/gender_art.md): the hero is st.roster[0]. Story text writes {sir} or {Sir};
  // C.fitText turns it into sir / my lady (Sir / My lady) for this save. C.fitLines does a whole list of lines ({ who, text } or narration).
  C.heroSex = st => { const u = st && st.roster && st.roster[0]; return u ? S().sexOf(u) : 'm'; };
  C.fitText = (st, t) => typeof t !== 'string' ? t : t.replace(/\{(S|s)ir\}/g, (_, c) => C.heroSex(st) === 'f' ? (c === 'S' ? 'My lady' : 'my lady') : (c === 'S' ? 'Sir' : 'sir'));
  C.fitLines = (st, lines) => (lines || []).map(l => !l || typeof l === 'string' ? C.fitText(st, l) : Object.assign({}, l, { text: C.fitText(st, l.text) }));
  C.traitLines = function (raceId) {
    const R = G().races[raceId]; if (!R) return []; const o = [], m = R.statMods || {};
    if (m.hp) o.push((m.hp > 0 ? '+' : '') + m.hp + ' max HP'); if (m.mv) o.push((m.mv > 0 ? '+' : '') + m.mv + ' move'); if (m.jump) o.push((m.jump > 0 ? '+' : '') + m.jump + ' jump'); if (m.spd) o.push((m.spd > 0 ? '+' : '') + m.spd + ' speed');
    if (R.armor) o.push('+' + R.armor + '% armor'); if (R.rangedReduce) o.push(R.rangedReduce + '% less damage from ranged attacks'); if (R.pushImmune) o.push('Cannot be pushed');
    if (R.jpRate && R.jpRate !== 1) o.push('Earns skill points ' + Math.round(100 * (R.jpRate - 1)) + '% faster');
    return o;
  };
  // Create a new campaign for a race: recruits named from the race list, standing, location and the discovered nodes of that start.
  C.newGame = function (opts) {
    opts = opts || {}; const race = opts.race, R = G().races[race], T = C.STARTS[race];
    if (!R || !T || !R.active) throw new Error('Race cannot start a game: ' + race);
    // sexes: [hero, companion, companion] ('m' or 'f'); companions start as one woman and one man. Names come from that sex's list.
    const sexes = T.recruits.map((r, i) => { const x = (opts.sexes || [])[i]; return x === 'f' || x === 'm' ? x : r.sex || (i === 1 ? 'f' : 'm'); }), used = new Set();
    const typed = opts.name && String(opts.name).trim() ? String(opts.name).trim().slice(0, 16) : null; if (typed) used.add(typed);
    const recruits = T.recruits.map((r, i) => { const pool = S().namesFor(race, sexes[i]), name = (i === 0 && typed) || pool.find(n => !used.has(n)) || R.names[i % R.names.length]; used.add(name);
      return Object.assign({ name, race }, r, { sex: sexes[i] }); });
    const hc = opts.heroClass && G().classes[opts.heroClass]; // the hero (first recruit) may start as any entry class
    if (hc && G().classes[opts.heroClass].tier === 1 && G().classes[opts.heroClass].selectable !== false) recruits[0].primary = opts.heroClass;
    if (opts.name && String(opts.name).trim()) recruits[0].name = String(opts.name).trim().slice(0, 16);
    const st = S().newGame({ name: opts.name, race, slot: opts.slot, location: T.location, standing: T.standing, recruits, gold: opts.gold });
    C.tavernLuck(st);
    T.discovered.forEach(id => C.discover(st, id));
    Object.keys(C.NODES[T.location].links).forEach(id => C.discover(st, id)); // you know the roads out of where you stand
    T.discovered.forEach(id => { const seen = { [T.location]: null }, q = [T.location]; while (q.length) { const x = q.shift(); if (x === id) break; Object.keys(C.NODES[x].links).forEach(y => { if (!(y in seen)) { seen[y] = x; q.push(y); } }); } // you know the way to places you have heard of
      for (let x = id; x && x !== T.location; x = seen[x]) C.discover(st, x); });
    S().markMet(st, C.factionOwner(st, T.location)); st.world.flags.opening = T.opening; if (!C.GUIDES[race]) st.world.flags.guide_none = 1;
    return st;
  };

  // ---- guided first week (the 'crossroads week'): a short checklist that lets each power introduce itself and leaves a lead to follow ----
  // Steps can be done in any order. Each finished step shows its 'talk' once, may reveal a route (lead), and the last pays a small purse. The player can skip it.
  C.discoverRoute = function (st, from, to) {
    const seen = { [from]: null }, q = [from];
    while (q.length) { const x = q.shift(); if (x === to) break; Object.keys(C.NODES[x].links).forEach(y => { if (!(y in seen)) { seen[y] = x; q.push(y); } }); }
    for (let x = to; x && x in seen; x = seen[x]) C.discover(st, x);
  };
  const fl = (st, k) => !!st.world.flags[k], vis = (st, id) => !!(st.world.nodes[id] && st.world.nodes[id].visited);
  // Anyone taught something yet: a skill bought in any class, or a passive learned.
  C.guideTaught = u => Object.values(u.learned || {}).some(l => l.length) || !!(u.passivesKnown || []).length;
  C.guideCanLearn = u => { const L = S().learnable(u); return L.skills.concat(L.passives).some(x => x.affordable); };
  // The JP that comes with the first step: once a save, to each person in the party, in the class they are in.
  C.guideJP = function (st, n) { const f = st.world.flags; if (f.g_jp) return 0; f.g_jp = 1;
    st.roster.forEach(u => { if (st.party.includes(u.id)) u.jp[u.primary] = S().jpOf(u, u.primary) + n; }); return n; };
  C.GUIDE = [
    { id: 'gear', title: 'Gear up', hint: 'Kingsway Cross has a shop that sells blades. Buy anything: a sword, a dagger.', done: st => fl(st, 'g_buy'), jp: 150,
      talk: 'The shopkeeper weighs your coin and your companions together. "First time on the crossroads? Then learn this: every road belongs to somebody. Rivermeet, south on the river road, is where the Crown keeps its garrison. Go and see whose roads these are before you get lost on one."' },
    { id: 'skills', title: 'Choose skills for your party', hint: 'Everyone in your party has JP to spend. Open the Roster and choose some skills for each of them.', done: st => st.roster.some(C.guideTaught),
      talk: st => { const left = st.roster.filter(u => !C.guideTaught(u) && C.guideCanLearn(u)).map(u => u.name);   // anyone passed over is named, as a suggestion
        return 'Your people drill behind the stables until the new moves come without thinking.' + (left.length ? '\n\n' + left.join(' and ') + (left.length > 1 ? ' have' : ' has') + ' learned nothing new yet, and still ' + (left.length > 1 ? 'have' : 'has') + ' JP to spend. It is worth choosing skills for everyone before you fight.' : '') + '\n\nEvery fight earns more JP. Come back to the Roster to spend it. What a person learns stays with them, whatever class they take up later.'; } },
    { id: 'crown', title: 'Walk to Rivermeet', hint: 'Open the map and tap Rivermeet. Roads take a day each.', done: st => vis(st, 'rivermeet'), lead: ['crown_keep'], met: 'crown',
      talk: 'THE CROWN. Rivermeet flies the royal colors, a little faded. The sergeants here pay for steady swords and remember who held a line. They believe order, even stiff and unfair order, is better than a war over the empty throne.\n\nBut the Crown is brittle. Its lords keep their own grain and their own spears, and in the corner of the garrison tavern a Syndicate factor is buying them one debt at a time. A captain mentions Crown Keep, where the throne waits for somebody. You now know the way there.' },
    { id: 'fight', title: 'Win a fight', hint: 'Trouble finds travellers in the Golden Reach. Walk in and see.', done: st => fl(st, 'g_fight'), lead: ['canalgate'], met: 'syndicate',
      talk: st => (fl(st, 'g_collectors') ? 'THE SYNDICATE. The men you beat were debt-collectors, and not very good ones. One carried a ledger slip stamped for Canalgate.' : 'THE SYNDICATE. On the road after the fight, a woman in a good grey coat steps out of a carriage and looks over what you left behind. "Tidy work," she says, and gives you a ledger slip stamped for Canalgate, in case you want more of it.') + '\n\nThe Syndicate lends, buys and collects. It paid for bridges when the Crown could not, and it owns half the wells it dug. It says a debt paid is a war nobody fights, and it pays well for anyone useful and quiet. You now know the way to Canalgate.' },
    { id: 'synod', title: 'Walk to Pennant Green', hint: 'A village on the other side of the crossroads. Pilgrims pass through it.', done: st => vis(st, 'pennant_green'), lead: ['orchard_row'], met: 'synod',
      talk: 'THE SYNOD. A pilgrim shares her bread with you on the green and asks nothing for it.\n\nThe Synod keeps the chantries and the hospices, hears confessions and writes everything down. It polices magic, because it has seen what wild magic does to a village, and it never forgets what it has been told. The pilgrim points you to Orchard Row, where the clerks are. You now know the way there.' },
    { id: 'factions', title: 'Open the Factions tab', hint: 'Tap Factions at the bottom. It shows where you stand, offers, and who is watching you.', done: st => fl(st, 'g_factions'), purse: 50,
      talk: 'Nobody owns you yet. Your standing with each power moves with what you do, and what you do for one is noticed by the others.\n\nWhen a power has noticed you, someone of theirs will offer you a try-out. Pass it and they will invite you in. You can serve one of them at a time, or stay free. The rest of the map is yours to uncover.' }
  ];
  // The guided first fight is always Syndicate debt-collectors working the road, so the Syndicate's 'Word on the road' and the tavern lines about the Golden Reach ditch match what was fought.
  C.GUIDE_FOES = { text: 'Men in good boots step out of the grass ahead, one with a ledger under his arm. "Road fee," he says, "or the debt is in blood." Your first real test.',
    enc: st => ({ name: 'Ambush: Debt-collectors', guideFoes: true, enemyFaction: 'outlaws', objective: null,
      ease: { hp: 0.5, power: 0.85 },   // softer than other foes (0.85), so the first fight is short (user, 2026-12-25)
      closeFoe: true,   // one of them starts two tiles from the party's side, so the first hit can be taught
      // the same footing as the player's own start: the class's first skill only, no secondary class, no chest armour (plain: see enemy_kits.js)
      enemies: [{ primary: 'rogue', name: 'Debt-Collector', plain: true }, { primary: 'squire', name: 'Hired Fist', plain: true }, { primary: 'scout', name: 'Ledger Lookout', plain: true }] }) };
  // The wood elf start (design/wood_elf_start.md): the same six kinds of step as the crossroads, on the last day of Fernwake's grove.
  // The two walks count only after the grove has fallen, on arrival, because their words are about it.
  const after = (st, id) => fl(st, 'g_grove') && st.world.location === id;
  C.GUIDE_ELF = [
    { id: 'gear', title: 'Gear up', hint: 'Fernwake has opened its stores at Seedwatch. Buy anything: a bow, a javelin.', done: st => fl(st, 'g_buy'), jp: 150,
      talk: 'The storekeeper writes down what you took, and then what it was being saved for. "A bad year," she says, and closes the book. "We count this as one."\n\nThe coin goes into the clan\'s jar. Whatever is in the jar goes south with the children tonight.' },
    { id: 'skills', title: C.GUIDE[1].title, hint: C.GUIDE[1].hint, done: C.GUIDE[1].done, talk: st => C.GUIDE[1].talk(st).replace('behind the stables', 'between the seedling rows') },
    { id: 'fight', title: 'Hold the grove', hint: 'The grove stands at the edge of the Greatwood, one road from Seedwatch. Go up and hold it.', done: st => fl(st, 'g_grove'), lead: ['sylvan_watch'],
      talk: 'THE GROVE. You put down the last of them, and the grove dies anyway. The leaves go grey from the top, one tree at a time, without any wind.\n\nThen there is fire on the ridge. It is not the beacon. It is clan Ashbark, forty of them, burning a line between the dead trees and the living. The one who leads them has soot to his elbows. "Our east grove went at dusk," he says. "Nobody warned us. Who was it that knew?" He sees the Fernwake knot on your sleeve, and he has his answer. Then he looks at the wolves, and at the three of you, and says nothing more. Somebody calls him Caedran.\n\nDessa Quickfern of Highcrown saw all of it from the lookout. She says so, loudly, to people who are not listening. The road to Sylvan Watch is open, and the story is going down it ahead of you.' },
    { id: 'watch', title: 'Walk to Sylvan Watch', hint: 'The Canopy Wardens have their seat there. Somebody should tell them what happened.', done: st => after(st, 'sylvan_watch'), lead: ['thornwarden_keep'], met: 'canopy',
      talk: 'THE WARDENS AND THE COUNCIL. Two Wardens on the stair stop talking when they see your knot. One of them says "ran", not quite softly enough.\n\nCaptain Rhosyn Wynd hears you standing up. She asks how many wolves, how many trees, how long you held, and she writes down the answers and not the talk. "The Wardens guard this forest and have no voice in its Council," she says. "The Council is seven Clan Mothers, and nothing is done until four of them agree. It has kept us from killing each other for longer than anyone here has lived. It also took nine days to not answer you. Both of those are true. I would like you to remember both."\n\nBefore you go, she marks the way to Thornwarden Keep on your map. They are short of people who have seen the grey and stood still.' },
    { id: 'ashbark', title: 'Walk to Tanglewick', hint: 'Caedran Brightash of clan Ashbark is asking for fighters there.', done: st => after(st, 'tanglewick'), lead: ['thistledown'],
      talk: 'CAEDRAN BRIGHTASH. He has no title and no hall, only a cart to stand on, and half the young people in Tanglewick are listening to him.\n\nHe stops when he sees you. "These three were in the north grove," he tells them. "I walked it afterward. I counted what they killed. Nobody who runs leaves tracks like that." It is the first time anyone has said it aloud.\n\nThen he goes on, and his voice does not rise at all. "It will come again. When it does, will we wait nine days?" Nobody answers him. You notice how many of them want to. He has heard of grey tracks near Thistledown, and he tells you the way.' },
    { id: 'factions', title: C.GUIDE[5].title, hint: C.GUIDE[5].hint, done: C.GUIDE[5].done, purse: 50,
      talk: 'Nobody owns your voice yet. The Wardens will remember what you do for this forest, and so will the clans.\n\nFernwake has no grove now, and other people are telling its story. You were there. What you do next is the only answer they are likely to believe. The rest of the forest is yours to walk.' }
  ];
  C.GUIDE_FOES_ELF = { text: 'The birds stopped an hour ago. Three wolves come out between the trees, and they do not circle, or growl, or look at anything but you. Their coats are the grey of old ash. Behind them, the first leaves are turning the same color.',
    enc: st => ({ name: 'The Fall of the Grove', guideFoes: 'g_grove', enemyFaction: 'wild', objective: null, monster: true, foeSet: null, ease: { hp: 0.5, power: 0.85 }, closeFoe: true,
      enemies: [{ primary: 'dire_wolf', name: 'Greyed Wolf', plain: true }, { primary: 'dire_wolf', name: 'Greyed Wolf', plain: true }, { primary: 'dire_wolf', name: 'Greyed Pack Leader', plain: true }] }) };
  // One guide per race that has one. zone: where the guided first fight waits, until the flag `won` is set. at: the place each step happens, for the map marker and the coach.
  C.GUIDES = {
    human: { title: 'The crossroads', steps: C.GUIDE, home: 'kingsway_cross', card: 'town card', zone: 'golden_reach', won: 'g_fight', foes: C.GUIDE_FOES,
      at: { gear: 'kingsway_cross', crown: 'rivermeet', fight: 'golden_reach', synod: 'pennant_green' } },
    wood_elf: { title: 'The fallen grove', steps: C.GUIDE_ELF, home: 'seedwatch', card: 'village card', zone: 'greatwood', won: 'g_grove', foes: C.GUIDE_FOES_ELF,
      at: { gear: 'seedwatch', fight: 'greatwood', watch: 'sylvan_watch', ashbark: 'tanglewick' },
      farewell: { title: 'The forest is yours', text: 'The grove is gone, and the clans are arguing about why. Nobody will tell you where to go now. A few ways to begin:',
        points: ['Go back to Sylvan Watch. Captain Rhosyn is asking for people who have stood in front of the grey.',
          'Follow the leads you were given. Thornwarden Keep and Thistledown are on your map now.',
          'Walk to the villages. Tanglewick, Bramblewick and Cradlepine trade, and their taverns talk.',
          'Fight on the road to make your people stronger, and recruit more at Sylvan Watch.',
          'Save from the Menu whenever you like. Help there keeps every tip you have seen.'] } }
  };
  C.guideOf = st => C.GUIDES[st && st.player && st.player.race] || C.GUIDES.human;
  C.guideState = function (st) { const f = st.world.flags; return { title: C.guideOf(st).title, off: !!(f.guide_off || f.guide_done || f.guide_none), steps: C.guideOf(st).steps.map(g => ({ id: g.id, title: g.title, hint: g.hint, done: !!f['gd_' + g.id] })) }; };
  C.guideFlag = (st, k) => { st.world.flags[k] = 1; };
  C.guideSkip = st => { st.world.flags.guide_off = 1; };
  C.guideCheck = function (st) {
    const f = st.world.flags, out = []; if (!f.opening || f.guide_off || f.guide_done || f.guide_none) return out;
    const steps = C.guideOf(st).steps;
    steps.forEach(g => { if (f['gd_' + g.id] || !g.done(st)) return; f['gd_' + g.id] = 1;
      (g.lead || []).forEach(id => C.discoverRoute(st, st.world.location, id)); if (g.purse) st.inventory.gold += g.purse;
      if (g.met) S().markMet(st, g.met);
      out.push({ id: g.id, title: g.title, talk: typeof g.talk === 'function' ? g.talk(st) : g.talk, purse: g.purse || 0, jp: g.jp ? C.guideJP(st, g.jp) : 0, lead: g.lead || [] }); });
    if (steps.every(g => f['gd_' + g.id])) f.guide_done = 1;
    return out;
  };

  // ---- jobs: small quests for the starting country. A job is offered at a place, has steps (flags set by scenes and fights, or a visit), and is reported back at the giver. ----
  // Scenes and fights tied to a job are only open while it is active (choice.job / encounter.job); encounter.winFlag is set on a win. Rewards: gold, standing, and rumours (reveal) that put hidden places on the map.
  C.JOBS = {
    toll_road: { name: 'The Tithe Barn Road', giver: 'crown', at: 'rivermeet', after: null,
      offer: 'A Crown sergeant with a broken nose slaps a map on the table. "Deserters. Our own, once. They have taken the Tithe Barn and they\'re robbing the grain carts on the river road, and every cart they rob is bread somebody in Rivermeet doesn\'t eat."\n\n"Clear them out. The Crown doesn\'t forget a favour. It doesn\'t forget a failure either."',
      steps: [{ text: 'Drive the raiders out of the Tithe Barn', flag: 'job_toll_won' }], done: 'The carts roll again. The sergeant counts out your pay without looking up, then does look up. "Most sellswords take the money and ask what the job was for. You didn\'t ask. I\'ll remember that, for good or ill."',
      reward: { gold: 90, standing: { crown: 60 } } },
    barrow_whispers: { name: 'Lights in the Barrow', giver: 'crown', at: 'crown_keep', after: 'toll_road',
      offer: 'A grey steward in Crown Keep draws you into a window-seat and lowers his voice. Shepherds have seen lights at night in the King\'s Barrow, where the old king lies sealed.\n\n"Nobody is supposed to go in there. Nobody has a key." He pauses. "Go and look. Do not touch anything. Tell me what you see, and tell nobody else."',
      steps: [{ text: 'Visit the King\'s Barrow', visit: 'kings_barrow' }], done: 'The steward listens to every word and goes pale at the part about the door. "Resealed," he repeats. Then, very quietly, he tells you of a way down into the Barrow that the masons used. "The Crown would rather this stayed quiet. So would I. So, I think, would you."',
      reward: { gold: 60, standing: { crown: 40 }, reveal: ['kings_barrow_depths'] } },
    pennant_debt: { name: 'A Debt at Pennant Green', giver: 'syndicate', at: 'rivermeet', after: null,
      offer: 'A Syndicate factor in a good grey coat taps a ledger with one clean fingernail. "Ebb Thatcher, Pennant Green. Ninety-five gold for seed, overdue since the harvest failed. The Syndicate would like it settled."\n\n"How you settle it\'s your business," she says. "A settled account is a settled account. But I\'ll read what you did, and so will people above me."',
      steps: [{ text: 'Settle the farmer\'s debt at Pennant Green', flag: 'job_debt_settled' }], done: 'The factor reads your account of it and makes a small note beside your name. She does not say what the note is. She never will.',
      reward: { gold: 40, standing: { syndicate: 25 } } },
    cellar_ledger: { name: 'The Applecourt Cellars', giver: 'syndicate', at: 'rivermeet', after: 'pennant_debt',
      offer: 'The factor slides a stained slip across the table. "Smugglers have a cache in the cellars under Applecourt. One of our ledgers went down there with a clerk, and only the clerk came back, without it."\n\n"Go and see that the village is still standing," she says. "That\'s what I\'ll tell people I asked. What we care about is the ledger."',
      steps: [{ text: 'Visit Applecourt', visit: 'applecourt' }], done: 'The factor hears about the cellars and smiles in a way you do not like. "Then the ledger is still down there. Good." The way into the cellars is now on your map, if you want to go and fetch it.',
      reward: { gold: 70, standing: { syndicate: 40 }, reveal: ['applecourt_cellars'] } },
    sealed_letter: { name: 'A Sealed Letter', giver: 'synod', at: 'pennant_green', after: null,
      offer: 'The pilgrim from the roadside, her foot bound up now, presses a sealed letter into your hands. "For the Synod\'s clerks at Orchard Row. I\'m too lame to walk it in time, and it must be there in time."\n\n"Don\'t lose it," she says. Then, more quietly: "And don\'t be curious. Curiosity is how people end up in letters."',
      steps: [{ text: 'Take the letter to Orchard Row', flag: 'job_letter_done' }], done: 'The pilgrim weighs your face for a long moment when you tell her it is delivered, as if reading what you have not said. Then she thanks you, and means it.',
      reward: { gold: 50, standing: { synod: 20 } } },
    hedge_mage: { name: 'The Hedge-Mage', giver: 'synod', at: 'orchard_row', after: 'sealed_letter',
      offer: 'A clerk at Orchard Row asks for a quiet pair of hands. "A self-taught healer is lodging at Pale Vigil. Unlicensed. Unwatched. Half the village swears by her, which is half the problem."\n\n"Talk to her," he says. "See what she is. The chantry will hear what you tell it, and act on it. Choose your words."',
      steps: [{ text: 'Meet the healer at Pale Vigil', flag: 'job_mage_done' }], done: 'The clerk writes down exactly what you say, word for word, and reads it back to you. "Is that all of it?" You nod. What he does with it now is the Synod\'s business, and the Synod does not forget.',
      reward: { gold: 40, standing: { synod: 15 } } }
  };

  // General side quests: small jobs from ordinary folk. Giver 'general'. Step kinds: flag (set by a fight), visit, tavern (have a drink there after taking the job), clear (a dungeon is cleared).
  C.ENCOUNTERS.gq_poachers = { name: 'Poachers at Ploughman\'s Ford', map: 'hollow_fields', rec: 2, enemyFaction: 'outlaws', once: true, job: 'poachers', winFlag: 'job_poachers_won', enemies: [{ primary: 'scout', name: 'Poacher' }, { primary: 'squire', name: 'Poacher' }, { primary: 'rogue', name: 'Skinner' }], reward: { xp: 60, gold: 25 } };
  C.ENCOUNTERS.gq_smugglers = { name: 'Cask Hollow Smugglers', map: 'vane_smugglers', rec: 3, enemyFaction: 'bilge_rats', once: true, job: 'cask_trouble', winFlag: 'job_cask_won', enemies: [{ primary: 'rogue', name: 'Runner' }, { primary: 'warrior', name: 'Cask Guard' }, { primary: 'archer', name: 'Lookout' }], reward: { xp: 80, gold: 30 } };
  C.ENCOUNTERS.gq_brigands = { name: 'Brigands of Hobb\'s Reach', map: 'gallows_hill', rec: 3, enemyFaction: 'outlaws', once: true, job: 'gallows_brigands', winFlag: 'job_brigands_won', enemies: [{ primary: 'warrior', name: 'Brigand' }, { primary: 'scout', name: 'Brigand Archer' }, { primary: 'acolyte', name: 'Camp Healer' }], reward: { xp: 90, gold: 35 } };
  C.NODES.ploughmans_ford.encounter = 'gq_poachers'; C.NODES.cask_hollow.encounter = 'gq_smugglers'; C.NODES.hobbs_reach.encounter = 'gq_brigands';
  Object.assign(C.JOBS, {
    lost_flock: { name: 'The Lost Flock', giver: 'general', at: 'sheepfold', after: null, offer: 'A shepherd wrings her hat between her hands. "Eleven gone in the night, and the dog came home alone with its tail down. They always head for Hollow Fields when they get out. There\'s something else out there lately. Could you look?"',
      steps: [{ text: 'Look for the strays at Hollow Fields', visit: 'hollow_fields' }], done: 'The shepherd counts eleven sheep, twice, and one very smug dog. She pays you in coin and wool and will not take no for either.', reward: { gold: 25 } },
    mill_lamps: { name: 'Lamps for the Mill', giver: 'general', at: 'duskwater_mill', after: null, offer: 'The miller\'s lamp oil has run out, and the mill has to grind through the night or the village\'s flour spoils in the damp. "Harrow Farms has a chandler. Fetch me oil, and quick. I will pay for the oil and for your legs."',
      steps: [{ text: 'Fetch lamp oil from Harrow Farms', visit: 'harrow_farms' }], done: 'The mill burns bright all night and the stones never stop. In the morning the miller sends you off with a warm loaf and flour on both your shoulders where he clapped them.', reward: { gold: 30 } },
    miller_son: { name: 'The Miller\'s Son', giver: 'general', at: 'duskwater_mill', after: 'mill_lamps', offer: 'The miller\'s son has gone off with a pedlar\'s girl, and the miller pretends he only wants his cart back. "Try Ploughman\'s Ford. Then ask about at the tavern in Wheatvale. Somebody will know." He looks at the floor. "Just tell me he\'s safe."',
      steps: [{ text: 'Check Ploughman\'s Ford', visit: 'ploughmans_ford' }, { text: 'Ask around the tavern at Wheatvale', tavern: 'wheatvale' }], done: 'The boy is well, married at Wheatvale and not coming home. The miller is quiet for a long time. Then he sighs, pays you, and asks whether the girl seemed kind.', reward: { gold: 40, standing: { crown: 10 } } },
    poachers: { name: 'Poachers at the Ford', giver: 'general', at: 'wheatvale', after: null, offer: 'A farmer\'s wife points at a line of snares along the hedge. "The Lord\'s own hares. If he finds them gone, it is the village that pays the fine, not the poachers. And the Lord\'s own men are afraid to go near the camp at Ploughman\'s Ford."',
      steps: [{ text: 'Drive the poachers from Ploughman\'s Ford', flag: 'job_poachers_won' }], done: 'The snares are cut and the camp is empty. The farmer\'s wife gives you what she can spare and says the Lord will never know how close the village came to paying.', reward: { gold: 60, standing: { crown: 15 } } },
    peddlers_trail: { name: 'The Peddler\'s Trail', giver: 'general', at: 'crownwatch_inn', after: null, offer: 'The innkeeper says a pedlar skipped without paying and left a pack of strange tin trinkets behind as security. "Tobb, he calls himself. He drinks at Pilgrim\'s Well or Herald\'s Cross. Ask in the taverns. If you hear where he went, I want to know."',
      steps: [{ text: 'Ask after him at the tavern in Pilgrim\'s Well', tavern: 'pilgrims_well' }, { text: 'Ask after him at the tavern in Herald\'s Cross', tavern: 'heralds_cross' }], done: 'Tobb, it turns out, is good for the money and a long way down the road. The innkeeper pays you for the trouble.', reward: { gold: 25 } },
    fair_price: { name: 'A Fair Price', giver: 'general', at: 'stonebridge', after: null, offer: 'A grain merchant lowers his voice. "Somebody is shorting the weights. A pound in twenty, at Mercers\' Row or the Grain Exchange, maybe both. A pound in twenty is a family\'s winter. Look at the scales and tell me which."',
      steps: [{ text: 'Check the scales at Mercers Row', visit: 'mercers_row' }, { text: 'Check the scales at the Grain Exchange', visit: 'grain_exchange' }], done: 'He thanks you for the report and does not say what he will do with it. In the River Cities, knowing is worth more than telling.', reward: { gold: 40, standing: { syndicate: 10 } } },
    barge_cargo: { name: 'Barge Cargo', giver: 'general', at: 'barge_landing', after: null, offer: 'A bargemaster scratches her head with the end of a pencil. A whole load of seed-grain went missing between the Gilded Ferry and Silt Wharf, and the farmers need it in the ground this month. "Walk the route and ask. Somebody saw something. Somebody always does."',
      steps: [{ text: 'Walk to Gilded Ferry', visit: 'gilded_ferry' }, { text: 'Walk on to Silt Wharf', visit: 'silt_wharf' }], done: 'The grain was never stolen. It was misdelivered to the wrong wharf by a clerk who could not read his own hand. She pays you, and then swears at the clerk for a long and educational time.', reward: { gold: 45, standing: { syndicate: 10 } } },
    cask_trouble: { name: 'Trouble at Cask Hollow', giver: 'general', at: 'weighhouse', after: null, offer: 'The weighhouse keeper jerks his thumb at the south road. "Somebody has taken the old brewery at Cask Hollow. Carts in at night, nothing out by day. I don\'t think they\'re brewing, and I don\'t think they\'re paying duty either."',
      steps: [{ text: 'Break up the smugglers at Cask Hollow', flag: 'job_cask_won' }], done: 'The keeper counts the cask-stamps you brought back and nods very slowly.', reward: { gold: 70, standing: { syndicate: 15 } } },
    toll_rats: { name: 'Rats in the Toll Cellars', giver: 'general', at: 'tollhouse_quay', after: null, offer: 'The quay-warden has had enough of the Old Toll Cellars. "Something big is nesting down there. The fishermen hear it at night, under the boards, and two of them have stopped coming to work. Clear the place and I\'ll make it worth your while."',
      steps: [{ text: 'Clear the Old Toll Cellars', clear: 'old_toll_cellars' }], done: 'The quay goes quiet at night. The warden digs a small purse and a charm out of a drawer.', reward: { gold: 130, items: { healer_locket: 1 }, standing: { syndicate: 15 } } },
    marches_scout: { name: 'Watching the Marches', giver: 'general', at: 'wayfarers_rest', after: null, offer: 'An innkeeper with a veteran\'s limp wants word from the border posts. "Greywatch, and the Marchwarden\'s Post. I want to know who\'s on the walls, and how many. Something is building past the border, and the Crown isn\'t telling us anything."',
      steps: [{ text: 'Visit Greywatch Post', visit: 'greywatch_post' }, { text: 'Visit Marchwardens\' Post', visit: 'marchwardens_post' }], done: 'He listens, draws a little map in spilled ale, and nods. "That\'s about what I feared."', reward: { gold: 40, standing: { crown: 10 } } },
    gallows_gossip: { name: 'Gallows Hill Gossip', giver: 'general', at: 'ragged_fence', after: null, offer: 'A hedge-priest sits on the fence rail and mutters to nobody in particular. "There\'s a camp on Gallows Hill and nobody will say whose. Ask around at the tavern in Wayfarer\'s Rest, then go and look. Don\'t go up there first. Nobody comes down who goes up there first."',
      steps: [{ text: 'Ask around the tavern at Wayfarer\'s Rest', tavern: 'wayfarers_rest' }, { text: 'Look at Gallows Hill', visit: 'gallows_hill' }], done: 'He nods and mutters something that might be a blessing, or a plan.', reward: { gold: 30 } },
    gallows_brigands: { name: 'The Brigands of Hobb\'s Reach', giver: 'general', at: 'ragged_fence', after: 'gallows_gossip', offer: 'The hedge-priest finally speaks plainly. "Brigands, a whole band of them, and they have taken the old road at Hobb\'s Reach. They charge my congregation to walk to their own fields. I\'d like the road back, and I\'d like them to stop."',
      steps: [{ text: 'Break the brigand camp at Hobb\'s Reach', flag: 'job_brigands_won' }], done: 'The fence-rail congregation cheers. The priest hands over what the road-tolls earned.', reward: { gold: 75, standing: { crown: 15 } } },
    cairn_offerings: { name: 'Cairn Offerings', giver: 'general', at: 'pilgrims_well', after: null, offer: 'A well-keeper presses a bundle of ribbons into your hands, each one tied by a different family. "Prayers for the ones who aren\'t coming home. Half to Oath Cairn, half to Whitestone Abbey, before the first frost. My knees won\'t make it this year."',
      steps: [{ text: 'Leave the ribbons at Oath Cairn', visit: 'oath_cairn' }, { text: 'Leave the rest at Whitestone Abbey', visit: 'whitestone_abbey' }], done: 'The well-keeper cries a little and gives you what he saved.', reward: { gold: 35, standing: { synod: 10 } } },
    beacon_watch: { name: 'The Beacon Watch', giver: 'general', at: 'aldermere_hold', after: null, offer: 'A steward of Aldermere frowns at his ledgers. "The signal tower and Beacon Hill have both gone quiet, and Lord Osric has not told me why. I would like someone to go and look, and tell me nothing is wrong."',
      steps: [{ text: 'Visit the signal tower', visit: 'signal_tower' }, { text: 'Visit Beacon Hill', visit: 'beacon_hill' }], done: 'Nothing is wrong. Both towers are manned, by Osric\'s own men, under orders to light nothing for anyone but him. The steward thinks this is the most worrying thing he has heard all month.', reward: { gold: 45, standing: { crown: 10 } } }
  });
  C.jobsOf = st => st.world.jobs || (st.world.jobs = {});
  C.jobActive = (st, id) => { const j = C.jobsOf(st)[id]; return !!(j && j.state === 'active'); };
  C.jobDone = (st, id) => { const j = C.jobsOf(st)[id]; return !!(j && j.state === 'done'); };
  C.jobStepDone = (st, job, step, i) => step.flag ? !!st.world.flags[step.flag] : step.tavern ? !!(C.jobsOf(st)[job] && ((st.world.tavern || {})[step.tavern] >= C.jobsOf(st)[job].day)) : step.clear ? (() => { try { return !!C.dungeonStatus(st, step.clear).cleared; } catch (e) { return false; } })() : !!(C.jobsOf(st)[job] && (C.jobsOf(st)[job].seen || {})['s' + i]);
  C.jobReady = (st, id) => C.jobActive(st, id) && C.JOBS[id].steps.every((s, i) => C.jobStepDone(st, id, s, i));
  C.jobOffers = (st, at) => Object.entries(C.JOBS).filter(([id, j]) => j.at === at && !C.jobsOf(st)[id] && (!j.after || C.jobDone(st, j.after)) && !(C.jobHidden && C.jobHidden(st, id))).map(([id, j]) => Object.assign({ id }, j));
  C.jobReports = (st, at) => Object.entries(C.JOBS).filter(([id, j]) => j.at === at && C.jobReady(st, id)).map(([id, j]) => Object.assign({ id }, j));
  C.jobList = st => Object.entries(C.JOBS).filter(([id]) => C.jobsOf(st)[id]).map(([id, j]) => ({ id, name: j.name, giver: j.giver, at: j.at, state: C.jobsOf(st)[id].state, ready: C.jobReady(st, id), steps: j.steps.map((x, i) => ({ text: x.text, done: C.jobStepDone(st, id, x, i) })) }));
  C.acceptJob = function (st, id) {
    const j = C.JOBS[id]; if (!j || C.jobsOf(st)[id]) return { ok: false, reason: 'Not available' };
    if (st.world.location !== j.at) return { ok: false, reason: 'You are not there' };
    if (j.after && !C.jobDone(st, j.after)) return { ok: false, reason: 'Not yet' };
    C.jobsOf(st)[id] = { state: 'active', day: st.world.day, seen: {} };
    return { ok: true };
  };
  // After arriving: tick off 'visit' steps. Returns the names of steps just finished.
  C.jobCheck = function (st) {
    const out = [];
    Object.entries(C.JOBS).forEach(([id, j]) => { if (!C.jobActive(st, id)) return; const js = C.jobsOf(st)[id]; js.seen = js.seen || {};
      j.steps.forEach((x, i) => { if (x.visit && !js.seen['s' + i] && st.world.location === x.visit) { js.seen['s' + i] = 1; out.push({ job: j.name, step: x.text }); } }); });
    return out;
  };
  C.reportJob = function (st, id) {
    const j = C.JOBS[id]; if (!j || !C.jobReady(st, id)) return { ok: false, reason: 'Not finished' };
    if (st.world.location !== j.at) return { ok: false, reason: 'Report to them in person' };
    const R = j.reward || {}, changes = []; C.jobsOf(st)[id].state = 'done'; C.jobsOf(st)[id].doneDay = st.world.day;
    if (R.gold) st.inventory.gold += R.gold;
    for (const [k, n] of Object.entries(R.items || {})) st.inventory.items[k] = (st.inventory.items[k] || 0) + n;
    C.queueLetter(st, id); C.lore(st, 'job_done:' + id);
    for (const [f, d] of Object.entries(R.standing || {})) changes.push(...S().changeStanding(st, f, d, { reason: 'Job: ' + j.name.slice(0, 18) }));
    const found = []; (R.reveal || []).forEach(d => { const r = C.reveal(st, d); if (r && r.ok) found.push(C.NODES[d].name); });
    return { ok: true, gold: R.gold || 0, items: R.items || null, changes, found, text: j.done };
  };

  // ---- taverns: rumours, overheard talk, hints and small choices ----
  // A tavern stands in every town, village, market and capital. One visit a day per tavern, for a few coins. Scenes are seeded by place, day and visit count, so reloading does not reroll them.
  // Kinds: rumour (reveals a hidden place nearby, or points at a job), overheard (faction squabbles that follow the relations as they shift, and gossip about what you did), hint (dungeon levels, rules of the road) and choice (take a side, buy a round).
  C.TAVERN = { cost: 3, types: ['town', 'village', 'market', 'capital'], weights: { rumour: 30, overheard: 40, hint: 16, whisper: 9, choice: 14 } };
  C.TV_PEOPLE = {
    any: ['a drover with mud to the knee', 'a ferrywoman nursing one cup', 'a one-eyed carter', 'two off-duty guards', 'a tinker counting coins', 'a widow with a ledger', 'a young priest at the corner table', 'a poet who is not sober', 'a cooper wiping his hands', 'a sellsword past her prime'],
    crownlands: ['a tithe clerk', 'a retired halberdier', 'a steward on his day off'], free_marches: ['a woodcutter', 'a trapper with a pelt over one shoulder', 'a bargeman'],
    river_cities: ['a lock-keeper', 'a dockhand', 'a chandler with rope burns'], voldun: ['a gaunt miller', 'a pilgrim with ink on her fingers', 'a gravedigger'],
    elven_realms: ['a leaf-cloaked scout', 'a herbalist', 'a long-limbed archer who does not drink'], dwarven_holds: ['a soot-faced miner', 'a stonemason', 'a bearded clerk with a chisel'],
    iceflow: ['a whaler', 'a fur-trader', 'a ferryman who has seen the ice break'], orc_lands: ['a scarred drover', 'a quarry boss', 'a clan courier'], goblin_fens: ['a reed-cutter', 'a mud-spattered runner', 'a toothy barkeep']
  };
  C.TV_TALK = { // pride: what its friends say; sore: what its critics say
    crown: ['The Crown keeps the roads open and the toll barns full.', 'The Crown takes the grain twice, once as tithe and once as a "loan".', 'The Crown sends a sergeant when you are robbed. Eventually.', 'Twelve years without a king and the roads still work. Say what you like about the lords.'],
    syndicate: ['The Syndicate paid for the new bridge when the Crown could not.', 'The Syndicate lends you a coin and owns your well.', 'A Syndicate receipt is the only promise in this realm anybody keeps.', 'They never lie. They just write the truth very small.'],
    synod: ['The Synod fed half this town through the bad winter.', 'The Synod writes down what you confess and never forgets it.', 'The wards on the well are Synod work. Nobody has drowned in it since.', 'My cousin went to Vol\'Dun to be registered. That was four years ago.'],
    ivory: ['The Spire\'s mages mended our well-water in a night.', 'The Spire answers a question with a longer question.'],
    canopy: ['The Wardens keep the old trees standing.', 'The Wardens call an axe handle a crime.'],
    matriarchy: ['The Matriarchy has never lost a debt owed to it.', 'Nobody has seen a Matriarchy envoy smile or leave a debt unpaid.'],
    cabal: ['The Cabal knows what the Matriarchy would rather it did not.', 'The Cabal pays in secrets, and secrets do not buy bread.'],
    envoys: ['The Envoys trade fair, even with those who spat at them.', 'The Envoys come up from the dark with new prices every spring.'],
    ironbound: ['Ironbound oaths are cut in stone and kept.', 'An Ironbound clansman holds a grudge longer than a mountain holds snow.'],
    anvil: ['The Anvil guild made the tools that built this town.', 'The Anvil would mine a grave if the ore ran true.'],
    blood_iron: ['The Legion\'s champions earned every scar.', 'The Legion counts a village as a supply depot.'],
    ash_speakers: ['The Ash-Speakers remember what the Legion burned.', 'The Ash-Speakers talk to cinders and call it counsel.'],
    bilge_rats: ['The Cartel gets cargo through where the Crown\'s seals cannot.', 'The Cartel\'s tunnels keep opening under people\'s cellars.'],
    mire_born: ['The Mire-Born know every drowned path in the fens.', 'The Mire-Born took the old causeway and call it a tax.'],
    seraphic: ['The Seraphic Host stood on the wall the night the sky broke.', 'The Host judges before it listens.'],
    dawn: ['The Choir sings the wounded back to health.', 'The Choir\'s hymns stop at a sinner\'s door.'],
    vigilant: ['The Vigilant never sleep on a watch.', 'The Vigilant watch everything, you included.'],
    cinder: ['The Cinder-Crown pays its soldiers in iron and truth.', 'The Cinder-Crown\'s truth comes with a brand.'],
    whisper: ['The Whisper-Pact always keeps the letter of a bargain.', 'The Whisper-Pact keeps the letter and takes the rest.'],
    reavers: ['The Reavers laugh at walls.', 'The Reavers laugh at the walls and then at what is behind them.'],
    broken_banner: ['The Broken Banner still fights for the soldiers the Crown forgot.', 'The Broken Banner robs a cart and calls it a levy.', 'When the raiders came, it was the Banner rode in. Not the Crown.'],
    hearthwatch: ['The Hearthwatch lets a hunted man sleep.', 'The Hearthwatch asks nothing, and that is what worries me.', 'Mother Agathe has buried more people than the plague. Some of them twice, they say.'],
    outlaws: ['The roadmen out in the wild take no side but their own.', 'A raider is a raider whatever flag he once flew.']
  };
  C.TV_PAIRS = { // hand-written squabbles for the old rivalries (key: a|b, either order)
    'crown|syndicate': [[['The Crown built these roads.', 'And the Syndicate keeps the carts on them. Who pays for that?'], ['Everyone pays the Crown.', 'Everyone pays the Syndicate too, and gets a receipt.'], ['Then why do both of them fill my cellar with sealed crates?', null]],
      [['They say the Syndicate bought the old tollhouse.', 'The Crown sold it to them.'], ['The Crown sold what it should have kept.', 'The Crown sold what it could not afford to keep. There is a difference.']]],
    'synod|syndicate': [[['The Synod fed this town when the Syndicate raised the price of flour.', 'The Synod fed it on borrowed flour. Guess whose.'], ['Charity with a ledger behind it is still charity.', 'Then the chantry bell is a debt-bell.']],
      [['A Syndicate factor was in the chantry again.', 'Paying for a roof, I heard.'], ['A roof with his name carved on it.', 'Better his name than a hole.']]],
    'ironbound|anvil': [[['An Ironbound hold never sold a mountain.', 'An Ironbound hold never built a road either.'], ['The Anvil digs where the clans bury their dead.', 'Then the clans should bury them somewhere less rich.']]],
    'blood_iron|ash_speakers': [[['The Legion wins, and the ashes follow.', 'The ashes remember, and the Legion forgets.'], ['Say that outside.', 'I will. Out loud. Where the cinders can hear.']]],
    'bilge_rats|mire_born': [[['The Cartel dug under the old causeway.', 'The causeway was ours before it was anybody\'s.'], ['Ours, theirs. The tunnel pays whoever holds the lamp.', 'Then hold your lamp somewhere the water cannot reach.']]],
    'canopy|crown': [[['The Crown wants timber for ships.', 'The Wardens want the Crown\'s axemen out of the wood.'], ['A tree is a tree.', 'Not to the ones who planted it.']]]
  };
  C.TV_GOSSIP = [ // talk about you; each is told once
    { id: 'g_fight', if: st => !!st.world.flags.g_collectors, lines: ['Somebody put the debt-collectors in the ditch out at the Golden Reach.', 'A hero or a thief, depending who you ask. Three in the party, I heard.'] },
    { id: 'toll', if: st => C.jobDone(st, 'toll_road'), lines: ['The Tithe Barn road is open again. The sergeants are telling it like they did it.', 'It was a stranger with a small party. The sergeants would rather you forgot.'] },
    { id: 'debt', if: st => C.jobDone(st, 'pennant_debt'), lines: ['The Pennant Green farmer paid up in the end.', 'Nobody asked how. That is how the Syndicate likes it.'] },
    { id: 'letter', if: st => C.jobDone(st, 'sealed_letter'), lines: ['The clerks at Orchard Row swear the pilgrim\'s seal was never broken.', 'Funny. They swear it a little too hard.'] },
    { id: 'barrow', if: st => C.jobDone(st, 'barrow_whispers'), lines: ['They say the steward at Crown Keep has gone grey since he sent a stranger to the Barrow.', 'Lights in a tomb. I would go grey too.'] },
    { id: 'cellar', if: st => C.jobDone(st, 'cellar_ledger'), lines: ['The Syndicate\'s factor is smiling again, and it is not the nice kind.', 'Folk have stopped walking past Applecourt after dark.'] },
    { id: 'mage', if: st => C.jobDone(st, 'hedge_mage'), lines: ['The hedge-mage left Pale Vigil in a hurry.', 'The chantry clerks are not saying why. The chantry clerks are always saying why.'] },
    { id: 'hostile', if: st => Object.keys(window.GAME_DATA.factions).some(f => f !== 'outlaws' && S().standingTier(st, f).id === 'hostile' && S().isMet(st, f)), lines: st => ['There are notices up in the next town. Somebody matching a party like yours.', 'Said nothing, did I? Not yet.'] },
    { id: 'sworn', if: st => !!S().sworn(st), lines: st => ['Is that ' + C.tvName(S().sworn(st)) + ' colors on that one?', 'It is. Mind your tongue about them tonight.'] },
    { id: 'dungeon', if: st => Object.keys(C.DUNGEONS).some(d => { try { return C.dungeonStatus(st, d).cleared; } catch (e) { return false; } }), lines: ['They say somebody walked out of the dark under the hills and came back with their pockets full.', 'And their party in one piece. That is the strange part.'] }
  ];
  C.TV_HINTS = [
    'Whoever holds the high ground shoots farther. Put your archers on the hill and let them come up to you.',
    'A Rogue can climb two steps where others climb one. There is not a cliff in the world that stops a good one.',
    'Shopkeepers charge you more the less they like you, and stop talking to you at all if it gets bad enough.',
    'If a faction puts a price on your head, the Syndicate will take coin to look away, and the Hearthwatch will take penance.',
    'Some places, trouble finds you. The word is on the map. Walk in and out a few times and you will see.',
    'Rest at a Hearthwatch sanctuary and old trails go cold. They ask nothing in return.',
    'The deeper floors of a dungeon pay more, but if you lose, you start over from the top. Know when to leave.',
    'Do not go down a hole that has eaten better folk than you. It will still be there when you are ready for it.'
  ];
  C.tvName = f => { const F = window.GAME_DATA.factions[f], n = F ? F.name : f; return /^the /i.test(n) ? n : 'the ' + n; };
  const tvRng = seed => { let a = 7; for (const c of seed) a = (Math.imul(a, 31) + c.charCodeAt(0)) | 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  // Each game's own luck (user, 2026-12-29): a number kept in the save goes into every tavern draw, so two new games don't hear the same things in the same order.
  C.tavernLuck = st => (st.world.tvSalt || (st.world.tvSalt = 1 + Math.floor(Math.random() * 1e9))) + '|';
  const tvPick = (r, a) => a[Math.floor(r() * a.length)];
  C.hasTavern = id => !!(C.NODES[id] && C.TAVERN.types.includes(C.NODES[id].type));
  C.tavernState = function (st, id, sv) {
    if (!C.hasTavern(id)) return null;
    sv = sv || C.nodeServices(st, id); if (!sv || !sv.open || sv.besieged) return null;
    const w = st.world.tavern || {};
    return { cost: C.calendar(st.world.day).festival ? 0 : C.TAVERN.cost, doneToday: w[id] === st.world.day };
  };
  // hops from here to each place (hidden places included), for "nearby" rumours
  function tvDist(from) { const d = { [from]: 0 }, q = [from]; while (q.length) { const x = q.shift(); Object.keys((C.NODES[x] || { links: {} }).links).forEach(y => { if (d[y] === undefined) { d[y] = d[x] + 1; q.push(y); } }); } return d; }
  function tvJobGated() { const s = new Set(); Object.values(C.JOBS).forEach(j => ((j.reward || {}).reveal || []).forEach(d => s.add(d))); return s; }
  // High-level dungeons (reveal.rumor) are heard of early, as something to build towards (user, 2026-12-29): in any tavern, however far off, once they are
  // no more than RUMOR_AHEAD levels above the party. Each cup has a chance (RUMOR_ODDS) to bring one up, like the hunts. The talk names the place and the land
  // they lie by, and puts the place on the map too.
  const farTold = k => !!((C.DUNGEONS[k] || {}).reveal || {}).rumor, the = n => n.replace(/^(The )?(?!Vol)/, 'the ');
  C.RUMOR_AHEAD = 15; C.RUMOR_ODDS = 0.1;
  // How hard a dungeon is, as folk say it: by how far it lies above the party, never as a number (user, 2026-12-29: "level 15 work" is not immersive).
  C.dangerWords = (st, rec) => { const up = rec - partyLevel(st);
    return up >= 10 ? 'Better than you went down there. We drank to the lot of \'em after.' : up >= 5 ? 'You\'d want a few more scars on you before you try it.' : up >= 2 ? 'It\'s hard going, but I\'ve seen worse than you walk back out.'
      : up >= -3 ? 'Your sort\'d manage it, I reckon.' : 'It\'d hardly trouble the likes of you.'; };
  C.dungeonRumour = function (st, id, r) {
    const open = Object.keys(C.DUNGEONS).filter(k => farTold(k) && !st.world.flags['reveal_' + k] && C.DUNGEONS[k].rec - partyLevel(st) <= C.RUMOR_AHEAD);
    if (!open.length || r() >= C.RUMOR_ODDS) return null;
    const t = tvPick(r, open), d = C.DUNGEONS[t], n = C.NODES[t], by = C.NODES[d.parent]; C.reveal(st, t); C.discover(st, d.parent);
    return { kind: 'rumour', title: 'A rumour', lines: [{ who: tvPick(r, (C.TV_PEOPLE[C.areaOf(id)] || []).concat(C.TV_PEOPLE.any)), text: n.name + ', by ' + by.name.replace(/^The /, 'the ') + ', in ' + the(C.landName(C.areaOf(d.parent))) + '. ' + n.desc + ' ' + C.dangerWords(st, d.rec) }],
      found: [n.name], narr: n.name + ' is now on your map.' };
  };
  function tvRumour(st, id, r) {
    const dist = tvDist(id), gated = tvJobGated(), out = [];
    const hid = Object.keys(C.NODES).filter(k => C.NODES[k].hidden && !st.world.flags['reveal_' + k] && !gated.has(k) && !farTold(k) && !(C.rumourSkip && C.rumourSkip(st, k)) && dist[k] !== undefined && dist[k] <= 3);
    const told = st.world.tvSeen || (st.world.tvSeen = {}), jobs = Object.entries(C.JOBS).filter(([k, j]) => !told['job_' + k] && !C.jobsOf(st)[k] && j.at !== id && C.isDiscovered(st, j.at) && (!j.after || C.jobDone(st, j.after)) && !(C.jobHidden && C.jobHidden(st, k)));
    const opts = []; if (hid.length) opts.push('place'); if (jobs.length) opts.push('job'); if (!opts.length) return null;
    const who = tvPick(r, (C.TV_PEOPLE[C.areaOf(id)] || []).concat(C.TV_PEOPLE.any)), kind = tvPick(r, opts);
    if (kind === 'job') { const [k, j] = tvPick(r, jobs); told['job_' + k] = 1; return { kind: 'rumour', title: 'A rumour', lines: [{ who, text: j.giver === 'general' ? 'I hear folk at ' + C.NODES[j.at].name + ' need a hand with something. Honest work, modest pay.' : 'I hear ' + C.tvName(j.giver) + ' have work going at ' + C.NODES[j.at].name + '. Quiet work, the paying kind.' }], found: [] }; }
    const t = tvPick(r, hid), n = C.NODES[t]; C.reveal(st, t);
    const d = C.DUNGEONS[t], text = d ? n.name + '. ' + n.desc + ' ' + C.dangerWords(st, d.rec) : 'Have you heard of ' + n.name + '? ' + n.desc;
    return { kind: 'rumour', title: 'A rumour', lines: [{ who, text }], found: [n.name], narr: n.name + ' is now on your map.' };
  }
  function tvPool(st, id) { // factions the talk can name: the local owner, those you have met, and owners of nearby places
    const s = new Set(), o = C.ownerOf(st, id) || C.NODES[id].faction; if (o && window.GAME_DATA.factions[o]) s.add(o);
    Object.keys(window.GAME_DATA.factions).forEach(f => { if (S().isMet(st, f)) s.add(f); }); const dist = tvDist(id);
    Object.keys(C.NODES).forEach(k => { if (dist[k] !== undefined && dist[k] <= 2) { const f = C.ownerOf(st, k) || C.NODES[k].faction; if (f && window.GAME_DATA.factions[f]) s.add(f); } });
    if (['crown', 'syndicate', 'synod'].includes(o)) ['crown', 'syndicate', 'synod'].forEach(f => s.add(f)); // the starting country always has its three powers in the room
    ['outlaws', 'hearthwatch'].forEach(f => s.delete(f)); return [...s].filter(f => C.TV_TALK[f]);
  }
  function tvSquabble(st, id, r) {
    const pool = tvPool(st, id), pairs = [], own = C.ownerOf(st, id);
    for (let i = 0; i < pool.length; i++) for (let j = i + 1; j < pool.length; j++) { const a = pool[i], b = pool[j], rel = (S().getRelation(st, a, b) + S().getRelation(st, b, a)) / 2; if (rel <= -0.25) pairs.push({ a, b, rel, w: (-rel * 10 + (C.TV_PAIRS[a + '|' + b] || C.TV_PAIRS[b + '|' + a] ? 6 : 0) + [a, b].reduce((t, f) => t + (f === own ? 6 : 0) + (S().isMet(st, f) ? 4 : 0), 0)) / (1 + ((st.world.tvSeen || {})['p_' + a + '|' + b] || 0) * 1.5) }); }
    if (!pairs.length) return null;
    let tot = pairs.reduce((s, p) => s + p.w, 0), x = r() * tot, p = pairs[0]; for (const q of pairs) { x -= q.w; if (x <= 0) { p = q; break; } }
    const reg = C.areaOf(id), pe = C.TV_PEOPLE[reg] || [], s1 = tvPick(r, pe.concat(C.TV_PEOPLE.any)); let s2 = tvPick(r, C.TV_PEOPLE.any); if (s2 === s1) s2 = 'a stranger at the bar';
    const sn = st.world.tvSeen || (st.world.tvSeen = {}); sn['p_' + p.a + '|' + p.b] = (sn['p_' + p.a + '|' + p.b] || 0) + 1;
    const hv = C.TV_PAIRS[p.a + '|' + p.b] || C.TV_PAIRS[p.b + '|' + p.a], cnt = sn['p_' + p.a + '|' + p.b], hand = hv && cnt <= hv.length ? hv[cnt - 1] : null, lines = [];
    if (hand) { hand.forEach(ex => ex.forEach(t => { if (t) lines.push({ who: lines.length % 2 ? s2 : s1, text: t }); })); }
    else { const A = C.TV_TALK[p.a], B = C.TV_TALK[p.b], shape = Math.floor(r() * 3);
      if (shape === 0) lines.push({ who: s1, text: A[0] }, { who: s2, text: A[1] }, { who: s1, text: tvPick(r, ['Say that again.', 'Watch your mouth.', 'Not in here, friend.']) });
      else if (shape === 1) lines.push({ who: s2, text: B[0] }, { who: s1, text: B[1] }, { who: s2, text: tvPick(r, ['You would say that.', 'Ask anyone.', 'Drink your drink.']) });
      else lines.push({ who: s1, text: A[0] }, { who: s2, text: A[1] }, { who: s1, text: B[1] }, { who: s2, text: B[0] }); }
    let narr = tvPick(r, ['The barkeep sets a jug between them and the heat goes out of it, for now.', 'Somebody starts a song to drown them out. It nearly works.', 'They are still at it when you finish your cup.']);
    const base = (window.GAME_DATA.factions[p.a].relations || {})[p.b] || 0, now = S().getRelation(st, p.a, p.b);
    if (now - base >= 0.15) narr = 'It was not always this friendly between them. Folk say it has been thawing.'; else if (base - now >= 0.15) narr = 'It was not always this bitter between them. It is now.';
    return { kind: 'overheard', title: 'Overheard', lines, narr, pair: [p.a, p.b] };
  }
  function tvGossip(st, r) {
    const seen = st.world.tvSeen || (st.world.tvSeen = {}), ok = C.TV_GOSSIP.filter(g => !seen[g.id] && g.if(st)); if (!ok.length) return null;
    const g = tvPick(r, ok), ls = typeof g.lines === 'function' ? g.lines(st) : g.lines; seen[g.id] = 1;
    return { kind: 'overheard', title: 'Overheard', lines: ls.map((t, i) => ({ who: i ? 'the other' : 'a patron', text: t })), narr: 'They stop when they notice you looking.' };
  }
  function tvHint(st, id, r) {
    const ds = Object.keys(C.DUNGEONS).filter(d => C.isDiscovered(st, d) && !(() => { try { return C.dungeonStatus(st, d).cleared; } catch (e) { return false; } })());
    const who = tvPick(r, (C.TV_PEOPLE[C.areaOf(id)] || []).concat(C.TV_PEOPLE.any));
    if (ds.length && r() < 0.5) { const d = C.DUNGEONS[tvPick(r, ds)]; return { kind: 'hint', title: 'A word of advice', lines: [{ who, text: d.name + '? ' + C.dangerWords(st, d.rec) + ' ' + (d.why || '') }] }; }
    const sn = st.world.tvSeen || (st.world.tvSeen = {}); let fresh = C.TV_HINTS.filter((h, i) => !sn['h' + i]); if (!fresh.length) { C.TV_HINTS.forEach((h, i) => delete sn['h' + i]); fresh = C.TV_HINTS; } const h = tvPick(r, fresh); sn['h' + C.TV_HINTS.indexOf(h)] = 1;
    return { kind: 'hint', title: 'A word of advice', lines: [{ who, text: h }] };
  }
  function tvChoice(st, id, r, sq) {
    const owner = C.ownerOf(st, id), kinds = ['round', 'news']; if (sq && sq.pair) kinds.push('side', 'side');
    const k = tvPick(r, kinds);
    if (k === 'side') { const [a, b] = sq.pair, A = C.tvName(a), B = C.tvName(b); return { id: 'side', text: 'The argument turns to you. "Well? Whose side are you on?"', options: [
      { id: 'a', label: 'Back ' + A, hint: A.charAt(0).toUpperCase() + A.slice(1) + ' will remember it. So will ' + B + '.', standing: { [a]: 15, [b]: -10 }, relations: [[a, b, -0.05, true]] }, { id: 'b', label: 'Back ' + B, hint: B.charAt(0).toUpperCase() + B.slice(1) + ' will remember it. So will ' + A + '.', standing: { [b]: 15, [a]: -10 }, relations: [[a, b, -0.05, true]] },
      { id: 'calm', label: 'Buy them both a drink (15 gold)', hint: 'Nobody wins. Everybody is a little grateful.', gold: -15, standing: { [a]: 5, [b]: 5 }, relations: [[a, b, 0.05, true]] }, { id: 'out', label: 'Stay out of it' }] }; }
    if (k === 'news') return { id: 'news', text: 'The keeper wipes a cup and watches you. "I hear more than I say. Fifteen gold says more."', options: [{ id: 'pay', label: 'Pay for news (15 gold)', hint: 'Fifteen gold for something worth hearing.', gold: -15, rumour: true }, { id: 'no', label: 'No, thanks' }] };
    return { id: 'round', text: 'A song starts up. The table looks hopefully at your purse.', options: [{ id: 'buy', label: 'Buy a round (20 gold)', hint: 'A warm table and loose tongues. The place remembers a generous stranger.', gold: -20, standing: owner && C.TV_TALK[owner] ? { [owner]: 10 } : {}, rumour: true }, { id: 'no', label: 'Hum along and keep your coin' }] };
  }
  C.tavernVisit = function (st, id) {
    if (st.world.location !== id) return { ok: false, reason: 'You are not there' };
    const ts = C.tavernState(st, id); if (!ts) return { ok: false, reason: 'No tavern open here' };
    if (ts.doneToday) return { ok: false, reason: 'You have had your fill here today' };
    if (st.inventory.gold < ts.cost) return { ok: false, reason: 'You cannot afford a cup (' + ts.cost + ' gold)' };
    st.world.tavern = st.world.tavern || {}; st.world.tvCount = (st.world.tvCount || 0) + 1; st.world.tavern[id] = st.world.day; st.inventory.gold -= ts.cost;
    const r = tvRng(C.tavernLuck(st) + id + '|' + st.world.day + '|' + st.world.tvCount), recent = st.world.tvRecent || (st.world.tvRecent = []), W = C.TAVERN.weights;
    const kinds = Object.keys(W).filter(k => k !== 'choice'); let sc = null, sq = null;
    const first = st.world.tvCount === 1; const order = []; const bag = kinds.slice(); // weighted draw without the kind used last time
    while (bag.length) { const tot = bag.reduce((s, k) => s + W[k] * (k === recent[recent.length - 1] ? .3 : 1), 0); let x = r() * tot, ch = bag[0]; for (const k of bag) { x -= W[k] * (k === recent[recent.length - 1] ? .3 : 1); if (x <= 0) { ch = k; break; } } order.push(ch); bag.splice(bag.indexOf(ch), 1); }
    if (first) order.unshift('rumour');
    if (C.huntRumour) sc = C.huntRumour(st, tvRng('hunt|' + C.tavernLuck(st) + id + '|' + st.world.day + '|' + st.world.tvCount));   // now and then a new hunt is the talk of the house (data/hunts.js)
    if (!sc) sc = C.dungeonRumour(st, id, tvRng('deep|' + C.tavernLuck(st) + id + '|' + st.world.day + '|' + st.world.tvCount));   // or a great dungeon, far off
    for (const k of sc ? [] : order) {
      if (k === 'rumour') sc = tvRumour(st, id, r); else if (k === 'whisper') sc = tvWhisper(st, id, r); else if (k === 'overheard') { sc = (r() < 0.4 ? tvGossip(st, r) : null) || tvSquabble(st, id, r) || tvGossip(st, r); } else sc = tvHint(st, id, r);
      if (sc) break;
    }
    if (!sc) sc = tvHint(st, id, r);
    if (sc.pair) { sq = sc; const pr = sc.pair.slice().sort().join('|'); C.lore(st, 'squab:' + pr); sc.pair.forEach(f => { C.learn(st, 'tv_' + f + '_p', 'Overheard in a tavern'); C.learn(st, 'tv_' + f + '_s', 'Overheard in a tavern'); }); }
    recent.push(sc.kind); if (recent.length > 4) recent.shift();
    st.world.tvPending = null;
    if (r() * 100 < W.choice && sc.kind !== 'rumour') { const ch = tvChoice(st, id, r, sq); sc.choice = { id: ch.id, text: ch.text, options: ch.options.map(o => ({ id: o.id, label: o.label, hint: o.hint || null })) }; st.world.tvPending = { id: ch.id, options: ch.options, at: id }; }
    return { ok: true, scene: sc, cost: ts.cost };
  };
  C.tavernChoose = function (st, optId) {
    const p = st.world.tvPending; if (!p) return { ok: false, reason: 'Nothing to decide' };
    const o = p.options.find(x => x.id === optId); if (!o) return { ok: false, reason: 'Unknown option' };
    if (o.gold < 0 && st.inventory.gold < -o.gold) return { ok: false, reason: 'Not enough gold' };
    const changes = []; for (const [f, d] of Object.entries(o.standing || {})) changes.push(...S().changeStanding(st, f, d, { reason: 'Tavern talk' }));
    if (o.gold) st.inventory.gold += o.gold; for (const [a, b, d, both] of o.relations || []) S().shiftRelation(st, a, b, d, { both });
    let found = []; if (o.rumour) { const r = tvRng(C.tavernLuck(st) + p.at + '|' + st.world.day + '|' + st.world.tvCount + '|c'), rr = tvRumour(st, p.at, r); if (rr) found = rr.found; var rumour = rr; }
    st.world.tvPending = null; return { ok: true, changes, found, rumour: rumour || null, gold: o.gold || 0 };
  };

  // ---- a living world: seasons and festivals, place events, arrival lines, notice boards, rotating shops, recurring people, road sights and letters ----
  // Everything here is derived from the day number and the place (no saved state beyond who you have met and the letters in the post), so it costs nothing to keep and reloading never changes it.
  const hsh = s => { let a = 2166136261; for (let i = 0; i < s.length; i++) { a ^= s.charCodeAt(i); a = Math.imul(a, 16777619); } return (a >>> 0); };
  const hpick = (a, s) => a[hsh(s) % a.length];
  C.SEASONS = [{ id: 'thaw', name: 'Thaw', fest: 'the Sowing Fair' }, { id: 'sun', name: 'High Sun', fest: 'the Sunwake Fair' }, { id: 'glean', name: 'Gleaning', fest: 'Harvest Home' }, { id: 'frost', name: 'Frostfall', fest: 'Longnight' }];
  C.calendar = function (day) { const y = Math.floor(day / 120), d = day % 120, s = Math.floor(d / 30), n = d % 30; return { season: C.SEASONS[s], dayOfSeason: n + 1, year: y + 1, festival: n === 14 ? C.SEASONS[s].fest : null, festivalIn: n < 14 ? 14 - n : null }; };
  C.EVENT_KINDS = {
    boom: { name: 'Market boom', mult: 0.9, line: 'Stalls are packed and prices are soft; everyone is trying to sell.' },
    shortage: { name: 'Shortage', mult: 1.12, line: 'Shelves are bare in places and the sellers know it.' },
    fair: { name: 'Travelling fair', mult: 1, line: 'A fair has rolled in: jugglers, a bear on a chain, and a queue for pies.' },
    scare: { name: 'Raid scare', mult: 1, line: 'Shutters are half closed. Someone saw riders on the ridge last night.' },
    mourning: { name: 'Mourning', mult: 1, line: 'Black ribbons hang on the doors. Voices are low.' }
  };
  C.placeEvent = function (st, id) {
    const n = C.NODES[id]; if (!n || !['town', 'village', 'market', 'hamlet', 'capital'].includes(n.type)) return null;
    const day = st.world.day, per = Math.floor(day / 6), h = hsh(id + '|ev|' + per);
    if (h % 100 >= 14) return null;
    const kind = ['boom', 'shortage', 'fair', 'scare', 'mourning'][(h >>> 8) % 5];
    return Object.assign({ id: kind, until: (per + 1) * 6 }, C.EVENT_KINDS[kind]);
  };
  C.shopMult = function (st, id) { const e = C.placeEvent(st, id), cal = C.calendar(st.world.day); let m = e ? e.mult : 1; if (cal.festival && ['town', 'market', 'capital'].includes(C.NODES[id].type)) m *= 0.9; return m; };
  const SHOP_POOL = () => { const s = new Set(); Object.values(C.NODES).forEach(n => (n.shop || []).forEach(g => s.add(g))); return [...s].sort(); };
  C.rotateStock = function (st, id, base) { // a few things sell out or turn up as the days pass; changes every four days
    const per = Math.floor(st.world.day / 4), out = base.slice(), notes = []; if (!base.length) return { stock: out, notes };
    if (base.length >= 3 && hsh(id + '|out|' + per) % 3 === 0) { const g = out.splice(hsh(id + '|o2|' + per) % out.length, 1)[0]; notes.push({ out: g }); }
    if (hsh(id + '|ped|' + per) % 100 < 40) { const pool = SHOP_POOL().filter(g => !out.includes(g) && !base.includes(g)); if (pool.length) { const g = pool[hsh(id + '|p2|' + per) % pool.length]; out.push(g); notes.push({ pedlar: g }); } }
    return { stock: out, notes };
  };
  C.TV_ARRIVE = {
    type: {
      town: ['Smoke from a hundred chimneys, and a market bell somewhere.', 'Carts jam the main street and nobody is giving way.', 'A town crier clears his throat and thinks better of it.', 'Dogs, children and a very patient mule hold the square.'],
      village: ['A handful of roofs and one very loud rooster.', 'Washing flaps between the houses and children stop to stare.', 'The well has a queue, and the queue has opinions.', 'Someone is mending a fence and talking the whole time.'],
      hamlet: ['A few houses and a lot of sky.', 'A single lamp burns in a window, though it is not yet dusk.', 'The place smells of woodsmoke and wet straw.', 'Nobody is about, but a kettle is steaming.'],
      castle: ['Banners hang limp above the gate and the guards look you over twice.', 'Boots echo on the wall walk. Somebody is always watching.', 'The portcullis is half raised, as if the place is making up its mind.', 'A drill sergeant\'s voice carries over the yard.'],
      market: ['Stalls pressed so tight a cat would have to turn sideways.', 'Haggling rises and falls like surf.', 'A scale clinks. A scale always clinks.', 'Every second voice is shouting a price.'],
      capital: ['Bells, banners and too many people for the streets.', 'The great hall\'s shadow falls across the whole square.', 'Messengers sprint past in three different liveries.', 'Even the beggars look like they have opinions about policy.'],
      poi: ['The place is quiet in a way that feels deliberate.', 'Old stone, older stories.', 'Something here has been left alone for a long time.', 'Wind finds every gap in the ruin and whistles through it.'],
      zone: ['The land feels watchful.', 'Tracks cross the path, none of them friendly.', 'Birds go quiet as you come in.', 'Nobody lives here. Nobody sensible, anyway.']
    },
    owner: {
      crown: ['The royal colors are everywhere, freshly pressed.', 'A tax notice flutters on the door post.', 'A sergeant in a clean tabard watches the road.'],
      syndicate: ['A ledger-clerk in every doorway.', 'Everything has a price tag, even the water trough.', 'The lamplighters wear Syndicate grey, and the lamps are bright.'],
      synod: ['A chantry bell rings the hour and everyone pauses.', 'Pilgrims shuffle through the streets, quiet and hungry.', 'A priest watches you pass and writes something down.'],
      hearthwatch: ['A lantern burns at every door, no matter the hour.', 'Nobody asks your name here. It is a relief.', 'The Hearthwatch have set a kettle on the green for any who need it.'],
      broken_banner: ['Patched cloaks, hard eyes, and a lot of old swords.', 'Someone is singing a marching song with the words changed.'],
      outlaws: ['Doors are barred, and a hard-faced man leans on the post and does not move.']
    },
    season: {
      thaw: ['Meltwater runs in every gutter.', 'The first green is coming through the mud.', 'Plough teams are out, and so are the mud-wrestling children.'],
      sun: ['Heat shimmers off the roofs.', 'Dust hangs in the air and every dog is flat in the shade.', 'The long evening light turns everything gold.'],
      glean: ['The smell of cut straw and cider on the wind.', 'Sheaves are stacked high against every wall.', 'Wagons groan under apples, grain and the occasional pig.'],
      frost: ['Breath hangs in the air and every chimney is working hard.', 'Frost has rimed the thatch and the water butt.', 'Folk are bundled to the eyes and not inclined to talk.']
    }
  };
  C.placeLine = function (st, id) {
    const n = C.NODES[id]; if (!n) return null; const day = st.world.day, cal = C.calendar(day), ev = C.placeEvent(st, id), T = C.TV_ARRIVE, seed = id + '|' + day;
    if (cal.festival && ['town', 'village', 'market', 'capital'].includes(n.type)) return 'It is ' + cal.festival + '. Ribbons on every post and music from every door.';
    if (ev && hsh(seed + 'e') % 3) return ev.line;
    const owner = C.ownerOf(st, id), pools = [].concat(T.type[n.type] || [], T.type[n.type] || [], T.type[n.type] || [], (T.owner[owner] || []).concat(T.owner[owner] || []), T.season[cal.season.id], T.season[cal.season.id]);
    return hpick(pools, seed);
  };
  C.noticeBoard = function (st, id) { // headlines from the real state of the world
    const n = C.NODES[id], out = [], dist = tvDist(id), cal = C.calendar(st.world.day);
    if (!['town', 'market', 'capital', 'castle'].includes(n.type)) return null;
    const own = C.ownerOf(st, id); if (own && window.GAME_DATA.factions[own]) out.push(C.tvName(own).replace(/^the /, 'The ') + ' holds this place and reminds all travellers of the road laws.');
    if (cal.festival) out.push(cal.festival[0].toUpperCase() + cal.festival.slice(1) + ' is today. Prices are lowered in the markets.'); else if (cal.festivalIn <= 6) out.push(cal.season.fest[0].toUpperCase() + cal.season.fest.slice(1) + ' is in ' + cal.festivalIn + ' day' + (cal.festivalIn > 1 ? 's' : '') + '. Stalls are being put up.');
    Object.keys(C.NODES).filter(k => dist[k] !== undefined && dist[k] <= 2 && k !== id).forEach(k => { const e = C.placeEvent(st, k); if (e && out.length < 5) out.push(e.name + ' at ' + C.NODES[k].name + ' until day ' + e.until + '.'); });
    const here = C.placeEvent(st, id); if (here) out.unshift(here.name + ' here until day ' + here.until + '. ' + here.line);
    const ov = st.factions && st.factions.relationOverrides || {}; Object.keys(ov).slice(-2).forEach(k => { const [a, b] = k.split('>'), base = (window.GAME_DATA.factions[a] && window.GAME_DATA.factions[a].relations || {})[b] || 0; if (Math.abs(ov[k] - base) >= 0.1 && a < b) out.push(ov[k] < base ? C.tvName(a).replace(/^the /, 'The ') + ' and ' + C.tvName(b) + ' are said to be at odds.' : C.tvName(a).replace(/^the /, 'The ') + ' and ' + C.tvName(b) + ' are said to be easing off.'); });
    Object.keys(C.DUNGEONS).filter(d => { try { return C.dungeonStatus(st, d).cleared; } catch (e) { return false; } }).slice(0, 1).forEach(d => out.push('Word is that ' + C.DUNGEONS[d].name + ' has been cleared. Adventurers are asking where the loot went.'));
    const open = Object.entries(C.JOBS).filter(([k, j]) => j.giver === 'general' && j.at === id && !C.jobsOf(st)[k] && (!j.after || C.jobDone(st, j.after)) && !(C.jobHidden && C.jobHidden(st, k)));
    open.forEach(([k, j]) => { (st.world.tvSeen = st.world.tvSeen || {})['job_' + k] = 1; out.push('WANTED: ' + j.name + '. Ask here.'); });
    if (!out.length) out.push('Nothing but a faded notice about stray dogs.');
    return out.slice(0, 5);
  };
  C.NPCS = {
    tobb: { name: 'Tobb the Pedlar', desc: 'a pedlar under a pack taller than he is', route: ['kingsway_cross', 'harrow_farms', 'rivermeet', 'heralds_cross', 'wheatvale', 'pennant_green', 'canalgate'],
      lines: ['"New face! Every face is a customer to Tobb. Mind the left strap, it bites. Tin rings, needles, a very nearly silver spoon. No? Tobb will see you again. Tobb sees everybody again."', '"You again! Good. Repeat customers live longest. Tobb has a theory about that, but it costs a copper."', '"I stopped counting miles years ago. I count faces. Yours I know. Crown faces are tired, Syndicate faces are counting, Synod faces are listening. Yours is still making up its mind."', '"A lord\'s man bought every tin ring Tobb had, last week. Said they were for a wedding. Tobb has sold rings to weddings. That wasn\'t a wedding. That was an army that wanted to look married."', '"Tobb\'s advice, free, once only: when the great folk start buying, sell. When they start borrowing, leave town."', '"Still here? Still buying? Tobb is touched. Tobb is also out of spoons."'],
      react: [{ if: st => C.jobDone(st, 'toll_road'), text: '"They say the Tithe Barn road is open. Tobb will be using it, so Tobb thanks you, and so do Tobb\'s feet."' }, { if: st => !!st.world.flags.g_collectors, text: '"I saw the Golden Reach from the road. The ditch was full of debt-collectors. Bold! The Syndicate doesn\'t like its collectors in ditches. Tobb would buy you a drink, but Tobb would like to keep his customers."' }] },
    maren: { name: 'Sister Maren', desc: 'a travelling pilgrim with a patched Synod mantle', route: ['pennant_green', 'pilgrims_well', 'wheatvale', 'applecourt', 'millstream'],
      lines: ['"Peace on the road. Have you eaten? I have bread, and an opinion about everything, and I\'ll give you both whether you want them or not."', '"The same road twice. Perhaps there\'s a reason. I was taught there always is. I\'m less sure than I was, but I still look for it."', '"I pray for the faces I know. You\'re on the list now, and you don\'t get a say." She breaks her bread in half. "The Synod says magic must be written down to be safe. I believed that for twenty years. Lately I\'ve been counting the people who go to Vol\'Dun to be written down."', '"I\'ve counted them now. Mages taken \'for questioning\' to Vol\'Dun. None of them come back. Not one, in all the years I have walked this road." She does not look at you. "But their books do. Their books stay."', '"I will tell you something I have told no one." Her voice is very low. "The Archon herself was a hedge-witch once. A girl the Hearthwatch hid from the inquisitors. She was hidden, and now she does the hunting. I do not know what to do with that."', '"Still walking. Still praying. Some days for the Synod, some days for the people it writes down. I hope those are the same prayer. I\'m no longer sure."', '"You look tired. Sit. Eat. The realm will still be broken in an hour."'],
      react: [{ if: st => C.jobDone(st, 'sealed_letter'), text: '"The Orchard Row clerks said a stranger carried my letter. I didn\'t tell them I knew the stranger. Some things are safer unwritten. You see? I\'m learning."' }, { if: st => C.jobDone(st, 'hedge_mage'), text: '"I hear the healer has gone from Pale Vigil. I hope she\'s warm, wherever the road took her. Or wherever the Synod did."' }] },
    hask: { name: 'Corporal Hask', desc: 'a deserter in a coat that used to be a uniform', route: ['ragged_fence', 'gullsong', 'driftmoor_farm', 'hobbs_reach', 'wayfarers_rest'],
      lines: ['"Don\'t stare. I was a corporal once. Now I\'m a man who owns a coat, and the coat remembers more than I do."', '"Still alive, still walking. You look like you\'re on the same schedule." He spits. "They left us in the field, you know. Marrow Ford. The Crown isn\'t a person. It\'s a debt nobody collects."', '"They keep asking what I know about the Marches. I keep not telling them." He looks at you for a long time. "There\'s a camp in the old forest, past the Marches. Outlaw\'s Rest. Men like me. If you ever need a friend nobody else will be, tell them Hask sent you."', '"Here\'s a thing I heard from a steward, drunk, at Wayfarer\'s Rest. The old king never named an heir. Never. And the seal on his Barrow door was set after he was dead, not before." He shrugs. "Means nothing to me. Means a great deal to somebody."', 'He has never told you the rest of it before. "At Marrow Ford the Banner held the rearguard so the army could cross. The Lord Marshal was supposed to send the signal to fall back. He never sent it. Voss. Bertrand Voss. We waited all night. He knew."', '"Don\'t look at me like that. It was eighteen years ago. The coat still remembers. So do I, on the bad days."', '"Still alive? Good. Somebody ought to be."'],
      react: [{ if: st => C.jobDone(st, 'toll_road'), text: '"You cleared the barn? I knew two of them. Don\'t tell me their names." He is quiet. "They were good once. Hunger is a bad sergeant."' }, { if: st => !!st.world.flags.marches_lost, text: '"The Marches have fallen and I\'m not even surprised. The Crown never sends enough. It never has."' }] },
    wen: { name: 'Old Wen', desc: 'a ferrywoman who has seen every river mood', route: ['gilded_ferry', 'barge_landing', 'silt_wharf', 'tollhouse_quay', 'brassbell'],
      lines: ['"If you\'re going downriver, pay first. If you\'re going up, pay double. The river doesn\'t care which, but I do."', '"Back again. The river knows you now. It isn\'t impressed. Neither am I, but I take your coin the same."', '"Fifty years on the water. I\'ve seen what comes up and I\'ve seen what goes down. Grain goes down to the cities. Debt comes back up. Nobody ever ships it the other way."', '"There are two ledgers in the counting-houses, they say. One for us and one for them. I only ever see the first one. I pay into it every day."', '"Get in, sit down, don\'t rock the boat. That\'s the whole of my wisdom, and it has kept me alive."'],
      react: [{ if: st => Object.keys(C.DUNGEONS).some(d => { try { return C.dungeonStatus(st, d).cleared; } catch (e) { return false; } }), text: '"I hear somebody walked out of the old toll cellars with all their limbs. Whoever it was owes me a fare, and I\'ll collect it."' }] },
    dov: { name: 'Dov Quill', desc: 'a thin Syndicate clerk with ink to the elbow', route: ['rivermeet', 'stonebridge', 'canalgate', 'mercers_row', 'low_docks'],
      lines: ['"Account name? No? Then you\'re an opportunity. Welcome." He writes something down. "Dov Quill. I keep the small books. Small books are where the big ones keep their secrets."', '"I remember a face the way I remember a debt: completely, and with interest."', '"You\'re on my list. Not the bad one. The other one. The longer one." He taps his nose with an inky finger. "Keep it that way and the Syndicate will be very generous. Stop, and it\'ll still be very generous, to somebody else, with your things."', '"Every ledger in the Syndicate carries a tiny mark in the corner. Every one. The clerks can\'t explain it, and the Factors don\'t try." He wipes his pen. "I\'ve been trying for nine years. I think it\'s somebody\'s cipher. I think it\'s somebody who isn\'t on any list at all."', '"Forget I said that. No, really. Forget it. I have a list of people who didn\'t forget things, and it\'s a short list, and it\'s getting shorter."', '"Business as usual. Which is to say: everyone owes, and nobody is allowed to know who to."'],
      react: [{ if: st => C.jobDone(st, 'pennant_debt'), text: '"The Pennant Green account is closed. Somebody was very efficient." He looks at you over his spectacles. "Efficient is a compliment. Mostly."' }, { if: st => C.jobDone(st, 'cellar_ledger'), text: '"We found the ledger. Don\'t ask how. We would rather not say, and you\'d rather not know."' }] },
    ysolde: { name: 'Ysolde the Hedge-Singer', desc: 'a barefoot singer with a lute missing two strings', route: ['wheatvale', 'applecourt', 'sheepfold', 'millstream', 'duskwater_mill'],
      lines: ['"Free song, paid song, or silence. Silence costs the most, because nobody ever wants to hear it twice."', '"I wrote a verse about your last visit. It rhymes badly. The truth often does."', '"Every road has a song. Yours is just getting started, and I don\'t know the ending yet. Neither do you. That\'s the only kind worth singing."', '"I sang about the old king in Wheatvale and three men walked out. I sang about the Interval and the whole room went quiet. Interesting, what people can\'t bear to hear."', '"Have a verse, free: \'The throne is empty, the lords are full, the roads are open, the purses are pulled.\' It needs work. So does the realm."'],
      react: [{ if: st => C.jobDone(st, 'barrow_whispers'), text: '"Lights in the Barrow. I have a verse for that. It scares the children, which is its job, and it scares the stewards, which is not."' }] }
  };
  C.npcAt = function (st, id) {
    const day = st.world.day, per = Math.floor(day / 3);
    return Object.entries(C.NPCS).filter(([k, p]) => { const r = p.route.filter(x => C.NODES[x]); return r.length && r[hsh(k + '|' + per) % r.length] === id; }).map(([k, p]) => ({ id: k, name: p.name, desc: p.desc, met: (st.world.npcMet || {})[k] || 0, talkedToday: (st.world.npcTalk || {})[k] === day }));
  };
  C.npcTalk = function (st, id, npcId) {
    const here = C.npcAt(st, id).find(n => n.id === npcId); if (!here) return { ok: false, reason: 'They are not here' }; if (here.talkedToday) return { ok: false, reason: 'You have already spoken today' };
    const p = C.NPCS[npcId], met = (st.world.npcMet = st.world.npcMet || {}), talk = (st.world.npcTalk = st.world.npcTalk || {}), n = met[npcId] || 0;
    const reacts = p.react.filter(r => r.if(st)), line = reacts.length && n > 0 && hsh(npcId + st.world.day) % 2 ? reacts[hsh(npcId + st.world.day + 'r') % reacts.length].text : p.lines[n < p.lines.length ? n : Math.max(0, p.lines.length - 2) + ((n - p.lines.length) % Math.min(2, p.lines.length))];
    met[npcId] = n + 1; talk[npcId] = st.world.day; C.lore(st, 'npc:' + npcId + ':' + (n + 1));
    const out = { ok: true, name: p.name, desc: p.desc, text: line, found: [], gold: 0, first: n === 0 };
    if (n >= 1 && n % 2 === 1) { const rr = tvRumour(st, id, tvRng(C.tavernLuck(st) + npcId + '|' + st.world.day + '|' + n)); if (rr) { out.tip = rr.lines[0].text; out.found = rr.found || []; } }
    if (n >= 3 && n % 3 === 0) { out.gold = 10 + n * 2; st.inventory.gold += out.gold; out.gift = 'They press a few coins into your hand. "For the road."'; }
    return out;
  };
  C.ROAD_SIGHTS = [
    'A burnt-out cart lies in the ditch, its load scattered. Somebody has already picked it over.', 'A funeral procession crosses the road: six bearers, a priest, and one dog that will not leave the coffin.',
    'A patrol drags a hooded prisoner along in the dust. Nobody looks at you.', 'A shrine at a crossroad has fresh flowers and an unlit candle. Someone is hoping.', 'A merchant\'s mule has gone lame and he is sitting on a milestone, arguing with it.',
    'Two children are racing hoops down the hill with a goat chasing them.', 'A long file of pilgrims winds past, singing slightly out of tune.', 'A signpost has been turned round. Someone thought that was funny.',
    'A tinker is mending a pot in the middle of the road and refuses to move for anyone.', 'Wolves have been at a stray lamb. The shepherd is bandaging her own hand.', 'A bard on a gatepost is composing a song about you, apparently. It is mostly rhymes with "ditch".',
    'A scarecrow wears a stolen soldier\'s helm, and somebody has given it a coin purse. You do not touch it.', 'The wind brings the smell of a far-off fire, and then it passes.'
  ];
  C.sight = function (st, from, to) { if (hsh(from + '>' + to + '|' + st.world.day + '|s') % 100 >= 18) return null; return { id: 'sight', text: hpick(C.ROAD_SIGHTS, to + '|' + st.world.day) }; };
  // Each sight leaves something behind: a few coins, a little goodwill, or a road you had not noticed. Sights never stop a journey; the shell lists them on arrival.
  C.SIGHT_GIFTS = [
    ['A burnt-out cart', { gold: 10, note: 'They missed a purse under the axle: +10 gold.' }], ['A funeral procession', { goodwill: 1, note: 'You stand aside, heads bowed. Word of it travels.' }],
    ['A patrol drags', { reveal: 1, note: 'You see which road they came by.' }], ['A shrine at a crossroad', { goodwill: 1, note: 'You light the candle as you pass.' }],
    ['A merchant\'s mule', { gold: 8, note: 'You get the mule moving again. He pays 8 gold for the trouble.' }], ['Two children', { reveal: 1, note: 'They shout a shortcut after you.' }],
    ['A long file of pilgrims', { goodwill: 1, note: 'You walk with them a mile and share your water.' }], ['A signpost has been turned', { reveal: 1, note: 'You turn it back, and read where the roads really go.' }],
    ['A tinker is mending', { gold: 6, note: 'He buys a bent buckle off you for 6 gold. Odd man.' }], ['Wolves have been at', { goodwill: 1, note: 'You bind her hand properly before moving on.' }],
    ['A bard on a gatepost', { gold: 5, note: 'The crowd he has gathered tosses coins. He shares 5 with his subject.' }], ['A scarecrow wears', { goodwill: 1, note: 'A farmer sees you leave the purse alone, and remembers.' }],
    ['The wind brings', { reveal: 1, note: 'You climb a rise to look, and see more of the land.' }]
  ];
  { const sg0 = C.sight; C.sight = function (st, from, to) { const r = sg0.apply(this, arguments); if (!r) return r;
      const g = (C.SIGHT_GIFTS.find(([k]) => r.text.indexOf(k) === 0) || [])[1]; if (!g) { r.note = 'A sign of the times. Worth remembering.'; return r; }
      if (g.gold) st.inventory.gold += g.gold; if (g.goodwill && S().changeGoodwill) S().changeGoodwill(st, g.goodwill, 'kindness on the road');
      const found = [];
      if (g.reveal) { const seen = new Set([to]); let f = [to]; for (let d = 0; d < 2 && found.length < 2; d++) { const nx = []; f.forEach(x => Object.keys(C.NODES[x].links).forEach(y => { if (seen.has(y)) return; seen.add(y); nx.push(y); if (found.length < 2 && !C.isDiscovered(st, y) && !C.NODES[y].hidden) { C.discover(st, y); found.push(y); } })); f = nx; } }   // one or two places, not a whole county r.note = g.note + (g.goodwill ? ' (Hearthwatch goodwill +' + g.goodwill + ')' : '') + (g.reveal ? (found.length ? ' New on your map: ' + found.map(x => C.NODES[x].name).join(', ') + '.' : ' Nothing new, but you know the way better.') : '');
      r.note = g.note + (g.goodwill ? ' (Hearthwatch goodwill +' + g.goodwill + ')' : '') + (g.reveal ? (found.length ? ' New on your map: ' + found.map(x => C.NODES[x].name).join(', ') + '.' : ' Nothing new, but you know the way better.') : '');
      r.gold = g.gold || 0; r.found = found; return r; }; }
  C.LETTER_TEXT = {
    crown: 'The Crown notes your service at {at}. A little coin goes with the sergeant\'s regard.', syndicate: 'Your account at {at} is settled, with a small courtesy added. Do remember who extended it.',
    synod: 'The clerks of {at} remember you in their prayers and in their ledgers. A small offering goes with this note.', general: 'Word got round that you did right by {at}. The folk there chipped in what they could.'
  };
  C.queueLetter = function (st, jobId) {
    const j = C.JOBS[jobId]; if (!j) return; const q = st.world.letters = st.world.letters || [], base = Math.max(5, Math.round(((j.reward || {}).gold || 0) * 0.2));
    q.push({ due: st.world.day + 3, from: j.giver, text: (C.LETTER_TEXT[j.giver] || C.LETTER_TEXT.general).replace('{at}', C.NODES[j.at].name), gold: base });
  };
  C.jobLeads = st => Object.keys(st.world.tvSeen || {}).filter(k => k.startsWith('job_')).map(k => k.slice(4)).filter(k => C.JOBS[k] && !C.jobsOf(st)[k]).map(k => ({ id: k, giver: C.JOBS[k].giver, at: C.JOBS[k].at }));
  C.takeLetters = function (st) { const q = st.world.letters || [], due = q.filter(l => l.due <= st.world.day); if (!due.length) return []; st.world.letters = q.filter(l => l.due > st.world.day); due.forEach(l => { st.inventory.gold += l.gold; }); return due; };

  // ---- the dossier: what the player has learned about each faction, and the secrets they can prove ----
  // Entries appear only once learned (seen, overheard, told or found). Depth gates what a source will say: 0 anyone, 1 friendly or a rank, 2 allied or rank 2 (the leadership's own version).
  // Secrets climb rumour (1) > evidence (2) > proof (3). Not every rumour is true: a rumour can be followed up (visit a place) and turn out false. Holding proof makes the faction send hunters; defend it or lose it.
  C.LORE = {}; const LK = ['ideal', 'strength', 'weakness', 'figure', 'view', 'secret'];
  const L = (id, f, kind, depth, text, o) => { C.LORE[id] = Object.assign({ id, faction: f, kind, depth, text }, o || {}); };
  // --- Royalist Crown ---
  L('c_ideal', 'crown', 'ideal', 0, 'Order, even stiff and unfair, is better than a war over who sits the throne. Ask a sergeant and he will say it in fewer words.');
  L('c_ideal_in', 'crown', 'ideal', 2, 'The lords do not call it order among themselves. They call it the Interval: the quiet before a claimant is named. Nobody is allowed to say how long the Interval has lasted.');
  L('c_strength', 'crown', 'strength', 0, 'A garrison in every shire and roads that work. Where the Crown rules, a cart can cross a county without being robbed.');
  L('c_weak', 'crown', 'weakness', 1, 'The lords hold the realm by oath, not love. Each sits on his own grain and his own levy and would not send either far from home.');
  L('c_fig_sergeant', 'crown', 'figure', 0, 'The sergeant at Rivermeet. Pays for steady swords and thinks the realm is held together by men like him.');
  L('c_fig_steward', 'crown', 'figure', 0, 'The Steward of Crown Keep. Greyer each month since he sent a stranger to the Barrow. Folk say he keeps the old king\'s seal.');
  L('c_view_synd', 'crown', 'view', 0, 'Crown clerks on the Syndicate: "They own half our debt and call it a favour."');
  L('c_view_hask', 'crown', 'view', 1, 'A deserter on the Crown: "They left us in the field. The Crown isn\'t a person. It\'s a debt nobody collects."');
  L('s_succ_r1', 'crown', 'secret', 0, 'A steward swears the old king never named an heir, and that the seal on his Barrow was set after he died, not before. If so, somebody has been hiding an empty throne.', { sid: 'succession', stage: 1, truth: true, follow: { visit: 'kings_barrow', gives: 's_succ_e' } });
  L('s_succ_r2', 'crown', 'secret', 0, 'They say the old king is not dead at all. He lies in Whitestone Abbey, waiting for the right hour.', { sid: 'succession', stage: 1, truth: false, follow: { visit: 'whitestone_abbey' }, falseText: 'The abbey holds monks and a very old dog. Nobody is waiting for anything.' });
  L('s_succ_e', 'crown', 'secret', 0, 'The seal on the Barrow door is newer than the dust around it. Someone resealed it long after the funeral.', { sid: 'succession', stage: 2, truth: true });
  L('s_succ_p', 'crown', 'secret', 0, 'The Heir\'s Writ: the old king\'s own hand, naming no one. The throne has no rightful claimant, and the lords have known it all through the Interval, and let the realm wait anyway.', { sid: 'succession', stage: 3, truth: true });
  // --- Mercantile Syndicate ---
  L('y_ideal', 'syndicate', 'ideal', 0, 'Whoever owns the debts and the grain owns the realm, and that is safer than a crown.');
  L('y_ideal_in', 'syndicate', 'ideal', 2, 'Among the factors they call it the Long Ledger: a balanced book is the only peace that lasts. They truly do not see the harm in it.');
  L('y_strength', 'syndicate', 'strength', 0, 'Credit, grain barges and fast news. The Syndicate can feed a town or starve one in a week.');
  L('y_weak', 'syndicate', 'weakness', 1, 'Every kindness has a ledger and every ledger has a creditor. Spoil the trust in the books and the whole thing wobbles.');
  L('y_fig_dov', 'syndicate', 'figure', 0, 'Dov Quill, a thin clerk who remembers every face like a debt. Ask about the ledgers and he changes the subject.');
  L('y_fig_factor', 'syndicate', 'figure', 0, 'The factor at Rivermeet. Smiles in a way you do not like.');
  L('y_view_synod', 'syndicate', 'view', 0, 'Synod clerks on the Syndicate: "Charity with a ledger behind it\'s still charity. But whose?"');
  L('s_hand_r1', 'syndicate', 'secret', 0, 'Every Syndicate ledger carries a tiny mark in the corner that the clerks cannot explain. It looks like a cipher. Nobody has found whose it is, and the Factors do not ask.', { sid: 'hidden_hand', stage: 1, truth: true, follow: { visit: 'ledgerhall', gives: 's_hand_e' } });
  L('s_hand_r2', 'syndicate', 'secret', 0, 'The Syndicate is run by the old Duke of Gildhaven, kept alive by Synod magic.', { sid: 'hidden_hand', stage: 1, truth: false, follow: { visit: 'debtors_tower' }, falseText: 'The Duke died years ago. The tower holds debtors, not masters.' });
  L('s_hand_e', 'syndicate', 'secret', 0, 'A clerk at Ledgerhall copies the same mark on every authorised draft. It is not a name. It is a number, and it changes.', { sid: 'hidden_hand', stage: 2, truth: true });
  L('s_hand_p', 'syndicate', 'secret', 0, 'The Second Book: a hidden ledger of every lord\'s debt that was never written in the first, and the cipher of the one person who holds them all. Whoever holds it holds the lords.', { sid: 'hidden_hand', stage: 3, truth: true });
  // --- Ascendant Synod ---
  L('sy_ideal', 'synod', 'ideal', 0, 'Magic is dangerous and must be policed. The rank and file believe it sincerely, and they have stopped real disasters.');
  L('sy_ideal_in', 'synod', 'ideal', 2, 'The inner circle calls it stewardship: if dangerous knowledge has to be held by someone, better the ones who understand it.');
  L('sy_strength', 'synod', 'strength', 0, 'Wards, hospices and a long memory. The Synod keeps a record of every confession and every spell.');
  L('sy_weak', 'synod', 'weakness', 1, 'They cannot see what is not written down. Hedge-mages outlive the Synod\'s lists.');
  L('sy_fig_maren', 'synod', 'figure', 0, 'Sister Maren, a travelling pilgrim in a patched mantle. She believes, and she is troubled.');
  L('sy_fig_clerk', 'synod', 'figure', 0, 'The clerk at Orchard Row who wrote down every word you said.');
  L('s_hoard_r1', 'synod', 'secret', 0, 'Mages taken "for questioning" to Vol\'Dun are not seen again. Their families are told they were registered and released. The Synod keeps their grimoires.', { sid: 'forbidden_hoard', stage: 1, truth: true, follow: { visit: 'orchard_row', gives: 's_hoard_e' } });
  L('s_hoard_r2', 'synod', 'secret', 0, 'The Synod\'s inner circle died years ago. A necromancer wears their robes and signs their letters.', { sid: 'forbidden_hoard', stage: 1, truth: false, follow: { visit: 'pale_vigil' }, falseText: 'A lame cat and a cold hearth. Nothing sinister, only sad.' });
  L('s_hoard_e', 'synod', 'secret', 0, 'The transfer orders at Orchard Row name no chantry. All are stamped Vol\'Dun with a closed eye, and all are for mages who never arrived.', { sid: 'forbidden_hoard', stage: 2, truth: true });
  L('s_hoard_p', 'synod', 'secret', 0, 'The Sealed Ledger: every grimoire the Synod has taken, and where each one went. None of them were burned. They all went down, under Vol\'Dun.', { sid: 'forbidden_hoard', stage: 3, truth: true });
  // generic views built from the tavern lines: what its friends say, what its critics say
  Object.entries(C.TV_TALK).forEach(([f, t]) => { L('tv_' + f + '_p', f, 'view', 0, 'Its friends say: ' + t[0]); L('tv_' + f + '_s', f, 'view', 0, 'Its critics say: ' + t[1]); });
  C.SECRETS = {
    succession: { faction: 'crown', name: 'The Empty Throne', proof: 's_succ_p', rival: 'syndicate', hunt: 'Crown agents', squad: [[{ primary: 'warrior', name: 'Royal Agent' }, { primary: 'archer', name: 'Crown Marksman' }, { primary: 'rogue', name: 'Sealer' }], [{ primary: 'warlord', name: 'Crown Warden' }, { primary: 'marksman', name: 'Royal Marksman' }, { primary: 'assassin', name: 'Quiet Hand' }]] },
    hidden_hand: { faction: 'syndicate', name: 'The Hidden Hand', proof: 's_hand_p', rival: 'crown', hunt: 'Syndicate collectors', squad: [[{ primary: 'rogue', name: 'Collector' }, { primary: 'warrior', name: 'Ledger Guard' }, { primary: 'archer', name: 'Lookout' }], [{ primary: 'assassin', name: 'Silent Auditor' }, { primary: 'marksman', name: 'Hired Rifle' }, { primary: 'warrior', name: 'Debt Enforcer' }]] },
    forbidden_hoard: { faction: 'synod', name: 'The Forbidden Hoard', proof: 's_hoard_p', rival: 'crown', hunt: 'Synod inquisitors', squad: [[{ primary: 'acolyte', name: 'Chantry Guard' }, { primary: 'apprentice', name: 'Ward-Reader' }, { primary: 'squire', name: 'Lay Brother' }], [{ primary: 'wizard', name: 'Inquisitor' }, { primary: 'cleric', name: 'Confessor' }, { primary: 'warrior', name: 'Chantry Champion' }]] }
  };
  // what you see and do teaches you things (event: job_done:<job>, visit:<place>, squab:<a>|<b>, npc:<id>:<meetings>, dungeon:<id>)
  C.LORE_ON = {
    'job_done:toll_road': ['c_strength', 'c_fig_sergeant'], 'job_done:barrow_whispers': ['c_fig_steward', 'c_weak', 's_succ_r1'],
    'job_done:pennant_debt': ['y_ideal'], 'job_done:cellar_ledger': ['y_fig_factor', 'y_weak', 's_hand_r1'], 'visit:canalgate': ['y_strength'],
    'job_done:sealed_letter': ['sy_ideal'], 'job_done:hedge_mage': ['sy_fig_clerk', 'sy_weak', 's_hoard_r1'], 'visit:orchard_row': ['sy_strength'], 'visit:rivermeet': ['c_ideal'],
    'squab:crown|syndicate': ['c_view_synd'], 'squab:synod|syndicate': ['y_view_synod'],
    'npc:hask:2': ['c_view_hask'], 'npc:hask:4': ['s_succ_r1'], 'npc:dov:1': ['y_fig_dov'], 'npc:dov:4': ['s_hand_r1'], 'npc:maren:1': ['sy_fig_maren'], 'npc:maren:4': ['s_hoard_r1'],
    'dungeon:kings_barrow_depths': ['s_succ_p'], 'dungeon:silt_wharf_undercroft': ['s_hand_p']
  };
  const dos = st => { const w = st.world; if (!w.dossier) w.dossier = { got: {}, secrets: {}, resolved: {}, proof: {}, inf: {}, news: [] }; return w.dossier; };
  C.depthOf = function (st, f) { const tier = S().standingTier(st, f).id, r = S().getRank ? S().getRank(st, f) : null; let d = 0; if (tier === 'friendly' || (r && r.rank >= 1)) d = 1; if (tier === 'allied' || (r && r.rank >= 2)) d = 2; return d; };
  C.knows = (st, id) => !!dos(st).got[id];
  C.learn = function (st, id, src) {
    const e = C.LORE[id], d = dos(st); if (!e) return { ok: false, reason: 'unknown' }; if (d.got[id]) return { ok: false, reason: 'known' };
    if (e.depth > C.depthOf(st, e.faction)) return { ok: false, reason: 'depth' };
    d.got[id] = { day: st.world.day, src: src || 'Heard' }; d.news.push({ id, kind: 'new' });
    if (e.sid) { d.secrets[e.sid] = Math.max(d.secrets[e.sid] || 0, e.stage); if (e.stage === 3 && !d.proof[e.sid]) d.proof[e.sid] = { since: st.world.day, defended: 0, held: true }; }
    return { ok: true, entry: e };
  };
  const srcOf = ev => { const [k, a, b] = ev.split(':'); const nm = x => (C.NODES[x] ? C.NODES[x].name : x); return k === 'job_done' ? 'Seen while working' : k === 'visit' ? 'Seen at ' + nm(a) : k === 'squab' ? 'Overheard in a tavern' : k === 'npc' ? 'Told by ' + (C.NPCS[a] ? C.NPCS[a].name : a) : k === 'dungeon' ? 'Found in ' + (C.DUNGEONS[a] ? C.DUNGEONS[a].name : a) : 'Heard'; };
  C.lore = function (st, ev) {
    const d = dos(st); (C.LORE_ON[ev] || []).forEach(id => C.learn(st, id, srcOf(ev)));
    if (ev.startsWith('visit:')) { const at = ev.slice(6), name = C.NODES[at] ? C.NODES[at].name : at; // follow-ups: a visit settles the rumours that pointed here
      Object.keys(d.got).forEach(id => { const e = C.LORE[id]; if (!e || !e.follow || e.follow.visit !== at || d.resolved[id]) return;
        if (e.truth) { d.resolved[id] = 'true'; if (e.follow.gives) C.learn(st, e.follow.gives, 'Checked at ' + name); } else { d.resolved[id] = 'false'; d.news.push({ id, kind: 'false' }); } }); }
  };
  C.rumourState = function (st, id) { const e = C.LORE[id], d = dos(st); if (!e || e.kind !== 'secret' || e.stage !== 1) return null; if (d.resolved[id] === 'false') return 'false'; if (e.truth && (d.secrets[e.sid] || 0) >= 2) return 'confirmed'; return d.resolved[id] === 'true' ? 'confirmed' : 'unverified'; };
  C.dossier = function (st, f) {
    const d = dos(st); return Object.keys(d.got).map(id => C.LORE[id]).filter(e => e && e.faction === f).sort((a, b) => LK.indexOf(a.kind) - LK.indexOf(b.kind) || d.got[a.id].day - d.got[b.id].day)
      .map(e => ({ id: e.id, kind: e.kind, depth: e.depth, text: e.text, src: d.got[e.id].src, day: d.got[e.id].day, stage: e.stage || 0, state: C.rumourState(st, e.id), falseText: e.falseText || null }));
  };
  C.dossierCount = (st, f) => Object.keys(dos(st).got).filter(id => C.LORE[id] && C.LORE[id].faction === f).length;
  C.takeLoreNews = function (st) { const d = dos(st), n = d.news; d.news = []; return n.map(x => { const e = C.LORE[x.id]; return x.kind === 'false' ? { kind: 'false', faction: e.faction, text: 'A rumour about ' + C.tvName(e.faction) + ' turns out to be false.' } : { kind: 'new', faction: e.faction, text: 'Dossier: ' + C.tvName(e.faction).replace(/^the /, '') + ' (' + e.kind + ')' }; }); };
  C.loreSweep = function (st) { Object.keys(C.LORE).forEach(id => { const e = C.LORE[id]; if (e.depth === 2 && !C.knows(st, id) && C.depthOf(st, e.faction) >= 2) C.learn(st, id, 'Said among the leadership'); }); };
  // whispers in the tavern: some are true, some are not
  function tvWhisper(st, id, r) {
    const d = dos(st), pool = Object.values(C.LORE).filter(e => e.kind === 'secret' && e.stage === 1 && !d.got[e.id]); if (!pool.length) return null;
    const e = tvPick(r, pool), who = tvPick(r, (C.TV_PEOPLE[C.areaOf(id)] || []).concat(C.TV_PEOPLE.any)); C.learn(st, e.id, 'Whispered in a tavern');
    return { kind: 'whisper', title: 'A whisper', lines: [{ who: who + ', leaning in', text: e.text }], narr: tvPick(r, ['They look over their shoulder before they finish. You cannot tell whether they believe it themselves.', 'They say it low and quick, and are gone before you can ask where they heard it.', 'It may be true. It may be a story told for a free drink. Only checking will tell.']), fac: e.faction };
  }
  // whistleblowers: someone inside, unhappy, who will talk if you have already heard the rumour
  C.INFORMANTS = {
    pell: { name: 'Quartermaster Pell', desc: 'a Crown quartermaster with a nervous cough', faction: 'crown', sid: 'succession', at: 'crownwatch_inn', evidence: 's_succ_e', proof: 's_succ_p', first: '"I count the king\'s stores. All of them, even the ones he never ate. Twelve years of an empty throne, and the stores still come in under his name." He coughs. "I know what the Barrow door really says. Will you hear it? Not here. Not loud."', second: '"I took this from the sealed chest before the steward noticed. If I\'m found with it I\'m done. Take it and go far."' },
    iris: { name: 'Iris Vane', desc: 'a Syndicate junior clerk with ink on her cuffs', faction: 'syndicate', sid: 'hidden_hand', at: 'canalgate', evidence: 's_hand_e', proof: 's_hand_p', first: '"The mark on every draft is a number. A tiny one, in the corner, in the same hand. I have watched it change for six years." She turns her cuff so the ink does not show. "Nobody asks whose it is. I asked once. I was given a raise and a new desk, a long way from the books."', second: '"The Second Book. I copied the first page and nothing else. Take it before they count the ledgers."' },
    aldric: { name: 'Novice Aldric', desc: 'a pale Synod novice with chantry-cropped hair', faction: 'synod', sid: 'forbidden_hoard', at: 'orchard_row', evidence: 's_hoard_e', proof: 's_hoard_p', first: '"I fetch the transfer orders for prisoners sent on to Vol\'Dun. There are no chantries on them, no names of who received them. They just go down." He swallows. "Do you know what that means? Neither do I. I\'d like to stop wondering."', second: '"I have the ledger. I can\'t carry it any longer. If the inquisitors find it, they won\'t ask whose it was."' }
  };
  C.informantAt = function (st, id) {
    const d = dos(st); return Object.entries(C.INFORMANTS).filter(([k, p]) => p.at === id && (d.secrets[p.sid] || 0) >= 1 && S().standingTier(st, p.faction).id !== 'hostile' && !(d.inf[k] && d.inf[k].done))
      .map(([k, p]) => { const s = d.inf[k] || { stage: 0 }, wait = s.stage === 1 && st.world.day - s.day < 3; return { id: k, name: p.name, desc: p.desc, faction: p.faction, stage: s.stage, wait, line: s.stage ? p.second : p.first, canProof: s.stage === 1 && !wait && !d.got[p.proof] }; });
  };
  C.informantAct = function (st, id, k, how) {
    const p = C.INFORMANTS[k], d = dos(st), a = C.informantAt(st, id).find(x => x.id === k); if (!a) return { ok: false, reason: 'They are not here' }; const s = d.inf[k] = d.inf[k] || { stage: 0, day: st.world.day };
    if (how === 'report') { const ch = S().changeStanding(st, p.faction, 30, { reason: 'reported a leak' }); s.done = true; return { ok: true, text: 'You pass the name up the line. They thank you in the way institutions do. Pell, Iris and Aldric are not the sort to be seen again.'.replace('Pell, Iris and Aldric are', p.name + ' is'), changes: ch }; }
    if (how === 'listen' && s.stage === 0) { const r = C.learn(st, p.evidence, 'Told by ' + p.name); s.stage = 1; s.day = st.world.day; return { ok: true, text: C.LORE[p.evidence].text, learned: r.ok }; }
    if (how === 'take' && s.stage === 1) { if (a.wait) return { ok: false, reason: p.name + ' needs a few days to get it out' }; const ch = S().changeStanding(st, p.faction, -20, { reason: 'took stolen proof' }); const r = C.learn(st, p.proof, 'Given by ' + p.name); s.done = true; return { ok: true, text: C.LORE[p.proof].text, learned: r.ok, changes: ch, proof: true }; }
    return { ok: false, reason: 'Nothing to do' };
  };
  // proof: held proof draws hunters (after word gets out), must be defended, and can be used
  C.proofs = st => { const d = dos(st); return Object.entries(d.proof).filter(([k, p]) => p.held).map(([k, p]) => Object.assign({ sid: k, name: C.LORE[C.SECRETS[k].proof].text.split(':')[0], secret: C.SECRETS[k].name, faction: C.SECRETS[k].faction }, p, { hunted: st.world.day - p.since >= 4 })); };
  C.PROOF = { lag: 4, base: 0.1, perDefence: 0.04, cap: 0.35 };
  C.proofHunt = function (st, region, from, to, days) {
    const list = C.proofs(st).filter(p => st.world.day - p.since >= C.PROOF.lag); if (!list.length) return null;
    for (let i = 0; i < days; i++) for (const p of list) if (rnd(st) < Math.min(C.PROOF.cap, C.PROOF.base + C.PROOF.perDefence * p.defended)) {
      const S0 = C.SECRETS[p.sid], lv = partyLevel(st), set = S0.squad[lv > 7 ? 1 : 0], enc = { name: 'Ambush: ' + S0.hunt, ambush: true, firstStrike: 'E', map: C.mapFor(st, region, to), rec: lv, enemyFaction: S0.faction, enemies: set.map(e => Object.assign({}, e)), objective: null, once: false, wander: true, proofFor: p.sid, reward: { xp: 70 + 12 * lv, gold: 20 + 6 * lv } };
      return setWander(st, { kind: 'fight', region, from, to, day: st.world.day, enc, text: C.tvName(S0.faction).replace(/^the /, 'The ') + ' know what you carry. ' + S0.hunt + ' have found you, and they want ' + p.name.toLowerCase().replace(/^the /, 'the ') + ' back.' });
    }
    return null;
  };
  C.proofResult = function (st, sid, won) { const d = dos(st), p = d.proof[sid]; if (!p || !p.held) return null; if (won) { p.defended++; return { kept: true, text: 'You drive them off. The proof is still yours, and they will be back.' }; } p.held = false; p.lost = true; return { kept: false, text: 'They take the proof. ' + C.SECRETS[sid].name + ' goes back into the dark.' }; };
  C.proofActions = function (st, sid) {
    const d = dos(st), p = d.proof[sid]; if (!p || !p.held) return []; const S0 = C.SECRETS[sid], here = C.ownerOf(st, st.world.location), out = [];
    const rival = here && here !== S0.faction && window.GAME_DATA.factions[here] && S().getRelation(st, here, S0.faction) < 0 && here !== 'outlaws';
    out.push({ id: 'expose', label: 'Expose it to ' + (rival ? C.tvName(here) : 'a rival'), ok: !!rival, why: 'Take it to a place held by a rival of ' + C.tvName(S0.faction) + '.', rival: rival ? here : null });
    out.push({ id: 'blackmail', label: 'Blackmail ' + C.tvName(S0.faction), ok: here === S0.faction && S().standingTier(st, S0.faction).id !== 'hostile', why: 'Do it in a place they hold, where they can reach you.' });
    out.push({ id: 'destroy', label: 'Burn it', ok: true });
    return out;
  };
  C.useProof = function (st, sid, how) {
    const d = dos(st), p = d.proof[sid], S0 = C.SECRETS[sid], opt = C.proofActions(st, sid).find(o => o.id === how); if (!p || !p.held || !opt || !opt.ok) return { ok: false, reason: 'You cannot do that here' };
    const ch = []; let text = '', gold = 0;
    if (how === 'expose') { ch.push(...S().changeStanding(st, opt.rival, 40, { reason: 'proof against ' + S0.name })); ch.push(...S().changeStanding(st, S0.faction, -80, { reason: 'secret exposed', ripple: false })); gold = 80; st.inventory.gold += gold; S().shiftRelation(st, opt.rival, S0.faction, -0.1, { both: true }); st.world.flags['exposed_' + sid] = true; p.held = false; p.used = 'expose'; addBounty(st, S0.faction); text = C.tvName(opt.rival).replace(/^the /, 'The ') + ' read it twice and say nothing. By the next market day, everyone is saying something. ' + C.tvName(S0.faction).replace(/^the /, 'The ') + ' want you silenced.'; }
    else if (how === 'blackmail') { gold = 150 + 20 * partyLevel(st); st.inventory.gold += gold; ch.push(...S().changeStanding(st, S0.faction, -30, { reason: 'blackmail', ripple: false })); p.blackmail = (p.blackmail || 0) + 1; text = 'They pay, with the look of people who plan to remember it. They know you still have it.'; }
    else { p.held = false; p.used = 'destroy'; text = 'It burns quickly. The hunters will find nothing, and so will you.'; }
    return { ok: true, text, changes: ch, gold, how };
  };

  // ---- map and travel ----
  C.neighbors = (st, id) => Object.entries((C.NODES[id] || { links: {} }).links).map(([to, days]) => ({ id: to, days, discovered: C.isDiscovered(st, to) }));
  C.travelCost = (a, b) => (C.NODES[a] && C.NODES[a].links[b]) || null;
  // ---- random encounters on the road ----
  // One roll per day on the road: base + danger of the region, more the longer it has been quiet. Tunable.
  // Random meetings: ordinary roads are nearly quiet (base). Arriving in a zone rolls zoneBase (25%) + perDanger x the zone's danger. In a region whose owner is Hostile to you the roads are hunted (huntBase and up, growing with each patrol, forgotten after huntForget quiet days); border road stops become checkpoints. After bountyAt patrols the faction puts a bounty on you and hunters can find you anywhere (bountyBase per bounty) until it lapses (bountyDecay days) or is settled.
  C.WANDER = { base: 0.02, zoneBase: 0.25, perDanger: 0.07, calmBonus: 0.02, cooldown: 1, cap: 0.5, weights: { fight: 45, trader: 15, event: 25, patrol: 15 }, fleeGoldFraction: 0.1, fleeDays: 1, robBase: 20, robPerLevel: 10,
    huntBase: 0.2, huntStep: 0.08, huntCap: 0.55, huntForget: 6, bountyAt: 3, bountyBase: 0.12, bountyCap: 0.3, bountyDecay: 20, checkpointDays: 5, tollBase: 20, tollPerLevel: 10, settleBase: 100, settlePerLevel: 30, penanceDays: 5 };
  // Wild zones the party has a road through (user, 2026-12-31): fewer meetings when it only passes, far more, and nearly all of them fights, when it is going there.
  // C.leg is set by the journey around each C.travel ('through' or 'dest'); without it (tests, older callers) the zone rolls as written above.
  // The Golden Reach, beside the start, keeps the old odds as a destination.
  C.ZONE_LEG = { through: { base: 0.10, perDanger: 0.02 }, dest: { base: 0.55, perDanger: 0.10 }, cap: 0.85, fights: 7 }; C.leg = null;
  const legOdds = (id, leg) => { const L = C.ZONE_LEG, k = L[leg]; return k && !(leg === 'dest' && id === C.GUIDE_ZONE) ? Math.min(L.cap, k.base + k.perDanger * nodeDanger(id)) : null; };
  function rnd(st) { // small seeded generator kept in the save, so reloading a save gives the same road
    let t = st.world.rng; if (!(t >= 0)) t = (Math.random() * 4294967296) >>> 0;
    t = (t + 0x6D2B79F5) >>> 0; st.world.rng = t; let x = t; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  }
  const pick = (st, arr) => arr[Math.floor(rnd(st) * arr.length)];
  const pickBy = (st, arr, weight) => { let r = rnd(st) * arr.reduce((a, x) => a + weight(x), 0); return arr.find(x => (r -= weight(x)) < 0) || arr[arr.length - 1]; };
  const nodeDanger = id => C.landDanger(id); // the land, the old human area, or a named wild area, whichever is nastiest
  const dangerOf = (a, b) => Math.max(nodeDanger(a), nodeDanger(b));
  // The marked ground on a route (the wild zones with the crossed-swords badge), by name: where ambushes are likely (design/unskippable_fights.md).
  // Only places the party knows are named; plain roads keep their small, unmarked chance.
  C.routeAmbushes = (st, path) => (path || []).filter((id, i, a) => a.indexOf(id) === i && C.NODES[id] && C.NODES[id].type === 'zone' && C.NODES[id].danger > 0 && C.isDiscovered(st, id)).map(id => C.NODES[id].name);
  C.ambushWarning = (st, path) => { const z = C.routeAmbushes(st, path); if (!z.length) return null;
    const list = z.length === 1 ? z[0] : z.slice(0, -1).join(', ') + ' and ' + z[z.length - 1]; return 'The way runs through ' + list + '. Ambushes are likely there.'; };
  C.routeRisk = function (path, from) {
    let a = from, d = 0, n = 0; path.forEach(b => { d += dangerOf(a, b) * C.travelCost(a, b); n += C.travelCost(a, b); a = b; });
    const avg = n ? d / n : 0; return avg < 1.2 ? 'low' : avg < 2.2 ? 'medium' : 'high';
  };
  const partyLevel = st => { const l = st.party.map(id => (st.roster.find(u => u.id === id) || {}).level || 1); return Math.max(1, Math.round(l.reduce((x, y) => x + y, 0) / Math.max(1, l.length))); };
  // A generated fight, in the same shape as a story encounter. Rewards scale with level and are lower than a story fight.
  // Which battle map a meeting uses: a zone has its own map (same key as the zone); anywhere else draws from the terrain pool for that region.
  C.REGION_POOL = { crownlands: 'plains', free_marches: 'plains', river_cities: 'riverbank', voldun: 'ruins', elven_realms: 'forest', dwarven_holds: 'highland', iceflow: 'snow', orc_lands: 'volcanic', goblin_fens: 'marsh' };
  C.mapFor = function (st, region, to, asType) {   // asType: use that place type's layouts instead of the place's own (a fight on the road to it)
    const M = G().maps; if (to && C.NODES[to] && C.NODES[to].type === 'zone' && M[to]) return to;
    const tag = C.REGION_POOL[region] || (to && C.REGION_POOL[C.areaOf(to)]);
    // a settlement with its own layouts (data/place_maps.js) uses one of them, in its region's colours
    const type = asType || (to && C.NODES[to] && C.NODES[to].type), own = type ? Object.keys(M).filter(k => M[k].placeOf && M[M[k].placeOf].place === type) : [];
    if (own.length) { const mine = own.filter(k => M[k].placePool === tag); return pick(st, mine.length ? mine : own.filter(k => M[k].placePool === 'plains')); }
    const list = Object.keys(M).filter(k => M[k].pool === tag);
    return list.length ? pick(st, list) : Object.keys(M)[0];
  };
  C.ZONE_CREATURES = 0.8; // share of road fights in a wild place that are creatures; outgrown packs still come when no other fits the level
  function wanderFight(st, region, kind, opts) {
    // rolled (spawns.js, design/enemy_spawning.md): everything met on the road but scripted fights and the guided first one (opts.fixed)
    opts = opts || {}; const rolled = !!C.rollSquad && kind !== 'scripted' && !opts.fixed, lv = Math.max(1, (rolled ? C.fightLevel(st) : partyLevel(st)) + Math.floor(rnd(st) * 3) - 1);
    let name, faction, enemies, setId = null, from = null;
    if (kind === 'patrol') { const p = C.PATROLS[opts.faction]; name = p.name; faction = opts.faction; enemies = p.enemies; }
    else if (kind === 'hunters') { name = opts.set.name; faction = 'outlaws'; enemies = opts.set.enemies; }
    else if (kind === 'scripted') { const sp = opts.spec, set = sp.set ? C.FOE_SETS.concat(C.MONSTER_SETS).find(x => x.id === sp.set) : null; name = sp.name || (set && set.name); setId = set ? set.id : null; faction = sp.faction || (set && set.faction) || 'outlaws'; enemies = sp.enemies || set.enemies; }
    else { const less = x => (x.less || []).includes(opts.to), here = C.MONSTER_SETS.filter(x => lv >= x.minLv && ((x.zones || []).includes(opts.to) || less(x))), band = here.filter(x => lv <= x.maxLv), fitM = band.length ? band : here, zoneM = fitM.length && rnd(st) < C.ZONE_CREATURES, roam = !fitM.length && lv >= 3 && rnd(st) < 0.05;
      const fit = zoneM ? fitM : C.FOE_SETS.filter(x => lv >= x.minLv && lv <= x.maxLv && (!x.regions || x.regions.includes(region)) && (!C.foeOk || C.foeOk(st, x, opts.to))); const set = zoneM ? pickBy(st, fit, x => less(x) ? C.LESS_SHARE : 1) : pick(st, roam ? C.MONSTER_SETS.filter(x => lv >= x.minLv && lv <= x.maxLv) : fit.length ? fit : C.FOE_SETS.slice(0, 1)); from = set; setId = set.id; name = set.name; faction = set.faction; enemies = set.monster && !rolled ? C.mixBeasts(set.enemies, opts.to, () => rnd(st)) : set.enemies; }
    const roll = rnd(st), objective = roll < 0.25 ? { type: 'survive', turns: 4 } : roll < 0.5 ? { type: 'leader', leader: 0 } : null;
    const map = C.mapFor(st, region, opts.to), roll1 = () => rnd(st), squad = rolled ? C.rollSquad({ st, kind, set: from, enemies, to: opts.to, region, lv, size: C.squadSize(C.fightParty(st, map), lv, roll1), roll: roll1 }) : null;
    if (squad) enemies = squad.enemies;
    const pay = squad ? C.squadPay(enemies.length, squad.rare, squad.dread) : 1;
    const amb = kind !== 'scripted';   // design/unskippable_fights.md: a road ambush has no Flee and the foes strike first
    return { name: kind === 'scripted' && !opts.spec.set ? name : 'Ambush: ' + name, ambush: amb, noFlee: true, firstStrike: amb ? 'E' : null, foeSet: setId, monster: !!(setId && /^m_/.test(setId)), small: rolled, over: rolled ? C.SPAWN.over : 0, scatter: rolled ? 1 + Math.floor(rnd(st) * 1e9) : 0, rare: (squad && squad.rare) || null, dread: !!(squad && squad.dread), map, rec: lv, enemyFaction: faction, enemies: enemies.map(e => Object.assign({}, e, { race: C.enemyRace(e, faction, opts.to, () => rnd(st)) })), objective, once: false, wander: true, swap: rnd(st) < 0.5,
      reward: { xp: Math.round((40 + 14 * lv) * 0.6 * pay), gold: Math.round((12 + 5 * lv + Math.floor(rnd(st) * 10)) * pay) } };
  }
  // The opening line of a road ambush, by the foe set that sprang it (C.FOE_SETS and C.MONSTER_SETS ids).
  C.AMBUSH_LINES = {
    bandits: 'Armed strangers step onto the road ahead.',
    deserters: 'Men in torn army colors block the road, blades out.',
    hedge: 'Robed figures wait by the road, muttering over their hands.',
    poachers: 'Bowmen rise from the bracken, arrows on the string.',
    scavengers: 'A gang climbs out of a ditch with picks and slings.',
    smugglers: 'Men round a hidden cart see you and reach for their knives.',
    brigands: 'A brigand band spreads across the road to cut you off.',
    cultists: 'Hooded figures step out of the trees, chanting.',
    mercs: 'A sellsword company bars the road. Someone has paid them.',
    m_wolves: 'Howls close in from both sides. Wolves break from the grass.',
    m_bear: 'A cave bear rears up out of the brush and roars.',
    m_spiders: 'Webs glint across the path. Something big comes down them.',
    m_ghouls: 'Ghouls crawl out of the ditches, hungry for the living.',
    m_restless: 'A cold wail rises. The dead are walking.',
    m_embers: 'The air shimmers, and living fire spills across the road.',
    m_dryad: 'Somebody in the trees calls you by name, and the brambles close behind you.',
    m_ghosts: 'The ash lifts off the ground, and there are faces in it.',
    m_storm: 'The wind screams, and lightning takes shape before you.',
    m_golem: 'A heap of stone beside the road stands up.',
    m_drake: 'A shadow sweeps overhead. Drakes are hunting.',
    m_basilisk: 'Something heavy hisses in the rocks. Do not meet its eyes.',
    m_horror: 'The ground splits, and something with too many teeth climbs out.',
    m_bats: 'A cloud of giant bats pours out of the dark.',
    m_scorpions: 'Scorpions scuttle out from under the stones.',
    m_crabs: 'The stones beside the road get up and walk.',
    m_plants: 'The flowers by the road turn toward you and open their jaws.',
    m_water: 'The water rises from its bed and comes for you.',
    m_ooze: 'Something oozes out of the muck and slides your way.',
    m_worms: 'The ground heaves. Cave worms burst up through the road.',
    m_imps: 'Imps drop out of nowhere, giggling and looking for trouble.',
    m_eyes: 'Great eyes open in the air and turn to look at you.',
    m_mimic: 'A chest sits in the middle of the road. It has teeth.'
  };
  C.ambushLine = enc => (enc && C.AMBUSH_LINES[enc.foeSet]) || (enc && enc.monster ? 'Something comes at you out of the wild.' : 'Armed strangers step onto the road ahead.');
  function makeTrader(st) {
    const ids = Object.keys(G().gear).filter(g => G().gear[g].price && G().gear[g].price <= 200 && !(G().gear[g].tier > 1) && !G().gear[g].token); let stock = [];   // tier 1 ids, raised to the party's band below
    while (stock.length < 4 && ids.length) stock.push(ids.splice(Math.floor(rnd(st) * ids.length), 1)[0]);
    if (C.promoteStock && C.shopTier) stock = C.promoteStock(stock, G().gearTiers.tierForLevel(partyLevel(st)), 'trader|' + st.world.day);
    return { stock, mult: 0.9 };
  }
  function pickRoadEvent(st, region) {
    const ok = Object.entries(C.CHOICES).filter(([id, c]) => c.road && (!c.regions || c.regions.includes(region)) && !(c.once && st.world.flags['choice_' + id]) && id !== st.world.lastRoadEvent).map(([id]) => id);
    return ok.length ? pick(st, ok) : null;
  }
  // ---- hunted land, checkpoints, bounties ----
  // patrols come from whoever holds the place you walk into (not the region): unclaimed land and monster dens have none
  const patrolFac = (st, id) => { const f = C.factionOwner(st, id); return f && C.PATROLS[f] ? f : null; };
  const hostileFac = (st, id) => { const f = patrolFac(st, id); return f && S().standingTier(st, f).id === 'hostile' ? f : null; };
  function huntState(st, f) { const h = st.world.hunt || (st.world.hunt = {}); let x = h[f] || (h[f] = { n: 0, day: st.world.day }); if (x.n && st.world.day - x.day > C.WANDER.huntForget) { x.n = 0; } return x; }
  function bountyMap(st) {                                   // the exposure scene leaves flags['bounty_<faction>'] = day; fold those in, and let old bounties lapse
    const w = st.world, b = w.bounty || (w.bounty = {});
    for (const k of Object.keys(w.flags || {})) { const m = /^bounty_(.+)$/.exec(k); if (m && typeof w.flags[k] === 'number') { if (!b[m[1]]) b[m[1]] = { since: w.flags[k], last: w.flags[k] }; delete w.flags[k]; } }
    for (const f of Object.keys(b)) if (st.world.day - b[f].last >= C.WANDER.bountyDecay) delete b[f];
    return b;
  }
  C.bounties = st => Object.entries(bountyMap(st)).map(([f, x]) => ({ faction: f, since: x.since, daysLeft: Math.max(0, C.WANDER.bountyDecay - (st.world.day - x.last)), cost: settleCost(st, f) }));
  const settleCost = st => Math.round((C.WANDER.settleBase + C.WANDER.settlePerLevel * partyLevel(st)) * (C.costMult ? C.costMult(st) : 1));
  function addBounty(st, f) { const b = bountyMap(st); if (!b[f]) b[f] = { since: st.world.day, last: st.world.day }; else b[f].last = st.world.day; }
  C.HUNTERS = [
    { maxLv: 6, name: 'Bounty hunters', enemies: [{ primary: 'rogue', name: 'Bounty Hunter' }, { primary: 'archer', name: 'Hunter\'s Bowman' }, { primary: 'squire', name: 'Hired Blade' }] },
    { maxLv: 999, name: 'Bounty hunters', enemies: [{ primary: 'assassin', name: 'Bounty Killer' }, { primary: 'marksman', name: 'Dead-Eye' }, { primary: 'warrior', name: 'Thief-Taker' }] }
  ];
  function patrolFight(st, fac, region, from, to) {
    const enc = wanderFight(st, region, 'patrol', { faction: fac, to }); enc.name = 'Patrol: ' + C.PATROLS[fac].name;
    const hs = huntState(st, fac); hs.n++; hs.day = st.world.day; if (hs.n >= C.WANDER.bountyAt) addBounty(st, fac);
    const nm = C.PATROLS[fac].name.toLowerCase();
    return setWander(st, { kind: 'fight', region, from, to, day: st.world.day, enc, faction: fac, hunted: hs.n, text: hs.n <= 1 ? 'A ' + nm + ' has recognised you and will not let you pass.' : 'The ' + nm + ' are still hunting you. Another band has found you.' });
  }
  function hunterFight(st, region, from, to) {
    const lv = partyLevel(st), set = C.HUNTERS.find(x => lv <= x.maxLv), enc = wanderFight(st, region, 'hunters', { set, to });
    return setWander(st, { kind: 'fight', region, from, to, day: st.world.day, enc, text: 'Someone has been paid to find you. They have.' });
  }
  // Chance (0..1) that arriving in this place starts a meeting, for the map and the node sheet.
  C.zoneChance = function (id, leg) { const n = C.NODES[id], W = C.WANDER; if (!(n && n.type === 'zone' && n.danger > 0)) return 0; const p = legOdds(id, leg); return p !== null ? p : Math.min(W.cap, W.zoneBase + W.perDanger * nodeDanger(id)); };
  C.GUIDE_ZONE = C.GUIDES.human.zone;   // where the human guided first fight waits (each race's own is in C.GUIDES)
  C.rollWander = function (st, from, to, days) {
    const W = C.WANDER, n = C.NODES[to], region = C.areaOf(to), calm0 = st.world.calm || 0; let calm = calm0;   // region here is the area: foes, scenes and terrain were written per area
    const hostile = hostileFac(st, to), bm = bountyMap(st), nb = Object.keys(bm).length;
    // checkpoint: a road stop held by a hostile faction, at most once per few days
    if (hostile && n.type === 'road' && W.checkpointDays && C.ownerOf(st, from) !== hostile) {   // only when stepping onto its ground: leaving it, or moving inside it, never stops you
      const pass = (st.world.pass || {})[hostile]; if (pass === undefined || st.world.day - pass > W.checkpointDays) {
        const toll = Math.round((W.tollBase + W.tollPerLevel * partyLevel(st)) * (C.costMult ? C.costMult(st) : 1));
        return setWander(st, { kind: 'checkpoint', region, from, to, day: st.world.day, faction: hostile, toll, text: 'A ' + C.PATROLS[hostile].name.toLowerCase() + ' holds the road. They know your face.' });
      }
    }
    // guided first week: until you have won a fight, the Golden Reach always turns up the debt-collectors (a fair, small fight); other zones roll as usual (the user's call, 2026-11-29)
    { const f = st.world.flags, gd = C.guideOf(st); if (f.opening && !f.guide_none && !f.guide_off && !f.guide_done && !f[gd.won] && to === gd.zone && n.type === 'zone' && n.danger > 0) { st.world.calm = 0; const enc = wanderFight(st, region, 'fight', { to, fixed: true }); Object.assign(enc, gd.foes.enc(st)); enc.firstStrike = null; /* the coached first fight: no Flee, but you move first */ return setWander(st, { kind: 'fight', region, from, to, day: st.world.day, enc, text: gd.foes.text }); } }
    { const ph = C.proofHunt(st, region, from, to, days); if (ph) { st.world.calm = 0; return ph; } }
    for (let d = 1; d <= days; d++) {
      if (nb && W.bountyBase && rnd(st) < Math.min(W.bountyCap, W.bountyBase * nb)) { st.world.calm = 0; return hunterFight(st, region, from, to); }
      if (hostile && W.huntBase) { const hs = huntState(st, hostile); if (rnd(st) < Math.min(W.huntCap, W.huntBase + W.huntStep * hs.n)) { st.world.calm = 0; return patrolFight(st, hostile, region, from, to); } continue; }
      const zone = n.type === 'zone' && n.danger > 0, leg = zone ? legOdds(to, C.leg) : null, bound = leg !== null && C.leg === 'dest';
      if (calm < W.cooldown && !bound) { calm++; continue; }   // the quiet day after a meeting doesn't hold where the party goes looking for one
      const p = (leg !== null ? leg : zone ? Math.min(W.cap, W.zoneBase + W.perDanger * nodeDanger(to) + W.calmBonus * (calm - W.cooldown)) : W.base) * fightAdj(st, to);
      if (!(p > 0) || rnd(st) >= p) { calm++; continue; }
      st.world.calm = 0; return makeWander(st, region, from, to, bound);
    }
    st.world.calm = calm; return null;
  };
  // Checkpoint choices: pay the toll, bluff (needs a rank to flash), fight, or turn back.
  C.checkpointOptions = function (st, w) {
    const ranks = S().listRanks ? S().listRanks(st).length : 0;
    return [{ id: 'pay', label: 'Pay the toll (' + w.toll + ' g)', ok: st.inventory.gold >= w.toll }, { id: 'bluff', label: 'Bluff your way through', ok: ranks > 0, note: ranks ? null : 'You have no rank to flash.' },
      { id: 'fight', label: 'Fight your way through', ok: true }, { id: 'turn', label: 'Turn back', ok: true }];
  };
  C.resolveCheckpoint = function (st, choice, roll) {
    const w = st.world.wander; if (!w || w.kind !== 'checkpoint') return { ok: false, reason: 'No checkpoint' };
    const opt = C.checkpointOptions(st, w).find(o => o.id === choice); if (!opt || !opt.ok) return { ok: false, reason: 'Not possible' };
    const pass = () => { (st.world.pass = st.world.pass || {})[w.faction] = st.world.day; st.world.wander = null; };
    if (choice === 'pay') { st.inventory.gold -= w.toll; pass(); return { ok: true, passed: true }; }
    if (choice === 'turn') { const from = w.from; C.turnBack(st, from); return { ok: true, turned: true }; }
    if (choice === 'bluff') { const chance = Math.min(0.8, 0.3 + 0.12 * S().listRanks(st).length + 0.05 * S().listRanks(st).reduce((a, r) => a + (r.trust || 0), 0)); if ((roll === undefined ? rnd(st) : roll) < chance) { pass(); return { ok: true, passed: true, bluffed: true }; } }
    patrolFight(st, w.faction, w.region, w.from, w.to); return { ok: true, fight: true, bluffFailed: choice === 'bluff' };
  };
  // Settling a bounty: the Syndicate will arrange it for a price at any of its places; a Hearthwatch chapel takes penance instead (days of service).
  C.bountyOptions = function (st, id) {
    const n = C.NODES[id], owner = C.ownerOf(st, id), out = [], bs = C.bounties(st); if (!bs.length) return out;
    for (const b of bs) {
      if (owner === 'syndicate' && n.shop) out.push({ faction: b.faction, how: 'pay', cost: Math.round(b.cost * 1.5), ok: st.inventory.gold >= Math.round(b.cost * 1.5) });
      if (owner === 'hearthwatch') out.push({ faction: b.faction, how: 'penance', days: C.WANDER.penanceDays, ok: true });
    }
    return out;
  };
  C.settleBounty = function (st, id, faction, how) {
    const o = C.bountyOptions(st, id).find(x => x.faction === faction && x.how === how); if (!o) return { ok: false, reason: 'Not available here' }; if (!o.ok) return { ok: false, reason: 'Not enough gold' };
    if (how === 'pay') st.inventory.gold -= o.cost; else { S().advanceDay(st, o.days); if (S().changeGoodwill) S().changeGoodwill(st, 3, 'did penance'); }
    delete bountyMap(st)[faction]; huntState(st, faction).n = 0; return { ok: true, how, cost: o.cost || 0, days: o.days || 0 };
  };

  // ---- dungeon state ----
  function dgState(st, id) { const d = st.world.dungeons || (st.world.dungeons = {}); return d[id] || (d[id] = { stage: 0, cleared: false, clearedDay: -1, clears: 0 }); }
  C.refreshDungeon = function (st, id) { const d = C.DUNGEONS[id], s = dgState(st, id); if (d && s.cleared && d.respawn && st.world.day - s.clearedDay >= d.respawn) { s.cleared = false; s.stage = 0; s.refills = (s.refills || 0) + 1; } return s; };
  C.dungeonStatus = function (st, id) {
    const d = C.DUNGEONS[id]; if (!d) return null; const s = C.refreshDungeon(st, id), lv = partyLevel(st), over = lv - d.rec;
    return { id, name: d.name, tier: d.tier, rec: d.rec, floors: d.floors.length, stage: s.stage, cleared: s.cleared, clears: s.clears, respawn: d.respawn || null, why: d.why,
      daysLeft: s.cleared && d.respawn ? Math.max(0, d.respawn - (st.world.day - s.clearedDay)) : null, repeat: s.clears > 0, partyLevel: lv, tooEasy: over > 3, floorName: d.floors[Math.min(s.stage, d.floors.length - 1)].name };
  };
  // Prepare the next floor's fight (rewards depend on the run: repeat clears pay half, and far-above-level parties get less) and return its encounter id, or null when the dungeon is clear.
  C.dungeonFight = function (st, id) {
    const d = C.DUNGEONS[id], s = C.refreshDungeon(st, id); if (!d || s.cleared) return null; const encId = 'dg_' + id + '_' + (s.stage + 1), e = C.ENCOUNTERS[encId];
    const over = partyLevel(st) - d.rec, lvMult = over <= 3 ? 1 : over <= 6 ? 0.6 : 0.3, mult = (s.clears > 0 ? 0.5 : 1) * lvMult, last = s.stage === d.floors.length - 1, first = s.clears === 0 && last;
    e.reward = { xp: Math.round(e.baseReward.xp * mult), gold: Math.round(e.baseReward.gold * mult) + (first && d.first ? d.first.gold : 0) }; if (first && d.first && d.first.items) e.reward.items = Object.assign({}, d.first.items);
    return encId;
  };
  C.reveal = function (st, id) { const n = C.NODES[id]; if (!n || !n.hidden) return { ok: false }; if (st.world.flags['reveal_' + id]) return { ok: false, already: true }; st.world.flags['reveal_' + id] = true; nodeState(st, id).discovered = true; return { ok: true, name: n.name }; };
  function autoReveal(st, at) {
    const out = []; for (const [id, d] of Object.entries(C.DUNGEONS)) if (d.hidden && d.parent === at && d.reveal && d.reveal.auto && partyLevel(st) >= (d.reveal.minLevel || 1) && !st.world.flags['reveal_' + id]) { C.reveal(st, id); out.push(d.name); }
    return out;
  }

  // Phase 4b: a land's patrols can make road fights rarer or likelier (C.fightMult, policy.js). Only the fight's share of the roll moves;
  // traders, scenes and patrols keep their chance.
  const fightM = (st, to) => C.fightMult ? C.fightMult(st, to) : 1;
  function wanderKinds(st, to) { const fac = patrolFac(st, to), m = fightM(st, to); return Object.entries(C.WANDER.weights).filter(([k]) => k !== 'patrol' || (fac && C.PATROLS[fac])).map(([k, w]) => [k, k === 'fight' ? w * m : w]); }
  function fightAdj(st, to) { const m = fightM(st, to); if (m === 1) return 1; const ks = wanderKinds(st, to), f = ks.find(([k]) => k === 'fight'); if (!f) return 1; const T = ks.reduce((a, [, w]) => a + w, 0); return T / (T - f[1] + f[1] / m); }
  function makeWander(st, region, from, to, bound) {
    const W = C.WANDER, fac = patrolFac(st, to); let kinds = wanderKinds(st, to); if (bound) kinds = kinds.map(([k, w]) => [k, k === 'fight' ? w * C.ZONE_LEG.fights : w]);
    let total = kinds.reduce((a, [, w]) => a + w, 0), r = rnd(st) * total, kind = kinds[kinds.length - 1][0];
    for (const [k, w] of kinds) { if (r < w) { kind = k; break; } r -= w; }
    const base = { kind, region, from, to, day: st.world.day };
    if (kind === 'patrol') {
      const tier = S().standingTier(st, fac).id;
      if (tier === 'hostile') { const enc = wanderFight(st, region, 'patrol', { faction: fac, to }); enc.name = 'Patrol: ' + C.PATROLS[fac].name; return setWander(st, Object.assign(base, { kind: 'fight', enc, faction: fac, text: 'A ' + C.PATROLS[fac].name.toLowerCase() + ' has recognised you and will not let you pass.' })); }
      if (tier === 'friendly' || tier === 'allied') return setWander(st, Object.assign(base, { kind: 'gift', faction: fac, gold: 20 + 8 * partyLevel(st), tip: true, text: 'A ' + C.PATROLS[fac].name.toLowerCase() + ' greets you by name. They share what they know of the roads and press a few coins on you.' }));
      kind = 'event'; base.kind = 'event';
    }
    if (kind === 'fight') { const enc = wanderFight(st, region, 'fight', { to }); return setWander(st, Object.assign(base, { enc, text: C.ambushLine(enc) })); }
    if (kind === 'trader') return setWander(st, Object.assign(base, { trader: (C.makeTrader || makeTrader)(st), text: 'A merchant\'s wagon has pulled off the road and is open for business.' }));
    const ev = pickRoadEvent(st, region);
    if (!ev) { const enc = wanderFight(st, region, 'fight', { to }); return setWander(st, Object.assign(base, { kind: 'fight', enc, text: C.ambushLine(enc) })); }
    return setWander(st, Object.assign(base, { kind: 'event', choice: ev }));
  }
  function setWander(st, w) { st.world.wander = w; if (w.enc) C.ENCOUNTERS.wander = w.enc; return w; }
  C.activeWander = st => { const w = st.world.wander || null; if (w && w.enc) C.ENCOUNTERS.wander = w.enc; return w; };
  C.endWander = st => { st.world.wander = null; };
  // Run from a road fight: it costs time and a little gold, and you go on.
  // No fight can be fled (design/unskippable_fights.md): road ambushes, fights you chose and story fights alike. The one way out is when
  // nobody is at home to fight it (the whole roster is away on dispatch), so a save can never be stuck in front of a fight.
  C.canFlee = st => { const w = st.world.wander, e = w && w.kind === 'fight' && w.enc; return !!e && !st.roster.some(u => !S().isAway(st, u.id)); };
  C.flee = function (st) {
    if (!C.canFlee(st)) return { ok: false, reason: 'There is no way round this one.' };
    const W = C.WANDER, lost = Math.min(st.inventory.gold, Math.max(st.inventory.gold ? 5 : 0, Math.round(st.inventory.gold * W.fleeGoldFraction)));
    const wv = st.world.wander, proof = wv && wv.enc && wv.enc.proofFor ? C.proofResult(st, wv.enc.proofFor, false) : null;
    st.inventory.gold -= lost; S().advanceDay(st, W.fleeDays); st.world.wander = null; return { ok: true, gold: lost, days: W.fleeDays, events: C.runEvents(st), proof };
  };
  // After losing a road fight the party wakes where it set out from.
  C.turnBack = function (st, from) { st.world.location = from; st.world.wander = null; };
  C.claimGift = function (st) { const w = st.world.wander; if (!w || w.kind !== 'gift') return { ok: false }; st.inventory.gold += w.gold; if (w.faction) S().changeStanding(st, w.faction, 5, { reason: 'friendly patrol' }); const found = w.tip ? C.revealAround(st, st.world.location, 2) : []; st.world.wander = null; return { ok: true, gold: w.gold, found }; };
  C.revealAround = function (st, id, depth) { const seen = new Set([id]); let f = [id], out = []; for (let d = 0; d < depth; d++) { const nx = []; f.forEach(x => Object.keys(C.NODES[x].links).forEach(y => { if (!seen.has(y)) { seen.add(y); nx.push(y); if (!C.isDiscovered(st, y)) { C.discover(st, y); out.push(y); } } })); f = nx; } return out; };
  C.traderBuy = function (st, itemId) { const t = st.world.wander && st.world.wander.trader; if (!t) return { ok: false, reason: 'No trader here' }; return S().buy(st, itemId, { stock: t.stock, mult: t.mult }); };

  // Move to a linked node. Passes the days (events may fire), discovers the node's neighbours and rolls the road for a chance meeting.
  // Returns { ok, days, events, wander }: if wander is set, something happens on the road before you arrive (the party is already at `to`; C.turnBack undoes it if the party is beaten).
  C.travel = function (st, to) {
    const from = st.world.location, days = C.travelCost(from, to);
    if (!days) return { ok: false, reason: 'No road from ' + from + ' to ' + to };
    if (!C.isDiscovered(st, to) && C.NODES[to].hidden && !st.world.flags['reveal_' + to]) return { ok: false, reason: 'You have not found that place yet' };   // an unmarked road out of where you stand can be followed; a hidden place cannot
    st.world.wander = null;
    if (C.NODES[from].dungeon) { const ds = dgState(st, C.NODES[from].dungeon); if (!ds.cleared) ds.stage = 0; }   // leaving a dungeon half-done: it closes up again
    const wander = C.rollWander(st, from, to, days);
    S().advanceDay(st, days); st.world.location = to; nodeState(st, to).visited = true;
    C.discover(st, to);   // arriving names the place; the roads out of it stay unmarked until you take them or hear of them
    { const f = C.factionOwner(st, to); if (f) S().markMet(st, f); }
    const revealed = autoReveal(st, to); C.lore(st, 'visit:' + to); C.loreSweep(st);
    const events = C.runEvents(st), sight = !wander && !events.length ? C.sight(st, from, to) : null; if (sight) events.push(sight);
    return { ok: true, days, from, events, wander, revealed };
  };
  C.dueEvents = st => C.EVENTS.filter(e => st.world.day >= e.day && !(st.world.flags['ev_' + e.id]));
  C.runEvents = function (st) {
    const fired = [];
    for (const e of C.dueEvents(st)) { st.world.flags['ev_' + e.id] = true; e.effect(st); fired.push({ id: e.id, text: e.text }); }
    return fired;
  };

  // ---- services at a node, by standing and owner ----
  // Who you can hire at a place: the race of its region. Only the races that are switched on can be hired.
  C.REGION_RACE = { dwarven_holds: 'dwarf', elven_realms: 'wood_elf', human: 'human' };
  C.recruitRace = id => { const n = C.NODES[id], r = n && C.REGION_RACE[n.region]; return r && G().races[r] && G().races[r].active ? r : null; };
  const PRICE = { hostile: null, neutral: 1, friendly: 0.9, allied: 0.8 };
  const isHall = n => n.type === 'capital' || !!n.seat; // seats of a faction: capitals and halls
  C.nodeServices = function (st, id) {
    const n = C.NODES[id]; if (!n) return null;
    const owner = C.ownerOf(st, id), fac = C.factionOwner(st, id) || n.faction;
    const tier = fac && fac !== 'outlaws' ? S().standingTier(st, fac).id : 'neutral';
    const lost = owner === 'outlaws';
    const open = !lost && PRICE[tier] !== null && PRICE[tier] !== undefined;
    const rival = S().rivalStance ? S().rivalStance(st, fac) : { rating: 'open', priceMult: 1, recruit: true };   // a rival of the faction you serve marks you up; Opposed recruiters refuse you
    return {
      owner, tier, open, rival: rival.rating,
      shop: n.shop && open ? (() => { const rs = C.rotateStock(st, id, n.shop.concat(n.shopFriendly && (tier === 'friendly' || tier === 'allied') ? n.shopFriendly : [])), ev = C.placeEvent(st, id), cal = C.calendar(st.world.day); return { stock: rs.stock, priceMult: Math.round(PRICE[tier] * C.shopMult(st, id) * rival.priceMult * 100) / 100, notes: rs.notes, event: ev && ev.mult !== 1 ? ev.name : null, festival: cal.festival && ['town', 'market', 'capital'].includes(n.type) ? cal.festival : null }; })() : null,
      recruit: n.recruit && open && rival.recruit && C.recruitRace(id) ? { classes: S().entryClasses(), race: C.recruitRace(id) } : null,   // open unless Hostile (or besieged); the recruit's race is the region's
      encounter: encounterAvailable(st, id), choice: n.choice && !st.world.flags['choice_' + n.choice] && !(C.CHOICES[n.choice] && C.CHOICES[n.choice].job && !C.jobActive(st, C.CHOICES[n.choice].job)) ? n.choice : null,
      jobOffers: C.jobOffers(st, id), jobReports: C.jobReports(st, id),
      besieged: lost,
      tavern: C.hasTavern(id) && open && !lost ? { cost: C.calendar(st.world.day).festival ? 0 : C.TAVERN.cost, doneToday: (st.world.tavern || {})[id] === st.world.day } : null,
      dungeon: n.dungeon ? C.dungeonStatus(st, id) : null, bounty: C.bountyOptions(st, id)
    };
  };
  // Shopping at a node: stock and price multiplier come from the node's services (closed when hostile or besieged).
  C.buy = function (st, nodeId, itemId) {
    if (st.world.location !== nodeId) return { ok: false, reason: 'You are not there' };
    const sv = C.nodeServices(st, nodeId); if (!sv || !sv.shop) return { ok: false, reason: 'No shop open here' };
    const br = S().buy(st, itemId, { stock: sv.shop.stock, mult: sv.shop.priceMult }); if (br && br.ok) st.world.flags.g_buy = 1; return br;
  };
  // Any open shop buys from the stash at half the base price (standing does not change what you get for selling).
  C.sell = function (st, nodeId, itemId) {
    if (st.world.location !== nodeId) return { ok: false, reason: 'You are not there' };
    const sv = C.nodeServices(st, nodeId); if (!sv || !sv.shop) return { ok: false, reason: 'No shop open here' };
    return S().sell(st, itemId);
  };
  // A place can hold a different fight, and read differently, for one race's own story (encounterBy, descBy on the node).
  C.ownEncounter = (st, id) => ((C.NODES[id] || {}).encounterBy || {})[st.player && st.player.race] || null;
  C.placeDesc = (st, id) => ((C.NODES[id] || {}).descBy || {})[st.player && st.player.race] || C.NODES[id].desc;
  function encounterAvailable(st, id) {
    const n = C.NODES[id]; if (!n) return null;
    if (id === 'free_marches' && st.world.flags.marches_warned && !st.world.flags.marches_defended && !st.world.flags.marches_lost) return 'marches_defence';
    if (id === 'free_marches' && st.world.flags.marches_lost && !st.world.flags.marches_defended) return 'marches_defence';
    const own = C.ownEncounter(st, id); if (own) return [own, n.encounter].some(x => st.campaign.completed.includes(x)) ? null : own;
    if (!n.encounter) return null;
    const e = C.ENCOUNTERS[n.encounter];
    if (e && e.job && (!C.jobActive(st, e.job) || st.world.flags[e.winFlag])) return null;
    return e && e.once && st.campaign.completed.includes(n.encounter) ? null : n.encounter;
  }

  // Resolve a choice node or a road event. Returns what changed (and fight: true when an option starts a battle).
  C.applyChoice = function (st, choiceId, optionId) {
    const c = C.CHOICES[choiceId]; let o = c && c.options.find(x => x.id === optionId);
    if (!o) return { ok: false, reason: 'Unknown choice' };
    if (o.stare) o = (st.party || []).length < 3 ? Object.assign({}, o, { fight: true }) : Object.assign({}, o, { gold: 15 });   // too few to frighten anyone: it comes to blows; otherwise they back off and drop their toll-pouch
    const keep = !c.road || c.once; // node choices and once-only road events are remembered
    if (keep && st.world.flags['choice_' + choiceId]) return { ok: false, reason: 'Already decided' };
    if (o.gold < 0 && st.inventory.gold < -o.gold) return { ok: false, reason: 'Not enough gold' };
    const changes = [];
    for (const [f, d] of Object.entries(o.standing || {})) changes.push(...S().changeStanding(st, f, d, { reason: c.text.slice(0, 24) }));
    if (o.gold) st.inventory.gold += o.gold;
    for (const [k, n] of Object.entries(o.items || {})) st.inventory.items[k] = (st.inventory.items[k] || 0) + n;
    if (o.flag) st.world.flags[o.flag] = true; if (o.jobFlag) st.world.flags[o.jobFlag] = true;
    for (const [a, b, d, both] of o.relations || []) S().shiftRelation(st, a, b, d, { both });
    const found = o.reveal ? C.revealAround(st, st.world.location, 2) : o.revealNear ? C.revealAround(st, st.world.location, 1) : [];
    if (keep) st.world.flags['choice_' + choiceId] = optionId;
    let fight = false;
    // o.fight: true rolls a road fight; an object names who you fight ({ set } from C.FOE_SETS or C.MONSTER_SETS, or { name, faction, enemies }) and the line that opens it
    const scripted = o.fight && typeof o.fight === 'object' ? o.fight : null;
    if (c.road) { st.world.lastRoadEvent = choiceId; const w = st.world.wander; if (o.fight && w) { const enc = scripted ? wanderFight(st, w.region, 'scripted', { to: w.to, spec: scripted }) : wanderFight(st, w.region, 'fight', { to: w.to }); st.world.wander = Object.assign({}, w, { kind: 'fight', enc, text: (scripted && scripted.text) || 'It turns violent.' }); C.ENCOUNTERS.wander = enc; fight = true; } else st.world.wander = null; }
    else if (scripted) { const at = st.world.location, region = C.areaOf(at), enc = wanderFight(st, region, 'scripted', { to: at, spec: scripted }); enc.objective = scripted.objective || null; enc.reward = { xp: 70 + 14 * enc.rec, gold: 15 + 5 * enc.rec };
      if (keep) delete st.world.flags['choice_' + choiceId];   // a lost or fled fight leaves the place's choice open
      enc.placeChoice = choiceId; enc.placeOpt = optionId; setWander(st, { kind: 'fight', region, from: at, to: at, day: st.world.day, enc, text: scripted.text || 'It comes to blows.' }); fight = true; }
    return { ok: true, changes, found, fight, gold: o.gold || 0 };
  };

  // Enemy builds for an encounter (option id for encounters that let the player pick a side).
  // ---- fight size: enemy count by tier, and how many of your party a map can hold (design/party_slots_and_recruiting.md) ----
  // A map holds as many per side as its smaller spawn list (the sides can be swapped). The tier is 3/4/5/6 by level (S.RULES.fightTiers).
  C.mapCap = mapId => { const m = G().maps && G().maps[mapId]; return m && m.spawns && m.spawns.P && m.spawns.E ? Math.min(m.spawns.P.length, m.spawns.E.length) : 3; };
  C.tierFor = lv => { let n = 3; for (const [from, size] of S().RULES.fightTiers) if ((lv || 1) >= from) n = size; return n; };
  C.partyLimit = (st, mapId) => Math.min(S().fightTier(st), C.mapCap(mapId));
  // A written fight of the standard three enemies fields the tier's size from its recommended level (4 from 11, 5 from 21, 6 from 31), as far as its map has room.
  // The extras copy the written enemies in turn (never the leader or a named character) and get their own kits. A fight flagged `small`, an arena bout and any
  // fight not written with three enemies keeps what it was written with.
  C.scaleEnemies = function (e, o) {
    const list = o.enemies || [];
    if (e.arena || e.small || o.small || list.length !== 3) return list;
    const want = Math.min(C.tierFor(e.rec || 1), C.mapCap(e.map)); if (want <= list.length) return list;
    const ob = o.objective || e.objective || null, lead = ob && ob.type === 'leader' ? (ob.leader || 0) : -1;
    const pool = list.filter((u, i) => i !== lead), out = list.slice();
    for (let i = 0; out.length < want; i++) { const c = Object.assign({}, (pool.length ? pool : list)[i % (pool.length || list.length)]); delete c.name; delete c.keepClass; delete c.skills; delete c.secSkills; out.push(c); }
    return out;
  };
  // Enemy sexes (design/gender_art.md): generic fighters are women about 30% of the time, fixed per encounter, slot and name, so a fighter
  // always looks the same. A sex written on the enemy wins. Arena fighters, bosses ('The ...') and named or titled people get none here:
  // the art then goes by their name (portraits.js), and a named man stays a man.
  C.ENEMY_WOMEN = 30;
  const NAMED = /^The |\b(King|Queen|Lord|Lady|Boy|Girl|Brother|Sister|Father|Mother|Sir|Dame|Archon|Factor|Captain Old Standard|Voss|Crane|Ilvane|Thorne|Marsh|Rook|Vell)\b/;
  const sexHash = s => { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  C.enemySex = function (encId, e, u, i) {
    if (u.sex === 'f' || u.sex === 'm') return u.sex;
    const name = u.name || ''; if ((e && e.arena) || NAMED.test(name)) return undefined;
    if (/(^|[^o])m[ae]n\b/i.test(name) && !/wom[ae]n\b/i.test(name)) return 'm';   // Bowman, Footman: the name says a man
    return sexHash(encId + '|' + i + '|' + name) % 100 < C.ENEMY_WOMEN ? 'f' : 'm';
  };
  // Enemy races. A fighter is of its faction's people, else (bands that answer to no faction) of the people whose land the fight is in;
  // human otherwise. Now and then one is from somewhere else entirely. High and dark elves have no homeland on the map, so they only
  // turn up that way. Creatures and named people are left as they are.
  C.FACTION_RACE = { ironbound: 'dwarf', anvil: 'dwarf', canopy: 'wood_elf', blood_iron: 'orc', ash_speakers: 'orc', ivory: 'high_elf',
    matriarchy: 'dark_elf', cabal: 'dark_elf', envoys: 'dark_elf', bilge_rats: 'goblin', mire_born: 'goblin', crown: 'human', syndicate: 'human', synod: 'human', hearthwatch: 'human', realm: 'human' };
  C.LAND_RACES = { dwarven_holds: ['dwarf'], elven_realms: ['wood_elf'], goblin_fens: ['goblin'], orc_lands: ['orc'], human: ['human'], iceflow: ['human', 'dwarf'] };
  C.RACE_OUTSIDER = 10; // percent, per fighter
  C.enemyRace = function (u, faction, at, roll) {
    if (u.race) return u.race;
    const c = G().classes[u.primary], name = u.name || '';
    if (!c || c.monster || NAMED.test(name) || (C.NAMED && C.NAMED[name])) return undefined;
    const land = C.NODES[at] && C.LAND_RACES[C.NODES[at].region] || ['human'];
    const home = C.FACTION_RACE[faction] || land[Math.floor(roll() * land.length)];
    if (roll() * 100 >= C.RACE_OUTSIDER) return home;
    const other = Object.keys(G().races).filter(r => r !== home);
    return other[Math.floor(roll() * other.length)];
  };
  // where a set fight happens: its dungeon's entrance, or the place it waits at
  const fightPlace = (encId, e) => e.dungeon ? C.DUNGEONS[e.dungeon].parent : Object.keys(C.NODES).find(k => C.NODES[k].encounter === encId || Object.values(C.NODES[k].encounterBy || {}).includes(encId));
  // the same fighter in the same fight is always of the same people
  const raceRoll = seed => { let n = 0; return () => sexHash(seed + '|' + n++) % 1000 / 1000; };
  C.encounterBuilds = function (encId, optionId) {
    const e = C.ENCOUNTERS[encId]; if (!e) return null;
    const o = e.options ? e.options.find(x => x.id === optionId) : e; if (!o) return null;
    return { map: e.map, swap: !!(e.swap || o.swap), name: e.name, rec: e.rec, level: e.rec, objective: o.objective || e.objective || null, reward: o.reward || e.reward, standing: o.standing || null,
      extras: e.extras || null, positions: e.positions || null, closeFoe: !!e.closeFoe, firstStrike: e.firstStrike || null, wounded: e.wounded || 0, partyLimit: e.partyLimit || 0, scatter: e.scatter || 0, // favor fights (favor_fights.js)
      builds: C.scaleEnemies(e, o).map((u, i) => ({ id: 'e' + (i + 1), race: e.arena || e.wander ? u.race : C.enemyRace(u, o.enemyFaction, fightPlace(encId, e), raceRoll(encId + '|' + i + '|' + (u.name || ''))), level: (e.rec || 1) + (u.up || 0), dread: u.dread || 0, name: u.name || G().classes[u.primary].name, sex: C.enemySex(encId, e, u, i), faction: o.enemyFaction, primary: u.primary, secondary: u.secondary || null, passives: u.passives || [],
        gear: LO().cleanGear(u.primary, u.gear || LO().defaultGear(u.primary), u.passives || []) })) };
  };
  // One line for the briefing: how this fight is won.
  C.objectiveText = function (ob, builds) {
    if (!ob || ob.type === 'rout') return 'Defeat every enemy.';
    const lim = ob.limit ? ' Within ' + ob.limit + ' rounds.' : '';
    if (ob.type === 'leader') { const b = (builds || [])[ob.leader || 0]; return 'Defeat ' + (b ? b.name : 'the enemy leader') + ' (marked with a crown).' + lim; }
    if (ob.type === 'survive') return 'Survive ' + ob.turns + ' rounds. Defeating every enemy also wins.';
    if (ob.type === 'reach') return (ob.label ? ob.label + ': ' : '') + 'get a party member onto the marked tile.' + lim;
    if (ob.type === 'hold') return (ob.label ? ob.label + ': ' : '') + 'keep a party member on the marked ground, with no enemy on it, at the start of ' + ob.turns + ' rounds.' + lim;
    return '';
  };
  // Apply the extra campaign results of a won encounter (standing bonus for the chosen side, item drops, free marches defended flag).
  C.applyEncounterResult = function (st, encId, optionId, res) {
    const info = C.encounterBuilds(encId, optionId); if (!info) return { ok: false };
    const out = S().applyBattleResult(st, res, { node: encId === 'wander' ? null : encId, days: encId === 'wander' ? 0 : undefined, gold: info.reward && info.reward.gold, xp: info.reward && info.reward.xp, jp: info.reward && info.reward.jp, rec: info.rec });
    const E = C.ENCOUNTERS[encId]; let dungeon = null;
    if (E && E.placeChoice && res.won) st.world.flags['choice_' + E.placeChoice] = E.placeOpt;   // a place's fight, won: the choice is made
    if (E && E.dungeon) { const D = C.DUNGEONS[E.dungeon], ds = dgState(st, E.dungeon);
      if (res.won) { ds.stage = E.floor; if (E.floor >= D.floors.length) { ds.cleared = true; ds.clearedDay = st.world.day; ds.clears++; dungeon = { id: E.dungeon, floor: E.floor, final: true, respawn: D.respawn || null }; } else dungeon = { id: E.dungeon, floor: E.floor, final: false }; }
      else { ds.stage = 0; dungeon = { id: E.dungeon, floor: E.floor, failed: true }; } }
    if (res.won) { if (E && E.guideFoes && E.guideFoes !== true) st.world.flags[E.guideFoes] = 1; else if (!st.world.flags.g_fight && E && E.guideFoes) st.world.flags.g_collectors = 1; st.world.flags.g_fight = 1; if (E && E.winFlag) st.world.flags[E.winFlag] = true; }
    if (dungeon && dungeon.final) C.lore(st, 'dungeon:' + dungeon.id);
    const proof = E && E.proofFor ? C.proofResult(st, E.proofFor, !!res.won) : null;
    if (res.won) {
      for (const [k, n] of Object.entries((info.reward && info.reward.items) || {})) st.inventory.items[k] = (st.inventory.items[k] || 0) + n;
      for (const [f, d] of Object.entries(info.standing || {})) S().changeStanding(st, f, d, { reason: info.name });
      if (encId === 'marches_defence') { st.world.flags.marches_defended = true; const n = nodeState(st, 'free_marches'); n.owner = 'crown'; n.besieged = false; S().changeStanding(st, 'crown', 30, { reason: 'defended the Marches' }); S().changeStanding(st, 'syndicate', 30, { reason: 'defended the Marches' }); }
    }
    let robbed = 0;   // an ambush that beats you takes a purse: a fixed sum by level, never more than you carry
    if (encId === 'wander' && E && E.ambush && !res.won) { const W = C.WANDER; robbed = Math.min(st.inventory.gold, Math.round((W.robBase + W.robPerLevel * partyLevel(st)) * (C.costMult ? C.costMult(st) : 1))); st.inventory.gold -= robbed; }
    return { ok: true, awards: out, dungeon, proof, robbed };
  };


  // ---- Bestiary: what the party has learned about each creature by fighting it. Seen once = what it is; twice = how it fights; three times = what hurts it. ----
  const FAM = { beast: 'Beast', undead: 'Undead and spirit', elemental: 'Elemental and construct', dragon: 'Dragonkin and horror' };
  const HAB = { dire_wolf: 'Hill meadows and forest edges. Packs follow the wounded.', cave_bear: 'Cold hills and tarns. Dangerous mostly when hungry or cornered.', giant_spider: 'Glass hollows, fords and mist. They like places where travellers stop.',
    ghoul: 'Gallows, battlefields and cairns, wherever the dead are poorly kept.', banshee: 'Burial grounds and pyre-fields; the old griefs that did not end.', bone_archer: 'Old battlefields and barrows, still shooting at a war that ended.',
    fire_elemental: 'Vents, ash and hot springs, wherever the ground is thin.', stone_golem: 'Ruins and old galleries. Built to guard, and it has not been told it can stop.', storm_elemental: 'High towers and bare peaks where lightning gathers.',
    drake_whelp: 'Ash fields and vents. Young drakes hunt alone and sleep on warm stone.', basilisk: 'Sulphur pools and glassy hollows, stone-grey like the rocks it lies on.', maw_horror: 'Fog and the deep places. It is not clear where it comes from.',
    snow_wolf: 'Snowfields and high passes. White on white until it moves.', frost_bear: 'Frozen shelves and tarns, where little else is big enough to eat.', frost_spider: 'Ice hollows. Its webs ring like glass.',
    venom_spider: 'Marsh and rotwood, under anything that drips.', ice_golem: 'Old halls gone to ice. It was built to guard them and the cold has not asked it to stop.', water_elemental: 'Rivers, fords and tarns where the water will not settle.', bog_ooze: 'Standing water and sumps. It takes what sinks.',
    giant_bat: 'Caves, old towers and anywhere dark with a way out above.', scorpion: 'Dry stone and ash, under anything warm.', marsh_crab: 'Fords and reed beds. Mistaken for a rock until it moves.',
    man_eater: 'Glades and marsh edges where nothing else flowers.', acid_ooze: 'Sumps and old workings, wherever something has been leaking.', cave_worm: 'Loose ground under caves and barrows. Listen for it.',
    imp: 'Where someone has been working magic carelessly.', watching_eye: 'Old towers and failed wards. It was put there to watch something.', mimic: 'Ruins and barrows, sitting very still where a chest should be.',
    minotaur: 'Deep quarries and old mazes, alone.', crowned_slime: 'The bottom of the oldest sumps.',
    venom_imp: 'Marsh huts and poisoners cellars.', storm_eye: 'High towers that lightning keeps finding.', iron_mimic: 'Vaults and counting rooms.', gilded_mimic: 'Barrows, among the grave goods.', lava_minotaur: 'The deepest, hottest workings.', ember_crowned_slime: 'Hot springs that have turned foul.',
    shadow_wolf: 'Dead woods where no birds call.', ironhide_bear: 'Old mine country.', vampire_bat: 'Crypts and sealed cellars.', echo_bat: 'Caves that answer twice.', vine_scorpion: 'Overgrown ruins.', sun_scorpion: 'Dry shrines and sun-baked stone.', crystal_crab: 'Flooded workings full of crystal.', pearl_crab: 'Clear pools below old shrines.', nightshade: 'Untended physic gardens.', blood_lily: 'Old battlefields.', grave_worm: 'Barrows and plague pits.', ironjaw_worm: 'The iron seams.', moss_golem: 'Deep groves around fallen walls.', moss_jelly: 'Damp forest hollows.', plague_ghoul: 'Fever villages.', fallen_zealot: 'Burnt chapels.', mad_wisp: 'Where wards have failed.', mourning_dryad: 'Felled and burnt woodland.', venom_archer: 'Sunken outposts.', spellbone_archer: 'Ruined mage towers.', venom_whelp: 'Marsh nests.', shadow_whelp: 'Deep clefts.', void_drake: 'Beneath the oldest ruins.', radiant_drake: 'High peaks that catch first light.', winter_drake: 'The top of a stair in the Frostmarch.', mire_basilisk: 'Black fens.', jade_basilisk: 'Jungle-thick valleys.', void_maw: 'Places where a summoning went wrong.', fungal_maw: 'Rotting deep caves.', storm_imp: 'Ridges in thunder weather.', storm_minotaur: 'High mazes open to storms.', radiant_eye: 'Temples left unattended.', radiant_crowned_slime: 'The pool under a lost shrine.',
    elder_drake: 'Old drakes keep to the hearts of mountains and come out for no one.', barrow_king: 'A crowned dead lord below an old barrow, who has not yet agreed to be dead.' };
  const VIEWS = { beast: { canopy: 'The Wardens say a wild thing is a neighbour, and a starved one a danger. They tame what they can and cull what they must.', crown: 'The Crown pays a bounty on anything that takes a farmer\'s stock.', syndicate: 'The Syndicate buys pelts and asks no questions about the source.' },
    undead: { synod: 'The Synod holds that the unquiet dead are a debt, and sends wardens to lay them to rest.', crown: 'The Crown would prefer rumours of walking dead were not spoken of in market squares.' },
    elemental: { anvil: 'The Guild studies them; some call it science and some call it trespass.', ironbound: 'The Holds say the old guardians were built by their own ancestors, and are not to be broken without cause.' },
    dragon: { crown: 'Crown tax-rolls list a drake as an act of god, not a thing a lord can do anything about.', ironbound: 'Hold-songs call drakes the oldest creditors of the mountain.' } };
  C.BEASTS = {}; Object.entries(G().classes).forEach(([id, c]) => { if (c.monster) C.BEASTS[id] = { id, name: c.name, family: c.family, famName: FAM[c.family], boss: !!c.boss, hab: HAB[id] || '', views: VIEWS[c.family] || {} }; });
  const beastSt = st => (st.world.beasts = st.world.beasts || {});
  // Every monster race and its versions: the bestiary shows one drop-down per race.
  C.BEAST_RACES = [
    { id: 'wolf', name: 'Wolf', of: ['dire_wolf', 'snow_wolf', 'shadow_wolf'] },
    { id: 'bear', name: 'Bear', of: ['cave_bear', 'frost_bear', 'ironhide_bear'] },
    { id: 'spider', name: 'Spider', of: ['giant_spider', 'frost_spider', 'venom_spider'] },
    { id: 'bat', name: 'Bat', of: ['giant_bat', 'vampire_bat', 'echo_bat'] },
    { id: 'scorpion', name: 'Scorpion', of: ['scorpion', 'vine_scorpion', 'sun_scorpion'] },
    { id: 'crab', name: 'Crab', of: ['marsh_crab', 'crystal_crab', 'pearl_crab'] },
    { id: 'man_eater', name: 'Man-Eater Plant', of: ['man_eater', 'nightshade', 'blood_lily'] },
    { id: 'worm', name: 'Cave Worm', of: ['cave_worm', 'grave_worm', 'ironjaw_worm'] },
    { id: 'minotaur', name: 'Minotaur', of: ['minotaur', 'storm_minotaur', 'lava_minotaur'] },
    { id: 'ghoul', name: 'Ghoul', of: ['ghoul', 'plague_ghoul', 'fallen_zealot'] },
    { id: 'banshee', name: 'Banshee', of: ['banshee', 'mad_wisp', 'mourning_dryad'] },
    { id: 'bone_archer', name: 'Bone Archer', of: ['bone_archer', 'venom_archer', 'spellbone_archer'] },
    { id: 'barrow_king', name: 'Barrow King', of: ['barrow_king'] },
    { id: 'elemental', name: 'Elemental', of: ['fire_elemental', 'water_elemental', 'storm_elemental'] },
    { id: 'golem', name: 'Golem', of: ['stone_golem', 'ice_golem', 'moss_golem'] },
    { id: 'whelp', name: 'Drake Whelp', of: ['drake_whelp', 'venom_whelp', 'shadow_whelp'] },
    { id: 'elder_drake', name: 'Elder Drake', of: ['elder_drake', 'void_drake', 'radiant_drake', 'winter_drake'] },
    { id: 'basilisk', name: 'Basilisk', of: ['basilisk', 'mire_basilisk', 'jade_basilisk'] },
    { id: 'maw', name: 'Maw Horror', of: ['maw_horror', 'void_maw', 'fungal_maw'] },
    { id: 'ooze', name: 'Ooze', of: ['bog_ooze', 'acid_ooze', 'moss_jelly'] },
    { id: 'slime', name: 'Crowned Slime', of: ['crowned_slime', 'radiant_crowned_slime', 'ember_crowned_slime'] },
    { id: 'imp', name: 'Imp', of: ['imp', 'storm_imp', 'venom_imp'] },
    { id: 'eye', name: 'Watching Eye', of: ['watching_eye', 'storm_eye', 'radiant_eye'] },
    { id: 'mimic', name: 'Mimic', of: ['mimic', 'iron_mimic', 'gilded_mimic'] },
  ];
  C.beastTier = (st, id) => { const n = (beastSt(st)[id] || {}).n || 0; return n >= 3 ? 3 : n >= 2 ? 2 : n >= 1 ? 1 : 0; };
  C.beastNote = (id, tier) => {
    const c = G().classes[id], B = C.BEASTS[id]; if (!c || !B) return null; const D = G(), t = c.traits || {}, out = { name: c.name, family: B.famName, hab: B.hab, boss: B.boss };
    if (tier >= 2) { out.moves = (c.ab || []).map(a => D.abilities[a].n + ': ' + D.abilities[a].desc); out.views = Object.entries(B.views).map(([f, x]) => ({ faction: f, text: x })); }
    if (tier >= 3) { const w = [], r = [];
      Object.entries(t.elemRes || {}).forEach(([e, v]) => { if (v < 0) w.push(e); else if (v >= 40) r.push(e); });
      const tough = []; if ((t.armor || 0) >= 30) tough.push('Blades barely scratch it.'); else if ((t.armor || 0) >= 15) tough.push('Thick hide: weapons bite less.'); if (t.rangedReduce) tough.push('Arrows lose force against it.'); if (t.pushImmune) tough.push('It cannot be shoved.');
      out.weak = w; out.resist = r; out.tough = tough; }
    return out;
  };
  // Every battle teaches: each monster kind in the fight counts once per battle (win or lose).
  { const prev = C.applyEncounterResult; C.applyEncounterResult = function (st, encId, optionId, res) {
    const out = prev.apply(this, arguments), info = C.encounterBuilds(encId, optionId), seen = new Set(), news = [];
    if (info) info.builds.forEach(b => { if (C.BEASTS[b.primary] && !seen.has(b.primary)) { seen.add(b.primary); const bs = beastSt(st), e = bs[b.primary] || (bs[b.primary] = { n: 0 }), t0 = C.beastTier(st, b.primary); e.n++; const t1 = C.beastTier(st, b.primary); if (t1 > t0) news.push({ id: b.primary, tier: t1 }); } });
    if (news.length) out.bestiary = news; return out; }; }
  C.bestiaryList = st => Object.keys(C.BEASTS).map(id => ({ id, tier: C.beastTier(st, id), note: C.beastNote(id, C.beastTier(st, id)) })).filter(x => x.tier > 0);

  // Monster quests: the wild comes to the village's door.
  Object.assign(C.JOBS, {
    bear_tarn: { name: 'The Bear at the Tarn', giver: 'general', at: 'elk_meadow', after: null, offer: 'A herdsman holds up a torn bell. "A bear took the lead ewe from the high pasture and the flock won\'t graze. It lairs near Snowmelt Tarn. It had a wolf with it, if you can believe that."',
      steps: [{ text: 'Drive the bear from Snowmelt Tarn', flag: 'job_bear_won' }], done: 'The flock grazes again. The herdsman gives you a fleece-lined cloak and what coin the village can spare.', reward: { gold: 70, standing: { canopy: 10 } } },
    gallows_ghouls: { name: 'What Walks at Gallows Hill', giver: 'general', at: 'hobbs_reach', after: null, offer: 'The reeve of Hobb\'s Reach will not meet your eye. "Graves have been opened at Gallows Hill. Not dug. Opened, from inside. We pay for the burying and the burying doesn\'t hold."',
      steps: [{ text: 'Put down whatever haunts Gallows Hill', flag: 'job_ghouls_won' }], done: 'The reeve has the hill blessed and the graves filled. A Synod warden thanks you, quietly.', reward: { gold: 80, standing: { synod: 15, crown: 5 } } },
    bat_tower: { name: 'Wings in the Tower', giver: 'general', at: 'harrow_farms', after: null, offer: 'A farm widow has a lamb in her arms with two neat holes in it. "They come down from the Signal Tower at dusk. The watch won\'t climb it any more. If the lambing goes, we go."',
      steps: [{ text: 'Clear the roost at Signal Tower', flag: 'job_bat_tower_won' }], done: 'The widow counts her lambs twice and finds them all. The watch climbs the tower again.', reward: { gold: 70, standing: { crown: 10 } } },
    scorpion_rest: { name: 'Under the Bedrolls', giver: 'general', at: 'lamplighters_rest', after: null, offer: 'The lamplighter shakes out her boot before she puts it on. "They breed in the Pyre Field, and the road to Vol\'Dun runs right past. Two lamp crews won\'t go out. Unlit roads kill people."',
      steps: [{ text: 'Burn out the scorpion nest at the Pyre Field', flag: 'job_scorpion_rest_won' }], done: 'The lamps are lit along the whole road that evening.', reward: { gold: 80, standing: { crown: 5, synod: 5 } } },
    imp_marsh: { name: 'Little Thieves', giver: 'general', at: 'rendfield', after: null, offer: 'An orc net-maker spits into the fire. "Somebody was playing with magic out in Redmarch and left the door open. Now my needles walk off, my stores sour, and yesterday one of them bit the baby."',
      steps: [{ text: 'Chase the imps out of Redmarch', flag: 'job_imp_marsh_won' }], done: 'The net-maker gets most of her needles back. The baby is mending.', reward: { gold: 75, standing: { syndicate: 5, canopy: 5 } } },
    bloom_glade: { name: 'The Sweet-Smelling Glade', giver: 'general', at: 'wayfarers_rest', after: null, offer: 'A herb-seller sets down an empty basket. "My sister went to Dewfall Glade for flowers. She said it had never smelled so good. That was two days ago. Please."',
      steps: [{ text: 'Cut down what grows in Dewfall Glade', flag: 'job_bloom_glade_won' }], done: 'You find the sister asleep and tangled, but alive. The herb-seller cannot stop thanking you.', reward: { gold: 85, standing: { canopy: 12 } } },
    crab_salt: { name: 'Rocks in the Salt Pans', giver: 'general', at: 'stilthollow', after: null, offer: 'A goblin salter holds up a shovel snapped clean in two. "The rocks in the Saltmere stood up. The counting house still wants its salt on quarter day, and it takes boats when it doesn\'t get it."',
      steps: [{ text: 'Break the crabs at the Saltmere', flag: 'job_crab_salt_won' }], done: 'The salt is raked in time, and the salter keeps her boat.', reward: { gold: 90, standing: { syndicate: 10 } } },
    ooze_quarry: { name: 'What Leaked Out', giver: 'general', at: 'reed_village', after: null, offer: 'A reed cutter shows you his boots, eaten through at the toes. "Something was tipped into Quicklime Isle and it got up. It\'s coming along the channel toward our wells. A day or two, no more."',
      steps: [{ text: 'Stop the oozes on Quicklime Isle', flag: 'job_ooze_quarry_won' }], done: 'The wells stay sweet. The village argues about who tipped what, loudly and safely.', reward: { gold: 100, standing: { anvil: 10 } } },
    mimic_cairn: { name: 'The Bargeman\'s Chest', giver: 'general', at: 'brassbell', after: null, offer: 'A barge master will not look you in the eye. "There\'s a chest at the Bargeman\'s Cairn. My mate went to open it. It opened first. I ran, and I want him to have been the last."',
      steps: [{ text: 'Deal with the chest at the Bargeman\'s Cairn', flag: 'job_mimic_cairn_won' }], done: 'The barge master stands at the cairn a long while, then pays you without counting.', reward: { gold: 130, standing: { syndicate: 10 } } },
    worm_sump: { name: 'The Ground Under Marshlight', giver: 'general', at: 'marshlight', after: null, offer: 'A bowl of water on the table shivers. The goblin elder watches it. "That\'s them, digging from the Sump. The stilts on the east side are already leaning. When the houses go, they go at night."',
      steps: [{ text: 'Kill the worms in the Sump', flag: 'job_worm_sump_won' }], done: 'The bowl on the elder\'s table lies still. Nobody has to move house.', reward: { gold: 140, standing: { ironbound: 5, syndicate: 5 } } },
    eye_hollow: { name: 'It Never Blinks', giver: 'general', at: 'bellows_gate', after: null, offer: 'A glassworker keeps his back to the wall. "Someone set it to guard the Hollow and never came back to call it off. It follows our gatherers home. One hasn\'t slept since, and another walked back to it."',
      steps: [{ text: 'Put out the eyes over Glass Hollow', flag: 'job_eye_hollow_won' }], done: 'The gatherer sleeps. The glassworks sends you what it can spare, and more.', reward: { gold: 160, standing: { anvil: 8, canopy: 8 } } },
    ember_crown: { name: 'The Ember Crown', giver: 'general', at: 'stilthollow', after: null, minLv: 11, offer: 'A salt carter shows you his blistered hands. "The springs have gone foul and hot. Something fat and burning sits in the biggest pool with a crown on it. We can\'t draw salt there, and we eat what the salt buys."',
      steps: [{ text: 'Put out the thing in Sulphur Springs', flag: 'job_ember_crown_won' }], done: 'The springs cool. The salt carts are running again.', reward: { gold: 260, standing: { syndicate: 10 } } },
    molten_horns: { name: 'The Molten Horns', giver: 'general', at: 'cinder_ford', after: null, minLv: 13, offer: 'An orc smelter holds a burnt arm close. "We broke into an old gallery and woke the thing in it. It runs like a bull and drips like a furnace door. Three of my crew stayed to hold it, and nobody has gone back for them."',
      steps: [{ text: 'Kill the bull in Rust Run', flag: 'job_molten_horns_won' }], done: 'The smelter goes down with you to bring his crew up. The workings open again.', reward: { gold: 300, standing: { anvil: 10 } } },
    thunder_bull: { name: 'The Thunder Bull', giver: 'general', at: 'crownwatch_inn', after: null, minLv: 15, offer: 'A beacon keeper cannot stop shaking. "It comes up with the weather. It bellows and the sky answers, and the beacon has been dark since. If that hill stays dark, nobody will know when trouble is coming."',
      steps: [{ text: 'Win back Beacon Hill', flag: 'job_thunder_bull_won' }], done: 'The keeper lights the beacon with her own hands. It burns every night again.', reward: { gold: 340, standing: { crown: 12 } } },
    shrine_pool: { name: 'The Shrine Pool', giver: 'general', at: 'sylvan_watch', after: null, minLv: 17, offer: 'A wood elf holds out a row of pilgrims\' shoes. "The shrine pool under the roots has stood up. It shines so you cannot look at it. They think it is a blessing, and they keep walking into it."',
      steps: [{ text: 'Still the shrine pool in the Elderwood', flag: 'job_shrine_pool_won' }], done: 'The pool lies flat and dim. The pilgrims drink from it and walk home.', reward: { gold: 380, standing: { canopy: 12 } } },
    old_creditor: { name: 'The Old Creditor', giver: 'general', at: 'ironforge', after: null, minLv: 19, offer: 'An old Hold singer will not sit down. "My grandmother sang that the mountain has a creditor, and that it sleeps until it\'s owed. It\'s awake. The lower halls feel it turn over at night, and they\'re packing their children\'s things."',
      steps: [{ text: 'Face the drake on Brazier Peak', flag: 'job_old_creditor_won' }], done: 'The mountain is still. The lower halls unpack.', reward: { gold: 450, standing: { ironbound: 15 } } },
    dawn_drake: { name: 'The Dawn Drake', giver: 'general', at: 'barge_landing', after: null, minLv: 21, offer: 'A shepherd\'s eyes are still sore. "I looked up at sunrise and there were two suns, and one had wings. It has taken the high flock. My neighbours are next, and they have nowhere else to graze."',
      steps: [{ text: 'Bring down the drake on Greycrown Peak', flag: 'job_dawn_drake_won' }], done: 'Sunrise on the peak is only sunrise again.', reward: { gold: 500, standing: { syndicate: 12 } } },
    deep_drake: { name: 'The Deep Drake', giver: 'general', at: 'low_winter_court', after: null, minLv: 23, offer: 'A scholar with ink to her elbows speaks quietly. "Something was sealed under Bone Bridge before anyone wrote things down. It\'s cracking the seal from below. I went to measure it and came back without my own shadow for a day."',
      steps: [{ text: 'Stop what is rising at Bone Bridge', flag: 'job_deep_drake_won' }], done: 'The cracks close. Shadows fall where they should.', reward: { gold: 550, standing: { canopy: 8, syndicate: 8 } } }
  });
  C.ENCOUNTERS.gq_bear = { name: 'The Bear at Snowmelt Tarn', map: 'classic_ridge', rec: 4, enemyFaction: 'wild', once: true, job: 'bear_tarn', winFlag: 'job_bear_won', enemies: [{ primary: 'cave_bear', name: 'Tarn Bear' }, { primary: 'dire_wolf', name: 'Starving Wolf' }], reward: { xp: 90, gold: 20 } };
  C.ENCOUNTERS.gq_ghouls = { name: 'Gallows Hill ghouls', map: 'gallows_hill', rec: 4, enemyFaction: 'wild', once: true, job: 'gallows_ghouls', winFlag: 'job_ghouls_won', enemies: [{ primary: 'ghoul', name: 'Gallows Ghoul' }, { primary: 'ghoul', name: 'Gallows Ghoul' }, { primary: 'bone_archer', name: 'Hanged Archer' }], reward: { xp: 100, gold: 25 } };
  C.NODES.snowmelt_tarn.encounter = 'gq_bear'; C.NODES.gallows_hill.encounter = 'gq_ghouls';
  C.ENCOUNTERS.gq_bats = { name: 'Wings in the Tower', map: 'signal_tower', rec: 4, enemyFaction: 'wild', once: true, job: 'bat_tower', winFlag: 'job_bat_tower_won', enemies: [{ primary: 'giant_bat', name: 'Tower Bat' }, { primary: 'giant_bat', name: 'Tower Bat' }, { primary: 'echo_bat', name: 'Screaming Bat' }], reward: { xp: 90, gold: 20 } };
  C.ENCOUNTERS.gq_scorpions = { name: 'Under the Bedrolls', map: 'pyre_field', rec: 5, enemyFaction: 'wild', once: true, job: 'scorpion_rest', winFlag: 'job_scorpion_rest_won', enemies: [{ primary: 'scorpion', name: 'Ash Scorpion' }, { primary: 'scorpion', name: 'Ash Scorpion' }, { primary: 'sun_scorpion', name: 'Sun Scorpion' }], reward: { xp: 105, gold: 25 } };
  C.ENCOUNTERS.gq_imps = { name: 'Little Thieves', map: 'reed_marsh', rec: 4, enemyFaction: 'wild', once: true, job: 'imp_marsh', winFlag: 'job_imp_marsh_won', enemies: [{ primary: 'imp', name: 'Imp' }, { primary: 'venom_imp', name: 'Venom Imp' }, { primary: 'imp', name: 'Imp' }], reward: { xp: 90, gold: 20 } };
  C.ENCOUNTERS.gq_bloom = { name: 'The Sweet-Smelling Glade', map: 'dewfall_glade', rec: 5, enemyFaction: 'wild', once: true, job: 'bloom_glade', winFlag: 'job_bloom_glade_won', enemies: [{ primary: 'man_eater', name: 'Man-Eater' }, { primary: 'man_eater', name: 'Man-Eater' }, { primary: 'nightshade', name: 'Nightshade' }], reward: { xp: 105, gold: 25 } };
  C.ENCOUNTERS.gq_crabs = { name: 'Rocks in the Salt Pans', map: 'saltmere', rec: 6, enemyFaction: 'wild', once: true, job: 'crab_salt', winFlag: 'job_crab_salt_won', enemies: [{ primary: 'marsh_crab', name: 'Pan Crab' }, { primary: 'crystal_crab', name: 'Crystal Crab' }, { primary: 'marsh_crab', name: 'Pan Crab' }], reward: { xp: 120, gold: 30 } };
  C.ENCOUNTERS.gq_ooze = { name: 'What Leaked Out', map: 'quicklime_pits', rec: 7, enemyFaction: 'wild', once: true, job: 'ooze_quarry', winFlag: 'job_ooze_quarry_won', enemies: [{ primary: 'bog_ooze', name: 'Bog Ooze' }, { primary: 'acid_ooze', name: 'Acid Ooze' }, { primary: 'acid_ooze', name: 'Acid Ooze' }], reward: { xp: 135, gold: 35 } };
  C.ENCOUNTERS.gq_mimic = { name: 'The Bargeman\'s Chest', map: 'bargemans_cairn', rec: 8, enemyFaction: 'wild', once: true, job: 'mimic_cairn', winFlag: 'job_mimic_cairn_won', enemies: [{ primary: 'mimic', name: 'The Chest' }, { primary: 'gilded_mimic', name: 'Gilded Chest' }, { primary: 'mimic', name: 'Strongbox' }], reward: { xp: 150, gold: 40 } };
  C.ENCOUNTERS.gq_worms = { name: 'The Ground Under Marshlight', map: 'the_sump', rec: 9, enemyFaction: 'wild', once: true, job: 'worm_sump', winFlag: 'job_worm_sump_won', enemies: [{ primary: 'cave_worm', name: 'Cave Worm' }, { primary: 'cave_worm', name: 'Cave Worm' }, { primary: 'grave_worm', name: 'Grave Worm' }], reward: { xp: 165, gold: 45 } };
  C.ENCOUNTERS.gq_eyes = { name: 'It Never Blinks', map: 'glass_hollow', rec: 10, enemyFaction: 'wild', once: true, job: 'eye_hollow', winFlag: 'job_eye_hollow_won', enemies: [{ primary: 'watching_eye', name: 'Watching Eye' }, { primary: 'radiant_eye', name: 'Radiant Eye' }, { primary: 'watching_eye', name: 'Watching Eye' }], reward: { xp: 180, gold: 50 } };
  C.NODES.signal_tower.encounter = 'gq_bats'; C.NODES.pyre_field.encounter = 'gq_scorpions'; C.NODES.reed_marsh.encounter = 'gq_imps'; C.NODES.dewfall_glade.encounter = 'gq_bloom'; C.NODES.saltmere.encounter = 'gq_crabs'; C.NODES.quicklime_pits.encounter = 'gq_ooze'; C.NODES.bargemans_cairn.encounter = 'gq_mimic'; C.NODES.the_sump.encounter = 'gq_worms'; C.NODES.glass_hollow.encounter = 'gq_eyes';

  C.ENCOUNTERS.gq_ember_crown = { name: 'The Ember Crown', map: 'sulphur_springs', rec: 13, enemyFaction: 'wild', once: true, small: true, job: 'ember_crown', winFlag: 'job_ember_crown_won', objective: { type: 'leader', leader: 0 },
    enemies: [{ primary: 'ember_crowned_slime', name: 'The Ember Crown' }, { primary: 'acid_ooze', name: 'Acid Ooze' }, { primary: 'acid_ooze', name: 'Acid Ooze' }], reward: { xp: 372, gold: 104 } };
  C.ENCOUNTERS.gq_molten_horns = { name: 'The Molten Horns', map: 'molten_run', rec: 15, enemyFaction: 'wild', once: true, small: true, job: 'molten_horns', winFlag: 'job_molten_horns_won', objective: { type: 'leader', leader: 0 },
    enemies: [{ primary: 'lava_minotaur', name: 'The Molten Horns' }, { primary: 'fire_elemental', name: 'Ember Elemental' }, { primary: 'fire_elemental', name: 'Ember Elemental' }], reward: { xp: 420, gold: 120 } };
  C.ENCOUNTERS.gq_thunder_bull = { name: 'The Thunder Bull', map: 'beacon_hill', rec: 17, enemyFaction: 'wild', once: true, small: true, job: 'thunder_bull', winFlag: 'job_thunder_bull_won', objective: { type: 'leader', leader: 0 },
    enemies: [{ primary: 'storm_minotaur', name: 'The Thunder Bull' }, { primary: 'storm_imp', name: 'Storm Imp' }, { primary: 'storm_imp', name: 'Storm Imp' }], reward: { xp: 468, gold: 136 } };
  C.ENCOUNTERS.gq_shrine_pool = { name: 'The Shrine Pool', map: 'elderwood', rec: 19, enemyFaction: 'wild', once: true, small: true, job: 'shrine_pool', winFlag: 'job_shrine_pool_won', objective: { type: 'leader', leader: 0 },
    enemies: [{ primary: 'radiant_crowned_slime', name: 'The Shrine Pool' }, { primary: 'radiant_eye', name: 'Radiant Eye' }, { primary: 'radiant_eye', name: 'Radiant Eye' }], reward: { xp: 516, gold: 152 } };
  C.ENCOUNTERS.gq_old_creditor = { name: 'The Old Creditor', map: 'brazier_peak', rec: 21, enemyFaction: 'wild', once: true, small: true, job: 'old_creditor', winFlag: 'job_old_creditor_won', objective: { type: 'leader', leader: 0 },
    enemies: [{ primary: 'elder_drake', name: 'The Old Creditor' }, { primary: 'drake_whelp', name: 'Ash Drake' }, { primary: 'drake_whelp', name: 'Ash Drake' }], reward: { xp: 564, gold: 168 } };
  C.ENCOUNTERS.gq_dawn_drake = { name: 'The Dawn Drake', map: 'greycrown_peak', rec: 23, enemyFaction: 'wild', once: true, small: true, job: 'dawn_drake', winFlag: 'job_dawn_drake_won', objective: { type: 'leader', leader: 0 },
    enemies: [{ primary: 'radiant_drake', name: 'The Dawn Drake' }, { primary: 'drake_whelp', name: 'Peak Drake' }, { primary: 'drake_whelp', name: 'Peak Drake' }], reward: { xp: 612, gold: 184 } };
  C.ENCOUNTERS.gq_deep_drake = { name: 'The Deep Drake', map: 'bone_bridge', rec: 25, enemyFaction: 'wild', once: true, small: true, job: 'deep_drake', winFlag: 'job_deep_drake_won', objective: { type: 'leader', leader: 0 },
    enemies: [{ primary: 'void_drake', name: 'The Deep Drake' }, { primary: 'shadow_whelp', name: 'Shadow Whelp' }, { primary: 'shadow_whelp', name: 'Shadow Whelp' }], reward: { xp: 660, gold: 200 } };
  C.NODES.sulphur_springs.encounter = 'gq_ember_crown'; C.NODES.molten_run.encounter = 'gq_molten_horns'; C.NODES.beacon_hill.encounter = 'gq_thunder_bull'; C.NODES.elderwood.encounter = 'gq_shrine_pool'; C.NODES.brazier_peak.encounter = 'gq_old_creditor'; C.NODES.greycrown_peak.encounter = 'gq_dawn_drake'; C.NODES.bone_bridge.encounter = 'gq_deep_drake';
  // Data checks: graph symmetry, legal enemies, valid maps, shops, starts, events. Returns a list of problems (empty = fine).
  C.validate = function () {
    const p = [], D = G();
    for (const [id, n] of Object.entries(C.NODES)) {
      if (!n.pos || n.pos[0] < 0 || n.pos[0] > 1 || n.pos[1] < 0 || n.pos[1] > 1) p.push(id + ': bad position');
      for (const [to, d] of Object.entries(n.links)) { if (!C.NODES[to]) p.push(id + ' links to unknown ' + to); else if (C.NODES[to].links[id] !== d) p.push(id + '<->' + to + ' links are not symmetric'); }
      if (n.faction && !D.factions[n.faction]) p.push(id + ': unknown faction');
      if (!C.isOwnerId(C.defaultOwner(id))) p.push(id + ': unknown owner ' + C.defaultOwner(id));
      [n.encounter].concat(Object.values(n.encounterBy || {})).forEach(x => { if (x && !C.ENCOUNTERS[x]) p.push(id + ': unknown encounter'); });
      if (n.choice && !C.CHOICES[n.choice]) p.push(id + ': unknown choice');
      (n.shop || []).forEach(g => { if (!D.gear[g]) p.push(id + ': unknown shop item ' + g); else if (!D.gear[g].price) p.push(id + ': shop item without a price ' + g); });
    }
    const unit = (where, u) => { const c = D.classes[u.primary]; if (!c || (c.selectable === false && !c.monster)) p.push(where + ': illegal class ' + u.primary); };
    const checkObj = (where, e, o) => { const ob = o.objective || e.objective; if (!ob) return;
      if (!['rout', 'leader', 'survive', 'reach', 'hold'].includes(ob.type)) { p.push(where + ': unknown objective ' + ob.type); return; }
      if ((ob.type === 'survive' || ob.type === 'hold') && !(ob.turns > 0)) p.push(where + ': ' + ob.type + ' needs turns');
      if (ob.type === 'leader' && !(ob.leader >= 0 && ob.leader < (o.enemies || []).length)) p.push(where + ': leader index out of range');
      if ((ob.type === 'reach' || ob.type === 'hold') && !ob.tiles && !['centre', 'enemy_camp', 'player_camp'].includes(ob.zone)) p.push(where + ': needs a zone or tiles');
      if (ob.limit !== undefined && !(ob.limit > 0)) p.push(where + ': bad round limit'); };
    const checkEnc = (where, o) => { if (!o.enemies || !o.enemies.length || o.enemies.length > (o.scatter ? 12 : o.dungeon ? 6 : 3)) p.push(where + ': needs 1-3 enemies (a dungeon floor up to 6)'); (o.enemies || []).forEach(u => unit(where, u)); if (o.enemyFaction !== 'outlaws' && o.enemyFaction !== 'wild' && !D.factions[o.enemyFaction]) p.push(where + ': unknown enemy faction');
      for (const g of Object.keys((o.reward && o.reward.items) || {})) if (!D.gear[g]) p.push(where + ': unknown reward item ' + g);
      for (const f of Object.keys(o.standing || {})) if (!D.factions[f]) p.push(where + ': unknown standing faction ' + f); };
    for (const [id, e] of Object.entries(C.ENCOUNTERS)) {
      if (!D.maps[e.map]) p.push(id + ': unknown map ' + e.map);
      if (e.options) e.options.forEach(o => { checkEnc(id + '/' + o.id, o); checkObj(id + '/' + o.id, e, o); }); else { checkEnc(id, e); checkObj(id, e, e); }
    }
    for (const [id, e] of Object.entries(C.ENCOUNTERS)) if (e.map && !G().maps[e.map]) p.push('encounter ' + id + ': unknown map ' + e.map);
    for (const [id, n] of Object.entries(C.NODES)) if (n.type === 'zone' && !G().maps[id]) p.push('zone ' + id + ' has no battle map');
    Object.entries(C.REGION_POOL).forEach(([r, t]) => { if (Object.values(G().maps).filter(m => m.pool === t).length < 2) p.push('region ' + r + ': fewer than two road maps in pool ' + t); });
    Object.entries(C.LORE_ON).forEach(([ev, ids]) => ids.forEach(i => { if (!C.LORE[i]) p.push('lore trigger ' + ev + ': unknown entry ' + i); }));
    Object.values(C.LORE).forEach(e => { if (!D.factions[e.faction]) p.push('lore ' + e.id + ': unknown faction'); if (e.follow && (!C.NODES[e.follow.visit] || (e.follow.gives && !C.LORE[e.follow.gives]))) p.push('lore ' + e.id + ': bad follow-up'); if (e.truth === false && !e.falseText) p.push('lore ' + e.id + ': false rumour needs falseText'); });
    Object.entries(C.INFORMANTS).forEach(([k, i]) => { if (!C.NODES[i.at] || !C.LORE[i.evidence] || !C.LORE[i.proof] || !C.SECRETS[i.sid]) p.push('informant ' + k + ': bad data'); });
    Object.entries(C.SECRETS).forEach(([k, x]) => { if (!C.LORE[x.proof] || !D.factions[x.faction] || !D.factions[x.rival]) p.push('secret ' + k + ': bad data'); x.squad.forEach(sq => sq.forEach(u => { const c = D.classes[u.primary]; if (!c || c.selectable === false) p.push('secret ' + k + ': illegal class ' + u.primary); })); });
    Object.entries(C.NPCS).forEach(([k, n]) => n.route.forEach(r => { if (!C.NODES[r]) p.push('npc ' + k + ': unknown place ' + r); }));
    Object.entries(C.ENCOUNTERS).forEach(([k, e]) => { if (e.job && !C.JOBS[e.job]) p.push('encounter ' + k + ': unknown job ' + e.job); });
    for (const [id, j] of Object.entries(C.JOBS)) { if (!C.NODES[j.at]) p.push('job ' + id + ': unknown place ' + j.at); if (j.after && !C.JOBS[j.after]) p.push('job ' + id + ': unknown prerequisite'); if (j.giver !== 'general' && !D.factions[j.giver]) p.push('job ' + id + ': unknown giver'); (j.steps || []).forEach(x => { if (x.visit && !C.NODES[x.visit]) p.push('job ' + id + ': unknown visit ' + x.visit); if (x.tavern && !C.hasTavern(x.tavern)) p.push('job ' + id + ': no tavern at ' + x.tavern); if (x.clear && !C.DUNGEONS[x.clear]) p.push('job ' + id + ': unknown dungeon ' + x.clear); if (x.flag && !Object.values(C.ENCOUNTERS).some(e => e.winFlag === x.flag) && !Object.values(C.CHOICES).some(c => (c.options || []).some(o => o.jobFlag === x.flag))) p.push('job ' + id + ': nothing sets flag ' + x.flag); }); Object.keys((j.reward || {}).standing || {}).forEach(f => { if (!D.factions[f]) p.push('job ' + id + ': unknown standing faction ' + f); }); ((j.reward || {}).reveal || []).forEach(d => { if (!C.NODES[d] || !C.NODES[d].hidden) p.push('job ' + id + ': reveal target not hidden ' + d); }); }
    for (const [id, c] of Object.entries(C.CHOICES)) for (const o of c.options) { for (const f of Object.keys(o.standing || {})) if (!D.factions[f]) p.push(id + '/' + o.id + ': unknown faction'); for (const [a, b] of o.relations || []) if (!D.factions[a] || !D.factions[b]) p.push(id + '/' + o.id + ': unknown relation faction'); }
    for (const [r, t] of Object.entries(C.STARTS)) {
      if (!D.races[r]) p.push('start ' + r + ': unknown race'); if (!C.NODES[t.location]) p.push('start ' + r + ': unknown location');
      t.discovered.forEach(n => { if (!C.NODES[n]) p.push('start ' + r + ': unknown node ' + n); });
      Object.keys(t.standing).forEach(f => { if (!D.factions[f]) p.push('start ' + r + ': unknown faction ' + f); });
      t.recruits.forEach(u => unit('start ' + r, u));
      if (D.races[r] && D.races[r].home !== t.location && !t.crossroads) p.push('start ' + r + ': location differs from the race home');
    }
    for (const [r, g] of Object.entries(C.REGIONS)) { if (!(g.danger >= 0 && g.danger <= 3)) p.push('region ' + r + ': bad danger'); if (g.faction && !D.factions[g.faction]) p.push('region ' + r + ': unknown faction'); }
    for (const [id, n] of Object.entries(C.NODES)) if (!C.REGIONS[n.region]) p.push(id + ': unknown region ' + n.region);
    C.EDGES.forEach(([a, b, d]) => { if (!C.NODES[a] || !C.NODES[b]) p.push('edge ' + a + '-' + b + ': unknown node'); if (!(d >= 1 && d <= 5)) p.push('edge ' + a + '-' + b + ': bad days'); });
    const sets = C.FOE_SETS.concat(C.MONSTER_SETS).map(x => [x.id, x]).concat(Object.entries(C.PATROLS));
    sets.forEach(([id, x]) => { (x.enemies || []).forEach(u => unit('foe ' + id, u)); if (!x.enemies || x.enemies.length < 1 || x.enemies.length > 3) p.push('foe ' + id + ': needs 1-3 enemies'); if (x.faction && x.faction !== 'outlaws' && x.faction !== 'wild' && !D.factions[x.faction]) p.push('foe ' + id + ': unknown faction'); (x.regions || []).forEach(r => { if (!C.REGIONS[r] && !C.AREAS[r]) p.push('foe ' + id + ': unknown region ' + r); }); (x.zones || []).forEach(z => { if (!C.NODES[z] || C.NODES[z].type !== 'zone') p.push('foe ' + id + ': unknown zone ' + z); }); });
    for (const f of Object.keys(C.PATROLS)) if (!D.factions[f]) p.push('patrol ' + f + ': unknown faction');
    for (const [id, d] of Object.entries(C.DUNGEONS)) { const n = C.NODES[id]; if (!n) { p.push('dungeon ' + id + ': no node'); continue; } if (!C.NODES[d.parent] || !n.links[d.parent]) p.push('dungeon ' + id + ': not linked to its parent'); if (Object.keys(n.links).length !== 1) p.push('dungeon ' + id + ': should be a leaf');
      if (!d.floors.length || !d.floors[d.floors.length - 1].boss) p.push('dungeon ' + id + ': last floor must be a boss'); if (d.faction && !D.factions[d.faction]) p.push('dungeon ' + id + ': unknown faction'); if (d.hidden && !d.reveal) p.push('dungeon ' + id + ': hidden needs a reveal rule'); }
    for (const [id, n] of Object.entries(C.NODES)) if (n.type === 'zone' && !(n.danger >= 0 && n.danger <= 3)) p.push(id + ': zone needs danger 0-3');
    for (const [id, c] of Object.entries(C.CHOICES)) if (c.road) { (c.regions || []).forEach(r => { if (!C.REGIONS[r] && !C.AREAS[r]) p.push(id + ': unknown region ' + r); }); if (!c.options.some(o => !o.gold || o.gold >= 0)) p.push(id + ': every option costs gold, so a broke party is stuck'); }
    // every node reachable from every start
    for (const [r, t] of Object.entries(C.STARTS)) { const seen = new Set([t.location]), q = [t.location]; while (q.length) { const x = q.pop(); for (const y of Object.keys(C.NODES[x].links)) if (!seen.has(y)) { seen.add(y); q.push(y); } } if (seen.size !== Object.keys(C.NODES).length) p.push('start ' + r + ': not every node is reachable'); }
    return p;
  };

  window.GAME_CAMPAIGN = C;
  delete window.__CAMPAIGN_PARTS;
})();
