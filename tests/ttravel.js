// Units on their way (game/travel.js): the rules move a unit at once, the board shows it getting there, and a charge's blow waits for it.
// Browser test: node serve.js &, then NODE_PATH=$(npm root -g) node ttravel.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 420, height: 860 } }), errs = [], o = [], ok = (n, v) => o.push((v ? 'PASS ' : 'FAIL ') + n);
  p.on('pageerror', e => errs.push(e.message)); await p.goto('http://localhost:8766/index.html'); await p.waitForTimeout(2500);
  const r = await p.evaluate(() => {
    const out = {}, real = performance.now.bind(performance); let t = real(); performance.now = () => t;
    const set = (cls, x, y) => { start(); over = false; for (const q of HT) q.fill(0); ROCKS.length = 0; for (const k in PROPS) delete PROPS[k]; units.length = 0; traps.length = 0; FX.setLevel(2); FX.clear(); TRIP.clear(); t += 5000;
      const u = mk(cls, 'P', x, y), e = mk('squire', 'E', 4, 5); units.push(u, e); units.forEach(v => { v.hp = v.max = 300; v.mana = 99; }); active = u; busy = true; spent = 0; render(); return { u, e }; };
    const span = u => { let n = 0; while (TRIP.at(u) && n < 2000) { t += 10; n += 10; } return n; };
    { const { u } = set('zen_archer', 1, 5), a = wpos(1, 5); leapTo(u, 4, 7); const at0 = TRIP.at(u); out.leap = [u.x, u.y].join() === '4,7' && Math.hypot(at0.x - a[0], at0.y - a[1]) < .01; t += 200; const mid = TRIP.at(u); render(); out.arc = mid.lift > .5; out.leapMs = 200 + span(u); }
    { const { u, e } = set('blood_knight', 1, 5); act(u, 'reaving_charge', e); const ms = span(u); out.charge = [u.x, u.y].join() === '3,5' && ms > 150 && FX.lag >= ms - 20 && FX.lag < ms + 120; out.chargeMs = [ms, Math.round(FX.lag)]; }
    { const { u, e } = set('squire', 1, 5); u.x = 6; swapPlaces(u, e); t += 190; const a = TRIP.at(u), c = TRIP.at(e); out.swap = u.x === 4 && e.x === 6 && Math.abs(a.y - c.y) > .5; }
    { const { u, e } = set('monk', 3, 5); FX.lag = 200; forcedMove(e, u, 2, 'push', { src: u }); const w = wpos(4, 5); t += 100; const wait = TRIP.at(e); out.shove = e.x === 6 && Math.abs(wait.x - w[0]) < .01; t += 200; out.shove = out.shove && TRIP.at(e).x > w[0]; FX.lag = 0; }
    { const { u } = set('apprentice', 1, 5); u.x = 4; FX.blink(1, 5, 4, 5, u); t += 20; const a = TRIP.at(u); t += 200; const c = TRIP.at(u); out.blink = a.alpha === 0 && c.alpha > .5 && Math.abs(c.x - wpos(4, 5)[0]) < .01; }
    { const { u } = set('squire', 1, 5); FX.setLevel(0); leapTo(u, 4, 7); out.off = !TRIP.at(u) && u.x === 4; FX.setLevel(2); }
    performance.now = real; return out;
  });
  ok(`a leap: on its new hex at once, seen leaving the old one, through the air (${r.leapMs} ms)`, r.leap && r.arc && r.leapMs <= 540);
  ok(`a charge runs, and its blow lands as it arrives (${r.chargeMs})`, r.charge); ok('two who swap pass each on their own side', r.swap);
  ok('a shoved unit waits for the blow, then slides', r.shove); ok('a blink has no path between', r.blink); ok('effects off: nothing travels', r.off); ok('no page errors ' + errs.join(' | '), !errs.length);
  console.log(o.join('\n')); await b.close(); process.exit(o.some(x => x.startsWith('FAIL')) ? 1 : 0);
})();
