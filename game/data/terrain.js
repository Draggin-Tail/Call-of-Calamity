/* Terrain rules shared by the game (index.html) and the simulator (data/simEngine.js): slopes, cliffs, leaps and pulls.
   design/visual_pass.md, "Height scale and step rule" (agreed with the user, 2026-11-28).

   A map may list `slopes: [[x, y, h], ...]`: those tiles stand at height h and their tops tilt to meet the tiles around them, at most half a
   level up or down from h at any corner. A slope at x.5 between whole levels is steep (1 level a tile); one at x.25 or x.75 is gentle (half a
   level a tile). A flat tile may stand at a half level (a half block, written in the map's heights): a free half step.
   A step is measured at the edge the two tiles share. Where the two sides meet within half a level it is free (slopes, ramps, half steps);
   otherwise it is a cliff, and its height must be within the unit's Jump, going up or down.
   A unit can leap straight over gaps (holes in the map, deep water, lava): 1 hex per 2 Jump, onto ground within its Jump of the take-off.
   A pull takes whichever step gets closest to the puller, around obstacles, and drags its target across gaps; a push stays a straight line.

   Each engine calls GAME_TERRAIN.make(ctx) with accessors that read its live map, so tests that change heights or rocks see the change:
     ctx.ht(x, y), ctx.inb(x, y), ctx.isSlope(key), ctx.noBlend(key) (tiles a slope never meets, such as holes), ctx.gapAt(key) */
