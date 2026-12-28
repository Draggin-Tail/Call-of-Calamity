/* Joining the Canopy Wardens (design/warden_quests.md). Pure rules, no screens. Loads after meetings.js.
   Step 1: the seven clans' fires, Captain Rhosyn's try-out (The Ringing Trees) and the swearing-in (The Beacon).
   The Wardens use the human quest engine (faction_quests.js, through C.FQ_API) but are NOT in S.RANK.factions: that list drives the human powers'
   summons, councils and wars. S.canJoin and S.invitations are wrapped here instead. Only a wood elf whose grove has fallen can join, for now. */
(function () {
  function go() {
    const C = window.GAME_CAMPAIGN, S = window.GAME_SAVE;
    if (!C || !S || !C.FQ || !C.FQ_API || !C.MEETINGS || !C.MOVES || !C.JOBS) return false;
    if (C.FIRES) return true;
    const F = 'canopy', A = C.FQ_API, { S_, O, mark } = A, fl = st => st.world.flags, elf = st => !!(st.player && st.player.race === 'wood_elf');

    // ===== 1. Seven Fires: what each clan makes of you, in five words. Never shown as a number. =====
    C.FIRES = {
      words: ['Blames you', 'Wary', 'Listening', 'Trusting', 'Kin'],
      clans: {
        fernwake: { name: 'Fernwake', at: 'seedwatch', craft: 'seed-keepers', start: 4, why: 'They are your own.' },
        highcrown: { name: 'Highcrown', at: 'sylvan_watch', craft: 'scouts of the high platforms', start: 1, why: 'They have heard that Fernwake ran.' },
        ashbark: { name: 'Ashbark', at: 'thistledown', craft: 'fire-keepers', start: 0, why: 'Their east grove burned, and nobody warned them.' },
        reedwater: { name: 'Reedwater', at: 'rootbridge', craft: 'healers and ferrymen', start: 2, why: 'They turn nobody away.' },
        stonecress: { name: 'Stonecress', at: 'foxhallow', craft: 'bowyers and trail-makers', start: 1, why: 'They owe you nothing, and you owe them nothing.' },
        longshade: { name: 'Longshade', at: 'cradlepine', craft: 'storytellers', start: 1, why: 'They have not heard your side of it.' },
        saltreach: { name: 'Saltreach', at: 'glasswood_spires', craft: 'sailors and traders', start: 1, why: 'They do not know you.' }
      }
    };
    const K = C.FIRES.clans, top = C.FIRES.words.length - 1;
    const store = st => { const w = st.world; if (!w.fires || typeof w.fires !== 'object' || Array.isArray(w.fires)) w.fires = {}; return w.fires; };
    C.fireOf = (st, id) => { const k = K[id], r = (st.world.fires || {})[id], v = r && Number.isInteger(r.v) ? Math.max(0, Math.min(top, r.v)) : k.start; return { id, name: k.name, craft: k.craft, at: k.at, v, word: C.FIRES.words[v], why: r && r.why || k.why }; };
    // move a clan by whole steps; `why` is the line the player reads under its name
    C.fireShift = (st, id, steps, why) => { if (!elf(st) || !K[id]) return null; const was = C.fireOf(st, id), v = Math.max(0, Math.min(top, was.v + steps)); store(st)[id] = { v, why: why || was.why, day: st.world.day }; return C.fireOf(st, id); };
    // the list for the Factions tab: once Captain Rhosyn has told you about the Council, or at once for a game without the guide
    C.fires = st => elf(st) && (fl(st).gd_watch || fl(st).guide_done || fl(st).guide_none || fl(st).guide_off) ? Object.keys(K).map(id => C.fireOf(st, id)) : [];

    // ===== 2. What you learn =====
    const L = (id, kind, depth, text) => { C.LORE[id] = { id, faction: F, kind, depth, text }; };
    L('cw_ideal', 'ideal', 0, 'The Canopy Wardens say a forest is kept by whoever is standing in it. They come from all seven clans, and once they are Wardens they are asked not to mention which.');
    L('cw_ideal_mem', 'ideal', 1, 'Watchers say the first half of the oath together and the second half alone: "I stand between the grey and..." No two end it the same way, and nobody is ever told that they ended it wrong.');
    L('fig_rhosyn', 'figure', 0, 'Captain Rhosyn Wynd holds Sylvan Watch. She writes down answers and leaves out the talk. Forty Wardens would walk off a platform if she asked, and she is careful never to ask.');
    L('fig_caedran', 'figure', 0, 'Caedran Brightash of clan Ashbark, war chief by four voices of the Council. His own grove burned the same night as yours. He swore to lay the title down when the war ends, and he meant it.');

    // ===== 3. The try-out: hold a grove that others can save =====
    const Q = C.FQ[F] = { hall: 'sylvan_watch', contact: 'sylvan_watch', mentor: 'captain_rhosyn', token: 'watchers_knot', need: 0, tryout: 'canopy_tryout', quests: [] };   // the four quests come with steps 2 and 3
    A.FIGHTS.canopy_tryout = { name: 'The Ringing Trees', faction: 'wild', monster: true, enemies: A.E('dire_wolf:Greyed Wolf,dire_wolf:Greyed Wolf,giant_spider:Greyed Spider'), objective: { type: 'survive', turns: 4 }, flag: 'canopy_tryout_won',
      text: 'Dusk on the eastern shore. The pale trees ring in the wind, all but one stand, which makes no sound at all.' };
    const ready = st => elf(st) && !!fl(st).g_grove && !!(fl(st).guide_done || fl(st).guide_off);
    C.JOBS.canopy_tryout = { name: 'The Ringing Trees', giver: F, at: 'sylvan_watch', fq: F, tryout: true, need: ready,
      offer: 'Captain Rhosyn has a map pinned under four river stones. "Glasswood Spires, on the eastern shore. One stand of it has gone quiet. Four of your seed-keepers think they can turn it, if somebody holds the grey off them for a night."',
      steps: [A.step('Hold the quiet stand at Glasswood Spires through the night', 'canopy_tryout_won', 'glasswood_spires')],
      done: 'You tell her about the night. Toward morning the wind turned off the sea, and one tree in the quiet stand rang, and then the one beside it.\n\nCaptain Rhosyn does not say well done. "Tell me exactly what they did with the roots," she says, and she writes down all of it: the curved knives, the clay, the seed.\n\n"Nobody has brought me that before. Everybody brings me ash." She turns the page round so that you can read your own name on it. "I would like you here, as a Watcher. I am asking."',
      reward: { gold: 40 }, floor: 250, learn: ['cw_ideal', 'fig_rhosyn'] };
    A.FQJOBS.push('canopy_tryout');
    { const rj0 = C.reportJob; C.reportJob = function (st, id) { const r = rj0.apply(this, arguments); if (r && r.ok && id === 'canopy_tryout') C.fireShift(st, 'saltreach', 1, 'You held the Glasswood while it was mended.'); return r; }; }
    // the greyed beasts at Felled Grove (encounters.js) were on Highcrown's doorstep
    { const ae0 = C.applyEncounterResult; C.applyEncounterResult = function (st, encId, opt, res) { const had = st.campaign.completed.includes('grey_grove'), out = ae0.apply(this, arguments);
        if (encId === 'grey_grove' && res && res.won && !had) C.fireShift(st, 'highcrown', 1, 'You cleared the grey out of Felled Grove.'); return out; }; }

    // ===== 4. Joining: one ladder, wood elves only =====
    // the titles are in S.RANK.ladders (gamestate.js), so a save can be mended before this file loads: the Council's; the Lodge's come with the split (step 4)
    { const cj0 = S.canJoin; S.canJoin = function (st, f, opts) { if (f !== F) return cj0.apply(this, arguments); opts = opts || {}; const cur = S.sworn(st);
        if ((st.factions.ranks || {})[F]) return { ok: false, reason: 'Already a member' };
        if (!elf(st)) return { ok: false, reason: 'The Wardens take only the clans\' own' };
        if (!opts.force && !fl(st).tryout_canopy) return { ok: false, tryout: true, reason: 'They want to see your work first: ' + C.JOBS[Q.tryout].name };
        if (!opts.force && S.getStanding(st, F) < S.RANK.standingNeeded[0]) return { ok: false, reason: 'Needs Friendly standing' };
        if (cur && !opts.leave) return { ok: false, leaves: cur, reason: 'You serve another power: leave them first' };
        return { ok: true, leaves: cur || null }; }; }
    { const iv0 = S.invitations; S.invitations = function (st) { const out = iv0.apply(this, arguments), dec = (st.factions.declined || {})[F];
        if (dec !== undefined && st.world.day - dec < S.RANK.inviteCooldownDays) return out;
        const c = S.canJoin(st, F, { leave: true }); if (c.ok) out.push({ faction: F, kind: 'join', title: S.RANK.ladders[F][0], leaves: c.leaves || null }); return out; }; }
    C.OFFER_WHO[F] = ['Captain Rhosyn', 'Captain Rhosyn'];
    { const th0 = C.tryoutHint; C.tryoutHint = function (st, f) { return f === F && !ready(st) && !C.jobActive(st, Q.tryout) ? null : th0.apply(this, arguments); }; }
    { const rh0 = C.rankHint; C.rankHint = function (st, f) { return rh0.apply(this, arguments) || (f === F && fl(st).inducted_canopy && S.getRank(st, F) && S.getRank(st, F).rank === 1 ? 'Captain Rhosyn will send for you when she has your orders.' : null); }; }

    // ===== 5. The scenes =====
    const talk = lines => C.lineStrings ? C.lineStrings(lines, true).join(' ') : lines.map(l => l.text || l).join(' ');
    const offer = { id: 'offer_canopy', who: 'rhosyn', at: 'sylvan_watch', offer: F, trip: st => C.jobOffers(st, 'sylvan_watch').some(o => o.id === Q.tryout),
      setup: 'Sylvan Watch, above the last of the stairs. The Wardens\' platform is as wide as a barn floor, and it has no rail. Captain Rhosyn Wynd is bent over a map with a river stone on each corner, and she does not look up.',
      lines: [S_('rhosyn', 'Three groves in nine days. Yours, and Ashbark\'s, and one that we found already dead. I have forty Wardens, and a Council that is still counting its voices.'),
        'She picks up one of the stones, and does not put it back.',
        S_('rhosyn', 'This one is not dead. Glasswood Spires, on the eastern shore. The trees there ring in the wind. Yesterday one stand of them stopped.'),
        S_('rhosyn', 'Clan Saltreach will not have it burned. Your Mother Ilwen has sent four seed-keepers who say that they can turn it, if they have one night and nothing eats them.'),
        S_('rhosyn', 'We do not know whether it can be done. We know that you have stood in front of the grey and not run. Stand there once more.')],
      options: [
        { id: 'take', label: '"We will hold it."', go: st => { const r = C.acceptJob(st, Q.tryout); if (!r || !r.ok) return { text: (r && r.reason) || 'Not now.' }; const lines = [S_('rhosyn', 'Then go tonight. And watch what they do with the roots. I will want to hear all of it.')]; return { lines, text: talk(lines), job: Q.tryout }; } },
        { id: 'later', label: '"Not yet."', go: () => { const lines = [S_('rhosyn', 'Then rest. That stand has a few days left in it. We would not count on more.')]; return { lines, text: talk(lines) }; } }] };
    const step = A.scene('fq_canopy_tryout', 'the_seed_keeper', 'glasswood_spires', A.jobOn('canopy_tryout', 'canopy_tryout_won'), A.FIGHTS.canopy_tryout.text,
      ['Four Fernwake seed-keepers are on their knees among the roots. They cut out the grey with small curved knives, and pack the wounds with wet clay and seed. They have one lantern between them, and they do not look up.',
        'The eldest of them: "Until the wind turns toward morning. After that it will live or it will not, and you may go home."', 'Something moves between the trunks. Then several things do.'], A.fightOpts('canopy_tryout', 'Hold until morning'));
    // sworn in: the token, the lore, a little standing. The first orders come with the first quest (step 2).
    const swear = (id, label, path, reply) => O(id, label, st => { C.deed(st, F, path, 2, { public: true, tag: 'fq' }); fl(st).oath_canopy = id; fl(st).inducted_canopy = mark(st); delete fl(st).induct_due_canopy;
      st.inventory.items[Q.token] = (st.inventory.items[Q.token] || 0) + 1; ['cw_ideal_mem', 'fig_caedran'].forEach(x => C.learn(st, x, 'Your oath')); S.changeStanding(st, F, 10, { reason: 'your oath', ripple: false });
      const lines = reply.concat(['She ties a green cord round your wrist, in a knot that does not slip.', S_('rhosyn', 'Watcher. Sleep tonight. In the morning the war chief and I will divide the forest between us, and I will send you your share of it.')]);
      return { lines, text: talk(lines), item: Q.token }; });
    const beacon = A.scene('fq_induct_canopy', 'captain_rhosyn', 'sylvan_watch', st => A.inductDue(st, F),
      'Sylvan Watch at nightfall, and the beacon is burning. Far off on the ridge another has answered it, and beyond that another. Every platform is full, and nobody is talking above a murmur.',
      [S_('rhosyn', 'The Council Fire has its four voices. Two spoke on the first day. One spoke when Ashbark\'s grove burned. One spoke this morning. You will be doing the sum. So have we all.'),
        'An old man in ferryman\'s grey comes to the middle of the platform, and the murmur stops.',
        S_('orlen', 'Hear the law before you hear the name. A war chief is made by four voices, for one war. The Wardens and the fires are his to command. When the war ends the title ends with it, and he is one of his clan again, and nothing more.'),
        S_('orlen', 'Caedran Brightash of clan Ashbark. Will you carry it? And will you lay it down?'),
        S_('caedran', 'I will carry it. And I will lay it down, and then I will sleep for a month.'),
        'There is some laughter, the tired kind. He is smiling too. He means it, and everyone on the platform can hear that he does.',
        'Orlen ties a red cord round his wrist, the war knot. Then Captain Rhosyn turns to you, and so does everyone else.',
        S_('rhosyn', 'A Watcher\'s oath is one line, and the end of it is yours. I stand between the grey and what?')],
      [swear('people', '"The people behind me."', 'light', [S_('rhosyn', 'Good. Then look behind you sometimes. Most of us forget to.')]),
        swear('forest', '"The forest. All of it."', 'gray', [S_('rhosyn', 'That is a great deal of forest. Begin with the part that you can see.')]),
        swear('grove', '"Nothing. I want to meet what took my grove."', 'dark', ['Caedran looks round at that.', S_('caedran', 'I know that one. I said it myself, the night ours burned.'), S_('rhosyn', 'It will carry you a long way. Take care that it sets you down again.')])], 'fig_rhosyn');
    [beacon, step, offer].forEach(m => { if (!C.MOVES.some(x => x.id === m.id)) C.MOVES.push(m); });

    C.validateFires = () => { const p = []; Object.entries(K).forEach(([id, k]) => { if (!C.NODES[k.at]) p.push(id + ': unknown place ' + k.at); if (!(k.start >= 0 && k.start <= top)) p.push(id + ': bad start'); });
      if (Object.keys(K).length !== 7) p.push('there are seven clans'); return p; };
    return true;
  }
  if (!go()) { let n = 0; (function wait() { if (go()) return; if (++n < 400 && typeof setTimeout === 'function') setTimeout(wait, 25); })(); }
})();
