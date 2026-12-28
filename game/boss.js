/* Boss fights (design/boss_fights.md, phase 1): warned attacks, phases, and the boss's own turn.
   A fight opts in with BATTLE.extras.boss = { id }, naming an entry of GAME_DATA.bosses; the boss is the fight's leader.
   Without it every hook below does nothing. The battle engine lives in index.html; this file uses its globals. */
(function () {
  const defs = () => window.GAME_DATA.bosses;
  const toCube = (x, y) => { const q = x - (y - (y & 1)) / 2; return [q, y]; };
  const fromCube = (q, r) => [q + (r - (r & 1)) / 2, r];
  const DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
  let B = null; // { u, def, phase }

  const isPillar = o => !!o && o.obj === 'pillar';
  // The hexes a rush from (x,y) in direction d crosses: straight until the map, rock or a ledge it cannot climb stops it.
  // A pillar is the last hex of the lane.
  function lane(u, x, y, d, len) {
    const out = []; let [q, r] = toCube(x, y), px = x, py = y;
    for (let i = 0; i < len; i++) {
      q += DIRS[d][0]; r += DIRS[d][1];
      const [nx, ny] = fromCube(q, r);
      if (!inb(nx, ny) || ROCKS.includes(nx + ',' + ny) || Math.abs(TER.cliff(px, py, nx, ny)) > jumpOf(u)) break;
      out.push([nx, ny]); px = nx; py = ny;
      if (isPillar(at(nx, ny))) break;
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
    u.cast = { a: R.ability, t: null, tile: null, meter: 0, need: Math.max(R.need, Math.floor(wait * sp(u)) + 1), meta: null, conf: false, boss: what };
    u.rushWait = B.def.phases[B.phase].rushEvery - 1;
    u.hasMovedThisTurn = true; // it stands while the attack builds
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
  function fan(u, f, len) {
    const at2 = (x, y) => [x + .5 * (y & 1), y * .866], o = at2(u.x, u.y), t = at2(f.x, f.y), aim = Math.atan2(t[1] - o[1], t[0] - o[0]);
    return ring(u, [1, len]).filter(([x, y]) => { const p = at2(x, y); let d = Math.abs(Math.atan2(p[1] - o[1], p[0] - o[0]) - aim); if (d > Math.PI) d = 2 * Math.PI - d; return d <= .62; });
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
  function form(i) {
    const u = B.u, F = B.def.phases[i], t = mk(Object.assign({}, toBuild(F.class), { level: u.lvl, name: F.name, race: F.race, sex: F.sex }), 'E', u.x, u.y);
    for (const k of ['job', 'pa', 'ma', 'armor', 'res', 'jump', 'g', 'crit', 'wpn', 'immune', 'elemRes']) u[k] = t[k];
    u.build = Object.assign({}, t.build, { name: F.name }); u.n = F.name; u.whatIs = F.is; u.sex = F.sex; u.skin = F.skin || null;
    u.max = u.hp = Math.round(t.max * F.hp * B.sc.hp);
    u.pa *= F.power * B.sc.power; u.ma *= F.power * B.sc.power; u.mv = F.mv; u.spd = Math.round(B.foeSpd * F.pace * 0.92);
    u.ab = F.skills.slice(); u.cd = {}; u.cast = null; u.rushWait = F.first === undefined ? 1 : F.first; B.step = 0;
    if (F.size) {
      u.size = F.size; u.pushImmune = true;
      const p = near(u.x, u.y, (a, b) => bodyCells(u, a, b).every(([c, d]) => inb(c, d) && !VOID.has(c + ',' + d) && open(c, d) && !noStop(c, d))); if (p) { u.x = p[0]; u.y = p[1]; }
      for (const o of alive()) if (o !== u && !o.obj && covers(u, o.x, o.y)) { const q = free(o.x, o.y); if (q) { o.x = q[0]; o.y = q[1]; } } // whoever stood there is thrown clear
    }
  }
  // Someone who comes to stand with the boss: { kind, name, sex, at, hp, power, healed }.
  function follower(a) {
    const s = mk(Object.assign({}, toBuild(a.kind), { level: B.u.lvl, name: a.name, race: a.race, sex: a.sex }), 'E', ...(free(...a.at) || a.at));
    s.max = s.hp = Math.max(1, Math.round(s.max * a.hp)); s.pa *= a.power; s.ma *= a.power; s.healed = !!a.healed; s.sex = a.sex; s.meter = 0; units.push(s);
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
  // The hold: he stays a door while his own beaten follower lives and is shielded. Enough turns of that (spare.turns) and the healed are let go.
  function hold() {
    const m = B.spared; if (!m || B.loose) return;
    if (m.hp <= 0) { if (!B.lost) { B.lost = true; said(B.def.lines.lost); } return; }
    if (!alive().some(f => isPartyU(f) && dist(f, m) <= 1)) return;
    B.slip = (B.slip || 0) + 1;
    if (B.slip < B.def.spare.turns) { const l = B.def.lines.slip[B.slip - 1]; if (l) said(l); return; }
    B.loose = true; said(B.def.lines.loose);
    const u = B.u, S = B.def.spare; u.pa *= S.power; u.ma *= S.power; u.cast = null; u.rushWait = 1;
    for (const s of units.filter(q => q.healed)) { if (s.hp > 0) { s.hp = 0; s.dead = true; s.cast = null; LO.corpseAdd(corpses, s, ROUND()); if (window.FX) FX.death(s); } }
  }
  function formTurn(u) {
    const F = B.def.phases[B.phase];
    if (u.cast) u.hasMovedThisTurn = true;
    if (u !== B.u) return;
    if (!B.loose) for (const s of fallen()) { s.down = (s.down || 0) + 1; if (s.down >= B.def.rise.turns) { rise(s, B.def.rise.hp); say(`${s.n} gets up again`); } }
    if (F.size) hold();
    if (u.cast || !F.plan || u.st.confused > 0 || u.st.charm > 0) return;
    if (u.rushWait > 0) { u.rushWait--; return; }
    if (isBlocked(u, 'ability') || apNow() - spent < 2) return;
    const foes = prey(u); if (!foes.length) return;
    let what = F.plan[(B.step || 0) % F.plan.length];
    if (what === 'mercy' && !foes.some(f => dist(u, f) <= 3)) what = 'hurt'; // no one near enough for the blades
    B.step = (B.step || 0) + 1;
    const R = B.def[what], by = foes.slice().sort((a, b) => (what === 'hurt' ? -1 : 1) * (dist(u, a) - dist(u, b))).slice(0, F.marks || 2), tiles = new Map();
    if (what === 'mercy') ring(u, [1, 2]).forEach(t => tiles.set(t.join(), t)); else by.forEach(f => disc(f, 1).forEach(t => { if (!covers(u, ...t)) tiles.set(t.join(), t); }));
    spent += AB[R.ability].c;
    paint(u, R, { tiles: [...tiles.values()], kind: what, pose: R.pose }, R.warn);
  }
  // A marked patch of the saint's: the flood, the blades, the pull.
  function formLand(u, c) {
    const A = LO.resolve(u, AB[c.a]), k = c.boss.kind, on = new Set(c.boss.tiles.map(t => t.join())), R = B.def[k], sp = R.pose === 'special1' ? 1 : R.pose ? 2 : 0;
    CUR = { u, a: c.a, tile: { x: u.x, y: u.y } }; say(R.lands);
    if (window.SPR) sp ? SPR.special(u, sp) : SPR.attack(u, null, { x: c.boss.tiles[0][0], y: c.boss.tiles[0][1] });
    const lag = window.FX ? FX.lag : 0; if (window.FX) FX.lag = sp ? 390 : 210;
    let took = 0;
    for (const o of alive().filter(q => q !== u && !q.obj && onTiles(q, on))) {
      if (u.hp <= 0) break;
      if (k === 'pour' && window.FX) FX.summon(o.x, o.y);
      if (o.team === u.team) { if (k === 'pour') { const g = Math.min(o.max - o.hp, Math.round(o.max * 0.3)); if (g > 0) { o.hp += g; if (window.FX) FX.num(o, g, { heal: 1 }); } } continue; }
      const h0 = o.hp; hurt(u, o, Math.max(1, Math.round(LO.base(u, A))), A, c.a); took += h0 - Math.max(0, o.hp);
      if (k === 'hurt' && o.hp > 0) forcedMove(o, u, 2, 'pull', { src: u });
    }
    if (k === 'hurt' && !B.loose && took > 0 && u.hp > 0) { const g = Math.min(u.max - u.hp, Math.round(took * 0.5)); if (g > 0) { u.hp += g; if (window.FX) FX.num(u, g, { heal: 1 }); say(`${u.n} keeps what it took (+${g})`); } }
    if (window.FX) FX.lag = lag;
    checkEnd();
  }
  // The party catches its breath while the scene plays; whoever fell gets up.
  function breath() {
    const S = B.def.breath;
    for (const f of units.filter(isPartyU)) {
      if (f.hp <= 0) { const at0 = [f.x, f.y]; const c = corpses.findIndex(q => q.who === f); if (c >= 0) corpses.splice(c, 1); const p = at(...at0) ? free(...at0) : at0; if (!p) continue; f.x = p[0]; f.y = p[1]; f.hp = Math.round(f.max * S.fallen); f.dead = false; f.meter = 0; for (const k of Object.keys(f.st)) f.st[k] = CR.statuses[k] && CR.statuses[k].tick ? null : 0; if (window.SPR && SPR.revive) SPR.revive(f); }
      else f.hp = Math.min(f.max, f.hp + Math.round(f.max * S.hp));
      f.mana = Math.min(f.manaMax, f.mana + Math.round(f.manaMax * S.mana));
    }
  }
  function onAct(what) {
    if (what !== 'change') return;
    const i = ++B.phase, F = B.def.phases[i], old = { x: B.u.x, y: B.u.y };
    form(i); BOSS.setFloor();
    for (const s of fallen()) rise(s, 1);
    for (const a of F.arrive || []) follower(a);
    if (F.leaves) { // the man it came through lies where it left him
      const L = F.leaves, p = free(B.u.x - 2, B.u.y + 2) || free(old.x, old.y), s = mk(Object.assign({}, toBuild(L.class), { level: B.u.lvl, name: L.name, race: L.race, sex: L.sex }), 'P', p[0], p[1]);
      s.guest = L.id; s.gmode = 'stay'; s.spared = true; s.prone = true; s.mv = 0; s.sex = L.sex; s.max = Math.round(s.max * L.hp); s.hp = Math.round(s.max * L.left); s.meter = 0; units.push(s); B.spared = s;
    }
    if (window.FX && FX.summon) for (const [x, y] of bodyCells(B.u)) FX.summon(x, y);
    EV({ ev: 'phase', tgt: B.u.n, n: i + 1, arrived: (F.arrive || []).length });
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
    lane, state: () => B, poisoned, purge, purges, rotTurn, ground, spring,
    reset() { B = null; },
    // The Battle.start spec of a boss fight (without onEnd). The boss comes at the party's average level; phase 1 has a test party.
    fight(id, party, how) {
      const def = defs()[id], D = window.GAME_DATA;
      const builds = party || def.testParty.map(([primary, name]) => Object.assign({}, toBuild(primary), { name, level: def.partyLv || def.testLevel,
        gear: D.gearTiers.tierGear(window.GAME_LOADOUT.defaultGear(primary), def.testGear) }));
      const level = def.fixedLv || Math.round(builds.reduce((n, b) => n + (b.level || 1), 0) / builds.length); // a Calamity has its own level
      return { map: def.map, playerBuilds: builds, enemyBuilds: [Object.assign({}, toBuild(def.class), { name: def.name, level })],
        objective: { type: 'leader', leader: 0 }, extras: BOSS.extras(id, how) };
    },
    extras(id, how) { return { boss: Object.assign({ id }, how), objects: (defs()[id].pillars || []).map((at, i) => ({ id: 'pillar' + i, name: 'Stair Pillar', kind: 'pillar', at, hp: defs()[id].pillarHp })) }; },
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
      B = { u, def, phase: 0, sc, foeSpd: foes.reduce((n, f) => n + f.spd, 0) / Math.max(1, foes.length) };
      if (def.forms) { u.bossDef = def; steady(u); form(0); u.sex = def.phases[0].sex; def.company.filter(a => !(spec.without || []).includes(a.id)).forEach(follower); return BOSS.setFloor(); }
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
    hit(u, t, d) { return (u.bossDef || u.bossAdd) && u.team !== t.team && !t.obj ? Math.min(d, Math.max(1, Math.floor(t.max * BOSS.MAXHIT))) : d; },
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
      if (window.SPR && SPR.slam) SPR.slam(b);
      if (window.FX) FX.summon(u.x, u.y);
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
    // Between two turns: the form has fallen, so its scene plays and the next one rises. True while it does; the turns go on when it ends.
    interlude() {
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
        if (isPillar(o)) {
          o.hp = 0; onDeath(o, u, c.a);
          u.selfStun = true; u.st.stun = R.stun; u.selfStun = false; stunned = true; // the pillar is the one thing that can
          say(`${u.n} crashes into the pillar and is stunned!`); EV({ ev: 'crash', actor: u.n });
          break;
        }
        if (o && o !== u) {
          hurt(u, o, Math.max(1, Math.round(LO.base(u, A))), A, c.a);
          if (u.hp <= 0) break;
          if (o.hp > 0) { // thrown clear of the lane
            const side = nbrs(o.x, o.y).find(([a, b]) => inb(a, b) && !path.has(a + ',' + b) && !ROCKS.includes(a + ',' + b) && !at(a, b) && !noStop(a, b) && Math.abs(TER.cliff(o.x, o.y, a, b)) <= jumpOf(o));
            if (side && !o.pushImmune && !isBlocked(o, 'forcedMove')) { const fx = o.x, fy = o.y; o.x = side[0]; o.y = side[1]; if (window.FX) FX.shove(fx, fy, o.x, o.y); trapCheck(o); }
          }
          if (at(x, y)) { if (o.hp > 0) break; }
        }
        if (!at(x, y) && !noStop(x, y)) end = [x, y];
      }
      if (u.hp > 0) {
        u.x = end[0]; u.y = end[1];
        if (window.FX && (u.x !== sx || u.y !== sy)) FX.shove(sx, sy, u.x, u.y);
        if (u.x !== sx || u.y !== sy) trapCheck(u);
      }
      if (stunned && window.FX && FX.spring) FX.spring(u.x, u.y);
      checkEnd();
    }
  };
})();
