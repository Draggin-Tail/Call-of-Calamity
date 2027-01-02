/* Living boards (design/living_boards.md): what the light and the air of a battle look like. Pictures only, no rule reads them.
   - The time of day, picked anew for each fight (mostly daylight). Ground with its own light (`mood`, `shell`, an arena) and places
     under a roof keep what they have. A fight that follows a scene on the same ground keeps that scene's hour.
   - What drifts in the air, by the map's theme: snow, ash, embers, leaves, pollen, fireflies, dust, and cloud shadows by day.
     Drawn on a small canvas of its own the size of the screen, so the board is never redrawn for it. Off with the effects setting
     and on devices that ask for reduced motion.
   - The weather, rolled with the hour: rain, storms with lightning, fog, gales, overcast skies, blizzards, sandstorms and ashfalls,
     each only where it belongs (WEATHER). It darkens or pales the picture and replaces what drifts on a clear day.
   Never Math.random here: it is the battle's own random. Battle.start({ time: 'Dusk', weather: 'storm' }) sets them. */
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

  // ---- the weather ----
  // wash: the color it lays over the hour's; air: what drifts instead of the clear day's; rain: streaks on a phone screen, wind: their slant;
  // bank: [color, strength, px a second] of the soft banks that roll by; gust: how much faster the air moves; flash: lightning
  const SKY = {
    clear: {},
    overcast: { wash: [70, 84, 100, .16] },
    rain: { wash: [44, 62, 88, .22], air: [], rain: 170, wind: .12 },
    storm: { wash: [24, 34, 62, .34], air: [], rain: 300, wind: .34, flash: 1 },
    fog: { wash: [176, 190, 198, .17], air: [], bank: ['206,216,222', .46, 9] },
    gale: { air: [['leaf', 34], ['dust', 14]], gust: 6 },
    blizzard: { wash: [196, 212, 230, .15], air: [['snow', 170]], gust: 5, bank: ['232,241,250', .2, 120] },
    snowfall: { wash: [196, 212, 230, .10], air: [['snow', 90]] }, // plain, quiet snow (told in scenes only)
    sandstorm: { wash: [176, 128, 66, .24], air: [['sand', 150]], gust: 5, bank: ['204,160,98', .42, 150] },
    dustfall: { wash: [150, 78, 44, .16], air: [['reddust', 90]], bank: ['178,96,58', .16, 12] }, // red dust coming down as softly as snow (told in scenes only)
    ashfall: { wash: [66, 58, 56, .22], air: [['ash', 130], ['ember', 8]], gust: 2, bank: ['120,110,106', .2, 26] }
  };
  // chances in 100 by theme; what is left over is a clear sky
  const GREEN = { overcast: 9, rain: 16, storm: 9, fog: 6, gale: 6 }, WET = { overcast: 8, rain: 18, storm: 9, fog: 15 }, HIGH = { overcast: 9, rain: 13, storm: 11, fog: 8, gale: 9 }, DRY = { sandstorm: 24, overcast: 6 }, BURNT = { ashfall: 28 };
  const WEATHER = {
    plains: GREEN, meadow: GREEN, wheat: GREEN, forest: GREEN, deepwood: { overcast: 8, rain: 17, storm: 8, fog: 13 }, marsh: WET, fen: WET, swamp: WET, highland: HIGH, stone: HIGH, ruins: HIGH,
    city: { overcast: 10, rain: 18, storm: 9, fog: 9 }, camp: GREEN, snow: { blizzard: 24, fog: 7, overcast: 10 }, redrock: DRY, salt: DRY, quarry: DRY, glass: DRY, ash: BURNT, obsidian: BURNT, volcanic: BURNT
  };
  const rollSky = th => { let n = rnd() * 100; const W = WEATHER[th] || {}; for (const k in W) { n -= W[k]; if (n < 0) return k; } return 'clear'; };
  // one see-through color laid over another, as a single color (MOOD holds only one)
  const over = (base, top) => { if (!top) return base; const b = base ? base.match(/[\d.]+/g).map(Number) : [0, 0, 0, 0], a = top[3] + b[3] * (1 - top[3]); return `rgba(${[0, 1, 2].map(i => Math.round((top[i] * top[3] + b[i] * b[3] * (1 - top[3])) / a)).join(',')},${a.toFixed(3)})`; };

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
    reddust: { vy: 17, vx: 5, sway: 10, r: [1.2, 2.3], col: ['#c9744a', '#9a4a2c'], a: .75 },
    ember: { vy: -30, vx: 6, sway: 9, r: [1, 1.9], col: ['#ffb04a', '#ff7a33'], a: .95, glow: 3.4, blink: 1 },
    pollen: { vy: -3, vx: 7, sway: 12, r: [.8, 1.5], col: ['#fff3c0'], a: .55, glow: 2 },
    firefly: { vy: -2, vx: 2, sway: 26, r: [1.3, 1.9], col: ['#d8ff7a'], a: 1, glow: 5, blink: 1 },
    dust: { vy: 2, vx: 20, sway: 7, r: [.8, 1.6], col: ['#e6d6b4'], a: .45 },
    sand: { vy: 9, vx: 70, sway: 5, r: [.6, 1.1], col: ['#7d562a', '#f4dcaa'], a: .6, long: 13 },
    mote: { vy: -3, vx: 3, sway: 9, r: [.8, 1.5], col: ['#d9d2bd'], a: .38 },
    leaf: { vy: 23, vx: 17, sway: 20, r: [5, 7.5], col: LEAVES, a: .9 }
  };

  const NONE = { time: null, weather: null, air: [], clouds: false, sky: SKY.clear };
  let drops = [], rings = [], banks = [], bolt = 0, now = NONE, cv = null, bits = [], shade = [], last = 0, going = false, from = null, was = null;
  const calm = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const roofed = (bf, key) => !!(bf.shell || bf.rails) || /^(dgm|rm)_/.test(key) || UNDER.has(bf.theme);

  const reset = () => { bits = []; shade = []; drops = []; rings = []; banks = []; bolt = 0; };
  const go = () => { if (!going) { going = true; tick(performance.now()); } };
  const laid = (weather, time) => { const w = SKY[weather].wash; if (w) MOOD = over(MOOD, [w[0], w[1], w[2], DARK[time] ? w[3] * .5 : w[3]]); }; // the weather's color over the light there is: half as strong after dark, or the board is lost
  const AMB = {
    HOURS, AIR, KIND, SKY, WEATHER, flash() { bolt = -1; }, state: () => ({ time: now.time, weather: now.weather, rain: drops.length, air: now.air.map(a => a[0]), clouds: now.clouds, shown: !!cv, bits: bits.length }),
    // A scene has been set on this ground at this hour. Most are still; one that asks for weather (C.SCENE_SKY, data/scenes.js) gets it, and so does
    // the fight that follows on the same ground. Ground with no light for the hour (no `sky`, no `mood`) then takes the hour's too: no storm at bright noon that says Night.
    scene(map, time, weather) {
      const bf = LOFM || {}, W = SKY[weather] && !ARENA && !roofed(bf, map) ? weather : null; from = { map, time, weather: W }; now = NONE; reset();
      if (!W) return;
      if (!bf.sky && !bf.mood && HOURS[time]) { applySky(Object.assign({}, bf, { sky: true }), time); MOOD = HOURS[time][1]; }
      laid(W, time); now = { time, weather: W, sky: SKY[W], air: SKY[W].air || [], clouds: false, scene: true }; go();
    },
    // a battle starts on the map just set (setMap); o: Battle.start's own settings
    battle(o) {
      const bf = LOFM || {}, key = MAPKEY, own = !!(ARENA || MOOD || bf.mood), after = from && from.map === key ? from : null; from = null;
      const under = roofed(bf, key);
      let time = null, weather = null;
      const told = after && after.weather; // the scene's own weather goes on into the fight, also where the ground has its own light
      if (!own && !under) {
        // the guided first fight is always in clear light
        time = o && HOURS[o.time] ? o.time : o && o.coach ? 'Midday' : after ? ((bf.sky || told) && HOURS[after.time] ? after.time : 'Midday') : roll();
        applySky(Object.assign({}, bf, { sky: true }), time); MOOD = HOURS[time][1];
        weather = o && SKY[o.weather] ? o.weather : told ? told : o && o.coach || after ? 'clear' : rollSky(bf.theme);
        laid(weather, time);
      } else if (told && !under && !ARENA) { weather = told; time = after.time; laid(told, 'Night'); }
      const dark = !!DARK[time], set = AIR[bf.theme];
      // a map can name its own weather and hour (`weather`, `hour`): a boss's storm
      if (bf.weather && SKY[bf.weather] && own && !under && !ARENA && !told) { weather = bf.weather; time = bf.hour || null; laid(weather, 'Night'); }
      const sky = SKY[weather] || SKY.clear;
      now = { time, weather, sky, air: sky.air ? sky.air : ARENA ? [] : under ? [['mote', 16]] : set ? set[dark ? 1 : 0] : [], clouds: weather === 'clear' && !dark && time !== 'Dawn' && CLOUDS.has(bf.theme) };
      reset(); go();
    },
    stop() { now = NONE; }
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
  function bank(col) { // a long soft bank of fog, snow or sand
    const id = 'bank' + col; if (pics[id]) return pics[id];
    const c = document.createElement('canvas'); c.width = 256; c.height = 96; const g = c.getContext('2d');
    for (const [x, y, rx, ry] of [[128, 50, 126, 40], [80, 42, 74, 34], [180, 56, 72, 32], [120, 60, 90, 28]]) { g.save(); g.translate(x, y); g.scale(rx, ry); const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, `rgba(${col},.5)`); gr.addColorStop(.55, `rgba(${col},.24)`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.fillRect(-1, -1, 2, 2); g.restore(); }
    return pics[id] = c;
  }
  const clear = () => { if (cv) { cv.remove(); cv = null; } bits = []; shade = []; drops = []; rings = []; banks = []; was = null; };
  function tick(t) {
    const board = document.getElementById('cv'), host = document.getElementById('bwo'), S = now.sky, some = now.air.length || now.clouds || S.rain || S.bank;
    if (!some) { clear(); going = false; return; }
    const on = host && board && board.offsetParent && (!SCENE || now.scene || SCENE.live) && !document.hidden && !calm() && !(window.FX && FX.level === 0);
    if (!on) { clear(); setTimeout(() => tick(performance.now()), 400); return; } // the board is out of sight, a scene plays, or effects are off: look again shortly
    requestAnimationFrame(tick);
    if (t - last < 32) return; // 30 a second is plenty for what drifts
    const dt = Math.min(.08, Math.max(0, (t - last) / 1000)); last = t;
    if (!cv) { cv = document.createElement('canvas'); cv.id = 'ambience'; cv.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:1'; host.appendChild(cv); }
    const w = host.clientWidth, h = host.clientHeight, d = Math.min(2, window.devicePixelRatio || 1), W = Math.round(w * d), H = Math.round(h * d); if (!w || !h) return;
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; bits = []; shade = []; drops = []; rings = []; banks = []; }
    // the air belongs to the place, so it goes along when the board is dragged
    const sc = document.getElementById('bw'), sx = sc.scrollLeft, sy = sc.scrollTop, mx = was ? was[0] - sx : 0, my = was ? was[1] - sy : 0; was = [sx, sy];
    const k = Math.min(2, Math.max(.7, Math.sqrt(w * h / 300000)));
    if (!bits.length) for (const [kind, n] of now.air) for (let i = 0, K = KIND[kind]; i < Math.round(n * k); i++) bits.push({ K, im: pic(kind, K.col[Math.floor(rnd() * K.col.length)]), leaf: kind === 'leaf', x: rnd() * w, y: rnd() * h, r: K.r[0] + rnd() * (K.r[1] - K.r[0]), p: rnd() * TAU, q: .7 + rnd() * .6 });
    if (now.clouds && !shade.length) for (let i = 0; i < 2; i++) shade.push({ x: w * (i * .9 + rnd() * .4), y: h * (.2 + .45 * i + rnd() * .15), s: 300 + rnd() * 160, v: 9 + rnd() * 5 });
    const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
    for (const c of shade) { c.x += c.v * dt + mx; c.y += my; const s = c.s; if (c.x > w + s) { c.x = -s; c.y = h * (.15 + rnd() * .7); } else if (c.x < -s * 1.2) c.x = w + s * .9; g.globalAlpha = .24; g.drawImage(cloud(), c.x - s / 2, c.y - s / 4, s, s / 2); }
    const gust = (S.gust || 1) * (S.gust > 3 ? .8 + .35 * Math.sin(t / 2300) : 1);
    if (S.bank) {
      const [col, a, v] = S.bank; if (!banks.length) for (let i = 0; i < 10; i++) banks.push({ x: rnd() * w * 1.6 - w * .3, y: h * (i + rnd() * .6) / 10, s: w * (1 + rnd() * .7), q: .6 + rnd() * .8 });
      for (const c of banks) { const H2 = c.s * .42; c.x += v * c.q * dt + mx; c.y += my; if (c.x > w) c.x = -c.s; else if (c.x < -c.s * 1.05) c.x = w - 1; if (c.y > h) c.y = -H2; else if (c.y < -H2) c.y = h; g.globalAlpha = a * (.8 + .2 * Math.sin(t / 2600 + c.q * 9)); g.drawImage(bank(col), c.x, c.y, c.s, H2); }
    }
    if (S.rain) {
      if (!drops.length) for (let i = 0; i < Math.round(S.rain * k); i++) drops.push({ x: rnd() * w * 1.4 - w * .4, y: rnd() * h, q: .7 + rnd() * .6 });
      g.globalAlpha = 1; g.lineCap = 'round';
      for (const far of [1, 0]) { // the far drops thin and faint, the near ones longer
        g.strokeStyle = far ? 'rgba(190,212,236,.3)' : 'rgba(214,230,248,.5)'; g.lineWidth = far ? .8 : 1.2; g.beginPath();
        for (const b of drops) { if ((b.q < 1) !== !!far) continue; const v = 760 * b.q, L = 17 * b.q; b.y += v * dt + my; b.x += v * S.wind * dt + mx; if (b.y > h + 20) { b.y = -20 - rnd() * 40; b.x = rnd() * w * 1.4 - w * .4; } else if (b.y < -70) b.y = h; if (b.x > w + 20) b.x -= w * 1.4; else if (b.x < -w * .5) b.x += w * 1.4; g.moveTo(b.x, b.y); g.lineTo(b.x - L * S.wind, b.y - L); }
        g.stroke();
      }
      // drops break on the tiles themselves, never on the dark round the board
      const H0 = typeof HITS !== 'undefined' ? HITS : []; for (let n = S.rain * k * dt * .4; H0.length && !board.style.transform && (n >= 1 || rnd() < n); n--) { const q = H0[Math.floor(rnd() * H0.length)], a = rnd() * TAU, e = rnd() * .6 * (ZEFF || 1) * 14; rings.push({ x: board.offsetLeft + q.cx + Math.cos(a) * e, y: board.offsetTop + q.cy + Math.sin(a) * e * .5, t }); }
      rings = rings.filter(c => t - c.t < 360); g.strokeStyle = '#dcebfa'; g.lineWidth = 1;
      for (const c of rings) { const x = c.x - sx, y = c.y - sy, q = (t - c.t) / 360; if (x < 0 || y < 0 || x > w || y > h) continue; g.globalAlpha = .6 * (1 - q); g.beginPath(); g.ellipse(x, y, 1 + 5 * q, .5 + 2.5 * q, 0, 0, TAU); g.stroke(); }
    }
    if (S.flash) { // sheet lightning: one soft swell of light and a fainter one behind it, far apart; no bolt, which would look like somebody's spell
      if (!bolt) bolt = t + 2500 + rnd() * 3000; else if (bolt < 0) bolt = t; const q = (t - bolt) / 900;
      if (q > 1) bolt = t + 8000 + rnd() * 9000; else if (q >= 0) { const a = q < .1 ? q / .1 : q < .45 ? 1 - (q - .1) / .35 : q < .55 ? (q - .45) * 4 : .4 * (1 - q) / .45; g.globalAlpha = .3 * a; g.fillStyle = '#dfe9ff'; g.fillRect(0, 0, w, h); }
    }
    const sec = t / 1000, M = 20, wrap = (v, n) => ((v + M) % (n + 2 * M) + n + 2 * M) % (n + 2 * M) - M;
    for (const b of bits) {
      const K = b.K; b.y = wrap(b.y + K.vy * b.q * dt + my, h); b.x = wrap(b.x + K.vx * gust * b.q * dt + mx, w);
      const s = Math.sin(sec * .9 * b.q + b.p), x = b.x + s * K.sway, y = b.y + (K.blink && K.vy > -10 ? Math.cos(sec * .7 * b.q + b.p * 2) * K.sway * .6 : 0);
      g.globalAlpha = K.a * (K.blink ? Math.max(0, .5 + .6 * Math.sin(sec * 1.7 * b.q + b.p * 3)) : 1); if (g.globalAlpha < .02) continue;
      const r = b.r * (K.glow || 1);
      if (b.leaf) { g.save(); g.translate(x, y); g.rotate(s * 1.1 + b.p); g.scale(1, .35 + .65 * Math.abs(Math.cos(sec * 1.6 * b.q + b.p))); g.drawImage(b.im, -r, -r, 2 * r, 2 * r); g.restore(); }
      else g.drawImage(b.im, x - r * (K.long || 1), y - r, 2 * r * (K.long || 1), 2 * r);
    }
    g.globalAlpha = 1;
  }
})();
