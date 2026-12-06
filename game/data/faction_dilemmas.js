/* Faction life, Phase B part 2a: dilemmas at the hall (design/faction_life.md, section 3). Needs faction_asks.js (C.asksApi, C.asksAt),
   relations.js (C.relTarget, C.IDEALS, C.relNews), unification.js (C.unionSync) and gamestate.js (S.getRank, S.goodwillTier).
   - From rank 3 (the Hearthwatch: Trusted), standing in a faction's hall, its mentor and its war-table officer bring a matter to the
     council, one at a time with a quiet spell of 30 days after each. Six a faction: three at rank 3, three at rank 4 (the Hearthwatch by
     goodwill). You back the mentor (the steady way) or the officer (the bold way).
   - Posture: each backing nudges that faction's sway, up to four steps either way. Bold lowers its liking for every neighbour (so it drifts
     toward war sooner and is slower to make peace); steady raises it. Some sides also court or shun a named neighbour. Read through a
     wrapper on C.relTarget; never shown as a number. A word reaches the news log at two and four steps.
   - Lasting ideal: after the sixth, if you backed one side four times, one of the faction's four ideals moves a step for good (clamped
     to -2..2), told at the hall. Global C.IDEALS are reset from a saved copy and the save's shifts applied on load, on a new game and
     after the union sync. The shift is a "five of seven" tally made to fit six dilemmas (four of six). It does not drift back.
   State: st.world.dil { f: { done: [index], back: { m, o }, quiet, sway, court: { g: n }, ideal } }, made on first use. */
