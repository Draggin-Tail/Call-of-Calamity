// FFT-style rolled fights for the road and the wilds (design/enemy_spawning.md). The place and level still pick a set (campaign.js);
// this rolls who actually turns up: how many, in what mix, and now and then someone rare. Story, job and dungeon fights stay as written.
(function () {
  const C = window.GAME_CAMPAIGN, G = () => window.GAME_DATA; if (!C) return;
  const K = C.SPAWN = {
    over: 1,                                    // the most a rolled fight may outnumber you by (user, 2026-12-22); enemy_kits.js keeps every other fight even
    size: [[-1, 20], [0, 50], [1, 30]],         // enemies against the number you can deploy (weight)
    greenLevel: 3, greenExtra: 0,               // this low you are never outnumbered: an ambush strikes first and can't be fled
    mix: 0.3,                                   // chance a slot is filled from a second set that shares the ground
    rare: 0.1, rareUp: 2,
    dreadLevel: 4,                              // from this level a rare stronger version is a Dread one, far harder than its kind (user, 2026-12-25; combatRules.level.wild.dread)
    payPerExtra: 0.15, payRare: 0.5, payDread: 1,
    HEAVY: ('stone_golem ice_golem moss_golem maw_horror void_maw fungal_maw cave_bear frost_bear ironhide_bear drake_whelp venom_whelp ' +
      'shadow_whelp basilisk mire_basilisk jade_basilisk').split(' '), // at most a third of a squad
    VETERANS: ['monk', 'sentinel', 'berserker', 'assassin', 'paladin', 'inquisitor', 'zen_archer', 'spellbow', 'siegebreaker', 'stormcaller']
  };
  const at = (list, roll) => list[Math.floor(roll() * list.length)];
  const heavy = e => K.HEAVY.includes(e.primary);
  const boss = e => !!(G().classes[e.primary] || {}).boss;
  const plain = e => Object.assign({}, e);
  const leaderName = /\b(Chief|Captain|Leader)\b/;

  C.fightLevel = st => {
    const away = window.GAME_SAVE.isAway;
    return Math.max(1, ...st.roster.filter(u => !away || !away(st, u.id)).map(u => u.level || 1));
  };
  C.fightParty = (st, map) => {
    const away = window.GAME_SAVE.isAway, home = st.roster.filter(u => !away || !away(st, u.id)).length;
    return Math.max(1, Math.min(home, C.partyLimit(st, map)));
  };
  C.squadSize = (party, lv, roll) => {
    let r = roll() * K.size.reduce((a, [, w]) => a + w, 0), extra = 0;
    for (const [d, w] of K.size) { if (r < w) { extra = d; break; } r -= w; }
    if (lv <= K.greenLevel) extra = Math.min(extra, K.greenExtra);
    return Math.max(Math.min(party, 2), party + Math.min(extra, K.over));
  };

  // o: { kind, set, enemies, to, region, lv, size, roll, foeSets }
  C.rollSquad = function (o) {
    const { set, enemies, lv, size, roll, to } = o, monster = !!(set && set.monster), own = o.kind !== 'fight';
    const fits = s => lv >= s.minLv && (lv <= s.maxLv || monster);
    // who else lives here: sets sharing the zone (creatures) or the region (people)
    const near = own || !set ? [] : (monster ? C.MONSTER_SETS.filter(s => s !== set && fits(s) && (s.zones || []).includes(to))
      : C.FOE_SETS.filter(s => s !== set && lv >= s.minLv && lv <= s.maxLv && (!s.regions || s.regions.includes(o.region)) && (!C.foeOk || !o.st || C.foeOk(o.st, s, to))));
    const allies = near.length ? at(near, roll).enemies.filter(e => !leaderName.test(e.name)) : [];
    const core = enemies.filter((e, i) => !(i === 0 && leaderName.test(e.name)) && !leaderName.test(e.name));
    const pool = core.length ? core : enemies;
    const cap = Math.max(1, Math.floor(size / 3));
    const full = list => e => !(heavy(e) && list.filter(heavy).length >= cap);
    const out = [plain(enemies[0])];
    // the written squad turns up first (shuffled), so a set still reads as itself; extra places are drawn from it or its neighbours
    const rest = enemies.slice(1).map(plain);
    for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(roll() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
    for (const e of rest) if (out.length < size && full(out)(e)) out.push(e);
    while (out.length < size) {
      const borrow = allies.length && roll() < K.mix;
      let from = (borrow ? allies : pool).filter(full(out));
      if (!from.length) from = allies.filter(full(out));
      if (!from.length && monster) from = C.MONSTER_SETS.filter(s => lv >= s.minLv && lv <= s.maxLv).flatMap(s => s.enemies).filter(e => !heavy(e) && !boss(e));
      if (!from.length) break;
      out.push(plain(at(from, roll)));
    }
    let list = monster ? C.mixBeasts(out, to, roll) : out, rare = null, dread = false;
    if (roll() < K.rare) {
      const i = list.length - 1;
      if (monster) {
        const stronger = list.map((e, n) => [n, Object.keys(C.BEAST_HOMES).filter(v => C.BEAST_HOMES[v][0] === e.primary)]).filter(([n, v]) => n && v.length);
        if (stronger.length && roll() < 0.5) { const [n, v] = at(stronger, roll), id = at(v, roll); dread = lv >= K.dreadLevel; rare = (dread ? 'Dread ' : '') + G().classes[id].name; list[n] = Object.assign({ primary: id, name: rare, up: K.rareUp }, dread ? { dread: 1 } : null); }
        else { // a visitor from somewhere else
          const far = C.MONSTER_SETS.filter(s => lv >= s.minLv && lv <= s.maxLv && !(s.zones || []).includes(to)).flatMap(s => s.enemies).filter(e => !boss(e));
          if (far.length) { const e = at(far, roll); rare = e.name; list[i] = { primary: e.primary, name: e.name, up: K.rareUp }; }
        }
      } else {
        const vets = K.VETERANS.filter(c => G().classes[c]);
        if (vets.length && i) { const id = at(vets, roll); rare = 'Veteran'; list[i] = { primary: id, name: 'Veteran', up: K.rareUp }; }
      }
    }
    // tell same-named creatures apart in the log
    if (monster) { const seen = {}; list = list.map(e => { const n = seen[e.name] = (seen[e.name] || 0) + 1; return n > 1 ? Object.assign({}, e, { name: e.name + ' ' + n }) : e; }); }
    return { enemies: list, rare, dread };
  };
  C.squadPay = (size, rare, dread) => Math.max(0.85, 1 + K.payPerExtra * (size - 3)) + (dread ? K.payDread : rare ? K.payRare : 0);
})();
