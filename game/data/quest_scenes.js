/* Scenes for the one-time quest fights (design/first_visit_scenes.md, phase 4). Pressing Start battle plays the fight's scene, and the scene turns into the fight:
   its foes are the fight's own builds, back on their own starting tiles when the talking stops ({ seam }, first_scenes.js). A short line on a retry, last words after a win.
   This file has the rules and the fights at places and against people; the beasts are in quest_scenes_beasts.js.
   - quest(encounter, X, words) writes quest_<encounter>[_<option>], _again and _won. C.questScene(st, enc, opt) is what Start battle plays; C.questAfterScene what a win plays.
   - X: opt (one side of a two-sided fight), map (the fight moves there), props (added to the map, and still there in the fight; a null takes one away), time, from (where the party walks in),
     foes { i: { race, sex, show (the name over its words), pose } }, on (true or [i]: foes on stage from the start; those with a place in `stand` are too), stand [tile by foe: where it talks from],
     come (where foes walk in from), cast, out { id: tile or null (stays to the last) }, won (who is there after a win).
   - Words, a line each: "* narration", "who: words", "? answer | who: reply", "@ class words" with "> who: reply" under it (only with that class in the party),
     "= faction who: words" (only if the player once served that faction),
     and "! order": party, come [i], stroll/walk/exit who x,y, enter who x,y from x,y, face who who, focus who, emote who mark, pose who [lie|hang], look who.
     Whoever speaks is looked at, without being told.
   Nobody here may be a child something bad happens to (user, 2026-12-31). Foes, objectives and rewards are the fight's own. */
