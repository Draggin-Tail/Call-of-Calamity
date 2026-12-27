/* Props as terrain (user, 2026-12-25: "these props should be parts of the maps, just like any terrain hex: cover, height"). Runs over every
   finished map, once, before anything reads it. The Sandring and the boss grounds keep their own sets.
     crates and handcarts  one level of ground to climb and fight on (m.solids; drawn by city.js)
     a fountain            seven hexes where there is room: a pool to wade in, half a level up, round a pillar that blocks
     wagons, stalls, food carts, tents   two or three hexes, all of them blocked, with cover for their height (m.big; drawn in slices by props.js)
   First every crowded map is thinned (user, 2026-12-25: "way too cluttered"): see thin().
   A thing grows only over open, level ground: never a start, a zone, a road, a stair, a roof or a tile a scene or an errand uses (KEEP), and never
   so that a part of the map is cut off. Where there is no room it keeps its one hex. */
(function () {
  'use strict';
  const M = window.GAME_DATA.maps;
  // tiles named by scenes, errands and objectives, found by walking their data (x,y as stored)
  const KEEP = {
    gallows_hill: '3,7 6,7 10,7 3,10 4,10 5,10 6,10 9,3 8,0 9,0 10,0 11,0 6,8 10,4 11,4 10,5 11,5 4,9 4,8 5,8 5,9 3,8 7,8 6,9 7,9 1,6 2,6 3,6 4,6 5,6 7,6 8,6 10,6 1,9 2,9 9,10 10,10 2,8 10,8 6,3 7,3 8,3 10,3 11,3 7,4 8,4 5,5 6,5 7,5 8,5 9,5',
    golden_reach: '10,5 9,5 2,8 3,8 8,8 9,8 6,3 5,8 6,8 5,9 6,9 0,5 1,5 2,5 3,5 4,5 5,5 0,6 2,6 7,5 8,5 11,5 8,6 9,6 10,6 4,8 7,8 7,9 3,6 4,6 5,6 6,6 5,0 6,0 7,0 8,0 3,9 11,8 0,9 0,10 1,10 2,10 3,10',
    hollow_fields: '6,5 9,5 8,5',
    job_ford: '6,5 7,5 5,6 6,6',
    job_marches: '7,6 8,6 9,6 10,6 7,7 8,7 9,7 10,7 5,5 6,5 7,5 10,5 11,5 12,5 4,5 3,5 10,2 1,9 1,10 0,11 3,7 4,7 11,7 12,7 3,11 4,11 5,11 6,11 5,6 13,6 4,6 6,6 11,6 12,6 14,6 13,7 10,0 11,0 12,0 13,0 5,9',
    job_mill: '11,7 12,7 12,8 2,8',
    muster_field: '10,5 2,9 1,4 2,4 3,4 0,5 1,5 2,5 3,5 4,5 5,5 6,5 7,5 8,5 9,5 9,4 10,4 0,9 1,9 7,2 5,0 6,0 7,0 8,0 6,7 6,6 2,7 5,7 9,7 11,5 11,6 6,8 3,6 5,6 6,4 7,4 8,4 2,8',
    road_forest_b: '4,5',
    road_highland_b: '1,11 2,11 3,11 4,11 2,10 3,10 4,10 5,10 6,8 7,8 8,8 9,8 5,9 6,9 7,9 6,10 9,11 0,11',
    road_marsh_b: '5,7 8,8 6,9',
    road_ruins_b: '5,8',
    road_snow_b: '0,7 1,7 3,7 4,7 5,7 6,7 1,6 3,6 7,6 8,6 9,6 10,6 11,6 9,8 8,8 7,8',
    road_volcanic_b: '5,4 5,5 5,6 6,5 6,6 4,6 6,4 4,5 7,4 8,4 9,4 7,6 8,6 9,6 8,3 9,3',
    scn_abbey_graves: '6,10 4,11 6,11 6,9 9,5 8,6 6,7 8,7',
    scn_alley: '7,9 6,10 8,10 6,11 12,0 15,5 9,6 7,7 9,7 10,3 12,5',
    scn_barrow_stair: '9,3 10,3 9,4 11,5 9,5 9,6 8,6 8,5 10,5 10,4',
    scn_burning_road: '6,9 5,10 7,10 6,8 4,9 8,9 3,10 9,10 12,5 14,4 14,2 14,6 8,8 11,4 9,3 6,7 8,7',
    scn_cathedral_steps: '4,8 4,9 3,9 9,4 7,5 8,5 9,5 7,11 8,11 10,6 11,6 10,5 15,5 16,4',
    scn_cellar: '4,6 3,7 5,7 4,4 3,3 5,3 4,7 3,8 5,8 4,9 3,10 5,10 4,8 3,9 5,9 3,4 5,4 5,6 4,5',
    scn_chapel: '1,9 2,11 1,11 5,3 7,3 6,5 5,6 6,7 5,8 6,12 9,6 6,9 9,8 7,7 4,8 3,9 5,9 5,4 5,5 6,8 4,9 5,12 6,6 5,10 4,11 6,11 6,3 2,6 3,8 8,8 5,11 4,12 3,6 8,6 7,8',
    scn_counting_floor: '5,12 4,12 6,12 3,5 6,5 3,7 9,7 5,9 6,2 8,2 5,11 7,2 1,2 7,11 7,12 8,12 0,12 5,8 3,9 6,9 11,6 5,6 4,8 1,6 7,6 10,4 4,9 0,11 1,11 2,6 8,6 0,8 11,8 5,4 3,4 7,4 4,4',
    scn_crossroads: '1,9 1,8 0,9 4,8 10,0 11,0 10,1 9,1 5,8 5,7 6,8 5,9',
    scn_farmyard: '7,8 5,9 7,9 7,3 7,5 8,6 7,4 11,4 5,6 11,6',
    scn_green_room: '4,9 3,10 5,10 4,3 4,5 8,10 5,3 6,5 5,7 6,7 3,3 6,3 7,6 7,5 4,7 3,8 5,8 4,6 5,5 2,4 7,4',
    scn_hold_yard: '2,9 1,10 2,10 9,4 12,9 6,6 8,6 10,6 4,7 6,7 8,7 10,4 10,2 6,5 7,7 6,8 7,8 8,8',
    scn_inner_circle: '5,11 4,10 6,10 5,3 3,3 4,3 6,3 7,3 8,3 2,5 2,7 9,6 5,8 6,9 5,10 7,10 5,6 5,12 4,12',
    scn_keep_yard: '11,7 10,7 9,7 4,7 5,7 6,7 7,7 8,7 8,5 10,1 12,6 6,1 6,10 6,11 4,11 9,3 12,2 9,4 8,6 7,8 7,9 7,3 13,4 10,4 3,6 6,8 8,8 10,5 11,6 11,5 5,9 7,5 9,5 6,5 10,6 12,5 7,6',
    scn_kingsway_cross: '9,27 10,27 11,20 18,18 18,22 19,19 23,20 22,21 22,0 24,0 15,20 11,21 22,19 21,19 6,23 10,25 12,22 10,23 12,23 12,21 16,20 4,20 16,21 15,21 3,21 22,2 21,1 23,1',
    scn_long_table: '10,4 8,6 9,7 1,4 10,3 2,3 3,3 4,3 5,3 6,3 7,3 8,3 9,3 4,5 6,5 10,10 2,5 7,5',
    scn_marches_gate: '7,8 5,9 7,9 8,6 6,5 11,5 4,7 11,7 12,0 10,3 7,7 6,8 8,8 8,5 9,3 9,2 11,2',
    scn_old_town: '9,9 8,10 9,8 13,8 12,10 11,11 16,0 10,9 10,10 10,7 11,4 13,4 12,4',
    scn_priory: '4,10 3,10 5,10 4,9 1,3 4,3 4,4 2,5 6,5 8,6 8,7 7,8 3,2 5,8 1,6 4,7 3,3 6,3 6,4 7,3 2,3 8,2 3,4 2,7 6,7 4,8 4,6 3,8 5,9 6,10 2,6 1,7 1,5 7,7 2,8 6,6',
    scn_rest_fire: '7,7 6,8 7,6 9,5 11,6 12,4 8,4 10,8 7,9 4,7 8,8 5,7 4,9 9,7 12,7 11,7 13,6 6,10 8,10 12,8 11,8 6,9 8,9 5,11 7,11 4,11 6,11 10,7 12,5 10,5 9,4 7,5 10,1 6,3 12,3 6,6 13,4 9,3 7,10 5,10 9,10 8,11 4,10 8,5 7,8 9,8 6,5 11,5 6,7 8,7 5,9 9,9',
    scn_seedwatch: '14,1 15,1 15,0 9,6 11,10 6,17 7,13 12,10 11,11 10,14 8,11 13,4 12,6 13,6 12,5 10,7 10,9 11,9 12,8 9,9 9,12 8,6 9,10 14,2 7,18',
    scn_steward_room: '4,6 3,7 5,7 4,3 7,3 5,5',
    scn_sylvan_watch: '6,11 7,11 5,11 9,7 5,8 13,7 10,11 8,9 9,9 7,9',
    scn_sylvan_beacon: '9,9 10,9 9,10 11,7 7,7 10,5 5,8 13,8 5,10 5,11 12,10 11,10 9,7 8,7 10,8',
    scn_tithe_door: '4,7 3,8 5,8 4,3 3,3 6,3 2,5 7,5 5,3 6,4 3,6 5,7 6,7 5,4 3,4 7,4 4,10 5,10',
    scn_walled_quarter: '15,12 16,12 14,13 13,12 12,13 9,17 14,12',
    scn_ward_hall: '6,12 5,12 7,12 7,7 2,2 6,8 5,11 7,11 1,2 6,2 10,2 8,8 9,9 8,9 10,5 9,6 5,10 4,11 6,11 5,8 9,8 6,9 6,10 10,8 11,8'
  };
  const DIR = [[[1, 0], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1]], [[1, 0], [1, 1], [0, 1], [-1, 0], [0, -1], [1, -1]]]; // 0 along the row, then on round by 60 degrees (down the screen first)
  const nb = (x, y, d) => { const v = DIR[y & 1][(d + 6) % 6]; return [x + v[0], y + v[1]]; }, num = k => k.split(',').map(Number);
  const rnd = (x, y, n) => { const s = Math.sin(x * 127.1 + y * 311.7 + n * 74.7) * 43758.5453; return s - Math.floor(s); };

  function grow(id, m) {
    const H = m.heights.length, W = m.heights[0].length, P = Object.assign({}, m.props), rocks = (m.rocks || []).map(r => (Array.isArray(r) ? r : num(r))), R = new Set(rocks.map(String)), V = new Set((m.voids || []).map(String));
    const HT = m.heights.map(r => Array.isArray(r) ? r.slice() : [...r].map(Number)), S = new Set((m.slopes || []).map(s => s[0] + ',' + s[1])); for (const [x, y, h] of m.slopes || []) HT[y][x] = h;
    const roof = (m.city && m.city.tileOf) || {}, solids = [], big = {}, inb = (x, y) => x >= 0 && y >= 0 && x < W && y < H && !V.has(x + ',' + y), scene = !!m.scene || !!KEEP[id];
    const no = new Set([...(KEEP[id] || '').split(' '), ...m.spawns.P.map(String), ...m.spawns.E.map(String), ...Object.values(m.zones || {}).flat().map(String), ...(m.paths || []).map(String), ...(m.stairs || []).map(s => s[0] + ',' + s[1]), ...(m.rug || []).map(String),
      ...(m.buildings || []).flatMap(b => b.tiles.map(String)), ...(m.gate ? m.gate.tiles.map(String).concat(m.gate.winch + '') : []), ...(m.landmarks || []).flatMap(l => [l.x + ',' + l.y, ...(l.under || []).map(String)]), ...(m.edgeWalls || []).flatMap(e => [e[0] + ',' + e[1], e[2] + ',' + e[3]]), ...(m.flights || []).flatMap(f => f.tiles.map(String))]);
    const wall = k => P[k] === 'h', tight = (x, y, own) => [0, 1, 2, 3, 4, 5].some(d => { const k = nb(x, y, d) + ''; return k !== own && (R.has(k) && P[k] && roof[k] === undefined && !'wlr'.includes(P[k]) || solids.some(s => s.tiles.some(t => t + '' === k))); }), free = (x, y, h) => { const k = x + ',' + y; return inb(x, y) && !R.has(k) && !wall(k) && !no.has(k) && !S.has(k) && roof[k] === undefined && !(m.water || {})[k] && !P[k] && HT[y][x] === h; };
    // every open tile that could be walked to still can: the open ground stays in as many pieces as it was
    const pieces = shut => { const seen = new Set(); let n = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = x + ',' + y; if (!inb(x, y) || R.has(k) || wall(k) || shut.has(k) || seen.has(k)) continue; n++; const q = [[x, y]]; seen.add(k);
      while (q.length) { const [a, b] = q.pop(); for (let d = 0; d < 6; d++) { const [c, e] = nb(a, b, d), j = c + ',' + e; if (!inb(c, e) || R.has(j) || wall(j) || shut.has(j) || seen.has(j) || Math.abs(HT[e][c] - HT[b][a]) > 1) continue; seen.add(j); q.push([c, e]); } } } return n; };
    const unrock = k => { R.delete(k); delete P[k]; };
    thin(id, m, P, R, { roof, nb, unrock, H, W, HT, S, inb, wall: k => P[k] === 'h', stairs: new Set((m.stairs || []).map(s => s[0] + ',' + s[1])) });

    for (const k of Object.keys(P)) { if (P[k] !== 'c' || !R.has(k) || S.has(k) || roof[k] !== undefined) continue; // on a roof they stay a thing to hide behind
      const [x, y] = num(k), h = HT[y][x], near = [0, 1, 2, 3, 4, 5].map(d => nb(x, y, d)).filter(([a, b]) => inb(a, b) && !wall(a + ',' + b));
      if (!near.some(([a, b]) => !R.has(a + ',' + b) && Math.abs(HT[b][a] - h - 1) <= 1) || (m.siege || m.gate || m.edgeWalls) && near.some(([a, b]) => HT[b][a] > h + 1)) continue; // out of reach; or beside a castle wall, where it would be a way in
      if (h + 1 > 10 || no.has(k) && !scene) continue;
      const cart = !/crypt|cave|obsidian|volcanic|undercroft|hall|library|parlor|counting|chapel|greenroom|circle/.test(m.theme || '') && rnd(x, y, 1) < .24;
      unrock(k); HT[y][x] = h + 1; solids.push({ k: cart ? 'cart' : 'crates', tiles: [[x, y]], base: h, h: h + 1 }); }

    if (m.asym) for (const k of Object.keys(P)) { const c = P[k]; if (!'2{34e'.includes(c) || !R.has(k) || big[k]) continue;
      const [x, y] = num(k), h = HT[y][x];
      if (c === '2') { if (m.smallFountain) continue; const ring = [0, 1, 2, 3, 4, 5].map(d => nb(x, y, d)); if (!ring.every(([a, b]) => free(a, b, h) && !tight(a, b, k)) || (m.stairs || []).some(([a, b]) => HT[b][a] < h && ring.some(([c, e]) => [0, 1, 2, 3, 4, 5].some(d => nb(c, e, d) + '' === a + ',' + b)))) continue; /* nor at the head of a stair */ for (const [a, b] of ring) HT[b][a] = h + .5; HT[y][x] = h + .5; solids.push({ k: 'pool', tiles: [[x, y], ...ring], base: h, h: h + .5 }); big[k] = { pool: 1, tiles: [[x, y]], d: 2, i: 0 }; continue; }
      // the way its front points: toward open ground, and rather to the near side, where the front is seen
      const like = [2, 3, 4, 2, 1, 1].map((w, d) => [w * (.35 + rnd(x, y, 3 + d)), d]).sort((a, b) => b[0] - a[0]).map(q => q[1]);
      let best = null;
      for (const n of c === '{' || c === 'e' ? [3, 2] : [2]) { for (const d of like) {
          const run = c === 'e' ? (n === 3 ? [[d, d + 1]] : [[d]]).map(L => L.map(q => nb(x, y, q))) : (a => { const f = nb(x, y, a), g = nb(x, y, a + 3); return n === 3 ? [[f, g], [f, nb(...f, a)], [g, nb(...g, a + 3)]] : [[f], [g]]; })(c === '{' || c !== '{' && food(x, y) ? d : d - 1); // a stall's counter runs across the way it faces
          const more = run.find(L => L.every(([a, b]) => free(a, b, h) && !tight(a, b, k)) && (() => { const was = pieces(new Set()), now = pieces(new Set(L.map(String))); return now <= was; })()); if (more) { best = { d, tiles: [[x, y], ...more] }; break; } }
        if (best) break; }
      if (!best) continue;
      best.tiles.forEach((t, i) => { big[t + ''] = { d: best.d, tiles: best.tiles, i }; if (i) { P[t + ''] = c; R.add(t + ''); rocks.push(t); } }); }

    m.heights = HT; m.props = P; m.rocks = rocks.filter(r => R.has(r + '')); if (solids.length) m.solids = solids; if (Object.keys(big).length) m.big = big;
  }
  // How much room a thing takes to the eye, in hexes of open ground, and how much of a map's open ground may be taken. What goes first: the kind
  // there is most of, and of that the one standing closest to other things or to a stair. One of each kind stays while that is enough.
  const ROOM = { 2: 5, '{': 4, 3: 3, 4: 3, e: 3, T: 2, t: 1.6, d: 1.3, c: 1.6, H: 1.6, V: 1, L: 1, n: 1, Q: 1.2, S: 1, U: .8, b: 1, M: 1, C: 1, i: 1.2, z: 1, 1: 2, f: .6 }, KIND = { 4: '3', T: 't', d: 't', L: 'pole', n: 'pole' }, FIXED = '21fzi';
  function thin(id, m, P, R, o) {
    const town = !!(m.place || m.gate || m.siege || m.city && !m.scene), cap = m.scene ? .17 : town ? .11 : .14, only = m.scene ? '34c{VL' : null;
    let open = 0; const V = new Set((m.voids || []).map(String)); for (let y = 0; y < o.H; y++) for (let x = 0; x < o.W; x++) { const k = x + ',' + y; if (!V.has(k) && o.roof[k] === undefined && !(m.water || {})[k]) open++; }
    const L = Object.keys(P).filter(k => R.has(k) && o.roof[k] === undefined && ROOM[P[k]]).map(k => { const [x, y] = num(k); return { k, x, y, p: P[k], kind: KIND[P[k]] || P[k], w: ROOM[P[k]] }; }), taken = () => L.reduce((a, t) => a + t.w, 0);
    const cube = t => [t.x - (t.y - (t.y & 1)) / 2, t.y], dist = (a, b) => { const p = cube(a), q = cube(b), u = p[0] - q[0], v = p[1] - q[1]; return (Math.abs(u) + Math.abs(v) + Math.abs(u + v)) / 2; }, st = [...o.stairs].map(k => ({ x: num(k)[0], y: num(k)[1] }));
    const drop = t => { L.splice(L.indexOf(t), 1); o.unrock(t.k); };
    // a thing may hide a spot nobody can walk to (a gap between two houses): that one stays
    const walk = () => { const seen = new Set([m.spawns.P[0] + '']), q = [m.spawns.P[0]]; while (q.length) { const [x, y] = q.pop(); for (let d = 0; d < 6; d++) { const [a, b] = o.nb(x, y, d), k = a + ',' + b; if (!o.inb(a, b) || R.has(k) || o.wall(k) || seen.has(k) || Math.abs(o.HT[b][a] - o.HT[y][x]) > 1) continue; seen.add(k); q.push([a, b]); } } return seen; };
    while (taken() > cap * open) {
      const on = walk(), stands = t => !o.S.has(t.k) && [0, 1, 2, 3, 4, 5].some(d => { const [a, b] = o.nb(t.x, t.y, d), k = a + ',' + b; return on.has(k) && !o.S.has(k) && Math.abs(o.HT[b][a] - o.HT[t.y][t.x]) <= 1; });
      const can = L.filter(t => stands(t) && !FIXED.includes(t.p) && (!only || only.includes(t.p))), by = {}; for (const t of can) (by[t.kind] = by[t.kind] || []).push(t);
      const many = Object.values(by).filter(g => g.length > 1).sort((a, b) => b.reduce((s, t) => s + t.w, 0) - a.reduce((s, t) => s + t.w, 0))[0], pool = many || can; if (!pool.length) break;
      const crowd = t => L.reduce((s, u) => s + (u === t ? 0 : u.w * Math.max(0, 4 - dist(t, u))), 0) + st.reduce((s, u) => s + 2 * Math.max(0, 3 - dist(t, u)), 0) + rnd(t.x, t.y, 21) * .1;
      const t = pool.slice().sort((a, b) => crowd(b) - crowd(a))[0], twin = m.asym ? null : L.find(u => u.x === o.W - 1 - t.x && u.y === o.H - 1 - t.y && u !== t); // a map that mirrors itself loses them in pairs
      drop(t); if (twin) drop(twin);
    }
  }
  const food = (x, y) => rnd(x, y, 9) < .5; // half of the stalls are food carts
  window.GAME_BIG = { food, rnd };
  const done = new Set(); for (const id of Object.keys(M)) { const m = M[id]; if (done.has(m)) continue; done.add(m); if (m.arena || m.haze || !m.props || !m.spawns || /^boss_|^sandring/.test(id)) continue; grow(m.placeOf || id, m); }
})();
