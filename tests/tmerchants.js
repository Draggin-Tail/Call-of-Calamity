// Traveling merchants (design/shops_and_merchants.md, phase 2): word of a caravan, when it comes and goes, its goods and prices, the road, the merchants' uniques, saves.
// Run: cd tests && node tmerchants.js | grep -v ^PASS
let fails = 0; const ok = (n, c, info) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c || info === undefined ? '' : '  [' + JSON.stringify(info) + ']')); if (!c) fails++; };
const w = require(process.env.LD || './real_ld.js')(), C = w.GAME_CAMPAIGN, S = w.GAME_SAVE, D = w.GAME_DATA, G = D.gear, T = D.gearTiers, LO = w.GAME_LOADOUT, TR = w.GAME_TRIGGERS, M = C.MERCHANTS;
C.HUNT_ODDS = 0; ['beast', 'cart', 'map', 'dead'].forEach(k => { C.FINDS[k].odds = 0; }); C.attackTick = () => {};
const fresh = (lv, race) => { const st = C.newGame({ race: race || 'human', name: 'T' }); st.world.flags.guide_off = 1; st.world.rbNext = 1e9; st.world.day = 20; st.inventory.gold = 99999; st.roster.forEach(u => u.level = lv || 8); Object.keys(C.NODES).forEach(id => C.discover(st, id)); return st; };
const zero = () => 0, inns = Object.keys(C.NODES).filter(id => C.hasTavern(id) && !C.NODES[id].hidden && C.NODES[id].region === 'human');
ok('the data checks pass', !C.validateMerchants().length && !C.validate().length && !TR.validate(D).filter(m => /^gear /.test(m)).length, C.validateMerchants());
// ---- word of it ----
const tell = (st, at) => { st.world.location = at; return C.huntRumour(st, zero); }, told = [], bad = [];
for (const at of inns) for (let salt = 1; salt < 9; salt++) { const st = fresh(); st.world.tvSalt = salt * 777; const r = tell(st, at), c = st.world.merch.cur; if (!r) { bad.push(['silent', at]); continue; } told.push(c); const t = r.lines[0].text;
  if (/[{}]|undefined/.test(t) || !t.includes(C.NODES[c.at].name) || c.at === at || C.NODES[c.at].region !== 'human' || c.from <= 20 + 1 || c.from > 20 + 10 || c.until !== c.from + 3 || st.world.merch.next < 30 || st.world.merch.next > 34) bad.push([at, c, t]); }
