/* Hunts on the world map (design/boss_fights.md, phase 2). A hunt is a boss with a lair: a tavern rumour names it once the leader is strong
   enough, its lair is then marked, it comes at the party's level, and once killed it stays dead. State: st.world.hunts[id] = { heard, killed }.
   Loads after campaign.js; needs GAME_CAMPAIGN and GAME_SAVE. */
(function () {
  function go() {
  const C = window.GAME_CAMPAIGN, S = window.GAME_SAVE;
  if (C.HUNTS) return;
  C.HUNTS = {
    stair_bull: {
      name: 'The Stair Bull', boss: 'stair_bull', node: 'long_stair', minLv: 11, prize: 'stairbreaker', gold: 300,
      who: 'A pilgrim with no boots',
      rumour: 'Nobody comes down the Long Stair since the thaw. Something with horns holds the broken landing, and it has an axe no two men could lift. Do not go up to try your luck. Go when you are ready, or do not go.',
      lair: 'The steps end at a broken landing, scraped bare by something heavy. The pilgrims\' packs lie where they were dropped. Nobody has beaten what waits here. This will be a long, hard fight, and you choose when to start it.',
      gone: 'The landing is quiet. Pilgrims climb the Long Stair again.'
    },
    crowned_mire: {
      name: 'The Crowned Mire', boss: 'crowned_mire', node: 'mirefen', minLv: 11, prize: 'mire_crown', gold: 300,
      who: 'A ferrywoman mending a torn net',
      rumour: 'The boardwalks past the third marker are gone. The reed cutters say the bog stood up, wearing a crown, and took the walks and the men on them. I will not pole anyone out there twice.',
      lair: 'The water here is thick and warm, and it moves against the wind. Cut reeds and broken planks float in slow circles round something very large. This will be a long, hard fight, and you choose when to start it.',
      gone: 'The water lies still. The reed cutters are building their walks again.'
    },
    frost_colossus: {
      name: 'The Frost Colossus', boss: 'frost_colossus', node: 'giants_tooth', minLv: 15, prize: 'frozen_heart', gold: 900,
      who: 'A dwarf with frost-black fingers',
      rumour: 'The Tooth has lost a peak. I watched it stand up. We were nine on that pass, with good steel, and it did not even look down. Whatever you think you are ready for, this is bigger.',
      lair: 'Boulders of ice lie where no slope could have dropped them, and the ground shudders, slow and even, like breathing. This is a Calamity. It does not care how strong you have grown, and you choose whether to wake it.',
      gone: 'The Tooth is still. The pass is open for the first time anyone remembers.'
    }
  };
  const state = (st, id) => { const w = st.world.hunts || (st.world.hunts = {}); return w[id] || (w[id] = {}); };
  const encId = id => 'hunt_' + id;
  const level = st => { const l = st.party.map(u => (st.roster.find(r => r.id === u) || {}).level || 1); return Math.max(1, Math.round(l.reduce((a, b) => a + b, 0) / Math.max(1, l.length))); };
  for (const [id, h] of Object.entries(C.HUNTS)) {
    const def = window.GAME_DATA.bosses[h.boss];
    C.ENCOUNTERS[encId(id)] = { name: h.name, hunt: id, map: def.map, rec: h.minLv, enemyFaction: 'wild', objective: { type: 'leader', leader: 0 },
      enemies: [{ primary: def.class, name: h.name }], reward: { xp: 0, gold: h.gold, items: { [h.prize]: 1 } } };
  }
  // The lair at a place, once the party has heard of it: { id, hunt, killed }.
  C.huntAt = (st, node) => { for (const [id, h] of Object.entries(C.HUNTS)) { const s = ((st.world.hunts || {})[id]) || {}; if (h.node === node && s.heard) return { id, hunt: h, killed: !!s.killed }; } return null; };
  // The tavern rumour that opens a hunt (campaign.js asks before its own draw): each round has a HUNT_ODDS chance of one, picked
  // at random from the hunts the leader is strong enough for and has not heard of. Null when nobody brings one up.
  C.HUNT_ODDS = 0.1;
  C.huntRumour = (st, roll = Math.random) => {
    const open = Object.entries(C.HUNTS).filter(([id, h]) => S.leaderLevel(st) >= h.minLv && !((st.world.hunts || {})[id] || {}).heard);
    if (!open.length || roll() >= C.HUNT_ODDS) return null;
    const [id, h] = open[Math.floor(roll() * open.length)];
    state(st, id).heard = true; C.discover(st, h.node);
    const n = C.NODES[h.node];
    return { kind: 'rumour', title: 'A rumour', lines: [{ who: h.who, text: h.rumour }], found: [n.name], narr: n.name + ' is now on your map.' };
  };
  // Ready the fight at the party's level and give its encounter id; null once the boss is dead.
  C.huntFight = (st, id) => {
    const h = C.HUNTS[id]; if (!h || state(st, id).killed) return null; const e = C.ENCOUNTERS[encId(id)], lv = level(st);
    e.rec = def0(h.boss).fixedLv || lv; e.reward.xp = Math.round((30 + 12 * lv) * 2);
    C.extrasFor(e); return encId(id);
  };
  C.extrasFor = e => { if (window.BOSS) e.extras = window.BOSS.extras(C.HUNTS[e.hunt].boss); };
  const def0 = id => window.GAME_DATA.bosses[id];
  const prev = C.applyEncounterResult;
  C.applyEncounterResult = function (st, id, optionId, res) {
    const e = C.ENCOUNTERS[id], out = prev.apply(this, arguments);
    if (e && e.hunt && res.won) {
      Object.assign(state(st, e.hunt), { killed: true, day: st.world.day });
      try { localStorage.setItem('coc_mythic_' + C.HUNTS[e.hunt].prize, '1'); } catch (err) {}
    }
    return out;
  };
  }
  // wait for the core, as the other late files do
  (function wait(n) { if (window.GAME_CAMPAIGN && window.GAME_SAVE && window.GAME_CAMPAIGN.newGame) return go(); if (n > 400) return; setTimeout(() => wait(n + 1), 25); })(0);
})();
