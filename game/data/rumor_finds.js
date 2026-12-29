/* Things that come from tavern rumours (design/rumor_finds.md): the Named Beast, the Battlefield Dead (phase 1), the Wrong Cart and the Torn Map (phase 2).
   - A "find" is a thing at a place that was talked about over a cup: it is marked on the map, kept in the Journal, and gone after a while.
   - The Named Beast: a Dread creature with a name and its pack. Killing it pays well and gives an accessory. A lost fight leaves it where it is.
   - The Battlefield Dead: only talked of near a place where an attack was settled lately. Lay them to rest (a fight, and both sides think better
     of you) or strip them (gold, and both sides think worse). The player is never told what brings a rumour up (user, 2026-12-29).
   - The Wrong Cart: a rich cart with careless guards, for a few days. Rob it, guard it or warn its captain. One in three is bait for robbers, and the
     only sign of it is a detail in the middle of the card's words (CART_LOOK: honest, then bait); the briefing must not give it away, so the strongbox is paid after the fight.
   - The Torn Map: a piece is handed over with the rumour, the next two wait at two more taverns (f.stops), and the whole map marks a cache. f.at is always the next stop.
   State: st.world.finds = { seq, list: [{ id, kind, at, day, until, map, ... }], next: { beast: day }, names: [names used], fields: [{ at, by, on, day, told? }] }, made on first use.
   Needs hunts.js (C.huntRumour is where a tavern visit asks), relations.js (the daily tick), attacks.js (calls C.onBattlefield), gear_tiers.js. */