ok('every human tavern can tell of one, at a real place within reach, with days to spare (' + told.length + ')', !bad.length, bad.slice(0, 3));
ok('all three kinds of merchant come', new Set(told.map(c => c.style)).size === 3);
{ const q = told.filter(c => c.uq).length / told.length; ok('about one in five has a unique (' + Math.round(q * 100) + '%)', q > 0.12 && q < 0.28); }
{ const st = fresh(); st.world.day = 5; ok('none in the first days', tell(st, inns[0]) === null); st.world.day = 6; ok('...then yes', !!tell(st, inns[0])); ok('one at a time', tell(st, inns[1]) === null);
  const c = st.world.merch.cur, next = st.world.merch.next; S.advanceDay(st, c.until - st.world.day + 1); ok('it leaves in the end', !st.world.merch.cur && !C.findList(st).length);
  st.world.day = next - 1; ok('quiet until 10 to 14 days after the last word', tell(st, inns[0]) === null); st.world.day = next; ok('...and a different kind next', !!tell(st, inns[0]) && st.world.merch.cur.style !== c.style); }
{ const st = fresh(); st.factions.standing.crown = st.factions.standing.syndicate = st.factions.standing.synod = st.factions.standing.broken_banner = -900; tell(st, inns[0]); const c = st.world.merch && st.world.merch.cur; ok('never at a place that is closed to you', !c || !['crown', 'syndicate', 'synod', 'broken_banner'].includes(C.factionOwner(st, c.at)), c); }
// ---- at the place ----
const come = (st, over) => { tell(st, inns[0]); const c = Object.assign(st.world.merch.cur, over || {}); st.world.location = c.at; st.world.day = c.from; return c; };
{ const st = fresh(20), c = come(st); st.world.day = c.from - 2; ok('nothing for sale before it comes, but the place says when', C.merchantView(st) === null && /in two days/.test(C.caravanAt(st, c.at).text) && !C.caravanAt(st, c.at).open, C.caravanAt(st, c.at));
  ok('the Journal has it, with the place', C.findList(st).some(f => f.at === c.at && /in two days/.test(f.time)), C.findList(st));
  st.world.day = c.from; const v = C.merchantView(st); ok('it opens the day it comes', !!v && !v.road && C.caravanAt(st, c.at).open); st.world.location = inns.find(x => x !== c.at); ok('only where it is', C.merchantView(st) === null);
  st.world.location = c.at; const again = JSON.parse(JSON.stringify(st)); delete again.world.merch.cur.stock; ok('a reload does not change the goods', JSON.stringify(C.merchantView(again).items) === JSON.stringify(C.merchantView(st).items));
  st.world.day = c.until; ok('the last day says so', /tonight/.test(C.merchantView(st).leaves)); st.world.day = c.until + 1; ok('gone the day after', C.merchantView(st) === null); }
{ const off = []; let n = 0; for (const lv of [1, 5, 9, 14, 20, 28, 33, 41]) for (const style of ['smith', 'outfitter', 'arcanum']) for (let k = 0; k < 6; k++) { const st = fresh(lv); st.world.tvSalt = 31 * k + lv; const c = come(st, { style, uq: null }), v = C.merchantView(st), band = T.tierForLevel(lv); n++;
    const it = v.items.map(x => x.id), acc = it.filter(i => G[i].slot === 'Accessory');
    if (it.length !== 5 || new Set(it).size !== 5 || !it.every(i => C.shopStyle(i) === style && T.tierOfItem(i) === band + 1) || acc.length > 1 || v.items.some(x => x.price !== Math.round(G[x.id].price * 1.25 / 5) * 5)) off.push([lv, style, v.items]);
    if (!it.some(i => st.roster.some(u => LO.canEquip(u.primary, i, u.passives)))) off.push(['nobody can use it', lv, style, it]); }
  ok('five pieces of its own style, all one tier above the party\'s, at 25% over, with something the party can use (' + n + ')', !off.length, off.slice(0, 2)); }
{ const st = fresh(50); come(st); ok('at the top tier it sells the top tier, never tier 11', C.merchantView(st).items.every(x => G[x.id].unique || T.tierOfItem(x.id) === 10)); }
{ const st = fresh(8), c = come(st, { uq: null }), x = C.merchantView(st).items[0]; st.inventory.gold = x.price - 1; ok('no gold, no sale', !C.merchantBuy(st, x.id).ok); st.inventory.gold = x.price; const r = C.merchantBuy(st, x.id);
  ok('buying takes the gold, gives the piece and empties the hook', r.ok && st.inventory.gold === 0 && st.inventory.items[x.id] === 1 && !C.merchantView(st).items.some(i => i.id === x.id) && !C.merchantBuy(st, x.id).ok); }
// ---- the road ----
{ const seen = { n: 0, uq: 0, bad: [] }; for (let i = 0; i < 400; i++) { const st = fresh(12); st.world.tvSalt = i + 1; const t = C.makeTrader(st); st.world.wander = { kind: 'trader', trader: t }; const v = C.merchantView(st), plain = v.items.filter(x => !x.unique); seen.n++; if (plain.length < v.items.length) seen.uq++;
    if (plain.length !== 3 || !v.road || !plain.every(x => T.tierOfItem(x.id) === T.tierForLevel(12) + 1)) seen.bad.push(v.items); }
  ok('a wagon on the road has three pieces, one tier up, and now and then a unique (' + Math.round(100 * seen.uq / seen.n) + '%)', !seen.bad.length && seen.uq > 20 && seen.uq < 70, seen.bad[0]);
  const st = fresh(8); st.world.wander = { kind: 'trader', trader: { stock: ['iron_sword'], mult: 0.9 } }; const v = C.merchantView(st); ok('a trader from an older save still sells', v.items[0].price === 54 && C.traderBuy(st, 'iron_sword').ok); }
