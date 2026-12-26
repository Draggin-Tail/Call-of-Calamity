/* Comrades join the game (design/comrade_classes.md, wiring phase 1).
   - Each faction's comrade is offered in a scene at their join point: Wat Corley at Crown rank 2 (Crown Keep), Kit Ashby at Banner rank 2
     (Outlaw's Rest), Nell after the Hearthwatch's quest 4 (Hearthstone Priory), Hester Marsh at Syndicate rank 4 (the counting-house) and
     Brannoc Thorne at Synod rank 3 (Vol'Dun). "Not yet" brings the scene back; the place's sheet lists it meanwhile.
   - They join at the leader's level with a head start down a set path of ordinary classes (C.COMRADES.paths), as if they had already walked it.
   - Roster full: they wait at the hall and join when you come back with room (or from the place's card).
   - Part ways (roster card): their gear goes to the stash and they keep their level and skills. Take them back at their faction's hall while
     you serve it, or at the place tied to them once they have followed you out.
   - Leaving their faction: they follow, unless the faction you leave for is at war with theirs; then they go. A faction's fall: they follow.
   - Old saves: a recruited Brannoc Thorne becomes the Witch-hunter comrade and stays; one still waiting for room waits at Orchard Row.
   - While Wat or Kit ride with you, their stool in the common room is empty.
   Needs campaign.js (C.travel), intrigue_cast.js (Moves), faction_quests.js (C.FQ, C.jobDone), relations.js (C.relAtWar), conquest.js
   (C.afterFall) and faction_life.js (C.lifeHall, C.lifeTalk). State: st.world.comrades { id: { state, faction, followed, unit, day } }. */
