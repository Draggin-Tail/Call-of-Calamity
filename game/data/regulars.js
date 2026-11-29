/* Taverns v2, Phase B: regulars (design/taverns_v2.md). Needs taverns.js (C.KEEPERS, C.jobHidden, C.familiarTier).
   - Twelve regulars, each sitting in one tavern. A regular is in on most nights (C.REGULARS_RULES.inChance, by regular and day). On a
     visit when they are in, the story moves one step. A step can need something first (you have been somewhere, or the keeper knows your
     face); until then the regular says what they are waiting for. The last step gives the reward:
       reveal (a hidden place), lead (a place where a unique is found), recruit (they join your company, trained), friend (standing
       with their faction; they stay on as a friend who tells you its news) or job (a job of theirs, rg_<id>, hidden until then).
   - Faction regulars follow the world: a line when their faction is at war or has been folded into the realm, and if it is wiped out
     they say a last line and leave, story finished or not.
   - The wanderers (C.NPCS) drop in: when one of them is at the place that day, the tavern scene gets a line from them.
   State: st.world.tvRegs { regularId: { step, day, done, gone } }, made on first use. */
(function () {
  function go() {
    const C = window.GAME_CAMPAIGN, S = window.GAME_SAVE;
    if (!C || !S || !C.KEEPERS || !C.jobHidden || !C.familiarTier || !C.tavernVisit || !C.NPCS || !C.npcAt || !S.makeUnit || C.REGULARS) return false;
    const D = window.GAME_DATA;
    const hsh = s => { let x = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return x >>> 0; };
    const pick = (a, s) => a[hsh(s) % a.length];
    const nm = id => (C.NODES[id] || {}).name || id;
    C.REGULARS_RULES = { inChance: 60 };
    const V = (place, line, wait) => ({ need: { visit: place }, line, wait });

    C.REGULARS = {
      penner: { name: 'Hamon Penner', desc: 'a retired tithe-clerk who bets on everything', at: 'harrow_farms', faction: 'crown',
        steps: [{ line: '"Bet you a cup the next man through the door is wearing a hat. No? Pity. Hamon Penner. I counted tithes for the Crown for twenty years. Now I count dice."' },
          { line: '"Lost the hat bet. Won the one on the rain. The Crown taught me to keep two ledgers, and I still do: what I win, and what I tell my wife."' },
          { line: '"You know the Tithe Barn, up the road? Go and look at the doors. Count the locks. Then come back and tell me the number, and I will tell you why it matters."' },
          V('tithe_barn', '"Two locks. There used to be one. The second one is not the Crown\'s. Somebody keeps grain the rolls do not show, and it does not stay at the barn. It goes to Rookwood."', '"Been to the Tithe Barn yet? Count the locks. I will wait. Waiting is the only bet I always win."'),
          { line: '"Rookwood Barn. Off the old road, where nobody walks. New locks, old walls, and carts that come at night. I would go and look myself, but I bet my knees against it years ago and lost." He draws you the way on a beer mat.' }],
        reward: { reveal: 'rookwood_barn' },
        after: ['"Still alive? I had a bet on that. I won."', '"The Crown still has not noticed the barn. I have a bet on how long."'],
        war: '"A war, and the Crown counting soldiers like tithes. I can tell you now: the numbers will not add up."',
        union: '"One realm, they say. One tithe. I will bet you a cup it is still two."',
        gone: '"The Crown is gone, and the rolls with it. Twenty years of counting, and nobody left to read the sums." Hamon pays his tab for the first time anyone can remember, and does not come back.' },
      gadd: { name: 'Rowan Gadd', sex: 'm', desc: 'a young man who was nearly a knight and tells you so', at: 'kingsway_cross',
        steps: [{ line: '"You have the look of someone who fights for a living. So do I. Rowan Gadd. I was nearly a knight." He shakes your hand too hard.' },
          { line: '"I was third in my year at the Keep. Third of three. The other two had horses." He laughs, and then he does not.' },
          { need: { tier: 'known' }, line: '"They sent me home for dropping a lance in front of a lord. It was a very heavy lance. The lord was standing very close."', wait: '"Come back another night and I will tell you why they sent me home. I only tell it to faces I know."' },
          { line: '"The truth? I was afraid. Not of the lance. Of the lords, all of them, watching. I am not afraid of fighting. I am afraid of being watched while I do it."' },
          { line: '"You have no lords watching. You have a road and a company. Take me on. I will carry the heavy lance, and I will not drop it."' }],
        reward: { recruit: { primary: 'squire', race: 'human' } } },
      hesk: { name: 'Wilmot Hesk', desc: 'a Syndicate under-clerk who drinks on credit', at: 'stonebridge', faction: 'syndicate',
        steps: [{ line: '"Put it on my slate. Everything goes on a slate in Stonebridge. Wilmot Hesk, under-clerk. I keep other people\'s accounts and none of my own."' },
          { line: '"My slate here is longer than my arm. The keeper says I am the only man in Stonebridge who owes a debt the Syndicate does not own." He seems proud of it.' },
          { line: '"A factor at Mercers\' Row has my old ledger. Not the money; the ledger. There is a page in it I wrote that I should not have. Go and see if his shutters are open. Only look."' },
          V('mercers_row', '"Shutters closed, you say? Then he has gone upriver, and the page went with him. Good. Bad. Good." He orders a drink he cannot pay for.', '"Have you been to Mercers\' Row? Only the shutters. I only need to know if he is still there."'),
          { line: '"You did me a kindness and never asked what was on the page. In the Syndicate that is rarer than gold. I will put your name in the right books, the ones that matter."' }],
        reward: { friend: 40 },
        after: ['"Your name is in the good books now. I checked. Twice."', '"The factors talk about you upstairs. Mostly kindly. I see to the mostly."'],
        war: '"War is good for ledgers and bad for everything else. The factors are smiling. I am not."',
        union: '"One realm, one treasury. Somebody will have to merge the ledgers. I hope it is not me. I fear it will be."',
        gone: '"The Syndicate is finished. Every debt I ever owed is written in a book nobody will open again." Wilmot pays his slate in full, for the first time, and goes.' },
      goodbarrow: { name: 'Nan Goodbarrow', desc: 'an old bargewoman who loses at cards on purpose', at: 'barge_landing',
        steps: [{ line: '"Cards? No? Sensible. Nan Goodbarrow. I have run grain down this river forty years, and some of it was grain."' },
          { line: '"I play for coppers and I lose on purpose. Men tell you things when they think they are winning."' },
          { line: '"There is a ferryman at Brassbell who owes me a story. Ask him whose barges stop under the wharf at night. Say Nan sent you. He will go pale, and that is the answer."' },
          V('brassbell', '"Pale, was he? Thought so. Then they are still using it."', '"Been to Brassbell yet? He will not come to me. Men who owe me stories never do."'),
          { line: '"Under Silt Wharf there is a drowned warehouse. Cargo goes in that no ledger shows, and things come out that should not. I am too old to go and look. You are not."' }],
        reward: { reveal: 'silt_wharf_undercroft' },
        after: ['"Still playing cards. Still losing. Still listening."', '"If you went under the wharf, do not tell me what you found. I like my sleep."'] },
      tace: { name: 'Orrin Tace', desc: 'a hedge-scholar who sits with his back to the lamp', at: 'lamplighters_rest',
        steps: [{ line: '"Sit with your back to the lamp. They count who stops under it, not who sits behind it. Orrin Tace. I used to read for a living."' },
          { line: '"I copied books for the Synod for eleven years. Then I read one. That is the trouble with reading."' },
          { line: '"A bookseller on Scriptorium Row sells blank pages. Ask him for the green ink. If he has it, an old friend of mine is alive."' },
          V('scriptorium_row', '"He had it? Then she is alive." He drinks the whole cup and does not cough. "You do not know what that was worth."', '"Have you asked after the green ink? I cannot go myself. My face is in somebody\'s book."'),
          { line: '"Here is the only thing I have to give. The book I read, the one I should not have, named a hill near here: Reliquary Hill. Something is kept there in bark and steel, waiting for somebody to stop being afraid of it."' }],
        reward: { lead: 'reliquary_hill' },
        after: ['"I have started reading again. Only the dull ones. Mostly."', '"Green ink came in a letter last week. I will not say who from. I will say I slept."'] },
      anwin: { name: 'Brother Anwin', desc: 'a Synod gardener with soil under his nails and honey on his sleeve', at: 'synod_gardens', faction: 'synod',
        steps: [{ line: '"You are standing on the mint. Everybody stands on the mint. Brother Anwin. I grow what the Synod tells me to, and a little honey it does not know about."' },
          { line: '"The Gardens grow forty herbs. Thirty-one are for healing. Nine are for sleep. I asked why we need so much sleep. They gave me more weeding."' },
          { line: '"Somebody leaves the gate to the lower terrace open at night, and the boot-prints go down, not up. Ask the warden at Wardstone Green whether his men patrol below the Gardens. If he says no, I will believe him."' },
          V('wardstone_green', '"No patrol? Then the boots belong to people who do not need one."', '"Have you asked at Wardstone Green? I cannot. Gardeners do not ask wardens anything."'),
          { line: '"Under the tower there are stairs, worn smooth by people carrying books one way: down. The Undercity, the old brothers call it, when they think I am asleep. I am never asleep. I grow the sleep."' }],
        reward: { reveal: 'voldun_undercity' },
        after: ['"The mint is coming up well. Nobody has stood on it for a week. I think they are scared of me."', '"More sleep-herbs this season. I have stopped asking."'],
        war: '"War. The infirmary wants twice the willow-bark and three times the sleep. I grow what they ask."',
        union: '"One realm. The orders come with a new seal on them now. The herbs do not know the difference."',
        gone: '"The Synod is finished. Nobody is left to tell me what to grow." Anwin leaves a jar of honey on the bar for you, and goes back to the Gardens for the last time.' },
      hatch: { name: 'Sorrel Hatch', desc: 'a grey Banner veteran who hums marching songs with the words changed', at: 'hobbs_reach', faction: 'broken_banner',
        steps: [{ line: '"Hobb\'s Reach hires swords every spring and buries some every autumn. Sorrel Hatch. I was one of the swords. Now I sing at the buryings."' },
          { line: 'She hums a few bars. "The Crown\'s version has the better tune. Ours has the truth in it."' },
          { line: '"There is a ford past the Barrow where the Banner lost six men to the Crown\'s mistake. Nobody marks it. Go and see if the cairn I built there is still standing."' },
          V('bandit_ford', '"Still standing? Good. Stones are more loyal than lords."', '"Been out to the ford? Six stones. I counted them twice when I set them."'),
          { line: '"You went out of your way for six dead strangers. The Banner remembers that kind of thing. I will see that it does."' }],
        reward: { friend: 40 },
        after: ['"Sang at a burying last week. Only one this time. A good season."', '"The lads ask about you. I tell them you count the dead. They understand that."'],
        war: '"War again. The Banner is marching to a tune I wrote, and I would rather it was not."',
        union: '"One realm. Same lords, new colours. I have changed the words already."',
        gone: '"The Banner is broken for good this time." Sorrel sings the whole of the old song, the true words, and the room goes quiet for her. In the morning she is gone.' },
      nebb: { name: 'Gaffer Nebb', desc: 'an old poacher with a tale for every scar', at: 'driftmoor_farm',
        steps: [{ line: '"Did I ever tell you about the grey hart? No, because we have never met. Gaffer Nebb. I have poached every wood in the Marches and been caught in only half of them."' },
          { line: '"The grey hart is real. Twice the size of a horse, antlers like a dead oak. I saw it the night my wife left. She says she left because of the hart. I say she was going anyway."' },
          { need: { tier: 'known' }, line: '"Nobody believes me. You do not have to believe me. You only have to be bored enough to listen, and you look bored enough."', wait: '"I do not tell the hart to strangers. Come in a few more nights and we will see."' },
          { line: '"It drinks where the stream comes down past ' + nm('gullsong') + '. I have seen the tracks. My knees have not let me see more."' },
          { line: '"Go and look for it. Not to shoot it. Just to see. Then come back and tell me I am not a liar."' }],
        reward: { job: { name: 'The Grey Hart', offer: 'Gaffer Nebb taps the table. "The stream at ' + nm('gullsong') + ', then the treeline past ' + nm('greywatch_post') + '. The watch there sees everything that walks at night. Find me the tracks. That is all I ask."',
          steps: [{ text: 'Look for the hart\'s tracks by the stream at ' + nm('gullsong'), visit: 'gullsong' }, { text: 'Ask the watch at ' + nm('greywatch_post') + ' what walks the treeline', visit: 'greywatch_post' }],
          done: '"You saw the tracks? The size of them?" Nebb is on his feet. The whole tavern hears. Nobody calls him a liar that night, and he pays you from a purse he swore he did not have.', reward: { gold: 45 } } },
        after: ['"Still have not seen it again. Still know it is there."', '"The young ones ask me about the hart now. I tell it better than I used to."'] },
      kettleborn: { name: 'Grima Kettleborn', desc: 'a dwarf runesmith with a pipe and a grudge against herself', at: 'stonehearth',
        steps: [{ line: '"Mind the smoke. Grima Kettleborn. I carve runes. I used to carve oaths, until I carved one wrong."' },
          { line: '"A rune cut a hair too deep says a different thing. Mine said a clan would hold a hall. It said they would hold it forever. They took it badly when the hall fell in."' },
          { line: '"The hall was at the old gallery up the track. Go and see if my rune is still on the lintel. If it is, it is still lying."' },
          V('mine_collapse', '"Still there? Then the oath still stands, and they still blame me. Fine. Fine."', '"Been up to the gallery? The lintel. The rune with the long tail."'),
          { line: '"They chisel broken oaths off the Oathstone and keep the names underneath, in a crypt nobody visits. Mine is down there. Go and read it for me. I cannot bear to."' }],
        reward: { reveal: 'oathstone_crypt' },
        after: ['"I carved a rune last week. Only a small one. It said what I meant."', '"The clan sent me a cask. No note. From a clan, that is an apology."'] },
      larkspur: { name: 'Tavi Larkspur', sex: 'f', desc: 'a young wood elf who asks about cities and admires your buttons', at: 'tanglewick',
        steps: [{ line: '"A traveller! Sit. Tell me about cities. Are the roofs really made of stone? Tavi Larkspur. I am going to see one, one day."' },
          { line: 'She turns a brass button over in her fingers. It is yours. She gives it back, embarrassed. "I like things that come from far away."' },
          { need: { tier: 'known' }, line: '"The Wardens say the world outside is loud and short-lived. I think that is the point of it."', wait: '"Come back again. I want to know you will come back before I tell you anything important."' },
          { line: '"I can shoot. I can climb. I can be quiet, which the Wardens say is the only useful thing about me. They mean it kindly. Mostly."' },
          { line: '"Take me with you. I will not steal your buttons. Often."' }],
        reward: { recruit: { primary: 'scout', race: 'wood_elf' } } },
      emberlip: { name: 'Ghazra Emberlip', desc: 'an orc storyteller who arm-wrestles for her stories', at: 'stilt_market', faction: 'ash_speakers',
        steps: [{ line: '"Arm-wrestle for the next story? You will lose. Everybody loses. Ghazra Emberlip. I keep the stories the Legion would rather burn."' },
          { line: '"The Legion counts its wins. The Ash-Speakers count what the wins cost. Somebody has to keep the other ledger."' },
          { line: '"An old woman at ' + nm('barley_wharf') + ' knows the end of a story I only know the start of. Ask her about the chapel that would not burn."' },
          V('barley_wharf', '"She told you? The candle was still lit when the fire went out. Ha! I knew it."', '"Been to ' + nm('barley_wharf') + '? The old woman by the grain pits. She talks if you sit down first."'),
          { line: '"Then here is the whole of it. Brimstone Chapel, out in the black hills. The Legion burned it three times. One candle never went out. Go and see it, and bring the story back."' }],
        reward: { lead: 'brimstone_chapel' },
        after: ['"Lost an arm-wrestle last week. To a child. I told it as a story; it is a good one."', '"The Legion asked me for a victory song. I gave them one. It has the cost in the last verse."'],
        war: '"War. The Legion will win something and burn something, and I will write down both."',
        gone: '"The Ash-Speakers are scattered. Somebody else will have to keep the ledger of costs." Ghazra gives you the start of a story she never finished, and leaves before the end.' },
      sootwhistle: { name: 'Nib Sootwhistle', desc: 'a goblin inventor with singed eyebrows and a bag that ticks', at: 'marshlight',
        steps: [{ line: '"Do not touch that. Or that. That one you can touch, it already went off. Nib Sootwhistle, inventor."' },
          { line: '"The Cartel bought three of my inventions. Two of them worked. They bought the third one too, and that is the one that worries me."' },
          { line: '"A hedge-witch at Reedwife sells me fen-gas in jars. Ask her if anyone else is buying. Lots of jars. More than one goblin needs."' },
          V('reedwife', '"The Cartel is buying it by the cart? Oh, that is very bad. That is very good. That is both."', '"Been to Reedwife? Jars. Ask about the jars."'),
          { line: '"They keep the things that did not work under the vats at Bilgeport. My third invention is down there. It did not work. Yet."' }],
        reward: { reveal: 'bubbling_vats_undercellar' },
        after: ['"New invention. It whistles. That is all it does so far. That is plenty."', '"If anything under the vats started working, do not tell me. I want to be surprised. From far away."'] }
    };
    // the wanderers, when they drop in at a tavern
    C.NPC_TAVERN = {
      tobb: ['Tobb is at the next table, selling a spoon to a man who already has one. "Tobb never drinks on the job. Tobb is always on the job. Tobb will have a small one."'],
      maren: ['Sister Maren shares her bread with the table and her opinions with the room. "Even a tavern is a kind of chantry," she says. "Worse singing. Better company."'],
      hask: ['Corporal Hask is in the corner with his back to the wall and one cup. He nods to you. That is a long speech, for him.'],
      wen: ['Old Wen is at the bar, telling the keeper what the river did today. "Rose a hand\'s width. It does that before it changes its mind."'],
      dov: ['Dov Quill sits with a small book open beside his cup. "Do not mind me. I am only counting who buys a round. It is a very short list."'],
      ysolde: ['Ysolde is playing in the corner, two strings short, for coins nobody is throwing. She winks at you and changes the verse to rhyme with your name, badly.']
    };

    const regs = st => st.world.tvRegs || (st.world.tvRegs = {});
    const recOf = (st, id) => regs(st)[id] || (regs(st)[id] = { step: 0, day: null, done: false, gone: false });
    const fallen = (st, f) => !!(f && C.fallen && C.fallen(st, f) && !(C.absorbed && C.absorbed(st, f)));
    const atWar = (st, f) => !!(f && C.relAtWar && Object.keys(D.factions).some(x => { try { return x !== f && C.relAtWar(st, f, x); } catch (e) { return false; } }));
    const tierAt = (st, at) => C.familiarTier(st, at).id, TORDER = ['stranger', 'known', 'regular', 'friend'];
    const needMet = (st, R, s) => { const n = s.need; if (!n) return true;
      if (n.visit && !(st.world.nodes && st.world.nodes[n.visit] && st.world.nodes[n.visit].visited)) return false;
      if (n.tier && TORDER.indexOf(tierAt(st, R.at)) < TORDER.indexOf(n.tier)) return false; return true; };
    C.regularIn = (st, id) => (hsh(id + '|in|' + st.world.day) % 100) < C.REGULARS_RULES.inChance;
    C.regularAt = function (st, at) { // who sits here tonight (for the place sheet): { id, name, desc, met } or null
      const e = Object.entries(C.REGULARS).find(([id, R]) => R.at === at); if (!e) return null; const [id, R] = e, rec = (st.world.tvRegs || {})[id] || {};
      if (rec.gone || (rec.done && R.reward.recruit) || fallen(st, R.faction) || !C.regularIn(st, id)) return null;
      return { id, name: R.name, desc: R.desc, met: (rec.step || 0) > 0 };
    };

    function giveReward(st, id, R) {
      const W = R.reward, out = { found: [] };
      if (W.reveal) { const r = C.reveal(st, W.reveal); if (C.discoverRoute) C.discoverRoute(st, R.at, W.reveal); out.found.push(nm(W.reveal)); out.text = nm(W.reveal) + ' is now on your map.'; }
      if (W.lead) { C.discover(st, W.lead); if (C.discoverRoute) C.discoverRoute(st, R.at, W.lead); out.found.push(nm(W.lead)); out.text = nm(W.lead) + ' is now on your map. Something there is worth the walk.'; }
      if (W.recruit) { const lv = Math.max(3, (S.leaderLevel ? S.leaderLevel(st) : 1) - 2), u = S.makeUnit(st, { primary: W.recruit.primary, name: R.name, race: W.recruit.race, sex: R.sex, level: lv }); st.roster.push(u); out.unit = u.id; out.text = R.name + ' joins your company.'; }
      if (W.friend) { out.changes = S.changeStanding(st, R.faction, W.friend, { reason: 'A friend: ' + R.name }); out.text = R.name + ' puts in a good word for you with ' + (C.tvName ? C.tvName(R.faction) : R.faction) + '.'; }
      if (W.job) out.text = R.name + '\'s job is with the other work here: ' + W.job.name + '.';
      return out;
    }
    // one meeting with the regular here tonight: moves the story one step, or says what they are waiting for
    C.regularMeet = function (st, at) {
      const e = Object.entries(C.REGULARS).find(([, R]) => R.at === at); if (!e) return null; const [id, R] = e, day = st.world.day, r0 = (st.world.tvRegs || {})[id] || {};
      if (r0.gone || (r0.done && R.reward.recruit)) return null;
      if (fallen(st, R.faction)) { const rec = recOf(st, id); rec.gone = Math.max(1, day); return R.gone ? { id, name: R.name, desc: R.desc, line: R.gone, gone: true } : null; }
      if (!C.regularIn(st, id) || r0.day === day) return null;
      const rec = recOf(st, id); rec.day = day; const out = { id, name: R.name, desc: R.desc };
      const aside = R.faction && (C.absorbed && C.absorbed(st, R.faction) ? R.union : atWar(st, R.faction) ? R.war : null);
      if (aside && hsh(id + '|aside|' + day) % 2 === 0) out.aside = aside;
      if (rec.done) { out.line = pick(R.after || [R.steps[R.steps.length - 1].line], id + '|after|' + day); return out; }
      const s = R.steps[rec.step], last = rec.step === R.steps.length - 1;
      if (!needMet(st, R, s)) { out.line = s.wait; out.waiting = true; return out; }
      if (last && R.reward.recruit && st.roster.length >= S.RULES.rosterCap) { out.line = '"You have no room in your company. Come back when you do. I will wait. Probably."'; out.waiting = true; return out; }
      out.line = s.line; rec.step++;
      if (last) { rec.done = Math.max(1, day); Object.assign(out, { done: true }, giveReward(st, id, R)); }
      return out;
    };
    function dropIn(st, at) {
      const here = C.npcAt(st, at); if (!here.length) return null; const n = here[0], p = C.NPCS[n.id], day = st.world.day;
      const reacts = (p.react || []).filter(r => { try { return r.if(st); } catch (e) { return false; } });
      const text = reacts.length && hsh(n.id + '|tv|' + day) % 2 ? p.name + ' is here, and comes over. ' + pick(reacts, n.id + '|tvr|' + day).text : pick(C.NPC_TAVERN[n.id] || [p.name + ' is here tonight.'], n.id + '|tvl|' + day);
      return { id: n.id, name: p.name, text };
    }

    // ---- wrappers ----
    { const tv0 = C.tavernVisit; C.tavernVisit = function (st, id) {
        const r = tv0.apply(this, arguments); if (!r || !r.ok) return r;
        const m = C.regularMeet(st, id); if (m) r.regular = m;
        const d = dropIn(st, id); if (d) r.wanderer = d;
        return r; }; }
    // a regular's job shows once their story is done
    { const jh0 = C.jobHidden; C.jobHidden = function (st, jid) { const j = C.JOBS[jid]; if (j && j.regular) { const rec = (st.world.tvRegs || {})[j.regular]; return !(rec && rec.done); } return jh0.apply(this, arguments); }; }
    Object.entries(C.REGULARS).forEach(([id, R]) => { const j = R.reward.job; if (!j) return;
      C.JOBS['rg_' + id] = Object.assign({ giver: 'general', at: R.at, after: null, regular: id }, j);
      if (C.GOLD && j.reward && j.reward.gold) { j.reward.gold = Math.round(j.reward.gold * C.GOLD.flat); Object.defineProperty(j.reward, '_gold', { value: 1, enumerable: false }); } });
    { const rp0 = S.repair; S.repair = function () {
        const r = rp0.apply(this, arguments), st = r && r.state; if (!st || !st.world || st.world.tvRegs === undefined) return r; const w = st.world;
        if (!w.tvRegs || typeof w.tvRegs !== 'object') w.tvRegs = {};
        Object.keys(w.tvRegs).forEach(id => { const k = w.tvRegs[id], R = C.REGULARS[id]; if (!R || !k || typeof k !== 'object') { delete w.tvRegs[id]; return; }
          k.step = Math.max(0, Math.min(R.steps.length, Math.floor(+k.step) || 0)); if (k.done && k.step < R.steps.length) k.step = R.steps.length; });
        return r; }; }

    C.validateRegulars = function () {
      const p = [], seen = new Set(), cls = D.classes || {};
      Object.entries(C.REGULARS).forEach(([id, R]) => {
        if (!C.hasTavern(R.at)) p.push('regular ' + id + ': no tavern at ' + R.at); if (seen.has(R.at)) p.push('regular ' + id + ': two regulars at ' + R.at); seen.add(R.at);
        if (R.steps.length < 4 || R.steps.length > 5) p.push('regular ' + id + ': needs 4 or 5 steps');
        R.steps.forEach((s, i) => { if (s.need && !s.wait) p.push('regular ' + id + ' step ' + i + ': a need with no waiting line'); if (s.need && s.need.visit && (!C.NODES[s.need.visit] || C.NODES[s.need.visit].hidden)) p.push('regular ' + id + ': cannot visit ' + s.need.visit); });
        if (R.faction && !D.factions[R.faction]) p.push('regular ' + id + ': unknown faction'); if (R.faction && !R.gone) p.push('regular ' + id + ': a faction regular needs a last line');
        const W = R.reward || {}, k = Object.keys(W); if (k.length !== 1) p.push('regular ' + id + ': one reward');
        if (W.reveal && !(C.NODES[W.reveal] && C.NODES[W.reveal].hidden)) p.push('regular ' + id + ': reveal is not a hidden place');
        if (W.lead && !C.NODES[W.lead]) p.push('regular ' + id + ': no lead place');
        if (W.recruit && (!cls[W.recruit.primary] || !D.races[W.recruit.race])) p.push('regular ' + id + ': bad recruit');
        if (W.friend && !R.faction) p.push('regular ' + id + ': a friend needs a faction');
        if (W.job) W.job.steps.forEach(s => { if (!C.NODES[s.visit || s.tavern]) p.push('regular ' + id + ': job step place'); });
        if (!W.recruit && !(R.after && R.after.length)) p.push('regular ' + id + ': needs lines for after');
      });
      Object.keys(C.NPCS).forEach(n => { if (!C.NPC_TAVERN[n]) p.push('wanderer ' + n + ': no tavern line'); });
      return p;
    };
    return true;
  }
  if (!go()) { let n = 0; (function wait() { if (go()) return; if (++n < 400 && typeof setTimeout === 'function') setTimeout(wait, 25); })(); }
})();
