/* Boss fights (design/boss_fights.md, phase 1): warned attacks, phases, and the boss's own turn.
   A fight opts in with BATTLE.extras.boss = { id }, naming an entry of GAME_DATA.bosses; the boss is the fight's leader.
   Without it every hook below does nothing. The battle engine lives in index.html; this file uses its globals. */
(function () {
  const defs = () => window.GAME_DATA.bosses;
  const toCube = (x, y) => { const q = x - (y - (y & 1)) / 2; return [q, y]; };
  const fromCube = (q, r) => [q + (r - (r & 1)) / 2, r];
  const DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
  let B = null; // { u, def, phase }

  // The boss's pillars are columns of the map itself (rocks with a prop, data/bosses.js): nothing can target or break them (user, 2027-01-02).
  const isPillar = (x, y) => !!(B && B.def.pillars) && B.def.pillars.some(p => p[0] === x && p[1] === y);
  // The hexes a rush from (x,y) in direction d crosses: straight until the map, rock or a ledge it cannot climb stops it.
  // A pillar is the last hex of the lane.
  function lane(u, x, y, d, len) {
    const out = []; let [q, r] = toCube(x, y), px = x, py = y;
    for (let i = 0; i < len; i++) {
      q += DIRS[d][0]; r += DIRS[d][1];
      const [nx, ny] = fromCube(q, r);
      if (!inb(nx, ny) || ROCKS.includes(nx + ',' + ny) && !isPillar(nx, ny) || Math.abs(TER.cliff(px, py, nx, ny)) > jumpOf(u)) break;
      out.push([nx, ny]); px = nx; py = ny;
      if (isPillar(nx, ny)) break;
    }
    return out;
  }
  // The best hex to rush from and the direction: most foes crossed, then the shortest walk.
  function bestLane(u, len, canMove) {
    const from = [[u.x, u.y, 0]];
    if (canMove) for (const [k, path] of reach(u)) { const [x, y] = k.split(',').map(Number); if (!at(x, y) && !noStop(x, y)) from.push([x, y, path.length]); }
    let best = null;
    for (const [x, y, walk] of from) for (let d = 0; d < 6; d++) {
      const tiles = lane(u, x, y, d, len);
      const n = tiles.filter(([a, b]) => { const o = at(a, b); return o && o !== u && !o.obj && o.team !== u.team && !hidden(o, u); }).length;
      if (!n) continue;
      const score = n * 100 - walk - (walk ? 1 : 0);
      if (!best || score > best.score) best = { x, y, d, tiles, score };
    }
    return best;
  }

  // Paint a warned attack; it lands only after every foe has had a turn to get clear.
  function paint(u, R, what, line) {
    const wait = Math.max(0, ...alive().filter(f => f.team !== u.team && !f.obj && !f.follows).map(f => (CR.turn.meterThreshold - f.meter) / sp(f)));
    u.cast = { a: R.ability, t: null, tile: null, meter: 0, need: R.quick || R.soon || Math.max(R.need, Math.floor(wait * sp(u)) + 1), meta: null, conf: false, boss: what };
    if (!R.quick) u.rushWait = B.def.phases[B.phase].rushEvery - 1;
    if (!R.quick) u.hasMovedThisTurn = true; // it stands while the attack builds
    say(line);
    EV({ ev: 'cast', actor: u.n, ab: R.ability });
    if (window.FX && FX.chargeStart) FX.chargeStart(u, R.ability, null);
    render();
  }
  // ---- Rot (the Crowned Mire): a poison that piles up on the party and on the Mire, which mends from its own ----
  const rotOf = t => t.st.rot > 0 ? LO.stacks(t, 'rot') : 0;
  function rotAdd(t, n) {
    if (t.hp <= 0 || t.obj) return;
    if (t.bloom) return applyFx(t, { regen: [3, Math.max(1, Math.round(t.max * 0.03))] }); // the Mire Crown: Regen instead
    t.stk = t.stk || {};
    const k = Math.min(B.def.rot.max, rotOf(t) + n);
    t.stk.rot = k; t.st.rot = k > 0 ? 1 : 0;
    if (window.FX && n > 0) FX.text(t, 'Rot ' + k, '#b6e85a');
  }
  // Whatever a poison of the Mire's side lands on gathers Rot, and so does the Mire, once per blow.
  function poisoned(u, A, hits) {
    const b = B && B.u;
    if (!b || !B.def.rot || u.team !== b.team || b.hp <= 0 || !(A.parts || []).some(p => p.element === 'poison')) return;
    const foes = hits.filter(h => h.team !== b.team && !h.obj);
    for (const h of foes) rotAdd(h, A.rot || 1);
    if (foes.length) rotAdd(b, 1);
  }
  // A skill that cleanses or strips, laid on the Mire, takes its Rot away instead of doing it any good.
  const cleanses = A => !!(A.cleanse || A.exorcism || A.transferStatus || (A.triggers || []).some(g => (g.effects || []).some(e => /cleanse|stripBuffs/.test(e.type))));
  const purges = (t, A) => !!(B && B.def.rot && t === B.u && cleanses(A));
  function purge(u, A, t, tile) {
    const b = B && B.u;
    if (!b || !B.def.rot || u.team === b.team || b.hp <= 0 || !cleanses(A) || !rotOf(b)) return;
    const hit = groundTargeted(A) ? areaUnits(u, A, tile || (t ? { x: t.x, y: t.y } : { x: u.x, y: u.y })).includes(b) : t === b;
    if (!hit) return;
    rotAdd(b, -Math.min(rotOf(b), 3 * (A.cleanse || 1)));
    say(`${b.n}'s Rot is scoured away`);
  }
  // Start of a turn: Rot bites, or mends the Mire. Fire on the Mire halves that; a wound that bleeds lets a stack out.
  function rotTurn(u) {
    if (B && B.def.dread && !over) dreadStart(u);
    if (B && B.def.hunger && u === B.u) B.stood = [u.x, u.y];
    if (!B || !B.def.rot || over || u.hp <= 0) return;
    const b = B.u, R = B.def.rot;
    if (u === b && u.st.bleed && rotOf(u)) rotAdd(u, -1);
    const n = rotOf(u);
    if (!n) return;
    if (u !== b) { say(`Rot eats at ${u.n}`); return directLoss(u, Math.max(1, Math.round(u.max * R.dot * n)), b); }
    const g = Math.min(u.max - u.hp, Math.round(u.max * R.heal * n * (u.st.burn ? 0.5 : 1) * LO.healMult(u)));
    if (g > 0) { u.hp += g; if (window.FX) FX.num(u, g, { regen: 1 }); say(`${u.n} feeds on its own Rot (+${g})`); }
    if (n >= R.max) boil(u);
  }
  function boil(u) {
    const A = LO.resolve(u, AB.boss_boil), keep = CUR;
    CUR = { u, a: 'boss_boil', tile: { x: u.x, y: u.y } };
    say(`${u.n} boils over!`);
    u.st.rot = 0; u.stk.rot = 0;
    for (const o of prey(u)) { if (window.FX) FX.summon(o.x, o.y); hurt(u, o, Math.max(1, Math.round(LO.base(u, A))), A, 'boss_boil'); if (o.hp > 0) rotAdd(o, 1); }
    CUR = keep;
    checkEnd();
  }
  // End of a turn: a clear spring washes a stack off whoever stands in it; bog lays one on.
  const spring = (x, y) => wet(x, y) > 0; // the clear springs are real water
  function ground(u) {
    if (B && B.def.dusk && !over) duskEnd(u);
    if (B && B.def.hunger && !over) hungerEnd(u);
    if (B && B.def.dread && !over && u.hp > 0) dreadEnd(u);
    if (!B || !B.def.rot || over || u.hp <= 0 || u.obj) return;
    const foot = q => q.x === u.x && q.y === u.y;
    if (spring(u.x, u.y)) { if (rotOf(u)) { rotAdd(u, -1); say(`The spring washes ${u.n}`); } }
    else if (mires.some(foot)) rotAdd(u, 1);
  }
  // A spawn bursts over a small patch: as many foes as it can, and the Mire too when it can manage it.
  function oozeTurn(u) {
    const A = LO.resolve(u, AB.boss_ooze), b = B.u;
    if (isBlocked(u, 'ability') || u.st.confused > 0 || u.st.charm > 0 || apNow() - spent < A.c) return;
    const foes = prey(u);
    let best = null;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!open(x, y) || dist(u, { x, y }) > A.r) continue;
      const n = foes.filter(f => dist(f, { x, y }) <= 1).length, feeds = b.hp > 0 && dist(b, { x, y }) <= 1;
      const score = n * 2 + (feeds && rotOf(b) < B.def.rot.max - 1 ? 1 : 0);
      if (n && (!best || score > best.score)) best = { x, y, score, feeds };
    }
    if (!best) return;
    spent += A.c;
    const keep = CUR;
    CUR = { u, a: 'boss_ooze', tile: { x: best.x, y: best.y } };
    say(`${u.n} bursts`);
    const hit = foes.filter(f => dist(f, best) <= 1);
    for (const o of hit) { if (window.FX) FX.summon(o.x, o.y); hurt(u, o, Math.max(1, Math.round(LO.base(u, A))), A, 'boss_ooze'); }
    poisoned(u, A, hit);
    if (best.feeds && b.hp > 0) rotAdd(b, 1);
    CUR = keep;
    checkEnd();
  }
  // Hurt, it makes for its own bog and stays in it: the nearest patch to its foes it can reach, or a step toward the closest one.
  async function seekBog(u) {
    if (u !== B.u || u.cast || u.hp >= u.max || u.st.confused > 0 || u.st.charm > 0) return;
    if (B.def.rot && rotOf(u) >= 5) return; // full enough: it goes hunting, and can be led off the bog
    const own = mires.filter(q => q.owner === u);
    if (!own.length) return;
    if (own.some(q => q.x === u.x && q.y === u.y)) { u.hasMovedThisTurn = true; return; }
    if (u.hasMovedThisTurn || isBlocked(u, 'move') || apNow() - spent < moveCost(u)) return;
    const foes = alive().filter(f => f.team !== u.team && !f.obj && !hidden(f, u));
    const near = (p, list) => Math.min(99, ...list.map(q => dist(p, q)));
    const spots = [...reach(u).keys()].map(k => k.split(',').map(Number)).filter(([x, y]) => !at(x, y) && !noStop(x, y)).map(([x, y]) => ({ x, y }));
    let go = spots.filter(p => near(p, own) === 0).sort((a, b) => near(a, foes) - near(b, foes))[0];
    if (!go) go = spots.filter(p => near(p, own) < near(u, own)).sort((a, b) => near(a, own) - near(b, own) || near(a, foes) - near(b, foes))[0];
    if (!go) return;
    await moveTo(u, go.x, go.y);
    u.hasMovedThisTurn = true; // it does not wander off again this turn
  }
  // A surge marks a patch under some of the foes, the nearest first.
  function surgeTurn(u) {
    const R = B.def.surge, P = B.def.phases[B.phase];
    if (u.cast) u.hasMovedThisTurn = true;
    if (u !== B.u || u.cast || u.st.confused > 0 || u.st.charm > 0) return;
    if (u.rushWait > 0) { u.rushWait--; return; }
    if (isBlocked(u, 'ability') || apNow() - spent < AB[R.ability].c) return;
    B.n = (B.n || 0) + 1;
    if (B.def.miasma && B.n % 2 === 0) {
      const M = B.def.miasma;
      if (!prey(u).some(f => dist(u, f) <= M.radius)) B.n--;
      else { spent += AB[M.ability].c; return paint(u, M, { tiles: disc(u, M.radius), kind: 'miasma' }, M.warn); }
    }
    const marked = alive().filter(f => f.team !== u.team && !f.obj && !hidden(f, u)).sort((a, b) => dist(a, u) - dist(b, u)).slice(0, P.marks);
    if (!marked.length) return;
    const tiles = new Map();
    for (const f of marked) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++)
      if (dist(f, { x, y }) <= R.radius && inb(x, y) && !ROCKS.includes(x + ',' + y)) tiles.set(x + ',' + y, [x, y]);
    spent += AB[R.ability].c;
    paint(u, R, { tiles: [...tiles.values()] }, R.warn);
  }
  // Everything on the marked hexes but the boss is struck, and the ground stays bog.
  function erupt(u, c) {
    const A = LO.resolve(u, AB[c.a]);
    CUR = { u, a: c.a, tile: { x: u.x, y: u.y } };
    const foul = c.boss.kind === 'miasma', hit = [];
    say(foul ? 'A foul cloud rolls out!' : 'The ground erupts!');
    for (const [x, y] of c.boss.tiles) {
      const o = at(x, y);
      if (o && o !== u && !o.obj && u.hp > 0) { hit.push(o); hurt(u, o, Math.max(1, Math.round(LO.base(u, A))), A, c.a); }
      if (!foul) mireAdd(u, x, y, B.def.pool);
      if (window.FX) FX.summon(x, y);
    }
    poisoned(u, foul ? Object.assign({}, A, { rot: 2 }) : A, hit);
    if (foul && B.def.rot) rotAdd(u, 2); // it breathes its own filth
    checkEnd();
  }

  // ---- A giant (size 7): stomps rings of ground around itself and raises ice walls across the arena ----
  const gap = (u, x, y) => u.size === 7 ? hexDist(u, { x, y }) - 1 : dist(u, { x, y }); // hexes out from its body
  const prey = u => alive().filter(f => f.team !== u.team && !f.obj && !hidden(f, u));
  function ring(u, [lo, hi]) {
    const out = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const d = gap(u, x, y); if (d >= lo && d <= hi && inb(x, y) && !ROCKS.includes(x + ',' + y)) out.push([x, y]); }
    return out;
  }
  const caught = (u, tiles) => { const set = new Set(tiles.map(([x, y]) => x + ',' + y)); return prey(u).filter(f => set.has(f.x + ',' + f.y)).length; };
  // A row across the arena between it and the middle of the party, with two ways through.
  function wallRow(u) {
    const ys = prey(u).map(f => f.y).sort((a, b) => a - b); if (!ys.length) return [];
    const med = ys[ys.length >> 1], side = med >= u.y ? 1 : -1;
    let row = Math.round((u.y + med) / 2);
    if (Math.abs(row - u.y) < 2) row = u.y + 2 * side; // never through its own body
    const g = (B.walls = (B.walls || 0) + 1) % 2 ? [2, 3, 8] : [3, 8, 9];
    const out = [];
    for (let x = 0; x < W; x++) if (!g.includes(x) && inb(x, row) && !ROCKS.includes(x + ',' + row) && gap(u, x, row) > 0) out.push([x, row]);
    return out;
  }
  function melt(u) {
    const ice = units.filter(o => o.obj === 'ice' && o.hp > 0 && --o.melt <= 0);
    for (const o of ice) { o.hp = 0; o.dead = true; }
    if (ice.length) say('The oldest ice cracks and falls.');
  }
  function giantTurn(u) {
    const P = B.def.phases[B.phase];
    if (u.cast) u.hasMovedThisTurn = true; // it stands while the attack builds
    if (u !== B.u || u.cast || u.st.confused > 0 || u.st.charm > 0) return;
    melt(u);
    if (u.rushWait > 0 && !B.follow) { u.rushWait--; return; }
    if (isBlocked(u, 'ability') || apNow() - spent < AB[B.def.stomp.ability].c) return;
    const near = ring(u, B.def.stomp.near), far = ring(u, B.def.stomp.far);
    let step = B.follow || P.plan[(B.step || 0) % P.plan.length];
    B.follow = null;
    if (step === 'wall') {
      const tiles = wallRow(u); if (!tiles.length) return;
      B.step = (B.step || 0) + 1;
      spent += AB[B.def.wall.ability].c;
      return paint(u, B.def.wall, { tiles, kind: 'wall' }, 'Frost races across the ground. The Colossus raises its hand.');
    }
    if (step === 'breath' || step === 'boulder') {
      const foes = prey(u); if (!foes.length) return;
      // the breath goes where most of them stand; the boulder finds the one furthest off
      const tiles = step === 'breath' ? foes.map(f => fan(u, f, B.def.breath.len)).sort((a, b) => caught(u, b) - caught(u, a))[0]
        : disc(foes.slice().sort((a, b) => dist(u, b) - dist(u, a))[0], B.def.boulder.radius);
      if (!tiles.length) return;
      B.step = (B.step || 0) + 1;
      const R = B.def[step];
      spent += AB[R.ability].c;
      return paint(u, R, { tiles, kind: step }, step === 'breath' ? 'The Colossus draws in a long, freezing breath.' : 'The Colossus tears a boulder from the mountain.');
    }
    // a stomp: the ring that catches more of the party; a tie swaps from the last one. 'double' brings the other ring right after.
    const n = caught(u, near), f = caught(u, far);
    let pick = step === 'far' || step === 'near' ? step : n > f ? 'near' : f > n ? 'far' : B.last === 'near' ? 'far' : 'near';
    if (!n && !f && step !== 'far') return; // no one to tread on yet: it walks on
    if (step === 'double') B.follow = pick === 'near' ? 'far' : 'near';
    if (step !== 'far' || P.plan[(B.step || 0) % P.plan.length] === 'far') B.step = (B.step || 0) + 1;
    B.last = pick;
    spent += AB[B.def.stomp.ability].c;
    paint(u, B.def.stomp, { tiles: pick === 'near' ? near : far, kind: 'stomp' },
      pick === 'near' ? 'The Colossus lifts its foot.' : 'The Colossus raises both fists high.');
    if (B.follow) u.rushWait = 0;
  }
  const open = (x, y) => inb(x, y) && !ROCKS.includes(x + ',' + y);
  const disc = (c, r) => { const out = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (hexDist({ x: c.x, y: c.y }, { x, y }) <= r && open(x, y)) out.push([x, y]); return out; };
  // The hexes ahead of the giant, toward a foe: a fan, len hexes out from its body.
  function fan(u, f, len, wide) {
    const at2 = (x, y) => [x + .5 * (y & 1), y * .866], o = at2(u.x, u.y), t = at2(f.x, f.y), aim = Math.atan2(t[1] - o[1], t[0] - o[0]);
    return ring(u, [1, len]).filter(([x, y]) => { const p = at2(x, y); let d = Math.abs(Math.atan2(p[1] - o[1], p[0] - o[0]) - aim); if (d > Math.PI) d = 2 * Math.PI - d; return d <= (wide || .62); });
  }
  function stampUp(u) {
    const S = B.def.stamp, tiles = disc(u, S.radius).filter(([x, y]) => x !== u.x || y !== u.y);
    spent += AB[S.ability].c;
    B.last = 'stamp';
    paint(u, S, { tiles, kind: 'stamp' }, `${u.n} rears up.`);
  }
  // A marked patch is struck: the stamp shoves, the breath chills deep, the boulder only hits.
  function strike(u, c) {
    const A = LO.resolve(u, AB[c.a]), k = c.boss.kind;
    CUR = { u, a: c.a, tile: { x: u.x, y: u.y } };
    say(k === 'stamp' ? 'The hooves come down!' : k === 'breath' ? 'A killing frost pours out!' : 'The boulder lands!');
    const lag = k === 'breath' ? (window.FX ? FX.lag : 0) : land(u, c.boss.tiles);
    for (const [x, y] of c.boss.tiles) {
      if (k === 'breath' && window.FX) FX.summon(x, y);
      const o = at(x, y);
      if (!o || o === u || o.obj || u.hp <= 0) continue;
      hurt(u, o, Math.max(1, Math.round(LO.base(u, A))), A, c.a);
      if (o.hp > 0 && k === 'breath') applyFx(o, { chill: 2 });
      if (o.hp > 0 && k === 'stamp') forcedMove(o, u, 1, 'push', { src: u });
    }
    if (window.FX) FX.lag = lag;
    checkEnd();
  }
  // The blow comes down: the swing, then the shake and snow as it lands. Damage numbers wait for it; returns the old wait.
  function land(u, tiles) {
    if (window.SPR && SPR.slam) SPR.slam(u);
    if (window.FX && FX.slam) FX.slam(u, tiles, 110);
    const lag = window.FX ? FX.lag : 0; if (window.FX) FX.lag = 110;
    return lag;
  }
  function stomp(u, c) {
    const A = LO.resolve(u, AB[c.a]);
    CUR = { u, a: c.a, tile: { x: u.x, y: u.y } };
    say('The mountain shakes!');
    const lag = land(u, c.boss.tiles);
    const hit = new Set();
    for (const [x, y] of c.boss.tiles) {
      const o = at(x, y);
      if (!o || o === u || hit.has(o) || u.hp <= 0) continue;
      if (o.obj === 'ice') { o.hp = 0; onDeath(o, u, c.a); continue; } // its own stomp breaks its walls
      if (o.obj) continue;
      hit.add(o);
      hurt(u, o, Math.max(1, Math.round(LO.base(u, A))), A, c.a);
      if (o.hp > 0) applyFx(o, { chill: 1 });
    }
    if (window.FX) FX.lag = lag;
    if (ARENA) { // the ice of the tarn cracks, then gives way
      const open = ARENA.stomped(c.boss.tiles, B.phase, (x, y) => !at(x, y));
      for (const [x, y] of open) { PROPS[x + ',' + y] = 'w'; ROCKS.push(x + ',' + y); if (window.FX && FX.summon) FX.slam(u, [[x, y]], 160); }
      if (open.length) say('The ice gives way!');
      TSIG = null;
    }
    checkEnd();
  }
  function raiseWall(u, c) {
    const A = LO.resolve(u, AB[c.a]), W0 = B.def.wall;
    CUR = { u, a: c.a, tile: { x: u.x, y: u.y } };
    say('A wall of ice bursts from the ground!');
    const lag = land(u, c.boss.tiles);
    for (const [x, y] of c.boss.tiles) {
      const o = at(x, y);
      if (o) { if (o !== u && !o.obj && u.hp > 0) { hurt(u, o, Math.max(1, Math.round(LO.base(u, A))), A, c.a); if (o.hp > 0) applyFx(o, { chill: 1 }); } continue; }
      const s = mk(Object.assign({}, toBuild('prop_object'), { level: u.lvl, name: 'Ice Wall' }), u.baseTeam, x, y);
      s.obj = 'ice'; s.g = '▮'; s.n = 'Ice Wall'; s.pushImmune = true; s.mv = 0; s.meter = 0; s.melt = W0.turns;
      s.max = s.hp = Math.max(1, Math.round(u.max * W0.hp)); units.push(s);
      s.born = performance.now() + 100; // it shoots up as the fists land
    }
    if (window.FX) FX.lag = lag;
    checkEnd();
  }

  // ---- A boss of several forms (relic_fights.js): each form has health of its own. Beaten down to its last point it stops, a scene plays over the
  // board, and it rises as the next. The healed are never killed: they fall, and while the saint's hold lasts they get up again.
  const near = (x, y, ok) => { let best = null, bd = 99; for (let b = 0; b < H; b++) for (let a = 0; a < W; a++) if (inb(a, b) && ok(a, b)) { const d = hexDist({ x, y }, { x: a, y: b }); if (d < bd) { bd = d; best = [a, b]; } } return best; };
  const free = (x, y) => near(x, y, (a, b) => !VOID.has(a + ',' + b) && open(a, b) && !at(a, b) && !noStop(a, b));
  const said = t => say(t);
  // A fight may dress the boss and its company as well as the party is dressed (def.gear: the tier).
  const geared = id => { const b = toBuild(id), t = B.def.gear; return t ? Object.assign(b, { gear: GAME_DATA.gearTiers.tierGear(LO.defaultGear(id), t) }) : b; };
  // The boss's Speed: `pace` turns for each turn of an average party member, less `def.slows` of it for each of them who is down (so a loss does not run away with the fight).
  function tempo() {
    if (!B || !B.def.forms) return; const down = B.men.filter(q => q.hp <= 0).length;
    B.u.spd = Math.round(B.foeSpd * B.def.phases[B.phase].pace * 0.92 * Math.max(0.3, 1 - (B.def.slows || 0) * down));
  }
  function form(i) {
    const u = B.u, F = B.def.phases[i], t = mk(Object.assign({}, geared(F.class), { level: u.lvl, name: F.name, race: F.race, sex: F.sex }), 'E', u.x, u.y);
    for (const k of ['job', 'pa', 'ma', 'armor', 'res', 'jump', 'g', 'crit', 'wpn', 'immune', 'elemRes']) u[k] = t[k];
    u.build = Object.assign({}, t.build, { name: F.name }); u.n = F.name; u.whatIs = F.is; u.sex = F.sex; u.skin = F.skin || null;
    u.max = u.hp = Math.round(t.max * F.hp * B.sc.hp);
    u.pa *= F.power * B.sc.power; u.ma *= F.power * B.sc.power; u.mv = F.mv; tempo();
    u.ab = F.skills.slice(); u.cd = {}; u.cast = null; u.rushWait = F.first === undefined ? 1 : F.first; B.step = 0;
    if (F.size) {
      u.size = F.size; u.pushImmune = true;
      const p = near(u.x, u.y, (a, b) => bodyCells(u, a, b).every(([c, d]) => inb(c, d) && !VOID.has(c + ',' + d) && open(c, d) && !noStop(c, d))); if (p) { u.x = p[0]; u.y = p[1]; }
      for (const o of alive()) if (o !== u && (!o.obj || o.obj === 'sleeper') && covers(u, o.x, o.y)) { const q = free(o.x, o.y); if (q) { o.x = q[0]; o.y = q[1]; } } // whoever stood there is thrown clear
    }
  }
  // What a form does to the ground: def.scene = { well: { at, forms: [a picture a form] }, drop: { form, prop, at } }; without `at` it falls beside the one the being came through.
  function dress(i) {
    const S = B.def.scene; if (!S) return; const put = (k, v) => { PROPS = Object.assign({}, PROPS, { [k]: v }); TSIG = null; };
    if (S.well) put(S.well.at.join(), 'holy_well' + S.well.forms[i]);
    if (S.drop && S.drop.form === i) { const s = B.spared, p = S.drop.at || (s && NB6(s.x, s.y).find(([x, y]) => inb(x, y) && !VOID.has(x + ',' + y) && !PROPS[x + ',' + y] && open(x, y) && !covers(B.u, x, y))); if (p) put(p.join(), S.drop.prop); }
  }
  // Someone who comes to stand with the boss: { kind, name, sex, at, hp, power, healed }.
  function follower(a) {
    const s = mk(Object.assign({}, geared(a.kind), { level: B.u.lvl, name: a.name, race: a.race, sex: a.sex, passives: a.passives || [] }), 'E', ...(free(...a.at) || a.at));
    s.max = s.hp = Math.max(1, Math.round(s.max * a.hp)); s.pa *= a.power; s.ma *= a.power; s.healed = !!a.healed; if (a.skills) s.ab = a.skills.filter(k => AB[k]); s.sex = a.sex; s.meter = 0; units.push(s);
    return s;
  }
  function rise(s, share) {
    const c = corpses.findIndex(q => q.who === s); if (c >= 0) corpses.splice(c, 1);
    if (at(s.x, s.y)) { const p = free(s.x, s.y); if (!p) return; s.x = p[0]; s.y = p[1]; }
    s.hp = Math.max(1, Math.round(s.max * share)); s.dead = false; s.down = 0; s.meter = 0; s.cast = null;
    for (const k of Object.keys(s.st)) s.st[k] = CR.statuses[k] && CR.statuses[k].tick ? null : 0;
    if (window.SPR && SPR.revive) SPR.revive(s);
  }
  const fallen = () => units.filter(s => s.healed && s.hp <= 0);
  // The hold (user, 2026-12-28): the man it came through is what keeps it here. It carries him off to a safe place (onAct 'carry') and goes back
  // to him when someone comes near. Kill him and it cries out: its power falls to hold.power and the healed are let go.
  // Nothing says so beforehand; that it hides him and guards him is the only sign.
  const kept = () => B.def.hold && B.spared && B.spared.hp > 0 && !B.loose ? B.spared : null;
  function snapped() {
    if (!B.def.hold || !B.spared || B.spared.hp > 0 || B.loose) return;
    B.loose = true; said(B.def.lines.loose); const cry = B.def.lines.cry, me = B;
    if (cry && window.FX && FX.announce) setTimeout(() => { if (B === me && !over) FX.announce(B.u.n.split(',')[0], cry, 1400); }, 450); else if (cry) said(cry);
    const u = B.u, S = B.def.hold, down = units.filter(q => q.healed);
    if (window.FX && window.FXB) FXB.snap(u, B.spared, down); sky(2200);
    u.pa *= S.power; u.ma *= S.power; u.cast = null; u.rushWait = 1;
    for (const s of down) { if (s.hp > 0) { s.hp = 0; s.dead = true; s.cast = null; LO.corpseAdd(corpses, s, ROUND()); if (window.FX) FX.death(s); } }
  }
  // With someone near the man it hid, it goes back to him before anything else.
  async function guard(u) {
    const m = kept(); if (!m || u.cast || u.hasMovedThisTurn || isBlocked(u, 'move') || apNow() - spent < moveCost(u) || dist(u, m) <= 2) return;
    if (!prey(u).some(f => dist(f, m) <= 2)) return;
    const go = [...reach(u).keys()].map(k => k.split(',').map(Number)).map(([x, y]) => ({ x, y, d: Math.min(...bodyCells(u, x, y).map(([a, b]) => hexDist({ x: a, y: b }, m))) })).filter(p => p.d < dist(u, m)).sort((a, b) => a.d - b.d)[0];
    if (!go) return; say(`${u.n} turns back`); await moveTo(u, go.x, go.y); u.hasMovedThisTurn = true;
  }
  async function formTurn(u) {
    const F = B.def.phases[B.phase];
    if (u.cast) u.hasMovedThisTurn = true;
    if (u !== B.u) return;
    if (B.def.lamps) mend(u);
    if (B.def.dusk) nightfall();
    if (!B.loose) for (const s of fallen()) { s.down = (s.down || 0) + 1; if (s.down >= B.def.rise.turns) { rise(s, B.def.rise.hp); if (window.FX && window.FXB) FXB.rise(s); say(`${s.n} gets up again`); } }
    if (F.size && B.def.hold) { await guard(u); if (u.hp <= 0 || over || !B) return; }
    if (B.def.hunger) { await hunt(u, F); if (u.hp <= 0 || over || !B) return; }
    if (u.cast || !F.plan || u.st.confused > 0 || u.st.charm > 0) return;
    const big = !(u.rushWait > 0); if (!big) u.rushWait--;
    if (isBlocked(u, 'ability') || apNow() - spent < 2) return;
    const foes = prey(u); if (!foes.length) return;
    if (!big) return quick(u, F, foes);
    let what = F.plan[(B.step || 0) % F.plan.length];
    for (let i = 0; B.def[what].shape; i++) { // with no one in its reach, the next of its great attacks; failing those, a small one
      const S = shape(u, B.def[what].shape, foes); if (S.tiles.length) return marked(u, what, S);
      B.step = (B.step || 0) + 1; if (i >= F.plan.length) return quick(u, F, foes); what = F.plan[B.step % F.plan.length];
    }
    if (B.def.lamps) return lightTurn(u, F, foes, what);
    if (what === 'mercy' && !foes.some(f => dist(u, f) <= 3)) what = 'hurt'; // no one near enough for the blades
    B.step = (B.step || 0) + 1;
    const R = B.def[what], by = foes.slice().sort((a, b) => (what === 'hurt' && kept() ? (dist(b, B.spared) <= 2) - (dist(a, B.spared) <= 2) : 0) || (what === 'hurt' ? -1 : 1) * (dist(u, a) - dist(u, b))).slice(0, F.marks || 2), tiles = new Map();
    if (what === 'mercy') ring(u, [1, 2]).forEach(t => tiles.set(t.join(), t)); else by.forEach(f => disc(f, 1).forEach(t => { if (!covers(u, ...t)) tiles.set(t.join(), t); }));
    spent += AB[R.ability].c;
    paint(u, R, { tiles: [...tiles.values()], kind: what, pose: R.pose }, R.warn);
    return begin(u, R, what);
  }
  // Between the great attacks (F.plan) come small ones (F.quick), one each of its turns: a few hexes, and a short cast that only the
  // quickest get clear of (def[kind].quick: the meter it needs, 100 being a whole turn of its own). It still moves and strikes in the same turn.
  function quick(u, F, foes) {
    if (!F.quick) return;
    for (let i = 0; i < F.quick.length; i++) { const what = F.quick[(B.qstep || 0) % F.quick.length], S = shape(u, B.def[what].shape, foes); B.qstep = (B.qstep || 0) + 1; if (S.tiles.length) return marked(u, what, S); }
  }
  function marked(u, what, S) {
    const R = B.def[what]; if (!R.quick) B.step = (B.step || 0) + 1; if (!S.tiles.length) return;
    spent += AB[R.ability].c;
    paint(u, R, { tiles: S.tiles, kind: what, pose: R.pose, rays: S.rays, quick: !!R.quick }, R.warn);
    if (R.stand) u.cast.boss.stood = new Map(prey(u).filter(o => S.tiles.some(t => covers(o, ...t))).map(o => [o, o.x + ',' + o.y]));
    if (!R.quick) return begin(u, R, what);
    const A = AB[R.ability]; if (window.FX && FX.announce && FX.wantsPrelude && FX.wantsPrelude(A)) { FX.announce(A.n, FX.incantFor(R.ability)); return sleep(650); } // a word or two, without holding up the fight
  }
  // The ground a marked attack covers. type: 'spots' (the hex under each), 'tri' (that and two beside it), 'disc', 'lane' (from it, through them, len hexes), 'ring' (lo to hi),
  // 'cross' (two blades that meet on them, `len` hexes to each side), 'stream' (winds from it to them and pools there), 'sun' (six rays from it, the first through them).
  // marks: how many foes; pick: 'near', 'far', 'hurt', or each in turn.
  function shape(u, S, foes) {
    if (S.type === 'gulp') { const f = B.belly ? null : morsel(u, foes), R = B.def.hunger.reach; return { tiles: f && dist(u, f) <= R ? disc(f, 1).filter(t => !covers(u, ...t) && !VOID.has(t.join())) : [], rays: [] }; }
    const tiles = new Map(), rays = [], add = t => { if (!covers(u, ...t) && inb(...t) && !VOID.has(t.join()) && open(...t)) tiles.set(t.join(), t); };
    if (S.type === 'ring') { ring(u, [S.lo, S.hi]).forEach(add); return { tiles: foes.some(f => dist(u, f) <= S.hi + 1) ? [...tiles.values()] : [], rays }; }
    if (S.type === 'front') { // the ground before it, on the side of whoever it just dragged in, or the nearest
      const near = foes.filter(f => !f.guest && dist(u, f) <= S.len).sort((a, b) => (b === B.chained) - (a === B.chained) || dist(u, a) - dist(u, b))[0]; if (near) fan(u, near, S.len, S.wide).forEach(add); return { tiles: [...tiles.values()], rays }; }
    let by = foes.filter(f => !f.guest && !(S.fresh && f === B.chained && foes.filter(q => !q.guest).length > 1) && (!['lane', 'stream', 'sun'].includes(S.type) || dist(u, f) <= S.len));
    if (S.pick) by.sort((a, b) => S.pick === 'hurt' ? a.hp / a.max - b.hp / b.max : (S.pick === 'far' ? -1 : 1) * (dist(u, a) - dist(u, b))); else { const n = (B.qstep || 0) % Math.max(1, by.length); by = by.slice(n).concat(by.slice(0, n)); }
    if (u.wants && by.includes(u.wants)) by = [u.wants].concat(by.filter(f => f !== u.wants));
    by.slice(0, S.marks || 1).forEach((f, i) => {
      if (S.type === 'lane') { const from = bodyCells(u).map(([x, y]) => ({ x, y })).sort((a, b) => hexDist(a, f) - hexDist(b, f))[0], t = ray(from, f, S.len); t.forEach(add); if (t.length) rays.push([[from.x, from.y], t[t.length - 1]]); return; }
      if (S.type === 'disc') return disc(f, 1).forEach(add);
      if (S.type === 'cross') { const [q, r] = toCube(f.x, f.y), k = (B.qstep || 0) % 3; add([f.x, f.y]); for (const d of [k, (k + 1) % 3]) { const end = []; for (const s of [1, -1]) { let e = [f.x, f.y]; for (let n = 1; n <= S.len; n++) { const t = fromCube(q + DIRS[d][0] * n * s, r + DIRS[d][1] * n * s); if (!inb(...t)) break; add(t); e = t; } end.push(e); } rays.push(end); } return; }
      const from = bodyCells(u).map(([x, y]) => ({ x, y })).sort((a, b) => hexDist(a, f) - hexDist(b, f))[0];
      if (S.type === 'sun') { const [q0, r0] = toCube(from.x, from.y), [q1, r1] = toCube(f.x, f.y); let q = q1 - q0, r = r1 - r0; for (let n = 0; n < 6; n++) { const [x, y] = fromCube(q0 + q, r0 + r), t = ray(from, { x, y }, S.len); t.forEach(add); if (t.length) rays.push([[from.x, from.y], t[t.length - 1]]); [q, r] = [-r, q + r]; } return; } // a turn of 60 degrees each
      if (S.type === 'stream') { let at0 = from; for (let n = 0; n < S.len + 3 && hexDist(at0, f) > 0; n++) { const d = hexDist(at0, f), N = nbrs(at0.x, at0.y).map(([x, y]) => ({ x, y })), side = N.filter(t => hexDist(t, f) === d && !covers(u, t.x, t.y) && !tiles.has(t.x + ',' + t.y)), on = N.filter(t => hexDist(t, f) === d - 1); at0 = n % 3 === 1 && side.length ? side[(n + i) % side.length] : on[(n + i) % on.length]; if (!at0) break; add([at0.x, at0.y]); } const P = nbrs(f.x, f.y); [0, 2, 4].forEach(n => P[n] && add(P[n])); return; }
      add([f.x, f.y]); if (S.type === 'tri') { const N = nbrs(f.x, f.y), k = ((B.qstep || 0) + i * 2) % 6, a = N[k], b = N.find(t => t !== a && a && hexDist({ x: t[0], y: t[1] }, { x: a[0], y: a[1] }) === 1); if (a) add(a); if (b) add(b); }
    });
    return { tiles: [...tiles.values()], rays };
  }
  // It says what it is about to do, as a caster would, while the ground lights up.
  function begin(u, R, what) {
    const A = AB[R.ability]; if (!window.FX || !FX.announce || !A.show) return;
    if (window.FXB) FXB.gather(u, what);
    return FX.announce(A.n, FX.incantFor(R.ability));
  }
  // A marked patch of the saint's: the flood, the blades, the pull.
  function formLand(u, c) {
    const A = LO.resolve(u, AB[c.a]), k = c.boss.kind, on = new Set(c.boss.tiles.map(t => t.join())), R = B.def[k], sp = R.pose === 'special1' ? 1 : R.pose ? 2 : 0;
    CUR = { u, a: c.a, tile: { x: u.x, y: u.y } }; say(R.lands);
    if (window.SPR) sp ? SPR.special(u, sp) : SPR.attack(u, null, { x: c.boss.tiles[0][0], y: c.boss.tiles[0][1] });
    const lag = window.FX ? FX.lag : 0; if (window.FX) FX.lag = sp ? 390 : 210;
    const grand = window.FX && window.FXB ? FXB.land(R.look || k, u, c.boss.tiles, c.boss) : 0; if (grand) FX.lag = grand; // ms until the blow is seen to fall
    let took = 0; const firm = [], T = B.def.dread; let who = alive().filter(q => q !== u && !q.obj && onTiles(q, on));
    if (R.first) { who = who.filter(q => q.team !== u.team && !q.guest).sort((a, b) => dist(u, a) - dist(u, b)).slice(0, 1); B.chained = who[0] || null; }   // the chain stops at the first one in its way
    if (R.gulp) { const v = morsel(u, who.filter(q => q.team !== u.team)); if (v) { who = who.filter(q => q !== v); swallow(u, v); } }
    for (const o of who) {
      if (u.hp <= 0) break;
      if (k === 'pour' && window.FX && !grand) FX.summon(o.x, o.y);
      if (o.team === u.team) { if (k === 'pour') { const g = Math.min(o.max - o.hp, Math.round(o.max * 0.3)); if (g > 0) { o.hp += g; if (window.FX) FX.num(o, g, { heal: 1 }); } } continue; }
      const h0 = o.hp, brave = !!(R.stand && c.boss.stood && c.boss.stood.get(o) === o.x + ',' + o.y), part = brave ? T.firm : 1; if (brave) firm.push(o);
      if (R.cap) u.hitCap = R.cap * part; hurt(u, o, Math.max(1, Math.round(LO.base(u, A) * part)), A, c.a); delete u.hitCap; took += h0 - Math.max(0, o.hp);
      if (o.hp > 0 && R.fx) applyFx(o, R.fx);
      if (o.hp > 0 && R.push && !o.guest) forcedMove(o, u, R.push, 'push', { src: u });
      if ((k === 'hurt' || R.pull) && o.hp > 0 && !o.guest) forcedMove(o, u, R.pull || 2, 'pull', { src: u });
    }
    if (firm.length && u.hp > 0) held(u, firm);
    if (R.blight && u.hp > 0) wither(c.boss.tiles);
    if (k === 'hurt' && !B.loose && took > 0 && u.hp > 0) { const g = Math.min(u.max - u.hp, Math.round(took * 0.5)); if (g > 0) { u.hp += g; if (window.FX) FX.num(u, g, { heal: 1 }); say(`${u.n} keeps what it took (+${g})`); } }
    if (window.FX) FX.lag = lag;
    checkEnd();
  }
  // ---- The false dawn (relic_iriel.js): lamp-pillars light the board, throw beams and mend the angel. In the last form they can be broken, and each
  // one that goes out takes some of the day with it. def.lamps = { at, name, hp, mend, grief, night }, def.sky = { start, kindled, day: [none lit .. all lit] }.
  const lamps = () => units.filter(s => s.obj === 'lamp' && s.hp > 0);
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  function sky(ms) {
    const S = B && B.def.sky; if (!S) return;
    const to = S.forms ? (B.loose && S.loose) || S.forms[B.phase] : B.phase >= B.def.phases.length - 1 ? S.day[Math.min(lamps().length, S.day.length - 1)] : B.phase ? S.kindled : S.start, from = B.sky || to, me = B, t0 = performance.now();
    const run = B.skyRun = (B.skyRun || 0) + 1;
    const set = t => {
      const v = B.sky = { wash: mix(from.wash, to.wash, t), top: mix(from.top, to.top, t), low: mix(from.low, to.low, t), stars: from.stars + (to.stars - from.stars) * t, moon: (from.moon || 0) + ((to.moon || 0) - (from.moon || 0)) * t, tint: from.tint && to.tint ? mix(from.tint, to.tint, t) : null, glow: from.glow + (to.glow - from.glow) * t };
      const [r, g, b, a] = v.wash; MOOD = `rgba(${r | 0},${g | 0},${b | 0},${a.toFixed(3)})`;
      if (v.tint) GLOWS = (LOFM.glow || []).map(q => [q[0], q[1], q[2], q[3], v.tint.map(n => n | 0).join(), q[5] * v.glow]);
      else GLOWS = lamps().filter(s => !s.unlit).map(s => [s.x, s.y, 4.6, 3.4, '255,205,120', v.glow]);
      if (B.u.size && !v.tint) GLOWS.push([B.u.x, B.u.y, 3, 5, '255,226,150', v.glow * 0.6 * (lamps().length / S.day.length)]);
      BOSS.backdrop(v);
    };
    if (!ms || !window.FX || scStill()) { set(1); return; }
    (function tick() { if (B !== me || B.skyRun !== run || over) return; const t = Math.min(1, (performance.now() - t0) / ms); set(t * t * (3 - 2 * t)); render(); if (t < 1) setTimeout(tick, 50); })();
  }
  function dimmed() {
    const L = B.def.lamps; if (!L || B.phase < B.def.phases.length - 1) return;
    const n = lamps().length; if (n >= B.lit) return;
    for (const s of units.filter(q => q.obj === 'lamp' && q.hp <= 0)) { const k = s.x + ',' + s.y; if (!ROCKS.includes(k)) { if (window.FX && window.FXB) FXB.out(s, !n); ROCKS.push(k); PROPS[k] = 'lamp_ruin'; TSIG = null; } }
    B.lit = n; sky(1400);
    const u = B.u, m = B.spared, kept = !!(m && m.hp > 0);
    if (n) { said(L.lines[n - 1]); if (kept) speak(m.n, L.grief[n - 1]); return; }
    B.loose = true; speak(u.n.split(',')[0], L.cry);
    said(L.night); u.pa *= kept ? L.power : L.alone; u.ma *= kept ? L.power : L.alone; u.cast = null; u.rushWait = 1;
    if (kept) { const go = units.filter(q => q.baseTeam === 'E' && q !== u && !q.obj && q.hp > 0 && q !== active); if (go.length) { units = units.filter(q => !go.includes(q)); said(L.leave); } }
  }
  // In the last form what is lit mends her on every turn of hers.
  // Someone speaks in the middle of the fight, in the banner a caster's words use.
  function speak(name, line) {
    if (!line) return; const me = B; say(`${name}: "${line}"`);
    if (window.FX && FX.announce) setTimeout(() => { if (B === me && !over) FX.announce(name, line, 1400); }, 600);
  }
  function mend(u) { // only what is lit, and they light in the last form
    const L = B.def.lamps, n = lamps().length; if (!n || B.phase < B.def.phases.length - 1) return;
    const g = Math.min(u.max - u.hp, Math.round(u.max * L.mend * n)); if (g <= 0) return;
    u.hp += g; if (window.FX) FX.num(u, g, { heal: 1 }); say(`The lamps feed ${u.n} (+${g})`);
    if (window.FX && window.FXB) FXB.mend(lamps(), [u]);
  }
  // The straight run of hexes from a through b and on, until rock, a wall or the edge.
  function ray(a, b, len) {
    const A = toCube(a.x, a.y), C = toCube(b.x, b.y), d = hexDist(a, b), out = [], h0 = ht(a.x, a.y);
    for (let i = 1; i <= len; i++) {
      const q = A[0] + (C[0] - A[0]) / d * i + 1e-6, r = A[1] + (C[1] - A[1]) / d * i + 2e-6, s = -q - r;
      let x = Math.round(q), y = Math.round(r); const z = Math.round(s), dx = Math.abs(x - q), dy = Math.abs(y - r), dz = Math.abs(z - s);
      if (dx > dy && dx > dz) x = -y - z; else if (dy > dz) y = -x - z;
      const [c, e] = fromCube(x, y); if (!inb(c, e) || VOID.has(c + ',' + e) || ROCKS.includes(c + ',' + e) || ht(c, e) > h0 + 2) break;
      out.push([c, e]);
    }
    return out;
  }
  function lightTurn(u, F, foes, what) {
    const lit = lamps(), rays = [], tiles = new Map(), add = t => { if (!covers(u, ...t)) tiles.set(t.join(), t); };
    if (what === 'beams' && !lit.length) what = 'dawn';
    if (what === 'beams') for (const s of lit) { // from each lamp, through the nearest foe it can see
      const f = foes.filter(f => !f.guest).sort((a, b) => hexDist(s, a) - hexDist(s, b)).find(f => hexDist(s, f) <= B.def.beams.len && ray(s, f, B.def.beams.len).some(t => covers(f, ...t)));
      if (f) { const t = ray(s, f, B.def.beams.len); t.forEach(add); rays.push([[s.x, s.y], t[t.length - 1]]); }
    }
    if (what === 'weep') { // whoever grieves, then whoever is hurt worst
      const m = B.spared, by = foes.slice().sort((a, b) => a.hp / a.max - b.hp / b.max);
      if (m && m.hp > 0 && lit.length < B.def.lamps.at.length) by.unshift(m);
      [...new Set(by)].slice(0, F.marks || 2).forEach(f => disc(f, 1).forEach(add));
    }
    if (what === 'dawn' || !tiles.size) { // all she can see, but not what stands in a shadow
      what = 'dawn'; const far = 2 + Math.ceil(lit.length / 2), body = bodyCells(u);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        if (!inb(x, y) || VOID.has(x + ',' + y) || !open(x, y) || dist(u, { x, y }) > far) continue;
        if (body.some(([a, b]) => !LOF.need(a, b, x, y, {}).stop)) add([x, y]);
      }
      if (!foes.some(f => dist(u, f) <= far + 1)) { B.step = (B.step || 0) + 1; return; }
    }
    B.step = (B.step || 0) + 1;
    const R = B.def[what]; spent += AB[R.ability].c;
    paint(u, R, { tiles: [...tiles.values()], kind: what, pose: R.pose, rays: what === 'beams' ? rays : null }, R.warn);
    return begin(u, R, what);
  }
  // A lamp-pillar: pale stone, brass bands, a lamp on top (props/lamp_pillar.png: out, lit, blazing while the beams gather). Drawn by code until the picture is there.
  function lampArt(g, cx, cy, r, lit) {
    const im = window.PROPART && PROPART.strip('lamp_pillar');
    if (im) {
      const c = B && B.u.cast, i = !lit ? 0 : c && c.boss && c.boss.kind === 'beams' ? 2 : 1, fw = im.width / 4, u = r * 2 * PROPART.TALL.lamp_pillar / im.height, y = cy + r * 0.55;
      g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(im, i * fw, 0, fw, im.height, cx - fw * u / 2, y - im.height * u, fw * u, im.height * u); g.restore();
      return y - im.height * u;
    }
    const w = r * 0.74, h = r * 3.1, ty = cy - h, box = (x, y, a, b, c) => { g.fillStyle = c; g.fillRect(x, y, a, b); };
    box(cx - w * 0.72, cy - r * 0.26, w * 1.44, r * 0.4, '#a79f8d'); box(cx - w / 2, ty, w, h - r * 0.2, '#cfc7b2'); box(cx + w * 0.1, ty, w * 0.4, h - r * 0.2, 'rgba(60,48,40,.32)');
    for (const f of [0.12, 0.5, 0.86]) { box(cx - w * 0.56, ty + h * f, w * 1.12, r * 0.17, '#b98a34'); box(cx - w * 0.56, ty + h * f, w * 1.12, r * 0.05, '#f0cf7c'); }
    box(cx - w * 0.75, ty - r * 0.14, w * 1.5, r * 0.22, '#a79f8d');
    box(cx - r * 0.36, ty - r * 0.98, r * 0.72, r * 0.84, lit ? '#ffdf8e' : '#4a463e'); if (lit) box(cx - r * 0.15, ty - r * 0.8, r * 0.3, r * 0.5, '#fffbe6');
    for (const x of [-0.42, -0.04, 0.34]) box(cx + r * x, ty - r * 0.98, r * 0.09, r * 0.84, '#7a5a22');
    g.fillStyle = '#b98a34'; g.beginPath(); g.moveTo(cx - r * 0.52, ty - r * 0.96); g.lineTo(cx, ty - r * 1.42); g.lineTo(cx + r * 0.52, ty - r * 0.96); g.fill();
    return ty - r * 1.42;
  }

  // ---- The iron fear (relic_karnagh.js). Giving ground: whoever ends their own turn farther from it than they began it takes more from its blows until their next turn.
  // Being shoved, swapped or dragged in someone else's turn is nobody's fault. Standing firm is in formLand (def[kind].stand).
  const dreads = () => !!(B && B.def.dread && B.def.phases[B.phase].dread && B.u.hp > 0);
  function dreadStart(u) { if (u === B.u) { u.faltered = false; return; } u.gaveGround = false; u.stoodAt = dreads() ? [u.x, u.y, dist(u, B.u), B.phase] : null; }
  function dreadEnd(u) {
    const s = u.stoodAt; if (!s || !dreads() || u === B.u || u.obj || u.team === B.u.team || s[3] !== B.phase || (u.x === s[0] && u.y === s[1]) || dist(u, B.u) <= s[2]) return;
    u.gaveGround = true; say(`${u.n} ${B.def.dread.ran}`); if (window.FX) FX.text(u, 'Gave ground', '#9fc8ff');
  }
  function held(u, who) { // somebody stood where they were, and it came down on them anyway
    const T = B.def.dread; u.faltered = true; for (const o of who) say(`${o.n} ${T.held}`); if (window.FX) FX.text(u, 'Falters', '#ffd98a');
    speak(u.n.split(',')[0], T.ask[(B.asks = (B.asks || 0) + 1) - 1]);
  }

  // ---- The empty belly (relic_vorumak.js). The ground dies where it goes: on a dead hex nothing heals, gets mana back or is called back to life (barren; the
  // checks are in index.html). The seed fell when Bess changed: anyone of the party picks it up and puts it down for free. On the ground it mends its own hex and
  // those next to it, and keeps them from dying. It goes for whoever carries the seed, or carried it last, until its next turn is over. Its blows are softer while it
  // stands on ground the seed has touched, and nobody is told. The swallow: one of the party is off the board till everyone else has had a turn. Hurt enough
  // by then, it lets them go alive; if not, it gives back a body. Nobody is told how close it is.
  const key = (x, y) => x + ',' + y, seed = () => B && B.def.hunger ? PACKS.find(p => p.id === 'locket') : null;
  const barren = p => !!(B && B.dead && B.dead.has(key(p.x, p.y)));
  const onMended = u => !!B.mended && bodyCells(u).some(([x, y]) => B.mended.has(key(x, y)));
  { const LO0 = window.GAME_LOADOUT, hm = LO0.healMult; LO0.healMult = t => B && B.dead && t && t.x !== undefined && barren(t) ? 0 : hm(t); }
  function wither(tiles) {
    B.dead = B.dead || new Set(); B.mended = B.mended || new Set(); const s = seed();
    for (const [x, y] of tiles) { if (!inb(x, y) || !open(x, y) || VOID.has(key(x, y)) || s && hexDist(s, { x, y }) <= 1) continue; B.mended.delete(key(x, y)); B.dead.add(key(x, y)); }
  }
  function mendRound() { const s = seed(); if (!s) return; B.dead = B.dead || new Set(); B.mended = B.mended || new Set(); for (const [x, y] of disc(s, 1)) { B.dead.delete(key(x, y)); B.mended.add(key(x, y)); } }
  function lie(x, y, by) { const p = by && by.carrying && by.carrying.id === 'locket' ? by.carrying : { id: 'locket', name: B.def.hunger.seed }; if (by) { by.carrying = null; B.hadIt = by; } PACKS.push(Object.assign({}, p, { x, y })); mendRound(); }
  function dropSeed(at0) {
    const p = near(at0.x, at0.y + 2, (a, b) => open(a, b) && !VOID.has(key(a, b)) && !at(a, b)) || [at0.x, at0.y]; lie(p[0], p[1]);
    for (const q of units.filter(isPartyU)) for (const a of ['locket_take', 'locket_drop']) if (!q.ab.includes(a)) q.ab.push(a);
  }
  const putSpots = u => u && u.carrying ? nbrs(u.x, u.y).filter(([x, y]) => inb(x, y) && open(x, y) && !VOID.has(key(x, y))).map(([x, y]) => key(x, y)) : [];
  function putDown(u, x, y) { if (!B || !u.carrying) return; lie(x, y, u); say(`${u.n} puts down ${B.def.hunger.seed}`); render(); }
  // whoever has the seed, or had it last, as long as it can see them
  const wanted = u => [units.find(q => q.hp > 0 && q.carrying && q.carrying.id === 'locket'), B.hadIt].find(q => q && q.hp > 0 && units.includes(q) && q.team !== u.team && !hidden(q, u)) || null;
  // who it would swallow: the one it wants, else the nearest; never the same one twice running, and never the last one standing
  function morsel(u, foes) {
    const own = foes.filter(f => isPartyU(f)); if (alive().filter(isPartyU).length < 2) return null;
    const ok = own.filter(f => f !== B.ate); return (u.wants && ok.includes(u.wants) ? u.wants : ok.sort((a, b) => dist(u, a) - dist(u, b))[0]) || null;
  }
  async function hunt(u, F) { // it goes straight for them; and with its mouth about to open, for somebody
    u.wants = wanted(u); const next = F.plan && !(u.rushWait > 0) && B.def[F.plan[(B.step || 0) % F.plan.length]], f = u.wants || (next && next.gulp && !B.belly ? morsel(u, prey(u)) : null);
    if (!f || u.cast || u.hasMovedThisTurn || isBlocked(u, 'move') || apNow() - spent < moveCost(u) || dist(u, f) <= 1) return;
    const go = [...reach(u).keys()].map(k => k.split(',').map(Number)).map(([x, y]) => ({ x, y, d: Math.min(...bodyCells(u, x, y).map(([a, b]) => hexDist({ x: a, y: b }, f))) })).filter(p => p.d < dist(u, f)).sort((a, b) => a.d - b.d)[0];
    if (go) { await moveTo(u, go.x, go.y); u.hasMovedThisTurn = true; }
  }
  function swallow(u, v) {
    const H0 = B.def.hunger, others = alive().filter(q => isPartyU(q) && q !== v); v.cast = null; if (v.carrying) lie(v.x, v.y, v); B.hadIt = null;
    B.belly = { who: v, at: units.indexOf(v), hp0: u.hp, need: u.max * H0.need * others.length, left: new Set(others), half: others.length / 2 }; units = units.filter(q => q !== v); if (u.wants === v) u.wants = null;
    u.full = true; say(`${u.n.split(',')[0]} swallows ${v.n} whole!`); if (window.FX) FX.text(u, 'Swallowed', '#ffb59a'); const T = H0.took; speak(u.n.split(',')[0], T[(B.meals = (B.meals || 0) + 1) % T.length]);
  }
  function letGo(whole) { // alive, or what is left
    const { who: v, at: i } = B.belly, u = B.u, p = near(u.x, u.y + 1, (a, b) => !VOID.has(key(a, b)) && open(a, b) && !at(a, b) && !noStop(a, b)) || [v.x, v.y]; B.belly = null; B.ate = v; u.full = false;
    v.x = p[0]; v.y = p[1]; units.splice(Math.min(i, units.length), 0, v); if (window.FX) FX.summon(v.x, v.y);
    if (whole) { v.meter = 0; say(`${u.n.split(',')[0]} spits ${v.n} out, alive`); if (u.hp > 0) speak(u.n.split(',')[0], B.def.hunger.out); return; }
    say(`${u.n.split(',')[0]} spits out what is left of ${v.n}`); v.hp = 0; onDeath(v, u, 'boss_gulp'); speak(u.n.split(',')[0], B.def.hunger.bones);
  }
  function bellyCheck() { const b = B.belly; if (!b) return; if (!alive().some(isPartyU)) return letGo(false); if (B.u.hp <= 0 || b.hp0 - B.u.hp >= b.need) letGo(true); }
  function hungerEnd(u) { // the end of anyone's turn
    const F = B.def.phases[B.phase], b = B.belly;
    if (u === B.u && u.hp > 0) {
      B.hadIt = null; u.wants = null;
      if (F.withers) { const s = B.stood || [u.x, u.y], way = s[0] === u.x && s[1] === u.y ? [] : ray({ x: s[0], y: s[1] }, u, hexDist({ x: s[0], y: s[1] }, u)); wither(bodyCells(u, ...s).concat(...way.map(([x, y]) => bodyCells(u, x, y)), bodyCells(u))); }
    }
    if (!b) return; b.left.delete(u); for (const q of b.left) if (q.hp <= 0) b.left.delete(q);
    if (!b.struck && b.left.size <= b.half) { // whoever is in there has not given up
      b.struck = true; const v = b.who, n = Math.max(1, Math.round(LO.base(v, LO.resolve(v, AB[v.attackId])) * B.def.hunger.inside)); say(`${v.n} is cutting at it from inside`); directLoss(B.u, n, v); checkEnd(); if (over || !B || !B.belly) return;
    }
    if (!b.left.size) { letGo(false); checkEnd(); }
  }
  function locketArt(g, cx, cy, R) { // an acorn on a broken cord, and a little green light
    g.save(); const s = R * .34, gr = g.createRadialGradient(cx, cy, 0, cx, cy, R * .95); gr.addColorStop(0, 'rgba(170,240,120,.75)'); gr.addColorStop(1, 'rgba(120,220,90,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(cx, cy, R * .95, R * .6, 0, 0, 7); g.fill();
    g.strokeStyle = '#4a2e1c'; g.lineWidth = Math.max(1.5, R * .06); g.beginPath(); g.moveTo(cx, cy - s * 1.1); g.bezierCurveTo(cx - s * 2.2, cy - s * 1.6, cx - s * 2, cy + s, cx - s * .9, cy + s * 1.2); g.stroke();
    g.fillStyle = '#a8642c'; g.strokeStyle = '#2c1a10'; g.beginPath(); g.moveTo(cx - s * .8, cy - s * .2); g.bezierCurveTo(cx - s * .8, cy + s, cx - s * .2, cy + s * 1.1, cx, cy + s * 1.5); g.bezierCurveTo(cx + s * .2, cy + s * 1.1, cx + s * .8, cy + s, cx + s * .8, cy - s * .2); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#6b4326'; g.beginPath(); g.ellipse(cx, cy - s * .35, s * .98, s * .52, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = 'rgba(255,236,190,.6)'; g.beginPath(); g.ellipse(cx - s * .3, cy + s * .35, s * .16, s * .4, .3, 0, 7); g.fill(); g.restore();
  }

  // ---- The last dusk (relic_uhl.js): the dark round him tires whoever ends a turn in it, and grows. People lie down in the road to sleep: someone of the
  // party who ends a turn beside one shakes them awake, and the dark draws in a hex. The one marked `last` only gets up when nobody else is left lying there;
  // then the lamp is lit and the dusk is gone. Nobody is told what it is worth: the sleepers only look like people who need waking.
  const sleepers = () => units.filter(s => s.obj === 'sleeper' && s.hp > 0 && !s.husk);
  function dusk() { // the hexes it lies on
    const F = B && B.def.dusk && !B.loose && B.u.hp > 0 && B.def.phases[B.phase].dusk, out = new Set(); if (!F) return out;
    const r = Math.min(F.most, F.from + Math.floor((B.night || 0) / F.every)) - (B.woken || 0); if (r < 1) return out;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (open(x, y) && !VOID.has(x + ',' + y) && dist(B.u, { x, y }) <= r) out.add(x + ',' + y);
    return out;
  }
  function nightfall() { // each of his turns
    B.night = (B.night || 0) + 1; const on = dusk();
    for (const s of sleepers()) { if (s.last || !on.has(s.x + ',' + s.y)) continue; s.sunk = (s.sunk || 0) + 1; if (s.sunk < B.def.dusk.sink) continue; s.husk = true; B.sunk = (B.sunk || 0) + 1; say(B.def.dusk.sunk); }
  }
  function duskEnd(u) { // the end of anyone's turn
    const T = B.def.dusk; if (u.hp <= 0 || u.obj || u.team === B.u.team) return;
    if (isPartyU(u)) for (const s of sleepers().filter(s => dist(u, s) <= 1).sort((a, b) => !!a.last - !!b.last)) { if (s.last && sleepers().some(q => q !== s)) { if (!B.asked) { B.asked = true; say(T.turned); } } else wake(u, s); }
    if (!dusk().has(u.x + ',' + u.y)) { u.tired = 0; return; }
    u.tired = (u.tired || 0) + 1; say(`${u.n} is growing tired`);
    applyFx(u, u.tired > 2 ? { mez: 1 } : u.tired > 1 ? { fatigue: 1, slow: 1 } : { fatigue: 1 }); if (u.tired > 2) u.tired = 0;
  }
  function wake(u, s) {
    const T = B.def.dusk, n = B.woken = (B.woken || 0) + 1; say(`${u.n} shakes ${s.last ? s.n : 'a sleeper'} awake`);
    if (!s.last) { B.u.pa *= T.power; B.u.ma *= T.power; speak(s.n, T.wake[(n - 1) % T.wake.length]); if (window.FX && window.FXB) FXB.wake(s); units = units.filter(q => q !== s); return; }
    s.prone = false; s.husk = true; B.loose = true; B.u.pa *= T.lamp; B.u.ma *= T.lamp; B.u.cast = null; B.u.rushWait = 1; speak(s.n, T.last); say(T.lit); if (window.FX && window.FXB) FXB.lit(s); sky(1800);
    const me = B; if (window.FX && FX.announce) setTimeout(() => { if (B === me && !over) FX.announce(B.u.n.split(',')[0], T.cry, 1400); }, 2300);
  }
  // Someone lies down where they stand: out of reach, in the way, and no one's turn.
  function lay(a, more) {
    const was = SCENE && SCENE.cast[a.id], p = was ? [was.x, was.y] : free(...a.at) || a.at; if (was) units = units.filter(q => q !== was);
    const s = mk(Object.assign({}, toBuild(a.class), { level: B.u.lvl, name: a.name, race: a.race || 'human', sex: a.sex }), 'P', p[0], p[1]);
    Object.assign(s, { obj: 'sleeper', prone: true, shut: true, veiled: true, follows: true, pushImmune: true, mv: 0, meter: 0, ab: [], sex: a.sex, last: !!a.last }, more || {}); units.push(s);
    if (was) { SCENE.cast[a.id] = s; s.cid = a.id; s.inScene = true; s.portrait = was.portrait; }
  }

  // The party catches its breath while the scene plays: what comes back is in `def.breath`.
  function breath() {
    const S = B.def.breath;
    for (const f of units.filter(isPartyU)) {
      if (f.hp <= 0 && !S.fallen) continue; // no one is healed or stood up between forms (user, 2026-12-28)
      if (f.hp <= 0) { const at0 = [f.x, f.y]; const c = corpses.findIndex(q => q.who === f); if (c >= 0) corpses.splice(c, 1); const p = at(...at0) ? free(...at0) : at0; if (!p) continue; f.x = p[0]; f.y = p[1]; f.hp = Math.round(f.max * S.fallen); f.dead = false; f.meter = 0; for (const k of Object.keys(f.st)) f.st[k] = CR.statuses[k] && CR.statuses[k].tick ? null : 0; if (window.SPR && SPR.revive) SPR.revive(f); }
      else f.hp = Math.min(f.max, f.hp + Math.round(f.max * S.hp));
      f.mana = Math.min(f.manaMax, f.mana + Math.round(f.manaMax * S.mana));
      if (S.ready) f.cd = {}; // every skill is ready again
    }
  }
  function onAct(what) {
    if (what === 'carry') return carry();
    if (/^to him /.test(what)) { const c = SCENE && SCENE.cast[what.slice(7)], p = c && free(B.u.x, B.u.y + 1); if (!p) return; const x0 = c.x, y0 = c.y; c.x = p[0]; c.y = p[1]; if (window.FX && FX.travel) FX.travel(c, x0, y0, 'run'); return; }
    if (/^down /.test(what)) return lay(B.def.fallen[what.slice(5)], { husk: true });
    if (what === 'lie') { units = units.filter(q => q === B.u || q.baseTeam !== 'E' || q.obj); corpses = corpses.filter(q => !q.who || q.who.baseTeam !== 'E'); B.def.sleepers.forEach(a => lay(a)); TSIG = null; return; }
    if (what !== 'change') return;
    const i = ++B.phase, F = B.def.phases[i], old = { x: B.u.x, y: B.u.y };
    form(i); BOSS.setFloor();
    for (const s of fallen()) rise(s, 1);
    if (F.alone) { units = units.filter(q => q === B.u || q.baseTeam !== 'E' || q.obj); corpses = corpses.filter(q => !q.who || q.who.baseTeam !== 'E'); }
    if (F.drops) dropSeed(old);
    for (const a of F.arrive || []) if (!B.without.includes(a.id)) follower(a);
    if (F.bare) for (const s of lamps()) { s.shut = s.unlit = false; if (window.FX && window.FXB) FXB.light(s); }
    if (F.leaves && F.leaves.hide) { // the man it came through: it will not leave him lying where anyone can reach him
      const L = F.leaves, p = free(old.x, old.y + 1) || free(old.x, old.y), s = mk(Object.assign({}, toBuild(L.class), { level: B.u.lvl, name: L.name, race: L.race, sex: L.sex }), 'E', p[0], p[1]);
      s.guest = L.id; s.follows = true; s.spared = s.prone = s.pushImmune = s.veiled = true; s.mv = 0; s.sex = L.sex; s.max = Math.round(s.max * L.hp); s.hp = Math.round(s.max * L.left); s.ab = []; s.meter = 0; units.push(s); B.spared = s; // follows no one: he never gets a turn
      if (SCENE) { SCENE.cast[L.id] = s; s.cid = L.id; s.inScene = true; }
    } else if (F.leaves) { // the man it came through lies where it left him
      const L = F.leaves, p = (L.at ? free(...L.at) : free(B.u.x - 2, B.u.y + 2)) || free(old.x, old.y), s = mk(Object.assign({}, toBuild(L.class), { level: B.u.lvl, name: L.name, race: L.race, sex: L.sex }), 'P', p[0], p[1]);
      const was = SCENE && SCENE.cast[L.id]; if (was && was !== s) { s.x = was.x; s.y = was.y; units = units.filter(q => q !== was); SCENE.cast[L.id] = s; s.cid = L.id; s.inScene = true; s.portrait = was.portrait; } // she was in the scene already
      s.guest = L.id; s.follows = true; s.spared = true; // follows no one: never a turn of her own
      s.prone = !L.sits; s.mv = 0; s.sex = L.sex; s.max = Math.round(s.max * L.hp); s.hp = Math.round(s.max * L.left); s.meter = 0; units.push(s); B.spared = s;
    }
    dress(i);
    if (!(window.FX && window.FXB && FXB.change(B.u, i)) && window.FX && FX.summon) for (const [x, y] of bodyCells(B.u)) FX.summon(x, y);
    sky(1100);
    EV({ ev: 'phase', tgt: B.u.n, n: i + 1, arrived: (F.arrive || []).length });
  }

  // It lays him down in the safe place (leaves.hide), with those it still holds round him.
  function carry() {
    const m = B.spared, L = B.def.phases[B.phase].leaves; if (!m || !L.hide) return;
    const from = [m.x, m.y], p = free(...L.hide); if (!p) return; m.x = p[0]; m.y = p[1];
    for (const s of units.filter(q => q.healed && q.hp > 0).slice(0, 2)) { const q = free(m.x, m.y); if (q) { s.x = q[0]; s.y = q[1]; } }
    if (window.FX && window.FXB) FXB.carry(B.u, from, m);
  }

  // What costs a turn, an action or time. Held shut on the boss itself, so a status moved onto it cannot get round applyFx.
  const LOCKED = ['stun', 'freeze', 'mez', 'charm', 'confused', 'fear', 'dontAct', 'chill', 'slow', 'fatigue'];
  function steady(u) {
    for (const k of LOCKED) {
      let v = 0; // it may only run down; only the boss's own blunder (selfStun) raises it
      Object.defineProperty(u.st, k, { enumerable: true, configurable: true, get: () => v, set: n => { if (!(n > v) || u.selfStun) v = n || 0; } });
    }
    // turn meter: nothing knocks it back or takes it; only the boss's own turn spends it
    let m = u.meter || 0;
    Object.defineProperty(u, 'meter', { enumerable: true, configurable: true, get: () => m, set: n => { if (n >= m || u === active) m = n; } });
    u.breathe = () => { m = Math.min(m, 0); }; // a phase change: it acts no sooner than a normal turn after it
  }

  const BOSS = window.BOSS = {
    lane, state: () => B, lamp: lampArt, poisoned, purge, purges, rotTurn, ground, spring,
    reset() { B = null; }, dusk, barren, putSpots, putDown, locketArt, turf: k => B && B.dead && B.dead.has(k) ? ['ash', 'hsla(34 12% 40% / .22)'] : null, deadSig: () => B && B.dead ? '|' + [...B.dead].join(' ') : '',
    // The sky behind the board: { top, low: [r,g,b], stars: 0..1, moon: 0..1 (a red one) }, or nothing for the plain dark.
    backdrop(v) {
      const el = document.getElementById('bwo'); if (!el) return; if (!v) { el.style.background = ''; return; }
      const c = a => `rgb(${a.map(n => Math.round(n)).join()})`, s = (v.stars || 0).toFixed(2), dot = (x, y, q) => `radial-gradient(circle at ${x}px ${y}px,rgba(255,250,230,${s}) 0,rgba(255,250,230,${s}) ${q}px,transparent ${q + 0.6}px)`;
      el.style.background = (s > 0 ? [[24, 36, 1], [92, 120, 0.6], [150, 60, 0.8], [204, 158, 1], [60, 190, 0.6], [240, 26, 0.6]].map(a => dot(...a) + ' 0 0/260px 220px').join() + ',' : '') + (v.moon > 0 ? `radial-gradient(circle at 72% 19%,rgba(255,120,84,${(v.moon * .95).toFixed(2)}) 0,rgba(196,46,38,${(v.moon * .9).toFixed(2)}) 40px,rgba(150,24,28,${(v.moon * .5).toFixed(2)}) 44px,rgba(120,16,24,0) 170px),` : '') + `linear-gradient(${c(v.top)},${c(v.low)})`;
    },
    // The Battle.start spec of a boss fight (without onEnd). The boss comes at the party's average level; phase 1 has a test party.
    fight(id, party, how) {
      const def = defs()[id], D = window.GAME_DATA;
      const builds = party || def.testParty.map(([primary, name]) => Object.assign({}, toBuild(primary), { name, level: def.partyLv || def.testLevel,
        gear: D.gearTiers.tierGear(window.GAME_LOADOUT.defaultGear(primary), def.testGear) }));
      const level = def.fixedLv || Math.round(builds.reduce((n, b) => n + (b.level || 1), 0) / builds.length); // a Calamity has its own level
      return { map: def.map, playerBuilds: builds, enemyBuilds: [Object.assign({}, toBuild(def.class), { name: def.name, level })],
        objective: { type: 'leader', leader: 0 }, extras: BOSS.extras(id, how) };
    },
    extras(id, how) { const def = defs()[id], L = def.lamps; return { boss: Object.assign({ id }, how), objects: L ? L.at.map((at, i) => ({ id: 'lamp' + i, name: L.name, kind: 'lamp', at, hp: L.hp })) : [] }; },
    // How much harder than the fight it was tuned as (testLevel, testGear units of 4). Monsters wear no gear and gear grows about twice as
    // fast as units, so the boss makes up the difference; its health also follows the number of party members fielded.
    scale(def, level, size) {
      const C = window.GAME_DATA.combatRules.level, k = l => (1 + (l - 1) / C.gearSpan) / (1 + (l - 1) / 14);
      const g = k(Math.max(1, level)) / k(def.testLevel);
      return { hp: g * Math.max(3, size) / def.testParty.length, power: Math.sqrt(g), adds: g };
    },
    setup(spec) {
      const def = defs()[spec.id], u = units.find(q => q.leader) || units.find(q => q.baseTeam === 'E' && !q.obj);
      if (!def || !u) return;
      const foes = units.filter(q => q.baseTeam !== u.baseTeam && !q.obj);
      const level = (BATTLE.enemyBuilds[0] || {}).level || 1; // the boss comes at the party's average level
      const sc = BOSS.scale(def, level, foes.length);
      B = { u, def, phase: 0, sc, without: spec.without || [], men: foes.filter(isPartyU), foeSpd: foes.reduce((n, f) => n + f.spd, 0) / Math.max(1, foes.length) };
      if (def.lamps) { PROPS = Object.assign({}, PROPS); for (const s of lamps()) s.shut = s.veiled = s.unlit = true; B.lit = lamps().length; } // dark, and out of reach, until the last form (F.bare)
      if (def.forms) { u.bossDef = def; steady(u); form(0); u.sex = def.phases[0].sex; def.company.filter(a => !(spec.without || []).includes(a.id)).forEach(follower); sky(0); return BOSS.setFloor(); }
      u.bossDef = def; u.n = def.name;
      steady(u);
      u.max = u.hp = Math.round(u.max * def.hp * sc.hp);
      u.ab = def.phases[0].skills.slice();
      // pace: turns for each turn of an average party member (their turns cost them more of the meter than the boss's do)
      if (def.pace && foes.length) u.spd = Math.round(foes.reduce((n, f) => n + f.spd, 0) / foes.length * def.pace * 0.92);
      u.mv += def.mv || 0;
      if (def.skin) u.skin = def.skin;
      if (def.rot) u.absorb = (u.absorb || []).concat('poison');
      if (def.size) { u.size = def.size; u.pushImmune = true; trample(u); }
      u.pa *= (def.power || 1) * sc.power; u.ma *= (def.power || 1) * sc.power;
      u.rushWait = def.phases[0].firstRush || 0;
      for (const [x, y] of def.sumps || []) mireAdd(u, x, y, def.pool, Infinity);
      BOSS.setFloor();
    },
    setFloor() { if (B.def.forms) { B.u.bossFloor = B.phase < B.def.phases.length - 1 ? 1 : 0; return; } const next = B.def.phases[B.phase + 1]; B.u.bossFloor = next ? Math.ceil(B.u.max * next.at) : 0; },
    // A hit cannot skip a phase: health stops at the next phase's mark until that phase has started.
    cap(t, d) { return t.bossFloor ? Math.min(d, Math.max(0, t.hp - t.bossFloor)) : d; },
    // No single blow of a boss, or of what it calls up, takes more than this share of a fighter's health.
    MAXHIT: 0.4,
    hit(u, t, d) {
      if (B && B.def.hunger && u === B.u && u.team !== t.team && onMended(u)) d = Math.max(1, Math.round(d * B.def.hunger.soft));
      if (dreads() && u.team !== t.team) { if (u === B.u && t.gaveGround) d = Math.round(d * B.def.dread.more); if (t === B.u && t.faltered) d = Math.round(d * B.def.dread.open); }
      return (u.bossDef || u.bossAdd) && u.team !== t.team && !t.obj ? Math.min(d, Math.max(1, Math.floor(t.max * (u.hitCap || BOSS.MAXHIT)))) : d; },
    // A boss answers the first blow that fits, once between its turns.
    react(u, hits) {
      if (!B || over || B.reacted) return;
      const b = B.u, R = B.def.react;
      if (!R || !u || u.hp <= 0 || u.team === b.team || u.totem || b.hp <= 0 || !hits.includes(b) || b.st.confused > 0 || b.st.charm > 0) return;
      const d = dist(u, b);
      if (R.near ? d > R.near : d < R.far) return;
      B.reacted = true;
      const keep = CUR, A = LO.resolve(b, AB[R.ability]);
      CUR = { u: b, a: R.ability, tile: { x: u.x, y: u.y } };
      say(R.say);
      const show = AB[R.ability].show;
      if (window.SPR) show ? SPR.attack(b, u) : SPR.slam && SPR.slam(b);
      if (window.FX) show ? FX.cast(b, R.ability, A, u) : FX.summon(u.x, u.y);
      hurt(b, u, Math.max(1, Math.round(LO.base(b, A))), A, R.ability);
      if (u.hp > 0 && R.fx) applyFx(u, R.fx);
      if (u.hp > 0 && R.push) forcedMove(u, b, R.push, 'push', { src: b });
      poisoned(b, A, [u]);
      CUR = keep;
      checkEnd();
    },
    // A boss never loses a turn or falls behind: see LOCKED. A root or pin lands, but not again for two of its turns.
    fx(t, fx) {
      if (!t.bossDef || !fx) return fx;
      if (B && B.def.rot && t === B.u && fx.poison) { fx = Object.assign({}, fx); delete fx.poison; rotAdd(t, 1); } // poisoning it only feeds it
      let out = fx; const seen = t.held || (t.held = {}), turn = t.nTurn || 0;
      const no = LOCKED.filter(k => fx[k]);
      if (no.length) { out = Object.assign({}, out); for (const k of no) delete out[k]; say(`${t.n} shrugs it off`); }
      for (const k of ['root', 'pin']) {
        if (!fx[k]) continue;
        if (seen[k] !== undefined && turn < seen[k]) { out = Object.assign({}, out); delete out[k]; say(`${t.n} shrugs it off`); }
        else seen[k] = turn + 3;
      }
      return out;
    },
    check() {
      if (!B || over) return;
      const u = B.u, next = B.def.phases[B.phase + 1];
      if (B.def.forms) {
        dimmed(); snapped(); bellyCheck();
        if (!next && u.hp <= 0 && !B.fallen) { B.fallen = true; if (window.FX && window.FXB) FXB.fall(u); }
        if (!next || B.pending || u.hp > u.bossFloor) return;
        B.pending = true; u.cast = null; said(next.falls);
        // it is the player's own blow: their turn ends as soon as it has been seen
        const mine = active, U0 = units; if (mine && !isAI(mine)) (function wait() { if (units !== U0 || over || !B || !B.pending || active !== mine) return; if (busy || PRE) return setTimeout(wait, 60); endTurn(); render(); })();
        return;
      }
      if (!next || u.hp <= 0 || u.hp > u.bossFloor) return;
      B.phase++; BOSS.setFloor();
      say(next.say);
      u.ab = next.skills.slice(); u.cd = {}; u.rushWait = 0;
      let made = 0;
      for (const a of next.arrive || []) {
        // near: it splits off the boss itself
        const around = a.near ? nbrs(u.x, u.y).concat(nbrs(u.x, u.y).flatMap(([x, y]) => nbrs(x, y))) : a.at;
        const spot = around.find(([x, y]) => inb(x, y) && !ROCKS.includes(x + ',' + y) && !at(x, y) && !noStop(x, y));
        if (!spot) continue;
        const s = mk(Object.assign({}, toBuild(a.kind), { level: u.lvl, name: a.name }), 'E', spot[0], spot[1]);
        s.spawned = true; s.bossAdd = true; s.meter = 0; if (B.def.rot) { s.mireOoze = true; s.absorb = (s.absorb || []).concat('poison'); } s.max = s.hp = Math.max(1, Math.round(s.max * (a.hp || 1) * B.sc.adds)); units.push(s); made++; if (window.FX) FX.summon(spot[0], spot[1]);
      }
      u.breathe();
      EV({ ev: 'phase', tgt: u.n, n: B.phase + 1, arrived: made });
    },
    paused() { return !!(B && B.pending); },
    // A marked attack about to land plays the casting sequence too: the camera, the dark, its name and what it says. Null: nothing to play.
    prelude(u, c) {
      const A = AB[c.a]; if (!A.show || !window.FX || !FX.wantsPrelude(A)) return null;
      const T0 = c.boss.tiles, near = c.boss.kind === 'mercy' || c.boss.kind === 'dawn', n = Math.max(1, T0.length), mx = T0.reduce((a, t) => a + t[0], 0) / n, my = T0.reduce((a, t) => a + t[1], 0) / n;
      const aim = near ? [u.x, u.y] : T0.slice().sort((a, b) => Math.hypot(a[0] - mx, a[1] - my) - Math.hypot(b[0] - mx, b[1] - my))[0];
      return FX.prelude(u, c.a, A, null, { x: aim[0], y: aim[1] }, { tiles: T0, quick: true }); // it has said its piece while the ground lit up
    },
    // Between two turns: the form has fallen, so its scene plays and the next one rises. True while it does; the turns go on when it ends.
    interlude() { // called before every turn
      tempo();
      if (!B || !B.pending || over) return false;
      if (B.playing) return true;
      B.playing = true; const me = B, next = B.def.phases[B.phase + 1];
      (async () => {
        if (window.FX) { await fxSettle(); if (camOn()) await camRest(); }
        if (B !== me || over) return;
        breath(); mode = null; preview = null; render();
        const done = () => { if (B !== me) return; B.pending = B.playing = false; if (!over) nextTurn(); };
        const cast = [{ id: 'boss', unit: B.u }].concat(units.filter(isPartyU).map((u, i) => ({ id: 'p' + i, unit: u })), units.filter(q => q.hp > 0 && q.castId).map(q => ({ id: q.castId, unit: q })),
          (next.scene.cast || []).map(c => Object.assign({}, c, { at: free(...c.at) || c.at })));
        Battle.live({ id: next.scene.id, place: next.scene.place, time: next.scene.time, cast, steps: next.scene.steps.slice() }, { onAct, onDone: done });
      })();
      return true;
    },
    // Start of the boss's actions. Paints a rush when one is due; the usual AI then spends what is left without moving.
    async turn(u) {
      if (u.mireOoze) return B && oozeTurn(u);
      if (B && u === B.u) B.reacted = false;
      if (B && B.def.forms) return formTurn(u);
      if (B && B.def.stomp) return giantTurn(u);
      if (B && B.def.surge) { await seekBog(u); if (u.hp <= 0 || over) return; return surgeTurn(u); }
      const R = B && B.def.rush, P = B && B.def.phases[B.phase];
      if (u.cast) u.hasMovedThisTurn = true; // the lane runs from where it stands
      if (!R || u !== B.u || u.cast || u.st.confused > 0 || u.st.charm > 0) return;
      if (u.rushWait > 0) { u.rushWait--; return; }
      if (isBlocked(u, 'ability') || apNow() - spent < AB[R.ability].c) return;
      const S = B.def.stamp; // foes crowding it get the hooves every other time
      if (S && B.last !== 'stamp' && prey(u).some(f => dist(u, f) <= S.radius)) return stampUp(u);
      const canMove = !u.hasMovedThisTurn && !isBlocked(u, 'move') && apNow() - spent >= AB[R.ability].c + moveCost(u);
      const best = bestLane(u, AB[R.ability].len, canMove);
      if (!best) return S && prey(u).some(f => dist(u, f) <= S.radius) ? stampUp(u) : undefined;
      if (best.x !== u.x || best.y !== u.y) await moveTo(u, best.x, best.y);
      if (u.hp <= 0 || over) return;
      // the walk may have been cut short (a trap, a zone of control): aim again from where it stands
      const aim = u.x === best.x && u.y === best.y ? best : bestLane(u, AB[R.ability].len, false);
      if (!aim) return;
      spent += AB[R.ability].c;
      B.last = 'rush';
      paint(u, R, { d: aim.d }, `${u.n} lowers its horns.`);
    },
    // The hexes a warned attack will strike.
    danger(u) { const c = u.cast; return c.boss.tiles || lane(u, u.x, u.y, c.boss.d, AB[c.a].len); },
    // The painted attack lands.
    land(u, c) {
      if (B.def.forms) return formLand(u, c);
      if (c.boss.kind === 'stomp') return stomp(u, c);
      if (c.boss.kind === 'wall') return raiseWall(u, c);
      if (c.boss.kind === 'stamp' || c.boss.kind === 'breath' || c.boss.kind === 'boulder') return strike(u, c);
      if (c.boss.tiles) return erupt(u, c);
      const R = B.def.rush, A = LO.resolve(u, AB[c.a]), tiles = lane(u, u.x, u.y, c.boss.d, AB[c.a].len);
      const path = new Set(tiles.map(([x, y]) => x + ',' + y));
      CUR = { u, a: c.a, tile: { x: u.x, y: u.y } };
      say(`${u.n} charges!`);
      const sx = u.x, sy = u.y; let end = [sx, sy], stunned = false;
      for (const [x, y] of tiles) {
        const o = at(x, y);
        if (isPillar(x, y)) {
          u.selfStun = true; u.st.stun = R.stun; u.selfStun = false; stunned = true; // the pillar is the one thing that can
          say(`${u.n} crashes into the pillar and is stunned!`); EV({ ev: 'crash', actor: u.n });
          break;
        }
        if (o && o !== u) {
          hurt(u, o, Math.max(1, Math.round(LO.base(u, A))), A, c.a);
          if (u.hp <= 0) break;
          if (o.hp > 0) { // thrown clear of the lane
            const side = nbrs(o.x, o.y).find(([a, b]) => inb(a, b) && !path.has(a + ',' + b) && !ROCKS.includes(a + ',' + b) && !at(a, b) && !noStop(a, b) && Math.abs(TER.cliff(o.x, o.y, a, b)) <= jumpOf(o));
            if (side && !o.pushImmune && !isBlocked(o, 'forcedMove')) { const fx = o.x, fy = o.y; o.x = side[0]; o.y = side[1]; if (window.FX) FX.shove(fx, fy, o.x, o.y, o); trapCheck(o); }
          }
          if (at(x, y)) { if (o.hp > 0) break; }
        }
        if (!at(x, y) && !noStop(x, y)) end = [x, y];
      }
      if (u.hp > 0) {
        u.x = end[0]; u.y = end[1];
        if (window.FX && (u.x !== sx || u.y !== sy)) { FX.shove(sx, sy, u.x, u.y); FX.travel(u, sx, sy, 'run'); }
        if (u.x !== sx || u.y !== sy) trapCheck(u);
      }
      if (stunned && window.FX && FX.spring) FX.spring(u.x, u.y);
      checkEnd();
    }
  };
})();
