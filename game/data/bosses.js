/* Boss definitions and their ground (design/boss_fights.md).
   GAME_DATA.bosses[id] = { name, class, map, hp (times the class's health), rush: { ability, need (charge time), stun }, pillars, phases:[{ at (share of health
   where it starts), skills, rushEvery (of its own turns), say, arrive:[{ kind, name, at:[spots] }] }] }. The player is told nothing about how to beat it. */
(function () {
  const D = window.GAME_DATA; if (!D) return;
  D.bosses = {
    stair_bull: {
      name: 'The Stair Bull', class: 'minotaur', map: 'boss_stair_landing', hp: 4.4, power: 0.75, // a wall: long and wearing, meant to be prepared for
      spd: 1, recover: 1, // extra Speed, and at most this many spent points delay its next turn: a lone boss must keep pace with a party
      rush: { ability: 'boss_rush', need: 80, stun: 1 },
      pillars: [[2, 4], [7, 4], [4, 6], [2, 8], [7, 8]], pillarHp: 1.5,
      testLevel: 8, testGear: 2, testParty: [['warrior', 'Warrior'], ['archer', 'Archer'], ['cleric', 'Cleric'], ['wizard', 'Wizard']],
      phases: [
        { at: 1, skills: ['m_great_cleave'], rushEvery: 3 },
        { at: 0.67, skills: ['m_great_cleave', 'm_bellow'], rushEvery: 3, say: 'The Bull bellows, and something answers from the stair!',
          arrive: [{ kind: 'dire_wolf', name: 'Stair Hound', hp: 0.6, at: [[3, 0], [2, 1], [1, 1]] }, { kind: 'dire_wolf', name: 'Stair Hound', hp: 0.6, at: [[6, 0], [7, 1], [8, 1]] }] },
        { at: 0.34, skills: ['m_great_cleave', 'm_bellow'], rushEvery: 2, say: 'Blood in its eyes, the Bull calls up the stair again!',
          arrive: [{ kind: 'dire_wolf', name: 'Stair Hound', hp: 0.6, at: [[3, 0], [2, 1], [1, 1]] }, { kind: 'dire_wolf', name: 'Stair Hound', hp: 0.6, at: [[6, 0], [7, 1], [8, 1]] }] }
      ]
    }
  };
  // The Bull's axe, the first mythic item: no tier and no price; its damage grows with the wielder (GAME_LOADOUT.mythicAt).
  D.gear.stairbreaker = { name: 'Stairbreaker', slot: 'MainHand', mythic: 1, paBonus: 6.9,
    desc: 'Mythic. The Stair Bull\'s axe. Two-handed. Its Attack is a charge of up to 3 hexes that strikes friend and foe. Grows with its wielder.',
    weapon: { family: 'axe', hands: 2, r: 1, c: 2, crit: 10, charge: 3 } };
  const LO = window.GAME_LOADOUT;
  if (LO) {
    LO.registerAttacks();
    // a mythic can be picked in Skirmish only once its owner has been beaten
    const won = id => { try { return !!localStorage.getItem('coc_mythic_' + id); } catch (e) { return false; } };
    const f = LO.itemsFor; LO.itemsFor = function () { return f.apply(this, arguments).filter(id => !(D.gear[id] && D.gear[id].mythic) || won(id)); };
  }
  // The landing: a terrace at the head of a broken stair, a floor of five pillars below it, drops along the sides.
  D.maps = D.maps || {};
  const rows = [2, 2, 2, 1, 0, 0, 0, 0, 0, 0, 0, 0];
  const voids = [[0, 0], [9, 0], [0, 4], [0, 5], [9, 6], [9, 7], [0, 11], [9, 11]];
  D.maps.boss_stair_landing = {
    name: 'The Broken Stair', theme: 'ruins', asym: true, boss: true,
    heights: rows.map(h => Array(10).fill(h)), voids, rocks: [], props: {},
    spawns: {
      P: [[3, 11], [4, 11], [5, 11], [6, 11], [3, 10], [4, 10], [5, 10], [6, 10]],
      E: [[4, 1], [5, 1], [4, 0], [5, 0], [3, 1], [6, 1], [4, 2], [5, 2]]
    }
  };
})();
