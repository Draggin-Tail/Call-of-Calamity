// Lasting ground effects (user, 2026-12-29: keep them, but smaller and calmer). Each connected patch gets one light tint, one outline
// and one turn count, drawn with the terrain. On top, FX.groundOn plays each kind's art at a size that stays inside its hex (ART below):
// fire, poison, holy and healing ground move; thorns, vines, briars and oil hold still. Traps, caltrops and banners are drawn here.
// patches(cells, nb): cells [{ kind, x, y, foe, turns, one }] to a map 'x,y' -> [{ kind, foe, sides, badge }]; one: cells of one area, whatever its shape.
// paint(g, marks, o): the marks on one hex. o.at(dx, dy) is the screen point of a spot on it, in tile radii from its middle.
(() => {
  const rng = (x, y, n) => { let s = (x * 73856093 ^ y * 19349663 ^ n * 83492791) >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
  const line = (g, P, col, w) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); P.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); };
  const blob = (g, at, cx, cy, r, rnd, col) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, q = r * (.78 + rnd() * .4), p = at(cx + Math.cos(a) * q, cy + Math.sin(a) * q); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); } g.closePath(); g.fill(); };
  const K = {
    caltrops(g, at, R, r) { for (let k = 0; k < 6; k++) { const a = k * 1.05 + r() * .6, d = k ? .3 + r() * .22 : 0, x = Math.cos(a) * d, y = Math.sin(a) * d, z = r() * 3; for (let i = 0; i < 3; i++) { const b = z + i * 2.094; line(g, [at(x, y), at(x + Math.cos(b) * .1, y + Math.sin(b) * .1)], i ? '#8b949c' : '#e4eaf0', R * .045); } } },
    banner(g, at, R, r, foe) { const [x, y] = at(-.5, .05), c = foe ? '#d2705c' : '#6f9fd2'; line(g, [[x, y], [x, y - R * .95]], '#3a2a18', R * .1); line(g, [[x, y], [x, y - R * .95]], '#9a7440', R * .05); g.fillStyle = c; g.strokeStyle = 'rgba(10,12,18,.8)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y - R * .92); g.lineTo(x + R * .5, y - R * .84); g.lineTo(x + R * .36, y - R * .68); g.lineTo(x + R * .5, y - R * .52); g.lineTo(x, y - R * .46); g.closePath(); g.fill(); g.stroke(); },
    trap(g, at, R, r, foe) { // the jaws of a small iron trap
      const ring = (q, n) => Array.from({ length: n + 1 }, (_, i) => at(Math.cos(i / n * 6.283) * q, Math.sin(i / n * 6.283) * q));
      line(g, ring(.34, 20), 'rgba(0,0,0,.55)', R * .13); line(g, ring(.34, 20), foe ? '#d2705c' : '#c9a24a', R * .065);
      for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; line(g, [at(Math.cos(a) * .34, Math.sin(a) * .34), at(Math.cos(a) * .2, Math.sin(a) * .2)], '#f0dc9a', R * .04); }
      blob(g, at, 0, 0, .08, r, '#c9a24a');
    }
  };
  // tint; edge when it is your side's (red when it can hurt you)
  const RGB = { thorn: '120,200,110', burn: '255,140,60', vine: '80,180,150', briar: '170,190,80', oil: '190,140,60', mire: '160,214,80', holy: '255,226,130', storm: '130,190,255', well: '170,130,245', song: '255,205,120', rod: '159,212,255',
    seed: '130,205,110', tree: '130,215,130', linger: '190,120,235', fumes: '150,200,90', smoke: '165,170,180', mark: '130,100,190', arrow: '143,180,224',
    hz_spikes: '180,190,199', hz_quicksand: '210,173,98', hz_fire: '255,122,40', hz_jet: '255,138,48', hz_vent: '205,228,240' };
  const FILL = { smoke: .5, mark: .32, linger: .16, fumes: .2, storm: .1, well: .16 };
  const edge = (g, HX, sides, col, w) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < 6; i++) if (sides[i]) { const a = HX[i], b = HX[(i + 1) % 6]; g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); } g.stroke(); };
  const badge = (g, x, y, R, txt, col) => { const s = Math.max(6, R * .24); g.fillStyle = 'rgba(12,16,24,.85)'; g.strokeStyle = col; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.font = `700 ${Math.round(s * 1.35)}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, x, y + s * .06); };
  function patches(cells, nb) {
    const by = new Map(), out = new Map(), key = c => [c.kind, c.foe ? 1 : 0, c.turns || '', c.one || ''].join('|');
    for (const c of cells) { const k = key(c); if (!by.has(k)) by.set(k, new Map()); by.get(k).set(c.x + ',' + c.y, c); }
    for (const S of by.values()) { const seen = new Set();
      for (const [k0, c0] of S) { if (seen.has(k0)) continue; const P = [c0]; seen.add(k0);
        if (c0.one) for (const [k, c] of S) { if (!seen.has(k)) { seen.add(k); P.push(c); } }
        else for (const c of P) for (const [a, b] of nb(c.x, c.y)) { const k = a + ',' + b; if (S.has(k) && !seen.has(k)) { seen.add(k); P.push(S.get(k)); } }
        const m = P.reduce((a, b) => b.y > a.y || (b.y === a.y && b.x < a.x) ? b : a); // the turn count sits on one hex of the patch
        for (const c of P) { const k = c.x + ',' + c.y; if (!out.has(k)) out.set(k, []); out.get(k).push({ kind: c.kind, foe: !!c.foe, mid: c.mid, bare: c.bare, sides: nb(c.x, c.y).map(([a, b]) => !S.has(a + ',' + b)), badge: c === m && c.turns > 0 && isFinite(c.turns) ? c.turns : 0 }); } } }
    return out;
  }
  function paint(g, L, o) { // L: what patches() says lies on this hex; o: { at, HX, R, x, y, cx, cy, fill }
    for (const m of L) { const rgb = RGB[m.kind] || '200,200,200', col = m.foe ? '#ff6e82' : `rgb(${rgb})`;
      if (!m.bare) { g.fillStyle = `rgba(${rgb},${FILL[m.kind] || .1})`; g.beginPath(); o.HX.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill(); }
      if (K[m.kind]) K[m.kind](g, o.at, o.R, rng(o.x, o.y, m.kind.length), m.foe);
      if (!m.bare) edge(g, o.HX, m.sides, col, 2);
      if (m.badge) badge(g, o.cx - o.R * .42, o.cy + o.R * .28, o.R, m.badge, col); }
  }

  // The pack art of each kind at a size that stays inside its hex (z), from the "ground" section of fx_map.json. still: the one
  // frame shown for what does not move; the rest loops. as and tint: another kind's art in another colour.
  const ART = { burn: { z: .45 }, mire: { z: .45 }, holy: { z: .45 }, linger: { z: .4, as: 'mire', tint: '#a868d8' }, fumes: { z: .4, as: 'mire' }, seed: { z: .45, as: 'holy', tint: '#7fe06a*.62' }, tree: { z: .45, as: 'holy', tint: '#7fe06a*.62' },
    song: { z: .45 }, storm: { z: .6 }, well: { z: .6 }, rod: { z: .6 }, hz_fire: { z: .45 }, hz_jet: { z: .6 }, hz_vent: { z: .55 },
    thorn: { z: .45, still: 10 }, vine: { z: .5, still: 8 }, briar: { z: .45, still: 9 }, oil: { z: .5, still: 11 }, hz_spikes: { z: .5, still: 5 }, hz_quicksand: { z: .8, still: 0 }, wall: { z: .85, still: 8 } };
  window.GMARK = { kinds: Object.keys(RGB), art: ART, patches, paint };
})();
