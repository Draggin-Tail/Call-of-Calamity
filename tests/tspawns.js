// Rolled road and wild fights (data/spawns.js). Run: cd tests && node tspawns.js | grep -v ^PASS
let fails = 0; const ok = (n, c) => { console.log((c ? 'PASS ' : 'FAIL ') + n); if (!c) fails++; };
const w = require('./real_ld.js')(), C = w.GAME_CAMPAIGN, D = w.GAME_DATA;
let s = 7; const roll = () => { s = s * 48271 % 2147483647; return s / 2147483647; };
const sizes = {}; for (let i = 0; i < 4000; i++) { const n = C.squadSize(5, 10, roll) - 5; sizes[n] = (sizes[n] || 0) + 1; }
ok('a squad is from one under to one over your party', Object.keys(sizes).map(Number).sort((a, b) => a - b).join() === '-1,0,1');
ok('early on you are never outnumbered', Array.from({ length: 500 }, () => C.squadSize(3, 2, roll)).every(n => n <= 3));
const bad = [], mixes = new Set(); let rares = 0, total = 0;
for (const set of C.MONSTER_SETS.concat(C.FOE_SETS)) for (const to of (set.zones || ['elk_meadow'])) for (let i = 0; i < 30; i++) {
  const lv = Math.max(set.minLv, 6), size = 2 + i % 7, r = C.rollSquad({ kind: 'fight', set, enemies: set.enemies, to, region: (set.regions || ['crownlands'])[0], lv, size, roll, foeSets: null });
  total++; if (r.rare) rares++;
  if (r.enemies.length !== size) bad.push(set.id + ' size ' + r.enemies.length + '/' + size);
  if (r.enemies.some(e => !D.classes[e.primary] || D.classes[e.primary].boss)) bad.push(set.id + ' bad unit');
  if (!r.rare && r.enemies.filter(e => C.SPAWN.HEAVY.includes(e.primary)).length > Math.max(1, Math.floor(size / 3))) bad.push(set.id + ' heavies ' + size);
  if (set.id === 'm_wolves' && size === 4) mixes.add(r.enemies.map(e => e.primary).sort().join());
}
ok('every set rolls the asked size, with real creatures and no bosses, and few heavy ones', !bad.length); if (bad.length) console.log(bad.slice(0, 10));
ok('the same pack does not always turn up the same', mixes.size > 3);
{ // Dread creatures: the rare hard version of a kind (from C.SPAWN.dreadLevel)
  let n = 0, low = 0, odd = 0; const D = w.GAME_DATA, LO = w.GAME_LOADOUT, wolves = C.MONSTER_SETS.find(s => s.id === 'm_wolves');
  for (let i = 0; i < 3000; i++) { const lv = i % 2 ? 2 : 6, r = C.rollSquad({ kind: 'fight', set: wolves, enemies: wolves.enemies, to: wolves.zones[0], region: 'human', lv, size: 3, roll: Math.random }), d = r.enemies.filter(e => e.dread);
    if (d.length) { n++; if (lv < C.SPAWN.dreadLevel) low++; } if (d.length > 1 || !!d.length !== r.dread || (r.dread && !/^Dread /.test(r.rare))) odd++; }
  ok('a rare stronger version is a Dread creature: one a squad, and never at low level', n > 20 && !low && !odd);
  const k = LO.wildK('dire_wolf', 10), q = LO.wildK('dire_wolf', 10, 1); ok('wild creatures are stronger than their class numbers, Dread ones far more; people and summons are not', k.power > 1 && k.hp > 1 && q.power > 2 * k.power && !LO.wildK('warrior', 10) && !LO.wildK('skeleton', 10));
  ok('every creature met in the wild has its own strength', C.MONSTER_SETS.flatMap(s => s.enemies.map(e => e.primary)).concat(Object.keys(C.BEAST_HOMES)).every(c => D.classes[c].wild > 0));
  ok('a Dread creature pays more than any other rare find', C.squadPay(3, 'x', true) > C.squadPay(3, 'x')); }
