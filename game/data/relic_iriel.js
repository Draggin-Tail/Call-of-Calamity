/* The relic chapter's second boss fight (design/boss_fights.md): the ruin of Harrowmere, where Seraphine Dawnmere becomes Iriel, told for a player who
   serves the Heralds. relic_fights.js plays it, boss.js holds its rules (the lamp-pillars, the beams, the false dawn). Loads after relic_fights.js.
   Nothing here tells the player what the pillars or Maelle are worth. */
(function () {
  const D = window.GAME_DATA, R = window.GAME_RELIC; if (!R) return;

  // ---- the ground: the old market square of a town that burned, its lamplighter's steps in the middle and four lamp-pillars round it ----
  const LAMPS = [[3, 3], [9, 3], [2, 8], [10, 8]];
  (function () {
    const W = 13, H = 14, heights = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => y === 0 ? 3 : y === 1 || x === 0 || x === W - 1 ? 2 : 1));
    const props = {}, put = (k, ...at) => at.forEach(([x, y]) => { props[x + ',' + y] = k; }), step = [[6, 4], [5, 4], [7, 4], [5, 3], [6, 3], [5, 5], [6, 5]];
    for (const [x, y] of step) heights[y][x] = 2; // the steps are all that is left of the lamplighter's house
    put('p', [4, 6], [8, 6], [3, 11]); put('ruin_door', [2, 1]); put('ruin_corner', [10, 1]); put('N', [6, 1], [9, 11]); put('d', [0, 4]); put('ruin_heap', [12, 5], [0, 11]);
    put('g', [2, 9], [1, 11], [11, 10], [11, 12], [1, 9]); put('b', [1, 6], [11, 6]); put('ruin_hearth', [4, 1]); put('U', [12, 12]);
    const base = { name: 'The Ruin of Harrowmere', theme: 'ruins', asym: true, boss: true, heights, voids: [[0, 0], [12, 0], [0, 13], [12, 13], [0, 7], [0, 8], [12, 8], [12, 9]],
      rocks: Object.keys(props).map(k => k.split(',').map(Number)), props, paths: [[6, 13], [6, 12], [6, 11], [6, 10], [6, 9], [6, 8], [6, 7], [5, 7], [7, 7], [6, 6]],
      buildings: [{ kind: 'paving', tiles: step }], mood: 'rgba(96,40,66,.32)', backdrop: { top: [38, 26, 58], low: [122, 62, 58], stars: 0 }, glow: [[6, 4, 2.2, 3, '255,205,120', .34]],
      spawns: { P: [[4, 12], [5, 12], [6, 12], [7, 12], [8, 12], [5, 13], [6, 13], [7, 13]], E: [[6, 4], [5, 4], [7, 4], [5, 5], [6, 5], [4, 5], [7, 5], [6, 6]] } };
    D.maps.boss_harrowmere = base;
    D.maps.boss_harrowmere_night = Object.assign({}, base, { mood: 'rgba(10,18,66,.44)', backdrop: { top: [6, 9, 26], low: [20, 26, 54], stars: 1 },
      glow: [[3, 9, 1, 2.2, '255,176,90', .34], [9, 9, 1, 2.2, '255,176,90', .3], [2, 5, 1, 2, '255,176,90', .3], [10, 5, 1, 2, '255,176,90', .3], [6, 4, 2.2, 1.6, '150,180,255', .25]] });
  })();

  // ---- the words ----
  const seraphine = { id: 'seraphine', name: 'Seraphine Dawnmere', primary: 'cleric', sex: 'f', team: 'E' };
  const rhys = { id: 'rhys', name: 'Captain Rhys Haldane', primary: 'paladin', sex: 'm', team: 'E' };
  const maelle = { id: 'maelle', name: 'Maelle Orrin', primary: 'acolyte', sex: 'f', team: 'E' };
  const dunmore = { id: 'dunmore', name: 'Dunmore the Hand', primary: 'blood_knight', sex: 'm', team: 'P' };
  const at = (who, xy, face, more) => Object.assign({}, who, { at: xy, face }, more || {});
  const pilgrims = [[2, 4], [10, 4], [1, 10], [11, 9], [3, 2], [9, 2], [2, 6], [10, 6]].map((xy, i) => ({ id: 'c' + i, name: ['Pilgrim', 'Lamp-bearer', 'Vigil Pilgrim'][i % 3], sex: i % 3 === 1 ? 'f' : i % 3 === 2 ? 'm' : i % 2 ? 'f' : 'm',
    race: i % 3 === 2 ? 'dwarf' : 'human', primary: ['squire', 'acolyte', 'squire', 'scout', 'acolyte', 'apprentice', 'scout', 'acolyte'][i], team: 'E', at: xy, face: xy[0] < 6 ? 'right' : 'left' }));
  const pillars = LAMPS.map((xy, i) => ({ id: 'l' + i, name: 'Lamp-Pillar', primary: 'squire', obj: 'lamp', unlit: true, team: 'E', at: xy }));
  const talk = (...opts) => ({ choose: opts.map((o, i) => Object.assign({ id: 't' + i }, o)), talk: true, who: 'p0' });
  const come = (id, x, to) => [{ enter: id, from: [x, 13], at: to, wait: false }, { wait: 260 }];

  const opening = party => ({ id: 'relic_dawn_open', map: 'boss_harrowmere', place: 'Harrowmere', time: 'Dusk',
    cast: party.map((b, i) => ({ id: 'p' + i, name: b.name, primary: b.primary, race: b.race, sex: b.sex, team: 'P', at: [6, 13], off: true }))
      .concat([at(dunmore, [7, 13], 'up', { off: true }), at(seraphine, [6, 4], 'down'), at(rhys, [7, 5], 'down'), at(maelle, [3, 9], 'down'),
        { id: 'guard', name: 'Vigil Sentinel', primary: 'warrior', race: 'human', sex: 'f', team: 'E', at: [4, 5], face: 'down' }], pilgrims, pillars),
    steps: [
      { narrate: 'Harrowmere burned thirty years ago tonight. Thousands of pilgrims are standing in what is left of it, with candles in their hands, and every one of them is smiling.' }]
      .concat(come('p0', 6, [6, 10]), come('dunmore', 7, [7, 10]), come('p1', 6, [5, 11]), come('p2', 7, [7, 11]), come('p3', 6, [6, 12]), come('p4', 5, [4, 11]), [{ enter: 'p5', from: [7, 13], at: [8, 11] }], [
      { say: 'dunmore', text: 'Heads down. We\'re pilgrims till I say different.' },
      { say: 'dunmore', text: 'Hear that? A graveyard full of folk, and not one of the poor bastards crying.' },
      { face: 'p0', to: 'maelle' }, { face: 'maelle', to: 'p0' },
      { narrate: 'At the edge of the square a woman sits beside a small new grave. The earth on it is still dark. She is laughing.' },
      talk({ label: 'Whose grave is it?', then: [{ say: 'maelle', text: 'Me lad\'s. Jem. Nineteen, he were. Six days, now. Ain\'t it daft? I can\'t stop.' }] },
        { label: 'Are you all right?', then: [{ say: 'maelle', text: 'I\'m that happy I could burst. I hate it. I hate it, and I can\'t stop.' }] },
        { label: '[Put a hand on her shoulder.]', silent: true, then: [{ say: 'maelle', text: 'Don\'t, love. Please. I\'ll only laugh at you.' }] }),
      { face: 'dunmore', to: 'p0' }, { say: 'dunmore', text: 'Maelle Orrin. Her son died on their road, and they\'ve took the mourning off her. That\'s what that lamp does.' },
      { say: 'dunmore', text: 'Now. You\'ve got old Quarrie\'s page in your coat, the one he was told to burn. And Haldane\'s sick of all this. He\'ll stand aside, if you swear the pilgrims come to no harm. Or there\'s my way.' },
      { walk: 'p0', to: [6, 7] }, { face: 'p0', to: 'seraphine' }, { walk: 'dunmore', to: [7, 8] }, { face: 'dunmore', to: 'seraphine' }, { face: 'seraphine', to: 'p0' },
      { say: 'seraphine', text: 'You came in by the south road. It is the prettiest way, or it was. Good evening, friends. I am so glad you are here.' },
      { face: 'rhys', to: 'seraphine' }, { say: 'rhys', text: 'My lady, those are Heralds.' },
      { say: 'seraphine', text: 'They are people who have been standing in the cold, Captain. They may stand by the lamp like anyone else.' },
      { say: 'seraphine', text: 'I was twelve. I had this in my hand, on the last round of the evening, when the ground opened and took everyone I knew. I walked out of the ashes with it, and it has never gone out. And do you know, I have not wept for them once?' },
      { narrate: 'She says it proudly, the way another woman might tell you she had never been ill.' },
      { say: 'dunmore', text: 'Put it out, Lamplighter.' },
      { say: 'seraphine', text: 'Oh, no. There will be no more nights like that one. After tonight there will be no more nights.' },
      { narrate: 'The flame in the lamp is leaning toward you. There is no wind.' },
      { choose: [{ id: 'record', label: 'Show her the page she wanted burned.', hint: 'Someone was seen in this square, the night before.' }, { id: 'bargain', label: 'Call on Captain Haldane.', hint: 'He wants your word about the pilgrims.' },
        { id: 'force', label: 'Enough. Put out her light.', hint: 'Her guard is ready for that.' }], text: 'Seraphine waits, smiling, for your answer.' },
      { narrate: 'The sun goes down behind the ruin. The pilgrims are drawing back from the square. Round the square, the four great lamp-pillars stand dark.' }]) });
  const answers = {
    record: { lines: [{ who: 'p0', text: 'The night before it burned, a bright stranger stood in this square. The children followed it, singing. Your own chronicler wrote it down.' },
      'The lamp gutters. For the length of a breath there is a girl of twelve standing on those steps, with soot on her face.',
      { who: 'seraphine', text: 'It came to save them. It came, and it was too late. That is all that means. That is all it can mean!' },
      'One of the Sentinels looks at her, and at the lamp. Then she lays her spear down on the stones and walks away into the crowd. The Captain does not call her back. He turns to the pilgrims, and begins to herd them out of the square.', { who: 'dunmore', text: 'Well, that\'s one. The rest\'ll want hitting.' }] },
    bargain: { lines: [{ who: 'p0', text: 'Captain. No pilgrim will be harmed. You have my word.' }, { who: 'rhys', text: 'Then may I be forgiven for it. My lady, I have followed you gladly, but I will not help you do this. Come away from the lamp.' },
      { who: 'seraphine', text: 'Oh, Rhys. You are only tired. Look here.' },
      'She lifts the lamp. It is like the door of a furnace opening. When you can see again your hands are blistered, and the Captain is on his knees with his arm across his eyes. One of his Sentinels drops his shield and runs to him.', { who: 'dunmore', text: 'One sword less! Move, damn you, before she does it twice!' }] },
    force: { lines: [{ who: 'p0', text: 'We did not come here to talk.' }, { who: 'seraphine', text: 'No. People so seldom do. I will be glad with you afterwards.' }, { who: 'rhys', text: 'Shields! Get those pilgrims back behind the wall!' }] } };

  const kindle = { id: 'relic_dawn_kindle', place: 'Harrowmere', time: 'Nightfall', cast: [at(dunmore, [6, 12], 'up')], steps: [
    { face: 'dunmore', to: 'boss' },
    { narrate: 'Seraphine is down on her hands and knees. She has skinned both elbows to keep the lamp from touching the ground.' },
    { say: 'boss', text: 'I can hear them. My father. Everyone. They are calling out, and I cannot... I never could make out the words.' },
    { narrate: '"Then do not listen," says the flame. It has a lovely voice, as clear as a bell on a cold morning. "Look at me instead."' },
    { say: 'boss', text: 'You promised me there would be no more nights.' },
    { narrate: '"Raise the lamp," says the light, "and there never will be."' },
    { act: 'change', ms: 1400 },
    { say: 'boss', text: 'Oh! Oh, but it is so simple! Why is everybody crying?' },
    { narrate: 'Nobody is crying. Half of her face has come away like old plaster, and floats beside her. What is underneath is gold, and smiling.' },
    { say: 'dunmore', text: 'That ain\'t her. Gods\' teeth. Don\'t look straight at it!' }] };
  const dawn = { id: 'relic_dawn_break', place: 'Harrowmere', time: 'Midnight', cast: [at(dunmore, [6, 12], 'up'), at(maelle, [3, 9], 'right')], steps: [
    { face: 'dunmore', to: 'boss' },
    { narrate: 'The lamp rolls down the steps. Seraphine watches it go. Then she looks at her own two hands, as if someone had only now given them back.' },
    { say: 'boss', text: 'Captain? Captain, is it morning?' },
    { narrate: 'It is midnight. There is no sun. All round the square the dark pillars catch, one after another, and it is morning.' },
    { act: 'change', ms: 2000 },
    { say: 'boss', text: 'Good morning! Good morning, all of you! No, do not get up. You need never get up again, nor lie down, nor be tired, nor be sad!' },
    { narrate: 'An old man in a scholar\'s robe takes Seraphine by the mantle and drags her clear of the steps. She is still looking at her hands.' },
    { say: 'boss', text: 'And you poor gloomy darlings have walked all this way in the dark. Come here to me. I shall hold you until you smile.' },
    { face: 'maelle', to: 'boss' }, { narrate: 'Maelle Orrin has stopped laughing. She lies down beside the grave and puts her arm across it.' },
    { say: 'dunmore', text: 'Sun up at midnight. Right. I\'ve seen enough. Kill it!' }] };

  const ending = (party, w) => ({ id: 'relic_dawn_end', map: 'boss_harrowmere_night', place: 'Harrowmere', time: 'Night',
    cast: party.map((b, i) => ({ id: 'p' + i, name: b.name, primary: b.primary, race: b.race, sex: b.sex, team: 'P', at: [[6, 7], [5, 9], [7, 9], [6, 10], [4, 10], [8, 10]][i], face: 'up' }))
      .concat([at(dunmore, [8, 8], 'left'), at(rhys, [8, 4], 'left')], w.loose ? [at(seraphine, [6, 4], 'down')] : [], w.lives ? [at(maelle, [3, 9], 'right')] : [], pilgrims, pillars),
    steps: [
      { narrate: 'Iriel goes out the way a candle does: all at once, and then a thread of smoke. The smile is the last of it to go.' },
      { narrate: 'Under the square, something enormous stirs. It reaches up, as it reached up once before, and finds that the thing it came for has already gone. It sinks back down.' },
      { say: 'dunmore', text: 'What in the hells was that?' },
      { narrate: 'Nobody can tell him. But the steps have split, and there are marks in the rock beneath: four furrows, side by side, each as deep as a man is tall.' },
      { narrate: 'Then it is night. An ordinary night, with stars in it. And all over Harrowmere, people begin to weep.' }]
      .concat(w.lives ? [
        { emote: 'maelle', mark: '!' }, { say: 'maelle', text: 'He\'s dead. Me lad\'s dead. Me Jem. He\'s down there in the cold, and I sat here and I laughed at him.' },
        { walk: 'p0', to: [4, 9] }, { face: 'p0', to: 'maelle' }, { face: 'maelle', to: 'p0' },
        talk({ label: 'Cry for him now.', then: [{ say: 'maelle', text: 'I can. Oh, gods, I can. I thought I\'d never.' }] },
          { label: 'He would not have minded your laughing.', then: [{ say: 'maelle', text: 'No. No, he liked me laughing. He were always after making me do it.' }] },
          { label: '[Kneel down at the grave with her.]', silent: true, then: [{ narrate: 'She puts her forehead against your shoulder, and it is a long time before she lifts it.' }] })]
        : [{ walk: 'p0', to: [4, 9] }, { narrate: 'Maelle Orrin is lying across the grave, where the light took hold of her. She had got as far as the first sob.' },
          { narrate: 'A pilgrim you do not know sits down beside her, and does the rest of it for her.' }],
      [{ walk: 'p0', to: [6, 6] }, { face: 'p0', to: 'rhys' }, { face: 'rhys', to: 'p0' },
        { say: 'rhys', text: 'I told people it was warm. I stood at the gates of nine towns and told them to come and stand in it.' }],
      w.loose ? [
        { face: 'p0', to: 'seraphine' }, { face: 'seraphine', to: 'p0' },
        { say: 'seraphine', text: 'My father used to burn his thumb on this lamp. Every evening. And he would swear, and my mother would laugh at him from that window.' },
        { narrate: 'There is no window. There has not been a window for thirty years.' },
        { say: 'seraphine', text: 'I had forgotten that. I let it take that from me as well, and I thanked it.' },
        { narrate: 'Seraphine Dawnmere puts her hands over her face, and weeps for Harrowmere.' },
        { say: 'seraphine', text: 'You will do as you please with me, I suppose. I should only ask you to let me finish.' },
        { choose: [{ id: 'spare', label: 'Let her weep.' }, { id: 'end', label: 'End it here.' }], text: 'She does not look up.' }]
        : [{ narrate: 'Seraphine lies where the old man left her. The light had used up everything there was. She is still smiling, and nobody can bear to look at it for long.' },
          { say: 'dunmore', text: 'Somebody shut her eyes. Bloody hell. Somebody shut her eyes.' }],
      [{ narrate: 'Dunmore winds his sleeve round his hand and picks up the lamp. The flame has drawn down to one blue bead.' },
        { say: 'dunmore', text: 'Look at that. All them years, and it\'s never once been scared of the dark.' }, { say: 'dunmore', text: 'Home with it. Keep it covered, and don\'t talk to it.' },
        { narrate: 'Behind you the pilgrims are going from stone to stone, looking for their own names, by the light of ordinary candles.' }]) });
  const fates = {
    spare: { lines: [{ who: 'p0', text: 'Take as long as you need.' }, { who: 'seraphine', text: 'It will be a good while, I think.' },
      'The Captain sits down on the step beside her. He takes off his yellow scarf, looks at it, and gives it to her to dry her eyes on.', { who: 'dunmore', text: 'Soft, that is. ...Leave \'em be. Come on.' }] },
    end: { lines: ['You wait until she has finished. It is most of an hour. Nobody hurries her.', { who: 'seraphine', text: 'Thank you. I believe that was all of them.' }, 'You make it quick.', { who: 'rhys', text: 'You might have let her have the morning. A real one.' }],
      next: [{ exit: 'seraphine' }] } };

  // ---- the fight ----
  // art: Seraphine, her possessed form, Rhys, the Vigil's ranks and Iriel wear stand-ins until their sheets come (matched on the name; Iriel: skin 'iriel').
  const drawn = window.SPR && SPR.hasMon && SPR.hasMon('iriel');
  D.bosses.iriel = {
    name: 'Seraphine Dawnmere', class: 'cleric', map: 'boss_harrowmere', forms: true, slows: 0.08, scene: { drop: { form: 2, prop: 'lamp_fallen', at: [6, 6] } }, recover: 1,
    testLevel: 40, partyLv: 40, testGear: 9, gear: 9, // as at the Pilgrim's Well; the party is the user's pick (2026-12-28): class, name, sex, race, passives, secondary
    testParty: [['blood_knight', 'Garrod', 'm', , ['dark_pact', 'bloodied_rage'], 'berserker'], ['ranger', 'Brida', 'f', , ['sharpshooter', 'predator_instinct'], 'tracker'], ['inquisitor', 'Maude', 'f', , ['overflowing_grace', 'absolution'], 'cleric'],
      ['shadowmage', 'Cador', 'm', , ['charge_rush', 'afterimage'], 'wizard'], ['shadowknight', 'Hulda', 'f', , ['dread_armor', 'fortified'], 'necro'], ['assassin', 'Ludo', 'm', , ['opportunist', 'predator_instinct'], 'rogue']],
    breath: { hp: 0, mana: 0.5, fallen: 0, ready: true },
    lamps: { at: LAMPS, name: 'Lamp-Pillar', hp: 1, mend: 0.01,   // dark until the last form (user); then each lit pillar gives her this share of health on each of her turns
      power: 0.65, alone: 0.85,                                                     // all out: her power falls to this; less of it if Maelle is dead
      lines: ['Three lamps are out. There is a star over the ruin.', 'Two lamps are out. Somewhere in the crowd, someone sobs.', 'A lamp goes out, and the morning grows dimmer.'],
      grief: ['He\'s dead. Oh, gods, he\'s dead, and I never cried.', 'He ain\'t cold. He don\'t like the cold. Where\'s his coat?', 'It\'s gone dim. Where\'s me lad?'], cry: 'No! No, not the dark! You will all be so sad!',
      night: 'The last lamp goes out. Night falls on Harrowmere!', leave: 'The Vigil\'s people lay down their arms, and go to look for their dead.' },
    sky: { // the colour over the board, the sky behind it, how strong the lamps shine
      start: { wash: [96, 40, 66, .32], top: [38, 26, 58], low: [122, 62, 58], stars: 0, glow: .4 }, kindled: { wash: [255, 170, 80, .2], top: [92, 58, 74], low: [226, 140, 78], stars: 0, glow: .5 },
      day: [{ wash: [10, 18, 66, .46], top: [6, 9, 26], low: [20, 26, 54], stars: 1, glow: .3 }, { wash: [44, 34, 84, .36], top: [22, 22, 52], low: [84, 58, 92], stars: .45, glow: .5 },
        { wash: [170, 96, 80, .28], top: [66, 52, 92], low: [206, 128, 100], stars: .1, glow: .5 }, { wash: [255, 190, 100, .2], top: [138, 146, 178], low: [250, 198, 130], stars: 0, glow: .5 },
        { wash: [255, 222, 140, .2], top: [178, 210, 236], low: [255, 234, 180], stars: 0, glow: .4 }] },
    beams: { ability: 'boss_beams', need: 80, len: 8, warn: 'The lamps burn white, all together.', lands: 'Light pours out of the pillars!' },
    flare: { ability: 'boss_flare', need: 80, shape: { type: 'disc', marks: 2 }, fx: { blind: 1 }, warn: 'Seraphine lifts the lamp above her head.', lands: 'The lamp flares!' },
    halo: { ability: 'boss_halo', need: 80, shape: { type: 'ring', lo: 2, hi: 4 }, fx: { blind: 1 }, warn: 'A ring of light opens round her, and widens.', lands: 'The crown catches fire!' },
    spark: { ability: 'boss_spark', quick: 45, shape: { type: 'tri', marks: 2 }, warn: 'Sparks drift down.', lands: 'The sparks catch.' },
    lance: { ability: 'boss_lance', quick: 45, shape: { type: 'lane', marks: 1, len: 6 }, warn: 'The lamp turns toward someone.', lands: 'The light goes through.' },
    sparks: { ability: 'boss_spark', quick: 45, shape: { type: 'tri', marks: 4 }, warn: 'Sparks drift down.', lands: 'The sparks catch.' },
    lances: { ability: 'boss_lance', quick: 45, shape: { type: 'sun', marks: 1, len: 3 }, warn: 'Iriel turns her face up, and light gathers at the tips of her wings.', lands: 'The light bursts out of her, six ways at once.' },
    dawn: { ability: 'boss_dawn', need: 80, pose: 'special1', fx: { blind: 1 }, warn: 'Iriel folds up every wing, like a flower at evening.', lands: 'Every wing opens at once!' },
    weep: { ability: 'boss_weep', need: 80, pose: 'special2', pull: 2, warn: '"You are hurt!" says Iriel, and opens her arms.', lands: 'The light closes round them, and draws them in!' },
    company: [ // blows only, and no one with a name (user, 2026-12-28)
      { id: 'sentinel', name: 'Vigil Sentinel', kind: 'warrior', sex: 'm', race: 'dwarf', at: [5, 7], hp: 0.45, power: 0.75, skills: ['pommel', 'shield_charge', 'shatter'] },
      { id: 'spear', name: 'Vigil Sentinel', kind: 'warrior', sex: 'f', at: [7, 7], hp: 0.4, power: 0.75, skills: ['cleave', 'execute', 'break_line'] }],
    phases: [
      { name: 'Seraphine Dawnmere', is: 'Lamplighter', class: 'cleric', sex: 'f', hp: 2.2, power: 1.06, pace: 1.9, mv: 2, skills: ['boss_lamplight', 'boss_kindle'], plan: ['flare'], quick: ['spark', 'lance'], rushEvery: 2 },
      { name: 'Seraphine, possessed', is: 'Possessed', class: 'cleric', sex: 'f', hp: 4.2, power: 1.44, pace: 2.2, mv: 3, skills: ['boss_gaze', 'boss_kindle'], plan: ['halo', 'flare'], quick: ['spark', 'lance'], rushEvery: 2,
        falls: 'Seraphine falls to her knees.', scene: kindle },
      { name: 'Iriel, the Dawn That Never Sets', is: 'Angel', class: 'cleric', skin: drawn ? 'iriel' : 'dread_wraith', size: 3, hp: 8.5, power: 1.8, pace: 2.4, mv: 4, skills: ['boss_radiance', 'boss_gaze'], plan: ['beams', 'dawn', 'weep', 'halo'], quick: ['sparks', 'lances'], rushEvery: 2, first: 0, marks: 2,
        falls: 'The lamp falls from her hand.', scene: dawn, bare: true, leaves: { id: 'maelle', name: 'Maelle Orrin', class: 'acolyte', sex: 'f', hp: 3, left: 1, at: [3, 9] } }],
    react: { ability: 'boss_glare', far: 4, say: 'The light answers.' }
  };
  R.fights.iriel = { boss: 'iriel', opening, answers, ending, fates, first: 'record', guest: 'maelle',
    // `record`: a Sentinel walks away; `bargain`: the Captain stands aside and a Sentinel goes to him, and the light burns you for it; `force`: all of them.
    twist: how => how === 'record' ? { without: ['spear'] } : how === 'bargain' ? { without: ['sentinel'], wounded: 0.8 } : {} };
})();