(function () {
  function go() {
    const C = window.GAME_CAMPAIGN, S = window.GAME_SAVE;
    if (!C || !S || !C.asksApi || !C.asksAt || !C.relTarget || !C.IDEALS || !C.relNews || !C.unionSync || !C.newGame || !S.getRank || !S.goodwillTier || !S.repair || !C.NODES) return false;
    if (C.DILEMMAS) return true;
    const A = C.asksApi, day = A.day, K = { quiet: 30, swayCap: 4, step: 0.05, courtCap: 4, need: 4 };
    // Each dilemma: rank (3 or 4), setup ({M} the mentor, {O} the rival officer), two sides. m = back the mentor (the steady way), o = back the officer (the bold way).
    // court / shun name another faction that side leans toward or away from.
    const DIL = {
      crown: [
        { rank: 3, setup: `The Marcher lords are complaining of the toll on the grain road. {M} says the toll mends the road and every cart pays it. {O} says the lords who fill the Crown's purse should not be taxed like carters.`,
          m: { label: 'Keep the toll for everyone', result: `The lords grumble and pay. The road is mended by spring, and carters tell each other the Crown is fair, which is a thing they have not said in a while.` }, o: { label: 'Waive it for the lords', result: `The lords are warm to the Crown for a month. The carters pay more, notice, and mend the road themselves, slowly, with less love.` } },
        { rank: 3, setup: `A captain at a border post sold his men's rations to pay their wages. {M} wants him broken and the post fed from the Keep. {O} says he kept a post standing when no coin came, and a captain is a captain.`,
          m: { label: 'Break him; feed the post', result: `The captain is sent home in shame and the post eats properly. Other captains read the lesson as law, and it holds.` }, o: { label: 'Look away; he held the post', result: `The captain stays, and so does the post. Others hear that the Crown forgives a captain who holds. Some begin to quietly sell their own rations.` } },
        { rank: 3, setup: `A village will not send its levy. {M} would sit with the elders and ask what they need. {O} would send the lord's men to collect, and teach the next village what refusing costs.`,
          m: { label: 'Sit with the elders', result: `The elders ask for seed and a road mended. The levy comes late, and the village remembers who came and listened.` }, o: { label: 'Send the lord\'s men', result: `The levy comes at once, with some broken doors. The next village sends its men before it is asked, and hates the Crown quietly.` } },
        { rank: 4, setup: `The Syndicate has offered to buy the Crown's old debts in return for a seat at the table. {M} calls it a leash. {O} calls it the first honest coin in years.`, 
          m: { label: 'Refuse the offer', result: `The Syndicate takes the refusal politely and remembers it. The Crown stays poor, and answerable only to itself.`, shun: 'syndicate' }, o: { label: 'Take the coin and the seat', result: `The treasury breathes. A Syndicate factor now has a chair in the Keep and a very good view of everything.`, court: 'syndicate' } },
        { rank: 4, setup: `A knight is accused of killing a villager and his lord offers silver instead of a trial. {M} says the law applies to knights or it is not law. {O} says a quiet settlement keeps a lord loyal.`,
          m: { label: 'Try the knight', result: `The trial is slow and public. The knight is shamed, the lord is cold, and the villagers see the Crown take their side for the first time in living memory.` }, o: { label: 'Accept the settlement', result: `The widow is paid and the lord stays loyal. The village does not speak of it, and does not forget it either.` } },
        { rank: 4, setup: `A neighbour has been sending riders over the border. {M} would hold the line and send envoys. {O} says the lords are eager and a short war now would save a long one later.`,
          m: { label: 'Hold the line; send envoys', result: `The envoys are received coldly, but the riders come less often. The Crown is called cautious. It does not mind.` }, o: { label: 'Strike while the lords are eager', result: `The lords ride out with a will. Whatever comes of it, the Crown is no longer called cautious.` } } ],
      syndicate: [
        { rank: 3, setup: `A farm cannot pay its note this season. {M} proposes a longer term, with interest. {O} proposes to call the debt and take the farm, because a debt that is not collected teaches the next one not to pay.`,
          m: { label: 'Give them a longer term', result: `The farm struggles on, paying a little each month. The factors mutter that the Syndicate has gone soft. The farmer tells everyone otherwise.` }, o: { label: 'Call the debt', result: `The farm changes hands by the end of the week. The neighbours pay on time for a season, and look at the Syndicate differently ever after.` } },
        { rank: 3, setup: `A clerk has been shaving small sums from the Syndicate's books for years. {M} would let him repay it quietly. {O} would make him a lesson to the rest.`,
          m: { label: 'Let him repay quietly', result: `The clerk repays every coin and works twice as hard. The clerks learn that a mistake can be mended, and some of them confess their own.` }, o: { label: 'Make an example of him', result: `The clerk's name is read aloud in the counting-house. The books are scrupulous for a year, and no clerk looks anyone in the eye.` } },
        { rank: 3, setup: `A shipment of grain is rotting in a warehouse. The contract says deliver it. {M} would tell the buyers it has turned. {O} would deliver it, because the contract is the contract.`,
          m: { label: 'Tell the buyers', result: `The buyers are furious and then, slowly, grateful. They send their next order to the Syndicate first, without haggling.` }, o: { label: 'Deliver it anyway', result: `The grain is delivered, paid for and eaten. Nobody can prove anything. The buyers do not order again, and nobody says why.` } },
        { rank: 4, setup: `The Crown has offered to sell its old debts. {M} thinks the Syndicate should not hold a king by his purse. {O} thinks that is exactly what a purse is for.`,
          m: { label: 'Decline to buy the Crown\'s debts', result: `The Crown is relieved and keeps its pride. The Syndicate is thanked in public, and stays out of the throne room.`, court: 'crown' }, o: { label: 'Buy them all', result: `The Syndicate holds the Crown's paper. The Keep is polite to it for the first time in memory, and does not forget why.`, shun: 'crown' } },
        { rank: 4, setup: `A great house wants a loan to hire a company of swords. {M} says money for war comes back as grief. {O} says money for war comes back with interest.`,
          m: { label: 'Refuse to fund the war', result: `The house takes its business elsewhere and the Syndicate is quiet for a season. The people who would have been hit are none the wiser, and none the worse.` }, o: { label: 'Fund the house', result: `The loan is paid with interest, and the house is bound to the Syndicate for a generation. Somewhere, a village is not so lucky.` } },
        { rank: 4, setup: `A smaller counting-house has failed. {M} would take on its clients and its honest debts. {O} would take its assets and let the debts die with it.`,
          m: { label: 'Take on its honest debts', result: `The failed house's clients are kept whole. The Syndicate grows a little poorer and a good deal better regarded.` }, o: { label: 'Take the assets only', result: `The assets are collected neatly. The clients wait for answers that do not come, and learn the Syndicate's meaning of the word.` } } ],
      synod: [
        { rank: 3, setup: `A village healer has been practising without a chantry's leave. {M} would send a sister to teach her and keep her helping. {O} would put her name on the list.`,
          m: { label: 'Send a sister to teach her', result: `The healer is taught, and the village keeps its healer. The chantry is thanked at the harvest.` }, o: { label: 'Put her on the list', result: `The healer's name is written down and her work stops. The village understands what the list is for, and is quiet about its own.` } },
        { rank: 3, setup: `A novice has asked why some prisoners are sent to Vol'Dun and never written of again. {M} says the question is a good one. {O} says a novice who asks is a novice who must be watched.`,
          m: { label: 'Answer what can be answered', result: `The novice is told what is safe to know and sworn to silence on the rest. The novice stays, a little wiser and a little sadder.` }, o: { label: 'Watch the novice', result: `The novice stops asking and starts watching others. The chantry is quieter, and nobody sleeps as soundly.` } },
        { rank: 3, setup: `A ward-stone near a village is humming. {M} would send a warden to listen before touching anything. {O} would have it broken, because a stone that hums is a stone that has been used.`,
          m: { label: 'Send a warden to listen', result: `The warden hears something older than the chantry and sends for a scholar. The stone hums on. The village is relieved to keep it.` }, o: { label: 'Break the stone', result: `The stone is broken. The humming stops. Something else begins, further off, and nobody can say what.` } },
        { rank: 4, setup: `Hedge-mages are sheltering in the Hearthwatch's refuges. {M} would leave them to it and keep the peace. {O} would send inquisitors to those doors.`,
          m: { label: 'Leave the refuges alone', result: `The refuges are not troubled. The hedge-mages sleep, and the Synod's name is a little less feared on the roads.`, court: 'hearthwatch' }, o: { label: 'Send the inquisitors', result: `The doors are knocked on, politely and firmly. The Hearthwatch remembers every one.`, shun: 'hearthwatch' } },
        { rank: 4, setup: `An old scholar has offered the chantry a library of forbidden books, if it will promise not to burn them. {M} says keep them and read them. {O} says burn them, a promise to a dying man is not a promise to the Synod.`,
          m: { label: 'Keep the promise', result: `The books are sealed in a cellar and read, carefully, by a few. The chantry learns things it did not wish to know.` }, o: { label: 'Burn them anyway', result: `The books burn and the smoke is seen from three villages. The Synod's own scholars say nothing, and some start hiding pages.` } },
        { rank: 4, setup: `The war has filled the infirmaries. {M} would open the chantry doors to anyone who bleeds. {O} would open them to the faithful first.`,
          m: { label: 'Open to everyone who bleeds', result: `The infirmaries overflow and the sisters weep. Nobody who comes is turned away. The Synod's name softens in the villages.` }, o: { label: 'The faithful first', result: `The infirmaries run in order. The faithful are tended. Others wait outside and remember who kept them waiting.` } } ],
      broken_banner: [
        { rank: 3, setup: `A farmstead has asked the Banner for protection through the winter. {M} would feed them from the Banner's stores. {O} says the riders eat first, and a farm can pay in grain.`,
          m: { label: 'Feed the farmstead', result: `The farm is fed and the riders go lean. Come spring the farmers send word to every neighbour that the Banner keeps faith.` }, o: { label: 'Riders first; the farm pays in grain', result: `The riders are well fed. The farm pays what it can and some of its children go hungry. They do not forget it.` } },
        { rank: 3, setup: `A rider stole a ham from a village the Banner guards. {M} would make him return it and apologise at the village's table. {O} says a rider is worth more than a ham, and the village can spare one.`,
          m: { label: 'Make him return it and apologise', result: `The rider does it, red to the ears. The village feeds him at their table and the story is told a dozen times.` }, o: { label: 'Let it lie', result: `The ham is forgotten. The village stops leaving its doors unbarred, and the riders notice.` } },
        { rank: 3, setup: `A Crown patrol has been seen near the camp. {M} would move the camp quietly and avoid a fight. {O} would ambush the patrol and send a message.`,
          m: { label: 'Move the camp', result: `The camp is gone by morning and the patrol finds ashes. Nobody is hurt, and nobody is impressed.` }, o: { label: 'Ambush the patrol', result: `The patrol is scattered and the message is received. The Crown sends a bigger one the next month.` } },
        { rank: 4, setup: `The Crown has offered the Banner a pardon, for the riders who lay down their arms. {M} says take it for those who want it. {O} says a pardon is a leash with a ribbon on it.`,
          m: { label: 'Let those who want it take it', result: `Some riders go home. The Banner is smaller and its old name is a little cleaner. A few of the pardoned write letters.`, court: 'crown' }, o: { label: 'Refuse it for everyone', result: `Not one rider takes the pardon. The Banner is whole and furious, and the Crown is told so.`, shun: 'crown' } },
        { rank: 4, setup: `A rich merchant offers to hire the Banner as caravan guards. {M} would take the work and the bread. {O} would refuse, because a Banner that guards a merchant is a Banner that serves one.`,
          m: { label: 'Take the work', result: `The riders eat. The merchant is grateful and demanding. A few riders begin to forget why they ride.` }, o: { label: 'Refuse the merchant', result: `The riders go hungry and the Banner stays what it is. Some mutter. Others look relieved.` } },
        { rank: 4, setup: `The old song of the Banner has two sets of words, the Crown's and the true ones. {M} would sing the true ones where the villagers can hear. {O} would sing them only to the riders, and keep the rest from the Crown's ears.`,
          m: { label: 'Sing the true words aloud', result: `The villagers hear the true words, and some join in. The Crown hears it too, and what it makes of it is anyone's guess.` }, o: { label: 'Keep it for the riders', result: `The song stays among the riders. It is theirs, and nobody takes it. It is also nobody else's.` } } ],
      hearthwatch: [
        { rank: 3, setup: `A stranger has asked for shelter and will not give a name. {M} says the door is open to all. {O} says a nameless guest is a risk, and the Watch cannot afford one.`,
          m: { label: 'Open the door', result: `The stranger sleeps, eats and leaves at dawn without a word. Nothing happens. The Watch is a little more what it says it is.` }, o: { label: 'Ask for a name first', result: `The stranger leaves without shelter. The Watch is safer by a degree nobody can measure, and a little less open.` } },
        { rank: 3, setup: `A mage in a refuge has been seen working a spell in the yard. {M} would let her stay and teach her to be careful. {O} would send her on, for the refuge's sake.`,
          m: { label: 'Let her stay', result: `She stays and is careful. The refuge has a healer, and the children in the yard are not afraid of the spell.` }, o: { label: 'Send her on', result: `She goes on her way with bread and a warning. The refuge is quieter. She is somewhere else, and not as safe.` } },
        { rank: 3, setup: `Two parties at the Priory are quarrelling over a bed. {M} would make them share the room. {O} would turn out whoever was last to arrive.`,
          m: { label: 'Make them share', result: `They share the room, glaring. By morning they are trading stories, and one of them will come back.` }, o: { label: 'Turn out the last to arrive', result: `The newcomers go back into the weather. The Watch is orderly. It is also a little colder.` } },
        { rank: 4, setup: `The Crown and the Synod both ask the Watch to name a side. {M} says the Watch's word is that it takes none. {O} says a refuge nobody defends is only a house.`,
          m: { label: 'Take no side', result: `Both send cold letters. The Watch's doors stay open to both. It is still, for now, nobody's.` }, o: { label: 'Choose a side', result: `One side is delighted and one is wounded. The Watch has friends, and for the first time, enemies.`, court: 'synod' } },
        { rank: 4, setup: `A hunted man has asked for shelter and a hunter has asked for his name. {M} would keep both doors shut to the question. {O} would hand the hunter an answer, to keep the hunters away from the rest.`,
          m: { label: 'Keep the man\'s secret', result: `The hunter leaves empty-handed and angry. The man sleeps. The Watch has a reputation, and it is a costly one.` }, o: { label: 'Give the hunter something', result: `The hunter takes what he is given and goes. The refuge is left alone for a season. The man is not so lucky.` } },
        { rank: 4, setup: `The Watch's stores are low and a rich patron offers to fill them for a favour. {M} would refuse and ask the villages. {O} would take the gift and say nothing.`,
          m: { label: 'Ask the villages', result: `The villages give what they can, and the stores fill slowly. The Watch belongs to the people who fed it.` }, o: { label: 'Take the patron\'s gift', result: `The stores are full by the week's end. The patron sends a letter, and asks for nothing yet.` } } ],
      realm: [
        { rank: 3, setup: `A province sends word that its harvest has failed. {M} would open the royal granaries to it. {O} would ask what it can offer in return.`,
          m: { label: 'Open the granaries', result: `The province eats through the winter and the realm is spoken of with warmth. The granaries are lower than they should be.` }, o: { label: 'Ask what it can offer', result: `The province sends labour and silver, grudgingly. It is fed. It does not forget being asked.` } },
        { rank: 3, setup: `A steward has been caught lying about the numbers in his province. {M} would hear him out and set it right. {O} would remove him and name his replacement before breakfast.`,
          m: { label: 'Hear him out', result: `The steward confesses a bad winter and a worse conscience. He is kept on, watched, and repays what he can.` }, o: { label: 'Remove him at once', result: `The steward is gone by breakfast. His replacement is quick, efficient and nobody's friend.` } },
        { rank: 3, setup: `Two old families have a quarrel over a bridge. {M} would send a judge. {O} would send a column.`,
          m: { label: 'Send a judge', result: `The judge takes a month and a great many meals. The families dislike the verdict equally, which is a sort of justice.` }, o: { label: 'Send a column', result: `The bridge is held by the realm's soldiers and the families are quiet. The bridge is not repaired.` } },
        { rank: 4, setup: `A neighbouring power has proposed a treaty. {M} wants the treaty. {O} says a treaty is a promise to stay weak.`,
          m: { label: 'Sign the treaty', result: `The treaty is signed with some ceremony. Merchants cheer. A few lords mutter that the realm has tied its own hands.` }, o: { label: 'Refuse it', result: `The envoys depart, politely. The realm's lords are pleased. The border is a little more awake at night.` } },
        { rank: 4, setup: `An old house of the realm has turned out a village. {M} would call the house to account. {O} would let it pass, because the house keeps a hundred swords.`,
          m: { label: 'Call the house to account', result: `The house is summoned and answers. It is made to restore the village. It also knows who spoke against it.` }, o: { label: 'Let it pass', result: `The hundred swords stay loyal. The village is gone from the roll, and the people on it remember whose swords those are.` } },
        { rank: 4, setup: `The realm's people ask for a say in the tax. {M} would hold a council. {O} says a realm that asks permission has already lost.`,
          m: { label: 'Hold a council', result: `The council is loud, long and rude. The tax is settled. For the first time, people have read it.` }, o: { label: 'Refuse the request', result: `The tax is collected as before. It is paid, and it is not forgiven.` } } ] };
    // How a faction's ideals shift when you have backed one side four times out of six (axis, step). The note is told at the hall.
    const SHIFT = {
      crown: { m: { axis: 'mercy', step: 1, note: `Under {M}'s steady hand the Crown has begun to speak of mercy and the law in the same breath.` }, o: { axis: 'honesty', step: -1, note: `Under {O}'s hand the Crown has begun to keep its promises to those who can make them keep.` } },
      syndicate: { m: { axis: 'mercy', step: 1, note: `{M}'s way has softened the Syndicate's books: more terms are given, and fewer farms called.` }, o: { axis: 'honesty', step: -1, note: `{O}'s way has made the Syndicate's books harder to read, and its terms harder to refuse.` } },
      synod: { m: { axis: 'mercy', step: 1, note: `{M}'s way has softened the Synod: the infirmaries are fuller, and the lists are shorter.` }, o: { axis: 'order', step: 1, note: `{O}'s way has tightened the Synod: its lists are longer and its doors are watched more closely.` } },
      broken_banner: { m: { axis: 'honesty', step: 1, note: `{M}'s way has made the Banner plainer-spoken: its riders say what they mean, in villages and out.` }, o: { axis: 'mercy', step: -1, note: `{O}'s way has made the Banner harder: its riders are fed first and ask less afterwards.` } },
      hearthwatch: { m: { axis: 'honesty', step: 1, note: `{M}'s way has made the Watch plainer: it says what it is, to whoever asks.` }, o: { axis: 'order', step: 1, note: `{O}'s way has given the Watch a spine: it keeps its doors open and it keeps count of who comes through.` } },
      realm: { m: { axis: 'mercy', step: 1, note: `{M}'s way has made the realm gentler in its dealings.` }, o: { axis: 'order', step: 1, note: `{O}'s way has made the realm firmer in its dealings.` } } };

    // ---- state and helpers ----
    const store = st => { const w = st.world; if (!w.dil || typeof w.dil !== 'object' || Array.isArray(w.dil)) w.dil = {}; return w.dil; };
    const rec = (st, f) => { const d = store(st); if (!d[f] || typeof d[f] !== 'object') d[f] = {}; const r = d[f]; if (!Array.isArray(r.done)) r.done = []; if (!r.back || typeof r.back !== 'object') r.back = { m: 0, o: 0 }; if (!r.court || typeof r.court !== 'object') r.court = {}; r.sway = r.sway | 0; r.quiet = r.quiet | 0; return r; };
    const rankAt = (st, f) => { if (f === 'hearthwatch') { const t = S.goodwillTier(st).id, v = S.getGoodwill ? S.getGoodwill(st) : 0; return t === 'trusted' ? (v >= 80 ? 4 : 3) : 0; } const r = S.getRank(st, f); return r && !r.dormant ? r.rank : 0; };
    const fOf = (st, id) => { const hw = A.hallOf(st, 'hearthwatch'), f = A.swornF(st); return f && A.hallOf(st, f) === id ? f : hw === id ? 'hearthwatch' : null; };
    const names = (st, f) => ({ M: f === 'hearthwatch' ? C.LIFE.P.hearthwatch.mentor.name : A.mentorName(st, f), O: f === 'hearthwatch' ? C.LIFE.P.hearthwatch.table.name : A.officerName(st, f) });
    const next = (st, f) => { const r = rec(st, f), rk = rankAt(st, f); const i = DIL[f].findIndex((x, k) => !r.done.includes(k)); return i >= 0 && DIL[f][i].rank <= rk ? i : -1; };
    C.dilemmaAt = function (st, id) {
      if (!st || !st.world || st.world.location !== id) return null; const f = fOf(st, id); if (!f || !DIL[f]) return null;
      const r = rec(st, f), i = next(st, f); if (i < 0 || day(st) < r.quiet) return null; const s = A.sync(st); if (s.summons) return null;
      const D = DIL[f][i], n = names(st, f); return { f, i, setup: A.fill(D.setup, n), m: { label: D.m.label, who: n.M }, o: { label: D.o.label, who: n.O } };
    };
    // ---- the ideals: a saved copy, reset and re-applied per save ----
    const BASE = JSON.parse(JSON.stringify(C.IDEALS));
    function applyIdeals(st) {
      Object.keys(BASE).forEach(f => { C.IDEALS[f] = Object.assign({}, BASE[f]); });
      const d = st && st.world && st.world.dil; if (!d || typeof d !== 'object') return;
      Object.keys(d).forEach(f => { const e = d[f] && d[f].ideal; if (e && C.IDEALS[f] && e.axis in C.IDEALS[f]) C.IDEALS[f][e.axis] = Math.max(-2, Math.min(2, C.IDEALS[f][e.axis] + e.step)); });
    }
    C.dilemmaChoose = function (st, f, i, side) {
      const D = DIL[f] && DIL[f][i], d = C.dilemmaAt(st, st.world.location); if (!D || !d || d.f !== f || d.i !== i || (side !== 'm' && side !== 'o')) return { ok: false, reason: 'That matter is not before you' };
      const r = rec(st, f), S0 = D[side], n = names(st, f); r.done.push(i); r.back[side]++; r.quiet = day(st) + K.quiet;
      const was = r.sway; r.sway = Math.max(-K.swayCap, Math.min(K.swayCap, r.sway + (side === 'o' ? 1 : -1)));
      const g = S0.court || S0.shun; if (g) r.court[g] = Math.max(-K.courtCap, Math.min(K.courtCap, (r.court[g] | 0) + (S0.court ? 1 : -1)));
      const word = Math.abs(r.sway) > Math.abs(was) && Math.abs(r.sway) % 2 === 0 ? (r.sway > 0 ? 'Word is that the ' + (C.tvName ? C.tvName(f) : f) + '\'s council is speaking more boldly of its neighbours.' : 'Word is that the ' + (C.tvName ? C.tvName(f) : f) + '\'s council is growing more patient with its neighbours.') : null;
      if (word) C.relNews(st, word, 'news');
      let note = null;
      if (r.done.length >= DIL[f].length && !r.ideal) { const win = r.back.m >= K.need ? 'm' : r.back.o >= K.need ? 'o' : null;
        if (win) { const sh = SHIFT[f][win]; r.ideal = { side: win, axis: sh.axis, step: sh.step }; applyIdeals(st); note = A.fill(sh.note, n); C.relNews(st, note, 'news'); } }
      return { ok: true, text: S0.result, note, who: side === 'm' ? n.M : n.O };
    };
    C.dilemmaSway = (st, f) => rec(st, f).sway;
    // ---- posture: a wrapper on the relation target ----
    { const t0 = C.relTarget; C.relTarget = function (st, a, b) { let t = t0.apply(this, arguments); const d = st && st.world && st.world.dil; if (!d) return t;
        [[a, b], [b, a]].forEach(([f, g]) => { const r = d[f]; if (r && typeof r === 'object') t += -(r.sway | 0) * K.step + (((r.court || {})[g]) | 0) * K.step; });
        return Math.max(-1, Math.min(1, t)); }; }
    // ---- the place sheet ----
    { const a0 = C.asksAt; C.asksAt = function (st, id) { const out = a0.apply(this, arguments), d = C.dilemmaAt(st, id); if (!d) { const f = fOf(st, id), r = f && store(st)[f]; if (r && r.ideal && f && !r.told) { /* told once as a card, then kept as a line */ } return out; }
      return out.filter(c => c.kind !== 'favor').concat([{ kind: 'dilemma', title: 'A matter before the council', text: d.setup, d }]); }; }
    { const rp0 = S.repair; S.repair = function () { const r = rp0.apply(this, arguments), st = r && r.state; if (st && st.world) { if (st.world.dil !== undefined) store(st); applyIdeals(st); } return r; }; }
    { const ng0 = C.newGame; C.newGame = function () { const st = ng0.apply(this, arguments); applyIdeals(st); return st; }; }
    { const us0 = C.unionSync; C.unionSync = function (st) { const r = us0.apply(this, arguments); const e = st && st.world && st.world.dil && st.world.dil.realm && st.world.dil.realm.ideal; if (e && C.IDEALS.realm && e.axis in C.IDEALS.realm) C.IDEALS.realm[e.axis] = Math.max(-2, Math.min(2, C.IDEALS.realm[e.axis] + e.step)); return r; }; }
    C.DILEMMAS = DIL; C.DILEMMA_SHIFT = SHIFT;
    C.validateDilemmas = function () {
      const p = [], bad = /\b(Moot|light|gray|grey|dark)\b/i, str = (t, n, ph, min) => { if (typeof t !== 'string' || t.length < (min || 20)) p.push(n + ': missing or short'); else if (bad.test(t)) p.push(n + ': reserved word'); else if (ph && !ph.every(k => t.includes('{' + k + '}'))) p.push(n + ': needs ' + ph.join(', ')); };
      ['crown', 'syndicate', 'synod', 'broken_banner', 'hearthwatch', 'realm'].forEach(f => { const L = DIL[f]; if (!L || L.length !== 6) { p.push(f + ': needs six dilemmas'); return; }
        if (L.map(x => x.rank).join() !== '3,3,3,4,4,4') p.push(f + ': ranks must run 3,3,3,4,4,4');
        L.forEach((x, k) => { str(x.setup, f + ' ' + k + ' setup', ['M', 'O']); ['m', 'o'].forEach(s => { str(x[s] && x[s].label, f + ' ' + k + ' ' + s + ' label', null, 8); str(x[s] && x[s].result, f + ' ' + k + ' ' + s + ' result'); const g = x[s] && (x[s].court || x[s].shun); if (g && !C.IDEALS[g]) p.push(f + ' ' + k + ': unknown faction ' + g); }); });
        ['m', 'o'].forEach(s => { const h = SHIFT[f] && SHIFT[f][s]; if (!h || (C.IDEALS[f] && !(h.axis in C.IDEALS[f])) || !['mercy', 'honesty', 'magic', 'order'].includes(h.axis)) p.push(f + ' shift ' + s + ': bad axis'); else str(h.note, f + ' shift ' + s + ' note'); }); });
      return p;
    };
    return true;
  }
  if (!go()) { let n = 0; (function wait() { if (go()) return; if (++n < 400 && typeof setTimeout === 'function') setTimeout(wait, 25); })(); }
})();