(function () {
  function go() {
    const C = window.GAME_CAMPAIGN, S = window.GAME_SAVE, D = window.GAME_DATA;
    if (!C || !S || !D || !C.huntRumour || !C.relTick || !C.relNews || !C.attackSettle || !C.deed || !C.rollSquad || !C.GOLD || !C.ATTACK || !C.tavernVisit || !C.tvName || !D.gearTiers || C.FINDS) return false;
    const F = C.FINDS = {
      reach: 6,                                                                   // roads from the tavern
      beast: { odds: 0.08, minLv: 4, days: 24, quiet: 20, up: 2, pay: 2 },        // days it stays, days before another is talked of
      dead: { odds: 0.25, minLv: 3, after: 4, within: 60, days: 30, rest: 20, strip: -10, gold: 1.5, maps: ['muster_field', 'hollow_fields', 'warbanner_hill'] },
      cart: { odds: 0.08, minLv: 3, days: 8, quiet: 25, reach: 3, bait: 1 / 3, box: 2.5, guard: 1.25, warn: 0.4, rob: -15, thanks: 15, word: 8 },
      map: { odds: 0.06, minLv: 2, days: 120, quiet: 40, rivals: 0.5, gold: 2.5, share: 1 }
    };
    // by race of creature (C.BEAST_RACES): the names it can carry, and what a drinker says. {n} the name, {p} the place.
    const BEASTS = C.FIND_BEASTS = {
      wolf: { names: ['Old Greyjaw', 'Lantern-Eye'], say: 'We had forty ewes at midsummer. {n} left us six. It dens by {p} just now, and it don\'t run from dogs. Dogs run from it.' },
      bear: { names: ['Barrel-Breaker', 'Mother Thunder'], say: 'You hear {n} before you see it. Me brother heard it, up by {p}. Three men it took to carry him home, and he weren\'t a big man.' },
      spider: { names: ['Grandmother Silk', 'Nine-Legs'], say: 'There\'s a whole ox hung in the trees by {p}, wrapped neat as a parcel. That\'s {n}\'s larder, that is. I didn\'t stop to see what else was in it.' },
      ghoul: { names: ['The Sexton', 'Gravel-Tooth'], say: 'Somebody\'s been opening graves by {p}, and it ain\'t for the rings. {n}, they call it. It fills the holes back in after. That\'s what I can\'t stomach.' },
      bat: { names: ['Night Rag', 'The Chimney Ghost'], say: 'Thought it were washing blown off a line. Then it folded up and looked at me. {n}, that was, and it roosts by {p}.' },
      scorpion: { names: ['The Red Needle', 'Saltsting'], say: 'A mule went down by {p} and never even kicked. {n} did that. One sting, right through the pack saddle.' },
      crab: { names: ['Old Millstone', 'Anchorback'], say: 'We tied the boat up to a rock by {p}. The rock got up. That were {n}, and it still has our boat.' },
      man_eater: { names: ['Honeymouth', 'The Bride of the Glade'], say: 'Sweetest smell you ever met, out by {p}. Folk follow it in. {n} has a good many hats round her roots by now.' },
      worm: { names: ['The Furrow', 'Longhollow'], say: 'Somebody\'s ploughed the ground by {p}, only there ain\'t a plough goes that deep. {n}\'s under there. Walk soft, if you walk there at all.' },
      golem: { names: ['The Last Mason', 'Stands-Alone'], say: 'There\'s a stone man walking by {p}. {n}, the carters call it. It knocks the walls down, then it tries to build \'em again. Don\'t be stood near for either.' },
      whelp: { names: ['Cinderwing', 'The Tithe-Taker'], say: '{n} takes one beast in ten, regular as any clerk. It\'s sat by {p} this while. The Crown won\'t send a man, so we just pay it.' },
      basilisk: { names: ['Stare-Me-Down', 'The Statue-Maker'], say: 'There\'s new statues by {p}. Good ones. One of them has me cousin\'s boots on. {n} did it, and it ain\'t done.' },
      maw: { names: ['The Swallower', 'What Hums'], say: 'The birds stopped by {p}. Then the frogs did. Then old Pask went to see why. {n}, they\'re calling it, them as will talk about it.' },
      ooze: { names: ['Boot-Eater', 'The Old Supper'], say: 'It come up through the floor of a shed by {p} and it left the nails. Just the nails. {n}, we call it. You\'d not laugh if you\'d seen it.' }
    };
    const DEAD_SAY = [
      'They fought at {p} and then they marched off, the pair of them, and nobody buried nobody. Now there\'s lights on that field of a night. Me mam says the dead are looking for their boots.',
      'I drove past {p} after the fighting. There\'s good mail lying in that field, and good lads still inside it. A few of \'em was sat up. I didn\'t stop.',
      'There\'s crows on the field at {p} that won\'t land. You think on that. Hundreds of dead men, and the crows won\'t land.'];
    const CART_SAY = [
      'There\'s a cart at {p} belongs to {f}, sat so low the axle\'s groaning. Whatever\'s in it ain\'t turnips. And the lads minding it couldn\'t mind a cat.',
      'I seen a strongbox go on a cart at {p}. {f} owns it, and there\'s a few half-asleep guards and no more. Somebody\'s going to have that. I ain\'t saying who.'];
    const MAP_SAY = 'Me da left me this, and he left me his cough. It\'s a bit of a map, see, tore off at the edge. The rest went to his mates. One of \'em drinks at {p}. You have it. I\'m done walking for that man.';
    const MAP_NEXT = 'That scrap in your hand. Where\'d you get it? No, don\'t say. Here\'s mine. It ain\'t brought me a day\'s luck. The last piece is with a fella who drinks at {p}.';
    const MAP_LAST = 'So you\'ve got the other two. I always said I\'d know the face when it came in. Go on, put \'em together. There. That\'s {p}, that is, and that\'s where they buried it.';
    // how a cart looks: [the scene, the detail on an honest cart, the same detail on bait]. Four scenes, so no one line gives bait away (user, 2026-12-29: subtler)
    const CART_LOOK = C.FIND_CARTS = [
      ['One cart, two tired horses, and a strongbox under a sheet of canvas. The guards are passing a bottle round and {x}, and the horses have had nobody to water them. The captain is off somewhere, haggling over a wheel.', 'getting louder', 'keeping their voices down'],
      ['The cart is drawn up by a wall with its strongbox half covered. One of the guards has {x}, another is picking burrs off his cloak, and the rest are telling the captain a story she has clearly heard before.', 'his boots off', 'his boots up on the wheel'],
      ['Two of the guards are at dice on the lid of the strongbox. Another is stretched out under the cart, his hat over his face and his sword {x}, and a small dog is eating somebody\'s dinner. The captain has given up shouting.', 'hung on the tailboard', 'under his hand'],
      ['The guards have lit a fire beside the cart and are burning their supper on it. They sit in a row {x}, elbow to elbow, with the strongbox for a table. The captain is mending a strap and does not look up.', 'with their backs to the road', 'with their backs to the cart']];
    const look = f => { const l = CART_LOOK[(parseInt(String(f.id).slice(1), 10) || 0) % CART_LOOK.length]; return l[0].replace('{x}', l[f.bait ? 2 : 1]); };
    const raceOf = id => (C.BEAST_RACES.find(r => r.of.includes(id)) || {}).id;
    const day = st => Math.max(1, st.world.day | 0), nm = id => (C.NODES[id] || {}).name || id;
    const store = st => st.world.finds || (st.world.finds = { seq: 0, list: [], next: {}, names: [], fields: [] });
    const at = (a, roll) => a[Math.min(a.length - 1, Math.floor(roll() * a.length))];
    const fill = (t, f) => { const s = t.replace(/\{n\}/g, f.name || '').replace(/\{p\}/g, nm(f.at)).replace(/\{f\}/g, f.by ? C.tvName(f.by) : ''); return s.charAt(0).toUpperCase() + s.slice(1); };
    // roads from here, over ground you know: the last step may be to a place not yet found
    function near(st, from) {
      const d = { [from]: 0 }, q = [from];
      while (q.length) { const x = q.shift(); if (d[x] >= F.reach || (x !== from && !C.isDiscovered(st, x))) continue;
        Object.keys((C.NODES[x] || {}).links || {}).forEach(y => { if (d[y] === undefined && C.NODES[y] && !C.NODES[y].hidden) { d[y] = d[x] + 1; q.push(y); } }); }
      return d;
    }
    const taken = (st, id) => store(st).list.some(f => f.at === id) || !!(C.huntAt && C.huntAt(st, id));
    function add(st, f) { const s = store(st); f.id = 'f' + (++s.seq); f.day = day(st); s.list.push(f); C.discover(st, f.at); return f; }

    // ---- the Named Beast ----
    function beastSpots(st, from) { // every creature with a name to give that lives within reach, in the tavern's own land
      const lv = C.fightLevel(st), d = near(st, from), used = store(st).names, out = [];
      Object.keys(d).forEach(id => { if (id === from || C.NODES[id].region !== C.NODES[from].region || !D.maps[id] || taken(st, id)) return;
        C.MONSTER_SETS.filter(m => lv >= m.minLv && (m.zones || []).includes(id)).forEach(m => {
          const base = m.enemies[0].primary, own = Object.keys(C.BEAST_HOMES).filter(v => C.BEAST_HOMES[v][0] === base && C.BEAST_HOMES[v][1].split(' ').includes(id));
          const cls = own[0] || base, B = BEASTS[raceOf(cls)], names = B ? B.names.filter(n => !used.includes(n)) : [];
          if (names.length && !D.classes[cls].boss) out.push({ at: id, set: m.id, cls, race: raceOf(cls), names }); }); });
      return out;
    }
    function beastRumour(st, from, roll) {
      const s = store(st); if (S.leaderLevel(st) < F.beast.minLv || s.list.some(f => f.kind === 'beast') || (s.next.beast || 0) > day(st) || roll() >= F.beast.odds) return null;
      const spots = beastSpots(st, from); if (!spots.length) return null;
      const p = at(spots, roll), name = at(p.names, roll); s.names.push(name);
      const f = add(st, { kind: 'beast', at: p.at, until: day(st) + F.beast.days, map: p.at, set: p.set, cls: p.cls, name });
      return { f, text: fill(BEASTS[p.race].say, f) };
    }
    // ---- the Battlefield Dead ----
    // attacks.js calls this when an attack on a place is over, won or lost
    C.onBattlefield = function (st, id, by, on) {
      const s = store(st); s.fields = s.fields.filter(x => x.at !== id && day(st) - x.day <= F.dead.within).concat({ at: id, by, on, day: day(st) }).slice(-12);
    };
    function deadRumour(st, from, roll) {
      const s = store(st); if (S.leaderLevel(st) < F.dead.minLv || s.list.some(f => f.kind === 'dead')) return null;
      const d = near(st, from), open = s.fields.filter(x => { const age = day(st) - x.day; return !x.told && age >= F.dead.after && age <= F.dead.within && x.at !== from && d[x.at] !== undefined && !taken(st, x.at); });
      if (!open.length || roll() >= F.dead.odds) return null;
      const x = at(open, roll), maps = F.dead.maps.filter(m => D.maps[m]); x.told = 1;
      const f = add(st, { kind: 'dead', at: x.at, until: day(st) + F.dead.days, map: at(maps, roll), by: x.by, on: x.on });
      return { f, text: fill(at(DEAD_SAY, roll), f) };
    }
    // ---- the Wrong Cart ----
    const squadOf = f => (C.ATTACK.squads[f] || C.PATROLS[f] || {}).enemies;
    const raiders = (area, lv, roll) => at(C.FOE_SETS.filter(x => lv >= x.minLv && lv <= x.maxLv && (!x.regions || x.regions.includes(area))), roll).id;
    const idle = (st, kind) => { const s = store(st); return S.leaderLevel(st) >= F[kind].minLv && !s.list.some(f => f.kind === kind) && (s.next[kind] || 0) <= day(st); };
    function cartRumour(st, from, roll) {
      if (!idle(st, 'cart') || roll() >= F.cart.odds) return null;
      const d = near(st, from), spots = Object.keys(d).filter(id => d[id] && d[id] <= F.cart.reach && C.hasTavern(id) && C.NODES[id].region === C.NODES[from].region && squadOf(C.factionOwner(st, id)) && !taken(st, id)); if (!spots.length) return null;
      const id = at(spots, roll), f = add(st, { kind: 'cart', at: id, until: day(st) + F.cart.days, map: C.mapFor(st, C.areaOf(id)), by: C.factionOwner(st, id), set: raiders(C.areaOf(id), C.fightLevel(st), roll), bait: roll() < F.cart.bait ? 1 : 0 });
      return { f, text: fill(at(CART_SAY, roll), f) };
    }
    // ---- the Torn Map ----
    function mapRumour(st, from, roll) {
      if (!idle(st, 'map') || roll() >= F.map.odds) return null;
      const here = C.NODES[from].region, pickNear = (o, ok) => { const d = near(st, o), l = Object.keys(d).filter(id => d[id] && id !== from && C.NODES[id].region === here && !taken(st, id) && ok(id)); return l.length ? at(l, roll) : null; };
      const open = id => !!C.tavernState(st, id), b = pickNear(from, open), c = b && pickNear(b, id => id !== b && open(id)), end = c && pickNear(c, id => id !== b && C.NODES[id].type === 'zone' && !!D.maps[id]); if (!end) return null;
      const f = add(st, { kind: 'map', at: b, until: day(st) + F.map.days, map: end, stops: [b, c, end], step: 0, set: raiders(C.areaOf(end), C.fightLevel(st), roll), rivals: roll() < F.map.rivals ? 1 : 0 });
      return { f, text: fill(MAP_SAY, f) };
    }
    { const tv0 = C.tavernVisit; C.tavernVisit = function (st, id) {   // a cup where the next piece is
        const f = st.world.finds && st.world.finds.list.find(x => x.kind === 'map' && x.step < 2 && x.at === id), r = tv0.apply(this, arguments); if (!f || !r || !r.ok) return r;
        f.step++; f.at = f.stops[f.step]; f.until = day(st) + F.map.days; C.discover(st, f.at);
        r.find = { who: 'A stranger', text: fill(f.step === 1 ? MAP_NEXT : MAP_LAST, f), narr: f.step === 1 ? 'You have two pieces of the map.' : 'The map is whole. You mark ' + nm(f.at) + '.' }; return r; }; }
    { const hr0 = C.huntRumour; C.huntRumour = function (st, roll) {
        const h = hr0.apply(this, arguments); if (h) return h; const from = st.world.location; roll = roll || Math.random;
        const r = deadRumour(st, from, roll) || beastRumour(st, from, roll) || cartRumour(st, from, roll) || mapRumour(st, from, roll); if (!r) return null;
        const who = at((C.TV_PEOPLE[C.areaOf(from)] || []).concat(C.TV_PEOPLE.any), roll);
        return { kind: 'rumour', title: 'A rumour', lines: [{ who, text: r.text }], found: [nm(r.f.at)], narr: 'You mark ' + nm(r.f.at) + ' on your map, and make a note of it in your journal.' };
      }; }

    // ---- what the screens show ----
    const title = f => ({ beast: f.name, dead: 'The dead at ' + nm(f.at), cart: 'The cart at ' + nm(f.at), map: f.step === 2 ? 'The buried cache' : 'The torn map' })[f.kind];
    const time = (st, f) => { const n = f.until - day(st); return n <= 4 ? 'You may already be too late.' : n <= 12 ? 'It will not wait much longer.' : 'There is time yet.'; };
    C.findList = st => (st.world.finds ? st.world.finds.list : []).map(f => ({ id: f.id, kind: f.kind, at: f.at, title: title(f), soon: f.until - day(st) <= 12, time: time(st, f),
      text: f.kind === 'cart' ? 'A heavy cart is standing at ' + nm(f.at) + ', and it belongs to ' + C.tvName(f.by) + '. They say it is badly guarded. It will not stand there long.'
        : f.kind === 'map' ? (f.step === 2 ? 'The three pieces fit. They mark a spot at ' + nm(f.at) + '.' : ['You have one piece of a map. ', 'You have two pieces of a map. '][f.step] + 'Whoever has the next one drinks at the tavern in ' + nm(f.at) + '.')
        : f.kind === 'beast' ? 'They say it dens at ' + nm(f.at) + '. It is worse than others of its kind, and it does not hunt alone.' : 'Nobody buried the fallen after the fighting at ' + nm(f.at) + '. They say the field is not quiet.' }));
    const cardFor = { beast: f => ({ text: 'The ground is trampled and the bones are fresh. ' + f.name + ' is close, and so is its pack. This will be a hard fight, and you choose when to start it.', acts: [{ id: 'fight', label: 'Hunt it', fight: true }] }),
      dead: () => ({ text: 'They lie where they fell, in two colors gone the same brown. Here and there one of them is moving.', acts: [
        { id: 'rest', label: 'Lay them to rest', hint: 'Some of them will fight you. Both sides had friends in this field.', fight: true },
        { id: 'strip', label: 'Strip the dead', hint: 'There is good coin in dead men\'s purses. Both sides had friends in this field.' }] }),
      cart: f => ({ text: look(f), acts: [
        { id: 'rob', label: 'Rob the cart', hint: 'The strongbox is yours if you can take it. ' + cap(C.tvName(f.by)) + ' will hear who did it.', fight: true },
        { id: 'guard', label: 'Offer to guard it', hint: 'You are not the only one who has heard. Others will come for it.', fight: true },
        { id: 'warn', label: 'Warn the captain', hint: 'No fight, and a few coins for your trouble.' }] }),
      map: f => f.step < 2 ? { text: 'Somebody who drinks here has the next piece of the map. Sit down for a cup at the tavern.', acts: [] }
        : f.rivals ? { text: 'The marked spot is easy to find. There are men standing in it with shovels, up to their knees in the hole. They have a map of their own.', acts: [
          { id: 'dig', label: 'Drive them off', hint: 'Everything in the hole is yours if you win.', fight: true }, { id: 'share', label: 'Offer to split it', hint: 'A smaller share, and nobody bleeds.' }] }
        : { text: 'Three stones in a row, just as the map has them. The ground between them has sunk a little.', acts: [{ id: 'open', label: 'Dig' }] } };
    const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
    C.findsAt = (st, id) => (st.world.finds ? st.world.finds.list : []).filter(f => f.at === id).map(f => Object.assign({ id: f.id, kind: f.kind, at: f.at, title: title(f) }, cardFor[f.kind](f)));
    const DEAD = [['ghoul', 'Risen Pikeman'], ['bone_archer', 'Risen Archer'], ['ghoul', 'Risen Swordsman'], ['banshee', 'Field Mourner'], ['bone_archer', 'Risen Crossbowman'], ['ghoul', 'Risen Drummer']];
    const squad = (list, n) => { const seen = {}; return Array.from({ length: n }, (_, i) => { const e = list[i % list.length], k = seen[e.name] = (seen[e.name] || 0) + 1; return { primary: e.primary, name: e.name + (k > 1 ? ' ' + k : '') }; }); };
    function foes(st, f, lv, act) {
      const n = Math.max(2, C.fightParty(st, f.map));
      if (act === 'rob') return squad(squadOf(f.by), f.bait ? n : Math.max(2, n - 1));
      if (f.kind === 'cart' || f.kind === 'map') return squad(C.FOE_SETS.find(x => x.id === f.set).enemies, n);
      if (f.kind === 'dead') return DEAD.filter(x => x[0] !== 'banshee' || lv >= 5).slice(0, n).map(x => ({ primary: x[0], name: x[1] }));
      const set = C.MONSTER_SETS.find(m => m.id === f.set), pool = set.enemies.slice(1).filter(e => !C.SPAWN.HEAVY.includes(e.primary)), rest = pool.length ? pool : [{ primary: 'dire_wolf', name: 'Dire Wolf' }];
      return [{ primary: f.cls, name: f.name, up: F.beast.up, dread: 1 }].concat(squad(rest, n - 1));
    }
    const sides = f => [f.by, f.on].filter((x, i, a) => x && a.indexOf(x) === i && D.factions[x]);
    const stand = (st, f, n, reason) => sides(f).flatMap(x => S.changeStanding(st, x, n, { reason }) || []);
    // A choice at the place: { ok, enc } for a fight, or { ok, text, gold, changes }.
    C.findAct = function (st, fid, act) {
      const f = store(st).list.find(x => x.id === fid); if (!f) return { ok: false, reason: 'There is nothing here now' };
      if (st.world.location !== f.at) return { ok: false, reason: 'You are not there' };
      const lv = C.fightLevel(st);
      if (f.kind === 'dead' && act === 'strip') {
        const gold = Math.round(C.goldFor(lv) * F.dead.gold); st.inventory.gold += gold; store(st).list = store(st).list.filter(x => x !== f);
        C.deed(st, null, 'dark', 1, { public: true, tag: 'find' });
        return { ok: true, gold, changes: stand(st, f, F.dead.strip, 'robbed the dead'), text: 'You work quickly and do not look at their faces. By dawn your purse is heavy, and somebody on the road has seen you leave.' };
      }
      const pay = k => { const g = Math.round(C.goldFor(lv) * k); st.inventory.gold += g; return g; };
      if (act === 'warn' && f.kind === 'cart') { end(st, f); return { ok: true, gold: pay(F.cart.warn), changes: stand(st, f, F.cart.word, 'warned a cart captain'),
        text: f.bait ? 'The captain hears you out, then lifts the canvas. There are stones in the strongbox and crossbows beside it. "You have good eyes," she says. "Better than the ones I am waiting for." She pays you to keep quiet.' : 'The captain goes white, then red, then takes the bottle away. Before you are out of sight the cart is moving, with every guard awake and walking.' }; }
      if (f.kind === 'map' && f.step === 2 && (act === 'share' && f.rivals || act === 'open' && !f.rivals)) { end(st, f); const id = act === 'open' ? give(st, prize(lv, f.id + f.at, g => g.slot !== 'Accessory')) : null;
        return { ok: true, gold: pay(act === 'open' ? F.map.gold : F.map.share), item: id, changes: [], text: act === 'open' ? 'It takes an hour. Then the spade hits wood. Whoever buried this meant to come back for it, and wrapped it all with care.' : 'There is a long, bad silence, and then the oldest of them laughs and throws you a shovel. You count it out on a blanket, one for them and one for you.' }; }
      if (!(act === 'fight' && f.kind === 'beast') && !(act === 'rest' && f.kind === 'dead') && !((act === 'rob' || act === 'guard') && f.kind === 'cart') && !(act === 'dig' && f.kind === 'map' && f.step === 2 && f.rivals)) return { ok: false, reason: 'Unknown choice' };
      const enc = 'find_' + f.id, b = f.kind === 'beast', rob = act === 'rob', enemies = foes(st, f, lv, act);
      C.ENCOUNTERS[enc] = { name: title(f), map: f.map, rec: lv, enemyFaction: rob ? f.by : f.kind === 'cart' || f.kind === 'map' ? 'outlaws' : 'wild', small: true, once: false, find: f.id, findAct: act, firstStrike: f.kind === 'cart' && f.bait ? (rob ? 'E' : 'P') : null, enemies, objective: b ? { type: 'leader', leader: 0 } : null,
        reward: { xp: Math.round((40 + 14 * lv) * (b ? F.beast.pay : 1)), gold: Math.round(C.goldFor(lv) * (b ? F.beast.pay : f.kind === 'dead' ? 0.5 : act === 'guard' ? F.cart.guard : 0)) } };   // a strongbox or a cache is paid after the fight
      return { ok: true, enc };
    };
    // a piece of gear of the party's tier: the beast's trophy, the cache's prize
    function prize(lv, seed, fits) {
      const G = D.gear, T = D.gearTiers, band = T.tierForLevel(lv), ids = Object.keys(G).filter(i => { const g = G[i]; return fits(g) && !g.unique && !g.token && g.price && !/^t\d+_/.test(i) && T.reached(i, band); });
      if (!ids.length) return null; let h = 7; for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0; return T.tierItem(ids[h % ids.length], band);
    }
    const give = (st, id) => { if (id) st.inventory.items[id] = (st.inventory.items[id] || 0) + 1; return id; };
    function end(st, f) { const s = store(st); s.list = s.list.filter(x => x.id !== f.id); if (F[f.kind].quiet) s.next[f.kind] = day(st) + F[f.kind].quiet; }
    { const ae0 = C.applyEncounterResult; C.applyEncounterResult = function (st, encId, opt, res) {
        const E = C.ENCOUNTERS[encId], f = E && E.find && st.world.finds ? st.world.finds.list.find(x => x.id === E.find) : null;   // looked up first: the fight's own day may run it out
        const out = ae0.apply(this, arguments); if (!f || !res || !out || !out.ok) return out;
        const won = !!res.won, lv = E.rec, tell = t => { out.findText = t; C.relNews(st, t, 'news'); };
        const moved = (n, why) => { const ch = stand(st, f, n, why); if (out.awards) out.awards.standingChanges = (out.awards.standingChanges || []).concat(ch); };
        const drop = id => { if (give(st, id)) out.drops = (out.drops || []).concat(id); }, box = k => { const g = Math.round(C.goldFor(lv) * k); st.inventory.gold += g; out.purse = (out.purse || 0) + g; };
        if (f.kind === 'cart') { end(st, f);   // one chance: the cart does not wait
          if (E.findAct === 'rob') { C.deed(st, f.by, 'dark', 1, { public: true, tag: 'find' }); moved(F.cart.rob, 'robbed a cart'); if (won && !f.bait) box(F.cart.box);
            tell(!won ? 'The cart at ' + nm(f.at) + ' rolled on, and its guards remember your faces.' : f.bait ? 'The strongbox at ' + nm(f.at) + ' was full of stones. Somebody was fishing for robbers, and caught you.' : 'The strongbox at ' + nm(f.at) + ' was as heavy as they said.'); }
          else { if (won) moved(F.cart.thanks, 'guarded a cart'); tell(won ? 'The cart left ' + nm(f.at) + ' with its strongbox and all its guards.' : 'Raiders took the cart at ' + nm(f.at) + ', strongbox and horses and all.'); }
          return out; }
        if (!won) return out; end(st, f);
        if (f.kind === 'beast') { drop(prize(lv, f.name, g => g.slot === 'Accessory')); tell(f.name + ' is dead. They are drinking to it in every house near ' + nm(f.at) + '.'); }
        else if (f.kind === 'map') { box(F.map.gold); drop(prize(lv, f.id + f.at, g => g.slot !== 'Accessory')); tell('The others ran and left their shovels. The cache at ' + nm(f.at) + ' is yours.'); }
        else { C.deed(st, null, 'light', 1, { public: true, tag: 'find' }); moved(F.dead.rest, 'buried the fallen'); tell('The fallen at ' + nm(f.at) + ' have been laid to rest, both sides in one row.'); }
        return out; }; }
    // each day: what has waited too long is gone
    { const rt0 = C.relTick; C.relTick = function (st) { const r = rt0.apply(this, arguments), s = st.world.finds; if (!s || !s.list.length) return r;
        s.list.filter(f => f.until < day(st)).forEach(f => { end(st, f);
          C.relNews(st, f.kind === 'beast' ? f.name + ' has moved on from ' + nm(f.at) + '. Nobody saw where.' : f.kind === 'cart' ? 'The cart at ' + nm(f.at) + ' has rolled on, strongbox and all.' : f.kind === 'map' ? 'The trail of the torn map has gone cold.' : 'The field at ' + nm(f.at) + ' has been burned over. Nobody will say who lit it.', 'news'); });
        return r; }; }
    { const rp0 = S.repair; S.repair = function () { const r = rp0.apply(this, arguments), st = r && r.state, s = st && st.world && st.world.finds; if (!s) return r;
        const arr = v => Array.isArray(v) ? v : []; s.seq = s.seq | 0; s.next = s.next || {}; s.names = arr(s.names);
        s.fields = arr(s.fields).filter(x => x && C.NODES[x.at]);
        s.list = arr(s.list).filter(f => f && C.NODES[f.at] && D.maps[f.map] && f.until && (f.kind === 'dead' || (f.kind === 'cart' && squadOf(f.by) && C.FOE_SETS.some(m => m.id === f.set)) || (f.kind === 'map' && arr(f.stops).length === 3 && f.stops.every(x => C.NODES[x]) && f.step >= 0 && f.step <= 2 && C.FOE_SETS.some(m => m.id === f.set)) || (f.kind === 'beast' && f.name && D.classes[f.cls] && C.MONSTER_SETS.some(m => m.id === f.set)))); return r; }; }
    C.validateFinds = function () {
      const p = [], names = Object.values(BEASTS).flatMap(b => b.names); if (new Set(names).size !== names.length) p.push('a beast name is used twice');
      Object.entries(BEASTS).forEach(([r, b]) => { if (!C.BEAST_RACES.some(x => x.id === r)) p.push('unknown race ' + r); if (!/\{n\}/.test(b.say) || !/\{p\}/.test(b.say)) p.push(r + ': needs the name and the place'); });
      DEAD_SAY.forEach((t, i) => { if (!/\{p\}/.test(t)) p.push('dead line ' + i + ': needs the place'); }); DEAD.forEach(x => { if (!D.classes[x[0]]) p.push('unknown class ' + x[0]); });
      F.dead.maps.forEach(m => { if (!D.maps[m]) p.push('unknown map ' + m); }); return p;
    };
    return true;
  }
  if (!go()) { let n = 0; (function wait() { if (go()) return; if (++n < 400 && typeof setTimeout === 'function') setTimeout(wait, 25); })(); }
})();
