/* Unit sprites: animated pixel-art sheets drawn on the board in place of the two-letter glyph tokens.
   New art, look by look (KEY_LOOKS): pose sheets made from Google pictures, sprites/key/<race>/<team>/<look>.png. ?key=0 leaves them out.
   Everything else: sprites/lpc/{ally,enemy}/<look>.png for classes and sprites/lpc/npc/<id>.png for named characters, 128px frames built by
   tools/lpc/build.py (design/lpc_sprites.md). ?lpc=0 shows the earlier sheets in sprites/gai/ (still used for monsters and for a race's own
   class art), ?gai=0 the old chibi ones below.
   Old art: sprites/ally/<classId>.png (royal blue) and sprites/enemy/<classId>.png (crimson), 32x32 frames.
   Races: one atlas per team and race, sprites/<team>/<raceId>.png (dwarf, wood_elf, high_elf, dark_elf, orc, goblin).
   Each atlas holds every class sheet (128x640) in a 6-wide grid, in ATLAS_ORDER; a class missing from it falls back to the human sheet.
   Sheet layout (same for every class): 4 columns x 20 rows. Row = animation x direction
     idle 0-3, walk 4-7, attack 8-11, hit 12-15, death 16-19; within each block: down, left, right, up.
   Visual only: it never changes a rule. index.html calls SPR.frame() once per board draw and SPR.draw() per unit;
   attack / hit / death animations are triggered by wrapping the FX hooks (FX.cast, FX.num, FX.death). */
