/* The relic chapter's third boss fight: the pass, where the Dusk-Crier takes the lamp and Uhl comes through him (design/relic_questlines.md, "The Vigil's opener", chapter 6).
   Unlike the other two this one belongs to the campaign: vigil_road.js tells what comes before and after, and brings the player's own party. boss.js holds its rules ("The last dusk").
   Nothing here tells the player what waking the sleepers is worth. Loads after relic_iriel.js. */
(function () {
  const D = window.GAME_DATA; if (!D || !D.maps) return;

  // ---- the ground: one road between two walls of rock, the wagons drawn up at the lower end ----
  (function () {
    const W = 13, H = 14, mid = [6, 6, 6, 6, 5, 5, 6, 6, 7, 7, 6, 6, 6, 6], heights = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => { const d = Math.min(x, W - 1 - x), in0 = y < 4 ? 3 : y < 10 ? 1 : 2; return d > in0 ? 1 : d === in0 ? (x + y) % 3 ? 4 : 3 : d === in0 - 1 ? 6 : 7; }));   // the walls stand in at both ends, and give a little room between
    const props = {}, put = (k, ...at) => at.forEach(([x, y]) => { props[x + ',' + y] = k; });
    put('b', [3, 7], [10, 7], [9, 5], [4, 1]); put('d', [2, 4], [10, 4]); put('c', [3, 12], [9, 12]);
    const base = { name: 'The Pass', theme: 'quarry', asym: true, boss: true, heights, voids: [[0, 0], [12, 0], [0, 13], [12, 13]], props, rocks: Object.keys(props).map(k => k.split(',').map(Number)).concat(heights.flatMap((row, y) => row.flatMap((h, x) => h > 1 && !props[x + ',' + y] ? [[x, y]] : []))),   // nobody gets up on the walls
      paths: mid.map((x, y) => [x, y]).concat(mid.map((x, y) => [x + 1, y])), mood: 'rgba(70,40,96,.30)', backdrop: { top: [40, 30, 74], low: [176, 92, 74], stars: .1 }, glow: [[4, 12, 1.6, 2.4, '255,190,110', .36], [8, 12, 1.6, 2.4, '255,190,110', .36]],
      spawns: { P: [[5, 11], [6, 11], [7, 11], [4, 11], [8, 11], [5, 12], [6, 12], [7, 12]], E: [[6, 4], [5, 5], [7, 5], [6, 6], [4, 4], [8, 4], [5, 3], [7, 3]] } };
    D.maps.boss_pass = base;
    D.maps.boss_pass_night = Object.assign({}, base, { mood: 'rgba(10,18,66,.40)', backdrop: { top: [6, 9, 26], low: [22, 28, 58], stars: 1 } });
    D.maps.boss_pass_day = Object.assign({}, base, { mood: null, backdrop: { top: [150, 176, 206], low: [232, 214, 184], stars: 0 }, glow: [], props: Object.assign({}, props, { '8,6': 'g' }), rocks: base.rocks.concat([[8, 6]]) });
  })();
  if (!D.bosses) return;

  // ---- the two scenes inside the fight ----
  const who = (id, name, primary, sex, at, face) => ({ id, name, primary, sex, race: 'human', team: 'P', at, face }), jem = who('jem', 'Jem Orrin', 'squire', 'm', [8, 10], 'up'), maelle = who('maelle', 'Maelle Orrin', 'acolyte', 'f', [8, 12], 'up'), sera = at => who('sera', 'Seraphine Dawnmere', 'cleric', 'f', at, 'up');
  const smother = { id: 'relic_pass_smother', place: 'The pass', time: 'Dusk', cast: [sera([7, 9]), jem, maelle], steps: [
    { act: 'to him sera', ms: 900 }, { face: 'sera', to: 'boss' }, { face: 'boss', to: 'sera' },
    { narrate: 'Vesk is down on one knee in the road. He does not look like a man who has lost. Seraphine has come up from the wagons with the lamp, to see who is hurt.' },
    { say: 'sera', text: 'Hold still. You are bleeding. Whatever you have done, you need not sit in the dark with it.' },
    { say: 'boss', text: 'How very like you.' },
    { narrate: 'He takes the lamp out of her hands, the way you would take a cup from somebody half asleep, and closes his cloak round it. The pass goes dark.' },
    { say: 'sera', text: 'No. No, please. Please, I cannot hear it!' },
    { face: 'jem', to: 'boss' }, { say: 'jem', text: 'Oi! That\'s hers! You give that back!' }, { act: 'to him jem', ms: 800 }, { face: 'jem', to: 'boss' },
    { narrate: 'Jem Orrin has got past everybody. He has both hands on the cloak, and he is pulling. For a moment there is light between his fingers.' },
    { say: 'boss', text: 'There, now. That is enough.' },
    { narrate: 'It is a short knife, and quick. Jem sits down in the road with a look of surprise on his face. Then he lies down.' },
    { act: 'down jem', ms: 900 },
    { say: 'maelle', text: 'Jem? ...Jem, get up.' },
    { say: 'boss', text: 'He has stopped trying. Do you see how easy it is? Now let us have it really dark.' },
    { narrate: '"Yes," says somebody, very quietly, from under the cloak. "Let us."' },
    { act: 'change', ms: 1500 },
    { say: 'boss', text: 'Oh. That is much better. I can hardly feel my hands.' },
    { narrate: 'His shadow lies in front of him, and behind him as well. It is creeping along the road, and there is no light that it could be coming from.' }] };
  const crossing = { id: 'relic_pass_cross', place: 'The pass', time: 'Nightfall', cast: [sera([8, 4]), who('s1', 'Pilgrim', 'scout', 'f', [3, 5], 'right'), who('s2', 'Pilgrim', 'squire', 'm', [10, 9], 'left'), who('s3', 'Pilgrim', 'acolyte', 'f', [3, 9], 'right')], steps: [
    { narrate: 'Vesk opens his cloak to look at the lamp, and it is out. He seems to have forgotten what he wanted it for.' },
    { say: 'boss', text: 'I only ever meant them to stop. I never thought... Is there nothing after this at all?' },
    { narrate: '"No," says the quiet voice. "That is the good part."' },
    { act: 'change', ms: 2000 },
    { narrate: 'The evening stands up. It has very long arms, and wings that trail on the road, and where its heart should be there is a small red sun, going down.' },
    { say: 'boss', text: 'You have all come such a long way. You may put it down now.' },
    { act: 'lie', ms: 1100 },
    { narrate: 'All along the pass, people are lying down in the road. They do it neatly, as they would at home. What is left of the Ash Hoods went first.' },
    { narrate: 'Seraphine has folded her hands under her cheek. "I am so tired," she says, to nobody. "I never knew that I was allowed to be."' },
    { say: 'boss', text: 'There is no tomorrow to get ready for. Lie down. I will stay until you are all asleep.' }] };

  // ---- the fight ----
  // art: Uhl wears a stand-in until his sheets come (skin 'uhl' in sprites.js is all it takes).
  const drawn = window.SPR && SPR.hasMon && SPR.hasMon('uhl');
  D.bosses.uhl = {
    name: 'Vesk, the Dusk-Crier', class: 'cleric', map: 'boss_pass', forms: true, slows: 0.08, recover: 1, testLevel: 40, partyLv: 40, testGear: 9, gear: 9,
    testParty: [['warlord', 'Brannock', 'm', , ['fortified', 'shield_brother'], 'warrior'], ['ranger', 'Brida', 'f', , ['sharpshooter', 'predator_instinct'], 'tracker'], ['inquisitor', 'Maude', 'f', , ['overflowing_grace', 'absolution'], 'cleric'],
      ['stormcaller', 'Corra', 'f', , ['fleet_mind', 'attunement'], 'wizard'], ['warden', 'Wynne', 'f', , ['bark_skin', 'thornhide'], 'druid'], ['assassin', 'Ludo', 'm', , ['opportunist', 'predator_instinct'], 'rogue']],
    breath: { hp: 0, mana: 0.5, fallen: 0, ready: true },
    sky: { forms: [{ wash: [70, 40, 96, .30], top: [40, 30, 74], low: [176, 92, 74], stars: .1, moon: 0, tint: [255, 190, 110], glow: 1 }, { wash: [30, 22, 70, .42], top: [18, 16, 44], low: [96, 52, 70], stars: 0, moon: 0, tint: [230, 150, 100], glow: .5 },
      { wash: [14, 12, 48, .52], top: [8, 8, 26], low: [70, 30, 44], stars: 0, moon: 0, tint: [210, 96, 60], glow: .35 }],
      loose: { wash: [60, 48, 84, .28], top: [22, 24, 56], low: [120, 92, 96], stars: 1, moon: 0, tint: [255, 214, 130], glow: 1.3 } },
    // The dusk round him: whoever ends a turn in it tires, and the longer they stay the worse (1: an action point; 2: and slow; 3: asleep on their feet until struck).
    // A phase's `dusk`: { from: hexes out from him, every: how many of his turns till it is a hex wider, most }.
    dusk: { sink: 6, power: 0.94, lamp: 0.75,       // a sleeper who lies in it this many of his turns does not wake again; his power after each one woken, and when the lamp is lit
      sunk: 'One of the sleepers has stopped breathing.', turned: '"See to the others first," says Seraphine. She has not opened her eyes.', cry: 'No. They were nearly home. They were so nearly home.',
      wake: ['I were only restin\' me eyes. Where\'s me boots?', 'Don\'t let me do that again. Don\'t you let me!', 'Is it mornin\'? It don\'t look like mornin\'.'], last: 'You have nothing left either. I can see that. And still you came and got me.', lit: 'Seraphine gropes along the road for her lamp. It catches.' },
    fallen: { jem: { id: 'jem', name: 'Jem Orrin', class: 'squire', sex: 'm', at: [8, 10] } },
    sleepers: [{ id: 's1', name: 'Pilgrim', class: 'scout', sex: 'f', at: [3, 5] }, { id: 's2', name: 'Pilgrim', class: 'squire', sex: 'm', at: [10, 9] }, { id: 's3', name: 'Pilgrim', class: 'acolyte', sex: 'f', at: [3, 9] }, { id: 'sera', name: 'Seraphine Dawnmere', class: 'cleric', sex: 'f', at: [8, 4], last: true }],
    knives: { ability: 'boss_cold_knives', quick: 45, look: 'shade', shape: { type: 'spots', marks: 3 }, warn: 'Vesk shakes something out of his sleeve.', lands: 'The knives come down.' },
    cry: { ability: 'boss_cry', need: 80, look: 'rest', shape: { type: 'disc', marks: 2 }, fx: { slow: 2 }, warn: 'Vesk raises his voice a little.', lands: 'It sounds so reasonable.' },
    creep: { ability: 'boss_long_shadow', quick: 45, look: 'shade', shape: { type: 'stream', marks: 1, len: 7 }, warn: 'His shadow reaches for someone.', lands: 'The shadow closes.' },
    cold: { ability: 'boss_evening', need: 80, look: 'evening', shape: { type: 'ring', lo: 1, hi: 2 }, warn: 'The air round Vesk goes still.', lands: 'The warmth goes out of everything.' },
    spots: { ability: 'boss_cold_knives', quick: 45, look: 'shade', shape: { type: 'tri', marks: 3 }, warn: 'Small dark places open in the road.', lands: 'The dark comes up.' },
    long: { ability: 'boss_long_shadow', quick: 45, look: 'shade', shape: { type: 'lane', marks: 2, len: 7 }, warn: 'Uhl lifts one long arm.', lands: 'The arm comes down.' },
    rest: { ability: 'boss_lie_down', need: 80, look: 'rest', shape: { type: 'disc', marks: 3, pick: 'hurt' }, fx: { slow: 2 }, pose: 'special2', warn: 'The wings lift behind Uhl like a curtain.', lands: 'The curtain falls.' },
    evening: { ability: 'boss_evening', need: 80, look: 'evening', shape: { type: 'ring', lo: 1, hi: 3 }, pose: 'special1', warn: 'Uhl closes both hands round the small sun, and bows over it.', lands: 'The sun goes down!' },
    company: [
      { id: 'h1', name: 'Ash Hood', kind: 'warrior', sex: 'm', at: [5, 6], hp: 0.45, power: 0.75, skills: ['pommel', 'shield_charge', 'shatter'] },
      { id: 'h2', name: 'Ash Hood', kind: 'rogue', sex: 'm', at: [7, 6], hp: 0.5, power: 0.75, skills: ['backstab', 'cheap_shot', 'fan_knives'] }],
    phases: [
      { name: 'Vesk, the Dusk-Crier', is: 'Ash Hood', class: 'cleric', sex: 'm', hp: 2.0, power: 1.06, pace: 1.9, mv: 4, skills: ['boss_thin_knife', 'boss_word'], plan: ['cry'], quick: ['knives'], rushEvery: 2 },
      { name: 'Vesk, possessed', is: 'Possessed', class: 'cleric', sex: 'm', hp: 4.0, power: 1.2, pace: 2.1, mv: 4, skills: ['boss_thin_knife', 'boss_word'], plan: ['cold', 'cry'], quick: ['creep', 'knives'], rushEvery: 2, dusk: { from: 1, every: 5, most: 2 },
        falls: 'Vesk goes down on one knee.', scene: smother },
      { name: 'Uhl, the Last Dusk', is: 'Unknown', class: 'cleric', skin: drawn ? 'uhl' : 'dread_wraith', size: 3, hp: 9.5, power: 1.42, pace: 2.2, mv: 3, skills: ['boss_long_arm', 'boss_word'], plan: ['evening', 'rest'], quick: ['spots', 'long'], rushEvery: 2, dusk: { from: 2, every: 3, most: 5 },
        falls: 'Vesk sits down in the road.', scene: crossing }]
  };
})();
