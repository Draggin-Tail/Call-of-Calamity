/* The Sandring's scenes (design/cinematics.md, "The Sandring"): played on the arena maps with the scene runner.
   - sandring_gate: Tamsin's welcome. Her gate choice (C.CHOICES.sandring_gate) is staged, and every question can be asked in turn;
     paying the fee comes last and closes the choice (C.talkChoice).
   - sandring_walk_<ring>: the champion's walk-out before a rank match not yet won. Watch only.
   - sandring_won_<ring>: after the first win of a rank match, the champion hands over the ring's unique. Watch only.
   - sandring_final: the Grand Tourney final's walk-out (its own lines against the House Champion). sandring_crown: the crowning.
   Loaded after arena.js and arena_uniques.js; waits for both. */
(function () {
  function go() {
    const C = window.GAME_CAMPAIGN; if (!C || !C.ARENA_RINGS || !C.ARENA_TEAMS || !C.SPEAKERS || !C.SCENES || !C.sceneScript || C.ARENA_SCENES) return false; C.ARENA_SCENES = true;
    Object.assign(C.SPEAKERS, {
      tamsin: { full: 'Sandmaster Tamsin Reeve', short: 'Tamsin', title: 'Sandmaster Tamsin Reeve' },
      bookmaker: { full: 'The bookmaker', short: 'The bookmaker', title: 'Bookmaker' },
      bram: { full: 'Bram Kessel', short: 'Bram', title: 'Bram Kessel' }, ness: { full: 'Ness Tolliver', short: 'Ness', title: 'Ness Tolliver' }, gant: { full: 'Brother Gant', short: 'Gant', title: 'Brother Gant' },
      orsolya: { full: 'Orsolya Kent', short: 'Orsolya', title: 'Orsolya Kent' }, hal: { full: 'Hal Garrity', short: 'Hal', title: 'Hal Garrity' }, ottoline: { full: 'Sister Ottoline', short: 'Ottoline', title: 'Sister Ottoline' },
      isaura: { full: 'Isaura Quennell', short: 'Isaura', title: 'Isaura Quennell' }, tessaly: { full: 'Tessaly Roke', short: 'Tessaly', title: 'Tessaly Roke' }, orin: { full: 'Father Orin', short: 'Orin', title: 'Father Orin' },
      casimir: { full: 'Casimir Thole', short: 'Casimir', title: 'Casimir Thole' }, yselle: { full: 'Yselle Dane', short: 'Yselle', title: 'Yselle Dane' }, mortimer: { full: 'Mortimer Pyke', short: 'Mortimer', title: 'Mortimer Pyke' },
      jory: { full: 'Jory Varrow', short: 'Jory', title: 'Jory Varrow' }, ivy: { full: 'Ivy Lorn', short: 'Ivy', title: 'Ivy Lorn' }, loam: { full: 'Abbot Loam', short: 'Loam', title: 'Abbot Loam' }
    });
    const party3 = (a, b, c) => [{ party: 0, at: a }, { party: 1, at: b }, { party: 2, at: c }];
    const who = (id, primary, at, face, more) => Object.assign({ id, name: C.SPEAKERS[id].title, primary, team: 'E', at, face }, more || {});
    const say = (id, text) => ({ say: id, text }), nar = t => ({ narrate: t });
    const faceAll = (ids, to) => ids.map(i => ({ face: i, to }));

    // ---- talking a choice through: a choice marked talkAll: '<closing option>' lets every other option be asked first, each once
    // (its flag set, its reply given); the closing option is offered once they all have been, and it decides the choice as usual. ----
    const asked = (st, o) => !!(o.flag && st.world.flags[o.flag]);
    C.choiceLeft = (st, cid) => {
      const c = C.CHOICES[cid]; if (!c) return [];
      if (!c.talkAll) return c.options;
      const open = c.options.filter(o => o.id !== c.talkAll && !asked(st, o));
      return open.length ? open : c.options.filter(o => o.id === c.talkAll);
    };
    C.talkChoice = (st, cid, oid) => {
      const c = C.CHOICES[cid]; if (!c) return { ok: false, reason: 'Unknown choice' };
      if (st.world.flags['choice_' + cid]) return { ok: false, reason: 'Already decided' };
      const o = C.choiceLeft(st, cid).find(x => x.id === oid); if (!o) return { ok: false, reason: 'Not yet' };
      if (!c.talkAll || oid === c.talkAll) { const r = C.applyChoice(st, cid, oid); return Object.assign({}, r, { reply: o.reply, done: true, left: [] }); }
      if (o.flag) st.world.flags[o.flag] = true;
      return { ok: true, reply: o.reply, done: false, left: C.choiceLeft(st, cid), changes: [] };
    };
    // a reply as spoken lines: the quoted parts are the speaker's, the rest is narration
    C.quotedLines = (text, speaker) => (String(text || '').match(/"[^"]*"|[^"]+/g) || []).map(s => s.trim()).filter(Boolean)
      .map(s => s[0] === '"' ? { who: speaker, text: s.slice(1, -1).trim() } : s);

    const gate = C.CHOICES.sandring_gate; gate.talkAll = 'pay';
    const R = id => C.arenaRing(id);
    const optsOf = list => list.map(o => ({ id: o.id, label: o.label, hint: o.hint || null }));
    C.SCENES.sandring_gate = { map: 'sandring_pit', place: 'The Sandring', time: 'Afternoon',
      cast: party3([5, 9], [6, 9], [4, 10]).map(c => Object.assign(c, { off: true })).concat([who('tamsin', 'squire', [6, 8], 'down'), who('bookmaker', 'rogue', [8, 8], 'left')]),
      steps: st => {
        // her gate speech, from the choice text: a paragraph of narration, then her words two sentences at a time, the last pair asking
        const [setup, speech] = gate.text.split(/\n\s*\n/), quote = (speech || '').replace(/^"|"$/g, ''), s = quote.match(/[^.!?]+[.!?]+/g) || [quote];
        const pairs = []; for (let i = 0; i < s.length; i += 2) pairs.push(s.slice(i, i + 2).join('').trim());
        const ask = pairs.pop(), left = C.choiceLeft(st, 'sandring_gate'), again = gate.options.some(o => o.id !== gate.talkAll && asked(st, o));
        return [{ enter: 'p0', from: [5, 11], at: [5, 9], wait: false }, { wait: 250 }, { enter: 'p1', from: [6, 11], at: [6, 9], wait: false }, { wait: 250 }, { enter: 'p2', from: [4, 11], at: [4, 10] },
          nar(setup), { emote: 'tamsin', mark: '!' }].concat(faceAll(['p0', 'p1', 'p2'], 'tamsin'), { face: 'tamsin', to: 'p0' }, { face: 'bookmaker', to: 'p1' },
          again ? [] : pairs.map(t => say('tamsin', t)),
          [{ choose: optsOf(left), who: 'tamsin', text: again ? 'Anything else, before you pay?' : ask }]);
      } };
    // what the shell plays when the choice is made in the scene: her reply, and the choice again while anything is left to ask
    C.gateSceneChoose = (st, oid) => {
      const r = C.talkChoice(st, 'sandring_gate', oid); if (!r.ok) return { text: r.reason, end: true, r };
      const next = r.done ? [{ walk: 'tamsin', to: [7, 7] }, { face: 'tamsin', to: 'down' }] : [{ choose: optsOf(r.left), who: 'tamsin', text: r.left.length === 1 && r.left[0].id === gate.talkAll ? 'That is all of it. Gate fee, then.' : 'Anything else?' }];
      return { lines: C.quotedLines(r.reply, 'tamsin'), next, end: false, r };
    };

    // ---- staging per ring: where the party stands, where the champion's team comes on, Tamsin on the rim ----
    const STAGE = {
      pit: { map: 'sandring_pit', time: 'Afternoon', party: [[6, 10], [5, 10], [7, 10]], partyTo: [[6, 8], [5, 8], [7, 8]], tamsin: [11, 5],
        from: [[6, 0], [5, 0], [7, 0]], to: [[6, 3], [4, 3], [8, 3]],
        won: { party: [[5, 8], [4, 8], [6, 8]], champ: [5, 7], seconds: [[8, 7], [9, 7]], tamsinFrom: [11, 5], tamsinTo: [9, 8] } },
      sand: { map: 'sandring_sand', time: 'Evening', party: [[6, 11], [5, 11], [7, 11]], partyTo: [[6, 10], [5, 10], [7, 10]], tamsin: [0, 6],
        from: [[7, 0], [6, 0], [8, 0]], to: [[7, 1], [5, 1], [9, 1]],
        won: { party: [[6, 10], [5, 10], [7, 10]], champ: [6, 8], seconds: [[4, 8], [8, 8]], tamsinFrom: [0, 6], tamsinTo: [2, 10] } },
      gold: { map: 'sandring_gold', time: 'Night', party: [[6, 12], [5, 12], [7, 12]], partyTo: [[6, 10], [5, 10], [7, 10]], tamsin: [0, 6],
        from: [[7, 0], [6, 0], [8, 0]], to: [[7, 3], [5, 3], [9, 3]],
        won: { party: [[7, 10], [6, 10], [8, 10]], champ: [7, 8], seconds: [[5, 8], [9, 8]], tamsinFrom: [0, 6], tamsinTo: [4, 9] } },
      gate: { map: 'sandring_gate', time: 'Night', party: [[6, 12], [5, 12], [7, 12]], partyTo: [[6, 11], [5, 11], [7, 11]], tamsin: [0, 3],
        from: [[7, 0], [6, 0], [8, 0]], to: [[7, 2], [5, 2], [9, 2]],
        won: { party: [[6, 12], [5, 12], [7, 12]], champ: [6, 11], seconds: [[4, 11], [8, 11]], tamsinFrom: [0, 3], tamsinTo: [2, 11] } }
    };
    // the champion and seconds of each rank match (speaker key, class), as they stand in arena.js
    const CHAMPS = { pit: [['bram', 'warrior'], ['ness', 'archer'], ['gant', 'acolyte']], sand: [['orsolya', 'berserker'], ['hal', 'marksman'], ['ottoline', 'cleric']],
      gold: [['isaura', 'blood_knight'], ['tessaly', 'stormcaller'], ['orin', 'cleric']], gate: [['casimir', 'warlord'], ['yselle', 'ranger'], ['mortimer', 'necro']] };
    const WALK = {
      pit: [say('tamsin', 'Rank match in the Pit! Twelve years on this sand, and never once carried off it: Bram Kessel!'),
        say('bram', 'Every new lot thinks the plates are the worst of it.'), { face: 'bram', to: 'ness' }, say('bram', 'Ness, Gant. Same as always. Let them come to us.'), say('ness', 'They always do.'),
        { face: 'bram', to: 'p0' }, say('tamsin', 'The plates are out. Fight!')],
      sand: [say('tamsin', 'Twice champion, and she has never once walked the causeway: Orsolya Kent!'),
        { face: 'orsolya', to: 'hal' }, say('orsolya', 'Look, Hal. They\'ve been studying the moat.'), say('hal', 'Then they\'ll know where to stand when I shoot them.'),
        { face: 'orsolya', to: 'p0' }, say('orsolya', 'Soft sand, firm sand. I go straight through both. Sing us in, Sister.'), say('tamsin', 'Fight!')],
      gold: [say('tamsin', 'The crowd\'s own favourite, never beaten on a lit night: Isaura Quennell!'),
        { face: 'isaura', to: 'up' }, say('isaura', 'They paid forty a seat. Shall we give them something to remember?'), { face: 'isaura', to: 'p0' }, say('isaura', 'Bleed well, and I will remember your names.'),
        say('orin', 'And if they bleed badly, I\'ll remember them in my prayers.'), say('tamsin', 'The jets fire on the beat. Fight!')],
      gate: [say('tamsin', 'Ring the bell.'), nar('A bell rings, once.'), say('tamsin', 'He held this gate before I held the tally board: Casimir Thole!'),
        say('casimir', 'You took the Pit, the Sand and the Circle. Now you learn why this ring has a bell.'), say('casimir', 'When the fire comes, it will not ask whose side you are on. Neither will I.'),
        say('yselle', 'The stairs are ours.'), say('mortimer', 'And whatever falls on them is mine.'), say('tamsin', 'Fight!')]
    };
    const WON = {
      pit: { item: 'Pitfighter\'s Wraps', lines: [say('bram', 'Twelve years.'), say('bram', 'Here. Pit wraps. Sweat-black, and they\'ll stay that way.')] },
      sand: { item: 'the Dust-Devil', lines: [say('orsolya', 'Straight through! They went straight through!'), say('orsolya', 'Take the Dust-Devil. I took it off somebody too. I forget who.')] },
      gold: { item: 'the Crowd\'s Favourite', lines: [say('isaura', 'Hear them? That cheering was mine an hour ago.'), say('isaura', 'Take the hauberk. It turns a blade and it turns heads. You\'ll want both.')] },
      gate: { item: 'the Last Bell', lines: [say('casimir', 'The bell has stopped.'), say('casimir', 'Yselle drew this bow the last time it stopped for me. Take it, and fight from the high ground.')] }
    };
    const NUM = ['Nothing', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
    const coins = n => n <= 10 ? NUM[n] : n === 15 ? 'Fifteen' : n === 25 ? 'Twenty-five' : n === 40 ? 'Forty' : n === 50 ? 'Fifty' : String(n);
    const nextLine = ring => { const i = C.ARENA_RINGS.findIndex(x => x.id === ring), nx = C.ARENA_RINGS[i + 1];
      return nx ? say('tamsin', nx.name + ' is open to you. ' + coins(nx.fee) + ' at the door.') : say('tamsin', 'Champion of the Gate. The Grand Tourney will want you.'); };

    const PARTY = ['p0', 'p1', 'p2'];
    Object.keys(STAGE).forEach(ring => {
      const G = STAGE[ring], [c0, c1, c2] = CHAMPS[ring], ids = [c0[0], c1[0], c2[0]];
      C.SCENES['sandring_walk_' + ring] = { watch: true, map: G.map, place: () => R(ring).name, time: G.time,
        cast: party3(...G.party).concat([who('tamsin', 'squire', G.tamsin, 'down')], CHAMPS[ring].map(([id, cl], i) => who(id, cl, G.from[i], 'down', { off: true }))),
        steps: [{ focus: 'tamsin' }].concat(
          ids.map((id, i) => ({ enter: id, from: G.from[i], at: G.to[i], wait: i === 2 })),
          PARTY.map((p, i) => ({ walk: p, to: G.partyTo[i], wait: i === 2 })),
          faceAll(PARTY, c0[0]), faceAll(ids, 'p0'), WALK[ring]) };
      const W = G.won;
      C.SCENES['sandring_won_' + ring] = { watch: true, map: G.map, place: () => R(ring).name, time: G.time,
        cast: party3(...W.party).concat([who(c0[0], c0[1], W.champ, 'down'), who(c1[0], c1[1], W.seconds[0], 'down'), who(c2[0], c2[1], W.seconds[1], 'down'), who('tamsin', 'squire', W.tamsinFrom, 'down', { off: true })]),
        steps: faceAll(PARTY, c0[0]).concat([{ face: c0[0], to: 'p0' }], WON[ring].lines.slice(0, 1), [{ emote: c0[0], mark: '…' }], WON[ring].lines.slice(1),
          [nar(C.SPEAKERS[c0[0]].short + ' hands you ' + WON[ring].item + '.'), { enter: 'tamsin', from: W.tamsinFrom, at: W.tamsinTo }, { face: 'tamsin', to: 'p0' }, { face: 'p0', to: 'tamsin' }, nextLine(ring)]) };
    });

    // ---- the Grand Tourney: the final's walk-out and the crowning (both on the Champion's Gate) ----
    const GT = STAGE.gate;
    let ctx = { team: null, first: false, ledger: false };
    const teamCast = team => team.id === 'house_champion' ? [['jory', 'warlord'], ['ivy', 'stormcaller'], ['loam', 'cleric']].map(([id, cl], i) => who(id, cl, GT.from[i], 'down', { off: true }))
      : team.enemies.map((e, i) => ({ id: 't' + i, name: e.name, primary: e.primary, team: 'E', at: GT.from[i], face: 'down', off: true }));
    C.SCENES.sandring_final = { watch: true, map: 'sandring_gate', place: 'The Grand Tourney', time: 'Night',
      cast: st => { const team = ctx.team || C.ARENA_TEAMS[0]; return party3(...GT.party).concat([who('tamsin', 'squire', GT.tamsin, 'down')], teamCast(team)); },
      steps: st => {
        const team = ctx.team || C.ARENA_TEAMS[0], house = team.id === 'house_champion', ids = house ? ['jory', 'ivy', 'loam'] : ['t0', 't1', 't2'];
        const enter = ids.map((id, i) => ({ enter: id, from: GT.from[i], at: GT.to[i], wait: i === 2 })), walk = PARTY.map((p, i) => ({ walk: p, to: GT.partyTo[i], wait: i === 2 }));
        const words = house ? [say('tamsin', 'The final. And on the far side, mine.')].concat(enter, walk, faceAll(PARTY, 'jory'), faceAll(ids, 'p0'), [say('tamsin', 'Jory Varrow, the House Champion, and my two best.'),
          say('jory', 'She never bets. I am the closest she comes.'), say('jory', 'There\'s a book in my coat with every name I\'ve beaten. I\'ve a line ready for yours.'), say('tamsin', 'Fight.')])
          : [say('tamsin', 'The final of the Grand Tourney. One purse, one laurel.'), say('tamsin', 'On the far side: ' + team.name + '!')].concat(enter, walk, faceAll(PARTY, 't0'), faceAll(ids, 'p0'), [say('tamsin', 'Fight!')]);
        return [{ focus: 'tamsin' }].concat(words);
      } };
    C.SCENES.sandring_crown = { watch: true, map: 'sandring_gate', place: 'The Grand Tourney', time: 'Night',
      cast: st => party3(...GT.partyTo).concat([who('tamsin', 'squire', GT.tamsin, 'down', { off: true })], ctx.ledger ? [who('jory', 'warlord', [9, 11], 'left')] : []),
      steps: st => [{ enter: 'tamsin', from: GT.tamsin, at: [6, 10] }, { face: 'tamsin', to: 'p0' }].concat(faceAll(PARTY, 'tamsin'), [say('tamsin', 'Champion of the Grand Tourney!')],
        ctx.first ? [say('tamsin', 'Dry leaves on a brass band. Worth nothing at market, and everything in here.'), nar('Tamsin sets the Laurel of the Sandring in your hands.')] : [say('tamsin', 'Again. The board will need more chalk.')],
        ctx.ledger ? [{ walk: 'jory', to: [8, 11] }, { face: 'jory', to: 'p0' }, { face: 'p0', to: 'jory' }, say('jory', 'Every name I beat is in here, inked out. Start your own page.'), nar('Jory hands you the Ledger of Bouts.'),
          { face: 'p0', to: 'tamsin' }, say('tamsin', 'I don\'t bet. If I did, I\'d not have bet against you.')] : []) };

    // ---- what the shell asks for ----
    // before a bout: the walk-out for a rank match not yet won, or for the Tourney final (with its team); null for any other bout
    C.arenaWalkScene = (st, encId) => {
      const e = C.ENCOUNTERS[encId]; if (!e || !e.arena) return null;
      if (e.arena.tourney === 3) { const nx = C.arenaTourneyNext(st); if (!nx) return null; ctx = { team: nx.team }; return C.sceneScript(st, 'sandring_final'); }
      if (e.arena.bout === 3 && !C.arenaBoutWon(st, encId)) return C.sceneScript(st, 'sandring_walk_' + e.arena.ring);
      return null;
    };
    // after the result is applied: the champion's handover after the first win of a rank match, or the crowning after a Tourney title
    C.arenaAfterScene = (st, encId, r, res, wasRep) => {
      const e = C.ENCOUNTERS[encId]; if (!e || !e.arena || !res || !res.won) return null;
      const got = id => (r && r.uniques || []).includes(id);
      if (e.arena.bout === 3 && !wasRep) return C.sceneScript(st, 'sandring_won_' + e.arena.ring);
      if (r && r.tourney && r.tourney.champion) { ctx = { first: got('laurel_of_the_sandring') || (C.arenaState(st).titles || 0) === 1, ledger: got('ledger_of_bouts') }; return C.sceneScript(st, 'sandring_crown'); }
      return null;
    };
    C._arenaSceneCtx = c => { ctx = Object.assign({ team: null, first: false, ledger: false }, c); };   // for tests
    return true;
  }
  if (!go() && typeof setTimeout === 'function') { let n = 0; (function wait() { if (go()) return; if (++n < 400) setTimeout(wait, 25); })(); }
})();
