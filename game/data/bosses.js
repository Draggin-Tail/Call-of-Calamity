/* Boss definitions and their ground (design/boss_fights.md).
   GAME_DATA.bosses[id] = { name, class, map, hp (times the class's health), rush: { ability, need (charge time), stun }, pillars, phases:[{ at (share of health
   where it starts), skills, rushEvery (of its own turns), say, arrive:[{ kind, name, at:[spots] }] }] }. The player is told nothing about how to beat it. */
(function () {
  const D = window.GAME_DATA; if (!D) return;
  D.bosses = {
    stair_bull: {
      name: 'The Stair Bull', class: 'minotaur', map: 'boss_stair_landing', hp: 3.5, power: 0.4, // a wall: long and wearing, meant to be prepared for
      pace: 2, recover: 1, // turns for each turn of an average party member, and at most this many spent points delay its next one
      stamp: { ability: 'boss_stamp', need: 80, radius: 2 },
      react: { ability: 'boss_kick', near: 1, push: 2, say: 'The Bull kicks back!' },
      rush: { ability: 'boss_rush', need: 80, stun: 1 },
      pillars: [[4, 6], [8, 6], [3, 9], [7, 9], [11, 9], [5, 12], [9, 12]], // columns standing on the map: he is stunned when he runs into one, and it stands
      testLevel: 8, testGear: 2, testParty: [['warrior', 'Warrior'], ['archer', 'Archer'], ['cleric', 'Cleric'], ['wizard', 'Wizard']],
      phases: [
        { at: 1, skills: ['m_great_cleave', 'boss_toss'], rushEvery: 4 },
        { at: 0.67, skills: ['m_great_cleave', 'boss_toss', 'm_bellow'], rushEvery: 4, say: 'The Bull bellows, and something answers from the stair!',
          arrive: [{ kind: 'dire_wolf', name: 'Stair Hound', hp: 0.6, at: [[3, 1], [3, 0], [2, 1]] }, { kind: 'dire_wolf', name: 'Stair Hound', hp: 0.6, at: [[9, 1], [9, 0], [10, 1]] }] },
        { at: 0.34, skills: ['m_great_cleave', 'boss_toss', 'm_bellow'], rushEvery: 3, say: 'Blood in its eyes, the Bull calls up the stair again!',
          arrive: [{ kind: 'dire_wolf', name: 'Stair Hound', hp: 0.6, at: [[3, 1], [3, 0], [2, 1]] }, { kind: 'dire_wolf', name: 'Stair Hound', hp: 0.6, at: [[9, 1], [9, 0], [10, 1]] }] }
      ]
    },
    // A Calamity: a giant of 7 hexes that comes at its own level. Its stomps strike rings around it; its ice walls cut the arena in two.
    frost_colossus: {
      name: 'The Frost Colossus', class: 'ice_golem', skin: 'frost_colossus', map: 'boss_giants_tooth', size: 7, fixedLv: 20, hp: 5, power: 0.36,
      pace: 2, mv: 1, recover: 1,
      stomp: { ability: 'boss_stomp', need: 80, near: [1, 2], far: [3, 4] },
      wall: { ability: 'boss_icewall', need: 80, turns: 8, hp: 0.04 },
      react: { ability: 'boss_swat', far: 3, fx: { chill: 1 }, say: 'The Colossus swats a shard of ice back!' },
      breath: { ability: 'boss_breath', need: 80, len: 4 }, boulder: { ability: 'boss_boulder', need: 80, radius: 1 },
      testLevel: 8, partyLv: 18, testGear: 4, testParty: [['warrior', 'Warrior'], ['archer', 'Archer'], ['cleric', 'Cleric'], ['wizard', 'Wizard']],
      phases: [
        { at: 1, skills: ['m_slam'], rushEvery: 3, plan: ['stomp', 'boulder', 'stomp', 'wall'] },
        { at: 0.67, skills: ['m_slam'], rushEvery: 3, plan: ['wall', 'breath', 'stomp', 'boulder'], say: 'The Colossus roars, and the whole slope answers with falling ice!' },
        { at: 0.34, skills: ['m_slam'], rushEvery: 3, plan: ['double', 'breath', 'wall', 'double', 'boulder'], say: 'Cracks of blue light split its chest. It will not stop now!' }
      ]
    },
    // The bog is its strength: it mends while sitting in it. Fire dries a patch; nothing says so.
    crowned_mire: {
      name: 'The Crowned Mire', class: 'crowned_slime', map: 'boss_mire_heart', hp: 1.05, power: 0.27, // a wall, like the Bull
      pace: 2, recover: 1,
      surge: { ability: 'boss_surge', need: 80, radius: 1, warn: 'The bog swells.' },
      miasma: { ability: 'boss_surge', need: 80, radius: 3, warn: 'The Mire swells and the air turns foul.' },
      // Rot: heal is its share of health mended per stack on each of its turns; dot the share a fighter loses per stack
      rot: { heal: 0.0012, dot: 0.009, max: 10 },
      react: { ability: 'boss_splash', near: 1, say: 'The Mire splashes back!' },
      pool: { turns: 8, max: 21 }, sumps: [[3, 3], [6, 3], [3, 7], [6, 7], [1, 4], [8, 4], [0, 8], [9, 8]], // bog that is there from the start
      testLevel: 8, testGear: 2, testParty: [['warrior', 'Warrior'], ['archer', 'Archer'], ['cleric', 'Cleric'], ['wizard', 'Wizard']],
      phases: [
        { at: 1, skills: ['boss_spit', 'boss_tendril', 'boss_spray'], rushEvery: 4, marks: 2 },
        { at: 0.67, skills: ['boss_spit', 'boss_tendril', 'boss_spray'], rushEvery: 4, marks: 2, say: 'The Mire splits, and pieces of it crawl away!',
          arrive: [{ kind: 'bog_ooze', name: 'Mire Spawn', hp: 0.5, near: 1 }, { kind: 'bog_ooze', name: 'Mire Spawn', hp: 0.5, near: 1 }] },
        { at: 0.34, skills: ['boss_spit', 'boss_tendril', 'boss_spray'], rushEvery: 3, marks: 3, say: 'The Mire tears itself apart again, and the water boils!',
          arrive: [{ kind: 'bog_ooze', name: 'Mire Spawn', hp: 0.5, near: 1 }, { kind: 'bog_ooze', name: 'Mire Spawn', hp: 0.5, near: 1 }] }
      ]
    }
  };
  // The Bull's axe, the first mythic item: no tier and no price; its damage grows with the wielder (GAME_LOADOUT.mythicAt).
  D.gear.stairbreaker = { name: 'Stairbreaker', slot: 'MainHand', mythic: 1, paBonus: 6.9,
    desc: 'Mythic. The Stair Bull\'s axe. Two-handed. Its Attack is a charge of up to 3 hexes that strikes friend and foe. Grows with its wielder.',
    weapon: { family: 'axe', hands: 2, r: 1, c: 2, crit: 10, charge: 3 } };
  // The Colossus's heart (mythic): cold builds with every hit dealt or taken, then bursts.
  D.gear.frozen_heart = { name: 'Frozen Heart', slot: 'Accessory', mythic: 1, armor: 8, res: 8, frost: { need: 6, radius: 2, k: 1.6 },
    desc: 'Mythic. Every hit you deal or take adds cold. At 6 it bursts: every foe within 2 hexes takes cold damage and is frozen. Its damage grows with its wearer.' };
  // The Mire's crown (mythic): bog where you strike and mend, at the price of a step.
  D.gear.mire_crown = { name: 'Mire Crown', slot: 'Head', mythic: 1, weight: 'light', paBonus: 2, maBonus: 2, armor: 6, res: 6, statMods: { mv: -1 },
    bloom: 1, // poison laid on the wearer mends instead
    desc: 'Poison and Rot laid on you turn into stacks of Regen.' };
  const LO = window.GAME_LOADOUT;
  if (LO) {
    LO.registerAttacks();
    // a mythic can be picked in Skirmish only once its owner has been beaten
    const won = id => { try { return !!localStorage.getItem('coc_mythic_' + id); } catch (e) { return false; } };
    const f = LO.itemsFor; LO.itemsFor = function () { return f.apply(this, arguments).filter(id => !(D.gear[id] && D.gear[id].mythic) || won(id)); };
  }
  D.maps = D.maps || {};
  // The Giant's Tooth: a 12 x 14 snowfield under the peak, a frozen tarn in the middle (its art and breaking ice: arena_tooth.js).
  (function () {
    const W0 = 12, H0 = 14;
    const heights = [
      [4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4],
      [4, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 4],
      [3, 2, 1, 1, 1, 1, 1, 1, 1, 1, 2, 3]
    ].concat(Array.from({ length: 11 }, (_, i) => { const y = i + 3, e = y >= 4 && y <= 10 ? 2 : 1; return [e, y >= 5 && y <= 9 ? 2 : 1, 1, 1, 1, 1, 1, 1, 1, 1, y >= 5 && y <= 9 ? 2 : 1, e]; }));
    const voids = [[0, 13], [11, 13], [0, 12], [11, 0], [0, 0]];
    const props = {}, put = (k, ...at) => at.forEach(([x, y]) => { props[x + ',' + y] = k; });
    // the back wall (nobody climbs it)
    for (let x = 0; x < W0; x++) { if (!voids.some(v => v[0] === x && v[1] === 0)) put('crag', [x, 0]); put('crag', [x, 1]); }
    put('tooth', [6, 1]); put('peakL', [4, 1]); put('peakR', [8, 1]);
    put('icecluster', [2, 1], [9, 1], [1, 2], [10, 2]);
    put('crag', [0, 2], [11, 2]);
    put('frozen', [2, 6], [9, 6], [2, 10], [9, 10]);   // the challengers who came before, around the tarn
    put('pine', [0, 3], [11, 3], [0, 11], [11, 11], [11, 12]);
    put('icecluster', [0, 7], [11, 8]);
    put('ribs', [1, 4]); put('skull', [10, 4]);
    put('brazier', [2, 12], [9, 12]);
    put('banner', [1, 13], [10, 13]);
    const rocks = Object.keys(props).map(k => k.split(',').map(Number));
    // the tarn: the hexes within 2 of its middle
    const cube = (x, y) => { const q = x - ((y - (y & 1)) >> 1); return [q, y, -q - y]; };
    const hd = (a, b) => { const A = cube(...a), B = cube(...b); return Math.max(Math.abs(A[0] - B[0]), Math.abs(A[1] - B[1]), Math.abs(A[2] - B[2])); };
    const lake = [];
    for (let y = 0; y < H0; y++) for (let x = 0; x < W0; x++) if (hd([x, y], [6, 8]) <= 2) lake.push([x, y]);

    D.maps.boss_giants_tooth = {
      name: "The Giant's Tooth", theme: 'snow', asym: true, boss: true, arena: 'tooth',
      heights, voids, rocks, props, lake, haze: 4, mood: 'rgba(18,34,86,.16)',
      glow: [[2, 12, 1.6, 3.4, '255,150,60', .34], [9, 12, 1.6, 3.4, '255,150,60', .34], [2, 1, 4, 3.2, '90,220,255', .30], [9, 1, 4, 3.2, '90,220,255', .30], [6, 8, 1, 4.6, '80,200,255', .13]],
      spawns: {
        P: [[4, 13], [5, 13], [6, 13], [7, 13], [4, 12], [5, 12], [6, 12], [7, 12]],
        E: [[5, 4], [3, 2], [8, 2], [4, 2], [7, 2], [3, 3], [8, 3], [6, 2]]
      }
    };
  })();
  D.maps.boss_mire_heart = {
    name: 'The Heart of the Mire', theme: 'swamp', asym: true, boss: true,
    water: { '1,3': 1, '2,3': 1, '6,4': 1, '6,5': 1, '4,8': 1 }, // clear springs, knee deep: two pairs and a single
    heights: [
      [1,1,1,1,1,1,1,1,1,1],
      [1,1,1,1,1,1,1,1,1,1],
      [1,1,1,1,1,0,1,1,1,1],
      [1,1,1,0,1,1,1,1,1,1],
      [1,1,0,0,1,1,1,1,1,1],
      [1,1,1,1,1,1,1,0,0,1],
      [1,2,2,1,0,0,1,2,2,1],
      [1,2,2,1,1,1,1,2,2,1],
      [1,1,0,1,1,1,1,1,2,1],
      [1,1,0,0,1,1,1,1,1,1],
      [1,1,1,1,1,1,1,1,1,1],
      [1,1,1,1,1,1,1,1,1,1]],
    voids: [[0, 0], [9, 0], [0, 11], [9, 11]],
    rocks: [[0, 3], [0, 4], [9, 3], [9, 4], [9, 9], [0, 9], [2, 2], [7, 2], [0, 6], [8, 9], [2, 4], [7, 4], [3, 8], [6, 8], [1, 9]],
    props: { '0,3': 'd', '0,4': 'r', '9,3': 'd', '9,4': 'r', '9,9': 'd', '0,9': 'd', '2,2': 'd', '7,2': 'd', '0,6': 'd', '8,9': 'd', '2,4': 'r', '7,4': 'r', '3,8': 'r', '6,8': 'r', '1,9': 'r' },
    spawns: {
      P: [[3, 11], [4, 11], [5, 11], [6, 11], [3, 10], [4, 10], [5, 10], [6, 10]],
      E: [[4, 1], [5, 1], [4, 0], [5, 0], [3, 1], [6, 1], [4, 2], [6, 2]]
    }
  };
  // level the ground round the springs, so none of them spills over an edge
  { const m = D.maps.boss_mire_heart;
    for (const k in m.water) { const [x, y] = k.split(',').map(Number), o = y & 1 ? 1 : -1;
      for (const [a, b] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1], [x + o, y - 1], [x + o, y + 1]]) if (m.heights[b] && m.heights[b][a] < m.heights[y][x]) m.heights[b][a] = m.heights[y][x]; } }
  // The head of the Long Stair, in a storm (user, 2027-01-02: one kind of pillar, more of them and further apart, a more exciting map). The Bull's lair is
  // a terrace (5) over a great flight that has fallen away at its east end into a chasm. A gallery (4) leads off it down the west side to the floor (2),
  // where seven whole columns stand, each three hexes or more from the next. Letters are slopes, a half level: E 4.5, D 3.5, C 2.5; . is a drop.
  D.maps = D.maps || {};
  const ground = [
    '..555555555..',
    '.55555555555.',
    '.EE5EEEEE55..',
    '4422DDDD.....',
    '4422CCCC.....',
    '442222222....',
    '4422222222...',
    '4422222222...',
    'DD22222222222',
    'CC22222222222',
    '2222222222222',
    '2222222222222',
    '2222222222222',
    '..222222222..'];
  const SL = { E: 4.5, D: 3.5, C: 2.5 }, heights = [], voids = [], slopes = [], stairs = [];
  ground.forEach((row, y) => heights.push([...row].map((c, x) => { if (c === '.') { voids.push([x, y]); return 0; } if (SL[c]) { slopes.push([x, y, SL[c]]); stairs.push([x, y, 0, -1]); return Math.floor(SL[c]); } return +c; })));
  const props = { '6,0': 'a', '2,0': 'x', '10,0': 'x', '3,2': 'f', '9,2': 'f', '1,1': 'n', '11,1': 'n', '0,3': 'd', '9,7': 'b', '2,5': 'x', '0,11': 'N', '12,11': 'N', '2,13': 'f', '10,13': 'f' };
  D.bosses.stair_bull.pillars.forEach(p => { props[p.join()] = 'stair_column'; });
  D.maps.boss_stair_landing = {
    name: 'The Broken Stair', theme: 'ruins', asym: true, boss: true, weather: 'storm', hour: 'Dusk', heights, voids, slopes, stairs, props, rocks: Object.keys(props).map(k => k.split(',').map(Number)),
    mood: 'rgba(46,34,74,.18)', backdrop: { top: [22, 24, 44], low: [92, 66, 82], stars: 0 },
    glow: [[3, 2, 6.2, 2.6, '255,160,70', .36], [9, 2, 6.2, 2.6, '255,160,70', .36], [2, 13, 3.2, 2.4, '255,160,70', .32], [10, 13, 3.2, 2.4, '255,160,70', .32], [6, 0, 5.6, 2, '255,90,60', .24]],
    spawns: {
      P: [[5, 13], [6, 13], [7, 13], [4, 13], [8, 13], [3, 13], [9, 13], [6, 12]],
      E: [[6, 1], [5, 1], [7, 1], [4, 1], [8, 1], [5, 0], [7, 0], [4, 0]]
    }
  };
})();