(function () {
  const F = 32, DIRS = { down: 0, left: 1, right: 2, up: 3 };
  const ANIM = { idle: { row: 0, n: 4, ms: 260 }, walk: { row: 4, n: 4, ms: 110 }, attack: { row: 8, n: 4, ms: 105 },
                 hit: { row: 12, n: 2, ms: 140 }, death: { row: 16, n: 4, ms: 190 } };
  // The Frost Colossus has its own sheet (tools/lpc/colossus.py): seven frames, a two-fisted slam held raised while it winds up.
  const COLOSSUS = { idle: { row: 0, n: 4, ms: 300 }, walk: { row: 4, n: 7, ms: 90 }, attack: { row: 8, n: 7, ms: 100, hold: 3 },
                     slam: { row: 8, seq: [3, 4, 4, 5, 5, 6], ms: 100 }, hit: { row: 12, n: 2, ms: 140 }, death: { row: 16, n: 7, ms: 150 } };
  const SKINS = { frost_colossus: { f: 96, k: 2.4, foot: 0.938, mid: 0.64, head: 0.3, anim: COLOSSUS } };
  const frames = a => a.seq ? a.seq.length : a.n;
  const DEATH_HOLD = 700, TWEEN = 170;
  const BLINK = 60; // ms per white blink on a hit (two blinks)
  const calm = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  let wc = null;
  const now = () => performance.now();
  const cache = {}, st = new WeakMap();
  let proj = null, redraw = null, raf = 0, tmr = 0, lastIdle = 0, getUnits = () => [];

  function load(key) {
    let i = cache[key];
    if (!i) {
      // Some hosts (the Claude artifact viewer) only allow pictures from in-page data: if the file will not load directly,
      // fetch it and hand it over as a blob URL; only if that also fails is the sheet missing (and the token is drawn).
      const url = 'sprites/' + key + '.png'; i = new Image(); i.onload = () => { i.ok = true; kick(); };
      i.onerror = () => { if (i.viaBlob || typeof fetch !== 'function') { i.bad = true; kick(); return; } i.viaBlob = true;
        fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); }).then(b => { i.src = URL.createObjectURL(b); }).catch(() => { i.bad = true; kick(); }); };
      i.src = url; cache[key] = i;
    }
    return i;
  }
  const ATLAS_ORDER = ['squire', 'scout', 'acolyte', 'apprentice', 'warrior', 'sentinel', 'bulwark', 'rogue', 'monk', 'berserker', 'archer', 'marksman',
    'tracker', 'cleric', 'druid', 'shaman', 'wizard', 'necro', 'enchanter', 'bard', 'shadowknight', 'shadowmage', 'warlord', 'assassin',
    'songweaver', 'spellbow', 'paladin', 'blood_knight', 'warden', 'siegebreaker', 'zen_archer', 'ranger', 'beastlord', 'ascetic', 'inquisitor', 'stormcaller'];
  const ATLAS_COLS = 6;
  // monster sheets share one atlas per team: sprites/<team>/monsters.png (same 6-wide grid, in this order)
  const MONSTER_ORDER = ['dire_wolf', 'cave_bear', 'giant_spider', 'ghoul', 'banshee', 'bone_archer', 'fire_elemental', 'stone_golem', 'storm_elemental',
    'drake_whelp', 'basilisk', 'maw_horror', 'elder_drake', 'barrow_king'];
  // races with their own LPC sheets (sprites/lpc/<race>/<team>/), in the same looks as the humans'
  const LPC_RACES = ['wood_elf', 'high_elf', 'dark_elf', 'dwarf', 'orc', 'goblin'];
  // returns { im, ox, oy }: the image and where this class's 128x640 sheet starts inside it
  // Class art (design/visual_pass.md V4): Google-generated sheets (64px frames) for every class; ?gai=0 shows the old chibi sprites
  const GAI = !/[?&]gai=0/.test(location.search), GAI_HAS = ['squire', 'scout', 'acolyte', 'apprentice', 'warrior', 'sentinel', 'bulwark', 'rogue', 'monk', 'berserker',
    'archer', 'marksman', 'tracker', 'cleric', 'druid', 'shaman', 'wizard', 'necro', 'enchanter', 'bard', 'shadowknight', 'shadowmage', 'warlord', 'assassin',
    'songweaver', 'spellbow', 'paladin', 'blood_knight', 'warden', 'siegebreaker', 'zen_archer', 'ranger', 'beastlord', 'ascetic', 'inquisitor', 'stormcaller'];
  // Monsters and summons (2026-11-29): one untinted sheet for both teams, sprites/gai/mon/<id>.png; k is the drawn size (big beasts larger)
  const GAI_MON = { dire_wolf: 1.3, cave_bear: 1.5, giant_spider: 1.3, ghoul: 1.3, banshee: 1.3, bone_archer: 1.3, fire_elemental: 1.4, stone_golem: 1.6,
    storm_elemental: 1.4, drake_whelp: 1.3, basilisk: 1.4, maw_horror: 1.4, elder_drake: 1.9, barrow_king: 1.5,
    plague_ghoul: 1.3, fallen_zealot: 1.3, mad_wisp: 1.3, mourning_dryad: 1.3, venom_archer: 1.3, spellbone_archer: 1.3, mire_basilisk: 1.4, jade_basilisk: 1.4, void_maw: 1.4, fungal_maw: 1.4,
    spirit_warder: 1.3, dread_wraith: 1.3, skeleton: 1.3, skeleton_archer: 1.3, bone_golem: 1.6 };
  // Named characters with their own board art (2026-12-05): one untinted sheet for both teams, sprites/gai/npc/<id>.png, matched on the name
  const GAI_NPC = ['voss', 'harrow', 'osric', 'corisande', 'ilvane', 'thorne', 'crane', 'agathe', 'old_standard', 'hask', 'wil', 'brielle', 'harte', 'teodor', 'marsh', 'vell',
    'rook', 'kit', 'nell', 'tobin', 'aldo', 'aldric', 'corley', 'maren', 'tobb', 'wen', 'dov', 'ysolde', 'aldous', 'aldous_possessed'];
  const LPC = GAI && !/[?&]lpc=0/.test(location.search);
  // Monsters with art from downloaded packs (2026-12-12, tools/lpc/monsters.py, which prints this table): sprites/mon/<id>.png, f is the cell size
  const MON = {
    cave_bear: { f: 96, k: 2.025, foot: 0.917, mid: 0.698, head: 0.490 },
    giant_spider: { f: 80, k: 2.109, foot: 0.900, mid: 0.669, head: 0.425 },
    dire_wolf: { f: 80, k: 1.688, foot: 0.900, mid: 0.609, head: 0.125 },
    stone_golem: { f: 80, k: 2.194, foot: 0.900, mid: 0.537, head: 0.188 },
    bone_golem: { f: 112, k: 2.244, foot: 0.929, mid: 0.522, head: 0.125 },
    fire_elemental: { f: 80, k: 1.941, foot: 0.900, mid: 0.519, head: 0.150 },
    storm_elemental: { f: 80, k: 1.941, foot: 0.900, mid: 0.519, head: 0.150 },
    drake_whelp: { f: 96, k: 2.025, foot: 0.917, mid: 0.624, head: 0.365 },
    elder_drake: { f: 128, k: 2.700, foot: 0.938, mid: 0.609, head: 0.328 },
    shadow_wolf: { f: 80, k: 1.688, foot: 0.900, mid: 0.609, head: 0.125 },
    ironhide_bear: { f: 96, k: 2.025, foot: 0.917, mid: 0.698, head: 0.490 },
    vampire_bat: { f: 80, k: 1.688, foot: 0.900, mid: 0.672, head: 0.512 },
    echo_bat: { f: 80, k: 1.688, foot: 0.900, mid: 0.672, head: 0.512 },
    vine_scorpion: { f: 80, k: 1.941, foot: 0.900, mid: 0.556, head: 0.225 },
    sun_scorpion: { f: 80, k: 1.941, foot: 0.900, mid: 0.556, head: 0.225 },
    crystal_crab: { f: 80, k: 1.941, foot: 0.900, mid: 0.688, head: 0.487 },
    pearl_crab: { f: 80, k: 1.941, foot: 0.900, mid: 0.688, head: 0.487 },
    nightshade: { f: 128, k: 2.700, foot: 0.938, mid: 0.645, head: 0.359 },
    blood_lily: { f: 128, k: 2.700, foot: 0.938, mid: 0.645, head: 0.359 },
    grave_worm: { f: 80, k: 1.688, foot: 0.900, mid: 0.600, head: 0.300 },
    ironjaw_worm: { f: 80, k: 1.688, foot: 0.900, mid: 0.600, head: 0.300 },
    moss_golem: { f: 80, k: 2.194, foot: 0.900, mid: 0.537, head: 0.188 },
    moss_jelly: { f: 80, k: 1.941, foot: 0.900, mid: 0.606, head: 0.325 },
    venom_whelp: { f: 96, k: 2.025, foot: 0.917, mid: 0.624, head: 0.365 },
    shadow_whelp: { f: 96, k: 2.025, foot: 0.917, mid: 0.624, head: 0.365 },
    void_drake: { f: 128, k: 2.700, foot: 0.938, mid: 0.609, head: 0.328 },
    radiant_drake: { f: 128, k: 2.700, foot: 0.938, mid: 0.609, head: 0.328 },
    winter_drake: { f: 128, k: 2.700, foot: 0.938, mid: 0.609, head: 0.328 },
    storm_imp: { f: 80, k: 1.688, foot: 0.900, mid: 0.620, head: 0.275 },
    storm_minotaur: { f: 112, k: 3.426, foot: 0.929, mid: 0.723, head: 0.527 },
    radiant_eye: { f: 80, k: 1.688, foot: 0.900, mid: 0.669, head: 0.450 },
    radiant_crowned_slime: { f: 112, k: 3.189, foot: 0.929, mid: 0.683, head: 0.446 },
    venom_imp: { f: 80, k: 1.688, foot: 0.900, mid: 0.620, head: 0.275 },
    storm_eye: { f: 80, k: 1.688, foot: 0.900, mid: 0.669, head: 0.450 },
    iron_mimic: { f: 80, k: 1.941, foot: 0.900, mid: 0.519, head: 0.150 },
    gilded_mimic: { f: 80, k: 1.941, foot: 0.900, mid: 0.519, head: 0.150 },
    lava_minotaur: { f: 112, k: 3.426, foot: 0.929, mid: 0.723, head: 0.527 },
    ember_crowned_slime: { f: 112, k: 3.189, foot: 0.929, mid: 0.683, head: 0.446 },
    imp: { f: 80, k: 1.688, foot: 0.900, mid: 0.620, head: 0.275 },
    minotaur: { f: 112, k: 3.426, foot: 0.929, mid: 0.723, head: 0.527 },
    watching_eye: { f: 80, k: 1.688, foot: 0.900, mid: 0.669, head: 0.450 },
    mimic: { f: 80, k: 1.941, foot: 0.900, mid: 0.519, head: 0.150 },
    crowned_slime: { f: 112, k: 3.189, foot: 0.929, mid: 0.683, head: 0.446 },
    giant_bat: { f: 80, k: 1.688, foot: 0.900, mid: 0.672, head: 0.512 },
    cave_worm: { f: 80, k: 1.688, foot: 0.900, mid: 0.600, head: 0.300 },
    man_eater: { f: 128, k: 2.700, foot: 0.938, mid: 0.645, head: 0.359 },
    acid_ooze: { f: 80, k: 2.109, foot: 0.900, mid: 0.762, head: 0.637 },
    scorpion: { f: 80, k: 1.941, foot: 0.900, mid: 0.556, head: 0.225 },
    marsh_crab: { f: 80, k: 1.941, foot: 0.900, mid: 0.688, head: 0.487 },
    frost_spider: { f: 80, k: 2.109, foot: 0.900, mid: 0.669, head: 0.425 },
    venom_spider: { f: 80, k: 2.109, foot: 0.900, mid: 0.669, head: 0.425 },
    water_elemental: { f: 80, k: 1.941, foot: 0.900, mid: 0.519, head: 0.150 },
    bog_ooze: { f: 80, k: 1.941, foot: 0.900, mid: 0.606, head: 0.325 },
    snow_wolf: { f: 80, k: 1.688, foot: 0.900, mid: 0.609, head: 0.125 },
    frost_bear: { f: 96, k: 2.025, foot: 0.917, mid: 0.698, head: 0.490 },
    ice_golem: { f: 80, k: 2.194, foot: 0.900, mid: 0.537, head: 0.188 },
  };
  // An LPC cell is twice a gai one and the figure sits higher in it: k is the drawn size; foot and mid place the figure's feet (side view)
  // and middle (top view) on the hex; head is where the HP bar sits, as a share of the drawn size.
  const lpcSheet = key => { const q = load('lpc/' + key); return q.ok ? { im: q, ox: 0, oy: 0, f: 128, k: 2.7, foot: .751, mid: .567, head: .36 } : q.bad ? undefined : null; };
  // Pose sheets (tools/key_sprites/build.py, made from Google pictures): a 4x4 grid of key poses, the front in the first two rows, the back in the last two.
  // Each animation is a list of poses. The art looks to the bottom left (front) or top right (back); the other two sides are mirrored.
  // at: the point between the feet, as a share of the cell; it goes on the hex centre. tall: the standing figure's share of the cell.
  // Hands are empty: the weapon is its own picture, drawn behind the figure during an attack only. grip: [x, y, angle] per attack pose.
  const KEY_LOOKS = { 'wood_elf/warrior_f': { weapon: 'sword' }, 
    'wood_elf/necro': { weapon: 'wand', grip: 'B' }, 'wood_elf/necro_f': { weapon: 'wand', grip: 'B' }, 'wood_elf/enchanter_m': { weapon: 'wand', grip: 'B' }, 'wood_elf/enchanter': { weapon: 'wand', grip: 'B' },
    'wood_elf/paladin': { weapon: 'mace', grip: 'B' }, 'wood_elf/paladin_f': { weapon: 'mace', grip: 'B' }, 'wood_elf/ranger': { weapon: 'bow', grip: 'B' }, 'wood_elf/ranger_f': { weapon: 'bow', grip: 'B' },
    'wood_elf/assassin': { weapon: 'dagger', grip: 'B' }, 'wood_elf/assassin_f': { weapon: 'dagger', grip: 'B' }, 'wood_elf/blood_knight': { weapon: 'greatsword', grip: 'B' }, 'wood_elf/blood_knight_f': { weapon: 'greatsword', grip: 'B' },
    'wood_elf/warlord': { weapon: 'sword', grip: 'B' }, 'wood_elf/warlord_f': { weapon: 'sword', grip: 'B' }, 'wood_elf/warden': { weapon: 'mace', grip: 'B' }, 'wood_elf/warden_f': { weapon: 'mace', grip: 'B' },
    'wood_elf/beastlord': { weapon: 'claws', grip: 'B', tall: .82 }, 'wood_elf/beastlord_f': { weapon: 'claws', grip: 'B', tall: .82 }, 'wood_elf/siegebreaker': { weapon: 'crossbow', grip: 'B' }, 'wood_elf/siegebreaker_f': { weapon: 'crossbow', grip: 'B' },
    'wood_elf/shadowknight': { weapon: 'sword', grip: 'B' }, 'wood_elf/shadowknight_f': { weapon: 'sword', grip: 'B' }, 'wood_elf/shadowmage': { weapon: 'dagger', grip: 'B' }, 'wood_elf/shadowmage_f': { weapon: 'dagger', grip: 'B' },
    'wood_elf/songweaver_m': { weapon: 'lute', grip: 'B' }, 'wood_elf/songweaver': { weapon: 'lute', grip: 'B' }, 'wood_elf/spellbow': { weapon: 'bow', grip: 'B' }, 'wood_elf/spellbow_f': { weapon: 'bow', grip: 'B' },
    'wood_elf/inquisitor': { weapon: 'mace', grip: 'B' }, 'wood_elf/inquisitor_f': { weapon: 'mace', grip: 'B' }, 'wood_elf/stormcaller': { weapon: 'staff', grip: 'B' }, 'wood_elf/stormcaller_f': { weapon: 'staff', grip: 'B' },
    'wood_elf/ascetic': { grip: 'B' }, 'wood_elf/ascetic_f': { grip: 'B', tall: .82 }, 'wood_elf/zen_archer': { weapon: 'bow', grip: 'B' }, 'wood_elf/zen_archer_f': { weapon: 'bow', grip: 'B' },
    'wood_elf/warrior': { weapon: 'sword', grip: 'B' }, 'wood_elf/squire_f': { weapon: 'sword', grip: 'B' }, 'wood_elf/scout': { weapon: 'bow', grip: 'B' },
    'wood_elf/squire': { weapon: 'sword', grip: 'B' }, 'wood_elf/scout_f': { weapon: 'bow', grip: 'B' }, 'wood_elf/acolyte': { weapon: 'mace', grip: 'B' }, 'wood_elf/acolyte_f': { weapon: 'mace', grip: 'B' },
    'wood_elf/apprentice': { weapon: 'wand', grip: 'B' }, 'wood_elf/apprentice_f': { weapon: 'wand', grip: 'B' }, 'wood_elf/archer': { weapon: 'bow', grip: 'B' }, 'wood_elf/archer_f': { weapon: 'bow', grip: 'B' },
    'wood_elf/sentinel': { weapon: 'sword', grip: 'B' }, 'wood_elf/sentinel_f': { weapon: 'sword', grip: 'B' }, 'wood_elf/bulwark': { weapon: 'mace', grip: 'B' }, 'wood_elf/bulwark_f': { weapon: 'mace', grip: 'B' },
    'wood_elf/rogue': { weapon: 'dagger', grip: 'B' }, 'wood_elf/rogue_f': { weapon: 'dagger', grip: 'B' }, 'wood_elf/monk': { grip: 'B' }, 'wood_elf/monk_f': { grip: 'B' },
    'wood_elf/berserker': { weapon: 'greatsword', grip: 'B' }, 'wood_elf/berserker_f': { weapon: 'greatsword', grip: 'B' }, 'wood_elf/marksman': { weapon: 'crossbow', grip: 'B' }, 'wood_elf/marksman_f': { weapon: 'crossbow', grip: 'B' },
    'wood_elf/wizard_f': { weapon: 'staff', grip: 'B', tall: .83 }, 'wood_elf/bard': { weapon: 'lute', grip: 'B' }, 'wood_elf/bard_f': { weapon: 'lute', grip: 'B' }, 'wood_elf/shaman': { weapon: 'wand', grip: 'B' },
    'wood_elf/shaman_f': { weapon: 'wand', grip: 'B' }, 'wood_elf/wizard': { weapon: 'staff', grip: 'B', tall: .83 }, 'wood_elf/cleric_f': { weapon: 'mace', grip: 'B' }, 'wood_elf/druid_m': { weapon: 'staff', grip: 'B' },
    'wood_elf/druid': { weapon: 'staff', grip: 'B' }, 'wood_elf/tracker': { weapon: 'bow', grip: 'B' }, 'wood_elf/tracker_f': { weapon: 'bow', grip: 'B' }, 'wood_elf/cleric': { weapon: 'mace', grip: 'B' },
    'human/squire': { weapon: 'sword', grip: 'B' }, 'human/squire_f': { weapon: 'sword', grip: 'B' },
    'human/scout': { weapon: 'bow', grip: 'B' }, 'human/scout_f': { weapon: 'bow', grip: 'B' },
    'human/warrior': { weapon: 'sword', grip: 'B' }, 'human/warrior_f': { weapon: 'sword', grip: 'B' }, 'human/acolyte': { weapon: 'mace', grip: 'B' }, 'human/acolyte_f': { weapon: 'mace', grip: 'B' },
    'human/sentinel': { weapon: 'sword', grip: 'B' }, 'human/sentinel_f': { weapon: 'sword', grip: 'B' }, 'human/cleric': { weapon: 'mace', grip: 'B' }, 'human/cleric_f': { weapon: 'mace', grip: 'B' },
    'human/rogue': { weapon: 'dagger', grip: 'B' }, 'human/rogue_f': { weapon: 'dagger', grip: 'B' }, 'human/monk': {}, 'human/monk_f': {},
    'human/wizard': { weapon: 'staff', grip: 'B', tall: .83 }, 'human/wizard_f': { weapon: 'staff', grip: 'B', tall: .83 }, 'human/bard': { weapon: 'lute', grip: 'B', tall: .82 }, 'human/bard_f': { weapon: 'lute', grip: 'B', tall: .82 },
    'human/berserker': { weapon: 'greatsword', grip: 'B' }, 'human/berserker_f': { weapon: 'greatsword', grip: 'B' }, 'human/druid_m': { weapon: 'staff', grip: 'B' }, 'human/druid': { weapon: 'staff', grip: 'B' },
    'human/bulwark': { weapon: 'mace', grip: 'B' }, 'human/bulwark_f': { weapon: 'mace', grip: 'B' }, 'human/marksman': { weapon: 'crossbow', grip: 'B' }, 'human/marksman_f': { weapon: 'crossbow', grip: 'B' },
    'human/tracker': { weapon: 'bow', grip: 'B' }, 'human/tracker_f': { weapon: 'bow', grip: 'B' }, 'human/shaman': { weapon: 'wand', grip: 'B' }, 'human/shaman_f': { weapon: 'wand', grip: 'B' },
    'human/paladin': { weapon: 'mace' }, 'human/paladin_f': { weapon: 'mace' }, 'human/ranger': { weapon: 'bow' }, 'human/ranger_f': { weapon: 'bow' },
    'human/assassin': { weapon: 'dagger' }, 'human/assassin_f': { weapon: 'dagger' }, 'human/blood_knight': { weapon: 'greatsword' }, 'human/blood_knight_f': { weapon: 'greatsword' },
    'human/warlord': { weapon: 'sword', tall: .83 }, 'human/warlord_f': { weapon: 'sword' }, 'human/warden': { weapon: 'mace' }, 'human/warden_f': { weapon: 'mace' },
    'human/shadowknight': { weapon: 'sword' }, 'human/shadowknight_f': { weapon: 'sword' }, 'human/shadowmage': { weapon: 'dagger' }, 'human/shadowmage_f': { weapon: 'dagger' },
    'human/songweaver_m': { weapon: 'lute' }, 'human/songweaver': { weapon: 'lute' }, 'human/spellbow': { weapon: 'bow' }, 'human/spellbow_f': { weapon: 'bow' },
    'human/inquisitor': { weapon: 'mace', tall: .82 }, 'human/inquisitor_f': { weapon: 'mace', tall: .82 }, 'human/stormcaller': { weapon: 'staff' }, 'human/stormcaller_f': { weapon: 'staff' },
    'human/ascetic': {}, 'human/ascetic_f': { tall: .82 }, 'human/zen_archer': { weapon: 'bow', tall: .82 }, 'human/zen_archer_f': { weapon: 'bow' },
    'human/necro': { weapon: 'wand', grip: 'B' }, 'human/necro_f': { weapon: 'wand', grip: 'B' }, 'human/enchanter_m': { weapon: 'wand', grip: 'B' }, 'human/enchanter': { weapon: 'wand', grip: 'B' },
    'human/beastlord': { weapon: 'claws', tall: .82 }, 'human/beastlord_f': { weapon: 'claws', tall: .82 }, 'human/siegebreaker': { weapon: 'crossbow' }, 'human/siegebreaker_f': { weapon: 'crossbow' },
    'human/apprentice': { weapon: 'wand', grip: 'B' }, 'human/apprentice_f': { weapon: 'wand', grip: 'B' }, 'human/archer': { weapon: 'bow', grip: 'B' }, 'human/archer_f': { weapon: 'bow', grip: 'B' },
    // dwarves (size: they stand as small as the named ones); the Druid woman and the last six classes are still to be drawn
    'dwarf/squire': { weapon: 'sword', grip: 'B', size: .86 }, 'dwarf/squire_f': { weapon: 'sword', grip: 'B', size: .86 }, 'dwarf/scout': { weapon: 'bow', grip: 'B', size: .86 }, 'dwarf/scout_f': { weapon: 'bow', grip: 'B', size: .86 },
    'dwarf/acolyte': { weapon: 'mace', grip: 'B', size: .86 }, 'dwarf/acolyte_f': { weapon: 'mace', grip: 'B', size: .86 }, 'dwarf/apprentice': { weapon: 'wand', grip: 'B', size: .86 }, 'dwarf/apprentice_f': { weapon: 'wand', grip: 'B', size: .86 },
    'dwarf/warrior': { weapon: 'sword', grip: 'B', size: .86 }, 'dwarf/warrior_f': { weapon: 'sword', grip: 'B', size: .86 }, 'dwarf/archer': { weapon: 'bow', grip: 'B', size: .86 }, 'dwarf/archer_f': { weapon: 'bow', grip: 'B', size: .86 },
    'dwarf/rogue': { weapon: 'dagger', grip: 'B', size: .86 }, 'dwarf/rogue_f': { weapon: 'dagger', grip: 'B', size: .86 }, 'dwarf/cleric': { weapon: 'mace', grip: 'B', size: .86 }, 'dwarf/cleric_f': { weapon: 'mace', grip: 'B', size: .86 },
    'dwarf/monk': { grip: 'B', size: .86 }, 'dwarf/monk_f': { grip: 'B', size: .86 }, 'dwarf/wizard': { weapon: 'staff', grip: 'B', size: .86, tall: .83 }, 'dwarf/wizard_f': { weapon: 'staff', grip: 'B', size: .86, tall: .83 },
    'dwarf/sentinel': { weapon: 'sword', grip: 'B', size: .86 }, 'dwarf/sentinel_f': { weapon: 'sword', grip: 'B', size: .86 }, 'dwarf/bard': { weapon: 'lute', grip: 'B', size: .86 }, 'dwarf/bard_f': { weapon: 'lute', grip: 'B', size: .86 },
    'dwarf/berserker': { weapon: 'greatsword', grip: 'B', size: .86 }, 'dwarf/berserker_f': { weapon: 'greatsword', grip: 'B', size: .86 }, 'dwarf/druid_m': { weapon: 'staff', grip: 'B', size: .86 }, 'dwarf/bulwark': { weapon: 'mace', grip: 'B', size: .86 },
    'dwarf/bulwark_f': { weapon: 'mace', grip: 'B', size: .86 }, 'dwarf/marksman': { weapon: 'crossbow', grip: 'B', size: .86 }, 'dwarf/marksman_f': { weapon: 'crossbow', grip: 'B', size: .86 }, 'dwarf/tracker': { weapon: 'bow', grip: 'B', size: .86 },
    'dwarf/tracker_f': { weapon: 'bow', grip: 'B', size: .86 }, 'dwarf/shaman': { weapon: 'wand', grip: 'B', size: .86 }, 'dwarf/shaman_f': { weapon: 'wand', grip: 'B', size: .86 }, 'dwarf/ranger': { weapon: 'bow', grip: 'B', size: .86 },
    'dwarf/ranger_f': { weapon: 'bow', grip: 'B', size: .86 }, 'dwarf/enchanter_m': { weapon: 'wand', grip: 'B', size: .86 }, 'dwarf/enchanter': { weapon: 'wand', grip: 'B', size: .86 }, 'dwarf/shadowmage': { weapon: 'dagger', grip: 'B', size: .86 },
    'dwarf/shadowmage_f': { weapon: 'dagger', grip: 'B', size: .86 }, 'dwarf/necro': { weapon: 'wand', grip: 'B', size: .86 }, 'dwarf/necro_f': { weapon: 'wand', grip: 'B', size: .86 }, 'dwarf/assassin': { weapon: 'dagger', grip: 'B', size: .86 },
    'dwarf/assassin_f': { weapon: 'dagger', grip: 'B', size: .86 }, 'dwarf/shadowknight': { weapon: 'sword', grip: 'B', size: .86 }, 'dwarf/shadowknight_f': { weapon: 'sword', grip: 'B', size: .86 }, 'dwarf/paladin': { weapon: 'mace', grip: 'B', size: .86 },
    'dwarf/paladin_f': { weapon: 'mace', grip: 'B', size: .86 }, 'dwarf/warlord': { weapon: 'sword', grip: 'B', size: .86, tall: .83 }, 'dwarf/warlord_f': { weapon: 'sword', grip: 'B', size: .86 }, 'dwarf/songweaver_m': { weapon: 'lute', grip: 'B', size: .86 },
    'dwarf/songweaver': { weapon: 'lute', grip: 'B', size: .86 }, 'dwarf/spellbow': { weapon: 'bow', grip: 'B', size: .86 }, 'dwarf/spellbow_f': { weapon: 'bow', grip: 'B', size: .86 }, 'dwarf/blood_knight': { weapon: 'greatsword', grip: 'B', size: .86 },
    'dwarf/blood_knight_f': { weapon: 'greatsword', grip: 'B', size: .86 }, 'dwarf/warden': { weapon: 'mace', grip: 'B', size: .86 }, 'dwarf/warden_f': { weapon: 'mace', grip: 'B', size: .86 }, 'dwarf/druid': { weapon: 'staff', grip: 'B', size: .86 },
    'dwarf/siegebreaker': { weapon: 'crossbow', grip: 'B', size: .86 }, 'dwarf/siegebreaker_f': { weapon: 'crossbow', grip: 'B', size: .86 }, 'dwarf/zen_archer': { weapon: 'bow', grip: 'B', size: .86 }, 'dwarf/zen_archer_f': { weapon: 'bow', grip: 'B', size: .86 },
    'dwarf/beastlord': { weapon: 'claws', grip: 'B', size: .86 }, 'dwarf/beastlord_f': { weapon: 'claws', grip: 'B', size: .86 }, 'dwarf/ascetic': { grip: 'B', size: .86 }, 'dwarf/ascetic_f': { grip: 'B', size: .86 },
    'dwarf/inquisitor': { weapon: 'mace', grip: 'B', size: .86 }, 'dwarf/inquisitor_f': { weapon: 'mace', grip: 'B', size: .86 }, 'dwarf/stormcaller': { weapon: 'staff', grip: 'B', size: .86 }, 'dwarf/stormcaller_f': { weapon: 'staff', grip: 'B', size: .86 } }; // sentinel: Rune Guard; a Monk and an Ascetic fight with bare fists
  // Monsters (tools/key_sprites/monsters.py, which prints this table): one sheet for both sides, key/mon/<id>.png. k: the cell's drawn size;
  // tall: how far the standing head is above the hex centre, as a share of the cell; fly: it hovers and flaps where it stands
  const KEY_MON = { dire_wolf: { k: 1.747, tall: 0.517 },
    snow_wolf: { k: 1.853, tall: 0.510 },
    shadow_wolf: { k: 1.747, tall: 0.506 },
    spirit_warder: { k: 1.853, tall: 0.515 },
    cave_bear: { k: 2.224, tall: 0.506 },
    frost_bear: { k: 2.329, tall: 0.506 },
    ironhide_bear: { k: 2.224, tall: 0.506 },
    giant_spider: { k: 1.694, tall: 0.506 },
    frost_spider: { k: 1.694, tall: 0.506 },
    venom_spider: { k: 1.747, tall: 0.506 },
    giant_bat: { k: 1.534, tall: 0.772, fly: true },
    vampire_bat: { k: 1.487, tall: 0.766, fly: true },
    echo_bat: { k: 1.481, tall: 0.820, fly: true },
    scorpion: { k: 1.906, tall: 0.507 },
    vine_scorpion: { k: 1.906, tall: 0.506 },
    sun_scorpion: { k: 1.906, tall: 0.506 },
    marsh_crab: { k: 1.429, tall: 0.590 },
    crystal_crab: { k: 1.800, tall: 0.506 },
    pearl_crab: { k: 1.429, tall: 0.525 },
    man_eater: { k: 1.680, tall: 0.732 },
    nightshade: { k: 1.436, tall: 0.856 },
    blood_lily: { k: 1.632, tall: 0.801 },
    cave_worm: { k: 1.525, tall: 0.720 },
    grave_worm: { k: 1.518, tall: 0.754 },
    ironjaw_worm: { k: 1.468, tall: 0.776 },
    minotaur: { k: 1.868, tall: 0.851, arm: 'axe', big: 1.5, grip: { 4: [0.353, 0.145, -42], 5: [0.118, 0.450, 176], 12: [0.647, 0.152, -138], 13: [0.835, 0.610, -16] } },
    storm_minotaur: { k: 1.883, tall: 0.845, arm: 'axe', big: 1.5, grip: { 4: [0.350, 0.142, -42], 5: [0.128, 0.447, 176], 12: [0.643, 0.155, -138], 13: [0.835, 0.607, -16] } },
    lava_minotaur: { k: 1.869, tall: 0.837, arm: 'axe', big: 1.5, grip: { 4: [0.357, 0.165, -42], 5: [0.142, 0.463, 176], 12: [0.640, 0.162, -138], 13: [0.832, 0.617, -16] } },
    barrow_king: { k: 1.740, tall: 0.851, arm: 'greatsword', big: 1.1, grip: { 4: [0.333, 0.142, -42], 5: [0.092, 0.443, 176], 12: [0.660, 0.145, -138], 13: [0.885, 0.600, -16] } },
    ghoul: { k: 1.441, tall: 0.807 },
    plague_ghoul: { k: 1.459, tall: 0.814 },
    fallen_zealot: { k: 1.593, tall: 0.817 },
    skeleton: { k: 1.563, tall: 0.800 },
    bone_archer: { k: 1.638, tall: 0.770, arm: 'bow', big: 0.95, grip: { 4: [0.360, 0.178, -42], 5: [0.158, 0.467, 176], 12: [0.637, 0.185, -138], 13: [0.825, 0.613, -16] } },
    venom_archer: { k: 1.647, tall: 0.775, arm: 'bow', big: 0.95, grip: { 4: [0.357, 0.175, -42], 5: [0.155, 0.460, 176], 12: [0.637, 0.182, -138], 13: [0.822, 0.610, -16] } },
    spellbone_archer: { k: 1.586, tall: 0.793, arm: 'bow', big: 0.95, grip: { 4: [0.353, 0.162, -42], 5: [0.138, 0.453, 176], 12: [0.647, 0.172, -138], 13: [0.838, 0.610, -16] } },
    skeleton_archer: { k: 1.558, tall: 0.791, arm: 'bow', big: 0.95, grip: { 4: [0.357, 0.162, -42], 5: [0.148, 0.457, 176], 12: [0.650, 0.168, -138], 13: [0.835, 0.607, -16] } },
    banshee: { k: 1.709, tall: 0.833 },
    mad_wisp: { k: 1.700, tall: 0.837 },
    mourning_dryad: { k: 1.633, tall: 0.887 },
    dread_wraith: { k: 1.896, tall: 0.782 },
    bone_golem: { k: 1.941, tall: 0.792 },
    moss_golem: { k: 1.870, tall: 0.792 },
    ice_golem: { k: 1.942, tall: 0.763 },
    stone_golem: { k: 1.910, tall: 0.775 },
    frost_colossus: { k: 2.235, tall: 0.800 },
    fire_elemental: { k: 1.735, tall: 0.821 },
    water_elemental: { k: 1.687, tall: 0.818 },
    storm_elemental: { k: 1.747, tall: 0.806 },
    drake_whelp: { k: 1.260, tall: 0.786, at: .88 },
    venom_whelp: { k: 1.333, tall: 0.753, at: .88 },
    shadow_whelp: { k: 1.226, tall: 0.808, at: .88 },
    elder_drake: { k: 2.149, tall: 0.722, at: .88 },
    void_drake: { k: 2.098, tall: 0.740, at: .88 },
    radiant_drake: { k: 2.139, tall: 0.726, at: .88 },
    winter_drake: { k: 2.139, tall: 0.726, at: .88 },
    basilisk: { k: 1.604, tall: 0.603, at: .88 },
    mire_basilisk: { k: 1.710, tall: 0.543, at: .88 },
    jade_basilisk: { k: 1.518, tall: 0.741, at: .88 },
    maw_horror: { k: 1.697, tall: 0.659, at: .88 },
    void_maw: { k: 2.115, tall: 0.533, at: .88 },
    fungal_maw: { k: 1.995, tall: 0.571, at: .88 },
    bog_ooze: { k: 1.809, tall: 0.515, at: .88 },
    acid_ooze: { k: 1.604, tall: 0.554, at: .88 },
    moss_jelly: { k: 1.651, tall: 0.564, at: .88 },
    crowned_slime: { k: 2.763, tall: 0.526, at: .88 },
    radiant_crowned_slime: { k: 2.603, tall: 0.557, at: .88 },
    ember_crowned_slime: { k: 2.620, tall: 0.553, at: .88 },
    imp: { k: 1.250, tall: 0.871, fly: true },
    storm_imp: { k: 1.233, tall: 0.883, fly: true },
    venom_imp: { k: 1.232, tall: 0.860, fly: true },
    watching_eye: { k: 1.224, tall: 0.841, fly: true },
    storm_eye: { k: 1.206, tall: 0.853, fly: true },
    radiant_eye: { k: 1.245, tall: 0.762, fly: true },
    mimic: { k: 1.238, tall: 0.690, at: .88 },
    iron_mimic: { k: 1.274, tall: 0.650, at: .88 },
    gilded_mimic: { k: 1.259, tall: 0.678, at: .88 },
    // the Heralds' and the Vigil's demons and angels; boss: 400 px cells and a second sheet, <id>_sp.png, with its two special moves
    karnagh: { k: 2.960, tall: 0.604, boss: true },
    sel_vaurith: { k: 2.511, tall: 0.712, boss: true },
    oth_merrow: { k: 2.636, tall: 0.657, boss: true },
    morgrath: { k: 2.764, tall: 0.647, boss: true },
    dravenna: { k: 2.315, tall: 0.873, boss: true },
    ysmerel: { k: 3.864, tall: 0.523, boss: true },
    uhl: { k: 2.469, tall: 0.862, boss: true },
    vorumak: { k: 3.352, tall: 0.533, boss: true },
    iriel: { k: 2.370, tall: 0.849, boss: true } }; // boss: 1, if a boss's sheet of special moves is still to come: it strikes instead
  // Named characters: one sheet for both sides, key/npc/<id>.png, and the weapon each attacks with (Aldo and Teodor use their fists)
  const KEY_NPC = { aldo: null, teodor: null, agathe: 'mace', aldric: 'mace', brielle: 'staff', corisande: 'wand', corley: 'sword', crane: 'dagger', dov: 'dagger', harrow: 'staff', harte: 'sword', hask: 'sword', ilvane: 'wand', kit: 'bow', maren: 'mace', marsh: 'crossbow', nell: 'bow', old_standard: 'halberd', osric: 'halberd', rook: 'sword', thorne: 'mace', tobb: 'mace', tobin: 'bow', vell: 'axe', voss: 'sword', wen: 'staff', wil: 'dagger', ysolde: 'rapier', aldous: false, aldous_possessed: false }; // false: his hands stay empty whatever he carries
  // What a unit attacks with is what it has equipped (weapon family -> picture); its class's own weapon stands in when that isn't known.
  const KEY_ARMS = { sword: 'sword', mace: 'mace', dagger: 'dagger', wand: 'wand', handxbow: 'handxbow', javelin: 'javelin', axe: 'axe', greatsword: 'greatsword', katana: 'katana', maul: 'maul', bow: 'bow', crossbow: 'crossbow', staff: 'staff', polearm: 'halberd', spear: 'spear', instrument: 'lute' };
  // The Heralds of the Last Day and the Vigil (relic chapter), sheets like the named characters'. size: a dwarf, a goblin and a girl stand smaller.
  // weapon: what they swing when the fight doesn't say (a proposal); false: the hands stay empty whatever they carry.
  const KEY_RELIC = { dunmore: { weapon: 'mace' }, vesk: { weapon: 'dagger' }, pell_tarrow: { weapon: 'dagger' }, everard: { weapon: 'sword' }, wren_holloway: { weapon: false, size: .84 },
    healed: { weapon: false, size: 1.05 }, healed_f: { weapon: false, size: .8 }, herald_listener: { weapon: 'dagger' }, herald_listener_f: { weapon: 'dagger', size: .84 },
    herald_crier: { weapon: 'staff' }, herald_crier_f: { weapon: 'staff' }, herald: { weapon: 'staff' }, herald_f: { weapon: 'staff' },
    hand_of_the_saint: { weapon: 'mace' }, hand_of_the_saint_f: { weapon: 'mace' },
    seraphine: { weapon: 'staff' }, rhys: { weapon: 'sword' }, sabine: { weapon: 'staff' }, ancel: { weapon: 'sword' }, lambert: { weapon: false }, maelle: { weapon: false },
    lamp_bearer: { weapon: 'mace' }, vigil_pilgrim: { weapon: false, size: .84 }, vigil_watcher: { weapon: 'bow' }, vigil_watcher_f: { weapon: 'bow' },
    vigil_sentinel: { weapon: 'mace', size: .86 }, vigil_sentinel_f: { weapon: 'spear' }, vigil_sealbearer: { weapon: 'sword' }, vigil_sealbearer_f: { weapon: 'mace', size: 1.05 },
    vigil_lightbearer: { weapon: 'wand' }, vigil_lightbearer_f: { weapon: 'wand' },
    nerise: { weapon: 'bow' }, caerwyn: { weapon: 'wand' }, ruvane: { weapon: 'staff' }, ossandre: { weapon: false },
    velisse: { weapon: 'staff' }, teague: { weapon: 'dagger' }, ivo: { weapon: 'spear' }, keeper_tender: { weapon: 'mace', size: .86 },
    haldis: { weapon: 'axe', size: 1.05 }, haldis_possessed: { weapon: false, size: 1.05 }, nolan: { weapon: 'spear' }, urzok: { weapon: 'axe', size: 1.08 },
    bess: { weapon: false, size: .95 }, bess_possessed: { weapon: false, size: .98 }, tolly: { weapon: false }, orla: { weapon: 'sword' },
    seraphine_possessed: { weapon: false }, sabine_possessed: { weapon: false }, vesk_possessed: { weapon: false, size: 1.03 } };
  // where the fist closes on each picture, px in from its left end (tools/key_sprites/build.py weapons() prints these)
  const KEY_HOLD = { sword: 17, dagger: 16, axe: 21, mace: 18, katana: 17, greatsword: 22, maul: 31, spear: 80, halberd: 78, javelin: 68, claws: 38, bow: 28, crossbow: 51, handxbow: 15, staff: 74, wand: 15, lute: 25, rapier: 17 };
  const KEY_EDGE = ['axe', 'halberd', 'katana']; // one cutting edge, drawn on the picture's lower side
  function armOf(u, own) { const w = u && u.wpn, f = w && w.family; if (!f) return own;
    if (f === 'fist') return own === 'claws' || /claw/i.test(w.id || '') ? 'claws' : null;
    return own === 'rapier' && f === 'sword' ? own : KEY_ARMS[f] || own; }
  const KEY = { idle: { n: 4, ms: 260, p: [0, 0, 0, 0] }, walk: { n: 4, ms: 110, p: [1, 2, 3, 2] }, attack: { n: 4, ms: 105, p: [4, 4, 5, 5] },
    hit: { n: 2, ms: 140, p: [6, 6] }, death: { n: 4, ms: 190, p: [6, 6, 7, 7] } };
  const KEY_FLY = { ...KEY, idle: { n: 4, ms: 260, p: [0, 1, 2, 3] }, walk: { n: 4, ms: 110, p: [0, 1, 2, 3] } };
  const KEY_GIANT = { ...KEY, slam: { n: 6, ms: 100, p: [4, 4, 5, 5, 5, 5] } }; // the Frost Colossus brings its fists down
  const KEY_BOSS = { ...KEY, special1: { n: 6, ms: 130, p: [16, 17, 17, 18, 18, 19] }, special2: { n: 6, ms: 130, p: [20, 21, 21, 22, 22, 23] } }; KEY_BOSS.slam = KEY_BOSS.special1; // poses from 16 on are on the second sheet
  const KEY_AIM = { ...KEY, attack: { n: 4, ms: 105, p: [5, 5, 5, 5] } }; // a bow or crossbow is held out, not swung
  // B: the sheets from 2026-12-23 on, where the front strike is a level thrust.
  const KEY_GRIP_B = { 4: [.362, .09, -42], 5: [.105, .355, 176], 12: [.635, .095, -138], 13: [.885, .5, -16] };
  const KEY_GRIP = { 4: [.36, .085, -42], 5: [.115, .51, 158], 12: [.635, .095, -138], 13: [.885, .5, -16] };
  const KEY_ART = GAI && !/[?&](lpc|key)=0/.test(location.search);
  const KEY_TRY = /[?&]key=try/.test(location.search); // ?key=try dresses the classes without a new sheet in one of the others', to look at them in a battle
  // whose new sheet a race wears for a look: its own, else its stand-in's (portraits.js STAND_IN), else none
  const keyRace = (race, look) => !KEY_ART ? null : KEY_LOOKS[race + '/' + look] ? race : (r => KEY_LOOKS[r + '/' + look] ? r : null)(window.PORT && PORT.standIn ? PORT.standIn(race) : race);
  const keySheet = (race, team, look, u) => { if (KEY_TRY && !KEY_LOOKS[race + '/' + look]) { const all = Object.keys(KEY_LOOKS), n = [...look].reduce((a, c) => a + c.charCodeAt(0), 0); [race, look] = all[n % all.length].split('/'); }
    race = keyRace(race, look); const L = race && KEY_LOOKS[race + '/' + look]; if (!L) return undefined;
    const ks = poseSheet('key/' + race + '/' + team + '/' + look, L, u); if (ks) ks.k *= L.size || 1; return ks; };
  const poseSheet = (path, L, u) => { const q = load(path), arm = L.weapon === false ? null : armOf(u, L.weapon); if (arm) load('key/weapon/' + arm);
    return q.ok ? { im: q, key: L, arm, anim: /bow$/.test(arm) ? KEY_AIM : KEY, f: 300, k: 1.7, at: [.5, .84], tall: L.tall || .8 } : q.bad ? undefined : null; };
  // A beast turned by the Greywither (its name starts with "Greyed") is its own sheet with the color drained out, made once per sheet.
  const greyed = u => /^Greyed /.test((u.build && u.build.name) || u.n || u.name || '');
  const drain = im => { if (im._grey) return im._grey; const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = w; c.height = h;
    g.drawImage(im, 0, 0); g.globalCompositeOperation = 'saturation'; g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(196,204,206,.26)'; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'destination-in'; g.drawImage(im, 0, 0); return im._grey = c; };
  const monSheet = id => { const L = KEY_ART && KEY_MON[id]; if (!L) return undefined; const q = load('key/mon/' + id);
    if (L.arm) load('key/weapon/' + L.arm); const sp = L.boss === true && load('key/mon/' + id + '_sp');
    return q.ok ? { im: q, sp, key: L, arm: L.arm, anim: L.boss === true ? KEY_BOSS : L.fly ? KEY_FLY : L.arm === 'bow' ? KEY_AIM : id === 'frost_colossus' ? KEY_GIANT : KEY, f: L.boss ? 400 : 300, k: L.k, at: [.5, L.at || .94], tall: L.tall } : q.bad ? undefined : null; };
  // a race's own class art where it has it (portraits.js RACE_ART), else the human sheet
  const boardPath = (race, team, look) => { const art = window.PORT && PORT.raceArt ? PORT.raceArt(race, look, 'board') : look;
    return art === look ? 'gai/' + team + '/' + look : 'gai/' + race + '/' + team + '/' + look; };
  function img(u) {
    if (!u || !u.job) return null;
    if (GAI && !u.totem && window.PORT && PORT.npcId) {
      const id = PORT.artId ? PORT.artId(u) : PORT.npcId((u.build && u.build.name) || u.n || u.name);   // a comrade by id, anyone else by name
      if (KEY_ART && KEY_RELIC[id]) { const ks = poseSheet('key/npc/' + id, { grip: 'B', ...KEY_RELIC[id] }, u); if (ks) ks.k *= KEY_RELIC[id].size || 1; if (ks !== undefined) return ks; }
      if (GAI_NPC.includes(id)) { const ks = KEY_ART ? poseSheet('key/npc/' + id, { weapon: KEY_NPC[id], grip: 'B' }, u) : undefined; if (ks !== undefined) return ks;
        const l = LPC ? lpcSheet('npc/' + id) : undefined; if (l !== undefined) return l; const q = load('gai/npc/' + id); if (q.ok) return { im: q, ox: 0, oy: 0, f: 64, k: 1.3 }; if (!q.bad) return null; }
    }
    if (u.skin) { const ks = monSheet(u.skin); if (ks !== undefined) return ks; }
    if (u.skin && SKINS[u.skin]) { const q = load('mon/' + u.skin); if (q.ok) return Object.assign({ im: q, ox: 0, oy: 0 }, SKINS[u.skin]); if (!q.bad) return null; } // one unit's own art
    { const ks = monSheet(u.job); if (ks !== undefined) return ks && greyed(u) ? Object.assign({}, ks, { im: drain(ks.im) }) : ks; }
    if ((LPC || !GAI_MON[u.job]) && MON[u.job]) { const q = load('mon/' + u.job); if (q.ok) return Object.assign({ im: q, ox: 0, oy: 0 }, MON[u.job]); if (!q.bad) return null; }
    if (GAI && GAI_MON[u.job]) { const q = load('gai/mon/' + u.job); if (q.ok) return { im: q, ox: 0, oy: 0, f: 64, k: GAI_MON[u.job] }; if (!q.bad) return null; }
    const team = u.team === 'P' ? 'ally' : 'enemy', race = (u.build && u.build.race) || u.race || 'human';
    const look = window.PORT && PORT.look ? PORT.look(u.job, u) : u.job; // the art for the unit's sex: <class> or <class>_f / _m (portraits.js)
    if (GAI && GAI_HAS.includes(look.replace(/_[fm]$/, ''))) { const path = boardPath(race, team, look);
      const ks = keySheet(race, team, look, u); if (ks !== undefined) return ks;
      if (LPC && LPC_RACES.includes(race)) { const r = lpcSheet(race + '/' + team + '/' + look); if (r !== undefined) return r; }
      const l = LPC && path === 'gai/' + team + '/' + look ? lpcSheet(team + '/' + look) : undefined; if (l !== undefined) return l; // a missing sheet falls back to gai
      const q = load(path); if (q.ok) return { im: q, ox: 0, oy: 0, f: 64, k: 1.3 }; if (!q.bad) return null; }
    const mi = MONSTER_ORDER.indexOf(u.job);
    if (mi >= 0) {
      const m = load(team + '/monsters');
      if (m.ok) return { im: m, ox: (mi % ATLAS_COLS) * 128, oy: Math.floor(mi / ATLAS_COLS) * 640 };
      return null;
    }
    const idx = ATLAS_ORDER.indexOf(u.job);
    if (race !== 'human' && idx >= 0) {
      const a = load(team + '/' + race);
      if (a.ok) return { im: a, ox: (idx % ATLAS_COLS) * 128, oy: Math.floor(idx / ATLAS_COLS) * 640 };
      if (!a.bad) return null;
    }
    const i = load(team + '/' + u.job);
    return i.ok ? { im: i, ox: 0, oy: 0 } : null;
  }
  // Feet centring (2026-11-29): the art is not centred in its frames (the feet sit up to 11 of 64 px off, and differ by class and facing).
  // Once per sheet, measure where the feet stand in each facing's idle frames (the middle of the opaque pixels in the bottom 8 rows of the figure)
  // and shift every frame of that facing by the same amount, so the unit stands on the hex centre and attack lunges keep their motion.
  // If the picture can't be read (a page opened from disk), the offset is 0.
  function feet(sh) {
    const im = sh.im, key = sh.ox + ',' + sh.oy; im._feet = im._feet || {};
    if (im._feet[key]) return im._feet[key];
    const FF = sh.f || F, out = [0, 0, 0, 0]; let hi0 = FF, lo0 = -1; // hi0, lo0: the figure's top and bottom rows, standing (SPR.shape)
    try {
      const c = document.createElement('canvas'); c.width = FF * ANIM.idle.n; c.height = FF * 4; const w = c.getContext('2d', { willReadFrequently: true });
      w.drawImage(im, sh.ox, sh.oy + ANIM.idle.row * FF, FF * ANIM.idle.n, FF * 4, 0, 0, FF * ANIM.idle.n, FF * 4);
      const px = w.getImageData(0, 0, c.width, c.height).data, op = (x, y) => px[(y * c.width + x) * 4 + 3] > 40;
      for (let d = 0; d < 4; d++) {
        let sum = 0, n = 0;
        for (let fr = 0; fr < ANIM.idle.n; fr++) {
          let bot = -1; for (let y = FF - 1; y >= 0 && bot < 0; y--) for (let x = 0; x < FF; x++) if (op(fr * FF + x, d * FF + y)) { bot = y; break; }
          if (bot < 0) continue; let lo = FF, hi = -1; if (bot > lo0) lo0 = bot;
          top: for (let y = 0; y < hi0; y++) for (let x = 0; x < FF; x++) if (op(fr * FF + x, d * FF + y)) { hi0 = y; break top; }
          for (let y = Math.max(0, bot - 7); y <= bot; y++) for (let x = 0; x < FF; x++) if (op(fr * FF + x, d * FF + y)) { if (x < lo) lo = x; if (x > hi) hi = x; }
          if (hi >= lo) { sum += (lo + hi + 1) / 2 - FF / 2; n++; }
        }
        out[d] = n ? sum / n : 0;
      }
    } catch (e) { }
    if (lo0 > hi0) { out.top = hi0 / FF; out.bot = (lo0 + 1) / FF; }
    return (im._feet[key] = out);
  }
  const animOf = u => (img(u) || {}).anim || ANIM;
  // a looks-only random of its own: Math.random is the battle's, and a seeded test must see the same draws in the game and the sim
  let seedLook = 12345; const lookRnd = () => { seedLook = (seedLook * 1664525 + 1013904223) | 0; return (seedLook >>> 0) / 4294967296; };
  function S(u) { let s = st.get(u); if (!s) { s = { phase: lookRnd() * 1000 }; st.set(u, s); } return s; }
  function dirOf(dx, dy) {
    if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) return null;
    return Math.abs(dx) > Math.abs(dy) * 0.8 ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
  }
  // a pose sheet has a front and a back, each for two sides: v is the way the unit looks on the screen, else the plain facing decides
  const sideOf = (face, v) => { const x = v ? v[0] : 0, y = v ? v[1] : face === 'up' ? -1 : 1;
    return { back: y < -.01, right: Math.abs(x) > .5 ? x > 0 : face === 'right' || face === 'up' }; };
  function screenOf(x, y) { return proj ? proj(x, y) : null; }

  // draws one pose of a pose sheet standing on (px, py); returns the y of the head's top
  function drawKey(g, sh, A, f, s, t, side, px, py, R, top, armed) {
    const FF = sh.f, size = R * (top ? 1.25 : 1.7) * sh.k, [ax, ay] = sh.at, more = A.p[f] > 15 && sh.sp, ready = !more || more.ok, pose = (ready ? A.p[f] : 4) % 16 + (side.back ? 8 : 0), flip = side.right !== side.back;
    if (top) py += size * sh.tall * .45; // the flat view centres the figure, not its feet
    const breath = A === KEY.idle ? 1 + [0, .006, .012, .006][f] : 1;
    const bk = s.blink != null ? t - s.blink : -1, white = bk >= 0 && bk < BLINK * 3 && Math.floor(bk / BLINK) !== 1;
    if (bk >= BLINK * 3) s.blink = null;
    let src = more && ready ? more : sh.im, sx = pose % 4 * FF, sy = (pose >> 2) * FF;
    if (white) {
      if (!wc) wc = document.createElement('canvas');
      if (wc.width !== FF) { wc.width = FF; wc.height = FF; }
      const w = wc.getContext('2d'); w.globalCompositeOperation = 'source-over'; w.clearRect(0, 0, FF, FF); w.drawImage(src, sx, sy, FF, FF, 0, 0, FF, FF);
      w.globalCompositeOperation = 'source-atop'; w.fillStyle = '#fff'; w.fillRect(0, 0, FF, FF); src = wc; sx = sy = 0;
    }
    g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.translate(px, py); g.scale(flip ? -1 : 1, breath);
    const own = sh.key.big, grip = armed && (own ? sh.key.grip : sh.key.grip === 'B' ? KEY_GRIP_B : KEY_GRIP)[pose], wp = grip && sh.arm && load('key/weapon/' + sh.arm);
    if (wp && wp.ok) { const z = own ? own * size * 1.7 / sh.k / FF : size / FF; g.save(); g.translate((grip[0] - ax) * size, (grip[1] - ay) * size); g.rotate(grip[2] * Math.PI / 180); if (grip[2] > 90 || (pose === 4 && KEY_EDGE.includes(sh.arm))) g.scale(1, -1); /* pointing left: kept the right way up; raised: the edge leads the swing */
      g.drawImage(wp, -KEY_HOLD[sh.arm] * z, -wp.height / 2 * z, wp.width * z, wp.height * z); g.restore(); } // the fist covers the grip
    g.drawImage(src, sx, sy, FF, FF, -ax * size, -ay * size, size, size);
    g.restore();
    return py - size * sh.tall;
  }

  const SPR = {
    keyLooks: KEY_ART ? KEY_LOOKS : {}, keyRace, lpc: LPC, lpcRaces: LPC_RACES, // the story screens draw the same sheets (shell.js)
    units: () => getUnits() || [],
    setUnits(fn) { getUnits = fn; },
    hasMon: id => !!KEY_MON[id], // is there a sheet for this creature yet
    ready(u) { return !!img(u); },
    // where the standing figure's feet and head are, in tile radii above the hex centre, so effects fit any sheet (fx.js); null without a sheet
    shape(u, top) {
      const sh = img(u); if (!sh) return null; const size = (top ? 1.25 : 1.7) * (sh.k || 1);
      if (sh.key) { const h = size * sh.tall, foot = top ? -h * .45 : 0; return { foot, head: foot + h }; }
      const m = feet(sh), at = y => top ? size * ((sh.mid || .55) - y) : size * ((sh.foot || .94) - y) - .12; // the same sums as draw()
      return { foot: at(m.bot || sh.foot || .94), head: at(m.top != null ? m.top : sh.head || .12) };
    },
    wide(u) { return !!(img(u) || {}).key; }, // a lunge or a fallen body reaches over the next hex
    dying(u) { const s = st.get(u); return !!(s && s.deathAt && now() < s.deathAt + (s.deathMs || 0) + DEATH_HOLD); },
    glide(u, x, y, dx, dy, how) { // on its way (travel.js): drawn at (x, y), so no slide of its own; facing where it goes, running, or thrown back
      const s = S(u), t = now(); s.tile = [u.x, u.y]; s.pos = [x, y]; s.from = null; if (!how) return;
      if (how === 'shove') { if (!s.act || t >= s.act.t0 + s.act.dur) s.act = { name: 'hit', t0: t, dur: ANIM.hit.n * ANIM.hit.ms }; return; }
      const d = dirOf(dx, dy); if (d) { s.face = d; s.vec = [dx, dy]; } if (!(s.walkUntil > t)) s.moveT0 = t; s.walkUntil = t + 60;
    },
    down(u) { const s = st.get(u); return !!(s && s.deathAt && now() >= s.deathAt); }, // drawn in its death pose
    setRedraw(fn) { redraw = fn; },
    frame(projector) { proj = projector; },
    attack(u, t, tile) {
      const s = S(u), aim = t && t !== u ? { x: t.x, y: t.y } : tile || null;
      const a = animOf(u).attack; s.act = { name: 'attack', t0: now(), dur: frames(a) * a.ms, aim }; kick();
    },
    slam(u) { const a = animOf(u).slam; if (!a) return; S(u).act = { name: 'slam', t0: now(), dur: frames(a) * a.ms, aim: null }; kick(); }, // a giant brings its fists down
    special(u, n, t, tile) { const name = 'special' + n, a = animOf(u)[name]; if (!a) return SPR.attack(u, t, tile); const aim = t && t !== u ? { x: t.x, y: t.y } : tile || null; S(u).act = { name, t0: now(), dur: frames(a) * a.ms, aim }; kick(); }, // a boss's first or second special move
    hit(u, delay, blink) { const s = S(u), t0 = now() + (delay || 0); s.act = { name: 'hit', t0, dur: ANIM.hit.n * ANIM.hit.ms + 60 }; if (blink) s.blink = t0; kick(); },
    death(u, delay) { const s = S(u), a = animOf(u).death; s.deathAt = now() + (delay || 0); s.deathMs = a.n * a.ms; s.act = null; kick(); },
    revive(u) { const s = S(u); s.deathAt = null; s.act = null; s.blink = null; s.walkUntil = 0; s.tile = [u.x, u.y]; s.pos = null; kick(); }, // a unit called back stands up: drop the death pose
    /* draws the unit standing on (cx, cy); returns the y of the sprite's top edge (for the HP bar) */
    draw(g, u, cx, cy, R, top) {
      const sh = img(u); if (!sh) return null; const im = sh.im;
      const s = S(u), t = now();
      // movement: notice tile changes, tween from the old screen spot and play the walk cycle
      if (s.tile && (s.tile[0] !== u.x || s.tile[1] !== u.y) && s.pos) {
        s.from = s.pos.slice(); s.moveT0 = t; s.walkUntil = t + 420;
        const d = dirOf(cx - s.pos[0], cy - s.pos[1]); if (d) { s.face = d; s.vec = [cx - s.pos[0], cy - s.pos[1]]; }
      }
      s.tile = [u.x, u.y]; s.pos = [cx, cy];
      let px = cx, py = cy;
      if (s.from && t - s.moveT0 < TWEEN) { const k = (t - s.moveT0) / TWEEN; px = s.from[0] + (cx - s.from[0]) * k; py = s.from[1] + (cy - s.from[1]) * k; }
      // facing: attack target > recent move > nearest enemy
      let face = null, vec = null; const toward = p => { const d = dirOf(p[0] - cx, p[1] - cy); if (d) vec = [p[0] - cx, p[1] - cy]; return d; };
      const act = s.act && t >= s.act.t0 && t < s.act.t0 + s.act.dur ? s.act : null;
      if (act && act.aim) { const p = screenOf(act.aim.x, act.aim.y); if (p) face = toward(p); }
      const chg = !top && !act && !(s.deathAt && t >= s.deathAt) && (u.cast || u.fxCharge) && u.hp > 0; // charging a spell: casting pose, facing the target
      if (chg && !face) { const c = u.cast, a = (u.fxCharge && u.fxCharge.aim) || (c && (c.tile || (c.t && c.t.hp > 0 && { x: c.t.x, y: c.t.y }))); const p = a && screenOf(a.x, a.y); if (p && (p[0] !== cx || p[1] !== cy)) face = toward(p); }
      if (!face && s.walkUntil && t < s.walkUntil) face = s.face;
      if (!face && u.inScene) { const p = u.faceAt && screenOf(u.faceAt.x, u.faceAt.y); face = (p && toward(p)) || u.sceneFace || s.face || 'down'; }   // scenes: scripted facing, else the way it last walked
      if (!face) {
        let best = null, bd = 1e9;
        for (const v of SPR.units()) {
          if (v === u || v.hp <= 0 || v.team === u.team) continue;
          const p = screenOf(v.x, v.y); if (!p) continue;
          const dd = (p[0] - cx) ** 2 + (p[1] - cy) ** 2; if (dd < bd) { bd = dd; best = p; }
        }
        face = best ? toward(best) : null;
      }
      face = face || s.face || (u.team === 'P' ? 'up' : 'down'); if (vec || face !== s.face) s.vec = vec; s.face = face;
      // choose animation + frame
      const AN = sh.anim || ANIM; let A = AN.idle, f = Math.floor((t + s.phase) / A.ms) % A.n;
      if (s.deathAt && t >= s.deathAt) { A = AN.death; f = Math.min(A.n - 1, Math.floor((t - s.deathAt) / A.ms)); }
      else if (u.prone) { A = AN.death; f = A.n - 1; }   // beaten, but alive: it lies where it fell
      else if (act) { A = AN[act.name] || AN.attack; const i = Math.min(frames(A) - 1, Math.floor((t - act.t0) / A.ms)); f = A.seq ? A.seq[i] : i; }
      else if (s.walkUntil && t < s.walkUntil) { A = AN.walk; f = Math.floor((t - s.moveT0) / A.ms) % A.n; }
      else if (chg) { A = (u.cast && u.cast.boss && AN[u.cast.boss.pose]) || AN.attack; f = A.hold || 0; py -= Math.abs(Math.sin((t + s.phase) / 190)) * R * 0.06; } // hold the wind-up frame with a small bob
      else if (u.full && AN.special1 && !(s.walkUntil && t < s.walkUntil)) { A = AN.special1; f = A.n - 1; } // somebody is inside it (boss.js)
      if (!top && window.FX && FX.under) { try { FX.under(g, u, cx, cy, R); } catch (e) { } } // the magic circle under a charging caster
      if (sh.key) return drawKey(g, sh, A, f, s, t, sideOf(face, s.vec), px, py, R, top, !!(act && act.name === 'attack'));
      const FF0 = sh.f || F, size = R * (top ? 1.25 : 1.7) * (sh.k || 1), dx = Math.round(px - size / 2 - feet(sh)[DIRS[face]] * size / FF0), dy = Math.round(top ? py - size * (sh.mid || 0.55) : py - size * (sh.foot || 0.94) + R * 0.12);
      const sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false;
      const FF = sh.f || F;
      const sx = sh.ox + f * FF, sy = sh.oy + (A.row + DIRS[face]) * FF;
      const bk = s.blink != null ? t - s.blink : -1; // hit blink: white on 0-60 ms and 120-180 ms
      if (bk >= 0 && bk < BLINK * 3 && Math.floor(bk / BLINK) !== 1) {
        if (!wc) wc = document.createElement('canvas');
        if (wc.width !== FF) { wc.width = FF; wc.height = FF; }
        const w = wc.getContext('2d'); w.globalCompositeOperation = 'source-over'; w.clearRect(0, 0, FF, FF); w.drawImage(im, sx, sy, FF, FF, 0, 0, FF, FF);
        w.globalCompositeOperation = 'source-atop'; w.fillStyle = '#fff'; w.fillRect(0, 0, FF, FF);
        g.drawImage(wc, 0, 0, FF, FF, dx, dy, Math.round(size), Math.round(size));
      } else g.drawImage(im, sx, sy, FF, FF, dx, dy, Math.round(size), Math.round(size));
      if (bk >= BLINK * 3) s.blink = null;
      g.imageSmoothingEnabled = sm;
      return dy + size * (sh.head || 0.12);
    },
    busy() { if (window.TRIP && TRIP.busy()) return true;
      const t = now();
      for (const u of SPR.units()) {
        const s = st.get(u); if (!s) continue;
        if ((s.act && t < s.act.t0 + s.act.dur + 40) || s.blink != null || (s.walkUntil && t < s.walkUntil + 40) || SPR.dying(u)) return true;
      }
      return false;
    },
    hook(FX) {
      if (!FX || FX._sprHooked) return; FX._sprHooked = true;
      const lag = () => (FX.level ? FX.lag || 0 : 0); // FX.lag is already real time (scaled by the effects speed)
      const oc = FX.cast, on = FX.num, od = FX.death;
      FX.cast = function (u, id, A, t, tile) { const r = oc.apply(this, arguments); try { if (u && A && A.k !== 'self') SPR.attack(u, t, tile); } catch (e) { } return r; };
      FX.num = function (u, amount, o) { try { o = o || {}; if (u && !o.heal && !o.shield && amount > 0) SPR.hit(u, lag(), !o.dot && FX.level > 0 && !calm()); } catch (e) { } return on.apply(this, arguments); };
      FX.death = function (u) { try { if (u && FX.chargeBreak) FX.chargeBreak(u); } catch (e) { } try { if (u && img(u)) { SPR.death(u, lag() + 120); return; } } catch (e) { } return od.apply(this, arguments); };
    }
  };

  function loop() {
    raf = 0;
    if (!redraw || document.hidden) return;
    const t = now(), busy = SPR.busy(), aura = !!(window.FX && ((FX.underBusy && FX.underBusy()) || (FX.statusLive && FX.statusLive()))) // a magic circle or a status loop is up (slow redraw)
    if (busy || aura || t - lastIdle > ANIM.idle.ms - 30) { lastIdle = t; try { redraw(); } catch (e) { } }
    if (busy) raf = requestAnimationFrame(loop);
    else tmr = setTimeout(() => { tmr = 0; kick(); }, aura ? 70 : ANIM.idle.ms);
  }
  function kick() { if (tmr) { clearTimeout(tmr); tmr = 0; } if (!raf) raf = requestAnimationFrame(loop); }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });
  SPR.kick = kick;
  window.SPR = SPR;
})();
