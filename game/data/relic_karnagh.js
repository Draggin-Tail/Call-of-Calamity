/* The Ash Token's boss fight (design/ash_token_quest.md, part B): the last night at Hollowcrest, where Haldis Brenn bars the little door and Karnagh comes through her.
   hollowcrest.js tells what comes before and after, and brings the player's own party. boss.js holds its rules ("The iron fear"). Loads after relic_uhl.js.
   Nothing here tells the player what standing still under the big arm is worth. */
(function () {
  const D = window.GAME_DATA; if (!D || !D.maps) return;

  // ---- the ground: the yard behind the keep, and a small door in the back wall ----
  (function () {
    const W = 12, H = 13, wall = (x, y) => y < 2 || x === 0 || x === W - 1, heights = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => x === 6 && y === 1 ? 1 : wall(x, y) ? (y === 0 ? 5 : y === 1 ? 4 : (x + y) % 4 ? 4 : 3) : 1));
    const props = {}, put = (k, ...at) => at.forEach(([x, y]) => { props[x + ',' + y] = k; });
    put('ruin_door', [6, 1]); put('f', [4, 2], [8, 2]); put('ruin_heap', [1, 7], [10, 10]); put('p', [2, 4], [9, 7]); put('c', [10, 4]); put('b', [1, 11]);
    const base = { name: 'The Little Door', theme: 'ruins', asym: true, boss: true, heights, voids: [[0, 12], [11, 12]], props, paths: [[6, 2], [6, 3], [6, 4], [6, 5], [5, 6], [5, 7], [5, 8], [5, 9], [5, 10], [5, 11], [5, 12]],
      rocks: Object.keys(props).map(k => k.split(',').map(Number)).concat(heights.flatMap((row, y) => row.flatMap((h, x) => h > 1 && !props[x + ',' + y] ? [[x, y]] : []))),
      mood: 'rgba(60,24,34,.34)', backdrop: { top: [22, 14, 30], low: [126, 58, 36], stars: .2 }, glow: [[4, 2, 1.6, 2.6, '255,176,90', .4], [8, 2, 1.6, 2.6, '255,176,90', .4]],
      spawns: { P: [[4, 10], [5, 10], [6, 10], [7, 10], [3, 10], [8, 10], [5, 11], [6, 11]], E: [[6, 3], [5, 4], [7, 4], [5, 3], [7, 3], [4, 4], [6, 4], [8, 4]] } };
    D.maps.boss_postern = base;
    D.maps.boss_postern_dawn = Object.assign({}, base, { mood: 'rgba(255,190,130,.10)', backdrop: { top: [120, 142, 184], low: [244, 196, 150], stars: 0 }, glow: [] });
  })();
  if (!D.bosses) return;

  // ---- the two scenes inside the fight ----
  const who = (id, name, primary, sex, at, face) => ({ id, name, primary, sex, race: 'human', team: 'P', at, face }), nolan = who('nolan', 'Nolan Arden', 'scout', 'm', [6, 2], 'down'), averil = who('averil', 'Averil Linden', 'archer', 'f', [7, 2], 'down');
  const iron = { id: 'relic_ash_iron', place: 'Hollowcrest', time: 'Night', cast: [averil], steps: [
    { face: 'averil', to: 'boss' },
    { narrate: 'Haldis goes down. She has one hand flat on the stones, and she is looking at her own legs.' },
    { say: 'boss', text: 'Get up. Get up, damn you! Not now.' },
    { narrate: 'Behind her, the first of the bricks comes out of the little door. There is cold air on the other side, and the smell of wet grass.' },
    { say: 'boss', text: 'They\'re moving. I never told them to. They\'re moving, they\'re going to... no. Not again!' },
    { narrate: '"They will carry you away," says the clay at her throat. It has a voice like a gate being dragged shut. "They did it before. Shall I hold them for you?"' },
    { say: 'boss', text: 'Yes. Hold them. Hold all of them!' },
    { act: 'change', ms: 1500 },
    { narrate: 'Iron comes up over her jaw and closes. Frost runs out from where she is standing, right across the yard. All over the fort, people stop where they are with their hands at their sides.' },
    { say: 'averil', text: 'I can\'t... I can\'t lift my foot. Keep her off the door! Keep her looking at you!' },
    { say: 'boss', text: 'NOBODY RUNS.' }] };
  const crossing = { id: 'relic_ash_cross', place: 'Hollowcrest', time: 'Before dawn', cast: [nolan, averil], steps: [
    { face: 'nolan', to: 'boss' }, { face: 'averil', to: 'boss' },
    { say: 'nolan', text: 'Commander? It\'s open. They\'re out, all of \'em, they\'re down in the wood. You can let go now.' },
    { narrate: 'For a moment you think that she will. She looks at the little door, with the night on the other side of it. She takes one step toward it.' },
    { narrate: 'The clay at her throat cracks right across.' },
    { narrate: '"There," says the voice. It is not angry. It is very pleased. "I knew that you would run."' },
    { act: 'change', ms: 2000 },
    { narrate: 'What stands up in the yard is made of armor, and there is nobody in it. One arm is as big as a cart. Inside the chest is a mouth, full of cold blue fire.' },
    { narrate: 'Behind you, the Legion take one look. They throw down their shields, and go back over the broken wall a good deal faster than they came.' },
    { say: 'boss', text: 'KNEEL. OR RUN. I DO NOT MIND WHICH. EVERYONE DOES ONE OR THE OTHER.' },
    { say: 'nolan', text: 'Oh, hells. Oh, bloody hells. Right.' }] };

  // ---- the fight ----
  D.bosses.karnagh = {
    name: 'Haldis Brenn', class: 'warlord', map: 'boss_postern', forms: true, slows: 0.08, recover: 1, testLevel: 40, partyLv: 40, testGear: 9, gear: 9, testParty: (D.bosses.uhl || D.bosses.iriel).testParty,
    breath: { hp: 0, mana: 0.5, fallen: 0, ready: true },
    sky: { forms: [{ wash: [60, 24, 34, .34], top: [22, 14, 30], low: [126, 58, 36], stars: .2, moon: 0, tint: [255, 176, 90], glow: 1 }, { wash: [24, 40, 74, .40], top: [12, 18, 38], low: [60, 84, 112], stars: .1, moon: 0, tint: [150, 200, 255], glow: .8 },
      { wash: [18, 30, 64, .44], top: [8, 12, 28], low: [44, 70, 104], stars: 0, moon: 0, tint: [110, 190, 255], glow: 1.2 }] },
    // Giving ground (a phase with `dread`): whoever ends their own turn farther from it than they began takes `more` from its blows until their next turn.
    // The big arm (`stand`): someone who was in front of it when it was raised, and has not moved when it falls, takes `firm` of the blow, and it falters: blows on it do `open` until its next turn.
    dread: { more: 1.3, firm: 0.5, open: 1.4, ran: 'gives ground, and it turns to look at them.', held: 'does not move. The great arm falters.', ask: ['WHY DO YOU NOT RUN?', 'GO ON. RUN. THEY ALWAYS RUN.', 'STOP LOOKING AT ME.'] },
    axe: { ability: 'boss_hew', quick: 45, look: 'iron', shape: { type: 'tri', marks: 2 }, warn: 'Haldis swings the axe up over her shoulder.', lands: 'The axe comes down.' },
    order: { ability: 'boss_order', need: 80, look: 'iron', shape: { type: 'disc', marks: 2 }, fx: { slow: 2 }, warn: 'Haldis fills her chest.', lands: '"STAND STILL!"' },
    rime: { ability: 'boss_rime', quick: 45, look: 'rime', shape: { type: 'lane', marks: 1, len: 7 }, warn: 'Frost runs across the stones toward someone.', lands: 'The frost bites.' },
    bar: { ability: 'boss_bar', need: 80, look: 'rime', shape: { type: 'ring', lo: 1, hi: 2 }, fx: { slow: 2 }, warn: 'The iron on her arms begins to close.', lands: 'The gate shuts!' },
    chain: { ability: 'boss_chain', quick: 45, look: 'chain', first: true, pull: 9, shape: { type: 'lane', marks: 1, len: 9, pick: 'far', fresh: true }, warn: 'A chain uncoils from Karnagh\'s wrist.', lands: 'The chain goes out.' },
    arm: { ability: 'boss_big_arm', need: 80, look: 'arm', stand: true, cap: 0.7, pose: 'special1', shape: { type: 'front', len: 2, wide: 1.05 }, warn: 'Karnagh lifts the great arm.', lands: 'The arm comes down!' },
    roar: { ability: 'boss_cold_roar', need: 80, look: 'rime', pose: 'special2', shape: { type: 'lane', marks: 3, len: 8 }, warn: 'The mouth in Karnagh\'s chest opens.', lands: 'The cold comes out of it screaming!' },
    company: [
      { id: 'v1', name: 'Old hand', kind: 'warrior', sex: 'm', race: 'orc', at: [5, 5], hp: 0.5, power: 0.75, skills: ['pommel', 'shield_charge', 'shatter'] },
      { id: 'v2', name: 'Old hand', kind: 'berserker', sex: 'm', race: 'dwarf', at: [7, 5], hp: 0.5, power: 0.7, skills: ['axe', 'reckless', 'rending', 'reaving_charge'] }],
    phases: [
      { name: 'Haldis Brenn', is: 'Commander', class: 'warlord', race: 'orc', sex: 'f', hp: 1.3, power: 1, pace: 1.9, mv: 3, skills: ['boss_iron_blow'], plan: ['order'], quick: ['axe'], rushEvery: 2 },
      { name: 'Haldis Brenn, possessed', is: 'Possessed', class: 'warlord', race: 'orc', sex: 'f', hp: 2.5, power: 1.15, pace: 2.1, mv: 3, skills: ['boss_iron_blow', 'boss_bark'], plan: ['bar', 'order'], quick: ['rime', 'axe'], rushEvery: 2, dread: true,
        falls: 'Haldis goes down on one hand.', scene: iron, arrive: [ // the fort's own people, if nobody has told them why they never ran
          { id: 'r1', name: 'Runaway', kind: 'warrior', sex: 'm', at: [4, 4], hp: 0.4, power: 0.6, skills: ['pommel', 'cleave'] }, { id: 'r2', name: 'Runaway', kind: 'rogue', sex: 'f', at: [8, 4], hp: 0.4, power: 0.6, skills: ['backstab', 'cheap_shot'] }] },
      { name: 'Karnagh, the Iron Fear', is: 'Unknown', class: 'warlord', skin: 'karnagh', size: 3, hp: 5.2, power: 1.4, pace: 2.2, mv: 3, skills: ['boss_iron_blow', 'boss_bark'], plan: ['arm', 'arm', 'roar'], quick: ['chain'], rushEvery: 2, dread: true, alone: true,
        falls: 'Haldis takes one step toward the door.', scene: crossing, leaves: { id: 'haldis', name: 'Haldis Brenn', class: 'warlord', race: 'orc', sex: 'f', hp: 2, left: 0.6, at: [7, 2] } }]
  };
})();
