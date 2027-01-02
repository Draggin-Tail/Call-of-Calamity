/* Living boards (design/living_boards.md): what the light and the air of a battle look like. Pictures only, no rule reads them.
   - The time of day, picked anew for each fight (mostly daylight). Ground with its own light (`mood`, `shell`, an arena) and places
     under a roof keep what they have. A fight that follows a scene on the same ground keeps that scene's hour.
   - What drifts in the air, by the map's theme: snow, ash, embers, leaves, pollen, fireflies, dust, and cloud shadows by day.
     Drawn on a small canvas of its own the size of the screen, so the board is never redrawn for it. Off with the effects setting
     and on devices that ask for reduced motion.
   Never Math.random here: it is the battle's own random. Battle.start({ time: 'Dusk' }) sets the hour. */
(function () {
  const TAU = Math.PI * 2;
  let seed = (Date.now() ^ 0x5bd1e995) >>> 0;
  const rnd = () => { seed = (seed + 0x6D2B79F5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  // ---- the hour ----
  // [chance in 100, the color over the picture]. Lighter than a scene's (SKYLIT): highlights, team colors and HP bars must stay clear.
  const HOURS = {
    Dawn: [7, 'rgba(150,80,120,.13)'], Morning: [20, 'rgba(255,214,150,.07)'], Midday: [32, null], Afternoon: [18, 'rgba(255,170,70,.10)'],
    Evening: [8, 'rgba(150,66,40,.17)'], Dusk: [8, 'rgba(70,34,92,.24)'], Night: [7, 'rgba(8,16,62,.28)']
  };
  const DARK = { Evening: 1, Dusk: 1, Night: 1 };
  const roll = () => { let n = rnd() * 100; for (const k in HOURS) { n -= HOURS[k][0]; if (n < 0) return k; } return 'Midday'; };

  // ---- the air ----
  const UNDER = new Set(['cave', 'crypt', 'chapel', 'counting', 'wardhall', 'parlor', 'greenroom', 'library', 'hall', 'undercroft', 'circle']);
  // theme: [by day, after dark]; each a list of [kind, how many on a phone screen]
  const SNOW = [['snow', 60]], ASH = [['ash', 34]], FLIES = [['firefly', 16]], DUST = [['dust', 22]], LEAF = [['leaf', 9]], POLLEN = [['pollen', 20]];
  const AIR = {
    snow: [SNOW, SNOW], ash: [ASH, ASH.concat([['ember', 10]])], obsidian: [ASH, ASH], volcanic: [[['ember', 26]], [['ember', 34]]],
    redrock: [DUST, DUST], salt: [DUST, DUST], quarry: [DUST, DUST], glass: [DUST, DUST],
    forest: [LEAF.concat(POLLEN), FLIES.concat([['leaf', 5]])], deepwood: [LEAF.concat(POLLEN), FLIES.concat([['leaf', 5]])],
    marsh: [POLLEN, FLIES], fen: [POLLEN, FLIES], swamp: [POLLEN, FLIES], meadow: [POLLEN, FLIES], plains: [POLLEN, FLIES], wheat: [POLLEN, FLIES],
    highland: [LEAF, [['leaf', 5]]], stone: [LEAF, [['leaf', 5]]], ruins: [LEAF, [['leaf', 5]]]
  };
  const CLOUDS = new Set(['plains', 'meadow', 'wheat', 'highland', 'forest', 'stone', 'salt', 'snow', 'marsh', 'fen']);
  const LEAVES = ['#c98a2e', '#a8642a', '#8f9a3a', '#b5502c'];
  // fall and wind in px a second, sway in px, size in px, color, strength
  const KIND = {
    snow: { vy: 34, vx: 7, sway: 10, r: [1.7, 3.3], col: ['#f6fbff'], a: .95, rim: 'rgba(70,100,140,.55)' },
    ash: { vy: 15, vx: 9, sway: 9, r: [1.3, 2.5], col: ['#cfc8c0', '#8f8983'], a: .6 },
    ember: { vy: -30, vx: 6, sway: 9, r: [1, 1.9], col: ['#ffb04a', '#ff7a33'], a: .95, glow: 3.4, blink: 1 },
    pollen: { vy: -3, vx: 7, sway: 12, r: [.8, 1.5], col: ['#fff3c0'], a: .55, glow: 2 },
    firefly: { vy: -2, vx: 2, sway: 26, r: [1.3, 1.9], col: ['#d8ff7a'], a: 1, glow: 5, blink: 1 },
    dust: { vy: 2, vx: 20, sway: 7, r: [.8, 1.6], col: ['#e6d6b4'], a: .45 },
    mote: { vy: -3, vx: 3, sway: 9, r: [.8, 1.5], col: ['#d9d2bd'], a: .38 },
    leaf: { vy: 23, vx: 17, sway: 20, r: [5, 7.5], col: LEAVES, a: .9 }
  };

  let now = { time: null, air: [], clouds: false }, cv = null, bits = [], shade = [], last = 0, going = false, from = null, was = null;
  const calm = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const roofed = (bf, key) => !!(bf.shell || bf.rails) || /^(dgm|rm)_/.test(key) || UNDER.has(bf.theme);

  const AMB = {
    HOURS, AIR, KIND, state: () => ({ time: now.time, air: now.air.map(a => a[0]), clouds: now.clouds, shown: !!cv, bits: bits.length }),
    // a scene has been set on this ground at this hour
    scene(map, time) { from = { map, time }; },
    // a battle starts on the map just set (setMap); o: Battle.start's own settings
    battle(o) {
      const bf = LOFM || {}, key = MAPKEY, own = !!(ARENA || MOOD || bf.mood), after = from && from.map === key ? from : null; from = null;
      const under = roofed(bf, key);
      let time = null;
      if (!own && !under) {
        // the guided first fight is always in clear light
        time = o && HOURS[o.time] ? o.time : o && o.coach ? 'Midday' : after ? (bf.sky && HOURS[after.time] ? after.time : 'Midday') : roll();
        applySky(Object.assign({}, bf, { sky: true }), time); MOOD = HOURS[time][1];
      }
      const dark = !!DARK[time], set = AIR[bf.theme];
      now = { time, air: ARENA ? [] : under ? [['mote', 16]] : set ? set[dark ? 1 : 0] : [], clouds: !own && !under && !dark && time !== 'Dawn' && CLOUDS.has(bf.theme) };
      bits = []; shade = []; if (!going) { going = true; tick(performance.now()); }
    },
    stop() { now = { time: null, air: [], clouds: false }; }
  };
  window.AMBIENCE = AMB;

  // ---- drawing: each kind of bit is painted once into a small picture, then copied ----
  const pics = {};
  function pic(kind, col) {
    const id = kind + col; if (pics[id]) return pics[id];
    const c = document.createElement('canvas'), S = 32; c.width = c.height = S; const g = c.getContext('2d'), K = KIND[kind]; g.fillStyle = col;
    if (kind === 'leaf') { g.translate(16, 16); g.beginPath(); g.moveTo(-15, 0); g.quadraticCurveTo(0, -11, 15, 0); g.quadraticCurveTo(0, 11, -15, 0); g.fill(); g.strokeStyle = 'rgba(40,24,8,.55)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-14, 0); g.lineTo(13, 0); g.stroke(); }
    else if (K.glow) { const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16), q = 1 / K.glow; gr.addColorStop(0, '#fff'); gr.addColorStop(q * .7, col); gr.addColorStop(Math.min(.9, q * 1.3), col + '66'); gr.addColorStop(1, col + '00'); g.fillStyle = gr; g.fillRect(0, 0, S, S); }
    else if (K.rim) { g.fillStyle = K.rim; g.beginPath(); g.arc(16, 17.5, 14, 0, TAU); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(16, 15, 11.5, 0, TAU); g.fill(); } // a shaded edge, or it is lost on white ground
    else { const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, col); gr.addColorStop(.6, col); gr.addColorStop(1, col + '00'); g.fillStyle = gr; g.fillRect(0, 0, S, S); }
    return pics[id] = c;
  }
  function cloud() {
    if (pics.cloud) return pics.cloud;
    const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d');
    g.scale(1, .5); const gr = g.createRadialGradient(64, 64, 6, 64, 64, 62); gr.addColorStop(0, 'rgba(6,14,26,1)'); gr.addColorStop(.5, 'rgba(6,14,26,.7)'); gr.addColorStop(1, 'rgba(6,14,26,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    return pics.cloud = c;
  }
  const clear = () => { if (cv) { cv.remove(); cv = null; } bits = []; shade = []; was = null; };
  function tick(t) {
    const board = document.getElementById('cv'), host = document.getElementById('bwo'), some = now.air.length || now.clouds;
    if (!some) { clear(); going = false; return; }
    const on = host && board && board.offsetParent && !SCENE && !document.hidden && !calm() && !(window.FX && FX.level === 0);
    if (!on) { clear(); setTimeout(() => tick(performance.now()), 400); return; } // the board is out of sight, a scene plays, or effects are off: look again shortly
    requestAnimationFrame(tick);
    if (t - last < 32) return; // 30 a second is plenty for what drifts
    const dt = Math.min(.08, Math.max(0, (t - last) / 1000)); last = t;
    if (!cv) { cv = document.createElement('canvas'); cv.id = 'ambience'; cv.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:1'; host.appendChild(cv); }
    const w = host.clientWidth, h = host.clientHeight, d = Math.min(2, window.devicePixelRatio || 1), W = Math.round(w * d), H = Math.round(h * d); if (!w || !h) return;
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; bits = []; shade = []; }
    // the air belongs to the place, so it goes along when the board is dragged
    const sc = document.getElementById('bw'), sx = sc.scrollLeft, sy = sc.scrollTop, mx = was ? was[0] - sx : 0, my = was ? was[1] - sy : 0; was = [sx, sy];
    const k = Math.min(2, Math.max(.7, Math.sqrt(w * h / 300000)));
    if (!bits.length) for (const [kind, n] of now.air) for (let i = 0, K = KIND[kind]; i < Math.round(n * k); i++) bits.push({ K, im: pic(kind, K.col[Math.floor(rnd() * K.col.length)]), leaf: kind === 'leaf', x: rnd() * w, y: rnd() * h, r: K.r[0] + rnd() * (K.r[1] - K.r[0]), p: rnd() * TAU, q: .7 + rnd() * .6 });
    if (now.clouds && !shade.length) for (let i = 0; i < 2; i++) shade.push({ x: w * (i * .9 + rnd() * .4), y: h * (.2 + .45 * i + rnd() * .15), s: 300 + rnd() * 160, v: 9 + rnd() * 5 });
    const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
    for (const c of shade) { c.x += c.v * dt + mx; c.y += my; const s = c.s; if (c.x > w + s) { c.x = -s; c.y = h * (.15 + rnd() * .7); } else if (c.x < -s * 1.2) c.x = w + s * .9; g.globalAlpha = .24; g.drawImage(cloud(), c.x - s / 2, c.y - s / 4, s, s / 2); }
    const sec = t / 1000, M = 20, wrap = (v, n) => ((v + M) % (n + 2 * M) + n + 2 * M) % (n + 2 * M) - M;
    for (const b of bits) {
      const K = b.K; b.y = wrap(b.y + K.vy * b.q * dt + my, h); b.x = wrap(b.x + K.vx * b.q * dt + mx, w);
      const s = Math.sin(sec * .9 * b.q + b.p), x = b.x + s * K.sway, y = b.y + (K.blink && K.vy > -10 ? Math.cos(sec * .7 * b.q + b.p * 2) * K.sway * .6 : 0);
      g.globalAlpha = K.a * (K.blink ? Math.max(0, .5 + .6 * Math.sin(sec * 1.7 * b.q + b.p * 3)) : 1); if (g.globalAlpha < .02) continue;
      const r = b.r * (K.glow || 1);
      if (b.leaf) { g.save(); g.translate(x, y); g.rotate(s * 1.1 + b.p); g.scale(1, .35 + .65 * Math.abs(Math.cos(sec * 1.6 * b.q + b.p))); g.drawImage(b.im, -r, -r, 2 * r, 2 * r); g.restore(); }
      else g.drawImage(b.im, x - r, y - r, 2 * r, 2 * r);
    }
    g.globalAlpha = 1;
  }
})();
