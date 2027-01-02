// Runs the tests a change can break, once, and prints only what failed.
//   node run.js              tests picked from the files changed against origin/main
//   node run.js tmap thud    just these
//   node run.js --list       show the picks, run nothing
//   node run.js --all        everything (slow; only when the user asks)
// Known failures are in known_fails.json. Exit code 1 means a new failure.
const fs = require('fs'), path = require('path'), { execSync, spawn, spawnSync } = require('child_process');
const here = __dirname, root = path.join(here, '..');

// changed file (under game/) -> tests. Every matching line adds its tests; tload is added for any game file.
const RULES = [
  [/^index\.html$/, 'tparity trules thud tcamera'],
  [/^screen_scale\.js$/, 'tscreen_scale'],
  [/^ambience\.js$/, 'tambience'],
  [/^data\/scenes\.js$/, 'tambience tscenes'],
  [/^data\/simEngine\.js$/, 'tparity'],
  [/^data\/ai\.js$/, 'tai_vs'],
  [/^data\/effect_values\.js$/, 'teffects tai_vs'],
  [/^data\/(loadout|combatRules|shapes|triggers)\.js$/, 'tparity trules tpassives trunes treworks tnewskills ttenth talchemist tclass_tune'],
  [/^data\/lof\.js$/, 'tparity tlof'],
  [/^data\/water(_fill)?\.js$/, 'twater'],
  [/^data\/terrain\.js$/, 'tterrain tledge'],
  [/^data\/(classes|abilities)\.js$/, 'tparts tcostcurve teffects tkits tjp treworks tnewskills ttenth talchemist tclass_tune'],
  [/^data\/passives\.js$/, 'tpassives trunes teffects tparity'],
  [/^data\/(gear|gear_tiers)\.js$/, 'tgear tparts tloot'],
  [/^data\/uniques\.js$/, 't83 ticons trare_ui'],
  [/^data\/(maps|place_maps|battle_places|battle_wilds|siege_maps|arena_maps)\.js$/, 'tmaps tterrain tplaces'],
  [/^data\/(regions|places|roads_gen|campaign)\.js$/, 'tfight t85 tplaces ttutor_elf'],
  [/^data\/encounters\.js$/, 'tspawns tplace_monsters tfirst_scenes tfight tfight_text tdungeon thigh_dungeons'],
  [/^data\/gamestate\.js$/, 'tbench tparty t86'],
  [/^data\/gold_economy\.js$/, 'tgold'],
  [/^data\/(loot|places)\.js$/, 'tloot'],
  [/^data\/relations\.js$/, 't88 t88ui'],
  [/^data\/supply\.js$/, 't89 t89ui'],
  [/^data\/attacks\.js$/, 't90 t90ui t91 t91ui tassault tassault_ui'],
  [/^data\/unification\.js$/, 't92 t92ui'],
  [/^data\/policy\.js$/, 't93 t93ui'],
  [/^data\/plots\.js$/, 't94 t94ui'],
  [/^data\/conquest\.js$/, 't95 t95ui'],
  [/^data\/war_end\.js$/, 'twarend tswitch'],
  [/^data\/war_word\.js$/, 'twar_word'],
  [/^data\/peace_\w+\.js$/, 'tpeace tpeace2 tpeace_ui'],
  [/^data\/faction_life\.js$/, 'tfaction_life tfaction_life_ui'],
  [/^data\/hall_talks\.js$/, 'thall_talks thall_talks_ui'],
  [/^data\/faction_asks\.js$/, 'tfaction_asks tfaction_asks_ui'],
  [/^data\/faction_dilemmas\.js$/, 'tfaction_dilemmas tfaction_dilemmas_ui'],
  [/^data\/faction_favors\.js$/, 'tfaction_favors tfaction_favors_ui'],
  [/^data\/favor_\w+\.js$/, 'tfavor_fights tfavor_fights_ui tfavor_jobs tfavor_talk'],
  [/^data\/taverns\.js$/, 'ttavern ttavern_ui'],
  [/^data\/regulars\.js$/, 'tregulars tregulars_ui'],
  [/^data\/folk_talk\.js$/, 'tfolk_talk tfolk_talk_ui'],
  [/^data\/tavern_talk\.js$/, 'ttalk ttalk_ui ttavern_luck'],
  [/^data\/(warden_quests|faction_quests)\.js$/, 'twardens twardens_ui tscenes'],
  [/^data\/tutor\.js$/, 'ttutor ttutor_elf ttutor_elf_ui ttutor_ui ttutor_guide_ui ttutor_map_ui ttutor_battle_ui ttutor_fight_ui'],
  [/^data\/comrades_join\.js$/, 'tcomrade tcomrade_join'],
  [/^data\/comrade_stories\.js$/, 'tcomrade_story tcomrade_story_ui'],
  [/^data\/spawns\.js$/, 'tspawns tspawns_ui'],
  [/^data\/instincts\.js$/, 'tinstincts tinstincts_ui'],
  [/^data\/(team_tactics|ai)\.js$/, 'ttactics', 'tai_thrift', 'tai_setups'],
  [/^(data\/bosses|boss)\.js$/, 'tboss tmire tbig trelic_fight trelic_iriel trelic_uhl trelic_karnagh trelic_vorumak'],
  [/^fx_boss\.js$/, 'trelic_fight trelic_iriel trelic_uhl trelic_karnagh trelic_vorumak teffects'],
  [/^data\/relic_karnagh\.js$/, 'trelic_karnagh thollowcrest thollowcrest_ui'],
  [/^data\/relic_vorumak\.js$/, 'trelic_vorumak thollow_vale thollow_vale_ui'],
  [/^data\/relic_uhl\.js$/, 'trelic_uhl tvigil_road tvigil_road_ui'],
  [/^data\/relic_(fights|iriel)\.js$/, 'trelic_fight trelic_iriel'],
  [/^data\/hunts\.js$/, 'thunt'],
  [/^data\/(quest_scenes\w*|first_scenes)\.js$/, 'tquest_scenes tquest_scenes_ui tscenes'],
  [/^data\/(first_scenes\w*|roads)\.js$/, 'tfirst_scenes tfirst_scenes_ui tfirst_scenes_human_ui tfirst_scenes_lands_ui tfirst_scenes_south_ui'],
  [/^data\/silver_moth\.js$/, 'tsilver_moth tsilver_moth_ui tstrangers tscenes'],
  [/^data\/vigil_road\.js$/, 'tvigil_road tvigil_road_ui tsilver_moth tscenes'],
  [/^data\/hollowcrest\.js$/, 'thollowcrest thollowcrest_ui tvigil_road tscenes'],
  [/^data\/hollow_vale\.js$/, 'thollow_vale thollow_vale_ui tscenes'],
  [/^data\/wick_house\.js$/, 'twick_house twick_house_ui tscenes tmaps'],
  [/^data\/strangers\.js$/, 'tsilver_moth tstrangers tstrangers_ui tscenes'],
  [/^data\/(dungeon_scenes|quest_scenes)\.js$/, 'tdungeon_scenes tdungeon_scenes_ui tscenes'],
  [/^data\/first_scenes_capitals\.js$/, 'tfirst_scenes_capitals tfirst_scenes_capitals_ui tscenes'],
  [/^data\/rumor_finds\.js$/, 'trumor_finds trumor_finds_ui'],
  [/^data\/shop_unlocks\.js$/, 'tshop_unlocks tshop_unlocks_ui tloot tbands tmerchants'],
  [/^data\/merchants\.js$/, 'tmerchants tmerchants_ui trumor_finds'],
  [/^data\/arena\w*\.js$/, 'tarena_scenes tscene_arena'],
  [/^data\/(scenes|scene_talk|meetings)\.js$/, 'tscenes tscene tscene_meet'],
  [/^fx(_\w+)?\.js$/, 'tvfx tcamera ttravel'],
  [/^fx(_recipes|_sprites)?\.js$/, 'tfx_recipes'],
  [/^ground_marks\.js$/, 'tvfx'],
  [/^travel\.js$/, 'ttravel'],
  [/^(placeables\.js|props\/sk_)/, 'tplaceables'],
  [/^(city\.js|palace\.js|data\/city_maps\.js)$/, 'tcity'],
  [/^data\/(city_places|place_maps)\.js$/, 'tcity tplaces twater tscenes'],
  [/^data\/battle_cities\.js$/, 'tcity twater'],
  [/^data\/story_cities\.js$/, 'tcity tscenes tfavor_jobs'],
  [/^data\/room_maps\.js$|^rooms\.js$/, 'tscenes tscene tscene_meet tscene_camera'],
  [/^stairs\.js$/, 'tstairs tterrain'],
  [/^edges\.js$/, 'tedges tcamera'],
  [/^data\/siege_cities\.js$/, 'tcity tsiege tgate'],
  [/^data\/hall_maps\.js$/, 'tcity tsiege tstairs tprop_ground tprops'], // the indoor siege finals
  [/^(props(\.js|\/)|tex\/)/, 'tprops'],
  [/^data\/big_props\.js$/, 'tprop_ground tmaps tcity tplaces tscenes tsiege'],
  [/^item_icons\.js$|^icons\.png$/, 'ticons'],
  [/^(sprites\.js|sprites\/)/, 'tlpc_sprites tmonster_art tkey_sprites telf_art trelic_busts'],
  [/^(portraits\.js|portraits)/, 'tnpc telf_art trelic_busts'],
  [/^(shell|story_screens)\.js$/, 'twide'],
  [/^shell\.js$/, 'trare_ui trewards_ui tvictory tfirst_hour_ui'],
  [/^(mouse|shell)\.js$|^index\.html$/, 'tmouse'],
  [/^data\/meet_classes\.js$/, 'tmeet_classes'],
  [/^data\/world_road\.js$/, 'tswitch tplaytest_dec31'],
  [/^data\/(favor_jobs\w*|intrigue_cast)\.js$/, 'tplaytest_dec31'],
];
// shell.js, story_screens.js and index.html hold many screens: name that screen's test as well.
const SCREENS = /^(shell|story_screens)\.js$|^index\.html$/;
const HELPERS = ['run', 'serve', 'real_ld', 'stub_ld', 'scene_prep'];

