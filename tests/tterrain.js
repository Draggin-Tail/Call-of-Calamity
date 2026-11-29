// Terrain rules (game/data/terrain.js; design/visual_pass.md "Height scale and step rule"): slopes meet their neighbours, a step is measured
// at the shared edge (free within half a level, otherwise a cliff within Jump), leaps over gaps, pulls that find their way, half heights shown as ½.
// Also checks every map's `slopes` list. Run: cd tests && node tterrain.js | grep -v ^PASS
global.window = {};
require('../game/data/terrain.js');
const T = window.GAME_TERRAIN;
const w = require(process.env.LD || './real_ld.js')(); const D = w.GAME_DATA;
let fails = 0; const ok = (n, c, info) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c || !info ? '' : '  [' + info + ']')); if (!c) fails++; };

// a small board: heights by row, slopes, gaps and rocks as sets of "x,y"
function board(rows, slopes = {}, gaps = [], rocks = []) {
  const HT = rows.map(r => r.split('').map(Number)), S = new Set(Object.keys(slopes)), G = new Set(gaps), R = new Set(rocks);
  for (const [k, h] of Object.entries(slopes)) { const [x, y] = k.split(',').map(Number); HT[y][x] = h; }
  const inb = (x, y) => x >= 0 && y >= 0 && y < HT.length && x < HT[0].length;
  const tr = T.make({ ht: (x, y) => HT[y][x], inb, isSlope: k => S.has(k), noBlend: k => G.has(k), gapAt: k => G.has(k) });
  return { HT, tr, inb, R, G };
}
const cube = p => ({ q: p.x - (p.y - (p.y & 1)) / 2, r: p.y });
const dist = (a, b) => { const A = cube(a), B = cube(b), dq = A.q - B.q, dr = A.r - B.r; return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2; };

