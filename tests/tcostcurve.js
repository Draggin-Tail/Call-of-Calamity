// Bigger skills hit harder per AP through their own coefficients; there is no multiplier on top (user, 2026-12-04).
// Aim: 4.7 / 5.2 / 6.0 damage per AP at 1 / 2 / 3 AP for plain damage skills. The basic Attack and skills with riders are not part of it.
// Run: cd tests && node tcostcurve.js | grep -v ^PASS
let fails = 0; const ok = (n, c) => { console.log((c ? 'PASS ' : 'FAIL ') + n); if (!c) fails++; };
const w = require('./real_ld.js')(); const D = w.GAME_DATA, LO = w.GAME_LOADOUT, AB = D.abilities;

ok('there is no hidden multiplier on big skills', LO.costScale === undefined && D.combatRules.loadout.costCurve === undefined);

// Plain damage skills only: riders cost damage (user, 2026-12-19), so a skill with stagger, statuses, pushes, steps,
// drains, triggers or other extras is meant to hit softer and is left out. Each class uses its own skills at level 1
// with its default gear. The averages per AP are judged against fixed targets (user, 2026-12-19): the curve with a sword,
// 4.7 / 5.2 / 6.0 damage per AP at 1 / 2 / 3 AP, within 10%. What a cooldown adds to a 3-AP skill (12% a turn, up to 3) is set aside.
const RIDERS = ['stagger', 'fx', 'selfFx', 'triggers', 'leap', 'drain', 'drainPerDebuff', 'drainIfPulled', 'drainMana', 'burnMana', 'stepAfter', 'shotBlink', 'spray',
  'linkMend', 'linkShare', 'linkMove', 'petStrike', 'callIn', 'lienAdd', 'garnish', 'orderAlly', 'banner', 'selfHealIfNegative', 'detonate', 'consumeStatus',
  'judgedBurst', 'exorcism', 'blessing', 'stunIfFlank', 'flowStagger', 'shadeGain', 'riftEcho', 'storm', 'wfPer', 'fxUnless', 'extraStacks', 'twin', 'widenSplash', 'cleanse'];
const TARGET = { 1: 4.7, 2: 5.2, 3: 6.0 };
const cdFactor = A => A.c >= 3 && A.cd ? 1 + 0.12 * Math.min(3, A.cd) : 1;
const unitOf = (cls, extra) => Object.assign(LO.derive(cls, D.classes[cls].gear || {}, []), extra);
{ const by = {}, who = {};
  for (const cls of Object.keys(D.classes).filter(c => D.classes[c].selectable !== false)) { const u = unitOf(cls); u.mods = { power: u.power, coefs: u.coefs };
    for (const id of D.classes[cls].ab) { const A = AB[id]; if (A.isAttack || A.area || RIDERS.some(k => A[k])) continue; const c = LO.skillCalc(u, A, id); if (!c || c.kind !== 'dmg' || !c.total) continue;
      const v = c.total / A.c / cdFactor(A); (by[A.c] = by[A.c] || []).push(v); (who[A.c] = who[A.c] || []).push(cls + ' ' + A.n + ' ' + v.toFixed(1)); } }
  const av = c => by[c].reduce((a, b) => a + b, 0) / by[c].length;
  for (const c of [1, 2, 3]) { const r = av(c) / TARGET[c];
    ok(c + ' AP plain damage is ' + TARGET[c] + ' per AP, within 10% (' + av(c).toFixed(2) + ' over ' + by[c].length + ' skills)', r > 0.9 && r < 1.1);
    if (process.env.VERBOSE) console.log('  ' + who[c].join('; ')); }
  ok('each step up is better per AP', av(1) < av(2) && av(2) < av(3));
}

// A card total is the sum of the skill's parts (plus armor on a physical ward), and damage over time ticks for the number written.
const unit = cls => { const u = unitOf(cls); u.mods = { power: {}, coefs: u.coefs }; return u; };
const u = unit('squire'), sc = LO.skillCalc(u, AB.slash, 'slash');
ok('Slash with a sword: its parts and nothing else', sc.total === Math.round(LO.base(u, AB.slash)));
const wu = unit('wizard'), ward = LO.wardParts(wu, AB.warding_chant);
ok('a ward is its parts plus armor', ward.total === Math.round(ward.base + ward.armor));
ok('riders are untouched (Stone Toss stagger, Leg Shot slow)', AB.stone_toss.stagger === 10 && AB.shortbow.fx.slow === 1);
for (const [id, cls, k] of [['hemorrhage', 'warrior', 'bleed'], ['wild_growth', 'druid', 'regen']]) { const o = unit(cls), R = LO.resolve(o, AB[id]), t = { st: {} }; LO.addDot(t, k, R.fx[k], null, id);
  ok(id + ' ticks for what its card says (' + R.fx[k][1] + ')', t.st[k].inst[0].d === R.fx[k][1] && LO.skillCalc(o, AB[id], id).dots[0].per === R.fx[k][1]); }
console.log(fails ? fails + ' FAILED' : 'ALL PASS');
