// Battle VFX (Project doc design/battle_vfx.md). Phase A: the sprite-sheet art loads, every spell picks art and casts without errors,
// the hit time is handed to the numbers (FX.lag), the battle can wait for it (FX.settle), and FX off plays nothing.
// Phase B: the casting sequence (wind-up, dim, banner with the incantation on charged spells, then the spell), tap to skip, the banner
// setting, the charge circle held across turns, released when the cast resolves and shattered when it is interrupted.
// Phase C: every weapon family has a slash, every weapon skill and shot plays sprite art, volleys rain arrows, explosive shots
// explode, crits add their burst, and status loops show over units.
// Phase D: every charged spell has three incantations (fx_incant.js), the banner shows one, and a spell never repeats its last.
// Browser test: node serve.js &, then NODE_PATH=$(npm root -g) node tvfx.js. SHOTS=dir saves screenshots of a few casts.
const { chromium } = require('playwright');
(async () => {
  const AB_N = id => ({ fire: 'Firebolt' })[id];
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 420, height: 860 } }), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  // the same random numbers every run: a few rolls (5 on this scale) make Frost and Fire deal no damage, which is not what this test is about
  await p.addInitScript(seed => { let s = seed * 7919; Math.random = () => { s = s * 48271 % 2147483647; return s / 2147483647; }; }, +process.env.SEED || 1);
  await p.goto(process.env.GAME_URL || 'http://localhost:8766/index.html'); await p.waitForTimeout(2500);
  const o = [], ok = (n, c) => o.push((c ? 'PASS ' : 'FAIL ') + n);

  // the art: every sheet in the index loads
  const art = await p.evaluate(async () => {
    const keys = Object.keys(window.FX_INDEX || {});
    const bad = [];
    await Promise.all(keys.map(k => new Promise(r => { const i = new Image(); i.onload = () => r(); i.onerror = () => { bad.push(k); r(); }; i.src = FX_INDEX[k].src; })));
    return { n: keys.length, bad, fxs: !!window.FXS };
  });
  ok(`the effects player and index load (${art.n} effects)`, art.fxs && art.n >= 60);
  ok('every sheet in the index loads' + (art.bad.length ? ': ' + art.bad.join(', ') : ''), !art.bad.length);

  const r = await p.evaluate(async () => {
    const out = {};
    const roles = ['circle', 'cast', 'hit', 'area', 'ring', 'line', 'heal', 'buff', 'shield', 'debuff', 'drain', 'spark', 'self', 'summon', 'broken'];
    const els = ['fire', 'frost', 'lightning', 'holy', 'shadow', 'poison', 'nature', 'arcane', 'mind', 'spirit', 'song'];
    out.missing = []; for (const e of els) for (const k of roles) if (!FXS.pick(e, k)) out.missing.push(e + '/' + k);
    start(); over = true; // a board to draw on; no turns run
    for (const row of HT) row.fill(0); ROCKS.length = 0; units.length = 0;
    const u = mk('wizard', 'P', 2, 6), t = mk('squire', 'E', 5, 2), t2 = mk('squire', 'E', 6, 2), a = mk('cleric', 'P', 3, 6);
    units.push(u, t, t2, a); units.forEach(x => x.hp = x.max = 999); active = u; render();
    FX.setLevel(2); FX.clear();
    // every spell: art is picked and FX.cast runs without throwing
    const spells = Object.keys(AB).filter(id => (AB[id].tags || []).includes('spell'));
    out.spells = spells.length; out.throws = []; out.noArt = [];
    for (const id of spells) {
      const A = AB[id], tgt = A.k === 'heal' || A.k === 'buff' ? a : t;
      const tile = A.self || A.k === 'self' ? { x: u.x, y: u.y } : { x: tgt.x, y: tgt.y };
      const before = FXS.count();
      try { FX.cast(u, id, A, tgt, tile); } catch (e) { out.throws.push(id + ': ' + e.message); }
      if (A.k !== 'trap' && A.k !== 'summon' && A.k !== 'move' && FXS.count() <= before) out.noArt.push(id);
      FX.clear();
    }
    // one instant spell through the real rules: damage applies at once, the numbers and the battle wait for the hit
    const hp0 = t.hp; resolveActM(u, 'frost', t);
    out.dmgNow = t.hp < hp0; out.lag = FX.lag; out.settle = FX.settle(); out.live = FXS.count();
    out.impact = FXS.info(FXS.pick('frost', 'hit', 'frost')).impact;
    const t0 = performance.now(); await fxSettle(); out.waited = performance.now() - t0; out.settleAfter = FX.settle();
    // FX off: nothing plays, nothing waits
    FX.clear(); FX.setLevel(0); const fl = FX.cast(u, 'fire', AB.fire, t); out.off = { fl, live: FXS.count(), settle: FX.settle() };
    FX.setLevel(2);
    return out;
  });
  ok('every element has art for every role' + (r.missing.length ? ': ' + r.missing.join(', ') : ''), !r.missing.length);
  ok(`all ${r.spells} spells cast their effects without errors` + (r.throws.length ? ': ' + r.throws.join('; ') : ''), r.spells > 50 && !r.throws.length);
  ok('every spell (but traps, summons and dashes) plays sprite art' + (r.noArt.length ? ': ' + r.noArt.join(', ') : ''), !r.noArt.length);
  ok('the rules resolve at once: Frost deals its damage before the effect lands', r.dmgNow);
  ok(`the numbers wait for the hit frame (lag ${Math.round(r.lag)} ms = impact ${r.impact} ms)`, Math.abs(r.lag - r.impact) < 2);
  ok(`the battle waits for the hit plus a short tail (settle ${Math.round(r.settle)} ms, waited ${Math.round(r.waited)} ms)`, r.settle > r.impact && r.waited >= r.impact && r.settleAfter === 0);
  ok('FX off: no effect, no wait', r.off.fl === 0 && r.off.live === 0 && r.off.settle === 0);


  // phase B: the casting sequence
  const q = await p.evaluate(async () => {
    const out = {}, sleep = ms => new Promise(r => setTimeout(r, ms));
    start(); over = true; for (const row of HT) row.fill(0); ROCKS.length = 0; units.length = 0;
    const u = mk('wizard', 'P', 2, 6), t = mk('squire', 'E', 5, 2), a = mk('cleric', 'P', 3, 6);
    units.push(u, t, a); units.forEach(x => { x.hp = x.max = 999; x.mana = x.manaMax = 999; }); active = u; spent = 0; render();
    FX.setLevel(2); FX.setBanner(2); FX.clear(); over = false;
    // a quick cast (instant, up to 2 AP): the rules wait for the gathering, the banner names the spell without holding it up, no circle
    let hp0 = t.hp; const pr = act(u, 'fire', t);
    out.promise = !!(pr && pr.then); out.waitsHit = t.hp === hp0;
    await sleep(150); out.seq = FX.seqBusy(); out.ban1 = FX.bannerText(); out.circle1 = FX.charging(u); out.tier = FX.castTier(AB.fire); out.poseQ = !!u.fxCharge;
    await pr; out.hitAfter = t.hp < hp0; out.seqAfter = FX.seqBusy() || !!u.fxCharge;
    await fxSettle(); await sleep(600); out.banAfter = FX.bannerText(); FX.clear();
    // the same again, the camera already there: a third of a second
    { const t1 = performance.now(); await act(u, 'fire', t); out.quickMs = performance.now() - t1; await fxSettle(); FX.clear(); }
    // a full cast (instant, 3 AP): the circle, about a second
    { hp0 = t.hp; const A3 = 'cleansing_fire', t1 = performance.now(), pf = FX.prelude(u, A3, AB[A3], null, { x: t.x, y: t.y }); await sleep(500); out.full = FX.castTier(AB[A3]) === 'full' && FX.charging(u) && FX.bannerText() === AB[A3].n; await pf; out.fullMs = performance.now() - t1; await sleep(900); FX.clear(); }
    // a tap cuts it short
    hp0 = t.hp; let t0 = performance.now(); const pr2 = act(u, 'frost', t); await sleep(80); out.skipped = FX.skipSeq(); await pr2; out.skipMs = performance.now() - t0; out.skipHit = t.hp < hp0;
    await fxSettle(); FX.clear();
    // banner off: no banner, the sequence still plays
    FX.setBanner(0); const pr3 = act(u, 'fire', t); await sleep(150); out.banOff = FX.bannerText(); out.seqOff = FX.seqBusy(); await pr3; FX.setBanner(2);
    out.label = FX.cycleBanner(); FX.setBanner(2); await fxSettle(); FX.clear();
    // a charged spell: the circle goes up and stays through other turns, the caster holds the casting pose
    act(u, 'meteor', null, { x: t.x, y: t.y }); out.cast = !!u.cast; out.circle = FX.charging(u); out.pose = !!u.fxCharge;
    await sleep(900); out.circleHeld = FX.charging(u);
    // interrupted: the circle shatters
    const n0 = FXS.count(); cancelCast(u); out.broke = !FX.charging(u) && !u.fxCharge && FXS.count() > n0;
    FX.clear();
    // cast again and let the turn order reach it: advance() plays the sequence (with the incantation), then resolves and moves on
    act(u, 'meteor', null, { x: t.x, y: t.y }); units.forEach(x => x.meter = 0); u.cast.meter = u.cast.need; hp0 = t.hp;
    const nx = advance(); out.adv = nx === null && PRE && busy;
    await sleep(500); out.ban2 = FX.bannerText();
    for (let i = 0; i < 80 && (PRE || FX.charging(u)); i++) await sleep(100); // the released circle plays its pillar out
    out.resolved = !PRE && !u.cast && t.hp < hp0 && !FX.charging(u);
    over = true; await sleep(300); FX.clear();
    // FX off: everything stays synchronous
    FX.setLevel(0); hp0 = t.hp; const r0 = act(u, 'fire', t); out.offSync = r0 === undefined && t.hp < hp0; FX.setLevel(2);
    return out;
  });
  ok('an instant spell: the rules wait for the casting sequence (act returns a promise, no damage yet)', q.promise && q.waitsHit);
  ok(`a quick cast plays: the casting pose, the name banner with no incantation, no circle ("${q.ban1}")`, q.tier === 'quick' && q.seq && q.poseQ && !q.circle1 && q.ban1 === AB_N('fire'));
  ok(`a quick cast holds the hit for about 0.3 s (${Math.round(q.quickMs)} ms)`, q.quickMs >= 290 && q.quickMs < 500);
  ok(`a full cast puts up its circle and takes about a second and the way to the target (${Math.round(q.fullMs)} ms)`, q.full && q.fullMs > 1100 && q.fullMs < 2600);
  ok('then the spell resolves and the banner and dim clear', q.hitAfter && !q.seqAfter && q.banAfter === '');
  ok(`a tap cuts the sequence short (${Math.round(q.skipMs)} ms) and the spell still lands`, q.skipped && q.skipMs < 400 && q.skipHit);
  ok(`banner setting off: no banner, the sequence still plays; the toggle cycles ("${q.label}")`, q.banOff === '' && q.seqOff && /Banner/.test(q.label));
  ok('a charged spell puts up a circle and the casting pose, held while the cast waits', q.cast && q.circle && q.pose && q.circleHeld);
  ok('an interrupted cast shatters its circle', q.broke);
  ok(`the turn order waits for a charged cast's sequence, with the incantation ("${q.ban2}")`, q.adv && /^Meteor \| \S/.test(q.ban2) && q.ban2.slice(9) !== '');
  ok('then the charged spell resolves, the circle is gone and the turn order goes on', q.resolved);
  ok('FX off: casting stays synchronous', q.offSync);


  // phase C: weapons, shots and statuses
  const c = await p.evaluate(async () => {
    const out = {}, sleep = ms => new Promise(r => setTimeout(r, ms));
    start(); over = true; for (const row of HT) row.fill(0); ROCKS.length = 0; units.length = 0;
    const u = mk('archer', 'P', 2, 6), m = mk('squire', 'P', 4, 3), t = mk('squire', 'E', 5, 2), t2 = mk('squire', 'E', 6, 2);
    units.push(u, m, t, t2); units.forEach(x => x.hp = x.max = 999); active = u; render(); FX.setLevel(2); FX.clear();
    // every weapon family in the game has a slash (or a shot for ranged weapons)
    const fams = new Set(); const scan = o => { if (!o || typeof o !== 'object') return; if (o.family && typeof o.family === 'string') fams.add(o.family + (o.ranged ? ':r' : '')); for (const v of Object.values(o)) if (v && typeof v === 'object') scan(v); }; scan(GAME_DATA.gear);
    out.fams = fams.size; out.noSlash = [...fams].filter(f => !f.endsWith(':r') && !FXS.pick('weapon', f)).map(f => f);
    // every non-spell damage skill (and every ranged debuff shot) plays sprite art
    const ids = Object.keys(AB).filter(id => { const A = AB[id], tg = A.tags || []; return !tg.includes('spell') && A.k !== 'trap' && A.k !== 'move' && (A.k === 'dmg' || (A.k === 'debuff' && tg.includes('ranged'))); });
    out.n = ids.length; out.throws = []; out.noArt = [];
    for (const id of ids) {
      const A = AB[id], who = (A.tags || []).includes('ranged') || (A.r || 1) > 1 ? u : m, before = FXS.count();
      try { FX.cast(who, id, A, t, { x: t.x, y: t.y }); } catch (e) { out.throws.push(id + ': ' + e.message); }
      if (FXS.count() <= before) out.noArt.push(id); FX.clear();
    }
    // a volley rains several arrows; an explosive shot ends in the explosion
    const cnt = id => { FX.clear(); FX.cast(u, id, AB[id], t, { x: t.x, y: t.y }); const keys = []; return FXS.count(); };
    out.volley = AB.volley ? cnt('volley') : 0; out.shoot = cnt(u.attackId);
    FX.clear(); FX.cast(u, 'explosive', AB.explosive, t, { x: t.x, y: t.y }); await sleep(30);
    out.boom = AB.explosive ? FX.settle() > 0 : true;
    // a basic sword swing waits for its hit, and the numbers with it
    FX.clear(); const fl = FX.cast(m, m.attackId, AB[m.attackId], t, { x: t.x, y: t.y }); out.swing = { fl, lag: FX.lag, settle: FX.settle() };
    // a crit adds its burst
    FX.clear(); const n0 = FXS.count(); FX.num(t, 12, { crit: true }); out.crit = FXS.count() > n0;
    // statuses: each mapped one is picked up, and FX off shows none
    FX.clear(); const map = FX_MAP.status || {}; out.stMissing = [];
    for (const k of Object.keys(map)) { t.st = newSt(); t.guard = k === 'guard'; t.charge = k === 'charge' ? 2 : 0; // these two live on the unit
      if (k !== 'guard' && k !== 'charge') t.st[k] = k === 'poison' || k === 'bleed' || k === 'burn' || k === 'regen' ? { n: 2, d: 3 } : 2; if (!FX.statusKeys(t).includes(k)) out.stMissing.push(k); }
    t.guard = false; t.charge = 0;
    const quiet = ['vanish', 'widen', 'reach', 'quickcast', 'twin']; // engine-only or shown another way
    out.stBare = Object.keys(GAME_DATA.combatRules.statuses).filter(k => !map[k] && !quiet.includes(k) && !k.startsWith('doc_'));
    // effects follow the figure: art on a body plays higher on a tall sheet than on a low one
    const wolf = mk('dire_wolf', 'E', 3, 5); units.push(wolf); t.race = 'human'; t.build = Object.assign({}, t.build, { race: 'human' }); for (const z of [t, wolf]) SPR.ready(z); await sleep(900);
    out.tall = [SPR.shape(t, false), SPR.shape(wolf, false)].map(s => s && +(s.head - s.foot).toFixed(2)); units.pop();
    // each is fitted to the figure: what is drawn stays round it, in sheet pixels measured by tools/fx/boxes.py
    { const F = SPR.shape(t), P = FXS.paint, bad = [], g0 = document.createElement('canvas').getContext('2d'); let seen = []; FXS.paint = (g, h, f, x, y, s) => { const b = FX_BOXES[h.key.split('#')[0]]; seen.push(b ? { l: x + (b[0] - h.e.px) * s, t: y + (b[1] - h.e.py) * s, r: x + (b[2] - h.e.px) * s, b: y + (b[3] - h.e.py) * s } : null); };
      const [cx, cy, R] = (() => { const [wx, wy] = wpos(t.x, t.y), p = FXP.P2(wx, wy, hv(t.x, t.y) * LV * FXP.R); return [p[0], p[1], FXP.R]; })(), foot = cy - F.foot * R, head = cy - F.head * R, H = foot - head;
      for (const k of Object.keys(map)) { t.st = newSt(); t.guard = k === 'guard'; t.charge = k === 'charge' ? 2 : 0; if (k !== 'guard' && k !== 'charge') t.st[k] = 2; seen = []; for (const n of [0, 1]) FX.statusUnit(g0, t, n); const low = seen.slice(); FX.statusOn(g0);
        const how = FX.statusFit(map[k], 1)[0]; if (!seen.length || seen.some(q => !q || q.r - q.l > R * 2.9 || Math.abs((q.l + q.r) / 2 - cx) > R * 1.3 || q.b > foot + R * .6 || q.t < head - R * .5) || how === 'in' && low.some(q => q.t < head - H * .15)) bad.push(k); }
      FXS.paint = P; t.guard = false; t.charge = 0; out.stFit = bad; }
    out.stN = Object.keys(map).length; t.st = newSt(); t.st.stun = 1; out.stShown = FX.statusKeys(t).length === 1;
    return out;
  });
  ok(`every melee weapon family has a slash (${c.fams} families)` + (c.noSlash.length ? ': ' + c.noSlash.join(', ') : ''), c.fams >= 15 && !c.noSlash.length);
  ok(`all ${c.n} weapon skills and shots play their effects without errors` + (c.throws.length ? ': ' + c.throws.join('; ') : ''), c.n > 40 && !c.throws.length);
  ok('every weapon skill and shot plays sprite art' + (c.noArt.length ? ': ' + c.noArt.join(', ') : ''), !c.noArt.length);
  ok(`a volley rains arrows (${c.volley} effects against ${c.shoot} for one shot), an explosive shot explodes`, c.volley > c.shoot + 2 && c.boom);
  ok(`a sword swing: the numbers and the battle wait for its hit (${Math.round(c.swing.fl)} ms)`, c.swing.fl > 0 && Math.abs(c.swing.lag - c.swing.fl) < 2 && c.swing.settle > c.swing.fl);
  ok('a critical hit adds its burst', c.crit);
  ok(`all ${c.stN} mapped statuses show a loop over the unit` + (c.stMissing.length ? ': missing ' + c.stMissing.join(', ') : ''), c.stN >= 15 && !c.stMissing.length);


  ok('every status loop fits the figure it is on' + (c.stFit.length ? ': ' + c.stFit.join(', ') : ''), !c.stFit.length);
  ok('every status has a loop' + (c.stBare.length ? ': missing ' + c.stBare.join(', ') : ''), !c.stBare.length);
  ok(`effects read each figure's height from its sheet (a squire ${c.tall[0]}, a wolf ${c.tall[1]} tile radii)`, c.tall[0] > 2 && c.tall[1] > .5 && c.tall[1] < c.tall[0]);

  // phase D: incantations
  const d = await p.evaluate(() => {
    const charged = Object.keys(AB).filter(id => { const A = AB[id]; return (A.tags || []).includes('spell') && (A.ct || 0) > 0 && A.k !== 'trap' && A.k !== 'move'; });
    const lines = FX.INCANT.byAbility, missing = charged.filter(id => !Array.isArray(lines[id]) || lines[id].length < 3), extra = Object.keys(lines).filter(id => !AB[id]);
    const all = Object.entries(lines).flatMap(([id, ls]) => [].concat(ls).map(l => [id, l]));
    const long = all.filter(([, l]) => l.length > 60).map(([id]) => id);
    const seen = {}, dup = all.filter(([, l]) => (seen[l] = (seen[l] || 0) + 1) > 1).map(([id]) => id);
    let repeat = 0, prev = '', used = new Set(); for (let i = 0; i < 60; i++) { const l = FX.incantFor('meteor'); if (l === prev) repeat++; prev = l; used.add(l); }
    return { n: charged.length, lines: all.length, missing, extra, long, dup, repeat, used: used.size };
  });
  ok(`every charged spell has at least three incantations (${d.n} spells, ${d.lines} lines)` + (d.missing.length ? ': short ' + d.missing.join(', ') : ''), d.n > 20 && !d.missing.length);
  ok(`a spell rotates its lines and never says the same one twice in a row (${d.used} used in 60 casts)`, !d.repeat && d.used === 3);
  ok('no incantation is for a spell that does not exist, repeats another, or runs past 60 characters' + [...d.extra, ...d.dup, ...d.long].map(x => ' ' + x).join(''), !d.extra.length && !d.dup.length && !d.long.length);

  // gaps: dashes, traps, non-spell support, derived sheets
  const g = await p.evaluate(async () => {
    const out = {};
    start(); over = true; for (const row of HT) row.fill(0); ROCKS.length = 0; units.length = 0;
    const u = mk('squire', 'P', 2, 6), a = mk('squire', 'P', 3, 6), e = mk('squire', 'E', 5, 2);
    units.push(u, a, e); units.forEach(x => x.hp = x.max = 999); active = u; render(); FX.setLevel(2); FX.clear();
    const moves = Object.keys(AB).filter(id => AB[id].k === 'move'); out.moves = moves.length; out.noDash = [];
    for (const id of moves) { FX.clear(); const n0 = FXS.count(); FX.dash(u, 2, 6, 4, 3, id, 3); if (FXS.count() <= n0) out.noDash.push(id); }
    const trap = Object.keys(AB).find(id => AB[id].k === 'trap'); out.trap = !!trap;
    if (trap) { FX.clear(); FX.cast(u, trap, AB[trap], null, { x: 4, y: 4 }); out.ownTrap = FXS.count();
      FX.clear(); FX.cast(e, trap, AB[trap], null, { x: 3, y: 4 }); out.foeTrap = FXS.count(); }
    const sup = Object.keys(AB).filter(id => { const A = AB[id]; return !(A.tags || []).includes('spell') && (A.k === 'heal' || A.k === 'buff'); });
    out.sup = sup.length; out.noSup = []; out.supThrow = [];
    for (const id of sup) { FX.clear(); const n0 = FXS.count(); try { FX.cast(u, id, AB[id], a, AB[id].self ? { x: u.x, y: u.y } : { x: a.x, y: a.y }); } catch (x) { out.supThrow.push(id + ': ' + x.message); } if (FXS.count() <= n0) out.noSup.push(id); }
    const der = Object.keys(FX_INDEX).filter(k => k.startsWith('derived/'));
    await Promise.all(der.map(k => new Promise(r => { const im = new Image(); im.onload = () => r(); im.onerror = () => { (out.badImg = out.badImg || []).push(k); r(); }; im.src = FX_INDEX[k].src; })));
    out.der = der.length; FX.clear(); return out;
  });
  ok(`every dash plays a trail or dust (${g.moves} dashes)` + (g.noDash.length ? ': ' + g.noDash.join(', ') : ''), g.moves > 0 && !g.noDash.length);
  ok(`a trap shows its rune to its own side only (${g.ownTrap} effects, ${g.foeTrap} for the other side)`, g.trap && g.ownTrap > 0 && g.foeTrap === 0);
  ok(`every non-spell heal and buff plays sprite art (${g.sup} skills)` + (g.noSup.length || g.supThrow.length ? ': ' + [...g.noSup, ...g.supThrow].join(', ') : ''), g.sup > 0 && !g.noSup.length && !g.supThrow.length);
  ok(`all ${g.der} derived sheets load` + (g.badImg ? ': ' + g.badImg.join(', ') : ''), g.der >= 20 && !g.badImg);

  // speed: sprite frames reuse the drawn terrain, and status loops draw on the board, not the effects layer
  const sp = await p.evaluate(async () => {
    start(); over = true; busy = true; units.forEach(u => { u.st.poison = { n: 2, d: 3 }; }); render(); FX.clear();
    let full = 0; const o = drawBoard; drawBoard = function () { full++; return o.apply(this, arguments); };
    let comp = 0; const oc = COMPOSE; COMPOSE = function () { comp++; return oc.apply(this, arguments); };
    await new Promise(r => setTimeout(r, 1500)); drawBoard = o;
    return { full, comp, live: FX.statusLive(), dpr: $('cv').width / $('cv').clientWidth };
  });
  ok(`an idle board only puts the units back on the drawn terrain (${sp.full} full redraws, ${sp.comp} unit passes in 1.5 s)`, sp.full === 0 && sp.comp >= 5 && sp.live);
  ok(`the board draws at most 2 device pixels per pixel (${sp.dpr.toFixed(2)})`, sp.dpr <= 2.01);

  // a spell whose art is a looping sheet (Dark Pact's aura, a buff's aura, a shield bubble) plays one pass and ends
  const lp = await p.evaluate(async () => {
    start(); over = true; busy = true; FX.setLevel(2); FX.clear(); const u = units.find(x => x.team === 'P'), out = {};
    const ids = Object.keys(AB).filter(id => { const A = AB[id]; return (A.tags || []).includes('spell') && (A.k === 'self' || A.k === 'buff') && !A.ct; }).slice(0, 12);
    for (const id of ids) { const A = AB[id]; try { FX.cast(u, id, A, u, { x: u.x, y: u.y }); } catch (e) { } }
    out.n = ids.length; out.during = FXS.count(); await new Promise(r => setTimeout(r, 4000)); out.after = FXS.count(); FX.clear(); return out;
  });
  ok(`self and buff spell art ends on its own (${lp.n} spells: ${lp.during} effects playing, ${lp.after} left after 4 s)`, lp.n > 3 && lp.during > 0 && lp.after === 0);

  // the camera turn takes a fixed time and draws at draft quality until its last frame; a walk step redraws only the units
  const rv = await p.evaluate(async () => {
    start(); over = true; busy = false; render(); const sharp = $('cv').width;
    let full = 0, minW = 1e9; const o = drawBoard; drawBoard = function () { full++; const r = o.apply(this, arguments); minW = Math.min(minW, $('cv').width); return r; };
    const t0 = performance.now(); rotateView(1); while (rotRaf) await new Promise(r => setTimeout(r, 10)); const ms = performance.now() - t0;
    const after = $('cv').width; drawBoard = o;
    let u = null, dest = null; for (const c of alive()) { const d = [...reach(c, 4, 1).entries()].find(([k, pth]) => pth.length >= 3); if (d) { u = c; dest = d; break; } } let walkFull = 0;
    if (dest) { const d0 = TDRAWS; const [x, y] = dest[0].split(',').map(Number); await moveTo(u, x, y, 0, 4, true, 1); walkFull = TDRAWS - d0; }
    // a player's move from the menu: the green tiles go (one terrain draw), and the end of the walk and the menu after it draw none
    over = false; busy = false; let mv = null;
    start(); over = false; busy = false; spent = 0;
    const canGo = c => [...reach(c).values()].some(pth => pth.length >= 2);
    let pu = alive().find(c => c.team === 'P' && canGo(c)); // some maps pen the party in behind ledges: stand one where a foe can move
    if (!pu) { const f = alive().find(canGo), q = alive().find(c => c.team === 'P'); if (f && q) { [f.x, q.x] = [q.x, f.x]; [f.y, q.y] = [q.y, f.y]; if (canGo(q)) pu = q; } }
    active = pu || active; render();
    if (!isAI(active)) { mode = 'move'; render(); const d = [...mvMap().entries()].find(([k, pth]) => pth.length >= 2);
      if (d) { const [x, y] = d[0].split(',').map(Number); preview = { x, y }; const d0 = TDRAWS; await confirmAct(); mv = TDRAWS - d0; } }
    over = true; busy = true;
    return { ms, full, draft: minW < sharp || devicePixelRatio === 1, sharpEnd: after === sharp, walkFull, walked: !!dest, mv };
  });
  ok(`a camera turn ends in about 320 ms (${rv.ms.toFixed(0)} ms, ${rv.full} frames) and its last frame is sharp`, rv.ms < 700 && rv.sharpEnd && rv.draft);
  ok(`a 3-tile walk does not redraw the terrain at every step (${rv.walkFull} terrain draws)`, rv.walked && rv.walkFull <= 1);
  ok(`a move from the menu draws the terrain once, at its start (${rv.mv} terrain draws)`, rv.mv === 1);

  // a few casts on screen (for review)
  // the gathering: every element draws something of its own round the caster, quick and full, and it is gone when the spell goes off
  const ga = await p.evaluate(async () => {
    const out = { none: [], left: [], same: new Set() }, sleep = ms => new Promise(r => setTimeout(r, ms)), cv = document.getElementById('fxc');
    const tag = { fire: 'fire', frost: 'cold', lightning: 'electric', holy: 'holy', shadow: 'dark', poison: 'poison', nature: 'nature', arcane: 'arcane', spirit: 'spirit', song: 'song', mind: 'mind' };
    start(); over = true; for (const row of HT) row.fill(0); ROCKS.length = 0; units.length = 0; const u = mk('wizard', 'P', 2, 6), t = mk('squire', 'E', 4, 6); units.push(u, t); active = u; busy = true; render(); FX.setLevel(2); FX.setBanner(0);
    for (const el in tag) for (const ap of [1, 3]) { FX.clear(); const A = { n: 'x', c: ap, k: 'dmg', r: 4, tags: ['spell', 'magic', tag[el]], parts: [] }; if (FX.elementOf(A) !== el) { out.none.push(el + ' element'); continue; }
      const pr = FX.prelude(u, 'x_' + el, A, t, { x: t.x, y: t.y }); let n = 0, col = [0, 0, 0];
      for (let i = 0; i < 40 && FX.seqBusy(); i++) { await sleep(30); const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let m = 0; for (let j = 3; j < d.length; j += 16) if (d[j] > 200) { m++; if (ap === 1) for (let q = 0; q < 3; q++) col[q] += d[j - 3 + q]; } n = Math.max(n, m); }
      await pr; if (n < 6) out.none.push(el + ' ' + ap + ' (' + n + ')'); if (ap === 1) out.same.add(col.map(c => Math.round(c / (col[0] + col[1] + col[2] + 1) * 20)).join()); }
    await sleep(900); out.left = FX.busy() || FX.seqBusy() || !!u.fxCharge; out.same = out.same.size; FX.setBanner(2); FX.clear(); return out;
  });
  ok(`every element gathers in its own way, quick and full (${ga.same} colours of 11)` + (ga.none.length ? ': ' + ga.none.join(', ') : ''), !ga.none.length && ga.same >= 8);
  ok('and nothing of it is left afterwards', !ga.left);

  if (process.env.SHOTS) {
    const fs = require('fs'); fs.mkdirSync(process.env.SHOTS, { recursive: true });
    await p.click('button:text-is("Extras")');await p.waitForTimeout(200);await p.getByText('Skirmish (battle prototype)').click(); await p.waitForTimeout(1200);
    await p.getByText('Start battle').click(); await p.waitForTimeout(1500);
    await p.evaluate(() => { start(); over = true; for (const row of HT) row.fill(0); ROCKS.length = 0; units.length = 0;
      const u = mk('wizard', 'P', 2, 6), t = mk('squire', 'E', 4, 3), t2 = mk('squire', 'E', 5, 3), a = mk('cleric', 'P', 3, 6);
      units.push(u, t, t2, a); units.forEach(x => x.hp = x.max = 999); active = u; busy = true; render(); });
    await p.waitForTimeout(600);
    for (const [id, ms] of [['fire', 330], ['bolt', 420], ['blast', 400], ['meteor', 380], ['heal', 700], ['corpse_burst', 300], ['holy_nova', 200], ['curse', 620]]) {
      await p.evaluate(id => { FX.clear(); const A = AB[id], u = units[0], t = units[1], a = units[3]; const tg = A.k === 'heal' ? a : t;
        FX.cast(u, id, A, tg, A.self ? { x: u.x, y: u.y } : { x: tg.x, y: tg.y }); }, id);
      await p.waitForTimeout(ms); await p.screenshot({ path: `${process.env.SHOTS}/${id}.png` });
    }
  }
  // Shadowmage spells have their own art (spell-by-spell pass): none shares a look with another spell of its element, and the lance flies
  const sm = await p.evaluate(() => {
    const want = { void_lance: 'lineFly', open_rift: 'summon', rift_pulse: 'area', umbral_snare: 'hit', blink_strike: 'hit', umbral_ambush: 'hit', phase_cloak: 'self' };
    const keys = Object.entries(want).map(([id, role]) => FXS.pick('shadow', role, id)), generic = ['hit', 'area', 'self', 'summon'].map(r => FXS.pick('shadow', r));
    start(); over = true; for (const row of HT) row.fill(0); ROCKS.length = 0; units.length = 0;
    const u = mk('shadowmage', 'P', 1, 5), t = mk('squire', 'E', 3, 5), t2 = mk('squire', 'E', 4, 5); units.push(u, t, t2); units.forEach(x => x.hp = x.max = 999); active = u; busy = true; render();
    FX.clear(); const fl = FX.cast(u, 'void_lance', AB.void_lance, t, { x: t.x, y: t.y }), live = FXS.count();
    return { keys, distinct: new Set(keys).size === keys.length, notGeneric: keys.every(k => k && !generic.includes(k)), fl, live };
  });
  ok('each Shadowmage spell has its own art, none of it the element\'s shared look (' + sm.keys.join(', ') + ')', sm.distinct && sm.notGeneric);
  ok('Void Lance flies from the caster and strikes each foe in its line (' + sm.live + ' effects live)', sm.keys[0] === 'derived/void_lance' && sm.fl > 0 && sm.live >= 3);
  // Necromancer spells have their own art too: a bolt that flies, a wisp pulled back, a skull mark, three raises, a burst, a pact
  const nc = await p.evaluate(() => {
    const want = { soul_rend: 'fly', drain: 'drainFly', curse: 'debuff', skel: 'summon', raise_archer: 'summon', raise_golem: 'summon', corpse_burst: 'area', dark_pact: 'self' };
    const keys = Object.entries(want).map(([id, role]) => FXS.pick('shadow', role, id)), generic = ['hit', 'area', 'self', 'summon', 'debuff'].map(r => FXS.pick('shadow', r));
    start(); over = true; for (const row of HT) row.fill(0); ROCKS.length = 0; units.length = 0;
    const u = mk('necro', 'P', 1, 5), t = mk('squire', 'E', 4, 5); units.push(u, t); units.forEach(x => x.hp = x.max = 999); active = u; busy = true; render();
    FX.clear(); const fr = FX.cast(u, 'soul_rend', AB.soul_rend, t, { x: t.x, y: t.y }), flying = FXS.count();
    FX.clear(); FX.cast(u, 'drain', AB.drain, t, { x: t.x, y: t.y }); const drain = FXS.count();
    FX.clear(); const own = [], op = FXS.play; FXS.play = function (k) { own.push(k); return op.apply(this, arguments); }; FX.summon(2, 5, 'skel'); FXS.play = op; const sk = own.filter(k => k === 'derived/bone_spikes').length; // its own art, once; the layers on top are its recipe's
    return { keys, distinct: new Set(keys).size === keys.length, notGeneric: keys.every(k => k && !generic.includes(k)), fr, flying, drain, sk };
  });
  ok('each Necromancer spell has its own art (' + nc.keys.join(', ') + ')', nc.distinct && nc.notGeneric);
  ok('Soul Rend flies, Drain Life plays, a raise plays its own art once (' + [nc.flying, nc.drain, nc.sk].join(', ') + ')', nc.fr > 0 && nc.flying >= 2 && nc.drain >= 1 && nc.sk === 1);
  // Wizard spells: a flying bolt each, a lightning arc, a vortex, three different metamagic looks, a mana swirl
  const wz = await p.evaluate(() => {
    const want = { fire: ['fly', 'fire'], ice_blast: ['fly', 'cold'], bolt: ['line', 'electric'], gravity_well: ['area', 'arcane'], widen: ['buff', 'arcane'], reach: ['buff', 'arcane'], twin: ['buff', 'arcane'], arcane_ward: ['self', 'arcane'] };
    const keys = Object.entries(want).map(([id, [role, el]]) => FXS.pick(el, role, id)), shared = FXS.pick('arcane', 'buff');
    start(); over = true; for (const row of HT) row.fill(0); ROCKS.length = 0; units.length = 0;
    const u = mk('wizard', 'P', 1, 5), t = mk('squire', 'E', 4, 5); units.push(u, t); units.forEach(x => x.hp = x.max = 999); active = u; busy = true; render();
    FX.clear(); FX.cast(u, 'fire', AB.fire, t, { x: t.x, y: t.y }); const fire = FXS.count();
    FX.clear(); FX.cast(u, 'widen', AB.widen, u, { x: u.x, y: u.y }); const wid = FXS.count();
    return { keys, distinct: new Set(keys).size === keys.length, notShared: keys.every(k => k && k !== shared), fire, wid };
  });
  ok('each Wizard spell has its own art (' + wz.keys.join(', ') + ')', wz.distinct && wz.notShared);
  ok('Firebolt flies, Widen plays its own ring (' + [wz.fire, wz.wid].join(', ') + ' effects live)', wz.fire >= 2 && wz.wid >= 1);
  // Cleric, Druid and Stormcaller: every spell has art of its own, none shared with another in the batch
  const b4 = await p.evaluate(() => {
    const want = { mend: ['holy', 'heal'], heal: ['holy', 'heal'], radiant_surge: ['holy', 'heal'], smite: ['holy', 'hit'], holy_nova: ['holy', 'ring'], rise_again: ['holy', 'summon'], circle_mending: ['holy', 'heal'], hallow: ['holy', 'buff'],
      rejuv: ['nature', 'buff'], wild_growth: ['nature', 'buff'], thorns: ['nature', 'buff'], entangle: ['nature', 'debuff'], bloom: ['nature', 'heal'], overgrowth: ['nature', 'area'], return_to_seed: ['nature', 'summon'], thorn_whip: ['nature', 'lineFly'],
      static_field: ['lightning', 'area'], bolt_rush: ['lightning', 'line'], thunder_mend: ['lightning', 'buff'], charged_ward: ['lightning', 'hit'], squall: ['lightning', 'hit'], lightning_rod: ['lightning', 'summon'], thunderstorm: ['lightning', 'area'], tempest_surge: ['lightning', 'hit'] };
    const keys = Object.entries(want).map(([id, [el, role]]) => FXS.pick(el, role, id));
    return { n: keys.length, keys, distinct: new Set(keys).size === keys.length, all: keys.every(Boolean) };
  });
  ok('each Cleric, Druid and Stormcaller spell has its own art (' + b4.n + ' spells)', b4.all && b4.distinct);
  // Enchanter, Bard and Inquisitor: every spell has art of its own
  const b5 = await p.evaluate(() => {
    const want = { mind_spike: ['arcane', 'fly'], flame_enchant: ['fire', 'buff'], frost_enchant: ['frost', 'buff'], storm_enchant: ['lightning', 'buff'], clarity: ['arcane', 'buff'], mind_fog: ['arcane', 'debuff'], mass_enchant: ['arcane', 'buff'], stasis: ['arcane', 'hit'],
      ballad: ['song', 'heal'], anthem: ['song', 'buff'], discord: ['song', 'hit'], dirge: ['song', 'debuff'], encore: ['song', 'buff'], crescendo: ['song', 'area'], war_drums: ['song', 'buff'], fickle_song: ['song', 'debuff'],
      lash_penance: ['holy', 'hit'], absolve: ['holy', 'buff'], blood_offering: ['holy', 'heal'], heretics_brand: ['holy', 'hit'], scourge: ['holy', 'hit'], exorcism: ['holy', 'hit'], brand_penance: ['holy', 'debuff'], cleansing_fire: ['holy', 'area'] };
    const keys = Object.entries(want).map(([id, [el, role]]) => FXS.pick(el, role, id));
    return { n: keys.length, distinct: new Set(keys).size === keys.length, all: keys.every(Boolean) };
  });
  ok('each Enchanter, Bard and Inquisitor spell has its own art (' + b5.n + ' spells)', b5.all && b5.distinct);
  // Shaman, Spellbow and Shadowknight: every spell has art of its own
  const b6 = await p.evaluate(() => {
    const want = { spirit_mend: ['nature', 'heal'], warding_chant: ['nature', 'buff'], ward_totem: ['nature', 'summon'], flame_totem: ['fire', 'summon'], tide_totem: ['water', 'summon'], chain_heal: ['nature', 'heal'], earth_shock: ['nature', 'hit'], call_back_spirit: ['spirit', 'summon'],
      ember_shot: ['fire', 'fly'], frost_shot: ['frost', 'fly'], arc_shot: ['lightning', 'fly'], quicken: ['arcane', 'buff'], flicker_shot: ['arcane', 'area'], mesmerize: ['arcane', 'debuff'], blink_back: ['arcane', 'self'], prism_burst: ['arcane', 'area'],
      dark_grip: ['shadow', 'pullFly'], call_wraith: ['shadow', 'summon'], clinging_dark: ['shadow', 'hit'], dread_gaze: ['shadow', 'debuff'], harm_touch: ['shadow', 'hit'], dread_aura: ['shadow', 'ring'], dragging_dark: ['shadow', 'pullLine'] };
    const keys = Object.entries(want).map(([id, [el, role]]) => FXS.pick(el, role, id));
    return { n: keys.length, distinct: new Set(keys).size === keys.length, all: keys.every(Boolean) };
  });
  ok('each Shaman, Spellbow and Shadowknight spell has its own art (' + b6.n + ' spells)', b6.all && b6.distinct);
  // Acolyte, Apprentice and Rune Guard: every spell has art of its own
  const b7 = await p.evaluate(() => {
    const want = { spirit_spark: ['holy', 'fly'], salve: ['nature', 'heal'], ward_light: ['holy', 'buff'], chant: ['holy', 'buff'], radiant_bolt: ['holy', 'fly'], soothing_circle: ['holy', 'buff'],
      spark: ['lightning', 'fly'], ember: ['fire', 'fly'], chill: ['frost', 'fly'], quick_cast: ['arcane', 'self'], frost_nova: ['frost', 'ring'], flash_step: ['arcane', 'self'],
      fire_rune: ['fire', 'self'], frost_rune: ['frost', 'self'], storm_rune: ['lightning', 'self'], ward_rune: ['arcane', 'self'], retrace: ['arcane', 'self'], challenge_glyph: ['arcane', 'self'], undertow: ['arcane', 'self'], grounding: ['arcane', 'self'], draw_out: ['arcane', 'buff'] };
    const keys = Object.entries(want).map(([id, [el, role]]) => FXS.pick(el, role, id));
    return { n: keys.length, distinct: new Set(keys).size === keys.length, all: keys.every(Boolean) };
  });
  ok('each Acolyte, Apprentice and Rune Guard spell has its own art (' + b7.n + ' spells)', b7.all && b7.distinct);
  // Songweaver, Paladin and Warden: every spell has art of its own
  const b8 = await p.evaluate(() => {
    const want = { anthem_valor: ['song', 'buff'], lifesong: ['song', 'heal'], warding_hymn: ['song', 'buff'], tempo_reel: ['song', 'buff'], thunderous_chorus: ['song', 'area'], discordant_dirge: ['song', 'area'], siren_song: ['song', 'debuff'],
      condemn: ['holy', 'hit'], consecrate: ['holy', 'ring'], smite_evil: ['holy', 'hit'], judgement_day: ['holy', 'ring'], aura_courage: ['holy', 'buff'], martyrs_return: ['holy', 'summon'],
      rootbind: ['nature', 'hit'], briar_bloom: ['nature', 'summon'], lashing_vines: ['nature', 'summon'], vine_lash: ['nature', 'hit'], strangling_briars: ['nature', 'self'] };
    const keys = Object.entries(want).map(([id, [el, role]]) => FXS.pick(el, role, id));
    return { n: keys.length, distinct: new Set(keys).size === keys.length, all: keys.every(Boolean) };
  });
  ok('each Songweaver, Paladin and Warden spell has its own art (' + b8.n + ' spells)', b8.all && b8.distinct);
  // Ranger, Ascetic, Zen Archer, Beastlord, the loose spells and the monster spells: every one has art of its own
  const b9 = await p.evaluate(() => {
    const want = { cancel_magic: ['nature', 'debuff'], call_of_flame: ['fire', 'area'], wildfire: ['fire', 'self'], call_warder: ['nature', 'summon'], spirit_link: ['spirit', 'buff'], spirit_swap: ['spirit', 'buff'], spirit_veil: ['spirit', 'buff'], featherfall: ['arcane', 'buff'],
      focus: ['arcane', 'self'], mana: ['arcane', 'self'], frost: ['frost', 'hit'], blast: ['arcane', 'line'], guardian_oath: ['holy', 'heal'], lay_on_hands: ['holy', 'heal'], purifying_light: ['holy', 'buff'],
      m_wail: ['shadow', 'debuff'], m_drain: ['shadow', 'drainFly'], m_ember: ['fire', 'hit'], m_flame_burst: ['fire', 'area'], m_spark: ['lightning', 'lineFly'], m_frost_breath: ['frost', 'hit'], m_fire_breath: ['fire', 'hit'], m_gaze: ['arcane', 'debuff'] };
    const keys = Object.entries(want).map(([id, [el, role]]) => FXS.pick(el, role, id));
    return { n: keys.length, distinct: new Set(keys).size === keys.length, all: keys.every(Boolean) };
  });
  ok('each of these ' + b9.n + ' spells has its own art', b9.all && b9.distinct);
  // Every weapon family strikes with a look of its own, and the ranged ones fly their own shot
  const wp = await p.evaluate(() => {
    const fams = ['sword', 'katana', 'greatsword', 'dagger', 'mace', 'maul', 'axe', 'polearm', 'spear', 'fist', 'instrument', 'staff'];
    const keys = fams.map(f => FXS.pick('weapon', f)), flights = ['bow', 'crossbow', 'handxbow', 'javelin', 'staff'].map(f => f === 'bow' ? FXS.pick('shot', 'arrowFlight') : FXS.pick('shot', f + 'Flight'));
    const wands = ['fire', 'frost', 'lightning', 'holy', 'shadow', 'poison', 'nature', 'arcane'].map(e => [FXS.pick(e, 'wandFly'), FXS.pick(e, 'staffFly')]).flat();
    return { keys, flights, wands, melee: new Set(keys).size === keys.length, shots: new Set(flights).size === flights.length, wandOk: wands.every(Boolean) && new Set(wands).size === wands.length };
  });
  ok('every melee weapon family has its own strike art (' + wp.keys.length + ' families)', wp.keys.every(Boolean) && wp.melee);
  ok('bow, crossbow, hand crossbow, javelin and war-staff each fly a different shot', wp.flights.every(Boolean) && wp.shots);
  ok('wands and staffs fly their own bolt in all eight elements', wp.wandOk);
  // Ground effects that stay on the board have looping art of their own, drawn under the units
  const gr = await p.evaluate(() => {
    const kinds = ['holy', 'thorn', 'burn', 'vine', 'briar', 'storm', 'rod', 'well', 'wall', 'banner', 'oil', 'trap', 'song', 'hz_spikes', 'hz_quicksand', 'hz_fire', 'hz_jet', 'hz_vent'];
    const keys = kinds.map(k => FXS.pick('ground', k));
    start(); over = true; for (const row of HT) row.fill(0); ROCKS.length = 0; units.length = 0;
    const u = mk('warrior', 'P', 1, 3), t = mk('squire', 'E', 5, 3); units.push(u, t); active = u; busy = true;
    holyGround.length = wilds.length = storms.length = wells.length = rods.length = 0; HZ = null;
    holyGround.push({ x: 2, y: 4, team: 'P', turns: 3 }); wilds.push({ x: 3, y: 4, team: 'P', kind: 'vine', turns: 3 }); storms.push({ x: 4, y: 4, team: 'P', radius: 1, turns: 3, owner: u }); wells.push({ x: 5, y: 4, team: 'P', radius: 1, turns: 3, owner: u });
    HZ = [{ kind: 'fire', tiles: [[1, 5]] }]; render();
    const list = groundList(), kindsLive = list.map(q => q.kind);
    // smaller and calmer (user, 2026-12-29): art stays inside its hex, plants and oil hold still, one turn count for each patch
    const art = Object.keys(GMARK.art).filter(k => { const G = GMARK.art[k], e = FXS.info(FXS.pick('ground', G.as || k)); return !e || (G.still !== undefined && G.still >= e.n); }); // art missing, or a still frame past its end
    const wide = ['burn', 'mire', 'holy', 'thorn', 'vine', 'briar', 'oil'].filter(k => FXS.info(FXS.pick('ground', k)).w * GMARK.art[k].z > 40);
    const still = ['thorn', 'vine', 'briar', 'oil'].every(k => GMARK.art[k].still !== undefined) && ['burn', 'mire', 'holy', 'seed', 'tree'].every(k => GMARK.art[k].still === undefined);
    const seven = [[8, 4], ...NB6(8, 4)].map(([x, y]) => ({ kind: 'burn', x, y, foe: true, turns: 3 })), M = [...GMARK.patches(seven, NB6).values()].flat();
    const patch = M.filter(m => m.badge).length === 1 && M.reduce((n, m) => n + m.sides.filter(Boolean).length, 0) === 18; // seven hexes together have 18 outer sides
    const on = FX.groundArt(); HZ = null; holyGround.length = wilds.length = storms.length = wells.length = 0;
    return { keys, distinct: new Set(keys).size === keys.length, all: keys.every(Boolean), on, kindsLive, art, wide, still, patch };
  });
  ok('every ground effect (' + gr.keys.length + ' kinds) has its own art', gr.all && gr.distinct && gr.on);
  ok('the board lists holy ground, a wild, a storm, a well and a lit hazard as ground effects (' + gr.kindsLive.join(', ') + ')', ['holy', 'vine', 'storm', 'well', 'hz_fire'].every(k => gr.kindsLive.includes(k)));
  ok('ground art is small, plants and oil are still, fire, poison and healing move' + [...gr.art, ...gr.wide].map(k => ' ' + k), gr.still && !gr.art.length && !gr.wide.length);
  ok('a patch of ground has one outline and one turn count', gr.patch);
  // Multi-hit skills play one staggered cast per hit: Rapid Fire's three shots (even at one foe) and Flurry's strikes, each hit's numbers timed to its own landing
  const mh = await p.evaluate(() => {
    start(); over = true; for (const row of HT) row.fill(0); ROCKS.length = 0; units.length = 0; rifts.length = 0; corpses.length = 0;
    const a = mk('archer', 'P', 1, 3), f = mk('squire', 'E', 5, 3), g = mk('squire', 'E', 5, 5), m = mk('monk', 'P', 1, 5), h = mk('squire', 'E', 2, 5); units.push(a, f, g, m, h); units.forEach(x => x.hp = x.max = 999); active = a; busy = true; render();
    const A = LO.resolve(a, AB.rapid_fire), seen = [], op = FXS.play; FXS.play = function (k, pos, o) { const hh = op.apply(this, arguments); if (/arrow-flight|punch/.test(k)) seen.push(hh); return hh; };
    FX.clear(); a.shotList = null; const r1 = FX.cast(a, 'rapid_fire', A, f, { x: f.x, y: f.y }), lags = (FX.lags || []).slice(), flights = seen.length, starts = seen.map(x => x.t0);
    FX.hitAt(1); const lag1 = FX.lag; seen.length = 0; FX.clear(); a.shotList = [f, g, f]; FX.cast(a, 'rapid_fire', A, f, { x: f.x, y: f.y }); const mixed = seen.length; a.shotList = null;
    const FA = LO.resolve(m, AB.flurry); FA.flurry = 3; seen.length = 0; FX.clear(); const r3 = FX.cast(m, 'flurry', FA, h, { x: h.x, y: h.y }), punches = seen.length, lagsF = (FX.lags || []).length; FXS.play = op;
    return { r1, lags, flights, spread: Math.max(...starts) - Math.min(...starts), lag1, mixed, r3, punches, lagsF };
  });
  ok('Rapid Fire at one foe flies three staggered arrows (' + mh.flights + ' arrows, ' + Math.round(mh.spread) + ' ms apart overall, lands at ' + mh.lags.map(Math.round).join('/') + ' ms)', mh.flights === 3 && mh.spread >= 250 && mh.lags.length === 3 && mh.lags[0] < mh.lags[1] && mh.lags[1] < mh.lags[2] && mh.r1 === mh.lags[2]);
  ok("each hit's numbers wait for its own arrow (hit 2 at " + Math.round(mh.lag1) + ' ms) and shots at different foes each fly (' + mh.mixed + ')', Math.round(mh.lag1) === Math.round(mh.lags[1]) && mh.mixed === 3);
  ok('Flurry plays a staggered strike per hit (' + mh.punches + ' strikes, ' + mh.lagsF + ' landing times)', mh.punches === 3 && mh.lagsF === 3);
  // A shot's impact art has its own incoming arrow or fireball in front of the hit; after our own flight it stays hidden (no second shot coming in sideways)
  const lead = await p.evaluate(() => {
    start(); over = true; for (const row of HT) row.fill(0); ROCKS.length = 0; units.length = 0; rifts.length = 0; corpses.length = 0;
    const w = mk('wizard', 'P', 1, 3), a = mk('archer', 'P', 1, 5), f = mk('squire', 'E', 5, 3), g = mk('squire', 'E', 5, 5); units.push(w, a, f, g); units.forEach(x => x.hp = x.max = 999); active = w; busy = true; render();
    const seen = [], op = FXS.play; FXS.play = function (k, pos, o) { const h = op.apply(this, arguments); if (h && /impact/.test(k)) seen.push(h); return h; };
    FX.clear(); FX.cast(w, 'fire', AB.fire, f, { x: f.x, y: f.y }); FX.cast(a, a.attackId, LO.resolve(a, AB[a.attackId]), g, { x: g.x, y: g.y }); FXS.play = op;
    return seen.map(h => ({ key: h.key, skip: h.skip, impact: h.e.impact, early: FXS.frameOf(h, h.t0 + Math.max(0, h.skip / h.speed - 20)) }));
  });
  ok('the fireball and arrow impacts hide their own incoming shot (' + lead.map(l => l.key + ' ' + l.skip + ' ms').join(', ') + ')', lead.length >= 2 && lead.every(l => l.skip === l.impact && l.skip > 0 && l.early === -1));
  // Twin's repeat cast plays after the first, and a Void Lance goes through a rift and out of its twin
  const tl = await p.evaluate(() => {
    start(); over = true; for (const row of HT) row.fill(0); ROCKS.length = 0; units.length = 0; rifts.length = 0; corpses.length = 0;
    const u = mk('shadowmage', 'P', 1, 3), t = mk('squire', 'E', 2, 3); units.push(u, t); units.forEach(x => x.hp = x.max = 999); active = u; busy = true;
    const A = LO.resolve(u, AB.void_lance), none = lancePath(u, A, { x: 2, y: 3 });
    rifts.push({ x: 3, y: 3, team: 'P', owner: u, turns: 3 }, { x: 6, y: 3, team: 'P', owner: u, turns: 3 }); render();
    const legs = lancePath(u, A, { x: 2, y: 3 });
    FX.clear(); const flat = FX.cast(u, 'void_lance', A, null, { x: 2, y: 3 }); const live = FXS.count();
    rifts.length = 0; FX.clear(); const w = mk('wizard', 'P', 1, 5), f = mk('squire', 'E', 4, 5); units.push(w, f);
    const one = FX.cast(w, 'fire', AB.fire, f, { x: f.x, y: f.y }); FX.clear(); w.metaNow = { echo: 1 }; const two = FX.cast(w, 'fire', AB.fire, f, { x: f.x, y: f.y }); w.metaNow = null;
    return { none: none.length, legs: legs.map(l => l.n), flat, live, gap: two - one };
  });
  ok('a lance with no rift flies one leg; with a rift pair it flies two (' + tl.none + ' leg, then ' + tl.legs.join(' + ') + ' steps)', tl.none === 1 && tl.legs.length === 2 && tl.legs[0] === 2 && tl.legs[1] >= 1);
  ok('the lance through rifts plays its flights and flares (' + tl.live + ' effects, hit at ' + Math.round(tl.flat) + ' ms)', tl.live >= 5 && tl.flat > 0);
  ok("Twin's repeat cast starts about half a second after the first (" + Math.round(tl.gap) + ' ms later)', tl.gap >= 300);
  // Metamagic rides on the next spell: each one adds its own effect, and Twin's chain draws an arc
  const mm = await p.evaluate(() => {
    start(); over = true; for (const row of HT) row.fill(0); ROCKS.length = 0; units.length = 0;
    const u = mk('wizard', 'P', 1, 5), t = mk('squire', 'E', 4, 5), t2 = mk('squire', 'E', 5, 5); units.push(u, t, t2); units.forEach(x => x.hp = x.max = 999); active = u; busy = true; render();
    const n = m => { FX.clear(); u.metaNow = m; FX.cast(u, 'fire', AB.fire, t, { x: t.x, y: t.y }); u.metaNow = null; return FXS.count(); };
    const base = n(null), w = n({ widen: 1 }), r = n({ reach: 1 }), tw = n({ twin: 1 }), both = n({ widen: 1, reach: 1, twin: 1 });
    FX.clear(); const c0 = FXS.count(); FX.chainArc(t, t2);
    return { base, w, r, tw, both, chain: FXS.count() - c0 };
  });
  ok('Widen, Reach and Twin each add effects to the spell (' + [mm.base, mm.w, mm.r, mm.tw, mm.both].join(', ') + ' live)', mm.w > mm.base && mm.r > mm.base && mm.tw > mm.base && mm.both > mm.w);
  // rifts are art now: a looping tear on each rift hex (own and foe's), and the board keeps redrawing while one stands
  const rf = await p.evaluate(() => { start(); over = true; units.length = 0; const u = mk('shadowmage', 'P', 1, 5), f = mk('shadowmage', 'E', 6, 3); units.push(u, f); active = u; busy = true;
    rifts.length = 0; rifts.push({ x: 3, y: 5, team: 'P', owner: u, turns: 3 }, { x: 4, y: 3, team: 'E', owner: f, turns: 3 }); render();
    const g = document.createElement('canvas').getContext('2d'); FX.riftsOn(g);
    return { art: FX.riftArt(), live: FX.statusLive(), own: FXS.pick('misc', 'rift'), foe: FXS.pick('misc', 'riftFoe'), info: !!FXS.info(FXS.pick('misc', 'riftFoe')) }; });
  ok('a rift is a looping tear (own and foe\'s colours) and keeps the board redrawing (' + rf.own + ', ' + rf.foe + ')', rf.art && rf.live && rf.own !== rf.foe && rf.info);
  ok('no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''), !errs.length);
  console.log(o.join('\n')); console.log(o.some(l => l.startsWith('FAIL')) ? o.filter(l => l.startsWith('FAIL')).length + ' FAILED' : 'ALL PASS');
  await b.close();
})();
