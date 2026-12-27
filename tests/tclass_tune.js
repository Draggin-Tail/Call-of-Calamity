// Class tuning (2026-12-26): the Berserker's card shows what feeds Pain Is Power, and the Warden's vine lashes grow with his own Physical and Magic.
// Run: node serve.js &  then  NODE_PATH=$(npm root -g) node tclass_tune.js
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 390, height: 844 } }), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(process.env.GAME_URL || 'http://localhost:8766/index.html'); await p.waitForTimeout(2500);
  const r = await p.evaluate(async () => { Math.random = () => 0.99; window.ai = async () => {}; const o = [], ok = (n, c, i) => o.push((c ? 'PASS ' : 'FAIL ') + n + (c || i === undefined ? '' : '  [' + JSON.stringify(i) + ']'));
    const LO = GAME_LOADOUT, AB = GAME_DATA.abilities; start(); over = false; window.FX = undefined; document.getElementById('shell').classList.remove('on');
    const make = (c, team, x, y, n) => { const m = mk(toBuild(c), team, x, y); m.pas = new Set(); m.trig = {}; m.n = n; m.hp = m.max = 1000; m.mana = m.manaMax = 100; m.armor = m.res = 0; m.elemRes = {}; m.crit = 0; m.wpn = Object.assign({}, m.wpn, { crit: 0 }); m.rangedReduce = 0; m.guard = false; units.push(m); return m; };
    const setup = () => { over = false; busy = false; ROCKS.length = 0; for (const row of HT) row.fill(0); for (const l of [walls, traps, wilds, totems, corpses]) l.length = 0; units.length = 0; LO.pv.reset(PVENV); spent = 0; bonus = 90; };
    // ---- the Berserker's card
    setup(); const u = make('berserker', 'P', 3, 3, 'Hero'), w = make('warrior', 'E', 6, 3, 'Foe'), pain = x => tagsOf(x).find(t => /^Pain Is Power/.test(t.t)); active = u;
    ok('with no debuffs the tag reads +0 and says Reckless counts', pain(u).t === 'Pain Is Power +0' && /Reckless counts/.test(pain(u).d) && !pain(u).rows.length, pain(u));
    ok('other classes have no such tag', !pain(w));
    u.st.reckless = 2; const one = u.painPower; ok('Reckless is listed as feeding it', pain(u).rows.map(x => x[0]).join() === 'Reckless,Move' && pain(u).t === 'Pain Is Power +' + Math.round(one), pain(u));
    ok('Reckless shows as a debuff', tagsOf(u).find(t => t.t === 'Reckless').bad === true);
    LO.stackApply(u, 'exposed', 3); LO.stackApply(u, 'exposed', 3); ok('Exposed x2 counts once, and the total is shown', pain(u).rows.map(x => x[0]).sort().join() === 'Exposed,Move,Reckless,Total' && pain(u).t === 'Pain Is Power +' + Math.round(2 * one), pain(u));
    ok('the card and the damage rule count the same debuffs', LO.selfDebuffs(u) === 2 && Math.abs(abBonus(u, AB.axe, w) - 2 * one) < 0.01, [LO.selfDebuffs(u), abBonus(u, AB.axe, w), one]);
    u.st.haste = 2; ok('a real buff does not feed it', LO.selfDebuffs(u) === 2);
    { setup(); const b = make('berserker', 'P', 3, 3, 'Hero'), s2 = make('warrior', 'P', 9, 9, 'Friend'), m0 = moveRange(b), n0 = moveRange(s2); b.st.haste = 2; const buffed = moveRange(b); delete b.st.haste; b.st.reckless = 2; const one = moveRange(b); LO.stackApply(b, 'exposed', 3); const two = moveRange(b); s2.st.exposed = 2; const other = moveRange(s2); b.st = Object.assign(b.st, { reckless: 0, exposed: 0 });
      ok('any debuff gives the Berserker +1 Move, once, and it goes with the last one', one === m0 + 1 && two === m0 + 1 && moveRange(b) === m0, [m0, one, two, moveRange(b)]); ok('no debuff, or another class: no extra Move', buffed === m0 && other === n0, [buffed, n0, other]); }
    // ---- the Warden's lashes
    const lash = async (pa, ma, armor) => { setup(); const wd = make('warden', 'P', 3, 3, 'Warden'), f = make('squire', 'E', 4, 3, 'Foe'); wd.pa = pa; wd.ma = ma; f.armor = armor; active = wd; const hit = async v => { f.hp = 1000; wilds.length = 0; if (v) LO.wildLay(wilds, wd, [[5, 3]], AB.lashing_vines); wd.cd = {}; spent = 0; await act(wd, 'knotted_fist', f); return 1000 - f.hp; }; const no = await hit(false), yes = await hit(true); return yes - no; };
    const a = await lash(50, 50, 0), arm = await lash(50, 50, 60), mag = await lash(50, 100, 0), phy = await lash(100, 50, 0);
    ok('one vine lashes for 12% of Physical + Magic', a === 12, a); ok('the target\'s armor no longer cuts it', arm === a, [arm, a]); ok('Magic and Physical both raise it', mag === 18 && phy === 18, [mag, phy]);
    ok('his nature skills use Physical and Magic', ['rootbind', 'vine_lash', 'briar_bloom', 'strangling_briars'].every(k => AB[k].parts.map(q => q.stat).sort().join() === 'magic,physical'));
    // ---- own skills worth using (2026-12-27)
    { setup(); const sm = make('shadowmage', 'P', 3, 3, 'Mage'); sm.shade = 0; const c0 = cost(sm, 'void_lance'); sm.shade = 2; const c2 = cost(sm, 'void_lance'); sm.shade = 3; const c3 = cost(sm, 'void_lance'); ok('Void Lance costs 3 AP, or 2 with 3 or more Charge', c0 === 3 && c2 === 3 && c3 === 2, [c0, c2, c3]);
      const e = make('squire', 'E', 5, 3, 'Foe'); active = sm; bonus = 0; spent = 0; await act(sm, 'void_lance', null, { x: 4, y: 3 }); ok('it is paid at that price and flies at once', spent === 2 && !sm.cast && sm.shade < 3, [spent, !!sm.cast, sm.shade]); }
    { setup(); const wl = make('warlord', 'P', 3, 3, 'Lord'), e = make('squire', 'E', 4, 3, 'Foe'); ok('a Warlord starts with 1 Command, others with none', wl.command === 1 && !e.command, [wl.command, e.command]); active = wl; await act(wl, 'command_strike', e); ok('Command Strike has no cooldown', !(wl.cd.command_strike > 0), wl.cd.command_strike); }
    { setup(); const pa = make('paladin', 'P', 3, 3, 'Paladin'), e = make('squire', 'E', 4, 3, 'Foe'); pa.ab = ['condemn', 'smite_evil', pa.attackId]; active = pa; bonus = 0; spent = 0; const casts = [], n0 = noteAbility; noteAbility = (u, a, t) => { casts.push(a); return n0(u, a, t); }; for (let i = 0; i < 3 && spent < 4; i++) await aiStep(pa); noteAbility = n0; ok('AI: Judge first, then Smite Evil', casts[0] === 'condemn' && casts[1] === 'smite_evil', casts); }
    return o; });
  r.push((errs.length ? 'FAIL' : 'PASS') + ' no page errors ' + errs.join(' | ')); console.log(r.join('\n')); const f = r.filter(x => x.startsWith('FAIL')).length; console.log(f ? f + ' FAILED' : 'ALL PASS'); await b.close(); process.exit(f ? 1 : 0); })();
