/* The switch (design/war_or_moot.md, build plan phase 4): the world goes to a deeper war or a Moot, not both.
   - The old automatic Moot calls no longer call it. They are grounds: they let the peace chain start and open that seat's first step.
   - Driving the war builds up (war votes, attacks you order or lead, capitals taken at your hand). Part way an advisor comes to talk;
     at the tipping point the war runs to its end (war_end.js). Once the Moot is called, nothing tips it.
   - Late in the game, if you have committed to neither, rumours, a job and an offer lean one way, and then the world decides.
     Your name for mercy and honesty weighs most.
   State: st.world.road = { acts, nudge, late, stage, led: {faction: day}, caps: {faction: 1}, grounds: {id: 1}, invited, worldCall }.
   Load after peace_road.js. */
(function () {
  function go() {
    const C = window.GAME_CAMPAIGN, S = window.GAME_SAVE;
    if (!C || !S || !C.PEACE_ROAD || !C.PEACE || !C.PEACE.kit || !C.CONQUEST || !C.leadAttack || !C.assaultStart || !C.relDecide || !C.reputation || C.ROAD) return false;
    const K = C.PEACE.kit, { S_, said, B, later, beat } = K;
    const add = list => list.forEach(m => { if (!C.MOVES.some(x => x.id === m.id)) C.MOVES.push(m); });   // not the chain's own list: the advisor has no fixed place
    const R = C.ROAD = {
      on: true,                                        // tests of the old calls turn it off
      late: { need: 3, level: 20, day: 400, anyway: 1000 },
      tip: 5, talkAt: 3, capital: 2,
      stages: [0, 10, 20, 35, 55],                     // days after the world turns late: rumours, a job, an offer, last word, the world decides
      sits: 30,                                        // a Moot the world called sits without you after this
      ground: { writ: 'lords', petition: 'lords', debts: 'syndicate', ward: 'synod', people: 'hearthwatch', wil: 'banner' }
    };
    const FIRST = { lords: 'pc_l1', syndicate: 'pc_s1', synod: 'pc_y1', hearthwatch: 'pc_h1', banner: 'pc_b1' };
    const day = st => Math.max(1, st.world.day), fl = st => st.world.flags;
    const RD = st => st.world.road || (st.world.road = { acts: 0, nudge: 0, late: 0, stage: 0, led: {}, caps: {}, grounds: {}, invited: 0, worldCall: 0 });
    const live = st => R.on && !st.world.realm && !st.world.union && !st.world.unionPending && !st.world.warEnd;
    const open = st => live(st) && C.moot(st).called === null;    // nothing decided yet
    const sworn = st => (S.sworn ? S.sworn(st) : null);

    // ---- the old calls become grounds ----
    let raw = null;
    { const cr0 = C.mootCallReasons; raw = st => cr0.call(C, st);
      C.mootCallReasons = function (st) {
        const r = cr0.apply(this, arguments); if (!R.on || st.world.realm) return r;
        const out = r.filter(x => x === 'peace');
        if (st.world.road && st.world.road.worldCall && !st.world.warEnd) out.push('world');
        return out; }; }
    C.mootGrounds = function (st) {
      if (st.world.realm) return [];
      const r = new Set(raw(st).filter(x => R.ground[x])), f = st.world.flags;
      if (f.exposed_succession) r.add('writ');                  // the proof is a reason by itself, whatever else is unsettled
      if (f.wil_proclaimed) r.add('wil');
      return [...r];
    };
    C.MOOT.calls.world = 'The Lords, the guilds and the Synod have run out of other answers. The bell is rung at Crown Keep: the Moot of the Five Seats is called, with you or without you.';
    C.MOOT.manualCalls = (C.MOOT.manualCalls || ['petition']).concat('world');
    { const pe0 = C.peaceEligible; C.peaceEligible = st => pe0(st) || R.on && !C.peaceClosed(st) && (C.mootGrounds(st).length > 0 || !!(st.world.road && st.world.road.invited)); }
    function applyGrounds(st) {
      const d = RD(st), p = C.peaceState(st);
      for (const g of C.mootGrounds(st)) {
        if (!d.grounds[g]) { d.grounds[g] = day(st); C.relNews(st, 'What you hold would once have rung the bell by itself. Now it is a reason the realm might listen, if someone goes from seat to seat and makes the peace. Mother Agathe would know where to start.', 'accord'); }
        const k = R.ground[g]; if (p && C.peaceOpen(st) && !fl(st)[FIRST[k]]) fl(st)[FIRST[k]] = 'grounds';
      }
    }
    { const pb0 = C.peaceBegin; C.peaceBegin = function (st) { const r = pb0.apply(this, arguments); if (r.ok && R.on) applyGrounds(st); return r; }; }

    // ---- driving the war ----
    function tip(st, text) { const r = C.startWarToEnd(st); if (r.ok) C.relNews(st, text, 'war'); return r.ok; }
    C.warAct = function (st, n) {
      if (!open(st)) return false;
      const d = RD(st); d.acts = Math.max(0, d.acts + n);
      if (d.acts >= R.tip) return tip(st, 'Too much has been burned and too many names are remembered. Nobody is asking for terms any more. This war goes on until one banner is left.');
      return false;
    };
    { const rd0 = C.relDecide; C.relDecide = function (st, yes) { const p = C.relState(st).pending, war = p && p.kind === 'war', r = rd0.apply(this, arguments); if (r.ok && war) C.warAct(st, yes ? 1 : -1); return r; }; }
    { const la0 = C.leadAttack; C.leadAttack = function (st, target) { const on = C.ownerOf(st, target), r = la0.apply(this, arguments);
        if (r.ok) { if (C.NODES[target].capital === on) RD(st).led[on] = day(st); C.warAct(st, 1); } return r; }; }
    { const as0 = C.assaultStart; C.assaultStart = function (st, id) { const on = C.ownerOf(st, id), going = !!st.world.assault, r = as0.apply(this, arguments);
        if (r.ok && !going && on !== 'neutral') { if (C.NODES[id].capital === on) RD(st).led[on] = day(st); C.warAct(st, 1); } return r; }; }
    { const hm0 = C.hearthMotion; C.hearthMotion = function (st) { const r = hm0.apply(this, arguments); if (r.ok) C.warAct(st, 1); return r; }; }
    { const ae0 = C.applyEncounterResult; C.applyEncounterResult = function (st, encId, optionId, res) { const out = ae0.apply(this, arguments);
        if (out && out.attack && optionId === 'attack' && res && res.won) C.warAct(st, 1); return out; }; }
    { const ps0 = C.peaceSwear; C.peaceSwear = function (st) { const r = ps0.apply(this, arguments); if (r.ok) C.warAct(st, -1); return r; }; }
    function capitals(st) {
      const d = RD(st), me = sworn(st);
      for (const [f, x] of Object.entries(st.world.fallen || {})) {
        if (d.caps[f] || !(x.helped || d.led[f] && x.by === me)) continue;
        d.caps[f] = 1; C.warAct(st, R.capital);
      }
    }

    // ---- the advisor: no warning, a talk about grudges ----
    const ADVISORS = {
      crown: { who: 'harte', setup: 'Harte falls in beside you and walks a long way before he says anything.',
        lines: ['I served with a man whose grandfather lost a field to a Banner raid. He could tell you the hour of it. He never saw the field.', 'You give a man a reason like that and he hands it to his sons. Treaties don\'t reach that far down.', 'We are making a great many reasons just now. You and me.'] },
      syndicate: { who: 'dov', setup: 'Dov sits down across from you with a list and does not open it.',
        lines: ['A debt can be paid. I like debts. They end.', 'What we have been writing lately is not debt. A burned street, a brother. There is no sum for that, so nobody ever marks it settled.', 'Enough entries like those and peace is simply bad bookkeeping. People will not sign it.'] },
      synod: { who: 'vell', setup: 'Vell wipes chalk off her fingers, one at a time, before she speaks.',
        lines: ['The old teachers said anger is a ward that feeds itself. I used to think that was a poor lesson.', 'I treated a girl this week who could name who did it and what colors they wore. She is seven.', 'She will be grown in a world that either forgot, or didn\'t. I am no longer sure we are leaving her the choice.'] },
      broken_banner: { who: 'rook', setup: 'Rook counts the fires, gets to the end, and keeps looking.',
        lines: ['Half my riders came to the Banner over something done to them. I never had to recruit.', 'Now somebody out there is doing the same sums about us.', 'You can pardon a crime. You can\'t pardon what a man tells his boy at night.'] },
      none: { who: 'teodor', setup: 'Teodor is mending a strap. He does not look up from it for some time.',
        lines: ['I was a soldier. Went in over a barn somebody burned.', 'Never found out who. Didn\'t matter by then.', 'Past a point, nobody is fighting about anything. They just remember.'] }
    };
    for (const [f, a] of Object.entries(ADVISORS)) {
      add([beat('road_advisor_' + f, a.who, null,
        st => open(st) && !!st.world.road && st.world.road.acts >= R.talkAt && !fl(st).road_talk && (f === 'none' ? !ADVISORS[sworn(st)] : sworn(st) === f),
        a.setup, a.lines.map(t => S_(a.who, t)),
        [B('bury', '"Grudges can be buried."', 'You mean it, and word of that travels.', st => { fl(st).road_talk = day(st); C.warAct(st, -1); return said([S_(a.who, 'Then bury some. Soon, before there are more than you can dig for.')]); }),
          B('remember', '"Let them remember who won."', 'It is an answer, and it will be repeated.', st => { fl(st).road_talk = day(st); return said([S_(a.who, 'They will remember. That is rather what I have been saying.')]); })])]);
    }

    // ---- late in the game ----
    C.roadSigns = function (st) {
      const f = fl(st), L = R.late;
      return { seasoned: S.leaderLevel(st) >= L.level, time: day(st) >= L.day, capital: Object.keys(st.world.fallen || {}).length > 0,
        throne: !!(f.exposed_succession || f.exposed_hidden_hand || C.climaxReady && C.climaxReady(st)) };
    };
    C.roadLate = st => day(st) >= R.late.anyway || Object.values(C.roadSigns(st)).filter(Boolean).length >= R.late.need;
    const committed = st => !!C.peaceState(st) || !!(st.world.road && st.world.road.acts >= R.talkAt) && day(st) < R.late.anyway + 200;
    const wars = st => Object.keys(C.relState(st).wars).length;
    // above zero leans to a Moot, below to war: your name first, then the jobs you took, then whether anything is burning
    C.roadLean = st => { const r = C.reputation(st); return r.mercy + r.honesty + (st.world.road ? st.world.road.nudge * 2 : 0) + (wars(st) ? -1 : 1); };   // with any war burning, a neutral name leans to war
    const STIR = { war: 'Tavern talk: the smiths are working late, and not on ploughs.', moot: 'Tavern talk: there are envoys on the roads, more than anyone can remember.' };
    const LAST = { war: 'Carters say the captains have stopped asking what peace would cost. It may soon be past stopping.', moot: 'They are greasing the old bell rope at Crown Keep. It seems it will ring, with you or without you.' };
    const way = st => C.roadLean(st) > 0 ? 'moot' : 'war';
    const at = (st, n) => open(st) && !!st.world.road && st.world.road.late > 0 && st.world.road.stage >= n && !C.peaceState(st);

    // the job and the offer: a way in for someone who has stayed out of it
    K.FIGHTS.road_muster = { name: 'Eyes on the muster', enemies: [{ primary: 'scout', name: 'Picket Rider' }, { primary: 'archer', name: 'Picket Bow' }, { primary: 'warrior', name: 'Picket Sergeant' }], text: 'The pickets have orders about people who count wagons.' };
    K.FIGHTS.road_envoy = { name: 'The envoy on the road', enemies: [{ primary: 'rogue', name: 'Hired Knife' }, { primary: 'archer', name: 'Hedge Archer' }, { primary: 'warrior', name: 'Road Captain' }], text: 'Someone would rather this envoy did not arrive.' };
    const job = (id, who, side, key, setup, line, label, hint) => beat(id, who, 'kingsway_cross', st => at(st, 1) && way(st) === side && !fl(st)[key], setup, [S_(who, line)],
      [B('take', label, hint, st => Object.assign(said(['You set off.']), K.fight(st, key), { repeat: true })), later('The offer stands a while.')]);
    add([job('road_job_war', 'harte', 'war', 'road_muster', 'Harte is watching the road with a slate in his hand.', 'Someone is mustering past the ridge. I want numbers. You\'ll have to get close.', 'Scout the muster', 'A fight. Win it and the war draws nearer.'),
      job('road_job_moot', 'teodor', 'moot', 'road_envoy', 'Teodor stands by a mule and a very nervous clerk.', 'He carries a letter between people who aren\'t speaking. Walk with him.', 'Escort the envoy', 'A fight. Win it and peace gets a little likelier.')]);
    { const ae0 = C.applyEncounterResult; C.applyEncounterResult = function (st, encId, optionId, res) { const E = C.ENCOUNTERS[encId], out = ae0.apply(this, arguments);
        if (E && E.peace && res && res.won && !res.draw && String(E.peace).startsWith('road_')) { fl(st)[E.peace] = day(st); RD(st).nudge += E.peace === 'road_envoy' ? 1 : -1; if (E.peace === 'road_muster') C.warAct(st, 1); }
        return out; }; }
    // The offer comes from your own faction's officer (Harte for the Crown and for anyone unsworn). It is about the war, never about whom you serve, and the hints say so (user, 2026-12-31).
    const NO_OATH = 'No oath is asked: you serve whom you served this morning. ';
    const WAR_OFFERS = {
      crown: { who: 'harte', setup: 'An officer\'s tent has gone up by the crossroads, with a brazier at the door and a line of wagons behind it that was not there last week. Captain Harte holds the flap. He has been counting who goes by, and he has been waiting for you.',
        lines: [S_('harte', 'Come in out of the road. You have seen it, I think. Smiths at work past midnight. Envoys riding home with nothing signed.'),
          'A map covers the whole table. Someone has set a stone on every bridge and granary between here and the hills.',
          S_('harte', 'There is a war coming that will not wait for you to have an opinion. It wants only a few more people of name to call it certain, and yours is a name now. Say it is certain, and men will march on it. Or walk on, and I will say you were never here.')],
        take: ['Harte moves one of the stones a finger\'s width toward the border.', S_('harte', 'Good. Or not good. Either way, it is said. Keep your blades oiled.'), 'By nightfall the drovers at the well are telling it as settled.'],
        refuse: [S_('harte', 'Then keep your head down. I would, if I were let.'), 'He holds the flap for you, and goes back to counting the road.'] },
      syndicate: { who: 'dov', setup: 'A counting table has been set up under an awning by the crossroads, with a rug beneath it and two very large clerks behind. Dov Quill waves you over as if you were late for dinner.',
        lines: [S_('dov', 'Sit, sit. I have three lists. Who is buying iron, who is buying grain, and who has stopped paying their debts because they expect their creditors to be dead by spring. It is the third one that worries me.'),
          'He turns a page and smooths it flat. Your name is at the top, with nothing written beside it.',
          S_('dov', 'A war is a thing people agree on, like a price. The house would like to know whether you think it is coming. If you say yes, others will buy at that price. If you say no, I leave the line blank, and we part friends.')],
        take: ['Dov writes one word beside your name and blots it with great care.', S_('dov', 'There. Now it is worth more than it was this morning. I do wish that cheered me.'), 'Before you have reached the road, a clerk is riding hard with a copy.'],
        refuse: [S_('dov', 'Blank it is. A blank line is the cheapest thing in this whole ledger. Do keep it that way.'), 'He pours you a cup for the road, and does not write that down either.'] },
      synod: { who: 'vell', setup: 'A Synod tent stands by the crossroads inside a ring of fresh chalk. Warden Vell sits on the step with her sleeves rolled up, and there is more chalk on her than on the ground.',
        lines: [S_('vell', 'Mind the line, it is still wet. I was sent to ward a crossroads. One wards a crossroads when one expects an army to use it.'),
          'Behind her, crates of bandages are stacked higher than the crates of books.',
          S_('vell', 'The Chantry wants people of name to say aloud that the war is coming, so that nobody can call us hasty when it does. I am asked to ask you. I am not asked to tell you what I think of it.')],
        take: [S_('vell', 'Then I will write that you said so.'), 'She writes it. The chalk breaks halfway through your name, and she finishes with the stub.', S_('vell', 'Go carefully. I have only so many bandages.')],
        refuse: [S_('vell', 'Good. That is one letter I need not send.'), 'She wipes her hands and goes back to her line, a little faster than before.'] },
      broken_banner: { who: 'rook', setup: 'A patched tent has gone up by the crossroads, with a dozen horses tied behind it and no colors showing. Sergeant Rook is at the flap with a tally stick. She looks up and down the road, and then she waves you in.',
        lines: [S_('rook', 'Close that behind you. You\'ve heard it same as me. Smiths workin\' nights. Envoys ridin\' home with damn all signed. Every banner in the land\'s countin\' spears, and gods help me, so am I.'),
          'A map is spread over an upturned saddle, with a pebble on every ford and granary. She has run out of pebbles and started using buttons.',
          S_('rook', 'Half the camp wants to ride before the Crown does. The other half\'s waitin\' to hear what you say. So say it. Tell \'em the war\'s on, and they\'ll saddle up. Tell \'em no, and I\'ll sit on the bastards a while longer.')],
        take: ['Rook cuts a notch in the tally stick. It takes her two tries.', S_('rook', 'Right. That\'s that, then. I\'ll want every one of \'em back, mind. I\'ve counted.'), 'By nightfall the whole camp is sharpening something.'],
        refuse: [S_('rook', 'Good. Hells, good. I\'d have had to find more buttons.'), 'She puts the tally stick away uncut, and holds the flap for you.'] }
    };
    const offerWar = (f, o) => beat('road_offer_war' + (f === 'crown' ? '' : '_' + f), o.who, 'kingsway_cross',
      st => at(st, 2) && way(st) === 'war' && !fl(st).road_offer && (f === 'crown' ? !(sworn(st) !== 'crown' && WAR_OFFERS[sworn(st)]) : sworn(st) === f), o.setup, o.lines,
      [B('take', '"The war is coming. You can say I said so."', NO_OATH + 'But your word is repeated: the war comes closer, and peace gets harder to make.', st => { fl(st).road_offer = day(st); RD(st).nudge -= 1; C.warAct(st, 2); return said(o.take); }),
        B('refuse', '"You will not hear it from me."', NO_OATH + 'Nobody holds it against you. The war may still come without your help.', st => { fl(st).road_offer = day(st); return said(o.refuse); })]);
    add(Object.entries(WAR_OFFERS).map(([f, o]) => offerWar(f, o)));
    add([
      beat('road_offer_moot', 'agathe', 'whitestone_abbey', st => at(st, 2) && way(st) === 'moot' && !fl(st).road_offer,
        'Mother Agathe is folding a blanket. She does not look up.', [S_('agathe', 'Someone has to walk to every door and ask them to stop. You have legs.')],
        [B('take', '"Tell me who."', 'You set out to make a peace, seat by seat. Every one of them will want something from you.', st => { fl(st).road_offer = day(st); RD(st).invited = day(st); const r = C.peaceBegin(st); return said([r.ok ? S_('agathe', 'Voss. Crane. The Archon. Me. Go.') : r.reason]); }),
          B('refuse', 'Refuse', 'Nothing changes between you. The bell may still ring without your help.', st => { fl(st).road_offer = day(st); return said([S_('agathe', 'Close the door.')]); })])]);
    C.LEADS.road_job = { name: 'Rumours on the road', who: 'Travellers', text: 'Someone at Kingsway Cross is looking for hands.', done: st => !at(st, 1) || !!(fl(st).road_muster || fl(st).road_envoy) };

    function worldDecides(st) {
      if (way(st) === 'war') return tip(st, 'The envoys have gone home and the gates are shut. The war will be fought to its end.');
      const d = RD(st); d.worldCall = day(st); const r = C.mootCall(st, 'world');
      if (r.ok) C.relNews(st, r.text, 'accord'); else d.worldCall = 0;
      return r.ok;
    }
    function sitWithout(st) {
      const m = C.moot(st); if (m.by !== 'world' || m.open || m.result || m.hall || day(st) - m.called < R.sits) return;
      const t = C.mootTally(st); m.open = day(st); m.tally = t; C.applyRealm(st, t.winner); m.result = t.winner;
      C.relNews(st, 'The Moot has sat without you, and the realm has its answer.', 'accord');
    }
    C.roadTick = function (st) {
      if (!R.on || !st.world || st.world.realm || st.world.union || st.world.unionPending) return;
      if (st.world.road && st.world.road.worldCall) sitWithout(st);
      if (!open(st)) return;
      applyGrounds(st); capitals(st); if (!open(st)) return;
      const d = RD(st);
      if (!d.late) { if (!C.roadLate(st) || committed(st)) return; d.late = day(st); d.stage = 0; C.relNews(st, STIR[way(st)], 'news'); return; }
      if (committed(st)) return;
      const t = day(st) - d.late;
      if (d.stage < 1 && t >= R.stages[1]) { d.stage = 1; st.world.leads = st.world.leads || {}; st.world.leads.road_job = { day: day(st) }; if (C.discover) C.discover(st, 'kingsway_cross'); C.relNews(st, 'There is work going at Kingsway Cross for people who are not yet taking sides.', 'news'); }
      else if (d.stage < 2 && t >= R.stages[2]) d.stage = 2;
      else if (d.stage < 3 && t >= R.stages[3]) { d.stage = 3; C.relNews(st, LAST[way(st)], 'news'); }
      else if (d.stage >= 3 && t >= R.stages[4]) worldDecides(st);
    };
    { const rt0 = C.relTick; C.relTick = function (st) { const r = rt0.apply(this, arguments); C.roadTick(st); return r; }; }
    return true;
  }
  if (!go()) { const t = setInterval(() => { if (go()) clearInterval(t); }, 20); }
})();
