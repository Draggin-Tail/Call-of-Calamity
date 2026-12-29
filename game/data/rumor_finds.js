/* Things that come from tavern rumours (design/rumor_finds.md), phase 1: the Named Beast and the Battlefield Dead.
   - A "find" is a thing at a place that was talked about over a cup: it is marked on the map, kept in the Journal, and gone after a while.
   - The Named Beast: a Dread creature with a name and its pack. Killing it pays well and gives an accessory. A lost fight leaves it where it is.
   - The Battlefield Dead: only talked of near a place where an attack was settled lately. Lay them to rest (a fight, and both sides think better
     of you) or strip them (gold, and both sides think worse). The player is never told what brings a rumour up (user, 2026-12-29).
   State: st.world.finds = { seq, list: [{ id, kind, at, day, until, map, ... }], next: { beast: day }, names: [names used], fields: [{ at, by, on, day, told? }] }, made on first use.
   Needs hunts.js (C.huntRumour is where a tavern visit asks), relations.js (the daily tick), attacks.js (calls C.onBattlefield), gear_tiers.js. */
(function () {
  function go() {
    const C = window.GAME_CAMPAIGN, S = window.GAME_SAVE, D = window.GAME_DATA;
    if (!C || !S || !D || !C.huntRumour || !C.relTick || !C.relNews || !C.attackSettle || !C.deed || !C.rollSquad || !C.GOLD || !D.gearTiers || C.FINDS) return false;
    const F = C.FINDS = {
      reach: 6,                                                                   // roads from the tavern
      beast: { odds: 0.08, minLv: 4, days: 24, quiet: 20, up: 2, pay: 2 },        // days it stays, days before another is talked of
      dead: { odds: 0.25, minLv: 3, after: 4, within: 60, days: 30, rest: 20, strip: -10, gold: 1.5, maps: ['muster_field', 'hollow_fields', 'warbanner_hill'] }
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
    const raceOf = id => (C.BEAST_RACES.find(r => r.of.includes(id)) || {}).id;
    const day = st => Math.max(1, st.world.day | 0), nm = id => (C.NODES[id] || {}).name || id;
    const store = st => st.world.finds || (st.world.finds = { seq: 0, list: [], next: {}, names: [], fields: [] });
    const at = (a, roll) => a[Math.min(a.length - 1, Math.floor(roll() * a.length))];
    const fill = (t, f) => { const s = t.replace(/\{n\}/g, f.name || '').replace(/\{p\}/g, nm(f.at)); return s.charAt(0).toUpperCase() + s.slice(1); };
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
    { const hr0 = C.huntRumour; C.huntRumour = function (st, roll) {
        const h = hr0.apply(this, arguments); if (h) return h; const from = st.world.location; roll = roll || Math.random;
        const r = deadRumour(st, from, roll) || beastRumour(st, from, roll); if (!r) return null;
        const who = at((C.TV_PEOPLE[C.areaOf(from)] || []).concat(C.TV_PEOPLE.any), roll);
        return { kind: 'rumour', title: 'A rumour', lines: [{ who, text: r.text }], found: [nm(r.f.at)], narr: 'You mark ' + nm(r.f.at) + ' on your map, and make a note of it in your journal.' };
      }; }

    // ---- what the screens show ----
    const title = f => f.kind === 'beast' ? f.name : 'The dead at ' + nm(f.at);
    const time = (st, f) => { const n = f.until - day(st); return n <= 4 ? 'You may already be too late.' : n <= 12 ? 'It will not wait much longer.' : 'There is time yet.'; };
    C.findList = st => (st.world.finds ? st.world.finds.list : []).map(f => ({ id: f.id, kind: f.kind, at: f.at, title: title(f), soon: f.until - day(st) <= 12, time: time(st, f),
      text: f.kind === 'beast' ? 'They say it dens at ' + nm(f.at) + '. It is worse than others of its kind, and it does not hunt alone.' : 'Nobody buried the fallen after the fighting at ' + nm(f.at) + '. They say the field is not quiet.' }));
    C.findsAt = (st, id) => C.findList(st).filter(f => f.at === id).map(f => Object.assign(f, f.kind === 'beast'
      ? { text: 'The ground is trampled and the bones are fresh. ' + f.title + ' is close, and so is its pack. This will be a hard fight, and you choose when to start it.', acts: [{ id: 'fight', label: 'Hunt it', fight: true }] }
      : { text: 'They lie where they fell, in two colors gone the same brown. Here and there one of them is moving.', acts: [
        { id: 'rest', label: 'Lay them to rest', hint: 'Some of them will fight you. Both sides had friends in this field.', fight: true },
        { id: 'strip', label: 'Strip the dead', hint: 'There is good coin in dead men\'s purses. Both sides had friends in this field.' }] }));
    const DEAD = [['ghoul', 'Risen Pikeman'], ['bone_archer', 'Risen Archer'], ['ghoul', 'Risen Swordsman'], ['banshee', 'Field Mourner'], ['bone_archer', 'Risen Crossbowman'], ['ghoul', 'Risen Drummer']];
    function foes(st, f, lv) {
      const n = Math.max(2, C.fightParty(st, f.map));
      if (f.kind === 'dead') return DEAD.filter(x => x[0] !== 'banshee' || lv >= 5).slice(0, n).map(x => ({ primary: x[0], name: x[1] }));
      const set = C.MONSTER_SETS.find(m => m.id === f.set), pool = set.enemies.slice(1).filter(e => !C.SPAWN.HEAVY.includes(e.primary)), rest = pool.length ? pool : [{ primary: 'dire_wolf', name: 'Dire Wolf' }], seen = {};
      return [{ primary: f.cls, name: f.name, up: F.beast.up, dread: 1 }].concat(Array.from({ length: n - 1 }, (_, i) => { const e = rest[i % rest.length], k = seen[e.name] = (seen[e.name] || 0) + 1; return { primary: e.primary, name: e.name + (k > 1 ? ' ' + k : '') }; }));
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
      if (!(act === 'fight' && f.kind === 'beast') && !(act === 'rest' && f.kind === 'dead')) return { ok: false, reason: 'Unknown choice' };
      const enc = 'find_' + f.id, b = f.kind === 'beast', enemies = foes(st, f, lv);
      C.ENCOUNTERS[enc] = { name: title(f), map: f.map, rec: lv, enemyFaction: 'wild', small: true, once: false, find: f.id, enemies, objective: b ? { type: 'leader', leader: 0 } : null,
        reward: { xp: Math.round((40 + 14 * lv) * (b ? F.beast.pay : 1)), gold: Math.round(C.goldFor(lv) * (b ? F.beast.pay : 0.5)) } };
      return { ok: true, enc };
    };
    // the trophy: an accessory of the party's tier
    function trophy(lv, seed) {
      const G = D.gear, T = D.gearTiers, band = T.tierForLevel(lv), ids = Object.keys(G).filter(i => { const g = G[i]; return g.slot === 'Accessory' && !g.unique && !g.token && g.price && !/^t\d+_/.test(i) && T.reached(i, band); });
      if (!ids.length) return null; let h = 7; for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0; return T.tierItem(ids[h % ids.length], band);
    }
    { const ae0 = C.applyEncounterResult; C.applyEncounterResult = function (st, encId, opt, res) {
        const E = C.ENCOUNTERS[encId], f = E && E.find && st.world.finds ? st.world.finds.list.find(x => x.id === E.find) : null;   // looked up first: the fight's own day may run it out
        const out = ae0.apply(this, arguments); if (!f || !res || !res.won || !out || !out.ok) return out;
        const s = store(st); s.list = s.list.filter(x => x.id !== f.id);
        if (f.kind === 'beast') { s.next.beast = day(st) + F.beast.quiet;
          const id = trophy(E.rec, f.name); if (id) { st.inventory.items[id] = (st.inventory.items[id] || 0) + 1; out.drops = (out.drops || []).concat(id); }
          C.relNews(st, f.name + ' is dead. They are drinking to it in every house near ' + nm(f.at) + '.', 'news'); }
        else { C.deed(st, null, 'light', 1, { public: true, tag: 'find' }); const ch = stand(st, f, F.dead.rest, 'buried the fallen'); if (out.awards) out.awards.standingChanges = (out.awards.standingChanges || []).concat(ch);
          C.relNews(st, 'The fallen at ' + nm(f.at) + ' have been laid to rest, both sides in one row.', 'news'); }
        return out; }; }
    // each day: what has waited too long is gone
    { const rt0 = C.relTick; C.relTick = function (st) { const r = rt0.apply(this, arguments), s = st.world.finds; if (!s || !s.list.length) return r;
        s.list.filter(f => f.until < day(st)).forEach(f => { if (f.kind === 'beast') s.next.beast = day(st) + F.beast.quiet;
          C.relNews(st, f.kind === 'beast' ? f.name + ' has moved on from ' + nm(f.at) + '. Nobody saw where.' : 'The field at ' + nm(f.at) + ' has been burned over. Nobody will say who lit it.', 'news'); });
        s.list = s.list.filter(f => f.until >= day(st)); return r; }; }
    { const rp0 = S.repair; S.repair = function () { const r = rp0.apply(this, arguments), st = r && r.state, s = st && st.world && st.world.finds; if (!s) return r;
        const arr = v => Array.isArray(v) ? v : []; s.seq = s.seq | 0; s.next = s.next || {}; s.names = arr(s.names);
        s.fields = arr(s.fields).filter(x => x && C.NODES[x.at]);
        s.list = arr(s.list).filter(f => f && C.NODES[f.at] && D.maps[f.map] && f.until && (f.kind === 'dead' || (f.kind === 'beast' && f.name && D.classes[f.cls] && C.MONSTER_SETS.some(m => m.id === f.set)))); return r; }; }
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
