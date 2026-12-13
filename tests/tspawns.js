// Rolled road and wild fights (data/spawns.js). Run: cd tests && node tspawns.js | grep -v ^PASS
let fails = 0; const ok = (n, c) => { console.log((c ? 'PASS ' : 'FAIL ') + n); if (!c) fails++; };
const w = require('./real_ld.js')(), C = w.GAME_CAMPAIGN, D = w.GAME_DATA;
let s = 7; const roll = () => { s = s * 48271 % 2147483647; return s / 2147483647; };
const sizes = {}; for (let i = 0; i < 4000; i++) { const n = C.squadSize(5, 10, roll) - 5; sizes[n] = (sizes[n] || 0) + 1; }
ok('a squad is from one under to two over your party', Object.keys(sizes).map(Number).sort((a, b) => a - b).join() === '-1,0,1,2');
ok('early on you are never outnumbered by two', Array.from({ length: 500 }, () => C.squadSize(3, 2, roll)).every(n => n <= 4));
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
ok('rare finds are uncommon', rares / total > 0.04 && rares / total < 0.14);
ok('a bigger or rarer squad pays more', C.squadPay(6, null) > C.squadPay(3, null) && C.squadPay(3, 'x') > C.squadPay(3, null));
const S = w.GAME_SAVE, st = S.newGame ? S.newGame({ name: 'T', race: 'human', seed: 3 }) : null;
if (st) {
  st.roster[0].level = 9;
  ok('road fights follow your highest level', C.fightLevel(st) === 9);
}
console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
