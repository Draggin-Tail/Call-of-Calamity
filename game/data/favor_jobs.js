/* Favor jobs (design/faction_favor_fights.md, phase 4): the fights a faction's favor errand can open. Plain data, no screens, standalone
   (needs only GAME_DATA.maps at validate time). A faction's file (favor_jobs_<faction>.js) calls GAME_FAVOR_JOBS.add(faction, [jobs]).
   A job: { id, name, kind, map, foes:[{primary,name,n?}], objective?, extras?, positions?, swapSides?, firstStrike?, text, win, lose, [dx] }
   - objective, extras, positions, firstStrike are exactly what Battle.start takes (see "As built" in the design doc).
   - foes: a class id and a name; `n` repeats the entry. The first foe is the leader / the prey.
   - dx: levels above the party's average for this job (default 0).
   build(job, level) returns the Battle.start spec, minus the party (the shell adds it) and with the foes as { primary, name, level }.
   pick(faction, rand, lastId, flavour) draws a job at random, never the one just done unless it is the only one. */
(function () {
  const J = window.GAME_FAVOR_JOBS = window.GAME_FAVOR_JOBS || { jobs: {} };
  if (J.add) return;
  // a job on a leaning board (data/story_cities.js) is written in columns and rows; its places move onto the board here, once
  const onBoard = j => { const G = window.GAME_CITY, m = (window.GAME_DATA.maps || {})[j.map]; if (!G || !m || !m.city) return j;
    return Object.assign({}, j, Object.fromEntries(['objective', 'extras', 'positions'].filter(k => j[k]).map(k => [k, G.leanAll(j.map, j[k])]))); };
  J.add = function (f, list) { J.jobs[f] = (J.jobs[f] || []).concat(list.map(onBoard)); };
  J.list = f => (J.jobs[f] || []).slice();
  J.get = (f, id) => (J.jobs[f] || []).find(j => j.id === id) || null;
  // The realm takes the colour of whoever owns it (the union flavour): its name, ruler and patron phrase fill {R}, {ruler} and {pat} in a job's words.
  J.flavours = {
    crown: { R: 'Restored Throne', ruler: 'the Steward', pat: 'the Throne\'s law' },
    syndicate: { R: 'Ledger Concord', ruler: 'the Partners of the Concord', pat: 'the Concord\'s ledgers' },
    synod: { R: 'Ascendancy', ruler: 'the Archon', pat: 'the Ward' },
    broken_banner: { R: 'Free Banner Realm', ruler: 'Captain Old Standard', pat: 'the old Banner' },
    hearthwatch: { R: 'Hearth Commonwealth', ruler: 'Queen Corisande', pat: 'the open door' } };
  // Places a job may be set in (campaign regions). A job with `areas` is sent there; the human lands are the first four.
  J.HUMAN_AREAS = ['crownlands', 'free_marches', 'river_cities', 'voldun'];
  J.AREAS = J.HUMAN_AREAS.concat(['dwarven_holds', 'elven_realms', 'iceflow', 'orc_lands', 'goblin_fens']);
  J.pick = function (f, rand, lastId, flavour) {
    const all = (J.jobs[f] || []).filter(j => !j.flavours || !flavour || j.flavours.indexOf(flavour) >= 0); if (!all.length) return null;
    const pool = all.length > 1 ? all.filter(j => j.id !== lastId) : all;
    return pool[Math.min(pool.length - 1, Math.floor((rand || Math.random)() * pool.length))];
  };
  const clone = o => o == null ? o : JSON.parse(JSON.stringify(o));
  // Spawned foes come in at the party's level, lowered where the numbers lean against the party: the more foes (first wave plus all spawns over the fight) per fighter, the weaker each spawn.
  J.spawnLevel = function (job, level, size) {
    const L = Math.max(1, Math.round(level || 1)), n = Math.max(1, size || 3), R = Math.min(8, (job.objective && (job.objective.limit || job.objective.rounds)) || 8); // count the first eight rounds: most fights are decided by then
    let total = (job.foes || []).reduce((a, e) => a + (e.n || 1), 0);
    ((job.extras || {}).spawns || []).forEach(sp => { const ev = Math.max(1, sp.every || 1), from = sp.from || 2, to = Math.min(R, sp.until || R); for (let r = from; r <= to; r += ev) total += (sp.count || 1) + Math.floor((sp.ramp || 0) * Math.floor((r - from) / ev)); });
    const ratio = total / n; return Math.max(1, Math.round(L / (ratio > 1 ? 1 + 0.5 * (ratio - 1) : 1)));
  };
  J.build = function (job, level, flavour, size) {
    const lv = Math.max(1, Math.round(level || 1) + (job.dx || 0)), foes = [];
    (job.foes || []).forEach(e => { for (let i = 0; i < (e.n || 1); i++) foes.push({ primary: e.primary, name: e.name, level: lv }); });
    const spec = { map: job.map, enemyBuilds: foes, objective: clone(job.objective) || null, extras: clone(job.extras) || null, text: job.text, win: job.win, lose: job.lose, name: job.name, id: job.id };
    if (spec.extras && spec.extras.spawns) { const sl = J.spawnLevel(job, level, Math.min(size || 3, job.partyLimit || 99)); spec.extras.spawns.forEach(sp => { if (sp.level == null) sp.level = sl; }); }
    if (job.partyLimit) spec.partyLimit = job.partyLimit;
    if (job.areas) spec.areas = job.areas.slice();
    if (job.positions) spec.positions = clone(job.positions);
    if (job.swapSides) spec.swapSides = true;
    if (job.firstStrike) spec.firstStrike = job.firstStrike;
    const fv = J.flavours[flavour || 'crown'];
    if (fv && /\{(R|ruler|pat)\}/.test(JSON.stringify(spec))) return JSON.parse(JSON.stringify(spec).replace(/\{(R|ruler|pat)\}/g, (m, k) => fv[k]));
    return spec;
  };
  const OBJ_TYPES = ['leader', 'survive', 'hold', 'reach', 'escort', 'destroy', 'work', 'deliver', 'alive', 'edge', 'hold2', 'evacuate'];
  // Problems with the written jobs: bad maps, tiles on rock or off the board, unreachable goals, short start lists, missing text.
  J.validate = function (D) {
    const p = [], maps = D.maps || {};
    Object.keys(J.jobs).forEach(f => {
      const ids = new Set();
      J.jobs[f].forEach(j => {
        const w = f + '/' + j.id, bad = m => p.push(w + ': ' + m);
        if (ids.has(j.id)) bad('id used twice'); ids.add(j.id);
        ['name', 'kind', 'text', 'win', 'lose'].forEach(k => { if (!j[k] || typeof j[k] !== 'string') bad('needs ' + k); });
        const m = maps[j.map]; if (!m) { bad('unknown map ' + j.map); return; }
        const Hh = m.heights.length, Ww = m.heights[0].length, key = a => Array.isArray(a) ? a.join() : String(a);
        const block = new Set((m.rocks || []).map(key).concat((m.voids || []).map(key)));
        const tile = (t, what) => { if (!Array.isArray(t) || t[0] < 0 || t[1] < 0 || t[0] >= Ww || t[1] >= Hh) bad(what + ' off the board ' + JSON.stringify(t)); else if (block.has(t[0] + ',' + t[1])) bad(what + ' on rock ' + t.join()); };
        const X = j.extras || {}, o = j.objective;
        if (!(j.foes || []).length) bad('needs foes');
        (j.areas || []).forEach(a => { if (J.AREAS.indexOf(a) < 0) bad('unknown area ' + a); });
        (j.flavours || []).forEach(a => { if (!J.flavours[a]) bad('unknown flavour ' + a); });
        Object.keys(J.flavours).forEach(fl => { const left = JSON.stringify(J.build(j, 1, fl)).match(/\{\w+\}/g); if (left) bad('unfilled ' + left[0] + ' for ' + fl); });
        if (o && OBJ_TYPES.indexOf(o.type) < 0) bad('unknown objective ' + o.type);
        if (o && o.tiles) o.tiles.forEach(t => tile(t, 'objective tile'));
        if (o && o.zones) o.zones.forEach(z => (z.tiles || []).forEach(t => tile(t, 'zone tile')));
        if (j.positions) { ['P', 'E'].forEach(s => { const l = j.positions[s]; if (!l) return; l.forEach(t => tile(t, 'start tile')); if (s === 'P' && l.length < 8) bad('party start list is short (' + l.length + ')'); if (s === 'E' && l.length < (j.foes || []).reduce((n, e) => n + (e.n || 1), 0)) bad('foe start list is short'); }); }
        (X.guests || []).forEach(g => { tile(g.at, 'guest'); if (g.goal) tile(g.goal, 'guest goal'); });
        (X.objects || []).forEach(g => tile(g.at, 'object'));
        (X.packs || []).forEach(g => tile(g.at, 'pack'));
        // a walking guest's goal can be reached over open ground (heights ignored: the guest finds its own way)
        (X.guests || []).forEach(g => {
          if (g.mode === 'stay' || !g.goal) return; const seen = new Set([g.at.join()]), q = [g.at.slice()];
          while (q.length) { const [x, y] = q.shift(); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { const a = x + dx, b = y + dy, k = a + ',' + b; if (a >= 0 && b >= 0 && a < Ww && b < Hh && !block.has(k) && !seen.has(k)) { seen.add(k); q.push([a, b]); } }); }
          if (!seen.has(g.goal.join())) bad('guest cannot reach its goal');
        });
        if (o && o.type === 'evacuate' && (X.guests || []).length < (o.need || 1)) bad('evacuate needs guests');
        if (o && o.type === 'escort' && !(X.guests || []).length) bad('escort needs a guest');
        if (o && o.type === 'destroy' && !(X.objects || []).some(x => x.tag === 'target')) bad('destroy needs target objects');
        if (o && o.type === 'work' && !(X.objects || []).some(x => x.work)) bad('work needs a worked object');
        if (o && o.type === 'deliver' && !(X.packs || []).length) bad('deliver needs items');
      });
    });
    return p;
  };
})();