const exists = t => fs.existsSync(path.join(here, t + '.js'));
const src = t => fs.readFileSync(path.join(here, t + '.js'), 'utf8');
const git = c => execSync('git ' + c, { cwd: root }).toString().split('\n').filter(Boolean);

const args = process.argv.slice(2), list = args.includes('--list'), named = args.filter(a => !a.startsWith('--'));
let picks = new Set(named.map(n => n.replace(/\.js$/, ''))), notes = [];
if (args.includes('--all')) fs.readdirSync(here).filter(f => f.endsWith('.js')).forEach(f => { const t = f.slice(0, -3); if (!HELPERS.includes(t) && t !== 'tinstincts_sim' && t !== 'tai_trace') picks.add(t); });
else if (!picks.size) {
  let base = 'HEAD'; try { base = git('merge-base HEAD origin/main')[0]; } catch (e) { notes.push('no origin/main: looking at uncommitted files only'); }
  const changed = [...new Set([...git('diff --name-only ' + base), ...git('ls-files --others --exclude-standard')])];
  for (const f of changed) {
    if (f.startsWith('tests/')) { const t = path.basename(f, '.js'); if (/^tests\/t\w+\.js$/.test(f) && exists(t)) picks.add(t); continue; }
    if (!f.startsWith('game/')) continue;
    const g = f.slice(5); let hit = false; picks.add('tload');
    for (const [re, tests] of RULES) if (re.test(g)) { hit = true; tests.split(' ').forEach(t => picks.add(t)); }
    if (SCREENS.test(g)) notes.push(g + ': if a screen changed, also run its test by name (node run.js <test>)');
    else if (!hit) notes.push(g + ': no rule, only tload picked');
  }
}
const missing = [...picks].filter(t => !exists(t)); missing.forEach(t => notes.push('no such test: ' + t));
picks = [...picks].filter(exists);
[...new Set(notes)].forEach(n => console.log('note: ' + n));
console.log(picks.length ? 'tests: ' + picks.join(' ') : 'no tests to run');
if (list || !picks.length) process.exit(missing.length ? 1 : 0);

