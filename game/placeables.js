// What skills put on the board, as painted objects (user, 2026-12-29; pictures: Project doc design/art_prompts_skills.md, cut by
// tools/props/build.py into props/sk_*.png, four frames each). They stand among the units in the painter's order, so what is in front covers
// them and they cover what is behind (COMPOSE in index.html asks for `at` and `draw`); traps and caltrops lie flat and are painted with the
// ground (`flat`, from drawTile). Used up or broken, a thing is simply gone: no remains (user). The fourth frame of most strips is unused.
(() => {
  // h: how tall the tallest frame stands, in tile radii (a person is 2.3; totems at half a person's height: user, 2026-12-29); dy: how far below the hex's middle its foot is
  const ART = { ward: { h: 1.18, dy: .26 }, flame: { h: 1.3, dy: .24 }, tide: { h: 1.1, dy: .24 }, keg: { h: 1.2, dy: .32 }, rod: { h: 3.1, dy: .16 }, banner: { h: 3.5, dy: .2 }, living_wall: { h: 1.95, dy: .55 }, tree: { h: 2.8, dy: .3, ghost: 1 },
    seedling: { h: 1.9, dy: .3 }, shields: { h: 1.62, dy: .72 }, cart: { h: 2.05, dy: .5 }, bear_trap: { h: 1.12, dy: .5 }, explosive_trap: { h: 1.25, dy: .5 }, oil_trap: { h: 1.25, dy: .45 }, caltrops: { h: 1.05, dy: .5 } };
  const strip = n => window.PROPART && PROPART.strip('sk_' + n), hash = (x, y, n) => ((x * 7 + y * 13 + x * y) % n + n) % n, born = new WeakMap();
  const GHOST = {};
  function ghostly(kind, im) { // the Tree of Life is a spirit of a tree (user, 2026-12-29): its picture washed in pale green, once
    if (GHOST[kind]) return GHOST[kind]; const c = GHOST[kind] = document.createElement('canvas'), q = c.getContext('2d'); c.width = im.width; c.height = im.height;
    q.drawImage(im, 0, 0); q.globalCompositeOperation = 'source-atop'; q.fillStyle = 'rgba(165,255,222,.42)'; q.fillRect(0, 0, c.width, c.height); return c;
  }
  function draw(g, kind, i, cx, cy, R) { // returns the screen height of its top, or null while the picture is on its way
    const pic = strip(kind), A = ART[kind]; if (!pic) return null; const im = A.ghost ? ghostly(kind, pic) : pic;
    const fw = im.width / 4, k = R * A.h / im.height, foot = cy + R * A.dy;
    g.save(); if (A.ghost) g.globalAlpha = .74 + .08 * Math.sin(performance.now() / 700); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(im, i * fw, 0, fw, im.height, cx - fw * k / 2, foot - im.height * k, fw * k, im.height * k); g.restore();
    return foot - im.height * k;
  }
  // what a totem shows: cracked at half health, awake while the one whose turn it is stands in its reach, else at rest
  const totem = (t, active, reaches) => t.totem === 'keg' ? 0 : t.hp <= t.max / 2 ? 2 : active && reaches(t, active) ? 1 : 0;
  const cart = c => { const o = c.cartOf; return o && o.st && o.st.lantern > 0 ? 2 : c.st.braced > 0 ? 1 : 0; };
  // Everything that stands, by hex: 'x,y' -> [{ kind, i, front }]; front: before whoever is on that hex. S: the lists the battle keeps.
  function at(S) {
    const M = new Map(), put = (x, y, kind, i, front) => { const k = x + ',' + y; if (!M.has(k)) M.set(k, []); M.get(k).push({ kind, i, front }); }, now = performance.now(), mine = t => t === S.viewer;
    for (const b of S.banners) put(b.x, b.y, 'banner', (mine(b.team) ? 0 : 2) + (Math.floor(now / 620 + b.x * .7 + b.y * .3) % 2));
    for (const r of S.rods) put(r.x, r.y, 'rod', r.hitAt && now - r.hitAt < 700 ? 2 : S.storms.some(s => s.owner === r.owner) ? 1 : 0);
    for (const w of S.walls) w.live ? put(w.x, w.y, 'living_wall', hash(w.x, w.y, 4)) : put(w.x, w.y, 'shields', (mine(w.team) ? 0 : 2) + (w.turns <= 1 ? 1 : 0), true);
    for (const q of S.rains) {
      if (q.kind === 'tree') { if (!born.has(q)) born.set(q, now); put(q.x, q.y, 'tree', now - born.get(q) < 600 ? 0 : q.turns <= 1 ? 3 : q.turns === 2 ? 2 : 1); }
      else if (q.kind === 'seed' && q.tiles.size) {   // a seed whose hexes are all off the board has nowhere to stand
        const c = middle(q); put(c[0], c[1], 'seedling', q.n > 1 ? 0 : 2); }
    }
    return M;
  }
  const mids = new WeakMap();
  function middle(q) { // a seed keeps only the hexes it reaches: it was planted on the one nearest all the others
    if (mids.has(q)) return mids.get(q); const T = [...q.tiles].map(k => k.split(',').map(Number)), far = a => Math.max(...T.map(b => away(a, b)));
    const c = T.reduce((a, b) => far(b) < far(a) ? b : a); mids.set(q, c); return c;
  }
  const away = (a, b) => { const p = GAME_SHAPES.toCube(a[0], a[1]), q = GAME_SHAPES.toCube(b[0], b[1]), dq = p.q - q.q, dr = p.r - q.r; return Math.max(Math.abs(dq), Math.abs(dr), Math.abs(dq + dr)); };
  // a trap lying on its hex: your own bear trap under its leaves, a foe's that was found with its teeth bare
  const flat = (g, a, foe, x, y, cx, cy, R) => draw(g, a, a === 'caltrops' ? hash(x, y, 4) : a === 'bear_trap' && foe ? 1 : 0, cx, cy, R);
  window.PLACE = { ART, draw, at, totem, cart, flat, middle, frames: 4, preload: () => Object.keys(ART).forEach(strip) };
})();
