/* The Sleeping Seed's boss fight (design/relic_chapter_plan.md, "The Vorumak fight"): the threshing yard, where Bess Pennick cannot let go of the locket and Vorumak comes through her.
   hollow_vale.js tells what comes before and after, and brings the player's own party. boss.js holds its rules ("The empty belly"). Loads after relic_karnagh.js.
   Nothing here may show how close the party is to getting somebody out, or say that it is gentler on ground the locket has mended. */
(function () {
  const D = window.GAME_DATA; if (!D || !D.maps) return;

  // ---- the ground: a threshing floor behind the granary, and grass all round it ----
  (function () {
    const W = 13, H = 14, wall = (x, y) => y < 2 && !(y === 1 && (x === 0 || x === 12)), heights = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => wall(x, y) ? 3 : 0));
    const props = {}, put = (k, ...at) => at.forEach(([x, y]) => { props[x + ',' + y] = k; }), turf = {};
    put('f', [4, 2], [8, 2]); put('c', [2, 3], [10, 3], [11, 8]); put('b', [1, 4], [11, 4]); put('t', [0, 7], [12, 11], [0, 12]); put('d', [1, 10]); put('H', [12, 6]); for (let y = 0; y < 2; y++) for (let x = 0; x < W; x++) if (wall(x, y)) put('h', [x, y]);   // the back of the granary
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!wall(x, y)) turf[x + ',' + y] = ['grass', 'hsla(104 46% 42% / .2)'];
    const paved = []; for (let y = 4; y < 10; y++) for (let x = 3; x < 10; x++) if (Math.hypot(x + .5 * (y & 1) - 6.2, (y - 6.5) * .87) < 2.7) paved.push([x, y]);
    const base = { name: 'The Threshing Yard', theme: 'wheat', asym: true, boss: true, staged: true, heights, voids: [[0, 13], [12, 13]], props, turf, paved,
      rocks: Object.keys(props).map(k => k.split(',').map(Number)).concat(heights.flatMap((row, y) => row.flatMap((h, x) => h ? [[x, y]] : []))),
      mood: 'rgba(40,34,70,.32)', backdrop: { top: [26, 30, 62], low: [150, 110, 96], stars: .5 }, glow: [[4, 2, 1.6, 2.6, '255,176,90', .4], [8, 2, 1.6, 2.6, '255,176,90', .4]],
      spawns: { P: [[5, 11], [6, 11], [7, 11], [4, 11], [8, 11], [3, 11], [6, 12], [5, 12]], E: [[6, 4], [5, 4], [7, 4], [4, 4], [8, 4], [6, 3], [5, 3], [7, 3]] } };
    D.maps.boss_yard = base;
    D.maps.boss_yard_snow = Object.assign({}, base, { turf: null, mood: 'rgba(214,226,240,.10)', backdrop: { top: [176, 188, 204], low: [226, 230, 234], stars: 0 }, glow: [] });
  })();
  if (!D.bosses) return;

  // ---- the two scenes inside the fight ----
  const who = (id, name, primary, sex, at, face) => ({ id, name, primary, sex, race: 'human', team: 'P', at, face }), tolly = who('tolly', 'Tolly Sill', 'squire', 'm', [4, 4], 'right'), averil = who('averil', 'Averil Linden', 'archer', 'f', [9, 5], 'left');
  const crust = { id: 'relic_seed_crust', place: 'The threshing yard', time: 'Before dawn', cast: [tolly, averil], steps: [
    { face: 'tolly', to: 'boss' }, { face: 'averil', to: 'boss' },
    { narrate: 'Bess sits down on the threshing floor, all at once, like somebody who has been on her feet since morning.' },
    { say: 'boss', text: 'I\'m that tired. I\'m that hungry, Tolly. Have you not got a crust on you?' },
    { say: 'tolly', text: 'I\'ve got half a pie. Here. I were keeping it for the drain. You have it, Bess.' },
    { narrate: 'She eats it. Then she looks at her hands, and there is nothing in them, and something in her face gives way.' },
    { narrate: '"That was never going to be enough," says somebody inside the locket. It sounds quite fond of her. "Shall I do it for you?"' },
    { say: 'boss', text: 'Just the once. Just till I\'m full.' },
    { act: 'change', ms: 1500 },
    { narrate: 'The cord snaps. The locket rolls away from her over the stones, and where it stops, the grass comes up green between them. Where she is standing, it has all gone the color of ash.' },
    { say: 'averil', text: 'It has let go of her. It is only a seed! Somebody pick it up, before she does!' },
    { say: 'boss', text: 'Who\'s got it? Who\'s had it off me? I\'LL HAVE IT BACK!' }] };
  const mouth = { id: 'relic_seed_mouth', place: 'The threshing yard', time: 'Dawn', cast: [tolly, averil], steps: [
    { face: 'tolly', to: 'boss' }, { face: 'averil', to: 'boss' },
    { narrate: 'She has gone down on her knees. She is pulling up the grass, and the chaff, and the dirt, and she is putting it in her mouth.' },
    { say: 'tolly', text: 'Bess, stop it. Stop! Somebody get hold of her!' },
    { say: 'boss', text: 'It don\'t touch the sides. It don\'t... it don\'t...' },
    { narrate: '"No," says the voice. "It never does, does it? Move over."' },
    { act: 'change', ms: 2000 },
    { narrate: 'It comes up through the floor the way a root comes up through a drain. It is all dead bark and empty husks, and most of it is mouth.' },
    { narrate: 'Behind you the people of the Vale are running for the gate. They have left everything. Nobody stops to pick up so much as a loaf.' },
    { say: 'boss', text: 'FIFTEEN FARMS. I HAVE HARDLY STARTED.' },
    { say: 'tolly', text: 'I\'ve got her. She\'s breathing! I\'ve got her, you do that!' }] };

  // ---- the fight ----
  D.bosses.vorumak = {
    name: 'Elder Bess Pennick', class: 'warlord', map: 'boss_yard', forms: true, slows: 0.08, recover: 1, testLevel: 40, partyLv: 40, testGear: 9, gear: 9, testParty: (D.bosses.uhl || D.bosses.iriel).testParty,
    breath: { hp: 0, mana: 0.5, fallen: 0, ready: true },
    sky: { forms: [{ wash: [40, 34, 70, .32], top: [26, 30, 62], low: [150, 110, 96], stars: .5, moon: 0, tint: [255, 176, 90], glow: 1 }, { wash: [60, 56, 62, .34], top: [40, 40, 56], low: [150, 128, 110], stars: .1, moon: 0, tint: [230, 190, 120], glow: .8 },
      { wash: [70, 62, 54, .36], top: [70, 66, 66], low: [172, 148, 112], stars: 0, moon: 0, tint: [220, 170, 90], glow: .6 }] },
    // The ground dies where it goes (a phase with `withers`): nothing on a dead hex is healed, gets mana back or can be called back to life.
    // The seed (`seed`: what the locket is called): see "The empty belly" in boss.js. `soft`: what its blows do while it stands on ground the locket has mended.
    // The swallow: whoever is taken is off the board until everyone else has had a turn, or until it has lost `need` of its health for each of the others (five is the measure). inside: what the one inside does to it.
    hunger: { seed: 'Bess\'s locket', soft: 0.6, need: 0.014, inside: 0.8, reach: 3,
      took: ['MORE.', 'IS THAT ALL THERE IS OF THEM?', 'THANK YOU. MORE.'], out: 'I WAS NOT FINISHED!', bones: 'GONE ALREADY. WHO IS NEXT?' },
    flail: { ability: 'boss_flail', quick: 45, look: 'iron', shape: { type: 'tri', marks: 2 }, warn: 'Bess swings the flail up.', lands: 'The flail comes down.' },
    sweep: { ability: 'boss_sweep', need: 80, look: 'iron', shape: { type: 'ring', lo: 1, hi: 1 }, push: 2, warn: 'Bess takes the flail in both hands.', lands: 'It goes right the way round!' },
    grab: { ability: 'boss_grab', quick: 45, look: 'root', pull: 3, shape: { type: 'lane', marks: 1, len: 6, pick: 'near' }, warn: 'Roots go out across the yard toward someone.', lands: 'They pull.' },
    blight: { ability: 'boss_blight', need: 80, look: 'root', blight: true, shape: { type: 'disc', marks: 2 }, warn: 'The grass is going over.', lands: 'The ground gives up.' },
    gulp: { ability: 'boss_gulp', soon: 90, look: 'gulp', gulp: true, pose: 'special1', shape: { type: 'gulp' }, warn: 'Vorumak opens its mouth as wide as a barn door.', lands: 'The mouth comes down!' },
    roots: { ability: 'boss_roots', need: 80, look: 'root', blight: true, pose: 'special2', shape: { type: 'disc', marks: 3 }, warn: 'Vorumak puts both hands into the ground.', lands: 'Roots burst up, and everything near them dies!' },
    claw: { ability: 'boss_grab', quick: 45, look: 'root', shape: { type: 'tri', marks: 2 }, warn: 'Something is moving under the ground.', lands: 'The roots come up.' },
    company: [
      { id: 'g1', name: 'Barn hand', kind: 'warrior', sex: 'm', at: [5, 5], hp: 0.5, power: 0.75, skills: ['pommel', 'cleave', 'shatter'] },
      { id: 'g2', name: 'Barn hand', kind: 'berserker', sex: 'm', at: [8, 5], hp: 0.5, power: 0.7, skills: ['axe', 'reckless', 'rending'] }],
    phases: [
      { name: 'Elder Bess Pennick', is: 'Granary keeper', class: 'warlord', sex: 'f', hp: 1.3, power: 0.95, pace: 1.9, mv: 3, skills: ['boss_flail_blow'], plan: ['sweep'], quick: ['flail'], rushEvery: 2 },
      { name: 'Bess Pennick, possessed', is: 'Possessed', class: 'warlord', sex: 'f', hp: 2.6, power: 1.1, pace: 2.1, mv: 4, skills: ['boss_gnaw'], plan: ['blight', 'sweep'], quick: ['grab', 'flail'], rushEvery: 2, withers: true, drops: true,
        falls: 'Bess drops the flail.', scene: crust },
      { name: 'Vorumak, the Ever-Mouth', is: 'Unknown', class: 'warlord', skin: 'vorumak', size: 3, hp: 7.0, power: 1.22, pace: 2.2, mv: 4, skills: ['boss_gnaw'], plan: ['gulp', 'roots'], quick: ['claw', 'grab'], rushEvery: 2, withers: true, alone: true,
        falls: 'Bess stops, with both hands on her belly.', scene: mouth, leaves: { id: 'bess', name: 'Elder Bess Pennick', class: 'acolyte', sex: 'f', hp: 2.5, left: 0.6, at: [3, 4] } }]
  };
})();