window.GAME_TERRAIN = (function () {
  const nb6 = (x, y) => y & 1
    ? [[x + 1, y - 1], [x + 1, y], [x + 1, y + 1], [x, y + 1], [x - 1, y], [x, y - 1]]
    : [[x, y - 1], [x + 1, y], [x, y + 1], [x - 1, y + 1], [x - 1, y], [x - 1, y - 1]];
  // nb6 index i is the neighbour across edge i, which runs from corner i to corner i+1 (corners from the top, clockwise)
  // a height as players read it: 2, 2½, and on gentle slopes (which rise half a level a tile) 2¼ or 2¾
  const fmtH = h => { if (h < 0) return '-' + fmtH(-h); const f = h - Math.floor(h); return Number.isInteger(h) ? String(h) : (Math.floor(h) || '') + (f < .375 ? '¼' : f < .625 ? '½' : '¾'); };
  const free = d => Math.abs(d) <= .5 ? 0 : d; // half a level or less is not a climb

  function make(ctx) {
    const { ht, inb, isSlope, noBlend, gapAt } = ctx;
    // A slope corner is shared with the tiles that meet there: the average of the slopes, snapped to a flat neighbour within half a level,
    // and kept within half a level of the tile itself, so neighbouring slopes join without seams.
    function corner(x, y, i) {
      const h = ht(x, y); if (!isSlope(x + ',' + y)) return h;
      const N = nb6(x, y), at = [[x, y], N[(i + 5) % 6], N[i]].filter(([a, b]) => inb(a, b) && !noBlend(a + ',' + b));
      // (a slope more than a level and a quarter away is across a cliff: it is not met)
      const sl = at.filter(([a, b]) => isSlope(a + ',' + b) && Math.abs(ht(a, b) - h) <= 1.25).map(([a, b]) => ht(a, b)), fl = at.filter(([a, b]) => !isSlope(a + ',' + b)).map(([a, b]) => ht(a, b));
      const avg = sl.reduce((t, v) => t + v, 0) / sl.length;
      const f = fl.filter(v => Math.abs(v - avg) <= .5).sort((p, q) => Math.abs(p - avg) - Math.abs(q - avg))[0];
      return Math.max(h - .5, Math.min(h + .5, f != null ? f : avg));
    }
    const edgeH = (x, y, i) => isSlope(x + ',' + y) ? (corner(x, y, i) + corner(x, y, (i + 1) % 6)) / 2 : ht(x, y);
    // the cliff a step crosses: + up, - down, 0 when the ground meets
    function cliff(ax, ay, bx, by) {
      if (ctx.edgeWall && ctx.edgeWall(ax, ay, bx, by)) return 99; // a wall standing on the edge between the two hexes
      const i = nb6(ax, ay).findIndex(([a, b]) => a === bx && b === by);
      if (i < 0) return free(ht(bx, by) - ht(ax, ay));
      return free(edgeH(bx, by, (i + 3) % 6) - edgeH(ax, ay, i));
    }
    const canStep = (ax, ay, bx, by, jump) => Math.abs(cliff(ax, ay, bx, by)) <= jump;
    // Moves a step costs (user, 2026-11-29): 1, plus a flat 1 for climbing up any ledge (a cliff within the unit's Jump), whatever its height.
    // Slopes and half steps meet within half a level, so they cost 1; going down costs 1. Above the unit's Jump the step is not allowed at all (canStep).
    const rise = (from, to) => free(to - from) > 0 ? 1 : 0;
    const stepCost = (ax, ay, bx, by) => cliff(ax, ay, bx, by) > 0 ? 2 : 1;
    // leaps from (x,y) over at most L gap tiles in each direction: [{x, y, n}], n = hexes moved (gaps crossed + 1)
    // also: a further kind of gap for this leap only (the game passes open water, which can be jumped as well as waded)
    function leaps(x, y, L, also) {
      const out = []; if (L < 1) return out;
      const gap = k => gapAt(k) || !!also && also(k);
      for (let i = 0; i < 6; i++) {
        let [cx, cy] = nb6(x, y)[i], s = 0;
        while (s < L && inb(cx, cy) && gap(cx + ',' + cy)) { s++;[cx, cy] = nb6(cx, cy)[i]; }
        if (s && inb(cx, cy) && !gap(cx + ',' + cy)) out.push({ x: cx, y: cy, n: s + 1, dir: i });
      }
      return out;
    }
    const leapLen = jump => Math.floor(jump / 2);
    // A pull (user, 2026-11-28) always tries to move its target toward the puller, around obstacles if it must: it plans the cheapest route
    // to a tile beside the puller (or as near as it can get) whose steps never move away from the puller, then follows it as far as the pull
    // reaches, so a short pull can take a sideways step around a rock. It does nothing when no route gets any closer. A route can drag across gaps (each hex crossed costs one hex of the pull); it can't climb a cliff higher than the target's Jump.
    // Ties go to the straighter line. blocked(x,y) says a tile is taken (rock or unit). Returns [[x, y, drop], ...].
    function pullSteps(t, from, hexes, jump, blocked, dist) {
      const px = (x, y) => [x + (y & 1 ? .5 : 0), y * .8660254], f0 = px(from.x, from.y), key = (x, y) => x + ',' + y;
      const start = key(t.x, t.y), best = new Map([[start, { c: 0, x: t.x, y: t.y, prev: null, drop: 0, d: dist(t, from) }]]), open = [start], done = new Set();
      const near = from.into ? 0 : 1; if (best.get(start).d <= near) return [];   // into: a well's centre hex is itself a destination
      while (open.length) {
        open.sort((a, b) => best.get(a).c - best.get(b).c); const k = open.shift(); if (done.has(k)) continue; done.add(k);
        const n0 = best.get(k), a0 = px(n0.x, n0.y), vx = f0[0] - a0[0], vy = f0[1] - a0[1], vl = Math.hypot(vx, vy) || 1;
        if (n0.d <= near) continue;
        const cand = [];
        for (const [a, b] of nb6(n0.x, n0.y)) if (inb(a, b) && !gapAt(key(a, b))) cand.push({ x: a, y: b, n: 1, rise: cliff(n0.x, n0.y, a, b) });
        for (const l of leaps(n0.x, n0.y, 3)) cand.push({ x: l.x, y: l.y, n: l.n, rise: free(ht(l.x, l.y) - ht(n0.x, n0.y)) });
        const sc = q => { const c = px(q.x, q.y); return ((c[0] - a0[0]) * vx + (c[1] - a0[1]) * vy) / (Math.hypot(c[0] - a0[0], c[1] - a0[1]) * vl); };
        cand.sort((p, q) => sc(q) - sc(p)); // straighter first, so it wins ties
        for (const q of cand) {
          const k2 = key(q.x, q.y), c = n0.c + q.n, d = dist({ x: q.x, y: q.y }, from);
          if (blocked(q.x, q.y) || q.rise > jump || d > n0.d || d < near) continue;
          const o = best.get(k2); if (o && o.c <= c) continue;
          best.set(k2, { c, x: q.x, y: q.y, prev: k, drop: Math.max(0, -q.rise), d }); open.push(k2);
        }
      }
      // the end: the nearest reachable tile to the puller, then the cheapest, then the straightest (first found)
      let end = null; for (const [k, v] of best) if (k !== start && (!end || v.d < end.d || v.d === end.d && v.c < end.c)) end = v;
      if (!end || end.d >= best.get(start).d) return [];
      const route = []; for (let v = end; v && v.prev !== null; v = best.get(v.prev)) route.unshift(v);
      const steps = []; for (const v of route) { if (v.c > hexes) break; steps.push([v.x, v.y, v.drop]); } // as far as the pull reaches; never stops over a gap
      return steps;
    }
    // which way a slope faces (downhill, in world units), for light and shade; null on flat ground
    function downhill(x, y) {
      if (!isSlope(x + ',' + y)) return null;
      let gx = 0, gy = 0;
      for (let i = 0; i < 6; i++) { const an = (-90 + 60 * i) * Math.PI / 180, z = corner(x, y, i); gx += z * Math.cos(an); gy += z * Math.sin(an); }
      const l = Math.hypot(gx, gy); return l < 1e-6 ? null : [-gx / l, -gy / l, l / 3];
    }
    return { corner, edgeH, cliff, canStep, stepCost, rise, leaps, leapLen, pullSteps, downhill };
  }
  return { make, nb6, fmtH, free };
})();
