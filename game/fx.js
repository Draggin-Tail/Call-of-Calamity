/* Placeholder battle effects: projectiles, impacts, heal/buff pulses, damage numbers, death fade, small screen shake.
   Everything is drawn in code on a transparent canvas laid over the board. No art files.
   Visual only: it never changes a rule, and the headless sim does not load it.

   Hooks (called by index.html):  FX.cast(u, id, A, target, tile)   when a skill resolves (returns flight time in ms)
                                  FX.num(unit, amount, opts)        damage / heal / shield numbers
                                  FX.status(unit, kind)             'buff' | 'debuff' pulse
                                  FX.death(unit)                    fade-out ghost
                                  FX.summon(x, y)
   Setup:  FX.init({ proj(x, y, lift) -> [px, py, R], footprint(u, A, tile) -> [[x,y]..], dist(a, b), host: element })
   Tuning: the STYLE tables below. ELEMENT colours come from ability tags; OVERRIDE changes one ability by id.
   Setting: FX.level = 0 (off) | 1 (fast) | 2 (normal). Saved in localStorage when available.
   Spells use sprite-sheet art when fx_sprites.js and fx_index.js are loaded (see spellFx below); everything else, and spells
   if the art is missing, uses the drawn effects in this file. FX.settle() gives the ms left until the last spell's hit has played.
   The casting sequence (phase B): FX.chargeStart / chargeEnd / chargeBreak keep a magic circle under a charging caster (drawn by
   sprites.js through FX.under), FX.prelude(u, id, A, t, aim) plays the wind-up, dim, camera and banner before a spell resolves
   (a promise; resolved at once when effects are off), FX.skipSeq() cuts it short. Banner setting: FX.banner 0 off | 1 names | 2 full. */
