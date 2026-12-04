// Level and tiers (phase 2): the level factor, gear growing by tier, mana, skill numbers from stats, falls and gear amounts.
// Run: cd tests && node tlevel.js | grep -v ^PASS
let fails = 0; const ok = (n, c) => { console.log((c ? 'PASS ' : 'FAIL ') + n); if (!c) fails++; };
const list = (n, bad) => ok(n + (bad.length ? ': ' + bad.slice(0, 12).join(', ') : ''), !bad.length);
const w = require('./real_ld.js')(); const D = w.GAME_DATA, LO = w.GAME_LOADOUT, CR = D.combatRules, A = D.abilities, T = D.gearTiers;
const CLS = Object.keys(D.classes), SEL = CLS.filter(c => D.classes[c].selectable !== false);
const unit = (c, lv, gear) => { const d = LO.derive(c, gear || LO.defaultGear(c), [], undefined, lv); return Object.assign(d, { mods: { power: d.power, coefs: d.coefs }, max: d.hpMax }); };
const close = (a, b) => Math.abs(a - b) < 0.01;

ok('the level factor is 1 at level 1, 1.5 at 8 and 4.5 at 50', close(LO.levelMods(1).factor, 1) && close(LO.levelMods(8).factor, 1.5) && close(LO.levelMods(50).factor, 4.5));
ok('no level power multiplier is left', LO.levelMods(50).power === undefined && LO.levelMods(50).hp === undefined);
ok('each gear tier grows as the level factor of its first level', T.bands.every((b, i) => close(T.factor(i + 1), LO.levelMods(b).factor)));
{ const bad = []; for (const c of CLS) for (const lv of [1, 8, 30, 50]) { const u = unit(c, lv); for (const k of ['pa', 'ma', 'hpMax', 'manaMax', 'manaRegen']) if (!Number.isFinite(u[k])) bad.push(c + ' L' + lv + ' ' + k); }
  list('every class has finite Physical, Magic, HP, mana and regeneration at every level', bad); }
ok('a bare unit\'s Physical and HP follow the factor', (() => { const a = unit('warrior', 1, {}), b = unit('warrior', 50, {}); return close(b.pa / a.pa, 4.5) && Math.abs(b.hpMax - a.hpMax * 4.5) <= 3; })());
ok('mana pools double by level 50', unit('wizard', 50, {}).manaMax === 2 * unit('wizard', 1, {}).manaMax);
ok('mana regeneration is 12% of the pool', SEL.every(c => { const u = unit(c, 30, {}); return u.manaRegen >= Math.round(u.manaMax * 0.12); }));

// ---- skill numbers come from the user's stats ----
const left = v => v && typeof v === 'object' && (typeof v.x === 'number' || Object.keys(v).some(k => left(v[k])));
{ const bad = [], u = unit('cleric', 20); for (const id in A) { const R = LO.resolve(u, A[id]); if (left(R)) bad.push(id); else if (/\[\d/.test(R.desc || '') || /\[\d/.test(A[id].desc || '')) bad.push(id + ' desc'); }
  list('every skill resolves to plain numbers and a plain description', bad); }
{ const lo = LO.resolve(unit('cleric', 1), A.aegis_pulse), hi = LO.resolve(unit('cleric', 50), A.aegis_pulse);
  ok('a shield grows with Magic (' + lo.fx.shield + ' -> ' + hi.fx.shield + ')', hi.fx.shield > lo.fx.shield * 2.5);
  const shown = LO.wardFx(unit('cleric', 50), A.aegis_pulse).shield;
  ok('the filled-in description shows the shield the card grants', hi.desc.includes(String(shown))); }
{ const bad = []; for (const id in A) { const t = LO.pctDesc(A[id]); if (/\[\d|NaN|undefined/.test(t) || (A[id].descT && !A[id].isAttack && !/% (\w+ )?(Physical|Magic)/.test(t))) bad.push(id + ': ' + t); }
  list('skill screens describe every amount as a share of Physical or Magic', bad); }
ok('the percentage is the skill\'s coefficient (Heal)', LO.pctDesc(A.heal).includes(Math.round(A.heal.parts[0].k * 100) + '% Magic'));
ok('every skill has a tag line', Object.values(A).every(a => LO.tagLine(a).length > 0));
{ const u = unit('cleric', 30), t = LO.skillCalcText(u, A.heal, 'heal');
  ok('Your numbers gives the total and the filled-in sentence', t.head === LO.skillCalc(u, A.heal, 'heal').total + ' healing' && t.says.includes(String(LO.skillCalc(u, A.heal, 'heal').total))); }
ok('resolving a resolved skill for another unit reads the data again', (() => { const a = unit('cleric', 50), b = unit('cleric', 1); return LO.resolve(b, LO.resolve(a, A.aegis_pulse)).fx.shield === LO.resolve(b, A.aegis_pulse).fx.shield; })());

// ---- falls, collisions, gear and passive amounts ----
ok('a one-level fall costs 8% of max HP, a collision 8%', LO.fallDmg({ max: 100 }, 1) === 8 && LO.collisionDmg({ max: 200 }) === 16);
{ const t = { on: 'onHit', if: { damageAtLeast: 8 }, effects: [{ type: 'damage', amount: 4 }, { type: 'applyStatus', status: 'regen', payload: [3, 2] }] };
  const lo = LO.wornTrigger({ pa: 10, ma: 5 }, t), hi = LO.wornTrigger({ pa: 52, ma: 5 }, t);
  ok('gear amounts never fall below what is written', lo.effects[0].amount === 4 && lo.if.damageAtLeast === 8);
  ok('gear amounts and thresholds grow with the wearer', hi.effects[0].amount === 16 && hi.if.damageAtLeast === 32);
  const unitT = { st: {}, max: 200 }; LO.addDot(unitT, 'regen', hi.effects[1].payload, null, null);
  ok('gear regeneration is a share of the receiver\'s max HP', unitT.st.regen.inst[0].d === 10);
  ok('the written trigger is not changed', t.effects[0].amount === 4); }

console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exitCode = fails ? 1 : 0;
