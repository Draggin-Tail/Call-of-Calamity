/* Faction life, Phase B part 1: summons and favors (design/faction_life.md, section 3). Needs faction_life.js (C.LIFE), relations.js
   (C.relTick, C.relNews, C.relAtWar), unification.js (C.union), attacks.js (C.attackOn) and gamestate.js (S.sworn, S.getRank, S.changeStanding).
   - Summons: once you have served a faction for a while, its mentor sends for you ("be at the hall by such a day"). It arrives as war news
     (so a journey stops to read it), is repeated in the news log a week and two days before, and never asks the impossible: the time given is
     twice the walk from where you stand plus ten days, and never under three weeks. A siege of the hall, or you leaving the faction, drops it
     with no penalty. Report to the mentor at the hall in time and they say a few words and your standing rises a little. Miss it and you get
     a cool word at the hall and lose a little standing. At most one open summons, then a quiet spell of 25 days.
   - Favors: at the hall, a member of your faction may ask you to look in at one of its places. Optional, no deadline that matters (40 days,
     then someone else sees to it), no penalty. Doing it earns a favor owed, said in words. Spending favors is part 2 (not built).
   - Not for the Hearthwatch (it has no rank). The realm uses the union flavour's people.
   State: st.world.asks { f, since, quiet, summons, cool, offer, favor, fresh, owed: { f: n } }, made on first use. */
