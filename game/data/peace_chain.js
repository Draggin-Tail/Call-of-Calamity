/* The peace chain (design/peace_chain.md; build plan phases 2 and 3): the engine, and the Lords' and Syndicate's seats.
   Mother Agathe starts it (rank 3 anywhere, or Trusted by the Hearthwatch). Each seat is three steps and a price; a seat that
   agrees its price swears the peace. When both sides of a war have sworn it ends, each keeping what it holds, and sworn
   factions start no new war with each other. The chain closes when the Moot is called, a realm is made or the war is past stopping.
   The Synod's, Hearthwatch's and Banner's seats are in peace_seats.js; clashing prices, the spoiler and the bell in peace_road.js.
   State: st.world.peace = { since, hwMember, seats: { <seat>: { regard, sworn, how, conduct, promise: [claims], dropped: [claims] } },
   clash, spoil, ended, fought, broken }; the steps are flags (pc_*).
   Hooks used: C.relHold (relations.js, also war_end.js), C.relMakePeace, C.assaultOk, C.canvassOptions, C.leadList. */
(function () {
  function go() {
    const C = window.GAME_CAMPAIGN, S = window.GAME_SAVE;
    if (!C || !S || !C.STORY_WORLD || !C.MOVES || !C.LEADS || !C.REL || !C.relMakePeace || !C.ATTACK || !C.assaultOk || !C.WAR_END || !C.canvassOptions || !C.SPEAKERS || C.PEACE) return false;
    const P = C.PEACE = {
      rank: 3, leverageCost: 40,
      // price: what the seat asks for when it swears. also: what it stands for without asking (it can still clash).
      seats: {
        lords: { faction: 'crown', name: 'The Lords', speaker: 'voss', at: 'crown_keep', leverage: 'lev_voss', price: ['guard'], also: ['justice'], places: ['crown_keep', 'kingsway_cross', 'heralds_cross'] },
        syndicate: { faction: 'syndicate', name: 'The Syndicate', speaker: 'crane', at: 'grain_exchange', leverage: 'lev_crane', price: ['debts'], also: [], places: ['grain_exchange', 'low_docks', 'stonebridge'] },
        synod: { faction: 'synod', name: 'The Synod', speaker: 'ilvane', at: 'voldun', leverage: 'lev_ilvane', price: ['law'], also: [], places: ['voldun', 'pilgrims_stair', 'vent_hollow'] },
        hearthwatch: { faction: 'hearthwatch', name: 'The Hearthwatch', speaker: 'agathe', at: 'whitestone_abbey', leverage: 'lev_agathe', price: ['nosteel', 'forgive', 'sanctuary'], also: [], places: ['whitestone_abbey', 'marchwardens_post', 'sunwheel_chapel', 'millstream'] },
        banner: { faction: 'broken_banner', name: 'The Broken Banner', speaker: 'old_standard', at: 'outlaws_rest', leverage: 'lev_old_standard', price: ['pardon'], also: [], optional: true, places: ['outlaws_rest', 'greywatch_post'] }
      },
      claims: { guard: 'the lords\' own armed guard in the hall', nosteel: 'no steel in the hall', debts: 'every debt left standing', forgive: 'the poorest debts forgiven',
        law: 'Synod law over every hedge-mage', sanctuary: 'a hedge-mage safe under the lamp', pardon: 'a pardon for every rider', justice: 'riders made to answer for what they did' },
      // two seats whose claims cannot both be promised
      clashes: {
        debts: { syndicate: 'debts', hearthwatch: 'forgive' }, steel: { lords: 'guard', hearthwatch: 'nosteel' },
        law: { synod: 'law', hearthwatch: 'sanctuary' }, pardon: { banner: 'pardon', lords: 'justice' }
      },
      wellRegarded: 2, illRegarded: -2
    };
    const fl = st => st.world.flags, day = st => Math.max(1, st.world.day), lvl = st => S.leaderLevel(st);
    const sworn = st => (S.sworn ? S.sworn(st) : null);
    const rankOf = (st, f) => { const r = S.getRank(st, f); return r ? r.rank : 0; };
    const trusted = st => !!S.goodwillTier && S.goodwillTier(st).id === 'trusted';
    const gw = (st, d, why) => { if (S.changeGoodwill && d) S.changeGoodwill(st, d, why); };
    const stand = (st, f, d, why) => S.changeStanding(st, f, d, { reason: why, ripple: false });
    const cost = (st, base) => Math.round(base * (C.costMult ? C.costMult(st) : 1) / 5) * 5;
    const seatOf = f => Object.keys(P.seats).find(k => P.seats[k].faction === f) || null;
    const state = st => st.world.peace || null;
    const rec = (st, k) => { const p = state(st); return p.seats[k] || (p.seats[k] = { regard: 0, sworn: null }); };

    // ---- the engine ----
    C.peaceClosed = function (st) {
      const w = st.world;
      if (w.realm || w.union || w.unionPending) return 'The realm already has a ruler.';
      if (w.warEnd) return 'The war is past stopping.';
      if (C.moot(st).called !== null) return 'The Moot has been called.';
      if (C.hearthFallen && C.hearthFallen(st)) return 'The Hearthwatch is gone.';
      return null;
    };
    C.peaceEligible = st => !C.peaceClosed(st) && (trusted(st) || C.REL.factions.some(f => rankOf(st, f) >= P.rank));
    C.peaceOpen = st => !!state(st) && !C.peaceClosed(st);
    C.peaceState = st => state(st);
    // the seats the chain still counts (a fallen faction has no seat)
    C.peaceSeats = st => Object.keys(P.seats).filter(k => !C.fallen(st, P.seats[k].faction));
    C.peaceSworn = (st, k) => !!(state(st) && state(st).seats[k] && state(st).seats[k].sworn);
    C.peaceRegard = (st, k) => (state(st) && state(st).seats[k] ? state(st).seats[k].regard : 0);
    const needs = (st, k) => C.peaceOpen(st) && !C.fallen(st, P.seats[k].faction) && !C.peaceSworn(st, k);
    // a hostile faction will not see you without the Hearthwatch's safe-conduct
    const hostile = (st, k) => k !== 'hearthwatch' && S.standingTier(st, P.seats[k].faction).id === 'hostile' && sworn(st) !== P.seats[k].faction;
    const received = (st, k) => !hostile(st, k) || !!rec(st, k).conduct;
    // your own people: no chain to earn their trust, only their price. The Hearthwatch have no ranks: one who is Trusted and serves nobody is theirs.
    const own = (st, k) => sworn(st) === P.seats[k].faction || (k === 'hearthwatch' && !sworn(st) && !!(state(st) && state(st).hwMember));
    // a seat's step: 0 to 2 are its chain, 3 is the price
    const STEP = {
      lords: f => !f.pc_l1 ? 0 : !f.pc_l2 ? 1 : !f.pc_l3 ? 2 : 3,
      syndicate: f => !f.pc_s1 ? 0 : !f.pc_s2 ? 1 : !f.pc_s3_won ? 2 : 3,
      synod: f => !f.pc_y1 ? 0 : !f.pc_y2 ? 1 : !f.pc_y3 ? 2 : 3,
      hearthwatch: f => !f.pc_h1 ? 0 : !(f.pc_h2c && f.pc_h2s) ? 1 : !f.pc_h3 ? 2 : 3,
      banner: f => !f.pc_b1 ? 0 : !f.pc_b2 ? 1 : !f.pc_b3 ? 2 : 3
    };
    C.peaceStep = function (st, k) { if (!state(st)) return 0; return own(st, k) ? 3 : STEP[k](fl(st)); };
    // the clash waiting to be settled before seat k can name its price: the other side has sworn and been promised the opposite
    C.peaceClash = function (st, k) {
      const p = state(st); if (!p) return null;
      for (const [id, c] of Object.entries(P.clashes)) {
        if (!c[k] || (p.clash && p.clash[id] && p.clash[id].how)) continue;
        const j = Object.keys(c).find(x => x !== k), r = p.seats[j];
        if (C.peaceSworn(st, j) && !C.fallen(st, P.seats[j].faction) && (r.promise || []).includes(c[j]) && !((p.seats[k] || {}).dropped || []).includes(c[k])) return id;
      }
      return null;
    };
    C.peaceAsks = (st, k) => P.seats[k].price.filter(x => !((state(st) && state(st).seats[k] || {}).dropped || []).includes(x));
    const regard = (st, k, d) => { rec(st, k).regard += d; };
    C.peaceBegin = function (st) {
      if (state(st)) return { ok: false, reason: 'You have already begun' };
      if (!C.peaceEligible(st)) return { ok: false, reason: C.peaceClosed(st) || 'Nobody would listen to you yet' };
      st.world.peace = { since: day(st), hwMember: !sworn(st) && trusted(st), seats: {} };
      openLeads(st);
      return { ok: true };
    };
    const reveal = (st, id) => { if (C.discoverRoute) C.discoverRoute(st, st.world.location, id); else if (C.discover) C.discover(st, id); };
    function openLeads(st) {
      const w = st.world; w.leads = w.leads || {}; let added = 0;
      for (const k of Object.keys(P.seats)) { if (w.leads['peace_' + k]) continue; added++; w.leads['peace_' + k] = { day: day(st) }; P.seats[k].places.forEach(id => reveal(st, id)); }
      return added;
    }
    // a save from before every seat was playable
    { const rp0 = S.repair; S.repair = function () {
        const r = rp0.apply(this, arguments), st = r && r.state, p = st && st.world && st.world.peace; if (!p) return r;
        for (const k in p.seats) { const x = p.seats[k]; if (typeof x.promise === 'string') x.promise = [x.promise].concat((P.seats[k] || {}).also || []); }
        if (openLeads(st) && r.fixes) r.fixes.push('More seats can now be brought to the peace');
        return r; }; }
    // a war ends here and now: each side keeps what it holds, and the armies on the road are called home
    C.peaceEndWar = function (st, f, g) {
      if (!C.relAtWar(st, f, g)) return false; const key = [f, g].sort().join('|'), p = state(st);
      C.relMakePeace(st, f, g);
      if (S.getRelation(st, f, g) <= C.REL.peace) S.setRelation(st, f, g, C.REL.peace + 0.05, { both: true });
      const atk = C.attackState(st); atk.list = atk.list.filter(a => !(a.by === f && a.on === g || a.by === g && a.on === f));
      if (atk.talks) delete atk.talks[key];
      if (atk.grab && (atk.grab.by === f && atk.grab.on === g || atk.grab.by === g && atk.grab.on === f)) atk.grab = null;
      if (p) { p.ended = p.ended || []; if (!p.ended.includes(key)) p.ended.push(key); }
      return true;
    };
    // a seat swears: its wars with other sworn seats end, each side keeping what it holds, and the armies go home
    C.peaceSwear = function (st, k, how) {
      if (!needs(st, k)) return { ok: false, reason: 'There is nothing for them to swear' };
      const r = rec(st, k), f = P.seats[k].faction, ended = []; r.sworn = day(st); r.how = how || 'price';
      r.promise = r.how === 'price' ? C.peaceAsks(st, k).concat(P.seats[k].also) : [];
      for (const j of Object.keys(P.seats)) {
        if (j === k || !C.peaceSworn(st, j)) continue; const g = P.seats[j].faction, rs = C.relState(st), key = [f, g].sort().join('|');
        if (rs.pending && [rs.pending.faction, rs.pending.with].sort().join('|') === key && rs.pending.kind === 'war') rs.pending = null;
        if (!C.relAtWar(st, f, g)) continue;
        C.peaceEndWar(st, f, g); ended.push(g);
      }
      return { ok: true, seat: k, ended };
    };
    // the held peace lasts while the chain runs, and while the Moot it called is sitting
    const sitting = st => { const m = C.moot(st); return !!state(st) && m.by === 'peace' && m.called !== null && !m.result && !st.world.warEnd; };
    const heldPair = (st, a, b) => { if (!C.peaceOpen(st) && !sitting(st)) return false; const x = seatOf(a), y = seatOf(b); return !!x && !!y && C.peaceSworn(st, x) && C.peaceSworn(st, y); };
    C.peaceHeld = heldPair;
    // the held peace: two sworn factions are not allowed to slide into war (alliances still form and break as usual)
    { const h0 = C.relHold; C.relHold = function (st, a, b) {
        if (h0 && h0.apply(this, arguments)) return true;
        return heldPair(st, a, b) && !C.relAtWar(st, a, b) && C.relAllyOf(st, a) !== b && C.relValue(st, a, b) < C.REL.ally; }; }
    { const go0 = C.grabOptions; C.grabOptions = function (st) { return go0.apply(this, arguments).filter(o => !heldPair(st, 'syndicate', o.on)); }; }
    { const ok0 = C.assaultOk; C.assaultOk = function (st, id) { const r = ok0.apply(this, arguments);
        if (r.ok && !r.free && !r.war && heldPair(st, r.f, r.on)) return Object.assign(r, { ok: false, reason: 'You brought both sides to swear a peace. You cannot be the one to break it.' });
        return r; }; }
    // how you made the peace is remembered when you canvass
    { const co0 = C.canvassOptions; C.canvassOptions = function (st, seat) { const out = co0.apply(this, arguments); if (!state(st) || !P.seats[seat]) return out;
        const n = C.peaceRegard(st, seat), o = out.find(x => x.id === 'persuade'), was = st.world.moot && st.world.moot.canvass[seat];
        if (o && !was) { if (n >= P.wellRegarded) { o.ok = true; o.why = ''; } else if (n <= P.illRegarded) { o.ok = false; o.why = 'They remember how you made the peace.'; } }
        return out; }; }
    // the journal says where each seat stands
    const LEAD = {
      lords: ['Voss will hear you at Crown Keep.', 'Hold-outs are taking tolls near Kingsway Cross.', 'Bring the last lord through Herald\'s Cross.', 'Settle the Lords\' price with Voss at Crown Keep.'],
      syndicate: ['Crane will hear you at The Grain Exchange.', 'Something is wrong with the loading at Low Docks.', 'Take the grain train through Stonebridge.', 'Settle the Syndicate\'s price with Crane at The Grain Exchange.'],
      synod: ['The Archon will hear you at Vol\'Dun.', 'Follow whoever took the grimoire to Pilgrim\'s Stair.', 'Something was read aloud near Vent Hollow.', 'Settle the Synod\'s price with the Archon at Vol\'Dun.'],
      hearthwatch: ['Agathe has a list of names at Whitestone Abbey.', 'Prisoners are held at Marchwarden\'s Post and at Sunwheel Chapel.', 'Walk the freed prisoners home to Millstream.', 'Settle the Hearthwatch\'s price with Agathe at Whitestone Abbey.'],
      banner: ['Old Standard will talk at Outlaw\'s Rest. They need only come if they are at war.', 'Old Standard has an envoy to choose, at Outlaw\'s Rest.', 'Walk the envoy past Greywatch Post.', 'Settle the Banner\'s price with Old Standard at Outlaw\'s Rest.']
    };
    C.peaceLeadText = function (st, k) {
      if (hostile(st, k) && !rec(st, k).conduct) return 'They will not receive you. Ask Mother Agathe at Whitestone Abbey for a safe-conduct.';
      const n = C.peaceStep(st, k);
      if (n === 3 && C.peaceClash(st, k)) { const t = C.peaceThird && C.peaceThird(st, C.peaceClash(st, k));
        return t ? 'A third way is open: ' + t : 'Two promises clash. Settle it with ' + C.SPEAKERS[P.seats[k].speaker].short + ' at ' + C.NODES[P.seats[k].at].name + '.'; }
      return LEAD[k][n];
    };
    for (const k of Object.keys(P.seats)) C.LEADS['peace_' + k] = { name: 'The peace: ' + P.seats[k].name, who: 'Mother Agathe', text: LEAD[k][0], done: st => C.peaceSworn(st, k) || !C.peaceOpen(st) || C.fallen(st, P.seats[k].faction) };
    { const ll0 = C.leadList; C.leadList = function (st) { return ll0.apply(this, arguments).map(l => {
        const k = l.id.startsWith('peace_') && l.id.slice(6); if (!k || !P.seats[k] || l.done) return l;
        return Object.assign(l, { text: C.peaceLeadText(st, k) }); }); }; }
    // a safe-conduct also gets you past that faction's checkpoints while you are about the peace
    { const tv0 = C.travel; C.travel = function (st) { if (C.peaceOpen(st)) for (const k of Object.keys(P.seats)) if (needs(st, k) && rec(st, k).conduct) (st.world.pass = st.world.pass || {})[P.seats[k].faction] = st.world.day; return tv0.apply(this, arguments); }; }

    // ---- fights ----
    const FIGHTS = {
      toll: { name: 'The toll on the road', enemies: [{ primary: 'warrior', name: 'Unpaid Sergeant' }, { primary: 'archer', name: 'Unpaid Bowman' }, { primary: 'squire', name: 'Unpaid Pikeman' }], text: 'The sergeant has not been paid since spring. He says so once, and then he levels his spear.' },
      ambush: { name: 'Ambush at Herald\'s Cross', enemies: [{ primary: 'assassin', name: 'Hired Knife' }, { primary: 'archer', name: 'Hedge Archer' }, { primary: 'warrior', name: 'Ambush Captain' }], text: 'The first arrow takes the lord\'s hat. Harte is already shouting at you to close the road.' },
      factor: { name: 'The spoilers on the quay', enemies: [{ primary: 'rogue', name: 'Quay Cutter' }, { primary: 'marksman', name: 'Warehouse Gun' }, { primary: 'warrior', name: 'Hired Docker' }], text: 'The factor\'s men have buckets of foul water and very good swords.' },
      train: { name: 'The last front line', enemies: [{ primary: 'warrior', name: 'Deserter Captain' }, { primary: 'scout', name: 'Deserter Outrider' }, { primary: 'archer', name: 'Deserter Bowman' }], text: 'Deserters from both armies, thin as rakes, and the wagons smell of bread.' }
    };
    function fight(st, key, more) {
      const F = Object.assign({}, FIGHTS[key], more || {}), at = st.world.location, region = C.NODES[at].region, lv = lvl(st), hard = F.hard || 0;
      const enc = { name: F.name, map: C.mapFor(st, region, at), rec: lv + 1 + hard, enemyFaction: F.faction || 'outlaws', enemies: F.enemies.map(e => Object.assign({}, e)), objective: F.objective || null, once: false, wander: true, peace: key, reward: { xp: (90 + 16 * lv) * (hard ? 1.4 : 1) | 0, gold: 20 + 6 * lv } };
      st.world.wander = { kind: 'fight', region, from: at, to: at, day: day(st), enc, text: F.text }; C.ENCOUNTERS.wander = enc; return { fight: key };
    }
    const WON = {
      toll: st => { fl(st).pc_l2 = 'broke'; regard(st, 'lords', -1); C.deed(st, 'crown', 'dark', 1, { public: true }); },
      ambush: st => { fl(st).pc_l3_won = day(st); },
      factor: st => { fl(st).pc_s2 = 'exposed'; regard(st, 'syndicate', 1); C.deed(st, 'syndicate', 'light', 1, { public: true }); },
      train: st => { fl(st).pc_s3_won = day(st); }
    };
    const LOST = {};
    { const ae0 = C.applyEncounterResult; C.applyEncounterResult = function (st, encId) { const E = C.ENCOUNTERS[encId], res = arguments[3], out = ae0.apply(this, arguments);
        if (E && E.peace && res && state(st)) { const h = (res.won ? WON : LOST)[E.peace]; if (h) h(st); } return out; }; }

    // ---- the scenes ----
    if (C.SPEAKERS && !C.SPEAKERS.dov) C.SPEAKERS.dov = { full: 'Dov Quill', short: 'Dov', title: 'Dov Quill' };
    const S_ = (who, text) => ({ who, text });
    const talk = lines => C.lineStrings ? C.lineStrings(lines, true).join(' ') : lines.map(l => l.text || l).join(' ');
    const said = (lines, more) => Object.assign({ lines, text: talk(lines) }, more || {});
    const B = (id, label, hint, go, cond) => ({ id, label, hint, go, if: cond });
    const later = text => B('later', 'Not yet', 'It will wait for you.', () => said([text], { repeat: true }));
    const beat = (id, who, at, trip, setup, lines, options) => ({ id, who, at, trip, setup, lines, options });
    const atStep = (k, n) => st => needs(st, k) && received(st, k) && !own(st, k) && C.peaceStep(st, k) === n;
    const fighting = (st, key, lines, more) => Object.assign(said(lines), fight(st, key, more), { repeat: true });
    const SWORN = { lords: 'Then the Lords will keep it. Put my name to it before I think again.', syndicate: 'Sworn, and witnessed. I do so enjoy a contract everybody signs.',
      synod: 'It is sworn. I think the weather may hold, after all.', hearthwatch: 'Sworn. Close the door on your way out. The heat.', banner: 'I swear it. First time I\'ve sworn anything to anybody with a roof.' };
    const swear = (st, k, how) => { const r = C.peaceSwear(st, k, how); if (!r.ok) return said([r.reason]);
      const lines = [S_(P.seats[k].speaker, SWORN[k])];
      if (r.ended.length) lines.push('Riders leave within the hour. The war is over, and each side keeps what it holds.');
      return said(lines); };
    const useLeverage = k => B('leverage', 'Use what you know. No price.', 'They swear without it, and think far less of you.', st => {
      const l = st.world.leverage[P.seats[k].leverage]; l.spent = 'peace'; stand(st, P.seats[k].faction, -P.leverageCost, 'forced to swear'); regard(st, k, -2); return swear(st, k, 'leverage'); },
      st => C.leverageHeld(st, P.seats[k].leverage));
    const price = (k, setup, ask, agree, hint, view) => Object.assign(beat('peace_' + k + '_price', P.seats[k].speaker, P.seats[k].at,
      st => needs(st, k) && received(st, k) && C.peaceStep(st, k) === 3 && !C.peaceClash(st, k), setup, ask, [
        B('agree', agree, hint, st => swear(st, k, 'price')), useLeverage(k), later('The paper stays unsigned.')]), view ? { view } : {});
    const add = list => list.forEach(m => { if (!C.MOVES.some(x => x.id === m.id)) { C.MOVES.push(m); P.moves.push(m); } });
    P.moves = [];
    // what the other peace files build with
    P.kit = { S_, said, B, later, beat, atStep, needs, received, own, rec, regard, state, fight, fighting, swear, useLeverage, price, add, reveal, hostile, FIGHTS, WON, LOST, gw, stand, cost, fl, day, lvl, sworn, trusted };

    const MOVES = [
      beat('peace_start', 'agathe', 'whitestone_abbey', st => !state(st) && C.peaceEligible(st),
        'Mother Agathe is copying names into a long book. There are a great many of them, and the ink on the last page is wet.',
        [S_('agathe', 'Dead since the thaw. I have stopped using the small hand.'),
          S_('agathe', 'The throne is empty and they are filling it with these. Somebody has to get them into one room without their swords. They will not come for me. They might for you.')],
        [B('begin', '"Tell me who."', 'Every seat will want something from you. Their wants do not agree.', st => { const r = C.peaceBegin(st); return said(r.ok ? [S_('agathe', 'Voss. Crane. The Archon. Me. The Banner too, if they are fighting. Any order. Be patient with all of them. I never managed it.')] : [r.reason]); }),
          later('"The names will keep coming," she says, and dips the pen.')]),
      beat('peace_conduct', 'agathe', 'whitestone_abbey', st => C.peaceOpen(st) && Object.keys(P.seats).some(k => needs(st, k) && !received(st, k)),
        'Agathe has heard who will not open their doors to you.',
        [S_('agathe', 'You have made enemies. Of course you have. Take the lamp seal. They will not like it, but they will let you in.')],
        [B('take', 'Take the safe-conduct', 'The ones who are hostile to you will receive you for this.', st => { Object.keys(P.seats).forEach(k => { if (needs(st, k) && hostile(st, k)) rec(st, k).conduct = day(st); }); gw(st, -5, 'lent her seal'); return said(['She presses the seal into your palm and goes back to her book.']); }),
          later('The seal stays on its hook.')]),

      // ----- the Lords: the Marshal's Road -----
      beat('peace_lords_1', 'voss', 'crown_keep', atStep('lords', 0),
        'Voss walks you along a row of carved chairs in the long hall and stops at three with dust on the arms.',
        [S_('voss', 'Three lords will not travel. They say the roads are full of armed men, and I cannot call that a lie.'),
          S_('harte', 'Road\'s the Crown\'s. Or it should be.')],
        [B('shame', 'Shame them in front of the court', 'Quick. The lords will not forget who did it.', st => { fl(st).pc_l1 = 'shame'; regard(st, 'lords', -1); C.deed(st, 'crown', 'dark', 1, { public: true });
            return said(['By evening all three have sent word that they are coming. None of them spells your name kindly.']); }),
          B('escort', 'Promise them an escort', 'Slower to give, and yours to keep. The lords will think well of it.', st => { fl(st).pc_l1 = 'escort'; regard(st, 'lords', 1); C.deed(st, 'crown', 'light', 1, { public: true });
            return said([S_('voss', 'You will be as good as that, I hope. I have promised escorts. I know what they cost.')]); }),
          later('The chairs go on gathering dust.')]),
      beat('peace_lords_2', 'harte', 'kingsway_cross', atStep('lords', 1),
        'A cart across the road at Kingsway Cross, and men in Crown colours with the badges unpicked.',
        [S_('harte', 'I trained two of those. Unpaid since spring, so they\'re paying themselves.'),
          S_('harte', 'No lord rides past that. Your call.')],
        [B('pay', 'Pay what they are owed', 'It comes out of your own purse. They go home.', st => { fl(st).pc_l2 = 'paid'; st.inventory.gold -= cost(st, 150); regard(st, 'lords', 1); C.deed(st, 'crown', 'light', 1);
            return said(['The sergeant counts it twice, then helps you move the cart.']); }, st => st.inventory.gold >= cost(st, 150)),
          B('press', 'Order them back into service', 'Costs nothing today. They still have not been paid.', st => { fl(st).pc_l2 = 'pressed'; C.deed(st, 'crown', 'gray', 1);
            return said([S_('harte', 'They\'ll march. Don\'t ask them to smile.')]); }),
          B('break', 'Break the blockade', 'A fight. The road opens, and the lords hear how.', st => { return fighting(st, 'toll', ['Harte draws, slowly, and does not look at you.']); }),
          later('The cart stays where it is.')]),
      beat('peace_lords_3', 'harte', 'heralds_cross', st => atStep('lords', 2)(st) && !fl(st).pc_l3_won,
        'The last lord waits at Herald\'s Cross with two chests and a bad cough. The hedges along his road are very quiet.',
        [S_('harte', 'Somebody wants that chair left empty. Get him through alive.')],
        [B('ride', 'Ride out with him', 'A fight on the road.', st => fighting(st, 'ambush', ['You put the old man in the middle of your people and start walking.'])),
          later('The lord orders more soup.')]),
      beat('peace_lords_3b', 'harte', 'heralds_cross', st => atStep('lords', 2)(st) && !!fl(st).pc_l3_won,
        'Four of the ambushers are alive, tied to the milestone. The lord wants to see something done.',
        [S_('harte', 'Law says trial. Road says rope. I know which one I teach.')],
        [B('trial', 'Take them in for trial', 'Slow and lawful. One of them may name who paid.', st => { fl(st).pc_l3 = 'trial'; regard(st, 'lords', 1); C.deed(st, 'crown', 'light', 2, { public: true });
            return said([S_('harte', 'Good. On their feet.')]); }),
          B('hang', 'Hang them by the road', 'The road will be quiet for a long while. People will remember why.', st => { fl(st).pc_l3 = 'hang'; regard(st, 'lords', -1); C.deed(st, 'crown', 'dark', 2, { public: true });
            return said(['It is done before noon. The lord does not cough once while he watches.']); })]),
      price('lords', 'Voss has the paper ready on the table, and one more line he has not read out.',
        [S_('voss', 'One thing. The lords sit with their own guard in the hall. Steel at their backs, or they do not sit.')],
        'Agree: the lords bring their guard', 'Armed men will stand in the hall. The Lords swear the peace.'),

      // ----- the Syndicate: Safe Cargo -----
      beat('peace_syndicate_1', 'crane', 'grain_exchange', atStep('syndicate', 0),
        'Crane receives you above the trading floor. A clerk sets down a ledger as thick as a loaf and opens it near the end.',
        [S_('crane', 'Wagons burned. Debtors dead. You see why I might doubt a peace: I have bought several.'),
          S_('dov', 'I keep the list. Item: wagons. Item: debtors. It\'s a lovely long list, and I do hate to close it.')],
        [B('gain', 'Show her what peace would earn', 'An honest argument. She will respect it.', st => { fl(st).pc_s1 = 'gain'; regard(st, 'syndicate', 1);
            return said([S_('crane', 'You have done your sums. How refreshing. Show me one cargo arriving whole.')]); }),
          B('know', 'Remind her what you have heard', 'It moves her quickly. The Syndicate will hold it against you.', st => { fl(st).pc_s1 = 'know'; regard(st, 'syndicate', -1); stand(st, 'syndicate', -20, 'leaned on the Factor'); C.deed(st, 'syndicate', 'dark', 1);
            return said([S_('crane', 'How very direct. One cargo, then. Delivered whole.')]); }),
          later('The ledger is closed again.')]),
      beat('peace_syndicate_2', 'dov', 'low_docks', atStep('syndicate', 1),
        'At Low Docks the grain sacks are stacked for loading. Half of them are wet from the inside.',
        [S_('dov', 'Somebody likes bread expensive. I have a name on my list. A factor\'s name. Oh, dear.'),
          S_('dov', 'He also has a purse, and he\'d love to share it. I can enter it either way.')],
        [B('expose', 'Expose the factor', 'His men will not let you walk off with the proof. Crane likes a clean house.', st => { return fighting(st, 'factor', ['You say the name out loud, on a crowded quay.']); }),
          B('cut', 'Take his purse and replace the grain', 'You are paid, the sacks are dry by morning, and he is still here.', st => { fl(st).pc_s2 = 'cut'; st.inventory.gold += cost(st, 100); C.deed(st, 'syndicate', 'gray', 2);
            return said([S_('dov', 'Nothing to write down. I\'ll write it down later.')]); }),
          later('The wet sacks go on steaming.')]),
      beat('peace_syndicate_3', 'dov', 'stonebridge', st => atStep('syndicate', 2)(st) && !fl(st).pc_s3,
        'The grain train reaches Stonebridge. The village has come out and sat down in the road. Beyond them lies the last of the fighting.',
        [S_('dov', 'Item: one village, hungry. Item: one tally, and the Factor counts sacks. Which would you like me to upset?')],
        [B('feed', 'Feed the village from the cargo', 'The village eats. The delivery arrives short.', st => { fl(st).pc_s3 = 'fed'; regard(st, 'syndicate', -1); gw(st, 5, 'fed Stonebridge'); C.deed(st, 'syndicate', 'light', 2, { public: true });
            return fighting(st, 'train', ['The road clears. The smell has carried, and not only to the village.']); }),
          B('force', 'Force the wagons through', 'The cargo arrives whole. Stonebridge will not forget your face.', st => { fl(st).pc_s3 = 'forced'; regard(st, 'syndicate', 1); gw(st, -5, 'drove through Stonebridge'); C.deed(st, 'syndicate', 'dark', 2, { public: true });
            return fighting(st, 'train', ['The wagons do not slow. Someone throws a clay pot, and then there is shouting ahead.']); }),
          later('The drivers unhitch and wait.')]),
      beat('peace_syndicate_3b', 'dov', 'stonebridge', st => atStep('syndicate', 2)(st) && !!fl(st).pc_s3 && !fl(st).pc_s3_won,
        'The wagons are still drawn up past Stonebridge, and the deserters are still across the road.',
        [S_('dov', 'Second try? I haven\'t written off the first.')],
        [B('again', 'Break through', 'A fight.', st => fighting(st, 'train', ['You close up the wagons and go again.'])), later('Dov starts a fresh page.')]),
      price('syndicate', 'Crane has the paper ready, weighted flat with a gold coin at each corner.',
        [S_('crane', 'A trifle. Whoever ends up in that chair, the debts stand. Every one. Promise me, and I will keep your peace.')],
        'Agree: the debts stand', 'Nobody\'s debts are forgiven by the next ruler. The Syndicate swears the peace.')
    ];
    add(MOVES);

    C.validatePeace = function () {
      const p = [];
      for (const k of Object.keys(P.seats)) { const s = P.seats[k]; s.places.forEach(id => { if (!C.NODES[id]) p.push('peace: no place ' + id); }); if (!C.REL.factions.includes(s.faction)) p.push('peace: unknown faction ' + s.faction); if (!C.LEVERAGE[s.leverage]) p.push('peace: unknown leverage ' + s.leverage); }
      P.moves.forEach(m => { if (!C.NODES[m.at]) p.push('peace: scene ' + m.id + ' has no place'); m.options.forEach(o => { if (!o.hint) p.push('peace: ' + m.id + '.' + o.id + ' has no stakes line'); }); });
      return p;
    };
    return true;
  }
  if (!go()) { const t = setInterval(() => { if (go()) clearInterval(t); }, 20); }
})();
