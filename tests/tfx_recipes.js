// Layered skill effects (game/fx_recipes.js, Project doc design/vfx_overhaul.md): every recipe names art that exists and an ability that exists,
// each plays on a real board without errors and ends by itself; skills that place, revive, charge or blow a keg reach their art through the real rules.
// Browser test: node serve.js &, then NODE_PATH=$(npm root -g) node tfx_recipes.js. SHOTS=dir saves frames of each recipe (ONLY=id,id for a few).
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 420, height: 860 } }), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { let s = 7919; Math.random = () => { s = s * 48271 % 2147483647; return s / 2147483647; }; });
  await p.goto(process.env.GAME_URL || 'http://localhost:8766/index.html'); await p.waitForTimeout(2500);
  const o = [], ok = (n, c) => o.push((c ? 'PASS ' : 'FAIL ') + n), list = a => a.length ? ': ' + a.join(', ') : '';
  if (process.env.SHOTS) { await p.click('button:text-is("Extras")');await p.waitForTimeout(200);await p.getByText('Skirmish (battle prototype)').click(); await p.waitForTimeout(1000); await p.getByText('Start battle').click(); await p.waitForTimeout(1200); }

  const d = await p.evaluate(() => {
    const out = { art: [], ab: [], early: [], n: 0 }; out.left = [...new Set(Object.values(GAME_DATA.classes).filter(c => c.ab && (c.tier || c.comrade)).flatMap(c => c.ab))].filter(id => AB[id] && !FX_RECIPES[id]);
    for (const id in FX_RECIPES) {
      const Q = FX_RECIPES[id]; out.n++;
      if (!AB[id.replace(/^sprung_/, '')] && !/^(keg_boom|brew)$/.test(id)) out.ab.push(id);
      for (const k of [...(Q.L || []).map(l => l[0]), ...(Q.F || []).map(l => l[0]), Q.shot && Q.shot.k, Q.line && Q.line.k]) if (k && !k.startsWith('missile') && !FXS.info(k)) out.art.push(id + ' ' + k);
      if (!Q.shot && !Q.line && !Q.add && !Q.dash && Math.min(0, ...(Q.L || []).map(l => l[2])) < -(Q.lead || 0)) out.early.push(id);
    }
    // the board every check uses: a caster, three foes in a row, an ally
    window.scene = cls => { start(); setMap('dgm_last_camp_2'); over = true; for (const row of HT) row.fill(0); ROCKS.length = 0; units.length = 0; FX.setLevel(2); FX.setBanner(0);
      const u = mk(cls, 'P', 2, 5), t = [3, 4, 5].map(x => mk('squire', 'E', x, 5)), a = mk('cleric', 'P', 2, 6); units.push(u, ...t, a); units.forEach(x => x.hp = x.max = 999); active = u; busy = true; render(); FX.clear(); return { u, t, a }; };
    window.classOf = id => { const C = Object.entries(GAME_DATA.classes).find(([k, c]) => c.tier && c.ab.includes(id)); return C ? C[1].id || C[0] : 'squire'; };
    window.playIt = id => { const { u, t, a } = scene(classOf(id)), A = LO.resolve(u, AB[id]), Q = FX_RECIPES[id];
      const far = Q.rush ? t[0] : A.k === 'dmg' || A.k === 'debuff' ? ((A.r || 1) > 1 && !A.area ? t[2] : t[0]) : A.k === 'heal' || A.k === 'buff' ? a : null;
      if (Q.rush) { FX.blink(0, 5, 2, 5, u, id); } if (Q.o === 'quarry') u.quarry = t[1]; if (Q.L && Q.L.some(l => l[1][0] === 'o') && !Q.rush && !Q.o) u.orderFor = t[1];
      if (Q.dash) { u.x = 5; u.y = 6; return FX.dash(u, 2, 5, 5, 6, id, 3); }
      const aim = A.k === 'self' ? { x: u.x, y: u.y } : far ? { x: far.x, y: far.y } : Q.star ? { x: 6, y: 5 } : { x: 4, y: 7 };
      return FX.cast(u, id, A, far, aim); };
    return out;
  });
  ok(`every recipe (${d.n}) is for a skill that exists` + list(d.ab), d.n > 40 && !d.ab.length);
  ok('every class skill has an effect of its own' + list(d.left), !d.left.length);
  ok('every recipe names art that exists' + list(d.art), !d.art.length);
  ok('no layer starts before its cast' + list(d.early), !d.early.length);

  const r = await p.evaluate(async () => {
    const out = { none: [], bad: [], hit: [], shared: [] };
    for (const id in FX_RECIPES) { if (/^(keg_boom$|brew$|sprung_)/.test(id)) continue;
      const keys = [], op = FXS.play; FXS.play = function (k) { keys.push(k); return op.apply(this, arguments); };
      try { const ms = playIt(id); if (!(ms >= 0 && ms <= 1000)) out.hit.push(id + ' ' + ms); if (!keys.length) out.none.push(id); if (keys.some(k => k === 'ui/buff-arrow' || (FX_RECIPES[id].rush && /arrow/.test(k)))) out.shared.push(id); } catch (e) { out.bad.push(id + ' ' + e.message); }
      FXS.play = op; }
    FX.clear();
    // colours: a recoloured key is baked from its sheet, and no longer has the sheet's own colours
    FXS.preload(['impacts/crit-hit', 'impacts/crit-hit#d7121e']); await new Promise(f => setTimeout(f, 400));
    out.tint = FXS.ready('impacts/crit-hit#d7121e') && FXS.info('impacts/crit-hit#d7121e').w === FXS.info('impacts/crit-hit').w && FXS.info('nothing/here#ffffff') === null;
    // through the real rules: what each places, and that its art played
    const seen = [], op = FXS.play; FXS.play = function (k) { seen.push(k); return op.apply(this, arguments); }; const got = f => { seen.length = 0; f(); return seen.slice(); };
    { const { u } = scene('siegebreaker'); out.keg = got(() => resolveSummon(u, 'powder_keg', 3, 7)).includes('derived/hand_keg'); const k = totems.find(t => t.totem === 'keg'); out.boom = !!k && got(() => hurt(u, k, 5, LO.resolve(u, AB[u.attackId]), u.attackId)).includes('explosions/barrel-explosion') && !totems.includes(k); }
    { const { u, a } = scene('paladin'); a.hp = 0; a.dead = true; LO.corpseAdd(corpses, a, ROUND()); const c = corpses[corpses.length - 1]; if (c) c.who = a; out.revive = got(() => resolveSummon(u, 'martyrs_return', a.x, a.y)).includes('derived/martyr_return'); }
    { const { u, t } = scene('ranger'), A = LO.resolve(u, AB.hawkeye_shot), shot = got(() => FX.cast(u, 'hawkeye_shot', A, t[2], t[2])); u.wpn = Object.assign({}, u.wpn, { ranged: false, family: 'sword' }); const cut = got(() => FX.cast(u, 'hawkeye_shot', A, t[0], t[0])); // a bow shoots, a blade swings
      out.bow = shot.some(k => /arrow-flight#/.test(k)) && !shot.some(k => /laser-sword/.test(k)) && cut.some(k => /laser-sword/.test(k)) && !cut.some(k => /arrow/.test(k)); }
    { const { u, t } = scene('berserker'); t[0].hp = t[1].hp = 0; const g = got(() => { act(u, 'reaving_charge', t[2]); }); out.charge = g.some(k => k.startsWith('fire/fire-dash#')) && !g.some(k => /arrow|blink/.test(k)); }
    { const { u, t } = scene('blood_knight'); const g = got(() => resolveActM(u, 'sanguine_lance', null, { x: 3, y: 5 })); out.lance = g.filter(k => k.startsWith('projectiles/holy-lance-flight')).length === 2 && g.filter(k => k === 'impacts/blood-splat').length === 3 && t.every(x => x.hp < 999); out.lanceMs = FX.lag; }
    FXS.play = op; FX.clear();
    // it all ends by itself, under the units too
    scene('siegebreaker'); playIt('not_yet'); playIt('linger'); render(); out.live0 = FX.statusLive(); await new Promise(f => setTimeout(f, 3600)); render(); await new Promise(f => setTimeout(f, 200)); out.left = FXS.count(); out.live1 = FX.statusLive();
    FX.setLevel(0); const m = playItOff(); out.off = m; FX.setLevel(2);
    function playItOff() { const { u, t } = scene('blood_knight'); FX.setLevel(0); return FX.cast(u, 'sanguine_lance', LO.resolve(u, AB.sanguine_lance), null, { x: 3, y: 5 }) || FXS.count(); }
    return out;
  });
  ok('every recipe plays without errors' + list(r.bad) + list(r.none), !r.bad.length && !r.none.length);
  ok('every hit lands within a second' + list(r.hit), !r.hit.length);
  ok('no recipe falls back to the shared arrow, no charge shoots one' + list(r.shared), !r.shared.length);
  ok('a recoloured sheet is baked from its own', r.tint);
  ok('the powder keg flies out and blows through the real rules', r.keg && r.boom);
  ok('a revive plays its own light', r.revive);
  ok('Reaving Charge leaves a trail: no arrow, no blink', r.charge);
  ok(`Sanguine Lance: two lances, three struck (first hit ${Math.round(r.lanceMs)} ms)`, r.lance && r.lanceMs < 300);
  ok(`loops end by themselves (${r.left} left)`, r.live0 && !r.live1 && !r.left);
  ok('a weapon-range skill fires an arrow from a bow and swings with a blade', r.bow);
  ok('effects off: nothing plays', !r.off);

  if (process.env.SHOTS) {
    const fs = require('fs'); fs.mkdirSync(process.env.SHOTS, { recursive: true }); const only = process.env.ONLY && process.env.ONLY.split(',');
    for (const id of await p.evaluate(() => Object.keys(FX_RECIPES).filter(k => !/^(keg_boom$|brew$|sprung_)/.test(k)))) { if (only && !only.includes(id)) continue;
      for (const [i, ms] of (process.env.AT || '150,330,560').split(',').entries()) { // each frame from a fresh cast, held still, so a slow screenshot shows the moment asked for
        await p.evaluate(id => { if (!window.realNow) { window.realNow = performance.now.bind(performance); } performance.now = realNow; const ms = playIt(id); }, id);
        await p.waitForTimeout(+ms); await p.evaluate(() => { const t = realNow(); performance.now = () => t; render(); }); await p.waitForTimeout(120); await p.screenshot({ path: `${process.env.SHOTS}/${id}_${i}.png` }); } }
  }
  ok('no page errors' + list(errs), !errs.length);
  console.log(o.join('\n')); await b.close(); process.exit(o.some(x => x.startsWith('FAIL')) ? 1 : 0);
})();
