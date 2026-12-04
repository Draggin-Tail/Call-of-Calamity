// Bigger skills hit harder per AP through their own coefficients; there is no multiplier on top (user, 2026-12-04).
// Aim: per AP, 2 AP +10%, 3 AP +27% over 1 AP for damage. The basic Attack and riders are not part of it.
// Run: cd tests && node tcostcurve.js | grep -v ^PASS
let fails = 0; const ok = (n, c) => { console.log((c ? 'PASS ' : 'FAIL ') + n); if (!c) fails++; };
const w = require('./real_ld.js')(); const D = w.GAME_DATA, LO = w.GAME_LOADOUT, AB = D.abilities;

ok('there is no hidden multiplier on big skills', LO.costScale === undefined && D.combatRules.loadout.costCurve === undefined);

// Averages per AP over single-target damage skills, each class using its own skills at level 1 with its default gear.
const cdFactor = A => A.c >= 3 && A.cd ? 1 + 0.12 * Math.min(3, A.cd) : 1;
const unitOf = (cls, extra) => Object.assign(LO.derive(cls, D.classes[cls].gear || {}, []), extra);
{ const by = {};
  for (const cls of Object.keys(D.classes).filter(c => D.classes[c].selectable !== false)) { const u = unitOf(cls); u.mods = { power: u.power, coefs: u.coefs };
    for (const id of D.classes[cls].ab) { const A = AB[id]; if (A.isAttack || A.area) continue; const c = LO.skillCalc(u, A, id); if (!c || c.kind !== 'dmg' || !c.total) continue; (by[A.c] = by[A.c] || []).push(c.total / A.c / cdFactor(A)); } }   // the cost curve alone: what a cooldown adds (12% a turn, up to 3) is set aside
  const av = c => by[c].reduce((a, b) => a + b, 0) / by[c].length, r2 = av(2) / av(1), r3 = av(3) / av(1);
  ok('2 AP is about 10% more per AP than 1 AP (' + r2.toFixed(2) + ')', r2 > 1.05 && r2 < 1.2);
  ok('3 AP is about 27% more per AP than 1 AP (' + r3.toFixed(2) + ')', r3 > 1.18 && r3 < 1.4);
  ok('each step up is better per AP', av(1) < av(2) && av(2) < av(3));
}

// A card total is the sum of the skill's parts (plus armor on a physical ward), and damage over time ticks for the number written.
const unit = cls => { const u = unitOf(cls); u.mods = { power: {}, coefs: u.coefs }; return u; };
const u = unit('squire'), sc = LO.skillCalc(u, AB.slash, 'slash');
ok('Slash with a sword: its parts and nothing else', sc.total === Math.round(LO.base(u, AB.slash)));
const wu = unit('wizard'), ward = LO.wardParts(wu, AB.aegis);
ok('a ward is its parts plus armor', ward.total === Math.round(ward.base + ward.armor));
ok('riders are untouched (Stone Toss stagger, Leg Shot slow)', AB.stone_toss.stagger === 10 && AB.shortbow.fx.slow === 1);
for (const [id, cls, k] of [['hemorrhage', 'warrior', 'bleed'], ['wild_growth', 'druid', 'regen']]) { const o = unit(cls), R = LO.resolve(o, AB[id]), t = { st: {} }; LO.addDot(t, k, R.fx[k], null, id);
  ok(id + ' ticks for what its card says (' + R.fx[k][1] + ')', t.st[k].inst[0].d === R.fx[k][1] && LO.skillCalc(o, AB[id], id).dots[0].per === R.fx[k][1]); }
console.log(fails ? fails + ' FAILED' : 'ALL PASS');
