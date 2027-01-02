// The parts model (phase 1): tags, elements, defence, gear, weapon needs, old saves, and level-1 numbers.
// Run: cd tests && node tparts.js | grep -v ^PASS
let fails = 0; const ok = (n, c) => { console.log((c ? 'PASS ' : 'FAIL ') + n); if (!c) fails++; };
const list = (n, bad) => ok(n + (bad.length ? ': ' + bad.slice(0, 12).join(', ') : ''), !bad.length);
const w = require('./real_ld.js')(); const D = w.GAME_DATA, LO = w.GAME_LOADOUT, S = w.GAME_SAVE, A = D.abilities, G = D.gear, T = D.gearTiers;
const ids = Object.keys(A), EL = LO.ELEMENTS, CLS = Object.keys(D.classes), SEL = CLS.filter(c => D.classes[c].selectable !== false);
const unit = (cls, gear) => { const d = LO.derive(cls, gear || D.classes[cls].gear || {}, []); d.mods = { power: d.power, coefs: d.coefs }; return d; };

// ---- tags and parts ----
list('every skill has a physical or a magic tag (map-object actions aside: pick up, put down, the winch, work)', ids.filter(i => !(A[i].pickup || A[i].putdown || A[i].winch || A[i].work) && (!A[i].tags || !A[i].tags.some(t => t === 'physical' || t === 'magic'))));
list('every elemental part has its element tag', ids.filter(i => (A[i].parts || []).some(p => p.element && !A[i].tags.includes(p.element))));
list('every part has a matching stat tag, a known stat and element and a positive coefficient', ids.filter(i => (A[i].parts || []).some(p => !['physical', 'magic'].includes(p.stat) || !A[i].tags.includes(p.stat) || (p.element && !EL.includes(p.element)) || !(p.k > 0))));
list('a skill with a Weapon part has the weapon tag', ids.filter(i => (A[i].parts || []).some(p => p.weapon) && !A[i].tags.includes('weapon')));
list('no ability still carries the old base power', ids.filter(i => A[i].p !== undefined || A[i].wm !== undefined));
list('no old element names are left in tags', ids.filter(i => A[i].tags.some(t => ['frost', 'lightning', 'shadow', 'mind', 'death', 'decay'].includes(t))));

// ---- level 1 numbers match the snapshot ----
// parts_level1.json was retaken after Phase 4's skill groups (Bard, Warlord, Bulwark; then Archer, Marksman, Tracker; then Cleric, Druid, Shaman; then Wizard, Enchanter, Necromancer; then Warrior, Berserker, Sentinel; then Monk, Rogue, Ascetic, Zen Archer, Assassin, Shadowmage; then Paladin, Inquisitor, Shadowknight, Blood Knight, Stormcaller, Songweaver). Retaken again for the Phase 5 Speed trades (seven classes), and for the Archer's and Spellbow's innate passives (2026-12-22: Sharpshooter, Arcane Arrow), and for balance pass 1 after the class overhaul (2026-12-23) Retake it only when level-1 numbers are meant to change.
{ const was = require('./parts_level1.json'), bad = []; let n = 0;
  for (const c in was) { const u = unit(c); for (const a in was[c]) { const id = a.startsWith('atk_') ? u.attackId : a, s = LO.skillCalc(u, A[id], id); n++; if (!s || s.total !== was[c][a]) bad.push(c + ' ' + a + ' ' + was[c][a] + '->' + (s && s.total)); } }
  list('level 1 with default gear: all ' + n + ' damage, heal and shield numbers match the snapshot', bad); }

// ---- class pass (phase 3) ----
list('no playable class overrides its weapon\'s Attack coefficient', SEL.filter(c => D.classes[c].attackK !== undefined));
ok('two classes with the same weapon family hit with the same coefficient', LO.attackK(unit('warrior').wpn) === LO.attackK(unit('squire').wpn) && unit('warrior').coefs.attack === undefined && unit('squire').coefs.attack === undefined);
{ const avg = t => { const x = SEL.filter(c => D.classes[c].tier === t); return x.reduce((a, c) => a + D.classes[c].pa + D.classes[c].ma, 0) / x.length; };
  ok('higher class tiers have a bigger Physical + Magic total on average', avg(1) < avg(2) && avg(2) < avg(3)); }

