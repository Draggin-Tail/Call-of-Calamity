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
      { id: 't_menu', ctx: 'menu', title: 'Menu', text: 'Save here, in a slot you can load later. Help below keeps every tip you have seen, so none are lost.' }
    ];
    C.TUTOR = { TIPS };
    C.tipOn = st => !!(st && st.world && fl(st).tips_on && !fl(st).tips_off);
    C.tipSeen = (st, id) => !!fl(st)['tip_' + id];
    C.tipMark = (st, id) => { fl(st)['tip_' + id] = 1; };
    C.tipNext = (st, ctx) => (C.tipOn(st) ? TIPS.find(t => t.ctx === ctx && !C.tipSeen(st, t.id)) || null : null);
    C.tipSkip = st => { fl(st).tips_off = 1; };
    C.tipResume = st => { delete fl(st).tips_off; fl(st).tips_on = 1; };
    C.tipList = st => TIPS.filter(t => C.tipSeen(st, t.id));
    C.tipReset = (st, id) => { delete fl(st)['tip_' + id]; };
    // A new human game starts with tips on; other races start without (they have no guide yet).
    const make = C.newGame;
    C.newGame = function (opts) { const st = make.apply(this, arguments); if (st.player && st.player.race === 'human') fl(st).tips_on = 1; return st; };
    C.validateTutor = () => { const bad = [], seen = {}; TIPS.forEach(t => { if (seen[t.id]) bad.push('duplicate ' + t.id); seen[t.id] = 1; if (!t.text || !t.title || !t.ctx) bad.push('incomplete ' + t.id); if (/\b(light|gray|dark)\b/i.test(t.text)) bad.push('label word in ' + t.id); }); return bad; };
  }
  // wait for the core, as the other story files do
  (function wait(n) { if (window.GAME_CAMPAIGN && window.GAME_SAVE && window.GAME_CAMPAIGN.newGame) return go(); if (n > 400) return; setTimeout(() => wait(n + 1), 25); })(0);
})();
