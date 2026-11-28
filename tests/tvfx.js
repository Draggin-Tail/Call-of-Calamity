// Battle VFX phase A (Project doc design/battle_vfx.md): the sprite-sheet art loads, every spell picks art and casts without errors,
// the hit time is handed to the numbers (FX.lag), the battle can wait for it (FX.settle), and FX off plays nothing.
// Browser test: node serve.js &, then NODE_PATH=$(npm root -g) node tvfx.js. SHOTS=dir saves screenshots of a few casts.
const { chromium } = require('playwright');
(async () => {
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
