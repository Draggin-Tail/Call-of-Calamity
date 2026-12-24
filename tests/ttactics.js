// Team tactics (game/data/team_tactics.js, design/ai_tactics.md): the draw by who is in the side, waiting and committing, the last one standing.
// Run: cd tests && node ttactics.js | grep -v ^PASS
const T = require('../game/data/team_tactics.js');
let fails = 0; const ok = (n, c, i) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c || i === undefined ? '' : '  ' + JSON.stringify(i))); if (!c) fails++; };
const dist = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const mk = (role, team, x, y, o) => Object.assign({ role, team, x, y, hp: 50, max: 50, mv: 3, ab: [], st: {} }, o);
const ctx = (us, them, o) => Object.assign({ AB: { rise: { revive: {} } }, H: 12, W: 12, ht: () => 1, dist, mates: us.filter(m => m.hp > 0), foes: them.filter(m => m.hp > 0), reachOf: m => m.role === 'ranged' ? 5 : 1, roleOf: m => m.role, hidden: () => false, rock: () => false, round: 1, rand: () => 0.5, mayWait: true, creature: () => false }, o);
const side = (t, y, roles) => roles.map((r, i) => mk(r, t, 3 + i, y));
{ const us = side('E', 0, ['tank', 'melee', 'ranged', 'healer']), them = side('P', 11, ['tank', 'melee', 'ranged', 'healer']), W = T.weights(us, them, ctx(us, them));
  ok('every plan has a weight, and none is below zero', Object.keys(T.LIST).every(k => W[k] >= 0), W);
  const flat = T.weights(side('E', 0, ['melee', 'melee', 'melee']), them, ctx(us, them)); ok('no wall without a tank, no wearing down without help', flat.shield_wall === 0 && flat.attrition === 0 && flat.bait === 0, flat);
  const hill = ctx(us, them, { ht: (x, y) => x === 4 && y === 2 ? 4 : 1 }); ok('a hill on its half can be held', T.weights(us, them, hill).high_ground > 0 && W.high_ground === 0 && T.hill(us, them, hill).y === 2);
  const seen = new Set(); let k = 0; for (let i = 0; i < 200; i++) seen.add(T.draw(W, () => (k = (k + 0.137) % 1))); ok('the draw varies', seen.size >= 6, [...seen]); }
{ T.force = 'shield_wall'; const us = side('E', 0, ['tank', 'melee', 'ranged', 'healer']), them = side('P', 11, ['melee', 'melee', 'melee']);
  let p = T.plan(us[1], ctx(us, them)); ok('the side shares one plan, and waits', p.id === 'shield_wall' && p.waiting && us.every(m => m.tactic === us[0].tactic));
  ok('while it waits, a tile foes can reach costs', p.tile(4, 8) < p.tile(4, 1), [p.tile(4, 8), p.tile(4, 1)]);
  p = T.plan(us[1], ctx(us, them, { round: 3 })); ok('when the wait runs out it goes in', !p.waiting); ok('but not ahead of the others', p.tile(4, 5) < p.tile(4, 2), [p.tile(4, 5), p.tile(4, 2)]);
  const s2 = side('E', 0, ['tank', 'melee', 'ranged']); T.plan(s2[0], ctx(s2, them)); s2[1].hp = 10; ok('worn down where it stands, it goes in', !T.plan(s2[0], ctx(s2, them)).waiting);
  const s3 = side('E', 0, ['tank', 'melee', 'ranged']); ok('with something to do on the map it never waits', !T.plan(s3[0], ctx(s3, them, { mayWait: false })).waiting); }
{ T.force = 'high_ground'; const us = side('E', 0, ['tank', 'ranged', 'ranged']), them = side('P', 11, ['melee', 'melee', 'melee']), hill = { ht: (x, y) => y === 2 ? 4 : 1 }; us.forEach(m => m.y = 2);
  const w = T.plan(us[0], ctx(us, them, hill)); ok('waiting, it keeps the hill', w.waiting && w.tile(4, 2) > w.tile(4, 5)); const p = T.plan(us[0], ctx(us, them, Object.assign({ round: 9 }, hill))); ok('but the hill never holds it once it has gone in (it used to sit there for good)', !p.waiting && p.tile(4, 4) >= p.tile(4, 2) - 0.01, [p.tile(4, 4), p.tile(4, 2)]); }
{ T.force = 'headhunt'; const us = side('E', 0, ['melee', 'melee', 'melee']), them = [mk('tank', 'P', 3, 9), mk('healer', 'P', 5, 11, { ab: ['rise'] })], p = T.plan(us[0], ctx(us, them)); ok('Headhunters prize the one who can raise the dead', p.foe(them[1]) > p.foe(them[0])); }
{ T.force = null; const us = side('E', 0, ['tank', 'melee', 'ranged', 'healer']), them = side('P', 11, ['melee', 'melee', 'melee', 'melee']); T.plan(us[0], ctx(us, them)); us[0].hp = us[1].hp = us[2].hp = 0;
  const p = T.plan(us[3], ctx(us, them)); ok('half down, a side with a healer digs in', p.id === 'attrition', p.id); ok('the last one standing still closes in (no pull to a side that is gone)', p.tile(4, 9) >= p.tile(4, 1) - 1, [p.tile(4, 9), p.tile(4, 1)]); }
{ const two = side('E', 0, ['melee', 'melee']), them = side('P', 11, ['melee', 'melee', 'melee']); ok('a pair has no plan', T.plan(two[0], ctx(two, them)) === null);
  const us = side('E', 0, ['melee', 'melee', 'melee']); ok('nor do creatures with instincts', T.plan(us[0], ctx(us, them, { creature: () => true })) === null); ok('nor guests and summons', T.plan(mk('melee', 'E', 1, 1, { guest: true }), ctx(us, them)) === null); }
console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
