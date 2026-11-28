// Battle VFX (Project doc design/battle_vfx.md). Phase A: the sprite-sheet art loads, every spell picks art and casts without errors,
// the hit time is handed to the numbers (FX.lag), the battle can wait for it (FX.settle), and FX off plays nothing.
// Phase B: the casting sequence (wind-up, dim, banner with the incantation on charged spells, then the spell), tap to skip, the banner
// setting, the charge circle held across turns, released when the cast resolves and shattered when it is interrupted.
// Browser test: node serve.js &, then NODE_PATH=$(npm root -g) node tvfx.js. SHOTS=dir saves screenshots of a few casts.
const { chromium } = require('playwright');
(async () => {
  const AB_N = id => ({ fire: 'Firebolt' })[id];
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 420, height: 860 } }), errs = [];
  p.on('pageerror', e => errs.push(e.message));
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
    out.impact = FXS.info(FXS.pick('frost', 'hit')).impact;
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
    // an instant spell: the rules wait for the sequence, the banner names the spell (no incantation), the field dims
    let hp0 = t.hp; const pr = act(u, 'fire', t);
    out.promise = !!(pr && pr.then); out.waitsHit = t.hp === hp0;
    await sleep(500); out.seq = FX.seqBusy(); out.ban1 = FX.bannerText(); out.circle1 = FX.charging(u);
    await pr; out.hitAfter = t.hp < hp0; out.seqAfter = FX.seqBusy(); out.banAfter = FX.bannerText();
    await fxSettle(); FX.clear();
    // a tap cuts it short
    hp0 = t.hp; let t0 = performance.now(); const pr2 = act(u, 'frost', t); await sleep(80); out.skipped = FX.skipSeq(); await pr2; out.skipMs = performance.now() - t0; out.skipHit = t.hp < hp0;
    await fxSettle(); FX.clear();
    // banner off: no banner, the sequence still plays
    FX.setBanner(0); const pr3 = act(u, 'fire', t); await sleep(450); out.banOff = FX.bannerText(); out.seqOff = FX.seqBusy(); await pr3; FX.setBanner(2);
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
    for (let i = 0; i < 60 && PRE; i++) await sleep(100);
    out.resolved = !PRE && !u.cast && t.hp < hp0 && !FX.charging(u);
    over = true; await sleep(300); FX.clear();
    // FX off: everything stays synchronous
    FX.setLevel(0); hp0 = t.hp; const r0 = act(u, 'fire', t); out.offSync = r0 === undefined && t.hp < hp0; FX.setLevel(2);
    return out;
  });
  ok('an instant spell: the rules wait for the casting sequence (act returns a promise, no damage yet)', q.promise && q.waitsHit);
  ok(`the sequence plays: wind-up circle, dim, the name banner with no incantation ("${q.ban1}")`, q.seq && q.circle1 && q.ban1 === AB_N('fire'));
  ok('then the spell resolves and the banner and dim clear', q.hitAfter && !q.seqAfter && q.banAfter === '');
  ok(`a tap cuts the sequence short (${Math.round(q.skipMs)} ms) and the spell still lands`, q.skipped && q.skipMs < 400 && q.skipHit);
  ok(`banner setting off: no banner, the sequence still plays; the toggle cycles ("${q.label}")`, q.banOff === '' && q.seqOff && /Banner/.test(q.label));
  ok('a charged spell puts up a circle and the casting pose, held while the cast waits', q.cast && q.circle && q.pose && q.circleHeld);
  ok('an interrupted cast shatters its circle', q.broke);
  ok(`the turn order waits for a charged cast's sequence, with the incantation ("${q.ban2}")`, q.adv && /^Meteor \| \S/.test(q.ban2));
  ok('then the charged spell resolves, the circle is gone and the turn order goes on', q.resolved);
  ok('FX off: casting stays synchronous', q.offSync);

  // a few casts on screen (for review)
  if (process.env.SHOTS) {
    const fs = require('fs'); fs.mkdirSync(process.env.SHOTS, { recursive: true });
    await p.getByText('Skirmish (battle prototype)').click(); await p.waitForTimeout(1200);
    await p.getByText('Start battle').click(); await p.waitForTimeout(1500);
    await p.evaluate(() => { start(); over = true; for (const row of HT) row.fill(0); ROCKS.length = 0; units.length = 0;
      const u = mk('wizard', 'P', 2, 6), t = mk('squire', 'E', 4, 3), t2 = mk('squire', 'E', 5, 3), a = mk('cleric', 'P', 3, 6);
      units.push(u, t, t2, a); units.forEach(x => x.hp = x.max = 999); active = u; busy = true; render(); });
    await p.waitForTimeout(600);
    for (const [id, ms] of [['fire', 330], ['bolt', 420], ['blast', 400], ['meteor', 380], ['heal', 700], ['blight', 300], ['holy_nova', 200], ['curse', 620]]) {
      await p.evaluate(id => { FX.clear(); const A = AB[id], u = units[0], t = units[1], a = units[3]; const tg = A.k === 'heal' ? a : t;
        FX.cast(u, id, A, tg, A.self ? { x: u.x, y: u.y } : { x: tg.x, y: tg.y }); }, id);
      await p.waitForTimeout(ms); await p.screenshot({ path: `${process.env.SHOTS}/${id}.png` });
    }
  }
  ok('no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''), !errs.length);
  console.log(o.join('\n')); console.log(o.some(l => l.startsWith('FAIL')) ? o.filter(l => l.startsWith('FAIL')).length + ' FAILED' : 'ALL PASS');
  await b.close();
})();