// a looks-only random of its own (shakes, spoken lines): Math.random is the battle's, and a seeded test must see the same draws in the game and the sim
let lookSeed = 54321; const lookRnd = () => { lookSeed = (lookSeed * 1664525 + 1013904223) | 0; return (lookSeed >>> 0) / 4294967296; };
(function () {
  const ELEMENT = { fire: '#ff7a33', frost: '#8fd8ff', lightning: '#ffe14d', holy: '#fff0a0', shadow: '#a064d8', nature: '#7cc480', poison: '#8bd04a', arcane: '#c28bff', mind: '#ff8fd0', spirit: '#9fe6e0', bleed: '#d94141', song: '#ffd27a', physical: '#e9e4d3' };
  const ORDER = ['fire', 'frost', 'lightning', 'holy', 'shadow', 'poison', 'nature', 'arcane', 'mind', 'spirit', 'bleed', 'song', 'physical'];
  // proj: arrow | orb | bolt | lob | none (melee and self skills use an impact only). impact: slash | burst | none. Add entries by ability id to change one skill.
  const OVERRIDE = {
    stone_toss: { proj: 'lob', color: '#b9a98a' },
    pocket_sand: { proj: 'lob', color: '#d9c28a', impact: 'puff' }
  };
  const ALIAS = { cold: 'frost', electric: 'lightning', dark: 'shadow' }; // element tags that are drawn with art keyed by an older name
  const SPEED = [0, 0.6, 1]; // time scale by level: off, fast, normal

  let ctx = null, ov = null, g = null, list = [], raf = 0, lag = 0, shake = null, host = null, curEl = 'physical';
  const now = () => performance.now();
  const FX = { level: 2, lag: 0 };
  try { const v = localStorage.getItem('fxlevel'); if (v !== null && +v >= 0 && +v <= 2) FX.level = +v; } catch (e) { }
  const sp = () => SPEED[FX.level] || 0;
  const calm = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

  function styleOf(id, A) {
    const o = OVERRIDE[id] || {}, tags = (A.tags || []).map(t => ALIAS[t] || t);
    let el = ORDER.find(t => tags.includes(t)) || (tags.includes('magic') && !tags.includes('physical') ? 'arcane' : 'physical');
    const col = o.color || ELEMENT[el];
    const ranged = tags.includes('ranged') || ((A.r || 1) > 1 && !(A.k === 'dmg' && tags.includes('melee'))), brew = !!(A.mix || A.vial), spell = tags.includes('spell') || brew || !!A.show;   // the Alchemist's flasks are drawn as spells that are thrown
    let proj = o.proj || (brew ? 'lob' : undefined);
    if (!proj) {
      if (A.k === 'self' || A.k === 'trap') proj = 'none';
      else if (!ranged) proj = 'none';
      else if (el === 'lightning') proj = 'bolt';
      else if (spell || A.k === 'heal' || A.k === 'buff' || A.k === 'debuff') proj = 'orb';
      else proj = 'arrow';
    }
    let impact = o.impact;
    if (!impact) impact = (A.k === 'dmg' && !spell && !ranged) ? 'slash' : (A.k === 'dmg' && !spell) ? 'hit' : 'burst';
    return { col, proj, impact, el, kind: A.k, spell };
  }

  // times given in ms at normal speed; scaled by the setting (fast = shorter)
  const T = ms => ms * (sp() || 1);
  function addT(delay, dur, draw) { list.push({ t0: now() + T(delay), dur: T(dur), draw }); kick(); }

  function ensure() {
    if (ov || !ctx) return !!ov;
    host = ctx.host; ov = document.createElement('canvas'); ov.id = 'fxc';
    ov.style.cssText = 'position:absolute;pointer-events:none;z-index:3;left:0;top:0';
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    host.appendChild(ov); g = ov.getContext('2d'); return true;
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  function frame() {
    raf = 0; if (!ensure()) return;
    const cv = ctx.canvas(), t = now();
    if (ov.width !== cv.width || ov.height !== cv.height) { ov.width = cv.width; ov.height = cv.height; }
    ov.style.left = cv.offsetLeft + 'px'; ov.style.top = cv.offsetTop + 'px'; ov.style.width = cv.clientWidth + 'px'; ov.style.height = cv.style.height || cv.clientHeight + 'px';
    const dpr = cv.width / (cv.clientWidth || cv.width);
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, ov.width, ov.height);
    drawDim(g, t);
    list = list.filter(e => t < e.t0 + e.dur);
    for (const e of list) { if (t < e.t0) continue; const p = Math.min(1, (t - e.t0) / e.dur); g.save(); try { e.draw(g, p); } catch (err) { e.dur = 0; } g.restore(); }
    // shake
    if (shake && calm()) shake = null; // reduced motion: no shaking
    if (shake) { const q = (t - shake.t0) / shake.dur; if (q >= 1) { host.style.transform = ''; shake = null; } else if (q >= 0) { const a = shake.amp * (1 - q); host.style.transform = `translate(${(lookRnd() - .5) * 2 * a}px,${(lookRnd() - .5) * 2 * a}px)`; } }
    const sheets = window.FXS ? FXS.draw(g, t) : false;
    if (list.length || shake || sheets || dimA > 0.005 || seqOn) raf = requestAnimationFrame(frame);
    else { g.clearRect(0, 0, ov.width, ov.height); }
  }
  const pt = (x, y, lift) => ctx.proj(x, y, lift || 0);
  // The figure on a tile (SPR.shape: sheets differ a lot in height). foot, head: tile radii above the hex centre; k: its height against the
  // 32 px figures the effects were first drawn for, held within reason. Kept for a moment per tile, so an effect on a unit that falls or leaves does not jump.
  const FIG0 = { foot: -0.1, head: 1.3 }, FIG_H = 1.4, seenFig = new Map();
  const figK = f => Math.max(0.85, Math.min(1.6, (f.head - f.foot) / FIG_H));
  function shapeOf(u) { let s = null; try { s = u && ctx.shape && !(ctx.hidden && ctx.hidden(u)) && ctx.shape(u); } catch (e) { } return s || FIG0; }
  function figAt(x, y) {
    const key = x + ',' + y, u = ctx.unitOn && ctx.unitOn(x, y), t = now();
    if (u) { const f = shapeOf(u); seenFig.set(key, { f, t }); return f; }
    const o = seenFig.get(key); if (o && t - o.t < 2500) return o.f; if (o) seenFig.delete(key); return FIG0;
  }
  const body = (x, y) => { const f = figAt(x, y), R = pt(x, y, 0)[2]; return pt(x, y, (f.foot + (f.head - f.foot) * 0.46) * R); };
  // the figure's feet and a radius in proportion to it: for drawings laid out over a body from the feet up
  // the same for a unit, wherever it is seen: on its hex, or on its way to it (ctx.stand)
  const figPtOf = u => { const p = ctx.stand && ctx.stand(u); if (!p) return figPt(u.x, u.y); const f = shapeOf(u); return [p[0], p[1] - p[3] - f.foot * p[2], p[2] * figK(f)]; };
  const figPt = (x, y) => { const f = figAt(x, y), p = pt(x, y, 0); return [p[0], p[1] - f.foot * p[2], p[2] * figK(f)]; };

  // ---------- drawing helpers ----------
  function glow(g, x, y, r, col, a) { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = a; g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.globalAlpha = 1; }
  function tileFlash(x, y, col, p) { const [px, py, R] = pt(x, y, 0), a = (1 - p) * .65; g.globalAlpha = a; g.fillStyle = col; g.beginPath(); g.ellipse(px, py, R * .95 * (.6 + .4 * p), R * .95 * (.6 + .4 * p) * .5, 0, 0, 7); g.fill(); g.globalAlpha = a; g.strokeStyle = col; g.lineWidth = 2; g.stroke(); g.globalAlpha = 1; }
  function sparks(g, x, y, R, col, p, n, seed) { g.fillStyle = col; for (let i = 0; i < n; i++) { const an = (i / n) * 6.283 + seed, d = R * (.25 + 1.1 * p) * (.7 + ((i * 37) % 10) / 20); g.globalAlpha = 1 - p; g.beginPath(); g.arc(x + Math.cos(an) * d, y + Math.sin(an) * d * .8, Math.max(.8, R * .09 * (1 - p)), 0, 7); g.fill(); } g.globalAlpha = 1; }

  // ---------- impacts ----------
  // ---- seeded randomness and small shapes (stateless: everything is a function of progress p) ----
  const rr = (i, k) => { const x = Math.sin(i * 127.1 + (k || 0) * 311.7) * 43758.5453; return x - Math.floor(x); };
  const mix = (hex, amt) => { const n = parseInt(hex.slice(1), 16), r = n >> 16, gg = (n >> 8) & 255, b = n & 255, f = c => Math.round(c + (255 - c) * amt); return `rgb(${f(r)},${f(gg)},${f(b)})`; };
  function drop(g, x, y, s) { g.beginPath(); g.moveTo(x, y - s * 1.2); g.quadraticCurveTo(x + s * .9, y + s * .1, x, y + s * .8); g.quadraticCurveTo(x - s * .9, y + s * .1, x, y - s * 1.2); g.fill(); }
  function flame(g, x, y, s, col, col2) { g.fillStyle = col; g.beginPath(); g.moveTo(x, y - s * 1.7); g.quadraticCurveTo(x + s * 1.1, y - s * .2, x + s * .4, y + s * .7); g.quadraticCurveTo(x, y + s * 1.0, x - s * .4, y + s * .7); g.quadraticCurveTo(x - s * 1.1, y - s * .2, x, y - s * 1.7); g.fill(); g.fillStyle = col2; g.beginPath(); g.moveTo(x, y - s * .7); g.quadraticCurveTo(x + s * .5, y + s * .1, x, y + s * .6); g.quadraticCurveTo(x - s * .5, y + s * .1, x, y - s * .7); g.fill(); }
  function shard(g, x, y, len, w, ang) { g.save(); g.translate(x, y); g.rotate(ang); g.beginPath(); g.moveTo(len, 0); g.lineTo(0, -w); g.lineTo(-len * .25, 0); g.lineTo(0, w); g.closePath(); g.fill(); g.restore(); }
  function star4(g, x, y, s) { g.beginPath(); g.moveTo(x, y - s); g.quadraticCurveTo(x, y, x + s, y); g.quadraticCurveTo(x, y, x, y + s); g.quadraticCurveTo(x, y, x - s, y); g.quadraticCurveTo(x, y, x, y - s); g.fill(); }
  function leaf(g, x, y, s, ang) { g.save(); g.translate(x, y); g.rotate(ang); g.beginPath(); g.ellipse(0, 0, s * 1.4, s * .6, 0, 0, 7); g.fill(); g.restore(); }
  function note(g, x, y, s) { g.beginPath(); g.ellipse(x, y, s * .6, s * .42, -.4, 0, 7); g.fill(); g.lineWidth = Math.max(1, s * .16); g.beginPath(); g.moveTo(x + s * .5, y - s * .1); g.lineTo(x + s * .5, y - s * 1.7); g.lineTo(x + s * 1.0, y - s * 1.3); g.stroke(); }
  function ringW(g, x, y, r, w, col, a) { g.globalAlpha = Math.max(0, a); g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.ellipse(x, y, r, r * .55, 0, 0, 7); g.stroke(); g.globalAlpha = 1; }

  // One element's impact on a body at (x, y); R = tile radius; p = 0..1
  function elementImpact(el, col, x, y, R, p) {
    const e = 1 - (1 - p) * (1 - p), fade = 1 - p;
    if (el === 'fire') {
      glow(g, x, y, R * (.5 + .9 * e), '#ff8a2b', fade * .9);
      for (let i = 0; i < 4; i++) { const fx = x + (rr(i, 1) - .5) * R * 1.0, fy = y + R * .25 - R * (.1 + 1.0 * e) * (.6 + rr(i, 2) * .6); g.globalAlpha = Math.sin(Math.min(1, p * 1.15) * 3.14); flame(g, fx, fy, R * (.22 + .12 * rr(i, 3)), '#ff6a1e', '#ffd36b'); }
      g.fillStyle = '#ffb347'; for (let i = 0; i < 9; i++) { const an = rr(i, 4) * 6.28, d = R * (.2 + 1.0 * e) * (.5 + rr(i, 5)); g.globalAlpha = fade; g.beginPath(); g.arc(x + Math.cos(an) * d, y - Math.abs(Math.sin(an)) * d * 1.1 - R * .2 * e, Math.max(.8, R * .07 * fade), 0, 7); g.fill(); }
    } else if (el === 'frost') {
      glow(g, x, y, R * (.5 + .7 * e), '#bfe9ff', fade * .7); ringW(g, x, y, R * (.3 + 1.0 * e), 2.5, '#e8f8ff', fade);
      g.fillStyle = '#d6f3ff'; for (let i = 0; i < 9; i++) { const an = i / 9 * 6.28 + .3, d = R * (.15 + .95 * e); g.globalAlpha = Math.min(1, fade * 1.6); shard(g, x + Math.cos(an) * d, y + Math.sin(an) * d * .8, R * (.34 - .12 * p), R * .1, an); }
      g.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { g.globalAlpha = Math.abs(Math.sin(p * 9 + i)) * fade; star4(g, x + (rr(i, 6) - .5) * R * 1.4, y + (rr(i, 7) - .6) * R * 1.2, R * .14); }
    } else if (el === 'lightning') {
      glow(g, x, y, R * (.4 + .9 * Math.sin(p * 3.14)), '#fff6b0', fade); g.strokeStyle = '#fffbe0'; g.lineCap = 'round'; g.lineJoin = 'round';
      const fl = Math.floor(p * 7); for (let i = 0; i < 6; i++) { const an = rr(i + fl, 8) * 6.28, L = R * (.5 + .7 * rr(i, 9)); g.globalAlpha = fade * (.5 + .5 * rr(fl + i, 10)); g.lineWidth = 2.2; g.strokeStyle = i % 2 ? '#ffe14d' : '#fffbe0'; g.beginPath(); g.moveTo(x, y); let px = x, py = y; for (let k = 1; k <= 3; k++) { px = x + Math.cos(an) * L * k / 3 + (rr(i * 7 + k + fl, 11) - .5) * R * .35; py = y + Math.sin(an) * L * k / 3 + (rr(i * 5 + k + fl, 12) - .5) * R * .35; g.lineTo(px, py); } g.stroke(); }
    } else if (el === 'holy') {
      const bw = R * .55 * Math.sin(Math.min(1, p * 1.3) * 3.14), gr = g.createLinearGradient(0, y - R * 2.6, 0, y + R * .3); gr.addColorStop(0, 'rgba(255,245,170,0)'); gr.addColorStop(.7, 'rgba(255,245,170,.9)'); gr.addColorStop(1, 'rgba(255,255,255,1)');
      g.globalAlpha = Math.max(0, fade + .2) * .85; g.fillStyle = gr; g.fillRect(x - bw, y - R * 2.6, bw * 2, R * 2.9); g.globalAlpha = 1; ringW(g, x, y + R * .2, R * (.3 + .9 * e), 2.5, '#fff6b8', fade);
      g.fillStyle = '#fff8c8'; for (let i = 0; i < 7; i++) { const ph = (p * 1.2 + i / 7) % 1; g.globalAlpha = Math.sin(ph * 3.14) * fade * 1.4; star4(g, x + (rr(i, 13) - .5) * R * 1.1, y + R * .2 - ph * R * 1.8, R * .13); }
    } else if (el === 'shadow') {
      glow(g, x, y, R * (.6 + .6 * e), '#3a1a5c', fade * .9); glow(g, x, y, R * (.35 + .4 * e), '#a064d8', fade * .55);
      g.strokeStyle = '#b98aff'; g.lineWidth = 2.4; g.lineCap = 'round'; for (let i = 0; i < 4; i++) { const a0 = i * 1.57 + p * 5, rad = R * (.25 + .8 * e); g.globalAlpha = fade; g.beginPath(); g.arc(x, y, rad, a0, a0 + 1.1); g.stroke(); }
      g.fillStyle = '#7a4cb0'; for (let i = 0; i < 6; i++) { g.globalAlpha = fade * .8; g.beginPath(); g.arc(x + (rr(i, 14) - .5) * R * 1.2, y - R * (.1 + 1.0 * e * rr(i, 15)), R * .08, 0, 7); g.fill(); }
    } else if (el === 'nature') {
      glow(g, x, y, R * (.4 + .6 * e), '#8ed17b', fade * .6); for (let i = 0; i < 9; i++) { const an = i / 9 * 6.28 + p * 3, d = R * (.2 + .9 * e); g.globalAlpha = fade; g.fillStyle = i % 2 ? '#6fbf5a' : '#a7e08a'; leaf(g, x + Math.cos(an) * d, y + Math.sin(an) * d * .75 - R * .2 * e, R * .13, an + p * 4); }
    } else if (el === 'poison') {
      glow(g, x, y, R * (.4 + .6 * e), '#7fc23a', fade * .6); g.strokeStyle = '#c5f07a'; g.lineWidth = 1.8; for (let i = 0; i < 7; i++) { const ph = (p + i / 7) % 1, bx = x + (rr(i, 16) - .5) * R * 1.0, by = y + R * .2 - ph * R * 1.5, br = R * (.07 + .09 * rr(i, 17)) * (1 + ph * .6); g.globalAlpha = Math.sin(ph * 3.14) * fade * 1.5; g.fillStyle = 'rgba(139,208,74,.45)'; g.beginPath(); g.arc(bx, by, br, 0, 7); g.fill(); g.stroke(); }
      g.fillStyle = '#8bd04a'; for (let i = 0; i < 5; i++) { const an = rr(i, 18) * 6.28, d = R * (.2 + .8 * e); g.globalAlpha = fade; drop(g, x + Math.cos(an) * d, y + Math.sin(an) * d * .7 + R * .35 * p * p, R * .09); }
    } else if (el === 'arcane') {
      ringW(g, x, y, R * (.5 + .55 * e), 2.2, '#d9b6ff', fade); ringW(g, x, y, R * (.32 + .35 * e), 1.6, '#c28bff', fade);
      g.save(); g.translate(x, y); g.scale(1, .55); g.rotate(p * 3); g.strokeStyle = '#e6d0ff'; g.lineWidth = 1.8; g.globalAlpha = fade; g.beginPath(); for (let i = 0; i < 6; i++) { const an = i * 1.047, rad = R * (.5 + .55 * e) * .85; g.lineTo(Math.cos(an) * rad, Math.sin(an) * rad); } g.closePath(); g.stroke(); g.restore();
      g.fillStyle = '#e6d0ff'; for (let i = 0; i < 7; i++) { const an = rr(i, 19) * 6.28, d = R * (.2 + .9 * e); g.globalAlpha = fade; star4(g, x + Math.cos(an) * d, y + Math.sin(an) * d * .7 - R * .3 * e, R * .1); }
    } else if (el === 'mind') {
      for (let k = 0; k < 3; k++) ringW(g, x, y - R * .3, R * (.25 + .8 * Math.max(0, e - k * .12)), 2, k % 2 ? '#ffb7e6' : '#ff8fd0', fade * (1 - k * .2));
      g.fillStyle = '#ffc9ec'; for (let i = 0; i < 5; i++) { g.globalAlpha = fade; star4(g, x + Math.cos(i * 1.26 + p * 4) * R * .6 * e, y - R * .3 + Math.sin(i * 1.26 + p * 4) * R * .35 * e, R * .1); }
    } else if (el === 'spirit') {
      glow(g, x, y - R * .3, R * (.5 + .5 * e), '#bff7f1', fade * .7); g.strokeStyle = '#d8fffb'; g.lineWidth = 2; g.lineCap = 'round'; for (let i = 0; i < 4; i++) { g.globalAlpha = fade * .9; g.beginPath(); for (let k = 0; k <= 8; k++) { const q = k / 8, wy = y + R * .3 - q * R * (.8 + e), wx = x + Math.sin(q * 6 + i * 1.6 + p * 4) * R * .22 + (i - 1.5) * R * .22; k ? g.lineTo(wx, wy) : g.moveTo(wx, wy); } g.stroke(); }
    } else if (el === 'bleed') {
      g.fillStyle = '#c42727'; for (let i = 0; i < 9; i++) { const an = -1.57 + (rr(i, 20) - .5) * 3, d = R * (.2 + .9 * e) * (.5 + rr(i, 21)); g.globalAlpha = fade; drop(g, x + Math.cos(an) * d, y + Math.sin(an) * d + R * .8 * p * p, R * (.07 + .05 * rr(i, 22))); }
      g.strokeStyle = '#ff6b6b'; g.lineWidth = Math.max(1.5, R * .09 * fade); g.lineCap = 'round'; g.globalAlpha = fade; g.beginPath(); g.moveTo(x - R * .5, y - R * .5); g.lineTo(x - R * .5 + R * 1.1 * Math.min(1, p * 2.5), y - R * .5 + R * 1.0 * Math.min(1, p * 2.5)); g.stroke();
    } else if (el === 'song') {
      for (let k = 0; k < 3; k++) { const q = Math.max(0, p - k * .14); ringW(g, x, y - R * .2, R * (.2 + 1.3 * q), 2.2, '#ffd27a', (1 - q) * (1 - k * .25)); }
      g.fillStyle = g.strokeStyle = '#fff0c0'; for (let i = 0; i < 2; i++) { const ph = (p + i * .4) % 1; g.globalAlpha = Math.sin(ph * 3.14); note(g, x + (i ? 1 : -1) * R * .45, y - R * (.1 + 1.0 * ph), R * .2); }
    } else { // physical
      glow(g, x, y, R * (.35 + .8 * e), '#fff', fade * .55); g.strokeStyle = '#fff6e0'; g.lineCap = 'round'; g.lineWidth = Math.max(1.5, R * .09 * fade);
      for (let i = 0; i < 8; i++) { const an = i / 8 * 6.28 + .2, r0 = R * (.15 + .35 * e), r1 = R * (.3 + .85 * e); g.globalAlpha = fade; g.beginPath(); g.moveTo(x + Math.cos(an) * r0, y + Math.sin(an) * r0 * .8); g.lineTo(x + Math.cos(an) * r1, y + Math.sin(an) * r1 * .8); g.stroke(); }
      g.fillStyle = '#d9c9a6'; for (let i = 0; i < 5; i++) { const an = rr(i, 23) * 6.28, d = R * (.2 + .7 * e); g.globalAlpha = fade * .7; g.beginPath(); g.arc(x + Math.cos(an) * d, y + R * .35 + Math.sin(an) * d * .3 - R * .2 * e, R * .07 * (1 + e), 0, 7); g.fill(); }
    }
    g.globalAlpha = 1;
  }

  // ---------- impacts ----------
  function impactAt(kind, col, tx, ty, delay) {
    if (kind === 'none') return; const el = curEl;
    addT(delay, kind === 'slash' ? 380 : 520, (g, p) => {
      const [x, y, R] = body(tx, ty);
      if (kind === 'slash') {
        g.strokeStyle = col; g.lineCap = 'round'; g.globalAlpha = 1 - p * p;
        for (const k of [0, 1]) { g.lineWidth = R * (.2 - .13 * p); g.beginPath(); const a0 = -2.3 + k * .5, a1 = a0 + 1.5 * Math.min(1, p * 2.2); g.arc(x, y, R * (.8 + k * .18), a0, a1); g.stroke(); }
        g.globalAlpha = 1; if (p > .1) elementImpact(el === 'physical' || !el ? 'physical' : el, col, x, y, R * .8, (p - .1) / .9);
      } else if (kind === 'puff') { g.fillStyle = col; for (let i = 0; i < 9; i++) { const an = i * .7 + p, d = R * (.2 + .9 * p); g.globalAlpha = (1 - p) * .6; g.beginPath(); g.arc(x + Math.cos(an) * d, y + Math.sin(an) * d * .6, R * (.12 + .1 * p), 0, 7); g.fill(); } g.globalAlpha = 1; }
      else elementImpact(el || 'physical', col, x, y, R, p);
    });
  }
  function ringPulse(unitXY, col, up, delay) { // buffs rise, debuffs sink
    addT(delay, 520, (g, p) => {
      const [x, y, K] = figPt(unitXY[0], unitXY[1]), R = pt(unitXY[0], unitXY[1], 0)[2], lift = K * (up ? 1.4 * p : 1.4 * (1 - p)), a = Math.sin(Math.min(1, p) * 3.14);
      g.strokeStyle = col; g.lineWidth = 3; g.globalAlpha = a; g.beginPath(); g.ellipse(x, y - lift, R * .75, R * .75 * .5, 0, 0, 7); g.stroke();
      g.fillStyle = col; for (let i = 0; i < 6; i++) { const an = i * 1.047 + p * 2, yy = y - lift - (up ? 1 : -1) * R * .5 * p; g.beginPath(); g.arc(x + Math.cos(an) * R * .6, yy + Math.sin(an) * R * .3, R * .07, 0, 7); g.fill(); }
      g.globalAlpha = 1;
    });
  }
  function healMotes(tx, ty, delay) {
    addT(delay, 700, (g, p) => {
      const [x, y, R] = figPt(tx, ty); g.fillStyle = '#8ff0a8';
      for (let i = 0; i < 8; i++) { const ph = (p + i / 8) % 1, xx = x + Math.sin(i * 2.1 + p * 4) * R * .55, yy = y - R * (.2 + 1.3 * ph); g.globalAlpha = Math.sin(ph * 3.14) * (1 - p * .5); g.fillRect(xx - R * .04, yy - R * .1, R * .08, R * .2); g.fillRect(xx - R * .1, yy - R * .04, R * .2, R * .08); }
      g.globalAlpha = 1; glow(g, x, y - R * .5, R * .9, '#5fe08a', .35 * (1 - p));
    });
  }

  // ---------- projectiles ----------
  function lerpPos(a, b, p, arc) { const x = a[0] + (b[0] - a[0]) * p, y = a[1] + (b[1] - a[1]) * p - Math.sin(p * 3.14159) * arc; return [x, y]; }
  function flight(style, fx, fy, tx, ty, delay) {
    const A = body(fx, fy), B = body(tx, ty), d = ctx.dist({ x: fx, y: fy }, { x: tx, y: ty }), col = style.col, el = style.el || curEl;
    const ms = Math.min(430, 120 + d * 50);
    if (style.proj === 'bolt') { // lightning: instant jagged line that flickers
      addT(delay, 230, (g, p) => { const a = body(fx, fy), b = body(tx, ty), R = a[2], n = 7; g.strokeStyle = col; g.lineJoin = 'round'; g.globalAlpha = 1 - p; for (const w of [[R * .28, 'rgba(255,225,77,.35)'], [R * .09, '#fffbe0']]) { g.lineWidth = w[0]; g.strokeStyle = w[1]; g.beginPath(); g.moveTo(a[0], a[1]); for (let i = 1; i < n; i++) { const q = i / n, jx = Math.sin(i * 12.9 + Math.floor(p * 6) * 3.1) * R * .35, jy = Math.cos(i * 7.7 + Math.floor(p * 6) * 2.3) * R * .35; g.lineTo(a[0] + (b[0] - a[0]) * q + jx, a[1] + (b[1] - a[1]) * q + jy); } g.lineTo(b[0], b[1]); g.stroke(); } g.globalAlpha = 1; });
      return 160;
    }
    addT(delay, ms, (g, p) => {
      const a = body(fx, fy), b = body(tx, ty), R = a[2], s = R / 22, arc = style.proj === 'lob' ? R * 1.6 : style.proj === 'arrow' ? R * .35 : R * .15;
      const pos = lerpPos(a, b, p, arc), prev = lerpPos(a, b, Math.max(0, p - .04), arc), ang = Math.atan2(pos[1] - prev[1], pos[0] - prev[0]);
      if (style.proj === 'arrow') {
        g.translate(pos[0], pos[1]); g.rotate(ang); g.strokeStyle = '#d9cfae'; g.lineWidth = 2 * s; g.beginPath(); g.moveTo(-17 * s, 0); g.lineTo(0, 0); g.stroke();
        g.fillStyle = '#f2efe4'; g.beginPath(); g.moveTo(5 * s, 0); g.lineTo(-2 * s, -3.2 * s); g.lineTo(-2 * s, 3.2 * s); g.fill();
        g.strokeStyle = '#9fb7c9'; g.beginPath(); g.moveTo(-17 * s, 0); g.lineTo(-20 * s, -3 * s); g.moveTo(-17 * s, 0); g.lineTo(-20 * s, 3 * s); g.stroke();
      } else {
        if (style.proj === 'lob') { // thrown things keep the simple look
          for (let k = 5; k >= 1; k--) { const q = lerpPos(a, b, Math.max(0, p - k * .035), arc); g.globalAlpha = .45 - k * .07; g.fillStyle = col; g.beginPath(); g.arc(q[0], q[1], 5 * s, 0, 7); g.fill(); }
          g.globalAlpha = 1; g.fillStyle = col; g.beginPath(); g.arc(pos[0], pos[1], 4.5 * s, 0, 7); g.fill();
        } else {
          // trail of 8 fading puffs, then an element-shaped head
          for (let k = 8; k >= 1; k--) {
            const q = lerpPos(a, b, Math.max(0, p - k * .03), arc), f = 1 - k / 9; g.globalAlpha = f * .5;
            if (el === 'fire') { g.fillStyle = k % 2 ? '#ff7a2a' : '#ffc14d'; g.beginPath(); g.arc(q[0] + (rr(k, 1) - .5) * 4 * s, q[1] - k * .9 * s, (5.5 - k * .45) * s, 0, 7); g.fill(); }
            else if (el === 'frost') { g.fillStyle = '#d6f3ff'; shard(g, q[0], q[1], (5 - k * .4) * s, 1.6 * s, ang); }
            else if (el === 'shadow') { g.fillStyle = k % 2 ? '#5a2f8a' : '#a064d8'; g.beginPath(); g.arc(q[0] + Math.sin(k * 2 + p * 20) * 3 * s, q[1] + Math.cos(k * 2) * 3 * s, (5 - k * .4) * s, 0, 7); g.fill(); }
            else if (el === 'nature') { g.fillStyle = '#7cc480'; leaf(g, q[0] + Math.sin(k + p * 18) * 3 * s, q[1] + Math.cos(k + p * 18) * 3 * s, (2.6 - k * .15) * s, k + p * 9); }
            else if (el === 'poison') { g.fillStyle = '#8bd04a'; g.beginPath(); g.arc(q[0] + (rr(k, 2) - .5) * 5 * s, q[1] + k * .8 * s, (3.2 - k * .2) * s, 0, 7); g.fill(); }
            else if (el === 'holy' || el === 'arcane' || el === 'mind' || el === 'song') { g.fillStyle = col; star4(g, q[0] + (rr(k, 3) - .5) * 6 * s, q[1] + (rr(k, 4) - .5) * 6 * s, (4 - k * .3) * s); }
            else { g.fillStyle = col; g.beginPath(); g.arc(q[0], q[1], (5 - k * .5) * s, 0, 7); g.fill(); }
          }
          g.globalAlpha = 1; glow(g, pos[0], pos[1], 15 * s, col, .85);
          if (el === 'frost') { g.fillStyle = '#f2fcff'; shard(g, pos[0], pos[1], 9 * s, 3 * s, ang); }
          else if (el === 'fire') { flame(g, pos[0], pos[1] + 2 * s, 4.2 * s, '#ff6a1e', '#ffe08a'); }
          else if (el === 'holy' || el === 'arcane' || el === 'mind' || el === 'song') { g.fillStyle = '#fff'; star4(g, pos[0], pos[1], 7 * s); g.fillStyle = col; star4(g, pos[0], pos[1], 4.5 * s); }
          else if (el === 'nature') { g.fillStyle = '#c8f0a0'; leaf(g, pos[0], pos[1], 3.6 * s, ang); }
          else if (el === 'shadow') { g.fillStyle = '#1b0f2a'; g.beginPath(); g.arc(pos[0], pos[1], 4.6 * s, 0, 7); g.fill(); g.strokeStyle = '#c9a0ff'; g.lineWidth = 1.5 * s; g.stroke(); }
          else { g.fillStyle = '#fff'; g.beginPath(); g.arc(pos[0], pos[1], 4 * s, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(pos[0], pos[1], 3 * s, 0, 7); g.fill(); }
        }
      }
    });
    return ms * (sp() || 1);
  }

  // ---------- sprite-sheet spell effects (fx_sprites.js, art in fx/) ----------
  // Every spell plays its element's art at the target, anchored on the ground or at the body, at the units' pixel scale
  // (unit frames are 32 px drawn R*1.7 wide). Returns the real ms until the main hit, or -1 to fall back to the drawn effects.
  let settleAt = 0, readAt = 0; // readAt: when the last number has been up long enough to read
  const sheetsOk = () => !!(window.FXS && window.FX_INDEX && Object.keys(window.FX_INDEX).length);
  const fxScale = R => R * 1.7 / 32;
  function sheetAt(key, x, y, o) { // o.at: real ms at which this effect's hit should land; o.flip; returns the real ms of its hit
    const e = key && FXS.info(key); if (!e) return o && o.at || 0;
    o = o || {}; const s = sp() || 1, hitIn = e.impact * s, delay = Math.max(0, (o.at || 0) - hitIn);
    FXS.play(key, () => {
      const [px, py, R] = e.ground ? pt(x, y, 0) : body(x, y);
      if (!o.aim || !e.dir) return [px, py, fxScale(R) * (o.big || 1) * (o.fit === 0 ? 1 : Math.max(1, Math.min(1.2, figK(figAt(x, y)))))]; // art on a body grows with the body
      const [ax, ay] = body(o.aim.x, o.aim.y), dx = ax - px, dy = ay - py; // beams point at the target (mirrored when it is to the left)
      return [px, py, fxScale(R), dx < 0 ? Math.atan2(dy, -dx) : Math.atan2(dy, dx)];
    }, { flip: !!((o.flip || (o.aim && pt(o.aim.x, o.aim.y, 0)[0] < pt(x, y, 0)[0])) && e.dir), speed: 1 / s, delay, loop: false, skip: o.land ? e.impact : 0 }); // land: our own shot just flew in, so the sheet's lead-in (its own incoming arrow or fireball) stays hidden // a looping sheet (auras, bubbles) plays one pass here, or it never ends
    kick(); return delay + hitIn;
  }
  const EACH = { // element -> what an area spell leaves on each one struck: key, height, size, layer options
    fire: ['fire/ground-flames', 'g', .7, { for: 700 }], frost: ['ice/ice-shatter', 'g', .6], lightning: ['lightning/static-burst', 'b', .45], holy: ['impacts/crit-hit#fabe3c', 'b', .45], shadow: ['shadow/shadow-tendrils', 'g', .75],
    poison: ['projectiles/acid-glob-impact', 'b', .7], nature: ['nature/vine-snare', 'g', .85], arcane: ['impacts/crit-hit:void', 'b', .5], mind: ['impacts/crit-hit#f06eaa', 'b', .45], spirit: ['impacts/crit-hit:spirit', 'b', .45], song: ['impacts/crit-hit#fabe3c', 'b', .4] };
  function spellFx(u, id, A, aim, st) {
    if (!sheetsOk() || !st.spell || A.k === 'trap') return -1;
    const el = st.el === 'physical' ? 'arcane' : st.el, wk = /^atk_(?:t\d+_)?(wand|staff)_/.exec(id), // a wand or staff attack flies its own bolt (a wand quick and small, a staff a slow orb)
      P = r => (r === 'fly' && wk && FXS.pick(el, wk[1] + 'Fly')) || FXS.pick(el, r, id);
    const leftward = pt(aim.x, aim.y, 0)[0] < pt(u.x, u.y, 0)[0] - 1; // target left of the caster on screen
    let tiles = [[aim.x, aim.y]];
    if (A.area && ctx.footprint) { try { tiles = ctx.footprint(u, A, aim) || tiles; } catch (e) { } }
    const hostile = A.k === 'dmg' || A.k === 'debuff'; // sparks and hits only on the side the spell is for
    const struck = tiles.filter(([x, y]) => { const v = ctx.unitOn ? ctx.unitOn(x, y) : (ctx.unitAt && ctx.unitAt(x, y) ? {} : null); return v && v !== u && (!v.team || (v.team !== u.team) === hostile); });
    const each = (key, list, gap) => { let fl = 0; (list.length ? list : [[aim.x, aim.y]]).slice(0, 8).forEach(([x, y], i) => { const f = sheetAt(key, x, y, { at: i * gap, flip: leftward }); if (!i) fl = f; }); return fl; };
    const sparks = (list, at, skip) => list.forEach(([x, y]) => { if (skip && x === skip.x && y === skip.y) return; sheetAt(P('spark'), x, y, { at }); });
    // an area spell is one main effect, then a smaller one on everybody it caught, one after another (as FFT's big spells do)
    const caught = (list, at) => { if (layered) return; const E = EACH[el] || EACH.arcane, e = FXS.info(E[0]); if (!e) return sparks(list, at); list.slice(0, 8).forEach(([x, y], i) => layer(E[0], Math.max(0, at + T(i * 60) - e.impact * (sp() || 1)), E[2], spotOf(E[1], x, y, 0, 0), E[3], leftward)); };
    let fl = 0; const toss = A.mix || A.vial ? flight({ ...st, proj: 'lob' }, u.x, u.y, aim.x, aim.y, 0) : 0;
    if (toss) { const key = A.k === 'heal' ? P('heal') : A.k === 'buff' ? P(A.fx && A.fx.shield ? 'shield' : 'buff') : A.k === 'debuff' ? P('debuff') : P('hit'); (A.area ? (struck.length ? struck : [[aim.x, aim.y]]) : [[aim.x, aim.y]]).slice(0, 8).forEach(([x, y], i) => { const f = sheetAt(key, x, y, { at: toss + i * 60, flip: leftward }); if (!i) fl = f; }); return fl > 0 ? fl : toss; }
    if (A.k === 'totem' || A.k === 'rift' || A.k === 'rod' || A.k === 'terrain') fl = sheetAt(P('summon') || P('buff'), aim.x, aim.y);
    else if (A.k === 'storm') fl = sheetAt(P('area') || P('hit'), aim.x, aim.y);
    else if (A.k === 'self') fl = sheetAt(P('self'), u.x, u.y);
    else if (A.k === 'heal') fl = each(P('heal'), A.area ? struck : [], 90);
    else if (A.k === 'buff') fl = each(P(A.fx && A.fx.shield ? 'shield' : 'buff'), A.area ? struck : [], 90);
    else if (A.k === 'debuff') fl = each(P('debuff'), A.area ? struck : [], 90);
    else if (A.k === 'dmg') {
      if (A.area === 'chain') { // the first target, then each other struck foe in turn
        const d = (a, b) => ctx.dist({ x: a[0], y: a[1] }, b), order = struck.slice().sort((a, b) => d(a, aim) - d(b, aim));
        fl = each(P('hit'), order, 150);
      } else if (A.area === 'line' && P('lineFly') && A.lance && ctx.lancePath && (ctx.lancePath(u, A, aim) || []).length > 1) { // a lance through a rift: in at one end, out of the twin, on to the far end
        const key = P('lineFly'), legs = ctx.lancePath(u, A, aim), pause = T(90); let at0 = 0; const t0s = [], durs = [];
        legs.forEach((lg, i) => { const d = T(150 + Math.max(1, lg.n) * 70); t0s.push(at0); durs.push(d); shot(key, () => body(lg.a.x, lg.a.y), () => body(lg.b.x, lg.b.y), { delay: at0, dur: d }); if (i < legs.length - 1) { sheetAt(P('spark'), lg.b.x, lg.b.y, { at: at0 + d }); sheetAt(P('spark'), legs[i + 1].a.x, legs[i + 1].a.y, { at: at0 + d + pause }); } at0 += d + pause; });
        const tm = (x, y) => Math.min(...legs.map((lg, i) => { const k = ctx.dist(lg.a, { x, y }), on = k + ctx.dist({ x, y }, lg.b) <= lg.n + 1; return t0s[i] + durs[i] * (on ? Math.min(1, k / Math.max(1, lg.n)) : 1); }));
        struck.forEach(([x, y]) => sheetAt(P('spark'), x, y, { at: tm(x, y) })); fl = tm(aim.x, aim.y);
      } else if (A.area === 'line' && P('lineFly')) { // a spear of the spell's own: it flies down the line and each foe is struck as it passes
        const key = P('lineFly'), a = pt(u.x, u.y, 0), b = pt(aim.x, aim.y, 0), dx = b[0] - a[0], dy = b[1] - a[1], dl = Math.hypot(dx, dy) || 1;
        let end = [aim.x, aim.y], far = ctx.dist(u, aim);
        for (const [x, y] of tiles) { const c = pt(x, y, 0), vx = c[0] - a[0], vy = c[1] - a[1], vl = Math.hypot(vx, vy); if (vl < 1e-6 || (vx * dx + vy * dy) / (vl * dl) < .9) continue; const d = ctx.dist(u, { x, y }); if (d > far) { far = d; end = [x, y]; } }
        const dur = T(280 + far * 70); shot(key, () => body(u.x, u.y), () => body(end[0], end[1]), { dur });
        const at = (x, y) => dur * Math.min(1, ctx.dist(u, { x, y }) / Math.max(1, far));
        struck.forEach(([x, y]) => sheetAt(P('spark'), x, y, { at: at(x, y) })); fl = at(aim.x, aim.y);
      } else if (A.area === 'line' && P('pullLine')) { // a pull: the art starts at the far end of the line and comes in to the caster, each foe is struck as it passes
        const key = P('pullLine'), a = pt(u.x, u.y, 0), b = pt(aim.x, aim.y, 0), dx = b[0] - a[0], dy = b[1] - a[1], dl = Math.hypot(dx, dy) || 1;
        let end = [aim.x, aim.y], far = ctx.dist(u, aim);
        for (const [x, y] of tiles) { const c = pt(x, y, 0), vx = c[0] - a[0], vy = c[1] - a[1], vl = Math.hypot(vx, vy); if (vl < 1e-6 || (vx * dx + vy * dy) / (vl * dl) < .9) continue; const d = ctx.dist(u, { x, y }); if (d > far) { far = d; end = [x, y]; } }
        const dur = T(280 + far * 70); shot(key, () => body(end[0], end[1]), () => body(u.x, u.y), { dur });
        const at = (x, y) => dur * Math.min(1, (far - ctx.dist(u, { x, y })) / Math.max(1, far) + .1);
        struck.forEach(([x, y]) => sheetAt(P('spark'), x, y, { at: at(x, y) })); fl = at(aim.x, aim.y);
      } else if (A.area === 'line') {
        const k = P('line'), e = FXS.info(k);
        fl = e && e.dir ? sheetAt(k, u.x, u.y, { aim }) : sheetAt(k, aim.x, aim.y); sparks(struck, fl);
      } else if (A.area && (A.self || A.area === 'all' || A.area === 'ring')) {
        fl = sheetAt(P('ring'), u.x, u.y, { fit: 0 }); caught(struck, fl);
      } else if (A.skyfall && A.area === 'splash' && el === 'lightning') { // Skyfall: Lightning comes straight down on every hex it covers
        fl = each(P('hit'), tiles, 60);
      } else if (A.area === 'splash') {
        fl = sheetAt(P('area'), aim.x, aim.y, { fit: 0 }); caught(struck, fl);
      } else if (A.area) { // cones, stars, crosses, walls: a hit on each struck unit, nearest first
        const d = (a) => ctx.dist({ x: a[0], y: a[1] }, aim), order = struck.slice().sort((a, b) => d(a) - d(b));
        fl = order.length ? each(P('hit'), order, 70) : sheetAt(P('area'), aim.x, aim.y);
      } else if (P('pullFly')) { // a pull: the hit grips the target, and the art runs from the target back in to the caster
        fl = sheetAt(P('hit'), aim.x, aim.y, { flip: leftward });
        shot(P('pullFly'), () => body(aim.x, aim.y), () => body(u.x, u.y), { dur: T(200 + ctx.dist(u, aim) * 60) });
      } else if (P('fly')) { // a bolt of the spell's own flies from the caster, then the hit lands where it arrives
        const dur = T(150 + ctx.dist(u, aim) * 55); shot(P('fly'), A.skyfall ? () => { const b = body(aim.x, aim.y), R = b[2] || 40; return [b[0] - 0.9 * R, b[1] - 4.5 * R, b[2]]; } : () => body(u.x, u.y), () => body(aim.x, aim.y), { dur }); // Skyfall: it drops from above the target
        fl = sheetAt(P('hit'), aim.x, aim.y, { at: dur, flip: leftward, land: 1 });
      } else fl = sheetAt(P('hit'), aim.x, aim.y, { flip: leftward });
      if (A.drain && P('drainFly')) shot(P('drainFly'), () => body(aim.x, aim.y), () => body(u.x, u.y), { delay: fl, dur: T(180 + ctx.dist(u, aim) * 60) }); // the life is pulled back to the caster
      else if (A.drain) sheetAt(P('drain'), u.x, u.y, { at: fl + T(200) });
      if ((A.ct || 0) >= 60 && FX.level) { shake = { t0: now() + fl, dur: T(260), amp: 4 }; kick(); } // full-turn spells land hard
    }
    return fl;
  }

  // ---------- layered recipes (fx_recipes.js: window.FX_RECIPES, ability id -> recipe) ----------
  // A skill with a recipe plays that and nothing else: several effects, each at its own place and time round one moment, the hit.
  // Times are ms at normal speed, before (-) or after the hit; places are in tile radii. The format is explained in fx_recipes.js.
  const RX = id => (window.FX_RECIPES && sheetsOk() && FX_RECIPES[id]) || null;
  let ground = []; // recipe layers that lie under the units: drawn by FX.groundOn on the board canvas
  const leapt = new WeakMap(); // unit -> where its charge began (FX.blink), for the trail
  const figBig = f => Math.max(.55, Math.min(1.5, (f.head - f.foot) / 2.31)); // recipes are measured on a human sprite; a bat's is smaller, a giant's bigger
  function spotOf(where, x, y, dx, dy) { // a function giving [px, py, R] on screen: b the body's middle, g the ground, h over the head
    return () => { const f = figAt(x, y), [px, py, R] = pt(x, y, 0), k = where === 'g' ? 1 : figBig(f);
      const y0 = where === 'b' ? py - R * (f.foot + (f.head - f.foot) * .46) : where === 'h' ? py - R * (f.head + .3) : py;
      return [px + dx * R, y0 + dy * R, R, k]; };
  }
  function layer(key, at, size, spot, o, left) { // one effect; at: real ms from now
    const e = FXS.info(key); if (!e) return; o = o || {};
    const h = FXS.play(key, () => { const p = spot(); return [p[0], p[1], fxScale(p[2]) * size * p[3], o.ang || (o.rot || 0) * Math.PI / 180]; },
      { flip: left !== !!o.flip, speed: 1 / (sp() || 1), delay: at, loop: !!o.for, life: o.for ? T(o.for) : 0, rng: o.rng, skip: o.skip || 0, layer: o.under ? 'under' : undefined });
    if (h && o.under) { ground.push(h); if (window.SPR && SPR.kick) SPR.kick(); }
  }
  function fly(key, a, b, at, dur, size, o) { // from spot a to spot b, nose first (or spinning)
    const e = FXS.info(key); if (!e) return; o = o || {};
    const h = FXS.play(key, () => {
      const p = (now() - h.t0) / dur; if (p >= 1) { FXS.stop(h); return null; }
      const q = Math.max(0, p), A = a(), B = b(), arc = (o.arc || 0) * A[2] * 4, P = v => [A[0] + (B[0] - A[0]) * v, A[1] + (B[1] - A[1]) * v - arc * v * (1 - v)], c = P(q), n = P(q + .02);
      return [c[0], c[1], fxScale(A[2]) * size, Math.atan2(n[1] - c[1], n[0] - c[0]) + (o.spin ? (now() - h.t0) / 60 * o.spin * Math.PI / 180 : 0)];
    }, { loop: true, delay: at, speed: 1 / (sp() || 1) });
  }
  let layered = false; // the cast being drawn has a second layer of its own for each one struck
  const swing = k => /^(melee\/(?!shadow-claw)|scifi\/laser-sword)/.test(k); // art of a blade or shield in the hand
  function recipe(u, id, A, aim, Q, base) { // base: the real ms until the hit, when the skill's own art has already set it (add, dash); // plays it; returns the real ms until the hit on the aimed tile
    if (Q.hide && ctx.mine && !ctx.mine(u)) return 0; // a trap moved, a double stepping out: the other side is told nothing
    const self = A.k === 'self', foe = Q.foe || (!Q.ally && (A.k === 'dmg' || A.k === 'debuff'));
    const from = leapt.get(u), o0 = Q.dash ? { x: u.x0, y: u.y0 } : Q.o === 'quarry' && u.quarry ? { x: u.quarry.x, y: u.quarry.y } : Q.rush && from && now() - from.t < 900 ? from : u.orderFor && u.orderFor.x !== undefined ? { x: u.orderFor.x, y: u.orderFor.y } : { x: u.x, y: u.y };
    let link = null; try { link = window.GAME_LOADOUT && GAME_LOADOUT.linkOf && GAME_LOADOUT.linkOf(u); } catch (e) { } // the Ascetic's linked ally, for what flows to them
    const U = { x: u.x, y: u.y }, X = (a, b) => pt(b.x, b.y, 0)[0] - pt(a.x, a.y, 0)[0], left = X(Q.rush || Q.dash ? o0 : U, aim) < -1, D = (a, b) => ctx.dist(a, b);
    let tiles = [[aim.x, aim.y]]; if (A.area && ctx.footprint) { try { tiles = ctx.footprint(u, A, aim) || tiles; } catch (e) { } }
    const side = v => v && v !== u && (!v.team || (v.team !== u.team) === !!foe);
    let hit = Q.star ? window.GAME_LOADOUT.nw.places.star.hits(u, A, aim).map(v => ({ x: v.x, y: v.y })) // Falling Star: whoever the leap passes over
      : Q.near ? (ctx.units ? ctx.units() : []).filter(v => side(v) && !v.totem && !v.obj && !(ctx.hidden && ctx.hidden(v)) && D(v, U) <= Q.near).map(v => ({ x: v.x, y: v.y }))
      : A.area ? tiles.filter(([x, y]) => side(ctx.unitOn && ctx.unitOn(x, y))).map(([x, y]) => ({ x, y })) : [self ? U : aim];
    hit = hit.sort((a, b) => D(a, aim) - D(b, aim)).slice(0, 8);
    let H = base === undefined ? T(Q.lead || 0) : base, at = () => 0; const run = Q.rush && from && now() - from.t < 900 && from.ms || 0; if (run > H) H = run; /* a charge strikes when it gets there */ const ln = Q.line; let sh = Q.shot;
    if (sh && sh.k.startsWith('missile')) sh = Object.assign({}, sh, { k: ((u.wpn && u.wpn.ranged && S(u.wpn.family + 'Flight')) || S('arrowFlight') || 'projectiles/arrow-flight') + sh.k.slice(7) }); // whatever the weapon in hand fires
    if (ln) { // it runs from the caster down the whole line; each foe is struck as it passes
      let end = aim, far = D(U, aim); const [ax, ay] = pt(U.x, U.y, 0), [bx, by] = pt(aim.x, aim.y, 0), dl = Math.hypot(bx - ax, by - ay) || 1;
      for (const [x, y] of tiles) { const [cx, cy] = pt(x, y, 0), vl = Math.hypot(cx - ax, cy - ay), d = D(U, { x, y }); if (vl > 1e-6 && d > far && ((cx - ax) * (bx - ax) + (cy - ay) * (by - ay)) / (vl * dl) > .9) { far = d; end = { x, y }; } }
      const [ex, ey] = pt(end.x, end.y, 0), step = ln.ms || 110, over = 1 + (ln.over || 0) / Math.max(1, far); // past the last hex by over hexes
      const a = spotOf('b', U.x, U.y, 0, 0), b0 = spotOf('b', end.x, end.y, 0, 0), b = () => { const p = a(), q = b0(); return [p[0] + (q[0] - p[0]) * over, p[1] + (q[1] - p[1]) * over, q[2], q[3]]; };
      const dur = T(step * far * over), gap = T(step * (ln.gap || 0) / 1.73);
      for (let i = (ln.n || 1) - 1; i >= 0; i--) fly(ln.k, a, b, H + i * gap, dur, ln.s || 1, ln);
      at = p => T(step * Math.max(.5, D(U, p) - .3));
    } else if (sh) {
      const to = sh.at === 'o' ? o0 : aim, many = sh.each && hit.length ? hit : [to], dur = p => T((sh.ms || 110) + D(U, p) * (sh.per || 45)), y0 = sh.dy || 0;
      many.forEach((p, j) => { for (let i = 0; i < (sh.n || 1); i++) { const v = (i - ((sh.n || 1) - 1) / 2) * (sh.gap ? .2 : 0); fly(sh.k, spotOf('b', U.x, U.y, (left ? -1 : 1) * .5, y0 + v), spotOf(sh.to || 'b', p.x, p.y, 0, v), H + T(i * (sh.gap || 0) + j * (Q.gap || 0)), dur(p), sh.s || 1, sh); } });
      const d0 = dur(to); at = p => (sh.each ? dur(p) - d0 : 0); H += d0;
    }
    const bow = !sh && !ln && !Q.rush && !A.area && !!A.wr && A.k !== 'self' && !!(u.wpn && u.wpn.ranged); // a weapon-range skill with a bow or gun in hand: the weapon's own missile, in the skill's colour, in place of the swing
    if (bow) {
      const c = ((Q.L || []).find(l => swing(l[0]) && l[0].includes('#')) || [''])[0].split('#')[1], dur = T(110 + D(U, aim) * 45), k = S(u.wpn.family + 'Flight') || S('arrowFlight');
      H = Math.max(H, dur); if (k) fly(k + (c ? '#' + c : ''), spotOf('b', U.x, U.y, (left ? -1 : 1) * .5, 0), spotOf('b', aim.x, aim.y, 0, 0), H - dur, dur, 1);
    }
    const t0 = p => ln ? H + at(p) : H + at(p) + T(hit.indexOf(p) * (Q.gap || (A.area ? 70 : 0)));
    for (const [key, w, t1, size, o] of Q.L || []) { if (bow && swing(key)) continue; const t = run && w[0] === 'o' ? t1 - H / T(1) + (Q.lead || 0) : bow && w[0] === 't' && !key.startsWith('status/') ? Math.max(t1, -60) : t1; // nothing bursts before the arrow is there
      const dx = ((o && o.dx) || 0) * (left ? -1 : 1), dy = (o && o.dy) || 0, y = w[1];
      if (w[0] === 't') hit.forEach(p => layer(key, Math.max(0, t0(p) + T(t)), size, spotOf(y, p.x, p.y, dx, dy), o, left));
      else if (w[0] === 'w') tiles.forEach(([x, y], i) => layer(key, Math.max(0, H + T(t + i * (Q.gap || 70))), size, spotOf(w[1], x, y, dx, dy), o, left)); // every hex it covers
      else if (w[0] === 'm') { // half way along a charge, laid along its path
        const n = D(o0, U); if (!n) continue; const a = spotOf(y, o0.x, o0.y, 0, dy), b = spotOf(y, U.x, U.y, 0, dy), [x1, y1] = a(), [x2, y2] = b();
        layer(key, Math.max(0, H + T(t)), size * Math.max(.6, Math.min(1.3, n / 3)), () => { const p = a(), q = b(); return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, p[2], 1]; }, Object.assign({}, o, { ang: Math.atan2(y2 - y1, Math.abs(x2 - x1)) }), x2 < x1);
      } else { const p = w[0] === 'u' ? U : w[0] === 'o' ? o0 : w[0] === 'l' ? link : aim; if (!p) continue; layer(key, Math.max(0, (w[0] === 'a' && ln ? t0(aim) : H) + T(t)), size, spotOf(y, p.x, p.y, dx, dy), o, left); }
    }
    for (const [key, a, b, t, dur, size, o] of Q.F || []) { // smaller flights: life pulled back, a coin paid out
      if ((a === 'l' || b === 'l') && !link) continue; const P = (w, p) => w === 'l' ? link : w === 'u' ? U : w === 'o' ? o0 : w === 't' ? p : aim, n = (o && o.n) || 1;
      (a === 't' || b === 't' ? hit : [aim]).forEach(p => { for (let i = 0; i < n; i++) fly(key, a === 's' ? spotOf('b', p.x, p.y, -.7, -4) : spotOf('b', P(a, p).x, P(a, p).y, 0, (i - (n - 1) / 2) * .16), spotOf('b', P(b, p).x, P(b, p).y, 0, 0), Math.max(0, t0(p) + T(t + i * ((o && o.gap) || 110))), T(dur), size, o && o.arc ? Object.assign({}, o, { arc: i % 2 ? -o.arc : o.arc }) : o); });
    }
    if (Q.sh && FX.level) shake = { t0: now() + H + T(Q.sh[1] || 0), dur: T(240), amp: Q.sh[0] };
    kick(); return ln ? H + at(aim) : H;
  }
  // An effect of its own at a tile, outside any cast: a keg going off
  FX.burst = function (x, y, name) { const Q = RX(name); if (!ctx || !sp() || !Q) return; const H = FX.lag || 0; for (const [key, w, t, size, o] of Q.L) if ('atw'.includes(w[0])) layer(key, H + T(Math.max(0, t)), size, spotOf(w[1], x, y, (o && o.dx) || 0, (o && o.dy) || 0), o, false);
    if (Q.sh) shake = { t0: now() + H, dur: T(320), amp: Q.sh[0] }; settleAt = Math.max(settleAt, now() + H + T(500)); kick(); };
  // A thing that stands on the board in a picture of its own (the powder keg); false when there is no art
  FX.thing = (g, key, x, y, R) => { const e = sheetsOk() && FXS.info(key); if (!e || !FXS.ready(key)) return false; FXS.paint(g, { key, e, alpha: 1, flip: false }, 0, x, y, fxScale(R), 0); return true; };

  // ---------- weapons, projectiles and statuses (phase C) ----------
  // Melee: the slash for the wielder's weapon family on each struck foe, with a spark at its hit. Ranged: the shot flies (arrow,
  // thorn, acid glob; thrown things keep the drawn lob) and its impact plays where it lands; volleys rain arrows on every struck
  // tile; splash shots end in an explosion. Returns the real ms until the main hit, or -1 to keep the drawn effects.
  const W = r => FXS.pick('weapon', r), S = r => FXS.pick('shot', r);
  const THROWN = { stone_toss: 'stoneImpact', m_bone_hurl: 'stoneImpact', pocket_sand: 'sandImpact' };
  function shot(key, from, to, o) { // a looping flight sheet from screen point from() to to() over dur real ms, nose first
    const e = key && FXS.info(key); if (!e) return;
    const dur = o.dur, arc = o.arc || 0;
    const h = FXS.play(key, () => {
      const p = (now() - h.t0) / dur; if (p >= 1) { FXS.stop(h); return null; }
      const a = from(), b = to(), q = Math.max(0, p), pos = lerpPos(a, b, q, arc), prev = lerpPos(a, b, Math.max(0, q - .03), arc);
      return [pos[0], pos[1], fxScale(a[2]), Math.atan2(pos[1] - prev[1], pos[0] - prev[0])];
    }, { loop: true, delay: o.delay || 0, speed: 1 / (sp() || 1) });
    kick(); return h;
  }
  function physFx(u, id, A, aim, st) {
    if (!sheetsOk() || st.spell || A.k === 'move') return -1;
    const Mi = r => FXS.pick('misc', r);
    if (A.k === 'trap') return sheetAt(Mi('trap'), aim.x, aim.y); // only the owner's side sees it (FX.cast)
    if (A.k === 'self') { const own = window.FX_MAP && FX_MAP.byAbility && FX_MAP.byAbility[id]; return sheetAt((own && own.self) || FXS.pick('misc', 'buff', id), u.x, u.y); } // a skill with its own art in _ability uses it
    if (A.k === 'heal' || A.k === 'buff' || (A.k === 'debuff' && st.proj === 'none')) { // bandages, rallies, shouts, a hamstring cut
      const ally = A.k !== 'debuff', key = FXS.pick('misc', A.k === 'heal' ? 'heal' : ally ? 'buff' : 'debuff', id);
      let tiles = [[aim.x, aim.y]];
      if (A.area && ctx.footprint) { try { tiles = ctx.footprint(u, A, aim) || tiles; } catch (e) { } }
      const on = tiles.filter(([x, y]) => { const v = ctx.unitOn && ctx.unitOn(x, y); return v && (!v.team || (v.team === u.team) === ally); });
      if (A.area && (A.self || A.area === 'ring' || A.area === 'all')) sheetAt(Mi('shout'), u.x, u.y, { flip: pt(aim.x, aim.y, 0)[0] < pt(u.x, u.y, 0)[0] - 1 });
      let fl = 0; (on.length ? on : [[aim.x, aim.y]]).slice(0, 8).forEach(([x, y], i) => { const f = sheetAt(key, x, y, { at: T(120) + i * T(70) }); if (!i) fl = f; });
      return fl;
    }
    if (!(A.k === 'dmg' || A.k === 'debuff')) return -1;
    const fam = (u.wpn && u.wpn.family) || 'melee', reachMelee = (id === u.attackId || A.wr) && ['spear', 'polearm', 'instrument'].includes(fam), // a spear, halberd or lute reaches two hexes but still strikes: a melee art, not a thrown orb
      ranged = st.proj !== 'none' && !reachMelee;
    const leftward = pt(aim.x, aim.y, 0)[0] < pt(u.x, u.y, 0)[0] - 1;
    let tiles = [[aim.x, aim.y]];
    if (A.area && ctx.footprint) { try { tiles = ctx.footprint(u, A, aim) || tiles; } catch (e) { } }
    const struck = tiles.filter(([x, y]) => { const v = ctx.unitOn && ctx.unitOn(x, y); return v && v !== u && (!v.team || v.team !== u.team); });
    const near = a => ctx.dist({ x: a[0], y: a[1] }, aim), order = struck.slice().sort((a, b) => near(a) - near(b));
    let fl = 0;
    if (!ranged) {
      const self = A.area && (A.self || A.area === 'all' || A.area === 'ring');
      if (self) { fl = sheetAt(W('spin'), u.x, u.y); order.forEach(([x, y]) => sheetAt(W('spark'), x, y, { at: fl })); }
      else {
        const k = (A.tags || []).includes('bash') || /bash/.test(id) ? W('bash') : W(fam) || W('melee');
        (order.length ? order : [[aim.x, aim.y]]).slice(0, 8).forEach(([x, y], i) => {
          const f = sheetAt(k, x, y, { at: i * T(80), flip: leftward }); if (!i) fl = f;
          sheetAt(W('spark'), x, y, { at: f });
        });
      }
      if (fam === 'maul' || fam === 'greatsword' || (A.tags || []).includes('stagger')) { shake = { t0: now() + fl, dur: T(180), amp: 2.5 }; kick(); }
      return fl;
    }
    // ranged
    const el = st.el, d = ctx.dist(u, aim), dur = T(160 + d * 55), bodyAt = (x, y) => () => body(x, y);
    const thrown = THROWN[id] || (st.proj === 'lob' ? 'stoneImpact' : null);
    let fk = S('arrowFlight'), ik = S('arrowImpact');
    if (el === 'nature') { fk = S('thornFlight'); ik = S('thornImpact'); }
    else if (el === 'poison' && !(u.wpn && u.wpn.ranged)) { fk = S('acidFlight'); ik = S('acidImpact'); }
    else if (el === 'poison') ik = S('acidImpact');
    else if (el === 'fire') ik = S('fireImpact');
    if (u.wpn && u.wpn.ranged && (el === 'physical' || el === 'arcane')) { const wf = u.wpn.family; fk = S(wf + 'Flight') || fk; ik = S(wf + 'Impact') || ik; } // a crossbow bolt, a hand-crossbow dart, a javelin, a war-staff orb
    if (thrown) { fl = flight({ ...st, proj: 'lob' }, u.x, u.y, aim.x, aim.y, 0); return sheetAt(S(thrown), aim.x, aim.y, { at: fl, land: 1 }); }
    if (!(u.wpn && u.wpn.ranged) && el === 'physical' && A.k === 'dmg') { // no bow (a monk's Chi Wave, a beast's lunge): a force burst
      fl = flight({ ...st, proj: 'orb' }, u.x, u.y, aim.x, aim.y, 0); fl = sheetAt(S('force'), aim.x, aim.y, { at: fl, flip: leftward, land: 1 });
      if (A.area) order.forEach(([x, y]) => { if (x !== aim.x || y !== aim.y) sheetAt(W('spark'), x, y, { at: fl + near([x, y]) * T(40) }); });
      return fl;
    }
    const boom = A.area === 'splash' && (A.tags || []).includes('stagger'); // explosive shots and bombardments
    if (A.k === 'debuff') { // nets, smoke, marks: one shot, then dust where it lands
      shot(fk, bodyAt(u.x, u.y), bodyAt(aim.x, aim.y), { dur, arc: R0() * .5 });
      return sheetAt(A.area ? S('sandImpact') : ik, aim.x, aim.y, { at: dur, flip: leftward, land: 1 });
    }
    if (A.area && A.area !== 'line' && A.area !== 'chain' && !boom) { // a volley: arrows rain on every struck tile
      const rain = (order.length ? order : tiles).slice(0, 8);
      shot(fk, bodyAt(u.x, u.y), () => { const [x, y, R] = body(aim.x, aim.y); return [x - R * .6, y - R * 6, R]; }, { dur: T(220), arc: R0() * .8 });
      rain.forEach(([x, y], i) => {
        const delay = T(260 + i * 70), fall = T(200);
        shot(fk, () => { const [bx, by, R] = body(x, y); return [bx - R * .9, by - R * 5.5, R]; }, bodyAt(x, y), { delay, dur: fall });
        const f = sheetAt(ik, x, y, { at: delay + fall, land: 1 }); if (!i) fl = f;
      });
      return fl;
    }
    shot(fk, bodyAt(u.x, u.y), bodyAt(aim.x, aim.y), { dur, arc: R0() * .35 });
    if (boom) { fl = sheetAt(S('boom'), aim.x, aim.y, { at: dur, fit: 0 }); order.forEach(([x, y]) => { if (x !== aim.x || y !== aim.y) sheetAt(W('spark'), x, y, { at: fl }); }); shake = { t0: now() + fl, dur: T(200), amp: 3 }; kick(); return fl; }
    fl = sheetAt(ik, aim.x, aim.y, { at: dur, flip: leftward, land: 1 });
    if (A.area) order.forEach(([x, y]) => { if (x !== aim.x || y !== aim.y) sheetAt(W('spark'), x, y, { at: fl + near([x, y]) * T(40) }); }); // pierce and lines
    return fl;
  }
  const R0 = () => (ctx && ctx.proj ? ctx.proj(0, 0, 0)[2] : 20);

  // Status loops: looping effects over each unit with a mapped status (FX_MAP.status), cycling every 1.6 s when several share a place.
  // Up to three at once (user, 2026-12-24): one beside the head, one at the feet and one around the figure, each place taking turns.
  const set = l => l.split(' ').reduce((o, k) => (o[k] = 1, o), {});
  const HEAD = set('stun dazed mez silence charm confused fear blind winded fatigue judged deathSave disarm dizzy nulled dontAct lawbreaker trial lien condemn soul_claim reap dread_chain shared_fate blood_price empty_mind madness vigil not_yet undying');
  const WRAP = set('shield warded runeward grounding spellbreak break_word unbent evasion freeze marked quarry spotted warned command_mark weak_point'); // a dome, a cloak or ice over the whole figure, or a target on its middle
  const ON = { guard: u => u.guard, charge: u => u.charge > 0 }; // these live on the unit, not in u.st
  const stOn = v => !!v && (typeof v !== 'number' || v > 0);
  function statusKeys(u) {
    const M = window.FX_MAP && FX_MAP.status; if (!M || !u.st) return [];
    return Object.keys(M).filter(k => (ON[k] ? ON[k](u) : stOn(u.st[k])) && FXS.info(M[k]));
  }
  let stLive = false;
  // Where each art goes and how big it is (user, 2026-12-29: refitted to the taller sprites). Sizes are of what is really drawn (FX_BOXES), not of its sheet.
  //   in     the unit stands in it: w tile radii wide, at most h of its height; behind the body, with only its front edge over the boots
  //   on     over the body, for thin art: w wide, at most h of its height, its middle at up of its height
  //   wrap   round the whole figure, see-through (a target: w wide on the chest)
  //   floor  flat on the hex, under the unit        side  a mark by the chest, on the left        head  a mark by the head, on the right        crown  round the top of the head
  const FIT = {
    'status/poisoned': ['in', 1.45, .5], 'status/burning-aura': ['in', 1.5, .75], 'derived/scorched': ['in', 1.4, .6], 'derived/rot': ['in', 1.4, .55], 'status/power-up-aura': ['in', 1.5, .7], 'status/power-up-aura:void': ['in', 1.5, .7],
    'derived/jade_aura': ['in', 1.5, .7], 'derived/taunt': ['in', 1.5, .6], 'status/berserk': ['in', 1.45, .75], 'holy/regen-aura': ['in', 1.4, .65], 'derived/gloom': ['in', 1.6, .5], 'derived/sickened': ['in', 1.6, .5],
    'derived/thorns': ['in', 1.6, .4], 'derived/updraft': ['in', 1.2, 1.1], 'status/haste': ['in', 1.7, .5], 'status/frozen-chill': ['in', 1.4, .6], 'derived/frostbite': ['in', 1.4, .6],
    'derived/pin': ['on', 1.2, .4, .16], 'derived/root': ['on', 1.2, .4, .16], 'status/slowed': ['on', 1.4, .6, .28], 'status/bleeding': ['on', 1, .6, .32], 'status/electrified': ['on', 1.4, .85, .45], 'derived/static': ['on', 1.4, .85, .45], 'derived/spores': ['on', .8, .6, .45], 'derived/tempo_whirl': ['on', 1, .55, .22],
    'derived/steeled': ['wrap', .98],
    'derived/watch': ['floor', 1.7],
    'derived/exposed': ['side', .33], 'derived/wither': ['side', .33], 'derived/orders': ['side', .32], 'derived/guard': ['side', .42, .36], 'derived/grievous': ['side', .54],
    'holy/halo-crown': ['crown', .78], 'status/blessed': ['crown', 1.05], 'derived/disarm': ['head', .8], 'status/stun-stars': ['head', .7], 'derived/blinded': ['head', .72], 'status/charm-hearts': ['head', .7], 'derived/shared_fate': ['head', .7], 'status/confused': ['head', .75], 'derived/madness': ['head', .75]
  };
  const ST_SIZE = { on: ['on', 1.6, .8, .36], head: ['head', .56], wrap: ['wrap', 1.04], aim: ['wrap', 1.05], person: 2.3, wrapAlpha: .6, alpha: .85, lip: .16 };
  const boxOf = (key, e) => (window.FX_BOXES && FX_BOXES[key.split('#')[0]]) || [0, 0, e.w, e.h];
  FX.statusFit = (key, place) => FIT[key] || (place === 0 ? (FXS.info(key).ground ? ST_SIZE.wrap : ST_SIZE.aim) : place === 2 ? ST_SIZE.head : ST_SIZE.on);
  const placeOf = s => (WRAP[s] ? 0 : HEAD[s] ? 2 : 1);
  // -> [x, y, scale, how it goes, opacity, foot line, size of the figure, middle of what is drawn]
  function statusSpot(u, key, e, i) {
    const f = shapeOf(u), at = ctx.stand ? ctx.stand(u) : null, [x0, y0, R] = at || pt(u.x, u.y, 0), H = (f.head - f.foot) * R, m = Math.max(.8, Math.min(1.6, H / R / ST_SIZE.person)), foot = y0 - R * f.foot - (at ? at[3] : 0);
    const [how, w, h, up] = FX.statusFit(key, i), b = boxOf(key, e), bw = b[2] - b[0], bh = b[3] - b[1];
    let s = R * w * m / bw, x = x0, y, alpha = ST_SIZE.alpha; if (h) s = Math.min(s, H * h / bh); // x, y: the middle of what is drawn
    if (how === 'in') y = foot + R * .24 * m - bh * s / 2;
    else if (how === 'floor') y = foot;
    else if (how === 'on') y = foot - H * up;
    else if (how === 'crown') y = foot - H * .94 + bh * s * (bh > 20 ? .33 : .3);
    else if (how === 'side') { x -= R * .5 * m + bw * s / 2; y = foot - H * .55; }
    else if (how === 'head') { x += R * .3 * m + bw * s / 2; y = foot - H * .84; }
    else { alpha = ST_SIZE.wrapAlpha; if (e.ground) { s = Math.max(H * w / bh, R * 1.15 / bw); y = foot + R * .2 * m - bh * s / 2; } else y = foot - H * .52; }
    return [x - (b[0] + bw / 2 - e.px) * s, y - (b[1] + bh / 2 - e.py) * s, s, how, alpha * (at ? at[4] : 1), foot, R * m, x];
  }
  // Three passes: 0 just before the unit is drawn (what is behind it), 1 just after (what is on or round it, so whoever stands nearer covers it), 2 over the whole board (the marks
  // by the head and chest). An art the unit stands in is cut at its boots between 0 and 1, so nothing is painted twice.
  const PASS = { in: 1, on: 1, wrap: 1, floor: 0, side: 2, head: 2, crown: 2 };
  function statusOf(g, u, t, pass) {
    const ks = statusKeys(u); if (!ks.length) return; stLive = true; const places = [[], [], []];
    for (const s of ks) { const key = FX_MAP.status[s], p = places[placeOf(s)]; if (!p.includes(key)) p.push(key); } // statuses that share art show it once
    places.forEach((p, i) => {
      if (!p.length) return; const key = p[Math.floor(t / 1600) % p.length], e = FXS.info(key), how = FX.statusFit(key, i)[0];
      if (PASS[how] !== pass && !(how === 'in' && pass === 0)) return;
      const [x, y, s, , alpha, foot, size, mid] = statusSpot(u, key, e, i);
      if (how === 'in') { const line = foot - size * ST_SIZE.lip; g.save(); g.beginPath(); g.rect(mid - size * 4, pass ? line : line - size * 9, size * 8, size * 9); g.clip(); }
      FXS.paint(g, { key, e, alpha, flip: false }, Math.floor((t + (u.x * 7 + u.y * 13) * 37) / e.ms) % e.n, x, y, s, 0);
      if (how === 'in') g.restore();
    });
  }
  const stReady = () => !!(ctx && ctx.units && sp() && sheetsOk()), stShown = u => !!u && u.hp > 0 && !stOn(u.st && u.st.vanish);
  FX.statusKeys = statusKeys;
  // status loops are drawn on the board canvas by its unit pass (index.html COMPOSE), so a board with statuses needs no overlay
  FX.statusOn = g => { stLive = false; if (stReady()) for (const u of ctx.units()) if (stShown(u)) statusOf(g, u, now(), 2); };
  FX.statusUnit = (g, u, pass) => { if (stReady() && stShown(u) && ctx.units().includes(u)) statusOf(g, u, now(), pass); };
  // Shadowmage rifts: a looping tear stands on each rift's hex (the board's own marker is only the fallback when there is no art)
  let rLive = false;
  const RIFT = { scale: 0.6 };
  FX.riftArt = () => !!(ctx && ctx.rifts && sp() && sheetsOk() && FXS.info(FXS.pick('misc', 'rift')));
  FX.riftsOn = g => {
    rLive = false; if (!FX.riftArt()) return;
    const rs = ctx.rifts(); if (!rs.length) return; rLive = true; const t = now();
    for (const r of rs) {
      const key = FXS.pick('misc', r.mine ? 'rift' : 'riftFoe') || FXS.pick('misc', 'rift'), e = FXS.info(key); if (!e) continue;
      const [x0, y0, R] = pt(r.x, r.y, 0), s = fxScale(R) * RIFT.scale, a = r.linked ? 1 : .75;
      g.save(); g.fillStyle = r.mine ? 'rgba(130,70,220,.35)' : 'rgba(235,85,150,.35)'; g.globalAlpha = a * (r.fading ? .6 : 1); g.beginPath(); g.ellipse(x0, y0 + R * .1, R * .62, R * .3, 0, 0, 7); g.fill(); g.restore(); // a stain on the ground, brighter when the pair is linked
      const f = Math.floor((t + (r.x * 7 + r.y * 13) * 53) / e.ms) % e.n;
      FXS.paint(g, { key, e, alpha: a * (r.fading ? .6 : 1), flip: false }, f, x0, y0 + R * .2 - (e.h - e.py) * s, s, 0);
    }
  };
  // Ground effects that stay: the small art on each hex, under the units (GMARK.art in ground_marks.js says which kinds move). Tint, outline and turn count are drawn with the terrain
  let gLive = false;
  FX.groundArt = () => !!(ctx && ctx.ground && window.GMARK && sheetsOk() && FXS.info(FXS.pick('ground', 'holy')));
  FX.groundOn = g => {
    gLive = false; const t1 = now(); ground = ground.filter(h => !h.done);
    for (const h of ground) { const p = h.pos(), f = FXS.frameOf(h, t1); if (f !== null && f >= 0) FXS.paint(g, h, f, p[0], p[1], p[2], p[3]); }
    gLive = ground.length > 0; if (!FX.groundArt()) return;
    const list = ctx.ground(); if (!list.length) return; const t = now();
    for (const it of list) {
      const G = GMARK.art[it.kind]; let key = G && FXS.pick('ground', G.as || it.kind); if (!key) continue; if (G.tint) key += G.tint; const e = FXS.info(key); if (!e) continue;
      const [x0, y0, R] = pt(it.x, it.y, 0), s = fxScale(R) * G.z * (it.radius ? .6 + .45 * it.radius : 1), still = G.still !== undefined;
      FXS.paint(g, { key, e, alpha: 1, flip: still && (it.x * 3 + it.y * 5) % 2 === 1 }, still ? G.still : sp() ? Math.floor((t + (it.x * 7 + it.y * 13) * 53) / e.ms) % e.n : e.n >> 1, x0, it.kind === 'well' ? y0 + (e.py - e.h / 2) * s : y0 + R * (.2 + (it.radius ? .6 * it.radius : 0)) - (e.h - e.py) * s, s, 0);
      if (!still && sp()) gLive = true;
    }
  };
  FX.statusLive = () => stLive || rLive || gLive;

  // Dashes (k:'move'): a trail by element, or dust where the dasher leaves and a puff where it lands. steps: tiles walked.
  FX.dash = function (u, x0, y0, x1, y1, id, steps) {
    if (!ctx || !sp() || !sheetsOk() || !u || (ctx.hidden && ctx.hidden(u))) return 0;
    const A = AB0(id) || {}, st = styleOf(id, A), Mv = r => FXS.pick('move', r);
    const D = RX(id); if (D && D.dash) { const ms = T((steps || 1) * (ctx.stepMs || 120)); recipe(Object.create(u, { x: { value: x1 }, y: { value: y1 }, x0: { value: x0 }, y0: { value: y0 } }), id, A, { x: x1, y: y1 }, D, ms); settleAt = Math.max(settleAt, now() + ms + T(200)); return ms; }
    const flip = pt(x1, y1, 0)[0] < pt(x0, y0, 0)[0] - 1, walk = (steps || 1) * (ctx.stepMs || 120), tags = A.tags || [];
    const mid = { x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
    let fl;
    if (st.el === 'fire' || st.el === 'lightning') fl = sheetAt(Mv(st.el), mid.x, mid.y, { at: walk / 2, flip });
    else if (st.el === 'shadow' || tags.includes('stealth')) { sheetAt(Mv('shadow'), x0, y0, { flip }); fl = sheetAt(Mv('shadow'), x1, y1, { at: walk, flip }); }
    else if (st.el === 'arcane' || tags.includes('blink') || tags.includes('teleport')) fl = sheetAt(Mv('blink'), mid.x, mid.y, { at: walk / 2, flip });
    else { sheetAt(Mv('dust'), x0, y0, { flip }); fl = sheetAt(Mv('land'), x1, y1, { at: walk }); }
    settleAt = Math.max(settleAt, now() + fl + T(200)); return fl;
  };
  FX.kick = () => kick();

  // ---------- the casting sequence (phase B) ----------
  // Incantations: each charged spell's own line (fx_incant.js, FX.INCANT.byAbility) wins; these element lines are the fallback.
  const INCANT = {
    fire: 'Ash of the first hearth, wake and take your due.', frost: 'Still the river, still the blood, still the breath.',
    lightning: 'Sky, lend me your temper for a heartbeat.', holy: 'Let the light that judges find its mark.',
    shadow: 'What the dark has lent, the dark takes back.', poison: 'Rot runs patient. Rot runs deep.',
    nature: 'Root and thorn, remember the ground you broke.', arcane: 'Layer on layer, the weave pulls tight.',
    mind: 'Hear me inside your own skull.', spirit: 'The old ones walk beside you. Stand.', song: 'Last verse, loudest chorus.'
  };
  FX.INCANT = { byElement: INCANT, byAbility: window.FX_INCANT || {} }; // per-spell lines: fx_incant.js
  const lastLine = {};
  FX.incantFor = id => { // a spell's lines (a string or a list): one at random, never the one it used last
    let ls = FX.INCANT.byAbility[id]; if (!ls) return ''; if (typeof ls === 'string') return ls;
    const pool = ls.length > 1 ? ls.filter(l => l !== lastLine[id]) : ls;
    return (lastLine[id] = pool[Math.floor(lookRnd() * pool.length)] || '');
  };
  FX.banner = 2;
  try { const v = localStorage.getItem('fxbanner'); if (v !== null && +v >= 0 && +v <= 2) FX.banner = +v; } catch (e) { }
  FX.setBanner = n => { FX.banner = n; try { localStorage.setItem('fxbanner', n); } catch (e) { } };
  FX.cycleBanner = () => { FX.setBanner((FX.banner + 2) % 3); return FX.bannerLabel(); };
  FX.bannerLabel = () => ['Banner off', 'Banner: names', 'Banner: full'][FX.banner];

  const charges = new Map(); // caster -> its magic circle (drawn under the unit by sprites.js)
  let dimA = 0, dimT = 0, dimCol = '4,6,14', lit = [], seqOn = false, skip = false, wake = [], ban = null, banT = 0;
  const isSpell = A => !!A && ((A.tags || []).includes('spell') || A.show) && /* show: a boss's move, staged like a spell */ A.k !== 'trap' && A.k !== 'move';
  const elOf = A => { const e = FX.elementOf(A); return e === 'physical' ? 'arcane' : e; };
  FX.isSpell = isSpell;
  FX.wantsPrelude = A => !!(ctx && sp() && sheetsOk() && isSpell(A));
  function wait(ms) { if (skip) return Promise.resolve(); return new Promise(r => { const id = setTimeout(done, ms); function done() { clearTimeout(id); wake = wake.filter(f => f !== done); r(); } wake.push(done); }); }
  FX.skipSeq = () => { if (!seqOn) return false; skip = true; wake.slice().forEach(f => f()); return true; };
  FX.seqBusy = () => seqOn;

  FX.chargeStart = function (u, id, aim) {
    const A = AB0(id); if (!u || !FX.wantsPrelude(A)) return;
    FX.chargeEnd(u, true);
    const h = FXS.charge(FXS.pick(elOf(A), 'circle', id), null, { speed: 1 / (sp() || 1), layer: 'under' });
    if (h) { h.el = elOf(A); charges.set(u, h); u.fxCharge = { aim: aim || null }; if (window.SPR && SPR.kick) SPR.kick(); }
  };
  FX.chargeEnd = function (u, quiet) { // the spell goes off: the circle plays its pillar and fades (quiet: just remove it)
    const h = charges.get(u); if (u) u.fxCharge = null; if (!h) return;
    if (quiet) { FXS.stop(h); charges.delete(u); } else FXS.release(h);
  };
  FX.chargeBreak = function (u) { // interrupted or killed: the circle shatters
    const h = charges.get(u); if (u) u.fxCharge = null; if (!h) return;
    FXS.stop(h); charges.delete(u);
    if (sheetsOk() && sp()) { sheetAt(FXS.pick('default', 'broken'), u.x, u.y); if (!(ctx.hidden && ctx.hidden(u))) scatter(u, h.el); }
  };
  FX.charging = u => charges.has(u);
  FX.underBusy = () => charges.size > 0;
  FX.under = function (g, u, x, y, R) { // called by sprites.js before it draws the unit standing at (x, y)
    const h = charges.get(u); if (!h) return;
    if (!FXS.drawAt(g, h, x, y, fxScale(R))) charges.delete(u);
  };

  function banner(name, line) {
    if (!ctx || !ctx.host) return;
    if (!ban) {
      const st = document.createElement('style');
      st.textContent = '#fxban{position:fixed;left:50%;transform:translateX(-50%);z-index:40;width:min(calc(var(--vw,1vw)*92),460px);padding:8px 14px;text-align:center;pointer-events:none;' +
        'background:rgba(16,24,34,.86);border:1px solid rgba(217,178,90,.7);border-radius:6px;box-shadow:inset 0 0 0 3px rgba(12,19,27,.9),inset 0 0 0 4px rgba(217,178,90,.22),0 8px 22px rgba(0,0,0,.5);' +
        'opacity:0;transition:opacity .12s}#fxban.on{opacity:1}#fxban b{display:block;color:#e2b24c;font:700 15px Palatino,Georgia,serif;letter-spacing:.05em}' +
        '#fxban i{display:block;margin-top:3px;color:#e9e4d3;font:italic 13px Palatino,Georgia,serif}#fxban i:empty{display:none}';
      document.head.appendChild(st);
      ban = document.createElement('div'); ban.id = 'fxban'; ban.setAttribute('role', 'status'); ban.innerHTML = '<b></b><i></i>'; document.body.appendChild(ban);
    }
    const r = ctx.host.getBoundingClientRect(), padT = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--padT')) || 0;
    ban.style.top = Math.max(8, r.top + Math.min(padT, 120) + 6) + 'px';
    ban.firstChild.textContent = name || ''; ban.lastChild.textContent = line || '';
    ban.classList.add('on'); banT++;
  }
  function bannerOff(n) { if (ban && (n === undefined || n === banT)) ban.classList.remove('on'); }
  FX.bannerText = () => (ban && ban.classList.contains('on') ? ban.firstChild.textContent + (ban.lastChild.textContent ? ' | ' + ban.lastChild.textContent : '') : '');

  function drawDim(g, t) {
    const want = (seqOn || settleAt > t) && lit.length ? 1 : 0, dt = Math.min(64, t - (dimT || t)); dimT = t;
    dimA = want ? Math.min(1, dimA + dt / T(160)) : Math.max(0, dimA - dt / T(220));
    const veil = dimA > 0.005 ? '0 0 0 3000px rgba(' + dimCol + ',' + (0.5 * dimA).toFixed(2) + ')' : ''; if (ov.veil !== veil) ov.style.boxShadow = ov.veil = veil; // the sky round the board goes dark with it
    if (dimA <= 0.005) { if (!want) lit = []; return; }
    const W = ov.width, H = ov.height;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = 'rgba(' + dimCol + ',' + (0.5 * dimA).toFixed(3) + ')'; g.fillRect(0, 0, W, H); g.restore();
    g.save(); g.globalCompositeOperation = 'destination-out';
    for (const u of lit) { // soft cut-outs: the caster and its targets stay lit
      if (!u || u.hp <= 0 && !u.dead) continue; const [x, y, R0] = body(u.x, u.y), R = R0 * figK(figAt(u.x, u.y));
      g.save(); g.translate(x, y - R * 0.1); g.scale(1, 1.5); const gr = g.createRadialGradient(0, 0, 0, 0, 0, R * 1.05);
      gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.65, 'rgba(0,0,0,.95)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R * 1.05, 0, 7); g.fill(); g.restore();
    }
    g.restore();
  }

  // ---- the gathering: the element drawn into the caster's hand as particles, then the release (Project doc design/vfx_overhaul.md, "Casting tiers") ----
  // Quick (instant, up to 2 AP): 0.3 s, no dim, the name shows without holding anything up. Full (charged, or 3 AP and more): the circle, the scene
  // darkened in the element's colour, about a second (an incantation keeps its reading time). Drawn in code, in pixels of the board's own scale.
  const CAST = { quick: 300, full: 960, maxQuickAP: 2 };
  const RAMP = { // white-hot, light, main, dark: a particle runs from dark to white as it nears the hand
    fire: ['#fffad2', '#ffc846', '#ff6e1e', '#961e14'], frost: ['#ffffff', '#c8f0ff', '#6ebeff', '#325abe'], lightning: ['#ffffff', '#fffaaa', '#ffd732', '#7864dc'], holy: ['#ffffff', '#fff5be', '#facd5a', '#b47828'],
    shadow: ['#f0d2ff', '#af64f0', '#692daf', '#230c3c'], poison: ['#ebffb4', '#aae646', '#5fa528', '#2d5019'], nature: ['#f0ffc8', '#8cdc5a', '#41a541', '#6e4b28'], arcane: ['#fff0ff', '#e1a0ff', '#a55ffa', '#502daa'],
    mind: ['#fff0fa', '#ffa0d7', '#eb55aa', '#78236e'], spirit: ['#f5ffff', '#a0f5eb', '#46c3c3', '#1e5f7d'], song: ['#fffadc', '#ffd278', '#f08caa', '#8c4682'] };
  const rampOf = el => RAMP[el] || RAMP.arcane;
  const tintOf = el => { const n = parseInt(rampOf(el)[3].slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255].map(v => Math.round(v * .22)).join(','); }; // the dim, coloured
  const px2 = (g, x, y, r) => g.fillRect(Math.round(x / 2) * 2 - r, Math.round(y / 2) * 2 - r, r * 2, r * 2);
  // sets g so that (0, 0) is the caster's feet and one unit is the pixel the effects are drawn in at half size; returns the raised hand
  function atCaster(g, u, left) { const f = shapeOf(u), [x, y, R] = pt(u.x, u.y, 0), k = R / 37.6 * figBig(f), long = u.wpn && /staff|wand|spear|polearm/.test(u.wpn.family || ''); g.translate(x, y - R * Math.max(0, f.foot)); g.scale(k, k); return [(left ? -1 : 1) * (long ? 24 : 13), long ? -94 : -84]; }
  function mote(g, el, C, i, p, q, hx, hy, big) { // particle i of the gathering at its own progress p (0 born, 1 in the hand); q: the whole gathering's
    const b = rr(i, 21), c = rr(i, 22), an = b * 6.283, e = p * p * (3 - 2 * p), z = c < .6 ? 2 : 3; g.fillStyle = g.strokeStyle = C[Math.max(0, Math.min(3, 3 - Math.floor(p * 4)))]; g.lineWidth = 2; g.globalAlpha = 1;
    if (el === 'fire') { const sx = (b - .5) * 70 * big; px2(g, sx + (hx - sx) * e + Math.sin(p * 9 + i) * 5 * (1 - p), -4 + (hy + 4) * e, z); }
    else if (el === 'frost') { const r = 58 * big * (1 - e); shard(g, hx + Math.cos(an) * r, hy + Math.sin(an) * r * .9, z + 5, (z + 1), 1.571); }
    else if (el === 'lightning') { const fr = Math.floor(q * 14), r = 50 * big * (1 - .5 * p); if ((fr + i) % 3) return; g.beginPath(); for (let j = 0; j < 5; j++) { const v = 1 - j / 4, w = j && j < 4 ? 14 : 0; g.lineTo(hx + Math.cos(an) * r * v + (rr(i * 9 + j, fr) - .5) * w, hy + Math.sin(an) * r * v + (rr(i * 9 + j, fr + 50) - .5) * w); } g.strokeStyle = C[2]; g.lineWidth = 4; g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.stroke(); }
    else if (el === 'holy') { const sx = hx + (b - .5) * 60 * big, x = sx + (hx - sx) * e, y = hy - 78 * big * (1 - e); g.globalAlpha = .75; g.fillRect(x - 1, y - 12 * (1 - p) - 4, 2, 12 * (1 - p) + 4); g.globalAlpha = 1; g.fillRect(x - 5, y - 1, 10, 2); }
    else if (el === 'shadow') { const r = 62 * big * (1 - e), w = an + p * 3.2, x = hx + Math.cos(w) * r, y = hy - hy * .55 * (1 - e) + Math.sin(w) * r * .4; const c0 = g.fillStyle; g.fillStyle = C[3]; px2(g, x, y, z + 2); g.fillStyle = c0; px2(g, x, y, z); }
    else if (el === 'poison') { g.beginPath(); g.arc((b - .5) * 60 * big * (1 - e) + hx * e + Math.sin(p * 8 + i) * 4, -2 + (hy + 2) * e, 2 + z * (1.3 - p * .4), 0, 7); g.stroke(); g.globalAlpha = .4; g.fill(); g.globalAlpha = 1; }
    else if (el === 'nature') { const r = 54 * big * (1 - e), w = an + p * 4.5; g.fillStyle = i % 3 ? C[1] : C[2]; leaf(g, hx + Math.cos(w) * r, hy + (1 - e) * 40 + Math.sin(w) * r * .45, 4, w * 2); }
    else if (el === 'spirit') { const r = 46 * big * (1 - q), w = (i % 3) * 2.094 + q * 9 - Math.floor(i / 3) % 6 * .2; px2(g, hx + Math.cos(w) * r, hy + 18 * (1 - q) + Math.sin(w) * r * .5, z); }
    else if (el === 'song') note(g, (b - .5) * 74 * big * (1 - e * .7) + hx * e * .7, -10 + (hy + 10) * e + Math.sin(p * 7 + i) * 5, 6);
    else if (el === 'mind') { if (i % 4) return; const r = 48 * big * (1 - e); g.beginPath(); g.ellipse(hx, hy, r, r * .8, 0, 0, 7); g.stroke(); }
    else { const r = 50 * big * (1 - e * .95), w = an + p * 5; g.strokeRect(hx + Math.cos(w) * r - z, hy + Math.sin(w) * r - z, z * 2 + 1, z * 2 + 1); } // arcane: small squares on a closing orbit
  }
  function gather(u, el, aim, wait0, ms, n, big) { // ms real, starting wait0 from now; returns its entry in the draw list
    const C = rampOf(el), left = pt(aim.x, aim.y, 0)[0] < pt(u.x, u.y, 0)[0] - 1, still = calm(), en = { t0: now() + wait0, dur: ms, draw(g, q) {
      const [hx, hy] = atCaster(g, u, left); glow(g, hx, hy, (8 + 22 * q) * big, C[1], .6 * q); if (still) return; // reduced motion: only the light grows
      for (let i = 0; i < n; i++) { const p = (q - rr(i, 20) * .55) / .45; if (p > 0 && p < 1) mote(g, el, C, i, p, q, hx, hy, big); } } };
    list.push(en); kick(); return en;
  }
  function release(u, el, aim, big) { // the light lets go: a star in the hand, a ring at the feet
    const C = rampOf(el), left = pt(aim.x, aim.y, 0)[0] < pt(u.x, u.y, 0)[0] - 1; if (calm()) return;
    addT(0, 140, (g, q) => { const [hx, hy] = atCaster(g, u, left), r = (15 + 12 * q) * big, w = Math.max(2, 5 * (1 - q)), z = (16 + 24 * q) * big; glow(g, hx, hy, r, C[1], .9 * (1 - q)); g.globalAlpha = 1 - q * .6; g.fillStyle = C[0]; g.fillRect(hx - r, hy - w / 2, r * 2, w); g.fillRect(hx - w / 2, hy - r, w, r * 2);
      g.globalAlpha = .9 * (1 - q); g.strokeStyle = C[1]; g.lineWidth = 3; g.beginPath(); g.ellipse(0, 0, z, z * .36, 0, 0, 7); g.stroke(); });
  }
  function scatter(u, el) { // a broken cast: what was gathered falls and goes out
    const C = rampOf(el); if (calm()) return;
    addT(0, 620, (g, q) => { const [, hy] = atCaster(g, u, false); for (let i = 0; i < 26; i++) { const an = rr(i, 31) * 6.283, d = 20 + 50 * rr(i, 32); g.fillStyle = C[1 + i % 3]; g.globalAlpha = 1 - q; px2(g, Math.cos(an) * d * q, Math.min(0, hy * .8 + Math.sin(an) * d * q + 110 * q * q), i % 3 ? 2 : 3); } });
  }
  const quickCast = (A, o) => !(A.ct > 0) && !A.show && !o && (A.c || 0) <= CAST.maxQuickAP;
  FX.castTier = (A, o) => quickCast(A, o) ? 'quick' : 'full';

  // Plays before a spell resolves: the wind-up (instant spells; a charged spell's circle is already up), the dim with the caster and
  // targets lit, the camera, the banner and the gathering, then the circle's release. Rules wait for it. A quick cast is only the gathering.
  FX.prelude = function (u, id, A, t, aim, o) { // o.tiles: the ground it will strike, when the caller knows (a boss's marked attack)
    if (!u || !FX.wantsPrelude(A)) return Promise.resolve();
    aim = aim || (t ? { x: t.x, y: t.y } : { x: u.x, y: u.y });
    const el = elOf(A); seqOn = true; skip = false; kick();
    const cam = ctx.cam, seen = !(ctx.hidden && ctx.hidden(u)); let freed = false, light = null;
    if (quickCast(A, o) && !charges.has(u)) return (async () => {
      try {
        lit = []; const [ms, both] = !cam ? [0, true] : seen ? cam.quick(u, aim) : [cam.target(u, aim) || 0, true], d = T(CAST.quick), w0 = Math.max(0, ms - d); // caster and target in view together when they fit; the light gathers as the camera arrives
        if (FX.banner) { banner(A.n, ''); const n = banT; setTimeout(() => bannerOff(n), w0 + d + T(500)); }
        if (seen) { u.fxCharge = { aim }; if (window.SPR && SPR.kick) SPR.kick(); light = gather(u, el, aim, w0, d, 20, 1); }
        await wait(w0 + d); if (seen && !skip) release(u, el, aim, 1);
        if (!both) { if (seen) await wait(T(140)); const far = cam.target(u, aim, skip); if (far) await wait(far); } // too far apart for one view: the caster first, then over to the target
      } finally { if (light) { light.dur = 0; u.fxCharge = null; } seqOn = false; kick(); }
    })();
    return (async () => {
      try {
        if (cam && seen) { const ms = cam.caster(u); if (ms) await wait(ms); } // first the caster
        if (!charges.has(u)) FX.chargeStart(u, id, aim);
        else if (u.fxCharge) u.fxCharge.aim = aim;
        let tiles = [[aim.x, aim.y]]; if (o && o.tiles) tiles = o.tiles; else if (A.area && ctx.footprint) { try { tiles = ctx.footprint(u, A, aim) || tiles; } catch (e) { } }
        lit = [u, t].concat(tiles.map(([x, y]) => ctx.unitOn && ctx.unitOn(x, y))).filter((v, i, a) => v && a.indexOf(v) === i);
        const line = FX.banner === 2 && (A.ct || 0) > 0 && !(o && o.quick) ? (FX.incantFor(id) || INCANT[el] || '') : '';
        if (FX.banner) banner(A.n, line);
        const n = banT;
        // an incantation has reading time, not scaled by Fast: about 1.2 s plus 55 ms a character (a 60-character line holds 4.5 s)
const hold = o && o.quick || A.show ? T(420) : line ? 1200 + 55 * line.length : T(CAST.full), d = Math.min(hold, T(CAST.full)); // quick: a boss's small attack, its name only
        dimCol = tintOf(el); if (seen) light = gather(u, el, aim, hold - d, d, 46, 1.25);
        await wait(hold); if (light) { light.dur = 0; if (!skip) release(u, el, aim, 1.25); }
        bannerOff(n);
        if (cam) { // the circle goes off, then on to the target, and there the spell lands
          FX.chargeEnd(u); freed = true; if (seen && (aim.x !== u.x || aim.y !== u.y)) await wait(T(260));
          const ms = cam.target(u, aim, skip); if (ms) await wait(ms);
        }
      } finally {
        if (light) light.dur = 0; if (!freed) FX.chargeEnd(u); seqOn = false; settleAt = Math.max(settleAt, now() + T(200)); kick();
      }
    })();
  };
  const AB0 = id => (window.GAME_DATA && GAME_DATA.abilities && GAME_DATA.abilities[id]) || (typeof AB !== 'undefined' ? AB[id] : null);

  // A name (and a spoken line) over the board without a casting sequence: a boss beginning a marked attack. A promise: resolved when it has been read.
  FX.announce = (name, line, more) => { if (!ctx || !sp() || !FX.banner) return Promise.resolve(); if (FX.banner < 2) line = ''; banner(name, line); const n = banT; return new Promise(r => setTimeout(() => { bannerOff(n); r(); }, (line ? 800 + 34 * line.length : 700) + (more || 0))); };
  // A flash over the whole screen, not only the board's own canvas (which leaves the sky behind it bare).
  function glare(delay, col, a, dur) {
    if (calm()) return; const id = setTimeout(() => {
      const box = document.getElementById('bwo'); if (!box || !sp()) return; const d = document.createElement('div'); d.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:4;background:' + col; box.appendChild(d);
      const run = d.animate ? d.animate([{ opacity: a }, { opacity: 0 }], { duration: T(dur || 260), easing: 'ease-out' }) : null; if (run) run.onfinish = () => d.remove(); else d.remove();
    }, T(delay)); return id;
  }
  // For fx_boss.js: the pieces its set pieces are drawn with.
  FX.kit = () => ctx && sp() && sheetsOk() ? { pt, body, figPt, sheetAt, shot, addT, T, ringW, glow, flash: glare, kick, pick: FXS.pick, dist: ctx.dist, unitOn: ctx.unitOn, rnd: lookRnd,
    quake(delay, dur, amp) { shake = { t0: now() + T(delay), dur: T(dur), amp }; kick(); }, settle(ms) { settleAt = Math.max(settleAt, now() + T(ms)); kick(); } } : null;

  // ---------- public hooks ----------
  FX.init = c => { ctx = c; if (window.FXS) FXS.preloadAll(); };
  FX.setLevel = n => { FX.level = n; try { localStorage.setItem('fxlevel', n); } catch (e) { } if (!n) { list = []; if (window.FXS) FXS.clear(); charges.forEach((h, u) => { u.fxCharge = null; }); charges.clear(); lit = []; bannerOff(); } };
  FX.cycle = () => { FX.setLevel((FX.level + 1) % 3); return FX.label(); };
  FX.label = () => ['FX off', 'FX fast', 'FX'][FX.level];
  FX.busy = () => list.length > 0;
  FX.clear = () => { list = []; ground = []; if (window.FXS) FXS.clear(); settleAt = readAt = 0; charges.forEach((h, u) => { u.fxCharge = null; }); charges.clear(); lit = []; dimA = 0; bannerOff(); if (host) host.style.transform = ''; shake = null; };
  FX.hold = () => (sp() ? Math.min(3000, Math.max(0, Math.max(settleAt, readAt) - now())) : 0); // ms the camera should stay: until the hit has played and its numbers are read
  FX.settle = () => (sp() ? Math.max(0, settleAt - now()) : 0); // ms until the last spell's hit (plus a short tail) has played

  // Metamagic riding on a spell: Widen sends a violet wave out of the target tile, Reach draws a cyan streak the whole way and a ring at the far end,
  // Twin leaves a hologram echo behind the caster (a repeat cast arrives with m.echo and shows the echo again, fainter)
  function metaFx(u, m, aim) {
    const s = sp() || 1, from = { x: u.x, y: u.y };
    if (m.widen) {
      sheetAt(FXS.pick('misc', 'buff', 'widen'), aim.x, aim.y, { at: T(260) });
      addT(160, 520, (g, p) => { const [px, py, R] = pt(aim.x, aim.y, 0); ringW(g, px, py, R * (.6 + 2.4 * p), 4 * (1 - p) + 1, '#b982ff', .85 * (1 - p)); ringW(g, px, py, R * (.4 + 1.7 * p), 2, '#fff', .5 * (1 - p)); });
    }
    if (m.reach) {
      sheetAt(FXS.pick('misc', 'buff', 'reach'), aim.x, aim.y, { at: T(300) });
      addT(0, 560, (g, p) => {
        const [x0, y0] = pt(from.x, from.y, 0), [x1, y1, R] = pt(aim.x, aim.y, 0), q = Math.min(1, p * 2.2), a = 1 - p;
        const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, 'rgba(110,215,255,0)'); gr.addColorStop(1, 'rgba(160,235,255,' + (.8 * a) + ')');
        g.save(); g.strokeStyle = gr; g.lineWidth = 3 * a + 1; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + (x1 - x0) * q, y0 + (y1 - y0) * q); g.stroke(); g.restore();
        ringW(g, x1, y1, R * (.5 + 1.2 * p), 2, '#7fe3ff', .8 * a);
      });
    }
    if (m.twin || m.echo) sheetAt(FXS.pick('misc', 'buff', 'twin'), u.x, u.y, { at: T(m.echo ? 150 : 100) });
  }
  // A chaining spell (Twin on Lightning) jumps from one foe to the next
  FX.chainArc = function (a, b) {
    if (!ctx || !sp() || !a || !b) return;
    addT((FX.lag || 0) / (sp() || 1) + 80, 320, (g, p) => {
      const [x0, y0] = body(a.x, a.y), [x1, y1] = body(b.x, b.y), n = 7; g.save(); g.globalAlpha = 1 - p * p; g.lineCap = 'round'; g.lineJoin = 'round';
      const seed = Math.floor(p * 6); const pts = []; for (let i = 0; i <= n; i++) { const f = i / n, j = (i && i < n) ? Math.sin(seed * 12.9 + i * 78.2) * 7 : 0; pts.push([x0 + (x1 - x0) * f + j * (y1 - y0) / 40, y0 + (y1 - y0) * f - j * (x1 - x0) / 40]); }
      for (const [w, c] of [[5, 'rgba(110,190,255,.45)'], [2, '#e8f6ff']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }
      g.restore();
    }); kick();
  };
  // Twin's repeat cast arrives with m.echo: it plays a moment after the first, so the two do not overlap (the rules resolve at once; the numbers wait with it)
  const ECHO_GAP = 520;
  // Multi-hit skills (Rapid Fire's shots, Flurry's strikes): one staggered cast per hit, each at its own target, and each hit's numbers
  // wait for their own landing (the engine calls FX.hitAt(i) before it deals hit i).
  const VOLLEY_GAP = 190; let vi = 0;
  function volley(u, id, A, t, tile, n) {
    const flur = !!A.flurry, sl = !flur && u.shotList && u.shotList.length ? u.shotList : null, gap = T(flur ? 170 : VOLLEY_GAP), lags = [];
    let last = 0;
    for (let i = 0; i < n; i++) {
      const tg = sl ? (sl[i] || sl[sl.length - 1]) : t, tl = tg ? { x: tg.x, y: tg.y } : tile, D = i * gap;
      const lm = FXS.mark(), ln = list.length, sh0 = shake; vi = i;
      const fl = castNow(u, id, A, tg, tl);
      if (D) { for (let k = ln; k < list.length; k++) list[k].t0 += D; FXS.shiftSince(lm, D); if (shake && shake !== sh0) shake.t0 += D; }
      lags.push(Math.max(0, fl) + D); last = Math.max(last, Math.max(0, fl) + D);
    }
    vi = 0; FX.lags = lags; FX.lag = lags[0]; settleAt = Math.max(settleAt, now() + last + T(350));
    setTimeout(() => { FX.lag = 0; FX.lags = null; }, 0); kick(); return last;
  }
  // Lashing Vines: a vine hex whips the foe the Warden just struck (one whip per hex, a beat after the hit and a beat apart)
  FX.vineLash = function (from, t, i) {
    if (!ctx || !sp() || !t || !sheetsOk()) return;
    const key = FXS.pick('nature', 'lineFly', 'thorn_whip') || FXS.pick('nature', 'wandFly') || FXS.pick('misc', 'hit'); if (!key) return;
    const d = T(170 + i * 90), dur = T(120 + Math.min(4, ctx.dist(from, t)) * 45), bodyAt = (x, y) => () => body(x, y);
    shot(key, bodyAt(from.x, from.y), bodyAt(t.x, t.y), { delay: d, dur, arc: (i % 2 ? -1 : 1) * R0() * .5 });
    const spark = FXS.pick('nature', 'spark'); if (spark) sheetAt(spark, t.x, t.y, { at: d + dur, land: 1 });
    settleAt = Math.max(settleAt, now() + d + dur + T(250)); kick();
  };
  FX.hitAt = i => { const l = FX.lags; if (l && l.length) { FX.lag = l[Math.min(i, l.length - 1)]; setTimeout(() => { FX.lag = 0; FX.lags = null; }, 0); } };
  FX.cast = function (u, id, A, t, tile) {
    FX.lags = null; const nh = A ? (A.shots || A.flurry || 0) : 0;
    if (nh > 1 && u && ctx && sp()) return volley(u, id, A, t, tile, nh);
    const m = u && u.metaNow; if (!(m && m.echo) || !ctx || !sp()) return castNow(u, id, A, t, tile);
    const lm = FXS.mark(), ln = list.length, sh0 = shake, fl = castNow(u, id, A, t, tile), D = T(ECHO_GAP);
    for (let i = ln; i < list.length; i++) list[i].t0 += D;
    FXS.shiftSince(lm, D); if (shake && shake !== sh0) shake.t0 += D; settleAt += D;
    FX.lag = (FX.lag || 0) + D; setTimeout(() => { FX.lag = 0; }, 0); kick(); return fl + D;
  };
  function castNow(u, id, A, t, tile) {
    FX.lag = 0; if (!ctx || !sp() || !u) return 0;
    const st = styleOf(id, A), from = { x: u.x, y: u.y }; curEl = st.el;
    const aim = tile || (t ? { x: t.x, y: t.y } : A.self || A.k === 'self' ? from : null);
    if (!aim) return 0;
    if (A.k === 'trap' && ctx.mine && !ctx.mine(u)) return 0; // a hidden trap shows nothing to the other side
    if (ctx.cam && !vi) try { ctx.cam.look(u, aim); } catch (e) { } // never play out of sight
    if (!vi && !isSpell(A) && FX.banner && A.k !== 'move' && id !== u.attackId && A.n) { banner(A.n, ''); const n = banT; setTimeout(() => bannerOff(n), T(700)); }
    if (u.metaNow && isSpell(A) && A.k !== 'self' && A.k !== 'summon') metaFx(u, u.metaNow, aim);
    const Q = A.mix || A.vial ? RX('brew') : RX(id); let fl = Q && !Q.add ? recipe(u, id, A, aim, Q) : -1; layered = !!(Q && Q.add && (Q.L || []).some(l => l[1][0] === 't'));
    if (!Q && A.k === 'summon') { fl = 0; if (window.FX_MAP && FX_MAP.byAbility && FX_MAP.byAbility[id]) FX.summon(aim.x, aim.y, id); } // a placing skill (index.html resolveSummon)
    if (fl < 0) fl = spellFx(u, id, A, aim, st);
    if (fl < 0) fl = physFx(u, id, A, aim, st);
    if (fl >= 0) { settleAt = Math.max(settleAt, now() + fl + T(350)); }
    else if (A.k === 'self') { fl = 0; ringPulse([u.x, u.y], st.col, true, 0); }
    else {
      fl = 0; const far = aim.x !== from.x || aim.y !== from.y;
      if (far && st.proj !== 'none') fl = flight(st, from.x, from.y, aim.x, aim.y, 0);
      else if (far && A.k !== 'dmg') fl = flight({ ...st, proj: 'orb' }, from.x, from.y, aim.x, aim.y, 0); // heals and buffs always travel
      if (A.k === 'dmg' || A.k === 'debuff') {
        if (A.area && ctx.footprint) {
          let tiles = []; try { tiles = ctx.footprint(u, A, aim) || []; } catch (e) { }
          if (A.area === 'chain') { // zigzag from the first target out to each other struck foe
            const hit = tiles.filter(([x, y]) => ctx.unitAt && ctx.unitAt(x, y) && (x !== aim.x || y !== aim.y)).slice(0, 4); let prev = aim;
            hit.forEach(([x, y], i) => { const a = prev; prev = { x, y }; flight({ ...st, proj: 'bolt' }, a.x, a.y, x, y, fl / (sp() || 1) + i * 90); impactAt('burst', st.col, x, y, fl / (sp() || 1) + 120 + i * 90); });
            impactAt(st.impact, st.col, aim.x, aim.y, fl / (sp() || 1));
          } else if (A.area === 'all') { // battlefield: one expanding wave from the caster, impacts only where someone stands
            addT(0, 700, (g, p) => { const [px, py, R] = pt(from.x, from.y, 0); ringW(g, px, py, R * (.5 + 9 * p), 4 * (1 - p) + 1, st.col, .8 * (1 - p)); ringW(g, px, py, R * (.3 + 7 * p), 2, '#fff', .5 * (1 - p)); });
            tiles.forEach(([x, y]) => { if (ctx.unitAt && ctx.unitAt(x, y)) impactAt(st.impact === 'slash' ? 'hit' : st.impact, st.col, x, y, ctx.dist({ x, y }, from) * 35); });
          } else tiles.forEach(([x, y]) => { const dd = ctx.dist({ x, y }, aim); addT(fl / (sp() || 1) + dd * 45, 340, (g, p) => tileFlash(x, y, st.col, p)); if (ctx.unitAt && ctx.unitAt(x, y)) impactAt(st.impact === 'slash' ? 'hit' : st.impact, st.col, x, y, fl / (sp() || 1) + dd * 45); });
        } else impactAt(st.impact, st.col, aim.x, aim.y, fl / (sp() || 1));
      } else if (A.k === 'heal') { const col = '#8ff0a8'; let tiles = [[aim.x, aim.y]]; if (A.area && ctx.footprint) { try { tiles = ctx.footprint(u, A, aim) || tiles; } catch (e) { } } tiles.forEach(([x, y]) => { if (!ctx.unitAt || ctx.unitAt(x, y)) healMotes(x, y, fl / (sp() || 1)); }); }
      else if (A.k === 'buff') { let tiles = [[aim.x, aim.y]]; if (A.area && ctx.footprint) { try { tiles = ctx.footprint(u, A, aim) || tiles; } catch (e) { } } tiles.forEach(([x, y]) => { if (!ctx.unitAt || ctx.unitAt(x, y)) ringPulse([x, y], st.col === ELEMENT.physical ? '#8fc8ff' : st.col, true, fl / (sp() || 1)); }); }
    }
    if (Q && Q.add) { fl = Math.min(fl, T(A.k === 'dmg' ? 1000 : 700)); recipe(u, id, A, aim, Q, fl); } layered = false; // a long blessing plays on, but the turn does not wait for all of it // the spell's second layers, round the moment its own art lands
    FX.lag = fl; setTimeout(() => { FX.lag = 0; }, 0); // the hit effects, numbers and deaths from this same resolve land when the projectile does
    return fl;
  };
  // ---------- floating numbers ----------
  const qNext = new WeakMap(); // per-unit stagger so simultaneous numbers don't overlap
  function lighten(hex, k) { const n = parseInt(hex.slice(1), 16), r = n >> 16 & 255, gg = n >> 8 & 255, b = n & 255, f = c => Math.round(c + (255 - c) * k); return `rgb(${f(r)},${f(gg)},${f(b)})`; }
  const GLYPH = {
    poison: (g, x, y, s) => { g.fillStyle = '#8bd04a'; drop(g, x, y, s); },
    bleed: (g, x, y, s) => { g.fillStyle = '#e04646'; drop(g, x, y, s); },
    burn: (g, x, y, s) => flame(g, x, y + s * .2, s * .8, '#ff7a33', '#ffd24c'),
    regen: (g, x, y, s) => { g.fillStyle = '#8ff0a8'; g.fillRect(x - s * .25, y - s, s * .5, s * 2); g.fillRect(x - s, y - s * .25, s * 2, s * .5); },
    shield: (g, x, y, s) => { g.fillStyle = '#9fd0ff'; g.beginPath(); g.moveTo(x - s, y - s); g.lineTo(x + s, y - s); g.lineTo(x + s, y + s * .2); g.quadraticCurveTo(x + s, y + s * 1.1, x, y + s * 1.4); g.quadraticCurveTo(x - s, y + s * 1.1, x - s, y + s * .2); g.closePath(); g.fill(); }
  };
  // lines: [{t, col, k (size factor), glyph}]; first line is the main number
  function floatLines(u, lines, o) {
    o = o || {}; const x = u.x, y = u.y, t = now(), free = qNext.get(u) || 0, wait = Math.max(0, free - t);
    const delay = (FX.lag || 0) / (sp() || 1) + wait / (sp() || 1); qNext.set(u, Math.max(free, t) + T(o.gap || 260));
    const big = o.big || 1, jx = ((x * 7 + y * 13 + (lines[0].t.length * 5)) % 7 - 3) * 2, dur = o.dur || 1000;
    readAt = Math.max(readAt, now() + T(delay) + T(dur) * 0.75);
    addT(delay, dur, (g, p) => {
      const [px, py, R] = pt(x, y, 0), ease = 1 - Math.pow(1 - Math.min(1, p * 1.15), 3), rise = R * (figAt(x, y).head + .25 + (o.rise || 1.0) * .8 * ease);
      const pop = p < .14 ? (p / .14 < .6 ? .5 + (p / .14) / .6 * .85 : 1.35 - .35 * ((p / .14 - .6) / .4)) : 1; // overshoot pop-in
      g.globalAlpha = p < .72 ? 1 : 1 - (p - .72) / .28; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      let yy = py - rise;
      lines.forEach((L, i) => {
        const sz = Math.round(R * (L.k || .7) * big * pop); g.font = `800 ${sz}px system-ui`;
        const w = g.measureText(L.t).width, gl = L.glyph && GLYPH[L.glyph], gs = sz * .42, gw = gl ? gs * 2.2 : 0, cx = px + jx + gw / 2;
        g.lineWidth = Math.max(2, sz * .22); g.strokeStyle = 'rgba(0,0,0,.88)'; g.strokeText(L.t, cx, yy); g.fillStyle = L.col; g.fillText(L.t, cx, yy);
        if (gl) { g.save(); g.lineWidth = 1; gl(g, cx - w / 2 - gs * 1.3, yy, gs); g.restore(); }
        yy += sz * 1.0 + 2;
      });
      g.globalAlpha = 1;
    });
    return delay;
  }
  FX.elementOf = A => { try { return styleOf('', A || {}).el || 'physical'; } catch (e) { return 'physical'; } };
  FX.num = function (u, amount, o) {
    if (!ctx || !sp() || !u) return; o = o || {}; const n = Math.round(amount), ab = Math.round(o.absorbed || 0);
    if (o.blocked) { floatLines(u, [{ t: 'Blocked', col: '#cfd6dd', k: .5 }]); return; }
    const dmgCol = lighten(ELEMENT[o.el] || ELEMENT.physical, o.el && o.el !== 'physical' ? .3 : .0);
    if (o.shield) { if (!n) return; floatLines(u, [{ t: '+' + n + ' Shield', col: '#8fd0ff', k: .62, glyph: 'shield' }], { rise: .9 }); return; }
    if (o.heal || o.regen) { if (!n) return; floatLines(u, [{ t: '+' + n, col: o.regen ? '#b6f5c6' : '#8ff0a8', k: o.regen ? .55 : .72, glyph: o.regen ? 'regen' : null }], { rise: 1.1, big: o.regen ? 1 : 1 + Math.min(.35, n / 80) }); return; }
    if (!n && !ab) return;
    if (!n && ab) { floatLines(u, [{ t: ab + ' (shielded)', col: '#8fd0ff', k: .6 }]); return; } // fully absorbed
    const L = [];
    if (o.dot) L.push({ t: '' + n, col: lighten(ELEMENT[o.dot] || ELEMENT.physical, .25), k: .52, glyph: o.dot });
    else L.push({ t: n + (o.crit ? '!' : ''), col: o.crit ? '#ffd24c' : dmgCol, k: o.crit ? .98 : .74 });
    if (ab) L.push({ t: ab + ' (shielded)', col: '#8fd0ff', k: .42 });
    floatLines(u, L, { big: o.dot ? 1 : 1 + Math.min(.4, n / 60), rise: o.dot ? .8 : 1.1 });
    if (!o.dot && FX.level) {
      const d0 = (FX.lag || 0) / (sp() || 1);
      if (o.crit) { shake = { t0: now() + T(d0), dur: T(240), amp: 4 }; flash(d0, '#fff3c0', .35); kick(); if (sheetsOk()) sheetAt(FXS.pick('weapon', 'crit'), u.x, u.y, { at: T(d0) }); }
      else if (n >= 14) { shake = { t0: now() + T(d0), dur: T(140), amp: 2 }; kick(); }
    }
  };
  function flash(delay, col, a) { addT(delay, 200, (g, p) => { if (!ov) return; g.globalAlpha = a * (1 - p); g.fillStyle = col; g.fillRect(0, 0, ov.width, ov.height); g.globalAlpha = 1; }); }
  FX.flash = flash;
  FX.text = function (u, text, col) {
    if (!ctx || !sp() || !u || !text) return;
    floatLines(u, [{ t: text, col: col || '#e9e4d3', k: .46 }], { rise: .7, dur: 1100, gap: 200 });
  };
  FX.shield = function (u, n) { // dome flash + "+N Shield"
    if (!ctx || !sp() || !u) return; const d = (FX.lag || 0) / (sp() || 1); // it stays on the unit, which may be on its way elsewhere (Cover Me)
    addT(d, 650, (g, p) => { const [px, py, R] = figPtOf(u), a = Math.sin(Math.min(1, p) * 3.14) * .8; g.globalAlpha = a * .45; g.fillStyle = '#7fc4ff'; g.beginPath(); g.ellipse(px, py - R * .68, R * .6, R * .85, 0, 0, 7); g.fill(); g.globalAlpha = a; g.strokeStyle = '#d6efff'; g.lineWidth = 2.5; g.stroke(); g.globalAlpha = 1; });
    if (n > 0) FX.num(u, n, { shield: 1 });
  };
  // per-status motif drawn over the unit; falls back to the generic rising/sinking ring
  const FLARE = 1.15; // a status's own art as it takes hold, against its loop afterwards
  const MOTIF = {
    slow: ['#7fb8ff', 'chev', -1], haste: ['#ffe27a', 'chev', 1], stun: ['#ffe14d', 'stars'], mez: ['#ff8fd0', 'stars'], confused: ['#ffb86b', 'stars'],
    root: ['#6fae5a', 'vines'], pin: ['#6fae5a', 'vines'], burn: ['#ff7a33', 'flames'], poison: ['#8bd04a', 'drips'], bleed: ['#d94141', 'drips'],
    marked: ['#ff6b6b', 'reticle'], thorns: ['#7cc480', 'spikes'], steeled: ['#cfd6dd', 'spikes'], silence: ['#c58bff', 'x'], blind: ['#9a9a9a', 'x'], dontAct: ['#c58bff', 'x'],
    wither: ['#8a6ab0', 'drips'], empowered: ['#ffb347', 'chev', 1], regen: ['#8ff0a8', 'plus'], taunt: ['#ff9b5a', 'ring'], deathSave: ['#fff0a0', 'ring'], intercept: ['#8fc8ff', 'ring'], unmovable: ['#cfd6dd', 'ring'], farsight: ['#ffe27a', 'ring'], zoc: ['#ff9b5a', 'ring'], siege: ['#cfd6dd', 'ring'], charm: ['#ff8fd0', 'hearts']
  };
  FX.status = function (u, kind, name) {
    if (!ctx || !sp() || !u) return; const m = MOTIF[name], d = (FX.lag || 0) / (sp() || 1) + 60;
    const key = !m && sheetsOk() && window.FX_MAP && FX_MAP.status && FX_MAP.status[name], e = key && FXS.info(key);
    if (e) { // no drawn motif: one pass of its loop, larger, with the ring under it
      const h = FXS.play(key, () => { const q = (now() - h.t0) / 800; if (q >= 1) { FXS.stop(h); return null; } h.alpha = Math.sin(3.14 * Math.max(0, Math.min(1, q))); const [x, y, z] = statusSpot(u, key, e, placeOf(name)); return [x, y, z * FLARE]; }, { loop: true, delay: T(d), alpha: 0 });
      kick();
    }
    if (!m) { ringPulse([u.x, u.y], kind === 'debuff' ? '#c58bff' : '#ffd24c', kind !== 'debuff', d); return; }
    const [col, sh, dir] = m, x = u.x, y = u.y;
    if (sh === 'ring') { ringPulse([x, y], col, kind !== 'debuff', d); return; }
    addT(d, 700, (g, p) => {
      const [px, py, R] = figPtOf(u), a = Math.sin(Math.min(1, p) * 3.14); g.fillStyle = col; g.strokeStyle = col; g.globalAlpha = a;
      if (sh === 'chev') for (let i = 0; i < 3; i++) { const ph = (p + i / 3) % 1, yy = py - R * (dir > 0 ? .1 + 1.2 * ph : 1.3 - 1.2 * ph), w = R * .35; g.globalAlpha = a * Math.sin(ph * 3.14); g.lineWidth = 3; g.beginPath(); g.moveTo(px - w, yy + (dir > 0 ? w * .5 : -w * .5)); g.lineTo(px, yy); g.lineTo(px + w, yy + (dir > 0 ? w * .5 : -w * .5)); g.stroke(); }
      else if (sh === 'stars') for (let i = 0; i < 3; i++) { const an = p * 6 + i * 2.094; star4(g, px + Math.cos(an) * R * .55, py - R * 1.35 + Math.sin(an) * R * .2, R * .2); }
      else if (sh === 'vines') { g.lineWidth = 3; for (let i = 0; i < 3; i++) { const bx = px + (i - 1) * R * .4; g.beginPath(); g.moveTo(bx, py); g.quadraticCurveTo(bx + R * .25 * Math.sin(i * 2), py - R * .5 * Math.min(1, p * 2), bx - R * .1, py - R * .9 * Math.min(1, p * 2)); g.stroke(); leaf(g, bx - R * .1, py - R * .9 * Math.min(1, p * 2), R * .12, i); } }
      else if (sh === 'flames') for (let i = 0; i < 4; i++) { const ph = (p * 1.3 + i / 4) % 1; g.globalAlpha = a * (1 - ph); flame(g, px + (i - 1.5) * R * .3, py - R * (.2 + .9 * ph), R * .13, '#ff7a33', '#ffd24c'); }
      else if (sh === 'drips') for (let i = 0; i < 4; i++) { const ph = (p * 1.2 + i / 4) % 1; g.globalAlpha = a * (1 - ph * .6); drop(g, px + (i - 1.5) * R * .28, py - R * (1.2 - .9 * ph), R * .1); }
      else if (sh === 'reticle') { const r = R * (.9 - .25 * p); g.lineWidth = 2.5; g.beginPath(); g.ellipse(px, py - R * .55, r * .8, r, 0, 0, 7); g.stroke(); g.beginPath(); g.moveTo(px - r, py - R * .55); g.lineTo(px + r, py - R * .55); g.moveTo(px, py - R * .55 - r); g.lineTo(px, py - R * .55 + r); g.stroke(); }
      else if (sh === 'spikes') for (let i = 0; i < 8; i++) { const an = i * .785; shard(g, px + Math.cos(an) * R * .5 * (1 + p * .4), py - R * .5 + Math.sin(an) * R * .55, R * .16, R * .06, an); }
      else if (sh === 'x') { g.lineWidth = 4; const cx = px, cy = py - R * 1.3, s = R * .22 * (.6 + .4 * Math.min(1, p * 3)); g.beginPath(); g.moveTo(cx - s, cy - s); g.lineTo(cx + s, cy + s); g.moveTo(cx + s, cy - s); g.lineTo(cx - s, cy + s); g.stroke(); }
      else if (sh === 'plus') for (let i = 0; i < 3; i++) { const ph = (p + i / 3) % 1; g.globalAlpha = a * Math.sin(ph * 3.14); const cx = px + (i - 1) * R * .4, cy = py - R * (.2 + 1.1 * ph); g.fillRect(cx - R * .04, cy - R * .12, R * .08, R * .24); g.fillRect(cx - R * .12, cy - R * .04, R * .24, R * .08); }
      else if (sh === 'hearts') for (let i = 0; i < 3; i++) { const ph = (p + i / 3) % 1; g.globalAlpha = a * Math.sin(ph * 3.14); const cx = px + (i - 1) * R * .4, cy = py - R * (.4 + 1.0 * ph), s = R * .12; g.beginPath(); g.arc(cx - s * .5, cy, s * .6, 0, 7); g.arc(cx + s * .5, cy, s * .6, 0, 7); g.fill(); g.beginPath(); g.moveTo(cx - s * 1.05, cy + s * .2); g.lineTo(cx, cy + s * 1.2); g.lineTo(cx + s * 1.05, cy + s * .2); g.fill(); }
      g.globalAlpha = 1;
    });
  };
  // How a skill moves whoever it moves (travel.js). By name where it matters, else a spell blinks and anything else runs.
  const HOW = { savage_pounce: 'leap', heavens_descent: 'leap', tiger_pounce: 'leap', flying_kick: 'leap', falling_star: 'leap', skyward_leap: 'leap', hit_and_fade: 'leap', parting_shot: 'leap', or_parting_shot: 'leap', guard_order: 'leap', shadowstep: 'blink', bolt_rush: 'run', zealous_charge: 'run' };
  const howOf = id => { const A = AB0(id); return HOW[id] || (A && (A.tags || []).includes('spell') ? 'blink' : null); };
  // FX.travel(u, x0, y0, kind, id): u now stands on its new hex; show it getting there. Waits for the blow that throws it (shove). -> ms until it lands
  FX.travel = function (u, x0, y0, kind, id) {
    if (!ctx || !sp() || !window.TRIP) return 0; const ms = TRIP.start(u, x0, y0, kind || howOf(id) || 'run', kind === 'shove' ? FX.lag || 0 : 0, sp());
    if (ms) settleAt = Math.max(settleAt, now() + ms + 80); return ms;
  };
  FX.howOf = howOf;
  FX.blink = function (x0, y0, x1, y1, u, id) { // u, id: who moved, by which skill: a charge leaves its own trail (recipe), not a blink. teleport: vanish puff at the origin, arrival ring + streak at the destination
    if (!ctx || !sp()) return; { const Q = u && RX(id); if (Q && Q.rush) { leapt.set(u, { x: x0, y: y0, t: now(), ms: FX.travel(u, x0, y0, null, id) }); return; } } if (u && FX.travel(u, x0, y0, howOf(id) || (id ? 'run' : 'blink')) && id && howOf(id) !== 'blink') return; const d = (FX.lag || 0) / (sp() || 1);
    addT(d, 420, (g, p) => { const [px, py, R] = figPt(x0, y0); glow(g, px, py - R * .5, R * (1 - .5 * p), '#c28bff', .7 * (1 - p)); sparks(g, px, py - R * .4, R, '#e0c8ff', p, 10, 1); });
    addT(d + 120, 480, (g, p) => { const [px, py, R] = pt(x1, y1, 0); ringW(g, px, py, R * (.3 + .9 * p), 3, '#e0c8ff', 1 - p); glow(g, px, py - R * .5, R * (.5 + .5 * p), '#c28bff', .6 * (1 - p)); });
    addT(d, 360, (g, p) => { const a = pt(x0, y0, 0), b = pt(x1, y1, 0); g.strokeStyle = '#e0c8ff'; g.globalAlpha = (1 - p) * .6; g.lineWidth = 3; g.setLineDash([6, 8]); g.beginPath(); g.moveTo(a[0], a[1] - a[2] * .8); g.lineTo(b[0], b[1] - b[2] * .8); g.stroke(); g.globalAlpha = 1; });
  };
  FX.shove = function (x0, y0, x1, y1, u) { // forced move: u slides along the path (travel.js), with a dust streak and a puff where it lands
    if (!ctx || !sp()) return; if (u) FX.travel(u, x0, y0, 'shove'); const d = (FX.lag || 0) / (sp() || 1);
    addT(d, 360, (g, p) => { const a = pt(x0, y0, 0), b = pt(x1, y1, 0); g.strokeStyle = '#e9e4d3'; g.globalAlpha = (1 - p) * .7; g.lineWidth = 4 * (1 - p) + 1; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(a[0] + (b[0] - a[0]) * Math.min(1, p * 1.6), a[1] + (b[1] - a[1]) * Math.min(1, p * 1.6)); g.stroke(); g.globalAlpha = 1; sparks(g, b[0], b[1], b[2] * .8, '#cfc6ad', p, 7, 3); });
  };
  FX.slam = function (u, tiles, at) { // a giant's fists land: a hard shake, a shockwave, snow and ice thrown up across the marked ground
    if (!ctx || !sp() || !u) return; const d = at || 0;
    shake = { t0: now() + T(d), dur: T(460), amp: 9 };
    addT(d, 520, (g, p) => { const [px, py, R] = pt(u.x, u.y, 0); ringW(g, px, py, R * (1 + 6 * p), 6 * (1 - p) + 1, '#e8f6ff', 1 - p); });
    for (const [x, y] of tiles) {
      const far = Math.max(Math.abs(x - u.x), Math.abs(y - u.y)), seed = x * 7 + y * 13; // the burst runs outward
      addT(d + far * 45, 620, (g, p) => {
        const [px, py, R] = pt(x, y, 0), up = Math.sin(Math.PI * Math.min(1, p * 1.15));
        g.globalAlpha = (1 - p) * .8; g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(px, py, R * (.45 + .5 * p), R * (.22 + .22 * p), 0, 0, 7); g.fill();
        for (let i = 0; i < 6; i++) {
          const an = i * 1.05 + seed, r = R * (.2 + .7 * p), sx = px + Math.cos(an) * r, sy = py + Math.sin(an) * r * .5 - up * R * (.6 + ((seed + i) % 4) * .25), s = R * (.09 + (i % 3) * .04) * (1 - p * .6);
          g.globalAlpha = 1 - p * p; g.fillStyle = i % 2 ? '#bfe6ff' : '#ffffff'; g.beginPath(); g.moveTo(sx, sy - s * 1.8); g.lineTo(sx + s, sy); g.lineTo(sx, sy + s); g.lineTo(sx - s, sy); g.closePath(); g.fill();
        }
      });
    }
  };
  FX.spring = function (x, y, id, col) { // trap going off
    if (!ctx || !sp()) return; if (RX('sprung_' + id)) return FX.burst(x, y, 'sprung_' + id); const d = (FX.lag || 0) / (sp() || 1); col = col || '#ffb347';
    addT(d, 480, (g, p) => { const [px, py, R] = pt(x, y, 0); ringW(g, px, py, R * (.4 + 1.1 * p), 3, col, 1 - p); g.fillStyle = col; g.globalAlpha = 1 - p; for (let i = 0; i < 8; i++) { const an = i * .785; shard(g, px + Math.cos(an) * R * .7 * p, py + Math.sin(an) * R * .35 * p - R * .2 * p, R * .22 * (1 - p * .5), R * .06, an); } g.globalAlpha = 1; });
    if (FX.level) { shake = { t0: now() + T(d), dur: T(130), amp: 2 }; kick(); }
  };
  FX.summon = function (x, y, id) { // id: the summoning skill, for its own art
    if (!ctx || !sp()) return;
    if (RX(id)) { FX.burst(x, y, id); if (!RX(id).add) return; }
    if (sheetsOk() && FXS.pick('default', 'summon', id)) { const f = sheetAt(FXS.pick('default', 'summon', id), x, y); settleAt = Math.max(settleAt, now() + f + T(350)); return; }
    addT(0, 600, (g, p) => { const [px, py, R] = pt(x, y, 0); g.strokeStyle = '#c28bff'; g.lineWidth = 2.5; g.globalAlpha = 1 - p; for (const k of [0, 1]) { g.beginPath(); g.ellipse(px, py, R * (.4 + .6 * p + k * .25), R * (.4 + .6 * p + k * .25) * .5, 0, 0, 7); g.stroke(); } g.globalAlpha = 1; glow(g, px, py - R * .4, R, '#c28bff', .5 * (1 - p)); });
  };
  FX.death = function (u) {
    if (u && charges.has(u)) FX.chargeBreak(u);
    if (!ctx || !sp() || !u) return; const x = u.x, y = u.y, team = u.team === 'P' || u.baseTeam === 'P', gl = u.g || '', hold0 = (FX.lag || 0) / (sp() || 1) + 40;
    const hold = hold0, tot = hold + 520;
    addT(0, tot, (g, p) => {
      const ms = p * tot; if (ms < hold) { p = 0; } else p = (ms - hold) / 520;
      const [px, py, R] = pt(x, y, 0), r = R * .5, by = py - r * 1.1 - R * .6 * p;
      g.globalAlpha = (1 - p) * .9; g.fillStyle = team ? '#1f5f7c' : '#7a2f25'; g.strokeStyle = team ? '#4ea5cc' : '#cc6150'; g.lineWidth = 2; g.beginPath(); g.arc(px, by, r * (1 - .3 * p), 0, 7); g.fill(); g.stroke();
      g.fillStyle = '#fff'; g.font = `700 ${Math.round(R * .4)}px Palatino,Georgia,serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(gl, px, by);
      g.globalAlpha = 1; sparks(g, px, by, R, '#e9e4d3', p, 8, 2);
    });
    shake = { t0: now() + T(hold), dur: T(160), amp: 2.5 }; kick();
  };
  window.FX = FX;
})();
