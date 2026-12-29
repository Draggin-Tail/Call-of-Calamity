// Lasting ground effects painted flat on the hex, as part of the terrain picture: no animation, so nothing is redrawn for them.
// GMARK.paint(g, kind, { at, R, x, y }): at(dx, dy) gives the screen point of a spot on the hex (in tile radii from its middle).
(() => {
  const rng = (x, y, n) => { let s = (x * 73856093 ^ y * 19349663 ^ n * 83492791) >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
  const line = (g, P, col, w) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); P.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); };
  const blob = (g, at, cx, cy, r, rnd, col) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, q = r * (.78 + rnd() * .4), p = at(cx + Math.cos(a) * q, cy + Math.sin(a) * q); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); } g.closePath(); g.fill(); };
  const curl = (x, y, a, len, bend, n = 7) => { const P = [[x, y]]; for (let i = 0; i < n; i++) { x += Math.cos(a) * len / n; y += Math.sin(a) * len / n; a += bend / n; P.push([x, y, a]); } return P; };
  function stems(g, at, R, r, o) { // creeping stems with thorns or leaves
    for (let k = 0; k < o.n; k++) {
      const a = k / o.n * 6.283 + r() * .9, P = curl(Math.cos(a) * .12, Math.sin(a) * .12, a, .55 + r() * .2, (r() < .5 ? -1 : 1) * (1.2 + r())), S = P.map(p => at(p[0], p[1]));
      line(g, S.map(p => [p[0], p[1] + R * .03]), 'rgba(0,0,0,.4)', R * o.w * 1.3); line(g, S, o.stem, R * o.w); line(g, S, o.light, R * o.w * .35);
      P.forEach((p, i) => { if (i < 1 || i % o.every) return; const s = i % 2 ? 1 : -1, b = p[2] + s * 1.3, q = at(p[0] + Math.cos(b) * o.tip, p[1] + Math.sin(b) * o.tip), z = at(p[0], p[1]);
        if (o.leaf) { g.fillStyle = o.leaf; g.beginPath(); g.ellipse(q[0], q[1], R * .085, R * .05, b, 0, 7); g.fill(); } else line(g, [z, q], o.thorn, R * .035); });
    }
  }
  const K = {
    burn(g, at, R, r) { // scorched ground with glowing cracks
      blob(g, at, 0, 0, .74, r, 'rgba(24,12,8,.5)'); blob(g, at, 0, 0, .5, r, 'rgba(16,8,6,.5)');
      for (let k = 0; k < 5; k++) { let a = k / 5 * 6.283 + r() * .8, x = 0, y = 0; const P = [[0, 0]]; for (let i = 0; i < 4; i++) { a += (r() - .5) * 1.3; x += Math.cos(a) * .16; y += Math.sin(a) * .16; P.push([x, y]); } const S = P.map(p => at(p[0], p[1])); line(g, S, 'rgba(220,70,20,.75)', R * .075); line(g, S, '#ffb14a', R * .03); }
    },
    thorn(g, at, R, r) { stems(g, at, R, r, { n: 4, w: .07, stem: '#3f6b34', light: '#7fae58', thorn: '#d8d2a8', tip: .12, every: 2 }); },
    vine(g, at, R, r) { stems(g, at, R, r, { n: 4, w: .06, stem: '#2c7a68', light: '#6fd0b2', leaf: '#4fae8e', tip: .08, every: 2 }); },
    briar(g, at, R, r) { stems(g, at, R, r, { n: 5, w: .055, stem: '#6d5a2e', light: '#a8a052', leaf: '#8fa040', tip: .07, every: 3 }); },
    trap(g, at, R, r) { // the jaws of a small iron trap
      const ring = (q, n) => Array.from({ length: n + 1 }, (_, i) => at(Math.cos(i / n * 6.283) * q, Math.sin(i / n * 6.283) * q));
      line(g, ring(.34, 20), 'rgba(0,0,0,.55)', R * .13); line(g, ring(.34, 20), '#c9a24a', R * .065);
      for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; line(g, [at(Math.cos(a) * .34, Math.sin(a) * .34), at(Math.cos(a) * .2, Math.sin(a) * .2)], '#f0dc9a', R * .04); }
      blob(g, at, 0, 0, .08, r, '#c9a24a');
    }
  };
  // One outline round a whole patch: sides: which of the hex's six sides lie on its edge; HX: the hex's corners
  const edge = (g, HX, sides, col, w) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < 6; i++) if (sides[i]) { g.moveTo(HX[i][0], HX[i][1]); g.lineTo(HX[(i + 1) % 6][0], HX[(i + 1) % 6][1]); } g.stroke(); };
  const badge = (g, x, y, R, txt, col) => { const s = Math.max(6, R * .24); g.fillStyle = 'rgba(12,16,24,.85)'; g.strokeStyle = col; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.font = `700 ${Math.round(s * 1.35)}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, x, y + s * .06); };
  window.GMARK = { has: k => !!K[k], paint: (g, kind, o) => K[kind] && K[kind](g, o.at, o.R, rng(o.x, o.y, kind.length)), edge, badge };
})();
