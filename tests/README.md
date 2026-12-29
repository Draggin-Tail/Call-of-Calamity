# Tests

**Use `node run.js`.** It picks the tests from the files changed against `origin/main`, starts the server itself and prints only new failures (old ones are in `known_fails.json`; remove an entry when its test is fixed). `--list` shows the picks, `--all` runs everything (slow). The sections below are for running a test by hand.

All tests run from this folder with Node 22. They load the game from `../game` (set `GAME_DIR` to use another copy).

## Node tests (no browser)

```
cd tests
node tbench.js | grep -v ^PASS
```

Each prints `PASS`/`FAIL` lines and ends with `ALL PASS` (or `ALL OK`), or a count of failures.

- `real_ld.js` loads the real game files into a fake `window` and returns it. Env switches: `NOGOLD=1`, `NOLOOT=1` leave out the gold and loot layers; `ARENA=1` adds the arena.
- `stub_ld.js` is the older stand-in loader some tests use via `LD=./stub_ld.js`.
- `tjp.js` loads only `classes`, `abilities` and `gamestate` with `vm`.

## Browser tests (Playwright)

Start the server, then run the test:

```
node serve.js &            # serves ../game on http://localhost:8766
NODE_PATH=$(npm root -g) node tparty_ui.js
```

`tload.js` starts its own server, so stop `serve.js` first. `GAME_URL` overrides the page address.

## Baseline (game build of 2026-11-28)

