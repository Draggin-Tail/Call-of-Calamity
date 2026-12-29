/* Units on their way (user, 2026-12-29). The rules put a unit on its new hex at once; this says where to draw it until it gets there, so its ring,
   shadow and health bar travel with it. Visual only: nothing here is read by a rule.
     run    a charge or dash along the ground          leap   an arc through the air         swap   two units pass each other, each on its own side
     shove  pushed, pulled or thrown aside              step   one hex of a walk              blink  gone, then there: no path at all
   TRIP.start(u, x0, y0, kind, wait) -> ms until it lands (wait included); TRIP.at(u) -> null, or { x, y, h, lift, alpha, kind } in world places.
   With reduced motion or effects off nothing starts, and units are drawn where they stand. FX.travel (fx.js) is the way in for skills. */
(function () {
  const trips = new Map(), now = () => performance.now();
  const calm = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const LEN = { run: d => Math.min(420, 130 + 55 * d), leap: d => Math.min(520, 280 + 50 * d), swap: () => 380, shove: d => Math.min(340, 150 + 60 * d), step: () => 135, blink: () => 240 };
  // a run is away at once and eases only a little at the end
  const EASE = { run: k => k * (1.35 - .35 * k), leap: k => k, swap: k => k * k * (3 - 2 * k), shove: k => 1 - Math.pow(1 - k, 2.2), step: k => k, blink: () => 1 };
  const spot = (x, y) => { const [wx, wy] = wpos(x, y); return { x: wx, y: wy, h: hv(x, y) }; };
  function where(T, t) {
    const k = (t - T.t0) / T.ms; if (k >= 1) return null; const to = T.to;
    if (T.kind === 'blink') return k < 0 ? { ...T.from, lift: 0, alpha: 1, kind: 'blink' } : { ...to, lift: 0, alpha: k < .45 ? 0 : (k - .45) / .55, kind: 'blink' };
    const q = k < 0 ? 0 : EASE[T.kind](k), p = { x: T.from.x + (to.x - T.from.x) * q, y: T.from.y + (to.y - T.from.y) * q, h: T.from.h + (to.h - T.from.h) * q, lift: 0, alpha: 1, kind: T.kind, dx: to.x - T.from.x, dy: to.y - T.from.y, on: k >= 0 };
    if (T.kind === 'leap') p.lift = T.arc * 4 * q * (1 - q);
    if (T.kind === 'swap') { const n = Math.hypot(p.dx, p.dy) || 1, s = Math.sin(q * Math.PI) * .5; p.x += -p.dy / n * s; p.y += p.dx / n * s; }
    return p;
  }
  window.TRIP = {
    start(u, x0, y0, kind, wait, speed) {
      if (calm() || (window.FX && FX.level === 0) || (x0 === u.x && y0 === u.y)) return 0;
      const t = now(), was = trips.get(u), mid = was && where(was, t), d = dist({ x: x0, y: y0 }, u), ms = LEN[kind](d) * (speed || 1);
      const from = mid && kind !== 'blink' ? { x: mid.x, y: mid.y, h: mid.h } : spot(x0, y0), t0 = mid && t < was.t0 ? was.t0 : t + (wait || 0); // moved again on the way: on from where it is seen
      trips.set(u, { from, to: spot(u.x, u.y), hex: [x0, y0], kind, t0, ms, arc: Math.min(2.6, 1 + .3 * d) }); if (window.SPR && SPR.kick) SPR.kick();
      return t0 + ms - t;
    },
    at(u) { const T = trips.get(u); if (!T) return null; const p = where(T, now()); if (!p) trips.delete(u); return p; },
    hex(u) { const T = trips.get(u); return T ? T.hex : null; }, // the hex it set out from
    busy() { const t = now(); for (const [u, T] of trips) if (t >= T.t0 + T.ms) trips.delete(u); return trips.size > 0; },
    clear() { trips.clear(); }
  };
})();
