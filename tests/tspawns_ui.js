// Scattered starts in the real battle (index.html scatterTiles). Run: node serve.js &  then  NODE_PATH=$(npm root -g) node tspawns_ui.js
const { chromium } = require('playwright'); let fails = 0; const ok = (n, c, i) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c || i === undefined ? '' : '  ' + JSON.stringify(i))); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(), p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto(process.env.GAME_URL || 'http://localhost:8766/index.html'); await p.waitForTimeout(3000);
  const r = await p.evaluate(() => { const o = { maps: 0, wetMaps: 0, short: [], wet: [], rock: [], twice: [], close: [], fallback: [], same: true };
    const roads = new Set(Object.values(GAME_CAMPAIGN.REGION_POOL)), M = GAME_DATA.maps, ids = Object.keys(M).filter(k => !M[k].arena && (roads.has(M[k].pool) || (GAME_CAMPAIGN.NODES[k] && GAME_CAMPAIGN.NODES[k].type === 'zone') || M[k].placeOf));
    for (const id of ids) for (const swap of [0, 1]) for (const seed of [11, 222, 3333, 44444]) { setMap(id); if (swap) POS = { P: POS.E, E: POS.P }; const n = 7, t = scatterTiles(seed, n), k = t.map(q => q.join()), tag = id + (swap ? ' swapped' : '');
      if (seed === 11) { o.maps++; if (WATER.size) o.wetMaps++; } const ice = new Set(LOFM.frozen || []), E0 = new Set(POS.E.map(q => q.join()));
      if (t.length !== n) o.short.push(tag + ' ' + t.length); if (new Set(k).size !== k.length) o.twice.push(tag); if (k.some(x => (WATER.has(x) || ice.has(x)))) o.wet.push(tag); if (k.some(x => ROCKS.includes(x) || gapAt(x))) o.rock.push(tag);
      const g = Math.min(...t.map(([x, y]) => Math.min(...POS.P.map(([a, c]) => hexDist({ x, y }, { x: a, y: c }))))); if (g < 3) o.close.push(tag + ' ' + g);
      if (scatterTiles(seed, n).join() !== t.join()) o.same = false; }
    for (const k of ['short', 'wet', 'rock', 'twice', 'close']) o[k] = [...new Set(o[k])]; return o; });
  console.log('INFO', r.maps, 'maps and sides,', r.wetMaps, 'with water'); ok('room for seven foes on every road, zone and place map', !r.short.length && r.maps > 40, r.short); ok('nobody starts in water or on ice', !r.wet.length, r.wet);
  ok('nobody starts in a rock or a hole, or on another', !r.rock.length && !r.twice.length, [r.rock, r.twice]); ok('nobody starts within two tiles of your ground', !r.close.length, r.close); ok('the same fight starts the same way', r.same);
  // a rolled fight, one more of them than of you, played to the end by the AI
  const f = await p.evaluate(async () => { GAME_DATA.combatRules.ai.thinkDelayMs = 0; GAME_DATA.combatRules.ai.moveStepMs = 0; const mk = i => ({ primary: i, level: 8 }); let res = null;
    Battle.start({ playerBuilds: ['warrior', 'archer', 'cleric'].map(mk), enemyBuilds: ['dire_wolf', 'snow_wolf', 'giant_spider', 'dire_wolf'].map(mk), map: 'elk_meadow', scatter: 777, firstStrike: 'E', hideOverlay: true, onEnd: x => { res = x; } });
    const n = units.filter(u => u.baseTeam === 'E').length, on = new Set(units.map(u => u.x + ',' + u.y)).size === units.length;
    const iv = setInterval(() => { if (!over && !busy && active && !isAI(active)) { busy = true; (async () => { try { for (let n = 0; n < 6 && !over && active.hp > 0; n++) { busy = false; const more = await aiStep(active); busy = true; if (!more) break; } } finally { busy = false; } if (!over) endTurn(); })(); } }, 30);
    for (let i = 0; i < 500 && !over; i++) await new Promise(r => setTimeout(r, 100)); clearInterval(iv); return { n, on, over, turns: TURN }; });
  ok('a scattered four against three starts and plays to an end', f.n === 4 && f.on && f.over, f); ok('no page errors', !errs.length, errs.slice(0, 3));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