(function () {
  function go() {
    const C = window.GAME_CAMPAIGN, S = window.GAME_SAVE, D = window.GAME_DATA, K = C && C.FIRST_KIT; if (!S || !K || !K.zone || !C.ENCOUNTERS.gq_deep_drake || !C.ENCOUNTERS.rookwood_armoury || C.QUEST_SCENES) return false;
    const { say, nar, face, T, company, enter, classLine, dress, one, look, SEAM } = K;
    const Q = C.QUEST_SCENES = {}, keyOf = (enc, opt) => 'quest_' + enc + (opt ? '_' + opt : ''), xy = s => s.split(',').map(Number);
    const tilesOf = X => X.tiles || D.maps[X.at].spawns;

    // one order or line becomes steps; G carries who is on stage and who spoke last
    function read(st, X, lines, G) {
      const out = [], n = G.n, E = tilesOf(X).E, put = (...s) => out.push(...s);
      const at = X.lean || (t => t), spot = i => X.stand && X.stand[i] || E[i], foeIn = L => L.filter(i => i < n && !G.on.has(i)).forEach((i, k, all) => { G.on.add(i); put({ enter: 'f' + i, from: X.come ? X.come[i % X.come.length] : E[(i + 3) % 8], at: spot(i), wait: k === all.length - 1 ? undefined : false }); });
      const talk = (s, plain) => { const m = /^(\w+): (.*)$/.exec(s); if (!m) return nar(s.replace(/^\* /, '')); if (!plain && G.last !== m[1]) { G.last = m[1]; put(...look(m[1]), face(m[1], 'p0')); } return say(m[1], m[2]); };
      const order = s => { const [v, a, b, c, d] = s.split(' ');
        if (v === 'party') put(...enter(X.from, tilesOf(X).P)); else if (v === 'come') foeIn(a === undefined ? [0, 1, 2, 3, 4, 5, 6, 7] : [+a]);
        else if (v === 'stroll') put({ walk: a, to: at(xy(b)), wait: false }); else if (v === 'walk') put({ walk: a, to: at(xy(b)) }); else if (v === 'exit') put({ exit: a, to: at(xy(b)), wait: false }); else if (v === 'enter') put({ enter: a, at: at(xy(b)), from: c && at(xy(d)) });
        else if (v === 'face') put(face(a, b)); else if (v === 'focus') put({ focus: a, ms: 700 }); else if (v === 'emote') put({ emote: a, mark: b }); else if (v === 'pose') put({ pose: a, to: b || null }); else if (v === 'look') put(...look(a));
        else if (v === 'zoom') put({ zoom: +a, at: /,/.test(b) ? at(xy(b)) : b, ms: +c || undefined }); else if (v === 'march' || v === 'lift') { const T = s.split(' ').slice(1).map(t => at(xy(t))); if (v === 'lift') T.forEach((t, i) => put({ exit: 'p' + i })); [...T.keys()].reverse().forEach(i => put(v === 'lift' ? { enter: 'p' + i, at: T[i] } : { walk: 'p' + i, to: T[i], wait: i ? false : undefined })); if (v === 'march') put({ settle: true }); } };   // capitals (first_scenes_capitals.js)
      for (let i = 0; i < lines.length; i++) {
        const s = lines[i];
        if (s[0] === '!') order(s.slice(2));
        else if (s[0] === '?') { const opts = []; for (; i < lines.length && lines[i][0] === '?'; i++) { const p = lines[i].slice(2).split(' | '); opts.push({ label: p[0], silent: /^\[/.test(p[0]) || undefined, then: p.slice(1).map(x => talk(x, true)) }); } i--; put(T(...opts)); }
        else if (s[0] === '@') { const m = /^@ (\w+) (.*)$/.exec(s), then = []; while (lines[i + 1] && lines[i + 1][0] === '>') then.push(talk(lines[++i].slice(2), true)); put(...classLine(st, m[1], m[2], then)); G.last = null; }
        else if (s[0] === '=') { const m = /^= (\w+) (.*)$/.exec(s); if (C.servedOnce(st, m[1])) { const t = talk(m[2]); put(t); } }
        else { const t = talk(s); put(t); }
      }
      // the end of a scene that turns into the fight: everyone who only talks leaves, and every foe is where the fight has it
      G.close = () => { const before = out.length; Object.entries(X.out || {}).forEach(([id, to]) => { if (to && G.cast.has(id)) put({ exit: id, to, wait: false }); });
        const back = (X.stand || []).map((t, i) => i).filter(i => X.stand[i] && i < n && G.on.has(i)); if (X.stand) X = Object.assign({}, X, { stand: null });
        const rest = [0, 1, 2, 3, 4, 5, 6, 7].filter(i => i < n && !G.on.has(i)); back.forEach((i, k) => put({ walk: 'f' + i, to: E[i], wait: !rest.length && k === back.length - 1 ? undefined : false })); foeIn(rest); put({ settle: true });
        put(...[...Array(n).keys()].map(i => face('f' + i, 'p0')), ...look('f0'), { focus: 'f0', ms: 500 }, SEAM); return out.slice(before); };
      return out;
    }
    const foes = (st, X, how) => C.encounterBuilds(X.enc, X.opt || null).builds.map((b, i) => { const F = (X.foes || {})[i] || {}; return Object.assign({ id: 'f' + i, name: F.show || b.name, race: b.race, primary: b.primary, sex: b.sex, team: 'E', at: tilesOf(X).E[i], face: F.face || 'down' }, how(i, F)); });

    function quest(enc, X, words) {
      const e = C.ENCOUNTERS[enc], key = keyOf(enc, X.opt), part = { main: [], won: [], again: [] }; let to = 'main';
      words.trim().split('\n').forEach(l => { if (part[l]) to = l; else part[to].push(l); });
      if (X.map) e.map = X.map; if (X.props) e.map = dress(e.dungeon ? e.map : key, e.map, X.props);   // a dungeon's floor keeps its own map's name
      const list = (X.opt ? e.options.find(o => o.id === X.opt) : e).enemies; Object.entries(X.foes || {}).forEach(([i, F]) => ['race', 'sex'].forEach(k => { if (F[k]) list[i][k] = F[k]; }));   // who speaks looks like what they say
      X = Q[key] = Object.assign({ enc, at: e.map, cast: [], ends: part.won.length > 0, retry: part.again.length > 0 }, X); e.staged = true;
      const stage = { map: e.map, place: C.questPlace(enc), time: X.time || 'Morning', raw: true }, ids = new Set(X.cast.map(c => c.id)), here = (i, n) => X.on === true || (X.on ? X.on.includes(i) : !!(X.stand && X.stand[i] && !part.main.some(l => l === '! come' || l === '! come ' + i)));
      const G = (st, on) => { const n = C.encounterBuilds(enc, X.opt || null).builds.length; return { n, cast: ids, last: null, on: new Set([...Array(n).keys()].filter(on)) }; };
      C.SCENES[key] = Object.assign({}, stage, { cast: st => company(tilesOf(X).P, { off: true }).concat(foes(st, X, (i, F) => here(i) ? { at: X.stand && X.stand[i] || tilesOf(X).E[i], pose: F.pose } : { off: true }), X.cast),
        steps: st => { const g = G(st, here), s = read(st, X, part.main, g); return s.concat(g.close()); } });
      const speaks = part.again.map(l => (/^(\w+): /.exec(l) || [])[1]), XA = Object.assign({}, X, { stand: null });
      if (X.retry) C.SCENES[key + '_again'] = Object.assign({}, stage, { cast: st => company(tilesOf(X).P).concat(foes(st, X, () => ({})), X.cast.filter(c => speaks.includes(c.id))),
        steps: st => { const g = Object.assign(G(st, () => true), { cast: new Set(speaks) }), s = read(st, XA, part.again, g); return s.concat(g.close()); } });
      if (X.ends) C.SCENES[key + '_won'] = Object.assign({}, stage, { brief: true, cast: st => company(tilesOf(X).P).concat(X.won || []), steps: st => read(st, X, part.won, { n: 0, cast: ids, last: null, on: new Set() }) });
    }
    C.questPlace = enc => { if (enc === 'marches_defence') return 'The Marches'; const dg = C.ENCOUNTERS[enc].dungeon; if (dg) return C.DUNGEONS[dg].name; const id = Object.keys(C.NODES).find(k => C.NODES[k].encounter === enc || Object.values(C.NODES[k].encounterBy || {}).includes(enc)); return id ? C.NODES[id].name : C.ENCOUNTERS[enc].name; };
    // what Start battle plays first. The full scene once; after that, until the fight is won, its short line
    C.questScene = (st, enc, opt) => { const key = keyOf(enc, opt), dg = (C.ENCOUNTERS[enc] || {}).dungeon; if (!Q[key]) return null; const b = st.world.first || (st.world.first = {}), met = b[key];
      if (dg && (((st.world.dungeons || {})[dg] || {}).clears || met && (met.done || !Q[key].retry))) return null;   // a dungeon floor's belongs to the time before it is first beaten
      b[key] = { met: Math.max(1, st.world.day) }; return key + (met ? '_again' : ''); };
    // a dungeon's last words come after its last floor, the first time it is cleared, and belong to its mouth
    C.questAfterScene = (enc, opt, res, st) => { const E = C.ENCOUNTERS[enc], dg = E && E.dungeon, key = dg ? 'quest_dg_' + dg + '_1' : keyOf(enc, opt); if (!Q[key] || !Q[key].ends || !res || !res.won) return null;
      return dg && !(st && E.floor === C.DUNGEONS[dg].floors.length && st.world.dungeons[dg].clears === 1) ? null : key + '_won'; };
    { const ae0 = C.applyEncounterResult; C.applyEncounterResult = function (st, enc, opt, res) { const E = C.ENCOUNTERS[enc], out = ae0.apply(this, arguments), key = keyOf(enc, null);
        if (E && E.dungeon && Q[key] && res && res.won) (st.world.first || (st.world.first = {}))[key] = { met: Math.max(1, st.world.day), done: 1 }; return out; }; }
    // somebody who wore that faction's colors: now, before the union, or before leaving its ranks
    C.servedOnce = (st, f) => S.sworn(st) === f || ((C.union && C.union(st) || {}).former || {}).faction === f || ((st.factions || {}).history || []).some(x => x.faction === f && /left the ranks|that rank ended/.test(x.reason || ''));
    K.quest = quest; K.read = (st, X, lines) => read(st, X, lines, { n: 0, cast: new Set(), last: null, on: new Set() });   // the same words, for a scene that is no fight

    C.validateQuestScenes = function () {
      const p = [];
      Object.entries(Q).forEach(([key, X]) => { const M = D.maps[X.at], R = new Set((M.rocks || []).concat(M.voids || []).map(String)), open = t => !R.has(String(t)) && M.heights[t[1]] && M.heights[t[1]][t[0]] !== undefined;
        const n = C.encounterBuilds(X.enc, X.opt || null).builds.length, all = { from: [X.from], stand: X.stand || [], come: X.come || [], cast: X.cast.map(c => c.at), won: (X.won || []).map(c => c.at), out: Object.values(X.out || {}).filter(Boolean) };
        Object.entries(all).forEach(([k, L]) => L.forEach(t => { if (t && !open(t)) p.push(key + ': ' + k + ' tile ' + t + ' is blocked'); }));
        const P = M.spawns.P.slice(0, 6).map(String), first = X.cast.map(c => String(c.at)).concat((X.stand || []).filter(Boolean).map(String)); first.forEach((t, i) => { if (P.includes(t) || first.indexOf(t) !== i) p.push(key + ': two people on ' + t); });
        M.spawns.P.slice(0, 8).concat(M.spawns.E.slice(0, n)).forEach(t => { if (!open(t)) p.push(key + ': start tile ' + t + ' is blocked'); }); });
      return p;
    };

    quest('bandit_ford', { from: [3, 15], foes: { 0: { sex: 'm', race: 'human' } }, stand: [[7, 8], [8, 8], [8, 7]] }, `
* Three soldiers stand in the shallows. Their coats used to match. The one in front has a board with prices chalked on it.
! party
f0: War tax. It's all wrote down. So much a head, half for children, and the dog's free.
? Which war? | f0: The last one. We ain't been paid for it yet.
? You are not the Crown. | f0: No. The Crown don't stand in the cold in person.
? You ran away. | f0: We walked. We was too hungry to run.
f0: Eleven months' silver, they owe me. I worked out what that is in travelers. I was nearly done, too. I had a little farm picked out.
? Then stop here. Go and see it. | f0: With what? You ever bought a cow with nearly?
? Nobody is paying today. | f0: That's what my captain used to say. Word for word.
? You will not be needing a farm. | f0: Hells. And I was goin' to let the dog off.
won
* You wipe the board clean. Underneath the prices, in older chalk, is a drawing of a cow.
again
f0: There's a discount for regulars. No, there ain't. I just wanted to say it.`);

    quest('iceflow_ambush', { from: [8, 7], cast: [one('bait', 'Man in the snow', 'squire', 'm', [9, 6], 'left', { pose: 'lie' })], won: [one('bait', 'Man in the snow', 'squire', 'm', [9, 2], 'down')] }, `
* A man lies across the road in the snow with one arm out. "Help," he says. "Oh, help." He does not sound very sure of it.
! party
bait: You're meant to lean over.
? Are you hurt? | bait: No, but it's nice of you. That's what makes it so hard.
? This is an ambush. | bait: Shh! They can hear you! They're only behind them rocks!
? We could just step on you. | bait: People do. You'd be surprised. I've a bruise like a horseshoe.
bait: Four winters I've been the bait. I said, can I be a rock one time? They said, you ain't got the face for a rock. Look, they don't like the cold any more'n you do.
bait: Keep on your feet a bit, and they'll lose heart. I didn't tell you that.
* He puts two fingers in his mouth and whistles. "Sorry," he says, and lies down again.
won
! focus bait
* The rocks are empty. The man in the snow has got up, and is standing very still beside them, with his arms tucked in, being one.
again
bait: Oh, not you again. I felt awful about it. Help. Help.`);

    quest('marches_defence', { from: [6, 13], foes: { 0: { sex: 'm', race: 'human' } }, come: [[10, 3], [9, 2], [11, 2]], cast: [one('hand', 'Farmhand', 'squire', 'f', [9, 8], 'up', { portrait: 'cleric' }), one('v1', 'A farmer', 'scout', 'm', [7, 9], 'down'), one('v2', 'A farmer', 'acolyte', 'f', [8, 10], 'down')], out: { hand: [6, 11], v1: [4, 13], v2: [5, 13] } }, `
* The wall is old and the gate will not close. A broad, grey-haired woman is standing in the gap with a hay fork. Behind her, people are carrying beds.
! party
hand: I'm the gate.
? Who put you here? | hand: Nobody. There was a hole, and I was nearest.
? Where are the soldiers? | hand: That's what we've all been sayin'.
? You will not last a minute. | hand: No. But it's a minute. Me husband walks slow.
! exit v1 5,11
! exit v2 6,11
* Dust is coming up the road, and there are horns in it.
! come
f0: That gate shut?
hand: Yes!
? Go and help your husband. We are the gate now. | hand: You've to stand in the middle. Don't let 'em round the side.
? Hold this ground. Nothing else matters. | hand: That's what I said. I just said it shorter.
? Keep the fork. | hand: I was goin' to. Thirty years I've had this fork.
won
* The gate still will not close. By evening, somebody has hung a hay fork over it.
again
* [Farm][hand][:] You came back! I kept your place. I've only got a little bit stabbed.`);

    quest('felled_grove', { opt: 'help_crown', from: [4, 11], foes: { 0: { sex: 'f', race: 'wood_elf', show: 'Warden' } }, stand: [[5, 7], [3, 7], [7, 7]] }, `
* The stumps go on and on, pale as plates. Three Wardens stand among them. One is laying her hand on each stump and saying a word. She does not stop when she sees you.
! party
f0: I am nearly finished. There are two hundred and six.
? What are you saying to them? | f0: Their names. You did not ask them, so I thought someone should.
? The loggers have a right to work. | f0: They have a paper. I have read it. It is made of one of these.
? They are only trees. | f0: Yes. And you are only the people who are standing here.
f0: I do not hate them. They have children, and it is a cold country. But if I step aside for this grove, then I have told them how it is done.
won
* The saws start again before you are out of hearing. You find that you are counting.
again
f0: You have come back for the rest. I had hoped that you were only lost.`);

    quest('felled_grove', { opt: 'help_wardens', from: [4, 11], foes: { 0: { sex: 'm', race: 'human' } }, stand: [[5, 7], [3, 7], [7, 7]], cast: [one('logger', 'A logger', 'squire', 'm', [8, 9], 'down')] }, `
* The stumps go on and on, pale as plates. The loggers have gone to stand behind their cart. Three Crown soldiers stand between it and you, looking cold.
! party
f0: Evenin'. Before you start, I know. I've a garden, meself.
? Then take them home. | f0: I'd love to. I've orders, and the orders ain't got a garden.
? The cutting stops today. | f0: It might. Then there's another lot tomorrow, with a worse sergeant.
? You picked a bad forest. | f0: I didn't pick it. It was this or the coast.
f0: That's a roof, that one. That's a cradle. That big one's a boat. That's how I do it. I look at 'em and I think of what they'll be. It don't work as well as it did.
won
* The loggers leave the saws behind. By spring, something has put a leaf through the handle of one.
again
f0: I thought you might. I'd have thought less of you, tell the truth.`);

    quest('grey_grove', { from: [4, 11], on: true, cast: [one('warden', 'Warden', 'warden', 'f', [2, 9], 'up', { race: 'wood_elf' })], won: [one('warden', 'Warden', 'warden', 'f', [2, 9], 'up', { race: 'wood_elf', off: true }), { id: 'bear', name: 'Old Honey', primary: 'cave_bear', team: 'E', at: [3, 6], pose: 'lie' }] }, `
* Nothing is growing between the stumps. A Warden stands at the edge of them and will not put her foot over the line. Grey shapes are moving, out in the middle.
! party
warden: That was Old Honey. She used to come to the fires for the crusts. My daughter rode on her.
? Is there nothing left of her? | warden: She still comes when I call. That is the worst of it. I have stopped calling.
? How long has she been grey? | warden: Since the cutting. It came up where the roots died.
? You should have done this yourself. | warden: Yes. I have stood here for three mornings, being about to.
warden: She has a white mark under the chin. She likes it there. If you are near enough, at the end.
won
! enter warden 2,7 from 2,9
! face warden bear
! look bear
* The Warden steps over the line. She has a crust in her hand. She sits down beside the bear for a while, and nobody hurries her.
again
warden: She let you go. I think that she remembered something.`);

    quest('forge_trial', { from: [4, 11], on: true, props: { '2,10': 'E' }, cast: [one('examiner', 'Examiner', 'acolyte', 'f', [1, 10], 'right', { race: 'dwarf', portrait: 'enchanter' })], won: [one('examiner', 'Examiner', 'acolyte', 'f', [1, 10], 'right', { race: 'dwarf', portrait: 'enchanter' })] }, `
* The forge floor is as wide as a market, with the fire in the middle of it. A Guild examiner sits at a small desk, well back from the heat. She does not look up.
! party
examiner: Name. Next of kin. Sign for the burns.
? What burns? | examiner: That is the spirit.
? What do we have to do? | examiner: Stand in the middle. There are three of my staff who would prefer you did not.
? This is a waste of time. | examiner: Everyone says so. The ones who say it lying down get a discount.
examiner: The Guild does not care whether you can fight. Anybody can fight. We wish to know whether you will walk toward something hot because you said that you would. That is what a contract is. Everything else is ink.
! focus f0
* The three at the forge put down their tea.
won
examiner: Passed. Mind the floor. You are smoking a little, on the left.
again
examiner: Second attempt. The form is shorter. You have already told us about your mother.`);

    quest('heartwood_poachers', { from: [5, 15], foes: { 0: { sex: 'm', race: 'human', pose: 'hang' } }, stand: [[7, 11], [9, 11], [9, 12]], on: [0], come: [[12, 10], [12, 11]] }, `
* There are snares all along the trail. In the last one, upside down and turning slowly, hangs a poacher.
! party
f0: Cut me down, and I'll rob you proper.
? [Cut him down.] | f0: Ow. Ta. Hang on, it's all gone to me head.
? Is that your own snare? | f0: It's a good snare. That's all I'll say. That's a very good snare.
? We will leave you there. | f0: You would, an' all. Lads! Lads! They're the other kind!
! pose f0
! come
* Two more come out of the ferns with a ladder. They look at you, and then at the ladder, and then they put it down.
! focus f0
f0: Right. Nobody saw that. So there's only the one thing for it, ain't there? It's nothin' personal. It's me reputation.
won
* You cut the rest of the snares. In one of them is a young hare, unhurt and very angry. It kicks you on its way out.
again
f0: Mind the third tree. No, the third. I ain't doin' that again.`);

    quest('hollow_deep', { from: [4, 11], foes: { 0: { sex: 'f', race: 'dwarf' }, 2: { race: 'dwarf' } }, stand: [[4, 8], [2, 7], [5, 7]] }, `
* The old delve has curtains. Somebody has swept it. Three people sit round a pot, and the biggest of them has a pick across her knees.
! party
f0: You are from the Hold. You have come about the rent.
? We have come to ask you to leave. | f0: That was politely said. No.
? The Hold wants it cleared. | f0: They left it. Sixty years, and not a lamp. We put up a shelf.
? You can walk out, or not. | f0: I have been offered that before. It was winter then, too.
f2: Tell them about the knocking.
f0: It is pipes.
f2: There are no pipes! It is under us. We put the beds on top of the door, and it knocks at night, and we knock back so that it will think we are more.
? Then come away from it. | f0: To where? There is always something under the bed. Here, at least, there is a bed.
? What is down there? | f0: I do not know. I sleep better for it.
? You chose badly. | f0: We did not choose. This was what was left.
won
* It is very quiet. You are nearly at the stairs when something below the floor knocks, twice, and waits.
again
f0: Wipe your feet. Then we will do it again.`);

    quest('thornfield_camp', { from: [5, 13], foes: { 0: { sex: 'm', race: 'human' } }, stand: [[8, 10]], props: { '9,10': 'f' }, cast: [one('elder', 'Prisoner', 'druid', 'f', [8, 9], 'down', { race: 'wood_elf', portrait: 'cleric' })], out: { elder: [5, 9] }, won: [one('elder', 'Prisoner', 'druid', 'f', [8, 9], 'down', { race: 'wood_elf', portrait: 'cleric' })] }, `
* The thorns are burnt back round a ring of tents. Just outside, by the cooking fire, a very old elf is tied up. She is telling a raider how to cook.
! party
elder: You have put the salt in first. I have been watching you put the salt in first for nine days.
f0: Please stop talkin'.
? Are you all right, grandmother? | elder: I am four hundred years old, and I am being fed by that.
? Let her go. | f0: I've tried! She won't! She says she ain't finished!
? We could come back later. | f0: No, no. Stay. Stay and have some of it.
f0: We only took her for the ransom. I sent the letter, and they sent one back. It just said, "Good luck."
elder: They burned the thorn-blossom. It was older than I am. They did it to see farther. So, young people, if you would run through the middle of this camp and knock over as much as possible, I should enjoy it very much.
won
! walk elder 8,10
* She steps out of the ropes. They do not seem to have been tied for some time. She tastes the stew, and throws it on the fire.
again
elder: You favored the left. So does he. Go round him by the soup.`);

    quest('river_watch', { from: [10, 8], foes: { 0: { sex: 'm', race: 'human', show: 'Sergeant' } }, stand: [[12, 3]] }, `
* The flag on the tower has been up so long that it is only a pole with a stain. A sergeant in rusted mail salutes you from the gate. His hand is shaking.
! party
f0: You are the relief.
? No. I am sorry. | f0: No? …No. You have not got the hats.
? You stopped taking orders. | f0: We did not stop taking them. They stopped coming.
? Nobody is coming for you. | f0: They are late. That is all. It is a bad road.
f0: One winter, they told us. Hold the tower for one winter, and let nobody through without the word. That was nine winters ago. I have buried four. I did it with honors. I had to play the horn myself, and I cannot play it.
? You have done enough. Stand down. | f0: That is the right order. Oh, that is the right one. But you have not got the word.
? What is the word? | f0: I do not remember. I have been hoping that you would say it.
? Then you are only bandits. | f0: We have kept the list! Every night! Bowman! Read them the list!
* Behind him, in the tower, they are forming up. There are far too few of them, and they leave gaps for the others.
won
* Somebody has cut nine notches in the gatepost, and begun a tenth. Below them is written, very small: "ASK WHAT THE WORD WAS."
again
f0: Halt! Are you the relief?`);

    quest('mosswood_camp', { from: [0, 11], foes: { 0: { sex: 'm', race: 'human' } }, stand: [[5, 8], [7, 8], [6, 7]], props: { '8,8': '3', '8,10': '4' } }, `
* Under the moss there is a market. There are hides, antlers, a whole stuffed bear, and a great many people who stop talking when you come in.
! party
f0: Come in, come in! Everythin's fresh! Well, it's dead. But it's only just dead!
? Where did it all come from? | f0: It fell off a tree.
? This is Warden game. | f0: You see a name on it?
? How much for the lot? | f0: Oh, I like you. I do hope you ain't about to spoil it.
* A hunting bird in a cage behind him looks at you. It has a green ribbon on its leg, with a name sewn on it.
f0: That one's not for sale. He come with the last Warden. He just sits there, lookin' at the door. I feed him and everythin'. I don't know what he wants.
? You know what he wants. | f0: …Yeah. Well. He ain't comin'.
? Open the cage. | f0: See, now you're spoilin' it.
? You will be in there next. | f0: I'd not fit. Would I? Lads!
won
* You open the cage. The bird walks to the door and looks out for a long time. Then it goes, very low and very fast, as if it knew exactly where.
again
f0: Back for the sale? It's all half price! It was all your stuff!`);

    quest('ashen_obelisk', { from: [3, 11], foes: { 0: { sex: 'f', race: 'orc', show: 'Adept' }, 1: { sex: 'm', race: 'orc' } }, stand: [[5, 4], [6, 4], [7, 4]], props: { '8,4': 'left_behind' }, time: 'Evening' }, `
* The black stone hums. Three people are sitting in front of it with their shoes off, holding hands. There is a row of small things on the ground: a ring, a spoon, a thimble.
! party
f0: Shh. It is in a good mood.
? What is it? | f0: It is a friend. It is the only one who remembers all of it.
? It is a stone. | f1: That is what we said! At first!
? It is using you. | f0: Of course it is. Nobody else was.
f0: You give it something you love, and it keeps it. And then you do not have to miss it any more. I gave it my brother. I have his coat here. I know that it is his, because I wrote it on the label.
? Do you remember his face? | f0: Whose?
? Step away from it. | f0: It does not like that tone. It has gone up a note. Can you hear?
? It can keep you, then. | f1: It says that it would like one of you.
* The humming stops. All three of them turn round together, and smile, like people who have just been told a name.
won
* You take the things away from the stone: the ring, the spoon, the thimble. It hums a little, and then it stops. None of you can think whose they were.
again
f0: It was asking after you.`);

    quest('rookwood_armoury', { from: [3, 15], foes: { 0: { sex: 'm', race: 'human' } }, stand: [[8, 10], [10, 9], [6, 9]] }, `
* The barn has three new locks and a bored sergeant. Through a gap in the boards you can see a great many long, straight things with a little hay on top.
! party
f0: Turnips.
? They are very long turnips. | f0: It's been a good year.
? We know what is in there. | f0: Then you know more'n I do. I've been told turnips.
? One of them has a point on it. | f0: Lads, who stacked it pointy end out?
f0: Look. I'm a tithe man. I count sacks. Then his lordship's man comes in the night with forty carts and says, you're a soldier now, Sergeant.
f0: And I said, who are we fightin'? And he says, that ain't been settled. I ain't slept right since.
? Then walk away. Who would know? | f0: He would. He's got it all wrote in a book, who's in and who's out. I'm in the book.
? Open the door. | f0: I can't. It'd be turnips everywhere.
? The side that loses gets hanged. | f0: I know it. I've been tryin' to work out which one I'm on.
won
* The third lock is the hardest. Just inside the door there is one sack, set apart, with a note on it. It really is turnips. The note says, "IN CASE ANYBODY LOOKS."
again
f0: Still turnips.`);

    quest('tithe_raiders', { from: [3, 15], foes: { 2: { show: 'Other Deserter', race: 'human' }, 0: { race: 'human' } }, stand: [[8, 10], [10, 9], [9, 11]], props: { '9,12': 'hay_cart' } }, `
* The barn doors stand open. Two soldiers in the rags of Crown coats are loading sacks onto a cart, and a third keeps taking one off again.
! party
f0: One. We said we'd leave 'em one. There's kids in Rivermeet.
f2: We said that yesterday!
? Leave it all, and nobody gets hurt. | f0: See? They think so too!
? That bread is not yours. | f2: It ain't yours neither. Nobody asked where you was when we was starvin'.
? Finish the argument. We can wait. | f0: It's been goin' on since spring, this has.
f0: It was only goin' to be the once. You get one cart, and you eat, and you think, well, that's done it, we're thieves now.
f0: So you might as well have the next one. It's ever so easy. There ought to be a step in it somewhere, and there ain't.
f2: They've seen our faces. Put the sack down.
won
* There is one sack by the door, set apart from the rest. Somebody has written "RIVERMEET" on it, and crossed it out, and written it again.
again
f0: We left two, that time. You'd have been proud.`);

    quest('gq_poachers', { from: [0, 11], foes: { 0: { race: 'dark_elf', sex: 'm' }, 1: { race: 'human', sex: 'm' }, 2: { race: 'human', sex: 'm' } }, stand: [[3, 6], [4, 7], [6, 7]], props: { '7,8': 'f' }, cast: [{ id: 'dog', name: 'Dog', primary: 'dire_wolf', team: 'P', at: [4, 8], face: 'left', wee: .5 }], out: { dog: [8, 7] }, won: [{ id: 'dog', name: 'Dog', primary: 'dire_wolf', team: 'P', at: [4, 8], face: 'left', wee: .5 }] }, `
* The poachers have a camp, a fire, and a line of hares. They also have a very old dog, which is lying on the biggest man's foot.
! party
f1: He ain't ours. He come over from the farm. I can't shift him.
? He likes you. | f1: He don't. He likes the hares. …He likes me a bit.
? Pack up and go. | f1: I would! I can't feel me foot!
? The village pays for what you take. | f2: And what's the village ever give us? Eh? Apart from the dog?
f2: Them hares belong to a lord who's never even been here. He's got a man for hares. And he don't even like hare. I asked the man.
? Then take it up with the lord. | f2: You can't eat a letter.
? It ends tonight. | f1: Somebody hold the dog, then. I don't want him upset.
? Move the dog. | f1: You move him. I've been tryin' since Tuesday.
won
* The dog has slept through all of it. When you leave, it gets up, sighs, and walks you as far as the ford. It clearly thinks that it has done well.
! walk dog 3,9
again
f1: Mind the dog!`);

    quest('gq_smugglers', { from: [5, 15], foes: { 0: { race: 'goblin' }, 1: { race: 'goblin', sex: 'm' } }, stand: [[9, 11], [7, 11]], props: { '6,11': '(' } }, `
* The old brewery has smoke in the chimney and a new sign, still wet. It says BEER. A large goblin stands under it with his arms folded.
! party
f1: We're a brewery.
? Lovely. What do you brew? | f1: Beer. …The brown one.
? Nobody has bought any. | f1: It's very exclusive.
? One of your casks just sneezed. | f1: That's the yeast.
f0: They know, don't they? I said it should've been a bakery. My aunt had a bakery. I could've talked about a bakery.
f1: Nobody knows nothin'. These people want a drink. Get 'em a drink.
f0: Of what?
? Nobody needs to be hurt over this. | f1: You ain't met who we work for.
? Open the cellar. | f1: It's full of beer. It's dangerous.
? We will have the brown one. | f1: …Right. Shut the door.
won
* There are forty casks in the cellar, and not a drop of beer in any of them. In the last one sits a very small old man with a cold. He was the yeast.
again
f1: We're a bakery.`);

    quest('gq_brigands', { from: [4, 11], foes: { 0: { sex: 'm', race: 'human' } }, stand: [[7, 5], [8, 4], [9, 5]], props: { '3,2': 'd', '6,5': 'Q', '8,5': 'Q' }, cast: [one('mother', 'A woman', 'cleric', 'f', [6, 7], 'up')], out: { mother: [9, 9] }, won: [one('mother', 'A woman', 'cleric', 'f', [7, 7], 'up')] }, `
* The road into Hobb's Reach has a pole across it. In front of the pole, by herself, stands a woman with a coil of rope over her arm.
! party
f0: Come on, love, we ain't got all day. What've you got to pay with?
mother: I've brought you your rope back.
? Come and stand with us. | mother: I'm all right here. I want him to have to look at me.
? Is this the man? | mother: I don't know. They all had hats on. It don't matter which.
? That is good rope. | mother: It is. It held.
f0: I don't know what she's talkin' about. We hang all sorts.
mother: He was nineteen. He had a brown coat. He told you it weren't your road.
* The brigand opens his mouth, and then closes it. You can see him remember the coat.
won
* She ties the pole to the back of her handcart with the rope, and she pulls it away down the road. She does not let anyone help.
! exit mother 10,9
again
mother: I never moved. I told him he'd have to go round me.`);

    quest('gq_moot_raiders', { map: 'muster_field', from: [3, 9], foes: { 0: { race: 'human' } }, stand: [[6, 3], [5, 2], [7, 2]], props: { '3,6': '{', '6,6': 'hay_cart' }, cast: [one('cook', 'Camp cook', 'squire', 'm', [5, 5], 'up', { portrait: 'scout' })], out: { cook: [1, 7] }, won: [one('cook', 'Camp cook', 'squire', 'm', [5, 6], 'down', { portrait: 'scout' })] }, `
* The supply carts stand in a ring in the trampled grass. A tall, thin man with a ladle stands in the gap, between a great many loaves and a great many raiders.
! party
cook: There's a queue!
? Are you on your own? | cook: The others went for help. I had somethin' on the boil.
? Come away from there. | cook: I can't! They'll have the bread!
? They do not look like people who queue. | cook: They will do.
f0: Three thousand mouths at that camp, and every one of 'em with a purse. What d'you think they'll pay for a loaf by Thursday? Out the way, cook. It's only business.
cook: A man put my name in a book here once. He said I was his. I've still got the page. So I ain't scared of you. You haven't even got a book.
won
cook: You can go to the front, if you like. Just this once.
again
cook: They only got the seeded ones. Nobody likes the seeded ones.`);

    return true;
  }
  if (!go()) { let n = 0; (function wait() { if (go()) return; if (++n < 600 && typeof setTimeout === 'function') setTimeout(wait, 25); })(); }
})();