ok('rare finds are uncommon', rares / total > 0.04 && rares / total < 0.14);
ok('a bigger or rarer squad pays more', C.squadPay(6, null) > C.squadPay(3, null) && C.squadPay(3, 'x') > C.squadPay(3, null));
// what reaches the field, through every wrapper (the easing trims other fights to your number; the gold and kits layers too)
const S = w.GAME_SAVE; let cur = null; w.GAME_SHELL = { state: () => cur };
const mk = (n, lv, lead) => { const st = cur = C.newGame({ name: 'T', race: 'human' }); st.world.flags.guide_off = 1; st.world.rbNext = 1e9; Object.keys(C.FIRST).forEach(z => C.firstClear(st, z));   // the zones' first-visit scenes are over, so the road rolls
 
  while (st.roster.length < n) { const u = JSON.parse(JSON.stringify(st.roster[0])); u.id = 'x' + st.roster.length; st.roster.push(u); } st.roster.length = n;
  st.roster.forEach((u, i) => { u.level = i ? lv : lead || lv; }); st.party = st.roster.map(u => u.id); return st; };
const field = (n, lv, lead, runs) => { const o = { over: {}, cut: 0, n: 0, rare: 0, rareLost: 0, lv: new Set(), small: 0, bad: [] };
  for (let i = 0; i < runs * 12 && o.n < runs; i++) { const st = mk(n, lv, lead), to = ['gallows_hill', 'elk_meadow', 'mist_trail'][i % 3]; st.world.day = 10 + i; st.world.calm = 9; const from = Object.keys(C.NODES[to].links)[0]; st.world.location = from;
    const r = C.rollWander(st, from, to, 1); if (!r || r.kind !== 'fight') continue; const e = r.enc, info = C.encounterBuilds('wander', null), lim = C.fightParty(st, e.map); o.n++;
    const d = info.builds.length - lim; o.over[d] = (o.over[d] || 0) + 1; if (info.builds.length !== e.enemies.length) o.cut++; if (!info.scatter || !e.foeSet && e.enemyFaction !== 'outlaws' && !C.PATROLS[e.enemyFaction]) o.bad.push(e.name);
    o.lv.add(e.rec); if (e.rare) { o.rare++; if (!info.builds.some(b => b.level === e.rec + 2)) o.rareLost++; } }
  return o; };
const a5 = field(5, 22, 0, 300); console.log('INFO five at level 22, foes against yours:', JSON.stringify(a5.over), 'rare', a5.rare);
ok('on the field: one under to one over, and one over does happen', Object.keys(a5.over).every(d => Math.abs(d) <= 1) && a5.over[1] > 40 && a5.n === 300);
ok('no rolled foe is trimmed away, rare ones included', !a5.cut && a5.rare > 5 && !a5.rareLost); ok('rolled fights start scattered and keep their foe set', !a5.bad.length); if (a5.bad.length) console.log(a5.bad.slice(0, 5));
const a3 = field(3, 2, 0, 120); ok('at level 2 nobody outnumbers three', a3.n === 120 && !a3.over[1] && !a3.cut);
const a1 = field(1, 1, 0, 60); ok('someone alone meets one foe', a1.n === 60 && Object.keys(a1.over).join() === '0');
const hi = field(3, 4, 12, 80); ok('road fights follow your highest level', [...hi.lv].every(l => l >= 11 && l <= 13));
{ const st = mk(3, 5); const rest = C.easeFight({ builds: [1, 2, 3, 4, 5].map(i => ({ id: i })) }, 3, 5); ok('other fights are still cut to your number', rest.builds.length === 3); }
{ const st = mk(3, 5); st.world.wander = { kind: 'event', choice: 'road_deserters', region: 'crownlands', from: 'bandit_ford', to: 'bandit_ford', day: 1 }; C.applyChoice(st, 'road_deserters', 'fight'); const e = st.world.wander.enc; ok('a scripted road fight is not rolled', !e.scatter && !e.over && !e.small && !e.rare); }
{ const st = cur = C.newGame({ race: 'human', name: 'T' }); st.world.flags.opening = 1; st.world.calm = 9; const g = C.rollWander(st, 'bandit_ford', C.GUIDE_ZONE, 1); ok('the guided first fight is not rolled', g && g.enc.guideFoes && !g.enc.scatter && !g.enc.over && g.enc.enemies.length === 3); }
{ const st = mk(3, 5), h = C.rollWander; let e = null; for (let i = 0; i < 400 && !e; i++) { st.world.day = 10 + i; st.world.wander = null; st.world.calm = 9; const r = h(st, 'lowmeadows', 'gallows_hill', 1); if (r && r.kind === 'fight') e = r.enc; } const back = JSON.parse(JSON.stringify(e)); ok('a rolled fight survives a save', back.scatter === e.scatter && back.enemies.length === e.enemies.length); }
console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
