// Ten gear tiers (design/gear_tiers_11.md): ladder names, the x8 gear curve, armour tables, hybrid lines and hybrid tiers, old saves.
// Run: cd tests && node tgear.js | grep -v ^PASS
let fails = 0; const ok = (n, c) => { console.log((c ? 'PASS ' : 'FAIL ') + n); if (!c) fails++; };
const w = require('./real_ld.js')(); const D = w.GAME_DATA, LO = w.GAME_LOADOUT, C = w.GAME_CAMPAIGN, S = w.GAME_SAVE, T = D.gearTiers, G = D.gear;
const close = (a, b) => Math.abs(a - b) < 0.06, it = (b, t) => G[T.tierItem(b, t)];
const row = (b, k, want) => want.every((v, i) => close(it(b, i + 1)[k], v));
ok('sword Physical by tier', row('iron_sword', 'paBonus', [4, 6.3, 9.1, 12, 14.9, 17.7, 20.6, 23.4, 26.3, 29.1]));
ok('greatsword Physical by tier', row('greatsword', 'paBonus', [6, 9.4, 13.7, 18, 22.3, 26.6, 30.9, 35.1, 39.4, 43.7]));
ok('staff Magic by tier', row('staff_fire', 'maBonus', [4, 6.3, 9.1, 12, 14.9, 17.7, 20.6, 23.4, 26.3, 29.1]));
ok('plate chest armor, Resist, HP', [[1, 24, 7, 4], [4, 26, 8, 12], [10, 29, 9, 29]].every(([t, a, r, h]) => { const x = it('plate_armor', t); return x.armor === a && x.res === r && x.statMods.hp === h && x.statMods.spd === -1; }));
ok('leather chest armor, Resist, HP, mana', [[1, 12, 9, 3, 2], [10, 17, 11, 22, 4]].every(([t, a, r, h, m]) => { const x = it('chain_hauberk', t); return x.armor === a && x.res === r && x.statMods.hp === h && x.statMods.mana === m; }));
ok('names by weapon type and by material', it('iron_sword', 1).name === 'Shortsword' && it('iron_sword', 10).name === 'Conquest Sword' && it('wand_cold', 3).name === 'Frost Bone Wand' && it('wraps', 5).name === 'Silk Wraps' &&
  it('chain_hauberk', 10).name === 'Dragonscale Jerkin' && it('chain_coif', 1).name === 'Rawhide Cap' && it('plate_armor', 1).name === 'Bronze Plate Armor' && it('warding_totem', 10).name === 'Worldwood Warding Totem');
{ const names = Object.values(G).map(g => g.name), twice = names.filter((n, i) => names.indexOf(n) !== i); ok('item names are used once ' + twice.join(), !twice.length); }
ok('every weapon and armour family has ten tiers', Object.keys(G).filter(i => G[i].tier === 1 && !G[i].token && G[i].slot !== 'Accessory').every(i => [2, 3, 4, 5, 6, 7, 8, 9, 10].every(t => G['t' + t + '_' + i])));
const LINES = { scepter: 'iron_mace', runeblade: 'iron_sword', hexblade: 'steel_dagger', warstaff: 'staff_fire', runebow: 'longbow', spellcleaver: 'greatsword' };
ok('six hybrid lines: 60% of the parent in both stats at every tier, perk kept', Object.entries(LINES).every(([l, p]) => [1, 5, 10].every(t => { const a = it(l, t), b = it(p, t), m = (b.paBonus || b.maBonus) * 0.6; return close(a.paBonus, m) && close(a.maBonus, m) && a.weapon.crit === b.weapon.crit && !a.hybridTier; })));
let n = 0; const bad = [];
for (const id in G) { const x = G[id]; if (!x.hybridTier) continue; n++; const main = x.weapon.magic || x.weapon.spell ? 'maBonus' : 'paBonus', other = main === 'paBonus' ? 'maBonus' : 'paBonus';
  if (Math.abs(x[other] - 0.25 * x[main]) > 0.002 || x.weapon.crit || x.weapon.ignoreArmor || x.weapon.critFlank || x.weapon.hybrid || /% crit|ignores/.test(x.desc)) bad.push(id); }
ok('hybrid tiers: full main stat plus 25%, no crit or armor ignore (' + n + ' items) ' + bad.slice(0, 5).join(), n > 30 && !bad.length);
ok('the old 50/50 names sit in their families', [['claws', 4, 'Talons'], ['wand_fire', 6, 'Ember Stylus'], ['lute', 5, 'Bladed Harp'], ['javelin', 4, 'Spirit Dart'], ['spear', 5, 'Trident'], ['crossbow', 3, 'Arbalest'],
  ['hand_crossbow', 9, 'Runesling'], ['katana', 8, 'Tachi'], ['maul', 4, 'Gavel'], ['battle_axe', 3, 'Labrys'], ['hand_axe', 8, 'Tomahawk'], ['halberd', 3, 'Scythe']].every(([b, t, nm]) => it(b, t).name === nm && it(b, t).hybridTier));
ok('uniques are built on the pure piece', Object.values(D.uniques).every(u => !u.hybridTier && !(u.weapon && u.maBonus && u.paBonus && !u.weapon.hybrid && u.weapon.family === 'spear')));
{ const st = C.newGame({ race: 'human' }); ok('a new save is already on the ten tiers', st.gearVer === T.VERSION);
  st.inventory.items.t2_iron_sword = 1; const keep = S.repair(JSON.parse(JSON.stringify(st))).state; ok('and is left alone on load', keep.inventory.items.t2_iron_sword === 1);
  delete st.gearVer;
  st.inventory.items = { t2_iron_sword: 1, t3_iron_sword: 2, t7_plate_armor: 1, t5_vigor_ring: 1, t3_swift_charm: 1, talons: 1, claws: 2, t4_flamberge: 1, t7_labrys: 1, runeblade: 1, oathbreaker: 1 };
  st.roster[0].gear = { MainHand: 't6_iron_sword', Body: 't4_chain_hauberk' };
  const r = S.repair(JSON.parse(JSON.stringify(st))).state, i = r.inventory.items;
  ok('old tiers 1 to 7 become 1, 2, 4, 5, 6, 8, 10', i.t2_iron_sword === 1 && i.t4_iron_sword === 2 && i.t10_plate_armor === 1 && r.roster[0].gear.MainHand === 't8_iron_sword' && r.roster[0].gear.Body === 't5_chain_hauberk');
  ok('accessory grades, the Swift Charm and the removed 50/50 weapons carry over ' + JSON.stringify(i), i.t7_vigor_ring === 1 && i.swift_charm === 1 && i.claws === 3 && i.t5_spellcleaver === 1 && i.t10_battle_axe === 1 && i.runeblade === 1 && i.oathbreaker === 1);
  const again = S.repair(JSON.parse(JSON.stringify(r))).state; ok('a second load changes nothing', JSON.stringify(again.inventory) === JSON.stringify(r.inventory) && JSON.stringify(again.roster[0].gear) === JSON.stringify(r.roster[0].gear)); }
console.log(fails ? fails + ' FAILED' : 'ALL PASS');
