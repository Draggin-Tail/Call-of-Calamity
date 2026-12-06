/* First-week tutorial tips (design/tutorial_first_week.md). Pure rules and text, no screens. Needs campaign.js.
   Tips are on only for a human start (flags.tips_on, set when the game is made). Old saves never have the flag, so nothing changes for them.
   flags.tips_off silences everything; flags.tip_<id> marks a tip as seen. Phase 1: the screens. Phase 2 will add the first fight. */
(function () {
  function go() {
    const C = window.GAME_CAMPAIGN, S = window.GAME_SAVE;
    if (C.TUTOR) return;
    const fl = st => st.world.flags;
    // ctx is the screen the tip belongs to; the shell asks for the next unseen tip of that screen.
    const TIPS = [
      { id: 't_map', ctx: 'map', title: 'The map', text: 'Tap a place to see what it offers. Gold markers have work for you. A dashed ? is a road you have not walked yet.' },
      { id: 't_place', ctx: 'place', title: 'A place', text: 'A shop, a tavern, recruits and jobs show here, but only while your party stands in the place. Walk there first.' },
      { id: 't_road', ctx: 'road', title: 'On the road', text: 'Each road takes a day, and the road can bring trouble or a lucky find. Zones marked with crossed swords are where trouble finds travellers.' },
      { id: 't_roster', ctx: 'party', title: 'Your roster', text: 'The people you take into a fight are your party. The rest wait at home and still learn from your wins. Tap anyone to change their gear and class between fights, never in one.' },
      { id: 't_journal', ctx: 'quests', title: 'The journal', text: 'Every job shows its next step and where to go. Show on map points the way. A red dot on this tab means something is waiting for you.' },
      { id: 't_factions', ctx: 'factions', title: 'The powers', text: 'Your standing with each power moves with what you do, and the others notice. A red dot on this tab means a power wants a word with you.' },
      // the first fight (asked for by id from the battle; see C.tipGet)
      { id: 'b_place', ctx: 'battle', title: 'Place your party', text: 'Tap one of your people, then a blue tile to move them there. Press Begin battle when you are ready. Higher ground is an edge.' },
      { id: 'b_order', ctx: 'battle', title: 'Turn order', text: 'The faces across the top are who acts next. A lighter turn brings your next one round sooner.' },
      { id: 'b_move', ctx: 'battle', title: 'Your turn', text: 'Tap Move, then a lit tile, then confirm. A move costs the same however far you walk. Moving is not required.' },
      { id: 'b_hit', ctx: 'battle', title: 'Striking', text: 'Pick a skill, tap a foe it can reach, then confirm. The preview shows what it would do before you commit.' },
      { id: 'b_height', ctx: 'battle', title: 'Height', text: 'Ground matters. Climbing a ledge costs extra, drops hurt if they are far, and the high ground gives a better shot.' },
      { id: 'b_ap', ctx: 'battle', title: 'Action points', text: 'Every point you spend delays your next turn. You do not have to spend them all.' },
      { id: 'b_end', ctx: 'battle', title: 'Ending a turn', text: 'Out of points. Press End turn to pass to the next unit. You can also end early.' },
      { id: 'b_win', ctx: 'result', title: 'After the fight', text: 'The whole roster shares the spoils. People who stayed home still learn a little, so nobody falls behind.' },
      { id: 't_menu', ctx: 'menu', title: 'Menu', text: 'Save here, in a slot you can load later. Help below keeps every tip you have seen, so none are lost.' }
    ];
    C.TUTOR = { TIPS };
    C.tipOn = st => !!(st && st.world && fl(st).tips_on && !fl(st).tips_off);
    C.tipSeen = (st, id) => !!fl(st)['tip_' + id];
    C.tipMark = (st, id) => { fl(st)['tip_' + id] = 1; };
    C.tipNext = (st, ctx) => (C.tipOn(st) ? TIPS.find(t => t.ctx === ctx && !C.tipSeen(st, t.id)) || null : null);
    C.tipGet = (st, id) => (C.tipOn(st) && !C.tipSeen(st, id) ? TIPS.find(t => t.id === id) || null : null);
    // the first fight of the game (no fight won yet) is coached; later fights are not
    C.tipCoach = st => !!(C.tipOn(st) && !fl(st).g_fight);
    // The send-off: shown once, when the crossroads checklist is finished (not when it was skipped), to a player who still has tips on.
    C.FAREWELL = { title: 'The road is yours', text: 'That is the crossroads: three powers, each with a road of its own, and a great deal more past them. Nobody will tell you where to go now. A few ways to begin:',
      points: ['Take work. Rivermeet and Pennant Green both have people who pay for steady swords.',
        'Follow the leads you were given. Crown Keep, Canalgate and Orchard Row are on your map now.',
        'Fight on the road to make your people stronger, and recruit more wherever a hall or market takes them.',
        'Save from the Menu whenever you like. Help there keeps every tip you have seen.'] };
    C.tipFarewell = st => { const f = fl(st); if (!C.tipOn(st) || !f.guide_done || f.guide_off || f.tip_g_send) return null; f.tip_g_send = 1; return C.FAREWELL; };
    C.tipSkip = st => { fl(st).tips_off = 1; };
    C.tipResume = st => { delete fl(st).tips_off; fl(st).tips_on = 1; };
    C.tipList = st => TIPS.filter(t => C.tipSeen(st, t.id));
    C.tipReset = (st, id) => { delete fl(st)['tip_' + id]; };
    // A new human game starts with tips on; other races start without (they have no guide yet).
    const make = C.newGame;
    C.newGame = function (opts) { const st = make.apply(this, arguments); if (st.player && st.player.race === 'human') fl(st).tips_on = 1; return st; };
    C.validateTutor = () => { const bad = [], seen = {}; TIPS.forEach(t => { if (seen[t.id]) bad.push('duplicate ' + t.id); seen[t.id] = 1; if (!t.text || !t.title || !t.ctx) bad.push('incomplete ' + t.id); if (/\b(light|gray|dark)\b/i.test(t.text)) bad.push('label word in ' + t.id); });
      if (/\b(light|gray|dark)\b|\d/i.test(C.FAREWELL.text + C.FAREWELL.points.join(' '))) bad.push('label word or number in the send-off'); return bad; };
  }
  // wait for the core, as the other story files do
  (function wait(n) { if (window.GAME_CAMPAIGN && window.GAME_SAVE && window.GAME_CAMPAIGN.newGame) return go(); if (n > 400) return; setTimeout(() => wait(n + 1), 25); })(0);
})();