// a ramp: row 0 at 1, row 1 slopes at 1/2, row 2 at 0
{
  const { tr } = board(['1111', '0000', '0000'], { '0,1': .5, '1,1': .5, '2,1': .5, '3,1': .5 });
  ok('walking up a ramp is free (ground 0 to slope 1/2)', tr.cliff(1, 2, 1, 1) === 0);
  ok('and from the slope onto the top at 1', tr.cliff(1, 1, 1, 0) === 0 && tr.cliff(1, 1, 2, 0) === 0);
  ok('a Jump 0 unit can take the ramp both ways', tr.canStep(1, 2, 1, 1, 0) && tr.canStep(1, 1, 1, 0, 0) && tr.canStep(1, 0, 1, 1, 0));
  ok('slope corners touching the top sit at 1 and those touching the ground at 0', tr.corner(1, 1, 0) === 1 && tr.corner(1, 1, 3) === 0);
  ok('a slope faces downhill (toward the ground row)', (() => { const d = tr.downhill(1, 1); return d && d[1] > .5; })());
  ok('flat ground has no facing', tr.downhill(1, 2) === null);
}
// cliffs: up and down need Jump
{
  const { tr } = board(['0200', '0000']);
  ok('a 2-level cliff up is +2', tr.cliff(0, 0, 1, 0) === 2);
  ok('and down is -2', tr.cliff(1, 0, 2, 0) === -2);
  ok('Jump 1 can neither climb nor drop 2', !tr.canStep(0, 0, 1, 0, 1) && !tr.canStep(1, 0, 2, 0, 1));
  ok('Jump 2 can do both', tr.canStep(0, 0, 1, 0, 2) && tr.canStep(1, 0, 2, 0, 2));
}
{
  const { tr } = board(['0000'], { '1,0': .5 });
  ok('a flat half step is free', tr.cliff(2, 0, 1, 0) === 0);
}
{
  const { tr } = board(['0000'], { '1,0': 1.5 });
  ok('a lone slope with nothing to meet stays flat: a 1 1/2 cliff that Jump 1 cannot climb', tr.cliff(0, 0, 1, 0) === 1.5 && !tr.canStep(0, 0, 1, 0, 1));
}
// leaps: 1 hex per 2 Jump, straight, onto ground
{
  const { tr } = board(['00000'], {}, ['1,0', '2,0']);
  ok('Jump 1 leaps nothing (leapLen 0)', tr.leapLen(1) === 0 && tr.leaps(0, 0, 0).length === 0);
  ok('Jump 2 (1 hex) cannot clear a 2-hex gap', !tr.leaps(0, 0, 1).some(l => l.x === 3));
  ok('Jump 4 (2 hexes) clears it, landing 3 hexes on', tr.leaps(0, 0, 2).some(l => l.x === 3 && l.y === 0 && l.n === 3));
}
// pulls: closest step to the puller, around rocks, across gaps
{
  const { tr, R, HT } = board(['00000', '00000', '00000']);
  R.add('2,1');
  const steps = tr.pullSteps({ x: 4, y: 1 }, { x: 0, y: 1 }, 3, 1, (x, y) => R.has(x + ',' + y), dist);
  ok('a pull steps around a rock instead of stopping (' + steps.map(s => s[0] + ',' + s[1]).join(' > ') + ')', steps.length >= 2 && !steps.some(s => s[0] === 2 && s[1] === 1));
  ok('no pull step moves away from the puller', steps.every((s, i) => dist({ x: s[0], y: s[1] }, { x: 0, y: 1 }) <= dist(i ? { x: steps[i - 1][0], y: steps[i - 1][1] } : { x: 4, y: 1 }, { x: 0, y: 1 })));
  const one = tr.pullSteps({ x: 3, y: 1 }, { x: 0, y: 1 }, 1, 1, (x, y) => R.has(x + ',' + y), dist);
  ok('a 1-hex pull blocked by a rock still steps sideways onto the way around (' + one.map(s => s[0] + ',' + s[1]) + ')', one.length === 1);
  ok('a pull with no way closer does nothing', tr.pullSteps({ x: 1, y: 0 }, { x: 4, y: 0 }, 2, 1, (x, y) => !(x === 1 && y === 0), dist).length === 0);
  void HT;
}
{
  const { tr } = board(['000000'], {}, ['2,0']);
  const s3 = tr.pullSteps({ x: 4, y: 0 }, { x: 0, y: 0 }, 3, 1, () => false, dist);
  ok('a 3-hex pull drags across a 1-hex gap (' + s3.map(s => s[0] + ',' + s[1]).join(' > ') + ')', s3.some(s => s[0] === 1) && !s3.some(s => s[0] === 2));
  const s1 = tr.pullSteps({ x: 3, y: 0 }, { x: 0, y: 0 }, 1, 1, () => false, dist);
  ok('a 1-hex pull cannot land partway over a gap', s1.length === 0);
}
{
  const { tr } = board(['0300']);
  ok('a pull cannot drag a Jump 1 unit up a 3-level wall', tr.pullSteps({ x: 2, y: 0 }, { x: 0, y: 0 }, 2, 1, () => false, dist).length === 0);
}
ok('heights show halves', T.fmtH(0.5) === '½' && T.fmtH(1.5) === '1½' && T.fmtH(2) === '2' && T.fmtH(-1.5) === '-1½');

// every map's slopes: in bounds, on open ground, on a quarter level (x.25 / x.75 are gentle slopes, user 2026-11-29), 0 to 10
const bad = [];
for (const [id, m] of Object.entries(D.maps)) {
  const H = m.heights.length, W = m.heights[0].length, V = new Set((m.voids || []).map(v => v + '')), R = new Set((m.rocks || []).map(v => v + ''));
  for (const s of m.slopes || []) {
    const [x, y, h] = s, k = x + ',' + y;
    if (s.length !== 3 || x < 0 || y < 0 || x >= W || y >= H) bad.push(id + ' slope out of bounds ' + s);
    else if (V.has(k) || R.has(k)) bad.push(id + ' slope on a hole or rock ' + k);
    else if (!(h >= 0 && h <= 10 && h * 4 === Math.round(h * 4))) bad.push(id + ' slope height ' + h + ' at ' + k);
  }
}
ok('every map slope is in bounds, on open ground, on a quarter level', !bad.length, bad.slice(0, 5).join('; '));

console.log(fails ? fails + ' FAILED' : 'ALL PASS');
