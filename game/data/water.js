// Water, stage 1: the look only (design/water.md). map.water = { 'x,y': depth 1..4 }; it lies only on flat tiles and falls down cliffs.
// No rule reads it yet.
(function () {
  'use strict';
  const D = window.GAME_DATA; if (!D) return;
  const heights = [
    [3,3,3,3,3,3,3,3,3,3],
    [3,3,3,3,3,3,3,3,3,3],
    [3,3,3,3,3,3,3,3,3,3],
    [2,2,3,3,3,3,3,3,2,2],
    [2,1,0,0,0,0,0,0,1,2],
    [1,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,1],
    [1,1,0,0,0,0,0,0,1,1],
    [1,1,1,0,0,0,0,1,1,1],
    [1,1,1,1,0,0,1,1,1,1],
    [1,1,1,1,0,0,1,1,1,1],
    [1,1,1,1,0,0,1,1,1,1]];
  // one digit a tile: how deep the water on it is
  const depth = [
    '...1221...',
    '...1221...',
    '...1221...',
    '...1221...',
    '..233332..',
    '.12344321.',
    '.12344321.',
    '..123321..',
    '...1221...',
    '....11....',
    '....11....',
    '....11....'];
  const water = {};
  depth.forEach((row, y) => [...row].forEach((c, x) => { if (c !== '.') water[x + ',' + y] = +c; }));
  D.maps = D.maps || {};
  D.maps.water_falls = {
    name: 'Silverfall (water look)', theme: 'forest', asym: true, boss: true, heights, water,
    rocks: [[0, 0], [9, 0], [1, 1], [8, 2], [0, 9], [9, 10], [2, 10], [8, 0]],
    props: { '0,0': 't', '9,0': 't', '1,1': 't', '8,2': 't', '0,9': 't', '9,10': 't', '2,10': 'r', '8,0': 'b' },
    spawns: { P: [[2, 5], [3, 6], [5, 5], [5, 8], [6, 4], [3, 4], [4, 10], [5, 9]], E: [[3, 2], [4, 1], [6, 2], [5, 3], [2, 1], [7, 1], [2, 2], [7, 2]] }
  };
})();
