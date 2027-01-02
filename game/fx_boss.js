/* The set pieces of the relic bosses (boss.js, data/relic_fights.js): what their attacks look like, and the moments the fight turns on.
   Visual only; never changes a rule. Built from the sheets of fx_index.js and the drawing helpers of fx.js (FX.kit()).
   Their moves carry `show: true` in abilities.js, so each is staged like a spell: camera, dark, name, spoken line (fx_incant.js).
   FXB.gather(u, kind)        a marked attack begins: power is drawn in to him
   FXB.land(kind, u, tiles)   it lands; returns the real ms until the blow is seen to fall (0: nothing played)
   FXB.change(u, form)        he becomes his next form; FXB.rise(s) one of the healed gets up; FXB.release(man, healed) the hold breaks; FXB.fall(u) the end */
(function () {
  // each move's own sheets, by role (FXS.pick reads FX_MAP.byAbility)
  const ART = {
    boss_water: { circle: 'arcane/magic-circle:spirit', cast: 'water/water-cast', heal: 'derived/chain_heal' },
    boss_touch: { circle: 'arcane/magic-circle:spirit', cast: 'water/water-cast', hit: 'impacts/crit-hit:spirit', drainFly: 'derived/drain_wisp' },
    boss_pour: { circle: 'arcane/magic-circle:spirit', cast: 'water/water-geyser' },
    boss_reap: { circle: 'arcane/magic-circle:ember', cast: 'derived/pact_blood', hit: 'melee/scythe-reap' },
    boss_pity: { circle: 'arcane/magic-circle:ember', cast: 'derived/pact_blood', hit: 'derived/pact_blood', drainFly: 'derived/drain_wisp' },
    boss_mercy: { circle: 'arcane/magic-circle:ember', cast: 'derived/pact_blood' },
    boss_hurt: { circle: 'arcane/magic-circle:ember', cast: 'derived/pact_blood' },
    boss_still: { circle: 'arcane/magic-circle:spirit', cast: 'water/water-cast' }, boss_wave: { circle: 'arcane/magic-circle:spirit', cast: 'water/water-geyser' },
    boss_drops: { circle: 'arcane/magic-circle:spirit', cast: 'water/water-cast' }, boss_spill: { circle: 'arcane/magic-circle:spirit', cast: 'water/water-cast' },
    boss_knife: { circle: 'arcane/magic-circle:ember', cast: 'derived/pact_blood' }, boss_spikes: { circle: 'arcane/magic-circle:ember', cast: 'derived/pact_blood' },
    boss_thin_knife: { circle: 'arcane/magic-circle:ember', hit: 'derived/void_slash' }, boss_word: { circle: 'arcane/magic-circle:spirit', hit: 'derived/void_slash' }, boss_long_arm: { circle: 'arcane/magic-circle:ember', hit: 'derived/void_slash' },
    boss_cold_knives: { circle: 'arcane/magic-circle:spirit' }, boss_long_shadow: { circle: 'arcane/magic-circle:spirit' }, boss_cry: { circle: 'arcane/magic-circle:spirit' }, boss_lie_down: { circle: 'arcane/magic-circle:spirit' }, boss_evening: { circle: 'arcane/magic-circle:ember' },
    boss_iron_blow: { circle: 'arcane/magic-circle:ember', hit: 'impacts/ground-slam' }, boss_bark: { circle: 'arcane/magic-circle:ember', hit: 'impacts/crit-hit:spirit' }, boss_hew: { circle: 'arcane/magic-circle:ember' }, boss_order: { circle: 'arcane/magic-circle:ember' },
    boss_flail_blow: { circle: 'arcane/magic-circle:ember', hit: 'impacts/ground-slam' }, boss_gnaw: { circle: 'arcane/magic-circle:ember', hit: 'impacts/blood-splat' }, boss_flail: { circle: 'arcane/magic-circle:ember' }, boss_sweep: { circle: 'arcane/magic-circle:ember' },
    boss_grab: { circle: 'arcane/magic-circle:ember' }, boss_blight: { circle: 'arcane/magic-circle:ember' }, boss_roots: { circle: 'arcane/magic-circle:ember' }, boss_gulp: { circle: 'arcane/magic-circle:ember' },
    boss_rime: { circle: 'arcane/magic-circle:spirit' }, boss_bar: { circle: 'arcane/magic-circle:spirit' }, boss_chain: { circle: 'arcane/magic-circle:ember' }, boss_big_arm: { circle: 'arcane/magic-circle:ember' }, boss_cold_roar: { circle: 'arcane/magic-circle:spirit' },
    boss_fold: { hit: 'derived/void_slash' }
  };
  if (window.FX_MAP) window.FX_MAP.byAbility = Object.assign({}, window.FX_MAP.byAbility, ART);
  const K = () => window.FX && FX.kit && FX.kit();
  const TAU = Math.PI * 2, ease = p => 1 - Math.pow(1 - p, 3);
  const cells = u => typeof bodyCells === 'function' && u.size ? bodyCells(u) : [[u.x, u.y]];
  // the middle of a body that fills several hexes, on screen: [x, y, R]
  function heart(k, u) { const c = cells(u).map(([x, y]) => k.pt(x, y, 0)), n = c.length, R = c[0][2]; return [c.reduce((a, p) => a + p[0], 0) / n, c.reduce((a, p) => a + p[1], 0) / n - R * (u.size ? 1.5 : 0.7), R]; }
  const foot = (k, u) => { const c = cells(u).map(([x, y]) => k.pt(x, y, 0)), n = c.length; return [c.reduce((a, p) => a + p[0], 0) / n, c.reduce((a, p) => a + p[1], 0) / n, c[0][2]]; };

  // motes or drops streaming in to him
  function stream(k, u, o) {
    const seeds = Array.from({ length: o.n }, () => [k.rnd() * TAU, 2.2 + k.rnd() * 2.6, k.rnd(), k.rnd()]);
    k.addT(o.at || 0, o.dur, (g, p) => {
      const [x, y, R] = heart(k, u);
      for (const [a, d, off, s] of seeds) {
        const q = p * 1.7 - off * .7; if (q <= 0 || q >= 1) continue;
        const e = q * q, tw = a + q * o.turn, r = R * d * (1 - e), px = x + Math.cos(tw) * r, py = y + Math.sin(tw) * r * .6 + R * .5 * (1 - q);
        g.globalAlpha = Math.min(1, q * 4) * .95; g.strokeStyle = o.col; g.lineWidth = R * (.05 + .05 * s); g.lineCap = 'round';
        g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(tw + .5) * R * .34 * (1 - q * .5), py + Math.sin(tw + .5) * R * .2); g.stroke();
        g.fillStyle = o.core; g.beginPath(); g.arc(px, py, R * (.035 + .04 * s), 0, 7); g.fill();
      }
      g.globalAlpha = 1; k.glow(g, x, y, R * (.5 + p * .9), o.col, .4 * p * (p > .9 ? (1 - p) * 10 : 1));
    });
  }
  // a wave running out over the ground
  function wave(k, u, o) { k.addT(o.at || 0, o.dur, (g, p) => { const [x, y, R] = foot(k, u), e = ease(p); k.ringW(g, x, y, R * o.reach * e, R * .3 * (1 - p) + 1, o.col, .9 * (1 - p)); k.ringW(g, x, y, R * o.reach * .82 * e, R * .1 * (1 - p) + 1, o.core || '#fff', .7 * (1 - p)); }); }
  // a hex lights up and fades
  function ground(k, x, y, at, dur, col, a) { k.addT(at, dur, (g, p) => { const [px, py, R] = k.pt(x, y, 0); g.globalAlpha = a * Math.sin(Math.PI * Math.min(1, p * 1.1 + .05)); const gr = g.createRadialGradient(px, py, 0, px, py, R * 1.05); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(px, py, R * 1.05, R * .62, 0, 0, 7); g.fill(); }); }
  // drops thrown up out of a hex
  function splash(k, x, y, at, col, n, high) {
    const s = Array.from({ length: n }, () => [(k.rnd() - .5) * 1.9, .7 + k.rnd() * .8, k.rnd()]);
    k.addT(at, 620, (g, p) => { const [px, py, R] = k.pt(x, y, 0); g.fillStyle = col; for (const [vx, vy, z] of s) { const h = (vy * 4 * p - 4.2 * p * p) * high; g.globalAlpha = 1 - p * p; g.beginPath(); g.ellipse(px + vx * R * p, py - h * R, R * (.05 + .05 * z), R * (.08 + .07 * z), 0, 0, 7); g.fill(); } });
  }
  // one long cut of bone round him: a crescent sweeping from angle a0 to a1, a pale edge and a red wake
  function crescent(k, u, o) {
    k.addT(o.at, o.dur, (g, p) => {
      const [x, y, R] = foot(k, u), e = ease(Math.min(1, p * 1.25)), head = o.a0 + (o.a1 - o.a0) * e, tail = o.a0 + (o.a1 - o.a0) * Math.max(0, e - .5) , r = R * o.r, n = 26, fade = p > .7 ? (1 - p) / .3 : 1;
      const edge = (rr, a) => [x + Math.cos(a) * rr, y - R * .55 + Math.sin(a) * rr * .56];
      const shape = (thick, col, al) => { g.globalAlpha = al * fade; g.fillStyle = col; g.beginPath(); for (let i = 0; i <= n; i++) { const a = tail + (head - tail) * i / n, q = edge(r, a); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); } for (let i = n; i >= 0; i--) { const f = i / n, a = tail + (head - tail) * f, q = edge(r - R * thick * Math.sin(Math.PI * Math.pow(f, 1.6)), a); g.lineTo(q[0], q[1]); } g.closePath(); g.fill(); };
      shape(1.5, '#8c1220', .55); shape(1.0, '#d9483c', .6); shape(.6, '#f4ead2', .95); shape(.24, '#ffffff', 1);
    });
  }
  // a column of light or blood standing up out of him: it opens, holds and thins away
  function pillar(k, u, o) {
    k.addT(o.at, o.dur, (g, p) => {
      const [x, y, R] = foot(k, u), w = R * o.w * (p < .18 ? ease(p / .18) : 1 - Math.pow((p - .18) / .82, 1.6)), h = R * o.high * ease(Math.min(1, p * 5)); if (w <= 0) return;
      for (const [f, c, a] of [[1, o.col, .5], [.62, o.col, .8], [.26, o.core, .95]]) { const gr = g.createLinearGradient(0, y, 0, y - h); gr.addColorStop(0, c); gr.addColorStop(.7, c); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = a; g.fillStyle = gr; g.beginPath(); g.moveTo(x - w * f, y); g.lineTo(x - w * f * .8, y - h); g.lineTo(x + w * f * .8, y - h); g.lineTo(x + w * f, y); g.ellipse(x, y, w * f, w * f * .5, 0, 0, Math.PI); g.fill(); }
      g.globalAlpha = 1;
    });
  }
  // shafts of light turning slowly out of her
  function rays(k, u, o) {
    const s = Array.from({ length: o.n }, (_, i) => [i / o.n * TAU + k.rnd() * .2, .6 + k.rnd() * .6, .05 + k.rnd() * .08]);
    k.addT(o.at, o.dur, (g, p) => { const [x, y, R] = heart(k, u), e = ease(Math.min(1, p * 2.2)), a = p > .5 ? (1 - p) * 2 : 1;
      for (const [an, l, w] of s) { const t = an + p * .5, r = R * o.reach * l * e, q = (d, rr) => [x + Math.cos(t + d) * rr, y + Math.sin(t + d) * rr * .8], gr = g.createRadialGradient(x, y, 0, x, y, r || 1); gr.addColorStop(0, '#fffdf0'); gr.addColorStop(.3, o.col); gr.addColorStop(1, 'rgba(255,220,140,0)'); g.globalAlpha = .6 * a; g.fillStyle = gr; g.beginPath(); g.moveTo(x, y); g.lineTo(...q(-w, r)); g.lineTo(...q(w, r)); g.fill(); }
      g.globalAlpha = 1; k.glow(g, x, y, R * 2.4 * e, '#fff0b8', .8 * a); });
  }
  // a bar of light from a pillar's lamp to the far end of its lane
  function beam(k, a, b, at) {
    k.addT(at, 1050, (g, p) => { const A = k.pt(a[0], a[1], 0), B0 = k.pt(b[0], b[1], 0), R = A[2], e = ease(Math.min(1, p * 4)), x0 = A[0], y0 = A[1] - R * 2.9, x1 = x0 + (B0[0] - x0) * e, y1 = y0 + (B0[1] - R * .3 - y0) * e, f = p > .55 ? (1 - p) / .45 : 1;
      g.lineCap = 'round'; for (const [w, c, al] of [[1.15, '#ffb43a', .35], [.7, '#ffd873', .7], [.32, '#fffdf0', 1]]) { g.globalAlpha = al * f; g.strokeStyle = c; g.lineWidth = R * w * (.35 + .65 * f) * (1 + Math.sin(p * 50) * .06); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
      g.globalAlpha = 1; k.glow(g, x0, y0, R * 1.4, '#ffe9a8', .9 * f); k.glow(g, x1, y1, R * 1.5, '#ffd873', .8 * f); });
  }
  // a thread of light from someone to her
  function thread(k, u, x, y, at, dur, bend, thin) {
    k.addT(at, dur, (g, p) => { const [hx, hy, R] = heart(k, u), a = k.pt(x, y, R * .6), mx = (a[0] + hx) / 2 + (hy - a[1]) * .25 * bend, my = (a[1] + hy) / 2 - (hx - a[0]) * .25 * bend - R * .7, P = q => [(1 - q) * (1 - q) * a[0] + 2 * q * (1 - q) * mx + q * q * hx, (1 - q) * (1 - q) * a[1] + 2 * q * (1 - q) * my + q * q * hy], head = Math.min(1, p * 2.2), tail = Math.max(0, p * 2 - 1);
      g.lineCap = 'round'; for (const [w, c, al] of [[thin ? .12 : .26, '#ff9d3a', .4], [thin ? .06 : .13, '#ffd873', .9], [thin ? .02 : .05, '#fffdf0', 1]]) { g.globalAlpha = al; g.strokeStyle = c; g.lineWidth = R * w; g.beginPath(); for (let j = 0; j <= 16; j++) { const q = P(tail + (head - tail) * j / 16); j ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); } g.stroke(); } g.globalAlpha = 1; });
  }
  const struck = (k, u, tiles) => { const s = new Map(); for (const [x, y] of tiles) { const v = k.unitOn && k.unitOn(x, y); if (v && v !== u && v.hp > 0) s.set(v, [x, y]); } return [...s.keys()]; };

  const FXB = window.FXB = {
    gather(u, kind) {
      const k = K(); if (!k) return;
      if (kind === 'pour' || kind === 'wave' || kind === 'still') { stream(k, u, { n: 34, dur: 1500, turn: 2.2, col: '#58b8e0', core: '#e4fbff' }); splash(k, u.x, u.y, 300, '#9fe2f5', 9, .5); splash(k, u.x, u.y, 900, '#9fe2f5', 12, .7); k.sheetAt('water/water-cast', u.x, u.y, { at: k.T(700) }); }
      else if (kind === 'mercy') { stream(k, u, { n: 26, dur: 1500, turn: 1.1, col: '#e8dcc0', core: '#ffffff' }); wave(k, u, { at: 0, dur: 900, reach: 2.6, col: '#c9b98f' }); k.addT(500, 1000, (g, p) => { const [x, y, R] = heart(k, u); g.globalAlpha = Math.sin(p * Math.PI); g.strokeStyle = '#fff6dd'; g.lineWidth = R * .06; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x - s * R * .9, y - R * (.3 + p * .5)); g.lineTo(x + s * R * .9, y - R * (1.7 + p * .3)); g.stroke(); } }); }
      else if (kind === 'beams' || kind === 'dawn' || kind === 'weep' || kind === 'halo' || kind === 'flare') { stream(k, u, { n: 34, dur: 1500, turn: kind === 'weep' ? -1.8 : 1.8, col: '#ffbf4d', core: '#fffdf0' }); k.sheetAt('holy/holy-cast', u.x, u.y, { at: k.T(500), big: u.size ? 1.7 : 1 }); if (kind === 'beams') for (const s of units.filter(q => q.obj === 'lamp' && q.hp > 0)) k.sheetAt('holy/divine-beam', s.x, s.y, { at: k.T(700), big: .9 }); }
      else if (kind === 'hurt') { stream(k, u, { n: 40, dur: 1700, turn: -2.8, col: '#a01428', core: '#ff9a86' }); k.sheetAt('derived/pact_blood', u.x, u.y, { at: k.T(500), big: 1.4 }); }
      else return;
      k.settle(900);
    },

    land(kind, u, tiles, more) {
      const k = K(); if (!k || !tiles.length) return 0;
      const hit = struck(k, u, tiles), far = t => k.dist(u, { x: t[0], y: t[1] });
      if (kind === 'pour') { // the flood: it falls from the bowl, runs out hex by hex, and stands up out of the ground
        const by = tiles.slice().sort((a, b) => far(a) - far(b)), step = Math.min(70, 620 / by.length);
        wave(k, u, { at: 0, dur: 1100, reach: 7, col: '#3c9ccc', core: '#d8f8ff' }); k.flash(120, '#7fd4f2', .28); splash(k, u.x, u.y, 0, '#bff0ff', 18, 1.1);
        by.forEach(([x, y], i) => { const at = 180 + i * step; ground(k, x, y, at, 1300, 'rgba(70,180,225,.95)', .85); splash(k, x, y, at + 150, i % 3 ? '#8fdcf4' : '#e6fbff', 8, 1); const on = k.unitOn(x, y); if (on || i % 4 === 1) k.sheetAt('water/water-geyser', x, y, { at: k.T(at + 300), big: on ? .95 : .7 }); });
        hit.forEach((v, i) => k.sheetAt(v.team === u.team ? 'derived/heal_plus' : 'impacts/crit-hit:spirit', v.x, v.y, { at: k.T(720 + i * 60) }));
        k.quake(430, 620, 6); k.settle(1700); return k.T(640);
      }
      if (kind === 'mercy') { // both blades: two great cuts crossing, everything round him opened at once
        const at = 340; k.flash(at - 30, '#fff4dc', .5); k.flash(at + 190, '#a3121f', .4);
        crescent(k, u, { at: at - 120, dur: 760, r: 3.9, a0: -Math.PI * .95, a1: Math.PI * .75 }); crescent(k, u, { at: at + 60, dur: 800, r: 3.4, a0: Math.PI * 1.95, a1: Math.PI * .2 });
        wave(k, u, { at, dur: 700, reach: 4.6, col: '#d8c79c' }); wave(k, u, { at: at + 170, dur: 760, reach: 5.4, col: '#a3121f', core: '#ff8f7a' });
        k.sheetAt('impacts/ground-slam', u.x, u.y, { at: k.T(at + 30), big: 2 });
        tiles.forEach(([x, y], i) => { ground(k, x, y, at + 40 + far([x, y]) * 50, 900, 'rgba(190,30,40,.9)', .7); if (i % 2) k.addT(at + 60 + i * 9, 300, (g, p) => { const [px, py, R] = k.pt(x, y, 0), a = -.6 + (i % 5) * .3; g.globalAlpha = 1 - p; g.strokeStyle = '#fff2d8'; g.lineWidth = R * .09 * (1 - p) + .5; g.beginPath(); g.moveTo(px - Math.cos(a) * R * p * 1.5, py - R * .4 - Math.sin(a) * R * p * 1.1); g.lineTo(px + Math.cos(a) * R * p * 1.5, py - R * .4 + Math.sin(a) * R * p * 1.1); g.stroke(); }); });
        hit.forEach((v, i) => { k.sheetAt('melee/scythe-reap', v.x, v.y, { at: k.T(at + 20 + i * 45) }); if (v.team !== u.team) k.sheetAt('impacts/blood-splat', v.x, v.y, { at: k.T(at + 150 + i * 45), big: .55 }); });
        k.quake(at, 620, 10); k.settle(1700); return k.T(at + 90);
      }
      if (kind === 'hurt') { // the ribs stand open: the ground lets go of what hurts, and it all runs to him
        const at = 300; k.flash(at, '#5a0a1a', .5); 
        tiles.forEach(([x, y], i) => { ground(k, x, y, 60 + (i % 6) * 40, 1700, 'rgba(120,10,36,.95)', .8); if (i % 3 === 0) k.sheetAt('shadow/shadow-tendrils', x, y, { at: k.T(at + (i % 5) * 60), big: .9 }); });
        const src = (hit.filter(v => v.team !== u.team).length ? hit.filter(v => v.team !== u.team).map(v => [v.x, v.y, 1]) : []).concat(tiles.filter((t, i) => i % 3 === 0).map(t => [t[0], t[1], 0]));
        src.forEach(([x, y, body], i) => { const bend = (i % 2 ? -1 : 1) * (.5 + (i % 4) * .22), from = k.pt(x, y, 0); // where they stood: they may be dragged away meanwhile
          k.addT(at + i * 25, body ? 1250 : 950, (g, p) => { const [hx, hy, R] = heart(k, u), a = body ? k.pt(x, y, R * .7) : k.pt(x, y, R * .2), mx = (a[0] + hx) / 2 + (hy - a[1]) * .22 * bend, my = (a[1] + hy) / 2 - (hx - a[0]) * .22 * bend - R * .8, P = q => [(1 - q) * (1 - q) * a[0] + 2 * q * (1 - q) * mx + q * q * hx, (1 - q) * (1 - q) * a[1] + 2 * q * (1 - q) * my + q * q * hy];
            const head = Math.min(1, p * 1.9), tail = Math.max(0, p * 1.9 - .9); g.lineCap = 'round';
            for (const [w, c, al] of [[body ? .3 : .15, '#3a0614', .8], [body ? .16 : .07, '#c41e36', .95], [body ? .05 : .025, '#ffc2ae', 1]]) { g.globalAlpha = al; g.strokeStyle = c; g.lineWidth = R * w; g.beginPath(); for (let j = 0; j <= 18; j++) { const q = P(tail + (head - tail) * j / 18), wob = Math.sin(j * .9 + p * 16 + i) * R * .06; j ? g.lineTo(q[0] + wob, q[1] + wob) : g.moveTo(q[0], q[1]); } g.stroke(); }
            if (body) for (let j = 0; j < 4; j++) { const q = (p * 1.6 + j * .22) % 1, z = P(q); if (q < head && q > tail) { g.globalAlpha = 1; g.fillStyle = '#ff6a5c'; g.beginPath(); g.arc(z[0], z[1], R * .11, 0, 7); g.fill(); } } });
          if (body) k.sheetAt('derived/pact_blood', x, y, { at: k.T(at + 120 + i * 40), big: .9 }); });
        k.addT(at + 300, 1300, (g, p) => { const [x, y, R] = heart(k, u); k.glow(g, x, y, R * (1 + Math.sin(p * Math.PI) * 1.7), '#e0263f', .8 * Math.sin(p * Math.PI)); });
        k.quake(at + 120, 900, 4); k.settle(2100); return k.T(at + 260);
      }
      const foes = hit.filter(v => v.team !== u.team);
      if (kind === 'drops') { k.flash(200, '#7fd4f2', .12); tiles.forEach(([x, y], i) => { k.addT(i * 70, 240, (g, p) => { const [px, py, R] = k.pt(x, y, 0), h = R * 5 * (1 - p * p); g.globalAlpha = .9; g.fillStyle = '#8fdcf4'; g.beginPath(); g.ellipse(px, py - h, R * .22, R * .5, 0, 0, 7); g.fill(); g.fillStyle = '#e6fbff'; g.beginPath(); g.ellipse(px, py - h + R * .12, R * .1, R * .24, 0, 0, 7); g.fill(); }); const at = 230 + i * 70; ground(k, x, y, at, 700, 'rgba(70,180,225,.95)', .9); splash(k, x, y, at, '#bff0ff', 12, 1.1); k.sheetAt('water/water-geyser', x, y, { at: k.T(at + 160), big: .55 }); }); k.quake(230, 220, 2.5); k.settle(800); return k.T(260); }
      if (kind === 'spill' || kind === 'wave') { const wide = kind === 'wave', by = tiles.slice().sort((a, b) => far(a) - far(b)); by.forEach(([x, y], i) => { const at = 80 + far([x, y]) * (wide ? 70 : 60); ground(k, x, y, at, wide ? 1200 : 750, 'rgba(70,180,225,.95)', .9); splash(k, x, y, at + 40, i % 2 ? '#8fdcf4' : '#e6fbff', wide ? 12 : 8, wide ? 1.3 : .8); if (wide && i % 3 === 0) k.sheetAt('water/water-geyser', x, y, { at: k.T(at + 120), big: .8 }); }); foes.forEach((v, i) => k.sheetAt('impacts/crit-hit:spirit', v.x, v.y, { at: k.T(260 + i * 50) })); if (wide) { k.flash(200, '#7fd4f2', .28); wave(k, u, { at: 0, dur: 900, reach: 6, col: '#3c9ccc', core: '#d8f8ff' }); } k.quake(200, wide ? 700 : 220, wide ? 6 : 2.5); k.settle(wide ? 1500 : 800); return k.T(wide ? 380 : 240); }
      if (kind === 'still') { k.flash(150, '#cfe6ee', .3); tiles.forEach(([x, y], i) => ground(k, x, y, 60 + (i % 5) * 50, 1500, 'rgba(190,225,240,.95)', .8)); foes.forEach((v, i) => { wave(k, v, { at: 200 + i * 90, dur: 900, reach: 1.9, col: '#a8d8ea', core: '#ffffff' }); k.sheetAt('derived/soothe_motes', v.x, v.y, { at: k.T(200) }); }); k.settle(1300); return k.T(300); }
      if (kind === 'knife') { ((more && more.rays) || []).forEach(([a, b], i) => k.addT(60 + i * 120, 420, (g, p) => { const A = k.pt(a[0], a[1], 0), Z = k.pt(b[0], b[1], 0), R = A[2], h = ease(Math.min(1, p * 2.4)), t = Math.max(0, p * 1.6 - .6), P = q => [A[0] + (Z[0] - A[0]) * q, A[1] + (Z[1] - A[1]) * q - R * .5]; const s = P(t), e = P(h), nx = -(Z[1] - A[1]), ny = Z[0] - A[0], l = Math.hypot(nx, ny) || 1; for (const [w, c] of [[.42, '#8c1220'], [.26, '#f4ead2'], [.1, '#ffffff']]) { g.fillStyle = c; g.beginPath(); g.moveTo(...s); g.lineTo((s[0] + e[0]) / 2 + nx / l * R * w, (s[1] + e[1]) / 2 + ny / l * R * w); g.lineTo(...e); g.lineTo((s[0] + e[0]) / 2 - nx / l * R * w * .4, (s[1] + e[1]) / 2 - ny / l * R * w * .4); g.fill(); } })); tiles.forEach(([x, y]) => ground(k, x, y, 120, 600, 'rgba(190,30,40,.9)', .7)); foes.forEach((v, i) => k.sheetAt('impacts/blood-splat', v.x, v.y, { at: k.T(220 + i * 60), big: .5 })); k.quake(160, 220, 3.5); k.settle(800); return k.T(200); }
      if (kind === 'spikes') { tiles.forEach(([x, y], i) => { ground(k, x, y, i * 25, 800, 'rgba(120,16,30,.95)', .85); k.sheetAt('derived/bone_spikes', x, y, { at: k.T(200 + i * 30), big: .85 }); }); k.quake(190, 280, 4); k.settle(900); return k.T(240); }
      if (kind === 'spark' || kind === 'sparks') { k.flash(180, '#fff0b8', .14); tiles.forEach(([x, y], i) => { ground(k, x, y, 120 + i * 20, 800, 'rgba(255,214,110,.95)', .85); splash(k, x, y, 200 + i * 20, '#ffe9a8', 7, .9); }); foes.forEach((v, i) => k.sheetAt('holy/holy-smite', v.x, v.y, { at: k.T(240 + i * 50), big: .8 })); k.quake(220, 220, 2.5); k.settle(850); return k.T(260); }
      if (kind === 'lance' || kind === 'lances') { k.flash(80, '#fff0b8', .16); ((more && more.rays) || []).forEach(([a, b], i) => beam(k, a, b, 40 + i * 120)); tiles.forEach(([x, y]) => ground(k, x, y, 100, 700, 'rgba(255,214,110,.95)', .7)); k.quake(120, 220, 3); k.settle(900); return k.T(180); }
      if (kind === 'flare') { const at = 200; k.flash(at, '#fff3c8', .4); tiles.forEach(([x, y], i) => ground(k, x, y, at + (i % 7) * 30, 1200, 'rgba(255,224,140,.95)', .85)); foes.forEach((v, i) => { wave(k, v, { at: at + i * 90, dur: 800, reach: 2, col: '#ffc85a', core: '#fffbe8' }); k.sheetAt('holy/holy-nova', v.x, v.y, { at: k.T(at + 60 + i * 90), big: .8 }); }); k.quake(at, 420, 4); k.settle(1300); return k.T(at + 100); }
      if (kind === 'halo') { const at = 220; k.flash(at, '#fff0b8', .45); for (const [t, reach] of [[at, 4], [at + 160, 6.5], [at + 320, 9]]) wave(k, u, { at: t, dur: 1000, reach, col: '#ffc85a', core: '#fffbe8' }); tiles.forEach(([x, y], i) => { ground(k, x, y, at + far([x, y]) * 50, 1300, 'rgba(255,196,90,.95)', .85); if (i % 3 === 0) splash(k, x, y, at + far([x, y]) * 50, '#ffe9a8', 9, 1.4); }); foes.forEach((v, i) => k.sheetAt('holy/holy-smite', v.x, v.y, { at: k.T(at + 120 + i * 50) })); k.quake(at, 620, 6); k.settle(1600); return k.T(at + 140); }
      if (kind === 'shade' || kind === 'rest' || kind === 'evening') { // the last dusk: the dark stands up out of the ground, and nothing about it is quick but the small ones
        const big = kind === 'evening', at = kind === 'shade' ? 90 : 260; k.flash(at - 60, '#0a0820', big ? .8 : kind === 'rest' ? .5 : .2, big ? 1100 : 500);
        tiles.forEach(([x, y], i) => { const t = at + (big ? far([x, y]) * 90 : (i % 6) * 35); ground(k, x, y, t, kind === 'shade' ? 800 : 1700, 'rgba(58,40,120,.95)', .9); if (big ? i % 3 === 0 : i % 2 === 0) k.sheetAt('shadow/shadow-tendrils', x, y, { at: k.T(t + 60), big: big ? 1.1 : .85 }); });
        if (big) for (const [t, reach] of [[at, 4], [at + 260, 7]]) wave(k, u, { at: t, dur: 1200, reach, col: '#3a2878', core: '#ff8a4a' });
        foes.forEach((v, i) => { if (kind !== 'shade') wave(k, v, { at: at + 120 + i * 80, dur: 900, reach: 1.8, col: '#4a3a96', core: '#c8b8ff' }); k.sheetAt('derived/void_slash', v.x, v.y, { at: k.T(at + 120 + i * 50), big: .8 }); });
        k.quake(at, big ? 600 : 240, big ? 6 : 2.5); k.settle(kind === 'shade' ? 900 : 1700); return k.T(at + (big ? 180 : 100));
      }
      if (kind === 'iron' || kind === 'arm') { // weight: the ground jumps, and the stones come up
        const big = kind === 'arm', at = big ? 340 : 120; if (big) k.flash(at, '#cfe6ff', .5, 400);
        tiles.forEach(([x, y], i) => { ground(k, x, y, at + far([x, y]) * 30, big ? 1300 : 800, 'rgba(120,150,190,.95)', .85); if (big || i % 2 === 0) k.sheetAt('impacts/rock-shatter', x, y, { at: k.T(at + 20 + i * 18), big: big ? 1.1 : .75 }); });
        if (big) { k.sheetAt('impacts/ground-slam', tiles[0][0], tiles[0][1], { at: k.T(at), big: 2.4 }); wave(k, u, { at, dur: 800, reach: 5, col: '#5a7aa8', core: '#dff0ff' }); }
        foes.forEach((v, i) => k.sheetAt('impacts/ground-slam', v.x, v.y, { at: k.T(at + 40 + i * 40), big: .9 })); k.quake(at, big ? 800 : 260, big ? 12 : 4); k.settle(big ? 1700 : 900); return k.T(at + 60);
      }
      if (kind === 'rime') { const at = 140; k.flash(at, '#bfe4ff', .25); tiles.forEach(([x, y], i) => { const t = at + far([x, y]) * 55; ground(k, x, y, t, 1400, 'rgba(150,210,255,.95)', .9); splash(k, x, y, t, i % 2 ? '#d8f0ff' : '#8fc8ff', 7, 1); });
        foes.forEach((v, i) => k.sheetAt('impacts/crit-hit:spirit', v.x, v.y, { at: k.T(at + 120 + i * 50) })); k.quake(at, 300, 3); k.settle(1200); return k.T(at + 120); }
      if (kind === 'root') { // it comes up from below, and takes the green with it
        const at = 120; tiles.forEach(([x, y], i) => { const t = at + (i % 6) * 40; ground(k, x, y, t, 1500, 'rgba(70,58,46,.95)', .9); if (i % 2 === 0) k.sheetAt('derived/bone_spikes', x, y, { at: k.T(t + 40), big: .8 }); splash(k, x, y, t, i % 2 ? '#7a6a52' : '#4a3c2e', 7, .9); });
        foes.forEach((v, i) => k.sheetAt('impacts/rock-shatter', v.x, v.y, { at: k.T(at + 60 + i * 45), big: .8 })); k.quake(at, 360, 4); k.settle(1000); return k.T(at + 80); }
      if (kind === 'gulp') { // the lunge, and the jaws
        const at = 330; k.flash(at, '#3a0a10', .6, 420); tiles.forEach(([x, y]) => { ground(k, x, y, at, 900, 'rgba(120,24,30,.95)', .9); splash(k, x, y, at + 30, '#6a5844', 8, 1.1); });
        k.sheetAt('impacts/ground-slam', tiles[0][0], tiles[0][1], { at: k.T(at), big: 2 }); k.quake(at, 620, 10); k.settle(1500); return k.T(at + 60); }
      if (kind === 'chain') { // it goes out link by link, and comes back taut
        const v = foes.slice().sort((a, b) => k.dist(u, a) - k.dist(u, b))[0], end = v ? [v.x, v.y] : tiles[tiles.length - 1];
        k.addT(40, 760, (g, p) => { const [hx, hy, R] = heart(k, u), Z = k.pt(end[0], end[1], 0), h = Math.min(1, p * 3), n = 16; g.lineWidth = R * .07; for (let i = 0; i < n * h; i++) { const q = i / n, x = hx + (Z[0] - hx) * q, y = hy + (Z[1] - R * .6 - hy) * q + Math.sin(q * Math.PI) * R * .5 * (1 - Math.min(1, p * 2)); g.globalAlpha = p > .8 ? (1 - p) * 5 : 1; g.strokeStyle = i % 2 ? '#8fa4bd' : '#4a5668'; g.beginPath(); g.ellipse(x, y, R * .16, R * (i % 2 ? .05 : .1), Math.atan2(Z[1] - hy, Z[0] - hx), 0, 7); g.stroke(); } });
        if (v) k.sheetAt('impacts/crit-hit:spirit', v.x, v.y, { at: k.T(260) }); k.quake(240, 200, 3); k.settle(900); return k.T(280); }
      if (kind === 'beams') { // every lit pillar throws a bar of daylight along its lane
        const at = 260; k.flash(at, '#fff0b8', .5); ((more && more.rays) || []).forEach(([a, b], i) => beam(k, a, b, at + i * 110));
        tiles.forEach(([x, y], i) => ground(k, x, y, at + (i % 7) * 40, 1300, 'rgba(255,214,110,.95)', .75));
        hit.filter(v => v.team !== u.team).forEach((v, i) => k.sheetAt('holy/holy-smite', v.x, v.y, { at: k.T(at + 240 + i * 60) })); k.quake(at + 60, 700, 6); k.settle(1700); return k.T(at + 240);
      }
      if (kind === 'dawn') { // every wing opens: daylight in all directions
        const at = 320; k.flash(at, '#fff3c8', .7, 700); rays(k, u, { at: at - 60, dur: 1500, col: '#ffdf8a', n: 14, reach: 7 });
        for (const [t, reach] of [[at, 5], [at + 200, 7.5], [at + 420, 10]]) wave(k, u, { at: t, dur: 1000, reach, col: '#ffc85a', core: '#fffbe8' });
        tiles.forEach(([x, y]) => ground(k, x, y, at + far([x, y]) * 80, 1200, 'rgba(255,226,140,.95)', .8)); k.sheetAt('holy/holy-nova', u.x, u.y, { at: k.T(at + 60), big: 2 });
        hit.filter(v => v.team !== u.team).forEach((v, i) => k.sheetAt('holy/holy-smite', v.x, v.y, { at: k.T(at + 160 + i * 50) })); k.quake(at, 760, 8); k.settle(1800); return k.T(at + 180);
      }
      if (kind === 'weep') { // she gathers them up: threads of light draw taut, and feathers come down
        const at = 280; k.flash(at + 300, '#ffe9b0', .4); hit.forEach((v, i) => { thread(k, u, v.x, v.y, at + i * 60, 1300, i % 2 ? .6 : -.6); k.sheetAt('holy/angel-feathers', v.x, v.y, { at: k.T(at + 200 + i * 70), big: 1.2 }); });
        tiles.forEach(([x, y], i) => { ground(k, x, y, 80 + (i % 5) * 50, 1500, 'rgba(255,196,120,.95)', .75); if (i % 3 === 0) thread(k, u, x, y, at + i * 20, 1000, (i % 2 ? -1 : 1) * .4, 1); });
        k.quake(at + 200, 500, 4); k.settle(1900); return k.T(at + 300);
      }
      return 0;
    },

    // what is lit pours into whoever it mends
    mend(lamps, who) {
      const k = K(); if (!k) return; const from = lamps.map(s => [s.x, s.y]);
      who.forEach((u, j) => { const near = u.size ? from : from.slice().sort((a, b) => k.dist(u, { x: a[0], y: a[1] }) - k.dist(u, { x: b[0], y: b[1] })).slice(0, 1);
        near.forEach((s, i) => k.addT(i * 110 + j * 60, 1300, (g, p) => { const A = k.pt(s[0], s[1], 0), [hx, hy, R] = heart(k, u), x0 = A[0], y0 = A[1] - R * 2.1, mx = (x0 + hx) / 2, my = Math.min(y0, hy) - R * 1.1, f = Math.min(1, p * 5, (1 - p) * 3.5), P = q => [(1 - q) * (1 - q) * x0 + 2 * q * (1 - q) * mx + q * q * hx, (1 - q) * (1 - q) * y0 + 2 * q * (1 - q) * my + q * q * hy], head = Math.min(1, p * 2.4);
          g.lineCap = 'round'; for (const [w, c, al] of [[.42, '#ffb43a', .3], [.2, '#ffd873', .75], [.07, '#fffdf0', 1]]) { g.globalAlpha = al * f; g.strokeStyle = c; g.lineWidth = R * w; g.beginPath(); for (let n = 0; n <= 18; n++) { const q = P(head * n / 18); n ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); } g.stroke(); }
          for (let n = 0; n < 4; n++) { const t = (p * 1.7 + n / 4) % 1; if (t > head) continue; const q = P(t); g.globalAlpha = f; g.fillStyle = '#fffdf0'; g.beginPath(); g.arc(q[0], q[1], R * .12, 0, 7); g.fill(); }
          g.globalAlpha = 1; k.glow(g, x0, y0, R * 1.1, '#ffe9a8', .8 * f); }));
        k.addT(420 + j * 60, 1000, (g, p) => { const [x, y, R] = heart(k, u); k.glow(g, x, y, R * (u.size ? 2.4 : 1.2), '#ffe28a', .75 * Math.sin(p * Math.PI)); }); });
      k.settle(1100);
    },

    // a dark pillar catches
    light(s) { const k = K(); if (!k) return; const at = 700 + (s.x + s.y) % 4 * 220; k.sheetAt('holy/divine-beam', s.x, s.y, { at: k.T(at), big: 1.3 }); splash(k, s.x, s.y, at, '#ffe9a8', 14, 1.8); wave(k, s, { at, dur: 900, reach: 3, col: '#ffc85a', core: '#fffbe8' }); k.settle(at + 700); },
    // a lamp-pillar breaks; the last one lets the night in
    out(s, last) {
      const k = K(); if (!k) return; k.sheetAt('impacts/rock-shatter', s.x, s.y, { big: 1.5 }); splash(k, s.x, s.y, 0, '#ffd98a', 22, 1.5); splash(k, s.x, s.y, 120, '#8a8478', 14, .9); k.flash(0, '#fff0b8', .35); wave(k, s, { at: 40, dur: 1100, reach: 6, col: '#3a3a78', core: '#ffe9b0' }); k.quake(0, 420, 5); k.settle(700);
      if (last) { k.flash(260, '#0a1040', .85, 1600); for (const [at, reach] of [[300, 8], [620, 13], [960, 18]]) wave(k, s, { at, dur: 1700, reach, col: '#2a3a8c', core: '#c8d4ff' }); k.settle(1900); }
    },

    change(u, form) {
      const k = K(); if (!k) return false;
      if (u.skin === 'iriel') { // the sun gets up out of the lamp
        k.flash(200, '#fff6d8', .8, 1300); pillar(k, u, { at: 120, dur: 2000, col: '#ffcf62', core: '#fffdf0', w: 2.2, high: 10 }); rays(k, u, { at: 260, dur: 2200, col: '#ffe08a', n: 18, reach: 9 });
        for (const [at, reach] of [[260, 6], [520, 10], [820, 15]]) wave(k, u, { at, dur: 1500, reach, col: '#ffc85a', core: '#fffbe8' });
        k.sheetAt('holy/holy-nova', u.x, u.y, { at: k.T(420), big: 2.4 }); cells(u).forEach(([x, y], i) => k.sheetAt('holy/angel-feathers', x, y, { at: k.T(900 + i * 200), big: 1.6 })); k.quake(200, 1100, 8); k.settle(2200); return true;
      }
      if (/^Seraphine/.test(u.n)) { // she raises the lamp, and it looks out of her
        stream(k, u, { n: 40, dur: 800, turn: 2.2, col: '#ffbf4d', core: '#fffbe8' }); k.flash(620, '#ffe9a8', .65, 700); pillar(k, u, { at: 560, dur: 1400, col: '#ffc24d', core: '#fffbe8', w: 1, high: 7 }); rays(k, u, { at: 700, dur: 1500, col: '#ffd98a', n: 10, reach: 5 });
        k.sheetAt('holy/holy-nova', u.x, u.y, { at: k.T(700), big: 1.4 }); for (const [at, reach] of [[640, 4], [840, 7]]) wave(k, u, { at, dur: 1100, reach, col: '#ffb84a', core: '#fffbe8' }); k.quake(620, 600, 5); k.settle(1900); return true;
      }
      if (u.skin === 'oth_merrow') { // it climbs out of the man
        k.flash(0, '#2a0208', .9); k.flash(420, '#ff4a34', .7); stream(k, u, { n: 46, dur: 620, turn: 3, col: '#7a0f20', core: '#ff8a70' });
        for (const [x, y] of cells(u)) { k.sheetAt('derived/bone_spikes', x, y, { at: k.T(430), big: 1.5 }); ground(k, x, y, 200, 1800, 'rgba(190,20,34,.95)', .9); }
        pillar(k, u, { at: 380, dur: 1500, col: '#d8202e', core: '#ffd9c2', w: 1.7, high: 7 }); k.sheetAt('impacts/ground-slam', u.x, u.y, { at: k.T(560), big: 2.2 }); splash(k, u.x, u.y, 460, '#c41e36', 26, 1.6); splash(k, u.x, u.y, 700, '#7a0f20', 22, 1.2);
        for (const [at, reach, col] of [[460, 5.5, '#ff5a3c'], [640, 8, '#a3121f'], [860, 11, '#5a0a1a']]) wave(k, u, { at, dur: 1100, reach, col, core: '#ffd8c4' });
        k.quake(430, 1200, 11); k.settle(2000); return true;
      }
      if (/^(Haldis|Karnagh)\b/.test(u.n)) { // the gate comes down; then something steps out of the armor
        const big = /^Karnagh/.test(u.n); k.flash(0, '#0a1222', .8, 900); k.flash(520, '#cfe6ff', .6, 500); stream(k, u, { n: big ? 46 : 30, dur: 700, turn: 1.2, col: '#3c5a86', core: '#cfe8ff' });
        cells(u).forEach(([x, y], i) => { k.sheetAt('impacts/rock-shatter', x, y, { at: k.T(480 + i * 110), big: big ? 1.7 : 1.2 }); ground(k, x, y, 260, 1900, 'rgba(150,210,255,.95)', .9); });
        for (const [at, reach] of big ? [[500, 6], [760, 10], [1040, 15]] : [[500, 5], [760, 9]]) wave(k, u, { at, dur: 1300, reach, col: '#5a86c0', core: '#e8f6ff' }); k.sheetAt('impacts/ground-slam', u.x, u.y, { at: k.T(520), big: big ? 2.6 : 1.6 }); k.quake(500, big ? 1200 : 700, big ? 12 : 7); k.settle(big ? 2200 : 1700); return true;
      }
      if (/^(Vesk|Uhl)\b/.test(u.n)) { // the light goes out of things, and something is left standing in it
        const uhl = /^Uhl/.test(u.n); k.flash(0, '#06041a', .95, uhl ? 1900 : 1300); stream(k, u, { n: uhl ? 46 : 30, dur: 900, turn: 1.4, col: '#3a2878', core: '#ff8a4a' });
        cells(u).forEach(([x, y], i) => { k.sheetAt('shadow/shadow-tendrils', x, y, { at: k.T(500 + i * 120), big: uhl ? 1.7 : 1.2 }); ground(k, x, y, 260, 2000, 'rgba(58,40,120,.95)', .9); });
        for (const [at, reach] of uhl ? [[420, 6], [800, 10], [1180, 15]] : [[420, 4], [760, 7]]) wave(k, u, { at, dur: 1600, reach, col: '#3a2878', core: '#8a6ae0' }); k.quake(380, uhl ? 900 : 400, uhl ? 5 : 3); k.settle(uhl ? 2200 : 1700); return true;
      }
      if (form === 1) { // the bowl runs over, and he drinks
        k.flash(0, '#0a2a40', .6); k.flash(560, '#a8ecff', .6); stream(k, u, { n: 44, dur: 700, turn: 2.6, col: '#3fa8d8', core: '#e8fdff' });
        pillar(k, u, { at: 520, dur: 1300, col: '#3fa8d8', core: '#eafcff', w: 1, high: 6 }); k.sheetAt('water/water-geyser', u.x, u.y, { at: k.T(640), big: 1.7 });
        splash(k, u.x, u.y, 560, '#c8f4ff', 26, 1.5); splash(k, u.x, u.y, 760, '#6cc8ec', 20, 1.1);
        for (const [at, reach] of [[560, 4], [760, 6.5], [960, 9]]) wave(k, u, { at, dur: 1000, reach, col: '#3c9ccc', core: '#e0faff' });
        k.quake(540, 700, 6); k.settle(1800); return true;
      }
      return false;
    },
    // the lamp is lit again in the middle of the dusk
    lit(s) { const k = K(); if (!k) return; k.flash(120, '#ffe9b0', .7, 900); k.sheetAt('holy/divine-beam', s.x, s.y, { at: k.T(160), big: 1.4 }); splash(k, s.x, s.y, 200, '#ffd98a', 20, 1.6); for (const [at, reach] of [[200, 5], [480, 9], [800, 15]]) wave(k, s, { at, dur: 1500, reach, col: '#ffc85a', core: '#fffbe8' }); k.settle(1700); },
    wake(s) { const k = K(); if (!k) return; splash(k, s.x, s.y, 0, '#ffe9a8', 10, 1); wave(k, s, { at: 0, dur: 800, reach: 2.2, col: '#ffd98a', core: '#fffbe8' }); k.settle(700); },
    rise(s) { const k = K(); if (!k) return; ground(k, s.x, s.y, 0, 1100, 'rgba(190,200,210,.9)', .8); k.sheetAt('derived/spirit_return', s.x, s.y); },
    // it carries him to a safe place
    carry(u, from, man) {
      const k = K(); if (!k) return; const a = { x: from[0], y: from[1] };
      stream(k, { x: a.x, y: a.y }, { n: 20, dur: 600, turn: 2, col: '#7a0f20', core: '#ff8a70' });
      k.addT(200, 900, (g, p) => { const A = k.pt(a.x, a.y, 0), B = k.pt(man.x, man.y, 0), R = A[2], e = ease(p); g.lineCap = 'round'; for (let i = 1; i <= 14; i++) { const q = e - i * .035; if (q <= 0) continue; const x = A[0] + (B[0] - A[0]) * q, y = A[1] + (B[1] - A[1]) * q - Math.sin(q * Math.PI) * R * 2.2; g.globalAlpha = (1 - i / 15) * (1 - p * .5); g.fillStyle = i % 3 ? '#5a0a1a' : '#d9483c'; g.beginPath(); g.ellipse(x, y, R * (.55 - i * .025), R * (.3 - i * .012), 0, 0, 7); g.fill(); } g.globalAlpha = 1; });
      ground(k, man.x, man.y, 700, 2200, 'rgba(190,20,40,.95)', .9); wave(k, man, { at: 760, dur: 900, reach: 2.4, col: '#a3121f', core: '#ffb8a0' }); k.settle(1600);
    },
    snap(u, man, healed) { const k = K(); if (!k) return; FXB.release(man, healed); k.addT(150, 1100, (g, p) => { const [x, y, R] = heart(k, u); k.glow(g, x, y, R * 3 * (1 - p), '#ff3a2a', .8 * (1 - p)); }); splash(k, u.x, u.y, 250, '#c41e36', 24, 1.5); wave(k, u, { at: 260, dur: 900, reach: 5, col: '#a3121f', core: '#ff8f7a' }); k.quake(150, 700, 8); },
    release(man, healed) { // the hold breaks: the one clean light in the fight, and it comes from the beaten man
      const k = K(); if (!k || !man) return;
      k.flash(100, '#fff2c8', .7); k.sheetAt('derived/nova_gold', man.x, man.y, { at: k.T(300), big: 1.7 });
      for (const [at, reach] of [[200, 5], [480, 9], [760, 14]]) wave(k, man, { at, dur: 1400, reach, col: '#ffd98a', core: '#fffbe8' });
      healed.forEach((h, i) => k.sheetAt('holy/holy-heal', h.x, h.y, { at: k.T(500 + i * 130) })); k.quake(180, 500, 4); k.settle(1700);
    },
    fall(u) {
      const k = K(); if (!k) return; const C = cells(u), sun = u.skin === 'iriel';
      for (let i = 0; i < 5; i++) { const [x, y] = C[i % C.length]; k.sheetAt(sun ? (i % 2 ? 'holy/angel-feathers' : 'holy/holy-nova') : i % 2 ? 'shadow/shadow-burst' : 'derived/void_crit', x, y, { at: k.T(200 + i * 190), big: 1.3 }); k.flash(180 + i * 190, i % 2 && !sun ? '#a3121f' : '#fff0d8', .3); }
      pillar(k, u, { at: 1100, dur: 1500, col: '#f0dcb0', core: '#ffffff', w: 1.8, high: 9 }); k.flash(1200, '#fff6e0', .7, 800);
      for (const [at, reach] of [[1200, 6], [1380, 10], [1600, 15]]) wave(k, u, { at, dur: 1400, reach, col: '#f0dcb0' }); k.quake(200, 1500, 8); k.settle(2300);
    }
  };
})();
