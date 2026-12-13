// Monster variants and new creatures (2026-12-12): the twenty-eight units load, scale with level, have their art, and fight under the AI.
// Run: node serve.js &  then  NODE_PATH=$(npm root -g) node tmonster_variants.js
const fs = require('fs'); let fails = 0; const ok = (n, c) => { console.log((c ? 'PASS ' : 'FAIL ') + n); if (!c) fails++; };
const w = require('./real_ld.js')(), D = w.GAME_DATA, LO = w.GAME_LOADOUT, C = w.GAME_CAMPAIGN;
const NEW = { snow_wolf: 'dire_wolf', frost_bear: 'cave_bear', frost_spider: 'giant_spider', venom_spider: 'giant_spider', ice_golem: 'stone_golem', water_elemental: 'storm_elemental', bog_ooze: null,
  giant_bat: null, scorpion: null, marsh_crab: null, man_eater: null, acid_ooze: null, cave_worm: null,
  imp: null, watching_eye: null, mimic: null, minotaur: null, crowned_slime: null,
  venom_imp: 'imp', storm_eye: 'watching_eye', shadow_wolf: 'dire_wolf', ironhide_bear: 'cave_bear', vampire_bat: 'giant_bat', echo_bat: 'giant_bat', vine_scorpion: 'scorpion', sun_scorpion: 'scorpion', crystal_crab: 'marsh_crab', pearl_crab: 'marsh_crab', nightshade: 'man_eater', blood_lily: 'man_eater', grave_worm: 'cave_worm', ironjaw_worm: 'cave_worm', moss_golem: 'stone_golem', moss_jelly: 'bog_ooze', plague_ghoul: 'ghoul', fallen_zealot: 'ghoul', mad_wisp: 'banshee', mourning_dryad: 'banshee', venom_archer: 'bone_archer', spellbone_archer: 'bone_archer', venom_whelp: 'drake_whelp', shadow_whelp: 'drake_whelp', void_drake: 'elder_drake', radiant_drake: 'elder_drake', mire_basilisk: 'basilisk', jade_basilisk: 'basilisk', void_maw: 'maw_horror', fungal_maw: 'maw_horror', storm_imp: 'imp', storm_minotaur: 'minotaur', radiant_eye: 'watching_eye', radiant_crowned_slime: 'crowned_slime', iron_mimic: 'mimic', gilded_mimic: 'mimic', lava_minotaur: 'minotaur', ember_crowned_slime: 'crowned_slime' };