// ---- defence ----
{ const t = (o) => Object.assign({ armor: 40, res: 20, elemRes: { fire: 30, cold: -100 }, st: {}, hp: 50, max: 50 }, o);
  const phys = { stat: 'physical' }, magic = { stat: 'magic' }, fire = { stat: 'magic', element: 'fire' };
  ok('a physical part meets Armor', LO.partPct(null, t(), phys) === 40);
  ok('an untyped magic part meets general Resist', LO.partPct(null, t(), magic) === 20);
  ok('an elemental part meets Resist plus the element, up to 60', LO.partPct(null, t(), fire) === 50 && LO.partPct(null, t({ res: 50 }), fire) === 60);
  ok('Resist stops at -50', LO.partPct(null, t(), { stat: 'magic', element: 'cold' }) === -50);
  ok('a weakness raises the damage', LO.applyPct(10, -50) === 15);
  ok('immune takes nothing and absorb heals', LO.applyPct(10, LO.partPct(null, t({ immune: ['fire'] }), fire)) === 0 && LO.applyPct(10, LO.partPct(null, t({ absorb: ['fire'] }), fire)) === -10);
  const names = { scorched: 'fire', frostbite: 'cold', shock: 'electric', condemn: 'holy', gloom: 'dark', sickened: 'poison', spores: 'nature', unraveled: 'arcane' };
  list('the eight resist statuses take 10 Resist a stack, up to 4', Object.entries(names).filter(([k, e]) => { const s = D.combatRules.statuses[k], v = t({ res: 40, elemRes: {} }); if (!s) return true; v.st[k] = 2; v.stk = { [k]: 4 }; return !(s.stackable === 4 && LO.resistPct(v, e) === 0 && LO.resistPct(v, null) === 40); }).map(x => x[0]));
  ok('Bleed meets Armor, Poison and Burn their Resist', LO.dotDefence(t(), 'bleed', 10) === 6 && LO.dotDefence(t(), 'poison', 10) === 8 && LO.dotDefence(t(), 'burn', 10) === 5);
  const two = { k: 'dmg', parts: [{ stat: 'physical', k: 1 }, { stat: 'magic', k: 1, element: 'fire' }], tags: [] };
  ok('a two-part hit weighs each part\'s defence by its size', LO.mitigationPct({ pa: 10, ma: 10 }, t(), two) === 45 && LO.mitigationPct({ pa: 30, ma: 10 }, t(), two) === 42.5);
  ok('pierce skips both', LO.mitigationPct({ pa: 10, ma: 10 }, t(), Object.assign({ ignore: 1 }, two)) === 0); }

// ---- gear ----
const weapons = Object.keys(G).filter(i => G[i].weapon);
list('every weapon gives Physical or Magic', weapons.filter(i => !(G[i].paBonus > 0 || G[i].maBonus > 0)));
list('every weapon has an Attack made of Weapon parts', weapons.filter(i => { const a = A['atk_' + i]; return !a || !a.parts.length || !a.parts.every(p => p.weapon) || a.r !== (G[i].weapon.charge || G[i].weapon.r || 1); }));
{ const pure = { runeblade: 'iron_sword', scepter: null, flamberge: 'greatsword', hand_axe: null };
  ok('a hybrid Attack is half Physical, half Magic', (() => { const p = A.atk_runeblade.parts; return p.length === 2 && p[0].stat === 'physical' && p[1].stat === 'magic' && p[0].k === p[1].k; })());
  const sum = i => (G[i].paBonus || 0) + (G[i].maBonus || 0);
  ok('a hybrid line gives 60% of its family in each stat', ['paBonus', 'maBonus'].every(k => Math.abs(G.runeblade[k] - 0.6 * sum(pure.runeblade)) < 1e-9 && Math.abs(G.spellcleaver[k] - 0.6 * sum(pure.flamberge)) < 1e-9));
  ok('an axe is about 5% over the sword or two-hander', Math.abs(sum('hand_axe') / sum('iron_sword') - 1.05) < 0.01 && Math.abs(sum('battle_axe') / sum('greatsword') - 1.05) < 0.01); }
