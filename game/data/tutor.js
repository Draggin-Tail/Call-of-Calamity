/* First-week tutorial tips (design/tutorial_first_week.md). Pure rules and text, no screens. Needs campaign.js.
   Tips are on only for a race with a guide of its own (C.GUIDES in campaign.js; flags.tips_on, set when the game is made). Old saves never have the flag, so nothing changes for them.
   flags.tips_off silences everything; flags.tip_<id> marks a tip as seen. Phase 1: the screens. Phase 2 will add the first fight. */
(function () {
  function go() {
    const C = window.GAME_CAMPAIGN, S = window.GAME_SAVE;
    if (C.TUTOR) return;
    const fl = st => st.world.flags;
    // ctx is the screen the tip belongs to; the shell asks for the next unseen tip of that screen.
    const TIPS = [
      { id: 't_map', ctx: 'map', title: 'The map', text: 'Tap a place to see what it offers. Gold markers have work for you. A dashed ? is a road you have not walked yet.' },
      { id: 't_place', ctx: 'place', title: 'A place', text: 'Every place has its own shop, tavern, people to hire or jobs. They are open to you only while your party stands there.' },
      { id: 't_road', ctx: 'road', title: 'On the road', text: 'Each road takes a day, and the road can bring trouble or a lucky find. Zones marked with crossed swords are where trouble finds travellers.' },
      { id: 't_roster', ctx: 'party', title: 'Your roster', text: 'The people you take into a fight are your party. The rest wait at home and still learn from your wins. Tap anyone to teach them skills or change their gear and class. Do it between fights, never in one.' },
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
    C.tipFarewell = st => { const f = fl(st); if (!C.tipOn(st) || !f.guide_done || f.guide_off || f.tip_g_send) return null; f.tip_g_send = 1; return C.guideOf(st).farewell || C.FAREWELL; };
    // ---- The crossroads coach (design/tutorial_first_week.md, phase 4): what to do next, in plain words, for a player who knows nothing. ----
    // Pure: the shell passes what is on screen (ui = { tab, moving, sheet: null | { title, node }, btns: [button texts in the open sheet] }) and gets
    // { step, say, hl } back. hl says what to ring: { node: id } | { tab: 'Map' } | { btn: RegExp } (a button in the open sheet) | { stv: RegExp } (a button on a person's own screen) | { sel: css } (anything else, such as the victory screen's button). ui.victory is true while the victory screen is up. Shown until the checklist is done.
    const nm = id => (C.NODES[id] || {}).name || id;
    const has = (ui, re) => (ui.btns || []).some(b => re.test(b));
    const FIRST = [/^Onward$/, /^Continue the journey$/, /^Continue$/, /^Go and explore$/, /^Close$/];
    function generic(ui) {
      const re = FIRST.find(r => has(ui, r));
      return re ? { say: 'Read this, then tap ' + re.source.replace(/[\^$]/g, '') + ' to carry on.', hl: { btn: re } } : { say: 'Read this, then close it to carry on.' };
    }
    // walk to a place on the map: tap its marker, then Travel here
    function walkTo(ui, id, extra, st) {
      const name = nm(id);
      if (st && !C.isDiscovered(st, id)) { // not on the map yet: it shows as a dashed ? road once you have stood in a place next to it
        const near = Object.keys(C.NODES[id].links).find(l => C.isDiscovered(st, l)), seen = near && ((st.world.nodes[near] || {}).visited || st.world.location === near);
        if (ui.moving && !ui.sheet) return { say: 'Your party is walking. Each road takes a day. Wait until it arrives.' };
        if (ui.sheet && /unmarked road/i.test(ui.sheet.title || '')) return { say: 'This card is about a road you have not walked. Tap the gold Follow the road button at the bottom. It leads to ' + name + '.', hl: { btn: /^Follow the road/ } };
        if (ui.sheet) return generic(ui);
        if (ui.tab !== 'map') return { say: 'First, tap Map at the bottom of the screen.', hl: { tab: 'Map' } };
        if (!seen) return walkTo(ui, near, name + ' is past ' + nm(near) + '. Go there first.', st);
        return { say: name + ' is down a road you have not walked yet. Tap the glowing ? marker on the map.', hl: { unk: id } };
      }
      if (ui.moving && !ui.sheet) return { say: 'Your party is walking. Each road takes a day. Wait until it arrives.' };
      if (ui.sheet) {
        if (ui.sheet.node === id) return { say: 'This card is about ' + name + '. Scroll to the bottom and tap the gold button that says Travel here.', hl: { btn: /^Travel here/ } };
        if (ui.sheet.node) return { say: 'That is a different place. Tap Close, then tap ' + name + ' on the map.', hl: { btn: /^Close$/ } };
        return generic(ui);
      }
      if (ui.tab !== 'map') return { say: 'First, tap Map at the bottom of the screen.', hl: { tab: 'Map' } };
      return { say: 'Tap the glowing ' + name + ' marker on the map. A card about the place opens.' + (extra ? ' ' + extra : ''), hl: { node: id } };
    }
    const canLearn = C.guideCanLearn;
    const COACH = {
      gear: (st, ui) => {
        const G = C.guideOf(st), home = G.home;
        if (ui.sheet && /shop$/.test(ui.sheet.title || '')) return { say: 'Each item has a gold button with its price. Tap the price of anything you can afford to buy it.', hl: { btn: /^\d+ g$/ } };
        if (ui.sheet && ui.sheet.node === home) return { say: 'This card is about ' + nm(home) + '. Tap the Shop button on it.', hl: { btn: /^Shop$/ } };
        if (st.world.location !== home) return walkTo(ui, home, '', st);
        if (ui.sheet) return generic(ui);
        if (ui.tab !== 'map') return { say: 'First, tap Map at the bottom of the screen.', hl: { tab: 'Map' } };
        return { say: 'You are standing in ' + nm(home) + '. Tap your party glowing on the map to open the ' + G.card + '.', hl: { node: home } };
      },
      // ui.status is the open person's screen: { id, mode, lt: 'skills' | 'passives', lc: a class opened from the class tree, pick: the row tapped }
      skills: (st, ui) => {
        if (ui.sheet) return generic(ui);
        const v = ui.status, u = v && st.roster.find(x => x.id === v.id);
        if (u) {
          const back = { stv: /^Back$/ };
          if (v.mode !== 'status' && v.mode !== 'learn') return { say: 'Skills are on another screen. Tap Back, then tap Learn.', hl: back };
          const L = S.learnable(u, v.lc || u.primary), pas = v.lt === 'passives', open = (pas ? L.passives : L.skills).filter(x => x.affordable), key = x => (pas ? 'l:' : 'a:') + x.id;
          if (v.mode === 'learn' && open.some(x => key(x) === v.pick)) return { say: 'Read what it does. If you like it, tap the gold Learn button. If not, tap another.', hl: { stv: /^Learn · / } };
          if (C.guideTaught(u) || !canLearn(u)) {
            const more = C.guideTaught(u) && canLearn(u) ? u.name + ' has JP left for another skill, if you like. ' : '', next = st.roster.find(x => x !== u && !C.guideTaught(x) && canLearn(x));
            if (next) return { say: more + 'Tap the ▸ arrow at the top and choose some skills for ' + next.name + ' too.', hl: { sel: '#stv button[aria-label="Next unit"]' } };
            return { say: more + 'Everyone has something new. Tap Back to carry on.', hl: back };
          }
          if (v.mode === 'status') return { say: 'Choose some skills for ' + u.name + '. Tap Learn to see what ' + (S.sexOf(u) === 'f' ? 'she' : 'he') + ' can pick up.', hl: { stv: /^Learn$/ } };
          if (!open.length) return { say: 'There is not enough JP for anything on this list. Tap ' + (pas ? 'Skills' : 'Passives') + ' at the top, or tap Back.', hl: back };
          return { say: 'Each ' + (pas ? 'passive' : 'skill') + ' shows its price in JP. Tap one to read about it.', hl: { sel: '#stv .stv-row[data-k="' + key(open[0]) + '"]' } };
        }
        if (ui.tab !== 'party') return { say: 'Before you take the road, choose some skills for each member of your party. Tap Roster at the bottom of the screen.', hl: { tab: 'Roster' } };
        const t = st.roster.find(x => !C.guideTaught(x) && canLearn(x)) || st.roster[0];
        return { say: 'Everyone in your party has JP to spend. Choose some skills for each of them. Start with ' + t.name + ': tap the card.', hl: { sel: '#sh-main .card[data-unit="' + t.id + '"]' } };
      },
      fight: (st, ui) => {
        const zone = C.guideOf(st).zone;
        if (has(ui, /^Start battle$/)) return { say: 'This is the battle briefing. Tap Start battle. Hints will help you as you go.', hl: { btn: /^Start battle$/ } };
        if (has(ui, /^Fight$/)) return { say: 'Trouble found you. Tap Fight to stand your ground.', hl: { btn: /^Fight$/ } };
        if (has(ui, /^Fight: /)) return { say: 'Tap the Fight button to start the battle.', hl: { btn: /^Fight: / } };
        if (st.world.location === zone && !ui.sheet && !ui.moving) return { say: 'Trouble finds travellers here. Walk to a place nearby, then walk back to ' + nm(zone) + '.' };
        return walkTo(ui, zone, 'Zones with crossed swords are where trouble finds travellers. Walk in and you will be asked to fight.', st);
      },
      factions: (st, ui) => ui.sheet ? generic(ui) : ui.tab === 'factions' ? { say: 'Read what each power says about you.' } : { say: 'Tap Factions at the bottom of the screen. It shows who holds the roads and who is watching you.', hl: { tab: 'Factions' } }
    };
    // a step with no words of its own is a walk to its place (the guide's `at`)
    const coachFor = (st, id) => COACH[id] || (C.guideOf(st).at[id] ? (s, ui) => walkTo(ui, C.guideOf(s).at[id], '', s) : null);
    // the map lesson: four taps of the controls before the checklist starts. Quiet for saves that are already under way (any checklist step done).
    const LESSON = [
      { id: 'mc_zoom', say: 'The map opens zoomed in close. Zoom out to see more: put two fingers on the map and slide them together (pinch). Or tap the gold − button at the top right of the map.', mouse: 'The map opens zoomed in close. Zoom out to see more: turn the mouse wheel toward you. Or click the gold − button at the top right of the map.', hl: { sel: '.zc button[aria-label="Zoom out"]' } },
      { id: 'mc_move', say: 'Now look around. Put one finger on the map and swipe. The map slides under your finger. Try it now.', mouse: 'Now look around. Hold the left mouse button on the map and drag. The map slides with the pointer. Try it now.' },
      { id: 'mc_centre', say: 'Lost? Tap the ◎ button at the top right of the map. It brings your party back to the middle of the screen.', hl: { sel: '.zc button[aria-label="Back to your party"]' } },
      { id: 'mc_key', say: 'Last one. Tap the ? button at the top right of the map. It is the map key, and it tells you what every marker means.', hl: { sel: '.zc button[aria-label="Map key"]' } }
    ];
    const lessonOn = st => { const f = fl(st); return !!(f.opening && !f.guide_none && !f.guide_off && !f.guide_done && !f.mc_done && C.GUIDE && f.tips_on && !f.tips_off && !Object.keys(f).some(k => /^gd_/.test(k))); };
    C.LESSON = LESSON;
    C.lessonStep = st => lessonOn(st) ? LESSON.find(x => !fl(st)[x.id]) || null : null;
    // the shell reports each control as the player uses it; only the step being taught counts
    C.lessonMark = (st, id) => { const cur = C.lessonStep(st); if (!cur || cur.id !== id) return false; fl(st)[id] = 1; if (!C.lessonStep(st)) fl(st).mc_done = 1; return true; };
    C.guideCoach = (st, ui) => {
      const f = fl(st); if (!f.opening || f.guide_none || f.guide_off || f.guide_done || !C.GUIDE) return null;
      const ls = C.lessonStep(st);
      if (ls) { ui = ui || {}; const n = LESSON.indexOf(ls), head = { lesson: 1, id: ls.id, step: 'Learn the map', n, of: LESSON.length, title: 'Map controls' };
        if (ui.sheet) { const g = generic(ui); return Object.assign(head, { say: g.say, hl: g.hl || null }); }
        if (ui.tab !== 'map') return Object.assign(head, { say: 'Tap Map at the bottom of the screen to see the world.', hl: { tab: 'Map' } });
        return Object.assign(head, { say: (ui.mouse && ls.mouse) || ls.say, hl: ls.hl || null }); }
      const gs = C.guideState(st), 
        // nobody can afford anything (the JP sits in a class they left): coach the next step rather than one that cannot be done now
        nx = gs.steps.find(x => !x.done && !(x.id === 'skills' && !st.roster.some(u => C.guideTaught(u) || canLearn(u)))); if (!nx || !coachFor(st, nx.id)) return null; ui = ui || {};
      const r = (ui.moving && !ui.sheet ? { say: 'Your party is walking. Each road takes a day. Wait until it arrives.' } : ui.victory && !ui.sheet ? { say: 'You won. Tap the gold button at the bottom of the screen to carry on.', hl: { sel: '#vic .vic-go' } } : coachFor(st, nx.id)(st, ui)) || {}; return { id: nx.id, title: gs.title, step: nx.title, say: r.say || nx.hint, hl: r.hl || null, n: gs.steps.filter(x => x.done).length, of: gs.steps.length };
    };
    C.tipSkip = st => { fl(st).tips_off = 1; };
    C.tipResume = st => { delete fl(st).tips_off; fl(st).tips_on = 1; };
    C.tipList = st => TIPS.filter(t => C.tipSeen(st, t.id));
    C.tipReset = (st, id) => { delete fl(st)['tip_' + id]; };
    // A new game starts with tips on for a race that has a guide; the others start without.
    const make = C.newGame;
    C.newGame = function (opts) { const st = make.apply(this, arguments); if (st.player && C.GUIDES[st.player.race]) fl(st).tips_on = 1; return st; };
    // Saves made before the skills step: past the first step they get its JP now; past the first fight the step is not asked of them.
    const rep = S.repair;
    S.repair = function () { const r = rep.apply(this, arguments), st = r && r.state, f = st && st.world && st.world.flags;
      if (f && f.gd_gear && !f.g_jp && !f.guide_done && !f.guide_none) { if (f.gd_fight) { f.g_jp = 1; f.gd_skills = 1; } else C.guideJP(st, C.guideOf(st).steps.find(g => g.id === 'gear').jp); }
      return r; };
    C.validateTutor = () => { const bad = [], seen = {}; TIPS.forEach(t => { if (seen[t.id]) bad.push('duplicate ' + t.id); seen[t.id] = 1; if (!t.text || !t.title || !t.ctx) bad.push('incomplete ' + t.id); if (/\b(light|gray|dark)\b/i.test(t.text)) bad.push('label word in ' + t.id); });
      [C.FAREWELL].concat(Object.values(C.GUIDES).map(g => g.farewell).filter(Boolean)).forEach(b => { if (/\b(light|gray|dark)\b|\d/i.test(b.text + b.points.join(' '))) bad.push('label word or number in the send-off'); });
      Object.entries(C.GUIDES).forEach(([r, g]) => { [g.home, g.zone].concat(Object.values(g.at), ...g.steps.map(x => x.lead || [])).forEach(id => { if (!C.NODES[id]) bad.push(r + ' guide: unknown place ' + id); });
        if (!C.NODES[g.home].shop) bad.push(r + ' guide: no shop at ' + g.home); if (C.STARTS[r].location !== g.home) bad.push(r + ' guide: home is not the start'); });
      return bad; };
  }
  // wait for the core, as the other story files do
  (function wait(n) { if (window.GAME_CAMPAIGN && window.GAME_SAVE && window.GAME_CAMPAIGN.newGame) return go(); if (n > 400) return; setTimeout(() => wait(n + 1), 25); })(0);
})();
