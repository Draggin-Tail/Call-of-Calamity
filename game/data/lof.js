/* Line of fire (design/line_of_fire.md): which shots terrain can stop, shared by the game (index.html) and the simulator (data/simEngine.js).
   A shot runs from 1 level above the shooter's feet to 1 level above the target's, across the hexes between them. Ground, a tall prop,
   a building or an inner wall that rises above it stops it. A shot that may arc (bows 2 levels, javelins and thrown things 1) takes the
   lowest arc that clears. Where the line runs along the edge between two hexes, it passes if either side is clear.
   Which skills are shots, and how high each may arc, is GAME_LOADOUT.shot(u, A); this file only knows the ground.

   GAME_LOF.make({ ht(x, y), map(), extra?(x, y) }): map() is the battle map in play (its voids, rocks, props, buildings, landmarks and
   edgeWalls are read from it, once per map), extra is anything standing on a tile right now (a shut siege gate). */
window.GAME_LOF = (function () {
  const EYE = 1, EPS = 1e-6, EMPTY = {};
  // levels a prop adds to the ground under it, and what to call it
  const PROP = { t: [2, 'a tree'], d: [2, 'a dead tree'], p: [2, 'a pillar'], i: [2, 'an ice spire'], k: [2, 'a crystal'], n: [1, 'a banner pole'], o: [2, 'an obelisk'],
    T: [3, 'an ancient tree'], R: [2, 'a great root'], M: [2, 'giant mushrooms'], S: [2, 'a standing stone'], z: [2, 'a column'], G: [2, 'a glass spire'], I: [3, 'a great beacon'],
    Y: [2, 'the gallows'], A: [2, 'a granite crag'], X: [2, 'a pit headframe'], J: [2, "a giant's tooth"], W: [2, 'giant ribs'], N: [2, 'a broken arch'], h: [0, 'a wall'],
    b: [1, 'a boulder'], c: [1, 'crates'], g: [1, 'a gravestone'], e: [1, 'a tent'], j: [1, 'a throne'], a: [1, 'an altar'], u: [1, 'a vat'], x: [1, 'bones'], f: [1, 'a brazier'],
    E: [1, 'a table'], V: [1, 'barrels'], '{': [1, 'a wagon'], H: [1, 'a haystack'], L: [2, 'a lantern post'], C: [1, 'a cairn'], Q: [1, 'a log stack'], K: [1, 'a lime kiln'],
    '&': [2, 'a hearth'], '$': [2, 'a door'], ')': [1, 'a notice post'], '(': [1, 'a signpost'], '<': [1, 'a banner'] };
  const SOLID = { palisade: [2, 'the palisade'], well: [1, 'a well'], fountain: [1, 'a fountain'] };
  const key = (x, y) => x + ',' + y, keyOf = r => Array.isArray(r) ? r.join(',') : r;
  const cube = (x, y) => [x - ((y - (y & 1)) >> 1), y];
  function hexRound(q, r) {
    const s = -q - r; let a = Math.round(q), b = Math.round(r); const c = Math.round(s), dq = Math.abs(a - q), dr = Math.abs(b - r), ds = Math.abs(c - s);
    if (dq > dr && dq > ds) a = -b - c; else if (dr > ds) b = -a - c;
    return [a + ((b - (b & 1)) >> 1), b]; // back to x, y
  }

  function make(ctx) {
    const cache = new WeakMap();
    function info(bf) {
      let I = cache.get(bf); if (I) return I;
      const voids = new Set((bf.voids || []).map(keyOf)), solid = new Map(), props = bf.props || {};
      const kinds = new Map((bf.buildings || []).flatMap(b => b.tiles.map(t => [keyOf(t), b.kind])));
      const scenery = new Set((bf.landmarks || []).flatMap(l => (l.under || []).map(keyOf)));
      for (const k of (bf.rocks || []).map(keyOf)) {
        const p = PROP[props[k]];
        if (p) solid.set(k, p);
        else if (props[k]) continue; // water, lava, reeds, flowers: flat
        else solid.set(k, SOLID[kinds.get(k)] || (scenery.has(k) ? [3, 'a tower'] : [1, 'an obstacle']));
      }
      const walls = new Set();
      for (const [ax, ay, bx, by, kd] of bf.edgeWalls || []) if (kd !== 'g') { walls.add(ax + ',' + ay + '>' + bx + ',' + by); walls.add(bx + ',' + by + '>' + ax + ',' + ay); }
      I = { voids, solid, walls, wallH: bf.edgeH || 4, props };
      cache.set(bf, I); return I;
    }
    // The arc a shot from (ax,ay) to (bx,by) needs: { peak (0 = flat clears), x, y, name (what stands highest in the way) }.
    function need(ax, ay, bx, by, noExtra) {
      const I = info(ctx.map() || EMPTY), A = cube(ax, ay), B = cube(bx, by), dq = B[0] - A[0], dr = B[1] - A[1], d = (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2;
      if (d < 2) return { peak: 0 };
      const z0 = ctx.ht(ax, ay) + EYE, z1 = ctx.ht(bx, by) + EYE;
      let best = null;
      for (const e of [1e-6, -1e-6]) { // the two ways round a line that runs along hex edges
        let worst = { peak: 0 }, px = ax, py = ay;
        for (let i = 1; i <= d; i++) {
          const f = i / d, [x, y] = i === d ? [bx, by] : hexRound(A[0] + dq * f + e, A[1] + dr * f + 2 * e), k = key(x, y);
          const take = (top, t, name) => { const line = z0 + (z1 - z0) * t, over = top - line; if (over <= EPS) return; const peak = over / (4 * t * (1 - t)); if (peak > worst.peak) worst = { peak, x, y, name }; };
          if (I.walls.size && I.walls.has(px + ',' + py + '>' + k)) take(Math.max(ctx.ht(px, py), ctx.ht(x, y)) + I.wallH, (i - .5) / d, 'a wall');
          if (i < d && !I.voids.has(k)) {
            const g = ctx.ht(x, y), s = I.solid.get(k), x2 = noExtra || !ctx.extra ? 0 : ctx.extra(x, y);
            const up = Math.max(s ? s[0] : 0, x2 ? x2.h : 0);
            take(g + up, f, x2 && x2.h >= (s ? s[0] : 0) ? x2.name : s ? (I.props[k] === 'h' ? 'a wall' : s[1]) : I.props[k] === 'h' ? 'a wall' : 'high ground');
          }
          px = x; py = y;
        }
        if (!best || worst.peak < best.peak) best = worst;
      }
      return best;
    }
    return { need };
  }
  return { make, EYE };
})();
