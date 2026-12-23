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
ok('each gear tier grows as 1 + (its first level - 1) / 7, steeper than the units', T.bands.every((b, i) => close(T.factor(i + 1), 1 + (b - 1) / 7) && T.factor(i + 1) >= LO.levelMods(b).factor));
{ const bad = []; for (const c of CLS) for (const lv of [1, 8, 30, 50]) { const u = unit(c, lv); for (const k of ['pa', 'ma', 'hpMax', 'manaMax', 'manaRegen']) if (!Number.isFinite(u[k])) bad.push(c + ' L' + lv + ' ' + k); }
  list('every class has finite Physical, Magic, HP, mana and regeneration at every level', bad); }
ok('a bare unit\'s Physical and HP follow the factor', (() => { const a = unit('warrior', 1, {}), b = unit('warrior', 50, {}); return close(b.pa / a.pa, 4.5) && Math.abs(b.hpMax - a.hpMax * 4.5) <= 3; })());
ok('mana pools double by level 50', unit('wizard', 50, {}).manaMax === 2 * unit('wizard', 1, {}).manaMax);
ok('mana regeneration is 12% of the pool', SEL.every(c => { const u = unit(c, 30, {}); return u.manaRegen >= Math.round(u.manaMax * 0.12); }));

// ---- skill numbers come from the user's stats ----
const left = v => v && typeof v === 'object' && (typeof v.x === 'number' || Object.keys(v).some(k => left(v[k])));
{ const bad = [], u = unit('cleric', 20); for (const id in A) { const R = LO.resolve(u, A[id]); if (left(R)) bad.push(id); else if (/\[\d/.test(R.desc || '') || /\[\d/.test(A[id].desc || '')) bad.push(id + ' desc'); }
  list('every skill resolves to plain numbers and a plain description', bad); }
{ const lo = LO.resolve(unit('cleric', 1), A.warding_chant), hi = LO.resolve(unit('cleric', 50), A.warding_chant);
  ok('a shield grows with Magic (' + lo.fx.shield + ' -> ' + hi.fx.shield + ')', hi.fx.shield > lo.fx.shield * 2.5);
  const shown = LO.wardFx(unit('cleric', 50), A.warding_chant).shield;
  ok('the filled-in description shows the shield the card grants', hi.desc.includes(String(shown))); }
{ const bad = []; for (const id in A) { const t = LO.pctDesc(A[id]); if (/\[\d|NaN|undefined/.test(t) || (A[id].descT && !A[id].isAttack && !/% (\w+ )?(Physical|Magic)/.test(t))) bad.push(id + ': ' + t); }
  list('skill screens describe every amount as a share of Physical or Magic', bad); }
ok('the percentage is the skill\'s coefficient (Heal)', LO.pctDesc(A.heal).includes(Math.round(A.heal.parts[0].k * 100) + '% Magic'));
ok('every skill has a tag line', Object.values(A).every(a => LO.tagLine(a).length > 0));
{ const u = unit('cleric', 30), t = LO.skillCalcText(u, A.heal, 'heal');
  ok('Your numbers gives the total and the filled-in sentence', t.head === LO.skillCalc(u, A.heal, 'heal').total + ' healing' && t.says.includes(String(LO.skillCalc(u, A.heal, 'heal').total))); }
ok('resolving a resolved skill for another unit reads the data again', (() => { const a = unit('cleric', 50), b = unit('cleric', 1); return LO.resolve(b, LO.resolve(a, A.warding_chant)).fx.shield === LO.resolve(b, A.warding_chant).fx.shield; })());

// ---- falls, collisions, gear and passive amounts ----
ok('a one-level fall costs 8% of max HP, a collision 8%', LO.fallDmg({ max: 100 }, 1) === 8 && LO.collisionDmg({ max: 200 }) === 16);
{ const t = { on: 'onHit', if: { damageAtLeast: { hp: 0.2 } }, effects: [{ type: 'damage', amount: { x: 0.25, stat: 'physical' } }, { type: 'applyStatus', status: 'regen', payload: [3, { pct: 5 }] }, { type: 'gainMana', amount: 2 }] };
  const lo = LO.wornTrigger({ pa: 12, ma: 5, hpMax: 40 }, t), hi = LO.wornTrigger({ pa: 52, ma: 5, hpMax: 180 }, t);
  ok('gear amounts are the stated share of the stat', lo.effects[0].amount === 3 && hi.effects[0].amount === 13);
  ok('gear thresholds are a share of max HP', lo.if.damageAtLeast === 8 && hi.if.damageAtLeast === 36);
  ok('plain numbers such as mana stay as written', hi.effects[2].amount === 2);
  const unitT = { st: {}, max: 200 }; LO.addDot(unitT, 'regen', hi.effects[1].payload, null, null);
  ok('gear regeneration is a share of the receiver\'s max HP', unitT.st.regen.inst[0].d === 10);
  ok('the written trigger is not changed', t.effects[0].amount.x === 0.25); }

// ---- gear and passive amounts are stated shares, and the text matches the data ----
{ const bad = [], all = [...Object.entries(D.passives), ...Object.entries(D.gear).filter(([i, g]) => g.triggers)];
  const shares = [], walk = (v, out) => { if (!v || typeof v !== 'object') return; if (typeof v.x === 'number' || typeof v.hp === 'number' || typeof v.pct === 'number') { out.push(v); return; } for (const k in v) walk(v[k], out); };
  for (const [id, X] of all) { const out = []; walk(X.triggers, out); const text = X.effect || X.desc || '';
    for (const v of out) { const n = Math.round(Math.abs(v.pct !== undefined ? v.pct : v.x !== undefined ? v.x * 100 : v.hp * 100)), want = n + '% ' + (v.x !== undefined ? (v.stat === 'magic' ? 'Magic' : 'Physical') : ''); if (!text.includes(want.trim()) || (v.x === undefined && !text.includes(n + '% of'))) bad.push(id + ' ' + want + ' | ' + text); }
    const flat = []; (function f(t) { for (const e of t || []) { for (const k of ['amount', 'flat', 'max']) if (typeof e[k] === 'number' && ['damage', 'heal', 'shield', 'modifyDamage'].includes(e.type)) flat.push(id); if (e.effects) f(e.effects); } })([].concat(X.triggers || []));
    if (flat.length || X.powerMods || X.painPower) bad.push(id + ' still has a flat amount'); }
  ok('every gear and passive amount is a share the text states' + (bad.length ? ': ' + bad.slice(0, 6).join('; ') : ''), bad.length === 0); }
{ const LO2 = LO, war = LO2.derive('warrior', { MainHand: 'iron_sword' }, ['arcane_arrow'], null, 1), plain = LO2.derive('warrior', { MainHand: 'iron_sword' }, [], null, 1);
  ok('Arcane Arrow adds flat Magic', Math.abs(war.ma - plain.ma - 0.4) < 0.01);
  const a = LO2.derive('monk', { MainHand: 'wraps' }, [], null, 1), b = LO2.derive('monk', {}, [], null, 1), c = LO2.derive('warrior', { MainHand: 'iron_sword' }, ['martial_arts'], null, 1);
  ok('Martial Arts counts for bare hands and hand wraps only', b.pa === D.classes.monk.pa + 3 && a.crit === 6 && b.crit === 6 && c.pa === plain.pa && c.crit === plain.crit);
  const t = LO2.wornTrigger(war, [].concat(D.passives.counterstrike.triggers)[0]);
  ok('a trigger works out its share for the wearer', t.effects[0].amount === Math.round(0.25 * war.pa) && LO2.yourText(war, D.passives.counterstrike.desc).includes(t.effects[0].amount + ' (25% Physical)')); }

console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exitCode = fails ? 1 : 0;
