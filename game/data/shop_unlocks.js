/* Unlocking what the shops sell (design/shops_and_merchants.md, phase 3).
   - Every shop starts at tier 1. When the party's level reaches the next tier's, the shopkeeper has a job: one fight, where you stand. Win it and every
     shop of that style held by that faction sells one tier more, for good. Nothing is paid: no favors, no gold. A lost job can be tried again after a few days.
   - A shop is never more than K.behind tiers under the party's own, job or no job, and never above it. Size of place and standing no longer matter to the tier.
   - Unlocks belong to the faction, not the place: a place that changes hands sells what its new owner has unlocked. The realm has the best of those it absorbed.
   State: st.world.shops = { un: { faction: { style: tier } }, quiet: { 'faction|style': day }, last: { style: job } }. An older save starts with every shop at the party's tier, as it was.
   C.shopLevel is read by gear_tiers.js. Needs loot.js (styles), favor_jobs*.js (the fights some jobs are built on) and favor_fights.js. */
(function () {
  function go() {
    const C = window.GAME_CAMPAIGN, S = window.GAME_SAVE, D = window.GAME_DATA, J = window.GAME_FAVOR_JOBS;
    if (!C || !S || !D || !J || !J.build || !C.LOOT || !C.favorFightStart || !C.relNews || !C.fightParty || !C.union || !['crown', 'syndicate', 'synod'].every(f => (J.jobs[f] || []).length) || C.SHOPS) return false;
    const T = D.gearTiers, STY = C.LOOT.styles, K = C.SHOPS = { behind: 2, quiet: 3 };
    const F = (primary, name, n) => ({ primary, name, n });
    // a job built on a favor's board: its map, places and rules, with our own foes, names and words
    const on = (f, id, names, o) => { const b = JSON.parse(JSON.stringify(J.get(f, id))); ['guests', 'packs', 'objects'].forEach(k => ((b.extras || {})[k] || []).forEach((x, i) => { if (names[k] && names[k][i]) x.name = names[k][i]; })); if (names.goal) b.objective.label = names.goal; delete b.areas; return Object.assign(b, o, { human: 1 }); };
    // a job with no `human` mark is for any land: it is fought on the land's own map, so its goal needs no marked ground
    const last = { type: 'leader', leader: 0 };
    K.jobs = {
      smith: [
        { id: 'ore_thieves', kinds: 'blades axes heavy', name: 'The ore thieves', foes: [F('warrior', 'Ore Thief Boss'), F('rogue', 'Ore Thief'), F('archer', 'Lookout'), F('berserker', 'Sledge Hand'), F('rogue', 'Ore Thief'), F('archer', 'Lookout')], objective: last,
          text: '“Somebody\'s had my ore, every last barrow of it. They\'ve not even gone far, the cheek of them. Put their boss on the ground and the rest\'ll drop it and run. I can\'t make better steel out of nothing.”',
          win: 'The ore is back in the yard before dark, and the forge is lit before you have washed.', lose: 'The thieves keep the ore, and the forge stays cold a while longer.' },
        { id: 'runaway_striker', kinds: 'blades axes', name: 'The runaway striker', foes: [F('berserker', 'Runaway Striker'), F('rogue', 'Hired Friend'), F('warrior', 'Hired Friend'), F('archer', 'Hired Bow'), F('rogue', 'Hired Friend'), F('archer', 'Hired Bow')], objective: { type: 'alive', target: 0, pct: 0.3, label: 'Take the striker alive' },
          text: '“My striker\'s run off, and the way we temper the good blades is in his head and nowhere else. He\'s bought himself some friends. Hurt them all you like. Him I want breathing, he owes me an explanation.”',
          win: 'The striker explains himself at length, at the anvil, and the good blades are being made again by morning.', lose: 'The striker is gone, and what he knew is gone with him.' },
        on('syndicate', 'caravan_escort', { guests: ['Carter Hobday'], goal: 'Bring the ore cart\'s driver to the far gate' }, { id: 'ore_cart', kinds: 'blades axes heavy', name: 'The ore cart', foes: [F('warrior', 'Road Thief Chief'), F('rogue', 'Road Thief'), F('archer', 'Thief Bowman'), F('rogue', 'Road Thief'), F('archer', 'Thief Bowman')],
          text: '“Hobday\'s bringing me the best ore I\'ve ever paid for, and every thief on the road knows it. He won\'t run and he won\'t hide, he\'s not built for it. Walk him in, would you?”',
          win: 'Hobday comes through the gate at his own pace, complaining about his knees. The ore behind him is as good as they said.', lose: 'The cart never comes. Hobday limps in two days later, and will not talk about it.' }),
        on('crown', 'levy_chest', { packs: ['Box of patterns'], goal: 'Carry the box of patterns back to the road' }, { id: 'patterns', kinds: 'blades axes heavy', name: 'The box of patterns', foes: [F('warrior', 'Housebreaker'), F('archer', 'Housebreaker\'s Bow'), F('berserker', 'Housebreaker\'s Brother'), F('archer', 'Housebreaker\'s Bow'), F('berserker', 'Housebreaker\'s Brother')],
          text: '“Thirty years of patterns, that box. Every blade and buckle my old master ever drew. They took it for the lock on it, the fools. It\'s heavy, and they\'ve not got far.”',
          win: 'The box goes back on its shelf. The smith takes out a sheet nobody has dared to try yet, and looks at it for a long time.', lose: 'The box is gone, and somebody is lighting a stove with thirty years of work.' })
      ],
      outfitter: [
        { id: 'hide_poachers', kinds: 'leather', name: 'The hide poachers', foes: [F('archer', 'Poacher Chief'), F('rogue', 'Skinner'), F('warrior', 'Poacher'), F('archer', 'Poacher'), F('rogue', 'Skinner'), F('warrior', 'Poacher')], objective: last,
          text: '“I buy my hides from honest trappers, and some lot have been emptying their lines and leaving them a boot to the ribs. Drop the chief and the others\'ll find an easier trade. Then I can sell you something worth wearing.”',
          win: 'The trappers are out again the next morning, and the first good hides are on the frames by night.', lose: 'The poachers keep the lines, and the trappers keep indoors.' },
        { id: 'vat_yard', kinds: 'leather', name: 'The tannery yard', foes: [F('warrior', 'Rival\'s Foreman'), F('rogue', 'Hired Knife'), F('berserker', 'Hired Bully'), F('rogue', 'Hired Knife'), F('archer', 'Hired Bow')], objective: { type: 'survive', turns: 5, label: 'Hold out until the hides are out of the vats' },
          extras: { spawns: [{ from: 3, every: 1, count: 1, kinds: ['rogue'], say: 'More hired hands come over the wall.' }] },
          text: '“There\'s forty hides in the vats, and if they come out early they\'re rags. A rival of mine\'s paid some lads to tip the lot over tonight. I don\'t need them beaten. I need them kept busy.”',
          win: 'The hides come up whole. The tanner smells each one, which you would not have done, and smiles.', lose: 'The vats go over, and forty hides run down the lane with the rain.' },
        on('syndicate', 'contraband_run', { packs: ['Bale of hides', 'Bundle of yew staves', 'Box of buckles'], goal: 'Bring three loads across the field' }, { id: 'three_loads', kinds: 'bows leather', name: 'Three loads', foes: [F('warrior', 'Toll-Robber Chief'), F('archer', 'Toll-Robber'), F('rogue', 'Toll-Robber'), F('archer', 'Toll-Robber'), F('rogue', 'Toll-Robber')],
          text: '“Hides, yew and buckles. That\'s everything I need, and it\'s sat on the wrong side of a field with robbers in the middle of it. Three loads. They\'re not light, and I\'d like all three, please.”',
          win: 'All three loads are in the back room, and the door is barred on them. There will be something better on the racks by the week\'s end.', lose: 'The robbers help themselves, and the racks stay as they were.' }),
        on('crown', 'surveyor', { guests: ['Bowyer Crake'], goal: 'Keep the bowyer standing' }, { id: 'the_bowyer', kinds: 'bows', name: 'The bowyer', foes: [F('warrior', 'Debt Collector'), F('rogue', 'Hired Knife'), F('berserker', 'Hired Bully'), F('rogue', 'Hired Knife')],
          text: '“Crake makes the best bows I\'ve ever strung, and Crake owes money to some very unkind people. They\'re coming for those hands today. Stand by until they lose interest, and every bow\'s mine to sell.”',
          win: 'The collectors decide that the debt can wait. Crake flexes ten fingers, counts them, and goes back to work.', lose: 'They leave Crake alive, but it will be a long time before those hands bend a bow.' }),
        { id: 'yew_stand', name: 'The yew stand', kinds: 'bows', foes: [F('warrior', 'Timber Thief'), F('berserker', 'Axeman'), F('archer', 'Lookout'), F('rogue', 'Timber Thief'), F('berserker', 'Axeman'), F('archer', 'Lookout')], objective: last,
          text: '“There\'s one good stand of yew in a day\'s walk, and some lot\'s in there with axes, cutting it for fence posts. Fence posts! Drop the one giving the orders. Every tree they leave me\'s a dozen good bows.”',
          win: 'The axes stop. Most of the yew is still standing, and the shopkeeper walks from tree to tree, counting.', lose: 'By evening the yew is a stack of fence posts.' },
        { id: 'bow_order', name: 'The big order', kinds: 'bows', foes: [F('warrior', 'Raider'), F('rogue', 'Raider'), F('archer', 'Raider Bow'), F('rogue', 'Raider'), F('berserker', 'Raider')], objective: { type: 'survive', turns: 5, label: 'Hold out until the bows are strung' },
          extras: { spawns: [{ from: 3, every: 1, count: 1, kinds: ['rogue'], say: 'More of them come out of the trees.' }] },
          text: '“I\'ve thirty bows drying out on the racks, and raiders coming down the road who\'d like thirty bows. They\'re no use to anybody until they\'re strung. Buy me the time and I\'ll show you what they can do.”',
          win: 'The last string goes on, and the raiders find out what thirty bows can do.', lose: 'The raiders take the racks as they stand, and half the bows are ruined by the morning.' }
      ],
      arcanum: [
        { id: 'hedge_thief', kinds: 'wands', name: 'The wand thief', foes: [F('apprentice', 'Wand Thief'), F('warrior', 'Hired Blade'), F('rogue', 'Hired Knife'), F('archer', 'Hired Bow'), F('warrior', 'Hired Blade'), F('rogue', 'Hired Knife')], objective: last,
          text: '“My last assistant left with an armful of my best work and no idea how to hold it. Somebody\'ll lose a house, and then somebody\'ll ask whose mark is on the handle. Stop that fool first, and never mind the hired help.”',
          win: 'Every wand is back in its straw, and only one of them is still smoking.', lose: 'The thief gets away. That night there is a green light over the hills, and nobody mentions it.' },
        { id: 'slow_working', kinds: 'wands', name: 'The slow working', foes: [F('skeleton', 'Restless Dead'), F('ghoul', 'Grave-Gnawer'), F('skeleton', 'Restless Dead'), F('skeleton_archer', 'Restless Bowman'), F('ghoul', 'Grave-Gnawer')], objective: { type: 'survive', turns: 5, label: 'Hold out until the working is done' },
          extras: { spawns: [{ from: 3, every: 1, count: 1, kinds: ['skeleton'], say: 'Another of the dead finds its way to the light.' }] },
          text: '“I\'ve a staff to finish, and it has to be done outdoors, in one go, and the dead do like to come and look. I can\'t stop to shoo them. Keep them off me until it sets, and I\'ll know how to make the next one.”',
          win: 'The light goes out of the circle and into the staff, and the dead lie down where they stand.', lose: 'The working is broken off half done. What is left of the staff has to be buried.' },
        on('syndicate', 'sealed_ledger', { packs: ['Crate packed in straw'], goal: 'Carry the crate across the hill' }, { id: 'straw_crate', kinds: 'wands robes accessories', name: 'The crate in straw', foes: [F('warrior', 'Collector\'s Man'), F('rogue', 'Cutpurse'), F('archer', 'Hired Bow'), F('rogue', 'Cutpurse')],
          text: '“There\'s a crate waiting on the far side of the hill, and a collector who\'d very much like it to be his. Carry it over to my cart. Don\'t shake it. Don\'t set it down hard. If it hums, walk faster.”',
          win: 'It hummed. The crate is open on the bench now, and the shop smells of thunder.', lose: 'The collector has the crate. He may live to be sorry about it.' }),
        on('synod', 'rescue_acolyte', { guests: ['Apprentice Lindle'] , goal: 'Open the cage, then beat the gang' }, { id: 'the_apprentice', kinds: 'wands', name: 'The apprentice', foes: [F('warrior', 'Gang Boss'), F('rogue', 'Ganger'), F('shaman', 'Gang Witch'), F('rogue', 'Ganger')],
          text: '“They\'ve got my apprentice in a cage, and they want my recipes for her. She knows all of them, as it happens. She just hasn\'t told them that. Get Lindle out before somebody thinks to ask.”',
          win: 'Lindle walks home talking the whole way. She has had an idea about staves, in the cage, and it turns out to be a good one.', lose: 'They move the cage in the night. Lindle talks her own way out a week later, and is not pleased with anybody.' }),
        { id: 'grave_goods', name: 'The grave robbers', kinds: 'robes', foes: [F('warrior', 'Robber Chief'), F('rogue', 'Grave Robber'), F('archer', 'Lookout'), F('rogue', 'Grave Robber'), F('warrior', 'Grave Robber'), F('archer', 'Lookout')], objective: last,
          text: '“What I sell is given to me, or I buy it fairly. This lot dig it up, and they\'ve hold of a relic that ought to be looked after by somebody with clean hands. Put their chief down. The rest only dig because they\'re told to.”',
          win: 'The relic is wiped clean and set on a high shelf, and the shop feels warmer for it.', lose: 'The relic goes off in a sack with the rest. Somebody will drink what it sells for.' },
        { id: 'torn_robe', name: 'The torn robe', kinds: 'robes', foes: [F('skeleton', 'Restless Dead'), F('ghoul', 'Grave-Gnawer'), F('skeleton_archer', 'Restless Bowman'), F('skeleton', 'Restless Dead'), F('ghoul', 'Grave-Gnawer')], objective: { type: 'survive', turns: 5, label: 'Hold out until the mending is done' },
          extras: { spawns: [{ from: 3, every: 1, count: 1, kinds: ['skeleton'], say: 'Another of the dead comes up through the grass.' }] },
          text: '“There\'s a dead man\'s robe I\'ve promised to mend, and he\'s particular. It has to be done where he\'s buried, and he\'s brought his neighbors. I sew quickly, but I don\'t sew that quickly.”',
          win: 'The last stitch goes in, and the dead man looks at his sleeve, and lies down.', lose: 'The robe is torn again before it is finished, and nobody sleeps near that field for a month.' },
        { id: 'missing_stones', name: 'The missing stones', kinds: 'accessories', foes: [F('rogue', 'Jewel Thief'), F('warrior', 'Paid Guard'), F('archer', 'Paid Bow'), F('rogue', 'Cutpurse'), F('warrior', 'Paid Guard'), F('rogue', 'Cutpurse')], objective: { type: 'alive', target: 0, pct: 0.3, label: 'Take the jewel thief alive' },
          text: '“Eleven stones, gone from a locked drawer, and only one pair of hands that quick. Whoever it is has hidden them by now, and the dead don\'t tell you where. So bring me a live thief, please, and a sorry one.”',
          win: 'The stones were in a loaf of bread. All eleven are back in the drawer, and the drawer has a new lock.', lose: 'The thief is past telling anybody anything. Somewhere there are eleven stones that nobody will ever find.' },
        { id: 'hot_setting', name: 'The hot setting', kinds: 'accessories', foes: [F('warrior', 'Gang Boss'), F('rogue', 'Thief'), F('archer', 'Hired Bow'), F('rogue', 'Thief'), F('berserker', 'Door-Breaker')], objective: { type: 'survive', turns: 5, label: 'Hold out until the setting cools' },
          extras: { spawns: [{ from: 3, every: 1, count: 1, kinds: ['rogue'], say: 'Another thief drops over the wall.' }] },
          text: '“I\'ve a setting on the coals that can\'t be left, and it can\'t be moved, and every thief for miles has heard what the stone\'s worth. Keep the door. If I look up from this once, it\'s a very dear puddle.”',
          win: 'The setting cools without a flaw. The shopkeeper looks up at last, and asks what all the noise was.', lose: 'Somebody gets a hand through the door. The shopkeeper looks up, once, and that is enough.' }
      ]
    };
    const day = st => Math.max(1, st.world.day | 0), hsh = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
    const store = st => st.world.shops || (st.world.shops = { un: {}, quiet: {}, last: {} });
    const band = st => T.tierForLevel(Math.max(1, ...(st.party || []).map(id => ((st.roster || []).find(u => u.id === id) || {}).level || 1)));
    const keyOf = (st, id) => C.factionOwner(st, id) || (C.NODES[id] || {}).faction || 'none';
    const won = (st, f, style) => { const un = (st.world.shops || {}).un || {}, of = k => ((un[k] || {})[style]) | 0; return f === 'realm' ? Math.max(of('realm'), ...Object.keys(un).filter(k => C.absorbed(st, k)).map(of)) : of(f); };
    const level = (st, f, style) => { const b = band(st); return Math.min(b, Math.max(1, b - K.behind, won(st, f, style))); };
    // the tier a place sells in one style (a village's or a town's narrower kind goes by its style: C.LOOT.kinds)
    C.shopLevel = (st, id, style) => level(st, keyOf(st, id), style);
    C.shopJob = function (st, id, style) { // what the shopkeeper asks here now: { style, tier (that it opens), faction, job, wait (days) } or null when there is nothing better to open
      const n = C.NODES[id]; if (!n || !(n.shopStyles || []).includes(style)) return null; const f = keyOf(st, id), lv = level(st, f, style); if (lv >= band(st)) return null;
      const s = store(st), human = n.region === 'human', all = K.jobs[style].filter(j => (human || !j.human) && (!n.shopKind || j.kinds.split(' ').includes(n.shopKind))), pool = all.length > 1 ? all.filter(j => j.id !== s.last[style]) : all;
      return { style, faction: f, tier: lv + 1, job: pool[hsh(C.tavernLuck(st) + f + '|' + style + '|' + lv) % pool.length], wait: Math.max(0, (s.quiet[f + '|' + style] || 0) - day(st)) };
    };
    C.shopJobs = function (st, id) { const sv = C.nodeServices(st, id); return sv && sv.shop ? (C.NODES[id].shopStyles || []).map(s => C.shopJob(st, id, s)).filter(x => x && !x.wait) : []; };
    C.shopJobStart = function (st, id, style) {
      if (st.world.location !== id) return { ok: false, reason: 'You are not there' }; const sv = C.nodeServices(st, id), w = sv && sv.shop ? C.shopJob(st, id, style) : null;
      if (!w) return { ok: false, reason: 'They have no work for you' }; if (w.wait) return { ok: false, reason: 'Give them a few days' };
      const j = Object.assign({}, w.job); if (!j.map) j.map = C.mapFor(st, C.areaOf(id));
      const lv = C.fightLevel(st), n = Math.max(3, Math.min(6, C.fightParty(st, j.map))), b = J.build(j, lv, null, n);   // as many foes as the party, so one job is one fair fight
      C.ENCOUNTERS.shop_job = { name: b.name, map: b.map, rec: lv, enemyFaction: 'outlaws', small: true, favorFight: true, once: false, text: b.text, shopJob: { f: w.faction, style, tier: w.tier, id: j.id, win: j.win, lose: j.lose },
        enemies: b.enemyBuilds.slice(0, n).map(e => ({ primary: e.primary, name: e.name, keepClass: true })), objective: b.objective, extras: b.extras, positions: b.positions || null, reward: { xp: 50 + 12 * lv, gold: 10 + 4 * lv } };
      return { ok: true, enc: 'shop_job' };
    };
    C.shopWhose = (st, f, style) => { const s = { smith: 'smith, weapon and heavy armor shop', outfitter: 'outfitter, bow and leather shop', arcanum: 'arcanum, wand, robe and accessory shop' }[style]; return f === 'none' || !D.factions[f] ? 'every free ' + s : 'every ' + s + ' of ' + C.tvName(f); };
    { const ae0 = C.applyEncounterResult; C.applyEncounterResult = function (st, encId, opt, res) {
        const w = encId === 'shop_job' && C.ENCOUNTERS.shop_job ? C.ENCOUNTERS.shop_job.shopJob : null, out = ae0.apply(this, arguments); if (!w || !out || !out.ok || !res) return out;
        const s = store(st); s.last[w.style] = w.id;
        if (res.won) { const u = s.un[w.f] = s.un[w.f] || {}; u[w.style] = Math.max(u[w.style] | 0, w.tier); delete s.quiet[w.f + '|' + w.style]; const t = C.shopWhose(st, w.f, w.style); out.findText = w.win + ' From now on, ' + t + ' has better goods to sell.'; }
        else { s.quiet[w.f + '|' + w.style] = day(st) + K.quiet; out.findText = w.lose + ' The shopkeeper may ask again in a few days.'; }
        C.relNews(st, out.findText, 'news'); out.shopJob = { won: !!res.won, style: w.style, tier: w.tier, faction: w.f }; return out; }; }
    { const ng0 = C.newGame; C.newGame = function () { const st = ng0.apply(this, arguments); store(st); return st; }; }
    { const rp0 = S.repair; S.repair = function () { const r = rp0.apply(this, arguments), st = r && r.state; if (!st || !st.world) return r; const o = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
        if (!st.world.shops) { const s = store(st), b = band(st); if (b > 1) [...new Set(Object.keys(C.NODES).filter(k => C.NODES[k].shopStyles).map(k => keyOf(st, k)))].forEach(f => { s.un[f] = {}; Object.keys(STY).forEach(k => { s.un[f][k] = b; }); }); }   // a save from before the jobs keeps what its shops sold
        else { const s = st.world.shops; s.un = o(s.un); s.quiet = o(s.quiet); s.last = o(s.last); } return r; }; }
    C.validateShopJobs = function () {
      const p = [], seen = new Set(), list = []; Object.keys(STY).forEach(s => { const l = K.jobs[s] || []; if (l.filter(j => !j.human).length < 2) p.push(s + ': needs two jobs for any land'); l.forEach(j => { list.push(j); if (seen.has(j.id)) p.push('job id used twice: ' + j.id); seen.add(j.id); ['name', 'text', 'win', 'lose'].forEach(k => { if (!j[k]) p.push(j.id + ': needs ' + k); }); if (!j.map && !j.objective) p.push(j.id + ': needs an objective'); j.foes.forEach(e => { if (!D.classes[e.primary]) p.push(j.id + ': unknown class ' + e.primary); }); if (!!j.map !== !!j.human) p.push(j.id + ': a fixed map is for human land'); }); });
      Object.entries(C.LOOT.kinds).forEach(([k, x]) => { if (!K.jobs[x.style].some(j => !j.human && j.kinds.split(' ').includes(k))) p.push(k + ': needs a job for any land'); }); list.forEach(j => (j.kinds || '?').split(' ').forEach(k => { if (!C.LOOT.kinds[k]) p.push(j.id + ': unknown kind ' + k); }));
      return p;
    };
    return true;
  }
  if (!go()) { let n = 0; (function wait() { if (go()) return; if (++n < 400 && typeof setTimeout === 'function') setTimeout(wait, 25); })(); }
})();
