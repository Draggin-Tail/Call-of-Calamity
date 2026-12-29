/* The relic chapter's boss fights (design/relic_questlines.md, "Every resolution is a battle"; as built: design/boss_fights.md).
   The first: the Pilgrim's Well, where Brother Aldous becomes Oth-Merrow, told for a player who serves the Vigil. The chapter itself is not built, so
   it is played from the title menu with a party of its own (GAME_RELIC.play). boss.js holds the rules: a boss of forms, the healed, the beaten man.
   Loads after bosses.js, abilities.js and gear_tiers.js. Nothing here tells the player what the beaten Aldous is worth, but that Oth-Merrow hides him. */
(function () {
  const D = window.GAME_DATA; if (!D || !D.bosses) return;

  // ---- the ground: a grass hollow with a dry well at its head, ringed by the stones the road-healers left ----
  (function () {
    const W = 12, H = 14, heights = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => y === 0 ? 3 : y === 1 || x === 0 || x === W - 1 ? 2 : 1));
    const props = {}, put = (k, ...at) => at.forEach(([x, y]) => { props[x + ',' + y] = k; });
    for (const [x, y] of [[6, 3], [4, 3], [5, 2], [6, 2], [5, 4], [6, 4], [5, 3]]) heights[y][x] = 2; // the well's own step
    put('S', [2, 2], [9, 2], [1, 7], [10, 6], [2, 11], [9, 11]);
    put('L', [3, 1], [8, 1], [1, 4], [10, 9]);
    put('C', [0, 9], [11, 4]); put('d', [0, 5], [11, 8]); put('g', [5, 1], [6, 0]); put('U', [0, 12], [11, 12]); put('holy_well0', [5, 3]);
    const well = [5, 3], step = [[6, 3], [4, 3], [5, 2], [6, 2], [5, 4], [6, 4]], WARM = '255,176,90', left = { '3,3': 'left_behind', '7,3': 'left_behind', '4,2': 'left_behind', '3,4': 'left_behind', '7,2': 'left_behind' }; // the crutches and bandages of the healed: nothing stops at them
    D.maps.boss_pilgrims_well = { name: 'The Pilgrim\'s Well', theme: 'highland', asym: true, boss: true, heights, voids: [[0, 0], [11, 0], [0, 13], [11, 13]],
      rocks: Object.keys(props).map(k => k.split(',').map(Number)), props: Object.assign({}, props, left), paths: [[5, 13], [5, 12], [5, 11], [5, 10], [5, 9], [5, 8], [5, 7], [5, 6], [5, 5]],
      buildings: [{ kind: 'paving', tiles: step.concat([well]) }], mood: 'rgba(58,32,92,.26)', backdrop: { top: [34, 26, 62], low: [122, 70, 92], stars: 0 },
      glow: [[3, 1, 3.4, 3.2, WARM, .34], [8, 1, 3.4, 3.2, WARM, .34], [1, 4, 3.4, 3.2, WARM, .34], [10, 9, 2.6, 3.2, WARM, .34], [5, 3, 2.4, 3, '150,190,255', .3]],
      spawns: { P: [[4, 12], [5, 12], [6, 12], [7, 12], [4, 13], [5, 13], [6, 13], [7, 13]], E: [[5, 5], [4, 5], [6, 5], [7, 5], [3, 5], [5, 6], [4, 6], [6, 6]] } };
    D.maps.boss_pilgrims_well_night = Object.assign({}, D.maps.boss_pilgrims_well, { props: Object.assign({}, props, left, { '5,3': 'holy_well1' }), mood: 'rgba(14,20,66,.36)', backdrop: { top: [8, 11, 30], low: [30, 40, 72], stars: 1 } });
  })();

  // ---- the words ----
  const aldous = { id: 'aldous', name: 'Brother Aldous Wray', primary: 'cleric', sex: 'm', team: 'E' };
  const sabine = { id: 'sabine', name: 'Mother Sabine Corr', primary: 'cleric', sex: 'f', team: 'P' };
  const wren = { id: 'wren', name: 'Wren Holloway', primary: 'apprentice', sex: 'f', team: 'E' };
  const everard = { id: 'everard', name: 'Captain Everard Strake', primary: 'warrior', sex: 'm', team: 'E' };
  const dunmore = { id: 'dunmore', name: 'Dunmore the Hand', primary: 'blood_knight', sex: 'm', team: 'E' };
  const at = (who, xy, face, more) => Object.assign({}, who, { at: xy, face }, more || {});
  const crowd = [[2, 4], [9, 4], [1, 6], [10, 5], [3, 3], [8, 3], [2, 8], [9, 8]].map((xy, i) => ({ id: 'c' + i, name: i % 4 > 1 ? 'Herald Listener' : i % 2 ? 'Healed woman' : 'Healed man', sex: i % 2 ? 'f' : 'm',
    primary: ['squire', 'acolyte', 'scout', 'enchanter', 'warrior', 'squire', 'archer', 'cleric'][i], team: 'E', at: xy, face: xy[0] < 5 ? 'right' : 'left' }));
  const talk = (...opts) => ({ choose: opts.map((o, i) => Object.assign({ id: 't' + i }, o)), talk: true, who: 'p0' });

  const opening = party => ({ id: 'relic_well_open', map: 'boss_pilgrims_well', place: 'The Pilgrim\'s Well', time: 'Dusk',
    cast: party.map((b, i) => ({ id: 'p' + i, name: b.name, primary: b.primary, race: b.race, sex: b.sex, team: 'P', at: [5, 13], off: true }))
      .concat([at(sabine, [6, 13], 'up', { off: true }), at(aldous, [5, 5], 'down'), at(dunmore, [7, 5], 'down'), at(everard, [3, 5], 'down'), at(wren, [3, 9], 'down')], crowd),
    steps: [
      { narrate: 'The road ends at a dry well in a hollow that belongs to no one. Hundreds of people stand around it in the dusk, and not one of them is talking.' },
      { enter: 'p0', from: [5, 13], at: [5, 10], wait: false }, { wait: 260 }, { enter: 'sabine', from: [6, 13], at: [6, 10], wait: false }, { wait: 260 },
      { enter: 'p1', from: [5, 13], at: [4, 11], wait: false }, { wait: 260 }, { enter: 'p2', from: [5, 13], at: [6, 11], wait: false }, { wait: 260 }, { enter: 'p3', from: [5, 13], at: [5, 12], wait: false }, { wait: 260 },
      { enter: 'p4', from: [5, 13], at: [3, 11], wait: false }, { wait: 260 }, { enter: 'p5', from: [6, 13], at: [7, 11] },
      { say: 'sabine', text: 'Do not count them. Look at their faces.' },
      { narrate: 'Farmers, soldiers, a bride with the ribbons still in her hair. Every one of them has a small gray thumbprint on the brow.' },
      { face: 'p0', to: 'wren' }, { face: 'sabine', to: 'wren' }, { face: 'wren', to: 'p0' },
      { narrate: 'A girl of thirteen is sitting by the path. She has walked one foot open to the bone. She does not seem to have noticed.' },
      talk({ label: 'You are bleeding. Does it hurt?', then: [{ say: 'wren', text: 'No. Nothin\' does, since he healed me. Is it bad?' }] },
        { label: 'How long have you been walking?', then: [{ say: 'wren', text: 'Since he called. I were asleep, and then I weren\'t.' }] },
        { label: '[Walk past her.]', silent: true, then: [{ say: 'wren', text: 'He said you\'d come. He ain\'t angry.' }] }),
      { say: 'sabine', text: 'Wren Holloway. He took a fever out of her in the spring. Her mother wrote to us that the child no longer cries. She thought it a blessing.' },
      { say: 'sabine', text: 'My Watchers will hold the crowd back. These people are innocent, every one. If any of them come at you, put them down gently.' },
      { walk: 'p0', to: [5, 8] }, { face: 'p0', to: 'aldous' }, { walk: 'sabine', to: [6, 8] }, { face: 'sabine', to: 'aldous' }, { face: 'aldous', to: 'p0' },
      { say: 'aldous', text: 'You have come a long way on bad feet, all of you. Sit, please. There is room.' },
      { say: 'aldous', text: 'This is where I found it, you know. A dry well, and a wooden bowl at the bottom of it with water in. I thought: someone has been kind.' },
      { face: 'dunmore', to: 'aldous' }, { say: 'dunmore', text: 'They\'ve come to take it off you, Brother.' },
      { say: 'aldous', text: 'I know, Dunmore. They are frightened. So was I, once.' },
      { say: 'sabine', text: 'Aldous Wray. Every soul you have touched has forgotten how to weep. Put the bowl down.' },
      { say: 'aldous', text: 'And give it all back, Mother? The fevers, the rot, the dead sons? Look at them, then, and tell me which of them ought to hurt tonight.' },
      { narrate: 'He holds the bowl in both hands. His hands are shaking. The water in it is perfectly still.' },
      { choose: [{ id: 'man', label: 'Speak to the man, not the saint.', hint: 'Ask about the first one he could not save.' }, { id: 'bargain', label: 'Offer to carry the bowl in his place.', hint: 'He might simply hand it over.' },
        { id: 'force', label: 'Enough. Take it from him.', hint: 'His circle is ready for that.' }], text: 'Aldous waits for your answer.' },
      { say: 'aldous', text: 'Please do not hurt them. They will not feel it. I will.' },
      { narrate: 'Dunmore comes round the well with his blade out. Three of Sabine\'s Watchers meet him halfway, and they go down together among the crowd.' }] });
  const answers = {
    man: { lines: [{ who: 'p0', text: 'Who was the first one you could not save?' }, 'His mouth opens. For a moment there is no saint in his face at all, only a tired man on a bad road.',
      { who: 'aldous', text: 'I had nothing with me. Only my hands. I held on until morning, and it was not enough. It has never once been enough.' },
      'One of the healed, a big orc with straw still in his hair, takes a step toward you and stops. Then he sits down in the grass and covers his face.', { who: 'dunmore', text: 'That\'s done it. Get between them, damn you!' }] },
    bargain: { lines: [{ who: 'p0', text: 'Then let me carry it. You have carried it long enough.' }, { who: 'aldous', text: 'Would you? Could you heal more than I have? Say that you could.' },
      'He comes down from the well and holds it out. You put a hand to the rim. It is cold, and it drinks.', 'Something goes out of you and all your companions, as quick as a breath. The face in the water smiles. It is not his face.',
      { who: 'sabine', text: 'Let go of it! That was not Aldous asking!' }, { who: 'dunmore', text: 'Should\'ve let it finish. Take them.' }] },
    force: { lines: [{ who: 'p0', text: 'We are done talking. Put it down, or we take it.' }, { who: 'aldous', text: 'I forgive you for this.' }, { who: 'dunmore', text: 'He does. I bloody well don\'t.' }] } };

  const drink = { id: 'relic_well_drink', place: 'The Pilgrim\'s Well', time: 'Dusk', cast: [at(sabine, [5, 11], 'up')], steps: [
    { face: 'sabine', to: 'boss' },
    { narrate: 'Aldous goes down on one knee. Water is running over the rim of the bowl, far more of it than the bowl could ever hold.' },
    { say: 'boss', text: 'Enough. Please. I can hear them, all of them at once, and there are so many.' },
    { narrate: '"You have given it to everyone but yourself," says a kind voice. It comes from the water.' },
    { say: 'boss', text: 'I only wanted it to stop hurting.' },
    { narrate: '"I know," says the water. "Drink."' },
    { act: 'change', ms: 1300 },
    { say: 'boss', text: 'There. You see? There was never anything to be afraid of.' },
    { narrate: 'His smile does not move when he speaks. All around the hollow, the healed who had fallen get back to their feet.' },
    { say: 'sabine', text: 'That is not Aldous! Do not let it lay a hand on you!' }] };
  const cross = { id: 'relic_well_cross', place: 'The Pilgrim\'s Well', time: 'Nightfall', cast: [at(sabine, [5, 11], 'up')], steps: [
    { face: 'sabine', to: 'boss' },
    { narrate: 'The bowl slips out of his fingers and rings on the stones. It does not break. The smile goes out of his face like a lamp, and the man looks out of it.' },
    { say: 'boss', text: 'Oh. Oh, what have I... Get them away. Get them all away from the well!' },
    { narrate: 'Something sets one long blade of bone on the lip of the well, as carefully as a sick man getting out of bed. Then it sets down another.' },
    { act: 'change', ms: 1800 },
    { say: 'boss', text: 'Thank you, Aldous. You were the kindest door I ever opened.' },
    { narrate: 'It bends down over the old man, slides both blades under him, and lifts him as if he weighed no more than a coat.' },
    { act: 'carry', ms: 1700 }, { focus: 'aldous', ms: 900 },
    { narrate: 'It lays him on the grass behind the well, a long way from you, and folds his hands for him.' },
    { say: 'boss', text: 'There. Nobody will trouble you there.' }, { focus: 'boss', ms: 600 },
    { say: 'boss', text: 'And you, poor things. All that pain, and you carry it about as though it were yours. Hold still. I will be gentle.' },
    { say: 'sabine', text: 'Light keep us. Stand! All of you, stand!' }] };

  const ending = (party, lives) => ({ id: 'relic_well_end', map: 'boss_pilgrims_well_night', place: 'The Pilgrim\'s Well', time: 'Night',
    cast: party.map((b, i) => ({ id: 'p' + i, name: b.name, primary: b.primary, race: b.race, sex: b.sex, team: 'P', at: [[5, 7], [4, 9], [6, 9], [5, 10], [3, 10], [7, 10]][i], face: 'up' }))
      .concat([at(sabine, [7, 8], 'up'), at(wren, [3, 7], 'right'), at(everard, [8, 6], 'left')], lives ? [at(aldous, [5, 5], 'down')] : [], crowd),
    steps: [
      { narrate: 'Oth-Merrow folds up slowly, blade over blade, like hands at the end of a prayer. Then the well takes it back.' },
      { narrate: 'The ground shakes. Far down, something enormous turns over, and listens, and finds nothing left to listen for. It goes still.' },
      { say: 'sabine', text: 'What was that?' }, { narrate: 'Nobody answers her.' },
      { narrate: 'Then the crying starts. One voice, then ten, then the whole hollow, as hundreds of old hurts come home at once.' },
      { emote: 'wren', mark: '!' }, { say: 'wren', text: 'Me foot. It hurts. It hurts! And me da... me da\'s dead. He\'s been dead since the winter, and I never... I never even...' },
      { walk: 'p0', to: [4, 7] }, { face: 'p0', to: 'wren' }, { face: 'wren', to: 'p0' },
      { narrate: 'You put a hand to her brow. The thumbprint is gone. She is burning: the fever has come back with all the rest.' },
      talk({ label: 'Hold on to me. Cry as long as you need to.', then: [{ say: 'wren', text: 'Don\'t let go. Don\'t you let go.' }] },
        { label: 'It will hurt, and you will live.', then: [{ say: 'wren', text: 'You promise? Say it again, then.' }] },
        { label: '[Sit down beside her and say nothing.]', silent: true, then: [{ narrate: 'She takes hold of your sleeve and does not let it go.' }] }),
      { face: 'sabine', to: 'everard' }, { say: 'everard', text: 'I gave my sword to any man in a gray robe who asked me for it. Gods\' teeth. I remember every one of them.' },
      { narrate: 'His hand comes away from his side red. It is the wound Aldous took from him, as fresh as the day it was given.' },
      { say: 'sabine', text: 'Lie down, Captain. Lie down and let me work. I have done this without a bowl for thirty years.' }]
      .concat(lives ? [
        { walk: 'p0', to: [5, 6] }, { face: 'p0', to: 'aldous' }, { face: 'aldous', to: 'p0' },
        { say: 'aldous', text: 'They are all crying. I did that. I took it away from them, and it was never mine to take.' },
        { say: 'aldous', text: 'I remember all of it. Every face. I should like you to decide what happens now, because I do not think I ought to be trusted with it.' },
        { choose: [{ id: 'spare', label: 'You will live with it.' }, { id: 'end', label: 'End it here.' }], text: 'Aldous does not look away.' }]
        : [{ walk: 'p0', to: [5, 6] }, { narrate: 'Aldous lies behind the well with his hands folded, where it put him and you found him. There is no smile on his face now. He looks like a man who has been let off work.' },
          { say: 'sabine', text: 'He could not have lifted a hand to stop you.' }, { say: 'sabine', text: 'I would have done the same. I shall have to think about that, some night when I cannot sleep.' }])
      .concat([{ narrate: 'Mother Sabine wraps the bowl in her cloak without letting it touch her skin.' },
        { say: 'sabine', text: 'This goes with us, and it goes covered. Help me with the wounded. All of them are wounded now.' },
        { narrate: 'You look into the water before she draws the cloth across. It shows you your own face, tired and hurt and nobody else\'s.' }]) });
  const fates = {
    spare: { lines: [{ who: 'p0', text: 'You will live. You will remember every one of them, and you will help them carry it.' }, { who: 'aldous', text: 'Yes. That is... yes. That is fair.' },
      'He goes on his hands and knees to the nearest of them, a woman holding her ribs, and asks her what her name is.', { who: 'sabine', text: 'The order wanted his head. The order was not here.' }] },
    end: { lines: [{ who: 'aldous', text: 'Thank you. No, do not be gentle about it. I have had enough of gentle.' }, 'You make it quick. The crying does not stop.', { who: 'sabine', text: 'Then it is done. I had thought I should feel more.' }],
      next: [{ exit: 'aldous' }] } };

  // ---- the fight ----
  const healed = (id, name, kind, sex, xy, hp, race, skills) => ({ id, name, kind, sex, race, skills, at: xy, hp: hp || 0.8, power: 0.6, healed: true });
  D.bosses.oth_merrow = {
    name: 'Brother Aldous Wray', class: 'cleric', map: 'boss_pilgrims_well', forms: true, slows: 0.08, scene: { well: { at: [5, 3], forms: [0, 2, 3] }, drop: { form: 2, prop: 'bowl_spilt' } }, recover: 1,
    testLevel: 40, partyLv: 40, testGear: 9, gear: 9, // everyone on the board is level 40, in gear of that level (user, 2026-12-28)
    // class, name, sex, race, passives, secondary (the user's pick, 2026-12-28)
    testParty: [['warlord', 'Brannock', 'm', , ['fortified', 'shield_brother'], 'warrior'], ['spellbow', 'Isla', 'f', , ['spell_primer', 'predator_instinct'], 'archer'], ['inquisitor', 'Oswin', 'm', , ['overflowing_grace', 'absolution'], 'cleric'],
      ['stormcaller', 'Corra', 'f', , ['fleet_mind', 'attunement'], 'wizard'], ['warden', 'Wynne', 'f', , ['bark_skin', 'thornhide'], 'druid'], ['assassin', 'Tamlin', 'm', , ['opportunist', 'predator_instinct'], 'rogue']],
    sky: { // the colour over the board, the sky behind it, and what colour the lanterns burn: dusk, a drowned light, a red night; the last if his hold is broken
      forms: [{ wash: [58, 32, 92, .26], top: [34, 26, 62], low: [122, 70, 92], stars: 0, moon: 0, tint: [255, 176, 90], glow: 1 }, { wash: [14, 58, 84, .38], top: [8, 20, 38], low: [34, 84, 100], stars: 0, moon: 0, tint: [120, 214, 240], glow: 1.15 },
        { wash: [78, 8, 24, .34], top: [16, 4, 14], low: [92, 18, 30], stars: 0, moon: 1, tint: [255, 84, 48], glow: 1.25 }],
      loose: { wash: [18, 24, 70, .36], top: [8, 11, 30], low: [30, 40, 72], stars: 1, moon: 0, tint: [255, 190, 110], glow: 1.2 } },
    breath: { hp: 0, mana: 0.5, fallen: 0, ready: true },   // what the party gets back at each scene
    rise: { turns: 4, hp: 0.4 },                     // the healed get up after this many of his turns
    hold: { power: 0.7 },                            // once the man it hid is dead its power falls to this
    lines: { loose: 'The healed sit down where they are, and weep.', cry: 'No. No, he was sleeping. I had only just got him to sleep.' },
    pour: { ability: 'boss_pour', need: 80, warn: 'The bowl begins to run over.', lands: 'The water comes down like a wall!' },
    still: { ability: 'boss_still', need: 80, shape: { type: 'disc', marks: 2 }, fx: { slow: 2 }, warn: 'Aldous holds the bowl out to you.', lands: 'It goes very quiet.' },
    wave: { ability: 'boss_wave', need: 80, shape: { type: 'lane', marks: 3, len: 8, pick: 'far' }, push: 2, warn: 'Water begins to run uphill, toward him.', lands: 'The tide comes in!' },
    drops: { ability: 'boss_drops', quick: 45, shape: { type: 'spots', marks: 4 }, warn: 'Water gathers overhead.', lands: 'The water falls.' },
    spill: { ability: 'boss_spill', quick: 45, shape: { type: 'stream', marks: 1, len: 8 }, warn: 'He tips the bowl.', lands: 'The water runs.' },
    knife: { ability: 'boss_knife', quick: 45, shape: { type: 'cross', marks: 1, len: 3 }, fx: { bleed: [2, 4] }, warn: 'Oth-Merrow draws both blades back, one over the other.', lands: 'The blades cross.' },
    spikes: { ability: 'boss_spikes', quick: 45, shape: { type: 'tri', marks: 3 }, warn: 'The ground creaks.', lands: 'Bone comes up through the grass.' },
    mercy: { ability: 'boss_mercy', need: 80, pose: 'special1', warn: 'Oth-Merrow lifts both blades and crosses them above its head.', lands: 'The blades open!' },
    hurt: { ability: 'boss_hurt', need: 80, pose: 'special2', warn: 'Oth-Merrow\'s ribs begin to open.', lands: 'The ribs stand open, and draw everything in!' },
    company: [ // no one with a name fights beside him (user, 2026-12-28); skills: blows only, so they come on instead of hanging back
      healed('man', 'Healed man', 'berserker', 'm', [6, 7], 0.8, 'orc', ['axe', 'reckless', 'rending', 'reaving_charge']),
      healed('woman', 'Healed woman', 'rogue', 'f', [4, 7], 0.9, 'goblin', ['backstab', 'cheap_shot', 'fan_knives'])],
    phases: [
      { name: 'Brother Aldous Wray', is: 'Healer', class: 'cleric', sex: 'm', hp: 2.2, power: 1.12, pace: 1.9, mv: 3, skills: ['boss_water', 'boss_touch'], plan: ['still'], quick: ['drops', 'spill'], rushEvery: 2 },
      { name: 'Brother Aldous, possessed', is: 'Possessed', class: 'cleric', sex: 'm', hp: 4.4, power: 1.08, pace: 2.2, mv: 4, skills: ['boss_touch'], plan: ['pour', 'wave'], quick: ['drops', 'spill'], rushEvery: 2, marks: 3,
        falls: 'Aldous falls to one knee.', scene: drink },
      { name: 'Oth-Merrow, the Kind Knife', is: 'Demon', class: 'barrow_king', skin: 'oth_merrow', size: 3, hp: 2.1, power: 0.98, pace: 2.3, mv: 4, skills: ['boss_reap', 'boss_pity'], plan: ['mercy', 'hurt'], quick: ['knife', 'spikes'], rushEvery: 2, marks: 3,
        falls: 'The bowl slips from his fingers.', scene: cross, leaves: { id: 'aldous', name: 'Brother Aldous Wray', class: 'cleric', sex: 'm', hp: 2, left: 0.8, hide: [6, 1] } }],
    react: { ability: 'boss_fold', near: 1, say: 'Something answers the blow.' }
  };

  // One of these for each fight: { boss, opening(party), answers, ending(party, how it went), fates, twist(how) -> { without, wounded, positions } }.
  const F = {}, R = window.GAME_RELIC = { opening, answers, ending, fates, fights: F };
  F.oth_merrow = { boss: 'oth_merrow', opening, answers, ending: (party, w) => ending(party, w.lives), fates, first: 'man', guest: 'aldous',
    // `man` leaves one of the healed out, `bargain` brings Aldous down to you but costs the party a fifth of its health, `force` meets them all.
    twist: how => how === 'man' ? { without: ['man'] } : how === 'bargain' ? { wounded: 0.8, positions: [[5, 9]] } : {} };
  R.party = id => { const def = D.bosses[id || 'oth_merrow'], L = window.GAME_LOADOUT;
    return def.testParty.map(([primary, name, sex, race, passives, secondary], i) => ({ id: 'r' + i, primary, secondary: secondary || null, name, sex, race: race || 'human', level: def.partyLv, passives: passives || [], gear: D.gearTiers.tierGear(L.defaultGear(primary), def.testGear) })); };
  // The battle after an answer.
  R.spec = (how, party, id) => {
    const Q = F[id || 'oth_merrow'], T = Q.twist(how), s = window.BOSS.fight(Q.boss, party || R.party(Q.boss), T.without ? { without: T.without } : {});
    if (T.positions) s.positions = { E: T.positions.concat(D.maps[s.map].spawns.E) };
    if (T.wounded) s.wounded = T.wounded;
    return s;
  };
  // Opening, fight, ending. done({ won, how, lives, loose, fate }): lives, the one who could be saved; loose, the being's hold was broken.
  R.play = (done, id) => {
    const Q = F[id || 'oth_merrow'], party = R.party(Q.boss), B = window.Battle;
    B.scene(Q.opening(party), { onChoose: a => Q.answers[a], onDone: how => { how = how || Q.first;
      B.start(Object.assign(R.spec(how, party, Q.boss), { hideOverlay: true, onEnd: res => {
        const g = (res.guests || []).find(x => x.id === Q.guest), st = window.BOSS.state(), w = { how, lives: !!(g && g.alive), loose: !!(st && st.loose) };
        if (!res.won) return done({ won: false, how });
        const sc = Q.ending(party, w), asks = sc.steps.some(q => q.choose && !q.talk);
        B.scene(sc, { onChoose: a => Q.fates[a], onDone: fate => done(Object.assign({ won: true, fate: asks ? fate || Object.keys(Q.fates)[0] : null }, w)) }); } })); } }); };
})();
