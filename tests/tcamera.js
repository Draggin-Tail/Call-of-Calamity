// The battle camera (design/battle_vfx.md, "Camera"): it goes to the caster, then the target, stays until the numbers are read, and only then to the next unit.
// Run: node serve.js &  then  NODE_PATH=$(npm root -g) node tcamera.js   (LOG=1 prints each timeline)
const { chromium } = require('playwright');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 390, height: 780 } }), errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => { let s = 7919; Math.random = () => { s = s * 48271 % 2147483647; return s / 2147483647; }; });
  await p.goto('http://localhost:8766/index.html'); await p.waitForTimeout(2500);
  await p.evaluate(() => {
    window.zz = ms => new Promise(r => setTimeout(r, ms));
    document.getElementById('shell').style.display = 'none'; document.getElementById('setup').style.display = 'none';
    // is a tile on the screen (inside the board's window)?
    window.sees = u => { const w = $('bw'), c = $('cv'), t = HITS.find(h => h.x === u.x && h.y === u.y), x = c.offsetLeft + t.cx - w.scrollLeft, y = c.offsetTop + t.cy - w.scrollTop; return x > 0 && y > 0 && x < w.clientWidth && y < w.clientHeight; };
    window.board = (defs, zoom) => { over = false; start(); over = true; for (const r of HT) r.fill(0); ROCKS.length = 0; for (const k in PROPS) delete PROPS[k]; units.length = 0; CAM.on = false;
      const out = defs.map(([j, t, x, y]) => { const u = mk(j, t, x, y); u.hp = u.max = 999; u.mana = u.manaMax = 999; u.meter = 0; units.push(u); return u; });
      active = out[0]; ZOOM = zoom || 4; FOCUSED = null; busy = false; spent = 0; mode = null; preview = null; FX.setLevel(2); FX.clear(); render(); over = false; return out; };
    // samples the camera until fn is done and `tail` ms have passed
    window.film = async (fn, keys, tail) => { const L = [], t0 = performance.now(); let run = true; const n0 = FX.num; window.numAt = 0; FX.num = function () { if (!window.numAt) window.numAt = performance.now() - t0 + (FX.lag || 0); return n0.apply(this, arguments); };
      const tick = async () => { while (run) { const o = { t: Math.round(performance.now() - t0), z: +CAM.z.toFixed(2) }; for (const k in keys) o[k] = sees(keys[k]); L.push(o); await zz(40); } }; const w = tick();
      await fn(); await zz(tail); run = false; await w; FX.num = n0; return { L, num: Math.round(window.numAt) }; };
  });
  const log = (n, r) => { if (process.env.LOG) console.log(n, 'number at', r.num, r.L.map(o => o.t + ':' + Object.keys(o).filter(k => o[k] === true).join('+') + '/' + o.z).join(' ')); };
  const during = (r, k, a, z) => { const s = r.L.filter(o => o.t >= a && o.t <= z); return s.length > 2 && s.every(o => o[k]); };

  // a charged cast between turns: caster at one end of the map, target at the other, the next unit far from both
  let r = await p.evaluate(async () => {
    const [next, c, t] = board([['squire', 'P', 0, 0], ['wizard', 'P', W - 1, H - 1], ['squire', 'E', 0, H - 1]]);
    window.isAI0 = isAI; next.meter = 0; active = t; startCast(c, 'meteor', null, { x: t.x, y: t.y }); c.cast.meter = c.cast.need; next.meter = 50; c.meter = t.meter = -500; const hp = t.hp;
    let turnAt = 0; const t0 = performance.now(), f = await film(async () => { nextTurn(); while (active !== next || busy) { await zz(20); if (performance.now() - t0 > 14000) break; } turnAt = performance.now() - t0; }, { next, c, tgt: t }, 900);
    return Object.assign(f, { turnAt: Math.round(turnAt), hit: t.hp < hp, end: sees(next), z: CAM.z, tr: $('cv').style.transform });
  });
  log('charged', r); const seq = r.L.find(o => o.c), push = r.L.some(o => o.z > 1.08);
  ok(r.hit && seq && r.L.filter(o => o.t < r.num - 1200 && o.t > seq.t + 50).filter(o => o.c).length > 15, 'a charged cast off screen: the camera goes to the caster first');
  ok(during(r, 'tgt', r.num - 150, r.num + 650), 'the target is on screen as the spell lands and while its numbers show (number at ' + r.num + ' ms)');
  ok(r.turnAt >= r.num + 600, 'the next turn waits for that (' + r.turnAt + ' ms)');
  ok(r.end && r.z === 1 && !r.tr && push, 'then the camera goes to the next unit; it pushed in for the spell and came back out');

  // an instant spell by the player at a far target
  r = await p.evaluate(async () => {
    const [c, t] = board([['wizard', 'P', 0, 0], ['squire', 'E', W - 1, H - 1]]), F = LO.resolve(c, AB.fire), R0 = Math.random; Math.random = () => .5; // in range, off the screen at this zoom; an even roll, so it hits
    const spot = HITS.filter(h => !sees(h) && inRange(c, F, h.x, h.y) && !lofBlock(c, F, c, h.x, h.y))[0]; t.x = spot.x; t.y = spot.y; render();
    const f = await film(async () => { await act(c, 'fire', t); render(); await fxSettle(); render(); camTurn(); }, { c, tgt: t }, 1700); Math.random = R0;
    return Object.assign(f, { hit: t.hp < t.max });
  });
  log('instant', r);
  ok(r.hit && r.L[5].c && !r.L[5].tgt && during(r, 'tgt', r.num - 100, r.num + 600) && r.L[r.L.length - 1].c, 'an instant spell: caster, target until the numbers are read, back to the caster');

  // the player's own Confirm: the camera stays where it is while the unit is in sight, and comes back only when it is not (user, 2027-01-01)
  for (const far of [false, true]) {
    r = await p.evaluate(async far => {
      const [c, t] = board([['wizard', 'P', far ? 0 : W >> 1, far ? 0 : H >> 1], ['squire', 'E', W - 1, H - 1]]), F = LO.resolve(c, AB.fire), R0 = Math.random; Math.random = () => .5; CAM.on = false; camGlide(camAt(c.x, c.y)); await zz(800);
      const d = h => Math.hypot(h.cx - HITS.find(q => q.x === c.x && q.y === c.y).cx, h.cy - HITS.find(q => q.x === c.x && q.y === c.y).cy);
      const spots = HITS.filter(h => (h.x !== c.x || h.y !== c.y) && sees(h) !== far && inRange(c, F, h.x, h.y) && !lofBlock(c, F, c, h.x, h.y)).sort((a, b) => d(a) - d(b)), spot = spots[far ? spots.length - 1 : 0]; t.x = spot.x; t.y = spot.y; render(); await zz(100);
      mode = 'fire'; preview = { x: t.x, y: t.y, unit: t }; render(); await zz(700);
      const w = $('bw'), pos = []; let run = true, at = 0; const n0 = FX.num; FX.num = function () { at = at || performance.now() + (FX.lag || 0); return n0.apply(this, arguments); };
      const tick = (async () => { while (run) { pos.push([performance.now(), w.scrollLeft, w.scrollTop, inOpen(c.x, c.y)]); await zz(30); } })();
      await confirmAct(); await zz(3200); run = false; await tick; FX.num = n0; Math.random = R0;
      const hit = pos.filter(q => q[0] >= at)[0], end = pos[pos.length - 1], mid = camAt(c.x, c.y); return { off: Math.round(Math.hypot(end[1] - mid[0], end[2] - mid[1])), ran: at > 0, inAtHit: hit[3], moved: Math.round(Math.hypot(end[1] - hit[1], end[2] - hit[2])), end: inOpen(c.x, c.y), z: CAM.z, on: CAM.on };
    }, far);
    if (process.env.LOG) console.log(far ? 'far' : 'near', r);
    ok(r.ran && r.end && r.z === 1 && !r.on && (far ? !r.inAtHit && r.moved > 20 : r.inAtHit && r.moved < 3 && r.off > 6), far ? 'after your action the camera comes back to a unit that went out of sight' : 'after your action the camera stays put while the unit is in sight ' + JSON.stringify(r));
  }

  // an AI's shot: the camera is there before it lands
  r = await p.evaluate(async () => {
    const [a, t] = board([['archer', 'E', 0, 0], ['squire', 'P', W - 1, H - 1]]);
    const f = await film(async () => { await camAct(a, a.attackId, t); render(); await camRest(); }, { a, tgt: t }, 100); return Object.assign(f, { hit: t.hp < t.max });
  });
  log('shot', r); ok(!r.num || during(r, 'tgt', r.num - 60, r.num + 500), 'an enemy\'s shot at someone off screen is seen landing (' + r.num + ')');

  // poison kills the unit whose turn starts: seen before the turn passes
  r = await p.evaluate(async () => {
    const [n, v, k] = board([['squire', 'P', 0, 0], ['squire', 'P', W - 1, H - 1], ['squire', 'E', 0, H - 1]]); active = k; FOCUSED = k; v.hp = 3; LO.addDot(v, 'poison', [2, 50], null, null); v.meter = 200; n.meter = 60; k.meter = -500;
    const t0 = performance.now(); let at = 0; const f = await film(async () => { nextTurn(); while (active !== n && performance.now() - t0 < 6000) await zz(20); at = performance.now() - t0; }, { v }, 700); return Object.assign(f, { at, dead: v.hp <= 0, end: sees(n) });
  });
  log('poison', r); ok(r.dead && during(r, 'v', r.num - 40, r.num + 500) && r.at > r.num + 400 && r.end, 'a unit that dies of poison as its turn starts is seen falling, then the next is shown');

  // a walk is followed
  r = await p.evaluate(async () => {
    const [u] = board([['scout', 'P', 0, 0], ['squire', 'E', W - 1, H - 1]]); u.mv = 6; const k = [...reach(u).keys()].map(s => s.split(',').map(Number)).sort((a, b) => b[1] - a[1])[0];
    const f = await film(() => moveTo(u, k[0], k[1]), { u }, 500); return f;
  });
  log('walk', r); ok(r.L.every(o => o.u), 'the camera rides along with a walk');

  // effects off: nothing waits
  r = await p.evaluate(async () => { const [n, c, t] = board([['squire', 'P', 0, 0], ['wizard', 'P', W - 1, H - 1], ['squire', 'E', 0, H - 1]]); FX.setLevel(0); active = t; startCast(c, 'meteor', null, { x: t.x, y: t.y }); c.cast.meter = c.cast.need; n.meter = 50; c.meter = t.meter = -500; nextTurn(); const o = active === n && !busy; FX.setLevel(2); over = true; return o; });
  ok(r, 'effects off: the turn passes at once');
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2)); await b.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
