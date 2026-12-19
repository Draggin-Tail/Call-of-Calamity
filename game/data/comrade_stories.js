/* Comrade stories, phase 2 (design/comrade_classes.md): Hester Marsh's "The Small Book" and Brannoc Thorne's "Where Did They Go".
   Each story runs in three steps after the comrade joins. A step is a journal job (C.JOBS cs_<id>_<n>, hidden from boards and rumours, started by
   this file, never reported) with one place to go; its scene is a Move that trips there while the comrade rides with you (not away). A fight in
   a scene is the road-fight slot (st.world.wander, enc.comradeFight); a win sets the step's fight flag and opens the follow-up scene at once.
   Step 1 starts on joining (while you serve their faction); steps 2 and 3 a week after the step before. Step 2 opens the class's story-2 skill,
   step 3 its capstone (S.comradeStory). No unique kit (user, 2026-12-19).
   Story fights carry objective.must (the comrade deploys and can't be sent back) and, for Marsh's first, objective.keep (if she falls, it is lost).
   State: the comrade's record (C.comradeRecord) gains story { step, day, price }. Flags: cs_<id>_<n>_won, cs_<id>_<n>_done, marsh_forged,
   marsh_ruined_brask, marsh_burned_book, marsh_second_book, thorne_reform, thorne_left.
   Needs comrades_join.js (C.COMRADES), intrigue_cast.js (Moves), faction_work.js (C.deed), faction_life.js (C.lifeHall). */