// ---- the uniques ----
{ const ids = Object.keys(G).filter(i => G[i].merchant); ok('six uniques, at tiers 2 to 10, two a style', ids.length === 54 && Object.keys(M.uniques).length === 6 && ['smith', 'outfitter', 'arcanum'].every(s => Object.values(M.uniques).filter(u => u.style === s).length === 2));
  ok('their numbers match their tier, and they are no shop\'s, no foe\'s and no other list\'s', ids.every(i => { const b = T.pureAt(M.uniques[G[i].merchant].base, G[i].equiv); return G[i].unique && !G[i].price && !G[i].tier && !G[i].base && G[i].armor === b.armor && JSON.stringify(G[i].statMods) === JSON.stringify(b.statMods) && !D.uniques[i]; }));
  const cls = Object.keys(D.classes).filter(c => D.classes[c].selectable); ok('each can be worn by at least 3 classes', Object.keys(M.uniques).every(u => cls.filter(c => LO.canEquip(c, u + '_m5', [])).length >= 3), Object.keys(M.uniques).map(u => [u, cls.filter(c => LO.canEquip(c, u + '_m5', [])).length]));
  const st = fresh(20), c = come(st, { style: 'smith', uq: 'hillbreaker' }), x = C.merchantView(st).items.find(i => i.unique), plain = G[T.tierItem('battle_axe', 6)].price; ok('it costs two and a half times a plain piece', x && x.id === 'hillbreaker_m6' && x.price === Math.round(plain * 2.5 / 5) * 5, x);
  C.rareNews(st); C.merchantBuy(st, x.id); ok('sold once a save, and shown as a rare find', st.world.merch.sold.hillbreaker === 1 && C.rareNews(st).includes('hillbreaker_m6'));
  let more = 0; for (let i = 0; i < 300; i++) { st.world.tvSalt = i + 1; st.world.merch.cur = null; if (C.makeTrader(st).stock.some(k => /^hillbreaker/.test(k))) more++; } ok('...never again', more === 0);
  const back = S.repair(JSON.parse(JSON.stringify(st))).state; ok('a save keeps it', back.inventory.items.hillbreaker_m6 === 1 && back.world.merch.sold.hillbreaker === 1); }
// the effects, through the trigger runner (a stand-in for the battle)
{ const run = (id, on, ctx, env) => { const log = [], e = Object.assign({ moved: false, high: 0, near: 0, used: 2 }, env), me = { n: 'Me', hp: 20, max: 40, st: {}, tf: {}, bf: {} };
    const A = { specsFor: (o, n) => TR.normalize(G[id]).filter(s => s.on === n).map((s, i) => ({ id: id + i, spec: s })), hpPct: () => 50, has: () => false, dist: () => 1, height: u => u === me ? e.high : 0, team: u => u.n === 'Me' ? 'P' : 'E', alive: () => true, unitsWithin: () => Array(e.near).fill({ n: 'Foe' }), usedCount: () => e.used, isOwnTurn: () => true, hasMoved: () => e.moved, tags: () => [], kind: () => 'dmg', flanking: () => false,
      limit: (o, i, k) => { const b = k === 'oncePerBattle' ? o.bf : o.tf; if (b[i]) return false; return b[i] = true; }, status: (s, t, n) => log.push(n + ' ' + t.n), stagger: t => log.push('stagger ' + t.n), cleanse: t => log.push('cleanse ' + t.n), gainMana: t => log.push('mana ' + t.n), warn: m => log.push('WARN ' + m), say() {} };
    ctx.forEach(c => TR.run(A, on, me, c)); return log.join(); }, foe = { n: 'Foe', st: {} };
  ok('Hillbreaker staggers from higher ground, once a turn', run('hillbreaker_m3', 'onHit', [{ victim: foe }, { victim: foe }], { high: 2 }) === 'stagger Foe' && run('hillbreaker_m3', 'onHit', [{ victim: foe }], {}) === '');
  const hit = near => { const c = { damage: 50, attacker: foe }; run('siege_cooks_lid_m3', 'onDamaged', [c], { near }); return c.damage; }; ok('Siege-Cook\'s Lid cuts damage among two enemies, not one', hit(2) === 40 && hit(1) === 50, [hit(2), hit(1)]);
  ok('Waykeeper\'s Bow slows only if you stood still', run('waykeepers_bow_m3', 'onHit', [{ victim: foe }, { victim: foe }]) === 'slow Foe' && run('waykeepers_bow_m3', 'onHit', [{ victim: foe }], { moved: true }) === '');
  ok('Smuggler\'s Coat hides you once a battle', run('smugglers_coat_m3', 'onBloodied', [{}, {}]) === 'vanish Me'); 
  const mana = run('saltglass_wand_m3', 'onAbilityUsed', [{}], { used: 1 }), mana2 = run('saltglass_wand_m3', 'onAbilityUsed', [{}, {}], {}); ok('Saltglass Wand pays on the second skill', mana === '' && !/WARN/.test(mana2) && mana2.split(',').length === 1 && mana2 !== '', [mana, mana2]);
  ok('Fortune-Teller\'s Veil lets a good status by and clears the first bad one', run('fortune_tellers_veil_m3', 'onStatusApplied', [{ status: 'haste' }, { status: 'slow' }, { status: 'slow' }]) === 'cleanse Me'); }
{ const st = fresh(); st.world.merch = { cur: { at: 'nowhere', style: 'smith' } }; const r = S.repair(JSON.parse(JSON.stringify(st))).state.world.merch; ok('a broken record is mended', r.cur === null && r.sold && r.seq === 0); const old = fresh(); delete old.world.merch; ok('an old save works', !!tell(S.repair(JSON.parse(JSON.stringify(old))).state, inns[0])); }
console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
