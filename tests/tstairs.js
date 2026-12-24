// Stairs (game/stairs.js): every stair tile is on the slope it draws, with a lower step or floor behind it. Run: cd tests && node tstairs.js
const M = require(process.env.LD || './real_ld.js')().GAME_DATA.maps; let fails = 0, n = 0;
const nb = (x, y) => y & 1 ? [[x + 1, y - 1], [x + 1, y], [x + 1, y + 1], [x, y + 1], [x - 1, y], [x, y - 1]] : [[x, y - 1], [x + 1, y], [x, y + 1], [x - 1, y + 1], [x - 1, y], [x - 1, y - 1]];
for (const id in M) { const m = M[id], S = new Map((m.slopes || []).map(([x, y, h]) => [x + ',' + y, h])), V = new Set((m.voids || []).map(String)), F = new Set((m.flights || []).flatMap(f => f.tiles.map(String))), bad = [];
  const h = (x, y) => S.has(x + ',' + y) ? S.get(x + ',' + y) : V.has(x + ',' + y) || !m.heights[y] ? undefined : m.heights[y][x];
  for (const [x, y, ux, uy] of m.stairs || []) { const k = x + ',' + y; if (F.has(k)) continue; n++; if (!S.has(k)) { bad.push(k + ' is no slope'); continue; }
    const behind = nb(x, y).map(([a, b], i) => [h(a, b), Math.cos((i - 1) * Math.PI / 3) * ux + Math.sin((i - 1) * Math.PI / 3) * uy]).filter(([z, d]) => z !== undefined && d < -.8).map(([z]) => z);
    if (behind.length && !behind.some(z => z < S.get(k) && S.get(k) - z <= 1)) bad.push(k + ' has no step down behind it (' + behind + ')'); }
  if (bad.length) { fails++; console.log('FAIL ' + id + ': ' + bad.join('; ')); } }
console.log(fails ? fails + ' FAILED' : 'PASS ' + n + ' stair tiles'); process.exitCode = fails ? 1 : 0;
