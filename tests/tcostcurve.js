// The AP-cost curve (2026-11-29): skills costing 2+ AP hit (and heal, and shield) harder per AP than 1-AP skills.
// Aim: per AP, 2 AP +10%, 3 AP +27% over 1 AP for damage; heals and shields just behind. The basic Attack and riders are unchanged.
// Run: cd tests && node tcostcurve.js | grep -v ^PASS
let fails = 0; const ok = (n, c) => { console.log((c ? 'PASS ' : 'FAIL ') + n); if (!c) fails++; };
const w = require('./real_ld.js')(); const D = w.GAME_DATA, LO = w.GAME_LOADOUT, AB = D.abilities, CC = D.combatRules.loadout.costCurve;

ok('the curve is in combatRules', CC && CC.dmg && CC.heal);
ok('1-AP skills get no bonus', LO.costScale(AB.jab) === 1 && LO.costScale(AB.stone_toss) === 1);
ok('the basic Attack gets no bonus', LO.costScale(AB.atk_iron_sword) === 1);
ok('a 2-AP damage skill uses the damage row', LO.costScale(AB.slash) === CC.dmg[2]);
ok('a 3-AP heal uses the heal row', LO.costScale(AB.heal) === CC.heal[3]);
ok('a shield skill uses the heal row', LO.costScale(AB.aegis) === CC.heal[AB.aegis.c]);
ok('a pure buff gets no bonus', LO.costScale(AB.rally) === 1);
ok('heals and shields stay just behind damage', [2, 3, 4].every(c => CC.heal[c] < CC.dmg[c] && CC.heal[c] > 1));

// Averages per AP over single-target damage skills, for a few weapons.
for (const wp of [{ p: 8, c: 2 }, { p: 12, c: 2 }, { p: 4, c: 1 }]) {
  const u = { wpn: wp }, by = {};
  for (const [id, A] of Object.entries(AB)) { if (A.isAttack || A.area) continue; const c = LO.skillCalc(u, A, id); if (!c || c.kind !== 'dmg' || !c.total) continue; (by[A.c] = by[A.c] || []).push(c.total / A.c / LO.costScale(A) * (A.c >= 2 ? CC.dmg[A.c] : 1)); }   // the curve alone: the cooldown bonus is checked below
  const av = c => by[c].reduce((a, b) => a + b, 0) / by[c].length, r2 = av(2) / av(1), r3 = av(3) / av(1);
  ok('weapon ' + wp.p + ': 2 AP is about 10% more per AP than 1 AP (' + r2.toFixed(2) + ')', r2 > 1.05 && r2 < 1.2);
  ok('weapon ' + wp.p + ': 3 AP is about 27% more per AP than 1 AP (' + r3.toFixed(2) + ')', r3 > 1.18 && r3 < 1.4);
  ok('weapon ' + wp.p + ': each step up is better per AP', av(1) < av(2) && av(2) < av(3));
}

// The tooltip names the bonus, and the battle number matches the tooltip.
const u = { wpn: { p: 8, c: 2 } }, sc = LO.skillCalc(u, AB.slash, 'slash');
ok('the skill card shows the big-skill bonus', sc.mults.some(m => m[0] === 'big-skill bonus' && m[1] === CC.dmg[2]));
ok('Slash with a sword: (8 + 2) x bonus', sc.total === Math.round((8 + 2) * CC.dmg[2]));
const ward = LO.wardParts({ wpn: { p: 8, c: 2 }, armor: 0 }, AB.aegis);
ok('a ward\'s shield includes the bonus', ward.total > ward.base && Math.abs(ward.pot - CC.heal[AB.aegis.c]) < 1e-9);
ok('riders are untouched (Stone Toss stagger, Leg Shot slow)', AB.stone_toss.stagger === 10 && AB.shortbow.fx.slow === 1);

// The cooldown bonus on 3+ AP skills (2026-11-29).
const CB = D.combatRules.loadout.cooldownBonus;
ok('3-AP skills with a cooldown get the cooldown bonus on top', LO.costScale(AB.headshot) === CC.dmg[3] * (1 + CB.perTurn * Math.min(CB.maxTurns, AB.headshot.cd)));
ok('3-AP skills without one do not', LO.costScale(AB.smite_evil) === CC.dmg[3]);
ok('2-AP skills with a cooldown do not', !AB.salve.cd || LO.costScale(AB.salve) === CC.heal[2]);
ok('the cooldown bonus stops at ' + CB.maxTurns + ' turns', [5, 9].every(cd => LO.costScale(Object.assign({}, AB.headshot, { cd })) === CC.dmg[3] * (1 + CB.perTurn * CB.maxTurns)));
// DoTs and regen on 3+ AP cooldown skills scale like the hit; others don't.
{ const t = { st: {} }; LO.addDot(t, 'bleed', AB.hemorrhage.fx.bleed, null, 'hemorrhage'); ok('Hemorrhage\'s bleed ticks harder (' + AB.hemorrhage.fx.bleed[1] + ' -> ' + t.st.bleed.inst[0].d + ')', t.st.bleed.inst[0].d === Math.round(AB.hemorrhage.fx.bleed[1] * LO.costScale(AB.hemorrhage))); }
{ const t = { st: {} }; LO.addDot(t, 'regen', AB.wild_growth.fx.regen, null, 'wild_growth'); ok('Wild Growth\'s regen uses the heal row', t.st.regen.inst[0].d === Math.round(AB.wild_growth.fx.regen[1] * CC.heal[3] * (1 + CB.perTurn * Math.min(CB.maxTurns, AB.wild_growth.cd)))); }
{ const id = Object.keys(AB).find(i => AB[i].c < 3 && AB[i].fx && Array.isArray(AB[i].fx.poison)); const t = { st: {} }; LO.addDot(t, 'poison', AB[id].fx.poison, null, id); ok('a cheaper skill\'s poison is unchanged (' + id + ')', t.st.poison.inst[0].d === AB[id].fx.poison[1]); }
ok('the skill card shows the scaled bleed', LO.skillCalc({ wpn: { p: 8, c: 2 } }, AB.hemorrhage, 'hemorrhage').dots[0].per > AB.hemorrhage.fx.bleed[1]);
console.log(fails ? fails + ' FAILED' : 'ALL PASS');