// node tests first, then browser tests one at a time (two at once makes the slow ones flaky).
// Some tests serve port 8766 themselves, so they run after serve.js has stopped.
const browser = t => /require\(['"]playwright/.test(src(t)), ownPort = t => /createServer/.test(src(t));
const order = [picks.filter(t => !browser(t)), picks.filter(t => browser(t) && !ownPort(t)), picks.filter(t => browser(t) && ownPort(t))];
const env = { ...process.env }; try { env.NODE_PATH = env.NODE_PATH || execSync('npm root -g').toString().trim(); } catch (e) {}
const known = JSON.parse(fs.readFileSync(path.join(here, 'known_fails.json'), 'utf8'));
let bad = 0, old = 0;
function run(t) {
  const r = spawnSync('node', [t + '.js'], { cwd: here, env, encoding: 'utf8', timeout: 600000, maxBuffer: 1 << 26 });
  const out = (r.stdout || '') + (r.stderr || ''), fails = out.split('\n').filter(l => /^(FAIL\b|✗)/.test(l));
  const fresh = fails.filter(l => !(known[t] || []).some(k => l.includes(k)));
  old += fails.length - fresh.length;
  if (fresh.length) { bad++; console.log('FAILED ' + t); fresh.forEach(l => console.log('  ' + l.slice(0, 300))); }
  else if (r.status !== 0 && !fails.length) { bad++; console.log('CRASHED ' + t + (r.error ? ' (' + r.error.code + ')' : '')); console.log(out.trim().split('\n').slice(-8).join('\n').slice(0, 900)); }
}
(async () => {
  order[0].forEach(run);
  if (order[1].length) {
    const srv = spawn('node', ['serve.js'], { cwd: here, env, stdio: 'ignore' });
    await new Promise(r => setTimeout(r, 1000));
    try { order[1].forEach(run); } finally { srv.kill(); }
    await new Promise(r => setTimeout(r, 500));
  }
  order[2].forEach(run);
  console.log(`${picks.length} run, ${bad} with new failures, ${old} known failures ignored`);
  process.exit(bad || missing.length ? 1 : 0);
})();