| Test | Kind | Result |
|---|---|---|
| t83 uniques (40 since phase 4d; the strongholds give their leaders' pieces) | node | pass |
| tparts the parts model (phase 1; replaces t84): tags and elements on every skill, level-1 numbers against `parts_level1.json` (retaken after the phase 3 class pass, Phase 4 and the Phase 5 Speed trades), one Attack coefficient per weapon family, the tier stat ladder, defence per part, damage over time, resist statuses, hybrids and axes, weapon needs, the Monk and Ascetic lock, old saves | node | pass |
| tspeed Phase 5, Speed: the seven retuned classes and their pools, plate -1, Tower Shield ranged cover, the one-grade Swift Charm and its gating, the old-save repair | node | pass |
| tlevel level and tiers (phase 2): level factor, gear growth, mana and regeneration (no NaN), skill numbers from stats, falls and gear amounts | node | pass |
| tgear ten gear tiers: ladder names, the x8 gear curve, armour tables, hybrid lines and hybrid tiers, migration of seven-tier saves | node | pass; tier 11: the elemental items, the weapon rider and signature statuses, level 50 finds |
| t85 node ownership (phase 1) | node | pass |
| t86 one faction at a time, rival markups, Banner capital (phase 2) | node | pass |
| t87 the two new Moot claimants (the Long Ledger, Archon Ilvane) | node | pass |
| t88 relations between factions: drift, wars, alliances, the council, levers, ideals (phase 3a) | node | pass |
| t89 supply and garrisons: supply paths, isolation stages, defection, regrowth (phase 3b) | node | pass |
| t90 AI attacks: marching, the muster and margin, war weariness, the defender's answer, redeployment, warning, cooldown, settling, armies moving in, stepping in, overextension, rallying at home, suing for terms (phase 3c) | node | pass |
| t91 sieges: stages by place type, a roll per stage, stepping in at a stage, the last stand, the capital rule, wiping a faction out (phase 3d) | node | pass |
| t92 human unification: the Moot's coronation, war victories (alone, with an ally, with the Hearthwatch), flavours, places and capitals, standing carried over, ranks ending, the hand-over, closed quest chains, old saves (phase 4a) | node | pass |
| t93 the realm's policy dials: taxes on its shops, patrols and road fights, the toll posts, magic law on apprentices, hedge-mages and the boards, war posture; the boards' hand-over to the realm's land (phase 4b) | node | pass |
| t94 the realm's plotters: cells, finding (rumours, the realm's contract, informers) and clearing them, the reveals, the clock, the rising, the stronghold (shown, foiled, crushed), old saves, sync; the core and flavoured beats (phase 4c) | node | pass |
| t95 the player's wars: ordering an attack, the motion against the Hearthwatch, the Hearthwatch never an AI target, the Priory as its capital, its fall and the refuges, capital gear, the plotters' leaders' pieces, sync, the united realm (phase 4d) | node | pass |
| ttavern_luck each game has its own luck in the taverns, the same again on a reload | rules | pass |
| ttavern taverns v2 phase A: keepers (15 written, the rest built per place), familiarity in words, the known-face news price, a regular's settled whispers and extra rumours, a friend's keeper job and talk, cooling, a change of owner, saves | node | pass |
| tregulars taverns v2 phase B: the twelve regulars, nights in, steps and what they wait for, the five rewards, faction regulars at war and after a fall, wanderers dropping in, saves | node | pass |
| ttalk taverns v2 phase C part 1: faction talk and general rumours (the data, 25 lines a faction, compass directions, where-lines and wars and allies from the live world, every kind, human factions only, the dossier, stories settled by a visit and by the keeper; general rumours by area, abroad and old tales, never twice, arrival notes; the realm, saves) | node | pass |
| tfaction_life faction life phase A: the data, greetings by rank and place (once a day, no repeats, promotion, siege, rival ground, the Hearthwatch's goodwill), the hall's rooms and people by rank, the Syndicate mentor swap, away people, lines that follow wars and lost places, saves | node | pass |
| tfolk_talk beyond the halls phases 1 to 3: the 15 keepers, five wanderers, three informants and twelve regulars: topics opened by familiarity, war or quiet voice, the memory line (told once, again on change or after a month), dossier lore, replaced keepers, old saves | node | pass |
| tquestfight_once a quest fight is settled at once (no second prompt), and one from the "Something needs you" sheet gets the full victory screen | browser | pass |
| tstoryfight_ui a story fight from the "Something needs you" sheet lets you deploy anyone at home, up to the fight's limit | browser | pass |
| teffects effect values (design/effect_values.md): every status field, status, trigger and skill key has a price (`game/data/effect_values.js`); harmful statuses cost their bearer, helpful ones are worth something; stun, fade, stacks, damage over time; every player skill prices. `LIST=1` prints each player skill's extras at the balance reference | node | pass |
| twide wide screens: the map fills the width, a place opens in a panel beside a live map, other sheets dim it, tabs in two columns, a road stop in the middle, a resize or a turn keeps the spot; upright tablets and phones keep the bottom sheet (`SHOTS=<folder>` saves pictures) | browser | pass |
| tmouse mouse controls on the battle board and the world map: drag pans, the wheel zooms on the pointer, a right-click explains, a held left button does not; a finger still holds | browser | pass |
| tcostcurve the AP curve lives in the skill coefficients: plain damage skills (no riders) average 4.7 / 5.2 / 6.0 per AP at 1 / 2 / 3 AP, within 10% (`VERBOSE=1` lists them); no hidden multiplier; cards match the parts; damage over time ticks as written | node | fail (see below) |
| tscreen_scale the interface's one scale on small phones, phones, tablets and computers: real taps, Confirm beside the tile, the world map, a turned tablet, a resized window (`SHOTS=<folder>` saves pictures) | browser | pass |
| tguide_fixes Stone Toss needs no ranged weapon; the guided first fight is debt-collectors and the Syndicate's word matches what was fought | node | pass |
| telf_art wood elf class art: every listed sheet and portrait exists, wood elves use them on the board and in portraits, humans and unfinished classes keep the human art | browser | pass |
| tcomrade comrades and their classes (design/comrade_classes.md): the registry, S.makeComrade, two starting skills, story-locked skills (S.comradeStory), the class kept to its comrade (class change, repair, entry classes), the build's comrade id, the Outrider's data | node | pass |
| tcomrade_ui the comrade classes in battle: the Outrider (Long Odds, each skill, Saddle-Born), the Witch-hunter (Witchfire gained, spent and fading, Break the Word, mana drain, Unbent Faith, Chain the Caster, Null Ground, Pyre, Steel Mind), the Crier (each law, its reach, lawbreakers and Witness, Outlaw, Pardon, the King's Writ, Steady Voice), the Reckoner (loans over two turns, liens and their tally, Call In, Ledger Strike, Compound Interest, Garnish, Forgive the Debt, Foreclose, Collector, Good Credit), the Carter (the cart placed and moved, blocking, mending, Lantern Hung, Hearth Kettle, Whip Up and Runaway Cart with shoves and a rider, steep ground, Stores, Brace the Wheels, breaking it, Mule Sense, Steady Hands), each comrade's own art in any class, and an AI fight | browser | pass |
| tcomrade_join comrades joining the game: the five join scenes at their join points, "Not yet", the path head start, waiting for room, parting ways and coming back, following you out or going (a faction at war), a faction's fall, the empty common-room stool, old saves with Thorne | node | pass |
| tcomrade_story Marsh's and Thorne's stories: each step's journal job and its week's wait, the scenes, fights won and lost, every choice and its effect (forgery found, the Second Book, Brask's chair, Thorne reformed or gone), the story skills, a comrade away or parted | node | pass |
| tcomrade_story_ui story fights in the engine: a comrade who must not fall, one who must deploy (can't be sent back or swapped out), the objective line | browser | pass |
| tbands | node | pass |
| tbench | node | pass |
| tfight | node | pass |
| tgold | node | pass |
| tjp (comrade classes left out of the unlock gates, 2026-12-18; Tier 3 unlock cap widened to 4,200, 2026-12-06; Tier 2 unlock range widened to 1,250 and the fixed Tier 3 split dropped, 2026-11-28: costs have grown since jp_costs.md) | node | pass |
| tloot | node | pass |
| tmaps (place maps excluded; tplaces checks them) | node | pass |
| tparty | node | pass |
| tgender sexes on units: name lists per race and sex, the hero and companions, recruiting, builds, old saves guessed from the name; enemies about 30% women, bosses and named people by name, {sir} / my lady, Tavi Larkspur | node | pass |
| tgender_ui Man / Woman on the new-campaign screen and the recruit sheet, portraits and board art by sex | browser | pass |
| tmonster_art the 19 monster and summon sheets and portraits load and show, a monster battle starts with no page errors, nine of them draw pack art from sprites/mon/ | browser | pass |
| tcamera the battle camera: a charged cast far off screen (caster, then target, held until the numbers are read, then the next unit), an instant spell, an enemy's shot, a poison death, a walk, effects off, the push in undone | browser | pass |
| tkey_sprites | the new pose sheets (sprites/key): they load, the feet stand on the hex centre on all four sides, the sword shows only in the attack, ?key=0 leaves them out | browser | pass |
`tmonster_variants.js` (browser) covers the fifty-six added monsters and the bestiary race list of 2026-12-12: stats by level, art, each new skill, and two AI fights.
`tplace_monsters.js` (node) checks that every creature can be met (road packs with versions on home ground, dungeon floors, hunts, jobs) and that every such fight builds.
`tinstincts.js` (node) covers the monster instincts' weights (`data/instincts.js`); `tinstincts_ui.js` (browser) covers stealth, hit and run and the guardian's post in a real battle; `tinstincts_sim.js` (browser) prints creature win rates with instincts on and off (about 5 minutes).
`tspawns.js` (node) covers the rolled road and wild fights (`data/spawns.js`) up to what reaches the field: size, rare finds, level, pay, and the fights that are not rolled; `tspawns_ui.js` (browser) covers scattered starts on every road, zone and place map, and a fight played out.
| tdungeon | browser | pass |
| thigh_dungeons | rules | pass |
| tledge | browser | pass |
| tterrain | node | pass |
| tplaces (place maps: spawns, Jump 1 reach to every roof, bridges with no cliff, region copies, C.mapFor by place type) | node | pass |
| tscenes every scene as data (phase 5b): its map, cast on free tiles, a scene tied to a beat takes its lines and options from the beat, known speakers, the sheet's Name: "text" form, and each induction oath's spoken reply | node | pass |
| tscene_meet first meetings play by themselves on first arrival, watch only, marked seen at the end; the Crown try-out offer asks take it / not yet and starts the job (phase 5b) | browser | pass |
| tscene_climax climax beats as scenes (phase 5b part 3): Harrow's seal of the Hand (choice, reply, effect) and the Long Ledger's knives (the fight is set up after the scene), portrait and landscape | browser | pass |
| tscene_realm the united realm's scenes (phase 5c): the ruler's last charge (speaker set by the realm), a crushed plot's end and the last lamp at the Priory (watch-only, marked seen), portrait and landscape | browser | pass |
| tscene_cast the major characters' scenes (phase 5d): Harrow's supper, the knighting, Aldermere steel (the fight after the scene), Thorne's parley (he turns), Kit joining, parting ways and coming back from the place card, Wil and the ring, Voss after a broken Moot, portrait and landscape | browser | pass |
| tarena_scenes the Sandring's scenes as data: Tamsin's gate talk (every question once, then the fee), the four walk-outs (only before a rank match not yet won) and handovers (first win only), the Tourney final for every team and the crowning (Laurel first time, the Ledger after the House Champion); the Tourney uniques come with the winning result | node | pass |
| tscene_arena the Sandring's scenes in the page: the gate talk, the Pit walk-out, a stubbed win, Bram's handover then the results, no scenes on a rematch, the final against the House Champion and the crowning, portrait and landscape | browser | pass |
| talerts_ui war news on screen: pop-ups, a long journey halting, Fighting now, the help on ordering attacks, the order card at a hall | browser | pass |
| twar_word war news only pops up for your sworn faction; the rest on notice boards and as tavern rumours, told once | node | pass |
| twarend a war that ends: off by default; once on, no peace or new alliances, the numbers and their ramp, a lost capital, saves, and ten games that all unite by war | node | pass (about two minutes) |
| tpeace the peace chain (phase 2): starting it, the Lords' and Syndicate's steps, fights and retries, swearing, a war ending, the held peace, shortcuts, safe-conduct, canvassing, closing, saves | node | pass |
| tpeace2 the rest of the chain (phase 3): the Synod, Hearthwatch and Banner seats, clashing prices and third ways, the spoiler and its repair, the bell, 24 random full runs, old saves | node | pass (slow, a few minutes) |
| `tswitch.js` | The switch: old Moot calls as grounds, war acts and the advisor, the late world's choice, idle games ending |
| tpeace_ui the peace chain on screen: Agathe, seats' scenes with stakes lines, a fight from a scene, a clash, the spoiler, the bell, the journal | browser | pass |
| tassault attacking a bordering place with your own party: rank, borders, starting a war, siege stages, losing, giving up, claiming unclaimed ground | node | pass |
| tassault_ui the same on screen: the card, the war warning, the briefing, pressing on | browser | pass |
| tload | browser | pass |
| tmap | browser | pass (flaky: a click sometimes times out; rerun) |
| tparty_ui (the briefing counts everyone at home, so the test sends units away instead of trimming the party list) | browser | pass |
| thud the full-screen battle HUD, portrait and landscape: no page scrolling, panels on screen, zoom, pan, rotate, skill lists, the ⋯ menu | browser | pass |
| tview the camera button (low 3D, high 3D, flat), camera turns and tile picking in the high view, the choice remembered | browser | pass |
| tstatus the Status and Equip screens, portrait and landscape: fit with no scrolling, item icons, tap to select then tap to edit, long press details, the equip preview, Equip, Remove, Best gear, paging | browser | pass |
| tclasses the class tree, portrait and landscape: fit with no scrolling, ? ? ? for classes out of reach, silhouettes, requirement lines, the detail panel, set primary or secondary, long press for the kit, paging, Rename from the name | browser | pass |
| tvictory the victory screen after a real campaign fight, portrait and landscape, plus a defeat: fit with no scrolling, spoils, greatest contribution (kills and damage), XP bars, level-ups with HP gain, newly learnable skills, long press, Status from a unit, Reports, Continue | browser | pass |
| tscene the scene engine (phase 5a): the human opening plays after New campaign in portrait and landscape (letterbox, HUD hidden, walking, speaker marker, dialogue box with a tail, Log, Auto, Skip), and a test script checks enter, exit, facing and an in-scene choice; the opening (a title card on black with place, time and the faction the scene is about, the camera swinging in, a tap cutting it short, the fade out, a quick version for a scene seen before) | browser | pass |
| tscene_induct the five induction scenes (phase 5b) in portrait and landscape: each plays by itself at its hall, the mentor speaks, the oath is asked in the box, the reply and the token play as lines, the induction is done; skipped before the choice, the card waits with the same words | browser | pass |
| tnpc named NPC portraits: all 28 busts exist, names match (and places or ordinary units do not), a unit named for an NPC shows the bust in battle, the scene dialogue box shows it (portrait and landscape), and an NPC's card on a place sheet shows it beside the name | browser | pass |
| tnpc_sprites named characters' board sprites: 28 sheets exist, names match (their people and places do not), each sheet loads for its unit in a scene | | |
| tlpc_sprites LPC board sprites (design/lpc_sprites.md): every class look and named character has a sheet, the board uses them, a wood elf keeps the race art, ?lpc=0 shows the earlier art | browser | pass |
| ticons item icons: every item (bases, uniques, arena uniques) has a packed icon from game/icons.png, tiers tint differently, uniques get the gold frame, and shop rows show the icons | | browser | pass |
| tcasts class overhaul phase 1: the longer cast times, Fear (no nearer, no targeting the source, nothing else barred), casts aimed at a unit (followed) or a hex (empty ones too), the follow / this spot menu beside the tapped tile (on screen and clear of the panels, portrait and landscape), summons that play themselves, and the AI's use of all of it. `SHOT=file.png` saves the question | browser | pass |
| tpassives class overhaul phase 2: four passives a class with one innate, the rule of each new passive in the game engine, old saves getting back the JP of dropped passives, and AI fights through every class with passives in play | browser | pass |
| trunes class overhaul phase 3, the Rune Guard (class id `sentinel`): drawing and holding runes, the release by element and stack, Undertow, Grounding, Draw Out, the four passives, the unlock changes, an old Sentinel save, and an AI fight | browser (serve.js) | pass |
| treworks class overhaul phase 4: Warlord orders and Command, the Ascetic's Tether, Karma and Empty Vessel, Quiver, Rain Mark, Warning Shot, Snipe's choices, Drive the Prey, Spring, Root Walk; the choice menus and the two-step Advance!, JP refunds, two AI fights | browser (serve.js) | pass |
| tnewskills class overhaul phase 5: each of the 35 new skills in the game engine (Overload, Not Yet, Powder Keg, Claim the Soul, One Skin and the rest), the two-step aiming, the AI using them, and 300 seeded AI fights in the simulator (`VERBOSE=1` lists how often each skill was used) | browser | pass |
| ttenth class overhaul phase 6: the tenth skill of 25 classes in the game engine, the AI using them, and 300 seeded AI fights in the simulator (`RULES=1` stops before the fights, `VERBOSE=1` lists how often each skill was used) | browser | pass |
| tkits Phase 4 skills, Bard, Warlord, Bulwark, entry classes, the archer family and the healers: instruments on Magic, verses and Crescendo, the new statuses, doctrines and the banner, Pincer, Command Strike, Overrun, Skirmish's free step, Zone of Control, the Phalanx Wall; the entry classes: Parry, Feral, Blind, Triage, the free leap, regen length and stack riders; and an AI fight between the new kits; the archer family: arrows, Volley's rim, Aim and Focus, weapon needs, chain traps, oil, and an AI fight between them; the healers: Triage, Blessing, holy ground, Tranquility, Thorn Whip, Briar Thorns, totems and their echo network, Spirit Recall, and an AI fight; Disarm; the casters: Freeze, Static, Gravity Well, Twin, enchantments, Madness, Stasis, corpses, minions, Corpse Burst, and an AI fight ; the front line: Warrior stances, Vanguard, Intercept, Rage, Open a Vein, Sentinel wards and Ward Burst, Spellstrike, refunds, and an AI fight. Knights and casters: Judged, consecrated ground, double stacks, Rupture, Crimson Debt and Reckoning, Storm Charge, the Rod and Thunderstorm, songs, and an AI fight. The last five: Ranger Wilds and Wildfire, Spellbow sprays and blink, Dig In and Sapper Shell, the Warder (Guard, turn order, Flank, dying with its master), Warden ground, Thorns stacks and Strangling Briars, and an AI fight. | browser; the shadows: Flow finishers, coatings, Spirit Link, Vantage and the sky moves, contracts, rifts and Charge, blink-beside skills actually moving, and an AI fight between them | pass |
| tlof line of fire: terrain, props and walls stop shots, bows arc 2 and javelins 1, weapon skills follow the weapon, falling areas and melee are untouched, no counter through a wall, the AI moves for a clear shot, the preview warns | browser | pass |
| tff friendly fire: damaging areas hit everyone (the caster when aimed over them, not their own ring), heals and buffs do not change, no reward for felling your own, the AI spares them, the preview warns | browser | pass |
| trevive combat revives: Rise Again, Martyr's Return, Return to Seed, Call Back the Spirit; bodies remember who fell, once a fight per caster, range and a clear hex, foes' bodies, a necromancer's raise denies the body, the AI uses them | browser | pass |
| tfavor_engine favor-fight engine, phase 2: guests (walk, stay, guard, escort, revive by class spells), map objects (struck like units, never act, destroy, work, keep), carried items (pick up, drop, deliver), noRout, results | browser | pass |
| tfavor_engine3 favor-fight engine, phase 3: reinforcement spawns (from, every, count, ramp, until; random free edge tiles), take alive, start positions, first strike, edge objective, two-zone hold | browser | pass |
| tfavor_jobs favor jobs: every written job (all five factions; the realm by owner) validates, launches with its foes, guests, objects, items, starts and objective, and is won (and lost) its own way | browser | pass |
| tfavor_fights favor errands as fights: job offers (one in five stays a walk), arrival card, fight built from the job, win earns the favor, loss spends the errand, realm owner colour and other regions, saves | node | pass |
| tfavor_fights_ui the errand card at a place, briefing, the fight with its extras, a win and a loss in the shell | browser | pass |
| tvfx battle VFX phase A: every sprite sheet loads, every element has art for every role, all spells cast their effects without errors and play sprite art (traps, summons and dashes aside), the rules resolve at once while the numbers wait for the hit frame, the battle waits for the hit (`FX.settle`), FX off plays nothing. `SHOTS=dir` saves screenshots of eight casts; phase B: the casting sequence (rules wait for it, name banner, incantation on charged spells, tap to skip, banner off), the charge circle held, released and shattered, the turn order waiting for a charged cast, FX off stays synchronous; phase C: every melee weapon family has a slash, all weapon skills and shots play sprite art, volleys rain arrows, explosive shots explode, a swing waits for its hit, crits add a burst, every mapped status shows a loop; phase D: every charged spell has three incantations, a spell never repeats its last line, no line repeats another or is over 60 characters; gaps: every dash plays a trail or dust, a trap shows its rune to its own side only, every non-spell heal and buff plays art, every derived sheet loads; self and buff spell art ends on its own; speed: an idle board redraws no terrain, at most 2 device pixels per pixel, a camera turn takes a fixed time and ends sharp, a walk does not redraw the terrain each step, a move from the menu draws the terrain only once | browser | pass |
| ttavern_ui the keeper on the place sheet and in the tavern scene, the step to friend of the house, the keeper job with the place's work | browser | pass |
| tregulars_ui a regular in tonight on the place sheet, the last step and its reward in the tavern scene | browser | pass |
| ttalk_ui the faction talk card and a general rumour card in the tavern scene; "Where they are", "Wars and allies", "Stories told" (with a rumour tag) and "Customs" in the dossier | browser | pass |
| tfaction_life_ui the greeting line and the hall's rooms on the place sheet; a room's sheet and the way back | browser | pass |
| tfaction_asks faction life phase B part 1: summons (timing, news, reminders, report, a miss, a siege, leaving the faction, war voice, every ranked faction), favors (offer, agree, visit, owed in words, quiet spell, renewal), old saves | node | pass |
| tfaction_asks_ui the summons card at the hall and the report; a favor asked and agreed | browser | pass |
| tfaction_dilemmas faction life phase B part 2a: 36 dilemmas (ranks, who speaks, quiet spell, sway and its news, courting, the lasting ideal at four of six, saves and new games, broken records) | node | pass |
| tfaction_dilemmas_ui the matter before the council at the hall; backing a side and its result | browser | pass |
| tfaction_favors faction life phase B part 2b: calling in favors (gear order a tier up, faction pieces, training, secrets, costs, hall only, saves) | node | pass |
| tfaction_favors_ui the owed card, the favor sheet, choosing a piece into the stash | browser | pass |
| tfolk_talk_ui the Talk button on the tavern card; a keeper's sheet, a topic, the way back | browser | pass |
| t86ui phase 2 screens | browser | pass |
| t88ui the realm on the Factions tab, speaking in council, the council scene (phase 3a) | browser | pass |
| t89ui the garrison and a cut-off line on the place sheet (phase 3b) | browser | pass |
| t90ui the contested ring, the threat card, stepping in for either side (phase 3c) | browser | pass |
| t91ui a siege's stages on the place sheet, the last stand's briefing (phase 3d) | browser | pass |
| t92ui the opening scene and the oath, the realm's colour on the map, the Factions tab after the union (phase 4a) | browser | pass |
| t93ui the dials in words on the Factions tab, recruit prices per class on the Recruit sheet (phase 4b) | browser | pass |
| t94ui the Plotters lines on the Factions tab, a cell's scene at its place and its fight (phase 4c) | browser | pass |
| t95ui Order an attack and Move against the Hearthwatch on the Factions tab, a refuge's shelter after the fall (phase 4d) | browser | pass |
| tai_vs new AI against old: the same seeded sim fights, mirrored teams, one side on this checkout's `ai.js` and the other on a git ref's (`REF`, default origin/main), sides swapped in pairs; prints the new AI's win rate with a 95% range and fails under `MIN` (0.5). Env `N` (400), `SIZE`, `LEVEL`, `TIER`, `POOL=monk,enchanter`, `SAME=1` (the new AI both sides: exactly 50%), `INIT` (a page switch), `VERBOSE=1` (by class; each class is in few fights, so its number is rough) | browser (own server, port 8795) | pass |
| tai_setups the AI casts a set-up (metamagic, Quick Cast, the Alchemist's modifiers) only with the skill it serves, and a Cleric doesn't Mend an ally a Heal is already on its way to | |
| tparity game versus simulator: the same seeded AI-against-AI fights in `index.html` and `data/simEngine.js`, boards compared after every action. Run it after any change to battle code or the enemy AI (both files). Default: 150 3v3 fights, about a minute. Env `N`, `SIZE`, `LEVEL`, `TIER`, `SEC=1`, `PAS=1`, `ONLY`, `VERBOSE=1` | browser (own server, port 8798) | pass |
| tai_trace AI regression: the tparity fights, each engine's board after every action saved (`SAVE=file`) or compared with a saved run (`BASE=file`), to show an AI change that should change nothing changes nothing. Save the baseline from the old code with `GAME_DIR`. Same env as tparity (`N`, `SIZE`, `SEC`, `PAS`, `WET`, `VERBOSE`) | browser (own server, port 8799) | pass |
| tbig 7-hex bodies (range, areas, movement, no pushing), the Frost Colossus (stomp rings, ice walls, phases), the Frozen Heart and its hunt | browser | pass |
| taxe Stairbreaker, the first mythic: the charging Attack, friendly hits, throwing aside, growth with level, no charge on a counter | browser | pass |
| trumor_finds rumor finds: the Named Beast, the Battlefield Dead, the Wrong Cart, the Torn Map: when they are talked of, the place, the choices, the pay, lapsing, saves | node | pass |
| trumor_finds_ui the same on the place sheet, the Journal, the briefing, a won fight and stripping the dead | browser | pass |
| thunt hunts: the tavern rumour, the marked lair, the boss at the party's level and size, the prize, staying dead | browser | pass |
| tmire the Crowned Mire: warned patches, bog, fire drying it, splitting; the Mire Crown | browser | pass |
| trelic_iriel | Harrowmere: the lamp-pillars (out of reach, then breakable), the beams, the false dawn and its shadows, night falling with and without Maelle, the three answers, the staging, the title button |
| trelic_fight the Pilgrim's Well: a 3-hex body, a boss of three forms with scenes between them, the healed who get up again, shielding Aldous, the three answers, the staging, the title button | browser | pass |
| tboss boss fights phase 1: the painted charge (everyone gets a turn first), pillars, stun and stagger, the two later phases, no pop-ups or hints, the title button, retreat | browser | pass |
| trules battle rules: drains feed only on HP taken, Fear's flight springs traps and zones of control, triggered heals obey healing reducers | browser | pass |

Seen 2026-12-05: `tcostcurve` fails its three per-AP checks.

2026-12-19: `tscene_realm` passes again; `t92ui` steps through the union opening as a staged scene (it plays on the field since the scene polish) and passes.

The failures that stand today are listed in `known_fails.json`. Every test passed on 2026-11-28. The four old failures were tests older than the game build; they were brought up to date with the user's agreement.

With `ARENA=1`, `C.validate()` lists 30 arena fights with unknown maps: the arena maps are not in the loader list. This was so before phase 1.

Not copied yet from the Project: t10 to t82 and the sims (smoke, bal, simrun, trapsim, shapesim, shot, shotsim, ai_vs, ai_usage, unused, story_serve).

2026-12-19: `tparts` passes (map-object actions are exempt from the physical/magic tag check; Rime Breath has its `physical` tag; the favor pieces' weapons register their Attack). `tassault` passes: siege stages of your own attack keep their extra defenders (exempt from the easing cap, user 2026-12-19).

`tparity`: `sim.html` loads the same maps and water files as the game, so both pages fight on the same ground. Maps with water or ice and the Carter are left out until the simulator has those rules (`WET=1` puts them back). All 150 fights match (2026-12-22).

`tcostcurve` (2026-12-19) judges plain damage skills only, against fixed targets (user: riders cost damage). It fails three checks: 1 AP 4.00 per AP (3 skills, target 4.7), 3 AP 5.32 (5 skills, target 6.0) and the step-up check; 2 AP passes at 5.47 (17 skills, target 5.2). The class-by-class retune is to bring them in.

2026-12-19 (AI phase 1): the AI's decisions moved to `game/data/ai.js`, shared by both engines; `tai_trace` shows the same moves as before in both engines (150 3v3, 60 5v5 with secondaries, 80 3v3 with water maps). `tcomrade_ui` fails "Witchfire: two stacks add 40%" (12 -> 18, +50%) on main too: Hunter's Cut fell from 15 to 13 in the skill retune (PR #256), and the armour cut makes the ratio drift. Not fixed yet.

2026-12-19 (effect values, step 2): the simulator records the balance reference (`SIM_LAST.ref`: output and damage taken per turn, damage kinds, crits, moves, mana, turns left…); `tools/measure_ref.js` runs it headless. `REF` in `game/data/effect_values.js` holds the measured numbers.

2026-12-19 (effect values, step 3): `tools/effect_check.js` measures what an extra effect is worth in play (mirrored probe fights, the effect against plain extra damage) beside the formula's price; see design/effect_values.md for the results. `SIM_API.refOf(telemetry)` gives a run's reference; `out` is now the output of a turn in the fight (a skill used), `outAll` of any turn.

2026-12-19: `tparity` matches **150 of 150**. The "simulator damage bugs" were not in the simulator: the game's sprite and effect code drew from `Math.random`, the battle's own random, so the seeded draws (crits) fell differently in the two engines. `sprites.js` and `fx.js` now have a looks-only random of their own. Also: a chain spray's targets break distance ties by place (`LO.sprayHits`), so the unit lists' order can't decide them.

2026-12-19 (AI phase 6, batch 1): `tparity` matches **143 of 150** on this branch and on main alike (fights 27, 39, 42, 48, 79, 109, 116; six of the seven have a Necromancer, and the first difference is a Skeleton Archer's move). It came in with a merge after the 150/150 run; not fixed in this PR. `tkits` Wildfire check reads the reach from the skill (now 5).

2026-12-22 (class overhaul phase 1): failing on main and on this branch alike: `tcostcurve` (2 AP skills average 6.0 per AP, and the step to 3 AP), `tkits` (Salve's 25%, the Elixir's 4 turns), `trevive` (Call Back the Spirit costs 3 AP, the test expects 2). `tkits` now takes about 5 minutes. `trules` checks the new Fear in place of the old flight. `tparity` was not run (paused by the user, 2026-12-20).

2026-12-22 (class overhaul phase 2): innates are on in every test that builds a unit with `mk` or `LO.derive`; a test of a bare rule clears `u.pas` and `u.trig`. `parts_level1.json` retaken for the Archer (Sharpshooter) and Spellbow (Arcane Arrow). `tkits`: Flow now lasts between turns, and a rift step gives the Shadowmage 2 Umbra Charge (Charge Rush). Still failing as on main: `tcostcurve`, two checks in `tkits`, one in `trevive`, one in `tlevel` (boss skill texts).


2026-12-22 (class overhaul phase 3): the Sentinel's wards are gone, with their rules in both engines; `trunes` replaces their checks in `tkits`. `parts_level1.json` was retaken for `sentinel` only.