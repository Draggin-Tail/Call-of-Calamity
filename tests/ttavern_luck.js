// Each game has its own luck in the taverns (user, 2026-12-29): the same cups on the same days bring other talk in another new game, and the same talk again from the same save.
const w = require('./real_ld.js')(); const C = w.GAME_CAMPAIGN, S = w.GAME_SAVE; let fails = 0;
const ok = (n, c, d) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c || d === undefined ? '' : ' ' + JSON.stringify(d).slice(0, 500))); if (!c) fails++; };
const fresh = lv => { const st = C.newGame({ race: 'human' }); st.roster.forEach(u => u.level = lv); st.world.location = 'crown_keep'; C.discover(st, 'crown_keep'); return st; };
const cups = (st, n) => { const out = []; for (let i = 0; i < n; i++) { st.world.day++; st.inventory.gold = 999; const v = C.tavernVisit(st, 'crown_keep'); out.push({ scene: v.scene.lines.map(l => l.text).join(' '), kind: v.scene.kind, talk: v.talk ? v.talk.text : '' }); } return out; };
const copy = st => JSON.parse(JSON.stringify(st)), games = Array.from({ length: 30 }, () => fresh(12)), runs = games.map(g => cups(g, 8));
const kinds = k => new Set(runs.map(r => JSON.stringify(r.map(x => x[k])))).size;
ok('thirty new games hear thirty different runs of scenes', kinds('scene') === 30, kinds('scene')); ok('and of faction talk and hearsay', kinds('talk') >= 29, kinds('talk'));
const hunt = games.map(() => { const st = fresh(12); for (let i = 1; i <= 80; i++) { cups(st, 1); if (Object.values(st.world.hunts || {}).some(h => h.heard)) return i; } return 0; }); ok('the first hunt comes up at different times', new Set(hunt).size > 8, hunt);
const st = fresh(12); cups(st, 1); const a = cups(copy(st), 6), b = cups(copy(st), 6); ok('loading a save again gives the same cups', JSON.stringify(a) === JSON.stringify(b));
const old = copy(st); delete old.world.tvSalt; const o = S.repair(old).state; cups(o, 2); ok('an older save gets its own luck at the next cup', o.world.tvSalt > 0);
console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
