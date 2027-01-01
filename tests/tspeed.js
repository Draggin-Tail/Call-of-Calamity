// Phase 5, Speed: the class role pass and its trades, heavy armour, Tower Shield ranged cover, the one-grade Swift Charm.
// Run: cd tests && node tspeed.js | grep -v ^PASS
let fails = 0; const ok = (n, c) => { console.log((c ? 'PASS ' : 'FAIL ') + n); if (!c) fails++; };
const w = require('./real_ld.js')(); const D = w.GAME_DATA, LO = w.GAME_LOADOUT, C = w.GAME_CAMPAIGN, S = w.GAME_SAVE, T = D.gearTiers, G = D.gear, A = D.abilities;
const unit = (c, gear, race) => LO.derive(c, gear || LO.defaultGear(c), [], race, 1);
const WANT = { sentinel: [8, 55, 4, 12, 24], shadowknight: [8, 47, 12, 8, 24], warlord: [8, 48, 12, 5, 24], blood_knight: [8, 42, 15, 3, 18], monk: [11, 37, 11, 5, 18], ascetic: [11, 46, 10, 9, 22], shadowmage: [9, 38, 9, 8, 26] };
for (const c in WANT) { const k = D.classes[c], u = unit(c, {}), got = [k.spd, k.hp, k.pa, k.ma, u.manaMax]; ok(c + ' Speed, HP, Physical, Magic, mana ' + got.join('/'), got.join() === WANT[c].join()); }
ok('a class pool grows with level like the arch pools', LO.derive('shadowmage', {}, [], undefined, 50).manaMax === 52);
const sp = (c, gear) => D.classes[c].spd + unit(c, gear).stat.spd;
ok('plate body is -1 Speed at every tier, the helm 0', [1, 4, 7].every(t => G[T.tierItem('plate_armor', t)].statMods.spd === -1 && !G[T.tierItem('plate_helm', t)].statMods.spd) && /-1 Speed/.test(G.plate_armor.desc) && /-1 Speed/.test(G.t4_plate_armor.desc));
ok('starting-gear Speed: warrior 7, Rune Guard 7, blood knight 7, bulwark 6', sp('warrior') === 7 && sp('sentinel') === 7 && sp('blood_knight') === 7 && sp('bulwark') === 6);
const bul = unit('bulwark'), rnd = unit('warrior');
ok('the Tower Shield gives 15% ranged cover at every tier, other shields none', bul.rangedReduce === 15 && unit('bulwark', { OffHand: 't7_tower_shield' }).rangedReduce === 15 && !rnd.rangedReduce && /ranged attacks/.test(G.tower_shield.desc) && /ranged attacks/.test(G.t7_tower_shield.desc));
const race = Object.keys(D.races).find(r => D.races[r].rangedReduce);
ok('cover stacks with a race\'s own (10% and 15% make 23.5%)', unit('bulwark', undefined, race).rangedReduce === 23.5);
{ const att = Object.assign(unit('archer'), { st: {}, mods: { power: {}, coefs: {} } }), tgt = o => Object.assign({ armor: 40, res: 0, elemRes: {}, st: {}, hp: 50, max: 50 }, o);
  const bow = A[att.attackId], melee = A[unit('warrior').attackId], pct = (a, t) => LO.mitigationPct(att, t, a);
  ok('cover cuts a bow shot and leaves a melee swing', Math.abs(pct(bow, tgt({ rangedReduce: 15 })) - 49) < 0.01 && pct(bow, tgt({})) === 40 && pct(melee, tgt({ rangedReduce: 15 })) === pct(melee, tgt({}))); }
ok('the Swift Charm has one grade', !Object.keys(G).some(i => /^t\d_swift_charm$/.test(i)) && [1, 3, 7].every(t => T.tierItem('swift_charm', t) === 'swift_charm'));
{ const shops = Object.keys(C.NODES).filter(i => C.NODES[i].shop && C.NODES[i].shop.includes('swift_charm'));
  const stock = lv => { let n = 0; for (let day = 1; day < 60; day += 4) { const st = C.newGame({ race: 'human' }); st.world.day = day; st.roster.forEach(u => u.level = lv); if (C.SHOPS) ['crown', 'syndicate', 'synod', 'ironbound', 'anvil', 'ivory', 'canopy', 'blood_iron', 'mire_born', 'bilge_rats', 'broken_banner'].forEach(f => { st.world.shops.un[f] = { outfitter: 10 }; }); for (const id of shops) { st.world.location = id; const sv = C.nodeServices(st, id); if (sv && sv.shop) { if (sv.shop.stock.includes('swift_charm')) n++; if (lv < 15 && (sv.shop.notes || []).some(x => (x.out || x.pedlar) === 'swift_charm')) return -1; } } } return n; };
  ok('no shop sells it below level 15 (' + shops.length + ' shops list it)', shops.length > 0 && stock(14) === 0);
  ok('shops that have unlocked it sell it from level 15', stock(15) > 0); }
ok('no first-clear reward below tier 3 gives it', !Object.values(C.DUNGEONS).some(d => d.first && d.first.items && d.first.items.swift_charm && T.tierForLevel(d.rec) < 3));
{ const st = C.newGame({ race: 'human' }); st.inventory.items.swift_charm = 1; st.inventory.items.t5_swift_charm = 2; st.roster[0].gear = Object.assign({}, st.roster[0].gear, { Accessory: 't3_swift_charm' });
  const r = S.repair(JSON.parse(JSON.stringify(st))).state;
  ok('old saves: higher grades become the one charm, in the stash and when worn', r.inventory.items.swift_charm === 3 && !r.inventory.items.t5_swift_charm && r.roster[0].gear.Accessory === 'swift_charm'); }
ok('uniques built on plate and the Tower Shield carry the changes', G.keep_wardens_plate.statMods.spd === -1 && G.thornmail.statMods.spd === -1 && G.bannerets_rampart.rangedReduce === 15 && /ranged attacks/.test(G.bannerets_rampart.desc));
console.log(fails ? fails + ' FAILED' : 'ALL PASS');
