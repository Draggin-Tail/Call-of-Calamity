/* Boss definitions and their ground (design/boss_fights.md).
   GAME_DATA.bosses[id] = { name, class, map, hp (times the class's health), rush: { ability, need (charge time), stun }, pillars, phases:[{ at (share of health
   where it starts), skills, rushEvery (of its own turns), say, arrive:[{ kind, name, at:[spots] }] }], text (first-time notes) }. */
(function () {
  const D = window.GAME_DATA; if (!D) return;
  D.bosses = {
    stair_bull: {
      name: 'The Stair Bull', class: 'minotaur', map: 'boss_stair_landing', hp: 1.9,
      spd: 1, recover: 1, // extra Speed, and at most this many spent points delay its next turn: a lone boss must keep pace with a party
      rush: { ability: 'boss_rush', need: 80, stun: 1 },
      pillars: [[2, 4], [7, 4], [4, 6], [2, 8], [7, 8]], pillarHp: 1.5,
      testLevel: 8, testGear: 2, testParty: [['warrior', 'Warrior'], ['archer', 'Archer'], ['cleric', 'Cleric'], ['wizard', 'Wizard']],
      phases: [
        { at: 1, skills: ['m_great_cleave'], rushEvery: 3 },
        { at: 0.5, skills: ['m_great_cleave', 'm_bellow'], rushEvery: 2, say: 'The Bull bellows, and something answers from the stair!',
          arrive: [{ kind: 'dire_wolf', name: 'Stair Hound', hp: 0.6, at: [[3, 0], [2, 1], [1, 1]] }, { kind: 'dire_wolf', name: 'Stair Hound', hp: 0.6, at: [[6, 0], [7, 1], [8, 1]] }] }
      ],
      text: {
        boss_rush: { title: 'It is about to charge', text: 'The red hexes show where. It lands before the Bull acts again, so move your people out. Leave a pillar at the far end and it will run into it.' },
        boss_phase: { title: 'The Bull is angry', text: 'It charges more often now, it can bellow, and it has company.' }
      }
    }
  };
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