list('item names are used once', Object.values(G).filter(g => !(g.merchant && g.equiv > 2)).map(g => g.name).filter((n, i, a) => a.indexOf(n) !== i));
list('every tier of the axes and hybrids exists', ['hand_axe', 'battle_axe', 'runeblade', 'totem', 'battle_codex'].filter(i => !Object.keys(G).includes(T.tierItem(i, 10)) || T.tierItem(i, 10) === i));
{ const bad = [];
  for (const c of ['monk', 'ascetic']) for (const i of weapons) if (G[i].weapon.family !== 'fist' && LO.canEquip(c, i, Object.keys(D.passives))) bad.push(c + ' ' + i);
  list('the Monk and Ascetic wield fist weapons or nothing, whatever their passives', bad); }
ok('the Ranger takes the one-handed axe only', LO.canEquip('ranger', 'hand_axe', []) && !LO.canEquip('ranger', 'battle_axe', []));

// ---- skills that need a weapon ----
list('needs name a weapon family, a shield or melee', ids.filter(i => (A[i].needs || []).some(n => n !== 'shield' && n !== 'melee' && !weapons.some(x => G[x].weapon.family === n))));
{ const bad = [];
  for (const c of SEL) { const u = unit(c); for (const a of D.classes[c].ab) if (LO.weaponBlocked(u, A[a])) bad.push(c + ' ' + a); }
  list('every class can use its own skills with its starting gear', bad); }
{ const C = w.GAME_CAMPAIGN, bad = [];
  for (let n = 0; n < 20; n++) { const kit = C.rollKit({ primary: SEL[n % SEL.length], gear: LO.defaultGear(SEL[n % SEL.length]) }, 20, {}); if (!kit || !kit.secondary) continue;
    const d = LO.derive(kit.primary, LO.defaultGear(kit.primary), []); kit.secSkills.forEach(a => { if (LO.weaponBlocked(d, A[a])) bad.push(kit.primary + ' ' + a); }); }
  list('enemy kits take no secondary skill their weapon refuses', bad); }
ok('a Monk skill is refused with a sword and allowed bare-handed', LO.weaponBlocked(unit('warrior'), A.palm) !== '' && LO.weaponBlocked(unit('monk', {}), A.palm) === '');

// ---- mana and reach ----
ok('every ability with an AP cost has its own mana cost', Object.values(A).filter(a => !a.isAttack && a.c > 0).every(a => Number.isFinite(a.m) && a.m >= 0 && LO.manaCost(a) === a.m));
ok('basic Attacks cost no mana', ids.filter(i => A[i].isAttack).every(i => LO.manaCost(A[i]) === 0));
ok('shot skills take the bow\'s reach', ['rapid_fire', 'snipe', 'hunt_shot', 'shortbow'].every(i => LO.resolve(LO.derive('archer', D.classes.archer.gear || {}, []), A[i]).r === 5) && A.bombardment.r === 6);

// ---- old saves ----
{ const st = { v: S.VERSION, inventory: { gold: 0, items: {} }, roster: [{ id: 'u1', primary: 'monk', gear: { MainHand: 'oak_staff' in G ? 'oak_staff' : weapons.find(i => G[i].weapon.family === 'staff') }, passives: [] }], party: ['u1'] };
  const had = st.roster[0].gear.MainHand, r = S.repair(st);
  ok('an old save\'s Monk with a staff hands it back to the stash', !r.state.roster[0].gear.MainHand && r.state.inventory.items[had] === 1);
  ok('and says so', r.fixes.some(f => /moved to the stash/.test(f)));
  ok('repairing twice adds nothing', S.repair(r.state).state.inventory.items[had] === 1); }
console.log(fails ? fails + ' FAILED' : 'ALL PASS');
