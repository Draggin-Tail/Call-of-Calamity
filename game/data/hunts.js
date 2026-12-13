/* Hunts on the world map (design/boss_fights.md, phase 2). A hunt is a boss with a lair: a tavern rumour names it once the leader is strong
   enough, its lair is then marked, it comes at the party's level, and once killed it stays dead. A hunt with `boss` is a written boss fight with a mythic prize
   (data/bosses.js); one with `foes` (the leader first) is a big fight at its lair for gold only. State: st.world.hunts[id] = { heard, killed }.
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
    },
    ember_slime: {
      name: 'The Ember Crown', node: 'sulphur_springs', minLv: 13, gold: 350,
      foes: [['ember_crowned_slime', 'The Ember Crown'], ['acid_ooze', 'Acid Ooze'], ['acid_ooze', 'Acid Ooze']],
      who: 'A salt carter with blistered hands',
      rumour: 'The springs have gone foul and hot. Something fat and burning sits in the biggest pool with a crown on it, and the little ones come out of its sides. We cannot draw salt there, and we eat what the salt buys.',
      lair: 'The pools hiss and stink. A great burning mass rolls slowly in the deepest one, and smaller things creep at its edge. You choose when to start this.',
      gone: 'The springs have cooled. The salt carts are running again.'
    },
    lava_bull: {
      name: 'The Molten Horns', node: 'molten_run', minLv: 15, gold: 400,
      foes: [['lava_minotaur', 'The Molten Horns'], ['fire_elemental', 'Ember Elemental'], ['fire_elemental', 'Ember Elemental']],
      who: 'An orc smelter with a burnt arm',
      rumour: 'We broke into an old gallery and woke the thing in it. It runs like a bull and drips like a furnace door. Three of my crew stayed to hold it, and nobody has gone back for them.',
      lair: 'The rock here is still warm from its passing. Deep hoofprints have set hard in the slag. You choose when to start this.',
      gone: 'The workings are quiet, and the crews have gone back down.'
    },
    storm_bull: {
      name: 'The Thunder Bull', node: 'beacon_hill', minLv: 17, gold: 450,
      foes: [['storm_minotaur', 'The Thunder Bull'], ['storm_imp', 'Storm Imp'], ['storm_imp', 'Storm Imp']],
      who: 'A beacon keeper who will not stop shaking',
      rumour: 'It comes up with the weather. It bellows and the sky answers, and the beacon has been dark since. If that hill stays dark, nobody will know when trouble is coming.',
      lair: 'The beacon is cold and the stones are scorched in forks. The air smells like rain that has not fallen. You choose when to start this.',
      gone: 'The beacon burns again every night.'
    },
    radiant_slime: {
      name: 'The Shrine Pool', node: 'elderwood', minLv: 19, gold: 500,
      foes: [['radiant_crowned_slime', 'The Shrine Pool'], ['radiant_eye', 'Radiant Eye'], ['radiant_eye', 'Radiant Eye']],
      who: 'A forest pilgrim holding an empty flask',
      rumour: 'There is a shrine under the roots, and its pool has stood up. It shines so you cannot look at it. The pilgrims think it is a blessing, and they keep walking into it.',
      lair: 'Light comes up between the roots, steady and white. Pilgrims\' shoes are lined up neatly at the water\'s edge. You choose when to start this.',
      gone: 'The pool lies flat and dim. The pilgrims drink from it and walk home.'
    },
    elder_drake: {
      name: 'The Old Creditor', node: 'brazier_peak', minLv: 21, gold: 700,
      foes: [['elder_drake', 'The Old Creditor'], ['drake_whelp', 'Ash Drake'], ['drake_whelp', 'Ash Drake']],
      who: 'An old Hold singer',
      rumour: 'My grandmother sang that the mountain has a creditor, and that it sleeps until it is owed. It is awake. The lower halls feel it turn over at night, and they are packing their children\'s things.',
      lair: 'Heat breathes out of a split in the peak, slow and regular. The bones at the mouth of it are very large. You choose when to start this.',
      gone: 'The mountain is still. The lower halls have unpacked.'
    },
    radiant_drake: {
      name: 'The Dawn Drake', node: 'greycrown_peak', minLv: 23, gold: 800,
      foes: [['radiant_drake', 'The Dawn Drake'], ['drake_whelp', 'Peak Drake'], ['drake_whelp', 'Peak Drake']],
      who: 'A shepherd whose eyes are still sore',
      rumour: 'I looked up at sunrise and there were two suns, and one had wings. It has taken the high flock. My neighbours are next, and they have nowhere else to graze.',
      lair: 'The summit rocks are fused smooth and bright, and the morning light seems to gather on one ledge. You choose when to start this.',
      gone: 'Sunrise on the Crown is only sunrise again.'
    },
    void_drake: {
      name: 'The Deep Drake', node: 'glass_hollow', minLv: 25, gold: 900,
      foes: [['void_drake', 'The Deep Drake'], ['shadow_whelp', 'Shadow Whelp'], ['shadow_whelp', 'Shadow Whelp']],
      who: 'A scholar with ink to her elbows',
      rumour: 'Something was sealed under the Hollow before anyone wrote things down. The glass is cracking from below. I went to measure it and came back without my own shadow for a day. Please do not wait long.',
      lair: 'The glass underfoot is dark and very deep, and something in it is moving that is not your reflection. You choose when to start this.',
      gone: 'The cracks have closed. Shadows fall where they should.'
    }
  };
  const state = (st, id) => { const w = st.world.hunts || (st.world.hunts = {}); return w[id] || (w[id] = {}); };
  const encId = id => 'hunt_' + id;
  const level = st => { const l = st.party.map(u => (st.roster.find(r => r.id === u) || {}).level || 1); return Math.max(1, Math.round(l.reduce((a, b) => a + b, 0) / Math.max(1, l.length))); };
  for (const [id, h] of Object.entries(C.HUNTS)) {
    const def = h.boss && window.GAME_DATA.bosses[h.boss];
    C.ENCOUNTERS[encId(id)] = { name: h.name, hunt: id, map: def ? def.map : h.node, rec: h.minLv, enemyFaction: 'wild', small: true, objective: { type: 'leader', leader: 0 },
      enemies: def ? [{ primary: def.class, name: h.name }] : h.foes.map(([primary, name]) => ({ primary, name })),
      reward: Object.assign({ xp: 0, gold: h.gold }, h.prize ? { items: { [h.prize]: 1 } } : {}) };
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
    e.rec = (h.boss && def0(h.boss).fixedLv) || lv; e.reward.xp = Math.round((30 + 12 * lv) * 2);
    C.extrasFor(e); return encId(id);
  };
  C.extrasFor = e => { if (window.BOSS && C.HUNTS[e.hunt].boss) e.extras = window.BOSS.extras(C.HUNTS[e.hunt].boss); };
  const def0 = id => window.GAME_DATA.bosses[id];
  const prev = C.applyEncounterResult;
  C.applyEncounterResult = function (st, id, optionId, res) {
    const e = C.ENCOUNTERS[id], out = prev.apply(this, arguments);
    if (e && e.hunt && res.won) {
      Object.assign(state(st, e.hunt), { killed: true, day: st.world.day });
      if (C.HUNTS[e.hunt].prize) try { localStorage.setItem('coc_mythic_' + C.HUNTS[e.hunt].prize, '1'); } catch (err) {}
    }
    return out;
  };
  }
  // wait for the core, as the other late files do
  (function wait(n) { if (window.GAME_CAMPAIGN && window.GAME_SAVE && window.GAME_CAMPAIGN.newGame) return go(); if (n > 400) return; setTimeout(() => wait(n + 1), 25); })(0);
})();