const ids = Object.keys(NEW);
ok('all fifty-six are monsters with their skills', ids.every(i => { const c = D.classes[i]; return c && c.monster && !c.selectable && c.ab.every(a => D.abilities[a]); }));
// every creature, old and new: its ranged skills were once refused as "Needs a ranged weapon" (Venom Spit, Bone Shard)
ok('no monster skill needs a weapon it cannot carry', Object.keys(D.classes).filter(i => D.classes[i].monster).every(i => D.classes[i].ab.every(a => !LO.weaponBlocked(LO.derive(i, {}, []), D.abilities[a]))));
ok('variants keep their base stats', ids.every(i => !NEW[i] || ['hp', 'pa', 'ma', 'spd', 'mv', 'jump'].every(k => D.classes[i][k] === D.classes[NEW[i]][k])));
ok('each has a bestiary entry with a home', ids.every(i => C.BEASTS[i] && C.BEASTS[i].hab));
ok('none is placed on the map yet', C.MONSTER_SETS.every(s => s.enemies.every(e => !ids.includes(e.primary))));
ok('each has a board sheet and a portrait', ids.every(i => ['sprites/mon/', 'sprites/gai/mon/'].some(d => fs.existsSync(__dirname + '/../game/' + d + i + '.png')) && fs.existsSync(__dirname + '/../game/portraits_gai/' + i + '.png')));
(async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2 }), errs = [], seen = new Set();
  p.on('pageerror', e => errs.push(e.message)); p.on('response', r => { if (/sprites\/mon\//.test(r.url()) && r.ok()) seen.add(r.url().split('/').pop().replace('.png', '')); });
  await p.goto(process.env.GAME_URL || 'http://localhost:8766/index.html'); await p.waitForTimeout(2500);
  // levels: everything finite and growing
  const lv = await p.evaluate(ids => ids.map(i => [1, 25, 50].map(level => { Battle.start({ playerBuilds: [{ primary: i, level }], enemyBuilds: [{ primary: 'squire', level }], map: 'classic_ridge', hideOverlay: true });
    const u = units[0]; return [u.max, u.pa, u.ma].concat(u.ab.map(a => { const s = LO.skillCalc(u, LO.resolve(u, AB[a]), a); return s ? s.total : 0; })); })), ids);
  ok('stats and skill numbers are finite at levels 1, 25 and 50', lv.every(x => x.every(r => r.every(Number.isFinite))));
  ok('health grows with level', lv.every(x => x[1][0] > x[0][0] * 2 && x[2][0] > x[1][0]));
  if (process.env.SHOW) ids.forEach((i, n) => console.log(i, JSON.stringify(lv[n])));
  // a fresh page with the AI off: a level-check fight left running would go on to hit units in the fights below
  await p.reload(); await p.waitForTimeout(2500); await p.evaluate(() => { window.ai = async () => {}; });
  // each new skill lands what its card says
  const fx = await p.evaluate(async () => { window.__ai = window.ai; window.ai = async () => {}; const old = Math.random; Math.random = () => 0.5; const out = {};
    for (const [id, skill, want] of [['snow_wolf', 'm_frost_fang', 'chill'], ['frost_bear', 'm_ice_stomp', 'chill'], ['frost_spider', 'm_frost_spit', 'chill'], ['venom_spider', 'm_venom_bite', 'poison,sickened'],
      ['ice_golem', 'm_freeze_burst', 'chill'], ['water_elemental', 'm_cold_touch', 'slow'], ['water_elemental', 'm_tidal_surge', ''], ['bog_ooze', 'm_acid_splash', 'exposed'],
      ['giant_bat', 'm_leech_bite', ''], ['scorpion', 'm_pincer', 'root'], ['scorpion', 'm_stinger', 'poison'], ['marsh_crab', 'm_claw_crush', 'exposed'], ['man_eater', 'm_devour', ''], ['acid_ooze', 'm_corrosive_touch', 'exposed'],
      ['imp', 'm_fire_dart', ''], ['imp', 'm_pilfer', ''], ['watching_eye', 'm_eye_beam', ''], ['mimic', 'm_chomp', 'root'], ['minotaur', 'm_great_cleave', ''], ['minotaur', 'm_bellow', 'fear'], ['crowned_slime', 'm_engulf', 'slow'],
      ['venom_imp', 'm_poison_dart', 'poison'], ['storm_eye', 'm_spark', ''], ['gilded_mimic', 'm_coin_burst', 'blind'], ['lava_minotaur', 'm_molten_cleave', 'burn'], ['ember_crowned_slime', 'm_magma_splash', 'burn']]) {
      Battle.start({ playerBuilds: [{ primary: id, level: 5 }], enemyBuilds: [{ primary: 'warrior', level: 5 }], map: 'classic_ridge', hideOverlay: true });
      await new Promise(res => setTimeout(res, 300)); HT.forEach(r => r.fill(0)); ROCKS.length = 0;
      const [u, t] = units; u.x = 3; u.y = 3; t.x = 4; t.y = 3; t.hp = t.max = 500; u.mana = 99; active = u; spent = 0; bonus = 20; u.cd = {};
      const r = act(u, skill, t, { x: 4, y: 3 }); if (r && r.then) await r; if (u.cast) resolveCast(u);
      out[skill] = { hurt: 500 - t.hp, has: want.split(',').filter(Boolean).every(k => t.st[k]), moved: t.x !== 4 || t.y !== 3 };
    }
    Math.random = old; window.ai = window.__ai; return out; });
  ok('each new skill hurts and lands its status', Object.values(fx).every(x => x.hurt > 0 && x.has));
  ok('Tidal Surge pushes', fx.m_tidal_surge.moved);
  // the skills that move someone, heal or guard the user
  const mv = await p.evaluate(async () => { window.__ai = window.ai; window.ai = async () => {}; const out = {};
    for (const [id, skill, x] of [['man_eater', 'm_vine_lash', 6], ['cave_worm', 'm_burrow', 6], ['giant_bat', 'm_leech_bite', 4], ['man_eater', 'm_devour', 4], ['marsh_crab', 'm_shell_up', 4], ['iron_mimic', 'm_harden', 4], ['giant_bat', 'm_screech', 4]]) {
      Battle.start({ playerBuilds: [{ primary: id, level: 5 }], enemyBuilds: [{ primary: 'warrior', level: 5 }], map: 'classic_ridge', hideOverlay: true });
      await new Promise(res => setTimeout(res, 300)); HT.forEach(r => r.fill(0)); ROCKS.length = 0;
      const [u, t] = units; u.x = 3; u.y = 3; t.x = x; t.y = 3; t.hp = t.max = 500; u.hp = 5; u.mana = 99; active = u; spent = 0; bonus = 20; u.cd = {};
      const r = act(u, skill, skill === 'm_shell_up' ? u : t, { x: skill === 'm_shell_up' ? 3 : x, y: 3 }); if (r && r.then) await r; await new Promise(res => setTimeout(res, 300));
      out[skill] = { healed: u.hp > 5, tx: t.x, ux: u.x, shield: u.st.shield || 0, silence: t.st.silence || 0 };
    }
    window.ai = window.__ai; return out; });
  if (process.env.SHOW) console.log(JSON.stringify(mv));
  ok('Vine Lash drags the foe closer', mv.m_vine_lash.tx < 6);
  ok('Burrow surfaces past the foe', mv.m_burrow.ux > 6);
  ok('Leech Bite and Devour heal the biter', mv.m_leech_bite.healed && mv.m_devour.healed);
  ok('Shell Up shields and Screech silences', mv.m_shell_up.shield > 0 && mv.m_harden.shield > 0 && mv.m_screech.silence > 0);
  if (process.env.SHOW) console.log(JSON.stringify(fx));
  // the rest of the new skills: a pull, a charge, a rush past, a mana drain and a brood
  const x2 = await p.evaluate(async () => { window.__ai = window.ai; window.ai = async () => {}; const out = {};
    for (const [id, skill, x] of [['mimic', 'm_tongue_lash', 6], ['minotaur', 'm_charge', 4], ['imp', 'm_pilfer', 4], ['crowned_slime', 'm_call_brood', 6]]) {
      Battle.start({ playerBuilds: [{ primary: id, level: 5 }], enemyBuilds: [{ primary: 'wizard', level: 5 }], map: 'classic_ridge', hideOverlay: true });
      await new Promise(res => setTimeout(res, 300)); HT.forEach(r => r.fill(0)); ROCKS.length = 0;
      const [u, t] = units; u.x = 3; u.y = 3; t.x = x; t.y = 3; t.hp = t.max = 500; u.mana = 99; active = u; spent = 0; bonus = 20; u.cd = {}; t.mana = 4; const n = units.length;
      const r = skill === 'm_call_brood' ? summon(u, skill, 2, 3) : act(u, skill, t, { x, y: 3 }); if (r && r.then) await r; if (u.cast) resolveCast(u); await new Promise(res => setTimeout(res, 300));
      out[skill] = { tx: t.x, ux: u.x, hurt: 500 - t.hp, mana: t.mana, brood: units.length > n && units[units.length - 1].job + ':' + units[units.length - 1].team };
    }
    window.ai = window.__ai; return out; });
  if (process.env.SHOW) console.log(JSON.stringify(x2));
  ok('Tongue Lash drags the foe closer', x2.m_tongue_lash.tx < 6);
  ok('Charge hits and carries the Minotaur forward', x2.m_charge.hurt > 0 && x2.m_charge.ux > 3);
  ok('Pilfer drains mana and never below zero', x2.m_pilfer.mana === 0);
  ok('Call the Brood adds an Acid Ooze on its side', x2.m_call_brood.brood === 'acid_ooze:P');
  // fights the AI plays for both sides
  // every new skill of the last batch does what its card says: hurts, afflicts, guards or heals
  const x3 = await p.evaluate(async list => { window.__ai = window.ai; window.ai = async () => {}; const old = Math.random; Math.random = () => 0.4; const out = [];
    for (const [id, skill] of list) {
      Battle.start({ playerBuilds: [{ primary: id, level: 5 }, { primary: 'squire', level: 5 }], enemyBuilds: [{ primary: 'warrior', level: 5 }], map: 'classic_ridge', hideOverlay: true });
      await new Promise(res => setTimeout(res, 300)); HT.forEach(r => r.fill(0)); ROCKS.length = 0;
      const u = units[0], friend = units[1], t = units[2], A = GAME_DATA.abilities[skill];
      u.x = 3; u.y = 3; t.x = 4; t.y = 3; friend.x = 2; friend.y = 3; friend.hp = 1; t.hp = t.max = 500; u.hp = Math.ceil(u.max / 2); u.mana = 99; active = u; spent = 0; bonus = 20; u.cd = {};
      const aim = A.k === 'self' || A.self ? u : t, r = act(u, skill, aim, { x: aim.x, y: aim.y }); if (r && r.then) await r; if (u.cast) resolveCast(u);
      const who = A.k === 'self' ? u : t, want = Object.keys(A.fx || {});
      out.push({ skill, ok: (A.k !== 'dmg' || t.hp < 500) && (A.k !== 'heal' || friend.hp > 1) && want.every(k => k === 'shield' ? who.st.shield > 0 : who.st[k]), hurt: 500 - t.hp });
    }
    Math.random = old; window.ai = window.__ai; return out; }, [['shadow_wolf', 'm_dread_howl'], ['ironhide_bear', 'm_iron_hide'], ['vampire_bat', 'm_blood_feast'], ['echo_bat', 'm_echo_screech'], ['vine_scorpion', 'm_vine_pincer'], ['sun_scorpion', 'm_sun_sting'], ['crystal_crab', 'm_crystal_ward'], ['pearl_crab', 'm_pearl_glow'], ['nightshade', 'm_pollen'], ['blood_lily', 'm_blood_bloom'], ['ironjaw_worm', 'm_iron_jaws'], ['moss_jelly', 'm_moss_splash'], ['plague_ghoul', 'm_plague_bite'], ['fallen_zealot', 'm_profane_smite'], ['mad_wisp', 'm_mad_whisper'], ['mourning_dryad', 'm_root_lament'], ['venom_archer', 'm_venom_arrow'], ['spellbone_archer', 'm_spell_arrow'], ['venom_whelp', 'm_venom_breath'], ['shadow_whelp', 'm_shadow_breath'], ['void_drake', 'm_void_breath'], ['radiant_drake', 'm_radiant_breath'], ['mire_basilisk', 'm_mire_spit'], ['jade_basilisk', 'm_jade_gaze'], ['fungal_maw', 'm_spore_gaze'], ['storm_imp', 'm_spark_dart'], ['storm_minotaur', 'm_thunder_roar'], ['radiant_eye', 'm_sun_beam'], ['radiant_crowned_slime', 'm_light_splash'], ['moss_golem', 'm_regrow'], ['void_maw', 'm_devour']]);
  ok('each of the new race skills does what its card says', x3.every(o => o.ok), x3.filter(o => !o.ok).map(o => o.skill + ':' + o.hurt).join(' '));
  // the bestiary's race list covers every monster once, three versions to a race (the Barrow King stands alone)
  const rc = await p.evaluate(() => { const C = GAME_CAMPAIGN, ids = C.BEAST_RACES.flatMap(r => r.of); return { n: ids.length, uniq: new Set(ids).size, beasts: Object.keys(C.BEASTS).length, known: ids.every(i => C.BEASTS[i]), odd: C.BEAST_RACES.filter(r => r.of.length !== 3).map(r => r.id).join() }; });
  ok('every monster belongs to one race, three to a race', rc.n === 70 && rc.uniq === 70 && rc.beasts === 70 && rc.known && rc.odd === 'barrow_king', JSON.stringify(rc));
  const used = new Set(); let turns = 0;
  for (const [mine, theirs] of [[['snow_wolf', 'frost_bear', 'frost_spider', 'ice_golem'], ['venom_spider', 'water_elemental', 'bog_ooze', 'bog_ooze']], [['venom_spider', 'water_elemental', 'bog_ooze'], ['snow_wolf', 'frost_spider', 'frost_bear']],
    [['giant_bat', 'scorpion', 'marsh_crab'], ['man_eater', 'acid_ooze', 'cave_worm']], [['man_eater', 'acid_ooze', 'cave_worm', 'giant_bat'], ['scorpion', 'marsh_crab', 'snow_wolf', 'ice_golem']],
    [['imp', 'watching_eye', 'mimic'], ['minotaur', 'crowned_slime']], [['minotaur', 'crowned_slime'], ['imp', 'watching_eye', 'mimic', 'ice_golem']],
    [['storm_imp', 'storm_eye', 'iron_mimic', 'storm_minotaur', 'radiant_crowned_slime'], ['venom_imp', 'radiant_eye', 'gilded_mimic', 'lava_minotaur', 'ember_crowned_slime']]]) {
    await p.reload(); await p.waitForTimeout(1800);
    await p.evaluate(([mine, theirs]) => { const mk = i => ({ primary: i, level: 8 }); Battle.start({ playerBuilds: mine.map(mk), enemyBuilds: theirs.map(mk), map: 'classic_ridge', hideOverlay: true });
      GAME_DATA.combatRules.ai.thinkDelayMs = 0; GAME_DATA.combatRules.ai.moveStepMs = 0;
      setInterval(() => { if (!over && !busy && active && !isAI(active)) { busy = true; (async () => { try { for (let n = 0; n < 6 && !over && active.hp > 0; n++) { busy = false; const more = await aiStep(active); busy = true; if (!more) break; } } finally { busy = false; } if (!over) endTurn(); })(); } }, 30); }, [mine, theirs]);
    await p.waitForTimeout(20000);
    const r = await p.evaluate(() => ({ turns: TURN, used: LOG.filter(e => e.ab).map(e => e.ab) })); turns += r.turns; r.used.forEach(a => used.add(a));
  }
  ok('seven AI fights run', turns > 20);
  console.log('art loaded:', [...seen].join(), '\nskills the AI used:', [...used].join(), '| turns', turns);
  ok('no page errors', !errs.length); if (errs.length) console.log(errs.slice(0, 5));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
