// Ten gear tiers (design/gear_tiers_11.md): ladder names, the x8 gear curve, armour tables, hybrid lines and hybrid tiers, old saves.
// Run: cd tests && node tgear.js | grep -v ^PASS
let fails = 0; const ok = (n, c) => { console.log((c ? 'PASS ' : 'FAIL ') + n); if (!c) fails++; };
const w = require('./real_ld.js')(); const D = w.GAME_DATA, LO = w.GAME_LOADOUT, C = w.GAME_CAMPAIGN, S = w.GAME_SAVE, T = D.gearTiers, G = D.gear;
const close = (a, b) => Math.abs(a - b) < 0.06, it = (b, t) => G[T.tierItem(b, t)];
const row = (b, k, want) => want.every((v, i) => close(it(b, i + 1)[k], v));
ok('sword Physical by tier', row('iron_sword', 'paBonus', [4, 6.3, 9.1, 12, 14.9, 17.7, 20.6, 23.4, 26.3, 29.1]));
ok('greatsword Physical by tier', row('greatsword', 'paBonus', [6, 9.4, 13.7, 18, 22.3, 26.6, 30.9, 35.1, 39.4, 43.7]));
ok('staff Magic by tier', row('staff_fire', 'maBonus', [4, 6.3, 9.1, 12, 14.9, 17.7, 20.6, 23.4, 26.3, 29.1]));
ok('plate chest armor, Resist, HP', [[1, 24, 7, 15], [4, 26, 8, 80], [10, 29, 9, 219]].every(([t, a, r, h]) => { const x = it('plate_armor', t); return x.armor === a && x.res === r && x.statMods.hp === h && x.statMods.spd === -1; }));
ok('leather chest armor, Resist, HP, mana', [[1, 12, 9, 7, 2], [10, 17, 11, 136, 4]].every(([t, a, r, h, m]) => { const x = it('chain_hauberk', t); return x.armor === a && x.res === r && x.statMods.hp === h && x.statMods.mana === m; }));
ok('creatures and summons make up in HP for the armour they lack; classes and map objects do not', LO.bareHp('dire_wolf', 1) === 1 && close(LO.bareHp('dire_wolf', 45), 1.875) && close(LO.bareHp('skeleton', 50), 1.875) && LO.bareHp('warrior', 45) === 1 && LO.bareHp('prop_object', 45) === 1);
ok('the guided first fight is softer than other fights', C.GUIDE_FOES.enc({}).ease.hp < C.EASE.foe.hp);
ok('names by weapon type and by material', it('iron_sword', 1).name === 'Shortsword' && it('iron_sword', 10).name === 'Conquest Sword' && it('wand_cold', 3).name === 'Frost Bone Wand' && it('wraps', 5).name === 'Silk Wraps' &&
  it('chain_hauberk', 10).name === 'Dragonscale Jerkin' && it('chain_coif', 1).name === 'Rawhide Cap' && it('plate_armor', 1).name === 'Bronze Plate Armor' && it('warding_totem', 10).name === 'Worldwood Warding Totem');
{ const names = Object.values(G).filter(g => !(g.merchant && g.equiv > 2)).map(g => g.name), twice = names.filter((n, i) => names.indexOf(n) !== i); ok('item names are used once ' + twice.join(), !twice.length); }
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
// ---- tier 11: the elemental pieces ----
{ const E = T.elite, ids = T.eliteIds, t11 = (el, b) => G['t11_' + el + '_' + b];
  ok('tier 11: every weapon, armour and off hand in all eight elements, wands and staffs in their own (' + ids.length + ' items)', ids.length > 150 && Object.keys(G).filter(i => G[i].tier === 1 && !G[i].token && G[i].slot !== 'Accessory').every(b => /^(wand|staff)_/.test(b) ? !!G['t11_' + b] : E.elements.every(e => !!t11(e, b))));
  ok('tier 11 names are element material plus the tier 10 name', t11('cold', 'iron_sword').name === 'Cobalt Conquest Sword' && t11('cold', 'longbow').name === 'Frostbark Gothic Bow' && G.t11_wand_cold.name === 'Frostbark Lich Wand' && t11('cold', 'chain_hauberk').name === 'Rimehide Jerkin');
  ok('tier 11 numbers: x8 weapons, armour +6, HP and mana', close(t11('fire', 'iron_sword').paBonus, 32) && close(t11('fire', 'iron_sword').weapon.elem.power, 6.4) && t11('fire', 'plate_armor').armor === 30 && t11('fire', 'plate_armor').statMods.hp === 243 && t11('fire', 'mystic_robe').statMods.mana === 12 && t11('fire', 'tome_focus').statMods.mana === 16);
  ok('tier 11 armour resists its element', t11('dark', 'plate_armor').elemRes.dark === 25 && t11('dark', 'plate_helm').elemRes.dark === 15 && t11('dark', 'buckler').elemRes.dark === 15 && /Dark Resist/.test(t11('dark', 'buckler').desc));
  ok('no shop, rarity roll or tierItem reaches tier 11', T.max === 10 && T.tierForLevel(50) === 10 && T.tierItem('iron_sword', 11) === 't10_iron_sword' && Object.values(C.NODES).every(n => !(n.shop || []).some(i => String(i).startsWith('t11_'))));
  const A = D.abilities, sword = LO.derive('squire', { MainHand: 't11_fire_iron_sword' }, []), u = Object.assign({ lvl: 50 }, sword), atk = LO.resolve(u, A[u.attackId]), rd = LO.weaponRider(u, atk);
  ok('a weapon hit carries the element', rd && rd.element === 'fire' && close(rd.power, 6.4) && !LO.weaponRider(LO.derive('squire', { MainHand: 't10_iron_sword' }, []), atk));
  const h = { nTurn: 1 };
  ok('the signature status lands once per target per turn', LO.signatureFx(u, h, 'fire', 5).burn[0] === 2 && LO.signatureFx(u, h, 'fire', 5) === null && !!LO.signatureFx(u, h, 'fire', 6));
  const r = { nTurn: 1 }; const a = LO.signatureFx(u, r, 'nature', 1); r.nTurn = 3; const b = LO.signatureFx(u, r, 'nature', 3); r.nTurn = 4; const c = LO.signatureFx(u, r, 'nature', 4);
  ok('Root only every third turn of the target', !!a && b === null && !!c);
  ok('all eight signature statuses exist', E.elements.every(e => D.combatRules.statuses[D.combatRules.weaponElements[e].status]));
}
// ---- tier 11 finds ----
{ const st = C.newGame({ race: 'human' }); const lv = n => st.party.forEach(id => { const u = st.roster.find(x => x.id === id); u.level = n; });
  C.ENCOUNTERS.wander = { name: 'x', map: Object.keys(D.maps)[0], rec: 50, enemyFaction: 'outlaws', enemies: [{ primary: 'squire' }], objective: { type: 'leader', leader: 0 }, reward: {} };
  st.world.wander = { kind: 'fight', at: st.world.location, to: st.world.location, enc: C.ENCOUNTERS.wander };
  lv(49); ok('nothing below level 50', C.eliteChance(st, 'wander', undefined, { won: true, kills: [] }) === null);
  lv(50); const p = C.eliteChance(st, 'wander', undefined, { won: true, kills: [] }), q = C.eliteChance(st, 'wander', undefined, { won: true, kills: [{ victim: 'e1', victimTeam: 'E' }] });
  ok('road fight 5%, 15% when the leader falls, nothing for a loss', p.chance === 0.05 && q.chance === 0.15 && C.eliteChance(st, 'wander', undefined, { won: false }) === null);
  const plot = Object.keys(C.DUNGEONS).find(k => C.DUNGEONS[k].plot), n = C.DUNGEONS[plot].floors.length;
  ok('a plot stronghold boss always gives one', C.eliteChance(st, 'dg_' + plot + '_' + n, undefined, { won: true }).chance === 1 && C.eliteChance(st, 'dg_' + plot + '_1', undefined, { won: true }) === null);
  let k = 0, n2 = 4000, x = 7; const rnd = () => { x = (x * 48271) % 2147483647; return x / 2147483647; }; const area = 'iceflow';
  for (let i = 0; i < n2; i++) { const id = C.elitePick(area, rnd); if (['cold', 'electric'].includes(G[id].element)) k++; }
  ok('the land favours two elements (' + Math.round(100 * k / n2) + '%)', k / n2 > 0.48 && k / n2 < 0.66);
}
console.log(fails ? fails + ' FAILED' : 'ALL PASS');
