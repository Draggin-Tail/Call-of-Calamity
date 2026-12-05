/* The end of the peace road (design/peace_chain.md; build plan phase 3): prices that clash, the spoiler and its repair,
   and ringing the bell. Builds on peace_chain.js and peace_seats.js.
   - Clash: when a seat comes to name its price and the other side has already been promised the opposite. Side with one
     (the other still swears, without that demand, and resents it), or take the third way, a harder quest of its own.
   - Spoiler: once two seats that can go to war have sworn, a rival officer stages a raid in another side's colors.
     Fail (lose, or come too late) and that war restarts; mend it with both seats and the officer tries once more. A second
     failure ends the Moot road and the war goes to its end (war_end.js).
   - The bell: every needed seat sworn, no war running and the spoiler dealt with: Agathe asks you to call the Moot.
   State: st.world.peace.clash = { <id>: { how: <seat>|'third', open, paid } },
   spoil = { n, stage: 'raid'|'mend'|'wait'|'done'|'lost', f, victim, framed, due, next, mended: {} }, broken = day. */
(function () {
  function go() {
    const C = window.GAME_CAMPAIGN, S = window.GAME_SAVE;
    if (!C || !S || !C.PEACE_SEATS || !C.startWarToEnd || !C.MOOT || !C.mootCall || C.PEACE_ROAD) return false; C.PEACE_ROAD = true;
    const P = C.PEACE, { S_, said, B, later, beat, needs, received, rec, regard, state, fighting, swear, useLeverage, add, reveal, FIGHTS, WON, LOST, stand, cost, fl, day } = P.kit;
    Object.assign(P, { spoilDays: 6, spoilAgain: 10, mendCost: 150 });
    const cl = (st, id) => { const p = state(st); p.clash = p.clash || {}; return p.clash[id] || (p.clash[id] = {}); };
    const nm = k => P.seats[k].name.replace(/^The /, 'the ');
    const cap = s => s.replace(/^./, c => c.toUpperCase());
    const other = (id, k) => Object.keys(P.clashes[id]).find(x => x !== k);
    const drop = (st, k, claim) => { const r = rec(st, k); r.dropped = r.dropped || []; if (!r.dropped.includes(claim)) r.dropped.push(claim); if (r.promise) r.promise = r.promise.filter(x => x !== claim); };

    // ---- prices that clash ----
    const THIRD = {
      debts: { at: 'debtors_tower', who: 'dov', lead: 'Buy out the poorest debts at Debtors\' Tower.', hint: 'Buy the poorest debts yourself, so they stand and are gone. Costly, and the collectors will argue.',
        name: 'Buying the poorest debts', setup: 'Debtors\' Tower. The notes on the poorest houses are tied in one bundle, and several large men would prefer it stayed tied.',
        lines: [S_('dov', 'Item: one bundle of very small debts. Paid, they stand. Paid, they\'re gone. I do love that.')], label: 'Pay for the bundle', cost: 300,
        fight: { name: 'The collectors', faction: 'syndicate', enemies: [{ primary: 'warrior', name: 'Head Collector' }, { primary: 'rogue', name: 'Collector' }, { primary: 'rogue', name: 'Collector' }, { primary: 'marksman', name: 'Counting-House Gun' }] } },
      steel: { at: 'crown_keep', who: 'harte', lead: 'Prove your own people can hold the hall, in the yard at Crown Keep.', hint: 'Your own party stands guard, if you can beat the lords\' picked men in the yard.',
        name: 'The trial in the yard', setup: 'The lords have sent their best into the practice yard. Agathe has sent a chair, and sits in it, copying.',
        lines: [S_('harte', 'Beat them clean and nobody else needs steel in that hall. Lose, and they\'ll bring twice as much.')], label: 'Step into the yard',
        fight: { name: 'The trial in the yard', faction: 'crown', enemies: [{ primary: 'warrior', name: 'Lord\'s Champion' }, { primary: 'bulwark', name: 'House Shield' }, { primary: 'archer', name: 'House Bow' }, { primary: 'monk', name: 'Master-at-Arms' }] } },
      law: { at: 'pilgrims_stair', who: 'vell', lead: 'Win a bounded sanctuary at Pilgrim\'s Stair.', hint: 'A sanctuary with a wall round it that both sides can name. There are people at Pilgrim\'s Stair who want neither.',
        name: 'A wall both can name', setup: 'Vell has chalked a line round the chapel at Pilgrim\'s Stair: inside it the lamp, outside it the law. Men with torches have come to argue with the chalk.',
        lines: [S_('vell', 'Inside, sheltered. Outside, ours. It only works if it\'s still standing tonight.')], label: 'Hold the line',
        fight: { name: 'The chalk line', faction: 'synod', enemies: [{ primary: 'wizard', name: 'Zealot Adept' }, { primary: 'cleric', name: 'Zealot Confessor' }, { primary: 'warrior', name: 'Torch Bearer' }, { primary: 'warrior', name: 'Torch Bearer' }] } },
      pardon: { at: 'gallows_hill', who: 'rook', lead: 'Bring in the worst of the riders alive, at Gallows Hill.', hint: 'One rider answers for the worst of it, and the rest are pardoned. He will not come quietly.',
        name: 'The one who did the worst', setup: 'Gallows Hill. Rook knows which rider it has to be, and has known for a while.',
        lines: [S_('rook', 'One. Alive. He eats the same as the rest until a court says otherwise.')], label: 'Go and get him',
        fight: { name: 'The worst of them', faction: 'outlaws', objective: { type: 'leader', leader: 0 }, enemies: [{ primary: 'berserker', name: 'The Rider Who Stayed Out' }, { primary: 'archer', name: 'His Bowman' }, { primary: 'rogue', name: 'His Knife' }] } }
    };
    C.peaceThird = (st, id) => { const p = state(st); return p && p.clash && p.clash[id] && p.clash[id].open && !p.clash[id].how ? THIRD[id].lead : null; };
    const live = (st, id) => { const k = Object.keys(P.clashes[id]).find(k => needs(st, k) && C.peaceStep(st, k) === 3 && C.peaceClash(st, k) === id); return k || null; };
    for (const [id, c] of Object.entries(P.clashes)) {
      for (const k of Object.keys(c)) {
        const j = other(id, k), mine = c[k], theirs = c[j];
        add([beat('peace_clash_' + id + '_' + k, P.seats[k].speaker, P.seats[k].at,
          st => needs(st, k) && received(st, k) && C.peaceStep(st, k) === 3 && C.peaceClash(st, k) === id,
          'You get as far as the price, and stop. You have already promised ' + nm(j) + ' ' + P.claims[theirs] + '.',
          ['Here they stand for ' + P.claims[mine] + '. Both cannot be promised.'],
          [B('side', 'Promise ' + nm(k) + ' instead', cap(nm(j)) + ' still keep the peace, without it. They will remember when they vote.', st => {
              cl(st, id).how = k; drop(st, j, theirs); regard(st, j, -2);
              return said(['You send word to ' + nm(j) + ' that your promise is withdrawn. The reply is very short.']); }),
            B('keep', 'Keep faith with ' + nm(j), cap(nm(k)) + ' will have to go without this. They will remember when they vote.', st => {
              cl(st, id).how = j; drop(st, k, mine); regard(st, k, -2);
              if (!C.peaceAsks(st, k).length) { const r = swear(st, k, 'sided'); r.lines = ['Nothing is left to ask for. They swear anyway, because the alternative is worse.'].concat(r.lines); r.text = r.lines[0] + ' ' + r.text; return r; }
              return said(['They hear you out, and strike one line from their terms.']); }),
            B('third', 'Look for a third way', THIRD[id].hint, st => { cl(st, id).open = day(st); reveal(st, THIRD[id].at);
              return said(['It can be done, they allow, if you are willing to do it yourself. ' + THIRD[id].lead]); }, st => !cl(st, id).open),
            useLeverage(k), later('You fold the paper away.')])]);
      }
      const T = THIRD[id];
      FIGHTS['third_' + id] = Object.assign({ hard: 2, text: T.setup }, T.fight);
      WON['third_' + id] = st => { const x = cl(st, id); if (x.how) return; x.how = 'third'; Object.keys(c).forEach(k => regard(st, k, 1)); C.deed(st, 'hearthwatch', 'light', 2, { public: true });
        C.relNews(st, 'You found a third way: both promises can be kept.', 'news'); };
      const due = st => !!live(st, id) && !!cl(st, id).open;
      add([beat('peace_third_' + id, T.who, T.at, st => !!state(st) && due(st), T.setup, T.lines,
        [B('do', T.label, T.cost ? 'Costs gold from your own purse, once, and then a hard fight.' : 'A hard fight.', st => {
            const x = cl(st, id); if (T.cost && !x.paid) { st.inventory.gold -= cost(st, T.cost); x.paid = day(st); }
            return fighting(st, 'third_' + id, ['You do not give them time to change their minds.']); }, st => !T.cost || !!cl(st, id).paid || st.inventory.gold >= cost(st, T.cost)),
          later('It will keep, for now.')])]);
    }

    // ---- the spoiler ----
    const OFFICERS = {
      crown: { id: 'calloway', full: 'Lady Idony Calloway', short: 'Calloway', primary: 'warlord', says: 'The lords were content with this war. I am here to keep them content.' },
      syndicate: { id: 'brask', full: 'Factor Lucan Brask', short: 'Brask', primary: 'assassin', says: 'A peace is a terrible thing. People start paying off what they owe.' },
      synod: { id: 'hesketh', full: 'Examiner Hesketh', short: 'Hesketh', primary: 'wizard', says: 'In wartime my lists are never questioned. Why would I want them questioned?' },
      broken_banner: { id: 'greaves', full: 'Captain Corvin Greaves', short: 'Greaves', primary: 'marksman', says: 'Peace feeds farmers. War feeds riders. I feed riders.' }
    };
    const SITE = { crown: 'ploughmans_ford', syndicate: 'silt_wharf', synod: 'orchard_row', broken_banner: 'widows_barrow' };
    const WARRING = ['crown', 'syndicate', 'synod', 'broken_banner'];
    const seatOf = f => Object.keys(P.seats).find(k => P.seats[k].faction === f);
    const fname = f => nm(seatOf(f));
    // an officer already beaten or won over (faction intrigue, later) cannot spoil anything
    C.peaceOfficerBarred = (st, f) => !!fl(st)['officer_done_' + OFFICERS[f].id];
    const standing = st => WARRING.filter(f => !C.fallen(st, f));
    const swornWarring = st => standing(st).filter(f => C.peaceSworn(st, seatOf(f)));
    // The officer comes from the faction at the middle of the most fighting (wars running now count double, wars the chain has ended
    // count once). The war he wants back is one his own side fought, if the chain ended one: he raids his own in the other's colors.
    function pickSpoiler(st) {
      const p = state(st), now = Object.keys(C.relState(st).wars), was = (p.ended || []).concat(p.fought || []);
      const score = f => now.filter(k => k.split('|').includes(f)).length * 2 + was.filter(k => k.split('|').includes(f)).length;
      const fs = standing(st).filter(f => !C.peaceOfficerBarred(st, f)).sort((a, b) => score(b) - score(a));
      const ended = (p.ended || []).map(k => k.split('|')).filter(k => k.every(x => standing(st).includes(x)));
      for (const f of fs) {
        const mine = ended.find(k => k.includes(f));
        if (mine) return { f, victim: f, framed: mine.find(x => x !== f) };
        if (ended.length) return { f, victim: ended[0][0], framed: ended[0][1] };
        const o = standing(st).filter(x => x !== f), sw = swornWarring(st).filter(x => x !== f);
        if (!sw.length || o.length < 2) continue;
        return { f, victim: sw[0], framed: sw[1] || o.find(x => x !== sw[0]) };
      }
      return null;
    }
    function dist(a, b) {
      const D = { [a]: 0 }, q = [a];
      while (q.length) { q.sort((x, y) => D[x] - D[y]); const u = q.shift(); if (u === b) return D[u];
        for (const [v, c] of Object.entries(C.NODES[u].links || {})) { const n = D[u] + (+c || 1); if (D[v] === undefined || n < D[v]) { D[v] = n; q.push(v); } } }
      return 10;
    }
    function raid(st) {
      const s = state(st).spoil, at = SITE[s.victim]; s.stage = 'raid'; reveal(st, at); s.due = day(st) + dist(st.world.location, at) + P.spoilDays;
      st.world.leads = st.world.leads || {}; st.world.leads.peace_spoil = { day: day(st) };
      C.relNews(st, 'Riders in the colors of ' + fname(s.framed) + ' have raided ' + C.NODES[at].name + '. Prove who sent them before day ' + s.due + ', or ' + fname(s.victim) + ' go to war with them.', 'accord', { at });
    }
    function startSpoiler(st) {
      const p = state(st); if (!p || p.spoil || !C.peaceOpen(st) || swornWarring(st).length < 2) return false;
      const pick = pickSpoiler(st); if (!pick) { p.spoil = { stage: 'done', none: true }; return false; }
      p.spoil = Object.assign({ n: 1, mended: {} }, pick); raid(st); return true;
    }
    function failed(st, how) {
      const p = state(st), s = p.spoil; if (!s || s.stage !== 'raid') return;
      const both = !C.fallen(st, s.victim) && !C.fallen(st, s.framed), at = SITE[s.victim], o = OFFICERS[s.f];
      if (both && !C.relAtWar(st, s.victim, s.framed)) C.relDeclareWar(st, s.victim, s.framed);
      if (s.n > 1) {
        s.stage = 'lost'; p.broken = day(st); C.startWarToEnd(st);
        C.relNews(st, (how === 'late' ? 'Nobody answered for ' + C.NODES[at].name + '. ' : 'The truth about ' + C.NODES[at].name + ' was never proved. ') + 'Twice broken, the peace is finished. There will be no Moot. This war goes to the end.', 'war');
        return;
      }
      s.stage = 'mend'; s.mended = {}; st.world.leads.peace_spoil = { day: day(st) };
      C.relNews(st, 'The peace is broken: ' + fname(s.victim) + ' blame ' + fname(s.framed) + ' for ' + C.NODES[at].name + '. It can be mended once, with both of them.', 'accord');
    }
    function mendedUp(st) {
      const s = state(st).spoil; if (!s || s.stage !== 'mend') return;
      if (![s.victim, s.framed].every(f => C.fallen(st, f) || s.mended[f])) return;
      C.peaceEndWar(st, s.victim, s.framed); s.stage = 'wait'; s.next = day(st) + P.spoilAgain;
      C.relNews(st, 'The break is mended. Whoever did it has not been named.', 'news');
    }
    const joined = st => { const w = st.world.wander; return !!(w && w.enc && String(w.enc.peace || '').startsWith('spoil_')); };   // a fight already joined is not too late
    function spoilTick(st) {
      const p = state(st); if (!p) return;
      if (!p.spoil) { startSpoiler(st); return; }
      const s = p.spoil; if (!C.peaceOpen(st)) return;
      if (s.stage === 'raid') { if (C.fallen(st, s.victim)) s.stage = 'done'; else if (day(st) > s.due && !joined(st)) failed(st, 'late'); }
      else if (s.stage === 'mend') mendedUp(st);
      else if (s.stage === 'wait' && day(st) >= s.next) {
        if (C.fallen(st, s.victim) || C.fallen(st, s.f) || C.fallen(st, s.framed) || C.peaceOfficerBarred(st, s.f)) s.stage = 'done'; else { s.n = 2; raid(st); }
      }
    }
    C.peaceSpoilTick = spoilTick;
    { const rt0 = C.relTick; C.relTick = function (st) { const r = rt0.apply(this, arguments); spoilTick(st); return r; }; }
    { const tv0 = C.travel; C.travel = function (st) { const r = tv0.apply(this, arguments); spoilTick(st); return r; }; }
    { const sw0 = C.peaceSwear; C.peaceSwear = function (st) { const r = sw0.apply(this, arguments); if (r.ok) startSpoiler(st); return r; }; }
    // the wars already running when the chain starts count toward who was at the middle of them
    { const bg0 = C.peaceBegin; C.peaceBegin = function (st) { const r = bg0.apply(this, arguments); if (r.ok) state(st).fought = Object.keys(C.relState(st).wars); return r; }; }

    for (const [f, o] of Object.entries(OFFICERS)) {
      if (C.SPEAKERS && !C.SPEAKERS[o.id]) C.SPEAKERS[o.id] = { full: o.full, short: o.short, title: o.full };
      FIGHTS['spoil_' + o.id] = { name: o.short + '\'s raiders', faction: 'outlaws', hard: 1, objective: { type: 'leader', leader: 0 }, enemies: [{ primary: o.primary, name: o.full }, { primary: 'warrior', name: 'Hired Sword' }, { primary: 'archer', name: 'Hired Bow' }, { primary: 'rogue', name: 'Hired Knife' }], text: 'The colors are borrowed. The orders are not.' };
      WON['spoil_' + o.id] = st => { const s = state(st).spoil; if (!s || s.stage !== 'raid') return; s.stage = 'done'; fl(st)['officer_done_' + o.id] = day(st);
        [s.victim, s.framed].forEach(x => regard(st, seatOf(x), 1)); C.deed(st, s.victim, 'light', 2, { public: true });
        C.relNews(st, o.full + ' has been shown up for the raid on ' + C.NODES[SITE[s.victim]].name + '. The peace holds.', 'news'); };
      LOST['spoil_' + o.id] = st => failed(st, 'beaten');
      for (const v of WARRING) {
        for (const n of [1, 2]) {
          const at = SITE[v];
          add([beat('peace_spoil_' + o.id + '_' + v + '_' + n, o.id, at,
            st => { const p = state(st), s = p && p.spoil; return !!s && C.peaceOpen(st) && s.stage === 'raid' && s.f === f && s.victim === v && s.n === n && day(st) <= s.due; },
            'Burnt carts and borrowed colors at ' + C.NODES[at].name + '. One of the raiders\' officers has stayed to watch it work.',
            [S_(o.id, o.says)],
            [B('prove', 'Take them, and the proof', 'A fight. Lose it and there is war.', st => fighting(st, 'spoil_' + o.id, [S_(o.id, 'Come and take it, then.')])),
              later('They are in no hurry. You are.')])]);
        } }
    }
    // mending: each of the two seats wants a short fight or a concession
    for (const k of ['lords', 'syndicate', 'synod', 'banner']) {
      const f = P.seats[k].faction;
      FIGHTS['mend_' + k] = { name: 'Hotheads of ' + nm(k), faction: f, enemies: [{ primary: 'warrior', name: 'Hothead' }, { primary: 'archer', name: 'Hothead\'s Friend' }, { primary: 'scout', name: 'Young Outrider' }], text: 'They have saddled up without orders.' };
      const done = st => { const s = state(st).spoil; if (!s || s.stage !== 'mend') return; s.mended[f] = day(st); mendedUp(st); };
      WON['mend_' + k] = done;
      add([beat('peace_mend_' + k, P.seats[k].speaker, P.seats[k].at,
        st => { const p = state(st), s = p && p.spoil; return !!s && C.peaceOpen(st) && s.stage === 'mend' && [s.victim, s.framed].includes(f) && !s.mended[f] && !C.fallen(st, f); },   // even the hostile hear you out: it is their peace
       
        'They are arming again, and not pleased to see the one who talked them out of it.',
        ['"You promised us this was over."'],
        [B('pay', 'Make good their losses', 'It comes out of your own purse.', st => { st.inventory.gold -= cost(st, P.mendCost); done(st); return said(['The coin is counted, and the saddles come off.']); }, st => st.inventory.gold >= cost(st, P.mendCost)),
          B('stand', 'Spend your standing', k === 'banner' ? 'The riders will think less of you.' : 'They will think less of you.', st => { stand(st, f, -25, 'asked them to swallow it'); done(st); return said(['They do it for you. They say so, so you remember.']); }),
          B('fight', 'Stop their hotheads on the road', 'A short fight.', st => fighting(st, 'mend_' + k, ['You get your people across the road before theirs are mounted.'])),
          later('The saddling goes on.')])]);
    }

    // ---- the bell ----
    const REQUIRED = ['lords', 'syndicate', 'synod', 'hearthwatch'];
    C.peaceBellNeeds = function (st) {
      const need = C.peaceSeats(st).filter(k => REQUIRED.includes(k) || C.relEnemies(st, P.seats[k].faction).length);
      return need.filter(k => !C.peaceSworn(st, k));
    };
    C.peaceBellReady = function (st) {
      const p = state(st); if (!p || !C.peaceOpen(st) || C.peaceBellNeeds(st).length) return false;
      if (C.REL.factions.some(f => !C.fallen(st, f) && C.relEnemies(st, f).some(g => !C.fallen(st, g)))) return false;
      if (p.spoil) return p.spoil.stage === 'done';
      return swornWarring(st).length < 2;
    };
    C.MOOT.calls.peace = 'The peace has held. At Crown Keep the bell is rung for you: the Moot of the Five Seats is called.';
    C.MOOT.manualCalls = (C.MOOT.manualCalls || ['petition']).concat('peace');
    { const cr0 = C.mootCallReasons; C.mootCallReasons = function (st) { const r = cr0.apply(this, arguments);
        if (st.world.warEnd && !st.world.realm) return [];                    // a war past stopping: there is no Moot to call
        if (!st.world.realm && C.peaceBellReady(st)) r.push('peace'); return r; }; }
    { const mc0 = C.mootCall; C.mootCall = function (st, by) { const seated = C.peaceSworn(st, 'banner'), r = mc0.apply(this, arguments);
        if (r && r.ok && by === 'peace' && seated) C.moot(st).seated.banner = true; return r; }; }
    add([beat('peace_bell', 'agathe', 'crown_keep', st => C.peaceBellReady(st),
      'Mother Agathe has walked to Crown Keep, which nobody has seen her do. She is looking up at the bell.',
      [S_('agathe', 'Every one of them has sworn. Nobody is fighting. It will not last long. Ring it or don\'t.')],
      [B('ring', 'Ring the bell', 'The Moot is called. You can still go to each seat and canvass before it sits.', st => { const r = C.mootCall(st, 'peace'); return said(r.ok ? [r.text] : [r.reason]); }),
        later('The rope hangs where it is.')])]);

    // ---- the journal ----
    C.LEADS.peace_spoil = { name: 'The peace: a raid', who: 'Mother Agathe', text: 'Someone wants the war back.', done: st => { const p = state(st); return !p || !p.spoil || !['raid', 'mend'].includes(p.spoil.stage) || !C.peaceOpen(st); } };
    C.LEADS.peace_bell = { name: 'The peace: the bell', who: 'Mother Agathe', text: 'Meet Agathe at Crown Keep and ring the bell.', done: st => !C.peaceBellReady(st) };
    { const ll0 = C.leadList; C.leadList = function (st) {
        if (state(st) && C.peaceBellReady(st)) { st.world.leads = st.world.leads || {}; if (!st.world.leads.peace_bell) st.world.leads.peace_bell = { day: day(st) }; }
        return ll0.apply(this, arguments).map(l => {
          if (l.id !== 'peace_spoil' || l.done) return l; const s = state(st).spoil;
          return Object.assign(l, { text: s.stage === 'raid' ? 'Riders in the colors of ' + fname(s.framed) + ' raided ' + C.NODES[SITE[s.victim]].name + '. Get there by day ' + s.due + ' and prove who sent them.'
            : 'Mend the break: see ' + [s.victim, s.framed].filter(f => !s.mended[f] && !C.fallen(st, f)).map(f => C.SPEAKERS[P.seats[seatOf(f)].speaker].short + ' at ' + C.NODES[P.seats[seatOf(f)].at].name).join(' and ') + '.' }); }); }; }

    const v0 = C.validatePeace;
    C.validatePeace = function () {
      const p = v0();
      Object.values(THIRD).forEach(t => { if (!C.NODES[t.at]) p.push('peace: no place ' + t.at); });
      Object.values(SITE).forEach(id => { if (!C.NODES[id]) p.push('peace: no raid site ' + id); });
      Object.values(P.clashes).forEach(c => Object.entries(c).forEach(([k, x]) => { if (!P.seats[k] || !P.claims[x]) p.push('peace: bad clash ' + k + '/' + x); }));
      Object.values(FIGHTS).forEach(f => f.enemies.forEach(e => { if (!window.GAME_DATA.classes[e.primary]) p.push('peace: ' + f.name + ' has unknown class ' + e.primary); }));
      return p;
    };
    return true;
  }
  if (!go()) { const t = setInterval(() => { if (go()) clearInterval(t); }, 20); }
})();
