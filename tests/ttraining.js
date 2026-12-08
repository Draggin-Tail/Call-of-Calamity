// Leader training: gold and a day for JP.
const w = require('./real_ld.js')(), W = w.window || w, C = W.GAME_CAMPAIGN, S = W.GAME_SAVE;
let bad = 0; const ok = (n, v) => { console.log((v ? 'PASS ' : 'FAIL ') + n); if (!v) bad++; };
const st = C.newGame({ race: 'human' }), u = st.roster[0], cost = S.trainCost(st), jp = S.jpOf(u, u.primary), day = st.world.day;
ok('level 1 costs two fights of gold (' + cost + ')', cost === Math.round(C.goldFor(1) * 2 / 5) * 5);
st.inventory.gold = cost - 1; ok('refused without the gold, nothing changes', !S.train(st).ok && S.jpOf(u, u.primary) === jp && st.world.day === day);
st.inventory.gold = cost; const r = S.train(st);
ok('pays gold, gives JP, passes a day', r.ok && st.inventory.gold === 0 && S.jpOf(u, u.primary) === jp + S.trainJP(st) && st.world.day === day + 1);
console.log(bad ? bad + ' failed' : 'ALL PASS'); process.exit(bad ? 1 : 0);
