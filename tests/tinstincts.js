// Monster instincts and stealth (data/instincts.js). Run: cd tests && node tinstincts.js | grep -v ^PASS
let fails = 0; const ok = (n, c) => { console.log((c ? 'PASS ' : 'FAIL ') + n); if (!c) fails++; };
const w = require('./real_ld.js')(), D = w.GAME_DATA, I = w.GAME_INSTINCTS;
const creatures = Object.keys(D.classes).filter(k => D.classes[k].monster);
ok('every ordinary creature has an instinct or hit and run, and no boss does', creatures.every(k => !!I.OF[k] === !D.classes[k].boss));
ok('every id in the instinct and stealth lists is a creature', Object.keys(I.OF).concat(I.STEALTH).every(k => creatures.includes(k)));

const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const unit = (job, x, o) => Object.assign({ job, x, y: 0, hp: 40, max: 40, mv: 4, armor: 0, st: {}, team: 'E' }, o);
const ctx = (foes, mates) => ({ foes, mates, dist, flank: () => false, nbrs: () => [], round: 1 });
const lean = job => I.OF[job];

const wolf = unit('dire_wolf', 0), mate = unit('dire_wolf', 3), a = unit('p', 2, { team: 'P' }), b = unit('p', -2, { team: 'P' });
ok('a pack hunter favours the foe a packmate is on', I.foeBias(lean('dire_wolf'), wolf, a, { k: 'dmg' }, ctx([a, b], [wolf, mate])) > I.foeBias(lean('dire_wolf'), wolf, b, { k: 'dmg' }, ctx([a, b], [wolf, mate])));
const spider = unit('giant_spider', 0), tough = unit('p', 2, { team: 'P', hp: 90, armor: 40 }), soft = unit('p', -2, { team: 'P', hp: 20 }), c = ctx([tough, soft], [spider]);
ok('a predator favours the softest foe', I.foeBias(lean('giant_spider'), spider, soft, { k: 'dmg' }, c) > I.foeBias(lean('giant_spider'), spider, tough, { k: 'dmg' }, c));
const web = { k: 'debuff', fx: { root: 1 } };
ok('a predator snares a free foe, then favours the snared one', I.foeBias(lean('giant_spider'), spider, tough, web, c) > 0 && I.foeBias(lean('giant_spider'), spider, Object.assign({}, tough, { st: { root: 1 } }), { k: 'dmg' }, c) > 0);
const bear = unit('cave_bear', 0, { insHome: { x: 0, y: 0 } }), far = unit('p', 12, { team: 'P' }), away = { x: 8, y: 0 };
ok('an unhurt guardian keeps to its post early on', I.tileBias(lean('cave_bear'), bear, away, false, ctx([far], [bear])) < 0);
ok('a hurt guardian comes forward', I.tileBias(lean('cave_bear'), Object.assign({}, bear, { hp: 20 }), away, false, ctx([far], [bear])) === 0);
ok('a mindless creature puts little weight on itself', I.selfMult(lean('ghoul'), unit('ghoul', 0), { k: 'self' }, c) < 1);

const u = unit('dire_wolf', 0);
ok('an instinct is followed on some turns and not others', I.active(u, 1, () => 0.1).kind === 'pack' && I.active(u, 2, () => 0.9).kind === null);
ok('pets and escorted units have no instinct', I.active(unit('dire_wolf', 0, { owner: {} }), 1, () => 0).kind === null);
ok('stealth is uncommon and only for some creatures', I.startsHidden('mimic', () => 0.1) && !I.startsHidden('mimic', () => 0.5) && !I.startsHidden('cave_bear', () => 0));
console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