(function () {
  function go() {
    const C = window.GAME_CAMPAIGN, S = window.GAME_SAVE, D = window.GAME_DATA;
    if (!C || !S || !D || !D.comrades || !S.makeComrade || !C.MOVES || !C.chooseMove || !C.travel || !C.FQ || !C.jobDone || !C.relAtWar || !C.afterFall || !C.lifeHall || !C.lifeTalk || !C.lifeTopics) return false;
    if (C.COMRADES) return true;
    const K = C.COMRADES = {
      jpPerLevel: 400,   // head start: JP per leader level after the first, spent down the path (about what a unit of that level earns outside its main class)
      paths: { kit: ['squire', 'scout', 'archer', 'marksman'], thorne: ['squire', 'warrior', 'acolyte', 'sentinel'], corley: ['squire', 'apprentice', 'enchanter', 'acolyte', 'alchemist', 'bard'],
        marsh: ['scout', 'apprentice', 'rogue', 'tracker'], nell: ['acolyte', 'scout', 'cleric', 'druid'] },
      tied: { corley: 'heralds_cross', kit: 'hobbs_reach', nell: 'drowned_chapel', marsh: 'ledgerhall', thorne: 'orchard_row' },   // where one who followed you out waits
      speaker: { corley: 'corley', kit: 'kit', nell: 'nell', marsh: 'marsh', thorne: 'thorne' },
      common: { corley: 'crown', kit: 'broken_banner' },   // whose common-room stool is theirs
      moves: { corley: 'comrade_corley', kit: 'comrade_kit', nell: 'comrade_nell', marsh: 'comrade_marsh', thorne: 'comrade_thorne' }
    };
    const HW = 'hearthwatch', fl = st => st.world.flags, day = st => st.world.day;
    const rankOf = (st, f) => { const r = S.getRank(st, f); return r && !r.dormant ? r.rank : 0; };
    const cap = () => (S.RULES && S.RULES.rosterCap) || 14;
    const reg = id => D.comrades[id];
    const all = st => st.world.comrades || (st.world.comrades = {});
    const rec = (st, id) => all(st)[id] || null;
    const nameOf = id => reg(id).name;
    const inRoster = (st, id) => st.roster.find(u => u.comrade === id);

    // ---- who you serve, and where an absent comrade can be found ----
    const serving = (st, f) => f === HW ? !!fl(st).hw_sworn : (rankOf(st, f) > 0 || (C.heirOf && S.sworn(st) && S.sworn(st) === C.heirOf(st, f) && S.sworn(st) !== f));
    C.comradeServing = serving;
    C.comradePlace = function (st, id) {   // where a waiting or parted comrade can be taken back, or null
      const r = rec(st, id); if (!r || r.state === 'joined' || r.state === 'gone') return null;
      if (serving(st, r.faction) && !r.followed) return C.FQ[r.faction].hall;
      return r.followed ? K.tied[id] : null;
    };

    // ---- the head start: a set path, walked in order ----
    C.comradeHeadStart = function (u, id, level) {
      const path = K.paths[id] || [], Cl = D.classes; let left = Math.max(0, K.jpPerLevel * ((level || u.level || 1) - 1)), last = null, furthest = null;
      for (const cls of path) {
        if (!Cl[cls]) continue; S.refreshUnlocks(u); if (!u.unlocked.includes(cls)) break;
        last = cls; const known = new Set(S.knownSkills(u, cls)), buy = Cl[cls].ab.filter(a => !known.has(a)).map(a => [a, S.skillCost(cls, a)]).sort((a, b) => a[1] - b[1]);
        for (const [a, c] of buy) { if (c > left) break; (u.learned[cls] = u.learned[cls] || []).push(a); left -= c; }
        if (S.knownSkills(u, cls).length > 1) furthest = cls;
        if (!S.isMastered(u, cls)) break;
      }
      if (last && left > 0) u.jp[last] = S.jpOf(u, last) + left;
      S.refreshUnlocks(u);
      if (furthest && furthest !== u.primary) u.secondary = furthest;
      return { spent: Math.max(0, K.jpPerLevel * ((level || u.level || 1) - 1)) - left, left, last };
    };
    function build(st, id) { const lv = S.leaderLevel(st), u = S.makeComrade(st, id, { level: lv }); if (u) C.comradeHeadStart(u, id, lv); return u; }

    // ---- joining, waiting, parting, coming back ----
    function bring(st, id) {   // put them in the roster (a fresh unit, or the one who parted); false if there is no room
      const r = rec(st, id); if (!r || inRoster(st, id)) return null;
      if (st.roster.length >= cap()) return null;
      const u = r.unit || build(st, id); if (!u) return null;
      st.roster.push(u); r.unit = null; r.state = 'joined'; r.day = day(st); return u;
    }
    C.comradeOffer = function (st, id) {   // the join scene said yes
      const R = reg(id); if (!R) return { ok: false, reason: 'No such comrade' };
      all(st)[id] = rec(st, id) || { state: 'waiting', faction: R.faction, followed: false, unit: null, day: day(st) };
      const u = bring(st, id); if (u) return { ok: true, joined: u.name, unit: u.id };
      all(st)[id].state = 'waiting'; return { ok: true, waiting: true };
    };
    C.comradeTakeBack = function (st, id) {
      const r = rec(st, id); if (!r || (r.state !== 'waiting' && r.state !== 'parted')) return { ok: false, reason: 'Not waiting for you' };
      if (C.comradePlace(st, id) !== st.world.location) return { ok: false, reason: 'Not here' };
      if (st.roster.length >= cap()) return { ok: false, reason: 'Your roster is full (' + cap() + ')' };
      const u = bring(st, id); return u ? { ok: true, name: u.name, unit: u.id } : { ok: false, reason: 'Cannot join' };
    };
    function leaveRoster(st, u) {   // gear to the stash, out of the roster and the party; returns the unit as kept
      const g = u.gear || {}; Object.keys(g).forEach(s => { if (g[s]) st.inventory.items[g[s]] = (st.inventory.items[g[s]] || 0) + 1; }); u.gear = {};
      st.roster = st.roster.filter(x => x !== u); if (Array.isArray(st.party)) st.party = st.party.filter(x => x !== u.id); return u;
    }
    C.comradeCanPart = function (st, unitId) {
      const u = st.roster.find(x => x.id === unitId); if (!u || !u.comrade || !rec(st, u.comrade)) return { ok: false, reason: 'Not a comrade' };
      if (S.isAway && S.isAway(st, u.id)) return { ok: false, reason: 'Away on an errand' };
      if (st.world.wander) return { ok: false, reason: 'Not in the middle of a fight' };
      const where = C.FQ[rec(st, u.comrade).faction], r = rec(st, u.comrade);
      return { ok: true, where: C.NODES[serving(st, r.faction) && !r.followed ? where.hall : K.tied[u.comrade]].name };
    };
    C.comradePart = function (st, unitId) {
      const chk = C.comradeCanPart(st, unitId); if (!chk.ok) return chk;
      const u = st.roster.find(x => x.id === unitId), r = rec(st, u.comrade);
      r.unit = leaveRoster(st, u); r.state = 'parted'; r.day = day(st);
      return { ok: true, name: u.name, where: chk.where, text: PART[u.comrade] };
    };
    const PART = {
      corley: '"Right, then." Wat tucks his horn under his arm. "You know where to find me. Can\'t miss me, can you."',
      kit: '"No hard feelings." Kit shoulders his bow. "Well. Some. Come find me when you need a bow."',
      nell: 'Nell turns the mule\'s head for home. "The door stays open," she says. "That goes both ways."',
      marsh: 'Marsh closes her ledger. "I have written down where I will be. Ask for me there."',
      thorne: 'Thorne puts on his helmet. "Understood. I will be where you can find me."'
    };
    C.comradeRecord = (st, id) => rec(st, id);
    C.comradesHere = function (st, at) {   // comrades who can be taken back at this place, for its sheet
      at = at || st.world.location;
      return Object.keys(all(st)).filter(id => C.comradePlace(st, id) === at).map(id => {
        const r = rec(st, id), full = st.roster.length >= cap();
        return { id, name: nameOf(id), waiting: r.state === 'waiting', can: !full, reason: full ? 'Your roster is full (' + cap() + ')' : null,
          text: r.state === 'waiting' ? nameOf(id) + ' is waiting for room in your company.' : nameOf(id) + ' is here, and would ride with you again.' };
      });
    };

    // ---- leaving their faction, or its fall ----
    let joiningFor = null;
    { const jr0 = S.joinRank; S.joinRank = function (st, f) { joiningFor = f; try { return jr0.apply(this, arguments); } finally { joiningFor = null; } }; }
    { const lr0 = S.leaveRank; S.leaveRank = function (st, f) {
        const r = lr0.apply(this, arguments); if (!r || !r.ok || !st.world) return r;
        const to = joiningFor, went = [], stayed = [];
        Object.keys(all(st)).forEach(id => { const c = rec(st, id); if (c.faction !== f || c.state === 'gone' || c.followed) return;
          if (to && C.relAtWar(st, f, to)) { const u = inRoster(st, id); if (u) leaveRoster(st, u); c.unit = null; c.state = 'gone'; c.day = day(st); went.push(nameOf(id)); }
          else { c.followed = true; stayed.push(nameOf(id)); } });
        const fn = ((D.factions || {})[f] || { name: f }).name;
        stayed.forEach(n => note(st, n + ' leaves the ' + fn + ' with you, and rides on in your company.'));
        went.forEach(n => note(st, n + ' will not follow you to a faction at war with the ' + fn + ', and leaves your company. The gear is in your stash.'));
        if (went.length) r.comradesGone = went; if (stayed.length) r.comradesFollow = stayed;
        return r; }; }
    { const af0 = C.afterFall; C.afterFall = function (st, f) { const r = af0.apply(this, arguments);
        Object.keys(all(st)).forEach(id => { const c = rec(st, id); if (c.faction !== f || c.state === 'gone' || c.followed) return; c.followed = true;
          if (c.state === 'joined') note(st, nameOf(id) + ' has no ' + (((D.factions || {})[f] || { name: f }).name) + ' to go back to now, and stays with you.'); }); return r; }; }
    function note(st, text) { (st.world.comradeNotes = st.world.comradeNotes || []).push(text); }
    C.comradeNotesTake = function (st) { const n = (st.world && st.world.comradeNotes) || []; if (st.world) delete st.world.comradeNotes; return n; };

    // ---- the join scenes ----
    const SP = (who, text) => ({ who, text }), said = (lines, more) => Object.assign({ lines, text: C.lineStrings ? C.lineStrings(lines, true).join(' ') : lines.map(l => l.text || l).join(' ') }, more || {});
    const open = (st, id) => !rec(st, id) && !inRoster(st, id);
    function take(id, words) { return st => { const r = C.comradeOffer(st, id), extra = r.joined ? nameOf(id) + ' joins your company.' : nameOf(id) + ' will wait at the hall until you have room.';
      return said(words.concat([extra]), { recruit: r.joined || null }); }; }
    const later = (who, text) => () => said([SP(who, text)], { repeat: true });
    const turned = st => fl(st).thorne_turned !== undefined || !!(st.world.dossier && st.world.dossier.proof && st.world.dossier.proof.forbidden_hoard && st.world.dossier.proof.forbidden_hoard.held);
    const MOVES = [
      { id: K.moves.corley, who: 'harte', at: C.FQ.crown.hall, trip: st => rankOf(st, 'crown') >= 2 && open(st, 'corley'),
        setup: 'The yard of Crown Keep, after drill. Captain Harte has a young man at his elbow in a herald\'s tabard, holding a horn he has polished too often.',
        lines: [SP('harte', 'Wat Corley. Herald\'s apprentice. Too loud for the hall, too honest for the Council. Every Sword needs a voice. Take him.'),
          SP('corley', 'I can read anythin\' they hand me, and make the back row hear it. Me da said that\'s the whole trade.'),
          SP('harte', 'He rides with you. Keep him fed, and keep him off the gallows.')],
        options: [{ id: 'take', label: 'Take him on', go: take('corley', [SP('corley', 'Right. I\'ll fetch me horn.')]) },
          { id: 'later', label: 'Not yet', go: later('harte', 'He will keep. Come and get him when you are ready.') }] },
      { id: K.moves.kit, who: 'rook', at: C.FQ.broken_banner.hall, trip: st => rankOf(st, 'broken_banner') >= 2 && open(st, 'kit'),
        setup: 'Rook finds you at the fire with her tally-stick out, as ever. Kit Ashby sits on the woodpile behind her, restringing his bow and pretending not to listen.',
        lines: [SP('rook', 'Forty on the books, and one of \'em\'s asked me every bloody day if he can ride with you. Kit. Get over here.'),
          SP('kit', 'I\'m quick, I\'m quiet, and I don\'t miss much. Sergeant says I\'m wasted on fence-watch.'),
          SP('rook', 'Said you\'d get yourself killed on fence-watch. Same thing.')],
        options: [{ id: 'take', label: 'Take him on', go: take('kit', [SP('kit', 'Won\'t let you down. Gods\' teeth, I\'d better not.'), SP('rook', 'Thirty-nine on the books, then. Damn.')]) },
          { id: 'later', label: 'Not yet', go: later('rook', 'He\'ll keep. Not for long, mind.') }] },
      { id: K.moves.nell, who: 'teodor', at: C.FQ.hearthwatch.hall, trip: st => C.jobDone(st, 'hw_q4') && open(st, 'nell'),
        setup: 'Brother Teodor meets you at the Priory gate, as he always does. Nell\'s mule cart stands in the yard, loaded and roped down, with an empty lantern hook on the front.',
        lines: [SP('teodor', 'Pilgrim\'s Well showed us the roads are no place for a lone cart. Nell wants to go with you.'),
          SP('nell', 'I can drive, mend, and cook for twenty. An\' I want to know where I come from. Reckon the road\'s where it is.'),
          SP('teodor', 'She goes if you will have her. The door stays open for both of you.')],
        options: [{ id: 'take', label: 'Take her on', go: take('nell', [SP('nell', 'I\'ll get the mule.')]) },
          { id: 'later', label: 'Not yet', go: later('teodor', 'The cart can wait. So can she.') }] },
      { id: K.moves.marsh, who: 'marsh', at: C.FQ.syndicate.hall, trip: st => rankOf(st, 'syndicate') >= 4 && open(st, 'marsh'),
        setup: 'The mentor\'s room in the counting-house is half empty. Agent Marsh is packing her ledgers into a box, each tied with string. A thin clerk waits by the door to take the chair.',
        lines: [SP('marsh', 'Dov Quill will have this room. He remembers every face, so you need not introduce yourself.'),
          SP('marsh', 'I asked the Partners to let me work in the field, with you. They agreed. I did not tell them why.'),
          SP('marsh', 'I will tell you, in time. It is written down.')],
        options: [{ id: 'take', label: 'Take her on', go: take('marsh', [SP('marsh', 'Then I am yours, from today. I have entered it.')]) },
          { id: 'later', label: 'Not yet', go: later('marsh', 'Very well. The box can stay packed.') }] },
      { id: K.moves.thorne, who: 'thorne', at: C.FQ.synod.hall, trip: st => rankOf(st, 'synod') >= 3 && open(st, 'thorne'),
        setup: 'In the chapter house of Vol\'Dun, the Inquisitor\'s chair has been given to you, and a captain with it. Brannoc Thorne stands at the door in full harness, his helmet under his arm.',
        lines: [], view: st => turned(st)
          ? [SP('thorne', 'I am assigned to you. I asked for it.'), SP('thorne', 'You showed me the Ledger once. I have not slept well since. Let us find out where they went.')]
          : [SP('thorne', 'Inquisitor-Captain Thorne, assigned to you by order of the Chapter.'), SP('thorne', 'I keep my warrants in order. Of late, the transfer orders do not say where my prisoners went. I should like to know.')],
        options: [{ id: 'take', label: 'Take him on', go: take('thorne', [SP('thorne', 'Then I serve under you. I will keep the forms.')]) },
          { id: 'later', label: 'Not yet', go: later('thorne', 'I will wait at the chapter house. I am patient.') }] }
    ];
    MOVES.forEach(m => { if (!C.MOVES.some(x => x.id === m.id)) C.MOVES.push(m); });

    // ---- arriving: a comrade waiting for room joins at the hall (after the arrival's fight and beat) ----
    { const tr0 = C.travel; C.travel = function (st, to) { const r = tr0.apply(this, arguments); if (!r || !r.ok || r.wander || st.world.wander) return r;
        Object.keys(all(st)).forEach(id => { const c = rec(st, id); if (c.state !== 'waiting' || C.comradePlace(st, id) !== to) return;
          const u = bring(st, id); if (u) (r.events = r.events || []).push({ id: 'comrade_joins', text: ARRIVE[id] + ' ' + u.name + ' joins your company.' }); });
        C.comradeNotesTake(st).forEach(t => (r.events = r.events || []).push({ id: 'comrade_note', text: t }));
        return r; }; }
    const ARRIVE = {
      corley: 'Wat is sitting on the mounting block with his horn in his lap. "Room now? Good. I was runnin\' out of things to shout."',
      kit: 'Kit is waiting by the road with his bow strung. "Took your time."',
      nell: 'Nell\'s cart is already hitched. "Mule\'s been fed," she says. "So have I."',
      marsh: 'Marsh is waiting with her box of ledgers. "You have room now. I checked."',
      thorne: 'A big man on a milestone, helmet under his arm. "You said you had room now."'
    };

    // ---- the common room: a comrade riding with you is not on their stool ----
    const stoolOf = (st, f) => Object.keys(K.common).find(id => K.common[id] === f && inRoster(st, id));
    const hallFaction = (st, at) => { const n = C.NODES[at]; return n && n.capital; };
    { const lh0 = C.lifeHall; C.lifeHall = function (st, id) { const rooms = lh0.apply(this, arguments); const who = rooms && stoolOf(st, hallFaction(st, id));
        if (who) rooms.forEach(r => { if (r.id === 'common' && r.who === nameOf(who)) r.away = true; }); return rooms; }; }
    const awayHere = (st, at, room) => { const who = room === 'common' && stoolOf(st, hallFaction(st, at)); const rm = who && (C.lifeHall(st, at) || []).find(r => r.id === 'common');
      return rm && rm.who === nameOf(who) ? who : null; };
    const EMPTY = { corley: 'Wat\'s stool by the fire is empty. He rides with you now, and the room is quieter for it.', kit: 'Kit\'s place on the woodpile is empty. Someone has left his old bowstring there, coiled.' };
    { const lt0 = C.lifeTalk; C.lifeTalk = function (st, id, room) { const who = awayHere(st, id, room); if (!who) return lt0.apply(this, arguments);
        const t = lt0.apply(this, arguments); return t && Object.assign({}, t, { text: EMPTY[who], mood: 'away', memory: null }); }; }
    { const tp0 = C.lifeTopics; C.lifeTopics = function (st, id, room) { return awayHere(st, id, room) ? [] : tp0.apply(this, arguments); }; }
    if (C.hallTalkNext) { const hn0 = C.hallTalkNext; C.hallTalkNext = function (st, id, room) { return awayHere(st, id, room) ? null : hn0.apply(this, arguments); }; }

    // ---- old saves: Brannoc Thorne, recruited as an Inquisitor, becomes the Witch-hunter comrade ----
    C.comradeMigrate = function (st) {
      if (!st || !st.world || !Array.isArray(st.roster)) return st;
      const f = st.world.flags || {}, R = reg('thorne'), cls = R && R.cls;
      if (R && D.classes[cls]) {
        const u = st.roster.find(x => !x.comrade && x.name === R.name);
        if (u && !st.roster.some(x => x.comrade === 'thorne')) {
          u.comrade = 'thorne'; u.unlocked = Array.from(new Set([...(u.unlocked || []), cls])); u.learned = u.learned || {};
          u.learned[cls] = Array.from(new Set([...(u.learned[cls] || []), ...(R.start || [])]));
          if (u.primary !== cls) { const old = u.primary; u.primary = cls; if (!u.secondary || u.secondary === cls) u.secondary = old; }
          all(st).thorne = { state: 'joined', faction: R.faction, followed: true, unit: null, day: f.thorne_recruited || st.world.day || 0 };
        } else if (f.thorne_waiting && !f.thorne_recruited && !rec(st, 'thorne')) all(st).thorne = { state: 'waiting', faction: R.faction, followed: true, unit: null, day: f.thorne_waiting };
        delete f.thorne_waiting;
      }
      Object.keys(all(st)).forEach(id => { if (!reg(id)) delete all(st)[id]; });   // a comrade dropped from the registry
      return st;
    };
    { const rp0 = S.repair; S.repair = function () { const r = rp0.apply(this, arguments); if (r && r.state) C.comradeMigrate(r.state); return r; }; }

    C.validateComrades = function () {
      const p = [];
      Object.keys(D.comrades).forEach(id => { const R = D.comrades[id];
        if (!K.paths[id]) p.push('comrade ' + id + ': no path'); else K.paths[id].forEach(c => { if (!D.classes[c]) p.push('comrade ' + id + ': unknown path class ' + c); });
        if (!C.NODES[K.tied[id]]) p.push('comrade ' + id + ': unknown waiting place ' + K.tied[id]);
        if (!C.FQ[R.faction]) p.push('comrade ' + id + ': no hall for ' + R.faction); });
      MOVES.forEach(m => { if (!C.NODES[m.at]) p.push('comrade scene ' + m.id + ': unknown place ' + m.at); });
      return p;
    };
    return true;
  }
  if (!go()) { let n = 0; (function wait() { if (go()) return; if (++n < 400 && typeof setTimeout === 'function') setTimeout(wait, 25); })(); }
})();