(function () {
  function go() {
    const C = window.GAME_CAMPAIGN, S = window.GAME_SAVE, D = window.GAME_DATA;
    if (!C || !S || !D || !C.LIFE || !C.relTick || !C.relNews || !C.lore || !C.ownerOf || !C.union || !C.attackOn || !S.sworn || !S.getRank || !S.changeStanding || !S.repair || !C.NODES) return false;
    if (C.ASKS) return true;
    const ASK = { summonsDays: { min: 21, slack: 10, mult: 2 }, quiet: 25, firstAfter: 12, chance: 7, favorExp: 40, favorQuiet: 10, offerHold: 10, standGain: 3, standMiss: -5 };
    const hsh = s => { let x = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return x >>> 0; };
    const day = st => Math.max(1, st.world.day | 0);

    // ---- words ({M} the mentor, {H} the hall, {D} the day, {P} the place, {A} who asks) ----
    const SUM = {
      crown: { war: `{M} has sent for you. The war table is short of faces it trusts, and the Crown would have you at {H} by day {D}. Come when you can; there is time.`, quiet: `{M} has sent a rider: the Crown would have a word with you at {H} by day {D}. Nothing is wrong. The road is long, so the time is generous.` },
      syndicate: { war: `A clerk has delivered a sealed note from {M}. The Syndicate wants you at {H} by day {D}, while the war makes its books interesting. Take your time on the road.`, quiet: `{M} has left word: the Syndicate would like an account of you at {H} by day {D}. A friendly account. There is room in the schedule.` },
      synod: { war: `A brother from the chantry brings word: {M} asks that you come to {H} by day {D}. The war has made every pair of steady hands precious. The date allows for the road.`, quiet: `{M} asks that you come to {H} by day {D}, for counsel and a cup. The date allows for a slow road and a tired horse.` },
      broken_banner: { war: `A rider with mud to his knees brings word: {M} wants you at {H} by day {D}. The Banner is at war and wants every blade it can name. You have time to arrive in one piece.`, quiet: `{M} has sent a rider to find you: come to {H} by day {D}. It is only talk, and a meal. Nobody is counting the hours.` },
      realm: { war: `The realm has sent for you. {M} asks that you attend {H} by day {D}, in a time when the throne needs steady friends. The date leaves room for the road.`, quiet: `{M} asks that you attend {H} by day {D}. The realm would hear what you have seen. There is time to come at a walk.` } };
    const REP = {
      crown: { war: `"Good. You came. The lords want soldiers and the road wants peace, and I have one captain and a bad temper. The Crown notes that you are not hiding from it."`, quiet: `"There you are. The Crown is quiet and that is when it is most dangerous to forget its friends. I only wanted to see your face and know that you still keep the road."` },
      syndicate: { war: `"On time, and with your boots still on. Wars are wonderful for the books, and terrible for the people who read them. The Syndicate wished to know whose side your boots are on."`, quiet: `"You came. Good. A debt is a kind of friendship, and friendships go stale if not visited. Consider yourself visited, and our account in good order."` },
      synod: { war: `"Peace be with you. I wished to see that you were well, and that the war has not made a hard thing of you. We need steady people, and fewer than we would like."`, quiet: `"Welcome. I wished only to see that you had not forgotten how to sit still. The quiet is a time to ask what we are keeping, and for whom."` },
      broken_banner: { war: `"There you are. We\'ve got the fire, the soup, and not much bloody else. I wanted you where I could see you. In a war, that\'s the nearest thing we\'ve got to a blessing."`, quiet: `"Sit. Eat. Nobody\'s dying today, which is rare enough to drink to. Just wanted to see you\'re still the same one we met on the road."` },
      realm: { war: `"You came. The realm remembers who comes when called. We have a great deal still to do, and more people than we deserve who would rather watch us fail."`, quiet: `"Welcome. A realm is made of people who answer when called, and fewer do than the proclamations say. I wished to thank you for being one."` } };
    const COOL = {
      crown: `"You did not come when the Crown sent for you. I am not angry. I am only putting it in the book, where it will sit very quietly until someone reads it."`,
      syndicate: `"We sent for you and you did not come. It is a small entry. The Syndicate keeps small entries, and it never forgets where they are."`,
      synod: `"We sent word and heard nothing. I do not think the worse of you; I only wish you had told us you could not come. We worry about people who go quiet."`,
      broken_banner: `"We sent for you. You never came. The lads noticed, and I told \'em you had your reasons. Have a better one next time, eh?"`,
      realm: `"The realm called and you did not answer. It is a small thing and the court will make of it what courts do."` };
    const FAV = {
      crown: [{ ask: `"Would you look in at {P} for me? A rider said the post is short of bread and nobody will say so. If it is true, I want to hear it from someone I trust."`, done: `You look in at {P} and find the post thin but standing. You will have something to tell {A}.` },
        { ask: `"There is a notice nailed up at {P} that I did not put there. Go and read it for me. Tell me whose seal is on it."`, done: `You read the notice at {P} and note the seal. {A} will want to know.` },
        { ask: `"A herald went to {P} three weeks ago and has not sent back. I would sooner not send a second until I know why. Would you go and ask?"`, done: `You ask after the herald at {P}. It is a longer tale than a word, but you have it now for {A}.` }],
      syndicate: [{ ask: `"A man at {P} owes the Syndicate for a cart he says was stolen. I would like to know whether there ever was a cart. Only look."`, done: `You look into the matter of the cart at {P}. There is a story to carry back to {A}.` },
        { ask: `"There is a shop at {P} whose books are too neat. Go and have a cup in it. Tell me whether the owner is afraid."`, done: `You have your cup at {P} and watch the owner's hands. {A} will find that useful.` },
        { ask: `"Take a note to {P}. You need not read it. You need only watch who reads it, and how fast."`, done: `You deliver the note at {P} and watch it read. {A} will want your account of the reader.` }],
      synod: [{ ask: `"A novice who came from {P} writes that all is well, in a hand that says otherwise. Would you look in on them? Gently."`, done: `You look in at {P}. The novice is thin and cheerful, and you have something for {A}.` },
        { ask: `"The bell at {P} has been ringing at the wrong hour. Nobody will say why. Would you go and listen?"`, done: `You listen at {P} and find why the bell rings when it should not. {A} will want to hear it.` },
        { ask: `"There is a ward-stone at {P} the sisters worry about. Go and put your hand on it. Tell me whether it is warm."`, done: `You lay a hand on the ward-stone at {P}. You can tell {A} what you felt.` }],
      broken_banner: [{ ask: `"The lads who went to {P} are overdue. Drinking, most like. Most like. Go and see, will you?"`, done: `You find the lads at {P}. They are drinking, as it happens, and you have something to tell {A}.` },
        { ask: `"Word is {P} has a spare cart and a farmer who owes us. Go ask him how his harvest was. Only ask, mind."`, done: `You ask after the harvest at {P}. The farmer has an answer, and you have it for {A}.` },
        { ask: `"There\'s a widow at {P} gave the Banner a roof once. Take her this, and see she\'s warm."`, done: `You see the widow at {P} warm and fed. {A} will be glad to hear it.` }],
      realm: [{ ask: `"A steward at {P} writes that all is in order. In my experience that is when it is not. Would you look in?"`, done: `You look in at {P} and find it nearly in order. You have a good deal to tell {A}.` },
        { ask: `"There is a notice at {P} that no clerk will own. Go and read it, and tell me whose hand it is in."`, done: `You read the notice at {P}. {A} will want to know whose hand it is in.` },
        { ask: `"The people at {P} were told the realm had come to help. Would you go and see whether anyone came?"`, done: `You see how the realm's help has reached {P}. {A} will want your word on it.` }] };

    // ---- helpers ----
    const store = st => { const w = st.world; if (!w.asks || typeof w.asks !== 'object' || Array.isArray(w.asks)) w.asks = {}; const a = w.asks; if (!a.owed || typeof a.owed !== 'object' || Array.isArray(a.owed)) a.owed = {}; return a; };
    const swornF = st => { const f = S.sworn(st); return f && S.RANK.factions.includes(f) ? f : null; };
    const hallOf = (st, f) => Object.keys(C.NODES).find(id => C.NODES[id].capital === f && C.ownerOf(st, id) === f) || null;
    const flav = st => { const u = C.union(st); return u && u.flavour && C.LIFE.P[u.flavour] ? u.flavour : 'crown'; };
    const people = (st, f) => { const P = C.LIFE.P[f === 'realm' ? flav(st) : f]; return P; };
    const mentorName = (st, f) => { const P = people(st, f), m = P.mentor, r = S.getRank(st, f).rank || 0; return m.swap && r >= 4 && f !== 'realm' ? m.swap.name : m.name; };
    const askerName = (st, f) => people(st, f).common.name;
    const fill = (t, o) => t.replace(/\{(\w)\}/g, (m, k) => (o[k] != null ? o[k] : m));
    function walk(st, from, to) { // days by discovered roads, or null
      if (from === to) return 0; const best = { [from]: 0 }, q = [from];
      while (q.length) { q.sort((a, b) => best[a] - best[b]); const x = q.shift(); if (x === to) return best[x];
        Object.keys(C.NODES[x].links).forEach(y => { if (!C.isDiscovered(st, y) && y !== to) return; const c = C.travelCost(x, y), d = best[x] + (c == null ? 99 : c); if (!(y in best) || d < best[y]) { best[y] = d; q.push(y); } }); }
      return null;
    }
    const sync = st => { const a = store(st), f = swornF(st); // a new faction starts a new account
      if (a.f !== f) { a.f = f; a.since = day(st); a.summons = null; a.offer = null; a.favor = null; a.cool = null; a.quiet = 0; } return a; };

    // ---- summons ----
    function issue(st, a, f) {
      const hall = hallOf(st, f); if (!hall || C.attackOn(st, hall)) return; const w = walk(st, st.world.location, hall); if (w == null) return;
      const M = ASK.summonsDays, due = day(st) + Math.max(M.min, M.mult * w + M.slack), war = (S.RANK.factions.includes(f) && C.relEnemies ? C.relEnemies(st, f === 'realm' ? 'realm' : f) : []).length > 0;
      a.summons = { f, hall, kind: war ? 'war' : 'quiet', day: day(st), due, warned: 0 };
      C.relNews(st, fill(SUM[f][a.summons.kind], { M: mentorName(st, f), H: C.NODES[hall].name, D: due }), 'summons');
    }
    function tick(st) {
      const f = swornF(st), a = sync(st); if (!f) return; const d = day(st), s = a.summons;
      if (a.favor && a.favor.exp < d) { const v = a.favor; a.favor = null; a.favorQuiet = d + ASK.favorQuiet;   // it waited long enough: no favor owed, no standing lost
        C.relNews(st, 'The favor ' + askerName(st, v.f) + ' asked of you at ' + C.NODES[v.at].name + ' waited too long. Someone else has seen to it.', 'news'); }
      if (s) {
        if (s.f !== f || C.ownerOf(st, s.hall) !== f) { a.summons = null; return; }
        if (C.attackOn(st, s.hall)) { s.due += 1; return; }   // a siege at the hall gives you more time, not less
        const left = s.due - d;
        if (left < 0) { a.summons = null; a.quiet = d + ASK.quiet; a.cool = { f, day: d }; S.changeStanding(st, f, ASK.standMiss, { reason: 'missed a summons' }); C.relNews(st, 'You did not answer the summons to ' + C.NODES[s.hall].name + '. The ' + (C.tvName ? C.tvName(f) : f) + ' noticed.', 'news'); return; }
        if (left <= 7 && s.warned < 1) { s.warned = 1; C.relNews(st, 'The summons to ' + C.NODES[s.hall].name + ' still stands: about a week left.', 'news'); }
        if (left <= 2 && s.warned < 2) { s.warned = 2; C.relNews(st, 'The summons to ' + C.NODES[s.hall].name + ' falls due in two days.', 'summons'); }
        return;
      }
      if (st.world.unionPending || d < (a.quiet || 0) || d - (a.since || 0) < ASK.firstAfter || hsh(f + '|sm|' + d) % ASK.chance) return;
      if (S.getRank(st, f).rank < 1) return; issue(st, a, f);
    }
    C.summonsOpen = st => { const a = sync(st); return a.summons ? Object.assign({}, a.summons, { days: a.summons.due - day(st) }) : null; };
    C.summonsAnswer = function (st) {
      const a = sync(st), s = a.summons, f = swornF(st); if (!s || !f || st.world.location !== s.hall) return { ok: false, reason: 'No summons to answer here' };
      a.summons = null; a.quiet = day(st) + ASK.quiet; S.changeStanding(st, f, ASK.standGain, { reason: 'answered a summons' });
      return { ok: true, name: mentorName(st, f), text: REP[f][s.kind] };
    };

    // ---- favors ----
    function pickPlace(st, f, hall) {
      const ids = Object.keys(C.NODES).filter(id => id !== hall && !C.NODES[id].hidden && !C.NODES[id].dungeon && C.isDiscovered(st, id) && C.ownerOf(st, id) === f && ['town', 'village', 'market', 'poi', 'camp', 'hamlet'].includes(C.NODES[id].type)
        && (w => w != null && w >= 2 && w <= 8)(walk(st, hall, id)));
      return ids.length ? ids[hsh(f + '|fv|' + day(st)) % ids.length] : null;
    }
    C.favorOffer = function (st, id) { // a favor on offer at the hall today, or null
      const a = sync(st), f = a.f, hall = f && hallOf(st, f); if (!f || !hall || id !== hall || st.world.location !== hall || a.favor || S.getRank(st, f).rank < 1) return null;
      const d = day(st); if (d < (a.favorQuiet || 0)) return null;
      if (!a.offer || d - a.offer.day >= ASK.offerHold || (C.ownerOf(st, a.offer.at) !== f && !a.offer.job)) { const at = pickPlace(st, f, hall); if (!at) return null; a.offer = { day: d, at, i: hsh(f + '|fi|' + d) % FAV[f].length }; if (C.favorJobPick) C.favorJobPick(st, f, hall, d, a.offer); }
      return { at: a.offer.at, place: C.NODES[a.offer.at].name, who: askerName(st, f), text: a.offer.job && C.favorJobText ? C.favorJobText(st, a.offer) : fill(FAV[f][a.offer.i].ask, { P: C.NODES[a.offer.at].name, A: askerName(st, f) }) };
    };
    C.favorAccept = function (st) {
      const a = sync(st), f = a.f, o = a.offer; if (!f || !o || a.favor) return { ok: false, reason: 'No favor on offer' };
      a.favor = { f, at: o.at, i: o.i, day: day(st), exp: day(st) + ASK.favorExp, lim: 1 }; if (o.job) { a.favor.job = o.job; a.favor.flav = o.flav || null; } a.offer = null; return { ok: true, place: C.NODES[o.at].name };
    };
    C.favorOpen = st => { const a = sync(st); return a.favor ? { place: C.NODES[a.favor.at].name, at: a.favor.at, who: askerName(st, a.favor.f), daysLeft: a.favor.exp - day(st), job: a.favor.job || null } : null; };
    C.favorOpenText = st => { const a = sync(st), v = a.favor; return !v ? null : v.job && C.favorJobOpenText ? C.favorJobOpenText(st) : askerName(st, v.f) + ' asked you to look in at ' + C.NODES[v.at].name + '. No hurry, but it will not wait forever.'; };
    C.favorsOwed = (st, f) => (store(st).owed[f] | 0);
    C.favorWord = (st, f) => { const n = C.favorsOwed(st, f); return n < 1 ? null : n === 1 ? 'a favor' : n < 4 ? 'a few favors' : 'many favors'; };
    function arrive(st, id) {
      const a = sync(st), v = a.favor; if (!v || v.at !== id || swornF(st) !== v.f || v.job) return; // a favor with a job is a fight, settled in favor_fights.js
      a.favor = null; a.favorQuiet = day(st) + ASK.favorQuiet; a.owed[v.f] = (a.owed[v.f] | 0) + 1;
      const text = fill(FAV[v.f][v.i].done, { P: C.NODES[id].name, A: askerName(st, v.f) }); a.fresh = { at: id, day: day(st), text };
      C.relNews(st, text, 'news');
    }

    // ---- what the place sheet shows ----
    C.asksAt = function (st, id) {
      const a = sync(st), f = a.f; if (!f) return []; const out = [], d = day(st), s = a.summons;
      if (a.fresh && a.fresh.at === id && d - a.fresh.day <= 3) out.push({ kind: 'done', title: a.fresh.title || 'A favor done', text: a.fresh.text });
      if (a.favor && a.favor.job && a.favor.at === id && st.world.location === id && C.favorJobCard) { const c = C.favorJobCard(st); if (c) out.push(c); }
      const hall = hallOf(st, f); if (!hall || id !== hall || st.world.location !== hall) return out;
      if (a.cool && a.cool.f === f) out.push({ kind: 'cool', title: mentorName(st, f), text: COOL[f] });
      if (s && s.hall === hall) { const left = s.due - d; out.push({ kind: 'summons', title: 'Summoned', text: 'You were sent for. ' + (left > 1 ? left + ' days remained.' : 'It was nearly too late.'), action: 'Report to ' + mentorName(st, f) }); }
      else if (a.favor) out.push({ kind: 'open', title: 'A favor you agreed to', text: C.favorOpenText(st) });
      else { const o = C.favorOffer(st, id); if (o) out.push({ kind: 'favor', title: o.who + ' asks a favor', text: o.text, action: 'Agree to go to ' + o.place }); }
      const w = C.favorWord(st, f); if (w) out.push({ kind: 'owed', title: 'Owed', text: 'You are owed ' + w + ' here.' });
      return out;
    };
    C.asksClearCool = st => { const a = sync(st); a.cool = null; };

    { const rt0 = C.relTick; C.relTick = function (st) { const r = rt0.apply(this, arguments); tick(st); return r; }; }
    { const l0 = C.lore; C.lore = function (st, ev) { const r = l0.apply(this, arguments); if (typeof ev === 'string' && ev.startsWith('visit:')) arrive(st, ev.slice(6)); return r; }; }
    { const rp0 = S.repair; S.repair = function () { const r = rp0.apply(this, arguments), st = r && r.state; if (st && st.world && st.world.asks !== undefined) { const v = store(st).favor; if (v && !v.lim) { v.lim = 1; v.exp = day(st) + ASK.favorExp; } }   // agreed to before the 40 days were kept: it gets them afresh
      return r; }; }
    C.asksApi = { sync, hallOf, walk, store, askerName, mentorName, officerName: (st, f) => people(st, f).table.name, swornF, fill, day, hsh };
    C.ASKS = ASK;
    C.validateAsks = function () {
      const p = [], bad = /\b(Moot|light|gray|grey|dark)\b/i, str = (t, n) => { if (typeof t !== 'string' || t.length < 30) p.push(n + ': missing or short'); else if (bad.test(t)) p.push(n + ': reserved word'); };
      ['crown', 'syndicate', 'synod', 'broken_banner', 'realm'].forEach(f => { ['war', 'quiet'].forEach(k => { str(SUM[f] && SUM[f][k], f + ' summons ' + k); str(REP[f] && REP[f][k], f + ' report ' + k); });
        str(COOL[f], f + ' cool'); if (!FAV[f] || FAV[f].length < 3) p.push(f + ': needs three favors'); else FAV[f].forEach((v, i) => { str(v.ask, f + ' favor ' + i); str(v.done, f + ' favor done ' + i); if (!/\{P\}/.test(v.ask) || !/\{P\}/.test(v.done) || !/\{A\}/.test(v.done)) p.push(f + ' favor ' + i + ': needs {P} and {A}'); }); });
      return p;
    };
    return true;
  }
  if (!go()) { let n = 0; (function wait() { if (go()) return; if (++n < 400 && typeof setTimeout === 'function') setTimeout(wait, 25); })(); }
})();