(function () {
  function go() {
    const C = window.GAME_CAMPAIGN, S = window.GAME_SAVE, D = window.GAME_DATA;
    if (!C || !S || !D || !C.COMRADES || !C.comradeRecord || !C.MOVES || !C.chooseMove || !C.moveBeat || !C.deed || !C.learn || !C.lifeHall || !C.lifeTalk || !C.lifeTopics || !C.objectiveText) return false;
    if (C.COMRADE_STORY) return true;
    const fl = st => st.world.flags, day = st => st.world.day, mark = st => Math.max(1, day(st));
    const SP = (who, text) => ({ who, text }), said = (lines, more) => Object.assign({ lines, text: C.lineStrings ? C.lineStrings(lines, true).join(' ') : lines.map(l => l.text || l).join(' ') }, more || {});
    const E = s => s.split(',').map(x => { const [primary, name] = x.split(':'); return { primary, name }; });
    const name = id => D.comrades[id].name, first = id => ({ marsh: 'Marsh', thorne: 'Thorne' })[id] || name(id);
    const rankOf = (st, f) => { const r = S.getRank(st, f); return r && !r.dormant ? r.rank : 0; };
    const proofHeld = (st, sid) => { const p = st.world.dossier && st.world.dossier.proof && st.world.dossier.proof[sid]; return !!(p && p.held); };
    const unitOf = (st, id) => st.roster.find(u => u.comrade === id) || ((C.comradeRecord(st, id) || {}).unit) || null;
    const withUs = (st, id) => { const u = st.roster.find(x => x.comrade === id); return !!u && !(S.isAway && S.isAway(st, u.id)); };
    const story = (st, id) => { const r = C.comradeRecord(st, id); return r ? (r.story = r.story || { step: 0, day: 0 }) : null; };
    const K = C.COMRADE_STORY = {
      wait: 7,   // days between steps
      steps: {
        marsh: [{ name: 'The Small Book', at: 'debtors_tower', text: 'Go with Marsh to Debtors\' Tower', start: st => rankOf(st, 'syndicate') > 0 },
          { name: 'Paid in Full', at: 'ledgerhall', text: 'Go with Marsh to the books at Ledgerhall' },
          { name: 'Foreclosure', at: 'ledgerhall', text: 'Answer Factor Brask at Ledgerhall' }],
        thorne: [{ name: 'The Transfer Orders', at: 'orchard_row', text: 'Find Novice Aldric at Orchard Row', start: st => rankOf(st, 'synod') > 0 },
          { name: 'Under Vol\'Dun', at: 'blackstone_archive', text: 'Go down the lower stair of the Blackstone Archive with Thorne' },
          { name: 'Reform or Leave', at: 'cinder_gate', text: 'Meet Examiner Hesketh at ' + ((C.NODES.cinder_gate || {}).name || 'the gate') }]
      },
      price: st => { const g = C.goldFor ? C.goldFor(S.leaderLevel(st)) : 75; return Math.max(50, Math.round(2 * g / 5) * 5); }   // Marsh's honest buy-out: two Syndicate jobs' worth
    };
    const jobId = (id, n) => 'cs_' + id + '_' + n, doneFlag = (id, n) => jobId(id, n) + '_done', wonFlag = (id, n) => jobId(id, n) + '_won';
    Object.entries(K.steps).forEach(([id, list]) => list.forEach((s, i) => {
      C.JOBS[jobId(id, i + 1)] = { name: name(id) + ': ' + s.name, giver: D.comrades[id].faction, at: s.at, comradeStory: id, steps: [{ text: s.text, flag: doneFlag(id, i + 1), at: s.at }],
        done: '', reward: {} }; }));
    { const jh0 = C.jobHidden; C.jobHidden = function (st, jid) { const j = C.JOBS[jid]; if (j && j.comradeStory) return true; return jh0 ? jh0.apply(this, arguments) : false; }; }
    { const v0 = C.validate; C.validate = function () { return v0.apply(this, arguments).filter(x => !/^job cs_(marsh|thorne)_\d: nothing sets flag/.test(x)); }; }

    // ---- starting a step, finishing one ----
    function due(st, id) {   // the next step to start, or 0
      const r = C.comradeRecord(st, id), s = story(st, id); if (!r || r.state !== 'joined' || !s) return 0;
      const n = s.step + 1, list = K.steps[id]; if (n > list.length || C.jobsOf(st)[jobId(id, n)]) return 0;
      if (n === 1) return list[0].start(st) ? 1 : 0;
      return day(st) - s.day >= K.wait ? n : 0;
    }
    C.comradeStoryTick = function (st) {   // starts any step that is due; returns notes for the news
      const out = [];
      Object.keys(K.steps).forEach(id => { const n = due(st, id); if (!n) return;
        C.jobsOf(st)[jobId(id, n)] = { state: 'active', day: day(st), seen: {} };
        if (id === 'marsh' && n === 2) story(st, id).price = K.price(st);
        out.push(NEWS[id][n - 1]); });
      return out;
    };
    const NEWS = {
      marsh: ['Marsh has something to show you, at Debtors\' Tower. (Journal: The Small Book)', 'A letter for Marsh from Debtors\' Tower. She reads it twice and asks you to come with her to Ledgerhall. (Journal: Paid in Full)',
        'A writ comes for Marsh, sealed in Factor Brask\'s wax. She asks you to meet him at Ledgerhall. (Journal: Foreclosure)'],
      thorne: ['Thorne wants to find Novice Aldric at Orchard Row. (Journal: The Transfer Orders)', 'Thorne is ready to go below the Blackstone Archive. (Journal: Under Vol\'Dun)',
        'Examiner Hesketh has sent for Thorne. He asks you to come. (Journal: Reform or Leave)']
    };
    function complete(st, id, n) {   // the step is done: the job closes, and steps 2 and 3 open a story skill
      const s = story(st, id); s.step = n; s.day = mark(st); fl(st)[doneFlag(id, n)] = mark(st);
      const j = C.jobsOf(st)[jobId(id, n)]; if (j) { j.state = 'done'; j.doneDay = day(st); }
      const u = unitOf(st, id), got = n >= 2 && u ? S.comradeStory(u, n) : [];
      return got.map(a => first(id) + ' learns ' + D.abilities[a].n + '.');
    }
    function fight(st, id, n, F) {   // a story fight in the road-fight slot; a loss lets you try again
      const at = st.world.location, region = C.NODES[at].region, lv = S.leaderLevel(st);
      const enc = { name: F.name, map: C.mapFor(st, region, at), rec: lv + (F.hard || 0), enemyFaction: F.faction, enemies: F.enemies.map(e => Object.assign({}, e)),
        objective: Object.assign({ type: 'rout' }, F.objective || {}, { must: id }), once: false, wander: true, comradeFight: { id, n, after: F.after },
        reward: { xp: 80 + 15 * lv + (F.hard ? 30 : 0), gold: 15 + 5 * lv } };
      st.world.wander = { kind: 'fight', region, from: at, to: at, day: day(st), enc, text: F.text }; C.ENCOUNTERS.wander = enc;
      return { fight: F.name, text: F.text, repeat: true };
    }
    { const ae0 = C.applyEncounterResult; C.applyEncounterResult = function (st, encId, opt, res) { const En = C.ENCOUNTERS[encId], out = ae0.apply(this, arguments);
        const cf = En && En.comradeFight;
        if (cf && res && res.won) { fl(st)[wonFlag(cf.id, cf.n)] = mark(st); const M = st.world.moves; if (M && !M.pending && cf.after) M.pending = cf.after; }   // the follow-up plays at once
        return out; }; }
    { const ot0 = C.objectiveText; C.objectiveText = function (ob) { const t = ot0.apply(this, arguments);
        return ob && ob.keep && D.comrades[ob.keep] ? t + ' Keep ' + first(ob.keep) + ' standing: if ' + (D.comrades[ob.keep].sex === 'f' ? 'she' : 'he') + ' falls, the fight is lost.' : t; }; }

    // ---- the scenes ----
    const on = (id, n) => st => C.jobActive(st, jobId(id, n)) && !fl(st)[wonFlag(id, n)] && !fl(st)[doneFlag(id, n)] && withUs(st, id);
    const after = (id, n) => st => C.jobActive(st, jobId(id, n)) && !!fl(st)[wonFlag(id, n)] && !fl(st)[doneFlag(id, n)] && withUs(st, id);
    const later = { id: 'later', label: 'Not yet', go: () => ({ repeat: true, text: 'It will still be there when you come back.' }), hint: 'Walk away for now. It waits for you here.' };
    const fightOpt = (label, fn) => ({ id: 'fight', label, go: fn, hint: 'A fight. Lose, and you can come back and try again.' });
    const end = (id, n, lines) => st => { const learned = complete(st, id, n); return said(lines.concat(learned)); };
    const FIGHTS = {
      marsh1: { name: 'Brask\'s collectors', faction: 'syndicate', enemies: E('rogue:Collector,warrior:Hired Fist,marksman:Hired Rifle'), objective: { keep: 'marsh' }, after: 'cs_marsh_1b',
        text: 'Brask\'s collectors come down the stair of Debtors\' Tower. They want Marsh\'s purse, and they do not much mind how they get it. Keep her standing.' },
      marsh3: { name: 'The counting-room', faction: 'syndicate', enemies: E('rogue:Collector,warrior:Hired Fist,marksman:Hired Rifle,bulwark:Tower Bailiff'), objective: { type: 'survive', turns: 5 }, hard: 1, after: 'cs_marsh_3b',
        text: 'Brask\'s collectors come for Marsh across the counting-room floor. Hold until the clerks come in at noon.' },
      thorne1: { name: 'The Examiner\'s men', faction: 'synod', enemies: E('inquisitor:Examiner\'s Man,warrior:Chantry Guard,scout:Chantry Runner'), after: 'cs_thorne_1b',
        text: 'Examiner Hesketh\'s men have Novice Aldric against the wall. They turn when Thorne fills the doorway.' },
      thorne2: { name: 'The lower stair', faction: 'synod', enemies: E('sentinel:Stair Warden,inquisitor:Stair Warden,wizard:Archive Keeper'), hard: 1, after: 'cs_thorne_2b',
        text: 'The wardens of the lower stair do not ask for a seal. They come up the steps with their blades out.' },
      thorne3: { name: 'Examiner Hesketh', faction: 'synod', enemies: E('inquisitor:Examiner Hesketh,warrior:Chantry Guard,sentinel:Gate Warden,apprentice:Examiner\'s Clerk'), objective: { type: 'leader', leader: 0 }, hard: 1, after: 'cs_thorne_3b',
        text: 'Hesketh means to take the Ledger by the book. His book has a great many men in it.' }
    };
    const forgeFound = st => !!fl(st).marsh_forged && ((st.world.rng || 0) + fl(st).marsh_forged) % 3 === 0;   // one time in three, Brask finds the forgery
    const MOVES = [
      // ---- Hester Marsh: The Small Book ----
      { id: 'cs_marsh_1', who: 'marsh', at: 'debtors_tower', trip: on('marsh', 1),
        setup: 'Marsh stops at the foot of Debtors\' Tower and takes a small book from inside her coat. It is bound in plain board and worn soft at the corners.',
        lines: [SP('marsh', 'Every debt in here, I wrote. Each one I now believe was wrong. A family bound for one bad harvest. A widow charged for her husband\'s funeral.'),
          SP('marsh', 'The first payment is mine to make, from my own purse. The family is on the fourth floor.'),
          'Men in Syndicate grey wait on the stair above. Factor Brask\'s collectors. They have been waiting for her.'],
        options: [fightOpt('Stand with her', st => fight(st, 'marsh', 1, FIGHTS.marsh1)), later] },
      { id: 'cs_marsh_1b', who: 'marsh', at: 'debtors_tower', trip: after('marsh', 1),
        setup: 'On the fourth floor, the family counts Marsh\'s coins twice, then a third time. Nobody says anything for a while.',
        lines: [SP('marsh', 'One. I have counted the rest.')],
        options: [{ id: 'go', label: 'Go on', go: end('marsh', 1, ['She writes a line in the small book and closes it.']) }] },
      { id: 'cs_marsh_2', who: 'marsh', at: 'ledgerhall', trip: on('marsh', 2),
        setup: 'Ledgerhall. The family\'s debt is back in the books, a week after Marsh paid it, in Factor Brask\'s own hand: bought up again, with interest, to keep them bound.',
        lines: [SP('marsh', 'He bought it back the day after we paid. He will do the same for every name in my book.'),
          SP('marsh', 'I want them cancelled. All of them, and for good. There are two ways to do it.')],
        options: [
          { id: 'forge', label: 'Forge the cancellations in the books', hint: 'Quick, and every family goes free at once. If the forgery is ever found, the Syndicate will not forgive it.',
            go: st => { fl(st).marsh_forged = mark(st); C.deed(st, 'syndicate', 'gray', 1, { axes: { mercy: 2, honesty: -2 } });
              return end('marsh', 2, [SP('marsh', 'Clerks sign what is put in front of them. I was a clerk.'), 'It takes her one night. In the morning every family in the small book is free.',
                SP('marsh', 'I have never closed an account without collecting. It is lighter than I thought.')])(st); } },
          { id: 'buy', label: 'Buy them out honestly ({price} gold)', hint: 'Slower and dearer, and nothing for anyone to find.', if: st => st.inventory.gold >= ((story(st, 'marsh') || {}).price || K.price(st)),
            go: st => { st.inventory.gold -= (story(st, 'marsh') || {}).price || K.price(st); C.deed(st, 'syndicate', 'light', 1, { axes: { mercy: 2, honesty: 1 } });
              return end('marsh', 2, ['You pay the clerks at the counter, debt by debt, and Marsh writes each receipt into the small book.', SP('marsh', 'I have never closed an account without collecting. It is lighter than I thought.')])(st); } },
          later] },
      { id: 'cs_marsh_3', who: 'brask', at: 'ledgerhall', trip: on('marsh', 3), lines: [],
        setup: 'Ledgerhall, a week on. Factor Brask is waiting in the counting-room with a writ in one hand and a ring of collectors at his back.',
        view: st => (forgeFound(st) ? ['Brask has found the forged cancellations, and laid them before the Partners. Your name is beside Marsh\'s.'] : []).concat([
          SP('brask', 'Every agent owes the house for their training, Hester. I have called in yours. In full, today.'),
          SP('brask', 'You cannot pay it, of course. So the Debtors\' Tower will have you, and the books will be one name shorter.'),
          SP('marsh', 'The clerks come in at noon. If we hold this room until then, they witness it. He cannot do this in front of witnesses.')]),
        options: [fightOpt('Hold the counting-room', st => { if (forgeFound(st) && !fl(st).marsh_forge_cost) { fl(st).marsh_forge_cost = mark(st); S.changeStanding(st, 'syndicate', -40, { reason: 'the forged cancellations', ripple: false }); }
          return fight(st, 'marsh', 3, FIGHTS.marsh3); }), later] },
      { id: 'cs_marsh_3b', who: 'marsh', at: 'ledgerhall', trip: after('marsh', 3),
        setup: 'Noon. The clerks file in, see the room, and sit down very carefully. Brask straightens his cuffs as though nothing has happened.',
        lines: [SP('marsh', 'I can call in every debt he hid. He has hidden a great many.'),
          SP('marsh', 'Or I can pay what I owe the house, burn my book, and walk away owing nothing. Either way it ends today.')],
        options: [
          { id: 'ruin', label: 'Ruin Brask', hint: 'Brask is finished, and Marsh takes his chair at the war table. She will be a little more like him.',
            go: st => { fl(st).marsh_ruined_brask = mark(st); C.deed(st, 'syndicate', 'dark', 1, { axes: { mercy: -2 } });
              return end('marsh', 3, ['She reads his hidden debts aloud to the clerks, one by one. Brask leaves before she is finished.', SP('marsh', 'His chair at the war table is mine now. I find I do not mind.')])(st); } },
          { id: 'burn', label: 'Burn the small book', hint: 'Marsh pays her own debt and walks away owing nothing. Brask stays where he is.',
            go: st => { fl(st).marsh_burned_book = mark(st); C.deed(st, 'syndicate', 'light', 1, { axes: { mercy: 1 } });
              return end('marsh', 3, ['Marsh counts out her debt to the house in coin, to the last copper. Then she feeds the small book to the counting-room stove, a page at a time.', SP('marsh', 'Paid in full. All of it.')])(st); } },
          { id: 'book', label: 'Show Brask the Second Book', hint: 'His own hidden debts are in it. He backs down, and no one is ruined today.', if: st => proofHeld(st, 'hidden_hand'),
            go: st => { fl(st).marsh_second_book = mark(st); C.deed(st, 'syndicate', 'gray', 1);
              return end('marsh', 3, ['Brask\'s hidden debts are in the Second Book, in his own hand. He reads the page you show him, tears up Marsh\'s writ, and leaves without a word.', SP('marsh', 'He will remember this. So shall I.')])(st); } }] },
      // ---- Brannoc Thorne: Where Did They Go ----
      { id: 'cs_thorne_1', who: 'thorne', at: 'orchard_row', trip: on('thorne', 1), lines: [],
        setup: 'Orchard Row, in a cold rain. Thorne carries a sheaf of transfer orders under his arm, every one in his own hand. None of them says where the prisoner went.',
        view: st => talkOnly(st)
          ? [SP('thorne', 'You have the Ledger already. Then we need not hunt for it. We need to know where it leads.'), SP('aldric', 'Down. They go down, under the Archive. I have never been past the lower stair.')]
          : [SP('thorne', 'These are my arrests. Novice Aldric fetches the orders for Vol\'Dun. If anyone knows where they end, it is he.'),
            'Aldric\'s door stands open. Men in Examiner\'s grey are inside, going through his things, a chantry guard keeps the door, and the novice is backed against the wall.',
            SP('thorne', 'Examiner Hesketh\'s men. They have no business here. Nor have I, by their reckoning.')],
        options: [Object.assign(fightOpt('Get Aldric out', st => fight(st, 'thorne', 1, FIGHTS.thorne1)), { if: st => !talkOnly(st) }), { id: 'go', label: 'Go on', if: st => talkOnly(st), go: end('thorne', 1, ['Aldric draws you the way to the lower stair on the back of a transfer order.']) }, later] },
      { id: 'cs_thorne_1b', who: 'thorne', at: 'orchard_row', trip: after('thorne', 1),
        setup: 'Aldric sits on his bed and does not stop shaking for some time.',
        lines: [SP('aldric', 'I took it from the Archive. I could not carry it alone any longer.'), 'He gives you the Sealed Ledger.', SP('thorne', 'Where it leads, we follow. Not tonight. Soon.')],
        options: [{ id: 'go', label: 'Go on', go: st => { if (C.LORE.s_hoard_p) C.learn(st, 's_hoard_p', 'Given by Novice Aldric'); if (st.world.dossier) { const inf = st.world.dossier.inf; inf.aldric = Object.assign(inf.aldric || { stage: 1, day: day(st) }, { done: true }); }
          return end('thorne', 1, [])(st); } }] },
      { id: 'cs_thorne_2', who: 'thorne', at: 'blackstone_archive', trip: on('thorne', 2),
        setup: 'The Blackstone Archive, past midnight. Thorne\'s seal opens the door to the lower stair. Nobody has signed the stair\'s book in eleven years.',
        lines: [SP('thorne', 'The transfers end here. Below this.'), 'Something moves on the steps below: wardens in old mail, who do not ask for a seal.'],
        options: [fightOpt('Go down', st => fight(st, 'thorne', 2, FIGHTS.thorne2)), later] },
      { id: 'cs_thorne_2b', who: 'thorne', at: 'blackstone_archive', trip: after('thorne', 2),
        setup: 'At the foot of the stair are shelves of grimoires, every one labelled and kept. Beyond them, a row of cells stands empty, the doors open.',
        lines: [SP('thorne', 'The books, they kept. The people, they did not.'), SP('thorne', 'I wrote their names. I will not write them again.')],
        options: [{ id: 'go', label: 'Go on', go: end('thorne', 2, ['He leaves the Ledger in your hands. "It is safer with you than with me."']) }] },
      { id: 'cs_thorne_3', who: 'hesketh', at: 'cinder_gate', trip: on('thorne', 3),
        setup: ((C.NODES.cinder_gate || {}).name || 'The gate') + '. Examiner Hesketh waits in the gateway with a warrant, a clerk, and more men than a warrant needs.',
        lines: [SP('hesketh', 'Inquisitor-Captain. You hold Synod property, taken without leave. Surrender the Ledger, and this need go no further.'),
          SP('thorne', 'It is evidence, Examiner. I keep evidence. You taught me that.'), SP('hesketh', 'Then I shall take it from you. By the book.')],
        options: [fightOpt('Stand with Thorne', st => fight(st, 'thorne', 3, FIGHTS.thorne3)), later] },
      { id: 'cs_thorne_3b', who: 'thorne', at: 'cinder_gate', trip: after('thorne', 3),
        setup: 'Hesketh kneels in the gateway mud, his warrant torn in two. Thorne looks down at him for a long moment, then turns to you.',
        lines: [SP('thorne', 'I can go back to the chapter house and fight this from inside. Warden Vell will stand with me, I think.'),
          SP('thorne', 'Or I can lay down this seal and be done with them. Either way, I ride with you. I ask only that you choose.')],
        options: [
          { id: 'reform', label: 'Reform the Synod from inside', hint: 'Thorne keeps his seal and backs Warden Vell. The Ledger stays yours, to lay or keep.',
            go: st => { fl(st).thorne_reform = mark(st); C.deed(st, 'synod', 'light', 1); S.changeStanding(st, 'synod', 10, { reason: 'Thorne stood with Warden Vell', ripple: false });
              return end('thorne', 3, [SP('thorne', 'Then I keep my seal, and Warden Vell has a captain. The Ledger is yours, to lay or keep.')])(st); } },
          { id: 'leave', label: 'Leave the Synod', hint: 'Thorne breaks his seal and stays your comrade whatever you serve. The Synod will remember you were there.',
            go: st => { fl(st).thorne_left = mark(st); const r = C.comradeRecord(st, 'thorne'); if (r) r.followed = true; C.deed(st, 'synod', 'gray', 1);
              S.changeStanding(st, 'synod', -15, { reason: 'Thorne left the Synod', ripple: false });
              return end('thorne', 3, ['Thorne breaks his captain\'s seal in two and drops the halves in the mud.', SP('thorne', 'There. I am nobody\'s Inquisitor now. Only yours.')])(st); } }] }
    ];
    const talkOnly = st => proofHeld(st, 'forbidden_hoard') || fl(st).thorne_turned !== undefined;
    MOVES.forEach(m => { if (!C.MOVES.some(x => x.id === m.id)) C.MOVES.push(m); });
    // the honest buy-out's price is shown in its label
    { const mb0 = C.moveBeat; C.moveBeat = function (st) { const b = mb0.apply(this, arguments); if (b && b.id === 'cs_marsh_2') b.options.forEach(o => { o.label = o.label.replace('{price}', (story(st, 'marsh') || {}).price || K.price(st)); }); return b; }; }

    // ---- when steps start: on arrival, and on joining ----
    { const tr0 = C.travel; C.travel = function (st) { const r = tr0.apply(this, arguments); if (!r || !r.ok) return r;
        C.comradeStoryTick(st).forEach(t => (r.events = r.events || []).push({ id: 'comrade_story', text: t })); return r; }; }
    { const cm0 = C.chooseMove; C.chooseMove = function (st) { const r = cm0.apply(this, arguments); if (!r || !r.ok) return r;
        const n = C.comradeStoryTick(st); if (n.length) { if (r.lines) r.lines = r.lines.concat(n); r.text = [r.text].concat(n).filter(Boolean).join(' '); } return r; }; }

    // ---- Marsh at the war table, once Brask is ruined ----
    const TABLE = ['"A debt that can be paid is a kindness," Marsh says, turning a page. "A debt that cannot is a lever. I have learned to tell which I am holding."',
      '"Brask kept his books well," Marsh says. "I keep them better. That is not the compliment it sounds."',
      '"Everyone at this table owes someone," Marsh says. "I simply know who, now."'];
    const marshTable = (st, at, room) => room === 'table' && !!fl(st).marsh_ruined_brask && C.NODES[at] && C.NODES[at].capital === 'syndicate';
    { const lh0 = C.lifeHall; C.lifeHall = function (st, at) { const rooms = lh0.apply(this, arguments);
        if (rooms && fl(st).marsh_ruined_brask) rooms.forEach(r => { if (marshTable(st, at, r.id) && r.open) { r.who = 'Agent Hester Marsh'; if (st.roster.some(u => u.comrade === 'marsh')) r.away = true; } }); return rooms; }; }
    { const lt0 = C.lifeTalk; C.lifeTalk = function (st, at, room) { const t = lt0.apply(this, arguments); if (!t || !marshTable(st, at, room)) return t;
        const withYou = st.roster.some(u => u.comrade === 'marsh');
        return Object.assign({}, t, { name: 'Agent Hester Marsh', desc: 'who keeps Brask\'s old chair and Brask\'s old ledgers', memory: null,
          mood: withYou ? 'away' : 'base', text: withYou ? 'Marsh\'s chair at the war table is empty. She rides with you, and the ledgers wait for her.' : TABLE[day(st) % TABLE.length] }); }; }
    { const tp0 = C.lifeTopics; C.lifeTopics = function (st, at, room) { return marshTable(st, at, room) ? [] : tp0.apply(this, arguments); }; }
    if (C.hallTalkNext) { const hn0 = C.hallTalkNext; C.hallTalkNext = function (st, at, room) { return marshTable(st, at, room) ? null : hn0.apply(this, arguments); }; }

    C.validateComradeStories = function () {
      const p = [];
      Object.entries(K.steps).forEach(([id, list]) => { if (!D.comrades[id]) p.push('story: unknown comrade ' + id); list.forEach(s => { if (!C.NODES[s.at]) p.push('story ' + id + ': unknown place ' + s.at); }); });
      MOVES.forEach(m => { if (!C.NODES[m.at]) p.push('story scene ' + m.id + ': unknown place ' + m.at); (m.lines || []).forEach(l => { if (l.who && !(C.SPEAKERS || {})[l.who]) p.push('story scene ' + m.id + ': unknown speaker ' + l.who); }); });
      Object.values(FIGHTS).forEach(F => { if (!C.MOVES.some(m => m.id === F.after)) p.push('story fight ' + F.name + ': no follow-up'); F.enemies.forEach(e => { if (!D.classes[e.primary]) p.push('story fight ' + F.name + ': unknown class ' + e.primary); }); });
      ['marsh', 'thorne'].forEach(id => { const c = D.classes[D.comrades[id].cls]; if (!c.ab.some(a => S.storyStep(a) === 2) || !c.ab.some(a => S.storyStep(a) === 3)) p.push('story ' + id + ': class lacks story skills'); });
      return p;
    };
    return true;
  }
  if (!go()) { let n = 0; (function wait() { if (go()) return; if (++n < 400 && typeof setTimeout === 'function') setTimeout(wait, 25); })(); }
})();
