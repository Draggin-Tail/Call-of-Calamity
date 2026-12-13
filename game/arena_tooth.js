/* The Giant's Tooth, the Frost Colossus's arena (the map itself is in data/bosses.js): the great peak and the aurora, a frozen
   tarn that cracks and breaks open as the fight goes on, frozen challengers, braziers and falling snow. Art is PROPART geometry
   (hex units), so it turns with the board. Loads after props.js, scenery.js and data/bosses.js. */
(function () {
  const D = window.GAME_DATA, P = window.PROPART, TAU = Math.PI * 2, KEY = 'boss_giants_tooth', M = D.maps[KEY];

  // ---- scenery (pictures only) ----
  const ICE = 'ice', flame = (K, x, y, z, h, w, col) => K.flat([[x - w, y, z], [x - w * .5, y, z + h * .45], [x - w * .15, y, z + h * .3], [x, y, z + h], [x + w * .35, y, z + h * .5], [x + w, y, z]], col);
  P.add('crag', (K, e, r) => { // a shoulder of the mountain, under snow
    K.rock(0, 0, 0, .86, .55 + r() * .5, 'dstone', r, { top: 'snow' });
    K.rock(r() * .5 - .25, -.2, .45, .55, .35 + r() * .6, 'rock', r, { top: 'snow' });
    if (r() < .34) K.spike(r() * .4 - .2, -.1, .6, .34, .6 + r() * .6, 'rock', 6, [r() * .2 - .1, 0], r, { top: 'snow' });
    if (r() < .4) for (let i = 0; i < 3; i++) K.spike(-.4 + i * .35 + r() * .1, .55, .02, .09, .35 + r() * .5, ICE, 4, [0, 0], r);
  }, [1.6, 3, 1.2]);
  const peak = (K, r, x, y, rad, h, lean) => {
    K.spike(x, y, 0, rad, h, 'dstone', 7, [lean, 0], r);
    K.spike(x + lean * .62, y + .08, h * .6, rad * .43, h * .43, 'snow', 7, [lean * .4, 0], r);
  };
  P.add('peakL', (K, e, r) => peak(K, r, 0, -.6, 1.4, 2.8, -.3), [2.2, 4.4, 1.6]);
  P.add('peakR', (K, e, r) => peak(K, r, .1, -.5, 1.5, 3.2, .35), [2.4, 4.8, 1.6]);
  P.add('tooth', (K, e, r) => { // the Tooth: the fang of a mountain the giant tore itself out of
    peak(K, r, -2.1, -.4, 1.5, 4.0, -.15);
    // the fang itself, curving as it climbs
    const ring = (cx, z, rad) => Array.from({ length: 8 }, (_, i) => { const a = i * TAU / 8 + .2, k = 1 + (r() - .5) * .22; return [cx + Math.cos(a) * rad * k, -.2 + Math.sin(a) * rad * .75 * k, z]; });
    const spine = [[0, 0, 2.3], [.05, 1.6, 1.85], [.3, 3.2, 1.45], [.75, 4.6, 1.05], [1.4, 5.8, .62], [2.15, 6.8, .03]];
    const rings = spine.map(([x, z, rad]) => ring(x, z, rad));
    for (let n = 0; n + 1 < rings.length; n++) {
      const A = rings[n], B = rings[n + 1];
      K.solid(A.map((p, i) => [p, A[(i + 1) % 8], B[(i + 1) % 8], B[i]]).concat(n + 2 === rings.length ? [] : [B]), n >= 3 ? 'snow' : n === 2 ? 'rock' : 'dstone', {});
    }
    peak(K, r, 1.9, -.1, 1.2, 3.1, -.1);
    K.glow([.3, .9, 3.0], 1.9, '90,220,255', .5); // where it tore free, still lit from inside
    const crack = [[-.35, .95, 1.0], [.2, 1.0, 2.1], [-.05, 1.0, 2.9], [.45, .95, 3.7], [.35, .9, 4.5]];
    for (let i = 0; i + 1 < crack.length; i++) { K.line(crack[i], crack[i + 1], 'rgba(90,220,255,.55)', .26 - i * .04); K.line(crack[i], crack[i + 1], '#e4fbff', .08 - i * .012); }
    K.line(crack[2], [-.6, 1.0, 3.4], '#8fe8ff', .05); K.line(crack[1], [.8, 1.0, 2.5], '#8fe8ff', .05);
    for (let i = 0; i < 9; i++) { const x = -2 + i * .5 + r() * .2; K.spike(x, 1.15, 0, .13, .5 + r() * 1.1, ICE, 4, [0, 0], r); }
  }, [6.4, 10, 2]);
  P.add('icecluster', (K, e, r) => {
    K.shadow(.6, .3); K.glow([0, 0, .5], 1.15, '90,215,255', .42);
    K.spike(0, 0, 0, .28, 1.55 + r() * .5, ICE, 6, [r() * .3 - .15, 0], r);
    for (let i = 0; i < 4; i++) { const a = i * 1.7 + r(); K.spike(Math.cos(a) * .34, Math.sin(a) * .34, 0, .15 + r() * .08, .5 + r() * .6, ICE, 5, [Math.cos(a) * .25, Math.sin(a) * .25], r); }
    K.glow([0, 0, 1.2], .5, '220,250,255', .35);
  }, [1.4, 3, 1]);
  P.add('frozen', (K, e, r) => { // someone who came for the giant, caught mid-charge
    K.shadow(.5, .36); K.patch(0, 0, .62, ICE, r, .9);
    const t = r() < .5 ? 1 : -1;
    K.limb([-.14, 0, 0], [-.08, 0, .5], .16, .2, 'iron'); K.limb([.2, .1, 0], [.06, 0, .5], .16, .2, 'iron');
    K.frustum(0, 0, .46, 1.05, .2, .27, 7, 'stone'); K.frustum(0, 0, 1.08, 1.34, .15, .12, 7, 'iron');
    K.limb([.2 * t, 0, .95], [.46 * t, .1, 1.35], .12, .1, 'iron'); K.line([.46 * t, .1, 1.35], [.6 * t, .1, 2.0], '#c9d6e2', .07); K.line([.36 * t, .1, 1.43], [.58 * t, .1, 1.3], '#8c97a6', .06);
    K.flat([[-.42 * t, .26, .55], [-.12 * t, .3, .62], [-.14 * t, .3, 1.08], [-.44 * t, .26, 1.02]], '#59627a', '#20242f', .03);
    K.spike(-.3, -.18, 0, .2, 1.0 + r() * .3, ICE, 5, [-.12, 0], r); K.spike(.34, .08, 0, .17, .7, ICE, 5, [.16, 0], r); K.spike(.02, .34, 0, .14, .45, ICE, 5, [0, .1], r);
    const hex = (z, rad) => Array.from({ length: 6 }, (_, i) => [Math.cos(i * TAU / 6 + .3) * rad, Math.sin(i * TAU / 6 + .3) * rad, z]);
    const A = hex(0, .56), B = hex(1.5, .44), top = [0, 0, 1.95];
    for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; if (Math.sin((i + .5) * TAU / 6 + .3) < -.2) continue;
      K.flat([A[i], A[j], B[j], B[i]], 'rgba(150,215,255,.2)', 'rgba(225,248,255,.6)', .02); K.flat([B[i], B[j], top], 'rgba(200,240,255,.3)', 'rgba(235,250,255,.65)', .02); }
    K.line([A[1][0], A[1][1], .25], [B[1][0], B[1][1], 1.3], 'rgba(255,255,255,.75)', .05);
    K.glow([0, .2, .8], 1.0, '150,225,255', .34);
  }, [1.3, 2.9, 1]);
  P.add('pine', (K, e, r) => {
    const s = .9 + r() * .3; K.shadow(.62, .34);
    K.frustum(0, 0, 0, .5 * s, .14, .1, 6, 'bark');
    for (const [z, rad, h] of [[.34, .72, .95], [.9, .56, .85], [1.45, .4, .8]]) {
      K.spike(0, 0, z * s, rad * s, h * s, 'moss', 8, [0, 0], r);
      K.spike(0, 0, (z + h * .42) * s, rad * s * .6, h * s * .6, 'snow', 8, [0, 0], r);
    }
  }, [1.3, 3.4, 1]);
  P.add('ribs', (K, e, r) => { // the bones of something that was as big
    K.shadow(1.0, .3);
    for (let i = 0; i < 4; i++) { const x = -.85 + i * .55, h = 2.15 - Math.abs(i - 1.5) * .34;
      for (const side of [-1, 1]) { K.limb([x, side * .55, 0], [x + .08, side * .55, h * .62], .24, .17, 'bone'); K.limb([x + .08, side * .55, h * .62], [x + .24, side * .12, h], .17, .05, 'bone'); } }
    K.limb([-1.05, 0, .1], [1.05, 0, .2], .28, .18, 'bone');
  }, [2.2, 3.6, 1.4]);
  P.add('skull', (K, e, r) => {
    K.shadow(1.0, .38);
    K.rock(0, 0, .1, .82, 1.05, 'bone', r); K.box(0, .6, 0, .38, .5, .26, 0, 'bone');
    for (const q of [-1, 1]) { K.limb([q * .6, -.1, .8], [q * 1.15, -.1, 1.05], .3, .22, 'bone'); K.limb([q * 1.15, -.1, 1.05], [q * 1.35, -.1, 1.9], .22, .02, 'bone'); }
    for (const q of [-1, 1]) { K.dot([q * .3, .8, .76], .17, '#0d1420'); K.glow([q * .3, .82, .76], .38, '90,220,255', .85); }
    for (let i = -2; i <= 2; i++) K.spike(i * .16, 1.02, .02, .07, .26, 'bone', 4, [0, .04], r);
  }, [2.4, 3.6, 1.6]);
  P.add('brazier', (K, e, r) => { // the last warm thing on the mountain
    K.shadow(.48, .36); K.glow([0, 0, .1], 1.3, '255,140,50', .3);
    K.frustum(0, 0, 0, .14, .34, .28, 8, 'dstone'); K.frustum(0, 0, .14, .66, .1, .09, 6, 'iron'); K.frustum(0, 0, .66, .94, .16, .38, 8, 'iron');
    flame(K, 0, 0, .9, .85, .3, '#e8561c'); flame(K, -.05, .06, .9, .62, .22, '#ff9a2a'); flame(K, .05, .1, .9, .38, .13, '#ffe08a');
    K.glow([0, 0, 1.25], 1.05, '255,160,70', .55);
  }, [1.4, 2.8, 1]);
  P.add('banner', (K, e, r) => {
    K.shadow(.3, .3); K.rock(0, 0, 0, .3, .24, 'rock', r, { top: 'snow' });
    K.line([0, 0, 0], [.08, 0, 2.3], '#3b2616', .1); K.line([-.22, 0, 2.12], [.46, 0, 2.2], '#3b2616', .07);
    K.flat([[-.18, .02, 2.1], [.44, .02, 2.18], [.4, .02, 1.4], [.56, .02, .98], [.24, .02, 1.2], [.1, .02, .86], [-.06, .02, 1.3], [-.24, .02, 1.1]], '#8d2230', '#3a0a12', .025);
    K.line([.12, .04, 1.95], [.14, .04, 1.45], '#d9b45a', .07); K.line([-.02, .04, 1.72], [.3, .04, 1.75], '#d9b45a', .06);
  }, [1.3, 3.2, 1]);

  // ---- the night behind the board ----
  const seeded = a => () => (a = (a * 16807) % 2147483647) / 2147483647;
  function backdrop(g, w, h, level) {
    const r = seeded(91);
    g.save();
    const sky = g.createLinearGradient(0, 0, 0, h * .8);
    sky.addColorStop(0, 'rgba(10,16,30,0)'); sky.addColorStop(.1, level > 1 ? '#1a1038' : '#0b1533'); sky.addColorStop(.42, level > 1 ? '#3a1f56' : '#173a63'); sky.addColorStop(1, 'rgba(16,30,48,0)');
    g.fillStyle = sky; g.fillRect(0, 0, w, h * .8);
    for (let i = 0; i < 90; i++) { const x = r() * w, y = h * (.04 + r() * .3), s = r() < .1 ? 1.8 : 1; g.fillStyle = `rgba(230,244,255,${.3 + r() * .6})`; g.fillRect(x, y, s, s); }
    const Q = 6, au = document.createElement('canvas'); au.width = Math.ceil(w / Q); au.height = Math.ceil(h * .5 / Q);
    const q = au.getContext('2d'), tones = level > 1 ? ['190,90,255', '255,90,170', '120,110,255'] : ['60,255,190', '60,200,255', '150,120,255'];
    q.globalCompositeOperation = 'lighter';
    for (let band = 0; band < 3; band++) {
      const base = h * (.08 + band * .05), amp = h * (.035 + band * .008), ph = band * 2.1;
      for (let x = 0; x <= w; x += Q) {
        const y = base + Math.sin(x / w * 5 + ph) * amp + Math.sin(x / w * 13 + ph * 2) * amp * .35, len = h * (.1 + .07 * Math.abs(Math.sin(x / 33 + band)));
        const a = (.1 + .12 * Math.abs(Math.sin(x / 47 + ph) * Math.sin(x / 19 + band))) * (level > 0 ? 1.35 : 1), gr = q.createLinearGradient(0, y / Q, 0, (y + len) / Q);
        gr.addColorStop(0, `rgba(${tones[band]},0)`); gr.addColorStop(.72, `rgba(${tones[band]},${a})`); gr.addColorStop(1, `rgba(${tones[band]},0)`);
        q.fillStyle = gr; q.fillRect(x / Q, y / Q, 1.6, len / Q);
      }
    }
    g.globalCompositeOperation = 'lighter'; g.imageSmoothingQuality = 'high'; g.drawImage(au, 0, 0, au.width * Q, au.height * Q);
    g.globalCompositeOperation = 'source-over';
    // two ranges of mountains
    for (const [base, tall, body, snow, n] of [[.3, .13, '#16284a', '#4f6f99', 6], [.36, .1, '#101f39', '#35527a', 8]]) {
      for (let i = -1; i <= n; i++) {
        const cx = (i + .5 + (r() - .5) * .5) * w / n, ht = h * tall * (.6 + r() * .8), half = w / n * (.8 + r() * .5), by = h * base + h * .05;
        g.fillStyle = body; g.beginPath(); g.moveTo(cx - half, by); g.lineTo(cx, by - ht); g.lineTo(cx + half, by); g.closePath(); g.fill();
        g.fillStyle = snow; g.beginPath(); g.moveTo(cx, by - ht); g.lineTo(cx + half * .34, by - ht * .66); g.lineTo(cx + half * .1, by - ht * .72); g.lineTo(cx - half * .06, by - ht * .58); g.lineTo(cx - half * .3, by - ht * .7); g.closePath(); g.fill();
      }
    }
    const fog = g.createLinearGradient(0, h * .33, 0, h * .55);
    fog.addColorStop(0, 'rgba(60,100,150,0)'); fog.addColorStop(.4, 'rgba(70,115,165,.38)'); fog.addColorStop(1, 'rgba(20,36,56,0)');
    g.fillStyle = fog; g.fillRect(0, h * .33, w, h * .22);
    for (let i = 0; i < 46; i++) { // cloud lying under the mountain's shelf
      const x = r() * w, y = h * (.72 + r() * .3), rx = w * (.08 + r() * .14), gr = g.createRadialGradient(0, 0, 0, 0, 0, rx);
      gr.addColorStop(0, `rgba(120,165,215,${.06 + r() * .08})`); gr.addColorStop(1, 'rgba(120,165,215,0)');
      g.save(); g.translate(x, y); g.scale(1, .34); g.fillStyle = gr; g.fillRect(-rx, -rx, rx * 2, rx * 2); g.restore();
    }
    g.restore();
  }

  // ---- the tarn ----
  const A = { key: KEY, centre: [6, 8], lake: new Set(M.lake.map(c => c.join(','))), cracked: new Set(), holes: new Set(), backdrop };
  A.reset = () => { A.cracked.clear(); A.holes.clear(); };
  A.level = () => { const s = window.BOSS && BOSS.state(); return s ? s.phase : 0; };
  A.sig = () => A.level() + ':' + A.cracked.size + ':' + A.holes.size;
  // The top of one hex, drawn over the snow: C its corners, (x, y) its place.
  // The other one, still asleep under the ice: at(u, v) puts a point (hex units from the tarn's middle) on the screen.
  function sleeper(g, at, R, lvl) {
    const shape = (pts, col) => { g.beginPath(); pts.forEach(([u, v], i) => { const p = at(u, v); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }); g.closePath(); g.fillStyle = col; g.fill(); };
    const dark = 'rgba(3,18,48,.5)';
    shape([[-1.5, -2.2], [0, -2.7], [1.5, -2.2], [2.3, -.7], [1.9, 1], [1.1, 2.4], [0, 2.9], [-1.1, 2.4], [-1.9, 1], [-2.3, -.7]], dark); // the face
    for (const q of [-1, 1]) {
      shape([[q * 1.7, -1.9], [q * 3.1, -3.0], [q * 3.3, -2.5], [q * 2.2, -1.1]], dark);          // horns
      shape([[q * .35, -.65], [q * 1.55, -1.15], [q * 1.45, -.45], [q * .6, -.2]], 'rgba(1,8,28,.6)'); // eye sockets
      const e = at(q * .95, -.6), rr = R * (lvl > 1 ? 1.35 : lvl ? 1.1 : .85), gr = g.createRadialGradient(e[0], e[1], 0, e[0], e[1], rr), c = lvl > 1 ? '255,120,210' : '130,250,255';
      gr.addColorStop(0, `rgba(235,255,255,${lvl ? 1 : .85})`); gr.addColorStop(.25, `rgba(${c},${lvl ? .75 : .55})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(e[0] - rr, e[1] - rr, rr * 2, rr * 2);
    }
    shape([[-.3, -.1], [.3, -.1], [.45, .9], [0, 1.15], [-.45, .9]], 'rgba(1,8,28,.35)');
    shape([[-1.1, 1.55], [-.6, 1.4], [0, 1.6], [.6, 1.4], [1.1, 1.55], [.6, 1.95], [-.6, 1.95]], 'rgba(1,8,28,.55)');
    for (let i = -2; i <= 2; i++) shape([[i * .34 - .12, 1.48], [i * .34 + .12, 1.48], [i * .34, 1.82]], 'rgba(150,215,240,.45)'); // teeth
  }
  A.paint = (g, C, x, y, cx, cy, R, at) => {
    const k = x + ',' + y, r = seeded(1 + x * 131 + y * 977), lvl = A.level();
    const path = () => { g.beginPath(); C.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.closePath(); };
    const toward = (i, f) => [cx + (C[i][0] - cx) * f, cy + (C[i][1] - cy) * f];
    if (A.holes.has(k)) { // black water, a broken rim and the floes left in it
      path(); const gr = g.createRadialGradient(cx, cy, 0, cx, cy, R * 1.1); gr.addColorStop(0, '#020a18'); gr.addColorStop(1, '#0c3452'); g.fillStyle = gr; g.fill();
      g.strokeStyle = 'rgba(70,170,215,.45)'; g.lineWidth = Math.max(1, R * .05); for (const q of [-.16, .18]) { g.beginPath(); g.moveTo(cx - R * .4, cy + q * R); g.quadraticCurveTo(cx, cy + q * R - R * .1, cx + R * .4, cy + q * R); g.stroke(); }
      for (let n = 0; n < 3; n++) { const i = Math.floor(r() * 6), c = toward(i, .5 + r() * .24), s = R * (.14 + r() * .14);
        g.beginPath(); for (let j = 0; j < 5; j++) { const a = j * TAU / 5 + r(), k2 = s * (.6 + r() * .7); const px = c[0] + Math.cos(a) * k2, py = c[1] + Math.sin(a) * k2 * .55; j ? g.lineTo(px, py) : g.moveTo(px, py); } g.closePath();
        g.fillStyle = '#d8f2ff'; g.fill(); g.strokeStyle = '#3f86ad'; g.lineWidth = 1; g.stroke(); }
      path(); g.strokeStyle = 'rgba(190,236,255,.85)'; g.lineWidth = Math.max(1, R * .08); g.stroke();
      return;
    }
    if (!A.lake.has(k)) { // snow: soft drifts and glints
      if (r() < .4) { g.fillStyle = 'rgba(255,255,255,.24)'; g.beginPath(); g.ellipse(cx + (r() - .5) * R * .6, cy + (r() - .5) * R * .3, R * (.3 + r() * .3), R * .12, r() - .5, 0, TAU); g.fill(); }
      if (r() < .35) { g.fillStyle = '#ffffff'; const sx = cx + (r() - .5) * R, sy = cy + (r() - .5) * R * .5; g.fillRect(sx, sy, 1.5, 1.5); }
      return;
    }
    path(); const gr = g.createLinearGradient(cx - R, cy - R * .7, cx + R, cy + R * .7);
    gr.addColorStop(0, '#7fd0f2'); gr.addColorStop(.5, '#2a7cbc'); gr.addColorStop(1, '#154a86'); g.fillStyle = gr; g.fill();
    if (at) { g.save(); path(); g.clip(); sleeper(g, at, R, lvl); g.restore(); path(); }
    g.strokeStyle = 'rgba(214,244,255,.5)'; g.lineWidth = Math.max(1, R * .08); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.42)'; g.lineWidth = Math.max(.8, R * .06); g.beginPath(); const gx = cx - R * .35 + r() * R * .3; g.moveTo(gx, cy + R * .12); g.lineTo(gx + R * .38, cy - R * .18); g.stroke();
    const broke = A.cracked.has(k), n = broke ? 6 : lvl > 0 ? 3 : (r() < .45 ? 1 : 0);
    const lines = [];
    for (let i = 0; i < n; i++) { const e = Math.floor(r() * 6), m = toward(e, .45 + r() * .2); lines.push([[cx + (r() - .5) * R * .3, cy + (r() - .5) * R * .2], [m[0] + (r() - .5) * R * .3, m[1] + (r() - .5) * R * .2], toward(e, .98)]); }
    const draw = (col, lw) => { g.strokeStyle = col; g.lineWidth = lw; for (const L of lines) { g.beginPath(); g.moveTo(...L[0]); g.lineTo(...L[1]); g.lineTo(...L[2]); g.stroke(); } };
    if (lvl > 0 || broke) draw(broke || lvl > 1 ? 'rgba(90,240,255,.5)' : 'rgba(90,220,255,.28)', Math.max(2.5, R * .2));
    draw(broke ? '#ffffff' : 'rgba(225,250,255,.85)', Math.max(.8, R * (broke ? .07 : .045)));
  };
  // A stomp landing once the Colossus is hurt: the whole tarn shudders. Ice it cracked before gives way (never under anyone,
  // and never more than half the tarn), and the bare ice under the stomp cracks. Returns the hexes now open.
  A.stomped = (tiles, level, empty) => {
    const open = [];
    if (level < 1) return open;
    for (const k of [...A.cracked]) {
      const [x, y] = k.split(',').map(Number);
      if (open.length >= 1 + level || A.holes.size >= 9 || !empty(x, y)) continue;
      A.cracked.delete(k); A.holes.add(k); open.push([x, y]);
    }
    let cracks = 0;
    for (const [x, y] of tiles) { const k = x + ',' + y; if (A.lake.has(k) && !A.holes.has(k) && !A.cracked.has(k) && cracks < 5) { A.cracked.add(k); cracks++; } }
    return open;
  };
  // One hex of the Colossus's ice wall: a cluster of faceted ice, wide enough to close up with its neighbours. up: 0 to 1 while
  // it shoots out of the ground. Returns the screen height of its top. The same hex always grows the same crystals.
  A.wall = (g, cx, cy, R, x, y, up) => {
    const r = seeded(7 + x * 311 + y * 1733), base = cy + R * .3;
    const face = (pts, fill) => { g.beginPath(); pts.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.closePath(); g.fillStyle = fill; g.fill(); };
    const line = (a, b, col, w) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); };
    const shade = (y0, y1, top, foot) => { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, top); gr.addColorStop(1, foot); return gr; };
    g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
    const glow = g.createRadialGradient(cx, base - R * .2, 0, cx, base - R * .2, R * 1.25); // cold light pooling at its foot
    glow.addColorStop(0, 'rgba(110,225,255,.45)'); glow.addColorStop(1, 'rgba(110,225,255,0)'); g.fillStyle = glow; g.fillRect(cx - R * 1.3, base - R * 1.4, R * 2.6, R * 2);
    // a crystal: foot middle at (dx, dy), half width w, height h, its point leaning by lean (all in hex radii)
    const crystal = (dx, dy, w, h, lean) => {
      const X = cx + dx * R, B = base + dy * R, W = w * R, H = h * R * up, tip = [X + lean * R, B - H],
        sl = [X - W * .8 + lean * R * .5, B - H * (.7 + r() * .12)], sr = [X + W * .8 + lean * R * .5, B - H * (.6 + r() * .14)], mid = [X + W * .12 + lean * R * .55, B - H * .66],
        bl = [X - W, B], bm = [X + W * .14, B + W * .28], br = [X + W, B];
      face([bl, sl, mid, bm], shade(B - H, B, 'rgba(238,252,255,.97)', 'rgba(92,176,226,.96)')); // the lit side
      face([bm, mid, sr, br], shade(B - H, B, 'rgba(126,200,240,.96)', 'rgba(30,86,148,.97)'));   // the side in shadow
      face([sl, tip, mid], '#f4fdff'); face([mid, tip, sr], '#9fdcf8');
      for (const [a, b] of [[bl, sl], [sl, tip], [tip, sr], [sr, br]]) line(a, b, 'rgba(24,72,120,.85)', Math.max(1, R * .045));
      line(bm, mid, 'rgba(255,255,255,.85)', Math.max(1, R * .05)); line(mid, tip, 'rgba(255,255,255,.9)', Math.max(1, R * .04));
      line([X - W * .5, B - H * .14], [X - W * .34 + lean * R * .3, B - H * .52], 'rgba(255,255,255,.6)', Math.max(1, R * .07)); // a glint down the face
      line([X + W * .55, B - H * .2], [X + W * .22, B - H * .34], 'rgba(200,245,255,.5)', 1); line([X + W * .22, B - H * .34], [X + W * .48, B - H * .48], 'rgba(200,245,255,.5)', 1); // a flaw inside
    };
    crystal(-.46, -.12, .34, 1.45 + r() * .3, -.14 - r() * .1); // the two behind
    crystal(.48, -.1, .32, 1.35 + r() * .35, .12 + r() * .1);
    crystal(.02, .02, .46, 2.02 + r() * .12, (r() - .5) * .2);   // the tall one
    crystal(-.62, .14, .25, .8 + r() * .3, -.16);                // and the teeth in front
    crystal(.6, .16, .24, .7 + r() * .3, .16);
    crystal(-.14 + r() * .28, .24, .2, .5 + r() * .25, (r() - .5) * .2);
    for (let i = 0; i < 7; i++) { // snow and broken ice heaped where it came through
      const px = cx + (i - 3) * R * .27 + (r() - .5) * R * .1, py = base + R * (.14 + r() * .14);
      g.fillStyle = i % 3 ? '#eef9ff' : '#bfe6fa'; g.beginPath(); g.ellipse(px, py, R * (.14 + r() * .08), R * (.07 + r() * .04), 0, 0, TAU); g.fill();
    }
    g.restore();
    return base - R * 2.1 * up;
  };
  window.ARENA_TOOTH = A;

  // ---- falling snow, over the board only; heavier with each phase ----
  let cv = null, flakes = [], last = 0;
  const calm = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  function snow(t) {
    requestAnimationFrame(snow);
    if (t - last < 33) return;
    const dt = Math.min(80, t - last); last = t;
    const board = document.getElementById('cv'), on = !calm() && typeof MAPKEY !== 'undefined' && MAPKEY === KEY && typeof SCENE !== 'undefined' && !SCENE && board && board.offsetParent;
    if (!on) { if (cv) { cv.remove(); cv = null; flakes = []; } return; }
    const host = board.parentElement;
    if (!cv || cv.parentElement !== host) { if (cv) cv.remove(); cv = document.createElement('canvas'); cv.id = 'snowfall'; cv.style.cssText = 'position:absolute;pointer-events:none;z-index:2'; host.appendChild(cv); }
    const w = board.clientWidth, h = board.clientHeight, lvl = A.level();
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; flakes = []; }
    cv.style.left = board.offsetLeft + 'px'; cv.style.top = board.offsetTop + 'px';
    const want = [70, 120, 200][lvl] || 70, g = cv.getContext('2d');
    while (flakes.length < want) flakes.push({ x: Math.random() * w, y: Math.random() * h, s: .6 + Math.random() * 1.7, p: Math.random() * TAU });
    g.clearRect(0, 0, w, h); g.fillStyle = '#eef8ff';
    for (const f of flakes) {
      f.y += f.s * dt * (.018 + lvl * .014); f.x += (Math.sin(t / 900 + f.p) * .012 + lvl * .035) * dt * f.s;
      if (f.y > h) { f.y = -3; f.x = Math.random() * w; } if (f.x > w) f.x -= w; if (f.x < 0) f.x += w;
      const edge = Math.min(1, f.y / (h * .12), (h - f.y) / (h * .12));
      g.globalAlpha = Math.max(0, edge) * (.35 + f.s * .25); g.beginPath(); g.arc(f.x, f.y, f.s, 0, TAU); g.fill();
    }
  }
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(snow);
})();
